// Draws the home-screen icons of 孤岛守夜 from the atlas: the survivor by the campfire at night, and the name.
// Usage: bun tools/icons.mjs   → assets/pwa/icon-512.png, icon-192.png, icon-maskable-512.png, apple-touch-icon.png
// The icons are committed (like the atlas is); build.mjs only copies them next to the page.
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs/promises';
import path from 'node:path';

const atlas = JSON.parse(await fs.readFile('assets/atlas.json', 'utf8'));
const pages = await Promise.all(['atlas.webp', 'atlas-1.webp'].map((f) => loadImage(path.join('assets', f))));
const font = GlobalFonts.families.map((f) => f.family).find((f) => /^Noto Sans SC$|^Noto Sans CJK SC$|^WenQuanYi Zen Hei$/.test(f));
if (!font) throw new Error('no CJK font found for the icon');

/** One frame of the atlas, scaled, with its anchor at (x, y). */
function sprite(c, name, x, y, scale) {
  const f = atlas.frames[name];
  const img = pages[f.page ?? 0];
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, f.x, f.y, f.w, f.h, x - f.ax * scale, y - f.ay * scale, f.w * scale, f.h * scale);
}

function draw(size, maskable) {
  const cv = createCanvas(size, size);
  const c = cv.getContext('2d');
  const k = size / 512;
  c.scale(k, k);
  // The night: a sky that lightens toward the ground, and the fire's glow.
  const sky = c.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#0a1320');
  sky.addColorStop(0.62, '#16283a');
  sky.addColorStop(1, '#0d1519');
  c.fillStyle = sky;
  c.fillRect(0, 0, 512, 512);
  const glow = c.createRadialGradient(300, 330, 10, 300, 330, 300);
  glow.addColorStop(0, 'rgba(255, 176, 72, 0.55)');
  glow.addColorStop(0.45, 'rgba(255, 140, 50, 0.18)');
  glow.addColorStop(1, 'rgba(255, 140, 50, 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 512, 512);
  // A few stars.
  c.fillStyle = 'rgba(255, 246, 220, 0.75)';
  for (const [x, y, r] of [[70, 64, 2.2], [150, 110, 1.6], [228, 48, 1.8], [392, 84, 2.4], [452, 150, 1.5], [330, 36, 1.4], [96, 176, 1.3]]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  // The ground the two stand on.
  c.fillStyle = '#0a0f10';
  c.beginPath();
  c.ellipse(256, 352, 250, 56, 0, 0, Math.PI * 2);
  c.fill();
  // A maskable icon is cropped by the system: everything that matters stays inside the middle 80 %.
  if (maskable) {
    c.translate(256, 256);
    c.scale(0.78, 0.78);
    c.translate(-256, -256);
  }
  sprite(c, 'chars/survivor/idle/d3/f0', 170, 340, 2.5);
  sprite(c, 'struct/campfire#0', 316, 340, 2.0);
  // The name.
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  // Small enough to stay inside a round mask: the corners of the name are 245 px from the centre of a 512 px icon.
  c.font = `900 64px "${font}"`;
  c.lineWidth = 12;
  c.strokeStyle = '#140d08';
  c.strokeText('孤岛守夜', 256, 458);
  c.fillStyle = '#ffe2a0';
  c.fillText('孤岛守夜', 256, 458);
  return cv;
}

await fs.mkdir('assets/pwa', { recursive: true });
for (const [file, size, maskable] of [['icon-512.png', 512, false], ['icon-192.png', 192, false], ['icon-maskable-512.png', 512, true], ['apple-touch-icon.png', 180, false]]) {
  await fs.writeFile(path.join('assets/pwa', file), draw(size, maskable).toBuffer('image/png'));
  console.log('wrote', file, size);
}
