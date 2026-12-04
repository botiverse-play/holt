// Content tables for 孤岛守夜 v4: items, recipes, structures, harvestable nodes, creatures, the day cycle.
// Sprite names are atlas frame names (assets/atlas.json): `env/…` world nodes, `struct/…` buildings,
// `items/…` inventory icons, `tools/…` tools held in the hand, `chars/<name>/<clip>/d<dir>/f<frame>` characters.

export const DAY_LEN = 300; // seconds per full day
export const PHASES = [
  { id: 'day', name: '白天', from: 0, to: 160 },
  { id: 'dusk', name: '黄昏', from: 160, to: 230 },
  { id: 'night', name: '黑夜', from: 230, to: 300 },
];
export const phaseAt = (t) => (t < 160 ? PHASES[0] : t < 230 ? PHASES[1] : PHASES[2]);

/** Tech tiers: a recipe needs the player to stand near a station of that tier. */
export const TECH = ['徒手', '工作台', '铁匠炉'];

/**
 * Items. `tool` items go in the hand; `food` items are eaten from the inventory; `place` items are structure kits.
 * tool: { kind: 'axe' | 'pick' | 'weapon' | 'light', speed = seconds per swing, dur = uses (or seconds for a torch),
 *         dmg = melee damage, sprite = held sprite }
 */
export const ITEMS = {
  twigs: { name: '树枝', icon: 'items/twigs', stack: 20 },
  flint: { name: '燧石', icon: 'items/flint', stack: 20 },
  grass: { name: '草', icon: 'items/grass', stack: 20 },
  log: { name: '木材', icon: 'items/log', stack: 20 },
  rock: { name: '石块', icon: 'items/rock', stack: 20 },
  clay: { name: '黏土', icon: 'items/clay', stack: 20 },
  ore: { name: '铁矿', icon: 'items/ore', stack: 20 },
  berries: { name: '浆果', icon: 'items/berries', stack: 20, food: { hunger: 12, hp: 2 }, cook: 'berries_cooked' },
  berries_cooked: { name: '烤浆果', icon: 'items/berries_cooked', stack: 20, food: { hunger: 18, hp: 6 } },
  meat: { name: '腐肉', icon: 'items/meat', stack: 20, food: { hunger: 10, hp: -5 }, cook: 'meat_cooked' },
  meat_cooked: { name: '烤肉', icon: 'items/meat_cooked', stack: 20, food: { hunger: 20, hp: 4 } },
  rope: { name: '绳子', icon: 'items/rope', stack: 20 },
  planks: { name: '木板', icon: 'items/planks', stack: 20 },
  arrows: { name: '箭矢', icon: 'items/arrows', stack: 40 },
  axe: { name: '石斧', icon: 'items/axe', stack: 1, tool: { kind: 'axe', speed: 0.5, dur: 40, dmg: 10, sprite: 'tools/axe' } },
  pick: { name: '石镐', icon: 'items/pick', stack: 1, tool: { kind: 'pick', speed: 0.55, dur: 40, dmg: 8, sprite: 'tools/pick' } },
  spear: { name: '长矛', icon: 'items/spear', stack: 1, tool: { kind: 'weapon', speed: 0.42, dur: 60, dmg: 20, sprite: 'tools/spear' } },
  torch: { name: '火炬', icon: 'items/torch', stack: 1, tool: { kind: 'light', speed: 0.45, dur: 60, dmg: 4, sprite: 'tools/torch', light: 200 } },
  axe_iron: { name: '铁斧', icon: 'items/axe_iron', stack: 1, tool: { kind: 'axe', speed: 0.34, dur: 80, dmg: 14, sprite: 'tools/axe_iron' } },
  pick_iron: { name: '铁镐', icon: 'items/pick_iron', stack: 1, tool: { kind: 'pick', speed: 0.38, dur: 80, dmg: 12, sprite: 'tools/pick_iron' } },
  campfire: { name: '篝火', icon: 'struct/campfire#0', stack: 1, place: 'campfire' },
  firepit: { name: '石头营火', icon: 'struct/firepit#0', stack: 1, place: 'firepit' },
  chest: { name: '箱子', icon: 'struct/chest', stack: 1, place: 'chest' },
  science: { name: '工作台', icon: 'struct/science', stack: 1, place: 'science' },
  workshop: { name: '铁匠炉', icon: 'struct/workshop', stack: 1, place: 'workshop' },
  wall: { name: '围墙', icon: 'struct/wall', stack: 1, place: 'wall' },
  tower_arrow: { name: '箭塔', icon: 'struct/tower_arrow', stack: 1, place: 'tower_arrow' },
  tower_poison: { name: '毒箭塔', icon: 'struct/tower_poison', stack: 1, place: 'tower_poison' },
  ballista: { name: '连弩', icon: 'struct/ballista', stack: 1, place: 'ballista' },
  catapult: { name: '投石机', icon: 'struct/catapult', stack: 1, place: 'catapult' },
  trap: { name: '尖刺陷阱', icon: 'struct/trap', stack: 1, place: 'trap' },
};

export const RECIPE_CATS = [['tool', '工具'], ['survival', '生存'], ['fight', '战斗'], ['build', '建筑']];

/** `out` = how many the craft yields; `cost` in items; `tech` = required tier (see TECH). */
export const RECIPES = [
  { id: 'axe', out: 1, cost: { twigs: 1, flint: 1 }, tech: 0, cat: 'tool' },
  { id: 'pick', out: 1, cost: { twigs: 2, flint: 2 }, tech: 0, cat: 'tool' },
  { id: 'torch', out: 1, cost: { twigs: 2, grass: 2 }, tech: 0, cat: 'tool' },
  { id: 'spear', out: 1, cost: { twigs: 2, flint: 1, grass: 2 }, tech: 0, cat: 'tool' },
  { id: 'rope', out: 1, cost: { grass: 3 }, tech: 0, cat: 'tool' },
  { id: 'axe_iron', out: 1, cost: { twigs: 2, ore: 2, rope: 1 }, tech: 2, cat: 'tool' },
  { id: 'pick_iron', out: 1, cost: { twigs: 2, ore: 2, rope: 1 }, tech: 2, cat: 'tool' },
  { id: 'campfire', out: 1, cost: { log: 2, grass: 3 }, tech: 0, cat: 'survival' },
  { id: 'chest', out: 1, cost: { log: 3, twigs: 2 }, tech: 0, cat: 'survival' },
  { id: 'firepit', out: 1, cost: { log: 2, rock: 6, clay: 2 }, tech: 1, cat: 'survival' },
  { id: 'planks', out: 2, cost: { log: 1 }, tech: 1, cat: 'survival' },
  { id: 'science', out: 1, cost: { log: 4, rock: 4, flint: 2 }, tech: 0, cat: 'build' },
  { id: 'workshop', out: 1, cost: { planks: 6, rock: 6, clay: 4 }, tech: 1, cat: 'build' },
  { id: 'wall', out: 1, cost: { rock: 1, twigs: 1 }, tech: 1, cat: 'build' },
  { id: 'arrows', out: 2, cost: { twigs: 1, flint: 1 }, tech: 1, cat: 'fight' },
  { id: 'tower_arrow', out: 1, cost: { planks: 4, rock: 4, flint: 2, arrows: 4 }, tech: 1, cat: 'fight' },
  { id: 'trap', out: 1, cost: { planks: 2, flint: 1, rope: 1 }, tech: 1, cat: 'fight' },
  { id: 'tower_poison', out: 1, cost: { planks: 6, ore: 4, arrows: 8, meat: 3 }, tech: 2, cat: 'fight' },
  { id: 'ballista', out: 1, cost: { planks: 8, ore: 6, arrows: 10 }, tech: 2, cat: 'fight' },
  { id: 'catapult', out: 1, cost: { planks: 12, rock: 10, ore: 6 }, tech: 2, cat: 'fight' },
];

/** Fuel each item adds to a fire, in seconds of burn. */
export const FUEL = { log: 26, planks: 14, twigs: 8, grass: 6 };

/**
 * Structures. `fuel` = max seconds of burn; `ammo`/`cap` = loaded ammunition; `light` = radius in px when lit.
 * `sprite` has four flame frames (`#0`–`#3`) when `fire` is set, and `spriteOut` is the unlit state.
 */
export const STRUCTURES = {
  campfire: { name: '篝火', sprite: 'struct/campfire', spriteOut: 'struct/campfire_out', r: 13, hp: 30, solid: false, fuel: 100, light: 240, fire: true },
  firepit: { name: '石头营火', sprite: 'struct/firepit', spriteOut: 'struct/firepit_out', r: 16, hp: 60, solid: false, fuel: 170, light: 270, fire: true },
  science: { name: '工作台', sprite: 'struct/science', r: 17, hp: 80, solid: true, tech: 1, station: 'workbench' },
  workshop: { name: '铁匠炉', sprite: 'struct/workshop', r: 24, hp: 140, solid: true, tech: 2, station: 'forge' },
  chest: { name: '箱子', sprite: 'struct/chest', spriteOpen: 'struct/chest_open', r: 12, hp: 60, solid: true, slots: 9 },
  wall: { name: '围墙', sprite: 'struct/wall', r: 12, hp: 150, solid: true },
  tower_arrow: { name: '箭塔', sprite: 'struct/tower_arrow', r: 14, hp: 120, solid: true, range: 270, cd: 0.7, dmg: 12, ammo: 'arrows', cap: 40, light: 120, muzzle: 92 },
  tower_poison: { name: '毒箭塔', sprite: 'struct/tower_poison', r: 14, hp: 120, solid: true, range: 280, cd: 0.8, dmg: 6, poison: 5, ammo: 'arrows', cap: 40, light: 120, muzzle: 92 },
  ballista: { name: '连弩', sprite: 'struct/ballista', r: 18, hp: 150, solid: true, range: 330, cd: 1.6, dmg: 12, volley: 3, ammo: 'arrows', cap: 60, light: 110, muzzle: 40 },
  catapult: { name: '投石机', sprite: 'struct/catapult', r: 20, hp: 170, solid: true, range: 400, cd: 3.2, dmg: 34, splash: 72, ammo: 'rock', cap: 20, light: 110, muzzle: 60 },
  trap: { name: '尖刺陷阱', sprite: 'struct/trap', r: 12, hp: 30, solid: false, trap: true, dmg: 14 },
};

/**
 * Harvestable world nodes. `tool` = required tool kind; `time` = seconds per strike; `hp` = strikes before it is
 * depleted; `drops` = what each strike yields; `regrow` = days until it comes back; `empty` = sprite while depleted.
 */
export const NODE_TYPES = {
  tree_a: { name: '树', sprite: 'tree_a', r: 14, solid: true, tool: 'axe', time: 0.5, hp: 4, drops: { log: 1 }, empty: 'stump', regrow: 2, verb: '砍' },
  tree_b: { name: '针叶树', sprite: 'tree_b', r: 12, solid: true, tool: 'axe', time: 0.5, hp: 4, drops: { log: 1 }, empty: 'stump', regrow: 2, verb: '砍' },
  palm: { name: '椰子树', sprite: 'palm', r: 12, solid: true, tool: 'axe', time: 0.5, hp: 4, drops: { log: 1 }, empty: 'stump', regrow: 2, verb: '砍' },
  tree_dead: { name: '枯树', sprite: 'tree_dead', r: 11, solid: true, tool: 'axe', time: 0.5, hp: 2, drops: { log: 1 }, empty: 'stump', regrow: 0, verb: '砍' },
  boulder: { name: '巨石', sprite: 'boulder', r: 17, solid: true, tool: 'pick', time: 0.55, hp: 3, drops: { rock: 1 }, verb: '采' },
  ore: { name: '矿脉', sprite: 'ore', r: 17, solid: true, tool: 'pick', time: 0.6, hp: 2, drops: { ore: 1 }, verb: '采' },
  grass: { name: '草丛', sprite: 'grass', r: 9, solid: false, pick: true, hp: 1, drops: { grass: 1 }, regrow: 2, verb: '拔' },
  twigs: { name: '树枝丛', sprite: 'twigs', r: 9, solid: false, pick: true, hp: 1, drops: { twigs: 1 }, regrow: 2, verb: '折' },
  flower: { name: '花', sprite: 'flower', r: 5, solid: false, decor: true },
  berry_bush: { name: '浆果丛', sprite: 'berry_bush', empty: 'berry_bush_empty', r: 13, solid: true, pick: true, hp: 1, drops: { berries: 3 }, regrow: 3, verb: '摘' },
  flint: { name: '燧石', sprite: 'flint', r: 7, solid: false, pick: true, hp: 1, drops: { flint: 1 }, verb: '捡' },
  clay: { name: '黏土坑', sprite: 'clay', r: 13, solid: false, pick: true, hp: 3, drops: { clay: 1 }, verb: '挖' },
  reed: { name: '芦苇', sprite: 'reed', r: 6, solid: false, decor: true },
  stump: { name: '树桩', sprite: 'stump', r: 10, solid: true, decor: true },
};

/** How many of each node a land tile of a biome gets (chance per tile, first match from a single roll). */
export const SCATTER = {
  1: [['palm', 0.03], ['flint', 0.035], ['clay', 0.02], ['twigs', 0.015]],
  2: [['grass', 0.07], ['twigs', 0.03], ['flower', 0.02], ['flint', 0.012], ['berry_bush', 0.01], ['tree_a', 0.008], ['tree_b', 0.005], ['boulder', 0.003]],
  3: [['tree_a', 0.075], ['tree_b', 0.065], ['twigs', 0.03], ['grass', 0.02], ['tree_dead', 0.01], ['flint', 0.012], ['boulder', 0.01], ['berry_bush', 0.01], ['flower', 0.008]],
  4: [['boulder', 0.04], ['flint', 0.022], ['ore', 0.012], ['tree_dead', 0.008], ['grass', 0.006]],
  5: [['reed', 0.08], ['clay', 0.05], ['twigs', 0.015], ['grass', 0.012]],
};

/** Night creatures. `drop` = chance of leaving meat. */
export const ZOMBIES = [
  { name: '僵尸', sprite: 'zombie', hp: 34, speed: 46, r: 10, dmg: 6 },
  { name: '疾行僵尸', sprite: 'zombie_runner', hp: 18, speed: 88, r: 9, dmg: 4 },
  { name: '巨尸', sprite: 'zombie_brute', hp: 130, speed: 30, r: 16, dmg: 18 },
];
export const zombiesForNight = (day) => Math.min(60, 1 + day * 2);
