# Stage 2 SOP: Quantitative Shot-Duration Budgets & Pacing Math

Pacing determines whether a viewer effortlessly absorbs a complex explanation or experiences visual whiplash. Every shot in `storyboard.md` **MUST** have an explicit duration budget validated against cognitive minimums and static attention ceilings.

---

## 1. Speech Cadence & Word-Count Budgets (`1.0x` Natural Delivery)

Always synthesize or record voiceover at **natural `1.0x` conversational speed**:

- **Mandarin Chinese (`1.0x`)**: `~3.8 – 4.2` characters/sec (`~230–250` chars/min). Accounting for visual holds and chapter transitions, budget **`~190–210` characters per minute of finished video**.
- **English (`1.0x`)**: `~140 – 155` words/min (`~2.3–2.6` words/sec). Accounting for visual holds and transitions, budget **`~120–135` words per minute of finished video**.
- **Why Never Slow TTS Below `1.0x`**: Slowing neural TTS (`0.85x–0.90x`) stretches vowels unnaturally without adding pause time where the eye actually needs it (at equation reveals and shot transitions). Keep speech crisp at `1.0x` and insert explicit **visual hold padding (`postHoldSec`)** between sentences and acts.

---

## 2. Quantitative Duration Formulas by Shot Kind

Use `computeShotTimingBudget()` and `validateShotTimings()` from `@holtjs/stage/subtitles` (or `@holtjs/stage/headless`) to size every shot deterministically:

$$\text{ShotDuration} = \max\Big(\text{MinVisualFloor},\; \text{LeadInSec} + \text{AudioDurationSec} + \text{PostHoldSec}\Big)$$

| Shot Kind (`ShotVisualKind`) | `MinVisualFloor` | `LeadInSec` | `PostHoldSec` | `MaxStaticCeiling` | Engineering Rationale |
|---|---|---|---|---|---|
| **`b-roll`** | **`3.0 s`** | `0.25 s` | `0.40 s` | **`8.0 s`** | Any B-roll cut `< 3.0 s` (`< 2.0 s` especially) triggers visual strobe overload. Any single static shot `> 8.0 s` loses attention — split into two complementary angles (`>= 3.5 s` each) or apply a gentle camera pan/zoom. |
| **`b-roll-callout`** | **`max(3.5s, 2.0 + 1.8 × steps)`** | `0.25 s` | `0.85 s` | **`10.0 s`** | Viewer needs `1.0 s` to orient to background footage + `1.8 s` per callout/formula label + `>= 0.85 s` post-speech hold. |
| **`diagram`** | **`max(4.5s, 2.2 + 2.2 × steps)`** | `0.25 s` | `1.00 s` | **`16.0 s`** | Animated physical diagram (wavefronts, interferometer, orbital mechanics): `1.0 s` eye-locate + `2.2 s` per highlighted mechanism + `1.0 s` hold. |
| **`equation-derivation`** | **`max(6.0s, 3.0 + 2.8 × steps)`** | `0.25 s` | **`1.50 – 2.00 s`** | `22.0 s` (staggered) | **Plus-Two-Second Rule**: `1.0 s` locate + `2.8 s` per algebraic row/variable + **mandatory `1.5–2.0 s` static hold** after the final equation lands so the viewer reads the complete expression before transitioning out. |
| **`chapter-card`** | **`2.5 s`** | `0.20 s` | `0.60 s` | **`4.5 s`** | Clean act divider; long enough to read twice swiftly without stalling narrative momentum. |

---

## 3. Sub-Shot Split Rules (When One Sentence Spans Two B-Roll Clips)

If a `12.0 s` narration paragraph (`b-roll` mode) is longer than the `8.0 s` static shot ceiling and needs two B-roll clips (`cut A` + `cut B`):

1. **Every sub-cut MUST independently obey the `>= 3.5 s` B-roll floor** (e.g., `6.0 s + 6.0 s`, **never** `10.5 s + 1.5 s`!).
2. **Cut on a clause/breath boundary**, never mid-word.
3. **Match luminance or cross-dissolve (`0.35–0.45 s`)** between `cut A` and `cut B` so switching clips mid-shot never flashes from deep navy space to pure white.

---

## 4. Intra-Scene Element Choreography & Frame Envelopes (`60 FPS`)

Inside every Stage scene, no element may pop into or out of existence in `1` frame:

| Choreographic Phase | Duration (`seconds`) | Frames (`@ 60 FPS`) | Implementation Pattern |
|---|---|---|---|
| **Scene/Card Entrance (`enterSec`)** | **`0.30 – 0.45 s`** | `18 – 27 f` | Cubic-Hermite `smoothstep` or damped spring (`computeSceneEnvelope`). |
| **Sequential Item Stagger** | **`0.10 – 0.16 s`** | `6 – 10 f` | Offset title → diagram → formula → caption by `6–10` frames so the eye follows a clear hierarchy. |
| **Equation Step Interval** | **`2.80 – 4.00 s`** | `168 – 240 f` | Reveal row `k + 1` synchronized to the spoken clause introducing that algebraic step. |
| **Post-Reveal Static Hold** | **`1.20 – 2.00 s`** | `72 – 120 f` | Keep the completed diagram/equation 100% still and legible after narration ends. |
| **Pre-Cut Exit (`exitSec`)** | **`0.28 – 0.38 s`** | `17 – 23 f` | Fade out shot-local Stage cards right before `shotEndSec` so cards never hard-snap off during an `xfade`. |

```ts
import { computeSceneEnvelope, validateShotTimings } from '@holtjs/stage/subtitles';

// Inside Scene.update(timeMs):
const localSec = timeMs / 1000 - shot.shotStartSec;
const alpha = computeSceneEnvelope(localSec, shot.shotDurSec, {
  enterSec: 0.35,
  exitSec: 0.30,
});
card.setAlpha(0.88 * alpha);
```

---

## 5. Rhythm & Contrast Across a Full Video

Avoid uniform metronomic shot lengths (e.g., twenty `5.0 s` shots in a row). Alternate deliberately:
- **Hook & Physical Intuition**: Brisk `4.0 – 6.5 s` visual cuts to establish momentum.
- **Core Mechanism & Proof**: Spacious `9.0 – 15.0 s` `full-stage` scenes with progressive internal steps and `1.5–2.0 s` silent holds so heavy insights sink in effortlessly.
