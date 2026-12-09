// Checks the effects of game.dl (src/fx.js, src/particles.js) in Node: no browser, no engine.
//
//   node tools/fx-check.mjs
//
// 1. The tables: every particle record and effect list of the sheet is read, and every particle an effect names
//    is a record that exists.
// 2. Every particle record spawns and ages: no value that is not a number, and the billboards are finite.
// 3. On the battle island: what the sheet says happens does happen — a hit on a wooden fence shows wood chips
//    and wobbles it, a stone wall that dies breaks, a campfire smokes, a portal fogs, a body above 50 degrees
//    burns, a step on grass shows, a fireball's hit burns for four seconds, the end of a wave shakes the camera.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Effects, readEffects } from '../src/fx.js';
import { Particles } from '../src/particles.js';
import { createSimulation } from '../src/sim/world.js';
import { readSheets } from '../src/world.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);
const tables = readEffects(sheets.game);

// 1. the tables
const lists = [...tables.fx.values()];
const named = lists.flatMap((l) => [...l.react.values()].flatMap((r) => r.particles).concat(l.emit.flatMap((e) => e.particles), l.footsteps.flatMap((f) => f.particles), l.cause.flatMap((c) => c.particles)));
const missing = [...new Set(named.filter((name) => !tables.particles.has(name)))];
if (missing.length) fail(`tables: effects name ${missing.length} particles that are not records: ${missing.slice(0, 5).join(', ')}`);
if (tables.particles.size !== 39) fail(`tables: ${tables.particles.size} particle records, expected 39`);
// the sheet has 188 entries; "WoodFloor" is written twice
if (tables.fx.size !== 187 || sheets.game.fx.length !== 188) fail(`tables: ${tables.fx.size} effect lists from ${sheets.game.fx.length} entries, expected 187 of 188`);

// 2. every record spawns and ages
const drawn = [];
const pool = { capacity: 1e9, live: [], renderer: { setBillboards: (items) => drawn.push(items) } };
for (const def of tables.particles.values()) {
  try {
    for (let i = 0; i < 40; i++) Particles.prototype.spawn.call(pool, def, [10, 1, 10], { scale: 1 });
  } catch (err) {
    fail(`spawn: ${def.id} does not spawn — ${err.message}`);
  }
}
if (pool.live.length !== tables.particles.size * 40) fail(`spawn: ${pool.live.length} particles from ${tables.particles.size} records x 40`);
for (let i = 0; i < 240; i++) Particles.prototype.update.call(pool, 1 / 60);
const items = drawn[drawn.length - 1];
const bad = items.filter((b) => ![...b.position, b.width, b.height, b.opacity, ...b.color].every(Number.isFinite) || b.opacity < 0 || b.opacity > 1 || b.width < 0);
if (bad.length) fail(`age: ${bad.length} billboards are not finite (${JSON.stringify(bad[0])})`);
if (pool.live.length === 0) fail('age: no particle lived for four seconds');
for (const def of tables.particles.values()) {
}

// 3. the battle island
const sim = createSimulation(sheets, 'battle_island', { seed: 1, player: true });
for (let i = 0; i < 240; i++) sim.step(1 / 60); // four seconds: the wave's first enemies have come out
const spawned = [];
const hooks = { place: (e) => [e.x, e.y, 0], shake: 0, wobbles: [], vibrate: 0 };
const sink = { spawn: (def) => spawned.push(def.id), clear() {} };
const effects = new Effects(tables, sink, {
  place: hooks.place,
  shake: (amount) => { hooks.shake += amount; },
  wobble: (e, amount) => hooks.wobbles.push([e.dna.id, amount]),
  vibrate: (seconds) => { hooks.vibrate += seconds; },
});
effects.consume(sim);
const emit = (type, a, b = -1) => {
  sim.emit(type, a, b);
  effects.consume(sim);
};
const has = (name) => spawned.includes(name);
const since = (mark) => spawned.slice(mark);

// the enemies' lists are not named by their records: they are the ones named like their sprites
let mark = spawned.length;
const soldier = sim.entities.find((e) => e.waveFlag && e.valid());
if (!soldier) fail('react: no enemy has come out of the portals after four seconds');
else {
  mark = spawned.length;
  emit('hit', soldier.id);
  if (!since(mark).includes('Bleed')) fail(`react: a hit on ${soldier.dna.id} shows no Bleed (its lists: ${effects.listsOf(soldier.dna).map((l) => l.id)})`);
  mark = spawned.length;
  emit('death', soldier.id);
  if (!since(mark).includes('Bleed')) fail(`react: the death of ${soldier.dna.id} shows no Bleed`);
}
const fence = sim.spawn(sim.registry.get('wood_fence'), 20, 20);
mark = spawned.length;
emit('hit', fence.id);
if (!since(mark).includes('HitWood')) fail('react: a hit on a wood fence shows no HitWood');
if (!hooks.wobbles.some(([id, amount]) => id === 'wood_fence' && amount >= 0.5 && amount <= 1)) fail('react: a hit on a wood fence does not wobble it by the record\'s 0.5..1');
const wall = sim.entities.find((e) => e.dna.id === 'stone_wall');
mark = spawned.length;
emit('death', wall.id);
if (!since(mark).includes('BreakStone')) fail('react: a stone wall that dies shows no BreakStone');
mark = spawned.length;
emit('equip', sim.player.id);
emit('pick', sim.player.id);
emit('consume', sim.player.id);
if (!since(mark).includes('Healing')) fail('react: eating shows no Healing');
mark = spawned.length;
emit('waveEnd', 1, 1);
if (hooks.shake < 2) fail(`react: the end of a wave shook the camera by ${hooks.shake}, not by the two records' 1 each`);
if (!since(mark).includes('LevelUp') && !hooks.vibrate) fail('react: the end of a wave shows nothing');

// a fireball's hit: FireHit for four seconds at 0.25 a second, where it landed
const ball = sim.spawn(sim.registry.get('tower_fireball'), 20, 22);
mark = spawned.length;
emit('attack', ball.id, fence.id);
for (let i = 0; i < 300; i++) effects.update(1 / 60, sim);
const burns = since(mark).filter((id) => id === 'FireHit').length;
if (burns !== 3) fail(`cause: a fireball's hit showed FireHit ${burns} times in 5 s, expected 3 (one burst of the record's 3, at 0.25 a second for 4 s)`);

// the emitters: a campfire smokes, a portal fogs, a hot body burns, a cold one freezes, an infected one shows it
mark = spawned.length;
for (let i = 0; i < 180; i++) effects.update(1 / 60, sim);
if (!since(mark).includes('Smoke')) fail('emit: the campfire does not smoke');
if (!since(mark).includes('Fog')) fail('emit: the portals do not fog');
fence.temperature = 60;
mark = spawned.length;
for (let i = 0; i < 120; i++) effects.update(1 / 60, sim);
if (!since(mark).includes('Burning')) fail('emit: a body at 60 degrees does not burn');
fence.temperature = -5;
mark = spawned.length;
for (let i = 0; i < 600; i++) effects.update(1 / 60, sim);
if (!since(mark).includes('Frozen')) fail('emit: a body at -5 degrees does not freeze');
fence.temperature = 0;
fence.infection = 10;
mark = spawned.length;
for (let i = 0; i < 240; i++) effects.update(1 / 60, sim);
if (!since(mark).includes('PoisonHit')) fail('emit: an infected body shows nothing');

// footsteps: on grass, while walking
const grass = sim.terrain.find((t) => t.fx?.includes('Grass'));
const walker = sim.spawn(sim.registry.get('player_male'), 20, 24);
walker.ground = grass;
walker.movedAt = sim.time;
mark = spawned.length;
for (let i = 0; i < 30; i++) {
  walker.movedAt = sim.time;
  effects.update(1 / 60, sim);
}
if (!since(mark).includes('GrassWalk')) fail('footsteps: walking on grass shows no GrassWalk');

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
const kinds = [...new Set(spawned)].sort().join(' ');
console.log(`${tables.particles.size} particle records and ${tables.fx.size} effect lists; ${named.length} particle names, all records; every record spawns and ages; ${spawned.length} particles played on the battle island — ${kinds} — the effects hold`);
