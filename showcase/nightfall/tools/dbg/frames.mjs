// Lays out one zombie of each kind on open ground around the player, frozen, and steps their animation frames.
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
await page.waitForTimeout(3500); // let the day banner go
const spots = await page.evaluate((night) => {
  const g = window.__game;
  if (night) g.debug.skipTo('night');
  g.ui.showCraft = false;
  g.nightSpawned = 999;
  // hide every tree, boulder and bush so nothing covers the sprites (this page is a throwaway debug session)
  const tall = new Set(['tree_a', 'tree_b', 'palm', 'tree_dead', 'boulder', 'ore', 'berry_bush']);
  for (const n of g.nodes) if (tall.has(n.type)) n.gone = true;
  const found = [[420, 320], [860, 320], [640, 220]];
  return found.slice(0, 3);
}, night);
console.log('spots', JSON.stringify(spots));
(await import('node:fs')).writeFileSync('out/dbg/spots.json', JSON.stringify(spots));
await page.evaluate((spots) => {
  const g = window.__game;
  for (let k = 0; k < 3; k++) {
    const w = g.cam25.screenToGround(spots[k][0], spots[k][1]);
    g.debug.spawnZombie(k, w.x, w.y);
  }
  g.debug.set('hp', 1e6);
}, spots);
await page.waitForTimeout(500);
await page.evaluate(() => {
  const g = window.__game;
  for (let s = 0; s < g.zworld.count; s++) { g.zstat.speed[s] = 0; g.zstat.cd[s] = 1e9; }
  g.mode = 'pause';
});
for (const [clip, n] of [['walk', 6], ['attack', 4]]) {
  for (let f = 0; f < n; f++) {
    await page.evaluate(([clip, f]) => {
      const g = window.__game;
      for (let s = 0; s < g.zworld.count; s++) {
        // kind 0 faces screen-left, kind 1 screen-right, kind 2 down the screen
        g.zstat.dir[s] = [3, 7, 1][g.zstat.kind[s]];
        if (clip === 'walk') { g.zstat.atk[s] = 0; g.zstat.anim[s] = f / 1.5 + 0.01; }
        else { g.zstat.atk[s] = 0.45 * (1 - (f + 0.5) / 4); }
      }
    }, [clip, f]);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `out/dbg/frame-${clip}-${f}.png` });
  }
}
await browser.close();
