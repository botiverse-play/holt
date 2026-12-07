# AGENTS.md — `botiverse-play/holt` (`holt.js.org`)

Public documentation, live WebGL2 showcase, and AI Agent Skills hub for the `@holtjs/*` ecosystem.

## Architecture

- Built with **Astro + Starlight** (`astro.config.mjs`): bespoke interactive flagship homepage (`src/pages/index.astro`, `src/scripts/home-labs.ts`, `src/styles/home.css`) + Starlight documentation pages (`src/content/docs/`).
- Zero private-repository coupling: `scripts/build-demos.mjs` copies pure-ESM browser modules and `skills/stage/` directly from the public npm package `@holtjs/stage` in `node_modules/`.
- Interactive homepage labs run real `@holtjs/stage` WebGL2 (`SoaWorld` ECS, `SpatialHashGrid`, `FlowFieldGrid`, `ParticlePool`, `PanelObject` GPU SDF, `buildSceneDigest()` + `SurfaceTree`, and `@holtjs/stage/audio` procedural foley synthesis).
- Base path & custom domain: `astro.config.mjs` defines `BASE` (`'/holt'` for GitHub Pages preview; `'/'` with `public/CNAME = holt.js.org` once custom domain routing is enabled).

## Verification Gate

```bash
bun install
bun run build:bun    # Node fallback: pnpm install && pnpm run build
```

The showcase under `showcase/nightfall/` is built, baked and probed with Bun as well: `bun install`, `bun build.mjs`,
`bun tools/bake/run.mjs`, `bun tools/dbg/<name>-check.mjs` (each also runs under Node).

For visual or interactive changes, serve `dist/` in headless Chromium at 2× DPR (WebGL2) and verify zero console/page/HTTP errors across homepage interactive labs, Starlight docs, and standalone demos.
