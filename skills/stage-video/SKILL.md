---
name: stage-video
description: Complete 7-stage programmatic & AI agent video production SOP using @holtjs/stage, mandatory independent primary-source fact-checking subagent gate, single-source <Display | spoken> & @{word} semantic anchors, two-tier timestamp alignment, pre-baked math layers, quantitative shot-duration budgets, timeline-preserving xfade transitions, automated cut/layout lint gates, and immutable archival.
version: 2.2.0
---

# Programmatic & Agent Video Production SOP (`stage-video`)

Use this skill whenever planning, scripting, storyboarding, editing, or rendering an explainer video, technical demo, product showcase, or multi-track motion-composited video with `@holtjs/stage` (`>= v0.20.0`).

`MUST` marks non-negotiable production gates; `SHOULD` marks default engineering practices.

---

## Companion Reference Modules

Load the relevant reference module before executing that phase:

- **[`references/script-and-narrative-sop.md`](./references/script-and-narrative-sop.md)** — **Stage 1**: Creative brief, **full continuous prose script (`script.md`) before storyboard**, `1.0x` conversational prose rules, baseline-before-twist ordering, bridge-first chapter transitions, and counterfactual proofs.
- **[`references/timing-and-pacing.md`](./references/timing-and-pacing.md)** — **Stage 2**: Quantitative shot, B-roll, callout, and equation hold-duration formulas (`computeShotTimingBudget`, `validateShotTimings`), `1.0x` word-count budgets, staggered reveals, and `computeSceneEnvelope` enter/hold/exit curves.
- **[`references/transitions-and-audio.md`](./references/transitions-and-audio.md)** — **Stage 3 & 4**: Scene transition grammar (`hard cut`, `fade`, `smoothleft`, `fadeblack`), timeline-preserving FFmpeg `xfade` math (`preserveCutTimings: true`), J-cut/L-cut audio lead-in, instrumental music selection, and scene-adaptive sidechain ducking.
- **[`references/math-and-subtitles.md`](./references/math-and-subtitles.md)** — **Stage 5**: Pre-baked symbolic equation proofs (`manim -t --format=webm`) & zero-TeXLive static equations (`mathjax-full` → `3×` RGBA PNG), plus broadcast single-row boxless subtitles (`@holtjs/stage/subtitles`).
- **[`references/qa-and-archival.md`](./references/qa-and-archival.md)** — **Stage 6 & 7**: Mandatory `2 fps` source B-roll window strip sanitization, pre-encode `renderStoryboard()` checks, post-mux transition & `volumedetect` checks, 6-dimension review scorecard, and immutable versioned directories (`raw/` + `v1/`, `v2/`, `v3/`).

---

## Core Architecture: The 4-Layer Composable Stack

Never force a 2D/2.5D runtime to reinvent an NLE timeline or a full TeX engine. Keep each responsibility in a purpose-built layer and merge deterministically at `60 FPS` via `composeVideoLayers()`:

| Layer | Responsibility | Tooling | Output Artifact |
|---|---|---|---|
| **0. Base Visuals (`cuts`)** | Physical hooks, lab footage, cinematic AI clips, or full-frame procedural worlds | External `.mp4` B-roll (sanitized & cropped) or full-frame Stage blueprint scenes, joined via timeline-preserving `xfade` | `.mp4` / `.png` cuts |
| **1. Mathematical Proofs & Equations** | Symbolic algebra morphing (`TransformMatchingTex`), calligraphy (`Write`), coordinate geometry, or static TeX plates | **Manim** (`manim -qh --fps 60 -t --format=webm`) for animated proofs; **`mathjax-full`** + **`@resvg/resvg-js`** for Computer Modern `3×` RGBA PNG plates | Transparent `.webm` (`yuva420p`) or `.png` |
| **2. Live Motion, Spotlight & Subtitles** | 60 FPS simulations, staggered callouts, `CameraDirector.spotlight()`, `computeSceneEnvelope()`, and waveform-aligned single-row subtitles | `@holtjs/stage` (`./headless`, `./kernel`, `./subtitles`) with `transparent: true` + `encodeVideo({ alpha: true })` | Straight-alpha `overlay.webm` (`yuva420p`) |
| **3. NLE Assembly, Transitions & Audio Mix** | Scale/crop cuts, apply `xfade` transitions without timeline drift, composite alpha overlays, sample-accurate `adelay` voiceover, and `sidechaincompress` BGM ducking | `composeVideoLayers()` (`@holtjs/stage/headless` → single-pass `ffmpeg`) | `1280×720` or `1920×1080` `60 FPS` H.264 `.mp4` |

---

## Mandatory 7-Stage End-to-End Production SOP

```text
[Stage 1: Creative Brief + Full Continuous Prose Script (script.md)]
       ↓
[Stage 1.5: Independent Primary-Source Fact-Check Subagent Gate] ──► HARD GATE 1 (0 Factual Issues + Human Sign-Off)
       ↓
[Stage 2: Beat Breakdown + Quantitative Shot Timing Budget (storyboard.md)]
       ↓
[Stage 3: Intentional Transition Plan (fade / smoothleft / fadeblack / J-cut)]
       ↓
[Stage 4: 1.0x Voiceover Master Clock + RMS Breath-Valley Single-Row Subtitles]
       ↓
[Stage 5: Pre-Bake Math Layers + 2 FPS Source B-Roll Strip Sanitization]
       ↓
[Stage 6: 60 FPS Stage Choreography (Enter → Hold → Exit) + composeVideoLayers()]
       ↓
[Stage 7: Contact-Sheet + Loudness QA + Multi-Lens Scorecard + Immutable vN/ Archive]
```

### Stage 1 — Full Continuous Prose Script First (`script.md` — HARD GATE 1)

1. **Write `script.md` as Continuous Spoken Paragraphs BEFORE Any Storyboard Table**:
   - You **MUST NOT** start by writing chopped `<br>` table cells. Slicing copy into a table first hides broken sentence-to-sentence logic and object-switching inversions.
   - Author the entire narration from opening hook to closing line as natural, continuous paragraphs grouped only by Act headings (`script.md`), and present the complete prose script for human review/read-through first.
2. **Everyday Baseline Before Counter-Intuitive Twist**:
   - Never introduce the anomalous target object, jump back to an everyday comparison object, and jump forward again (e.g., *opening a flashlight, suddenly talking about throwing a tennis ball, then returning to the flashlight*).
   - Establish the familiar physical baseline **first** (*throwing a ball forward on a moving train adds train speed*), and **then** pivot cleanly into the counter-intuitive twist (*replace the ball with a flashlight beam — does light speed add too?*).
3. **Natural `1.0x` Conversational Cadence**:
   - Write for **`speed: 1.00`** natural human delivery (`~4.0` CJK characters/sec or `140–155` English WPM).
   - **Never artificially slow TTS below `1.0x`** (`0.85x–0.90x` drags vocal prosody). Create comprehension room through clear sentence scaffolding, explicit visual post-holds (`0.8s–2.0s`), and scene transitions.
4. **Bridge-First Chapter Transitions, Counterfactual Proof & Axiom Clarity**:
   - Open every new act with an everyday bridge from the previous puzzle before introducing technical terms or historical names.
   - Include a concrete **counterfactual scene** demonstrating what observable paradox would occur if the law failed, and state explicitly what is a foundational **postulate/axiom** vs. a derived theorem.
5. **Mandatory Independent Fact-Check Subagent Gate (`Stage 1.5` — Zero Self-Check Bias)**:
   - Immediately after drafting or revising `script.md` — and **strictly BEFORE** synthesizing voiceover or encoding video — you **MUST** spawn a **separate, isolated Fact-Checking Subagent** (fresh context, read-only, zero authorship bias).
   - The fact-checking subagent **MUST** verify every claim in `script.md` (dates, researcher/author attributions, theorem scope vs. proof scope, repository commits/PR automation notes, line/page counts, and historical milestones) directly against **primary sources** (original papers, source code trees, commit diffs, official manifests) rather than secondary news or blog summaries.
   - Any claim marked `[FIX NEEDED]` **MUST** be corrected in `script.md` before proceeding to Stage 2.

Details & templates: [`references/script-and-narrative-sop.md`](./references/script-and-narrative-sop.md).

---

### Stage 2 — Beat Breakdown & Quantitative Shot-Duration Budgets (`storyboard.md`)

Once `script.md` reads smoothly end-to-end, map each single idea to one shot (`One-Idea-Per-Shot Rule`) and size every shot using `computeShotTimingBudget()` / `validateShotTimings()` (`@holtjs/stage/subtitles`):

| Shot / Visual Kind (`ShotVisualKind`) | Hard Minimum Floor | Target Sweet Spot | Static Ceiling | Sizing Formula |
|---|---|---|---|---|
| **`b-roll`** (clean cutaway) | **`>= 3.0 s`** | **`4.0 – 6.5 s`** | **`<= 8.0 s`** | `< 3.0 s` feels like a strobe glitch; `> 8.0 s` static footage requires a second angle or slow camera pan/zoom. |
| **`b-roll-callout`** (footage + label/formula) | **`>= 3.5 s`** | **`4.5 – 7.5 s`** | **`<= 10.0 s`** | `max(3.5s, 1.0s + 1.8s × steps + 1.0s)` with `>= 0.85 s` post-speech hold. |
| **`diagram`** (full-frame Stage simulation) | **`>= 4.5 s`** | **`6.0 – 12.0 s`** | **`<= 16.0 s`** | `1.0 s` eye-locate + `2.2 s × steps` + `1.2 s` hold. |
| **`equation-derivation`** (multi-step proof) | **`>= 6.0 s`** | **`9.0 – 16.0 s`** | Stagger every `2.8–3.5 s` | **`1.0 s` locate + `2.8 s × steps` + `2.0 s` mandatory static final hold** after the final equation lands. |
| **Single-row subtitle cue** | **`>= 0.83 s` (`50f`)** | **`1.2 – 2.8 s`** | **`<= 4.5 s`** | Strictly `1` row, `<= 15` CJK units (`<= 42` Latin chars), zero opaque box. |

Details & programmatic budget checks: [`references/timing-and-pacing.md`](./references/timing-and-pacing.md).

---

### Stage 3 — Intentional Scene Transition Grammar (`xfade` + Overlay Envelopes)

Every boundary between `cuts[i]` and `cuts[i + 1]` **MUST** specify an intentional transition matching its visual/narrative relationship:

| Boundary Relationship | Transition Specification | Duration | Overlay Rule |
|---|---|---|---|
| Same environment / matched action & brightness | `transition: null` (clean cut) or `{ type: 'fade', durationSec: 0.25 }` | `0s` or `0.25s` | Keep shared HUD mounted across cut; animate local callout only. |
| B-roll ↔ `full-stage` dark blueprint, or palette shift | `transition: { type: 'fade', durationSec: 0.45 }` | **`0.40 – 0.55 s`** | Fade outgoing Stage cards out via `computeSceneEnvelope(..., { exitSec: 0.30 })` before cut. |
| Sequential step progression / side-by-side timeline | `transition: { type: 'smoothleft', durationSec: 0.45 }` | **`0.40 – 0.50 s`** | Stagger incoming labels `6–8` frames after slide settles. |
| Major Act / Chapter boundary | `transition: { type: 'fadeblack', durationSec: 0.65 }` | **`0.60 – 0.80 s`** | Pair with `>= 0.60 s` silent narration breath so the chapter resets cleanly. |

`composeVideoLayers()` defaults to `preserveCutTimings: true`: each outgoing cut's read/pad tail is automatically extended by `transition.durationSec` (`tpad=stop_mode=clone` fallback at EOF), so adding `xfade` transitions **never shortens total video duration or shifts downstream voiceover/subtitle timestamps**.

Details: [`references/transitions-and-audio.md`](./references/transitions-and-audio.md).

---

### Stage 4 — Single-Source `<Display | spoken>` Script, Two-Tier Timestamp Sync & `@word` Anchors

1. **Single Source of Truth (`parseAnnotatedScript`) — Never Maintain Separate Subtitle vs. TTS Strings**:
   - **Never** pass abbreviated clauses to subtitles while feeding longer unedited sentences to TTS; diverging text guarantees cumulative subtitle-to-voiceover drift.
   - Author one unified script using `<Display | spoken>` dual tokens (e.g., `<repo/math | repo math>`, `<465 | four hundred sixty-five>`) and inline semantic anchors (`@{reveal!}`, `@{focus}key phrase@{/focus}`). `parseAnnotatedScript()` emits `speechText` for synthesis and `subtitleInputText` for single-row segmentation from the exact same token stream.
2. **Two-Tier Millisecond Timestamp Synchronization (`evidenceWords`)**:
   - Synthesize full paragraphs in one breath at **`speed: 1.00`** so vocal prosody stays natural (never chop paragraphs into isolated 3-word TTS calls).
   - **Tier 1 (Native Synthesizer Timestamps — Zero Extra Pass)**: When the speech synthesis endpoint natively returns per-word or per-clause timestamps alongside audio, pass them directly as `evidenceWords` to `computeSubtitleCues()` / `resolveScriptAnchors()`.
   - **Tier 2 (Forced-Alignment Word Timestamps — Raw-Audio Fallback)**: When the synthesis endpoint returns raw audio bytes only (or for recorded human speech), run a lightweight word-timestamp transcription pass to populate `evidenceWords` (falling back to zero-dependency RMS voiced-energy alignment when offline).
3. **Bind Visual Choreography to Spoken Words (`resolveScriptAnchors`)**:
   - Drive spotlights, arrows, and callout reveals via `anchors.sec('id')` and `anchors.envelope('focus', t)` instead of brittle hardcoded seconds (`localT > 8.5`), so script edits automatically reflow every animation.
   - Balanced paired quotes/brackets (`“...”`, `「...」`, `（...）`) are preserved intact across `segmentSubtitleClauses()`.

---

### Stage 5 — Restrained Math Layers & Automated Cut/Flash Sanitization

1. **Formula Restraint & Genuine TeX Plates**:
   - **Keep narrative hook, documentary verification, and closing perspective acts formula-free.** Place equations **only** at the 2–4 pivotal conceptual steps where compact notation sharpens visual intuition; express everything else through physical metaphors and moving geometry.
   - Pre-bake animated derivations with Manim (`manim render -qh --fps 60 -t --format=webm`) or static Computer Modern TeX plates with `mathjax-full` + `@resvg/resvg-js` (`3×` straight-alpha PNGs). Never write raw ASCII math (`sqrt(1 - v^2/c^2)`) on screen.
2. **Automated Cut/Flash Sanitization (`auditVideoCuts` + `renderVideoContactSheet`)**:
   - Run `await auditVideoCuts(cuts, { throwOnError: true })` (`@holtjs/stage/headless`) to scan every external trim window (including `xfade` tail handles) at `32×32` `rgb24` and mechanically block hidden jump cuts or sub-second flash montages.
   - Use `await renderVideoContactSheet(path, { aroundPhrase, transcriptWords })` to inspect candidate footage with an external metadata gutter *below* each frame cell (never occluding in-frame bottom captions).

Details: [`references/math-and-subtitles.md`](./references/math-and-subtitles.md) and [`references/qa-and-archival.md`](./references/qa-and-archival.md).

---

### Stage 6 — 60 FPS Stage Choreography & Single-Pass `composeVideoLayers()`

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

// 1. Validate shot durations against cognitive floors before encoding
const warnings = validateShotTimings([
  { id: 1, kind: 'b-roll', durationSec: 6.2, audioDurationSec: 5.3 },
  { id: 2, kind: 'equation-derivation', steps: 3, durationSec: 12.0, audioDurationSec: 9.2 },
]);
if (warnings.length > 0) throw new Error(warnings.map((w) => w.message).join('\n'));

// 2. Render 60 FPS straight-alpha Stage overlay (every card uses computeSceneEnvelope enter -> hold -> exit)
const director = createCameraDirector();
const stage = await createHeadlessStageAsync({
  renderer: 'auto',
  width: 1280,
  height: 720,
  fps: 60,
  transparent: true,
  plugins: [director],
  scene: OverlayScene,
});
await stage.encodeVideo({ outputPath: 'v1/vo/overlay.webm', frames: totalFrames, alpha: true });
stage.destroy();

// 3. Single-pass 60 FPS H.264 composite with timeline-preserving xfade transitions & ducked BGM
await composeVideoLayers({
  outputPath: 'v1/final-v1.mp4',
  width: 1280,
  height: 720,
  fps: 60,
  totalDurationSec,
  cuts: [
    { path: 'raw/train.mp4', startSec: 0, durationSec: 6.2, transition: { type: 'fade', durationSec: 0.45 } },
    { path: 'v1/math/bg_blueprint.png', durationSec: 12.0, transition: { type: 'fadeblack', durationSec: 0.65 } },
    { path: 'raw/lab.mp4', startSec: 14, durationSec: 5.8, zoom: 1.34, cropY: 0 },
  ],
  overlays: [{ path: 'v1/vo/overlay.webm', startSec: 0 }],
  voiceoverSegments,
  bgmPath: 'raw/ambient-music.mp3',
  bgmVolume: 0.22,
  ducking: true,
});
```

---

### Stage 7 — Visual/Acoustic QA, Scorecard & Immutable Per-Version Archival

1. **Programmatic Layout & Storyboard QA (`validateStageLayout` + `renderStoryboard`)**: Run `validateStageLayout(stage, { frames, throwOnError: true })` (zero-raster `fastForward` check catching viewport overflow, subtitle safe-zone intrusion, HUD badge overlap, and sibling `TextObject` collisions in milliseconds), then inspect `renderStoryboard(stage, { frames, columns: 3, tileScale: 0.5, labels: false })`.
2. **Post-Mux Composite & Transition QA**: Inspect `tile=3x3` frames sampled from the final `.mp4` (including transition windows) + run `ffprobe` (`r_frame_rate=60/1`) + `ffmpeg -af volumedetect` (`mean_volume` `-26` to `-20 dB`, `max_volume` `-6` to `-1 dB`, zero `0.0 dB` clipping).
3. **Immutable Versioned Directories**: Keep shared source files in `raw/`, and create a **brand-new folder (`v1/`, `v2/`, `v3/`, ...)** for every iteration (`script.md`, `storyboard.md`, `vo/`, `math/`, `qa/`, `build.ts`, `output-vN.mp4`). **Never overwrite or delete** any prior version's artifacts.
