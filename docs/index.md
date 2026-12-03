---
layout: home
title: Holt.js
titleTemplate: Zero-Dependency 2D Game, Canvas UI & Live Voice Building Blocks

hero:
  name: Holt.js
  text: Modular JS engines for interactive worlds
  tagline: Zero-dependency, tree-shakeable TypeScript libraries for WebGL2 / Canvas2D games, deterministic simulation, tracing-first canvas UI, and real-time voice.
  actions:
    - theme: brand
      text: Explore Stage2D →
      link: /stage2d/
    - theme: alt
      text: Open Live WebGL2 Lab
      link: /stage2d/showcase/index.html
      target: _self
    - theme: alt
      text: AI Agent Skills
      link: /agents/

features:
  - icon: ⚡
    title: Zero Runtime Dependencies
    details: Pure ESM TypeScript with sideEffects false. Core @holtjs/stage2d ships in 44.7 kB gzipped; individual subpaths like /hit or /spatial are 1.1–4.4 kB gzipped.
  - icon: 🎨
    title: WebGL2 First, Canvas2D Parity
    details: Analytic GPU SDF rounded panels (zero texture baking), Sharp-Bilinear Pixel-AA for crisp pixel art, MTSDF vector icons, and an isomorphic Canvas2D fallback.
  - icon: 🧭
    title: First-Party 2D Game Primitives
    details: Zero-GC SoA ECS, CSR SpatialHashGrid, FlowFieldGrid & A* navigation, IEEE-754 swept hit detection, ParticlePool & JuiceController, and procedural WebAudio foley.
  - icon: 🛡️
    title: Godot-Inspired SurfaceTree
    details: Unified visual stacking and input barrier tree (modal/fullscreen barriers, Escape cancellation, Focus routing, and monotonic DOM z-index projection).
  - icon: 🔍
    title: Tracing-First & Zero PII
    details: Built-in EngineClock frame numbers and privacy-safe buildSceneDigest() snapshots give humans and AI agents complete structural visibility into canvas scenes.
  - icon: 🤖
    title: Built for Humans & AI Agents
    details: Ships installable Agent Skills (SKILL.md), verified subpath references, and machine-readable llms.txt directly inside both npm packages and holt.js.org.
---

<LibraryCards />

<section class="holt-section">
  <div class="holt-section-eyebrow">QUICK START</div>
  <h2 class="holt-section-title">Install in seconds, import only what you use</h2>
  <p class="holt-section-sub">
    Every <code>@holtjs/*</code> package is pure ESM with strict TypeScript declarations and zero runtime dependencies.
  </p>

::: code-group

```bash [pnpm]
pnpm add @holtjs/stage2d
```

```bash [npm]
npm install @holtjs/stage2d
```

```bash [bun]
bun add @holtjs/stage2d
```

```bash [AI Agent Skill]
npx skills add botiverse-play/holt
```

:::

</section>
