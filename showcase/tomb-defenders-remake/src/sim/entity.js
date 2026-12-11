// One entity of the simulation, with the original's per-frame, per-second and per-minute code.
//
// Every method is the original's, read off the bytecode: Entity.l1 / p0 / O / k0 / q0 / l0 / o0 / s / E / K / M /
// G0 / H0 / w / z / y / e0 / L / f / g / i0 / Y / W. Offsets and the two readings that differ from the behaviour
// document are in research/krafteers/dump/verify-tick.md and verify-combat.md.
//
// Arithmetic is done in double precision; the original uses 32-bit floats for positions and vitals, so the last
// digits can differ.
import { ON } from './objectives.js';
import { ACTION, filterMatches, shares } from './dna.js';
import { ConsumeTask, EvadeTask, ModifyTask } from './tasks.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const round = (v) => Math.floor(v + 0.5); // Math.round
/** How many times the original's pace the player walks: the remake's own, its owner found the original's slow. */
export const PLAYER_PACE = 2;
const trunc = (v) => Math.trunc(v); // float-to-int

export class Entity {
  constructor(world, id, dna, x, y) {
    this.world = world;
    this.id = id;
    this.dna = dna;
    this.active = true;
    this.removed = false;
    this.dead = false;
    this.moveGoal = null; // the cell a player's walk ends on (see arrive)
    this.steer = null; // { x, y }: the way a player's stick or keys push it, a unit vector, or null
    this.respawnHold = 0; // Entity.Z: seconds after a respawn in which it takes no movement order
    // position state (Lt7/j;): p, q, r (ground height), s (facing), t (terrain level), v, w (this frame's step)
    this.x = x;
    this.y = y;
    this.height = 0;
    this.terrainLevel = 0;
    this.altitude = 0;
    this.facingX = 0;
    this.facingY = 1;
    this.vx = 0;
    this.vy = 0;
    // life state (Lt7/g;)
    this.health = dna.maxHealth;
    this.stamina = dna.maxStamina;
    this.infection = 0;
    this.temperature = 0;
    this.counter = 0;
    this.waveFlag = false; // LifeState.s bit 64
    this.age = 0;
    // Entity fields
    this.phase = 0; // z — drawn in applyDna, as Entity.Z0 does
    this.hasAI = false; // L
    this.awake = true; // K
    this.aiTimer = 0; // F
    this.slow = 1; // S
    this.damageScale = 1; // U
    this.reach = null; // H
    this.inReach = false; // I
    this.path = null; // w
    this.node = null; // x
    this.ground = null; // V
    this.modifierTimer = 0; // J
    this.lastAttacker = null; // P
    this.blocker = null; // b0
    this.chaseTarget = null; // a0
    this.foodTarget = null; // c0
    this.evadeTarget = null; // d0
    this.followTarget = null; // e0
    this.wander = 0; // f0
    this.task = null;
    this.projectile = null; // Q
    this.owner = -1; // LinkState.q
    this.linkMode = 0; // LinkState.o: 1 follows its owner, 2 guards where it stands (4 inside, 8 mounted: not in the remake)
    this.linkOwner = -1; // LinkState.p
    this.parent = -1; // PickState.o
    this.slot = 0; // PickState.p
    this.countdownTimer = 0; // Y
    // containers and the player (the remake's own bookkeeping)
    this.container = null; // EntityContainer (Lp7/d;)
    this.player = false; // driven by commands, not by the AI
    this.viewing = -1; // PlayerState.p: the container being looked into
    // for the view only
    this.attackAt = -100;
    this.attackKind = '';
    this.movedAt = -100;
    this.spawnedAt = world.time;
    this.applyDna();
  }

  /** Entity.Z0: a record is assigned. */
  applyDna() {
    const d = this.dna;
    this.phase = this.world.rng.f(58);
    this.awake = true;
    this.hasAI = d.speed > 0 || d.starve || !!d.activeHours || !!d.cast || !d.chase.empty;
  }

  get cellX() {
    return round(this.x);
  }

  get cellY() {
    return round(this.y);
  }

  get inContainer() {
    return this.parent >= 0;
  }

  /** PickState.e: in an equipment slot. */
  get equipped() {
    return this.slot < 0 && this.slot !== -128;
  }

  /** PickState.f: sitting in an inventory slot. */
  get sitting() {
    return this.parent >= 0 && this.slot >= 0;
  }

  /**
   * D0: may be acted on — active, not removed, and not dead, except that one whose record is `savable` (the
   * players and the story's krafteer) still counts while it is down: it can be healed.
   */
  valid() {
    return this.active && !this.removed && this.dna !== null && (!this.dead || this.dna.savable);
  }

  /** Down: dead, but its record is `savable`, so it stays where it fell until it is healed or respawns. */
  get down() {
    return this.dead && this.dna !== null && this.dna.savable;
  }

  /** F0 / E0 / x0: the same test. */
  canBeSeen() {
    return this.active && !this.removed && !this.dead && this.dna !== null;
  }

  /** AbstractEntity.f: Chebyshev below a radius of 2, Euclidean from 2 on. */
  within(x, y, r) {
    if (r < 2) return round(Math.max(Math.abs(x - this.x), Math.abs(y - this.y))) <= r;
    return (x - this.x) ** 2 + (y - this.y) ** 2 <= r * r;
  }

  /** Entity.s0: within my own action range. */
  inActionRange(x, y) {
    return this.within(x, y, this.dna.actionRange);
  }

  /** Entity.t0: may I act on that entity from here? */
  canTouch(target) {
    return this.id === target.id || this.parent === target.id || this.inActionRange(target.x, target.y);
  }

  /** Entity.u0: is the target within r of me (or in my container)? */
  targetWithin(target, r) {
    return target.parent === this.id || target.within(this.x, this.y, r);
  }

  /** Entity.w: does my record act on that entity? My modify mask against its group, or my chase filter. */
  actsOn(target) {
    return shares(this.dna.modify, target.dna.group) || (!this.dna.chase.empty && filterMatches(this.dna.chase, target.dna));
  }

  /** Entity.z: may I, with my mobility, go on the ground that entity is on? (Mine against its ground — not its against mine.) */
  surfaceAllows(target) {
    return this.dna.mobility <= 0 || target.ground === null || target.ground.surface <= 0 || (target.ground.surface & this.dna.mobility) > 0;
  }

  /** Entity.y: is the cell reachable for my mobility? */
  cellReachable(x, y) {
    if (this.dna.mobility <= 0) return true;
    const ground = this.world.grid.dnaAt(round(x), round(y));
    return ground === null || ground.surface <= 0 || (ground.surface & this.dna.mobility) > 0;
  }

  /** Entity.p1: is there a path left to walk? */
  hasPath() {
    return this.path !== null && this.path.steps.length > 0;
  }

  /** Entity.e0: the equipped item that acts on the target's group, else myself. */
  weaponFor(target) {
    for (const item of this.world.itemsOf(this)) {
      if (item.equipped && shares(item.dna.modify, target.dna.group)) return item;
    }
    return this;
  }

  /** Entity.L: my owner (a projectile's shooter), else my holder, else myself. */
  principal() {
    if (this.owner > 0) {
      const owner = this.world.entity(this.owner);
      if (owner) return owner;
    }
    return this.holder() ?? this;
  }

  /** LinkState.i: linked to someone. */
  get linked() {
    return this.linkOwner >= 0;
  }

  /** LinkState.e: I go along with my owner. */
  get following() {
    return this.linkOwner >= 0 && this.linkMode === 1;
  }

  /** LinkState.f: I guard where I stand. */
  get guarding() {
    return this.linkOwner >= 0 && this.linkMode === 2;
  }

  /** LinkState.k. */
  unlink() {
    this.linkMode = 0;
    this.linkOwner = -1;
  }

  /** Entity.c0: what my ModifyTask is on, or null. */
  target() {
    return this.task instanceof ModifyTask ? this.task.target : null;
  }

  /** Entity.g0: the entity whose container I am in. */
  holder() {
    return this.parent >= 0 ? this.world.entity(this.parent) : null;
  }

  /** Entity.f0: the entity I am carried along by, if any. Nothing is mounted in the remake, so only a follow chain. */
  carrier() {
    if (this.followTarget && this.followTarget.valid()) return this.followTarget.carrier();
    return null;
  }

  /**
   * The records of what I wear on the head, torso, legs and feet (slots −1, −2, −3, −5: not the hand) — and only
   * when my record's container is a stash, a player's. Entity.K 0x0004–0x0027, Entity.o0 0x0025–0x004a.
   */
  worn() {
    if (!this.dna.container?.stash || !this.container) return [];
    const out = [];
    for (const slot of [-1, -2, -3, -5]) {
      const item = this.container.first(slot);
      if (item) out.push(item.dna);
    }
    return out;
  }

  /**
   * Entity.K: damage resistance — my record's resistDamage plus the resistCOLD of what I wear (0x002a–0x003b read
   * field Y, which the sheet's compiler fills from `resistCold`; W is `resistDamage`) — capped at 1.
   */
  resist() {
    let r = this.dna.resistDamage;
    for (const dna of this.worn()) r += dna.resistCold;
    return Math.min(1, r);
  }

  /** Entity.x(item, slot): may I take that item into that slot? */
  canTake(item, slot) {
    if ((item.dna.actions & ACTION.pick) === 0) return false;
    if (!this.container || slot === -128) return false;
    return this.container.fits(slot, 1, item.dna);
  }

  /** Entity.q(item): the item goes into the slot its record finds for it. */
  stow(item) {
    const slot = this.container.find(item.dna);
    return slot !== -128 && this.putItem(item, slot);
  }

  /** Entity.r(item, slot): the item goes into my container, out of whoever held it. */
  putItem(item, slot) {
    const from = item.holder();
    if (from?.container) from.container.remove(item);
    this.container.put(item, slot);
    item.x = this.x;
    item.y = this.y;
    this.world.grid.leave(item);
    return true;
  }

  /**
   * Entity.V(item, slot): equip. What was in the slot goes where the item came from (when it came from my
   * container), else into a slot of its own; with no slot left it is dropped at my feet.
   */
  equipItem(item, slot) {
    const old = this.container.first(slot);
    const from = item.parent === this.id && item.slot !== slot ? item.slot : -128;
    if (from !== -128) this.container.remove(item); // its slot is free before the old item goes into it
    if (old && old !== item) {
      const target = from !== -128 ? from : this.container.find(old.dna);
      if (target === -128) this.dropItem(old, this.x, this.y);
      else this.putItem(old, target);
    }
    return this.putItem(item, slot);
  }

  /** Entity.v(item, slot): is that the slot the item's record equips to? */
  fitsSlot(item, slot) {
    return item.dna.equip === slot;
  }

  /** Entity.R(item, x, y): the item leaves my container and lies at (x, y); a record with `splash` turns into it. */
  dropItem(item, x, y) {
    const world = this.world;
    if (!world.canPlace(item.dna, x, y)) return false;
    const splash = item.dna.splash;
    if (!splash) world.emit('dropItem', this.id, item.id);
    else if (splash.dnaId === 0 || !world.morph(item, splash)) {
      world.remove(item); // J0 0x0020–0x0067: it turns while it is still held, and what cannot be held is gone
      return true;
    }
    world.detach(item, x, y);
    return true;
  }

  /** Entity.N(n, item): a tool wears by its health; at zero it is put down at its holder's feet. */
  wear(n, item) {
    item.health -= n;
    if (item.health > 0) return;
    item.health = 0;
    const holder = item.holder() ?? this;
    if (!holder.dropItem(item, holder.x, holder.y)) this.world.remove(item);
    this.world.emit('toolBroken', holder.id, item.dna.dnaId);
  }

  /**
   * Entity.t(station, product, index, cb): may I make that product from that recipe of its record, here and now?
   * `cb` = { instant, morph, consumed, tool } is filled with what the craft will use.
   */
  recipeCheck(station, product, index, cb) {
    const recipe = product.recipe?.[index];
    if (!recipe || !this.container) return false;
    cb.morph = false;
    cb.consumed.length = 0;
    cb.tool = null;
    for (const { count, dna } of recipe) {
      if (dna.dnaId === this.dna.dnaId) continue; // the crafter itself
      if (dna.dnaId === station.dna.dnaId) {
        if (count > 0) cb.morph = true; // the station becomes the product
        continue;
      }
      if (cb.instant) continue;
      const list = this.container.take(dna.dnaId, Math.max(count, 1));
      if (list.length < count) return false;
      if (count > 0) cb.consumed.push(...list);
      else {
        for (const item of list) {
          cb.tool = item;
          if (item.equipped) break; // a tool already in the hand is the one used
        }
      }
    }
    return true;
  }

  /** Entity.M: this frame's distance. */
  stepDistance() {
    let v = this.dna.speed * this.slow;
    if (this.stamina === 0) v *= 0.75;
    if (this.player || this.following) v *= PLAYER_PACE; // and whoever comes along keeps up
    return v > 0 ? v : 0.1;
  }

  /**
   * Entity.E: apply deltas, clamped; true when any of the four whole-number values changed.
   * The stored values stay fractional.
   */
  applyDeltas(dHealth, dStamina, dInfection, dTemperature) {
    if (dHealth === 0 && dStamina === 0 && dInfection === 0 && dTemperature === 0) return false;
    const d = this.dna;
    const oh = this.health;
    const os = this.stamina;
    const oi = this.infection;
    const ot = this.temperature;
    this.health = clamp(oh + dHealth, 0, d.maxHealth);
    this.stamina = clamp(os + dStamina, 0, d.maxStamina);
    this.infection = clamp(oi + dInfection, 0, 100);
    this.temperature = clamp(ot + dTemperature, -100, 100);
    const changed =
      trunc(oh) !== trunc(this.health) || trunc(os) !== trunc(this.stamina) || trunc(oi) !== trunc(this.infection) || trunc(ot) !== trunc(this.temperature);
    if (changed && this.dead && this.health > 0) this.dead = false;
    return changed;
  }

  /**
   * Entity.G0: I (the attacker) act on `target` with `modifier` — my weapon, my own record for a bite, or the
   * projectile itself when it lands. True when the target's vitals changed.
   */
  hit(target, modifier) {
    if (modifier.dna.equip !== 0 && !modifier.equipped) return false;
    const credit = modifier.principal();
    if (modifier.dna.modifyRange > 0) return this.burst(modifier, credit, modifier.dna.modifyRange);
    let k = (this.stamina / this.dna.maxStamina) * 2;
    if (k > 1) k = 1;
    if (!(k > 0)) k = 0.1;
    const resist = modifier.dna.modifyHealth < 0 ? 1 - target.resist() : 1;
    let counter = 1;
    if (this.dna.counterMode === 1) counter = 1 + this.counter / 100;
    k = k * counter;
    k = k * this.damageScale;
    k = k * target.damageScale;
    const m = modifier.dna;
    const dHealth = m.modifyHealth * k * resist;
    const dStamina = m.modifyStamina * k;
    const dInfection = m.modifyInfection * k;
    const dTemperature = m.modifyTemperature * k;
    target.awake = true;
    if (credit !== target) target.lastAttacker = credit; // what one does to oneself is nobody's kill
    return target.applyDeltas(dHealth, dStamina, dInfection, dTemperature);
  }

  /**
   * Entity.H0: `modifier` bursts over everything of its `modify` groups within `range` of itself.
   * `credit` is recorded as the last attacker. True when anything was in range.
   */
  burst(modifier, credit, range) {
    if (range <= 0) return false;
    const victims = this.world.queryRadius(modifier, range, modifier.dna.modify);
    if (victims.length === 0) return false;
    const rng = this.world.rng;
    const m = modifier.dna;
    const health = m.modifyHealth * modifier.damageScale * rng.e(1, 1.05);
    const stamina = m.modifyStamina * modifier.damageScale * rng.e(1, 1.05);
    const infection = m.modifyInfection * rng.e(1, 1.05);
    const temperature = m.modifyTemperature * rng.e(1, 1.05);
    for (const victim of victims) {
      if (victim === modifier) continue;
      victim.awake = true;
      const resist = m.modifyHealth < 0 ? 1 - victim.resist() : 1;
      if (victim.applyDeltas(health * resist, stamina, infection, temperature)) {
        victim.lastAttacker = credit;
        this.world.emit('hit', victim.id, modifier.id);
      }
    }
    if (m.modifyExplode) {
      this.world.emit('explode', modifier.id, credit?.id ?? -1);
      modifier.health = 0;
    }
    return true;
  }

  /** Entity.s: the ground under me, and how high above it I am drawn. */
  settle() {
    const d = this.dna;
    if (d === null) return;
    const world = this.world;
    const cx = this.cellX;
    const cy = this.cellY;
    const terrain = world.terrainAt(cx, cy);
    const cell = world.grid.dnaAt(cx, cy);
    const carrier = this.carrier();
    if (carrier && (carrier.dna.surface & 16) !== 0) this.ground = carrier.dna;
    else this.ground = cell === null || cell === d ? terrain : cell;
    if (this.ground === null) return;
    this.terrainLevel = this.ground.terrainLevel;
    this.height = this.ground.height;
    if (d.speed > 0) {
      this.altitude = d.fly > 0 ? d.speed * this.slow : Math.max((d.speed * this.slow * (100 - this.ground.density)) / 100, 0.1);
    } else this.altitude = 0;
  }

  /** Entity.O: after a step, a starving record gains (or loses) the ground's stamina, 1 % of it per step. */
  walkStamina() {
    const ground = this.ground;
    if (ground === null || !this.dna.starve || ground.modifyStamina === 0) return;
    this.stamina = clamp(this.stamina + ground.modifyStamina * 0.01, 0, this.dna.maxStamina);
  }

  /** Entity.l0: counterMode 2 (a bomb) and 3 (a morph) count seconds. */
  countdown(dt) {
    const d = this.dna;
    if (d.counterMode !== 2 && d.counterMode !== 3) return;
    this.countdownTimer -= dt;
    if (this.countdownTimer > 0) return;
    this.countdownTimer = 1;
    this.counter++;
    if (this.counter < d.countdown) return;
    if (d.counterMode === 2) {
      this.burst(this, this, d.modifyRange);
      this.world.emit('explode', this.id, this.id);
      this.health = 0;
      this.counter = 0;
    } else if (d.morph) {
      const next = d.morph.dnas[this.world.rng.f(d.morph.dnas.length - 1)];
      if (next) this.world.morph(this, next);
    }
  }

  /** Entity.p0: one step along the path. */
  walk(dt) {
    const carrier = this.carrier();
    if (carrier) {
      this.x = carrier.x;
      this.y = carrier.y;
      this.settle();
      return;
    }
    if (this.steer) return this.push(dt);
    if (this.moveGoal && !this.hasPath()) return this.arrive(dt);
    if (!this.hasPath() || this.inReach) return;
    if (this.path.advance(this.stepDistance(), dt, this)) {
      this.movedAt = this.world.time;
      this.walkStamina();
      this.settle();
    }
  }

  /**
   * A step the way the player's stick or keys push (the original's JoyPad, Ly6/v;, which pushes a round body about):
   * what is in the way stops the push on that axis only, so the player slides along it.
   */
  push(dt) {
    const d = this.stepDistance() * dt;
    const { grid } = this.world;
    const x0 = this.x;
    const y0 = this.y;
    const inside = grid.walkable(this.dna, this.cellX, this.cellY);
    const free = (x, y) => grid.inside(round(x), round(y)) && (!inside || grid.walkable(this.dna, round(x), round(y)));
    const nx = x0 + this.steer.x * d;
    const ny = y0 + this.steer.y * d;
    const lead = (v) => Math.sign(v) * 0.2; // how thick the player is: the original's body is 0.25 round
    if (this.steer.x !== 0 && free(nx + lead(this.steer.x), y0)) this.x = nx;
    if (this.steer.y !== 0 && free(this.x, ny + lead(this.steer.y))) this.y = ny;
    this.facingX = this.steer.x;
    this.facingY = this.steer.y;
    this.vx = this.x - x0;
    this.vy = this.y - y0;
    if (this.vx === 0 && this.vy === 0) return;
    this.movedAt = this.world.time;
    this.walkStamina();
    this.settle();
  }

  /**
   * The end of a player's walk to a tapped cell: a path counts cell-to-cell distances, so one that started off a
   * cell's middle ends as far off the goal; the last stretch goes straight to the goal cell's middle. (The remake's:
   * the original's client moves its player itself and tells the world where it is, Entity.J.)
   */
  arrive(dt) {
    const g = this.moveGoal;
    const dx = g.x - this.x;
    const dy = g.y - this.y;
    const length = Math.sqrt(dx * dx + dy * dy);
    const reach = this.stepDistance() * dt;
    if (length <= reach || Math.max(Math.abs(dx), Math.abs(dy)) > 1.5 || !this.world.grid.walkable(this.dna, g.x, g.y)) {
      if (length <= reach) {
        this.x = g.x;
        this.y = g.y;
      }
      this.moveGoal = null;
      this.vx = 0;
      this.vy = 0;
    } else {
      this.facingX = dx / length;
      this.facingY = dy / length;
      this.vx = this.facingX * reach;
      this.vy = this.facingY * reach;
      this.x += this.vx;
      this.y += this.vy;
      this.movedAt = this.world.time;
      this.walkStamina();
    }
    this.settle();
  }

  /** Entity.k0: a projectile's flight. Every frame it hits while the target is within its own reach. */
  fly(dt) {
    const q = this.projectile;
    if (!q) return;
    const target = q.target;
    const flying = q.movement.advance(dt);
    this.x = q.movement.x;
    this.y = q.movement.y;
    if (target.valid() && this.canTouch(target) && this.hit(target, this)) {
      this.world.emit('attack', this.id, target.id);
      this.world.emit('hit', target.id, this.id);
    }
    if (target.dna.modifyBack && shares(target.dna.modify, this.dna.group)) {
      // The original's retaliation against the projectile calls a three-argument G0 that its dex does not define.
      // The remake applies the hit and credits the target, which is what the third argument appears to be for.
      // tools/sim-check.mjs shows that the battle island's records never take this branch.
      if (this.hit(target, this)) this.lastAttacker = target;
    }
    if (!flying) {
      if (q.cast.c) this.dead = true;
      this.projectile = null;
    }
  }

  /** Entity.r0: the current task. */
  runTask(dt) {
    const task = this.task;
    if (!task) return;
    if (task.step(this, dt)) {
      task.end(this);
      this.task = null;
      this.endReach();
    }
  }

  /** Entity.g1: drop the reach task and the path. */
  endReach() {
    this.moveGoal = null;
    this.inReach = false;
    this.reach = null;
    if (this.path) this.path.clear();
  }

  /** Entity.l1: one frame. */
  update(dt) {
    if (this.removed) return;
    if (this.dead) {
      this.steer = null;
      this.creditKiller();
      // l1 0x003d–0x0054: a savable one is not taken away. It stays down while its health is 0, and nothing
      // else of its frame runs; healed above 0 it is up again (also Entity.E 0x006e–0x007a).
      if (this.dna.savable) this.dead = this.health <= 0;
      else this.die();
      return;
    }
    if (this.respawnHold > 0) this.respawnHold -= dt;
    if (this.projectile) this.fly(dt);
    else if (this.dna.speed > 0) this.walk(dt);
    this.runTask(dt);
    if (this.aiTimer > 0) this.aiTimer -= dt;
    this.countdown(dt);
    if (this.health <= 0 && !this.dead) {
      this.dead = true;
      this.world.emit('death', this.id, this.lastAttacker?.id ?? -1);
      this.endReach();
    }
    // what takes a cell takes the one it is on
    const grid = this.world.grid;
    const n = this.node;
    if (grid.occupies(this.dna) ? n === null || n.x !== Math.round(this.x) || n.y !== Math.round(this.y) : n !== null) grid.place(this);
  }

  /** Entity.X0: an objective event — only a player's deeds count, and they carry a record's number. */
  objective(kind, dnaId) {
    if (this.player) this.world.emit('objective', kind, dnaId);
  }

  /** Entity.n0: the killer is told, and scores when the victim has counterMode and modifyCounter. */
  creditKiller() {
    const killer = this.lastAttacker;
    if (!killer || !killer.active || killer.dna === null) return;
    this.world.emit('kill', killer.id, this.id);
    killer.objective(ON.Dead, this.dna.dnaId);
    if (this.dna.counterMode !== 0 && this.dna.modifyCounter !== 0) {
      killer.counter = Math.min(100, killer.counter + this.dna.modifyCounter);
    }
    this.lastAttacker = null;
  }

  /**
   * Entity.m0(false) + f1 (what a death ends in, and what the player's「重生」asks for): what it carried falls or is lost, its drops and split pieces appear, and then it is
   * removed — or, when its record names where it respawns, it respawns.
   */
  die() {
    this.dead = false;
    const world = this.world;
    const rng = world.rng;
    const d = this.dna;
    // f1 0x0000–0x0078: each carried thing falls within 0.6 of the body when rand(100) is under the chance
    // (the split's dropItemsChance, else 100: everything falls); otherwise, or when it cannot fall there, it is lost
    const chance = d.split ? d.split.dropItemsChance : 100;
    for (const item of world.itemsOf(this)) {
      if (rng.d(100) >= chance) world.remove(item);
      else if (!this.dropItem(item, this.x + rng.e(-0.6, 0.6), this.y + rng.e(-0.6, 0.6))) world.remove(item);
    }
    // f1 0x0079–0x00ec: a record's drops; 0x00ed–0x0122: the pieces it splits into, unless it is carried
    for (const entry of d.drop) {
      if (rng.d(100) > entry.chance) continue;
      const item = world.scatter(this, entry.item, entry.radius, { always: entry.always });
      if (item) world.emit('drop', item.id, this.id);
    }
    if (d.split && !this.inContainer) {
      for (const piece of d.split.pieces) {
        for (let i = 0; i < piece.count; i++) {
          const item = world.scatter(this, piece.item, d.split.radius, { always: true });
          if (item) world.emit('drop', item.id, this.id);
        }
      }
    }
    if (d.respawn) this.respawn();
    else world.remove(this);
  }

  /**
   * Entity.S0: back to life at the nearest thing its record names (World.e: one cell further on both axes), else
   * at the map's start position; full health and stamina, nothing in hand, no task. For one second it takes no
   * movement orders (the field Z).
   */
  respawn() {
    const world = this.world;
    const d = this.dna;
    this.respawnHold = 1;
    const at = world.respawnPlace(this);
    this.task = null;
    this.endReach();
    this.viewing = -1;
    this.lastAttacker = null;
    world.moveTo(this, at.x, at.y);
    this.health = d.maxHealth;
    this.stamina = d.maxStamina;
    this.infection = 0;
    if (d.counterMode === 1) this.counter = 0;
    world.emit('respawn', this.id, this.id);
    this.objective(ON.Respawn, d.dnaId);
  }

  /** Entity.q0: the reach task's path step, once per second. */
  reachStep() {
    if (!this.reach) return;
    if (!this.reach.step()) this.endReach();
  }

  /** Entity.i0: the decision, once per second, and at most every 10–20 s. */
  decide() {
    if (!this.hasAI || !this.awake || this.sitting) return;
    if (this.aiTimer > 0) return;
    const world = this.world;
    const rng = world.rng;
    this.aiTimer = rng.e(10, 20);
    if (this.chaseTarget?.valid()) return;
    if (this.foodTarget?.valid()) return;
    if (this.evadeTarget?.valid()) return;
    // 0x0047: a guard decides by Entity.X, everything else by Entity.Y
    if (this.guarding) this.chooseGuard();
    else this.choose();
    if (this.evadeTarget?.valid()) return this.begin(new EvadeTask(), { targetId: this.evadeTarget.id });
    if (this.foodTarget?.valid()) return this.begin(new ConsumeTask(), { targetId: this.foodTarget.id });
    if (this.blocker && !this.blocker.valid()) this.blocker = null;
    if (this.blocker) {
      return this.begin(new ModifyTask(), { targetId: this.blocker.id, modifierId: this.weaponFor(this.blocker).id });
    }
    if (this.chaseTarget?.valid()) {
      return this.begin(new ModifyTask(), { targetId: this.chaseTarget.id, modifierId: this.weaponFor(this.chaseTarget).id });
    }
    const follow = this.followTarget;
    if (follow?.valid()) {
      const distance = Math.sqrt((this.x - follow.x) ** 2 + (this.y - follow.y) ** 2);
      // 0x0110: something that moves is walked up to from half my range on; around something that stands I stroll
      // once I am farther than my range
      if (follow.dna.speed > 0) {
        if (distance >= this.dna.range * 0.5) return world.startReach(this, this, follow);
      } else if (distance > this.dna.range) {
        if (!this.reach) world.walkTo(this, follow.x + rng.g(-this.dna.range, this.dna.range), follow.y + rng.g(-this.dna.range, this.dna.range));
        return undefined;
      }
    }
    if (this.guarding) return undefined; // 0x0161: a guard does not stroll
    this.wander--;
    if (this.wander >= 0) return undefined;
    this.wander = rng.g(2, 12);
    const r = Math.max(1, this.dna.fly);
    const x = this.cellX + rng.g(-r, r);
    const y = this.cellY + rng.g(-r, r);
    if (world.grid.walkable(this.dna, x, y)) world.paths.direct(this, this.cellX, this.cellY, x, y);
    return undefined;
  }

  /** TaskManager.q: a new task replaces the current one, which is told that it has ended. */
  begin(task, message) {
    if (!task.start(this, message)) {
      this.world.emit('taskRefused', this.id, message.targetId);
      return;
    }
    if (this.task) this.task.end(this);
    this.task = task;
  }

  /** Entity.Y: pick a target. */
  choose() {
    const world = this.world;
    const d = this.dna;
    if (d.speed === 0) {
      this.chaseTarget = world.query(this, { filter: d.chase, limit: 'range', ground: false });
      return;
    }
    if (!d.evade.empty && !this.linked) {
      this.evadeTarget = world.query(this, { filter: d.evade, limit: 'range', ground: false });
      if (this.evadeTarget) return;
    }
    let hungry = false;
    let veryHungry = false;
    if (d.starve && !d.consume.empty) {
      const percent = (this.stamina * 100) / d.maxStamina;
      hungry = percent < 90;
      veryHungry = percent < 50;
    }
    if (veryHungry) {
      this.foodTarget = world.query(this, { filter: d.consume, limit: 'range', ground: false });
      if (this.foodTarget) return;
    }
    if (!d.chase.empty) {
      if (this.following) {
        // 0x00b9: with an owner I do not look for prey of my own — I defend (Entity.defend)
        if (this.defend(true)) return;
      } else {
        this.chaseTarget = world.query(this, { filter: d.chase, limit: d.targeting === 1 ? 'all' : 'range', ground: true });
        if (this.chaseTarget) return;
      }
    }
    if (hungry) {
      this.foodTarget = world.query(this, { filter: d.consume, limit: 'range', ground: false });
      if (this.foodTarget) return;
    }
    // 0x0174: with an owner, the owner is who I follow
    if (this.following) {
      this.followTarget = world.entity(this.linkOwner) ?? null;
      if (this.followTarget) return;
    }
    this.followTarget = null;
    if (!d.follow.empty) this.followTarget = world.query(this, { filter: d.follow, limit: 'greater', ground: true });
  }

  /**
   * The owner's part of Entity.Y (0x00b9) and Entity.X (0x0056), which are the same: an owner who is gone ends the
   * link; with a valid owner, the nearest thing in my view range that I act on and whose own target is my owner or
   * me (Entity$a, Entity$b), else what my owner is attacking, when I act on it. True when there is a target.
   */
  defend(ground) {
    const world = this.world;
    const owner = world.entity(this.linkOwner);
    if (!owner) {
      this.unlink();
      return false;
    }
    if (!owner.valid()) return false;
    const mine = (e) => {
      if (!this.actsOn(e)) return false;
      const its = e.target();
      return its === owner || its === this;
    };
    this.chaseTarget = world.query(this, { limit: 'range', ground, accept: mine });
    if (this.chaseTarget) return true;
    const theirs = owner.target();
    if (theirs && theirs !== this && theirs.valid() && this.actsOn(theirs)) {
      this.chaseTarget = theirs;
      return true;
    }
    return false;
  }

  /** Entity.X: what a guard picks — food within arm's reach when hungry, else whom to defend against. */
  chooseGuard() {
    const d = this.dna;
    this.evadeTarget = null;
    this.followTarget = null;
    this.blocker = null;
    if (d.starve && (this.stamina * 100) / d.maxStamina < 90 && !d.consume.empty) {
      this.foodTarget = this.world.query(this, { filter: d.consume, limit: 'action', ground: false });
      if (this.foodTarget) return;
    }
    this.defend(false);
  }

  /** Entity.o0: the vitals tick. */
  vitals() {
    if (this.dead) return;
    const d = this.dna;
    const sr = this.stamina / d.maxStamina;
    const body = this.temperature / 100;
    const infection = this.infection / 100;
    let ambient = this.ground ? this.ground.temperature : 0;
    let coldResist = d.resistCold;
    let heatResist = d.resistHeat;
    let infectionResist = d.resistInfection;
    // 0x0025–0x0085: with a stash container, what is worn adds its own three — and only then is each capped at 1
    if (d.container?.stash) {
      for (const dna of this.worn()) {
        coldResist += dna.resistCold;
        heatResist += dna.resistHeat;
        infectionResist += dna.resistInfection;
      }
      if (coldResist > 1) coldResist = 1;
      if (heatResist > 1) heatResist = 1;
      if (infectionResist > 1) infectionResist = 1;
    }
    const cold = -clamp(coldResist + body, -1, 0);
    const heat = clamp(body - 0.5 - heatResist, 0, 1);
    const infectionOver = clamp(infection - infectionResist, 0, 1);
    const dStamina = d.healStamina - cold * 0.01 * d.maxStamina;
    let loss = 0;
    if (heat > 0) loss = d.maxHealth * 0.01;
    if (infectionOver > 0) loss += d.maxHealth * 0.01;
    let heal = 0;
    if (!(infectionOver > 0) && sr > 0.9) heal = d.healHealth;
    const dHealth = heal - loss;
    if (ambient < 0) ambient *= 1 - coldResist;
    const dTemperature = (ambient - this.temperature) * 0.05;
    const dInfection = this.infection > 0 ? -d.healInfection : 0;
    // The original tests the stamina ratio twice here (sr < 0.2 || sr > 0.01), so this is always 0.3.
    this.slow = sr < 0.2 || sr > 0.01 ? 0.3 : 1;
    const before = this.health;
    if (this.applyDeltas(dHealth, dStamina, dInfection, dTemperature) && this.health < before) {
      this.world.emit('hurt', this.id, this.id);
    }
  }

  /** Entity.W: the minute block — age, scatter spawns, morph, expiry. */
  evolve() {
    this.age++;
    if (this.removed || this.dna === null) return;
    const world = this.world;
    const d = this.dna;
    if (!this.inContainer && world.entities.length < 50000) {
      if (d.interval && d.interval.every > 0 && this.age % d.interval.every === 0) {
        world.scatter(this, d.interval.dnas[world.rng.f(d.interval.dnas.length - 1)], d.interval.radius, { free: true });
      }
      // (a0(): a record with `generate` puts an item into its container — not simulated)
    }
    if (this.inContainer) return;
    if (d.morph) {
      if (d.morph.delay > 0 && this.age % d.morph.delay === 0) {
        if (d.morph.dnas.length > 0) {
          const next = d.morph.dnas[world.rng.f(d.morph.dnas.length - 1)];
          if (d.morph.always || world.allowed(next)) world.morph(this, next);
        } else this.dead = true;
      }
    } else if (d.expire > 0 && this.age % d.expire === 0) {
      world.remove(this);
    }
    this.awake = true;
    if (d.activeHours) this.awake = world.hour >= d.activeHours[0] && world.hour <= d.activeHours[1];
    if (d.starve && this.health < d.maxHealth) this.awake = true;
  }
}
