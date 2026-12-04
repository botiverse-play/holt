// Probe for the shelter respawn (2026-12-04): with a shelter standing, a fall is not the end of the run.
//   1. No shelter: a blow that kills ends the run and clears the save (as before), and the dialog says what a shelter would have done.
//   2. A shelter crafted and placed with real clicks: the same blow knocks the survivor down; the run waits on a dialog, the save stays.
//   3. Waking up (a real click on the dialog): beside the shelter, 60 hp, same pack, same day and time, save written.
//   4. Waking at night with the dead already on the shelter: they are thrown back and dazed, and the survivor lives.
//   5. Starving to death also ends at the shelter; Enter wakes the survivor.
//   6. A save keeps the shelter and the number of falls.
// Usage: node tools/dbg/respawn-check.mjs [--html other-build.html]   (after node build.mjs)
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
    const clear = (s) => (s.x < 300 && s.y > 80 && s.y < 640) || s.y > 600 || s.y < 80 || s.x > 1080; // under the HUD
    window.__probe = {
      pack: () => g.player.inv.map((s) => (s ? `${s.itemId}x${s.count}` : '-')),
      hasSave: () => { try { return localStorage.getItem('nightfall-v4-save') !== null; } catch { return false; } },
      state: () => {
        const p = g.player;
        const s = g.debug.shelter ? g.debug.shelter() : null; // a build without the shelter has no such hook
        return {
          mode: g.mode, modal: g.modal?.kind ?? null, dead: p.dead, hp: p.hp, hunger: p.hunger, x: p.x, y: p.y,
          day: g.day, dayT: g.dayT, deaths: g.deaths, safeT: g.safeT, pack: window.__probe.pack(), save: window.__probe.hasSave(),
          shelter: s ? { x: s.x, y: s.y, r: s.r, d: Math.hypot(s.x - p.x, s.y - p.y) } : null,
        };
      },
      /** What the dialog on screen says. */
      dialog: () => {
        if (!g.modal) return null;
        const box = g.modal.root.list[1];
        return { kind: g.modal.kind, heading: box.list[1].text, lines: box.list.slice(2, -1).map((x) => x.text), button: box.list.at(-1).list[1].text };
      },
      button: () => { const b = g.modal.buttons[0]; return [b.x + b.w / 2, b.y + b.h / 2]; },
      /** Tab and row to click for a recipe. */
      craftPoint(recipeId) {
        const row = g.ui.rows.find((r) => r.r.id === recipeId);
        if (!row) return null;
        const tab = g.ui.tabs[row.cat];
        const bg = row.parts[0];
        return { tab: [tab.x + tab.w / 2, tab.y + tab.h / 2], row: [bg.x + bg.width / 2, bg.y + bg.height / 2] };
      },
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
      /** The undead near the survivor: how far each one is, and how long it is dazed. */
      undead: () => {
        const out = [];
        for (let s = 0; s < g.zworld.count; s++) {
          if (!g.debug.mobs()[s] || !['zombie', 'zombie_runner', 'zombie_brute'].includes(g.debug.mobs()[s].sprite)) continue;
          out.push({ d: Math.hypot(g.zpos.x[s] - g.player.x, g.zpos.y[s] - g.player.y), stun: g.zstat.stun[s] });
        }
        return out.sort((a, b) => a.d - b.d);
      },
    };
  });
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const state = () => page.evaluate(() => window.__probe.state());
const dialog = () => page.evaluate(() => window.__probe.dialog());
/** A real death: a zombie walks up to a survivor on 3 hp and strikes. */
const kill = async () => {
  await page.evaluate(() => { const g = window.__game; const p = g.player; g.debug.set('hp', 3); g.debug.spawnZombie(0, p.x + 34, p.y + 6); });
  for (let i = 0; i < 48; i++) {
    await ff(0.25);
    if (await page.evaluate(() => window.__game.mode !== 'play')) return true;
  }
  return false;
};
const wake = async () => { const b = await page.evaluate(() => window.__probe.button()); await page.mouse.click(b[0], b[1]); };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();

// ---- 1. no shelter: the run ends, the save is gone
await page.evaluate(() => { const g = window.__game; g.debug.give('twigs', 5); g.debug.save(); });
const killed = await kill();
const s1 = await state();
const d1 = await dialog();
check(killed && s1.mode === 'over' && s1.modal === 'over' && s1.dead && !s1.save,
  'without a shelter a killing blow ends the run and clears the save',
  `mode ${s1.mode}, dialog ${s1.modal}, save ${s1.save ? 'kept' : 'cleared'}`);
check(!!d1 && d1.lines.length === 3 && /shelter/i.test(d1.lines[2]),
  'the game-over dialog says that a shelter would have saved the run', d1 ? `"${d1.heading}" / ${JSON.stringify(d1.lines)}` : 'no dialog');
await page.waitForTimeout(400);
await page.screenshot({ path: 'out/dbg/respawn-1-over.png' });

// ---- 2. a shelter, built with the game's own actions
await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();
const recipe = await page.evaluate(() => window.__game.debug.recipes.find((r) => r.id === 'shelter') ?? null);
if (!recipe) {
  check(false, 'a shelter can be crafted and placed with real clicks', 'this build has no shelter recipe');
  for (const name of ['a fall with a shelter waits on a dialog and keeps the save', 'waking up beside the shelter with 60 hp, the same pack and the same day',
    'waking at night among the dead is survivable', 'starving to death ends at the shelter, Enter wakes the survivor', 'a save keeps the shelter and the number of falls']) check(false, name, 'no shelter on this build');
} else {
  await page.evaluate(() => { const g = window.__game; for (const [id, n] of Object.entries(g.debug.recipes.find((r) => r.id === 'shelter').cost)) g.debug.give(id, n); });
  const cp = await page.evaluate(() => { window.__game.ui.showCraft = true; return window.__probe.craftPoint('shelter'); });
  await page.mouse.click(cp.tab[0], cp.tab[1]);
  await page.mouse.click(cp.row[0], cp.row[1]);
  const crafted = await page.evaluate(() => { const g = window.__game; g.ui.showCraft = false; return g.player.inv.some((s) => s && s.itemId === 'shelter'); });
  const spot = await page.evaluate(() => window.__probe.placeSpot('shelter'));
  if (spot) {
    await page.mouse.click(spot.slot[0], spot.slot[1]);
    await page.mouse.click(spot.tile[0], spot.tile[1]);
    await ff(0.2);
  }
  const built = await page.evaluate(() => { const g = window.__game; const s = g.debug.shelter(); return s ? { x: s.x, y: s.y, r: s.r, hp: s.hp, hover: g.describe({ kind: 'struct', s })?.text } : null; });
  check(crafted && !!built, 'a shelter can be crafted and placed with real clicks',
    `crafted ${crafted}, placed ${!!built}${built ? ` at ${Math.round(built.x)},${Math.round(built.y)}; hover: "${built.hover}"` : ''}`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'out/dbg/respawn-2-shelter.png' });

  // ---- 3. the same blow now only knocks the survivor down
  await page.evaluate(() => { const g = window.__game; g.debug.give('berries', 4); g.debug.save(); });
  const packBefore = (await state()).pack;
  const killed2 = await kill();
  const s2 = await state();
  const d2 = await dialog();
  check(killed2 && s2.mode === 'down' && s2.modal === 'down' && s2.dead && s2.save && s2.deaths === 1 && same(s2.pack, packBefore),
    'a fall with a shelter waits on a dialog and keeps the save',
    `mode ${s2.mode}, dialog ${d2 ? `"${d2.heading}" / ${JSON.stringify(d2.lines)}` : 'none'}, deaths ${s2.deaths}, save ${s2.save ? 'kept' : 'cleared'}`);
  await page.keyboard.press('Space'); // mashing the attack key must not skip the dialog
  await page.waitForTimeout(500);
  const s2b = await state();
  check(s2b.mode === 'down' && s2b.dayT === s2.dayT, 'the run stands still on the dialog, and Space does nothing', `mode ${s2b.mode} after 0.5 s of real time and a Space press, time ${s2.dayT.toFixed(2)} → ${s2b.dayT.toFixed(2)}`);
  await page.screenshot({ path: 'out/dbg/respawn-3-down.png' });

  // ---- 4. wake up: a real click on the dialog's button
  await wake();
  const s3 = await state();
  const okPos = !!s3.shelter && s3.shelter.d >= s3.shelter.r + 9 - 0.5 && s3.shelter.d <= 62;
  check(s3.mode === 'play' && s3.modal === null && !s3.dead && s3.hp === 60 && s3.hunger >= 20 && okPos && same(s3.pack, packBefore) && s3.day === s2.day && Math.abs(s3.dayT - s2.dayT) < 0.05 && s3.save,
    'waking up beside the shelter with 60 hp, the same pack and the same day',
    `mode ${s3.mode}, hp ${s3.hp}, hunger ${Math.round(s3.hunger)}, ${s3.shelter ? `${s3.shelter.d.toFixed(0)} px from the shelter (its radius ${s3.shelter.r})` : 'no shelter'}, pack ${same(s3.pack, packBefore) ? 'unchanged' : 'CHANGED'}, day ${s3.day} at ${s3.dayT.toFixed(2)} s (was ${s2.dayT.toFixed(2)}), save ${s3.save ? 'written' : 'missing'}`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'out/dbg/respawn-4-awake.png' });

  // ---- 5. at night, with the dead already on the shelter
  await page.evaluate(() => {
    const g = window.__game;
    const s = g.debug.shelter();
    g.debug.skipTo('night');
    for (let i = 0; i < 3; i++) { const a = 0.6 + i * 2.1; g.debug.spawnZombie(i, s.x + Math.cos(a) * 64, s.y + Math.sin(a) * 64); }
  });
  await ff(1.2); // they close in
  const near = await page.evaluate(() => window.__probe.undead().slice(0, 3));
  await page.evaluate(() => window.__game.debug.hurt(0));
  await wake();
  const s4 = await state();
  const dazed = await page.evaluate(() => window.__probe.undead().slice(0, 3));
  await ff(0.6);
  const thrown = await page.evaluate(() => window.__probe.undead().slice(0, 3));
  await ff(4.4);
  const s4b = await state();
  const far = (list) => list.map((z) => z.d.toFixed(0)).join(', ');
  check(s4.mode === 'play' && s4.hp === 60 && s4.safeT > 2.9 && dazed.every((z) => z.stun >= 2.9) && thrown.every((z, i) => z.d > (near[i]?.d ?? 0) + 8) && s4b.mode === 'play' && s4b.hp > 0,
    'waking at night among the dead is survivable',
    `the dead were ${far(near)} px away; on waking they are dazed for ${dazed.map((z) => z.stun.toFixed(1)).join(', ')} s, ${s4.safeT.toFixed(1)} s of safety; after 0.6 s they are ${far(thrown)} px away; 5 s after waking: ${s4b.mode}, hp ${Math.round(s4b.hp)}`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'out/dbg/respawn-5-night.png' });

  // ---- 6. starving to death ends at the shelter too; Enter wakes the survivor
  const falls = (await state()).deaths; // the fall at night counts too
  await page.evaluate(() => { const g = window.__game; for (let s = g.zworld.count - 1; s >= 0; s--) g.killMob(s); g.debug.set('hunger', 0); g.debug.set('hp', 1); });
  await ff(1.5);
  const s5 = await state();
  await page.keyboard.press('Enter');
  const s5b = await state();
  check(s5.mode === 'down' && s5b.mode === 'play' && s5b.hp === 60 && s5b.hunger === 20 && s5b.deaths === falls + 1,
    'starving to death ends at the shelter, Enter wakes the survivor', `after starving: ${s5.mode}; after Enter: ${s5b.mode}, hp ${s5b.hp}, hunger ${s5b.hunger}, falls ${falls} → ${s5b.deaths}`);

  // ---- 7. a save keeps the shelter and the number of falls
  await page.evaluate(() => window.__game.debug.save());
  await open();
  const s6 = await state();
  const killed3 = await kill();
  const s6b = await state();
  check(!!s6.shelter && s6.deaths === s5b.deaths && killed3 && s6b.mode === 'down' && s6b.deaths === s5b.deaths + 1,
    'a save keeps the shelter and the number of falls', `after reload: shelter ${!!s6.shelter}, falls ${s6.deaths}; after another fall: ${s6b.mode}, falls ${s6b.deaths}`);
}

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? '\nall checks passed, no page errors' : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
