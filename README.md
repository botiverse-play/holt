# Holt.js (`holt.js.org`)

[![@holtjs/stage2d](https://img.shields.io/npm/v/@holtjs/stage2d.svg?label=%40holtjs%2Fstage2d)](https://www.npmjs.com/package/@holtjs/stage2d)
[![@holtjs/live](https://img.shields.io/npm/v/@holtjs/live.svg?label=%40holtjs%2Flive)](https://www.npmjs.com/package/@holtjs/live)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)

Official public documentation hub, live WebGL2 showcase, and AI Agent Skills repository for the **Holt.js (`@holtjs/*`)** ecosystem.

- **Website**: https://holt.js.org (GitHub Pages: https://botiverse-play.github.io/holt/)
- **Machine-Readable Index**: [docs/public/llms.txt](docs/public/llms.txt)
- **AI Agent Skill (`npx skills add botiverse-play/holt`)**: [skills/stage2d/SKILL.md](skills/stage2d/SKILL.md)

## Published Packages

| Package | Version | Runtime Deps | Description |
|---|---:|:---:|---|
| [`@holtjs/stage2d`](https://www.npmjs.com/package/@holtjs/stage2d) | `0.2.2` | `0` | Tracing-first WebGL2 / Canvas2D 2D game & UI engine (12 tree-shakeable subpaths: GPU SDF, Pixel-AA, MTSDF, Flex/Wrap, Tween/Spring, VirtualJoystick, SurfaceTree, Tracing, SpatialHash, Hit, FlowField/A* Nav, Particles/Juice, Procedural Foley Audio, SoA ECS) |
| [`@holtjs/live`](https://www.npmjs.com/package/@holtjs/live) | `0.1.3` | `0` | Browser voice rooms (`/client`), web/desktop dictation (`/dictation`, `/dictation-worklet`), server voice permits (`/server`), anti-howling (`/howl`), WebGL2 camera effects (`/camera-fx`), and realtime provider bridges |

## Local Development

```bash
pnpm install
pnpm run docs:dev      # Syncs ESM demos from @holtjs/stage2d and starts VitePress dev server
pnpm run docs:build    # Builds production site into docs/.vitepress/dist/
pnpm run docs:preview  # Previews production build locally
```

## Contributing & Feedback

Documentation improvements, examples, bug reports, and feature ideas for `@holtjs/*` are welcome here — see [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md).

## License

Apache License 2.0 — see [LICENSE](LICENSE) and [NOTICE](NOTICE).
