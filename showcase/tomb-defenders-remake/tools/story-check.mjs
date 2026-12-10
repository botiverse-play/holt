// Checks the story maps in Node: no browser.
//   1. the world generator (World.f, WorldEntityGenerator): what it makes, its caps, that a seed gives one world;
//   2. what the Archipelago starts with: the player at the map's start position, the camp, the krafteer who is down;
//   3. the start of the Archipelago's story, played through the player's commands: the objective chain moves on;
//   4. the search grid (World.near) finds what a search over everything finds, and a second of the map is quick;
//   5. the other story maps start; every record a story map can grow has something to draw.
//
//   node tools/story-check.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookOf } from '../src/props.js';
import { ON, Objectives } from '../src/sim/objectives.js';
import { bracketSize } from '../src/markers.js';
import { command, tappable } from '../src/sim/player.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const expect = (ok, msg) => {
  if (!ok) problems.push(msg);
};
const said = [];
const countOf = (sim) => {
  const c = new Map();
  for (const e of sim.entities) if (!e.removed) c.set(e.dna, (c.get(e.dna) ?? 0) + 1);
  return c;
};

// ───────────────────────────── 1. the generator ─────────────────────────────
const t0 = Date.now();
const sim = createSimulation(sheets, 'archipelago', { seed: 1, player: true });
const built = Date.now() - t0;
{
  const g = sim.generated;
  expect(g !== null, 'a story map is generated');
  expect(g && g.statics > 3000, `the first passes make the things that stand (${g?.statics})`);
  expect(g && g.all > g.evolved, `the last passes make the things that move (${g?.evolved} → ${g?.all})`);
  const bare = createSimulation(sheets, 'archipelago', { seed: 1, generate: false });
  expect(bare.generated === null && bare.entities.length < 200, `without the generator the map holds only what it places (${bare.entities.length})`);
  // the caps: the generator makes no more of a record than its population cap (what the thousand minutes grow
  // and turn into is counted by the world, not by the generator), and it does reach the cap of a common record
  const n = sim.size;
  const capOf = (dna) => (dna.populationRatio <= 0 ? Infinity : Math.trunc(((0.002 * n * n + n) / 80) * dna.populationRatio));
  const over = [...g.made].filter(([id, count]) => count > capOf(sim.registry.get(id))).map(([id]) => id);
  expect(over.length === 0, `the generator made more than the cap of: ${over.join(', ')}`);
  expect(g.made.get('forest_tree') === capOf(sim.registry.get('forest_tree')), `the generator makes forest trees up to their cap (${g.made.get('forest_tree')} of ${capOf(sim.registry.get('forest_tree'))})`);
  // what is generated comes from its cell's terrain
  const lists = new Map();
  for (const t of new Set(sim.terrain)) if (t?.generate) lists.set(t, new Set(t.generate.dnas));
  expect(lists.size >= 8, `the Archipelago's terrains that generate: ${lists.size}`);
  const kinds = new Set([...countOf(sim).keys()].map((d) => d.id));
  for (const id of ['forest_tree', 'pine_tree', 'palmtree', 'flint', 'stick', 'vine', 'straw', 'rabbit', 'hog', 'fish', 'iron_mine', 'water_spring', 'dead_tree']) expect(kinds.has(id), `the generated Archipelago has no ${id}`);
  // one seed, one world; another seed, another
  const again = createSimulation(sheets, 'archipelago', { seed: 1, player: true });
  const other = createSimulation(sheets, 'archipelago', { seed: 2, player: true });
  expect(again.digest() === sim.digest(), 'the same seed generates the same world');
  expect(other.digest() !== sim.digest(), 'another seed generates another world');
  expect(sim.events.length === 0, 'making the world leaves no events behind');
  expect(createSimulation(sheets, 'battle_island', { seed: 1 }).generated === null, 'the battle map is not generated');
  said.push(`the generator: ${g.statics} standing things, ${g.evolved} after 1000 minutes, ${g.all} with what moves; ${kinds.size} kinds; built in ${built} ms`);
}

// ───────────────────────────── 2. the start ─────────────────────────────
const p = sim.player;
{
  const start = sim.map.settings.startPosition;
  expect(p.x === Number(start.x) && p.y === Number(start.y), `the player starts at the map's start position (${p.x},${p.y})`);
  expect(p.container !== null && sim.itemsOf(p).length === 0, 'the player starts with an empty backpack');
  const krafteers = sim.entities.filter((e) => e.dna.id === 'krafteer');
  expect(krafteers.length === 4, `the camp has four krafteers (${krafteers.length})`);
  expect(krafteers.filter((e) => e.health === 0).length === 1, 'one of them is placed with no health');
  const weak = sim.entities.filter((e) => e.dna.id === 'enemy_soldier' && e.health < e.dna.maxHealth * 0.6);
  expect(weak.length >= 5, `the soldiers round the camp are placed wounded (${weak.length})`);
  expect(sim.missing.length === 0, `the Archipelago places records the content sheet has not: ${sim.missing}`);
}

// ───────────────────────────── 3. the story's first steps ─────────────────────────────
{
  const m = new Objectives(sim.map.objectives, sim.registry);
  let seen = -1;
  const run = (seconds) => {
    for (let i = 0; i < seconds * 60; i++) {
      sim.step(1 / 60);
      m.setWave(sim.state.waveActive);
      for (const ev of sim.events) {
        if (ev.seq <= seen) continue;
        seen = ev.seq;
        if (ev.type === 'objective') m.event(p, ev.a, ev.b);
      }
    }
  };
  const current = () => m.chain.find((o) => !o.complete)?.id ?? null;
  const dist = (e) => Math.hypot(e.x - p.x, e.y - p.y);
  const nearest = (...ids) => sim.entities.filter((e) => e.valid() && e.parent < 0 && ids.includes(e.dna.id)).sort((a, b) => dist(a) - dist(b))[0] ?? null;
  const step = (want, what, act) => {
    expect(current() === want, `before ${what} the chain is at ${current()}, not ${want}`);
    const r = act();
    if (r && r.ok === false) expect(false, `${what}: refused (${r.reason})`);
  };
  const pick = (id) => {
    const e = nearest(id);
    if (!e) return { ok: false, reason: `no ${id} on the map` };
    const r = command(p, { type: 'pick', entityId: e.id });
    run(dist(e) + 3);
    return r;
  };
  const craft = (id, station, place) => {
    const r = command(p, { type: 'craft', stationId: (station ?? p).id, productId: sim.registry.get(id).dnaId, recipeIndex: 0, count: 1, pick: !place, x: p.cellX + 1, y: p.cellY + 1 });
    run(8);
    return r;
  };
  run(0.1);
  expect(sim.entities.some((e) => e.down && e.dna.id === 'krafteer'), 'the krafteer placed with no health is down, not gone');
  expect(m.current?.id === 'Wave' || current() === 'Pick.Medicine', `the story opens on its first wave (${m.current?.id})`);
  for (let t = 0; t < 180 && !nearest('medicine'); t++) run(1);
  step('Pick.Medicine', 'picking up medicine', () => pick('medicine'));
  step('Castaway.Intro', 'healing the krafteer who is down', () => {
    const down = sim.entities.find((e) => e.dna.id === 'krafteer' && e.down);
    const med = sim.itemsOf(p).find((i) => i.dna.id === 'medicine');
    if (!down || !med) return { ok: false, reason: 'no krafteer down, or no medicine' };
    const r = command(p, { type: 'apply', itemId: med.id, entityId: down.id });
    run(dist(down) + 8);
    expect(!down.down && down.health > 0, 'the medicine puts the krafteer back on its feet');
    return r;
  });
  // what a tap takes (EntityPicker.b, Entity.O): the selectable and alive, and the krafteer who is down; not blood, not a body
  {
    const one = (id, f = () => true) => sim.entities.find((e) => !e.removed && e.parent < 0 && e.dna.id === id && f(e));
    const k = sim.registry.get('krafteer');
    expect(k.selectable && k.savable, 'a krafteer who is down can still be tapped: the record is selectable and savable');
    for (const id of ['blood_splatter', 'dead_enemy_soldier']) {
      const e = one(id);
      expect(e !== undefined, `there is a ${id} after the first fight`);
      if (e) expect(!tappable(p, e), `a ${id} cannot be tapped`);
    }
    for (const id of ['medicine', 'flower', 'monolith']) {
      const e = one(id);
      if (e) expect(tappable(p, e), `a ${id} can be tapped`);
    }
    expect(!tappable(p, p), 'the player does not tap itself');
    // the brackets are as wide as the sprite, plus 0.1 (EntityRenderer.i)
    const size = (id) => Math.round(bracketSize(sim.registry.get(id)) * 100) / 100;
    expect(size('medicine') === 0.6 && size('flower') === 1.1, `the brackets round a medicine are 0.6 wide and round a flower 1.1 (${size('medicine')}, ${size('flower')})`);
  }
  // a tap on the cell beside the player walks there (InputActions.c: the tapped point, rounded, is where to go)
  {
    const from = [p.cellX, p.cellY];
    const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => sim.grid.walkable(p.dna, from[0] + dx, from[1] + dy) && !sim.entities.some((e) => !e.removed && e.parent < 0 && e.cellX === from[0] + dx && e.cellY === from[1] + dy));
    expect(side !== undefined, 'there is an empty cell beside the player');
    if (side) {
      const r = command(p, { type: 'move', x: from[0] + side[0], y: from[1] + side[1] });
      run(2);
      expect(r.ok && p.cellX === from[0] + side[0] && p.cellY === from[1] + side[1], `a move to the next cell goes there (from ${from} by ${side} to ${p.cellX},${p.cellY}; ${JSON.stringify(r)}; path ${p.path?.steps?.length}; task ${p.task?.constructor.name})`);
    }
  }
  // bare hands break a flower: the attacker's mobility is held against the ground the target is on (Entity.z)
  {
    const flower = nearest('flower');
    expect(flower !== null, 'there is a flower on the map');
    if (flower) {
      const r = command(p, { type: 'attack', entityId: flower.id });
      for (let t = 0; t < dist(flower) + 20 && !flower.removed; t++) run(1);
      expect(r.ok && flower.removed, `the player breaks a flower by hand (health ${flower.health})`);
    }
  }
  step('Pick.FirstStick', 'picking up a stick', () => pick('stick'));
  step('Pick.Flint', 'picking up a flint', () => pick('flint'));
  step('Pick.Vine', 'picking up a vine', () => pick('vine'));
  step('Craft.StoneAxe', 'crafting a stone axe', () => craft('stone_axe'));
  step('Break.Tree', 'cutting a dead tree', () => {
    const axe = sim.itemsOf(p).find((i) => i.dna.id === 'stone_axe');
    if (!axe) return { ok: false, reason: 'no axe' };
    command(p, { type: 'equip', itemId: axe.id });
    run(2);
    const tree = nearest('dead_tree', 'dead_pine_tree', 'dead_palm_tree');
    if (!tree) return { ok: false, reason: 'no dead tree on the map' };
    const r = command(p, { type: 'attack', entityId: tree.id });
    for (let t = 0; t < dist(tree) + 90 && !tree.removed; t++) run(1);
    expect(tree.removed, 'the axe fells the dead tree');
    return r;
  });
  step('Pick.WoodLog', 'picking up a log', () => pick('wood_log'));
  step('Pick.Straw', 'picking up straw', () => pick('straw'));
  step('Pick.Flint2', 'picking up a second flint', () => pick('flint'));
  step('Craft.Campfire', 'crafting a campfire', () => craft('campfire'));
  expect(current() === 'Pick.WoodLog2', `after the campfire the chain is at ${current()}`);
  const done = m.chain.filter((o) => o.complete).length;
  expect(!p.down && p.health > 0, `the player is alive after those steps (health ${Math.round(p.health)})`);
  said.push(`the story: ${done} of ${m.chain.length} objectives done through the player's commands in ${Math.round(sim.time)} s, the chain is at ${current()}`);
  void ON;
}

// ───────────────────────────── 4. the search grid, and speed ─────────────────────────────
{
  let missed = 0;
  let asked = 0;
  for (const e of sim.entities) {
    if (e.removed || e.id % 37 !== 0) continue;
    for (const r of [3, 9, 20]) {
      asked++;
      const got = new Set(sim.near(e.x, e.y, r));
      for (const o of sim.entities) if (!o.removed && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= r * r && !got.has(o)) missed++;
      const list = sim.near(e.x, e.y, r);
      for (let i = 1; i < list.length; i++) if (list[i - 1].id >= list[i].id) missed++;
    }
  }
  expect(missed === 0, `the search grid missed ${missed} things in ${asked} searches`);
  const t = Date.now();
  for (let i = 0; i < 600; i++) sim.step(1 / 60);
  const ms = (Date.now() - t) / 10;
  expect(ms < 500, `a second of the Archipelago takes ${ms.toFixed(0)} ms`);
  said.push(`${asked} searches of the grid miss nothing; a second of the map (${sim.entities.length} things) takes ${ms.toFixed(0)} ms`);
}

// ───────────────────────────── 5. the other maps, and what is drawn ─────────────────────────────
{
  for (const key of ['coast', 'bridge']) {
    let other = null;
    try {
      other = createSimulation(sheets, key, { seed: 1, player: true });
      for (let i = 0; i < 600; i++) other.step(1 / 60);
    } catch (err) {
      expect(false, `${key}: ${err.message}`);
      continue;
    }
    const start = other.map.settings.startPosition;
    expect(other.player && Math.hypot(other.playerStart.x - Number(start.x), other.playerStart.y - Number(start.y)) === 0, `${key}: the player's start is the map's`);
    expect(other.generated !== null, `${key} is generated`);
    said.push(`${key}: ${other.entities.length} things after ten seconds${other.missing.length ? `; not placed (no such record): ${[...new Set(other.missing)].join(', ')}` : ''}`);
  }
  // every record a terrain can generate, and what those grow into or leave, has a look
  const seen = new Set();
  const walk = (dna) => {
    if (!dna || seen.has(dna)) return;
    seen.add(dna);
    for (const d of dna.interval?.dnas ?? []) walk(d);
    for (const d of dna.morph?.dnas ?? []) walk(d);
    for (const d of dna.drop ?? []) walk(d.item);
    for (const piece of dna.split?.pieces ?? []) walk(piece.item);
  };
  for (const t of sim.registry.dnas.values()) if (t.record.terrainLevel !== undefined) for (const d of t.generate?.dnas ?? []) walk(d);
  const blind = [...seen].filter((d) => !lookOf(d.id, d.record)).map((d) => d.id);
  expect(blind.length === 0, `records a story map grows that nothing is drawn for: ${blind.join(', ')}`);
  said.push(`${seen.size} records the terrains grow (and what they turn into) all have something to draw`);
}

if (problems.length > 0) {
  console.error(`${problems.length} problem(s):`);
  for (const q of problems) console.error(`  - ${q}`);
  process.exit(1);
}
for (const s of said) console.log(s);
console.log('\nthe story maps: generated, started, and the Archipelago\'s story begins');
