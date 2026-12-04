// Style samples: the look every other model file follows (saturated, matte, chunky proportions).
import * as THREE from 'three';
import { TAU, at, ball, blade, blob, box, cone, cyl, group, limb, mat, rng, tube } from '../kit.js';

const WOOD = 0x9a6238, WOOD_DARK = 0x6e4426, LEAF = 0x4c9a34, LEAF_LIGHT = 0x74b944, LEAF_DARK = 0x2f6f2c;
const STONE = 0x9a9c9e, STONE_DARK = 0x6f7276, SKIN = 0xe9b98c, SHIRT = 0x3f9a4a, PANTS = 0x6b4a2e, RED = 0xc8372d;

/** Palm: curved ringed trunk, drooping fronds, coconuts. About 120 px tall. */
export function palm() {
  const g = new THREE.Group();
  g.add(tube([[0, 0, 0], [3, 30, 1], [8, 60, 0], [15, 88, -2]], 5.5, 3.2, 0xa9774a));
  for (let i = 0; i < 6; i++) g.add(at(cyl(5.6 - i * 0.35, 5.9 - i * 0.35, 2.2, 0x7d5533, { seg: 8 }), 3 + i * 2, 8 + i * 14, 1 - i * 0.5, 0, 0, -0.1));
  const top = new THREE.Group();
  top.position.set(15, 88, -2);
  const rand = rng(7);
  for (let i = 0; i < 9; i++) {
    const f = blade(46 + rand() * 12, 13, 1.6, i % 2 ? LEAF : LEAF_LIGHT, { droop: 0.55 + rand() * 0.25, side: THREE.DoubleSide });
    f.rotation.set(-0.25 - rand() * 0.3, (i / 9) * TAU + rand() * 0.3, 0, 'YXZ');
    top.add(f);
  }
  for (let i = 0; i < 3; i++) top.add(at(ball(4.2, 0x6a4424), Math.cos(i * 2.1) * 4, -3, Math.sin(i * 2.1) * 4));
  g.add(top);
  return g;
}

/** Pine: three stacked cones. About 105 px tall. */
export function pine() {
  const g = new THREE.Group();
  g.add(at(cyl(4.5, 6, 22, WOOD_DARK), 0, 11, 0));
  const tiers = [[34, 44, 30], [27, 38, 54], [19, 32, 78]];
  tiers.forEach(([r, h, y], i) => {
    const c = cone(r, h, i === 2 ? LEAF : LEAF_DARK, { seg: 9 });
    c.position.y = y;
    c.rotation.y = i * 0.7;
    g.add(c);
  });
  return g;
}

/** Boulder: lumpy, with a smaller one leaning on it. */
export function boulder() {
  const g = new THREE.Group();
  g.add(at(blob(24, STONE, { seed: 3, bump: 0.2, sy: 0.78, flat: true }), 0, 15, 0));
  g.add(at(blob(12, STONE_DARK, { seed: 5, bump: 0.22, sy: 0.8, flat: true }), 20, 8, 9, 0, 1, 0));
  g.add(at(blob(7, 0x7fa650, { seed: 9, bump: 0.3, sy: 0.45 }), -8, 31, 4));
  return g;
}

/** Hut: plank walls, orange gable roof, door and a window. Footprint about 64×52 px. */
export function hut() {
  const g = new THREE.Group();
  const W = 64, D = 52, H = 34;
  g.add(at(box(W, H, D, WOOD), 0, H / 2, 0));
  for (let i = -3; i <= 3; i++) g.add(at(box(1.4, H, D + 1, WOOD_DARK), (i * W) / 7, H / 2, 0));
  const roof = new THREE.Shape();
  roof.moveTo(-D / 2 - 6, 0); roof.lineTo(D / 2 + 6, 0); roof.lineTo(0, 26); roof.closePath();
  const rg = new THREE.ExtrudeGeometry(roof, { depth: W + 10, bevelEnabled: false });
  rg.translate(0, 0, -(W + 10) / 2);
  const r = new THREE.Mesh(rg, mat(0xdc7f2c));
  r.castShadow = true; r.receiveShadow = true;
  r.rotation.y = Math.PI / 2;
  g.add(at(r, 0, H, 0));
  g.add(at(box(14, 22, 2, 0x4a2d18), -10, 11, D / 2 + 0.5));
  g.add(at(box(12, 10, 2, 0x9fd3e6, { emissive: 0x4a7a8a, emissiveIntensity: 0.5 }), 16, 20, D / 2 + 0.5));
  return g;
}

/** Chibi survivor: big head, red bandana, green shirt. Front is +Z. About 46 px tall. */
export function survivor() {
  const root = new THREE.Group();
  const hips = at(new THREE.Group(), 0, 17, 0);
  const torso = at(box(15, 15, 10, SHIRT), 0, 8, 0);
  const head = at(group(
    ball(9.5, SKIN, { sy: 0.95 }),
    at(ball(9.9, 0x3a2a1c, { sy: 0.62 }), 0, 3.2, -1.2),
    at(box(19, 4.4, 19, RED), 0, 2.2, 0),
    at(ball(2.2, RED), 8.5, 2.6, -6),
    at(ball(1.25, 0x1c1410), -3.4, -0.5, 8.9), at(ball(1.25, 0x1c1410), 3.4, -0.5, 8.9),
  ), 0, 22, 0);
  const armL = at(group(limb(3, 13, SKIN), at(ball(3.4, SHIRT), 0, -1.5, 0)), -9.5, 14, 0);
  const armR = at(group(limb(3, 13, SKIN), at(ball(3.4, SHIRT), 0, -1.5, 0)), 9.5, 14, 0);
  const legL = at(group(limb(3.4, 15, PANTS), at(box(7, 4, 10, 0x3d2a1a), 0, -15, 2)), -4, 0, 0);
  const legR = at(group(limb(3.4, 15, PANTS), at(box(7, 4, 10, 0x3d2a1a), 0, -15, 2)), 4, 0, 0);
  hips.add(torso, head, armL, armR, legL, legR);
  root.add(hips);
  return { root, rig: { hips, torso, head, armL, armR, legL, legR } };
}

export function poseSurvivor(rig, clip, phase) {
  const s = Math.sin(phase * TAU);
  const { hips, head, armL, armR, legL, legR } = rig;
  hips.position.y = 17; hips.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0);
  armL.rotation.set(0, 0, 0.12); armR.rotation.set(0, 0, -0.12);
  legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0);
  if (clip === 'walk') {
    legL.rotation.x = s * 0.7; legR.rotation.x = -s * 0.7;
    armL.rotation.x = -s * 0.6; armR.rotation.x = s * 0.6;
    hips.position.y = 17 + Math.abs(Math.cos(phase * TAU)) * 1.2;
  } else if (clip === 'idle') {
    hips.position.y = 17 + (phase < 0.5 ? 0.5 : 0);
    armL.rotation.z = 0.12 + (phase < 0.5 ? 0.04 : 0); armR.rotation.z = -0.12 - (phase < 0.5 ? 0.04 : 0);
  }
}

export const sample = [
  { name: 'sample/palm', build: palm },
  { name: 'sample/pine', build: pine },
  { name: 'sample/boulder', build: boulder },
  { name: 'sample/hut', build: hut },
  {
    name: 'sample/survivor', build: survivor, dirs: 8, motion: 6,
    clips: { idle: { frames: 2 }, walk: { frames: 6 } },
    pose: poseSurvivor,
    anchors: (rig) => ({ hand: rig.armR.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -12, 0)) }),
  },
];
