// A figure built in code: a skeleton, a mesh bound to it, and the clips it can play. No engine in here:
// tools/figure-check.mjs runs it in Node, and src/render.js bakes it into the crowd renderer.
//
// Figure space: y up, feet on y = 0, the figure faces +z and its left is +x. Sizes are in tiles.
// The meshes are the remake's own low-poly art, modelled after the original's sprites as a reference: the
// castaways, the krafteer, the skeleton soldiers, the undead leaders, the heavy, the spectre, the fire golem.
// Every part is bound to one bone and painted with one cell of the figure's palette: its `uv` points at the
// middle of that cell, and the crowd's material carries the palette as its map.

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
/** Where the right hand grips, in the bind pose: the middle of the hand of humanoid(). It moves with `foreR`. */
export const GRIP = { bone: BONE.foreR, at: [-0.2, 0.345, 0] };
const N = BONES.length;
const TAU = Math.PI * 2;

/** How many frames a second each clip is baked at. */
export const SAMPLE_FPS = 30;

// ---------------------------------------------------------------- geometry

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
function normalOf(a, b, c) {
  const u = sub(b, a);
  const v = sub(c, a);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  return n.map((k) => k / len);
}

/** The side quads and the two caps of a prism between two n-gon rings: [x, y, z, rx, rz] each. */
export function prism(sides, lo, hi) {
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

const BOX_FACES = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]];

/** The six faces of a box with centre `c` and full sizes `s`. */
export function box(c, s) {
  const [x, y, z] = c;
  const [a, b, d] = s.map((v) => v / 2);
  const p = [
    [x - a, y - b, z - d], [x + a, y - b, z - d], [x + a, y + b, z - d], [x - a, y + b, z - d],
    [x - a, y - b, z + d], [x + a, y - b, z + d], [x + a, y + b, z + d], [x - a, y + b, z + d],
  ];
  return BOX_FACES.map((f) => f.map((i) => p[i]));
}

/** A box of full sizes `s` whose long (z) axis runs along `az` and whose y axis is as near `ay` as it can be. */
function frame(c, s, az, ay = [0, 1, 0]) {
  const unit = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const z = unit(az);
  let x = cross(ay, z);
  if (Math.hypot(x[0], x[1], x[2]) < 1e-6) x = [1, 0, 0];
  x = unit(x);
  const y = cross(z, x);
  const corner = (i, j, k) => [0, 1, 2].map((a) => c[a] + (x[a] * i * s[0] + y[a] * j * s[1] + z[a] * k * s[2]) / 2);
  const p = [corner(-1, -1, -1), corner(1, -1, -1), corner(1, 1, -1), corner(-1, 1, -1), corner(-1, -1, 1), corner(1, -1, 1), corner(1, 1, 1), corner(-1, 1, 1)];
  return BOX_FACES.map((f) => f.map((i) => p[i]));
}

/** A low-poly ball: four stacked rings of six. */
export function orb(c, r) {
  const rings = [[-r, 0.02], [-r * 0.5, r * 0.87], [0, r], [r * 0.5, r * 0.87], [r, 0.02]];
  return rings.slice(0, -1).flatMap(([y0, r0], i) => prism(6, [c[0], c[1] + y0, c[2], r0, r0], [c[0], c[1] + rings[i + 1][0], c[2], rings[i + 1][1], rings[i + 1][1]]));
}

/**
 * Flat-shaded triangles for convex polygons, each wound so that its normal points away from `centre`. Every
 * vertex points at the middle of cell `tone` of a palette of `cells` cells.
 */
export function solid(polys, centre, tone = 0, cells = 1) {
  const vertices = [];
  const indices = [];
  const u = (tone + 0.5) / cells;
  for (const poly of polys) {
    const c = [0, 0, 0];
    for (const p of poly) for (let k = 0; k < 3; k++) c[k] += p[k] / poly.length;
    let n = normalOf(poly[0], poly[1], poly[2]);
    const flip = dot(n, sub(c, centre)) < 0;
    if (flip) n = n.map((v) => -v);
    const base = vertices.length / 8;
    for (const p of poly) vertices.push(p[0], p[1], p[2], n[0], n[1], n[2], u, 0.5);
    for (let k = 1; k + 1 < poly.length; k++) {
      if (flip) indices.push(base, base + k + 1, base + k);
      else indices.push(base, base + k, base + k + 1);
    }
  }
  return { vertices, indices };
}

// The parts every kind is made of: [bone, solid]. `t` names the palette cells.
export const limb = (bone, top, bottom, r0, r1, tone, cells) => [bone, solid(prism(5, [bottom[0], bottom[1], bottom[2], r1, r1], [top[0], top[1], top[2], r0, r0]), mid(top, bottom), tone, cells)];
const barrel = (bone, lo, hi, tone, cells) => [bone, solid(prism(6, lo, hi), mid(lo, hi), tone, cells)];
export const slab = (bone, c, s, tone, cells) => [bone, solid(box(c, s), c, tone, cells)];
export const beam = (bone, a, b, w, tone, cells) => [bone, solid(frame(mid(a, b), [w, w, Math.hypot(...sub(b, a))], sub(b, a)), mid(a, b), tone, cells)];
export const ball = (bone, c, r, tone, cells) => [bone, solid(orb(c, r), c, tone, cells)];

/** A body on the skeleton: the sizes of its parts, and the palette cell of each. */
function humanoid({ hip, waist, chest, arm, fore, hand, leg, shin, foot, tone, cells }) {
  const side = (s, x) => [
    limb(`arm${s}`, [x * 0.19, 0.71, 0], [x * 0.2, 0.51, 0], arm[0], arm[1], tone.arm, cells),
    limb(`fore${s}`, [x * 0.2, 0.53, 0], [x * 0.2, 0.36, 0], fore[0], fore[1], tone.fore, cells),
    slab(`fore${s}`, [x * 0.2, 0.345, 0], hand, tone.hand, cells),
    limb(`leg${s}`, [x * 0.08, 0.43, 0], [x * 0.08, 0.21, 0], leg[0], leg[1], tone.leg, cells),
    limb(`shin${s}`, [x * 0.08, 0.23, 0], [x * 0.08, 0.04, 0], shin[0], shin[1], tone.shin, cells),
    slab(`shin${s}`, [x * 0.08, 0.025, 0.015], foot, tone.foot, cells),
  ];
  return [
    barrel('hips', [0, 0.36, 0, hip[0], hip[1]], [0, 0.47, 0, hip[0] * 1.08, hip[1] * 1.06], tone.hips, cells),
    barrel('chest', [0, 0.45, 0, waist[0], waist[1]], [0, 0.73, 0, chest[0], chest[1]], tone.chest, cells),
    ...side('L', 1),
    ...side('R', -1),
  ];
}

/**
 * A castaway: a shirt (or a bare chest), trousers, hair and boots. Its hands are empty: what it holds is drawn
 * in its right hand by the page, from what the simulation says it holds (src/show.js).
 */
const castaway = (shirt, trousers, hair, bare) => ({
  palette: [['skin', 0xd9a066], ['shirt', shirt], ['trousers', trousers], ['hair', hair], ['boot', 0x3d2b1a], ['wood', 0x704312], ['iron', 0x9a9a8a]],
  parts(t, cells) {
    const top = bare ? t.skin : t.shirt;
    return [
      ...humanoid({
        hip: [0.125, 0.085], waist: [0.13, 0.09], chest: [0.19, 0.11], arm: [0.05, 0.042], fore: [0.042, 0.035], hand: [0.06, 0.07, 0.06],
        leg: [0.062, 0.05], shin: [0.05, 0.042], foot: [0.085, 0.05, 0.11], cells,
        tone: { hips: t.trousers, chest: top, arm: top, fore: t.skin, hand: t.skin, leg: t.trousers, shin: t.trousers, foot: t.boot },
      }),
      barrel('head', [0, 0.72, 0, 0.1, 0.11], [0, 0.9, 0, 0.095, 0.105], t.skin, cells),
      barrel('head', [0, 0.86, -0.01, 0.108, 0.118], [0, 0.95, -0.02, 0.07, 0.08], t.hair, cells),
    ];
  },
});

/** The krafteer: bare skin, a loincloth, curly hair, paint across the eyes. Its hands are empty too (see castaway). */
const krafteer = {
  palette: [['skin', 0xb8733a], ['hair', 0x2a1a10], ['cloth', 0x6b4a2a], ['paint', 0xb3261e], ['wood', 0x704312], ['stone', 0x8d9299]],
  parts(t, cells) {
    return [
      ...humanoid({
        hip: [0.13, 0.09], waist: [0.14, 0.095], chest: [0.21, 0.12], arm: [0.06, 0.05], fore: [0.05, 0.04], hand: [0.07, 0.075, 0.07],
        leg: [0.07, 0.055], shin: [0.055, 0.045], foot: [0.09, 0.045, 0.12], cells,
        tone: { hips: t.cloth, chest: t.skin, arm: t.skin, fore: t.skin, hand: t.skin, leg: t.skin, shin: t.skin, foot: t.skin },
      }),
      barrel('head', [0, 0.72, 0, 0.1, 0.11], [0, 0.89, 0, 0.1, 0.11], t.skin, cells),
      barrel('head', [0, 0.84, -0.015, 0.125, 0.135], [0, 0.96, -0.03, 0.1, 0.11], t.hair, cells),
      slab('head', [0, 0.835, 0.105], [0.17, 0.03, 0.02], t.paint, cells),
    ];
  },
};
/** A skeleton soldier: thin bones, a skull, a sword — or, for the archers, a bow and a quiver. */
const skeleton = (bow) => ({
  palette: [['bone', 0xc9bb86], ['dark', 0x2a2418], ['iron', 0x9a9a8a], ['wood', 0x704312], ['rust', 0x7a4a2a]],
  parts(t, cells) {
    return [
      ...humanoid({
        hip: [0.09, 0.06], waist: [0.06, 0.05], chest: [0.14, 0.09], arm: [0.028, 0.024], fore: [0.024, 0.02], hand: [0.04, 0.05, 0.04],
        leg: [0.034, 0.028], shin: [0.028, 0.024], foot: [0.06, 0.035, 0.1], cells,
        tone: { hips: t.bone, chest: t.bone, arm: t.bone, fore: t.bone, hand: t.bone, leg: t.bone, shin: t.bone, foot: t.bone },
      }),
      barrel('head', [0, 0.75, 0, 0.085, 0.095], [0, 0.92, 0, 0.1, 0.11], t.bone, cells),
      slab('head', [-0.04, 0.845, 0.1], [0.04, 0.04, 0.03], t.dark, cells),
      slab('head', [0.04, 0.845, 0.1], [0.04, 0.04, 0.03], t.dark, cells),
      slab('head', [0, 0.755, 0.05], [0.09, 0.03, 0.09], t.bone, cells),
      slab('chest', [0, 0.6, 0.088], [0.24, 0.022, 0.02], t.dark, cells),
      slab('chest', [0, 0.66, 0.088], [0.25, 0.022, 0.02], t.dark, cells),
      ...(bow
        ? [
          beam('foreL', [0.2, 0.62, 0.1], [0.2, 0.4, 0.17], 0.024, t.wood, cells),
          beam('foreL', [0.2, 0.4, 0.17], [0.2, 0.14, 0.1], 0.024, t.wood, cells),
          beam('foreL', [0.2, 0.62, 0.1], [0.2, 0.14, 0.1], 0.008, t.iron, cells),
          slab('chest', [0.07, 0.6, -0.11], [0.06, 0.3, 0.06], t.rust, cells),
        ]
        : [slab('foreR', [-0.2, 0.35, 0.2], [0.022, 0.05, 0.44], t.iron, cells), slab('foreR', [-0.2, 0.35, 0.02], [0.1, 0.03, 0.03], t.rust, cells)]),
    ];
  },
});
/** An undead leader: a dark body, a crested helmet, glowing eyes, a cape and a staff with an orb. */
const leader = (body, cape, glow) => ({
  palette: [['body', body], ['helm', 0x2b2f36], ['stripe', 0xc0392b], ['cape', cape], ['glow', glow], ['wood', 0x3d2b1a]],
  parts(t, cells) {
    return [
      ...humanoid({
        hip: [0.12, 0.085], waist: [0.12, 0.085], chest: [0.17, 0.105], arm: [0.045, 0.038], fore: [0.038, 0.03], hand: [0.055, 0.065, 0.055],
        leg: [0.06, 0.05], shin: [0.05, 0.04], foot: [0.08, 0.05, 0.11], cells,
        tone: { hips: t.body, chest: t.body, arm: t.body, fore: t.body, hand: t.body, leg: t.body, shin: t.body, foot: t.helm },
      }),
      barrel('head', [0, 0.72, 0, 0.095, 0.105], [0, 0.84, 0, 0.1, 0.11], t.body, cells),
      barrel('head', [0, 0.82, -0.005, 0.118, 0.128], [0, 0.95, -0.01, 0.085, 0.095], t.helm, cells),
      slab('head', [0, 0.955, -0.01], [0.035, 0.03, 0.24], t.stripe, cells),
      slab('head', [-0.04, 0.795, 0.105], [0.035, 0.02, 0.02], t.glow, cells),
      slab('head', [0.04, 0.795, 0.105], [0.035, 0.02, 0.02], t.glow, cells),
      slab('chest', [0, 0.5, -0.115], [0.32, 0.52, 0.03], t.cape, cells),
      slab('foreR', [-0.2, 0.45, 0.1], [0.03, 0.95, 0.03], t.wood, cells),
      ball('foreR', [-0.2, 0.98, 0.1], 0.065, t.glow, cells),
    ];
  },
});

/** The heavy: a broad pale body, a small head under a dark brow, a club. */
const heavy = {
  palette: [['skin', 0x919186], ['dark', 0x3a3d36], ['wood', 0x5c3f14], ['bone', 0xc9bb86]],
  parts(t, cells) {
    return [
      ...humanoid({
        hip: [0.17, 0.12], waist: [0.19, 0.14], chest: [0.24, 0.16], arm: [0.095, 0.08], fore: [0.08, 0.07], hand: [0.13, 0.12, 0.13],
        leg: [0.09, 0.075], shin: [0.075, 0.065], foot: [0.12, 0.06, 0.15], cells,
        tone: { hips: t.dark, chest: t.skin, arm: t.skin, fore: t.skin, hand: t.skin, leg: t.skin, shin: t.skin, foot: t.skin },
      }),
      slab('armL', [0.25, 0.67, 0], [0.15, 0.15, 0.16], t.skin, cells),
      slab('armR', [-0.25, 0.67, 0], [0.15, 0.15, 0.16], t.skin, cells),
      barrel('head', [0, 0.73, 0.02, 0.085, 0.09], [0, 0.88, 0.02, 0.08, 0.085], t.skin, cells),
      slab('head', [0, 0.83, 0.105], [0.14, 0.03, 0.02], t.dark, cells),
      slab('foreR', [-0.2, 0.35, 0.22], [0.06, 0.06, 0.5], t.wood, cells),
      slab('foreR', [-0.2, 0.36, 0.46], [0.12, 0.12, 0.16], t.bone, cells),
    ];
  },
};
/** The spectre: a hooded robe down to the ground, a glow at its hem and in its eyes, clawed hands. */
const spectre = {
  palette: [['cloak', 0x0d0d14], ['eye', 0xff8a1e], ['hand', 0x1a1a24]],
  parts(t, cells) {
    const arm = (s, x) => [
      limb(`arm${s}`, [x * 0.19, 0.71, 0], [x * 0.2, 0.51, 0], 0.035, 0.028, t.cloak, cells),
      limb(`fore${s}`, [x * 0.2, 0.53, 0], [x * 0.2, 0.36, 0], 0.028, 0.02, t.cloak, cells),
      slab(`fore${s}`, [x * 0.2, 0.34, 0.01], [0.04, 0.08, 0.05], t.hand, cells),
    ];
    return [
      barrel('hips', [0, 0.08, 0, 0.2, 0.17], [0, 0.5, 0, 0.13, 0.1], t.cloak, cells), // it floats: the hem is clear of the ground
      slab('hips', [0, 0.072, 0], [0.3, 0.02, 0.26], t.eye, cells),
      barrel('chest', [0, 0.46, 0, 0.13, 0.1], [0, 0.73, 0, 0.17, 0.11], t.cloak, cells),
      ['head', solid([...prism(6, [0, 0.72, 0, 0.105, 0.115], [0, 0.89, -0.01, 0.09, 0.1]), ...prism(6, [0, 0.89, -0.01, 0.09, 0.1], [0, 0.98, -0.07, 0.015, 0.015])], [0, 0.84, 0], t.cloak, cells)],
      slab('head', [-0.04, 0.82, 0.108], [0.035, 0.025, 0.02], t.eye, cells),
      slab('head', [0.04, 0.82, 0.108], [0.035, 0.025, 0.02], t.eye, cells),
      ...arm('L', 1),
      ...arm('R', -1),
    ];
  },
};

/** The fire golem: blocks of rock with lava in the cracks. */
const golem = {
  palette: [['rock', 0x4a3626], ['lava', 0xff8a1e], ['dark', 0x2b211a]],
  parts(t, cells) {
    const side = (s, x) => [
      slab(`arm${s}`, [x * 0.27, 0.62, 0], [0.13, 0.2, 0.14], t.rock, cells),
      slab(`fore${s}`, [x * 0.28, 0.43, 0], [0.15, 0.2, 0.16], t.rock, cells),
      slab(`fore${s}`, [x * 0.28, 0.37, 0.085], [0.16, 0.03, 0.02], t.lava, cells),
      slab(`fore${s}`, [x * 0.28, 0.3, 0], [0.17, 0.14, 0.18], t.dark, cells),
      slab(`leg${s}`, [x * 0.1, 0.31, 0], [0.14, 0.2, 0.16], t.rock, cells),
      slab(`shin${s}`, [x * 0.1, 0.13, 0], [0.15, 0.2, 0.18], t.rock, cells),
      slab(`shin${s}`, [x * 0.1, 0.055, 0.015], [0.17, 0.1, 0.15], t.dark, cells),
    ];
    return [
      slab('hips', [0, 0.4, 0], [0.3, 0.16, 0.2], t.dark, cells),
      slab('chest', [0, 0.6, 0], [0.44, 0.3, 0.28], t.rock, cells),
      slab('chest', [0, 0.62, 0.145], [0.04, 0.24, 0.02], t.lava, cells),
      slab('chest', [0.09, 0.6, 0.145], [0.14, 0.035, 0.02], t.lava, cells),
      slab('chest', [-0.1, 0.52, 0.145], [0.12, 0.035, 0.02], t.lava, cells),
      slab('head', [0, 0.83, 0.02], [0.2, 0.17, 0.2], t.dark, cells),
      slab('head', [-0.045, 0.84, 0.125], [0.04, 0.03, 0.02], t.lava, cells),
      slab('head', [0.045, 0.84, 0.125], [0.04, 0.03, 0.02], t.lava, cells),
      ...side('L', 1),
      ...side('R', -1),
    ];
  },
};

/** The healer: blue skin, a white robe with a sash, long dark hair, a staff with a pale orb. */
const healer = {
  palette: [['skin', 0x3f6fb0], ['robe', 0xdfe6ee], ['hair', 0x1e191a], ['sash', 0x2f6fd0], ['wood', 0x5c3f14], ['glow', 0x9fd8f5]],
  parts(t, cells) {
    const arm = (s, x) => [
      limb(`arm${s}`, [x * 0.19, 0.71, 0], [x * 0.2, 0.51, 0], 0.05, 0.045, t.robe, cells),
      limb(`fore${s}`, [x * 0.2, 0.53, 0], [x * 0.2, 0.36, 0], 0.04, 0.032, t.skin, cells),
      slab(`fore${s}`, [x * 0.2, 0.345, 0], [0.055, 0.065, 0.055], t.skin, cells),
    ];
    return [
      barrel('hips', [0, 0.05, 0, 0.17, 0.14], [0, 0.47, 0, 0.12, 0.09], t.robe, cells),
      barrel('chest', [0, 0.45, 0, 0.12, 0.09], [0, 0.73, 0, 0.17, 0.105], t.robe, cells),
      slab('chest', [0, 0.47, 0.02], [0.26, 0.05, 0.2], t.sash, cells),
      barrel('head', [0, 0.72, 0, 0.095, 0.105], [0, 0.9, 0, 0.095, 0.105], t.skin, cells),
      barrel('head', [0, 0.84, -0.02, 0.11, 0.12], [0, 0.95, -0.03, 0.08, 0.09], t.hair, cells),
      slab('head', [0, 0.78, -0.11], [0.2, 0.26, 0.03], t.hair, cells),
      ...arm('L', 1),
      ...arm('R', -1),
      slab('foreR', [-0.2, 0.45, 0.1], [0.03, 0.95, 0.03], t.wood, cells),
      ball('foreR', [-0.2, 0.98, 0.1], 0.06, t.glow, cells),
      slab('shinL', [0.08, 0.025, 0.02], [0.08, 0.05, 0.11], t.wood, cells),
      slab('shinR', [-0.08, 0.025, 0.02], [0.08, 0.05, 0.11], t.wood, cells),
    ];
  },
};

/** Every figure the remake draws: its palette, its parts, and how large it stands. */
export const FIGURES = {
  castaway1: castaway(0xb3261e, 0x2f6b3a, 0xd9b23a, false),
  castaway2: castaway(0x6b4a2a, 0x4a3a26, 0x8c2f39, false),
  castaway3: castaway(0x3a3f45, 0xd98a2b, 0xa8322a, false),
  castaway4: castaway(0xd9a066, 0x2f6b3a, 0x2a2a22, true),
  krafteer,
  skeleton: skeleton(false),
  archer: skeleton(true),
  leader: leader(0x1f4a44, 0x16302c, 0x7ff0d0),
  leaderFire: leader(0xc9a227, 0x7a5a12, 0xfff07a),
  leaderIce: leader(0x7fb6d6, 0x3d6372, 0xe0f6ff),
  healer,
  heavy: { ...heavy, scale: 1.15 },
  boss: { ...heavy, scale: 1.45 },
  spectre,
  golem: { ...golem, scale: 1.2 },
};
export const FIGURE_KINDS = Object.keys(FIGURES);
/**
 * The kinds with empty hands: what their entity holds is drawn in the right hand (src/show.js). The others —
 * the enemies — carry their weapon as a part of their mesh, and their entities hold nothing.
 */
export const EMPTY_HANDED = new Set(['castaway1', 'castaway2', 'castaway3', 'castaway4', 'krafteer']);

/** The four corners of each sole, with the bone they follow: the feet are kept on the ground with these. */
const SOLES = ['shinL', 'shinR'].flatMap((name) => {
  const x = BONES[BONE[name]].at[0];
  return [[x - 0.0425, 0, -0.04], [x + 0.0425, 0, -0.04], [x - 0.0425, 0, 0.07], [x + 0.0425, 0, 0.07]].map((p) => ({ bone: BONE[name], p }));
});

/**
 * The mesh of one kind of figure in its bind pose, with the bone index and weight of every vertex, the
 * palette its parts point at, and its scale.
 */
export function buildFigure(kind = 'castaway1') {
  const figure = FIGURES[kind];
  if (!figure) throw new Error(`there is no figure "${kind}"`);
  const tones = Object.fromEntries(figure.palette.map(([name], i) => [name, i]));
  const cells = figure.palette.length;
  const vertices = [];
  const indices = [];
  const jointIndices = [];
  const jointWeights = [];
  for (const [name, part] of figure.parts(tones, cells)) {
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
    palette: figure.palette.map(([, hex]) => hex),
    scale: figure.scale ?? 1,
  };
}

// ---------------------------------------------------------------- skeleton

/** Column-major a · b. */
export function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

/** Column-major translate · Ry · Rx · Rz. A limb hangs along -y: +x swings it back, -x forward, +z toward +x. */
export function local(tx, ty, tz, rx, ry, rz) {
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

export const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** A value through keyframes [[phase, value], ...] (first at 0, last at 1), eased between neighbours. */
export function keys(p, ks) {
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
export const STRIDE = 0.46; // how far a planted foot travels under the body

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
  return [z, 0.13 * Math.sin(Math.PI * u)];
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
      const pose = stance(0.35 + 0.02 * (1 - Math.cos(2 * TAU * p)), [footAt(p), footAt((p + 0.5) % 1)]);
      pose.set('chest', 0.1, 0.2 * c);
      pose.set('head', 0, -0.12 * c);
      pose.set('armL', 0.6 * c, 0, 0.07);
      pose.set('foreL', -0.3 - 0.3 * Math.max(0, -c));
      pose.set('armR', -0.25 - 0.3 * c, 0, -0.07); // less than the left arm: what the right hand carries must clear the ground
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
  {
    // down (a `savable` one whose health is 0): doubled over, head hanging, breathing. The hips stay where they
    // are when it stands: the figures in robes have no room under them.
    name: 'down',
    duration: 3,
    pose(p) {
      const s = Math.sin(TAU * p);
      const pose = stance(0.4, [[0.06, 0], [-0.06, 0]]);
      pose.set('chest', 0.95 + 0.04 * s);
      pose.set('head', 0.5, 0, 0.15);
      pose.set('armL', -0.75, 0, 0.12);
      pose.set('foreL', -0.2);
      // what the right hand carries is held level, clear of the ground
      pose.set('armR', -1.6, 0, -0.07);
      pose.set('foreR', -1.0);
      return pose;
    },
  },
];

/**
 * How far the walk clip carries the figure in a second: a planted foot covers STRIDE in half a cycle, and
 * one cycle of the clip is two steps. The figure's phase follows the ground it covers (src/show.js), so a
 * foot that is planted stays where it is whatever the figure's speed.
 */
export const WALK_SPEED = STRIDE / (CLIPS[1].duration / 2);
export const WALK_CYCLE = STRIDE * 2;

/** The skinning matrix of bone `joint` at `phase` of `clip`, written into `out` (16 column-major floats). */
export function evaluateJointMatrix(clip, _timeSec, phase, joint, out) {
  skinOf(worldOf(CLIPS[clip].pose(phase)), joint, out);
}
