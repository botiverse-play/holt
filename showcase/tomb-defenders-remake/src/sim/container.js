// EntityContainer (Lp7/d;): the slots of an entity that holds items — a backpack, a chest, a hand.
//
// Slots 0..size-1 are the container's own; -1 head, -2 torso, -3 legs, -4 hand, -5 feet are equipment slots and
// -128 is "none". A slot holds a list of entities: a stash container stacks one record up to that record's
// `stack`, every other container holds one entity per slot. Read off the bytecode (Lp7/d;->k i d a x e q c l m
// n o p r h j s t u); the notes are in research/krafteers/dump/play/EntityContainer.txt.

export class Container {
  constructor(holder) {
    this.holder = holder;
    this.slots = new Map(); // slot -> entities, in the order the slots were first used
  }

  /** m(): how many slots the holder's record gives it. */
  get size() {
    return this.holder.dna.container?.size ?? 0;
  }

  /** r(): does it stack? */
  get stash() {
    return this.holder.dna.container?.stash === true;
  }

  /** a(B): what is in a slot. */
  list(slot) {
    return this.slots.get(slot) ?? [];
  }

  /** k(B): the first entity of a slot. */
  first(slot) {
    return this.list(slot)[0] ?? null;
  }

  /** d(B): how many entities are in a slot. */
  count(slot) {
    return this.list(slot).length;
  }

  /** e(B): how many more entities fit — an empty slot takes one, a stash stack takes up to the record's `stack`. */
  room(slot) {
    const list = this.list(slot);
    if (list.length === 0) return 1;
    return this.stash ? list[0].dna.stack - list.length : 0;
  }

  /** q(B): is the slot full? */
  full(slot) {
    return this.room(slot) <= 0;
  }

  /**
   * c(B, n, dna): would n entities of that record go into the slot? An empty slot says yes to any number (0x0004);
   * one that holds the same record, to as many as it has room for.
   */
  fits(slot, n, dna) {
    const list = this.list(slot);
    if (list.length === 0) return true;
    return list[0].dna === dna && this.room(slot) >= n;
  }

  /**
   * l(dna): where a record goes — the first slot with room that already holds it, else the first empty slot
   * with room, else -128.
   */
  find(dna) {
    let empty = -128;
    for (let s = 0; s < this.size; s++) {
      if (this.room(s) <= 0) continue;
      const list = this.list(s);
      if (list.length === 0) {
        if (empty === -128) empty = s;
      } else if (list[0].dna === dna) return s;
    }
    return empty;
  }

  /** n(): slots that hold something. */
  used() {
    let n = 0;
    for (const list of this.slots.values()) if (list.length > 0) n++;
    return n;
  }

  /** o(): is there an empty slot? */
  hasEmpty() {
    for (let s = 0; s < this.size; s++) if (this.list(s).length === 0) return true;
    return false;
  }

  /** b(): every entity, slot by slot. */
  all() {
    const out = [];
    for (const list of this.slots.values()) out.push(...list);
    return out;
  }

  /** h([S]): does it hold every one of these record ids? */
  has(dnaIds) {
    const all = this.all();
    return dnaIds.every((id) => all.some((e) => e.dna.dnaId === id));
  }

  /** j([S]): the first entity of one of these records. */
  firstOf(dnas) {
    for (const e of this.all()) if (dnas.includes(e.dna)) return e;
    return null;
  }

  /** s(dnaId, n): up to n entities of that record, in the order they are held. */
  take(dnaId, n) {
    const out = [];
    for (const list of this.slots.values()) {
      for (const e of list) {
        if (out.length >= n) return out;
        if (e.dna.dnaId === dnaId) out.push(e);
      }
    }
    return out;
  }

  /** x(slot, n): the first n entities of a slot. */
  of(slot, n) {
    return this.list(slot).slice(0, n);
  }

  /** t(entity): the entity goes into the slot, out of every other slot. */
  put(entity, slot) {
    this.remove(entity);
    let list = this.slots.get(slot);
    if (!list) this.slots.set(slot, (list = []));
    list.push(entity);
    entity.parent = this.holder.id;
    entity.slot = slot;
  }

  /** u(entity): the entity leaves every slot. */
  remove(entity) {
    for (const [slot, list] of this.slots) {
      const i = list.indexOf(entity);
      if (i < 0) continue;
      list.splice(i, 1);
      if (list.length === 0) this.slots.delete(slot);
      return true;
    }
    return false;
  }
}
