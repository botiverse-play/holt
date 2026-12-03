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
import {
  bakePixiToySpriteSheet,
  initCopyButtons,
  initTabbedSubsystemDeck,
  playPcm,
  synthSplashAndChime,
} from './shared-labs';

const Pos = defineComponent('PixiPos', { x: 'f32', y: 'f32', depth: 'f32' });
const Vel = defineComponent('PixiVel', { vx: 'f32', vy: 'f32' });
const Knock = defineComponent('PixiKnock', { kx: 'f32', ky: 'f32' });
const Toy = defineComponent('PixiToy', { frame: 'u8', phase: 'f32', baseScale: 'f32' });

interface HeroAnchor {
  rx: number;
  ry: number;
  frame: number;
  scale: number;
  rotSpeed: number;
  bobAmp: number;
  phase: number;
}

const CURATED_ANCHORS: HeroAnchor[] = [
  { rx: 0.07, ry: 0.17, frame: 1, scale: 0.92, rotSpeed: 0.12, bobAmp: 8, phase: 0.2 },
  { rx: 0.17, ry: 0.15, frame: 2, scale: 0.84, rotSpeed: -0.25, bobAmp: 7, phase: 1.4 },
  { rx: 0.26, ry: 0.19, frame: 0, scale: 0.96, rotSpeed: 0.06, bobAmp: 9, phase: 2.3 },
  { rx: 0.80, ry: 0.16, frame: 4, scale: 0.88, rotSpeed: 0.2, bobAmp: 8, phase: 0.9 },
  { rx: 0.92, ry: 0.22, frame: 1, scale: 0.76, rotSpeed: -0.15, bobAmp: 6, phase: 3.1 },
  { rx: 0.08, ry: 0.47, frame: 4, scale: 0.82, rotSpeed: 0.22, bobAmp: 9, phase: 1.9 },
  { rx: 0.14, ry: 0.54, frame: 3, scale: 0.78, rotSpeed: -0.18, bobAmp: 7, phase: 4.1 },
  { rx: 0.90, ry: 0.46, frame: 0, scale: 0.98, rotSpeed: -0.05, bobAmp: 9, phase: 2.8 },
  { rx: 0.84, ry: 0.60, frame: 3, scale: 0.82, rotSpeed: 0.24, bobAmp: 7, phase: 0.6 },
  { rx: 0.12, ry: 0.73, frame: 0, scale: 0.95, rotSpeed: 0.05, bobAmp: 8, phase: 3.6 },
  { rx: 0.22, ry: 0.84, frame: 3, scale: 0.85, rotSpeed: -0.2, bobAmp: 6, phase: 1.1 },
  { rx: 0.34, ry: 0.86, frame: 2, scale: 0.76, rotSpeed: 0.18, bobAmp: 6, phase: 4.7 },
  { rx: 0.72, ry: 0.84, frame: 5, scale: 0.82, rotSpeed: -0.22, bobAmp: 7, phase: 2.1 },
  { rx: 0.83, ry: 0.78, frame: 4, scale: 0.86, rotSpeed: 0.16, bobAmp: 8, phase: 5.2 },
  { rx: 0.93, ry: 0.73, frame: 1, scale: 0.94, rotSpeed: -0.1, bobAmp: 8, phase: 1.7 },
  { rx: 0.66, ry: 0.15, frame: 5, scale: 0.74, rotSpeed: 0.26, bobAmp: 6, phase: 3.9 },
];

export function initPixiHome(): void {
  initCopyButtons();
  initSidebarCollapsibles();
  const hero = initPixiHeroStage();
  initThemeButtons(hero?.setDark);
  initTabbedSubsystemDeck({ theme: 'light' });
  (window as unknown as Record<string, unknown>).__holtPixiHome = hero;
}

function initSidebarCollapsibles(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-nav-group-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.closest('.px-nav-group');
      if (!group) return;
      const open = group.classList.toggle('is-collapsed');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });

  const mobileBtn = document.getElementById('px-mobile-menu-btn');
  const sidebar = document.getElementById('px-sidebar');
  const backdrop = document.getElementById('px-sidebar-backdrop');
  const closeSidebar = () => {
    sidebar?.classList.remove('is-open');
    backdrop?.classList.remove('is-open');
  };
  mobileBtn?.addEventListener('click', () => {
    sidebar?.classList.toggle('is-open');
    backdrop?.classList.toggle('is-open');
  });
  backdrop?.addEventListener('click', closeSidebar);
}

function initThemeButtons(onDarkChange?: (dark: boolean) => void): void {
  const btns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-pixi-theme]'));
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.pixiTheme === 'dark' ? 'dark' : 'light';
      document.documentElement.dataset.pixiTheme = mode;
      btns.forEach((b) => b.classList.toggle('is-active', b.dataset.pixiTheme === mode));
      onDarkChange?.(mode === 'dark');
    });
  });
}

function initPixiHeroStage() {
  const hostEl = document.getElementById('pixi-hero-stage');
  if (!hostEl) return null;

  const hudFps = document.getElementById('px-hud-fps');
  const hudMode = document.getElementById('px-hud-mode');
  const hudDraws = document.getElementById('px-hud-draws');
  const modeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-pixi-count]'));
  const audioBtn = document.getElementById('px-audio-btn') as HTMLButtonElement | null;

  let audioOn = false;
  let isDark = false;
  const { splash, chime } = synthSplashAndChime();

  interface CuratedSprite {
    img: ImageObject;
    anchor: HeroAnchor;
    ox: number;
    oy: number;
    vx: number;
    vy: number;
  }

  class PixiStudioScene extends Scene {
    dpr = 1;
    vw = 980;
    vh = 620;
    mode: 'curated' | 'swarm' = 'curated';
    swarmTarget = 400;
    fpsSmooth = 60;
    hudAccum = 0;
    atlasReady = false;

    root: Container | null = null;
    fxGfx!: Graphics;
    curatedGroup!: Container;
    curatedSprites: CuratedSprite[] = [];
    swarmBlitter!: BlitterObject;
    swarmBobs: Bob[] = [];
    particleGfx!: Graphics;

    world = new SoaWorld(1100);
    pos = this.world.store(Pos);
    vel = this.world.store(Vel);
    knock = this.world.store(Knock);
    toy = this.world.store(Toy);
    sortBuf = new Int32Array(1100);

    spatial: SpatialHashGrid | null = null;
    flowField: FlowFieldGrid | null = null;
    centerGuard = { x: 490, y: 290, r: 210 };
    pointer = { x: -999, y: -999, active: false };
    beacon = { x: 200, y: 180 };
    lastBeaconCell = '';
    tmpPos = { x: 0, y: 0 };
    tmpKb = { x: 0, y: 0 };
    sepOut = { x: 0, y: 0 };
    flowWp: [number, number] = [0, 0];

    particles = new ParticlePool({ capacity: 280 });
    juice = new JuiceController();
    ripples: Array<{ x: number; y: number; r: number; maxR: number; a: number }> = [];

    create(): void {
      if (!this.atlasReady) {
        const { canvas, frameSize } = bakePixiToySpriteSheet(document);
        const tex = this.textures.addSpriteSheet('pixi-toys', canvas, {
          frameWidth: frameSize,
          frameHeight: frameSize,
        });
        tex?.source[0]?.setFilter(FilterMode.LINEAR);
        this.atlasReady = true;
      }

      this.applyDprCamera();
      this.rebuildStage();

      this.input.on('pointermove', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.pointer.x = x;
        this.pointer.y = y;
        this.pointer.active = true;
        if (this.mode === 'swarm') {
          this.setBeacon(x, y);
        }
      });

      this.input.on('pointerdown', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.triggerPop(x, y);
      });

      const ro = new ResizeObserver(() => {
        const nextW = Math.max(320, Math.round(hostEl.clientWidth || 980));
        const nextH = Math.max(460, Math.round(hostEl.clientHeight || 620));
        if (Math.abs(nextW - this.vw) >= 8 || Math.abs(nextH - this.vh) >= 8) {
          this.applyDprCamera();
          this.rebuildStage();
        }
      });
      ro.observe(hostEl);
    }

    applyDprCamera(): void {
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      const vw = Math.max(320, Math.round(hostEl.clientWidth || 980));
      const vh = Math.max(460, Math.round(hostEl.clientHeight || 620));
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

    rebuildStage(): void {
      if (this.root) {
        this.root.destroy(true);
        this.root = null;
      }
      this.curatedSprites = [];
      this.swarmBobs = [];

      const vw = this.vw;
      const vh = this.vh;
      this.centerGuard = {
        x: vw * 0.5,
        y: vh * 0.45,
        r: Math.max(140, Math.min(238, Math.min(vw * 0.28, vh * 0.34))),
      };

      this.root = this.add.container(0, 0);
      this.fxGfx = this.add.graphics();
      this.curatedGroup = this.add.container(0, 0);
      this.swarmBlitter = this.add.blitter(0, 0, 'pixi-toys');
      this.particleGfx = this.add.graphics();
      this.root.add([this.fxGfx, this.swarmBlitter, this.curatedGroup, this.particleGfx]);

      for (const anchor of CURATED_ANCHORS) {
        if (vw < 680 && anchor.rx > 0.2 && anchor.rx < 0.8) continue;
        const ax = anchor.rx * vw;
        const ay = anchor.ry * vh;
        const img = this.add.image(ax, ay, 'pixi-toys', anchor.frame);
        img.setScale(anchor.scale * (vw < 720 ? 0.72 : 0.88));
        this.curatedGroup.add(img);
        this.curatedSprites.push({ img, anchor, ox: 0, oy: 0, vx: 0, vy: 0 });
      }

      this.spatial = new SpatialHashGrid({
        width: vw,
        height: vh,
        cellSize: 28,
        maxItems: 1100,
      });
      const baked = buildCircleObstacleGrid([this.centerGuard], {
        width: vw,
        height: vh,
        cellSize: 32,
        wallMargin: 12,
        obstacleMargin: 14,
      });
      this.flowField = new FlowFieldGrid(baked);
      this.lastBeaconCell = '';
      this.setBeacon(vw * 0.16, vh * 0.25);

      this.syncMode();
    }

    syncMode(): void {
      if (!this.curatedGroup || !this.swarmBlitter) return;
      if (this.mode === 'curated') {
        this.curatedGroup.visible = true;
        this.swarmBlitter.visible = false;
      } else {
        this.curatedGroup.visible = false;
        this.swarmBlitter.visible = true;
        this.ensureSwarmCount(this.swarmTarget);
      }
    }

    ensureSwarmCount(target: number): void {
      const clamped = Math.max(80, Math.min(1000, target));
      const vw = this.vw;
      const vh = this.vh;
      const guardList = [this.centerGuard];

      while (this.world.count < clamped) {
        const idx = this.world.count;
        const e = this.world.spawn();
        const angle = (idx / Math.max(1, clamped)) * Math.PI * 2;
        const dist = this.centerGuard.r + 36 + (idx % 9) * 18;
        this.tmpPos.x = Math.max(36, Math.min(vw - 36, vw * 0.5 + Math.cos(angle) * dist));
        this.tmpPos.y = Math.max(64, Math.min(vh - 48, vh * 0.47 + Math.sin(angle) * dist * 0.76));
        resolveCircleObstacles(this.tmpPos, 18, guardList);
        this.world.add(e, Pos, { x: this.tmpPos.x, y: this.tmpPos.y, depth: this.tmpPos.y });
        this.world.add(e, Vel, {
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
        });
        this.world.add(e, Knock, { kx: 0, ky: 0 });
        this.world.add(e, Toy, {
          frame: idx % 6,
          phase: Math.random() * Math.PI * 2,
          baseScale: 0.42,
        });
      }
      while (this.world.count > clamped) {
        const last = this.world.entityAt(this.world.count - 1);
        this.world.despawn(last);
      }

      this.pos = this.world.store(Pos);
      this.vel = this.world.store(Vel);
      this.knock = this.world.store(Knock);
      this.toy = this.world.store(Toy);

      while (this.swarmBobs.length < clamped) {
        const bob = this.swarmBlitter.create(0, 0, this.swarmBobs.length % 6);
        bob.alpha = 0.92;
        this.swarmBobs.push(bob);
      }
      for (let i = 0; i < this.swarmBobs.length; i++) {
        this.swarmBobs[i].visible = i < clamped;
      }
    }

    setBeacon(x: number, y: number): void {
      this.beacon.x = Math.max(30, Math.min(this.vw - 30, x));
      this.beacon.y = Math.max(60, Math.min(this.vh - 44, y));
      resolveCircleObstacles(this.beacon, 24, [this.centerGuard]);
      if (!this.flowField) return;
      const cx = Math.floor(this.beacon.x / this.flowField.cellSize);
      const cy = Math.floor(this.beacon.y / this.flowField.cellSize);
      const key = `${cx},${cy}`;
      if (key !== this.lastBeaconCell) {
        this.lastBeaconCell = key;
        this.flowField.compute(0, this.beacon.x, this.beacon.y);
      }
    }

    triggerPop(x: number, y: number): void {
      this.ripples.push({ x, y, r: 12, maxR: 150, a: 0.85 });
      this.particles.burst(x, y, {
        count: 28,
        speed: 175,
        color: 0xe11d68,
        color2: 0xa855f7,
        size: 3.6,
        life: 0.52,
        shape: PARTICLE_SPARKLE,
      });
      this.particles.burst(x, y, {
        count: 12,
        speed: 92,
        color: 0x38bdf8,
        size: 4.8,
        life: 0.58,
        shape: PARTICLE_BUBBLE,
      });

      // Nudge nearby curated toys with a bouncy impulse
      for (const item of this.curatedSprites) {
        const dx = item.img.x - x;
        const dy = item.img.y - y;
        const d = Math.hypot(dx, dy);
        if (d < 220 && d > 1) {
          const push = ((220 - d) / 220) * 260;
          item.vx += (dx / d) * push;
          item.vy += (dy / d) * push;
        }
      }

      if (this.mode === 'swarm') {
        const n = this.world.count;
        for (let s = 0; s < n; s++) {
          const dx = this.pos.x[s] - x;
          const dy = this.pos.y[s] - y;
          const d = Math.hypot(dx, dy);
          if (d < 170 && d > 1) {
            const p = ((170 - d) / 170) * 380 + 80;
            this.knock.kx[s] += (dx / d) * p;
            this.knock.ky[s] += (dy / d) * p;
          }
        }
      }

      if (audioOn) {
        const pan = (x / Math.max(1, this.vw) - 0.5) * 1.3;
        playPcm(splash, pan, 0.25);
        playPcm(chime, pan * 0.5, 0.22);
      }
    }

    update(timeMs: number, deltaMs: number): void {
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      this.fpsSmooth = this.fpsSmooth * 0.9 + (1 / dt) * 0.1;
      const t = timeMs * 0.001;

      if (this.mode === 'curated') {
        for (const item of this.curatedSprites) {
          const baseX = item.anchor.rx * this.vw;
          const baseY = item.anchor.ry * this.vh + Math.sin(t * 1.45 + item.anchor.phase) * item.anchor.bobAmp;

          if (this.pointer.active) {
            const dx = baseX + item.ox - this.pointer.x;
            const dy = baseY + item.oy - this.pointer.y;
            const d = Math.hypot(dx, dy);
            if (d < 135 && d > 1) {
              const force = ((135 - d) / 135) * 420;
              item.vx += (dx / d) * force * dt;
              item.vy += (dy / d) * force * dt;
            }
          }

          // Smooth spring return to curated anchor
          item.vx += (-item.ox * 14 - item.vx * 5.2) * dt;
          item.vy += (-item.oy * 14 - item.vy * 5.2) * dt;
          item.ox += item.vx * dt;
          item.oy += item.vy * dt;

          item.img.x = baseX + item.ox;
          item.img.y = baseY + item.oy;
          if (item.anchor.frame === 0) {
            item.img.rotation = Math.sin(t * 1.6 + item.anchor.phase) * 0.08;
          } else {
            item.img.rotation = Math.sin(t * 0.9 + item.anchor.phase) * 0.22 + t * item.anchor.rotSpeed * 0.25;
          }
        }
      } else {
        // Autonomous orbital beacon when pointer hasn't steered recently
        if (!this.pointer.active) {
          const bx = this.vw * 0.5 + Math.cos(t * 0.55) * (this.vw * 0.36);
          const by = this.vh * 0.48 + Math.sin(t * 0.72) * (this.vh * 0.32);
          this.setBeacon(bx, by);
        }

        const n = this.world.count;
        if (this.spatial && n > 0) this.spatial.rebuild(n, this.pos.x, this.pos.y);
        const decay = knockbackDecay(dt);
        const guardList = [this.centerGuard];

        for (let s = 0; s < n; s++) {
          let px = this.pos.x[s];
          let py = this.pos.y[s];
          let vx = this.vel.vx[s];
          let vy = this.vel.vy[s];

          let dirX = 0;
          let dirY = 0;
          if (this.flowField) {
            const wp = this.flowField.sample(0, px, py, this.beacon.x, this.beacon.y, undefined, {
              out: this.flowWp,
            });
            if (wp) {
              const dx = wp[0] - px;
              const dy = wp[1] - py;
              const d = Math.hypot(dx, dy);
              if (d > 1e-3) {
                dirX = dx / d;
                dirY = dy / d;
              }
            }
          }

          const bdx = this.beacon.x - px;
          const bdy = this.beacon.y - py;
          const bd = Math.hypot(bdx, bdy);
          if (bd < 64 && bd > 1) {
            dirX = dirX * 0.25 - (bdy / bd) * 0.85;
            dirY = dirY * 0.25 + (bdx / bd) * 0.85;
          }

          if (this.spatial) {
            this.spatial.accumulateSeparation(s, px, py, 20, this.pos.x, this.pos.y, this.sepOut, 1);
            dirX += this.sepOut.x * 2.2;
            dirY += this.sepOut.y * 2.2;
          }

          vx += (dirX * 135 - vx) * Math.min(1, dt * 4.2);
          vy += (dirY * 135 - vy) * Math.min(1, dt * 4.2);

          this.tmpKb.x = this.knock.kx[s];
          this.tmpKb.y = this.knock.ky[s];
          stepKnockback(this.tmpKb, decay);
          this.knock.kx[s] = this.tmpKb.x;
          this.knock.ky[s] = this.tmpKb.y;

          px += (vx + this.tmpKb.x) * dt;
          py += (vy + this.tmpKb.y) * dt;
          this.tmpPos.x = px;
          this.tmpPos.y = py;
          resolveCircleObstacles(this.tmpPos, 20, guardList);
          px = Math.max(24, Math.min(this.vw - 24, this.tmpPos.x));
          py = Math.max(54, Math.min(this.vh - 36, this.tmpPos.y));

          this.pos.x[s] = px;
          this.pos.y[s] = py;
          this.pos.depth[s] = py;
          this.vel.vx[s] = vx;
          this.vel.vy[s] = vy;
        }

        for (let i = 0; i < n; i++) this.sortBuf[i] = i;
        sortSlotsByDepth(this.sortBuf, n, this.pos.depth);
        const tex = this.textures.get('pixi-toys');
        for (let i = 0; i < n; i++) {
          const s = this.sortBuf[i];
          const bob = this.swarmBobs[i];
          if (!bob) continue;
          bob.frame = tex.get(this.toy.frame[s] % 6);
          bob.x = Math.round(this.pos.x[s] - 48);
          bob.y = Math.round(this.pos.y[s] - 48);
        }
      }

      // Draw ripples & particles
      this.fxGfx.clear();
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += dt * 340;
        rp.a = Math.max(0, (1 - rp.r / rp.maxR) * 0.65);
        if (rp.a <= 0.01) {
          this.ripples.splice(i, 1);
          continue;
        }
        this.fxGfx.lineStyle(2.2, 0xe11d68, rp.a);
        this.fxGfx.strokeCircle(rp.x, rp.y, rp.r);
      }

      this.particles.step(dt);
      this.particleGfx.clear();
      drawParticlePool(this.particleGfx, this.particles, timeMs);

      this.hudAccum += dt;
      if (this.hudAccum >= 0.2) {
        this.hudAccum = 0;
        const r = this.game.renderer as unknown as {
          type?: number;
          isWebGL2?: boolean;
          stats?: () => { drawCalls: number };
        };
        const st = r?.stats?.();
        if (hudFps) hudFps.textContent = `${Math.round(this.fpsSmooth)} FPS`;
        if (hudMode) {
          hudMode.textContent =
            this.mode === 'curated'
              ? `${this.curatedSprites.length} studio objects`
              : `${this.world.count} ECS sprites`;
        }
        if (hudDraws && st) hudDraws.textContent = `${st.drawCalls} draws`;
      }
    }
  }

  const scene = new PixiStudioScene();
  const game = new Game({
    type: AUTO,
    parent: hostEl,
    width: Math.max(320, hostEl.clientWidth || 980),
    height: Math.max(460, hostEl.clientHeight || 620),
    transparent: true,
    antialias: true,
    scene,
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.pixiCount ?? 'curated';
      modeButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      if (val === 'curated') {
        scene.mode = 'curated';
      } else {
        scene.mode = 'swarm';
        scene.swarmTarget = Number(val) || 400;
      }
      scene.syncMode();
    });
  });

  audioBtn?.addEventListener('click', () => {
    audioOn = !audioOn;
    audioBtn.classList.toggle('is-active', audioOn);
    audioBtn.textContent = audioOn ? 'Sound: ON' : 'Sound: OFF';
    if (audioOn) playPcm(chime, 0, 0.22);
  });

  return {
    game,
    scene,
    setDark(dark: boolean) {
      isDark = dark;
      void isDark;
    },
  };
}
