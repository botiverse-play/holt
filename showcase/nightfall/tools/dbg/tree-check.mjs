// Probe for per-blow damage frames and stumps (2026-12-07): a tree, a boulder and a vein of ore show every blow —
// one frame per blow, each visibly different from the one before — until they are gone (a tree leaves its stump).
// A half-chopped tree is still half-chopped after a reload. A stump stays where it is without an axe, is cleared
// with one, leaves the ground free, and nothing grows back there.
// Usage: bun tools/dbg/tree-check.mjs [--html other-build.html]   (after bun build.mjs)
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

/** A fresh run with nothing that can hurt the survivor, and the probe's helpers. */
const open = async () => {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  // Storage is wiped on every load, except a load whose URL says `keep=1` (the step that loads a saved run again).
  // The mark travels in the URL and not in sessionStorage: on a busy machine a reload can land on a document whose
  // sessionStorage is still empty (the browser has not handed the tab's storage to it yet), and the save was then
  // wiped by the very script that meant to keep it.
  await page.addInitScript(() => { try { if (!/[?&]keep=1(&|$)/.test(location.search)) localStorage.clear(); } catch { /* storage unavailable */ } });
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const g = window.__game;
    g.nightSpawned = 999; // no wave
    for (let s = g.zworld.count - 1; s >= 0; s--) if (g.zstat.mode[s] < 4) g.killMob(s, true);
    g.hurtPlayer = () => {};
    const pt = {};
    window.__probe = {
      /** The nearest standing thing of a kind, with where it is on screen. */
      find: (type) => {
        const n = g.debug.nearestNode(type);
        if (!n) return null;
        g.cam25.worldToScreen(n.x, n.y, 0, pt);
        return { x: n.x, y: n.y, tx: n.tx, ty: n.ty, hp: n.hp, max: n.def.hp, variant: n.variant, frame: g.nodeFrame(n), sx: pt.x, sy: pt.y };
      },
      /** One blow, and what the thing looks like afterwards. */
      strike: (type) => {
        const n = g.debug.nearestNode(type);
        g.strikeNode(n);
        return { hp: n.hp, empty: !!n.empty, gone: !!n.gone, frame: g.nodeFrame(n), inAtlas: !!g.atlas.frames[g.nodeFrame(n)] };
      },
      frames: (name) => !!g.atlas.frames[name],
      /** Stand at the foot of the nearest thing of a kind that is still there (standing, or its stump). */
      standBy: (type) => {
        const n = g.nodes.filter((q) => q.type === type && !q.gone).sort((a, b) => Math.hypot(a.x - g.player.x, a.y - g.player.y) - Math.hypot(b.x - g.player.x, b.y - g.player.y))[0];
        if (!n) return false;
        g.player.x = n.x;
        g.player.y = n.y + 34;
        g.player.path = null;
        return true;
      },
      at: (type) => {
        const grid = Math.round(Math.sqrt(g.world.occupied.length));
        const n = g.nodes.find((q) => !q.gone && q.type === type && (q.empty || q.hp < q.def.hp));
        if (!n) return null;
        g.cam25.worldToScreen(n.x, n.y, 0, pt);
        return { x: n.x, y: n.y, sx: pt.x, sy: pt.y, frame: g.nodeFrame(n), empty: !!n.empty, gone: !!n.gone, hp: n.hp, tx: n.tx, ty: n.ty, occupied: g.world.occupied[n.ty * grid + n.tx] };
      },
      click: (sx, sy) => g.onPointerDown({ x: sx * g.dpr, y: sy * g.dpr, button: 0, event: { pointerType: 'mouse' } }),
      give: (id, n = 1) => g.debug.give(id, n),
      /** Put the tool of a kind in hand, if the pack holds one; says what is in hand. */
      hold: (id) => {
        const i = g.player.inv.findIndex((q) => q && q.itemId === id);
        if (i >= 0 && g.player.hand !== i) g.useSlot(i);
        return g.handTool()?.kind ?? null;
      },
      order: () => g.player.order?.kind ?? null,
      count: (type) => g.nodes.filter((n) => n.type === type && !n.gone).length,
    };
  });
  return page;
};
const P = (page, fn, arg) => page.evaluate(fn, arg);

/** The page's pixels in a box round a thing on screen, as a list of colours. */
const shot = async (page, at) => {
  const clip = { x: Math.max(0, Math.round(at.sx - 90)), y: Math.max(0, Math.round(at.sy - 190)), width: 180, height: 210 };
  const img = await loadImage(await page.screenshot({ clip }));
  const cv = createCanvas(img.width, img.height);
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, img.width, img.height).data;
  const out = [];
  for (let i = 0; i < d.length; i += 4) out.push((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
  return out;
};
/** How many of the pixels differ between two shots. */
const differs = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
};

/** Strike the nearest thing of a kind until it is gone; returns what each blow left. */
const chop = async (page, type) => {
  const first = await P(page, (t) => window.__probe.find(t), type);
  if (!first) throw new Error(`no ${type} near the survivor`);
  await P(page, (t) => window.__probe.standBy(t), type);
  await page.waitForTimeout(1200); // the camera has come to him, and the glade is still
  const here = await P(page, (t) => window.__probe.find(t), type); // where it is on screen now
  const seen = [{ ...first, changed: 0 }];
  let prev = await shot(page, here);
  for (let i = 0; i < first.max; i++) {
    const r = await P(page, (t) => window.__probe.strike(t), type);
    await page.waitForTimeout(1000); // chips and dust have settled
    const at = await P(page, (t) => window.__probe.at(t), type);
    const now = await shot(page, at ?? here); // gone: the place where it stood
    seen.push({ ...r, changed: differs(prev, now) });
    prev = now;
  }
  return seen;
};

let page = await open();
await step('every blow on a broadleaf tree shows a new frame, and the last leaves a stump', async () => {
  const seen = await chop(page, 'tree_a');
  const frames = seen.map((s) => s.frame.replace(/#\d+/, '#n'));
  const want = ['env/tree_a#n', 'env/tree_a#n.h1', 'env/tree_a#n.h2', 'env/tree_a#n.h3', 'env/stump#n'];
  check(seen.length === 5 && frames.join() === want.join() && seen.every((s, i) => i === 0 || (s.changed > 400 && s.inAtlas)) && seen[4].empty && !seen[4].gone,
    'every blow on a broadleaf tree shows a new frame, and the last leaves a stump',
    `${frames.join(' → ')}; pixels changed on screen by each blow: ${seen.slice(1).map((s) => s.changed).join(', ')}`);
  fs.mkdirSync('out/dbg', { recursive: true });
});
await page.close();

page = await open();
await step('a conifer loses its top with every blow', async () => {
  const seen = await chop(page, 'tree_b');
  const frames = seen.map((s) => s.frame.replace(/#\d+/, '#n'));
  const want = ['env/tree_b#n', 'env/tree_b#n.h1', 'env/tree_b#n.h2', 'env/tree_b#n.h3', 'env/stump#n'];
  check(frames.join() === want.join() && seen.every((s, i) => i === 0 || s.changed > 400) && seen[4].empty, 'a conifer loses its top with every blow',
    `${frames.join(' → ')}; pixels changed on screen by each blow: ${seen.slice(1).map((s) => s.changed).join(', ')}`);
});
await page.close();

page = await open();
await step('a dead tree shows its one blow, a boulder and a vein of ore show every blow, and then they are gone', async () => {
  const out = [];
  let ok = true;
  for (const [type, want] of [['palm', ['env/palm#n', 'env/palm#n.h1', 'env/palm#n.h2', 'env/palm#n.h3', 'env/stump#n']], ['tree_dead', ['env/tree_dead#n', 'env/tree_dead#n.h1']], ['boulder', ['env/boulder#n', 'env/boulder#n.h1', 'env/boulder#n.h2']], ['ore', ['env/ore#n', 'env/ore#n.h1']]]) {
    const seen = await chop(page, type);
    const last = seen[seen.length - 1];
    const frames = seen.filter((s) => !s.gone).map((s) => s.frame.replace(/#\d+/, '#n'));
    const good = frames.join() === want.join() && seen.every((s, i) => i === 0 || s.changed > 250) && (last.gone || last.empty); // gone, or a stump is left
    ok = ok && good;
    out.push(`${type}: ${frames.join(' → ')} (changed ${seen.slice(1).map((s) => s.changed).join(', ')}${last.gone ? '; gone' : '; a stump is left'})`);
  }
  check(ok, 'a palm loses fronds with every blow; a dead tree shows its one blow; a boulder and a vein of ore show every blow, and then they are gone', out.join(' | '));
});
await page.close();

page = await open();
await step('a half-chopped tree is still half-chopped after a reload', async () => {
  const before = await P(page, () => {
    const q = window.__probe;
    q.strike('tree_a');
    q.strike('tree_a');
    const a = q.at('tree_a');
    const saved = window.__game.debug.save();
    // What a failure would have to be told apart from: the save was not written, or it was not there after the reload.
    return { frame: a.frame, hp: a.hp, tx: a.tx, ty: a.ty, saved, len: (localStorage.getItem('nightfall-v4-save') ?? '').length };
  });
  await page.goto(`${url}&keep=1`); // the page is loaded afresh, and this load keeps the storage
  await page.waitForFunction(() => window.__game && window.__game.mode === 'play');
  await page.waitForTimeout(400);
  const after = await P(page, ([tx, ty]) => {
    const g = window.__game;
    const n = g.nodes.find((q) => q.tx === tx && q.ty === ty && q.type === 'tree_a');
    return n ? { frame: g.nodeFrame(n), hp: n.hp, started: g.started, len: (localStorage.getItem('nightfall-v4-save') ?? '').length, keep: /[?&]keep=1(&|$)/.test(location.search) } : null;
  }, [before.tx, before.ty]);
  check(after && after.frame === before.frame && after.hp === 2 && /\.h2$/.test(after.frame), 'a half-chopped tree is still half-chopped after a reload',
    `before: ${before.frame} (hp ${before.hp}), save ${before.saved ? 'written' : 'NOT written'} (${before.len} chars); after the reload: ${after ? `${after.frame} (hp ${after.hp}), save ${after.len} chars, keep flag ${after.keep}` : 'not found'}`);
});
await page.close();

page = await open();
await step('a stump stays without an axe, and is cleared with one: the ground is free and nothing grows back', async () => {
  const r = await P(page, () => {
    const q = window.__probe;
    for (let i = 0; i < 4; i++) q.strike('tree_a');
    return q.standBy('tree_a');
  });
  await page.waitForTimeout(1200); // the camera has come to him
  const stump = await P(page, () => window.__probe.at('tree_a'));
  const hint = await P(page, () => { const g = window.__game; const at = window.__probe.at('tree_a'); return g.hoverAt(at.sx, at.sy - 8).hint?.text ?? null; });
  await P(page, () => { const at = window.__probe.at('tree_a'); window.__probe.click(at.sx, at.sy - 8); }); // no axe in the pack
  await page.waitForTimeout(1200);
  const kept = await P(page, () => ({ at: window.__probe.at('tree_a'), order: window.__probe.order(), count: window.__probe.count('tree_a') }));
  const inHand = await P(page, () => { window.__probe.give('axe', 1); return window.__probe.hold('axe'); });
  const hintAxe = await P(page, () => { const g = window.__game; const at = window.__probe.at('tree_a'); return g.hoverAt(at.sx, at.sy - 8).hint?.text ?? null; });
  await P(page, () => { const at = window.__probe.at('tree_a'); window.__probe.click(at.sx, at.sy - 8); });
  await page.waitForFunction(() => !window.__probe.at('tree_a'), null, { timeout: 6000 });
  const cleared = await P(page, ([tx, ty]) => {
    const g = window.__game;
    const grid = Math.round(Math.sqrt(g.world.occupied.length));
    const n = g.nodes.find((q) => q.tx === tx && q.ty === ty && q.type === 'tree_a');
    // three mornings later
    for (let d = 0; d < 3; d++) { g.day += 1; for (const q of g.nodes) if (q.empty && q.regrowDay <= g.day) { q.empty = false; q.hp = q.def.hp; } }
    return { occupied: g.world.occupied[ty * grid + tx], gone: n ? !!n.gone : null, standing: n ? !n.gone && !n.empty : null };
  }, [stump.tx, stump.ty]);
  check(/^Stump/.test(hint) && /axe/.test(hint) && !/click/.test(hint) && kept.at && kept.at.empty && inHand === 'axe' && /click/.test(hintAxe) && cleared.gone === true && cleared.standing === false && cleared.occupied === 0,
    'a stump stays without an axe, and is cleared with one: the ground is free and nothing grows back',
    `hint without an axe "${hint}"; after a click with no axe: the stump is still there (${kept.at?.empty}); hint with the axe in hand "${hintAxe}"; after a click with the axe: gone ${cleared.gone}, tile occupied ${cleared.occupied}, three mornings later standing ${cleared.standing}`);
});
await page.close();

await browser.close();
check(problems.length === 0, 'no page errors', problems.length ? problems.slice(0, 3).join(' | ') : 'none');
const failed = results.filter((r) => !r).length;
console.log(failed ? `${failed} of ${results.length} checks FAILED` : `all ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
