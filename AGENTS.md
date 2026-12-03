# AGENTS.md — `botiverse-play/holt` (`holt.js.org`)

Public documentation, live WebGL2 showcase, and AI Agent Skills hub for the `@holtjs/*` ecosystem.

## Architecture

- Built with **VitePress** (`docs/.vitepress/config.mts`, `base: '/'` for `holt.js.org`).
- Zero private-repository coupling: `scripts/build-demos.mjs` copies pure-ESM browser modules and `skills/stage2d/` directly from the public npm package `@holtjs/stage2d` in `node_modules/`.
- Live homepage hero (`docs/.vitepress/theme/Stage2dHeroDemo.vue`) runs real WebGL2 `@holtjs/stage2d` ECS + FlowField + SpatialHash + Particles inside `onMounted()` (100% SSR-safe) and disposes cleanly in `onBeforeUnmount()`.
- `docs/public/CNAME` contains `holt.js.org` for GitHub Pages + `js.org` DNS routing.

## Verification Gate

```bash
pnpm install
pnpm run docs:build
```

For visual or interactive changes, preview `docs/.vitepress/dist/` in headless Chromium at 2× DPR (WebGL2) and verify zero console/page errors.
