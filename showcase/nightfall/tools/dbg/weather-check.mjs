// Probe for the weather (2026-12-05): the sky is decided at each dawn (clear for the first two days, then 65 / 25 / 10
// for clear, rain and storm), the forecast comes true, rain doubles how fast a fire and a held torch burn down and a
// crop grows, a storm strikes open ground in view every 8 to 15 s and hurts whatever stands within 40 px of the bolt
// (buildings excepted), clear and rainy skies have no lightning, the weather survives a save, and the HUD says it.
// Usage: bun tools/dbg/weather-check.mjs [--html other-build.html]   (after bun build.mjs)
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
// Every check starts from a new run: a save left by the one before would be continued at start-up, weather and all.
await page.addInitScript(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const url = pathToFileURL(html).href + '?autostart=1&lang=en';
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
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    g.ui.showCraft = false;
    g.nightSpawned = 999; // no wave
    window.__bolts = []; // every bolt: { t, x, y }
    const bolt = g.strikeBolt.bind(g);
    g.strikeBolt = (x, y) => { window.__bolts.push({ t: g.elapsed, x, y }); bolt(x, y); };
    window.__hits = []; // every blow on a building
    const damage = g.damageStructure.bind(g);
    g.damageStructure = (s, dmg) => { window.__hits.push({ id: s.id, dmg }); damage(s, dmg); };
    window.__bites = []; // every blow on the survivor (which takes none here)
    g.hurtPlayer = (dmg) => { window.__bites.push(dmg); };
    const p = g.player;
    for (const n of g.nodes) if (Math.hypot(n.x - p.x, n.y - p.y) < 340) g.removeNode(n);
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    window.__probe = {
      build(id, dx, dy) {
        const tx = Math.floor((p.x + dx) / 40);
        const ty = Math.floor((p.y + dy) / 40);
        if (g.whyNot(id, tx, ty)) return null;
        g.debug.build(id, (tx + 0.5) * 40, (ty + 0.5) * 40);
        return g.structures[g.structures.length - 1];
      },
      /** Spawn `name` at (x, y), standing still. `hp` replaces its health; `mode` its behaviour. */
      spawn(name, x, y, mode, hp) {
        const i = g.zworld.slotOf(g.debug.spawnMob(name, x, y));
        if (hp) g.zstat.hp[i] = hp;
        if (mode !== undefined) g.zstat.mode[i] = mode;
        g.zstat.stun[i] = 1e9;
        return i;
      },
      info: () => g.debug.weatherInfo(),
      fuel: () => g.structures.find((x) => x.id === 'campfire')?.fuel ?? null,
      crop: () => g.structures.find((x) => x.id === 'farm_plot')?.crop?.t ?? null,
      torch: () => (p.hand >= 0 && p.inv[p.hand] ? p.inv[p.hand].durability01 : null),
      bolts: () => window.__bolts.slice(),
      hits: () => window.__hits.slice(),
      bites: () => window.__bites.slice(),
      hud: () => g.ui.weatherText?._t ?? null,
      mob: (i) => ({ hp: g.zstat.hp[i], mode: g.zstat.mode[i] }),
      onScreen: (x, y) => {
        const s = g.cam25.worldToScreen(x, y, 0);
        return s.x >= 0 && s.x <= 1280 && s.y >= 0 && s.y <= 720 && g.world.isLand(x, y);
      },
      drawn: () => ({ bolt: !!g.bolt, flash: g.flashT > 0 }),
    };
  });
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const call = (fn, ...args) => page.evaluate(([name, a]) => window.__probe[name](...a), [fn, args]);
const near = (v, want, tol = 0.5) => v !== null && Math.abs(v - want) <= tol;

await step('a new run starts clear and the first two days are clear', async () => {
  await open();
  const i = await call('info');
  const r = await page.evaluate(() => [1, 2, 3, 4, 5].map((d) => window.__game.debug.rollWeather(d)));
  check(i.now === 'clear' && i.next === 'clear' && r[0] === 'clear' && r[1] === 'clear',
    'a new run starts clear and the first two days are clear',
    `today ${i.now}, tomorrow ${i.next}; rolled for days 1–5: ${r.join(', ')}`);
});

await step('the odds are 65 / 25 / 10', async () => {
  await open();
  const n = await page.evaluate(() => {
    const c = { clear: 0, rain: 0, storm: 0 };
    for (let i = 0; i < 4000; i++) c[window.__game.debug.rollWeather(3)]++;
    return c;
  });
  const pc = (k) => (n[k] / 40).toFixed(1);
  check(Math.abs(n.clear / 4000 - 0.65) < 0.03 && Math.abs(n.rain / 4000 - 0.25) < 0.03 && Math.abs(n.storm / 4000 - 0.1) < 0.03,
    'the odds are 65 / 25 / 10',
    `of 4000 rolls from day 3 on: clear ${pc('clear')}%, rain ${pc('rain')}%, storm ${pc('storm')}%`);
});

await step('the forecast comes true at the next dawn', async () => {
  await open();
  await ff(300.5); // the second day
  const d2 = await call('info');
  await ff(300); // the third day
  const d3 = await call('info');
  check(d2.now === 'clear' && ['clear', 'rain', 'storm'].includes(d2.next) && d3.now === d2.next,
    'the forecast comes true at the next dawn',
    `day 2: ${d2.now}, forecast ${d2.next}; day 3: ${d3.now}, forecast ${d3.next}`);
});

await step('rain doubles how fast a fire burns down', async () => {
  await open();
  if (!(await call('build', 'campfire', 60, 0))) throw new Error('no room for a campfire');
  const f0 = await call('fuel');
  await ff(10);
  const dry = f0 - (await call('fuel'));
  await page.evaluate(() => window.__game.debug.weather('rain'));
  const f1 = await call('fuel');
  await ff(10);
  const wet = f1 - (await call('fuel'));
  check(near(dry, 10) && near(wet, 20),
    'rain doubles how fast a fire burns down',
    `10 s in clear weather burned ${dry.toFixed(2)} of fuel; 10 s in rain burned ${wet.toFixed(2)}`);
});

await step('rain doubles how fast a crop grows', async () => {
  await open();
  if (!(await call('build', 'farm_plot', 60, 0))) throw new Error('no room for a field');
  await page.evaluate(() => { window.__game.structures.find((x) => x.id === 'farm_plot').crop = { t: 0 }; });
  await ff(10);
  const dry = await call('crop');
  await page.evaluate(() => { window.__game.debug.weather('rain'); window.__game.structures.find((x) => x.id === 'farm_plot').crop = { t: 0 }; });
  await ff(10);
  const wet = await call('crop');
  check(near(dry, 10) && near(wet, 20),
    'rain doubles how fast a crop grows',
    `10 s in clear weather grew the corn ${dry.toFixed(2)} s; 10 s in rain ${wet.toFixed(2)} s (of 75)`);
});

await step('rain doubles how fast a torch in the hand burns down', async () => {
  await open();
  const hold = () => page.evaluate(() => {
    const g = window.__game;
    if (g.player.hand < 0) { g.debug.give('torch', 1); g.useSlot(g.player.inv.findIndex((s) => s && s.itemId === 'torch')); }
    return window.__probe.torch();
  });
  const d0 = await hold();
  await ff(10);
  const dry = d0 - (await call('torch'));
  await page.evaluate(() => window.__game.debug.weather('rain'));
  const d1 = await hold();
  await ff(10);
  const wet = d1 - (await call('torch'));
  check(near(dry, 10 / 60, 0.01) && near(wet, 20 / 60, 0.01),
    'rain doubles how fast a torch in the hand burns down',
    `10 s in clear weather used ${(dry * 60).toFixed(2)} of its 60; 10 s in rain ${(wet * 60).toFixed(2)}`);
});

await step('a storm strikes open ground in view every 8 to 15 s', async () => {
  await open();
  await page.evaluate(() => window.__game.debug.weather('storm'));
  await ff(63);
  const b = await call('bolts');
  const gaps = b.slice(1).map((x, i) => x.t - b[i].t);
  const where = await page.evaluate((list) => list.map((x) => window.__probe.onScreen(x.x, x.y)), b);
  check(b.length >= 4 && b.length <= 8 && gaps.every((x) => x >= 7.99 && x <= 15.01) && where.every(Boolean),
    'a storm strikes open ground in view every 8 to 15 s',
    `${b.length} bolts in 63 s, ${gaps.length ? `${Math.min(...gaps).toFixed(1)}–${Math.max(...gaps).toFixed(1)} s apart` : 'no gap'}; all on land and in view: ${where.every(Boolean)}`);
});

await step('lightning hurts whatever stands within 40 px, and nothing else', async () => {
  await open();
  const r = await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    const sx = p.x + 20;
    const sy = p.y;
    g.debug.give('meat_cooked', 1);
    const pal = window.__probe.spawn('villager', sx + 25, sy - 20, 6);
    g.debug.recruit(g.zworld.entityAt(pal));
    g.zstat.stun[pal] = 1e9;
    const z = window.__probe.spawn('zombie', sx, sy + 30, 0);
    const zombie = g.zworld.entityAt(z);
    const boar = window.__probe.spawn('boar', sx - 80, sy, 1);
    const wall = window.__probe.build('wall', 35, -5);
    const before = { pal: g.zstat.hp[pal], z: g.zstat.hp[z], boar: g.zstat.hp[boar], wall: wall ? wall.hp : null };
    g.debug.strikeBolt(sx, sy);
    return { before, pal: window.__probe.mob(pal), zombieAlive: g.zworld.alive(zombie), boar: g.zstat.hp[boar], wall: wall ? wall.hp : null, bites: window.__probe.bites(), hits: window.__probe.hits(), drawn: window.__probe.drawn() };
  });
  const { before } = r;
  check(r.bites.length === 1 && near(r.bites[0], 40, 0.01) && before.pal - r.pal.hp === 40 && r.pal.mode === 4
    && !r.zombieAlive && r.boar === before.boar && r.hits.length === 0 && r.drawn.bolt && r.drawn.flash,
    'lightning hurts whatever stands within 40 px, and nothing else',
    `the survivor 20 px away took ${r.bites.join(', ')}; the villager 32 px away lost ${before.pal - r.pal.hp} of ${before.pal.toFixed(0)} and is on its feet (mode ${r.pal.mode}); the zombie 30 px away (${before.z} health) is ${r.zombieAlive ? 'alive' : 'dead'}; the boar 80 px away lost ${before.boar - r.boar}; blows on the wall 35 px away: ${r.hits.length}; the bolt and its flash are drawn: ${r.drawn.bolt}/${r.drawn.flash}`);
});

await step('clear weather and rain have no lightning', async () => {
  await open();
  await ff(40);
  const clear = (await call('bolts')).length;
  await page.evaluate(() => window.__game.debug.weather('rain'));
  await ff(40);
  const rain = (await call('bolts')).length;
  check(clear === 0 && rain === 0,
    'clear weather and rain have no lightning',
    `${clear} bolts in 40 s of clear weather, ${rain} in 40 s of rain`);
});

await step('the rain eases in and out', async () => {
  await open();
  await page.evaluate(() => window.__game.debug.weather('rain'));
  await ff(6);
  const inWet = (await call('info')).wet;
  await page.evaluate(() => window.__game.debug.weather('clear'));
  await ff(9);
  const outWet = (await call('info')).wet;
  check(inWet > 0.9 && outWet < 0.05,
    'the rain eases in and out',
    `6 s after it sets in the rain is at ${inWet.toFixed(2)}; 9 s after it clears it is at ${outWet.toFixed(3)}`);
});

await step('the weather and its forecast survive a save', async () => {
  await open();
  await page.evaluate(() => { const g = window.__game; g.debug.weather('storm'); g.weatherNext = 'rain'; g.debug.save(); g.debug.weather('clear'); g.weatherNext = 'clear'; g.debug.load(); });
  const i = await call('info');
  check(i.now === 'storm' && i.next === 'rain',
    'the weather and its forecast survive a save',
    `after saving in a storm with rain forecast, then clearing and loading: ${i.now}, forecast ${i.next}`);
});

await step('the HUD says the weather and its forecast, in both languages', async () => {
  await open();
  await page.evaluate(() => { const g = window.__game; g.debug.weather('rain'); g.weatherNext = 'storm'; });
  await page.waitForTimeout(350);
  const en = await call('hud');
  await page.evaluate(() => window.__game.setLanguage('zh'));
  // The line is rewritten on the next drawn frame, and a frame that re-rasterises every label can be a slow one:
  // wait for the redraw rather than for a fixed time.
  await page.waitForFunction(() => /雨/.test(window.__game.ui.weatherText?._t ?? ''), null, { timeout: 4000 }).catch(() => {});
  const zh = await call('hud');
  const clock = /\d+:\d\d/;
  check(/Rain/.test(en) && /Storm/.test(en) && clock.test(en) && /雨/.test(zh) && /雷暴/.test(zh) && clock.test(zh),
    'the HUD says the weather and its forecast, in both languages',
    `en: "${en}"; zh: "${zh}"`);
});

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
process.exit(failed || problems.length ? 1 : 0);
