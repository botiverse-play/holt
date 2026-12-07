# Gate 1 & Gate 2 SOP: Evidence Boundary Package, Continuous Prose (`script.md`) & 5-Column Beat Table

Never open a storyboard table or write scene code until **(1) the Primary-Source Evidence Boundary Package (`evidence-package.md`)** is locked and **(2) a complete, continuous spoken narration script (`script.md`)** has been written, audited by a zero-context primary-source subagent, and mapped 1:1 into a 5-column beat table.

---

## 0. Gate 1 — Primary-Source Evidence Boundary Package (`evidence-package.md`)

Before drafting narration for any research, technical, benchmark, or historical topic, compile and review:

```markdown
## Evidence Boundary Package
- **Target Audience & Core Question**: [One concrete question viewers genuinely wonder about]
- **Evidence-Bounded One-Sentence Answer**: [Calibrated strictly to what the primary source proves]
- **Primary Sources**: [Full citation / DOI / commit SHA / official specification link]
- **Design & Quantitative Results**: [Subjects/system, comparison groups, horizon, exact signed numbers & units]
- **Claim Boundaries, Counterexamples & Caveats**: [What cannot be generalized; conflicting findings; nearby numbers from secondary analyses that must NOT be mixed]
- **Authentic Visual Inventory**: [Exact paper figure/table/page crops vs. verified-data schematics vs. deterministic 3D geometry]
```

Do **not** begin writing `script.md` until claim boundaries and caveats are verified against primary sources.

---

## 1. Why Continuous Prose Must Precede Storyboard Tables

When writers draft directly inside a multi-column storyboard table (`Shot 01 | Shot 02 | ...`), each cell is written in isolation. That causes three recurring structural defects:

1. **Context Inversions**: Introducing object B in Shot 01, abruptly switching to comparison object A in Shot 02, and jumping back to object B in Shot 03 (for example: *turning on a train's flashlight -> suddenly throwing a tennis ball -> returning to the flashlight*).
2. **Cold Concept Jumps**: Dropping a new historical name, mathematical constant, or technical term at the top of a new scene cell without an intuitive causal bridge from the previous sentence.
3. **Robotic Cadence**: Writing uniform fragment lengths that sound choppy when spoken at natural `1.0x` cadence.

Writing continuous prose paragraphs (`script.md`) first makes every logical leap immediately audible during a single read-through.

---

## 2. Step 1A — Lock the 5-Line Creative Brief

At the top of `script.md`, lock five constraints in plain sentences before drafting paragraphs:

```markdown
## Creative Brief
- **Audience & Prior Knowledge**: [e.g., Curious general audience with middle-school geometry, zero relativity background]
- **Core Takeaway (One Sentence)**: [The single insight the viewer will remember 10 minutes later]
- **Speech Cadence**: 1.0x natural conversational delivery (~4.0 CJK chars/sec or ~145 English WPM)
- **Target Duration & Word Budget**: [e.g., 3m 00s = ~650–720 Chinese characters / ~420–450 English words, leaving ~20% time for silent visual digestion & transitions]
- **Visual Style Preset**: [e.g., Documentary B-Roll + Deep-Space Blueprint Stage + Computer Modern TeX]
```

---

## 3. Step 1B — Narrative Scaffolding Rules for `script.md`

### Rule 1: Familiar Baseline First → Counter-Intuitive Twist Second
Always anchor the listener in everyday physical intuition **before** introducing the anomalous phenomenon:

- **Broken Order (Inversion)**:
  > *"Imagine sitting on a bullet train and shining a flashlight forward. Now, if you throw a tennis ball forward, ground observers add the train's speed to the ball's speed. What about the flashlight beam?"*
- **Coherent Order (Baseline → Twist)**:
  > *"Imagine sitting on a speeding bullet train and throwing a tennis ball forward. To someone standing by the tracks, the ball's speed is obviously your throw speed plus the train's speed. Now replace that tennis ball with a beam of light from a flashlight — does the speed of light add the train's speed too?"*

### Rule 2: Bridge-First Chapter Transitions
Every Act/Chapter after Act 1 **MUST** begin with a bridge sentence that grows directly out of the previous paragraph's unanswered tension, introducing the everyday physical mechanism **before** any proper noun or jargon:

- **Cold Drop (Avoid)**: *"In 1865, Maxwell wrote down his electromagnetic equations..."* / *"In 1887, physicists searched for the luminiferous ether..."*
- **Bridge-First (Required)**:
  - *Act 1 → Act 2*: *"Why wouldn't light pick up the train's speed? In everyday life, there is actually one familiar phenomenon that behaves this exact way: a wave — like the sound of the train's horn. Once sound leaves the horn and enters the air, how fast it travels is dictated solely by the air, never by how fast the train is moving. In 1865, when Maxwell unified electricity and magnetism, he discovered that light is also a wave..."*
  - *Act 2 → Act 3*: *"Yet that wave explanation immediately raised a new puzzle: water waves travel through water, and sound waves travel through air — so what carries light across empty space? Physicists naturally guessed the universe must be filled with an invisible 'air' they called the ether..."*

### Rule 3: Include a Concrete Counterfactual Proof
For counter-intuitive laws, dedicate one short section to showing **what observable chaos would happen if the law were false** (*reductio ad absurdum*), followed by precision empirical bounds that rule it out.

### Rule 4: One New Variable or Link per Sentence (`拆透`)
During mathematical or mechanistic derivations, introduce **at most one new geometric quantity or algebraic operation per sentence**. Never skip intermediate reasoning steps.

### Rule 5: Distinguish Axioms from Derived Theorems
When an explanation rests on a foundational postulate, answer directly and honestly: state what is assumed as a starting axiom within that theory, and what deeper symmetry or structure underpins it.

---

## 4. Step 1C — The Stopwatch Read-Aloud Gate (Hard Checkpoint)

Before converting `script.md` into `storyboard.md`:

1. Read the entire `script.md` aloud from first word to last word at **natural `1.0x` speaking speed** (do **not** plan around slowed `0.85x–0.90x` TTS).
2. Verify:
   - Every pronoun (`它`, `这束光`, `这个常数`) refers unambiguously to the noun in the immediately preceding clause.
   - Zero object-order inversions (`A -> B -> A` within 2 sentences).
   - Every Act transition opens with a causal bridge rather than a cold date/name drop.
   - Spoken word count leaves **at least `18%–25%` of total target video duration** for silent visual holds (`0.8s–2.0s`) and chapter transitions.
3. **Share `script.md` (either standalone or as Section 1 at the top of the review artifact) so the human reviewer reads the unbroken prose before inspecting the shot table.**

---

## 5. Step 1D — Independent Adversarial Fact-Check Subagent Gate (Mandatory)

Script authors inevitably inherit framing bias from secondary articles, blog headlines, or surface-level release notes (for example, mistaking an automated packaging-script disclaimer on a pull request for an uncompiled proof, or overstating a partial theorem formalization as a full conjecture proof). Self-review by the drafting agent rarely catches these blind spots.

Immediately after writing `script.md` (and before voiceover synthesis):

1. **Spawn a Dedicated, Isolated Fact-Check Subagent**:
   - Launch a separate read-only subagent with **zero drafting history** and instruct it to act as an adversarial scientific/technical fact-checker.
2. **Audit Every Claim Against Primary Sources Only**:
   - **Numbers & Scale**: Exact page counts, file/line counts, dates, percentages, and benchmark metrics verified from raw files or official manifests.
   - **Attribution & History**: Exact inventors vs. subsequent contributors, institutions, and chronological order.
   - **Scope & Qualification**: Exact theorem statement proved vs. unformalized companion claims, build/CI metadata vs. packaging automation notes, and peer-review / independent-verification status.
   - Block Production Until `0` Factual Discrepancies Remain:
   - Require a structured `[PASS]` / `[FIX NEEDED]` table citing primary-source URLs or file lines.
   - Patch every `[FIX NEEDED]` item in `script.md` and `storyboard.md` before synthesizing audio or rendering frames.

---

## 6. Step 1E — 1:1 Five-Column Production Beat Table (`storyboard.md`)

Once `script.md` passes both the `1.0x` read-aloud check and the zero-context primary-source fact-check gate, expand it into a **5-column production beat table**:

| Time / Budget | Narration & Subtitle (`1:1` with `script.md`) | Visual & Eye-Guidance Motion | BGM | SFX |
|---|---|---|---|---|
| `0.0–3.4s` (`3.4s`) | `<Exact sentence 1 from script.md>` | `<Primary subject + exact focal highlight at @{anchor}; zero subtitle repetition>` | `Ambient stem enter (-18 dB)` | `Subtle tick on highlight` |
| `3.4–11.8s` (`8.4s`) | `<Exact sentence 2..3 from script.md>` | `<Shared-baseline A vs B; A stays on screen while cyan focus shifts to B>` | `Hold (ducked)` | `—` |

- **Verbatim Column Rule**: Reading the `Narration & Subtitle` column top-to-bottom **MUST** equal `script.md` 1:1 with zero omitted words or ad-hoc rewrites.
- **No Fixed-Interval Cutting**: Cut or shift focal highlights when the spoken referent changes (`@{anchor}`), never on mechanical N-second timers, and reserve `>= 1.0–2.0s` reading hold after final quantitative comparisons land.
