// Checks the figures (src/figure.js) and bakes them the way src/render.js does, in Node: no browser, no GPU.
//
//   node tools/figure-check.mjs
//
// The mesh is bound to its bones, the baked palette holds the figure's own matrices frame for frame, every
// clip loops, the feet stay on the ground, the walk swings the feet and carries the body at the speed it
// declares, and the attack lifts the right hand and brings it down in front.
import { bakeSkinnedCrowd3D, encodeCrowdAnimParam3D, evaluateCrowdVertexSampleCPU3D } from '@holtjs/stage/entity';
import { BONES, CLIPS, FIGURE_KINDS, GRIP, SAMPLE_FPS, WALK_SPEED, buildFigure, evaluateJointMatrix, worldOf } from '../src/figure.js';

const problems = [];
const fail = (msg) => problems.push(msg);
const N = BONES.length;

// ---- the mesh
const figure = buildFigure();
const { vertices, indices } = figure.geometry;
const vertexCount = vertices.length / 8;
if (indices.some((i) => i >= vertexCount)) fail('an index points past the vertices');
for (let v = 0; v < vertexCount; v++) {
  const j = figure.jointIndices.subarray(v * 4, v * 4 + 4);
  const w = figure.jointWeights.subarray(v * 4, v * 4 + 4);
  if (j.some((b) => b >= N)) fail(`vertex ${v} names a bone past ${N}`);
  if (Math.abs(w.reduce((a, b) => a + b, 0) - 1) > 1e-6) fail(`vertex ${v} has weights that do not sum to 1`);
  if (Math.abs(Math.hypot(vertices[v * 8 + 3], vertices[v * 8 + 4], vertices[v * 8 + 5]) - 1) > 1e-5) fail(`vertex ${v} has no unit normal`);
}

// ---- the bake
const crowd = bakeSkinnedCrowd3D({
  bindGeometry: figure.geometry,
  jointIndices: figure.jointIndices,
  jointWeights: figure.jointWeights,
  jointCount: N,
  clips: CLIPS.map((c) => ({ name: c.name, duration: c.duration, sampleFps: SAMPLE_FPS, loop: true })),
  evaluateJointMatrix,
  autoTimeAdvance: false, // the page sets every agent's phase itself
});
const palette = crowd.paletteFloats;
if (crowd.clips.length !== CLIPS.length) fail(`the bake holds ${crowd.clips.length} clips, not ${CLIPS.length}`);
if (palette.length !== 64 + crowd.totalFrames * N * 16) fail(`the palette holds ${palette.length} floats, not ${64 + crowd.totalFrames * N * 16}`);
if (crowd.clips.some((c) => c.frameCount !== Math.round(c.duration * SAMPLE_FPS))) fail('a clip was not sampled at the rate asked for');

const mine = new Float32Array(16);
let parity = 0;
for (const clip of crowd.clips) {
  for (let f = 0; f < clip.frameCount; f++) {
    for (let j = 0; j < N; j++) {
      evaluateJointMatrix(clip.index, 0, f / clip.frameCount, j, mine);
      const at = 64 + ((clip.startFrame + f) * N + j) * 16;
      for (let k = 0; k < 16; k++) parity = Math.max(parity, Math.abs(mine[k] - palette[at + k]));
    }
  }
}
if (parity > 1e-6) fail(`a baked frame differs from the figure's own matrix by ${parity}`);

// ---- the clips, evaluated the way the GPU does it
const at = (clip, phase, vertex) => evaluateCrowdVertexSampleCPU3D(crowd, vertex, encodeCrowdAnimParam3D(clip, phase), 0).position;
const all = [...Array(vertexCount).keys()];
const lowest = (clip, phase) => Math.min(...all.map((v) => at(clip, phase, v)[1]));
const dist = (v, p) => Math.hypot(vertices[v * 8] - p[0], vertices[v * 8 + 1] - p[1], vertices[v * 8 + 2] - p[2]);
const nearest = (p) => all.reduce((best, v) => (dist(v, p) < dist(best, p) ? v : best), 0);
// the four corners of each sole, and the right hand (what it holds is drawn there: src/show.js)
const sole = {};
for (const [name, x] of [['L', 0.08], ['R', -0.08]]) {
  sole[name] = [[x + 0.0425, 0.07], [x - 0.0425, 0.07], [x + 0.0425, -0.04], [x - 0.0425, -0.04]].map(([sx, sz]) => nearest([sx, 0, sz]));
}
const corners = [...sole.L, ...sole.R];
// (the head of what it holds — an axe's head is a third of a tile ahead of the grip — moves with the hand's bone)
const HEAD = [GRIP.at[0], GRIP.at[1] + 0.055, GRIP.at[2] + 0.33];
const skin = new Float32Array(16);
const headAt = (clip, phase) => {
  evaluateJointMatrix(clip, 0, phase, GRIP.bone, skin);
  return [0, 1, 2].map((r) => skin[r] * HEAD[0] + skin[4 + r] * HEAD[1] + skin[8 + r] * HEAD[2] + skin[12 + r]);
};
const clipOf = (name) => CLIPS.findIndex((c) => c.name === name);
const [idle, walk, attack] = ['idle', 'walk', 'attack'].map(clipOf);
const STEPS = 60;

for (const [i, clip] of CLIPS.entries()) {
  // loops: the pose at phase 1 is the pose at phase 0
  const a = worldOf(clip.pose(0)).flat();
  const b = worldOf(clip.pose(1)).flat();
  const gap = Math.max(...a.map((v, k) => Math.abs(v - b[k])));
  if (gap > 1e-6) fail(`${clip.name}: the pose at phase 1 differs from the pose at phase 0 by ${gap}`);
  // the feet stay on the ground
  for (let s = 0; s <= STEPS; s++) {
    const y = lowest(i, s / STEPS);
    if (Math.abs(y) > 0.005) fail(`${clip.name}: the lowest point is at y = ${y.toFixed(4)} at phase ${(s / STEPS).toFixed(3)}`);
  }
  // nothing leaves the bounds the renderer culls by
  const { center, radius } = crowd.animatedBounds;
  for (let s = 0; s <= STEPS; s += 6) {
    for (const v of all) {
      const p = at(i, s / STEPS, v);
      if (Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]) > radius + 1e-3) fail(`${clip.name}: vertex ${v} leaves the animated bounds`);
    }
  }
}

// idle: breathing and looking around, the feet stay where the clip starts
let idleMove = 0;
for (const v of corners) {
  const start = at(idle, 0, v);
  for (let s = 0; s <= STEPS; s++) {
    const p = at(idle, s / STEPS, v);
    idleMove = Math.max(idleMove, Math.hypot(p[0] - start[0], p[2] - start[2]));
  }
}
if (idleMove > 0.005) fail(`idle: a foot moves ${idleMove.toFixed(3)} tiles`);

// walk: the left foot is planted for the first half of the cycle and the right for the second. While planted,
// its sole moves back under the body at WALK_SPEED, so a figure moving at that speed does not slide; in the
// other half it lifts and comes forward.
const foot = {};
for (const [name, vs] of Object.entries(sole)) {
  foot[name] = Array.from({ length: STEPS + 1 }, (_, s) => {
    const ps = vs.map((v) => at(walk, s / STEPS, v));
    return { z: ps.reduce((a, p) => a + p[2], 0) / ps.length, low: Math.min(...ps.map((p) => p[1])) };
  });
}
const dt = CLIPS[walk].duration / STEPS;
let speed = 0;
let slip = 0;
let carried = 0;
for (const [name, from] of [['L', 0], ['R', STEPS / 2]]) {
  const t = foot[name];
  const to = from + STEPS / 2;
  if (!(t[from].z > 0.1 && t[to].z < -0.1)) fail(`walk: the ${name} foot is not forward at the start of its stance and back at the end (${t[from].z.toFixed(3)} to ${t[to].z.toFixed(3)})`);
  for (let s = from; s < to; s++) {
    const v = (t[s].z - t[s + 1].z) / dt;
    speed += v;
    carried++;
    slip = Math.max(slip, Math.abs(v - WALK_SPEED) / WALK_SPEED);
    if (t[s].low > 0.06) fail(`walk: the planted ${name} foot is ${t[s].low.toFixed(3)} tiles off the ground at phase ${(s / STEPS).toFixed(3)}`);
  }
  const lift = Math.max(...t.filter((_, s) => s < from || s >= to).map((p) => p.low)); // the other half of the cycle
  if (lift < 0.05) fail(`walk: the ${name} foot lifts only ${lift.toFixed(3)} tiles while it comes forward`);
}
speed /= carried;
if (Math.abs(speed - WALK_SPEED) / WALK_SPEED > 0.03) fail(`walk: the planted foot carries the body at ${speed.toFixed(3)} tiles/s, not ${WALK_SPEED.toFixed(3)}`);
if (slip > 0.1) fail(`walk: a planted foot moves at up to ${(slip * 100).toFixed(0)} % off the walk's speed, so it slides`);
const swing = Math.max(...foot.L.map((p) => p.z)) - Math.min(...foot.L.map((p) => p.z));
if (swing < 0.4) fail(`walk: a foot swings ${swing.toFixed(3)} tiles, too short to read as a walk at the game's distance`);

// attack: the hand goes up over the head and comes down in front
const rest = headAt(attack, 0);
const top = Math.max(...Array.from({ length: STEPS + 1 }, (_, s) => headAt(attack, s / STEPS)[1]));
const strike = headAt(attack, 0.55);
if (top < rest[1] + 0.2) fail(`attack: what the hand holds rises to ${top.toFixed(3)}, only ${(top - rest[1]).toFixed(3)} above its rest height`);
if (strike[2] < rest[2] + 0.1 || strike[1] > rest[1]) fail(`attack: at the strike what the hand holds is at ${strike.map((v) => v.toFixed(3))}, not forward of and below its rest ${rest.map((v) => v.toFixed(3))}`);

// ---- every kind of figure: the same mesh and bake checks, every part points at a cell of its palette, and
// no part of the mesh sinks into the ground in any clip
for (const kind of FIGURE_KINDS) {
  const f = buildFigure(kind);
  const v = f.geometry.vertices;
  const count = v.length / 8;
  const where = (msg) => fail(`${kind}: ${msg}`);
  if (f.geometry.indices.some((i) => i >= count)) where('an index points past the vertices');
  for (let i = 0; i < count; i++) {
    const j = f.jointIndices.subarray(i * 4, i * 4 + 4);
    const w = f.jointWeights.subarray(i * 4, i * 4 + 4);
    if (j.some((b) => b >= N)) where(`vertex ${i} names a bone past ${N}`);
    if (Math.abs(w.reduce((a, b) => a + b, 0) - 1) > 1e-6) where(`vertex ${i} has weights that do not sum to 1`);
    if (Math.abs(Math.hypot(v[i * 8 + 3], v[i * 8 + 4], v[i * 8 + 5]) - 1) > 1e-5) where(`vertex ${i} has no unit normal`);
    const cell = Math.floor(v[i * 8 + 6] * f.palette.length);
    if (cell < 0 || cell >= f.palette.length || Math.abs(v[i * 8 + 7] - 0.5) > 1e-6) where(`vertex ${i} points at palette cell ${cell} of ${f.palette.length}`);
  }
  if (f.palette.some((c) => !Number.isInteger(c) || c < 0 || c > 0xffffff)) where('a palette colour is not 0xRRGGBB');
  const painted = new Set(Array.from({ length: count }, (_, i) => Math.floor(v[i * 8 + 6] * f.palette.length)));
  if (painted.size < 3) where(`the mesh is painted with ${painted.size} of its ${f.palette.length} palette cells`);
  const baked = bakeSkinnedCrowd3D({
    bindGeometry: f.geometry,
    jointIndices: f.jointIndices,
    jointWeights: f.jointWeights,
    jointCount: N,
    clips: CLIPS.map((c) => ({ name: c.name, duration: c.duration, sampleFps: SAMPLE_FPS, loop: true })),
    evaluateJointMatrix,
    autoTimeAdvance: false,
  });
  if (baked.paletteFloats.length !== 64 + baked.totalFrames * N * 16) where("the bake's palette has the wrong length");
  let low = Infinity;
  for (const clip of baked.clips) {
    for (let s = 0; s <= 12; s++) {
      for (let i = 0; i < count; i += 3) low = Math.min(low, evaluateCrowdVertexSampleCPU3D(baked, i, encodeCrowdAnimParam3D(clip.index, s / 12), 0).position[1]);
    }
  }
  if (low < -0.02) where(`the mesh sinks to y = ${low.toFixed(3)} in some clip`);
}

console.log(`${vertexCount} vertices, ${indices.length / 3} triangles, ${N} bones; ${crowd.clips.map((c) => `${c.name} ${c.frameCount} frames`).join(', ')}`);
console.log(`palette parity ${parity.toExponential(1)}; walk swings a foot ${swing.toFixed(3)} tiles, planted foot ${speed.toFixed(3)} tiles/s (declared ${WALK_SPEED.toFixed(3)}), worst slip ${(slip * 100).toFixed(1)} %`);
console.log(`attack lifts what the hand holds from ${rest[1].toFixed(3)} to ${top.toFixed(3)} and strikes at ${strike.map((v) => v.toFixed(3))}`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems.slice(0, 40)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log(`${FIGURE_KINDS.length} kinds of figure share the skeleton: ${FIGURE_KINDS.join(', ')}`);
console.log('\nthe figures hold together');
