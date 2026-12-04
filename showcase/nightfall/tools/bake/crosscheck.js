// Cross-check page: bakes the same model definitions with this project's baker and with @holtjs/craft/three,
// then compares the sprites pixel by pixel. Bundled and driven by tools/bake/crosscheck.mjs.
import * as THREE from 'three';
import { createThreeBaker } from '@holtjs/craft/three';
import { VIEW, createStage, bakeDef } from './core.js';
import { env } from './models/env.js';
import { struct } from './models/struct.js';
import { items } from './models/items.js';
import { tools } from './models/tools.js';
import { chars } from './models/chars.js';

const view = {
  yaw: VIEW.yaw, pitch: VIEW.pitch, scale: VIEW.scale, pad: VIEW.pad,
  outlinePx: VIEW.outlinePx, outlineColor: VIEW.outlineColor, outlineAlpha: VIEW.outlineAlpha, trim: false,
};
const nonZero = (buf) => {
  let n = 0;
  for (let i = 0; i < buf.length; i += 4) if (buf[i] + buf[i + 1] + buf[i + 2] > 0) n++;
  return n;
};

window.__crosscheck = ({ names, clips }) => {
  const stage = createStage();
  const craft = createThreeBaker(THREE, view);
  const all = [...env, ...struct, ...items, ...tools, ...chars];
  const known = all.map((d) => d.name);
  const rows = [];
  for (const def of all) {
    if (!names.includes(def.name)) continue;
    // Clips this baker skips are left out for both, so the two frame lists line up.
    const d = def.clips ? { ...def, clips: Object.fromEntries(Object.entries(def.clips).filter(([c]) => clips.includes(c) && !def.clips[c].skip)) } : def;
    const mine = bakeDef(stage, d);
    const theirs = craft.bakeDef(d);
    const sameNames = mine.length === theirs.length && mine.every((m, i) => m.name === theirs[i].name);
    let worst = 0, sum = 0, n = 0, sizeMismatch = 0, anchorDelta = 0, frames = 0, coreWorst = 0, coreSum = 0, coreN = 0;
    for (let i = 0; i < Math.min(mine.length, theirs.length); i++) {
      const a = mine[i].sprite;
      const b = theirs[i].sprite;
      frames++;
      if (a.w !== b.w || a.h !== b.h) { sizeMismatch++; continue; }
      const ca = a.canvas.getContext('2d').getImageData(0, 0, a.w, a.h).data;
      const cb = b.rgba;
      for (let y = 0; y < a.h; y++) {
        for (let x = 0; x < a.w; x++) {
          const p = (y * a.w + x) * 4;
          if (ca[p + 3] === 0 && cb[p + 3] === 0) continue;
          for (let c = 0; c < 4; c++) {
            const df = Math.abs(ca[p + c] - cb[p + c]);
            if (df > worst) worst = df;
            sum += df;
          }
          n += 4;
          // Core = this pixel and its eight neighbours are fully opaque in both sprites: no outline, no edge.
          let core = x > 0 && y > 0 && x < a.w - 1 && y < a.h - 1;
          for (let dy = -1; core && dy <= 1; dy++) {
            for (let dx = -1; core && dx <= 1; dx++) {
              const q = ((y + dy) * a.w + (x + dx)) * 4 + 3;
              if (ca[q] !== 255 || cb[q] !== 255) core = false;
            }
          }
          if (core) {
            for (let c = 0; c < 3; c++) {
              const df = Math.abs(ca[p + c] - cb[p + c]);
              if (df > coreWorst) coreWorst = df;
              coreSum += df;
            }
            coreN += 3;
          }
        }
      }
      anchorDelta = Math.max(anchorDelta, Math.abs(a.ax[0] - b.ax[0]), Math.abs(a.ax[1] - b.ax[1]));
      for (const k of Object.keys(a.anchors ?? {})) {
        const hb = b.anchors?.[k];
        if (hb) anchorDelta = Math.max(anchorDelta, Math.abs(a.anchors[k][0] - hb[0]), Math.abs(a.anchors[k][1] - hb[1]));
      }
    }
    rows.push({
      name: def.name, frames, sameNames, sizeMismatch, worstDiff: worst, meanDiff: n ? Number((sum / n).toFixed(3)) : null,
      anchorDelta, coreWorst, coreMean: coreN ? Number((coreSum / coreN).toFixed(3)) : null, corePixels: coreN / 3,
      size: [mine[0].sprite.w, mine[0].sprite.h], craftSize: [theirs[0].sprite.w, theirs[0].sprite.h],
      meta: JSON.stringify(theirs[0]?.meta ?? {}),
    });
  }

  // Trim: the cropped sprite must be the untrimmed one cut at the offset, with the origin and anchors moved by it.
  const tower = struct.find((d) => d.name === 'struct/tower_arrow');
  const u = craft.renderSprite(tower.build(), { trim: false });
  const t = craft.renderSprite(tower.build(), { trim: true });
  let trimDiff = 0;
  for (let y = 0; y < t.h; y++) {
    for (let x = 0; x < t.w; x++) {
      for (let c = 0; c < 4; c++) {
        const i = ((y + t.trimOffset[1]) * u.w + (x + t.trimOffset[0])) * 4 + c;
        const j = (y * t.w + x) * 4 + c;
        trimDiff = Math.max(trimDiff, Math.abs(u.rgba[i] - t.rgba[j]));
      }
    }
  }
  const trim = {
    untrimmed: [u.w, u.h], trimmed: [t.w, t.h], offset: t.trimOffset, cropIdentical: trimDiff === 0,
    origin: { untrimmed: u.ax, trimmed: t.ax, expected: [u.ax[0] - t.trimOffset[0], u.ax[1] - t.trimOffset[1]] },
    saved: Number((1 - (t.w * t.h) / (u.w * u.h)).toFixed(3)),
  };

  // Normal and emissive channels.
  const craft2 = createThreeBaker(THREE, { ...view, bakeNormals: true, bakeEmissive: true });
  const fire = struct.find((d) => d.name === 'struct/campfire#0');
  const s = craft2.renderSprite(fire.build(), {});
  const channels = {
    normalPixels: s.normalRgba ? nonZero(s.normalRgba) : 0,
    emissivePixels: s.emissiveRgba ? nonZero(s.emissiveRgba) : 0,
    emissiveCenter: s.emissiveCenter ?? null,
    emissivePower: s.emissivePower ?? null,
    size: [s.w, s.h],
  };

  // A packed atlas through the public path.
  const craftTrim = createThreeBaker(THREE, { ...view, trim: true });
  const { atlas } = craftTrim.bakeGroups({ sample: [tower, fire, items.find((d) => d.name === 'items/axe')] }, { atlasWidth: 512 });
  const first = Object.values(atlas.json.frames)[0];
  const atlasInfo = {
    size: [atlas.width, atlas.height], frames: Object.keys(atlas.json.frames), trimSavedRatio: atlas.trimSavedRatio,
    pngBytes: atlas.toPng().length, normalPng: atlas.toNormalPng()?.length ?? null, jsonKeys: Object.keys(atlas.json), frameKeys: Object.keys(first),
  };
  return { view, unknown: names.filter((n) => !known.includes(n)), rows, trim, channels, atlas: atlasInfo };
};
