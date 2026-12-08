// Content tables for 孤岛守夜 v4: items, recipes, structures, harvestable nodes, creatures, the day cycle.
// `name` fields are ids into src/i18n.js (`item.<id>`, `struct.<id>`, `node.<id>`, `mob.<id>`); `applyNames()` there
// writes the text of the current language into them.
// Sprite names are atlas frame names (assets/atlas.json): `env/…` world nodes, `struct/…` buildings,
// `items/…` inventory icons, `tools/…` tools held in the hand, `chars/<name>/<clip>/d<dir>/f<frame>` characters.

export const DAY_LEN = 300; // seconds per full day
export const PHASES = [
  { id: 'day', name: 'Day', from: 0, to: 160 },
  { id: 'dusk', name: 'Dusk', from: 160, to: 230 },
  { id: 'night', name: 'Night', from: 230, to: 300 },
];
export const phaseAt = (t) => (t < 160 ? PHASES[0] : t < 230 ? PHASES[1] : PHASES[2]);

/** Tech tiers: a recipe needs the player to stand near a station of that tier (index into `tech.<n>`). */
export const TECH = ['hand', 'workbench', 'forge'];

/**
 * Items. `tool` items go in the hand; `food` items are eaten from the inventory; `place` items are structure kits;
 * `armor` items are worn automatically while they are in the bag.
 * tool: { kind: 'axe' | 'pick' | 'weapon' | 'light' | 'bow', speed = seconds per swing (or per shot), dur = uses (or
 *         seconds for a torch), dmg = damage, sprite = held sprite; a bow also has ammo = the item each shot spends
 *         and range = how far it reaches }
 * armor: { reduce = share of each blow it absorbs, dur = blows it takes }
 */
export const ITEMS = {
  twigs: { name: 'twigs', icon: 'items/twigs', stack: 20 },
  flint: { name: 'flint', icon: 'items/flint', stack: 20 },
  grass: { name: 'grass', icon: 'items/grass', stack: 20 },
  log: { name: 'log', icon: 'items/log', stack: 20 },
  rock: { name: 'rock', icon: 'items/rock', stack: 20 },
  clay: { name: 'clay', icon: 'items/clay', stack: 20 },
  ore: { name: 'ore', icon: 'items/ore', stack: 20 },
  berries: { name: 'berries', icon: 'items/berries', stack: 20, food: { hunger: 12, hp: 2 }, cook: 'berries_cooked' },
  berries_cooked: { name: 'berries_cooked', icon: 'items/berries_cooked', stack: 20, food: { hunger: 18, hp: 6 } },
  meat: { name: 'meat', icon: 'items/meat', stack: 20, food: { hunger: 10, hp: -5 }, cook: 'meat_cooked' },
  meat_cooked: { name: 'meat_cooked', icon: 'items/meat_cooked', stack: 20, food: { hunger: 20, hp: 4 } },
  raw_meat: { name: 'raw_meat', icon: 'items/raw_meat', stack: 20, food: { hunger: 8, hp: 0 }, cook: 'meat_cooked' },
  hide: { name: 'hide', icon: 'items/hide', stack: 20 },
  hide_armor: { name: 'hide_armor', icon: 'items/hide_armor', stack: 1, armor: { reduce: 0.3, dur: 24 } },
  bag: { name: 'bag', icon: 'items/bag', stack: 1, bag: 4 }, // used from the pack: it adds four slots
  corn: { name: 'corn', icon: 'items/corn', stack: 20, food: { hunger: 14, hp: 2 }, cook: 'corn_cooked' },
  corn_cooked: { name: 'corn_cooked', icon: 'items/corn_cooked', stack: 20, food: { hunger: 24, hp: 6 } },
  corn_seeds: { name: 'corn_seeds', icon: 'items/corn_seeds', stack: 40 },
  rope: { name: 'rope', icon: 'items/rope', stack: 20 },
  planks: { name: 'planks', icon: 'items/planks', stack: 20 },
  arrows: { name: 'arrows', icon: 'items/arrows', stack: 40 },
  axe: { name: 'axe', icon: 'items/axe', stack: 1, tool: { kind: 'axe', speed: 0.5, dur: 40, dmg: 10, sprite: 'tools/axe' } },
  pick: { name: 'pick', icon: 'items/pick', stack: 1, tool: { kind: 'pick', speed: 0.55, dur: 40, dmg: 8, sprite: 'tools/pick' } },
  spear: { name: 'spear', icon: 'items/spear', stack: 1, tool: { kind: 'weapon', speed: 0.42, dur: 60, dmg: 20, sprite: 'tools/spear' } },
  bow: { name: 'bow', icon: 'items/bow', stack: 1, tool: { kind: 'bow', speed: 0.8, dur: 80, dmg: 16, sprite: 'tools/bow', ammo: 'arrows', range: 420 } },
  rod: { name: 'rod', icon: 'items/rod', stack: 1, tool: { kind: 'rod', speed: 0.55, dur: 80, dmg: 5, sprite: 'tools/rod' } },
  // With the raft in hand the survivor never swims: the paddle is what is seen of it.
  raft: { name: 'raft', icon: 'items/raft', stack: 1, tool: { kind: 'raft', speed: 0.6, dur: 12, dmg: 4, sprite: 'tools/paddle' } },
  fish: { name: 'fish', icon: 'items/fish', stack: 20, food: { hunger: 8, hp: 0 }, cook: 'fish_cooked' },
  fish_cooked: { name: 'fish_cooked', icon: 'items/fish_cooked', stack: 20, food: { hunger: 26, hp: 8 } },
  torch: { name: 'torch', icon: 'items/torch', stack: 1, tool: { kind: 'light', speed: 0.45, dur: 60, dmg: 4, sprite: 'tools/torch', light: 200 } },
  axe_iron: { name: 'axe_iron', icon: 'items/axe_iron', stack: 1, tool: { kind: 'axe', speed: 0.34, dur: 80, dmg: 14, sprite: 'tools/axe_iron' } },
  pick_iron: { name: 'pick_iron', icon: 'items/pick_iron', stack: 1, tool: { kind: 'pick', speed: 0.38, dur: 80, dmg: 12, sprite: 'tools/pick_iron' } },
  campfire: { name: 'campfire', icon: 'struct/campfire#0', stack: 1, place: 'campfire' },
  firepit: { name: 'firepit', icon: 'struct/firepit#0', stack: 1, place: 'firepit' },
  chest: { name: 'chest', icon: 'struct/chest', stack: 1, place: 'chest' },
  science: { name: 'science', icon: 'struct/science', stack: 1, place: 'science' },
  workshop: { name: 'workshop', icon: 'struct/workshop', stack: 1, place: 'workshop' },
  wall: { name: 'wall', icon: 'struct/wall', stack: 1, place: 'wall' },
  fence: { name: 'fence', icon: 'struct/fence', stack: 1, place: 'fence' },
  door: { name: 'door', icon: 'struct/door_x', stack: 1, place: 'door' },
  floor: { name: 'floor', icon: 'struct/floor', stack: 1, place: 'floor' },
  path: { name: 'path', icon: 'struct/path', stack: 1, place: 'path' },
  bridge: { name: 'bridge', icon: 'struct/bridge', stack: 1, place: 'bridge' },
  tower_arrow: { name: 'tower_arrow', icon: 'struct/tower_arrow', stack: 1, place: 'tower_arrow' },
  tower_poison: { name: 'tower_poison', icon: 'struct/tower_poison', stack: 1, place: 'tower_poison' },
  tower_fire: { name: 'tower_fire', icon: 'struct/tower_fire', stack: 1, place: 'tower_fire' },
  tower_ice: { name: 'tower_ice', icon: 'struct/tower_ice', stack: 1, place: 'tower_ice' },
  ballista: { name: 'ballista', icon: 'struct/ballista', stack: 1, place: 'ballista' },
  catapult: { name: 'catapult', icon: 'struct/catapult', stack: 1, place: 'catapult' },
  trap: { name: 'trap', icon: 'struct/trap', stack: 1, place: 'trap' },
  farm_plot: { name: 'farm_plot', icon: 'struct/farm_plot', stack: 1, place: 'farm_plot' },
  shelter: { name: 'shelter', icon: 'struct/shelter', stack: 1, place: 'shelter' },
  // An upgrade kit is used by clicking the tower it is for: it takes that tower to its second level.
  up_tower_arrow: { name: 'up_tower_arrow', icon: 'struct/tower_arrow', stack: 1, upgrade: 'tower_arrow' },
  up_tower_poison: { name: 'up_tower_poison', icon: 'struct/tower_poison', stack: 1, upgrade: 'tower_poison' },
  up_ballista: { name: 'up_ballista', icon: 'struct/ballista', stack: 1, upgrade: 'ballista' },
  up_catapult: { name: 'up_catapult', icon: 'struct/catapult', stack: 1, upgrade: 'catapult' },
  up_tower_fire: { name: 'up_tower_fire', icon: 'struct/tower_fire', stack: 1, upgrade: 'tower_fire' },
  up_tower_ice: { name: 'up_tower_ice', icon: 'struct/tower_ice', stack: 1, upgrade: 'tower_ice' },
};

/** Categories of the crafting panel: [id, name]. */
export const RECIPE_CATS = [['tool', 'Tools'], ['survival', 'Survival'], ['fight', 'Defense'], ['build', 'Building'], ['upgrade', 'Upgrade']];

/** `out` = how many the craft yields; `cost` in items; `tech` = required tier (see TECH). */
export const RECIPES = [
  { id: 'axe', out: 1, cost: { twigs: 1, flint: 1 }, tech: 0, cat: 'tool' },
  { id: 'pick', out: 1, cost: { twigs: 2, flint: 2 }, tech: 0, cat: 'tool' },
  { id: 'torch', out: 1, cost: { twigs: 2, grass: 2 }, tech: 0, cat: 'tool' },
  { id: 'spear', out: 1, cost: { twigs: 2, flint: 1, grass: 2 }, tech: 0, cat: 'tool' },
  { id: 'bow', out: 1, cost: { twigs: 3, rope: 1 }, tech: 0, cat: 'tool' },
  { id: 'rod', out: 1, cost: { twigs: 3, rope: 1, flint: 1 }, tech: 0, cat: 'tool' },
  { id: 'raft', out: 1, cost: { log: 4, rope: 2 }, tech: 0, cat: 'tool' },
  { id: 'rope', out: 1, cost: { grass: 3 }, tech: 0, cat: 'tool' },
  { id: 'axe_iron', out: 1, cost: { twigs: 2, ore: 2, rope: 1 }, tech: 2, cat: 'tool' },
  { id: 'pick_iron', out: 1, cost: { twigs: 2, ore: 2, rope: 1 }, tech: 2, cat: 'tool' },
  { id: 'campfire', out: 1, cost: { log: 2, grass: 3 }, tech: 0, cat: 'survival' },
  { id: 'shelter', out: 1, cost: { grass: 6, twigs: 4, log: 2 }, tech: 0, cat: 'survival' },
  // `places`: making it starts placing it. A chest is always a container standing on the ground, never a thing in the pack.
  { id: 'chest', out: 1, cost: { log: 3, twigs: 2 }, tech: 0, cat: 'survival', places: 'chest' },
  { id: 'farm_plot', out: 1, cost: { grass: 2, twigs: 2 }, tech: 0, cat: 'survival' },
  { id: 'hide_armor', out: 1, cost: { hide: 3, rope: 1 }, tech: 0, cat: 'survival' },
  { id: 'bag', out: 1, cost: { hide: 2, rope: 1 }, tech: 0, cat: 'survival' },
  { id: 'firepit', out: 1, cost: { log: 2, rock: 6, clay: 2 }, tech: 1, cat: 'survival' },
  { id: 'planks', out: 2, cost: { log: 1 }, tech: 1, cat: 'survival' },
  { id: 'science', out: 1, cost: { log: 4, rock: 4, flint: 2 }, tech: 0, cat: 'build' },
  { id: 'workshop', out: 1, cost: { planks: 6, rock: 6, clay: 4 }, tech: 1, cat: 'build' },
  { id: 'wall', out: 1, cost: { rock: 1, twigs: 1 }, tech: 1, cat: 'build' },
  { id: 'fence', out: 1, cost: { twigs: 2 }, tech: 0, cat: 'build' },
  { id: 'path', out: 1, cost: { rock: 1 }, tech: 0, cat: 'build' },
  { id: 'door', out: 1, cost: { planks: 2, rope: 1 }, tech: 1, cat: 'build' },
  { id: 'floor', out: 1, cost: { planks: 1 }, tech: 1, cat: 'build' },
  { id: 'bridge', out: 1, cost: { planks: 2 }, tech: 1, cat: 'build' },
  { id: 'arrows', out: 2, cost: { twigs: 1, flint: 1 }, tech: 1, cat: 'fight' },
  { id: 'tower_arrow', out: 1, cost: { planks: 4, rock: 4, flint: 2, arrows: 4 }, tech: 1, cat: 'fight' },
  { id: 'trap', out: 1, cost: { planks: 2, flint: 1, rope: 1 }, tech: 1, cat: 'fight' },
  { id: 'tower_poison', out: 1, cost: { planks: 6, ore: 4, arrows: 8, meat: 3 }, tech: 2, cat: 'fight' },
  { id: 'ballista', out: 1, cost: { planks: 8, ore: 6, arrows: 10 }, tech: 2, cat: 'fight' },
  { id: 'catapult', out: 1, cost: { planks: 12, rock: 10, ore: 6 }, tech: 2, cat: 'fight' },
  // Fire arrows set what they hit alight; ice arrows slow it. Both towers are made at the forge.
  { id: 'tower_fire', out: 1, cost: { planks: 6, ore: 4, arrows: 6, log: 2 }, tech: 2, cat: 'fight' },
  { id: 'tower_ice', out: 1, cost: { planks: 6, rock: 8, ore: 2, clay: 2 }, tech: 2, cat: 'fight' },
  // Upgrade kits: click the tower with the kit in the pack.
  { id: 'up_tower_arrow', out: 1, cost: { planks: 4, ore: 2, arrows: 6 }, tech: 2, cat: 'upgrade' },
  { id: 'up_tower_poison', out: 1, cost: { planks: 4, ore: 3, meat: 2 }, tech: 2, cat: 'upgrade' },
  { id: 'up_ballista', out: 1, cost: { planks: 6, ore: 5 }, tech: 2, cat: 'upgrade' },
  { id: 'up_catapult', out: 1, cost: { planks: 6, ore: 5, rope: 2 }, tech: 2, cat: 'upgrade' },
  { id: 'up_tower_fire', out: 1, cost: { planks: 4, ore: 4, log: 2 }, tech: 2, cat: 'upgrade' },
  { id: 'up_tower_ice', out: 1, cost: { planks: 4, ore: 3, rock: 4 }, tech: 2, cat: 'upgrade' },
];

/** Fuel each item adds to a fire, in seconds of burn. */
export const FUEL = { log: 26, planks: 14, twigs: 8, grass: 6 };

/** Corn: seconds from planting to ripe, and the chance that pulling grass turns up a seed. */
export const CROP = { time: 75, seedChance: 0.12, drops: { corn: [2, 2], corn_seeds: [1, 2] } };

/**
 * The weather, decided at each dawn for the day that begins and lasting until the next. `clear` is the usual sky;
 * `rain` and `storm` are the wet kinds. `fuel` and `growth` multiply how fast a fire burns down and a crop grows,
 * `dim` is how far the sky is pulled down (0..1), `drops` the density of the rain and `wind` its slant. A storm adds
 * `bolt`: lightning that strikes open ground in view every `every` seconds, for `dmg` to whatever stands within
 * `radius` px of it.
 */
export const WEATHER = {
  odds: [['clear', 0.65], ['rain', 0.25], ['storm', 0.1]],
  clearDays: 2, // the first days are clear, so that a new run gets going
  kinds: {
    clear: { fuel: 1, growth: 1, dim: 0, drops: 0, wind: 0 },
    rain: { fuel: 2, growth: 2, dim: 0.4, drops: 1, wind: 0.3 },
    storm: { fuel: 2, growth: 2, dim: 0.7, drops: 1.9, wind: 0.55, bolt: { every: [8, 15], radius: 40, dmg: 40 } },
  },
};

/**
 * What a tower's second level does to each of its numbers (an upgrade kit is used on the tower).
 */
export const UPGRADE = { dmg: 1.6, range: 1.15, cd: 0.8, poison: 1.6, splash: 1.25, cap: 1.5, hp: 1.5 };
/**
 * Fishing. `range` = how far from the survivor the float can land; `wait` = seconds before a bite; `window` = how long
 * a bite can be answered; `cast` = seconds the float takes to fly out.
 */
export const FISHING = { range: 150, wait: [2.5, 6.5], window: 0.9, cast: 0.42 };
/**
 * Building pieces. An axe in the hand takes a piece back down when the pointer is held on it for `hold` seconds.
 * A door stands open for the survivor and the companions within `doorRange` px of it; a stone path is walked
 * `roadSpeed` times as fast as bare ground.
 */
export const PIECES = { hold: 0.45, doorRange: 34, roadSpeed: 1.2 };
/**
 * Crossing the sea. A raft carries the survivor over open water at `speed` times walking speed. A shark comes for a
 * swimmer who is `deep` tiles from anywhere to stand; it appears `spawn` px away, bites `first` seconds after it
 * appears and then every `every` seconds for `dmg`, lingers `linger` seconds where the swimmer left the water (where
 * it can be killed from the shore or a bridge), and swims off for `leave` seconds. `calm` seconds pass before the
 * next one. It never bites a rafter, and it is slower than a raft (0.9 of walking speed) and faster than
 * a swimmer (0.55).
 */
export const RAFT = { speed: 0.9 };
export const SHARK = { deep: 3, spawn: 240, speed: 150, reach: 30, first: 2.5, every: 2, dmg: 14, linger: 4, leave: 5, calm: 20, hp: 50, r: 13, scale: 1.25, drops: [['raw_meat', 2, 3, 1]] };
/** A creature alight from a fire tower loses this much health a second. */
export const SCORCH_DPS = 6;
/** A creature chilled by an ice tower moves at this share of its speed. */
export const CHILL_SLOW = 0.5;

/**
 * Structures. `fuel` = max seconds of burn; `ammo`/`cap` = loaded ammunition; `light` = radius in px when lit.
 * `sprite2` = the second level's sprite (after an upgrade kit); `scorch` / `chill` = seconds a hit sets the target
 * alight / slows it.
 * `sprite` has four flame frames (`#0`–`#3`) when `fire` is set, and `spriteOut` is the unlit state.
 * A `farm` plot holds one crop (`s.crop = { t }`, seconds grown). A `shelter` is where the survivor wakes after a fall.
 * A `piece` (wall, fence, door, floor, path, bridge) can be taken back down with an axe. A `bridge` stands on
 * water: the living walk across it, the dead do not.
 */
export const STRUCTURES = {
  campfire: { name: 'campfire', sprite: 'struct/campfire', spriteOut: 'struct/campfire_out', r: 13, hp: 30, solid: false, fuel: 100, light: 240, fire: true },
  firepit: { name: 'firepit', sprite: 'struct/firepit', spriteOut: 'struct/firepit_out', r: 16, hp: 60, solid: false, fuel: 170, light: 270, fire: true },
  science: { name: 'science', sprite: 'struct/science', r: 17, hp: 80, solid: true, tech: 1, station: 'workbench' },
  workshop: { name: 'workshop', sprite: 'struct/workshop', r: 24, hp: 140, solid: true, tech: 2, station: 'forge' },
  chest: { name: 'chest', sprite: 'struct/chest', spriteOpen: 'struct/chest_open', r: 12, hp: 60, solid: true, slots: 9 },
  wall: { name: 'wall', sprite: 'struct/wall', r: 12, hp: 150, solid: true, piece: true },
  // A fence is cheap and flimsy. A door is a wall the living walk through. A floor or a path is laid on the ground:
  // nothing stands on it, the dead do not break it, and a path is quicker to walk.
  fence: { name: 'fence', sprite: 'struct/fence', r: 12, hp: 70, solid: true, piece: true, fence: true },
  door: { name: 'door', sprite: 'struct/door', r: 12, hp: 120, solid: true, piece: true, door: true },
  floor: { name: 'floor', sprite: 'struct/floor', r: 16, hp: 40, solid: false, piece: true, floor: true },
  path: { name: 'path', sprite: 'struct/path', r: 16, hp: 60, solid: false, piece: true, floor: true, road: true },
  bridge: { name: 'bridge', sprite: 'struct/bridge', r: 16, hp: 60, solid: false, piece: true, floor: true, bridge: true },
  tower_arrow: { name: 'tower_arrow', sprite: 'struct/tower_arrow', sprite2: 'struct/tower_arrow2', r: 14, hp: 120, solid: true, range: 270, cd: 0.7, dmg: 12, ammo: 'arrows', cap: 40, light: 120, muzzle: 92 },
  tower_poison: { name: 'tower_poison', sprite: 'struct/tower_poison', sprite2: 'struct/tower_poison2', r: 14, hp: 120, solid: true, range: 280, cd: 0.8, dmg: 6, poison: 5, ammo: 'arrows', cap: 40, light: 120, muzzle: 92 },
  ballista: { name: 'ballista', sprite: 'struct/ballista', sprite2: 'struct/ballista2', r: 18, hp: 150, solid: true, range: 330, cd: 1.6, dmg: 12, volley: 3, ammo: 'arrows', cap: 60, light: 110, muzzle: 40 },
  catapult: { name: 'catapult', sprite: 'struct/catapult', sprite2: 'struct/catapult2', r: 20, hp: 170, solid: true, range: 400, cd: 3.2, dmg: 34, splash: 72, ammo: 'rock', cap: 20, light: 110, muzzle: 60 },
  tower_fire: { name: 'tower_fire', sprite: 'struct/tower_fire', sprite2: 'struct/tower_fire2', r: 14, hp: 130, solid: true, range: 260, cd: 1.1, dmg: 8, scorch: 3, ammo: 'arrows', cap: 40, light: 150, muzzle: 92 },
  tower_ice: { name: 'tower_ice', sprite: 'struct/tower_ice', sprite2: 'struct/tower_ice2', r: 14, hp: 130, solid: true, range: 260, cd: 0.9, dmg: 5, chill: 2.5, ammo: 'arrows', cap: 40, light: 130, muzzle: 92 },
  trap: { name: 'trap', sprite: 'struct/trap', r: 12, hp: 30, solid: false, trap: true, dmg: 14 },
  farm_plot: { name: 'farm_plot', sprite: 'struct/farm_plot', r: 16, hp: 40, solid: false, farm: true },
  shelter: { name: 'shelter', sprite: 'struct/shelter', r: 18, hp: 60, solid: true, shelter: true },
};

/**
 * Harvestable world nodes. `tool` = required tool kind; `time` = seconds per strike; `hp` = strikes before it is
 * depleted; `drops` = what each strike yields; `regrow` = days until it comes back; `empty` = sprite while depleted.
 */
export const NODE_TYPES = {
  tree_a: { name: 'tree_a', sprite: 'tree_a', r: 14, solid: true, tool: 'axe', time: 0.5, hp: 4, drops: { log: 1 }, empty: 'stump', regrow: 2, verb: 'chop' },
  tree_b: { name: 'tree_b', sprite: 'tree_b', r: 12, solid: true, tool: 'axe', time: 0.5, hp: 4, drops: { log: 1 }, empty: 'stump', regrow: 2, verb: 'chop' },
  palm: { name: 'palm', sprite: 'palm', r: 12, solid: true, tool: 'axe', time: 0.5, hp: 4, drops: { log: 1 }, empty: 'stump', regrow: 2, verb: 'chop' },
  tree_dead: { name: 'tree_dead', sprite: 'tree_dead', r: 11, solid: true, tool: 'axe', time: 0.5, hp: 2, drops: { log: 1 }, empty: 'stump', regrow: 0, verb: 'chop' },
  boulder: { name: 'boulder', sprite: 'boulder', r: 17, solid: true, tool: 'pick', time: 0.55, hp: 3, drops: { rock: 1 }, verb: 'mine' },
  ore: { name: 'ore', sprite: 'ore', r: 17, solid: true, tool: 'pick', time: 0.6, hp: 2, drops: { ore: 1 }, verb: 'mine' },
  grass: { name: 'grass', sprite: 'grass', r: 9, solid: false, pick: true, hp: 1, drops: { grass: 1 }, regrow: 2, verb: 'pull' },
  twigs: { name: 'twigs', sprite: 'twigs', r: 9, solid: false, pick: true, hp: 1, drops: { twigs: 1 }, regrow: 2, verb: 'snap' },
  flower: { name: 'flower', sprite: 'flower', r: 5, solid: false, decor: true },
  berry_bush: { name: 'berry_bush', sprite: 'berry_bush', empty: 'berry_bush_empty', r: 13, solid: true, pick: true, hp: 1, drops: { berries: 3 }, regrow: 3, verb: 'pick' },
  flint: { name: 'flint', sprite: 'flint', r: 7, solid: false, pick: true, hp: 1, drops: { flint: 1 }, verb: 'pick up' },
  clay: { name: 'clay', sprite: 'clay', r: 13, solid: false, pick: true, hp: 3, drops: { clay: 1 }, verb: 'dig' },
  reed: { name: 'reed', sprite: 'reed', r: 6, solid: false, decor: true },
  stump: { name: 'stump', sprite: 'stump', r: 10, solid: true, decor: true },
};

/** How many of each node a land tile of a biome gets (chance per tile, first match from a single roll). */
export const SCATTER = {
  1: [['palm', 0.03], ['flint', 0.035], ['clay', 0.02], ['twigs', 0.015]],
  2: [['grass', 0.07], ['twigs', 0.03], ['flower', 0.02], ['flint', 0.012], ['berry_bush', 0.01], ['tree_a', 0.008], ['tree_b', 0.005], ['boulder', 0.003]],
  3: [['tree_a', 0.13], ['tree_b', 0.11], ['twigs', 0.03], ['grass', 0.02], ['tree_dead', 0.015], ['flint', 0.012], ['boulder', 0.01], ['berry_bush', 0.01], ['flower', 0.008]],
  4: [['boulder', 0.06], ['flint', 0.03], ['ore', 0.018], ['tree_dead', 0.01], ['grass', 0.008]],
  5: [['reed', 0.08], ['clay', 0.05], ['twigs', 0.015], ['grass', 0.012]],
};

/**
 * Creatures. The first five are the undead that come out of the rifts at night and burn at dawn; the rest are
 * animals that live on the map by day.
 *   cd       seconds between its blows            scale   drawn size relative to a human
 *   aggro    how close the player must come before it attacks (0: only when hit)
 *   leash    how far from home it gives up the chase
 *   pack     others of its kind within this range join the chase when one is hit
 *   swimmer  speed multiplier in water (animals that do not swim stay on land)
 *   drops    [item, min, max, chance] left where it dies
 *   archer   { range, near, speed, windup }: it stops at `range` from the survivor and looses arrows (flying at
 *            `speed`, aimed at where the survivor stood, after a `windup`); closer than `near` it backs away
 *   leader   { aura, speed, dmg }: the dead within `aura` of it move and hit harder; it comes every fifth wave
 *   tame     a wild wolf that takes food from your hand and becomes a companion (`allySprite`: what it looks like then)
 *   ally     a castaway: found standing on the shore, a companion once fed
 */
export const MOBS = [
  { name: 'zombie', sprite: 'zombie', hp: 34, speed: 46, r: 10, dmg: 6, cd: 1.8, undead: true, drops: [['meat', 1, 1, 0.35]] },
  { name: 'zombie_runner', sprite: 'zombie_runner', hp: 18, speed: 88, r: 9, dmg: 4, cd: 1.8, undead: true, drops: [['meat', 1, 1, 0.25]] },
  { name: 'zombie_brute', sprite: 'zombie_brute', hp: 130, speed: 30, r: 16, dmg: 18, cd: 1.8, heavy: true, undead: true, drops: [['meat', 1, 1, 1]] },
  { name: 'zombie_archer', sprite: 'zombie_archer', hp: 24, speed: 52, r: 10, dmg: 7, cd: 2.6, undead: true, archer: { range: 250, near: 120, speed: 380, windup: 0.7 }, drops: [['arrows', 1, 3, 0.6], ['meat', 1, 1, 0.25]] },
  { name: 'zombie_leader', sprite: 'zombie_leader', hp: 420, speed: 34, r: 17, dmg: 22, cd: 2.0, scale: 1.15, undead: true, leader: { aura: 230, speed: 1.25, dmg: 1.2 }, drops: [['ore', 2, 3, 1], ['arrows', 4, 6, 1], ['meat', 2, 2, 1]] },
  // A guard wears plate: every blow that lands at once loses `armor` of its damage (never all of it), and it barely
  // staggers. Fire and poison eat through it all the same, because they work over time.
  { name: 'zombie_guard', sprite: 'zombie_guard', hp: 90, speed: 38, r: 12, dmg: 12, cd: 1.9, armor: 6, heavy: true, undead: true, drops: [['ore', 1, 2, 0.7], ['arrows', 1, 3, 0.5], ['meat', 1, 1, 0.5]] },
  // A mender keeps behind the others and heals the most wounded of the dead near it every `every` seconds.
  { name: 'zombie_healer', sprite: 'zombie_healer', hp: 40, speed: 44, r: 10, dmg: 5, cd: 2.4, undead: true, healer: { range: 170, near: 110, every: 3.2, heal: 14 }, drops: [['arrows', 2, 4, 0.8], ['meat', 1, 1, 0.4]] },
  // A wraith drifts straight at the survivor through walls, trees and rocks, and the cold of an ice tower does not slow it.
  { name: 'zombie_ghost', sprite: 'zombie_ghost', hp: 26, speed: 60, r: 10, dmg: 8, cd: 1.6, undead: true, ghost: true, drops: [['arrows', 1, 2, 0.5]] },
  { name: 'wolf', sprite: 'wolf', hp: 26, speed: 118, r: 9, dmg: 7, cd: 1.1, scale: 1, aggro: 250, leash: 520, pack: 300, tame: true, allySprite: 'wolf_ally', drops: [['raw_meat', 1, 1, 0.7]] },
  { name: 'boar', sprite: 'boar', hp: 70, speed: 150, r: 12, dmg: 13, cd: 1.5, scale: 1.05, aggro: 0, leash: 640, drops: [['raw_meat', 2, 3, 1], ['hide', 1, 1, 0.8]] },
  { name: 'crocodile', sprite: 'crocodile', hp: 110, speed: 62, r: 13, dmg: 16, cd: 1.9, scale: 1.15, aggro: 150, leash: 460, swimmer: 1.9, drops: [['raw_meat', 2, 2, 1], ['hide', 1, 2, 0.8]] },
  // A castaway waits on the shore to be found; fed, they become a companion who fights with a spear. `fallback` is the
  // character drawn while the atlas has no villager of its own.
  { name: 'villager', sprite: 'villager', fallback: 'survivor', hp: 70, speed: 150, r: 9, dmg: 12, cd: 1.0, ally: true, drops: [] },
];
export const UNDEAD = MOBS.findIndex((m) => !m.undead); // kinds below this index are the undead
// ───────────────────────── companions ─────────────────────────

/** What a wild wolf takes from your hand (it keeps its distance while you hold one of these). */
export const TAME_FOOD = ['raw_meat', 'meat'];
/** What a castaway takes before joining you. */
export const RECRUIT_FOOD = ['meat_cooked', 'corn_cooked', 'berries_cooked'];
/** How many castaways each map has. */
export const CASTAWAYS = 3;
/**
 * Companions: a tamed wolf or a castaway who has joined you. They fight what hunts you, and either follow at your
 * heel or stay where they are told to. One that is knocked out (a villager) comes round at dawn; a wolf is lost.
 * A wolf follows only while it is fed (as the original's tamed wolf, which goes to find food once its stamina is
 * low): it eats meat from your hand, or meat it finds on the ground. Nobody stands inside the survivor: a
 * companion steps out of his way, and he is never blocked by it.
 */
export const PALS = {
  max: 5, // companions in all
  maxWolves: 3, // …of which wolves
  guard: 240, // how far from itself a companion that follows goes to meet something hunting you or breaking the camp (six tiles: the camp, and what stands next to it)
  hold: 56, // how near it must come to a companion that stays before it strikes (it does not leave its post)
  follow: 120, // how near it comes before it stops: three tiles, as the original (a follower stops at half its range, and a wolf's is 6)
  lure: 200, // how near a companion must be for the dead to turn on it instead of the survivor
  catchUp: 480, // left this far behind (water, a thicket) and out of sight, it turns up beside the survivor
  regen: 1.5, // health a second, out of a fight, by day…
  regenNight: 0.4, // …and by night
  regenAfter: 5, // seconds without a blow before it starts to mend
  fedFor: 300, // how long a meal keeps a wolf fed: a day
  forage: 240, // how far a hungry wolf looks for meat lying on the ground
  gap: 8, // the room a companion keeps from the survivor when he walks into it
};
// ───────────────────────── waves, levels ─────────────────────────

/** How many of the dead a wave sends: 5 on the first night, 2 more each night, 36 at most. */
export const waveSize = (wave) => Math.min(36, 3 + 2 * wave);
/** The level of the dead in a wave: the wave's own number, up to 30. */
export const waveLevel = (wave) => Math.min(30, Math.max(1, wave));
export const mobHp = (level) => 1 + 0.08 * (level - 1);
export const mobDmg = (level) => 1 + 0.05 * (level - 1);
/** How many rifts open around the camp each night, and how far from it they may open (world px). */
export const RIFTS = 3;
export const RIFT_RANGE = [240, 360];
/** While there is a camp to besiege, two in every five of a wave go for its buildings instead of the survivor. */
export const SIEGE_EVERY = 5;
/** Every this many waves a leader comes out of the first rift. */
export const LEADER_EVERY = 5;

export const LEVEL_CAP = 30;
/** Experience needed to go from `level` to the next one. */
export const xpForLevel = (level) => 40 + 25 * (level - 1);
/** What each thing is worth in experience: a kill (scaled by the creature's level), and the other deeds. */
export const XP = { zombie: 12, zombie_runner: 10, zombie_brute: 40, zombie_archer: 16, zombie_leader: 150, zombie_guard: 30, zombie_healer: 24, zombie_ghost: 18, wolf: 10, boar: 18, crocodile: 28, shark: 30, craft: 3, build: 5, step: 10, tame: 20, recruit: 30, fish: 8 };
export const xpForKill = (sprite, level) => Math.round((XP[sprite] ?? 0) * (1 + 0.2 * (Math.max(1, level) - 1)));
export const xpForWave = (wave) => 30 + 10 * wave;
