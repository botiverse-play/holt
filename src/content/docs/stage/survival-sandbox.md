---
title: 2.5D Survival Worlds
description: Skeletal rigs (@holtjs/stage/rig2d), Dual-Grid chunked tilemaps (@holtjs/stage/tilemap), rotatable 2.5D projection (@holtjs/stage/projection), normal-mapped night lighting (@holtjs/stage/lighting), and binary delta saves (@holtjs/stage/world).
---

`@holtjs/stage` includes five modules for building rotatable 2.5D survival, crafting, and colony simulation worlds — cutout skeletal rigs, Dual-Grid autotiled terrain, oblique 2.5D cameras with sun shadows, dynamic night lighting, and compact world delta saves.

---

## 1. 2D Cutout Skeletal Rigs & Equipment (`@holtjs/stage/rig2d`)

Instead of pre-baking `hats × tools × armors × animations` sprite sheets, `Rig2DInstance` evaluates forward kinematics over 2D bones and attachment slots at runtime:

- **Instant Equipment & Skin Swaps**: `rig.setAttachment('tool', 'axe_iron')` or `rig.applySkin('miner')` swaps gear mid-stride without resetting the current animation frame.
- **Two-Layer Bone-Masked Mixer**: Play a looping `walk` animation on the base track while layering `chop` onto `['arm_r', 'hand_r', 'torso']` so characters swing tools or carry torches while moving.
- **Keyframe Events**: `rig.onEvent((name) => ...)` triggers `'step'` or `'axe_hit'` callbacks for footsteps and melee timing.

```ts
import { bakeCutoutAtlas, Rig2DInstance, mountRig2D } from '@holtjs/stage/rig2d';

const atlas = bakeCutoutAtlas('survivor', [
  { id: 'torso_tunic', width: 24, height: 28, ops: [{ kind: 'roundRect', x: 2, y: 2, w: 20, h: 24, r: 6, fill: 0x3b82f6 }] },
  { id: 'axe_iron', width: 28, height: 28, ops: [{ kind: 'rect', x: 12, y: 4, w: 4, h: 22, fill: 0x92400e }] },
]);
atlas.registerOnScene(scene);

const rig = new Rig2DInstance(survivorSkeleton);
rig.play('walk');
rig.setAttachment('tool', 'axe_iron');
rig.playOverlay('chop', { maskBones: ['arm_r', 'hand_r'] });

const view = mountRig2D(scene, rig, { depth: 20, trackId: 'actor.survivor' });
// In Scene.update(_t, deltaMs): view.update(deltaMs);
```

### Pre-Baked 3D→2D Equipment Layering & Hand Sockets

When pairing `SpriteObject` with isometric atlases baked via [`@holtjs/craft/three`](../../craft/), you can attach equipment in two ways:

1. **Depth-Masked Equipment Atlases (`SpriteObject.bindEquipment`)**: Bake `<tool>/<clip>/d<dir>/f<frame>` sheets with `baker.bakeEquipment(survivorDef, tools)` so hands and torsos naturally occlude the held item. At runtime, `bindEquipment` syncs frames and transforms automatically (hiding `<= 64×64` transparent placeholder frames when an item is fully behind the body):
   ```ts
   const equipSlot = survivor.bindEquipment(equipImage, 'equip/axe');
   equipSlot.setPrefix('equip/spear'); // swap item mid-animation; pass null to unequip
   ```
2. **Single-Sprite Hand Sockets (`ImageObject.syncAttachment`)**: Export a hand socket from `charKit.handBasisSocket(rig)` and call `weaponImg.syncAttachment(survivor, 'hand_r', { clipAngles })` each frame to follow hand position, foreshortening, and per-animation wrist angles from a single weapon sprite.

---

## 2. Sparse Chunked Tilemaps & Dual-Grid Autotiling (`@holtjs/stage/tilemap`)

`ChunkedTilemap` stores streaming `chunkSize × chunkSize` chunks across `±1,000,000` tile coordinates and marks neighboring chunk borders dirty automatically when terrain changes:

- **16-Tile Dual-Grid Autotiler (`computeDualGridMask`, `bakeDualGridTileset`)**: Evaluates a half-tile offset corner bitmask (`0..15`) so smooth coastlines, forest borders, and paths require **16 tiles per terrain layer** instead of 47 or 256, with built-in `2px` edge-and-corner texel extrusion (`extrude: 2`) so rotated `FilterMode.LINEAR` ground never bleeds adjacent cells.
- **Seamless Neighbor-Apron Chunk Caching (`mountChunkedTilemap`)**: Pre-composites all terrain layers of each `16×16` chunk onto a cached chunk texture across WebGPU, WebGL2, and Canvas2D (`chunkCache: true`) with a `2px` cross-chunk world-neighbor apron (`chunkApron: 2`), collapsing thousands of rotated tile quads down to ~12 chunk quads per frame with zero tile or chunk-boundary seams.
- **47-Tile Blob Autotiler (`computeBlob47Index`)**: 8-neighbor bitmask for connected walls, fences, and trenches.
- **Pathfinding Export**: `tilemap.extractWalkGrid(...)` feeds directly into `@holtjs/stage/nav` (`FlowFieldGrid` and `findGridPath`).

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
`scene.textures.get(key)` returns the 1×1 fallback `__DEFAULT` texture when `key` is unregistered. Check `if (!scene.textures.exists(key))` before registering procedural atlases.
:::

---

## 3. Rotatable 2.5D Camera & Upright Billboards (`@holtjs/stage/projection`)

`Camera25D` and `mountStage25D()` project flat tilemaps onto a rotatable oblique ground plane while keeping characters, trees, and structures standing upright:

- `stage25.groundWorld` rotates and foreshortens terrain chunks around the camera focus.
- `stage25.billboardLayer` keeps sprites upright facing the camera, sorted continuously by rotated depth, with optional oblique sun-cast ground shadows (`shadows: true`).
- `cam25.screenToGround(sx, sy)` inverts `cam25.worldToScreen(wx, wy, 0)` at any 360° camera `yaw` for exact ground mouse picking.

```ts
import { Camera25D, mountStage25D } from '@holtjs/stage/projection';

const cam25 = new Camera25D({
  viewportWidth: 1280,
  viewportHeight: 720,
  pitch: 0.84,
  zoom: 1.45,
});

const stage25 = mountStage25D(scene, cam25, {
  depth: 10,
  trackId: 'world.stage25d',
  shadows: true,
});
mountedMap.container.removeFromDisplayList();
stage25.groundWorld.add(mountedMap.container);

stage25.registerBillboard(pineTreeSprite, 112, -16);
stage25.registerBillboard(view.container, heroWx, heroWy);

// Rotate the camera in 45° steps (e.g. on Q / E):
// cam25.rotateSteps(1);
```

---

## 4. Day/Night Cycle, Emissive Glow & Normal-Mapped Lighting (`@holtjs/stage/lighting`)

Combine smooth ambient night darkness and flickering campfires (`Lighting2DSystem` + `bindEmissive`) with directional normal-mapped surface relief (`createSceneNormalLitPass`):

```ts
import {
  DayNightCycle,
  Lighting2DSystem,
  createSceneNormalLitPass,
} from '@holtjs/stage/lighting';

const dayNight = new DayNightCycle({ dayLengthMs: 480_000, initialTime01: 0.72 });
const lighting = new Lighting2DSystem(scene, { width: 1280, height: 720, depth: 500, cycle: dayNight });

// Attaches a flickering point light and draws `${key}_emissive` flames above night darkness:
lighting.bindEmissive(campfireSprite, {
  radius: 260,
  color: 0xffa94d,
  intensity: 1.2,
  flicker: 0.16,
});

// Directional normal-map rim lighting across billboards on WebGL2 (no-op fallback on Canvas2D):
createSceneNormalLitPass(scene, { source: stage25.billboardLayer, lighting, mode: 'rim' });

// Inside Scene.update(_t, deltaMs):
const dnState = lighting.update(deltaMs, (wx, wy, wz, out) => {
  const p = cam25.worldToScreen(wx, wy, wz);
  out.x = p.x;
  out.y = p.y;
  out.scale = p.scale;
});
stage25.syncDayNight(dnState); // rotates sun shadows & fades them out at night
```

---

## 5. Workstation Scheduler & `HWLD` Binary Delta Saves (`@holtjs/stage/world`)

Procedural maps only need to save what the player changed. `captureWorldDelta()` and `encodeWorldDeltaBytes()` serialize modified tiles, inventories (including perishable food spoilage), and active crafting stations into a compact binary `HWLD` buffer:

```ts
import {
  ItemRegistry,
  RecipeRegistry,
  WorkstationInstance,
  WorkstationScheduler,
  captureWorldDelta,
  decodeWorldDeltaBytes,
  encodeWorldDeltaBytes,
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

const scheduler = new WorkstationScheduler(items, recipes);
const furnace = scheduler.addStation(new WorkstationInstance('camp_furnace', 'furnace', items, -72, -24));
furnace.fuelInventory.addItem('log', 2);
furnace.inputInventory.addItem('log', 4);
furnace.enqueue(recipes.get('smelt_charcoal')!, 4);

// Catch up 20 seconds of smelting when returning to an unloaded base:
scheduler.stepAll(20_000);

// Encode & decode compact binary save data:
const bytes = encodeWorldDeltaBytes(captureWorldDelta({
  seed: 42,
  simTimeMs: 120_000,
  tilemap,
  inventories: { backpack: playerInv },
  scheduler,
}));
const restored = decodeWorldDeltaBytes(bytes);
```

### Pure-Data `WorldCatalog` & Zero-Reset Hot-Reload

Separate static balance tables (items, recipes, wave rules) from live simulation state with `defineWorldCatalog()` and `game.kernel.bindCatalog()`. During Vite / Bun HMR or automated A/B balance sweeps, `game.kernel.reloadCatalog(nextCatalog)` swaps item definitions, crafting durations, and rules in place without resetting player position, inventories, or active furnace progress:

```ts
import { defineWorldCatalog } from '@holtjs/stage/world';

const catalogV1 = defineWorldCatalog({
  version: 1,
  items: [
    { id: 'spear', maxStack: 1 },
    { id: 'twigs', maxStack: 40 },
  ],
  recipes: [
    { id: 'craft_spear', stationKind: 'hand', durationMs: 1500, ingredients: [{ itemId: 'twigs', count: 3 }], outputs: [{ itemId: 'spear', count: 1 }] },
  ],
  rules: { nightWaveIntervalSec: 180, spearDamage: 20 },
});

const catalogRuntime = game.kernel.bindCatalog(catalogV1, (diff, next) => {
  console.log('Hot-reloaded rules:', diff.changedRuleKeys, next.rules.spearDamage);
});

// Later (e.g. inside `import.meta.hot?.accept` or headless balance tests):
game.kernel.reloadCatalog(
  defineWorldCatalog({
    ...catalogV1,
    version: 2,
    rules: { nightWaveIntervalSec: 180, spearDamage: 26 },
  }),
);
```

---

## 6. Versioned Save Envelopes, Content ID Migrations & Compositional Localization (`@holtjs/stage/save` & `@holtjs/stage/i18n`)

Wrap world snapshots and player progress in `defineSaveCodec()` + `createSaveSlotStore()` for human-readable `.dl` `DataSheet` or compact `STGB` binary saves with CRC-32 verification, O(header) slot summaries, `v1 -> vN` schema migrations, renamed/retired item ID remapping (`remapWorldDeltaIds`), and `.bak` crash recovery — and pair content tables with `createI18n()` for `$(clause)` morpheme reuse, device-aware `[action:...]` prompts, and declarative field translation:

```ts
import { createSaveSlotStore, defineSaveCodec, remapWorldDeltaIds } from '@holtjs/stage/save';
import { createI18n } from '@holtjs/stage/i18n';

// 1. Versioned savegame codec with v1->v2 migration & content ID alias remapping
const saveCodec = defineSaveCodec({
  gameId: 'island-sandbox',
  currentVersion: 2,
  exactFloats: true,
  idAliases: {
    item: { meat: 'rotten_meat', deprecated_token: null },
    entityKind: { science_station: 'workbench' },
  },
  migrations: {
    1: (v1: any) => ({ ...v1, weather: 'clear' }),
  },
  normalize: (save, remapper) => ({
    ...save,
    world: remapWorldDeltaIds(save.world, remapper),
  }),
  summarize: (save) => ({ map: save.map, day: save.world.dayCount }),
});

const slots = createSaveSlotStore({ codec: saveCodec, maxBackups: 2 });
slots.save('autosave', { map: 'crag', weather: 'rain', world: restored });
const slotPreview = slots.inspect('autosave'); // O(header) CRC-verified { map: 'crag', day: 1 }

// 2. Compositional $(clause) localization + live data-table field translation
const i18n = createI18n({
  defaultLocale: 'en',
  catalogs: {
    en: `
      item.spear : "Spear"
      item.twigs : "Twigs"
      node.pine : "Pine"
      verb.pine : "chop"
      hint.harvest : "$(node.\${kind}) · Press [action:chop] to $(verb.\${kind}){needAxe, select, true { (needs $(item.spear))} other {}}"
    `,
    zh: `
      item.spear : "木矛"
      item.twigs : "树枝"
      node.pine : "松树"
      verb.pine : "砍伐"
      hint.harvest : "$(node.\${kind}) · 按 [action:chop] $(verb.\${kind}){needAxe, select, true {（需要$(item.spear)）} other {}}"
    `,
  },
});
i18n.bindActionPrompts(game.kernel.actions, game.kernel);

// Non-destructive localized view over Object.freeze'd WorldCatalog items:
const localizedItems = i18n.viewTable(catalogV1.items, {
  kind: 'array',
  idField: 'id',
  fields: { name: 'item.{id}' },
});
```
