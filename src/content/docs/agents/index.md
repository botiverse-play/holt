---
title: Agent Skills & llms.txt
description: Install the @holtjs/stage and stage-video Agent Skills and access machine-readable API reference files.
---

Install the open-source Holt Agent Skills (`stage` and `stage-video`) from this repository:

```bash
npx skills add botiverse-play/holt
```

## Included Agent Skills

- **`stage`** (`skills/stage/SKILL.md`): Building zero-dependency WebGPU / WebGL2 / Canvas2D 2D & 2.5D games (`await createGame`), GPU SDF UI, survival sandboxes, `StageKernel` plugins, WebGPU 3D SDF & XPBD soft-rope scenes (`@holtjs/stage/sdf3d`), and headless 60 FPS scenes with `@holtjs/stage` (`v0.23.0`, 24 subpaths).
- **`stage-video`** (`skills/stage-video/SKILL.md` + `skills/stage-video/references/*.md`): Seven-stage programmatic & AI agent video production SOP (`v2.1.0`) — continuous prose scripting (`script.md` before `storyboard.md` at `1.0x` natural speech cadence), single-source `<Display | spoken>` & `@{word}` semantic anchors (`parseAnnotatedScript`, `resolveScriptAnchors`) with two-tier millisecond timestamp sync, quantitative shot & equation hold-duration budgets (`computeShotTimingBudget`, `validateShotTimings`), timeline-preserving `xfade` transitions (`composeVideoLayers`), **Manim** (`-t` transparent `.webm`) & **`mathjax-full`** pre-baked math layers, automated cut/flash boundary scanning (`auditVideoCuts`, `renderVideoContactSheet`), pre-encode layout safe-zone linting (`validateStageLayout`), and immutable `vN/` archival.

The same files are also bundled inside the installed npm package under `node_modules/@holtjs/stage/`:

- `node_modules/@holtjs/stage/skills/stage/SKILL.md`
- `node_modules/@holtjs/stage/skills/stage-video/SKILL.md`
- `node_modules/@holtjs/stage/skills/stage-video/references/`
- `node_modules/@holtjs/stage/skills/stage/references/subpaths.md`
- `node_modules/@holtjs/stage/llms.txt`

## Machine-Readable Index Files

- **Site Index**: <a href="../llms.txt"><code>llms.txt</code></a>
- **Stage Engine Skill**: <a href="../stage/SKILL.md"><code>stage/SKILL.md</code></a>
- **Stage Video Production Skill**: <a href="../stage-video/SKILL.md"><code>stage-video/SKILL.md</code></a>
- **Video SOP — Prose Script & Narrative**: <a href="../stage-video/references/script-and-narrative-sop.md"><code>stage-video/references/script-and-narrative-sop.md</code></a>
- **Video SOP — Shot Timing & Pacing Math**: <a href="../stage-video/references/timing-and-pacing.md"><code>stage-video/references/timing-and-pacing.md</code></a>
- **Video SOP — Transitions & Audio**: <a href="../stage-video/references/transitions-and-audio.md"><code>stage-video/references/transitions-and-audio.md</code></a>
- **Video SOP — Math Layers & Subtitles**: <a href="../stage-video/references/math-and-subtitles.md"><code>stage-video/references/math-and-subtitles.md</code></a>
- **Video SOP — 2 FPS QA & Archival**: <a href="../stage-video/references/qa-and-archival.md"><code>stage-video/references/qa-and-archival.md</code></a>
- **Stage API Reference**: <a href="../stage/subpaths.md"><code>stage/subpaths.md</code></a>
