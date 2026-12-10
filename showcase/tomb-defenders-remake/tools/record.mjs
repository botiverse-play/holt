// Renders a clip of one map to MP4: headless Chromium draws every frame (WebGPU on SwiftShader) and ffmpeg
// encodes them.
//
//   node tools/record.mjs [--map battle_island] [--seconds 12] [--fps 24] [--w 1280 --h 720] [--out <file.mp4>]
//                         [--seed <n>] [--from <seconds>] [--play 0|1]
//
// Needs dist/index.html (`node build.mjs`; tools/serve.mjs serves it with the engine it imports) and ffmpeg
// (FFMPEG, or ~/.local/bin/ffmpeg, or ffmpeg on PATH).
// On a Battle map the clip is played by default (--play 1): the player is in the battle, the camera follows,
// the HUD is on, and tools/play-scenario.mjs scripts the taps and clicks of the stretch that is recorded
// (it starts the player with eight sticks and two vines, which the map has no source of near the fort).
// With --play 0 the battle is watched: the camera follows the path in src/main.js, from the whole map down to
// the krafteer.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { Simulation } from '../src/sim/world.js';
import { buildWorld, readSheets } from '../src/world.js';
import { direct } from './play-scenario.mjs';
import { chromePath, servePage } from './serve.mjs';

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

const site = await servePage();
const browser = await chromium.launch({
  executablePath: chromePath(),
  args: [
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer',
    '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist',
  ],
});
const page = await browser.newPage({ viewport: { width: W, height: H } });
if (opt('--screen', 'game') === 'menu') {
  await recordMenu();
  process.exit(0);
}
await page.goto(`${site.url}?capture=1&map=${key}&w=${W}&h=${H}&seconds=${seconds}&seed=${seed}&from=${from}`);
await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__, null, { timeout: 180000 });
const error = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
if (error) throw new Error(error);
// a Battle map is played unless --play 0: the script is written by playing it in Node against the same simulation
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(root, 'data', `${n}.dl`), 'utf8')])));
const playing = opt('--play', '1') !== '0' && buildWorld(sheets, key).settings?.mode === 'Battle';
if (playing) {
  const sim = new Simulation(sheets, key, { seed: Number(seed), player: true });
  while (sim.time < Number(from) - 1e-9) sim.step(1 / 60);
  const plan = direct(sim, { seconds });
  await page.evaluate((steps) => window.__play.script(steps), plan.steps);
  console.log(`playing: ${plan.steps.length} scripted steps; ${plan.notes.crafted} crafted, ${plan.notes.picked} picked up, ${plan.notes.shots} shots, ${plan.notes.kills} kills`);
}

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
  await site.close();
}
console.log(`${out}: ${frames} frames, ${seconds} s at ${fps} fps`);

/**
 * The main menu, then the battle it starts (`--screen menu`): the menu's frames are driven one by one, with a
 * tap on each entry's thing in turn and "开始游戏" at the end; what follows is the page itself running the
 * battle, a screenshot for every frame it draws (so the battle plays faster than life when frames are slow).
 */
async function recordMenu() {
  const local = `${process.env.HOME}/.local/bin/ffmpeg`;
  const ffmpeg = spawn(opt('--ffmpeg', process.env.FFMPEG ?? (existsSync(local) ? local : 'ffmpeg')), [
    '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const encoded = new Promise((resolve, reject) => ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`)))));
  const shoot = async () => {
    const jpeg = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ffmpeg.stdin.write(jpeg)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
  };
  try {
    await page.goto(`${site.url}?screen=menu&capture=1&w=${W}&h=${H}`);
    await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__, null, { timeout: 180000 });
    const error = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
    if (error) throw new Error(error);
    // what happens when, in seconds: a look at the scene, each entry's dialog, then the battle's start
    const steps = [
      [1.5, () => window.__menu.tap('fortress')], [3.2, () => window.__menu.press({ kind: 'close' })],
      [3.6, () => window.__menu.tap('join')], [4.8, () => window.__menu.press({ kind: 'close' })],
      [5.2, () => window.__menu.tap('battle')],
    ];
    const menuSeconds = 6.6;
    for (let i = 0; i < Math.round(menuSeconds * fps); i++) {
      const t = i / fps;
      while (steps.length && t >= steps[0][0]) await page.evaluate(steps.shift()[1]);
      const stats = await page.evaluate((time) => window.__renderFrame(time, 12), t);
      if (stats.blank) throw new Error(`frame ${i} of the menu is blank`);
      await shoot();
      if (i % fps === 0) console.log(`menu frame ${i}`);
    }
    await Promise.all([page.waitForNavigation({ timeout: 120000 }), page.evaluate(() => window.__menu.press({ kind: 'go', query: '?map=battle_island' }))]);
    await page.waitForFunction(() => window.__play || window.__RENDER_ERROR__, null, { timeout: 180000 });
    // the battle runs by itself now: one screenshot for every frame the page draws (the simulation's clock
    // moves with each; under a software renderer a frame takes seconds and covers a tenth of a second of battle)
    const clock = () => window.__play.state().time;
    let seen = await page.evaluate(clock);
    const battleFrames = Math.round((seconds - menuSeconds) * fps);
    for (let i = 0; i < battleFrames + 2; i++) {
      await page.waitForFunction((t) => window.__play.state().time > t, seen, { timeout: 180000 });
      seen = await page.evaluate(clock);
      if (i >= 2) await shoot(); // the canvas holds the frame before the one the clock is at: skip the dark start
      if (i % fps === 0) console.log(`battle frame ${i}/${battleFrames}`);
    }
    ffmpeg.stdin.end();
    await encoded;
  } finally {
    await browser.close();
    await site.close();
  }
  console.log(`${out}: the menu and the start of the battle, ${seconds} s at ${fps} fps`);
}
