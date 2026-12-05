// The offline renderer draws the ground from a cache of chunk canvases, cut from the tileset by each frame's
// rectangle. When those cuts and the tileset disagree the ground is mostly missing, and the recorder still exits 0
// with a digest. This looks at one rendered frame instead: next to none of it may be the bare background.
// Usage: node tools/dbg/frame-check.mjs   (after `node tools/headless.mjs --dry --seconds 1`, which writes the bundle)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';

const bundle = path.resolve('out/headless-bundle.mjs');
const mod = await import(pathToFileURL(bundle).href);
const { stage } = await mod.bootHeadless({ atlasPaths: ['assets/atlas.webp', 'assets/atlas-1.webp'], fps: 60 });
stage.step(60);
const img = await loadImage(stage.toPng());
const cv = createCanvas(img.width, img.height);
const ctx = cv.getContext('2d');
ctx.drawImage(img, 0, 0);
const { data } = ctx.getImageData(0, 0, img.width, img.height);
// The colours the page clears to (the page's own `#0b1114`, the game's `#17222b` and the recorder's `#12161f`): a
// frame with its ground drawn shows next to none of them, a frame without its ground is mostly one of them.
const bare = [[0x0b, 0x11, 0x14], [0x17, 0x22, 0x2b], [0x12, 0x16, 0x1f]];
let empty = 0;
for (let i = 0; i < data.length; i += 4) {
  for (const [r, g, b] of bare) {
    if (Math.abs(data[i] - r) <= 8 && Math.abs(data[i + 1] - g) <= 8 && Math.abs(data[i + 2] - b) <= 8) { empty++; break; }
  }
}
const share = empty / (data.length / 4);
stage.destroy();
const ok = share < 0.05;
console.log(`${ok ? 'PASS' : 'FAIL'}  the offline frame has its ground  — ${(share * 100).toFixed(1)}% of the frame is the bare background colour; under 5% expected`);
process.exit(ok ? 0 : 1);
