// What a placed thing looks like in the remake: a shape name, and the colours a shape's parts do not fix.
//
// These are the remake's own low-poly models, built in code. They follow the original's art as a reference —
// the silhouettes, the proportions and the colours of its sprites (the dominant tones of each sprite in its
// package, listed in PALETTE) — and none of its images, sounds or other files are used.
//
// A shape is a list of parts; a part is [primitive, ...arguments, { at, rot, color }]:
//   box(w, h, d)   roof(w, h, d, ridge = 0)   cyl(topRadius, bottomRadius, h, sides = 14)   cone(radius, h, sides = 14)
//   ball(radius, squashY = 1)   torus(ringRadius, tubeRadius)   capsule(radius, length)
// `at` is where the centre of the part goes, in tiles (one cell is 1 x 1, the ground is y = 0); `rot` turns the
// part about X, then Z, then Y, in radians; `color` is that part's colour, and a part without one takes the
// colour `lookOf` gives for it (team colours for figures, the element for shots).

/** The remake's palette. The tones marked (ref) are the lit mid-tones of the original's sprites. */
export const PALETTE = {
  stone: 0xa49964, // (ref) the stone walls and towers
  stoneLight: 0xbdb07c,
  stoneMid: 0x978a5a,
  stoneDark: 0x6f6646,
  stoneMoss: 0x606c54, // (ref) the portal's stone
  stoneMossLight: 0x7a8672,
  stoneMossDark: 0x4e573c,
  wood: 0x704312, // (ref) the towers' timber
  woodDark: 0x5c3f14,
  woodLight: 0x90580f,
  woodPale: 0xa5692b,
  woodRed: 0x7d4c0c,
  crate: 0x6a5d3e, // (ref)
  crateDark: 0x4a402a,
  iron: 0x847d5f, // (ref) the anvil
  ironLight: 0xc1bb8b,
  brass: 0xc2a83a,
  fire: 0xfdba1a, // (ref)
  fireRed: 0xd44330,
  fireCore: 0xfffb45,
  ember: 0xf08a24,
  ice: 0x9feffd, // (ref)
  iceLight: 0xd8f3ff,
  leaf: 0x496522, // (ref)
  leafDark: 0x2c4610,
  leafOlive: 0x646d0a,
  straw: 0xc7871f, // (ref)
  strawLight: 0xcd8e23,
  water: 0x5fb7a5,
  blood: 0x940000, // (ref)
  gem: 0xc380fd, // (ref)
  gemDark: 0x9612f1,
  coral: 0x4b8872, // (ref)
  coconut: 0x5a2a12,
  white: 0xedf1f1,
  grey: 0x929b97,
  monolith: 0x444828, // (ref)
  monolithDark: 0x2f331d,
  arrow: 0xb66a1d, // (ref)
  arrowHead: 0xbda743,
  arrowFletch: 0xe4d465,
  skin: 0xe0b08a,
  portal: 0x7c4dff,
  poison: 0x6cc24a,
};
const C = PALETTE;

// ── the parts ──
const opts = (x, y, z, color, rot) => ({ at: [x, y, z], color, ...(rot ? { rot } : {}) });
const box = (w, h, d, x, y, z, color, rot) => ['box', w, h, d, opts(x, y, z, color, rot)];
const roof = (w, h, d, ridge, x, y, z, color) => ['roof', w, h, d, ridge, opts(x, y, z, color)];
const cyl = (top, bottom, h, x, y, z, color, sides = 14, rot) => ['cyl', top, bottom, h, sides, opts(x, y, z, color, rot)];
const cone = (r, h, x, y, z, color, sides = 14, rot) => ['cone', r, h, sides, opts(x, y, z, color, rot)];
const ball = (r, squash, x, y, z, color) => ['ball', r, squash, opts(x, y, z, color)];
const torus = (ring, tube, x, y, z, color) => ['torus', ring, tube, opts(x, y, z, color)];
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

/** One run of stone wall along x; `alongZ` turns it a quarter turn. Two courses of blocks, a cap, rubble. */
function wallRun(alongZ) {
  const t = (x, y, z) => (alongZ ? [z, y, x] : [x, y, z]);
  return [
    box(0.96, 0.4, 0.44, ...t(0, 0.2, 0), C.stone),
    box(0.97, 0.03, 0.46, ...t(0, 0.415, 0), C.stoneDark),
    box(0.96, 0.34, 0.4, ...t(0, 0.6, 0), C.stoneMid),
    box(0.99, 0.07, 0.47, ...t(0, 0.805, 0), C.stoneLight),
    box(0.03, 0.38, 0.45, ...t(-0.22, 0.21, 0), C.stoneDark),
    box(0.03, 0.32, 0.41, ...t(0.2, 0.6, 0), C.stoneDark),
    ball(0.055, 0.55, ...t(-0.32, 0.03, 0.29), C.stoneMid),
    ball(0.04, 0.55, ...t(-0.2, 0.022, 0.32), C.stone),
  ];
}

/** The closed door along x: two posts, the leaf between them, its bands and its lock. */
function doorRun(alongZ) {
  const t = (x, y, z) => (alongZ ? [z, y, x] : [x, y, z]);
  return [
    box(0.16, 1.15, 0.26, ...t(-0.42, 0.575, 0), C.woodDark),
    box(0.16, 1.15, 0.26, ...t(0.42, 0.575, 0), C.woodDark),
    box(0.68, 0.98, 0.1, ...t(0, 0.53, 0), C.wood),
    box(0.7, 0.06, 0.13, ...t(0, 0.3, 0), C.brass),
    box(0.7, 0.06, 0.13, ...t(0, 0.72, 0), C.brass),
    ball(0.075, 1, ...t(0.12, 0.52, 0.07), C.brass),
  ];
}

/** One run of wooden fence along x: a post at each end and two rails. */
function fenceRun(alongZ) {
  const t = (x, y, z) => (alongZ ? [z, y, x] : [x, y, z]);
  return [
    box(0.1, 0.62, 0.1, ...t(-0.44, 0.31, 0), C.woodRed),
    box(0.1, 0.62, 0.1, ...t(0.44, 0.31, 0), C.woodRed),
    box(0.96, 0.07, 0.05, ...t(0, 0.24, 0), C.woodRed),
    box(0.96, 0.07, 0.05, ...t(0, 0.46, 0), C.woodRed),
  ];
}

/** The timber watchtower: a base, four posts, a cross brace on every side, the platform. */
function towerFrame() {
  const parts = [box(0.92, 0.1, 0.92, 0, 0.05, 0, C.woodDark)];
  for (const [x, z] of CORNERS) parts.push(box(0.09, 1.08, 0.09, x * 0.36, 0.64, z * 0.36, C.wood));
  const a = Math.atan2(0.84, 0.72);
  const len = Math.hypot(0.84, 0.72);
  for (const s of [-1, 1]) {
    parts.push(box(0.05, 0.05, len, s * 0.36, 0.62, 0, C.woodDark, [a, 0, 0]), box(0.05, 0.05, len, s * 0.36, 0.62, 0, C.woodDark, [-a, 0, 0]));
    parts.push(box(len, 0.05, 0.05, 0, 0.62, s * 0.36, C.woodDark, [0, 0, a]), box(len, 0.05, 0.05, 0, 0.62, s * 0.36, C.woodDark, [0, 0, -a]));
  }
  parts.push(box(0.88, 0.07, 0.88, 0, 1.2, 0, C.woodDark));
  return parts;
}

/** The stone tower: a base, three courses of block, timber straps at the corners, the top slab. */
function towerStone() {
  const parts = [box(0.92, 0.1, 0.92, 0, 0.05, 0, C.stoneLight)];
  for (const [w, h, y, color] of [[0.76, 0.36, 0.28, C.stone], [0.74, 0.34, 0.63, C.stoneMid], [0.76, 0.36, 0.98, C.stone]]) parts.push(box(w, h, w, 0, y, 0, color));
  for (const [x, z] of CORNERS) parts.push(box(0.08, 1.08, 0.08, x * 0.38, 0.64, z * 0.38, C.woodDark));
  parts.push(box(0.86, 0.07, 0.86, 0, 1.2, 0, C.woodDark));
  return parts;
}

/** The tower's roof: a low pyramid of boards with a spike at every corner. */
function towerRoof() {
  const parts = [box(0.9, 0.05, 0.9, 0, 1.25, 0, C.wood), roof(1.02, 0.42, 1.02, 0.14, 0, 1.48, 0, C.woodLight)];
  const yaw = [-Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4];
  CORNERS.forEach(([x, z], i) => parts.push(cone(0.035, 0.2, x * 0.5, 1.3, z * 0.5, C.ironLight, 8, [0, yaw[i], -Math.PI / 2])));
  return parts;
}

/** What a fire or ice tower carries instead of a roof: the glowing block. */
function towerBlock(outer, inner) {
  return [box(0.46, 0.16, 0.46, 0, 1.32, 0, outer), box(0.3, 0.2, 0.3, 0, 1.44, 0, inner, [0, Math.PI / 4, 0])];
}

const ringOf = (n, radius, make) => Array.from({ length: n }, (_, i) => make(Math.cos((i / n) * Math.PI * 2) * radius, Math.sin((i / n) * Math.PI * 2) * radius, i));

export const SHAPES = {
  // the fort
  wall: wallRun(false),
  cornerWall: [...wallRun(false), ...wallRun(true)],
  door: doorRun(false),
  fence: fenceRun(false),
  cornerFence: [...fenceRun(false), ...fenceRun(true)],
  towerWood: [...towerFrame(), ...towerRoof()],
  towerWoodFire: [...towerFrame(), ...towerBlock(C.ember, C.fire)],
  towerWoodIce: [...towerFrame(), ...towerBlock(C.ice, C.iceLight)],
  towerStone: [...towerStone(), ...towerRoof()],
  towerStoneFire: [...towerStone(), ...towerBlock(C.ember, C.fire)],
  towerStoneIce: [...towerStone(), ...towerBlock(C.ice, C.iceLight)],
  portal: [
    box(0.98, 0.06, 0.98, 0, 0.03, 0, C.stoneMoss),
    cyl(0.38, 0.4, 0.06, 0, 0.09, 0, C.stoneMossLight, 8),
    cyl(0.2, 0.2, 0.012, 0, 0.126, 0, 0x9fb7a0, 8),
    ...CORNERS.flatMap(([x, z]) => [cyl(0.09, 0.11, 0.3, x * 0.37, 0.21, z * 0.37, C.stoneMossDark, 8), ball(0.125, 1.1, x * 0.37, 0.45, z * 0.37, C.stoneMoss)]),
  ],
  crate: [
    box(0.62, 0.5, 0.62, 0, 0.27, 0, C.crate),
    box(0.6, 0.05, 0.6, 0, 0.535, 0, 0x85764e),
    box(0.66, 0.03, 0.66, 0, 0.515, 0, C.crateDark),
    box(0.64, 0.04, 0.64, 0, 0.15, 0, C.crateDark),
    box(0.64, 0.04, 0.64, 0, 0.38, 0, C.crateDark),
    ...CORNERS.map(([x, z]) => box(0.07, 0.5, 0.07, x * 0.3, 0.27, z * 0.3, C.crateDark)),
  ],
  table: [
    box(0.9, 0.06, 0.62, 0, 0.45, 0, C.woodLight),
    ...CORNERS.map(([x, z]) => box(0.08, 0.42, 0.08, x * 0.36, 0.21, z * 0.22, C.wood)),
    box(0.4, 0.012, 0.3, -0.05, 0.487, 0.02, 0xc2bf78, [0, 0.3, 0]),
    box(0.02, 0.02, 0.26, 0.12, 0.5, -0.06, 0xe8e2c0, [0, 1.0, 0]),
  ],
  anvil: [
    box(0.5, 0.08, 0.36, 0, 0.04, 0, C.wood),
    box(0.34, 0.08, 0.24, 0, 0.12, 0, C.iron),
    box(0.18, 0.14, 0.16, 0, 0.23, 0, C.iron),
    box(0.46, 0.12, 0.22, -0.03, 0.36, 0, C.ironLight),
    cone(0.07, 0.22, 0.3, 0.36, 0, C.ironLight, 10, [0, 0, -Math.PI / 2]),
  ],
  furnace: [
    box(0.92, 0.06, 0.92, 0, 0.03, 0, C.stoneDark),
    ball(0.44, 0.86, 0, 0.4, -0.04, 0xb09754),
    box(0.28, 0.28, 0.12, 0, 0.22, 0.38, 0x2d2b22),
    ball(0.11, 1, 0, 0.2, 0.41, C.fire),
    cone(0.07, 0.2, 0, 0.3, 0.42, C.fireCore, 8),
    ball(0.09, 0.8, -0.2, 0.3, 0.38, 0x9c8347),
    ball(0.09, 0.8, 0.2, 0.3, 0.38, 0x9c8347),
    ball(0.1, 0.8, 0, 0.44, 0.36, 0x9c8347),
  ],
  campfire: [
    ...ringOf(7, 0.3, (x, z) => ball(0.07, 0.7, x, 0.045, z, C.stoneMid)),
    box(0.5, 0.06, 0.07, 0, 0.06, 0, C.woodDark, [0, 0.6, 0]),
    box(0.5, 0.06, 0.07, 0, 0.09, 0, C.woodDark, [0, -0.7, 0]),
    cone(0.17, 0.42, 0, 0.3, 0, C.fireRed, 8),
    cone(0.1, 0.3, 0.02, 0.26, 0.01, C.fire, 8),
    ball(0.06, 1, -0.01, 0.14, 0, C.fireCore),
  ],
  shelter: [
    ...CORNERS.map(([x, z]) => box(0.06, z > 0 ? 0.8 : 0.55, 0.06, x * 0.38, z > 0 ? 0.4 : 0.275, z * 0.32, C.wood)),
    box(0.62, 0.03, 0.5, 0, 0.03, 0, 0x55541e),
    box(1.02, 0.05, 0.94, 0, 0.72, 0, C.leafOlive, [0.3, 0, 0]),
    box(0.5, 0.04, 0.5, -0.2, 0.8, -0.1, 0x394f08, [0.3, 0.4, 0]),
    box(0.46, 0.04, 0.46, 0.22, 0.74, 0.12, 0x4f5c0a, [0.3, -0.3, 0]),
    ball(0.035, 1, 0.3, 0.84, -0.2, 0xb3261e),
    ball(0.035, 1, -0.1, 0.9, 0.05, 0xb3261e),
    ball(0.035, 1, 0.08, 0.86, -0.28, 0xb3261e),
  ],
  // the ground
  gravel: [
    cyl(0.15, 0.16, 0.03, -0.24, 0.015, -0.2, 0xa59450, 9),
    cyl(0.11, 0.12, 0.03, 0.14, 0.015, -0.28, 0x9d8b45, 8),
    cyl(0.13, 0.14, 0.03, 0.28, 0.015, 0.06, 0x746734, 9),
    cyl(0.1, 0.11, 0.03, -0.06, 0.015, 0.04, 0xa59450, 8),
    cyl(0.14, 0.15, 0.03, -0.26, 0.015, 0.28, 0x9d8b45, 9),
    cyl(0.09, 0.1, 0.03, 0.1, 0.015, 0.32, 0x746734, 8),
  ],
  boulder: [ball(0.4, 0.75, -0.05, 0.27, 0, 0xab9a63), ball(0.28, 0.8, 0.27, 0.19, 0.14, 0x978855), ball(0.22, 0.8, -0.25, 0.16, 0.2, 0x7d6f46)],
  tree: [
    cyl(0.1, 0.17, 0.72, 0, 0.36, 0, 0x6a3c10, 8),
    box(0.3, 0.08, 0.1, 0.08, 0.04, 0.05, 0x5a320c, [0, 0.5, 0]),
    box(0.26, 0.08, 0.1, -0.1, 0.04, -0.04, 0x5a320c, [0, -0.7, 0]),
    ball(0.34, 0.8, 0, 0.98, 0, C.leaf),
    ball(0.26, 0.8, 0.26, 0.8, 0.1, 0x39551a),
    ball(0.26, 0.8, -0.24, 0.84, -0.12, C.leafDark),
    ball(0.22, 0.8, 0.04, 1.22, 0.06, 0x39551a),
  ],
  deadTree: [
    cyl(0.07, 0.14, 0.8, 0, 0.4, 0, 0x6a3c10, 8),
    box(0.05, 0.5, 0.05, 0.16, 0.9, 0, 0x5a320c, [0, 0, -0.8]),
    box(0.05, 0.46, 0.05, -0.15, 0.86, 0.04, 0x5a320c, [0.2, 0, 0.75]),
    box(0.04, 0.4, 0.04, 0.02, 1.0, -0.12, 0x5a320c, [0.7, 0, 0.1]),
    box(0.26, 0.07, 0.09, 0.06, 0.035, 0.04, 0x5a320c, [0, 0.4, 0]),
  ],
  spring: [
    cyl(0.36, 0.36, 0.03, 0, 0.03, 0, C.water, 14),
    ...ringOf(8, 0.41, (x, z, i) => ball(i % 2 ? 0.13 : 0.15, 0.7, x, 0.09, z, i % 2 ? 0x82713d : 0xa69151)),
    ball(0.08, 0.7, 0.12, 0.06, 0.05, 0x82713d),
    ball(0.06, 0.7, -0.14, 0.05, -0.1, 0xa69151),
  ],
  deck: [
    box(0.98, 0.07, 0.98, 0, 0.065, 0, 0x7a480f),
    box(0.96, 0.012, 0.02, 0, 0.105, -0.25, C.woodDark),
    box(0.96, 0.012, 0.02, 0, 0.105, 0, C.woodDark),
    box(0.96, 0.012, 0.02, 0, 0.105, 0.25, C.woodDark),
    ...CORNERS.map(([x, z]) => box(0.13, 0.24, 0.13, x * 0.42, 0.12, z * 0.42, 0x5a340c)),
  ],
  monolith: [
    box(0.52, 0.1, 0.52, 0, 0.05, 0, C.monolithDark),
    cyl(0.11, 0.2, 1.5, 0, 0.85, 0, C.monolith, 4, [0, Math.PI / 4, 0]),
    box(0.26, 0.05, 0.26, 0, 1.05, 0, C.monolithDark, [0, Math.PI / 4, 0]),
    cone(0.15, 0.22, 0, 1.71, 0, C.monolith, 4, [0, Math.PI / 4, 0]),
    torus(0.13, 0.028, 0, 1.92, 0, 0x8a8a6a),
  ],
  torch: [
    cyl(0.03, 0.035, 0.7, 0, 0.35, 0, 0x513c1a, 8),
    cyl(0.07, 0.05, 0.1, 0, 0.73, 0, 0x3d4148, 8),
    cone(0.085, 0.26, 0, 0.9, 0, C.ember, 8),
    cone(0.045, 0.16, 0, 0.88, 0, C.fireCore, 8),
  ],
  stick: [box(0.5, 0.05, 0.06, 0, 0.03, 0, C.woodPale, [0, 0.3, 0]), box(0.42, 0.045, 0.05, 0.03, 0.05, 0.04, C.woodLight, [0, -0.5, 0])],
  straw: [
    box(0.45, 0.04, 0.06, 0, 0.03, 0, C.straw, [0, 0.2, 0]),
    box(0.45, 0.04, 0.06, 0.02, 0.05, 0.03, C.strawLight, [0, -0.5, 0]),
    box(0.4, 0.04, 0.06, -0.03, 0.07, -0.02, 0xb78534, [0, 1.1, 0]),
  ],
  pebble: [ball(0.15, 0.62, -0.03, 0.08, 0, 0xa18f54), ball(0.09, 0.7, 0.17, 0.055, 0.08, 0x8f7f48)],
  sprout: [ball(0.1, 0.7, 0, 0.06, 0, C.leaf), ball(0.07, 0.8, 0.1, 0.1, 0.03, C.leafDark)],
  // what the simulation makes while a battle runs: shots in flight, what the dead leave, what the ground grows
  arrow: [box(0.035, 0.035, 0.5, 0, 0.5, 0, C.arrow), cone(0.05, 0.12, 0, 0.5, 0.3, C.arrowHead, 6, [Math.PI / 2, 0, 0]), box(0.1, 0.012, 0.12, 0, 0.5, -0.22, C.arrowFletch)],
  ball: [['ball', 0.12, 1, opts(0, 0.45, 0, undefined)]],
  body: [box(0.34, 0.12, 0.8, 0, 0.06, 0)],
  splat: [cyl(0.3, 0.32, 0.016, 0, 0.008, 0, C.blood, 10), cyl(0.08, 0.09, 0.016, 0.3, 0.008, 0.18, C.blood, 8), cyl(0.05, 0.06, 0.016, -0.26, 0.008, -0.24, C.blood, 8)],
  gem: [ball(0.1, 1.2, 0, 0.12, 0), ball(0.05, 1, 0.03, 0.19, 0.03)],
  plank: [box(0.5, 0.05, 0.14, 0, 0.03, 0, 0x825118)],
  medicine: [box(0.17, 0.16, 0.12, 0, 0.08, 0, C.white), box(0.1, 0.05, 0.08, 0, 0.185, 0, C.grey), box(0.09, 0.03, 0.125, 0, 0.08, 0, 0xc0392b)],
  // anything that can be picked up and has no shape of its own: a small bundle in the colour its record gives it
  pouch: [ball(0.13, 0.75, 0, 0.1, 0), cyl(0.035, 0.06, 0.07, 0, 0.21, 0, undefined, 6)],
  coconut: [ball(0.14, 0.92, 0, 0.13, 0, C.coconut)],
  stone: [ball(0.17, 0.7, 0, 0.1, 0, 0xa79557)],
  bush: [ball(0.3, 0.75, 0, 0.2, 0, 0x74640a), ball(0.22, 0.75, 0.22, 0.16, 0.08, 0x7b6c0e), ball(0.2, 0.75, -0.2, 0.15, -0.1, 0x5d500a)],
  flower: [cyl(0.015, 0.02, 0.18, 0, 0.09, 0, C.leaf, 6), ball(0.07, 0.7, 0, 0.2, 0, 0x9a8d2c), ball(0.03, 1, 0, 0.24, 0, C.fire)],
  palm: [cyl(0.06, 0.1, 1.2, 0, 0.6, 0, 0x7a5a2a, 8), ball(0.4, 0.4, 0, 1.25, 0, C.leaf), ball(0.3, 0.4, 0.26, 1.18, 0.1, C.leafDark), ball(0.3, 0.4, -0.24, 1.2, -0.12, 0x39551a)],
  coral: [cone(0.14, 0.34, 0, 0.17, 0, C.coral, 7), cone(0.1, 0.24, 0.14, 0.12, 0.06, 0x5baa90, 7), cone(0.09, 0.2, -0.12, 0.1, -0.06, 0x3f7563, 7)],
  fish: [box(0.34, 0.1, 0.12, 0, 0.03, 0, 0x7fa6c9), box(0.1, 0.08, 0.02, -0.2, 0.03, 0, 0x5f86ad)],
  crab: [ball(0.11, 0.6, 0, 0.06, 0, 0xc8553d)],
  fin: [cone(0.1, 0.28, 0, 0.1, 0, 0x5f646b, 6)],
  // what a generated story map grows and what walks on it. These are stand-ins made for this remake: each
  // record is told apart by its outline and its colour, not drawn after the original's sprite.
  pine: [cyl(0.07, 0.11, 0.5, 0, 0.25, 0, 0x5a3a16, 8), cone(0.42, 0.55, 0, 0.62, 0, 0x2f5a3a, 8), cone(0.32, 0.5, 0, 0.95, 0, 0x376644, 8), cone(0.2, 0.42, 0, 1.25, 0, 0x417450, 8)],
  cactus: [cyl(0.11, 0.13, 0.8, 0, 0.4, 0, 0x4f8a3a, 8), cyl(0.06, 0.06, 0.34, 0.2, 0.5, 0, 0x457a33, 6), box(0.16, 0.06, 0.06, 0.1, 0.36, 0, 0x457a33), cyl(0.05, 0.05, 0.26, -0.18, 0.62, 0, 0x5b9a44, 6), box(0.14, 0.05, 0.05, -0.09, 0.5, 0, 0x5b9a44)],
  bamboo: [cyl(0.035, 0.04, 1.3, -0.1, 0.65, 0.04, 0x8aa83a, 6), cyl(0.035, 0.04, 1.1, 0.08, 0.55, -0.06, 0x7b9a30, 6), cyl(0.03, 0.035, 0.9, 0.02, 0.45, 0.12, 0x95b545, 6), ball(0.16, 0.5, -0.1, 1.3, 0.04, 0x6f9a2c), ball(0.14, 0.5, 0.08, 1.1, -0.06, 0x5f8a24)],
  corn: [cyl(0.025, 0.03, 0.9, 0, 0.45, 0, 0x7a9a34, 6), box(0.3, 0.02, 0.07, 0.1, 0.5, 0, 0x6a8a2c, [0, 0, 0.5]), box(0.3, 0.02, 0.07, -0.1, 0.62, 0, 0x6a8a2c, [0, 0, -0.5]), cyl(0.045, 0.05, 0.2, 0.05, 0.72, 0, 0xe0c040, 6)],
  desertTree: [cyl(0.07, 0.12, 0.6, 0, 0.3, 0, 0x8a6a3a, 8), ball(0.36, 0.45, 0, 0.72, 0, 0x9a9a4a), ball(0.24, 0.45, 0.22, 0.62, 0.1, 0x8a8a3e)],
  sapling: [cyl(0.02, 0.03, 0.34, 0, 0.17, 0, 0x6a4a1c, 6), ball(0.13, 0.8, 0, 0.38, 0), ball(0.09, 0.8, 0.08, 0.28, 0.05)],
  stump: [cyl(0.15, 0.19, 0.22, 0, 0.11, 0, 0x6a3c10, 10), cyl(0.12, 0.12, 0.012, 0, 0.226, 0, 0xb08a52, 10)],
  fern: [cone(0.2, 0.34, 0, 0.17, 0, 0x3f7a35, 6), cone(0.15, 0.26, 0.16, 0.13, 0.08, 0x356b2c, 6), cone(0.14, 0.24, -0.15, 0.12, -0.07, 0x4a8a3f, 6)],
  ore: [ball(0.36, 0.7, 0, 0.24, 0, 0x6f6a66), ball(0.2, 0.8, 0.22, 0.2, 0.12, 0x5d5854), ball(0.09, 1, -0.12, 0.4, 0.14, 0xb0683a), ball(0.07, 1, 0.14, 0.42, -0.1, 0xb0683a), ball(0.06, 1, -0.2, 0.22, -0.16, 0xc07844)],
  hand: [cyl(0.05, 0.06, 0.3, 0, 0.15, 0, 0xc9bb86, 6), box(0.14, 0.1, 0.05, 0, 0.34, 0, 0xc9bb86), box(0.03, 0.12, 0.03, -0.05, 0.44, 0, 0xb5a672), box(0.03, 0.14, 0.03, 0, 0.46, 0, 0xb5a672), box(0.03, 0.12, 0.03, 0.05, 0.44, 0, 0xb5a672)],
  // a four-legged animal (it faces +z): body, head, legs, tail. The record gives the two colours.
  beast: [box(0.26, 0.24, 0.6, 0, 0.34, 0), box(0.2, 0.2, 0.24, 0, 0.42, 0.38), box(0.07, 0.22, 0.07, -0.09, 0.11, 0.2), box(0.07, 0.22, 0.07, 0.09, 0.11, 0.2), box(0.07, 0.22, 0.07, -0.09, 0.11, -0.2), box(0.07, 0.22, 0.07, 0.09, 0.11, -0.2), box(0.05, 0.05, 0.2, 0, 0.4, -0.38)],
  critter: [box(0.15, 0.14, 0.3, 0, 0.14, 0), box(0.12, 0.12, 0.14, 0, 0.2, 0.2), box(0.04, 0.16, 0.03, -0.035, 0.33, 0.2), box(0.04, 0.16, 0.03, 0.035, 0.33, 0.2), ball(0.05, 1, 0, 0.17, -0.17)],
  lizard: [box(0.3, 0.12, 0.8, 0, 0.1, 0), box(0.2, 0.1, 0.36, 0, 0.1, 0.56), box(0.1, 0.08, 0.5, 0, 0.07, -0.62), box(0.5, 0.05, 0.08, 0, 0.04, 0.26), box(0.5, 0.05, 0.08, 0, 0.04, -0.26)],
  snake: [box(0.07, 0.06, 0.3, 0.05, 0.03, 0.2, undefined, [0, 0.5, 0]), box(0.07, 0.06, 0.3, -0.05, 0.03, -0.02, undefined, [0, -0.5, 0]), box(0.06, 0.05, 0.28, 0.05, 0.03, -0.24, undefined, [0, 0.5, 0]), box(0.1, 0.08, 0.12, 0.12, 0.08, 0.36)],
  spider: [ball(0.14, 0.7, 0, 0.16, -0.06), ball(0.09, 0.8, 0, 0.14, 0.12), box(0.56, 0.025, 0.025, 0, 0.12, 0.08, undefined, [0, 0.3, 0]), box(0.56, 0.025, 0.025, 0, 0.12, 0.08, undefined, [0, -0.3, 0]), box(0.56, 0.025, 0.025, 0, 0.12, -0.04, undefined, [0, 0.6, 0]), box(0.56, 0.025, 0.025, 0, 0.12, -0.04, undefined, [0, -0.6, 0])],
  bird: [box(0.1, 0.09, 0.22, 0, 0.95, 0), box(0.5, 0.02, 0.12, 0, 0.98, 0.01), cone(0.03, 0.08, 0, 0.96, 0.14, 0xe0a030, 5, [Math.PI / 2, 0, 0])],
  swarm: [ball(0.03, 1, 0.1, 0.5, 0, 0xe0c040), ball(0.03, 1, -0.08, 0.6, 0.1, 0xe0c040), ball(0.03, 1, 0, 0.42, -0.12, 0xe0c040), ball(0.03, 1, 0.12, 0.66, -0.06, 0x2a2418), ball(0.03, 1, -0.12, 0.48, -0.04, 0x2a2418)],
  floor: [box(0.98, 0.04, 0.98, 0, 0.02, 0)],
  splash: [cyl(0.3, 0.32, 0.016, 0, 0.008, 0, 0x6fb8e0, 10), cyl(0.08, 0.09, 0.016, 0.3, 0.008, 0.18, 0x8fd0f0, 8)],
  hive: [ball(0.2, 1.1, 0, 0.26, 0, 0xc9a23a), ball(0.14, 1, 0, 0.44, 0, 0xb08a2c), box(0.07, 0.06, 0.02, 0, 0.2, 0.19, 0x2a2418)],
  // what the menu scene places besides (after the original's sprites; the raft has none in the atlas)
  portalActive: [
    box(0.98, 0.06, 0.98, 0, 0.03, 0, C.stoneMoss),
    cyl(0.38, 0.4, 0.06, 0, 0.09, 0, C.stoneMossLight, 8),
    cyl(0.2, 0.2, 0.012, 0, 0.126, 0, 0x35e0c8, 8),
    ...CORNERS.flatMap(([x, z]) => [cyl(0.09, 0.11, 0.3, x * 0.37, 0.21, z * 0.37, C.stoneMossDark, 8), ball(0.125, 1.1, x * 0.37, 0.45, z * 0.37, C.stoneMoss)]),
    cone(0.17, 0.62, 0, 0.44, 0, 0x2fd6c0, 8),
    cone(0.1, 0.44, 0.03, 0.36, 0.02, 0x9af5e6, 8),
  ],
  house: [
    box(0.98, 0.06, 0.98, 0, 0.03, 0, 0xb5892a),
    box(0.66, 0.86, 0.78, -0.12, 0.49, -0.06, 0xb3a36b),
    box(0.67, 0.03, 0.79, -0.12, 0.36, -0.06, C.stoneDark),
    box(0.67, 0.03, 0.79, -0.12, 0.64, -0.06, C.stoneDark),
    box(0.2, 0.44, 0.04, -0.12, 0.28, 0.335, 0x3a3524),
    // the walled flat roof
    box(0.72, 0.1, 0.1, -0.12, 0.97, -0.4, C.stoneLight),
    box(0.72, 0.1, 0.1, -0.12, 0.97, 0.28, C.stoneLight),
    box(0.1, 0.1, 0.6, -0.43, 0.97, -0.06, C.stoneLight),
    box(0.1, 0.1, 0.6, 0.19, 0.97, -0.06, C.stoneLight),
    box(0.52, 0.02, 0.58, -0.12, 0.93, -0.06, 0xc0a24a),
    // the porch: a stone slab on two posts
    box(0.3, 0.07, 0.7, 0.34, 0.66, 0.06, C.stoneLight),
    box(0.07, 0.62, 0.07, 0.44, 0.31, 0.36, C.wood),
    box(0.07, 0.62, 0.07, 0.44, 0.31, -0.24, C.wood),
    box(0.14, 0.09, 0.2, -0.34, 0.1, 0.42, 0x8a4a14),
  ],
  skull: [
    ball(0.15, 0.95, 0, 0.2, 0, 0xe3d5b0),
    box(0.17, 0.1, 0.16, 0, 0.07, 0.03, 0xd2c39a),
    ball(0.04, 1, -0.055, 0.19, 0.125, 0x2a2318),
    ball(0.04, 1, 0.055, 0.19, 0.125, 0x2a2318),
  ],
  bones: [
    box(0.46, 0.05, 0.06, 0, 0.035, 0, 0xc9b25a, [0, 0.6, 0]),
    box(0.34, 0.05, 0.06, 0.02, 0.05, 0, 0xb39c48, [0, -0.8, 0]),
    ball(0.05, 0.8, 0.2, 0.04, -0.13, 0xc9b25a),
    ball(0.05, 0.8, -0.2, 0.04, 0.13, 0xc9b25a),
  ],
  raft: [
    ...[-0.36, -0.18, 0, 0.18, 0.36].map((z, i) => cyl(0.085, 0.085, 0.96, 0, 0.085, z, i % 2 ? 0x7a4a16 : 0x8a561a, 8, [0, 0, Math.PI / 2])),
    box(0.07, 0.04, 0.9, -0.3, 0.185, 0, C.woodDark),
    box(0.07, 0.04, 0.9, 0.3, 0.185, 0, C.woodDark),
    cyl(0.025, 0.03, 0.8, 0, 0.58, 0, C.woodPale, 6),
    box(0.02, 0.42, 0.5, 0.02, 0.7, 0, 0xd9cfa6),
  ],
  appleTree: [
    cyl(0.13, 0.22, 0.6, 0, 0.3, 0, 0x5f3511, 8),
    box(0.34, 0.09, 0.12, 0.1, 0.045, 0.06, 0x4f2c0c, [0, 0.5, 0]),
    box(0.3, 0.09, 0.12, -0.12, 0.045, -0.05, 0x4f2c0c, [0, -0.7, 0]),
    ball(0.5, 0.72, 0, 1.0, 0, 0x3f5a1c),
    ball(0.36, 0.75, 0.34, 0.86, 0.14, 0x2f4a12),
    ball(0.36, 0.75, -0.32, 0.9, -0.16, 0x48651f),
    ball(0.3, 0.8, 0.05, 1.3, 0.05, 0x587a24),
    ball(0.045, 1, 0.3, 0.74, 0.36, 0xc0392b),
    ball(0.045, 1, -0.38, 0.8, 0.2, 0xc0392b),
    ball(0.045, 1, 0.05, 0.72, 0.48, 0xc0392b),
  ],
};

// What a figure holds in its right hand (src/show.js). These are drawn in the hand's own space: the grip is at
// the origin, the thing points forward along +z, and up is +y. The remake's own stand-ins, like the rest.
Object.assign(SHAPES, {
  heldAxe: [box(0.03, 0.03, 0.42, 0, 0, 0.17, C.wood), box(0.025, 0.14, 0.1, 0, 0.05, 0.33)],
  heldPick: [box(0.03, 0.03, 0.44, 0, 0, 0.18, C.wood), box(0.03, 0.22, 0.045, 0, 0, 0.37), box(0.022, 0.07, 0.035, 0, 0.135, 0.355), box(0.022, 0.07, 0.035, 0, -0.135, 0.355)],
  heldBlade: [box(0.03, 0.035, 0.11, 0, 0, 0.015, 0x3a2a1a), box(0.05, 0.016, 0.02, 0, 0, 0.075, 0x5a5d63), box(0.012, 0.065, 0.36, 0, 0.008, 0.265)],
  heldClub: [box(0.032, 0.032, 0.3, 0, 0, 0.11, C.wood), box(0.075, 0.075, 0.17, 0, 0, 0.33)],
  heldSpear: [box(0.024, 0.024, 0.86, 0, 0, 0.16, C.woodPale), cone(0.04, 0.15, 0, 0, 0.66, undefined, 6, [Math.PI / 2, 0, 0])],
  // held flat, the stave across the hand: from the camera above, an upright bow is a line
  heldBow: [
    box(0.2, 0.022, 0.03, 0, 0, 0.1, C.wood),
    box(0.22, 0.02, 0.026, 0.19, 0, 0.06, C.wood, [0, 0.42, 0]),
    box(0.22, 0.02, 0.026, -0.19, 0, 0.06, C.wood, [0, -0.42, 0]),
    box(0.56, 0.006, 0.006, 0, 0, 0.012),
  ],
  heldHammer: [box(0.03, 0.03, 0.4, 0, 0, 0.16, C.wood), box(0.07, 0.16, 0.08, 0, 0, 0.35)],
  heldTorch: [box(0.03, 0.03, 0.4, 0, 0, 0.14, 0x513c1a), box(0.05, 0.05, 0.07, 0, 0, 0.36, 0x3d4148), cone(0.06, 0.18, 0, 0.02, 0.47, undefined, 8, [Math.PI / 2, 0, 0])],
  heldCup: [cyl(0.05, 0.04, 0.1, 0, 0.0, 0.07, undefined, 8)],
  heldBucket: [cyl(0.08, 0.065, 0.13, 0, -0.1, 0.03, undefined, 8), box(0.012, 0.09, 0.012, 0, -0.03, 0.03, 0x5a5d63)],
  heldThing: [ball(0.065, 0.85, 0, 0, 0.05)],
});

/** record id -> [held shape, ...the colours of the parts that do not fix their own]. */
const HELD = {
  stone_axe: ['heldAxe', 0x8d9299], iron_axe: ['heldAxe', C.ironLight],
  stone_pick: ['heldPick', 0x8d9299, 0x8d9299, 0x8d9299], iron_pick: ['heldPick', C.ironLight, C.ironLight, C.ironLight],
  machete: ['heldBlade', 0xc9ced3], fire_sword: ['heldBlade', C.fire],
  club: ['heldClub', C.woodDark], morning_star: ['heldClub', C.iron],
  stone_spear: ['heldSpear', 0x8d9299],
  bow: ['heldBow', 0xe8e2cf], npc_bow: ['heldBow', 0xe8e2cf], power_bow: ['heldBow', C.gem], fire_bow: ['heldBow', C.fire], ice_bow: ['heldBow', C.ice],
  hammer: ['heldHammer', 0x8d9299], iron_hammer: ['heldHammer', C.ironLight],
  torch: ['heldTorch', 0x3d4148], lighted_torch: ['heldTorch', C.ember],
  bamboo_cup: ['heldCup', 0x9aa85a], bucket: ['heldBucket', C.woodLight],
};

/**
 * What an item looks like in a figure's hand: its own shape when it has one, else a small lump in the colour
 * its record gives it (the sheet writes colours as ARGB, "#ffrrggbb").
 */
export function heldLookOf(id, record = null) {
  const held = HELD[id];
  if (held) return { shape: held[0], colors: held.slice(1) };
  const argb = parseInt(String(record?.color ?? '#ff9aa5b1').slice(1), 16);
  return { shape: 'heldThing', colors: [argb & 0xffffff] };
}

/** record id -> shape, for every record the maps place and every record the simulation can create. */
const SHAPE_OF = {
  portal: 'portal', monolith: 'monolith', boulder: 'boulder', flint: 'pebble', stick: 'stick', straw: 'straw', vine: 'sprout',
  dead_tree: 'deadTree', vine_tree: 'tree', water_spring: 'spring', gravel: 'gravel', lighted_torch: 'torch',
  wood_fence: 'fence', corner_wood_fence: 'cornerFence', stone_wall: 'wall', corner_stone_wall: 'cornerWall', closed_door: 'door',
  crate: 'crate', wood_table: 'table', anvil: 'anvil', furnace: 'furnace', campfire: 'campfire', leaf_shelter: 'shelter', deck: 'deck',
  arrow_tower: 'towerWood', poison_arrow_tower: 'towerWood', stone_arrow_tower: 'towerStone', stone_poison_arrow_tower: 'towerStone',
  fire_tower: 'towerWoodFire', stone_fire_tower: 'towerStoneFire', ice_tower: 'towerWoodIce', stone_ice_tower: 'towerStoneIce',
  player_1: 'figure', player_2: 'figure', player_3: 'figure', player_4: 'figure', krafteer: 'figure', battle_krafteer: 'figure',
  undead: 'figure', wood_tent: 'shelter', water_well: 'spring', open_door: 'door', wood_wall: 'fence', corner_wood_wall: 'cornerFence', stash: 'crate',
  player_male: 'figure', player_female: 'figure', // the player of a Battle map (the maps that are not battles place player_1..4)
  enemy_soldier: 'figure', placed_undead: 'figure', placed_archer: 'figure',
  // the rest of the wave pool: the simulation spawns them at the portals
  enemy_soldier_equipped: 'figure', enemy_archer: 'figure', enemy_leader: 'figure', fire_enemy_leader: 'figure',
  ice_enemy_leader: 'figure', enemy_healer: 'figure', enemy_heavy: 'figure', spectre: 'figure', fire_golem: 'figure',
  enemy_boss: 'figure',
  // the menu scene (game.dl `menu`)
  active_portal: 'portalActive', stone_house: 'house', skull: 'skull', bones: 'bones', raft: 'raft', apple_tree: 'appleTree',
};

// Names the maps use that content.dl has no record for (check-data.mjs lists them); drawn as what they are.
const LOOSE = { CampFire: 'campfire', Castaway: 'figure', CastawayFollow: 'figure' };

/** record id -> the kind of figure (src/figure.js) that is drawn for it. */
const FIGURE_OF = {
  player_1: 'castaway1', player_2: 'castaway2', player_3: 'castaway3', player_4: 'castaway4',
  player_male: 'castaway1', player_female: 'castaway2',
  krafteer: 'krafteer', battle_krafteer: 'krafteer',
  enemy_soldier: 'skeleton', enemy_soldier_equipped: 'skeleton', placed_undead: 'skeleton', undead: 'skeleton',
  enemy_archer: 'archer', placed_archer: 'archer',
  enemy_leader: 'leader', fire_enemy_leader: 'leaderFire', ice_enemy_leader: 'leaderIce',
  enemy_healer: 'healer', enemy_heavy: 'heavy', enemy_boss: 'boss', spectre: 'spectre', fire_golem: 'golem',
};
/** The projectiles the records cast: record id -> [colour, shape]. */
const SHOT = {
  arrow: [PALETTE.arrow, 'arrow'], poison_arrow: [PALETTE.poison, 'arrow'], tower_arrow: [PALETTE.arrow, 'arrow'],
  tower_poison_arrow: [PALETTE.poison, 'arrow'], enemy_arrow: [0x2b2f36, 'arrow'], power_shot: [PALETTE.portal, 'arrow'],
  tower_iceball: [PALETTE.ice, 'ball'], iceball: [PALETTE.ice, 'ball'], tower_fireball: [PALETTE.fire, 'ball'],
  fireball: [PALETTE.fire, 'ball'], power_ball: [PALETTE.gem, 'ball'],
};
/** An animal's look: the shape, its body colour for the first part and its darker colour for the others. */
const beast = (shape, body, dark) => [shape, body, ...Array.from({ length: SHAPES[shape].length - 1 }, () => dark)];
/** What the ground grows, what the sea grows, and what the dead leave: record id -> [shape, ...part colours]. */
const GROWN = {
  stone: ['stone'], bush: ['bush'], flower: ['flower'], palmtree: ['palm'], young_palmtree: ['palm'],
  vine_tree_seed: ['sprout'], coconut: ['coconut'], coral: ['coral'],
  fish: ['fish'], shark: ['fin'], crab: ['crab'], baby_crab: ['crab', 0xe08a6a],
  dead_enemy_soldier: ['body', 0x4a1f24], dead_enemy_leader: ['body', 0x2f1738], blood_splatter: ['splat'],
  dead_enemy_healer: ['body', 0x1f3a2a], dead_enemy_heavy: ['body', 0x23262b],
  medicine: ['medicine'], plank: ['plank'], power_gem: ['gem', PALETTE.gem, PALETTE.gemDark],
  fire_gem: ['gem', PALETTE.fire, PALETTE.fireCore], ice_gem: ['gem', PALETTE.ice, PALETTE.iceLight],
  // the story maps: what their terrains generate (content.dl `generate`), what that grows into and leaves
  forest_tree: ['tree'], pine_tree: ['pine'], pine: ['pine'], desert_tree: ['desertTree'], cactus: ['cactus'], bamboo_tree: ['bamboo'],
  bamboo_plant: ['bamboo'], bamboo_crop: ['sapling', 0x8aa83a, 0x7b9a30], corn_tree: ['corn'], corn_crops: ['corn'], fertilized_corn_crops: ['corn'],
  corn_seedlings: ['sapling', 0x7a9a34, 0x6a8a2c], forest_tree_sapling: ['sapling', C.leaf, C.leafDark], vine_tree_sapling: ['sapling', 0x39551a, C.leafDark],
  apple_tree_sapling: ['sapling', 0x3f5a1c, 0x2f4a12], pine_sapling: ['sapling', 0x2f5a3a, 0x376644], desert_tree_sapling: ['sapling', 0x9a9a4a, 0x8a8a3e],
  shrub: ['bush'], fern: ['fern'], tree_stump: ['stump'], palm_tree_stump: ['stump'], dead_palm_tree: ['deadTree'], dead_pine_tree: ['deadTree'],
  iron_mine: ['ore'], undead_hand: ['hand'], monolith_hand: ['hand'],
  hog: beast('beast', 0x6b4a3a, 0x4f3528), tamed_hog: beast('beast', 0x8a6a56, 0x6b4a3a), wolf: beast('beast', 0x7d8087, 0x5a5d63), tamed_wolf: beast('beast', 0xa9adb5, 0x7d8087),
  puma: beast('beast', 0xb08a4a, 0x8a6a36), baby_puma: beast('critter', 0xb08a4a, 0x8a6a36), rabbit: beast('critter', 0xb9a58c, 0x9a8870),
  alligator: beast('lizard', 0x4a6a3a, 0x3a5530), baby_alligator: beast('critter', 0x4a6a3a, 0x3a5530), snake: beast('snake', 0x7a8a3a, 0x5d6b2a),
  baby_snake: beast('snake', 0x9aa85a, 0x7a8a3a), spider: beast('spider', 0x2a2420, 0x3a322c), bird: ['bird', 0x5a4a3a, 0x3f3428],
  baby_shark: ['fin'], kreep: beast('spider', 0x5a2a6a, 0x3f1c4a), kreep_spawn: beast('critter', 0x5a2a6a, 0x3f1c4a), bee_swarm: ['swarm'],
  dead_rabbit: ['body', 0x9a8870], dead_hog: ['body', 0x4f3528], dead_wolf: ['body', 0x5a5d63], dead_puma: ['body', 0x8a6a36], dead_snake: ['body', 0x5d6b2a],
  dead_alligator: ['body', 0x3a5530], dead_bird: ['body', 0x3f3428], dead_shark: ['body', 0x5f646b],
  bee_hive: ['hive'],
  water_splash: ['splash'],
  wood_floor: ['floor', 0x825118], stone_paving: ['floor', C.stone], plantation: ['floor', 0x5a4028],
};

/**
 * The shape of a record and the colours for the parts of it that do not fix their own (an empty list when the
 * shape has all of them; a figure carries its kind instead, and is painted from that kind's palette), or null
 * when nothing is drawn for the record.
 */
export function lookOf(id, record = null) {
  if (SHOT[id]) return { shape: SHOT[id][1], colors: [SHOT[id][0]] };
  if (GROWN[id]) return { shape: GROWN[id][0], colors: GROWN[id].slice(1) };
  const shape = SHAPE_OF[id] ?? LOOSE[id];
  if (shape === 'figure') return { shape, figure: FIGURE_OF[id] ?? 'castaway1', colors: [] };
  if (shape) return { shape, colors: [] };
  // A record that can be picked up is always seen: with no shape of its own it is drawn as a small bundle in
  // the colour its record gives it (the sheet writes colours as ARGB, "#ffrrggbb").
  if (record?.actions?.includes('pick')) {
    const argb = parseInt(String(record.color ?? '#ff9aa5b1').slice(1), 16);
    return { shape: 'pouch', colors: [((argb >>> 16) & 255) << 16 | ((argb >>> 8) & 255) << 8 | (argb & 255)] };
  }
  return null;
}

/** The records that run in a line: which way they run is read from the ones next to them. */
const RUNNING = new Set(['stone_wall', 'wood_fence', 'closed_door']);
const ENDS = new Set(['corner_stone_wall', 'corner_wood_fence']);
export const isRunning = (id) => RUNNING.has(id) || ENDS.has(id);

/**
 * Which way a wall, fence or door runs: a quarter turn when its neighbours are to the north and south and not
 * to the east and west, as the original's two sprites for each of them do. `cells` holds "x,y" of every
 * running record on the map (see runCells).
 */
export function runYaw(id, x, y, cells) {
  if (!RUNNING.has(id)) return 0;
  const eastWest = cells.has(`${x - 1},${y}`) || cells.has(`${x + 1},${y}`);
  const northSouth = cells.has(`${x},${y - 1}`) || cells.has(`${x},${y + 1}`);
  return northSouth && !eastWest ? Math.PI / 2 : 0;
}

/** The cells of the running records among `things`, which have `x`, `y` and a record id (`idOf`). */
export function runCells(things, idOf = (t) => t.id) {
  const cells = new Set();
  for (const t of things) if (isRunning(idOf(t))) cells.add(`${Math.floor(t.x)},${Math.floor(t.y)}`);
  return cells;
}
