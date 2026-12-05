# Stage 5 SOP: Pre-Baked Mathematical Layers & Broadcast Single-Row Subtitles

Never render raw ASCII math approximations (`c = 1 / sqrt(eps0 * mu0)` or `dt = dt0 / sqrt(1 - v^2/c^2)`) in a video, and never place opaque RPG dialogue boxes behind narration subtitles.

---

## 1. Pre-Baking Genuine LaTeX Equations

### Recipe A — Animated Algebraic Derivations via Manim (`-t` Alpha WebM)
When a scene requires live stroke writing (`Write`), geometric construction (`Create`), or symbolic term-by-term rearranging (`TransformMatchingTex`), render a transparent alpha clip with Manim (`-t` exports `yuva420p` `.webm`) and pass it as a `CompositeOverlayLayer` to `composeVideoLayers()`:

```bash
# Render 1280x720 @ 60 FPS with straight/alpha plane (-t):
manim render -qh --fps 60 -t --format=webm math/derivation.py DerivationScene
```

In `composeVideoLayers()`:
```ts
overlays: [
  { path: 'v1/math/derivation.webm', startSec: 42.0, endSec: 56.0, x: 460, y: 120, width: 760 },
  { path: 'v1/vo/overlay.webm', startSec: 0 },
]
```

### Recipe B — Zero-TeXLive Computer Modern Equations via `mathjax-full` + `@resvg/resvg-js`
When TeXLive / `dvisvgm` are not installed on the host, `mathjax-full` compiles genuine Knuth Computer Modern TeX ASTs (`\frac`, `\sqrt`, `\cancel`, `\stackrel`, `\left|...\right|`) to vector SVG in `< 5 ms`, and `@resvg/resvg-js` rasterizes `3×` straight-alpha RGBA PNG plates ready for `scene.textures.addCanvas()` or `CompositeOverlayLayer`:

```js
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { Resvg } from '@resvg/resvg-js';

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const doc = mathjax.document('', {
  InputJax: new TeX({ packages: AllPackages }),
  OutputJax: new SVG({ fontCache: 'none' }),
});

export function renderTexPlatePng(tex, color = '#f8fafc', zoom = 3.2) {
  const node = doc.convert(tex, { display: true });
  const rawSvg = adaptor.innerHTML(node);
  const styledSvg = rawSvg.replace(
    /style="([^"]*)"/,
    (_, prev) => `style="${prev}; color: ${color};"`,
  );
  const resvg = new Resvg(styledSvg, { fitTo: { mode: 'zoom', value: zoom } });
  return resvg.render().asPng();
}
```

> **Visual Inspection Gate**: Always composite all baked `eq_*.png` plates onto a dark contact sheet (`qa_math_sheet.png`) and inspect every radical, fraction bar, subscript, and `\cancel` stroke before scene assembly.

### Editorial Rule — Formula Restraint Across Acts
- **Never place equations in every act.** Keep the opening hook act, documentary/source-verification acts, and closing synthesis acts **100% formula-free**.
- Restrict equations to the **2–4 highest-leverage conceptual beats** in the core technical acts where compact symbolic contrast (e.g., topological equivalence vs. smooth non-equivalence) clarifies rather than intimidates. Convey intermediate steps via moving geometry and everyday physical analogies.

---

## 2. Broadcast Single-Row Subtitles & Semantic Word Anchors (`@holtjs/stage/subtitles`)

Subtitles must feel effortless, strictly synchronized, and visually clean:

1. **Single-Source `<Display | spoken>` Script (`parseAnnotatedScript`)**:
   - **Never** maintain two separate text copies (an abbreviated subtitle string vs. a longer spoken TTS paragraph). Diverging text guarantees multi-second subtitle drift.
   - Author a single canonical script using `<Display | spoken>` dual tokens (`<repo/math | repo math>`, `<Lean 4 | Lean four>`, `< | um>`) and inline timing anchors (`@{spot!}`, `@{focus}key term@{/focus}`). `parseAnnotatedScript()` produces `speechText` for synthesis and `subtitleInputText` for caption segmentation from the exact same token list.
2. **Two-Tier Millisecond Timestamp Synchronization (`evidenceWords`)**:
   - Synthesize full paragraphs in one continuous pass at `speed: 1.00` so prosody and breathing remain natural (never split a paragraph into isolated micro-requests per subtitle line).
   - **Tier 1 (Native Synthesizer Timestamps)**: When the speech synthesizer returns native per-word or per-sentence millisecond boundaries alongside the audio stream, pass them directly as `evidenceWords` to `computeSubtitleCues()` / `resolveScriptAnchors()` — no secondary transcription pass is needed.
   - **Tier 2 (Forced-Alignment Word Timestamps)**: When the speech synthesizer returns raw audio bytes only (or when aligning recorded human speech), extract word-level `{ text, startSec, endSec }` boundaries via a forced-alignment / transcription pass and pass them as `evidenceWords` (falling back to zero-dependency RMS voiced-energy alignment when offline).
3. **Strictly Single Row & Balanced Paired-Quote Preservation**:
   - One concise clause per cue (`<= 14.5 – 15.0` CJK character units, `<= 42` Latin characters, `!cue.text.includes('\n')`).
   - Trailing prosodic commas, periods, colons, and semicolons (`，。：；！？`) are stripped automatically, while **balanced paired quotes and brackets (`“...”`, `‘...’`, `「...」`, `《...》`, `（...）`) are preserved intact** so closing quotes never disappear at the end of a cue.
4. **Zero Opaque Background Box & Safe-Zone Separation**:
   - Mount `mountSubtitleOverlay(scene, subtitleCues, { fontSize: 26, bottomMargin: 32, stroke: '#060a12', strokeThickness: 5.5 })` (rounded outer stroke + soft drop shadow, never an opaque banner box).
   - Reserve `y = 620 .. 720` (on `1280×720`) exclusively for subtitles, enforced pre-encode via `validateStageLayout()`.
5. **Post-Alignment Cue & Anchor Audit**:
   - Drive Stage callout envelopes via `anchors.envelope('focus', timeSec)` and `anchors.sec('spot')` instead of hardcoded seconds.
   - Inspect `subtitleCues` in `timeline.json` to confirm zero 1-character orphans, zero torn idioms/numbers, balanced quotation marks, and exact alignment against spoken audio.
