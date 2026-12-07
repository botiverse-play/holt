// Probe for the default landscape layout (2026-12-05): the game is landscape. A touch screen held upright gets the
// stage turned a quarter, so that the game fills the screen sideways, and a tap lands where it is seen; a landscape
// screen and a desktop window are letterboxed as before. There is no movement stick (2026-12-07): a finger that
// lands where it used to be and slides is a tap where it landed.
// Usage: bun tools/dbg/turn-check.mjs [--html other-build.html]   (after bun build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const url = pathToFileURL(html).href + '?autostart=1&lang=en';
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const problems = [];

const open = async (viewport, touch) => {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: touch ? 2 : 1, isMobile: touch, hasTouch: touch });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const g = window.__game;
    g.ui.showCraft = false;
    g.nightSpawned = 999;
    // Real time passes between the steps: hold the world still (the taps are what this looks at), as the other probes do.
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    const canvas = g.game.canvas;
    window.__probe = {
      /** How the stage sits in the window. */
      layout: () => {
        const r = canvas.getBoundingClientRect();
        return { turned: document.getElementById('stage').classList.contains('turned'), rect: [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10), inner: [innerWidth, innerHeight], transform: canvas.style.transform };
      },
      /** Where a point of the 1280×720 view is on screen. */
      onScreen: (lx, ly) => {
        const r = canvas.getBoundingClientRect();
        if (!document.getElementById('stage').classList.contains('turned')) return { x: r.left + (lx / 1280) * r.width, y: r.top + (ly / 720) * r.height };
        const k = r.width / 720; // turned: the rectangle is k * 720 wide and k * 1280 tall
        return { x: r.left + r.width / 2 - (ly - 360) * k, y: r.top + r.height / 2 + (lx - 640) * k };
      },
      /** A point of the view that is open ground, and the ground it stands for. */
      free: () => {
        for (const [lx, ly] of [[560, 420], [720, 420], [640, 300], [520, 330], [760, 330], [600, 470]]) {
          if (g.pickAt(lx, ly)) continue;
          const w = g.cam25.screenToGround(lx, ly, 0, g.tmp2);
          if (!g.world.isLand(w.x, w.y)) continue;
          return { lx, ly, x: w.x, y: w.y };
        }
        return null;
      },
      /** A tree whose trunk a click finds, and the view point on it. */
      tree: () => {
        for (const n of g.nodes) {
          const d = Math.hypot(n.x - g.player.x, n.y - g.player.y);
          if (n.gone || n.def.tool !== 'axe' || d > 260 || d < 60) continue;
          // The view point is kept in an object of its own: pickAt works through g.tmp2 and would overwrite it.
          const at = g.cam25.worldToScreen(n.x, n.y, 16, { x: 0, y: 0, depth: 0 });
          if (at.x < 60 || at.x > 1220 || at.y < 60 || at.y > 660) continue;
          const hit = g.pickAt(at.x, at.y);
          if (hit && hit.node === n) return { lx: at.x, ly: at.y, node: n };
        }
        return null;
      },
      /** Clear the ground round the survivor, so that a walk is not stopped by a tree. */
      clear: () => {
        for (const n of g.nodes) if (Math.hypot(n.x - g.player.x, n.y - g.player.y) < 280) g.removeNode(n);
        g.player.order = null;
        return { x: g.player.x, y: g.player.y };
      },
      /** With the finger held down, let the world run for a moment: where the survivor got to, and which way "up the view" is on the ground. */
      walk: (seconds) => {
        const before = { x: g.player.x, y: g.player.y };
        const want = g.cam25.cameraInputToWorld(0, -1, { x: 0, y: 0 });
        const l = Math.hypot(want.x, want.y) || 1;
        window.__ff = true;
        try { g.debug.ff(seconds); } finally { window.__ff = false; }
        return { before, after: { x: g.player.x, y: g.player.y }, want: { x: want.x / l, y: want.y / l }, stick: g.joystick ?? null };
      },
      order: () => {
        const o = g.player.order;
        if (!o) return null;
        // A node order: where the node that was picked stands in the view.
        const at = o.node ? g.cam25.worldToScreen(o.node.x, o.node.y, 16, { x: 0, y: 0, depth: 0 }) : null;
        return { kind: o.kind, x: o.x, y: o.y, node: o.node ?? null, lx: at ? at.x : null, ly: at ? at.y : null, mode: g.mode, modal: g.modal ? g.modal.kind : null };
      },
    };
  });
  return { page, ctx, press: async (at) => { if (touch) await page.touchscreen.tap(at.x, at.y); else await page.mouse.click(at.x, at.y); } };
};
const call = (page, fn, ...args) => page.evaluate(([name, a]) => window.__probe[name](...a), [fn, args]);
const near = (a, b, tol) => Math.abs(a.x - b.x) <= tol && Math.abs(a.y - b.y) <= tol;

for (const [name, viewport, touch, turned, box] of [
  ['a phone held upright', { width: 390, height: 844 }, true, true, [390, 693.3]],
  ['a phone held sideways', { width: 844, height: 390 }, true, false, [693.3, 390]],
  ['a desktop window', { width: 1280, height: 720 }, false, false, [1280, 720]],
]) {
  const { page, ctx, press } = await open(viewport, touch);
  const lay = await call(page, 'layout');
  check(lay.turned === turned && near({ x: lay.rect[2], y: lay.rect[3] }, { x: box[0], y: box[1] }, 0.6)
    && Math.abs(lay.rect[0] - (viewport.width - lay.rect[2]) / 2) < 0.6 && Math.abs(lay.rect[1] - (viewport.height - lay.rect[3]) / 2) < 0.6,
    `${name}: the stage is ${turned ? 'turned a quarter and fills the screen sideways' : 'letterboxed, upright'}`,
    `window ${lay.inner.join('×')}: stage ${lay.rect[2]}×${lay.rect[3]} at (${lay.rect[0]}, ${lay.rect[1]}), ${lay.transform}`);
  const free = await call(page, 'free');
  if (!free) check(false, `${name}: a tap on open ground lands there`, 'no open ground in view');
  else {
    const at = await call(page, 'onScreen', free.lx, free.ly);
    await press(at);
    const o = await call(page, 'order');
    check(!!o && o.kind === 'move' && near(o, free, 1.5),
      `${name}: a tap on open ground lands there`,
      `tapped (${at.x.toFixed(0)}, ${at.y.toFixed(0)}) on screen, view (${free.lx.toFixed(0)}, ${free.ly.toFixed(0)}): order ${o ? `${o.kind} to (${o.x.toFixed(1)}, ${o.y.toFixed(1)})` : `none (mode ${o?.mode ?? '?'}, modal ${o?.modal ?? 'none'})`}, the spot is (${free.x.toFixed(1)}, ${free.y.toFixed(1)})`);
  }
  await page.evaluate(() => window.__game.debug.give('axe', 1)); // a tree is only worked with an axe: the tap must give the order
  const tree = await call(page, 'tree');
  if (!tree) check(false, `${name}: a tap on a tree lands on it`, 'no tree in view');
  else {
    const at = await call(page, 'onScreen', tree.lx, tree.ly);
    await press(at);
    const o = await call(page, 'order');
    // Rounding a tap can pick the neighbouring tree where two canopies overlap: what must hold is that the tree
    // picked is the one under the finger, within a few pixels of the view point that was tapped.
    const off = o && o.kind === 'node' ? Math.hypot(o.lx - tree.lx, o.ly - tree.ly) : Infinity;
    check(off < 14,
      `${name}: a tap on a tree lands on it`,
      `tapped (${at.x.toFixed(0)}, ${at.y.toFixed(0)}) on screen, view (${tree.lx.toFixed(0)}, ${tree.ly.toFixed(0)}): order ${o ? o.kind : 'none'}${o?.kind === 'node' ? `, the picked tree's trunk is ${off.toFixed(1)} px from the tap in the view${o.node === tree.node ? ' (the very tree)' : ''}` : ''}`);
  }
  if (touch) {
    // No movement stick: a finger that lands where the stick used to be (the left half of the view, clear of the
    // panels) and slides is a tap where it landed — the survivor walks to that spot, not the way the finger slid.
    await call(page, 'clear');
    const from = await call(page, 'onScreen', 352, 378);
    const to = await call(page, 'onScreen', 352, 290);
    const spot = await page.evaluate(() => { const w = window.__game.cam25.screenToGround(352, 378, 0, { x: 0, y: 0, depth: 0 }); return { x: w.x, y: w.y }; });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from.x, y: from.y, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: to.x, y: to.y, id: 1 }] });
    await page.waitForTimeout(150);
    const r = await call(page, 'walk', 0.8);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const dx = r.after.x - r.before.x;
    const dy = r.after.y - r.before.y;
    const gone = Math.hypot(dx, dy);
    const l = Math.hypot(spot.x - r.before.x, spot.y - r.before.y) || 1;
    const cos = gone ? (dx * (spot.x - r.before.x) + dy * (spot.y - r.before.y)) / (gone * l) : 0;
    const o = await call(page, 'order');
    check(r.stick === null && gone > 40 && cos > 0.9 && !!o && o.kind === 'move' && Math.hypot(o.x - spot.x, o.y - spot.y) < 2,
      `${name}: no movement stick — a finger in its old zone walks the survivor to where it landed`,
      `finger from (${from.x.toFixed(0)}, ${from.y.toFixed(0)}) to (${to.x.toFixed(0)}, ${to.y.toFixed(0)}) on screen: no stick (${r.stick}); in 0.8 s he went ${gone.toFixed(0)} px, ${(Math.acos(Math.min(1, cos)) * 180 / Math.PI).toFixed(0)}° off the spot the finger landed on (${spot.x.toFixed(0)}, ${spot.y.toFixed(0)}); the order is ${o ? `${o.kind} to (${o.x.toFixed(1)}, ${o.y.toFixed(1)})` : 'none'}`);
  }
  if (turned) await page.screenshot({ path: path.resolve('out/dbg/turn-upright.png') });
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
process.exit(failed || problems.length ? 1 : 0);
