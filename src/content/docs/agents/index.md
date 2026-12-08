---
title: Agent Skills & llms.txt
description: Install the @holtjs/stage and stage-video Agent Skills and access auto-generated llms.txt indexes and per-page raw Markdown endpoints.
---

Install the open-source Holt Agent Skills (`stage` and `stage-video`) from this repository:

```bash
npx skills add botiverse-play/holt
```

## Included Agent Skills

- **`stage`** (`skills/stage/SKILL.md`): Building zero-dependency WebGPU / WebGL2 / Canvas2D 2D, 2.5D & 3D games (`await createGame`), isomorphic Web + native `SDL3 + wgpu-native` GPUI desktop UI apps & handheld games (`./sdl3` LÖVE-style `StageSubsystemAdapters`, `host.env` `StagePlatformInfo`, `'continuous' | 'on-demand'` `0%` idle sleep, `SDL_SetTextInputArea` CJK IME, file drop & `packWgpuSurfaceDescriptor`), unified `Entity-Component-Script` & `.glb` `skins` skeletal scenes (zero-copy offscreen `RenderTarget3D` `renderToTarget`, composable WGSL post-processing `SSAO`/`ColorGrading`/`Vignette`/`FXAA`/`createPostProcessPass3D`, Radiance `.hdr` 5-mip GGX IBL `parseHdrRgbe`, zero-GC SoA `ParticleSystem3D` & OBB `DecalProjector3D`, Three.js-parity procedural geometries/curves, `LODGroup`, BlendShape `morphWeights` & `KHR_mesh_quantization`, engine-level `CameraDirector3D` OTS/spline/letterbox rigs, damped `OrbitControls3D`, exact 3D `Raycaster3D`/`pick3D` + `Script.onPointer*` bubbling, custom WGSL `ShaderMaterial3D` & `PhysicalMaterial3D.shaderHook`, WebGPU `@compute` `createComputeKernel3D` + zero-copy `StorageBuffer3D`, tangent-space `normalMap`/`aoMap` + `bakeNormalMapFromHeight3D`, `Animator` crossfade, bone-masked layers, analytical `solveTwoBoneIk3D`, Dual-Cascade `cascades: 2` shadows, 64 `PointLight`/`SpotLight`s & HDR `Bloom` across `./entity`, `./gltf`, `./pbr3d`), composable `.dl` branching dialogue, `QuestJournal` & world-checkpoint rollback (`./story`), 3D `PhysicsWorld3D` + `BallSocketJoint3D`/`Ragdoll3D` + `CharacterMotor3D` + 4-wheel `RaycastVehicle3D` (`bindImpactDeformation`) + `SpringArmCamera3D` (`./physics3d`), `.dl` `DataSheet` 3D prefabs, live-invalidatable `ChunkStreamer3D` HLOD & capability-sandboxed `ModHost3D` (`./mod3d`), engine-level `GamepadPlugin` + real-time `StageKernel.activeInputDevice` switching + unified `CursorLayer` + declarative `hover / pressed / disabled` `InteractionLayer` (`./gamepad`, `./cursor`, `./interaction`), structured `DataSheet` & versioned CRC-32 `SaveCodec` (`./save`), compositional `$(clause)` localization & data-table field translation (`./i18n`), `TooltipLayer` (`./tooltip`), survival sandboxes, heterogeneous multi-geometry single-draw GPU `BatchedMesh3D` / `BatchedMeshRenderer3D`, Three.js-parity studio `RectAreaLight` + `RectAreaLightHelper3D`, zero-MRT Screen-Space Contact Shadows (`Scene.shadows.contactShadows`) & Crepuscular Volumetric God-Rays (`Scene.postProcessing.godRays`), GPU-driven animated skeletal crowd instancing (`InstancedCrowdRenderer3D` / `bakeSkinnedCrowdFromEntity3D`), zero-MRT linear-HDR Screen-Space Reflections (`Scene.postProcessing.ssr`), physical atmospheric height-fog (`Scene.fog`, `computeAtmosphericFogFactor3D`), Three.js-parity interactive 3D `TransformControls3D` (`translate | rotate | scale` gizmos), glTF 2.0 `EXT_mesh_gpu_instancing` direct hardware `InstancedMeshRenderer` loading & 16-bit `.glb` encoding, physical thin-lens Vogel-disk Bokeh Depth-of-Field (`Scene.postProcessing.dof`), zero-DOM 3D extruded/beveled typography (`createText3DGeometry`) & analytical Vector-SDF `TextRenderer3D`, GPU-driven `drawIndexedIndirect` + WGSL `@compute` instance culling (`createGpuIndirectCuller3D`), Principled PBR `anisotropy`/`sheen`/`iridescence` (+ glTF `KHR_materials_anisotropy`/`sheen`/`iridescence`), live 3D visual debug helpers (`BoxHelper3D`, `SkeletonHelper3D`, `CameraHelper3D`, `SpotLightHelper3D`, `RectAreaLightHelper3D`, `NavMeshHelper3D`), 6-plane frustum punctual light culling (`computeSpotLightBoundingSphere3D`), `PlanarReflector3D` mirrors/wet floors (`computeReflectionCamera3D`), zero-WASM 3D multi-floor `NavMesh3D` funnel pathfinding (`bakeNavMeshFromScene3D`, `NavAgent3D`), 3D binaural spatial audio (`AudioListener3D`, `AudioSource3D`, `Scene.mixSpatialAudio3D`), `OrthographicCamera3D`, zero-Entity per-instance 3D raycasting (`raycastInstancedMesh3D`, `raycastBatchedMesh3D`, `Scene.raycast3D` returning `instanceId` & `geometryId`), live 6-face `ReflectionProbe3D` (`bakeAsync` + WGSL indoor AABB `boxProjection`), zero-stride-bloat `PhysicalMaterial3D` `subsurface` + glTF `KHR_materials_specular`, VRM/Tripo/Rigify humanoid + chibi `'leg-length'` retargeting + 20-bone quadruped rigs (`QUADRUPED_BONES_3D`, `normalizeCharacterEntity3D`), live `@botiverse/oar` AI NPC runtime integration (`@holtjs/stage/agent`: `AgentNpcScript`, `createStageWorldMcpTools`, `createOarBridgeHost` ↔ `createRemoteOarSession`), and headless 60 FPS scenes with `@holtjs/stage` (`v0.44.1`, 38 subpaths).
- **`stage-video`** (`skills/stage-video/SKILL.md` + `skills/stage-video/references/*.md`): Four-gate programmatic & AI agent video production SOP (`v3.0.0`) — Gate 1 primary-source Evidence Boundary Package, Gate 2 1:1 continuous prose `script.md` + zero-context fact-check subagent + 5-column beat table, Gate 3 opening + hardest-segment vertical slice probe with zero-redundancy 4-role typography & shared-baseline persistent comparisons (`template_config.json`), and Gate 4 broadcast QA (`validateStageLayout`, `runPostEncodeVideoQa`) + non-destructive multi-track Mac Jianying Pro & FCPXML timeline export (`@holtjs/video/nle`) + `edit-decisions.md` eye-guidance ledger.

The same files are also bundled inside the installed npm package under `node_modules/@holtjs/stage/`:

- `node_modules/@holtjs/stage/skills/stage/SKILL.md`
- `node_modules/@holtjs/stage/skills/stage-video/SKILL.md`
- `node_modules/@holtjs/stage/skills/stage-video/references/`
- `node_modules/@holtjs/stage/skills/stage/references/subpaths.md`
- `node_modules/@holtjs/stage/llms.txt`

## Machine-Readable `llms.txt` & Per-Page Raw Markdown

Every documentation route on `holt.js.org` is built natively for AI agents as well as human readers:

- **Structured LLM Entrypoint**: <a href="/llms.txt"><code>/llms.txt</code></a> (auto-generated at build time from the full documentation collection)
- **Complete Single-File Corpus**: <a href="/llms-full.txt"><code>/llms-full.txt</code></a> (all documentation pages concatenated into clean Markdown)
- **Compact Context Corpus**: <a href="/llms-small.txt"><code>/llms-small.txt</code></a> (minified documentation corpus for smaller context windows)
- **Per-Page Raw `.md` Endpoints**: Append `.md` to any doc path (for example, <a href="/stage.md"><code>/stage.md</code></a>, <a href="/stage/3d-and-gltf.md"><code>/stage/3d-and-gltf.md</code></a>, <a href="/stage/save-and-i18n.md"><code>/stage/save-and-i18n.md</code></a>, or <a href="/craft.md"><code>/craft.md</code></a>) or follow each page's `<link rel="alternate" type="text/markdown">` header tag to fetch zero-HTML Markdown directly.
- **Stage Engine Skill**: <a href="/stage/SKILL.md"><code>/stage/SKILL.md</code></a>
- **Stage API Reference**: <a href="/stage/subpaths.md"><code>/stage/subpaths.md</code></a>
- **Stage Video Production Skill**: <a href="/stage-video/SKILL.md"><code>/stage-video/SKILL.md</code></a>
  - <a href="/stage-video/references/script-and-narrative-sop.md"><code>script-and-narrative-sop.md</code></a>
  - <a href="/stage-video/references/timing-and-pacing.md"><code>timing-and-pacing.md</code></a>
  - <a href="/stage-video/references/transitions-and-audio.md"><code>transitions-and-audio.md</code></a>
  - <a href="/stage-video/references/math-and-subtitles.md"><code>math-and-subtitles.md</code></a>
  - <a href="/stage-video/references/qa-and-archival.md"><code>qa-and-archival.md</code></a>
