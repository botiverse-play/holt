// What a tap does, as the original's InputActions has it (Lr6/j;, with EntityPicker Lr6/b; and GameScreen.d):
// docs/original-behaviour.md, "What a tap does". Nothing here knows the page: the page (src/play.js) and the
// tools (tools/play-scenario.mjs) give it what a point picks and what an action sends, so both run the same rules.
//
//   InputActions.d   a tap: with nothing selected it settles at once; the second tap of a double tap (less than
//                    200 ms after the one before) does the first action of what is selected — but a recipe is not
//                    made by a double tap, and with no action the tap settles; a tap within one cell of the point
//                    that last picked waits for a second tap; any other tap settles at once
//   InputActions.g   every frame: a tap that waited settles when 200 ms have passed
//   InputActions.c/e settling: the tap picks — what it takes is selected, nothing when it takes nothing — and
//                    the player walks to the tapped cell, unless what was picked moves and does harm
//                    (modifyHealth < 0 and speed > 0): an enemy is selected, not walked into
//   GameScreen.d     every frame (0x0076): what is selected and can no longer be acted on gives way to what is
//                    now at the point that picked it
export const DOUBLE_TAP_MS = 200;
export const PICK_REACH = 1; // EntityPicker.a: the nearest thing within this of the tap, in cells

/**
 * EntityPicker.b: of a list, the thing nearest to a point of the ground, within PICK_REACH. The original walks its
 * list and takes a thing that is no further than the best so far, so of things equally near — loot in one cell —
 * the last one wins; here that is the one with the highest id, whatever order the list comes in.
 */
export function nearestTo(list, x, y) {
  let best = null;
  let bestD = PICK_REACH;
  for (const e of list) {
    const d = Math.hypot(e.x + 0.5 - x, e.y + 0.5 - y);
    if (d < bestD || (d === bestD && (best === null || e.id > best.id))) [best, bestD] = [e, d];
  }
  return best;
}

export class Taps {
  /**
   * @param io.now         () → ms
   * @param io.entity      (id) → entity | null
   * @param io.selectable  (entity) → may it (still) be selected?  (EntityPicker.b's tests)
   * @param io.pick        (point) → the entity a tap at that point takes, or null
   * @param io.tool        (point) → the tool of the hand that works on the ground at that point, or null (InputActions.a)
   * @param io.repick      (point) → the same without the tap's pixel: what is now nearest to the point
   * @param io.first       (entity) → the action a double tap does, or null
   * @param io.act         (action, entity)
   * @param io.walk        (point, hit) → the player walks to the point's cell
   * @param io.settled     () → called when a tap settles (the page closes its craft window)
   */
  constructor(io) {
    this.io = io;
    this.reset();
  }

  reset() {
    this.selectedId = -1; // Ld6/a;->x
    this.lastTap = -Infinity;
    this.point = null; // the last tap: { x, y, … } — a point of the ground, and whatever else `pick` wants
    this.pickPoint = null; // the point of the tap that last picked (EntityPicker.d)
    this.waits = false; // InputActions.d
  }

  /** What is selected, while it may be. */
  selected() {
    const e = this.selectedId >= 0 ? this.io.entity(this.selectedId) : null;
    return e && this.io.selectable(e) ? e : null;
  }

  /** A tap at a point of the ground. */
  tap(point) {
    const now = this.io.now();
    const second = now - this.lastTap < DOUBLE_TAP_MS;
    this.lastTap = now;
    this.point = point;
    const selected = this.selected();
    if (!selected) {
      this.settle();
      return;
    }
    if (second) {
      this.waits = false;
      const first = this.io.first(selected);
      if (!first || first.id === 'recipe') this.settle();
      else this.io.act(first, selected, point);
      return;
    }
    if (this.pickPoint && Math.hypot(point.x - this.pickPoint.x, point.y - this.pickPoint.y) <= PICK_REACH) this.waits = true;
    else this.settle();
  }

  /** Every frame, and every step of a scripted run. */
  tick() {
    if (this.waits && this.io.now() > this.lastTap + DOUBLE_TAP_MS) this.settle();
    if (this.selectedId >= 0 && !this.selected()) this.selectedId = (this.pickPoint ? this.io.repick(this.pickPoint)?.id : null) ?? -1;
  }

  settle() {
    const point = this.point;
    if (!point) return;
    this.waits = false;
    const hit = this.io.pick(point);
    // InputActions.e 0x0010: a tap that takes nothing selects the tool of the hand, on the ground it works on —
    // and walks there like any tap on the ground
    const tool = hit ? null : (this.io.tool?.(point) ?? null);
    this.selectedId = hit ? hit.id : tool ? tool.id : -1;
    this.pickPoint = point;
    this.io.settled?.();
    if (hit && hit.dna.modifyHealth < 0 && hit.dna.speed > 0) return;
    this.io.walk(point, hit ?? tool);
  }
}
