---
title: Showcase & Runnable Examples
description: Playable browser showcase games, 22 interactive 3D WebGPU feature demos (with automatic zero-black-screen Canvas2D 3D fallback), and headless Bun / Node.js video & simulation examples built on @holtjs/stage.
---

Play complete games and interactive 2D/3D WebGPU demos built on `@holtjs/stage` and `@holtjs/craft` directly in your browser, or run deterministic simulations and `2×` headless renders in Bun and Node.js.

## 1. Featured Game Showcase

- **<a href="/showcase/nightfall/">Nightfall · Isometric 2.5D Survival Game →</a>** — Gather resources by day, craft tools and workbenches, farm corn, swim between islands, and defend your camp with walls and towers against night waves across five distinct island maps (`Lone Isle`, `Archipelago`, `Mire`, `Highlands`, `Deep Woods`). Built with `@holtjs/stage` and `@holtjs/craft` (Dual-Grid chunked tilemaps, 2.5D depth-sorted billboards & sun shadows, Z-holdout equipment layering, dynamic night lighting, procedural audio, and English / 中文 toggle; source in [`showcase/nightfall/`](https://github.com/botiverse-play/holt/tree/main/showcase/nightfall)).

## 2. Interactive 2D Playground & Bite-Size Demos

- **[Interactive Homepage Playground →](/)** — Full-screen interactive physics, gravity ricochets, and interactive maze pathfinding (`Click` to move the goal flag, `Drag` to build or clear walls), paired with a four-step live code walkthrough.
- **<a href="/stage/examples/minimal-game.html">Crowd Pathfinding &amp; Shockwaves (~160 lines) →</a>** — Click to move the target flag or trigger a knockback shockwave, and drag to place or clear stone walls while characters continuously route around obstacles.

<div id="3d-webgpu-gallery"></div>

## 3. 3D WebGPU Feature Gallery (22 Interactive Browser & Headless Demos)

Every 3D rendering, GPU compute, Garland-Heckbert QEM mesh simplification & Auto-LOD, 3-axis Triplanar PBR, single-draw GPU billboard batching, XPBD 3D cloth simulation, Multi-Bounce `GTAO`, volumetric spotlight shaft, capsule `TubeLight`, CSG boolean modeling, wide screen-space fat lines, terrain/ocean/foliage, motion trail, Spherical Harmonics GI, SAH `MeshBVH3D`, GPU weather, occluded lens flare, physics, skeletal animation, and AI agent capability in `@holtjs/stage` ships with a self-contained HTML + ESM example in [`examples/3d/`](https://github.com/botiverse-play/stage/tree/main/examples/3d) (also bundled inside the `@holtjs/stage` npm package), backed by an automatic **zero-black-screen Canvas2D 3D software fallback** when WebGPU is unavailable or blocked. Open any demo below to orbit (`Drag`), pan (`Right-Drag`), zoom (`Wheel`), and reset (`R`) with **`0%` idle GPU drain**, or browse the **<a href="/stage/examples/3d/index.html">Full-Screen 3D Card Grid →</a>**:

| # | Interactive 3D WebGPU Demo | Source | Subpaths & Key Capabilities |
| :-: | --- | :-: | --- |
| `22` | **<a href="/stage/examples/3d/22-qem-mesh-simplifier-triplanar-billboards.html">Garland-Heckbert QEM Mesh Simplification &amp; Auto-LOD, Triplanar PBR &amp; BillboardBatchRenderer3D →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/22-qem-mesh-simplifier-triplanar-billboards.html) | `./entity`, `./pbr3d` — Zero-dependency Garland-Heckbert QEM 3D mesh simplification & 4-tier distance-hysteresis Auto-LOD (`simplifyGeometry3D`, `generateAutoLodChain3D`, `LODGroup.buildAutoLod`), zero-UV-stretch 3-axis Triplanar PBR + UDN normal mapping & mossy top ledges on CSG-carved stone arches, and 335+ single-draw GPU-instanced forest/brazier `BillboardBatchRenderer3D` sprites with alpha-cutout raycasting & `Outline3D` (`v0.51.0`) |
| `21` | **<a href="/stage/examples/3d/21-cloth-physics-gtao-volumetric-beams.html">XPBD 3D Cloth Simulation, Horizon Multi-Bounce GTAO &amp; Volumetric Spotlight Beams + TubeLight →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/21-cloth-physics-gtao-volumetric-beams.html) | `./entity`, `./pbr3d` — Zero-WASM compliant XPBD 3D silk/velvet banners & flags (`ClothRenderer3D` draping over sphere colliders with travelling wind gusts), Three.js `GTAOPass`-parity horizon-based `GTAO` with Jimenez multi-bounce color bleeding, Fresnel/floor-feathered `VolumetricSpotCone3D` Tyndall beams, and 360° capsule `TubeLight` area lighting (`v0.50.0`) |
| `20` | **<a href="/stage/examples/3d/20-csg-booleans-fat-lines-cinema-postfx.html">Multi-Material 3D CSG Booleans, Screen-Space FatLineRenderer3D &amp; Cinema Post-FX →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/20-csg-booleans-fat-lines-cinema-postfx.html) | `./entity`, `./pbr3d` — Zero-dependency multi-material 3D CSG solid booleans (`csgUnion3D`, `csgSubtract3D`, `csgIntersect3D` preserving `Geometry3D.groups` `cutMaterialIndex` & through-arch SAH `MeshBVH3D`), Three.js `Line2`-parity anti-aliased & dashed `FatLineRenderer3D`, zero-extra-pass `ChromaticAberration` / `SplitToning` / `FilmGrain`, and automatic Canvas2D 3D fallback (`v0.49.0`) |
| `19` | **<a href="/stage/examples/3d/19-mesh-bvh-gpu-weather-lens-flares.html">Flat-TypedArray SAH MeshBVH3D, Zero-CPU 3D Weather &amp; Occluded Lens Flares →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/19-mesh-bvh-gpu-weather-lens-flares.html) | `./entity`, `./pbr3d` — Zero-dependency flat-TypedArray 8-bin SAH `MeshBVH3D` (`19,328`-triangle picking & wall occlusion with `6` triangles tested = `3,221×` pruning), zero-CPU camera-wrapped toroidal 3D rain/snow + harbor splash rings (`WeatherRenderer3D`), and 5-ray aperture-occluded cinematic `LensFlare3D` (`v0.48.0`) |
| `18` | **<a href="/stage/examples/3d/18-foliage-scatter-ribbon-trails-sh-gi.html">Biome-Aware GPU Foliage + MeshSurfaceSampler, 3D Ribbon Trails &amp; Spherical Harmonics GI →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/18-foliage-scatter-ribbon-trails-sh-gi.html) | `./entity`, `./pbr3d` — 3,500+ GPU wind-animated & orb-trampled meadow blades (`FoliageRenderer3D` + `MeshSurfaceSampler3D` `groupIndex` rooftop moss, `0` CPU blade loops), Catmull-Rom smoothed HDR `TrailRenderer3D` motion ribbons, and L2 9-band `LightProbe3D` + 3D trilinear `LightProbeVolume3D` sanctuary GI (`v0.47.0`) |
| `17` | **<a href="/stage/examples/3d/17-splat-terrain-submeshes-occluder-water.html">4-Biome Splat Terrain, Multi-Material SubMeshes + Occluder3D &amp; Depth-Foam 3D Water →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/17-splat-terrain-submeshes-occluder-water.html) | `./entity`, `./physics3d` — 4-layer altitude/slope `TerrainRenderer3D` (`sculptCircle`, LOD skirts & zero-copy `PhysicsWorld3D` heightfield), 1-VBO `Geometry3D.groups` lighthouse + `Occluder3D` wall culling, and depth-refracted Gerstner `WaterRenderer3D` with surf foam (`v0.46.0`) |
| `16` | **<a href="/stage/examples/3d/16-gpu-skinning-selection-outline-physical-sky.html">Hardware GPU Vertex Skinning, Per-Instance Selection Outline3D (X-Ray) &amp; Physical Sky + Clouds →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/16-gpu-skinning-selection-outline-physical-sky.html) | `./entity`, `./gltf`, `@holtjs/craft/ai3d` — Zero-CPU-loop GPU Morph-before-Skin deformation, single-instance `BatchedMesh` `Outline3D` (visible + behind-wall X-ray + depth ink), and Rayleigh/Mie sky + volumetric FBM cumulus clouds (`v0.45.0`) |
| `15` | **<a href="/stage/examples/3d/15-stylized-chibi-autorig-ai-agent-npcs.html">Cozy-Chibi &amp; Quadruped Auto-Rig Retargeting + Live AI Agent NPCs →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/15-stylized-chibi-autorig-ai-agent-npcs.html) | `./entity`, `./gltf`, `./agent`, `@holtjs/craft/ai3d` — 19-bone cozy-chibi humanoid & 16-bone quadruped `.glb` synthesis, `'leg-length'` Auto-Rig retargeting, streaming `AgentNpcScript` speech bubbles, lip-sync & MCP world tools (`v0.44.1`) |
| `14` | **<a href="/stage/examples/3d/14-instance-raycasting-reflection-probe-sss.html">Zero-Entity BatchedMesh Raycasting, Live Box-Parallax ReflectionProbe3D &amp; Subsurface PBR →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/14-instance-raycasting-reflection-probe-sss.html) | `./entity` — Exact `instanceId` & `geometryId` picking directly against `BatchedMesh3D` template pools (`0` child Entities), live 6-face indoor AABB `ReflectionProbe3D`, and backlit jade/wax subsurface scattering (`v0.44.0`) |
| `13` | **<a href="/stage/examples/3d/13-batched-mesh-rect-area-light-godrays.html">Single-Draw Multi-Geometry BatchedMesh3D, Studio RectAreaLight &amp; Volumetric God-Rays →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/13-batched-mesh-rect-area-light-godrays.html) | `./entity` — 480 heterogeneous props across 5 distinct geometries in 1 `drawIndexed` call (`0` VBOs bound), analytical `RectAreaLight` softboxes, zero-MRT Contact Shadows & Crepuscular Sun God-Rays (`v0.43.0`) |
| `12` | **<a href="/stage/examples/3d/12-animated-crowd-ssr-height-fog-gizmos.html">GPU Animated Skeletal Crowd (600 Agents in 1 Draw), Zero-MRT SSR &amp; TransformControls3D →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/12-animated-crowd-ssr-height-fog-gizmos.html) | `./entity` — `InstancedCrowdRenderer3D` (`0` CPU bone loops), linear-HDR zero-MRT Screen-Space Reflections, `'height-exp'` Mie fog & interactive `TransformControls3D` gizmos (`v0.42.0`) |
| `11` | **<a href="/stage/examples/3d/11-gltf-gpu-instancing-dof-text3d.html">glTF EXT_mesh_gpu_instancing, Thin-Lens Bokeh DoF &amp; 3D Beveled Typography →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/11-gltf-gpu-instancing-dof-text3d.html) | `./entity`, `./gltf` — Zero-Entity `EXT_mesh_gpu_instancing` loader & 16-bit `.glb` encoder, physical Vogel-disk Bokeh `DoF`, and 45°-beveled `createText3DGeometry` + Vector-SDF `TextRenderer3D` (`v0.41.0`) |
| `10` | **<a href="/stage/examples/3d/10-gpu-indirect-culling-principled-pbr.html">GPU @compute + drawIndexedIndirect (12,288 Instances) &amp; Principled PBR →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/10-gpu-indirect-culling-principled-pbr.html) | `./entity`, `./pbr3d` — `createGpuIndirectCuller3D` (`0` CPU readbacks), Anisotropy / Charlie velvet Sheen / Airy thin-film Iridescence & live 3D debug helpers (`v0.40.0`) |
| `09` | **<a href="/stage/examples/3d/09-planar-reflectors-navmesh-light-culling.html">PlanarReflector3D Mirrors, Multi-Floor 3D NavMesh3D &amp; 256-Light Frustum Culling →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/09-planar-reflectors-navmesh-light-culling.html) | `./entity`, `./physics3d` — Inverse-ACES HDR `PlanarReflector3D` mirrors & wet floors, zero-WASM multi-story `NavMesh3D` funnel string-pulling + `NavAgent3D` & punctual light culling (`v0.39.0`) |
| `08` | **<a href="/stage/examples/3d/08-orthographic-flipbook-spatial-audio.html">OrthographicCamera3D Diorama, Flipbook Particles &amp; 3D Binaural Spatial Audio →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/08-orthographic-flipbook-spatial-audio.html) | `./entity` — Isometric `OrthographicCamera3D` diorama, flipbook sub-UV `ParticleSystem3D` & Woodworth binaural ITD/ILD + Doppler + raycast wall-occluded spatial audio (`v0.38.0`) |
| `07` | **<a href="/stage/examples/3d/07-render-target-portals-postfx-decals.html">Offscreen RenderTarget3D Portals, .hdr IBL, SSAO/FXAA, Particles &amp; Decals →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/07-render-target-portals-postfx-decals.html) | `./entity` — Zero-copy `RenderTarget3D` portal monitor, Radiance `.hdr` 5-mip GGX IBL, `SSAO`/`ColorGrading`/`Vignette`/`FXAA`, frosted rough glass & 6-plane OBB `DecalProjector3D` (`v0.37.0`) |
| `06` | **<a href="/stage/examples/3d/06-procedural-geometries-lod-morph.html">Procedural Geometries, Spline Extrusion, LODGroup &amp; 16-Bit Quantized Morphs →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/06-procedural-geometries-lod-morph.html) | `./entity`, `./gltf` — `Lathe`/`ExtrudeSpline`/`Icosphere` geometries, hysteresis `LODGroup`, `BlendShape` morph targets & 50%-smaller `KHR_mesh_quantization` `.glb` round-trip (`v0.36.0`) |
| `05` | **<a href="/stage/examples/3d/05-isomorphic-sdl3-gpui-studio.html">LÖVE-Style @holtjs/stage/sdl3 StageAppHost &amp; 0% Idle GPUI Studio →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/05-isomorphic-sdl3-gpui-studio.html) | `./entity`, `./pbr3d`, `./sdl3` — Isomorphic Web + native `SDL3 + wgpu-native` `StageAppHost` (`'on-demand'` `0%` idle desktop UI sleep, CJK IME & file drop) (`v0.35.0`) |
| `04` | **<a href="/stage/examples/3d/04-camera-director-story-raycaster.html">Cinematic CameraDirector3D, .dl Branching StoryRunner &amp; 3D Raycaster3D →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/04-camera-director-story-raycaster.html) | `./entity`, `./pbr3d`, `./story` — Over-the-shoulder `CameraDirector3D` dialogue framing, `.dl` branching `StoryRunner` + `QuestJournal` + world checkpoint rollback (`v0.34.0`) |
| `03` | **<a href="/stage/examples/3d/03-custom-wgsl-shaders-compute.html">Custom WGSL ShaderMaterial3D, PBR shaderHook &amp; WebGPU @compute →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/03-custom-wgsl-shaders-compute.html) | `./entity`, `./pbr3d` — Custom WGSL `ShaderMaterial3D`, `PhysicalMaterial3D.shaderHook`, zero-copy `@compute` `StorageBuffer3D` particles & procedural `normalMap` (`v0.33.0`) |
| `02` | **<a href="/stage/examples/3d/02-dual-cascade-shadows-ragdoll-hlod.html">Dual-Cascade Shadows, 64 Punctual Lights, Live HLOD &amp; 11-Body Ragdoll3D →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/02-dual-cascade-shadows-ragdoll-hlod.html) | `./entity`, `./pbr3d`, `./physics3d`, `./mod3d` — Texel-snapped Dual-Cascade CSM, 64 `PointLight`/`SpotLight`s + HDR `Bloom`, live `ChunkStreamer3D` HLOD, `solveTwoBoneIk3D` & `Ragdoll3D` (`v0.32.0`) |
| `01` | **<a href="/stage/examples/3d/01-open-world-vehicles-mods.html">3D Open-World Physics, 4-Wheel Vehicle &amp; Sandboxed Mod Prefabs →</a>** | [Source ↗](https://github.com/botiverse-play/stage/blob/main/examples/3d/01-open-world-vehicles-mods.html) | `./entity`, `./pbr3d`, `./gltf`, `./physics3d`, `./mod3d` — 4-wheel `RaycastVehicle3D` suspension/drift, `CharacterMotor3D`, glTF humanoid skinning & sandboxed `.dl` `ModHost3D` (`v0.31.0`) |

Run the entire 3D example gallery locally or verify all 20 scenes headlessly from a clone of [`botiverse-play/stage`](https://github.com/botiverse-play/stage):

```bash
pnpm install && pnpm run build
pnpm run examples:3d                                   # http://127.0.0.1:8787/examples/3d/
node examples/3d/run-example.mjs --verify-all          # Headless 2x (1600x900 4x MSAA) WebGPU verification
```

## 4. Headless Bun & Node.js Simulation & Video

All simulation modules (`ecs`, `spatial`, `nav`, `hit`, `particles`, `audio`) and `createHeadlessStage` run directly in Bun and Node.js without a browser:

```ts
import { SoaWorld, defineComponent } from '@holtjs/stage/ecs';
import { sweptCircleHit } from '@holtjs/stage/hit';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage/nav';

const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
const world = new SoaWorld(64);
const hero = world.spawn();
world.add(hero, Pos, { x: 40, y: 150, depth: 150 });

const obstacles = [{ x: 170, y: 115, r: 34 }];
const flow = new FlowFieldGrid(
  buildCircleObstacleGrid(obstacles, {
    width: 400,
    height: 300,
    cellSize: 20,
    wallMargin: 8,
    obstacleMargin: 6,
  }),
);
flow.compute(0, 340, 150);

const hitT = sweptCircleHit(0, 150, 400, 0, 170, 115, 42);
console.log({ entities: world.count, hitT });
```
