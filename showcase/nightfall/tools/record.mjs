// Records a scripted play-through to WebM by stepping the game deterministically (no real-time waiting):
// every video frame = debug.ff(1/fps) + one screenshot, piped straight into ffmpeg.
// Usage: bun tools/record.mjs [out.webm] [--seconds 30] [--fps 60] [--dry]
//        node tools/record.mjs out.webm --clips features:24,idle:1.5:autostart=1\&map=mire   (several clips, one file;
//        `features` runs tools/bot-features.js, `idle` just renders the opening view, anything else runs tools/bot.js)
//        node tools/record.mjs out.webm --bot tools/bot-wolf.js --clips wolf:21   (a bot of your own: the first function
//        it exports, called with (game, fps, advance) and returning the per-frame step)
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
const clipsArg = args.indexOf('--clips') >= 0 ? args[args.indexOf('--clips') + 1] : null;
const clips = clipsArg
  ? clipsArg.split(',').map((c) => { const [name, secs, query = 'autostart=1'] = c.split(':'); return { name, seconds: Number(secs), query }; })
  : [{ name: 'bot', seconds, query: 'autostart=1' }];
const cache = path.join(homedir(), '.cache/ms-playwright');
const botArg = args.indexOf('--bot') >= 0 ? path.resolve(args[args.indexOf('--bot') + 1]) : null; // a bot file of your own

const browser = await chromium.launch({
  executablePath: path.join(cache, 'chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
// The bot lives in the page so each frame is one synchronous call: act, fast-forward 1/fps seconds, render.
const bundles = {};
for (const name of botArg ? [botArg] : ['bot.js', 'bot-features.js']) {
  bundles[name] = (await build({ entryPoints: [path.isAbsolute(name) ? name : path.join(here, name)], bundle: true, format: 'iife', globalName: 'Bot', write: false, logLevel: 'warning' })).outputFiles[0].text;
}
async function openClip(clip) {
  await page.goto(pathToFileURL(path.resolve('dist/nightfall.html')).href + (clip.query ? `?${clip.query}` : ''));
  await page.waitForFunction(() => window.__game, null, { timeout: 20000 });
  await page.waitForTimeout(800);
  const bot = botArg ?? (clip.name === 'features' ? 'bot-features.js' : clip.name === 'idle' ? null : 'bot.js'); // the key into `bundles`
  if (bot) await page.addScriptTag({ content: bundles[bot] });
  await page.evaluate(({ fps, bot, own }) => {
    const g = window.__game;
    g.game.loop.sleep(); // stop the real-time loop: frames are rendered only when the recorder asks for one
    const advance = () => {
      g.debug.ff(1 / fps);
      g.updateCamera(1 / fps); // the render below passes dt = 0, so ease the camera here
      g.game.step(g.clock.wallTimeMs, 0); // render this frame without advancing the clock
    };
    const mine = own ? Object.values(window.Bot).find((v) => typeof v === 'function') : null;
    window.__botStep = mine ? mine(g, fps, advance) : bot ? window.Bot.installBot(g, fps, advance) : advance;
  }, { fps, bot, own: !!botArg });
}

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

const total = clips.reduce((sum, c) => sum + Math.round(c.seconds * fps), 0);
const t0 = Date.now();
const frameDir = path.resolve('out/frames');
const every = Math.round(fps * 2);
fs.mkdirSync(frameDir, { recursive: true });
let done_frames = 0;
for (const clip of clips) {
  await openClip(clip);
  const n = Math.round(clip.seconds * fps);
  for (let i = 0; i < n; i++, done_frames++) {
    await page.evaluate(() => window.__botStep());
    const key = i % every === every - 1 || i === n - 1;
    if (dry && !key) continue;
    const jpeg = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (key) fs.writeFileSync(path.join(frameDir, `${clip.name}-${String(i + 1).padStart(4, '0')}.jpg`), jpeg); // stills for checking
    if (ffmpeg && !ffmpeg.stdin.write(jpeg)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
    if (done_frames % 300 === 299) {
      const info = await page.evaluate(() => {
        const g = window.__game;
        return { ...window.__demoInfo(), hand: g.handTool()?.kind ?? null };
      });
      console.log(`frame ${done_frames + 1}/${total}  ${((Date.now() - t0) / 1000).toFixed(1)}s  ${JSON.stringify(info)}`);
    }
  }
}
if (ffmpeg) ffmpeg.stdin.end();
await done;
await browser.close();
console.log(`${dry ? 'dry run of' : 'wrote'} ${outFile} (${total} frames @ ${fps} fps)${problems.length ? `\nproblems: ${problems.join(' | ')}` : ''}`);
