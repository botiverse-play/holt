// Probe for the guided objective chain (2026-12-04): every step can be completed, in order, with the game's own
// actions (real clicks and key presses); the panel text and the world marker follow; a save keeps the position;
// a step that was done early is skipped.
// Usage: bun tools/dbg/objective-check.mjs [--html other-build.html]   (after bun build.mjs)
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
    g.debug.set('hp', 1e6);
    const clear = (s) => (s.x < 300 && s.y > 80 && s.y < 640) || s.y > 600 || s.y < 80 || s.x > 1080; // under the HUD
    window.__probe = {
      /** Nearest node of these types with a free spot to stand on and a click point that lands on it. */
      findNode(types) {
        const p = g.player;
        const list = g.nodes.filter((n) => types.includes(n.type) && !n.gone && !n.empty).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        for (const n of list) {
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + 0.3;
            const x = n.x + Math.cos(a) * (n.r + 12);
            const y = n.y + Math.sin(a) * (n.r + 12);
            if (!g.world.isLand(x, y) || g.world.blocked[Math.floor(y / 40) * 96 + Math.floor(x / 40)]) continue;
            g.debug.teleport(x, y);
            const f = g.spriteSize(g.nodeFrame(n));
            const s = g.debug.screenOf(n.x, n.y, f.h * 0.45);
            if (clear(s)) continue;
            const hit = g.pickAt(s.x, s.y);
            if (!hit || hit.node !== n) continue;
            return { x: s.x, y: s.y, type: n.type };
          }
        }
        return null;
      },
      /** The scripted run hoards; a player would not. Clear the pack down to a few stacks when it is nearly full. */
      makeRoom(keep = 7) {
        const inv = g.player.inv;
        for (let k = inv.length - 1; k >= 0 && inv.filter(Boolean).length > keep; k--) if (inv[k]) inv[k] = null;
        g.syncHand();
      },
      /** Walk up to the nearest station of this tech level (the workbench, the forge). */
      goToStation(tech) {
        const list = g.structures.filter((s) => !s.dead && s.def.tech === tech).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        for (const s of list) {
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 + 0.3;
            const x = s.x + Math.cos(a) * (s.r + 16);
            const y = s.y + Math.sin(a) * (s.r + 16);
            if (!g.world.isLand(x, y) || g.world.blocked[Math.floor(y / 40) * 96 + Math.floor(x / 40)]) continue;
            g.debug.teleport(x, y);
            return true;
          }
        }
        return false;
      },
      /** A free tile near the survivor to put `itemId` on, and the pack slot that holds it. */
      placeSpot(itemId) {
        const p = g.player;
        const slot = p.inv.findIndex((s) => s && s.itemId === itemId);
        const placing = g.placing === itemId; // a thing that was made for placing (a chest) is already in hand
        if (slot < 0 && !placing) return null;
        const ptx = Math.floor(p.x / 40);
        const pty = Math.floor(p.y / 40);
        for (let r = 1; r <= 5; r++) {
          for (let oy = -r; oy <= r; oy++) {
            for (let ox = -r; ox <= r; ox++) {
              if (Math.max(Math.abs(ox), Math.abs(oy)) !== r || g.whyNot(itemId, ptx + ox, pty + oy)) continue;
              const s = g.debug.screenOf((ptx + ox + 0.5) * 40, (pty + oy + 0.5) * 40, 0);
              if (clear(s) || g.pickAt(s.x, s.y)) continue;
              const u = placing ? null : g.ui.slots[slot];
              return { slot: u ? [u.x + 25, u.y + 25] : null, tile: [s.x, s.y] };
            }
          }
        }
        return null;
      },
      /** Screen point of the nearest standing structure that passes `test`, or null. */
      structPoint(kind) {
        const p = g.player;
        const test = kind === 'fire' ? (s) => !!s.def.fire : kind === 'farm' ? (s) => !!s.def.farm : (s) => s.id === kind;
        const list = g.structures.filter((s) => !s.dead && test(s)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        for (const s of list) {
          const f = g.spriteSize(g.structFrame(s));
          for (let k = 0; k < 8; k++) { // walk up to it, as a player would
            const a = (k / 8) * Math.PI * 2 + 0.3;
            const x = s.x + Math.cos(a) * (s.r + 14);
            const y = s.y + Math.sin(a) * (s.r + 14);
            if (!g.world.isLand(x, y) || g.world.blocked[Math.floor(y / 40) * 96 + Math.floor(x / 40)]) continue;
            g.debug.teleport(x, y);
            const pt = g.debug.screenOf(s.x, s.y, (f?.h ?? 40) * 0.45);
            if (clear(pt)) continue;
            const hit = g.pickAt(pt.x, pt.y);
            if (hit && hit.s === s) return { x: pt.x, y: pt.y };
          }
        }
        return null;
      },
      /** Tab and row to click for a recipe. */
      craftPoint(recipeId) {
        const row = g.ui.rows.find((r) => r.r.id === recipeId);
        if (!row) return null;
        const tab = g.ui.tabs[row.cat];
        const bg = row.parts[0];
        return { tab: [tab.x + tab.w / 2, tab.y + tab.h / 2], row: [bg.x + bg.width / 2, bg.y + bg.height / 2] };
      },
      /** A creature of this kind put down `d` px from the survivor (the chain is about the step, not the search), and a screen point on it. */
      putMob(name, d) {
        const p = g.player;
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2 + 0.3;
          const x = p.x + Math.cos(a) * d;
          const y = p.y + Math.sin(a) * d;
          if (!g.world.isLand(x, y) || g.world.blocked[Math.floor(y / 40) * 96 + Math.floor(x / 40)]) continue; // not in the water, not inside anything solid
          const e = g.debug.spawnMob(name, x, y);
          const i = g.zworld.slotOf(e);
          g.zstat.stun[i] = 1e9; // it stays where it is put until the click
          const s = { x: 0, y: 0 };
          const at = g.debug.screenOf(x, y, 0);
          s.x = at.x;
          s.y = at.y - 30;
          const hit = g.pickAt(s.x, s.y);
          if (hit && hit.kind === 'mob' && hit.entity === e && !clear(s)) return s; // `clear` is true where the HUD covers the world
          g.killMob(i, true);
        }
        return null;
      },
      /** A shore to fish from near the survivor: stands the survivor on a free tile of land next to the sea and returns a screen point on the water within reach. */
      waterPoint() {
        const p = g.player;
        const ptx = Math.floor(p.x / 40);
        const pty = Math.floor(p.y / 40);
        for (let r = 1; r <= 40; r++) {
          for (let oy = -r; oy <= r; oy++) {
            for (let ox = -r; ox <= r; ox++) {
              if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
              const tx = ptx + ox;
              const ty = pty + oy;
              if (tx < 0 || ty < 0 || tx >= 96 || ty >= 96 || g.world.blocked[ty * 96 + tx]) continue;
              const cx = (tx + 0.5) * 40;
              const cy = (ty + 0.5) * 40;
              if (!g.world.isLand(cx, cy)) continue;
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                if (g.world.isLand(cx + dx * 100, cy + dy * 100)) continue;
                g.debug.teleport(cx, cy);
                const s = g.debug.screenOf(cx + dx * 100, cy + dy * 100, 0);
                if (clear(s) || g.pickAt(s.x, s.y)) continue;
                return { x: s.x, y: s.y };
              }
            }
          }
        }
        return null;
      },
      /** Pack slot that holds an item. */
      slotPoint(itemId) {
        const i = g.player.inv.findIndex((s) => s && s.itemId === itemId);
        if (i < 0) return null;
        const u = g.ui.slots[i];
        return [u.x + 25, u.y + 25];
      },
    };
  });
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const view = () => page.evaluate(() => window.__game.debug.objective());
const def = (v) => page.evaluate((i) => window.__game.debug.objectives[i], v.index);
const craftReal = async (id) => {
  const pos = await page.evaluate((recipeId) => { window.__game.ui.showCraft = true; return window.__probe.craftPoint(recipeId); }, id);
  if (!pos) return false;
  await page.mouse.click(pos.tab[0], pos.tab[1]);
  await page.mouse.click(pos.row[0], pos.row[1]);
  return page.evaluate((recipeId) => { const g = window.__game; g.ui.showCraft = false; return (g.ever.craft?.get(recipeId) ?? 0) > 0; }, id);
};
/** Top the pack up with what a recipe costs (the probe is about the chain, not about gathering). */
const stock = (id) => page.evaluate((recipeId) => {
  const g = window.__game;
  const r = g.debug.recipes.find((x) => x.id === recipeId);
  for (const [item, n] of Object.entries(r.cost)) g.debug.give(item, Math.max(0, n * 3 - g.countItem(item)));
  return true;
}, id);

/** One step, with the game's own actions. Returns what was done, for the log. */
const doStep = async (v) => {
  const o = await def(v);
  const changed = async () => (await view()).id !== v.id;
  if (o.kind === 'have' && o.node) {
    for (let i = 0; i < 10 && !(await changed()); i++) {
      const n = await page.evaluate((types) => window.__probe.findNode(types), o.node);
      if (!n) return `no ${o.node.join('/')} left to gather`;
      await page.mouse.click(n.x, n.y);
      await ff(o.node[0] === 'tree_a' || o.node[0] === 'boulder' ? 2.4 : 1.2);
    }
    return `clicked ${o.node.join('/')}`;
  }
  if (o.kind === 'have' && o.drop) {
    const it = await page.evaluate((id) => {
      const g = window.__game;
      const i = g.ground.find((x) => x.id === id && !x.gone);
      if (!i) {
        const why = { kills: g.kills, everKill: [...(g.ever.kill ?? new Map())], ground: g.ground.map((x) => `${x.id}x${x.n}`).join(' '), pack: g.player.inv.map((x) => (x ? `${x.itemId}x${x.count}` : '-')).join(' '), mobs: g.debug.mobs().map((m) => m.sprite).join(' ') };
        return { none: JSON.stringify(why) };
      }
      for (let k = g.player.inv.length - 1; k >= 0 && g.player.inv.filter(Boolean).length > 6; k--) if (g.player.inv[k]) g.player.inv[k] = null; // the scripted run hoards: make room as a player would
      g.debug.teleport(i.x, i.y);
      return true;
    }, o.drop);
    if (!it) return `no ${o.drop} on the ground: ${it === null ? 'null' : it.none}`;
    await ff(0.4);
    return `walked over the ${o.drop}`;
  }
  if (o.kind === 'craft') {
    const tech = await page.evaluate((id) => window.__game.debug.recipes.find((x) => x.id === id).tech, o.item);
    if (tech > 0 && !(await page.evaluate((t) => window.__probe.goToStation(t), tech))) return `no station of tech ${tech} to craft ${o.item} at`;
    await page.evaluate(() => window.__probe.makeRoom(5)); // room for what this step makes; nothing else is cleared while it runs
    for (let i = 0; i < 10 && !(await changed()); i++) { await stock(o.item); await craftReal(o.item); }
    return `crafted ${o.item}`;
  }
  if (o.kind === 'build') {
    for (let i = 0; i < 10 && !(await changed()); i++) {
      let spot = await page.evaluate((id) => window.__probe.placeSpot(id), o.item);
      if (!spot && (await page.evaluate((id) => !!window.__game.debug.recipes.find((x) => x.id === id).places, o.item))) {
        // Made for placing, and not in hand (the making was given up, or it is not the step before): make it again.
        await stock(o.item);
        await craftReal(o.item);
        spot = await page.evaluate((id) => window.__probe.placeSpot(id), o.item);
      }
      if (!spot) {
        const why = await page.evaluate((id) => {
          const g = window.__game;
          const p = g.player;
          const ptx = Math.floor(p.x / 40);
          const pty = Math.floor(p.y / 40);
          const reasons = {};
          for (let oy = -5; oy <= 5; oy++) for (let ox = -5; ox <= 5; ox++) { const w = g.whyNot(id, ptx + ox, pty + oy) || 'free'; reasons[w] = (reasons[w] ?? 0) + 1; }
          return { pack: p.inv.map((x) => (x ? `${x.itemId}x${x.count}` : '-')).join(' '), tile: [ptx, pty], reasons, built: g.structures.filter((x) => x.id === id && !x.dead).length, obj: g.obj };
        }, o.item);
        return `nothing to place: ${JSON.stringify(why)}`;
      }
      if (spot.slot) await page.mouse.click(spot.slot[0], spot.slot[1]);
      await page.mouse.click(spot.tile[0], spot.tile[1]);
      await ff(0.2);
    }
    return `placed ${o.item}`;
  }
  if (o.kind === 'eat') {
    const pt = await page.evaluate((id) => window.__probe.slotPoint(id), o.item);
    if (!pt) return `no ${o.item} in the pack to eat`;
    await page.mouse.click(pt[0], pt[1]);
    await ff(0.2);
    return `ate ${o.item}`;
  }
  if (o.kind === 'cook') {
    const pt = await page.evaluate(() => window.__probe.structPoint('fire'));
    if (!pt) {
      const why = await page.evaluate(() => {
        const g = window.__game;
        const fires = g.structures.filter((s) => !s.dead && s.def.fire);
        return { structures: g.structures.map((s) => `${s.id}${s.dead ? '(dead)' : ''}@${Math.round(s.x)},${Math.round(s.y)}`), fires: fires.length, frame: fires[0] ? g.structFrame(fires[0]) : null, size: fires[0] ? g.spriteSize(g.structFrame(fires[0])) : null, player: [Math.round(g.player.x), Math.round(g.player.y)], fuel: fires[0]?.fuel };
      });
      return `no fire to cook on: ${JSON.stringify(why)}`;
    }
    await page.mouse.click(pt.x, pt.y);
    await ff(1.2);
    return 'clicked the fire';
  }
  if (o.kind === 'kill') {
    await page.evaluate(() => { const g = window.__game; const p = g.player; for (let s = 0; s < g.zworld.count; s++) { g.zpos.x[s] += 4000; g.zpos.y[s] += 4000; } g.debug.spawnMob('boar', p.x + 34, p.y + 4); }); // only the boar is in reach
    for (let i = 0; i < 80 && !(await changed()); i++) { await page.keyboard.press('Space'); await ff(0.3); }
    return 'fought a boar with Space';
  }
  if (o.kind === 'plant') {
    const pt = await page.evaluate(() => window.__probe.structPoint('farm'));
    if (!pt) return 'no farm plot to sow';
    await page.mouse.click(pt.x, pt.y);
    await ff(1.2);
    return 'clicked the farm plot';
  }
  if (o.kind === 'shoot') {
    // Take the bow in hand with a real click on its slot, then loose at the dead with Space.
    await page.evaluate(() => { const g = window.__game; g.debug.give('bow', 1); g.debug.give('arrows', 6); });
    const pt = await page.evaluate(() => window.__probe.slotPoint('bow'));
    await page.mouse.click(pt[0], pt[1]);
    for (let i = 0; i < 30 && !(await changed()); i++) {
      await page.evaluate(() => { const g = window.__game; const p = g.player; g.debug.set('hp', 1e6); g.debug.spawnZombie(0, p.x + 160, p.y, 1); });
      await page.keyboard.press('Space');
      await ff(1.2);
    }
    return 'loosed arrows with Space';
  }
  if (o.kind === 'upgrade') {
    // An upgrade kit in the pack, then a real click on the arrow tower the chain placed earlier.
    await page.evaluate(() => { window.__probe.makeRoom(3); window.__game.debug.give('up_tower_arrow', 1); });
    let pt = await page.evaluate(() => window.__probe.structPoint('tower_arrow'));
    if (!pt) {
      // The night before may have taken the tower (or a wall now stands in front of it): build another one.
      await page.evaluate(() => window.__game.debug.give('tower_arrow', 1));
      const spot = await page.evaluate(() => window.__probe.placeSpot('tower_arrow'));
      if (!spot) return 'nowhere to put an arrow tower';
      await page.mouse.click(spot.slot[0], spot.slot[1]);
      await page.mouse.click(spot.tile[0], spot.tile[1]);
      await ff(0.5);
      pt = await page.evaluate(() => window.__probe.structPoint('tower_arrow'));
    }
    if (!pt) return 'no arrow tower to upgrade';
    await page.mouse.click(pt.x, pt.y);
    await ff(4);
    return 'clicked the arrow tower with its upgrade kit';
  }
  if (o.kind === 'tame') {
    // Raw meat in the pack and a wild wolf at hand: a real click on the wolf feeds it.
    await page.evaluate(() => { window.__probe.makeRoom(4); window.__game.debug.give('raw_meat', 1); });
    const pt = await page.evaluate(() => window.__probe.putMob('wolf', 110));
    if (!pt) return 'nowhere to put a wild wolf';
    await page.mouse.click(pt.x, pt.y);
    await ff(4);
    return 'clicked a wild wolf with raw meat in the pack';
  }
  if (o.kind === 'recruit') {
    await page.evaluate(() => { window.__probe.makeRoom(4); window.__game.debug.give('meat_cooked', 1); });
    const pt = await page.evaluate(() => window.__probe.putMob('villager', 90));
    if (!pt) return 'nowhere to put a castaway';
    await page.mouse.click(pt.x, pt.y);
    await ff(4);
    return 'clicked a castaway with cooked food in the pack';
  }
  if (o.kind === 'fish') {
    const pt = await page.evaluate(() => window.__probe.slotPoint('rod'));
    if (!pt) return 'no rod in the pack to fish with';
    await page.mouse.click(pt[0], pt[1]);
    const w = await page.evaluate(() => window.__probe.waterPoint());
    if (!w) return 'no shore to fish from';
    await page.mouse.click(w.x, w.y);
    for (let i = 0; i < 120 && !(await changed()); i++) {
      await page.evaluate(() => window.__game.debug.set('hp', 1e6));
      await ff(0.1);
      if (await page.evaluate(() => window.__game.debug.fishing()?.state === 'bite')) { await page.mouse.click(w.x, w.y); await ff(0.1); }
    }
    return 'clicked the water with the rod, and clicked again at the bite';
  }
  if (o.kind === 'wave') {
    await page.evaluate(() => window.__game.debug.skipTo('night'));
    for (let i = 0; i < 40 && !(await changed()); i++) { await page.evaluate(() => window.__game.debug.set('hp', 1e6)); await ff(4); } // eating capped the health earlier
    const st = await page.evaluate(() => { const g = window.__game; return { day: g.day, dayT: Math.round(g.dayT), phase: g.phase, mode: g.mode, hp: Math.round(g.player.hp), dead: g.player.dead, obj: g.obj, ever: [...(g.ever.wave ?? new Map())] }; });
    return `sat out the night: ${JSON.stringify(st)}`;
  }
  return `nothing knows how to do a "${o.kind}" step`;
};

await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();

// ---- 1. the first step, as a new player sees it
const first = await view();
const firstTarget = await page.evaluate(() => window.__game.debug.objectiveTarget());
const firstToast = await page.evaluate(() => window.__game.lastToast);
const total = first.total;
check(first.index === 0 && first.id === 'twigs' && first.title === 'Collect 3 twigs' && first.need === 3 && firstToast === 'You wake on the sand with empty hands. There has to be a fire before dark.',
  'a new game opens on step 1 with its text and its story line',
  `"${first.title}" ${first.n}/${first.need}, toast "${firstToast}"`);
check(!!firstTarget && Math.hypot(firstTarget.x - (await page.evaluate(() => window.__game.player.x)), firstTarget.y - (await page.evaluate(() => window.__game.player.y))) < 400,
  'the marker points at a twigs node near the spawn',
  firstTarget ? `target ${Math.round(firstTarget.x)},${Math.round(firstTarget.y)}` : 'no target');
await page.waitForTimeout(500);
await page.screenshot({ path: 'out/dbg/objective-01.png' });

// ---- 2. a step done early is skipped: craft the axe before the chain asks for it
await stock('axe');
const early = await craftReal('axe');
check(early && (await view()).id === 'twigs', 'the axe can be crafted while step 1 is still current', `crafted ${early}, still on "${(await view()).id}"`);
for (let i = 0; i < 8 && ['twigs', 'flint', 'grass'].includes((await view()).id); i++) await doStep(await view());
const afterEarly = await view();
check(afterEarly.id === 'log', 'when the chain reaches the axe it is already done, so it is skipped', `now on "${afterEarly.id}" (step ${afterEarly.index + 1})`);

// ---- 3. every step in order, with the game's own actions
const history = [afterEarly.id];
const markerMisses = [];
let savedAt = null;
let savedIndex = -1;
let loadOk = null;
for (let guard = 0; guard < 60; guard++) {
  const v = await view();
  if (v.id === 'hold') break;
  const o = await def(v);
  // A step points at something in the world when there is something: a node or a drop to gather, a creature to
  // hunt, a fire or a plot to use, or a missing ingredient or station for a recipe.
  await ff(0.3); // a step whose requirement is already met completes within a few frames
  const m = await page.evaluate(() => {
    const g = window.__game;
    const o = g.debug.objectives[g.obj.i];
    const r = g.debug.recipes.find((x) => x.id === o.item);
    const cost = r?.cost ?? {};
    const wants = o.kind === 'have' || o.kind === 'kill' || o.kind === 'cook' || o.kind === 'plant' || o.kind === 'tame' || o.kind === 'recruit' || o.kind === 'fish'
      || ((o.kind === 'craft' || o.kind === 'build') && (Object.entries(cost).some(([k, n]) => g.countItem(k) < n) || r.tech > g.techLevel()));
    return { wants, target: g.debug.objectiveTarget() };
  });
  if (m.wants && !m.target) markerMisses.push(v.id);
  if (v.id === 'rock' && savedAt === null) { // save here, reload, and carry on from where the save was
    savedAt = v.id;
    savedIndex = v.index;
    await page.evaluate(() => window.__game.debug.save());
    await open();
    const back = await view();
    loadOk = back.index === savedIndex && back.id === savedAt;
    history.push(`(reloaded at ${back.id})`);
    continue;
  }
  const how = await doStep(v);
  const now = await view();
  if (now.id === v.id) { history.push(`STUCK at ${v.id}: ${how}`); break; }
  history.push(now.id);
}
const end = await view();
check(end.id === 'hold' && end.index === total, `all ${total - 1} steps complete in order with real clicks and key presses`,
  end.id === 'hold' ? history.join(' → ') : `stopped after ${history.length} steps: ${history.slice(-3).join(' → ')}`);
check(markerMisses.length === 0, 'every step that has something to point at has a marker on it', markerMisses.length ? `no marker for: ${markerMisses.join(', ')}` : 'steps checked: gather, craft, hunt, cook, sow');
check(savedAt !== null && loadOk === true, 'a save keeps the position in the chain', savedAt === null ? 'never reached the save point' : `saved at "${savedAt}" (step ${savedIndex + 1}), reloaded on ${loadOk ? 'the same step' : 'a different step'}`);
check(end.title === 'Hold the island' && end.index === total, 'the chain ends on the open-ended goal', `"${end.title}", step ${Math.min(end.index + 1, end.total)}/${end.total}`);
await page.waitForTimeout(500);
await page.screenshot({ path: 'out/dbg/objective-end.png' });

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? '\nall checks passed, no page errors' : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
