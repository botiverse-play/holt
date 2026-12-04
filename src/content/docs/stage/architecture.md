---
title: Architecture
description: How @holtjs/stage organizes the frame loop, simulation vs. rendering, input routing, and UI layering.
---

`@holtjs/stage` keeps game logic independent from the active rendering backend so the same scene runs in browsers and headless Node.js scripts.

## 1. Frame Lifecycle: Simulation vs. Presentation

Each frame separates deterministic simulation ticks from visual preparation:

1. **`StageKernel.prestep(dtMs)`** — Polls active `InputProvider`s (keyboard/pointer, scripted timelines, or recorded replays) and updates `ActionMap` button states (`pressed`, `justPressed`, `justReleased`).
2. **`Scene.update(timeMs, deltaMs)`** — Advances gameplay state, physics, AI, animations, and tweens. During headless `stage.fastForward(ticks)` calls, **only** steps 1 and 2 run, skipping GPU/canvas rasterization completely.
3. **`StageKernel.update(dtMs)`** — Runs per-frame plugin hooks after scene logic settles.
4. **`Scene.preRender(timeMs, deltaMs)`** — Syncs camera matrices, depth-sorted 2.5D billboards, equipment attachments, and dynamic light positions right before pixels are drawn.
5. **Renderer Pass (`WebGPU` / `WebGL2` / `Canvas2D`)** — Draws the retained display list and offscreen `RenderTarget` passes.
6. **`StageKernel.postrender()`** — Runs post-frame hooks such as frame capture or replay recording.

## 2. Rendering Fallback Chain

When creating a `Game`, choose `WEBGPU` (after `await requestWebGpuDevice(canvas)`) or `AUTO` (`WebGL2` → `Canvas2D`). Display objects (`SpriteObject`, `ImageObject`, `PanelObject`, `Graphics`, `InstancedBatchObject`, `StageRenderTarget`) share one API across all backends, so switching renderers or running under `@holtjs/stage/headless` requires no scene code changes.

For the full list of import paths and bundle sizes, see [Getting Started → Modular Imports](../#modular-imports).

## 3. Unified Input Bus (`StageKernel`)

Instead of wiring DOM event listeners directly inside scenes, `game.kernel` routes physical devices, virtual touch joysticks, automated playtest scripts (`createInputTimeline`), and recorded input logs (`createInputReplay`) through one `ActionMap`. Gameplay code checks semantic actions such as `kernel.actions.justPressed('interact')`, making scenes testable and replayable deterministically.

## 4. Visual Stacking & Input Barriers (`SurfaceTree`)

Games frequently mix canvas HUD layers with HTML dialogs or overlays. `SurfaceTree` (`@holtjs/stage/surfaces`) assigns priority bands (`world` → `hud` → `workspace` → `popover` → `modal` → `system`) so:

- Opening a modal automatically blocks world pointer/keyboard input (`surfaces.isWorldBlocked()`) without ad-hoc boolean flags scattered across scenes.
- Pressing `Escape` routes to the topmost active surface's `onCancel` handler.
- Companion DOM overlays receive deterministic `z-index` values computed from the same stack (`computeSurfaceDomZ`).

For inspecting live scene trees, draw-call counters, and active surfaces at runtime, see [Debugging & Snapshots](../tracing/).
