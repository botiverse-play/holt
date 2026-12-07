# Holt.js (`holt.js.org`)

[![@holtjs/stage](https://img.shields.io/npm/v/@holtjs/stage.svg?label=%40holtjs%2Fstage)](https://www.npmjs.com/package/@holtjs/stage)
[![@holtjs/craft](https://img.shields.io/npm/v/@holtjs/craft.svg?label=%40holtjs%2Fcraft)](https://www.npmjs.com/package/@holtjs/craft)
[![@holtjs/live](https://img.shields.io/npm/v/@holtjs/live.svg?label=%40holtjs%2Flive)](https://www.npmjs.com/package/@holtjs/live)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)

Official public documentation hub, live WebGL2 showcase, and AI Agent Skills repository for the **Holt.js (`@holtjs/*`)** ecosystem.

- **Website**: https://holt.js.org (GitHub Pages: https://botiverse-play.github.io/holt/)
- **Machine-Readable Index**: [public/llms.txt](public/llms.txt)
- **AI Agent Skill (`npx skills add botiverse-play/holt`)**: [skills/stage/SKILL.md](skills/stage/SKILL.md)

## Published Packages

| Package | Version | Runtime Deps | Description |
|---|---:|:---:|---|
| [`@holtjs/stage`](https://www.npmjs.com/package/@holtjs/stage) | `0.12.0` | `0` | Tracing-first WebGPU / WebGL2 / Canvas2D 2D & 2.5D game, UI & programmable 60 FPS video engine (22 tree-shakeable subpaths: Browser & Headless WebGPU WGSL via `bun:ffi` / `koffi` `wgpu-native` + Dawn `webgpu`, Deterministic Generator Coroutines `scene.script(function*)`, Nested `mountFlexUi` UI Flattener, Stateless `DrawStream`, Relational `SoaWorld` ECS `query`/`defineTag`/`defineEvent`, Zero-Reset `defineWorldCatalog` Hot-Reload, Sprite & Atlas Anims with `bindEquipment` 3D Z-holdout layering & 6-DOF affine `syncAttachment`, StageKernel & InputTimeline, Headless 60 FPS FFmpeg RawVideo Pipe, Rig2D Cutout Skeletons, Dual-Grid ChunkedTilemap, Camera25D Projection & Oblique Sun Silhouette Shadows, 2D Normal-Map & Emissive Lighting, WorldDeltaSave, GPU SDF & ShapeBatch, InstancedBatch, RenderTarget, Tween/Spring, VirtualJoystick, SurfaceTree, Tracing, SpatialHash, Hit, FlowField/A* Nav, Particles/Juice, Procedural Foley Audio) |
| [`@holtjs/craft`](https://www.npmjs.com/package/@holtjs/craft) | `0.5.0` | `0` | Zero-dependency Three.js 2:1 isometric mesh/rig/GLB baker (`./three`, optional `three` peer + `bakeEquipment` 3D Z-holdout layering + `handBasisSocket` 8-tuple projected basis + tight silhouette crop + GPU normal & emissive atlases), pure-CPU smooth HD 3D baker (`./hd3d`), procedural pixel-art (`./pixel`), 9-socket rig baker (`./rig3d`), Dual-Grid/Blob autotiler (`./tilemap`), atlas packer (`./atlas`), and AI visual contact-sheet inspector (`./inspect`) |
| [`@holtjs/live`](https://www.npmjs.com/package/@holtjs/live) | `0.1.3` | `0` | Browser voice rooms (`/client`), web/desktop dictation (`/dictation`, `/dictation-worklet`), server voice permits (`/server`), anti-howling (`/howl`), WebGL2 camera effects (`/camera-fx`), and realtime provider bridges |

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
