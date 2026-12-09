// Renders a clip of one map to MP4: headless Chromium draws every frame (WebGPU on SwiftShader) and ffmpeg
// encodes them.
//
//   node tools/record.mjs [--map battle_island] [--seconds 12] [--fps 24] [--w 1280 --h 720] [--out <file.mp4>]
//                         [--seed <n>] [--from <seconds>]   (seed and from: the simulation a Battle map shows)
//
// Needs dist/index.html (`node build.mjs`) and ffmpeg (FFMPEG, or ~/.local/bin/ffmpeg, or ffmpeg on PATH).
// The camera follows the path in src/main.js: the whole map from above, then down to the original's framing.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const key = opt('--map', 'battle_island');
const seconds = Number(opt('--seconds', 12));
const fps = Number(opt('--fps', 24));
const W = Number(opt('--w', 1280));
const H = Number(opt('--h', 720));
const seed = opt('--seed', '1');
const from = opt('--from', '0');
const out = path.resolve(opt('--out', path.join(root, 'out', `${key}.mp4`)));
const page0 = path.join(root, 'dist/index.html');
if (!existsSync(page0)) throw new Error('dist/index.html is missing: run `node build.mjs` first');
mkdirSync(path.dirname(out), { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome`,
  args: [
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer',
    '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist',
  ],
});
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(`${pathToFileURL(page0).href}?capture=1&map=${key}&w=${W}&h=${H}&seconds=${seconds}&seed=${seed}&from=${from}`);
await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__, null, { timeout: 180000 });
const error = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
if (error) throw new Error(error);

const local = `${process.env.HOME}/.local/bin/ffmpeg`;
const ffmpeg = spawn(opt('--ffmpeg', process.env.FFMPEG ?? (existsSync(local) ? local : 'ffmpeg')), [
  '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const encoded = new Promise((resolve, reject) => ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`)))));

const frames = Math.round(seconds * fps);
const started = Date.now();
try {
  for (let i = 0; i < frames; i++) {
    const stats = await page.evaluate(([t, s]) => window.__renderFrame(t, s), [i / fps, seconds]);
    if (stats.blank) throw new Error(`frame ${i} is blank`);
    const jpeg = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ffmpeg.stdin.write(jpeg)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
    if (i % fps === 0) console.log(`frame ${i}/${frames} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  }
  ffmpeg.stdin.end();
  await encoded;
} finally {
  await browser.close();
}
console.log(`${out}: ${frames} frames, ${seconds} s at ${fps} fps`);
