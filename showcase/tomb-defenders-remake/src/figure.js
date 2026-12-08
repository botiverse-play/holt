// A figure built in code: a skeleton, a mesh bound to it, and the clips it can play. No engine in here:
// tools/figure-check.mjs runs it in Node, and src/render.js bakes it into the crowd renderer.
//
// Figure space: y up, feet on y = 0, the figure faces +z and its left is +x. Sizes are in tiles.
// The mesh is original low-poly art: a hooded figure with a hand axe, every part bound to one bone.

/** The bones, parents first. `at` is the joint's place in the bind pose; every bind rotation is the identity. */
export const BONES = [
  { name: 'hips', parent: -1, at: [0, 0.42, 0] },
  { name: 'chest', parent: 0, at: [0, 0.5, 0] },
  { name: 'head', parent: 1, at: [0, 0.76, 0] },
  { name: 'armL', parent: 1, at: [0.19, 0.7, 0] },
  { name: 'foreL', parent: 3, at: [0.2, 0.52, 0] },
  { name: 'armR', parent: 1, at: [-0.19, 0.7, 0] },
  { name: 'foreR', parent: 5, at: [-0.2, 0.52, 0] },
  { name: 'legL', parent: 0, at: [0.08, 0.42, 0] },
  { name: 'shinL', parent: 7, at: [0.08, 0.22, 0] },
  { name: 'legR', parent: 0, at: [-0.08, 0.42, 0] },
  { name: 'shinR', parent: 9, at: [-0.08, 0.22, 0] },
];
const BONE = Object.fromEntries(BONES.map((b, i) => [b.name, i]));
const N = BONES.length;
const TAU = Math.PI * 2;

/** How many frames a second each clip is baked at. */
export const SAMPLE_FPS = 30;

// ---------------------------------------------------------------- geometry

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function normalOf(a, b, c) {
  const u = sub(b, a);
  const v = sub(c, a);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  return n.map((k) => k / len);
}

/** The side quads and the two caps of a prism between two n-gon rings: [x, y, z, rx, rz] each. */
function prism(sides, lo, hi) {
  const ring = ([x, y, z, rx, rz]) => Array.from({ length: sides }, (_, i) => {
    const a = ((i + 0.5) / sides) * TAU; // a flat side faces forward
    return [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz];
  });
  const a = ring(lo);
  const b = ring(hi);
  const faces = [];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    faces.push([a[i], a[j], b[j], b[i]]);
  }
  faces.push(b, a);
  return faces;
}

/** The six faces of a box with centre `c` and full sizes `s`. */
function box(c, s) {
  const [x, y, z] = c;
  const [a, b, d] = s.map((v) => v / 2);
  const p = [
    [x - a, y - b, z - d], [x + a, y - b, z - d], [x + a, y + b, z - d], [x - a, y + b, z - d],
    [x - a, y - b, z + d], [x + a, y - b, z + d], [x + a, y + b, z + d], [x - a, y + b, z + d],
  ];
  return [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]].map((f) => f.map((i) => p[i]));
}

/** Flat-shaded triangles for convex polygons, each wound so that its normal points away from `centre`. */
function solid(polys, centre) {
  const vertices = [];
  const indices = [];
  for (const poly of polys) {
    const c = [0, 0, 0];
    for (const p of poly) for (let k = 0; k < 3; k++) c[k] += p[k] / poly.length;
    let n = normalOf(poly[0], poly[1], poly[2]);
    const flip = dot(n, sub(c, centre)) < 0;
    if (flip) n = n.map((v) => -v);
    const base = vertices.length / 8;
    for (const p of poly) vertices.push(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0);
    for (let k = 1; k + 1 < poly.length; k++) {
      if (flip) indices.push(base, base + k + 1, base + k);
      else indices.push(base, base + k, base + k + 1);
    }
  }
  return { vertices, indices };
}

/** Every part of the mesh: [bone, solid]. */
function parts() {
  const limb = (name, top, bottom, r0, r1) => [
    name,
    solid(prism(5, [bottom[0], bottom[1], bottom[2], r1, r1], [top[0], top[1], top[2], r0, r0]), [(top[0] + bottom[0]) / 2, (top[1] + bottom[1]) / 2, (top[2] + bottom[2]) / 2]),
  ];
  return [
    ['hips', solid(prism(6, [0, 0.36, 0, 0.125, 0.085], [0, 0.47, 0, 0.135, 0.09]), [0, 0.415, 0])],
    ['chest', solid(prism(6, [0, 0.45, 0, 0.13, 0.09], [0, 0.73, 0, 0.19, 0.11]), [0, 0.59, 0])],
    // the hood: a short prism and a tip that leans back
    ['head', solid([...prism(6, [0, 0.72, 0, 0.105, 0.115], [0, 0.89, -0.01, 0.09, 0.1]), ...prism(6, [0, 0.89, -0.01, 0.09, 0.1], [0, 0.98, -0.07, 0.015, 0.015])], [0, 0.84, 0])],
    limb('armL', [0.19, 0.71, 0], [0.2, 0.51, 0], 0.05, 0.042),
    limb('foreL', [0.2, 0.53, 0], [0.2, 0.36, 0], 0.042, 0.035),
    ['foreL', solid(box([0.2, 0.345, 0], [0.06, 0.07, 0.06]), [0.2, 0.345, 0])],
    limb('armR', [-0.19, 0.71, 0], [-0.2, 0.51, 0], 0.05, 0.042),
    limb('foreR', [-0.2, 0.53, 0], [-0.2, 0.36, 0], 0.042, 0.035),
    ['foreR', solid(box([-0.2, 0.345, 0], [0.06, 0.07, 0.06]), [-0.2, 0.345, 0])],
    // the axe, in the right hand, pointing forward
    ['foreR', solid(box([-0.2, 0.35, 0.17], [0.03, 0.03, 0.4]), [-0.2, 0.35, 0.17])],
    ['foreR', solid(box([-0.2, 0.4, 0.33], [0.025, 0.14, 0.09]), [-0.2, 0.4, 0.33])],
    limb('legL', [0.08, 0.43, 0], [0.08, 0.21, 0], 0.062, 0.05),
    limb('shinL', [0.08, 0.23, 0], [0.08, 0.04, 0], 0.05, 0.042),
    ['shinL', solid(box([0.08, 0.025, 0.015], [0.085, 0.05, 0.11]), [0.08, 0.025, 0.015])],
    limb('legR', [-0.08, 0.43, 0], [-0.08, 0.21, 0], 0.062, 0.05),
    limb('shinR', [-0.08, 0.23, 0], [-0.08, 0.04, 0], 0.05, 0.042),
    ['shinR', solid(box([-0.08, 0.025, 0.015], [0.085, 0.05, 0.11]), [-0.08, 0.025, 0.015])],
  ];
}

/** The four corners of each sole, with the bone they follow: the feet are kept on the ground with these. */
const SOLES = ['shinL', 'shinR'].flatMap((name) => {
  const x = BONES[BONE[name]].at[0];
  return [[x - 0.0425, 0, -0.04], [x + 0.0425, 0, -0.04], [x - 0.0425, 0, 0.07], [x + 0.0425, 0, 0.07]].map((p) => ({ bone: BONE[name], p }));
});

/** The mesh in its bind pose, with the bone index and weight of every vertex. */
export function buildFigure() {
  const vertices = [];
  const indices = [];
  const jointIndices = [];
  const jointWeights = [];
  for (const [name, part] of parts()) {
    const base = vertices.length / 8;
    for (const v of part.vertices) vertices.push(v);
    for (const i of part.indices) indices.push(base + i);
    for (let v = 0; v < part.vertices.length / 8; v++) {
      jointIndices.push(BONE[name], 0, 0, 0);
      jointWeights.push(1, 0, 0, 0);
    }
  }
  return {
    geometry: { vertices: new Float32Array(vertices), indices: new Uint32Array(indices), version: 1 },
    jointIndices: new Uint16Array(jointIndices),
    jointWeights: new Float32Array(jointWeights),
  };
}

// ---------------------------------------------------------------- skeleton

/** Column-major a · b. */
function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

/** Column-major translate · Ry · Rx · Rz. A limb hangs along -y: +x swings it back, -x forward, +z toward +x. */
function local(tx, ty, tz, rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  return [
    cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, 0,
    -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, 0,
    sy * cx, -sx, cy * cx, 0,
    tx, ty, tz, 1,
  ];
}

/** The skinning matrix of bone `j` (world · inverse bind) from its world matrix, into `out` at `o`. */
function skinOf(world, j, out, o = 0) {
  const m = world[j];
  const at = BONES[j].at;
  for (let k = 0; k < 12; k++) out[o + k] = m[k];
  out[o + 12] = m[12] - (m[0] * at[0] + m[4] * at[1] + m[8] * at[2]);
  out[o + 13] = m[13] - (m[1] * at[0] + m[5] * at[1] + m[9] * at[2]);
  out[o + 14] = m[14] - (m[2] * at[0] + m[6] * at[1] + m[10] * at[2]);
  out[o + 15] = 1;
}

/** The world matrix of every bone for a pose, with the lowest sole point on y = 0. */
export function worldOf(pose) {
  const world = new Array(N);
  for (let j = 0; j < N; j++) {
    const b = BONES[j];
    const p = b.parent < 0 ? [0, 0, 0] : BONES[b.parent].at;
    // the root moves with the pose; every other joint sits where it sits in the bind pose, relative to its parent
    const at = b.parent < 0 ? [b.at[0] + pose.hips[0], b.at[1] + pose.hips[1], b.at[2] + pose.hips[2]] : [b.at[0] - p[0], b.at[1] - p[1], b.at[2] - p[2]];
    const l = local(at[0], at[1], at[2], pose.rot[j * 3], pose.rot[j * 3 + 1], pose.rot[j * 3 + 2]);
    world[j] = b.parent < 0 ? l : mul(world[b.parent], l);
  }
  const skin = new Float32Array(16);
  let low = Infinity;
  for (const s of SOLES) {
    skinOf(world, s.bone, skin);
    low = Math.min(low, skin[1] * s.p[0] + skin[5] * s.p[1] + skin[9] * s.p[2] + skin[13]);
  }
  for (const m of world) m[13] -= low;
  return world;
}

// ---------------------------------------------------------------- clips

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** A value through keyframes [[phase, value], ...] (first at 0, last at 1), eased between neighbours. */
function keys(p, ks) {
  for (let i = 1; i < ks.length; i++) {
    if (p <= ks[i][0]) {
      const [p0, v0] = ks[i - 1];
      const [p1, v1] = ks[i];
      return v0 + (v1 - v0) * smooth((p - p0) / (p1 - p0));
    }
  }
  return ks[ks.length - 1][1];
}

const THIGH = 0.2; // hip to knee
const SHIN = 0.22; // knee to the point of the sole under it
const STRIDE = 0.34; // how far a planted foot travels under the body

/**
 * The thigh and shin angles that put the point of the sole at `[z, y]` (z forward of the hip, y above the
 * ground) under a hip joint at height `hipY`. The knee always bends forward.
 */
function legFor(hipY, [z, y]) {
  const d = Math.min(Math.hypot(z, y - hipY), THIGH + SHIN - 1e-6);
  const phi = Math.atan2(z, hipY - y);
  // a straight leg is 1 or -1 up to rounding: keep the argument inside the domain of acos
  const acos = (v) => Math.acos(Math.max(-1, Math.min(1, v)));
  const alpha = acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d));
  const beta = acos((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN));
  return [-(phi + alpha), Math.PI - beta];
}

/**
 * A pose with the hips at `hipY` and the feet at `feet` ([left, right], each the sole point's `[z, y]` under
 * its hip): arms a little out, the axe held ready. Legs come from the two-bone solve, so the feet stay
 * planted whatever the hips do.
 */
function stance(hipY, feet = [[0, 0], [0, 0]]) {
  const rot = new Float32Array(N * 3);
  const set = (name, x = 0, y = 0, z = 0) => {
    const i = BONE[name] * 3;
    rot[i] = x;
    rot[i + 1] = y;
    rot[i + 2] = z;
  };
  set('armL', 0, 0, 0.07);
  set('armR', -0.25, 0, -0.07);
  set('foreR', -0.55);
  const [l, r] = [legFor(hipY, feet[0]), legFor(hipY, feet[1])];
  set('legL', l[0]);
  set('shinL', l[1]);
  set('legR', r[0]);
  set('shinR', r[1]);
  return { hips: [0, hipY - BONES[0].at[1], 0], rot, set };
}

/** Where a foot is at `pf` of its own cycle: the first half planted and moving back, the second through the air. */
function footAt(pf) {
  if (pf < 0.5) return [STRIDE / 2 - STRIDE * (pf / 0.5), 0];
  const u = (pf - 0.5) / 0.5;
  const u2 = u * u;
  const u3 = u2 * u;
  // forward through the air, leaving and meeting the ground at the speed of the planted foot
  const z = (2 * u3 - 3 * u2 + 1) * (-STRIDE / 2) + (u3 - 2 * u2 + u) * (-STRIDE) + (-2 * u3 + 3 * u2) * (STRIDE / 2) + (u3 - u2) * (-STRIDE);
  return [z, 0.1 * Math.sin(Math.PI * u)];
}

/**
 * The clips. Each `pose(phase)` takes a phase in [0, 1) and returns the pose there; the first and the last
 * phase of every clip are the same pose, so the clip loops.
 */
export const CLIPS = [
  {
    name: 'idle',
    duration: 2.4,
    pose(p) {
      const s = Math.sin(TAU * p);
      const pose = stance(0.405, [[0.02, 0], [-0.02, 0]]);
      pose.set('chest', 0.03 * s);
      pose.set('head', 0, 0.22 * s);
      pose.set('armL', 0.04 * s, 0, 0.07 + 0.02 * s);
      return pose;
    },
  },
  {
    name: 'walk',
    duration: 0.8,
    pose(p) {
      const c = Math.cos(TAU * p);
      // lowest when both feet are apart (phase 0 and 0.5), highest as one passes under the body
      const pose = stance(0.35 + 0.01 * (1 - Math.cos(2 * TAU * p)), [footAt(p), footAt((p + 0.5) % 1)]);
      pose.set('chest', 0.1, 0.14 * c);
      pose.set('head', 0, -0.1 * c);
      pose.set('armL', 0.45 * c, 0, 0.07);
      pose.set('foreL', -0.25 - 0.25 * Math.max(0, -c));
      pose.set('armR', -0.25 - 0.3 * c, 0, -0.07);
      pose.set('foreR', -0.55 - 0.1 * c);
      return pose;
    },
  },
  {
    name: 'attack',
    duration: 1.2,
    pose(p) {
      const pose = stance(keys(p, [[0, 0.4], [0.4, 0.41], [0.55, 0.37], [1, 0.4]]), [[0.1, 0], [-0.1, 0]]);
      pose.set('armR', keys(p, [[0, -0.25], [0.4, -2.7], [0.55, -0.6], [1, -0.25]]), 0, -0.07);
      pose.set('foreR', keys(p, [[0, -0.55], [0.4, -1.0], [0.55, -0.15], [1, -0.55]]));
      pose.set('chest', keys(p, [[0, 0], [0.4, -0.12], [0.55, 0.28], [1, 0]]), keys(p, [[0, 0], [0.4, -0.4], [0.55, 0.35], [1, 0]]));
      pose.set('head', keys(p, [[0, 0], [0.4, -0.15], [0.55, 0.1], [1, 0]]));
      pose.set('armL', keys(p, [[0, 0], [0.4, 0.4], [0.55, -0.5], [1, 0]]), 0, 0.07);
      pose.set('foreL', keys(p, [[0, 0], [0.4, -0.4], [0.55, -0.2], [1, 0]]));
      return pose;
    },
  },
];

/** How far the walk clip carries the figure in a second: a planted foot covers STRIDE in half a cycle. */
export const WALK_SPEED = STRIDE / (CLIPS[1].duration / 2);

/** The skinning matrix of bone `joint` at `phase` of `clip`, written into `out` (16 column-major floats). */
export function evaluateJointMatrix(clip, _timeSec, phase, joint, out) {
  skinOf(worldOf(CLIPS[clip].pose(phase)), joint, out);
}
