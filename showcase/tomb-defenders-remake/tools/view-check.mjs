// Checks what the picture does with the simulation, in Node, with a stand-in for the scene: no browser, no GPU.
//
//   node tools/view-check.mjs
//
// A figure faces the way it walks: the yaw the crowd is given follows the simulation's facing in all four
// directions. Who strikes leans towards the target and comes back, and never past it; who shoots stands still.
// A tap hits the body under it and nothing else: the bare ground beside a thing, in its own cell, is ground.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIGURE_RADIUS, THING_RADIUS } from '../src/play.js';
import { pickBody, projectTo } from '../src/pointer.js';
import { cameraPose } from '../src/render.js';
import { SimulationView, groundAt } from '../src/show.js';
import { command } from '../src/sim/player.js';
import { Simulation } from '../src/sim/world.js';
import { buildWorld, readSheets } from '../src/world.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(root, 'data', `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);

/** A scene that only remembers what it is told: the crowds' agents and the batch's instances. */
function fakeView(kinds) {
  const crowds = new Map();
  for (const kind of kinds) crowds.set(kind, { scale: 1, crowd: { capacity: 64, count: 0, agents: [], setAgent(slot, a) { this.agents[slot] = a; } } });
  let next = 0;
  return {
    crowds,
    batch: { addInstance: () => next++, setPoseAt() {}, setVisibleAt() {}, instanceCount: 0 },
    parts: () => [],
    shapeIds: () => [],
    pose: null,
  };
}
const KINDS = ['castaway1', 'castaway2', 'castaway3', 'castaway4', 'krafteer', 'skeleton', 'archer', 'leader', 'leaderFire', 'leaderIce', 'healer', 'heavy', 'boss', 'spectre', 'golem'];
const world = buildWorld(sheets, 'battle_island');

// ── a figure faces the way it walks ──
{
  const sim = new Simulation(sheets, 'battle_island', { seed: 1, player: true });
  const view = fakeView(KINDS);
  const live = new SimulationView(view, world, sim);
  const p = sim.player;
  const agentOf = () => {
    live.sync();
    const slot = live.figures.filter((e) => live.isFigure(e) && view.crowds.get('castaway1') && e.dna.id === p.dna.id).indexOf(p);
    return view.crowds.get('castaway1').crowd.agents[Math.max(0, slot)];
  };
  const first = agentOf();
  if (typeof first?.yawRad !== 'number') fail(`the crowd is given no yawRad for the player (it got the keys ${Object.keys(first ?? {}).join(', ')})`);
  const yaws = [];
  for (const [dx, dy] of typeof first?.yawRad === 'number' ? [[3, 0], [0, 3], [-3, 0], [0, -3]] : []) {
    command(p, { type: 'move', x: Math.floor(p.x) + dx, y: Math.floor(p.y) + dy });
    let seen = null;
    let from = null;
    let to = null;
    for (let i = 0; i < 80; i++) {
      if (i === 8) from = [p.x, p.y];
      sim.step(1 / 60);
      if (i === 8) {
        seen = agentOf();
        to = [p.x, p.y];
      }
    }
    // a moment after it set off it walks (round what is in its way): it is turned the way that step went
    const way = Math.atan2(to[0] - from[0], to[1] - from[1]);
    const off = Math.abs(Math.atan2(Math.sin(seen.yawRad - way), Math.cos(seen.yawRad - way)));
    if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 1e-3) fail(`asked to walk ${dx},${dy} the figure does not move`);
    else if (!(off < 0.05)) fail(`walking ${dx},${dy} the figure is turned ${seen.yawRad.toFixed(2)} rad while it moves towards ${way.toFixed(2)}`);
    if (seen.clip !== 'walk') fail(`walking ${dx},${dy} the figure plays ${seen.clip}`);
    yaws.push(seen.yawRad);
  }
  if (yaws.length && new Set(yaws.map((y) => y.toFixed(1))).size < 3) fail(`walking four ways the figure is turned ${yaws.map((y) => y.toFixed(2)).join(', ')}: it does not turn`);
}

// ── who strikes leans in, and comes back ──
{
  const sim = new Simulation(sheets, 'battle_island', { seed: 1, player: true });
  const live = new SimulationView(fakeView(KINDS), world, sim);
  const p = sim.player;
  const stand = (gap, sample) => {
    const target = { x: p.x + gap, y: p.y, projectile: false };
    p.task = { target };
    const out = [];
    for (const age of sample) {
      p.attackAt = sim.time - age;
      out.push(live.pose(p).position[0] - (p.x + 0.5));
    }
    p.task = null;
    p.attackAt = -100;
    return out;
  };
  const [start, mid, late] = stand(1.5, [0, 0.22, 0.5]);
  if (Math.abs(start) > 1e-6 || Math.abs(late) > 1e-6) fail(`a blow starts ${start.toFixed(2)} and ends ${late.toFixed(2)} tiles off the striker's place`);
  if (!(mid > 0.4 && mid <= 0.8)) fail(`at the middle of a blow across 1.5 tiles the striker leans ${mid.toFixed(2)} tiles`);
  for (const gap of [0.8, 1.1, 1.56]) {
    const lean = Math.max(...stand(gap, [0.1, 0.2, 0.22, 0.3]));
    if (lean > gap - 0.65) fail(`across ${gap} tiles the striker leans ${lean.toFixed(2)}: into the target`);
  }
  if (Math.max(...stand(6, [0.1, 0.22, 0.3]).map(Math.abs)) > 1e-6) fail('who shoots from six tiles leans');
  if (Math.max(...stand(0.5, [0.1, 0.22]).map(Math.abs)) > 1e-6) fail('who strikes from half a tile leans');
}

// ── a tap hits the body under it ──
{
  const canvas = { width: 1280, height: 720 };
  const at = [33.5, 0, 32.5];
  const view = { pose: { ...cameraPose(at, canvas.width / canvas.height, 1.7), target: at } };
  const figure = { x: 33, y: 32, figure: true };
  const crate = { x: 35, y: 32, figure: false };
  const behind = { x: 32.4, y: 31.4, figure: true }; // up the screen from the first, and farther from the camera
  const opts = { heightOf: (e) => (e.figure ? 0.9 : 0.6), radiusOf: (e) => (e.figure ? FIGURE_RADIUS : THING_RADIUS) };
  const pick = (list, wx, wy, wz) => pickBody(view, canvas, world, list, ...projectTo(view, canvas, [wx, wy, wz]), opts);
  const g = (e) => groundAt(world, e.x + 0.5, e.y + 0.5);
  if (pick([figure, crate], 33.5, g(figure) + 0.45, 32.5) !== figure) fail('a tap on the middle of a figure misses it');
  if (pick([figure, crate], 33.5, g(figure) + 0.88, 32.5) !== figure) fail('a tap on a figure\'s head misses it');
  if (pick([figure, crate], 35.5, g(crate) + 0.3, 32.5) !== crate) fail('a tap on a crate misses it');
  // the ground of the figure's own cell, away from its body: this used to open the figure's menu
  for (const [dx, dz] of [[0.45, 0.45], [-0.45, 0.4], [0.45, -0.45], [0.6, 0], [0, 0.6]]) {
    const hit = pick([figure, crate], 33.5 + dx, g(figure), 32.5 + dz);
    if (hit) fail(`a tap on the ground ${dx},${dz} from a figure hits ${hit === figure ? 'the figure' : 'the crate'}`);
  }
  if (pick([figure, crate], 34.5, g(figure), 32.5) !== null) fail('a tap on the empty cell between a figure and a crate hits one of them');
  // two bodies under one pixel: the one in front
  const both = pick([behind, figure], 33.5, g(figure) + 0.8, 32.5);
  if (both !== figure) fail('of two bodies under a tap, the one behind is hit');
}

if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  for (const p of problems.slice(0, 20)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('figures face the way they walk, a blow leans in and comes back, a tap hits the body under it — the view holds');
