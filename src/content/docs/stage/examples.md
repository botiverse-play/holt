---
title: Showcase & Runnable Examples
description: Playable browser demos and runnable Node.js simulation examples built on @holtjs/stage.
---

Try `@holtjs/stage` directly in your browser or run deterministic simulations from Node.js.

## 1. Interactive Browser Demos

- **[Interactive Homepage Playground →](../../)** — Full-screen interactive physics, gravity ricochets, and 180-character crowd pathfinding, paired with a four-step live code walkthrough.
- **<a href="./examples/minimal-game.html">Crowd Pathfinding &amp; Shockwaves (~140 lines) →</a>** — Move your cursor to guide 80 characters smoothly around two islands, and click anywhere to trigger a knockback shockwave with particles and camera shake.

## 2. Headless Node.js Simulation

All simulation modules (`ecs`, `spatial`, `nav`, `hit`, `particles`, `audio`) run directly in Node.js without a browser:

```ts
import { SoaWorld, defineComponent } from '@holtjs/stage/ecs';
import { sweptCircleHit } from '@holtjs/stage/hit';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage/nav';

const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
const world = new SoaWorld(64);
const hero = world.spawn();
world.add(hero, Pos, { x: 40, y: 150, depth: 150 });

const obstacles = [{ x: 170, y: 115, r: 34 }];
const flow = new FlowFieldGrid(
  buildCircleObstacleGrid(obstacles, {
    width: 400,
    height: 300,
    cellSize: 20,
    wallMargin: 8,
    obstacleMargin: 6,
  }),
);
flow.compute(0, 340, 150);

const hitT = sweptCircleHit(0, 150, 400, 0, 170, 115, 42);
console.log({ entities: world.count, hitT });
```
