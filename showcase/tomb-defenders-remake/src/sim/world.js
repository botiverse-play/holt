// The simulation of one map: its entities, the tick loop, the queries, the waves and the battle flow.
//
// World.r / World.f / World.k / World.t / World.p / World.o, Entities.s / q / r / p / l, WorldState, WorldConfig,
// WaveGenerator.b, Wave, BattleBehavior and TowerDefenseBehavior, read off the bytecode (see
// research/krafteers/dump/verify-tick.md and docs/original-behaviour.md §0–§2).
//
// What the remake leaves out, and why, is listed in README.md ("What runs today").
import { ON } from './objectives.js';
import { GROUP, buildDnas, filterMatches, parseCreateWith, shares } from './dna.js';
import { Entity } from './entity.js';
import { makeGrid, makePathFinder } from './path.js';
import { makeRange, makeRng } from './rng.js';
import { Container } from './container.js';
import { CastMovement, ReachTask } from './tasks.js';
import { recordsOf } from '../world.js';

export const MODE = { Story: 1, TowerDefense: 2, Sandbox: 3, Survival: 4, TeamArena: 5, Arena: 6, Battle: 7 };
const round = (v) => Math.floor(v + 0.5);
const num = (v, fallback) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? fallback : Number(v));

/** WorldConfig: the map's settings element, with the original's defaults. */
function readConfig(settings, rng, registry) {
  const range = (v, missing, attribute) => {
    if (!v || typeof v !== 'object') return makeRange(missing[0], missing[1]);
    return makeRange(num(v.start, attribute[0]), num(v.end, attribute[1]));
  };
  const mode = MODE[settings.mode] ?? MODE.Story;
  const levels = settings.levels ? { start: num(settings.levels.start, 0), end: num(settings.levels.end, 0) } : { start: 0, end: 100 };
  if (mode === MODE.Battle) {
    // Battle plays one wave: its level is drawn from the map's range
    const start = levels.start + Math.trunc((levels.end - levels.start) * rng.float());
    levels.start = start;
    levels.end = start + 1;
  }
  const startTime = String(settings.startTime ?? '').trim();
  const parts = startTime ? startTime.split(/\s+/) : [];
  const time = parts.length >= 2 ? makeRange(Number(parts[0]), Number(parts[1])) : makeRange(parts.length === 1 ? Number(parts[0]) : 360, parts.length === 1 ? Number(parts[0]) : 360);
  return {
    mode,
    levels,
    firstWaveCountdown: num(settings.firstWaveCountdown, 0),
    waveCountdown: range(settings.waveCountdown, [0, 0], [0, 0]),
    enemyLevel: range(settings.enemyLevel, [0, 100], [0, 100]),
    difficulty: range(settings.difficulty, [0, 0], [1, 1]),
    minions: range(settings.minions, [1, 10], [1, 10]),
    startTime: time.d(rng),
    exclude: (settings.excludeDnas ?? []).map((id) => registry.get(id).dnaId),
  };
}

export class Simulation {
  /**
   * @param sheets  the four parsed sheets (see readSheets in ../world.js)
   * @param mapKey  a key of maps.dl
   * @param options `seed` for the generator; `groundRegen` (default true) for the three-second scatter of things;
   *                 `placed` (default true) to create what the map's add list places
   */
  constructor(sheets, mapKey, options = {}) {
    const map = sheets.maps[mapKey];
    if (!map?.terrain) throw new Error(`maps.dl has no map "${mapKey}"`);
    this.mapKey = mapKey;
    this.map = map;
    this.registry = buildDnas(recordsOf(sheets.content));
    const { size, legend, grid } = map.terrain;
    this.size = size;
    this.terrain = new Array(size * size);
    for (let y = 0; y < size; y++) {
      if (grid[y].length !== size) throw new Error(`${mapKey}: the terrain grid is not ${size} x ${size}`);
      for (let x = 0; x < size; x++) {
        const id = legend[grid[y][x]];
        if (!id) throw new Error(`${mapKey}: terrain "${grid[y][x]}" at ${x},${y} is not in the legend`);
        this.terrain[y * size + x] = this.registry.get(id);
      }
    }
    this.rng = makeRng(options.seed ?? 1);
    this.regen = options.groundRegen !== false;
    this.config = readConfig(map.settings ?? {}, this.rng, this.registry);
    this.grid = makeGrid(size, (x, y) => this.terrain[y * size + x]);
    this.paths = makePathFinder(this.grid);
    this.entities = [];
    this.byId = new Map();
    this.justRemoved = new Map(); // what the last step removed — the view reads it for effects and last poses
    this.nextId = 0;
    this.time = 0;
    this.frames = 0;
    this.tickAcc = 0; // Entities.e: seconds since the one-second counter rolled
    this.minute = -1; // Entities.g: which phase gets the minute block
    this.frame = -1; // Entities.f: which phase gets the slow block
    this.worldAcc = 0; // World.i
    this.groundAcc = 0; // World.o
    this.state = { total: 0, nextWave: 0, waveIndex: 0, waveActive: false, gameState: 0 };
    this.wave = null;
    this.lastGameState = 0;
    this.armed = false;
    this.battle = { started: false, timer: 0 };
    this.over = false;
    this.events = [];
    this.eventSeq = 0;
    this.player = null;
    this.wavePool = [...this.registry.dnas.values()].filter((d) => shares(d.group, GROUP.WAVE));

    if (options.placed !== false) for (const add of map.adds ?? []) this.placeAdd(add);
    // The player is not in the map's add list: the remake puts one beside the first shelter its record names.
    if (options.player) this.spawnPlayer();
    // World.k(): the first wave
    this.state.nextWave = this.state.total + this.config.firstWaveCountdown;
    this.state.waveIndex = this.config.levels.start;
  }

  // ───────────────────────────── entities ─────────────────────────────

  terrainAt(x, y) {
    return this.grid.inside(x, y) ? this.terrain[y * this.size + x] : null;
  }

  /** Entities.c: a new entity of that record at that position. */
  spawn(dna, x, y) {
    const e = new Entity(this, this.nextId++, dna, x, y);
    e.settle();
    this.entities.push(e);
    this.byId.set(e.id, e);
    this.grid.place(e);
    return e;
  }

  /** World.a: a new entity as the world makes it — a random age, starving records start half fed, starting items. */
  create(dna, x, y, createWith = null) {
    const e = this.spawn(dna, x, y);
    e.age = this.rng.f(59);
    if (dna.starve) {
      e.health = this.rng.e(dna.maxHealth / 2, dna.maxHealth);
      e.stamina = this.rng.e(dna.maxStamina / 2, dna.maxStamina);
    }
    for (const { count, dna: itemDna } of createWith ?? []) {
      for (let i = 0; i < count; i++) this.give(e, this.spawn(itemDna, e.x, e.y));
    }
    return e;
  }

  /** World.f: one entry of the map's add list. */
  placeAdd(add) {
    const rng = this.rng;
    if (rng.e(0, 100) > num(add.chance, 100)) return null;
    const ids = Array.isArray(add.dna) ? add.dna : [add.dna];
    const dna = this.registry.get(ids[rng.g(0, ids.length - 1)]);
    if (!this.allowed(dna)) return null;
    const e = this.create(dna, add.x, add.y, add.createWith ? parseCreateWith(add.createWith, this.registry.byName) : null);
    // `health` and `stamina` are fractions of the record's maxima
    if (add.health !== undefined && add.health >= e.x) e.health = Math.round(dna.maxHealth * add.health);
    if (add.stamina !== undefined && add.stamina >= 0) e.stamina = Math.round(dna.maxStamina * add.stamina);
    if (add.rotation) e.rotation = add.rotation;
    if (add.deployed) e.waveFlag = true;
    return e;
  }

  remove(e) {
    if (e.removed) return;
    e.removed = true;
    e.active = false;
    this.justRemoved.set(e.id, e);
    e.reach = null;
    e.task = null;
    this.grid.leave(e);
    const holder = e.holder();
    if (holder?.container) holder.container.remove(e);
    e.parent = -1;
    for (const item of this.itemsOf(e)) {
      e.container?.remove(item);
      this.remove(item);
    }
  }

  /**
   * The map's player: beside the first shelter its record names (respawn), holding what the map's settings start
   * with. Its record's `gameState` counts for the winning side as long as it is in the world — and it stays
   * in the world when it goes down (Entity.down).
   */
  spawnPlayer() {
    const dna = this.registry.get('player_male');
    const home = this.entities.find((e) => e.valid() && dna.respawn?.includes(e.dna)) ?? null;
    const cell = this.freeCellNear(home ? home.cellX : round(this.size / 2), home ? home.cellY : round(this.size / 2), dna);
    if (!cell) throw new Error(`${this.mapKey}: there is no free cell for the player`);
    const startWith = this.map.settings?.startWith ? parseCreateWith(this.map.settings.startWith, this.registry.byName) : null;
    const e = this.create(dna, cell.x, cell.y, startWith);
    e.player = true;
    e.hasAI = false; // a person decides for the player
    this.player = e;
    this.playerStart = { x: cell.x, y: cell.y };
    return e;
  }

  /**
   * World.e: where an entity respawns. The nearest thing (squared distance, among those that may be acted on)
   * whose record its own names in `respawn`, one cell further on both axes — whatever is on that cell; else the
   * map's start position. The original's start position comes from the session, and without one it looks for
   * a shore; here it is the cell the player first stood on.
   */
  respawnPlace(e) {
    const list = e.dna.respawn;
    let best = null;
    let bestD = 0;
    if (list && list.length > 0) {
      for (const o of this.entities) {
        if (!o.valid() || !list.includes(o.dna)) continue;
        const d = (o.x - e.x) * (o.x - e.x) + (o.y - e.y) * (o.y - e.y);
        if (best === null || d < bestD) {
          best = o;
          bestD = d;
        }
      }
    }
    if (best) return { x: best.x + 1, y: best.y + 1 };
    return this.playerStart ?? { x: e.x, y: e.y };
  }

  /** The nearest cell around (x, y) that a record can stand on and that nothing else occupies. */
  freeCellNear(x, y, dna) {
    for (let r = 1; r < 12; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (!this.grid.walkable(dna, nx, ny)) continue;
          const node = this.grid.node(nx, ny);
          if (!node.ground && !node.upper) return { x: nx, y: ny };
        }
      }
    }
    return null;
  }

  /** An item leaves its holder and lies at (x, y). */
  detach(item, x, y) {
    const holder = item.holder();
    if (holder?.container) holder.container.remove(item);
    item.parent = -1;
    item.slot = 0;
    item.x = x;
    item.y = y;
    item.settle();
    this.grid.place(item);
  }

  /** An entity that is in the world is moved to (x, y). */
  moveTo(e, x, y) {
    this.grid.leave(e);
    e.x = x;
    e.y = y;
    e.settle();
    this.grid.place(e);
  }

  /**
   * World.h.m / n: may a record be put on that cell? The original's checks were not read; this asks the grid:
   * the cell is inside the map, nothing solid stands on it, and the record can stand on its surface.
   */
  canPlace(dna, x, y) {
    return this.grid.walkable(dna, round(x), round(y));
  }

  entity(id) {
    return this.byId.get(id) ?? this.justRemoved.get(id) ?? null;
  }

  itemsOf(e) {
    return e.container ? e.container.all() : [];
  }

  /**
   * K0 / V: an item goes into a holder's hand (when its record says `equip`) or into the slot its record finds.
   * An equip slot that is taken swaps, as Entity.V does: the old item goes to a slot of its own or to the feet.
   */
  give(holder, item) {
    if (!holder.container) holder.container = new Container(holder);
    if (item.dna.equip !== 0) return holder.equipItem(item, item.dna.equip);
    return holder.stow(item);
  }

  /** Entity.Z: an item of the caster (or of its holder) becomes a projectile. */
  takeItem(e, dnas) {
    const owner = e.holder() ?? e;
    for (const item of this.itemsOf(owner)) {
      if (dnas.includes(item.dna)) {
        this.detach(item, e.x, e.y);
        return item;
      }
    }
    return null;
  }

  /** Entity.I0: the record is replaced. */
  morph(e, dna) {
    this.grid.leave(e);
    e.dna = dna;
    e.applyDna();
    e.health = dna.maxHealth;
    e.stamina = dna.maxStamina;
    e.infection = 0;
    e.settle();
    this.grid.place(e);
    this.emit('morph', e.id, dna.dnaId);
  }

  /** Entities.l: not excluded by the map, fewer than 50000 entities, under the record's population cap. */
  allowed(dna) {
    if (this.config.exclude.includes(dna.dnaId)) return false;
    if (this.entities.length >= 50000) return false;
    if (dna.populationRatio <= 0) return true;
    let count = 0;
    for (const e of this.entities) if (!e.removed && e.dna === dna) count++;
    const n = this.size;
    return count < Math.trunc(((0.002 * n * n + n) / 80) * dna.populationRatio);
  }

  /** Entity.e1: scatter one record within `radius` of an entity, on the first free cell. (First reading, not re-read.) */
  scatter(e, dna, radius) {
    if (!this.allowed(dna)) return null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const x = round(e.x + this.rng.e(-radius, radius));
      const y = round(e.y + this.rng.e(-radius, radius));
      if (!this.grid.walkable(dna, x, y)) continue;
      const node = this.grid.node(x, y);
      if (node.ground || node.upper) continue;
      return this.create(dna, x, y);
    }
    return null;
  }

  // ───────────────────────────── queries ─────────────────────────────

  /**
   * Entities.q: the target of a query — `limit` 'range' (range²), 'greater' (2·range²) or 'all'; `ground` also
   * requires my mobility to match the ground the candidate stands on; `select` 0 closest, 1 first, 2 the original's
   * "a closer one replaces it on a coin flip".
   *
   * The original walks a spatial grid, whose order is not recoverable; this walks the entities in id order, so
   * equal candidates can be picked differently.
   */
  query(searcher, { filter = null, limit = 'range', ground = false, select = 0 } = {}) {
    const d = searcher.dna;
    const limit2 = limit === 'range' ? d.range * d.range : limit === 'greater' ? d.range * d.range * 2 : Infinity;
    let best = null;
    let bestD = Infinity;
    for (const e of this.entities) {
      if (!e.canBeSeen()) continue;
      if (e.id === searcher.id) continue;
      if (e.dna.dnaId === d.dnaId) continue;
      if (e.inContainer && !e.equipped) continue;
      if (filter && !filterMatches(filter, e.dna)) continue;
      if (d.interval && d.interval.dnas.length > 0 && d.interval.dnas[0].dnaId !== e.dna.dnaId) continue;
      if (d.mobility > 0) {
        if (e.dna.mobility > 0 && (e.dna.mobility & d.mobility) === 0) continue;
        if (ground && e.ground && e.ground.surface > 0 && (d.mobility & e.ground.surface) === 0) continue;
      }
      if (d.modifyHealth > 0 && e.health === e.dna.maxHealth) continue;
      const dx = searcher.x - e.x;
      const dy = searcher.y - e.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > limit2) continue;
      if (select === 1) return e;
      if (select === 0) {
        if (best === null || d2 < bestD) {
          best = e;
          bestD = d2;
        }
      } else if (best === null || (d2 < bestD && this.rng.h())) {
        best = e;
        bestD = d2;
      }
    }
    return best;
  }

  /** Entities.r: everything within `radius` (strictly) of the modifier that its `include` mask acts on. */
  queryRadius(modifier, radius, include) {
    const r2 = radius * radius;
    const m = modifier.dna;
    const out = [];
    for (const e of this.entities) {
      if (!e.canBeSeen()) continue;
      if (e.dna.dnaId === m.dnaId) continue;
      if (e.id === modifier.id) continue;
      if (e.inContainer && !e.equipped) continue;
      if (!shares(include, e.dna.group)) continue;
      if (m.mobility > 0 && e.dna.mobility > 0 && (e.dna.mobility & m.mobility) === 0) continue;
      if (m.modifyHealth > 0 && e.health === e.dna.maxHealth) continue;
      const dx = modifier.x - e.x;
      const dy = modifier.y - e.y;
      if (dx * dx + dy * dy < r2) out.push(e);
    }
    return out;
  }

  /** Entities.p: what stands between an attacker and its target — denser than 99, closer to both than they are. */
  findBlocker(attacker, target, modify) {
    let best = null;
    let bestA = (attacker.x - target.x) ** 2 + (attacker.y - target.y) ** 2;
    let bestT = bestA;
    for (const e of this.entities) {
      if (!e.canBeSeen()) continue;
      if (e.id === attacker.id || e.id === target.id) continue;
      if (e.dna.dnaId === attacker.dna.dnaId) continue;
      if (e.dna.density < 100) continue;
      if (e.inContainer) continue;
      if (e.dna.mobility > 0 && attacker.dna.mobility > 0 && (e.dna.mobility & attacker.dna.mobility) === 0) continue;
      if (!shares(modify, e.dna.group)) continue;
      const de = (attacker.x - e.x) ** 2 + (attacker.y - e.y) ** 2;
      const dt = (target.x - e.x) ** 2 + (target.y - e.y) ** 2;
      if (de < bestA && dt < bestT) {
        best = e;
        bestA = de;
        bestT = dt;
      }
    }
    return best;
  }

  // ───────────────────────────── movement ─────────────────────────────

  /** Entity.O0: start walking to a target. */
  startReach(attacker, modifier, target) {
    attacker.inReach = false;
    if (!modifier.valid() || !target.valid()) {
      attacker.reach = null;
      return false;
    }
    if (attacker.reach && attacker.reach.target === target) return true;
    attacker.reach = new ReachTask(attacker, modifier, target);
    return attacker.reach.step();
  }

  /** Entity.M0: start walking to a cell. */
  walkTo(e, x, y) {
    e.reach = new ReachTask(e, e, null, x, y);
    e.inReach = false;
    return e.reach.step();
  }

  /** Entity.C: the attacker sends a projectile at where the target is now. */
  launch(attacker, projectile, target, cast) {
    projectile.projectile = {
      movement: new CastMovement(projectile.x, projectile.y, target.x, target.y, cast.speed),
      cast,
      target,
    };
    projectile.owner = attacker.owner >= 0 ? attacker.owner : attacker.id;
  }

  // ───────────────────────────── time ─────────────────────────────

  /** World.r(delta): one frame. */
  step(delta) {
    this.justRemoved.clear();
    this.time += delta;
    this.frames++;
    // Entities.s
    this.tickAcc += delta;
    if (this.tickAcc > 1) {
      this.tickAcc = 0;
      this.minute++;
    }
    this.frame++;
    this.towerDefenseStart();
    this.battleStart();
    const entities = this.entities;
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.active || e.removed || e.dna === null) continue;
      if (e.inContainer) continue; // an item in a container is not simulated on its own
      e.update(delta);
      if (this.tickAcc === 0 && e.phase === this.minute) e.evolve();
      if (e.removed) continue;
      if (e.phase === this.frame && !e.down) {
        e.decide();
        e.reachStep();
        e.vitals();
      }
      if (e.waveFlag) this.state.waveActive = true;
      this.state.gameState |= e.dna.gameState;
    }
    this.towerDefenseEnd();
    this.battleEnd(delta);
    // World.i: when winning or losing changes, the players' objectives hear of it (not when both bits are set)
    const gs = this.state.gameState;
    if (gs !== this.lastGameState) {
      this.lastGameState = gs;
      if (gs === 1) this.emit('objective', ON.GameOverWin, 0);
      else if (gs === 2) this.emit('objective', ON.GameOverLose, 0);
    }
    if (this.minute >= 59) this.minute = -1;
    if (this.frame >= 59) this.frame = -1;
    // the one-second world tick, then the three-second ground regeneration
    this.worldAcc += delta;
    if (this.worldAcc > 1) {
      this.worldAcc = 0;
      this.state.total += 1;
      this.waveTick();
    }
    this.groundAcc += delta;
    if (this.groundAcc > 3) {
      this.groundAcc = 0;
      if (this.regen) this.regenGround();
    }
    this.purge();
  }

  purge() {
    let dead = 0;
    for (const e of this.entities) if (e.removed) dead++;
    if (dead === 0) return;
    this.entities = this.entities.filter((e) => {
      if (!e.removed) return true;
      this.byId.delete(e.id);
      return false;
    });
  }

  /** TowerDefenseBehavior.c */
  towerDefenseStart() {
    this.state.waveActive = this.wave !== null && this.wave.entriesLeft();
    this.state.gameState = 0;
  }

  /** TowerDefenseBehavior.b */
  towerDefenseEnd() {
    if (this.config.levels.end > 0 && this.state.waveIndex > this.config.levels.end) this.state.gameState = 1;
  }

  /** BattleBehavior.c */
  battleStart() {
    if (this.config.mode !== MODE.Battle) return;
    if (this.wave === null && this.state.waveIndex < this.config.levels.end) {
      this.battle.started = true;
      this.battle.timer = 5;
      this.emit('battleStart', this.state.waveIndex, this.config.levels.end);
      this.startWaveNow();
    }
    this.state.waveActive = this.state.nextWave - this.state.total < 0 && this.wave !== null && this.wave.entriesLeft();
    this.state.gameState = 0;
  }

  /** BattleBehavior.b */
  battleEnd(delta) {
    if (this.config.mode !== MODE.Battle) return;
    if (this.state.gameState === 2) {
      this.battle.timer -= delta;
      this.battle.started = false;
    } else if (this.state.waveIndex >= this.config.levels.end) {
      this.battle.timer -= delta;
      this.state.gameState = 1;
      this.battle.started = false;
    }
    if (this.battle.timer <= 0 && !this.over) {
      this.over = true;
      this.emit('battleEnd', this.state.gameState, this.state.waveIndex);
    }
  }

  /** World.o: one random cell grows one of its terrain's records, if the cell is open and the cap allows. */
  regenGround() {
    const rng = this.rng;
    const x = rng.g(0, this.size - 1);
    const y = rng.g(0, this.size - 1);
    const node = this.grid.node(x, y);
    if (node.dna.density > 75 || (node.dna.surface & 16) !== 0) return;
    const list = node.terrain.generate?.dnas;
    if (!list || list.length === 0) return;
    const dna = list[rng.f(list.length - 1)];
    if (this.allowed(dna)) this.create(dna, x, y);
  }

  // ───────────────────────────── waves ─────────────────────────────

  /** World.h: the wave generator for the mode. */
  makeWave() {
    if (this.config.mode === MODE.Battle) return this.battleWave();
    return this.indexedWave(this.state.waveIndex);
  }

  /** WaveGenerator.d / e: leaders (LEADER, level ≤ waveLevel) by level, troopers (the rest, level ≤ waveLevel). */
  waveCast(waveLevel) {
    const pool = this.wavePool.filter((d) => d.level <= waveLevel);
    const leaders = pool.filter((d) => shares(d.group, GROUP.LEADER)).sort((a, b) => a.level - b.level);
    const troopers = pool.filter((d) => !shares(d.group, GROUP.LEADER));
    return { leaders, troopers };
  }

  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = this.rng.int(i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  /** WaveGenerator.a: Story and TowerDefense — the wave of a given index. */
  indexedWave(waveIndex) {
    const cfg = this.config;
    const waveLevel = Math.min(cfg.enemyLevel.a + waveIndex, cfg.enemyLevel.b);
    const t = Math.min(1, waveIndex / (cfg.levels.end > 0 ? cfg.levels.end : 50));
    const wave = createWave(this, cfg.difficulty.at(t));
    const { leaders, troopers } = this.waveCast(waveLevel);
    if (leaders.length === 0 && troopers.length === 0) return wave;
    const minions = cfg.minions.bt(t);
    if (leaders.length === 0) {
      this.shuffle(troopers);
      for (let i = 0; i < minions; i++) wave.entries.push({ dna: troopers[i % troopers.length] });
      return wave;
    }
    leaders.forEach((leader, index) => {
      this.shuffle(troopers);
      for (let i = 0; i < minions; i++) wave.entries.push({ dna: troopers[i % troopers.length] });
      for (let i = 0; i < 3; i++) wave.entries.push({ dna: null });
      wave.entries.push({ dna: leader });
      if (index < leaders.length - 1) for (let i = 0; i < 10; i++) wave.entries.push({ dna: null });
    });
    return wave;
  }

  /** WaveGenerator.b: Battle — level `levels.start`, a random difficulty and a random number of minions. */
  battleWave() {
    const cfg = this.config;
    const wave = createWave(this, cfg.difficulty.d(this.rng));
    const { leaders, troopers } = this.waveCast(cfg.levels.start);
    if (leaders.length === 0 && troopers.length === 0) return wave;
    const minions = cfg.minions.e(this.rng);
    if (leaders.length === 0) {
      this.shuffle(troopers);
      for (let i = 0; i < minions; i++) wave.entries.push({ dna: troopers[i % troopers.length] });
      return wave;
    }
    leaders.forEach((leader, index) => {
      this.shuffle(troopers);
      for (let i = 0; i < minions; i++) wave.entries.push({ dna: troopers[i % troopers.length] });
      for (let i = 0; i < 3; i++) wave.entries.push({ dna: null });
      wave.entries.push({ dna: leader });
      if (index < leaders.length - 1) for (let i = 0; i < 10; i++) wave.entries.push({ dna: null });
    });
    return wave;
  }

  /** World.p: a player starts the wave now. */
  startWaveNow() {
    this.state.nextWave = this.state.total;
    this.wave = this.makeWave();
    this.emit('waveStart', this.state.waveIndex, this.wave.entries.length);
    this.emit('objective', ON.WaveStart, 0); // WaveDispatcher.d 0x001e
  }

  /** World.t: on the one-second tick. */
  waveTick() {
    const s = this.state;
    const cfg = this.config;
    if (cfg.levels.end === 0) return;
    if (this.wave === null) {
      if (s.waveActive) this.wave = this.makeWave();
      else if (s.nextWave - s.total > 0) {
        this.armed = true;
        return;
      } else if (this.armed) this.wave = this.makeWave();
      else return;
      this.emit('waveStart', s.waveIndex, this.wave.entries.length);
      this.emit('objective', ON.WaveStart, 0);
    }
    this.armed = false;
    if (this.wave.entriesLeft()) {
      this.wave.spawn(s.total - s.nextWave);
      return;
    }
    if (s.waveActive) return; // the wave is not cleared while its enemies live
    this.wave = null;
    this.emit('waveEnd', s.waveIndex, s.waveIndex);
    this.emit('objective', s.waveIndex <= 0 ? ON.Completed : ON.WaveComplete, 0); // World.t 0x0061
    s.waveIndex++;
    // WorldState.r: the next wave, when the map schedules any
    if (cfg.waveCountdown.b <= 0 || cfg.levels.end <= 0) return;
    const value = cfg.waveCountdown.at(Math.min(1, s.waveIndex / cfg.levels.end));
    if (value > 0) s.nextWave = s.total + value;
  }

  // ───────────────────────────── bookkeeping ─────────────────────────────

  /** An event: `a` is the entity it happens to, `b` the other entity involved (or a record id). */
  emit(type, a, b) {
    this.events.push({ seq: this.eventSeq++, type, a, b, t: this.time });
    if (this.events.length > 20000) this.events.splice(0, 10000);
  }

  /** The hour of the day (0..23) the world clock shows. */
  get hour() {
    return Math.floor(((this.config.startTime + this.state.total) % 1440) / 60) % 24;
  }

  /** A digest of the whole state, to prove that two runs with the same seed are the same run. */
  digest() {
    let h = 0x811c9dc5;
    const mix = (v) => {
      const s = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(6)) : String(v);
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
      }
      h ^= 124;
      h = Math.imul(h, 0x01000193) >>> 0;
    };
    mix(this.time);
    mix(this.state.total);
    mix(this.state.waveIndex);
    mix(this.state.gameState);
    mix(this.wave ? this.wave.lastIndex : -1);
    for (const e of this.entities) {
      mix(e.id);
      mix(e.dna.dnaId);
      mix(e.x);
      mix(e.y);
      mix(e.health);
      mix(e.stamina);
      mix(e.dead);
      mix(e.path ? e.path.steps.length : -1);
    }
    return h >>> 0;
  }
}

/** Wave (Lp8/a;): the list of entries, the spawners, and one spawn per call. */
export function createWave(world, difficulty) {
  return {
    world,
    difficulty,
    entries: [],
    spawners: [],
    lastIndex: -1,
    /** Wave.e: are there entries left? */
    entriesLeft() {
      return this.lastIndex < this.entries.length;
    },
    /** Wave.f: the next spawner — the shuffled list of live spawners, taken one by one. */
    nextSpawner() {
      if (this.spawners.length === 0) {
        this.spawners = world.entities.filter((e) => e.canBeSeen() && e.dna.waveSpawner);
        world.shuffle(this.spawners);
      }
      return this.spawners.shift() ?? null;
    },
    /** Wave.c(time): at most one entry per second; a spawner is taken on every call. */
    spawn(time) {
      if (time < 0) return false;
      const spawner = this.nextSpawner();
      if (spawner === null) return false;
      const index = Math.floor(time);
      if (index === this.lastIndex) return false;
      this.lastIndex = index;
      if (index >= this.entries.length) return false;
      const dna = this.entries[index].dna;
      if (dna === null) return false;
      this.spawnAt(dna, spawner, shares(dna.group, GROUP.LEADER) ? 1 : this.difficulty);
      return true;
    },
    /** Wave.g: the spawn itself. */
    spawnAt(dna, spawner, difficulty) {
      const rng = world.rng;
      const e = world.create(dna, spawner.x + rng.g(-1, 1), spawner.y + rng.g(-1, 1));
      e.health = rng.i(rng.e(0.9, 1.1) * dna.maxHealth);
      e.stamina = dna.maxStamina;
      e.waveFlag = true;
      e.damageScale = 1 / difficulty;
      world.emit('spawn', e.id, dna.dnaId);
      return e;
    },
  };
}

/** The simulation of one map. See the Simulation class. */
export function createSimulation(sheets, mapKey, options = {}) {
  return new Simulation(sheets, mapKey, options);
}
