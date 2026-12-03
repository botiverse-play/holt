# `@holtjs/stage` Subpath API Quick Reference

All symbols verified against `src/*.ts` (`@holtjs/stage@0.4.0`, 15 subpaths).

## `@holtjs/stage` (Core Engine Barrel)
- **Bootstrap & Lifecycle**: `Stage` / `Stage2D` (namespaces), `AUTO`, `WEBGPU`, `WEBGL`, `CANVAS`, `Scale`, `Scenes`, `Game`, `Scene`, `SceneManager`, `ScaleManager`, `GameLoop`, `EngineClock`, `LoaderPlugin`, `JsonCache`, `GameObjectFactory` (`scene.add.instancedBatch`, `customPass`, `panel`, etc.)
- **Display Graph**: `DisplayList`, `DisplayObject`, `Container`, `ImageObject`, `NineSliceObject`, `TileSpriteObject`, `RectangleObject`, `PanelObject`, `MsdfIconObject`, `TextObject`, `Graphics`, `BlitterObject`, `InstancedBatchObject`, `CustomPassObject`
- **Renderers & GPU Batchers**: `RendererWebGpu`, `requestWebGpuDevice`, `RendererGl`, `Renderer2D`, `SdfPanelBatcher`, `MsdfIconBatcher`, `PixelAaBatcher`, `Camera` (`.configureHiDpi()`, `.startFollow()`, `.stopFollow()`, `.screenToWorld()`, `.worldToScreen()`), `Texture`, `CanvasTexture`, `TextureSource`, `Frame`, `TextureManager`
- **Kernel & Input**: `StageKernel`, `ActionMap`, `createInputTimeline`, `createInputRecorder`, `createInputReplay`, `EventEmitter`, `Pointer`, `KeyboardPlugin` (`.isDown()`, `.justPressed()`, `.justReleased()`, `.injectKey()`), `InputPlugin`
- **Math & Color**: `BlendModes` (`NORMAL`, `ADD`, `MULTIPLY`, `SCREEN`), `TintModes`, `FilterMode`, `WHITE_RGB`, `BLACK_RGB`, `HEX_MASK`, `createMatrix2D`, `parseColor`, `rgbToCss`, `packColorAbgr`
- **Bundled UI/Observability Re-exports**: `computeFlexLayout`, `computeWrapLayout`, `resolvePadding`, `Easings`, `TweenManager`, `VirtualJoystick`, `clampJoystickOrigin`, `computeJoystickVector`, `isInJoystickZone`, `pullJoystickOrigin`, `quantizeJoystickDpad`, `SURFACE_BAND`, `createSurfaceTree`, `resolveSurfacePriority`, `surfacePriorityToDomZ`, `computeSurfaceDomZ`, `buildSceneDigest`, `sanitizeTrackToken`

## `@holtjs/stage/flex` (~2.3 kB gz · zero DOM)
- `resolvePadding(p)`
- `computeFlexLayout(container, items)` -> `FlexResult` (`{ w, h, rects }`)
- `computeWrapLayout(container, items)` -> `WrapResult` (`{ w, h, rects }`)
- Types: `FlexDir`, `FlexAlign`, `FlexJustify`, `FlexPadding`, `FlexContainerSpec`, `FlexItemSpec`, `FlexItemRect`, `FlexResult`, `WrapJustify`, `WrapContainerSpec`, `WrapItemSpec`, `WrapItemRect`, `WrapResult`

## `@holtjs/stage/tween` (~1.4 kB gz · zero DOM)
- `TweenManager`: `.to(opts)` (and `.add(opts)` alias), `.spring(opts)`, `.step(deltaMs)`, `.clear()`, `.stats()`
- `Easings`: standard easing functions (`linear`, `inQuad`, `outQuad`, `inOutQuad`, `inCubic`, `outCubic`, `inOutCubic`, `outQuart`, `inOutSine`, `outBack`)
- Types: `EasingFn`, `EasingName`, `DisposableOwner`, `TweenOptions`, `SpringOptions`, `TweenHandle`, `SpringHandle`, `TweenStats`

## `@holtjs/stage/joystick` (~4.4 kB gz)
- `VirtualJoystick` (multi-touch `pointer.id`-isolated floating/fixed joystick)
- Pure math helpers (zero DOM): `computeJoystickVector`, `isInJoystickZone`, `clampJoystickOrigin`, `pullJoystickOrigin`, `quantizeJoystickDpad`
- Types: `VirtualJoystickMode`, `JoystickVector`, `JoystickState`, `JoystickZoneRect`, `JoystickZonePredicate`, `JoystickZone`, `JoystickViewport`, `VirtualJoystickStyle`, `JoystickDpad`, `JoystickDpadOptions`, `VirtualJoystickOptions`

## `@holtjs/stage/surfaces` (~2.2 kB gz · zero DOM)
- `SURFACE_BAND`: ordered layer bands (`world`, `hud`, `panel`, `sheet`, `modal`, `popover`, `toast`, `fullscreen`, `system`)
- `createSurfaceTree()` -> `SurfaceTree` (`.register()`, `.active()`, `.topBarrier()`, `.isWorldBlocked()`, `.dispatchCancel()`, `.dispatchKey()`, `.dispatchFocus()`)
- DOM z-index projection: `resolveSurfacePriority`, `surfacePriorityToDomZ`, `computeSurfaceDomZ`
- Types: `SurfaceBandName`, `SurfaceBand`, `SurfaceScope`, `SurfaceBarrier`, `SurfaceNodeInput`, `SurfaceNodeInfo`, `SurfaceDomEntry`, dispatch context & result types

## `@holtjs/stage/trace` (~1.9 kB gz · zero DOM)
- `buildSceneDigest(scene, opts?)` -> `SceneDigest` (PII-free snapshot: `clock`, `viewport`, `renderer`, `lifecycle`, `tweens`, `overlays`, `surfaces`, `sandbox`, `nodes`)
- `sanitizeTrackToken(token)`

## `@holtjs/stage/spatial` (~1.2 kB gz · zero DOM)
- `SpatialHashGrid`: `.rebuild(count, xs, ys)`, `.queryRect(minX, minY, maxX, maxY, visitor)`, `.queryRadius(cx, cy, r, xs, ys, visitor)`, `.accumulateSeparation(selfIdx, x, y, minDist, xs, ys, out)`
- Functional helpers: `createSpatialHashBuffers`, `rebuildSpatialHash`, `querySpatialNeighborhood`, `querySpatialRadius`, `querySpatialRect`, `accumulateSpatialSeparation`
- Types: `Vec2`, `SpatialHashBuffers`, `SpatialHashOptions`

## `@holtjs/stage/hit` (~1.1 kB gz · zero DOM)
- Continuous & geometric hit tests: `sweptCircleHit(ax, ay, sx, sy, cx, cy, radius)` (displacement `(sx, sy)`, returns `t in [0, 1]` or `-1`), `arcSweepFirstContact`, `arcSweepTouches`, `circleOverlapsCircle`, `aabbOverlapsAabb`, `circleOverlapsAabb`, `pointToSegmentDistSq`, `segmentHitsCircle`, `capsuleHitsCircle`
- Collision push-out & knockback: `resolveCircleObstacles`, `resolveCircleAabb`, `knockbackDecay`, `knockbackInitialSpeed`, `stepKnockback`
- Types: `Point2`, `CircleObstacle`, `RectBounds`

## `@holtjs/stage/nav` (~2.3 kB gz · zero DOM)
- Multi-target FlowField: `buildCircleObstacleGrid`, `buildTileWalkGrid`, `computeFlowField`, `isFlowLineClear`, `sampleFlowStep`, `FlowFieldGrid` (`.compute(slot, tx, ty)`, `.sample(slot, x, y, tx, ty, dist?, opts?)` -> `[wx, wy] | null`)
- Point-to-point grid pathfinding: `hasGridLineOfSight`, `findGridPath`, `steerToward`
- Types: `TileWalkable`, `CircleGridOptions`, `FlowSampleOptions`, `GridLosOptions`, `GridPathOptions`

## `@holtjs/stage/particles` (~3.0 kB gz · zero DOM)
- Shapes & fade curves: `PARTICLE_RECT`, `PARTICLE_SPARKLE`, `PARTICLE_BUBBLE`, `PARTICLE_WAKE`, `FADE_PUNCH`, `FADE_SINE`, `FADE_FLICKER`, `FADE_EASE`, `FADE_LINEAR`, `FLAG_SIZE_POP`
- `ParticlePool`: `.spawn(opts)`, `.burst(x, y, opts)`, `.sparks(x, y, opts)`, `.puff(x, y, opts)`, `.step(dt, nowMs)`, `.activeCount`
- `drawParticlePool(gfx, pool)`
- `AmbientEmitterPool`: `.setEmitters(specs)`, `.step(dt, nowMs, view, opts?)`
- `JuiceController`: `.hitstop(ms, nowMs, cooldownMs?)`, `.shake(trauma)`, `.tick(deltaMs, nowMs)` -> effective `dt` (updates `.ox`, `.oy`, `.trauma`)

## `@holtjs/stage/audio` (~4.0 kB gz · zero DOM)
- Procedural Foley DSP: `renderFoley`, `renderFoleyVariants`, `createVariantPicker`, `buildSwimStrokeFoley`, `buildDiveInFoley`, `buildClimbOutFoley`, `buildStepWoodFoley`, `buildStepGrassFoley`, `buildStepSandFoley`, `buildStepStoneFoley`, `buildStepSoftFoley`
- Synth & Spatial Audio: `midi`, `noteNum`, `hz`, `synthVoice`, `tune`, `renderVoices`, `spatialMix`, `encodeWavPcm16`, `mulberry32`, `onePoleAlpha`, `softClipSample`

## `@holtjs/stage/ecs` (~3.5 kB gz · zero DOM)
- Entity & Schema: `defineComponent(name, schema)`, `entityIndex(id)`, `entityGeneration(id)`
- `SoaWorld`: `.spawn()`, `.despawn(e)`, `.alive(e)`, `.slotOf(e)`, `.entityAt(slot)`, `.register(def)`, `.store(def)`, `.maskOf(...defs)`, `.add(e, def, init?)`, `.remove(e, def)`, `.has(e, def)`, `.query(includeMask, outSlots, excludeMask?)`, `.syncSpatial(xCol, yCol, opts)`, `.queryRadius(...)`, `.queryRect(...)`, `.clear()`, `.stats()`
- 2.5D Sorting & Instanced Bands: `sortSlotsByDepth(slots, count, depthCol, tieCol?)`, `cullAndSortSlots(...)`, `partitionDepthBands(sortedSlots, sortedCount, depthCol, blockerDepths, blockerCount, outBands)`
- Types: `ComponentFieldType`, `ComponentSchema`, `ComponentColumns`, `ComponentDef`, `EntityId`, `DepthBand`, `EcsSpatialOptions`, `SoaWorldStats`

## `@holtjs/stage/headless`

- Functions: `createHeadlessStage` (with `.step()`, `.fastForward()`, `.pointerDown/Move/Up()`, `.keyDown/Up()`, `.recordFrames()`), `renderStoryboard`, `createAudioTimeline`
- Types: `HeadlessCanvasLike`, `CreateHeadlessCanvas`, `HeadlessStageOptions`, `HeadlessRecordedFrame`, `RecordFramesOptions`, `HeadlessStage`, `StoryboardOptions`, `StoryboardResult`, `AudioCueOptions`, `AudioTimelineOptions`, `AudioTimeline`

## `@holtjs/stage/kernel` (~2.8 kB gz · zero DOM)
- Classes & Factories: `StageKernel`, `ActionMap`, `createInputTimeline` (click by `trackId` or `{ x, y }`, drag, `pressKey`, `typeText`, optional visual cursor), `createInputRecorder`, `createInputReplay`
- Types: `StagePlugin`, `InputProvider`, `StageInputEvent`, `InputTargetSpec`, `InputTimelineOptions`, `InputTimelinePlugin`, `InputRecorderPlugin`, `RecordedInputEntry`

## `@holtjs/stage/webgpu` (~3.8 kB gz)
- `RendererWebGpu`, `requestWebGpuDevice(canvas, opts)`
- Types: `WebGpuDeviceLike`, `WebGpuCanvasContextLike`, `RendererWebGpuOptions`, `RequestWebGpuOptions`, `WebGpuBootstrapResult`
