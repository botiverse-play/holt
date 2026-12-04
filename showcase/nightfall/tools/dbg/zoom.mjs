// Crop a region of a PNG and scale it up, for looking at baked sprites closely.
// Usage: node tools/dbg/zoom.mjs <in.png> <out.png> [x y w h] [scale]   (no region = the whole image)
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';

const [src, out, x = 0, y = 0, w = 0, h = 0, k = 3] = process.argv.slice(2);
const img = await loadImage(src);
const rx = Number(x), ry = Number(y), rw = Number(w) || img.width, rh = Number(h) || img.height, s = Number(k);
const cv = createCanvas(Math.round(rw * s), Math.round(rh * s));
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
ctx.fillStyle = '#7d9a52';
ctx.fillRect(0, 0, cv.width, cv.height);
ctx.drawImage(img, rx, ry, rw, rh, 0, 0, cv.width, cv.height);
writeFileSync(out, cv.toBuffer('image/png'));
console.log(`${out}: ${cv.width}x${cv.height}`);
