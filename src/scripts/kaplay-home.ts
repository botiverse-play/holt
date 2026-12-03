// color-check: ok
import {
  AUTO,
  FilterMode,
  Game,
  Scene,
  WEBGL,
  type BlitterObject,
  type Bob,
  type Container,
  type Graphics,
  type ImageObject,
  type PanelObject,
  type TextObject,
} from '@holtjs/stage2d';
import { SoaWorld, defineComponent, sortSlotsByDepth } from '@holtjs/stage2d/ecs';
import { SpatialHashGrid } from '@holtjs/stage2d/spatial';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage2d/nav';
import { resolveCircleObstacles, knockbackDecay, stepKnockback } from '@holtjs/stage2d/hit';
import {
  ParticlePool,
  JuiceController,
  drawParticlePool,
  PARTICLE_SPARKLE,
  PARTICLE_BUBBLE,
} from '@holtjs/stage2d/particles';
import { buildSceneDigest } from '@holtjs/stage2d/trace';
import { createSurfaceTree, computeSurfaceDomZ } from '@holtjs/stage2d/surfaces';
import {
  bakeKaplayPixelSheet,
  initCopyButtons,
  playPcm,
  synthSplashAndChime,
} from './shared-labs';

const Pos = defineComponent('KpStagePos', { x: 'f32', y: 'f32', depth: 'f32' });
const Vel = defineComponent('KpStageVel', { vx: 'f32', vy: 'f32' });
const Knock = defineComponent('KpStageKnock', { kx: 'f32', ky: 'f32' });

export function initKaplayHome(): void {
  initCopyButtons();
  initMascotStickerBoop();
  const playground = initStickyCodePlayground();
  (window as unknown as Record<string, unknown>).__holtKaplayHome = playground;
}

function initMascotStickerBoop(): void {
  const card = document.getElementById('kp-mascot-card');
  const art = document.getElementById('kp-mascot-svg');
  const counterEl = document.getElementById('kp-boop-pill');
  if (!card || !art) return;

  const { coin, chime } = synthSplashAndChime();
  let boops = 0;

  card.addEventListener('click', () => {
    boops++;
    art.classList.remove('is-booped');
    void art.offsetWidth;
    art.classList.add('is-booped');
    if (counterEl) {
      counterEl.textContent = `Boops: ${boops} · Click HOLT otter!`;
    }
    playPcm(boops % 3 === 0 ? chime : coin, 0, 0.22);
  });
}

function initStickyCodePlayground() {
  const hostEl = document.getElementById('kp-sticky-stage');
  if (!hostEl) return null;

  const stepCards = Array.from(document.querySelectorAll<HTMLElement>('[data-kp-step]'));
  const windowTitle = document.getElementById('kp-win-title');
  const sfxBtn = document.getElementById('kp-win-sfx') as HTMLButtonElement | null;

  let activeStep = 0;
  let sfxEnabled = false;
  const { splash, coin, chime } = synthSplashAndChime();

  const surfaces = createSurfaceTree();
  surfaces.register({ id: 'kp.playground.world', band: 'world', scope: 'map', barrier: 'none' });
  surfaces.register({ id: 'kp.playground.dialog', band: 'hud', scope: 'map', barrier: 'none' });

  const stepTitles = [
    'step 1 · Start stage (click to hop!)',
    'step 2 · Add SoA crowd & FlowField',
    'step 3 · Retro pixelStep SDF dialog & shake',
    'step 4 · Zero-PII SceneDigest & 60fps clock',
  ];

  class StickyPlaygroundScene extends Scene {
    dpr = 1;
    vw = 480;
    vh = 410;
    texReady = false;

    root: Container | null = null;
    bgGfx!: Graphics;
    blitter!: BlitterObject;
    bobs: Bob[] = [];
    heroOtter!: ImageObject;
    treatSprite!: ImageObject;
    dialogGroup!: Container;
    dialogPanel!: PanelObject;
    dialogText!: TextObject;
    traceGroup!: Container;
    tracePanel!: PanelObject;
    traceText!: TextObject;
    particleGfx!: Graphics;

    heroBaseY = 205;
    heroHopV = 0;
    heroHopOffset = 0;
    score = 100;
    traceAccum = 0;

    world = new SoaWorld(80);
    pos = this.world.store(Pos);
    vel = this.world.store(Vel);
    knock = this.world.store(Knock);
    sortBuf = new Int32Array(80);

    islets: Array<{ x: number; y: number; r: number }> = [];
    spatial: SpatialHashGrid | null = null;
    flowField: FlowFieldGrid | null = null;
    goal = { x: 240, y: 190 };
    lastGoalKey = '';
    tmpPos = { x: 0, y: 0 };
    tmpKb = { x: 0, y: 0 };
    sepOut = { x: 0, y: 0 };
    flowWp: [number, number] = [0, 0];

    particles = new ParticlePool({ capacity: 240 });
    juice = new JuiceController();

    create(): void {
      if (!this.texReady) {
        const { canvas, frameSize } = bakeKaplayPixelSheet(document);
        const tex = this.textures.addSpriteSheet('kp-play', canvas, {
          frameWidth: frameSize,
          frameHeight: frameSize,
        });
        tex?.source[0]?.setFilter(FilterMode.NEAREST);
        this.texReady = true;
      }

      this.applyDprCamera();
      this.rebuild();
      this.applyStepState(activeStep, false);

      this.input.on('pointerdown', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.onStageClick(x, y);
      });

      const ro = new ResizeObserver(() => {
        const nextW = Math.max(280, Math.round(hostEl.clientWidth || 480));
        const nextH = Math.max(300, Math.round(hostEl.clientHeight || 410));
        if (Math.abs(nextW - this.vw) >= 8 || Math.abs(nextH - this.vh) >= 8) {
          this.applyDprCamera();
          this.rebuild();
          this.applyStepState(activeStep, false);
        }
      });
      ro.observe(hostEl);
    }

    applyDprCamera(): void {
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      const vw = Math.max(280, Math.round(hostEl.clientWidth || 480));
      const vh = Math.max(300, Math.round(hostEl.clientHeight || 410));
      this.vw = vw;
      this.vh = vh;
      this.game.scale.zoom = 1 / this.dpr;
      this.game.scale.resize(Math.round(vw * this.dpr), Math.round(vh * this.dpr));
      if (this.game.canvas) {
        this.game.canvas.style.width = `${vw}px`;
        this.game.canvas.style.height = `${vh}px`;
      }
      const cam = this.cameras.main;
      const ox = cam.width / 2;
      const oy = cam.height / 2;
      cam.setZoom(this.dpr);
      cam.setScroll(ox / this.dpr - ox, oy / this.dpr - oy);
    }

    rebuild(): void {
      if (this.root) {
        this.root.destroy(true);
        this.root = null;
      }
      this.bobs = [];

      const vw = this.vw;
      const vh = this.vh;
      this.heroBaseY = Math.round(vh * 0.45);
      this.root = this.add.container(0, 0);

      this.bgGfx = this.add.graphics();
      this.blitter = this.add.blitter(0, 0, 'kp-play');
      this.treatSprite = this.add.image(Math.round(vw * 0.72), Math.round(vh * 0.36), 'kp-play', 2);
      this.treatSprite.setScale(0.85);
      this.treatSprite.trackId = 'kp.golden-shell';
      this.treatSprite.role = 'img';

      this.heroOtter = this.add.image(Math.round(vw * 0.5), this.heroBaseY, 'kp-play', 0);
      this.heroOtter.setScale(1.45);
      this.heroOtter.trackId = 'kp.hero-otter';
      this.heroOtter.role = 'img';
      this.heroOtter.alt = 'Player sea otter';
      this.heroOtter.surface = 'kp.playground.world';

      // Step 3: Retro pixelStep SDF Dialogue Box
      const dw = Math.min(390, vw - 36);
      const dh = 76;
      this.dialogGroup = this.add.container(Math.round(vw / 2), vh - 56);
      this.dialogPanel = this.add.panel(-dw / 2, -dh / 2, dw, dh, {
        fillColor: 0x171a22,
        fillAlpha: 0.96,
        borderColor: 0xb5e853,
        borderWidth: 3,
        radius: 12,
        pixelStep: 2,
      });
      this.dialogPanel.trackId = 'kp.retro-dialog';
      this.dialogPanel.role = 'status';
      this.dialogPanel.surface = 'kp.playground.dialog';

      this.dialogText = this.add.text(
        -dw / 2 + 16,
        -dh / 2 + 15,
        'OTTER: Found a Golden Shell! (+100)\npixelStep: 2px · 1 GPU SDF draw · 0 PNGs',
        {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '12px',
          color: '#f8fafc',
          lineSpacing: 5,
          resolution: this.dpr,
        },
      );
      this.dialogText.trackId = 'kp.retro-dialog.text';
      this.dialogGroup.add([this.dialogPanel, this.dialogText]);

      // Step 4: Live Zero-PII SceneDigest HUD Overlay
      const tw = Math.min(390, vw - 36);
      const th = 104;
      this.traceGroup = this.add.container(Math.round(vw / 2), 68);
      this.tracePanel = this.add.panel(-tw / 2, -th / 2, tw, th, {
        fillColor: 0x13161e,
        fillAlpha: 0.94,
        borderColor: 0xc084fc,
        borderWidth: 2,
        radius: 12,
      });
      this.tracePanel.trackId = 'kp.trace-hud';
      this.tracePanel.role = 'region';

      this.traceText = this.add.text(-tw / 2 + 14, -th / 2 + 12, '', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '11px',
        color: '#e9d5ff',
        lineSpacing: 4,
        resolution: this.dpr,
      });
      this.traceGroup.add([this.tracePanel, this.traceText]);

      this.particleGfx = this.add.graphics();
      this.root.add([
        this.bgGfx,
        this.blitter,
        this.treatSprite,
        this.heroOtter,
        this.dialogGroup,
        this.traceGroup,
        this.particleGfx,
      ]);

      this.islets = [
        { x: vw * 0.24, y: vh * 0.34, r: 26 },
        { x: vw * 0.76, y: vh * 0.56, r: 28 },
      ];
      this.spatial = new SpatialHashGrid({ width: vw, height: vh, cellSize: 24, maxItems: 80 });
      const baked = buildCircleObstacleGrid(this.islets, {
        width: vw,
        height: vh,
        cellSize: 24,
        wallMargin: 14,
        obstacleMargin: 8,
      });
      this.flowField = new FlowFieldGrid(baked);

      while (this.world.count < 32) {
        const e = this.world.spawn();
        this.tmpPos.x = 30 + Math.random() * (vw - 60);
        this.tmpPos.y = 40 + Math.random() * (vh - 100);
        resolveCircleObstacles(this.tmpPos, 16, this.islets);
        this.world.add(e, Pos, { x: this.tmpPos.x, y: this.tmpPos.y, depth: this.tmpPos.y });
        this.world.add(e, Vel, { vx: 0, vy: 0 });
        this.world.add(e, Knock, { kx: 0, ky: 0 });
      }
      this.pos = this.world.store(Pos);
      this.vel = this.world.store(Vel);
      this.knock = this.world.store(Knock);

      for (let i = 0; i < 32; i++) {
        this.bobs.push(this.blitter.create(0, 0, i % 2));
      }
      this.setGoal(vw * 0.72, vh * 0.36);
    }

    setGoal(x: number, y: number): void {
      this.goal.x = Math.max(28, Math.min(this.vw - 28, x));
      this.goal.y = Math.max(36, Math.min(this.vh - 96, y));
      resolveCircleObstacles(this.goal, 18, this.islets);
      if (this.treatSprite) {
        this.treatSprite.x = this.goal.x;
        this.treatSprite.y = this.goal.y;
      }
      if (!this.flowField) return;
      const key = `${Math.floor(this.goal.x / 24)},${Math.floor(this.goal.y / 24)}`;
      if (key !== this.lastGoalKey) {
        this.lastGoalKey = key;
        this.flowField.compute(0, this.goal.x, this.goal.y);
      }
    }

    applyStepState(step: number, animate: boolean): void {
      if (!this.root) return;
      this.blitter.visible = step >= 1;
      this.treatSprite.visible = step >= 1;
      this.dialogGroup.visible = step >= 2;
      this.traceGroup.visible = step >= 3;
      this.heroOtter.setScale(step === 0 ? 1.65 : 1.22);

      if (animate) {
        this.heroHopV = -230;
        this.particles.burst(this.heroOtter.x, this.heroOtter.y, {
          count: 22,
          speed: 155,
          color: 0xb5e853,
          color2: 0xfde047,
          size: 3.8,
          life: 0.48,
          shape: PARTICLE_SPARKLE,
        });
        if (step >= 2) {
          this.tweens.spring({
            from: 0.84,
            to: 1,
            velocity: 2.6,
            stiffness: 330,
            damping: 14,
            onUpdate: (v) => this.dialogGroup.setScale(v),
          });
          this.juice.shake(0.3);
        }
        if (step >= 3) {
          this.tweens.spring({
            from: 0.86,
            to: 1,
            velocity: 2.2,
            stiffness: 320,
            damping: 16,
            onUpdate: (v) => this.traceGroup.setScale(v),
          });
        }
        if (sfxEnabled) {
          playPcm(step >= 2 ? chime : coin, 0, 0.24);
        }
      }
    }

    onStageClick(x: number, y: number): void {
      this.heroHopV = -260;
      this.score += 100;
      if (activeStep >= 1) {
        this.setGoal(x, y);
      }
      if (this.dialogText) {
        this.dialogText.setText(
          `OTTER: Collected Shell! Score: ${this.score}\npixelStep: 2px · 1 GPU SDF draw · 0 PNGs`,
        );
      }
      this.particles.burst(x, y, {
        count: 24,
        speed: 170,
        color: 0xfde047,
        color2: 0xf472b6,
        size: 4,
        life: 0.5,
        shape: PARTICLE_SPARKLE,
      });
      this.particles.burst(x, y, {
        count: 10,
        speed: 85,
        color: 0x38bdf8,
        size: 4.5,
        life: 0.52,
        shape: PARTICLE_BUBBLE,
      });
      this.juice.shake(0.32);
      if (sfxEnabled) {
        playPcm(splash, (x / Math.max(1, this.vw) - 0.5) * 1.1, 0.26);
      }
    }

    update(timeMs: number, deltaMs: number): void {
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      const t = timeMs * 0.001;

      // Hop physics on hero otter
      this.heroHopV += 680 * dt;
      this.heroHopOffset += this.heroHopV * dt;
      if (this.heroHopOffset > 0) {
        this.heroHopOffset = 0;
        this.heroHopV = 0;
      }
      this.heroOtter.y = this.heroBaseY + Math.sin(t * 3.4) * 5 + this.heroHopOffset;
      this.heroOtter.rotation = Math.sin(t * 2.6) * 0.07;

      if (activeStep >= 1) {
        const n = this.world.count;
        this.spatial?.rebuild(n, this.pos.x, this.pos.y);
        const decay = knockbackDecay(dt);
        for (let s = 0; s < n; s++) {
          let px = this.pos.x[s];
          let py = this.pos.y[s];
          let vx = this.vel.vx[s];
          let vy = this.vel.vy[s];
          let dx = 0;
          let dy = 0;
          const wp = this.flowField?.sample(0, px, py, this.goal.x, this.goal.y, undefined, {
            out: this.flowWp,
          });
          if (wp) {
            const rx = wp[0] - px;
            const ry = wp[1] - py;
            const d = Math.hypot(rx, ry) || 1;
            dx = rx / d;
            dy = ry / d;
          }
          const gd = Math.hypot(this.goal.x - px, this.goal.y - py);
          if (gd < 42 && gd > 1) {
            dx = -(this.goal.y - py) / gd;
            dy = (this.goal.x - px) / gd;
          }
          if (this.spatial) {
            this.spatial.accumulateSeparation(s, px, py, 22, this.pos.x, this.pos.y, this.sepOut, 1);
            dx += this.sepOut.x * 2.0;
            dy += this.sepOut.y * 2.0;
          }
          vx += (dx * 105 - vx) * Math.min(1, dt * 4.2);
          vy += (dy * 105 - vy) * Math.min(1, dt * 4.2);
          this.tmpKb.x = this.knock.kx[s];
          this.tmpKb.y = this.knock.ky[s];
          stepKnockback(this.tmpKb, decay);
          this.knock.kx[s] = this.tmpKb.x;
          this.knock.ky[s] = this.tmpKb.y;
          px += (vx + this.tmpKb.x) * dt;
          py += (vy + this.tmpKb.y) * dt;
          this.tmpPos.x = px;
          this.tmpPos.y = py;
          resolveCircleObstacles(this.tmpPos, 15, this.islets);
          this.pos.x[s] = Math.max(20, Math.min(this.vw - 20, this.tmpPos.x));
          this.pos.y[s] = Math.max(30, Math.min(this.vh - 90, this.tmpPos.y));
          this.pos.depth[s] = this.pos.y[s];
          this.vel.vx[s] = vx;
          this.vel.vy[s] = vy;
        }

        for (let i = 0; i < n; i++) this.sortBuf[i] = i;
        sortSlotsByDepth(this.sortBuf, n, this.pos.depth);
        const tex = this.textures.get('kp-play');
        for (let i = 0; i < n; i++) {
          const s = this.sortBuf[i];
          const bob = this.bobs[i];
          if (!bob) continue;
          bob.frame = tex.get(Math.floor(t * 4.5 + s) % 2);
          bob.x = Math.round(this.pos.x[s] - 32);
          bob.y = Math.round(this.pos.y[s] - 32);
        }
      }

      this.juice.tick(deltaMs, timeMs);
      const cam = this.cameras.main;
      const ox = cam.width / 2;
      const oy = cam.height / 2;
      cam.setScroll(ox / this.dpr - ox + this.juice.ox, oy / this.dpr - oy + this.juice.oy);

      // Draw stage backdrop
      const bg = this.bgGfx;
      bg.clear();
      bg.fillStyle(activeStep === 0 ? 0x262936 : 0x1d222e, 1);
      bg.fillRect(0, 0, this.vw, this.vh);
      bg.lineStyle(1, 0x2f3546, 0.65);
      for (let x = 32; x < this.vw; x += 32) bg.lineBetween(x, 0, x, this.vh);
      for (let y = 32; y < this.vh; y += 32) bg.lineBetween(0, y, this.vw, y);

      if (activeStep >= 1) {
        for (const ob of this.islets) {
          bg.lineStyle(2, 0x38bdf8, 0.25);
          bg.strokeCircle(ob.x, ob.y, ob.r + 6);
          bg.fillStyle(0x4d7c4f, 1);
          bg.fillCircle(ob.x, ob.y, ob.r);
          bg.fillStyle(0x84cc16, 0.85);
          bg.fillCircle(ob.x - 4, ob.y - 4, ob.r * 0.52);
        }
      }

      if (activeStep >= 3) {
        // Draw live bounding-box gizmo around tracked otter!
        bg.lineStyle(1.5, 0xc084fc, 0.85);
        bg.strokeRect(this.heroOtter.x - 34, this.heroOtter.y - 34, 68, 68);
      }

      this.particles.step(dt);
      this.particleGfx.clear();
      drawParticlePool(this.particleGfx, this.particles, timeMs);

      this.traceAccum += deltaMs;
      if (this.traceAccum >= 220 && activeStep >= 3) {
        this.traceAccum = 0;
        const dg = buildSceneDigest(this, {
          traceId: 'kp-live',
          dpr: this.dpr,
          surfaces: {
            active: () => surfaces.active(),
            topBarrier: () => surfaces.topBarrier(),
            isWorldBlocked: () => surfaces.isWorldBlocked(),
            domZ: () => Object.fromEntries(computeSurfaceDomZ(surfaces.active())),
          },
        });
        this.traceText.setText(
          `SceneDigest · frame #${dg.clock?.frameSeq ?? 0} · sim=${dg.clock?.simTimeMs ?? 0}ms\n` +
            `nodes: ${dg.nodes.length} tracked ("kp.hero-otter", "kp.retro-dialog")\n` +
            `privacy: 0 bytes of TextObject.text read\n` +
            `headless: ready for 60 FPS Node PNG / MP4 pipe`,
        );
      }
    }
  }

  const scene = new StickyPlaygroundScene();
  const game = new Game({
    type: AUTO,
    parent: hostEl,
    width: Math.max(280, hostEl.clientWidth || 480),
    height: Math.max(300, hostEl.clientHeight || 410),
    backgroundColor: '#1d222e',
    pixelArt: true,
    antialias: false,
    scene,
  });

  function selectStep(idx: number, animate = true): void {
    const clamped = Math.max(0, Math.min(3, idx));
    if (clamped === activeStep && animate) {
      scene.applyStepState(clamped, true);
      return;
    }
    activeStep = clamped;
    stepCards.forEach((c, i) => c.classList.toggle('is-active', i === clamped));
    if (windowTitle) windowTitle.textContent = stepTitles[clamped];
    scene.applyStepState(clamped, animate);
  }

  stepCards.forEach((card, idx) => {
    card.addEventListener('click', () => selectStep(idx, true));
  });

  // Scroll-driven step activation just like kaplayjs.com!
  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idx = Number((entry.target as HTMLElement).dataset.kpStep || 0);
            if (idx !== activeStep) selectStep(idx, true);
          }
        }
      },
      { threshold: [0.55] },
    );
    stepCards.forEach((c) => io.observe(c));
  }

  sfxBtn?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    sfxBtn.classList.toggle('is-active', sfxEnabled);
    sfxBtn.textContent = sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
    if (sfxEnabled) playPcm(coin, 0, 0.22);
  });

  return { game, scene, selectStep };
}
