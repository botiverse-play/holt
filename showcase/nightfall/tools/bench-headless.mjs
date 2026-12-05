// Per-frame cost of the headless pipeline (createHeadlessStage on the Canvas2D renderer), split into parts:
//   sim    – the game's own step(): rules, AI, particles
//   draw   – the rest of the game's update(): drawWorld + updateUi, i.e. issuing the canvas draw calls
//   raster – what the engine does in stage.step() outside update(): the Canvas2D render and its readback
//   flush  – reading one pixel back, which makes Skia rasterize what was just drawn instead of leaving it to the encoder
//   encode – canvas → JPEG
//   pipe   – writing the frame to ffmpeg, back-pressure included
// The same script runs under Node and under Bun, so the two can be compared.
// With --draws it also says which sources the canvas drawImage calls come from and what each costs per frame.
// Usage: node tools/bench-headless.mjs [--frames 900] [--fps 60] [--draws]     (or: bun tools/bench-headless.mjs …)
import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const frames = opt('frames', 900);
const byDraws = args.includes('--draws');
const sliced = args.includes('--slice');
const noVideo = args.includes('--no-video'); // no ffmpeg: the frame is encoded but not piped, so its CPU use does not disturb the timings // draw atlas frames from small per-frame canvases (see tools/headless-entry.js)
const fps = opt('fps', 60);
const runtime = typeof Bun !== 'undefined' ? `bun ${Bun.version}` : `node ${process.version}`;
const cache = path.join(homedir(), '.cache/ms-playwright');
fs.mkdirSync(path.join(root, 'out'), { recursive: true });

const bundle = await build({
  entryPoints: [path.join(here, 'headless-entry.js')], bundle: true, platform: 'node', format: 'esm', write: false,
  external: ['@napi-rs/canvas'], loader: { '.png': 'empty', '.webp': 'empty', '.json': 'json' }, logLevel: 'warning',
});
const bundleFile = path.join(root, 'out/headless-bundle.mjs');
fs.writeFileSync(bundleFile, bundle.outputFiles[0].text);
const tBoot = performance.now();
const mod = await import(pathToFileURL(bundleFile).href);
const { stage, scene } = await mod.bootHeadless({ atlasPaths: ['atlas.webp', 'atlas-1.webp'].map((f) => path.join(root, 'assets', f)), fps });
const bootMs = performance.now() - tBoot;

// Time the nested calls by wrapping each one: stage.step ⊃ scene.update ⊃ scene.step.
const acc = { sim: 0, update: 0, stage: 0, flush: 0, encode: 0, pipe: 0 };
const wrap = (obj, name, key) => {
  const inner = obj[name].bind(obj);
  obj[name] = (...a) => {
    const t = performance.now();
    const r = inner(...a);
    acc[key] += performance.now() - t;
    return r;
  };
};
wrap(scene, 'step', 'sim');
wrap(scene, 'update', 'update');
wrap(stage, 'step', 'stage');
// --slice: @napi-rs/canvas takes time proportional to the size of the source of a drawImage, so every sprite drawn
// out of the 4096×2467 atlas costs about 0.4 ms. Cut each atlas frame out once and draw from that small canvas.
if (sliced) {
  const { createCanvas } = await import('@napi-rs/canvas');
  const ctx = stage.canvas.getContext('2d');
  const inner = ctx.drawImage.bind(ctx);
  const slices = new Map(); // per big source: source rect → a small canvas holding just that part
  ctx.drawImage = (img, ...a) => {
    if (a.length !== 8 || !img || img.width * img.height < 1e6) return inner(img, ...a);
    const [sx, sy, sw, sh] = a;
    let perSource = slices.get(img);
    if (!perSource) slices.set(img, (perSource = new Map()));
    const key = `${sx},${sy},${sw},${sh}`;
    let piece = perSource.get(key);
    if (!piece) {
      piece = createCanvas(sw, sh);
      piece.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      perSource.set(key, piece);
    }
    return inner(piece, 0, 0, sw, sh, ...a.slice(4));
  };
}
const bot = mod.installBot(scene, fps, () => stage.step(1));

const outFile = path.join(root, `out/bench-${runtime.startsWith('bun') ? 'bun' : 'node'}.webm`);
const ffmpeg = noVideo ? null : spawn(path.join(cache, 'ffmpeg-1013/ffmpeg-linux'), [
  '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', 'pipe:0',
  '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-crf', '36', '-b:v', '0', '-pix_fmt', 'yuv420p', outFile,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((resolve, reject) => {
  if (!ffmpeg) return resolve();
  ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  ffmpeg.on('error', reject);
});
const encode = (canvas) => (canvas.encodeSync ? canvas.encodeSync('jpeg', 92) : canvas.toBuffer('image/jpeg', 92));

// --draws: time every drawImage on the stage canvas, grouped by what it draws from.
const draws = new Map();
if (byDraws) {
  const ctx = stage.canvas.getContext('2d');
  const inner = ctx.drawImage.bind(ctx);
  ctx.drawImage = (img, ...rest) => {
    const t = performance.now();
    const r = inner(img, ...rest);
    const key = `${img?.constructor?.name ?? typeof img} ${img?.width}×${img?.height}`;
    const e = draws.get(key) ?? { calls: 0, ms: 0 };
    e.calls++;
    e.ms += performance.now() - t;
    draws.set(key, e);
    return r;
  };
}

const warm = Math.min(60, Math.floor(frames / 4)); // frames left out of the steady-state figures
const marks = [];
const t0 = performance.now();
for (let i = 0; i < frames; i++) {
  bot();
  const tf = performance.now();
  stage.canvas.getContext('2d').getImageData(0, 0, 1, 1);
  acc.flush += performance.now() - tf;
  const t1 = performance.now();
  const jpeg = encode(stage.canvas);
  const t2 = performance.now();
  if (ffmpeg && !ffmpeg.stdin.write(jpeg)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
  const t3 = performance.now();
  acc.encode += t2 - t1;
  acc.pipe += t3 - t2;
  marks.push(t3 - t0);
}
ffmpeg?.stdin.end();
await done;
const wallMs = performance.now() - t0;
stage.destroy();

const n = frames - warm;
const ms = (v) => v / n;
const sim = ms(acc.sim);
const draw = ms(acc.update - acc.sim);
const raster = ms(acc.stage - acc.update);
const flush = ms(acc.flush);
const enc = ms(acc.encode);
const pipe = ms(acc.pipe);
const total = sim + draw + raster + flush + enc + pipe;
const row = (name, v) => `${name.padEnd(8)}${v.toFixed(2).padStart(8)} ms  ${(100 * v / total).toFixed(0).padStart(3)}%`;
console.log(`${runtime}: ${frames} frames at ${fps} fps, boot ${bootMs.toFixed(0)} ms, wall ${(wallMs / 1000).toFixed(1)} s (${(wallMs / frames).toFixed(2)} ms per frame, first ${warm} frames included)`);
console.log(`steady state, mean of the last ${n} frames:`);
console.log(row('sim', sim));
console.log(row('draw', draw));
console.log(row('raster', raster));
console.log(row('flush', flush));
console.log(row('encode', enc));
console.log(row('pipe', pipe));
console.log(`${'total'.padEnd(8)}${total.toFixed(2).padStart(8)} ms  → ${(1000 / total).toFixed(1)} frames per second`);
if (byDraws) {
  const sum = [...draws.values()].reduce((a, e) => a + e.ms, 0);
  console.log(`drawImage calls on the stage canvas, mean of the last ${n} frames: ${(sum / n).toFixed(1)} ms per frame`);
  for (const [key, e] of [...draws.entries()].sort((a, b) => b[1].ms - a[1].ms).slice(0, 12)) {
    console.log(`  ${(e.ms / n).toFixed(2).padStart(8)} ms  ${(e.calls / n).toFixed(0).padStart(6)} calls  ${key}`);
  }
}
console.log(JSON.stringify({ runtime, frames, bootMs: Math.round(bootMs), wallMs: Math.round(wallMs), sim, draw, raster, flush, encode: enc, pipe, total }));
