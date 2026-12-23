---
name: stage-video
description: Four-gate programmatic & AI agent video production SOP using @holtjs/stage and @holtjs/video — Gate 1 primary-source evidence boundary package, Gate 2 1:1 continuous prose script + zero-context fact-check subagent + 5-column beat table, Gate 3 opening + hardest-segment vertical slice probe with zero-redundancy 4-role typography & shared-baseline comparison layout, and Gate 4 broadcast QA + non-destructive multi-track Jianying Pro / FCPXML NLE project export & edit-decisions eye-guidance ledger.
version: 3.0.0
---

# Programmatic & Agent Video Production SOP (`stage-video` v3.0)

Use this skill whenever planning, researching, scripting, storyboarding, rendering, or exporting an explainer video, scientific/technical short, product showcase, or multi-track motion-composited video with `@holtjs/stage` (`>= v0.28.0`) and `@holtjs/video` (`>= v0.6.0`).

`MUST` marks non-negotiable production gates; `SHOULD` marks default engineering practices.

---

## Companion Reference Modules & Templates

Load the relevant reference module before executing that gate:

- **[`references/script-and-narrative-sop.md`](./references/script-and-narrative-sop.md)** — **Gate 1 & Gate 2**: Primary-source Evidence Boundary Package (`evidence-package.md`), full continuous prose script (`script.md`) before any table, zero-context adversarial fact-checking subagent gate, and 1:1 5-column beat table (`Time | Narration & Subtitle | Visual & Motion | BGM | SFX`).
- **[`references/visual-comparison-and-frame-contract.md`](./references/visual-comparison-and-frame-contract.md)** — **Visual Hierarchy & Empirical Integrity**: On-screen text ≠ subtitle repeater, ban on self-describing meta-captions, 4-role typography assignment, shared-baseline persistent comparisons, discrete observed-timepoint plotting, and [`assets/template_config.json`](./assets/template_config.json) series frame contract.
- **[`references/timing-and-pacing.md`](./references/timing-and-pacing.md)** — **Quantitative Pacing**: Shot, B-roll, callout, and equation hold-duration budgets (`computeShotTimingBudget`, `validateShotTimings`), `1.0x` word-count math, staggered `@{anchor}` reveals, and `computeSceneEnvelope` enter/hold/exit curves.
- **[`references/transitions-and-audio.md`](./references/transitions-and-audio.md)** — **Transitions & Stems**: Intentional transition grammar (`hard cut`, `fade`, `smoothleft`, `fadeblack`), timeline-preserving FFmpeg `xfade` (`preserveCutTimings: true`), independent Voiceover / BGM / SFX stems, and sidechain ducking.
- **[`references/math-and-subtitles.md`](./references/math-and-subtitles.md)** — **Equations & Subtitles**: Pre-baked symbolic proofs (`manim -t --format=webm`), `3×` Computer Modern TeX plates (`mathjax-full` + `@resvg/resvg-js`), and single-row boxless subtitles (`@holtjs/stage/subtitles`).
- **[`references/qa-and-archival.md`](./references/qa-and-archival.md)** & **[`references/edit-decisions-template.md`](./references/edit-decisions-template.md)** — **Gate 3 & Gate 4**: Opening + hardest-segment vertical slice probe, `auditVideoCuts`, `validateStageLayout`, post-encode loudness/sync QA, non-destructive multi-track NLE export (`exportJianyingDraft` / `exportFcpxml`), `edit-decisions.md` eye-guidance ledger, and immutable `v1/..vN/` archival.

---

## Core Architecture: 4-Layer Composable Stack + Non-Destructive NLE Handoff

Keep each responsibility in a purpose-built deterministic layer so the pipeline outputs **both** a broadcast-ready `60 FPS` master `.mp4` **and** a fully editable multi-track NLE project (`draft_content.json` / `.fcpxml`):

| Layer | Responsibility | Tooling | Output Artifact |
|---|---|---|---|
| **0. Base Visuals (`cuts`)** | Documentary plates, verified source figures, 3D PBR/SDF geometry (`@holtjs/stage/pbr3d`, `./sdf3d`), or sanitized footage | `@holtjs/stage/pbr3d`, `./sdf3d`, or sanitized `.mp4`/`.png` cuts joined via `preserveCutTimings: true` `xfade` | `.mp4` / `.png` base tracks |
| **1. Equations & Data Plates** | Symbolic algebra morphing, coordinate geometry, or static Computer Modern TeX plates | **Manim** (`--format=webm -t`) or **`mathjax-full`** + **`@resvg/resvg-js`** `3×` straight-alpha PNGs | Transparent `.webm` / `.png` |
| **2. Live Motion & Eye Guidance** | 60 FPS staggered callouts, cyan comparison highlights, `CameraDirector.spotlight()`, and `<= 19u` single-row subtitles | `@holtjs/stage` (`./headless`, `./kernel`, `./subtitles`) straight-alpha overlay + structured text metadata | `overlay.webm` + native NLE text tracks |
| **3. Master Mix & Multi-Track NLE Export** | Single-pass `composeVideoLayers()` master `.mp4` **plus** non-destructive multi-track timeline export (editable titles/subtitles/numbers/DOIs + independent VO/BGM/SFX stems) | `composeVideoLayers()` (`@holtjs/stage/headless`) + `exportJianyingDraft()` / `exportFcpxml()` (`@holtjs/video/nle`) | `60 FPS` `.mp4` + Jianying Draft / `.fcpxml` |

---

## The Four Explicit Sign-Off Gates (End-to-End SOP)

```text
[GATE 1: Research & Primary-Source Evidence Boundary Package (evidence-package.md)]
   ──► STOP & ALIGN: Verified claim bounds, counterexamples, source figures & caveats approved
        ↓
[GATE 2: 1:1 Continuous Prose Script (script.md) + Zero-Context Fact-Check + 5-Col Beat Table]
   ──► STOP & ALIGN: 0 primary-source discrepancies, natural 1.0x read-through & 5-col table approved
        ↓
[GATE 3: Vertical Slice Probe ("Opening + Hardest Segment" With Audio) → Full Shot Rollout]
   ──► VERIFY AT TARGET SCALE: Spoken word == first eye landing + shared-baseline comparison clarity
        ↓
[GATE 4: Broadcast QA + Master MP4 + Non-Destructive Multi-Track NLE Export + edit-decisions.md]
   ──► DELIVER & ARCHIVE: Immutable vN/ folder + editable Jianying Pro / FCPXML project + 3x3 ledger
```

---

### Gate 1 — Research & Primary-Source Evidence Boundary Package (`evidence-package.md`)

1. **Never Draft Narration Before Locking Evidence Boundaries**:
   - For any scientific, technical, benchmark, or historical topic, you **MUST** inspect primary sources first (original papers, DOIs, repository source trees/commits, official specifications) and assemble a concise **Evidence Boundary Package** before writing `script.md`:
     - **Core Question & One-Sentence Takeaway**: Framed as a concrete question the audience genuinely wants answered, paired with an answer whose strength strictly matches what the evidence proves.
     - **Primary Sources & Study/Proof Design**: Full bibliographic or commit identifiers, methodology (exact theorem proved vs. conjecture context, sample size, comparison groups, observation horizon, or benchmark conditions).
     - **Claim Boundaries, Counterexamples & Limitations**: Explicitly state what the evidence **does not** prove (e.g., laboratory vs. real-world scope, single-configuration bounds, unresolved dimensions, or conflicting findings). Never fabricate strawman "media myths" to dramatize a correction.
     - **Authentic Visual Asset Inventory**: Exact figure/table/page numbers or deterministic 3D geometry needed, distinguishing authentic documentary crops from newly authored explanatory schematics.
2. **Explicit Hand-Off Checkpoint**:
   - Present the Evidence Boundary Package for human alignment when scope or thesis choices remain open; proceed to Gate 2 once the claim boundary is locked.

---

### Gate 2 — 1:1 Continuous Prose Script, Zero-Context Audit & 5-Column Beat Table

1. **Continuous Spoken Prose First (`script.md` at `1.0x` Natural Cadence)**:
   - Write unbroken conversational paragraphs (`~4.0–4.4` CJK chars/sec or `140–155` English WPM at **`speed: 1.00`** — never slow TTS below `1.0x`).
   - **Everyday Baseline Before Counter-Intuitive Twist**: Establish the familiar everyday reference case *first*, then pivot cleanly to the anomalous target phenomenon (zero `B → A → B` context inversions).
   - **Single-Source `<Display | spoken>` & `@{anchor}` Tokens**: Keep subtitle text and TTS synthesis text unified in one token stream (`parseAnnotatedScript`) so subtitles never drift from voiceover, and never silently substitute a fallback voice (`verifyVoiceAudioGate` acoustic `F0` pitch guard).
2. **Mandatory Zero-Context Fact-Check Subagent Gate (Zero Authorship Bias)**:
   - Immediately after drafting or materially editing `script.md` — and **strictly before** full voiceover synthesis — spawn a fresh, isolated read-only subagent with zero drafting context to verify every date, name, number, unit, and scope qualifier against primary sources (`fact-ledger.json`, `verifyFactLedger`). Block until `0` `[FIX NEEDED]` items remain.
3. **1:1 Five-Column Production Beat Table (`storyboard.md`)**:
   - Map the approved `script.md` into a **5-column beat table**:
     `Time / Budget | Narration & Subtitle | Visual & Eye-Guidance Motion | BGM | SFX`
   - **1:1 Verbatim Invariant**: Reading the `Narration & Subtitle` column top-to-bottom **MUST** reproduce `script.md` word-for-word with zero paraphrasing or dropped clauses.
   - Size every shot quantitatively via `computeShotTimingBudget()` / `validateShotTimings()` (`b-roll >= 3.0s`, `b-roll-callout >= 3.5s`, `diagram >= 4.5s`, `equation-derivation >= 6.0s` with `>= 2.0s` final hold; single-row subtitles `<= 19` CJK units).

Details: [`references/script-and-narrative-sop.md`](./references/script-and-narrative-sop.md) and [`references/timing-and-pacing.md`](./references/timing-and-pacing.md).

---

### Gate 3 — Vertical Slice Probe ("Opening + Hardest Segment") & Visual Comparison Contract

1. **Render "Opening + Hardest Conceptual Segment" With Sound BEFORE Full Rollout**:
   - Do **not** render all 15–20 shots blind. First synthesize and render **only the Opening Hook and the single hardest-to-explain conceptual shot/sequence** at target resolution, and inspect it at real desktop & mobile viewing size with audio on.
   - Confirm three probe criteria before scaling out to the full episode:
     1. **Audio-Visual Landing Lock**: At every `@{anchor}`, the exact noun or metric spoken in the voiceover coincides with the viewer's first visual focal point.
     2. **One-Pass Comparison Recall**: After watching once without pausing, a viewer can state *what was compared against what*, on what unit/horizon, and which direction won.
     3. **Exact Geometry Fidelity**: Any topological, physical, or mathematical invariant (`requiresExactGeometry: true`) uses deterministic `@holtjs/stage/pbr3d`, `./sdf3d`, or `./entity` rendering — never generative AI video diffusion that clips or hallucinates geometry.
2. **Enforce the Four Visual & Empirical Integrity Rules**:
   - **On-Screen Text ≠ Subtitle Repeater**: Delete any central sentence that repeats the subtitle; forbid self-describing meta-labels like `"Original journal page"`. Keep only short labels, units, aligned numbers, and DOIs.
   - **4-Role Typography**: Sans-serif for opening question & subtitles; Serif for concise observational subheads; Tabular numerals (`tabular-nums`) for compared numbers & units; Monospace for DOIs/SHAs/codes.
   - **Shared-Baseline Persistent Comparison**: When Group B enters, keep Group A on screen at identical scale and baseline (shifting only the focal highlight / `dimAt`). Show both raw values + units with reading hold **before** drawing the connecting bracket and difference value.
   - **Observed Points Only**: Plot only measured timepoints on timelines — never invent unmeasured intermediate slopes or synthesize fake radiographs/empirical plots. Use `template_config.json` ([`assets/template_config.json`](./assets/template_config.json)) to lock series header/footer bands while designing the central content stage freely per episode.

Details: [`references/visual-comparison-and-frame-contract.md`](./references/visual-comparison-and-frame-contract.md).

---

### Gate 4 — Broadcast QA, Non-Destructive Multi-Track NLE Export & `edit-decisions.md`

1. **Automated Pre- & Post-Encode QA Gates**:
   - Run `auditVideoCuts(cuts, { throwOnError: true })` (zero hidden jump cuts or flash frames), `validateStageLayout(stage, { frames, throwOnError: true })` (zero viewport overflow, subtitle safe-zone intrusion, or text collision), and `runPostEncodeVideoQa()` (`<= 0.25s` A/V sync drift, `volumedetect` mean `-26..-19 dBFS` & peak `-6..-1 dBFS` with zero `0.0 dBFS` clipping, plus `2×` visual inspection of `contact-sheet.png`).
2. **Non-Destructive Multi-Track NLE Project Export (`@holtjs/video/nle`)**:
   - Alongside the finished H.264 `.mp4`, export a general scene-to-timeline editable NLE package via **`exportJianyingDraft()`** (Mac Jianying Pro `draft_content.json` + `draft_meta_info.json` + `Resources/`, verified by `inspectJianyingDraft()`) and/or **`exportFcpxml()`** (Final Cut Pro / DaVinci Resolve / Premiere `.fcpxml` v1.10):
     - **Native Editable Text Tracks**: Episode title, single-row subtitles, quantitative comparison callouts, and source citations/DOIs are emitted as native editable NLE text segments (never flattened irreversibly into background bitmaps).
     - **Decoupled Visual & Stem Tracks**: Background plates/cuts, transparent straight-alpha motion overlays (`overlay.webm` / `.mov`), voiceover clips, ducked/ambient BGM, and foley SFX sit on independent timeline tracks with microsecond-exact placement so human editors can fine-tune the final 5% without re-rendering from scratch.
3. **Immutable `vN/` Archival & `edit-decisions.md` Eye-Guidance Ledger**:
   - Store shared raw assets in `raw/`, content-addressed media in `cas/`, and every iteration in a brand-new `v1/`, `v2/`, `v3/` directory (**never overwrite or delete prior versions**).
   - Record a `3×3` approved keyframe sheet + [`edit-decisions.md`](./references/edit-decisions-template.md) capturing *how each beat guided viewer attention* and *how to transfer that judgment to future episodes without cloning the layout*.
