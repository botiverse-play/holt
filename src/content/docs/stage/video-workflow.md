---
title: Video Production SOP, Timing Math & Transitions
description: Seven-stage programmatic video production SOP combining continuous prose scripting (script.md), single-source <Display | spoken> & @word anchors, two-tier millisecond timestamp sync, quantitative shot-duration budgets, timeline-preserving xfade transitions, automated cut/flash & safe-zone QA, and immutable archival.
---

For technical explainers, science animations, product demos, and game showcases, `@holtjs/stage` (`>= v0.20.0`) follows a **4-layer composable architecture** and a **7-stage production SOP** governed by the open-source [`stage-video` Agent Skill](../../stage-video/SKILL.md) (`npx skills add botiverse-play/holt`).

---

## 1. The 4-Layer Composable Stack

Each layer stays in a specialized tool and merges deterministically in a single `60 FPS` pass via `composeVideoLayers()`:

| Layer | Responsibility | Tooling | Output |
|---|---|---|---|
| **0. Base Visuals (`cuts`)** | Physical hooks, lab experiments, cinematic AI footage, or full-frame procedural worlds | Sanitized `.mp4` B-roll (`auditVideoCuts`) or full-frame Stage blueprint scenes joined via timeline-preserving `xfade` | `.mp4` / `.png` cuts |
| **1. Mathematical Proofs & Equations** | Symbolic algebra morphing (`TransformMatchingTex`), calligraphy (`Write`), coordinate geometry, or static TeX plates | **Manim** (`manim -qh --fps 60 -t --format=webm`) for animated proofs; **`mathjax-full`** + **`@resvg/resvg-js`** for Computer Modern `3×` RGBA PNG plates | Transparent `.webm` (`yuva420p`) / `.png` |
| **2. Live Motion, Spotlight & Subtitles** | 60 FPS simulations, `@{word}`-anchored callouts, `computeSceneEnvelope()` cards, `CameraDirector.spotlight()`, and single-row cinema subtitles | `@holtjs/stage` (`./headless`, `./kernel`, `./subtitles`) with `transparent: true` + `encodeVideo({ alpha: true })` | Straight-alpha `overlay.webm` |
| **3. NLE Assembly, Transitions & Audio** | Scale/crop cuts, apply `xfade` transitions without timeline drift, composite alpha overlays, `adelay` voiceover, and `sidechaincompress` BGM ducking | `composeVideoLayers()` (`@holtjs/stage/headless` → single-pass `ffmpeg`) | `60 FPS` H.264 `.mp4` |

---

## 2. Seven-Stage End-to-End Production SOP

1. **Stage 1 — Full Continuous Prose Script (`script.md`) + Independent Fact-Check Subagent Gate (Hard Gate 1)**:
   - **Never draft directly inside a chopped storyboard table.** Slicing text into table cells first hides broken sentence-to-sentence logic and context inversions.
   - Write the complete narration from opening hook to closing sentence as unbroken paragraphs (`script.md`) at **natural `1.0x` conversational cadence** (`~4.0` CJK chars/sec or `~145` English WPM — never artificially slow TTS below `1.0x`).
   - Establish the **familiar everyday baseline first**, then pivot into the **counter-intuitive twist**; open every chapter with an everyday causal bridge before naming technical terms; and include a concrete **counterfactual proof** (*what observable paradox occurs if the law fails*).
   - **Spawn an Isolated Primary-Source Fact-Check Subagent**: Immediately after drafting `script.md` (and before voiceover synthesis), run a dedicated zero-context subagent to audit every date, attribution, theorem scope, commit/PR note, and numeric metric directly against primary sources (original papers, source trees, official manifests), resolving all discrepancies before human sign-off.
2. **Stage 2 — Beat Breakdown & Quantitative Shot-Duration Budgets (`storyboard.md`)**:
   - Enforce the **One-Idea-Per-Shot** rule and validate every shot's duration via `computeShotTimingBudget()` / `validateShotTimings()` (`@holtjs/stage/subtitles`).
3. **Stage 3 — Intentional Scene Transition Grammar (`xfade`)**:
   - Declare every cut boundary's transition (`null` clean cut within matched space, `'fade'` `0.40–0.55 s` between B-roll and dark blueprint diagrams, `'smoothleft'` `0.45 s` for sequential step progression, `'fadeblack'` `0.65 s` at major chapter breaks).
4. **Stage 4 — Single-Source `<Display | spoken>` Script, Two-Tier Timestamp Sync & `@word` Anchors**:
   - Author one canonical string per paragraph via `parseAnnotatedScript()` (`<Display | spoken>` dual tokens + `@{id!}` / `@{id}...{/id}` semantic anchors) so spoken audio and single-row subtitles never diverge or drift.
   - Pass native synthesizer word/clause timestamps directly as `evidenceWords` when available (Tier 1), or populate `evidenceWords` via word-timestamp forced alignment when an endpoint emits raw audio bytes only (Tier 2, with zero-dependency RMS voiced-energy fallback). Balanced paired quotes (`“...”`, `「...」`, `（...）`) stay intact across clause boundaries.
5. **Stage 5 — Restrained Math Layers & Automated Cut/Flash Sanitization**:
   - Keep hook, documentary verification, and closing synthesis acts formula-free; reserve genuine TeX plates (Manim `-t` WebM or `mathjax-full` `3×` RGBA PNGs) for the 2–4 pivotal conceptual beats.
   - Run `auditVideoCuts(cuts, { throwOnError: true })` (`32×32` pixel-delta & brightness scanner) and `renderVideoContactSheet()` (external metadata gutter below each cell) to block internal strobe cuts, flash frames, or uncropped foreign captions (`zoom: 1.32..1.35, cropY: 0`).
6. **Stage 6 — 60 FPS Word-Anchored Choreography & Single-Pass Compositing**:
   - Bind spotlights and callouts to `anchors.sec('id')` and `anchors.envelope('id', localSec)` (`resolveScriptAnchors()`), wrap cards in `computeSceneEnvelope(localSec, shotDurSec, { enterSec: 0.35, exitSec: 0.30 })`, and mux via `composeVideoLayers()`.
7. **Stage 7 — Pre-Encode Layout Lint (`validateStageLayout`), Acoustic QA & Immutable `vN/` Archival**:
   - Run `validateStageLayout(stage, { frames, throwOnError: true })` (milliseconds-fast zero-raster check catching viewport overflow, subtitle safe-zone intrusion, HUD collisions, and text overlap), inspect `renderStoryboard()` + muxed `.mp4` sheets, verify `ffprobe` (`60/1` fps) + `volumedetect` (`-26` to `-19 dB` mean, `-6` to `-1 dB` max), and store every revision in an immutable `v1/`, `v2/`, `v3/` directory alongside shared `raw/`.

Companion SOP modules:
- [`script-and-narrative-sop.md`](../../stage-video/references/script-and-narrative-sop.md)
- [`timing-and-pacing.md`](../../stage-video/references/timing-and-pacing.md)
- [`transitions-and-audio.md`](../../stage-video/references/transitions-and-audio.md)
- [`math-and-subtitles.md`](../../stage-video/references/math-and-subtitles.md)
- [`qa-and-archival.md`](../../stage-video/references/qa-and-archival.md)

---

## 3. Quantitative Shot & Equation Hold-Duration Table

$$\text{ShotDuration} = \max\Big(\text{MinVisualFloor},\; \text{LeadInSec} + \text{AudioDurationSec} + \text{PostHoldSec}\Big)$$

| Shot Kind (`ShotVisualKind`) | Minimum Floor | Recommended Sweet Spot | Static Ceiling | Sizing Formula |
|---|---|---|---|---|
| **`b-roll`** | **`>= 3.0 s`** | **`4.0 – 6.5 s`** | **`<= 8.0 s`** | `< 3.0 s` triggers strobe overload; `> 8.0 s` static footage requires a second angle (`>= 3.5 s` each) or slow zoom. |
| **`b-roll-callout`** | **`>= 3.5 s`** | **`4.5 – 7.5 s`** | **`<= 10.0 s`** | `max(3.5s, 2.0s + 1.8s × steps)` with `>= 0.85 s` post-speech hold. |
| **`diagram`** | **`>= 4.5 s`** | **`6.0 – 12.0 s`** | **`<= 16.0 s`** | `1.0 s` eye-locate + `2.2 s × steps` + `1.2 s` hold. |
| **`equation-derivation`** | **`>= 6.0 s`** | **`9.0 – 16.0 s`** | Stagger `2.8–3.5 s`/step | **`1.0 s` locate + `2.8 s × steps` + `2.0 s` static final hold** after the final equation lands. |
| **Single-row subtitle cue** | **`>= 0.83 s` (`50f`)** | **`1.2 – 2.8 s`** | **`<= 4.5 s`** | Strictly `1` row, `<= 15` CJK units (`<= 42` Latin chars), boxless stroked/shadowed. |

---

## 4. Word-Anchored `<Display | spoken>` Scripts, Layout Lint & `xfade` Compositing

`parseAnnotatedScript()` keeps spoken synthesis strings and single-row subtitles locked to one canonical source (`<Display | spoken>` dual tokens + `@{id}` semantic anchors), `auditVideoCuts()` rejects internal B-roll strobe cuts before compositing, `validateStageLayout()` catches viewport/subtitle collisions in milliseconds, and `composeVideoLayers()` preserves exact downstream timestamps across `xfade` transitions (`preserveCutTimings: true`):

```ts
import { Scene } from '@holtjs/stage';
import { createCameraDirector } from '@holtjs/stage/kernel';
import {
  auditVideoCuts,
  composeVideoLayers,
  computeSceneEnvelope,
  computeShotTimingBudget,
  computeSubtitleCuesFromAudioFiles,
  createHeadlessStageAsync,
  mountSubtitleOverlay,
  parseAnnotatedScript,
  resolveScriptAnchorsFromAudioFile,
  validateShotTimings,
  validateStageLayout,
} from '@holtjs/stage/headless';

// 1. Single-source script: one string drives both TTS synthesis and single-row subtitles
const shot2Script = parseAnnotatedScript(
  '用初中@{pythag!}<勾股定理 | 勾股定理>移项开方，@{dilate}运动飞船的一拍时间@{/dilate}真的变慢了。',
);

// 2. Compute & validate shot timing budgets against cognitive floors (1.0x natural speech)
const eqShotBudget = computeShotTimingBudget({
  kind: 'equation-derivation',
  steps: 3,
  audioDurationSec: 9.1,
  speechRate: 1.0,
});
const warnings = validateShotTimings([
  { id: 'shot-01', kind: 'b-roll', durationSec: 6.2, audioDurationSec: 5.3 },
  { id: 'shot-02', kind: 'equation-derivation', steps: 3, durationSec: eqShotBudget.recommendedSec, audioDurationSec: 9.1 },
]);
if (warnings.length > 0) throw new Error(warnings.map((w) => w.message).join('\n'));

// 3. Resolve millisecond word anchors & single-row subtitles (Tier 1 native or Tier 2 aligned evidenceWords)
const anchors = await resolveScriptAnchorsFromAudioFile(shot2Script, 'v1/vo/shot_02.mp3', {
  startSec: 6.55,
  evidenceWords: nativeOrAlignedWordTimestamps, // Optional: falls back to zero-dep RMS voiced energy
});
const subtitleCues = await computeSubtitleCuesFromAudioFiles([
  { path: 'v1/vo/shot_01.mp3', text: '设想你坐在一列飞驰的高铁上，顺着前进方向扔出一颗网球。', startSec: 0.3 },
  { path: 'v1/vo/shot_02.mp3', text: shot2Script.subtitleInputText, startSec: 6.55, evidenceWords: nativeOrAlignedWordTimestamps },
]);

// 4. Audit external B-roll cuts (including xfade tail handles) for hidden jump cuts or strobe flashes
const cuts = [
  {
    path: 'raw/train.mp4',
    startSec: 0,
    durationSec: 6.2,
    transition: { type: 'fade' as const, durationSec: 0.45 }, // Cross-dissolves without shifting t=6.20s!
  },
  {
    path: 'v1/math/bg_blueprint.png',
    durationSec: eqShotBudget.recommendedSec,
    transition: { type: 'fadeblack' as const, durationSec: 0.65 },
  },
  {
    path: 'raw/lab.mp4',
    startSec: 12.0,
    durationSec: 5.4,
    zoom: 1.34,
    cropY: 0,
  },
];
await auditVideoCuts(cuts, { throwOnError: true });

// 5. Lint layout safe zones & render 60 FPS straight-alpha Stage overlay
const director = createCameraDirector();
const totalFrames = Math.round((6.2 + eqShotBudget.recommendedSec + 5.4) * 60);
const createOverlayStage = () =>
  createHeadlessStageAsync({
    renderer: 'auto',
    width: 1280,
    height: 720,
    fps: 60,
    transparent: true,
    plugins: [director],
    scene: class OverlayScene extends Scene {
      card!: any;
      highlight!: any;
      subs!: ReturnType<typeof mountSubtitleOverlay>;
      create() {
        this.cameras.main.setBackgroundColor('rgba(0, 0, 0, 0)');
        this.card = this.add.panel(440, 140, 760, 380, { fillColor: 0x080f1e, fillAlpha: 0.88, radius: 16 });
        this.highlight = this.add.panel(460, 440, 720, 56, { fillColor: 0x0ea5e9, fillAlpha: 0.22, radius: 10 });
        this.subs = mountSubtitleOverlay(this, subtitleCues, { fontSize: 25, strokeThickness: 6 });
      }
      update(timeMs: number) {
        const t = timeMs / 1000;
        const env = computeSceneEnvelope(t - 6.2, eqShotBudget.recommendedSec, { enterSec: 0.35, exitSec: 0.30 });
        const focusEnv = anchors.envelope('dilate', t, { enterSec: 0.2, holdAfterEndSec: 0.8 });
        this.card.setVisible(env > 0.01);
        this.card.setAlpha(env);
        this.highlight.setVisible(focusEnv > 0.01);
        this.highlight.setAlpha(focusEnv);
        this.subs.update(timeMs);
      }
    },
  });

const lintStage = await createOverlayStage();
validateStageLayout(lintStage, { frames: [180, Math.round(anchors.sec('pythag') * 60)], throwOnError: true });
lintStage.destroy();

const stage = await createOverlayStage();
await stage.encodeVideo({ outputPath: 'v1/vo/overlay.webm', frames: totalFrames, alpha: true });
stage.destroy();

// 6. Single-pass 60 FPS composite with timeline-preserving xfade transitions & ducked BGM
await composeVideoLayers({
  outputPath: 'v1/explainer-v1.mp4',
  width: 1280,
  height: 720,
  fps: 60,
  cuts,
  overlays: [
    { path: 'v1/math/lorentz_proof.webm', startSec: 6.4, endSec: 6.2 + eqShotBudget.recommendedSec - 0.3, x: 460, y: 150, width: 720 },
    { path: 'v1/vo/overlay.webm', startSec: 0 },
  ],
  voiceoverSegments: [
    { path: 'v1/vo/shot_01.mp3', startSec: 0.3, gain: 1.15 },
    { path: 'v1/vo/shot_02.mp3', startSec: 6.55, gain: 1.15 },
  ],
  bgmPath: 'raw/ambient.mp3',
  bgmVolume: 0.22,
  ducking: true,
});
```
