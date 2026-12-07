# Visual Typography, Zero-Redundancy & Shared-Baseline Comparison Contract

Use these visual layout invariants whenever designing shot compositions, data comparisons, documentary source callouts, or series templates (`template_config.json`).

---

## 1. On-Screen Text Is Never a Subtitle Repeater

1. **Zero Redundant Sentences**:
   - If the central canvas and the subtitle state the same thought, **remove the central sentence**. Viewers cannot simultaneously read a paragraph in the middle of the frame and track single-row subtitles at the bottom.
   - Restrict central on-screen text strictly to **short structural labels (`<= 8` CJK units / `2–4` words), physical units, comparison numbers, and primary-source identifiers (DOI / commit / figure ID)**.
2. **Ban Self-Describing Decorative Captions**:
   - Never add meta-captions that merely label what an image obviously is (such as `"Original journal page"`, `"Research paper screenshot"`, `"3D simulation view"`, or `"Comparison chart"`). Crop the authentic title/author/figure region at legible scale and place only the concise `DOI` or primary-source identifier in monospace type.
3. **Avoid Triple-Stacked Opening Questions**:
   - When a persistent top frame header already displays the episode's core question during the opening hook, do not duplicate that exact sentence a second time inside the central stage canvas.

---

## 2. Four-Role Typography Assignment

Assign at most four font roles across an episode and keep every role locked to one semantic job:

| Semantic Role | Recommended Type Classification | Example Open-Source Families | Responsibility |
|---|---|---|---|
| **1. Hook & Subtitles** | Crisp Geometric / Humanist Sans-Serif | `Noto Sans`, `Inter`, `Source Han Sans` | Top opening question and bottom single-row subtitles for instant mobile legibility. |
| **2. Observational Subhead** | High-Contrast Editorial Serif | `Instrument Serif`, `Source Serif 4`, `Noto Serif` | Calm, concise qualitative observations or section takeaways (`1` short line). |
| **3. Quantitative Comparison** | Tabular Lining Numerals (`tabular-nums`) | `Barlow Condensed`, `Inter (tnum)`, `JetBrains Mono` | Side-by-side metrics, signs (`+` / `−`), confidence bounds, and physical units aligned to a shared baseline. |
| **4. Source & Technical IDs** | Fixed-Width Monospace | `IBM Plex Mono`, `JetBrains Mono` | DOIs, arXiv IDs, commit SHAs, axis ticks, and symbolic parameter tags. |

---

## 3. Shared-Baseline Comparison & Empirical Integrity Rules

Never force the viewer to hold Group A in working memory while looking at Group B:

| Narrative Content | Required Visual Execution |
|---|---|
| **Two-condition structural or quantitative difference** | Place both structures or cards side-by-side at the **exact same scale and vertical baseline**. When narration moves from Condition A to Condition B, **keep Condition A visible on screen** (dimmed via `dimAt` if needed) and move only the focal accent highlight (e.g., a crisp cyan indicator stroke). |
| **Final numeric delta / effect size** | Reveal both groups' **raw values, signs (`+`/`−`), units, and observation period first**. Hold long enough for the viewer to read both numbers, then draw the connecting line/bracket and reveal the **difference value** last. |
| **Change over time / longitudinal data** | Plot **only actually measured observation timepoints** on a single shared timeline axis (for example, `Baseline → Year 2 → Year 5`). **Never** interpolate arbitrary unmeasured slopes or intermediate curves between discrete observations. |
| **Primary-source documentary figures & medical/lab imagery** | Prefer legible crops of authentic source figures (preserving axes, units, legends, and error bars) or clean schematic diagrams explicitly built from verified table values. **Never** use generative AI models to synthesize fake radiographs, fake microscopy, or unmeasured empirical plots. |
| **Multi-study synthesis** | Separate what each study measured and over what horizon. Never average or merge numbers from studies with incompatible endpoints, populations, or follow-up durations. |

---

## 4. Series Frame Band Contract (`template_config.json`)

For recurring series (vertical `1080×1920` reels/shorts or landscape `1920×1080` explainers), separate **series-locked structural bands** from the **per-episode free-design central stage** in a machine-readable `template_config.json` validated before rendering:

- **Top Band (`bands.topHeight`)**: Persistent or opening core question (`title.baselines`, `title.sizes`).
- **Central Content Stage (`content.{x, y, width, height}`)**: Free per-episode visual choreography, bounded strictly between `bands.topHeight` and `bands.bottomStart`, with symmetric `comparison.columnCenters` for two-group comparisons.
- **Bottom Band (`bands.bottomStart .. canvas.height`)**: Single-row captions (`captions.baselines`, `captions.fontSize`) and optional series brand mark (`brandMark.{x, y, width, height}`), keeping mobile platform UI chrome safe zones clear.

Reference schema & ready-to-copy preset: [`../assets/template_config.json`](../assets/template_config.json).
