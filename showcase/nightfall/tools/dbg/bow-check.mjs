// Probe for the bow and the new dead (2026-12-04): crafting and taking up the bow, shooting with a click and with
// Space, walking into range, no shot without arrows or in the water, the archer (keeps its distance, its arrows can be
// dodged, a blow spoils its draw), the leader (every fifth wave, rouses the dead around it, the bar, its fall), what a
// save keeps, and that the wave panel's text clears the Start wave button.
// Usage: node tools/dbg/bow-check.mjs [--html other-build.html]   (after node build.mjs)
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
/** Run one check; anything it throws (an old build without the bow, say) is a failed check, not a crashed probe. */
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
    // The probe shoots at creatures up to 560 px off: clear what stands round the survivor, so that a click on one
    // reaches it wherever the map put the trees.
    for (const n of g.nodes) if (Math.hypot(n.x - g.player.x, n.y - g.player.y) < 640) g.removeNode(n);
    window.__probe = {
      ui: () => {
        const sub = g.ui.waveSub;
        return {
          wave: g.ui.waveText?.text ?? null, sub: sub?.text ?? null, subRight: sub ? sub.x + (sub.width ?? 0) : null,
          ammo: g.ui.ammoText?.visible ? g.ui.ammoText.text : null,
          boss: g.ui.bossBg?.visible ? g.ui.bossText.text : null,
        };
      },
      state: () => {
        const p = g.player;
        const mobs = g.debug.mobs();
        return {
          hand: p.hand, bow: g.countItem('bow'), arrows: g.countItem('arrows'), x: p.x, y: p.y, swim: p.swim, hp: p.hp,
          order: p.order?.kind ?? null, swing: p.swingKind, toast: g.lastToast, xp: g.xp, level: g.level, wave: g.wave, phase: g.phase,
          mobs: mobs.map((m, s) => ({
            sprite: m.sprite, x: m.x, y: m.y, hp: m.hp, mode: m.mode, lvl: g.zstat.lvl[s], buff: g.zstat.buff[s], atk: g.zstat.atk[s],
            cd: g.zstat.cd[s], stun: g.zstat.stun[s], speed: g.zstat.speed[s], dmg: g.zstat.dmg[s],
          })),
          shots: g.debug.shots ? g.debug.shots() : [],
          leader: g.debug.leader ? g.debug.leader() : null,
          ground: g.ground.map((i) => i.id), ore: g.countItem('ore'),
          totalXp: (() => { let t = g.xp; for (let l = 1; l < g.level; l++) t += 40 + 25 * (l - 1); return t; })(),
        };
      },
      /** True when a click at (x, y) reaches the world: no panel over it. */
      clickable: (x, y) => !((x < 300 && y < 660) || (x > 900 && y < 210) || (x > 290 && x < 990 && y > 640) || (x > 440 && x < 840 && y < 64) || x < 12 || x > 1268 || y < 28),
      /**
       * Spawn `name` `d` px from the survivor, in the first direction where a click on it reaches it (nothing
       * stands in front of it and no panel is over it). Returns its slot, or -1.
       */
      spawnFree(name, d, level = 1) {
        const p = g.player;
        for (let k = 0; k < 48; k++) {
          const a = (k / 48) * 6.283;
          const e = name === 'zombie' ? g.debug.spawnZombie(0, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, level) : g.debug.spawnMob(name, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
          const i = g.zworld.slotOf(e);
          const s = g.debug.screenOf(g.zpos.x[i], g.zpos.y[i], 0);
          const hit = g.pickAt(s.x, s.y - 30);
          if (hit && hit.kind === 'mob' && hit.entity === e && window.__probe.clickable(s.x, s.y - 30)) return i;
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
      /** No creatures left on the map but those of `keep` (a sprite name). */
      clearMobs(keep = null) {
        for (let s = g.zworld.count - 1; s >= 0; s--) if (g.debug.mobs()[s].sprite !== keep) g.killMob(s, true);
      },
      /** The nearest water the survivor could swim in, or null. */
      water() {
        const p = g.player;
        const tx = Math.floor(p.x / 40);
        const ty = Math.floor(p.y / 40);
        for (let r = 1; r < 30; r++) {
          for (let oy = -r; oy <= r; oy++) {
            for (let ox = -r; ox <= r; ox++) {
              if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
              const x = (tx + ox + 0.5) * 40;
              const y = (ty + oy + 0.5) * 40;
              if (!g.world.isLand(x, y) && !g.world.isLand(x - 20, y) && !g.world.isLand(x + 20, y)) return { x, y };
            }
          }
        }
        return null;
      },
    };
  });
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const state = () => page.evaluate(() => window.__probe.state());
const ui = () => page.evaluate(() => window.__probe.ui());
const safe = () => page.evaluate(() => window.__game.debug.set('hp', 1e6));
/** No creatures on the map, and the survivor's last order or shot has run out. */
const clearMobs = async () => {
  await page.evaluate(() => window.__probe.clearMobs());
  await ff(1.2);
};
const give = (id, n) => page.evaluate(([i, k]) => window.__game.debug.give(i, k), [id, n]);
const spawnFree = (name, d, level) => page.evaluate(([n, k, l]) => window.__probe.spawnFree(n, k, l), [name, d, level]);
const spawn = (name, dx, dy, level) => page.evaluate(([n, x, y, l]) => {
  const g = window.__game;
  const p = g.player;
  const e = n === 'zombie' ? g.debug.spawnZombie(0, p.x + x, p.y + y, l) : g.debug.spawnMob(n, p.x + x, p.y + y);
  return g.zworld.slotOf(e);
}, [name, dx, dy, level]);
/** A real click on the creature in slot `i`. */
const clickMob = async (i) => {
  const at = await page.evaluate((k) => window.__probe.screenOfMob(k), i);
  if (!at) return false;
  await page.mouse.click(at.x, at.y);
  return true;
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();
const has = await page.evaluate(() => !!(window.__game.debug.items.bow && window.__game.debug.leader && window.__game.debug.shots));
if (!has) console.log('this build has no bow, archer or leader: every check below is expected to fail');

// ---- 1. the wave panel's line clears the Start wave button
await step('the wave panel line clears the Start wave button', async () => {
  await ff(0.2);
  const u = await ui();
  check(u.sub === '5 of the dead from 3 rifts' && u.subRight <= 1104 - 6,
    'the wave panel line clears the Start wave button',
    `"${u.sub}" ends at x=${Math.round(u.subRight)}; the button starts at x=1104`);
});

// ---- 2. craft the bow from the recipe list, take it in hand
let bowSlot = -1;
await step('the bow is crafted with a real click on its recipe and taken in hand', async () => {
  await give('twigs', 3);
  await give('rope', 1);
  const row = await page.evaluate(() => {
    const g = window.__game;
    const r = g.ui.rows.find((x) => x.r.id === 'bow');
    return r ? { x: 112, y: r.parts[0].y + 17, cat: r.cat, craftCat: g.craftCat, show: g.ui.showCraft } : null;
  });
  if (!row) throw new Error('no bow recipe in the crafting panel');
  if (row.cat !== row.craftCat) await page.keyboard.press('KeyC');
  await page.mouse.click(row.x, row.y);
  const s1 = await state();
  bowSlot = await page.evaluate(() => window.__game.player.inv.findIndex((x) => x && x.itemId === 'bow'));
  const u = await page.evaluate(() => window.__game.ui.slots.map((s) => [s.x + 25, s.y + 25]));
  await page.mouse.click(u[bowSlot][0], u[bowSlot][1]);
  await page.evaluate(() => { window.__game.ui.showCraft = false; });
  const s2 = await state();
  check(s1.bow === 1 && s1.arrows === 0 && /Made: Bow/.test(s1.toast) && s2.hand === bowSlot && s2.swing === '',
    'the bow is crafted with a real click on its recipe and taken in hand',
    `craft click → ${s1.bow} bow, toast "${s1.toast}"; slot click → hand ${s2.hand} (bow in slot ${bowSlot})`);
});

// ---- 3. no arrows, no shot
await step('without arrows neither a click nor Space looses a shot', async () => {
  await safe();
  const z = await spawn('zombie', 180, 0, 1);
  await clickMob(z);
  await ff(1.2);
  await page.keyboard.press('Space');
  await ff(1.2);
  const s = await state();
  check(s.arrows === 0 && s.shots.length === 0 && /No arrows/.test(s.toast) && s.mobs[z] && s.mobs[z].hp === 34,
    'without arrows neither a click nor Space looses a shot',
    `arrows ${s.arrows}, arrows in the air ${s.shots.length}, toast "${s.toast}", the zombie still has ${s.mobs[z]?.hp} hp`);
});

// ---- 4. a click on a creature shoots it from where the survivor stands
await step('a click on a creature looses arrows at it without the survivor moving', async () => {
  await give('arrows', 6);
  await clearMobs();
  const z = await spawnFree('zombie', 200);
  if (z < 0) throw new Error('nowhere to put a zombie where a click reaches it');
  await page.evaluate((k) => { window.__game.zstat.hp[k] = 1e6; }, z); // it must survive the volley
  const before = await state();
  await clickMob(z);
  await ff(0.5);
  const mid = await state();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'out/dbg/bow-1-shoot.png' });
  await ff(1.0);
  const s = await state();
  const m = s.mobs[z];
  const hit = 1e6 - m.hp;
  check(mid.shots.some((x) => x.mine) && s.arrows < 6 && hit > 0 && hit % 16 === 0 && dist(s, before) < 1 && dist(m, s) > 80 && s.swing === 'shoot' && /Arrows \d/.test((await ui()).ammo ?? ''),
    'a click on a creature looses arrows at it without the survivor moving',
    `an arrow in the air after 0.5 s: ${mid.shots.some((x) => x.mine)}; arrows ${s.arrows}/6; the zombie lost ${hit} hp (16 a shot) and is still ${Math.round(dist(m, s))} px away; HUD "${(await ui()).ammo}"`);
});

// ---- 5. a creature out of reach: walk into range, then shoot
await step('a creature out of range is walked toward until the bow reaches it', async () => {
  await clearMobs();
  const z = await spawnFree('zombie', 560);
  if (z < 0) throw new Error('nowhere to put a zombie where a click reaches it');
  await page.evaluate((k) => { window.__game.zstat.hp[k] = 1e6; }, z);
  const start = await state();
  const n0 = start.arrows;
  await clickMob(z);
  let shotAt = null;
  let d0 = dist(start.mobs[z], start);
  for (let i = 0; i < 80 && !shotAt; i++) {
    await ff(0.1);
    const s = await state();
    if (s.arrows < n0) shotAt = s;
  }
  check(!!shotAt && dist(shotAt, start) > 60 && dist(shotAt.mobs[z], shotAt) <= 421 && dist(shotAt.mobs[z], shotAt) > 330 && d0 > 500,
    'a creature out of range is walked toward until the bow reaches it',
    `from ${Math.round(d0)} px away the survivor walked ${Math.round(dist(shotAt ?? start, start))} px and loosed at ${Math.round(dist(shotAt?.mobs[z] ?? start.mobs[z], shotAt ?? start))} px`);
});

// ---- 6. Space: at the nearest thing hunting the survivor, else where the pointer is
await step('Space looses at the nearest hunter, and at the pointer when nothing hunts the survivor', async () => {
  await clearMobs();
  const aim = await page.evaluate(() => { const g = window.__game; return g.debug.screenOf(g.player.x + 240, g.player.y - 60, 0); });
  await page.mouse.move(aim.x, aim.y);
  const n0 = (await state()).arrows;
  await page.keyboard.press('Space');
  await ff(0.45);
  const s1 = await state();
  const shot = s1.shots.find((x) => x.mine);
  const ground = await page.evaluate(([x, y]) => { const g = window.__game; const q = g.cam25.screenToGround(x, y, 0, g.tmp2); return { x: q.x, y: q.y }; }, [aim.x, aim.y]);
  const near = shot ? Math.hypot(shot.tx - ground.x, shot.ty - ground.y) : 1e9;
  await ff(1);
  await page.evaluate(() => { const g = window.__game; g.zstat.hp[g.zworld.count - 1] = 1e6; });
  const z = await spawn('zombie', -300, 40, 1);
  await page.evaluate((k) => { window.__game.zstat.hp[k] = 1e6; }, z);
  const n1 = (await state()).arrows;
  await page.keyboard.press('Space');
  await ff(1.2);
  const s2 = await state();
  check(s1.arrows === n0 - 1 && !!shot && near < 12 && s2.arrows < n1 && 1e6 - s2.mobs[z].hp >= 16,
    'Space looses at the nearest hunter, and at the pointer when nothing hunts the survivor',
    `no hunter: an arrow left for the pointer's ground point (${near.toFixed(1)} px off), arrows ${n0} → ${s1.arrows}; a zombie 300 px off: Space hit it for ${1e6 - s2.mobs[z].hp} hp`);
});

// ---- 7. swimming: the hands are busy
await step('no shot while swimming', async () => {
  await clearMobs();
  const w = await page.evaluate(() => window.__probe.water());
  if (!w) throw new Error('no water found near the survivor');
  await page.evaluate(([x, y]) => window.__game.debug.teleport(x, y), [w.x, w.y]);
  await ff(0.1);
  const n0 = (await state()).arrows;
  await page.keyboard.press('Space');
  await ff(0.6);
  const s = await state();
  await page.evaluate(() => { const g = window.__game; g.debug.teleport(g.world.spawn.x, g.world.spawn.y); });
  check(s.swim && s.bow === 1 && s.hand === bowSlot && s.arrows === n0 && s.shots.length === 0,
    'no shot while swimming', `in the water: ${s.swim}; bow in hand: ${s.hand === bowSlot}; arrows ${n0} → ${s.arrows}`);
});

// ---- 8. the archer
await step('an archer stops at bow range and its arrow hits a survivor who stands still', async () => {
  await clearMobs();
  await page.evaluate(() => window.__game.debug.set('hp', 1000));
  const a = await spawn('zombie_archer', 330, 0);
  let stop = null;
  let loosed = null;
  for (let i = 0; i < 120 && !(loosed && (await state()).hp < 1000); i++) {
    await ff(0.1);
    const s = await state();
    const m = s.mobs[a];
    if (!stop && Math.hypot(m.x - s.x, m.y - s.y) <= 250) stop = { d: Math.hypot(m.x - s.x, m.y - s.y), t: i / 10 };
    if (!loosed && s.shots.some((x) => x.foe)) loosed = i / 10;
  }
  const s = await state();
  const m = s.mobs[a];
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'out/dbg/bow-2-archer.png' });
  check(!!stop && stop.d <= 250 && stop.d > 150 && !!loosed && s.hp < 1000 && (1000 - s.hp) % 7 === 0 && Math.hypot(m.x - s.x, m.y - s.y) > 150,
    'an archer stops at bow range and its arrow hits a survivor who stands still',
    `it halted ${Math.round(stop?.d ?? -1)} px away, loosed its first arrow after ${loosed} s, and did not close further (now ${Math.round(Math.hypot(m.x - s.x, m.y - s.y))} px); health 1000 → ${s.hp}`);
});
await step('an arrow from an archer misses a survivor who moves', async () => {
  await page.evaluate(() => window.__game.debug.set('hp', 1000));
  let inAir = false;
  for (let i = 0; i < 100 && !inAir; i++) {
    await ff(0.05);
    inAir = (await state()).shots.some((x) => x.foe);
  }
  await page.keyboard.down('KeyD');
  await ff(0.9);
  await page.keyboard.up('KeyD');
  const s = await state();
  check(inAir && s.hp === 1000 && !s.shots.some((x) => x.foe),
    'an arrow from an archer misses a survivor who moves',
    `an arrow was in the air: ${inAir}; after stepping aside for 0.9 s the health is ${s.hp} and no arrow is left`);
});
await step('an archer backs away when the survivor is close, and a blow spoils its draw', async () => {
  await clearMobs();
  const a = await spawn('zombie_archer', 70, 0);
  await ff(2);
  const s1 = await state();
  const near = Math.hypot(s1.mobs[a].x - s1.x, s1.mobs[a].y - s1.y);
  await clearMobs();
  const b = await spawn('zombie_archer', 200, 0);
  let drawing = false;
  for (let i = 0; i < 60 && !drawing; i++) {
    await ff(0.05);
    drawing = (await state()).mobs[b].atk > 0;
  }
  await page.evaluate((k) => { const g = window.__game; g.damageMob(k, 1, g.player.x, g.player.y, 0, true); }, b);
  await ff(0.05);
  const s2 = await state();
  await ff(0.5);
  const s3 = await state();
  check(near > 100 && drawing && s2.mobs[b].atk === 0 && s2.mobs[b].cd >= 0.8 && !s3.shots.some((x) => x.foe),
    'an archer backs away when the survivor is close, and a blow spoils its draw',
    `from 70 px it opened to ${Math.round(near)} px in 2 s; hit while drawing: draw ${s2.mobs[b].atk}, next shot in ${s2.mobs[b].cd.toFixed(2)} s, arrows loosed in the next 0.5 s: ${s3.shots.filter((x) => x.foe).length}`);
});

// ---- 9. the leader
await step('every fifth wave a leader comes out of the first rift, with its bar', async () => {
  await page.evaluate(() => { const g = window.__game; g.debug.skipTo('day'); window.__probe.clearMobs(); g.wave = 4; g.debug.callNight(); });
  let s = null;
  for (let i = 0; i < 80 && !s?.leader; i++) {
    await safe();
    await ff(0.25);
    s = await state();
  }
  const rifts = await page.evaluate(() => window.__game.rifts.map((r) => ({ x: r.x, y: r.y })));
  const d = s?.leader ? Math.hypot(s.leader.x - rifts[0].x, s.leader.y - rifts[0].y) : 1e9;
  const u = await ui();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'out/dbg/bow-3-leader.png' });
  check(s?.wave === 5 && !!s.leader && s.leader.lvl === 5 && Math.abs(s.leader.max - 420 * 1.32) < 0.1 && /leader has come out/.test(s.toast) && d < 40 && u.boss === 'Leader · Lv 5',
    'every fifth wave a leader comes out of the first rift, with its bar',
    `wave ${s?.wave}: leader level ${s?.leader?.lvl}, health ${s?.leader?.hp.toFixed(0)}/${s?.leader?.max.toFixed(0)}, ${Math.round(d)} px from the first rift, toast "${s?.toast}", bar "${u.boss}"`);
});
await step('the leader rouses the dead near it, and they fall back when it does', async () => {
  const r = await page.evaluate(() => {
    const g = window.__game;
    const L = g.debug.leader();
    const inside = g.zworld.slotOf(g.debug.spawnZombie(0, L.x + 110, L.y, 1));
    const outside = g.zworld.slotOf(g.debug.spawnZombie(0, L.x - 320, L.y, 1));
    window.__ff = true;
    g.debug.ff(0.6);
    window.__ff = false;
    const a = { i: g.zstat.buff[inside], x0: L.x + 110, x1: g.zpos.x[inside], speed: g.zstat.speed[inside] };
    const b = { i: g.zstat.buff[outside], x0: L.x - 320, x1: g.zpos.x[outside], speed: g.zstat.speed[outside] };
    return { a, b, dA: Math.hypot(a.x1 - a.x0, g.zpos.y[inside] - L.y), dB: Math.hypot(b.x1 - b.x0, g.zpos.y[outside] - L.y) };
  });
  const ratio = (r.dA / r.a.speed) / (r.dB / r.b.speed);
  check(r.a.i === 1 && r.b.i === 0 && ratio > 1.12 && ratio < 1.38,
    'the leader rouses the dead near it, and they fall back when it does',
    `110 px from the leader: roused ${r.a.i}; 320 px away: roused ${r.b.i}; in 0.6 s the near one covered ${ratio.toFixed(2)}× as much ground for its speed`);
});
await step('the leader falls to the bow: loot, experience, and the dead around it are dazed', async () => {
  await page.evaluate(() => window.__probe.clearMobs('zombie_leader'));
  const s0 = await state();
  let li = s0.mobs.findIndex((m) => m.sprite === 'zombie_leader');
  await page.evaluate((k) => { const g = window.__game; const m = g.debug.mobs()[k]; g.debug.spawnZombie(0, m.x - 60, m.y, 1); }, li);
  await give('arrows', 60);
  const n0 = (await state()).arrows;
  let s = s0;
  let clicks = 0;
  for (let i = 0; i < 500 && s.mobs.some((m) => m.sprite === 'zombie_leader'); i++) {
    await safe();
    li = s.mobs.findIndex((m) => m.sprite === 'zombie_leader');
    if (li < 0) break;
    // keep the witness zombie beside the leader, on the side away from the pointer
    await page.evaluate((k) => { const g = window.__game; const zi = g.debug.mobs().findIndex((m) => m.sprite === 'zombie'); if (zi >= 0) { g.zpos.x[zi] = g.zpos.x[k] - 60; g.zpos.y[zi] = g.zpos.y[k]; g.zstat.hp[zi] = 34; } }, li);
    if (i % 9 === 0 && (await clickMob(li))) clicks++; // one click a shot; the order then keeps the bow at work
    await ff(0.1);
    s = await state();
  }
  const witness = s.mobs.find((m) => m.sprite === 'zombie');
  const ore = s.ground.filter((i) => i === 'ore').length + s.ore;
  check(!s.mobs.some((m) => m.sprite === 'zombie_leader') && n0 - s.arrows >= 30 && /leader is down/.test(s.toast) && s.totalXp - s0.totalXp >= 270 && ore >= 2 && s.ground.includes('arrows') && !!witness && witness.stun >= 2.4,
    'the leader falls to the bow: loot, experience, and the dead around it are dazed',
    `${clicks} clicks, ${n0 - s.arrows} arrows; toast "${s.toast}"; +${s.totalXp - s0.totalXp} XP; ore ${ore}, on the ground: ${[...new Set(s.ground)].join(', ')}; the zombie beside it is dazed for ${witness?.stun.toFixed(1)} s`);
});

// ---- 10. a save
await step('a save keeps the bow, its wear and the arrows', async () => {
  await page.evaluate(() => { const g = window.__game; g.debug.skipTo('day'); window.__probe.clearMobs(); });
  const s0 = await state();
  await page.evaluate(() => window.__game.debug.save());
  await open();
  const s1 = await state();
  const wear = await page.evaluate(() => { const g = window.__game; const i = g.player.inv.findIndex((x) => x && x.itemId === 'bow'); return i >= 0 ? g.player.inv[i].durability01 : -1; });
  check(s1.bow === 1 && s1.arrows === s0.arrows && s1.arrows > 0 && wear > 0 && wear < 1,
    'a save keeps the bow, its wear and the arrows',
    `before: ${s0.bow} bow, ${s0.arrows} arrows; after reloading: ${s1.bow} bow, ${s1.arrows} arrows, bow wear ${(wear * 100).toFixed(0)}%`);
});

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? '\nall checks passed, no page errors' : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
