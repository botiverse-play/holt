// What a person can do with the player: the commands the page sends, the actions an entity offers, and the
// recipes a station (or the player) lists. Nothing here decides anything the simulation does not already
// decide: every command starts one of the original's tasks (src/sim/tasks.js).
//
// The action list is the remake's reading of PlayerAction.x, which was not read off the bytecode: an entity
// offers what its record's `actions` name, plus an attack when the player's weapon acts on its group. The
// recipe list follows RecipeHolder.a and PlayerAction.y (research/krafteers/dump/play/RecipeHolder.a.txt).
import { ACTION } from './dna.js';
import {
  ApplyTask,
  CraftTask,
  DragTask,
  DropTask,
  EatTask,
  EquipTask,
  ModifyTask,
  PickTask,
  RotateTask,
  SwitchTask,
  TransferTask,
  ViewTask,
} from './tasks.js';

const has = (dna, action) => (dna.actions & ACTION[action]) !== 0;

/**
 * The actions the player may take on an entity, in the order the page shows them:
 * [{ id, label, cast? }]. `cast` tells a shooting attack from a striking one.
 */
/**
 * May a tap take that entity? EntityPicker.b (Lr6/b;) with Entity.O (Lp6/a;): not the player's own, active, with a
 * record, not in a container; its record is selectable, and it has health — or can be saved (a krafteer who is down).
 */
export function tappable(player, e) {
  return e !== player && e.active && !e.removed && e.dna !== null && e.parent < 0 && e.dna.selectable && (e.health > 0 || e.dna.savable);
}

export function actionsFor(player, entity) {
  if (!player?.valid() || !entity?.valid()) return [];
  const dna = entity.dna;
  if (entity.id === player.id) return [{ id: 'craft', label: '合成' }, { id: 'view', label: '背包' }];
  const out = [];
  const weapon = player.weaponFor(entity);
  if (weapon.actsOn(entity)) out.push({ id: 'attack', label: weapon.dna.cast ? '射击' : '攻击', cast: !!weapon.dna.cast });
  if (has(dna, 'pick') && !entity.inContainer) out.push({ id: 'pick', label: '拾取' });
  if (has(dna, 'craft')) out.push({ id: 'craft', label: '合成' });
  if (has(dna, 'view') || entity.container) out.push({ id: 'view', label: '查看' });
  if (has(dna, 'switch') && dna.switchTo) out.push({ id: 'switch', label: dna.switchTo.name });
  if (has(dna, 'rotate')) out.push({ id: 'rotate', label: '旋转' });
  if (has(dna, 'drag') && !entity.inContainer) out.push({ id: 'drag', label: '拖动' });
  return out;
}

/** The actions an item in the player's backpack offers. */
export function itemActionsFor(player, item) {
  if (!item || item.parent !== player.id) return [];
  const out = [];
  if (item.equipped) out.push({ id: 'unequip', label: '卸下' });
  else if (item.dna.equip !== 0) out.push({ id: 'equip', label: '装备' });
  if (has(item.dna, 'consume')) out.push({ id: 'consume', label: '吃' });
  if (has(item.dna, 'apply')) out.push({ id: 'apply', label: '使用' });
  out.push({ id: 'drop', label: '丢弃' });
  return out;
}

/**
 * The recipes the player sees for an entity: every recipe of every record that the entity's record takes part
 * in (as the station), or — for the player itself — every recipe no ingredient of which is itself a station.
 * [{ product, index, recipe: [{ count, dna }], craftable, morph, station }], one per product (the one that
 * can be made most often), by recipePriority and then by name.
 */
export function recipesFor(player, entity) {
  if (!player?.container || !entity?.valid()) return [];
  if (entity.id !== player.id && !has(entity.dna, 'craft')) return [];
  const have = new Map();
  for (const item of player.container.all()) have.set(item.dna.dnaId, (have.get(item.dna.dnaId) ?? 0) + 1);
  have.set(entity.dna.dnaId, (have.get(entity.dna.dnaId) ?? 0) + 1); // the entity itself counts
  const best = new Map();
  for (const product of player.world.registry.dnas.values()) {
    if (!product.recipe) continue;
    product.recipe.forEach((recipe, index) => {
      let stationMatch = false;
      let morph = false;
      let hasCraft = false;
      let craftable = -1;
      let onlyTools = false;
      for (const { count, dna } of recipe) {
        if (dna.dnaId === entity.dna.dnaId) {
          stationMatch = true;
          morph = count > 0;
        }
        if (has(dna, 'craft')) hasCraft = true;
        const held = have.get(dna.dnaId) ?? 0;
        if (count > 0) {
          if (held < count) craftable = 0;
          else craftable = craftable === -1 ? Math.floor(held / count) : Math.min(craftable, Math.floor(held / count));
        } else if (held > 0) onlyTools = true;
      }
      if (craftable === -1 && onlyTools) craftable = 1;
      if (!(stationMatch || (entity.id === player.id && !hasCraft))) return;
      const previous = best.get(product.dnaId);
      craftable = Math.max(0, craftable); // -1: nothing to count and no tool — nothing that can be made
      if (!previous || craftable > previous.craftable) best.set(product.dnaId, { product, index, recipe, craftable, morph, station: stationMatch });
    });
  }
  return [...best.values()].sort((a, b) => a.product.recipePriority - b.product.recipePriority || a.product.name.localeCompare(b.product.name));
}

/**
 * One command for the player. Returns { ok, reason } — `reason` is what the page says when it is refused.
 *   move { x, y } · stop · attack { entityId } · pick { entityId } · equip / unequip { itemId } ·
 *   consume { itemId } · apply { itemId, entityId } · drop { slot, count?, x, y, holderId? } ·
 *   drag { entityId, x, y } · switch / rotate { entityId } · view { containerId } ·
 *   transfer { sourceId, slot, count?, targetId?, targetSlot? } ·
 *   craft { stationId, productId, recipeIndex, count?, pick?, x?, y? } ·
 *   respawn (only while down)
 */
export function command(player, message) {
  if (!player || player.removed || !player.active) return { ok: false, reason: 'dead' };
  if (message.type === 'respawn') {
    // ActDispatcher act −5 → m0(false). The original runs it whenever it is sent; its page only offers it to
    // a player who is down (the "You are injured!" dialog), and so does this one.
    if (!player.down) return { ok: false, reason: 'refused' };
    player.die();
    return { ok: true };
  }
  if (player.dead) return { ok: false, reason: 'dead' };
  const world = player.world;
  const entity = (id) => world.entity(id);
  const begin = (task, msg) => {
    const had = player.task;
    player.begin(task, msg);
    if (player.task === had && player.task === task) return { ok: false, reason: 'refused' };
    if (player.task === task) return { ok: true };
    return { ok: false, reason: 'refused', event: world.events[world.events.length - 1]?.type };
  };
  switch (message.type) {
    case 'move': {
      if (player.respawnHold > 0) return { ok: false, reason: 'refused' }; // Entity.J: none for a second after a respawn
      player.task = null;
      player.viewing = -1;
      // InputActions.c (Lr6/j;): the tap's point, rounded, is where the player walks — the cell itself, the one
      // beside the player too. (A reach stops as soon as the goal is within the action range, a cell short.)
      player.endReach();
      const gx = Math.round(message.x);
      const gy = Math.round(message.y);
      if (!player.cellReachable(gx, gy)) return { ok: false, reason: 'refused' };
      const walked = gx === player.cellX && gy === player.cellY ? true : world.paths.walk(player, player.cellX, player.cellY, gx, gy, player.dna.pathfindRange, player.dna.pathfindMode === 1);
      if (walked && world.grid.walkable(player.dna, gx, gy)) player.moveGoal = { x: gx, y: gy };
      return { ok: true };
    }
    case 'stop':
      player.task = null;
      player.endReach();
      return { ok: true };
    case 'attack': {
      const target = entity(message.entityId);
      if (!target?.valid()) return { ok: false, reason: 'gone' };
      return begin(new ModifyTask(), { targetId: target.id, modifierId: player.weaponFor(target).id });
    }
    case 'pick':
      return begin(new PickTask(), { itemId: message.entityId });
    case 'equip': {
      const item = entity(message.itemId);
      if (!item) return { ok: false, reason: 'gone' };
      return begin(new EquipTask(), { itemId: item.id, slot: item.dna.equip });
    }
    case 'unequip':
      return begin(new EquipTask(), { itemId: message.itemId, slot: -128 });
    case 'consume':
      return begin(new EatTask(), { itemId: message.itemId });
    case 'apply':
      return begin(new ApplyTask(), { itemId: message.itemId, entityId: message.entityId });
    case 'drop':
      return begin(new DropTask(), { slot: message.slot, count: message.count, x: message.x, y: message.y, holderId: message.holderId });
    case 'drag':
      return begin(new DragTask(), { entityId: message.entityId, x: message.x, y: message.y });
    case 'switch':
      return begin(new SwitchTask(), { entityId: message.entityId });
    case 'rotate':
      return begin(new RotateTask(), { entityId: message.entityId });
    case 'view':
      return begin(new ViewTask(), { containerId: message.containerId });
    case 'transfer':
      return begin(new TransferTask(), { sourceId: message.sourceId, slot: message.slot, count: message.count, targetId: message.targetId, targetSlot: message.targetSlot });
    case 'craft':
      return begin(new CraftTask(), {
        stationId: message.stationId,
        productId: message.productId,
        recipeIndex: message.recipeIndex,
        count: message.count,
        pick: message.pick,
        x: message.x ?? player.x,
        y: message.y ?? player.y,
        flags: message.flags,
      });
    default:
      return { ok: false, reason: 'unknown' };
  }
}
