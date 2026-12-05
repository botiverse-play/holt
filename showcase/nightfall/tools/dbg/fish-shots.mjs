// Close-ups for a visual check of fishing: the line out by day, a bite by day, a bite by night, and the companions
// panel in English and in Chinese with three companions (two following, one staying).
// Usage: node tools/dbg/fish-shots.mjs [--html other-build.html]   (after node build.mjs)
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
const open = async (lang) => {
  await page.goto(pathToFileURL(html).href + `?autostart=1&lang=${lang}`);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    g.ui.showCraft = false;
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    // A shore near the spawn: a free tile of land with open sea next to it. Puts the rod in the survivor's hand.
    window.__shore = () => {
      const p = g.player;
      const ptx = Math.floor(p.x / 40);
      const pty = Math.floor(p.y / 40);
      for (let r = 1; r <= 40; r++) {
        for (let oy = -r; oy <= r; oy++) {
          for (let ox = -r; ox <= r; ox++) {
            if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
            const tx = ptx + ox;
            const ty = pty + oy;
            const cx = (tx + 0.5) * 40;
            const cy = (ty + 0.5) * 40;
            if (tx < 0 || ty < 0 || tx >= 96 || ty >= 96 || !g.world.isLand(cx, cy) || g.world.blocked[ty * 96 + tx]) continue;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              if (g.world.isLand(cx + dx * 100, cy + dy * 100)) continue;
              g.debug.teleport(cx, cy);
              g.debug.give('rod', 1);
              p.hand = p.inv.findIndex((s) => s && s.itemId === 'rod');
              return { x: cx + dx * 100, y: cy + dy * 100 };
            }
          }
        }
      }
      return null;
    };
  });
  await page.waitForTimeout(400);
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const shot = async (name, clip) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `out/dbg/${name}.png`, clip });
  console.log(`out/dbg/${name}.png`);
};
const around = { x: 200, y: 120, width: 700, height: 450 };
const panel = { x: 960, y: 250, width: 320, height: 80 };

await open('en');
const water = await page.evaluate(() => window.__shore());
if (!water) throw new Error('no shore near the spawn');
await page.evaluate(([x, y]) => window.__game.debug.cast(x, y), [water.x, water.y]);
await ff(1.6);
await shot('fish-1-wait', around);
// The bite is forced so that the shot does not depend on when the fish would have taken the float.
const bite = () => page.evaluate(() => { const g = window.__game; if (g.fishing) { g.fishing.state = 'bite'; g.fishing.t = 0; } });
await bite();
await ff(0.05);
await shot('fish-2-bite', around);
await page.evaluate(() => { const g = window.__game; g.debug.skipTo('night'); g.nightSpawned = 1e9; g.rifts = []; });
await bite();
await ff(0.05);
await shot('fish-3-night', around);

// the companions panel, in both languages
for (const lang of ['en', 'zh']) {
  await open(lang);
  const tally = await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    g.debug.give('raw_meat', 2);
    g.debug.give('meat_cooked', 2);
    const at = (k) => [p.x - 40 + k * 0.7071 * 62, p.y + 40 + k * 0.7071 * 62];
    for (const k of [-1, 0, 1]) {
      const e = g.debug.spawnMob('dog', ...at(k));
      if (k < 1) g.debug.tame(e);
    }
    g.debug.recruit(g.debug.spawnMob('villager', ...at(2)));
    g.debug.stance(g.pals()[0].entity);
    return g.palTally();
  });
  await ff(1);
  console.log(lang, JSON.stringify(tally));
  await shot(`fish-4-pals-${lang}`, panel);
}
await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
