// Probe for the click marker (2026-12-05): a click on open ground, a tree, a wall or a dropped item leaves a ring on
// the ground at the thing it is about; the ring ages with the game clock and is gone after CLICK_MARK seconds; it
// is drawn; placing a building and a right-click leave none.
// Usage: node tools/dbg/click-check.mjs [--html other-build.html]   (after node build.mjs)
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
// Every check starts from a new run: a save left by the one before would be continued at start-up.
await page.addInitScript(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
const url = pathToFileURL(html).href + '?autostart=1&lang=en';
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
  // Real time passes between the scripted steps; stop it from advancing the world (the engine's simulate-only tick
  // does the advancing), and add the helpers the script drives the game with.
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    g.ui.showCraft = false;
    g.nightSpawned = 999; // no wave
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    const p = g.player;
    const T = 40;
    window.__probe = {
      /** The screen point over world (x, y, z). */
      screen: (x, y, z = 0) => { const pt = g.cam25.worldToScreen(x, y, z, g.tmp2); return { x: pt.x, y: pt.y }; },
      /** Press a button at the screen point over world (x, y, z), through the game's own handler. */
      press(x, y, z = 0, button = 0) {
        const pt = g.cam25.worldToScreen(x, y, z, g.tmp2);
        g.onPointerDown({ x: pt.x * g.dpr, y: pt.y * g.dpr, button, event: { pointerType: 'mouse' } });
        g.onPointerUp();
        return this.mark();
      },
      mark: () => (g.clickMark ? { x: g.clickMark.x, y: g.clickMark.y, t: g.clickMark.t } : null),
      order: () => (p.order ? p.order.kind : null),
      /** A spot of open ground `r` px from the survivor that a click finds nothing on: { x, y }. */
      free(r = 90) {
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * 6.283;
          const x = p.x + Math.cos(a) * r;
          const y = p.y + Math.sin(a) * r;
          if (!g.world.isLand(x, y)) continue;
          const pt = g.cam25.worldToScreen(x, y, 0, g.tmp2);
          if (pt.x < 200 || pt.x > 1080 || pt.y < 120 || pt.y > 600 || g.pickAt(pt.x, pt.y)) continue;
          return { x, y };
        }
        return null;
      },
      /** A standing tree within 300 px of the survivor, with the ground point under the middle of its trunk. */
      tree() {
        for (const n of g.nodes) {
          if (n.gone || n.def.tool !== 'axe' || Math.hypot(n.x - p.x, n.y - p.y) > 300 || Math.hypot(n.x - p.x, n.y - p.y) < 70) continue;
          const pt = g.cam25.worldToScreen(n.x, n.y, 16, g.tmp2);
          const hit = g.pickAt(pt.x, pt.y);
          if (!hit || hit.kind !== 'node' || hit.node !== n) continue;
          const ground = g.cam25.screenToGround(pt.x, pt.y, 0, g.tmp2);
          return { x: n.x, y: n.y, ground: { x: ground.x, y: ground.y } };
        }
        return null;
      },
      wall() {
        const tx = Math.floor((p.x + 60) / T);
        const ty = Math.floor(p.y / T);
        if (g.whyNot('wall', tx, ty)) return null;
        g.debug.build('wall', (tx + 0.5) * T, (ty + 0.5) * T);
        const s = g.structures[g.structures.length - 1];
        return { x: s.x, y: s.y };
      },
      drop() {
        const at = this.free(70);
        if (!at) return null;
        g.dropItem('twigs', 1, at.x, at.y);
        const it = g.ground[g.ground.length - 1];
        return { x: it.x, y: it.y };
      },
      placing(on) {
        if (!on) { g.placing = null; return false; }
        g.debug.give('wall', 1);
        g.useSlot(p.inv.findIndex((s) => s && s.itemId === 'wall'));
        return g.placing === 'wall';
      },
    };
  });
};
const ff = (seconds) => page.evaluate((s) => { window.__ff = true; try { window.__game.debug.ff(s); } finally { window.__ff = false; } }, seconds);
const call = (fn, ...args) => page.evaluate(([name, a]) => window.__probe[name](...a), [fn, args]);
const near = (m, at, tol = 0.6) => !!m && Math.abs(m.x - at.x) <= tol && Math.abs(m.y - at.y) <= tol;
const shown = (m) => (m ? `(${m.x.toFixed(1)}, ${m.y.toFixed(1)})` : 'no mark');

await step('a click on open ground marks the spot', async () => {
  await open();
  const at = await call('free');
  if (!at) throw new Error('no open ground to click');
  const m = await call('press', at.x, at.y);
  const order = await call('order');
  check(near(m, at) && m.t === 0 && order === 'move',
    'a click on open ground marks the spot',
    `clicked (${at.x.toFixed(1)}, ${at.y.toFixed(1)}): mark at ${shown(m)}, order ${order}`);
});

await step('the ring ages with the clock and is gone after 0.55 s', async () => {
  await open();
  const at = await call('free');
  await call('press', at.x, at.y);
  await ff(0.3);
  const mid = await call('mark');
  await ff(0.3);
  const end = await call('mark');
  check(mid && Math.abs(mid.t - 0.3) < 0.02 && end === null,
    'the ring ages with the clock and is gone after 0.55 s',
    `0.3 s after the click: ${mid ? `t = ${mid.t.toFixed(3)}` : 'no mark'}; 0.6 s after: ${shown(end)}`);
});

await step('a click on a tree marks its foot, not the ground behind it', async () => {
  await open();
  await page.evaluate(() => window.__game.debug.give('axe', 1)); // a tree is only worked with an axe: the click must give the order
  const tree = await call('tree');
  if (!tree) throw new Error('no tree in reach');
  const m = await call('press', tree.x, tree.y, 16);
  const order = await call('order');
  const behind = Math.hypot(tree.ground.x - tree.x, tree.ground.y - tree.y);
  check(near(m, tree) && order === 'node' && behind > 5,
    'a click on a tree marks its foot, not the ground behind it',
    `the middle of the trunk is over ground ${behind.toFixed(0)} px behind the tree; mark at ${shown(m)}, the tree at (${tree.x.toFixed(1)}, ${tree.y.toFixed(1)}), order ${order}`);
});

await step('a click on a wall or on a dropped item marks it', async () => {
  await open();
  const wall = await call('wall');
  if (!wall) throw new Error('no room for a wall');
  const mw = await call('press', wall.x, wall.y, 12);
  const ow = await call('order');
  const item = await call('drop');
  if (!item) throw new Error('no room to drop an item');
  const mi = await call('press', item.x, item.y, 5);
  const oi = await call('order');
  check(near(mw, wall) && ow === 'struct' && near(mi, item) && oi === 'item',
    'a click on a wall or on a dropped item marks it',
    `wall at (${wall.x.toFixed(1)}, ${wall.y.toFixed(1)}): mark ${shown(mw)}, order ${ow}; item at (${item.x.toFixed(1)}, ${item.y.toFixed(1)}): mark ${shown(mi)}, order ${oi}`);
});

await step('placing a building and a right-click leave no mark', async () => {
  await open();
  const at = await call('free');
  const on = await call('placing', true);
  const placed = await call('press', at.x, at.y);
  const built = await page.evaluate(() => window.__game.structures.length);
  await call('placing', false);
  const right = await call('press', at.x, at.y, 0, 2);
  check(on && placed === null && built === 1 && right === null,
    'placing a building and a right-click leave no mark',
    `with a wall in hand the click built it (${built} structure) and left ${shown(placed)}; a right-click left ${shown(right)}`);
});

await step('the ring is drawn where the click landed', async () => {
  await open();
  const at = await call('free');
  if (!at) throw new Error('no open ground to click');
  const pt = await call('screen', at.x, at.y);
  const clip = { x: Math.round(pt.x - 60), y: Math.round(pt.y - 40), width: 120, height: 80 };
  const read = async () => {
    const buf = await page.screenshot({ clip });
    const img = await loadImage(buf);
    const cv = createCanvas(img.width, img.height);
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, img.width, img.height);
  };
  // The ring is cream (0xfff2c0 at 0.9 over the ground): counted by colour, so that nothing else that moves in the
  // box (a bouncing marker, a swaying plant) can be taken for it.
  const cream = (img) => {
    let n = 0;
    for (let i = 0; i < img.data.length; i += 4) {
      const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
      if (r > 225 && g > 215 && b > 150 && b < 215) n++;
    }
    return n;
  };
  await page.waitForTimeout(300);
  const before = await read();
  const m = await call('press', at.x, at.y);
  await page.waitForTimeout(300); // two frames at least; the game clock stands still, so the ring is at its first size
  const after = await read();
  const gain = cream(after) - cream(before);
  check(near(m, at) && gain > 40,
    'the ring is drawn where the click landed',
    `${gain} more pixels in the ring's colour in the 120×80 box round the click (at least 40 expected of a ring)`);
});

await browser.close();
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
if (problems.length) console.log('page errors:', problems.join(' | '));
process.exit(failed || problems.length ? 1 : 0);
