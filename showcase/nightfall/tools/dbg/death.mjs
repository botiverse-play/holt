// Kills one zombie of each kind and captures the frames of its death.
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'),
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(pathToFileURL(path.resolve('dist/nightfall.html')).href + '?autostart=1');
await page.waitForFunction(() => window.__game);
await page.waitForTimeout(3500);
const spots = [[420, 330], [860, 330], [640, 230]];
await page.evaluate((spots) => {
  const g = window.__game;
  g.ui.showCraft = false;
  const tall = new Set(['tree_a', 'tree_b', 'palm', 'tree_dead', 'boulder', 'ore', 'berry_bush']);
  for (const n of g.nodes) if (tall.has(n.type)) n.gone = true;
  for (let k = 0; k < 3; k++) { const w = g.cam25.screenToGround(spots[k][0], spots[k][1]); g.debug.spawnZombie(k, w.x, w.y); }
  g.debug.set('hp', 1e6);
}, spots);
await page.waitForTimeout(400);
await page.evaluate(() => {
  const g = window.__game;
  for (let s = 0; s < g.zworld.count; s++) { g.zstat.speed[s] = 0; g.zstat.cd[s] = 1e9; g.zstat.dir[s] = [3, 7, 1][g.zstat.kind[s]]; }
  g.mode = 'pause';
});
await page.waitForTimeout(300);
await page.screenshot({ path: 'out/dbg/death-0.png' });
await page.evaluate(() => { const g = window.__game; for (let s = g.zworld.count - 1; s >= 0; s--) g.damageZombie(s, 9999, g.player.x, g.player.y, 0); g.mode = 'pause'; });
for (let i = 1; i <= 6; i++) {
  const t = [0.02, 0.08, 0.14, 0.2, 0.26, 0.3][i - 1];
  await page.evaluate((t) => { const g = window.__game; for (const c of g.corpses) c.t = t; }, t);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `out/dbg/death-${i}.png` });
  console.log(i, t, JSON.stringify(await page.evaluate(() => ({ corpses: window.__game.corpses.length, zombies: window.__game.zworld.count }))));
}
await browser.close();
