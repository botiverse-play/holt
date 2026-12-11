// The original's objectives (ObjectiveManager.java La8/b;, Objective.java La8/a;): the chain of small goals a map
// lists in its sheet (`objectives` of maps.dl), which is all the "story" the original shows while playing.
//
// How it works in the original, and here:
//   · the one objective marked `wave` is the wave objective: it is the one shown while a wave is on;
//   · the others are a chain in sheet order: the current one is the first that is not complete;
//   · the player's deeds arrive as objective events (a kind and a record): the current objective is complete
//     when the kind is its `on` and the record is one of its `dnas` (none listed = any record);
//   · what is complete is kept per map (the original's preferences file "krafteers.objectives.<map>").

/** The kinds of objective event, with the original's numbers (Reaction, Lg8/h;). */
export const ON = {
  Craft: 1, Switch: 2, View: 3, Rotate: 4, Extract: 5, Stash: 6, Strip: 7, Equip: 8, Attack: 9, Hit: 10, Drop: 11,
  Pick: 12, Consume: 13, Dead: 14, Heal: 15, Denied: 16, Respawn: 17, Crafted: 18, Modify: 19, Rename: 20,
  Completed: 21, Stuck: 22, Failed: 24, Drag: 25, Purchase: 27, WaveComplete: 30, GameOverWin: 31, GameOverLose: 32,
  WaveStart: 33, Ranked: 34, Link: 35, Enter: 36, Swing: 37, Unauthorized: 38,
};
const BY_UPPER = new Map(Object.entries(ON).map(([name, n]) => [name.toUpperCase(), n]));

/** Reaction.a: the first name of the attribute, upper-cased; an unknown one is an error in the sheet. */
function kindOf(text, attribute, id) {
  const first = String(text).split(' ')[0].toUpperCase();
  if (first === 'NONE') return 0;
  const n = BY_UPPER.get(first);
  if (n === undefined) throw new Error(`objective ${id}: invalid reaction value for attribute '${attribute}="${text}"'`);
  return n;
}

/** A record by its id or the original's name, or null: the sheets name a few records the content sheet lacks ("CastawayFollow"). */
export function findDna(registry, name) {
  try {
    return registry.get(name) ?? null;
  } catch {
    return null;
  }
}

/** Objective.<init>: one entry of the sheet. Records the sheet names but the registry does not know are left out. */
export function readObjective(entry, registry) {
  const dnaOf = (name) => findDna(registry, name);
  const dnas = (entry.dnas ?? []).map(dnaOf).filter(Boolean);
  return {
    id: entry.id,
    icon: entry.icon ? dnaOf(entry.icon) : null,
    dnas,
    dnaIds: dnas.map((d) => d.dnaId),
    autoHide: entry.autoHide === true,
    highlight: entry.highlight === true,
    highlightDna: entry.highlightDna ? dnaOf(entry.highlightDna) : null,
    wave: entry.wave === true,
    on: kindOf(entry.on ?? 'None', 'on', entry.id),
    fail: entry.fail === undefined ? 0 : kindOf(entry.fail, 'fail', entry.id),
    complete: false,
    failed: false,
  };
}

/** Objective.a: does this event complete the objective? `holder` is the player's entity (or null). */
function completes(o, holder, kind, dnaId) {
  if (kind !== o.on) return false;
  if (o.dnaIds.length === 0) return true;
  if (o.on === ON.Switch) return true;
  if (o.on === ON.Pick && holder && holds(holder, o)) return true;
  return o.dnaIds.includes(dnaId);
}

/** Objective.c: does this event fail it? */
function fails(o, kind, dnaId) {
  if (kind !== o.fail) return false;
  return o.dnaIds.length === 0 || o.dnaIds.includes(dnaId);
}

/** EntityContainer.h: the holder carries at least one thing of one of the objective's records. */
function holds(holder, o) {
  if (!holder.container) return false;
  for (const item of holder.container.all()) if (o.dnaIds.includes(item.dna.dnaId)) return true;
  return false;
}

export class Objectives {
  /**
   * @param entries   the map's `objectives` (maps.dl)
   * @param registry  the records (src/sim/dna.js)
   * @param store     where what is complete is kept: `{ get(id) -> boolean, set(id, boolean), remove(id) }`, or null
   */
  constructor(entries, registry, store = null) {
    this.store = store;
    this.waveObjective = null; // a: shown while a wave is on
    this.next = null; // b: the first of the chain that is not complete
    this.chain = []; // c
    this.enabled = true; // e
    this.last = null; // h: the one completed or failed last
    this.waveOn = false; // j
    this.stamp = 0; // d: changes whenever what is shown may have changed
    const seen = new Set();
    for (const entry of entries ?? []) {
      const o = readObjective(entry, registry);
      o.complete = store ? store.get(o.id) === true : false;
      if (o.wave) {
        this.waveObjective = o;
        continue;
      }
      if (seen.has(o.id)) throw new Error(`Duplicated objective: ${o.id}`);
      seen.add(o.id);
      this.chain.push(o);
    }
    this.advance(null);
  }

  /** k: the next objective of the chain; one that asks to pick what the player already carries is complete at once. */
  advance(holder) {
    this.next = this.chain.find((o) => !o.complete) ?? null;
    const o = this.next;
    if (o && holder && o.on === ON.Pick && holds(holder, o)) {
      this.finish(o, holder);
      return;
    }
    this.stamp++;
  }

  /** a: complete. */
  finish(o, holder) {
    o.complete = true;
    o.failed = false;
    this.last = o;
    this.advance(holder);
    this.save();
  }

  /** d: an objective event of the player. */
  event(holder, kind, dnaId) {
    if (this.waveObjective && this.waveOn && completes(this.waveObjective, holder, kind, dnaId)) this.finish(this.waveObjective, holder);
    const o = this.next;
    if (!o || !this.enabled) return;
    if (o.fail !== 0 && fails(o, kind, dnaId)) {
      o.complete = true;
      o.failed = true;
      this.last = o;
      this.advance(holder);
      this.save();
      return;
    }
    if (completes(o, holder, kind, dnaId)) this.finish(o, holder);
  }

  /** e: what the panel shows. */
  get current() {
    return this.waveOn ? this.waveObjective : this.next;
  }

  /** i: the world's state has changed; `waveOn` is WorldState.p(). */
  setWave(waveOn) {
    if (waveOn === this.waveOn) return;
    this.waveOn = waveOn;
    this.stamp++;
  }

  /** h */
  save() {
    if (!this.store) return;
    for (const o of this.chain) this.store.set(o.id, o.complete);
  }

  /** b: forget everything (a new game on this map). */
  clear() {
    for (const o of this.chain) {
      o.complete = false;
      this.store?.remove(o.id);
    }
    this.last = null;
    this.advance(null);
  }

  /** How far the chain is: [complete, all]. */
  get progress() {
    return [this.chain.filter((o) => o.complete).length, this.chain.length];
  }
}

/**
 * What the original's pointer (Highlight.java Ly6/q;->g1) picks for an objective that asks to be highlighted:
 *   { entity }            the nearest thing in the world to go to
 *   { button: 'craft' }   the craft button (a product made by hand)
 *   { button: 'bag' }     the backpack (something to eat)
 *   { button: 'wave' }    the button that calls the wave
 * or null. `near(dnas)` gives the nearest valid entity of those records to the player.
 */
export function highlightOf(o, near) {
  if (!o || !o.highlight) return null;
  const own = () => (o.dnas.length > 0 ? near(o.dnas) : null);
  const station = () => (o.highlightDna ? near([o.highlightDna]) : null);
  const wrap = (entity) => (entity ? { entity } : null);
  switch (o.on) {
    case ON.Pick:
    case ON.Link:
    case ON.View:
    case ON.Dead:
    case ON.Heal:
      return wrap(own() ?? station());
    case ON.Craft:
      return o.highlightDna ? wrap(station()) : { button: 'craft' };
    case ON.Consume:
      return { button: 'bag' };
    case ON.WaveStart: // WaveButton.y 0x0062 -> Highlight.e1
      return { button: 'wave' };
    default:
      return null;
  }
}
