---
title: Video Production Workflow, Math Layers & Subtitles
description: Five-gate programmatic video workflow combining storyboard-first pacing, Manim & MathJax pre-baked math layers, waveform-aligned single-row subtitles (@holtjs/stage/subtitles), and 60 FPS FFmpeg compositing.
---

For technical explainers, science animations, and showcase videos, `@holtjs/stage` follows a **4-layer composable architecture** governed by the open-source [`stage-video` Agent Skill](../../stage-video/SKILL.md) (`npx skills add botiverse-play/holt`).

---

## 1. The 4-Layer Composable Stack

Rather than embedding a video editor or a full LaTeX engine inside the 2D/2.5D runtime, each layer uses a specialized tool and merges deterministically at `60 FPS` via `composeVideoLayers()`:

| Layer | Responsibility | Tooling | Output |
|---|---|---|---|
| **0. Base Visuals (`cuts`)** | Physical hooks, lab experiments, cinematic AI footage, or full-frame procedural worlds | External `.mp4` B-roll or full-frame Stage scenes | `.mp4` / `.webm` |
| **1. Mathematical Proofs & Equations** | Symbolic algebra morphing (`TransformMatchingTex`), calligraphy (`Write`), coordinate proofs, or static TeX cards | **Manim** (`manim -t --format=webm`) for animated proofs; **`mathjax-full`** / **Typst** for Computer Modern SVG/PNG cards | Transparent `.webm` (`yuva420p`) / `.png` |
| **2. Live Motion, Spotlight & Subtitles** | 60 FPS simulations, callouts, `CameraDirector.spotlight()`, and waveform-aligned single-row cinema subtitles | `@holtjs/stage` (`./headless`, `./kernel`, `./subtitles`) with `transparent: true` + `encodeVideo({ alpha: true })` | Straight-alpha `overlay.webm` |
| **3. NLE Assembly & Audio Mix** | Trim/crop/concat cuts, Lanczos-scale & position alpha overlays, `adelay` voiceover, and `sidechaincompress` BGM ducking | `composeVideoLayers()` (`@holtjs/stage/headless` → single-pass `ffmpeg`) | `60 FPS` H.264 `.mp4` |

---

## 2. Five-Gate Production Workflow

1. **Gate 1 — Storyboard & Pacing First (`storyboard.md`)**:
   - Define every shot's visual mode (`full-stage` / `full-manim` for derivations vs `b-roll + callout` for real-world hooks), spoken clauses (`<= 14–15` CJK units or `<= 42` Latin chars per row), and exact LaTeX formulas **before** rendering.
   - For technical and science explainers, synthesize voiceover at a calm rate (`0.88x – 0.92x`), unpack derivations one geometric quantity per sentence, bridge every chapter transition from everyday intuition before introducing names/terms, include counterfactual visual proofs (*what breaks if the law were false*), and insert **`0.8s – 1.2s` silent digestion beats** after counter-intuitive questions and equation reveals.
2. **Gate 2 — Audio as Master Clock**:
   - Synthesize per-sentence audio clips first, measure real waveform durations, and derive cut lengths and frame counts from the audio timeline rather than fixed guesses.
3. **Gate 3 — Pre-Bake Mathematical Layers**:
   - Export animated derivations with Manim's alpha flag (`manim render -qh --fps 60 -t --format=webm proof.py SceneName`) or rasterize static Computer Modern equations via `mathjax-full` SVG output.
   - Crop external B-roll (`zoom: 1.30..1.35, cropY: 0`) whenever source footage contains burned-in foreign captions.
4. **Gate 4 — Broadcast Single-Row Subtitles (`@holtjs/stage/subtitles`)**:
   - Keep subtitles strictly **1 row per cue**, strip trailing commas/periods, protect compound words and numerals from mid-word splits, hold cues for `>= 0.83s` (`5/6s`) when segment length permits, and render with rounded outer stroke + soft drop shadow (**no opaque dialogue box**).
5. **Gate 5 — Visual & Acoustic QA + Immutable Versioned History**:
   - Inspect `renderStoryboard()` keyframe sheets and final composite `tile=2x3` contact sheets plus `ffmpeg -af volumedetect` (`60 fps`, peak `-6 dB` to `-1 dB`, zero clipping), and store every iteration in its own immutable versioned folder (`projects/<slug>/raw/` + `v1/`, `v2/`, `v3/`, never overwriting or deleting prior artifacts).

---

## 3. Waveform Breath-Valley Alignment & Boxless Subtitles (`@holtjs/stage/subtitles`)

`computeSubtitleCuesFromAudioFiles()` decodes `.mp3` / `.wav` / `.m4a` narration clips to mono PCM, trims leading/trailing TTS silence, splits sentences into concise single-row clauses (`segmentSubtitleClauses`), and snaps inter-clause boundaries to **local RMS energy valleys (speaker breath pauses)**:

```ts
import { Scene } from '@holtjs/stage';
import { createCameraDirector } from '@holtjs/stage/kernel';
import {
  composeVideoLayers,
  computeSubtitleCuesFromAudioFiles,
  createHeadlessStageAsync,
  mountSubtitleOverlay,
} from '@holtjs/stage/headless';

// 1. Align concise single-row cues to real breath valleys in each narration clip
const subtitleCues = await computeSubtitleCuesFromAudioFiles(
  [
    { path: 'vo/seg_00.mp3', text: '先想一个最简单的画面：你坐在一列飞驰的高铁上，顺着前进方向打开手电筒。', startSec: 0.4 },
    { path: 'vo/seg_01.mp3', text: '真实宇宙给出的答案非常反直觉：光速一分一毫都不会增加。', startSec: 8.6 },
  ],
  {
    maxUnits: 14.5,   // Strictly 1 row (<= 14-15 CJK chars)
    minCueSec: 0.83,  // Broadcast 5/6s minimum readability hold
    breathGapSec: 0.05,
  },
);

// 2. Render 60 FPS straight-alpha Stage overlay with boxless stroked/shadowed subtitles
const director = createCameraDirector();
const stage = await createHeadlessStageAsync({
  renderer: 'auto',
  width: 1280,
  height: 720,
  fps: 60,
  transparent: true,
  plugins: [director],
  scene: class OverlayScene extends Scene {
    subs!: ReturnType<typeof mountSubtitleOverlay>;
    create() {
      this.cameras.main.setBackgroundColor('rgba(0, 0, 0, 0)');
      this.subs = mountSubtitleOverlay(this, subtitleCues, {
        fontSize: 24,
        stroke: '#090d16',
        strokeThickness: 5.5,
      });
    }
    update(timeMs: number) {
      this.subs.update(timeMs);
    }
  },
});

await stage.encodeVideo({ outputPath: 'vo/overlay.webm', frames: 1200, alpha: true });
stage.destroy();

// 3. Stack B-roll cuts + Lanczos-scaled Manim transparent proof + Stage overlay + ducked audio
await composeVideoLayers({
  outputPath: 'explainer.mp4',
  width: 1280,
  height: 720,
  fps: 60,
  cuts: [
    { path: 'clips/train.mp4', startSec: 0, durationSec: 8.2 },
    { path: 'clips/laser-lab.mp4', startSec: 12, durationSec: 11.8, zoom: 1.32, cropY: 0 },
  ],
  overlays: [
    { path: 'math/lorentz_proof.webm', startSec: 8.4, endSec: 19.5, x: 660, y: 44, width: 560 },
    { path: 'vo/overlay.webm', startSec: 0 },
  ],
  voiceoverSegments: [
    { path: 'vo/seg_00.mp3', startSec: 0.4, gain: 1.1 },
    { path: 'vo/seg_01.mp3', startSec: 8.6, gain: 1.1 },
  ],
  bgmPath: 'vo/bgm.wav',
  bgmVolume: 0.2,
  ducking: true,
});
```
