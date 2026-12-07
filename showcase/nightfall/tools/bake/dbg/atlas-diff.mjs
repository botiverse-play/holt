// bun tools/bake/dbg/atlas-diff.mjs <old-dir> <new-dir>: every frame of the old atlas must be in the new one, pixel
// for pixel; and the frames the new one adds are listed.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

const [oldDir, newDir] = process.argv.slice(2);
const read = async (dir) => {
  const json = JSON.parse(fs.readFileSync(path.join(dir, 'atlas.json'), 'utf8'));
  const pages = await Promise.all(['atlas.webp', 'atlas-1.webp'].map(async (f) => {
    const img = await loadImage(path.join(dir, f));
    const cv = createCanvas(img.width, img.height);
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    return { ctx, w: img.width, h: img.height };
  }));
  return { json, pages };
};
const pixels = (atlas, f) => {
  const page = atlas.pages[f.page ?? 0];
  return page.ctx.getImageData(f.x, f.y, f.w, f.h).data;
};
const oldA = await read(oldDir);
const newA = await read(newDir);
const oldNames = Object.keys(oldA.json.frames);
let same = 0;
const changed = [];
const missing = [];
for (const name of oldNames) {
  const f = newA.json.frames[name];
  if (!f) { missing.push(name); continue; }
  const a = pixels(oldA, oldA.json.frames[name]);
  const b = pixels(newA, f);
  let diff = 0;
  if (a.length !== b.length) diff = Infinity;
  else for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
  if (diff === 0) same++;
  else changed.push(`${name} (${diff} bytes differ)`);
}
const added = Object.keys(newA.json.frames).filter((n) => !oldA.json.frames[n]);
console.log(`old frames ${oldNames.length}: identical in the new atlas ${same}, changed ${changed.length}, missing ${missing.length}`);
if (changed.length) console.log('changed:', changed.slice(0, 20).join(', '));
if (missing.length) console.log('missing:', missing.slice(0, 20).join(', '));
console.log(`new frames ${added.length}: ${added.join(' ')}`);
console.log(`sizes: old ${oldA.json.size.join('×')} / page 1 ${oldA.pages[1].w}×${oldA.pages[1].h}; new ${newA.json.size.join('×')} / page 1 ${newA.pages[1].w}×${newA.pages[1].h}`);
process.exit(changed.length || missing.length ? 1 : 0);
