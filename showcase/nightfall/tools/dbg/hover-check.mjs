// Probe for the hover highlight (2026-12-07): whatever the pointer is on and can click lights up at once — a dialog's
// button with a ring and a lighter wash, a button of the HUD with a ring. The ring is gone the moment the pointer
// leaves the button; it is gone when the pointer leaves the page; a finger gets none; a click on a lit button still
// does what the button does; the settings rows light up one by one; in play a pack slot and a crafting row light up,
// the ground does not; and the gamepad's pointer gets the same ring as the mouse, until the mouse takes the screen.
// Usage: bun tools/dbg/hover-check.mjs [--html other-build.html]   (after bun build.mjs)
import { chromium } from 'playwright-core';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = process.argv.includes('--html') ? path.resolve(process.argv[process.argv.indexOf('--html') + 1]) : path.resolve('dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const base = pathToFileURL(html).href;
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

const open = async (query) => {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* storage unavailable */ } });
  // A controller the probe can switch on: the game reads navigator.getGamepads() every frame.
  await page.addInitScript(() => {
    const pad = { id: 'probe pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    window.__padOn = false;
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => (window.__padOn ? [pad] : []) });
  });
  await page.goto(base + query);
  // (With autostart the title never shows: there the first frames of the run are what there is to wait for.)
  await page.waitForFunction(() => window.__game && window.__game.ui && (window.__game.modal?.kind === 'title' || window.__game.mode === 'play'));
  await page.waitForTimeout(1600); // the dialog has dropped in and settled
  await page.evaluate(() => {
    const g = window.__game;
    g.nightSpawned = 999; // no wave
    g.hurtPlayer = () => {};
    window.__probe = {
      buttons: () => (g.modal?.buttons ?? []).map((b) => ({ x: b.x, y: b.y, w: b.w, h: b.h })),
      lit: () => (g.ui.lit ? { x: g.ui.lit.x, y: g.ui.lit.y, w: g.ui.lit.w, h: g.ui.lit.h, slot: g.ui.lit.slot } : null),
      kind: () => g.modal?.kind ?? null,
      out() { g.input.emit('gameout'); },
      touch(x, y) { g.onPointerMove({ x, y, event: { pointerType: 'touch' } }); },
    };
  });
  return page;
};
const frames = (page, n = 3) => page.evaluate((count) => new Promise((done) => {
  const tick = () => (count-- > 0 ? requestAnimationFrame(tick) : done());
  tick();
}), n);
const same = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
const show = (b) => (b ? `${b.w}×${b.h} at ${Math.round(b.x)},${Math.round(b.y)}` : 'nothing');

/** The page's pixels in a box, read from a screenshot of it. */
const pixels = async (page, clip) => {
  const buf = await page.screenshot({ clip });
  const img = await loadImage(buf);
  const cv = createCanvas(img.width, img.height);
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height);
};
/** How much of the ring's yellow (0xffe066) is on the left edge of a button, and how bright the inside is. */
const look = async (page, b) => {
  const clip = { x: Math.round(b.x - 8), y: Math.round(b.y - 8), width: Math.round(b.w + 16), height: Math.round(b.h + 16) };
  const img = await pixels(page, clip);
  let yellow = 0;
  for (let y = 8 + 6; y < 8 + b.h - 6; y++) for (let x = 4; x < 9; x++) {
    const i = (y * img.width + x) * 4;
    if (Math.abs(img.data[i] - 255) < 40 && Math.abs(img.data[i + 1] - 224) < 40 && Math.abs(img.data[i + 2] - 102) < 50) yellow++;
  }
  // the top-left corner inside the border: above the label, so only the button's own colour is there
  let sum = 0;
  let n = 0;
  for (let y = 8 + 4; y < 8 + 8; y++) for (let x = 8 + 8; x < 8 + 40; x++) {
    const i = (y * img.width + x) * 4;
    sum += img.data[i] + img.data[i + 1] + img.data[i + 2];
    n += 3;
  }
  return { yellow, inside: sum / n };
};

// ---------------------------------------------------------------------------------------------- the main menu
let page = await open('?lang=en');
await step('a menu button under the mouse is ringed and washed lighter', async () => {
  const bs = await page.evaluate(() => window.__probe.buttons());
  const b = bs[4]; // Settings
  const before = await look(page, b);
  await page.mouse.move(b.x + b.w / 2, b.y + b.h / 2);
  await frames(page);
  const lit = await page.evaluate(() => window.__probe.lit());
  const after = await look(page, b);
  check(same(lit, b) && after.yellow > 20 && after.inside - before.inside > 6 && before.yellow === 0,
    'a menu button under the mouse is ringed and washed lighter',
    `${bs.length} buttons; lit ${show(lit)}; ring pixels ${before.yellow} → ${after.yellow}; inside brightness ${before.inside.toFixed(0)} → ${after.inside.toFixed(0)}`);
  fs.mkdirSync('out/dbg', { recursive: true });
  await page.screenshot({ path: 'out/dbg/hover-title.png' });
});

await step('the ring is gone the moment the pointer is off the button', async () => {
  const bs = await page.evaluate(() => window.__probe.buttons());
  const b = bs[4];
  await page.mouse.move(b.x + b.w + 6, b.y + b.h / 2); // the gap between the two columns
  await frames(page);
  const lit = await page.evaluate(() => window.__probe.lit());
  const gap = await look(page, b);
  await page.mouse.move(bs[5].x + bs[5].w / 2, bs[5].y + bs[5].h / 2); // the button beside it
  await frames(page);
  const next = await page.evaluate(() => window.__probe.lit());
  const onNext = await look(page, bs[5]);
  check(lit === null && gap.yellow === 0 && same(next, bs[5]) && onNext.yellow > 20,
    'the ring is gone the moment the pointer is off the button',
    `in the gap: ${show(lit)}, ring pixels ${gap.yellow}; on the next button: ${show(next)}, ring pixels ${onNext.yellow}`);
});

await step('the pointer leaving the page takes the ring with it', async () => {
  const bs = await page.evaluate(() => window.__probe.buttons());
  const b = bs[5];
  await page.evaluate(() => window.__probe.out());
  await frames(page);
  const lit = await page.evaluate(() => window.__probe.lit());
  const after = await look(page, b);
  await page.mouse.move(b.x + 20, b.y + b.h / 2);
  await frames(page);
  const back = await page.evaluate(() => window.__probe.lit());
  check(lit === null && after.yellow === 0 && same(back, b), 'the pointer leaving the page takes the ring with it',
    `after gameout: ${show(lit)}, ring pixels ${after.yellow}; back on the button: ${show(back)}`);
});

await step('a finger gets no ring', async () => {
  const bs = await page.evaluate(() => window.__probe.buttons());
  const b = bs[5];
  await page.evaluate((q) => window.__probe.touch(q.x, q.y), { x: b.x + b.w / 2, y: b.y + b.h / 2 });
  await frames(page);
  const lit = await page.evaluate(() => window.__probe.lit());
  const after = await look(page, b);
  await page.mouse.move(b.x + b.w / 2, b.y + b.h / 2);
  await frames(page);
  const back = await page.evaluate(() => window.__probe.lit());
  check(lit === null && after.yellow === 0 && same(back, b), 'a finger gets no ring',
    `after a touch: ${show(lit)}, ring pixels ${after.yellow}; the mouse again: ${show(back)}`);
});

await step('a click on a lit button does what the button does, and the settings rows light up one by one', async () => {
  const bs = await page.evaluate(() => window.__probe.buttons());
  const b = bs[4];
  await page.mouse.move(b.x + b.w / 2, b.y + b.h / 2);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForFunction(() => window.__probe.kind() === 'settings');
  await page.waitForTimeout(700);
  const rows = await page.evaluate(() => window.__probe.buttons());
  const seen = [];
  for (let i = 0; i < rows.length; i++) {
    await page.mouse.move(rows[i].x + rows[i].w / 2, rows[i].y + rows[i].h / 2);
    await frames(page, 2);
    seen.push(same(await page.evaluate(() => window.__probe.lit()), rows[i]));
  }
  const last = rows[rows.length - 1];
  const ring = await look(page, last);
  check(seen.every(Boolean) && ring.yellow > 10, 'a click on a lit button does what the button does, and the settings rows light up one by one',
    `settings opened; ${seen.filter(Boolean).length} of ${rows.length} rows lit as the pointer went down them; ring pixels on the last ${ring.yellow}`);
});
await page.close();

// ---------------------------------------------------------------------------------------------- in play
page = await open('?autostart=1&lang=en');
await page.waitForFunction(() => window.__game.mode === 'play' && !window.__game.modal);
await page.evaluate(() => {
  const g = window.__game;
  g.nightSpawned = 999;
  for (const n of g.nodes) if (Math.hypot(n.x - g.player.x, n.y - g.player.y) < 340) g.removeNode(n);
  for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
  g.hurtPlayer = () => {};
  window.__probe.at = () => {
    const slot = g.ui.slots[0];
    const row = g.ui.rows[0];
    const rowR = g.ui.regions.find((q) => q.onClick && q.x > 8 && q.x < 300 && q.w > 200 && q.h < 60);
    return { slot: { x: slot.x, y: slot.y, w: 50, h: 50 }, row: rowR ? { x: rowR.x, y: rowR.y, w: rowR.w, h: rowR.h } : null, rowOk: !!row && !!rowR };
  };
});
await step('in play a pack slot and a crafting row are ringed, the ground is not', async () => {
  const at = await page.evaluate(() => window.__probe.at());
  await page.mouse.move(at.slot.x + 25, at.slot.y + 25);
  await frames(page);
  const onSlot = await page.evaluate(() => window.__probe.lit());
  const slotRing = await look(page, at.slot);
  await page.mouse.move(at.row.x + at.row.w / 2, at.row.y + at.row.h / 2);
  await frames(page);
  const onRow = await page.evaluate(() => window.__probe.lit());
  await page.mouse.move(640, 300);
  await frames(page);
  const onGround = await page.evaluate(() => window.__probe.lit());
  await page.mouse.move(at.slot.x + 25, at.slot.y + 25);
  await frames(page);
  fs.mkdirSync('out/dbg', { recursive: true });
  await page.screenshot({ path: 'out/dbg/hover-play.png' });
  check(same(onSlot, at.slot) && slotRing.yellow > 10 && same(onRow, at.row) && onGround === null,
    'in play a pack slot and a crafting row are ringed, the ground is not',
    `slot: ${show(onSlot)} (ring pixels ${slotRing.yellow}); row: ${show(onRow)}; ground: ${show(onGround)}`);
});

await step("the gamepad's pointer gets the same ring, until the mouse takes the screen", async () => {
  const at = await page.evaluate(() => window.__probe.at());
  // The pad is plugged in and its pointer is on screen, over the crafting row.
  await page.evaluate((q) => {
    window.__padOn = true;
    const g = window.__game;
    g.pad.cursor.visible = true;
    g.pad.cursor.x = q.x;
    g.pad.cursor.y = q.y;
  }, { x: at.row.x + at.row.w / 2, y: at.row.y + at.row.h / 2 });
  await frames(page, 4);
  const byPad = await page.evaluate(() => window.__probe.lit());
  await page.mouse.move(at.slot.x + 25, at.slot.y + 25);
  await frames(page);
  const byMouse = await page.evaluate(() => window.__probe.lit());
  const padOff = await page.evaluate(() => window.__game.pad.active);
  check(same(byPad, at.row) && same(byMouse, at.slot) && padOff === false, "the gamepad's pointer gets the same ring, until the mouse takes the screen",
    `pad on the row: ${show(byPad)}; the mouse on the slot: ${show(byMouse)}; pad active afterwards: ${padOff}`);
});
await page.close();

await browser.close();
check(problems.length === 0, 'no page errors', problems.length ? problems.slice(0, 3).join(' | ') : 'none');
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
