// What a person can do with the player: the commands the page sends, the actions an entity offers, and the
// recipes a station (or the player) lists. Nothing here decides anything the simulation does not already
// decide: every command starts one of the original's tasks (src/sim/tasks.js).
//
// The action list follows PlayerAction.x and PlayerAction.e, the recipe list RecipeHolder.a and PlayerAction.y
// (docs/original-behaviour.md, "What a tap does").
import { ACTION, GROUP, SLOT } from './dna.js';
import {
  ApplyTask,
  CraftTask,
  DragTask,
  DropTask,
  EatTask,
  EquipTask,
  ExtractTask,
  LinkTask,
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

/**
 * InputActions.a (Lr6/j;): the tool a tap on bare ground selects — the item of the player's hand, when its record
 * has `extract` and the terrain at the point (Terrain.a: the coordinates cut to integers) is the one it works on.
 */
export function toolFor(player, x, y) {
  const tool = player?.container?.first(-4);
  const extract = tool?.dna.extract;
  if (!extract) return null;
  const terrain = player.world.terrainAt(Math.trunc(x), Math.trunc(y));
  return terrain && terrain.dnaId === extract.from ? tool : null;
}

/** Not in the remake yet: the page shows these actions and refuses them. */
const TODO = new Set(['enter', 'mount', 'label']);

/**
 * PlayerAction.x (Ls6/o;): the actions the player may take on an entity, in the original's order —
 * [{ id, label, itemId?, recipe?, todo? }]. The first one is what a double tap does (InputActions.d).
 * `crafting` is the id of the entity whose craft window is open (Ld6/a;->D), or −1.
 *
 *   0x0029  the target is what my ModifyTask is on (CharState.q) → Cancel, and nothing else
 *   0x003a  craft: at most two recipes → one action each; more → Craft (the window)
 *   0x006f  the craft window is this entity's, or the entity is myself → nothing more
 *   0x0098  pick · equip (a record with an equipment slot) · view · link · guard · enter · mount · switch · rotate ·
 *           drag · label, each by its bit of `actions`
 *   0x0137  consume → Consume, and no modifiers; else PlayerAction.e (modifiersFor)
 *   0x007b  the entity is the item of my hand and its record extracts → Extract, and nothing else
 * Not here: Enter alone while I am inside the target (0x0016: nothing can be entered in the remake).
 */
export function actionsFor(player, entity, { crafting = -1 } = {}) {
  const out = [];
  if (!player?.dna || !entity?.dna) return out;
  const dna = entity.dna;
  if (player.task instanceof ModifyTask && player.task.target?.id === entity.id) return [{ id: 'cancel', label: '停手' }];
  if (has(dna, 'craft')) {
    const recipes = recipeHolders(player, entity);
    if (recipes.length <= 2) for (const recipe of recipes) out.push({ id: 'recipe', label: recipe.product.name, recipe });
    else out.push({ id: 'craft', label: '合成' });
  }
  if (crafting === entity.id || entity.id === player.id) return out;
  // 0x007b: the tool of my hand that extracts, selected by a tap on its ground → Extract, and nothing else
  if (entity.dna.extract && player.container?.first(-4) === entity) {
    out.push({ id: 'extract', label: '采集' });
    return out;
  }
  const bit = (id, label) => {
    if (has(dna, id)) out.push(TODO.has(id) ? { id, label, todo: true } : { id, label });
  };
  bit('pick', '拾取');
  if (dna.equip < 0) out.push({ id: 'equip', label: '装备' });
  bit('view', '查看');
  // LinkAction.l (Ls6/k;): the same action, drawn as "let go" on what is linked to me
  if (has(dna, 'link')) out.push({ id: 'link', label: entity.linkOwner === player.id ? '解散' : '同行' });
  if (has(dna, 'guard') && entity.linkMode !== 2) out.push({ id: 'guard', label: '驻守' }); // 0x00d1: not on what already guards
  bit('enter', '进入');
  bit('mount', '骑乘');
  if (has(dna, 'switch')) out.push({ id: 'switch', label: dna.switchTo?.name ?? '开关' });
  bit('rotate', '旋转');
  bit('drag', '拖动');
  bit('label', '命名');
  if (has(dna, 'consume')) out.push({ id: 'consume', label: '吃' });
  else modifiersFor(player, entity, out);
  return out;
}

/**
 * What an action sends (Ls6/*;->k): the command for it, or null for the ones that are a state of the page — the
 * craft window, a drag that waits for its place — and for what the remake does not have.
 *   CancelAction act −1 · RecipeAction.E message 23: one of it, at the entity's own cell (a recipe that cannot be
 *   made sends nothing) · ViewAction · ModifyAction message 29: the modifier and the target · ApplyAction message
 *   31 · EquipAction message 24 and ConsumeAction act 32, with the entity itself · PickAction act 2 · switch, rotate
 */
export function messageFor(action, e, point = null) {
  switch (action.id) {
    case 'extract': // ExtractAction.k (Ls6/h;): message 28 — the tool, and the point the action was given
      return point ? { type: 'extract', itemId: e.id, x: point.x, y: point.y } : null;
    case 'cancel':
      return { type: 'cancel' };
    case 'recipe': {
      const r = action.recipe;
      return r.craftable > 0 ? { type: 'craft', stationId: e.id, productId: r.product.dnaId, recipeIndex: r.index, count: 1, pick: has(r.product, 'pick'), x: e.cellX, y: e.cellY } : null;
    }
    case 'view':
      return { type: 'view', containerId: e.id };
    case 'modify':
    case 'apply':
      return { type: action.id, itemId: action.itemId, entityId: e.id };
    case 'equip':
    case 'consume':
      return { type: action.id, itemId: e.id };
    case 'pick':
    case 'switch':
    case 'rotate':
    case 'link': // LinkAction.k: act 512
    case 'guard': // GuardAction (Ls6/i;): act 1024
      return { type: action.id, entityId: e.id };
    default:
      return null;
  }
}

/**
 * PlayerAction.e: what I can use on the target — ModifyAction (Ls6/l;) and ApplyAction (Ls6/a;).
 *   0x0000  the item in my hand, when it acts on the target (Entity.u)
 *   0x0028  of the rest of my container (not the hand's item, nor one of the hand's record): an item with the
 *           `apply` action whose modify mask meets the target's group is an Apply; one that acts on the target is a
 *           Modify of priority |modifyHealth| — a heal when modifyHealth > 0, else a blow
 *   0x0094  the first Apply found
 *   0x00a1  a target of the PLAYER group: the strongest heal, and only when it is hurt (health < maxHealth); nothing else
 *   0x00c9  any other target: the strongest blow, then my bare hands when they act on it
 */
function modifiersFor(player, target, out) {
  const modify = (item, power) => ({ id: 'modify', label: item.dna.name, itemId: item.id, power, cast: !!item.dna.cast });
  const hand = player.container?.first(SLOT.hand) ?? null;
  if (hand && canModify(hand, target)) out.push(modify(hand, 0));
  const applies = [];
  const heals = [];
  const blows = [];
  for (const item of player.container?.all() ?? []) {
    if (item === hand || (hand && item.dna === hand.dna)) continue;
    if (has(item.dna, 'apply') && (target.dna.group & item.dna.modify) !== 0) applies.push({ id: 'apply', label: item.dna.name, itemId: item.id });
    else if (canModify(item, target)) (item.dna.modifyHealth > 0 ? heals : blows).push(modify(item, Math.abs(item.dna.modifyHealth)));
  }
  const strongest = (list) => list.reduce((best, a) => (a.power > best.power ? a : best)); // Collections.sort is stable: the first of the strongest
  if (applies.length > 0) out.push(applies[0]);
  if ((target.dna.group & GROUP.PLAYER) !== 0) {
    if (target.health < target.dna.maxHealth && heals.length > 0) out.push(strongest(heals));
    return;
  }
  if (blows.length > 0) out.push(strongest(blows));
  if (canModify(player, target)) out.push(modify(player, 0));
}

/**
 * Entity.u (Lp6/a;), the client's test: does that modifier act on the target? Its modify mask meets the target's
 * group; an item sitting in a backpack slot needs an equipment slot of its own (0x0010); what heals does not act
 * on a target at full health (0x0039). (Records with `cast` ammunition — 0x001f — are tested by their owner's
 * container in the original; the remake leaves that to the task, which says "no arrows".)
 */
function canModify(modifier, target) {
  if ((modifier.dna.modify & target.dna.group) === 0) return false;
  if (modifier.sitting && modifier.dna.equip === 0) return false;
  if (modifier.dna.modifyHealth > 0 && target.health >= target.dna.maxHealth) return false;
  return true;
}

/**
 * The recipes the player sees for an entity: every recipe of every record that the entity's record takes part
 * in (as the station), or — for the player itself — every recipe no ingredient of which is itself a station.
 * [{ product, index, recipe: [{ count, dna }], craftable, morph, station }], one per product (the one that
 * can be made most often), by recipePriority and then by name.
 */
export function recipesFor(player, entity) {
  const best = new Map();
  for (const holder of recipeHolders(player, entity)) {
    const previous = best.get(holder.product.dnaId);
    if (!previous || holder.craftable > previous.craftable) best.set(holder.product.dnaId, holder);
  }
  return [...best.values()].sort((a, b) => a.product.recipePriority - b.product.recipePriority || a.product.name.localeCompare(b.product.name));
}

/** RecipeHolder.a: every recipe the entity takes part in, one holder per recipe, in the order of the records. */
export function recipeHolders(player, entity) {
  if (!player?.container || !entity?.valid()) return [];
  if (entity.id !== player.id && !has(entity.dna, 'craft')) return [];
  const have = new Map();
  for (const item of player.container.all()) have.set(item.dna.dnaId, (have.get(item.dna.dnaId) ?? 0) + 1);
  have.set(entity.dna.dnaId, (have.get(entity.dna.dnaId) ?? 0) + 1); // the entity itself counts
  const out = [];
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
      craftable = Math.max(0, craftable); // -1: nothing to count and no tool — nothing that can be made
      out.push({ product, index, recipe, craftable, morph, station: stationMatch });
    });
  }
  return out;
}

/**
 * One command for the player. Returns { ok, reason } — `reason` is what the page says when it is refused.
 *   move { x, y } · steer { x, y } · stop · cancel · attack { entityId } · modify { itemId, entityId } · pick { entityId } · equip { itemId, slot? } · unequip { itemId } ·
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
  if (message.type !== 'steer') player.steer = null;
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
    case 'steer': { // JoyPad.y: a push one way, until the next one; (0, 0) lets go
      const length = Math.hypot(message.x, message.y);
      if (!(length > 0.01)) {
        player.steer = null;
        return { ok: true };
      }
      if (player.respawnHold > 0) return { ok: false, reason: 'refused' };
      if (!player.steer) {
        player.task = null;
        player.viewing = -1;
        player.endReach();
      }
      player.steer = { x: message.x / length, y: message.y / length };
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
    case 'modify': {
      // ModifyDispatcher.d (Lj8/n;): the same modifier on the same target as the task that is running changes nothing
      const running = player.task;
      if (running instanceof ModifyTask && running.target?.id === message.entityId && running.modifier?.id === message.itemId) return { ok: true };
      return begin(new ModifyTask(), { targetId: message.entityId, modifierId: message.itemId });
    }
    case 'cancel': // CancelAction (Ls6/b;): act −1
      player.task = null;
      player.endReach();
      return { ok: true };
    case 'pick':
      return begin(new PickTask(), { itemId: message.entityId });
    case 'equip': {
      const item = entity(message.itemId);
      if (!item) return { ok: false, reason: 'gone' };
      // EquipAction (Ls6/g;) names the slot: −4 from a slot of the backpack or onto the hand, a slot of the backpack
      // (≥ 0) to take the item off into; an action on a thing of the world equips it where its record says
      return begin(new EquipTask(), { itemId: item.id, slot: message.slot ?? item.dna.equip });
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
    case 'extract':
      return begin(new ExtractTask(), { itemId: message.itemId, x: message.x, y: message.y });
    case 'link': // ActDispatcher.d: acts 512 and 1024 both start a LinkTask
    case 'guard':
      return begin(new LinkTask(), { entityId: message.entityId, act: ACTION[message.type] });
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
