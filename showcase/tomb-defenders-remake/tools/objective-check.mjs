// Checks the objectives (src/sim/objectives.js) in Node: no browser.
//   1. the sheets: every objective of every map reads, has a sentence, and every `{Name}` in a sentence is a record;
//   2. the rules of the original's ObjectiveManager, on the Archipelago's own chain;
//   3. the simulation: a played battle sends the objective events the original sends, with its numbers;
//   4. what the HUD panel and the pointer show.
//
//   node tools/objective-check.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Hud, labelOf } from '../src/hud.js';
import { OBJECTIVE_TEXT, objectiveText } from '../src/objective-text.js';
import { ON, Objectives, findDna, highlightOf } from '../src/sim/objectives.js';
import { command } from '../src/sim/player.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const expect = (ok, msg) => {
  if (!ok) problems.push(msg);
};
const said = [];

const sim = createSimulation(sheets, 'battle_island', { seed: 3, player: true });
const registry = sim.registry;
const id = (name) => registry.get(name).dnaId;

// ───────────────────────────── 1. the sheets ─────────────────────────────
let total = 0;
for (const [key, map] of Object.entries(sheets.maps)) {
  if (!map?.terrain) continue;
  let chain;
  try {
    chain = new Objectives(map.objectives ?? [], registry);
  } catch (err) {
    expect(false, `${key}: ${err.message}`);
    continue;
  }
  for (const o of [chain.waveObjective, ...chain.chain].filter(Boolean)) {
    total++;
    expect(OBJECTIVE_TEXT[o.id] !== undefined, `${key}: objective ${o.id} has no sentence`);
    expect(o.on !== 0, `${key}: objective ${o.id} completes on nothing`);
    const text = objectiveText(o, registry, labelOf);
    expect(!/[{}]/.test(text), `${key}: the sentence of ${o.id} keeps a placeholder: ${text}`);
  }
}
for (const [oid, text] of Object.entries(OBJECTIVE_TEXT)) {
  for (const m of text.matchAll(/\{(\w+)\}/g)) {
    const dna = findDna(registry, m[1]);
    expect(dna !== null, `the sentence of ${oid} names {${m[1]}}, which is no record`);
    if (dna) expect(labelOf(dna) !== dna.name, `the sentence of ${oid} names {${m[1]}}, which has no label`);
  }
}
said.push(`${total} objectives of the maps read and have a sentence`);

// ───────────────────────────── 2. the rules ─────────────────────────────
{
  const kept = new Map();
  const store = { get: (k) => kept.get(k), set: (k, v) => kept.set(k, v), remove: (k) => kept.delete(k) };
  const entries = sheets.maps.archipelago.objectives;
  const m = new Objectives(entries, registry, store);
  const bag = [];
  const holder = { container: { all: () => bag } };
  expect(m.waveObjective?.id === 'Wave', 'the objective marked `wave` is the wave objective');
  expect(m.chain.every((o) => !o.wave), 'the wave objective is not in the chain');
  expect(m.current?.id === 'Pick.Medicine', `the chain starts at Pick.Medicine, not ${m.current?.id}`);
  let stamp = m.stamp;
  m.event(holder, ON.Craft, id('medicine'));
  expect(m.current.id === 'Pick.Medicine', 'another kind of event does not complete an objective');
  m.event(holder, ON.Pick, id('stick'));
  expect(m.current.id === 'Pick.Medicine', 'picking another record does not complete an objective');
  expect(m.stamp === stamp, 'nothing changed, so the panel is not told');
  m.event(holder, ON.Pick, id('medicine'));
  expect(m.current.id === 'Castaway.Intro', `picking the medicine moves on to Castaway.Intro, not ${m.current.id}`);
  expect(m.stamp !== stamp, 'the panel is told of the new objective');
  expect(kept.get('Pick.Medicine') === true && kept.get('Castaway.Intro') === false, 'what is complete is kept');
  expect(m.last?.id === 'Pick.Medicine', 'the last completed objective is remembered');
  m.event(holder, ON.Heal, id('medicine'));
  expect(m.current.id === 'Castaway.Intro', 'healing with the medicine counts by who is healed, not by the medicine');
  m.event(holder, ON.Heal, id('krafteer'));
  expect(m.current.id === 'Pick.FirstStick', 'healing a krafteer completes Castaway.Intro');
  // Pick.Flint, then (after the axe, the tree, the log and the straw) Pick.Flint2: a flint already carried completes it at once
  m.event(holder, ON.Pick, id('stick'));
  bag.push({ dna: registry.get('flint') });
  m.event(holder, ON.Pick, id('flint'));
  expect(m.current.id === 'Pick.Vine', `after the flint comes the vine, not ${m.current.id}`);
  m.event(holder, ON.Pick, id('vine'));
  m.event(holder, ON.Craft, id('stone_axe'));
  m.event(holder, ON.Dead, id('dead_tree'));
  m.event(holder, ON.Pick, id('wood_log'));
  expect(m.current.id === 'Pick.Straw', `after the log comes the straw, not ${m.current.id}`);
  m.event(holder, ON.Pick, id('straw'));
  expect(m.current.id === 'Craft.Campfire', `a flint already in the backpack completes Pick.Flint2 at once; the panel shows ${m.current.id}`);
  // while a wave is on, the wave objective is the one shown; the chain keeps its place
  stamp = m.stamp;
  m.setWave(true);
  expect(m.current.id === 'Wave' && m.stamp !== stamp, 'a wave shows the wave objective');
  m.event(holder, ON.Craft, id('campfire'));
  expect(m.next.id === 'Pick.WoodLog2', 'the chain goes on during a wave');
  m.event(holder, ON.WaveComplete, 0);
  expect(m.waveObjective.complete, 'the end of the wave completes the wave objective');
  m.setWave(false);
  expect(m.current.id === 'Pick.WoodLog2', 'after the wave the chain is shown again');
  // a new manager on the same store carries on; clear() starts over
  const again = new Objectives(entries, registry, store);
  expect(again.current?.id === 'Pick.WoodLog2', `what was complete is read back: ${again.current?.id}`);
  again.enabled = false;
  again.event(holder, ON.Pick, id('wood_log'));
  expect(again.next.id === 'Pick.WoodLog2', 'with objectives turned off, events do not move the chain');
  again.clear();
  expect(again.current?.id === 'Pick.Medicine' && kept.size === 0, 'clear() forgets everything');
  // the rules that the maps' own chains do not exercise
  const extra = new Objectives(
    [
      { id: 'A', on: 'Switch', dnas: ['closed_door'] },
      { id: 'B', on: 'Craft', dnas: ['plank'], fail: 'Dead', highlight: true },
      { id: 'C', on: 'GameOverWin' },
    ],
    registry,
  );
  extra.event(null, ON.Switch, id('stick'));
  expect(extra.current.id === 'B', 'a Switch objective takes any switch (Objective.a 0x000d)');
  extra.event(null, ON.Dead, id('stick'));
  expect(extra.current.id === 'B', 'a failing event of another record does not fail it');
  extra.event(null, ON.Dead, id('plank'));
  expect(extra.current.id === 'C' && extra.last.id === 'B' && extra.last.failed, 'the `fail` event fails the objective and the chain moves on');
  extra.event(null, ON.GameOverWin, 0);
  expect(extra.current === null, 'the chain ends');
  let threw = false;
  try {
    new Objectives([{ id: 'A', on: 'Pick' }, { id: 'A', on: 'Craft' }], registry);
  } catch {
    threw = true;
  }
  expect(threw, 'two objectives with one id are refused');
  threw = false;
  try {
    new Objectives([{ id: 'A', on: 'Juggle' }], registry);
  } catch {
    threw = true;
  }
  expect(threw, 'an unknown `on` is refused');
  said.push('the chain, the wave objective, pick-what-you-carry, fail, the store');

  // the pointer
  const near = (dnas) => ({ dna: dnas[0] });
  const one = (entry) => new Objectives([entry], registry).current;
  expect(highlightOf(one({ id: 'x', on: 'Pick', dnas: ['stick'] }), near) === null, 'an objective without `highlight` points at nothing');
  expect(highlightOf(one({ id: 'x', on: 'Pick', dnas: ['stick'], highlight: true }), near)?.entity.dna.id === 'stick', 'Pick points at the thing to pick');
  expect(highlightOf(one({ id: 'x', on: 'Pick', dnas: ['vine'], highlight: true, highlightDna: 'dead_tree' }), () => null) === null, 'nothing near: nothing pointed at');
  expect(highlightOf(one({ id: 'x', on: 'Pick', dnas: ['vine'], highlight: true, highlightDna: 'dead_tree' }), (d) => (d[0].id === 'dead_tree' ? { dna: d[0] } : null))?.entity.dna.id === 'dead_tree', 'Pick falls back on `highlightDna`');
  expect(highlightOf(one({ id: 'x', on: 'Craft', dnas: ['stone_axe'], highlight: true }), near)?.button === 'craft', 'a product made by hand points at the craft button');
  expect(highlightOf(one({ id: 'x', on: 'Craft', dnas: ['stone_spear'], highlight: true, highlightDna: 'wood_table' }), near)?.entity.dna.id === 'wood_table', 'a product of a station points at the station');
  expect(highlightOf(one({ id: 'x', on: 'Consume', dnas: ['cooked_meat'], highlight: true }), near)?.button === 'bag', 'something to eat points at the backpack');
  expect(highlightOf(one({ id: 'x', on: 'WaveStart', highlight: true }), near)?.button === 'wave', 'a wave to start points at the button that calls it');
}

// ───────────────────────────── 3. the simulation ─────────────────────────────
{
  const p = sim.player;
  const m = new Objectives(sim.map.objectives, registry);
  let seen = -1;
  const heard = [];
  const listen = () => {
    m.setWave(sim.state.waveActive);
    for (const ev of sim.events) {
      if (ev.seq <= seen) continue;
      seen = ev.seq;
      if (ev.type !== 'objective') continue;
      heard.push([ev.a, ev.b]);
      m.event(p, ev.a, ev.b);
    }
  };
  const run = (seconds) => {
    for (let i = 0; i < seconds * 60 && !sim.over; i++) {
      sim.step(1 / 60);
      listen();
    }
  };
  const has = (kind, dnaId) => heard.some(([k, d]) => k === kind && (dnaId === undefined || d === dnaId));
  listen();
  expect(m.current?.id === 'Battle', `before the first wave the panel shows Battle, not ${m.current?.id}`);
  // a stick on the ground beside the player: picking it up is a Pick of a stick
  const stick = sim.spawn(registry.get('stick'), p.cellX + 1, p.cellY);
  expect(command(p, { type: 'pick', entityId: stick.id }).ok, 'the player can pick up a stick');
  run(4);
  expect(has(ON.Pick, id('stick')), 'picking up a stick sends Pick with the stick');
  // eating: Heal when the food heals, Consume otherwise (ConsumeTask.b 0x0061)
  const food = registry.get('cooked_meat');
  const meal = sim.spawn(food, p.cellX, p.cellY);
  sim.give(p, meal);
  expect(command(p, { type: 'consume', itemId: meal.id }).ok, 'the player can eat');
  run(2);
  expect(has(food.modifyHealth > 0 ? ON.Heal : ON.Consume, food.dnaId), 'eating sends Consume (or Heal, for food that heals) with the food');
  // a med kit used on the krafteer: Heal, with the record of the one who is healed (ApplyTask.b 0x0028)
  const kit = p.container.all().find((item) => item.dna.id === 'med_kit');
  const hero = sim.entities.find((e) => e.dna.id === 'battle_krafteer' && e.valid());
  expect(Boolean(kit && hero), 'the player starts with a med kit, and the krafteer is there');
  if (kit && hero) {
    hero.health -= 50;
    expect(command(p, { type: 'apply', itemId: kit.id, entityId: hero.id }).ok, 'the player can use the med kit on the krafteer');
    run(20);
    expect(has(ON.Heal, hero.dna.dnaId), 'healing the krafteer sends Heal with the krafteer');
    expect(!has(ON.Heal, kit.dna.dnaId), 'healing does not send Heal with the med kit');
  }
  // a craft by hand: Craft with the product
  for (const [name, n] of [['stick', 1], ['flint', 1], ['vine', 1]]) for (let i = 0; i < n; i++) sim.give(p, sim.spawn(registry.get(name), p.cellX, p.cellY));
  const axe = registry.get('stone_axe');
  const made = command(p, { type: 'craft', stationId: p.id, productId: axe.dnaId, recipeIndex: 0, count: 1, pick: true, x: p.cellX, y: p.cellY });
  if (made.ok) {
    run(3);
    expect(has(ON.Craft, axe.dnaId), 'crafting a stone axe sends Craft with the axe');
  } else expect(false, `the player could not craft a stone axe (${made.reason})`);
  // equipping
  const bow = p.container.all().find((item) => item.dna.id === 'bow');
  if (bow) {
    command(p, { type: 'equip', itemId: bow.id });
    run(1);
    expect(has(ON.Equip, id('bow')), 'equipping the bow sends Equip with the bow');
  }
  // the battle: waves start, the panel shows the wave objective while one is on, kills are told
  let sawWave = false;
  for (let s = 0; s < 400 && !sim.over; s++) {
    run(1);
    if (sim.state.waveActive) {
      sawWave = true;
      expect(m.current?.id === 'LastWave', `during a wave the panel shows LastWave, not ${m.current?.id}`);
    }
  }
  expect(sawWave, 'a wave was on during the battle');
  expect(has(ON.WaveStart), 'the start of a wave sends WaveStart');
  const ended = sim.events.filter((e) => e.type === 'waveEnd').length;
  expect(ended === 0 || has(ON.WaveComplete) || has(ON.Completed), 'the end of a wave sends WaveComplete');
  const kills = sim.events.filter((e) => e.type === 'kill' && e.a === p.id);
  for (const k of kills) expect(has(ON.Dead, sim.entity(k.b)?.dna?.dnaId ?? sim.byId?.get(k.b)?.dna?.dnaId), 'a kill by the player sends Dead with the victim');
  const others = sim.events.filter((e) => e.type === 'kill' && e.a !== p.id).length;
  expect(heard.filter(([k]) => k === ON.Dead).length <= kills.length, `only the player's kills are told (${others} kills were others')`);
  if (sim.over) {
    const won = sim.state.gameState === 1;
    expect(has(won ? ON.GameOverWin : ON.GameOverLose), `the end of the battle sends ${won ? 'GameOverWin' : 'GameOverLose'}`);
    expect(m.chain[0].complete === won, `Battle is ${won ? '' : 'not '}complete after a ${won ? 'won' : 'lost'} battle`);
  }
  said.push(`a battle: ${heard.length} objective events (${[...new Set(heard.map(([k]) => Object.keys(ON).find((n) => ON[n] === k)))].join(', ')})`);
}

// a won battle completes Battle (the fort holds when nothing attacks: no portals, no waves)
{
  const quiet = createSimulation(sheets, 'battle_island', { seed: 1, player: true });
  const m = new Objectives(quiet.map.objectives, quiet.registry);
  quiet.state.waveIndex = quiet.config.levels.end; // the last wave is over
  for (const e of quiet.entities) if (e.waveFlag) e.health = 0;
  let seen = -1;
  for (let i = 0; i < 60 * 12 && !quiet.over; i++) {
    quiet.step(1 / 60);
    for (const ev of quiet.events) {
      if (ev.seq <= seen) continue;
      seen = ev.seq;
      if (ev.type === 'objective') m.event(quiet.player, ev.a, ev.b);
    }
  }
  expect(quiet.over && quiet.state.gameState === 1, 'the battle with its last wave over is won');
  expect(m.chain[0].complete && m.current === null, 'winning completes Battle, and the panel has nothing more to show');
}

// ───────────────────────────── 4. the HUD ─────────────────────────────
{
  const hudSim = createSimulation(sheets, 'battle_island', { seed: 3, player: true });
  const m = new Objectives(hudSim.map.objectives, hudSim.registry);
  const parts = {};
  const root = { innerHTML: '', addEventListener() {}, querySelector: (s) => parts[s] ?? (parts[s] = { innerHTML: '' }), querySelectorAll: () => [] };
  const hud = new Hud(root, () => {});
  const state = { sim: hudSim, player: hudSim.player, menu: null, panel: null, pending: null, toasts: [], objectives: m, pointer: null };
  const part = (name) => parts[`[data-part="${name}"]`]?.innerHTML ?? '';
  hud.render(state);
  expect(part('objective').includes('data-id="Battle"') && part('objective').includes('守夜者'), `the panel shows Battle: ${part('objective')}`);
  expect(part('objective').includes('class="tile'), 'the panel shows the icon of the objective');
  m.setWave(true);
  hud.render(state);
  expect(part('objective').includes('data-id="LastWave"'), 'the panel shows the wave objective during a wave');
  m.enabled = false;
  hud.render(state);
  expect(part('objective') === '', 'with objectives turned off the panel is empty');
  m.enabled = true;
  state.pointer = { button: 'craft' };
  hud.render(state);
  expect(/class="craft point"/.test(part('hotbar')), 'the craft button is pointed at');
  state.pointer = { button: 'bag' };
  hud.render(state);
  expect(/class="bag point"/.test(part('hotbar')) && !/class="craft point"/.test(part('hotbar')), 'the backpack is pointed at');
  state.objectives = null;
  state.pointer = null;
  hud.render(state);
  expect(part('objective') === '' && !part('hotbar').includes('point'), 'no objectives: no panel, nothing pointed at');
  said.push('the panel and the pointer');
}

if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  for (const x of problems) console.log(`  - ${x}`);
  process.exit(1);
}
console.log(`passes: ${said.join('; ')}`);
