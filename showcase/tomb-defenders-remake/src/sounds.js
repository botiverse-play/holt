// The sounds, made as the page runs: no recording is used. The original's 172 sound files were measured (how long
// each lasts, how loud its peak is, where its pitch and its brightness lie, how they move) and every recipe below is
// written to those numbers, under the original's name for it — the names the effect sheet plays. The music is the
// remake's own: a bright day, a dark night, the drums of a wave.
//
// The engine's synthesizer makes them (@holtjs/stage/audio): its layers of filtered noise, struck tones and bubbles,
// its throat (grunts, cries, growls), its oscillator voices, its footsteps and its splash.
//
// A recipe is [peak, ...layers]; a layer starts at `t` and lasts `d` seconds:
//   noise  a band of noise round `f` Hz (moving to `f1`), `q` how narrow
//   tone   a wave `w` (sin, tri, saw, sq) at `f` Hz (moving to `f1`), `vib` how deep it wavers (0.01 is one per cent)
//   voice  a throat at `f` Hz (moving to `f1`) behind the resonances `F`, `rough` and `breath` from 0 to 1
// `v` is its share of the loudness, `a` how long it takes to rise, `hold` whether it stays up instead of dying away.
import { buildDiveInFoley, buildStepWoodFoley, renderFoley, synthVoice } from '@holtjs/stage/audio';

export const SAMPLE_RATE = 44100;
/** The music holds no high sound: half the samples, half the work. */
export const MUSIC_RATE = 22050;

const seedOf = (name) => [...name].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
/** How long a layer lasts after its start. */
const lengthOf = (l) => (l.a ?? 0.006) + (l.h ?? 0.01) + (l.d ?? 0.08) + (l.span ?? 0) + (l.kind === 'bubbles' ? 0.03 : 0);

/** The samples of a sound: a repeatable Float32Array at `sr` a second, its peak as the recipe says. */
export function renderSound(name, sr = MUSIC[name] ? MUSIC_RATE : SAMPLE_RATE) {
  const steps = render(name, sr);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** The same, one layer at a time: a long piece is made between frames (src/audio.js). */
export function* render(name, sr) {
  const recipe = RECIPES[name] ?? MUSIC[name];
  if (!recipe) return null;
  const [peak, ...layers] = recipe;
  const out = new Float32Array(Math.ceil((Math.max(...layers.map((l) => (l.t ?? 0) + lengthOf(l))) + 0.02) * sr));
  const seed = seedOf(name);
  for (const [i, layer] of layers.entries()) {
    if (layer.kind === 'tone') synthVoice(out, sr, layer);
    else {
      // rendered from its own start, then laid where it belongs; as loud as it is, for the whole is levelled below
      const part = renderFoley([{ seed: seed + i, ...layer, t: 0 }], sr, { peak: 0, clip: 1e9 });
      const from = Math.round((layer.t ?? 0) * sr);
      for (let k = 0; k < part.length && from + k < out.length; k++) out[from + k] += part[k];
    }
    yield;
  }
  let most = 0;
  for (const x of out) most = Math.max(most, Math.abs(x));
  for (let i = 0; i < out.length; i++) out[i] *= peak / (most || 1);
  return out;
}

/** `hold`: three quarters of what follows the rise stay up. */
const shape = (d, a, hold) => {
  const rest = Math.max(0.004, d - a);
  return hold ? { a, h: rest * 0.75, d: rest * 0.25 } : { a, h: 0, d: rest };
};
// a band-pass alone leaves white noise a long bright tail: a low-pass over it keeps the band where it was asked for
const noise = (d, f, { t = 0, f1 = f, q = 1, v = 1, a = 0.003, hold = false } = {}) => ({ kind: 'noise', color: f < 1500 ? 'pink' : 'white', t, bp: f, bp1: f1, lp: f, lp1: f1, q: Math.max(q, 1.5), vol: v * (f < 1500 ? 2 : 1), ...shape(d, a, hold) });
const tone = (d, f, { t = 0, f1 = f, w = 'sin', v = 1, a = 0.003, vib = 0, hold = false } = {}) =>
  // a struck tone is the engine's modal layer; one that is held, or has another wave, is its oscillator voice
  w === 'sin' && !hold && !vib
    ? { kind: 'modal', t, f, f1, a, d: Math.max(0.004, d - a), vol: v }
    : { kind: 'tone', t, f, f1, w, vol: v, ...shape(d, a, hold), ...(vib ? { vib: [vib * 17.3, 6] } : {}) };
const voice = (d, f, F, { t = 0, f1 = f, v = 1, a = 0.03, breath = 0, rough = 0 } = {}) => ({ kind: 'voice', t, f, f1, formants: F, breath, rough, close: 0.88, vol: v, ...shape(d, a, true) });

/** A family of sounds: NAME1, NAME2, … from a list of numbers each. */
const family = (name, rows, make) => Object.fromEntries(rows.map((row, i) => [`${name}${i + 1}`, make(...row)]));

// the shapes that many sounds share
const knock = (peak, d, f, bright = 0.3) => [peak, tone(d, f, { f1: f * 0.8, w: 'tri' }), noise(d * 0.5, f * 4, { v: bright })];
const clack = (peak, d, f) => [peak, noise(d, f * 2.4, { q: 1.5 }), tone(d * 0.8, f, { f1: f * 0.7, v: 0.7 }), noise(d * 0.3, f * 6, { v: 0.5 })];
const crumble = (peak, d, f, seeds) => [peak, noise(d, f, { v: 0.6 }), ...seeds.map((t, i) => noise(0.12, f * (1 + i * 0.4), { t, q: 2, v: 0.9 - i * 0.15 })), tone(0.18, 95, { f1: 60, v: 0.5 })];
const rustle = (peak, d, f) => [peak, noise(d, f, { q: 0.7, a: d * 0.15 }), noise(d * 0.6, f * 1.5, { t: d * 0.25, v: 0.6, q: 1 })];
const grunt = (peak, d, f, F, o = {}) => [peak, voice(d, f, F, { f1: f * 0.72, breath: 0.12, rough: 0.12, ...o })];
const cry = (peak, d, f, F, o = {}) => [peak, voice(d * 0.35, f * 0.85, F, { f1: f * 1.15, breath: 0.1, ...o }), voice(d * 0.75, f * 1.15, F, { t: d * 0.25, f1: f * 0.5, breath: 0.2, rough: 0.15, ...o })];
const beast = (peak, d, f, F, o = {}) => [peak, voice(d, f, F, { f1: f * 0.75, rough: 0.6, breath: 0.35, ...o }), noise(d, F[0], { v: 0.25, hold: true, a: 0.05 })];
const ghost = (peak, d, f, o = {}) => [peak, tone(d, f, { f1: f * 0.7, vib: 0.06, hold: true, a: 0.06 }), tone(d, f * 1.51, { f1: f * 1.02, vib: 0.08, hold: true, v: 0.5, a: 0.1 }), noise(d, f * 5, { v: 0.35, hold: true, a: 0.1, ...o })];
const blow = (peak, d) => [peak, tone(d, 120, { f1: 55 }), noise(0.05, 1500, { v: 0.5, q: 0.8 })];
const chime = (notes, step, d, w = 'sin') => notes.flatMap((f, i) => [tone(d, f, { t: i * step, w, a: 0.01 }), tone(d * 0.6, f * 2, { t: i * step, v: 0.25, a: 0.01 })]);
const bubbles = (n, d, lo, hi, v = 1) => [{ kind: 'bubbles', a: 0, h: 0, d: 0, span: d * 0.85, count: n, fMin: lo, fMax: hi, rise: 1.35, durMin: 0.02, durMax: 0.07, vol: v }];

const MAN = [640, 1150, 2400];
const WOMAN = [820, 1500, 2800];
const IMP = [480, 900, 2100];
const OGRE = [330, 680, 1500];

export const RECIPES = {
  // the buttons
  Click1: [0.26, noise(0.04, 5600, { q: 3 })],
  LongPress1: [0.08, noise(0.3, 4600, { hold: true, a: 0.08, f1: 5400 })],
  // carrying, dropping, making
  Drop1: [0.39, tone(0.06, 920, { f1: 820, w: 'tri' })],
  Rotate1: [0.5, tone(0.08, 720, { f1: 960, w: 'tri', hold: true, a: 0.02 }), noise(0.08, 1500, { v: 0.25 })],
  Swing1: [0.45, noise(0.1, 800, { f1: 1000, q: 3, hold: true, a: 0.04 })],
  Equip1: [0.5, noise(0.2, 900, { q: 0.8, a: 0.05, hold: true }), tone(0.1, 160, { t: 0.05, f1: 90, v: 0.8 })],
  ...family('Pick', [[0.35, 400], [0.5, 560], [0.33, 600]], (p, f) => [p, noise(0.22, f * 1.6, { q: 1.2, a: 0.04, hold: true, v: 0.6 }), tone(0.1, f, { t: 0.05, f1: f * 0.7, w: 'tri' })]),
  Denied1: [0.17, tone(0.12, 1250, { w: 'sq', hold: true }), tone(0.15, 940, { t: 0.13, w: 'sq', hold: true })],
  Craft1: [0.4, noise(0.03, 4400, { q: 4 }), noise(0.03, 3600, { t: 0.09, q: 4, v: 0.7 })],
  Hammering1: knock(0.8, 0.06, 450, 0.25),
  ...family('WoodCrafting', [[0.75, 330], [0.45, 620]], (p, f) => [p, ...[0, 0.2, 0.42].flatMap((t, i) => [tone(0.1, f * (1 + i * 0.05), { t, f1: f * 0.8, w: 'tri' }), noise(0.12, f * 4, { t, v: 0.35 })])]),
  StoneCrafting1: [0.75, ...[0.05, 0.22, 0.36].flatMap((t) => [noise(0.14, 2600, { t, q: 2, v: 0.8 }), tone(0.14, 190, { t, f1: 80 })])],
  AnvilCraft1: [0.8, ...[0, 0.26].flatMap((t) => [tone(0.35, 1180, { t, v: 0.6 }), tone(0.28, 2740, { t, v: 0.4 }), tone(0.2, 4100, { t, v: 0.25 }), noise(0.03, 3000, { t }), tone(0.08, 170, { t, f1: 120 })])],
  StoneSwitch1: [0.7, noise(0.45, 420, { f1: 620, hold: true, a: 0.1, v: 0.5 }), noise(0.14, 1900, { t: 0.44, q: 2 }), tone(0.16, 130, { t: 0.44, f1: 70, v: 1.2 })],
  Plant1: [0.29, noise(0.35, 620, { q: 1, a: 0.12, hold: true }), noise(0.2, 2400, { t: 0.1, v: 0.3, a: 0.05 })],
  Bucket1: [0.44, tone(0.3, 290, { w: 'tri' }), tone(0.2, 780, { v: 0.4 }), noise(0.05, 2500, { v: 0.6 })],
  Chest1: [0.45, tone(0.12, 240, { f1: 180, w: 'tri' }), noise(0.35, 480, { t: 0.1, f1: 700, v: 0.35, q: 4, hold: true }), tone(0.1, 150, { t: 0.5, v: 0.7 })],
  OpenDoor1: [0.6, noise(0.3, 700, { f1: 1500, q: 8, hold: true, a: 0.08, v: 0.4 }), noise(0.12, 1800, { t: 0.27 }), tone(0.1, 170, { t: 0.27 })],
  ClosedDoor1: [0.8, noise(0.07, 2000, { v: 0.4 }), tone(0.25, 110, { t: 0.06, f1: 62 }), noise(0.1, 500, { t: 0.06, v: 0.6 })],
  Gulp1: [0.6, tone(0.1, 380, { f1: 820, hold: true, a: 0.02 }), tone(0.11, 800, { t: 0.1, f1: 540, hold: true, a: 0.02 })],
  Machete1: [0.32, noise(0.16, 4800, { q: 1.3, a: 0.04, hold: true })],
  Machete2: [0.3, noise(0.2, 4200, { q: 1, a: 0.06, hold: true }), tone(0.18, 4950, { t: 0.06, v: 0.3 })],
  // what things are made of, struck and broken
  ...family('WoodHit', [[0.8, 0.04, 430], [0.8, 0.05, 250], [0.8, 0.09, 230], [0.8, 0.06, 560]], (p, d, f) => knock(p, d, f, 0.3)),
  ...family('StoneHit', [[0.56, 0.24, 290], [0.44, 0.2, 620], [0.3, 0.2, 520], [0.6, 0.18, 250]], clack),
  ...family('DeadStone', [[0.35, 0.42, 1500, [0, 0.12, 0.2]], [0.4, 0.47, 900, [0, 0.16, 0.3]], [0.35, 0.43, 1000, [0, 0.1, 0.22]]], crumble),
  ...family('DeadTree', [[0.8, 0.65, 2400, [0, 0.07, 0.16, 0.36]], [0.75, 0.8, 1900, [0.02, 0.2, 0.38, 0.44]]], (p, d, f, seeds) => [...crumble(p, d, f, seeds), tone(0.25, 140, { t: d * 0.55, f1: 70, v: 1.4 })]),
  ...family('FoliageHit', [[0.19, 0.14, 4800], [0.28, 0.3, 3200], [0.24, 0.3, 4800]], rustle),
  ArrowHit1: [0.8, noise(0.06, 1400, { q: 1 }), tone(0.16, 480, { f1: 300, w: 'tri', vib: 0.2 })],
  ...family('Punch', [[0.8, 0.17], [0.8, 0.22], [0.65, 0.27]], blow),
  EmberHit1: [0.14, noise(0.36, 6500, { a: 0.08, hold: true, q: 0.6 })],
  // fire, ice, magic
  Campfire1: [0.5, noise(0.05, 4600, {}), noise(0.04, 5400, { t: 0.06 }), noise(0.1, 4000, { t: 0.1, v: 0.6 })],
  ...family('Fire', [[1500, 3], [1300, 5], [1700, 7]], (f, k) => [0.02, noise(1, f, { hold: true, a: 0.2, v: 0.5, q: 0.6 }), ...[0, 1, 2, 3].map((i) => noise(0.03, 3500 + i * 400, { t: ((i * 0.23 + k * 0.11) % 0.95) }))]),
  Fireball1: [0.6, noise(0.5, 1500, { f1: 400, a: 0.06, q: 0.7 }), tone(0.85, 150, { f1: 55, hold: true, a: 0.06, v: 0.9 })],
  Iceball1: [0.45, noise(0.5, 3400, { f1: 2400, q: 1.2, a: 0.03 }), ...chime([2093, 2637, 3520], 0.05, 0.3).map((l) => ({ ...l, vol: l.vol * 0.35 }))],
  Explosion1: [0.75, noise(0.5, 420, { f1: 120, q: 0.5, v: 1.4, a: 0.004 }), tone(0.5, 85, { f1: 38, v: 1.2 }), noise(0.08, 2200, { v: 0.6 })],
  ...family('Heal', [[523, 0], [784, 1], [659, 2]], (f, k) => [0.25, ...chime([f, f * 1.25, f * 1.5, f * 2], 0.13, 0.5), noise(0.8, 2500 + k * 400, { v: 0.12, hold: true, a: 0.3 })]),
  ...family('ActivePortal', [[220], [262], [196]], (f) => [0.18, tone(1.8, f, { vib: 0.03, hold: true, a: 0.7 }), tone(1.8, f * 1.5, { vib: 0.04, hold: true, a: 0.9, v: 0.5 }), noise(1.8, f * 2, { q: 3, hold: true, a: 0.8, v: 0.5 })]),
  MonolithActived1: [0.45, tone(2.3, 110, { hold: true, a: 0.5 }), tone(2.3, 220.5, { hold: true, a: 0.9, v: 0.6 }), tone(1.6, 440, { t: 0.5, f1: 880, hold: true, a: 0.8, v: 0.6 }), noise(1.2, 900, { f1: 300, v: 0.3, a: 0.2 })],
  ...family('UnburriedHand', [[70], [80], [64]], (f) => [0.33, noise(1.35, f * 2.4, { hold: true, a: 0.5, q: 0.7 }), tone(1.2, f, { hold: true, a: 0.5, vib: 0.1 }), ...[0.4, 0.62, 0.9].map((t) => noise(0.18, 260, { t, v: 0.8 }))]),
  Achievement1: [0.22, ...chime([523, 659, 784, 1047], 0.11, 0.8, 'tri')],
  // water
  Water1: [0.2, ...bubbles(8, 0.5, 400, 1100), noise(0.5, 4200, { v: 0.4, hold: true, a: 0.1 })],
  WaterSplash1: [0.5, ...buildDiveInFoley(0), noise(0.4, 3200, { a: 0.006, q: 0.6, v: 0.3 })],
  ...family('WaterSpring', [[9, 1.4], [8, 1.2], [11, 1.7]], (n, d) => [0.03, ...bubbles(n, d, 350, 1300), noise(d, 1500, { v: 0.25, hold: true, a: 0.2 })]),
  ...family('Swimming', [[1500], [1900]], (f) => [0.06, noise(0.68, f, { f1: f * 1.6, hold: true, a: 0.25 }), ...bubbles(5, 0.6, 400, 900, 0.1)]),
  // steps
  ...family('FootstepsGrass', [[4600], [4200]], (f) => [0.06, noise(0.22, f, { hold: true, a: 0.05 })]),
  ...family('FootstepsSand', [[4000], [3700]], (f) => [0.05, noise(0.11, f, { hold: true, a: 0.03 })]),
  ...family('FootstepsStone', [[220], [260]], (f) => [0.07, tone(0.12, f, { f1: f * 0.6 }), noise(0.3, 900, { v: 0.15, t: 0.02 })]),
  ...family('FootstepsSwamp', [[2600], [2200]], (f) => [0.05, noise(0.15, f, { f1: f * 1.8, hold: true, a: 0.04 }), ...bubbles(3, 0.12, 300, 600, 0.1)]),
  ...family('FootstepsWood', [[0], [1]], (v) => [0.22, ...buildStepWoodFoley(v)]),
  // the player's people
  ...family('MaleHit', [[0.75, 0.26, 190], [0.75, 0.31, 170], [0.75, 0.3, 178], [0.65, 0.24, 210], [0.75, 0.21, 165], [0.7, 0.25, 155], [0.7, 0.36, 168], [0.7, 0.32, 185], [0.7, 0.21, 205]], (p, d, f) => grunt(p, d, f, MAN)),
  ...family('FemaleHit', [[0.75, 0.2, 380], [0.7, 0.22, 440], [0.7, 0.26, 400]], (p, d, f) => grunt(p, d, f, WOMAN)),
  PlayerDead1: [0.45, ...[[196, 0], [174.6, 0.55], [155.6, 1.1], [130.8, 1.65]].flatMap(([f, t]) => [tone(1.25, f, { t, w: 'tri', a: 0.04 }), tone(1.25, f / 2, { t, v: 0.8, a: 0.05 })])],
  // enemies
  ...family('EnemySoldierHit', [[0.75, 0.37, 120], [0.75, 0.46, 135], [0.75, 0.4, 112]], (p, d, f) => grunt(p, d, f, [220, 420, 1300], { rough: 0.3 })),
  ...family('DeadEnemySoldier', [[0.75, 0.59, 150], [0.7, 0.69, 160]], (p, d, f) => cry(p, d, f, IMP, { rough: 0.3 })),
  ...family('EnemyHeavyHit', [[0.75, 0.78, 78], [0.75, 0.69, 92], [0.75, 0.62, 86]], (p, d, f) => grunt(p, d, f, OGRE, { rough: 0.4 })),
  ...family('DeadEnemyHeavy', [[0.75, 0.67, 100], [0.75, 1, 88]], (p, d, f) => cry(p, d, f, OGRE, { rough: 0.45, breath: 0.3 })),
  ...family('EnemyHealerHit', [[0.75, 0.73, 290], [0.75, 0.59, 330], [0.7, 0.69, 370]], (p, d, f) => grunt(p, d, f, [760, 1250, 2500])),
  ...family('DeadEnemyHealer', [[0.75, 0.75, 360], [0.75, 0.8, 390]], (p, d, f) => cry(p, d, f, [840, 1280, 2500])),
  ...family('EnemyLeaderHit', [[0.75, 0.67, 110], [0.75, 0.67, 130], [0.75, 0.57, 140]], (p, d, f) => beast(p, d, f, [430, 1080, 1900])),
  ...family('DeadEnemyLeader', [[0.8, 0.82, 125], [0.75, 0.76, 145]], (p, d, f) => [...beast(p, d, f * 1.2, [540, 1300, 2000], { f1: f * 0.5 }), noise(0.12, 2600, { v: 0.5 })]),
  ...family('FireGolemHit', [[0.55, 0.49, 74], [0.55, 0.58, 66], [0.5, 0.55, 80]], (p, d, f) => [...beast(p, d, f, [300, 620, 1200]), tone(0.2, 80, { f1: 50 })]),
  ...family('DeadFireGolem', [[0.55, 0.68, 80], [0.55, 0.67, 88]], (p, d, f) => [...beast(p, d, f, [280, 600, 1300], { f1: f * 0.5 }), noise(d, 500, { f1: 200, v: 0.6 }), tone(0.3, 70, { t: 0.2, f1: 40 })]),
  ...family('SpecterHit', [[0.5, 0.6, 340], [0.5, 0.72, 300], [0.45, 0.7, 900]], ghost),
  ...family('DeadSpecter', [[0.55, 0.64, 400], [0.5, 0.82, 440]], (p, d, f) => [...ghost(p, d, f * 1.4), noise(d, 2400, { f1: 1500, v: 4 })]),
  ...family('Undead', [[0.5, 0.68, 95], [0.14, 1.9, 82], [0.12, 0.7, 90]], (p, d, f) => [p, voice(d, f, [620, 1200, 1900], { f1: f * 0.8, rough: 0.7, breath: 0.45, a: 0.12 })]),
  // beasts
  ...family('AlligatorAttack', [[0.8, 0.58, 62], [0.75, 0.58, 74]], (p, d, f) => beast(p, d, f, [170, 420, 900])),
  ...family('HogAttack', [[0.7, 0.22, 170], [0.7, 0.29, 150]], (p, d, f) => beast(p, d, f, [690, 1150, 2000])),
  ...family('PumaAttack', [[0.8, 0.58, 130], [0.8, 0.38, 190]], (p, d, f) => [...beast(p, d, f * 1.4, [600, 1500, 2300], { f1: f * 0.6 }), noise(d, 1600, { v: 0.4, t: 0.04 })]),
  ...family('WolfAttack', [[0.75, 0.14, 230], [0.75, 0.15, 210]], (p, d, f) => beast(p, d, f, [540, 1000, 1900])),
  ...family('SnakeAttack', [[0.5, 0.32, 6200], [0.45, 0.35, 5600]], (p, d, f) => [p, noise(d, f, { hold: true, a: 0.08, q: 1.2 })]),
  ...family('SpiderAttack', [[0.36, 0.48, 2500], [0.36, 0.6, 4200]], (p, d, f) => [p, ...Array.from({ length: Math.round(d / 0.05) }, (_, i) => noise(0.05, f * (1 + (i % 3) * 0.08), { t: i * 0.05, q: 4 }))]),
  ...family('FishHit', [[0.6, 0.5, 1700], [0.6, 0.66, 1300], [0.65, 0.44, 1000]], (p, d, f) => [p, noise(d * 0.5, f, { q: 1.5, f1: f * 0.7 }), noise(0.1, f * 1.2, { t: d * 0.35, q: 2, v: 0.7 }), ...bubbles(3, d, 500, 900, 0.3)]),
  // the country by day, by night, under attack
  ...family('Day', [[4200, 5], [2900, 4], [2200, 6]], (f, n) => [0.06, ...Array.from({ length: n * 5 }, (_, i) => tone(0.09, f * (1 + (i % 3) * 0.06), { t: Math.floor(i / 3) * 1.15 + (i % 3) * 0.13 + 0.2, f1: f * (1.12 + (i % 2) * 0.1), hold: true, a: 0.02 }))]),
  ...family('Night', [[4700], [1150]], (f) => [0.04, ...Array.from({ length: 26 }, (_, i) => tone(0.12, f, { t: i * 0.3 + (i % 4) * 0.02, vib: 0.02, hold: true, a: 0.03 }))]),
  Night3: [0.05, ...[0.3, 1.1, 1.5, 4.2, 5.0, 5.4].map((t) => tone(0.45, 395, { t, f1: 370, hold: true, a: 0.08 }))],
  ...family('Wave', [[87], [98], [73]], (f) => [0.06, ...[0, 1.6, 3.4, 5.2, 7].map((t, i) => voice(2, f * (1 + (i % 3) * 0.12), [380, 720, 1400], { t, f1: f * 0.9, rough: 0.5, breath: 0.4, a: 0.6 }))]),
};

// ───────────────────────────── the music ─────────────────────────────

/** A note's pitch: semitones from A2 (110 Hz). */
const note = (semitones) => 110 * 2 ** (semitones / 12);
const pad = (t, d, notes, v = 0.5) => notes.map((s) => tone(d, note(s), { t, w: 'tri', hold: true, a: d * 0.35, v, vib: 0.004 }));
const pluck = (t, s, v = 0.4) => [tone(1.4, note(s), { t, w: 'tri', v, a: 0.008 }), tone(0.7, note(s + 12), { t, v: v * 0.3, a: 0.008 })];
const drum = (t, v = 1) => [tone(0.32, 110, { t, f1: 48, v: v * 1.3 }), noise(0.06, 700, { t, v: v * 0.3 })];

/** How the music is: `seconds` long, over and over (`loop`) or once. */
export const MUSIC = {
  // D major, slow and open: once, as the day breaks
  Day: [0.5, ...pad(0, 5, [5, 12, 21]), ...pad(4.4, 5, [10, 14, 22]), ...pad(8.8, 5, [0, 16, 19]), ...pad(13.2, 5, [5, 12, 17, 21]), ...[[0.6, 29], [1.6, 26], [2.6, 33], [4.9, 34], [5.9, 31], [6.9, 29], [9.3, 28], [10.3, 31], [11.3, 33], [13.6, 29], [14.6, 26], [15.4, 24], [16.2, 17]].flatMap(([t, s]) => pluck(t, s))],
  // A minor, low and wide: once, as night falls
  Night: [0.6, ...pad(0, 8, [-12, 0, 3], 0.6), ...pad(7, 8, [-14, -2, 5], 0.6), ...pad(14, 8, [-16, -4, 3], 0.6), ...pad(20.5, 8, [-12, 0, 7], 0.6), ...[[2, 24], [3.4, 27], [5, 26], [9, 22], [11, 19], [16, 20], [18, 15], [22.5, 12]].flatMap(([t, s]) => pluck(t, s, 0.3))],
  // a drum and a bass that does not let go: over and over while a wave is on
  Wave: [0.7, ...Array.from({ length: 8 }, (_, bar) => [
    ...[0, 0.6, 0.9, 1.2, 1.8, 2.1].flatMap((t, i) => drum(bar * 2.4 + t, i % 3 === 0 ? 1 : 0.55)),
    ...Array.from({ length: 8 }, (_, i) => tone(0.28, note([0, 0, 3, 0, -2, 0, 1, 0][i] + [-12, -12, -16, -14][bar % 4]), { t: bar * 2.4 + i * 0.3, w: 'saw', v: 0.35, a: 0.01 })),
    ...pad(bar * 2.4, 2.4, [[0, 3, 7], [0, 3, 8], [-4, 3, 8], [-2, 2, 7]][bar % 4], 0.22),
  ]).flat()],
  // the menu: the day's tune, graver
  Menu: [0.55, ...pad(0, 8, [-12, 0, 7, 15]), ...pad(7, 8, [-16, -4, 8, 15]), ...pad(14, 8, [-9, 3, 10, 19]), ...pad(21, 8, [-14, -2, 7, 17]), ...[[1, 24], [2, 27], [3, 31], [5, 29], [8, 27], [9, 24], [10, 20], [12, 22], [15, 22], [16, 27], [17, 34], [19, 31], [22, 29], [23, 26], [24, 22], [26, 24]].flatMap(([t, s]) => pluck(t, s, 0.3))],
};
