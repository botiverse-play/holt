// The guided chain of objectives: plain data, plus the few pure helpers that run it. The texts live in i18n.js
// under `obj.<id>` (what to do) and `obj.<id>.story` (one line that says why).
import { MOBS } from './data.js';

/**
 * `kind` says what counts toward a step:
 *   have   the pack holds `n` of `item`         craft  `n` of `item` were crafted
 *   build  `n` of `item` were placed            eat    `n` of `item` were eaten
 *   cook   `n` of `item` came off the fire      plant  `n` seeds were sown
 *   kill   `n` creatures of `mob` died          wave   `n` nights were survived
 *   shoot  `n` arrows were loosed               upgrade `n` towers were taken to their second level
 *   tame   `n` wild wolves were fed                 recruit `n` castaways were brought along
 *   fish   `n` fish were caught
 *   end    nothing: the chain is over
 * `node` lists the world nodes to point at while the step is current, `drop` a ground item, `station` a building.
 */
export const OBJECTIVES = [
  { id: 'twigs', kind: 'have', item: 'twigs', n: 3, icon: 'items/twigs', node: ['twigs'] },
  { id: 'flint', kind: 'have', item: 'flint', n: 2, icon: 'items/flint', node: ['flint'] },
  { id: 'grass', kind: 'have', item: 'grass', n: 3, icon: 'items/grass', node: ['grass'] },
  { id: 'axe', kind: 'craft', item: 'axe', n: 1, icon: 'items/axe' },
  { id: 'log', kind: 'have', item: 'log', n: 2, icon: 'items/log', node: ['tree_a', 'tree_b', 'palm', 'tree_dead'] },
  { id: 'campfire', kind: 'craft', item: 'campfire', n: 1, icon: 'struct/campfire#0' },
  { id: 'light', kind: 'build', item: 'campfire', n: 1, icon: 'struct/campfire#0' },
  { id: 'shelter', kind: 'craft', item: 'shelter', n: 1, icon: 'struct/shelter' },
  { id: 'shelterUp', kind: 'build', item: 'shelter', n: 1, icon: 'struct/shelter' },
  { id: 'torch', kind: 'craft', item: 'torch', n: 1, icon: 'items/torch' },
  { id: 'berries', kind: 'have', item: 'berries', n: 3, icon: 'items/berries', node: ['berry_bush'] },
  { id: 'eat', kind: 'eat', item: 'berries', n: 1, icon: 'items/berries' },
  { id: 'pick', kind: 'craft', item: 'pick', n: 1, icon: 'items/pick' },
  { id: 'rock', kind: 'have', item: 'rock', n: 3, icon: 'items/rock', node: ['boulder'] },
  { id: 'spear', kind: 'craft', item: 'spear', n: 1, icon: 'items/spear' },
  { id: 'hunt', kind: 'kill', mob: 'animal', n: 1, icon: 'items/raw_meat' },
  { id: 'meat', kind: 'have', item: 'raw_meat', n: 1, icon: 'items/raw_meat', drop: 'raw_meat' },
  { id: 'cook', kind: 'cook', item: 'meat_cooked', n: 1, icon: 'items/meat_cooked', station: 'fire' },
  { id: 'feast', kind: 'eat', item: 'meat_cooked', n: 1, icon: 'items/meat_cooked' },
  { id: 'chest', kind: 'craft', item: 'chest', n: 1, icon: 'struct/chest' },
  { id: 'stash', kind: 'build', item: 'chest', n: 1, icon: 'struct/chest' },
  { id: 'bench', kind: 'craft', item: 'science', n: 1, icon: 'struct/science' },
  { id: 'benchUp', kind: 'build', item: 'science', n: 1, icon: 'struct/science' },
  { id: 'clay', kind: 'have', item: 'clay', n: 3, icon: 'items/clay', node: ['clay'] },
  { id: 'planks', kind: 'craft', item: 'planks', n: 6, icon: 'items/planks' },
  { id: 'forge', kind: 'craft', item: 'workshop', n: 1, icon: 'struct/workshop' },
  { id: 'forgeUp', kind: 'build', item: 'workshop', n: 1, icon: 'struct/workshop' },
  { id: 'arrows', kind: 'craft', item: 'arrows', n: 4, icon: 'items/arrows' },
  { id: 'tower', kind: 'craft', item: 'tower_arrow', n: 1, icon: 'struct/tower_arrow' },
  { id: 'towerUp', kind: 'build', item: 'tower_arrow', n: 1, icon: 'struct/tower_arrow' },
  { id: 'walls', kind: 'craft', item: 'wall', n: 4, icon: 'struct/wall' },
  { id: 'wallsUp', kind: 'build', item: 'wall', n: 4, icon: 'struct/wall' },
  { id: 'night', kind: 'wave', n: 1, icon: 'items/torch' },
  { id: 'farm', kind: 'craft', item: 'farm_plot', n: 1, icon: 'struct/farm_plot' },
  { id: 'farmUp', kind: 'build', item: 'farm_plot', n: 1, icon: 'struct/farm_plot' },
  { id: 'sow', kind: 'plant', n: 1, icon: 'items/corn_seeds', station: 'farm' },
  { id: 'bow', kind: 'craft', item: 'bow', n: 1, icon: 'items/bow' },
  { id: 'shoot', kind: 'shoot', n: 3, icon: 'items/arrow' },
  { id: 'upgrade', kind: 'upgrade', n: 1, icon: 'struct/tower_arrow' },
  { id: 'tame', kind: 'tame', n: 1, icon: 'items/raw_meat' },
  { id: 'recruit', kind: 'recruit', n: 1, icon: 'items/meat_cooked' },
  { id: 'rod', kind: 'craft', item: 'rod', n: 1, icon: 'items/rod' },
  { id: 'fish', kind: 'fish', item: 'fish', n: 1, icon: 'items/fish' },
  { id: 'hold', kind: 'end', icon: 'struct/wall' },
];

/** Which world nodes give an item, so that a missing ingredient can be pointed at too. */
export const YIELD = {
  twigs: ['twigs'],
  flint: ['flint'],
  grass: ['grass'],
  log: ['tree_a', 'tree_b', 'palm', 'tree_dead'],
  planks: ['tree_a', 'tree_b', 'palm', 'tree_dead'],
  rock: ['boulder'],
  clay: ['clay'],
  ore: ['ore'],
  rope: ['grass'],
};

/** How many of a step's thing are needed. */
export const need = (o) => o.n ?? 1;

/** Does something that happened (`kind`, about `id`) count toward objective `o`? */
export function counts(o, kind, id) {
  if (o.kind !== kind) return false;
  if (kind === 'kill') return o.mob === 'animal' ? !MOBS.find((m) => m.sprite === id)?.undead : o.mob === id;
  if (kind === 'wave' || kind === 'plant' || kind === 'shoot' || kind === 'upgrade' || kind === 'tame' || kind === 'recruit' || kind === 'fish') return true;
  return o.item === id;
}
