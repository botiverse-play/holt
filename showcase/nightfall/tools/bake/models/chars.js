// Characters: the survivor (the player) and the three kinds of undead.
// All of them are built on the jointed rig in char-kit.js; a pose is a plain table of joint angles (see REST there).
import { THREE, TAU, at, ball, box, cap, cyl, gait, group, handAnchor, humanoid, boot, mat, rag, ring, spike, apply } from './char-kit.js';
import { axe, axeIron, bow, paddle, pick, pickIron, rod, spear, torch } from './tools.js';

// ───────────────────────────── survivor ─────────────────────────────

const SKIN = 0xf0b88a, SKIN_D = 0xd99f74, HAIR = 0xa5672e, HAIR_D = 0x7c4a22, EYE = 0x1c1410, MOUTH = 0x7a3b2a;
// The survivor washed up with what they had on: a faded shirt, trousers, cloth wrapped round the feet.
const RED = 0xd23a2e, RED_D = 0xa92b22, SHIRT = 0x45a84f, SHIRT_D = 0x357a3c, PANTS = 0x73502f, BOOT = 0x8f7d63, BELT = 0x2e1f14;
const PATCH = 0xc9b48a, PATCH_GREEN = 0x2f6b36;

const SURVIVOR = {
  hipY: 15, pelvisY: -1, pelvisR: 7.1, pelvisH: 4.6, hipW: 4.2,
  thigh: 6.5, shin: 6, sole: 1.5, legR: 3.5, shinR: 3.2,
  boot: { w: 7, h: 4.6, d: 10.5, z: 1.8, sole: 1.5 },
  waist: 2, torsoH: 13, chestR: 8.3, waistR: 6.7, depth: 0.68, belt: BELT, beltH: 2,
  shoulderY: 11.3, shoulderW: 8.5, upper: 6.5, fore: 6.5, armR: 3, foreR: 2.6, handR: 3,
  headY: 19.5,
  colors: { skin: SKIN, shirt: SHIRT, sleeve: SHIRT, pants: PANTS, boot: BOOT },
};

/** Big head, brown hair with a fringe, red bandana tied at the back: the face and the band show from all eight sides. */
function survivorHead() {
  const g = group();
  g.add(ball(9, SKIN, { sy: 0.95, seg: 18 }));
  g.add(at(ball(1.9, SKIN_D), 8.7, -1.4, 0.6), at(ball(1.9, SKIN_D), -8.7, -1.4, 0.6)); // ears
  g.add(at(ball(1.6, EYE, { sy: 1.25 }), 3.4, -2.0, 7.9), at(ball(1.6, EYE, { sy: 1.25 }), -3.4, -2.0, 7.9));
  g.add(at(box(3.6, 1.5, 1.4, MOUTH), 0, -5.5, 6.8));
  // Hair: a cap tilted back so the forehead stays open, a fringe over the band and a few rounded tufts on the crown.
  g.add(at(cap(9.6, HAIR, { theta: 0.56, sy: 0.95 }), 0, 0.2, -0.3, -0.42));
  g.add(at(ball(4.2, HAIR, { sy: 0.7, sz: 0.9 }), 0, 7.3, 4.2));
  g.add(at(ball(3.3, HAIR_D, { sy: 0.72 }), -4.6, 6.5, 2.4), at(ball(3.3, HAIR_D, { sy: 0.72 }), 4.6, 6.5, 2.4));
  g.add(at(ball(3.6, HAIR, { sy: 0.8 }), 1.6, 8.4, -2.6), at(ball(3, HAIR_D, { sy: 0.8 }), -3.2, 7.6, -4.2), at(ball(2.6, HAIR, { sy: 0.8 }), 4.6, 6.8, -5.2));
  // Bandana: a round band, knot and two tails at the back.
  const band = ring(9.15, 1.5, RED, { tilt: 0.15 });
  band.position.set(0, 2.3, 0);
  g.add(band);
  g.add(at(ball(2.5, RED), 0, 0.9, -10.7));
  g.add(at(rag(3, 7, 1.8, RED_D), 1.9, 0.2, -11.0, 0.3, 0, 0.35));
  g.add(at(rag(3, 5.5, 1.8, RED_D), -1.9, 0.2, -11.0, 0.3, 0, -0.4));
  return g;
}

/**
 * What a castaway's clothes look like: patches on the shirt, a frayed hem under the belt, one trouser leg torn off
 * at the knee, a frayed cuff on the other, and a strip of cloth at the hip. Everything hangs on the rig's own
 * joints, so it follows the poses.
 */
function worn(rig, s, { patch, patch2, hem, skin }) {
  const d = s.depth;
  // A patch on the chest at angle `a` round the body and height `y`, turned to face outward.
  const onChest = (a, y, w, h, color, tilt) => {
    const r = s.waistR + (s.chestR - s.waistR) * (y / s.torsoH);
    rig.torso.add(at(box(w, h, 0.9, color), Math.sin(a) * r * 0.97, y, Math.cos(a) * r * d * 0.97, 0, a, tilt));
  };
  onChest(0.55, 8.0, 4.2, 3.6, patch, 0.25);
  onChest(-2.5, 6.2, 4.8, 3.4, patch2, -0.2);
  onChest(1.95, 8.8, 3.2, 3.0, patch, -0.3);
  // The frayed hem: strips of shirt hanging from under the belt, all round the waist.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.3;
    const len = 2.6 + ((i * 7) % 4) * 0.7;
    rig.torso.add(at(rag(3.6, len, 1.2, i % 3 ? hem : patch2), Math.sin(a) * (s.pelvisR + 0.3), 0.5, Math.cos(a) * (s.pelvisR + 0.3) * d * 1.04, 0, a, ((i % 3) - 1) * 0.2));
  }
  // One trouser leg is torn off at the knee: the right shin is bare under a ragged cuff.
  rig.shinR.children.find((c) => c.isMesh).material = mat(skin);
  for (const [x, z, ry, rz] of [[1.7, 2.5, 0.5, 0.3], [-1.6, 2.6, -0.5, -0.25], [0.2, -3.2, Math.PI, 0.1]]) rig.shinR.add(at(rag(3.2, 3.4, 1.2, s.colors.pants), x, 1.4, z, 0, ry, rz));
  // The other leg ends in a frayed cuff.
  for (const [x, z, ry] of [[1.5, 2.6, 0.5], [-1.5, 2.6, -0.5], [0, -3.1, Math.PI]]) rig.shinL.add(at(rag(3, 2.6, 1.1, s.colors.pants), x, -2.2, z, 0, ry, 0));
  // A strip of cloth hangs from the belt at the hip.
  rig.torso.add(at(rag(3.2, 7.5, 1.2, hem), -(s.pelvisR + 0.4), 0.8, 1.6, 0, -Math.PI / 2, 0.12));
}

function buildSurvivor() {
  const { root, rig } = humanoid(SURVIVOR);
  rig.footL.add(boot(SURVIVOR.boot, BOOT));
  rig.footR.add(boot(SURVIVOR.boot, BOOT));
  worn(rig, SURVIVOR, { patch: PATCH, patch2: PATCH_GREEN, hem: SHIRT_D, skin: SKIN });
  rig.head.add(survivorHead());
  return { root, rig, anchors: handAnchor };
}

const SURV_IDLE = [
  { armR: [-0.3, 0, -0.14], foreR: [-0.75] },
  { hips: [0, -0.8, 0, 0, 0, 0], torso: [0.04, 0, 0], head: [0.05, 0, 0], armL: [0, 0, 0.2], armR: [-0.3, 0, -0.2], foreR: [-0.8], stepL: [0, 0], stepR: [0, 0] },
];

// One overhead swing with the right arm: raise, top, strike, impact, follow through, recover.
const SURV_WORK = [
  { hips: [0, 0, 0, 0, -0.1, 0], torso: [-0.12, -0.25, 0], head: [-0.1, 0.15, 0], armR: [-2.6, 0, -0.5], foreR: [-1.2], armL: [-0.4, 0, 0.25], foreL: [-0.5], stepL: [1, 0], stepR: [-1, 0] },
  { hips: [0, 0.4, -0.6, 0, -0.15, 0], torso: [-0.28, -0.3, 0], head: [-0.15, 0.2, 0], armR: [-3.2, 0, -0.6], foreR: [-0.9], armL: [-0.9, 0, 0.3], foreL: [-0.6], stepL: [1.5, 0], stepR: [-1.5, 0] },
  { hips: [0, -0.6, 1, 0, 0.05, 0], torso: [0.22, 0.1, 0], head: [0.1, 0, 0], armR: [-1.9, 0, -0.25], foreR: [-0.35], armL: [0.3, 0, 0.3], foreL: [-0.4], stepL: [3, 0], stepR: [-2, 0] },
  { hips: [0, -2.2, 2, 0, 0.12, 0], torso: [0.42, 0.2, 0], head: [-0.2, 0, 0], armR: [-0.95, 0, -0.1], foreR: [-0.1], armL: [0.6, 0, 0.35], foreL: [-0.5], stepL: [4.5, 0], stepR: [-3, 0] },
  { hips: [0, -1.4, 1.5, 0, 0.08, 0], torso: [0.36, 0.12, 0], head: [-0.15, 0, 0], armR: [-0.35, 0, -0.12], foreR: [-0.15], armL: [0.4, 0, 0.3], foreL: [-0.4], stepL: [3.5, 0], stepR: [-2.5, 0] },
  { hips: [0, -0.3, 0.5, 0, 0, 0], torso: [0.1, 0, 0], armR: [-0.5, 0, -0.16], foreR: [-0.6], armL: [0.05, 0, 0.2], foreL: [-0.3], stepL: [1.5, 0], stepR: [-1, 0] },
];

// A forward thrust with the right arm: wind up, thrust, full reach, recover.
const SURV_ATTACK = [
  { hips: [0, -1, -1.5, 0, -0.25, 0], torso: [0.05, -0.35, 0], head: [0, 0.4, 0], armR: [0.7, 0, -0.25], foreR: [-1.5], armL: [-0.6, 0, 0.25], foreL: [-0.7], stepL: [3, 0], stepR: [-2.5, 0] },
  { hips: [0, -2.4, 3.5, 0, 0.2, 0], torso: [0.38, 0.35, 0], head: [-0.3, -0.3, 0], armR: [-1.5, 0, -0.05], foreR: [-0.05], armL: [0.6, 0, 0.35], foreL: [-0.6], stepL: [7, 0], stepR: [-5, 0] },
  { hips: [0, -3, 5, 0, 0.25, 0], torso: [0.48, 0.4, 0], head: [-0.4, -0.35, 0], armR: [-1.6, 0, 0.05], foreR: [0], armL: [0.8, 0, 0.4], foreL: [-0.5], stepL: [8, 0], stepR: [-6, 0] },
  { hips: [0, -1, 1, 0, 0.05, 0], torso: [0.12, 0.1, 0], head: [-0.05, -0.05, 0], armR: [-0.7, 0, -0.12], foreR: [-0.9], armL: [0.1, 0, 0.25], foreL: [-0.4], stepL: [3, 0], stepR: [-2, 0] },
];

// Archery: the body turns side-on, the bow arm comes up, the left hand draws to the chest, the string is let go,
// the arm drops. The bow is drawn on the second frame only (see `gripSurvivorTool`).
const SURV_SHOOT = [
  { hips: [0, -0.6, 0, 0, 0.25, 0], torso: [0.02, 0.45, 0], head: [0, -0.3, 0], armR: [-1.35, 0, -0.45], foreR: [-0.15], armL: [-0.9, 0, -0.3], foreL: [-1.5], stepL: [2, 0], stepR: [-2, 0] },
  { hips: [0, -1, 0, 0, 0.3, 0], torso: [0.0, 0.6, 0], head: [0, -0.45, 0], armR: [-1.5, 0, -0.6], foreR: [-0.05], armL: [-1.25, 0, -0.75], foreL: [-2.1], stepL: [2.5, 0], stepR: [-2.5, 0] },
  { hips: [0, -0.8, 0, 0, 0.3, 0], torso: [0.0, 0.6, 0], head: [0, -0.45, 0], armR: [-1.5, 0, -0.6], foreR: [-0.05], armL: [-0.9, 0, -1.0], foreL: [-1.6], stepL: [2.5, 0], stepR: [-2.5, 0] },
  { hips: [0, -0.4, 0, 0, 0.15, 0], torso: [0.03, 0.3, 0], head: [0, -0.2, 0], armR: [-1.0, 0, -0.35], foreR: [-0.4], armL: [-0.5, 0, 0.1], foreL: [-0.9], stepL: [1.5, 0], stepR: [-1.5, 0] },
];

// Knocked over backwards: stagger, going over, hits the ground, lying face up and still.
const SURV_DIE = [
  { hips: [0, -2.6, -1, -0.22, 0, 0.06], torso: [-0.3, 0, 0.1], head: [-0.5, 0, 0.15], armL: [-0.7, 0, 1.0], foreL: [-0.5], armR: [-1.0, 0, -1.1], foreR: [-0.6], stepL: [1.5, 0], stepR: [-1, 0] },
  { hips: [0, -6.5, -1.5, -0.95, 0, 0.04], torso: [-0.15, 0, 0.05], head: [0.25, 0, 0.1], armL: [-1.4, 0, 0.9], foreL: [-0.4], armR: [-1.6, 0, -0.9], foreR: [-0.4], legL: [-0.3, 0, 0.12], shinL: [0.5], legR: [-0.1, 0, -0.12], shinR: [0.7], footL: [0.3], footR: [0.3] },
  { hips: [0, -8.8, 1, -1.5, 0, 0], torso: [0.16, 0, 0], head: [0.3, 0.2, 0], armL: [-0.4, 0, 1.35], foreL: [-0.3], armR: [-0.5, 0, -1.35], foreR: [-0.3], legL: [-0.5, 0, 0.15], shinL: [0.8], legR: [-0.2, 0, -0.15], shinR: [0.45], footL: [0.4], footR: [0.4] },
  { hips: [0, -9.4, 2, -1.5708, 0, 0], torso: [0.1, 0, 0], head: [0.05, 0.45, 0], armL: [-0.2, 0, 1.25], foreL: [-0.25], armR: [-0.3, 0, -1.1], foreR: [-0.4], legL: [-0.2, 0, 0.2], shinL: [0.45], legR: [-0.05, 0, -0.2], shinR: [0.2], footL: [0.7], footR: [0.7] },
];

// Crawl: the body lies forward in the water and is cut at the waterline (y = 0). One arm reaches ahead along the
// surface while the other pulls back under it; half-way through, both hands are in the water.
const SURV_SWIM = [
  { hips: [0, -16, 0, 1.0, 0, 0.07], torso: [0.06, 0.14, 0], head: [-0.75, 0, 0], armR: [-2.5, 0, -0.15], foreR: [-0.1], armL: [-0.5, 0, 0.7], foreL: [-0.3], legL: [-0.5, 0, 0.1], shinL: [0.2], legR: [-0.7, 0, -0.1], shinR: [0.3] },
  { hips: [0, -16.8, 0, 1.04, 0, 0], torso: [0.06, 0, 0], head: [-0.8, 0, 0], armR: [-1.9, 0, -0.8], foreR: [-0.3], armL: [-1.2, 0, 0.35], foreL: [-0.4], legL: [-0.7, 0, 0.1], shinL: [0.3], legR: [-0.5, 0, -0.1], shinR: [0.2] },
  { hips: [0, -16, 0, 1.0, 0, -0.07], torso: [0.06, -0.14, 0], head: [-0.75, 0, 0], armR: [-0.5, 0, -0.7], foreR: [-0.3], armL: [-2.5, 0, 0.15], foreL: [-0.1], legL: [-0.7, 0, 0.1], shinL: [0.3], legR: [-0.5, 0, -0.1], shinR: [0.2] },
  { hips: [0, -16.8, 0, 1.04, 0, 0], torso: [0.06, 0, 0], head: [-0.8, 0, 0], armR: [-1.2, 0, -0.35], foreR: [-0.4], armL: [-1.9, 0, 0.8], foreL: [-0.3], legL: [-0.5, 0, 0.1], shinL: [0.2], legR: [-0.7, 0, -0.1], shinR: [0.3] },
];

function poseSurvivor(rig, clip, phase, f, dir = 0) {
  if (clip === 'idle') apply(rig, SURV_IDLE[f]);
  else if (clip === 'walk') {
    apply(rig, gait(phase, { stride: 6, lift: 2.6, bob: 1.5, lean: 0.07, twist: 0.14, armL: 0.6, armR: 0.3, armR0: -0.25, elbow: 0.3, elbowR: 0.75 }));
  } else if (clip === 'work') apply(rig, SURV_WORK[f]);
  else if (clip === 'attack') apply(rig, SURV_ATTACK[f]);
  else if (clip === 'shoot') apply(rig, SURV_SHOOT[f]);
  else if (clip === 'die') apply(rig, SURV_DIE[f]);
  else if (clip === 'swim') {
    apply(rig, SURV_SWIM[f]);
    return;
  } else return;
  if (clip === 'idle' || clip === 'walk') {
    rig.armR.rotation.z -= CARRY_OUT[dir];
    return;
  }
  if (clip === 'shoot') {
    // Seen from behind, a bow held straight ahead is hidden by the body: carry it out to the side instead.
    rig.armR.rotation.z -= SHOOT_OUT[dir];
    return;
  }
  const [out, yaw] = SWING_OUT[dir];
  if (!out && !yaw) return;
  // Facing the camera, a swing in the sagittal plane is seen end-on: the tool foreshortens against the body and
  // reads as if it were stuck through it. Lift the right arm out to the side and turn its swing plane outward, so
  // the tool travels beside the body and is seen in profile. (Order YXZ = abduct, swing, then turn the plane.)
  rig.armR.rotation.order = 'YXZ';
  rig.armR.rotation.z -= out;
  rig.armR.rotation.y = -yaw;
}

// ───────────────────────────── villager ─────────────────────────────

const VSKIN = 0xe6b48c, VSKIN_D = 0xcc9870, VHAIR = 0x9a958e, VHAIR_D = 0x7b766f;
const VSHIRT = 0x3f73b8, VSHIRT_D = 0x2f5a94, VPANTS = 0x5a5560, VBOOT = 0x4a3524, VSTRAW = 0xdcc47c, VBAND = 0x8a3b2e, VROPE = 0xcdb98a;
const VILLAGER = { ...SURVIVOR, colors: { skin: VSKIN, shirt: VSHIRT, sleeve: VSHIRT, pants: VPANTS, boot: VBOOT } };

/** A shipwrecked islander: grey hair and a beard under a wide straw hat. */
function villagerHead() {
  const g = group();
  g.add(ball(9, VSKIN, { sy: 0.95, seg: 18 }));
  g.add(at(ball(1.9, VSKIN_D), 8.7, -1.4, 0.6), at(ball(1.9, VSKIN_D), -8.7, -1.4, 0.6)); // ears
  g.add(at(ball(1.6, EYE, { sy: 1.25 }), 3.4, -2.0, 7.9), at(ball(1.6, EYE, { sy: 1.25 }), -3.4, -2.0, 7.9));
  g.add(at(box(3.6, 1.5, 1.4, MOUTH), 0, -5.5, 6.8));
  g.add(at(cap(9.5, VHAIR, { theta: 0.62, sy: 0.95 }), 0, 0.3, -0.5, -0.45)); // hair at the back and sides
  g.add(at(ball(5.6, VHAIR_D, { sy: 0.55, sz: 0.72 }), 0, -6.6, 4.3)); // beard
  g.add(at(ball(3.4, VHAIR_D, { sy: 0.5, sz: 0.6 }), 0, -3.9, 7.4)); // moustache
  // The hat: a wide brim, a low crown and a dark band.
  g.add(at(cyl(14.2, 14.6, 1.1, VSTRAW, { seg: 22 }), 0, 5.0, 0));
  g.add(at(cyl(7.2, 8.6, 5.6, VSTRAW, { seg: 18 }), 0, 8.2, 0));
  g.add(at(cyl(8.75, 8.75, 1.5, VBAND, { seg: 18 }), 0, 6.2, 0));
  g.add(at(box(3.6, 2.8, 0.9, 0xb89a5a), 2.9, 8.6, 7.1, 0, 0.38, 0.2)); // a patch on the crown
  return g;
}

function buildVillager() {
  const { root, rig } = humanoid(VILLAGER);
  rig.footL.add(boot(VILLAGER.boot, VBOOT));
  rig.footR.add(boot(VILLAGER.boot, VBOOT));
  // A tunic belted with rope (the ring lies in the ground plane; it is squeezed front to back like the chest).
  const rope = ring(7.1, 0.9, VROPE);
  rope.position.set(0, 2.4, 0);
  rope.scale.y = 0.72;
  rig.torso.add(rope);
  worn(rig, VILLAGER, { patch: 0xb9a98c, patch2: VSHIRT_D, hem: 0x35649c, skin: VSKIN });
  rig.head.add(villagerHead());
  return { root, rig, anchors: handAnchor };
}

// ───────────────────────────── zombie ─────────────────────────────

const ZSKIN = 0x8fb08a, ZSKIN_D = 0x6d8f6c, ZSHIRT = 0x8fa3b8, ZSHIRT_D = 0x6f8296, ZPANTS = 0x4a5263, ZSHOE = 0x2b2d33;
const ZHAIR = 0x39423a, ZBLOOD = 0x8a2a26, ZEYE = 0xfff2a0, ZMOUTH = 0x3a1c1c, ZTOOTH = 0xf2eedc;

const ZOMBIE = {
  hipY: 15.5, pelvisY: -1, pelvisR: 6.8, pelvisH: 4.6, hipW: 4,
  thigh: 6.5, shin: 6.5, sole: 1.5, legR: 3.3, shinR: 3,
  boot: { w: 6.8, h: 4.2, d: 10, z: 1.6, sole: 1.5 },
  waist: 2, torsoH: 13, chestR: 8, waistR: 6.4, depth: 0.68,
  shoulderY: 11.2, shoulderW: 8.2, upper: 7, fore: 7.5, armR: 2.9, foreR: 2.5, handR: 3.1,
  headY: 19.5,
  colors: { skin: ZSKIN, shirt: ZSHIRT, sleeveL: ZSHIRT, sleeveR: ZSKIN, hand: ZSKIN_D, pants: ZPANTS, boot: ZSHOE },
};

/** Bald green-grey head with a heavy brow, pale glowing eyes, a gaping mouth, a scalp wound and two tufts of hair. */
function zombieHead() {
  const g = group();
  g.add(ball(9, ZSKIN, { sy: 0.95, seg: 18 }));
  g.add(at(ball(1.8, ZSKIN_D), 8.7, -1.2, 0.5), at(ball(1.8, ZSKIN_D), -8.7, -1.2, 0.5));
  g.add(at(box(13, 2.6, 3.4, ZSKIN_D), 0, 1.5, 7.2));
  const eye = mat(ZEYE, { emissive: 0xffc93c, emissiveIntensity: 0.9 });
  g.add(at(ball(1.55, eye), 3.4, -0.8, 8.1), at(ball(1.55, eye), -3.4, -0.8, 8.1));
  g.add(at(box(5.6, 3, 1.8, ZMOUTH), 0, -5.0, 6.7));
  g.add(at(box(1.5, 1.5, 0.9, ZTOOTH), 1.3, -4.1, 7.6), at(box(1.5, 1.5, 0.9, ZTOOTH), -1.5, -5.9, 7.5));
  g.add(at(ball(3.2, ZBLOOD, { sy: 0.45 }), -3.2, 8.0, -1.5));
  g.add(at(spike(2.2, 5, ZHAIR), 4.2, 1.5, -8.2, -2.25, 0, -0.35), at(spike(2, 4.5, ZHAIR), -4.6, 0.5, -8.0, -2.3, 0, 0.4));
  return g;
}

function buildZombie() {
  const { root, rig } = humanoid(ZOMBIE);
  rig.footL.add(boot(ZOMBIE.boot, ZSHOE));
  rig.footR.add(boot(ZOMBIE.boot, ZSHOE));
  // Torn shirt: a ragged hem and a bloodstain; the right sleeve is gone and the left trouser leg is torn at the knee.
  for (const [x, z, rz] of [[-4.6, 3.9, 0.25], [4.6, 3.9, -0.25], [0, 4.6, 0], [-3.6, -4.2, 0.25], [3.6, -4.2, -0.25], [-6.6, 0, 0.5], [6.6, 0, -0.5]]) {
    rig.torso.add(at(rag(3.4, 4.6, 1.6, ZSHIRT_D), x, 1.2, z, 0, 0, rz));
  }
  rig.torso.add(at(ball(2.9, ZBLOOD, { sy: 0.75, sz: 0.3 }), -2.4, 7.0, 5.0, 0, 0, 0.5));
  rig.torso.add(at(ball(1.9, ZBLOOD, { sy: 0.7, sz: 0.35 }), 3.0, 10.2, 5.5, 0, 0, -0.3));
  rig.shinL.add(at(cyl(3.15, 3.05, 4.2, ZSKIN), 0, -3.6, 0));
  rig.shinL.add(at(rag(2.6, 2.6, 1.4, ZPANTS), 1.6, -1.2, 2.4, 0, 0, 0.3), at(rag(2.6, 2.4, 1.4, ZPANTS), -1.8, -1.2, -2.2, 0, 0, -0.3));
  rig.head.add(zombieHead());
  return { root, rig, anchors: handAnchor };
}

// Hunched, knees bent, both arms reaching forward, head lolling to one side.
const Z_BASE = {
  hips: [0, -1.2, 0, 0, 0, 0], torso: [0.28, 0, 0.06], head: [-0.12, 0, 0.22],
  armL: [-1.25, 0, 0.12], foreL: [-0.35], armR: [-1.1, 0, -0.12], foreR: [-0.5],
  stepL: [1.5, 0], stepR: [-1.5, 0],
};
const Z_IDLE = [
  Z_BASE,
  { ...Z_BASE, hips: [0, -1.9, 0, 0, 0, 0], torso: [0.36, 0, -0.04], head: [-0.05, 0.1, 0.32], armL: [-1.12, 0, 0.16], foreL: [-0.5], armR: [-1.2, 0, -0.1], foreR: [-0.4] },
];
// Both arms swipe down: raised, swipe, follow through, recover.
const Z_ATTACK = [
  { ...Z_BASE, hips: [0, -0.5, -1.5, 0, 0, 0], torso: [-0.15, 0, 0], head: [-0.3, 0, 0.1], armL: [-2.5, 0, 0.5], foreL: [-0.7], armR: [-2.3, 0, -0.5], foreR: [-0.8], stepL: [2, 0], stepR: [-2, 0] },
  { hips: [0, -2.5, 3, 0, 0, 0], torso: [0.55, 0, 0], head: [-0.35, 0, 0.1], armL: [-1.3, 0, 0.1], foreL: [-0.15], armR: [-1.2, 0, -0.1], foreR: [-0.2], stepL: [5, 0], stepR: [-3.5, 0] },
  { hips: [0, -3, 4, 0, 0, 0], torso: [0.65, 0, 0], head: [-0.4, 0, 0.1], armL: [-0.6, 0, -0.25], foreL: [-0.3], armR: [-0.55, 0, 0.25], foreR: [-0.3], stepL: [5.5, 0], stepR: [-4, 0] },
  { ...Z_BASE, hips: [0, -1.6, 1, 0, 0, 0] },
];
// Goes rigid, tips over forwards and ends face down with the arms sprawled past the head.
const Z_DIE = [
  { hips: [0, -2, 0, 0.15, 0, 0], torso: [0.2, 0, 0.1], head: [0.3, 0, 0.3], armL: [-0.5, 0, 0.5], foreL: [-0.4], armR: [-0.6, 0, -0.5], foreR: [-0.4], stepL: [1, 0], stepR: [-1, 0] },
  { hips: [0, -5, 2.5, 0.75, 0, 0.05], torso: [0.25, 0, 0], head: [-0.3, 0, 0.2], armL: [-1.9, 0, 0.5], foreL: [-0.5], armR: [-1.7, 0, -0.5], foreR: [-0.6], legL: [0.3, 0, 0], shinL: [0.5], legR: [0.15, 0, 0], shinR: [0.3], footL: [0.3], footR: [0.3] },
  { hips: [0, -11.5, 1.5, 1.45, 0, 0], torso: [-0.22, 0, 0], head: [-0.25, 0.5, 0], armL: [-2.8, 0, 0.6], foreL: [-0.5], armR: [-2.4, 0, -0.7], foreR: [-0.6], legL: [0.15, 0, 0.15], shinL: [0.3], legR: [0.05, 0, -0.15], shinR: [0.1], footL: [0.9], footR: [0.9] },
  { hips: [0, -11.4, 1, 1.5708, 0, 0], torso: [-0.2, 0, 0], head: [-0.3, 0.6, 0], armL: [-2.7, 0, 0.7], foreL: [-0.8], armR: [-2.3, 0, -0.9], foreR: [-1.0], legL: [0.1, 0, 0.2], shinL: [0.25], legR: [0.05, 0, -0.2], shinR: [0.1], footL: [0.9], footR: [0.9] },
];

function poseZombie(rig, clip, phase, f) {
  if (clip === 'idle') apply(rig, Z_IDLE[f]);
  else if (clip === 'walk') {
    // Shamble: the right leg drags, the body sways from side to side, the reaching arms bob.
    const p = gait(phase, { stride: 5, strideR: 3.2, lift: 1.8, liftR: 0.7, bob: 1.3, lean: 0.3, roll: 0.13, sway: 1.4, twist: 0.1, armL: 0.12, armR: 0.1, armL0: -1.25, armR0: -1.05, elbow: 0.45, elbowR: 0.55, headRx: -0.1, headRz: 0.14 });
    p.hips[1] -= 1.2;
    p.head[2] += 0.2;
    p.torso[2] += 0.05;
    apply(rig, p);
  } else if (clip === 'attack') apply(rig, Z_ATTACK[f]);
  else if (clip === 'die') apply(rig, Z_DIE[f]);
}

// ───────────────────────────── zombie_runner ─────────────────────────────

const RSKIN = 0xa9b9b3, RSKIN_D = 0x87968f, RTOP = 0xd6cfbb, RTOP_D = 0xb0a892, RSHORTS = 0x4c4a5c, RHAIR = 0x2f2f33;

const RUNNER = {
  hipY: 19, pelvisY: -1, pelvisR: 5.4, pelvisH: 4.2, hipW: 3.5,
  thigh: 8, shin: 8.5, sole: 1.5, legR: 2.8, shinR: 2.5,
  boot: { w: 5.6, h: 3.4, d: 9, z: 1.6, sole: 1.5 },
  waist: 1.8, torsoH: 11.5, chestR: 6.3, waistR: 5, depth: 0.7,
  shoulderY: 10, shoulderW: 6.7, upper: 7.5, fore: 8, armR: 2.3, foreR: 2.1, handR: 2.8,
  headY: 17,
  colors: { skin: RSKIN, shirt: RTOP, pants: RSHORTS, thigh: RSKIN, shin: RSKIN, hand: RSKIN_D, boot: RSKIN_D },
};

/** Bald, pale head thrust forward: wide glowing eyes, a long open mouth, a ragged mane trailing off the back. */
function runnerHead() {
  const g = group();
  g.add(ball(7.6, RSKIN, { sy: 0.98, seg: 16 }));
  g.add(at(ball(1.6, RSKIN_D), 7.3, -0.8, 0.6), at(ball(1.6, RSKIN_D), -7.3, -0.8, 0.6));
  g.add(at(box(11, 2.2, 3, RSKIN_D), 0, 1.9, 6.0));
  const eye = mat(0xffffff, { emissive: 0xfff6c8, emissiveIntensity: 1.0 });
  g.add(at(ball(1.7, eye), 2.9, -0.2, 6.8), at(ball(1.7, eye), -2.9, -0.2, 6.8));
  g.add(at(box(5, 4.4, 1.8, ZMOUTH), 0, -4.2, 5.5));
  g.add(at(box(1.4, 1.3, 0.9, ZTOOTH), 1.2, -2.9, 6.4), at(box(1.4, 1.3, 0.9, ZTOOTH), -1.2, -2.9, 6.4), at(box(1.4, 1.3, 0.9, ZTOOTH), 0, -5.6, 6.2));
  for (const [x, y, z, rx, rz, len] of [[0, 5.6, -5.2, -1.25, 0, 8], [3.2, 3.8, -5.8, -1.5, -0.3, 8.5], [-3.2, 3.8, -5.8, -1.5, 0.3, 8.5], [0, 1.2, -7.2, -1.9, 0, 8], [4.6, 0.6, -5.4, -1.9, -0.45, 7], [-4.6, 0.6, -5.4, -1.9, 0.45, 7]]) g.add(at(spike(1.6, len, RHAIR), x, y, z, rx, 0, rz));
  return g;
}

function buildRunner() {
  const { root, rig } = humanoid(RUNNER);
  rig.footL.add(boot(RUNNER.boot, RSKIN_D));
  rig.footR.add(boot(RUNNER.boot, RSKIN_D));
  for (const leg of [rig.legL, rig.legR]) leg.add(at(cyl(3.15, 3.05, 4.4, RSHORTS), 0, -1.6, 0));
  // Tattered tank top: strips off the hem and one shoulder, and rags that trail from the neck when it runs.
  for (const [x, z, len, rz] of [[-3.6, 3.2, 5.5, 0.2], [3.4, 3.2, 4.5, -0.2], [0, -3.6, 6.5, 0], [-5, 0, 5, 0.4], [5, 0, 4, -0.4]]) rig.torso.add(at(rag(2.8, len, 1.5, RTOP_D), x, 1.4, z, 0, 0, rz));
  rig.armL.add(at(rag(2.6, 6, 1.4, RTOP_D), 1.2, -1.5, -1.6, 0, 0, 0.3));
  rig.torso.add(at(ball(2.2, ZBLOOD, { sy: 0.75, sz: 0.3 }), 1.6, 6.0, 3.9, 0, 0, -0.4));
  const tail = group();
  tail.position.set(0, 9.5, -3.2);
  tail.add(at(rag(3, 10, 1.5, RTOP), -2.2, 0, 0, 0, 0, 0.15), at(rag(3, 8, 1.5, RTOP_D), 1.8, 0, 0, 0, 0, -0.2), at(rag(2.6, 6, 1.5, RTOP), 0, 0, -0.6));
  rig.torso.add(tail);
  rig.tail = tail;
  rig.head.add(runnerHead());
  return { root, rig, anchors: handAnchor };
}

// Hunched far forward with the head thrust out and the arms half raised, claws forward.
const R_BASE = {
  hips: [0, -2.5, 0, 0.1, 0, 0], torso: [0.6, 0, 0], head: [-0.55, 0, 0],
  armL: [-0.9, 0, 0.25], foreL: [-0.9], armR: [-0.7, 0, -0.25], foreR: [-1.0],
  stepL: [2, 0], stepR: [-3, 0], tail: [0.35, 0],
};
const R_IDLE = [
  R_BASE,
  { ...R_BASE, hips: [0, -3.6, 0, 0.12, 0, 0], torso: [0.7, 0, 0.04], head: [-0.62, 0.1, 0.12], armL: [-1.0, 0, 0.3], armR: [-0.6, 0, -0.3], tail: [0.25, 0.1] },
];
// Springs off the back foot with both arms flung wide, then rakes them down.
const R_ATTACK = [
  { hips: [0, -5.5, -2, 0.2, 0, 0], torso: [0.75, 0, 0], head: [-0.6, 0, 0], armL: [0.8, 0, 0.5], foreL: [-0.6], armR: [0.8, 0, -0.5], foreR: [-0.6], stepL: [1, 0], stepR: [-3.5, 0], tail: [0.2, 0] },
  { hips: [0, -0.5, 4, 0.25, 0, 0], torso: [0.45, 0, 0], head: [-0.5, 0, 0], armL: [-2.2, 0, 0.5], foreL: [-0.3], armR: [-2.2, 0, -0.5], foreR: [-0.3], legL: [-0.9, 0, 0], shinL: [1.2], legR: [0.7, 0, 0], shinR: [0.4], footL: [0.2], footR: [0.5], tail: [1.0, 0] },
  { hips: [0, -4.5, 6, 0.3, 0, 0], torso: [0.8, 0, 0], head: [-0.6, 0, 0], armL: [-1.2, 0, -0.2], foreL: [-0.4], armR: [-1.1, 0, 0.2], foreR: [-0.4], stepL: [4.5, 0], stepR: [-4, 0], tail: [0.6, 0] },
  { ...R_BASE, hips: [0, -3, 2, 0.12, 0, 0], tail: [0.4, 0] },
];
// Trips and dives: the body goes horizontal in the air, hits the ground and slides to a stop face down.
const R_DIE = [
  { hips: [0, -3, 2, 0.5, 0, 0], torso: [0.7, 0, 0], head: [-0.4, 0, 0.2], armL: [-2.2, 0, 0.4], foreL: [-0.4], armR: [-2.0, 0, -0.4], foreR: [-0.5], stepL: [2, 0], stepR: [-4, 0], tail: [0.6, 0] },
  { hips: [0, -8, 3, 1.15, 0, 0], torso: [0.2, 0, 0], head: [-0.6, 0, 0], armL: [-2.8, 0, 0.5], foreL: [-0.3], armR: [-2.7, 0, -0.5], foreR: [-0.3], legL: [0.2, 0, 0.1], shinL: [0.6], legR: [0.1, 0, -0.1], shinR: [0.9], footL: [0.6], footR: [0.6], tail: [1.2, 0] },
  { hips: [0, -15, 2, 1.5, 0, 0], torso: [-0.1, 0, 0], head: [-0.5, 0.4, 0], armL: [-2.9, 0, 0.6], foreL: [-0.5], armR: [-2.6, 0, -0.7], foreR: [-0.6], legL: [0.1, 0, 0.2], shinL: [0.3], legR: [0.05, 0, -0.2], shinR: [0.6], footL: [0.9], footR: [0.9], tail: [0.5, 0] },
  { hips: [0, -15.4, 0, 1.5708, 0, 0], torso: [-0.12, 0, 0], head: [-0.4, 0.6, 0], armL: [-2.8, 0, 0.7], foreL: [-0.9], armR: [-2.4, 0, -0.9], foreR: [-1.0], legL: [0.05, 0, 0.25], shinL: [0.2], legR: [0.05, 0, -0.25], shinR: [0.5], footL: [0.9], footR: [0.9], tail: [0.1, 0] },
];

function poseRunner(rig, clip, phase, f) {
  if (clip === 'idle') apply(rig, R_IDLE[f]);
  else if (clip === 'walk') {
    // A fast, long-striding run: high knees, pumping arms, rags streaming out behind.
    const p = gait(phase, { stride: 10, lift: 5, bob: 2, lean: 0.6, twist: 0.25, hipRx: 0.1, armL: 0.9, armR: 0.9, armL0: -0.2, armR0: -0.2, armLz: 0.25, armRz: -0.25, elbow: 1.1, headRx: -0.55 });
    p.hips[1] -= 1.5;
    p.tail = [0.95 + 0.15 * Math.cos(phase * TAU * 2), 0];
    apply(rig, p);
  } else if (clip === 'attack') apply(rig, R_ATTACK[f]);
  else if (clip === 'die') apply(rig, R_DIE[f]);
}

// ───────────────────────────── zombie_brute ─────────────────────────────

const BSKIN = 0x7a9463, BSKIN_D = 0x5f7a4e, BPANTS = 0x4f4339, BBOOT = 0x2c2622, BMETAL = 0x8c9199, BEYE = 0xff8a3a;

const BRUTE = {
  hipY: 23, pelvisY: -0.5, pelvisR: 11.5, pelvisH: 8, hipW: 7.5,
  thigh: 10, shin: 10.5, sole: 2, legR: 6.2, shinR: 5.6,
  boot: { w: 11.5, h: 6, d: 15, z: 2.5, sole: 2 },
  waist: 3, torsoH: 27, chestR: 17, waistR: 13, depth: 0.8, belt: 0x2a221c, beltH: 3,
  shoulderY: 22.5, shoulderW: 16.5, upper: 13, fore: 13, armR: 5.6, foreR: 6.4, handR: 7.4,
  headY: 30,
  colors: { skin: BSKIN, shirt: BSKIN, pants: BPANTS, boot: BBOOT },
};

/** Small head sunk between the shoulders: heavy brow, red eyes, an underbite with two tusks. */
function bruteHead() {
  const g = group();
  g.add(ball(6.8, BSKIN, { sy: 0.95, seg: 16 }));
  g.add(at(box(11.5, 2.8, 4, BSKIN_D), 0, 1.6, 4.6));
  const eye = mat(BEYE, { emissive: 0xff5a1e, emissiveIntensity: 1.0 });
  g.add(at(ball(1.35, eye), 2.7, -0.3, 6.0), at(ball(1.35, eye), -2.7, -0.3, 6.0));
  g.add(at(box(9.5, 4.4, 7, BSKIN_D), 0, -4.6, 2.2));
  g.add(at(box(7, 2, 1.4, ZMOUTH), 0, -3.6, 5.6));
  g.add(at(spike(1.2, 3.2, ZTOOTH), 3, -4.2, 6.0), at(spike(1.2, 3.2, ZTOOTH), -3, -4.2, 6.0));
  g.add(at(ball(1.8, BSKIN_D), 6.6, -0.6, 0.4), at(ball(1.8, BSKIN_D), -6.6, -0.6, 0.4));
  return g;
}

function buildBrute() {
  const { root, rig } = humanoid(BRUTE);
  rig.footL.add(boot(BRUTE.boot, BBOOT));
  rig.footR.add(boot(BRUTE.boot, BBOOT));
  rig.head.position.z = 4.5;
  // Bare barrel chest with a belly, a hump of muscle behind the head, a plate on one shoulder and torn trousers.
  rig.torso.add(at(ball(12.5, BSKIN, { sy: 0.85, sz: 0.8 }), 0, 7, 3.6));
  rig.torso.add(at(ball(10, BSKIN, { sx: 1.35, sy: 0.8, sz: 0.9 }), 0, 25, -4.5));
  rig.torso.add(at(ball(4.4, ZBLOOD, { sy: 0.7, sz: 0.25 }), 4.6, 13.5, 12.0, 0, 0, -0.5), at(ball(2.6, ZBLOOD, { sy: 0.7, sz: 0.3 }), -5.6, 18.5, 13.0, 0, 0, 0.4));
  rig.armL.add(at(ball(7.6, BMETAL, { sy: 0.62, flat: true }), 0.5, 2.2, 0));
  rig.armL.add(at(spike(1.4, 4, BMETAL, { flat: true }), 3.5, 5, 0, 0, 0, -0.6));
  rig.hips.add(at(rag(9, 9, 1.8, BPANTS), 0, -1, 10.6));
  for (const shin of [rig.shinL, rig.shinR]) {
    for (const [x, z, rz] of [[-3.6, 3.4, 0.2], [3.6, 3.4, -0.2], [0, -4.6, 0], [-5.4, 0, 0.4], [5.4, 0, -0.4]]) shin.add(at(rag(5, 4.6, 1.8, BPANTS), x, -5.6, z, 0, 0, rz));
  }
  rig.head.add(bruteHead());
  return { root, rig, anchors: handAnchor };
}

// Hunched, arms hanging wide and forward, feet planted apart.
const B_BASE = {
  hips: [0, -1, 0, 0, 0, 0], torso: [0.3, 0, 0], head: [-0.25, 0, 0],
  armL: [-0.3, 0, 0.32], foreL: [-0.4], armR: [-0.3, 0, -0.32], foreR: [-0.4],
  stepL: [1.5, 0], stepR: [-1.5, 0], legL: [0, 0, 0.1], legR: [0, 0, -0.1],
};
const B_IDLE = [
  B_BASE,
  { ...B_BASE, hips: [0, -2, 0, 0, 0, 0], torso: [0.38, 0, 0.03], head: [-0.3, 0, 0.08], armL: [-0.36, 0, 0.38], armR: [-0.26, 0, -0.36] },
];
// Both fists go up and come down together: wind up, top, smash, recover.
const B_ATTACK = [
  { hips: [0, -0.5, -1, 0, 0, 0], torso: [0.05, 0, 0], head: [-0.1, 0, 0], armL: [-1.8, 0, 0.5], foreL: [-0.9], armR: [-1.8, 0, -0.5], foreR: [-0.9], stepL: [2, 0], stepR: [-2, 0], legL: [0, 0, 0.1], legR: [0, 0, -0.1] },
  { hips: [0, 0, -2, 0, 0, 0], torso: [-0.2, 0, 0], head: [-0.3, 0, 0], armL: [-3.0, 0, 0.6], foreL: [-0.7], armR: [-3.0, 0, -0.6], foreR: [-0.7], stepL: [2.5, 0], stepR: [-2.5, 0], legL: [0, 0, 0.1], legR: [0, 0, -0.1] },
  { hips: [0, -5, 3, 0, 0, 0], torso: [0.75, 0, 0], head: [-0.5, 0, 0], armL: [-1.0, 0, 0.15], foreL: [-0.15], armR: [-1.0, 0, -0.15], foreR: [-0.15], stepL: [6, 0], stepR: [-4, 0], legL: [0, 0, 0.1], legR: [0, 0, -0.1] },
  { hips: [0, -2.5, 1.5, 0, 0, 0], torso: [0.5, 0, 0], head: [-0.35, 0, 0], armL: [-0.6, 0, 0.25], foreL: [-0.3], armR: [-0.6, 0, -0.25], foreR: [-0.3], stepL: [3.5, 0], stepR: [-2.5, 0], legL: [0, 0, 0.1], legR: [0, 0, -0.1] },
];
// Topples backwards and ends on its back, belly up, arms flung wide.
const B_DIE = [
  { hips: [0, -3, -2, -0.2, 0, 0.05], torso: [-0.25, 0, 0.08], head: [-0.4, 0, 0.1], armL: [-0.6, 0, 0.9], foreL: [-0.5], armR: [-0.8, 0, -0.9], foreR: [-0.5], stepL: [2, 0], stepR: [-2, 0], legL: [0, 0, 0.1], legR: [0, 0, -0.1] },
  { hips: [0, -9, -2, -0.9, 0, 0], torso: [-0.15, 0, 0], head: [0.2, 0, 0], armL: [-1.3, 0, 0.9], foreL: [-0.4], armR: [-1.5, 0, -0.9], foreR: [-0.4], legL: [-0.3, 0, 0.15], shinL: [0.5], legR: [-0.1, 0, -0.15], shinR: [0.7], footL: [0.3], footR: [0.3] },
  { hips: [0, -12, 4, -1.5, 0, 0], torso: [-0.15, 0, 0], head: [0.1, 0.2, 0], armL: [-0.4, 0, 1.35], foreL: [-0.3], armR: [-0.5, 0, -1.35], foreR: [-0.3], legL: [-0.4, 0, 0.2], shinL: [0.7], legR: [-0.15, 0, -0.2], shinR: [0.4], footL: [0.4], footR: [0.4] },
  { hips: [0, -12.5, 7, -1.5708, 0, 0], torso: [-0.22, 0, 0], head: [-0.5, 0.4, 0], armL: [-0.2, 0, 1.25], foreL: [-0.25], armR: [-0.3, 0, -1.1], foreR: [-0.4], legL: [-0.2, 0, 0.25], shinL: [0.45], legR: [-0.05, 0, -0.25], shinR: [0.2], footL: [0.7], footR: [0.7] },
];

function poseBrute(rig, clip, phase, f) {
  if (clip === 'idle') apply(rig, B_IDLE[f]);
  else if (clip === 'walk') {
    // A heavy stomp: wide stance, the body rolling from foot to foot, the fists swinging low.
    const p = gait(phase, { stride: 7, lift: 3, bob: 2, lean: 0.3, roll: 0.1, sway: 2, twist: 0.12, armL: 0.35, armR: 0.35, armL0: -0.3, armR0: -0.3, armLz: 0.34, armRz: -0.34, elbow: 0.4, headRx: -0.25 });
    p.hips[1] -= 1;
    p.legL = [0, 0, 0.1];
    p.legR = [0, 0, -0.1];
    apply(rig, p);
  } else if (clip === 'attack') apply(rig, B_ATTACK[f]);
  else if (clip === 'die') apply(rig, B_DIE[f]);
}

// ───────────────────────────── zombie_archer ─────────────────────────────

const ASKIN_D = 0x6d8f6c, ACLOAK = 0x3f5a3a, ACLOAK_D = 0x2f4530, ATUNIC = 0x6b5a48, APANTS = 0x3d3a44, AQUIVER = 0x6b4a2e;

const ARCHER = {
  ...ZOMBIE,
  colors: { skin: ZSKIN, shirt: ATUNIC, sleeveL: ACLOAK, sleeveR: ZSKIN, hand: ASKIN_D, pants: APANTS, boot: ZSHOE },
};

/** A cowled zombie with a quiver across its back and a bow in its right hand. */
function buildArcher() {
  const { root, rig } = humanoid(ARCHER);
  rig.footL.add(boot(ARCHER.boot, ZSHOE));
  rig.footR.add(boot(ARCHER.boot, ZSHOE));
  rig.head.add(zombieHead());
  // Hood: a dark cowl tipped back off the face, a mantle over the shoulders and a cape of rags down the back.
  rig.head.add(at(cap(10.4, ACLOAK, { theta: 0.6, sy: 1.02 }), 0, 0.8, -1.6, -0.55));
  rig.head.add(at(ball(3.4, ACLOAK_D, { sy: 0.8 }), 0, 8.6, -7.6, -0.5));
  rig.torso.add(at(ball(9.8, ACLOAK, { sy: 0.5, sz: 0.92 }), 0, 12.2, -1.2));
  for (const [x, len, rz] of [[-5, 13, 0.16], [0, 15, 0], [5, 12.5, -0.16]]) rig.torso.add(at(rag(5, len, 1.6, ACLOAK_D), x, 11, -5.6, 0.1, 0, rz));
  // Quiver, with the fletchings showing over the right shoulder.
  const quiver = group(at(cyl(2.7, 2.3, 13, AQUIVER, { seg: 8 }), 0, 0, 0));
  quiver.add(at(box(0.9, 6, 3.2, 0xd83a2e), -1.3, 8.5, 0), at(box(0.9, 6, 3.2, 0xf0e8d2), 1.3, 9, 0.4), at(box(0.9, 5.5, 3.2, 0xd83a2e), 0, 8.2, -1.3));
  rig.torso.add(at(quiver, -4.5, 8.5, -6.8, 0.15, 0, 0.5));
  // The bow is part of the archer: the grip function turns it in the hand for every frame.
  const model = bow();
  model.scale.setScalar(0.85);
  const pivot = new THREE.Group();
  pivot.add(model);
  rig.handR.add(pivot);
  rig.bowPivot = pivot;
  return { root, rig, anchors: handAnchor };
}

// The bow arm hangs at its side, the left hand is half raised.
const A_BASE = {
  hips: [0, -1.2, 0, 0, 0, 0], torso: [0.22, 0, 0.05], head: [-0.1, 0, 0.18],
  armL: [-0.5, 0, 0.16], foreL: [-0.6], armR: [-0.25, 0, -0.2], foreR: [-0.3],
  stepL: [1.5, 0], stepR: [-1.5, 0],
};
const A_IDLE = [
  A_BASE,
  { ...A_BASE, hips: [0, -1.9, 0, 0, 0, 0], torso: [0.3, 0, -0.03], head: [-0.04, 0.1, 0.28], armL: [-0.42, 0, 0.2], foreL: [-0.7] },
];
// Archery, as the survivor's: raise, draw, loose, lower.
const A_ATTACK = [
  { hips: [0, -1.4, 0, 0, 0.25, 0], torso: [0.1, 0.45, 0], head: [-0.05, -0.3, 0.1], armR: [-1.35, 0, -0.45], foreR: [-0.15], armL: [-0.9, 0, -0.3], foreL: [-1.5], stepL: [2, 0], stepR: [-2, 0] },
  { hips: [0, -1.8, 0, 0, 0.3, 0], torso: [0.08, 0.6, 0], head: [-0.05, -0.45, 0.1], armR: [-1.5, 0, -0.6], foreR: [-0.05], armL: [-1.25, 0, -0.75], foreL: [-2.1], stepL: [2.5, 0], stepR: [-2.5, 0] },
  { hips: [0, -1.6, 0, 0, 0.3, 0], torso: [0.08, 0.6, 0], head: [-0.05, -0.45, 0.1], armR: [-1.5, 0, -0.6], foreR: [-0.05], armL: [-0.9, 0, -1.0], foreL: [-1.6], stepL: [2.5, 0], stepR: [-2.5, 0] },
  { ...A_BASE, hips: [0, -1.4, 0, 0, 0.15, 0], torso: [0.2, 0.3, 0], armR: [-0.8, 0, -0.3], foreR: [-0.4] },
];

function poseArcher(rig, clip, phase, f, dir = 0) {
  if (clip === 'idle') apply(rig, A_IDLE[f]);
  else if (clip === 'walk') apply(rig, gait(phase, { stride: 5.5, lift: 1.9, bob: 1.3, lean: 0.26, roll: 0.1, sway: 1.2, twist: 0.1, armL: 0.25, armR: 0.12, armL0: -0.5, armR0: -0.25, elbow: 0.6, elbowR: 0.3, headRx: -0.1, headRz: 0.14 }));
  else if (clip === 'attack') apply(rig, A_ATTACK[f]);
  else if (clip === 'die') apply(rig, Z_DIE[f]);
  rig.bowPivot.visible = clip !== 'die'; // the dead drop what they held
  gripSurvivorTool(rig, rig.bowPivot, clip, f, 'bow', dir);
}

// ───────────────────────────── zombie_leader ─────────────────────────────

const LSKIN = 0x8a9a8f, LSKIN_D = 0x6b7a70, LROBE = 0x7350a0, LROBE_D = 0x4a2f66, LBONE = 0xece4d0, LGLOW = 0xb06cff, LPOLE = 0x4c2f1c;

const LEADER = {
  hipY: 21, pelvisY: -1, pelvisR: 8.6, pelvisH: 6, hipW: 5.2,
  thigh: 9, shin: 9, sole: 1.8, legR: 4.3, shinR: 3.9,
  boot: { w: 8.4, h: 5, d: 12.5, z: 2, sole: 1.8 },
  waist: 2.4, torsoH: 18.5, chestR: 11.5, waistR: 8.6, depth: 0.72, belt: 0x2a221c, beltH: 2.6,
  shoulderY: 16, shoulderW: 11.5, upper: 9.5, fore: 10, armR: 3.9, foreR: 3.5, handR: 4.5,
  headY: 25,
  colors: { skin: LSKIN, shirt: LROBE, pants: LROBE_D, boot: 0x241c2a },
};

/** Gaunt grey head with eyes lit by the rifts, and a crown of bone whose side spikes have grown into horns. */
function leaderHead() {
  const g = group();
  g.add(ball(8.6, LSKIN, { sy: 0.98, seg: 16 }));
  g.add(at(box(12.5, 2.6, 3.4, LSKIN_D), 0, 1.6, 6.8));
  const eye = mat(0xffffff, { emissive: LGLOW, emissiveIntensity: 1.3 });
  g.add(at(ball(1.7, eye), 3.3, -0.7, 7.7), at(ball(1.7, eye), -3.3, -0.7, 7.7));
  g.add(at(box(6.4, 3.4, 1.8, ZMOUTH), 0, -5.0, 6.4));
  g.add(at(box(1.4, 1.6, 0.9, ZTOOTH), 1.5, -4.0, 7.3), at(box(1.4, 1.6, 0.9, ZTOOTH), -1.6, -4.0, 7.3), at(box(1.4, 1.4, 0.9, ZTOOTH), 0, -6.2, 7.2));
  const band = ring(8.9, 1.4, LBONE, { tilt: 0.08 });
  band.position.set(0, 3.2, 0);
  g.add(band);
  for (const [x, z, h] of [[0, 8.2, 6], [4.6, 6.6, 4.6], [-4.6, 6.6, 4.6], [0, -8.2, 5]]) g.add(at(spike(1.5, h, LBONE), x, 4, z));
  g.add(at(spike(2, 11, LBONE), 8.6, 3.5, -0.5, 0, 0, -0.75), at(spike(2, 11, LBONE), -8.6, 3.5, -0.5, 0, 0, 0.75));
  return g;
}

/** Tall, robed, with a standard on its back: a pole carrying a ragged banner and a shard of rift light. */
function buildLeader() {
  const { root, rig } = humanoid(LEADER);
  rig.footL.add(boot(LEADER.boot, 0x241c2a));
  rig.footR.add(boot(LEADER.boot, 0x241c2a));
  // Robe: strips hanging from the belt all round, and a mantle over the shoulders with a ragged edge.
  for (const [x, z, rz] of [[-5, 4.6, 0.2], [5, 4.6, -0.2], [0, 5.4, 0], [-5, -4.4, 0.2], [5, -4.4, -0.2], [0, -5.2, 0], [-7.6, 0, 0.45], [7.6, 0, -0.45]]) {
    rig.hips.add(at(rag(4.6, 13, 1.7, LROBE_D), x, 3, z, 0, 0, rz));
  }
  rig.torso.add(at(ball(13, LROBE, { sy: 0.42, sz: 0.95 }), 0, 16.4, -0.6));
  for (const [x, z, rz] of [[-7, 4, 0.3], [7, 4, -0.3], [0, 6, 0], [-7, -4, 0.3], [7, -4, -0.3], [0, -6, 0]]) {
    rig.torso.add(at(rag(4.4, 6.5, 1.6, LROBE_D), x, 15, z, 0, 0, rz));
  }
  const pole = group(at(cyl(1.2, 1.2, 46, LPOLE, { seg: 6 }), 0, 23, 0));
  pole.add(at(box(13, 15, 1, LROBE), 7, 37.5, 0));
  for (const [x, len] of [[3, 5], [7, 7], [11, 4.5]]) pole.add(at(rag(4, len, 1, LROBE_D), x, 30, 0));
  pole.add(at(ball(2.7, mat(0xffffff, { emissive: LGLOW, emissiveIntensity: 1.4 }), { sy: 1.7, seg: 10 }), 0, 49, 0));
  rig.torso.add(at(pole, 0, 4, -7.6, -0.12, 0, 0));
  rig.head.add(leaderHead());
  return { root, rig, anchors: handAnchor };
}

// Upright and deliberate, the hands held out before it.
const L_BASE = {
  hips: [0, -1, 0, 0, 0, 0], torso: [0.16, 0, 0], head: [-0.1, 0, 0],
  armL: [-0.5, 0, 0.3], foreL: [-0.7], armR: [-0.7, 0, -0.3], foreR: [-0.9],
  stepL: [1.5, 0], stepR: [-1.5, 0],
};
const L_IDLE = [
  L_BASE,
  { ...L_BASE, hips: [0, -1.8, 0, 0, 0, 0], torso: [0.22, 0, 0.03], head: [-0.05, 0, 0.08], armL: [-0.6, 0, 0.34], foreL: [-0.8], armR: [-0.8, 0, -0.34], foreR: [-1.0] },
];
// One arm goes up, the claw rakes down, the body follows, it straightens.
const L_ATTACK = [
  { hips: [0, -0.5, -1.5, 0, -0.2, 0], torso: [-0.1, -0.3, 0], head: [-0.2, 0.3, 0], armR: [-2.9, 0, -0.5], foreR: [-0.8], armL: [-0.6, 0, 0.3], foreL: [-0.6], stepL: [2.5, 0], stepR: [-2.5, 0] },
  { hips: [0, -3, 4, 0, 0.1, 0], torso: [0.5, 0.25, 0], head: [-0.4, -0.2, 0], armR: [-1.3, 0, -0.1], foreR: [-0.15], armL: [0.2, 0, 0.3], foreL: [-0.4], stepL: [6, 0], stepR: [-4, 0] },
  { hips: [0, -3.5, 5, 0, 0.15, 0], torso: [0.62, 0.3, 0], head: [-0.45, -0.25, 0], armR: [-0.6, 0, 0.2], foreR: [-0.3], armL: [0.4, 0, 0.3], foreL: [-0.4], stepL: [6.5, 0], stepR: [-4.5, 0] },
  { ...L_BASE, hips: [0, -1.6, 1.5, 0, 0, 0] },
];
// Topples backwards and ends on its back, arms flung wide.
const L_DIE = [
  { hips: [0, -4, -2, -0.2, 0, 0.05], torso: [-0.25, 0, 0.08], head: [-0.4, 0, 0.1], armL: [-0.6, 0, 0.9], foreL: [-0.5], armR: [-0.8, 0, -0.9], foreR: [-0.5], stepL: [2, 0], stepR: [-2, 0] },
  { hips: [0, -10, -2, -0.9, 0, 0], torso: [-0.15, 0, 0], head: [0.2, 0, 0], armL: [-1.3, 0, 0.9], foreL: [-0.4], armR: [-1.5, 0, -0.9], foreR: [-0.4], legL: [-0.3, 0, 0.15], shinL: [0.5], legR: [-0.1, 0, -0.15], shinR: [0.7], footL: [0.3], footR: [0.3] },
  { hips: [0, -13.5, 3, -1.5, 0, 0], torso: [-0.15, 0, 0], head: [0.1, 0.2, 0], armL: [-0.4, 0, 1.35], foreL: [-0.3], armR: [-0.5, 0, -1.35], foreR: [-0.3], legL: [-0.4, 0, 0.2], shinL: [0.7], legR: [-0.15, 0, -0.2], shinR: [0.45], footL: [0.4], footR: [0.4] },
  { hips: [0, -14.5, 6, -1.5708, 0, 0], torso: [-0.22, 0, 0], head: [-0.5, 0.4, 0], armL: [-0.2, 0, 1.25], foreL: [-0.25], armR: [-0.3, 0, -1.1], foreR: [-0.4], legL: [-0.2, 0, 0.25], shinL: [0.45], legR: [-0.05, 0, -0.25], shinR: [0.2], footL: [0.7], footR: [0.7] },
];

function poseLeader(rig, clip, phase, f) {
  if (clip === 'idle') apply(rig, L_IDLE[f]);
  else if (clip === 'walk') apply(rig, gait(phase, { stride: 6.5, lift: 2.4, bob: 1.6, lean: 0.18, roll: 0.07, sway: 1.6, twist: 0.1, armL: 0.3, armR: 0.3, armL0: -0.5, armR0: -0.7, armLz: 0.3, armRz: -0.3, elbow: 0.7, elbowR: 0.9, headRx: -0.1 }));
  else if (clip === 'attack') apply(rig, L_ATTACK[f]);
  else if (clip === 'die') apply(rig, L_DIE[f]);
}

// ───────────────────────────── zombie_guard ─────────────────────────────

const GARMOR = 0xa3acb6, GARMOR_D = 0x646d78, GSHIELD = 0x8f5b38, GSHIELD_D = 0x6b4229, GSTRAP = 0x3d2c20;

const GUARD = {
  ...ZOMBIE,
  hipY: 16, chestR: 8.8, waistR: 7.2, shoulderW: 8.8, armR: 3.2, foreR: 2.8, handR: 3.3,
  colors: { skin: ZSKIN, shirt: GARMOR, sleeveL: ZSKIN, sleeveR: ZSKIN, hand: ZSKIN_D, pants: ZPANTS, boot: ZSHOE },
};

/** A dented kettle helm with a nasal bar and a spike, over the zombie's own face. */
function guardHead() {
  const g = zombieHead();
  g.add(at(cap(9.9, GARMOR, { theta: 0.5 }), 0, 0.9, 0));
  g.add(at(ring(9.9, 1.1, GARMOR_D), 0, 0.7, 0));
  g.add(at(box(1.7, 5.4, 1.5, GARMOR_D), 0, -1.6, 8.7));
  g.add(at(spike(1.7, 4.2, GARMOR_D), 0, 9.4, 0));
  return g;
}

/** A round shield with an iron rim, a boss and a cross brace. Its face is +Y. */
function shield() {
  const g = group(at(cyl(9, 9, 1.6, GSHIELD, { seg: 14 }), 0, 0, 0));
  const rim = new THREE.Group(); // the ring lies flat (axis +Y) like the board
  rim.add(ring(9, 1.1, GARMOR));
  g.add(at(rim, 0, 0, 0, Math.PI / 2, 0, 0));
  g.add(at(box(1.4, 0.8, 17, GSHIELD_D), 0, 0.9, 0), at(box(17, 0.8, 1.4, GSHIELD_D), 0, 0.9, 0));
  g.add(at(ball(2.8, GARMOR, { sy: 0.7 }), 0, 1.3, 0));
  return g;
}
// How far the shield is turned from "flat against the outside of the forearm" toward "facing ahead" (rad).
const SHIELD_TURN = -2.18;

/** In plate from helm to knee: a gorget, a belt, a skirt of tassets, a pauldron on each shoulder, shield and axe. */
function buildGuard() {
  const { root, rig } = humanoid(GUARD);
  rig.footL.add(boot(GUARD.boot, ZSHOE));
  rig.footR.add(boot(GUARD.boot, ZSHOE));
  rig.head.add(guardHead());
  rig.torso.add(at(ball(9.6, GARMOR_D, { sy: 0.4, sz: 0.8 }), 0, 12.6, 0));
  const belt = at(ring(7.5, 1.3, GSTRAP), 0, 1.4, 0);
  belt.scale.y = 0.74; // the ring's own Y is the body's front-to-back once it lies flat
  rig.torso.add(belt);
  rig.torso.add(at(box(3, 3, 1.2, GARMOR), 0, 1.4, 5.6));
  for (const [x, z, rz] of [[-4.6, 4.4, 0.22], [4.6, 4.4, -0.22], [0, 5, 0], [-4.4, -4.4, 0.22], [4.4, -4.4, -0.22], [0, -5, 0], [-7, 0, 0.5], [7, 0, -0.5]]) {
    rig.hips.add(at(rag(4.4, 7, 1.5, GARMOR_D), x, 2.6, z, 0, 0, rz));
  }
  for (const arm of [rig.armL, rig.armR]) arm.add(at(ball(5.4, GARMOR, { sy: 0.66, flat: true }), 0, 1.6, 0));
  rig.armR.add(at(spike(1.3, 3.6, GARMOR_D, { flat: true }), -2.6, 4.4, 0, 0, 0, 0.5));
  // The shield is strapped to the left forearm; with the arm reaching forward it faces ahead and out.
  rig.foreL.add(at(shield(), 4.2, -4.2, 0, 0, 0, SHIELD_TURN));
  // The axe is part of the guard: the grip function turns it in the hand for every frame.
  const model = axe();
  model.scale.setScalar(0.85);
  const pivot = new THREE.Group();
  pivot.add(model);
  rig.handR.add(pivot);
  rig.axePivot = pivot;
  return { root, rig, anchors: handAnchor };
}

// Upright behind the shield, the axe arm cocked back.
const G_BASE = {
  hips: [0, -1, 0, 0, 0, 0], torso: [0.16, 0, 0.04], head: [-0.08, 0, 0.1],
  armL: [-1.2, 0, 0.1], foreL: [-0.45], armR: [-0.5, 0, -0.2], foreR: [-0.9],
  stepL: [1.5, 0], stepR: [-1.5, 0],
};
const G_IDLE = [
  G_BASE,
  { ...G_BASE, hips: [0, -1.7, 0, 0, 0, 0], torso: [0.22, 0, -0.03], head: [-0.02, 0.08, 0.16], armR: [-0.42, 0, -0.24] },
];
// The axe comes over the top while the shield swings out to the side.
const G_ATTACK = [
  { hips: [0, -0.5, -1.5, 0, -0.2, 0], torso: [-0.12, -0.3, 0], head: [-0.2, 0.25, 0.05], armL: [-1.0, 0, 0.5], foreL: [-0.8], armR: [-2.9, 0, -0.5], foreR: [-0.9], stepL: [2, 0], stepR: [-2, 0] },
  { hips: [0, -2.5, 3, 0, 0.15, 0], torso: [0.45, 0.3, 0], head: [-0.35, -0.2, 0.05], armL: [-0.9, 0, 0.7], foreL: [-0.6], armR: [-1.3, 0, -0.1], foreR: [-0.15], stepL: [5, 0], stepR: [-3.5, 0] },
  { hips: [0, -3, 4, 0, 0.2, 0], torso: [0.55, 0.35, 0], head: [-0.4, -0.25, 0.05], armL: [-0.7, 0, 0.75], foreL: [-0.5], armR: [-0.6, 0, 0.2], foreR: [-0.3], stepL: [5.5, 0], stepR: [-4, 0] },
  { ...G_BASE, hips: [0, -1.6, 1, 0, 0, 0] },
];

function poseGuard(rig, clip, phase, f, dir = 0) {
  if (clip === 'idle') apply(rig, G_IDLE[f]);
  else if (clip === 'walk') {
    // A stiff march: the shield arm held out before it, the axe arm swinging low.
    const p = gait(phase, { stride: 5, lift: 2, bob: 1.2, lean: 0.16, roll: 0.06, sway: 0.9, twist: 0.08, armL: 0.08, armR: 0.22, armL0: -1.2, armR0: -0.55, elbow: 0.45, elbowR: 0.75, headRx: -0.08, headRz: 0.06 });
    p.hips[1] -= 0.8;
    apply(rig, p);
  } else if (clip === 'attack') apply(rig, G_ATTACK[f]);
  else if (clip === 'die') apply(rig, Z_DIE[f]);
  gripSurvivorTool(rig, rig.axePivot, clip, f, 'axe', dir);
}

// ───────────────────────────── zombie_healer ─────────────────────────────

const HROBE = 0x2f6f62, HROBE_D = 0x1f4b44, HMASK = 0xece4d0, HGLOW = 0x6dffa0, HSTAFF = 0x5c4832;

const HEALER = {
  ...ZOMBIE,
  hipY: 16.5, chestR: 7.8, waistR: 6.3, shoulderW: 7.8, armR: 2.7, foreR: 2.4, handR: 3,
  colors: { skin: ZSKIN, shirt: HROBE, sleeveL: HROBE, sleeveR: HROBE, hand: ZSKIN_D, pants: HROBE_D, boot: 0x1c2422 },
};

/** A bone mask with hollow eyes that glow green, under a deep hood whose rim shades the brow. */
function healerHead() {
  const g = group();
  g.add(ball(9, ZSKIN, { sy: 0.95, seg: 16 }));
  g.add(at(box(12.5, 11, 2, HMASK), 0, -1.2, 7.9));
  g.add(at(box(3.4, 3, 1.2, 0x141a18), 3.3, -0.4, 8.9), at(box(3.4, 3, 1.2, 0x141a18), -3.3, -0.4, 8.9));
  const eye = mat(0xffffff, { emissive: HGLOW, emissiveIntensity: 1.3 });
  g.add(at(ball(1.2, eye), 3.3, -0.4, 9.2), at(ball(1.2, eye), -3.3, -0.4, 9.2));
  g.add(at(box(5.4, 1.2, 1.2, 0x141a18), 0, -4.4, 9.0));
  for (const x of [-1.8, 0, 1.8]) g.add(at(box(0.9, 2, 0.9, HMASK), x, -5.4, 9.3));
  g.add(at(cap(10.6, HROBE, { theta: 0.62, sy: 1.04 }), 0, 0.6, -1.0, -0.35));
  g.add(at(ball(3.6, HROBE_D, { sy: 0.8 }), 0, 8.6, -8.2, -0.35));
  return g;
}

/** Robed and hooded, with a staff whose head is a claw of bone around a shard of green light. */
function buildHealer() {
  const { root, rig } = humanoid(HEALER);
  rig.footL.add(boot(HEALER.boot, 0x1c2422));
  rig.footR.add(boot(HEALER.boot, 0x1c2422));
  rig.head.add(healerHead());
  for (const [x, z, rz] of [[-4.4, 4.2, 0.2], [4.4, 4.2, -0.2], [0, 4.8, 0], [-4.4, -4, 0.2], [4.4, -4, -0.2], [0, -4.6, 0], [-6.6, 0, 0.45], [6.6, 0, -0.45]]) {
    rig.hips.add(at(rag(4.2, 12, 1.6, HROBE_D), x, 3, z, 0, 0, rz));
  }
  rig.torso.add(at(ball(10, HROBE, { sy: 0.45, sz: 0.9 }), 0, 12, -0.8));
  for (const [x, z, rz] of [[-5.6, 3.4, 0.3], [5.6, 3.4, -0.3], [0, 4.8, 0], [-5.6, -3.4, 0.3], [5.6, -3.4, -0.3], [0, -4.8, 0]]) {
    rig.torso.add(at(rag(3.8, 6, 1.5, HROBE_D), x, 11.4, z, 0, 0, rz));
  }
  for (const [x, y] of [[-3.4, 9.6], [0, 8.2], [3.4, 9.6]]) rig.torso.add(at(ball(1.3, HMASK, { sy: 1.5 }), x, y, 5.2));
  const staff = group(at(cyl(1.1, 1.1, 40, HSTAFF, { seg: 6 }), 0, 14, 0));
  for (const a of [0, 2.1, 4.2]) staff.add(at(spike(1, 5, HMASK), Math.cos(a) * 2, 34.5, Math.sin(a) * 2));
  staff.add(at(ball(3, mat(0xffffff, { emissive: HGLOW, emissiveIntensity: 1.5 }), { seg: 10 }), 0, 37, 0));
  const pivot = new THREE.Group();
  pivot.add(staff);
  rig.handR.add(pivot);
  rig.staffPivot = pivot;
  return { root, rig, anchors: handAnchor };
}

// Stooped a little, the staff held upright before it.
const H_BASE = {
  hips: [0, -1, 0, 0, 0, 0], torso: [0.2, 0, 0.04], head: [-0.08, 0, 0.12],
  armL: [-0.5, 0, 0.25], foreL: [-0.8], armR: [-0.9, 0, -0.2], foreR: [-0.7],
  stepL: [1.5, 0], stepR: [-1.5, 0],
};
const H_IDLE = [
  H_BASE,
  { ...H_BASE, hips: [0, -1.8, 0, 0, 0, 0], torso: [0.28, 0, -0.03], head: [-0.02, 0.1, 0.2] },
];
// A cast: both arms go up with the staff, then sweep down as the mend goes out.
const H_ATTACK = [
  { hips: [0, 0, -0.5, 0, 0, 0], torso: [-0.1, 0, 0], head: [-0.3, 0, 0], armL: [-2.0, 0, 0.5], foreL: [-0.6], armR: [-2.1, 0, -0.3], foreR: [-0.5], stepL: [1.5, 0], stepR: [-1.5, 0] },
  { hips: [0, 0.6, -1, 0, 0, 0], torso: [-0.22, 0, 0], head: [-0.4, 0, 0], armL: [-2.7, 0, 0.6], foreL: [-0.4], armR: [-2.8, 0, -0.35], foreR: [-0.3], stepL: [1.5, 0], stepR: [-1.5, 0] },
  { hips: [0, -2, 1, 0, 0, 0], torso: [0.4, 0, 0], head: [-0.2, 0, 0], armL: [-1.3, 0, 0.3], foreL: [-0.3], armR: [-1.5, 0, -0.2], foreR: [-0.4], stepL: [2.5, 0], stepR: [-2, 0] },
  { ...H_BASE, hips: [0, -1.5, 0.5, 0, 0, 0] },
];

// The staff stands upright, leaning a little forward, whichever way the mender faces.
const STAFF_PITCH = 1.35;

function poseHealer(rig, clip, phase, f, dir = 0) {
  if (clip === 'idle') apply(rig, H_IDLE[f]);
  else if (clip === 'walk') apply(rig, gait(phase, { stride: 4.2, lift: 1.5, bob: 1.1, lean: 0.2, roll: 0.07, sway: 1, twist: 0.06, armL: 0.2, armR: 0.1, armL0: -0.5, armR0: -0.9, elbow: 0.8, elbowR: 0.7, headRx: -0.08, headRz: 0.08 }));
  else if (clip === 'attack') apply(rig, H_ATTACK[f]);
  else if (clip === 'die') apply(rig, Z_DIE[f]);
  gripSurvivorTool(rig, rig.staffPivot, clip, f, 'staff', dir, STAFF_PITCH);
}

// ───────────────────────────── zombie_ghost ─────────────────────────────

const GSHROUD = 0xa9cfe2, GSHROUD_D = 0x7399b4, GCAVITY = 0x0f1620, GEYE = 0x9ff0ff, GCLAW = 0xe6f0f6;

const GHOST = {
  ...ZOMBIE,
  hipY: 17, pelvisR: 6.6, chestR: 7.4, waistR: 6, shoulderW: 7.6, upper: 7.5, fore: 8, armR: 2.3, foreR: 2, handR: 2.8,
  colors: { skin: GSHROUD, shirt: GSHROUD, sleeveL: GSHROUD, sleeveR: GSHROUD, hand: GCLAW, pants: GSHROUD, boot: GSHROUD },
};

/** A pointed cowl with a black hollow where the face should be, and two cold eyes in it. */
function ghostHead() {
  const g = group();
  g.add(ball(8.4, GSHROUD, { seg: 16 }));
  g.add(at(ball(6.4, GCAVITY, { sz: 0.5 }), 0, -1.2, 5.4));
  const eye = mat(0xffffff, { emissive: GEYE, emissiveIntensity: 1.4 });
  g.add(at(ball(1.5, eye), 2.7, -1.0, 8.0), at(ball(1.5, eye), -2.7, -1.0, 8.0));
  g.add(at(spike(5.6, 9, GSHROUD), 0, 4.5, -4.6, -1.0, 0, 0)); // the peak of the cowl, swept back
  return g;
}

/** No legs: a shroud that tapers from the hips to a tail of wisps, hung from a pivot so it can sway. */
function buildGhost() {
  const { root, rig } = humanoid(GHOST);
  rig.legL.visible = false;
  rig.legR.visible = false;
  rig.head.add(ghostHead());
  rig.torso.add(at(ball(9.6, GSHROUD, { sy: 0.45, sz: 0.9 }), 0, 12, -0.6));
  for (const [x, z, rz] of [[-5, 3.2, 0.3], [5, 3.2, -0.3], [0, 4.4, 0], [-5, -3.2, 0.3], [5, -3.2, -0.3], [0, -4.4, 0]]) {
    rig.torso.add(at(rag(3.6, 6.5, 1.4, GSHROUD_D), x, 11.4, z, 0, 0, rz));
  }
  const tail = new THREE.Group();
  tail.position.set(0, 1, 0);
  tail.add(at(cyl(6.9, 2.2, 12, GSHROUD, { seg: 10 }), 0, -6, 0));
  for (const [x, z, len, rz] of [[-3, 1.6, 6, 0.2], [0, 2.2, 7.5, 0], [3, 1.6, 6, -0.2], [-2.4, -1.8, 7, 0.15], [2.4, -1.8, 6.5, -0.15]]) {
    tail.add(at(rag(3, len, 1.3, GSHROUD_D), x, -10.5, z, 0, 0, rz));
  }
  rig.hips.add(tail);
  rig.tail = tail;
  for (const hand of [rig.handL, rig.handR]) {
    for (const [x, z] of [[-1.5, 0.6], [0, 1.2], [1.5, 0.6]]) hand.add(at(spike(0.9, 3.6, GCLAW), x, -1.6, z, Math.PI, 0, 0));
  }
  return { root, rig, anchors: handAnchor };
}

// It does not walk: it drifts a little above the ground, the arms reaching.
const W_BASE = {
  hips: [0, 1.5, 0, 0, 0, 0], torso: [0.3, 0, 0], head: [-0.2, 0, 0.1],
  armL: [-1.3, 0, 0.2], foreL: [-0.5], armR: [-1.15, 0, -0.2], foreR: [-0.6],
  tail: [0.3, 0],
};
const W_IDLE = [
  W_BASE,
  { ...W_BASE, hips: [0, 2.6, 0, 0, 0, 0], torso: [0.36, 0, -0.04], head: [-0.14, 0.1, 0.2], tail: [0.22, 0.08] },
];
// The arms sweep down and through, the body lunging on its tail.
const W_ATTACK = [
  { hips: [0, 2.5, -1.5, 0, 0, 0], torso: [-0.1, 0, 0], head: [-0.3, 0, 0.1], armL: [-2.6, 0, 0.5], foreL: [-0.7], armR: [-2.4, 0, -0.5], foreR: [-0.8], tail: [0.5, 0] },
  { hips: [0, 0.5, 3, 0, 0, 0], torso: [0.6, 0, 0], head: [-0.4, 0, 0.1], armL: [-1.3, 0, 0.1], foreL: [-0.15], armR: [-1.2, 0, -0.1], foreR: [-0.2], tail: [-0.1, 0] },
  { hips: [0, 0, 4, 0, 0, 0], torso: [0.7, 0, 0], head: [-0.45, 0, 0.1], armL: [-0.6, 0, -0.25], foreL: [-0.3], armR: [-0.55, 0, 0.25], foreR: [-0.3], tail: [-0.2, 0] },
  { ...W_BASE, hips: [0, 1.2, 1, 0, 0, 0], tail: [0.2, 0] },
];
// It unravels: thrown back, then sinking into the ground as the shroud folds up.
const W_DIE = [
  { hips: [0, 3, -1, -0.2, 0, 0.05], torso: [-0.35, 0, 0.08], head: [-0.5, 0, 0.15], armL: [-0.7, 0, 1.0], foreL: [-0.5], armR: [-1.0, 0, -1.1], foreR: [-0.6], tail: [0.6, 0] },
  { hips: [0, -3, -1, -0.3, 0, 0.04], torso: [-0.2, 0, 0], head: [0.2, 0, 0.1], armL: [-1.4, 0, 0.9], foreL: [-0.4], armR: [-1.6, 0, -0.9], foreR: [-0.4], tail: [-0.5, 0] },
  { hips: [0, -9, 0, 0.1, 0, 0], torso: [0.3, 0, 0], head: [0.3, 0, 0], armL: [-0.5, 0, 1.2], foreL: [-0.3], armR: [-0.6, 0, -1.2], foreR: [-0.3], tail: [-1.1, 0] },
  { hips: [0, -13, 0, 0.2, 0, 0], torso: [0.5, 0, 0], head: [0.4, 0, 0], armL: [-0.3, 0, 1.3], foreL: [-0.2], armR: [-0.4, 0, -1.3], foreR: [-0.2], tail: [-1.4, 0] },
];

function poseGhost(rig, clip, phase, f) {
  if (clip === 'idle') apply(rig, W_IDLE[f]);
  else if (clip === 'walk') {
    // A drift: the body bobs, the arms reach and the tail sways behind it.
    const a = phase * TAU;
    apply(rig, {
      ...W_BASE, hips: [0, 1.8 + 1.3 * Math.sin(a), 0, 0, 0, 0], torso: [0.34 + 0.04 * Math.cos(a), 0, 0.03 * Math.sin(a)], head: [-0.2, 0, 0.1 + 0.08 * Math.sin(a)],
      armL: [-1.3 + 0.1 * Math.sin(a), 0, 0.2], armR: [-1.15 - 0.1 * Math.sin(a), 0, -0.2], tail: [0.32 + 0.14 * Math.sin(a), 0.1 * Math.cos(a)],
    });
  } else if (clip === 'attack') apply(rig, W_ATTACK[f]);
  else if (clip === 'die') apply(rig, W_DIE[f]);
}

// ───────────────────────────── tools in the survivor's hand ─────────────────────────────

// The held tool is baked into every frame as a layer over the body, so its angle, foreshortening and overlap with
// the hand and body come from the same 3D pose as the arm. `kind` is the tool kind from the game's item table.
const HELD = [
  { name: 'axe', kind: 'axe', build: axe },
  { name: 'axe_iron', kind: 'axe', build: axeIron },
  { name: 'pick', kind: 'pick', build: pick },
  { name: 'pick_iron', kind: 'pick', build: pickIron },
  { name: 'spear', kind: 'weapon', build: spear },
  { name: 'torch', kind: 'light', build: torch },
  { name: 'bow', kind: 'bow', build: bow },
].map((h) => ({ ...h, scale: 0.85 })).concat([
  // The fishing rod is longer than the survivor's frame: its layer is framed on its own (`loose`), it is only held
  // while standing, walking and casting (`clips`), it carries the tip's position (`tip`), and it lives on the second
  // atlas page so that the first keeps its layout.
  { name: 'rod', kind: 'rod', build: rod, scale: 0.85, page: 1, loose: true, tip: true, clips: ['idle', 'walk', 'attack'] },
  // The paddle is carried to the shore and while rafting: it is never swung, so it has no work or attack frames.
  { name: 'paddle', kind: 'raft', build: paddle, scale: 0.85, page: 1, loose: true, clips: ['idle', 'walk'] },
]);

/**
 * Per facing `d`: `[abduction, outward yaw]` of the right arm (rad) while it works or strikes. The facings that look
 * toward the camera get the arm swung out to the side; the others keep the plain sagittal swing.
 */
const SWING_OUT = [[0, 0], [0, 0], [0, 0], [0.2, 0.6], [0, 0], [0, 0], [0, 0], [0, 0]];
/** Per facing: how far the right arm is held out to the side (rad) while carrying a tool, so it sits beside the body. */
const CARRY_OUT = [0, 0, 0.35, 0.5, 0, 0, 0, 0];
/** Per facing: how far the bow arm is held out to the side (rad) while shooting, so the bow clears the body. */
const SHOOT_OUT = [0, 0, 0, 0, 0, 0, 0.8, 0.8];

const GRIP_RIGID = Math.PI - 0.15; // shaft along the forearm, turned a little toward the palm side
// Roll about the shaft that puts the blade in the plane of the swing, on the leading side: when the tool is raised
// the edge faces up and forward, and at the bottom of the stroke it faces down.
const GRIP_ROLL = -Math.PI / 2;
const _rollQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), GRIP_ROLL);
const CARRY_PITCH = 1.19; // rad above the horizon: carried upright, leaning a little forward
// Facing right-down the right hand is in front of the chest, so the tool is carried lower and pointing ahead
// instead of standing in front of the face.
const CARRY_PITCH_BY_DIR = [CARRY_PITCH, CARRY_PITCH, 0.6, CARRY_PITCH, CARRY_PITCH, CARRY_PITCH, CARRY_PITCH, CARRY_PITCH];
const SPEAR_CARRY_PITCH = 0.66; // the spear is carried tip-up at a slant and levelled for the thrust
const ROD_CAST = [1.0, 0.45, 0.3, 0.62]; // the rod over the four frames of a cast: wound up, cast forward, line out, settling
const BOW_AIM = Math.PI / 2; // the bow held upright to shoot

const _rootQ = new THREE.Quaternion();
const _handQ = new THREE.Quaternion();
const _aimQ = new THREE.Quaternion();
const _basis = new THREE.Matrix4();
const _dir = new THREE.Vector3();
const _blade = new THREE.Vector3();
const _side = new THREE.Vector3();

/**
 * Pose the tool pivot (a child of the right hand) for one frame.
 *   work, and attack with anything but a spear: gripped in the fist, so the tool swings with the arm.
 *   everything else: the shaft points at a fixed pitch straight ahead of the character, however the arm and torso
 *   move, with the blade (the tool's +X) leading toward the front.
 */
function gripSurvivorTool(rig, pivot, clip, frame, kind, dir = 0, held = null) {
  // A bow is drawn on the second frame of a shot and rests as it is carried the rest of the time.
  const aiming = kind === 'bow' && (clip === 'shoot' || clip === 'attack');
  pivot.children[0].userData.setDrawn?.(aiming && frame === 1);
  if (clip === 'work' || (clip === 'attack' && kind !== 'weapon' && kind !== 'bow')) {
    pivot.quaternion.setFromAxisAngle(_side.set(1, 0, 0), GRIP_RIGID).multiply(_rollQ);
    return;
  }
  // A drawn bow stands upright, its arrow pointing straight ahead of the character. `held` is a fixed pitch for a
  // thing that is carried the same way whichever way the character faces (a staff).
  const pitch = held ?? (kind === 'bow' ? (aiming ? BOW_AIM : CARRY_PITCH_BY_DIR[dir]) : kind === 'rod' ? (clip === 'attack' ? ROD_CAST[frame] : CARRY_PITCH_BY_DIR[dir]) : kind === 'weapon' ? (clip === 'attack' ? 0 : SPEAR_CARRY_PITCH) : CARRY_PITCH_BY_DIR[dir]);
  _dir.set(0, Math.sin(pitch), Math.cos(pitch));
  _blade.set(0, -Math.cos(pitch), Math.sin(pitch));
  _side.crossVectors(_blade, _dir);
  _aimQ.setFromRotationMatrix(_basis.makeBasis(_blade, _dir, _side));
  rig.root.updateMatrixWorld(true);
  rig.root.getWorldQuaternion(_rootQ);
  rig.handR.getWorldQuaternion(_handQ);
  pivot.quaternion.copy(_handQ.invert().multiply(_rootQ).multiply(_aimQ));
}

// ───────────────────────────── definitions ─────────────────────────────

const UNDEAD_CLIPS = { idle: { frames: 2, skip: true }, walk: { frames: 6 }, attack: { frames: 4 }, die: { frames: 4, loop: false } };

export const chars = [
  {
    name: 'chars/survivor', build: buildSurvivor, dirs: 8, motion: 11,
    clips: { idle: { frames: 2 }, walk: { frames: 6 }, work: { frames: 6 }, attack: { frames: 4 }, shoot: { frames: 4 }, die: { frames: 4, loop: false }, swim: { frames: 4, clipY: 0, noHeld: true } },
    pose: poseSurvivor,
    held: HELD, grip: gripSurvivorTool,
  },
  { name: 'chars/zombie', build: buildZombie, dirs: 8, motion: 13, clips: UNDEAD_CLIPS, pose: poseZombie },
  { name: 'chars/zombie_runner', build: buildRunner, dirs: 8, motion: 13, clips: UNDEAD_CLIPS, pose: poseRunner },
  { name: 'chars/zombie_brute', build: buildBrute, dirs: 8, motion: 16, clips: UNDEAD_CLIPS, pose: poseBrute },
  { name: 'chars/zombie_archer', build: buildArcher, dirs: 8, motion: 18, clips: UNDEAD_CLIPS, pose: poseArcher },
  { name: 'chars/zombie_leader', build: buildLeader, dirs: 8, motion: 26, clips: UNDEAD_CLIPS, pose: poseLeader },
  { name: 'chars/zombie_guard', build: buildGuard, dirs: 8, motion: 22, clips: UNDEAD_CLIPS, pose: poseGuard },
  { name: 'chars/zombie_healer', build: buildHealer, dirs: 8, motion: 30, clips: UNDEAD_CLIPS, pose: poseHealer },
  { name: 'chars/zombie_ghost', build: buildGhost, dirs: 8, motion: 20, clips: UNDEAD_CLIPS, pose: poseGhost },
  // The companion: the survivor's rig and poses in other clothes. It lives on the atlas's second page, so the first
  // page keeps the layout every other sprite was baked into.
  { name: 'chars/villager', build: buildVillager, dirs: 8, motion: 13, page: 1, clips: { idle: { frames: 2 }, walk: { frames: 6 }, attack: { frames: 4 }, die: { frames: 4, loop: false } }, pose: poseSurvivor },
];
