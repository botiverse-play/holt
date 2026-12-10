// The world of one map, read from the sheets and nothing else. No engine in here: tools/world-check.mjs runs it in Node.
import { parseDataSheet } from '@holtjs/stage/save';
import { lookOf } from './props.js';

/** The height of the water surface, in tiles. Terrain records below it are under water. */
export const WATER_LEVEL = 0;

/** The four sheets, parsed. `text` maps a sheet's name to its `.dl` text. */
export function readSheets(text) {
  const sheets = {};
  for (const name of ['content', 'maps', 'game', 'rules']) sheets[name] = parseDataSheet(text[name]);
  return sheets;
}

/** Every record of content.dl, whichever category list it is in. */
export function recordsOf(content) {
  return Object.entries(content).filter(([, v]) => Array.isArray(v)).flatMap(([, v]) => v);
}

/** "#ff7ebf7b" — the original writes colours as ARGB — as [r, g, b], 0..255. */
export function argb(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  return [(n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}

/**
 * The terrain and the placed things of one map.
 *
 * Cells are (x, y) with y the row of the grid; the renderer puts x on the world's X and y on its Z.
 * `heights` holds one height per grid corner ((size + 1) x (size + 1)), the mean of the cells that meet there, so
 * a shore slopes instead of stepping. A placed thing stands in the middle of its cell, on the cell's own height.
 *
 * `extra` is more to place, after what the map places itself: `{ dna, x, y }` like the map's own list, and
 * whatever else an entry carries (the menu scene's `tag`, `h` and `rotation`, src/menu.js) stays on its thing.
 */
export function buildWorld(sheets, key, extra = []) {
  const map = sheets.maps[key];
  if (!map?.terrain) throw new Error(`maps.dl has no map "${key}"`); // the sheet also holds a `meta` section
  const byId = new Map(recordsOf(sheets.content).map((r) => [r.id, r]));
  const { size, legend, grid } = map.terrain;
  if (grid.length !== size || grid.some((row) => row.length !== size)) throw new Error(`${key}: the terrain grid is not ${size} x ${size}`);

  const terrains = [];
  const terrainOf = new Map();
  for (const [ch, id] of Object.entries(legend)) {
    const record = byId.get(id);
    if (!record) throw new Error(`${key}: the legend names "${id}", which is not a record of content.dl`);
    if (typeof record.height !== 'number') throw new Error(`${key}: the terrain "${id}" has no height`);
    terrainOf.set(ch, terrains.length);
    terrains.push({
      id,
      name: record.name,
      height: record.height,
      rgb: record.color ? argb(record.color) : [128, 128, 128],
      surface: record.surface ?? [],
      density: record.density ?? 0,
    });
  }

  const cells = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = terrainOf.get(grid[y][x]);
      if (t === undefined) throw new Error(`${key}: cell ${x},${y} is "${grid[y][x]}", which is not in the legend`);
      cells[y * size + x] = t;
    }
  }
  const terrainAt = (x, y) => terrains[cells[Math.min(size - 1, Math.max(0, y)) * size + Math.min(size - 1, Math.max(0, x))]];

  const corners = size + 1;
  const heights = new Float32Array(corners * corners);
  for (let vz = 0; vz < corners; vz++) {
    for (let vx = 0; vx < corners; vx++) {
      let sum = 0;
      let n = 0;
      for (const dy of [-1, 0]) {
        for (const dx of [-1, 0]) {
          const cx = vx + dx;
          const cy = vz + dy;
          if (cx >= 0 && cy >= 0 && cx < size && cy < size) {
            sum += terrains[cells[cy * size + cx]].height;
            n++;
          }
        }
      }
      heights[vz * corners + vx] = sum / n;
    }
  }

  const things = [];
  const loose = [];
  for (const add of [...map.adds, ...extra]) {
    // only what `extra` carries stays on the thing: the maps' own lists have keys of their own (rotation, health, …)
    const { dna: _dna, x: _x, y: _y, ...rest } = extra.includes(add) ? add : {};
    for (const id of [add.dna].flat()) {
      const look = lookOf(id, byId.get(id));
      if (!look) {
        loose.push(id);
        continue;
      }
      const x = Math.floor(add.x);
      const y = Math.floor(add.y);
      const ground = terrainAt(x, y).height;
      things.push({
        ...rest,
        id,
        x,
        y,
        shape: look.shape,
        figure: look.figure,
        colors: look.colors,
        // a deck floats on the water; everything else stands on the ground, or on the water if its cell is under it
        base: look.shape === 'deck' ? WATER_LEVEL + 0.02 : Math.max(ground, WATER_LEVEL),
        loose: !byId.has(id),
      });
    }
  }

  return { key, name: map.name, size, terrains, cells, heights, terrainAt, things, loose, settings: map.settings, outline: map.outline };
}
