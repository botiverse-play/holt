// Buildings. Origin = footprint centre on the ground; sizes are world px.
import * as THREE from 'three';
import { C, TAU, at, ball, blob, box, cone, cyl, rng, flame, log, prism, beam, bar, logBetween, frameBox } from './env-kit.js';
import { raft } from './tools.js';

const HALF_PI = Math.PI / 2;

// ───────────────────────── fire ─────────────────────────

/** Log pile shared by every campfire frame: three logs lying in a star, three leaning together. */
function fireLogs() {
  const g = new THREE.Group();
  g.add(at(cyl(15, 16.5, 1.4, C.ash, { seg: 12 }), 0, 0.7, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5, c = Math.cos(a), s = Math.sin(a);
    g.add(logBetween([c * 2, 3.3, s * 2], [c * 18, 4.4, s * 18], 3.5, C.bark));
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 1.55, c = Math.cos(a), s = Math.sin(a);
    g.add(logBetween([c * 14, 3.2, s * 14], [c * 1.2, 19, s * 1.2], 3.1, i % 2 ? C.bark : C.barkDark));
  }
  return g;
}

// One looping fire: the same flame with a different height, lean and side tongues in each frame.
const FLAME_FRAMES = [
  { h: 1.0, bend: [2, 0], rot: 0.0, tongue: 0.95, sparks: [[-6, 40, 3], [7, 34, -2]] },
  { h: 0.84, bend: [-4, 1], rot: 0.6, tongue: 1.2, sparks: [[5, 36, 4], [-3, 31, -1]] },
  { h: 1.1, bend: [1, -3], rot: 1.3, tongue: 0.8, sparks: [[-8, 43, 1], [4, 38, 5]] },
  { h: 0.92, bend: [5, 2], rot: 2.0, tongue: 1.1, sparks: [[8, 39, 2], [-5, 35, 4]] },
];

function flames(frame, k = 1) {
  const f = FLAME_FRAMES[frame];
  const g = new THREE.Group();
  const H = 31 * k * f.h;
  g.add(at(flame(H, 10.5 * k, C.fireRed, { bend: f.bend[0] * k, bendZ: f.bend[1] * k, glow: 0.35 }), 0, 3, 0));
  g.add(at(flame(H * 0.8, 8.2 * k, C.fireOrange, { bend: f.bend[0] * 0.5 * k, glow: 0.5 }), -2 * k, 3, 3.6 * k));
  g.add(at(flame(H * 0.5, 5 * k, C.fireYellow, { glow: 0.7 }), -3.2 * k, 3.5, 6 * k));
  for (let i = 0; i < 2; i++) {
    const a = i * Math.PI + f.rot;
    g.add(at(flame(H * 0.5 * f.tongue, 5 * k, i ? C.fireOrange : C.fireRed, { bend: (i ? -2 : 2) * k, glow: 0.45 }), Math.cos(a) * 7.5 * k, 3, Math.sin(a) * 5.5 * k));
  }
  for (const [x, y, z] of f.sparks) g.add(at(ball(1.4 * k, C.fireYellow, { seg: 6, emissive: C.fireYellow, emissiveIntensity: 0.9 }), x * k, y * k, z * k));
  return g;
}

function campfire(frame) {
  const g = new THREE.Group();
  g.add(fireLogs());
  if (frame >= 0) {
    g.add(flames(frame));
    g.add(frameBox(30, 47, 30)); // every frame of the loop gets the same rectangle
  }
  return g;
}

function firepit(frame) {
  const g = new THREE.Group();
  const rand = rng(11);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    const r = 4.8 + rand();
    g.add(at(blob(r, [C.stone, C.stoneDark, C.stoneLight][i % 3], { seed: 20 + i, bump: 0.22, sy: 0.8, flat: true }), Math.cos(a) * 14.5, r * 0.62, Math.sin(a) * 14.5, 0, rand() * 3, 0));
  }
  g.add(at(cyl(12, 12.5, 1.4, C.ash, { seg: 12 }), 0, 0.7, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.9, c = Math.cos(a), s = Math.sin(a);
    g.add(logBetween([c * 9, 2.8, s * 9], [-c * 9, 4.4, -s * 9], 2.9, i % 2 ? C.char : 0x3a2e28));
  }
  if (frame >= 0) {
    g.add(flames(frame, 0.8));
    g.add(frameBox(30, 40, 30));
  }
  return g;
}

// ───────────────────────── chest ─────────────────────────

/** Chest with its long side along Z, so the lock faces the lit −X side. */
function chest(open) {
  const g = new THREE.Group();
  const W = 22, H = 15, D = 34;
  const x0 = -W / 2;
  const top = 2 + H;
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(at(box(5, 2.6, 5, C.woodDeep), x * (W / 2 - 2), 1.3, z * (D / 2 - 2)));
  g.add(at(box(W, H, D, C.wood), 0, 2 + H / 2, 0));
  for (const y of [7, 12]) g.add(at(box(0.7, 1, D - 2, C.woodDark), x0 - 0.05, y, 0));
  for (const z of [-11, 11]) g.add(at(box(W + 1.2, H + 0.4, 3.2, C.ironDark), 0, 2 + H / 2, z));
  g.add(at(box(1.6, 6.5, 6.5, C.gold), x0 - 0.6, top - 1.5, 0));
  g.add(at(box(1.9, 2.2, 1.8, C.woodDeep), x0 - 0.8, top - 2, 0));
  // lid: half-round, hinged along the back top edge
  const lid = new THREE.Group();
  const r = W / 2 + 0.5, lh = 7.5;
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    pts.push([-W / 2 + Math.cos(a) * r, Math.sin(a) * lh]);
  }
  lid.add(prism(pts, D + 0.6, C.woodLight));
  const band = pts.map(([x, y]) => [-W / 2 + (x + W / 2) * 1.05, y * 1.08]);
  for (const z of [-11, 11]) lid.add(at(prism(band, 3.2, C.ironDark), 0, 0, z));
  lid.add(at(box(W - 3, 0.8, D - 3, C.woodDeep), -W / 2, 0.3, 0));
  lid.position.set(W / 2, top, 0);
  if (open) {
    lid.rotation.z = -1.75;
    g.add(at(box(W - 3, 1, D - 3, C.woodDeep), 0, top + 0.2, 0));
    for (const [x, z, c] of [[-4, 6, C.gold], [3, 9, C.goldDark], [-2, -3, C.gold], [4, 1, C.gold]]) g.add(at(cyl(3, 3, 1.2, c, { seg: 8 }), x, top + 1.2, z));
    g.add(at(blob(3, 0x4fc3f7, { seed: 2, bump: 0.2, detail: 0, flat: true }), -5, top + 2.6, -9));
    g.add(at(blob(2.8, 0xe8383a, { seed: 4, bump: 0.2, detail: 0, flat: true }), 4, top + 2.4, -7));
  }
  g.add(lid);
  return g;
}

// ───────────────────────── science / workshop ─────────────────────────

/** Tier-1 station: workbench with a vise, a hammer on the back board, a blueprint and a lantern. */
function workbench() {
  const g = new THREE.Group();
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(at(box(6, 22, 6, C.woodDark), x * 24, 11, z * 9));
  g.add(at(box(48, 3.6, 3, C.woodDark), 0, 7, 9.5));
  g.add(at(box(48, 3.6, 3, C.woodDark), 0, 7, -9.5));
  g.add(at(box(3, 3.6, 18, C.woodDark), -24, 7, 0));
  g.add(at(box(3, 3.6, 18, C.woodDark), 24, 7, 0));
  [[-8.7, C.wood], [0, C.woodLight], [8.7, C.wood]].forEach(([z, c]) => g.add(at(box(58, 4, 8.4, c), 0, 24, z)));
  // back board with the hammer hanging on it
  g.add(at(box(58, 15, 2.6, C.woodDark), 0, 33.5, -11.6));
  g.add(at(box(3, 14, 3, C.woodPale), -6, 31.5, -9.2));
  g.add(at(box(11.5, 5.6, 5.6, C.ironLight), -6, 38.2, -8.9));
  for (const x of [6, 15]) g.add(at(cyl(1.3, 1.3, 3, C.woodPale, { seg: 6 }), x, 36, -9.6, HALF_PI, 0, 0));
  // vise on the near-left corner
  g.add(at(box(10, 2.6, 10, C.ironDark), -19, 27.3, 3));
  g.add(at(box(3.6, 8, 11, C.iron), -22.4, 32.4, 3));
  g.add(at(box(3.6, 8, 11, C.iron), -17, 32.4, 3));
  g.add(at(cyl(1.5, 1.5, 9, C.ironLight, { seg: 6 }), -12, 31, 3, 0, 0, HALF_PI));
  g.add(at(cyl(1.3, 1.3, 10, C.ironLight, { seg: 6 }), -8.6, 31, 3, HALF_PI, 0, 0));
  // blueprint: a sheet with the roll on its far edge
  const sheet = new THREE.Group();
  sheet.add(at(box(19, 0.8, 12, C.blueprint), 0, 0, 0));
  sheet.add(at(box(11, 0.5, 1.3, C.paper), -2, 0.5, 2.2));
  sheet.add(at(box(7, 0.5, 1.3, C.paper), -4, 0.5, -0.6));
  sheet.add(at(box(4.4, 0.5, 4.4, C.paper), 5.4, 0.5, 0.6));
  sheet.add(at(log(2.9, 19, C.blueprint, { cap: C.paper, heart: C.blueprint }), 0, 2.4, -6.6, 0, 0, HALF_PI));
  sheet.position.set(5, 26.5, 3.4);
  sheet.rotation.y = 0.14;
  g.add(sheet);
  // lantern on a post at the far-right corner
  g.add(at(box(3, 21, 3, C.woodDark), 25, 36.5, -9.5));
  g.add(at(box(3, 2.6, 12, C.woodDark), 25, 45.5, -5));
  g.add(at(cone(4, 3.2, C.ironDark, { seg: 8 }), 25, 42.6, -0.5));
  g.add(at(cyl(3.3, 3.3, 6, C.glass, { seg: 8, emissive: C.glass, emissiveIntensity: 0.75, rough: 0.4 }), 25, 38.2, -0.5));
  g.add(at(cyl(3.8, 3.8, 1.5, C.ironDark, { seg: 8 }), 25, 34.8, -0.5));
  return g;
}

/** Tier-2 station: stone forge with a chimney and a glowing mouth, anvil on a stump beside it. */
function forge() {
  const g = new THREE.Group();
  const bx = -11; // centre of the stone body
  g.add(at(box(43, 3, 33, C.stoneDark), bx, 1.5, 0));
  g.add(at(box(40, 20, 30, C.stone), bx, 13, 0));
  g.add(at(box(40.6, 1, 30.6, C.stoneDark), bx, 12.5, 0)); // course line
  for (const x of [-25, -15, -5, 4]) g.add(at(box(1, 9, 30.5, C.stoneDark), x, 17.5, 0));
  for (const z of [-9, 0, 9]) g.add(at(box(40.5, 9, 1, C.stoneDark), bx, 7.5, z));
  g.add(at(box(43, 3, 33, C.stoneLight), bx, 24.5, 0));
  // hood and chimney
  g.add(at(box(27, 10, 23, C.stoneDark), bx - 2, 31, -2));
  g.add(at(box(29, 2.4, 25, C.stoneLight), bx - 2, 36.8, -2));
  g.add(at(box(15, 28, 15, C.stone), bx - 2, 51, -3));
  g.add(at(box(15.5, 1, 15.5, C.stoneDark), bx - 2, 50, -3));
  g.add(at(box(18, 3.6, 18, C.stoneLight), bx - 2, 66.6, -3));
  g.add(at(box(9.5, 0.8, 9.5, C.ash), bx - 2, 68.5, -3));
  // glowing mouth on the +Z face
  const arch = (s) => [[-9.5 * s, 0], [9.5 * s, 0], [9.5 * s, 9 * s], [6.2 * s, 13.6 * s], [0, 15.4 * s], [-6.2 * s, 13.6 * s], [-9.5 * s, 9 * s]];
  g.add(at(prism(arch(1.1), 1.6, 0x2c2826), bx - 1, 4, 15.2));
  g.add(at(prism(arch(0.86), 1.6, 0xff7a1a, { emissive: 0xff7a1a, emissiveIntensity: 0.45 }), bx - 1, 4, 15.7));
  g.add(at(prism(arch(0.5), 1.6, C.fireYellow, { emissive: C.fireYellow, emissiveIntensity: 0.7 }), bx - 1, 4, 16.2));
  g.add(at(box(27, 2.6, 6, C.stoneDark), bx - 1, 3.2, 17));
  // anvil on a stump
  const ax = 23, az = 6;
  g.add(at(cyl(7.4, 8.2, 10, C.bark, { seg: 10 }), ax, 5, az));
  g.add(at(cyl(6.9, 6.9, 0.7, C.woodPale, { seg: 10 }), ax, 10.2, az));
  g.add(at(box(11, 3, 7.5, C.ironDark), ax, 12, az));
  g.add(at(box(5.5, 4, 5, C.ironDark), ax, 15.2, az));
  g.add(at(box(15, 4.4, 7, C.iron), ax + 1.5, 19.2, az));
  const horn = cone(3, 10, C.iron, { seg: 8 });
  g.add(at(horn, ax - 10.5, 19.4, az, 0, 0, HALF_PI));
  return g;
}

// ───────────────────────── wall ─────────────────────────

/** One tile of palisade: a 40×40 block of upright pointed logs bound with rope. */
function palisade() {
  const g = new THREE.Group();
  const rand = rng(5);
  const tones = [C.bark, C.barkDark, 0x9a6a40];
  for (let ix = 0; ix < 4; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      const x = -15 + ix * 10, z = -15 + iz * 10;
      const h = 26 + rand() * 2.5;
      const c = tones[(ix + iz * 2 + (rand() > 0.55 ? 1 : 0)) % 3];
      g.add(at(cyl(5.05, 5.05, h, c, { seg: 8 }), x, h / 2, z));
      g.add(at(cone(5.05, 7.5, C.woodLight, { seg: 8 }), x, h + 3.75, z));
    }
  }
  for (const s of [-1, 1]) {
    g.add(at(box(41, 3.4, 1.2, C.rope), 0, 15, s * 20));
    g.add(at(box(1.2, 3.4, 41, C.rope), s * 20, 15, 0));
  }
  return g;
}

// ───────────────────────── building pieces ─────────────────────────

/** One pointed stake standing on the ground. */
function stake(r, h, color, tip = C.woodPale) {
  const g = new THREE.Group();
  g.add(at(cyl(r, r, h, color, { seg: 7 }), 0, h / 2, 0));
  g.add(at(cone(r, r * 1.6, tip, { seg: 7 }), 0, h + r * 0.8, 0));
  return g;
}

/** Two rails from the tile centre to the middle of one edge: a fence is drawn from these, one for each side it joins. */
function fenceHalf(dx, dz) {
  const g = new THREE.Group();
  g.add(beam([0, 5.5, 0], [dx * 20, 5.5, dz * 20], 1.8, C.woodDark));
  g.add(beam([0, 12, 0], [dx * 20, 12, dz * 20], 1.8, C.woodLight));
  return g;
}

/** A whole straight section along X: the fence on its own, and its icon. */
function fenceStraight() {
  const g = new THREE.Group();
  for (const x of [-18, 0, 18]) g.add(at(stake(2.9, 15, C.wood), x, 0, 0));
  g.add(beam([-20, 5.5, 0], [20, 5.5, 0], 1.8, C.woodDark));
  g.add(beam([-20, 12, 0], [20, 12, 0], 1.8, C.woodLight));
  return g;
}

/**
 * A palisade block with a gateway through it. The opening is on the +Z face (the one the camera sees on the right);
 * the caller turns the whole block a quarter for a wall that runs the other way. `open` swings the leaf out.
 */
function gate(open) {
  const g = new THREE.Group();
  const rand = rng(9);
  const tones = [C.bark, C.barkDark, 0x9a6a40];
  for (let ix = 0; ix < 4; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      if (iz === 3 && (ix === 1 || ix === 2)) continue; // the doorway
      const x = -15 + ix * 10, z = -15 + iz * 10;
      const h = 26 + rand() * 2.5;
      const c = tones[(ix + iz * 2 + (rand() > 0.55 ? 1 : 0)) % 3];
      g.add(at(cyl(5.05, 5.05, h, c, { seg: 8 }), x, h / 2, z));
      g.add(at(cone(5.05, 7.5, C.woodLight, { seg: 8 }), x, h + 3.75, z));
    }
  }
  // The rope that binds the block, left off the doorway.
  g.add(at(box(41, 3.4, 1.2, C.rope), 0, 15, -20));
  for (const s of [-1, 1]) {
    g.add(at(box(1.2, 3.4, 41, C.rope), s * 20, 15, 0));
    g.add(at(box(10.5, 3.4, 1.2, C.rope), s * 15.2, 15, 20));
  }
  // The doorway: a dark passage under a lintel.
  g.add(at(box(19, 24, 3, C.char), 0, 12, 12.5));
  g.add(at(box(23, 5.5, 12, C.woodDark), 0, 26, 14.5));
  // The leaf: planks on two battens, hinged on the left jamb.
  const leaf = new THREE.Group();
  leaf.add(at(box(18.6, 22, 2, C.woodLight), 9.3, 11, 0));
  for (const y of [5.5, 16.5]) leaf.add(at(box(18.6, 2.6, 1.2, C.woodDark), 9.3, y, 1.4));
  leaf.add(at(box(2.6, 2.6, 1.4, C.ironLight), 15, 11, 1.6));
  g.add(at(leaf, -9.3, 0, 19.4, 0, open ? -1.9 : 0, 0));
  return g;
}

/** A tile of planks. */
function woodFloor() {
  const g = new THREE.Group();
  g.add(at(box(40, 1.2, 40, C.woodDeep), 0, 0.6, 0));
  const tones = [C.wood, C.woodLight, C.wood, C.woodDark, C.woodLight];
  for (let i = 0; i < 5; i++) g.add(at(box(40, 1, 7, tones[i]), 0, 1.7, -16 + i * 8));
  return g;
}

/** A section of bridge: planks on four piles, level with the shore. */
function bridge() {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(at(cyl(2.7, 3, 9, C.barkDark, { seg: 7 }), sx * 17, 1.5, sz * 17));
      g.add(at(cyl(3.3, 3.3, 2, C.rope, { seg: 7 }), sx * 17, 4.6, sz * 17));
    }
  }
  g.add(at(box(39, 1.2, 39, C.woodDeep), 0, 0.6, 0));
  const tones = [C.wood, C.woodLight, C.wood, C.woodDark, C.woodLight, C.wood];
  for (let i = 0; i < 6; i++) g.add(at(box(5.8, 1.5, 40, tones[i]), -16.7 + i * 6.68, 1.9, 0));
  return g;
}

/** A tile of cobbles. */
function stonePath() {
  const g = new THREE.Group();
  g.add(at(box(39, 1, 39, C.slateDark), 0, 0.5, 0));
  const rand = rng(21);
  const tones = [C.stone, C.stoneLight, C.stone, C.stoneDark];
  for (let ix = 0; ix < 4; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      const r = 5.3 + rand() * 0.9;
      const c = tones[(ix * 3 + iz * 5 + (rand() > 0.5 ? 1 : 0)) % 4];
      const stone = blob(r, c, { seed: ix * 4 + iz + 3, bump: 0.12, detail: 1, sy: 0.3, flat: true });
      g.add(at(stone, -14.4 + ix * 9.6 + (rand() - 0.5) * 1.6, 1.3, -14.4 + iz * 9.6 + (rand() - 0.5) * 1.6));
    }
  }
  return g;
}

// ───────────────────────── towers ─────────────────────────

/** Crossbow built along +X (the caller turns it): stock, swept bow arms, string and a bolt. */
function crossbow(len = 26, span = 13) {
  const g = new THREE.Group();
  const fx = len / 2 - 1;
  g.add(at(box(len, 4, 4.6, C.wood), 0, 0, 0));
  for (const s of [-1, 1]) {
    g.add(beam([fx, 0.6, 0], [fx - 5, 0.6, s * span], 2.1, C.woodPale));
    g.add(beam([fx - 5, 0.6, s * span], [fx - 2.5, 0.6, s * (span + 1.5)], 1.7, C.woodPale));
    g.add(beam([fx - 2.5, 0.6, s * (span + 1.5)], [-len / 2 + 5, 0.6, 0], 1.1, C.rope));
  }
  g.add(at(cyl(1.2, 1.2, len + 2, C.woodPale, { seg: 6 }), 1, 2.9, 0, 0, 0, HALF_PI));
  g.add(at(cone(2.5, 6, C.stoneLight, { seg: 6 }), len / 2 + 4, 2.9, 0, 0, 0, -HALF_PI));
  g.add(at(box(2.6, 6, 2.6, C.woodDark), -len / 2 + 5, -4.5, 0));
  return g;
}

/** The colour that marks what a tower does: the pennant, and a glow on the things that burn or freeze. */
const TOWER_TINT = { arrow: 0xd83a2e, poison: C.venom, fire: C.fireOrange, ice: 0x8fdcff };
const TOWER_ROOF = { arrow: 0xa8402e, poison: C.cloth, fire: 0x8a3a24, ice: 0x3f6fb4 };

/**
 * Watchtower: four braced legs, a railed platform, a mast with a pennant. `kind` says what stands on the platform:
 * a crossbow (arrow), a crossbow and venom jars (poison), a brazier of burning pitch (fire) or a shard of ice in an
 * iron claw (ice). `level` 2 adds a roof on taller posts, iron bands on the legs and a gilt finial.
 */
function tower({ kind = 'arrow', level = 1 } = {}) {
  const g = new THREE.Group();
  const B = 19, T = 13, PH = 62;
  const w = (y) => B + (T - B) * (y / PH);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of corners) g.add(beam([sx * B, 0, sz * B], [sx * T, PH, sz * T], 2.9, C.woodDark));
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
    for (const y of [30, 50]) g.add(beam([ax * w(y), y, az * w(y)], [bx * w(y), y, bz * w(y)], 1.9, C.wood));
    g.add(beam([ax * w(5), 5, az * w(5)], [bx * w(28), 28, bz * w(28)], 1.6, C.wood));
    g.add(beam([bx * w(5), 5, bz * w(5)], [ax * w(28), 28, az * w(28)], 1.6, C.wood));
  }
  // ladder on the +Z side
  const lt = (t) => [21.5 - t * 3.9, t * (PH + 9)];
  for (const s of [-1, 1]) g.add(beam([s * 4.6, 0, 21.5], [s * 4.6, PH + 9, 17.6], 1.4, C.woodLight));
  for (let i = 1; i <= 8; i++) {
    const [z, y] = lt(i / 9.2);
    g.add(beam([-4.6, y, z], [4.6, y, z], 1.2, C.woodLight));
  }
  // platform and railing
  g.add(at(box(34, 4, 34, C.wood), 0, PH + 2, 0));
  g.add(at(box(30, 3, 3, C.woodDark), 0, PH - 1, 12));
  g.add(at(box(30, 3, 3, C.woodDark), 0, PH - 1, -12));
  const ry = PH + 4;
  for (const [sx, sz] of corners) g.add(at(box(3.6, 17, 3.6, C.woodDark), sx * 15.2, ry + 8.5, sz * 15.2));
  for (const s of [-1, 1]) {
    g.add(at(box(34, 3.2, 2.8, C.wood), 0, ry + 14, s * 15.2));
    g.add(at(box(2.8, 3.2, 34, C.wood), s * 15.2, ry + 14, 0));
  }
  g.add(at(box(30, 9, 1.8, C.woodLight), 0, ry + 6, -15.2));
  g.add(at(box(1.8, 9, 30, C.woodLight), 15.2, ry + 6, 0));
  if (kind === 'fire') {
    // an iron brazier of burning pitch
    g.add(at(cyl(9.5, 6.5, 9, C.ironDark, { seg: 8 }), 0, ry + 10.5, 0));
    g.add(at(cyl(10.2, 10.2, 1.8, C.iron, { seg: 8 }), 0, ry + 15.4, 0));
    g.add(at(flames(0, 0.62), 0, ry + 15.2, 0));
  } else if (kind === 'ice') {
    // a shard of blue ice held in an iron claw
    g.add(at(cyl(5, 7.4, 8, C.ironDark, { seg: 6 }), 0, ry + 10, 0));
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.4;
      g.add(at(box(2.2, 13, 2.2, C.iron), Math.cos(a) * 6.4, ry + 17.5, Math.sin(a) * 6.4, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4));
    }
    const ice = (r, emissive) => ball(r, 0xa8ecff, { sy: 1.9, seg: 6, flat: true, rough: 0.2, emissive: 0x5cc8ff, emissiveIntensity: emissive });
    g.add(at(ice(7.5, 0.75), 0, ry + 26, 0));
    for (const [x, z, k, rz] of [[9.5, 3, 0.5, -0.5], [-8.5, -4, 0.42, 0.55], [2, -9.5, 0.36, -0.2]]) g.add(at(ice(7.5 * k, 0.6), x, ry + 11, z, 0.25, 0, rz));
  } else {
    // crossbow on a swivel, pointing down-left
    g.add(at(cyl(4.6, 5.6, 13, C.woodDark, { seg: 8 }), 0, ry + 6.5, 0));
    g.add(at(crossbow(30, 15), 0, ry + 16.5, 0, 0, Math.PI, 0));
  }
  // mast and pennant: on the far corner, or on the peak of the roof at the second level
  const mast = level > 1 ? [0, ry + 62, 0, 12] : [15.2, ry + 28, -15.2, 22];
  g.add(at(box(2.4, mast[3], 2.4, C.woodDark), mast[0], mast[1], mast[2]));
  const tint = TOWER_TINT[kind];
  const flag = prism([[0, 0], [13, 3.6], [0, 7.4]], 1.2, tint, { emissive: kind === 'arrow' ? 0x000000 : tint, emissiveIntensity: kind === 'arrow' ? 0 : 0.35 });
  g.add(at(flag, mast[0], mast[1] + mast[3] / 2 - 7.6, mast[2], 0, -Math.PI / 4, 0));
  if (level > 1) {
    for (const [sx, sz] of corners) g.add(at(box(3.6, 22, 3.6, C.woodDark), sx * 15.2, ry + 28, sz * 15.2));
    g.add(at(cone(29, 17, TOWER_ROOF[kind], { seg: 4, flat: true }), 0, ry + 47.5, 0, 0, Math.PI / 4, 0));
    for (const [sx, sz] of corners) g.add(at(box(7.5, 4, 7.5, C.iron), sx * w(42), 42, sz * w(42)));
    g.add(at(ball(3, C.gold, { seg: 8, emissive: C.gold, emissiveIntensity: 0.3 }), 0, ry + 57, 0));
  }
  if (kind === 'poison') {
    // skull banner on the lit −X side
    const banner = prism([[-9, 0], [9, 0], [9, -19], [0, -25], [-9, -19]], 1.4, C.cloth);
    g.add(at(banner, -18.2, PH + 1, 0, 0, HALF_PI, 0)); // turned so that it hangs flat against the −X side
    g.add(at(box(2.4, 2.4, 21, C.woodDark), -18.2, PH + 1.6, 0));
    g.add(at(ball(4.9, C.bone, { sx: 0.45, seg: 10 }), -19.1, PH - 8, 0));
    g.add(at(box(1.4, 2.8, 3.6, C.bone), -19.2, PH - 12.4, 0));
    g.add(at(ball(1.5, 0x1c1410, { seg: 6 }), -20.7, PH - 7.4, 2.1), at(ball(1.5, 0x1c1410, { seg: 6 }), -20.7, PH - 7.4, -2.1));
    // venom jars on the two near posts, and a venom sac on the crossbow
    for (const sz of [-1, 1]) {
      g.add(at(cyl(3.7, 3.7, 7.5, C.venom, { seg: 8, emissive: C.venom, emissiveIntensity: 0.45, rough: 0.3 }), -15.2, ry + 21.2, sz * 15.2));
      g.add(at(cyl(2.4, 2.4, 2.2, C.rope, { seg: 7 }), -15.2, ry + 26, sz * 15.2));
      g.add(at(cyl(4.1, 4.1, 1.5, C.ironDark, { seg: 8 }), -15.2, ry + 17.8, sz * 15.2));
    }
    g.add(at(ball(3.8, C.venom, { seg: 8, emissive: C.venom, emissiveIntensity: 0.45, rough: 0.3 }), 5, ry + 20.6, 0));
  }
  return g;
}

// ───────────────────────── siege ─────────────────────────

/** Repeating crossbow on a tripod, pointing down-left (−X). Level 2: an iron shield with a gilt boss, iron shoes. */
function ballista(level = 1) {
  const g = new THREE.Group();
  const pivot = [0, 30, 0];
  for (const foot of [[-19, 0, 0], [12, 0, 17], [12, 0, -17]]) g.add(beam(pivot, foot, 2.4, C.woodDark));
  g.add(at(cyl(4.2, 5.2, 6, C.woodDark, { seg: 8 }), 0, 30.5, 0));
  // stock with a rail
  g.add(at(box(46, 5, 6, C.wood), 0, 35.5, 0));
  g.add(at(box(46, 1.8, 3, C.ironDark), 0, 38.6, 0));
  // bow arms swept back from the front (−X) end
  for (const s of [-1, 1]) {
    g.add(beam([-19, 35.5, 0], [-13, 35.5, s * 17], 2.3, C.woodLight));
    g.add(beam([-13, 35.5, s * 17], [-9.5, 35.5, s * 19.5], 1.8, C.woodLight));
    g.add(beam([-9.5, 35.5, s * 19.5], [3, 37, 0], 1.2, C.rope));
  }
  // magazine on top with the next bolt showing
  g.add(at(box(13, 10, 7.5, C.woodDark), 2, 44.2, 0));
  g.add(at(box(14.5, 2.2, 8.6, C.woodLight), 2, 50, 0));
  g.add(at(cone(2.6, 7, C.stoneLight, { seg: 6 }), -8, 43.6, 0, 0, 0, HALF_PI));
  g.add(at(box(5, 3, 5, C.woodLight), 2, 40, 0));
  // winch and crank at the back
  g.add(at(cyl(3.6, 3.6, 13, C.woodDark, { seg: 8 }), 21, 33, 0, HALF_PI, 0, 0));
  g.add(at(box(2.2, 11, 2.2, C.woodLight), 21, 33, 8));
  g.add(at(box(2.2, 2.2, 6, C.woodLight), 21, 38, 10));
  if (level > 1) {
    g.add(at(box(3, 18, 26, C.iron), -25, 36, 0));
    g.add(at(ball(4.2, C.gold, { seg: 8, sx: 0.5, emissive: C.gold, emissiveIntensity: 0.3 }), -26.8, 36, 0));
    for (const foot of [[-19, 0, 0], [12, 0, 17], [12, 0, -17]]) g.add(at(cyl(4.4, 5, 4, C.iron, { seg: 8 }), foot[0], 2, foot[2]));
    g.add(at(box(46, 1.6, 7.6, C.iron), 0, 33.2, 0));
    g.add(at(cone(3.4, 9, C.gold, { seg: 6, emissive: C.gold, emissiveIntensity: 0.3 }), -8, 43.6, 0, 0, 0, HALF_PI));
  }
  return g;
}

/** Mangonel: wheeled frame, braced uprights, a throwing arm with a stone in its bucket. Level 2: iron plating, a gilt band. */
function catapult(level = 1) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) g.add(at(box(60, 5, 5, C.woodDark), 0, 5.5, s * 11));
  for (const x of [-26, 0, 26]) g.add(at(box(5, 4, 27, C.wood), x, 5, 0));
  for (const [x, z] of [[-19, 15.5], [19, 15.5], [-19, -15.5], [19, -15.5]]) {
    g.add(at(cyl(5.6, 5.6, 3, C.woodDeep, { seg: 10 }), x, 5.6, z, HALF_PI, 0, 0));
    g.add(at(cyl(2.1, 2.1, 3.8, C.woodLight, { seg: 8 }), x, 5.6, z, HALF_PI, 0, 0));
  }
  for (const s of [-1, 1]) {
    g.add(at(box(5, 47, 5, C.woodDark), 8, 31.5, s * 11));
    g.add(bar([24, 8, s * 11], [9.5, 38, s * 11], 3.6, C.wood));
    g.add(bar([-9, 8, s * 11], [6.5, 36, s * 11], 3.6, C.wood));
  }
  g.add(at(box(6.5, 5.5, 29, C.woodDark), 8, 55.5, 0));
  // axle with rope skeins
  g.add(at(cyl(2.4, 2.4, 30, C.woodLight, { seg: 8 }), 6, 16, 0, HALF_PI, 0, 0));
  for (const s of [-1, 1]) g.add(at(cyl(4.4, 4.4, 6.5, C.rope, { seg: 8 }), 6, 16, s * 6.5, HALF_PI, 0, 0));
  // arm, counterweight, bucket and stone
  const A = [6, 16, 0], B = [-23, 49, 0];
  g.add(bar(A, B, 4.8, C.woodLight));
  g.add(at(box(11, 11, 13, C.ironDark), 14, 9.5, 0));
  g.add(at(box(12, 2.4, 14, C.iron), 14, 15.6, 0));
  g.add(at(cyl(7.6, 5.6, 7, C.woodDeep, { seg: 10 }), B[0] - 1, B[1] + 1.5, 0));
  g.add(at(cyl(8.1, 8.1, 1.6, C.ironDark, { seg: 10 }), B[0] - 1, B[1] + 4.4, 0));
  g.add(at(ball(6.2, C.stoneLight, { seg: 10 }), B[0] - 1.5, B[1] + 6, 0));
  // winch at the back
  g.add(at(cyl(3.8, 3.8, 24, C.wood, { seg: 8 }), -24, 10, 0, HALF_PI, 0, 0));
  for (const s of [-1, 1]) g.add(at(box(2.4, 12, 2.4, C.woodLight), -24, 10, s * 13.5));
  if (level > 1) {
    for (const s of [-1, 1]) g.add(at(box(6.6, 30, 6.6, C.iron), 8, 30, s * 11));
    g.add(at(box(13, 3.2, 15, C.gold, { emissive: C.gold, emissiveIntensity: 0.25 }), 14, 12, 0));
    g.add(at(cone(3.4, 10, C.ironLight, { seg: 6 }), 8, 63, 0));
    for (const x of [-26, 0, 26]) g.add(at(box(6.4, 5.6, 28, C.iron), x, 5, 0));
  }
  return g;
}

/** Low spike trap: a plank frame with a grid of iron-tipped stakes. */
function spikeTrap() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    g.add(at(box(36, 4.2, 4.2, C.woodDark), 0, 2.1, s * 15.9));
    g.add(at(box(4.2, 4.2, 27.6, C.woodDark), s * 15.9, 2.1, 0));
  }
  g.add(at(box(29, 2, 29, C.woodDeep), 0, 1.2, 0));
  for (let ix = 0; ix < 4; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      const x = -10.2 + ix * 6.8, z = -10.2 + iz * 6.8;
      g.add(at(cyl(2.5, 2.5, 3.4, C.wood, { seg: 6 }), x, 3.6, z));
      g.add(at(cone(2.7, 7.6, C.ironLight, { seg: 6 }), x, 9, z));
    }
  }
  return g;
}

/** A tilled plot that fills one tile: a bed of soil in furrows inside a low wooden frame. */
function farmPlot() {
  const g = new THREE.Group();
  g.add(at(box(36, 3, 36, 0x7a5234), 0, 1.5, 0));
  for (let i = 0; i < 4; i++) {
    g.add(at(box(32, 2.6, 4.8, 0x8f6238), 0, 3.4, -12 + i * 8)); // furrows
    for (let k = 0; k < 5; k++) g.add(at(blob(2.4, 0x9a6c42, { seed: i * 7 + k, bump: 0.25, detail: 0, sy: 0.6, flat: true }), -12.5 + k * 6.2 + (i % 2) * 2.2, 4.6, -12 + i * 8)); // clods
  }
  for (const [x, z, w, d] of [[0, -18.2, 38.6, 2.6], [0, 18.2, 38.6, 2.6], [-18.2, 0, 2.6, 38.6], [18.2, 0, 2.6, 38.6]]) {
    g.add(at(box(w, 4.8, d, C.woodDark), x, 2.4, z)); // frame
  }
  for (const [x, z] of [[-18.2, -18.2], [18.2, -18.2], [-18.2, 18.2], [18.2, 18.2]]) g.add(at(box(4.4, 6.4, 4.4, C.wood), x, 3.2, z)); // corner posts
  return g;
}

// ───────────────────────── shelter ─────────────────────────

/**
 * A-frame shelter, open toward the +Z face (the one the camera sees beside the lit −X side): crossed poles carry a ridge,
 * each slope is thatch in three overlapping courses, a bedroll lies under it with its pillow at the opening.
 */
function shelter() {
  const g = new THREE.Group();
  const HX = 19, TOP = 30, HZ = 17;
  for (const z of [-HZ + 1.5, HZ - 1.5]) {
    g.add(beam([-HX, 0, z], [3.5, TOP + 4, z], 2, C.bark)); // crossed end poles
    g.add(beam([HX, 0, z], [-3.5, TOP + 4, z], 2, C.barkDark));
  }
  g.add(logBetween([0, TOP, -HZ - 3], [0, TOP, HZ + 4], 2.3, C.woodLight)); // ridge pole
  const slope = Math.atan2(TOP, HX - 1);
  const L = Math.hypot(TOP, HX - 1);
  const tones = [C.grassDark, C.grass, C.dry];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const t = (i + 0.5) / 3; // 0 = the course on the ground, 1 = the one at the ridge
      const x = s * (HX - (HX - 1) * t), y = 1 + TOP * t + i * 0.9;
      g.add(at(box(L / 3 + 3, 2.6, 2 * HZ - 3, tones[i]), x, y, 0, 0, 0, -s * slope));
    }
    for (let k = 0; k < 7; k++) {
      // loose leaves lying on the thatch
      const t = 0.12 + ((k * 37) % 10) / 13, z = -HZ + 4 + ((k * 53) % 26);
      const x = s * (HX - (HX - 1) * t);
      g.add(at(blob(3.4, k % 2 ? C.leafLight : C.leaf, { seed: k + 3, bump: 0.25, detail: 0, sy: 0.45, flat: true }), x, 1 + TOP * t + 3, z, 0, k, -s * slope));
    }
  }
  g.add(at(prism([[-HX + 2, 0], [HX - 2, 0], [0, TOP - 3]], 2, C.grassDark), 0, 0, -HZ + 1.5)); // closed back
  g.add(at(box(28, 1.2, 34, C.dryDark), 0, 0.6, 2)); // ground mat
  g.add(at(box(12, 2.8, 27, 0xb5523a), 1, 2.6, 6.5)); // bedroll
  g.add(at(cyl(2.7, 2.7, 11, C.paper, { seg: 8 }), 1, 4.6, 18.6, 0, 0, HALF_PI)); // pillow
  return g;
}

// ───────────────────────── rift ─────────────────────────

/** A rift: five leaning stones around a glowing pool the dead climb out of. */
function rift() {
  const g = new THREE.Group();
  g.add(at(cyl(19, 20, 1.2, 0x2a2230, { seg: 14 }), 0, 0.6, 0)); // scorched ground
  g.add(at(cyl(14, 14, 1.8, 0x7a3cff, { seg: 14, emissive: 0x7a3cff, emissiveIntensity: 0.85, rough: 0.3 }), 0, 1.0, 0)); // the pool
  g.add(at(cyl(8, 8, 2.2, 0xc8ff6a, { seg: 12, emissive: 0xc8ff6a, emissiveIntensity: 1, rough: 0.3 }), 0, 1.2, 0)); // its bright heart
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.5;
    const h = 15 + (i % 2) * 6;
    const holder = new THREE.Group();
    holder.position.set(Math.cos(a) * 17.5, 0, Math.sin(a) * 17.5);
    holder.rotation.y = -a; // the holder's +X points away from the centre
    holder.add(at(box(6.5, h, 5.5, i % 2 ? C.slate : C.slateDark), 0, h / 2, 0, 0, 0, 0.2)); // leaning in
    holder.add(at(cone(3.6, 6, i % 2 ? C.slateLight : C.slate, { seg: 4 }), -h * 0.1 - 0.6, h + 2.6, 0, 0, Math.PI / 4, 0.2)); // a jagged tip
    g.add(holder);
  }
  return g;
}

// ───────────────────────── exports ─────────────────────────

const def = (name, build, meta) => (meta ? { name, build, meta } : { name, build });
const FIRE_META = { loop: true, frames: 4 };
const PAGE1 = { page: 1 };

export const struct = [
  ...[0, 1, 2, 3].map((f) => def(`struct/campfire#${f}`, () => campfire(f), FIRE_META)),
  def('struct/campfire_out', () => campfire(-1)),
  ...[0, 1, 2, 3].map((f) => def(`struct/firepit#${f}`, () => firepit(f), FIRE_META)),
  def('struct/firepit_out', () => firepit(-1)),
  def('struct/chest', () => chest(false)),
  def('struct/chest_open', () => chest(true)),
  def('struct/science', workbench),
  def('struct/workshop', forge),
  def('struct/wall', palisade),
  // Building pieces, on the second atlas page.
  def('struct/fence', fenceStraight, PAGE1),
  def('struct/fence_post', () => stake(2.9, 15, C.wood), PAGE1),
  ...[[1, 0, 'e'], [-1, 0, 'w'], [0, 1, 's'], [0, -1, 'n']].map(([dx, dz, side]) => def(`struct/fence_${side}`, () => fenceHalf(dx, dz), PAGE1)),
  def('struct/door_x', () => gate(false), PAGE1),
  def('struct/door_x_open', () => gate(true), PAGE1),
  def('struct/door_z', () => at(gate(false), 0, 0, 0, 0, -HALF_PI, 0), PAGE1),
  def('struct/door_z_open', () => at(gate(true), 0, 0, 0, 0, -HALF_PI, 0), PAGE1),
  def('struct/floor', woodFloor, PAGE1),
  def('struct/path', stonePath, PAGE1),
  def('struct/bridge', bridge, PAGE1),
  def('struct/raft', raft, PAGE1),
  def('struct/tower_arrow', () => tower({ kind: 'arrow' })),
  def('struct/tower_arrow2', () => tower({ kind: 'arrow', level: 2 })),
  def('struct/tower_poison', () => tower({ kind: 'poison' })),
  def('struct/tower_poison2', () => tower({ kind: 'poison', level: 2 })),
  def('struct/tower_fire', () => tower({ kind: 'fire' })),
  def('struct/tower_fire2', () => tower({ kind: 'fire', level: 2 })),
  def('struct/tower_ice', () => tower({ kind: 'ice' })),
  def('struct/tower_ice2', () => tower({ kind: 'ice', level: 2 })),
  def('struct/ballista', () => ballista(1)),
  def('struct/ballista2', () => ballista(2)),
  def('struct/catapult', () => catapult(1)),
  def('struct/catapult2', () => catapult(2)),
  def('struct/trap', spikeTrap),
  def('struct/farm_plot', farmPlot),
  def('struct/shelter', shelter),
  def('struct/rift', rift),
];
