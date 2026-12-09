// The original's tasks: ReachTask (walk to a target or a cell), ModifyTask (attack), ConsumeTask (eat),
// EvadeTask (run). Read off ReachTask.a/d/b, ModifyTask.e/b/f/g/d, ConsumeTask.b, EvadeTask.b, TaskManager.u/q.
// See research/krafteers/dump/verify-tick.md.

const round = (v) => Math.floor(v + 0.5);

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
    return this.target.within(this.attacker.x, this.attacker.y, radius);
  }

  /**
   * ReachTask.b: the path step. False ends the task. The path is recomputed only when the target's cell changed
   * since the last time — or every time while there is no path.
   */
  step() {
    this.blocker = null;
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
    if (!modifier.actsOn(target)) return false;
    // a modifier that is an item must be in my hand
    if (modifier !== attacker && modifier.inContainer && !(modifier.parent === attacker.id && modifier.slot === -4)) return false;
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
      if (this.blocker) attacker.blocker = this.blocker;
      return this.blocker !== null;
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
      world.emit('hit', target.id, modifier.id);
      world.emit('hitBy', modifier.id, attacker.id);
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
