---
title: Tracing-Native Observability & LIFO Disposal
description: Why Stage2D builds zero-PII structural tracing (EngineClock, buildSceneDigest, SurfaceTree telemetry) directly into the engine kernel.
---

Canvas applications have no native DOM tree — without structured telemetry built directly into the engine, debugging layout collapse, stuck modal barriers, draw-call spikes, or leaked listeners becomes guesswork for both humans and AI coding agents.

## Zero-PII `buildSceneDigest()` (`@holtjs/stage2d/trace`)

Attach static semantic tokens (`trackId`, `role`, `alt`, `surface`) to key display objects and call `buildSceneDigest(scene)` from devtools, CI assertions, RUM reporters, or AI coding agents:

```ts
import { buildSceneDigest } from '@holtjs/stage2d/trace';

const digest = buildSceneDigest(scene, {
  traceId: 'session-playtest-01',
  dpr: scene.dpr,
  surfaces: {
    active: () => surfaces.active(),
    topBarrier: () => surfaces.topBarrier(),
    isWorldBlocked: () => surfaces.isWorldBlocked(),
  },
});
```

Every digest includes:
- **`clock`**: monotonic `frameSeq`, clamped `simTimeMs` (`<= 100 ms/step`), `lastDeltaMs`, `wallTimeMs`.
- **`renderer`**: active backend (`webgl2` / `webgl` / `canvas2d`), `drawCalls`, `flushes`, `tris`, `culled`, `texBinds`, `sdfPanels`, `sdfDraws`.
- **`lifecycle` & `tweens`**: active node counts, disposer error counters, active tweens/springs.
- **`surfaces`**: active surface stack, `topBarrier`, `isWorldBlocked`.
- **`nodes`**: sanitized `trackId`, `role`, `alt`, `surface`, visibility, `zIndex`, and screen bounds.

:::note[Privacy by construction]
`buildSceneDigest()` **never** reads arbitrary `TextObject.text` or user input strings. Every semantic token passes `sanitizeTrackToken()` allowlisting so production RUM snapshots and AI debug loops carry zero PII.
:::

## LIFO Cascading Disposal (`onDispose`)

Every `DisplayObject` and `Container` maintains a lazily allocated `onDispose(fn)` cleanup list. Destroying a parent unwinds children and disposers in strict **LIFO** order with per-disposer error isolation:

```ts
const panel = scene.add.container(0, 0);
const unsubscribe = store.subscribe(updatePanel);
panel.onDispose(unsubscribe);

// Unwinds child nodes, cancels owned tweens/springs, and invokes `unsubscribe()`
panel.destroy(true);
```
