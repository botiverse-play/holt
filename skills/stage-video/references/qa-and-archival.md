# Stage 6 & 7 SOP: `2 FPS` B-Roll Sanitization, Multi-Gate QA & Immutable Archival

Never ship or upload a rendered video without passing all three visual/acoustic verification gates and preserving the complete versioned run directory.

---

## 1. Gate A — `2 FPS` Source B-Roll Window Strip Audit (Pre-Composite)

Third-party reference videos frequently contain rapid-fire outro recaps, 1-second flash transitions, unexpected talking-head cuts, or burned-in foreign captions that slip between coarse `1/10s` thumbnails.

For **every** external clip window `[startSec, startSec + durationSec + transitionSec]` used in `cuts`:

```bash
# Sample 2 frames per second across the exact trim + transition-handle window:
ffmpeg -y -v error -ss <startSec> -t <durationPlusHandleSec> -i raw/source.mp4 \
  -vf "fps=2,scale=320:180,tile=5x4" -frames:v 1 qa/broll_check_shot03.jpg
```

Visually inspect every tile in `broll_check_*.jpg`:
- **Zero internal strobe cuts or flash frames**: If the source clip itself cuts rapidly between unrelated graphics (e.g., `1.0 s` flashes during a recap montage), **discard that timestamp window** and pick a continuous single-shot window or replace with a `full-stage` scene.
- **Zero unexpected talking heads**: Ensure speaker/interviewee cutaways do not intrude at the start or tail handle (`+0.6 s`) of the trim window.
- **Zero burned-in foreign text**: If source footage has bottom captions, verify `zoom: 1.32..1.36, cropY: 0.0` slices off `100%` of the foreign text across every frame in the window.

---

## 2. Gate B — Stage Storyboard & Timing Budget Audit (Pre-Encode)

1. Run `validateShotTimings(shots)` (`@holtjs/stage/subtitles`) and confirm `0` warnings (`BELOW_MIN_DURATION`, `INSUFFICIENT_POST_HOLD`, `STATIC_SHOT_TOO_LONG`).
2. Render `renderStoryboard(stage, { frames, columns: 3, tileScale: 0.5, labels: false })` sampling every shot's peak state (all labels + equations revealed) and inspect the PNG:
   - Zero overlapping text or equations touching card/spotlight borders (`>= 18 px` padding).
   - Zero Stage graphics intruding into the bottom subtitle safe band (`y > 615` on `720p`).
   - High contrast (`#f8fafc` / `#fde047` / `#38bdf8` / `#b6ef48` on dark `#080f1e` cards).

---

## 3. Gate C — Final Muxed `.mp4` Contact Sheet, Transition & Loudness Check

After `composeVideoLayers()` finishes:

1. **Stream & Frame-Rate Verification**:
   ```bash
   ffprobe -v error -show_entries format=duration,size \
     -show_entries stream=codec_name,width,height,r_frame_rate,avg_frame_rate,pix_fmt \
     vN/output-vN.mp4
   ```
   Confirm `codec_name=h264`, `pix_fmt=yuv420p`, `r_frame_rate=60/1`, `avg_frame_rate=60/1`, and exact expected `duration`.

2. **Loudness & Clipping Verification**:
   ```bash
   ffmpeg -i vN/output-vN.mp4 -af volumedetect -vn -f null - 2>&1 | grep -E "mean_volume|max_volume"
   ```
   Confirm `mean_volume` sits between **`-26.0 dB` and `-19.0 dB`** and `max_volume` sits between **`-6.0 dB` and `-1.0 dB`** (never `0.0 dB` digital clipping).

3. **Muxed Frame & Transition Contact Sheet**:
   ```bash
   ffmpeg -y -v error -i vN/output-vN.mp4 \
     -vf "select='isnan(prev_selected_t)+gte(t-prev_selected_t\,8.0)',scale=640:360,tile=3x3" \
     -vsync vfr -frames:v 2 -q:v 2 vN/qa/final_composite_%d.jpg
   ```
   Visually inspect every `final_composite_*.jpg` sheet to confirm clean `xfade` dissolves, legible single-row subtitles over bright & dark B-roll, and zero alpha-edge halos.

---

## 4. Six-Dimension Production Review Scorecard

Score every candidate cut (`1–5`) before delivery; revise any dimension scoring `< 4/5`:

| Dimension | Check Criteria |
|---|---|
| **1. Continuous Prose Flow (`script.md`)** | Reads naturally aloud at `1.0x`; baseline precedes twist; zero cold chapter jumps. |
| **2. Cognitive Pacing & Hold Math** | Every B-roll `>= 3.0 s`; every equation holds `>= 1.5–2.0 s` after completion; `1.0x` voiceover never rushed or sluggish. |
| **3. Transition & Cut Hygiene** | Intentional `fade` / `smoothleft` / `fadeblack` transitions; zero internal B-roll strobe flashes; smooth card enter/exit envelopes. |
| **4. Mathematical & Visual Clarity** | Genuine Computer Modern / Manim TeX; one core idea per frame; generous negative space; zero text overlap. |
| **5. Broadcast Subtitles** | Strictly single-row `<= 15` CJK units; boxless stroked/shadowed; aligned to acoustic breath valleys; zero torn compounds. |
| **6. Audio Mix & Ending** | Clear `1.0x` voiceover, clean sidechain BGM ducking, and `>= 1.2 s` smooth visual/musical outro fade. |

---

## 5. Immutable Per-Version Run Directories (Never Overwrite History)

Every revision **MUST** be created in a new numbered directory (`v1/`, `v2/`, `v3/`, ...) while keeping shared raw downloads in `raw/`. **Never delete or overwrite** any prior version's scripts, audio, math plates, QA sheets, or rendered videos:

```text
projects/<video-slug>/
├── raw/                    # Shared immutable raw B-roll, AI clips & music tracks
├── v1/                     # Complete preserved v1 snapshot (read-only after delivery)
│   ├── script.md           # Full continuous prose script
│   ├── storyboard.md       # Shot breakdown, duration budgets & transition plan
│   ├── sources.json        # Provenance manifest & reproducible build command
│   ├── vo/                 # Per-shot 1.0x audio clips + timeline.json + overlay.webm
│   ├── math/               # Manim / MathJax plates + qa_math_sheet.png
│   ├── qa/                 # B-roll strip checks, Stage QA sheets & final composite sheets
│   ├── build-v1.ts
│   └── <slug>-v1.mp4
└── v2/                     # Brand-new directory for v2 iteration
    ├── script.md
    ├── storyboard.md
    ├── sources.json
    ├── vo/
    ├── math/
    ├── qa/
    ├── build-v2.ts
    └── <slug>-v2.mp4
```
