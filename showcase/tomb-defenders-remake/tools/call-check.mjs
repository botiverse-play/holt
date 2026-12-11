// Checks what the story's HUD has besides the rest (tools/hud-check.mjs): the button that calls the wave, the map in
// the corner and the pictures of things. The first part runs in Node; the second opens the page and reads it.
//
//   node tools/call-check.mjs [--shot file.png] [--node]      (--node: only the part that needs no browser)
//
// Needs dist/index.html: run `node build.mjs` first.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { Hud } from '../src/hud.js';
import { modelOf, pictureOf } from '../src/icons.js';
import { MAP_SIZE, hasMap, mapAt, marksOf } from '../src/minimap.js';
import { lookOf } from '../src/props.js';
import { ON } from '../src/sim/objectives.js';
import { createSimulation } from '../src/sim/world.js';
import { argb, readSheets } from '../src/world.js';
import { chromePath, servePage } from './serve.mjs';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);
const shot = process.argv.includes('--shot') ? process.argv[process.argv.indexOf('--shot') + 1] : null;

const sim = createSimulation(sheets, 'archipelago', { seed: 1, player: true });
for (let i = 0; i < 120; i++) sim.step(1 / 60);
const p = sim.player;

// ── the button (WaveButton.l1, World.p) ──
{
  const parts = {};
  const root = { innerHTML: '', addEventListener() {}, querySelector: (q) => (parts[q] ??= { innerHTML: '' }), querySelectorAll: () => [] };
  const hud = new Hud(root, () => {});
  const state = { sim, player: p, panel: null, pending: null, toasts: [], cool: 0, slots: null, pointer: null };
  const show = (part) => {
    hud.render(state);
    return parts[`[data-part="${part}"]`].innerHTML;
  };
  if (!sim.state.waveActive || sim.canCallWave() || show('call')) fail('the Archipelago opens with a wave on, and another can be called');
  Object.assign(sim.state, { waveActive: false, nextWave: sim.state.total + 124.6 });
  if (!sim.canCallWave() || !show('call').includes('data-kind="wave"') || !show('call').includes('>2:05<')) fail(`with no wave on the button says "${show('call')}"`);
  state.pointer = { button: 'wave' };
  if (!show('call').includes('point')) fail('the objective does not point at the button');
  sim.state.nextWave = sim.state.total - 5;
  if (!show('call').includes('>0:00<')) fail('a wave that is due is not at 0:00');
  const was = sim.state.gameState;
  sim.state.gameState = 2;
  if (sim.canCallWave()) fail('a wave can be called with none of the winning side standing');
  sim.state.gameState = was;
  const from = sim.events.at(-1)?.seq ?? -1;
  sim.startWaveNow();
  if (sim.state.nextWave !== sim.state.total || !sim.events.some((ev) => ev.seq > from && ev.type === 'objective' && ev.a === ON.WaveStart)) fail('the wave that is called does not begin at once, or the objective does not hear of it');
  sim.step(1 / 60);
  if (sim.canCallWave() || show('call')) fail('the button stays while the wave is on');
  if (show('map')) fail('the map shows without a Map');
  sim.give(p, sim.spawn(sim.registry.get('map'), p.x, p.y));
  if (!hasMap(p) || !show('map').includes('<canvas')) fail('the map does not show with a Map in the backpack');
  const battle = createSimulation(sheets, 'battle_island', { seed: 1, player: true });
  const coast = createSimulation(sheets, 'coast', { seed: 1, player: true });
  coast.config.levels.end = 0;
  for (const s of [battle, coast]) for (let i = 0; i < 10; i++) s.step(1 / 60);
  battle.state.waveActive = false;
  battle.state.gameState = 1;
  if (battle.canCallWave()) fail('a battle\'s wave can be called');
  coast.state.gameState = 1;
  if (coast.canCallWave()) fail('a wave can be called on a land that has none');
}

// ── the map (MiniMap.y) ──
{
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
  const mid = mapAt(50, 50, 50, 50, 100);
  if (!near(mid, [MAP_SIZE / 2, MAP_SIZE * (2 - Math.SQRT2)])) fail(`in the middle of the land the player is at ${mid}`);
  // half the land to the east: along the camera's right and towards it, by a window's √½ — the land gives way by half
  const east = mapAt(100, 50, 100, 50, 100);
  if (!near(east, [mid[0] + (MAP_SIZE / 2) * Math.SQRT1_2, mid[1] + (MAP_SIZE / 2) * Math.SQRT1_2])) fail(`at the land's east the player is at ${east}`);
  const other = mapAt(50, 100, 50, 50, 100);
  if (!near(other, [mid[0] - MAP_SIZE * Math.SQRT1_2, mid[1] + MAP_SIZE * Math.SQRT1_2])) fail(`what is at the land's south is at ${other}`);
  const marks = marksOf(sim);
  if (!marks.includes(p) || marks.some((e) => !['always'].includes(e.dna.record.visibility)) || !marks.some((e) => e.dna.id === 'monolith')) fail(`the map marks ${[...new Set(marks.map((e) => e.dna.id))].join(', ')}`);
}

// the colours the map is drawn in are the sheet's, red first: the sea is blue and the sand yellow (DnaUtils.a)
for (const [id, hot, cold] of [['sand', 0, 2], ['desert', 0, 2], ['deep_ocean', 2, 0], ['ocean', 2, 0], ['lake', 2, 0]]) {
  const rgb = argb(sim.registry.get(id).record.color);
  if (!(rgb[hot] > rgb[cold] + 20)) fail(`${id} is rgb(${rgb})`);
}

// ── the pictures ──
let drawn = 0;
{
  for (const [id, dna] of sim.registry.dnas) {
    const look = lookOf(id, dna.record);
    const model = modelOf(dna);
    if (!model) {
      if (look && look.shape !== 'pouch') fail(`${id} is drawn in the world and has no picture`);
      continue;
    }
    drawn++;
    const picture = pictureOf(model, 80);
    const flat = picture.flatMap((t) => t.points);
    if (picture.length === 0 || flat.some(([x, y]) => !(x >= 0 && x <= 80 && y >= 0 && y <= 80))) fail(`${id}'s picture is empty or leaves its square`);
    const wide = [0, 1].map((k) => Math.max(...flat.map((q) => q[k])) - Math.min(...flat.map((q) => q[k])));
    if (Math.max(...wide) < 60) fail(`${id}'s picture is ${wide.map((w) => w.toFixed(0))} of 80 wide`);
  }
  if (drawn < 100) fail(`${drawn} records have a picture`);
  for (const id of ['machete', 'bow', 'stone_axe', 'power_gem', 'krafteer', 'dead_hog', 'arrow_tower']) if (!modelOf(sim.registry.get(id))) fail(`${id} has no picture`);
  for (const id of ['meat', 'fur']) if (modelOf(sim.registry.get(id))) fail(`${id}, a bundle, has a picture`);
  // nearer things are drawn over farther ones
  const face = (z, color) => ({ p: [[0, 0, z], [1, 0, z], [0, 1, z]], n: [0, 0, 1], color });
  const order = pictureOf([face(5, 0xff0000), face(-5, 0x00ff00)], 80);
  if (order[0].color[1] === 0) fail('a picture draws what is near under what is far');
  if (pictureOf([face(0, 0xff0000), { ...face(0, 0xff), n: [0, 0, -1] }], 80).length !== 1) fail('a picture shows what faces away');
}

// ── in the page ──
async function inPage() {
const site = await servePage();
const browser = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${site.url}?capture=1&clock=720&map=archipelago&seed=1`);
  await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__);
  const broke = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
  if (broke) throw new Error(broke);
  const seen = await page.evaluate(() => {
    const g = window.__game;
    const { sim } = g;
    const q = (s) => document.querySelector(`#ui ${s}`);
    const out = {};
    sim.state.waveActive = false;
    sim.state.gameState = 1;
    sim.state.nextWave = sim.state.total + 600;
    out.before = { map: !!q('.map canvas'), button: q('.callwave button')?.textContent ?? null };
    for (const id of ['map', 'machete', 'meat']) sim.give(sim.player, sim.spawn(sim.registry.get(id), sim.player.x, sim.player.y));
    g.frame();
    out.button = q('.callwave button')?.textContent ?? null;
    const canvas = q('.map canvas');
    out.map = !!canvas;
    const land = g.map.land;
    out.land = land ? [land.width, land.height] : null;
    if (land) {
      // the land's own pixels against the terrain, and the window's pixel beside the player against the land under it
      const at = (c, x, y) => [...c.getContext('2d').getImageData(x, y, 1, 1).data.slice(0, 3)];
      const { size, terrainAt } = g.world;
      out.off = 0;
      for (let i = 0; i < 400; i++) {
        const [x, y] = [(i * 37) % size, (i * 91) % size];
        if (at(land, x, y).join() !== terrainAt(x, y).rgb.join()) out.off++;
      }
      out.colours = new Set(Array.from({ length: 400 }, (_, i) => at(canvas, (i % 20) * 14 + 7, Math.floor(i / 20) * 14 + 7).join())).size;
    }
    const pic = [...document.querySelectorAll('#ui .hotbar .tile.pic')].find((t) => t.title === '砍刀');
    out.picture = pic ? getComputedStyle(pic).backgroundImage.slice(0, 22) : null;
    out.letters = [...document.querySelectorAll('#ui .hotbar .tile')].find((t) => t.title === '生肉')?.textContent ?? null;
    out.goal = q('.goal .tile')?.className ?? null;
    out.pressed = g.press({ kind: 'wave' });
    out.due = sim.state.nextWave - sim.state.total;
    sim.step(1 / 60);
    g.frame();
    out.after = q('.callwave button')?.textContent ?? null;
    return out;
  });
  if (seen.before.map) fail('the page shows the map before one is carried');
  if (seen.button !== '10:00开始进攻') fail(`the page's button says "${seen.button}"`);
  if (!seen.map || seen.land?.join() !== '512,512' || seen.off !== 0) fail(`the page's map: ${JSON.stringify({ map: seen.map, land: seen.land, off: seen.off })}`);
  if (!(seen.colours >= 4)) fail(`the window on the map shows ${seen.colours} colours`);
  if (!seen.picture?.startsWith('url("data:image/png')) fail(`the machete's tile shows "${seen.picture}"`);
  if (seen.letters !== '生肉') fail(`the meat's tile says "${seen.letters}"`);
  if (!seen.pressed || Math.abs(seen.due) > 1e-6 || seen.after !== null) fail(`pressing the button: ${JSON.stringify({ pressed: seen.pressed, due: seen.due, after: seen.after })}`);
  if (errors.length) fail(`the page: ${errors[0]}`);
  if (shot) {
    await page.evaluate(() => {
      const { sim } = window.__game;
      sim.state.waveActive = false;
      sim.state.nextWave = sim.state.total + 600;
      for (const id of ['bow', 'power_gem', 'stone_axe', 'torch', 'arrow', 'wood_log', 'stick', 'dead_rabbit', 'bamboo_cup', 'medicine', 'stone_pick']) sim.give(sim.player, sim.spawn(sim.registry.get(id), sim.player.x, sim.player.y));
      window.__game.frame();
    });
    await page.waitForTimeout(600);
    await page.screenshot({ path: shot });
  }
} finally {
  await browser.close();
  await site.close();
}
}
if (!process.argv.includes('--node')) await inPage();

if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  for (const q of problems.slice(0, 30)) console.log(`  - ${q}`);
  process.exit(1);
}
console.log(`${drawn} records have a picture; the button, the map and the pictures hold`);
