# Tilemaps, Inventories & World

> Sparse streaming chunked tilemaps with 16-tile Dual-Grid & 47-tile Blob autotiling (@holtjs/stage/tilemap), item/recipe registries, offline workstation catch-up, hot-reloadable catalogs, and compact HWLD delta snapshots (@holtjs/stage/world).

- Canonical URL: https://holt.js.org/stage/tilemaps-and-world/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/tilemaps-and-world.md

---

`@holtjs/stage/tilemap` and `@holtjs/stage/world` provide streaming terrain chunks, zero-bleed autotiling, inventory/recipe rules, offline workstation simulation, and compact binary world deltas.

---

## 1. Sparse Chunked Tilemaps & Dual-Grid Autotiling (`@holtjs/stage/tilemap`)

`ChunkedTilemap` stores streaming `chunkSize × chunkSize` chunks across `±1,000,000` tile coordinates and invalidates adjacent chunk borders automatically whenever terrain cells change:

- **16-Tile Dual-Grid Autotiler (`computeDualGridMask`, `bakeDualGridTileset`)**: Evaluates a half-tile offset corner bitmask (`0..15`) so organic coastlines, meadow borders, and paths require **16 tiles per terrain layer** instead of 47 or 256, with built-in `2 px` edge-and-corner texel extrusion (`extrude: 2`) so rotated `FilterMode.LINEAR` ground never bleeds neighboring atlas cells.
- **Neighbor-Apron Chunk Caching (`mountChunkedTilemap`)**: Pre-composites terrain layers of each `16×16` chunk onto a cached GPU/Canvas chunk texture (`chunkCache: true`) with a `2 px` cross-chunk world-neighbor apron (`chunkApron: 2`), collapsing thousands of rotated tile quads into ~12 chunk quads per frame with zero seams.
- **47-Tile Blob Autotiler (`computeBlob47Index`)**: 8-neighbor bitmask with corner gating for connected walls, fences, roads, and trenches.
- **Navigation Grid Export**: `tilemap.extractWalkGrid(...)` feeds directly into [`@holtjs/stage/nav`](../game-primitives/) (`FlowFieldGrid` and `findGridPath`).

```ts
import { FilterMode } from '@holtjs/stage';
import {
  ChunkedTilemap,
  SurvivalBiomes,
  bakeDualGridTileset,
  createIslandBiomeGenerator,
  mountChunkedTilemap,
} from '@holtjs/stage/tilemap';

const tilemap = new ChunkedTilemap({
  chunkSize: 16,
  tileSize: 36,
  generator: createIslandBiomeGenerator({ seed: 42, islandRadiusTiles: 24 }),
});

const dgAtlas = bakeDualGridTileset(
  'island_dg',
  36,
  [
    { id: 'beach', fillColor: 0xe6c88c, edgeColor: 0xfef3c7, matches: (t) => t >= SurvivalBiomes.BEACH },
    { id: 'meadow', fillColor: 0x5c8d3e, edgeColor: 0x3f6212, matches: (t) => t >= SurvivalBiomes.MEADOW },
    { id: 'forest', fillColor: 0x2d5a36, edgeColor: 0x14532d, matches: (t) => t === SurvivalBiomes.FOREST },
  ],
  { extrude: 2, filterMode: FilterMode.LINEAR },
);

const mountedMap = mountChunkedTilemap(scene, tilemap, dgAtlas);
```

:::caution[Procedural Texture Guard]
`scene.textures.get(key)` returns the `1×1` fallback `__DEFAULT` texture when `key` is unregistered. Check `if (!scene.textures.exists(key))` before registering procedural atlases.
:::

---

## 2. Items, Inventories, Crafting & Offline Workstation Catch-Up (`@holtjs/stage/world`)

`@holtjs/stage/world` models stackable items, perishable spoilage timers, station-gated recipes, and deterministic workstation queues that fast-forward elapsed simulation time when players return to an unloaded base:

```ts
import {
  InventoryContainer,
  ItemRegistry,
  RecipeRegistry,
  WorkstationInstance,
  WorkstationScheduler,
} from '@holtjs/stage/world';

const items = new ItemRegistry().registerAll([
  { id: 'log', maxStack: 20, fuelValueMs: 15_000 },
  { id: 'charcoal', maxStack: 20 },
  { id: 'berries', maxStack: 40, spoilDurationMs: 180_000, spoiledItemId: 'rot' },
  { id: 'rot', maxStack: 40 },
]);

const recipes = new RecipeRegistry(items).register({
  id: 'smelt_charcoal',
  stationKind: 'furnace',
  durationMs: 4_000,
  ingredients: [{ itemId: 'log', count: 1 }],
  outputs: [{ itemId: 'charcoal', count: 1 }],
  requiresFuel: true,
});

const backpack = new InventoryContainer(16, items);
backpack.addItem('berries', 12);

const scheduler = new WorkstationScheduler(items, recipes);
const furnace = scheduler.addStation(new WorkstationInstance('camp_furnace', 'furnace', items, -72, -24));
furnace.fuelInventory.addItem('log', 2);
furnace.inputInventory.addItem('log', 4);
furnace.enqueue(recipes.get('smelt_charcoal')!, 4);

// Fast-forward 20 seconds of smelting in one deterministic call:
scheduler.stepAll(20_000);
```

---

## 3. Pure-Data `WorldCatalog` & Zero-Reset Hot-Reload

Separate static balance tables (items, recipes, wave parameters) from live simulation state with `defineWorldCatalog()` and `game.kernel.bindCatalog()`. During Vite / Bun HMR or headless A/B balance sweeps, `game.kernel.reloadCatalog(nextCatalog)` swaps item definitions, crafting durations, and rules in place without resetting player positions, inventories, or active workstation progress:

```ts
import { defineWorldCatalog } from '@holtjs/stage/world';

const catalogV1 = defineWorldCatalog({
  version: 1,
  items: [
    { id: 'spear', maxStack: 1 },
    { id: 'twigs', maxStack: 40 },
  ],
  recipes: [
    {
      id: 'craft_spear',
      stationKind: 'hand',
      durationMs: 1_500,
      ingredients: [{ itemId: 'twigs', count: 3 }],
      outputs: [{ itemId: 'spear', count: 1 }],
    },
  ],
  rules: { nightWaveIntervalSec: 180, spearDamage: 20 },
});

game.kernel.bindCatalog(catalogV1, (diff, next) => {
  console.log('Hot-reloaded rules:', diff.changedRuleKeys, next.rules.spearDamage);
});

// Inside HMR or automated balance sweeps:
game.kernel.reloadCatalog(
  defineWorldCatalog({
    ...catalogV1,
    version: 2,
    rules: { nightWaveIntervalSec: 180, spearDamage: 26 },
  }),
);
```

---

## 4. `HWLD` Binary World Delta Snapshots

Procedural worlds only need to persist what changed from the deterministic seed. `captureWorldDelta()` and `encodeWorldDeltaBytes()` pack modified tile coordinates, inventories (including remaining spoilage milliseconds), and active workstations into a compact binary `HWLD` buffer — ready to embed inside a versioned [`@holtjs/stage/save`](../save-and-i18n/) savegame envelope:

```ts
import {
  captureWorldDelta,
  decodeWorldDeltaBytes,
  encodeWorldDeltaBytes,
} from '@holtjs/stage/world';

const delta = captureWorldDelta({
  seed: 42,
  simTimeMs: 120_000,
  tilemap,
  inventories: { backpack },
  scheduler,
});

const bytes = encodeWorldDeltaBytes(delta);
const restoredDelta = decodeWorldDeltaBytes(bytes);
```
