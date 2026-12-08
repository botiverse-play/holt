// Close-ups for a visual check of how the characters and the animals look: the survivor, a villager, a tamed wolf, a
// wild wolf, a boar, a crocodile and a zombie standing side by side, by day and by night.
// Usage: bun tools/dbg/look-shots.mjs [--html other-build.html]   (after bun build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 })).newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
await page.goto(pathToFileURL(html).href + '?autostart=1&lang=en');
await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
await page.evaluate(() => {
  const g = window.__game;
  const real = g.step;
  g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
  g.ui.showCraft = false;
  const p = g.player;
  for (const node of g.nodes) if (!node.gone && Math.abs(node.tx - Math.floor(p.x / 40)) <= 9 && Math.abs(node.ty - Math.floor(p.y / 40)) <= 9) g.removeNode(node);
  for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
  g.debug.give('raw_meat', 2);
  g.debug.give('meat_cooked', 2);
  // A row along the screen's horizontal (world x and y grow together), on the survivor's left: each one stands still.
  const at = (k) => [p.x - 20 + k * 0.7071 * 70, p.y + 20 + k * 0.7071 * 70];
  g.debug.tame(g.debug.spawnMob('wolf', ...at(-4)));
  g.debug.spawnMob('wolf', ...at(-3));
  g.debug.spawnMob('boar', ...at(-2));
  g.debug.recruit(g.debug.spawnMob('villager', ...at(-1)));
  g.debug.spawnMob('crocodile', ...at(1.6));
  g.debug.spawnZombie(0, ...at(2.9), 1);
  for (let s = 0; s < g.zworld.count; s++) if (g.zstat.mode[s] !== 6) g.zstat.stun[s] = 1e9;
  g.player.face = Math.PI * 0.25; // the survivor looks at the camera
});
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const shot = async (name) => {
  await page.waitForTimeout(600);
  await page.screenshot({ path: `out/dbg/${name}.png`, clip: { x: 240, y: 120, width: 800, height: 450 } });
  console.log(`out/dbg/${name}.png`);
};
await ff(1.2);
await shot('look-1-day');
await page.evaluate(() => { const g = window.__game; g.debug.skipTo('night'); g.nightSpawned = 1e9; g.rifts = []; });
await ff(1.5);
await shot('look-2-night');
await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
