// What a tap shows in the world: a ripple where the ground was tapped, brackets round what is selected, and a
// mark with an arrow on what the player is attacking. The original marks the same three things with its
// `AssetSelection` (four cyan corners), `AssetTargetMark` (a red ring crossed by an X) and `AssetTargetArrow`
// (a blue arrow above the target); only their shape and colour are followed here — the remake's marks are its
// own flat meshes, and none of the original's pictures are used.
import { MeshRenderer, PhysicalMaterial3D } from '@holtjs/stage/entity';
import { lookOf } from './props.js';
import { groundAt } from './show.js';

const CYAN = 0x7ff3ff;
const RED = 0xd0392b;
const BLUE = 0x9fd6ff;
const GOLD = 0xffd166;
/** Is this a figure (a person or a creature), or a thing that stands in a cell? */
const isFigure = (e) => {
  const look = lookOf(e.dna.id, e.dna.record);
  return look?.shape === 'figure' && !look.lying;
};
/** How wide the brackets are round a thing of that record: its sprite's size plus 0.1. */
export const bracketSize = (dna) => Math.abs(Number(dna.sprite?.scale ?? 1)) + 0.1;

/** How long the ripple of a tap lasts, in seconds. */
const RIPPLE = 0.55;
/** How far above the ground a mark lies: clear of the mesh, near enough to look like it is on it. */
const LIFT = 0.05;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * A mesh from triangles, each with its own flat normal. `outward(centroid)` says which way a triangle must
 * face: it is given the triangle's centroid and returns the direction that counts as outside.
 */
function mesh(triangles, outward = () => [0, 1, 0]) {
  const vertices = new Float32Array(triangles.length * 24);
  const indices = new Uint32Array(triangles.length * 3);
  triangles.forEach(([a, b, c], i) => {
    let n = cross(sub(b, a), sub(c, a));
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / len, n[1] / len, n[2] / len];
    if (dot(n, outward([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3])) < 0) {
      [b, c] = [c, b];
      n = [-n[0], -n[1], -n[2]];
    }
    [a, b, c].forEach((p, k) => {
      vertices.set([p[0], p[1], p[2], n[0], n[1], n[2], 0, 0], (i * 3 + k) * 8);
      indices[i * 3 + k] = i * 3 + k;
    });
  });
  return { vertices, indices, version: 1 };
}

/** A rectangle of the ground plane from (x0, z0) to (x1, z1). */
function quad(x0, z0, x1, z1) {
  const a = [x0, 0, z0];
  const b = [x1, 0, z0];
  const c = [x0, 0, z1];
  const d = [x1, 0, z1];
  return [[a, c, b], [b, c, d]];
}

/** A flat ring of the ground plane, `inner` to `outer` from the middle. */
function ring(inner, outer, segments = 40) {
  const triangles = [];
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const p = (r, a) => [Math.cos(a) * r, 0, Math.sin(a) * r];
    triangles.push([p(inner, a0), p(outer, a0), p(outer, a1)], [p(inner, a0), p(outer, a1), p(inner, a1)]);
  }
  return triangles;
}

/** Four corners round a square of side 1: each corner two bars, like the corners of a frame. */
function brackets(arm = 0.3, bar = 0.075) {
  const h = 0.5;
  const triangles = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x0 = Math.min(sx * (h - arm), sx * h);
      const x1 = Math.max(sx * (h - arm), sx * h);
      const z0 = Math.min(sz * (h - bar), sz * h);
      const z1 = Math.max(sz * (h - bar), sz * h);
      const u0 = Math.min(sx * (h - bar), sx * h);
      const u1 = Math.max(sx * (h - bar), sx * h);
      const v0 = Math.min(sz * (h - arm), sz * h);
      const v1 = Math.max(sz * (h - arm), sz * h);
      triangles.push(...quad(x0, z0, x1, z1), ...quad(u0, v0, u1, v1));
    }
  }
  return triangles;
}

/** A ring crossed by an X, with a dot in the middle. */
function reticle() {
  const triangles = [...ring(0.3, 0.37, 36)];
  const bar = 0.045;
  for (const [dx, dz] of [[1, 1], [1, -1]]) {
    // one bar of the X, from near the middle to the ring, as a thin rectangle along (dx, dz)
    const len = Math.hypot(dx, dz);
    const ux = dx / len;
    const uz = dz / len;
    const px = -uz * bar;
    const pz = ux * bar;
    const from = 0.12;
    const to = 0.46;
    const a = [ux * from + px, 0, uz * from + pz];
    const b = [ux * to + px, 0, uz * to + pz];
    const c = [ux * from - px, 0, uz * from - pz];
    const d = [ux * to - px, 0, uz * to - pz];
    triangles.push([a, b, c], [b, d, c]);
  }
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = ((i + 1) / 12) * Math.PI * 2;
    triangles.push([[0, 0, 0], [Math.cos(a0) * 0.055, 0, Math.sin(a0) * 0.055], [Math.cos(a1) * 0.055, 0, Math.sin(a1) * 0.055]]);
  }
  return triangles;
}

/**
 * An arrow that points down, its tip at the origin: a flat shaft and head, seen from both sides, and the same
 * again a quarter turn round, so that it reads as an arrow from the camera's height at every moment of its spin.
 * (A crystal, which this was, shows the camera its square top.)
 */
function arrow() {
  const flat = [
    [[-0.05, 0.56], [0.05, 0.56], [0.05, 0.26]], [[-0.05, 0.56], [0.05, 0.26], [-0.05, 0.26]], // the shaft
    [[-0.17, 0.26], [0.17, 0.26], [0, 0]], // the head
  ];
  const triangles = [];
  for (const turn of [(u, v) => [u, v, 0], (u, v) => [0, v, u]]) {
    for (const [a, b, c] of flat) {
      const [p, q, w] = [turn(...a), turn(...b), turn(...c)];
      triangles.push([p, q, w], [p, w, q]);
    }
  }
  return mesh(triangles);
}

/** A flat arrow head on the ground that points along +z, as wide as half a cell. */
function chevron() {
  const tip = [0, 0, 0.2];
  const [l, r] = [[-0.24, 0, -0.06], [0.24, 0, -0.06]];
  const [il, ir, it] = [[-0.24, 0, -0.2], [0.24, 0, -0.2], [0, 0, 0.06]];
  return [[tip, l, il], [tip, il, it], [tip, r, ir], [tip, ir, it]];
}

export class Markers {
  constructor(scene, world) {
    this.world = world;
    const make = (name, geometry, color, opacity) => {
      const entity = scene.createRootEntity(name);
      const renderer = entity.addComponent(MeshRenderer);
      renderer.geometry = geometry;
      renderer.material = new PhysicalMaterial3D({ color, emissive: color, emissiveIntensity: 0.85, roughness: 1, metalness: 0, unlit: true, opacity, alphaMode: 'BLEND' });
      renderer.castShadow = false;
      renderer.receiveShadow = false;
      entity.isActive = false;
      return { entity, renderer };
    };
    this.ripple = make('Mark:Ripple', mesh(ring(0.8, 1)), CYAN, 0.9);
    this.brackets = make('Mark:Selection', mesh(brackets()), CYAN, 0.95);
    this.reticle = make('Mark:Target', mesh(reticle()), RED, 0.95);
    this.arrow = make('Mark:Arrow', arrow(), BLUE, 0.95);
    this.guide = make('Mark:Objective', arrow(), GOLD, 0.95); // on what the current objective asks for
    this.rippleAt = null; // { x, z, t }
    // the way to what the guide points at: arrows on the ground
    this.way = Array.from({ length: 16 }, (_, i) => make(`Mark:Way${i}`, mesh(chevron()), GOLD, 0.9));
    this.selected = null;
    this.aimed = null;
    this.pointed = null;
  }

  /** A tap landed on the ground at (x, z) at time `t`. */
  tap(x, z, t) {
    this.rippleAt = { x, z, t };
  }

  /** The arrows of a way: [{ x, y, yaw }], in cells. */
  trail(steps) {
    this.way.forEach((m, i) => {
      const s = steps[i];
      m.entity.isActive = !!s;
      if (!s) return;
      this.place(m, s.x, s.y, 1, LIFT + 0.01);
      m.entity.transform.setRotationEuler(0, s.yaw, 0);
    });
  }

  /** What the brackets are round (or null), and what the mark and arrow are on (or null). */
  show(selected, aimed, pointed = null) {
    this.selected = selected;
    this.aimed = aimed;
    this.pointed = pointed; // what the objective's arrow is over (or null)
  }

  reset() {
    this.rippleAt = null;
    this.selected = null;
    this.aimed = null;
    this.pointed = null;
    for (const m of [this.ripple, this.brackets, this.reticle, this.arrow, this.guide, ...this.way]) m.entity.isActive = false;
  }

  place(marker, x, z, scale, lift = LIFT) {
    marker.entity.transform.setPosition(x, groundAt(this.world, x, z) + lift, z);
    marker.entity.transform.setScale(scale, 1, scale);
    marker.entity.isActive = true;
  }

  /** Where each mark is at the simulation's time. */
  update(sim) {
    const t = sim.time;
    const r = this.rippleAt;
    if (r && t - r.t < RIPPLE && t >= r.t) {
      const k = (t - r.t) / RIPPLE;
      this.place(this.ripple, r.x, r.z, 0.2 + 0.55 * (1 - (1 - k) * (1 - k)));
      this.ripple.renderer.material.opacity = 0.9 * (1 - k);
    } else {
      this.ripple.entity.isActive = false;
      if (r && t - r.t >= RIPPLE) this.rippleAt = null;
    }
    const sel = this.selected?.valid() ? this.selected : null;
    // EntityRenderer.i (Lc7/b; 0x00c2–0x0100): the selection is as large as the sprite of what is selected, plus 0.1
    if (sel) this.place(this.brackets, sel.x + 0.5, sel.y + 0.5, bracketSize(sel.dna) * (1 + 0.04 * Math.sin(t * 7)));
    else this.brackets.entity.isActive = false;
    const aim = this.aimed?.valid() ? this.aimed : null;
    if (aim) {
      const x = aim.x + 0.5;
      const z = aim.y + 0.5;
      this.place(this.reticle, x, z, (isFigure(aim) ? 1.5 : 1.9) * (1 + 0.05 * Math.sin(t * 9)));
      this.place(this.arrow, x, z, 1, 1.25 + 0.09 * Math.sin(t * 5.5));
      this.arrow.entity.transform.setRotationEuler(0, t * 2.2, 0);
    } else {
      this.reticle.entity.isActive = false;
      this.arrow.entity.isActive = false;
    }
    // the objective's arrow bobs over its target (Highlight.y: a sine of 3 rad/s); it gives way to the attack arrow
    const goal = this.pointed?.valid() && this.pointed !== aim ? this.pointed : null;
    if (goal) {
      this.place(this.guide, goal.x + 0.5, goal.y + 0.5, 1.15, 1.45 + 0.14 * Math.sin(t * 3));
      this.guide.entity.transform.setRotationEuler(0, t * 1.4, 0);
    } else this.guide.entity.isActive = false;
  }

  /** What is shown, for the checks. */
  state() {
    return {
      ripple: this.rippleAt,
      selected: this.selected?.id ?? null,
      aimed: this.aimed?.id ?? null,
      pointed: this.pointed?.id ?? null,
      shown: { ripple: this.ripple.entity.isActive, brackets: this.brackets.entity.isActive, reticle: this.reticle.entity.isActive, arrow: this.arrow.entity.isActive, guide: this.guide.entity.isActive },
    };
  }
}
