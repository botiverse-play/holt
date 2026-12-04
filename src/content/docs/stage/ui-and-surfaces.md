---
title: Canvas UI & Layout
description: Shader-rendered rounded and pixel-art panels, Flex/Wrap layout, spring animations, multi-touch VirtualJoystick, and SurfaceTree modal barriers.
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

## Flex & Wrap Layout (`@holtjs/stage/flex`)

```ts
import { computeFlexLayout, computeWrapLayout } from '@holtjs/stage/flex';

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
