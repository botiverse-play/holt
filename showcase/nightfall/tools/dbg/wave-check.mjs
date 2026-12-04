// Probe for waves and growth (2026-12-04): the wave panel and its Start wave button, the rifts the dead come out of,
// the part of a wave that besieges the camp, experience and levels, healing when fed, and what a save keeps.
// Usage: node tools/dbg/wave-check.mjs [--html other-build.html]   (after node build.mjs)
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
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };

const open = async () => {
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  // Real time passes between the scripted steps; stop it from advancing the world (the engine's simulate-only
  // tick does the advancing), and add the helpers the script drives the game with.
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    g.ui.showCraft = false;
    const clear = (s) => (s.x < 300 && s.y < 640) || s.y > 600 || s.y < 100 || s.x > 940; // under the HUD
    window.__probe = {
      ui: () => ({
        wave: g.ui.waveText?.text ?? null, sub: g.ui.waveSub?.text ?? null, level: g.ui.levelText?.text ?? null, xp: g.ui.xpText?.text ?? null,
        start: g.ui.startWave ? g.ui.startWave.bg.visible !== false && g.ui.startWave.tx.visible !== false : false,
      }),
      wave: () => (g.debug.wave ? { ...g.debug.wave(), phase: g.phase, spawned: g.nightSpawned, toast: g.lastToast, hp: g.player.hp, hunger: g.player.hunger } : null),
      undead: () => {
        const out = [];
        for (let s = 0; s < g.zworld.count; s++) {
          const m = g.debug.mobs()[s];
          if (!['zombie', 'zombie_runner', 'zombie_brute'].includes(m.sprite)) continue;
          out.push({ sprite: m.sprite, x: g.zpos.x[s], y: g.zpos.y[s], mode: g.zstat.mode[s], hp: g.zstat.hp[s], dmg: g.zstat.dmg[s], lvl: g.zstat.lvl[s] });
        }
        return out;
      },
      structures: () => g.structures.filter((s) => !s.dead).map((s) => ({ id: s.id, hp: s.hp, max: s.def.hp, x: s.x, y: s.y })),
      /** A free tile near the survivor to put `itemId` on, and the pack slot that holds it. */
      placeSpot(itemId) {
        const p = g.player;
        const slot = p.inv.findIndex((s) => s && s.itemId === itemId);
        if (slot < 0) return null;
        const ptx = Math.floor(p.x / 40);
        const pty = Math.floor(p.y / 40);
        for (let r = 1; r <= 5; r++) {
          for (let oy = -r; oy <= r; oy++) {
            for (let ox = -r; ox <= r; ox++) {
              if (Math.max(Math.abs(ox), Math.abs(oy)) !== r || g.whyNot(itemId, ptx + ox, pty + oy)) continue;
              const s = g.debug.screenOf((ptx + ox + 0.5) * 40, (pty + oy + 0.5) * 40, 0);
              if (clear(s) || g.pickAt(s.x, s.y)) continue;
              const u = g.ui.slots[slot];
              return { slot: [u.x + 25, u.y + 25], tile: [s.x, s.y] };
            }
          }
        }
        return null;
      },
      /** No creatures left on the map. */
      clearMobs() { for (let s = g.zworld.count - 1; s >= 0; s--) g.killMob(s, true); },
    };
  });
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const wave = () => page.evaluate(() => window.__probe.wave());
const ui = () => page.evaluate(() => window.__probe.ui());
const undead = () => page.evaluate(() => window.__probe.undead());
const safe = () => page.evaluate(() => window.__game.debug.set('hp', 1e6));
/** Give the item, then put it down with two real clicks. */
const place = async (id) => {
  await page.evaluate((item) => window.__game.debug.give(item, 1), id);
  const spot = await page.evaluate((item) => window.__probe.placeSpot(item), id);
  if (!spot) return false;
  await page.mouse.click(spot.slot[0], spot.slot[1]);
  await page.mouse.click(spot.tile[0], spot.tile[1]);
  await ff(0.2);
  return page.evaluate((item) => window.__game.structures.some((s) => s.id === item && !s.dead), id);
};

await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();

// ---- 1. the wave panel by day
const w0 = await wave();
const u0 = await ui();
if (!w0) {
  check(false, 'the wave panel counts down to the night and has a Start wave button', 'this build has no waves');
  for (const name of ['Start wave (a real click) brings the night at once, and three rifts open around the survivor', 'the dead of the wave come out of the rifts',
    'a kill gives experience, and a level raises health and heals', 'the dead grow with the wave', 'a fed survivor heals, a hungry one does not until a fire warms them, and starving warns',
    'two in five of a wave go for the camp and break it', 'dawn closes the rifts, burns the dead and pays for the wave', 'a save keeps the level, the experience, the wave and its open rifts']) check(false, name, 'no waves on this build');
} else {
  await ff(10);
  const u1 = await ui();
  check(/^Wave 1 in 3:40$/.test(u1.wave) && u1.start && u0.level === 'Lv 1' && u0.xp === '0/40',
    'the wave panel counts down to the night and has a Start wave button',
    `"${u1.wave}" (was "${u0.wave}" 10 s earlier), sub "${u1.sub}", button ${u1.start ? 'shown' : 'missing'}, level "${u0.level}" ${u0.xp}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'out/dbg/wave-1-day.png' });

  // ---- 2. Start wave: a real click on the button
  await page.mouse.click(1149, 164);
  await ff(0.1);
  const w1 = await wave();
  const u2 = await ui();
  const px = await page.evaluate(() => [window.__game.player.x, window.__game.player.y]);
  const riftOk = w1.rifts.length === 3 && w1.rifts.every((r) => r.open && Math.hypot(r.x - px[0], r.y - px[1]) >= 240 && Math.hypot(r.x - px[0], r.y - px[1]) <= 360);
  const onLand = await page.evaluate(() => window.__game.rifts.every((r) => window.__game.world.isLand(r.x, r.y)));
  check(w1.phase === 'night' && w1.wave === 1 && riftOk && onLand && !u2.start && /^Wave 1 · 5 left$/.test(u2.wave),
    'Start wave (a real click) brings the night at once, and three rifts open around the survivor',
    `phase ${w1.phase}, wave ${w1.wave}, rifts ${w1.rifts.map((r) => `${Math.round(Math.hypot(r.x - px[0], r.y - px[1]))} px`).join(' / ')} (all on land: ${onLand}), panel "${u2.wave}", button ${u2.start ? 'still shown' : 'hidden'}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'out/dbg/wave-2-night.png' });

  // ---- 3. the dead come out of the rifts
  const firstSeen = new Map();
  for (let i = 0; i < 80; i++) {
    await safe();
    await ff(0.25);
    const list = await undead();
    list.forEach((z, k) => { if (!firstSeen.has(k)) firstSeen.set(k, z); });
    if ((await wave()).spawned >= 5 && list.length >= 5) break;
  }
  const seen = [...firstSeen.values()];
  const near = seen.map((z) => Math.min(...w1.rifts.map((r) => Math.hypot(r.x - z.x, r.y - z.y))));
  const w2 = await wave();
  check(seen.length === 5 && near.every((d) => d <= 16) && w2.rifts.every((r) => r.n >= 1),
    'the dead of the wave come out of the rifts',
    `${seen.length} of the dead, first seen ${near.map((d) => d.toFixed(0)).join(', ')} px from the nearest rift; each rift sent ${w2.rifts.map((r) => r.n).join(', ')}`);
  check(seen.every((z) => z.sprite === 'zombie' && z.lvl === 1 && z.hp === 34) && w2.size === 5,
    'the first wave is five of the dead, all of them level 1', `${seen.map((z) => `${z.sprite} Lv${z.lvl} ${z.hp} hp`).join(', ')}`);

  // ---- 4. experience and levels
  await page.evaluate(() => { const g = window.__game; window.__probe.clearMobs(); g.debug.set('hp', 60); g.debug.gainXp(40); });
  const w3 = await wave();
  await page.waitForTimeout(250); // the HUD redraws on the next real frame
  const u3 = await ui();
  await safe();
  await page.evaluate(() => { const g = window.__game; const p = g.player; g.debug.spawnZombie(0, p.x + 30, p.y + 4); });
  for (let i = 0; i < 40; i++) { await safe(); await page.keyboard.press('Space'); await ff(0.3); if ((await undead()).length === 0) break; }
  const w4 = await wave();
  check(w3.level === 2 && w3.maxHp === 105 && w3.hp === 105 && /Level 2/.test(w3.toast) && u3.level === 'Lv 2' && w4.xp === 12 && w4.level === 2,
    'a kill gives experience, and a level raises health and heals',
    `40 XP → level ${w3.level}, max health ${w3.maxHp}, health ${w3.hp}, toast "${w3.toast}", HUD "${u3.level}"; a zombie killed with Space → ${w4.xp} XP`);

  // ---- 5. the dead grow with the wave
  const grown = await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    g.debug.spawnZombie(0, p.x + 160, p.y + 40, 5);
    const s = g.zworld.count - 1;
    const e = g.zworld.entityAt(s);
    const text = g.describe({ kind: 'mob', entity: e })?.text;
    const out = { hp: g.zstat.hp[s], dmg: g.zstat.dmg[s], lvl: g.zstat.lvl[s], text };
    g.killMob(s, true);
    return out;
  });
  check(grown.lvl === 5 && Math.abs(grown.hp - 34 * 1.32) < 0.01 && Math.abs(grown.dmg - 6 * 1.2) < 0.01 && /Lv 5/.test(grown.text),
    'the dead grow with the wave', `a level-5 zombie: ${grown.hp.toFixed(1)} hp (level 1: 34), ${grown.dmg.toFixed(1)} damage (level 1: 6), hint "${grown.text}"`);

  // ---- 6. healing
  await page.evaluate(() => { const g = window.__game; window.__probe.clearMobs(); g.debug.skipTo('day'); });
  const heal = async (hunger, seconds) => {
    await page.evaluate((h) => { const g = window.__game; g.debug.set('hp', 40); g.debug.set('hunger', h); }, hunger);
    await ff(seconds);
    return (await wave()).hp;
  };
  const fed = await heal(80, 10);
  const hungry = await heal(30, 10);
  const fire = await place('campfire');
  const warmed = await heal(30, 10);
  await page.evaluate(() => { const g = window.__game; g.hungryWarned = false; g.debug.set('hunger', 19); });
  await ff(0.1);
  const warn = (await wave()).toast;
  check(Math.abs(fed - 47) < 0.6 && hungry === 40 && fire && Math.abs(warmed - 43) < 0.6 && /starving/.test(warn),
    'a fed survivor heals, a hungry one does not until a fire warms them, and starving warns',
    `40 hp for 10 s by day: fed (hunger 80) → ${fed.toFixed(1)}, hungry (30) → ${hungry.toFixed(1)}, hungry by a lit campfire → ${warmed.toFixed(1)}; at hunger 19: "${warn}"`);

  // ---- 7. the siege
  await page.evaluate(() => { const g = window.__game; g.debug.skipTo('day'); window.__probe.clearMobs(); g.debug.set('hp', 1e6); });
  const camp = [await place('wall'), await place('wall'), await place('chest')];
  await page.evaluate(() => window.__game.debug.callNight());
  const siegers = new Set();
  let broke = false;
  let atWall = false;
  let before = (await page.evaluate(() => window.__probe.structures())).length;
  for (let i = 0; i < 70; i++) {
    await safe();
    await ff(0.5);
    const list = await undead();
    const st = await page.evaluate(() => window.__probe.structures());
    list.forEach((z, k) => { if (z.mode === 3) siegers.add(k); });
    if (st.some((s) => s.hp < s.max) || st.length < before) broke = true;
    if (list.some((z) => z.mode === 3 && st.some((s) => Math.hypot(s.x - z.x, s.y - z.y) < 40))) atWall = true;
    if (broke && atWall) break;
  }
  const st = await page.evaluate(() => window.__probe.structures());
  const w5 = await wave();
  check(camp.every(Boolean) && w5.wave === 2 && siegers.size >= 2 && broke && atWall,
    'two in five of a wave go for the camp and break it',
    `wave ${w5.wave} of ${w5.size}; ${siegers.size} of the dead besieged the camp; buildings now ${st.map((s) => `${s.id} ${Math.round(s.hp)}/${s.max}`).join(', ') || 'none left'}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'out/dbg/wave-3-siege.png' });

  // ---- 8. dawn
  for (let i = 0; i < 200; i++) { await safe(); await ff(1); if ((await wave()).phase === 'day') break; }
  await ff(3.5); // the dead burn for a few seconds after the sun is up
  const w6 = await wave();
  const left = (await undead()).length;
  const u6 = await ui();
  check(w6.phase === 'day' && w6.rifts.length === 0 && left === 0 && /Wave 2 held: \+50 XP/.test(w6.toast) && u6.start,
    'dawn closes the rifts, burns the dead and pays for the wave',
    `day ${await page.evaluate(() => window.__game.day)}, rifts ${w6.rifts.length}, the dead left ${left}, toast "${w6.toast}", panel "${u6.wave}"`);

  // ---- 9. a save
  await page.evaluate(() => window.__game.debug.callNight());
  await safe();
  await ff(4);
  const w7 = await wave();
  await page.evaluate(() => window.__game.debug.save());
  await open();
  const w8 = await wave();
  check(w8.wave === w7.wave && w8.level === w7.level && w8.xp === w7.xp && w8.phase === 'night' && w8.spawned === w7.spawned && w8.rifts.length === 3 && w8.rifts.every((r) => r.open)
    && w8.rifts.every((r, i) => Math.hypot(r.x - w7.rifts[i].x, r.y - w7.rifts[i].y) < 2),
    'a save keeps the level, the experience, the wave and its open rifts',
    `saved at wave ${w7.wave}, level ${w7.level}, ${w7.xp} XP, ${w7.spawned} of the dead out; reloaded at wave ${w8.wave}, level ${w8.level}, ${w8.xp} XP, ${w8.spawned} out, ${w8.rifts.length} rifts open`);
}

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? '\nall checks passed, no page errors' : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
