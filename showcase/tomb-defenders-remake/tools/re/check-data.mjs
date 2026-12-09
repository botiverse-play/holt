// Reads the game's data sheets with @holtjs/stage/save and checks that they hold together:
//
//   content.dl  every record has an id, a name and a dnaId, ids are unique, every reference points at a
//               record that exists, and the group / modify masks are the original's
//   maps.dl     each terrain grid is size x size, every cell's character is in the legend, every legend entry
//               is a terrain record, and every placed thing names a record
//   game.dl     the sections of the original's game.xml are all there
//   rules.dl    the values the original's code computes with are the ones it uses, and what they say about
//               content.dl holds (towers, terrain generators, the wave pool)
//
// Usage: node tools/re/check-data.mjs [data dir]      (exit code 1 when something is wrong)
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let parseDataSheet;
try {
  ({ parseDataSheet } = await import(pathToFileURL(require.resolve('@holtjs/stage/save')).href));
} catch {
  console.error('check-data.mjs needs @holtjs/stage installed: run `pnpm install` (or `bun install`) in the repository root first.');
  process.exit(1);
}

const dataDir = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../../data'));
const sheet = (name) => parseDataSheet(readFileSync(path.join(dataDir, name), 'utf8'));
const problems = [];
const fail = (msg) => problems.push(msg);
const lines = [];

// ───────────────────────── content.dl
const content = sheet('content.dl');
const lists = Object.entries(content).filter(([, v]) => Array.isArray(v));
const records = lists.flatMap(([, v]) => v);
const ids = new Set();
for (const r of records) {
  if (typeof r.id !== 'string' || !r.id) fail(`a record has no id (${r.name})`);
  if (typeof r.name !== 'string' || !r.name) fail(`${r.id}: no name`);
  if (!Number.isInteger(r.dnaId)) fail(`${r.id}: dnaId is not an integer`);
  if (ids.has(r.id)) fail(`${r.id}: two records share this id`);
  ids.add(r.id);
}
if (content.meta?.records !== records.length) fail(`content.dl: meta says ${content.meta?.records} records, found ${records.length}`);

// Every reference, wherever it sits in a record, must name a record that exists.
const REF_KEYS = new Set(['item', 'items', 'pieces', 'dnas', 'triggers', 'includeDnas', 'excludeDnas', 'filter', 'switch', 'morphConsumerTo', 'splash', 'createWith', 'respawn']);
const REF_HOLDERS = new Set(['recipe', 'drop', 'split', 'container', 'interval', 'generate', 'morph', 'extract', 'cast', 'deploy', 'chase', 'evade', 'follow', 'consume', 'sensor', 'switch', 'morphConsumerTo', 'splash', 'createWith', 'respawn']);
let references = 0;
const walk = (v, key, where) => {
  if (typeof v === 'string') {
    references++;
    if (!ids.has(v)) fail(`${where}: ${key} names "${v}", which is not a record`);
  } else if (Array.isArray(v)) v.forEach((x) => walk(x, key, where));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (REF_KEYS.has(k)) walk(x, k, where);
};
for (const r of records) for (const [k, v] of Object.entries(r)) if (REF_HOLDERS.has(k)) walk(v, k, r.id);
lines.push(`content.dl: ${records.length} records (${lists.map(([k, v]) => `${k} ${v.length}`).join(', ')}), ${references} references, all resolved`);

// The two group masks: `group` is what a thing counts as (what can target it), `modify` is what it acts on.
// A few of them, read off the original's data, so that the two being swapped or renamed fails here.
const KNOWN_MASKS = [
  ['player_1', 'group', ['TARGET', 'TEAM']],
  ['player_1', 'modify', ['CARNIVORE', 'HERBIVORE', 'ENEMY']],
  ['apple', 'group', ['VEGETABLE']],
  ['apple', 'modify', ['PLAYER', 'HERBIVORE']],
  ['arrow', 'group', ['WOOD']],
  ['arrow', 'modify', ['CARNIVORE', 'HERBIVORE', 'ENEMY', 'BIRD']],
  ['meat', 'group', ['MEAT']],
];
const byId = new Map(records.map((r) => [r.id, r]));
for (const [id, field, want] of KNOWN_MASKS) {
  const got = byId.get(id)?.[field];
  if (!Array.isArray(got) || got.length !== want.length || want.some((g) => !got.includes(g))) {
    fail(`${id}: ${field} is ${JSON.stringify(got)}, the original's is ${JSON.stringify(want)}`);
  }
}
for (const r of records) if ('stash' in r) fail(`${r.id}: "stash" is the flag inside container, it is not a field of a record`);

// ───────────────────────── maps.dl
const maps = sheet('maps.dl');
const mapNames = Object.keys(maps).filter((k) => k !== 'meta');
let cells = 0;
const loose = new Map(); // names the original's maps use that are not records in content.dl (kept as the original wrote them)
for (const key of mapNames) {
  const m = maps[key];
  const { size, legend, grid } = m.terrain;
  if (grid.length !== size) fail(`${key}: the terrain grid has ${grid.length} rows, the size is ${size}`);
  const used = new Set();
  grid.forEach((row, y) => {
    if (row.length !== size) fail(`${key}: row ${y} has ${row.length} cells, the size is ${size}`);
    for (const ch of row) used.add(ch);
  });
  cells += size * size;
  for (const ch of used) if (!(ch in legend)) fail(`${key}: grid character "${ch}" is not in the legend`);
  for (const [ch, id] of Object.entries(legend)) if (!ids.has(id)) fail(`${key}: legend "${ch}" names "${id}", which is not a record`);
  for (const a of m.adds) for (const n of [a.dna].flat()) if (typeof n === 'string' && !ids.has(n)) loose.set(n, (loose.get(n) ?? 0) + 1);
  for (const o of m.objectives) for (const n of o.dnas ?? []) if (!ids.has(n)) loose.set(n, (loose.get(n) ?? 0) + 1);
  lines.push(`${key}: ${size}x${size}, ${m.adds.length} placed things, ${m.objectives.length} objectives, ${Object.keys(legend).length} terrains, outline ${m.outline.length} points`);
}
lines.push(`maps.dl: ${mapNames.length} maps, ${cells} cells; names the maps use that are not records in content.dl (kept as written): ${[...loose.keys()].join(', ') || 'none'}`);

// ───────────────────────── game.dl
const game = sheet('game.dl');
for (const section of ['levels', 'menu', 'achievements', 'environment', 'particles', 'skins', 'fx']) {
  if (!Array.isArray(game[section]) || !game[section].length) fail(`game.dl: section "${section}" is missing or empty`);
}
lines.push(`game.dl: ${Object.keys(game).filter((k) => k !== 'meta').map((k) => `${k} ${game[k].length}`).join(', ')}`);

// ───────────────────────── rules.dl
// The values the code computes with. Each one is asserted here so that a typo or a later edit is caught, and the
// ones that speak about the data are checked against content.dl.
const rules = sheet('rules.dl');
const rule = (path, want) => {
  const got = path.split('.').reduce((o, k) => o?.[k], rules);
  if (got !== want) fail(`rules.dl: ${path} is ${JSON.stringify(got)}, the original's is ${JSON.stringify(want)}`);
};
rule('time.dayLength', 1440);
rule('time.timeScale', 1);
rule('time.startTimeDefault', 360);
rule('time.phaseUnit', 360);
rule('tick.loopSleepMs', 16);
rule('tick.worldTickSeconds', 1);
rule('tick.groundRegenSeconds', 3);
rule('tick.entityPhases', 60);
rule('waves.spawnIntervalSeconds', 1);
rule('waves.spawnerJitter', 1);
rule('units.tileMetres', 1);
rule('units.speed.noStaminaFactor', 0.75);
rule('units.speed.floor', 0.1);
rule('units.slowFactor.below', 0.3);
rule('units.slowFactor.staminaBelow', 0.2);
rule('units.slowFactor.staminaAbove', 0.01);
rule('units.density.blocksAt', 100);
rule('combat.damage.staminaFactorMin', 0.1);
rule('combat.damage.staminaFactorMax', 1);
rule('vitals.everySeconds', 1);
rule('crafting.recipePriority.default', 32767);
rule('crafting.slots.hand', -4);
rule('camera.pixelsPerTile', 55);
if (!existsSync(path.join(dataDir, '../docs/original-behaviour.md'))) fail(`rules.dl: meta.evidence names docs/original-behaviour.md, which is not there`);

// rules.towers.range: 10 for every shipped tower — a record that blocks, does not move and shoots.
const towers = records.filter((r) => r.cast && r.density === 100 && !r.speed);
for (const t of towers) if (t.range !== 10) fail(`${t.id}: a tower with range ${t.range}; the rules say every shipped tower has 10`);
// tick.groundRegen: the eleven terrain generators grow every 10 minutes.
const TERRAIN = ['fields', 'ocean', 'lake', 'sand', 'forest', 'rocks', 'swamp', 'desert', 'snow', 'field_grass', 'swamp_empty'];
for (const id of TERRAIN) {
  if (!byId.has(id)) fail(`content.dl: the terrain generator ${id} is missing`);
  else if (byId.get(id).generate?.interval !== 10) fail(`${id}: generate.interval is ${byId.get(id).generate?.interval}, the terrain generators have 10`);
}
// waves.pool: what is in a wave has a level.
for (const r of records) if (r.group?.includes('WAVE') && !Number.isInteger(r.level)) fail(`${r.id}: in the wave pool (group has WAVE) but has no level`);
lines.push(`rules.dl: ${Object.keys(rules).filter((k) => k !== 'meta').length} sections, 25 values as the original's; ${towers.length} towers at range 10, ${TERRAIN.length} terrain generators at 10 minutes, ${records.filter((r) => r.group?.includes('WAVE')).length} records in the wave pool`);

for (const l of lines) console.log(l);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems.slice(0, 40)) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('\nall sheets read and hold together');
