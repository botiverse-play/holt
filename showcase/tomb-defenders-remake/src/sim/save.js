// A game as plain data, and back: what src/saves.js writes into a `.dl` sheet.
//
// The original (World.c, EntitySerializer, WorldStateSerializer; docs/original-behaviour.md §7j) keeps the state of
// the world and, of every entity, its record, position, life, what holds it and whom it is linked to. It keeps no
// task, no path and no target: after a load everything decides anew. So does this. What the remake keeps on top
// is the wave that is on: the original makes a new one, and in a battle that would call the same wave twice.
import { Container } from './container.js';
import { Entity } from './entity.js';
import { Simulation, createWave } from './world.js';

/** What every entity has: one column each, one line of the sheet per column. */
const COLUMNS = ['id', 'x', 'y', 'health', 'stamina', 'temperature', 'age', 'phase'];
/** Three decimals are enough (the original keeps vitals as whole numbers), and keep a story map's sheet under a megabyte. */
const short = (v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v);
/** What few entities have: kept only where it differs from this. */
const RARE = {
  infection: 0, counter: 0, countdownTimer: 0, waveFlag: false, dead: false, awake: true, slow: 0.3, damageScale: 1,
  facingX: 0, facingY: 1, owner: -1, linkMode: 0, linkOwner: -1, parent: -1, slot: 0, rotation: 0,
};

/** The state of a simulation between two steps. `objectives` are the ids of the objectives that are complete. */
export function saveSimulation(sim, objectives = []) {
  const records = [];
  const index = new Map();
  const numberOf = (dna) => {
    let i = index.get(dna);
    if (i === undefined) {
      i = records.push(dna.id) - 1;
      index.set(dna, i);
    }
    return i;
  };
  const things = Object.fromEntries([...COLUMNS, 'record'].map((name) => [name, []]));
  const rare = {};
  for (const e of sim.entities) {
    if (e.removed || (e.projectile && e.projectile.cast.c)) continue; // a bolt in flight ends with its flight
    for (const name of COLUMNS) things[name].push(short(e[name]));
    things.record.push(numberOf(e.dna));
    const own = {};
    for (const [name, usual] of Object.entries(RARE)) {
      const value = short(e[name] ?? usual);
      if (value !== usual) own[name] = value;
    }
    if (Object.keys(own).length > 0) rare[e.id] = own;
  }
  const wave = sim.wave;
  return {
    map: sim.mapKey,
    time: sim.time,
    frames: sim.frames,
    clocks: { tick: sim.tickAcc, minute: sim.minute, frame: sim.frame, world: sim.worldAcc, ground: sim.groundAcc },
    rng: sim.rng.state(),
    nextId: sim.nextId,
    player: sim.player && !sim.player.removed ? sim.player.id : -1,
    start: sim.playerStart ? { x: sim.playerStart.x, y: sim.playerStart.y } : null,
    levels: { start: sim.config.levels.start, end: sim.config.levels.end },
    startTime: sim.config.startTime,
    state: { ...sim.state },
    lastGameState: sim.lastGameState,
    armed: sim.armed,
    battle: { started: sim.battle.started, timer: sim.battle.timer },
    night: sim.night.timer,
    wave: wave ? { difficulty: wave.difficulty, lastIndex: wave.lastIndex, entries: wave.entries.map((w) => w.dna?.id ?? null) } : null,
    objectives: [...objectives],
    records,
    things,
    rare,
  };
}

/** Is that the data saveSimulation makes? (a sheet someone edited, or another version's) */
export function isSave(data) {
  if (!data || typeof data !== 'object' || typeof data.map !== 'string' || !Array.isArray(data.records) || !Array.isArray(data.objectives)) return false;
  if (!data.state || !data.levels || !data.clocks || !data.battle || !data.rare || !data.things) return false;
  const n = data.things.id?.length;
  if (!(n >= 0) || ![...COLUMNS, 'record'].every((name) => Array.isArray(data.things[name]) && data.things[name].length === n)) return false;
  return data.things.record.every((r) => data.records[r] !== undefined) && COLUMNS.every((name) => data.things[name].every(Number.isFinite));
}

/** The simulation that data describes. A record the sheets no longer have is left out. */
export function loadSimulation(sheets, data) {
  const sim = new Simulation(sheets, data.map, { generate: false, placed: false });
  sim.time = data.time;
  sim.frames = data.frames;
  sim.tickAcc = data.clocks.tick;
  sim.minute = data.clocks.minute;
  sim.frame = data.clocks.frame;
  sim.worldAcc = data.clocks.world;
  sim.groundAcc = data.clocks.ground;
  sim.config.levels.start = data.levels.start;
  sim.config.levels.end = data.levels.end;
  sim.config.startTime = data.startTime;
  Object.assign(sim.state, data.state);
  sim.lastGameState = data.lastGameState;
  sim.armed = data.armed;
  Object.assign(sim.battle, data.battle);
  if (Number.isFinite(data.night)) sim.night.timer = data.night; // a game kept before the nights were there has none
  const dnas = data.records.map((id) => sim.registry.find(id));
  const { things } = data;
  for (let i = 0; i < things.id.length; i++) {
    const dna = dnas[things.record[i]];
    if (!dna) continue;
    const e = new Entity(sim, things.id[i], dna, things.x[i], things.y[i]);
    for (const name of COLUMNS) e[name] = things[name][i];
    Object.assign(e, RARE, data.rare[e.id]);
    sim.entities.push(e);
    sim.byId.set(e.id, e);
    sim.counts.set(dna, (sim.counts.get(dna) ?? 0) + 1);
  }
  // Entities.k: what is held goes back to who holds it; everything else stands on the ground again
  for (const e of sim.entities) {
    const holder = e.holder();
    if (holder) {
      holder.container ??= new Container(holder);
      holder.container.put(e, e.slot);
    } else {
      e.parent = -1;
      sim.grid.place(e);
    }
  }
  for (const e of sim.entities) if (!e.inContainer) e.settle();
  const player = sim.byId.get(data.player);
  if (player) {
    player.player = true;
    player.hasAI = false;
    if (player.dna.container) player.container ??= new Container(player);
    sim.player = player;
    sim.playerStart = data.start;
  }
  if (data.wave) {
    sim.wave = createWave(sim, data.wave.difficulty);
    sim.wave.lastIndex = data.wave.lastIndex;
    sim.wave.entries = data.wave.entries.map((id) => ({ dna: id === null ? null : sim.registry.find(id) }));
  }
  sim.nextId = data.nextId;
  sim.rng.setState(data.rng); // last: every entity made above drew from it
  return sim;
}
