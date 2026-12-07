// The campaign: five levels, one on each map. A level is a run with its own short chain of objectives, and its nights
// are counted from `base`, so that a later level meets bigger and tougher waves from its first night. Finishing a
// level unlocks the next one. A level run is not saved: it is one attempt, from the first morning to the last step.
// A step is one of the long chain's where it fits (`step('campfire')`), or one of them under another name and count.
import { OBJECTIVES } from './objectives.js';

const step = (id, change = {}) => ({ ...OBJECTIVES.find((o) => o.id === id), ...change });
const nights = (n) => step('night', { id: `nights${n}`, n });

// Each level is one of the maps with its own chain of steps, its own starting difficulty (`base`: the number of
// nights already behind the survivor, so that the first night of the last level is the fourth wave and its second
// night brings the leader) and, from the second one on, a starting kit: the tools and materials the steps need, so that a level is the job
// it names and not the whole climb from a bare beach again. What the kit leaves out is what the level is about.
export const LEVELS = [
  { id: 'isle', map: 'island', base: 0, kit: {}, steps: [step('campfire'), step('shelter'), step('shelterUp'), nights(3)] },
  { id: 'coast', map: 'archipelago', base: 0, kit: { axe: 1, spear: 1, torch: 1 }, steps: [step('rod'), step('fish', { id: 'fish2', n: 2 }), step('tame'), nights(4)] },
  // The kit has every material of the bench, the forge, the tower and its upgrade but the logs and the ore.
  { id: 'crag', map: 'highlands', base: 1, kit: { axe: 1, pick: 1, spear: 1, torch: 1, planks: 14, rock: 10, clay: 4, flint: 2, arrows: 10 }, steps: [{ id: 'ore', kind: 'have', item: 'ore', n: 4, icon: 'items/ore', node: ['ore'] }, step('towerUp'), step('upgrade'), nights(4)] },
  { id: 'mire', map: 'mire', base: 2, kit: { axe: 1, pick: 1, spear: 1, torch: 1, bow: 1, arrows: 24, farm_plot: 1, meat_cooked: 3 }, steps: [step('sow', { id: 'sow3', n: 3 }), step('recruit'), nights(5)] },
  { id: 'wood', map: 'woods', base: 3, kit: { axe: 1, pick: 1, spear: 1, torch: 1, bow: 1, arrows: 40, meat_cooked: 4 }, steps: [{ id: 'leader', kind: 'kill', mob: 'zombie_leader', n: 1, icon: 'chars/zombie_leader/walk/d0/f0' }, nights(5)] },
];
export const levelById = (id) => LEVELS.find((l) => l.id === id) ?? null;
export const levelIndex = (id) => LEVELS.findIndex((l) => l.id === id);
