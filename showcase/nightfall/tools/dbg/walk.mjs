// The survivor walking with a tool in hand: a few frames in a row, to check the walk cycle and the tool following the hand.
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
await page.evaluate(() => {
  const g = window.__game;
  const tall = new Set(['tree_a', 'tree_b', 'palm', 'tree_dead', 'boulder', 'ore', 'berry_bush']);
  for (const n of g.nodes) if (tall.has(n.type)) n.gone = true;
  g.debug.give('axe', 1);
  g.useSlot(0);
  g.ui.showCraft = false;
});
await page.keyboard.down('KeyD');
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(110);
  await page.screenshot({ path: `out/dbg/walk-${i}.png` });
  console.log(JSON.stringify(await page.evaluate(() => ({ stride: +window.__game.player.stride.toFixed(2), dir: window.__game.player.dir, moving: window.__game.player.moving }))));
}
await page.keyboard.up('KeyD');
await browser.close();
