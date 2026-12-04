// Two runners and a regular zombie in profile (dirs 0 and 4), frames stepped, by day and by night.
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
const night = process.argv.includes('--night');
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
await page.evaluate(([spots, night]) => {
  const g = window.__game;
  if (night) g.debug.skipTo('night');
  g.ui.showCraft = false;
  g.nightSpawned = 999;
  const tall = new Set(['tree_a', 'tree_b', 'palm', 'tree_dead', 'boulder', 'ore', 'berry_bush']);
  for (const n of g.nodes) if (tall.has(n.type)) n.gone = true;
  const kinds = [1, 1, 0];
  for (let i = 0; i < 3; i++) {
    const w = g.cam25.screenToGround(spots[i][0], spots[i][1]);
    g.debug.spawnZombie(kinds[i], w.x, w.y);
  }
  g.debug.set('hp', 1e6);
}, [spots, night]);
await page.waitForTimeout(500);
await page.evaluate(() => {
  const g = window.__game;
  for (let s = 0; s < g.zworld.count; s++) { g.zstat.speed[s] = 0; g.zstat.cd[s] = 1e9; }
  g.mode = 'pause';
});
const tag = night ? 'night' : 'day';
for (const [clip, n] of [['walk', 6], ['attack', 4]]) {
  for (let f = 0; f < n; f++) {
    await page.evaluate(([clip, f]) => {
      const g = window.__game;
      for (let s = 0; s < g.zworld.count; s++) {
        g.zstat.dir[s] = [0, 4, 0][s]; // spot 0: runner facing screen-right, spot 1: runner facing screen-left, spot 2: regular facing right
        if (clip === 'walk') { g.zstat.atk[s] = 0; g.zstat.anim[s] = f / 1.5 + 0.01; }
        else { g.zstat.atk[s] = 0.45 * (1 - (f + 0.5) / 4); }
      }
    }, [clip, f]);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `out/dbg/runner-${tag}-${clip}-${f}.png` });
  }
}
await browser.close();
