# Holt.js (`holt.js.org`)

[![@holtjs/stage](https://img.shields.io/npm/v/@holtjs/stage.svg?label=%40holtjs%2Fstage)](https://www.npmjs.com/package/@holtjs/stage)
[![@holtjs/craft](https://img.shields.io/npm/v/@holtjs/craft.svg?label=%40holtjs%2Fcraft)](https://www.npmjs.com/package/@holtjs/craft)
[![@holtjs/video](https://img.shields.io/npm/v/@holtjs/video.svg?label=%40holtjs%2Fvideo)](https://www.npmjs.com/package/@holtjs/video)
[![@holtjs/live](https://img.shields.io/npm/v/@holtjs/live.svg?label=%40holtjs%2Flive)](https://www.npmjs.com/package/@holtjs/live)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)

Official public documentation hub, interactive WebGPU showcase, and AI Agent Skills repository for the **Holt.js (`@holtjs/*`)** ecosystem.

- **Website**: https://holt.js.org (GitHub Pages: https://botiverse-play.github.io/holt/)
- **Machine-Readable LLM Indexes & Raw Markdown**: `https://holt.js.org/llms.txt` · `https://holt.js.org/llms-full.txt` · `https://holt.js.org/llms-small.txt` (plus `<route>.md` on every doc page)
- **AI Agent Skills (`npx skills add botiverse-play/holt`)**: [skills/stage/SKILL.md](skills/stage/SKILL.md) · [skills/stage-video/SKILL.md](skills/stage-video/SKILL.md)

## Published Packages

| Package | Version | Runtime Deps | Description |
|---|---:|:---:|---|
| [`@holtjs/stage`](https://www.npmjs.com/package/@holtjs/stage) | `0.34.0` | `0` | Tracing-first 2D / 2.5D / 3D WebGPU / WebGL2 / Canvas2D game, UI & programmable 60 FPS headless video engine (36 tree-shakeable subpaths across Browser, Bun, and Node.js: unified `Entity` hierarchy with public `Scene` extension hooks, exact 3D `Raycaster3D`/`pick3D` + `Script.onPointer*` bubbling, damped `OrbitControls3D` & engine-level cinematic `CameraDirector3D` (OTS dialogue rigs, Catmull-Rom spline dollies, trauma shake, `2.39:1` letterbox, smooth gameplay handoff), standalone `.dl` branching dialogue, `QuestJournal` & world-checkpoint rollback kit (`./story`), custom WGSL `ShaderMaterial3D` + `PhysicalMaterial3D.shaderHook`, WebGPU `@compute` (`createComputeKernel3D`, `StorageBuffer3D`, zero-copy `gpuInstanceBuffer`/`gpuVertexBuffer`), tangent-space `normalMap` (`bakeNormalMapFromHeight3D`) & `aoMap`, single-bulk-UBO + per-slot `GPUBindGroup` cache + Early-Z draw sort, hardware `InstancedMeshRenderer` + `mergeStaticMeshes3D` HLOD & live-invalidatable `ChunkStreamer3D`, `.glb`/`.gltf` `skins` skeletal loader + `Animator` crossfade/masked layers + analytical `solveTwoBoneIk3D` & 19-bone humanoid retargeting, dual-pass refractive `pbr3d` with Dual-Cascade `cascades: 2` PCF shadows, 64 `PointLight`/`SpotLight`s, half-res HDR `Bloom` & Gerstner ocean helpers, 3D `PhysicsWorld3D` + `BallSocketJoint3D` + 11-body `Ragdoll3D` + `CharacterMotor3D` + 4-wheel `RaycastVehicle3D` (`bindImpactDeformation` chassis denting) + `SpringArmCamera3D` (`./physics3d`), `.dl` `DataSheet` 3D prefabs & capability-sandboxed `ModHost3D` (`./mod3d`), XPBD `sdf3d`, zero-DOM 3-mode `UICanvas` & `TooltipLayer`, `SDL3`-ready `GamepadPlugin`, `StageKernel` active input device switching, custom `CursorLayer`, declarative `hover / pressed / disabled` `InteractionLayer`, structured `DataSheet` & versioned CRC-32 `SaveCodec` (`./save`), compositional `$(clause)` localization (`./i18n`), `mountFlexUi`, deterministic coroutines, `SoaWorld` ECS, `Rig2D`, Dual-Grid `ChunkedTilemap`, `Camera25D` & 2D normal-map lighting, word-anchored `subtitles`, and headless FFmpeg rawvideo pipe) |
| [`@holtjs/craft`](https://www.npmjs.com/package/@holtjs/craft) | `0.7.0` | `0` | Zero-dependency Three.js 2:1 isometric mesh/rig/GLB baker (`./three`, optional `three` peer + `bakeEquipment` 3D Z-holdout layering + `handBasisSocket` 8-tuple projected basis + tight silhouette crop + GPU normal & emissive atlases), pure-CPU smooth HD 3D baker (`./hd3d`, `HD_ISO_PRESETS`), procedural pixel-art (`./pixel`), 9-socket rig baker (`./rig3d`, `PIXEL_FANTASY_PRESETS`), Dual-Grid/Blob autotiler (`./tilemap`), multi-page & `PNG8` atlas packer (`./atlas`), and AI visual contact-sheet inspector (`./inspect`) |
| [`@holtjs/video`](https://www.npmjs.com/package/@holtjs/video) | `0.6.0` | `0` | Content-addressed programmable video production pipeline, voice acoustic `F0` & cognitive-load gates, deterministic TTS/subtitle DAG, nonlinear Web NLE Studio, post-encode broadcast QA, and multi-track Mac Jianying Pro (`draft_content.json`) & `FCPXML v1.10` exporter (`./nle`) |
| [`@holtjs/live`](https://www.npmjs.com/package/@holtjs/live) | `0.6.0` | `0` | Browser voice rooms (`/client`), web/desktop dictation (`/dictation`, `/dictation-worklet`), server voice permits (`/server`), anti-howling (`/howl`), camera effects (`/camera-fx`), and realtime provider bridges |

## Local Development

Bun is the first-choice toolchain:

```bash
bun install
bun run dev:bun    # Syncs ESM demos from @holtjs/stage and starts Astro + Starlight dev server
bun run build:bun  # Builds production site into dist/
bun run preview    # Previews production build locally
```

Node is the fallback and stays supported: `pnpm install`, `pnpm run dev`, `pnpm run build`, `pnpm run preview` run
the same steps under Node. Both lockfiles (`bun.lock`, `pnpm-lock.yaml`) are kept in step when a dependency changes.

## Contributing & Feedback

Documentation improvements, examples, bug reports, and feature ideas for `@holtjs/*` are welcome here — see [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## License

Apache License 2.0 — see [LICENSE](LICENSE) and [NOTICE](NOTICE).
