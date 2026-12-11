// Checks what happens when the player's health reaches 0 (src/sim/entity.js, player.js, world.js) in Node: no browser.
// The rules are the original's (Entity.l1, m0, f1, S0, World.e, ActDispatcher −5; docs/original-behaviour.md §7c):
//   1. the player stays down where it fell: not removed, nothing carried is lost, no command is taken;
//   2. healed above 0 it is up again;
//   3.「重生」drops what it carried where it fell and puts it beside the nearest shelter, whole, with nothing;
//   4. one whose record is not `savable` is still taken away when it dies;
//   5. the HUD offers「重生」while the player is down, and only then.
//
//   node tools/respawn-check.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLIPS } from '../src/figure.js';
import { Hud } from '../src/hud.js';
import { ON } from '../src/sim/objectives.js';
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
const run = (sim, seconds) => {
  for (let i = 0; i < seconds * 60; i++) sim.step(1 / 60);
};
/** A battle in which nothing attacks: the portals are taken away before the first wave. Nothing grows on the map either: what falls where a tree stands is lost. */
const quiet = (seed) => {
  const sim = createSimulation(sheets, 'battle_island', { seed, player: true, generate: false });
  for (const e of sim.entities) if (e.dna.waveSpawner || e.waveFlag) sim.remove(e);
  return sim;
};
const shelters = (sim) => sim.entities.filter((e) => e.valid() && sim.player.dna.respawn.includes(e.dna));
const events = (sim, type) => sim.events.filter((e) => e.type === type);

// ───────────────────────────── 1. down ─────────────────────────────
{
  const sim = quiet(5);
  const p = sim.player;
  expect(p.dna.savable, 'the player record is savable');
  expect(!sim.registry.get('battle_krafteer').savable, 'the battle krafteer record is not savable');
  expect(Array.isArray(p.dna.respawn) && p.dna.respawn.length === 3, 'the player record names three shelters to respawn at');
  run(sim, 1);
  const carried = sim.itemsOf(p).length;
  expect(carried > 0, 'the player starts with things');
  const at = { x: p.x, y: p.y };
  p.health = 0;
  run(sim, 5);
  expect(p.dead && p.down, 'at health 0 the player is down');
  expect(!p.removed && sim.entity(p.id) === p, 'the player who is down is still in the world');
  expect(p.valid(), 'one who is down may still be acted on (D0): it can be healed');
  expect(!p.canBeSeen(), 'one who is down is not picked as a new target (E0)');
  expect(p.x === at.x && p.y === at.y, 'the player who is down stays where it fell');
  expect(sim.itemsOf(p).length === carried, `the player who is down keeps what it carried (${sim.itemsOf(p).length} of ${carried})`);
  expect(p.health === 0, `nothing restores the health of one who is down (${p.health})`);
  expect(events(sim, 'death').filter((e) => e.a === p.id).length === 1, 'going down is told once');
  for (const type of ['move', 'stop', 'pick', 'consume', 'craft']) {
    const r = command(p, { type, x: p.cellX + 2, y: p.cellY, entityId: -1, itemId: -1 });
    expect(!r.ok && r.reason === 'dead', `one who is down takes no ${type} order (${JSON.stringify(r)})`);
  }
  expect((sim.state.gameState & 1) === 1 || sim.over, 'the player who is down still counts for the side that is winning');
  run(sim, 20);
  expect(p.down && !p.removed, 'after twenty more seconds the player is still down, and still there');
  expect(!(sim.over && sim.state.gameState === 2), 'the battle is not lost while the player is in it, down or not');

  // ───────────────────────────── 2. healed ─────────────────────────────
  p.applyDeltas(12, 0, 0, 0);
  run(sim, 0.1);
  expect(!p.dead && !p.down && p.canBeSeen(), 'healed above 0, the player is up again');
  expect(command(p, { type: 'move', x: p.cellX + 1, y: p.cellY }).ok, 'and takes orders again');
  expect(!command(p, { type: 'respawn' }).ok, 'one who is standing cannot respawn');
  expect(events(sim, 'respawn').length === 0, 'nothing respawned so far');
  said.push(`down: the player stays where it fell with its ${carried} things, takes no order, and a heal puts it back up`);
}

// ───────────────────────────── 3. respawn ─────────────────────────────
{
  const sim = quiet(7);
  const p = sim.player;
  const dna = sim.registry.get('leaf_shelter');
  // two more shelters: one four cells from where the player will fall, one far off
  run(sim, 1);
  const far = shelters(sim)[0];
  expect(Boolean(far), 'the battle map has a shelter');
  const fall = sim.freeCellNear(far.cellX + 9, far.cellY + 9, p.dna);
  sim.moveTo(p, fall.x, fall.y);
  const nearCell = sim.freeCellNear(fall.x + 3, fall.y, dna);
  const near = sim.spawn(dna, nearCell.x, nearCell.y);
  const d2 = (o) => (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
  expect(d2(near) < d2(far), 'the new shelter is the nearer one');
  p.stamina = 3;
  p.infection = 40;
  const carried = sim.itemsOf(p).map((i) => i.id);
  p.health = 0;
  run(sim, 2);
  const r = command(p, { type: 'respawn' });
  expect(r.ok, `the player who is down can respawn (${JSON.stringify(r)})`);
  expect(!p.dead && !p.removed && p.valid() && p.canBeSeen(), 'after the respawn the player is alive');
  expect(p.x === near.x + 1 && p.y === near.y + 1, `it stands one cell on from the nearest shelter on both axes (${p.x},${p.y} for a shelter at ${near.x},${near.y})`);
  expect(p.health === p.dna.maxHealth && p.stamina === p.dna.maxStamina && p.infection === 0, `health and stamina are full, the infection gone (${p.health}, ${p.stamina}, ${p.infection})`);
  expect(sim.itemsOf(p).length === 0, 'it carries nothing');
  const dropped = carried.map((id) => sim.entity(id)).filter((e) => e && !e.removed && e.parent < 0);
  expect(dropped.length > 0, 'what it carried lies on the ground');
  expect(dropped.every((e) => Math.abs(e.x - fall.x) <= 0.6 + 1e-9 && Math.abs(e.y - fall.y) <= 0.6 + 1e-9), 'everything dropped lies within 0.6 of where it fell');
  expect(carried.every((id) => { const e = sim.entity(id); return !e || e.removed || e.parent < 0; }), 'nothing it carried is still held by anything');
  expect(p.task === null && p.reach === null, 'it has no task');
  expect(events(sim, 'respawn').filter((e) => e.a === p.id).length === 1, 'the respawn is told once');
  expect(events(sim, 'objective').some((e) => e.a === ON.Respawn && e.b === p.dna.dnaId), 'the objectives hear Respawn with the player record');
  const hold = command(p, { type: 'move', x: p.cellX + 2, y: p.cellY });
  expect(!hold.ok, 'for a second after the respawn it takes no movement order');
  run(sim, 1.1);
  expect(command(p, { type: 'move', x: p.cellX + 2, y: p.cellY }).ok, 'after that second it walks again');
  run(sim, 3);
  expect(p.x !== near.x + 1 || p.y !== near.y + 1, 'and it does walk');
  said.push(`respawn: ${dropped.length} of ${carried.length} things lie where it fell; it stands beside the nearer of ${shelters(sim).length} shelters, whole`);

  // no shelter left: back to where the player first stood
  for (const s of shelters(sim)) sim.remove(s);
  p.health = 0;
  run(sim, 1);
  expect(command(p, { type: 'respawn' }).ok, 'it can respawn without a shelter');
  expect(p.x === sim.playerStart.x && p.y === sim.playerStart.y, 'without a shelter it is back where it first stood');
}

// ───────────────────────────── 4. the others still die ─────────────────────────────
{
  const sim = quiet(9);
  run(sim, 1);
  const hero = sim.entities.find((e) => e.dna.id === 'battle_krafteer');
  expect(Boolean(hero), 'the krafteer is there');
  hero.health = 0;
  run(sim, 1);
  expect(hero.removed, 'the battle krafteer, whose record is not savable, is taken away when it dies');
  expect(!sim.player.removed && !sim.player.dead, 'the player is untouched by that');
  // f1: what a thing without a split carries falls too (the chance is 100 then), it is not lost with it
  const bag = sim.spawn(sim.registry.get('leather_bag'), sim.player.cellX + 2, sim.player.cellY);
  const stick = sim.spawn(sim.registry.get('stick'), bag.x, bag.y);
  sim.give(bag, stick);
  expect(!bag.dna.split && stick.parent === bag.id, 'a leather bag has no split, and holds a stick');
  bag.health = 0;
  run(sim, 0.5);
  expect(bag.removed, 'the bag is taken away when it dies');
  expect(!stick.removed && stick.parent < 0 && Math.abs(stick.x - bag.x) <= 0.6 && Math.abs(stick.y - bag.y) <= 0.6, `what it held lies within 0.6 of it (${stick.removed ? 'removed' : `${stick.x},${stick.y}`})`);
  run(sim, 10);
  expect(!sim.over, 'with the krafteer dead and the player in the battle, the battle goes on (both sides have someone)');
}

// ───────────────────────────── 5. the HUD and the figure ─────────────────────────────
{
  const sim = quiet(11);
  const parts = {};
  const root = { innerHTML: '', addEventListener() {}, querySelector: (s) => parts[s] ?? (parts[s] = { innerHTML: '' }), querySelectorAll: () => [] };
  const hud = new Hud(root, () => {});
  const state = { sim, player: sim.player, menu: null, panel: null, pending: null, toasts: [], objectives: null, pointer: null };
  const banner = () => parts['[data-part="banner"]']?.innerHTML ?? '';
  run(sim, 1);
  hud.render(state);
  expect(!banner().includes('data-kind="respawn"'), 'no respawn button while the player stands');
  sim.player.health = 0;
  run(sim, 1);
  hud.render(state);
  expect(banner().includes('data-kind="respawn"') && banner().includes('重生'), 'while the player is down the HUD offers「重生」');
  expect(banner().includes('叶棚'), `the card names where the respawn leads (${banner().replace(/<[^>]+>/g, ' ').trim()})`);
  command(sim.player, { type: 'respawn' });
  hud.render(state);
  expect(!banner().includes('data-kind="respawn"'), 'after the respawn the card is gone');
  expect(CLIPS.some((c) => c.name === 'down'), 'the figures have a clip for one who is down');
  said.push('HUD: the「重生」card shows while the player is down, and only then');
}

if (problems.length > 0) {
  console.error(`${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
for (const s of said) console.log(s);
console.log('\nrespawn: the player goes down, is healed or respawns as the original has it');
