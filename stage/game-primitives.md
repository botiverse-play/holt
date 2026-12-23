# 2D Game Systems

> Standalone simulation modules for deterministic frame coroutines, relational SoA ECS with sub-millisecond binary snapshots, spatial hashing, pathfinding, hit detection, particles, procedural locomotion feel, and synthesized audio.

- Canonical URL: https://holt.js.org/stage/game-primitives/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/game-primitives.md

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

### Sub-Millisecond Binary Snapshots & State Checksums

Because `SoaWorld` stores all entity handles, component membership bitmasks, and field values in flat `TypedArray` columns (`0 .. world.count - 1`), the entire simulation state serializes into a single 8-byte aligned `'HSOA'` binary frame in `< 0.1 ms` with zero object-graph traversal:

- **`world.snapshotByteLength()`** — exact byte size required to serialize the current `SoaWorld` state.
- **`world.snapshot(into?: Uint8Array)`** — writes the header (including a 32-bit component/tag schema hash), generational handle tables, slot bitmasks, and active dense columns into `into` (zero heap allocation when `into.byteLength >= world.snapshotByteLength()`) or allocates a tight `Uint8Array`.
- **`world.restore(bytes: Uint8Array)`** — verifies the `'HSOA'` header and schema hash, grows world capacity automatically if needed, restores exact generational `EntityId` handles and dense columns in place (keeping existing `world.query()` / `world.select()` views valid), and clears transient per-frame event tables.
- **`world.checksum()`** — computes a deterministic 32-bit unsigned FNV-1a hash (`0 .. 0xffffffff`) over active slots, bitmasks, and dense columns, canonicalizing `-0.0` and `NaN` bit patterns across JavaScript engines for lockstep and rollback desync checks.

```ts
// Preallocate a reusable binary buffer for zero-GC per-tick snapshots:
const slotBuf = new Uint8Array(world.snapshotByteLength() * 2);

const saved = world.snapshot(slotBuf); // subarray view into slotBuf
const hashBefore = world.checksum();

// Mutate, spawn, or despawn entities across subsequent frames...
const temp = world.spawn();
world.add(temp, Pos, { x: 999, y: 999, depth: 999 });
world.despawn(hero);

// Restore exact generational EntityIds, dense slots, and column values in < 0.1 ms:
world.restore(saved);
console.assert(world.alive(hero) && !world.alive(temp));
console.assert(world.checksum() === hashBefore);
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

## Particles, Camera Juice & Locomotion Feel (`@holtjs/stage/particles`)

```ts
import {
  ParticlePool,
  JuiceController,
  LocomotionFeel,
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

### Velocity-Driven Procedural Squash, Stretch & Lean (`LocomotionFeel`)

`LocomotionFeel` adds continuous, area-preserving secondary motion (`scaleX * scaleY === 1`) to any `SpriteObject`, `ImageObject`, or `Container` without baking extra transition frames into sprite sheets. Deformation is integrated via a sub-stepped damped spring in log-scale space (`scaleY = exp(s)`, `scaleX = exp(-s)`), automatically injecting:

- **Sharp-turn anticipation squash** (`turnSquash`, default `-0.18`) when movement direction reverses sharply;
- **Velocity-proportional landing thud** (`landSquashScale`, default `0.0014`) when vertical height `wz` touches down from airborne (`wz > 0.5 -> 0`);
- **Smooth horizontal velocity lean** (`maxLeanRad`, default `0.12` rad at `referenceSpeed`) and optional ground **stride hop** (`strideBobPx`, `strideFreqHz`).

```ts
const feel = new LocomotionFeel({
  stiffness: 260,
  dampingRatio: 0.62,
  maxLeanRad: 0.12,
  referenceSpeed: 180,
  strideBobPx: 2.5,
});

// Trigger explicit impulses on gameplay events (< 0 wide squash, > 0 tall stretch):
feel.impulse(0.26);  // dash or jump launch stretch
feel.impulse(-0.28); // melee swing or heavy hit squash

// Inside Scene.update(timeMs, deltaMs):
const sample = feel.step(deltaMs / 1000, { vx: heroVx, vy: heroVy, wz: heroZ });
feel.applyTo(heroSprite, baseScaleX, baseScaleY);
heroSprite.y = groundScreenY + sample.offsetY;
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
