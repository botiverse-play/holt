// The records of content.dl as the simulation reads them: every number the original's code takes off a record, with
// the original's default where a record leaves a field out. Nothing here is tuned.
//
// The bit tables and the defaults are from docs/original-behaviour.md ("Reading notes", §2–§5).

export const GROUP = {
  PLAYER: 1, MEAT: 2, VEGETABLE: 4, WOOD: 8, ROCK: 16, WATER: 32, CARNIVORE: 64, HERBIVORE: 128, FLESH: 256,
  METAL: 512, LEADER: 1024, HOME: 2048, STRUCTURE: 4096, ENEMY: 8192, FISH: 16384, FOOD: 32768, POWER: 65536,
  PORTAL: 131072, TARGET: 262144, VEGETATION: 524288, TRAP: 1048576, WAVE: 2097152, TEAM: 4194304, SPAWN: 8388608,
  BIRD: 16777216,
};
export const SURFACE = { water: 1, land: 2, sand: 4, sea: 8, ground: 16, field: 32 };
export const ACTION = {
  craft: 1, pick: 2, switch: 4, view: 8, rotate: 16, consume: 32, label: 64, drag: 128, apply: 256, link: 512,
  guard: 1024, enter: 2048, mount: 4096,
};
export const GAME_STATE = { winning: 1, losing: 2 };
export const SLOT = { head: -1, torso: -2, legs: -3, hand: -4, feet: -5, none: -128 };

const bits = (names, table, what) => {
  let mask = 0;
  for (const name of names ?? []) {
    if (!(name in table)) throw new Error(`unknown ${what} "${name}"`);
    mask |= table[name];
  }
  return mask;
};
const num = (v, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const flag = (v) => v === true;

/** A group filter (Lo7/j;): include / exclude masks and record ids. `empty` is its a(). */
export function makeFilter(spec) {
  const f = {
    include: bits(spec?.include, GROUP, 'group'),
    exclude: bits(spec?.exclude, GROUP, 'group'),
    includeDnas: spec?.includeDnas ?? [],
    excludeDnas: spec?.excludeDnas ?? [],
  };
  f.empty = f.include <= 0 && f.exclude <= 0 && f.includeDnas.length === 0 && f.excludeDnas.length === 0;
  return f;
}

/** Does `filter` accept a record? GroupBehavior.b: not excluded, and included by group or by record id. */
export function filterMatches(filter, dna) {
  if ((filter.exclude & dna.group) !== 0) return false;
  if (filter.excludeDnas.includes(dna.id)) return false;
  if ((filter.include & dna.group) !== 0) return true;
  return filter.includeDnas.includes(dna.id);
}

/** The mask test of Group.a(a, b): do they share a bit? */
export const shares = (a, b) => (a & b) !== 0;

/**
 * Every record of content.dl as a dna, keyed by record id, by the original's name and by its dnaId.
 * References between records (cast.dnas, filters, drop, split, morph, interval, generate, createWith) are resolved
 * to dnas here, so the simulation never looks at the sheet again.
 */
export function buildDnas(records) {
  const dnas = new Map();
  for (const record of records) dnas.set(record.id, makeDna(record));
  const byName = new Map([...dnas.values()].map((d) => [d.name, d]));
  const byDnaId = new Map([...dnas.values()].map((d) => [d.dnaId, d]));
  // A reference is a record id or — as the original's maps write it — the original's name of the record. The maps
  // also write "CampFire" where the record is named "Campfire", so names are matched without regard to case.
  const byLowerName = new Map([...byName].map(([name, d]) => [name.toLowerCase(), d]));
  const resolve = (id) => {
    const d = dnas.get(id) ?? byName.get(id) ?? byLowerName.get(String(id).toLowerCase());
    if (!d) throw new Error(`a record or a map refers to "${id}", which content.dl does not have`);
    return d;
  };
  const list = (ids) => (ids ?? []).map(resolve);
  for (const d of dnas.values()) {
    const r = d.record;
    d.chase = makeFilter(r.chase);
    d.evade = makeFilter(r.evade);
    d.follow = makeFilter(r.follow);
    d.consume = makeFilter(r.consume);
    d.cast = r.cast
      ? { dnas: list(r.cast.dnas), c: flag(r.cast.c), speed: num(r.cast.b), reach: num(r.cast.d) }
      : null;
    d.morph = r.morph ? { delay: num(r.morph.delay), dnas: list(r.morph.dnas), always: flag(r.morph.always) } : null;
    d.interval = r.interval ? { every: num(r.interval.b), radius: num(r.interval.c), dnas: list(r.interval.dnas) } : null;
    // Extract (Lo7/h;): what the tool brings up (a), how often in a hundred (b), and the terrain it works on (c)
    d.extract = r.extract ? { dnas: list(r.extract.dnas), chance: num(r.extract.chance), from: num(r.extract.from) } : null;
    d.generate = r.generate ? { every: num(r.generate.interval), dnas: list(r.generate.dnas) } : null;
    d.respawn = r.respawn ? list(r.respawn) : null;
    d.drop = (r.drop ?? []).map((e) => ({ item: resolve(e.item), chance: num(e.chance), radius: num(e.radius), always: flag(e.always) }));
    d.split = r.split
      ? {
          dropItemsChance: num(r.split.dropItemsChance),
          radius: num(r.split.radius),
          pieces: (r.split.pieces ?? []).map((p) => ({ count: num(p.count), item: resolve(p.item) })),
        }
      : null;
    // createWith on a record is a list of record ids; on a map's add entry it is "count name" pairs (World.f).
    d.createWith = list(r.createWith);
    d.splash = r.splash ? resolve(r.splash) : null;
    d.switchTo = r.switch ? resolve(r.switch) : null;
    d.morphConsumerTo = r.morphConsumerTo ? resolve(r.morphConsumerTo) : null;
    // recipe: [[{ count, item }…]…] — a count of 0 is a tool or the station itself
    d.recipe = (r.recipe ?? []).map((pairs) => pairs.map((p) => ({ count: num(p.count), dna: resolve(p.item) })));
    d.fx = r.fx ?? [];
  }
  /** The record a name or an id means, or null when the content sheet has none. */
  const find = (id) => dnas.get(id) ?? byName.get(id) ?? byLowerName.get(String(id).toLowerCase()) ?? null;
  return { dnas, byName, byDnaId, get: (id) => resolve(id), find };
}

function makeDna(record) {
  const d = {
    id: record.id,
    name: record.name,
    dnaId: record.dnaId,
    record,
    group: bits(record.group, GROUP, 'group'),
    modify: bits(record.modify, GROUP, 'group'),
    surface: bits(record.surface, SURFACE, 'surface'),
    mobility: bits(record.mobility, SURFACE, 'mobility'),
    actions: bits(record.actions, ACTION, 'action'),
    gameState: bits(record.gameState ? [record.gameState] : [], GAME_STATE, 'game state'),
    equip: record.equip ? (SLOT[record.equip] ?? 0) : 0,
    targeting: record.targeting === 'best' ? 1 : 0,
    pathfindMode: record.pathfindMode === 'smart' ? 1 : 0,
    speed: num(record.speed),
    range: num(record.range),
    actionRange: num(record.actionRange),
    rate: num(record.rate),
    pathfindRange: num(record.pathfindRange),
    fly: num(record.fly),
    maxHealth: num(record.maxHealth),
    maxStamina: num(record.maxStamina),
    density: num(record.density),
    height: num(record.height),
    terrainLevel: num(record.terrainLevel),
    temperature: num(record.temperature),
    modifyHealth: num(record.modifyHealth),
    modifyStamina: num(record.modifyStamina),
    modifyInfection: num(record.modifyInfection),
    modifyTemperature: num(record.modifyTemperature),
    modifyRange: num(record.modifyRange),
    modifyBack: flag(record.modifyBack),
    modifyExplode: flag(record.modifyExplode),
    modifyCounter: num(record.modifyCounter),
    counterMode: num(record.counterMode),
    countdown: num(record.countdown),
    resistDamage: num(record.resistDamage),
    resistHeat: num(record.resistHeat),
    resistCold: num(record.resistCold),
    resistInfection: num(record.resistInfection),
    healHealth: num(record.healHealth),
    healStamina: num(record.healStamina),
    healInfection: num(record.healInfection),
    starve: flag(record.starve),
    level: num(record.level),
    expire: num(record.expire),
    populationRatio: num(record.populationRatio),
    waveSpawner: flag(record.waveSpawner),
    always: record.visibility === 'always', // Dna.u == 1: never asleep, wherever the players are
    activeHours: record.activeHours ?? null,
    container: record.container ? { size: num(record.container.size), stash: flag(record.container.stash) } : null,
    sprite: record.sprite ?? null,
    flags: record.flags ?? [],
    savable: (record.flags ?? []).includes('savable'), // DnaFlags.a: bit 4
    selectable: (record.flags ?? []).includes('selectable'), // DnaFlags.b: bit 1
    stack: num(record.stack, 1),
    instantCraft: flag(record.instantCraft),
    recipePriority: num(record.recipePriority),
  };
  return d;
}

/**
 * "count name" pairs as a map's add entry writes createWith ("1 NPCBow"): [{ count, dna }].
 * World.f reads the list two shorts at a time, count first.
 */
export function parseCreateWith(text, byName) {
  const parts = String(text).trim().split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const dna = byName.get(parts[i + 1]);
    if (!dna) throw new Error(`createWith names "${parts[i + 1]}", which content.dl does not have`);
    out.push({ count: Number(parts[i]), dna });
  }
  return out;
}
