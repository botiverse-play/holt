// Probe for fishing (2026-12-05): crafting the rod with real clicks, casting with a click and with Space, the bite
// and the strike, a missed bite, reeling in (a click, a right-click, moving, putting the rod away), walking to the
// shore, no cast from the water, a blow that drops the line, wear, a full pack, cooking and eating the catch, the
// two new steps of the chain, the save, the two fixes to the companions panel, and the sprites.
// Usage: node tools/dbg/fish-check.mjs [--html other-build.html]   (after node build.mjs)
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
    window.__casts = 0;
    if (g.cast) { // a build without fishing has no cast to count
      const cast = g.cast.bind(g);
      g.cast = (x, y) => { const ok = cast(x, y); if (ok) window.__casts++; return ok; };
    }
    window.__probe = {
      toast: () => g.lastToast,
      toasts: () => window.__toasts.slice(),
      hover: () => g.hover?.text ?? null,
      info: () => g.ui.info._t,
      /** True when a click at (x, y) reaches the world: no panel over it. */
      clickable: (x, y) => !((x < 300 && y < 660) || (x > 900 && y < 210) || (x > 1030 && y > 264 && y < 316) || (x > 290 && x < 990 && y > 640) || (x > 440 && x < 840 && y < 64) || x < 12 || x > 1268 || y < 28),
      screenOf: (x, y) => g.debug.screenOf(x, y, 0),
      slotPoint(itemId) {
        const i = g.player.inv.findIndex((s) => s && s.itemId === itemId);
        if (i < 0) return null;
        const u = g.ui.slots[i];
        return [u.x + 25, u.y + 25];
      },
      /** Tab and row to click for a recipe. */
      craftPoint(recipeId) {
        const row = g.ui.rows.find((r) => r.r.id === recipeId);
        if (!row) return null;
        const tab = g.ui.tabs[row.cat];
        const bg = row.parts[0];
        return { tab: [tab.x + tab.w / 2, tab.y + tab.h / 2], row: [bg.x + bg.width / 2, bg.y + bg.height / 2] };
      },
      /** How far inland from `from` (away from `dir`) the survivor can walk in a straight line, up to `d` px. */
      inland(from, dir, d) {
        let x = from[0];
        let y = from[1];
        for (let s = 10; s <= d; s += 10) {
          const nx = from[0] - dir[0] * s;
          const ny = from[1] - dir[1] * s;
          if (!g.world.isLand(nx, ny) || g.world.blocked[Math.floor(ny / 40) * 96 + Math.floor(nx / 40)]) break;
          x = nx;
          y = ny;
        }
        return [x, y];
      },
      /**
       * A shore to fish from near the survivor: a free tile of land with open sea next to it, a clickable point of
       * water 100 px out, and a walkable stretch of land behind it. Stands the survivor on it. Null when there is none.
       */
      shore() {
        const p = g.player;
        const T = 40;
        const ptx = Math.floor(p.x / T);
        const pty = Math.floor(p.y / T);
        const cands = [];
        for (let r = 1; r <= 40 && cands.length < 60; r++) {
          for (let oy = -r; oy <= r; oy++) {
            for (let ox = -r; ox <= r; ox++) {
              if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
              const tx = ptx + ox;
              const ty = pty + oy;
              if (tx < 0 || ty < 0 || tx >= 96 || ty >= 96) continue;
              const cx = (tx + 0.5) * T;
              const cy = (ty + 0.5) * T;
              if (!g.world.isLand(cx, cy) || g.world.blocked[ty * 96 + tx]) continue;
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                if (!g.world.isLand(cx + dx * T, cy + dy * T)) cands.push({ cx, cy, dx, dy, d: Math.hypot(cx - p.x, cy - p.y) });
              }
            }
          }
        }
        cands.sort((a, b) => a.d - b.d);
        for (const c of cands) {
          if (g.world.isLand(c.cx + c.dx * 100, c.cy + c.dy * 100) || g.world.isLand(c.cx + c.dx * 140, c.cy + c.dy * 140)) continue;
          const back = window.__probe.inland([c.cx, c.cy], [c.dx, c.dy], 260);
          if (Math.hypot(back[0] - c.cx, back[1] - c.cy) < 170) continue;
          g.debug.teleport(c.cx, c.cy);
          const wx = c.cx + c.dx * 100;
          const wy = c.cy + c.dy * 100;
          const s = g.debug.screenOf(wx, wy, 0);
          if (!window.__probe.clickable(s.x, s.y) || g.pickAt(s.x, s.y)) continue;
          return { stand: [c.cx, c.cy], water: [wx, wy], at: [s.x, s.y], dir: [c.dx, c.dy], back };
        }
        return null;
      },
      /** A campfire built near the survivor, and a screen point on it. */
      campfire() {
        const p = g.player;
        const ptx = Math.floor(p.x / 40);
        const pty = Math.floor(p.y / 40);
        for (let r = 1; r <= 3; r++) {
          for (let oy = -r; oy <= r; oy++) {
            for (let ox = -r; ox <= r; ox++) {
              const x = (ptx + ox + 0.5) * 40;
              const y = (pty + oy + 0.5) * 40;
              if (Math.hypot(x - p.x, y - p.y) < 60 || g.whyNot('campfire', ptx + ox, pty + oy) || !g.debug.build('campfire', x, y)) continue;
              g.placing = null;
              const s = g.debug.screenOf(x, y, 20);
              const hit = g.pickAt(s.x, s.y);
              if (hit && hit.s && window.__probe.clickable(s.x, s.y)) return { x: s.x, y: s.y };
            }
          }
        }
        g.placing = null;
        return null;
      },
      state() {
        const p = g.player;
        const rod = p.inv.find((s) => s && s.itemId === 'rod');
        return {
          x: p.x, y: p.y, swim: p.swim, hand: p.hand, rod: g.countItem('rod'), rodSlot: p.inv.findIndex((s) => s && s.itemId === 'rod'), dur: rod ? rod.durability01 : null,
          fish: g.countItem('fish'), cooked: g.countItem('fish_cooked'), onGround: g.ground.filter((i) => i.id === 'fish' && !i.gone).length,
          fishing: g.debug.fishing(), order: p.order ? p.order.kind : null, casts: window.__casts, hp: p.hp, hunger: p.hunger, mode: g.mode,
          caught: g.ever.fish?.get('fish') ?? 0,
        };
      },
      atlas() {
        const f = g.atlas.frames;
        const held = Object.keys(f).filter((k) => k.startsWith('held/rod/'));
        const clips = {};
        for (const k of held) { const m = /^held\/rod\/(\w+)\/d\d+\/f\d+$/.exec(k); if (m) clips[m[1]] = (clips[m[1]] ?? 0) + 1; }
        return { missing: ['items/rod', 'items/fish', 'items/fish_cooked', 'items/bobber', 'tools/rod'].filter((k) => !f[k]), held: held.length, clips, tips: held.filter((k) => f[k].anchors?.tip).length };
      },
      /** Three companions (two following, one staying) and what the panel over them shows. */
      palsPanel() {
        const p = g.player;
        g.debug.teleport(g.world.spawn.x, g.world.spawn.y);
        g.debug.give('raw_meat', 2);
        g.debug.give('meat_cooked', 2);
        const at = (k) => [p.x - 40 + k * 0.7071 * 62, p.y + 40 + k * 0.7071 * 62];
        for (const k of [-1, 0, 1]) {
          const e = g.debug.spawnMob('dog', ...at(k));
          if (k < 1) g.debug.tame(e);
        }
        g.debug.recruit(g.debug.spawnMob('villager', ...at(2)));
        g.debug.stance(g.pals()[0].entity);
        const ui = g.ui;
        return { tally: g.palTally(), bgW: ui.palsBg.width, bgX: ui.palsBg.x, textX: ui.palsText.x, text: ui.palsText._t, textW: ui.palsText.width, hint: ui.palsHint._t, hintW: ui.palsHint.width };
      },
    };
  });
  await page.waitForTimeout(400);
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const state = () => page.evaluate(() => window.__probe.state());
const fishing = () => page.evaluate(() => window.__game.debug.fishing());
const toasts = () => page.evaluate(() => window.__probe.toasts());
/** Has a toast matching `re` been shown since the `n0`-th one? */
const said = async (re, n0 = 0) => (await toasts()).slice(n0).some((m) => re.test(m));
/** The info line, read after a drawn frame has had the chance to pick the new text up. */
const info = async () => { await page.waitForTimeout(160); return page.evaluate(() => window.__probe.info()); };
const hover = async (x, y) => { await page.mouse.move(x, y); await page.waitForTimeout(160); return page.evaluate(() => window.__probe.hover()); };
const teleport = (x, y) => page.evaluate(([a, b]) => window.__game.debug.teleport(a, b), [x, y]);
const craftReal = async (id) => {
  const pos = await page.evaluate((recipeId) => { window.__game.ui.showCraft = true; return window.__probe.craftPoint(recipeId); }, id);
  if (!pos) return false;
  await page.waitForTimeout(200);
  await page.mouse.click(pos.tab[0], pos.tab[1]);
  await page.mouse.click(pos.row[0], pos.row[1]);
  return page.evaluate((recipeId) => { const g = window.__game; g.ui.showCraft = false; return (g.ever.craft?.get(recipeId) ?? 0) > 0; }, id);
};
/** Click the pack slot that holds `id` (throws when there is none). */
const clickSlot = async (id) => {
  const pt = await page.evaluate((i) => window.__probe.slotPoint(i), id);
  if (!pt) throw new Error(`no ${id} in the pack`);
  await page.mouse.click(pt[0], pt[1]);
};

await open();
await page.evaluate(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
await open();
const clearMobs = () => page.evaluate(() => { const g = window.__game; for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true); });
await clearMobs();

// ---- the sprites
await step('the atlas has the rod, the float and the fish', async () => {
  const a = await page.evaluate(() => window.__probe.atlas());
  check(a.missing.length === 0 && a.held === 96 && a.tips === 96 && a.clips.idle === 16 && a.clips.walk === 48 && a.clips.attack === 32,
    'the atlas has the rod (held in every clip and direction, with its tip), the float and the fish', JSON.stringify(a));
});

// ---- 1. crafting the rod with real clicks
await step('the rod is crafted with real clicks', async () => {
  const r = await page.evaluate(() => {
    const g = window.__game;
    const r = g.debug.recipes.find((x) => x.id === 'rod');
    if (!r) return null;
    for (const [item, n] of Object.entries(r.cost)) g.debug.give(item, n);
    return { cost: r.cost, cat: r.cat };
  });
  const ok = await craftReal('rod');
  const st = await state();
  check(!!r && ok && st.rod === 1, 'the rod is crafted with real clicks', r ? `cost ${JSON.stringify(r.cost)}, crafted ${ok}, in the pack ${st.rod}` : 'this build has no rod recipe');
});

// ---- 2. a shore to fish from
const shore = await page.evaluate(() => window.__probe.shore());
check(!!shore, 'there is a shore to fish from near the spawn', shore ? `standing at ${shore.stand.map(Math.round)}, water at ${shore.water.map(Math.round)}, ${Math.round(Math.hypot(shore.back[0] - shore.stand[0], shore.back[1] - shore.stand[1]))} px of land behind` : 'none found');
const waterAt = () => page.evaluate(([x, y]) => window.__probe.screenOf(x, y), shore.water);
const home = async () => { await teleport(shore.stand[0], shore.stand[1]); await ff(0.1); };
const clickWater = async () => { const at = await waterAt(); await page.mouse.click(at.x, at.y); };
const freeRod = () => page.evaluate(() => { const g = window.__game; window.__ff = true; try { for (let i = 0; i < 20 && g.player.useCd > 0; i++) g.debug.ff(0.05); } finally { window.__ff = false; } });
const castBySpace = async () => { await freeRod(); const at = await waterAt(); await page.mouse.move(at.x, at.y); await page.keyboard.press('Space'); await ff(0.05); return !!(await fishing()); };
/** Run the line out until a fish takes it. */
const untilBite = async () => { for (let i = 0; i < 100; i++) { await ff(0.1); if ((await fishing())?.state === 'bite') return true; } return false; };

// ---- 3. without the rod in hand, a click on the water is a swim
await step('without the rod in hand, a click on the water is a swim', async () => {
  await clickWater();
  const o = (await state()).order;
  await ff(2.5);
  const st = await state();
  check(o === 'move' && st.swim && !st.fishing, 'without the rod in hand, a click on the water is a swim', `order "${o}", swimming ${st.swim}, line out ${!!st.fishing}`);
  await home();
});

// ---- 4. the rod in hand: the hint, and a cast with a click
await step('a click on the pack slot puts the rod in hand', async () => {
  await clickSlot('rod');
  const st = await state();
  check(st.hand === st.rodSlot && st.rodSlot >= 0, 'a click on the pack slot puts the rod in hand', `hand ${st.hand}, rod in slot ${st.rodSlot}`);
});
await step('with the rod in hand, the pointer over water says to cast', async () => {
  const at = await waterAt();
  const overWater = await hover(at.x, at.y);
  const me = await page.evaluate(([x, y]) => window.__probe.screenOf(x, y), shore.stand);
  const overLand = await hover(me.x, me.y);
  check(overWater === 'Click the water to cast' && overLand === null, 'with the rod in hand, the pointer over water says to cast', `over water: "${overWater}", over land: ${JSON.stringify(overLand)}`);
});
await step('a click on the water casts, and the float lands where the click was', async () => {
  await clickWater();
  await ff(0.05);
  const f0 = await fishing();
  await ff(0.7);
  const st = await state();
  const line = await info();
  const off = st.fishing ? Math.hypot(st.fishing.x - shore.water[0], st.fishing.y - shore.water[1]) : -1;
  check(f0?.state === 'cast' && st.fishing?.state === 'wait' && off < 3 && !st.swim && line === 'Waiting for a bite… click to reel in',
    'a click on the water casts, and the float lands where the click was',
    `state ${f0?.state} → ${st.fishing?.state}, ${off.toFixed(1)} px from the click, info line "${line}"`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'out/dbg/fish-1-wait.png' });
});

// ---- 5. the bite, and the strike
await step('when the float dips, a click hooks the fish', async () => {
  const before = await state();
  const bit = await untilBite();
  const line = await info();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'out/dbg/fish-2-bite.png' });
  await clickWater();
  await ff(0.1);
  const st = await state();
  check(bit && line === 'Bite! Click now!' && st.fish === before.fish + 1 && !st.fishing && st.caught === 1 && await said(/Caught a fish/, before.casts),
    'when the float dips, a click hooks the fish', `bit ${bit}, info line "${line}", fish ${before.fish} → ${st.fish}, line out ${!!st.fishing}`);
});
await step('Space casts too, strikes at the bite, and does nothing while the float only waits', async () => {
  const before = await state();
  const cast = await castBySpace();
  await ff(0.7);
  const waiting = (await fishing())?.state;
  await page.keyboard.press('Space');
  const still = (await fishing())?.state;
  const bit = await untilBite();
  await page.keyboard.press('Space');
  await ff(0.1);
  const st = await state();
  check(cast && waiting === 'wait' && still === 'wait' && bit && st.fish === before.fish + 1 && !st.fishing,
    'Space casts too, strikes at the bite, and does nothing while the float only waits', `cast ${cast}, waiting "${waiting}" → after Space "${still}", bit ${bit}, fish ${before.fish} → ${st.fish}`);
});

// ---- 6. a missed bite, and reeling in
await step('a fish that is not struck in time gets away', async () => {
  const before = await state();
  const n0 = (await toasts()).length;
  await castBySpace();
  await ff(0.7);
  const bit = await untilBite();
  await ff(1.0);
  const st = await state();
  check(bit && !st.fishing && st.fish === before.fish && await said(/It got away/, n0), 'a fish that is not struck in time gets away', `bit ${bit}, line out ${!!st.fishing}, fish ${before.fish} → ${st.fish}`);
});
await step('a click while the float waits reels in', async () => {
  const before = await state();
  await clickWater();
  await ff(0.7);
  const out = (await fishing())?.state;
  await clickWater();
  await ff(0.1);
  const st = await state();
  check(out === 'wait' && !st.fishing && st.fish === before.fish, 'a click while the float waits reels in', `was "${out}", line out ${!!st.fishing}, fish ${before.fish} → ${st.fish}`);
});
await step('a right-click reels in', async () => {
  await castBySpace();
  await ff(0.7);
  const at = await waterAt();
  await page.mouse.click(at.x, at.y, { button: 'right' });
  await ff(0.1);
  const st = await state();
  check(!st.fishing && st.order === null, 'a right-click reels in', `line out ${!!st.fishing}, order ${st.order}`);
});
await step('moving reels in', async () => {
  await castBySpace();
  await ff(0.7);
  const before = await state();
  await page.keyboard.down('KeyD');
  await ff(0.3);
  await page.keyboard.up('KeyD');
  const st = await state();
  const moved = Math.hypot(st.x - before.x, st.y - before.y);
  check(!st.fishing && moved > 20, 'moving reels in', `line out ${!!st.fishing}, moved ${moved.toFixed(0)} px`);
  await home();
});
await step('putting the rod away reels in', async () => {
  await castBySpace();
  await ff(0.7);
  await clickSlot('rod');
  await ff(0.1);
  const st = await state();
  const out = !!st.fishing;
  await clickSlot('rod');
  const back = await state();
  check(!out && back.hand === back.rodSlot, 'putting the rod away reels in', `line out after the click ${out}, rod back in hand ${back.hand === back.rodSlot}`);
});

// ---- 7. too far: walk to the shore, then cast
await step('water out of reach: the survivor walks to the shore and casts from there', async () => {
  await teleport(shore.back[0], shore.back[1]);
  await ff(0.1);
  const before = await state();
  await clickWater();
  const o = (await state()).order;
  let out = false;
  for (let i = 0; i < 80 && !out; i++) { await ff(0.1); out = !!(await fishing()); }
  const st = await state();
  const walked = Math.hypot(st.x - before.x, st.y - before.y);
  const far = Math.hypot(before.x - shore.water[0], before.y - shore.water[1]);
  check(o === 'fish' && out && !st.swim && walked > 40, 'water out of reach: the survivor walks to the shore and casts from there',
    `order "${o}", ${far.toFixed(0)} px from the water, walked ${walked.toFixed(0)} px, line out ${out}, on land ${!st.swim}`);
  await clickWater(); // reel in
  await ff(0.1);
});

// ---- 8. no cast from the water
await step('there is no cast from the water', async () => {
  await teleport(shore.water[0], shore.water[1]);
  await ff(0.1);
  const n0 = (await toasts()).length;
  const cast = await castBySpace();
  const afterSpace = await said(/cannot cast from the water/, n0);
  const at = await waterAt();
  await page.mouse.click(at.x, at.y);
  const o = (await state()).order;
  await ff(0.1);
  const st = await state();
  check(!cast && afterSpace && o === 'fish' && !st.fishing && st.order === null && await said(/cannot cast from the water/, n0),
    'there is no cast from the water', `Space cast ${cast} (said so: ${afterSpace}); click gave order "${o}", then line out ${!!st.fishing}, order ${st.order}`);
  await home();
});

// ---- 9. a blow drops the line; every cast wears the rod
await step('a blow makes the survivor drop the line', async () => {
  await castBySpace();
  await ff(0.7);
  const before = await state();
  await page.evaluate(() => { const g = window.__game; g.hurtPlayer(5, g.player.x + 30, g.player.y); });
  const st = await state();
  check(before.fishing?.state === 'wait' && !st.fishing && st.hp < before.hp, 'a blow makes the survivor drop the line', `was "${before.fishing?.state}", line out ${!!st.fishing}, hp ${before.hp} → ${st.hp}`);
});
await step('every cast wears the rod', async () => {
  const st = await state();
  const want = 1 - st.casts / 80;
  check(st.casts >= 6 && Math.abs(st.dur - want) < 1e-6, 'every cast wears the rod', `${st.casts} casts, durability ${st.dur?.toFixed(4)} (1 − ${st.casts}/80 = ${want.toFixed(4)})`);
});

// ---- 10. a full pack: the catch is dropped at the survivor's feet
await step('with a full pack the catch is dropped at the feet', async () => {
  await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    for (let i = 0; i < p.inv.length; i++) if (!p.inv[i] || p.inv[i].itemId !== 'rod') p.inv[i] = { itemId: 'twigs', count: 20, durability01: 1, freshness01: 1 };
    p.hand = p.inv.findIndex((s) => s && s.itemId === 'rod');
    for (const it of g.ground) if (it.id === 'fish') it.gone = true;
  });
  const cast = await castBySpace();
  const bit = await untilBite();
  await clickWater();
  await ff(0.1);
  const st = await state();
  check(cast && bit && st.fish === 0 && st.onGround === 1 && !st.fishing, 'with a full pack the catch is dropped at the feet', `cast ${cast}, bit ${bit}, fish in the pack ${st.fish}, on the ground ${st.onGround}`);
  // tidy up: an empty pack with the rod in it, as a player who had eaten the catch would have
  await page.evaluate(() => { const g = window.__game; g.player.inv.fill(null); g.ground = g.ground.filter((it) => it.id !== 'fish'); g.debug.give('rod', 1); g.player.hand = 0; });
});

// ---- 11. cooking and eating the catch
await step('a fish is cooked on the fire with a click, and eaten with a click', async () => {
  const cast = await castBySpace();
  const bit = await untilBite();
  await clickWater();
  await ff(0.1);
  const caught = await state();
  const fire = await page.evaluate(() => window.__probe.campfire());
  if (!fire) throw new Error('nowhere to build a campfire');
  await page.mouse.click(fire.x, fire.y);
  await ff(1.5);
  const cooked = await state();
  await page.evaluate(() => { const g = window.__game; g.debug.set('hunger', 50); g.debug.set('hp', 50); });
  await clickSlot('fish_cooked');
  const eaten = await state();
  check(cast && bit && caught.fish === 1 && cooked.fish === 0 && cooked.cooked === 1 && eaten.cooked === 0 && eaten.hunger === 76 && eaten.hp === 58,
    'a fish is cooked on the fire with a click, and eaten with a click',
    `caught ${caught.fish}, after the fire: fish ${cooked.fish}, grilled ${cooked.cooked}; after eating: grilled ${eaten.cooked}, hunger 50 → ${eaten.hunger}, hp 50 → ${eaten.hp}`);
});

// ---- 12. the two new steps of the chain
await step('the chain asks for the rod, then for a fish, and a catch completes the step', async () => {
  const v = await page.evaluate(() => {
    const g = window.__game;
    const list = g.debug.objectives;
    const i = list.findIndex((o) => o.id === 'fish');
    if (i < 0) return null;
    delete g.ever.fish; // as on a run that has not caught anything yet
    g.obj = { i, n: 0 };
    g.announceObjective(true);
    return { i, total: list.length, prev: list[i - 1].id, next: list[i + 1]?.id ?? null };
  });
  if (!v) throw new Error('this build has no fish step');
  await ff(0.5); // the marker is worked out afresh a few times a second
  const m = await page.evaluate(() => { const g = window.__game; const t = g.debug.objectiveTarget(); return { view: g.debug.objective(), target: t, land: t ? g.world.isLand(t.x, t.y) : null }; });
  Object.assign(v, m);
  const cast = await castBySpace();
  const bit = await untilBite();
  await clickWater();
  await ff(0.2);
  const after = await page.evaluate(() => window.__game.debug.objective());
  // done early: back on the step with a catch already made, it is skipped at once
  const skipped = await page.evaluate((i) => { const g = window.__game; g.obj = { i, n: 0 }; g.announceObjective(true); return g.debug.objective().id; }, v.i);
  check(v.prev === 'rod' && v.view.id === 'fish' && v.view.title === 'Catch a fish' && v.view.need === 1 && !!v.target && v.land === false && cast && bit && after.id === v.next && skipped === v.next,
    'the chain asks for the rod, then for a fish, and a catch completes the step',
    `step ${v.i + 1}/${v.total} after "${v.prev}": "${v.view.title}", marker on water ${v.land === false}; after the catch: "${after.id}"; entered again: "${skipped}"`);
});

// ---- 13. the save
await step('a save keeps the rod and the catch', async () => {
  await page.evaluate(() => { const g = window.__game; g.debug.give('fish', 2); g.debug.save(); });
  const before = await state();
  await open();
  const st = await state();
  check(st.rod === 1 && st.fish === before.fish && st.cooked === before.cooked, 'a save keeps the rod and the catch', `before: rod ${before.rod}, fish ${before.fish}, grilled ${before.cooked}; after: rod ${st.rod}, fish ${st.fish}, grilled ${st.cooked}`);
});

// ---- 14. the companions panel (two fixes from the 2× screenshots)
await step('the companions panel shows its hint from the start and is wide enough for the English text', async () => {
  const hint0 = await page.evaluate(() => window.__game.ui.palsHint._t);
  await page.evaluate(() => window.__probe.palsPanel());
  await page.waitForTimeout(400);
  const p = await page.evaluate(() => { const ui = window.__game.ui; return { bgW: ui.palsBg.width, bgX: ui.palsBg.x, textX: ui.palsText.x, text: ui.palsText._t, textW: ui.palsText.width, hint: ui.palsHint._t, hintW: ui.palsHint.width }; });
  const fits = p.textW <= p.bgW - 16 && p.hintW <= p.bgW - 16 && Math.abs(p.textX - (p.bgX + p.bgW / 2)) < 0.5;
  check(hint0 === 'Click or press F to switch them all' && p.text === 'Companions 3 · 2 following · 1 staying' && p.bgW === 282 && fits,
    'the companions panel shows its hint from the start and is wide enough for the English text',
    `hint at start "${hint0}"; panel ${p.bgW} px wide, text "${p.text}" ${Math.round(p.textW)} px, hint ${Math.round(p.hintW)} px, centred ${fits}`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'out/dbg/fish-3-pals.png' });
});

await browser.close();
if (problems.length) console.log('page errors:', problems.join(' | '));
const ok = results.every(Boolean) && !problems.length;
console.log(ok ? `\nall ${results.length} checks passed, no page errors` : `\n${results.filter((r) => !r).length} of ${results.length} checks failed`);
process.exitCode = ok ? 0 : 1;
