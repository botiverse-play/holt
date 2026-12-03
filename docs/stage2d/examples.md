# Interactive Showcase & Runnable Examples

Every demo below runs directly in your browser using `@holtjs/stage2d@0.2.2` pure ESM modules with zero runtime dependencies.

## 1. Full 2-Tab Interactive Showcase

<a href="/stage2d/showcase/index.html" target="_self"><strong>Launch Interactive Showcase →</strong></a>

- **Tab 1 — `2D Game Engine Lab`**: 220–500 `SoaWorld` ECS entities steering around 4 circular islands via `FlowFieldGrid` + `SpatialHashGrid` separation, toggleable BFS detour vs. direct-LOS flow vectors, click shockwaves (`hit` knockback + `ParticlePool` sparkles/bubbles + `AmbientEmitterPool` fireflies + `JuiceController` hitstop/trauma shake + procedural WebAudio foley), and live `buildSceneDigest()` telemetry.
- **Tab 2 — `UI & SurfaceTree`**: Analytic GPU SDF smooth & pixel-stepped panels, damped spring tweens, Flex & Wrap layout chips, floating multi-touch `VirtualJoystick`, and `SurfaceTree` Escape modal barrier.

## 2. Minimal Single-File Browser Examples

- <a href="/stage2d/examples/minimal-game.html" target="_self"><strong>Minimal 2D Game (~120 lines) →</strong></a> — 80 `SoaWorld` agents + `FlowFieldGrid` + `SpatialHashGrid` + click shockwave particles + `JuiceController`.
- <a href="/stage2d/examples/minimal-ui.html" target="_self"><strong>Minimal GPU SDF UI (~120 lines) →</strong></a> — `computeFlexLayout` 3-card tray (smooth SDF + `pixelStep: 2` + damped spring) + `SurfaceTree` Escape modal barrier + live `buildSceneDigest()` readout.

## 3. Zero-DOM Headless Node Simulation

Every game primitive (`./spatial`, `./hit`, `./nav`, `./particles`, `./audio`, `./ecs`) runs identically in Node.js (`>= 22`) or Web Workers without DOM globals:

```ts
import { SoaWorld, defineComponent, sortSlotsByDepth, partitionDepthBands } from '@holtjs/stage2d/ecs';
import { resolveCircleObstacles, sweptCircleHit } from '@holtjs/stage2d/hit';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage2d/nav';

const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
const world = new SoaWorld(64);
const pos = world.store(Pos);
const obstacles = [{ x: 170, y: 115, r: 34 }];
const flow = new FlowFieldGrid(
  buildCircleObstacleGrid(obstacles, { width: 400, height: 300, cellSize: 20, wallMargin: 8, obstacleMargin: 6 }),
);
flow.compute(0, 340, 150);

// Deterministic swept projectile intersection (displacement +400, 0)
const hitT = sweptCircleHit(0, 150, 400, 0, 170, 115, 42);
console.log({ entities: world.count, hitT });
```
