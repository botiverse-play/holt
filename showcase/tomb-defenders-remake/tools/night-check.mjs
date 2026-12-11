// Checks day and night (src/night.js, StoryBehavior in src/sim/world.js).
//
//   node tools/night-check.mjs
//
// 1. the hour's colour against the table of docs/original-behaviour.md §1, and the spot of a light;
// 2. which things light the place, and where; when the colours fade;
// 3. a story's nights: when the land sends something out, what, where, and how long it waits; that a kept game
//    goes on waiting;
// 4. the page: the same frame at noon and at midnight — every place read is as dark as the formula says, by a
//    fire as bright as the fire makes it (needs dist/index.html: node build.mjs --publish).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { ambientAt, dayColor, fadeTarget, falloff, lightAt, lightsOf, timeOfDay } from '../src/night.js';
import { loadSimulation, saveSimulation } from '../src/sim/save.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';
import { chromePath, servePage } from './serve.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(root, 'data', `${n}.dl`), 'utf8')])));
const problems = [];
const expect = (ok, msg) => {
  if (!ok) problems.push(msg);
};
const close = (a, b, eps = 1e-6) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= eps);

// ───────────────────────────── 1. the hour's colour ─────────────────────────────
for (const [time, want] of [
  [0, [0, 0, 0.01, 0.05]], // midnight
  [144, [0, 0, 0.0075, 0.0375]],
  [324, [0.2, 0.0355, 0.1025, 0.4625]], // 05:24
  [360, [0.4, 0.071, 0.2, 0.9]], // 06:00
  [540, [0.25, 0.0855, 0.15, 0.95]],
  [720, [0.1, 0.1, 0.1, 1]], // noon
  [1080, [0.25, 0.126, 0.3, 0.8]], // 18:00
  [1116, [0.275, 0.113, 0.225, 0.5]],
  [1152, [0.3, 0.1, 0.15, 0.2]], // 19:12
  [1296, [0.15, 0.05, 0.08, 0.125]],
]) expect(close(dayColor(time), want), `the colour at ${time} s is ${dayColor(time)}, the document says ${want}`);
expect(close(ambientAt(720), [1, 1, 1]), `at noon the world is ${ambientAt(720)}`);
expect(close(ambientAt(0), [0.05, 0.05, 0.06]), `at midnight the world is ${ambientAt(0)}`);
expect(Math.abs(falloff(0, 9) - 251 / 255) < 1e-9 && falloff(4.5, 9) === 0 && falloff(4.4, 9) < 0.01, 'the spot of a fire of radius 9 ends 4.5 cells off');
expect(Math.abs(falloff(2.25, 9) - 81 / 255) < 1e-9, `half way out the spot gives ${falloff(2.25, 9)}`);

// ───────────────────────────── 2. what lights the place ─────────────────────────────
{
  const sim = createSimulation(sheets, 'battle_island', { seed: 1, placed: false, player: true, groundRegen: false });
  const p = sim.player;
  const spawn = (id, x, y) => sim.spawn(sim.registry.get(id), x, y);
  sim.step(1 / 60);
  const only = () => lightsOf(sim.entities).filter((l) => l.radius === 9);
  expect(lightsOf([p]).length === 1 && lightsOf([p])[0].radius === 2, `the player shines ${JSON.stringify(lightsOf([p]))}`);
  const fire = spawn('campfire', 10, 12);
  const [l] = only();
  expect(l && l.x === 10.5 && l.z === 12.5 && close(l.rgb, [1, 0.5, 0.1]), `a campfire shines ${JSON.stringify(l)}`);
  fire.removed = true;
  expect(only().length === 0, 'a campfire that is gone shines');
  const torch = spawn('lighted_torch', 3, 3);
  sim.give(p, torch);
  torch.slot = 2;
  expect(only().length === 0, 'a torch in the bag shines');
  torch.slot = -4;
  const [held] = only();
  expect(held && held.x === p.x + 0.5 && held.z === p.y + 0.5, `a torch in the hand shines at ${JSON.stringify(held)}`);
  const blast = { def: { light: 6 }, age: 0.1, tint: [1, 0.5, 0], x: 4, z: 5 };
  expect(lightsOf([], [blast])[0]?.radius === 9 && lightsOf([], [{ ...blast, age: -0.1 }]).length === 0, 'the particles of an explosion shine nine cells wide, once they are there');
  const many = Array.from({ length: 70 }, (_, i) => ({ ...blast, x: i }));
  expect(lightsOf([], many).length === 64, 'more than 64 lights are shown');
  // the colours
  sim.state.waveActive = true;
  sim.state.gameState = 0;
  const dry = (() => {
    for (let y = 0; y < sim.size; y++) for (let x = 0; x < sim.size; x++) if (!(sim.terrainAt(x, y).record.humidity > 0)) return [x, y];
  })();
  expect(fadeTarget(sim, ...dry) === 0.2, 'in a wave the colours do not fade by 0.2');
  sim.state.waveActive = false;
  expect(fadeTarget(sim, ...dry) === 0, 'in peace the colours fade');
  sim.state.gameState = 2;
  expect(fadeTarget(sim, ...dry) === 0.9, 'a lost battle does not go grey');
}

// ───────────────────────────── 3. a story's nights ─────────────────────────────
const story = (time, seed = 1) => {
  const sim = createSimulation(sheets, 'archipelago', { seed, player: true, generate: false, placed: false, groundRegen: false });
  sim.config.startTime = time;
  // forest all round the player, so that what comes out is the forest's
  const forest = sim.registry.get('forest');
  const p = sim.player;
  for (let y = Math.floor(p.y) - 6; y <= p.y + 6; y++) for (let x = Math.floor(p.x) - 6; x <= p.x + 6; x++) {
    sim.terrain[y * sim.size + x] = forest;
    const node = sim.grid.node(x, y);
    if (!node.ground && !node.upper) node.dna = forest;
  }
  return sim;
};
const pumas = (sim) => sim.entities.filter((e) => e.dna.id === 'puma' && !e.removed);
const run = (sim, seconds) => {
  const came = [];
  for (let i = 0; i < seconds * 60; i++) {
    const before = new Set(pumas(sim));
    sim.storyEnd(); // the land alone, without the beasts' fights: nothing else of the world is asked
    for (const e of pumas(sim)) if (!before.has(e)) came.push({ at: i / 60, e });
    sim.night.timer -= 1 / 60;
  }
  return came;
};
{
  const sim = story(1200);
  const p = sim.player;
  const came = run(sim, 700);
  expect(came.length === 3, `${came.length} pumas come in 700 s of night, not 3`);
  expect(came[0] && Math.abs(came[0].at - 60) < 0.1 && Math.abs(came[1]?.at - came[0].at - 300) < 0.1, `they come at ${came.map((c) => c.at.toFixed(1))} s, not 60, 360, 660`);
  for (const { e } of came) {
    const d = Math.hypot(e.x + 0.5 - p.x, e.y + 0.5 - p.y);
    expect(d > 0.5 && d < 3, `a puma comes ${d.toFixed(1)} cells off the player: the edge of its light is 2`);
    expect(e.health >= 90 && e.health <= 110 && e.stamina >= 90 && e.stamina <= 110 && Number.isInteger(e.health), `a puma comes with ${e.health} and ${e.stamina}`);
  }
  expect(new Set(came.map((c) => `${c.e.health},${c.e.x},${c.e.y}`)).size > 1, 'every night visitor is the same');
  // the hours: 00:01–04:59 and after 19:00
  for (const [time, n] of [[0, 0], [1, 1], [299, 1], [300, 0], [720, 0], [1140, 0], [1141, 1], [1439, 1]]) {
    const at = story(time);
    expect(timeOfDay(at) === time, `the clock shows ${timeOfDay(at)} at ${time}`);
    at.night.timer = 0;
    at.storyEnd();
    expect(pumas(at).length === n, `at ${time} s of the day ${pumas(at).length} pumas come, not ${n}`);
  }
  // by day the wait runs out and stays so: with the night they come at once
  const eve = story(1139);
  expect(run(eve, 100).length === 0, 'a puma comes by day');
  eve.state.total = 2;
  eve.night.timer = -50;
  eve.storyEnd();
  expect(pumas(eve).length === 1, 'none comes with the first of the night');
  // a fire's light keeps them off, and the land then waits a minute
  const lit = story(1200);
  for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) lit.spawn(lit.registry.get('campfire'), lit.player.x + dx, lit.player.y + dy);
  lit.night.timer = 0;
  lit.storyEnd();
  expect(pumas(lit).length === 0 && lit.night.timer === 60, `with fires all round ${pumas(lit).length} pumas come, and the wait is ${lit.night.timer}`);
  // nor on a floor someone built
  const floor = story(1200);
  const ground = [...floor.registry.dnas.values()].find((d) => (d.surface & 16) > 0);
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) floor.grid.node(Math.floor(floor.player.x) + x, Math.floor(floor.player.y) + y).dna = ground;
  floor.night.timer = 0;
  floor.storyEnd();
  expect(pumas(floor).length === 0, `on a floor (${ground?.id}) a puma comes`);
  // the player alone does not keep them off; without a player nothing happens
  const none = story(1200);
  none.player = null;
  none.night.timer = 0;
  none.storyEnd();
  expect(pumas(none).length === 0, 'a puma comes to nobody');
  // the battle island sends nothing
  const battle = createSimulation(sheets, 'battle_island', { seed: 1, player: true });
  battle.config.startTime = 1200;
  battle.night.timer = 0;
  battle.storyEnd();
  expect(battle.night.timer === 0, 'a battle has night visitors');
  // a step of the world counts the wait down, and a kept game goes on with it
  const kept = story(720);
  for (let i = 0; i < 60; i++) kept.step(1 / 60);
  expect(Math.abs(kept.night.timer - 59) < 1e-6, `after a second the wait is ${kept.night.timer}`);
  const back = loadSimulation(sheets, saveSimulation(kept));
  expect(back.night.timer === kept.night.timer, `a kept game waits ${back.night.timer}, not ${kept.night.timer}`);
  // and the world itself asks: a night run by its own steps
  const night = story(1200);
  night.night.timer = 0.01;
  night.step(1 / 60);
  expect(pumas(night).length === 1, 'a step of the world at night sends nothing');
}

// ───────────────────────────── 4. the page ─────────────────────────────
let read = 0;
if (!existsSync(path.join(root, 'dist/index.html'))) throw new Error('dist/index.html is missing: run `node build.mjs --publish` first');
const site = await servePage();
const browser = await chromium.launch({
  executablePath: chromePath(),
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.setDefaultNavigationTimeout(180000);
  page.on('pageerror', (err) => problems.push(`the page: ${err.message}`));
  await page.goto(`${site.url}?capture=1&map=battle_island&seed=1&w=640&h=360&clock=720`);
  await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__, null, { timeout: 180000 });
  const error = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
  if (error) throw new Error(error);
  const got = await page.evaluate(async () => {
    const g = window.__game;
    const n = window.__night;
    n.glow = 0; // the original's formula alone, without the remake's glow by day
    const sim = g.sim;
    // a fire by the player, so that there is something to see by
    const fire = sim.spawn(sim.registry.get('campfire'), g.player.x + 3, g.player.y);
    const ctx = document.getElementById('view').getContext('2d');
    const shot = async (clock, fade) => {
      n.clock = clock;
      n.fade = fade;
      await window.__renderFrame(0.1, 20);
      return ctx.getImageData(0, 0, 640, 360).data;
    };
    const noon = await shot(720, 0);
    const dayLights = n.shown.lights;
    const night = await shot(0, 0);
    const lights = n.shown.lights;
    const grey = await shot(720, 0.5);
    n.clock = null;
    await window.__renderFrame(0.1, 20);
    const own = n.shown.time;
    const points = [];
    for (let y = 12; y < 360; y += 24) {
      for (let x = 12; x < 640; x += 24) {
        const at = g.ground(x, y);
        if (!at) continue;
        const i = (y * 640 + x) * 4;
        points.push({ at, x: at[0], z: at[2], noon: [...noon.slice(i, i + 3)], night: [...night.slice(i, i + 3)], grey: [...grey.slice(i, i + 3)] });
      }
    }
    return { eye: g.view.pose.position, points, dayLights, lights, own, clock: Math.ceil(sim.config.startTime + sim.state.total) % 1440, list: sim.entities.filter((e) => e.dna?.record.light && (e.parent < 0 || e.slot < 0) && !e.removed).map((e) => ({ y: window.__play.ground((e.holder() ?? e).x + 0.5, (e.holder() ?? e).y + 0.5), x: (e.holder() ?? e).x + 0.5, z: (e.holder() ?? e).y + 0.5, radius: e.dna.record.light.radius, rgb: [e.dna.record.light.r, e.dna.record.light.g, e.dna.record.light.b] })), fire: [fire.x + 0.5, fire.y + 0.5] };
  });
  expect(got.dayLights === 0 && got.lights >= 2, `the page shows ${got.lights} lights at night and ${got.dayLights} by day`);
  expect(got.own === got.clock, `the page's hour is ${got.own} where the simulation's is ${got.clock}`);
  let wrong = 0;
  let near = 0;
  let far = 0;
  let worst = null;
  for (const pt of got.points) {
    // a spot is flat and lies as high as the ground under its light: on a slope a pixel shows another place of it
    // than of the ground, where the line of sight through the pixel meets the spot
    const want = ambientAt(0);
    for (const l of got.list) {
      const k = (l.y - got.eye[1]) / (pt.at[1] - got.eye[1]);
      const x = got.eye[0] + (pt.at[0] - got.eye[0]) * k;
      const z = got.eye[2] + (pt.at[2] - got.eye[2]) * k;
      lightAt(x, z, [0, 0, 0], [l]).forEach((v, i) => (want[i] = Math.min(1, want[i] + v)));
    }
    const d = Math.hypot(pt.x - got.fire[0], pt.z - got.fire[1]);
    if (d < 2) near++;
    if (want[0] < 0.06) far++;
    for (let i = 0; i < 3; i++) {
      const off = Math.abs(pt.night[i] - pt.noon[i] * want[i]);
      if (off > 20) { // the spot is laid without the perspective inside it: up to a fifth of a cell off at a fire's edge
        wrong++;
        if (!worst || off > worst.off) worst = { off, ...pt, want };
      }
    }
    const luma = 0.3 * pt.noon[0] + 0.59 * pt.noon[1] + 0.11 * pt.noon[2];
    if (pt.grey.some((v, i) => Math.abs(v - (pt.noon[i] + luma) / 2) > 6)) wrong++;
  }
  read = got.points.length;
  expect(near > 2 && far > 50, `${near} places by the fire and ${far} in the dark are in the picture`);
  expect(wrong === 0, `${wrong} of ${read} places are not as dark as the original's formula says; the worst: ${JSON.stringify(worst)}`);
} finally {
  await browser.close();
  site.close?.();
}

if (problems.length) {
  console.error(`${problems.length} problem(s):`);
  for (const q of problems) console.error(`  - ${q}`);
  process.exit(1);
}
console.log(`day and night: the hour's colours, what lights the place, the nights of a story, and ${read} places of the page's picture at noon and at midnight`);
process.exit(0);
