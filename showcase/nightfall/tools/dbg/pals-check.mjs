// Probe for companions (2026-12-05): taming a wild wolf with raw meat (and that raw meat in the pack keeps wolves off),
// following and catching up, a wolf that follows only while it is fed (hungry: it waits, meat on the ground: it
// eats), no standing inside one another (a companion steps out of the survivor's way), fighting what hunts you, the
// dead turning on a companion that is nearer, orders (click one, F for all), a wolf lost and a villager knocked out
// and back at dawn, recruiting a castaway for cooked food, the caps, the save, the two new steps of the chain, and
// the sprites.
// Usage: bun tools/dbg/pals-check.mjs [--html other-build.html]   (after bun build.mjs)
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
// A test creature with a large health survives long enough to be measured. It has to stay well under a million:
// health is a 32-bit float, and near a million such a float is only good to 1/16, which would blur a damage reading.
const HP = 60000;
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
/** The survivor is topped up before every step: a bite from a test creature must not end the run. */
const mend = () => page.evaluate(() => { const g = window.__game; if (g.mode === 'play') g.debug.set('hp', 100); });
const step = async (name, fn) => {
  try {
    await mend();
    await fn();
  } catch (err) {
    check(false, name, `threw: ${String(err.message).split('\n')[0]}`);
  }
};

const open = async () => {
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  // Real time passes between the scripted steps; stop it from advancing the world at once (the engine's
  // simulate-only tick does the advancing), and add the helpers the script drives the game with.
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    g.ui.showCraft = false;
    window.__toasts = [];
    const toast = g.toast.bind(g);
    g.toast = (msg, ms) => { window.__toasts.push(msg); toast(msg, ms); };
    // The survivor's health is clamped to its maximum on the next step (a fed survivor heals), so a blow is counted here.
    window.__bites = [];
    const hurt = g.hurtPlayer.bind(g);
    g.hurtPlayer = (dmg, fx, fy, silent) => { window.__bites.push(dmg); hurt(dmg, fx, fy, silent); };
    // Every blow that lands on a creature, whoever dealt it.
    window.__hits = [];
    const damage = g.damageMob.bind(g);
    g.damageMob = (s, dmg, fx, fy, knock, by) => { window.__hits.push({ sprite: g.debug.mobs()[s]?.sprite, dmg }); damage(s, dmg, fx, fy, knock, by); };
    window.__probe = {
      pals: () => (g.debug.pals ? g.debug.pals() : null),
      castaways: () => (g.debug.castaways ? g.debug.castaways() : null),
      tally: () => (g.palTally ? g.palTally() : null),
      mobs: () => Array.from({ length: g.zworld.count }, (_, s) => ({
        entity: g.zworld.entityAt(s), sprite: g.debug.mobs()[s].sprite, x: g.zpos.x[s], y: g.zpos.y[s], hp: g.zstat.hp[s], mode: g.zstat.mode[s], stance: g.zstat.stance[s],
        lvl: g.zstat.lvl[s], atk: g.zstat.atk[s], v: Math.hypot(g.zvel.vx[s], g.zvel.vy[s]),
      })),
      counts: () => ({ raw: g.countItem('raw_meat'), cooked: g.countItem('meat_cooked'), kills: g.kills, day: g.day, spawn: [g.world.spawn.x, g.world.spawn.y] }),
      toast: () => g.lastToast,
      toasts: () => window.__toasts.slice(),
      hover: () => g.hover?.text ?? null,
      frame: (slot) => (g.zsprites[slot] ? { name: g.zsprites[slot].frame.name, visible: !!g.zsprites[slot].visible } : null),
      bites: () => window.__bites.slice(),
      hits: () => window.__hits.slice(),
      /** True when a click at (x, y) reaches the world: no panel over it. */
      clickable: (x, y) => !((x < 300 && y < 660) || (x > 900 && y < 210) || (x > 1030 && y > 264 && y < 316) || (x > 290 && x < 990 && y > 640) || (x > 440 && x < 840 && y < 64) || x < 12 || x > 1268 || y < 28),
      /**
       * Spawn the kind `name` `d` px from the survivor, in the first direction where the ground between them is land
       * and a click on it reaches it (nothing stands in front of it and no panel is over it). `still` keeps it
       * standing where it is put. Returns its slot, or -1 when there is no such direction.
       */
      spawnFree(name, d, level = 1, still = true, hp = null) {
        const p = g.player;
        const kind = g.debug.kinds().findIndex((k) => k.sprite === name);
        if (kind < 0) throw new Error(`this build has no ${name}`);
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * 6.283;
          // On land, and not across water from him: he has to be able to walk up to it.
          if (![0, 0.25, 0.5, 0.75, 1].every((f) => g.world.isLand(p.x + Math.cos(a) * d * f, p.y + Math.sin(a) * d * f))) continue;
          const e = g.spawnMob(kind, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, level);
          const i = g.zworld.slotOf(e);
          if (hp !== null) g.zstat.hp[i] = hp;
          if (still) g.zstat.stun[i] = 1e9;
          const s = g.debug.screenOf(g.zpos.x[i], g.zpos.y[i], 0);
          const hit = g.pickAt(s.x, s.y - 30);
          if (hit && hit.kind === 'mob' && hit.entity === e && window.__probe.clickable(s.x, s.y - 30)) return i;
          g.killMob(i, true);
        }
        return -1;
      },
      /** Spawn the kind `name` at a point, with no click needed. */
      spawnAt(name, x, y, hp = null, still = false) {
        const kind = g.debug.kinds().findIndex((k) => k.sprite === name);
        if (kind < 0) throw new Error(`this build has no ${name}`);
        const e = g.spawnMob(kind, x, y, 1);
        const i = g.zworld.slotOf(e);
        if (hp !== null) g.zstat.hp[i] = hp;
        if (still) g.zstat.stun[i] = 1e9;
        return i;
      },
      /** Screen point on a creature's body (a little above its feet), or null when it is not to be seen. */
      screenOfMob: (i) => {
        const s = g.debug.screenOf(g.zpos.x[i], g.zpos.y[i], 0);
        const hit = g.pickAt(s.x, s.y - 30);
        return hit && hit.kind === 'mob' && hit.entity === g.zworld.entityAt(i) ? { x: s.x, y: s.y - 30 } : null;
      },
      /** Every hunter and animal off the map; companions and castaways stay. */
      clearMobs() { for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true); },
      /** Companions and castaways near the survivor off the map (the map's own castaways are far away and stay). */
      clearPals() { const home = g.castaways().map((c) => c.slot); for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] >= 4 && (g.zstat.mode[s] !== 6 || !home.includes(s))) g.killMob(s, true); },
      /** The raw meat lying on the ground, not yet eaten. */
      meatOnGround: () => g.ground.filter((o) => o.id === 'raw_meat' && !o.gone).map((o) => ({ x: o.x, y: o.y, n: o.n })),
      /**
       * Put the survivor `d` px from the companion in `slot` (which must be standing still: staying or hungry), on
       * land, in the first direction where the companion stays in view and clear of the panels, so that it can
       * still be clicked. Back where he was when there is none.
       */
      awayFrom(slot, d) {
        const p = g.player;
        const w = { x: g.zpos.x[slot], y: g.zpos.y[slot] };
        const back = { x: p.x, y: p.y };
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * 6.283;
          const x = w.x + Math.cos(a) * d;
          const y = w.y + Math.sin(a) * d;
          if (!g.world.isLand(x, y)) continue;
          g.debug.teleport(x, y);
          window.__ff = true;
          try { g.debug.ff(0.2); } finally { window.__ff = false; }
          const s = window.__probe.screenOfMob(slot);
          if (s && window.__probe.clickable(s.x, s.y)) return true;
        }
        g.debug.teleport(back.x, back.y);
        return false;
      },
    };
  });
  await page.waitForTimeout(400);
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const mobs = () => page.evaluate(() => window.__probe.mobs());
const mob = async (slot) => (await mobs())[slot];
const pals = () => page.evaluate(() => window.__probe.pals());
const castaways = () => page.evaluate(() => window.__probe.castaways());
const give = (id, n) => page.evaluate(([i, k]) => window.__game.debug.give(i, k), [id, n]);
const clearMobs = async () => { await page.evaluate(() => window.__probe.clearMobs()); await ff(1.2); };
const spawnFree = (name, d, level = 1, still = true, hp = HP) => page.evaluate(([n, k, l, s, h]) => window.__probe.spawnFree(n, k, l, s, h), [name, d, level, still, hp]);
const spawnAt = (name, x, y, hp = HP, still = false) => page.evaluate(([n, a, b, h, s]) => window.__probe.spawnAt(n, a, b, h, s), [name, x, y, hp, still]);
const clickMob = async (i) => {
  const at = await page.evaluate((k) => window.__probe.screenOfMob(k), i);
  if (!at) return false;
  await page.mouse.click(at.x, at.y);
  return true;
};
const hoverMob = async (i) => {
  const at = await page.evaluate((k) => window.__probe.screenOfMob(k), i);
  if (!at) return null;
  await page.mouse.move(at.x, at.y);
  await page.waitForTimeout(120);
  return page.evaluate(() => window.__probe.hover());
};
const toast = () => page.evaluate(() => window.__probe.toast());
const toasts = () => page.evaluate(() => window.__probe.toasts());
/** Has a toast matching `re` been shown since the `n0`-th one? */
const said = async (re, n0 = 0) => (await toasts()).slice(n0).some((m) => re.test(m));
const resetBites = () => page.evaluate(() => { window.__bites.length = 0; window.__hits.length = 0; });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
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
const player = () => page.evaluate(() => { const p = window.__game.player; return { x: p.x, y: p.y }; });
const teleport = (x, y) => page.evaluate(([a, b]) => window.__game.debug.teleport(a, b), [x, y]);
/** The companion of a kind, or null. */
const pal = async (sprite) => (await pals()).find((c) => c.sprite === sprite) ?? null;

await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();

// ---- the map's own castaways
await step('the map has castaways waiting far from the spawn', async () => {
  const list = await castaways();
  const c = await page.evaluate(() => window.__probe.counts());
  const land = await page.evaluate(() => (window.__probe.castaways() ?? []).every((v) => window.__game.world.isLand(v.x, v.y)));
  const far = (list ?? []).every((v) => Math.hypot(v.x - c.spawn[0], v.y - c.spawn[1]) > 14 * 40);
  check(!!list && list.length === 3 && land && far, 'the map has castaways waiting far from the spawn',
    list ? `${list.length} castaways, on land: ${land}, all further than 14 tiles: ${far}` : 'this build has no castaways');
});
await clearGlade();

// ---- 1. a wild wolf attacks; raw meat in the pack keeps it off
await step('a wild wolf attacks a survivor who comes close', async () => {
  await clearMobs();
  await resetBites();
  const wolf = await spawnFree('wolf', 300, 1, false, null);
  const d = await mob(wolf);
  await teleport(d.x - 150, d.y);
  await ff(3);
  const now = await mob(wolf);
  const bites = await page.evaluate(() => window.__probe.bites());
  check(wolf >= 0 && now.mode === 0 && bites.length > 0, 'a wild wolf attacks a survivor who comes close',
    `mode ${now.mode}, ${bites.length} bites, ${Math.round(dist(now, await player()))} px away`);
});
await step('raw meat in the pack keeps wild wolves off', async () => {
  await clearMobs();
  await resetBites();
  await give('raw_meat', 2);
  const wolf = await spawnFree('wolf', 300, 1, false, null);
  const d = await mob(wolf);
  await teleport(d.x - 150, d.y);
  await ff(3);
  const calm = await mob(wolf);
  const bites = await page.evaluate(() => window.__probe.bites());
  const hint = await hoverMob(wolf);
  const frame = await page.evaluate((i) => window.__probe.frame(i), wolf);
  check(calm.mode !== 0 && bites.length === 0 && /feed/.test(hint ?? '') && /^chars\/wolf\//.test(frame?.name ?? ''), 'raw meat in the pack keeps wild wolves off',
    `mode ${calm.mode}, ${bites.length} bites, hint "${hint}", drawn as ${frame?.name}`);
  await page.evaluate(() => { const g = window.__game; g.removeItem('raw_meat', g.countItem('raw_meat')); });
  const wandered = await mob(wolf);
  await teleport(wandered.x - 120, wandered.y); // it has been grazing: come close again
  await resetBites();
  await ff(3);
  const roused = await mob(wolf);
  const after = await page.evaluate(() => window.__probe.bites());
  check(roused.mode === 0 && after.length > 0, '…and with the meat gone it attacks again', `mode ${roused.mode}, ${after.length} bites`);
});

// ---- 2. feeding a wolf with a real click
await step('a click on a wild wolf feeds it: it becomes a companion', async () => {
  await clearMobs();
  await give('raw_meat', 2);
  const wolf = await spawnFree('wolf', 110, 1, true, null);
  const n0 = (await toasts()).length;
  const clicked = await clickMob(wolf);
  await ff(4);
  const list = await pals();
  const c = await page.evaluate(() => window.__probe.counts());
  const tame = await page.evaluate(() => window.__game.ever.tame?.get(undefined) ?? 0);
  const frame = await page.evaluate((i) => window.__probe.frame(i), list?.[0]?.slot);
  check(clicked && !!list && list.length === 1 && list[0].sprite === 'wolf' && list[0].stance === 0 && c.raw === 1 && tame === 1 && await said(/meat/, n0)
    && list[0].fed > 290 && !list[0].hungry && /^chars\/wolf_ally\//.test(frame?.name ?? ''),
  'a click on a wild wolf feeds it: it becomes a companion',
  list ? `${list.length} companion (${list[0].sprite}), raw meat left ${c.raw}, fed for ${Math.round(list[0].fed)} s, drawn as ${frame?.name}, said "${(await toasts()).slice(n0).join(' | ')}"` : 'this build has no companions');
});

// ---- 3. following
await step('a companion keeps three tiles from the survivor', async () => {
  const p = await player();
  await teleport(p.x + 400, p.y);
  let nearest = Infinity;
  for (let i = 0; i < 60; i++) {
    await ff(0.1);
    const d = await pal('wolf');
    if (d) nearest = Math.min(nearest, dist(d, await player()));
  }
  const d = await pal('wolf');
  const now = d ? dist(d, await player()) : Infinity;
  // The original's follower stops at half its range (a wolf's is six tiles): three tiles, and never closer while it runs.
  check(!!d && now >= 110 && now <= 150 && nearest >= 90, 'a companion keeps three tiles from the survivor',
    d ? `${Math.round(now)} px from the survivor after a 400 px walk (the nearest it came on the way: ${Math.round(nearest)} px)` : 'no wolf');
});
await step('left far behind, a companion turns up beside the survivor', async () => {
  // The farthest castaway he can stand beside: far enough that the wolf is out of sight.
  const p0 = await player();
  const far = [...(await castaways())].sort((a, b) => dist(b, p0) - dist(a, p0));
  let c = null;
  for (const v of far) {
    if (await page.evaluate(([x, y]) => window.__game.world.isLand(x, y), [v.x - 70, v.y])) { c = v; break; }
  }
  await teleport(c.x - 70, c.y);
  await ff(1);
  const d = await pal('wolf');
  check(!!d && dist(d, await player()) < 150, 'left far behind, a companion turns up beside the survivor', d ? `${Math.round(dist(d, await player()))} px from the survivor after a leap of ${Math.round(dist(p0, c))} px` : 'no wolf');
  await teleport((await page.evaluate(() => window.__game.world.spawn.x)), (await page.evaluate(() => window.__game.world.spawn.y)));
  await ff(2);
});

// ---- 3b. a wolf follows only while it is fed (the original: a tamed wolf starves, and eats before it follows)
await step('a hungry wolf stays where it stands', async () => {
  await page.evaluate(() => { const g = window.__game; g.removeItem('raw_meat', g.countItem('raw_meat')); });
  const c = await pal('wolf');
  const n0 = (await toasts()).length;
  await page.evaluate(([slot]) => { window.__game.zstat.fed[slot] = 0.3; }, [c.slot]);
  await ff(0.5);
  const post = await pal('wolf');
  const tally = await page.evaluate(() => window.__probe.tally());
  const hint = await hoverMob(c.slot);
  const away = await page.evaluate(([slot]) => window.__probe.awayFrom(slot, 300), [c.slot]);
  await ff(4);
  const d = await pal('wolf');
  const moved = dist(d, post);
  const clicked = await clickMob(c.slot);
  await ff(3);
  const still = await pal('wolf');
  const saidAll = (await toasts()).slice(n0).join(' | ');
  const raw = (await page.evaluate(() => window.__probe.counts())).raw;
  check(post.hungry && tally.hungry === 1 && /is hungry/.test(saidAll) && /hungry/.test(hint ?? '') && /bring raw meat/.test(hint ?? '') && away && moved < 15
    && clicked && /bring raw meat/.test(saidAll) && raw === 0 && still.hungry && dist(still, post) < 15,
  'a hungry wolf stays where it stands',
  `hungry: ${post.hungry}, panel "${JSON.stringify(tally)}", hint "${hint}"; the survivor went ${away ? 300 : '?'} px off: it moved ${Math.round(moved)} px; a click with no meat: raw ${raw}, said "${saidAll}"`);
});
await step('…and follows again once it is fed', async () => {
  const c = await pal('wolf');
  const n0 = (await toasts()).length;
  await give('raw_meat', 1);
  const hint = await hoverMob(c.slot);
  const clicked = await clickMob(c.slot);
  await ff(6);
  const fed = await pal('wolf');
  const raw = (await page.evaluate(() => window.__probe.counts())).raw;
  const saidAll = (await toasts()).slice(n0).join(' | ');
  const near = dist(fed, await player());
  const away = await page.evaluate(([slot]) => window.__probe.awayFrom(slot, 300), [c.slot]);
  await ff(6);
  const d = await pal('wolf');
  const now = dist(d, await player());
  check(clicked && /click to feed/.test(hint ?? '') && raw === 0 && /eats and falls in beside you/.test(saidAll) && !fed.hungry && fed.fed > 280 && near >= 25 && near <= 60
    && away && now >= 110 && now <= 150,
  '…and follows again once it is fed',
  `hint "${hint}", raw meat left ${raw}, said "${saidAll}"; fed for ${Math.round(fed.fed)} s, ${Math.round(near)} px from the survivor as he fed it, then ${Math.round(now)} px after he walked 300 px off`);
});
await step('a hungry wolf eats meat it finds on the ground', async () => {
  const c = await pal('wolf');
  const n0 = (await toasts()).length;
  await page.evaluate(([slot]) => { window.__game.zstat.fed[slot] = 0.3; }, [c.slot]);
  await ff(0.5);
  const post = await pal('wolf');
  // Real drop: the survivor stands 120 px from the wolf and lets a piece of raw meat fall in front of him.
  await give('raw_meat', 1);
  const dropped = await page.evaluate(([slot]) => {
    const g = window.__game;
    const p = g.player;
    const w = { x: g.zpos.x[slot], y: g.zpos.y[slot] };
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.283;
      const x = w.x + Math.cos(a) * 120;
      const y = w.y + Math.sin(a) * 120;
      if (!g.world.isLand(x, y) || !g.world.isLand(x + Math.cos(a) * 36, y + Math.sin(a) * 36)) continue;
      g.debug.teleport(x, y);
      p.face = a + Math.PI; // toward the wolf: the meat lands between them
      const i = p.inv.findIndex((s) => s && s.itemId === 'raw_meat');
      return g.dropSlot(i, 1);
    }
    return false;
  }, [c.slot]);
  const lying = await page.evaluate(() => window.__probe.meatOnGround());
  await ff(6);
  const d = await pal('wolf');
  const left = await page.evaluate(() => window.__probe.meatOnGround());
  const saidAll = (await toasts()).slice(n0).join(' | ');
  const fromMeat = lying.length ? dist(d, lying[0]) : Infinity;
  const away = await page.evaluate(([slot]) => window.__probe.awayFrom(slot, 300), [c.slot]);
  await ff(6);
  const now = dist(await pal('wolf'), await player());
  check(post.hungry && dropped && lying.length === 1 && /finds meat and eats it/.test(saidAll) && !d.hungry && d.fed > 280 && left.length === 0 && fromMeat < 30
    && away && now >= 110 && now <= 150,
  'a hungry wolf eats meat it finds on the ground',
  `meat dropped: ${dropped}, ${lying.length ? `${Math.round(dist(lying[0], post))} px from the wolf` : 'none lying'}; it walked ${Number.isFinite(fromMeat) ? Math.round(dist(post, lying[0])) : '?'} px to it, said "${saidAll}", fed for ${Math.round(d.fed)} s, meat left on the ground ${left.length}; then ${Math.round(now)} px from the survivor after he walked 300 px off`);
});

// ---- 3c. no standing inside one another
await step('a companion steps out of the survivor\'s way', async () => {
  const c = await pal('wolf');
  await page.evaluate((e) => window.__game.debug.stance(e), c.entity); // stay: it moves only when pushed
  const post = await pal('wolf');
  // Standing next to it: it is put at arm's length, and he is not moved.
  await teleport(post.x + 6, post.y);
  await ff(0.3);
  const d1 = await pal('wolf');
  const p1 = await player();
  const standing = dist(d1, p1);
  const unmoved = dist(p1, { x: post.x + 6, y: post.y });
  // Walking into it: it steps aside, and he walks on.
  const way = await page.evaluate(([x, y]) => {
    const g = window.__game;
    const w = g.cam25.cameraInputToWorld(1, 0, g.tmp2);
    const l = Math.hypot(w.x, w.y) || 1;
    const h = { x: w.x / l, y: w.y / l };
    for (const sgn of [1, -1]) {
      const ok = [200, 130, 0, -120, -240].every((d) => g.world.isLand(x - h.x * d * sgn, y - h.y * d * sgn));
      if (ok) { g.debug.teleport(x - h.x * 200 * sgn, y - h.y * 200 * sgn); return { ...h, sgn, ok: true }; }
    }
    return { ...h, sgn: 1, ok: false };
  }, [d1.x, d1.y]);
  await clearGlade();
  const start = await player();
  await page.keyboard.down(way.sgn > 0 ? 'd' : 'a');
  const offLine = (d) => Math.abs((d.x - start.x) * -way.y + (d.y - start.y) * way.x); // how far off the line he walks
  let nearest = Infinity;
  let widest = 0;
  for (let i = 0; i < 24; i++) {
    await ff(0.1);
    const d = await pal('wolf');
    nearest = Math.min(nearest, dist(d, await player()));
    widest = Math.max(widest, offLine(d));
  }
  await page.keyboard.up(way.sgn > 0 ? 'd' : 'a');
  const end = await player();
  const d2 = await pal('wolf');
  const walked = (end.x - start.x) * way.x * way.sgn + (end.y - start.y) * way.y * way.sgn;
  check(unmoved < 1 && standing >= 25 && way.ok && nearest >= 22 && walked >= 300 && widest >= 22 && dist(d2, d1) < 45,
    'a companion steps out of the survivor\'s way',
    `standing 6 px from it: ${Math.round(standing)} px apart, the survivor moved ${unmoved.toFixed(1)} px; walking 200 px into it: the nearest they came was ${Math.round(nearest)} px, he walked on ${Math.round(walked)} px, it stood ${Math.round(widest)} px off his line as he passed and is ${Math.round(dist(d2, d1))} px from where it stood`);
  await page.evaluate((e) => window.__game.debug.stance(e), d2.entity);
  await ff(2);
});

// ---- 4. fighting
await step('a companion fights what hunts the survivor', async () => {
  await clearMobs();
  const list = await pals();
  await give('raw_meat', 1);
  await page.evaluate(([slot, hp]) => { window.__game.zstat.hp[slot] = hp; }, [list[0].slot, HP]); // it must outlive the zombie it is measuring
  const z = await spawnFree('zombie', 120, 1, false, HP);
  await resetBites();
  await ff(8);
  const hits = (await page.evaluate(() => window.__probe.hits())).filter((h) => h.sprite === 'zombie');
  const zed = await mob(z);
  const d = await pal('wolf');
  check(hits.length >= 4 && hits.every((h) => h.dmg === 7) && zed.hp < HP && !!d, 'a companion fights what hunts the survivor',
    `${hits.length} bites of ${[...new Set(hits.map((h) => h.dmg))].join('/')} in 8 s, the zombie at ${Math.round(zed.hp)} of ${HP}, the wolf at ${Math.round(d.hp)}`);
  await clearMobs();
  await page.evaluate(([slot, hp]) => { window.__game.zstat.hp[slot] = hp; }, [list[0].slot, 26]);
});
await step('the dead turn on a companion that is nearer than the survivor', async () => {
  await clearMobs();
  const d0 = await pal('wolf');
  await page.evaluate((e) => window.__game.debug.stance(e), d0.entity);
  // The survivor goes well away from the wolf, so that the zombie has only the wolf to go for.
  const away = await page.evaluate(([slot]) => window.__probe.awayFrom(slot, 420), [d0.slot]);
  await ff(0.5);
  const d = await pal('wolf');
  const p = await player();
  // The zombie comes straight at the wolf from 150 px off, from the side away from the survivor: clear what stands
  // round it, and start it on land.
  const off = await page.evaluate(([x, y, px, py]) => {
    const g = window.__game;
    for (const n of g.nodes) if (Math.hypot(n.x - x, n.y - y) < 260) g.removeNode(n);
    let best = null;
    let bd = -1;
    for (const [dx, dy] of [[150, 0], [-150, 0], [0, 150], [0, -150]]) {
      if (!g.world.isLand(x + dx, y + dy)) continue;
      const dd = Math.hypot(x + dx - px, y + dy - py);
      if (dd > bd) { bd = dd; best = [dx, dy]; }
    }
    return best ?? [150, 0];
  }, [d.x, d.y, p.x, p.y]);
  const z = await spawnAt('zombie', d.x + off[0], d.y + off[1], HP);
  // The wolf bites what comes within its reach and the bite knocks it back: the zombie is nearest just before each
  // bite, so the nearest it got is what the check looks at, not where it stood when the five seconds ended.
  let nearest = Infinity;
  for (let i = 0; i < 50; i++) {
    await ff(0.1);
    nearest = Math.min(nearest, dist(await mob(z), await pal('wolf')));
  }
  const zed = await mob(z);
  const after = await pal('wolf');
  check(away && after.stance === 1 && after.hp < after.max && nearest < 50 && dist(zed, await player()) > 300 && dist(after, d) < 45,
    'the dead turn on a companion that is nearer than the survivor',
    `the wolf (${Math.round(after.hp)}/${Math.round(after.max)}, stance ${after.stance}) is ${Math.round(dist(zed, after))} px from the zombie, the survivor ${Math.round(dist(zed, await player()))} px; the wolf is ${Math.round(dist(after, d))} px from its post`);
  await clearMobs();
  await page.evaluate((e) => window.__game.debug.stance(e), after.entity);
});

// ---- 5. the survivor's own things pass over companions
await step('traps and the survivor\'s own swing pass over companions', async () => {
  const d = await pal('wolf');
  await teleport(d.x + 34, d.y);
  const hp0 = (await pal('wolf')).hp;
  const built = await page.evaluate(([x, y]) => { const g = window.__game; const ok = g.debug.build('trap', x, y); return { ok, s: g.structures[g.structures.length - 1] }; }, [d.x, d.y]);
  await ff(2);
  const afterTrap = (await pal('wolf')).hp;
  await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    const s = g.pals()[0];
    p.face = Math.atan2(s.y - p.y, s.x - p.x);
    g.applySwing();
  });
  const afterSwing = (await pal('wolf')).hp;
  check(built.ok && afterTrap === hp0 && afterSwing === hp0, 'traps and the survivor\'s own swing pass over companions',
    `trap built: ${built.ok}, health ${hp0} → ${afterTrap} (trap) → ${afterSwing} (swing)`);
  await page.evaluate((s) => window.__game.destroyStructure(s), built.s);
});

// ---- 6. orders
await step('orders: a click makes a companion stay, another makes it follow', async () => {
  const p = await player();
  const wolf = await pal('wolf');
  const stayHint = await hoverMob(wolf.slot);
  const clicked = await clickMob(wolf.slot);
  const st1 = (await pal('wolf')).stance;
  const t1 = await toast();
  const post = await pal('wolf');
  await teleport(p.x + 160, p.y);
  await ff(2.5);
  const stayed = await pal('wolf');
  const moved = dist(stayed, post);
  const stayHint2 = await hoverMob(stayed.slot);
  const clicked2 = await clickMob(stayed.slot);
  await ff(3);
  const back = await pal('wolf');
  const followHint = await hoverMob(back.slot);
  const backDist = dist(back, await player());
  check(clicked && clicked2 && st1 === 1 && /staying/.test(t1) && moved < 15 && back.stance === 0 && backDist < 150 && backDist >= 25
    && /following/.test(stayHint ?? '') && /staying/.test(stayHint2 ?? '') && /following/.test(followHint ?? ''),
  'orders: a click makes a companion stay, another makes it follow',
  `stayed ${Math.round(moved)} px from its post while the survivor walked 160 px, then followed again (${Math.round(dist(back, await player()))} px), hints "${stayHint}" / "${stayHint2}" / "${followHint}"`);
  // A second companion: the villager follows the survivor while the wolf stays.
  const v = await spawnFree('villager', 90, 1, true, null);
  await give('meat_cooked', 1);
  await page.evaluate((e) => window.__game.debug.recruit(e), (await mob(v)).entity);
  await page.evaluate((e) => window.__game.debug.stance(e), wolf.entity);
  const post2 = await pal('wolf'); // where the wolf stands now is its new post
  await teleport(p.x + 160, p.y);
  await ff(2.5);
  const villager = await pal('villager');
  const followed = dist(villager, await player());
  const held = dist(await pal('wolf'), post2);
  check(followed < 150 && followed >= 25 && held < 15, 'one stays while the other follows', `the villager is ${Math.round(followed)} px from the survivor, the wolf ${Math.round(held)} px from its post`);
  await page.keyboard.press('f');
  const all1 = (await pals()).map((c) => c.stance).join('');
  const t2 = await toast();
  await page.keyboard.press('f');
  const all2 = (await pals()).map((c) => c.stance).join('');
  const tally = await page.evaluate(() => window.__probe.tally());
  check(all1 === '11' && all2 === '00' && /stay/.test(t2) && tally.n === 2, 'F switches them all', `stances ${all1} then ${all2}, toast "${t2}", panel shows ${JSON.stringify(tally)}`);
});

// ---- 7. a wolf is lost, a villager comes round at dawn
await step('a wolf that falls is lost; a villager who falls is knocked out and comes round at dawn', async () => {
  const before = await page.evaluate(() => window.__probe.counts());
  const n0 = (await toasts()).length;
  const wolf = await pal('wolf');
  const villager = await pal('villager');
  await page.evaluate(([a, b]) => { const g = window.__game; g.zstat.hp[a] = 1; g.zstat.hp[b] = 1; }, [wolf.slot, villager.slot]);
  await spawnAt('zombie', wolf.x + 50, wolf.y, HP);
  await spawnAt('zombie', villager.x - 50, villager.y, HP);
  const p = await player();
  await teleport(p.x + 300, p.y);
  await ff(4);
  const list = await pals();
  const said1 = (await toasts()).slice(n0).join(' | ');
  const after = await page.evaluate(() => window.__probe.counts());
  const down = (await mobs()).filter((m) => m.sprite === 'villager' && m.mode === 5).length;
  check(!list.some((c) => c.sprite === 'wolf') && down === 1 && after.kills === before.kills && /knocked out/.test(said1) && /wolf is gone/.test(said1),
    'a wolf that falls is lost; a villager who falls is knocked out',
    `companions left: ${list.map((c) => c.sprite).join(', ')}, knocked out: ${down}, kills ${before.kills} → ${after.kills}, said "${said1}"`);
  await clearMobs();
  await page.evaluate(() => { const g = window.__game; g.debug.skipTo('night'); g.nightSpawned = 1e9; }); // no wave tonight: this is about the dawn
  await ff(71);
  const up = await pal('villager');
  const dawn = await page.evaluate(() => window.__probe.counts());
  const st = await page.evaluate(() => { const g = window.__game; return `mode ${g.mode}, dead ${g.player.dead}, day ${g.day}, dayT ${Math.round(g.dayT)}, phase ${g.phase}`; });
  check(!!up && Math.abs(up.hp - up.max / 2) < 2 && dawn.day === before.day + 1 && await said(/back on their feet/, n0),
    '…and comes round at dawn with half health', up ? `health ${Math.round(up.hp)}/${Math.round(up.max)}, day ${dawn.day}, said "${(await toasts()).slice(n0).join(' | ')}"` : `still down (${st})`);
});

// ---- 8. recruiting a castaway with real clicks
await step('a castaway joins for cooked food, and not on an empty stomach', async () => {
  const n0 = (await toasts()).length;
  const v = await spawnFree('villager', 90, 1, true, null);
  const clicked = await clickMob(v);
  await ff(3);
  const still = (await mob(v)).mode;
  const said1 = (await toasts()).slice(n0).join(' | ');
  const hungry = await hoverMob(v);
  const n1 = (await toasts()).length;
  await give('meat_cooked', 1);
  const clicked2 = await clickMob(v);
  await ff(3);
  const list = await pals();
  const c = await page.evaluate(() => window.__probe.counts());
  check(clicked && clicked2 && still === 6 && /cooked food/.test(said1) && /hungry/.test(hungry ?? '') && list.filter((x) => x.sprite === 'villager').length === 2 && c.cooked === 0 && await said(/joins you/, n1),
    'a castaway joins for cooked food, and not on an empty stomach',
    `without food: mode ${still}, said "${said1}", hint "${hungry}"; with food: ${list.length} companions, said "${(await toasts()).slice(n1).join(' | ')}"`);
  // The newcomer walks after the survivor: is it drawn as a villager (or the stand-in), with the spear layer in the atlas?
  const p = await player();
  await teleport(p.x + 120, p.y);
  await ff(0.6);
  const who = await pals();
  const nv = who.filter((x) => x.sprite === 'villager').pop();
  const frame = await page.evaluate((i) => window.__probe.frame(i), nv.slot);
  const spear = await page.evaluate(() => !!window.__game.atlas.frames['held/spear/walk/d0/f0']);
  check(!!frame && frame.visible && /^chars\/(villager|survivor)\/(walk|idle)\//.test(frame.name) && spear, 'the villager is drawn walking, spear layer in the atlas',
    frame ? `frame ${frame.name}, visible ${frame.visible}, spear layer ${spear}` : 'no sprite');
});

// ---- 9. caps
await step('no more than three wolves and five companions', async () => {
  await clearMobs();
  await teleport(await page.evaluate(() => window.__game.world.spawn.x), await page.evaluate(() => window.__game.world.spawn.y));
  await page.evaluate(() => window.__probe.clearPals());
  await give('raw_meat', 6);
  await give('meat_cooked', 3);
  const p = await player();
  await page.evaluate(([px, py]) => {
    const g = window.__game;
    for (let i = 0; i < 4; i++) g.debug.spawnMob('wolf', px + 80 + i * 12, py);
    for (let i = 0; i < 3; i++) g.debug.spawnMob('villager', px - 80 - i * 12, py);
  }, [p.x, p.y]);
  const all = await mobs();
  const wolves = all.filter((m) => m.sprite === 'wolf');
  const villagers = all.filter((m) => m.sprite === 'villager' && m.mode === 6 && dist(m, p) < 200); // the ones just put down, not the map's own
  const tamed = [];
  const joined = [];
  const n0 = (await toasts()).length;
  for (const d of wolves) tamed.push(await page.evaluate((e) => window.__game.debug.tame(e), d.entity));
  for (const v of villagers) joined.push(await page.evaluate((e) => window.__game.debug.recruit(e), v.entity));
  const saidAll = (await toasts()).slice(n0).join(' | ');
  const n = (await pals()).length;
  check(wolves.length === 4 && tamed.join() === 'true,true,true,false' && villagers.length === 3 && joined.join() === 'true,true,false' && n === 5 && (await said(/more companions/, n0)),
    'no more than three wolves and five companions',
    `wolves ${wolves.length}: tamed ${tamed.join(', ')}; villagers ${villagers.length}: joined ${joined.join(', ')}; companions ${n}; said "${saidAll}"`);
});

// ---- 10. the save
await step('a save keeps the companions and the castaways still waiting', async () => {
  const list = await pals();
  const d0 = list.find((c) => c.sprite === 'wolf');
  // One wolf is hungry and one is fed: both must come back as they were.
  await page.evaluate(([e, hp]) => { const g = window.__game; g.debug.stance(e); const s = g.zworld.slotOf(e); g.zstat.hp[s] = hp; g.zstat.fed[s] = 0; }, [d0.entity, d0.max * 0.5]);
  // Wild wolves and a castaway that are not companions must not come back with the save.
  const again = await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    g.debug.spawnMob('wolf', p.x + 60, p.y + 14);
    g.debug.spawnMob('villager', p.x - 60, p.y);
    return true;
  });
  const before = await pals();
  const cast = (await castaways()).filter((c) => c.home >= 0); // the map's own; the one spawned above is not saved
  const saved = await page.evaluate(() => window.__game.debug.save());
  await open();
  const after = await pals();
  const castAfter = await castaways();
  // Each saved companion must be back as one of the same kind and orders, fed or hungry as it was, with the same
  // health (give or take a few points of mending in the half second after loading) and within a few steps of where
  // it stood.
  const left = [...after];
  const bad = [];
  for (const b of before) {
    const a = left.filter((x) => x.sprite === b.sprite && x.stance === b.stance && x.hungry === b.hungry && Math.abs(x.hp - b.hp) <= 3 && dist(x, b) <= 40).sort((p, q) => dist(p, b) - dist(q, b))[0];
    if (!a) { bad.push(`${b.sprite}: none back within reach`); continue; }
    left.splice(left.indexOf(a), 1);
    if (Math.abs(a.hp - b.hp) > 3 || dist(a, b) > 40) bad.push(`${b.sprite}: ${b.hp.toFixed(1)} @${Math.round(b.x)},${Math.round(b.y)} → ${a.hp.toFixed(1)} @${Math.round(a.x)},${Math.round(a.y)} (${Math.round(dist(a, b))} px)`);
  }
  const same = after.length === before.length && bad.length === 0;
  const word = (c) => `${c.sprite}${c.stance ? ' staying' : ' following'}${c.hungry ? ' hungry' : ''} ${Math.round(c.hp)}/${Math.round(c.max)} @${Math.round(c.x)},${Math.round(c.y)}`;
  check(saved && again && same && castAfter.length === cast.length && castAfter.every((c, i) => c.home === cast[i].home) && after.length === before.length,
    'a save keeps the companions and the castaways still waiting',
    `saved ${before.map(word).join('; ')} → back ${after.map(word).join('; ')}; castaways ${cast.map((c) => c.home).join(',')} → ${castAfter.map((c) => c.home).join(',')}; saved ${saved}, ${before.length} → ${after.length}${bad.length ? `, off: ${bad.join('; ')}` : ''}`);
});

// ---- 11. the chain
await step('the chain has the two new steps, and they point at a wolf and a castaway', async () => {
  const ids = await page.evaluate(() => window.__game.debug.objectives.map((o) => o.id));
  const iTame = ids.indexOf('tame');
  const iRecruit = ids.indexOf('recruit');
  const at = async (i) => page.evaluate((k) => { const g = window.__game; g.obj.i = k; g.obj.n = 0; g.objTargetAt = -1e9; return g.debug.objectiveTarget(); }, i);
  const t1 = await at(iTame);
  const nearest = (list) => list.sort((a, b) => Math.hypot(a.x - t1.x, a.y - t1.y) - Math.hypot(b.x - t1.x, b.y - t1.y))[0];
  const wolf = t1 ? nearest((await mobs()).filter((m) => m.sprite === 'wolf' && (m.mode === 1 || m.mode === 2))) : null;
  const t2 = await at(iRecruit);
  // The nearest castaway to where the step points (the helper above measures from the wolf's target).
  const c = t2 ? [...(await castaways())].sort((a, b) => Math.hypot(a.x - t2.x, a.y - t2.y) - Math.hypot(b.x - t2.x, b.y - t2.y))[0] : null;
  check(iTame > 0 && iRecruit === iTame + 1 && ids[ids.length - 1] === 'hold' && !!wolf && Math.hypot(wolf.x - t1.x, wolf.y - t1.y) < 3 && !!c && Math.hypot(c.x - t2.x, c.y - t2.y) < 3,
    'the chain has the two new steps, and they point at a wolf and a castaway',
    `steps ${iTame + 1} and ${iRecruit + 1} of ${ids.length - 1}: tame → ${t1 && wolf ? `${Math.round(Math.hypot(t1.x - (await player()).x, t1.y - (await player()).y))} px to a wild wolf (${Math.round(Math.hypot(wolf.x - t1.x, wolf.y - t1.y))} px off)` : 'nothing'}, recruit → ${t2 && c ? `${Math.round(Math.hypot(t2.x - (await player()).x, t2.y - (await player()).y))} px to a castaway (${Math.round(Math.hypot(c.x - t2.x, c.y - t2.y))} px off)` : 'nothing'}`);
});

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? `\nall ${results.length} checks passed, no page errors` : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
