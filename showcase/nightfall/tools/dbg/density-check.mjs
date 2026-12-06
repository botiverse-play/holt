// Probe for how the game answers a click and how crowded the maps are:
//   density — every map: how many things stand on 100 tiles of land, how much of the land can be walked on, and how
//             often a click on open ground reaches the ground instead of a tree or a stone in front of it
//   click    — a click is heard at once (a tick) and leaves its ring where the order was given; a thing that needs a
//             tool the survivor has not got is refused on the spot, with the reason, and no walk is started; with the
//             tool in the pack the same click gives the order
// Usage: node tools/dbg/feel-check.mjs [--html other-build.html]   (after node build.mjs)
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
const base = pathToFileURL(html).href;
const results = [];
const check = (ok, name, detail) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  — ${detail}`); };
const step = async (name, fn) => {
  try {
    await fn();
  } catch (err) {
    check(false, name, `threw: ${String(err.message).split('\n')[0]}`);
  }
};
const open = async (map) => {
  await page.goto(`${base}?autostart=1&lang=en&map=${map}`);
  await page.waitForFunction(() => window.__game && window.__game.player && window.__game.world);
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const g = window.__game;
    const real = g.step;
    g.step = function (dt, now) { if (window.__ff) real.call(this, dt, now); };
    window.__ff = false;
    g.nightSpawned = 999;
    window.__sounds = [];
    const play = g.sfx.play.bind(g.sfx);
    g.sfx.play = (name, opts) => { window.__sounds.push(name); return play(name, opts); };
  });
};

// The most a map may have on 100 tiles of land, the least that can be walked on, and the least share of clicks on
// open ground that reach the ground. The Deep Woods are meant to be thick: trees stand in front of much of the ground.
const LIMITS = {
  island: { per100: 40, walk: 85, ground: 70 },
  archipelago: { per100: 40, walk: 85, ground: 70 },
  mire: { per100: 40, walk: 85, ground: 70 },
  highlands: { per100: 40, walk: 85, ground: 70 },
  woods: { per100: 40, walk: 75, ground: 30 },
};

for (const [map, lim] of Object.entries(LIMITS)) {
  await step(`${map}: not crowded, and open ground can be clicked`, async () => {
    await open(map);
    const r = await page.evaluate(() => {
      const g = window.__game;
      const w = g.world;
      const T = 40;
      const land = [];
      for (let i = 0; i < 96 * 96; i++) if (w.biome[i] !== 0) land.push(i);
      let walk = 0;
      for (const i of land) if (w.tileOk(i % 96, Math.floor(i / 96), true)) walk++;
      const p = g.player;
      const px = Math.floor(p.x / T);
      const py = Math.floor(p.y / T);
      const open = [];
      for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) {
        const tx = px + dx;
        const ty = py + dy;
        if (tx < 1 || ty < 1 || tx > 94 || ty > 94) continue;
        if (w.tileOk(tx, ty, true) && !w.nodes.some((n) => !n.gone && n.tx === tx && n.ty === ty)) open.push([tx, ty]);
      }
      const tmp = { x: 0, y: 0 };
      let ground = 0;
      let clicks = 0;
      const stride = Math.max(1, Math.floor(open.length / 400));
      for (let k = 0; k < open.length; k += stride) {
        g.cam25.worldToScreen((open[k][0] + 0.5) * T, (open[k][1] + 0.5) * T, 0, tmp);
        if (!g.pickAt(tmp.x, tmp.y)) ground++;
        clicks++;
      }
      return { land: land.length, nodes: w.nodes.length, per100: 100 * w.nodes.length / land.length, walk: 100 * walk / land.length, ground: 100 * ground / clicks, clicks };
    });
    check(r.per100 <= lim.per100 && r.walk >= lim.walk && r.ground >= lim.ground, `${map}: not crowded, and open ground can be clicked`,
      `${r.nodes} things on ${r.land} land tiles = ${r.per100.toFixed(0)} per 100 (at most ${lim.per100}); walkable ${r.walk.toFixed(0)}% (at least ${lim.walk}%); ${r.ground.toFixed(0)}% of ${r.clicks} clicks on open ground reach the ground (at least ${lim.ground}%)`);
  });
}

await step('a click on open ground is heard and marked at once', async () => {
  await open('island');
  const r = await page.evaluate(() => {
    const g = window.__game;
    const w = g.world;
    const T = 40;
    const p = g.player;
    const tmp = { x: 0, y: 0 };
    // An open tile a few tiles off, with nothing in front of it.
    let at = null;
    for (let d = 3; d < 9 && !at; d++) for (const [dx, dy] of [[d, 0], [0, d], [-d, 0], [0, -d], [d, d], [-d, -d]]) {
      const tx = Math.floor(p.x / T) + dx;
      const ty = Math.floor(p.y / T) + dy;
      if (!w.tileOk(tx, ty, true) || w.nodes.some((n) => !n.gone && n.tx === tx && n.ty === ty)) continue;
      g.cam25.worldToScreen((tx + 0.5) * T, (ty + 0.5) * T, 0, tmp);
      if (g.pickAt(tmp.x, tmp.y)) continue;
      at = { sx: tmp.x, sy: tmp.y, wx: (tx + 0.5) * T, wy: (ty + 0.5) * T };
      break;
    }
    if (!at) return null;
    p.order = null;
    window.__sounds.length = 0;
    g.onPointerDown({ x: at.sx * g.dpr, y: at.sy * g.dpr, button: 0, event: { pointerType: 'mouse' } });
    const back = g.cam25.screenToGround(at.sx, at.sy, 0, tmp);
    return { order: p.order?.kind ?? null, mark: g.clickMark ? [g.clickMark.x, g.clickMark.y] : null, back: [back.x, back.y], want: [at.wx, at.wy], sounds: window.__sounds.slice() };
  });
  const off = r ? Math.hypot(r.mark[0] - r.back[0], r.mark[1] - r.back[1]) : 99;
  check(!!r && r.order === 'move' && off < 0.5 && r.sounds.includes('tick'), 'a click on open ground is heard and marked at once', JSON.stringify(r));
});

await step('a thing that needs a tool the survivor has not got is refused on the spot', async () => {
  await open('island');
  const r = await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    const tmp = { x: 0, y: 0 };
    // The nearest tree that a click on the middle of it picks (nothing stands in front of it).
    let tree = null;
    for (const n of g.nodes.filter((x) => x.type === 'tree_a' && !x.gone).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 40)) {
      const f = g.spriteSize(g.nodeFrame(n));
      g.cam25.worldToScreen(n.x, n.y, 0, tmp);
      const hit = g.pickAt(tmp.x, tmp.y - f.h * 0.4);
      if (hit && hit.kind === 'node' && hit.node === n) { tree = { n, sx: tmp.x, sy: tmp.y - f.h * 0.4 }; break; }
    }
    if (!tree) return null;
    const click = () => g.onPointerDown({ x: tree.sx * g.dpr, y: tree.sy * g.dpr, button: 0, event: { pointerType: 'mouse' } });
    p.order = null;
    window.__sounds.length = 0;
    click();
    const refused = { order: p.order?.kind ?? null, toast: g.lastToast, sounds: window.__sounds.slice() };
    g.debug.give('axe', 1);
    window.__sounds.length = 0;
    click();
    const allowed = { order: p.order?.kind ?? null, node: p.order?.node === tree.n, sounds: window.__sounds.slice() };
    return { refused, allowed };
  });
  check(!!r && r.refused.order === null && r.refused.toast === 'You have no Stone axe for that' && r.refused.sounds.includes('deny') && !r.refused.sounds.includes('tick')
    && r.allowed.order === 'node' && r.allowed.node && r.allowed.sounds.includes('tick'),
  'a thing that needs a tool the survivor has not got is refused on the spot; with the tool it is ordered', JSON.stringify(r));
});

check(problems.length === 0, 'no page errors', problems.slice(0, 3).join(' | ') || 'none');
await browser.close();
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
