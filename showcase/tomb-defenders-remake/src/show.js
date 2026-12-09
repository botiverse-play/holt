// Shows a simulation in the scene that render.js built: the figures in the crowd draw, everything else in the
// batched draw, and one line of text for the state of the battle.
//
// Nothing in here decides anything. Where a figure stands, which way it faces, what it plays and what is drawn
// are read from the simulation's entities every frame; the simulation itself is src/sim/.
import { CLIPS } from './figure.js';
import { lookOf, runCells, runYaw } from './props.js';
import { WATER_LEVEL } from './world.js';

/** The simulation's step, in seconds. */
export const STEP = 1 / 60;
/** How many figures the crowd draw can show at once. */
export const CAPACITY = 128;
/** How long the attack clip plays after a hit or a shot, and how recently a figure must have moved to be walking. */
const ATTACK_SHOWN = 0.6;
const WALK_SHOWN = 0.25;
const NATURAL = new Set(['tree', 'deadTree', 'boulder', 'pebble', 'sprout', 'stick', 'straw', 'gravel', 'bush', 'stone', 'coconut', 'flower', 'palm', 'coral']);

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
    this.figures = [];
    this.kinds = new Set();
    this.loose = new Set(); // the records in the world that have no look, so nothing is drawn for them
    this.hero = null;
    this.heroAt = null;
    this.acc = 0;
    this.runs = new Set();
    this.sim = sim;
    this.sync();
  }

  /** Shows another simulation (a new battle) in the same scene. */
  restart(sim) {
    for (const d of this.drawn.values()) for (const id of d.ids) this.view.batch.setVisibleAt(id, false);
    this.drawn.clear();
    this.acc = 0;
    this.sim = sim;
    this.heroAt = null;
    this.sync();
  }

  /** Takes everything the simulation drew off the screen (the tools look at the models alone). */
  clear() {
    for (const d of this.drawn.values()) for (const id of d.ids) this.view.batch.setVisibleAt(id, false);
    this.drawn.clear();
    for (const entry of this.view.crowds.values()) entry.crowd.count = 0;
    this.figures = [];
    this.kinds = new Set();
    this.heroAt = null;
  }

  /** Runs the simulation forward by `seconds`, in steps of 1/60 s. */
  advance(seconds) {
    this.acc += seconds;
    while (this.acc >= STEP - 1e-9) {
      this.sim.step(STEP);
      this.acc -= STEP;
    }
  }

  /** Runs the simulation up to the time `t`: the frame of a clip at `t` is the state after this many steps. */
  advanceTo(t) {
    while (this.sim.time < t - 1e-9) this.sim.step(STEP);
  }

  /** Brings the picture up to date with the simulation. */
  sync() {
    const { sim, view } = this;
    const figures = [];
    const seen = new Set();
    this.loose.clear();
    this.hero = null;
    this.runs = runCells(sim.entities, (e) => e.dna.id);
    for (const e of sim.entities) {
      if (!shown(e)) continue;
      if (e.dna.id === 'battle_krafteer') this.hero = e;
      const look = lookOf(e.dna.id);
      if (!look) {
        this.loose.add(e.dna.id);
        continue;
      }
      if (look.shape === 'figure') figures.push(e);
      else this.draw(e, look, seen);
    }
    for (const [id, d] of this.drawn) {
      if (seen.has(id)) continue;
      for (const instance of d.ids) view.batch.setVisibleAt(instance, false);
      this.drawn.delete(id);
    }
    // one crowd per kind of figure: each kind's agents take the next slots of its crowd
    const used = new Map();
    const drawn = [];
    for (const e of figures) {
      const entry = view.crowds.get(lookOf(e.dna.id).figure);
      if (!entry) continue;
      const slot = used.get(entry) ?? 0;
      if (slot >= entry.crowd.capacity) continue;
      used.set(entry, slot + 1);
      entry.crowd.setAgent(slot, { ...this.pose(e), color: 0xffffff, scale: entry.scale });
      drawn.push(e);
    }
    for (const entry of view.crowds.values()) entry.crowd.count = used.get(entry) ?? 0;
    this.figures = drawn;
    this.kinds = new Set(drawn.map((e) => lookOf(e.dna.id).figure)); // the kinds on screen, one crowd draw each
    this.heroAt = this.hero ? this.pose(this.hero).position : this.heroAt;
  }

  /** One figure: where it stands, which way it faces and what it plays. */
  pose(e) {
    const t = this.sim.time;
    const x = e.x + 0.5;
    const z = e.y + 0.5;
    let fx = e.facingX;
    let fy = e.facingY;
    let clip = 'idle';
    let phase = ((t + e.id * 0.37) / durationOf('idle')) % 1;
    if (t - e.attackAt < ATTACK_SHOWN) {
      clip = 'attack';
      phase = ((t - e.attackAt) / durationOf('attack')) % 1;
      const target = e.task?.target;
      if (target && target !== e) {
        fx = target.x - e.x;
        fy = target.y - e.y;
      }
    } else if (t - e.movedAt < WALK_SHOWN) {
      clip = 'walk';
      phase = ((t + e.id * 0.37) / durationOf('walk')) % 1;
    }
    return { position: [x, groundAt(this.world, x, z), z], yaw: Math.atan2(fx, fy), clip, phase };
  }

  /** One thing that is not a figure: an instance per layer of its shape, moved when the entity moves. */
  draw(e, look, seen) {
    seen.add(e.id);
    const { view, world } = this;
    const x = e.x + 0.5;
    const z = e.y + 0.5;
    const base = look.shape === 'deck' ? WATER_LEVEL + 0.02 : groundAt(world, x, z);
    let yaw = 0;
    if (look.shape === 'arrow') {
      const m = e.projectile?.movement;
      if (m) yaw = Math.atan2(m.x1 - m.x0, m.y1 - m.y0);
    } else if (NATURAL.has(look.shape)) yaw = turn(Math.floor(e.x), Math.floor(e.y)) * Math.PI * 2;
    else yaw = runYaw(e.dna.id, Math.floor(e.x), Math.floor(e.y), this.runs); // walls, fences and doors run with their neighbours
    const parts = view.parts(look.shape);
    let d = this.drawn.get(e.id);
    if (!d) {
      d = { ids: [], x: NaN, z: NaN, base: NaN, yaw: NaN };
      view.shapeIds(look.shape).forEach((geometry, i) => {
        d.ids.push(view.batch.addInstance(geometry, { position: [x, base, z], yawRad: yaw, color: parts[i].color ?? look.colors[i] }));
      });
      this.drawn.set(e.id, d);
    } else if (d.x !== x || d.z !== z || d.base !== base || d.yaw !== yaw) {
      d.ids.forEach((instance, i) => view.batch.setPoseAt(instance, { position: [x, base, z], yawRad: yaw, color: parts[i].color ?? look.colors[i] }));
    }
    d.x = x;
    d.z = z;
    d.base = base;
    d.yaw = yaw;
  }

  /** Where the camera's subject is: the krafteer, or where it last stood. */
  subject() {
    return this.heroAt;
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
