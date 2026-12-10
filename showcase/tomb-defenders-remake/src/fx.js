// The effects of game.dl: what a record's `fx` names says happens when something happens to an entity of that
// record — particles to show, how hard the camera shakes, how much a figure wobbles, how long a phone vibrates —
// and what an entity emits while it stands there (smoke, fog, fire).
//
// The tables are read as they are: `particles` holds 39 particle records, `fx` 188 effect lists. `sounds` is
// ignored — the original's audio is not used. How the original turns a record's numbers into motion was not
// read off its bytecode, so the particle motion here is this file's reading of the field names (see
// src/particles.js); the numbers are the sheet's.
//
// Status emitters follow Effects.g (Lq6/h;): Burning while temperature > 50, Freezing while temperature < -1,
// Infecting while infection > 0. Its Injured emitter needs an entity with health ≤ 0 that is still shown; the
// remake does not show that one.
//
// Which lists an entity has: the ones its record's `fx` names, or — when it names none — the one named like its
// sprite. That second rule is read from the data, not from the bytecode: of the 152 records that name no list,
// 141 have a sprite whose name is one (every enemy, the portal, the campfire, the towers' shots), 11 have
// neither (terrains without effects, the raft, clothes), and none is reached by its record's name instead.
const range = (v, fallback = 0) => {
  if (typeof v === 'number') return [v, v];
  if (typeof v === 'string') {
    const parts = v.trim().split(/\s+/).map(Number);
    return parts.length >= 2 ? [parts[0], parts[1]] : [parts[0], parts[0]];
  }
  return [fallback, fallback];
};
const vector = (v, fallback) => (typeof v === 'string' ? v.trim().split(/\s+/).map(Number) : fallback);
const WHITE = [1, 1, 1, 1];
// a record that leaves `startColor` out (smoke, a fire's glow, a splash): white at half strength, so that it
// shows as a puff rather than a solid disc — the sheet does not say, this is the remake's reading
const PUFF = [1, 1, 1, 0.5];
const CLEAR = [1, 1, 1, 0];

/** One particle record of game.dl. */
function readParticle(r) {
  const def = {
    id: r.id,
    sprite: r.sprite ?? null,
    amount: typeof r.amount === 'string' ? range(r.amount) : typeof r.amount === 'number' ? [r.amount, r.amount] : [1, 1],
    time: range(r.time, 1),
    delay: range(r.delay, 0),
    startColor: vector(r.startColor, PUFF),
    endColor: vector(r.endColor, CLEAR),
    fadeInTime: range(r.fadeInTime, 0)[0],
    pow4: r.interpolation === 'pow4',
    gravity: 0,
    throw: false,
  };
  if (r.velX !== undefined || r.velY !== undefined || r.velZ !== undefined) {
    def.throw = true;
    def.offsetX = range(r.offsetX);
    def.offsetY = range(r.offsetY);
    def.offsetZ = range(r.offsetZ);
    def.velX = range(r.velX);
    def.velY = range(r.velY);
    def.velZ = range(r.velZ);
    def.size = range(r.size, 0.1);
    def.gravity = typeof r.gravity === 'number' ? r.gravity : 0;
  } else {
    def.minOffset = vector(r.minOffset, [-0.1, -0.1]);
    def.maxOffset = vector(r.maxOffset, [0.1, 0.1]);
    def.minDirection = vector(r.minDirection, [0, 0]);
    def.maxDirection = vector(r.maxDirection, [0, 0]);
    def.speed = range(r.minSpeed, 0);
    def.maxSpeed = range(r.maxSpeed, 0);
    def.startSize = typeof r.startSize === 'number' ? r.startSize : 0.5;
    def.endSize = typeof r.endSize === 'number' ? r.endSize : def.startSize;
  }
  return def;
}

/** The particle and effect tables of a parsed game.dl. */
export function readEffects(game) {
  const particles = new Map();
  for (const p of game.particles?.[0]?.children ?? []) if (p.tag === 'particle') particles.set(p.id, readParticle(p));
  const fx = new Map();
  for (const f of game.fx ?? []) {
    const entry = { id: f.id, react: new Map(), emit: [], footsteps: [], cause: [] };
    for (const c of f.children ?? []) {
      const names = String(c.particles ?? '').split(/\s+/).filter(Boolean);
      if (c.tag === 'react') entry.react.set(c.on, { particles: names, shake: Number(c.shake ?? 0), wobble: range(c.wobble, 0), vibrate: Number(c.vibrate ?? 0) });
      else if (c.tag === 'emit') entry.emit.push({ particles: names, rate: range(c.rate, 1), attach: c.attach === true, height: Number(c.height ?? 0), scale: Number(c.scale ?? 1) });
      else if (c.tag === 'footsteps') entry.footsteps.push({ particles: names });
      else if (c.tag === 'cause') entry.cause.push({ on: c.on, particles: names, rate: range(c.rate, 1), duration: Number(c.duration ?? 0) });
    }
    fx.set(f.id, entry);
  }
  return { particles, fx };
}

/** What the simulation's events are called in the sheet's `on` names. */
const ON = {
  hit: 'Hit', death: 'Dead', attack: 'Attack', shoot: 'Attack', heal: 'Heal', eat: 'Consume', consume: 'Consume', craft: 'Craft',
  crafted: 'Crafted', equip: 'Equip', pick: 'Pick', strip: 'Pick', dropItem: 'Drop', denied: 'Denied', switch: 'Switch',
  rotate: 'Rotate', view: 'View', drag: 'Drag', respawn: 'Respawn',
};

/** A value of a range the sheet gives as "a b" (or one number). */
const between = ([a, b]) => a + Math.random() * (b - a);

export class Effects {
  /**
   * @param tables  what readEffects returned
   * @param particles  the Particles renderer
   * @param hooks  { shake(amount, entity), wobble(entity, amount), vibrate(seconds), place(entity) → [x, y, z] }
   */
  constructor(tables, particles, hooks) {
    this.tables = tables;
    this.particles = particles;
    this.hooks = hooks;
    this.lastSeq = -1;
    this.emitters = new Map(); // entity id -> { entity, left: [fraction of a particle per emitter] }
    this.causes = []; // { entity, names, rate, left, time }
    this.steps = new Map(); // entity id -> seconds until its next footstep
    this.shown = 0; // how many reactions were played (the tools read this)
    this.onEvent = null; // called for every event of the simulation, before it is played
    this.byOn = new Map();
  }

  /** The effect lists of a record: the ones its `fx` names (else the one named like its sprite), and `Explosion` for a record that bursts. */
  listsOf(dna) {
    let lists = this.byOn.get(dna);
    if (!lists) {
      const names = dna.fx.length > 0 ? dna.fx : [dna.sprite?.name];
      lists = names.map((name) => this.tables.fx.get(name)).filter(Boolean);
      if (dna.modifyExplode) {
        const burst = this.tables.fx.get('Explosion');
        if (burst && !lists.includes(burst)) lists.push(burst);
      }
      this.byOn.set(dna, lists);
    }
    return lists;
  }

  /** One record of a list, or nothing. */
  burst(names, at, options) {
    for (const name of names) {
      const def = this.tables.particles.get(name);
      if (!def) continue;
      const amount = def.amount ?? 1;
      const n = Array.isArray(amount) ? Math.round(amount[0] + Math.random() * (amount[1] - amount[0])) : amount;
      for (let i = 0; i < n; i++) this.particles.spawn(def, at, options);
    }
  }

  /** Something happened to an entity: play what its record says happens then. */
  react(entity, on, other = null) {
    const place = this.hooks.place(entity);
    for (const list of this.listsOf(entity.dna)) {
      const r = list.react.get(on);
      if (r) {
        this.burst(r.particles, place, {});
        if (r.shake) this.hooks.shake(r.shake, entity);
        if (r.wobble[1] > 0) this.hooks.wobble(entity, r.wobble[0] + Math.random() * (r.wobble[1] - r.wobble[0]));
        if (r.vibrate) this.hooks.vibrate(r.vibrate);
        this.shown++;
      }
      for (const c of list.cause) if (c.on === on && other) this.causes.push({ entity: other, names: c.particles, rate: c.rate, left: between(c.rate), time: c.duration });
    }
  }

  /** What the simulation did since the last call: every event becomes the reaction its record names. */
  consume(sim) {
    for (const ev of sim.events) {
      if (ev.seq <= this.lastSeq) continue;
      this.lastSeq = ev.seq;
      this.onEvent?.(ev);
      if (ev.type === 'waveEnd' || ev.type === 'battleEnd') {
        const on = ev.type === 'waveEnd' ? 'WaveComplete' : ev.a === 1 ? 'GameOverWin' : 'GameOverLose';
        for (const e of sim.entities) if (e.valid() && e.dna.gameState !== 0 && !e.inContainer) this.react(e, on);
        continue;
      }
      const on = ON[ev.type];
      if (!on) continue;
      const entity = sim.entity(ev.a);
      // (the original's page only hears of what its session shows it: what is near its player)
      if (entity && !entity.inContainer && (this.hooks.hears?.(entity) ?? true)) this.react(entity, on, ev.type === 'attack' || ev.type === 'shoot' ? sim.entity(ev.b) : null);
    }
  }

  /** Per frame: the emitters of everything that stands in the world, and what a cause left behind. */
  update(dt, sim) {
    for (const e of this.hooks.around?.(sim) ?? sim.entities) {
      if (e.removed || e.inContainer || e.dna === null) continue;
      const lists = this.listsOf(e.dna);
      let state = this.emitters.get(e.id);
      if (!state) this.emitters.set(e.id, (state = { step: 0.3 }));
      const emitters = [];
      for (const list of lists) list.emit.forEach((emitter, j) => emitters.push([`${list.id}#${j}`, emitter]));
      // the status lists are not a record's own: every entity in that state emits what they say
      const status = e.temperature > 50 ? 'Burning' : e.temperature < -1 ? 'Freezing' : e.infection > 0 ? 'Infecting' : null;
      if (status) this.tables.fx.get(status).emit.forEach((emitter, j) => emitters.push([`${status}#${j}`, emitter]));
      const place = this.hooks.place(e);
      for (const [key, emitter] of emitters) {
        // Emitter.c / StateEmitter: `rate` is the time between two bursts, in seconds — a countdown, started at the rate
        const left = (state[key] ?? between(emitter.rate)) - dt;
        state[key] = left;
        if (left > 0) continue;
        state[key] = between(emitter.rate);
        const at = [place[0], place[1] + emitter.height, place[2]];
        this.burst(emitter.particles, at, { scale: emitter.scale, follow: emitter.attach ? e : null });
      }
      // footsteps: what the ground's record says a step on it shows
      if (sim.time - e.movedAt < 0.25 && e.ground) {
        state.step -= dt;
        if (state.step <= 0) {
          state.step = 0.3;
          for (const list of this.listsOf(e.ground)) for (const step of list.footsteps) this.burst(step.particles, [place[0], place[1] + 0.02, place[2]], { scale: 0.6 });
        }
      }
    }
    if (this.emitters.size > 4000) for (const id of this.emitters.keys()) if (!sim.byId.has(id)) this.emitters.delete(id);
    const causes = [];
    for (const c of this.causes) {
      if (c.entity.removed || c.entity.inContainer) continue;
      c.time -= dt;
      if (c.time <= 0) continue;
      c.left -= dt;
      if (c.left <= 0) {
        c.left = between(c.rate);
        this.burst(c.names, this.hooks.place(c.entity), {});
      }
      causes.push(c);
    }
    this.causes = causes;
  }

  reset() {
    this.lastSeq = -1;
    this.emitters.clear();
    this.causes = [];
    this.steps.clear();
    this.particles.clear();
  }
}
