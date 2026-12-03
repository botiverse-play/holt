# Canvas UI, Layout & SurfaceTree

Stage2D treats canvas-native UI as a first-class engineering problem: zero texture-baked rounded boxes, pure math layout, deterministic springs, multi-touch joysticks, and Godot-inspired unified input barriers.

## Analytic GPU SDF Panels (`PanelObject`)

`scene.add.panel(...)` renders crisp rounded rectangles directly in a batched WebGL2 SDF shader (with isomorphic Canvas2D fallback), supporting per-corner radii `[tl, tr, br, bl]`, inner borders, and optional `pixelStep` for crisp pixel-art stair-stepped corners:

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

## Pure Flex & Wrap Layout (`@holtjs/stage2d/flex`)

Zero-DOM layout solvers with `grow`, `shrink`, `min`/`max` clamping, `gap`, `padding`, and pixel snapping:

```ts
import { computeFlexLayout, computeWrapLayout } from '@holtjs/stage2d/flex';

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
```

## Damped Springs & Tweens (`@holtjs/stage2d/tween`)

All animations step off `EngineClock.lastDeltaMs` (never `Date.now()` or `setInterval`), support smooth mid-flight `setTarget()`, and automatically cancel via `owner.onDispose()`:

```ts
const spring = scene.tweens.spring({
  from: card.y + 18,
  to: card.y,
  stiffness: 280,
  damping: 15,
  owner: card,
  onUpdate: (y) => { card.y = y; },
});
```

## Multi-Touch `VirtualJoystick` (`@holtjs/stage2d/joystick`)

Strict `pointer.id` finger isolation with `fixed` and `floating` (+ `follow`) modes and 4/8-way D-pad quantization (`quantizeJoystickDpad`):

```ts
import { VirtualJoystick, quantizeJoystickDpad } from '@holtjs/stage2d/joystick';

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

## Unified Visual Stacking = Input Barrier (`@holtjs/stage2d/surfaces`)

Inspired by Godot's unified scene/input tree, `createSurfaceTree()` eliminates ad-hoc modal booleans and scattered CSS `z-index` values:

```ts
import { createSurfaceTree, computeSurfaceDomZ } from '@holtjs/stage2d/surfaces';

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

// Gate world interaction with one authoritative check
if (!surfaces.isWorldBlocked()) {
  handleWorldClick(x, y);
}

// Route Escape through top-most active surface
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const res = surfaces.dispatchCancel({
      inEditable: false,
      hasModifier: false,
      repeat: e.repeat,
      event: e,
    });
    if (res.handled) e.preventDefault();
  }
});
```
