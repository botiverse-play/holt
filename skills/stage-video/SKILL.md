---
name: stage-video
description: End-to-end programmatic & AI agent video production workflow using @holtjs/stage, Manim / MathJax pre-baked math layers, TTS waveform alignment, and FFmpeg compositing. Enforces storyboard-first planning, audio-as-master-clock synchronization, single-row broadcast subtitles, and visual/acoustic QA gates.
---

# Programmatic & Agent Video Production (`stage-video`)

Use this skill whenever planning, scripting, editing, or rendering an explainer video, technical showcase, game trailer, or multi-track motion-composited video with `@holtjs/stage` (`>= v0.18.0`).

---

## Core Architecture: The 4-Layer Composable Stack

Never force a single tool to do everything. Keep each layer in the tool purpose-built for it, and assemble all layers deterministically at `60 FPS` via `composeVideoLayers()`:

| Layer | Responsibility | Tooling | Output Artifact |
|---|---|---|---|
| **0. Base Visuals (`cuts`)** | Physical hooks, lab experiments, cinematic AI shots, or full-frame procedural worlds | `yt-dlp` B-roll, AI video models, or `@holtjs/stage` full-frame scenes | `.mp4` / `.webm` clips |
| **1. Mathematical Proofs & Equations** | Symbolic algebra morphing (`TransformMatchingTex`), calligraphy (`Write`), coordinate proofs, or static TeX cards | **Manim** (`manim -t --format=webm`) for animated proofs; **`mathjax-full`** / **Typst** for instant Computer Modern SVG/PNG cards | Transparent `.webm` (`yuva420p`), `.mov` (`qtrle`), or 2x/3x `.png` |
| **2. Live Motion, Spotlight & Subtitles** | 60 FPS simulations, callouts, `CameraDirector.spotlight()`, and waveform-aligned single-row cinema subtitles | `@holtjs/stage` (`./headless`, `./kernel`, `./subtitles`) with `transparent: true` + `encodeVideo({ alpha: true })` | Straight-alpha `overlay.webm` (`yuva420p`) |
| **3. NLE Assembly & Audio Mix** | Trim/crop/concat cuts, scale & position alpha overlays, sample-accurate `adelay` voiceover, and `sidechaincompress` BGM ducking | `composeVideoLayers()` (`@holtjs/stage/headless` → single-pass `ffmpeg`) | Final `1280×720` or `1920×1080` `60 FPS` H.264 `.mp4` |

---

## Mandatory 5-Gate Production Workflow

### Gate 1 — Script & Beat-by-Beat Storyboard First (STOP Before Rendering!)

**Never fetch heavy footage or encode video before writing and aligning on a structured Storyboard (`storyboard.md` or `edl.json`).**

1. **Genre Pacing & Cognitive Unpacking (`拆透` for Science / Technical Explainers)**:
   - **Trailers / Showcases**: TTS `speed: 1.00`, `0.18–0.25s` inter-sentence gap, `2.5–4.5s` cuts.
   - **Science, Math & Technical Explainers**:
     - **Calm Speech Rate**: Synthesize TTS at **`speed: 0.88 – 0.92`** (`~3.6–4.0` Chinese chars/sec or `130–145` WPM) — never rush (`>= 1.0` feels breathless on dense concepts).
     - **Deliberate Digestion Pauses (`0.7s – 1.2s` silent beats)**: Leave explicit silent visual holds after posing a counter-intuitive question, after an experimental reveal, and right after an equation morph lands so the viewer's eye can read the formula before the next sentence starts.
     - **Unpack Every Reasoning Step (Zero Skipped Bridges)**: Never jump straight from premise to final formula. Unpack derivations into atomic steps — introduce **at most one geometric element or variable per spoken clause** (e.g. *1. rest vertical path $L$ → 2. moving frame turns vertical bounce into longer diagonal hypotenuse → 3. speed $c$ is identical on both paths → 4. longer distance divided by the same speed $c$ forces moving time $\Delta t$ to run slower → 5. Pythagorean theorem yields $\gamma$*). Let total duration expand naturally (`120–210s`) rather than cramming into `60s`.
     - **Bridge-First Chapter Transitions & Counterfactual Proof**: Never cold-drop scientist names or technical jargon (`Maxwell`, `ether wind`, `axiom`) at chapter boundaries. Every transition must first build an everyday intuitive bridge from the previous puzzle (e.g. *everyday sound wave speed depends on air, not the horn → electromagnetic wave → does empty space have an invisible "air" medium?*), include a concrete **counterfactual scene** (*"What physical paradox would happen if this law were false?"*), and state honestly what is an **empirical/axiomatic postulate** vs. a derived theorem.
2. **Single Focal Point Rule**: Choose exactly **one** visual mode per beat — never squeeze a complex geometric derivation into a tiny corner box over busy third-party footage:
   - **`full-stage` / `full-manim`**: Dedicate 100% of the frame to clean dark-canvas geometry and large TeX equations during core mathematical/structural derivations.
   - **`b-roll + callout`**: Let real-world or AI footage fill the frame during physical hooks and experiments, layering only minimal Stage labels or `CameraDirector.spotlight()`.
3. **Author Narration as Short Spoken Clauses**: Write the script pre-broken with `|` or punctuation into natural breath phrases of **`<= 14` Chinese characters** (`<= 42` English characters) per clause.
4. **Declare Exact LaTeX Strings**: Write genuine TeX (`\Delta t = \frac{\Delta t_0}{\sqrt{1 - v^2/c^2}}`) in the storyboard — never ASCII approximations (`dt = dt0 / sqrt(1 - v^2/c^2)`).

#### Storyboard Table Template (`storyboard.md`)

```markdown
| Shot | Est. Time | Mode | Base Visual / B-Roll | Math / Stage Overlay | Spoken Clauses (`<= 14` chars/row) |
|---|---|---|---|---|---|
| 01 | 0.0–7.5s | `b-roll + callout` | High-speed train beam (`mm_train.mp4`) | Minimal top pill | 如果你坐在飞驰的高铁上 \| 向前打开一束手电筒 \| 光速会加上车速吗 |
| 02 | 7.5–15.0s | `full-stage` | Deep-space grid (`#090d16`) | Manim `\cancel{v = c + v_{\text{train}}}` → `c = 299{,}792{,}458\text{ m/s}` + twin photon race | 真实宇宙给出的答案是 \| 一分一毫都不会增加 \| 永远锁定在每秒三十万公里 |
```

---

### Gate 2 — Audio-First Master Clock & Waveform Breath Alignment

Narration audio is the **authoritative master clock** — never hardcode animation frame counts before measuring the real synthesized/recorded voiceover:

1. Synthesize or record one clean audio file per beat/sentence (`vo/seg_00.mp3`, `vo/seg_01.mp3`, ...).
2. Add `180–320 ms` of natural breathing room between consecutive segments to compute exact `startSec` anchors.
3. Run `computeSubtitleCuesFromAudioFiles()` (`@holtjs/stage/headless`) to decode each audio clip's waveform, trim leading/trailing TTS silence, split clauses to `<= 14.5` CJK units, and **snap every subtitle transition to real local RMS energy valleys (speaker breath pauses)**:

```ts
import { computeSubtitleCuesFromAudioFiles } from '@holtjs/stage/headless';

const subtitleCues = await computeSubtitleCuesFromAudioFiles(
  [
    { path: 'vo/seg_00.mp3', text: '如果你坐在飞驰的高铁上，向前打开一束手电筒，光速会加上车速吗？', startSec: 0.35 },
    { path: 'vo/seg_01.mp3', text: '真实宇宙给出的答案是：一分一毫都不会增加。', startSec: 7.80 },
  ],
  {
    maxUnits: 14.5,   // Strictly single-row (<= 14-15 CJK chars)
    minCueSec: 0.83,  // Broadcast 5/6s minimum readability hold
    breathGapSec: 0.05,
  },
);
```

---

### Gate 3 — Pre-Bake Mathematical Layers & Sanitize B-Roll

#### Recipe A: Dynamic Equation Morphs & Proofs via Manim (`-t` Transparent WebM)

When a shot requires `Write()`, `Create()`, or algebraic `TransformMatchingTex`, render a transparent alpha clip with Manim (`-t` outputs `yuva420p` `.webm` or `.mov`) and feed it into `composeVideoLayers`:

```bash
# Render 1280x720 @ 60 FPS with transparent alpha channel (-t):
manim render -qh --fps 60 -t --format=webm math/lorentz_proof.py LorentzDerivation
```

#### Recipe B: Zero-TeXLive Static Equations via `mathjax-full` (Pure JS → 3× RGBA PNG)

When a Stage card or diagram needs crisp Knuth Computer Modern TeX equations without a multi-GB LaTeX installation, rasterize `mathjax-full` SVG output into a high-DPI transparent PNG in `< 5 ms`:

```ts
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const html = mathjax.document('', {
  InputJax: new TeX({ packages: AllPackages }),
  OutputJax: new SVG({ fontCache: 'none' }),
});

export function texToSvgString(tex: string, color = '#f8fafc'): string {
  const node = html.convert(tex, { display: true });
  const svg = adaptor.innerHTML(node);
  return svg.replace('<svg ', `<svg style="color:${color}" `);
}
```

#### B-Roll Hygiene Rule
Always inspect external footage keyframes before compositing. If source footage contains burned-in foreign subtitles or watermarks near the bottom edge, set `zoom: 1.28..1.35, cropY: 0.0` on that `CompositeVideoCut` (or choose cleaner footage) so foreign text never collides with your overlay.

---

### Gate 4 — Broadcast Timed-Text & Stage Overlay Rules

1. **Zero Opaque Subtitle Boxes**: Never place an RPG dialogue box behind standard narration subtitles. Mount `mountSubtitleOverlay(scene, subtitleCues)` (`@holtjs/stage/subtitles`), which renders `2×` HiDPI white text with rounded outer stroke (`stroke: '#090d16'`, `strokeThickness: 5.5`, `lineJoin: 'round'`) and soft drop shadow (`offsetY: 2, blur: 6`) in the lower title-safe band.
2. **Broadcast Subtitle Limits**:
   - **1 row maximum** per cue (`!cue.text.includes('\n')`).
   - **`<= 15` CJK units** (`<= 42` Latin chars) per cue; strip trailing commas/periods (`，。：；`).
   - **Never split inside a 2-char compound word** (`事实`, `光速`, `干涉`), number (`299,792`), or unit (`km/s`).
   - **`>= 0.83s` (`50` frames @ 60fps)** minimum hold when segment length permits; zero cue overlap.
3. **Straight-Alpha GPU Export & Single-Pass Compositing**:
   - Set `transparent: true` on `createHeadlessStageAsync` (`cameras.main.setBackgroundColor('rgba(0,0,0,0)')`) and `alpha: true` on `stage.encodeVideo({ outputPath: 'overlay.webm', frames, alpha: true })`.
   - Stack Manim transparent clips (`x`, `y`, `width`, `startSec`, `endSec`) + Stage `overlay.webm` + voiceover segments + `@holtjs/stage/audio` BGM (`ducking: true`) via `composeVideoLayers()`:

```ts
import { createCameraDirector } from '@holtjs/stage/kernel';
import {
  composeVideoLayers,
  createHeadlessStageAsync,
  mountSubtitleOverlay,
  renderStoryboard,
} from '@holtjs/stage/headless';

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
      this.subs = mountSubtitleOverlay(this, subtitleCues);
    }
    update(timeMs: number) {
      this.subs.update(timeMs);
    }
  },
});

await stage.encodeVideo({ outputPath: 'vo/overlay.webm', frames: totalFrames, alpha: true });
stage.destroy();

await composeVideoLayers({
  outputPath: 'final.mp4',
  width: 1280,
  height: 720,
  fps: 60,
  totalDurationSec,
  cuts,
  overlays: [
    // Layer 1: Pre-baked Manim transparent equation derivation clip
    { path: 'math/lorentz_proof.webm', startSec: 45.0, endSec: 63.0, x: 680, y: 40, width: 560 },
    // Layer 2: Full-frame 60 FPS Stage callouts, spotlight & single-row cinema subtitles
    { path: 'vo/overlay.webm', startSec: 0 },
  ],
  voiceoverSegments,
  bgmPath: 'vo/bgm.wav',
  bgmVolume: 0.2,
  ducking: true,
});
```

---

### Gate 5 — Visual & Acoustic QA + Raw Project Archival

1. **Stage Overlay Contact Sheet**: Render `renderStoryboard(stage, { frames, columns: 2, tileScale: 0.5 })` and visually inspect the PNG before full 60 FPS encoding — verify zero text clipping, clean TeX rendering, and exact `CameraDirector.spotlight()` framing.
2. **Final Composite Contact Sheet & Stream Check**:
   ```bash
   ffmpeg -y -i final.mp4 -vf "fps=1/10,scale=640:360,tile=2x3" -frames:v 1 -update 1 qa-final.jpg
   ffmpeg -i final.mp4 -af volumedetect -f null -
   ```
   Visually inspect `qa-final.jpg` (confirming `1280×720 @ 60 fps`, zero foreign burned-in captions, legible single-row subtitles over bright & dark shots, and `max_volume` between `-6 dB` and `-1 dB` with zero `0.0 dB` clipping).
3. **Immutable Per-Version Run Directories (Never Overwrite History!)**:
   - Store shared raw source footage in `raw/`, and create a **brand-new versioned subfolder (`v1/`, `v2/`, `v3/`, ...)** for every iteration.
   - **Never delete or overwrite** a previous version's `storyboard.md`, `vo/`, `math/`, `overlay.webm`, QA sheets, or rendered `.mp4` so every revision remains auditable, comparable, and reproducible:
   ```text
   projects/<video-slug>/
   ├── raw/                # Shared immutable raw B-roll & AI source clips
   ├── v1/                 # Preserved v1 snapshot (never overwritten!)
   │   ├── storyboard.md
   │   ├── sources.json
   │   ├── vo/             # v1 TTS audio clips + manifest.json
   │   ├── math/           # v1 Manim / MathJax outputs
   │   ├── build.ts
   │   └── output-v1.mp4
   └── v2/                 # New folder created for each iteration
       ├── storyboard.md
       ├── vo/
       ├── math/
       ├── build.ts
       └── output-v2.mp4
   ```
