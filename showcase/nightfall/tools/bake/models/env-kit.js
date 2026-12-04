// Helpers shared by the world-sprite model files (env, struct, items, tools). Not a model group itself.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, at, ball, blade, blob, box, cone, cyl, group, limb, mat, rng, tube } from '../kit.js';

export { TAU, at, ball, blade, blob, box, cone, cyl, group, limb, mat, rng, tube };

/** One palette for every world sprite: warm wood browns, saturated greens, cool greys for stone. */
export const C = {
  // wood
  wood: 0xa56c3c, woodDark: 0x74482a, woodDeep: 0x4c2f1c, woodLight: 0xc89256, woodPale: 0xe6c084,
  bark: 0x8a5c3a, barkDark: 0x60402a, barkGrey: 0x8d7b66, barkGreyDark: 0x6c5d4e,
  palmTrunk: 0xb07d4c, palmRing: 0x80583a,
  dry: 0xc09a62, dryDark: 0x94704a,
  // foliage
  leaf: 0x56a63a, leafLight: 0x88c84a, leafDark: 0x398030,
  leafB: 0x6aa832, leafBLight: 0x9ccc48, leafBDark: 0x47822c,
  pine: 0x3c9052, pineLight: 0x5cb462, pineDark: 0x2a7044,
  palm: 0x4ea63a, palmLight: 0x7ec446, palmDark: 0x34802e,
  grass: 0x6cb83a, grassLight: 0x98d24c, grassDark: 0x47942e,
  reed: 0x6fa844, reedDark: 0x4c8a3a, reedHead: 0x74492a,
  // stone and metal
  stone: 0x9a9da2, stoneDark: 0x70747a, stoneLight: 0xbfc3c8,
  slate: 0x5e5c64, slateDark: 0x46444c, slateLight: 0x807e88,
  iron: 0x7f8894, ironDark: 0x4f5660, ironLight: 0xbcc4ce,
  ore: 0xd8752a, oreLight: 0xf09a3c, oreDark: 0xa9521f,
  // the rest
  rope: 0xd0ac6c, ropeDark: 0xa5824e,
  clay: 0xb86a42, clayDark: 0x8e4c30, clayWet: 0x7a3f2a, puddle: 0x7f9fb4,
  berry: 0xe2262e, berryDark: 0xa8161f,
  fireRed: 0xf2501c, fireOrange: 0xff9a1e, fireYellow: 0xffe04a, ember: 0xff6a1a,
  ash: 0x3b3532, char: 0x4a3a30,
  gold: 0xf0c23a, goldDark: 0xb8862a,
  blueprint: 0x3f7cd0, paper: 0xf0e8d2,
  glass: 0xffdc6a, venom: 0x7be04a, cloth: 0x2f6a3c, bone: 0xece4d0,
  meat: 0xd9564f, meatFat: 0xf4c8b4, meatCooked: 0xb06a2c, meatCrust: 0x7a4218,
};

const UP = new THREE.Vector3(0, 1, 0);

function mk(geo, color, opts) {
  const m = new THREE.Mesh(geo, typeof color === 'number' ? mat(color, opts) : color);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Smooth lumpy ball (bushes, canopies, fruit) — `blob` from the kit is faceted, this one is not. */
export function sblob(r, color, { detail = 2, bump = 0.2, seed = 1, sx = 1, sy = 1, sz = 1, ...opts } = {}) {
  let g = new THREE.IcosahedronGeometry(r, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const rand = rng(seed);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (rand() - 0.5) * 2 * bump;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  const m = mk(g, color, opts);
  m.scale.set(sx, sy, sz);
  return m;
}

/**
 * Broad leaf that grows along +Z from the origin, bends down along its length and folds in a V across it
 * (so the two halves catch the light differently). `serrate` notches the edge like a palm frond.
 */
export function frond(len, width, color, { droop = 0.55, fold = 0.22, seg = 9, serrate = 0, ...opts } = {}) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const z = len * t * (1 - 0.22 * droop * t);
    const y = -droop * len * t * t;
    let w = (width / 2) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.75);
    if (serrate && i % 2 === 1 && i < seg) w *= 1 - serrate;
    pos.push(-w, y + fold * w, z, 0, y, z, w, y + fold * w, z);
  }
  for (let i = 0; i < seg; i++) {
    const a = i * 3, b = a + 3;
    idx.push(a, b, a + 1, a + 1, b, b + 1); // left half
    idx.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); // right half
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mk(g, color, { side: THREE.DoubleSide, ...opts });
}

/** Cone with a jagged, drooping skirt (conifer tiers). Centre at the origin, apex at +h/2. */
export function starCone(r, h, color, { points = 8, inner = 0.7, flat = true, ...opts } = {}) {
  const n = points * 2;
  const pos = [0, h / 2, 0];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const out = i % 2 === 0;
    const rr = out ? r : r * inner;
    pos.push(Math.cos(a) * rr, -h / 2 + (out ? 0 : h * 0.16), Math.sin(a) * rr);
  }
  pos.push(0, -h / 2 + h * 0.08, 0);
  const idx = [];
  for (let i = 0; i < n; i++) {
    const a = 1 + i, b = 1 + ((i + 1) % n);
    idx.push(0, b, a, n + 1, a, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mk(g, color, { flat, ...opts });
}

/** Teardrop flame standing on the origin, `h` tall, its tip bent sideways by `bend` (in px). Self-lit. */
export function flame(h, r, color, { bend = 0, bendZ = 0, seg = 12, glow = 0.7, ...opts } = {}) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    pts.push(new THREE.Vector2(Math.max(0.001, r * Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - 0.3 * t)), h * t));
  }
  const g = new THREE.LatheGeometry(pts, 12);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = Math.pow(p.getY(i) / h, 2);
    p.setX(i, p.getX(i) + bend * k);
    p.setZ(i, p.getZ(i) + bendZ * k);
  }
  g.computeVertexNormals();
  return mk(g, color, { emissive: color, emissiveIntensity: glow, rough: 1, ...opts });
}

/** A log along Y, centred on the origin, with pale cut ends and a heartwood dot. */
export function log(r, len, color = C.bark, { cap = C.woodPale, heart = C.woodLight, seg = 10, caps = true } = {}) {
  const g = new THREE.Group();
  g.add(cyl(r, r, len, color, { seg }));
  if (caps) {
    for (const s of [-1, 1]) {
      g.add(at(cyl(r * 0.93, r * 0.93, 0.6, cap, { seg }), 0, s * (len / 2 + 0.1), 0));
      g.add(at(cyl(r * 0.5, r * 0.5, 0.6, heart, { seg }), 0, s * (len / 2 + 0.3), 0));
    }
  }
  return g;
}

/** Ring lying flat on the ground (rope coils, bands). */
export function torus(R, r, color, { seg = 20, tube = 8, arc = TAU, ...opts } = {}) {
  const geo = new THREE.TorusGeometry(R, r, tube, seg, arc);
  geo.rotateX(Math.PI / 2); // baked into the geometry, so `at()` cannot turn the ring upright again
  return mk(geo, color, opts);
}

/** Extruded outline: `pts` are [x, y] in the XY plane, the thickness runs along Z and is centred. */
export function prism(pts, depth, color, { warp = null, ...opts } = {}) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  if (warp) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = warp(p.getX(i), p.getY(i), p.getZ(i));
      p.setXYZ(i, x, y, z);
    }
  }
  g.computeVertexNormals();
  return mk(g, color, { flat: true, ...opts });
}

/** Orient an object built along +Y so that it runs from point `a` to point `b` (its centre lands in the middle). */
export function span(obj, a, b) {
  const va = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(va);
  obj.position.copy(va).addScaledVector(d, 0.5);
  obj.quaternion.setFromUnitVectors(UP, d.clone().normalize());
  return obj;
}

/** Round beam between two points. */
export function beam(a, b, r, color, opts = {}) {
  const len = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).length();
  return span(cyl(r, r, len, color, { seg: 7, ...opts }), a, b);
}

/** Square beam between two points. */
export function bar(a, b, w, color, opts = {}) {
  const len = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).length();
  return span(box(w, len, w, color, opts), a, b);
}

/** Log lying between two points. */
export function logBetween(a, b, r, color = C.bark, opts = {}) {
  const len = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).length();
  return span(log(r, len, color, opts), a, b);
}

/** Tube with rounded ends (branches, stalks). */
export function stick(points, r0, r1, color, opts = {}) {
  const g = group(tube(points, r0, r1, color, { seg: 7, ...opts }));
  const a = points[0], b = points[points.length - 1];
  g.add(at(ball(r0 * 0.98, color, { seg: 7 }), ...a), at(ball(r1 * 0.98, color, { seg: 7 }), ...b));
  return g;
}

/** Point and tangent of a Catmull-Rom curve through `points` at t (0..1). */
export function curveAt(points, t) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return { p: c.getPointAt(t), d: c.getTangentAt(t).normalize() };
}

/** Invisible box that pins the frame rectangle of an animation (not rendered, still part of the bounds). */
export function frameBox(w, h, d, y = h / 2) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
  m.visible = false;
  m.position.y = y;
  return m;
}

// Screen axes of the bake camera (yaw 45°, pitch 30°).
const CAM_RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
const CAM_UP = new THREE.Vector3(0.3536, 0.866, -0.3536);

/** Turn a model so its local +Z faces the viewer and its local +X is screen right (icons, tools, weapons). */
export function face(obj, yaw = 0) {
  obj.rotation.y = -Math.PI / 4 + yaw;
  return obj;
}

/**
 * Centre an icon on the origin: moves the object so the middle of its silhouette sits on the origin, then adds an
 * invisible box that makes the baked frame hug the silhouette symmetrically (the baker frames the projected bounding
 * box, which is larger than the sprite and off-centre for lopsided or diagonal shapes).
 */
export function centre(obj) {
  const v = new THREE.Vector3();
  const sil = () => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    obj.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        const sx = v.dot(CAM_RIGHT), sy = v.dot(CAM_UP);
        if (sx < x0) x0 = sx;
        if (sx > x1) x1 = sx;
        if (sy < y0) y0 = sy;
        if (sy > y1) y1 = sy;
      }
    });
    return [x0, x1, y0, y1];
  };
  obj.updateMatrixWorld(true);
  const [x0, x1, y0, y1] = sil();
  obj.position.addScaledVector(CAM_RIGHT, -(x0 + x1) / 2).addScaledVector(CAM_UP, -(y0 + y1) / 2);
  obj.updateMatrixWorld(true);
  // Frame the baker would choose (the model's bounding box projected on the screen), then the smallest rectangle
  // around the origin that contains it. The top edge needs a little extra when the box had to grow sideways,
  // because a taller box projects taller as well.
  const m = new THREE.Box3().setFromObject(obj);
  const L0 = (m.min.x + m.min.z) * Math.SQRT1_2, R0 = (m.max.x + m.max.z) * Math.SQRT1_2;
  const B0 = 0.3536 * m.min.x + 0.866 * m.min.y - 0.3536 * m.max.z, T0 = 0.3536 * m.max.x + 0.866 * m.max.y - 0.3536 * m.min.z;
  const hw = Math.max(R0, -L0);
  const L = -hw, R = hw, T = Math.max(T0, -B0, T0 + hw - (R0 - L0) / 2), B = -T;
  // A world box containing the model whose projection is exactly that rectangle.
  const nx0 = m.min.x, nz1 = m.max.z;
  const nz0 = L * Math.SQRT2 - nx0, nx1 = R * Math.SQRT2 - nz1;
  const ny0 = (B - 0.3536 * nx0 + 0.3536 * nz1) / 0.866, ny1 = (T - 0.3536 * nx1 + 0.3536 * nz0) / 0.866;
  const box = new THREE.Mesh(new THREE.BoxGeometry(nx1 - nx0, ny1 - ny0, nz1 - nz0));
  box.position.set((nx0 + nx1) / 2, (ny0 + ny1) / 2, (nz0 + nz1) / 2);
  box.visible = false;
  const root = new THREE.Group(); // the box is axis-aligned in world space, so it cannot hang off the rotated model
  root.add(obj, box);
  return root;
}

/** Wrap a model as an inventory icon: turned to the viewer, optionally laid diagonally, centred on the origin. */
export function icon(obj, { scale = 1, tilt = 0, yaw = 0 } = {}) {
  const g = new THREE.Group();
  obj.rotation.z = tilt;
  obj.scale.setScalar(scale);
  g.add(obj);
  g.rotation.y = -Math.PI / 4 + yaw;
  return centre(g);
}
