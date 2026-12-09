// The geometry of every shape in props.js: low-poly primitives, built once, each part with its own place and colour.
import {
  createBoxGeometry,
  createCapsuleGeometry,
  createConeGeometry,
  createCylinderGeometry,
  createIcosphereGeometry,
  createTorusGeometry,
} from '@holtjs/stage/entity';
import { SHAPES } from './props.js';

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
  const to = [x, y, z];
  for (let i = 0; i < v.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) v[i + k] += to[k] - (lo[k] + hi[k]) / 2;
  }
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
    default: throw new Error(`unknown primitive "${kind}"`);
  }
  if ((kind === 'cyl' || kind === 'cone') && (rest[2] ?? 14) <= 8) geometry = facet(geometry); // few sides: flat faces
  if (options.rot) rotate(geometry, options.rot);
  centre(geometry, options.at ?? [0, 0, 0]);
  return { geometry, color: options.color };
}

/** shape name -> its parts, each `{ geometry, color }`. */
export function buildShapes() {
  const out = {};
  for (const [shape, parts] of Object.entries(SHAPES)) out[shape] = parts.map(part);
  return out;
}
