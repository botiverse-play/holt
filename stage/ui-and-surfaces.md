# Canvas UI & Layout

> Shader-rendered rounded and pixel-art panels, Flex/Wrap layout, spring animations, multi-touch VirtualJoystick, and SurfaceTree modal barriers.

- Canonical URL: https://holt.js.org/stage/ui-and-surfaces/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/ui-and-surfaces.md

---

`@holtjs/stage` includes UI primitives for drawing crisp HUD panels, computing responsive layouts, animating springs, handling touch joysticks, and blocking background input when modals open.

## Rounded & Pixel-Stepped Panels (`PanelObject`)

`scene.add.panel(...)` draws rounded rectangles directly in shaders on WebGPU and WebGL2 (with a matching Canvas2D fallback), supporting per-corner radii `[tl, tr, br, bl]`, borders, and `pixelStep` for stepped pixel-art corners without nine-slice textures:

```ts
const smooth = scene.add.panel(20, 20, 180, 76, {
  fillColor: 0xffd866,
  borderColor: 0x2c241d,
  borderWidth: 2,
  radius: 14,
});

const pixelArt = scene.add.panel(212, 20, 180, 76, {
  fillColor: 0x9be5aa,
  borderColor: 0x2c241d,
  borderWidth: 2,
  radius: 10,
  pixelStep: 2,
});
```

## Flex, Wrap & Nested Declarative UI Trees (`@holtjs/stage/flex`)

Compute single-row/wrap boxes directly, or declare an entire nested `row`/`col` UI tree with `mountFlexUi()` — solving intrinsic child sizes and flex stretch in two passes and batching every rounded panel background and border into **one GPU `ShapeBatchObject` draw call**:

```ts
import { computeFlexLayout, computeWrapLayout, mountFlexUi } from '@holtjs/stage/flex';

const row = computeFlexLayout(
  { dir: 'row', w: 560, h: 96, gap: 12, padding: 12, align: 'stretch' },
  [
    { w: 0, h: 72, grow: 1, minW: 80 },
    { w: 0, h: 72, grow: 2, minW: 120 },
  ],
);

const chips = computeWrapLayout(
  { w: 560, colGap: 8, rowGap: 8, padding: 0 },
  [{ w: 96, h: 26 }, { w: 110, h: 26 }, { w: 84, h: 26 }],
);

// Declarative nested HUD flattened into 1 GPU ShapeBatch + pooled labels & hit regions:
const hud = mountFlexUi(scene, {
  id: 'hud.root',
  surface: 'hud',
  dir: 'col',
  w: 1280,
  h: 720,
  padding: 12,
  justify: 'space-between',
  children: [
    {
      id: 'hud.topbar',
      dir: 'row',
      justify: 'space-between',
      children: [
        {
          id: 'hud.stats',
          w: 220,
          padding: 10,
          gap: 6,
          panel: { fillColor: 0x1e293b, borderColor: 0x475569, borderWidth: 2, radius: 10 },
          children: [{ id: 'hud.hp', text: 'HP 100 / 100', fontSize: 13, color: '#f8fafc' }],
        },
        {
          id: 'hud.pause',
          w: 52,
          h: 44,
          role: 'button',
          panel: { fillColor: 0x3b82f6, borderColor: 0x1e293b, borderWidth: 2, radius: 10 },
          text: 'II',
          onClick: () => pauseGame(),
        },
      ],
    },
  ],
});

// Re-solve layout in one call after viewport resize or language switch:
hud.relayout({ w: nextWidth, h: nextHeight });
```

## Damped Springs & Tweens (`@holtjs/stage/tween`)

```ts
scene.tweens.spring({
  from: card.y + 18,
  to: card.y,
  stiffness: 280,
  damping: 15,
  owner: card,
  onUpdate: (y) => { card.y = y; },
});
```

## Multi-Touch `VirtualJoystick` (`@holtjs/stage/joystick`)

```ts
import { VirtualJoystick } from '@holtjs/stage/joystick';

const joystick = new VirtualJoystick(scene, {
  mode: 'floating',
  follow: true,
  baseRadius: 46,
  knobRadius: 19,
  canCapture: () => !surfaces.isWorldBlocked(),
  trackId: 'hud.joystick',
  surface: 'world',
});
```

## Modal Input Barriers (`@holtjs/stage/surfaces`)

```ts
import { createSurfaceTree } from '@holtjs/stage/surfaces';

const surfaces = createSurfaceTree();

const disposeModal = surfaces.register({
  id: 'inventory.modal',
  band: 'modal',
  barrier: 'modal',
  onCancel: () => {
    closeInventory();
    return true;
  },
});

if (!surfaces.isWorldBlocked()) {
  handleWorldClick(x, y);
}
```

## Declarative Button States, `TooltipLayer` & Unified `CursorLayer` (`@holtjs/stage/interaction`, `./tooltip`, `./cursor`)

Declare `hover / pressed / disabled` button states, tooltips, and semantic cursor shapes directly on any `PanelObject`, composite `Container` (`[PanelObject, TextObject, ...]`), or `mountFlexUi` `FlexNodeSpec`:

- **`InteractionLayer` (`DisplayObject.setButton`, `DisplayObject.setDisabled`, `FlexNodeSpec.states`)**: Automatically resolves child-panel hit bounds on zero-sized `Container` buttons, derives tasteful default `hover` (brightened fill + top glint boost), `pressed` (darkened fill + `+1.5 px` tactile press-in), and `disabled` (`0.58` alpha + `'not-allowed'` cursor) feedback when explicit overrides are omitted, prevents sticky hover on mobile touchscreens, honors `SurfaceTree` modal barriers, and reports `node.interactionState` + `overlays.hoveredTrackId` / `overlays.pressedTrackId` in `buildSceneDigest()`.
- **`TooltipLayer` & `CursorLayer`**: `TooltipLayer` manages the `200 ms` dwell timer (`maxStepDeltaMs = 50` anti-flicker clamp), viewport edge-flipping, and mixed CJK/Latin word wrap, while `CursorLayer` hides the native OS cursor inside the canvas, restores it on `<input>` focus / canvas leave / `'touch'`, and draws its rounded focus/hover highlight ring (`showHoverRing = true`) around mouse-hovered buttons as well as `@holtjs/stage/gamepad` focused buttons:

```ts
import { mountCursorLayer } from '@holtjs/stage/cursor';

scene.enableTooltips({ delayMs: 200, surfaces });
mountCursorLayer(scene, { surfaces, clickRipples: true });

// Composite Container button: child Panel defines bounds & auto-styles hover/pressed/disabled!
const btnBg = scene.add.panel(0, 0, 260, 56, {
  fillColor: 0x74b559,
  borderColor: 0x2a1c12,
  borderWidth: 3,
  radius: 13,
  topGlintColor: 0xffffff,
  topGlintAlpha: 0.35,
  topGlintHeight: 12,
});
const btnLabel = scene.add.text(130, 18, 'New Game', { fontSize: '18px', fontStyle: 'bold', color: '#fff6dc' }).setOrigin(0.5, 0);
const btn = scene.add.container(40, 120, [btnBg, btnLabel]).setScrollFactor(0, 0);
btn.setTrackId('menu.new').setSurface('modal.title').setButton({
  onClick: () => startNewGame(),
});

const slot = scene.add.panel(40, 660, 52, 52, { fillColor: 0x1e293b, radius: 8 });
slot.setOrigin(0, 0).setScrollFactor(0, 0);
slot.setCursor('grab');
slot.setTooltip((ctx) =>
  ctx.source === 'gamepad'
    ? 'Pine Log — RT: Use | LT: Drop | X + LT: Half'
    : 'Pine Log — Left-click: Use | Shift+Right-click: Half',
);
```
