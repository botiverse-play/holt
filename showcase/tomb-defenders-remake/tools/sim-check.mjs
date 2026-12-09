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
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSheets } from '../src/world.js';
import { GROUP, shares } from '../src/sim/dna.js';
import { Entity } from '../src/sim/entity.js';
import { makeRng } from '../src/sim/rng.js';
import { CastMovement } from '../src/sim/tasks.js';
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
    e.ground = dnaOf(sim, 'fields', { surface: pick([0, GROUP.field, GROUP.water, GROUP.ground]) });
    const wantZ = t.dna.mobility <= 0 || e.ground.surface <= 0 || (e.ground.surface & t.dna.mobility) > 0;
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
      if (!sim.grid.walkable(mover.dna, steps[k].x, steps[k].y)) fail(`walk: step ${k} is on a cell the mover cannot stand on`);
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
  const emit = sim.emit.bind(sim);
  sim.emit = (type, a, b) => {
    if (type === 'spawn') spawnTimes.push(sim.time);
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

// ───────────────────────────── run ─────────────────────────────

const t0 = Date.now();
// a section that throws is a failure of that section, and the others still run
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
    for (const msg of list.slice(0, 2)) console.log(`    - ${msg}`);
  }
  process.exit(1);
}
console.log(
  `passes: ${p.done} numeric probes against the document's formulas (largest relative difference ${p.worst.toExponential(1)}); ` +
    `${w.walks} searches on the battle island (${w.reached} reached the goal) all valid paths that are walked end to end; ` +
    `a soldier lands a hit every 2 s (${d.melee} in 30 s), a tower's shot lands ${d.hitsPerShot} times on its way in (${d.shots} shots), ` +
    `the krafteer answers ${d.retaliation} hits, an iceball bursts over ${d.burst} enemies; ` +
    b.map((x) => `seed ${x.seed}: ${x.spawned} spawned, ${x.dead} dead, ${x.shots} shots, ${x.hits} hits, krafteer ${x.krafteer}${x.krafteer === 'dead' ? '' : '/500'}`).join('; ') +
    `; ${st.casts} casting records, ${st.pool} in the wave pool, ${st.towers} towers — the simulation holds (${Date.now() - t0} ms)`,
);
