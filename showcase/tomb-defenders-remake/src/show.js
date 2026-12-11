// Shows a simulation in the scene that render.js built: the figures in the crowd draw, everything else in the
// batched draw, and one line of text for the state of the battle.
//
// Nothing in here decides anything. Where a figure stands, which way it faces, what it plays and what is drawn
// are read from the simulation's entities every frame; the simulation itself is src/sim/.
import { loudness } from './audio.js';
import { BEASTS } from './beasts.js';
import { CLIPS, EMPTY_HANDED, GRIP, WALK_CYCLE, evaluateJointMatrix } from './figure.js';
import { heldLookOf, joinedShape, lookOf, runCells, runYaw, tones } from './props.js';
import { WATER_LEVEL } from './world.js';

/** The simulation's step, in seconds. */
export const STEP = 1 / 60;
/** How many figures the crowd draw can show at once. */
export const CAPACITY = 128;
/** On a map larger than twice this, how far from the player (in cells, on each axis) things are drawn. */
export const DRAW_RADIUS = 28;
/** How long the attack clip plays after a hit or a shot, and how recently a figure must have moved to be walking. */
const ATTACK_SHOWN = 0.6;
/** The lean into a blow: how near the target the striker stays, how far it leans at most, and for how long. */
const LUNGE_KEEP = 0.7;
const LUNGE_FROM = 2; // a blow from farther off is a shot: whoever shoots stands still
const LUNGE_MAX = 0.7;
const LUNGE_TIME = 0.45;
const WALK_SHOWN = 0.25;
const NATURAL = new Set(['tree', 'vineTree', 'appleTree', 'hiveTree', 'deadTree', 'deadPalm', 'deadPine', 'boulder', 'pebble', 'sprout', 'stick', 'straw', 'gravel', 'bush', 'shrub', 'stone', 'coconut', 'flower', 'palm', 'coral', 'pine', 'cactus', 'bamboo', 'cornTree', 'desertTree', 'sapling', 'stump', 'palmStump', 'fern', 'ore', 'egg']);

const durationOf = (name) => CLIPS.find((c) => c.name === name).duration;

/** A repeatable 0..1 from two integers: which way a tree or a stone is turned. */
function turn(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * The height of the ground at (x, z), never under the water: the corner heights of the cell's two triangles,
 * interpolated the way the terrain mesh is built. A figure standing on a slope stands on the mesh.
 */
export function groundAt(world, x, z) {
  const n = world.size;
  const cx = Math.min(n - 1, Math.max(0, Math.floor(x)));
  const cz = Math.min(n - 1, Math.max(0, Math.floor(z)));
  const u = x - cx;
  const v = z - cz;
  const i = cz * (n + 1) + cx;
  const h = world.heights;
  const h00 = h[i];
  const h10 = h[i + 1];
  const h01 = h[i + n + 1];
  const h11 = h[i + n + 2];
  const y = u + v <= 1 ? h00 + u * (h10 - h00) + v * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  return Math.max(y, WATER_LEVEL);
}

/** Is this entity one the page draws at all: in the world, not held by anything, not inside a container? */
function shown(e) {
  return e.active && !e.removed && e.dna !== null && e.parent < 0 && !e.inContainer;
}

/** How many cells wide the original's sprite of an entity is. */
const spriteSize = (e) => e.dna.sprite?.scale ?? 1;
/** What a camera shake does (GameCamera.i): every so many seconds a new offset, as far as this on each axis. */
const SHAKE_EVERY = 0.03;
const SHAKE_REACH = 10 * SHAKE_EVERY;

const CLIP_INDEX = Object.fromEntries(CLIPS.map((c, i) => [c.name, i]));
const SKIN = new Float32Array(16);

/**
 * The matrix (16 floats, column-major) that puts a thing drawn in the hand's space — grip at the origin, pointing
 * along +z — into the right hand of a figure that stands at `position`, turned `yaw`, `scale` large, at `phase`
 * of `clip`:  translate(position) · turnY(yaw) · scale · the hand's bone at that moment · translate(grip).
 */
export function handMatrix(position, yaw, scale, clip, phase, out = new Float32Array(16)) {
  evaluateJointMatrix(CLIP_INDEX[clip] ?? 0, 0, phase, GRIP.bone, SKIN);
  const g = GRIP.at;
  const m = SKIN;
  // the bone's matrix with the grip as its origin
  const tx = m[0] * g[0] + m[4] * g[1] + m[8] * g[2] + m[12];
  const ty = m[1] * g[0] + m[5] * g[1] + m[9] * g[2] + m[13];
  const tz = m[2] * g[0] + m[6] * g[1] + m[10] * g[2] + m[14];
  const c = Math.cos(yaw) * scale;
  const s = Math.sin(yaw) * scale;
  // turnY(yaw) takes the figure's +z to (sin yaw, 0, cos yaw), as the crowd's yawRad does
  const col = (x, y, z, o, w) => {
    out[o] = c * x + s * z + (w ? position[0] : 0);
    out[o + 1] = scale * y + (w ? position[1] : 0);
    out[o + 2] = -s * x + c * z + (w ? position[2] : 0);
    out[o + 3] = w;
  };
  col(m[0], m[1], m[2], 0, 0);
  col(m[4], m[5], m[6], 4, 0);
  col(m[8], m[9], m[10], 8, 0);
  col(tx, ty, tz, 12, 1);
  return out;
}

export class SimulationView {
  /**
   * @param view  what buildScene returned, built with `things: []` and `crowd: CAPACITY`
   * @param world the world buildWorld made for the same map (the ground mesh's heights)
   * @param sim   the simulation to show
   */
  constructor(view, world, sim) {
    this.view = view;
    this.world = world;
    this.drawn = new Map(); // entity id -> the batch instances that draw it
    this.held = new Map(); // figure's entity id -> { item, ids }: the batch instances of what it holds in its hand
    this.figures = [];
    this.kinds = new Set();
    this.loose = new Set(); // the records in the world that have no look, so nothing is drawn for them
    this.hero = null;
    this.heroAt = null;
    this.acc = 0;
    this.blend = 1; // how far the picture is from the simulation's last step (0) to the one it stands at (1)
    this.before = new Map(); // entity id -> where the figures stood before that step
    this.smooth = false; // set by the page that is watched live; a clip's frames are each drawn on their own
    this.yaws = new Map(); // entity id -> { yaw, t }: which way each figure was last drawn
    this.runs = new Set();
    this.sim = sim;
    // effects: the particles, the flash of a figure that is hit, the wobble of what is struck, the fall of the dead
    this.effects = null;
    this.particles = null;
    this.seen = -1; // the last simulation event looked at
    this.flash = new Map(); // entity id -> when it was hit
    this.wobbles = new Map(); // entity id -> { at, seconds }
    this.ghosts = []; // figures that died: { figure, scale, pose, at }
    this.shakeLeft = 0; // for how many seconds the camera still shakes
    this.shakeNext = 0; // and in how many it jumps to another place
    this.shakeX = 0;
    this.shakeZ = 0;
    this.playerAt = null;
    this.walked = new Map(); // entity id -> { x, y, dist }: how far each figure has walked, which its walk phase follows
    this.sync();
  }

  /** The effects of game.dl: `particles` draws them, `effects` decides from the simulation's events what plays. */
  attachEffects(effects, particles) {
    this.effects = effects;
    this.particles = particles;
    const where = (e) => e.holder() ?? e; // what is held is where its holder is (Entity.c0)
    this.effects.hooks = {
      // on a large map the page only shows, and only hears of, what is near the player (see sync)
      around: (sim) => this.nearList ?? sim.entities,
      hears: (e) => !this.nearCenter || (Math.abs(where(e).x - this.nearCenter.x) <= DRAW_RADIUS && Math.abs(where(e).y - this.nearCenter.y) <= DRAW_RADIUS),
      // where an effect starts: what an entity stands on; a shot flies where the picture draws it
      place: (e) => [where(e).x + 0.5, groundAt(this.world, where(e).x + 0.5, where(e).y + 0.5) + (e.projectile ? Math.max(0, this.bodyHeight(e) - spriteSize(e) / 2) : 0), where(e).y + 0.5],
      size: spriteSize,
      // how far from the player it happens says how loud it is heard; with no player, from what the picture follows
      sound: (name, e, volume) => {
        const ear = this.sim.player ?? this.hero;
        this.speaker?.play(name, ear ? loudness(Math.hypot(where(e).x - ear.x, where(e).y - ear.y), volume) : volume);
      },
      shake: (seconds) => {
        this.shakeLeft = seconds;
      },
      wobble: (e, seconds) => this.wobbles.set(e.id, { at: this.sim.time, seconds }),
      vibrate: (seconds) => {
        if (typeof navigator === 'undefined' || !navigator.vibrate) return;
        // a browser lets a page vibrate only after the user has touched it; before that it refuses and logs the call
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        navigator.vibrate(Math.round(seconds * 1000));
      },
    };
    this.effects.onEvent = (ev) => this.onEvent(ev);
  }

  /** Is this entity drawn as a figure? */
  isFigure(e) {
    const look = e.projectile ? null : lookOf(e.dna.id, e.dna.record);
    return look?.shape === 'figure' && !look.lying; // a dead animal is a thing that lies there
  }

  /** How high above the ground an effect on this entity starts. */
  bodyHeight(e) {
    if (e.projectile) return 0.4;
    const look = lookOf(e.dna.id, e.dna.record);
    const beast = BEASTS[look?.figure];
    if (beast && !look.lying) return Math.max(0.2, beast.middle * look.scale);
    return look?.shape === 'figure' && !look.lying ? 0.45 : 0.3;
  }

  /** One simulation event, for what only the picture reacts to. */
  onEvent(ev) {
    const t = this.sim.time;
    if (ev.type === 'hit') this.flash.set(ev.a, t);
    else if (ev.type === 'death') {
      const e = this.sim.entity(ev.a);
      const look = e && e.dna ? lookOf(e.dna.id, e.dna.record) : null;
      // an animal that leaves its body lies there dead already; one that stays down (Entity.down) is still drawn, crouched: no body sinks away
      if (look?.shape === 'figure' && e.parent < 0 && !e.down && !e.dna.savable && !look.lying && !look.body) this.ghosts.push({ figure: look.figure, scale: (this.view.crowds.get(look.figure)?.scale ?? 1) * (look.scale ?? 1), pose: this.pose(e), at: t });
    }
  }

  /** How many times its size a struck thing is drawn: it swings about its own for as long as the effect says (WobbleEffect). */
  wobbleOf(e) {
    const w = this.wobbles.get(e.id);
    if (!w) return 1;
    const k = (this.sim.time - w.at) / w.seconds;
    if (k > 1) {
      this.wobbles.delete(e.id);
      return 1;
    }
    return 1 + 0.35 * 2 ** (-10 * k) * Math.sin(5 * Math.PI * (1 - k)); // libGDX's SwingOut(2, 10, 5, 0.35)
  }

  /** Shows another simulation (a new battle) in the same scene. */
  restart(sim) {
    for (const d of this.drawn.values()) for (const id of d.ids) this.view.batch.setVisibleAt(id, false);
    this.drawn.clear();
    for (const d of this.held.values()) for (const id of d.ids) this.view.batch.deleteInstance(id);
    this.held.clear();
    this.acc = 0;
    this.sim = sim;
    this.heroAt = null;
    this.playerAt = null;
    this.blend = 1;
    this.before.clear();
    this.yaws.clear();
    this.flash.clear();
    this.wobbles.clear();
    this.ghosts = [];
    this.seen = -1;
    this.shakeLeft = 0;
    this.shakeX = 0;
    this.shakeZ = 0;
    this.walked.clear();
    this.effects?.reset();
    this.sync();
  }

  /** Takes everything the simulation drew off the screen (the tools look at the models alone). */
  clear() {
    for (const d of this.drawn.values()) for (const id of d.ids) this.view.batch.setVisibleAt(id, false);
    this.drawn.clear();
    for (const d of this.held.values()) for (const id of d.ids) this.view.batch.deleteInstance(id);
    this.held.clear();
    for (const entry of this.view.crowds.values()) entry.crowd.count = 0;
    this.figures = [];
    this.kinds = new Set();
    this.heroAt = null;
    this.walked.clear();
  }

  /** Runs the simulation forward by `seconds`, in steps of 1/60 s. */
  advance(seconds) {
    this.acc += seconds;
    while (this.acc >= STEP - 1e-9) {
      if (this.acc < 2 * STEP - 1e-9) this.remember();
      this.stepOnce();
      this.acc -= STEP;
    }
    this.blend = this.smooth ? Math.max(0, Math.min(1, this.acc / STEP)) : 1;
  }

  /** A screen's frames do not come when the simulation's steps do; the figures are drawn between two steps. */
  remember() {
    this.before.clear();
    for (const e of this.figures) this.before.set(e.id, { x: e.x, y: e.y });
  }

  /** The time the picture shows. */
  get clock() {
    return this.sim.time - (1 - this.blend) * STEP;
  }

  /** Where an entity is in the picture. */
  spot(e) {
    const from = this.blend < 1 ? this.before.get(e.id) : null;
    if (!from || Math.hypot(e.x - from.x, e.y - from.y) > 1) return e;
    return { x: from.x + (e.x - from.x) * this.blend, y: from.y + (e.y - from.y) * this.blend };
  }

  /** Which way a figure is drawn: it turns round over a moment, where the simulation's turns at once. */
  turned(e, want) {
    const t = this.clock;
    const was = this.yaws.get(e.id);
    let yaw = want;
    if (was && this.smooth && t >= was.t && t - was.t < 0.5) {
      let d = (want - was.yaw) % (2 * Math.PI);
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      yaw = was.yaw + d * (1 - Math.exp(-14 * (t - was.t)));
    }
    this.yaws.set(e.id, { yaw, t });
    return yaw;
  }

  /** Runs the simulation up to the time `t`: the frame of a clip at `t` is the state after this many steps. */
  advanceTo(t, afterStep = null) {
    this.blend = 1;
    while (this.sim.time < t - 1e-9) {
      this.stepOnce();
      afterStep?.();
    }
  }

  /** One step of the simulation, and what the effects make of it. */
  stepOnce() {
    this.sim.step(STEP);
    if (!this.effects) return;
    for (const ev of this.sim.events) {
      if (ev.seq <= this.seen) continue;
      this.seen = ev.seq;
      this.onEvent(ev);
    }
    this.effects.consume(this.sim);
    this.effects.update(STEP, this.sim);
    this.particles.update(STEP);
    if (this.shakeLeft > 0) {
      this.shakeLeft -= STEP;
      this.shakeNext -= STEP;
      if (this.shakeNext <= 0) {
        this.shakeNext = SHAKE_EVERY;
        this.shakeX = (Math.random() * 2 - 1) * SHAKE_REACH;
        this.shakeZ = (Math.random() * 2 - 1) * SHAKE_REACH;
      }
    } else {
      this.shakeX = 0;
      this.shakeZ = 0;
    }
  }

  /** Brings the picture up to date with the simulation. */
  sync() {
    const { sim, view } = this;
    const figures = [];
    const seen = new Set();
    this.loose.clear();
    this.hero = null;
    this.player = null;
    const t = sim.time;
    this.ghosts = this.ghosts.filter((g) => t - g.at < 0.7);
    for (const g of this.ghosts) {
      const k = (t - g.at) / 0.7;
      g.pose.position[1] -= k * k * 0.55; // the dead sink into the ground
      g.pose.scale = g.scale * (1 - k * 0.5);
      g.pose.phase = 0;
      figures.push({ e: g, look: { shape: 'figure', figure: g.figure }, pose: g.pose });
    }
    // On a large map only what is near the one the camera follows is drawn (a story map holds thousands of
    // things; the camera sees a few dozen cells). What leaves that square gives its instances back.
    const center = sim.player ?? null;
    const near = center && sim.size > 2 * DRAW_RADIUS ? sim.near(center.x, center.y, DRAW_RADIUS).filter((e) => Math.abs(e.x - center.x) <= DRAW_RADIUS && Math.abs(e.y - center.y) <= DRAW_RADIUS) : sim.entities;
    this.nearList = near === sim.entities ? null : near;
    this.nearCenter = near === sim.entities ? null : center;
    this.runs = runCells(near.filter(shown), (e) => e.dna.id);
    for (const e of near) {
      if (!shown(e)) continue;
      if (e.dna.id === 'battle_krafteer') this.hero = e;
      if (e.player) this.player = e;
      const look = lookOf(e.dna.id, e.dna.record);
      if (!look) {
        this.loose.add(e.dna.id);
        continue;
      }
      if (look.shape === 'figure') figures.push({ e, look });
      else this.draw(e, look, seen);
    }
    for (const [id, d] of this.drawn) {
      if (seen.has(id)) continue;
      for (const instance of d.ids) view.batch.deleteInstance(instance);
      this.drawn.delete(id);
    }
    // one crowd per kind of figure: each kind's agents take the next slots of its crowd
    const used = new Map();
    const drawn = [];
    const holding = new Set();
    for (const { e, look, pose: ghostPose } of figures) {
      const entry = view.crowds.get(look.figure);
      if (!entry) continue;
      const slot = used.get(entry) ?? 0;
      if (slot >= entry.crowd.capacity) continue;
      used.set(entry, slot + 1);
      const pose = ghostPose ?? this.pose(e);
      const scale = ghostPose ? pose.scale : (entry.scale ?? 1) * (look.scale ?? 1) * this.wobbleOf(e);
      const hit = !ghostPose && t - (this.flash.get(e.id) ?? -100) < 0.16;
      entry.crowd.setAgent(slot, { position: pose.position, yawRad: pose.yaw, clip: pose.clip, phase: pose.phase, color: hit ? [1, 0.45, 0.45] : 0xffffff, scale });
      if (!ghostPose) {
        drawn.push(e);
        if (EMPTY_HANDED.has(look.figure)) this.hold(e, pose, scale, holding);
      }
    }
    for (const [id, d] of this.held) {
      if (holding.has(id)) continue;
      for (const instance of d.ids) view.batch.deleteInstance(instance);
      this.held.delete(id);
    }
    for (const entry of view.crowds.values()) entry.crowd.count = used.get(entry) ?? 0;
    this.figures = drawn;
    this.kinds = new Set(drawn.map((e) => lookOf(e.dna.id, e.dna.record).figure)); // the kinds on screen, one crowd draw each
    if (this.walked.size > 256) {
      const here = new Set(drawn.map((e) => e.id));
      for (const id of this.walked.keys()) if (!here.has(id)) this.walked.delete(id);
      for (const id of this.yaws.keys()) if (!here.has(id)) this.yaws.delete(id);
    }
    this.heroAt = this.hero ? this.pose(this.hero).position : this.heroAt;
    this.playerAt = this.player ? this.pose(this.player).position : null;
  }

  /**
   * What a figure holds in its hand (the item in slot −4 of its container) is drawn there, and moves with the
   * hand through every clip. An item is one instance per part of its held shape (src/props.js, heldLookOf).
   */
  hold(e, pose, scale, holding) {
    const item = e.container?.first(-4) ?? null;
    if (!item?.dna) return;
    holding.add(e.id);
    const { view } = this;
    let d = this.held.get(e.id);
    if (d && d.item !== item.dna.id) {
      for (const instance of d.ids) view.batch.deleteInstance(instance);
      d = null;
    }
    if (!d) {
      const look = heldLookOf(item.dna.id, item.dna.record);
      const colors = tones(view.parts(look.shape), look.colors);
      d = { item: item.dna.id, shape: look.shape, ids: view.shapeIds(look.shape).map((geometry, i) => view.batch.addInstance(geometry, { position: pose.position, yawRad: pose.yaw, color: colors[i] })) };
      this.held.set(e.id, d);
    }
    d.matrix = handMatrix(pose.position, pose.yaw, scale, pose.clip, pose.phase, d.matrix);
    for (const instance of d.ids) view.batch.setMatrixAt(instance, d.matrix);
  }

  /** One figure: where it stands, which way it faces and what it plays. */
  pose(e) {
    const t = this.sim.time;
    const at = this.spot(e);
    let x = at.x + 0.5;
    let z = at.y + 0.5;
    const look = lookOf(e.dna.id, e.dna.record);
    if (look?.lying) return { position: [x, groundAt(this.world, x, z), z], yaw: turn(Math.floor(e.x), Math.floor(e.y)) * Math.PI * 2, clip: 'down', phase: 0 };
    let fx = e.facingX;
    let fy = e.facingY;
    let clip = 'idle';
    let phase = ((t + e.id * 0.37) / durationOf('idle')) % 1;
    if (e.down) {
      clip = 'down';
      phase = ((t + e.id * 0.37) / durationOf('down')) % 1;
    } else if (t - e.attackAt < ATTACK_SHOWN) {
      clip = 'attack';
      phase = ((t - e.attackAt) / durationOf('attack')) % 1;
      const target = e.task?.target;
      if (target && target !== e) {
        fx = target.x - e.x;
        fy = target.y - e.y;
        // The original's reach for a blow is 1.1 cells on each axis (AbstractEntity.f), so a blow lands across
        // up to a cell and a half. Its sprites fill that; these figures are slim, so the one who strikes leans
        // into the blow: out towards the target as the weapon comes down, and back. Only the picture moves.
        const gap = Math.hypot(fx, fy);
        if (gap > LUNGE_KEEP && gap <= LUNGE_FROM) {
          const reach = Math.min(LUNGE_MAX, gap - LUNGE_KEEP) * Math.sin(Math.PI * Math.min(1, (t - e.attackAt) / LUNGE_TIME));
          x += (fx / gap) * reach;
          z += (fy / gap) * reach;
        }
      }
    } else if (t - e.movedAt < WALK_SHOWN) {
      clip = 'walk';
      phase = this.stridePhase(e, look);
    }
    return { position: [x, groundAt(this.world, x, z), z], yaw: this.turned(e, Math.atan2(fx, fy)), clip, phase };
  }

  /**
   * Where a figure is in its walk cycle: the ground it has covered, one cycle per two strides. A foot that is
   * planted then stays where it is whatever the figure's speed (the player walks at 1.2 tiles a second, the
   * clip's own pace is WALK_SPEED).
   */
  stridePhase(e, look) {
    const w = this.walked.get(e.id) ?? { x: e.x, y: e.y, dist: 0 };
    const d = Math.hypot(e.x - w.x, e.y - w.y);
    if (d < 1) w.dist += d; // a step, not a jump to another place
    w.x = e.x;
    w.y = e.y;
    this.walked.set(e.id, w);
    return (w.dist / (BEASTS[look?.figure] ? BEASTS[look.figure].cycle * look.scale : WALK_CYCLE)) % 1;
  }

  /** One thing that is not a figure: an instance per layer of its shape, moved when the entity moves. */
  draw(e, look, seen) {
    seen.add(e.id);
    const { view, world } = this;
    const x = e.x + 0.5;
    const z = e.y + 0.5;
    const scale = this.wobbleOf(e) * (look.scale ?? 1);
    const base = look.shape === 'deck' ? WATER_LEVEL + 0.02 : groundAt(world, x, z);
    let yaw = 0;
    const joined = joinedShape(e.dna.id, look.shape, Math.floor(e.x), Math.floor(e.y), this.runs);
    const shape = joined ?? look.shape;
    if (joined) yaw = 0;
    else if (look.shape === 'arrow') {
      const m = e.projectile?.movement;
      if (m) yaw = Math.atan2(m.x1 - m.x0, m.y1 - m.y0);
    } else if (e.dna.speed > 0) yaw = Math.atan2(e.facingX, e.facingY); // what walks, swims or flies faces where it goes
    else if (NATURAL.has(look.shape)) yaw = turn(Math.floor(e.x), Math.floor(e.y)) * Math.PI * 2;
    else yaw = runYaw(e.dna.id, Math.floor(e.x), Math.floor(e.y), this.runs); // walls, fences and doors run with their neighbours
    const colors = tones(view.parts(shape), look.colors);
    let d = this.drawn.get(e.id);
    if (d && d.shape !== shape) {
      for (const instance of d.ids) view.batch.deleteInstance(instance);
      d = null;
    }
    if (!d) {
      d = { shape, ids: [], x: NaN, z: NaN, base: NaN, yaw: NaN, scale: NaN };
      view.shapeIds(shape).forEach((geometry, i) => {
        d.ids.push(view.batch.addInstance(geometry, { position: [x, base, z], yawRad: yaw, scale, color: colors[i] }));
      });
      this.drawn.set(e.id, d);
    } else if (d.x !== x || d.z !== z || d.base !== base || d.yaw !== yaw || d.scale !== scale) {
      d.ids.forEach((instance, i) => view.batch.setPoseAt(instance, { position: [x, base, z], yawRad: yaw, scale, color: colors[i] }));
    }
    d.x = x;
    d.z = z;
    d.base = base;
    d.yaw = yaw;
    d.scale = scale;
  }

  /** Where the camera's subject is: the player when there is one, else the krafteer, or where it last stood. */
  subject() {
    return this.playerAt ?? this.heroAt;
  }

  /** The state of the battle in one line. */
  line() {
    const s = this.sim.state;
    const t = Math.floor(this.sim.time);
    const hero = this.hero;
    const enemies = this.sim.entities.filter((e) => e.waveFlag && e.valid()).length;
    const health = hero ? `${Math.max(0, Math.round(hero.health))}/${hero.dna.maxHealth}` : 'dead';
    return `wave ${s.waveIndex} · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · krafteer ${health} · ${enemies} ${enemies === 1 ? 'enemy' : 'enemies'}${this.sim.over ? ' · match over' : ''}`;
  }
}
