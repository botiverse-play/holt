---
title: AI Agent Skills & llms.txt
description: Install verified Stage2D Agent Skills, read machine-readable llms.txt, and debug canvas scenes closed-loop with zero-PII buildSceneDigest().
---

Holt.js is designed from day one to be effortless for both human developers and AI coding agents (Claude Code, Codex, Cursor, Antigravity, Windsurf, OpenCode, and custom harnesses).

## Install the Official Agent Skill

Install the verified `@holtjs/stage2d` skill directly from this public repository:

```bash
npx skills add botiverse-play/holt
```

Or read the skill directly from your installed npm package — `@holtjs/stage2d@0.2.2+` bundles its Skill and `llms.txt` inside `node_modules/@holtjs/stage2d/`:

- `node_modules/@holtjs/stage2d/skills/stage2d/SKILL.md`
- `node_modules/@holtjs/stage2d/skills/stage2d/references/subpaths.md`
- `node_modules/@holtjs/stage2d/llms.txt`

## Direct Machine-Readable Endpoints

- **Site Index**: <a href="../llms.txt"><code>llms.txt</code></a>
- **Stage2D Agent Skill**: <a href="../stage2d/SKILL.md"><code>stage2d/SKILL.md</code></a>
- **Verified 12-Subpath Symbol Reference**: <a href="../stage2d/subpaths.md"><code>stage2d/subpaths.md</code></a>

## Why Coding Agents Thrive on Stage2D

1. **Zero Hallucinated APIs**: Every symbol in `SKILL.md` and `references/subpaths.md` is verified verbatim against `src/*.ts`, and common pitfalls (`FlowFieldGrid.sample()` returning world waypoints `[wx, wy] | null`, `sweptCircleHit()` taking displacement `(sx, sy)`) are called out explicitly.
2. **Closed-Loop Canvas Inspection (`buildSceneDigest()`)**: Agents inspect `clock.frameSeq`, `renderer.drawCalls`, `surfaces.topBarrier`, and sanitized node bounds with **zero PII** instead of guessing blind.
3. **Zero-DOM Headless Testing**: Agents run deterministic multi-tick simulations using `@holtjs/stage2d/{ecs,spatial,hit,nav,particles,audio}` directly in Node.js (`node --test`) in milliseconds without spinning up a browser.
