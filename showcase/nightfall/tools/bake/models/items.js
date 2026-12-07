// Inventory icons: one per item id, compact and centred on the origin (the game centres the frame in a 44×44 slot).
import * as THREE from 'three';
import { C, TAU, at, ball, blade, blob, box, cone, cyl, group, prism, rng, sblob, log, stick, icon } from './env-kit.js';
import { axe, axeIron, bow, paddle, pick, pickIron, raft, rod, spear, torch } from './tools.js';

const DOUBLE = THREE.DoubleSide;
const HALF_PI = Math.PI / 2;

function twigs() {
  const g = new THREE.Group();
  g.add(stick([[-15, -4, 0], [0, 0, 1], [15, 4, 0]], 2.3, 1.6, C.dry));
  g.add(stick([[-14, 6, 1], [0, 1, 0], [14, -5, -1]], 2.3, 1.6, 0x9a6a3c));
  g.add(stick([[-10, -9, -1], [1, 0, 0], [9, 10, 1]], 2.2, 1.5, C.dry));
  g.add(stick([[5, 5, 1], [10, 9, 1], [14, 8, 1]], 1.6, 1.2, 0x9a6a3c));
  g.add(at(box(5, 11, 7, C.rope), 0.5, 0.4, 0.4, 0, 0, 0.2));
  return icon(g, { tilt: -0.3 });
}

function flint() {
  const g = new THREE.Group();
  const shard = (color, s) => blob(9.5 * s, color, { seed: 3, bump: 0.12, detail: 0, flat: true, sx: 0.52, sy: 1, sz: 0.5 });
  g.add(at(shard(C.slateLight, 1.1), -8, 2, 1, 0.2, 0.5, 0.6));
  g.add(at(shard(C.slate, 0.95), 8, -1, -1, -0.2, 0.2, -0.65));
  g.add(at(shard(C.slateLight, 1.25), 0, 4, 4, 0.35, 1.2, 0.12));
  return icon(g, { yaw: 0.25, scale: 1.2 });
}

function grass() {
  const g = new THREE.Group();
  const rand = rng(4);
  for (let i = 0; i < 8; i++) {
    const b = blade(22 + rand() * 5, 5.4, 1.3, [C.grass, C.grassLight, C.grassDark][i % 3], { droop: 0.1, side: DOUBLE });
    b.position.set((rand() - 0.5) * 6, -12, (rand() - 0.5) * 3);
    b.rotation.set(-(HALF_PI - 0.1 - rand() * 0.22), 0, (rand() - 0.5) * 0.5, 'ZYX');
    g.add(b);
  }
  g.add(at(box(10, 3.6, 6.4, C.rope), 0, -2, 0));
  return icon(g, { tilt: -0.35, scale: 1.5 });
}

function logItem() {
  const g = new THREE.Group();
  g.add(log(8, 27, C.bark));
  g.add(at(cyl(2.8, 2.4, 6, C.barkDark, { seg: 7 }), 0, 3, 8.5, HALF_PI, 0, 0));
  return icon(g, { tilt: -1.15, yaw: -0.5 });
}

function rock() {
  const g = new THREE.Group();
  g.add(at(blob(12, C.stone, { seed: 31, bump: 0.22, sy: 0.82, flat: true }), -2, 0, 0));
  g.add(at(blob(7, C.stoneDark, { seed: 33, bump: 0.22, sy: 0.8, flat: true }), 9, -4, 5, 0, 1, 0));
  return icon(g, { yaw: 0.3 });
}

function clay() {
  const g = new THREE.Group();
  g.add(at(sblob(10, C.clay, { seed: 3, bump: 0.14, sy: 0.78 }), -2, 0, 0));
  g.add(at(sblob(7, C.clayDark, { seed: 5, bump: 0.14, sy: 0.8 }), 8, -3.5, 4));
  g.add(at(sblob(5, C.clayWet, { seed: 7, bump: 0.12, sy: 0.7, rough: 0.2 }), -7, 5.5, 4));
  return icon(g, { yaw: 0.2, scale: 1.15 });
}

function oreItem() {
  const g = new THREE.Group();
  g.add(at(blob(12, C.slate, { seed: 41, bump: 0.24, sy: 0.82, flat: true }), -1, 0, 0));
  const cols = [C.ore, C.oreLight, C.oreDark];
  [[-7, 6, 8], [4, 8, 6], [8, -1, 7], [-2, -3, 10], [-9, -2, 6]].forEach(([x, y, z], i) =>
    g.add(at(blob(3.8, cols[i % 3], { seed: 50 + i, bump: 0.3, detail: 0, flat: true }), x, y, z)));
  return icon(g, { yaw: 0.3, scale: 1.15 });
}

function berries(cooked) {
  const g = new THREE.Group();
  if (cooked) {
    const col = 0x8a2444, dark = 0x64183a;
    g.add(at(cyl(1.3, 1.3, 36, C.woodLight, { seg: 6 }), 0, 0, 0, 0, 0, HALF_PI));
    for (let i = 0; i < 3; i++) g.add(at(ball(5.8, i === 1 ? dark : col, { seg: 10, rough: 0.35 }), -8.5 + i * 8.5, 0, 0));
    return icon(g, { tilt: -0.6 });
  }
  g.add(at(ball(6.2, C.berry, { seg: 10, rough: 0.4 }), -5.6, -2.5, 2));
  g.add(at(ball(5.6, C.berryDark, { seg: 10, rough: 0.4 }), 5.8, -3, 1));
  g.add(at(ball(5.8, C.berry, { seg: 10, rough: 0.4 }), 0.4, 4.6, 0));
  g.add(stick([[0, 8, 0], [1.5, 13, 0]], 1.4, 1.2, C.leafDark));
  g.add(at(blade(14, 8.5, 1.3, C.leafLight, { droop: 0.25, side: DOUBLE }), 1, 11, 0, -0.2, 1.2, 0, 'YXZ'));
  return icon(g, { yaw: 0.2, scale: 1.15 });
}

function meat(cooked, fresh = false) {
  const g = new THREE.Group();
  const body = cooked ? C.meatCooked : fresh ? 0xe2605a : C.meat;
  const glaze = cooked ? 0xd9963e : fresh ? 0xf8d8c8 : C.meatFat;
  g.add(at(cyl(2.4, 2.4, 16, C.bone, { seg: 7 }), -14, 0, 0, 0, 0, HALF_PI));
  g.add(at(ball(3.3, C.bone, { seg: 8 }), -22, 2.3, 0), at(ball(3.3, C.bone, { seg: 8 }), -22, -2.3, 0));
  g.add(at(sblob(11.5, body, { seed: 3, bump: 0.12, sx: 1.25, sy: 0.95, sz: 0.8 }), 3, 0, 0));
  g.add(at(sblob(7.5, glaze, { seed: 5, bump: 0.1, sx: 1.2, sy: 0.5, sz: 0.62 }), 5, 6.4, 3));
  return icon(g, { tilt: 0.5, yaw: 0.2 });
}

function rope() {
  const g = new THREE.Group();
  const tan = 0xb48e52;
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + ring * 0.22;
      g.add(at(ball(3, (i + ring) % 2 ? C.rope : tan, { seg: 7 }), Math.cos(a) * 9.4, (ring - 0.5) * 4.6, Math.sin(a) * 9.4));
    }
  }
  for (let i = 0; i < 4; i++) g.add(at(ball(3, i % 2 ? C.rope : tan, { seg: 7 }), 9.5 + i * 3.2, 3 - i * 1.3, 3 + i * 1.6));
  g.rotation.x = 0.6;
  return icon(g);
}

function planks() {
  const g = new THREE.Group();
  g.add(at(box(29, 3.8, 9.5, C.woodLight), 0, 0, 0));
  g.add(at(box(29, 3.8, 9.5, C.wood), 1.5, 3.8, 1));
  g.add(at(box(27, 3.8, 9.5, C.woodPale), -2, 7.6, -0.5, 0, 0.12, 0));
  return icon(g, { yaw: -0.5 });
}

/** One arrow in flight: built tip-up along +Y with the shaft's middle on the origin, so the game can turn the sprite
 *  to the heading of its path (a sprite points along its own up axis). */
function arrow() {
  const g = new THREE.Group();
  g.add(at(cyl(1.5, 1.5, 26, C.woodLight, { seg: 6 }), 0, 0, 0));
  g.add(at(cone(3.4, 8, C.stone, { seg: 6 }), 0, 17, 0));
  g.add(at(box(1.1, 9, 7.4, 0xd83a2e), 0, -9.5, 0));
  g.add(at(box(7.4, 9, 1.1, 0xd83a2e), 0, -9.5, 0));
  return g;
}

function arrows() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = new THREE.Group();
    a.add(at(cyl(1.2, 1.2, 30, C.woodLight, { seg: 6 }), 0, 0, 0));
    a.add(at(cone(2.9, 7, C.stone, { seg: 6 }), 0, 18.5, 0));
    const c = i === 1 ? C.paper : 0xd83a2e;
    a.add(at(box(0.9, 8, 6.4, c), 0, -11.5, 0));
    a.add(at(box(6.4, 8, 0.9, c), 0, -11.5, 0));
    a.position.set((i - 1) * 3.4, 0, (i - 1) * 1.4);
    a.rotation.z = (i - 1) * 0.13;
    g.add(a);
  }
  g.add(at(box(11, 3, 6.4, C.rope), 0, 2, 0));
  return icon(g, { tilt: -0.8 });
}

/** An ear of corn lying along X: husk leaves peeling back from the stalk end, rows of kernels. */
function corn(cooked) {
  const g = new THREE.Group();
  const body = cooked ? 0xd9963e : 0xf2c230;
  const bodyD = cooked ? 0xa8621f : 0xd99a1c;
  g.add(at(ball(5, body, { sx: 2.3, sy: 1, sz: 1, seg: 12 }), 2, 0, 0));
  for (let i = 0; i < 6; i++) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      g.add(at(ball(1.5, (i + k) % 2 ? body : bodyD, { seg: 6 }), -6.5 + i * 3.3, Math.cos(a) * 4.5, Math.sin(a) * 4.5));
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.5;
    g.add(at(blade(14, 7.5, 1.3, [C.leafLight, C.leaf, C.leafDark][i], { droop: 0.35, side: DOUBLE }), -10, Math.cos(a) * 3.6, Math.sin(a) * 3.6, a + Math.PI, HALF_PI, 0));
  }
  g.add(at(cyl(1.6, 1.6, 5, 0x7fae3e, { seg: 6 }), -11.5, 0, 0, 0, 0, HALF_PI));
  if (cooked) g.add(at(ball(4.2, 0x7a4218, { sx: 1.7, sy: 0.45, sz: 0.8 }), 1, 4.4, 1.2)); // char
  return icon(g, { tilt: 0.5, yaw: 0.2, scale: 1.1 });
}

/** A small sack of seed corn, open at the top. */
function cornSeeds() {
  const g = new THREE.Group();
  g.add(at(sblob(10, 0xc9a66b, { seed: 7, bump: 0.1, sy: 0.9 }), 0, -2, 0));
  g.add(at(cyl(5.5, 7, 4, 0xb08a52, { seg: 10 }), 0, 6, 0));
  g.add(at(box(12, 2.2, 2.2, C.rope), 0, 4.4, 0));
  for (let i = 0; i < 9; i++) {
    g.add(at(ball(2.1, i % 2 ? 0xf2c230 : 0xd99a1c, { sx: 1.2, sy: 0.8, seg: 6 }), (i % 3 - 1) * 4 + (i % 2) * 1.2, 9.4 + Math.floor(i / 3) * 1.5, (Math.floor(i / 3) - 1) * 2.6));
  }
  return icon(g, { yaw: 0.2, scale: 1.15 });
}

const HIDE = 0x9c6b43, HIDE_D = 0x8a5a36, HIDE_L = 0xc49a6c;

/** A stretched hide, standing up so its shape reads. */
function hide() {
  const g = new THREE.Group();
  g.add(at(sblob(12, HIDE, { seed: 9, bump: 0.08, sx: 1.15, sy: 1, sz: 0.2 }), 0, 0, 0));
  for (const [x, y] of [[-10, 8], [10, 8], [-10, -8], [10, -8]]) g.add(at(sblob(5, HIDE, { seed: 3, bump: 0.08, sz: 0.2 }), x, y, 0)); // leg flaps
  g.add(at(sblob(5.5, HIDE_D, { seed: 4, bump: 0.08, sz: 0.2 }), 0, 12, 0)); // neck
  g.add(at(sblob(4, HIDE_D, { seed: 5, bump: 0.08, sz: 0.2 }), 0, -12, 0)); // tail
  g.add(at(sblob(7, HIDE_L, { seed: 6, bump: 0.06, sz: 0.12 }), 0, 0, 1.6)); // paler middle
  return icon(g, { scale: 1.05 });
}

/** A hide vest: chest and back panels, a fur collar and a belt. */
function hideArmor() {
  const g = new THREE.Group();
  g.add(at(sblob(11, HIDE, { seed: 2, bump: 0.06, sx: 1.1, sy: 1.15, sz: 0.55 }), 0, 0, 0));
  g.add(at(ball(6.5, HIDE_L, { sy: 0.5, sz: 0.85 }), 0, 10.5, 0)); // fur collar
  for (const s of [1, -1]) g.add(at(box(4.2, 9, 5, HIDE_D), s * 6.5, 8, 0, 0, 0, -s * 0.35)); // shoulder straps
  g.add(at(box(23, 3, 12.5, 0x5a3a22), 0, -4, 0)); // belt
  g.add(at(box(4, 4.4, 13.2, C.gold), 0, -4, 0)); // buckle
  g.add(at(box(1.4, 15, 12.8, HIDE_D), 0, 1, 0)); // lacing
  return icon(g, { scale: 1.1 });
}

/**
 * A hide bag: a fat pouch with a darker flap, a rope tied round its neck and a pale front.
 */
function bag() {
  const g = new THREE.Group();
  g.add(at(sblob(12, HIDE, { seed: 7, bump: 0.07, sx: 1.1, sy: 0.95, sz: 0.8 }), 0, -3, 0)); // the pouch
  g.add(at(sblob(8.5, HIDE_D, { seed: 8, bump: 0.06, sx: 1.15, sy: 0.6, sz: 0.85 }), 0, 7.5, 0.5)); // the flap
  g.add(at(box(22, 2.6, 17.5, C.rope), 0, 3.4, 0)); // the rope round the neck
  g.add(at(ball(3.2, C.rope), 8.5, 3.4, 8.5)); // its knot
  g.add(at(sblob(6.5, HIDE_L, { seed: 10, bump: 0.05, sx: 1, sy: 0.8, sz: 0.3 }), -1, -4.5, 8.2)); // the paler front
  return icon(g, { scale: 1.05 });
}

// A fish, raw (blue-grey back, pale belly) or grilled (browned, with grill marks across the flank).
function fish(cooked = false) {
  const g = new THREE.Group();
  const back = cooked ? 0xa8642a : 0x5f8fb5;
  const belly = cooked ? 0xd9a05a : 0xdfe9f0;
  const fin = cooked ? 0x7a4218 : 0x3f6f95;
  g.add(at(ball(9, back, { sx: 1.55, sy: 0.82, sz: 0.5, seg: 14 }), 1, 0, 0));
  g.add(at(ball(7.5, belly, { sx: 1.4, sy: 0.55, sz: 0.52, seg: 12 }), 2, -3.2, 0));
  g.add(prism([[-12, 0], [-21, 8], [-18.5, 0], [-21, -8]], 1.6, fin)); // tail
  g.add(prism([[-3, 6.5], [5, 6.5], [1, 12.5]], 1.4, fin)); // dorsal fin
  g.add(prism([[0, -6.5], [5, -6.5], [3, -10.5]], 1.4, fin)); // pelvic fin
  if (cooked) for (const x of [-4, 1, 6]) g.add(at(box(1.3, 11, 9.6, 0x5a3014), x, 0.5, 0, 0, 0, 0.35));
  else g.add(at(ball(1.5, 0x1c1410, { seg: 8 }), 10.5, 1.6, 3.2), at(ball(1.5, 0x1c1410, { seg: 8 }), 10.5, 1.6, -3.2));
  return icon(g, { tilt: cooked ? 0.15 : -0.2, yaw: 0.15, scale: 1.15 });
}

// The float on the line: red over white with a dark antenna. It is drawn standing in the water, so it is not centred
// like an icon: its origin is the waterline.
function bobber() {
  const g = new THREE.Group();
  g.add(at(cyl(3.4, 3.4, 3.2, 0xd9482f, { seg: 10 }), 0, 2.2, 0));
  g.add(at(cyl(3.4, 1.8, 4, 0xf4ead2, { seg: 10 }), 0, -1.4, 0));
  g.add(at(cyl(0.6, 0.6, 6, 0x2a1c12, { seg: 5 }), 0, 6.6, 0));
  return g;
}

const def = (name, build, page) => ({ name, build, ...(page ? { page } : {}) });
const toolIcon = (build, scale = 1.25) => () => icon(build(), { scale, tilt: -0.75 });

export const items = [
  def('items/twigs', twigs),
  def('items/flint', flint),
  def('items/grass', grass),
  def('items/log', logItem),
  def('items/rock', rock),
  def('items/clay', clay),
  def('items/ore', oreItem),
  def('items/berries', () => berries(false)),
  def('items/berries_cooked', () => berries(true)),
  def('items/meat', () => meat(false)),
  def('items/meat_cooked', () => meat(true)),
  def('items/raw_meat', () => meat(false, true)),
  def('items/hide', hide),
  def('items/hide_armor', hideArmor),
  def('items/bag', bag),
  def('items/corn', () => corn(false)),
  def('items/corn_cooked', () => corn(true)),
  def('items/corn_seeds', cornSeeds),
  def('items/rope', rope),
  def('items/planks', planks),
  def('items/arrows', arrows),
  def('items/arrow', arrow),
  def('items/axe', toolIcon(axe)),
  def('items/pick', toolIcon(pick)),
  def('items/spear', toolIcon(spear, 0.95)),
  def('items/torch', toolIcon(torch)),
  def('items/axe_iron', toolIcon(axeIron)),
  def('items/pick_iron', toolIcon(pickIron)),
  def('items/bow', toolIcon(bow)),
  def('items/rod', toolIcon(rod, 0.55), 1),
  def('items/fish', () => fish(false), 1),
  def('items/fish_cooked', () => fish(true), 1),
  def('items/bobber', bobber, 1),
  def('items/raft', () => icon(raft(), { scale: 0.74, yaw: 0.3 }), 1),
  def('items/paddle', () => icon(paddle(), { scale: 0.9, tilt: -0.6 }), 1),
];
