// Animals: wild wolf, boar, crocodile. Quadrupeds on a small jointed rig (body, head, jaw, tail, four legs).
// The front is +Z; the legs hang from the body and swing about X (negative = forward); poses are plain tables.
import { THREE, TAU, at, ball, box, cone, cyl, group, limb, mat, ring, spike } from './char-kit.js';
import { prism } from './env-kit.js';

const EYE = 0x1c1410;
const HALF_PI = Math.PI / 2;

/**
 * Build a quadruped. Spec (px): `bodyR` with scale factors `bodySx/Sy/Sz`, `legLen` (joint to ground), `legR`,
 * `legX` (half the stance width), `legZf` / `legZb` (front / hind legs along the body), `splay` (legs angled out),
 * `headY` / `headZ`, `tailY` / `tailZ`. The builder adds the trunk and the legs; the animal adds the rest.
 */
function quadruped(s) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const drop = s.bodyR * s.bodySy * 0.45; // the leg joints sit this far below the body centre
  const stand = s.legLen * Math.cos(s.splay ?? 0) + drop; // body centre height with the paws on the ground
  body.position.y = stand;
  root.add(body);
  body.add(ball(s.bodyR, s.color, { sx: s.bodySx, sy: s.bodySy, sz: s.bodySz, seg: 18 }));
  const rig = { root, body, stand, dim: s };
  for (const [name, sx, z] of [['FL', 1, s.legZf], ['FR', -1, s.legZf], ['HL', 1, s.legZb], ['HR', -1, s.legZb]]) {
    const leg = new THREE.Group();
    leg.position.set(sx * s.legX, -drop, z);
    leg.add(limb(s.legR, s.legLen + s.legR * 0.5, s.legColor ?? s.color));
    // A round paw that stands out from the leg: bigger and taller than the old flattened ball, which baked as a square.
    leg.add(at(ball(s.legR * 1.5, s.pawColor ?? s.legColor ?? s.color, { sy: 0.8, seg: 10 }), 0, -s.legLen + s.legR * 0.7, s.legR * 0.9));
    body.add(leg);
    rig[name] = leg;
  }
  const head = new THREE.Group();
  head.position.set(0, s.headY, s.headZ);
  body.add(head);
  const tail = new THREE.Group();
  tail.position.set(0, s.tailY, s.tailZ);
  body.add(tail);
  rig.head = head;
  rig.tail = tail;
  return { root, rig };
}

/**
 * Pose a quadruped.
 *   body: [x, dy, z, rx, ry, rz] relative to standing (dy relative to the standing body height)
 *   FL, FR, HL, HR: [rx, rz]     head: [rx, ry, rz]     tail: [rx, ry]     jaw: [rx]
 */
function poseQuad(rig, p) {
  const b = p.body ?? [0, 0, 0, 0, 0, 0];
  rig.body.position.set(b[0], rig.stand + b[1], b[2]);
  rig.body.rotation.set(b[3], b[4], b[5]);
  for (const [k, sign] of [['FL', 1], ['FR', -1], ['HL', 1], ['HR', -1]]) {
    const l = p[k] ?? [0, 0];
    rig[k].rotation.set(l[0], 0, l[1] + sign * (rig.dim.splay ?? 0));
  }
  const h = p.head ?? [0, 0, 0];
  rig.head.rotation.set(h[0], h[1], h[2]);
  const t = p.tail ?? [0, 0];
  rig.tail.rotation.set(t[0], t[1], 0);
  if (rig.jaw) rig.jaw.rotation.x = (p.jaw ?? [0])[0];
}

/** A trot for `phase` 0..1: diagonal pairs swing together, the body bobs twice, the tail wags. */
function trot(phase, { swing = 0.6, bob = 0.6, pitch = 0.04, wag = 0.5, headBob = 0.06, sway = 0.04 } = {}) {
  const a = phase * TAU, s = Math.sin(a), c = Math.cos(a);
  return {
    body: [0, bob * Math.cos(2 * a), 0, pitch * Math.cos(2 * a), sway * s, 0],
    FL: [swing * s, 0], HR: [swing * s, 0], FR: [-swing * s, 0], HL: [-swing * s, 0],
    head: [headBob * Math.cos(2 * a + 0.6), 0, 0],
    tail: [0, wag * s],
  };
}

// ───────────────────────────── wolf ─────────────────────────────

// A grey wolf: long legs, a long muzzle, tall ears and a thick tail carried low (a dog's tail is up and thin).
const FUR = 0x8b919b, FUR_D = 0x565b66, FUR_L = 0xdde1e6, NOSE = 0x1c1410;
const WOLF = {
  bodyR: 7.8, bodySx: 0.92, bodySy: 0.95, bodySz: 1.62, legLen: 11.5, legR: 2.3, legX: 4.5, legZf: 8.2, legZb: -8.2,
  headY: 5.8, headZ: 13, tailY: 2.6, tailZ: -11.5, color: FUR, legColor: FUR_D, pawColor: FUR,
};

// The same wolf, tamed: a paler, silver coat and a red collar, so it is told apart from the wild ones at a glance.
const AFUR = 0xc9ced6, AFUR_D = 0x8d939d, AFUR_L = 0xf7f8fa, COLLAR = 0xc23a2e;
const WOLF_ALLY = { ...WOLF, color: AFUR, legColor: AFUR_D, pawColor: AFUR };

function buildWolfOf(dim, FUR, FUR_D, FUR_L, collar) {
  const { root, rig } = quadruped(dim);
  rig.body.add(at(ball(6.9, FUR_L, { sy: 0.75, sz: 1.5 }), 0, -3.6, 1)); // pale chest and belly
  rig.body.add(at(ball(7, FUR, { sy: 1.1 }), 0, 1.6, 7.6)); // shoulders
  rig.body.add(at(ball(6.3, FUR_D, { sy: 1.04 }), 0, 1.1, -7.6)); // haunches
  rig.body.add(at(limb(4.2, 8, FUR), 0, 1.6, 8, -2.2, 0, 0)); // neck, up and forward
  const h = rig.head;
  h.add(ball(6.6, FUR, { seg: 16 }));
  h.add(at(ball(3.6, FUR_L, { sz: 1.8 }), 0, -1.9, 6.6)); // muzzle, long
  h.add(at(ball(1.5, NOSE), 0, -0.9, 12.6));
  const jaw = new THREE.Group();
  jaw.position.set(0, -3.7, 3.2);
  jaw.add(at(ball(2.4, FUR_L, { sz: 2.1 }), 0, 0, 3.8));
  h.add(jaw);
  rig.jaw = jaw;
  for (const s of [1, -1]) {
    h.add(at(cone(2.7, 6.6, FUR_D, { seg: 5 }), s * 3.8, 5.2, -1.2, -0.15, 0, -s * 0.25)); // ears, tall
    h.add(at(ball(1.05, EYE), s * 3, 1.4, 5.4));
    h.add(at(ball(3.4, FUR_L, { sy: 0.85 }), s * 4.4, -2.2, 1)); // cheek ruff
  }
  // The tail hangs low and thick, with a pale tip: 0.93 rad from straight down, back and down.
  rig.tail.add(at(limb(2.6, 13, FUR_D), 0, 0, 0, 0.93, 0, 0), at(ball(2.6, FUR_L), 0, -7.8, -10.4));
  // The collar: a ring round the neck where it leaves the shoulders (the neck runs up and forward at 2.2 rad from
  // straight down, and the head and shoulder balls hide the rest of it).
  if (collar) rig.body.add(at(group(ring(6.3, 1.4, COLLAR)), 0, 3.6, 10.2, 0.94, 0, 0));
  return { root, rig };
}
const buildWolf = () => buildWolfOf(WOLF, FUR, FUR_D, FUR_L, false);
const buildWolfAlly = () => buildWolfOf(WOLF_ALLY, AFUR, AFUR_D, AFUR_L, true);

const WOLF_IDLE = [
  { head: [-0.05, 0, 0], tail: [0, 0.12] },
  { body: [0, -0.5, 0, 0.02, 0, 0], head: [0.08, 0.12, 0], tail: [0, -0.12] },
];
// Crouch, spring, bite, recover.
const WOLF_ATTACK = [
  { body: [0, -2.5, -3.5, -0.18, 0, 0], FL: [0.35, 0], FR: [0.35, 0], HL: [-0.3, 0], HR: [-0.3, 0], head: [0.25, 0, 0], jaw: [0.5], tail: [-0.3, 0] },
  { body: [0, 2.5, 5, -0.22, 0, 0], FL: [-1.0, 0], FR: [-1.0, 0], HL: [0.8, 0], HR: [0.8, 0], head: [-0.2, 0, 0], jaw: [0.75], tail: [0.5, 0] },
  { body: [0, 0.5, 6.5, 0.12, 0, 0], FL: [-0.6, 0], FR: [-0.6, 0], HL: [0.6, 0], HR: [0.6, 0], head: [0.2, 0, 0], jaw: [0], tail: [0.3, 0] },
  { body: [0, -0.5, 2, 0, 0, 0], FL: [-0.1, 0], FR: [-0.1, 0], HL: [0.1, 0], HR: [0.1, 0], head: [0, 0, 0], jaw: [0.15], tail: [0, 0.2] },
];
// Staggers and goes over onto its side, legs stiff.
const WOLF_DIE = [
  { body: [0, -1.5, 0, 0, 0, 0.3], head: [0.3, 0, 0.3], FL: [0.2, 0], FR: [-0.2, 0], tail: [0.4, 0] },
  { body: [1.5, -5.5, 0, 0, 0, 1.0], head: [0.3, 0, 0.5], FL: [0.4, 0], FR: [-0.4, 0], HL: [0.3, 0], HR: [-0.3, 0], tail: [0.5, 0] },
  { body: [2.5, -6.4, 0, 0, 0, 1.5], head: [0.1, 0, 0.6], FL: [0.5, -0.4], FR: [-0.5, 0], HL: [0.4, -0.4], HR: [-0.4, 0], tail: [0.3, 0], jaw: [0.4] },
  { body: [2.5, -6.74, 0, 0, 0, HALF_PI], head: [0.05, 0, 0.6], FL: [0.55, -0.5], FR: [-0.5, 0], HL: [0.45, -0.5], HR: [-0.4, 0], tail: [0.2, 0], jaw: [0.45] },
];

function poseWolf(rig, clip, phase, f) {
  if (clip === 'idle') poseQuad(rig, WOLF_IDLE[f]);
  else if (clip === 'walk') poseQuad(rig, trot(phase, { swing: 0.62, bob: 0.7, wag: 0.2 }));
  else if (clip === 'attack') poseQuad(rig, WOLF_ATTACK[f]);
  else if (clip === 'die') poseQuad(rig, WOLF_DIE[f]);
}

// ───────────────────────────── boar ─────────────────────────────

const BROWN = 0x6e4c33, BROWN_D = 0x4a3222, BROWN_L = 0x8f6a4a, SNOUT = 0xa07a62, TUSK = 0xf2eedc, HOOF = 0x2a1c14;
const BOAR = {
  bodyR: 9.5, bodySx: 0.98, bodySy: 1, bodySz: 1.5, legLen: 8.5, legR: 2.7, legX: 5.6, legZf: 8.5, legZb: -8.5,
  headY: -1.5, headZ: 13, tailY: 3, tailZ: -13.5, color: BROWN, legColor: BROWN_D, pawColor: HOOF,
};

function buildBoar() {
  const { root, rig } = quadruped(BOAR);
  rig.body.add(at(ball(8, BROWN_D, { sy: 0.9, sz: 1.15 }), 0, 5.2, 3.5)); // hump over the shoulders
  rig.body.add(at(ball(6.5, BROWN_L, { sy: 0.6, sz: 1.6 }), 0, -5.5, 0)); // belly
  // bristle mane along the spine, following the back's curve
  for (const [z, y, len] of [[10, 9.8, 4.2], [5.8, 11.7, 4.8], [1.6, 11.9, 4.8], [-2.6, 10.1, 4.2], [-6.8, 7.8, 3.6], [-11, 5.5, 3]]) {
    rig.body.add(at(spike(1.7, len, BROWN_D), 0, y, z, -0.3, 0, 0));
  }
  const h = rig.head;
  h.add(ball(7.4, BROWN, { seg: 16 }));
  h.add(at(cyl(3.5, 4.1, 8.5, SNOUT, { seg: 10 }), 0, -2.2, 7.6, HALF_PI, 0, 0)); // snout
  h.add(at(cyl(3.4, 3.4, 0.9, BROWN_D, { seg: 10 }), 0, -2.2, 12, HALF_PI, 0, 0)); // nose disc
  for (const s of [1, -1]) {
    h.add(at(spike(1.15, 4.6, TUSK), s * 3.2, -2.4, 8.2, 0.25, 0, -s * 0.45)); // tusks
    h.add(at(cone(2.5, 4.8, BROWN_D, { seg: 5 }), s * 4.9, 5.2, -1.5, -0.25, 0, -s * 0.5)); // ears
    h.add(at(ball(0.95, EYE), s * 3.5, 1.6, 5.6));
  }
  rig.tail.add(at(limb(0.9, 5.5, BROWN_D), 0, 0, 0, 1.05, 0, 0), at(ball(1.5, BROWN_D), 0, -2.6, -4.6));
  return { root, rig };
}

const BOAR_IDLE = [
  { head: [0.22, 0, 0], tail: [0, 0.2] },
  { body: [0, -0.4, 0, 0.02, 0, 0], head: [0.36, 0.15, 0], tail: [0, -0.2] },
];
// Paws the ground, charges, tosses its head, recovers.
const BOAR_ATTACK = [
  { body: [0, -1.5, -2.5, 0.1, 0, 0], head: [0.5, 0, 0], FL: [0.3, 0], FR: [-0.4, 0], HL: [-0.2, 0], HR: [0.2, 0], tail: [0.3, 0] },
  { body: [0, 1, 6, 0.06, 0, 0], head: [0.3, 0, 0], FL: [-0.9, 0], FR: [-0.5, 0], HL: [0.8, 0], HR: [0.4, 0], tail: [-0.3, 0] },
  { body: [0, 2, 8.5, -0.16, 0, 0], head: [-0.55, 0, 0], FL: [-0.5, 0], FR: [-0.2, 0], HL: [0.5, 0], HR: [0.2, 0], tail: [0.4, 0] },
  { body: [0, -0.5, 4, 0.02, 0, 0], head: [0.1, 0, 0], FL: [-0.1, 0], FR: [0.1, 0], tail: [0, 0.2] },
];
const BOAR_DIE = [
  { body: [0, -1, 0, 0, 0, 0.3], head: [0.3, 0, 0.3] },
  { body: [2, -5, 0, 0, 0, 1.0], head: [0.3, 0, 0.5], FL: [0.4, 0], FR: [-0.4, 0], HL: [0.3, 0], HR: [-0.3, 0] },
  { body: [3.5, -3.2, 0, 0, 0, 1.5], head: [0.1, 0, 0.6], FL: [0.5, -0.4], FR: [-0.5, 0], HL: [0.4, -0.4], HR: [-0.4, 0] },
  { body: [3.5, -3.5, 0, 0, 0, HALF_PI], head: [0.05, 0, 0.6], FL: [0.55, -0.5], FR: [-0.5, 0], HL: [0.45, -0.5], HR: [-0.4, 0] },
];

function poseBoar(rig, clip, phase, f) {
  if (clip === 'idle') poseQuad(rig, BOAR_IDLE[f]);
  else if (clip === 'walk') poseQuad(rig, trot(phase, { swing: 0.5, bob: 0.5, wag: 0.3, headBob: 0.05 }));
  else if (clip === 'attack') poseQuad(rig, BOAR_ATTACK[f]);
  else if (clip === 'die') poseQuad(rig, BOAR_DIE[f]);
}

// ───────────────────────────── crocodile ─────────────────────────────

const GREEN = 0x5f8f3e, GREEN_D = 0x3f6c2e, BELLY = 0xcfc78f, TOOTH = 0xf6f2de, EYE_Y = 0xf0c23a;
const CROC = {
  bodyR: 5.8, bodySx: 1.3, bodySy: 0.82, bodySz: 2.6, legLen: 5.8, legR: 2.1, legX: 6.2, legZf: 8.5, legZb: -8.5, splay: 0.55,
  headY: 0.3, headZ: 13.5, tailY: 0, tailZ: -13.5, color: GREEN, legColor: GREEN_D, pawColor: GREEN_D,
};

function buildCroc() {
  const { root, rig } = quadruped(CROC);
  rig.body.add(at(ball(5.4, BELLY, { sx: 1.25, sy: 0.6, sz: 2.5 }), 0, -2, 0)); // belly
  for (let i = 0; i < 5; i++) {
    for (const s of [1, -1]) rig.body.add(at(cone(1.6, 2.8, GREEN_D, { seg: 4 }), s * 2.5, 4.1, 9 - i * 4.6, 0, 0, -s * 0.25)); // back ridges
  }
  const h = rig.head;
  h.add(at(ball(5, GREEN, { sx: 1.15, sy: 0.78, sz: 1.3 }), 0, 1, 1.5)); // skull
  h.add(at(box(7.8, 2.8, 12.5, GREEN), 0, 0.2, 10)); // upper jaw
  h.add(at(ball(1.3, GREEN_D), 0, 1.5, 15.2)); // nostril bump
  for (const s of [1, -1]) {
    h.add(at(ball(1.7, GREEN), s * 2.8, 3.3, 2.6)); // brow
    h.add(at(ball(0.95, EYE_Y), s * 3.1, 3.6, 3.3));
    for (let z = 6; z <= 15.5; z += 2.4) h.add(at(spike(0.6, 1.7, TOOTH), s * 3.2, -1, z, Math.PI, 0, 0)); // upper teeth
  }
  const jaw = new THREE.Group();
  jaw.position.set(0, -1.3, 3);
  jaw.add(at(box(6.6, 1.7, 11.5, BELLY), 0, -0.5, 6));
  for (const s of [1, -1]) for (let z = 2.5; z <= 11; z += 2.4) jaw.add(at(spike(0.55, 1.5, TOOTH), s * 2.9, 0.3, z));
  h.add(jaw);
  rig.jaw = jaw;
  // tail: a flattened cone running back from the hips, with a ridge on top
  const tail = at(cone(3.8, 22, GREEN, { seg: 8 }), 0, 0, -11, -HALF_PI, 0, 0);
  tail.scale.set(1.2, 1, 0.62);
  rig.tail.add(tail);
  for (let i = 0; i < 4; i++) rig.tail.add(at(cone(1.3, 2.3, GREEN_D, { seg: 4 }), 0, 2.1 - i * 0.5, -2.5 - i * 4.6));
  return { root, rig };
}

const CROC_IDLE = [
  { head: [-0.06, 0, 0], jaw: [0.1], tail: [0, 0.18] },
  { head: [-0.02, 0.1, 0], jaw: [0.16], tail: [0, -0.18] },
];
// Draws back with the jaws opening, lunges, snaps, settles.
const CROC_ATTACK = [
  { body: [0, 0, -3, -0.05, 0, 0], head: [-0.15, 0, 0], jaw: [0.5], tail: [0, 0.5], FL: [0.3, 0], FR: [0.3, 0], HL: [-0.3, 0], HR: [-0.3, 0] },
  { body: [0, 0.8, 6, 0, 0, 0], head: [-0.25, 0, 0], jaw: [0.85], tail: [0, -0.5], FL: [-0.6, 0], FR: [-0.6, 0], HL: [0.6, 0], HR: [0.6, 0] },
  { body: [0, 0, 8, 0.04, 0, 0], head: [0.05, 0, 0], jaw: [0], tail: [0, 0.3], FL: [-0.5, 0], FR: [-0.5, 0], HL: [0.5, 0], HR: [0.5, 0] },
  { body: [0, 0, 3, 0, 0, 0], head: [0, 0, 0], jaw: [0.2], tail: [0, 0] },
];
// Rolls over onto its back, belly up.
const CROC_DIE = [
  { body: [0, 0, 0, 0, 0, 0.5], head: [0, 0, 0.2], jaw: [0.5], tail: [0, 0.4] },
  { body: [0, 1.6, 0, 0, 0, 1.6], head: [0, 0, 0.3], jaw: [0.7], tail: [0, -0.3], FL: [0, 0.3], FR: [0, -0.3], HL: [0, 0.3], HR: [0, -0.3] },
  { body: [0, -1.2, 0, 0, 0, 2.8], head: [0, 0, 0.2], jaw: [0.8], tail: [0, 0.2], FL: [0, 0.5], FR: [0, -0.5], HL: [0, 0.5], HR: [0, -0.5] },
  { body: [0, -1.6, 0, 0, 0, Math.PI], head: [0, 0, 0.15], jaw: [0.85], tail: [0, 0.1], FL: [0, 0.6], FR: [0, -0.6], HL: [0, 0.6], HR: [0, -0.6] },
];

function poseCroc(rig, clip, phase, f) {
  if (clip === 'idle') poseQuad(rig, CROC_IDLE[f]);
  else if (clip === 'walk') poseQuad(rig, trot(phase, { swing: 0.5, bob: 0.3, pitch: 0.02, wag: 0.55, headBob: 0.03, sway: 0.12 }));
  else if (clip === 'attack') poseQuad(rig, CROC_ATTACK[f]);
  else if (clip === 'die') poseQuad(rig, CROC_DIE[f]);
}

// ───────────────────────────── shark ─────────────────────────────

// A shark is cut at the waterline (`clipY: 0`): what shows is the dark back, the dorsal fin and the upper lobe of the
// tail, and the whole head when it rises to bite. The slate is dark enough to read against pale water.
const SLATE = 0x4d5d70, SLATE_D = 0x34424f, BELLY_W = 0xeef1f0, GUM = 0x9a2f33, TOOTH_W = 0xfaf7e8, EYE_S = 0x10161c;
const SHARK_Y = -1.5; // the trunk's centre sits this far under the surface

/** A fin: an outline given as [z, y] pairs, thin across the body. */
const fin = (pts, thick, color) => at(prism(pts, thick, color), 0, 0, 0, 0, -HALF_PI, 0);

function buildShark() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(ball(7.4, SLATE, { sx: 0.92, sy: 0.9, sz: 3.2, seg: 18 })); // trunk
  body.add(at(ball(6.2, SLATE_D, { sx: 0.7, sy: 0.5, sz: 3.0 }), 0, 3.6, -1)); // darker ridge along the back
  body.add(at(ball(6.6, BELLY_W, { sx: 0.86, sy: 0.6, sz: 3.0 }), 0, -3, 0.5)); // belly
  body.add(at(fin([[7, 0], [0.5, 14], [-6, 12.5], [-4.5, 0]], 2, SLATE_D), 0, 5.2, -2)); // dorsal fin
  body.add(at(fin([[2.5, 0], [0, 5], [-2.6, 4.4], [-2, 0]], 1.4, SLATE_D), 0, 4.2, -15)); // second dorsal fin
  for (const s of [1, -1]) {
    const pect = cone(3.6, 13, SLATE_D, { seg: 4 });
    pect.scale.set(0.3, 1, 1);
    body.add(at(pect, s * 8.5, -2.5, 9, 0, 0, -s * 1.75)); // pectoral fins, flat and swept out
  }
  const head = new THREE.Group();
  head.position.set(0, 0, 20);
  body.add(head);
  const snout = cone(6.4, 15, SLATE, { seg: 10 });
  snout.scale.set(1.1, 1, 0.62);
  head.add(at(snout, 0, 0.4, 5.5, HALF_PI, 0, 0));
  head.add(ball(5.8, SLATE, { sy: 0.85 }));
  head.add(at(ball(5.2, BELLY_W, { sx: 0.95, sy: 0.6 }), 0, -2.4, 0.5));
  for (const s of [1, -1]) {
    head.add(at(ball(1.1, EYE_S), s * 4.4, 0.9, 3.2));
    for (let z = 3; z <= 11; z += 2) head.add(at(spike(0.7, 2.2, TOOTH_W), s * (4.3 - (z - 3) * 0.3), -2.3 + (z - 3) * 0.08, z, Math.PI, 0, 0));
  }
  const jaw = new THREE.Group();
  jaw.position.set(0, -2.6, -1);
  const under = cone(4.6, 12, BELLY_W, { seg: 8 });
  under.scale.set(1.05, 1, 0.5);
  jaw.add(at(under, 0, -0.6, 6, HALF_PI, 0, 0));
  jaw.add(at(ball(4.2, GUM, { sx: 1, sy: 0.35, sz: 1.6 }), 0, 0.9, 5));
  for (const s of [1, -1]) for (let z = 2; z <= 10; z += 2) jaw.add(at(spike(0.65, 2, TOOTH_W), s * (3.1 - (z - 2) * 0.22), 0.9, z));
  head.add(jaw);
  const tail = new THREE.Group();
  tail.position.set(0, 0, -21);
  body.add(tail);
  // The stalk stays above the surface all the way to the tail fin, so the fin never floats free of the body.
  tail.add(at(cone(4.8, 13, SLATE, { seg: 8 }), 0, 1.6, -5.5, -HALF_PI, 0, 0));
  tail.add(at(fin([[2.5, 0], [-6.5, 11.5], [-11.5, 12.5], [-7.5, 3], [-10.5, -7], [-7.5, -8], [-1, -1.5]], 2.2, SLATE_D), 0, 1.2, -8)); // tail fin, swept back
  return { root, rig: { root, body, head, tail, jaw } };
}

const SHARK_IDLE = [{ tail: [0, 0.22] }, { tail: [0, -0.22] }];
// The tail sweeps from side to side and the body swings a little against it.
function sharkSwim(phase) {
  const a = phase * TAU;
  return { body: [0, 0, 0, 0, -0.1 * Math.sin(a), 0.05 * Math.sin(a)], tail: [0, 0.6 * Math.sin(a - 0.9)] };
}
// Rises with the jaws opening, lunges, snaps, settles.
const SHARK_ATTACK = [
  { body: [0, 3, -2, -0.22, 0, 0], head: [-0.2, 0, 0], jaw: [0.45], tail: [0, 0.5] },
  { body: [0, 6.5, 5, -0.42, 0, 0], head: [-0.25, 0, 0], jaw: [0.9], tail: [0, -0.5] },
  { body: [0, 4, 9, -0.1, 0, 0], head: [0.05, 0, 0], jaw: [0], tail: [0, 0.3] },
  { body: [0, 0, 4, 0, 0, 0], head: [0, 0, 0], jaw: [0.15], tail: [0, 0] },
];
// Rolls onto its back and goes under.
const SHARK_DIE = [
  { body: [0, 1, 0, 0, 0, 0.6], jaw: [0.4], tail: [0, 0.4] },
  { body: [0, 2.5, 0, 0, 0, 1.9], jaw: [0.6], tail: [0, -0.3] },
  { body: [0, 1, 0, 0, 0, 3.0], jaw: [0.7], tail: [0, 0.2] },
  { body: [0, -8, 0, 0, 0, Math.PI], jaw: [0.7], tail: [0, 0] },
];

function poseShark(rig, clip, phase, f) {
  const b = clip === 'idle' ? SHARK_IDLE[f] : clip === 'walk' ? sharkSwim(phase) : clip === 'attack' ? SHARK_ATTACK[f] : SHARK_DIE[f];
  const bd = b.body ?? [0, 0, 0, 0, 0, 0];
  rig.body.position.set(bd[0], SHARK_Y + bd[1], bd[2]);
  rig.body.rotation.set(bd[3], bd[4], bd[5]);
  const h = b.head ?? [0, 0, 0];
  rig.head.rotation.set(h[0], h[1], h[2]);
  rig.tail.rotation.set(0, (b.tail ?? [0, 0])[1], 0);
  rig.jaw.rotation.x = (b.jaw ?? [0])[0];
}

// ───────────────────────────── definitions ─────────────────────────────

const CLIPS = { idle: { frames: 2 }, walk: { frames: 4 }, attack: { frames: 4 }, die: { frames: 4, loop: false } };
const SHARK_CLIPS = { idle: { frames: 2, clipY: 0 }, walk: { frames: 4, clipY: 0 }, attack: { frames: 4, clipY: 0 }, die: { frames: 4, clipY: 0, loop: false } };

export const animals = [
  { name: 'chars/wolf', build: buildWolf, dirs: 8, motion: 12, clips: CLIPS, pose: poseWolf },
  { name: 'chars/boar', build: buildBoar, dirs: 8, motion: 14, clips: CLIPS, pose: poseBoar },
  { name: 'chars/crocodile', build: buildCroc, dirs: 8, motion: 16, clips: CLIPS, pose: poseCroc },
  { name: 'chars/shark', build: buildShark, dirs: 8, motion: 16, page: 1, clips: SHARK_CLIPS, pose: poseShark },
  // The companion: second atlas page (see `chars/villager`).
  { name: 'chars/wolf_ally', build: buildWolfAlly, dirs: 8, motion: 12, page: 1, clips: CLIPS, pose: poseWolf },
];
