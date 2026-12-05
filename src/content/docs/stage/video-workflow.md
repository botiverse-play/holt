---
title: Video Production SOP, Timing Math & Transitions
description: Seven-stage programmatic video production SOP combining continuous prose scripting (script.md), quantitative shot-duration budgets, timeline-preserving xfade transitions, pre-baked Manim/MathJax math layers, 1.0x breath-valley single-row subtitles, and 2 FPS B-roll QA.
---

For technical explainers, science animations, product demos, and game showcases, `@holtjs/stage` (`>= v0.19.0`) follows a **4-layer composable architecture** and a **7-stage production SOP** governed by the open-source [`stage-video` Agent Skill](../../stage-video/SKILL.md) (`npx skills add botiverse-play/holt`).

---

## 1. The 4-Layer Composable Stack

Each layer stays in a specialized tool and merges deterministically in a single `60 FPS` pass via `composeVideoLayers()`:

| Layer | Responsibility | Tooling | Output |
|---|---|---|---|
| **0. Base Visuals (`cuts`)** | Physical hooks, lab experiments, cinematic AI footage, or full-frame procedural worlds | Sanitized `.mp4` B-roll or full-frame Stage blueprint scenes joined via timeline-preserving `xfade` | `.mp4` / `.png` cuts |
| **1. Mathematical Proofs & Equations** | Symbolic algebra morphing (`TransformMatchingTex`), calligraphy (`Write`), coordinate geometry, or static TeX plates | **Manim** (`manim -qh --fps 60 -t --format=webm`) for animated proofs; **`mathjax-full`** + **`@resvg/resvg-js`** for Computer Modern `3×` RGBA PNG plates | Transparent `.webm` (`yuva420p`) / `.png` |
| **2. Live Motion, Spotlight & Subtitles** | 60 FPS simulations, `computeSceneEnvelope()` enter/hold/exit cards, `CameraDirector.spotlight()`, and single-row cinema subtitles | `@holtjs/stage` (`./headless`, `./kernel`, `./subtitles`) with `transparent: true` + `encodeVideo({ alpha: true })` | Straight-alpha `overlay.webm` |
| **3. NLE Assembly, Transitions & Audio** | Scale/crop cuts, apply `xfade` transitions without timeline drift, composite alpha overlays, `adelay` voiceover, and `sidechaincompress` BGM ducking | `composeVideoLayers()` (`@holtjs/stage/headless` → single-pass `ffmpeg`) | `60 FPS` H.264 `.mp4` |

---

## 2. Seven-Stage End-to-End Production SOP

1. **Stage 1 — Full Continuous Prose Script First (`script.md` — Hard Gate 1)**:
   - **Never draft directly inside a chopped storyboard table.** Slicing text into table cells first hides broken sentence-to-sentence logic and context inversions.
   - Write the complete narration from opening hook to closing sentence as unbroken paragraphs (`script.md`) at **natural `1.0x` conversational cadence** (`~4.0` CJK chars/sec or `~145` English WPM — never artificially slow TTS below `1.0x`).
   - Establish the **familiar everyday baseline first**, then pivot into the **counter-intuitive twist**; open every chapter with an everyday causal bridge before naming technical terms; include a concrete **counterfactual proof** (*what observable paradox occurs if the law fails*); and present `script.md` for read-aloud review before breaking into shots.
2. **Stage 2 — Beat Breakdown & Quantitative Shot-Duration Budgets (`storyboard.md`)**:
   - Enforce the **One-Idea-Per-Shot** rule and validate every shot's duration via `computeShotTimingBudget()` / `validateShotTimings()` (`@holtjs/stage/subtitles`).
3. **Stage 3 — Intentional Scene Transition Grammar (`xfade`)**:
   - Declare every cut boundary's transition (`null` clean cut within matched space, `'fade'` `0.40–0.55 s` between B-roll and dark blueprint diagrams, `'smoothleft'` `0.45 s` for sequential step progression, `'fadeblack'` `0.65 s` at major chapter breaks).
4. **Stage 4 — `1.0x` Voiceover Master Clock & Breath-Valley Subtitles**:
   - Synthesize per-shot `1.0x` narration clips, measure exact waveform durations, align single-row cues (`<= 14.5` CJK units) to RMS breath valleys via `computeSubtitleCuesFromAudioFiles()`, and audit all cues for zero 1-char orphans or torn compounds.
5. **Stage 5 — Pre-Bake Math Layers & `2 FPS` Source B-Roll Sanitization**:
   - Pre-bake genuine TeX formulas (Manim `-t` WebM or `mathjax-full` `3×` RGBA PNGs).
   - Extract a **`2 fps` contact strip** across every external B-roll trim window `[startSec, startSec + durationSec + transitionSec]` to reject internal montage strobe cuts, sudden white flashes, talking-head cutaways, or uncropped foreign captions (`zoom: 1.32..1.35, cropY: 0`).
6. **Stage 6 — 60 FPS Enter/Hold/Exit Choreography & Single-Pass Compositing**:
   - Drive Stage cards and diagrams with `computeSceneEnvelope(localSec, shotDurSec, { enterSec: 0.35, exitSec: 0.30 })` + `6–10` frame stagger so elements never pop on or off in `1` frame, then mux via `composeVideoLayers()`.
7. **Stage 7 — Multi-Gate Visual/Acoustic QA & Immutable `vN/` Archival**:
   - Inspect `renderStoryboard()` keyframe sheets, muxed `.mp4` transition contact sheets, `ffprobe` (`60/1` fps), and `volumedetect` (`-26` to `-19 dB` mean, `-6` to `-1 dB` max, zero clipping). Store shared downloads in `raw/` and put every revision in a brand-new `v1/`, `v2/`, `v3/` directory — never overwriting prior artifacts.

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

## 4. Timeline-Preserving `xfade` Transitions & Shot Budget Validation

Unlike raw overlap transitions that shrink total composition duration and shift downstream audio cues, `composeVideoLayers()` defaults to **`preserveCutTimings: true`**: each outgoing cut automatically extends its tail handle by `transition.durationSec` (`tpad=stop_mode=clone` fallback at EOF) and stamps constant `fps` before `xfade`, keeping every downstream shot anchored to its exact master-clock timestamp:

```ts
import { Scene } from '@holtjs/stage';
import { createCameraDirector } from '@holtjs/stage/kernel';
import {
  composeVideoLayers,
  computeSceneEnvelope,
  computeShotTimingBudget,
  computeSubtitleCuesFromAudioFiles,
  createHeadlessStageAsync,
  mountSubtitleOverlay,
  validateShotTimings,
} from '@holtjs/stage/headless';

// 1. Compute & validate shot timing budgets against cognitive floors (1.0x natural speech)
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

// 2. Align single-row boxless subtitles to real acoustic breath valleys
const subtitleCues = await computeSubtitleCuesFromAudioFiles([
  { path: 'v1/vo/shot_01.mp3', text: '设想你坐在一列飞驰的高铁上，顺着前进方向扔出一颗网球。', startSec: 0.3 },
  { path: 'v1/vo/shot_02.mp3', text: '用初中勾股定理移项开方，运动飞船的一拍时间真的变慢了。', startSec: 6.55 },
]);

// 3. Render 60 FPS straight-alpha Stage overlay with smooth enter/hold/exit envelopes
const director = createCameraDirector();
const stage = await createHeadlessStageAsync({
  renderer: 'auto',
  width: 1280,
  height: 720,
  fps: 60,
  transparent: true,
  plugins: [director],
  scene: class OverlayScene extends Scene {
    card!: any;
    subs!: ReturnType<typeof mountSubtitleOverlay>;
    create() {
      this.cameras.main.setBackgroundColor('rgba(0, 0, 0, 0)');
      this.card = this.add.panel(440, 140, 760, 380, { fillColor: 0x080f1e, fillAlpha: 0.88, radius: 16 });
      this.subs = mountSubtitleOverlay(this, subtitleCues, { fontSize: 25, strokeThickness: 6 });
    }
    update(timeMs: number) {
      const t = timeMs / 1000;
      const env = computeSceneEnvelope(t - 6.2, eqShotBudget.recommendedSec, { enterSec: 0.35, exitSec: 0.30 });
      this.card.setVisible(env > 0.01);
      this.card.setAlpha(env);
      this.subs.update(timeMs);
    }
  },
});

await stage.encodeVideo({ outputPath: 'v1/vo/overlay.webm', frames: Math.round((6.2 + eqShotBudget.recommendedSec) * 60), alpha: true });
stage.destroy();

// 4. Single-pass 60 FPS composite with timeline-preserving xfade transitions & ducked BGM
await composeVideoLayers({
  outputPath: 'v1/explainer-v1.mp4',
  width: 1280,
  height: 720,
  fps: 60,
  cuts: [
    {
      path: 'raw/train.mp4',
      startSec: 0,
      durationSec: 6.2,
      transition: { type: 'fade', durationSec: 0.45 }, // Cross-dissolves into blueprint without shifting t=6.20s!
    },
    {
      path: 'v1/math/bg_blueprint.png',
      durationSec: eqShotBudget.recommendedSec,
      transition: { type: 'fadeblack', durationSec: 0.65 }, // Clean chapter dip-to-black
    },
    {
      path: 'raw/lab.mp4',
      startSec: 12.0,
      durationSec: 5.4,
      zoom: 1.34,
      cropY: 0,
    },
  ],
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
