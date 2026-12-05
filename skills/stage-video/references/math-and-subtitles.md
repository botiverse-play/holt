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

---

## 2. Broadcast Single-Row Subtitles (`@holtjs/stage/subtitles`)

Subtitles must feel effortless and invisible, following international broadcast timed-text standards:

1. **Strictly Single Row (`!cue.text.includes('\n')`)**:
   - One concise clause per cue (`<= 14.5 – 15.0` CJK character units, `<= 42` Latin characters).
   - Strip trailing commas, periods, colons, and semicolons (`，。：；！？`).
2. **Zero Opaque Background Box**:
   - Mount `mountSubtitleOverlay(scene, subtitleCues, { fontSize: 25, bottomMargin: 32, stroke: '#060a12', strokeThickness: 6 })`.
   - Legibility over both bright laboratory footage and dark space backgrounds comes from **rounded dark outer stroke (`lineJoin: 'round'`) + soft drop shadow**, never a rectangular banner box.
3. **Safe-Zone Separation**:
   - Reserve `y = 620 .. 720` (on `1280×720`) exclusively for the single-row subtitle. Never place diagram labels, axis ticks, or cards below `y = 610`.
4. **Waveform Breath-Valley Alignment & Post-Alignment Cue Audit**:
   - Run `computeSubtitleCuesFromAudioFiles()` (`@holtjs/stage/headless`) so inter-clause cuts snap to real RMS energy valleys (speaker breath pauses) with `>= 0.83 s` (`50` frames @ `60 FPS`) minimum hold when segment length permits.
   - **Mandatory Post-Alignment Audit**: Read the entire generated `subtitleCues` list in `timeline.json` from index `0` to `N - 1` before rendering. Verify:
     - Zero 1-character orphan cues (e.g., `"这"` alone on a cue — guide with `|` pipe break `"这就是...|..."`).
     - Zero torn 4-character idioms (`成千上万`), measure+noun pairs (`一束光`), verb+complements (`立为`), or numbers (`299,792,458`).
