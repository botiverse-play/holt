# Video Production SOP, Timing Math & Non-Destructive NLE Export

> Four-gate programmatic video production SOP combining primary-source evidence boundary packages, 1:1 continuous prose scripting (script.md) + 5-column beat tables, opening + hardest-segment vertical slice probes, zero-redundancy 4-role typography & shared-baseline comparisons, and non-destructive Mac Jianying Pro / FCPXML multi-track NLE export (@holtjs/video/nle).

- Canonical URL: https://holt.js.org/stage/video-workflow/
- GitHub Source: https://github.com/botiverse-play/holt/blob/main/src/content/docs/stage/video-workflow.md

---

For technical explainers, science animations, product demos, and game showcases, `@holtjs/stage` (`>= v0.28.0`) and `@holtjs/video` (`>= v0.6.0`) follow a **4-layer composable architecture** and a **4-gate sign-off SOP** governed by the open-source [`stage-video` Agent Skill](../../stage-video/SKILL.md) (`npx skills add botiverse-play/holt`).

---

## 1. The 4-Layer Composable Stack + Multi-Track NLE Handoff

Each layer stays in a specialized tool and compiles deterministically into **both** a `60 FPS` H.264 master `.mp4` (`composeVideoLayers()`) **and** a non-destructive multi-track NLE timeline (`exportJianyingDraft()` / `exportFcpxml()` in `@holtjs/video/nle`):

| Layer | Responsibility | Tooling | Output |
|---|---|---|---|
| **0. Base Visuals (`cuts`)** | Physical hooks, documentary figures, 3D PBR/SDF geometry (`./pbr3d`, `./sdf3d`), or sanitized footage | `@holtjs/stage/pbr3d`, `./sdf3d`, or sanitized `.mp4`/`.png` cuts (`auditVideoCuts`) | `.mp4` / `.png` base tracks |
| **1. Mathematical Proofs & Equations** | Symbolic algebra morphing (`TransformMatchingTex`), calligraphy (`Write`), coordinate geometry, or static TeX plates | **Manim** (`manim -qh --fps 60 -t --format=webm`) or **`mathjax-full`** + **`@resvg/resvg-js`** `3×` RGBA PNG plates | Transparent `.webm` (`yuva420p`) / `.png` |
| **2. Live Motion, Spotlight & Subtitles** | 60 FPS simulations, `@{word}`-anchored callouts, shared-baseline comparison highlights, and single-row subtitles | `@holtjs/stage` (`./headless`, `./kernel`, `./subtitles`) straight-alpha overlay + structured text metadata | `overlay.webm` + native NLE text tracks |
| **3. Master Mix & Non-Destructive NLE Export** | Single-pass `composeVideoLayers()` `.mp4` **plus** editable multi-track timeline export (native editable titles/subtitles/metrics/DOIs + independent VO/BGM/SFX stems) | `composeVideoLayers()` (`@holtjs/stage/headless`) + `exportJianyingDraft()` / `exportFcpxml()` (`@holtjs/video/nle`) | `60 FPS` `.mp4` + Jianying Draft / `.fcpxml` |

---

## 2. Four Explicit Sign-Off Gates (End-to-End Production SOP)

1. **Gate 1 — Primary-Source Evidence Boundary Package (`evidence-package.md`)**:
   - Before drafting narration, verify primary sources (original papers, DOIs, commit SHAs, official manifests) and lock: (a) the audience's core question & evidence-bounded one-sentence takeaway, (b) study/proof design, sample/horizon, and exact signed numbers + units, (c) explicit claim boundaries, counterexamples, and limitations (never invent strawman "media myths"), and (d) authentic source figures/page crops vs. deterministic explanatory schematics.
2. **Gate 2 — 1:1 Continuous Prose Script (`script.md`), Zero-Context Fact-Check & 5-Column Beat Table (`storyboard.md`)**:
   - Write unbroken conversational prose (`script.md`) at **natural `1.0x` speech cadence** (`~4.0–4.4` CJK chars/sec), placing the **everyday physical baseline before the counter-intuitive twist** and unifying TTS/subtitles via `<Display | spoken>` + `@{id}` tokens (`parseAnnotatedScript`).
   - Spawn an isolated **zero-context read-only subagent** to audit every date, attribution, scope qualifier, and number directly against primary sources (`fact-ledger.json`, `verifyFactLedger`).
   - Expand `script.md` into a **5-column beat table** (`Time / Budget | Narration & Subtitle | Visual & Eye-Guidance Motion | BGM | SFX`) whose `Narration & Subtitle` column reproduces `script.md` 1:1 verbatim, validated via `computeShotTimingBudget()` / `validateShotTimings()`.
3. **Gate 3 — Vertical Slice Probe ("Opening + Hardest Segment" With Audio) & Visual Comparison Contract**:
   - Render **only the Opening Hook + the single hardest conceptual segment** with real `1.0x` audio first, inspecting at target desktop & mobile scale to verify that spoken words match the viewer's first eye landing point and comparisons are recallable in one pass before rendering the full episode.
   - Enforce **On-Screen Text ≠ Subtitle Repeater** (zero duplicate central sentences, zero self-describing `"Original journal page"` captions), **4-Role Typography** (Sans-serif hook/subtitles, Serif observational subheads, Tabular numerals for aligned comparisons, Monospace for DOIs/SHAs) inside a validated `template_config.json` (`validateFrameTemplateConfig`), **Shared-Baseline Persistent Comparisons** (keep Group A visible on screen when Group B enters; show raw signed values + reading hold before revealing the delta bracket), and **Observed Timepoints Only** (never invent unmeasured intermediate slopes or synthesize fake radiographs/charts).
4. **Gate 4 — Broadcast QA, Non-Destructive Multi-Track NLE Export (`@holtjs/video/nle`) & `edit-decisions.md`**:
   - Run `auditVideoCuts`, `validateStageLayout`, and `runPostEncodeVideoQa` (`<= 0.25s` A/V sync, `volumedetect` `-26..-19 dBFS` mean & `-6..-1 dBFS` peak), export both the master `.mp4` and editable multi-track projects (`exportJianyingDraft` + `inspectJianyingDraft` and `exportFcpxml`), archive immutably under `v1/`, `v2/`, `v3/`, and record a `3×3` keyframe sheet + `edit-decisions.md` eye-guidance ledger.

Companion SOP modules:
- [`script-and-narrative-sop.md`](../../stage-video/references/script-and-narrative-sop.md)
- [`visual-comparison-and-frame-contract.md`](../../stage-video/references/visual-comparison-and-frame-contract.md)
- [`timing-and-pacing.md`](../../stage-video/references/timing-and-pacing.md)
- [`transitions-and-audio.md`](../../stage-video/references/transitions-and-audio.md)
- [`math-and-subtitles.md`](../../stage-video/references/math-and-subtitles.md)
- [`qa-and-archival.md`](../../stage-video/references/qa-and-archival.md)
- [`edit-decisions-template.md`](../../stage-video/references/edit-decisions-template.md)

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
