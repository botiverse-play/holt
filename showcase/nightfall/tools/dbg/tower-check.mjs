// Probe for the towers (2026-12-04): crafting an upgrade kit and using it on a tower with a click, what the second
// level changes (sprite, health, capacity, damage, reach, rate of fire), the fire tower (what it hits burns), the ice
// tower (what it hits is slowed), the leader's light, what a save keeps, and the width of the title dialog.
// Usage: node tools/dbg/tower-check.mjs [--html other-build.html]   (after node build.mjs)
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
// The zombies under test are given a large health so that they survive. It has to stay well under a million: health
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
  // Real time passes between the scripted steps; stop it from advancing the world (the engine's simulate-only
  // tick does the advancing), and add the helpers the script drives the game with.
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    // The towers are built and shot at within 300 px of the survivor: clear what stands round, so that the map's
    // trees do not stand between a tower and its target.
    for (const n of g.nodes) if (Math.hypot(n.x - g.player.x, n.y - g.player.y) < 760) g.removeNode(n);
    const clear = (s) => (s.x < 310 && s.y < 660) || s.y > 600 || s.y < 100 || s.x > 900; // under the HUD
    window.__probe = {
      towers: () => (g.debug.towers ? g.debug.towers() : null),
      mobs: () => Array.from({ length: g.zworld.count }, (_, s) => ({
        sprite: g.debug.mobs()[s].sprite, x: g.zpos.x[s], y: g.zpos.y[s], hp: g.zstat.hp[s], speed: g.zstat.speed[s],
        v: Math.hypot(g.zvel.vx[s], g.zvel.vy[s]), scorch: g.zstat.scorch[s], chill: g.zstat.chill[s],
      })),
      pack: () => Object.fromEntries(g.player.inv.filter(Boolean).map((s) => [s.itemId, s.count])),
      toast: () => g.lastToast,
      xp: () => g.xp + (() => { let t = 0; for (let l = 1; l < g.level; l++) t += 40 + 25 * (l - 1); return t; })(),
      /** A free tile near the survivor to put `itemId` on, and the pack slot that holds it. */
      placeSpot(itemId) {
        const p = g.player;
        const slot = p.inv.findIndex((s) => s && s.itemId === itemId);
        if (slot < 0) return null;
        const ptx = Math.floor(p.x / 40);
        const pty = Math.floor(p.y / 40);
        for (let r = 1; r <= 6; r++) {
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
      /** A screen point on the structure `id` nearest to the survivor that a click reaches. */
      structPoint(id) {
        const p = g.player;
        const s = g.structures.filter((x) => !x.dead && x.id === id).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        if (!s) return null;
        const h = g.spriteSize(g.structFrame(s))?.h ?? 40;
        for (const k of [0.3, 0.5, 0.7, 0.15]) {
          const pt = g.debug.screenOf(s.x, s.y, h * k);
          const hit = g.pickAt(pt.x, pt.y);
          if (hit && hit.kind === 'struct' && hit.s === s) return { x: pt.x, y: pt.y };
        }
        return null;
      },
      /** The crafting tab a recipe is under, its row's click point, and whether the tab is showing. */
      recipe(id) {
        const r = g.ui.rows.find((x) => x.r.id === id);
        if (!r) return null;
        const tab = g.ui.tabs[r.cat];
        return { cat: r.cat, showing: g.craftCat === r.cat && g.ui.showCraft, tab: [tab.x + tab.w / 2, tab.y + 13], row: [112, r.parts[0].y + 17], tabs: g.ui.tabs.length, tabRight: tab.x + tab.w, panelRight: 12 + 284 };
      },
      clearMobs() { for (let s = g.zworld.count - 1; s >= 0; s--) g.killMob(s, true); },
    };
  });
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const towers = () => page.evaluate(() => window.__probe.towers());
const mobs = () => page.evaluate(() => window.__probe.mobs());
const pack = () => page.evaluate(() => window.__probe.pack());
const safe = () => page.evaluate((v) => window.__game.debug.set('hp', v), HP);
const give = (id, n) => page.evaluate(([i, k]) => window.__game.debug.give(i, k), [id, n]);
const clearMobs = async () => { await page.evaluate(() => window.__probe.clearMobs()); await ff(1.2); };
/** Give the item, then put it down with two real clicks. */
const place = async (id) => {
  await give(id, 1);
  const spot = await page.evaluate((item) => window.__probe.placeSpot(item), id);
  if (!spot) return false;
  await page.mouse.click(spot.slot[0], spot.slot[1]);
  await page.mouse.click(spot.tile[0], spot.tile[1]);
  await ff(0.2);
  return page.evaluate((item) => window.__game.structures.some((s) => s.id === item && !s.dead), id);
};
/** Click the structure `id` (a real click); the survivor walks to it and uses it. */
const useStruct = async (id) => {
  const pt = await page.evaluate((i) => window.__probe.structPoint(i), id);
  if (!pt) return false;
  await page.mouse.click(pt.x, pt.y);
  await ff(4); // long enough to walk there from anywhere near
  return true;
};
const tower = async (id, n = 0) => (await towers()).filter((t) => t.id === id)[n];

/** One zombie `dx`, `dy` from the tower `id` (the `n`th of that kind), with a huge health so that it survives what is
 *  done to it. `still` keeps it standing where it is put. */
const zombieAt = (id, dx, dy, n = 0, still = true) => page.evaluate(([i, x, y, k, hold, hp]) => {
  const g = window.__game;
  const s = g.structures.filter((q) => !q.dead && q.id === i)[k];
  // The same distance from the tower, whichever way is land and is out of the reach of the other towers of its kind
  // (a zombie in the reach of both would be shot by both).
  const reach = Math.hypot(x, y);
  const others = g.structures.filter((q) => !q.dead && q.id === i && q !== s);
  for (let k = 0; k < 8; k++) {
    const ax = Math.round(Math.cos((k * Math.PI) / 4) * reach);
    const ay = Math.round(Math.sin((k * Math.PI) / 4) * reach);
    if (g.world.isLand(s.x + ax, s.y + ay) && others.every((q) => Math.hypot(q.x - s.x - ax, q.y - s.y - ay) > 325)) { x = ax; y = ay; break; }
  }
  const e = g.debug.spawnZombie(0, s.x + x, s.y + y, 1);
  const slot = g.zworld.slotOf(e);
  g.zstat.hp[slot] = hp;
  g.zstat.speed[slot] = 40; // the same for every zombie here
  if (hold) g.zstat.stun[slot] = 1e9;
  return slot;
}, [id, dx, dy, n, still, HP]);

await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();
await safe();
const has = await page.evaluate(() => !!(window.__game.debug.towers && window.__game.debug.items.up_tower_arrow && window.__game.debug.items.tower_fire));
if (!has) console.log('this build has no tower upgrades, fire tower or ice tower: every check below is expected to fail');

// ---- 1. the title dialog is wide enough for its longest line
await step('the title dialog holds its longest line', async () => {
  await page.evaluate(() => { const g = window.__game; g.debug.title(); });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const g = window.__game;
    const box = g.modal.root.list[1];
    const bg = box.list[0];
    const lines = box.list.filter((c) => c.text !== undefined && c.text.length > 30).map((c) => ({ text: c.text, w: c.width ?? c.displayWidth ?? 0 }));
    const w = lines.map((l) => l.w);
    return { boxW: bg.width ?? bg.w ?? 0, widest: Math.max(0, ...w), longest: lines.sort((a, b) => b.w - a.w)[0]?.text ?? '' };
  });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__game.mode === 'play');
  check(r.boxW >= 680 && r.widest <= r.boxW - 16,
    'the title dialog holds its longest line', `dialog ${r.boxW} px wide; its longest line is ${Math.round(r.widest)} px ("${r.longest.slice(0, 40)}…")`);
});

// ---- 2. an upgrade kit from the recipe list, with a real click
await step('an upgrade kit is crafted at the forge with a real click on its recipe', async () => {
  const forge = await place('workshop');
  for (const [id, n] of [['planks', 4], ['ore', 2], ['arrows', 6]]) await give(id, n);
  const rec = await page.evaluate(() => window.__probe.recipe('up_tower_arrow'));
  if (!rec) throw new Error('no upgrade kit recipe in the crafting panel');
  if (!rec.showing) await page.mouse.click(rec.tab[0], rec.tab[1]);
  await page.mouse.click(rec.row[0], rec.row[1]);
  const p = await pack();
  check(forge && rec.tabs === 5 && rec.tabRight <= rec.panelRight && p.up_tower_arrow === 1 && /Arrow tower upgrade/.test(await page.evaluate(() => window.__probe.toast())),
    'an upgrade kit is crafted at the forge with a real click on its recipe',
    `forge placed ${forge}; ${rec.tabs} tabs, the last ends at x=${Math.round(rec.tabRight)} (panel ends at ${rec.panelRight}); kit in the pack: ${p.up_tower_arrow ?? 0}; toast "${await page.evaluate(() => window.__probe.toast())}"`);
});

// ---- 3. the kit goes onto the tower that is clicked
await step('a click on a tower with its kit in the pack takes it to level 2', async () => {
  const built = await place('tower_arrow');
  const before = await tower('tower_arrow');
  const hint0 = await page.evaluate(() => { const g = window.__game; const s = g.structures.find((x) => x.id === 'tower_arrow'); return g.describe({ kind: 'struct', s }).text; });
  const clicked = await useStruct('tower_arrow');
  const after = await tower('tower_arrow');
  const p = await pack();
  const hint1 = await page.evaluate(() => { const g = window.__game; const s = g.structures.find((x) => x.id === 'tower_arrow'); return g.describe({ kind: 'struct', s }).text; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'out/dbg/tower-1-level2.png' });
  // a second click, with arrows but no kit, only loads it: up to the bigger capacity
  await give('arrows', 70);
  await useStruct('tower_arrow');
  const loaded = await tower('tower_arrow');
  check(built && clicked && before.level === 1 && before.frame === 'struct/tower_arrow' && /click to upgrade/.test(hint0) && after.level === 2 && after.frame === 'struct/tower_arrow2'
    && after.hp === 180 && !p.up_tower_arrow && /level 2/.test(hint1) && loaded.level === 2 && loaded.ammo === 60,
    'a click on a tower with its kit in the pack takes it to level 2',
    `before: level ${before.level}, "${before.frame}", hint "${hint0}"; after one click: level ${after.level}, "${after.frame}", health ${after.hp}, kit left ${p.up_tower_arrow ?? 0}, hint "${hint1}"; a second click with 70 arrows loaded ${loaded.ammo}`);
});

// ---- 4. what the second level changes
await step('level 2 hits harder, reaches further and fires faster than level 1', async () => {
  await clearMobs();
  const built = await place('tower_arrow'); // a second arrow tower, left at level 1
  const lvl1 = await tower('tower_arrow', 1);
  // The survivor stands well away from both, and each zombie stands still 300 px from its tower: out of the reach of
  // level 1 (270 px), inside that of level 2 (310 px).
  await page.evaluate(() => { const g = window.__game; const s = g.structures.filter((x) => x.id === 'tower_arrow')[1]; g.debug.teleport(s.x + 900, s.y); });
  await page.evaluate(() => { const g = window.__game; for (const s of g.structures) if (s.id === 'tower_arrow') { s.ammo = 40; s.cd = 0; } });
  const a = await zombieAt('tower_arrow', 300, 0, 0);
  const b = await zombieAt('tower_arrow', 300, 0, 1);
  const t0 = await page.evaluate(() => window.__game.clock.simTimeMs);
  let first = null;
  let second = null;
  let hpB = HP;
  for (let i = 0; i < 40 && !second; i++) {
    await ff(0.05);
    const m = await mobs();
    if (!first && m[a].hp < HP) first = { dmg: HP - m[a].hp, t: i * 0.05 };
    else if (first && m[a].hp < HP - first.dmg - 0.01) second = { t: i * 0.05 };
    hpB = m[b].hp;
  }
  check(built && lvl1.level === 1 && !!first && Math.abs(first.dmg - 19.2) < 0.01 && !!second && Math.abs(second.t - first.t - 0.56) < 0.12 && hpB === HP,
    'level 2 hits harder, reaches further and fires faster than level 1',
    `a zombie standing 300 px off: level 2 hit it for ${first?.dmg.toFixed(1)} (level 1: 12) and again ${(second ? second.t - first.t : NaN).toFixed(2)} s later (level 1: 0.70 s); the level-1 tower did not fire (zombie health ${hpB === HP ? 'untouched' : hpB})`);
});

// ---- 5. the fire tower
await step('a fire tower sets what it hits alight', async () => {
  await clearMobs();
  const built = await place('tower_fire');
  await give('arrows', 40);
  await useStruct('tower_fire'); // load
  const t = await tower('tower_fire');
  const z = await zombieAt('tower_fire', 120, 0);
  let hit = null;
  for (let i = 0; i < 60 && !hit; i++) {
    await ff(0.05);
    const m = await mobs();
    if (m[z].scorch > 0) hit = { hp: m[z].hp, scorch: m[z].scorch };
  }
  await page.evaluate(() => { const g = window.__game; for (const s of g.structures) if (s.id === 'tower_fire') s.ammo = 0; }); // nothing more is shot
  await ff(1.0);
  const m = await mobs();
  const burn = hit ? hit.hp - m[z].hp : 0;
  check(built && t.ammo === 40 && !!hit && Math.abs(hit.scorch - 3) < 0.2 && Math.abs(burn - 6) < 0.5 && m[z].scorch > 1.5,
    'a fire tower sets what it hits alight',
    `loaded ${t.ammo} arrows; the first arrow took ${hit ? (HP - hit.hp).toFixed(0) : '?'} health and left it burning for ${hit?.scorch.toFixed(2)} s; with the tower silent it lost ${burn.toFixed(2)} more in the next second (6 a second), ${m[z].scorch.toFixed(2)} s of burning left`);
});

// ---- 6. the ice tower
await step('an ice tower slows what it hits to half speed', async () => {
  await clearMobs();
  const built = await place('tower_ice');
  await give('arrows', 40);
  await useStruct('tower_ice');
  const t = await tower('tower_ice');
  // The survivor stands beyond the zombie, on the far side from the tower, so that nothing is in its way.
  await page.evaluate(() => { const g = window.__game; const s = g.structures.find((x) => x.id === 'tower_ice'); g.debug.teleport(s.x + 420, s.y); });
  const z = await zombieAt('tower_ice', 120, 0, 0, false);
  let hit = null;
  for (let i = 0; i < 60 && !hit; i++) {
    await ff(0.05);
    const m = await mobs();
    if (m[z].chill > 0) hit = m[z].chill;
  }
  await page.evaluate(() => { const g = window.__game; for (const s of g.structures) if (s.id === 'tower_ice') s.ammo = 0; });
  await ff(1.2);
  const m = await mobs();
  const slow = m[z].v / m[z].speed;
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'out/dbg/tower-2-ice.png' });
  check(built && t.ammo === 40 && !!hit && Math.abs(hit - 2.5) < 0.2 && m[z].chill > 1 && Math.abs(slow - 0.5) < 0.08,
    'an ice tower slows what it hits to half speed',
    `loaded ${t.ammo} arrows; the first arrow chilled it for ${hit?.toFixed(2)} s; 1.2 s later it is moving at ${(slow * 100).toFixed(0)}% of its speed with ${m[z].chill.toFixed(2)} s of chill left`);
});

// ---- 7. a save
await step('a save keeps the level of every tower', async () => {
  await clearMobs();
  const before = await towers();
  await page.evaluate(() => window.__game.debug.save());
  await open();
  const after = await towers();
  const same = before.length === after.length && before.every((t, i) => after[i].id === t.id && after[i].level === t.level && after[i].frame === t.frame && after[i].hp === t.hp);
  check(before.length >= 3 && before.some((t) => t.level === 2) && same,
    'a save keeps the level of every tower', `before: ${before.map((t) => `${t.id} L${t.level}`).join(', ')}; after reloading: ${after.map((t) => `${t.id} L${t.level}`).join(', ')}`);
});

// ---- 8. the leader's light
await step('the leader carries a light, and takes it away when it falls', async () => {
  await safe();
  const r = await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    const e = g.debug.spawnMob('zombie_leader', p.x + 150, p.y);
    const slot = g.zworld.slotOf(e);
    window.__ff = true;
    g.debug.ff(0.3);
    window.__ff = false;
    const on = g.lights.get('leader');
    const out = { on: on ? { radius: on.radius, color: on.color, x: on.x } : null, lx: g.zpos.x[slot], px: p.x };
    g.damageMob(slot, 1e6, p.x, p.y, 0, true);
    window.__ff = true;
    g.debug.ff(0.3);
    window.__ff = false;
    out.off = !g.lights.has('leader');
    return out;
  });
  check(!!r.on && r.on.radius === 100 && r.on.color === 0xb89cff && Math.abs(r.on.x - r.lx) < 30 && r.off,
    'the leader carries a light, and takes it away when it falls', `light: ${r.on ? `radius ${r.on.radius}, colour #${r.on.color.toString(16)}, ${Math.round(Math.abs(r.on.x - r.lx))} px from the leader` : 'none'}; after it fell the light is gone: ${r.off}`);
});

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? '\nall checks passed, no page errors' : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
