// Records a phone playing 孤岛守夜, frame by frame: an 844×390 touch screen in Chromium at 2× (1688×780), with a dot
// where the finger lands. The game is stepped like tools/record.mjs steps it (no real-time waiting) and every frame is
// a screenshot of the whole page, banner and notes included. The built showcase folder is served over http://localhost,
// as the site serves it. Nothing is stubbed: full screen is the browser's own.
// Usage: bun tools/record-mobile.mjs [out/mobile.mp4] [--fps 30] [--dry]   (after bun build.mjs; FFMPEG=<path> picks the encoder)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { homedir } from 'node:os';

const args = process.argv.slice(2);
const out = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : 'out/mobile.mp4');
const fps = args.includes('--fps') ? Number(args[args.indexOf('--fps') + 1]) : 30;
const dry = args.includes('--dry'); // --dry: no video, only the stills in out/frames, one every two seconds
const dir = path.resolve('../../public/showcase/nightfall');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  if (file === 'favicon.ico') { res.writeHead(204); res.end(); return; }
  let body;
  try { body = await fs.promises.readFile(path.join(dir, file)); } catch { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(body);
});
await new Promise((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${server.address().port}`;

const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
await fs.promises.mkdir(path.dirname(out), { recursive: true });
const ctx = await browser.newContext({
  viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
});
const page = await ctx.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
await page.goto(`${origin}/index.html?lang=zh`);
await page.waitForFunction(() => window.__game && window.__game.modal, null, { timeout: 90000 });
await page.evaluate((step) => {
  const g = window.__game;
  g.game.loop.sleep(); // stop the real-time loop: frames are rendered only when the recorder asks for one
  g.hurtPlayer = () => {}; // a show of the phone, not a fight: nothing hurts him in the take (as the offline bots do)
  window.__advance = () => {
    g.debug.ff(step);
    g.updateCamera(step); // the render below passes dt = 0, so ease the camera here
    g.game.step(g.clock.wallTimeMs, 0); // render this frame without advancing the clock
  };
  // The finger: a dot where a touch lands, for half a second of film.
  const dot = document.createElement('div');
  dot.style.cssText = 'position:fixed;z-index:99;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.4);pointer-events:none;opacity:0';
  document.body.appendChild(dot);
  let left = 0;
  window.__dot = {
    show(x, y) { dot.style.left = `${x}px`; dot.style.top = `${y}px`; dot.style.opacity = '1'; left = Math.round(step * 15); },
    tick() { if (left > 0 && --left === 0) dot.style.opacity = '0'; },
  };
}, 1 / fps);

const ffmpegBin = process.env.FFMPEG ?? (fs.existsSync(path.join(homedir(), '.local/bin/ffmpeg')) ? path.join(homedir(), '.local/bin/ffmpeg') : 'ffmpeg');
const ffmpeg = dry ? null : spawn(ffmpegBin, [
  '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', 'pipe:0',
  '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const encoded = new Promise((resolve, reject) => {
  if (!ffmpeg) return resolve();
  ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  ffmpeg.on('error', reject);
});

let frame = 0;
const frameDir = path.resolve('out/frames');
fs.mkdirSync(frameDir, { recursive: true });
/** One frame of film: the game advances by 1/fps and the page is photographed. */
async function step() {
  await page.evaluate(() => { window.__advance(); window.__dot.tick(); });
  const key = frame % (fps * 2) === fps * 2 - 1;
  if (!dry || key) {
    const jpeg = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (key) fs.writeFileSync(path.join(frameDir, `mobile-${String(frame + 1).padStart(4, '0')}.jpg`), jpeg);
    if (ffmpeg && !ffmpeg.stdin.write(jpeg)) await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
  }
  frame++;
}
/** Film up to `seconds`, then do something. */
async function at(seconds, fn) {
  while (frame < Math.round(seconds * fps)) await step();
  await fn();
}
const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 8000 });
const view = (lx, ly) => page.evaluate(([x, y]) => {
  const r = window.__game.game.canvas.getBoundingClientRect();
  return { x: r.left + (x / 1280) * r.width, y: r.top + (y / 720) * r.height };
}, [lx, ly]);
/** A finger lands on a point of the 1280×720 view. */
async function tap(lx, ly) {
  const at2 = await view(lx, ly);
  await page.evaluate(([x, y]) => window.__dot.show(x, y), [at2.x, at2.y]);
  await page.touchscreen.tap(at2.x, at2.y);
}
const tapButton = async (i) => {
  const b = await page.evaluate((n) => { const b = window.__game.modal.buttons[n]; return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }, i);
  await tap(b.x, b.y);
};
/** A finger lands on a button of the page (the banner, the note). */
async function tapPage(selector) {
  const at2 = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, selector);
  await page.evaluate(([x, y]) => window.__dot.show(x, y), [at2.x, at2.y]);
  await page.tap(selector);
}

await at(1.8, async () => { // the main menu, and the banner over it
  await tapButton(1); // 新游戏
  await until(() => window.__game.mode === 'play');
});
await at(2.6, async () => { // tap the ground: he walks there
  await tap(520, 430);
  await until(() => !!window.__game.player.order);
});
await at(4.4, async () => { // and again
  await tap(640, 500);
  await until(() => !!window.__game.player.order);
});
/** A tree near the survivor that a tap on its trunk would pick, in the view as it is now (null when there is none). */
const tree = () => page.evaluate(() => {
  const g = window.__game;
  const near = [];
  for (const n of g.nodes) {
    if (n.gone || n.def.tool !== 'axe') continue;
    const d = Math.hypot(n.x - g.player.x, n.y - g.player.y);
    if (d > 300 || d < 40) continue;
    const p = g.cam25.worldToScreen(n.x, n.y, 16, { x: 0, y: 0, depth: 0 });
    const hit = g.pickAt(p.x, p.y);
    near.push({ d: Math.round(d), x: Math.round(p.x), y: Math.round(p.y), picked: !!hit && hit.node === n });
    if (p.x < 300 || p.x > 1000 || p.y < 130 || p.y > 600) continue;
    if (hit && hit.node === n) return { lx: p.x, ly: p.y };
  }
  window.__nearest = () => ({ player: [Math.round(g.player.x), Math.round(g.player.y)], near: near.sort((a, b) => a.d - b.d).slice(0, 6) });
  return null;
});
await at(6.8, async () => { // tap a tree: he walks to it and chops
  await page.evaluate(() => window.__game.debug.give('axe', 1));
  const t = await tree();
  if (!t) throw new Error(`no tree in reach of the survivor to tap: ${await page.evaluate(() => JSON.stringify(window.__nearest()))}`);
  await tap(t.lx, t.ly);
  await until(() => window.__game.player.order?.kind === 'node');
});
await at(13.6, async () => { // 加到桌面: the note says how, for a browser with no install prompt of its own
  await tapPage('#hint-add');
  await until(() => !document.getElementById('howto').hidden);
});
await at(17.4, async () => {
  await tapPage('#howto-ok');
  await until(() => document.getElementById('howto').hidden);
});
await at(18.3, async () => { // 全屏: the banner is answered and goes
  await tapPage('#hint-full');
  await until(() => !!document.fullscreenElement && document.getElementById('hint').hidden);
});
await at(20.5, async () => { // the pause button
  await tap(1240, 168);
  await until(() => window.__game.modal?.kind === 'pause');
});
await at(21.7, async () => { // 设置: the rows, with Full screen and Add to Home screen
  await tapButton(1);
  await until(() => window.__game.modal?.kind === 'settings');
});
await at(25.2, async () => { // 返回
  await tapButton(0);
  await until(() => window.__game.modal?.kind === 'pause');
});
await at(26.1, async () => { // 回到游戏
  await tapButton(0);
  await until(() => !window.__game.modal);
});
await at(28, async () => {});
if (ffmpeg) ffmpeg.stdin.end();
await encoded;
await ctx.close();
await browser.close();
server.close();
console.log(`${dry ? 'dry run of' : 'wrote'} ${path.relative(process.cwd(), out)} (${frame} frames @ ${fps} fps)${problems.length ? `\nproblems: ${problems.join(' | ')}` : ''}`);
