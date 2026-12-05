---
title: 2D Game Systems
description: Standalone simulation modules for deterministic frame coroutines, relational SoA ECS, spatial hashing, pathfinding, hit detection, particles, and synthesized audio.
---

`@holtjs/stage` includes seven standalone simulation modules that run in browsers, Web Workers, Bun, and Node.js. Because they are imported separately from the core renderer, unused modules add nothing to your bundle.

## Deterministic Frame Coroutines (`@holtjs/stage/coroutine`)

Standard `async`/`await` with `setTimeout` tracks wall-clock time: it ignores game pauses, hitstop time-scaling, and headless `stage.fastForward()` ticks. `scene.script(function* (co) { ... })` (backed by `ScriptScheduler`) advances generator timelines strictly on deterministic `EngineClock` simulation ticks with sub-frame remainder carryover and automatic `finally` cleanup when `owner` disposes:

```ts
import { Easings } from '@holtjs/stage/tween';

// Multi-step boss attack sequence with zero ad-hoc timer fields:
scene.script(
  function* (co) {
    try {
      boss.playDirectional('boss/telegraph', dir);
      yield* co.wait(0.4); // 400 ms of simulation time (pauses during hitstop!)

      boss.playDirectional('boss/charge', dir);
      yield* co.tween(boss, { x: targetX, y: targetY }, 0.25, Easings.quadOut);

      // Wait for whichever happens first: 1.5 s recovery OR shield broken
      const outcome = yield* co.race([
        co.wait(1.5),
        co.until(() => boss.shieldHp <= 0),
      ]);
      if (outcome.index === 1) {
        yield* co.frames(30); // stunned for 30 simulation ticks
      }
    } finally {
      // Runs automatically if `task.cancel()` is called or `boss.destroy()` fires
      telegraphRing.setVisible(false);
    }
  },
  { owner: boss },
);
```

## TypedArray Relational SoA ECS (`@holtjs/stage/ecs`)

`SoaWorld` stores component fields in contiguous `TypedArray` columns (`f32`, `f64`, `i32`, `u32`, `u16`, `u8`) with dense swap-remove packing and generational 32-bit `EntityId` handles:

```ts
import {
  SoaWorld,
  defineComponent,
  sortSlotsByDepth,
  partitionDepthBands,
  type DepthBand,
} from '@holtjs/stage/ecs';

const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
const Tex = defineComponent('Tex', { primary: 'u16' });

const world = new SoaWorld(256);
let pos = world.store(Pos);
let tex = world.store(Tex);

const hero = world.spawn();
world.add(hero, Pos, { x: 120, y: 180, depth: 180 });
world.add(hero, Tex, { primary: 2 });

// Sort active slots by Y-depth (with optional texture tie-breaking to reduce draw flushes)
const slots = new Int32Array(world.count);
for (let s = 0; s < world.count; s++) slots[s] = s;
sortSlotsByDepth(slots, world.count, pos.depth, tex.primary);

// Split into painter's-order bands around static foreground/background blockers
const bands: DepthBand[] = [];
const blockers = new Float32Array([100, 220]);
const bandCount = partitionDepthBands(slots, world.count, pos.depth, blockers, blockers.length, bands);
```

:::caution[Re-bind raw column views after growth]
If you hold direct `world.store(Pos)` views and `world.spawn()` grows `SoaWorld` past its initial capacity, re-fetch `pos = world.store(Pos)` — or use `world.query(...)` below, which refreshes column references automatically on every `.each()` pass.
:::

### Relational Queries, Zero-Byte Tags & Per-Frame Event Tables

Declare read/write columns, zero-memory boolean tags (`defineTag`), and stateless per-frame event tables (`defineEvent`) so gameplay systems communicate without coupling or GC churn:

```ts
import { defineComponent, defineEvent, defineTag } from '@holtjs/stage/ecs';

const Vel = defineComponent('Vel', { vx: 'f32', vy: 'f32' });
const Alive = defineTag('Alive');
const Frozen = defineTag('Frozen');
const DamageEvent = defineEvent('Damage', { target: 'u32', amount: 'f32' });

world.addTag(hero, Alive);

// Compiled bitmask query: iterates matching dense slots with live TypedArray columns
const movers = world.query({
  read: [Vel],
  write: [Pos],
  with: [Alive],
  without: [Frozen],
});

movers.each((count, { Vel: v, Pos: p }, slots) => {
  for (let i = 0; i < count; i++) {
    const s = slots[i];
    p.x[s] += v.vx[s] * dt;
    p.y[s] += v.vy[s] * dt;
  }
});

// Emit and drain per-frame events across decoupled systems:
const dmgEvents = world.events(DamageEvent);
dmgEvents.emit({ target: hero, amount: 12 });

dmgEvents.each((n, cols) => {
  for (let i = 0; i < n; i++) {
    applyDamage(cols.target[i], cols.amount[i]);
  }
});
world.clearEvents(); // resets all event table counts in O(1) at end of tick
```

## Spatial Hash Grid (`@holtjs/stage/spatial`)

Uniform spatial grid for neighbor queries and crowd separation:

```ts
import { SpatialHashGrid } from '@holtjs/stage/spatial';

const grid = new SpatialHashGrid({
  originX: 0,
  originY: 0,
  width: 800,
  height: 600,
  cellSize: 28,
  maxItems: 512,
});

grid.rebuild(count, pos.x, pos.y);

const sep = { x: 0, y: 0 };
grid.accumulateSeparation(slot, pos.x[slot], pos.y[slot], 16, pos.x, pos.y, sep);
```

## Flow-Field & A* Pathfinding (`@holtjs/stage/nav`)

```ts
import { FlowFieldGrid, buildCircleObstacleGrid, findGridPath } from '@holtjs/stage/nav';

const obstacles = [{ x: 240, y: 200, r: 42 }];
const flow = new FlowFieldGrid(
  buildCircleObstacleGrid(obstacles, {
    width: 640,
    height: 480,
    cellSize: 28,
    wallMargin: 12,
    obstacleMargin: 8,
  }),
);
flow.compute(0, targetX, targetY);

const flowOut: [number, number] = [0, 0];
const wp = flow.sample(0, x, y, targetX, targetY, undefined, { out: flowOut });
const goalX = wp ? wp[0] : targetX;
const goalY = wp ? wp[1] : targetY;
```

:::tip[`FlowFieldGrid.sample()` returns a world waypoint, not a unit vector]
When an obstacle blocks line-of-sight, `sample()` returns `[wx, wy]` at the center of the next neighbor cell. When straight-line sight is clear, it returns `null` — steer directly toward `(targetX, targetY)`.
:::

## Hit Detection & Knockback (`@holtjs/stage/hit`)

```ts
import {
  sweptCircleHit,
  resolveCircleObstacles,
  knockbackDecay,
  stepKnockback,
} from '@holtjs/stage/hit';

// Pass displacement (+400, 0), not the endpoint! Returns t in [0, 1], or -1 on miss.
const hitT = sweptCircleHit(0, 150, 400, 0, 170, 115, 42);

const pt = { x: 250, y: 205 };
resolveCircleObstacles(pt, 6, obstacles);

const vel = { x: 220, y: -80 };
stepKnockback(vel, knockbackDecay(dt, 0.14), 4);
```

## Particles & Camera Feel (`@holtjs/stage/particles`)

```ts
import {
  ParticlePool,
  JuiceController,
  drawParticlePool,
  PARTICLE_SPARKLE,
  FADE_PUNCH,
} from '@holtjs/stage/particles';

const particles = new ParticlePool({ capacity: 320 });
const juice = new JuiceController({ level: 2, shakePx: [0, 3, 7] });

particles.burst(x, y, {
  count: 28,
  speed: 170,
  color: 0xffd866,
  color2: 0xfff8e7,
  size: 3,
  life: 0.42,
  shape: PARTICLE_SPARKLE,
  fade: FADE_PUNCH,
});
juice.hitstop(28, clock.simTimeMs, 140);
juice.shake(0.65);
```

## Synthesized Sound Effects (`@holtjs/stage/audio`)

```ts
import {
  renderFoley,
  buildSwimStrokeFoley,
  renderVoices,
  hz,
  spatialMix,
} from '@holtjs/stage/audio';

const ac = new AudioContext();
const splashPcm = renderFoley(buildSwimStrokeFoley(0), ac.sampleRate);
const chimePcm = renderVoices(
  [
    { w: 'tri', f: hz('e5'), d: 0.09, vol: 0.24 },
    { w: 'sin', f: hz('b5'), t: 0.035, d: 0.14, vol: 0.18 },
  ],
  ac.sampleRate,
);
const mix = spatialMix(dx, dy, 2, 12);
```
