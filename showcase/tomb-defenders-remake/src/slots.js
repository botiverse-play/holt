// What a tap or a drag on a slot of a container does, as the original has it (docs/original-behaviour.md, "The
// slots of the backpack"). Nothing here knows the page: the page (src/play.js) and the tools give it what a slot
// holds, so both run the same rules. Every function returns the command to send (src/sim/player.js), or null.
//
//   InventoryButton (Ly6/s;)       a slot: taps add up (one more item each) and act when no tap has come for
//                                  0.5 s — at once (0.01 s) when the tap asks for the last item of the slot; a long
//                                  press makes the next drag carry the whole slot instead of one item
//   Hud$e.a (Ly6/r$e;)             what the taps on a slot of the backpack do
//   Hud$f.a (Ly6/r$f;)             what the taps on a slot of the container that is open do
//   Hud$c.l (Ly6/r$c;)             a tap on the slot of the hand
//   InventoryButton.n / .h         something dragged onto a slot
//   EquippedItemButton (Ly6/n;)    something dragged onto the slot of the hand
//   DropPanel.h (Ly6/k;)           something dragged out into the world
import { ACTION, SLOT } from './sim/dna.js';

export const TAP_WAIT = 0.5; // InventoryButton$a.h: more of the slot is left to ask for
export const TAP_LAST = 0.01; // …or none is

/** EntityContainer.r (Lp7/d;), Hud$e.b: is that an entity whose record's container is a stash? */
export const isStash = (e) => !!e?.dna?.container?.stash;

/** Does the record equip to the hand, as the original tests it: (equip & −4) == −4, so any slot from −1 to −4. */
const handy = (dna) => (dna.equip & SLOT.hand) === SLOT.hand;

/**
 * Hud$e.a: `taps` taps on a slot of the player's backpack; `viewed` is the entity whose window is open, or null.
 *   0x000c  a stash is open → Transfer: `taps` of the slot into it, wherever they fit (slot −1)
 *   0x002e  the record equips ((equip & −4) == −4) → Equip to the hand (EquipAction(item, −4))
 *   0x003f  it can be consumed (actions & 32) → Consume
 *   0x0056  else the whole slot is dropped where the player stands (Entity.w(x, y, count of the slot, slot))
 */
export function bagTap(player, slot, taps, viewed = null) {
  const item = player?.container?.first(slot);
  if (!item?.valid()) return null;
  if (isStash(viewed)) return { type: 'transfer', sourceId: player.id, slot, count: taps, targetId: viewed.id, targetSlot: -1 };
  if (handy(item.dna)) return { type: 'equip', itemId: item.id, slot: SLOT.hand };
  if ((item.dna.actions & ACTION.consume) !== 0) return { type: 'consume', itemId: item.id };
  return { type: 'drop', slot, count: player.container.count(slot), x: player.x, y: player.y };
}

/** Hud$f.a: `taps` taps on a slot of the container that is open → Transfer that many to the player (slot −1). */
export function viewTap(player, viewed, slot, taps) {
  if (!player || !viewed?.container || taps <= 0) return null;
  return { type: 'transfer', sourceId: viewed.id, slot, count: taps, targetId: player.id, targetSlot: -1 };
}

/** Hud$c.l: a tap on the slot of the hand looks into what is held, when its record's container is a stash. */
export function handTap(player) {
  const item = player?.container?.first(SLOT.hand);
  return item && isStash(item) ? { type: 'view', containerId: item.id } : null;
}

/**
 * A drag that ends. `from` is { holder, slot, count } — the entity whose slot was dragged, and how many of it
 * (the hand's slot is the player's slot −4, one item); `to` is where it ended:
 *   { kind: 'slot', holder, slot }  InventoryButton.n: the holder's container is a stash, and the slot is empty or
 *                                   holds the same record with room for that many. InventoryButton.h: what came
 *                                   from the hand goes off into that slot (EquipAction(item, slot)); anything else
 *                                   is a Transfer of that many into that slot
 *   { kind: 'hand' }                EquippedItemButton.c2 / .h: a record that equips → Equip to the hand
 *   { kind: 'world', x, y }         DropPanel.h: dropped at that point (Entity.w, of the slot's holder)
 */
export function dragTo(player, from, to) {
  const item = from?.holder?.container?.first(from.slot);
  if (!player || !item || !to) return null;
  const fromHand = from.holder === player && from.slot === SLOT.hand;
  if (to.kind === 'slot') {
    const c = to.holder?.container;
    if (!c || !isStash(to.holder) || (to.holder === from.holder && to.slot === from.slot)) return null;
    const there = c.first(to.slot);
    if (there && (there.dna !== item.dna || c.room(to.slot) < from.count)) return null;
    if (fromHand) return { type: 'equip', itemId: item.id, slot: to.slot };
    return { type: 'transfer', sourceId: from.holder.id, slot: from.slot, count: from.count, targetId: to.holder.id, targetSlot: to.slot };
  }
  if (to.kind === 'hand') return !fromHand && handy(item.dna) ? { type: 'equip', itemId: item.id, slot: SLOT.hand } : null;
  if (to.kind === 'world') return { type: 'drop', holderId: from.holder.id, slot: from.slot, count: from.count, x: to.x, y: to.y };
  return null;
}

/**
 * The taps on slots that have not acted yet, and the slots a long press has marked. A slot is named by where it
 * is ('bag': the player's backpack, 'view': the container that is open) and its number.
 */
export class Slots {
  /**
   * @param io.now    () → seconds
   * @param io.count  (where, slot) → how many the slot holds now
   * @param io.fire   (where, slot, taps) → the taps act
   */
  constructor(io) {
    this.io = io;
    this.states = new Map(); // 'bag:3' → { where, slot, count, taps, due, whole }
  }

  reset() {
    this.states.clear();
  }

  state(where, slot) {
    const key = `${where}:${slot}`;
    let s = this.states.get(key);
    if (!s) this.states.set(key, (s = { where, slot, count: this.io.count(where, slot), taps: 0, due: null, whole: false }));
    return s;
  }

  /** InventoryButton$a.h: a tap asks for one more of the slot, while there is more; the wait starts again. */
  tap(where, slot) {
    this.tick();
    const s = this.state(where, slot);
    if (s.taps >= s.count) return;
    const left = s.count - s.taps;
    s.due = this.io.now() + (left > 1 ? TAP_WAIT : TAP_LAST);
    s.taps++;
  }

  /** InventoryButton$a.d: a long press on a slot — a drag of it now carries everything it holds. */
  hold(where, slot) {
    this.tick();
    const s = this.state(where, slot);
    if (s.count > 0) s.whole = true;
  }

  /** InventoryButton$a.e: may a drag of that slot start? Not an empty slot, and not while its taps wait. */
  canDrag(where, slot) {
    this.tick();
    const s = this.states.get(`${where}:${slot}`);
    return this.io.count(where, slot) > 0 && !(s && s.due !== null);
  }

  /** InventoryDragSource.c: how many a drag of that slot carries — one, or the whole slot after a long press. */
  dragCount(where, slot) {
    const s = this.states.get(`${where}:${slot}`);
    return s?.whole ? this.io.count(where, slot) : 1;
  }

  /** What the slot's number shows while its taps wait (InventoryButton$a.h 0x0044: what was left before the tap). */
  shown(where, slot, count) {
    const s = this.states.get(`${where}:${slot}`);
    return s && s.taps > 0 && s.count === count ? count - (s.taps - 1) : count;
  }

  /**
   * InventoryButton.y, every frame: taps that have waited long enough act. A slot whose content changed starts
   * again (InventoryButton.n2: no taps, a drag of one).
   */
  tick() {
    const now = this.io.now();
    for (const [key, s] of this.states) {
      if (this.io.count(s.where, s.slot) !== s.count) {
        this.states.delete(key);
        continue;
      }
      if (s.due === null || now < s.due) continue;
      const taps = s.taps;
      if (s.whole) {
        s.taps = 0;
        s.due = null;
      } else this.states.delete(key);
      this.io.fire(s.where, s.slot, taps);
    }
  }
}
