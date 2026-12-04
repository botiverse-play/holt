// Night fight with an arrow tower: after every rendered frame, every pooled sprite that is rotated must be an arrow.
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
await page.goto(pathToFileURL(path.resolve(process.argv[2] ?? 'dist/nightfall.html')).href + '?autostart=1');
await page.waitForFunction(() => window.__game);
await page.waitForTimeout(1500);
const built = await page.evaluate(() => {
  const g = window.__game;
  g.debug.skipTo('night');
  g.nightSpawned = 999;
  g.debug.set('hp', 1e7);
  g.debug.give('tower_arrow', 1);
  g.debug.give('arrows', 60);
  const p = g.player;
  const placed = g.debug.build('tower_arrow', p.x + 60, p.y + 20);
  const tower = g.structures.find((s) => s.id === 'tower_arrow');
  if (tower) g.useStructure(tower);
  for (let k = 0; k < 3; k++) for (let d = 0; d < 5; d++) g.debug.spawnZombie(k, p.x + Math.cos(d * 1.3) * (260 + k * 30), p.y + Math.sin(d * 1.3) * (260 + k * 30));
  return { placed, towers: g.structures.map((s) => s.id), zombies: g.zworld.count, ammo: tower ? tower.ammo : null };
});
console.log('setup', JSON.stringify(built));
let frames = 0, arrows = 0, bad = 0, kills0 = await page.evaluate(() => window.__game.kills);
const seen = new Map();
for (let i = 0; i < 80; i++) {
  await page.evaluate(() => window.__game.debug.ff(0.15));
  await page.waitForTimeout(60);
  const r = await page.evaluate(() => {
    const g = window.__game;
    const rot = [];
    for (const img of g.bills.items) {
      if (!img.visible || !img.rotation) continue;
      rot.push([img._f, +img.rotation.toFixed(2)]);
    }
    return { rot, shots: g.shots.length, zombies: g.zworld.count, kills: g.kills };
  });
  frames++;
  for (const [name, angle] of r.rot) {
    if (name === 'items/arrow') arrows++;
    else { bad++; seen.set(name, (seen.get(name) ?? 0) + 1); }
  }
  if (i % 20 === 19) console.log(`t=${((i + 1) * 0.15).toFixed(1)}s shots in flight ${r.shots}, zombies ${r.zombies}, kills ${r.kills}, rotated sprites this frame: ${JSON.stringify(r.rot)}`);
}
const kills = await page.evaluate(() => window.__game.kills);
console.log(`rendered frames ${frames}; rotated arrows seen ${arrows}; rotated NON-arrow sprites ${bad}; kills ${kills - kills0}`);
if (seen.size) console.log('non-arrow sprites that were rotated:', JSON.stringify([...seen.entries()]));
await browser.close();
process.exitCode = bad ? 1 : 0;
