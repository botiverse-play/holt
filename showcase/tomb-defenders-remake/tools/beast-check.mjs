// Checks the animals (src/beasts.js) and the plants (src/props.js), in Node: no browser, no GPU.
//
//   node tools/beast-check.mjs
//
// Every animal's mesh is bound to its own bones and baked as the page bakes it; what walks touches the ground in
// every frame and its planted feet stay where they are; every clip comes round; the dead lie low. Every animal the
// sheet has is drawn as one, at the size of the original's sprite, the dead ones lying; and every part of every
// plant has a colour and stands on the ground.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bakeSkinnedCrowd3D, encodeCrowdAnimParam3D, evaluateCrowdVertexSampleCPU3D } from '@holtjs/stage/entity';
import { BEASTS, BEAST_KINDS, buildBeast } from '../src/beasts.js';
import { CLIPS, FIGURE_KINDS, SAMPLE_FPS } from '../src/figure.js';
import { SHAPES, layersOf, lookOf, tones } from '../src/props.js';
import { buildShapes } from '../src/shapes.js';
import { SimulationView } from '../src/show.js';
import { Simulation } from '../src/sim/world.js';
import { buildWorld, readSheets } from '../src/world.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(root, 'data', `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);
const CLIP = Object.fromEntries(CLIPS.map((c, i) => [c.name, i]));
const FLOATS = new Set(['bird', 'bees', 'fish', 'shark']); // what is not on the ground while it lives
const FOUR = ['hog', 'puma', 'wolf'];

// ── the models ──
for (const kind of BEAST_KINDS) {
  const b = buildBeast(kind);
  const where = (msg) => fail(`${kind}: ${msg}`);
  const v = b.geometry.vertices;
  const count = v.length / 8;
  if (b.geometry.indices.some((i) => i >= count)) where('an index points past the vertices');
  const painted = new Set();
  const bound = new Set();
  for (let i = 0; i < count; i++) {
    bound.add(b.jointIndices[i * 4]);
    if (b.jointIndices[i * 4] >= b.bones || b.jointWeights[i * 4] !== 1) where(`vertex ${i} is not bound to one of its ${b.bones} bones`);
    if (Math.abs(Math.hypot(v[i * 8 + 3], v[i * 8 + 4], v[i * 8 + 5]) - 1) > 1e-4) where(`vertex ${i} has no unit normal`);
    painted.add(Math.floor(v[i * 8 + 6] * b.palette.length));
  }
  if (painted.size !== b.palette.length) where(`the mesh is painted with ${painted.size} of its ${b.palette.length} colours`);
  if (BEASTS[kind].bones.some((bone, i) => i > 0 && !bound.has(i))) where(`no part hangs on ${BEASTS[kind].bones.filter((_, i) => !bound.has(i)).map((x) => x.name).join(', ')}`);
  BEASTS[kind].bones.forEach((bone, i) => {
    if (bone.parent >= i) where(`${bone.name} comes before its parent`);
  });
  const baked = bakeSkinnedCrowd3D({
    bindGeometry: b.geometry, jointIndices: b.jointIndices, jointWeights: b.jointWeights, jointCount: b.bones,
    clips: CLIPS.map((c) => ({ name: c.name, duration: c.duration, sampleFps: SAMPLE_FPS, loop: true })),
    evaluateJointMatrix: b.evaluate, autoTimeAdvance: false,
  });
  const at = (clip, phase) => {
    const param = encodeCrowdAnimParam3D(CLIP[clip], phase);
    return Array.from({ length: count }, (_, i) => evaluateCrowdVertexSampleCPU3D(baked, i, param, 0).position);
  };
  // long: about a cell
  const rest = at('idle', 0);
  const size = [0, 1, 2].map((k) => Math.max(...rest.map((p) => p[k])) - Math.min(...rest.map((p) => p[k])));
  if (!(Math.max(...size) > 0.4 && Math.max(...size) < 1.3)) where(`it is ${size.map((s) => s.toFixed(2)).join(' × ')} cells`);
  for (const clip of CLIPS) {
    const i = CLIP[clip.name];
    // it comes round: the pose at the end is the pose at the start
    for (let j = 0; j < b.bones; j++) {
      const [p, q] = [new Float32Array(16), new Float32Array(16)];
      b.evaluate(i, 0, 0, j, p);
      b.evaluate(i, 0, 1, j, q);
      if (p.some((x, k) => Math.abs(x - q[k]) > 1e-4)) {
        where(`${clip.name} does not come round (${BEASTS[kind].bones[j].name})`);
        break;
      }
    }
    const still = at(clip.name, 0);
    let moved = 0;
    for (let s = 0; s <= 12; s++) {
      const now = at(clip.name, s / 12);
      const low = Math.min(...now.map((p) => p[1]));
      const onGround = !FLOATS.has(kind) || (clip.name === 'down' && kind !== 'bees');
      const most = kind === 'rabbit' && clip.name === 'walk' ? 0.25 : 0.02; // a rabbit hops
      if (onGround && (low < -0.02 || low > most)) where(`in ${clip.name} at ${(s / 12).toFixed(2)} its lowest point is at ${low.toFixed(3)}`);
      now.forEach((p, k) => {
        moved = Math.max(moved, Math.hypot(...p.map((x, d) => x - still[k][d])));
      });
    }
    if (clip.name === 'down' ? moved > 1e-3 && kind !== 'bees' : moved < 0.02) where(`in ${clip.name} it moves by ${moved.toFixed(3)}`);
  }
  // the planted feet carry the body by what its walk says
  if (FOUR.includes(kind)) {
    const bone = BEASTS[kind].bones.findIndex((x) => x.name === 'shinFL');
    const sole = Array.from({ length: count }, (_, i) => i).filter((i) => b.jointIndices[i * 4] === bone && v[i * 8 + 1] < 0.051);
    const foot = (phase) => {
      const p = at('walk', phase);
      return sole.reduce((s, i) => s + p[i][2], 0) / sole.length;
    };
    const step = foot(0.02) - foot(0.48);
    const want = (b.cycle / 2) * 0.92;
    if (Math.abs(step - want) > want * 0.2) where(`a planted foot goes back ${step.toFixed(3)} where the body goes on ${want.toFixed(3)}: it slides`);
    const lift = Math.max(...[0.6, 0.7, 0.75, 0.8, 0.9].map((s) => Math.min(...at('walk', s).filter((_, i) => b.jointIndices[i * 4] === bone).map((p) => p[1]))));
    if (lift < 0.02) where(`its forefoot is not lifted on the way forward (${lift.toFixed(3)})`);
  }
  // the dead are lower than the living
  if (['hog', 'puma', 'wolf', 'rabbit'].includes(kind)) {
    const tall = Math.max(...at('down', 0).map((p) => p[1]));
    if (tall > size[1] * 0.8) where(`dead, it still stands ${tall.toFixed(2)} high of ${size[1].toFixed(2)}`);
  }
}

// ── what is drawn for which record ──
const sim = new Simulation(sheets, 'archipelago', { seed: 1, player: true });
const ids = [...sim.registry.dnas.keys()];
const ANIMALS = ['hog', 'tamed_hog', 'baby_hog', 'wolf', 'tamed_wolf', 'baby_wolf', 'puma', 'baby_puma', 'rabbit', 'baby_rabbit', 'alligator', 'baby_alligator', 'snake', 'baby_snake', 'spider', 'bird', 'bee_swarm', 'crab', 'baby_crab', 'fish', 'shark', 'baby_shark', 'kreep', 'kreep_spawn', 'kreep_bomb'];
const CORPSES = ids.filter((id) => /^dead_/.test(id) && !/tree|enemy/.test(id));
if (CORPSES.length < 11) fail(`the sheet has ${CORPSES.length} dead animals`);
for (const id of [...ANIMALS, ...CORPSES]) {
  const dna = sim.registry.dnas.get(id);
  if (!dna) {
    fail(`the sheet has no ${id}`);
    continue;
  }
  const look = lookOf(id, dna.record);
  if (!BEAST_KINDS.includes(look?.figure)) fail(`${id} is drawn as "${look?.figure ?? look?.shape}", which is no animal`);
  else if (Boolean(look.lying) !== CORPSES.includes(id)) fail(`${id} ${look.lying ? 'lies dead' : 'stands'}`);
  else if (ANIMALS.includes(id) && Math.abs(look.scale - Number(dna.record.sprite.scale)) > 1e-6) fail(`${id} is ${look.scale} cells long, its sprite ${dna.record.sprite.scale}`);
  else if (CORPSES.includes(id) && look.figure !== lookOf(id.slice(5), null)?.figure) fail(`${id} lies there as a ${look.figure}`);
}
const built = buildShapes();
for (const id of ids) {
  const look = lookOf(id, sim.registry.dnas.get(id).record);
  if (!look) continue;
  if (look.shape === 'figure') {
    if (![...FIGURE_KINDS, ...BEAST_KINDS].includes(look.figure)) fail(`${id} has the unknown figure ${look.figure}`);
    continue;
  }
  if (!SHAPES[look.shape]) {
    fail(`${id} has the unknown shape ${look.shape}`);
    continue;
  }
  const bare = built[look.shape].filter((layer) => layer.color === undefined).length;
  if (bare > 0 && look.colors.length === 0) fail(`${id} (${look.shape}) has ${bare} parts to colour and ${look.colors.length} colours`);
}
// a shape's layers are all its parts, each once, and a layer is of one colour
for (const shape of Object.keys(SHAPES)) {
  const layers = layersOf(shape);
  if (layers.flat().sort((a, b) => a - b).join() !== SHAPES[shape].map((_, i) => i).join()) fail(`${shape}: its layers are not its parts`);
  for (const layer of layers) if (new Set(layer.map((i) => SHAPES[shape][i].at(-1).color)).size > 1) fail(`${shape}: a layer has two colours`);
  for (const { geometry } of built[shape]) {
    const n = geometry.vertices.length / 8;
    if (geometry.indices.some((i) => i >= n) || geometry.vertices.some((x) => !Number.isFinite(x))) fail(`${shape}: a layer's mesh is broken`);
  }
}
if (tones([{ color: 1 }, {}, { color: 2 }, {}], [7, 8]).join() !== '1,7,2,8') fail('the colours of a look do not go to the parts without one, in order');
// the plants stand on the ground and are of a tree's, a bush's size
const PLANTS = { tree: [1.2, 1.9], appleTree: [1.2, 1.9], vineTree: [1.2, 1.9], hiveTree: [1.1, 1.9], deadTree: [1.1, 1.9], pine: [1.3, 1.9], deadPine: [1.3, 1.9], palm: [1.2, 1.9], deadPalm: [1.1, 1.9], cactus: [0.9, 1.5], desertTree: [1, 1.9], bamboo: [1.2, 1.9], cornTree: [1.2, 1.9], corn: [0.6, 1.2], bambooCrop: [0.6, 1.2], seedlings: [0.15, 0.5], fern: [0.3, 0.8], bush: [0.25, 0.6], shrub: [0.3, 0.7], straw: [0.25, 0.6], flower: [0.2, 0.5], coral: [0.3, 0.7], stump: [0.2, 0.4], palmStump: [0.2, 0.4], ore: [0.4, 0.8], hand: [0.4, 0.8] };
for (const [shape, [lo, hi]] of Object.entries(PLANTS)) {
  let low = Infinity;
  let high = -Infinity;
  let wide = 0;
  for (const { geometry: { vertices: v } } of built[shape]) {
    for (let i = 0; i < v.length; i += 8) {
      low = Math.min(low, v[i + 1]);
      high = Math.max(high, v[i + 1]);
      wide = Math.max(wide, Math.hypot(v[i], v[i + 2]));
    }
  }
  if (low < -0.16 || low > 0.06) fail(`${shape}: its lowest point is at ${low.toFixed(2)}`);
  if (high < lo || high > hi) fail(`${shape}: it is ${high.toFixed(2)} high, not ${lo} to ${hi}`);
  if (wide > 1.2) fail(`${shape}: it reaches ${wide.toFixed(2)} cells out`);
}

// ── in the picture ──
{
  const crowds = new Map([...FIGURE_KINDS, ...BEAST_KINDS].map((k) => [k, { scale: 1, crowd: { capacity: 64, count: 0, agents: [], setAgent(i, a) { this.agents[i] = a; } } }]));
  let next = 0;
  const poses = new Map();
  const view = { crowds, batch: { addInstance: (g, p) => (poses.set(next, p), next++), setPoseAt() {}, setVisibleAt() {}, setMatrixAt() {}, deleteInstance() {} }, parts: (s) => built[s], shapeIds: (s) => built[s].map((_, i) => `${s}#${i}`), pose: null };
  const battle = new Simulation(sheets, 'battle_island', { seed: 1, player: true });
  const p = battle.player;
  const live = new SimulationView(view, buildWorld(sheets, 'battle_island'), battle);
  const put = (id, dx) => battle.spawn(battle.registry.get(id), p.x + dx, p.y);
  const [hog, baby, dead, egg] = [put('hog', 2), put('baby_hog', 3), put('dead_hog', 4), put('snake_egg', 5)];
  poses.clear();
  live.sync();
  const agents = crowds.get('hog').crowd.agents.slice(0, crowds.get('hog').crowd.count);
  if (agents.map((a) => `${a.clip} ${a.scale}`).sort().join() !== 'down 0.9,idle 0.5,idle 0.9') fail(`a hog, its young and a dead one are drawn as ${agents.map((a) => `${a.clip} ${a.scale}`).join(', ')}`);
  if (![...poses.values()].some((q) => q.scale === 0.35)) fail('a snake\'s egg is not drawn small');
  if (!live.isFigure(hog) || live.isFigure(dead)) fail('a living animal is tapped as a body, a dead one as a thing');
  if (!(live.bodyHeight(hog) > live.bodyHeight(baby))) fail('the middle of a young hog is as high as that of a grown one');
  // its steps are as long as it is: the same ground is more of the cycle for the young one
  const walks = [hog, baby].map((e) => {
    live.walked.set(e.id, { x: e.x, y: e.y, dist: 0.1 });
    return live.stridePhase(e, lookOf(e.dna.id, e.dna.record));
  });
  if (Math.abs(walks[0] - 0.1 / (BEASTS.hog.cycle * 0.9)) > 1e-6 || Math.abs(walks[1] - 0.1 / (BEASTS.hog.cycle * 0.5)) > 1e-6) fail(`after a tenth of a cell the hogs are ${walks.map((w) => w.toFixed(3)).join(' and ')} into their steps`);
  // an animal that leaves its body does not sink away as well; one that leaves none does
  const kreep = put('kreep', 6);
  live.onEvent({ type: 'death', a: hog.id });
  if (live.ghosts.length) fail('a hog that dies sinks away beside the body it leaves');
  live.onEvent({ type: 'death', a: kreep.id });
  if (live.ghosts.length !== 1 || Math.abs(live.ghosts[0].scale - 1.1) > 1e-6) fail(`a kreep that dies does not sink away at its size (${live.ghosts.map((g) => g.scale).join()})`);
  void egg;
}

if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  for (const p of problems.slice(0, 30)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log(`${BEAST_KINDS.length} kinds of beast, ${ANIMALS.length} animals and ${CORPSES.length} dead ones, ${Object.keys(PLANTS).length} plants\n\nthe animals and the plants hold together`);
