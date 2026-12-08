// World generation: one of several maps, 96x96 tiles of 40 px. A continuous ground function gives every point a
// height and soft biome weights; tiles take the strongest weight as their biome (used by gameplay, pathfinding and
// scattering). The same grid is handed to the engine's ChunkedTilemap, which draws it with Dual-Grid autotiling.
import { ChunkedTilemap, TileCellFlags } from '@holtjs/stage/tilemap';
import { TILE, GRID, WORLD } from './config.js';
import { mulberry32, fbm, smoothstep } from './util.js';
import { SCATTER, NODE_TYPES, CASTAWAYS } from './data.js';

export const BIOME = { SEA: 0, BEACH: 1, MEADOW: 2, FOREST: 3, ROCK: 4, MARSH: 5 };
export const BIOME_NAME = ['sea', 'beach', 'meadow', 'forest', 'rock', 'marsh'];
/** Sprite variant counts in the atlas (`env/<name>#<variant>`). */
export const NODE_VARIANTS = {
  tree_a: 3, tree_b: 3, palm: 2, tree_dead: 2, stump: 2, boulder: 3, ore: 2, flint: 2, clay: 2, grass: 3, twigs: 2, flower: 3,
  berry_bush: 2, berry_bush_empty: 2, reed: 2,
};
const CHUNK = 16;
const TAU = Math.PI * 2;

/**
 * The maps. `shape` picks how the land is laid out; `land` / `edge` / `noise` shape the island, the threshold pairs
 * move the biome borders, `palette` colours the ground (fill, edge, speckle per biome) and `animals` says how many
 * of each animal live here.
 */
export const MAPS = [
  {
    id: 'island', name: { en: 'Lone Isle', zh: '孤岛' },
    blurb: { en: 'One island: beach, meadow, woods, rock and marsh.', zh: '一座岛：沙滩、草地、森林、岩地和沼泽。' },
    shape: 'island', land: 0.44, edge: 1.5, noise: 0.52, rock: [0.2, 0.28], marsh: [0.36, 0.44], marshTop: [0.07, 0.13], forest: [0.51, 0.59],
    palette: { water: [0x4a9fb6, 0x7cc6d2, 0x5fb0c2], sand: [0xe4cf96, 0xf5e9c2, 0xd6c188], meadow: [0x8cb850, 0xa9d168, 0x7fab45], forest: [0x5d9440, 0x4a7d33, 0x6aa348], rock: [0xa39f93, 0xbcb8ac, 0x959185], marsh: [0x7a9460, 0x688252, 0x8ba46d] },
    animals: { wolf: 4, boar: 3, crocodile: 2 },
  },
  {
    id: 'archipelago', name: { en: 'Archipelago', zh: '群岛' },
    blurb: { en: 'A main island and five islets: swim between them.', zh: '一座主岛加五座小岛，游过去。' },
    shape: 'archipelago', land: 0.36, edge: 1.5, noise: 0.5, rock: [0.24, 0.32], marsh: [0.34, 0.42], marshTop: [0.07, 0.13], forest: [0.5, 0.58],
    palette: { water: [0x3fb0c8, 0x7fd6e0, 0x55c0d4], sand: [0xf0dca0, 0xfaf0c8, 0xe2cc8c], meadow: [0x8fc456, 0xaed86c, 0x80b64a], forest: [0x4f9a44, 0x3f8436, 0x5ea84c], rock: [0xa8a498, 0xc0bcb0, 0x9a968a], marsh: [0x7a9460, 0x688252, 0x8ba46d] },
    animals: { wolf: 3, boar: 2, crocodile: 4 },
  },
  {
    id: 'mire', name: { en: 'Mire', zh: '沼泽' },
    blurb: { en: 'Low and wet: reeds, clay and crocodiles.', zh: '又低又湿：芦苇、黏土和鳄鱼。' },
    shape: 'island', land: 0.36, edge: 1.7, noise: 0.46, rock: [0.3, 0.38], marsh: [0.5, 0.62], marshTop: [0.14, 0.22], forest: [0.7, 0.78],
    palette: { water: [0x4a8a7a, 0x6fae9a, 0x5a9a88], sand: [0xb8a878, 0xccbc8c, 0xa89868], meadow: [0x7a9a4a, 0x92b05a, 0x6c8c40], forest: [0x4a7a3a, 0x3c6a30, 0x588a44], rock: [0x8a8a80, 0xa0a096, 0x7c7c72], marsh: [0x5f7a48, 0x506a3c, 0x6e8a54] },
    animals: { wolf: 2, boar: 2, crocodile: 7 },
  },
  {
    id: 'highlands', name: { en: 'Highlands', zh: '荒山' },
    blurb: { en: 'Bare rock and ore; boars roam the few meadows.', zh: '裸岩和铁矿，野猪在零星的草地上游荡。' },
    shape: 'island', land: 0.5, edge: 1.4, noise: 0.5, rock: [0.02, 0.1], marsh: [0.25, 0.33], marshTop: [0.05, 0.1], forest: [0.55, 0.63],
    palette: { water: [0x4a90b0, 0x78b8d0, 0x5aa0be], sand: [0xd8c898, 0xe8dab0, 0xc8b888], meadow: [0x9aa860, 0xb2c070, 0x8a9852], forest: [0x5a8040, 0x4a7034, 0x68904a], rock: [0x9a9488, 0xb4aea0, 0x8a8478], marsh: [0x7a8a60, 0x6a7a52, 0x8a9a6c] },
    animals: { wolf: 3, boar: 7, crocodile: 1 },
  },
  {
    id: 'woods', name: { en: 'Deep Woods', zh: '密林' },
    blurb: { en: 'Forest almost everywhere, and wild wolves in it.', zh: '几乎全是森林，里面有野狼。' },
    shape: 'island', land: 0.44, edge: 1.45, noise: 0.52, rock: [0.24, 0.32], marsh: [0.3, 0.38], marshTop: [0.07, 0.13], forest: [0.3, 0.38],
    palette: { water: [0x3a9aa8, 0x6cc4cc, 0x4aaab6], sand: [0xe0cc90, 0xf0e0b4, 0xd0bc80], meadow: [0x6aa844, 0x84c058, 0x5c983a], forest: [0x3f8034, 0x326c2a, 0x4c903c], rock: [0x969a8c, 0xaeaea0, 0x888c7e], marsh: [0x6a8a50, 0x5a7844, 0x7a9a5c] },
    animals: { wolf: 8, boar: 4, crocodile: 2 },
  },
];
export const mapById = (id) => MAPS.find((m) => m.id === id) ?? MAPS[0];

/** The islets of an archipelago: a main island in the middle and five smaller ones around it. */
function makeIslets(rand) {
  const list = [{ x: 0.5, y: 0.5, r: 0.17 }];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + rand() * 0.7;
    const d = 0.31 + rand() * 0.04;
    list.push({ x: 0.5 + Math.cos(a) * d, y: 0.5 + Math.sin(a) * d, r: 0.09 + rand() * 0.035 });
  }
  return list;
}

function sampleGround(nx, ny, seed, out, map, islets) {
  let mask;
  if (islets) {
    mask = -0.32;
    for (const c of islets) {
      const d = Math.hypot(nx - c.x, ny - c.y) / c.r;
      if (d < 1) mask = Math.max(mask, 0.36 * (1 - d * d));
    }
  } else {
    mask = (1 - Math.hypot(nx - 0.5, ny - 0.5) * 2 * map.edge) * map.land;
  }
  const n = fbm(nx * 5.2 + 11.3, ny * 5.2 + 4.7, seed, 5);
  const n2 = fbm(nx * 12 + 3.1, ny * 12 + 9.2, seed + 77, 3);
  const h = 0.5 + mask + (n - 0.5) * map.noise + (n2 - 0.5) * 0.1;
  const e = h - 0.5;
  const r = fbm(nx * 3.4 + 90, ny * 3.4 + 20, seed + 9, 4);
  const m = fbm(nx * 4.2 + 50, ny * 4.2 + 80, seed + 5, 4);
  const sand = 1 - smoothstep(0.018, 0.05, e);
  const rock = smoothstep(map.rock[0], map.rock[1], e + (r - 0.5) * 0.16);
  const veg = (1 - sand) * (1 - rock);
  const marsh = (1 - smoothstep(map.marsh[0], map.marsh[1], m)) * (1 - smoothstep(map.marshTop[0], map.marshTop[1], e));
  const forest = smoothstep(map.forest[0], map.forest[1], m);
  out.h = h;
  out.sand = sand;
  out.rock = rock;
  out.marsh = veg * marsh;
  out.forest = veg * (1 - marsh) * forest;
  out.meadow = veg * (1 - marsh) * (1 - forest);
  return out;
}

export function generateWorld(seed, mapId = 'island') {
  const map = mapById(mapId);
  const rand = mulberry32(seed);
  const islets = map.shape === 'archipelago' ? makeIslets(rand) : null;
  const tiles = GRID * GRID;
  const biome = new Uint8Array(tiles);
  const elev = new Float32Array(tiles); // height above sea level, per tile
  const s = {};

  for (let ty = 0; ty < GRID; ty++) {
    for (let tx = 0; tx < GRID; tx++) {
      sampleGround((tx + 0.5) / GRID, (ty + 0.5) / GRID, seed, s, map, islets);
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

  // Spawn: the tile nearest the middle of the map whose whole 3x3 neighbourhood is land (meadow preferred).
  let spawnTile = -1;
  let bestD = Infinity;
  for (let i = 0; i < tiles; i++) {
    if (biome[i] === BIOME.SEA) continue;
    const tx = i % GRID;
    const ty = (i - tx) / GRID;
    let ok = true;
    for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (biome[(ty + oy) * GRID + tx + ox] === BIOME.SEA) { ok = false; break; }
    }
    if (!ok) continue;
    const d = Math.hypot(tx - GRID / 2, ty - GRID / 2) + (biome[i] === BIOME.MEADOW ? 0 : 8);
    if (d < bestD) { bestD = d; spawnTile = i; }
  }
  if (spawnTile < 0) spawnTile = biome.findIndex((b) => b !== BIOME.SEA);
  const spawn = { x: ((spawnTile % GRID) + 0.5) * TILE, y: (Math.floor(spawnTile / GRID) + 0.5) * TILE };
  const stx = Math.floor(spawn.x / TILE);
  const sty = Math.floor(spawn.y / TILE);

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
  for (let ty = 1; ty < GRID - 1; ty++) {
    for (let tx = 1; tx < GRID - 1; tx++) {
      const list = SCATTER[biome[ty * GRID + tx]];
      if (!list) continue;
      let roll = rand(); // the table's numbers are the chance of each thing on a tile: a roll past their sum leaves it bare
      for (const [type, p] of list) {
        if (roll < p) { addNode(type, tx, ty); break; }
        roll -= p;
      }
    }
  }
  // A guaranteed starter kit around the spawn so the first tools are always within reach.
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (Math.abs(nodes[i].tx - stx) <= 2 && Math.abs(nodes[i].ty - sty) <= 2) {
      occupied[nodes[i].ty * GRID + nodes[i].tx] = 0;
      nodes.splice(i, 1);
    }
  }
  const starters = ['twigs', 'flint', 'grass', 'twigs', 'flint', 'grass', 'berry_bush', 'tree_a', 'grass', 'twigs', 'flint', 'flower', 'tree_a', 'grass', 'berry_bush', 'twigs', 'flint', 'grass', 'tree_a', 'flower'];
  for (const type of starters) {
    for (let tries = 0; tries < 30; tries++) {
      const a = rand() * TAU;
      const d = 2.6 + rand() * 2.6;
      const tx = Math.round(stx + Math.cos(a) * d);
      const ty = Math.round(sty + Math.sin(a) * d);
      const i = ty * GRID + tx;
      if (tx < 1 || ty < 1 || tx >= GRID - 1 || ty >= GRID - 1 || occupied[i] || biome[i] === BIOME.SEA) continue;
      addNode(type, tx, ty);
      break;
    }
  }

  // Shallow sea tiles next to land: where the dead climb out at night, and where crocodiles lie in wait.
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

  // Where the animals of this map start: far enough from the spawn, and from each other.
  const animalSpawns = {};
  const tilesOf = (biomes) => {
    const out = [];
    for (let i = 0; i < tiles; i++) if (biomes.includes(biome[i]) && Math.hypot((i % GRID) - stx, Math.floor(i / GRID) - sty) > 9) out.push(i);
    return out;
  };
  const homes = {
    wolf: tilesOf([BIOME.FOREST, BIOME.MEADOW]),
    boar: tilesOf([BIOME.MEADOW, BIOME.FOREST]),
    crocodile: tilesOf([BIOME.MARSH]).concat(shore.map(([x, y]) => Math.floor(y / TILE) * GRID + Math.floor(x / TILE)).filter((i) => Math.hypot((i % GRID) - stx, Math.floor(i / GRID) - sty) > 9)),
  };
  for (const [kind, count] of Object.entries(map.animals)) {
    const pool = homes[kind] ?? [];
    const picked = [];
    for (let tries = 0; tries < count * 40 && picked.length < count && pool.length > 0; tries++) {
      const i = pool[Math.floor(rand() * pool.length)];
      const tx = i % GRID;
      const ty = Math.floor(i / GRID);
      if (picked.some((p) => Math.hypot((p % GRID) - tx, Math.floor(p / GRID) - ty) < 5)) continue;
      picked.push(i);
    }
    animalSpawns[kind] = picked.map((i) => [((i % GRID) + 0.5) * TILE, (Math.floor(i / GRID) + 0.5) * TILE]);
  }

  // Where the castaways wait to be found: on open beach or meadow, well away from the spawn and from each other.
  const castaways = [];
  const open = [];
  for (let i = 0; i < tiles; i++) {
    if ((biome[i] !== BIOME.BEACH && biome[i] !== BIOME.MEADOW) || occupied[i]) continue;
    if (Math.hypot((i % GRID) - stx, Math.floor(i / GRID) - sty) < 14) continue;
    open.push(i);
  }
  for (let tries = 0; tries < 600 && castaways.length < CASTAWAYS && open.length > 0; tries++) {
    const i = open[Math.floor(rand() * open.length)];
    const tx = i % GRID;
    const ty = Math.floor(i / GRID);
    if (castaways.some(([x, y]) => Math.hypot(x / TILE - tx, y / TILE - ty) < 12)) continue;
    castaways.push([(tx + 0.5) * TILE, (ty + 0.5) * TILE]);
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
  const doors = new Uint8Array(tiles); // the doors among them: the living walk through, the dead do not
  const deck = new Uint8Array(tiles); // the sea tiles a bridge stands on: walked on like land
  const explored = new Uint8Array(tiles);
  const world = {
    seed, map, rand, biome, elev, nodes, spawn, shore, animalSpawns, castaways, tilemap, blocked, doors, deck, explored, occupied,
    biomeAt(x, y) {
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      return tx < 0 || ty < 0 || tx >= GRID || ty >= GRID ? BIOME.SEA : biome[ty * GRID + tx];
    },
    /** Somewhere to stand: the land, and the sea where a bridge has been built. */
    isLand(x, y) {
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= GRID || ty >= GRID) return false;
      const i = ty * GRID + tx;
      return biome[i] !== BIOME.SEA || deck[i] === 1;
    },
    /** Open water: where one swims, sails and is bitten. */
    isWater(x, y) { return !this.isLand(x, y); },
    /** The land itself, without the bridges: where the dead may stand. */
    isGround(x, y) {
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= GRID || ty >= GRID) return false;
      return biome[ty * GRID + tx] !== BIOME.SEA;
    },
    /** Tile predicate for the engine's pathfinding: land with nothing solid on it. A door counts as open for the living. */
    tileOk(tx, ty, doorsOk = false) {
      if (tx < 0 || ty < 0 || tx >= GRID || ty >= GRID) return false;
      const i = ty * GRID + tx;
      return (biome[i] !== BIOME.SEA || deck[i] === 1) && (!blocked[i] || (doorsOk && doors[i] === 1));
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
      doors.fill(0);
      deck.fill(0);
      for (const n of nodes) if (!n.gone && n.def.solid) blocked[n.ty * GRID + n.tx] = 1;
      for (const b of structures) {
        if (b.dead) continue;
        if (b.def.bridge) deck[b.ty * GRID + b.tx] = 1;
        if (!b.def.solid) continue;
        blocked[b.ty * GRID + b.tx] = 1;
        if (b.def.door) doors[b.ty * GRID + b.tx] = 1;
      }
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
