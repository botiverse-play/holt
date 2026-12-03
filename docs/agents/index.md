# AI Agent Skills & `llms.txt`

Holt.js is designed from day one to be effortless for both human developers and AI coding agents (Claude Code, Codex, Cursor, Antigravity, Windsurf, OpenCode, and custom agent harnesses).

## Install the Official Agent Skill

Install the verified `@holtjs/stage2d` skill directly from this public repository:

```bash
npx skills add botiverse-play/holt
```

Or read the skill directly from your installed package — `@holtjs/stage2d@0.2.2+` bundles its Skill and `llms.txt` straight inside `node_modules/@holtjs/stage2d/`:

- `node_modules/@holtjs/stage2d/skills/stage2d/SKILL.md`
- `node_modules/@holtjs/stage2d/skills/stage2d/references/subpaths.md`
- `node_modules/@holtjs/stage2d/llms.txt`

## Direct Machine-Readable URLs on `holt.js.org`

Point any LLM crawler, MCP fetcher, or coding agent straight at:

- **Site Index**: <a href="/llms.txt" target="_self"><code>https://holt.js.org/llms.txt</code></a>
- **Stage2D Agent Skill**: <a href="/stage2d/SKILL.md" target="_self"><code>https://holt.js.org/stage2d/SKILL.md</code></a>
- **Verified 12-Subpath Symbol Reference**: <a href="/stage2d/subpaths.md" target="_self"><code>https://holt.js.org/stage2d/subpaths.md</code></a>

## Why Coding Agents Thrive on Stage2D

1. **Zero Hallucinated APIs**: Every symbol in `SKILL.md` and `references/subpaths.md` is verified verbatim against `src/*.ts`, and high-frequency pitfalls (like `FlowFieldGrid.sample()` returning world waypoints `[wx, wy] | null` or `sweptCircleHit()` taking displacement `(sx, sy)`) are documented upfront.
2. **Closed-Loop Canvas Inspection (`buildSceneDigest()`)**: Instead of guessing why a canvas UI button failed or a modal blocked clicks, agents call `buildSceneDigest(scene)` to read `clock.frameSeq`, `renderer.drawCalls`, `surfaces.topBarrier`, and sanitized node bounds with **zero PII**.
3. **Zero-DOM Headless Testing**: Agents can execute deterministic multi-tick simulations using `@holtjs/stage2d/{ecs,spatial,hit,nav,particles,audio}` directly in Node.js (`node --test`) in milliseconds without spinning up a browser.
