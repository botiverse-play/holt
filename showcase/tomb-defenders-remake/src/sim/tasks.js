// The original's tasks: ReachTask (walk to a target or a cell), ModifyTask (attack), ConsumeTask (eat),
// EvadeTask (run). Read off ReachTask.a/d/b, ModifyTask.e/b/f/g/d, ConsumeTask.b, EvadeTask.b, TaskManager.u/q.
// See research/krafteers/dump/verify-tick.md.

import { ON } from './objectives.js';
import { ACTION } from './dna.js';
import { Container } from './container.js';

const round = (v) => Math.floor(v + 0.5);

/** B0: the reach task is still there. */
const onTheWay = (actor) => !!actor.reach && actor.reach.valid();

/** CastMovement (Lz7/a;): a straight flight from one point to another at constant speed. */
export class CastMovement {
  constructor(x0, y0, x1, y1, speed) {
    this.x0 = x0;
    this.y0 = y0;
    this.x1 = x1;
    this.y1 = y1;
    this.speed = speed;
    this.elapsed = 0;
    this.duration = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2) / speed;
    this.x = x0;
    this.y = y0;
  }

  /** True while still flying; on arrival the position is the end point and it returns false. */
  advance(dt) {
    this.elapsed += dt;
    if (this.elapsed > this.duration) {
      this.elapsed = this.duration;
      this.x = this.x1;
      this.y = this.y1;
      return false;
    }
    const k = this.elapsed / this.duration;
    this.x = this.x0 + (this.x1 - this.x0) * k;
    this.y = this.y0 + (this.y1 - this.y0) * k;
    return true;
  }
}

export class ReachTask {
  constructor(attacker, modifier, target, x, y) {
    this.attacker = attacker;
    this.modifier = modifier;
    this.target = target;
    this.cellX = target ? target.cellX : round(x);
    this.cellY = target ? target.cellY : round(y);
    this.pathCellX = -1;
    this.pathCellY = -1;
    this.blocker = null;
    this.reached = false;
    this.steppedAt = -1; // when the way was last looked at
  }

  /** ReachTask.a: the reach radius — the modifier's action range, or its cast's reach when that is longer. */
  get radius() {
    const d = this.modifier.dna;
    return d.cast ? Math.max(d.cast.reach, d.actionRange) : d.actionRange;
  }

  /** ReachTask.e: the target (if any) and the modifier must still be there. */
  valid() {
    const ok = (e) => e.active && !e.removed && e.dna !== null;
    return (this.target === null || ok(this.target)) && ok(this.modifier);
  }

  /** ReachTask.d: in reach? */
  inReach() {
    const radius = this.radius;
    if (this.target === null) return this.attacker.within(this.cellX, this.cellY, radius);
    if (this.modifier === this.target) return true;
    if (this.target.parent === this.attacker.id) return true;
    if (radius < 2 && this.attacker.dna.speed > 0) return this.touches(radius);
    return this.target.within(this.attacker.x, this.attacker.y, radius);
  }

  /**
   * What works by hand works close by: the true distance, not the original's count of cells (Entity.within), which
   * lets a hand reach two cells away across a corner. What stands where the attacker cannot (a wall, a tree, a fish) is
   * reached from any of the eight cells round it.
   */
  touches(radius) {
    const { attacker: a, target: t } = this;
    if (a.cellX === t.cellX && a.cellY === t.cellY) return true;
    const far = Math.hypot(a.x - t.x, a.y - t.y);
    return far <= radius + 0.05 || (far <= 1.5 && !a.world.grid.walkable(a.dna, t.cellX, t.cellY));
  }

  /**
   * ReachTask.b: the path step. False ends the task. The path is recomputed only when the target's cell changed
   * since the last time — or every time while there is no path.
   */
  step() {
    this.blocker = null;
    this.steppedAt = this.attacker.world.time;
    if (!this.valid()) return false;
    if (this.target) {
      this.cellX = this.target.cellX;
      this.cellY = this.target.cellY;
    }
    const a = this.attacker;
    const world = a.world;
    if (this.inReach()) return true;
    const d = a.dna;
    if (d.speed <= 0) return true;
    if (a.guarding) return true; // 0x002e: a guard does not leave its place; it acts on what comes within reach
    if (!a.cellReachable(this.cellX, this.cellY)) return false;
    if (a.hasPath() && this.target) {
      // something in the way? only a "best" attacker looks, and only while the goal was not reachable
      if (d.targeting === 1 && a.targetWithin(this.target, d.range) && !this.reached && !this.modifier.dna.cast) {
        this.blocker = world.findBlocker(a, this.target, this.modifier.dna.modify);
      }
      if (this.cellX === this.pathCellX && this.cellY === this.pathCellY) return true;
    }
    this.pathCellX = this.cellX;
    this.pathCellY = this.cellY;
    if (d.fly > 0) this.reached = world.paths.direct(a, a.cellX, a.cellY, this.cellX, this.cellY);
    else this.reached = world.paths.walk(a, a.cellX, a.cellY, this.cellX, this.cellY, d.pathfindRange, d.pathfindMode === 1);
    return true;
  }
}

export class ModifyTask {
  constructor() {
    this.target = null;
    this.modifier = null;
    this.blocker = null;
  }

  /** ModifyTask.e: may I attack that target with that modifier? */
  start(attacker, message) {
    const world = attacker.world;
    this.blocker = null;
    const target = world.entity(message.targetId);
    const modifier = world.entity(message.modifierId);
    this.target = target;
    this.modifier = modifier;
    if (!target || !modifier) return false;
    if (attacker.id === target.id) return false;
    if (attacker.dna === null || target.dna === null) return false;
    if (attacker.linkOwner === target.id) return false; // 0x003f: "cannot modify target (linked to)" — never my owner
    if (!modifier.actsOn(target)) return false;
    // ModifyTask.e 0x0103: a modifier that is not myself and is not equipped goes into my hand first (Entity.V with
    // slot −4); the task does not start when it cannot ("was not equipped").
    if (modifier !== attacker && !modifier.equipped && !attacker.equipItem(modifier, -4)) return false;
    modifier.modifierTimer = modifier.dna.rate;
    return world.startReach(attacker, modifier, target);
  }

  /** ModifyTask.b: per frame. True ends the task. */
  step(attacker, dt) {
    if (!attacker.reach || !attacker.reach.valid()) return true;
    const { target, modifier } = this;
    if (!target.valid() || target.health <= 0) return true;
    if (!modifier.actsOn(target)) return true;
    attacker.inReach = attacker.reach.inReach();
    if (!attacker.inReach) {
      this.blocker = attacker.reach.blocker;
      if (this.blocker) {
        attacker.blocker = this.blocker;
        return true;
      }
      // who has to come close follows the target four times a second, not once (Entity.q0)
      const { reach } = attacker;
      return reach.radius < 2 && attacker.dna.speed > 0 && attacker.world.time - reach.steppedAt > 0.25 && !reach.step();
    }
    this.blocker = null;
    modifier.modifierTimer += dt;
    if (modifier.modifierTimer < modifier.dna.rate) return false;
    modifier.modifierTimer = 0;
    if (attacker.dna.speed > 0 && !attacker.surfaceAllows(target)) return true;
    return this.fire(attacker);
  }

  /** ModifyTask.a: the task is over — the blocker, if any, becomes the entity's next target, and the chase is off. */
  end(attacker) {
    attacker.blocker = this.blocker;
    attacker.chaseTarget = null;
  }

  /** ModifyTask.f: one hit, or one shot. */
  fire(attacker) {
    const { target, modifier } = this;
    const world = attacker.world;
    if (modifier.dna.cast && (target.dna.actions & 32) === 0) return this.shoot(attacker);
    if (!attacker.hit(target, modifier)) return true;
    if (target !== attacker && target.dna.modifyBack && (target.dna.modify === 0 || target.actsOn(attacker))) {
      target.hit(attacker, target);
    }
    attacker.attackAt = world.time;
    attacker.attackKind = 'melee';
    if (modifier.dna.modifyHealth < 0) {
      world.emit('attack', modifier.id, target.id);
      world.emit('hit', target.id, modifier.id);
      return !(target.health > 0);
    }
    world.emit('heal', target.id, modifier.id);
    return target.health === target.dna.maxHealth;
  }

  /** ModifyTask.g: send a projectile. The task goes on. */
  shoot(attacker) {
    const world = attacker.world;
    const { target, modifier } = this;
    let cast = modifier.dna.cast;
    let projectile = null;
    if (cast.c) projectile = this.makeProjectile(attacker, cast);
    else {
      projectile = world.takeItem(attacker, cast.dnas);
      if (!projectile) {
        if (!attacker.dna.cast) {
          world.emit('noAmmo', attacker.id, target.id);
          world.emit('denied', attacker.id, target.id);
          return true;
        }
        cast = attacker.dna.cast;
        projectile = this.makeProjectile(attacker, cast);
      }
    }
    world.launch(attacker, projectile, target, cast);
    attacker.attackAt = world.time;
    attacker.attackKind = 'shoot';
    world.emit('shoot', modifier.id, target.id);
    return false;
  }

  /** ModifyTask.d: a new projectile entity — the cast's only record, or a random one of them. */
  makeProjectile(attacker, cast) {
    const dnas = cast.dnas;
    const dna = dnas.length === 1 ? dnas[0] : dnas[attacker.world.rng.f(dnas.length - 1)];
    return attacker.world.spawn(dna, attacker.x, attacker.y);
  }
}

export class ConsumeTask {
  constructor() {
    this.food = null;
  }

  start(attacker, message) {
    this.food = attacker.world.entity(message.targetId);
    if (!this.food) return false;
    return attacker.world.startReach(attacker, attacker, this.food);
  }

  /** ConsumeTask.a: the task is over — the meal is forgotten. */
  end(attacker) {
    attacker.foodTarget = null;
  }

  /** ConsumeTask.b: walk to the food; in reach, eat it. */
  step(attacker) {
    if (!attacker.reach || !attacker.reach.valid()) return true;
    if (!attacker.reach.inReach()) return false;
    const food = this.food;
    const world = attacker.world;
    if (food.dna.morphConsumerTo) {
      world.morph(attacker, food.dna.morphConsumerTo);
      attacker.health = attacker.dna.maxHealth;
      attacker.stamina = attacker.dna.maxStamina;
      world.emit('morph', attacker.id, food.id);
    } else {
      food.hit(attacker, food);
      world.emit(food.dna.modifyHealth > 0 ? 'heal' : 'eat', attacker.id, food.id);
      attacker.objective(food.dna.modifyHealth > 0 ? ON.Heal : ON.Consume, food.dna.dnaId);
    }
    food.health = 0;
    return true;
  }
}

export class EvadeTask {
  constructor() {
    this.threat = null;
    this.timer = 0;
  }

  start(attacker, message) {
    this.threat = attacker.world.entity(message.targetId);
    this.timer = 0;
    return !!this.threat;
  }

  /** EvadeTask.a: the task is over — the threat is forgotten. */
  end(attacker) {
    attacker.evadeTarget = null;
  }

  /** EvadeTask.b: every second, while not already walking, step away from the threat if it is within range. */
  step(attacker, dt) {
    this.timer -= dt;
    if (this.timer > 0) return false;
    this.timer = 1;
    if (attacker.hasPath()) return false;
    const threat = this.threat;
    if (!attacker.targetWithin(threat, attacker.dna.range)) return true;
    const rng = attacker.world.rng;
    const dx = attacker.x - threat.x;
    const dy = attacker.y - threat.y;
    const d2 = dx * dx + dy * dy;
    const d = d2 > 0 ? d2 : 1;
    for (let k = 4; k > 0; k--) {
      // the original divides by the squared distance here
      const x = Math.trunc(attacker.x + (rng.g(k + 1, k + 3) * dx) / d);
      const y = Math.trunc(attacker.y + (rng.g(2, k + 3) * dy) / d);
      const cell = attacker.world.grid.dnaAt(x, y);
      if (cell !== null && (cell.surface <= 0 || (cell.surface & attacker.dna.mobility) !== 0)) {
        attacker.world.walkTo(attacker, x, y);
        return false;
      }
    }
    return true;
  }
}

// ───────────────────────────── the player's tasks ─────────────────────────────
// PickTask, EquipTask, ApplyTask, ConsumeTask, DropTask, DragTask, SwitchTask, RotateTask, ViewTask, TransferTask
// and CraftTask, read off the bytecode (research/krafteers/dump/play/*.txt). They all share one shape: start
// checks what the task needs and starts walking (B0: is the walk still on? C0: have we arrived?); step acts on
// arrival. A start that returns false refuses the command, and the player's current task goes on.

/** PickTask (Ln8/n;): walk to an item and put it into the backpack. */
export class PickTask {
  constructor() {
    this.item = null;
  }

  start(player, message) {
    const item = player.world.entity(message.itemId);
    this.item = item;
    if (!item || !item.valid()) return false;
    const slot = player.container.find(item.dna);
    if (slot === -128) {
      player.world.emit('inventoryFull', player.id, item.id);
      return false;
    }
    if (!player.canTake(item, slot)) return false;
    return player.world.startReach(player, player, item);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const item = this.item;
    const event = item.equipped ? 'strip' : 'pick';
    if (!player.stow(item)) return true;
    player.world.emit(event, player.id, item.id);
    player.objective(event === 'strip' ? ON.Strip : ON.Pick, item.dna.dnaId);
    return true;
  }
}

/** EquipTask (Ln8/g;): a slot ≥ 0 takes an equipped item off at once; a slot < 0 puts an item on. */
export class EquipTask {
  constructor() {
    this.item = null;
    this.slot = 0;
  }

  start(player, message) {
    const item = player.world.entity(message.itemId);
    const slot = message.slot;
    this.item = item;
    this.slot = slot;
    if (!item) return false;
    if (slot >= 0 || slot === -128) {
      if (item.parent !== player.id || !item.equipped) return false;
      if (slot === -128) return player.stow(item);
      if (!player.canTake(item, slot)) return false;
      return player.putItem(item, slot);
    }
    if (!player.fitsSlot(item, slot)) return false;
    return player.world.startReach(player, player, item);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    // EquipTask.b: the item need not be in the backpack — one that lies on the ground is walked to and goes
    // straight into its slot (EquipAction on a thing of the world).
    const item = this.item;
    if (!item.valid() || (item.parent >= 0 && item.parent !== player.id)) return true;
    if (!player.equipItem(item, this.slot)) return true;
    player.world.emit('equip', player.id, item.id);
    player.objective(ON.Equip, item.dna.dnaId);
    return true;
  }
}

/** ApplyTask (Ln8/a;): use an item of the backpack on an entity — the item's modify values act on the target. */
export class ApplyTask {
  constructor() {
    this.target = null;
    this.item = null;
  }

  start(player, message) {
    const world = player.world;
    const target = world.entity(message.entityId);
    const item = world.entity(message.itemId);
    this.target = target;
    this.item = item;
    if (!target || !item || target === item) return false;
    if (!target.valid() || item.parent !== player.id) return false;
    return world.startReach(player, item, target); // O0(b, a): the reach is the item's
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const { target, item } = this;
    if (!target.valid() || item.parent !== player.id) return true;
    target.hit(target, item);
    player.world.emit(item.dna.modifyHealth > 0 ? 'heal' : 'consume', target.id, item.id);
    if (item.dna.modifyHealth > 0) player.objective(ON.Heal, target.dna.dnaId); // ApplyTask.b 0x001d: only what heals, and with the healed one's record
    player.world.remove(item); // the item is used up
    return true;
  }
}

/** ConsumeTask (Ln8/b;), the player's: eat something in the backpack. */
export class EatTask {
  constructor() {
    this.food = null;
  }

  start(player, message) {
    const food = player.world.entity(message.itemId);
    this.food = food;
    // ConsumeTask.d: the food need not be in the backpack — what lies on the ground is walked to and eaten there
    if (!food) return false;
    if ((food.dna.actions & ACTION.consume) === 0) return false;
    return player.world.startReach(player, player, food);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const food = this.food;
    if (!food.valid() || (food.parent >= 0 && food.parent !== player.id)) return true;
    const changed = player.hit(player, food);
    player.world.emit(changed ? 'heal' : 'consume', player.id, food.id);
    player.objective(food.dna.modifyHealth > 0 ? ON.Heal : ON.Consume, food.dna.dnaId); // ConsumeTask.b 0x0061
    player.world.remove(food);
    return true;
  }
}

/** DropTask (Ln8/e;): walk to a cell and put what a slot holds on the ground around it. */
export class DropTask {
  constructor() {
    this.holder = null;
    this.slot = 0;
    this.count = 1;
    this.x = 0;
    this.y = 0;
  }

  start(player, message) {
    const world = player.world;
    const holder = message.holderId === undefined || message.holderId < 0 ? player : world.entity(message.holderId);
    this.holder = holder;
    this.slot = message.slot;
    this.count = message.count ?? 1;
    this.x = message.x;
    this.y = message.y;
    if (!holder?.container) return false;
    const items = holder.container.of(this.slot, this.count);
    if (items.length === 0) return false;
    for (const item of items) if (!world.canPlace(item.dna, this.x, this.y)) return false;
    return world.walkTo(player, this.x, this.y);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const world = player.world;
    const rng = world.rng;
    for (const item of this.holder.container.of(this.slot, this.count)) {
      const x = this.x + Math.sin(rng.float() * Math.PI * 2) * 0.5;
      const y = this.y + Math.cos(rng.float() * Math.PI * 2) * 0.5;
      if (this.holder.dropItem(item, x, y)) {
        world.emit('dropItem', this.holder.id, item.id);
        player.objective(ON.Drop, item.dna.dnaId);
      }
      else world.emit('denied', this.holder.id, item.id);
    }
    return true;
  }
}

/** DragTask (Ln8/d;): walk to a cell and move an entity that is in the world onto it. */
export class DragTask {
  constructor() {
    this.entity = null;
    this.x = 0;
    this.y = 0;
  }

  start(player, message) {
    const world = player.world;
    const e = world.entity(message.entityId);
    this.entity = e;
    this.x = message.x;
    this.y = message.y;
    if (!e || !e.valid() || e.inContainer) return false;
    if ((e.dna.actions & ACTION.drag) === 0) return false;
    return world.walkTo(player, this.x, this.y);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const e = this.entity;
    if (!e.valid() || e.inContainer) return true;
    player.world.moveTo(e, this.x, this.y);
    player.world.emit('drag', e.id, e.id);
    player.objective(ON.Drag, e.dna.dnaId);
    return true;
  }
}

/** SwitchTask (Ln8/q;): walk to an entity and change it into the record its `switch` names. */
export class SwitchTask {
  constructor() {
    this.entity = null;
  }

  start(player, message) {
    const e = player.world.entity(message.entityId);
    this.entity = e;
    if (!e || !e.valid() || !e.dna.switchTo) return false;
    return player.world.startReach(player, player, e);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const e = this.entity;
    if (!e.valid() || !e.dna.switchTo) return true;
    player.world.morph(e, e.dna.switchTo);
    player.world.emit('switch', e.id, e.id);
    player.objective(ON.Switch, e.dna.dnaId);
    return true;
  }
}

/**
 * LinkTask (Ln8/j;): walk to an entity and take it along, post it as a guard, or let it go. `act` is the action's
 * bit, 512 (link) or 1024 (guard).
 *   d  linked to someone else → refused ("cannot link a linked entity"); 512 on what is linked to me → let go,
 *      else → it follows me (mode 1); 1024 → it guards (mode 2)
 *   e  the task is the walk to it (Entity.N0)
 *   b  once there: let go clears its link, its chase and follow targets and its walk (Entity.F, I, g1); else its
 *      link is set to the mode and to me, and I am told event 35 (Link) with its record
 */
export class LinkTask {
  constructor() {
    this.entity = null;
    this.mode = -1;
  }

  start(player, message) {
    const e = player.world.entity(message.entityId);
    this.entity = e;
    if (!e) return false;
    const mine = e.linkOwner >= 0;
    if (mine && e.linkOwner !== player.id) this.mode = -1;
    else if (message.act === ACTION.link) this.mode = mine ? -2 : 1;
    else if (message.act === ACTION.guard) this.mode = 2;
    else this.mode = -1;
    if (this.mode === -1) return false;
    return player.world.startReach(player, player, e);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const e = this.entity;
    if (this.mode === -2) {
      e.linkMode = 0;
      e.linkOwner = -1;
      e.chaseTarget = null;
      e.followTarget = null;
      e.endReach();
    } else {
      e.linkMode = this.mode;
      e.linkOwner = player.id;
      player.objective(ON.Link, e.dna.dnaId);
    }
    player.world.emit('link', player.id, e.id);
    return true;
  }
}

/** RotateTask (Ln8/p;): walk to an entity and turn it a quarter turn. */
export class RotateTask {
  constructor() {
    this.entity = null;
  }

  start(player, message) {
    const e = player.world.entity(message.entityId);
    this.entity = e;
    if (!e || !e.valid() || (e.dna.actions & ACTION.rotate) === 0) return false;
    return player.world.startReach(player, player, e);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const e = this.entity;
    if (!e.valid()) return true;
    e.rotation = ((e.rotation ?? 0) + Math.PI / 2) % (Math.PI * 2);
    player.world.emit('rotate', e.id, e.id);
    return true;
  }
}

/**
 * ExtractTask (Ln8/i;): walk to a point and use the tool of the hand on the ground there — a cup or a bucket on
 * water, a pick on rock (message 28: the tool and the point).
 *   e  a tool whose record has no `extract` is refused; the task is the walk to the point (Entity.M0)
 *   b  once there: the item of the hand wears by 1 (Entity.N); rand(0..100) over the record's chance → the tool's
 *      event 24, nothing comes up; else a random record of extract.dnas —
 *      0x00d4  a tool with a container, and a product that can be picked: it goes into the TOOL's container (no
 *              slot → the player's event 16); the tool's event 5, and the objective event 5 with the tool's record
 *      0x0064  anything else lies down within half a cell of the player, unless the record's population is full
 *              (event 24); the tool's event 5 — and no objective event
 */
export class ExtractTask {
  constructor() {
    this.tool = null;
  }

  start(player, message) {
    const tool = player.world.entity(message.itemId);
    this.tool = tool;
    if (!tool || !tool.dna?.extract) return false;
    return player.world.walkTo(player, message.x, message.y);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const world = player.world;
    const rng = world.rng;
    const tool = this.tool;
    const hand = player.container?.first(-4);
    if (hand) player.wear(1, hand);
    const extract = tool.dna.extract;
    if (rng.f(100) > extract.chance) {
      world.emit('extractFailed', player.id, tool.id);
      return true;
    }
    const product = extract.dnas[rng.f(extract.dnas.length - 1)];
    if (tool.dna.container && (product.actions & ACTION.pick) !== 0) {
      if (!tool.container) tool.container = new Container(tool);
      const slot = tool.container.find(product);
      if (slot === -128) {
        world.emit('toolFull', player.id, tool.id);
        return true;
      }
      const item = world.create(product, tool.x, tool.y);
      if (tool.canTake(item, slot)) {
        tool.putItem(item, slot);
        world.emit('extract', player.id, item.id);
        player.objective(ON.Extract, tool.dna.dnaId);
      }
      return true;
    }
    if (!world.allowed(product)) {
      world.emit('extractFailed', player.id, tool.id);
      return true;
    }
    const dx = rng.e(-0.5, 0.5);
    const dy = rng.e(-0.5, 0.5);
    const item = world.create(product, player.x + dx, player.y + dy);
    world.emit('extract', player.id, item.id);
    return true;
  }
}

/** ViewTask (Ln8/u;): walk to a container and look into it. A negative id closes what is open. */
export class ViewTask {
  constructor() {
    this.entity = null;
  }

  start(player, message) {
    const id = message.containerId;
    if (id < 0) {
      player.viewing = -1;
      return true;
    }
    if (id === player.id) {
      player.viewing = id;
      return true;
    }
    const e = player.world.entity(id);
    this.entity = e;
    if (!e || !e.valid() || !e.container) return false;
    return player.world.startReach(player, player, e);
  }

  end() {}

  step(player) {
    const e = this.entity;
    if (!onTheWay(player) || player.reach.target !== e) {
      player.viewing = -1;
      return true;
    }
    if (!player.reach.inReach()) return false;
    if (!e.valid()) {
      player.viewing = -1;
      return true;
    }
    player.viewing = e.id;
    player.world.emit('view', player.id, e.id);
    player.objective(ON.View, e.dna.dnaId);
    return true;
  }
}

/** TransferTask (Ln8/t;): walk to the source container and move what one of its slots holds into a stash container. */
export class TransferTask {
  constructor() {
    this.source = null;
    this.sourceSlot = 0;
    this.target = null;
    this.items = [];
    this.slot = 0;
  }

  start(player, message) {
    const world = player.world;
    const source = world.entity(message.sourceId);
    const target = message.targetId === undefined || message.targetId < 0 ? player : world.entity(message.targetId);
    if (!source?.container || !target?.container || !target.container.stash) return false;
    const items = source.container.of(message.slot, message.count ?? 1);
    if (items.length === 0) return false;
    const dna = items[0].dna;
    if ((dna.actions & ACTION.pick) === 0) return false;
    const wanted = message.targetSlot ?? -128;
    const slot = wanted < 0 ? target.container.find(dna) : wanted;
    if (slot === -128 || !target.container.fits(slot, items.length, dna)) return false;
    this.source = source;
    this.sourceSlot = message.slot;
    this.target = target;
    this.items = items;
    this.slot = slot;
    return world.startReach(player, player, source);
  }

  end() {}

  step(player) {
    if (!onTheWay(player)) return true;
    if (!player.reach.inReach()) return false;
    const moved = this.items.filter((item) => this.source.container.list(this.sourceSlot).includes(item) && item.dna === this.items[0].dna);
    // TransferTask.b 0x0029: each one by Entity.L0 — it goes while the slot takes one more (Entity.x: what is
    // already mine may; else the slot is not full and holds nothing else), the rest stay where they were
    const c = this.target.container;
    for (const item of moved) {
      if (item.parent === this.target.id || (!c.full(this.slot) && c.fits(this.slot, 1, item.dna))) this.target.putItem(item, this.slot);
    }
    if (moved.length > 0) {
      player.world.emit('pick', this.target.id, moved[0].id);
      if (this.target === player) player.objective(ON.Pick, moved[0].dna.dnaId); // TransferTask.b 0x007f: only into the actor's own backpack
    }
    return true;
  }
}

/**
 * CraftTask (Ln8/c;): make a product from a recipe of its record.
 * message = { stationId, productId, recipeIndex, count, pick, x, y, flags } — the station is the entity whose
 * record the recipe names (or the crafter), (x, y) the cell the product goes to, `pick` whether it goes into
 * the backpack instead. A recipe that names the station with a count above 0 turns the station into the product.
 */
export class CraftTask {
  constructor() {
    this.station = null;
    this.product = null;
    this.index = 0;
    this.count = 1;
    this.pick = false;
    this.x = 0;
    this.y = 0;
    this.cb = { instant: false, morph: false, consumed: [], tool: null };
    this.last = null;
  }

  /** CraftTask.e */
  start(crafter, message) {
    const world = crafter.world;
    const station = world.entity(message.stationId);
    const product = world.registry.byDnaId.get(message.productId);
    if (!station || !product) return false;
    const cb = this.cb;
    cb.instant = product.instantCraft && (message.flags & 1) !== 0;
    if (!crafter.recipeCheck(station, product, message.recipeIndex ?? 0, cb)) return false;
    if (!cb.morph && !message.pick && !world.canPlace(product, message.x, message.y)) return false;
    this.station = station;
    this.product = product;
    this.index = message.recipeIndex ?? 0;
    this.count = message.count ?? 1;
    this.pick = message.pick === true;
    this.x = message.x;
    this.y = message.y;
    if (station.id === crafter.id) return world.startReach(crafter, crafter, station); // N0(a): the crafter is the station
    return world.walkTo(crafter, message.x, message.y); // M0(x, y)
  }

  end() {}

  /** CraftTask.b */
  step(crafter) {
    if (!onTheWay(crafter)) return true;
    if (!crafter.reach.inReach()) return false;
    const cb = this.cb;
    let made = 0;
    if (cb.morph) this.make(crafter);
    else {
      for (let i = 0; i < this.count; i++) {
        if (!crafter.recipeCheck(this.station, this.product, this.index, cb)) break; // checked again for every one
        this.make(crafter);
        made++;
      }
      if (made === 0) return true;
    }
    const product = this.last;
    if (product?.valid() && product.dna.equip === -4 && crafter.fitsSlot(product, -4)) {
      crafter.equipItem(product, -4);
      crafter.world.emit('equip', crafter.id, product.id);
    }
    return true;
  }

  /** CraftTask.d: one product. */
  make(crafter) {
    const world = crafter.world;
    const cb = this.cb;
    const station = this.station;
    let product;
    if (cb.morph) {
      world.morph(station, this.product); // I0: the station becomes the product
      for (const item of cb.consumed) world.remove(item);
      product = station;
    } else {
      product = world.spawn(this.product, this.x, this.y);
      if (cb.tool) {
        if (!cb.tool.equipped) crafter.equipItem(cb.tool, -4);
        crafter.wear(1, cb.tool);
      }
      for (const item of cb.consumed) world.remove(item);
      if (this.pick && !crafter.stow(product)) crafter.dropItem(product, this.x, this.y);
    }
    if (product !== station) world.emit('crafted', station.id, product.id);
    world.emit('craft', product.id, product.id);
    crafter.objective(ON.Craft, product.dna.dnaId);
    this.last = product;
  }
}
