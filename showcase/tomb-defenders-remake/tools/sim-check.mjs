// Checks the simulation core (src/sim/) in Node: no browser, no engine.
//
//   node tools/sim-check.mjs
//
// 1. Numeric probes. Every formula of the combat, vitals, movement and wave code is written out again here, from
//    docs/original-behaviour.md and independently of src/sim/, and compared with what the simulation computes on
//    random inputs.
// 2. Paths and walking: the pathfinders' results are valid paths, and a walker covers exactly speed x slow x dt.
// 3. Duels: an attacker against a dummy, run through the real tick loop, hits at the record's rate and for the
//    record's damage; a tower's shot lands after distance / speed; a hit on a record with modifyBack is answered.
// 4. The battle island: three seeds for two minutes each — the same seed is the same run, nothing is NaN or out
//    of bounds, the wave spawns one enemy per second at the portals, and the battle's bookkeeping holds.
// 5. The player: the container's arithmetic and every player task against the bytecode's rules, on an empty
//    map with one player; and the player on the real battle island, holding what the map's settings say.
// 6. What takes a cell, where things fall and what a change of record keeps (docs/original-behaviour.md §7g).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSheets } from '../src/world.js';
import { GROUP, makeFilter, shares } from '../src/sim/dna.js';
import { Container } from '../src/sim/container.js';
import { Entity } from '../src/sim/entity.js';
import { actionsFor, command, messageFor, recipesFor, toolFor } from '../src/sim/player.js';
import { Slots, TAP_LAST, TAP_WAIT, bagTap, dragTo, handTap, viewTap } from '../src/slots.js';
import { makeRng } from '../src/sim/rng.js';
import { CastMovement, ModifyTask } from '../src/sim/tasks.js';
import { createSimulation, createWave } from '../src/sim/world.js';

const data = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data');
const sheets = readSheets(Object.fromEntries(['content', 'maps', 'game', 'rules'].map((n) => [n, readFileSync(path.join(data, `${n}.dl`), 'utf8')])));
const problems = [];
const fail = (msg) => problems.push(msg);
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (v) => Math.floor(v + 0.5);
const empty = (seed = 1) => createSimulation(sheets, 'battle_island', { seed, placed: false, groundRegen: false });
const dnaOf = (sim, id, over = {}) => ({ ...sim.registry.get(id), ...over });
const section = (name) => {
  const before = problems.length;
  return () => {
    const bad = problems.length - before;
    if (bad) console.log(`  ${name}: ${bad} problem(s)`);
  };
};

// ───────────────────────────── 1. numeric probes ─────────────────────────────

/** The document's damage formula, §4. */
function expectHit({ aStamina, aMaxStamina, aCounterMode, aCounter, aU, tResist, tU, mh, ms, mi, mt }) {
  let k = Math.min(1, (2 * aStamina) / aMaxStamina);
  if (aStamina === 0) k = 0.1;
  const resist = mh < 0 ? 1 - tResist : 1;
  const counter = aCounterMode === 1 ? 1 + aCounter / 100 : 1;
  k = k * counter * aU * tU;
  return [mh * k * resist, ms * k, mi * k, mt * k];
}

/** The document's vitals formula, §5 (without the slow factor, which the document has wrong). */
function expectVitals(s) {
  const sr = s.stamina / s.maxStamina;
  const body = s.temperature / 100;
  const cold = -clamp(s.resistCold + body, -1, 0);
  const heat = clamp(body - 0.5 - s.resistHeat, 0, 1);
  const infection = clamp(s.infection / 100 - s.resistInfection, 0, 1);
  return [
    (infection <= 0 && sr > 0.9 ? s.healHealth : 0) - (heat > 0 ? 0.01 * s.maxHealth : 0) - (infection > 0 ? 0.01 * s.maxHealth : 0),
    s.healStamina - cold * 0.01 * s.maxStamina,
    s.infection > 0 ? -s.healInfection : 0,
    ((s.ambient < 0 ? s.ambient * (1 - s.resistCold) : s.ambient) - s.temperature) * 0.05,
  ];
}

function probes() {
  const sim = empty(7);
  const rng = makeRng(99);
  const r = (a, b) => rng.e(a, b);
  const ri = (a, b) => rng.g(a, b);
  const pick = (list) => list[rng.int(list.length)];
  let done = 0;
  let worst = 0;
  const same = (label, got, want, eps) => {
    if (!near(got, want, eps)) fail(`${label}: got ${got}, the formula gives ${want}`);
    else worst = Math.max(worst, Math.abs(got - want) / Math.max(1, Math.abs(want)));
    done++;
  };

  // Entity.E: clamps, and "changed" is the whole-number comparison
  for (let i = 0; i < 3000; i++) {
    const d = dnaOf(sim, 'enemy_soldier', { maxHealth: r(1, 500), maxStamina: r(1, 500) });
    const e = new Entity(sim, 1, d, 0, 0);
    e.health = r(0, d.maxHealth);
    e.stamina = r(0, d.maxStamina);
    e.infection = r(0, 100);
    e.temperature = r(-100, 100);
    const before = [e.health, e.stamina, e.infection, e.temperature];
    const deltas = i % 7 === 0 ? [0, 0, 0, 0] : [r(-60, 60), r(-60, 60), r(-30, 30), r(-30, 30)];
    const want = [clamp(before[0] + deltas[0], 0, d.maxHealth), clamp(before[1] + deltas[1], 0, d.maxStamina), clamp(before[2] + deltas[2], 0, 100), clamp(before[3] + deltas[3], -100, 100)];
    const changed = want.some((v, k) => Math.trunc(v) !== Math.trunc(before[k]));
    const got = e.applyDeltas(...deltas);
    if (got !== (deltas.every((v) => v === 0) ? false : changed)) fail(`E: "changed" is ${got} for ${before} + ${deltas}`);
    [e.health, e.stamina, e.infection, e.temperature].forEach((v, k) => same('E', v, want[k]));
  }

  // Entity.G0: the single-target hit
  for (let i = 0; i < 3000; i++) {
    const aDna = dnaOf(sim, 'enemy_soldier', { maxStamina: r(1, 1000), counterMode: pick([0, 0, 1, 2]) });
    const tDna = dnaOf(sim, 'stone_wall', { maxHealth: r(1, 5000), maxStamina: r(1, 500), resistDamage: pick([0, 0, 0.25, 0.5, 1, 1.5]) });
    const mDna = dnaOf(sim, 'tower_arrow', { equip: 0, modifyRange: 0, modifyHealth: ri(-60, 20), modifyStamina: ri(-20, 20), modifyInfection: ri(-10, 10), modifyTemperature: ri(-10, 10) });
    const a = new Entity(sim, 1, aDna, 0, 0);
    const t = new Entity(sim, 2, tDna, 1, 0);
    const m = new Entity(sim, 3, mDna, 0, 0);
    a.stamina = i % 9 === 0 ? 0 : r(0, aDna.maxStamina);
    a.counter = ri(0, 100);
    a.damageScale = pick([1, 1, 10, 2.5]);
    t.damageScale = pick([1, 1, 10, 0.5]);
    t.health = r(0, tDna.maxHealth);
    t.stamina = r(0, tDna.maxStamina);
    t.infection = r(0, 100);
    t.temperature = r(-100, 100);
    const before = [t.health, t.stamina, t.infection, t.temperature];
    const want = expectHit({ aStamina: a.stamina, aMaxStamina: aDna.maxStamina, aCounterMode: aDna.counterMode, aCounter: a.counter, aU: a.damageScale, tResist: Math.min(1, tDna.resistDamage), tU: t.damageScale, mh: mDna.modifyHealth, ms: mDna.modifyStamina, mi: mDna.modifyInfection, mt: mDna.modifyTemperature });
    const changed = a.hit(t, m);
    const after = [t.health, t.stamina, t.infection, t.temperature];
    after.forEach((v, k) => same('G0', v, clamp(before[k] + want[k], k === 0 ? 0 : k === 1 ? 0 : k === 2 ? 0 : -100, k === 0 ? tDna.maxHealth : k === 1 ? tDna.maxStamina : k === 2 ? 100 : 100)));
    if (changed !== after.some((v, k) => Math.trunc(v) !== Math.trunc(before[k]))) fail('G0: "changed" disagrees with the vitals');
    if (t.lastAttacker !== m) fail('G0: the last attacker is not the modifier');
    // a modifier that must be equipped and is not does nothing
    const bare = new Entity(sim, 4, dnaOf(sim, 'machete'), 0, 0);
    const hp = t.health;
    if (a.hit(t, bare) !== false || t.health !== hp) fail('G0: an unequipped tool with `equip` still hit');
  }

  // Entity.H0: the area burst — four random factors, then the victims in id order
  for (let i = 0; i < 400; i++) {
    const s = empty(1000 + i);
    const range = ri(1, 5);
    const mDna = dnaOf(s, 'tower_iceball', { modifyRange: range, modifyHealth: ri(-40, -1), modifyStamina: ri(-5, 5), modifyInfection: ri(-5, 5), modifyTemperature: ri(-5, 5), modify: GROUP.ENEMY | GROUP.PLAYER, modifyExplode: i % 2 === 0 });
    const centre = s.spawn(mDna, 20, 20);
    centre.damageScale = pick([1, 2, 0.5]);
    const victims = [];
    for (let k = 0; k < 12; k++) {
      const group = pick([GROUP.ENEMY, GROUP.PLAYER, GROUP.STRUCTURE]);
      const d = dnaOf(s, 'enemy_soldier', { group, dnaId: 5000 + k, maxHealth: 1000, maxStamina: 100, resistDamage: pick([0, 0.3, 1]), modify: 0 });
      const e = s.spawn(d, 20 + r(-6, 6), 20 + r(-6, 6));
      e.health = r(0, 1000);
      e.stamina = r(0, 100);
      e.infection = r(0, 100);
      e.temperature = r(-100, 100);
      victims.push(e);
    }
    // one of the modifier's own record (never hit) and one that sits in a container (never hit)
    const twin = s.spawn(dnaOf(s, 'tower_iceball', { dnaId: mDna.dnaId }), 20.5, 20);
    const boxed = s.spawn(dnaOf(s, 'enemy_soldier', { dnaId: 6001 }), 20.2, 20);
    boxed.parent = centre.id;
    const before = victims.map((e) => [e.health, e.stamina, e.infection, e.temperature]);
    // the four factors come from the generator in this order; the expectation uses its own copy of the sequence
    const want4 = makeRng(77 + i);
    const h = mDna.modifyHealth * centre.damageScale * want4.e(1, 1.05);
    const st = mDna.modifyStamina * centre.damageScale * want4.e(1, 1.05);
    const inf = mDna.modifyInfection * want4.e(1, 1.05);
    const temp = mDna.modifyTemperature * want4.e(1, 1.05);
    s.rng = makeRng(77 + i);
    const burst = centre.burst(centre, centre, range);
    let any = false;
    victims.forEach((e, k) => {
      const d2 = (e.x - 20) ** 2 + (e.y - 20) ** 2;
      const inRange = d2 < range * range && shares(mDna.modify, e.dna.group);
      const resist = mDna.modifyHealth < 0 ? 1 - Math.min(1, e.dna.resistDamage) : 1;
      const want = inRange ? [clamp(before[k][0] + h * resist, 0, 1000), clamp(before[k][1] + st, 0, 100), clamp(before[k][2] + inf, 0, 100), clamp(before[k][3] + temp, -100, 100)] : before[k];
      if (inRange) any = true;
      [e.health, e.stamina, e.infection, e.temperature].forEach((v, c) => same('H0', v, want[c]));
    });
    if (burst !== any) fail(`H0: returned ${burst} with ${any ? 'a' : 'no'} victim in range`);
    if (twin.health !== 20 || boxed.health !== 100) fail('H0: hit the modifier\'s own record or an entity in a container');
    if ((centre.health === 0) !== (mDna.modifyExplode && any)) fail('H0: modifyExplode did not use up the modifier');
  }

  // Entity.K, Entity.M, the reach test, Entity.w / z / y
  for (let i = 0; i < 3000; i++) {
    const d = dnaOf(sim, 'enemy_soldier', { speed: ri(0, 20), resistDamage: r(-0.5, 1.5), mobility: pick([0, GROUP.land, GROUP.land | GROUP.sand | GROUP.ground | GROUP.field]), modify: pick([0, GROUP.ENEMY, GROUP.PLAYER | GROUP.STRUCTURE]) });
    const e = new Entity(sim, 1, d, r(-5, 5), r(-5, 5));
    e.slow = pick([1, 0.3]);
    e.stamina = i % 5 === 0 ? 0 : r(0.1, 100);
    same('K', e.resist(), Math.min(1, d.resistDamage));
    same('M', e.stepDistance(), Math.max(0.1, d.speed * e.slow * (e.stamina === 0 ? 0.75 : 1)));
    const x = r(-8, 8);
    const y = r(-8, 8);
    const radius = pick([0.5, 1, 1.1, 1.5, 1.99, 2, 3.5, 7]);
    const want = radius < 2 ? round(Math.max(Math.abs(x - e.x), Math.abs(y - e.y))) <= radius : (x - e.x) ** 2 + (y - e.y) ** 2 <= radius * radius;
    if (e.within(x, y, radius) !== want) fail(`reach: ${radius} at ${x - e.x}, ${y - e.y}`);
    const t = new Entity(sim, 2, dnaOf(sim, 'stone_wall', { group: pick([GROUP.ENEMY, GROUP.STRUCTURE | GROUP.ROCK, GROUP.PLAYER]), mobility: pick([0, GROUP.land, GROUP.water]) }), 0, 0);
    const chase = d.chase;
    const wantW = (d.modify & t.dna.group) !== 0 || (!chase.empty && (chase.exclude & t.dna.group) === 0 && !chase.excludeDnas.includes(t.dna.id) && ((chase.include & t.dna.group) !== 0 || chase.includeDnas.includes(t.dna.id)));
    if (e.actsOn(t) !== wantW) fail('w: the modify mask / chase filter test');
    // Entity.z(other): this entity's mobility against the ground the OTHER is on (ModifyTask.b 0x006d: attacker.z(target))
    t.ground = pick([null, dnaOf(sim, 'fields', { surface: pick([0, GROUP.field, GROUP.water, GROUP.ground, GROUP.land]) })]);
    e.ground = dnaOf(sim, 'fields', { surface: GROUP.water }); // what the asker stands on has no say
    const wantZ = d.mobility <= 0 || t.ground === null || t.ground.surface <= 0 || (t.ground.surface & d.mobility) > 0;
    if (e.surfaceAllows(t) !== wantZ) fail('z: the surface test');
  }

  // Entity.o0: the vitals tick
  for (let i = 0; i < 3000; i++) {
    const d = dnaOf(sim, 'player_male', {
      maxHealth: r(1, 2000), maxStamina: r(1, 1000),
      resistCold: pick([0, 0.2, 0.5, 1, 1.4]), resistHeat: pick([0, 0.3, 1, 2]), resistInfection: pick([0, 0.5, 1]),
      healHealth: pick([0, 1, 2.5]), healStamina: pick([0, 0.5, 3]), healInfection: pick([0, 1, 4]),
    });
    const e = new Entity(sim, 1, d, 0, 0);
    e.stamina = i % 11 === 0 ? 0 : r(0, d.maxStamina);
    e.health = r(0, d.maxHealth);
    e.infection = pick([0, 0, r(0, 100)]);
    e.temperature = pick([0, r(-100, 100)]);
    e.ground = dnaOf(sim, 'fields', { temperature: pick([0, 20, 25, 40, -10, -30]) });
    const before = [e.health, e.stamina, e.infection, e.temperature];
    const ambient = e.ground.temperature;
    const want = expectVitals({ stamina: e.stamina, maxStamina: d.maxStamina, temperature: e.temperature, infection: e.infection, ambient, resistCold: Math.min(1, d.resistCold), resistHeat: Math.min(1, d.resistHeat), resistInfection: Math.min(1, d.resistInfection), maxHealth: d.maxHealth, healHealth: d.healHealth, healStamina: d.healStamina, healInfection: d.healInfection });
    e.vitals();
    const limits = [[0, d.maxHealth], [0, d.maxStamina], [0, 100], [-100, 100]];
    [e.health, e.stamina, e.infection, e.temperature].forEach((v, k) => same('o0', v, clamp(before[k] + want[k], limits[k][0], limits[k][1])));
    // the original tests the stamina ratio twice, so the slow factor is 0.3 whatever the stamina
    if (e.slow !== 0.3) fail(`o0: the slow factor is ${e.slow} at stamina ${e.stamina}/${d.maxStamina}`);
  }

  // Entity.K and Entity.o0 with clothes on: what is worn on the head, torso, legs and feet adds its resistCold to
  // the damage resistance, and its three resistances to the vitals' — for a stash container (a player's) only;
  // without one, nothing is added and the vitals' three are not capped
  for (let i = 0; i < 600; i++) {
    const stash = i % 3 !== 0;
    const d = dnaOf(sim, stash ? 'player_male' : 'enemy_soldier', {
      maxHealth: r(1, 2000), maxStamina: r(1, 1000), resistDamage: pick([0, 0.1, 0.4]),
      resistCold: pick([0, 0.2, 1.4]), resistHeat: pick([0, 0.3, 2]), resistInfection: pick([0, 0.5, 1.2]),
      healHealth: pick([0, 1]), healStamina: pick([0, 0.5]), healInfection: pick([0, 1]),
      ...(stash ? {} : { container: { size: 4, stash: false } }),
    });
    if (!!d.container?.stash !== stash) fail(`worn: ${d.id} is ${d.container?.stash ? '' : 'not '}a stash`);
    const e = new Entity(sim, 1, d, 0, 0);
    e.container = new Container(e);
    const clothes = [-1, -2, -3, -5, -4].filter(() => rng.float() < 0.6).map((slot) => {
      const c = new Entity(sim, 10 - slot, dnaOf(sim, 't_shirt', { resistDamage: pick([0, 0.9]), resistCold: pick([0, 0.1, 0.3]), resistHeat: pick([0, 0.2]), resistInfection: pick([0, 0.25]) }), 0, 0);
      e.container.put(c, slot);
      return { slot, dna: c.dna };
    });
    const counted = stash ? clothes.filter((c) => c.slot !== -4).map((c) => c.dna) : [];
    const sum = (key) => counted.reduce((a, c) => a + c[key], 0);
    same('K worn', e.resist(), Math.min(1, d.resistDamage + sum('resistCold')));
    e.stamina = r(0, d.maxStamina);
    e.health = r(0, d.maxHealth);
    e.infection = pick([0, r(0, 100)]);
    e.temperature = pick([0, r(-100, 100)]);
    e.ground = dnaOf(sim, 'fields', { temperature: pick([0, 25, 40, -10, -30]) });
    const before = [e.health, e.stamina, e.infection, e.temperature];
    const cap = (v) => (stash ? Math.min(1, v) : v);
    const want = expectVitals({ stamina: e.stamina, maxStamina: d.maxStamina, temperature: e.temperature, infection: e.infection, ambient: e.ground.temperature, resistCold: cap(d.resistCold + sum('resistCold')), resistHeat: cap(d.resistHeat + sum('resistHeat')), resistInfection: cap(d.resistInfection + sum('resistInfection')), healHealth: d.healHealth, healStamina: d.healStamina, healInfection: d.healInfection, maxHealth: d.maxHealth });
    e.vitals();
    const limits = [[0, d.maxHealth], [0, d.maxStamina], [0, 100], [-100, 100]];
    [e.health, e.stamina, e.infection, e.temperature].forEach((v, k) => same('o0 worn', v, clamp(before[k] + want[k], limits[k][0], limits[k][1])));
  }

  // Entity.O: the ground's stamina per step, for starving records only
  for (let i = 0; i < 1000; i++) {
    const d = dnaOf(sim, 'puma', { starve: i % 3 !== 0, maxStamina: r(1, 200) });
    const e = new Entity(sim, 1, d, 0, 0);
    e.stamina = r(0, d.maxStamina);
    e.ground = dnaOf(sim, 'fields', { modifyStamina: pick([-1, -2, -5, 3, 0]) });
    const before = e.stamina;
    e.walkStamina();
    same('O', e.stamina, clamp(before + (d.starve ? e.ground.modifyStamina * 0.01 : 0), 0, d.maxStamina));
  }

  // CastMovement: a straight flight, arrival when the elapsed time passes distance / speed
  for (let i = 0; i < 2000; i++) {
    const x0 = r(-20, 20);
    const y0 = r(-20, 20);
    const x1 = r(-20, 20);
    const y1 = r(-20, 20);
    const speed = r(1, 50);
    const flight = new CastMovement(x0, y0, x1, y1, speed);
    const duration = Math.hypot(x1 - x0, y1 - y0) / speed;
    same('cast duration', flight.duration, duration);
    let t = 0;
    for (let step = 0; step < 40; step++) {
      const dt = r(0.001, 0.05);
      t += dt;
      const flying = flight.advance(dt);
      if (t > duration) {
        if (flying || flight.x !== x1 || flight.y !== y1) fail('cast: did not arrive at the end point');
        break;
      }
      same('cast x', flight.x, x0 + ((x1 - x0) * t) / duration);
      same('cast y', flight.y, y0 + ((y1 - y0) * t) / duration);
    }
  }

  // WaveGenerator.b: the battle wave's composition
  for (let seed = 1; seed <= 60; seed++) {
    const s = createSimulation(sheets, 'battle_island', { seed, placed: false, groundRegen: false });
    const wave = s.battleWave();
    const cfg = s.config;
    if (cfg.levels.end !== cfg.levels.start + 1 || cfg.levels.start < 5 || cfg.levels.start > 19) fail(`wave: battle levels ${cfg.levels.start}..${cfg.levels.end}`);
    if (!(wave.difficulty >= 0.1 && wave.difficulty < 0.5)) fail(`wave: difficulty ${wave.difficulty}`);
    const cast = s.waveCast(cfg.levels.start);
    const leaders = wave.entries.filter((x) => x.dna && shares(x.dna.group, GROUP.LEADER)).map((x) => x.dna);
    const troopers = wave.entries.filter((x) => x.dna && !shares(x.dna.group, GROUP.LEADER)).map((x) => x.dna);
    const gaps = wave.entries.filter((x) => x.dna === null).length;
    if (leaders.length !== cast.leaders.length) fail(`wave: ${leaders.length} leaders, the pool has ${cast.leaders.length}`);
    if (leaders.some((d, k) => d !== cast.leaders[k])) fail('wave: the leaders are not the pool\'s, in level order');
    if (troopers.length % leaders.length !== 0) fail('wave: the troopers do not divide evenly between the leaders');
    const minions = troopers.length / leaders.length;
    if (!(minions >= 5 && minions <= 9)) fail(`wave: ${minions} minions`);
    if (gaps !== 3 * leaders.length + 10 * (leaders.length - 1)) fail(`wave: ${gaps} empty slots`);
    if (troopers.some((d) => d.level > cfg.levels.start) || leaders.some((d) => d.level > cfg.levels.start)) fail('wave: an enemy above the wave level');
    // every entry, in order: minions, three gaps, the leader, ten gaps
    let at = 0;
    for (let k = 0; k < leaders.length; k++) {
      for (let i = 0; i < minions; i++) if (wave.entries[at++].dna === null) fail('wave: a gap where a trooper belongs');
      for (let i = 0; i < 3; i++) if (wave.entries[at++].dna !== null) fail('wave: a trooper where a gap belongs');
      if (wave.entries[at++].dna !== leaders[k]) fail('wave: the leader is out of place');
      if (k < leaders.length - 1) for (let i = 0; i < 10; i++) if (wave.entries[at++].dna !== null) fail('wave: a trooper where a gap belongs');
    }
  }

  // Wave.g: what a spawned enemy gets
  for (let i = 0; i < 500; i++) {
    const s = empty(300 + i);
    const dna = s.registry.get(['enemy_soldier', 'enemy_leader', 'enemy_archer', 'enemy_heavy'][i % 4]);
    const spawner = s.spawn(s.registry.get('portal'), 30, 30);
    const difficulty = pick([0.1, 0.25, 0.5, 1]);
    const want3 = makeRng(900 + i);
    const jx = want3.g(-1, 1);
    const jy = want3.g(-1, 1);
    want3.f(58); // the phase every new entity is given
    want3.f(59); // the age World.a gives
    const health = Math.floor(want3.e(0.9, 1.1) * dna.maxHealth + 0.5);
    s.rng = makeRng(900 + i);
    const fresh = createWave(s, difficulty).spawnAt(dna, spawner, difficulty);
    same('spawn x', fresh.x, spawner.x + jx);
    same('spawn y', fresh.y, spawner.y + jy);
    same('spawn health', fresh.health, health);
    same('spawn stamina', fresh.stamina, dna.maxStamina);
    same('spawn damage scale', fresh.damageScale, 1 / difficulty);
    if (!fresh.waveFlag) fail('spawn: the wave flag is not set');
  }

  // DnaCounter.f: the population cap
  {
    const s = empty(5);
    const ratio = 3;
    const d = dnaOf(s, 'puma', { populationRatio: ratio });
    const cap = Math.trunc(((0.002 * 64 * 64 + 64) / 80) * ratio);
    for (let k = 0; k < cap; k++) {
      if (!s.allowed(d)) fail(`cap: refused number ${k + 1} of ${cap}`);
      s.spawn(d, 0, 0);
    }
    if (s.allowed(d)) fail(`cap: allowed more than ${cap}`);
    if (!s.allowed(dnaOf(s, 'puma', { populationRatio: 0 }))) fail('cap: a ratio of 0 is not unlimited');
  }

  return { done, worst };
}

// ───────────────────────────── 2. paths and walking ─────────────────────────────

function paths() {
  const sim = empty(11);
  const rng = makeRng(12);
  let walks = 0;
  let reached = 0;
  for (let i = 0; i < 600; i++) {
    const mover = sim.spawn(dnaOf(sim, 'enemy_soldier', { mobility: rng.h() ? 0 : GROUP.land }), rng.g(0, 63), rng.g(0, 63));
    const x1 = rng.g(0, 63);
    const y1 = rng.g(0, 63);
    const range = pick(rng, [25, 40, 200]);
    const smart = rng.h();
    const ok = sim.paths.walk(mover, mover.cellX, mover.cellY, x1, y1, range, smart);
    walks++;
    if (ok) reached++;
    const steps = mover.path ? mover.path.steps.slice() : [];
    if (mover.cellX === x1 && mover.cellY === y1) {
      if (ok) fail('walk: a path from a cell to itself');
      continue;
    }
    if (steps.length === 0) continue;
    if (steps[steps.length - 1].x !== mover.cellX || steps[steps.length - 1].y !== mover.cellY) fail('walk: the path does not start at the walker');
    for (let k = 0; k < steps.length; k++) {
      // (the last one is where the walker stands already, whatever is there)
      if (k < steps.length - 1 && !sim.grid.walkable(mover.dna, steps[k].x, steps[k].y)) fail(`walk: step ${k} is on a cell the mover cannot stand on`);
      if (k > 0 && Math.max(Math.abs(steps[k].x - steps[k - 1].x), Math.abs(steps[k].y - steps[k - 1].y)) !== 1) fail('walk: two steps that are not neighbours');
    }
    const end = steps[0];
    if (ok) {
      if (end.x !== x1 || end.y !== y1) {
        if (sim.grid.walkable(mover.dna, x1, y1) || Math.max(Math.abs(end.x - x1), Math.abs(end.y - y1)) !== 1) fail('walk: reached a cell that is neither the goal nor next to it');
      }
    }
    // walking it, frame by frame, against the rule of Path.b worked out here: the count of steps left drops by
    // the frame's distance (carrying the remainder over), and the walker moves that distance toward the step it is on
    const dt = 1 / 60;
    // (a step's `left` is its distance to the next step toward the goal; the start has none)
    const model = steps.map((st, k) => ({ x: st.x, y: st.y, left: k + 1 < steps.length ? Math.hypot(st.x - steps[k + 1].x, st.y - steps[k + 1].y) : 0 }));
    for (let k = 0; k < steps.length; k++) {
      if (Math.abs(steps[k].left - model[k].left) > 1e-12) fail('walk: a step does not carry its distance to the next');
    }
    let px = mover.x;
    let py = mover.y;
    let frames = 0;
    while (mover.hasPath() && frames < 100000) {
      const total = mover.stepDistance() * dt;
      let left = total;
      let cur = model[model.length - 1];
      while (model.length > 0) {
        cur = model[model.length - 1];
        cur.left -= left;
        if (cur.left > 0) break;
        left = -cur.left;
        model.pop();
      }
      const dx = cur.x - px;
      const dy = cur.y - py;
      const length = Math.hypot(dx, dy);
      const ex = length > 1e-4 ? px + (dx / length) * total : px;
      const ey = length > 1e-4 ? py + (dy / length) * total : py;
      mover.walk(dt);
      if (Math.abs(mover.x - ex) > 1e-9 || Math.abs(mover.y - ey) > 1e-9) fail(`walk: a frame ends at ${mover.x}, ${mover.y}; the rule gives ${ex}, ${ey}`);
      px = mover.x;
      py = mover.y;
      frames++;
    }
    if (frames >= 100000) fail('walk: never arrived');
    // the walker stops when the count runs out, which can be a few frame-steps short of the last node
    const last = steps[0];
    const short = Math.hypot(mover.x - last.x, mover.y - last.y);
    if (short > mover.stepDistance() * dt * steps.length * 2 + 1e-9) fail(`walk: ended ${short.toFixed(4)} from the last node, ${steps.length} steps of ${mover.stepDistance() * dt}`);
    sim.remove(mover);
    sim.purge();
  }

  // a blocked goal: the search aims at the walkable neighbour of the goal with the least
  // (distance to the start squared + (step cost x 1000) squared), so a cheap cell beats a nearer dear one
  const s = empty(3);
  s.spawn(s.registry.get('stone_wall'), 20, 20);
  const walker = s.spawn(s.registry.get('enemy_soldier'), 10, 20);
  let wantX = -1;
  let wantY = -1;
  let best = Infinity;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = 20 + dx;
      const ny = 20 + dy;
      if (!s.grid.walkable(walker.dna, nx, ny)) continue;
      const cost = Math.max(s.grid.dnaAt(nx, ny).density * 0.2 + 1, 1) * 1000;
      const score = (10 - nx) ** 2 + (20 - ny) ** 2 + cost * cost;
      if (score < best) {
        best = score;
        wantX = nx;
        wantY = ny;
      }
    }
  }
  const ok = s.paths.walk(walker, 10, 20, 20, 20, 200, true);
  const head = walker.path.steps[0];
  if (!ok || head.x !== wantX || head.y !== wantY) fail(`walk: the path to a wall ends at ${head.x},${head.y} (reached ${ok}), expected ${wantX},${wantY}`);
  // a walker enclosed by walls has no path at all
  for (const [x, y] of [[15, 15], [16, 15], [17, 15], [15, 16], [17, 16], [15, 17], [16, 17], [17, 17]]) s.spawn(s.registry.get('stone_wall'), x, y);
  const boxed = s.spawn(s.registry.get('enemy_soldier'), 16, 16);
  if (s.paths.walk(boxed, 16, 16, 30, 30, 200, true) || (boxed.path?.steps.length ?? 0) !== 0) fail('walk: found a way out of a closed box');
  // the straight-line path
  const flyer = s.spawn(dnaOf(s, 'spectre', { fly: 10 }), 5, 5);
  if (!s.paths.direct(flyer, 5, 5, 40, 30) || flyer.path.steps.length !== 2 || flyer.path.steps[0].x !== 40) fail('direct: not the two-point path');
  if (s.paths.direct(flyer, 5, 5, 64, 30)) fail('direct: accepted a cell outside the map');
  return { walks, reached };
}

function pick(rng, list) {
  return list[rng.int(list.length)];
}

// ───────────────────────────── 3. duels through the tick loop ─────────────────────────────

function run(sim, seconds, each) {
  const dt = 1 / 60;
  for (let f = 0; f < Math.round(seconds * 60); f++) {
    sim.step(dt);
    if (each) each(sim, f);
  }
}

function duels() {
  const out = {};
  // a field cell whose eight neighbours are land too
  const land = (sim) => {
    for (let y = 4; y < sim.size - 4; y++) {
      for (let x = 4; x < sim.size - 12; x++) {
        let ok = sim.terrainAt(x, y).id === 'fields';
        for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 7 && ok; dx++) ok = sim.terrainAt(x + dx, y + dy).surface !== 0 && sim.terrainAt(x + dx, y + dy).density === 0;
        if (ok) return [x, y];
      }
    }
    throw new Error('no field cell on the map');
  };
  const dummyOf = (sim, over) => {
    const d = dnaOf(sim, 'battle_krafteer', { maxHealth: 1e9, maxStamina: 1e9, healHealth: 0, healStamina: 0, modifyBack: false, speed: 0, ...over });
    const e = sim.spawn(d, 0, 0);
    e.hasAI = false;
    return e;
  };

  // a soldier next to a dummy: a hit every `rate` seconds, the first one `rate` seconds after the attack starts
  {
    const sim = empty(21);
    const [x, y] = land(sim);
    const dummy = dummyOf(sim);
    dummy.x = x + 1;
    dummy.y = y;
    const soldier = sim.spawn(sim.registry.get('enemy_soldier'), x, y);
    const hits = [];
    const emit = sim.emit.bind(sim);
    sim.emit = (type, a, b) => {
      if (type === 'hit' && a === dummy.id) hits.push(sim.time);
      emit(type, a, b);
    };
    run(sim, 30);
    if (hits.length < 12) fail(`duel: ${hits.length} hits in 30 s at rate 2`);
    for (let k = 1; k < hits.length; k++) {
      if (Math.abs(hits[k] - hits[k - 1] - 2) > 0.05) fail(`duel: hits ${k - 1} and ${k} are ${(hits[k] - hits[k - 1]).toFixed(3)} s apart, rate is 2`);
    }
    // the timer starts at the record's rate, so the first hit lands as the attack starts
    if (hits[0] > 1.05) fail(`duel: the first hit at ${hits[0]}, expected within the first second`);
    same1('duel damage', 1e9 - dummy.health, hits.length * 2);
    if (soldier.stamina !== soldier.dna.maxStamina) fail('duel: the attacker lost stamina');
    out.melee = hits.length;
  }

  // a tower and a dummy 5.3 tiles away: a shot every `rate` seconds. The original tests the hit on every frame of
  // the flight, so the shot lands once the projectile is inside the target's own action range and on every frame
  // it stays there — here ten frames, 200 damage in all.
  {
    const sim = empty(22);
    const [x, y] = land(sim);
    const dummy = dummyOf(sim, { group: GROUP.ENEMY, dnaId: 9001, actionRange: 1.1 });
    dummy.x = x + 5.3;
    dummy.y = y;
    const tower = sim.spawn(sim.registry.get('arrow_tower'), x, y);
    const shots = [];
    const hits = [];
    const emit = sim.emit.bind(sim);
    sim.emit = (type, a, b) => {
      if (type === 'shoot') shots.push(sim.time);
      if (type === 'hit' && a === dummy.id) hits.push(sim.time);
      emit(type, a, b);
    };
    // the same flight, worked out here: 60 frames a second, speed 10, 5.3 tiles, arrival when the time passes 0.53 s
    const dt = 1 / 60;
    const flight = { elapsed: 0, duration: 5.3 / 10, perShot: 0, firstAt: 0 };
    for (let k = 1; k < 200; k++) {
      flight.elapsed += dt;
      const arrived = flight.elapsed > flight.duration;
      const px = arrived ? 5.3 : (5.3 * flight.elapsed) / flight.duration;
      if (Math.floor(Math.abs(5.3 - px) + 0.5) <= 1.1) {
        if (flight.perShot === 0) flight.firstAt = k * dt;
        flight.perShot++;
      }
      if (arrived) break;
    }
    run(sim, 30);
    if (shots.length < 8) fail(`tower: ${shots.length} shots in 30 s at rate 3`);
    for (let k = 1; k < shots.length; k++) {
      if (Math.abs(shots[k] - shots[k - 1] - 3) > 0.05) fail(`tower: shots ${k - 1} and ${k} are ${(shots[k] - shots[k - 1]).toFixed(3)} s apart, rate is 3`);
    }
    if (hits.length % shots.length !== 0) fail(`tower: ${hits.length} hits from ${shots.length} shots`);
    const perShot = hits.length / shots.length;
    if (Math.abs(perShot - flight.perShot) > 1) fail(`tower: ${perShot} hits per shot, the flight model gives ${flight.perShot}`);
    for (let k = 0; k < shots.length; k++) {
      const first = hits[k * perShot] - shots[k];
      if (Math.abs(first - flight.firstAt) > 0.04) fail(`tower: shot ${k} first hit after ${first.toFixed(3)} s, the flight model gives ${flight.firstAt.toFixed(3)} s`);
    }
    same1('tower damage', 1e9 - dummy.health, hits.length * 20);
    if (sim.entities.some((e) => e.dna.id === 'tower_arrow')) fail('tower: a projectile with cast.c was left in the world');
    out.shots = shots.length;
    out.hitsPerShot = perShot;
  }

  // the battle krafteer answers every hit it takes (modifyBack), four damage at full stamina
  {
    const sim = empty(23);
    const [x, y] = land(sim);
    const krafteer = sim.spawn(dnaOf(sim, 'battle_krafteer', { healHealth: 0, healStamina: 0 }), x + 1, y);
    krafteer.hasAI = false; // only the soldier acts
    const soldier = sim.spawn(sim.registry.get('enemy_soldier'), x, y);
    let hits = 0;
    const emit = sim.emit.bind(sim);
    sim.emit = (type, a, b) => {
      if (type === 'hit' && a === krafteer.id) hits++;
      emit(type, a, b);
    };
    run(sim, 20);
    if (hits < 5) fail(`modifyBack: ${hits} hits in 20 s`);
    same1('modifyBack: the krafteer', 500 - krafteer.health, hits * 2);
    same1('modifyBack: the soldier', soldier.dna.maxHealth - soldier.health, hits * 4);
    out.retaliation = hits;
  }

  // an iceball bursts over the enemies around where it lands, and is used up
  {
    const sim = empty(24);
    const ball = sim.spawn(sim.registry.get('tower_iceball'), 20, 20);
    const near = [sim.spawn(dnaOf(sim, 'enemy_soldier', { maxHealth: 1000, speed: 0 }), 21, 20), sim.spawn(dnaOf(sim, 'enemy_soldier', { maxHealth: 1000, speed: 0 }), 20, 22), sim.spawn(dnaOf(sim, 'enemy_soldier', { maxHealth: 1000, speed: 0 }), 18.5, 19)];
    const far = sim.spawn(dnaOf(sim, 'enemy_soldier', { maxHealth: 1000, speed: 0 }), 24, 20);
    for (const e of [...near, far]) e.hasAI = false;
    const want5 = makeRng(5);
    const hp = near.map((e) => e.health);
    const h = -10 * want5.e(1, 1.05);
    want5.e(1, 1.05);
    want5.e(1, 1.05);
    want5.e(1, 1.05);
    sim.rng = makeRng(5);
    const changed = ball.hit(near[0], ball);
    if (!changed) fail('iceball: no change');
    near.forEach((e, k) => same1('iceball', e.health, hp[k] + h));
    if (far.health !== 1000) fail('iceball: hit an enemy 4 tiles away');
    if (ball.health !== 0) fail('iceball: modifyExplode did not use it up');
    out.burst = near.length;
  }
  return out;
}

function same1(label, got, want, eps = 1e-6) {
  if (!near(got, want, eps)) fail(`${label}: got ${got}, expected ${want}`);
}

// ───────────────────────────── 4. the battle island ─────────────────────────────

function battle(seed, seconds) {
  const sim = createSimulation(sheets, 'battle_island', { seed });
  const dt = 1 / 60;
  const marks = [];
  const spawnTimes = [];
  let blows = 0; // struck by hand
  const emit = sim.emit.bind(sim);
  sim.emit = (type, a, b) => {
    if (type === 'spawn') spawnTimes.push(sim.time);
    // what strikes by hand stands next to what it strikes
    if (type === 'hit') {
      const tool = sim.entity(b);
      const hand = tool?.holder() ?? tool;
      const struck = sim.entity(a);
      const far = hand && struck ? Math.hypot(hand.x - struck.x, hand.y - struck.y) : 0;
      if (hand?.dna.speed > 0 && hand.task?.modifier === tool && !tool.dna.cast && tool.dna.actionRange < 2) {
        blows++;
        const beside = !sim.grid.walkable(hand.dna, struck.cellX, struck.cellY);
        if (far > (beside ? 1.5 : 1.42)) fail(`battle ${seed}: ${hand.dna.id} strikes ${struck.dna.id} from ${far.toFixed(2)} cells away`);
        else if (!beside && far > tool.dna.actionRange + 0.06 && (hand.cellX !== struck.cellX || hand.cellY !== struck.cellY)) fail(`battle ${seed}: ${hand.dna.id} strikes ${struck.dna.id} from ${far.toFixed(2)} cells away`);
      }
    }
    emit(type, a, b);
  };
  const krafteer = sim.entities.find((e) => e.dna.id === 'battle_krafteer');
  const check = () => {
    for (const e of sim.entities) {
      for (const key of ['x', 'y', 'health', 'stamina', 'infection', 'temperature', 'slow', 'damageScale']) {
        if (!Number.isFinite(e[key])) fail(`battle ${seed}: ${e.dna.id} has ${key} = ${e[key]} at ${sim.time.toFixed(2)} s`);
      }
      if (e.x < -1 || e.y < -1 || e.x > sim.size + 1 || e.y > sim.size + 1) fail(`battle ${seed}: ${e.dna.id} left the map at ${e.x}, ${e.y}`);
      // a wave spawn starts at round(rand(0.9, 1.1) x maxHealth), which can be above the record's maximum
      if (e.health < 0 || e.health > e.dna.maxHealth * 1.1 + 1) fail(`battle ${seed}: ${e.dna.id} health ${e.health} of ${e.dna.maxHealth}`);
      if (e.stamina < 0 || e.stamina > e.dna.maxStamina) fail(`battle ${seed}: ${e.dna.id} stamina ${e.stamina} of ${e.dna.maxStamina}`);
      if (e.infection < 0 || e.infection > 100 || e.temperature < -100 || e.temperature > 100) fail(`battle ${seed}: ${e.dna.id} infection ${e.infection}, temperature ${e.temperature}`);
      if (e.slow !== 1 && e.slow !== 0.3) fail(`battle ${seed}: ${e.dna.id} slow factor ${e.slow}`);
      if (e.inContainer && e.node) fail(`battle ${seed}: ${e.dna.id} is in a container and on the grid`);
    }
  };
  for (let f = 0; f < seconds * 60; f++) {
    sim.step(dt);
    if (f % 30 === 0) check();
    if (f % (60 * 30) === 0) marks.push(sim.digest());
  }
  if (blows < 5) fail(`battle ${seed}: only ${blows} blows by hand`);
  return { sim, marks, spawnTimes, krafteer };
}

function battles() {
  const out = [];
  for (const seed of [1, 2, 3]) {
    const a = battle(seed, 120);
    const b = battle(seed, 120);
    if (a.marks.join() !== b.marks.join()) fail(`battle ${seed}: two runs with the same seed differ (${a.marks} / ${b.marks})`);
    const c = battle(seed + 100, 30);
    if (c.marks[0] === a.marks[0]) fail(`battle ${seed}: a different seed gave the same run`);
    const { sim, spawnTimes, krafteer } = a;
    const spawned = spawnTimes.length;
    const spawnedIds = new Set(sim.events.filter((e) => e.type === 'spawn').map((e) => e.a));
    const dead = sim.events.filter((e) => e.type === 'death' && spawnedIds.has(e.a)).length;
    const kills = sim.events.filter((e) => e.type === 'kill' && spawnedIds.has(e.b)).length;
    if (spawned === 0) fail(`battle ${seed}: nothing spawned`);
    for (let k = 1; k < spawnTimes.length; k++) {
      const gap = spawnTimes[k] - spawnTimes[k - 1];
      // one list entry per second; a gap of whole seconds is an empty slot
      if (gap < 0.99 || Math.abs(gap - Math.round(gap)) > 0.03) fail(`battle ${seed}: spawns ${k - 1} and ${k} are ${gap.toFixed(3)} s apart`);
    }
    if (spawnTimes[0] < 0.99 || spawnTimes[0] > 1.05) fail(`battle ${seed}: the first spawn at ${spawnTimes[0]} s`);
    if (dead > spawned) fail(`battle ${seed}: ${dead} deaths of ${spawned} spawned`);
    if (kills > dead) fail(`battle ${seed}: ${kills} kills of ${dead} deaths`);
    if (krafteer.valid()) {
      const bow = sim.itemsOf(krafteer)[0];
      if (!bow || bow.dna.id !== 'npc_bow' || bow.slot !== -4) fail(`battle ${seed}: the krafteer's bow is not in its hand`);
      const enemy = sim.entities.find((e) => shares(e.dna.group, GROUP.ENEMY) && e.valid());
      if (enemy && krafteer.weaponFor(enemy) !== bow) fail(`battle ${seed}: the krafteer does not fight an enemy with its bow`);
      const wall = sim.entities.find((e) => e.dna.id === 'stone_wall');
      if (wall && krafteer.weaponFor(wall) !== bow) fail(`battle ${seed}: the krafteer does not fight a wall with its bow`);
    }
    const portals = sim.entities.filter((e) => e.dna.waveSpawner).length;
    if (portals !== 6) fail(`battle ${seed}: ${portals} portals`);
    const shots = sim.events.filter((e) => e.type === 'shoot').length;
    const hits = sim.events.filter((e) => e.type === 'hit').length;
    if (shots === 0 || hits === 0) fail(`battle ${seed}: ${shots} shots, ${hits} hits`);
    out.push({ seed, spawned, dead, shots, hits, krafteer: krafteer.valid() ? Math.round(krafteer.health) : 'dead', portals, digest: sim.digest() });
  }
  return out;
}

// ───────────────────────────── 5. the data, against what the code assumes ─────────────────────────────

function statics() {
  const sim = empty(1);
  const dnas = [...sim.registry.dnas.values()];
  const casts = dnas.filter((d) => d.cast);
  // The retaliation against a projectile calls a method the original's dex does not define. With the shipped
  // records the branch is never taken: no record that hits back has a modify mask the projectile counts as.
  const shooters = new Set(sim.map.adds.flatMap((add) => [add.dna].flat()).map((id) => sim.registry.get(id)));
  const placed = new Set([...shooters].map((d) => d.id));
  const targets = new Set([...sim.wavePool, ...shooters].map((d) => d.id));
  let reachable = 0;
  let elsewhere = 0;
  for (const shot of casts) {
    for (const dna of shot.cast.dnas) {
      for (const target of dnas) {
        if (!target.modifyBack || !shares(target.modify, dna.group)) continue;
        if (shooters.has(shot) && targets.has(target.id)) reachable++;
        else elsewhere++;
      }
    }
  }
  if (reachable) fail(`data: ${reachable} (projectile, target) pairs of this map's battle would reach the unread retaliation branch`);
  void placed;
  const pool = sim.wavePool.length;
  if (pool !== 11) fail(`data: the wave pool has ${pool} records, expected 11`);
  const towerIds = new Set(sim.map.adds.flatMap((add) => (Array.isArray(add.dna) ? add.dna : [])));
  const towers = dnas.filter((d) => towerIds.has(d.id));
  for (const t of towers) {
    if (t.range !== 10 || !t.cast || !t.cast.c || t.speed !== 0) fail(`data: tower ${t.id} is not a still, casting record with range 10`);
  }
  return { casts: casts.length, pool, towers: towers.length };
}

// ───────────────────────────── 6. the player ─────────────────────────────

function player() {
  const notes = [];
  const make = (seed = 5) => createSimulation(sheets, 'battle_island', { seed, placed: false, groundRegen: false, player: true });
  const run = (sim, seconds) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) sim.step(1 / 60);
  };
  /** Steps until the player's task is over (it walks first). */
  const settle = (sim, seconds = 30) => {
    for (let i = 0; i < seconds * 60 && sim.player.task !== null; i++) sim.step(1 / 60);
    return sim.player.task === null;
  };
  const give = (sim, id, n = 1) => {
    for (let i = 0; i < n; i++) sim.give(sim.player, sim.spawn(sim.registry.get(id), sim.player.x, sim.player.y));
  };
  const held = (sim, id) => sim.itemsOf(sim.player).filter((i) => i.dna.id === id);
  const count = (sim, id) => held(sim, id).length;
  const slotOf = (sim, id) => held(sim, id)[0]?.slot;
  const expect = (what, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) fail(`player: ${what} — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  };
  const ok = (what, result) => {
    if (!result.ok) fail(`player: ${what} was refused (${result.reason})`);
  };
  const refused = (what, result) => {
    if (result.ok) fail(`player: ${what} was not refused`);
  };
  const events = (sim, type) => sim.events.filter((e) => e.type === type);

  // the container's arithmetic, against the bytecode's rules
  {
    const sim = make();
    const plank = sim.registry.get('plank');
    const stick = sim.registry.get('stick');
    const stone = sim.registry.get('stone');
    const stash = sim.spawn(sim.registry.get('stash'), 10, 10);
    const c = new Container(stash);
    stash.container = c;
    expect('an empty slot takes one', c.room(0), 1);
    const planks = Array.from({ length: 12 }, () => sim.spawn(plank, 0, 0));
    for (const p of planks) c.put(p, 0);
    expect('a stack of 12 planks has room for -2', c.room(0), -2);
    expect('a full stack takes no more', [c.full(0), c.fits(0, 1, plank)], [true, false]);
    const sticks = Array.from({ length: 5 }, () => sim.spawn(stick, 0, 0));
    for (const s of sticks) c.put(s, 1);
    expect('five sticks leave room for five', [c.room(1), c.fits(1, 5, stick), c.fits(1, 6, stick)], [5, true, false]);
    expect('a slot holds one record', c.fits(1, 1, stone), false);
    expect('a record goes to its own stack, then to the first empty slot', [c.find(stick), c.find(stone), c.find(plank)], [1, 2, 2]);
    expect('the stack of 12 is one slot', [c.used(), c.hasEmpty()], [2, true]);
    expect('take: the first n of a record, slot by slot', [c.take(plank.dnaId, 3), c.take(stick.dnaId, 9)].map((l) => l.length), [3, 5]);
    expect('take: the first three are the first three put in', c.take(plank.dnaId, 3).every((p, i) => p === planks[i]), true);
    expect('of: the first n of a slot', c.of(0, 2).map((p) => p === planks[0] || p === planks[1]), [true, true]);
    c.remove(planks[0]);
    expect('remove takes one out', [c.count(0), c.of(0, 1)[0] === planks[1]], [11, true]);
    // a container that does not stack: one entity per slot
    const krafteer = sim.spawn(sim.registry.get('battle_krafteer'), 12, 12);
    const k = new Container(krafteer);
    krafteer.container = k;
    k.put(sim.spawn(stick, 0, 0), 0);
    expect('a plain container holds one per slot', [k.room(0), k.find(stick), k.find(stone)], [0, -128, -128]);
    // the hand of a stash container: one item whose record stacks to 1
    const p = sim.player;
    const bow = held(sim, 'bow')[0];
    expect('the hand takes one', [p.container.room(-4), p.container.first(-4) === held(sim, 'machete')[0]], [0, true]);
    void bow;
    notes.push('container arithmetic');
  }

  // the player on the real map
  {
    const sim = createSimulation(sheets, 'battle_island', { seed: 3, player: true });
    const p = sim.player;
    const shelter = sim.entities.find((e) => e.dna.id === 'leaf_shelter');
    const d = Math.max(Math.abs(p.cellX - shelter.cellX), Math.abs(p.cellY - shelter.cellY));
    if (d > 3) fail(`player: starts ${d} cells from the shelter`);
    expect('starts with what the map says', [count(sim, 'bow'), count(sim, 'arrow'), count(sim, 'machete'), count(sim, 'med_kit')], [1, 10, 1, 1]);
    expect('ten arrows in one slot', new Set(held(sim, 'arrow').map((a) => a.slot)).size, 1);
    expect('the machete is in the hand', slotOf(sim, 'machete'), -4);
    const x = p.x;
    const y = p.y;
    run(sim, 0.1);
    expect('the player counts for winning', sim.state.gameState & 1, 1);
    run(sim, 20);
    if (Math.hypot(p.x - x, p.y - y) > 1e-9) fail('player: wandered without a command');
    if (!p.valid()) fail('player: died within 20 s of standing still');
    notes.push('the player starts beside the shelter with the map\'s items');
  }

  // Entity.t: what a recipe needs
  {
    const sim = make();
    const p = sim.player;
    const table = sim.spawn(sim.registry.get('wood_table'), p.x + 1, p.y);
    const plank = sim.registry.get('plank');
    const cb = { instant: false, morph: false, consumed: [], tool: null };
    give(sim, 'stick', 3);
    expect('three sticks make no plank', p.recipeCheck(table, plank, 0, cb), false);
    give(sim, 'stick', 1);
    expect('four sticks make a plank', p.recipeCheck(table, plank, 0, cb), true);
    expect('…out of the four sticks', cb.consumed.length, 4);
    // a stone axe by hand: the recipe names the crafter, who is skipped
    give(sim, 'flint', 1);
    give(sim, 'vine', 1);
    const axe = sim.registry.get('stone_axe');
    expect('the hand recipe of the axe', [p.recipeCheck(p, axe, 0, cb), p.recipeCheck(p, axe, 1, cb), p.recipeCheck(p, axe, 2, cb)], [true, true, true]);
    expect('…without using itself', cb.consumed.map((i) => i.dna.id).sort(), ['flint', 'stick', 'vine']);
    // a wall out of a wall: the station is turned into the product
    const wall = sim.spawn(sim.registry.get('wood_wall'), p.x + 1, p.y + 1);
    give(sim, 'stone', 1);
    expect('a wood wall and a stone make a stone wall', p.recipeCheck(wall, sim.registry.get('stone_wall'), 0, cb), true);
    expect('…by turning the wall', [cb.morph, cb.consumed.map((i) => i.dna.id)], [true, ['stone']]);
    // a tool wears: the campfire's flint
    give(sim, 'straw', 1);
    give(sim, 'wood_log', 1);
    const flint = held(sim, 'flint')[0];
    expect('a campfire from flint, straw and a log', p.recipeCheck(p, sim.registry.get('campfire'), 0, cb), true);
    expect('…with the flint as the tool', [cb.tool === flint, cb.consumed.map((i) => i.dna.id).sort()], [true, ['straw', 'wood_log']]);
    // instant: nothing is needed
    cb.instant = true;
    expect('an instant craft needs nothing', p.recipeCheck(table, sim.registry.get('bow'), 0, cb), true);
    notes.push('recipe checks');
  }

  // the recipe lists
  {
    const sim = make();
    const p = sim.player;
    const ids = (e) => recipesFor(p, e).map((r) => r.product.id);
    const hand = ids(p);
    for (const id of ['wood_fence', 'wood_table', 'campfire', 'closed_door', 'med_kit', 'stone_axe', 'anvil', 'furnace']) if (!hand.includes(id)) fail(`player: the hand recipes lack ${id}`);
    for (const id of ['plank', 'bow', 'wood_wall', 'arrow']) if (hand.includes(id)) fail(`player: the hand recipes list ${id}, which needs a station`);
    const axe = recipesFor(p, p).filter((r) => r.product.id === 'stone_axe');
    expect('one entry per product', axe.length, 1);
    expect('…not craftable without flint, stick and vine', axe[0].craftable, 0);
    const table = sim.spawn(sim.registry.get('wood_table'), p.x + 1, p.y);
    const atTable = ids(table);
    for (const id of ['plank', 'bow', 'arrow', 'stone_axe', 'stone_pick', 'hammer', 'club']) if (!atTable.includes(id)) fail(`player: the table's recipes lack ${id}`);
    if (atTable.includes('wood_table')) fail('player: the table lists itself');
    const fence = sim.spawn(sim.registry.get('wood_fence'), p.x + 1, p.y + 1);
    give(sim, 'plank', 3);
    const wall = recipesFor(p, fence).find((r) => r.product.id === 'wood_wall');
    expect('a fence lists the wall it can become', [wall?.morph, wall?.craftable], [true, 1]);
    give(sim, 'stick', 9);
    expect('nine sticks make two planks', recipesFor(p, table).find((r) => r.product.id === 'plank').craftable, 2);
    expect('a crate lists nothing', recipesFor(p, sim.spawn(sim.registry.get('crate'), p.x - 1, p.y)), []);
    notes.push('recipe lists');
  }

  // crafting
  {
    const sim = make();
    const p = sim.player;
    const table = sim.spawn(sim.registry.get('wood_table'), p.x + 1, p.y);
    give(sim, 'stick', 8);
    ok('crafting two planks', command(p, { type: 'craft', stationId: table.id, productId: sim.registry.get('plank').dnaId, recipeIndex: 0, count: 2, pick: true, x: table.x, y: table.y }));
    settle(sim);
    expect('two planks out of eight sticks', [count(sim, 'plank'), count(sim, 'stick')], [2, 0]);
    expect('the table is told, and each plank', [events(sim, 'crafted').length, events(sim, 'crafted')[0]?.a === table.id, events(sim, 'craft').length], [2, true, 2]);
    // a bow: made at the table, picked up, and put straight into the hand
    give(sim, 'stick', 1);
    give(sim, 'vine', 1);
    ok('crafting a bow', command(p, { type: 'craft', stationId: table.id, productId: sim.registry.get('bow').dnaId, recipeIndex: 0, count: 1, pick: true, x: table.x, y: table.y }));
    settle(sim);
    const bows = held(sim, 'bow');
    expect('the new bow is in the hand, the old one in the backpack, the machete in a slot', [bows.length, bows.filter((b) => b.slot === -4).length, slotOf(sim, 'bow'), slotOf(sim, 'machete') >= 0], [2, 1, 1, true]);
    const mixed = sim.entities.filter((e) => e.container).flatMap((e) => [...e.container.slots].filter(([, l]) => new Set(l.map((x) => x.dna)).size > 1).map(([slot]) => `${e.dna.id}#${slot}`));
    expect('no slot holds two records', mixed, []);
    // by hand, placed on a cell: a fence out of a stick
    give(sim, 'stick', 1);
    const cx = p.cellX + 1;
    const cy = p.cellY + 1;
    ok('placing a fence', command(p, { type: 'craft', stationId: p.id, productId: sim.registry.get('wood_fence').dnaId, recipeIndex: 0, count: 1, pick: false, x: cx, y: cy }));
    settle(sim);
    const fence = sim.entities.find((e) => e.dna.id === 'wood_fence');
    expect('the fence stands on the cell', [fence?.cellX, fence?.cellY, fence?.parent, count(sim, 'stick')], [cx, cy, -1, 0]);
    // a wall out of the fence: the fence becomes the wall
    give(sim, 'plank', 1);
    ok('upgrading the fence', command(p, { type: 'craft', stationId: fence.id, productId: sim.registry.get('wood_wall').dnaId, recipeIndex: 0, count: 1, pick: false, x: cx, y: cy }));
    settle(sim);
    expect('the fence is now a wall', [fence.dna.id, fence.cellX, fence.cellY, count(sim, 'plank')], ['wood_wall', cx, cy, 2]);
    // refused without the materials
    refused('a plank without sticks', command(p, { type: 'craft', stationId: table.id, productId: sim.registry.get('plank').dnaId, recipeIndex: 0, count: 1, pick: true, x: table.x, y: table.y }));
    // a full backpack: the product is put down where it was made
    // A full backpack, and materials that stay in their slot: the product cannot be stowed and is put down where
    // it was made. (Materials that leave the backpack free their slots first, so a craft like that still fits.)
    const sim4 = make();
    const u = sim4.player;
    const bench = sim4.spawn(sim4.registry.get('wood_table'), u.x + 1, u.y);
    give(sim4, 'stick', 10);
    while (u.container.hasEmpty()) sim4.give(u, sim4.spawn(sim4.registry.get('medicine'), u.x, u.y));
    expect('the backpack is full', [u.container.hasEmpty(), count(sim4, 'medicine') > 20], [false, true]);
    ok('a plank with a full backpack', command(u, { type: 'craft', stationId: bench.id, productId: sim4.registry.get('plank').dnaId, recipeIndex: 0, count: 1, pick: true, x: bench.x, y: bench.y }));
    settle(sim4);
    const loose = sim4.entities.filter((e) => e.dna.id === 'plank' && e.parent < 0);
    expect('…lies at the table; four sticks were used', [loose.length, loose[0]?.cellX, loose[0]?.cellY, count(sim4, 'stick'), count(sim4, 'plank')], [1, bench.cellX, bench.cellY, 6, 0]);
    // a tool wears by its health
    const sim2 = make();
    const q = sim2.player;
    give(sim2, 'flint', 1);
    give(sim2, 'straw', 1);
    give(sim2, 'wood_log', 1);
    const flint = held(sim2, 'flint')[0];
    ok('lighting a campfire', command(q, { type: 'craft', stationId: q.id, productId: sim2.registry.get('campfire').dnaId, recipeIndex: 0, count: 1, pick: false, x: q.cellX, y: q.cellY }));
    settle(sim2);
    expect('the flint wears by one', [flint.health, count(sim2, 'flint'), sim2.entities.filter((e) => e.dna.id === 'campfire').length], [flint.dna.maxHealth - 1, 1, 1]);
    notes.push('crafting');
  }

  // picking up, equipping, eating, using, dropping
  {
    const sim = make();
    const p = sim.player;
    const stick = sim.spawn(sim.registry.get('stick'), p.x + 2, p.y);
    const far = sim.spawn(sim.registry.get('stone'), p.x, p.y);
    void far;
    ok('picking up a stick', command(p, { type: 'pick', entityId: stick.id }));
    settle(sim);
    expect('the stick is in the backpack', [count(sim, 'stick'), stick.parent === p.id, events(sim, 'pick').length], [1, true, 1]);
    const bow = held(sim, 'bow')[0];
    const machete = held(sim, 'machete')[0];
    ok('taking the bow', command(p, { type: 'equip', itemId: bow.id }));
    settle(sim);
    expect('the bow is in the hand, the machete where the bow was', [bow.slot, machete.slot, events(sim, 'equip').length], [-4, 1, 1]);
    ok('putting the bow away', command(p, { type: 'unequip', itemId: bow.id }));
    settle(sim);
    expect('the bow is back in the backpack', bow.slot >= 0, true);
    // a full backpack refuses a pickup and says so
    for (let i = 0; i < 20; i++) sim.give(p, sim.spawn(sim.registry.get('club'), p.x, p.y));
    const before = events(sim, 'inventoryFull').length;
    refused('a pickup into a full backpack', command(p, { type: 'pick', entityId: far.id }));
    expect('…and the player is told', events(sim, 'inventoryFull').length, before + 1);
    // eat: cooked meat gives 50 stamina, scaled by how fed the eater is
    const sim2 = make();
    const q = sim2.player;
    give(sim2, 'cooked_meat', 1);
    q.stamina = 50;
    ok('eating cooked meat', command(q, { type: 'consume', itemId: held(sim2, 'cooked_meat')[0].id }));
    settle(sim2);
    expect('stamina +50 x (50/200 x 2)', [q.stamina.toFixed(3), count(sim2, 'cooked_meat'), events(sim2, 'heal').length], ['75.000', 0, 1]);
    // use: a med kit heals 250
    q.health = 100;
    ok('using a med kit', command(q, { type: 'apply', itemId: held(sim2, 'med_kit')[0].id, entityId: q.id }));
    settle(sim2);
    expect('health back to full', [Math.round(q.health), count(sim2, 'med_kit')], [250, 0]);
    expect('using a med kit on oneself is nobody\'s kill', q.lastAttacker === null, true);
    // drop three arrows and a water
    const arrows = held(sim2, 'arrow')[0].slot;
    ok('dropping three arrows', command(q, { type: 'drop', slot: arrows, count: 3, x: q.cellX + 1, y: q.cellY }));
    settle(sim2);
    const onGround = sim2.entities.filter((e) => e.dna.id === 'arrow' && e.parent < 0);
    expect('seven left, three on the ground', [count(sim2, 'arrow'), onGround.length, onGround.every((a) => Math.abs(a.x - (q.cellX + 1)) <= 1 && Math.abs(a.y - q.cellY) <= 1)], [7, 3, true]);
    give(sim2, 'water', 1);
    ok('pouring water out', command(q, { type: 'drop', slot: slotOf(sim2, 'water'), count: 1, x: q.cellX + 1, y: q.cellY }));
    settle(sim2);
    // Entity.J0: the water turns while it is still held, and a splash cannot be held (I0 0x000d): both are gone
    expect('water that is poured out is gone', [count(sim2, 'water'), sim2.entities.filter((e) => !e.removed && e.dna.id.startsWith('water')).length], [0, 0]);
    notes.push('pick up, equip, eat, use, drop');
  }

  // drag, switch, rotate, view, transfer
  {
    const sim = make();
    const p = sim.player;
    const table = sim.spawn(sim.registry.get('wood_table'), p.x + 1, p.y);
    const toX = p.cellX + 2;
    const toY = p.cellY + 1;
    ok('dragging the table', command(p, { type: 'drag', entityId: table.id, x: toX, y: toY }));
    settle(sim);
    expect('the table is on its new cell', [table.cellX, table.cellY, events(sim, 'drag').length], [toX, toY, 1]);
    const door = sim.spawn(sim.registry.get('closed_door'), p.x + 1, p.y + 1);
    ok('opening the door', command(p, { type: 'switch', entityId: door.id }));
    settle(sim);
    expect('the door is open', [door.dna.id, events(sim, 'switch').length], ['open_door', 1]);
    const fence = sim.spawn(sim.registry.get('wood_fence'), p.x - 1, p.y);
    ok('turning a fence', command(p, { type: 'rotate', entityId: fence.id }));
    settle(sim);
    expect('a quarter turn', [fence.rotation.toFixed(4), events(sim, 'rotate').length], [(Math.PI / 2).toFixed(4), 1]);
    const stash = sim.spawn(sim.registry.get('stash'), p.x + 1, p.y - 1);
    for (let i = 0; i < 5; i++) sim.give(stash, sim.spawn(sim.registry.get('stick'), stash.x, stash.y));
    ok('looking into the stash', command(p, { type: 'view', containerId: stash.id }));
    settle(sim);
    expect('the stash is open', [p.viewing, events(sim, 'view').length], [stash.id, 1]);
    // EntityContainer.c: an empty slot takes any number at the start; TransferTask.b then moves them one by one
    ok('three sticks at once into an empty slot', command(p, { type: 'transfer', sourceId: stash.id, slot: 0, count: 3, targetId: p.id }));
    settle(sim);
    expect('three came', [count(sim, 'stick'), sim.itemsOf(stash).length], [3, 2]);
    refused('onto a slot that holds something else', command(p, { type: 'transfer', sourceId: stash.id, slot: 0, count: 2, targetId: p.id, targetSlot: slotOf(sim, 'bow') }));
    ok('the other two', command(p, { type: 'transfer', sourceId: stash.id, slot: 0, count: 2, targetId: p.id }));
    settle(sim);
    expect('five sticks in the backpack, none in the stash', [count(sim, 'stick'), sim.itemsOf(stash).length, p.viewing], [5, 0, stash.id]);
    command(p, { type: 'view', containerId: -1 });
    expect('closing it', p.viewing, -1);
    // the actions a record offers
    // PlayerAction.x and PlayerAction.e: the order of the actions, and what of the backpack is offered
    const ids = (e) => actionsFor(p, e).map((a) => a.id + (a.itemId === undefined ? '' : `:${sim.entity(a.itemId).dna.id}`));
    expect('a table offers its craft window, a drag, and the bare hands (which act on wood)', ids(table), ['craft', 'drag', 'modify:player_male']);
    expect('a door offers switch, rotate, drag, the bare hands', ids(door), ['switch', 'rotate', 'drag', 'modify:player_male']);
    expect('a stick on the ground offers pick', ids(sim.spawn(sim.registry.get('stick'), p.x + 3, p.y)), ['pick']);
    expect('the player offers craft, and nothing after it', ids(p), ['craft']);
    expect('with its craft window open, a table offers nothing after craft', actionsFor(p, table, { crafting: table.id }).map((a) => a.id), ['craft']);
    {
      const s2 = make();
      const q = s2.player;
      const of = (e) => actionsFor(q, e).map((a) => a.id + (a.itemId === undefined ? '' : `:${s2.entity(a.itemId).dna.id}`));
      const hero = s2.spawn(s2.registry.get('battle_krafteer'), q.x - 2, q.y);
      hero.hasAI = false;
      expect('the krafteer is offered the med kit of the backpack (an Apply)', of(hero), ['apply:med_kit']);
      const foe = s2.spawn(s2.wavePool[0], q.x + 2, q.y);
      foe.hasAI = false;
      expect('an enemy: the machete in the hand, the bow of the backpack, the bare hands', of(foe), ['modify:machete', 'modify:bow', 'modify:player_male']);
      // ModifyTask.e 0x0103: a modifier of the backpack goes into the hand when the task starts
      const bow = s2.itemsOf(q).find((i) => i.dna.id === 'bow');
      const machete = s2.itemsOf(q).find((i) => i.dna.id === 'machete');
      const r = command(q, { type: 'modify', itemId: bow.id, entityId: foe.id });
      expect('a Modify with the bow of the backpack starts, the bow in the hand and the machete put away', [r.ok, bow.slot, machete.slot >= 0], [true, -4, true]);
      expect('what is being attacked offers Cancel and nothing else (CharState.q)', of(foe), ['cancel']);
      command(q, { type: 'cancel' });
      expect('Cancel ends the task', [q.task, of(foe)[0]], [null, 'modify:bow']);
      // EquipTask and ConsumeTask take what lies on the ground
      const axe = s2.spawn(s2.registry.get('machete'), q.x + 1, q.y);
      expect('a machete on the ground offers pick and equip', of(axe).slice(0, 2), ['pick', 'equip']);
      ok('equipping from the ground', command(q, { type: 'equip', itemId: axe.id }));
      for (let i = 0; i < 240 && q.task !== null; i++) s2.step(1 / 60);
      expect('…and it is in the hand', [axe.parent, axe.slot], [q.id, -4]);
      const kit = s2.spawn(s2.registry.get('med_kit'), q.x + 1, q.y);
      expect('a med kit on the ground offers pick and consume, no modifiers', of(kit), ['pick', 'consume']);
      // no record of the table can be both eaten and struck, so the rule is asked of a med kit made of wood
      const wooden = { id: kit.id, health: kit.health, dna: { ...kit.dna, group: kit.dna.group | s2.registry.get('wood_table').group } };
      expect('what can be eaten offers Consume and no modifiers, though the hands act on it (0x0137)', [(q.dna.modify & wooden.dna.group) !== 0, actionsFor(q, wooden).map((a) => a.id)], [true, ['pick', 'consume']]);
      q.health = 100;
      ok('eating from the ground', command(q, { type: 'consume', itemId: kit.id }));
      for (let i = 0; i < 240 && q.task !== null; i++) s2.step(1 / 60);
      expect('…and it is gone, the player better', [kit.removed, q.health > 100], [true, true]);
    }
    notes.push('drag, switch, rotate, view, transfer');
  }

  // the slots of the backpack: InventoryButton (Ly6/s;), Hud$e.a / $f.a / $c.l, EquippedItemButton, DropPanel (src/slots.js)
  {
    const sim = make();
    const p = sim.player;
    const send = (what, message) => {
      ok(what, command(p, message));
      settle(sim);
    };
    const bow = held(sim, 'bow')[0];
    const machete = held(sim, 'machete')[0];
    const kit = held(sim, 'med_kit')[0];
    const bowSlot = bow.slot;
    // Hud$e.a with no window open: what equips goes to the hand, what can be eaten is eaten, the rest is dropped — all of it
    expect('a tap on the bow: Equip to the hand', bagTap(p, bow.slot, 1), { type: 'equip', itemId: bow.id, slot: -4 });
    expect('…whatever the taps were', bagTap(p, bow.slot, 3), { type: 'equip', itemId: bow.id, slot: -4 });
    expect('a tap on the med kit: Consume', bagTap(p, kit.slot, 1), { type: 'consume', itemId: kit.id });
    expect('a tap on an empty slot: nothing', bagTap(p, 19, 1), null);
    send('the tap on the bow', bagTap(p, bow.slot, 1));
    expect('the bow is in the hand, the machete in its slot', [bow.slot, machete.slot], [-4, bowSlot]);
    give(sim, 'stone', 3);
    const stones = slotOf(sim, 'stone');
    expect('a tap on three stones: the whole slot dropped where the player stands', bagTap(p, stones, 1), { type: 'drop', slot: stones, count: 3, x: p.x, y: p.y });
    send('the tap on the stones', bagTap(p, stones, 1));
    const lying = sim.entities.filter((e) => e.dna.id === 'stone' && e.valid() && e.parent < 0);
    expect('three stones lie within half a cell of the player', [count(sim, 'stone'), lying.length, lying.every((e) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 0.5 + 1e-9)], [0, 3, true]);
    // a shirt equips, but not to the hand: the original sends Equip(item, −4) all the same, and the task refuses it
    const shirt = sim.spawn(sim.registry.get('t_shirt'), p.x, p.y);
    p.putItem(shirt, 18);
    expect('a tap on a shirt: Equip to the hand', [shirt.dna.equip, bagTap(p, 18, 1)], [-2, { type: 'equip', itemId: shirt.id, slot: -4 }]);
    refused('a shirt for the hand', command(p, bagTap(p, 18, 1)));
    sim.remove(shirt);
    // Hud$e.a with a stash open: the taps are how many go into it; Hud$f.a: how many come out
    const stash = sim.spawn(sim.registry.get('stash'), p.x + 1, p.y);
    for (let i = 0; i < 3; i++) sim.give(stash, sim.spawn(sim.registry.get('plank'), stash.x, stash.y));
    send('looking into the stash', { type: 'view', containerId: stash.id });
    const arrows = slotOf(sim, 'arrow');
    expect('four taps on the arrows with the stash open: Transfer 4 into it', bagTap(p, arrows, 4, stash), { type: 'transfer', sourceId: p.id, slot: arrows, count: 4, targetId: stash.id, targetSlot: -1 });
    expect('…and the bow is not equipped while a stash is open', bagTap(p, machete.slot, 1, stash).type, 'transfer');
    send('the four taps', bagTap(p, arrows, 4, stash));
    expect('six arrows stay, four are in the stash', [count(sim, 'arrow'), sim.itemsOf(stash).filter((i) => i.dna.id === 'arrow').length], [6, 4]);
    expect('two taps on the stash\'s planks: Transfer 2 to the player', viewTap(p, stash, 0, 2), { type: 'transfer', sourceId: stash.id, slot: 0, count: 2, targetId: p.id, targetSlot: -1 });
    expect('no taps: nothing', viewTap(p, stash, 0, 0), null);
    send('the two taps', viewTap(p, stash, 0, 2));
    expect('two planks came, one stayed', [count(sim, 'plank'), stash.container.count(0)], [2, 1]);
    // what is not a stash is no window to put things into (Hud$e.b)
    expect('a crate that is looked at is not a stash: the tap acts as with no window', bagTap(p, arrows, 1, { dna: { container: { stash: false } } }).type, 'drop');
    send('closing', { type: 'view', containerId: -1 });
    // drags. InventoryButton.n / .h: onto a slot; EquippedItemButton: onto the hand; DropPanel: into the world
    const P = (slot, n = 1) => ({ holder: p, slot, count: n });
    const free = 15;
    expect('the hand\'s item onto an empty slot: Equip(item, that slot) — it comes off into it', dragTo(p, P(-4), { kind: 'slot', holder: p, slot: free }), { type: 'equip', itemId: bow.id, slot: free });
    expect('…not onto a slot that holds something else', dragTo(p, P(-4), { kind: 'slot', holder: p, slot: machete.slot }), null);
    send('the bow off', dragTo(p, P(-4), { kind: 'slot', holder: p, slot: free }));
    expect('the bow is in that slot, the hand empty', [bow.slot, p.container.first(-4) === null], [free, true]);
    expect('the bow dragged onto the hand: Equip to the hand', dragTo(p, P(free), { kind: 'hand' }), { type: 'equip', itemId: bow.id, slot: -4 });
    expect('arrows dragged onto the hand: nothing', dragTo(p, P(arrows), { kind: 'hand' }), null);
    expect('one arrow onto an empty slot: Transfer 1 into that slot', dragTo(p, P(arrows), { kind: 'slot', holder: p, slot: 16 }), { type: 'transfer', sourceId: p.id, slot: arrows, count: 1, targetId: p.id, targetSlot: 16 });
    expect('a slot onto itself: nothing', dragTo(p, P(arrows), { kind: 'slot', holder: p, slot: arrows }), null);
    send('one arrow apart', dragTo(p, P(arrows), { kind: 'slot', holder: p, slot: 16 }));
    expect('five and one', [p.container.count(arrows), p.container.count(16)], [5, 1]);
    expect('the five onto the one: the same record, with room', dragTo(p, P(arrows, 5), { kind: 'slot', holder: p, slot: 16 })?.count, 5);
    const full = sim.registry.get('arrow').stack - 1;
    expect('…but not more than the slot has room for (EntityContainer.c)', [dragTo(p, P(arrows, 5), { kind: 'slot', holder: { ...p, container: { first: () => p.container.first(16), room: () => 4 }, dna: p.dna }, slot: 16 }), full > 0], [null, true]);
    expect('an arrow onto the planks, which have room: nothing — the slot holds something else', [p.container.room(slotOf(sim, 'plank')) > 0, dragTo(p, P(arrows), { kind: 'slot', holder: p, slot: slotOf(sim, 'plank') })], [true, null]);
    expect('a slot of the stash dragged out: dropped from the stash', dragTo(p, { holder: stash, slot: 0, count: 1 }, { kind: 'world', x: 3, y: 4 }), { type: 'drop', holderId: stash.id, slot: 0, count: 1, x: 3, y: 4 });
    expect('a slot of the stash onto a slot of the backpack: Transfer', dragTo(p, { holder: stash, slot: 0, count: 1 }, { kind: 'slot', holder: p, slot: 17 }), { type: 'transfer', sourceId: stash.id, slot: 0, count: 1, targetId: p.id, targetSlot: 17 });
    expect('onto a slot of what is not a stash: nothing', dragTo(p, P(arrows), { kind: 'slot', holder: { container: p.container, dna: { container: { stash: false } } }, slot: 17 }), null);
    const out = { x: p.x + 2.25, y: p.y + 0.5 };
    expect('five arrows dragged out: dropped at that point', dragTo(p, P(arrows, 5), { kind: 'world', ...out }), { type: 'drop', holderId: p.id, slot: arrows, count: 5, ...out });
    send('the arrows out', dragTo(p, P(arrows, 5), { kind: 'world', ...out }));
    const shafts = sim.entities.filter((e) => e.dna.id === 'arrow' && e.valid() && e.parent < 0);
    expect('five arrows lie within half a cell of the point, one is kept', [shafts.length, shafts.every((e) => Math.max(Math.abs(e.x - out.x), Math.abs(e.y - out.y)) <= 0.5 + 1e-9), count(sim, 'arrow')], [5, true, 1]);
    // Hud$c.l: a tap on the hand looks into what is held — a cup, not a machete; and its water comes out by a tap
    expect('a tap on an empty hand, or on a bow in it: nothing', [handTap(p), (command(p, dragTo(p, P(free), { kind: 'hand' })), settle(sim), bow.slot), handTap(p)], [null, -4, null]);
    send('the bow off again', dragTo(p, P(-4), { kind: 'slot', holder: p, slot: free }));
    give(sim, 'bamboo_cup');
    const cup = held(sim, 'bamboo_cup')[0];
    sim.give(cup, sim.spawn(sim.registry.get('water'), p.x, p.y));
    expect('the cup is in the hand, with water', [cup.slot, cup.container.count(0)], [-4, 1]);
    expect('a tap on the hand: View the cup', handTap(p), { type: 'view', containerId: cup.id });
    send('looking into the cup', handTap(p));
    expect('the cup is open', p.viewing, cup.id);
    send('a tap on its water', viewTap(p, cup, 0, 1));
    expect('the water is in the backpack', [count(sim, 'water'), cup.container.count(0)], [1, 0]);
    const water = slotOf(sim, 'water');
    send('a tap on the water with the cup open puts it back', bagTap(p, water, 1, cup));
    expect('…into the cup', [count(sim, 'water'), cup.container.count(0)], [0, 1]);
    send('out again', viewTap(p, cup, 0, 1));
    send('closing the cup', { type: 'view', containerId: -1 });
    p.stamina = 50;
    expect('with no window a tap on the water drinks it', bagTap(p, slotOf(sim, 'water'), 1)?.type, 'consume');
    send('drinking', bagTap(p, slotOf(sim, 'water'), 1));
    expect('the water is gone, the player less thirsty', [count(sim, 'water'), p.stamina > 50], [0, true]);

    // InventoryButton: taps add up, and act when none has come for 0.5 s — 0.01 s when nothing is left to ask for
    let now = 0;
    let n = 3;
    const fired = [];
    const slots = new Slots({ now: () => now, count: () => n, fire: (where, slot, taps) => fired.push([where, slot, taps, now]) });
    const pass = (dt) => {
      now = Math.round((now + dt) * 1000) / 1000;
      slots.tick();
    };
    slots.tap('bag', 2);
    expect('after one tap the slot shows its count, and cannot be dragged', [slots.shown('bag', 2, 3), slots.canDrag('bag', 2)], [3, false]);
    pass(TAP_WAIT - 0.01);
    expect('nothing before half a second', fired.length, 0);
    pass(0.01);
    expect('one tap acts after half a second, with 1', fired, [['bag', 2, 1, 0.5]]);
    expect('…and the slot can be dragged again, one item of it', [slots.canDrag('bag', 2), slots.dragCount('bag', 2)], [true, 1]);
    fired.length = 0;
    slots.tap('view', 0);
    pass(0.3);
    slots.tap('view', 0);
    expect('after two taps the slot shows one less', slots.shown('view', 0, 3), 2);
    pass(0.49);
    expect('the wait starts again with every tap', fired.length, 0);
    pass(0.01);
    expect('two taps act with 2', fired, [['view', 0, 2, 1.3]]);
    fired.length = 0;
    for (let i = 0; i < 5; i++) slots.tap('bag', 2);
    pass(TAP_LAST);
    expect('no more taps than the slot holds; the tap for the last item acts at once', fired, [['bag', 2, 3, 1.31]]);
    fired.length = 0;
    n = 1;
    slots.tap('bag', 7);
    pass(TAP_LAST);
    expect('a slot of one acts at once', fired.map((f) => f[2]), [1]);
    // a long press: the drag carries the whole slot; a slot whose content changed starts again
    n = 6;
    slots.reset();
    slots.hold('bag', 4);
    expect('after a long press a drag carries all six', slots.dragCount('bag', 4), 6);
    n = 5;
    slots.tick();
    expect('…until the slot changes', slots.dragCount('bag', 4), 1);
    fired.length = 0;
    slots.tap('bag', 4);
    n = 4;
    pass(1);
    expect('taps on a slot that changed meanwhile are forgotten', fired.length, 0);
    n = 0;
    expect('an empty slot is not dragged', slots.canDrag('bag', 9), false);
    notes.push('the slots of the backpack: taps, drags, the hand');
  }

  // fighting: the bow shoots arrows out of the backpack, the machete strikes
  {
    const sim = make();
    const p = sim.player;
    const enemyDna = sim.wavePool[0];
    const enemy = sim.spawn(enemyDna, p.x + 4, p.y);
    enemy.hasAI = false;
    enemy.health = enemyDna.maxHealth;
    const bow = held(sim, 'bow')[0];
    ok('taking the bow', command(p, { type: 'equip', itemId: bow.id }));
    settle(sim);
    ok('shooting', command(p, { type: 'attack', entityId: enemy.id }));
    run(sim, 3.5);
    expect('two arrows left the backpack and flew (the first at once, then every 2 s)', [count(sim, 'arrow'), events(sim, 'shoot').length, events(sim, 'shoot')[0]?.a === bow.id], [8, 2, true]);
    expect('…and hit', [events(sim, 'attack').some((e) => e.a !== bow.id && e.a !== p.id), events(sim, 'hit').some((e) => e.a === enemy.id)], [true, true]);
    if (!(enemy.health < enemyDna.maxHealth)) fail('player: the enemy was not hurt');
    // no arrows: the shot is refused and the player is told
    for (const a of held(sim, 'arrow')) sim.remove(a);
    const sim2 = make();
    const q = sim2.player;
    const target = sim2.spawn(enemyDna, q.x + 4, q.y);
    target.hasAI = false;
    const bow2 = held(sim2, 'bow')[0];
    command(q, { type: 'equip', itemId: bow2.id });
    settle(sim2);
    for (const a of held(sim2, 'arrow')) sim2.remove(a);
    ok('shooting without arrows', command(q, { type: 'attack', entityId: target.id }));
    run(sim2, 4);
    expect('…is denied and ends', [events(sim2, 'noAmmo').length, events(sim2, 'denied').length, q.task === null, events(sim2, 'shoot').length], [1, 1, true, 0]);
    // the machete: one blow a second, 40 damage each at full stamina
    const sim3 = make();
    const r = sim3.player;
    const dummy = sim3.spawn(enemyDna, r.x + 1, r.y);
    dummy.hasAI = false;
    dummy.health = 1000;
    dummy.dna = { ...dummy.dna, modifyBack: false };
    const machete = held(sim3, 'machete')[0];
    ok('striking', command(r, { type: 'attack', entityId: dummy.id }));
    run(sim3, 5.5);
    const blows = events(sim3, 'attack').filter((e) => e.a === machete.id).length;
    expect('a blow at once and then every second', [blows, Math.round(1000 - dummy.health)], [6, 240]);
    notes.push('bow and machete');
  }

  // death, and the same script twice
  {
    const sim = make();
    const p = sim.player;
    p.health = 0;
    run(sim, 0.2);
    // Entity.l1: the player's record is savable, so it stays down where it fell with what it carries…
    const loose = (id) => sim.entities.filter((e) => e.dna.id === id && e.parent < 0 && !e.removed).length;
    expect('the dead player stays down', [p.removed, p.down, loose('bow'), loose('blood_splatter')], [false, true, 0, 0]);
    // …until it respawns (act −5 → m0(false)): f1 drops what it carried, and its record's own drops
    ok('respawning', command(p, { type: 'respawn' }));
    expect('…and after the respawn it stands again, with nothing', [p.removed, p.dead, p.health, sim.itemsOf(p).length], [false, false, p.dna.maxHealth, 0]);
    expect('…the items are on the ground', [loose('arrow'), loose('bow'), loose('machete'), loose('med_kit'), loose('blood_splatter')], [10, 1, 1, 1, 1]);
    const script = (sim) => {
      const q = sim.player;
      const table = sim.spawn(sim.registry.get('wood_table'), q.x + 1, q.y);
      for (let i = 0; i < 6; i++) sim.give(q, sim.spawn(sim.registry.get('stick'), q.x, q.y));
      command(q, { type: 'craft', stationId: table.id, productId: sim.registry.get('plank').dnaId, recipeIndex: 0, count: 1, pick: true, x: table.x, y: table.y });
      command(q, { type: 'move', x: q.cellX + 4, y: q.cellY + 2 });
      run(sim, 12);
      return sim.digest();
    };
    const a = script(make(9));
    const b = script(make(9));
    if (a !== b) fail('player: the same script gave two different runs');
    notes.push('death and determinism');
  }
  // link and guard: LinkTask (Ln8/j;), LinkState (Lt7/h;), Entity.X / Y / i0, ReachTask.b, ModifyTask.e, Entities.q
  {
    const sim = make(7);
    const p = sim.player;
    const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const none = () => makeFilter(null);
    const quiet = { chase: none(), evade: none(), consume: none(), follow: none() };
    const think = (e, seconds = 1.2) => {
      e.aiTimer = 0;
      run(sim, seconds);
    };
    const rest = (e) => {
      e.task = null;
      e.chaseTarget = null;
      e.endReach();
    };
    const row = (e) => actionsFor(p, e).map((a) => a.label);
    const send = (type, e) => command(p, { type, entityId: e.id });
    const k = sim.spawn(dnaOf(sim, 'krafteer', { follow: none() }), p.x + 3, p.y);
    expect('a krafteer offers to come along and to guard, first of all', row(k).slice(0, 2), ['同行', '驻守']);
    expect('what the two send', actionsFor(p, k).slice(0, 2).map((a) => messageFor(a, k).type), ['link', 'guard']);
    expect('the remake has both: neither is marked as missing', actionsFor(p, k).slice(0, 2).map((a) => !!a.todo), [false, false]);
    expect('free, it is nobody\'s', [k.linked, k.following, k.guarding], [false, false, false]);
    ok('link', send('link', k));
    run(sim, 0.1);
    expect('nothing is linked before the player is there', k.linked, false);
    settle(sim);
    expect('linked: it follows the player', [k.linkMode, k.linkOwner === p.id, k.following, k.guarding], [1, true, true, false]);
    expect('the link is an event, and an objective of kind 35 with its record', [events(sim, 'link').length, events(sim, 'objective').some((e) => e.a === 35 && e.b === k.dna.dnaId)], [1, true]);
    expect('what is linked to me can be let go, or posted', row(k).slice(0, 2), ['解散', '驻守']);
    // Entity.Y 0x0174 and Entity.i0 0x0110: the owner is who it follows — walked up to from half its range on
    command(p, { type: 'move', x: p.cellX, y: p.cellY + 9 });
    run(sim, 0.5);
    k.aiTimer = 1e3;
    for (let i = 0; i < 20 * 60 && p.moveGoal; i++) sim.step(1 / 60);
    const left = far(k, p);
    think(k, 8);
    if (!(left > k.dna.range * 0.5 && far(k, p) < k.dna.range * 0.5 + 1.5)) fail(`player: what follows did not come after its owner (${left.toFixed(1)} → ${far(k, p).toFixed(1)} cells; half its range is ${k.dna.range * 0.5})`);
    rest(k);
    // Entity.Y 0x00b9: with an owner it looks for no prey of its own…
    const dummy = sim.spawn(dnaOf(sim, 'enemy_soldier', { ...quiet, speed: 0, maxHealth: 1e6, modifyBack: false }), k.x + 2, k.y);
    const free = sim.spawn(dnaOf(sim, 'krafteer', { follow: none(), speed: 0 }), k.x + 2, k.y + 2);
    k.aiTimer = 0;
    think(free);
    expect('an enemy that goes for nobody: a free krafteer goes for it, one that follows does not', [free.task?.target === dummy, k.task === null], [true, true]);
    sim.remove(free);
    // …but what its owner attacks (0x00ec)…
    ok('the owner attacks', command(p, { type: 'attack', entityId: dummy.id }));
    think(k);
    expect('what the owner attacks, it attacks', k.task?.target === dummy, true);
    command(p, { type: 'cancel' });
    rest(k);
    think(k);
    expect('and no longer once the owner has stopped', k.task === null, true);
    // …and what goes for its owner or for itself (Entity$a)
    const third = sim.spawn(dnaOf(sim, 'krafteer', { ...quiet, speed: 0, maxHealth: 1e6 }), dummy.x + 1, dummy.y);
    dummy.begin(new ModifyTask(), { targetId: third.id, modifierId: dummy.id });
    think(k);
    expect('what goes for a stranger is not its business', [dummy.target() === third, k.task === null], [true, true]);
    dummy.begin(new ModifyTask(), { targetId: p.id, modifierId: dummy.id });
    think(k);
    expect('what goes for its owner, it attacks', [dummy.target() === p, k.task?.target === dummy], [true, true]);
    rest(k);
    dummy.begin(new ModifyTask(), { targetId: k.id, modifierId: dummy.id });
    think(k);
    expect('what goes for itself, it attacks', k.task?.target === dummy, true);
    rest(k);
    dummy.task = null;
    dummy.endReach();
    // Entity.Y 0x002b: what is linked does not run from what its record evades
    {
      const shy = { ...quiet, evade: makeFilter({ include: ['ENEMY'] }) };
      const a = sim.spawn(dnaOf(sim, 'krafteer', shy), dummy.x, dummy.y + 2);
      const b = sim.spawn(dnaOf(sim, 'krafteer', shy), dummy.x + 1, dummy.y + 2);
      b.linkMode = 1;
      b.linkOwner = p.id;
      a.aiTimer = 0;
      think(b);
      expect('free, a record that evades enemies runs from one; linked, it does not', [a.evadeTarget === dummy, b.evadeTarget === null], [true, true]);
      sim.remove(a);
      sim.remove(b);
    }
    // ModifyTask.e 0x003f: never its owner — even with a record that acts on the owner's group
    const turncoat = sim.spawn(dnaOf(sim, 'krafteer', { ...quiet, modify: p.dna.group }), p.x + 1, p.y + 1);
    turncoat.begin(new ModifyTask(), { targetId: p.id, modifierId: turncoat.id });
    expect('free, such a record may go for the player', turncoat.task instanceof ModifyTask, true);
    turncoat.task = null;
    turncoat.endReach();
    turncoat.linkMode = 1;
    turncoat.linkOwner = p.id;
    turncoat.begin(new ModifyTask(), { targetId: p.id, modifierId: turncoat.id });
    expect('linked to the player, it may not', turncoat.task === null, true);
    sim.remove(turncoat);
    // LinkTask.d: what is someone else's cannot be linked; LinkState.k: an owner who is no more ends the link
    k.linkOwner = 424242;
    refused('linking what is linked to another', send('link', k));
    refused('posting what is linked to another', send('guard', k));
    think(k);
    expect('an owner who is gone: the link is over', [k.linked, k.linkMode, k.linkOwner], [false, 0, -1]);
    // guard (act 1024): mode 2; it stays where it stands, and the action is no longer offered
    rest(k);
    ok('guard', send('guard', k));
    settle(sim);
    expect('posted: it guards for the player', [k.linkMode, k.linkOwner === p.id, k.guarding, k.following], [2, true, true, false]);
    expect('what guards can be let go, and is not posted twice', [row(k)[0], row(k).includes('驻守')], ['解散', false]);
    const post = [k.x, k.y];
    command(p, { type: 'move', x: p.cellX + 6, y: p.cellY });
    for (let i = 0; i < 20 * 60 && p.moveGoal; i++) sim.step(1 / 60);
    // (Entity.i0 0x0161: the stroll comes every 2 to 12 decisions — twenty of them cover it)
    for (let n = 0; n < 20; n++) think(k, 2);
    expect('a guard neither follows nor strolls', [k.x, k.y], post);
    // Entity.X: like what follows, a guard goes for nothing by its own filter
    {
      const idle = sim.spawn(dnaOf(sim, 'enemy_soldier', { ...quiet, speed: 0, maxHealth: 1e6, modifyBack: false }), k.x + 2, k.y + 1);
      think(k);
      expect('an enemy that goes for nobody is left alone by a guard', k.task === null, true);
      sim.remove(idle);
    }
    // ReachTask.b 0x002e: it goes for what goes for its owner, without leaving its place
    const raider = sim.spawn(dnaOf(sim, 'enemy_soldier', { ...quiet, speed: 0, maxHealth: 1e6, modifyBack: false }), k.x + 4, k.y);
    raider.begin(new ModifyTask(), { targetId: p.id, modifierId: raider.id });
    think(k, 6);
    expect('a guard goes for what goes for its owner, from where it stands', [k.task?.target === raider, k.x, k.y], [true, ...post]);
    const health = raider.health;
    sim.moveTo(raider, k.x + 1, k.y);
    run(sim, 4);
    expect('and strikes what comes within its reach', raider.health < health, true);
    sim.remove(raider);
    rest(k);
    // act 512 on what is linked to me — following or guarding — lets it go
    ok('letting go', send('link', k));
    settle(sim);
    expect('let go: nobody\'s again', [k.linkMode, k.linkOwner, row(k).slice(0, 2)], [0, -1, ['同行', '驻守']]);
    // the digest tells a linked world from a free one
    const before = sim.digest();
    k.linkMode = 1;
    k.linkOwner = p.id;
    expect('the link is part of the state', sim.digest() !== before, true);
    k.unlink();
    // Entities.q 0x00b0: what a record breeds (the first record of its interval) is never its target;
    // 0x0098: the query's own test comes before the filter
    const lair = make(8);
    const at = lair.player;
    const wolf = lair.spawn(lair.registry.get('wolf'), at.x + 3, at.y + 3);
    const cub = lair.spawn(lair.registry.get('baby_wolf'), wolf.x + 1, wolf.y);
    lair.remove(at);
    expect('a wolf does not see its cub as a target', lair.query(wolf, {}) === null, true);
    const hare = lair.spawn(lair.registry.get('rabbit'), wolf.x + 3, wolf.y);
    expect('it sees the rabbit behind the cub', lair.query(wolf, {}) === hare, true);
    expect('a query takes only what its test accepts', [lair.query(wolf, { accept: () => false }) === null, lair.query(wolf, { accept: (e) => e === hare }) === hare], [true, true]);
    expect('the reach of a hand — the limit of a guard\'s meal — is shorter than the view', [lair.query(wolf, { limit: 'action' }) === null, lair.query(cub, { limit: 'action' }) === wolf], [true, true]);
    // Entity.i0 0x0110: a cub walks up to its parent — which moves — from half its range on
    const pup = lair.spawn(dnaOf(lair, 'baby_wolf', { chase: none(), evade: none(), consume: none(), mobility: 0 }), wolf.x + 3.5, wolf.y);
    lair.remove(cub);
    lair.remove(hare);
    wolf.aiTimer = 1e6;
    pup.aiTimer = 0;
    pup.awake = true;
    for (let i = 0; i < 90; i++) lair.step(1 / 60);
    expect('a cub 3.5 cells from its parent (half its range is 2.5) sets out for it', [pup.followTarget === wolf, pup.reach?.target === wolf || Math.hypot(pup.x - wolf.x, pup.y - wolf.y) < 3.4], [true, true]);
    notes.push('link, guard and what they change in the choice of a target');
  }
  // extract: InputActions.a, PlayerAction.x 0x007b, ExtractAction.k, ExtractTask (Ln8/i;)
  {
    const sim = make(11);
    const p = sim.player;
    const size = sim.size;
    const cellOf = (id, ok = () => true) => {
      let best = null;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (sim.terrain[y * size + x].id !== id || !ok(x, y)) continue;
        const d = Math.hypot(x - p.x, y - p.y);
        if (!best || d < best.d) best = { x, y, d };
      }
      return best;
    };
    const walkable = (x, y) => sim.grid.walkable(p.dna, x, y);
    const shore = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => walkable(x + dx, y + dy));
    const lake = cellOf('lake', shore);
    const sand = cellOf('sand');
    if (!lake || !sand) fail('player: the battle island has no lake shore or no sand');
    give(sim, 'bamboo_cup');
    const cup = held(sim, 'bamboo_cup')[0];
    expect('the cup is in the hand', cup.slot, -4);
    expect('the record says what it extracts', [cup.dna.extract.dnas.map((d) => d.id), cup.dna.extract.chance, cup.dna.extract.from, sim.registry.get('lake').dnaId], [['water'], 100, 7, 7]);
    // InputActions.a: the tool of the hand, on its own ground only; the point is cut to a cell, not rounded
    expect('a tap on the lake selects the cup; one on sand does not', [toolFor(p, lake.x, lake.y) === cup, toolFor(p, sand.x, sand.y) === null], [true, true]);
    expect('the point is cut to its cell', [toolFor(p, lake.x + 0.9, lake.y + 0.9) === cup, toolFor(p, sand.x + 0.9, sand.y) === null || sim.terrainAt(sand.x + 1, sand.y)?.id === 'lake'], [true, true]);
    // PlayerAction.x 0x007b: the tool in the hand offers Extract and nothing else; ExtractAction.k: message 28
    expect('the cup in the hand offers Extract alone', actionsFor(p, cup).map((a) => a.id), ['extract']);
    expect('what it sends: the tool and the point', messageFor(actionsFor(p, cup)[0], cup, { x: lake.x, y: lake.y }), { type: 'extract', itemId: cup.id, x: lake.x, y: lake.y });
    expect('without a point it sends nothing', messageFor(actionsFor(p, cup)[0], cup), null);
    refused('extracting with what does not extract', command(p, { type: 'extract', itemId: held(sim, 'machete')[0].id, x: lake.x, y: lake.y }));
    // ExtractTask: the walk, then water into the cup itself
    const water = () => (cup.container ? cup.container.count(0) : 0);
    const health = cup.health;
    ok('extract', command(p, { type: 'extract', itemId: cup.id, x: lake.x, y: lake.y }));
    expect('nothing comes up before the player is there', [water(), cup.health], [0, health]);
    settle(sim, 60);
    expect('at the lake: within the reach of the hand', p.within(lake.x, lake.y, p.dna.actionRange), true);
    expect('one water is in the cup — not in the backpack — and the cup has worn by 1', [water(), cup.container.first(0)?.dna.id, count(sim, 'water'), cup.health], [1, 'water', 0, health - 1]);
    expect('the events: extract, and objective 5 with the cup\'s record', [events(sim, 'extract').length, events(sim, 'objective').filter((e) => e.a === 5 && e.b === cup.dna.dnaId).length], [1, 1]);
    cup.health = 1e6;
    for (let i = 0; i < 6; i++) {
      command(p, { type: 'extract', itemId: cup.id, x: lake.x, y: lake.y });
      settle(sim, 10);
    }
    expect('the cup holds one stack of water (5), and then is full', [water(), events(sim, 'extract').length, events(sim, 'toolFull').length], [5, 5, 2]);
    // a pick on rock: one time in ten (rand(0..100) ≤ 10), the stone lies beside the player, no objective event
    const rock = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: p.cellX + dx, y: p.cellY + dy })).find((c) => sim.terrainAt(c.x, c.y).id !== 'lake');
    sim.terrain[rock.y * size + rock.x] = sim.registry.get('rocks');
    give(sim, 'stone_pick');
    const pick = held(sim, 'stone_pick')[0];
    expect('the pick took the hand; the cup no longer offers Extract', [pick.slot, actionsFor(p, cup).some((a) => a.id === 'extract'), toolFor(p, rock.x, rock.y) === pick, toolFor(p, lake.x, lake.y) === null], [-4, false, true, true]);
    pick.health = 1e6;
    const seen = new Set();
    let off = 0; // how far from the player a stone came to lie, at most
    const objectives = events(sim, 'objective').filter((e) => e.a === 5).length;
    const N = 600;
    for (let i = 0; i < N; i++) {
      command(p, { type: 'extract', itemId: pick.id, x: rock.x, y: rock.y });
      settle(sim, 5);
      // (what came up is cleared away, but for the last: a record's population has a cap — Entities.l — and this
      // loop would reach the stones')
      if (i < N - 1) {
        for (const e of sim.entities) {
          if (e.parent >= 0 || e.removed || !['stone', 'spider'].includes(e.dna.id)) continue;
          seen.add(e.dna.id);
          if (e.dna.id === 'stone') off = Math.max(off, Math.abs(e.x - p.x), Math.abs(e.y - p.y)); // (a spider walks)
          sim.remove(e);
        }
      }
    }
    const got = events(sim, 'extract').length - 5;
    const missed = events(sim, 'extractFailed').length;
    if (got + missed !== N || got < N * 0.07 || got > N * 0.15) fail(`player: a stone pick brought something up ${got} times of ${N} and failed ${missed} times (the chance is 11 in 101)`);
    const lying = sim.entities.filter((e) => e.parent < 0 && ['stone', 'spider'].includes(e.dna.id) && !e.removed);
    if (!seen.has('stone') || off > 0.5 + 1e-9) fail(`player: after ${got} extractions the pick brought up ${[...seen].join(', ') || 'nothing'}; a stone lay ${off.toFixed(2)} cells from the player (half a cell at most)`);
    void lying;
    expect('what a pick brings up is no objective event', events(sim, 'objective').filter((e) => e.a === 5).length, objectives);
    expect('the pick wore by one each time', Math.round(1e6 - pick.health), N);
    // Entities.l: a record the map excludes does not come up
    sim.config.exclude.push(sim.registry.get('stone').dnaId, sim.registry.get('spider').dnaId);
    const had = events(sim, 'extract').length;
    for (let i = 0; i < 100; i++) {
      command(p, { type: 'extract', itemId: pick.id, x: rock.x, y: rock.y });
      settle(sim, 5);
    }
    expect('a record the world does not allow never comes up', events(sim, 'extract').length, had);
    // Entity.N: a tool worn to nothing leaves the hand
    pick.health = 1;
    command(p, { type: 'extract', itemId: pick.id, x: rock.x, y: rock.y });
    settle(sim, 5);
    expect('the pick breaks on its last use', [pick.health, p.container.first(-4) === pick, events(sim, 'toolBroken').length], [0, false, 1]);
    notes.push(`extract (a pick brought something up ${got} times in ${N})`);
  }
  return notes;
}

// ───────────────────────────── run ─────────────────────────────

const t0 = Date.now();
// a section that throws is a failure of that section, and the others still run
// ───────────────────────────── 6. what takes a cell, where things fall, what a change of record keeps ─────────────
function placing() {
  let done = 0;
  const is = (label, got, want) => {
    done++;
    if (JSON.stringify(got) !== JSON.stringify(want)) fail(`placing: ${label} — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  };
  const sim = empty(7);
  const { grid, registry } = sim;
  const rec = (id) => registry.get(id);
  const at = (id, x, y) => sim.create(rec(id), x, y);
  const cell = (x, y) => grid.dnaAt(x, y).id;
  // a stretch of bare land to work on
  const free = [];
  for (let y = 4; y < sim.size - 4 && free.length < 40; y++) for (let x = 4; x < sim.size - 4; x++) if ((grid.dnaAt(x, y).surface & 2) && grid.dnaAt(x, y).density === 0 && !grid.node(x, y).ground && !grid.node(x, y).upper) free.push([x, y]);
  let next = 0;
  const spot = () => free[next++];
  if (free.length < 30) return fail(`placing: only ${free.length} cells of bare land`);

  // PathFinder.s: floors take the lower slot, dense things the upper, the rest none
  {
    const [x, y] = spot();
    const land = cell(x, y);
    const floor = at('stone_paving', x, y);
    is('a floor of no density takes its cell', cell(x, y), 'stone_paving');
    is('a second floor does not go on it', sim.canPlace(rec('wood_floor'), x, y), false);
    is('an animal that does not know floors does not go on it', grid.walkable(rec('hog'), x, y), false);
    is('the krafteer does', grid.walkable(rec('krafteer'), x, y), true);
    const wall = at('stone_wall', x, y);
    is('a wall on a floor is what the cell is', cell(x, y), 'stone_wall');
    is('nothing goes on a wall', sim.canPlace(rec('stick'), x, y), false);
    sim.remove(wall);
    is('the floor is there again when the wall is gone', cell(x, y), 'stone_paving');
    sim.remove(floor);
    is('and the land when the floor is', cell(x, y), land);
    const walker = at('krafteer', x, y);
    const stick = at('stick', x, y);
    walker.update(0.02);
    stick.update(0.02);
    is('what walks and what lies about takes no cell', [cell(x, y), grid.node(x, y).ground?.dna.id ?? null, grid.node(x, y).upper?.dna.id ?? null], [land, null, null]);
    sim.remove(walker);
    sim.remove(stick);
  }
  {
    const [x, y] = spot();
    const sapling = at('pine_sapling', x, y); // density 50
    const walker = at('krafteer', x, y);
    walker.update(0.02);
    is('a walker does not take the cell of a sapling', cell(x, y), 'pine_sapling');
    sim.remove(walker);
    is('nor leave it bare', cell(x, y), 'pine_sapling');
    const crop = at('bamboo_plant', x, y); // density 40
    is('a thing less dense does not take the slot', grid.node(x, y).upper === sapling, true);
    sim.remove(crop);
    is('nor does it empty it when it goes', grid.node(x, y).upper === sapling, true);
    const same = at('pine_sapling', x, y);
    is('nor one as dense', grid.node(x, y).upper === sapling, true);
    sim.remove(same);
    const tree = at('boulder', x, y);
    is('a denser one does', grid.node(x, y).upper === tree, true);
    sim.remove(tree);
    sim.remove(sapling);
  }

  // Entity.e1
  {
    const [x, y] = spot();
    const parent = at('krafteer', x, y);
    const apple = { ...rec('apple'), populationRatio: 0 };
    const spread = Array.from({ length: 200 }, () => sim.scatter(parent, apple, 1.5));
    const off = spread.map((e) => [e.x - x, e.y - y]);
    is('a thing that falls lies within the radius, between the cells', [off.every(([a, b]) => Math.abs(a) <= 1.5 && Math.abs(b) <= 1.5), Math.max(...off.flat()) > 1.2, Math.min(...off.flat()) < -1.2, spread.some((e) => e.x !== Math.round(e.x))], [true, true, true, true]);
    is('it starts at any age', new Set(spread.map((e) => e.age)).size > 20, true);
    const corner = sim.scatter({ x: 0, y: 0, stamina: 1 }, apple, 0);
    const far = sim.scatter({ x: sim.size, y: sim.size, stamina: 1 }, apple, 0, { always: true });
    is('it stays inside the map', [corner.x, corner.y, far.x, far.y], [1, 1, sim.size - 1, sim.size - 1]);
    for (const e of [...spread, corner, far]) sim.remove(e);
    sim.remove(parent);
    const bed = { x, y, stamina: 10 };
    const tryIt = (id, opt, from = bed) => {
      const e = sim.scatter(from, typeof id === 'string' ? rec(id) : id, 0, opt);
      if (e) sim.remove(e);
      return e !== null;
    };
    is('a free cell is sown', tryIt('pine_sapling', { free: true }), true);
    const item = at('stick', x, y);
    is('a stick does not keep a seed out', tryIt('apple_seed', { free: true }), true);
    sim.remove(item);
    const sapling = at('pine_sapling', x, y);
    is('a sapling does, and anything else', [tryIt('apple_seed', { free: true }), tryIt('apple', { free: true })], [false, false]);
    is('but not a drop', tryIt('apple', {}), true);
    sim.remove(sapling);
    const rock = at('boulder', x, y);
    is('a boulder keeps a seed out', tryIt('apple_seed', { free: true }), false);
    is('but not a drop, either', tryIt('apple', {}), true);
    sim.remove(rock);
    const floor = at('stone_paving', x, y);
    is('a floor keeps out what does not know floors', [tryIt('hog', { free: true }), tryIt('krafteer', { free: true })], [false, true]);
    sim.remove(floor);
    is('what starves has no young', [tryIt('hog', { free: true }, { x, y, stamina: 0 }), tryIt('apple', { free: true }, { x, y, stamina: 0 }), tryIt('hog', { always: true }, { x, y, stamina: 0 })], [false, true, true]);
    const before = sim.config.exclude;
    sim.config.exclude = [rec('apple').dnaId];
    is('what the map leaves out does not fall, unless it always does', [tryIt('apple', {}), tryIt('apple', { always: true })], [false, true]);
    sim.config.exclude = before;
  }
  {
    // f1: the drops of a death go through e1 — the population's cap counts, unless the record says always
    const [x, y] = spot();
    const apple = rec('apple');
    const die = (over) => {
      const body = sim.spawn(dnaOf(sim, 'hog', { drop: [], split: null, respawn: null, ...over }), x, y);
      const had = new Set(sim.entities);
      body.die();
      const fell = sim.entities.filter((e) => !had.has(e) && !e.removed);
      for (const e of fell) sim.remove(e);
      return fell;
    };
    const exclude = sim.config.exclude;
    is('a drop of 100 in 100 falls', die({ drop: [{ item: apple, chance: 100, radius: 0.5, always: false }] }).length, 1);
    is('a drop of 0 does not', die({ drop: [{ item: apple, chance: 0, radius: 0.5, always: false }] }).length, 0);
    sim.config.exclude = [apple.dnaId];
    is('one the map leaves out does not', die({ drop: [{ item: apple, chance: 100, radius: 0.5, always: false }] }).length, 0);
    is('unless it always does', die({ drop: [{ item: apple, chance: 100, radius: 0.5, always: true }] }).length, 1);
    const pieces = die({ split: { dropItemsChance: 100, radius: 2, pieces: [{ count: 12, item: apple }] } });
    is('the pieces always fall, all of them, spread over the radius', [pieces.length, pieces.some((e) => Math.abs(e.x - x) > 1), pieces.every((e) => Math.abs(e.x - x) <= 2 && Math.abs(e.y - y) <= 2)], [12, true, true]);
    sim.config.exclude = exclude;
  }

  // Entity.I0
  {
    const [x, y] = spot();
    const door = at('closed_door', x, y);
    const open = door.dna.switchTo;
    door.health = door.dna.maxHealth / 4;
    is('a door opens', sim.morph(door, open) !== false && door.dna === open, true);
    is('and keeps its damage', near(door.health / open.maxHealth, 0.25, 1e-6), true);
    is('its cell is open', grid.walkable(rec('krafteer'), x, y), true);
    const hog = at('hog', x, y);
    hog.stamina = hog.dna.maxStamina / 2;
    hog.health = hog.dna.maxHealth;
    sim.morph(hog, rec('tamed_hog'));
    is('a tamed hog is as hungry as the hog was', [near(hog.stamina / hog.dna.maxStamina, 0.5, 1e-6), hog.health === hog.dna.maxHealth], [true, true]);
    sim.remove(hog);
    sim.remove(door);
  }
  {
    const [x, y] = spot();
    const rock = at('boulder', x, y);
    const seed = at('apple_seed', x, y);
    is('what cannot be where it is becomes nothing', [sim.morph(seed, rec('stone_wall')), seed.removed, rock.removed], [false, true, false]);
    is('and the boulder keeps its cell', cell(x, y), 'boulder');
    sim.remove(rock);
    const man = at('krafteer', x, y);
    const held = sim.spawn(rec('apple'), x, y);
    sim.give(man, held);
    is('something held that cannot be held becomes nothing', [held.inContainer, sim.morph(held, rec('boulder')), held.removed, sim.itemsOf(man).includes(held)], [true, false, true, false]);
    const other = sim.spawn(rec('apple'), x, y);
    sim.give(man, other);
    sim.morph(man, rec('boulder'));
    is('a record that holds nothing loses what the old one held', [man.removed, other.removed], [false, true]);
    sim.remove(man);
  }

  // DragTask.d asks nothing about the cell it drags to
  {
    const s = createSimulation(sheets, 'battle_island', { seed: 7, placed: false, groundRegen: false, player: true });
    const p = s.player;
    if (p) {
      const thing = [...s.registry.dnas.values()].find((d) => (d.actions & 128) !== 0 && d.density >= 100);
      const wall = s.create(s.registry.get('stone_wall'), p.cellX + 2, p.cellY);
      const e = s.create(thing, p.cellX, p.cellY + 1);
      is('a thing may be dragged onto a wall', command(p, { type: 'drag', entityId: e.id, x: p.cellX + 2, y: p.cellY }).ok, true);
      for (let i = 0; i < 600 && e.x !== wall.x; i++) s.step(1 / 60);
      is('and lies there', [e.x, e.y], [wall.x, wall.y]);
    } else fail('placing: no player');
  }
  return done;
}

const attempt = (name, fn) => {
  const done = section(name);
  try {
    const value = fn();
    done();
    return value;
  } catch (err) {
    fail(`${name}: threw — ${String(err?.stack ?? err).split('\n').slice(0, 4).join(' | ')}`);
    done();
    return null;
  }
};
const p = attempt('numeric probes', probes) ?? { done: 0, worst: 0 };
const w = attempt('paths', paths) ?? { walks: 0, reached: 0 };
const d = attempt('duels', duels) ?? { melee: 0, shots: 0, hitsPerShot: 0, retaliation: 0, burst: 0 };
const b = attempt('battles', battles) ?? [];
const st = attempt('data', statics) ?? { casts: 0, pool: 0, towers: 0 };
const pl = attempt('player', player) ?? [];
const pc = attempt('placing', placing) ?? 0;

if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  // one line per kind of problem, with its count and its first two instances
  const kinds = new Map();
  for (const msg of problems) {
    const kind = msg.split(':')[0];
    if (!kinds.has(kind)) kinds.set(kind, []);
    kinds.get(kind).push(msg);
  }
  for (const [kind, list] of kinds) {
    console.log(`  ${kind}: ${list.length}`);
    for (const msg of list.slice(0, 14)) console.log(`    - ${msg}`);
  }
  process.exit(1);
}
console.log(
  `passes: ${p.done} numeric probes against the document's formulas (largest relative difference ${p.worst.toExponential(1)}); ` +
    `${w.walks} searches on the battle island (${w.reached} reached the goal) all valid paths that are walked end to end; ` +
    `a soldier lands a hit every 2 s (${d.melee} in 30 s), a tower's shot lands ${d.hitsPerShot} times on its way in (${d.shots} shots), ` +
    `the krafteer answers ${d.retaliation} hits, an iceball bursts over ${d.burst} enemies; ` +
    b.map((x) => `seed ${x.seed}: ${x.spawned} spawned, ${x.dead} dead, ${x.shots} shots, ${x.hits} hits, krafteer ${x.krafteer}${x.krafteer === 'dead' ? '' : '/500'}`).join('; ') +
    `; ${st.casts} casting records, ${st.pool} in the wave pool, ${st.towers} towers; ` +
    `the player: ${pl.join(', ')}; ${pc} rules of what takes a cell, where things fall and what a change of record keeps — the simulation holds (${Date.now() - t0} ms)`,
);
