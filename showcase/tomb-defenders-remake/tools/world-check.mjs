// Checks the world model (src/world.js, src/props.js) against the sheets, in Node: no browser, no engine.
//
//   node tools/world-check.mjs
//
// For every map: the terrain grid is read, every legend entry is a terrain record with a height, the corner
// heights lie between the lowest and the highest terrain, and everything the map places is drawn as a shape
// whose layers all have a colour; a tower's roof is the colour of its element. A name that is not a map is
// refused.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWorld, readSheets } from '../src/world.js';
import { PALETTE, SHAPES } from '../src/props.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);

// A tower's roof is the colour of its element, and its body wood or stone.
const ROOF_OF = {
  arrow_tower: 'arrow', stone_arrow_tower: 'arrow', fire_tower: 'fire', stone_fire_tower: 'fire',
  ice_tower: 'ice', stone_ice_tower: 'ice', poison_arrow_tower: 'poison', stone_poison_arrow_tower: 'poison',
};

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
    const layers = SHAPES[t.shape];
    if (!layers) fail(`${key}: ${t.id} has the unknown shape ${t.shape}`);
    else if (t.colors.length !== layers.length) fail(`${key}: ${t.id} (${t.shape}) has ${t.colors.length} colours for ${layers.length} layers`);
    else if (t.colors.some((c) => !Number.isInteger(c) || c < 0 || c > 0xffffff)) fail(`${key}: ${t.id} (${t.shape}) has a colour that is not 0xRRGGBB: ${t.colors.join(', ')}`);
    else if (t.shape === 'tower' && t.colors[1] !== PALETTE[ROOF_OF[t.id]]) fail(`${key}: ${t.id} has the roof 0x${t.colors[1].toString(16)}, not the ${ROOF_OF[t.id]} colour`);
    shapes.set(t.shape, (shapes.get(t.shape) ?? 0) + 1);
    if (!Number.isFinite(t.base)) fail(`${key}: ${t.id} at ${t.x},${t.y} has no ground height`);
  }
  const under = world.terrains.filter((t) => t.height < 0).length;
  console.log(`${key}: ${world.size}x${world.size}, ${world.terrains.length} terrains (${under} under water, heights ${lo}..${hi}), ${world.things.length} things in ${shapes.size} shapes`);
}

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems.slice(0, 40)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('\nevery map reads');
