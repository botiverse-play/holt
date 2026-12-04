// World generation: one island, 96x96 tiles of 40 px. A continuous ground function gives every point a height
// and soft biome weights; tiles take the strongest weight as their biome (used by gameplay, pathfinding and
// scattering). The same grid is handed to the engine's ChunkedTilemap, which draws it with Dual-Grid autotiling.
import { ChunkedTilemap, TileCellFlags } from '@holtjs/stage/tilemap';
import { TILE, GRID, WORLD } from './config.js';
import { mulberry32, fbm, smoothstep } from './util.js';
import { SCATTER, NODE_TYPES } from './data.js';

export const BIOME = { SEA: 0, BEACH: 1, MEADOW: 2, FOREST: 3, ROCK: 4, MARSH: 5 };
export const BIOME_NAME = ['海', '沙滩', '草地', '森林', '岩地', '沼泽'];
/** Sprite variant counts in the atlas (`env/<name>#<variant>`). */
export const NODE_VARIANTS = {
  tree_a: 3, tree_b: 3, palm: 2, tree_dead: 2, stump: 2, boulder: 3, ore: 2, flint: 2, clay: 2, grass: 3, twigs: 2, flower: 3,
  berry_bush: 2, berry_bush_empty: 2, reed: 2,
};
const CHUNK = 16;

function sampleGround(nx, ny, seed, out) {
  const d = Math.hypot(nx - 0.5, ny - 0.5) * 2;
  const n = fbm(nx * 5.2 + 11.3, ny * 5.2 + 4.7, seed, 5);
  const n2 = fbm(nx * 12 + 3.1, ny * 12 + 9.2, seed + 77, 3);
  const h = 0.5 + (1 - d * 1.5) * 0.44 + (n - 0.5) * 0.52 + (n2 - 0.5) * 0.1;
  const e = h - 0.5;
  const r = fbm(nx * 3.4 + 90, ny * 3.4 + 20, seed + 9, 4);
  const m = fbm(nx * 4.2 + 50, ny * 4.2 + 80, seed + 5, 4);
  const sand = 1 - smoothstep(0.018, 0.05, e);
  const rock = smoothstep(0.2, 0.28, e + (r - 0.5) * 0.16);
  const veg = (1 - sand) * (1 - rock);
  const marsh = (1 - smoothstep(0.36, 0.44, m)) * (1 - smoothstep(0.07, 0.13, e));
  const forest = smoothstep(0.51, 0.59, m);
  out.h = h;
  out.sand = sand;
  out.rock = rock;
  out.marsh = veg * marsh;
  out.forest = veg * (1 - marsh) * forest;
  out.meadow = veg * (1 - marsh) * (1 - forest);
  return out;
}

export function generateWorld(seed) {
  const rand = mulberry32(seed);
  const tiles = GRID * GRID;
  const biome = new Uint8Array(tiles);
  const elev = new Float32Array(tiles); // height above sea level, per tile
  const s = {};

  for (let ty = 0; ty < GRID; ty++) {
    for (let tx = 0; tx < GRID; tx++) {
      sampleGround((tx + 0.5) / GRID, (ty + 0.5) / GRID, seed, s);
      const i = ty * GRID + tx;
      elev[i] = s.h - 0.5;
      if (s.h < 0.5) { biome[i] = BIOME.SEA; continue; }
      let best = BIOME.BEACH;
      let bestW = s.sand;
      if (s.meadow > bestW) { best = BIOME.MEADOW; bestW = s.meadow; }
      if (s.forest > bestW) { best = BIOME.FOREST; bestW = s.forest; }
      if (s.rock > bestW) { best = BIOME.ROCK; bestW = s.rock; }
      if (s.marsh > bestW) { best = BIOME.MARSH; }
      biome[i] = best;
    }
  }

  // Spawn: the meadow tile nearest the island centre whose whole 3x3 neighbourhood is land.
  let spawnTile = -1;
  let bestD = Infinity;
  for (let i = 0; i < tiles; i++) {
    if (biome[i] !== BIOME.MEADOW) continue;
    const tx = i % GRID;
    const ty = (i - tx) / GRID;
    let ok = true;
    for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (biome[(ty + oy) * GRID + tx + ox] === BIOME.SEA) { ok = false; break; }
    }
    if (!ok) continue;
    const d = Math.hypot(tx - GRID / 2, ty - GRID / 2);
    if (d < bestD) { bestD = d; spawnTile = i; }
  }
  if (spawnTile < 0) spawnTile = biome.findIndex((b) => b !== BIOME.SEA);
  const spawn = { x: ((spawnTile % GRID) + 0.5) * TILE, y: (Math.floor(spawnTile / GRID) + 0.5) * TILE };

  // Scatter nodes: at most one per tile, chosen from the biome's table with one roll.
  const nodes = [];
  const occupied = new Uint8Array(tiles);
  const addNode = (type, tx, ty) => {
    const def = NODE_TYPES[type];
    const node = {
      type, def, tx, ty,
      x: (tx + 0.5) * TILE + (rand() - 0.5) * 14,
      y: (ty + 0.5) * TILE + (rand() - 0.5) * 14,
      variant: Math.floor(rand() * (NODE_VARIANTS[def.sprite] ?? 1)),
      hp: def.hp ?? 0, regrowDay: 0, gone: false, shakeAt: -1e9, tree: null,
    };
    nodes.push(node);
    occupied[ty * GRID + tx] = 1;
    return node;
  };
  const maxRoll = Math.max(...Object.values(SCATTER).map((list) => list.reduce((sum, [, p]) => sum + p, 0))) + 0.01;
  for (let ty = 1; ty < GRID - 1; ty++) {
    for (let tx = 1; tx < GRID - 1; tx++) {
      const list = SCATTER[biome[ty * GRID + tx]];
      if (!list) continue;
      let roll = rand() * maxRoll;
      for (const [type, p] of list) {
        if (roll < p) { addNode(type, tx, ty); break; }
        roll -= p;
      }
    }
  }
  // A guaranteed starter kit around the spawn so the first tools are always within reach.
  const stx = Math.floor(spawn.x / TILE);
  const sty = Math.floor(spawn.y / TILE);
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (Math.abs(nodes[i].tx - stx) <= 2 && Math.abs(nodes[i].ty - sty) <= 2) {
      occupied[nodes[i].ty * GRID + nodes[i].tx] = 0;
      nodes.splice(i, 1);
    }
  }
  const starters = ['twigs', 'flint', 'grass', 'twigs', 'flint', 'grass', 'berry_bush', 'tree_a', 'grass', 'twigs', 'flint', 'flower', 'tree_a', 'grass', 'berry_bush', 'twigs', 'flint', 'grass', 'tree_a', 'flower'];
  for (const type of starters) {
    for (let tries = 0; tries < 30; tries++) {
      const a = rand() * 6.283;
      const d = 2.6 + rand() * 2.6;
      const tx = Math.round(stx + Math.cos(a) * d);
      const ty = Math.round(sty + Math.sin(a) * d);
      const i = ty * GRID + tx;
      if (tx < 1 || ty < 1 || tx >= GRID - 1 || ty >= GRID - 1 || occupied[i] || biome[i] === BIOME.SEA) continue;
      addNode(type, tx, ty);
      break;
    }
  }

  // Shallow sea tiles next to land: where the dead climb out at night.
  const shore = [];
  for (let ty = 2; ty < GRID - 2; ty++) {
    for (let tx = 2; tx < GRID - 2; tx++) {
      const i = ty * GRID + tx;
      if (biome[i] !== BIOME.SEA) continue;
      let near = false;
      for (let oy = -2; oy <= 2 && !near; oy++) for (let ox = -2; ox <= 2; ox++) {
        if (biome[(ty + oy) * GRID + tx + ox] !== BIOME.SEA) { near = true; break; }
      }
      if (near) shore.push([(tx + 0.5) * TILE, (ty + 0.5) * TILE]);
    }
  }

  // The engine's sparse tile map, filled from the biome grid on demand (chunks outside the island are open sea).
  const tilemap = new ChunkedTilemap({
    chunkSize: CHUNK, tileSize: TILE, defaultGround: BIOME.SEA,
    generator: (cx, cy, chunk) => {
      for (let ly = 0; ly < CHUNK; ly++) {
        for (let lx = 0; lx < CHUNK; lx++) {
          const tx = cx * CHUNK + lx;
          const ty = cy * CHUNK + ly;
          const b = tx < 0 || ty < 0 || tx >= GRID || ty >= GRID ? BIOME.SEA : biome[ty * GRID + tx];
          chunk.ground[ly * CHUNK + lx] = b;
          if (b === BIOME.SEA) chunk.flags[ly * CHUNK + lx] = TileCellFlags.WATER;
        }
      }
    },
  });

  const blocked = new Uint8Array(tiles); // solid nodes and structures
  const explored = new Uint8Array(tiles);
  const world = {
    seed, rand, biome, elev, nodes, spawn, shore, tilemap, blocked, explored, occupied,
    biomeAt(x, y) {
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      return tx < 0 || ty < 0 || tx >= GRID || ty >= GRID ? BIOME.SEA : biome[ty * GRID + tx];
    },
    isLand(x, y) { return this.biomeAt(x, y) !== BIOME.SEA; },
    /** Tile predicate for the engine's pathfinding: land with nothing solid on it. */
    tileOk(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= GRID || ty >= GRID) return false;
      const i = ty * GRID + tx;
      return biome[i] !== BIOME.SEA && !blocked[i];
    },
    reveal(x, y, radius = 5) {
      const cx = Math.floor(x / TILE);
      const cy = Math.floor(y / TILE);
      for (let ty = Math.max(0, cy - radius); ty <= Math.min(GRID - 1, cy + radius); ty++) {
        for (let tx = Math.max(0, cx - radius); tx <= Math.min(GRID - 1, cx + radius); tx++) {
          if ((tx - cx) * (tx - cx) + (ty - cy) * (ty - cy) <= radius * radius) explored[ty * GRID + tx] = 255;
        }
      }
    },
    /** Recompute the solid-tile mask from nodes and structures, and mirror it into the tilemap's cell flags. */
    rebuildBlocked(structures) {
      blocked.fill(0);
      for (const n of nodes) if (!n.gone && n.def.solid) blocked[n.ty * GRID + n.tx] = 1;
      for (const b of structures) if (b.def.solid) blocked[b.ty * GRID + b.tx] = 1;
      for (let i = 0; i < tiles; i++) {
        const tx = i % GRID;
        const ty = (i - tx) / GRID;
        const solid = blocked[i] === 1;
        if (((tilemap.getFlags(tx, ty) & TileCellFlags.SOLID) !== 0) !== solid) tilemap.setSolid(tx, ty, solid);
      }
    },
  };
  world.rebuildBlocked([]);
  return world;
}

export { WORLD };
