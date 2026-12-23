# Post-Episode Eye-Guidance Ledger Template (`edit-decisions.md`)

After an episode (or vertical-slice benchmark) is approved, pair a `3×3` keyframe contact sheet (`approved-frames.png`) with an **`edit-decisions.md`** table recording *how each beat guided the viewer's eye* and *what transferable principle applies to future episodes without mechanically cloning the layout*.

Concrete visual anchors + transferable eye-guidance judgments prevent two opposite failure modes across multi-episode series:
1. Drifting away from crisp pacing and clean visual hierarchy in later episodes; or
2. Mechanically copy-pasting Episode 1's exact card layout onto topics whose evidence structure requires a different visual form.

---

## Template (`vN/edit-decisions.md`)

```markdown
# Episode Eye-Guidance & Edit Decisions (`<project-slug>`)

- **Reference Contact Sheet**: `qa/approved-frames.png` (`3×3` peak-beat keyframes)
- **Approved Master**: `out/<slug>-vN.mp4` (`1.0x` voiceover, total duration `<mm:ss>`)
- **Core Question → Takeaway**: `<One-sentence opening question>` → `<One-sentence evidence-bounded answer>`

| Beat / Frame | Approved Time Window | How Viewer Attention Was Guided | Transferable Judgment for Future Episodes (Never Clone Layout) |
|---|---|---|---|
| 1. Opening Question | `0.00–3.20s` | Single concrete physical subject centered on clean ground; two short cyan strokes point directly at the contested junction while the question reads immediately at the top. | Pick one immediately recognizable physical object or phenomenon named in sentence 1. Check that the opening question is not repeated across header, center, and bottom simultaneously. |
| 2. Baseline vs. Variant Structure | `3.20–13.40s` | Placed Condition A and Condition B at identical scale and baseline height on a dark stage; as narration moved from A to B, A stayed on screen while focal illumination shifted to B's boundary. | Lock comparison scale and baseline. The subtler the structural difference, the closer the aligned reference edge must sit. |
| 3. Primary Source Anchor | `13.40–17.80s` | Neutral paper surface showing a legible crop of the primary paper's title/authors with a separate monospace DOI tag; zero self-describing "Original paper" label. | Show authentic primary-source identity only where provenance matters; omit decorative meta-labels that explain what a screenshot is. |
| 4. Mechanism / Proof Design | `17.80–28.50s` | Branched from shared setup into the single variable under test; highlighted only the active step at each spoken `@{anchor}`. | Draw only the actual experimental or mathematical structure (never use an RCT tree for an observational cohort, or an AI diffusion clip for exact topological geometry). |
| 5. First Group Observation | `28.50–35.00s` | Reference schematic on the left, dark quantitative panel on the right establishing Group A's direction and units first. | Visually separate individual anatomical/physical examples from aggregate measured outcomes. |
| 6. Second Group Observation | `35.00–41.50s` | Expanded the same panel to bring Group B directly underneath Group A on the shared axis rather than cutting to a fresh screen. | Never delegate Group A to viewer memory when Group B enters; keep the shared axis and Group A's value visible. |
| 7. Temporal / Step Progression | `41.50–51.00s` | Marked discrete observed checkpoints along a single horizontal timeline without inventing intermediate slopes. | Plot only verified checkpoints or derived steps; never fabricate unmeasured trend curves. |
| 8. Final Quantitative Synthesis | `51.00–60.00s` | Two equal-width cards showing signed values and units first (`1.2s` read hold), followed by a connecting bracket and the net difference value, held steady to close. | Give viewers time to read both raw values and confirm matching units/horizons before revealing their relationship or delta. |

## Verified Quantitative Bounds & Scope Caveats
- **Exact Verified Values**: `<List exact figures, signs, units, and primary-source table/page numbers; note nearby numbers from secondary analyses that must not be mixed>`
- **Asset & License Provenance**: `<Record font, BGM, SFX, and figure permissions — never assume music or third-party figure rights carry over automatically to a new topic>`
```
