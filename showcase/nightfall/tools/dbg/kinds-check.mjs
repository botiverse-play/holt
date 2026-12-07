// Probe for the new kinds of the dead (2026-12-04): the armoured guard (what its plate turns, what gets through), the
// mender (who it heals, how often, where it stands), the wraith (through walls, through cold), who is sent to besiege
// the camp, the first of each kind being announced, the mix of the waves, and the sprites.
// Usage: bun tools/dbg/kinds-check.mjs [--html other-build.html]   (after bun build.mjs)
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
// The dead under test are given a large health so that they survive. It has to stay well under a million: health is a
// 32-bit float, and near a million such a float is only good to 1/16, which would blur a damage reading.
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
    g.ui.showCraft = false;
    const clear = (s) => (s.x < 310 && s.y < 660) || s.y > 600 || s.y < 100 || s.x > 900; // under the HUD
    window.__toasts = [];
    const toast = g.toast.bind(g);
    g.toast = (msg, ms) => { window.__toasts.push(msg); toast(msg, ms); };
    // The survivor's health is clamped to its maximum on the next step (a fed survivor heals), so a blow is counted here.
    window.__bites = [];
    const hurt = g.hurtPlayer.bind(g);
    g.hurtPlayer = (dmg, fx, fy, silent) => { window.__bites.push(dmg); hurt(dmg, fx, fy, silent); };
    window.__probe = {
      kinds: () => (g.debug.kinds ? g.debug.kinds() : null),
      mobs: () => Array.from({ length: g.zworld.count }, (_, s) => ({
        sprite: g.debug.mobs()[s].sprite, x: g.zpos.x[s], y: g.zpos.y[s], hp: g.zstat.hp[s], mode: g.zstat.mode[s], lvl: g.zstat.lvl[s],
        v: Math.hypot(g.zvel.vx[s], g.zvel.vy[s]), scorch: g.zstat.scorch[s], chill: g.zstat.chill[s], cast: g.zstat.cast[s], atk: g.zstat.atk[s],
      })),
      toast: () => g.lastToast,
      toasts: () => window.__toasts.slice(),
      hover: () => g.hover?.text ?? null,
      /** True when a click at (x, y) reaches the world: no panel over it. */
      clickable: (x, y) => !((x < 300 && y < 660) || (x > 900 && y < 210) || (x > 290 && x < 990 && y > 640) || (x > 440 && x < 840 && y < 64) || x < 12 || x > 1268 || y < 28),
      /**
       * Spawn the kind `name` `d` px from the survivor, in the first direction where a click on it reaches it (nothing
       * stands in front of it and no panel is over it). `still` keeps it standing where it is put. Returns its slot.
       */
      spawnFree(name, d, level = 1, still = true, hp = null, open = false) {
        const p = g.player;
        // Nothing solid and no water on the straight line between (x0, y0) and (x1, y1).
        const clearLine = (x0, y0, x1, y1) => {
          const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 20);
          for (let i = 0; i <= n; i++) {
            const x = x0 + ((x1 - x0) * i) / n;
            const y = y0 + ((y1 - y0) * i) / n;
            if (!g.world.isLand(x, y) || g.solidsNear(x, y).length) return false;
          }
          return true;
        };
        const kind = name === 'zombie' ? 0 : g.debug.kinds().findIndex((k) => k.sprite === name);
        if (kind < 0) throw new Error(`this build has no ${name}`);
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * 6.283;
          const e = g.spawnMob(kind, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, level);
          const i = g.zworld.slotOf(e);
          if (hp !== null) g.zstat.hp[i] = hp;
          if (still) g.zstat.stun[i] = 1e9;
          const s = g.debug.screenOf(g.zpos.x[i], g.zpos.y[i], 0);
          const hit = g.pickAt(s.x, s.y - 30);
          if (hit && hit.kind === 'mob' && hit.entity === e && window.__probe.clickable(s.x, s.y - 30) && (!open || clearLine(p.x, p.y, g.zpos.x[i], g.zpos.y[i]))) return i;
          g.killMob(i, true);
        }
        return -1;
      },
      /** Screen point on a creature's body (a little above its feet), or null when it is not to be seen. */
      screenOfMob: (i) => {
        const s = g.debug.screenOf(g.zpos.x[i], g.zpos.y[i], 0);
        const hit = g.pickAt(s.x, s.y - 30);
        return hit && hit.kind === 'mob' && hit.entity === g.zworld.entityAt(i) ? { x: s.x, y: s.y - 30 } : null;
      },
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
      clearMobs() { for (let s = g.zworld.count - 1; s >= 0; s--) g.killMob(s, true); },
    };
  });
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const mobs = () => page.evaluate(() => window.__probe.mobs());
const mob = async (slot) => (await mobs())[slot];
const safe = () => page.evaluate((v) => window.__game.debug.set('hp', v), HP);
const give = (id, n) => page.evaluate(([i, k]) => window.__game.debug.give(i, k), [id, n]);
const clearMobs = async () => { await page.evaluate(() => window.__probe.clearMobs()); await ff(1.2); };
const spawnFree = (name, d, level = 1, still = true, hp = HP, open = false) => page.evaluate(([n, k, l, s, h, o]) => window.__probe.spawnFree(n, k, l, s, h, o), [name, d, level, still, hp, open]);
const clickMob = async (i) => {
  const at = await page.evaluate((k) => window.__probe.screenOfMob(k), i);
  if (!at) return false;
  await page.mouse.click(at.x, at.y);
  return true;
};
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
/** Clear a glade: the ground round the starting point is thick with trees and rocks, and some checks want open ground. */
const clearGlade = () => page.evaluate(() => {
  const g = window.__game;
  const ptx = Math.floor(g.player.x / 40);
  const pty = Math.floor(g.player.y / 40);
  let n = 0;
  for (const node of g.nodes) {
    if (!node.gone && Math.abs(node.tx - ptx) <= 9 && Math.abs(node.ty - pty) <= 9) { g.removeNode(node); n++; }
  }
  return n;
});
/** Take every building off the map, so that nothing left by an earlier check shoots or blocks. */
const wipeStructures = () => page.evaluate(() => { const g = window.__game; for (const s of [...g.structures]) g.destroyStructure(s); });
/** Put a kind `dx`, `dy` from the first structure `id`, standing still, with a huge health. */
const mobAt = (id, name, dx, dy) => page.evaluate(([i, n, x, y, hp]) => {
  const g = window.__game;
  const s = g.structures.filter((q) => !q.dead && q.id === i)[0];
  const kind = n === 'zombie' ? 0 : g.debug.kinds().findIndex((k) => k.sprite === n);
  if (kind < 0) throw new Error(`this build has no ${n}`);
  const e = g.spawnMob(kind, s.x + x, s.y + y, 1);
  const slot = g.zworld.slotOf(e);
  g.zstat.hp[slot] = hp;
  g.zstat.stun[slot] = 1e9;
  return slot;
}, [id, name, dx, dy, HP]);
/**
 * Step the world until the creature in `slot` has changed health; returns the seconds it took and the change.
 * `hold` keeps it standing where it is after the blow (a blow dazes it for a moment, then it walks back toward the
 * survivor, which would blur a reading of how far the blow pushed it).
 */
const untilHurt = async (slot, max = 8, hold = false) => {
  const before = (await mob(slot)).hp;
  let t = 0;
  while (t < max) {
    await ff(0.05);
    t += 0.05;
    const now = (await mob(slot)).hp;
    if (now !== before) {
      if (hold) await page.evaluate((k) => { window.__game.zstat.stun[k] = 1e9; }, slot);
      return { t, lost: before - now };
    }
  }
  return { t, lost: 0 };
};

await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();
await safe();
const kinds = await page.evaluate(() => window.__probe.kinds());
const has = Array.isArray(kinds) && ['zombie_guard', 'zombie_healer', 'zombie_ghost'].every((n) => kinds.some((k) => k.sprite === n));
if (!has) console.log('this build has no guard, mender or wraith: every check below is expected to fail');

// ---- 1. the kinds and their traits
await step('the guard, the mender and the wraith are three new kinds of the dead, each with its own trait', async () => {
  const k = (n) => kinds.find((x) => x.sprite === n);
  const first = kinds.findIndex((x) => !x.undead);
  const idx = (n) => kinds.findIndex((x) => x.sprite === n);
  const ok = k('zombie_guard').undead && k('zombie_guard').armor === 6 && k('zombie_guard').heavy
    && k('zombie_healer').undead && k('zombie_healer').healer?.heal === 14 && k('zombie_healer').healer?.every === 3.2
    && k('zombie_ghost').undead && k('zombie_ghost').ghost
    && Math.max(idx('zombie_guard'), idx('zombie_healer'), idx('zombie_ghost')) < first
    && k('zombie_guard').xp > 0 && k('zombie_healer').xp > 0 && k('zombie_ghost').xp > 0;
  check(ok, 'the guard, the mender and the wraith are three new kinds of the dead, each with its own trait',
    kinds.map((x) => `${x.sprite}${x.undead ? '' : ' (animal)'}${x.armor ? ` plate ${x.armor}` : ''}${x.healer ? ` heals ${x.healer.heal}` : ''}${x.ghost ? ' wraith' : ''} ${x.xp}xp`).join(', '));
});

// ---- 2. the guard's plate: a spear thrust
await step('a spear thrust does six less to a guard than to a zombie, and the hint says why', async () => {
  await give('spear', 1);
  const slot = await page.evaluate(() => { const g = window.__game; const u = g.ui.slots[g.player.inv.findIndex((s) => s && s.itemId === 'spear')]; return [u.x + 25, u.y + 25]; });
  await page.mouse.click(slot[0], slot[1]); // take the spear in hand
  await ff(0.3);
  const spear = await page.evaluate(() => window.__game.handTool()?.dmg ?? 0);
  const mul = await page.evaluate(() => window.__game.damageMul());
  const out = [];
  for (const name of ['zombie', 'zombie_guard']) {
    await clearMobs();
    await safe();
    const i = await spawnFree(name, 46);
    const at = await page.evaluate((k) => window.__probe.screenOfMob(k), i);
    await page.mouse.move(at.x, at.y);
    const hint = await page.evaluate(() => window.__probe.hover());
    const clicked = await clickMob(i);
    const hit = await untilHurt(i);
    out.push({ name, hint, clicked, lost: hit.lost });
  }
  const z = out[0];
  const g = out[1];
  check(spear > 0 && z.clicked && g.clicked && Math.abs(z.lost - spear * mul) < 0.01 && Math.abs(g.lost - Math.max(1, spear * mul - 6)) < 0.01 && /plate: −6 a blow/.test(g.hint) && !/plate/.test(z.hint),
    'a spear thrust does six less to a guard than to a zombie, and the hint says why',
    `spear ${spear} × ${mul}: zombie −${z.lost}, guard −${g.lost}; hints "${z.hint}" / "${g.hint}"`);
});

// ---- 2b. a heavy tool in hand
await step('an axe in hand is kept for the blow, hits the dead for double and goes through a guard\'s plate; a boar takes the plain blow', async () => {
  await give('axe', 1);
  const slot = await page.evaluate(() => { const g = window.__game; const u = g.ui.slots[g.player.inv.findIndex((s) => s && s.itemId === 'axe')]; return [u.x + 25, u.y + 25]; });
  await page.mouse.click(slot[0], slot[1]); // take the axe in hand (the spear from the step before is still in the pack)
  await ff(0.3);
  const tool = await page.evaluate(() => { const t = window.__game.handTool(); return { kind: t?.kind ?? null, dmg: t?.dmg ?? 0 }; });
  const mul = await page.evaluate(() => window.__game.damageMul());
  const out = [];
  for (const name of ['zombie', 'zombie_guard', 'boar']) {
    await clearMobs();
    await safe();
    const i = await spawnFree(name, 46);
    const clicked = await clickMob(i);
    const hit = await untilHurt(i);
    const inHand = await page.evaluate(() => window.__game.handTool()?.kind ?? null);
    out.push({ name, clicked, lost: hit.lost, inHand });
  }
  const [z, g, b] = out;
  check(tool.kind === 'axe' && out.every((o) => o.clicked && o.inHand === 'axe')
    && Math.abs(z.lost - 2 * tool.dmg * mul) < 0.01 && Math.abs(g.lost - 2 * tool.dmg * mul) < 0.01 && Math.abs(b.lost - tool.dmg * mul) < 0.01,
    'an axe in hand is kept for the blow, hits the dead for double and goes through a guard\'s plate; a boar takes the plain blow',
    `axe ${tool.dmg} × ${mul}, spear in the pack: zombie −${z.lost}, guard −${g.lost} (plate 6 does not turn it), boar −${b.lost}; in hand after each blow: ${out.map((o) => o.inHand).join(', ')}`);
});

// ---- 3. the guard's plate: towers
await step('an arrow tower does six to a guard where it does twelve to a zombie, and moves the guard half as far', async () => {
  await clearMobs();
  await safe();
  await give('arrows', 80);
  const built = await place('tower_arrow');
  const loaded = built && (await useStruct('tower_arrow'));
  const out = [];
  for (const name of ['zombie', 'zombie_guard']) {
    await clearMobs();
    const i = await mobAt('tower_arrow', name, 120, 0);
    const p0 = await mob(i);
    const hit = await untilHurt(i, 4, true);
    await ff(0.3);
    const p1 = await mob(i);
    out.push({ name, lost: hit.lost, moved: Math.hypot(p1.x - p0.x, p1.y - p0.y), scorch: p1.scorch });
  }
  const z = out[0];
  const g = out[1];
  check(built && loaded && Math.abs(z.lost - 12) < 0.01 && Math.abs(g.lost - 6) < 0.01 && z.moved > 3 && g.moved < z.moved * 0.55 && z.scorch === 0 && g.scorch === 0,
    'an arrow tower does six to a guard where it does twelve to a zombie, and moves the guard half as far',
    `arrow tower (placed with clicks, loaded): zombie −${z.lost} and pushed ${z.moved.toFixed(1)} px, guard −${g.lost} and pushed ${g.moved.toFixed(1)} px`);
});
await step('a fire tower burns through the plate: two at the hit, then six a second for three seconds', async () => {
  await clearMobs();
  await wipeStructures();
  await safe();
  await give('arrows', 80);
  const built = await place('tower_fire');
  const loaded = built && (await useStruct('tower_fire'));
  const i = await mobAt('tower_fire', 'zombie_guard', 120, 0);
  const hit = await untilHurt(i, 4);
  const s0 = (await mob(i)).scorch;
  // Out of the tower's reach, so that what follows is the fire alone. The loss is compared with the time alight, which
  // the guard itself reports: 3 s of fire minus what is left of it.
  await page.evaluate((k) => { const g = window.__game; g.zpos.x[k] += 900; g.zpos.y[k] += 900; }, i);
  const readings = [];
  for (const t of [1, 2.5, 3.2]) {
    await ff(t - (readings.length ? readings[readings.length - 1].t : 0));
    const m = await mob(i);
    readings.push({ t, lost: HP - hit.lost - m.hp, left: m.scorch, alight: Math.min(3, 3 - m.scorch) });
  }
  const [a, b, c] = readings;
  check(built && loaded && Math.abs(hit.lost - 2) < 0.3 && s0 > 2.9 && s0 <= 3
    && Math.abs(a.lost - 6 * a.alight) < 0.02 * 6 * a.alight + 0.01 && Math.abs(b.lost - 6 * b.alight) < 0.02 * 6 * b.alight + 0.01
    && a.left > 0 && b.left > 0 && c.left <= 0 && Math.abs(c.lost - 18) < 0.4,
    'a fire tower burns through the plate: two at the hit, then six a second for three seconds',
    `fire tower: −${hit.lost.toFixed(2)} at the hit, alight for ${s0.toFixed(2)} s; out of reach: ${readings.map((r) => `−${r.lost.toFixed(2)} after ${r.t} s (${r.left > 0 ? `${r.left.toFixed(2)} s of fire left` : 'out'})`).join(', ')}`);
});

// ---- 4. the mender heals
await step('a mender heals the most wounded of the dead near it every 3.2 s, and never past its health', async () => {
  await clearMobs();
  await wipeStructures();
  await safe();
  const h = await spawnFree('zombie_healer', 300, 1, false);
  await page.evaluate(([hi]) => {
    const g = window.__game;
    const e = g.spawnMob(0, g.zpos.x[hi] + 90, g.zpos.y[hi], 1);
    const s = g.zworld.slotOf(e);
    g.zstat.hp[s] = 10;
    g.zstat.stun[s] = 1e9;
  }, [h]);
  // The zomby's slot: it is the one that is not the mender.
  const zi = (await mobs()).findIndex((m) => m.sprite === 'zombie');
  const first = await untilHurt(zi, 10); // health goes up: `lost` is negative
  const gap = await page.evaluate(() => { const g = window.__game; const s = g.debug.mobs().findIndex((m) => m.sprite === 'zombie'); return Math.hypot(g.zpos.x[s] - g.zpos.x[0], g.zpos.y[s] - g.zpos.y[0]); });
  const hp1 = (await mob(zi)).hp;
  let t = 0;
  let second = 0;
  while (t < 8 && second === 0) { await ff(0.05); t += 0.05; second = (await mob(zi)).hp - hp1; }
  await ff(5);
  const end = await mobs();
  check(first.lost === -14 && hp1 === 24 && Math.abs(second - 10) < 0.01 && Math.abs(t - 3.2) < 0.16 && end[zi].hp === 34 && gap <= 170,
    'a mender heals the most wounded of the dead near it every 3.2 s, and never past its health',
    `zombie at 10/34: +${-first.lost} after ${first.t.toFixed(2)} s (mender ${gap.toFixed(0)} px away) → 24, +${second.toFixed(0)} after ${t.toFixed(2)} s more → 34; five more seconds at full health: ${end[zi].hp}`);
});
await step('a mender does not heal itself, and with nobody wounded it stops short of the survivor', async () => {
  await clearMobs();
  await wipeStructures();
  await safe();
  await clearGlade();
  const h = await spawnFree('zombie_healer', 320, 1, false, 5, true);
  if (h < 0) throw new Error('no open spot for the mender');
  const where = () => page.evaluate(([hi]) => { const g = window.__game; return { d: Math.hypot(g.zpos.x[hi] - g.player.x, g.zpos.y[hi] - g.player.y), x: g.zpos.x[hi], y: g.zpos.y[hi] }; }, [h]);
  const trace = [];
  for (let i = 0; i < 18; i++) { await ff(0.5); trace.push(await where()); }
  const self = (await mob(h)).hp;
  const d1 = trace[trace.length - 1].d;
  const still = trace.slice(8).every((q) => Math.abs(q.d - d1) < 3);
  check(self === 5 && d1 >= 165 && d1 <= 185 && still,
    'a mender does not heal itself, and with nobody wounded it stops short of the survivor',
    `mender at 5/40 for 9 s: ${self}; its distance from the survivor every half second: ${trace.map((q) => q.d.toFixed(0)).join(' ')}`);
});
await step('with the mender dead the wounds stay', async () => {
  await clearMobs();
  await safe();
  const h = await spawnFree('zombie_healer', 300, 1, false);
  const zi = await page.evaluate(([hi]) => {
    const g = window.__game;
    const e = g.spawnMob(0, g.zpos.x[hi] + 90, g.zpos.y[hi], 1);
    const s = g.zworld.slotOf(e);
    g.zstat.hp[s] = 10;
    g.zstat.stun[s] = 1e9;
    return s;
  }, [h]);
  await untilHurt(zi, 10);
  const healed = (await mob(zi)).hp;
  await page.evaluate(([hi]) => window.__game.killMob(hi, true), [h]);
  await ff(5);
  const after = (await mobs()).filter((m) => m.sprite === 'zombie');
  check(healed === 24 && after.length === 1 && after[0].hp === 24,
    'with the mender dead the wounds stay', `zombie healed to ${healed}; mender killed; five seconds later: ${after[0]?.hp}`);
});

// ---- 5. the wraith
await step('a wraith drifts through a wall to the survivor; a zombie is held by it', async () => {
  await clearMobs();
  await safe();
  // In the glade: a line of seven palisades two tiles from the survivor, with open ground on both sides of it.
  const line = await page.evaluate(() => {
    const g = window.__game;
    const ptx = Math.floor(g.player.x / 40);
    const pty = Math.floor(g.player.y / 40);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cx = ptx + ax * 2;
      const cy = pty + ay * 2;
      let good = true;
      for (let o = -3; o <= 3 && good; o++) {
        for (let f = -2; f <= 6 && good; f++) {
          const tx = cx + (ax ? ax * f : o);
          const ty = cy + (ay ? ay * f : o);
          if (g.whyNot('wall', tx, ty) && f >= 0) good = false;
          if (!g.world.isLand((tx + 0.5) * 40, (ty + 0.5) * 40)) good = false;
        }
      }
      if (!good) continue;
      for (let o = -3; o <= 3; o++) g.debug.build('wall', (cx + (ax ? 0 : o) + 0.5) * 40, (cy + (ay ? 0 : o) + 0.5) * 40); // world px
      return { ax, ay, x: (cx + 0.5) * 40, y: (cy + 0.5) * 40, n: g.structures.filter((s) => s.id === 'wall' && !s.dead).length };
    }
    return null;
  });
  if (!line) throw new Error('no room for a line of walls in the glade');
  const at = (name, o) => page.evaluate(([n, l, off, hp]) => {
    const g = window.__game;
    const kind = n === 'zombie' ? 0 : g.debug.kinds().findIndex((k) => k.sprite === n);
    if (kind < 0) throw new Error(`this build has no ${n}`);
    const e = g.spawnMob(kind, l.x + l.ax * 200 + (l.ax ? 0 : off), l.y + l.ay * 200 + (l.ay ? 0 : off), 1);
    const s = g.zworld.slotOf(e);
    g.zstat.hp[s] = hp;
    return s;
  }, [name, line, o, HP]);
  const zi = await at('zombie', -40);
  const wi = await at('zombie_ghost', 40);
  const side = (m) => (m.x - line.x) * line.ax + (m.y - line.y) * line.ay; // > 0: still on the far side of the wall
  const lat = (m) => Math.abs((m.x - line.x) * line.ay + (m.y - line.y) * line.ax);
  await page.evaluate(() => window.__bites.splice(0));
  // A crossing counts only where it happens: inside the length of the wall it is through it, past its end it is round it.
  let wraithThrough = false;
  let zombieThrough = false;
  let zombieRound = false;
  let pw = null;
  let pz = null;
  for (let i = 0; i < 40 && !wraithThrough; i++) {
    await ff(0.25);
    const [z, w] = [await mob(zi), await mob(wi)];
    const sz = side(z);
    const sw = side(w);
    if (pw !== null && pw >= 8 && sw < 8) wraithThrough = lat(w) < 130;
    if (pz !== null && pz >= 8 && sz < 8) { if (lat(z) < 130) zombieThrough = true; else zombieRound = true; }
    pw = sw;
    pz = sz;
  }
  await ff(3);
  const bites = await page.evaluate(() => window.__bites.splice(0));
  const wraithBites = bites.filter((d) => d === 8).length;
  const zombieBites = bites.filter((d) => d === 6).length;
  const zs = side(await mob(zi));
  check(line.n === 7 && wraithThrough && !zombieThrough && wraithBites >= 1 && zombieBites === 0,
    'a wraith drifts through a wall to the survivor; a zombie is held by it',
    `${line.n} palisades in a line; the wraith ${wraithThrough ? 'crossed it' : 'did not cross'} and bit ${wraithBites}× (8 each); the zombie ${zombieThrough ? 'got through' : zombieRound ? 'went round the end' : 'was held'} while the wraith crossed, bit ${zombieBites}×, and ${zs < 8 ? 'walked round the end afterwards' : `was still ${zs.toFixed(0)} px behind it`}`);
  // Leave no walls behind for the checks that follow.
  await page.evaluate(() => { const g = window.__game; for (const s of g.structures.filter((x) => x.id === 'wall')) g.destroyStructure(s); });
});
await step('the cold of an ice tower slows a zombie and does not slow a wraith', async () => {
  await clearMobs();
  await safe();
  const zi = await spawnFree('zombie', 300, 1, false);
  const wi = await spawnFree('zombie_ghost', 300, 1, false);
  await page.evaluate(([a, b]) => { const g = window.__game; for (const s of [a, b]) { g.zstat.speed[s] = 60; g.zstat.chill[s] = 10; } }, [zi, wi]);
  await ff(0.6); // up to speed
  const p0 = await mobs();
  await ff(1);
  const p1 = await mobs();
  const dz = Math.hypot(p1[zi].x - p0[zi].x, p1[zi].y - p0[zi].y);
  const dw = Math.hypot(p1[wi].x - p0[wi].x, p1[wi].y - p0[wi].y);
  check(Math.abs(dw - 60) < 6 && Math.abs(dz - 30) < 5 && p1[zi].chill > 8,
    'the cold of an ice tower slows a zombie and does not slow a wraith',
    `chilled for a second at speed 60: zombie moved ${dz.toFixed(1)} px, wraith ${dw.toFixed(1)} px`);
});

// ---- 6. who besieges the camp, and the first of each kind
await step('wraiths and menders are never sent to besiege the camp, and the first of each kind is announced', async () => {
  await clearMobs();
  await wipeStructures();
  await safe();
  const camp = await place('chest');
  await page.evaluate(() => { const g = window.__game; const c = g.structures.find((s) => s.id === 'chest' && !s.dead); if (c) c.hp = 1e9; g.wave = 5; g.debug.callNight(); });
  const seq = ['zombie', 'zombie_ghost', 'zombie_healer', 'zombie_guard', 'zombie', 'zombie', 'zombie_ghost', 'zombie_healer', 'zombie_guard', 'zombie_brute', 'zombie'];
  await page.evaluate((order) => { const g = window.__game; g.rollKind = () => { const k = g.debug.kinds().findIndex((x) => x.sprite === order[g.nightSpawned]); return k < 0 ? 0 : k; }; }, seq);
  let t = 0;
  while (t < 60 && (await page.evaluate(() => window.__game.nightSpawned)) < seq.length) { await safe(); await ff(0.5); t += 0.5; }
  const spawned = await page.evaluate(() => window.__game.nightSpawned);
  const list = await mobs();
  const toasts = await page.evaluate(() => window.__probe.toasts());
  const siegers = list.filter((m) => m.mode === 3).map((m) => m.sprite);
  const ghost = toasts.filter((x) => /Wraiths drift straight through walls/.test(x)).length;
  const mender = toasts.filter((x) => /A mender heals the dead around it/.test(x)).length;
  const guard = toasts.filter((x) => /Armoured guards: light blows glance off/.test(x)).length;
  const at = (text) => toasts.findIndex((x) => x === text);
  check(camp && spawned === seq.length && list.length === seq.length && siegers.length === 3 && siegers.every((s) => s === 'zombie')
    && ghost === 1 && mender === 1 && guard === 1 && at('Wraiths drift straight through walls and trees') < at('A mender heals the dead around it: kill it first')
    && at('A mender heals the dead around it: kill it first') < at('Armoured guards: light blows glance off, fire and heavy hits get through'),
    'wraiths and menders are never sent to besiege the camp, and the first of each kind is announced',
    `wave 6 with a camp: ${spawned} of the dead out, ${siegers.length} besieging (${siegers.join(', ')}); announcements: ${[...new Set(toasts.filter((x) => /Wraith|mender|guards/.test(x)))].map((x) => `"${x}"`).join(' → ')}`);
  await page.evaluate(() => { const g = window.__game; delete g.rollKind; g.debug.skipTo('day'); });
  await clearMobs();
});

// ---- 7. the mix of the waves
await step('the waves bring in the new kinds one at a time, from the third, fifth and sixth night', async () => {
  const rows = await page.evaluate(() => {
    const g = window.__game;
    const names = g.debug.kinds().map((k) => k.sprite);
    const out = [];
    const keep = g.wave;
    for (const w of [1, 2, 3, 4, 5, 6, 10]) {
      g.wave = w;
      const n = 20000;
      const count = {};
      for (let i = 0; i < n; i++) { const k = names[g.rollKind()]; count[k] = (count[k] ?? 0) + 1; }
      out.push({ w, share: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, v / n])) });
    }
    g.wave = keep;
    return out;
  });
  const want = {
    1: { zombie: 1 },
    2: { zombie: 0.75, zombie_runner: 0.25 },
    3: { zombie: 0.5, zombie_runner: 0.25, zombie_archer: 0.15, zombie_ghost: 0.1 },
    4: { zombie: 0.38, zombie_runner: 0.25, zombie_archer: 0.15, zombie_ghost: 0.1, zombie_brute: 0.12 },
    5: { zombie: 0.28, zombie_runner: 0.25, zombie_archer: 0.15, zombie_ghost: 0.1, zombie_brute: 0.12, zombie_guard: 0.1 },
    6: { zombie: 0.2, zombie_runner: 0.25, zombie_archer: 0.15, zombie_ghost: 0.1, zombie_brute: 0.12, zombie_guard: 0.1, zombie_healer: 0.08 },
    10: { zombie: 0.2, zombie_runner: 0.25, zombie_archer: 0.15, zombie_ghost: 0.1, zombie_brute: 0.12, zombie_guard: 0.1, zombie_healer: 0.08 },
  };
  let ok = rows.length === 7;
  for (const { w, share } of rows) {
    const exp = want[w];
    for (const [k, v] of Object.entries(exp)) if (Math.abs((share[k] ?? 0) - v) > 0.015) ok = false;
    for (const k of Object.keys(share)) if (!(k in exp)) ok = false;
  }
  const fmt = (r) => Object.entries(r.share).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k.replace('zombie_', '')} ${Math.round(v * 100)}%`).join(', ');
  check(ok, 'the waves bring in the new kinds one at a time, from the third, fifth and sixth night', rows.map((r) => `wave ${r.w}: ${fmt(r)}`).join(' · '));
});

// ---- 8. the sprites
await step('each new kind has its own clips, and the wraith is drawn see-through', async () => {
  await clearMobs();
  await wipeStructures();
  await safe();
  const gi = await spawnFree('zombie_guard', 150);
  const hi = await spawnFree('zombie_healer', 150);
  const wi = await spawnFree('zombie_ghost', 150);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'out/dbg/kinds-1-day.png' });
  const info = await page.evaluate(([gi, hi, wi]) => {
    const g = window.__game;
    const frames = g.atlas.frames;
    const count = (who, clip) => Object.keys(frames).filter((f) => f.startsWith(`chars/${who}/${clip}/`)).length;
    const alpha = (i) => g.zsprites[i]?.alpha ?? null;
    return { guard: ['walk', 'attack', 'die'].map((c) => count('zombie_guard', c)), healer: ['walk', 'attack', 'die'].map((c) => count('zombie_healer', c)), ghost: ['walk', 'attack', 'die'].map((c) => count('zombie_ghost', c)), alpha: [alpha(gi), alpha(hi), alpha(wi)] };
  }, [gi, hi, wi]);
  // The store reuses slots: whatever stands where the wraith stood must be drawn solid again.
  const swapped = await page.evaluate(([w]) => {
    const g = window.__game;
    const last = g.zworld.count - 1;
    const e = g.zworld.entityAt(w);
    g.zworld.despawn(e);
    g.spawnMob(0, g.zpos.x[w], g.zpos.y[w], 1);
    return last;
  }, [wi]);
  await page.waitForTimeout(400);
  const solid = await page.evaluate((i) => window.__game.zsprites[i]?.alpha ?? null, swapped);
  check(['guard', 'healer', 'ghost'].every((k) => info[k][0] === 48 && info[k][1] === 32 && info[k][2] === 32) && Math.abs(info.alpha[0] - 1) < 0.01 && Math.abs(info.alpha[1] - 1) < 0.01 && Math.abs(info.alpha[2] - 0.72) < 0.01 && Math.abs(solid - 1) < 0.01,
    'each new kind has its own clips, and the wraith is drawn see-through',
    `frames per clip (8 directions): guard ${info.guard.join('/')}, mender ${info.healer.join('/')}, wraith ${info.ghost.join('/')}; alpha: guard ${info.alpha[0]}, mender ${info.alpha[1]}, wraith ${info.alpha[2]}; a zombie in the wraith's old slot: ${solid}`);
});

// ---- 9. at night, and the help page
await step('the three kinds are lit at night, and the help page explains them', async () => {
  await spawnFree('zombie_ghost', 150);
  await page.evaluate(() => { const g = window.__game; g.debug.skipTo('night'); g.nightSpawned = 3 + 2 * g.wave; g.rifts = []; });
  await ff(0.2);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'out/dbg/kinds-2-night.png' });
  const lights = await page.evaluate(() => { const g = window.__game; return [...g.lights.keys()].filter((k) => /^[gh]\d+$/.test(k)).length; });
  await page.evaluate(() => { const g = window.__game; g.debug.skipTo('day'); g.debug.modal('help'); });
  await page.waitForTimeout(300);
  const lines = await page.evaluate(() => { const g = window.__game; return g.modal.root.list[1].list.filter((c) => c.text !== undefined).map((c) => c.text); });
  const box = await page.evaluate(() => {
    const g = window.__game;
    const box = g.modal.root.list[1];
    const bg = box.list[0];
    const rows = box.list.filter((c) => c.text !== undefined).map((c) => ({ l: box.x + c.x - c.width * c.originX, r: box.x + c.x - c.width * c.originX + c.width, t: box.y + c.y - c.height * c.originY, b: box.y + c.y - c.height * c.originY + c.height }));
    const span = (k, f) => Math[f](...rows.map((r) => r[k]));
    return { w: bg.width ?? bg.w ?? 0, x: box.x, y: box.y, left: span('l', 'min'), right: span('r', 'max'), top: span('t', 'min'), bottom: span('b', 'max') };
  });
  // every line inside the dialog, the dialog inside the screen
  const fits = box.left >= box.x + 16 && box.right <= box.x + box.w - 16 && box.y >= 0 && box.top >= 0 && box.bottom <= 720;
  await page.screenshot({ path: 'out/dbg/kinds-3-help.png' });
  check(lights === 2 && /Guards shrug off light blows.*Wraiths walk through walls/.test(lines.join(' ')) && fits,
    'the three kinds are lit at night, and the help page explains them',
    `${lights} glows on the mender and the wraith (see out/dbg/kinds-2-night.png); the help page has ${lines.length} lines in a ${box.w}-wide dialog at y=${Math.round(box.y)} (text from x=${Math.round(box.left)} to ${Math.round(box.right)}, y=${Math.round(box.top)} to ${Math.round(box.bottom)}), the last: "${lines[lines.length - 1]}"`);
});

// ---- a node's hint names the tool only while it is not in hand
await step("a tree's and a boulder's hints name the tool only while it is not in hand", async () => {
  await open();
  const out = [];
  let ok = true;
  for (const [tool, verb] of [['axe', 'chop'], ['pick', 'mine']]) {
    const at = await page.evaluate((tool) => {
      const g = window.__game;
      const pt = {};
      for (const n of g.nodes) {
        if (n.gone || n.empty || n.def.decor || n.def.tool !== tool) continue;
        g.cam25.worldToScreen(n.x, n.y, 0, pt);
        const x = pt.x;
        const y = pt.y - 20;
        if (!window.__probe.clickable(x, y) || g.pickAt(x, y)?.node !== n) continue;
        return { x, y, name: n.def.name };
      }
      return null;
    }, tool);
    if (!at) { ok = false; out.push(`no ${tool} node within reach`); continue; }
    await page.mouse.move(at.x, at.y);
    await page.waitForTimeout(150);
    const before = await page.evaluate(() => window.__probe.hover());
    await page.evaluate((item) => { const g = window.__game; g.debug.give(item, 1); g.useSlot(g.player.inv.findIndex((s) => s && s.itemId === item)); }, tool);
    await page.mouse.move(at.x + 40, at.y + 40);
    await page.waitForTimeout(80);
    await page.mouse.move(at.x, at.y);
    await page.waitForTimeout(150);
    const after = await page.evaluate(() => window.__probe.hover());
    const need = tool === 'axe' ? '(needs an axe)' : '(needs a pick)';
    ok = ok && before === `${at.name} · click to ${verb} ${need}` && after === `${at.name} · click to ${verb}`;
    out.push(`${at.name}: "${before}" → "${after}"`);
  }
  check(ok, "a tree's and a boulder's hints name the tool only while it is not in hand", out.join('; '));
});

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? '\nall checks passed, no page errors' : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
