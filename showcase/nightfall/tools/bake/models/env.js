// World nodes and decor. Origin = footprint centre on the ground; sizes are world px.
import * as THREE from 'three';
import { C, TAU, at, ball, blade, blob, cone, cyl, rng, tube, sblob, frond, starCone, stick, span, torus, curveAt } from './env-kit.js';

const DOUBLE = THREE.DoubleSide;
const UP = new THREE.Vector3(0, 1, 0);
const VIEW = new THREE.Vector3(-0.61, 0.5, 0.61); // toward the camera

// ───────────────────────── damage ─────────────────────────
// A thing that is worked on shows every blow: `hurt` says how many it has taken (0 = whole). A hurt frame is the
// same model with parts of it gone, built from the same random numbers, so the frames of one variant line up.

/** Pale cut in a trunk on the side that faces the camera; wider and deeper with every blow. */
function wound(g, cx, y, r, hurt, color = C.woodPale) {
  const n = Math.hypot(VIEW.x, VIEW.z);
  const dx = VIEW.x / n;
  const dz = VIEW.z / n;
  const k = 0.72 + hurt * 0.06;
  const off = (0.3 + hurt * 0.05) * r;
  const h = 3 + hurt * 2.6;
  g.add(at(cyl(r * k, r * k, h, color, { seg: 10 }), cx + dx * off, y, dz * off));
  g.add(at(cyl(r * k * 0.6, r * k * 0.6, h * 0.62, C.wood, { seg: 8 }), cx + dx * (off + r * 0.2), y - h * 0.08, dz * (off + r * 0.2)));
}

/** What has fallen at the foot of a thing: flat bits scattered round the base, mostly on the side that faces the camera. */
function litter(g, rand, n, colors, { r0 = 12, r1 = 26, size = 3 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(VIEW.z, VIEW.x) + (rand() - 0.5) * 2.6;
    const d = r0 + rand() * (r1 - r0);
    g.add(at(sblob(size * (0.7 + rand() * 0.6), colors[i % colors.length], { seed: 91 + i * 7, bump: 0.3, sy: 0.38 }), Math.cos(a) * d, 1, Math.sin(a) * d));
  }
}

/** Dark cracks across the face of a rock: zig-zags of thin sticks on the side that faces the camera. */
function cracks(g, c, n, seed, color = 0x34323a) {
  const rand = rng(seed);
  const u = new THREE.Vector3(VIEW.z, 0, -VIEW.x).normalize(); // along the face
  const v = new THREE.Vector3().crossVectors(VIEW, u).normalize(); // up the face
  for (let i = 0; i < n; i++) {
    const p = VIEW.clone().addScaledVector(u, (rand() - 0.5) * 1.3).addScaledVector(v, (rand() - 0.25) * 0.9).normalize();
    const pts = [];
    for (let k = 0; k < 3; k++) {
      pts.push([c.x + p.x * c.r * 1.05, c.y + p.y * c.r * 0.9, c.z + p.z * c.r * 1.05]);
      p.addScaledVector(u, (rand() - 0.5) * 0.7).addScaledVector(v, -0.15 - rand() * 0.25).normalize();
    }
    g.add(stick(pts, 1.5, 0.7, color));
  }
}

/** A thing about to come down leans a little further with every blow. */
function leaned(g, hurt, per) {
  if (!hurt) return g;
  const out = new THREE.Group();
  out.add(g);
  out.rotation.z = -per * hurt;
  return out;
}

// ───────────────────────── trees ─────────────────────────

/** Buttress roots around the foot of a trunk. */
function roots(g, rand, n, r0, len, color) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand() * 0.6;
    const c = Math.cos(a), s = Math.sin(a);
    g.add(span(cone(r0, len, color, { seg: 6 }), [c * r0 * 0.7, r0 * 0.9, s * r0 * 0.7], [c * len, 0.4, s * len]));
  }
}

/** Broadleaf: fat trunk, a canopy of rounded clumps in three tones. `spread` scales the crown width. */
function broadleaf(seed, { height = 118, spread = 1, tone = [C.leaf, C.leafLight, C.leafDark], twin = false, hurt = 0 } = {}) {
  const rand = rng(seed);
  const g = new THREE.Group();
  const th = height * 0.58;
  const lean = (rand() - 0.5) * 6;
  const path = [[0, 0, 0], [lean * 0.4, th * 0.35, 0], [lean * 0.9, th * 0.75, 1], [lean, th, 0]];
  g.add(tube(path, 12, 7.6, C.bark, { seg: 9 }));
  roots(g, rand, 4, 6.4, 16, C.bark);
  const cy = height - 34;
  const clumps = [{ x: lean, y: cy, z: 0, r: 29 * spread, c: tone[0] }];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + rand() * 0.5;
    const rr = (20 + rand() * 6) * spread;
    clumps.push({ x: lean + Math.cos(a) * rr, y: cy - 8 + rand() * 10, z: Math.sin(a) * rr, r: 16 + rand() * 5, c: i % 2 ? tone[0] : tone[2] });
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + rand() * 0.8;
    clumps.push({ x: lean + Math.cos(a) * 10 * spread, y: cy + 15 + rand() * 5, z: Math.sin(a) * 10 * spread, r: 14 + rand() * 4, c: tone[1] });
  }
  // limbs reaching into the crown
  for (let i = 0; i < 3; i++) {
    const k = clumps[1 + i * 2];
    g.add(stick([[lean * 0.9, th * 0.78, 0], [(lean + k.x) / 2, (th + k.y) / 2 - 4, k.z / 2], [k.x * 0.9, k.y - 4, k.z * 0.9]], 4.6, 2.6, C.bark));
  }
  if (twin) g.add(stick([[2, th * 0.55, 0], [10, th * 0.8, 3], [15, cy - 6, 4]], 5, 3, C.bark));
  // Every blow takes some of the crown: two clumps of the ring, then the rest of the ring, then the top.
  const shrink = [1, 0.95, 0.88, 0.8][hurt];
  clumps.forEach((k, i) => {
    const gone = hurt > 0 && (i <= 6 ? i > 6 - hurt * 2 : i > 9 - Math.max(0, hurt - 1));
    if (!gone) g.add(at(sblob(k.r * shrink, k.c, { seed: seed * 17 + i, bump: 0.2, sy: 0.84 }), k.x, k.y, k.z));
  });
  if (hurt) {
    wound(g, lean * 0.34, th * 0.3, 10.7, hurt);
    litter(g, rand, hurt * 3, [tone[0], tone[2]]);
  }
  return leaned(g, hurt, 0.028);
}

/** Conifer: stacked tiers with jagged skirts, dark at the foot and lighter at the tip. */
function conifer(seed, { height = 108, r = 33, tiers = 4, hurt = 0 } = {}) {
  const g = new THREE.Group();
  g.add(at(cyl(4.8, 7, 22, C.barkDark, { seg: 8 }), 0, 11, 0));
  const y0 = 15, topH = 26;
  const step = (height - y0 - topH) / (tiers - 1);
  const keep = Math.max(1, tiers - hurt); // every blow takes the top tier
  let top = 0;
  for (let i = 0; i < keep; i++) {
    const t = i / (tiers - 1);
    const rr = r * (1 - 0.62 * t);
    const h = topH + (1 - t) * 9;
    const c = i === 0 ? C.pineDark : i === tiers - 1 ? C.pineLight : i % 2 ? C.pine : C.pineDark;
    const tier = starCone(rr, h, c, { points: 9, inner: 0.72 });
    tier.position.y = y0 + i * step + h / 2;
    tier.rotation.y = i * 0.45 + seed;
    g.add(tier);
    top = y0 + i * step + h;
  }
  if (hurt) {
    g.add(at(cyl(1.4, 3, 6, C.woodPale, { seg: 6 }), 0, top + 2, 0)); // where the top was: a snapped stub
    wound(g, 0, 8, 6.2, hurt);
    litter(g, rng(seed * 13 + 5), hurt * 3, [C.pine, C.pineDark], { r0: 8, r1: 22, size: 2.6 });
  }
  return leaned(g, hurt, 0.03);
}

/** Dead tree: bare grey trunk and a few broken limbs. */
function deadTree(seed, { height = 96, hurt = 0 } = {}) {
  const rand = rng(seed);
  const g = new THREE.Group();
  const path = [[0, 0, 0], [2, 22, 1], [-2, 46, 0], [1, height * 0.72, -2], [4, height, -3]];
  g.add(tube(path, 10, 3.4, C.barkGrey, { seg: 8 }));
  roots(g, rand, 4, 5.6, 14, C.barkGreyDark);
  const limbs = [
    [[-1, 36, 0], [9, 47, 4], [19, 55, 8]],
    [[-1, 46, 0], [-11, 58, -6], [-15, 74, -10]],
    [[0, 56, -1], [6, 67, 9], [9, 80, 15]],
    [[1, height * 0.72, -2], [-6, height * 0.84, 5], [-8, height * 0.95, 8]],
  ];
  limbs.forEach((pts, i) => {
    if (hurt && i >= 2) return; // the two upper limbs go with the first blow
    g.add(stick(pts, 4.2 - i * 0.45, 1.9, i % 2 ? C.barkGreyDark : C.barkGrey));
    // a twig off each limb
    const m = pts[1];
    g.add(stick([m, [m[0] + (i % 2 ? -5 : 5), m[1] + 7, m[2] + 3], [m[0] + (i % 2 ? -7 : 7), m[1] + 13, m[2] + 5]], 1.7, 1.2, C.barkGreyDark));
  });
  if (hurt) {
    wound(g, 2, 22, 8.5, hurt);
    litter(g, rand, 3, [C.barkGreyDark, C.barkGrey], { r0: 8, r1: 20, size: 2.4 });
  }
  return leaned(g, hurt, 0.05);
}

/** Beach palm: curved ringed trunk, a full crown of drooping fronds, coconuts. */
function palm(seed, { height = 112, curve = 1, hurt = 0 } = {}) {
  const rand = rng(seed);
  const g = new THREE.Group();
  const top = [15 * curve, height - 24, -2];
  const path = [[0, 0, 0], [2.5 * curve, 28, 1], [8 * curve, 60, 0], top];
  g.add(tube(path, 6.4, 4, C.palmTrunk, { seg: 9 }));
  for (let i = 0; i < 7; i++) {
    const { p, d } = curveAt(path, 0.07 + i * 0.135);
    const ring = cyl(6.9 - i * 0.36, 7.1 - i * 0.36, 2.6, C.palmRing, { seg: 9 });
    ring.position.copy(p);
    ring.quaternion.setFromUnitVectors(UP, d);
    g.add(ring);
  }
  g.add(at(sblob(6.5, C.palmTrunk, { seed, bump: 0.1 }), ...top));
  const crown = new THREE.Group();
  crown.position.set(...top);
  // Every frond is made, so that the random numbers are the same as for a whole palm; a blow takes two of the
  // drooping outer ones, then the rest of them, then some of the middle ones.
  const fronds = [];
  const ring = (n, rise, len, width, droop, offset) => {
    for (let i = 0; i < n; i++) {
      const f = frond(len * (0.85 + rand() * 0.3), width, i % 2 ? C.palm : C.palmLight, { droop: droop * (0.8 + rand() * 0.4), fold: 0.3 });
      f.rotation.set(-(rise + rand() * 0.2), (i / n) * TAU + offset + rand() * 0.3, 0, 'YXZ');
      fronds.push({ f, i, n });
    }
  };
  ring(6, 0.05, 52, 18, 0.62, 0);
  ring(5, 0.6, 46, 16, 0.55, 0.5);
  ring(2, 1.15, 30, 12, 0.3, 1.1);
  for (const { f, i, n } of fronds) {
    const keep = n === 6 ? i < 6 - hurt * 2 : n === 5 ? i < 5 - Math.max(0, hurt - 1) : true;
    if (keep) crown.add(f);
  }
  // coconuts hang under the crown, three of them on the side that faces the camera
  for (let i = 0; i < 4; i++) {
    const a = i < 3 ? 1.9 + i * 0.85 : 5.2;
    if (i < 4 - hurt) crown.add(at(ball(5.3, i % 2 ? 0x6e4526 : 0x80552e, { seg: 10 }), Math.cos(a) * 5.6, -6.5 - (i % 2), Math.sin(a) * 5.6));
  }
  g.add(crown);
  if (hurt) {
    wound(g, 2.7 * curve, 30, 5.8, hurt);
    litter(g, rng(seed * 3 + 1), hurt * 2, [C.palm, C.palmDark], { r0: 10, r1: 24, size: 2.8 });
  }
  return leaned(g, hurt, 0.025);
}

/** Tree stump with pale rings on the cut face, root flares and a patch of moss. */
function stump(seed, { sprout = false } = {}) {
  const rand = rng(seed);
  const g = new THREE.Group();
  g.add(at(cyl(10.5, 12.5, 12, C.bark, { seg: 10 }), 0, 6, 0));
  roots(g, rand, 4, 5, 15, C.bark);
  g.add(at(cyl(10, 10, 0.8, C.woodPale, { seg: 10 }), 0, 12.3, 0));
  g.add(at(cyl(6.4, 6.4, 0.6, C.woodLight, { seg: 10 }), 0, 12.6, 0));
  g.add(at(cyl(2.6, 2.6, 0.6, C.wood, { seg: 8 }), 0, 12.9, 0));
  g.add(at(sblob(4.5, 0x7fa650, { seed, bump: 0.3, sy: 0.45 }), -8, 9.5, 8));
  if (sprout) {
    g.add(stick([[9, 8, 6], [13, 14, 8], [15, 19, 8]], 1.4, 1.2, C.leafDark));
    g.add(at(blade(8, 5, 1.2, C.leafLight, { droop: 0.3, side: DOUBLE }), 15, 19, 8, -0.5, 0.4, 0, 'YXZ'));
    g.add(at(blade(7, 4.5, 1.2, C.leaf, { droop: 0.3, side: DOUBLE }), 15, 19, 8, -0.4, 2.6, 0, 'YXZ'));
  } else {
    g.add(at(blob(3.4, C.woodPale, { seed, bump: 0.15, detail: 1, flat: true }), 10.5, 5, 9));
  }
  return g;
}

// ───────────────────────── rocks ─────────────────────────

function boulder(variant, hurt = 0) {
  const g = new THREE.Group();
  if (variant === 0) {
    g.add(at(blob(23, C.stone, { seed: 3, bump: 0.2, sy: 0.82, flat: true }), -2, 16, 0));
    g.add(at(blob(11, C.stoneDark, { seed: 5, bump: 0.22, sy: 0.8, flat: true }), 15, 7.5, 9, 0, 1, 0));
    g.add(at(sblob(7, 0x7fa650, { seed: 9, bump: 0.3, sy: 0.45 }), -9, 32, 5));
  } else if (variant === 1) {
    g.add(at(blob(19, C.stone, { seed: 11, bump: 0.22, sy: 0.86, flat: true }), -8, 14, -2, 0, 0.6, 0));
    g.add(at(blob(15, C.stoneDark, { seed: 14, bump: 0.22, sy: 0.9, flat: true }), 13, 12, 3, 0, 1.9, 0));
    g.add(at(blob(7, C.stoneLight, { seed: 15, bump: 0.25, sy: 0.75, flat: true }), 3, 5, 15));
    g.add(at(sblob(5, 0x7fa650, { seed: 12, bump: 0.3, sy: 0.45 }), -12, 27, 3));
  } else {
    g.add(at(blob(19, C.stoneDark, { seed: 21, bump: 0.24, sy: 0.92, flat: true }), 2, 15, -2, 0, 0.3, 0));
    g.add(at(blob(12, C.stone, { seed: 23, bump: 0.22, sy: 0.72, flat: true }), -16, 8, 9, 0, 1.2, 0));
    g.add(at(blob(7.5, C.stoneLight, { seed: 25, bump: 0.25, sy: 0.8, flat: true }), 16, 6, 11));
    g.add(at(sblob(6, 0x7fa650, { seed: 27, bump: 0.3, sy: 0.45 }), -1, 30.5, 4));
  }
  if (hurt) {
    // Every blow cracks the face and knocks a little off: the stone is smaller, and chips lie round it.
    const main = [{ x: -2, y: 16, z: 0, r: 23 }, { x: -8, y: 14, z: -2, r: 19 }, { x: 2, y: 15, z: -2, r: 19 }][variant];
    cracks(g, main, hurt * 2, 40 + variant);
    litter(g, rng(70 + variant), hurt * 3, [C.stoneDark, C.stoneLight], { r0: 20, r1: 34, size: 3.2 });
    g.scale.setScalar([1, 0.93, 0.84][hurt]);
  }
  return g;
}

/** Dark rock studded with rusty-orange ore on the side that faces the camera. */
function oreRock(seed, hurt = 0) {
  const rand = rng(seed);
  const g = new THREE.Group();
  g.add(at(blob(22, C.slate, { seed, bump: 0.24, sy: 0.8, flat: true }), -2, 15, 0));
  g.add(at(blob(12, C.slateDark, { seed: seed + 3, bump: 0.25, sy: 0.8, flat: true }), 18, 8, 8, 0, 1, 0));
  const cols = [C.ore, C.oreLight, C.ore, C.oreDark];
  for (let i = 0; i < 9; i++) {
    const d = new THREE.Vector3(VIEW.x + (rand() - 0.5) * 1.5, VIEW.y + (rand() - 0.5) * 1.1, VIEW.z + (rand() - 0.5) * 1.5).normalize();
    const chipped = hurt > 0 && (i === 3 || i >= 7); // some of the ore has been knocked off
    const onSmall = i >= 6;
    const r = onSmall ? 3.4 : 4.4 + rand() * 2.4;
    const p = d.clone().multiplyScalar((onSmall ? 11.5 : 21) * 0.97);
    p.y *= 0.8;
    if (!chipped) g.add(at(blob(r, cols[i % 4], { seed: seed * 7 + i, bump: 0.3, detail: 0, flat: true }), p.x + (onSmall ? 18 : -2), p.y + (onSmall ? 8 : 15), p.z + (onSmall ? 8 : 0)));
  }
  if (hurt) {
    cracks(g, { x: -2, y: 15, z: 0, r: 22 }, 3, 50 + seed);
    litter(g, rng(seed + 9), 3, [C.slateDark, C.ore], { r0: 20, r1: 34, size: 3 });
    g.scale.setScalar(0.88);
  }
  return g;
}

/** A few small sharp dark stones. */
function flint(seed) {
  const g = new THREE.Group();
  const shard = (color, s) => blob(7.5 * s, color, { seed, bump: 0.12, detail: 0, flat: true, sx: 0.52, sy: 1, sz: 0.46 });
  g.add(at(shard(C.slateLight, 1.1), -6.5, 7, 1.5, 0.2, 0.5, 0.6));
  g.add(at(shard(C.slate, 0.95), 6.5, 6, -1, -0.2, 0.2, -0.65));
  g.add(at(shard(C.slateLight, 1.25), 0.5, 8.5, 3.5, 0.35, 1.2, 0.12));
  g.add(at(shard(C.slateDark, 0.7), 1, 3.5, -4, 0, 2, 0.9));
  return g;
}

/** Wet clay pit: a lumpy ring of clay around a glossy hollow with a puddle. */
function clayPit(seed) {
  const rand = rng(seed);
  const g = new THREE.Group();
  const rim = torus(13.5, 5.6, C.clay, { seg: 14, tube: 8 });
  rim.scale.y = 0.78;
  g.add(at(rim, 0, 4.2, 0));
  g.add(at(cyl(10.5, 10.5, 1.2, C.clayWet, { seg: 14, rough: 0.2 }), 0, 2.2, 0));
  g.add(at(cyl(5.2, 5.2, 0.6, C.puddle, { seg: 12, rough: 0.08 }), -1, 3, 1.5));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + rand() * 0.5;
    const rr = 13 + rand() * 3;
    g.add(at(sblob(4.6 + rand() * 2, i % 3 ? C.clay : C.clayDark, { seed: seed * 5 + i, bump: 0.22, sy: 0.75 }), Math.cos(a) * rr, 5 + rand() * 1.5, Math.sin(a) * rr));
  }
  return g;
}

// ───────────────────────── plants ─────────────────────────

/** Rosette of blades leaning outward; `rise` is the elevation of a blade above the ground (radians). */
function blades(rand, { n, len, width, rise, droop, colors, r0 = 4, thick = 1.3 }) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand() * 0.5;
    const rr = r0 * (0.25 + rand() * 0.75);
    const b = blade(len * (0.78 + rand() * 0.4), width, thick, colors[i % colors.length], { droop: droop * (0.7 + rand() * 0.6), side: DOUBLE });
    b.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    b.rotation.set(-(rise[0] + rand() * (rise[1] - rise[0])), Math.PI / 2 - a, 0, 'YXZ');
    g.add(b);
  }
  return g;
}

/** Tall harvestable grass: a bright upright clump with a few seed heads. */
function grassClump(seed) {
  const rand = rng(seed);
  const g = new THREE.Group();
  g.add(at(sblob(6.5, C.grassDark, { seed, bump: 0.2, sy: 0.5 }), 0, 2, 0));
  g.add(blades(rand, { n: 12, len: 25, width: 5.4, rise: [1.2, 1.5], droop: 0.22, colors: [C.grass, C.grassLight, C.grassDark], r0: 3 }));
  for (let i = 0; i < 3; i++) {
    const a = i * 2.2 + rand();
    const x = Math.cos(a) * 2, z = Math.sin(a) * 2;
    const tx = x + Math.cos(a) * 2.5, tz = z + Math.sin(a) * 2.5;
    g.add(stick([[x, 0, z], [(x + tx) / 2, 14, (z + tz) / 2], [tx, 24.5, tz]], 1.4, 1.2, C.grassLight));
    g.add(at(ball(2.2, 0xe2c56e, { sy: 1.7, seg: 8 }), tx, 26, tz));
  }
  return g;
}

/** Tiny ground-cover tuft. */
function tuft(seed) {
  const rand = rng(seed);
  const g = new THREE.Group();
  g.add(blades(rand, { n: 7, len: 8, width: 3.6, rise: [0.7, 1.25], droop: 0.18, colors: [C.leafDark, C.leaf, C.grassDark], r0: 1.4, thick: 1.2 }));
  return g;
}

/** Dry branch bush: bare twigs fanning out from the ground. */
function twigBush(seed) {
  const rand = rng(seed);
  const g = new THREE.Group();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand() * 0.7;
    const tilt = i === 0 ? 0.08 : 0.3 + rand() * 0.5;
    const len = i === 0 ? 34 : 25 + rand() * 9;
    const d = [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)];
    const p0 = [Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6];
    const mid = [d[0] * len * 0.55, d[1] * len * 0.55, d[2] * len * 0.55];
    const end = [d[0] * len, d[1] * len, d[2] * len];
    const col = i % 2 ? C.dry : C.dryDark;
    g.add(stick([p0, mid, end], 2, 1.3, col));
    if (i > 0) {
      const b = a + (rand() > 0.5 ? 0.9 : -0.9);
      const fl = len * 0.42;
      g.add(stick([mid, [mid[0] + Math.cos(b) * fl * 0.6, mid[1] + fl * 0.75, mid[2] + Math.sin(b) * fl * 0.6]], 1.5, 1.2, col));
    }
  }
  return g;
}

/** Flower: stem, two leaves and a chunky six-petal head turned toward the viewer. */
function flower(seed, petal, heart) {
  const g = new THREE.Group();
  g.add(stick([[0, 0, 0], [1, 5.5, 0], [0, 11, 0]], 1.6, 1.4, C.leafDark));
  g.add(at(blade(9, 4.6, 1.2, C.leafLight, { droop: 0.3, side: DOUBLE }), 0, 4, 0, -0.55, 0.5, 0, 'YXZ'));
  g.add(at(blade(8, 4.4, 1.2, C.leaf, { droop: 0.3, side: DOUBLE }), 0, 6, 0, -0.45, 3.5, 0, 'YXZ'));
  const head = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    head.add(at(ball(3.3, petal, { sy: 0.5, sz: 1.25, seg: 8 }), Math.cos(a) * 3.9, 0, Math.sin(a) * 3.9, 0, Math.PI / 2 - a, 0));
  }
  head.add(at(ball(3, heart, { sy: 0.75, seg: 8 }), 0, 0.9, 0));
  head.quaternion.setFromUnitVectors(UP, new THREE.Vector3(-0.4, 0.8, 0.45).normalize());
  head.position.set(0, 12, 0);
  g.add(head);
  return g;
}

/** Round bush; `berries` adds red berries on the camera-facing side (same shape either way). */
function berryBush(seed, berries) {
  const rand = rng(seed);
  const g = new THREE.Group();
  const clumps = [
    [0, 13, 0, 15, C.leaf],
    [-11, 10, 5, 11, C.leafDark],
    [10, 10, 6, 11.5, C.leaf],
    [3, 11, -10, 12, C.leafDark],
    [-3, 22, -1, 10, C.leafLight],
    [9, 20, 3, 8, C.leafLight],
  ];
  clumps.forEach(([x, y, z, r, c], i) => g.add(at(sblob(r, c, { seed: seed * 13 + i, bump: 0.2, sy: 0.86 }), x, y, z)));
  if (berries) {
    for (let i = 0; i < 11; i++) {
      const [x, y, z, r] = clumps[i % clumps.length];
      const d = new THREE.Vector3(VIEW.x + (rand() - 0.5) * 1.5, VIEW.y + (rand() - 0.5) * 1.2, VIEW.z + (rand() - 0.5) * 1.5).normalize();
      g.add(at(ball(2.9, i % 4 === 3 ? C.berryDark : C.berry, { seg: 8, rough: 0.4 }), x + d.x * r * 0.97, y + d.y * r * 0.84, z + d.z * r * 0.97));
    }
  }
  return g;
}

/** Reeds: thin stalks with brown cattail heads and a few long leaves. */
function reeds(seed) {
  const rand = rng(seed);
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + rand() * 0.8;
    const rr = 1.5 + rand() * 5;
    const h = 31 + rand() * 9;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    const tx = x + Math.cos(a) * 3 + (rand() - 0.5) * 3, tz = z + Math.sin(a) * 3 + (rand() - 0.5) * 3;
    const mid = [(x + tx) / 2, h * 0.55, (z + tz) / 2];
    const col = i % 2 ? C.reed : C.reedDark;
    g.add(stick([[x, 0, z], mid, [tx, h, tz]], 1.6, 1.3, col));
    if (i < 4) {
      const d = new THREE.Vector3(tx - mid[0], h - mid[1], tz - mid[2]).normalize();
      const c = new THREE.Vector3(tx, h, tz).addScaledVector(d, -5);
      const head = cyl(2.7, 2.7, 9, C.reedHead, { seg: 8 });
      head.position.copy(c);
      head.quaternion.setFromUnitVectors(UP, d);
      g.add(head);
    }
  }
  g.add(blades(rand, { n: 5, len: 33, width: 4.6, rise: [1.05, 1.4], droop: 0.28, colors: [C.reed, C.reedDark, C.grass], r0: 3.5 }));
  return g;
}

// ───────────────────────── crops ─────────────────────────

/** Corn at three growth stages: a two-leaf sprout, a knee-high stalk, a tall stalk with two ears and a tassel. */
function cornPlant(stage) {
  const rand = rng(60 + stage);
  const g = new THREE.Group();
  const h = [10, 27, 46][stage];
  g.add(at(cyl(1.4, 2, h, 0x7fae3e, { seg: 6 }), 0, h / 2, 0));
  const leaves = [2, 4, 6][stage];
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * TAU + rand() * 0.6;
    const b = blade(h * 0.6 + 7, 5.4, 1.2, [C.grassLight, C.leafLight, C.leaf][i % 3], { droop: 0.8, side: DOUBLE });
    b.rotation.order = 'YXZ';
    g.add(at(b, 0, h * (0.2 + 0.72 * (i / leaves)), 0, -(Math.PI / 2 - 0.6), a, 0));
  }
  if (stage === 2) {
    for (const [a, y] of [[0.6, 23], [3.7, 29]]) {
      const x = Math.cos(a) * 3.4, z = Math.sin(a) * 3.4;
      g.add(at(ball(3.3, 0xf2c230, { sy: 2.1, seg: 8 }), x, y, z)); // the ear
      g.add(at(ball(3.8, 0x9ccc48, { sy: 1.5, seg: 8 }), x * 0.85, y - 3.4, z * 0.85)); // its husk
    }
    for (let i = 0; i < 5; i++) {
      const b = blade(12, 2.4, 1, 0xd9b84a, { droop: 0.45, side: DOUBLE });
      b.rotation.order = 'YXZ';
      g.add(at(b, 0, h - 1, 0, -(Math.PI / 2 - 0.45 - i * 0.14), i * 1.26, 0)); // tassel
    }
  }
  return g;
}

// ───────────────────────── exports ─────────────────────────

const def = (name, build, page = 0) => ({ name, build, page });

export const env = [
  // Trees and rocks, and the frames that show how far each one has been worked on (`#0.h1` = one blow taken). The
  // hurt frames are packed on the second page, which has room for them.
  ...[
    ['tree_a', 0, (h) => broadleaf(1, { height: 118, spread: 1, hurt: h })],
    ['tree_a', 1, (h) => broadleaf(4, { height: 128, spread: 0.9, tone: [C.leafB, C.leafBLight, C.leafBDark], hurt: h })],
    ['tree_a', 2, (h) => broadleaf(9, { height: 112, spread: 1.14, twin: true, hurt: h })],
    ['tree_b', 0, (h) => conifer(0.3, { height: 108, r: 33, tiers: 4, hurt: h })],
    ['tree_b', 1, (h) => conifer(1.1, { height: 124, r: 30, tiers: 5, hurt: h })],
    ['tree_b', 2, (h) => conifer(2.3, { height: 98, r: 36, tiers: 3, hurt: h })],
  ].flatMap(([name, v, build]) => [def(`env/${name}#${v}`, () => build(0)), ...[1, 2, 3].map((h) => def(`env/${name}#${v}.h${h}`, () => build(h), 1))]),
  ...[[0, 3, 96], [1, 8, 84]].flatMap(([v, seed, height]) => [
    def(`env/tree_dead#${v}`, () => deadTree(seed, { height })),
    def(`env/tree_dead#${v}.h1`, () => deadTree(seed, { height, hurt: 1 }), 1),
  ]),
  ...[[0, 7, 114, 1], [1, 12, 104, -0.7]].flatMap(([v, seed, height, curve]) => [
    def(`env/palm#${v}`, () => palm(seed, { height, curve })),
    ...[1, 2, 3].map((h) => def(`env/palm#${v}.h${h}`, () => palm(seed, { height, curve, hurt: h }), 1)),
  ]),
  def('env/stump#0', () => stump(2)),
  def('env/stump#1', () => stump(6, { sprout: true })),
  ...[0, 1, 2].flatMap((v) => [def(`env/boulder#${v}`, () => boulder(v)), ...[1, 2].map((h) => def(`env/boulder#${v}.h${h}`, () => boulder(v, h), 1))]),
  ...[[0, 4], [1, 15]].flatMap(([v, seed]) => [def(`env/ore#${v}`, () => oreRock(seed)), def(`env/ore#${v}.h1`, () => oreRock(seed, 1), 1)]),
  def('env/flint#0', () => flint(1)),
  def('env/flint#1', () => flint(5)),
  def('env/clay#0', () => clayPit(3)),
  def('env/clay#1', () => clayPit(10)),
  def('env/grass#0', () => grassClump(1)),
  def('env/grass#1', () => grassClump(2)),
  def('env/grass#2', () => grassClump(3)),
  def('env/twigs#0', () => twigBush(1)),
  def('env/twigs#1', () => twigBush(4)),
  def('env/flower#0', () => flower(1, 0xe8383a, 0xffd23a)),
  def('env/flower#1', () => flower(2, 0xffd23a, 0xf08a1e)),
  def('env/flower#2', () => flower(3, 0xa862e0, 0xffe04a)),
  def('env/berry_bush#0', () => berryBush(1, true)),
  def('env/berry_bush#1', () => berryBush(5, true)),
  def('env/berry_bush_empty#0', () => berryBush(1, false)),
  def('env/berry_bush_empty#1', () => berryBush(5, false)),
  def('env/reed#0', () => reeds(1)),
  def('env/reed#1', () => reeds(6)),
  def('env/tuft#0', () => tuft(1)),
  def('env/tuft#1', () => tuft(2)),
  def('env/tuft#2', () => tuft(3)),
  def('env/corn#0', () => cornPlant(0)),
  def('env/corn#1', () => cornPlant(1)),
  def('env/corn#2', () => cornPlant(2)),
];
