# Debugging & Scene Snapshots

> Inspecting canvas scenes, draw-call counters, active surfaces, and cleanup callbacks in @holtjs/stage.

- Canonical URL: https://holt.js.org/stage/tracing/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/tracing.md

---

Because HTML5 `<canvas>` has no DOM inspector tree, `@holtjs/stage` includes `buildSceneDigest()` for inspecting live scenes from browser devtools, automated tests, and bug reports.

## Scene Snapshots (`@holtjs/stage/trace`)

Assign semantic identifiers (`trackId`, `role`, `alt`, `surface`) to important display objects and call `buildSceneDigest(scene)`:

```ts
import { buildSceneDigest } from '@holtjs/stage/trace';

const digest = buildSceneDigest(scene, {
  traceId: 'playtest-01',
  dpr: scene.dpr,
  surfaces: {
    active: () => surfaces.active(),
    topBarrier: () => surfaces.topBarrier(),
    isWorldBlocked: () => surfaces.isWorldBlocked(),
  },
});
```

A snapshot returns:
- **`clock`**: `frameSeq`, `simTimeMs`, `lastDeltaMs`, and `wallTimeMs`.
- **`renderer`**: active backend (`webgpu`, `webgl2`, `webgl`, or `canvas2d`), `drawCalls`, `flushes`, `tris`, `culled`, `texBinds`, and `sdfPanels`.
- **`plugins`**: registered `StageKernel` plugin IDs and status summaries.
- **`lifecycle` & `tweens`**: active node counts, cleanup error counters, and running tweens/springs.
- **`surfaces`**: active surface stack, `topBarrier`, and `isWorldBlocked`.
- **`nodes`**: tracked display objects (`trackId`, `role`, `alt`, `surface`, visibility, `zIndex`, and screen bounds).

:::note[No User Text Captured]
`buildSceneDigest()` never reads `TextObject.text` or user-entered strings — only explicit `trackId`, `role`, `alt`, and `surface` labels are included.
:::

## Cleanup Callbacks (`onDispose`)

Every `DisplayObject` and `Container` provides `onDispose(fn)` so subscriptions, timers, or external listeners clean up automatically when that node (or any ancestor `Container`) is destroyed:

```ts
const panel = scene.add.container(0, 0);
const unsubscribe = store.subscribe(updatePanel);
panel.onDispose(unsubscribe);

// Destroys child nodes, cancels owned tweens/springs, and calls `unsubscribe()`
panel.destroy(true);
```
