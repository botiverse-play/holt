// How long one drawImage takes for sources of different size under @napi-rs/canvas: the cost follows the size of the
// SOURCE, not of the part drawn, so drawing sprites out of one big atlas is slow. Usage: node tools/dbg/draw-bench.mjs
import fs from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
const root = process.argv[2];
const img = await loadImage(fs.readFileSync(`${root}/assets/atlas.webp`));
const atlas = createCanvas(img.width, img.height);
atlas.getContext('2d').drawImage(img, 0, 0);
const dst = createCanvas(1280, 720);
const ctx = dst.getContext('2d');
const bench = (src, label) => {
  const t = performance.now();
  for (let i = 0; i < 1000; i++) ctx.drawImage(src, (i * 37) % 4000, (i * 91) % 2300, 64, 96, (i * 13) % 1200, (i * 7) % 600, 96, 144);
  ctx.getImageData(0, 0, 1, 1);
  console.log(`${label.padEnd(28)} ${((performance.now() - t) / 1000).toFixed(3)} ms per call`);
};
for (let round = 0; round < 2; round++) {
  bench(atlas, `canvas ${atlas.width}x${atlas.height}`);
  bench(img, `image ${img.width}x${img.height}`);
  // a small canvas as the source, for scale
  const small = createCanvas(256, 256);
  small.getContext('2d').drawImage(atlas, 0, 0, 256, 256, 0, 0, 256, 256);
  bench(small, 'canvas 256x256');
}
