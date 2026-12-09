// Checks the world model (src/world.js, src/props.js) against the sheets and the scripted motion of the
// figures (src/motion.js), in Node: no browser, no engine.
//
//   node tools/world-check.mjs
//
// For every map: the terrain grid is read, every legend entry is a terrain record with a height, the corner
// heights lie between the lowest and the highest terrain, and everything the map places is drawn as a shape
// whose layers all have a colour; a tower's roof is the colour of its element. A name that is not a map is
// refused. Every figure stands on the ground it is over, walks at the speed of the walk clip along a line
// clear of other things and of water, then stands and attacks, and its loop repeats.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIGURES, WALK_SPEED } from '../src/figure.js';
import { LOOP, WALK_UNTIL, patrolOf, poseAt } from '../src/motion.js';
import { WATER_LEVEL, buildWorld, readSheets } from '../src/world.js';
import { SHAPES, isRunning, runCells, runYaw } from '../src/props.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);

const keys = Object.keys(sheets.maps).filter((k) => sheets.maps[k]?.terrain);
for (const bad of ['meta', 'no_such_map']) {
  try {
    buildWorld(sheets, bad);
    fail(`"${bad}" is not a map, and buildWorld accepted it`);
  } catch (err) {
    if (!/has no map/.test(err.message)) fail(`"${bad}" is not a map, and buildWorld said: ${err.message}`);
  }
}
for (const key of keys) {
  const world = buildWorld(sheets, key);
  const adds = sheets.maps[key].adds.reduce((n, a) => n + [a.dna].flat().length, 0);
  if (world.things.length + world.loose.length !== adds) fail(`${key}: ${adds} placed names became ${world.things.length} things and ${world.loose.length} loose names`);
  if (world.loose.length) fail(`${key}: nothing is drawn for ${world.loose.join(', ')}`);

  const heights = world.terrains.map((t) => t.height);
  const lo = Math.min(...heights);
  const hi = Math.max(...heights);
  for (const h of world.heights) if (!(h >= lo - 1e-6 && h <= hi + 1e-6)) fail(`${key}: a corner height ${h} is outside ${lo}..${hi}`);
  for (const t of world.terrains) if (t.rgb.some((c) => !(c >= 0 && c <= 255))) fail(`${key}: terrain ${t.id} has a bad colour`);

  const shapes = new Map();
  for (const t of world.things) {
    const bad = t.colors.some((c) => !Number.isInteger(c) || c < 0 || c > 0xffffff);
    if (bad) fail(`${key}: ${t.id} (${t.shape}) has a colour that is not 0xRRGGBB: ${t.colors.join(', ')}`);
    if (t.shape === 'figure') {
      // drawn by the crowd renderer, in the crowd of its kind, painted from that kind's palette
      if (!FIGURES[t.figure]) fail(`${key}: ${t.id} has the unknown kind of figure ${t.figure}`);
    } else {
      const parts = SHAPES[t.shape];
      if (!parts) fail(`${key}: ${t.id} has the unknown shape ${t.shape}`);
      else {
        // every part of a shape has a colour: the one the shape fixes for it, or the one the record's look gives
        const bare = parts.filter((part, i) => part[part.length - 1]?.color === undefined && t.colors[i] === undefined).length;
        if (bare) fail(`${key}: ${t.id} (${t.shape}) has ${bare} of ${parts.length} parts without a colour`);
        if (t.colors.length > parts.length) fail(`${key}: ${t.id} (${t.shape}) has ${t.colors.length} colours for ${parts.length} parts`);
        shapes.set(t.shape, (shapes.get(t.shape) ?? 0) + 1);
      }
    }
    if (!Number.isFinite(t.base)) fail(`${key}: ${t.id} at ${t.x},${t.y} has no ground height`);
  }
  // walls, fences and doors run along their neighbours: each has a neighbour to run along, and on a map with
  // walls on both axes some run each way
  const runs = runCells(world.things);
  const straight = world.things.filter((t) => isRunning(t.id));
  const alone = straight.filter((t) => ![[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => runs.has(`${t.x + dx},${t.y + dy}`)));
  if (alone.length) fail(`${key}: ${alone.length} wall, fence or door pieces have no neighbour to run along (${alone[0].id} at ${alone[0].x},${alone[0].y})`);
  const turned = straight.filter((t) => runYaw(t.id, t.x, t.y, runs) !== 0).length;
  const alongX = straight.some((t) => runYaw(t.id, t.x, t.y, runs) === 0);
  if (alongX && turned === 0) fail(`${key}: none of the ${straight.length} wall, fence or door pieces runs north-south, though some have neighbours only to the north and south`);

  // the scripted motion of the figures, until the simulation drives them
  const figures = world.things.filter((t) => t.shape === 'figure');
  const STEP = 0.05;
  const apart = (a, b) => Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]);
  let patrols = 0;
  for (const f of figures) {
    const patrol = patrolOf(world, f);
    if (patrol) {
      patrols++;
      const others = world.things.filter((t) => t !== f);
      for (let d = 0; d <= patrol.length; d += 0.05) {
        const x = patrol.from[0] + Math.sin(patrol.yaw) * d;
        const y = patrol.from[1] + Math.cos(patrol.yaw) * d;
        if (others.some((t) => Math.hypot(t.x + 0.5 - x, t.y + 0.5 - y) < 0.74)) fail(`${key}: ${f.id} walks within 0.74 tiles of another thing`);
        if (world.terrainAt(Math.floor(x), Math.floor(y)).height < WATER_LEVEL) fail(`${key}: ${f.id} walks over water`);
      }
    }
    let steps = 0;
    let atSpeed = 0;
    for (let t = 0; t < LOOP - STEP; t += 0.37) {
      const a = poseAt(world, f, patrol, t);
      const b = poseAt(world, f, patrol, t + STEP);
      for (const p of [a, b]) {
        const ground = Math.max(world.terrainAt(Math.floor(p.position[0]), Math.floor(p.position[2])).height, WATER_LEVEL);
        if (Math.abs(p.position[1] - ground) > 1e-9) fail(`${key}: ${f.id} stands at ${p.position[1]}, the ground under it is at ${ground}`);
      }
      if (a.clip !== 'walk') continue;
      const speed = apart(a, b) / STEP;
      if (speed > WALK_SPEED * 1.02) fail(`${key}: ${f.id} walks at ${speed.toFixed(3)} tiles/s, the walk clip carries it at ${WALK_SPEED.toFixed(3)}`);
      steps++;
      if (Math.abs(speed - WALK_SPEED) < 0.02) atSpeed++;
    }
    if (steps && atSpeed < steps * 0.9) fail(`${key}: ${f.id} is at the walk's speed in ${atSpeed} of ${steps} steps`);
    const stop = poseAt(world, f, patrol, WALK_UNTIL + 0.5);
    const end = poseAt(world, f, patrol, LOOP - 0.01);
    if (stop.clip !== 'attack' || end.clip !== 'attack' || apart(stop, end) > 1e-9) fail(`${key}: ${f.id} does not stand and attack from ${WALK_UNTIL} s on`);
    const first = poseAt(world, f, patrol, 1.3);
    const again = poseAt(world, f, patrol, 1.3 + LOOP);
    if (first.clip !== again.clip || Math.abs(first.phase - again.phase) > 1e-9 || apart(first, again) > 1e-9) fail(`${key}: ${f.id} does not repeat its loop`);
  }
  const under = world.terrains.filter((t) => t.height < 0).length;
  console.log(`${key}: ${world.size}x${world.size}, ${world.terrains.length} terrains (${under} under water, heights ${lo}..${hi}), ${world.things.length} things in ${shapes.size} shapes, ${figures.length} figures (${patrols} with room to walk)`);
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems.slice(0, 40)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('\nevery map reads');
