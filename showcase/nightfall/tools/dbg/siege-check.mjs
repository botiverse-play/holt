// Probe for what the dead break (2026-12-05): the dead break whatever they touch, whether they came to besiege the
// camp or to hunt the survivor — the walls and chests in their way, and the campfire and the field they walk over.
// A trap is stepped on rather than smashed; a wraith, an archer within range and the animals break nothing.
// Usage: node tools/dbg/siege-check.mjs [--html other-build.html]   (after node build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const url = pathToFileURL(html).href + '?autostart=1&lang=en';
// The creatures under test are given a large health so that they survive. It has to stay well under a million: health
// is a 32-bit float, and near a million such a float is only good to 1/16, which would blur a damage reading.
const HP = 60000;
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const step = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    check(false, name, `threw: ${String(err.message).split('\n')[0]}`);
  }
};

const open = async () => {
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  // Real time passes between the scripted steps; stop it from advancing the world (the engine's simulate-only tick
  // does the advancing), and add the helpers the script drives the game with.
  await page.evaluate((HP) => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    g.ui.showCraft = false;
    g.nightSpawned = 999; // no wave
    window.__hits = []; // every blow on a structure: { id, dmg }
    const damage = g.damageStructure.bind(g);
    g.damageStructure = (s, dmg) => { window.__hits.push({ id: s.id, dmg }); damage(s, dmg); };
    window.__bites = 0;
    g.hurtPlayer = () => { window.__bites++; }; // the survivor takes no hurt here
    const p = g.player;
    const w = g.world;
    for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 340) g.removeNode(n);
    const land = (x, y) => w.isLand(x, y);
    const build = (id, tx, ty) => {
      if (g.whyNot(id, tx, ty)) return null;
      g.debug.build(id, (tx + 0.5) * 40, (ty + 0.5) * 40);
      return g.structures[g.structures.length - 1];
    };
    window.__probe = {
      /**
       * Build `id` on the tile about 100 px from the survivor in the first direction with open land for 300 px, and
       * return where to put a creature so that the straight line from it to the survivor runs over the building.
       */
      line(id) {
        for (let k = 0; k < 32; k++) {
          const a = (k / 32) * 6.283;
          const tx = Math.floor((p.x + Math.cos(a) * 100) / 40);
          const ty = Math.floor((p.y + Math.sin(a) * 100) / 40);
          const cx = (tx + 0.5) * 40;
          const cy = (ty + 0.5) * 40;
          const d = Math.hypot(cx - p.x, cy - p.y);
          const ux = (cx - p.x) / d;
          const uy = (cy - p.y) / d;
          let ok = true;
          for (let t = 20; t <= 300 && ok; t += 20) if (!land(p.x + ux * t, p.y + uy * t)) ok = false;
          if (!ok || g.whyNot(id, tx, ty)) continue;
          build(id, tx, ty);
          return { x: p.x + ux * 290, y: p.y + uy * 290, ux, uy, cx, cy };
        }
        return null;
      },
      /** A ring of eight buildings round the survivor's own tile: `corner` is the id on the four diagonal tiles. */
      ring(side, corner) {
        const tx = Math.floor(p.x / 40);
        const ty = Math.floor(p.y / 40);
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if ((ox || oy) && !build(ox && oy ? corner : side, tx + ox, ty + oy)) return null;
          }
        }
        return { x: p.x + 0.7071 * 290, y: p.y + 0.7071 * 290, ux: 0.7071, uy: 0.7071 };
      },
      /** Spawn `name` at (x, y). `mode`: 0 hunts the survivor, 3 besieges the camp, undefined leaves it to the game. */
      spawn(name, x, y, mode, rage = 0) {
        const i = g.zworld.slotOf(g.debug.spawnMob(name, x, y));
        g.zstat.hp[i] = HP;
        if (mode !== undefined) g.zstat.mode[i] = mode;
        g.zstat.rage[i] = rage;
        return i;
      },
      mob: (i) => ({ x: g.zpos.x[i], y: g.zpos.y[i], hp: g.zstat.hp[i], mode: g.zstat.mode[i], d: Math.hypot(g.zpos.x[i] - p.x, g.zpos.y[i] - p.y) }),
      /** The weakest building of that kind (a destroyed one is gone from the list), or null when none was built. */
      struct: (id) => {
        const list = g.structures.filter((x) => x.id === id);
        return list.length ? { hp: Math.min(...list.map((x) => x.hp)), dead: list.every((x) => x.dead) } : { hp: 0, dead: true, gone: true };
      },
      hits: () => window.__hits.slice(),
      bites: () => window.__bites,
    };
  }, HP);
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const hits = () => page.evaluate(() => window.__probe.hits());
const mob = (i) => page.evaluate((k) => window.__probe.mob(k), i);
const struct = (id) => page.evaluate((k) => window.__probe.struct(k), id);
const bites = () => page.evaluate(() => window.__probe.bites());
const count = (list, id) => list.filter((h) => h.id === id).length;
const shown = (list) => (list.length ? list.map((h) => `${h.id} ${h.dmg.toFixed(1)}`).join(', ') : 'nothing');

// ── what a zombie out for the survivor breaks on its way ──
for (const [id, name, top] of [['campfire', 'campfire', 30], ['farm_plot', 'field', 40]]) {
  await step(`a hunting zombie breaks the ${name} it walks over`, async () => {
    await open();
    const at = await page.evaluate((k) => window.__probe.line(k), id);
    if (!at) throw new Error(`no room for a ${id}`);
    const z = await page.evaluate(([x, y]) => window.__probe.spawn('zombie', x, y, 0), [at.x, at.y]);
    await ff(7);
    const h = await hits();
    const s = await struct(id);
    const m = await mob(z);
    check(count(h, id) >= 1 && (s.hp < top || s.dead) && m.d < 40,
      `a zombie out for the survivor breaks the ${name} it walks over`,
      `${count(h, id)} blow(s) on the ${name} (${shown(h)}); it stands at ${s.hp.toFixed(1)} of ${top}${s.dead ? ' and is gone' : ''}; the zombie went on to the survivor (${m.d.toFixed(0)} px away)`);
  });
}

await step('a trap is stepped on, not smashed', async () => {
  await open();
  const at = await page.evaluate(() => window.__probe.line('trap'));
  if (!at) throw new Error('no room for a trap');
  const z = await page.evaluate(([x, y]) => window.__probe.spawn('zombie', x, y, 0), [at.x, at.y]);
  await ff(7);
  const h = await hits();
  const s = await struct('trap');
  const m = await mob(z);
  check(count(h, 'trap') === 0 && s.hp < 30 && s.hp >= 26 && m.hp < HP && m.d < 40,
    'a trap is stepped on, not smashed',
    `the zombie struck the trap ${count(h, 'trap')} time(s) (${shown(h)}); the trap went off and has ${s.hp} of 30 left; the zombie took ${(HP - m.hp).toFixed(0)} from it and went on (${m.d.toFixed(0)} px away)`);
});

await step('a wall in the way is still broken', async () => {
  await open();
  const at = await page.evaluate(() => window.__probe.ring('wall', 'wall'));
  if (!at) throw new Error('no room for a ring of walls');
  const z = await page.evaluate(([x, y]) => window.__probe.spawn('zombie', x, y, 0), [at.x, at.y]);
  await ff(10);
  const h = await hits();
  const s = await struct('wall');
  check(count(h, 'wall') >= 1 && s.hp < 150 && (await bites()) === 0,
    'a wall in the way is still broken',
    `${count(h, 'wall')} blow(s) on the walls; the weakest wall stands at ${s.hp.toFixed(1)} of 150; the survivor behind them was not reached`);
});

await step('a chest in the way is still broken', async () => {
  await open();
  const at = await page.evaluate(() => window.__probe.ring('wall', 'chest'));
  if (!at) throw new Error('no room for a ring with chests');
  const z = await page.evaluate(([x, y]) => window.__probe.spawn('zombie', x, y, 0), [at.x, at.y]);
  await ff(10);
  const h = await hits();
  const s = await struct('chest');
  check(count(h, 'chest') >= 1 && s.hp < 60 && (await bites()) === 0,
    'a chest in the way is still broken',
    `${count(h, 'chest')} blow(s) on the chests (${shown(h)}); the weakest chest stands at ${s.hp.toFixed(1)} of 60; the survivor behind them was not reached`);
});

// ── what the others do ──
await step('a zombie sent to besiege the camp still goes straight for the nearest building', async () => {
  await open();
  const at = await page.evaluate(() => window.__probe.line('campfire'));
  if (!at) throw new Error('no room for a campfire');
  const z = await page.evaluate(([x, y]) => window.__probe.spawn('zombie', x, y, 3), [at.x, at.y]);
  await ff(4.5);
  const m = await mob(z);
  const near = Math.hypot(m.x - at.cx, m.y - at.cy);
  const mode = m.mode;
  const early = await bites();
  await ff(10);
  const h = await hits();
  const s = await struct('campfire');
  check(mode === 3 && near < 45 && early === 0 && s.dead && count(h, 'campfire') >= 5,
    'a zombie sent to besiege the camp still goes straight for the nearest building',
    `after 4.5 s it stood ${near.toFixed(0)} px from the campfire, still besieging (mode ${mode}) and had not touched the survivor; ${count(h, 'campfire')} blows and the campfire is gone; with nothing left to besiege it then turned on the survivor (${await bites()} bite(s))`);
});

await step('a wraith passes through and breaks nothing', async () => {
  await open();
  const at = await page.evaluate(() => window.__probe.ring('wall', 'wall'));
  if (!at) throw new Error('no room for a ring of walls');
  await page.evaluate(([x, y]) => window.__probe.spawn('zombie_ghost', x, y, 0), [at.x, at.y]);
  await ff(8);
  const h = await hits();
  check(h.length === 0 && (await bites()) >= 1,
    'a wraith passes through and breaks nothing',
    `it went through the walls and reached the survivor (${await bites()} bite(s)); blows on buildings: ${shown(h)}`);
});

await step('an archer within range shoots and breaks nothing', async () => {
  await open();
  const at = await page.evaluate(() => window.__probe.line('campfire'));
  if (!at) throw new Error('no room for a campfire');
  await page.evaluate(([x, y]) => window.__probe.spawn('zombie_archer', x, y, 0), [at.x, at.y]);
  await ff(8);
  const h = await hits();
  const s = await struct('campfire');
  check(h.length === 0 && s.hp === 30 && (await bites()) >= 1,
    'an archer within range shoots and breaks nothing',
    `${await bites()} arrow(s) loosed at the survivor; blows on buildings: ${shown(h)}; the campfire stands at ${s.hp} of 30`);
});

await step('a boar breaks nothing', async () => {
  await open();
  const at = await page.evaluate(() => window.__probe.line('campfire'));
  if (!at) throw new Error('no room for a campfire');
  const b = await page.evaluate(([x, y]) => window.__probe.spawn('boar', x, y, 0, 1e9), [at.x, at.y]);
  await ff(5);
  const h = await hits();
  const m = await mob(b);
  check(h.length === 0 && m.d < 40,
    'a boar breaks nothing',
    `it ran over the campfire to the survivor (${m.d.toFixed(0)} px away); blows on buildings: ${shown(h)}`);
});

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
process.exit(failed || problems.length ? 1 : 0);
