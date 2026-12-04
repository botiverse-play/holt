// Close-ups of the held tool in every facing (idle / walk / work / attack) and of arrows flying in 8 directions.
// Usage: node tools/dbg/tool-angle.mjs [outDir]
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { mkdirSync } from 'node:fs';

const outDir = process.argv[2] ?? 'out/dbg/angle';
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'),
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('[console.error]', m.text()); });
await page.goto(pathToFileURL(path.resolve('dist/nightfall.html')).href + '?autostart=1');
await page.waitForFunction(() => window.__game);
await page.waitForTimeout(3500);
await page.evaluate(() => {
  const g = window.__game;
  g.ui.showCraft = false;
  g.nightSpawned = 999;
  for (const n of g.nodes) if (n.def.solid || n.def.r > 10) n.gone = true; // nothing in the way of the close-ups
  g.debug.set('hp', 1e6);
  g.debug.give('axe'); g.debug.give('pick'); g.debug.give('spear'); g.debug.give('torch');
  g.mode = 'pause';
});
const hold = async (id) => page.evaluate((id) => {
  const g = window.__game;
  const p = g.player;
  const i = p.inv.findIndex((s) => s && s.itemId === id);
  p.hand = i;
}, id);
const pose = async (dir, clip, frac) => page.evaluate(([dir, clip, frac]) => {
  const g = window.__game;
  const p = g.player;
  p.face = dir * Math.PI / 4;
  p.dir = dir;
  p.dead = false;
  p.moving = clip === 'walk';
  p.stride = clip === 'walk' ? 1 : 0;
  if (clip === 'work' || clip === 'attack') {
    p.swingKind = clip;
    p.swingDur = 1;
    p.swingT = 1 - frac;
  } else {
    p.swingT = 0;
  }
  // The engine's sprites pick their own frame from the clip clock; pin the one this close-up is about.
  const frames = g.anims.resolveDirectionalOrThrow(`survivor/${clip}`).dirClips[0].frames.length;
  const f = Math.min(frames - 1, Math.floor(frac * frames));
  const pin = (spr, base) => {
    spr.playDirectional(base, dir * Math.PI / 4, { cameraYaw: Math.PI / 4, repeat: 0 });
    spr._frameIdx = f;
    spr._frameElapsedMs = 0;
    spr._applyAnimFrame(f, false);
    spr.pause();
  };
  pin(g.hero, `survivor/${clip}`); // the tool layer follows the survivor's frame through the engine's binding
}, [dir, clip, frac]);
const center = async () => page.evaluate(() => {
  const g = window.__game;
  const p = g.player;
  const s = g.debug.screenOf(p.x, p.y, 0);
  return { x: Math.round(s.x), y: Math.round(s.y) };
});
const clipOf = (c, half = 110) => ({ x: Math.max(0, c.x - half), y: Math.max(0, c.y - half - 40), width: half * 2, height: half * 2 + 10 });

const tools = ['axe', 'pick', 'spear', 'torch'];
const clips = [['idle', 0], ['walk', 0.2], ['work', 0.1], ['work', 0.5], ['work', 0.9], ['attack', 0.1], ['attack', 0.5], ['attack', 0.9]];
const c = await center();
for (const tool of tools) {
  await hold(tool);
  for (const [clip, frac] of clips) {
    for (let dir = 0; dir < 8; dir++) {
      await pose(dir, clip, frac);
      await page.waitForTimeout(120);
      await page.screenshot({ path: path.join(outDir, `${tool}-${clip}-${frac}-d${dir}.png`), clip: clipOf(c) });
    }
  }
}
// arrows: 8 directions from the centre of the screen, mid-flight
await page.evaluate(() => {
  const g = window.__game;
  const p = g.player;
  g.shots.length = 0;
  for (let d = 0; d < 8; d++) {
    const a = d * Math.PI / 4;
    const R = 150;
    g.shots.push({ kind: 'arrow', x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R, z: 70, tx: p.x + Math.cos(a) * R * 2, ty: p.y + Math.sin(a) * R * 2, tz: 16, speed: 560, delay: 0, dmg: 0, poison: 0, life: 9 });
  }
});
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(outDir, 'arrows-8.png'), clip: { x: c.x - 330, y: c.y - 260, width: 660, height: 440 } });
console.log('center', JSON.stringify(c));
await browser.close();
