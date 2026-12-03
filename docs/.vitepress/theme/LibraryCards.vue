<script setup lang="ts">
import { withBase } from 'vitepress';
</script>

<template>
  <section class="holt-section">
    <div class="holt-section-eyebrow">ECOSYSTEM LIBRARIES</div>
    <h2 class="holt-section-title">Modular, zero-dependency TypeScript building blocks</h2>
    <p class="holt-section-sub">
      Extracted from production interactive 2D worlds and real-time voice platforms. Every library ships pure ESM,
      strict TypeScript declarations, and tree-shakeable subpaths with zero runtime dependencies.
    </p>

    <div class="holt-grid">
      <article class="holt-card">
        <div>
          <div class="holt-card-head">
            <span class="holt-card-name">@holtjs/stage2d</span>
            <span class="holt-pill">v0.2.2 · 45 kB gz</span>
          </div>
          <p class="holt-card-desc">
            Tracing-first WebGL2 / Canvas2D 2D game &amp; UI engine with GPU SDF panels, Sharp-Bilinear Pixel-AA,
            MTSDF icons, Flex/Wrap layout, damped springs, VirtualJoystick, SurfaceTree barriers, plus 6 zero-DOM game
            primitives.
          </p>
          <div class="holt-chips">
            <span class="holt-chip">WebGL2 + 2D</span>
            <span class="holt-chip">GPU SDF</span>
            <span class="holt-chip">SoA ECS</span>
            <span class="holt-chip">FlowField</span>
            <span class="holt-chip">Foley DSP</span>
            <span class="holt-chip">0 deps</span>
          </div>
        </div>
        <div class="holt-card-links">
          <a :href="withBase('/stage2d/')">Docs →</a>
          <a :href="withBase('/stage2d/showcase/index.html')" target="_self">Live Showcase</a>
          <a href="https://www.npmjs.com/package/@holtjs/stage2d" target="_blank" rel="noreferrer">npm ↗</a>
        </div>
      </article>

      <article class="holt-card">
        <div>
          <div class="holt-card-head">
            <span class="holt-card-name">@holtjs/live</span>
            <span class="holt-pill cyan">v0.1.3 · 25 subpaths</span>
          </div>
          <p class="holt-card-desc">
            Real-time voice &amp; media SDK covering browser voice rooms, web/desktop dictation with AudioWorklet,
            server voice permits, anti-howling co-location, WebGL2 camera effects, and multi-provider streaming bridges.
          </p>
          <div class="holt-chips">
            <span class="holt-chip">/client</span>
            <span class="holt-chip">/server</span>
            <span class="holt-chip">/dictation</span>
            <span class="holt-chip">/howl</span>
            <span class="holt-chip">/camera-fx</span>
            <span class="holt-chip">0 deps</span>
          </div>
        </div>
        <div class="holt-card-links">
          <a :href="withBase('/live/')">Docs →</a>
          <a href="https://www.npmjs.com/package/@holtjs/live" target="_blank" rel="noreferrer">npm ↗</a>
        </div>
      </article>

      <article class="holt-card">
        <div>
          <div class="holt-card-head">
            <span class="holt-card-name">AI Agent Kit</span>
            <span class="holt-pill">SKILL.md · llms.txt</span>
          </div>
          <p class="holt-card-desc">
            First-class agent ergonomics out of the box: verified installable Agent Skills, machine-readable
            <code>llms.txt</code>, and zero-PII <code>buildSceneDigest()</code> snapshots so coding agents can inspect
            canvas scenes without guessing.
          </p>
          <div class="holt-chips">
            <span class="holt-chip">npx skills add</span>
            <span class="holt-chip">llms.txt</span>
            <span class="holt-chip">SceneDigest</span>
            <span class="holt-chip">Zero PII</span>
          </div>
        </div>
        <div class="holt-card-links">
          <a :href="withBase('/agents/')">Agent Guide →</a>
          <a :href="withBase('/llms.txt')" target="_self">llms.txt</a>
          <a :href="withBase('/stage2d/SKILL.md')" target="_self">SKILL.md</a>
        </div>
      </article>
    </div>
  </section>
</template>
