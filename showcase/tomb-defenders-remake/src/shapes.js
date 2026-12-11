// The geometry of every shape in props.js: low-poly primitives, built once, each part with its own place and colour.
import {
  createBoxGeometry,
  createCapsuleGeometry,
  createConeGeometry,
  createCylinderGeometry,
  createIcosphereGeometry,
  createTorusGeometry,
} from '@holtjs/stage/entity';
import { SHAPES, layersOf } from './props.js';

const STRIDE = 8; // x y z, nx ny nz, u v

/** Turns a geometry's vertices and normals: about X, then about Z, then about Y. */
function rotate(geometry, [rx, ry, rz]) {
  const v = geometry.vertices;
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  for (let i = 0; i < v.length; i += STRIDE) {
    for (const o of [0, 3]) {
      let x = v[i + o];
      let y = v[i + o + 1];
      let z = v[i + o + 2];
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      const x2 = x * cz - y1 * sz;
      const y2 = x * sz + y1 * cz;
      x = x2 * cy + z1 * sy;
      z = -x2 * sy + z1 * cy;
      v[i + o] = x;
      v[i + o + 1] = y2;
      v[i + o + 2] = z;
    }
  }
  geometry.version = (geometry.version ?? 0) + 1;
  return geometry;
}

/** Moves a geometry so that the centre of its bounding box is at `at`. */
function centre(geometry, [x, y, z]) {
  const v = geometry.vertices;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < v.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], v[i + k]);
      hi[k] = Math.max(hi[k], v[i + k]);
    }
  }
  return shift(geometry, [x, y, z].map((to, k) => to - (lo[k] + hi[k]) / 2));
}

/** Moves a geometry by `by`. */
function shift(geometry, by) {
  const v = geometry.vertices;
  for (let i = 0; i < v.length; i += STRIDE) for (let k = 0; k < 3; k++) v[i + k] += by[k];
  geometry.version = (geometry.version ?? 0) + 1;
  return geometry;
}

/** Turns a geometry that lies flat (a ring in the ground plane) into one that stands upright. */
function stand(geometry) {
  const v = geometry.vertices;
  for (let i = 0; i < v.length; i += STRIDE) {
    const y = v[i + 1];
    const z = v[i + 2];
    v[i + 1] = z;
    v[i + 2] = -y;
    const ny = v[i + 4];
    const nz = v[i + 5];
    v[i + 4] = nz;
    v[i + 5] = -ny;
  }
  geometry.version = (geometry.version ?? 0) + 1;
  return geometry;
}

/** Flattens or stretches a geometry along y, keeping it centred, and turns the normals with it. */
function squash(geometry, sy) {
  const v = geometry.vertices;
  for (let i = 0; i < v.length; i += STRIDE) {
    v[i + 1] *= sy;
    const nx = v[i + 3];
    const ny = v[i + 4] / sy;
    const nz = v[i + 5];
    const len = Math.hypot(nx, ny, nz) || 1;
    v[i + 3] = nx / len;
    v[i + 4] = ny / len;
    v[i + 5] = nz / len;
  }
  geometry.version = (geometry.version ?? 0) + 1;
  return geometry;
}

/** Un-indexes a geometry and gives every triangle its own flat normal. */
function facet(geometry) {
  const v = geometry.vertices;
  const idx = geometry.indices;
  const out = new Float32Array(idx.length * STRIDE);
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * STRIDE, idx[t + 1] * STRIDE, idx[t + 2] * STRIDE];
    const ux = v[b] - v[a];
    const uy = v[b + 1] - v[a + 1];
    const uz = v[b + 2] - v[a + 2];
    const wx = v[c] - v[a];
    const wy = v[c + 1] - v[a + 1];
    const wz = v[c + 2] - v[a + 2];
    let nx = uy * wz - uz * wy;
    let ny = uz * wx - ux * wz;
    let nz = ux * wy - uy * wx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    [a, b, c].forEach((s, k) => {
      const o = (t + k) * STRIDE;
      out[o] = v[s];
      out[o + 1] = v[s + 1];
      out[o + 2] = v[s + 2];
      out[o + 3] = nx;
      out[o + 4] = ny;
      out[o + 5] = nz;
      out[o + 6] = v[s + 6];
      out[o + 7] = v[s + 7];
    });
  }
  return { vertices: out, indices: new Uint32Array(Array.from({ length: idx.length }, (_, i) => i)), version: (geometry.version ?? 0) + 1 };
}

/** A box whose top is drawn in to `ridge` of its width and depth: 0 is a pyramid, 1 is the box. */
function roofGeometry(w, h, d, ridge) {
  const g = createBoxGeometry(w, h, d);
  const v = g.vertices;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < v.length; i += STRIDE) {
    low = Math.min(low, v[i + 1]);
    high = Math.max(high, v[i + 1]);
  }
  const mid = (low + high) / 2;
  for (let i = 0; i < v.length; i += STRIDE) {
    if (v[i + 1] > mid) {
      v[i] *= ridge;
      v[i + 2] *= ridge;
    }
  }
  return facet(g);
}

/** A ball of leaves (or of ore): an icosphere whose corners are pushed in and out, each by its own place. */
function clumpGeometry(r, sy) {
  const g = squash(createIcosphereGeometry(r, 1), sy);
  const v = g.vertices;
  for (let i = 0; i < v.length; i += STRIDE) {
    const [x, y, z] = [v[i] / r, v[i + 1] / r, v[i + 2] / r].map((k) => Math.round(k * 50) / 50); // vertices that share a place move together
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    const k = 0.86 + 0.28 * (n - Math.floor(n));
    v[i] *= k;
    v[i + 1] *= k;
    v[i + 2] *= k;
  }
  return facet(g);
}

/** A pointed blade along +z from the origin, folded along its middle, seen from both sides; its tip is `droop` down. */
function leafGeometry(length, width, droop) {
  const w = width / 2;
  const fold = width * 0.18;
  const P = [[0, 0, 0], [w, -droop * 0.2 + fold * 0.4, length * 0.42], [-w, -droop * 0.2 + fold * 0.4, length * 0.42], [0, -droop * 0.2 - fold, length * 0.42], [0, -droop, length]];
  const faces = [[0, 3, 1], [0, 2, 3], [3, 4, 1], [3, 2, 4]];
  const vertices = new Float32Array(P.flatMap((p) => [...p, 0, 1, 0, 0, 0]));
  return facet({ vertices, indices: new Uint32Array(faces.flatMap(([a, b, c]) => [a, b, c, a, c, b])) });
}

/** One part of a shape: its geometry, placed, and the colour the shape fixes for it (or undefined). */
function part([kind, ...rest]) {
  const options = typeof rest[rest.length - 1] === 'object' && rest[rest.length - 1] !== null ? rest.pop() : {};
  let geometry;
  switch (kind) {
    case 'box': geometry = createBoxGeometry(rest[0], rest[1], rest[2]); break;
    case 'roof': geometry = roofGeometry(rest[0], rest[1], rest[2], rest[3] ?? 0); break;
    case 'cyl': geometry = createCylinderGeometry(rest[0], rest[1], rest[2], rest[3] ?? 14); break;
    case 'cone': geometry = createConeGeometry(rest[0], rest[1], rest[2] ?? 14); break;
    case 'ball': geometry = squash(createIcosphereGeometry(rest[0], 1), rest[1] ?? 1); break;
    case 'torus': geometry = stand(createTorusGeometry(rest[0], rest[1], 10, 24)); break;
    case 'capsule': geometry = createCapsuleGeometry(rest[0], rest[1], 6, 12); break;
    case 'clump': geometry = clumpGeometry(rest[0], rest[1] ?? 1); break;
    case 'leaf': geometry = leafGeometry(rest[0], rest[1], rest[2] ?? 0); break;
    default: throw new Error(`unknown primitive "${kind}"`);
  }
  if ((kind === 'cyl' || kind === 'cone') && (rest[2] ?? 14) <= 8) geometry = facet(geometry); // few sides: flat faces
  if (options.rot) rotate(geometry, options.rot);
  if (kind === 'leaf') shift(geometry, options.at ?? [0, 0, 0]); // a leaf hangs on its base
  else centre(geometry, options.at ?? [0, 0, 0]);
  return { geometry, color: options.color };
}

/** Several geometries as one. */
function merge(all) {
  if (all.length === 1) return all[0];
  const vertices = new Float32Array(all.reduce((n, g) => n + g.vertices.length, 0));
  const indices = [];
  let at = 0;
  for (const g of all) {
    vertices.set(g.vertices, at);
    for (const i of g.indices) indices.push(i + at / STRIDE);
    at += g.vertices.length;
  }
  return { vertices, indices: new Uint32Array(indices), version: 1 };
}

/** shape name -> its layers (props.js, layersOf), each `{ geometry, color }`. */
export function buildShapes() {
  const out = {};
  for (const [shape, parts] of Object.entries(SHAPES)) {
    const built = parts.map(part);
    out[shape] = layersOf(shape).map((layer) => ({ geometry: merge(layer.map((i) => built[i].geometry)), color: built[layer[0]].color }));
  }
  return out;
}
