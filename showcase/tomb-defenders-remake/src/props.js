// What a placed thing looks like in the remake: a shape name and one colour per layer of that shape.
//
// These are original low-poly stand-ins, chosen by what the record is (a wall, a tower, a tree…). The original's
// art is not used, and its `color` attribute is not applied here: what that tints in the original is not
// established, and most structures carry black.

export const PALETTE = {
  wood: 0x8a5a33,
  woodDark: 0x5c3d24,
  woodLight: 0xb98a55,
  leaf: 0x3f8f3a,
  stone: 0x8d9299,
  stoneDark: 0x5f646b,
  metal: 0x3d4148,
  fire: 0xf08a24,
  ember: 0xffc04d,
  ice: 0x9fd8f5,
  poison: 0x6cc24a,
  arrow: 0x9b2c2c,
  water: 0x3b82c4,
  portal: 0x7c4dff,
  straw: 0xd9b44a,
  skin: 0xe0b08a,
  gravel: 0x9a948a,
  monolith: 0x2b2f36,
};

/**
 * Each shape's layers, in order. A layer is [primitive, ...arguments]; shapes.js builds the geometry.
 *   box(w, h, d, base = 0, z = 0)   cyl(topRadius, bottomRadius, h, base = 0)   cone(radius, h, base = 0, sides = 14)
 *   ball(radius, squashY = 1, base = 0)   torus(ringRadius, tubeRadius)   capsule(radius, length)
 * Sizes are in tiles (one cell is 1 x 1); `base` is the height of the layer's lowest point.
 */
export const SHAPES = {
  wall: [['box', 0.96, 0.85, 0.4]],
  fence: [['box', 0.96, 0.55, 0.16]],
  door: [['box', 0.9, 1.1, 0.2]],
  crate: [['box', 0.6, 0.6, 0.6]],
  table: [['box', 0.9, 0.5, 0.6]],
  anvil: [['box', 0.6, 0.4, 0.36]],
  monolith: [['box', 0.5, 2.2, 0.35]],
  deck: [['box', 0.98, 0.1, 0.98]],
  stick: [['box', 0.5, 0.05, 0.06]],
  straw: [['box', 0.45, 0.06, 0.2]],
  gravel: [['cyl', 0.45, 0.45, 0.04]],
  pebble: [['ball', 0.14, 0.6]],
  sprout: [['ball', 0.16, 0.6]],
  boulder: [['ball', 0.42, 0.75]],
  tree: [['cyl', 0.08, 0.12, 0.9], ['ball', 0.42, 1.1, 0.9]],
  deadTree: [['cyl', 0.06, 0.12, 1.3]],
  torch: [['cyl', 0.04, 0.05, 0.7], ['ball', 0.09, 1, 0.76]],
  campfire: [['cyl', 0.36, 0.36, 0.08], ['cone', 0.26, 0.45, 0.06]],
  furnace: [['cyl', 0.36, 0.42, 0.9], ['box', 0.3, 0.25, 0.1, 0.2, 0.4]],
  shelter: [['box', 0.9, 0.5, 0.9], ['cone', 0.78, 0.55, 0.5, 4]],
  portal: [['torus', 0.36, 0.09]],
  spring: [['cyl', 0.42, 0.46, 0.18], ['cyl', 0.3, 0.3, 0.02, 0.18]],
  tower: [['cyl', 0.3, 0.38, 1.6], ['cone', 0.5, 0.6, 1.6]],
  // what the simulation makes while a battle runs: shots in flight, what the dead leave, what the ground grows
  arrow: [['box', 0.05, 0.05, 0.55, 0.5]],
  ball: [['ball', 0.13, 1, 0.45]],
  body: [['box', 0.34, 0.12, 0.8]],
  splat: [['cyl', 0.34, 0.34, 0.02]],
  gem: [['ball', 0.09, 1, 0.12]],
  plank: [['box', 0.5, 0.05, 0.14]],
  medicine: [['box', 0.18, 0.14, 0.18]],
  coconut: [['ball', 0.14, 0.9]],
  stone: [['ball', 0.17, 0.7]],
  bush: [['ball', 0.34, 0.7]],
  flower: [['cyl', 0.02, 0.02, 0.16], ['ball', 0.07, 0.8, 0.18]],
  palm: [['cyl', 0.06, 0.1, 1.2], ['ball', 0.4, 0.5, 1.15]],
  coral: [['cone', 0.16, 0.3]],
  fish: [['box', 0.34, 0.1, 0.12, 0.02]],
  crab: [['ball', 0.11, 0.6]],
  fin: [['cone', 0.1, 0.28]],
};

const ONE = {
  wall: PALETTE.stone,
  fence: PALETTE.wood,
  door: PALETTE.woodDark,
  crate: PALETTE.woodLight,
  table: PALETTE.wood,
  anvil: PALETTE.metal,
  monolith: PALETTE.monolith,
  deck: PALETTE.wood,
  stick: PALETTE.wood,
  straw: PALETTE.straw,
  gravel: PALETTE.gravel,
  pebble: PALETTE.stoneDark,
  sprout: PALETTE.leaf,
  boulder: PALETTE.stone,
  portal: PALETTE.portal,
};

/** record id -> shape, for every record the four maps place. */
const SHAPE_OF = {
  portal: 'portal', monolith: 'monolith', boulder: 'boulder', flint: 'pebble', stick: 'stick', straw: 'straw', vine: 'sprout',
  dead_tree: 'deadTree', vine_tree: 'tree', water_spring: 'spring', gravel: 'gravel', lighted_torch: 'torch',
  wood_fence: 'fence', corner_wood_fence: 'fence', stone_wall: 'wall', corner_stone_wall: 'wall', closed_door: 'door',
  crate: 'crate', wood_table: 'table', anvil: 'anvil', furnace: 'furnace', campfire: 'campfire', leaf_shelter: 'shelter', deck: 'deck',
  arrow_tower: 'tower', stone_arrow_tower: 'tower', fire_tower: 'tower', stone_fire_tower: 'tower', ice_tower: 'tower',
  stone_ice_tower: 'tower', poison_arrow_tower: 'tower', stone_poison_arrow_tower: 'tower',
  player_1: 'figure', player_2: 'figure', player_3: 'figure', player_4: 'figure', krafteer: 'figure', battle_krafteer: 'figure',
  enemy_soldier: 'figure', placed_undead: 'figure', placed_archer: 'figure',
  // the rest of the wave pool: the simulation spawns them at the portals
  enemy_soldier_equipped: 'figure', enemy_archer: 'figure', enemy_leader: 'figure', fire_enemy_leader: 'figure',
  ice_enemy_leader: 'figure', enemy_healer: 'figure', enemy_heavy: 'figure', spectre: 'figure', fire_golem: 'figure',
  enemy_boss: 'figure',
};

// Names the maps use that content.dl has no record for (check-data.mjs lists them); drawn as what they are.
const LOOSE = { CampFire: 'campfire', Castaway: 'figure', CastawayFollow: 'figure' };

const TEAM = { player_1: 0x2f6fd0, player_2: 0xd9534f, player_3: 0x3fa34d, player_4: 0xe0b23a };
const ENEMY = {
  enemy_soldier: 0x8c2f39, enemy_soldier_equipped: 0x5c2b33, enemy_archer: 0x7a3b2e, enemy_leader: 0x4a1f5c,
  fire_enemy_leader: 0xd9641e, ice_enemy_leader: 0x4f9bd6, enemy_healer: 0x3f8f5a, enemy_heavy: 0x3d4148,
  spectre: 0xb9c7d6, fire_golem: 0x9a4a1c, enemy_boss: 0x7a1020,
  placed_archer: 0x7a3b2e, placed_undead: 0x6f8f6a, krafteer: 0xe0a82e, battle_krafteer: 0xe0a82e, // gold: the one the enemies come for
};
/** The projectiles the records cast: record id -> [colour, shape]. */
const SHOT = {
  arrow: [PALETTE.arrow, 'arrow'], poison_arrow: [PALETTE.poison, 'arrow'], tower_arrow: [PALETTE.arrow, 'arrow'],
  tower_poison_arrow: [PALETTE.poison, 'arrow'], enemy_arrow: [0x2b2f36, 'arrow'], power_shot: [PALETTE.portal, 'arrow'],
  tower_iceball: [PALETTE.ice, 'ball'], iceball: [PALETTE.ice, 'ball'], tower_fireball: [PALETTE.fire, 'ball'],
  fireball: [PALETTE.fire, 'ball'], power_ball: [PALETTE.portal, 'ball'],
};
/** What the ground grows, what the sea grows, and what the dead leave: record id -> [shape, ...layer colours]. */
const GROWN = {
  stone: ['stone', PALETTE.stoneDark], bush: ['bush', PALETTE.leaf], flower: ['flower', PALETTE.leaf, 0xe86aa6],
  palmtree: ['palm', PALETTE.wood, PALETTE.leaf], young_palmtree: ['palm', PALETTE.woodLight, PALETTE.leaf],
  vine_tree_seed: ['sprout', PALETTE.leaf], coconut: ['coconut', PALETTE.woodDark], coral: ['coral', 0xe07a8f],
  fish: ['fish', 0x7fa6c9], shark: ['fin', 0x5f646b], crab: ['crab', 0xc8553d], baby_crab: ['crab', 0xe08a6a],
  dead_enemy_soldier: ['body', 0x4a1f24], dead_enemy_leader: ['body', 0x2f1738], blood_splatter: ['splat', 0x7a1f1f],
  dead_enemy_healer: ['body', 0x1f3a2a], dead_enemy_heavy: ['body', 0x23262b],
  medicine: ['medicine', 0x3fa34d], plank: ['plank', PALETTE.woodLight], power_gem: ['gem', PALETTE.portal],
  fire_gem: ['gem', PALETTE.fire], ice_gem: ['gem', PALETTE.ice],
};
const ELEMENT = { arrow: PALETTE.arrow, fire: PALETTE.fire, ice: PALETTE.ice, poison_arrow: PALETTE.poison };

/** The shape and the colour of each of its layers for a placed name, or null when nothing is drawn for it. */
export function lookOf(id) {
  if (SHOT[id]) return { shape: SHOT[id][1], colors: [SHOT[id][0]] };
  if (GROWN[id]) return { shape: GROWN[id][0], colors: GROWN[id].slice(1) };
  const shape = SHAPE_OF[id] ?? LOOSE[id];
  if (!shape) return null;
  switch (shape) {
    case 'tower': {
      const element = id.replace(/^stone_/, '').replace(/_tower$/, ''); // arrow, fire, ice, poison_arrow
      return ELEMENT[element] ? { shape, colors: [id.startsWith('stone_') ? PALETTE.stone : PALETTE.wood, ELEMENT[element]] } : null;
    }
    case 'figure': return { shape, colors: [TEAM[id] ?? ENEMY[id] ?? PALETTE.skin] };
    case 'tree': return { shape, colors: [PALETTE.wood, PALETTE.leaf] };
    case 'deadTree': return { shape, colors: [PALETTE.woodDark] };
    case 'torch': return { shape, colors: [PALETTE.wood, PALETTE.ember] };
    case 'campfire': return { shape, colors: [PALETTE.woodDark, PALETTE.fire] };
    case 'furnace': return { shape, colors: [PALETTE.stoneDark, PALETTE.ember] };
    case 'shelter': return { shape, colors: [PALETTE.wood, PALETTE.leaf] };
    case 'spring': return { shape, colors: [PALETTE.stone, PALETTE.water] };
    default: return { shape, colors: [ONE[shape]] };
  }
}
