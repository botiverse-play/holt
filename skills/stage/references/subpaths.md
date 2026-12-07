# `@holtjs/stage` Subpath API Quick Reference

All symbols verified against `src/*.ts` (`@holtjs/stage@0.35.0`, 37 subpaths).

## `@holtjs/stage` (~71.3 kB gz · Core Engine Barrel)
- **Bootstrap & Lifecycle**: `Stage` / `Stage2D` (namespaces), `AUTO`, `WEBGPU`, `WEBGL`, `CANVAS`, `Scale` (`NONE`, `FIT`, `RESIZE`), `Scenes`, `Game` (`.stepSimOnly()`, `.kernel`, `.anims`), `Scene` (`.update()` simulation + `.preRender()` presentation, `.anims`), `SceneManager`, `ScaleManager` (`.fitToContainer()`), `GameLoop`, `EngineClock`, `LoaderPlugin` (`.atlas()`), `JsonCache`, `GameObjectFactory` (`scene.add.sprite`, `shapeBatch`, `instancedBatch`, `customPass`, `panel`, `blitter`, etc.), `AnimationManager` (`.create()`, `.createFromAtlas()`, `.generateFrameNames()`, `.generateFrameNumbers()`)
- **Display Graph**: `DisplayList`, `DisplayObject` (reactive `.zIndex`, 6-DOF `.skewX`/`.skewY`/`.setSkew()`), `Container`, `ImageObject` (`.useFramePivot()`, `.getAnchor(name, space?)`, `.getAnchorPose(name, space?)`, 6-DOF `.syncAttachment(child, name, opts?)` with 8-tuple `ux/uy/vx/vy` foreshortening, isometric shear & `clipAngles`), `SpriteObject` (`.play()`, `.playDirectional(key, heading, { cameraYaw?, startFrame? })`, `.bindEquipment(target, prefix, opts?)`, `.onAnimEvent()`, `.pause()`, `.resume()`, `.stop()`), `NineSliceObject`, `TileSpriteObject`, `RectangleObject`, `PanelObject`, `MsdfIconObject`, `TextObject`, `Graphics` (GPU SDF fast-path + Canvas2D `Path2D` cache), `BlitterObject`, `InstancedBatchObject`, `ShapeBatchObject` (zero-texture SoA analytical SDF shapes), `CustomPassObject` (`restoreState: true` default, VAO-isolated)
- **Renderers & GPU Batchers**: `RendererWebGpu`, `requestWebGpuDevice`, `RendererGl` (`.createRenderTarget()`, `.renderToTarget(rt, content, cam?)`, `.restoreState()`), `StageRenderTarget` (`.camera`, `.readPixels()`), `Renderer2D` (4-corner frustum culling + sprite tint LRU cache), `SdfPanelBatcher`, `MsdfIconBatcher`, `PixelAaBatcher`, `Camera` (`.configureHiDpi()`, `.setBounds()`, `.clearBounds()`, `.startFollow()`, `.stopFollow()`, `.screenToWorld()`, `.worldToScreen()`, `.logicalToWorld()`, `.worldToLogical()`, `.clientToWorld()`), `Texture` (`.atlasYaw`), `CanvasTexture`, `TextureSource`, `Frame` (`.empty`, `.baseActor`, `.setPivot()`, `.setPixelPivot()`, `.setAnchor()`, `.getAnchor()`), `TextureManager` (`.exists()`, `.addAtlas()`, `.addCanvas()`, `.get()`)
- **Kernel & Input**: `StageKernel`, `ActionMap`, `createInputTimeline`, `createInputRecorder`, `createInputReplay`, `EventEmitter`, `Pointer`, `KeyboardPlugin` (`.isDown()`, `.justPressed()`, `.justReleased()`, `.injectKey()`), `InputPlugin`
- **Math & Color**: `BlendModes` (`NORMAL`, `ADD`, `MULTIPLY`, `SCREEN`), `TintModes`, `FilterMode`, `WHITE_RGB`, `BLACK_RGB`, `HEX_MASK`, `createMatrix2D`, `parseColor`, `rgbToCss`, `packColorAbgr`
- **Bundled UI/Observability Re-exports**: `computeFlexLayout`, `computeWrapLayout`, `resolvePadding`, `Easings`, `TweenManager`, `VirtualJoystick`, `clampJoystickOrigin`, `computeJoystickVector`, `isInJoystickZone`, `pullJoystickOrigin`, `quantizeJoystickDpad`, `SURFACE_BAND`, `createSurfaceTree`, `resolveSurfacePriority`, `surfacePriorityToDomZ`, `computeSurfaceDomZ`, `buildSceneDigest`, `sanitizeTrackToken`

## `@holtjs/stage/anims` (~3.1 kB gz · zero DOM)
- `AnimationManager`: `.create(cfg)`, `.createFromAtlas(textureKey, { defaultFrameRate?, defaultRepeat?, clips?, inheritFrom?, prefix?, overwrite? })`, `.generateFrameNames(key, cfg?)`, `.generateFrameNumbers(key, cfg?)`, `.exists(key)`, `.get(key)`, `.getDirectionalGroup(baseKey)`, `.listKeys()`, `.listDirectionalGroups()`
- Types: `AnimationFrameInput`, `CompiledAnimationFrame`, `AnimationConfig`, `StageAnimation`, `GenerateFrameNamesConfig`, `GenerateFrameNumbersConfig`, `AtlasClipRule`, `AtlasAutoAnimOptions`, `DirectionalAnimGroup`

## `@holtjs/stage/webgpu` (~15.4 kB gz · Native WebGPU Renderer)
- `RendererWebGpu`: WGSL textured quad/polygon batcher + WGSL analytical 4-corner rounded/pixel-stepped SDF `PanelObject` pipelines across `NORMAL`, `ADD`, `MULTIPLY`, `SCREEN` blends
- `requestWebGpuDevice(canvas, opts?)` -> `Promise<WebGpuBootstrapResult | null>`
- Types: `WebGpuDeviceLike`, `WebGpuCanvasContextLike`, `RendererWebGpuOptions`, `RequestWebGpuOptions`, `WebGpuBootstrapResult`

## `@holtjs/stage/kernel` (~4.8 kB gz · zero DOM)
- `StageKernel` (`game.kernel`): `.use(plugin)`, `.remove(id)`, `.get(id)`, `.addInputProvider(p)`, `.actions`, `.digest()`
- `ActionMap`: `.bind(action, codes)`, `.unbind(action)`, `.isDown(action)`, `.justPressed(action)`, `.justReleased(action)`, `.axis(negAction, posAction)`
- `createInputTimeline(opts?)`: `.moveTo()`, `.click(trackIdOrPt, atMs, opts?)`, `.drag()`, `.pressKey()`, `.typeText()` (with optional rendered virtual cursor & click ripples via `showCursor: true`)
- `createInputRecorder(id?)`, `createInputReplay(entries, id?)`, `createCameraDirector(opts?)` (`.cutTo()`, `.panTo()`, `.follow()`, `.spotlight()`, `.clearSpotlight()`), `RollbackSession` (`.fromSoaWorld()`, `.advance()`, `.applyAuthoritativeInput()`, `.rewindTo()`, `.checksumAt()`), `createRollbackSession(opts)`
- Types: `StagePlugin`, `InputProvider`, `StageInputEvent`, `InputTargetSpec`, `TimelineClickOptions`, `TimelineDragOptions`, `TimelineKeyOptions`, `InputTimelineOptions`, `InputTimelinePlugin`, `InputRecorderPlugin`, `RecordedInputEntry`, `CameraDirectorPlugin`, `CameraDirectorTarget`, `CameraPanOptions`, `CameraSpotlightOptions`, `RollbackStateCodec`, `RollbackSessionOptions`, `RollbackResult`, `RollbackStats`

## `@holtjs/stage/headless` (~44 kB gz · Headless WebGPU, Alpha Overlays, FFmpeg Compositor & Batch Rollouts)
- `createHeadlessStageAsync(opts)` (`openHeadlessStage`), `createHeadlessStage(opts)`: `.step()`, `.stepToMs()`, `.stepToFrame()`, `.fastForward(frames)`, `.pointerDown/Move/Up()`, `.keyDown/Up()`, `.toRgba()`, `.toRgbaAsync()`, `.toPng()`, `.toPngAsync()`, `.encodeVideo(opts)` (`alpha?: boolean`), `.digest()`, `.recordFrames({ ..., reuseFrameBuffer? })`
- `composeVideoLayers(opts)` (`CompositeOverlayLayer` `scale`/`width`/`height`), `buildFfmpegCompositeArgs(opts)`, `computeSubtitleCuesFromAudioFiles(segs, opts?)`, `unpremultiplyRgbaInPlace(rgba)`
- `runHeadlessRollouts(opts)` -> `HeadlessRolloutReport` (`summary` with `min / max / mean / p50 / p95 / sum`, `ticksPerSecond`, `results`)
- `renderStoryboard(stage, opts)` -> `{ png, width, height, digests }`
- `createAudioTimeline(opts?)`: `.addAtMs()`, `.addAtFrame()`, `.toStereoPcm16()`, `.toWav()`
- Types: `HeadlessCanvasLike`, `CreateHeadlessCanvas`, `HeadlessStageOptions`, `AsyncHeadlessStageOptions`, `HeadlessRecordedFrame`, `RecordFramesOptions`, `HeadlessStage`, `StoryboardOptions`, `StoryboardResult`, `AudioCueOptions`, `AudioTimelineOptions`, `AudioTimeline`, `EncodeVideoWithFfmpegOptions`, `EncodeVideoResult`, `ComposeVideoLayersOptions`, `ComposeVideoLayersResult`, `CompositeVideoCut`, `CompositeOverlayLayer`, `CompositeVoiceoverSegment`, `HeadlessRolloutOptions`, `HeadlessRolloutReport`, `MetricSummaryStats`

## `@holtjs/stage/rig2d` (~5.7 kB gz · zero DOM)
- Skeleton & Mixer: `defineRig2DSkeleton(def)`, `Rig2DInstance` (`.play(clip, opts?)`, `.playOverlay(clip, { maskBones?, loop? })`, `.clearOverlay()`, `.setAttachment(slot, attachment)`, `.applySkin(skinNameOrMap)`, `.setSlotTint()`, `.setBoneManualOffset()`, `.onEvent(fn)`, `.step(deltaMs)`, `.getBoneWorldTransform(bone, out?)`)
- Scene Mounting & Procedural Cutout Baker: `mountRig2D(scene, instance, opts?)` (`.container`, `.update(deltaMs?)`, `.sync()`, `.destroy()`), `bakeCutoutAtlas(textureKey, parts, createCanvas?)` (`.registerOnScene(scene)`), `wrapAngleDelta`, `evalRigCurve`
- Types: `RigCurveKind`, `RigBoneDef`, `RigSlotDef`, `RigAttachmentDef`, `RigKeyframe`, `RigEventKeyframe`, `RigClipDef`, `RigSkeletonDef`, `CompiledBone`, `CompiledSlot`, `Rig2DSkeleton`, `RigPlayOptions`, `RigOverlayOptions`, `RigWorldTransform`, `RigEventListener`, `MountRig2DOptions`, `Rig2DView`, `CutoutShapeOp`, `CutoutPartSpec`, `BakedCutoutAtlas`

## `@holtjs/stage/tilemap` (~3.5 kB gz · zero DOM)
- Sparse Chunk Storage: `ChunkedTilemap` (`.getGround(tx, ty)`, `.setGround(tx, ty, turfId)`, `.getOverlay(tx, ty)`, `.setOverlay(tx, ty, id, solid?)`, `.isWalkable(tx, ty)`, `.sampleDualGridMask()`, `.sampleOverlayBlob47()`, `.extractWalkGrid(...)`, `.exportModifiedCells()`), `TileCellFlags`, `packChunkKey`, `unpackChunkX`, `unpackChunkY`, `floorDiv`, `positiveMod`
- Autotilers & Procedural Biomes: `computeDualGridMask(...)` (16-tile half-offset Dual-Grid), `computeBlob47Index(...)` (47-tile Blob), `bakeDualGridTileset(textureKey, tileSize, layers, opts?)` (`extrude: 2`, `filterMode`), `SurvivalBiomes`, `createIslandBiomeGenerator(cfg)`, `hash2D`, `valueNoise2D`, `fbm2D`
- Scene Streaming Adapter: `mountChunkedTilemap(scene, tilemap, atlas, opts?)` -> `MountedChunkedTilemap` (`.container`, `.update(viewBounds)`, `.destroy()`, default `chunkCache: true` + `chunkApron: 2`)
- Types: `TileChunk`, `ChunkGeneratorFn`, `ChunkedTilemapOptions`, `IslandBiomeConfig`, `DualGridLayerSpec`, `BakeDualGridTilesetOptions`, `BakedDualGridAtlas`, `MountChunkedTilemapOptions`, `MountedChunkedTilemap`

## `@holtjs/stage/projection` (~2.8 kB gz · zero DOM)
- `Camera25D`: `.worldToScreen(wx, wy, wz?, out?)`, `.screenToGround(sx, sy, planeZ?, out?)` (exact inverse across any 360° `yaw`), `.rotateSteps(steps, stepAngleRad?)`, `.setYawImmediate(yawRad)`, `.step(deltaMs)`, `.getGroundViewportBounds()`, `.computeSunShadowVector(...)`
- `mountStage25D(scene, cam, opts?)` -> `Stage25DRig` (`.groundWorld`, `.shadowLayer`, `.billboardLayer`, `.registerBillboard(node, wx, wy, opts?)`, `.removeBillboard(entryOrNode)`, `.setSunShadow(cfg)`, `.syncDayNight(state)`, `.update(deltaMs?)`, `.destroy()`)
- Types: `Camera25DConfig`, `ProjectedPoint25D`, `Shadow25DConfig`, `BillboardOptions25D`, `BillboardEntry`, `MountStage25DOptions`, `Stage25DRig`

## `@holtjs/stage/lighting` (~9.2 kB gz · zero DOM)
- `DayNightCycle`: `.step(deltaMs)`, `.setTime01(t)`, `.sample(out?)` -> `DayNightState` (`phase`, `ambientRgb`, `darkness`, `sunAzimuthRad`, `sunElevationRad`), `lerpRgb`
- Normal Maps & Per-Pixel Evaluation: `computeNormalMapPixels(rgba, w, h, opts?)` (3×3 Sobel height-to-normal), `bakeNormalMapCanvas(srcCanvas, createCanvas?, opts?)`, `evaluateNormalLitPixel(...)`
- Scene Lightmap, Self-Lit Emissive & Batched Normal Passes: `Lighting2DSystem` (`.emissiveLayer`, `.screenLights`, `.currentAmbientRgb`, `.addLight(light)`, `.getLight(id)`, `.removeLight(id)`, `.bindEmissive(sprite, opts?)`, `.setAmbientOverride(rgb)`, `.update(deltaMs, projectToScreen?)`, `.destroy()`), `createNormalLitSpritePass(scene, diffKey, normKey, getQuadsAndLights)`, `createSceneNormalLitPass(scene, opts)`
- Types: `DayPhase`, `DayNightConfig`, `DayNightState`, `NormalMapBakeOptions`, `PointLight2D`, `ScreenLightSample2D`, `EmissiveBindOptions`, `EmissiveBinding`, `Lighting2DSystemOptions`, `NormalLitQuad`, `SceneNormalLitPassOptions`

## `@holtjs/stage/world` (~2.8 kB gz · zero DOM)
- Items, Spoilage & Crafting: `ItemRegistry`, `InventoryContainer` (`.addItem()`, `.removeItem()`, `.countItem()`, `.hasItems()`, `.stepSpoilage(deltaMs)`), `RecipeRegistry` (`.canCraft()`, `.craftInstant()`), `WorkstationInstance` (`.enqueue()`, `.step()`), `WorkstationScheduler` (`.stepAll(deltaMs)` offline catch-up)
- Binary Delta Save (`HWLD`): `captureWorldDelta(...)`, `applyWorldDelta(...)`, `encodeWorldDeltaBytes(snapshot)`, `decodeWorldDeltaBytes(bytes)`
- Types: `ItemDef`, `ItemStack`, `RecipeDef`, `WorkstationJob`, `WorkstationSnapshot`, `WorldEntityRecord`, `TileCellDelta`, `WorldDeltaSnapshot`

## `@holtjs/stage/flex` (~2.3 kB gz · zero DOM)
- `resolvePadding(p)`, `computeFlexLayout(container, items)`, `computeWrapLayout(container, items)`

## `@holtjs/stage/tween` (~1.4 kB gz · zero DOM)
- `TweenManager`: `.to(opts)` (`.add(opts)` alias), `.spring(opts)`, `.step(deltaMs)`, `.clear()`, `.stats()`
- `Easings`: `linear`, `inQuad`, `outQuad`, `inOutQuad`, `inCubic`, `outCubic`, `inOutCubic`, `outQuart`, `inOutSine`, `outBack`

## `@holtjs/stage/joystick` (~4.4 kB gz)
- `VirtualJoystick`, `computeJoystickVector`, `isInJoystickZone`, `clampJoystickOrigin`, `pullJoystickOrigin`, `quantizeJoystickDpad`

## `@holtjs/stage/surfaces` (~2.2 kB gz · zero DOM)
- `SURFACE_BAND`, `createSurfaceTree()`, `resolveSurfacePriority`, `surfacePriorityToDomZ`, `computeSurfaceDomZ`

## `@holtjs/stage/tooltip` (~5.0 kB gz · zero DOM)
- `TooltipLayer`, `mountTooltipLayer(scene, opts?)`, `computeTooltipPlacement(input)`, `wrapTooltipText(text, maxWidth, measurer?)`, `createFallbackTextMeasurer(fontSizePx?)`
- Options & Types: `TooltipLayerOptions` (`delayMs`, `focusDelayMs`, `maxStepDeltaMs`, `maxWidth`, `margin`, `offsetX`, `offsetY`, `surfaces`), `TooltipCardSpec`, `TooltipInput`, `TooltipVirtualTarget`, `TooltipPlacementInput`, `TooltipPlacementResult`, `TooltipQueryContext`

## `@holtjs/stage/gamepad` (~5.1 kB gz · zero DOM)
- `GAMEPAD_BUTTON` (`A`/`SOUTH`..`GUIDE`/`HOME`), `createGamepadPlugin(opts?)`, `createBrowserGamepadBackend(nav?)`, `createMockGamepadBackend()`, `applyRadialDeadzone(x, y, deadzone?, maxZone?)`, `normalizeTriggerValue(btn, deadzone?, pressThreshold?)`, `findNextSpatialFocus(origin, dx, dy, candidates, opts?)`, `formatGamepadButtonPrompt(btn, profile?, style?)`
- Types: `GamepadPlugin`, `GamepadPluginOptions`, `GamepadBackend`, `MockGamepadBackend`, `RawGamepadSnapshot`, `GamepadRumbleOptions`, `GamepadDeviceInfo`, `GamepadVirtualCursorState`, `RadialStickVector`, `SpatialFocusCandidate`, `SpatialFocusMatch`

## `@holtjs/stage/cursor` (~4.7 kB gz · zero DOM)
- `CursorLayer`, `mountCursorLayer(scene, opts?)` (`scene.cursor`, `scene.enableCursor(opts)`), `createBrowserCursorHostBackend(canvas, win?)`, `createHeadlessCursorHostBackend()`, plus `DisplayObject.setCursor(shape)`, `CursorLayer.hoveredBounds`, `showHoverRing` (`default = true`), and `FlexNodeSpec.cursor`
- Types: `CursorShape` (`'default' | 'pointer' | 'crosshair' | 'grab' | 'grabbing' | 'not-allowed' | 'hidden'`), `CursorSkinSpec`, `CursorLayerOptions`, `CursorHostBackend`, `HeadlessCursorHostBackend`, `CursorFocusRect`

## `@holtjs/stage/interaction` (~5.5 kB gz · zero DOM)
- `InteractionLayer`, `mountInteractionLayer(scene, opts?)` (`scene.interactions`, `scene.enableInteractions(opts)`), `mixRgbColor(a, b, t)`, `resolveButtonVisualTarget(node, target?)`, `resolveNodeLocalBox(node, target?)`, plus `DisplayObject.setButton(spec)`, `DisplayObject.setDisabled(bool)`, `DisplayObject.refreshButtonBase()`, `DisplayObject.interactionState`, and `FlexNodeSpec.states` / `MountedFlexUi.stateOf(id)`
- Types: `InteractionState` (`'normal' | 'hover' | 'pressed' | 'disabled'`), `ButtonInteractionSpec`, `InteractionVisualStyle`, `InteractionEventContext`, `InteractionLayerOptions`, `VirtualButtonTarget`, `InteractionRect`, `InteractionPointerSource`

## `@holtjs/stage/trace` (~1.9 kB gz · zero DOM)
- `buildSceneDigest(scene, opts?)`, `sanitizeTrackToken(token)`

## `@holtjs/stage/spatial` (~1.2 kB gz · zero DOM)
- `SpatialHashGrid`, `createSpatialHashBuffers`, `rebuildSpatialHash`, `querySpatialNeighborhood`, `querySpatialRadius`, `querySpatialRect`, `accumulateSpatialSeparation`

## `@holtjs/stage/hit` (~1.1 kB gz · zero DOM)
- `sweptCircleHit`, `arcSweepFirstContact`, `arcSweepTouches`, `circleOverlapsCircle`, `aabbOverlapsAabb`, `circleOverlapsAabb`, `pointToSegmentDistSq`, `segmentHitsCircle`, `capsuleHitsCircle`, `resolveCircleObstacles`, `resolveCircleAabb`, `knockbackDecay`, `knockbackInitialSpeed`, `stepKnockback`

## `@holtjs/stage/nav` (~2.3 kB gz · zero DOM)
- `FlowFieldGrid`, `buildCircleObstacleGrid`, `buildTileWalkGrid`, `computeFlowField`, `isFlowLineClear`, `sampleFlowStep`, `hasGridLineOfSight`, `findGridPath`, `steerToward`

## `@holtjs/stage/particles` (~3.6 kB gz · zero DOM)
- `ParticlePool`, `drawParticlePool`, `AmbientEmitterPool`, `JuiceController`, `LocomotionFeel` (`.impulse()`, `.step()`, `.applyTo()`), `PARTICLE_RECT`, `PARTICLE_SPARKLE`, `PARTICLE_BUBBLE`, `PARTICLE_WAKE`, `FADE_PUNCH`, `FADE_SINE`, `FADE_FLICKER`, `FADE_EASE`, `FADE_LINEAR`, `FLAG_SIZE_POP`

## `@holtjs/stage/audio` (~4.0 kB gz · zero DOM)
- `renderFoley`, `renderFoleyVariants`, `createVariantPicker`, `buildSwimStrokeFoley`, `buildDiveInFoley`, `buildClimbOutFoley`, `buildStepWoodFoley`, `buildStepGrassFoley`, `buildStepSandFoley`, `buildStepStoneFoley`, `buildStepSoftFoley`, `midi`, `noteNum`, `hz`, `synthVoice`, `tune`, `renderVoices`, `spatialMix`, `encodeWavPcm16`

## `@holtjs/stage/ecs` (~4.5 kB gz · zero DOM)
- `SoaWorld` (`.snapshot()`, `.restore()`, `.checksum()`, `.select()`), `defineComponent`, `defineTag`, `defineEvent`, `entityIndex`, `entityGeneration`, `sortSlotsByDepth`, `cullAndSortSlots`, `partitionDepthBands`

## `@holtjs/stage/subtitles` (~4.1 kB gz · zero DOM)
- `segmentSubtitleClauses(text, opts?)`, `computeSubtitleCues(segments, opts?)`, `extractRmsEnvelope(pcm, sampleRate, hopSec?)`, `decodeWavMonoPcm(wavBytes)`, `measureSubtitleUnits(str)`, `mountSubtitleOverlay(scene, cues, opts?)`
- Types: `SubtitleClause`, `SegmentSubtitleOptions`, `SubtitleInputSegment`, `ComputeSubtitleCuesOptions`, `SubtitleCue`, `RmsEnvelope`, `MountSubtitleOverlayOptions`, `SubtitleOverlayHandle`

## `@holtjs/stage/sdf3d` (`9.5 kB` gz, Browser / Bun / Node)
- Functions & Constants: `WGSL_SDF3D_STDLIB`, `SDF3D_MAX_ROPE_NODES`, `SDF3D_MAX_ROPE_SEGMENTS`, `evalSdfSphere`, `evalSdfTorusXZ`, `evalSdfDeformedTorusXZ`, `finiteDifferenceSdfSample`, `createXpbdRopeSolver3D`, `createWebGpuSdfRenderer`, `renderSdfSceneToMp4`
- Types: `ManifoldSdfSample`, `ManifoldSdfEvaluator`, `XpbdRopeSolverOptions`, `XpbdRopeStepInput`, `XpbdRopeTelemetry`, `PackedRopeGpuData`, `XpbdRopeSolver3D`, `WebGpuSdfUniformState`, `CreateWebGpuSdfRendererOptions`, `WebGpuSdfRendererHandle`, `RenderSdfSceneToMp4Options`

## `@holtjs/stage/pbr3d` (`36.9 kB` gz, Browser / Bun / Node)
- Classes, Constants & Functions: `MAX_PUNCTUAL_LIGHTS_3D` (`64`), `Scene3D` (`.timeSec`, `.spotLights`, `.bloom`, `.shadows`, `.sky`), `Node3D`, `Mesh3D`, `InstancedMesh3D` (`.gpuInstanceBuffer`), `LineSegments3D`, `PerspectiveCamera3D`, `PhysicalMaterial3D` (`.normalMap`, `.normalScale`, `.aoMap`, `.aoMapIntensity`, `.shaderHook`), `ShaderMaterial3D` (`.setUniformVec4()`, `.setUniformFloat()`, `.setUniformColor()`), `bakeNormalMapFromHeight3D`, `createStorageBuffer3D`, `createComputeKernel3D`, `mat4Invert3D`, `screenToRay3D`, `projectWorldToScreen3D`, `raycastGeometry3D`, `raycastMesh3D`, `evalCatmullRom3D`, `evalCatmullRomTangent3D`, `mergeStaticMeshes3D`, `deformGeometryByImpact3D`, `resetDeformedGeometry3D`, `computeGeometryBounds3D`, `extractFrustumPlanes3D`, `testSphereFrustum3D`, `transformBoundingSphere3D`, `DEFAULT_OCEAN_WAVES_3D`, `evalGerstnerOcean3D`, `updateGerstnerOceanGeometry`, `createOceanMaterial3D`, `createWebGpuPbrRenderer`, `renderPbrSceneToMp4`, `createPlaneGeometry`, `createSphereGeometry`, `createTorusGeometry`, `createTubeGeometry`, `createTorusKnotGeometry`, `createParametricSurfaceGeometry`, `createCapsuleGeometry`, `createBoxGeometry`, `createBraidedRopeGeometry`, `createRopeCoilGeometry`, `deformGeometryByRopeContact`, `createExplorerRig3D`, `createBeaconStakeRig3D`, `computeManifoldBasis3D`
- Types: `Texture2DData`, `AlphaMode3D`, `Material3D`, `PhysicalMaterial3DOptions`, `PbrShaderHook3D`, `ShaderBlendMode3D`, `ShaderMaterial3DOptions`, `StorageBuffer3D`, `StorageBuffer3DOptions`, `ComputeBindingKind3D`, `ComputeKernelBindingSpec3D`, `CreateComputeKernel3DOptions`, `ComputeBindingResource3D`, `ComputeKernel3D`, `Ray3D`, `ScreenProjection3D`, `RaycastMeshOptions3D`, `MeshRaycastHit3D`, `CatmullRomSplineOptions3D`, `DirectionalLight3D`, `PointLight3D`, `SpotLight3D`, `BloomOptions3D`, `ShadowMapOptions` (`snapToTexels`, `focusTarget`, `cascades`, `cascadeSplitRatio`), `StaticMeshMergeItem3D`, `ImpactDeformOptions3D`, `SkyOptions3D`, `StudioFloorOptions`, `GeometryBounds3D`, `FrustumPlanes3D`, `GerstnerWaveSpec3D`, `OceanSample3D`, `PbrRenderStats3D`, `PbrGpuGcResult3D`, `Geometry3D` (`.gpuVertexBuffer`), `LineGeometry3D`, `WebGpuPbrRendererHandle`

## `@holtjs/stage/entity` (`58.6 kB` gz, Browser / Bun / Node)
- Classes & Functions: `Engine` (`.createStorageBuffer()`, `.createComputeKernel()`, `.gc()`, `.lastRenderStats`), `createEngine`, `Scene` (`.sky`, `.shadows`, `.bloom`, `.letterbox`, `.getActiveCamera()`, `.getActiveCamera3D()`, `.captureCameraPose3D()`, `.screenToRay3D()`, `.projectWorldToScreen3D()`, `.raycast3D()`, `.raycastAll3D()`, `.pick3D()`, `.dispatchPointerEvent3D()`, `.onBeforeUpdate()`, `.onAfterUpdate()`, `.onEvent()`, `.emitEvent()`, `.registerStateAdapter()`, `.captureExtensionStates()`, `.restoreExtensionStates()`), `Entity`, `Transform` (`.getWorldRotationQuaternion()`), `Component`, `Script` (`.onPointerEnter()`, `.onPointerLeave()`, `.onPointerMove()`, `.onPointerDown()`, `.onPointerUp()`, `.onClick()`), `Camera` (`.upVector`), `OrbitControls3D`, `CameraDirector3D` (`CameraDirector3D.overTheShoulder`), `DirectLight`, `PointLight`, `SpotLight` (`.innerConeAngle`, `.outerConeAngle`, `.range`, `.getLightDirection()`), `MeshRenderer`, `InstancedMeshRenderer` (`.gpuInstanceBuffer`), `SkinnedMeshRenderer`, `HUMANOID_BONES_3D`, `detectHumanoidBoneMap`, `retargetHumanoidClip`, `attachToHumanoidSocket`, `solveTwoBoneIk3D`, `LineRenderer`, `SpriteRenderer`, `UICanvas`, `DisorderedArray`, `ComponentsManager` (`.spotLights`), `Animator` (`.crossFadeTo()`, `.isCrossFading`, `.setLayer()`, `.crossFadeLayer()`, `.setLayerWeight()`, `.clearLayer()`, `.clearAllLayers()`), `PhysicalMaterial3D`, `ShaderMaterial3D`, `bakeNormalMapFromHeight3D`, `createStorageBuffer3D`, `createComputeKernel3D`, `evalCatmullRom3D`, `evalCatmullRomTangent3D`, `mat4Invert3D`, `screenToRay3D`, `projectWorldToScreen3D`, `raycastGeometry3D`, `raycastMesh3D`, `quatIdentity`, `quatNormalize`, `quatMultiply`, `quatSlerp`, `quatFromEulerXYZ`, `quatToEulerXYZ`, `quatFromBasis`, `decomposeMat4TRS`
- Types: `CreateEngineOptions`, `RenderEntitySceneToMp4Options`, `EngineTime`, `ComponentConstructor`, `CameraPose3D`, `SceneLetterboxOptions`, `SceneRaycastOptions3D`, `ScenePickOptions3D`, `EntityRaycastHit3D`, `PointerEventType3D`, `PointerEvent3D`, `PointerEventInput3D`, `PointerDispatchResult3D`, `SceneStateAdapter`, `OrbitControls3DOptions`, `CameraBlendEasing3D`, `CameraTargetRef3D`, `VirtualCameraShot3D`, `OverTheShoulderShotOptions3D`, `CameraDirector3DOptions`, `Material3D`, `PbrShaderHook3D`, `ShaderBlendMode3D`, `ShaderMaterial3DOptions`, `StorageBuffer3D`, `StorageBuffer3DOptions`, `ComputeKernel3D`, `CreateComputeKernel3DOptions`, `Skin3D`, `HumanoidBoneId3D`, `HumanoidBoneMap3D`, `RetargetHumanoidClipOptions3D`, `AttachHumanoidSocketOptions3D`, `TwoBoneIkOptions3D`, `TwoBoneIkResult3D`, `AnimationLayerOptions3D`, `SpriteBillboardMode`, `AnimationClip3D`, `AnimationChannel3D`, `AnimationInterpolation`, `AnimationTargetProperty`

## `@holtjs/stage/gltf` (`17.7 kB` gz, Browser / Bun / Node)
- Functions: `loadGltfIntoScene`, `loadGltfFromBytes` (auto-parses `normalTexture.scale` & `occlusionTexture.strength`), `loadGltfFile`, `loadGltfUrl`, `instantiateGltf` (auto-wires `KHR_lights_punctual` `'directional' | 'point' | 'spot'` -> `DirectLight` / `PointLight` / `SpotLight`), `parseGlb`, `encodeGlb`, `isGlbBytes`, `encodePngRgba8`, `decodePngRgba8`, `decodeImageBytesToRgba8`
- Types: `GltfAsset` (`.skins`), `GltfSkinAsset`, `GltfPrimitiveAsset` (`.joints0`, `.weights0`), `LoadGltfOptions`, `InstantiateGltfOptions`, `InstantiatedGltfResult` (`.skins`, `.skinnedRenderers`), `ParsedGlbContainer`

## `@holtjs/stage/physics3d` (`22.6 kB` gz · zero DOM)
- Tier 1 Physics Core: `PhysicsWorld3D` (`.addCollider()`, `.removeCollider()`, `.addRigidBody()`, `.removeRigidBody()`, `.addJoint()`, `.removeJoint()`, `.onCollision()`, `.raycast()`, `.overlapSphere()`, `.moveAndSlideCapsule()`, `.step()`), `PhysicsCollider3D`, `RigidBody3D` (`.onCollision()`, `.applyAngularImpulse()`), `BallSocketJoint3D`
- Tier 2 Composable Kits: `CharacterMotor3D` (`.step()`, `.teleport()`), `Ragdoll3D` / `createHumanoidRagdoll3D` (`.activate()`, `.syncToSkeleton()`, `.deactivate()`), `RaycastVehicle3D` (`.setControls()`, `.updateSuspensionAndTires()`, `.bindImpactDeformation()`), `SpringArmCamera3D` (`.step()`)
- Types: `ColliderShape3D`, `PhysicsAabb3D`, `CreateColliderOptions3D`, `PhysicsQueryFilter3D`, `RaycastHit3D`, `MoveAndSlideOptions3D`, `MoveAndSlideResult3D`, `CreateRigidBodyOptions3D`, `CollisionContactEvent3D`, `CollisionContactListener3D`, `BallSocketJointOptions3D`, `RagdollBoneConfig3D`, `CreateHumanoidRagdollOptions3D`, `VehicleImpactDeformOptions3D`, `VehicleImpactDeformBinding3D`, `PhysicsWorldOptions3D`, `CharacterMotorOptions3D`, `VehicleWheelSpec3D`, `VehicleWheelState3D`, `RaycastVehicleOptions3D`, `SpringArmCameraOptions3D`

## `@holtjs/stage/mod3d` (`21.6 kB` gz · zero DOM)
- Prefabs, Live Chunk Streaming & Mod Host: `PrefabRegistry3D` (`.register()`, `.registerDataSheet()`, `.spawn()`, `.queryNearbyPrompts()`, `.triggerNearestPrompt()`, `.syncAllColliders()`, `.dispose()`), `parsePrefabDataSheet3D`, `ChunkStreamer3D` (`.update()`, `.invalidateChunk()`, `.markPositionDirty()`, `.getChunkState()`, `.getActivePayload()`, `.clear()`, `.dispose()`), `mergeStaticMeshes3D`, `ModHost3D` (`.mountMod()`, `.unmountMod()`, `.update()`, `.triggerPrompt()`, `.exportModStorage()`, `.importModStorage()`, `.dispose()`), `defineMod3D`
- Types: `PrefabPrimitiveShape3D`, `PrefabMaterialSpec3D`, `PrefabPartSpec3D`, `PrefabColliderSpec3D`, `ProximityPromptSpec3D`, `SeatSpec3D`, `PrefabSocketSpec3D`, `PrefabSpec3D`, `ProximityPromptHit3D`, `SeatState3D`, `SpawnPrefabOptions3D`, `PrefabInstance3D`, `PrefabRegistryOptions3D`, `ChunkCoord3D`, `ChunkState3D`, `ChunkStreamerOptions3D`, `ChunkStreamerStats3D`, `StaticMeshMergeItem3D`, `ModPermission3D`, `ModStorage3D`, `PromptTriggerEvent3D`, `ModContext3D`, `ModDefinition3D`, `ModHostOptions3D`

## `@holtjs/stage/save` (`10.1 kB` gz · zero DOM)
- Functions & Classes: `parseDataSheet`, `formatDataSheet`, `DataSheetSyntaxError`, `formatHexFloat`, `parseHexFloat`, `encodeBase64Bytes`, `decodeBase64Bytes`, `crc32Bytes`, `crc32Text`, `formatCrc32Hex`, `hashContentId`, `createIdRemapper`, `remapWorldDeltaIds`, `defineSaveCodec`, `captureEcsSnapshot`, `restoreEcsSnapshot`, `createMemorySaveBackend`, `createWebStorageSaveBackend`, `createSaveSlotStore`
- Types: `DataSheetScalar`, `DataSheetMap`, `DataSheetList`, `DataSheetValue`, `ParseDataSheetOptions`, `FormatDataSheetOptions`, `ContentIdAliasMap`, `ContentIdRemapper`, `SaveWireFormat`, `SaveErrorCode`, `SaveWarningCode`, `SaveEnvelopeHeader`, `SaveInspectResult`, `SaveDecodeResult`, `SaveMigrationContext`, `SaveMigrationStep`, `SaveCodecSpec`, `SaveCodec`, `EcsWorldSnapshot`, `CaptureEcsSnapshotOptions`, `RestoreEcsSnapshotOptions`, `KeyValueSaveBackend`, `SaveSlotStore`

## `@holtjs/stage/i18n` (`10.4 kB` gz · zero DOM)
- Functions: `createI18n`, `parseLocaleDataSheet`, `flattenLocaleCatalog`, `resolvePreferredLocale`, `resolvePluralCategory`, `parseRichTextTokens`, `richSegmentsToPlainText`, `measureRichTextLine`, `drawRichTextLine`
- Types: `NestedLocaleCatalog`, `FlatLocaleCatalog`, `LocaleCatalogInput`, `PluralCategory`, `RichTextSegment`, `ActionPromptResolver`, `RichTextRenderStyle`, `RichTextMeasureResult`, `I18nParams`, `I18nPipeFormatter`, `FieldTranslationTemplate`, `TableBindingSpec`, `TableBindingHandle`, `I18nAuditReport`, `CreateI18nOptions`, `StageI18n`

## `@holtjs/stage/story` (`22.0 kB` gz · zero DOM)
- Classes & Functions: `StoryRunner` (`.start()`, `.tick()`, `.advance()`, `.choose()`, `.getView()`, `.getVar()`, `.setVar()`, `.onWordCue()`, `.onEvent()`, `.captureSnapshot()`, `.restoreSnapshot()`, `.destroy()`), `QuestJournal` (`.registerQuest()`, `.registerQuests()`, `.startQuest()`, `.setStage()`, `.advanceObjective()`, `.completeQuest()`, `.failQuest()`, `.applyAction()`, `.getQuestState()`, `.listQuests()`, `.onChange()`, `.captureSnapshot()`, `.restoreSnapshot()`), `StoryCheckpointManager` (`.trackEntity()`, `.untrackEntity()`, `.captureCheckpoint()`, `.rollbackToCheckpoint()`, `.hasCheckpoint()`, `.getCheckpoint()`, `.listCheckpoints()`, `.deleteCheckpoint()`, `.exportSaveText()`, `.importSaveText()`), `parseStoryDataSheet`, `formatStoryDataSheet`, `defineStoryGraph`, `evaluateStoryCondition`, `interpolateStoryText`, `buildStoryLineTimeline`, `createStoryCheckpointCodec`
- Types: `StoryVarValue`, `StoryQuestActionSpec`, `StoryCameraCueSpec`, `StoryEventEmitSpec`, `StoryEffectSpec`, `StoryEvalContext`, `StoryWordCue`, `ParsedStoryLine`, `QuestStatus`, `QuestObjectiveSpec`, `QuestStageSpec`, `QuestSpec`, `QuestObjectiveProgress`, `QuestState`, `QuestJournalSnapshot`, `QuestChangeEvent`, `StoryChoiceSpec`, `StoryBranchCaseSpec`, `StoryNodeSpec`, `StoryGraphSpec`, `EvaluatedStoryChoice`, `StoryView`, `StoryRunnerSnapshot`, `StoryRunnerOptions`, `TrackedEntityTransformSnapshot`, `StoryWorldCheckpoint`, `StoryCheckpointArchive`, `StoryCheckpointManagerOptions`

## `@holtjs/stage/sdl3` (`11.5 kB` gz · Browser / Bun / Node)
- Constants & Functions: `NO_MODIFIERS`, `SDL3_CONST`, `WGPU_SURFACE_STYPE`, `resolvePlatformInfo`, `isPrimaryShortcut`, `translateSdlScancode`, `openSdl3FfiBindings`, `createMockSdl3Bindings`, `createSdl3Subsystems`, `createWebSubsystems`, `createHeadlessSubsystems`, `createStageAppHost`, `packWgpuSurfaceDescriptor`
- Types: `StageHostRuntime`, `StageHostOs`, `StageHostArch`, `StageHostFormFactor`, `StagePrimaryModifier`, `StageColorScheme`, `TitlebarSafeInset`, `StageHostCapabilities`, `StagePlatformInfo`, `ResolvePlatformInfoOptions`, `KeyModifiersState`, `ImeCursorRect`, `DroppedFileItem`, `StageHostEvent`, `NativeWindowBackendKind`, `NativeWindowSurfaceHandle`, `PopupWindowSpec`, `PopupWindowHandle`, `WindowSubsystemAdapter`, `EventImeSubsystemAdapter`, `SystemCursorShape`, `DesktopCursorSubsystemAdapter`, `PowerInfoSnapshot`, `SystemSubsystemAdapter`, `AudioSubsystemAdapter`, `StageSubsystemAdapters`, `RawSdl3DecodedEvent`, `Sdl3GamepadRawState`, `Sdl3RawBindings`, `OpenSdl3FfiOptions`, `MockSdl3Harness`, `CreateSdl3SubsystemsOptions`, `CreateWebSubsystemsOptions`, `CreateHeadlessSubsystemsOptions`, `StagePresentMode`, `StageAppHostStats`, `CreateStageAppHostOptions`, `StageAppHost`, `PackedWgpuSurfaceDescriptor`
