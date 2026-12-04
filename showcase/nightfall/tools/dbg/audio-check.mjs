import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'),
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
page.on('console', (m) => console.log('[console]', m.type(), m.text()));
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(pathToFileURL(path.resolve('dist/nightfall.html')).href + '?autostart=1');
await page.waitForFunction(() => window.__game);
const probe = () => page.evaluate(() => {
  const g = window.__game; const s = g.sfx;
  return { state: s.ac?.state, sr: s.sr, acRate: s.ac?.sampleRate, buffers: s.buffers.size, pickers: [...s.pickers.keys()],
    step: ['stepGrass', 'stepSand', 'stepStone'].map((k) => [...s.buffers.keys()].filter((b) => b.startsWith(k)).map((b) => { const buf = s.buffers.get(b); let peak = 0; const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); return [b, +buf.duration.toFixed(3), +peak.toFixed(3)]; })),
    plays: window.__plays, moving: g.player.moving, stride: g.player.stride, x: g.player.x, biome: g.world.biomeAt(g.player.x, g.player.y) };
});
await page.evaluate(() => {
  const g = window.__game; window.__plays = [];
  const orig = g.sfx.play.bind(g.sfx);
  g.sfx.play = (n, o) => { window.__plays.push([n, o?.vol]); return orig(n, o); };
});
await page.keyboard.down('KeyD');
await page.waitForTimeout(2500);
console.log(JSON.stringify(await probe(), null, 1));
await page.keyboard.up('KeyD');
// a click sound for comparison
await page.mouse.click(640, 360);
await page.waitForTimeout(600);
console.log(JSON.stringify((await probe()).plays));
await browser.close();
