// Day and night, as the original lights its world (DayColor, LightMap, LightRenderer, Environment and the shaders;
// docs/original-behaviour.md §1).
//
// The original draws what gives light into a map of light — a soft round spot each, added up — and multiplies what
// it shows by  min(light + the hour's colour, 1).  Here the frame is drawn in full daylight by the 3D renderer, and
// the page then multiplies it by the same thing: a canvas filled with the hour's colour, with the spots added
// (a canvas's `lighter` stops at white, as the min does). By day the hour's colour is white and nothing is done.
import { projectTo } from './pointer.js';
import { groundAt } from './show.js';

/** How many lights the original shows at once (LightMap.c). */
const LIGHTS = 64;
/** How fast the colours leave the world, and come back (Environment.c). */
const FADE = 0.25;

/** DayColor's keys: r, g, b and the brightness. */
const A = [0, 0, 0.01, 0.05];
const B = [0, 0, 0.005, 0.025];
const C = [0.4, 0.071, 0.2, 0.9];
const D = [0.1, 0.1, 0.1, 1];
const E = [0.25, 0.126, 0.3, 0.8];
const F = [0.3, 0.1, 0.15, 0.2];

const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** DayColor.b: the hour's colour at `time` seconds into the day (a day is 1440). */
export function dayColor(time) {
  const h = time / 360;
  if (h < 0.8) return lerp(A, B, h * 1.25);
  if (h < 1) return lerp(B, C, (h - 0.8) * 5);
  if (h < 2) return lerp(C, D, h - 1);
  if (h < 3) return lerp(D, E, h - 2);
  if (h < 3.2) return lerp(E, F, (h - 3) * 5);
  return lerp(F, A, (h - 3.2) * 1.25);
}

/** What the world is multiplied by where no light falls: [r, g, b], each 0..1. */
export function ambientAt(time) {
  const [r, g, b, a] = dayColor(time);
  return [r, g, b].map((v) => Math.min(1, v + a));
}

/** The time of day of a simulation, in whole seconds (WorldState.h). */
export const timeOfDay = (sim) => Math.ceil(sim.config.startTime + sim.state.total) % 1440;

/**
 * The lights of a world: [{ x, z, radius, rgb }] — `x`, `z` in the world, `radius` in cells. What gives light gives it
 * where it stands; what is worn or held, where its holder stands; what lies in a bag, or is in a structure, none
 * (GameScene.N 0x00bd–0x00ea, Entity.z). An explosion's particles light the place too (ParticleController.c).
 */
export function lightsOf(entities, particles = []) {
  const lights = [];
  for (const e of entities) {
    const light = e.dna?.record.light;
    if (!light || !e.active || e.removed || e.linkMode === 4) continue;
    if (e.inContainer && !e.equipped) continue;
    const at = e.holder() ?? e;
    lights.push({ x: at.x + 0.5, z: at.y + 0.5, radius: light.radius, rgb: [light.r, light.g, light.b] });
  }
  for (const p of particles) if (p.def.light > 0 && p.age >= 0 && p.tint) lights.push({ x: p.x, z: p.z, radius: p.def.light ** 2 / 4, rgb: p.tint });
  return lights.slice(0, LIGHTS);
}

/** The original's spot of light, from its middle to its edge: how much of the colour it adds (0..255). */
const SPOT = [251, 252, 252, 250, 247, 240, 230, 216, 202, 183, 166, 147, 131, 114, 102, 90, 81, 72, 65, 57, 52, 44, 38, 31, 25, 18, 13, 8, 5, 3, 1, 1];

/** How much of a light's colour falls `d` cells from its middle. The record's `radius` is how wide the spot is. */
export function falloff(d, radius) {
  const k = (d / (radius / 2)) * SPOT.length;
  const i = Math.floor(k);
  if (i >= SPOT.length) return 0;
  const a = SPOT[i];
  return (a + ((SPOT[i + 1] ?? 0) - a) * (k - i)) / 255;
}

/** What the world is multiplied by at a place: the formula of the shaders, which the canvas below follows. */
export function lightAt(x, z, ambient, lights) {
  const out = [...ambient];
  for (const l of lights) {
    const k = falloff(Math.hypot(x - l.x, z - l.z), l.radius);
    for (let i = 0; i < 3; i++) out[i] += l.rgb[i] * k;
  }
  return out.map((v) => Math.min(1, v));
}

/** How much colour the world loses (Environment.c): in a wave, after the battle is lost, and where the land is damp. */
export function fadeTarget(sim, x, y) {
  const damp = Math.min(100, Number(sim.terrainAt(Math.floor(x), Math.floor(y))?.record.humidity ?? 0));
  if (damp > 0) return (damp / 100) * 0.8;
  if (sim.state.waveActive) return 0.2;
  return sim.state.gameState === 2 ? 0.9 : 0;
}

const css = (rgb) => `rgb(${rgb.map((v) => Math.round(v * 255)).join(',')})`;

export class Night {
  /** `canvas` is what the page shows; `clock` fixes the time of day (the tools look at colours by daylight). */
  constructor({ canvas, world, clock = null }) {
    this.canvas = canvas;
    this.world = world;
    this.clock = clock;
    this.fade = 0;
    this.glow = 0.22; // how strongly a fire shows by day
    this.spots = new Map(); // colour -> a canvas with a spot of it
    this.map = document.createElement('canvas'); // the map of light: half the frame's size is enough for soft spots
    this.map.width = Math.ceil(canvas.width / 2);
    this.map.height = Math.ceil(canvas.height / 2);
    this.shown = { time: 720, ambient: [1, 1, 1], lights: 0 };
  }

  /** Ages the fading of the colours by `dt` seconds; `at` is [x, y, z], what the camera looks at. */
  update(dt, sim, at) {
    this.fade += (fadeTarget(sim, at[0], at[2]) - this.fade) * Math.min(1, dt * FADE);
  }

  spot(rgb) {
    const key = css(rgb.map((v) => Math.round(v * 15) / 15));
    let c = this.spots.get(key);
    if (!c) {
      const S = 64;
      c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      const g = c.getContext('2d');
      const picture = g.createImageData(S, S);
      const [r, gr, b] = rgb.map((v) => Math.round(v * 255));
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          picture.data.set([r, gr, b, Math.round(255 * falloff(Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2), S))], (y * S + x) * 4);
        }
      }
      g.putImageData(picture, 0, 0);
      this.spots.set(key, c);
    }
    return c;
  }

  /** Darkens the frame in `ctx`. `view.pose` says where the camera stands. */
  paint(ctx, view, sim, entities, particles) {
    const time = this.clock ?? timeOfDay(sim);
    const ambient = ambientAt(time);
    const { width, height } = this.canvas;
    const dark = ambient.some((v) => v < 1);
    const lights = dark ? lightsOf(entities, particles) : [];
    // By day the original's lights add nothing. A faint glow (the remake's own) still tells a burning fire from a cold one.
    const glow = this.glow * Math.max(0, Math.min(...ambient) - 0.5) * 2;
    if (glow > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = glow;
      for (const l of lightsOf(entities)) {
        if (l.rgb[2] > l.rgb[0] / 2) continue; // only what burns
        const y = groundAt(this.world, l.x, l.z);
        const r = Math.min(0.8, l.radius / 8);
        const [x0, y0] = projectTo(view, this.canvas, [l.x, y + 0.5, l.z]);
        const [x1] = projectTo(view, this.canvas, [l.x + r, y + 0.5, l.z - r]);
        const w = Math.abs(x1 - x0);
        ctx.drawImage(this.spot(l.rgb), x0 - w, y0 - w, 2 * w, 2 * w);
      }
      ctx.restore();
    }
    this.shown = { time, ambient, lights: lights.length };
    ctx.save();
    if (dark) {
      const g = this.map.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = css(ambient);
      g.fillRect(0, 0, this.map.width, this.map.height);
      g.globalCompositeOperation = 'lighter';
      for (const l of lights) {
        // the spot lies on the ground: the picture's axes are the ground's, as the camera sees them
        const y = groundAt(this.world, l.x, l.z);
        const r = l.radius / 2;
        const at = (dx, dz) => projectTo(view, this.map, [l.x + dx, y, l.z + dz]);
        const [x0, y0] = at(-r, 0);
        const [x1, y1] = at(r, 0);
        const [x2, y2] = at(0, -r);
        const [x3, y3] = at(0, r);
        const [cx, cy] = at(0, 0);
        g.setTransform(x1 - x0, y1 - y0, x3 - x2, y3 - y2, cx, cy);
        g.drawImage(this.spot(l.rgb), -0.5, -0.5, 1, 1);
      }
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(this.map, 0, 0, width, height);
    }
    if (this.fade > 0.005) {
      ctx.globalCompositeOperation = 'saturation'; // towards the grey of 0.3 r + 0.59 g + 0.11 b, as the shaders do it
      ctx.globalAlpha = this.fade;
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }
}
