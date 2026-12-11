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
import { EMPTY_HANDED } from '../src/figure.js';
import { SHAPES, heldLookOf, lookOf } from '../src/props.js';
import { SimulationView, groundAt, handMatrix } from '../src/show.js';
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
  const instances = new Map(); // instance id -> { geometry, color, matrix }: what the batch draws
  const geometries = new Map();
  return {
    crowds,
    instances,
    batch: {
      addInstance: (geometry, pose) => {
        instances.set(next, { geometry, color: pose?.color, matrix: null });
        return next++;
      },
      setPoseAt() {},
      setVisibleAt() {},
      setMatrixAt: (id, m) => {
        instances.get(id).matrix = Array.from(m);
      },
      deleteInstance: (id) => instances.delete(id),
      instanceCount: 0,
    },
    parts: (shape) => (SHAPES[shape] ?? []).map((part) => ({ color: part[part.length - 1].color })), // as buildShapes gives them
    // a geometry's id says which shape and which part of it: "heldBow#2"
    shapeIds: (shape) => (SHAPES[shape] ?? []).map((_, i) => {
      const id = `${shape}#${i}`;
      geometries.set(id, shape);
      return id;
    }),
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

// ── what a figure holds is in its hand ──
{
  const sim = new Simulation(sheets, 'battle_island', { seed: 1, player: true });
  const view = fakeView(KINDS);
  const live = new SimulationView(view, world, sim);
  const p = sim.player;
  /** The instances that draw what `e` holds (the player, unless said). */
  const held = (e = p) => {
    live.sync();
    const ids = live.held.get(e.id)?.ids ?? [];
    return ids.map((id) => view.instances.get(id));
  };
  const everyHeld = () => {
    live.sync();
    return [...view.instances.values()].filter((i) => String(i.geometry).startsWith('held'));
  };
  const shapeOf = (list) => [...new Set(list.map((i) => String(i.geometry).split('#')[0]))].join();
  const at = (i) => i.matrix.slice(12, 15);
  // the map starts the player with a machete in the hand
  let now = held();
  if (p.container.first(-4)?.dna.id !== 'machete' || shapeOf(now) !== 'heldBlade' || now.length !== SHAPES.heldBlade.length) fail(`with a machete in the hand the page draws ${now.length} parts of "${shapeOf(now)}"`);
  else {
    const pose = live.pose(p);
    const [x, y, z] = at(now[0]);
    const off = Math.hypot(x - pose.position[0], z - pose.position[2]);
    const up = y - pose.position[1];
    if (!(off > 0.1 && off < 0.45) || !(up > 0.2 && up < 0.6)) fail(`the machete is ${off.toFixed(2)} tiles from the figure's feet and ${up.toFixed(2)} above them: not in a hand`);
    if (now.some((i) => i.matrix.join() !== now[0].matrix.join())) fail('the parts of what is held are not moved together');
    if (now[now.length - 1].color !== heldLookOf('machete').colors[0]) fail(`the blade is drawn in ${now[now.length - 1].color}`);
    // it is on the figure's right: with the figure facing +z (yaw 0) its right is −x
    p.facingX = 0;
    p.facingY = 1;
    const facing = at(held()[0]);
    if (!(facing[0] - live.pose(p).position[0] < -0.1)) fail(`facing +z the machete is at x ${(facing[0] - live.pose(p).position[0]).toFixed(2)} from the figure: not on its right`);
    p.facingX = 1;
    p.facingY = 0;
    const turned = at(held()[0]);
    if (!(turned[2] - live.pose(p).position[2] > 0.1)) fail(`facing +x the machete is at z ${(turned[2] - live.pose(p).position[2]).toFixed(2)} from the figure: it did not turn with it`);
  }
  // it moves with the hand: a blow lifts it over the head
  const heights = [];
  for (const age of [0.02, 0.3, 0.48, 0.66]) {
    p.attackAt = sim.time - age;
    heights.push(at(held()[0])[1] - live.pose(p).position[1]);
  }
  p.attackAt = -100;
  if (!(Math.max(...heights) > heights[0] + 0.3)) fail(`through a blow the machete's grip is ${heights.map((h) => h.toFixed(2)).join(', ')} above the feet: it does not rise with the hand`);
  // the matrix is the hand's: a point of the hand's space lands where the figure's own bone puts it
  const m = handMatrix([10, 2, 20], 0, 1, 'idle', 0);
  const n = handMatrix([10, 2, 20], Math.PI / 2, 2, 'idle', 0);
  const d = [m[12] - 10, m[13] - 2, m[14] - 20];
  const e = [n[12] - 10, n[13] - 2, n[14] - 20];
  if (Math.abs(e[0] - 2 * d[2]) > 1e-4 || Math.abs(e[2] + 2 * d[0]) > 1e-4 || Math.abs(e[1] - 2 * d[1]) > 1e-4) fail(`turned a quarter and twice as large, the hand is at ${e.map((v) => v.toFixed(3))} for ${d.map((v) => v.toFixed(3))}`);
  const len = Math.hypot(n[0], n[1], n[2]);
  if (Math.abs(len - 2) > 1e-4) fail(`a figure twice as large holds a thing ${len.toFixed(3)} times as large`);
  // the krafteer of the battle holds a bow, and is drawn with one; the enemies' weapons are parts of their own
  // figures, and nothing is drawn in their hands
  const hero = sim.entities.find((x) => x.dna.id === 'battle_krafteer');
  const heroHolds = held(hero);
  if (hero.container.first(-4)?.dna.id !== 'npc_bow' || shapeOf(heroHolds) !== 'heldBow') fail(`the krafteer holds ${hero.container.first(-4)?.dna.id} and is drawn with "${shapeOf(heroHolds)}"`);
  if (everyHeld().length !== heroHolds.length + held().length) fail(`${everyHeld().length} held parts are drawn, the player's and the krafteer's are ${heroHolds.length + held().length}`);
  // an enemy's weapon is a part of its figure: were one to carry something in its hand slot, nothing more is drawn
  const isFoe = (x) => x.active && !x.removed && x.dna && x.parent < 0 && live.isFigure(x) && !EMPTY_HANDED.has(lookOf(x.dna.id, x.dna.record).figure);
  for (let i = 0; i < 60 * 120 && !sim.entities.some(isFoe); i++) sim.step(1 / 60);
  const foe = sim.entities.find(isFoe);
  if (!foe) fail('the battle has no enemy to look at');
  else {
    const own = foe.container;
    foe.container = { first: (slot) => (slot === -4 ? p.container.first(-4) : null) };
    const all = everyHeld().length;
    foe.container = own;
    if (live.held.has(foe.id) || all !== heroHolds.length + held().length) fail(`${foe.dna.id}, whose weapon is part of its figure, is drawn holding a second one`);
    live.sync();
  }
  // another item: other parts; an empty hand: nothing
  const bow = sim.itemsOf(p).find((i) => i.dna.id === 'bow');
  command(p, { type: 'equip', itemId: bow.id });
  for (let i = 0; i < 30; i++) sim.step(1 / 60);
  now = held();
  if (shapeOf(now) !== 'heldBow' || now.length !== SHAPES.heldBow.length) fail(`with the bow in the hand the page draws ${now.length} parts of "${shapeOf(now)}"`);
  command(p, { type: 'unequip', itemId: bow.id });
  for (let i = 0; i < 30; i++) sim.step(1 / 60);
  now = held();
  if (p.container.first(-4) !== null || now.length !== 0) fail(`with an empty hand the page still draws ${now.length} held parts`);
  // every record that can go into a hand has a look whose colours cover the parts that fix none
  for (const dna of sim.registry.dnas.values()) {
    if (dna.equip !== -4) continue;
    const look = heldLookOf(dna.id, dna.record);
    const open = (SHAPES[look.shape] ?? []).filter((part) => part[part.length - 1].color === undefined).length;
    if (!SHAPES[look.shape] || look.colors.length !== open) fail(`${dna.id} in a hand is "${look.shape}" with ${look.colors.length} colours for ${open} parts that need one`);
  }
  // the dead are not drawn holding anything, and a restart takes what was held away
  live.restart(new Simulation(sheets, 'battle_island', { seed: 2, player: true }));
  const fresh = [...live.held.values()].reduce((n, d) => n + d.ids.length, 0);
  const left = [...view.instances.values()].filter((i) => String(i.geometry).startsWith('held')).length;
  if (live.held.size !== 2 || left !== fresh) fail(`after a restart ${live.held.size} figures hold something (the new player and the new krafteer should) and ${left} held parts are in the scene for their ${fresh}`);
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
console.log('figures face the way they walk, a blow leans in and comes back, what a figure holds is in its hand, a tap hits the body under it — the view holds');
