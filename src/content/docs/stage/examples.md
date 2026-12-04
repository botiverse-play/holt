---
title: Interactive Showcase & Runnable Examples
description: Try @holtjs/stage live in WebGL2 or run deterministic headless simulations in Node.js.
---

Every browser demo below runs directly on `@holtjs/stage@0.5.0` pure ESM modules with zero runtime dependencies.

## 1. Full 2-Tab Interactive Showcase

<a href="./showcase/index.html"><strong>Launch Interactive Showcase →</strong></a>

- **Tab 1 — `2D Game Engine Lab`**: 220–500 `SoaWorld` ECS entities steering around 4 circular islands via `FlowFieldGrid` + `SpatialHashGrid` separation, toggleable BFS detour vs. direct-LOS flow vectors, click shockwaves (`hit` knockback + `ParticlePool` sparkles/bubbles + `AmbientEmitterPool` fireflies + `JuiceController` hitstop/trauma shake + procedural WebAudio foley), and live `buildSceneDigest()` telemetry.
- **Tab 2 — `UI & SurfaceTree`**: Analytic GPU SDF smooth & pixel-stepped panels, damped spring tweens, Flex & Wrap layout chips, floating multi-touch `VirtualJoystick`, and `SurfaceTree` Escape modal barrier.

## 2. Minimal Single-File Browser Examples

- <a href="./examples/minimal-game.html"><strong>Minimal 2D Game (~120 lines) →</strong></a> — 80 `SoaWorld` agents + `FlowFieldGrid` + `SpatialHashGrid` + click shockwave particles + `JuiceController`.
- <a href="./examples/minimal-ui.html"><strong>Minimal GPU SDF UI (~120 lines) →</strong></a> — `computeFlexLayout` 3-card tray (smooth SDF + `pixelStep: 2` + damped spring) + `SurfaceTree` Escape modal barrier + live `buildSceneDigest()` readout.

## 3. Zero-DOM Headless Node Simulation

```ts
import { SoaWorld, defineComponent, sortSlotsByDepth, partitionDepthBands } from '@holtjs/stage/ecs';
import { resolveCircleObstacles, sweptCircleHit } from '@holtjs/stage/hit';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage/nav';

const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
const world = new SoaWorld(64);
const pos = world.store(Pos);
const obstacles = [{ x: 170, y: 115, r: 34 }];
const flow = new FlowFieldGrid(
  buildCircleObstacleGrid(obstacles, { width: 400, height: 300, cellSize: 20, wallMargin: 8, obstacleMargin: 6 }),
);
flow.compute(0, 340, 150);

const hitT = sweptCircleHit(0, 150, 400, 0, 170, 115, 42);
console.log({ entities: world.count, hitT });
```
