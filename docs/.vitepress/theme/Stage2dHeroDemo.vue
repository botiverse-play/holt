<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { withBase } from 'vitepress';

const stageEl = ref<HTMLElement | null>(null);
const backendLabel = ref('WEBGL2');
const entityCount = ref(110);
const lastHits = ref(0);

let destroyFn: (() => void) | null = null;
let pulseFn: (() => void) | null = null;

function triggerPulse() {
  pulseFn?.();
}

onMounted(async () => {
  const el = stageEl.value;
  if (!el) return;

  const [core, ecs, hit, nav, particles] = await Promise.all([
    import('@holtjs/stage2d'),
    import('@holtjs/stage2d/ecs'),
    import('@holtjs/stage2d/hit'),
    import('@holtjs/stage2d/nav'),
    import('@holtjs/stage2d/particles'),
  ]);

  const { AUTO, Game, Scene, Scale, WEBGL } = core;
  const { SoaWorld, defineComponent, sortSlotsByDepth } = ecs;
  const { resolveCircleObstacles, knockbackDecay, stepKnockback } = hit;
  const { FlowFieldGrid, buildCircleObstacleGrid } = nav;
  const { ParticlePool, AmbientEmitterPool, JuiceController, drawParticlePool, PARTICLE_SPARKLE, PARTICLE_BUBBLE, FADE_PUNCH } = particles;

  const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
  const Vel = defineComponent('Vel', { vx: 'f32', vy: 'f32', kx: 'f32', ky: 'f32' });
  const Agent = defineComponent('Agent', { colorIdx: 'u8', radius: 'f32', flash: 'f32' });
  const COLORS = [0xffd866, 0x9be5aa, 0xffc2d1, 0x9bd7ff, 0xffe0a3];

  class HeroScene extends Scene {
    dpr = 1;
    vw = 480;
    vh = 340;
    world = new SoaWorld(160);
    pos = this.world.store(Pos);
    vel = this.world.store(Vel);
    agent = this.world.store(Agent);
    sortBuf = new Int32Array(160);
    obstacles: Array<{ x: number; y: number; r: number }> = [];
    flowField: InstanceType<typeof FlowFieldGrid> | null = null;
    beacon = { x: 240, y: 170 };
    lastCell = '';
    particles = new ParticlePool({ capacity: 200 });
    ambient = new AmbientEmitterPool(this.particles);
    juice = new JuiceController({ level: 2, shakePx: [0, 3, 6] });
    shockwaves: Array<{ x: number; y: number; r: number; maxR: number; alpha: number }> = [];
    flowOut: [number, number] = [0, 0];
    sepOut = { x: 0, y: 0 };
    tmp = { x: 0, y: 0 };
    gfx: ReturnType<Scene['add']['graphics']> | null = null;
    pGfx: ReturnType<Scene['add']['graphics']> | null = null;

    constructor() {
      super({ key: 'holt-hero' });
    }

    create() {
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      backendLabel.value = this.game.renderer?.type === WEBGL ? 'WEBGL2' : 'CANVAS2D';
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      this.vw = Math.max(300, Math.round(el.clientWidth || 480));
      this.vh = Math.max(240, Math.round(el.clientHeight || 340));
      this.game.scale.zoom = 1 / this.dpr;
      this.game.scale.resize(Math.round(this.vw * this.dpr), Math.round(this.vh * this.dpr));
      if (this.game.canvas) {
        this.game.canvas.style.width = `${this.vw}px`;
        this.game.canvas.style.height = `${this.vh}px`;
      }
      const cam = this.cameras.main;
      const ox = cam.width / 2;
      const oy = cam.height / 2;
      cam.setZoom(this.dpr);
      cam.setScroll(ox / this.dpr - ox, oy / this.dpr - oy);

      this.gfx = this.add.graphics();
      this.pGfx = this.add.graphics();

      const r = Math.max(22, Math.min(34, Math.min(this.vw, this.vh) * 0.095));
      this.obstacles = [
        { x: this.vw * 0.28, y: this.vh * 0.36, r },
        { x: this.vw * 0.72, y: this.vh * 0.34, r: r * 0.9 },
        { x: this.vw * 0.50, y: this.vh * 0.74, r: r * 0.96 },
      ];
      this.flowField = new FlowFieldGrid(
        buildCircleObstacleGrid(this.obstacles, {
          width: this.vw,
          height: this.vh,
          cellSize: 24,
          wallMargin: 10,
          obstacleMargin: 6,
        }),
      );
      this.setBeacon(this.vw * 0.52, this.vh * 0.45);

      this.ambient.setEmitters(
        this.obstacles.map((ob, idx) => ({
          id: `hero-island-${idx}`,
          kind: 'firefly',
          x: ob.x,
          y: ob.y,
          radius: ob.r + 16,
          rate: 2.5,
          color: idx % 2 === 0 ? 0xfff0a3 : 0xbef5ff,
        })),
      );

      for (let i = 0; i < 110; i++) {
        const e = this.world.spawn();
        const rad = 3.8 + (i % 3) * 0.75;
        this.tmp.x = 20 + Math.random() * (this.vw - 40);
        this.tmp.y = 24 + Math.random() * (this.vh - 48);
        resolveCircleObstacles(this.tmp, rad + 2, this.obstacles);
        this.world.add(e, Pos, { x: this.tmp.x, y: this.tmp.y, depth: this.tmp.y });
        this.world.add(e, Vel, { vx: (Math.random() - 0.5) * 35, vy: (Math.random() - 0.5) * 35, kx: 0, ky: 0 });
        this.world.add(e, Agent, { colorIdx: i % COLORS.length, radius: rad, flash: 0 });
      }
      entityCount.value = this.world.count;

      this.input.on('pointermove', (p: { x: number; y: number }) => {
        this.setBeacon(p.x / this.dpr, p.y / this.dpr);
      });
      this.input.on('pointerdown', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.setBeacon(x, y);
        this.shockwave(x, y);
      });
      pulseFn = () => this.shockwave(this.beacon.x, this.beacon.y);
    }

    setBeacon(x: number, y: number) {
      this.beacon.x = Math.max(18, Math.min(this.vw - 18, x));
      this.beacon.y = Math.max(22, Math.min(this.vh - 22, y));
      resolveCircleObstacles(this.beacon, 12, this.obstacles);
      if (!this.flowField) return;
      const cx = Math.floor(this.beacon.x / this.flowField.cellSize);
      const cy = Math.floor(this.beacon.y / this.flowField.cellSize);
      const key = `${cx},${cy}`;
      if (key !== this.lastCell) {
        this.lastCell = key;
        this.flowField.compute(0, this.beacon.x, this.beacon.y);
      }
    }

    shockwave(x: number, y: number) {
      const radius = 104;
      const rSq = radius * radius;
      let hits = 0;
      for (let s = 0; s < this.world.count; s++) {
        const dx = this.pos.x[s] - x;
        const dy = this.pos.y[s] - y;
        const dSq = dx * dx + dy * dy;
        if (dSq > rSq || dSq < 1e-4) continue;
        const d = Math.sqrt(dSq);
        const k = (1 - d / radius) * 340 + 95;
        this.vel.kx[s] += (dx / d) * k;
        this.vel.ky[s] += (dy / d) * k;
        this.agent.flash[s] = 1;
        hits++;
      }
      lastHits.value = hits;
      this.shockwaves.push({ x, y, r: 8, maxR: radius, alpha: 1 });
      this.particles.burst(x, y, {
        count: 22,
        speed: 150,
        color: 0xffd866,
        color2: 0xfff8e7,
        size: 2.6,
        life: 0.4,
        shape: PARTICLE_SPARKLE,
        fade: FADE_PUNCH,
      });
      this.particles.burst(x, y, {
        count: 8,
        speed: 85,
        color: 0xb7ecff,
        size: 3.4,
        life: 0.46,
        shape: PARTICLE_BUBBLE,
      });
      this.juice.hitstop(22, this.clock.simTimeMs, 140);
      this.juice.shake(0.55);
    }

    update(_t: number, deltaMs: number) {
      const nowMs = this.clock.simTimeMs;
      const dt = Math.min(0.05, this.juice.tick(deltaMs, nowMs));
      const n = this.world.count;

      if (dt > 0 && n > 0 && this.flowField) {
        const grid = this.world.syncSpatial(this.pos.x, this.pos.y, {
          originX: 0,
          originY: 0,
          width: this.vw,
          height: this.vh,
          cellSize: 24,
        });
        const decay = knockbackDecay(dt, 0.14);
        for (let s = 0; s < n; s++) {
          let x = this.pos.x[s];
          let y = this.pos.y[s];
          let vx = this.vel.vx[s];
          let vy = this.vel.vy[s];
          const rad = this.agent.radius[s];

          const wp = this.flowField.sample(0, x, y, this.beacon.x, this.beacon.y, undefined, { out: this.flowOut });
          const dgx = (wp ? wp[0] : this.beacon.x) - x;
          const dgy = (wp ? wp[1] : this.beacon.y) - y;
          const dg = Math.hypot(dgx, dgy);
          if (dg > 5) {
            const pull = wp ? 1 : Math.min(1, dg / 42);
            vx += (dgx / dg) * 240 * pull * dt;
            vy += (dgy / dg) * 240 * pull * dt;
          }

          this.sepOut.x = 0;
          this.sepOut.y = 0;
          grid.accumulateSeparation(s, x, y, rad * 2.9, this.pos.x, this.pos.y, this.sepOut);
          vx = (vx + this.sepOut.x * 260 * dt) * Math.exp(-3.1 * dt);
          vy = (vy + this.sepOut.y * 260 * dt) * Math.exp(-3.1 * dt);

          this.tmp.x = this.vel.kx[s];
          this.tmp.y = this.vel.ky[s];
          if (stepKnockback(this.tmp, decay, 4)) {
            this.vel.kx[s] = this.tmp.x;
            this.vel.ky[s] = this.tmp.y;
          } else {
            this.vel.kx[s] = 0;
            this.vel.ky[s] = 0;
          }

          this.tmp.x = x + (vx + this.vel.kx[s]) * dt;
          this.tmp.y = y + (vy + this.vel.ky[s]) * dt;
          resolveCircleObstacles(this.tmp, rad, this.obstacles);
          this.pos.x[s] = Math.max(10 + rad, Math.min(this.vw - 10 - rad, this.tmp.x));
          this.pos.y[s] = Math.max(10 + rad, Math.min(this.vh - 10 - rad, this.tmp.y));
          this.pos.depth[s] = this.pos.y[s];
          this.vel.vx[s] = vx;
          this.vel.vy[s] = vy;
          if (this.agent.flash[s] > 0) this.agent.flash[s] = Math.max(0, this.agent.flash[s] - dt * 3.4);
        }
      }

      const pDt = dt > 0 ? dt : deltaMs / 1000;
      this.ambient.step(pDt, nowMs, { x: 0, y: 0, right: this.vw, bottom: this.vh }, { coordScale: 1 });
      this.particles.step(pDt, nowMs);

      const g = this.gfx;
      if (!g || !this.pGfx) return;
      const ox = this.juice.ox;
      const oy = this.juice.oy;
      g.clear();

      if (this.flowField) {
        const cs = this.flowField.cellSize;
        g.lineStyle(1, 0xfff8e7, 0.05);
        for (let gx = cs; gx < this.vw; gx += cs) g.lineBetween(gx + ox, oy, gx + ox, this.vh + oy);
        for (let gy = cs; gy < this.vh; gy += cs) g.lineBetween(ox, gy + oy, this.vw + ox, gy + oy);

        for (let cy = 0; cy < this.flowField.rows; cy++) {
          for (let cx = 0; cx < this.flowField.cols; cx++) {
            const idx = cy * this.flowField.cols + cx;
            if (!this.flowField.free[idx]) continue;
            const wx = (cx + 0.5) * cs;
            const wy = (cy + 0.5) * cs;
            const wp = this.flowField.sample(0, wx, wy, this.beacon.x, this.beacon.y, undefined, { out: this.flowOut });
            if (!wp) continue;
            const dx = wp[0] - wx;
            const dy = wp[1] - wy;
            const len = Math.hypot(dx, dy);
            if (len < 10) continue;
            g.lineStyle(1.2, 0x9be5ff, 0.36);
            g.lineBetween(wx + ox, wy + oy, wx + (dx / len) * 6.5 + ox, wy + (dy / len) * 6.5 + oy);
          }
        }
      }

      for (const ob of this.obstacles) {
        g.fillStyle(0x113d59, 0.45).fillCircle(ob.x + ox, ob.y + 3.5 + oy, ob.r + 5);
        g.fillStyle(0x7fd4e8, 0.28).fillCircle(ob.x + ox, ob.y + oy, ob.r + 3);
        g.fillStyle(0xf1d7a4, 1).fillCircle(ob.x + ox, ob.y + oy, ob.r);
        g.fillStyle(0x7cc47f, 1).fillCircle(ob.x + ox, ob.y - 1.5 + oy, ob.r * 0.72);
        g.lineStyle(1.8, 0x2c241d, 0.72).strokeCircle(ob.x + ox, ob.y + oy, ob.r);
      }

      const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.006);
      g.lineStyle(1.8, 0xffd866, 0.45 + pulse * 0.45).strokeCircle(this.beacon.x + ox, this.beacon.y + oy, 10 + pulse * 6);
      g.fillStyle(0xffd866, 0.95).fillCircle(this.beacon.x + ox, this.beacon.y + oy, 4);

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r += pDt * 360;
        sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
        if (sw.alpha <= 0) {
          this.shockwaves.splice(i, 1);
          continue;
        }
        g.lineStyle(2.5, 0xffefb3, sw.alpha * 0.9).strokeCircle(sw.x + ox, sw.y + oy, sw.r);
      }

      for (let s = 0; s < n; s++) this.sortBuf[s] = s;
      sortSlotsByDepth(this.sortBuf, n, this.pos.depth);
      for (let i = 0; i < n; i++) {
        const s = this.sortBuf[i];
        const ax = this.pos.x[s] + ox;
        const ay = this.pos.y[s] + oy;
        const rad = this.agent.radius[s];
        const col = this.agent.flash[s] > 0.1 ? 0xffffff : COLORS[this.agent.colorIdx[s]];
        g.fillStyle(0x0f2d42, 0.35).fillEllipse(ax, ay + rad * 0.75, rad * 2.1, rad * 0.95);
        g.fillStyle(col, 1).fillCircle(ax, ay, rad);
        g.lineStyle(1.1, 0x241d17, 0.85).strokeCircle(ax, ay, rad);
      }

      this.pGfx.clear().setPosition(ox, oy);
      drawParticlePool(this.pGfx, this.particles);
    }
  }

  const initW = Math.max(300, Math.round(el.clientWidth || 480));
  const initH = Math.max(240, Math.round(el.clientHeight || 340));
  const initDpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const game = new Game({
    type: AUTO,
    parent: el,
    width: Math.round(initW * initDpr),
    height: Math.round(initH * initDpr),
    zoom: 1 / initDpr,
    backgroundColor: '#1f648f',
    scale: { mode: Scale.NONE },
    scene: [HeroScene],
  });

  destroyFn = () => {
    pulseFn = null;
    game.destroy(true);
  };
});

onBeforeUnmount(() => {
  destroyFn?.();
  destroyFn = null;
});
</script>

<template>
  <div class="hero-demo-frame">
    <div class="hero-demo-topbar">
      <div class="hero-demo-badges">
        <span class="dot" />
        <span class="mono">@holtjs/stage2d@0.2.2</span>
        <span class="pill">{{ backendLabel }}</span>
        <span class="pill">{{ entityCount }} ECS</span>
      </div>
      <button type="button" class="pulse-btn" @click="triggerPulse">
        Shockwave
      </button>
    </div>
    <div ref="stageEl" class="hero-demo-canvas" />
    <div class="hero-demo-foot">
      <span>Move cursor to steer via FlowField · Click to pulse{{ lastHits ? ` (${lastHits} hit)` : '' }}</span>
      <a :href="withBase('/stage2d/showcase/index.html')" target="_self">Full Lab →</a>
    </div>
  </div>
</template>

<style scoped>
.hero-demo-frame {
  width: 100%;
  max-width: 520px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(255, 248, 231, 0.16);
  background: #131b23;
  box-shadow: 0 18px 48px rgba(7, 14, 24, 0.34);
}

.hero-demo-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  background: #111922;
  border-bottom: 1px solid rgba(255, 248, 231, 0.1);
}

.hero-demo-badges {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  color: #f6efe2;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #9be5aa;
  flex-shrink: 0;
}

.mono {
  font: 700 12px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace;
  color: #ffd866;
  white-space: nowrap;
}

.pill {
  padding: 2px 7px;
  border-radius: 999px;
  font: 600 10px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace;
  background: rgba(255, 248, 231, 0.08);
  border: 1px solid rgba(255, 248, 231, 0.12);
  color: #d6e4f0;
  white-space: nowrap;
}

.pulse-btn {
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 216, 102, 0.55);
  background: #ffd866;
  color: #1c1813;
  font: 700 11px/1.2 system-ui, sans-serif;
  cursor: pointer;
  white-space: nowrap;
}

.pulse-btn:hover {
  filter: brightness(1.06);
}

.hero-demo-canvas {
  width: 100%;
  height: 312px;
  position: relative;
  cursor: crosshair;
  touch-action: none;
}

.hero-demo-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  background: #111922;
  border-top: 1px solid rgba(255, 248, 231, 0.1);
  font: 500 11.5px/1.3 system-ui, sans-serif;
  color: #9db6cb;
}

.hero-demo-foot a {
  color: #ffd866;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.hero-demo-foot a:hover {
  text-decoration: underline;
}
</style>
