---
title: Agent Skills & llms.txt
description: Install the @holtjs/stage and stage-video Agent Skills and access machine-readable API reference files.
---

Install the open-source Holt Agent Skills (`stage` and `stage-video`) from this repository:

```bash
npx skills add botiverse-play/holt
```

## Included Agent Skills

- **`stage`** (`skills/stage/SKILL.md`): Building zero-dependency WebGPU / WebGL2 / Canvas2D 2D, 2.5D & 3D games (`await createGame`), unified `Entity-Component-Script` & `.glb` scenes (`./entity`, `./gltf`, `./pbr3d`), engine-level `GamepadPlugin` + real-time `StageKernel.activeInputDevice` switching + unified `CursorLayer` + declarative `hover / pressed / disabled` `InteractionLayer` (`./gamepad`, `./cursor`, `./interaction`), structured `DataSheet` & versioned CRC-32 `SaveCodec` (`./save`), compositional `$(clause)` localization & data-table field translation (`./i18n`), `TooltipLayer` (`./tooltip`), survival sandboxes, and headless 60 FPS scenes with `@holtjs/stage` (`v0.30.0`, 33 subpaths).
- **`stage-video`** (`skills/stage-video/SKILL.md` + `skills/stage-video/references/*.md`): Four-gate programmatic & AI agent video production SOP (`v3.0.0`) — Gate 1 primary-source Evidence Boundary Package, Gate 2 1:1 continuous prose `script.md` + zero-context fact-check subagent + 5-column beat table, Gate 3 opening + hardest-segment vertical slice probe with zero-redundancy 4-role typography & shared-baseline persistent comparisons (`template_config.json`), and Gate 4 broadcast QA (`validateStageLayout`, `runPostEncodeVideoQa`) + non-destructive multi-track Mac Jianying Pro & FCPXML timeline export (`@holtjs/video/nle`) + `edit-decisions.md` eye-guidance ledger.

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
