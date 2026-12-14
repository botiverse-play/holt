# Building a 2.5D Survival Game

> End-to-end architecture recipe combining Dual-Grid chunked terrain, rotatable 2.5D camera, skeletal rigs, day/night campfires, crafting workstations, versioned saves, and localized mouse/gamepad HUD in @holtjs/stage.

- Canonical URL: https://holt.js.org/stage/survival-sandbox/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/survival-sandbox.md

---

This guide walks through how a rotatable 2.5D survival & crafting game (such as the live **[Nightfall showcase](/showcase/nightfall/)**) composes standalone `@holtjs/stage` and `@holtjs/craft` modules into one deterministic game loop without coupling rendering, simulation, and UI.

---

## 1. Module Composition Map

Each subsystem lives in its own tree-shakable subpath so you only pull in what your game uses:

| Layer | Subpaths | Detailed Reference |
|---|---|---|
| **Terrain & World Simulation** | `@holtjs/stage/tilemap`, `@holtjs/stage/world`, `@holtjs/stage/nav` | [Tilemaps, Inventories & World →](../tilemaps-and-world/) |
| **2.5D Camera, Rigs & Lighting** | `@holtjs/stage/projection`, `@holtjs/stage/rig2d`, `@holtjs/stage/lighting` | [2D & 2.5D Rigs, Projection & Lighting →](../rigs-projection-lighting/) |
| **ECS, Spatial Combat & Audio** | `@holtjs/stage/ecs`, `@holtjs/stage/hit`, `@holtjs/stage/particles`, `@holtjs/stage/audio` | [2D & 3D Game Systems →](../game-primitives/) |
| **HUD, Gamepad, Cursor & Tooltips** | `@holtjs/stage/flex`, `./surfaces`, `./gamepad`, `./cursor`, `./interaction`, `./tooltip` | [UI, Input & Surfaces →](../ui-and-surfaces/) |
| **Versioned Saves & Localization** | `@holtjs/stage/save`, `@holtjs/stage/i18n` | [Saves, DataSheets & I18n →](../save-and-i18n/) |
| **Offline 3D→2D Sprite Atlases** | `@holtjs/craft/three`, `@holtjs/craft/hd3d`, `@holtjs/craft/atlas` | [@holtjs/craft Asset Baker →](../../craft/) |

---

## 2. Recommended Scene Layering (`depth` & `SurfaceTree`)

Keep world projection, night darkness, and screen-locked HUD cleanly separated by `depth` and `SurfaceTree` bands:

1. **Ground & Upright Billboards (`depth: 10..200`)**: Mount `ChunkedTilemap` inside `stage25.groundWorld` (`mountStage25D`), and register the player, trees, boulders, walls, and night-wave monsters on `stage25.billboardLayer` so 360° camera `Q / E` rotation (`cam25.rotateSteps(±1)`) depth-sorts actors and oblique sun shadows automatically.
2. **Dynamic Night Darkness & Emissive Campfires (`depth: 500`)**: Mount `Lighting2DSystem` above the 2.5D world (`MULTIPLY` lightmap) and call `lighting.bindEmissive(campfireSprite, ...)` so torches and furnaces carve warm radial pools out of night darkness without dimming HUD panels.
3. **Screen-Locked HUD, Modals & Overlays (`depth: 1000+`, `scrollFactor: 0`)**: Mount hotbars, crafting menus, `TooltipLayer` (`scene.enableTooltips`), `InteractionLayer` (`DisplayObject.setButton`), and `CursorLayer` (`mountCursorLayer`) in screen space gated by `createSurfaceTree()` so opening an inventory or save-import modal automatically blocks world clicks and harvests.

---

## 3. Minimal End-to-End Wiring Skeleton

```ts
import { Scene, Scale, createGame } from '@holtjs/stage';
import { mountCursorLayer } from '@holtjs/stage/cursor';
import { createGamepadPlugin } from '@holtjs/stage/gamepad';
import { createI18n } from '@holtjs/stage/i18n';
import { DayNightCycle, Lighting2DSystem } from '@holtjs/stage/lighting';
import { Camera25D, mountStage25D } from '@holtjs/stage/projection';
import { createSaveSlotStore, defineSaveCodec, remapWorldDeltaIds } from '@holtjs/stage/save';
import { createSurfaceTree } from '@holtjs/stage/surfaces';
import {
  ChunkedTilemap,
  SurvivalBiomes,
  bakeDualGridTileset,
  createIslandBiomeGenerator,
  mountChunkedTilemap,
} from '@holtjs/stage/tilemap';
import { captureWorldDelta, defineWorldCatalog } from '@holtjs/stage/world';

const catalog = defineWorldCatalog({
  version: 1,
  items: [
    { id: 'log', maxStack: 20, fuelValueMs: 15_000 },
    { id: 'axe', maxStack: 1 },
  ],
  recipes: [
    { id: 'craft_axe', stationKind: 'hand', durationMs: 800, ingredients: [{ itemId: 'log', count: 2 }], outputs: [{ itemId: 'axe', count: 1 }] },
  ],
  rules: { harvestRangePx: 54 },
});

const i18n = createI18n({
  defaultLocale: 'en',
  catalogs: {
    en: `hint.tree : "Pine · Press [action:harvest] to chop"`,
    zh: `hint.tree : "松树 · 按 [action:harvest] 砍伐"`,
  },
});

const saveCodec = defineSaveCodec({
  gameId: 'island-sandbox',
  currentVersion: 1,
  normalize: (save, remapper) => ({ ...save, world: remapWorldDeltaIds(save.world, remapper) }),
  summarize: (save) => ({ day: save.day }),
});

class SurvivalScene extends Scene {
  private cam25!: Camera25D;
  private stage25!: ReturnType<typeof mountStage25D>;
  private lighting!: Lighting2DSystem;
  private tilemap!: ChunkedTilemap;
  private slots = createSaveSlotStore({ codec: saveCodec });

  create() {
    const surfaces = createSurfaceTree();
    this.game.kernel.bindCatalog(catalog);
    this.game.kernel.use(createGamepadPlugin({ surfaces }));
    this.game.kernel.actions
      .bind('moveLeft', ['KeyA', 'PadLeftStickLeft'])
      .bind('moveRight', ['KeyD', 'PadLeftStickRight'])
      .bind('moveUp', ['KeyW', 'PadLeftStickUp'])
      .bind('moveDown', ['KeyS', 'PadLeftStickDown'])
      .bind('harvest', ['Space', 'PadRightTrigger']);
    i18n.bindActionPrompts(this.game.kernel);

    // 1. Streaming Dual-Grid island + rotatable 2.5D projection
    this.tilemap = new ChunkedTilemap({
      chunkSize: 16,
      tileSize: 36,
      generator: createIslandBiomeGenerator({ seed: 42, islandRadiusTiles: 24 }),
    });
    const dg = bakeDualGridTileset('dg', 36, [
      { id: 'sand', fillColor: 0xe6c88c, edgeColor: 0xfef3c7, matches: (t) => t >= SurvivalBiomes.BEACH },
      { id: 'grass', fillColor: 0x5c8d3e, edgeColor: 0x3f6212, matches: (t) => t >= SurvivalBiomes.MEADOW },
    ]);
    const map = mountChunkedTilemap(this, this.tilemap, dg);

    this.cam25 = new Camera25D({ viewportWidth: this.scale.width, viewportHeight: this.scale.height });
    this.stage25 = mountStage25D(this, this.cam25, { depth: 10, shadows: true, autoResize: true });
    map.container.removeFromDisplayList();
    this.stage25.groundWorld.add(map.container);

    // 2. Day/night cycle + screen-space tooltips & unified cursor
    this.lighting = new Lighting2DSystem(this, {
      width: this.scale.width,
      height: this.scale.height,
      depth: 500,
      cycle: new DayNightCycle({ dayLengthMs: 360_000 }),
    });
    this.enableTooltips({ delayMs: 180, surfaces });
    mountCursorLayer(this, { surfaces });
  }

  update(_time: number, deltaMs: number) {
    const dn = this.lighting.update(deltaMs, (wx, wy, wz, out) => {
      const p = this.cam25.worldToScreen(wx, wy, wz);
      out.x = p.x;
      out.y = p.y;
      out.scale = p.scale;
    });
    this.stage25.syncDayNight(dn);
  }

  autosave(day: number) {
    this.slots.save('autosave', {
      day,
      world: captureWorldDelta({ seed: 42, simTimeMs: this.time.now, tilemap: this.tilemap }),
    });
  }
}

await createGame({
  parent: '#app',
  scale: { mode: Scale.RESIZE },
  scene: [SurvivalScene],
});
```

---

## 4. Headless Determinism & Automated Regression Tip

Because every module above runs against `EngineClock` and `StageKernel` without direct `window` dependencies, you can mount the exact same `SurvivalScene` inside [`createHeadlessStageAsync`](../webgpu-and-kernel/) in Bun or Node.js, drive crafting/building scenarios with `createInputTimeline().click('hud.craft.axe')`, verify HUD/tooltip state via [`buildSceneDigest()`](../tracing/), and compare frame hashes across runtimes in CI.
