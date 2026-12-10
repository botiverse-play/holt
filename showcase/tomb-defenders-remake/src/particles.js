// The particles of game.dl, drawn as camera-facing billboards in one draw.
//
// A particle is a small quad with a colour and an opacity that change over its life, as the sheet's particle
// records describe: `size` or `startSize`/`endSize`, `startColor`/`endColor`, `time`, `fadeInTime`,
// `interpolation: pow4`, and either a throw (`offsetX/Y/Z`, `velX/Y/Z`, `gravity`) or a drift (`minOffset`/
// `maxOffset`, `minDirection`/`maxDirection`, `minSpeed`/`maxSpeed`). The original's axes are X and Y on the
// ground and Z up; here that is world X, world Z and world Y.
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
   * One particle of a parsed record (see fx.js) at a place: `at` is [x, y, z] in the world, `scale` multiplies
   * its size, `follow` an entity whose movement it keeps (for the emitters that attach).
   */
  spawn(def, at, { scale = 1, follow = null, random = Math.random } = {}) {
    if (this.live.length >= this.capacity) return;
    const pick = ([a, b]) => a + random() * (b - a);
    const p = {
      def,
      x: at[0],
      y: at[1],
      z: at[2],
      age: -pick(def.delay),
      life: pick(def.time),
      tile: def.sprite ? 1 : 0,
      scale,
      follow,
      fx: follow ? follow.x : 0,
      fy: follow ? follow.y : 0,
      rgb: [255, 255, 255],
      alpha: 0,
      size: 0,
    };
    if (def.throw) {
      p.x += pick(def.offsetX);
      p.y += pick(def.offsetZ);
      p.z += pick(def.offsetY);
      p.vx = pick(def.velX);
      p.vy = pick(def.velZ);
      p.vz = pick(def.velY);
      p.size0 = pick(def.size) * scale;
      p.size1 = p.size0;
    } else {
      // a drift: a random place between the two offsets, moving in a random direction between the two, at a
      // random speed between the two (the record gives the bounds, not the values)
      const between = (lo, hi, i) => lo[i] + random() * (hi[i] - lo[i]);
      const speed = def.speed[0] + random() * (def.maxSpeed[0] - def.speed[0]);
      p.ox = between(def.minOffset, def.maxOffset, 0);
      p.oz = between(def.minOffset, def.maxOffset, 1);
      // the unit of `speed` is not read from the original yet: taken as tiles per frame of a 60 Hz picture
      p.dx = between(def.minDirection, def.maxDirection, 0) * speed * 60;
      p.dz = between(def.minDirection, def.maxDirection, 1) * speed * 60;
      p.size0 = def.startSize * scale;
      p.size1 = def.endSize * scale;
    }
    this.live.push(p);
  }

  /** Ages every particle by `dt` seconds and hands the live ones to the renderer. */
  update(dt) {
    const live = [];
    const items = [];
    for (const p of this.live) {
      p.age += dt;
      if (p.age >= p.life) continue;
      const k = Math.max(0, p.age / p.life);
      const def = p.def;
      let px = p.x;
      let pz = p.z;
      if (p.follow) {
        if (p.follow.removed) continue;
        p.x += p.follow.x - p.fx;
        p.z += p.follow.y - p.fy;
        p.fx = p.follow.x;
        p.fy = p.follow.y;
      }
      if (def.throw) {
        p.vy -= def.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        px = p.x;
        pz = p.z;
      } else {
        // a drift stays at the height it was emitted at: its place is where it was emitted, plus its offset, plus
        // its direction times the time it has lived (p.x and p.z are where it was emitted, kept with what it follows)
        const t = Math.max(0, p.age);
        px = p.x + p.ox + p.dx * t;
        pz = p.z + p.oz + p.dz * t;
      }
      const f = def.pow4 ? k * k * k * k : k;
      const c0 = def.startColor;
      const c1 = def.endColor;
      const fadeIn = def.fadeInTime > 0 && p.age < def.fadeInTime ? p.age / def.fadeInTime : 1;
      p.alpha = Math.max(0, (c0[3] + (c1[3] - c0[3]) * f) * fadeIn);
      p.size = p.size0 + (p.size1 - p.size0) * k;
      p.rgb[0] = Math.round(255 * (c0[0] + (c1[0] - c0[0]) * f));
      p.rgb[1] = Math.round(255 * (c0[1] + (c1[1] - c0[1]) * f));
      p.rgb[2] = Math.round(255 * (c0[2] + (c1[2] - c0[2]) * f));
      live.push(p);
      // the renderer takes a colour as 0..1 or as a number: anything above 1 is clipped to white
      items.push({ position: [px, p.y, pz], width: p.size, height: p.size, color: [p.rgb[0] / 255, p.rgb[1] / 255, p.rgb[2] / 255], opacity: p.alpha, tileIndex: p.tile });
    }
    this.live = live;
    this.renderer.setBillboards(items);
  }

  clear() {
    this.live = [];
    this.renderer.setBillboards([]);
  }
}
