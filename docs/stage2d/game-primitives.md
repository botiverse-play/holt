# 2D Game Engine Primitives

`@holtjs/stage2d` ships six standalone, zero-DOM, zero-GC game simulation subpaths. Because `"sideEffects": false` and none of these are re-exported from the core barrel, they add **0 bytes** unless imported — and run identically in browsers, Web Workers, and Node.js servers.

## Zero-GC SoA ECS (`@holtjs/stage2d/ecs`)

`SoaWorld` stores entity components in contiguous `TypedArray` columns (`f32`, `f64`, `i32`, `u32`, `u16`, `u8`) with swap-remove dense packing and generational 32-bit `EntityId` handles:

```ts
import {
  SoaWorld,
  defineComponent,
  sortSlotsByDepth,
  partitionDepthBands,
  type DepthBand,
} from '@holtjs/stage2d/ecs';

const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
const Tex = defineComponent('Tex', { primary: 'u16' });

const world = new SoaWorld(256);
let pos = world.store(Pos);
let tex = world.store(Tex);

const hero = world.spawn();
world.add(hero, Pos, { x: 120, y: 180, depth: 180 });
world.add(hero, Tex, { primary: 2 });

// Zero-GC Y-depth sort with optional primary texture tie-breaking (minimizes GPU batch switches)
const slots = new Int32Array(world.count);
for (let s = 0; s < world.count; s++) slots[s] = s;
sortSlotsByDepth(slots, world.count, pos.depth, tex.primary);

// Partition into minimal 2.5D painter's-order bands around sorted static blockers
const bands: DepthBand[] = [];
const blockers = new Float32Array([100, 220]);
const bandCount = partitionDepthBands(slots, world.count, pos.depth, blockers, blockers.length, bands);
```

::: warning Re-bind column views after growth
If bulk `world.spawn()` calls grow `SoaWorld` beyond its initial capacity, its internal TypedArrays reallocate. Re-fetch `pos = world.store(Pos)` after spawning past capacity.
:::

## Spatial Hash Grid (`@holtjs/stage2d/spatial`)

CSR (Compressed Sparse Row) uniform spatial hash rebuilt in O(N) with zero heap allocations:

```ts
import { SpatialHashGrid } from '@holtjs/stage2d/spatial';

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

Or use `world.syncSpatial(pos.x, pos.y, opts)` directly on `SoaWorld`.

## Multi-Target FlowField & A* Navigation (`@holtjs/stage2d/nav`)

Bake obstacle grids once and guide hundreds of agents cleanly around islands or corridors:

```ts
import { FlowFieldGrid, buildCircleObstacleGrid, findGridPath } from '@holtjs/stage2d/nav';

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

// Reusable output tuple keeps per-agent sampling zero-GC
const flowOut: [number, number] = [0, 0];
const wp = flow.sample(0, x, y, targetX, targetY, undefined, { out: flowOut });
const goalX = wp ? wp[0] : targetX;
const goalY = wp ? wp[1] : targetY;
```

::: tip `FlowFieldGrid.sample()` returns a world waypoint, not a unit vector
When an obstacle blocks line-of-sight, `sample()` returns `[wx, wy]` at the center of the next BFS neighbor cell. When straight-line sight is clear, it returns `null` — steer directly toward `(targetX, targetY)`.
:::

## Deterministic Hit Detection & Knockback (`@holtjs/stage2d/hit`)

Uses IEEE-754 `Math.sqrt` on hot collision paths so browser prediction and authoritative server simulations agree identically:

```ts
import {
  sweptCircleHit,
  arcSweepFirstContact,
  resolveCircleObstacles,
  knockbackDecay,
  stepKnockback,
} from '@holtjs/stage2d/hit';

// Swept projectile from (0, 150) by displacement (+400, 0) against circle (170, 115, r=42)
// Note: (sx, sy) is displacement, NOT endpoint! Returns t in [0, 1], or -1 on miss.
const hitT = sweptCircleHit(0, 150, 400, 0, 170, 115, 42);

// Push entity smoothly out of circular obstacles
const pt = { x: 250, y: 205 };
resolveCircleObstacles(pt, 6, obstacles);

// Frame-rate-independent exponential knockback decay
const vel = { x: 220, y: -80 };
const decay = knockbackDecay(dt, 0.14);
stepKnockback(vel, decay, 4);
```

## Particles & Hit-Feel Juice (`@holtjs/stage2d/particles`)

Zero-GC particle rings, continuous ambient emitters (fireflies/ripples/dust), and hitstop + squared-trauma screen shake:

```ts
import {
  ParticlePool,
  AmbientEmitterPool,
  JuiceController,
  drawParticlePool,
  PARTICLE_SPARKLE,
  FADE_PUNCH,
} from '@holtjs/stage2d/particles';

const particles = new ParticlePool({ capacity: 320 });
const juice = new JuiceController({ level: 2, shakePx: [0, 3, 7] });

// On impact:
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

// Each frame:
const effDt = juice.tick(deltaMs, clock.simTimeMs);
particles.step(effDt > 0 ? effDt : deltaMs / 1000, clock.simTimeMs);
particleGfx.clear().setPosition(juice.ox, juice.oy);
drawParticlePool(particleGfx, particles);
```

## Procedural WebAudio Foley & Voices (`@holtjs/stage2d/audio`)

Synthesize deterministic footsteps, water strokes, spatial stereo chimes, and PCM16 WAV buffers in pure TypeScript — zero `.mp3` / `.ogg` downloads:

```ts
import {
  renderFoley,
  buildSwimStrokeFoley,
  renderVoices,
  hz,
  spatialMix,
} from '@holtjs/stage2d/audio';

const ac = new AudioContext();
const splashPcm = renderFoley(buildSwimStrokeFoley(0), ac.sampleRate);
const chimePcm = renderVoices(
  [
    { w: 'tri', f: hz('e5'), d: 0.09, vol: 0.24 },
    { w: 'sin', f: hz('b5'), t: 0.035, d: 0.14, vol: 0.18 },
  ],
  ac.sampleRate,
);
const mix = spatialMix(dx, dy, 2, 12); // { vol, pan } | null
```
