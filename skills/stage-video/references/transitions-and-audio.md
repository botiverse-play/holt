# Stage 3 & 4 SOP: Scene Transitions, Timeline-Preserving `xfade` & Audio Design

Abrupt, unmotivated hard cuts between visually dissimilar scenes (such as deep-space diagrams and bright archival footage) make programmatic videos feel jarring and mechanical. Conversely, applying random flashy transitions distracts from comprehension. Follow this deterministic transition and audio grammar.

---

## 1. Scene Transition Grammar

Every cut in `storyboard.md` and `composeVideoLayers({ cuts })` **MUST** choose its transition from four intentional archetypes:

### Archetype A — Clean Cut (`transition: null`)
- **When to use**: Cutting between two shots within the **same visual world and similar luminance** on an active spoken beat or physical motion (e.g., wide night train → close-up train headlight).
- **Rule**: Never hard-cut directly from a dark `#070d19` blueprint canvas to a bright white/daylight clip without a dissolve.

### Archetype B — Cross-Dissolve (`{ type: 'fade', durationSec: 0.45 }`)
- **When to use**:
  - Switching between **`b-roll` footage** and **`full-stage` dark blueprint diagrams**.
  - Bridging two B-roll clips with different color palettes or spatial scales.
- **Duration**: **`0.40 s – 0.55 s`** (`24 – 33` frames @ `60 FPS`).
- **Overlay coordination**: Fade shot-local Stage overlays out over `0.30 s` (`computeSceneEnvelope`) as the outgoing cut dissolves, and fade incoming Stage overlays in `0.20 s` after the new cut settles so two shots' text labels never overlap mid-dissolve!

### Archetype C — Directional Spatial Slide (`{ type: 'smoothleft', durationSec: 0.45 }`)
- **When to use**: Advancing sequentially along a continuous conceptual stage (e.g., *Step 1 Rest Clock → Step 2 Moving Clock*, or moving left-to-right along a historical timeline).
- **Directional continuity**: Keep progression direction consistent (`smoothleft` for forward progression).

### Archetype D — Chapter Dip-to-Black (`{ type: 'fadeblack', durationSec: 0.65 }`)
- **When to use**: Major Act / Chapter boundaries where an entire line of inquiry concludes (e.g., *1887 Ether Crisis → 1913 Binary Star Counterfactual → 1905 Relativistic Postulate*).
- **Duration**: **`0.60 s – 0.80 s`** (`36 – 48` frames @ `60 FPS`), paired with **`>= 0.65 s` narration silence** so both eye and ear get a clean chapter break.

### Prohibited Transitions
Avoid novelty wipes (`circleopen` on serious explainers, pixelate, starbursts, or rapid `< 0.15 s` micro-wipes) unless specifically matching a retro/arcade aesthetic.

---

## 2. How Timeline-Preserving `xfade` Works in `@holtjs/stage`

In raw FFmpeg `xfade` (and overlap-based `TransitionSeries` models), every transition of duration $D_i$ overlaps adjacent clips and **shrinks the total video length by $D_i$**, shifting every downstream scene earlier by $\sum_{k \le i} D_k$ and desynchronizing pre-computed voiceover and subtitle timestamps.

`composeVideoLayers()` solves this automatically with **`preserveCutTimings: true` (default)**:

1. Each cut $i$ with `durationSec = V_i` and outgoing transition $D_i$ reads `V_i + D_i` seconds from its source (`-t (V_i + D_i)`), backed by `tpad=stop_mode=clone:stop_duration=D_i,trim=duration=(V_i + D_i)` in case the source clip hits EOF early.
2. Consecutive hard-cut clips (`transition: null`) are grouped into zero-overhead `concat` runs, while transitions chain via `xfade=transition=<type>:duration=D_i:offset=T_i,fps=60` at the **exact nominal cut timestamp** $T_i = \sum_{m < i} V_m$.
3. **Result**: Every shot $k$ still begins at its exact master-clock timestamp $T_k$, and total composite duration remains $\sum V_m$ to the millisecond!

> **Source Tail Handle Rule**: When trimming external `.mp4` B-roll (`startSec`, `durationSec`), always pick a `startSec` that has at least **`+0.6 s` of clean continuous motion** past `startSec + durationSec` so the `xfade` tail blends live motion rather than a cloned EOF frame.

---

## 3. J-Cut / L-Cut Audio-Visual Flow

- **Visual Lead-In (`0.25 – 0.40 s`)**: Let a new visual scene establish itself for `0.25–0.40 s` before its first spoken syllable begins (`voStartSec = shotStartSec + 0.30`).
- **Post-Speech Visual Tail (`0.45 – 1.50 s`)**: Never trigger an outgoing `xfade` on the exact millisecond the speaker's last consonant ends. Hold the completed visual for `0.45 s` (narrative B-roll) to `1.50–2.00 s` (equation reveal) before `shotEndSec`.

---

## 4. Background Music & Dynamic Mixing Rules

1. **Instrumental Only**: Never use BGM tracks containing vocals or lyrical chops that compete with spoken narration.
2. **Match Energy Arc**: Sparse ambient pads / soft piano for physics, math, and documentary explainers; rhythmic synth / chiptune only for fast game trailers.
3. **Loudness & Sidechain Ducking**:
   - Cruising BGM volume (no voiceover): `0.22 – 0.30`.
   - Under voiceover: Enable `ducking: true` on `composeVideoLayers()` (`sidechaincompress=threshold=0.03:ratio=6:attack=25:release=320`), which smoothly ducks BGM by `~8–12 dB` during speech and swells gently during chapter pauses.
   - Always include a **`1.2 – 2.0 s` visual & musical outro tail** at the end of the final shot so neither picture nor music cuts off abruptly.
