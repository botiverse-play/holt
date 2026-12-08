// Writes the game's data sheets (.dl) from the decoded dumps of the original package:
//
//   content.dl  <- dna.json          every item, creature, structure… with the original's values
//   maps.dl     <- maps/<Name>.json  settings, placed things, objectives, terrain grid, island outline
//   game.dl     <- game.json         levels, menu scene, achievements, effects, particles, skins
//
// Every sheet is written by @holtjs/stage/save and read back with it: what is written must parse to the same data.
// Usage: node tools/re/dl.mjs <dump dir> <out dir>      (dump dir: dna.json, game.json, maps/*.json)
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

const require = createRequire(import.meta.url);
let formatDataSheet;
let parseDataSheet;
try {
  ({ formatDataSheet, parseDataSheet } = await import(pathToFileURL(require.resolve('@holtjs/stage/save')).href));
} catch {
  console.error('dl.mjs needs @holtjs/stage installed: run `pnpm install` (or `bun install`) in the repository root first.');
  process.exit(1);
}

const [dumpDir, outDir] = process.argv.slice(2);
if (!dumpDir || !outDir) {
  console.error('usage: node tools/re/dl.mjs <dump dir> <out dir>');
  process.exit(2);
}
const read = (name) => JSON.parse(readFileSync(path.join(dumpDir, name), 'utf8'));

/** CamelCase / acronym names -> snake_case ids: TamedWolf -> tamed_wolf, NPCBow -> npc_bow, Player1 -> player_1. */
const snake = (name) => name
  .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
  .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
  .replace(/([A-Za-z])(\d)/g, '$1_$2')
  .toLowerCase();
/** An XML attribute value as a number or a boolean when it is one, else the string. */
const typed = (v) => (typeof v !== 'string' ? v : /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v === 'true' ? true : v === 'false' ? false : v);

const records = read('dna.json');
const idOf = new Map(records.map((r) => [r.name, snake(r.name)]));
const idByDnaId = new Map(records.map((r) => [r.id, snake(r.name)]));
const ref = (name) => idOf.get(name) ?? `unresolved_${name.replace('#', '')}`;
const refs = (list) => list.map(ref);
const refId = (n) => idByDnaId.get(n) ?? `unresolved_${n}`;

// ───────────────────────── content.dl
const CATS = ['tools', 'vegetation', 'items', 'minerals', 'animals', 'structures', 'characters', 'enemies'];
const content = { meta: { source: 'dna.dat of the original game, version 4.0.3', records: records.length, ids: 'snake_case of the original record names' } };
for (const c of CATS) content[c] = [];
content.misc = [];

for (const r of records) {
  const o = { id: snake(r.name), name: r.name, dnaId: r.id };
  for (const [k, v] of Object.entries(r)) {
    if (['id', 'name'].includes(k)) continue;
    if (k === 'switch' || k === 'morphConsumerTo' || k === 'splash') o[k] = refId(v);
    else if (k === 'recipe') o[k] = v.map((line) => line.map((i) => ({ count: i.count, item: ref(i.dna) })));
    else if (k === 'drop') o[k] = v.map((d) => ({ item: ref(d.dna), chance: d.chance, radius: d.radius, always: d.always }));
    else if (k === 'split') o[k] = { radius: v.radius, pieces: v.pieces.map((p) => ({ count: p.count, item: ref(p.dna) })), dropItemsChance: v.dropItemsChance };
    else if (['createWith', 'respawn'].includes(k)) o[k] = refs(v);
    else if (k === 'container') o[k] = { size: v.size, items: refs(v.dnas), stash: v.stash };
    else if (['interval', 'generate', 'morph', 'extract', 'cast', 'deploy'].includes(k)) o[k] = { ...v, dnas: refs(v.dnas), ...(v.triggers ? { triggers: refs(v.triggers) } : {}) };
    else if (['chase', 'evade', 'follow', 'consume'].includes(k)) o[k] = { ...v, ...(v.includeDnas ? { includeDnas: refs(v.includeDnas) } : {}), ...(v.excludeDnas ? { excludeDnas: refs(v.excludeDnas) } : {}) };
    else if (k === 'sensor') o[k] = { ...v, filter: { ...v.filter, ...(v.filter.includeDnas ? { includeDnas: refs(v.filter.includeDnas) } : {}), ...(v.filter.excludeDnas ? { excludeDnas: refs(v.filter.excludeDnas) } : {}) } };
    else o[k] = v;
  }
  const cat = r.editor ? r.editor.toLowerCase() : null; // the original's own editor categories
  (CATS.includes(cat) ? content[cat] : content.misc).push(o);
}

// ───────────────────────── maps.dl
const maps = { meta: { source: 'maps/<Name>.xml and <Name>.terrain of the original game, version 4.0.3' } };
for (const name of ['Archipelago', 'BattleIsland', 'Bridge', 'Coast']) {
  const m = read(`maps/${name}.json`);
  const attrs = (a) => Object.fromEntries(Object.entries(a ?? {}).map(([k, v]) => [k, typed(v)]));
  const dnas = (list) => list.split(/\s+/).filter(Boolean).map((n) => (idOf.has(n) ? idOf.get(n) : n));
  const objective = (o) => {
    const out = {};
    for (const [k, v] of Object.entries(o ?? {})) out[k === 'dnas' ? 'dnas' : k] = k === 'dnas' ? dnas(v) : k === 'icon' && idOf.has(v) ? idOf.get(v) : typed(v);
    return out;
  };
  maps[snake(name)] = {
    name,
    settings: attrs(m.settings),
    // a placed thing's dna is one name, or a list of names to pick from; a name the content table does not have is kept as written
    adds: m.adds.map((a) => {
      const o = attrs(a);
      if (a.dna) {
        const names = a.dna.split(/\s+/).filter(Boolean).map((n) => idOf.get(n) ?? n);
        o.dna = names.length > 1 ? names : names[0];
      }
      return o;
    }),
    objectives: m.objectives.map(objective),
    terrain: { size: m.terrain.size, legend: Object.fromEntries(Object.entries(m.terrain.legend).map(([ch, l]) => [ch, idOf.get(l.name) ?? `unresolved_${l.dnaId}`])), grid: m.terrain.grid },
    outline: m.outline,
  };
}

// ───────────────────────── game.dl
const game = { meta: { source: 'game.xml of the original game, version 4.0.3' } };
const node = (el) => {
  const o = { tag: el.tag };
  for (const [k, v] of Object.entries(el.attrs ?? {})) o[k] = k === 'dna' ? (idOf.get(v) ?? v) : k === 'dnas' ? v.split(/\s+/).filter(Boolean).map((n) => idOf.get(n) ?? n) : typed(v);
  if (el.text) o.text = typed(el.text);
  if (el.children) o.children = el.children.map(node);
  return o;
};
for (const el of read('game.json').children ?? []) {
  const key = snake(el.tag);
  (game[key] ??= []).push(node(el));
}

// ───────────────────────── write, and read back
const write = (file, header, data) => {
  const text = header + formatDataSheet(data);
  assert.deepStrictEqual(parseDataSheet(text), data, `${file}: the sheet does not read back as it was written`);
  writeFileSync(path.join(outDir, file), text);
  return text.length;
};
const size = [
  write('content.dl', `# The content table of the original game (Krafteers: Tomb Defenders 4.0.3), read from its dna.dat.
# Every number is the original's. Record ids are snake_case of the original record names; "name" is the original's
# name for the record and "dnaId" its id in the original file. A reference to a record the file does not have
# reads unresolved_<id>. Generated by tools/re/dl.mjs; do not edit by hand.
`, content),
  write('maps.dl', `# The four maps of the original game (Krafteers: Tomb Defenders 4.0.3): settings, placed things, objectives,
# the terrain grid (one character per cell, row by row; the legend maps a character to a terrain record of
# content.dl) and the island's outline. Generated by tools/re/dl.mjs; do not edit by hand.
`, maps),
  write('game.dl', `# game.xml of the original game (Krafteers: Tomb Defenders 4.0.3): levels, the menu scene, achievements, effects,
# particles, the environment and the player's skins, each element with its attributes and children.
# Generated by tools/re/dl.mjs; do not edit by hand.
`, game),
];
const counts = Object.entries(content).filter(([, v]) => Array.isArray(v)).map(([k, v]) => `${k} ${v.length}`).join(', ');
console.log(`content.dl ${size[0]} bytes (${counts}); maps.dl ${size[1]} bytes (${Object.keys(maps).length - 1} maps); game.dl ${size[2]} bytes (${Object.keys(game).length - 1} sections)`);
