// Tools held in the hand: built upright along +Y with the grip at the origin and the head at the top.
// The blade / pick points along local +X, which `face` turns to screen right. `items.js` reuses the builders.
import * as THREE from 'three';
import { C, at, box, cone, cyl, log, prism, torus, flame, face, stick } from './env-kit.js';
import { group } from '../kit.js';

const HALF_PI = Math.PI / 2;

function handle(y0, y1, r = 1.9, color = C.woodLight) {
  return at(cyl(r, r * 1.1, y1 - y0, color, { seg: 7 }), 0, (y0 + y1) / 2, 0);
}

function lashing(y, w = 5.6) {
  return at(box(w, 4.4, w, C.rope), 0, y, 0);
}

/** Stone axe: a wedge of stone lashed to a pale handle. */
export function axe() {
  const g = new THREE.Group();
  g.add(handle(-7, 23));
  const head = [[-3.6, 15.5], [-3.6, 22.5], [2, 24.6], [9, 27.2], [11.6, 20.4], [9.6, 12.8], [2, 14.4]];
  g.add(prism(head, 6.4, C.stone, { warp: (x, y, z) => [x, y, z * (1 - 0.74 * Math.max(0, x - 2) / 9.6)] }));
  g.add(lashing(19));
  return g;
}

/** Iron axe: bearded iron head with a bright edge on a darker handle. */
export function axeIron() {
  const g = new THREE.Group();
  g.add(handle(-7, 24, 1.9, C.wood));
  const head = [[-5, 16.5], [-5, 22.6], [1, 23.6], [9, 27.6], [12.6, 20], [10.2, 11.2], [6, 12.6], [1, 17.4]];
  g.add(prism(head, 5.4, C.iron, { warp: (x, y, z) => [x, y, z * (1 - 0.7 * Math.max(0, x - 2) / 10.6)] }));
  const edge = [[9, 27.6], [12.6, 20], [10.2, 11.2], [8.8, 13.4], [10.7, 20], [7.8, 26.3]];
  g.add(prism(edge, 1.9, C.ironLight));
  g.add(at(box(4.4, 5.4, 6.2, C.ironDark), -2.6, 19.5, 0));
  return g;
}

/** Curved pick head: a crescent from −span to +span, thick in the middle and pointed at both tips. */
function pickHead(span, top, drop, thick, depth, color, tipColor) {
  const n = 10;
  const topPts = [], botPts = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    const y = top - drop * u * u;
    topPts.push([u * span, y]);
    botPts.push([u * span, y - thick * Math.pow(1 - u * u, 0.7) - 0.2]);
  }
  const g = new THREE.Group();
  g.add(prism([...topPts, ...botPts.reverse()], depth, color, { warp: (x, y, z) => [x, y, z * (1 - 0.6 * (x / span) ** 2)] }));
  if (tipColor !== undefined) {
    for (const s of [-1, 1]) {
      const tip = [];
      for (let i = 0; i <= 3; i++) {
        const u = s * (0.68 + 0.32 * (i / 3));
        tip.push([u * span, top - drop * u * u]);
      }
      for (let i = 3; i >= 0; i--) {
        const u = s * (0.68 + 0.32 * (i / 3));
        tip.push([u * span, top - drop * u * u - thick * Math.pow(1 - u * u, 0.7) - 0.2]);
      }
      g.add(prism(tip, depth * 0.62, tipColor));
    }
  }
  return g;
}

/** Stone pickaxe. */
export function pick() {
  const g = new THREE.Group();
  g.add(handle(-9, 23.5));
  g.add(at(pickHead(15, 24.5, 9, 5.6, 5.4, C.stone), 0, 0, 0));
  g.add(lashing(21, 5.8));
  return g;
}

/** Iron pickaxe: longer, slimmer head with bright tips. */
export function pickIron() {
  const g = new THREE.Group();
  g.add(handle(-9, 24, 1.9, C.wood));
  g.add(at(pickHead(17, 25.5, 10, 4.6, 4.6, C.iron, C.ironLight), 0, 0, 0));
  g.add(at(box(5.6, 5.2, 5.6, C.ironDark), 0, 22.6, 0));
  return g;
}

/** Spear: long shaft, leaf-shaped stone point, rope lashing. */
export function spear() {
  const g = new THREE.Group();
  g.add(handle(-13, 31, 1.7, C.woodLight));
  const tip = [[0, 40.5], [3.9, 34], [2.9, 29.4], [-2.9, 29.4], [-3.9, 34]];
  g.add(prism(tip, 4, C.stone, { warp: (x, y, z) => [x, y, z * (1 - 0.5 * Math.max(0, y - 33) / 7.5)] }));
  g.add(lashing(29.6, 5));
  return g;
}

/** Torch: a short stick, a cloth-wrapped head and a flame. */
export function torch() {
  const g = new THREE.Group();
  g.add(handle(-6, 13, 2, C.woodDark));
  g.add(at(cyl(3.7, 3, 7.5, 0x5c3c26, { seg: 8 }), 0, 15.5, 0));
  g.add(at(torus(3.6, 1, C.rope, { seg: 12, tube: 6 }), 0, 13.2, 0));
  g.add(at(torus(3.9, 1, C.rope, { seg: 12, tube: 6 }), 0, 17.6, 0));
  g.add(at(flame(13.5, 4.8, C.fireOrange, { bend: 1.6, glow: 0.5 }), 0, 18.5, 0));
  g.add(at(flame(8.5, 3, C.fireYellow, { glow: 0.8 }), 0.3, 19.2, 0.9));
  return g;
}

/**
 * Bow: the stave runs along ±Y and bends back toward the archer at its tips; the arrow flies along +X.
 * `userData.setDrawn(true)` swaps the resting stave and string for the drawn ones, the nock pulled back to the chest.
 */
export function bow() {
  const H = 17; // half the height of the stave
  const stave = (bend) => {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const u = (i / 12) * 2 - 1;
      pts.push([-bend * u * u, u * H, 0]);
    }
    return stick(pts, 1.6, 1.6, C.woodLight);
  };
  const rest = group(stave(6), at(cyl(0.6, 0.6, 2 * H, 0xf0e8d2, { seg: 5 }), -6, 0, 0));
  const drawn = group(stave(8.5), stick([[-8.5, H, 0], [-14.5, 0, 0], [-8.5, -H, 0]], 0.6, 0.6, 0xf0e8d2));
  drawn.visible = false;
  const g = new THREE.Group();
  g.add(rest, drawn, at(box(4.6, 7.5, 4.6, C.rope), 0, 0, 0));
  g.userData.setDrawn = (on) => {
    rest.visible = !on;
    drawn.visible = on;
  };
  return g;
}

/**
 * Fishing rod: a long tapering pole with a reel above the grip and line guides up the shaft. `userData.tip` is
 * where the line leaves it (the game draws the line from there to the float).
 */
export function rod() {
  const g = new THREE.Group();
  g.add(handle(-12, 58, 1.5, C.woodLight));
  g.add(at(cyl(2.7, 2.7, 4.4, C.woodDark, { seg: 8 }), 0, -10.5, 0)); // grip
  g.add(at(cyl(3.4, 3.4, 3, C.ironDark, { seg: 10 }), 3.2, 5, 0, 0, 0, Math.PI / 2)); // reel
  g.add(at(cyl(1.1, 1.1, 3, C.ironLight, { seg: 6 }), 5.6, 5, 0, 0, 0, Math.PI / 2));
  g.add(at(box(1, 5, 1, C.ironLight), 6.6, 7.2, 0)); // crank
  for (const y of [24, 40, 54]) g.add(at(torus(1.5, 0.45, C.ironLight, { seg: 8, tube: 5 }), 1.6, y, 0));
  g.userData.tip = new THREE.Vector3(0, 58, 0);
  return g;
}

/**
 * Paddle: a shaft with a T-grip and a broad blade whose flat faces local +X, like an axe head's edge.
 */
export function paddle() {
  const g = new THREE.Group();
  g.add(handle(-11, 19, 1.7, C.woodLight));
  g.add(at(cyl(1.7, 1.7, 7.4, C.woodDark, { seg: 6 }), 0, -11, 0, 0, 0, HALF_PI)); // T-grip
  const blade = [[-3.6, 17], [3.6, 17], [5.4, 27], [4, 36], [-4, 36], [-5.4, 27]];
  g.add(at(prism(blade, 2.6, C.wood, { warp: (x, y, z) => [x, y, z * (1 - 0.55 * Math.abs(x) / 5.4)] }), 0, 0, 0, 0, HALF_PI, 0));
  g.add(lashing(17.4, 4.8));
  return g;
}

/**
 * A raft of five lashed logs lying along Z, with two cross beams. It floats low: the logs' tops are about level with
 * the water, so that the survivor standing at the origin has their feet on the deck.
 */
export function raft() {
  const g = new THREE.Group();
  const tones = [C.bark, C.barkDark, C.bark, C.barkDark, C.bark];
  for (let i = 0; i < 5; i++) g.add(at(log(3.7, i % 2 ? 49 : 46, tones[i]), (i - 2) * 7.6, -1.2, i % 2 ? 1 : -1, HALF_PI, 0, 0));
  for (const z of [-15, 15]) {
    g.add(at(box(40, 2.4, 3.2, C.woodDark), 0, 3.6, z));
    for (let i = 0; i < 5; i++) g.add(at(box(4.6, 3.2, 4.4, C.rope), (i - 2) * 7.6, 3.9, z));
  }
  return g;
}

const def = (name, build, page) => ({ name, build, ...(page ? { page } : {}) });

export const tools = [
  def('tools/axe', () => face(axe())),
  def('tools/pick', () => face(pick())),
  def('tools/spear', () => face(spear())),
  def('tools/torch', () => face(torch())),
  def('tools/axe_iron', () => face(axeIron())),
  def('tools/pick_iron', () => face(pickIron())),
  def('tools/bow', () => face(bow())),
  def('tools/rod', () => face(rod()), 1),
  def('tools/paddle', () => face(paddle()), 1),
];
