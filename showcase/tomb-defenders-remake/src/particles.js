// The particles of game.dl, drawn as camera-facing billboards in one draw.
//
// How a record becomes motion is the original's (Li7/b; ParticleEffect.b and .d, read from its bytecode):
//
// - it starts at the entity, half its sprite's size up, at `offsetX/Y` times that size aside and `offsetZ` above;
// - it waits its `delay`, then moves by `velX/Y/Z` cells a second, `gravity` taking from the upward speed;
// - its size is `size` times the way from `startSize` to `endSize`, its colour the way from `startColor` to
//   `endColor`; `interpolation` (linear, pow2, pow4) bends both alike; `fadeInTime` fades it in.
//
// The original's axes are X and Y on the ground and Z up; here that is world X, world Z and world Y.
import { BillboardBatchRenderer3D } from '@holtjs/stage/entity';

/** Two tiles side by side: a soft round blob (0) and a hard chip (1), for the records with a `sprite`. */
function atlas() {
  const S = 64;
  const width = S * 2;
  const data = new Uint8Array(width * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      if (x < S) {
        const dx = ((x + 0.5) / S) * 2 - 1;
        const dy = ((y + 0.5) / S) * 2 - 1;
        data[i + 3] = Math.round(255 * Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy)) ** 1.5);
      } else {
        const u = ((x - S + 0.5) / S) * 2 - 1;
        const v = ((y + 0.5) / S) * 2 - 1;
        data[i + 3] = Math.abs(u) + Math.abs(v) * 0.6 < 0.8 ? 255 : 0;
      }
    }
  }
  return { width, height: S, data, filter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' };
}

/** The records whose picture is a hard chip; any other is a soft puff (the original's own pictures are not used). */
const CHIPS = new Set(['Shrapnel', 'Wood', 'Sparkles', 'WaterSplash']);

/** libGDX's Interpolation.Pow, in and out: where a particle is between its start and its end, at `a` of its life. */
const pow = (n) => (a) => (a <= 0.5 ? (a * 2) ** n / 2 : 1 - (2 - a * 2) ** n / 2);
const INTERPOLATION = { linear: (a) => a, pow2: pow(2), pow4: pow(4) };

export class Particles {
  constructor(scene, capacity = 4096) {
    this.capacity = capacity;
    this.live = [];
    this.renderer = scene
      .createRootEntity('Particles')
      .addComponent(BillboardBatchRenderer3D)
      .configure({ capacity, map: atlas(), atlasCols: 2, atlasRows: 1, mode: 'spherical', anchorY: 0.5, unlit: true, alphaMode: 'BLEND', castShadow: false, receiveShadow: false });
    this.renderer.setBillboards([]);
  }

  /**
   * One particle of a parsed record (see fx.js): `at` is [x, y, z] in the world where its entity stands, `size` how
   * many cells the entity's sprite is wide, `scale` multiplies the particle's size, `follow` is an entity whose
   * movement it keeps (for the effects that attach).
   */
  spawn(def, at, { scale = 1, size = 1, follow = null, random = Math.random } = {}) {
    if (this.live.length >= this.capacity) return;
    const pick = ([a, b]) => a + random() * (b - a);
    const full = pick(def.size) * scale;
    this.live.push({
      def,
      x: at[0] + pick(def.offsetX) * size,
      y: at[1] + 0.5 * size + pick(def.offsetZ),
      z: at[2] + pick(def.offsetY) * size,
      vx: pick(def.velX),
      vy: pick(def.velZ),
      vz: pick(def.velY),
      age: -pick(def.delay),
      life: pick(def.time),
      fadeIn: pick(def.fadeInTime),
      size0: full * pick(def.startSize),
      size1: full * pick(def.endSize),
      tile: CHIPS.has(def.sprite) ? 1 : 0,
      follow,
      fx: follow ? follow.x : 0,
      fy: follow ? follow.y : 0,
    });
  }

  /** Ages every particle by `dt` seconds and hands the live ones to the renderer. */
  update(dt) {
    const live = [];
    const items = [];
    for (const p of this.live) {
      p.age += dt;
      if (p.age >= p.life) continue;
      const def = p.def;
      if (p.follow) {
        if (p.follow.removed) continue;
        p.x += p.follow.x - p.fx;
        p.z += p.follow.y - p.fy;
        p.fx = p.follow.x;
        p.fy = p.follow.y;
      }
      if (p.age < 0) {
        live.push(p); // still waiting: it is neither moved nor drawn
        continue;
      }
      p.vy -= def.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const e = (INTERPOLATION[def.interpolation] ?? INTERPOLATION.linear)(p.age / p.life);
      const mix = (a, b) => a + (b - a) * e;
      const [c0, c1] = [def.startColor, def.endColor];
      const size = mix(p.size0, p.size1);
      const opacity = Math.min(1, Math.max(0, mix(c0[3], c1[3]) * (p.age < p.fadeIn ? p.age / p.fadeIn : 1)));
      live.push(p);
      p.tint = [mix(c0[0], c1[0]), mix(c0[1], c1[1]), mix(c0[2], c1[2])]; // its colour now: what it lights the place in, too
      // the renderer takes a colour as 0..1 or as a number: anything above 1 is clipped to white
      items.push({ position: [p.x, p.y, p.z], width: size, height: size, color: p.tint, opacity, tileIndex: p.tile });
    }
    this.live = live;
    this.renderer.setBillboards(items);
  }

  clear() {
    this.live = [];
    this.renderer.setBillboards([]);
  }
}
