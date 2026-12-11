// The pictures of things on the buttons and panels: each is drawn once, from the model the game itself shows for the
// record (src/props.js, src/figure.js, src/beasts.js), seen as the game's camera sees it. A record that has no
// model of its own (the small bundles) has no picture, and its button keeps the first characters of its name.
import { BEAST_KINDS, buildBeast } from './beasts.js';
import { CLIPS, FIGURE_KINDS, buildFigure, evaluateJointMatrix } from './figure.js';
import { heldShape, lookOf, tones } from './props.js';
import { buildShapes } from './shapes.js';

const RIGHT = [Math.SQRT1_2, 0, -Math.SQRT1_2];
const UP = [-0.5, Math.SQRT1_2, -0.5];
const TO_EYE = [0.5, Math.SQRT1_2, 0.5];
const SUN = [0.4, 0.83, -0.39];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

let shapes = null;
const figures = new Map();

/** The triangles of a record's model: `{ p: three points, n: its normal, color }`; null when it has none. */
export function modelOf(dna) {
  const look = heldShape(dna.id) ?? lookOf(dna.id, dna.record);
  if (!look || look.shape === 'pouch') return null;
  const out = [];
  const add = (v, idx, colorAt, move = (p) => p) => {
    for (let i = 0; i < idx.length; i += 3) {
      const p = [0, 1, 2].map((k) => move([v[idx[i + k] * 8], v[idx[i + k] * 8 + 1], v[idx[i + k] * 8 + 2]], idx[i + k]));
      const [a, b] = [1, 2].map((k) => p[k].map((x, d) => x - p[0][d]));
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const l = Math.hypot(...n);
      if (l > 1e-12) out.push({ p, n: n.map((x) => x / l), color: colorAt(idx[i]) });
    }
  };
  if (look.shape === 'figure') {
    const beast = BEAST_KINDS.includes(look.figure);
    if (!beast && !FIGURE_KINDS.includes(look.figure)) return null;
    if (!figures.has(look.figure)) figures.set(look.figure, beast ? buildBeast(look.figure) : buildFigure(look.figure));
    const model = figures.get(look.figure);
    const clip = look.lying ? CLIPS.findIndex((c) => c.name === 'down') : 0;
    const bone = new Map();
    const boneOf = (j) => {
      if (!bone.has(j)) {
        const m = new Float32Array(16);
        (model.evaluate ?? evaluateJointMatrix)(clip, 0, 0, j, m);
        bone.set(j, m);
      }
      return bone.get(j);
    };
    const { vertices, indices } = model.geometry;
    add(vertices, indices, (i) => model.palette[Math.floor(vertices[i * 8 + 6] * model.palette.length)], (p, i) => {
      const m = boneOf(model.jointIndices[i * 4]);
      return [0, 1, 2].map((d) => m[d] * p[0] + m[4 + d] * p[1] + m[8 + d] * p[2] + m[12 + d]);
    });
    return out;
  }
  shapes ??= buildShapes();
  const layers = shapes[look.shape];
  const colors = tones(layers, look.colors);
  layers.forEach(({ geometry }, i) => add(geometry.vertices, geometry.indices, () => colors[i]));
  return out;
}

/** What of a model the eye sees, far to near, in a square `size` wide: `{ points, color: [r, g, b] }`. */
export function pictureOf(triangles, size) {
  const seen = triangles.filter((t) => dot(t.n, TO_EYE) > 0).map((t) => ({ ...t, q: t.p.map((p) => [dot(p, RIGHT), -dot(p, UP)]), depth: t.p.reduce((s, p) => s + dot(p, TO_EYE), 0) }));
  const all = seen.flatMap((t) => t.q);
  const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1].map((k) => all.reduce((m, q) => f(m, q[k]), f === Math.min ? Infinity : -Infinity)));
  const margin = size * 0.06;
  const scale = (size - 2 * margin) / Math.max(hi[0] - lo[0], hi[1] - lo[1], 1e-6);
  return seen
    .sort((a, b) => a.depth - b.depth)
    .map((t) => {
      const light = 0.62 + 0.45 * Math.max(0, dot(t.n, SUN));
      return {
        points: t.q.map((q) => q.map((x, k) => size / 2 + (x - (lo[k] + hi[k]) / 2) * scale)),
        color: [16, 8, 0].map((s) => Math.min(255, Math.round(((t.color >> s) & 255) * light))),
      };
    });
}

/** The pictures, each a canvas made when it is first asked for: `of(dna)` is null when the record has no model. */
export class Icons {
  constructor(size = 80) {
    this.size = size;
    this.made = new Map();
    this.sheet = null;
  }

  of(dna) {
    if (this.made.has(dna.id)) return this.made.get(dna.id);
    const model = modelOf(dna);
    let canvas = null;
    if (model?.length) {
      canvas = document.createElement('canvas');
      canvas.width = this.size;
      canvas.height = this.size;
      const ctx = canvas.getContext('2d');
      for (const { points, color } of pictureOf(model, this.size)) {
        ctx.fillStyle = `rgb(${color})`;
        ctx.strokeStyle = ctx.fillStyle; // closes the hairlines between neighbours
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    this.made.set(dna.id, canvas);
    return canvas;
  }

  /** The CSS class that puts a record's picture on an element, or null. */
  classOf(dna) {
    const name = `pic-${dna.id.replace(/\W/g, '_')}`;
    const canvas = this.of(dna);
    if (!canvas) return null;
    if (!this.styled?.has(name)) {
      this.sheet ??= document.head.appendChild(document.createElement('style'));
      this.styled ??= new Set();
      this.styled.add(name);
      this.sheet.append(`.${name}{background-image:url(${canvas.toDataURL()})}\n`);
    }
    return name;
  }
}
