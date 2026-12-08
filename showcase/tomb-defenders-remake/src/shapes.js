// The geometry of every shape in props.js: low-poly primitives, built once, each with its lowest point at `base`.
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

/** Moves a geometry so that its lowest point is at `base`, and along z by `dz`. */
function place(geometry, base = 0, dz = 0) {
  const v = geometry.vertices;
  let low = Infinity;
  for (let i = 0; i < v.length; i += STRIDE) low = Math.min(low, v[i + 1]);
  const dy = base - low;
  for (let i = 0; i < v.length; i += STRIDE) {
    v[i + 1] += dy;
    v[i + 2] += dz;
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

/** Flattens or stretches a geometry along y, keeping it centred, and turns its normals with it. */
function squash(geometry, sy) {
  const v = geometry.vertices;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < v.length; i += STRIDE) {
    low = Math.min(low, v[i + 1]);
    high = Math.max(high, v[i + 1]);
  }
  const mid = (low + high) / 2;
  for (let i = 0; i < v.length; i += STRIDE) {
    v[i + 1] = mid + (v[i + 1] - mid) * sy;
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

function layer([kind, ...a]) {
  switch (kind) {
    case 'box': return place(createBoxGeometry(a[0], a[1], a[2]), a[3] ?? 0, a[4] ?? 0);
    case 'cyl': return place(createCylinderGeometry(a[0], a[1], a[2], 14), a[3] ?? 0);
    case 'cone': return place(createConeGeometry(a[0], a[1], a[3] ?? 14), a[2] ?? 0);
    case 'ball': return place(squash(createIcosphereGeometry(a[0], 1), a[1] ?? 1), a[2] ?? 0);
    case 'torus': return place(stand(createTorusGeometry(a[0], a[1], 10, 24)), 0);
    case 'capsule': return place(createCapsuleGeometry(a[0], a[1], 6, 12), 0);
    default: throw new Error(`unknown primitive "${kind}"`);
  }
}

/** shape name -> one geometry per layer. */
export function buildShapes() {
  const out = {};
  for (const [shape, layers] of Object.entries(SHAPES)) out[shape] = layers.map(layer);
  return out;
}
