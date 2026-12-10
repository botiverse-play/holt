// Where a pixel of the canvas is in the world and where a point of the world is on the canvas: the maths the
// game (src/play.js) and the menu (src/menu-screen.js) both aim their taps and place their labels with.
import { VIEW } from './render.js';
import { groundAt } from './show.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** The camera's axes: where it stands, and its forward, right and up. */
export function basisOf(view) {
  const { position: o, target } = view.pose;
  const f = norm(sub(target, o));
  const r = norm(cross(f, [0, 1, 0]));
  return { o, f, r, u: cross(r, f), t: Math.tan((VIEW.fovDeg * Math.PI) / 360) };
}

/** A point of the world in the canvas's pixels (the HUD's coordinates are the canvas's too). */
export function projectTo(view, canvas, p) {
  const { o, f, r, u, t } = basisOf(view);
  const v = sub(p, o);
  const z = Math.max(0.001, dot(v, f));
  const aspect = canvas.width / canvas.height;
  return [((dot(v, r) / (z * t * aspect)) * 0.5 + 0.5) * canvas.width, (0.5 - (dot(v, u) / (z * t)) * 0.5) * canvas.height];
}

/** The point on the ground under a pixel of the canvas, or null when the pixel looks at the sky. */
export function groundUnder(view, canvas, world, cx, cy) {
  const nx = (cx / canvas.width) * 2 - 1;
  const ny = 1 - (cy / canvas.height) * 2;
  const { o, f, r, u, t } = basisOf(view);
  const aspect = canvas.width / canvas.height;
  const d = norm([f[0] + r[0] * nx * t * aspect + u[0] * ny * t, f[1] + r[1] * nx * t * aspect + u[1] * ny * t, f[2] + r[2] * nx * t * aspect + u[2] * ny * t]);
  if (d[1] >= -1e-6) return null;
  let h = 0;
  let p = o;
  for (let i = 0; i < 6; i++) {
    const k = (h - o[1]) / d[1];
    p = [o[0] + d[0] * k, h, o[2] + d[2] * k];
    h = groundAt(world, p[0], p[2]);
  }
  return p;
}

/** Puts the interface over the canvas and scales it with it: it is laid out in the canvas's own pixels. */
export function fitOver(canvas, ui) {
  const rect = canvas.getBoundingClientRect();
  ui.style.width = `${canvas.width}px`;
  ui.style.height = `${canvas.height}px`;
  ui.style.transform = `translate(${rect.left}px, ${rect.top}px) scale(${rect.width / canvas.width})`;
}

/** A pixel of the page as a pixel of the canvas. */
export function canvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const k = rect.width / canvas.width;
  return [(clientX - rect.left) / k, (clientY - rect.top) / k];
}

/**
 * What a tap at a pixel of the canvas hits, among `entities` (each `{ x, y }` in cells): the one whose body the
 * pixel is on. A body is drawn as an upright capsule on the screen — from the thing's foot to its top
 * (`heightOf(e)` tiles), `radiusOf(e)` tiles thick — so a tap on the bare ground beside a thing, or behind it in
 * the same cell, hits nothing. Of several bodies under the pixel, the one nearest the camera wins.
 */
export function pickBody(view, canvas, world, entities, cx, cy, { heightOf, radiusOf }) {
  const { o, f, r } = basisOf(view);
  let best = null;
  let bestDepth = Infinity;
  for (const e of entities) {
    const x = e.x + 0.5;
    const z = e.y + 0.5;
    const g = groundAt(world, x, z);
    const foot = projectTo(view, canvas, [x, g, z]);
    const top = projectTo(view, canvas, [x, g + heightOf(e), z]);
    const radius = radiusOf(e);
    const side = projectTo(view, canvas, [x + r[0] * radius, g + r[1] * radius, z + r[2] * radius]);
    const reach = Math.hypot(side[0] - foot[0], side[1] - foot[1]);
    // the distance from the pixel to the segment foot-top
    const ax = top[0] - foot[0];
    const ay = top[1] - foot[1];
    const k = Math.max(0, Math.min(1, ((cx - foot[0]) * ax + (cy - foot[1]) * ay) / (ax * ax + ay * ay || 1)));
    const d = Math.hypot(cx - (foot[0] + ax * k), cy - (foot[1] + ay * k));
    if (d > reach) continue;
    const depth = dot(sub([x, g, z], o), f);
    // of bodies equally near the camera (loot in one cell) the one with the highest id, as a tap on the ground has it (src/taps.js)
    if (depth < bestDepth || (depth === bestDepth && best !== null && e.id > best.id)) {
      bestDepth = depth;
      best = e;
    }
  }
  return best;
}
