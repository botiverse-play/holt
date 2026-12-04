// Records a scripted play-through to WebM by stepping the game deterministically (no real-time waiting):
// every video frame = debug.ff(1/fps) + one screenshot, piped straight into ffmpeg.
// Usage: node tools/record.mjs [out.webm] [--seconds 30] [--fps 60] [--dry]
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const outFile = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : 'out/nightfall-v4.webm');
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const seconds = opt('seconds', 30);
const fps = opt('fps', 60);
const dry = args.includes('--dry'); // --dry: no video, only the keyframe stills in out/frames (for checking a run quickly)
const cache = path.join(homedir(), '.cache/ms-playwright');

const browser = await chromium.launch({
  executablePath: path.join(cache, 'chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
await page.goto(pathToFileURL(path.resolve('dist/nightfall.html')).href + '?autostart=1');
await page.waitForFunction(() => window.__game, null, { timeout: 20000 });
await page.waitForTimeout(800);

// The bot lives in the page so each frame is one synchronous call: act, fast-forward 1/fps seconds, render.
const botBundle = await build({ entryPoints: [path.join(here, 'bot.js')], bundle: true, format: 'iife', globalName: 'Bot', write: false, logLevel: 'warning' });
await page.addScriptTag({ content: botBundle.outputFiles[0].text });
await page.evaluate((fps) => {
  const g = window.__game;
  g.game.loop.sleep(); // stop the real-time loop: frames are rendered only when the recorder asks for one
  window.__botStep = window.Bot.installBot(g, fps, () => {
    g.debug.ff(1 / fps);
    g.updateCamera(1 / fps); // the render below passes dt = 0, so ease the camera here
    g.game.step(g.clock.wallTimeMs, 0); // render this frame without advancing the clock
  });
}, fps);

const ffmpeg = dry ? null : spawn(path.join(cache, 'ffmpeg-1013/ffmpeg-linux'), [
  // The ffmpeg bundled with Playwright only decodes MJPEG and VP9, so frames go in as JPEG.
  '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', 'pipe:0',
  '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-crf', '33', '-b:v', '0', '-pix_fmt', 'yuv420p', outFile,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((resolve, reject) => {
  if (!ffmpeg) return resolve();
  ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  ffmpeg.on('error', reject);
});

const total = Math.round(seconds * fps);
const t0 = Date.now();
const frameDir = path.resolve('out/frames');
const every = Math.round(fps * 2);
const keyframes = new Set(Array.from({ length: Math.ceil(total / every) }, (_, k) => Math.min(total - 1, k * every + every - 1)));
fs.mkdirSync(frameDir, { recursive: true });
for (let i = 0; i < total; i++) {
  await page.evaluate(() => window.__botStep());
  if (dry && !keyframes.has(i)) continue;
  const jpeg = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (keyframes.has(i)) fs.writeFileSync(path.join(frameDir, `nightfall-${String(i + 1).padStart(4, '0')}.jpg`), jpeg); // stills for checking
  if (ffmpeg && !ffmpeg.stdin.write(jpeg)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
  if (i % 300 === 299) {
    const info = await page.evaluate(() => {
      const g = window.__game;
      return { ...window.__demoInfo(), hand: g.handTool()?.kind ?? null };
    });
    console.log(`frame ${i + 1}/${total}  ${((Date.now() - t0) / 1000).toFixed(1)}s  ${JSON.stringify(info)}`);
  }
}
if (ffmpeg) ffmpeg.stdin.end();
await done;
await browser.close();
console.log(`${dry ? 'dry run of' : 'wrote'} ${outFile} (${total} frames @ ${fps} fps)${problems.length ? `\nproblems: ${problems.join(' | ')}` : ''}`);
