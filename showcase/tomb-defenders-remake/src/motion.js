// How a figure moves before anything drives it: a short patrol out from its cell and back, then it stands
// and attacks. No engine in here: tools/world-check.mjs runs it in Node. The simulation replaces this.
//
// A patrol is a straight line from the figure's cell in the direction with the most room: long enough to
// walk, clear of every other thing, on dry land.
import { CLIPS, WALK_SPEED } from './figure.js';
import { WATER_LEVEL } from './world.js';

const durationOf = (name) => CLIPS.find((c) => c.name === name).duration;

/** The loop every figure follows, in seconds: it walks until WALK_UNTIL, then attacks until the loop restarts. */
export const LOOP = 12;
export const WALK_UNTIL = 8;
const LENGTHS = [2.4, 1.8, 1.2, 0.8];
const DIRECTIONS = 16;
const CLEARANCE = 0.75; // half a figure and half a crate, between the line and the middle of any other thing

/** The distance from point `p` to the segment `a`-`b`, all in the ground plane. */
function distanceToSegment(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / (ab[0] * ab[0] + ab[1] * ab[1])));
  return Math.hypot(p[0] - (a[0] + ab[0] * t), p[1] - (a[1] + ab[1] * t));
}

/** Is the straight line from `from` to `to` free of other things and of water? */
function isClear(world, figure, from, to) {
  for (const t of world.things) {
    if (t !== figure && distanceToSegment([t.x + 0.5, t.y + 0.5], from, to) < CLEARANCE) return false;
  }
  const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) * 4);
  for (let i = 0; i <= steps; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / steps;
    const y = from[1] + ((to[1] - from[1]) * i) / steps;
    if (x < 0 || y < 0 || x >= world.size || y >= world.size) return false;
    if (world.terrainAt(Math.floor(x), Math.floor(y)).height < WATER_LEVEL) return false;
  }
  return true;
}

/** The longest clear line out from the figure's cell, or null when it has no room to walk. */
export function patrolOf(world, figure) {
  const from = [figure.x + 0.5, figure.y + 0.5];
  for (const length of LENGTHS) {
    for (let d = 0; d < DIRECTIONS; d++) {
      const a = (d / DIRECTIONS) * Math.PI * 2;
      const to = [from[0] + Math.sin(a) * length, from[1] + Math.cos(a) * length];
      if (isClear(world, figure, from, to)) return { from, to, length, yaw: a };
    }
  }
  return null;
}

/** How far along its patrol a figure is after `t` seconds of walking, and which way it faces. */
function along(patrol, t) {
  const u = ((t * WALK_SPEED) / patrol.length) % 2;
  return u <= 1 ? { d: u * patrol.length, yaw: patrol.yaw } : { d: (2 - u) * patrol.length, yaw: patrol.yaw + Math.PI };
}

/**
 * Where a figure is and what it plays at time `t`: `{ position, yaw, clip, phase }`. `phase` is the place in
 * the clip, 0..1. The figure walks its patrol until WALK_UNTIL of each loop, then stays where it is and attacks.
 */
export function poseAt(world, figure, patrol, t) {
  const loopTime = ((t % LOOP) + LOOP) % LOOP;
  const walking = patrol && loopTime < WALK_UNTIL;
  const at = along(patrol ?? { length: 1, yaw: 0 }, walking ? loopTime : WALK_UNTIL);
  const x = patrol ? patrol.from[0] + Math.sin(patrol.yaw) * at.d : figure.x + 0.5;
  const z = patrol ? patrol.from[1] + Math.cos(patrol.yaw) * at.d : figure.y + 0.5;
  const ground = Math.max(world.terrainAt(Math.floor(x), Math.floor(z)).height, WATER_LEVEL);
  if (walking) return { position: [x, ground, z], yaw: at.yaw, clip: 'walk', phase: (loopTime / durationOf('walk')) % 1 };
  if (!patrol && loopTime < WALK_UNTIL) return { position: [x, ground, z], yaw: at.yaw, clip: 'idle', phase: loopTime / durationOf('idle') };
  return { position: [x, ground, z], yaw: at.yaw, clip: 'attack', phase: ((loopTime - WALK_UNTIL) / durationOf('attack')) % 1 };
}
