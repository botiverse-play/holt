// Close-ups of the companions for a visual check: a wild wolf, a tamed wolf, a villager and a castaway side by side
// by day and by night, and a tamed wolf holding its post against the dead.
// Usage: bun tools/dbg/pals-shots.mjs [--html other-build.html]   (after bun build.mjs)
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
  // A row along the screen's horizontal (world x and y grow together): wild wolf, tamed wolf, villager, castaway.
  const at = (k) => [p.x - 40 + k * 0.7071 * 62, p.y + 40 + k * 0.7071 * 62];
  g.debug.spawnMob('wolf', ...at(-1.5));
  g.debug.tame(g.debug.spawnMob('wolf', ...at(-0.5)));
  g.debug.recruit(g.debug.spawnMob('villager', ...at(0.5)));
  g.debug.spawnMob('villager', ...at(1.5));
  for (let s = 0; s < g.zworld.count; s++) if (g.zstat.mode[s] >= 4) g.zstat.wait[s] = 0;
});
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const shot = async (name) => {
  await page.waitForTimeout(600);
  await page.screenshot({ path: `out/dbg/${name}.png`, clip: { x: 240, y: 120, width: 800, height: 450 } });
  console.log(`out/dbg/${name}.png`);
};
await ff(1.2);
await shot('pals-1-day');
await page.evaluate(() => { const g = window.__game; g.debug.skipTo('night'); g.nightSpawned = 1e9; g.rifts = []; });
await ff(1.5);
await shot('pals-2-night');
// A night fight: the tamed wolf stays at its post, three of the dead come for it.
await page.evaluate(() => {
  const g = window.__game;
  const p = g.player;
  const wolf = g.pals().find((c) => c.sprite === 'wolf');
  g.debug.stance(wolf.entity);
  for (const k of [0, 1, 2]) g.debug.spawnZombie(k === 1 ? 1 : 0, wolf.x + 120 + k * 14, wolf.y - 30 + k * 26, 1);
  g.debug.teleport(p.x + 150, p.y - 130);
});
await ff(2.6);
await shot('pals-3-fight');
const state = await page.evaluate(() => { const g = window.__game; return { pals: g.pals().map((c) => `${c.sprite} ${Math.round(c.hp)}/${Math.round(c.max)}`), mobs: g.debug.mobs().map((m) => m.sprite).join(',') }; });
console.log(JSON.stringify(state));
await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
