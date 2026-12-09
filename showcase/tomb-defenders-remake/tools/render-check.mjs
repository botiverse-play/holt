// Renders every map in headless Chromium (WebGPU on SwiftShader) and checks what came out.
//
//   node tools/render-check.mjs [--shots <dir>] [--w 1280 --h 720]
//
// Needs dist/index.html: run `node build.mjs` first. Three looks at each map:
//   1. the clip's opening frame — the page must start, the frame must not be blank, the engine must report no
//      WebGPU error, and everything the map places must be in the scene;
//   2. close on the first figure, standing and attacking — two moments of the same swing must show different
//      pictures, so the skeleton is really driving what is drawn;
//   3. looking straight at a patch of one terrain — the ground must show in the colour the sheet gives that
//      terrain (within 10 of each channel), which is what keeps the renderer honest about the data.
// On a Battle map the page shows the simulation instead of the patrol, so there the check also runs the same
// simulation in Node: what the page draws at the start must be the simulation's entities, and what the page
// holds after 20 s of battle, and two seconds after the krafteer's first strike in the next battle, must be
// what Node holds, entity for entity.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { SHAPES, lookOf } from '../src/props.js';
import { Simulation } from '../src/sim/world.js';
import { buildWorld, readSheets } from '../src/world.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const W = Number(opt('--w', 1280));
const H = Number(opt('--h', 720));
const shots = opt('--shots', null);
const page0 = path.join(root, 'dist/index.html');
if (!existsSync(page0)) throw new Error('dist/index.html is missing: run `node build.mjs` first');
if (shots) mkdirSync(shots, { recursive: true });

const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(root, 'data', `${n}.dl`), 'utf8')])));

// The colour a terrain must show, read from the sheet itself and not through the world model, so that a mistake
// in the model cannot make the comparison agree with itself. "#ffc1e8f7" is ARGB.
const recordOf = new Map(Object.values(sheets.content).filter(Array.isArray).flat().map((r) => [r.id, r]));
const sheetRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >>> 16) & 255, (n >>> 8) & 255, n & 255];
};

/** A square of one land terrain with nothing standing on it or near it: flat ground of one colour to read. */
function flatPatch(world) {
  for (const span of [15, 11, 9, 7, 5, 3]) {
    for (let y = 0; y <= world.size - span; y++) {
      for (let x = 0; x <= world.size - span; x++) {
        const t = world.terrainAt(x, y);
        if (t.height < 0) continue;
        let same = true;
        for (let dy = 0; dy < span && same; dy++) for (let dx = 0; dx < span; dx++) if (world.terrainAt(x + dx, y + dy) !== t) { same = false; break; }
        const cx = x + Math.floor(span / 2);
        const cy = y + Math.floor(span / 2);
        if (same && world.things.every((thing) => Math.abs(thing.x - cx) > span || Math.abs(thing.y - cy) > span)) return { x: cx, y: cy, terrain: t };
      }
    }
  }
  return null;
}

const seed = Number(opt('--seed', 1));

/** The simulation of a Battle map as Node runs it, and what the page must draw of it. */
function battleOf(key, from) {
  const sim = new Simulation(sheets, key, { seed: from });
  const figures = [];
  let instances = 0;
  for (const e of sim.entities) {
    if (!e.active || e.removed || e.parent >= 0 || e.inContainer) continue; // held or stored things are not drawn
    const look = lookOf(e.dna.id);
    if (!look) continue;
    if (look.shape === 'figure') figures.push(e);
    else instances += SHAPES[look.shape].length;
  }
  const hero = sim.entities.find((e) => e.dna.id === 'battle_krafteer');
  return {
    agents: figures.length,
    instances,
    hero: figures.indexOf(hero),
    at(t) {
      while (sim.time < t - 1e-9) sim.step(1 / 60);
      return sim.digest();
    },
    /** The simulation's time when the krafteer first attacks at or after `after` seconds. */
    firstStrike(after) {
      let last = hero.attackAt;
      while (sim.time < 120) {
        sim.step(1 / 60);
        if (hero.attackAt !== last && sim.time >= after) return sim.time;
      }
      return null;
    },
  };
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN ?? `${process.env.HOME}/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome`,
  args: [
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer',
    '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist',
  ],
});
const problems = [];
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  const open = async (key) => {
    consoleErrors.length = 0;
    await page.goto(`${pathToFileURL(page0).href}?capture=1&map=${key}&w=${W}&h=${H}`);
    await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__, null, { timeout: 180000 });
    const result = await page.evaluate(() => ({ done: window.__RENDER_DONE__ ?? null, error: window.__RENDER_ERROR__ ?? null }));
    if (result.error) throw new Error(`${key}: the page did not start: ${result.error.split('\n')[0]}`);
    return result.done;
  };
  /** What the frame shows: how many different colours, and how much of it is neither black nor the page background. */
  const look = () => page.evaluate(() => {
    const c = document.getElementById('view');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const seen = new Set();
    let lit = 0;
    for (let i = 0; i < d.length; i += 4) {
      seen.add((d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3));
      if (d[i] + d[i + 1] + d[i + 2] > 60) lit++;
    }
    const m = (Math.floor(c.height / 2) * c.width + Math.floor(c.width / 2)) * 4;
    return { colours: seen.size, lit: lit / (d.length / 4), centre: [d[m], d[m + 1], d[m + 2]] };
  });
  /** How much of the middle of the frame differs from the last time this was called (null the first time). */
  const changed = () => page.evaluate(() => {
    const c = document.getElementById('view');
    const w = Math.floor(c.width * 0.4);
    const h = Math.floor(c.height * 0.6);
    const d = c.getContext('2d').getImageData(Math.floor((c.width - w) / 2), Math.floor((c.height - h) / 2), w, h).data;
    const before = window.__before;
    window.__before = d;
    if (!before) return null;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - before[i]) + Math.abs(d[i + 1] - before[i + 1]) + Math.abs(d[i + 2] - before[i + 2]) > 24) n++;
    return n / (d.length / 4);
  });

  for (const key of Object.keys(sheets.maps).filter((k) => sheets.maps[k]?.terrain)) {
    const world = buildWorld(sheets, key);
    const { stats, world: seen } = await open(key);
    const frame = await look();
    if (stats.blank) problems.push(`${key}: the frame is blank`);
    if (stats.errors?.length) problems.push(`${key}: WebGPU reported ${stats.errors[0]}`);
    if (consoleErrors.length) problems.push(`${key}: the console shows ${consoleErrors[0].slice(0, 200)}`);
    if (frame.colours < 24 || frame.lit < 0.5) problems.push(`${key}: the frame has ${frame.colours} colours, ${(frame.lit * 100).toFixed(0)} % lit`);
    // the figures: one crowd draw, and the swing of the axe shows in the picture
    const figures = world.things.filter((t) => t.shape === 'figure');
    const battle = seen.sim ? battleOf(key, seen.sim.seed) : null;
    let swing = null;
    let same = null;
    if (battle) {
      if (seen.agents !== battle.agents) problems.push(`${key}: the simulation has ${battle.agents} figures at the start, the page drew ${seen.agents}`);
      if (seen.instances !== battle.instances) problems.push(`${key}: the simulation's things take ${battle.instances} instances at the start, the page drew ${seen.instances}`);
      // 20 s of battle in the page is 20 s of battle in Node
      const shown = await page.evaluate(() => window.__sim.digest(20));
      const held = battle.at(20);
      if (shown.digest !== held) problems.push(`${key}: after 20 s the page holds ${shown.digest} where the simulation holds ${held}`);
      // the next battle: the krafteer's swing shows in the picture, and two seconds after that strike the page
      // holds what Node holds
      const nextSeed = await page.evaluate(() => window.__sim.restart());
      const next = battleOf(key, nextSeed);
      const strike = next.firstStrike(6);
      if (strike === null) problems.push(`${key}: the krafteer never attacks in the first 120 s of battle ${nextSeed}`);
      else {
        await page.evaluate(([i, t]) => window.__lookAtFigure(i, t), [next.hero, strike + 0.1]);
        await changed();
        const raised = await page.evaluate(([i, t]) => window.__lookAtFigure(i, t), [next.hero, strike + 0.5]);
        swing = await changed();
        if (raised.blank) problems.push(`${key}: the frame on the krafteer is blank`);
        if (raised.errors?.length) problems.push(`${key}: WebGPU reported ${raised.errors[0]} while drawing the krafteer`);
        if (!(swing > 0.02)) problems.push(`${key}: the krafteer's swing changes ${(swing * 100).toFixed(2)} % of the frame around it, so it is not moving`);
      }
      const after = (strike ?? 0) + 2;
      const later = await page.evaluate((t) => window.__sim.digest(t), after);
      const heldLater = next.at(after);
      same = later.digest === heldLater;
      if (!same) problems.push(`${key}: ${after.toFixed(1)} s into battle ${nextSeed} the page holds ${later.digest} where the simulation holds ${heldLater}`);
      if (shots) await page.screenshot({ path: path.join(shots, `${key}-battle.png`) });
    } else {
      if (seen.instances + seen.agents < seen.things) problems.push(`${key}: ${seen.things} things became ${seen.instances} instances and ${seen.agents} agents`);
      if (seen.agents !== figures.length) problems.push(`${key}: ${figures.length} figures became ${seen.agents} agents`);
      if (figures.length) {
        await page.evaluate(() => window.__lookAtFigure(0, 8)); // the attack clip starts at 8 s, with the figure standing still
        await changed();
        const raised = await page.evaluate(() => window.__lookAtFigure(0, 8.48));
        swing = await changed();
        if (raised.blank) problems.push(`${key}: the frame on the figure is blank`);
        if (raised.errors?.length) problems.push(`${key}: WebGPU reported ${raised.errors[0]} while drawing the figure`);
        if (!(swing > 0.02)) problems.push(`${key}: the figure's swing changes ${(swing * 100).toFixed(2)} % of the frame around it, so it is not moving`);
      }
    }
    if ((figures.length || battle) && stats.crowdBatches !== seen.kinds) problems.push(`${key}: the figures are drawn in ${stats.crowdBatches} crowd draws, not one for each of the ${seen.kinds} kinds`);
    if (consoleErrors.length) problems.push(`${key}: the console shows ${consoleErrors[0].slice(0, 200)} while drawing the figure`);
    if (shots) await page.screenshot({ path: path.join(shots, `${key}.png`) });
    if (shots && figures.length) await page.screenshot({ path: path.join(shots, `${key}-figure.png`) });

    const patch = flatPatch(world);
    if (!patch) {
      problems.push(`${key}: no flat patch of one land terrain to read a colour from`);
      continue;
    }
    // every kind of figure in a row: the models themselves, at the original's framing
    const row = await page.evaluate(([x, y]) => window.__lineUp(x, y), [patch.x, patch.y]);
    if (row.blank) problems.push(`${key}: the line-up of figures is blank`);
    if (row.errors?.length) problems.push(`${key}: WebGPU reported ${row.errors[0]} while drawing the line-up`);
    if (shots) await page.screenshot({ path: path.join(shots, `${key}-lineup.png`) });
    await page.evaluate(([x, y]) => window.__lookAt(x, y), [patch.x, patch.y]);
    const { centre } = await look();
    const want = sheetRgb(recordOf.get(patch.terrain.id).color);
    const off = centre.map((c, i) => Math.abs(c - want[i]));
    if (Math.max(...off) > 10) problems.push(`${key}: ${patch.terrain.id} shows as rgb(${centre}) where the sheet says rgb(${want})`);
    console.log(`${key}: ${seen.size}x${seen.size}, ${seen.things} things in ${seen.instances} instances and ${seen.geometries} geometries, one draw; ${seen.agents} figures in one crowd draw${swing === null ? '' : `, swing changes ${(swing * 100).toFixed(1)} % of the frame around it`}; ${frame.colours} colours, ${(frame.lit * 100).toFixed(0)} % lit; ${patch.terrain.id} at ${patch.x},${patch.y} shows rgb(${centre}) for the sheet's rgb(${want})`);
  }
} finally {
  await browser.close();
}
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems.slice(0, 20)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('\nevery map renders');
