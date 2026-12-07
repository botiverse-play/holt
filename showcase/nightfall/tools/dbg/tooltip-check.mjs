// Probe for the hover tooltips (2026-12-07): a thing under the pointer is not said at once and is said after a short
// dwell; the card sits beside the pointer and never over it; it is gone the moment the pointer leaves; sweeping across
// things shows nothing on the way; near the right edge the card flips to the other side and stays on screen; a pack
// slot's card sits against the slot; a click or a dialog puts the tooltip away and placing stays on the info line;
// the scene digest carries it; and the same at device pixel ratio 2, where the last check pins that the layer's own
// pointer listener is what finds the card (the game tells the layer only about the pointers it makes up: the pad's
// and the offline bots'). The bottom edge is the pack's, so no thing under the pointer ever gets that far down.
// Usage: bun tools/dbg/tooltip-check.mjs [--html other-build.html]   (after bun build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const url = pathToFileURL(html).href + '?autostart=1&lang=en';
const problems = [];
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const step = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    check(false, name, `threw: ${String(err.message).split('\n')[0]}`);
  }
};

/** A fresh run at a device pixel ratio, with open ground round the survivor and nothing that can hurt him. */
const open = async (dpr) => {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: dpr })).newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const g = window.__game;
    g.nightSpawned = 999; // no wave
    for (const n of g.nodes) if (Math.hypot(n.x - g.player.x, n.y - g.player.y) < 340) g.removeNode(n);
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    g.hurtPlayer = () => {};
    // The layer's dwell timer takes the frame's whole delta, so one long frame (a hitch, a busy machine) makes the
    // 200 ms elapse at once and the card appears the moment the pointer arrives. The probe feeds the timer at most
    // 33 ms a frame: "within the dwell" is then counted in frames, and the timing checks do not hang on the load.
    const layer = g.tooltips;
    const step = layer.step.bind(layer);
    layer.step = (dt) => step(Math.min(dt, 33));
    const pt = {};
    window.__probe = {
      /** A thing on the ground where the screen is at (sx, sy). */
      drop(id, n, sx, sy) {
        const w = g.cam25.screenToGround(sx, sy, 0, pt);
        const it = { id, n, x: w.x, y: w.y, bob: 0, gone: false };
        g.ground.push(it);
        return it;
      },
      /** Where a thing on the ground is drawn. */
      at(it) { g.cam25.worldToScreen(it.x, it.y, 5, pt); return { x: pt.x, y: pt.y }; },
      slot(id) { const i = g.player.inv.findIndex((s) => s && s.itemId === id); const u = g.ui.slots[i]; return { i, x: u.x + 25, y: u.y + 25, left: u.x, top: u.y }; },
      tip() {
        const t = g.tooltips;
        return { visible: t.isVisible, alt: t.currentAlt, bounds: t.isVisible ? { ...t.bounds } : null, info: g.ui.info._t, hover: g.hover?.text ?? null };
      },
      sizes() { const c = document.querySelector('canvas'); return { dpr: g.dpr, scale: [g.scale.width, g.scale.height], canvas: [c.width, c.height] }; },
    };
  });
  return page;
};
const tip = (page) => page.evaluate(() => window.__probe.tip());
const shown = async (page, ms = 2500) => {
  try {
    await page.waitForFunction(() => window.__game.tooltips.isVisible, null, { timeout: ms });
    return true;
  } catch { return false; }
};
const r0 = (n) => Math.round(n);
const beside = (b, p) => !!b && !(p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height) && b.x + b.width <= 1280 && b.y + b.height <= 720 && b.x >= 8 && b.y >= 8;
const card = (b) => (b ? `(${r0(b.x)}, ${r0(b.y)}) ${r0(b.width)}×${r0(b.height)}` : 'none');

// ---- at device pixel ratio 1
const page = await open(1);
const things = await page.evaluate(() => {
  const p = window.__probe;
  return { a: p.drop('berries', 2, 500, 300), b: p.drop('flint', 1, 400, 250), c: p.drop('log', 3, 470, 380), edge: p.drop('flint', 1, 1236, 430) };
});
const at = {};
for (const k of Object.keys(things)) at[k] = await page.evaluate((it) => window.__probe.at(it), things[k]);

await step('a thing under the pointer is said after a short dwell, not at once', async () => {
  await page.mouse.move(at.a.x, at.a.y);
  const early = await tip(page);
  const ok = await shown(page);
  const late = await tip(page);
  check(!early.visible && ok && late.alt === 'Berries ×2 · walk over to pick up',
    'a thing under the pointer is said after a short dwell, not at once', `at once: ${early.visible ? 'shown' : 'not shown'}; after the dwell: ${late.visible ? late.alt : 'not shown'}`);
});

await step('the card sits beside the pointer, clear of the thing', async () => {
  const t = await tip(page);
  check(beside(t.bounds, at.a) && t.bounds.x > at.a.x && t.bounds.y > at.a.y,
    'the card sits beside the pointer, clear of the thing', `pointer (${r0(at.a.x)}, ${r0(at.a.y)}), card ${card(t.bounds)}`);
});

await step('the card is gone the moment the pointer leaves', async () => {
  await page.mouse.move(at.a.x + 90, at.a.y + 60);
  const t = await tip(page);
  check(!t.visible, 'the card is gone the moment the pointer leaves', `one move away: ${t.visible ? `still shown (${t.alt})` : 'not shown'}`);
});

await step('sweeping across things shows nothing on the way', async () => {
  let flashes = 0;
  const seen = [];
  for (const k of ['b', 'a', 'c', 'a', 'b']) {
    await page.mouse.move(at[k].x, at[k].y);
    await page.waitForTimeout(40);
    const t = await tip(page);
    if (t.visible) flashes++;
    seen.push(t.visible ? t.alt : '·');
  }
  check(flashes === 0, 'sweeping across things shows nothing on the way', `five stops of about 50 ms: ${seen.join(' ')}`);
});

await step('near the right edge the card flips to the left of the pointer and stays on screen', async () => {
  await page.mouse.move(at.edge.x, at.edge.y);
  const ok = await shown(page);
  const t = await tip(page);
  const b = t.bounds;
  check(ok && beside(b, at.edge) && b.x < at.edge.x && b.x + b.width <= 1280 - 8,
    'near the right edge the card flips to the left of the pointer and stays on screen', `pointer (${r0(at.edge.x)}, ${r0(at.edge.y)}), card ${card(b)}`);
});

await step("a pack slot's card sits against the slot, above it", async () => {
  await page.evaluate(() => window.__game.debug.give('berries', 2));
  const s = await page.evaluate(() => window.__probe.slot('berries'));
  await page.mouse.move(s.x, s.y);
  const ok = await shown(page);
  const t = await tip(page);
  const b = t.bounds;
  // The card is a list: the thing on top, then one line for each thing a click does (27 px a line, four lines).
  const lines = b ? Math.round((b.height - 22 - 40 - 10) / 27) : 0;
  check(ok && /Berries ×2/.test(t.alt) && /left-click: use/.test(t.alt) && /Shift\+right-click: drop half/.test(t.alt) && b.y + b.height <= s.top && b.x < s.left + 50 && b.x + b.width > s.left && lines === 4,
    "a pack slot's card sits against the slot, above it, one line per thing a click does", `slot ${s.i} at (${s.left}, ${s.top}): ${t.alt} — card ${card(b)}, ${lines} lines`);
  fs.mkdirSync('out/dbg', { recursive: true });
  await page.screenshot({ path: 'out/dbg/tooltip-slot.png', clip: { x: Math.max(0, s.left - 80), y: Math.max(0, s.top - 170), width: 480, height: 240 } });
});

await step('a click puts the card away at once', async () => {
  const s = await page.evaluate(() => window.__probe.slot('berries'));
  await page.mouse.move(s.x + 3, s.y + 2);
  await shown(page);
  await page.mouse.down();
  const t = await tip(page);
  await page.mouse.up();
  check(!t.visible, 'a click puts the card away at once', `button down: ${t.visible ? 'still shown' : 'not shown'}`);
});

await step('a dialog puts the tooltip away', async () => {
  await page.mouse.move(at.a.x, at.a.y);
  const was = await shown(page);
  await page.evaluate(() => window.__game.pause());
  await page.waitForTimeout(350);
  const t = await tip(page);
  await page.evaluate(() => window.__game.resume());
  check(was && !t.visible, 'a dialog puts the tooltip away', `over a thing: ${was ? 'shown' : 'not shown'}; with the pause dialog open: ${t.visible ? 'still shown' : 'not shown'}`);
});

await step('placing stays on the info line and has no tooltip', async () => {
  await page.evaluate(() => { window.__game.placing = 'campfire'; });
  await page.mouse.move(at.c.x + 120, at.c.y + 40);
  await page.waitForTimeout(350);
  const t = await tip(page);
  await page.evaluate(() => { window.__game.placing = null; });
  check(!t.visible && /Click to place the Campfire/.test(t.info), 'placing stays on the info line and has no tooltip', `tooltip ${t.visible ? 'shown' : 'not shown'}; line: ${t.info}`);
});

await step('the scene digest carries the tooltip', async () => {
  await page.mouse.move(at.a.x, at.a.y);
  await shown(page);
  const d = await page.evaluate(() => {
    const g = window.__game;
    g.showDigest = true;
    g.refreshDigest();
    const s = document.getElementById('digest')?.textContent ?? '';
    g.showDigest = false;
    return s;
  });
  const i = d.indexOf('tooltip');
  check(/"role": "tooltip"/.test(d) && /"tooltipVisible": true/.test(d) && /Berries ×2 · walk over to pick up/.test(d), 'the scene digest carries the tooltip', i > 0 ? `…${d.slice(Math.max(0, i - 60), i + 150).replace(/\s+/g, ' ')}…` : 'no digest on the page');
});
await step('water under a rod in hand is said too', async () => {
  // No thing is under the pointer there: the hint is the water's own. He is stood on the nearest shore, as the
  // fishing probe does, and the pointer goes to the nearest water that has nothing in front of it.
  const shore = await page.evaluate(() => {
    const g = window.__game;
    const T = 40;
    const p = g.player;
    g.debug.give('rod', 1);
    g.useSlot(p.inv.findIndex((s) => s && s.itemId === 'rod'));
    const ptx = Math.floor(p.x / T);
    const pty = Math.floor(p.y / T);
    for (let r = 1; r <= 40; r++) {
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
            if (g.world.isLand(cx + dx * T, cy + dy * T) || g.world.isLand(cx + dx * 100, cy + dy * 100) || g.world.isLand(cx + dx * 140, cy + dy * 140)) continue;
            g.debug.teleport(cx, cy);
            return { x: cx, y: cy };
          }
        }
      }
    }
    return null;
  });
  if (!shore) throw new Error('no shore near the spawn');
  await page.waitForTimeout(700); // the camera comes to him
  const w = await page.evaluate(() => {
    const g = window.__game;
    const pt = {};
    for (let r = 40; r < 560; r += 20) {
      for (let a = 0; a < 6.28; a += 0.2) {
        const sx = 640 + Math.cos(a) * r;
        const sy = 360 + Math.sin(a) * r * 0.42;
        if (sx < 320 || sy > 600) continue; // clear of the crafting panel and the pack
        const q = g.cam25.screenToGround(sx, sy, 0, pt);
        if (!g.world.isLand(q.x, q.y) && !g.pickAt(sx, sy)) return { x: sx, y: sy };
      }
    }
    return null;
  });
  if (!w) throw new Error('no water on screen');
  await page.mouse.move(w.x, w.y);
  const ok = await shown(page);
  const t = await tip(page);
  check(ok && t.alt === 'Click the water to cast' && beside(t.bounds, w),
    'water under a rod in hand is said too', `pointer (${r0(w.x)}, ${r0(w.y)}): ${t.visible ? t.alt : 'not shown'}`);
});

await page.close();

// ---- at device pixel ratio 2: the engine's own listener, in game pixels
const page2 = await open(2);
const sizes = await page2.evaluate(() => window.__probe.sizes());
const two = await page2.evaluate(() => window.__probe.drop('berries', 2, 500, 300));
const at2 = await page2.evaluate((it) => window.__probe.at(it), two);

await step('at device pixel ratio 2 the card is where the pointer is', async () => {
  await page2.mouse.move(at2.x, at2.y);
  const ok = await shown(page2);
  const t = await tip(page2);
  check(ok && t.alt === 'Berries ×2 · walk over to pick up' && beside(t.bounds, at2) && t.bounds.x > at2.x && t.bounds.y > at2.y,
    'at device pixel ratio 2 the card is where the pointer is', `pointer (${r0(at2.x)}, ${r0(at2.y)}), card ${card(t.bounds)}; dpr ${sizes.dpr}, scale ${sizes.scale.join('×')}, canvas ${sizes.canvas.join('×')}`);
});

await step('at device pixel ratio 2 a card near the right edge stays on screen', async () => {
  const edge = await page2.evaluate(() => window.__probe.drop('flint', 1, 1236, 430));
  const p = await page2.evaluate((it) => window.__probe.at(it), edge);
  await page2.mouse.move(p.x, p.y);
  const ok = await shown(page2);
  const t = await tip(page2);
  const b = t.bounds;
  check(ok && beside(b, p) && b.x < p.x && b.x + b.width <= 1280 - 8,
    'at device pixel ratio 2 a card near the right edge stays on screen', `pointer (${r0(p.x)}, ${r0(p.y)}), card ${card(b)}`);
});

await step('at device pixel ratio 2 a pack slot on the right keeps its card on screen', async () => {
  // The tenth slot: its card is wider than the slots left of it, so it has to be right-aligned with the slot.
  await page2.evaluate(() => { const g = window.__game; g.player.inv[9] = { itemId: 'flint', count: 3 }; });
  const s = await page2.evaluate(() => window.__probe.slot('flint'));
  await page2.mouse.move(s.x, s.y);
  const ok = await shown(page2);
  const t = await tip(page2);
  const b = t.bounds;
  check(ok && /Flint ×3/.test(t.alt) && beside(b, s) && b.y + b.height <= s.top && b.x + b.width <= 1280 - 8,
    'at device pixel ratio 2 a pack slot on the right keeps its card on screen', `slot ${s.i} at (${s.left}, ${s.top}), card ${card(b)}`);
});

await step("the engine's own listener alone finds the card at device pixel ratio 2", async () => {
  // The game's own pointer feed is silenced for this move; the card still comes, so it is the layer's own listener,
  // in game pixels, that found it (0.27.0 fed that listener canvas pixels, and it found nothing at this ratio).
  await page2.mouse.move(at2.x + 200, at2.y + 120);
  await page2.evaluate(() => {
    const g = window.__game;
    const real = g.onPointerMove.bind(g);
    window.__onPointerMove = real;
    g.onPointerMove = (p) => { const t = g.tooltips; const sp = t.setPointer; t.setPointer = () => {}; try { real(p); } finally { t.setPointer = sp; } };
  });
  await page2.mouse.move(at2.x, at2.y);
  const ok = await shown(page2);
  const t = await tip(page2);
  await page2.evaluate(() => { window.__game.onPointerMove = window.__onPointerMove; });
  check(ok && t.alt === 'Berries ×2 · walk over to pick up' && beside(t.bounds, at2),
    "the engine's own listener alone finds the card at device pixel ratio 2", `pointer (${r0(at2.x)}, ${r0(at2.y)}) in game pixels; with the game's own feed silenced: ${t.visible ? t.alt : 'not shown'}`);
});
await page2.close();

await browser.close();
for (const p of problems) console.log(`PAGE ERROR  ${p}`);
const failed = results.filter((r) => !r).length + problems.length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
