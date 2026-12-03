# Contributing to Holt.js Docs (`botiverse-play/holt`)

Welcome! This repository hosts the public documentation website (`https://holt.js.org`), live `@holtjs/stage2d` demos, public issue tracker, and installable AI Agent Skills (`skills/stage2d/`) for the `@holtjs/*` family of zero-dependency TypeScript libraries.

## Local Setup

Requirements: Node.js `>= 22` and `pnpm@10.34.9`.

```bash
git clone https://github.com/botiverse-play/holt.git
cd holt
pnpm install
pnpm run docs:dev
```

Before opening a pull request, verify a clean production build:

```bash
pnpm run docs:build
```

Sign off your commits with `git commit -s` (`Signed-off-by: Your Name <you@example.com>`). See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md).
