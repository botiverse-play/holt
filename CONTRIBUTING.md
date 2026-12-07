# Contributing to Holt.js Docs (`botiverse-play/holt`)

Welcome! This repository hosts the public documentation website (`https://holt.js.org`), live `@holtjs/stage` demos, public issue tracker, and installable AI Agent Skills (`skills/stage/`) for the `@holtjs/*` family of zero-dependency TypeScript libraries.

## Local Setup

Requirements: [Bun](https://bun.sh) `>= 1.4` (what the deploy builds with). Node.js `>= 22` and `pnpm@10.34.9` are the fallback.

```bash
git clone https://github.com/botiverse-play/holt.git
cd holt
bun install
bun run dev:bun
```

Before opening a pull request, verify a clean production build — the same one the deploy runs:

```bash
bun run build:bun
```

Without Bun: `pnpm install`, `pnpm run dev`, `pnpm run build` run the same steps under Node.

Sign off your commits with `git commit -s` (`Signed-off-by: Your Name <you@example.com>`). See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md).
