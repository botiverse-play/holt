// Small modelling kit for the baker: matte materials and a few primitives with a hand-made feel.
// Everything is in world pixels; +Y is up; the origin is the footprint centre on the ground.
import * as THREE from 'three';

export const TAU = Math.PI * 2;

/** Deterministic random numbers so a bake is reproducible. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Matte painted material. `flat` gives faceted rocks and crystals. */
export function mat(color, { flat = false, rough = 0.86, emissive = 0x000000, emissiveIntensity = 1, side = THREE.FrontSide } = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, flatShading: flat, emissive, emissiveIntensity, side });
}

function mesh(geo, material) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function box(w, h, d, color, opts) {
  return mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'number' ? mat(color, opts) : color);
}

export function cyl(rTop, rBottom, h, color, { seg = 10, ...opts } = {}) {
  return mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), typeof color === 'number' ? mat(color, opts) : color);
}

export function cone(r, h, color, { seg = 10, ...opts } = {}) {
  return mesh(new THREE.ConeGeometry(r, h, seg), typeof color === 'number' ? mat(color, opts) : color);
}

export function ball(r, color, { sx = 1, sy = 1, sz = 1, seg = 14, ...opts } = {}) {
  const m = mesh(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), typeof color === 'number' ? mat(color, opts) : color);
  m.scale.set(sx, sy, sz);
  return m;
}

/** A capsule limb along +Y, origin at its top end (the joint). */
export function limb(r, len, color, opts) {
  const g = new THREE.CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 4, 10);
  g.translate(0, -len / 2, 0);
  return mesh(g, typeof color === 'number' ? mat(color, opts) : color);
}

/** Lumpy blob (rocks, bushes, canopies): a subdivided icosahedron pushed around by noise. */
export function blob(r, color, { detail = 2, bump = 0.22, seed = 1, sx = 1, sy = 1, sz = 1, flat = false, ...opts } = {}) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const rand = rng(seed);
  const p = g.attributes.position;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) { k = 1 + (rand() - 0.5) * 2 * bump; seen.set(key, k); }
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  const m = mesh(g, typeof color === 'number' ? mat(color, { flat, ...opts }) : color);
  m.scale.set(sx, sy, sz);
  return m;
}

/** A group whose children are placed by `[x, y, z]`; handy for building models as data. */
export function group(...children) {
  const g = new THREE.Group();
  for (const c of children) if (c) g.add(c);
  return g;
}

export function at(obj, x, y, z, rx = 0, ry = 0, rz = 0) {
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz);
  return obj;
}

/** Tapered trunk along a gentle curve: a tube through the given points with radius `r0 → r1`. */
export function tube(points, r0, r1, color, { seg = 8, ...opts } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, Math.max(6, points.length * 4), 1, seg, false);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.floor(i / (seg + 1)) / Math.max(1, g.parameters.tubularSegments));
    curve.getPointAt(t, c);
    const r = r0 + (r1 - r0) * t;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * r, c.y + (p.getY(i) - c.y) * r, c.z + (p.getZ(i) - c.z) * r);
  }
  g.computeVertexNormals();
  return mesh(g, typeof color === 'number' ? mat(color, opts) : color);
}

/** A leaf / plank: a thin box bent downward along its length, origin at its root. */
export function blade(len, width, thick, color, { droop = 0.5, seg = 5, ...opts } = {}) {
  const g = new THREE.BoxGeometry(width, thick, len, 1, 1, seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) + len / 2; // 0 at the root
    const t = z / len;
    p.setZ(i, z);
    p.setY(i, p.getY(i) - droop * len * t * t);
    p.setX(i, p.getX(i) * (1 - 0.75 * t * t)); // tapers to a point
  }
  g.computeVertexNormals();
  return mesh(g, typeof color === 'number' ? mat(color, opts) : color);
}
