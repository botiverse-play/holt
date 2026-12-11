// Renders every map in headless Chromium (WebGPU on SwiftShader) and checks what came out.
//
//   node tools/render-check.mjs [--shots <dir>] [--w 1280 --h 720] [--only play]
//
// Needs dist/index.html: run `node build.mjs` first; the page is served with the engine it imports (tools/serve.mjs).
// Three looks at each map:
//   1. the clip's opening frame — the page must start, the frame must not be blank, the engine must report no
//      WebGPU error, and everything the map places must be in the scene;
//   2. close on the first figure, standing and attacking — two moments of the same swing must show different
//      pictures, so the skeleton is really driving what is drawn;
//   3. looking straight at a patch of one terrain — the ground must show in the colour the sheet gives that
//      terrain (within 10 of each channel), which is what keeps the renderer honest about the data.
// On a Battle map the page shows the simulation instead of the patrol, so there the check also runs the same
// simulation in Node: what the page draws at the start must be the simulation's entities, and what the page
// holds after 20 s of battle, and two seconds after the krafteer's first strike in the next battle, must be
// what Node holds, entity for entity. (That is the battle watched, `play=0`.)
// Then the battle is played (`play=1`): a scripted stretch of play (tools/play-scenario.mjs) is run through the
// page's own taps and HUD clicks, and at every second the page must hold what Node holds for the same script —
// and the HUD, the menus, the recipe panel, the particles and the shake must be there when the script says so.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { EMPTY_HANDED } from '../src/figure.js';
import { SHAPES, heldLookOf, lookOf } from '../src/props.js';
import { direct } from './play-scenario.mjs';
import { chromePath, servePage } from './serve.mjs';
import { Simulation } from '../src/sim/world.js';
import { buildWorld, readSheets } from '../src/world.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const W = Number(opt('--w', 1280));
const H = Number(opt('--h', 720));
const shots = opt('--shots', null);
const only = opt('--only', null); // 'play': only the scripted play on the battle island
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
    const look = lookOf(e.dna.id, e.dna.record);
    if (!look) continue;
    if (look.shape === 'figure') {
      figures.push(e);
      // what it holds in its hand is drawn too, one instance per part (src/show.js, hold)
      const item = e.container?.first(-4) ?? null;
      if (item?.dna && EMPTY_HANDED.has(look.figure)) instances += SHAPES[heldLookOf(item.dna.id, item.dna.record).shape].length;
    } else instances += SHAPES[look.shape].length;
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

const site = await servePage();
const browser = await chromium.launch({
  executablePath: chromePath(),
  args: [
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer',
    '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist',
  ],
});
const problems = [];
let played = null;
let page = null;
const consoleErrors = [];
/** Opens a map in the page (capture mode, so the tools drive the frames) and waits for its first frame. */
const open = async (key, extra = '') => {
  consoleErrors.length = 0;
  site.requests.length = 0;
  await page.goto(`${site.url}?capture=1&map=${key}&w=${W}&h=${H}${extra}`);
  await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__, null, { timeout: 180000 });
  const result = await page.evaluate(() => ({ done: window.__RENDER_DONE__ ?? null, error: window.__RENDER_ERROR__ ?? null }));
  if (result.error) throw new Error(`${key}: the page did not start: ${result.error.split('\n')[0]}`);
  // the engine is not in the page: it was fetched from where the import map sends it
  for (const module of ['/stage/assets/entity.js', '/stage/assets/pbr3d.js']) if (!site.requests.includes(module)) problems.push(`${key}: the page did not load ${module} (it asked for ${site.requests.join(', ')})`);
  // the browser asks for /favicon.ico by itself unless the page names an icon, and the site has nothing at that address
  if (site.requests.includes('/favicon.ico')) problems.push(`${key}: the browser asked for /favicon.ico, which the site does not have (a 404 in every visitor's console)`);
  return result.done;
};

/**
 * A story map played: the page starts it, draws what is near the player and nothing else, shows the story's
 * objective, and the player walks when the ground is tapped.
 */
async function story(key) {
  await open(key, '&seed=1');
  const at = async (t) => page.evaluate(async (time) => {
    const frame = await window.__renderFrame(time, 20);
    const g = window.__game;
    const p = g.player;
    const near = g.sim.entities.filter((e) => !e.removed && e.parent < 0 && Math.abs(e.x - p.x) <= 28 && Math.abs(e.y - p.y) <= 28).length;
    return { ...window.__play.state(), blank: frame.blank, gpu: frame.errors ?? [], things: g.sim.entities.length, drawn: g.live.drawn.size, near, generated: g.sim.generated ? { ...g.sim.generated, made: undefined } : null, start: g.sim.map.settings.startPosition };
  }, t);
  const first = await at(0.5);
  if (first.blank) problems.push(`${key} played: the frame is blank`);
  if (first.gpu.length) problems.push(`${key} played: WebGPU reported ${first.gpu[0]}`);
  if (!first.generated || first.things < 3000) problems.push(`${key} played: the world was not generated (${first.things} things)`);
  if (!first.player || Math.hypot(first.player.x - Number(first.start.x), first.player.y - Number(first.start.y)) > 1) problems.push(`${key} played: the player is at ${first.player?.x},${first.player?.y}, the map starts at ${first.start.x},${first.start.y}`);
  if (!first.playerDrawn || first.figures < 2) problems.push(`${key} played: ${first.figures} figures are drawn, the player ${first.playerDrawn ? 'among them' : 'not'}`);
  if (first.loose.length) problems.push(`${key} played: nothing is drawn for ${first.loose.join(', ')}`);
  if (!(first.drawn > 20 && first.drawn <= first.near)) problems.push(`${key} played: ${first.drawn} things are drawn where ${first.near} stand near the player (${first.things} in all)`);
  if (!first.objective?.shown) problems.push(`${key} played: no objective is shown`);
  if (first.particles > 1500) problems.push(`${key} played: ${first.particles} particles at the start`);
  // a tap three cells on: the player walks, and the page still draws only what is near
  const walked = await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    for (const [dx, dy] of [[3, 0], [0, 3], [-3, 0], [0, -3], [3, 3], [-3, -3]]) {
      const x = Math.floor(p.x) + dx;
      const y = Math.floor(p.y) + dy;
      if (!g.sim.grid.walkable(p.dna, x, y)) continue;
      const node = g.sim.grid.node(x, y);
      if (node.ground || node.upper) continue;
      return window.__play.command({ type: 'move', x, y }).ok;
    }
    return false;
  });
  const later = await at(3.5);
  if (!walked) problems.push(`${key} played: no free cell near the player to walk to`);
  else if (Math.hypot(later.player.x - first.player.x, later.player.y - first.player.y) < 1.5) problems.push(`${key} played: the player was told to walk and stands at ${later.player.x},${later.player.y}`);
  if (later.blank || later.gpu.length) problems.push(`${key} played: after three seconds the frame is ${later.blank ? 'blank' : later.gpu[0]}`);
  if (consoleErrors.length) problems.push(`${key} played: the console shows ${consoleErrors[0].slice(0, 200)}`);
  if (shots) await page.screenshot({ path: path.join(shots, `${key}-played.png`) });
  return { things: first.things, drawn: first.drawn, figures: first.figures, objective: first.objective.shown, walked: Math.hypot(later.player.x - first.player.x, later.player.y - first.player.y) };
}

/** The battle played: one script, run by the page's own taps and clicks, against Node running the same moves. */
async function play(key) {
  const seed = 6;
  const from = 36;
  const seconds = 20;
  const sim = new Simulation(sheets, key, { seed, player: true });
  while (sim.time < from - 1e-9) sim.step(1 / 60);
  const plan = direct(sim, { seconds });
  const before = problems.length;
  const { stats } = await open(key, `&play=1&seed=${seed}&from=${from}`);
  if (stats.blank) problems.push('play: the first frame is blank');
  await page.evaluate((steps) => window.__play.script(steps), plan.steps);
  const states = [];
  for (let s = 1; s <= seconds; s++) {
    const state = await page.evaluate(async (t) => {
      const frame = await window.__renderFrame(t, 20);
      return { ...window.__play.state(), digest: window.__sim.digest(t).digest, blank: frame.blank };
    }, s);
    states.push(state);
    if (state.blank) problems.push(`play: the frame at ${s} s is blank`);
    if (state.digest !== plan.marks[s - 1]) problems.push(`play: at ${s} s the page holds ${state.digest} where Node holds ${plan.marks[s - 1]} for the same script`);
    if (shots && [2, 5, 9, 13, 19].includes(s)) await page.screenshot({ path: path.join(shots, `play-${String(s).padStart(2, '0')}s.png`) });
  }
  const at = (s) => states[s - 1];
  const has = (s, item) => at(s).items.filter((x) => x.startsWith(`${item}@`)).length;
  // the map's 13 (bow, ten arrows, machete, med kit) and the ten the script puts into the backpack at 0.5 s
  if (!at(1).player || at(1).items.length !== 23 || !at(1).items.includes('bow@1') || !at(1).items.includes('machete@-4')) problems.push(`play: at 1 s the backpack holds ${at(1).items.length} items (${at(1).items}), not the map's 13 and the script's 10`);
  if (at(2).panel !== 'recipes' || !(at(2).recipes > 5)) problems.push(`play: at 2 s the recipe panel is ${at(2).panel} with ${at(2).recipes} rows`);
  if (has(4, 'plank') !== 2 || has(4, 'stick') !== 0) problems.push(`play: at 4 s the backpack holds ${has(4, 'plank')} planks and ${has(4, 'stick')} sticks, not 2 and 0`);
  // the crate was double-tapped at 4.5 s: it is selected and being attacked, so its row of actions is Cancel alone
  if (at(5).selected !== plan.notes.crate || at(5).menu !== 'entity' || at(5).menuItems.join() !== 'cancel') problems.push(`play: at 5 s the selected thing is ${at(5).selected} (the crate is ${plan.notes.crate}) and its actions are ${at(5).menuItems}`);
  if (plan.notes.missed.length) problems.push(`play: the script found no button for ${plan.notes.missed.join(', ')}`);
  if (plan.notes.loot && !at(20).items.some((x) => x.startsWith(`${plan.notes.loot}@`))) problems.push(`play: the ${plan.notes.loot} the crate dropped was not picked up (${at(20).items})`);
  if (!at(20).items.includes('bow@-4')) problems.push(`play: at the end the bow is not in the hand (${at(20).items})`);
  if (!(plan.notes.shots > 0) || at(20).player.arrows >= 10) problems.push(`play: the script took ${plan.notes.shots} shots and ${at(20).player.arrows} arrows are left`);
  // the objective panel: the battle's one objective, or the wave objective while a wave is on — in the page, with its sentence
  if (!states.every((x) => ['Battle', 'LastWave'].includes(x.objective?.id) && x.objective.shown?.includes('守夜者'))) problems.push(`play: the objective panel does not show the battle's objective (${states.map((x) => `${x.objective?.id}:${x.objective?.shown}`).join(' | ')})`);
  if (!states.some((x) => x.objective?.id === 'LastWave')) problems.push('play: the wave objective never shows during the scripted battle');
  // particles stay a handful: a status emitter bursts every few seconds, and a puff stays where it was emitted
  if (!states.every((x) => x.particles < 1500)) problems.push(`play: too many particles are alive (${states.map((x) => x.particles).join(', ')})`);
  if (!states.every((x) => x.playerDrawn)) problems.push(`play: the player's figure is not drawn (${states.map((x) => x.playerDrawn).join(', ')})`);
  // the mark on what the player attacks: the script shoots, and while a shot is being aimed the mark and arrow show
  if (!states.some((x) => x.markers?.shown.reticle && x.markers?.shown.arrow && x.markers.aimed !== null && x.player.task !== null)) problems.push(`play: the mark on what the player attacks never shows (${states.map((x) => x.markers?.shown.reticle).join(', ')})`);
  if (states.some((x) => x.loose.includes('player_male'))) problems.push('play: the player has no look');
  if (!(at(20).reactions > 20) || !states.some((x) => x.particles > 0)) problems.push(`play: ${at(20).reactions} reactions played, ${Math.max(...states.map((x) => x.particles))} particles at most`);
  if (consoleErrors.length) problems.push(`play: the console shows ${consoleErrors[0].slice(0, 200)}`);
  const errors = states.flatMap((x) => x.errors);
  if (errors.length) problems.push(`play: WebGPU reported ${errors[0]}`);
  // a smaller window: the canvas is scaled down and the HUD with it — the same taps must land on the same things
  await page.setViewportSize({ width: 800, height: 450 });
  await open(key, `&play=1&seed=${seed}&from=${from}`);
  await page.evaluate((steps) => window.__play.script(steps), plan.steps);
  for (let s = 1; s <= 5; s++) {
    const state = await page.evaluate(async (t) => {
      const frame = await window.__renderFrame(t, 20);
      return { ...window.__play.state(), digest: window.__sim.digest(t).digest, blank: frame.blank };
    }, s);
    if (state.blank) problems.push(`play: the frame at ${s} s in the small window is blank`);
    if (state.digest !== plan.marks[s - 1]) problems.push(`play: in the 800 x 450 window at ${s} s the page holds ${state.digest} where Node holds ${plan.marks[s - 1]}`);
    if (s === 5 && (state.selected !== plan.notes.crate || state.menuItems.join() !== 'cancel')) problems.push(`play: in the small window at 5 s the selected thing is ${state.selected} with ${state.menuItems}`);
  }
  // what a tap shows, read from the picture: brackets round what the open menu is for (the crate, at 5 s), a
  // ripple where the ground is tapped, and the player's walk — two frames a quarter of a cycle apart
  const marks = await page.evaluate(async ([from]) => {
    const play = window.__play;
    const g = window.__game;
    const canvas = document.getElementById('view');
    const px = (point) => {
      const [x, y] = play.project(point);
      const d = canvas.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data;
      return [d[0], d[1], d[2]];
    };
    const frame = async (time) => {
      await window.__renderFrame(time - from, 20);
      return play.state();
    };
    // the four corners of the brackets (the middle of each corner's bars), and eight points of the ripple's ring.
    // A mark that is not shown has never been placed, so "without" is read where the thing it marks stands:
    // the same spot of the picture with the mark taken off, not a spot off the screen.
    const at = (m, x, z, scale) => (m.entity.isActive ? { p: m.entity.transform.position, s: m.entity.transform.scale[0] } : { p: [x, play.ground(x, z) + 0.05, z], s: scale });
    const corners = () => {
      // what is selected: what the brackets are round, or (if they are not shown) what was selected when the frame was read
      const e = g.sim.entity(open.markers.selected ?? open.selected);
      if (!e) return [];
      const { p, s } = at(g.markers.brackets, e.x + 0.5, e.y + 0.5, 1.4);
      const o = 0.4625 * s;
      return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => px([p[0] + a * o, p[1], p[2] + b * o]));
    };
    const ring = () => {
      const { p, s } = at(g.markers.ripple, cell.x + 0.5, cell.y + 0.5, 0.552);
      const r = 0.9 * s;
      return Array.from({ length: 8 }, (_, i) => px([p[0] + Math.cos((i / 8) * Math.PI * 2) * r, p[1], p[2] + Math.sin((i / 8) * Math.PI * 2) * r]));
    };
    const region = () => {
      const pose = g.live.pose(g.player);
      const [x, y] = play.project(pose.position);
      const left = Math.max(0, Math.round(x) - 70);
      const top = Math.max(0, Math.round(y) - 110);
      return canvas.getContext('2d').getImageData(left, top, 140, 140).data;
    };
    const open = await frame(5);
    const withBrackets = corners();
    g.taps.selectedId = -1; // the same frame with nothing selected: nothing but the brackets is gone
    await frame(5);
    const withoutBrackets = corners();
    // an empty cell near the player to tap: walkable, and nothing standing within a tile and a fifth of it (a
    // tap takes what is within a tile of the ground point). Nothing but this probe's own taps from here on.
    const p = g.player;
    g.setScript([]);
    let cell = null;
    for (const d of [2, 3, 4, 5]) {
      for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) {
        const x = Math.floor(p.x) + dx;
        const y = Math.floor(p.y) + dy;
        if (!g.sim.grid.walkable(p.dna, x, y)) continue;
        const clear = g.sim.entities.every((e) => !e.active || e.removed || e.parent >= 0 || e.dna === null || Math.hypot(e.x - x, e.y - y) > 1.2);
        if (clear) { cell = { x, y }; break; }
      }
      if (cell) break;
    }
    if (!cell) return { open, cell };
    play.click(cell.x, cell.y);
    const tapped = play.state().time;
    const rippling = await frame(tapped + 0.22);
    const withRipple = ring();
    g.markers.reset(); // the same frame with the marks taken off
    await frame(tapped + 0.22);
    const withoutRipple = ring();
    // the walk: a quarter of a cycle apart (0.2 s at the player's speed), the figure's own pixels
    const first = await frame(tapped + 0.4);
    const a = region();
    const second = await frame(tapped + 0.6);
    const b = region();
    let moved = 0;
    for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) moved++;
    return { open, cell, withBrackets, withoutBrackets, rippling: rippling.markers, withRipple, withoutRipple, walk: [first.walk, second.walk], moved: moved / (a.length / 4) };
  }, [from]);
  const apart = (a, b) => Math.max(0, ...a.map((c, i) => (b[i] ? Math.abs(c[0] - b[i][0]) + Math.abs(c[1] - b[i][1]) + Math.abs(c[2] - b[i][2]) : 0)));
  if (marks.open.markers?.selected === null || !marks.open.markers?.shown.brackets) problems.push(`play: the crate's menu is open and the brackets are ${JSON.stringify(marks.open.markers?.shown)}`);
  if (!(apart(marks.withBrackets ?? [], marks.withoutBrackets ?? []) > 60)) problems.push(`play: the brackets round the selected crate do not show in the picture (${marks.withBrackets} against ${marks.withoutBrackets})`);
  if (!marks.cell) problems.push('play: there is no empty cell near the player to tap');
  else {
    if (!marks.rippling?.shown.ripple || !marks.rippling?.ripple) problems.push(`play: after a tap on the ground the ripple is ${JSON.stringify(marks.rippling)}`);
    if (!(apart(marks.withRipple, marks.withoutRipple) > 40)) problems.push(`play: the ripple of a tap does not show in the picture (${marks.withRipple} against ${marks.withoutRipple})`);
    const [w1, w2] = marks.walk;
    if (w1.clip !== 'walk' || w2.clip !== 'walk') problems.push(`play: the player is walking and plays ${w1.clip} then ${w2.clip}`);
    else if (Math.abs(w1.phase - (w1.dist / w1.cycle) % 1) > 1e-9 || Math.abs(w2.phase - (w2.dist / w2.cycle) % 1) > 1e-9) problems.push(`play: the walk is at phase ${w1.phase} and ${w2.phase} where the ground covered says ${(w1.dist / w1.cycle) % 1} and ${(w2.dist / w2.cycle) % 1}`);
    if (!(marks.moved > 0.015)) problems.push(`play: a quarter of a walk cycle changes ${(marks.moved * 100).toFixed(2)} % of the picture around the player, so the walk does not read`);
  }
  // a particle's colour: a red chip over the player must show red (colours are 0..1; above 1 the renderer clips to white)
  const red = await page.evaluate(async () => {
    const play = window.__play;
    const fx = play.fx();
    const at = [play.state().player.x + 0.5, 1.3, play.state().player.y + 0.5];
    // a red chip, put through the game's own particle code (so that the colour it hands the renderer is what is read)
    fx.particles.live.push({
      def: { throw: false, minOffset: [0, 0], maxOffset: [0, 0], minDirection: [0, 0], maxDirection: [0, 0], speed: [0, 0], maxSpeed: [0, 0], startSize: 0.6, endSize: 0.6, startColor: [1, 0, 0, 1], endColor: [1, 0, 0, 1], time: [100, 100], delay: [0, 0], fadeInTime: 0, pow4: false, sprite: 'Shrapnel', gravity: 0 },
      x: at[0], y: at[1], z: at[2], age: 0, life: 100, tile: 1, scale: 1, follow: null, fx: 0, fy: 0, rgb: [255, 0, 0], alpha: 1, size: 0.6, size0: 0.6, size1: 0.6, ox: 0, oz: 0, dx: 0, dz: 0,
    });
    await window.__renderFrame(6, 20);
    const [x, y] = play.project(at);
    const c = document.getElementById('view');
    const d = c.getContext('2d').getImageData(Math.round(x), Math.round(y), 1, 1).data;
    return [d[0], d[1], d[2]];
  });
  if (!(red[0] > 150 && red[1] < 100 && red[2] < 100)) problems.push(`play: a red particle shows as rgb(${red})`);
  const box = await page.evaluate(() => {
    const c = document.getElementById('view').getBoundingClientRect();
    const u = document.getElementById('ui').getBoundingClientRect();
    return { canvas: [c.left, c.top, c.width, c.height], ui: [u.left, u.top, u.width, u.height] };
  });
  if (box.canvas.some((v, i) => Math.abs(v - box.ui[i]) > 1)) problems.push(`play: the HUD sits at ${box.ui} where the canvas is ${box.canvas}`);
  await page.setViewportSize({ width: W, height: H });
  const ui = await page.evaluate(() => ({
    tiles: document.querySelectorAll('[data-part="hotbar"] .tile').length,
    bars: document.querySelector('[data-part="bars"]').textContent,
    wave: document.querySelector('[data-part="wave"]').textContent,
    hint: document.querySelector('[data-part="hint"]').textContent,
  }));
  if (ui.tiles !== 25) problems.push(`play: the hotbar shows ${ui.tiles} tiles, not 5 equipment slots and 20 backpack slots`);
  if (!/生命 \d+\/250/.test(ui.bars) || !/耐力 \d+\/200/.test(ui.bars)) problems.push(`play: the bars read "${ui.bars}"`);
  if (!/第 \d+ 波/.test(ui.wave)) problems.push(`play: the wave line reads "${ui.wave}"`);
  // the player goes down: it is still drawn, doubled over; the card offers「重生」; a click on it puts the player
  // beside a shelter, whole, with what it carried left where it fell
  const fallen = await page.evaluate(async () => {
    const play = window.__play;
    const g = window.__game;
    const p = g.player;
    const card = () => document.querySelector('[data-part="banner"]').textContent;
    const button = () => Boolean(document.querySelector('[data-part="banner"] [data-kind="respawn"]'));
    const t0 = play.state().time - Number(new URLSearchParams(location.search).get('from') ?? 0);
    p.health = 0;
    await window.__renderFrame(t0 + 0.5, 20);
    const down = { ...play.state(), card: card(), button: button(), carried: p.container.all().length, at: [p.x, p.y] };
    const pressed = play.press({ kind: 'respawn' });
    await window.__renderFrame(t0 + 0.7, 20);
    const up = { ...play.state(), card: card(), button: button(), carried: p.container.all().length, at: [p.x, p.y], max: p.dna.maxHealth };
    return { down, pressed, up };
  });
  {
    const { down, pressed, up } = fallen;
    if (!down.player.down || !down.playerDrawn || down.walk.clip !== 'down') problems.push(`play: at health 0 the player is ${down.player.down ? 'down' : 'not down'}, ${down.playerDrawn ? 'drawn' : 'not drawn'}, playing ${down.walk.clip}`);
    if (!down.button || !down.card.includes('重生')) problems.push(`play: while the player is down the card reads "${down.card}"`);
    if (!pressed) problems.push('play: the「重生」button could not be clicked');
    if (up.player.down || up.player.health !== up.max || up.carried !== 0 || up.button) problems.push(`play: after「重生」the player is ${JSON.stringify(up.player)}, carries ${up.carried}, and the card reads "${up.card}"`);
    if (up.at[0] === down.at[0] && up.at[1] === down.at[1]) problems.push('play: after「重生」the player stands where it fell');
    if (up.walk.clip === 'down') problems.push('play: after「重生」the figure is still doubled over');
  }
  if (problems.length === before) {
    console.log(`play: ${plan.steps.length} scripted steps through the page's taps and clicks; ${plan.notes.crafted} planks crafted, a crate opened, ${plan.notes.picked} item picked up, ${plan.notes.shots} arrows shot, ${plan.notes.kills} kills; ${at(20).reactions} reactions, up to ${Math.max(...states.map((x) => x.particles))} particles; the page holds what Node holds at every second`);
  }
  return { plan, states, ui };
}

try {
  page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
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
    if (only === 'play') break;
    const world = buildWorld(sheets, key);
    const { stats, world: seen } = await open(key, '&play=0');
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
    if (key === 'battle_island') played = await play(key);
    if (key === 'archipelago') {
      const s = await story(key);
      console.log(`${key} played: ${s.things} things in the world, ${s.drawn} drawn near the player with ${s.figures} figures; the panel reads "${s.objective}"; the player walked ${s.walked.toFixed(1)} cells`);
    }
    console.log(`${key}: ${seen.size}x${seen.size}, ${seen.things} things in ${seen.instances} instances and ${seen.geometries} geometries, one draw; ${seen.agents} figures in one crowd draw${swing === null ? '' : `, swing changes ${(swing * 100).toFixed(1)} % of the frame around it`}; ${frame.colours} colours, ${(frame.lit * 100).toFixed(0)} % lit; ${patch.terrain.id} at ${patch.x},${patch.y} shows rgb(${centre}) for the sheet's rgb(${want})`);
  }
  if (only === 'play' && sheets.maps.battle_island?.terrain) await play('battle_island');
} finally {
  await browser.close();
  await site.close();
}
void played;
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems.slice(0, 20)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('\nevery map renders');
