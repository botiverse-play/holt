# Security Policy

## Supported Versions

Security fixes are released on the latest minor version of `@holtjs/stage2d` (`0.2.x`).

## Supply-Chain & Publishing Posture

- **Zero runtime dependencies**: `@holtjs/stage2d` has no runtime `dependencies`, eliminating transitive dependency attack surface.
- **OIDC Trusted Publishing**: All npm releases are published exclusively from protected `main` via GitHub Actions OpenID Connect (`.github/workflows/publish-npm.yml`) with `--ignore-scripts` and zero long-lived npm tokens.
- **Zero-PII Tracing**: `buildSceneDigest()` (`src/trace.ts`) intentionally emits only sanitized structural identifiers and numeric counters; it never reads arbitrary `TextObject.text` or user input.

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead:
1. Use GitHub's **Private Vulnerability Reporting** ("Security" tab -> "Report a vulnerability") on `botiverse-play/stage2d`, or
2. Email `security@botiverse.ai` with:
   - Affected `@holtjs/stage2d` version and subpath
   - Minimal reproduction steps or proof-of-concept
   - Impact assessment (e.g., XSS/DOM sink, WebGL shader DoS, prototype pollution, PII leak in `buildSceneDigest`)

We aim to acknowledge reports within **72 hours** and provide a coordinated remediation timeline once confirmed.
