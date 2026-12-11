// The effects of game.dl: what a record's `fx` names says happens when something happens to an entity of that
// record — particles to show, how hard the camera shakes, how much a figure wobbles, how long a phone vibrates —
// and what an entity emits while it stands there (smoke, fog, fire).
//
// The tables are read as they are: `particles` holds 39 particle records, `fx` 188 effect lists. `sounds` names what
// is heard, one of the list by chance; the sounds themselves are made by src/sounds.js. How the records become motion is the original's (GameContext.h,
// ParticleEffect.b/d, Effect.a, Emitter.c, StateEmitter; docs/original-behaviour.md, §7h): what a record writes
// under any other name (minOffset, maxSpeed, …) the original never reads, and neither does this.
//
// Status emitters follow Effects.g (Lq6/h;): Freezing while temperature < -1, Burning while temperature > 50,
// Infecting while infection > 0, Injured while what can be saved lies at health 0. They are independent, and each
// has one countdown for everything in that state.
//
// Which lists an entity has: the one named like its record, then the ones its record's `fx` names (listsOf).
const range = (v, fallback = 0) => {
  if (typeof v === 'number') return [v, v];
  if (typeof v === 'string') {
    const parts = v.trim().split(/\s+/).map(Number);
    return parts.length >= 2 ? [parts[0], parts[1]] : [parts[0], parts[0]];
  }
  return [fallback, fallback];
};
const vector = (v, fallback) => (typeof v === 'string' ? v.trim().split(/\s+/).map(Number) : fallback);

/** One particle record of game.dl (GameContext.h): every key the original reads, with its default. */
function readParticle(r) {
  return {
    id: r.id,
    sprite: r.sprite ?? r.id, // the picture's name: the record's own when it gives none
    amount: range(r.amount, 1),
    time: range(r.time, 1),
    delay: range(r.delay, 0),
    fadeInTime: range(r.fadeInTime, 0),
    size: range(r.size, 1),
    startSize: range(r.startSize, 1),
    endSize: range(r.endSize, 1),
    offsetX: range(r.offsetX, 0),
    offsetY: range(r.offsetY, 0),
    offsetZ: range(r.offsetZ, 0),
    velX: range(r.velX, 0),
    velY: range(r.velY, 0),
    velZ: range(r.velZ, 0),
    gravity: range(r.gravity, 0)[0],
    startColor: vector(r.startColor, [1, 1, 1, 1]),
    endColor: vector(r.endColor, [1, 1, 1, 0]),
    interpolation: r.interpolation ?? 'linear',
    light: Number(r.light ?? 0), // it lights the place: a spot light² / 4 cells wide (src/night.js)
  };
}

/** One effect (GameContext.k): what a reaction, a footstep, or one burst of an emitter plays. */
function readEffect(c) {
  return {
    particles: String(c.particles ?? '').split(/\s+/).filter(Boolean),
    sounds: String(c.sounds ?? '').split(/\s+/).filter(Boolean),
    volume: Number(c.volume ?? 1),
    x: Number(c.x ?? 0),
    y: Number(c.y ?? 0),
    height: Number(c.height ?? 0),
    scale: Number(c.scale ?? 1),
    attach: c.attach === true,
    vibrate: range(c.vibrate, 0),
    shake: range(c.shake, 0),
    wobble: range(c.wobble, 0),
  };
}

/** An effect played again and again (Emission): every `rate` seconds, for `duration` seconds (0: for ever). */
const readEmission = (c, duration) => ({ ...readEffect(c), rate: range(c.rate, 1), duration: Number(c.duration ?? duration) });

/** The particle and effect tables of a parsed game.dl. */
export function readEffects(game) {
  const particles = new Map();
  for (const p of game.particles?.[0]?.children ?? []) if (p.tag === 'particle') particles.set(p.id, readParticle(p));
  const fx = new Map();
  for (const f of game.fx ?? []) {
    const entry = { id: f.id, react: new Map(), emit: [], footsteps: null, cause: new Map() };
    for (const c of f.children ?? []) {
      // `on` may name several events ("Attack Hit")
      const on = String(c.on ?? '').split(' ').filter(Boolean);
      if (c.tag === 'react') for (const name of on) entry.react.set(name, readEffect(c));
      else if (c.tag === 'emit') entry.emit.push(readEmission(c, 0));
      else if (c.tag === 'footsteps') entry.footsteps = readEffect(c);
      else if (c.tag === 'cause') for (const name of on) entry.cause.set(name, readEmission(c, 1));
    }
    fx.set(f.id, entry);
  }
  return { particles, fx };
}

/** What the simulation's events are called in the sheet's `on` names. */
// (`explode`: what bursts plays its Attack. An event happens to the first of its pair, but for the ones SECOND names.)
const ON = {
  hit: 'Hit', hurt: 'Hit', death: 'Dead', attack: 'Attack', shoot: 'Attack', explode: 'Attack', heal: 'Heal', extract: 'Extract', extractFailed: 'Failed', toolFull: 'Denied', link: 'Link', eat: 'Consume', consume: 'Consume', craft: 'Craft',
  crafted: 'Crafted', equip: 'Equip', pick: 'Pick', strip: 'Pick', dropItem: 'Drop', denied: 'Denied', switch: 'Switch',
  rotate: 'Rotate', view: 'View', drag: 'Drag', respawn: 'Respawn',
};

/** The events that are the second one's: what is put down, and the tool that draws or fails to. */
const SECOND = new Set(['dropItem', 'extractFailed']);

/** At most this many emitters run on one entity (Emitter). */
const EMITTERS = 10;
/** The lists of the states, and who is in each (Effects.g). */
const STATES = [
  ['Freezing', (e) => e.temperature < -1],
  ['Burning', (e) => e.temperature > 50],
  ['Infecting', (e) => e.infection > 0],
  ['Injured', (e) => e.health <= 0 && e.dna.savable],
];
// How fast the swing of a walk turns, in radians per cell walked (EntityRenderer.q: the sine of 212.06 times the
// sum of displacement x frame time; the player's displacement is its speed x 0.02, anyone else's its speed x the
// frame time on both axes). A step falls each time the swing enters its first frame, under -0.5.
const SWING = 212.05751;
const SWING_PLAYER = SWING * 0.02;
const SWING_OTHER = (SWING * Math.SQRT2) / 60;
/** The displacement per frame under which nothing walks. */
const STANDING = 0.005;

/** A value of a range the sheet gives as "a b" (or one number). */
const between = ([a, b]) => a + Math.random() * (b - a);

export class Effects {
  /**
   * @param tables  what readEffects returned
   * @param particles  the Particles renderer
   * @param hooks  { shake(seconds), wobble(entity, seconds), vibrate(seconds),
   *   sound(name, entity, volume), place(entity) → [x, y, z] (y: how high
   *   it stands), size(entity) → how many cells its sprite is wide }
   */
  constructor(tables, particles, hooks) {
    this.tables = tables;
    this.particles = particles;
    this.hooks = hooks;
    this.lastSeq = -1;
    this.emitters = new Map(); // entity id -> { dna, list: [{ effect, left, age }], x, y, swing, frame }
    this.states = this.stateEmitters();
    this.shown = 0; // how many reactions were played (the tools read this)
    this.onEvent = null; // called for every event of the simulation, before it is played
    this.byOn = new Map();
  }

  /**
   * The effect lists of a record (DnaEffects.<init>, Lq6/e;): the list named like the record itself, when there is
   * one, then every list its `fx` names. Nothing else: a record's sprite, or what it does when it bursts, names none.
   */
  listsOf(dna) {
    let lists = this.byOn.get(dna);
    if (!lists) {
      lists = [dna.name, ...dna.fx].map((name) => this.tables.fx.get(name)).filter(Boolean);
      this.byOn.set(dna, lists);
    }
    return lists;
  }

  stateEmitters() {
    return STATES.map(([id, holds]) => ({ holds, list: (this.tables.fx.get(id)?.emit ?? []).slice(0, EMITTERS).map((effect) => ({ effect, left: between(effect.rate) })) }));
  }

  /** Effect.a: what one effect shows on an entity. */
  play(effect, entity) {
    if (effect.particles.length) {
      const [x, y, z] = this.hooks.place(entity);
      const size = this.hooks.size(entity);
      for (const name of effect.particles) {
        const def = this.tables.particles.get(name);
        if (!def) continue;
        const [least, most] = def.amount;
        const n = least + Math.floor((most - least) * Math.random());
        for (let i = 0; i < n; i++) this.particles.spawn(def, [x + effect.x, y + effect.height, z + effect.y], { scale: effect.scale, size, follow: effect.attach ? entity : null });
      }
    }
    if (effect.sounds.length) this.hooks.sound?.(effect.sounds[Math.floor(Math.random() * effect.sounds.length)], entity, effect.volume);
    if (effect.vibrate[1] > 0) this.hooks.vibrate(between(effect.vibrate));
    if (effect.shake[1] > 0) this.hooks.shake(between(effect.shake));
    if (effect.wobble[1] > 0) this.hooks.wobble(entity, between(effect.wobble));
  }

  /** The emitters of an entity: what its lists emit, and the causes others left on it. */
  stateOf(e) {
    let state = this.emitters.get(e.id);
    if (!state || state.dna !== e.dna) {
      const list = this.listsOf(e.dna).flatMap((l) => l.emit).slice(0, EMITTERS).map((effect) => ({ effect, left: between(effect.rate), age: 0 }));
      this.emitters.set(e.id, (state = { dna: e.dna, list, x: e.x, y: e.y, swing: 0, frame: 1 }));
    }
    return state;
  }

  /** Something happened to an entity: play what its record says happens then. */
  react(entity, on, other = null) {
    for (const list of this.listsOf(entity.dna)) {
      const effect = list.react.get(on);
      if (effect) {
        this.play(effect, entity);
        this.shown++;
      }
      const cause = other && list.cause.get(on);
      if (!cause) continue;
      const { list: emitters } = this.stateOf(other);
      if (emitters.length < EMITTERS) emitters.push({ effect: cause, left: between(cause.rate), age: 0 });
    }
  }

  /** What the simulation did since the last call: every event becomes the reaction its record names. */
  consume(sim) {
    const burst = new Set(); // a bomb says twice that it bursts, for what it struck and for itself: it is seen once
    for (const ev of sim.events) {
      if (ev.seq <= this.lastSeq) continue;
      this.lastSeq = ev.seq;
      this.onEvent?.(ev);
      if (ev.type === 'explode') {
        if (burst.has(ev.a)) continue;
        burst.add(ev.a);
      }
      if (ev.type === 'waveEnd' || ev.type === 'battleEnd') {
        const on = ev.type === 'waveEnd' ? 'WaveComplete' : ev.a === 1 ? 'GameOverWin' : 'GameOverLose';
        for (const e of sim.entities) if (e.valid() && e.dna.gameState !== 0 && !e.inContainer) this.react(e, on);
        continue;
      }
      const on = ON[ev.type];
      if (!on) continue;
      const second = sim.entity(ev.b);
      const entity = SECOND.has(ev.type) ? second : ev.type === 'extract' ? this.handOf(sim.entity(ev.a), sim) : sim.entity(ev.a);
      this.hear(entity, on, ev.type === 'attack' || ev.type === 'shoot' ? second : null);
      // what mends is heard as what is mended is, the hammer as the wall (ModifyTask)
      if (ev.type === 'heal' && second !== entity) this.hear(second, on);
    }
  }

  /** The thing in an entity's hand. */
  handOf(entity, sim) {
    return entity ? (sim.itemsOf(entity).find((i) => i.slot === -4) ?? null) : null;
  }

  /**
   * An event reached an entity. The original's page only hears of what its session shows it — what is near its player,
   * and of what others carry only what they wear or hold (Entity.A) — and plays it in the entity's frame, which a thing
   * in a slot of a backpack does not get (GameScene.N 0x00bb).
   */
  hear(entity, on, other = null) {
    if (entity?.dna && (!entity.inContainer || entity.equipped) && (this.hooks.hears?.(entity) ?? true)) this.react(entity, on, other);
  }

  /** Per frame: the emitters of everything that stands in the world, its footsteps, and the states'. */
  update(dt, sim) {
    for (const { list } of this.states) for (const emitter of list) emitter.left -= dt;
    const here = [];
    for (const e of this.hooks.around?.(sim) ?? sim.entities) {
      if (e.removed || e.inContainer || e.dna === null) continue;
      here.push(e);
      // what it wears and holds has a frame too (GameScene.N): a lit torch smokes in the hand
      if (e.container) for (const item of sim.itemsOf(e)) if (item.equipped && item.dna) here.push(item);
    }
    for (const e of here) {
      const state = this.stateOf(e);
      // Emitter.c: `rate` is the time between two bursts, in seconds — a countdown, started at the rate
      state.list = state.list.filter((emitter) => {
        emitter.left -= dt;
        if (emitter.left <= 0) {
          this.play(emitter.effect, e);
          emitter.left = between(emitter.effect.rate);
        }
        emitter.age += dt;
        return !(emitter.effect.duration > 0 && emitter.age > emitter.effect.duration);
      });
      if (this.stepped(state, e, dt, sim)) {
        const step = this.tables.fx.get(e.ground?.name)?.footsteps; // Effects.d: the list named like the ground
        if (step) this.play(step, e);
      }
      // the status lists are not a record's own: every entity in that state emits what they say
      for (const { holds, list } of this.states) for (const emitter of list) if (emitter.left <= 0 && holds(e)) this.play(emitter.effect, e);
    }
    for (const { list } of this.states) for (const emitter of list) if (emitter.left <= 0) emitter.left = between(emitter.effect.rate);
    if (this.emitters.size > 4000) for (const id of this.emitters.keys()) if (!sim.byId.has(id)) this.emitters.delete(id);
  }

  /** Does this entity put a foot down this frame? (EntityRenderer.q) */
  stepped(state, e, dt, sim) {
    const walked = Math.hypot(e.x - state.x, e.y - state.y);
    state.x = e.x;
    state.y = e.y;
    if (!(e.dna.speed > 0) || e.projectile || walked > 1) return false; // a jump to another place is no step
    const perCell = e === sim.player ? SWING_PLAYER : SWING_OTHER;
    state.swing += walked * perCell;
    const moving = ((walked / dt) * perCell) / SWING > STANDING;
    const frame = moving ? Math.floor(Math.sin(state.swing) + 1.5) : 1;
    const stepped = frame === 0 && state.frame !== 0;
    state.frame = frame;
    return stepped;
  }

  reset() {
    this.lastSeq = -1;
    this.emitters.clear();
    this.states = this.stateEmitters();
    this.particles.clear();
  }
}
