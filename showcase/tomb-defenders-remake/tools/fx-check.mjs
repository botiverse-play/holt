// Checks the effects of game.dl (src/fx.js, src/particles.js) in Node: no browser, no engine.
//
//   node tools/fx-check.mjs
//
// 1. The tables: every particle record and effect list of the sheet is read, and every particle an effect names
//    is a record that exists.
// 2. Every particle record spawns and ages: no value that is not a number, and the billboards are finite.
// 3. On the battle island: what the sheet says happens does happen — a hit on a wooden fence shows wood chips
//    and wobbles it, a stone wall that dies breaks, a campfire smokes, a portal fogs, a body above 50 degrees
//    burns, a downed krafteer calls for help, a fireball's hit burns for two seconds, a wave's end shakes the camera.
// 4. The motion, the footsteps, the wobble and the shake have the original's numbers.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Effects, readEffects } from '../src/fx.js';
import { Particles } from '../src/particles.js';
import { createSimulation } from '../src/sim/world.js';
import { SimulationView } from '../src/show.js';
import { readSheets } from '../src/world.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);
const tables = readEffects(sheets.game);

// 1. the tables
const lists = [...tables.fx.values()];
const named = lists.flatMap((l) => [...l.react.values(), ...l.emit, ...l.cause.values(), ...(l.footsteps ? [l.footsteps] : [])].flatMap((r) => r.particles));
const missing = [...new Set(named.filter((name) => !tables.particles.has(name)))];
if (missing.length) fail(`tables: effects name ${missing.length} particles that are not records: ${missing.slice(0, 5).join(', ')}`);
if (tables.particles.size !== 39) fail(`tables: ${tables.particles.size} particle records, expected 39`);
// the sheet has 188 entries; "WoodFloor" is written twice
if (tables.fx.size !== 187 || sheets.game.fx.length !== 188) fail(`tables: ${tables.fx.size} effect lists from ${sheets.game.fx.length} entries, expected 187 of 188`);

// 2. every record spawns and ages
const drawn = [];
const pool = { capacity: 1e9, live: [], renderer: { setBillboards: (items) => drawn.push(items) } };
for (const def of tables.particles.values()) {
  try {
    for (let i = 0; i < 40; i++) Particles.prototype.spawn.call(pool, def, [10, 1, 10], { scale: 1 });
  } catch (err) {
    fail(`spawn: ${def.id} does not spawn — ${err.message}`);
  }
}
if (pool.live.length !== tables.particles.size * 40) fail(`spawn: ${pool.live.length} particles from ${tables.particles.size} records x 40`);
for (let i = 0; i < 240; i++) Particles.prototype.update.call(pool, 1 / 60);
const items = drawn[drawn.length - 1];
const bad = items.filter((b) => ![...b.position, b.width, b.height, b.opacity, ...b.color].every(Number.isFinite) || b.opacity < 0 || b.opacity > 1 || b.width < 0);
if (bad.length) fail(`age: ${bad.length} billboards are not finite (${JSON.stringify(bad[0])})`);
if (pool.live.length === 0) fail('age: no particle lived for four seconds');

// 2b. how a record moves (ParticleEffect.b and .d), each rule with numbers worked out by hand
{
  const base = { id: 'x', sprite: 'x', amount: [1, 1], time: [4, 4], delay: [0, 0], fadeInTime: [0, 0], size: [1, 1], startSize: [1, 1], endSize: [1, 1], offsetX: [0, 0], offsetY: [0, 0], offsetZ: [0, 0], velX: [0, 0], velY: [0, 0], velZ: [0, 0], gravity: 0, startColor: [1, 1, 1, 1], endColor: [1, 1, 1, 0], interpolation: 'linear' };
  const run = (over, seconds, options = {}) => {
    let shown = [];
    const one = { capacity: 10, live: [], renderer: { setBillboards: (list) => (shown = list) } };
    Particles.prototype.spawn.call(one, { ...base, ...over }, [10, 1, 20], options);
    for (let i = 0; i < Math.round(seconds * 100); i++) {
      options.each?.(i);
      Particles.prototype.update.call(one, 0.01);
    }
    return shown[0];
  };
  const near = (name, got, want, slack = 0.011) => {
    if (!(Math.abs(got - want) <= slack)) fail(`motion: ${name} is ${got}, not ${want}`);
  };
  near('where one starts: half the sprite up', run({}, 0.01, { size: 2 }).position[1], 2);
  near('an offset along x, in sprites', run({ offsetX: [0.5, 0.5] }, 0.01, { size: 2 }).position[0], 11);
  near('an offset along y, in sprites', run({ offsetY: [0.5, 0.5] }, 0.01, { size: 2 }).position[2], 21);
  near('an offset upwards, in cells', run({ offsetZ: [0.5, 0.5] }, 0.01, { size: 2 }).position[1], 2.5);
  const thrown = { velX: [1, 1], velY: [2, 2], velZ: [5, 5], gravity: 9 };
  near('x after a second', run(thrown, 1).position[0], 11);
  near('y after a second', run(thrown, 1).position[2], 22);
  near('the height after a second', run(thrown, 1).position[1], 1.5 + 5 - 4.5, 0.06);
  if (run({ ...thrown, delay: [1, 1] }, 0.5)) fail('motion: one still waiting its delay is drawn');
  near('x a second after a delay of one', run({ ...thrown, delay: [1, 1] }, 2).position[0], 11, 0.021);
  near('the size halfway', run({ size: [2, 2], startSize: [0.5, 0.5], endSize: [1.5, 1.5] }, 2).width, 2);
  near('the size at the start', run({ size: [2, 2], startSize: [0.5, 0.5], endSize: [1.5, 1.5] }, 0.01).width, 1);
  near('the size of an effect with a scale', run({ size: [2, 2] }, 1, { scale: 0.5 }).width, 1);
  near('pow4 at a quarter: the size', run({ endSize: [2, 2], interpolation: 'pow4' }, 1).width, 1 + 0.5 ** 4 / 2, 0.002);
  near('pow4 at a quarter: the opacity', run({ interpolation: 'pow4' }, 1).opacity, 1 - 0.5 ** 4 / 2, 0.002);
  near('pow4 at three quarters', run({ interpolation: 'pow4' }, 3).opacity, 0.5 ** 4 / 2, 0.002);
  near('pow2 at a quarter', run({ interpolation: 'pow2' }, 1).opacity, 1 - 0.5 ** 2 / 2, 0.002);
  near('a fade-in halfway', run({ fadeInTime: [2, 2], endColor: [1, 1, 1, 1] }, 1).opacity, 0.5);
  near('the colour halfway', run({ endColor: [0, 1, 1, 1] }, 2).color[0], 0.5);
  const carrier = { x: 5, y: 5, removed: false };
  near('one that follows', run({}, 1, { follow: carrier, each: (i) => { if (i === 50) carrier.x = 8; } }).position[0], 13);
  // what the original never reads
  const unread = readEffects({ particles: [{ children: [{ tag: 'particle', id: 'p', minOffset: '5 5', maxOffset: '5 5', minDirection: '1 1', maxDirection: '1 1', minSpeed: 3, maxSpeed: 3 }] }], fx: [] }).particles.get('p');
  const still = run({ ...unread }, 0.5);
  if (still.position[0] !== 10 || still.position[2] !== 20) fail(`motion: minOffset and minSpeed move one to ${still.position}; the original does not read them`);
  if (unread.startColor.join() !== '1,1,1,1' || unread.endColor.join() !== '1,1,1,0') fail('tables: a record without colours goes from white to clear');
  if (tables.particles.get('Help').size.join() !== '0.5,0.5') fail('tables: the size of Help is 0.5');
  if (unread.sprite !== 'p') fail('tables: a record without a sprite takes the one named like it');
  // `on` with two names is both; amounts are min + whole part
  const both = readEffects({ particles: [], fx: [{ id: 'f', children: [{ tag: 'react', on: 'Attack Hit', shake: 2 }, { tag: 'cause', on: 'Attack Hit' }] }] }).fx.get('f');
  if (!both.react.has('Attack') || !both.react.has('Hit') || !both.cause.has('Hit')) fail('tables: an effect on "Attack Hit" is not on both');
  if (both.cause.get('Hit')?.duration !== 1) fail('tables: a cause without a duration lasts one second');
}

// 3. the battle island
const sim = createSimulation(sheets, 'battle_island', { seed: 1, player: true });
for (let i = 0; i < 240; i++) sim.step(1 / 60); // four seconds: the wave's first enemies have come out
const spawned = [];
const hooks = { place: (e) => [e.x, 0, e.y], size: () => 1, shake: 0, wobbles: [], vibrate: 0 };
const sink = { spawn: (def) => spawned.push(def.id), clear() {} };
const effects = new Effects(tables, sink, {
  place: hooks.place,
  size: hooks.size,
  shake: (amount) => { hooks.shake += amount; },
  wobble: (e, amount) => hooks.wobbles.push([e.dna.id, amount]),
  vibrate: (seconds) => { hooks.vibrate += seconds; },
});
effects.consume(sim);
const emit = (type, a, b = -1) => {
  sim.emit(type, a, b);
  effects.consume(sim);
};
const has = (name) => spawned.includes(name);
const since = (mark) => spawned.slice(mark);

// the enemies' lists are not named by their records: they are the ones named like their sprites
let mark = spawned.length;
const soldier = sim.entities.find((e) => e.waveFlag && e.valid());
if (!soldier) fail('react: no enemy has come out of the portals after four seconds');
else {
  mark = spawned.length;
  emit('hit', soldier.id);
  if (!since(mark).includes('Bleed')) fail(`react: a hit on ${soldier.dna.id} shows no Bleed (its lists: ${effects.listsOf(soldier.dna).map((l) => l.id)})`);
  mark = spawned.length;
  emit('death', soldier.id);
  if (!since(mark).includes('Bleed')) fail(`react: the death of ${soldier.dna.id} shows no Bleed`);
}
const fence = sim.spawn(sim.registry.get('wood_fence'), 20, 20);
mark = spawned.length;
emit('hit', fence.id);
if (!since(mark).includes('HitWood')) fail('react: a hit on a wood fence shows no HitWood');
if (!hooks.wobbles.some(([id, amount]) => id === 'wood_fence' && amount >= 0.5 && amount <= 1)) fail('react: a hit on a wood fence does not wobble it by the record\'s 0.5..1');
const wall = sim.entities.find((e) => e.dna.id === 'stone_wall');
mark = spawned.length;
emit('death', wall.id);
if (!since(mark).includes('BreakStone')) fail('react: a stone wall that dies shows no BreakStone');
mark = spawned.length;
emit('equip', sim.player.id);
emit('pick', sim.player.id);
emit('consume', sim.player.id);
if (!since(mark).includes('Healing')) fail('react: eating shows no Healing');
mark = spawned.length;
emit('waveEnd', 1, 1);
if (hooks.shake < 2) fail(`react: the end of a wave shook the camera by ${hooks.shake}, not by the two records' 1 each`);
if (!since(mark).includes('LevelUp') && !hooks.vibrate) fail('react: the end of a wave shows nothing');

// a tower's fireball: FireHit where it landed, one burst of the record's 3 every 0.25 s for the 2 s its own list
// (TowerFireball) gives — not the 4 s of the list named like its sprite (Emitter.c: `rate` is the time between two bursts)
const ball = sim.spawn(sim.registry.get('tower_fireball'), 20, 22);
mark = spawned.length;
emit('attack', ball.id, fence.id);
for (let i = 0; i < 300; i++) effects.update(1 / 60, sim);
const burns = since(mark).filter((id) => id === 'FireHit').length;
if (burns < 19 || burns > 27) fail(`cause: a tower fireball's hit showed FireHit ${burns} times in 5 s, expected about 24 (a burst of 3 every 0.25 s for 2 s)`);

// DnaEffects.<init>: a record's lists are the one named like the record, and the ones its `fx` names — no other.
// Nearly every record has modifyExplode set, and none but Explosion itself takes the Explosion list: a death does
// not shake the camera. A body does not take the living animal's list because it is drawn with its sprite.
{
  const idsOf = (id) => effects.listsOf(sim.registry.get(id)).map((l) => l.id).join(' ');
  const want = { explosion: 'Explosion', dead_rabbit: 'DeadRabbit', baby_hog: 'BabyHog', corn_tree: 'CornTree', stone_axe: 'StoneAxe WoodItem', wood_fence: 'WoodFence WoodStructure', enemy_soldier: 'EnemySoldier', tower_fireball: 'TowerFireball' };
  for (const [id, lists] of Object.entries(want)) {
    const got = idsOf(id).split(' ').filter((n) => effects.tables.fx.has(n)).join(' ');
    const expected = lists.split(' ').filter((n) => effects.tables.fx.has(n)).join(' ');
    if (got !== expected) fail(`lists: ${id} takes the lists [${got}], not [${expected}]`);
  }
  const before = hooks.shake;
  for (const id of ['corn_tree', 'enemy_soldier', 'krafteer', 'flower', 'wood_fence']) {
    const e = sim.entities.find((x) => x.dna.id === id && !x.removed) ?? sim.spawn(sim.registry.get(id), 22, 22);
    emit('death', e.id);
  }
  if (hooks.shake !== before) fail(`react: the deaths of a plant, a soldier, a krafteer and a fence shook the camera by ${hooks.shake - before}; only what its own list says shakes`);
}

// something frozen shows Frozen once every 8 seconds (the list's `rate`), not 8 times a second
const cold = sim.entities.find((e) => e.dna.id === 'stone_wall' && e.valid());
cold.temperature = -20;
mark = spawned.length;
for (let i = 0; i < 60 * 24; i++) {
  cold.temperature = -20;
  effects.update(1 / 60, sim);
}
const frost = since(mark).filter((id) => id === 'Frozen').length;
if (frost < 6 || frost > 16) fail(`emit: a frozen wall showed Frozen ${frost} times in 24 s, expected 9 to 12 (3 bursts of 3 or 4)`);
cold.temperature = 0;

// a state has one countdown for all that are in it: two frozen walls show it in the same frame, and the states are
// independent — a thing both frozen and infected shows both
{
  const walls = sim.entities.filter((e) => e.dna.id === 'stone_wall' && e.valid()).slice(0, 2);
  const at = [[], []];
  const real = effects.play;
  let both = false;
  let frame = 0;
  effects.play = function (effect, e) {
    const i = walls.indexOf(e);
    if (i >= 0 && effect.particles.includes('Frozen')) at[i].push(frame);
    if (e === walls[0] && effect.particles.includes('PoisonHit')) both = true;
  };
  for (; frame < 60 * 20; frame++) {
    walls.forEach((w) => { w.temperature = -20; });
    walls[0].infection = 5;
    effects.update(1 / 60, sim);
  }
  effects.play = real;
  walls.forEach((w) => { w.temperature = 0; w.infection = 0; });
  if (at[0].length < 2 || at[0].join() !== at[1].join()) fail(`emit: two frozen walls show it at frames ${at[0]} and ${at[1]}; the state has one countdown`);
  if (!both) fail('emit: a wall both frozen and infected does not show the infection');
}
// Injured: what can be saved and lies at health 0 calls for help, once every ten seconds
{
  const down = sim.spawn(sim.registry.get('krafteer'), 26, 26);
  down.health = 0;
  mark = spawned.length;
  for (let i = 0; i < 60 * 21; i++) effects.update(1 / 60, sim);

  const calls = since(mark).filter((id) => id === 'Help').length;
  if (calls !== 2 && calls !== 3) fail(`emit: a downed krafteer showed Help ${calls} times in 21 s, expected 2 or 3 (every ten seconds)`);

  down.removed = true;
}
// at most ten emitters on one thing, and a cause counts
{
  const target = sim.spawn(sim.registry.get('stone_wall'), 28, 28);
  for (let i = 0; i < 30; i++) effects.react(ball, 'Attack', target);
  const n = effects.stateOf(target).list.length;
  if (n !== 10) fail(`cause: thirty fireballs leave ${n} emitters on a wall, not 10`);
}

// the emitters: a campfire smokes, a portal fogs, a hot body burns, a cold one freezes, an infected one shows it
mark = spawned.length;
for (let i = 0; i < 180; i++) effects.update(1 / 60, sim);
if (!since(mark).includes('Smoke')) fail('emit: the campfire does not smoke');
if (!since(mark).includes('Fog')) fail('emit: the portals do not fog');
fence.temperature = 60;
mark = spawned.length;
for (let i = 0; i < 120; i++) effects.update(1 / 60, sim);
if (!since(mark).includes('Burning')) fail('emit: a body at 60 degrees does not burn');
fence.temperature = -5;
mark = spawned.length;
for (let i = 0; i < 600; i++) effects.update(1 / 60, sim);
if (!since(mark).includes('Frozen')) fail('emit: a body at -5 degrees does not freeze');
fence.temperature = 0;
fence.infection = 10;
mark = spawned.length;
for (let i = 0; i < 240; i++) effects.update(1 / 60, sim);
if (!since(mark).includes('PoisonHit')) fail('emit: an infected body shows nothing');

// footsteps: on the ground whose name has a list, each time the swing of the walk comes round — by the ground covered
{
  const step = [...tables.fx.values()].filter((l) => l.footsteps).map((l) => l.id);
  const sand = sim.registry.get('sand') ?? sim.terrain.find((t) => t.name === 'Sand');
  const fields = sim.terrain.find((t) => t.fx?.includes('Grass'));
  const steps = (ground, perFrame, cells, isPlayer) => {
    const w = isPlayer ? sim.player : sim.spawn(sim.registry.get('krafteer'), 30, 30);
    let n = 0;
    const real = effects.play;
    effects.play = (effect) => { n += [...tables.fx.values()].some((l) => l.footsteps === effect) ? 1 : 0; };
    effects.stateOf(w).x = w.x;
    effects.stateOf(w).y = w.y;
    effects.stateOf(w).swing = 0;
    for (let d = 0; d < cells; d += perFrame) {
      w.x += perFrame;
      w.ground = ground;
      effects.update(1 / 60, sim);
    }
    effects.play = real;
    w.x -= cells;
    return n;
  };
  if (!step.includes('Sand') || !sand) fail('footsteps: no list for sand');
  else {
    const other = steps(sand, 0.02, 20, false); // 20 cells at 5.0 radians a cell: 15.9 turns
    if (other < 15 || other > 16) fail(`footsteps: 20 cells on sand are ${other} steps, expected 15 or 16`);
    const own = steps(sand, 0.02, 20, true); // at 4.24 radians a cell: 13.5 turns
    if (own < 13 || own > 14) fail(`footsteps: the player's 20 cells on sand are ${own} steps, expected 13 or 14`);
    if (steps(sand, 0.0005, 5, false) !== 0) fail('footsteps: something that hardly moves steps');
    if (fields && steps(fields, 0.02, 10, false) !== 0) fail('footsteps: a ground whose own name has no list is heard');
  }
}

// what struck things and the camera do: a wobble swings about the thing's own size, a shake lasts its seconds
{
  const fake = { sim: { time: 0 }, wobbles: new Map([[1, { at: 0, seconds: 0.5 }]]) };
  const sizes = [];
  for (; fake.sim.time <= 0.6; fake.sim.time += 0.01) sizes.push(SimulationView.prototype.wobbleOf.call(fake, { id: 1 }));
  if (Math.max(...sizes) < 1.05 && Math.min(...sizes) > 0.95) fail('wobble: a struck thing does not change its size');
  if (Math.max(...sizes) > 1.35 || Math.min(...sizes) < 0.65) fail(`wobble: a struck thing is drawn ${Math.min(...sizes)}..${Math.max(...sizes)} times its size`);
  if (sizes.at(-1) !== 1 || fake.wobbles.size) fail('wobble: a wobble does not end');
  // SwingOut(2, 10, 5, 0.35) at a fifth of the way, worked out by hand: 1 + 0.35 x 2^-2 x sin(4 pi) = 1
  fake.wobbles.set(1, { at: 0, seconds: 1 });
  fake.sim.time = 0.1; // 1 + 0.35 x 2^-1 x sin(4.5 pi)
  const tenth = SimulationView.prototype.wobbleOf.call(fake, { id: 1 });
  if (Math.abs(tenth - 1.175) > 1e-6) fail(`wobble: at a tenth of its time it is ${tenth}, not 1.175`);
  const cam = { sim: { time: 0, step() {}, events: [] }, effects: { consume() {}, update() {} }, particles: { update() {} }, shakeLeft: 1, shakeNext: 0, shakeX: 0, shakeZ: 0 };
  const places = [];
  for (let i = 0; i < 90; i++) {
    SimulationView.prototype.stepOnce.call(cam);
    places.push(cam.shakeX);
  }
  const shaken = places.slice(0, 59).filter((x) => x !== 0).length;
  if (shaken < 57) fail(`shake: a shake of one second moved the camera in ${shaken} of 59 frames`);
  if (places.slice(62).some((x) => x !== 0)) fail('shake: the camera still shakes after its second');
  if (places.some((x) => Math.abs(x) > 0.3)) fail('shake: the camera went farther than 0.3 cells');
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
const kinds = [...new Set(spawned)].sort().join(' ');
console.log(`${tables.particles.size} particle records and ${tables.fx.size} effect lists; ${named.length} particle names, all records; every record spawns and ages; ${spawned.length} particles played on the battle island — ${kinds} — the effects hold`);
