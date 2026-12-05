// Character kit: a jointed chibi humanoid rig and pose helpers shared by the survivor and the undead.
// Everything is in world pixels; a character's front is +Z, so its anatomical right-hand side is −X.
import * as THREE from 'three';
import { TAU, at, ball, box, cone, cyl, group, limb, mat } from '../kit.js';

export { TAU, THREE };

/** A mesh that casts and receives shadows (the kit's own primitives already do). */
export function mesh(geo, color, opts) {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? mat(color, opts) : color);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Scalp cap: the top slice of a sphere (down to `theta` × 180° from the pole), origin at the sphere centre. */
export function cap(r, color, { theta = 0.55, sy = 1, seg = 16, ...opts } = {}) {
  const m = mesh(new THREE.SphereGeometry(r, seg, 8, 0, TAU, 0, Math.PI * theta), color, opts);
  m.scale.y = sy;
  return m;
}

/** Band around the head (bandana, headband): a torus lying in the XZ plane. `tilt` raises its front edge. */
export function ring(R, tube, color, { tilt = 0, ...opts } = {}) {
  const m = mesh(new THREE.TorusGeometry(R, tube, 8, 22), color, opts);
  m.rotation.x = Math.PI / 2 - tilt;
  return m;
}

/** A hanging rag: a thin tapered strip, origin at the middle of its top edge, hanging down −Y. */
export function rag(w, len, thick, color, { taper = 0.35, ...opts } = {}) {
  const g = new THREE.BoxGeometry(w, len, thick, 1, 3, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i) / len; // 0 at the top, 1 at the tip
    p.setX(i, p.getX(i) * (1 - taper * t));
    p.setZ(i, p.getZ(i) + Math.sin(t * 2.4) * thick * 0.6);
  }
  g.translate(0, -len / 2, 0);
  g.computeVertexNormals();
  return mesh(g, color, opts);
}

/** Spike pointing up +Y, origin at the centre of its base (hair tufts, teeth, claws). */
export function spike(r, h, color, opts) {
  const g = new THREE.ConeGeometry(r, h, 6);
  g.translate(0, h / 2, 0);
  return mesh(g, color, opts);
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Two-bone leg IK in the sagittal plane: puts the ankle at `dz` ahead of the hip joint and `lift` above the ground.
 * Returns `[thigh, shin]` rotations (x only): the thigh swings forward for negative x, the knee bends back for positive x.
 */
export function solveLeg(d, hips, [dz = 0, lift = 0]) {
  const h = Math.max(1, d.thigh + d.shin + d.sole + hips[1] - lift); // hip joint height above the ankle
  const dist = Math.min(Math.hypot(h, dz), d.thigh + d.shin - 0.02);
  const knee = Math.acos(clamp((d.thigh ** 2 + d.shin ** 2 - dist ** 2) / (2 * d.thigh * d.shin), -1, 1));
  const a = Math.atan2(dz, h);
  const b = Math.acos(clamp((d.thigh ** 2 + dist ** 2 - d.shin ** 2) / (2 * d.thigh * dist), -1, 1));
  return [-(a + b), Math.PI - knee];
}

/**
 * Build a jointed humanoid from a spec (lengths in px). The skeleton is always the same:
 *   root → hips → { torso → { head, armL → foreL → handL, armR → foreR → handR }, legL → shinL → footL, legR → shinR → footR }
 * `L` is the +X side (the character's left when it faces +Z), `R` the −X side. Limb segments hang down −Y from their joint.
 * The builder attaches plain limb, torso and pelvis meshes; the character adds its own head, clothes and details.
 */
export function humanoid(s) {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = s.hipY;
  const torso = new THREE.Group();
  torso.position.y = s.waist;
  const head = new THREE.Group();
  head.position.y = s.headY;
  const c = s.colors;
  const side = (sgn) => {
    const arm = new THREE.Group();
    arm.position.set(sgn * s.shoulderW, s.shoulderY, 0);
    const fore = new THREE.Group();
    fore.position.y = -s.upper;
    const hand = new THREE.Group();
    hand.position.y = -s.fore;
    arm.add(fore);
    fore.add(hand);
    const sleeve = (sgn > 0 ? c.sleeveL : c.sleeveR) ?? c.sleeve ?? c.skin;
    arm.add(ball(s.armR * 1.16, sleeve));
    arm.add(at(limb(s.armR, s.upper + 2 * s.armR, sleeve), 0, s.armR, 0));
    fore.add(at(limb(s.foreR, s.fore + 2 * s.foreR, c.fore ?? c.skin), 0, s.foreR, 0));
    hand.add(ball(s.handR, c.hand ?? c.skin));
    const leg = new THREE.Group();
    leg.position.set(sgn * s.hipW, s.pelvisY, 0);
    const shin = new THREE.Group();
    shin.position.y = -s.thigh;
    const foot = new THREE.Group();
    foot.position.y = -s.shin;
    leg.add(shin);
    shin.add(foot);
    leg.add(at(limb(s.legR, s.thigh + 2 * s.legR, c.thigh ?? c.pants), 0, s.legR, 0));
    shin.add(at(limb(s.shinR, s.shin - 2 + 2 * s.shinR, c.shin ?? c.pants), 0, s.shinR, 0));
    return { arm, fore, hand, leg, shin, foot };
  };
  const L = side(1), R = side(-1);
  torso.add(head, L.arm, R.arm);
  hips.add(torso, L.leg, R.leg);
  root.add(hips);

  // Pelvis and chest: round in section, flattened front to back.
  const pelvis = at(cyl(s.pelvisR, s.pelvisR * 0.9, s.pelvisH, c.pants), 0, s.pelvisY + s.pelvisH * 0.32, 0);
  pelvis.scale.z = s.depth * 1.04;
  hips.add(pelvis);
  const chest = at(cyl(s.chestR, s.waistR, s.torsoH, c.shirt), 0, s.torsoH / 2, 0);
  chest.scale.z = s.depth;
  torso.add(chest);
  if (s.belt !== undefined) {
    const belt = at(cyl(s.waistR + 0.45, s.waistR + 0.45, s.beltH ?? 2, s.belt), 0, (s.beltH ?? 2) / 2, 0);
    belt.scale.z = s.depth * 1.04;
    torso.add(belt);
  }
  const rig = {
    root, hips, torso, head,
    armL: L.arm, foreL: L.fore, handL: L.hand, armR: R.arm, foreR: R.fore, handR: R.hand,
    legL: L.leg, shinL: L.shin, footL: L.foot, legR: R.leg, shinR: R.shin, footR: R.foot,
    dim: s,
  };
  return { root, rig };
}

/**
 * A pose is a plain object of joint angles; missing joints fall back to REST.
 *   hips:  [x, dy, z, rx, ry, rz]   (dy relative to the standing hip height)
 *   torso, head, armL, armR, legL, legR: [rx, ry, rz]      foreL, foreR, shinL, shinR, footL, footR: [rx]
 *   stepL, stepR: [dz, lift]  — plant the foot `dz` ahead of its rest spot and `lift` above the ground (two-bone IK);
 *                              when present it overrides legL / shinL and keeps the sole level.
 * Signs: on a hanging limb −rx swings it forward (+Z), +rz swings it toward +X; on the torso +rx leans forward.
 */
export const REST = {
  hips: [0, 0, 0, 0, 0, 0],
  torso: [0, 0, 0], head: [0, 0, 0],
  armL: [0, 0, 0.14], foreL: [-0.12], armR: [0, 0, -0.14], foreR: [-0.12],
  legL: [0, 0, 0], shinL: [0], footL: [0], legR: [0, 0, 0], shinR: [0], footR: [0],
  tail: [0, 0], // optional trailing rags (rig.tail): [rx, rz]
};

export function mix(a, b, t) {
  const out = {};
  for (const k of Object.keys(REST)) {
    const x = a[k] ?? REST[k], y = b[k] ?? REST[k];
    out[k] = x.map((v, i) => v + ((y[i] ?? v) - v) * t);
  }
  return out;
}

export function apply(rig, pose) {
  const p = { ...REST, ...pose };
  const d = rig.dim;
  rig.hips.position.set(p.hips[0], d.hipY + p.hips[1], p.hips[2]);
  rig.hips.rotation.set(p.hips[3], p.hips[4], p.hips[5]);
  rig.torso.rotation.set(...p.torso);
  rig.head.rotation.set(...p.head);
  if (rig.tail) rig.tail.rotation.set(p.tail[0], 0, p.tail[1]);
  for (const s of ['L', 'R']) {
    rig['arm' + s].rotation.set(...p['arm' + s]);
    rig['fore' + s].rotation.set(p['fore' + s][0], 0, 0);
    let leg = p['leg' + s], shin = p['shin' + s], foot = p['foot' + s][0];
    const step = p['step' + s];
    if (step) {
      const [tx, sx] = solveLeg(d, p.hips, step);
      leg = [tx, leg[1], leg[2]];
      shin = [sx];
      foot = -(tx + sx) + Math.min(0.5, step[1] * 0.16); // keep the sole level; the toe drops a little on a lifted foot
    }
    rig['leg' + s].rotation.set(...leg);
    rig['shin' + s].rotation.set(shin[0], 0, 0);
    rig['foot' + s].rotation.set(foot, 0, 0);
  }
}

/**
 * Procedural walk / run cycle for `phase` 0..1 (one full cycle = two steps).
 *   stride   foot travel either side of its rest spot        lift     how high the swinging foot rises
 *   bob      hip dip at each footfall                        lean     forward lean of the torso
 *   twist    torso twist that follows the leading leg        roll     side-to-side sway (shamble)
 *   armL/R   arm swing (the arm on a side swings against the leg on that side); armL0/R0 add a constant offset
 *   elbow    elbow bend; the forward-swinging arm bends more
 * A per-leg `strideL` / `strideR` / `liftL` / `liftR` overrides the shared value (a dragging leg).
 */
export function gait(phase, o) {
  const a = phase * TAU, c = Math.cos(a), s = Math.sin(a);
  const sl = o.strideL ?? o.stride, sr = o.strideR ?? o.stride;
  const ll = o.liftL ?? o.lift, lr = o.liftR ?? o.lift;
  const roll = o.roll ?? 0, twist = o.twist ?? 0, lean = o.lean ?? 0;
  const elbow = o.elbow ?? 0.3;
  return {
    hips: [(o.sway ?? 0) * s, -(o.bob ?? 1) * (0.5 + 0.5 * Math.cos(2 * a)), 0, o.hipRx ?? 0, (o.hipRy ?? 0) * c, roll * s],
    torso: [lean, twist * c, -roll * s * 0.6],
    head: [o.headRx ?? -lean * 0.6, -twist * c * 0.5, (o.headRz ?? 0) * s],
    stepL: [sl * c, ll * Math.max(0, -s)],
    stepR: [-sr * c, lr * Math.max(0, s)],
    armL: [(o.armL ?? 0.5) * c + (o.armL0 ?? 0), 0, o.armLz ?? 0.14],
    armR: [-(o.armR ?? 0.5) * c + (o.armR0 ?? 0), 0, o.armRz ?? -0.14],
    foreL: [-(elbow + 0.3 * Math.max(0, -c))],
    foreR: [-(o.elbowR ?? elbow + 0.3 * Math.max(0, c))],
  };
}

/** World-space grip point of the right hand. */
export function handAnchor(rig) {
  return { hand: rig.handR.getWorldPosition(new THREE.Vector3()) };
}

/** Standard boot: a chunky rounded box under the ankle joint, toe toward +Z. */
export function boot(d, color, soleColor = new THREE.Color(color).multiplyScalar(0.6).getHex()) {
  const g = new THREE.Group();
  // A rounded shoe, not a block: an oval upper on an oval sole. A box foot reads as a square once it is baked.
  const up = d.h - d.sole;
  g.add(at(ball(0.5, color, { sx: d.w * 0.96, sy: up * 1.1, sz: d.d * 0.98, seg: 12 }), 0, up * 0.5, d.z));
  const sole = cyl(0.5, 0.5, d.sole, soleColor, { seg: 12 });
  sole.scale.set(d.w * 0.9, 1, d.d * 0.94);
  g.add(at(sole, 0, -d.sole / 2, d.z));
  return g;
}

export { at, ball, box, cone, cyl, group, limb, mat };
