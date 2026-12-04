---
title: Showcase & Runnable Examples
description: Playable browser showcase games, interactive demos, and headless Bun / Node.js video & simulation examples built on @holtjs/stage.
---

Play complete games and interactive demos built on `@holtjs/stage` and `@holtjs/craft` in your browser, or run deterministic simulations and 60 FPS video renders in Bun and Node.js.

## 1. Featured Game Showcase

- **<a href="/showcase/nightfall/">Nightfall · Isometric 2.5D Survival Game →</a>** — Gather resources by day, craft tools and workbenches, farm corn, swim between islands, and defend your camp with walls and towers against night waves across five distinct island maps (`Lone Isle`, `Archipelago`, `Mire`, `Highlands`, `Deep Woods`). Built with `@holtjs/stage` and `@holtjs/craft` (Dual-Grid chunked tilemaps, 2.5D depth-sorted billboards & sun shadows, Z-holdout equipment layering, dynamic night lighting, procedural audio, and English / 中文 toggle; source in [`showcase/nightfall/`](https://github.com/botiverse-play/holt/tree/main/showcase/nightfall)).

## 2. Interactive Playground & Bite-Size Demos

- **[Interactive Homepage Playground →](/)** — Full-screen interactive physics, gravity ricochets, and interactive maze pathfinding (`Click` to move the goal flag, `Drag` to build or clear walls), paired with a four-step live code walkthrough.
- **<a href="/stage/examples/minimal-game.html">Crowd Pathfinding &amp; Shockwaves (~160 lines) →</a>** — Click to move the target flag or trigger a knockback shockwave, and drag to place or clear stone walls while characters continuously route around obstacles.

## 3. Headless Bun & Node.js Simulation & Video

All simulation modules (`ecs`, `spatial`, `nav`, `hit`, `particles`, `audio`) and `createHeadlessStage` run directly in Bun and Node.js without a browser:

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
