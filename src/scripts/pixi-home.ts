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
  bakeCoastalFleetSheet,
  initCopyButtons,
  initTabbedSubsystemDeck,
  playPcm,
  synthSplashAndChime,
} from './shared-labs';

const Pos = defineComponent('HarborPos', { x: 'f32', y: 'f32', depth: 'f32' });
const Vel = defineComponent('HarborVel', { vx: 'f32', vy: 'f32' });
const Knock = defineComponent('HarborKnock', { kx: 'f32', ky: 'f32' });
const Craft = defineComponent('HarborCraft', { kind: 'u8' });

export function initPixiHome(): void {
  initCopyButtons();
  initSidebarCollapsibles();
  const harbor = initHarborStage();
  initThemeButtons(harbor?.setDark);
  initTabbedSubsystemDeck({ theme: 'light' });
  (window as unknown as Record<string, unknown>).__holtHarborHome = harbor;
}

function initSidebarCollapsibles(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-nav-group-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.closest('.hb-nav-group');
      if (!group) return;
      const collapsed = group.classList.toggle('is-collapsed');
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
  });

  const mobileBtn = document.getElementById('hb-mobile-menu-btn');
  const sidebar = document.getElementById('hb-sidebar');
  const backdrop = document.getElementById('hb-sidebar-backdrop');
  const close = () => {
    sidebar?.classList.remove('is-open');
    backdrop?.classList.remove('is-open');
  };
  mobileBtn?.addEventListener('click', () => {
    sidebar?.classList.toggle('is-open');
    backdrop?.classList.toggle('is-open');
  });
  backdrop?.addEventListener('click', close);
}

function initThemeButtons(onDarkChange?: (dark: boolean) => void): void {
  const btns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-hb-theme]'));
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.hbTheme === 'dark' ? 'dark' : 'light';
      document.documentElement.dataset.hbTheme = mode;
      btns.forEach((b) => b.classList.toggle('is-active', b.dataset.hbTheme === mode));
      onDarkChange?.(mode === 'dark');
    });
  });
}

function initHarborStage() {
  const hostEl = document.getElementById('harbor-hero-stage');
  if (!hostEl) return null;

  const hudFps = document.getElementById('hb-hud-fps');
  const hudMode = document.getElementById('hb-hud-mode');
  const hudDraws = document.getElementById('hb-hud-draws');
  const countBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-hb-count]'));
  const flowBtn = document.getElementById('hb-flow-btn') as HTMLButtonElement | null;
  const audioBtn = document.getElementById('hb-audio-btn') as HTMLButtonElement | null;

  let audioOn = false;
  let darkTheme = false;
  const { splash, chime } = synthSplashAndChime();

  class ArchipelagoScene extends Scene {
    dpr = 1;
    vw = 960;
    vh = 410;
    targetCount = 36;
    showFlow = true;
    fpsSmooth = 60;
    hudAccum = 0;
    texReady = false;

    root: Container | null = null;
    waterGfx!: Graphics;
    fleetSprites: ImageObject[] = [];
    swarmBlitter!: BlitterObject;
    swarmBobs: Bob[] = [];
    islandGfx!: Graphics;
    particleGfx!: Graphics;

    world = new SoaWorld(800);
    pos = this.world.store(Pos);
    vel = this.world.store(Vel);
    knock = this.world.store(Knock);
    craft = this.world.store(Craft);
    sortBuf = new Int32Array(800);

    islands: Array<{ x: number; y: number; r: number; hasLighthouse?: boolean }> = [];
    spatial: SpatialHashGrid | null = null;
    flowField: FlowFieldGrid | null = null;
    beacon = { x: 480, y: 205 };
    pointerSteered = false;
    lastBeaconCell = '';
    tmpPos = { x: 0, y: 0 };
    tmpKb = { x: 0, y: 0 };
    sepOut = { x: 0, y: 0 };
    flowWp: [number, number] = [0, 0];

    particles = new ParticlePool({ capacity: 280 });
    juice = new JuiceController();
    ripples: Array<{ x: number; y: number; r: number; maxR: number; a: number }> = [];

    create(): void {
      if (!this.texReady) {
        const { canvas, frameSize } = bakeCoastalFleetSheet(document);
        const tex = this.textures.addSpriteSheet('harbor-fleet', canvas, {
          frameWidth: frameSize,
          frameHeight: frameSize,
        });
        tex?.source[0]?.setFilter(FilterMode.LINEAR);
        this.texReady = true;
      }

      this.applyDprCamera();
      this.rebuildArchipelago();
      this.setCount(this.targetCount);

      this.input.on('pointermove', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.pointerSteered = true;
        this.setBeacon(x, y);
      });

      this.input.on('pointerdown', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.pointerSteered = true;
        this.setBeacon(x, y);
        this.triggerHarborPulse(x, y);
      });

      const ro = new ResizeObserver(() => {
        const nextW = Math.max(320, Math.round(hostEl.clientWidth || 960));
        const nextH = Math.max(320, Math.round(hostEl.clientHeight || 410));
        if (Math.abs(nextW - this.vw) >= 8 || Math.abs(nextH - this.vh) >= 8) {
          this.applyDprCamera();
          this.rebuildArchipelago();
          this.syncFleetVisuals();
        }
      });
      ro.observe(hostEl);
    }

    applyDprCamera(): void {
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      const vw = Math.max(320, Math.round(hostEl.clientWidth || 960));
      const vh = Math.max(320, Math.round(hostEl.clientHeight || 410));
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

    rebuildArchipelago(): void {
      if (this.root) {
        this.root.destroy(true);
        this.root = null;
      }
      this.fleetSprites = [];
      this.swarmBobs = [];

      const vw = this.vw;
      const vh = this.vh;
      this.root = this.add.container(0, 0);
      this.waterGfx = this.add.graphics();
      this.swarmBlitter = this.add.blitter(0, 0, 'harbor-fleet');
      this.islandGfx = this.add.graphics();
      this.particleGfx = this.add.graphics();
      this.root.add([this.waterGfx, this.swarmBlitter, this.islandGfx, this.particleGfx]);

      const rBase = Math.max(30, Math.min(50, Math.min(vw, vh) * 0.11));
      this.islands = [
        { x: vw * 0.25, y: vh * 0.42, r: rBase * 1.06, hasLighthouse: true },
        { x: vw * 0.62, y: vh * 0.32, r: rBase * 0.88 },
        { x: vw * 0.72, y: vh * 0.68, r: rBase * 0.96 },
        { x: vw * 0.41, y: vh * 0.72, r: rBase * 0.72 },
      ];

      this.spatial = new SpatialHashGrid({
        width: vw,
        height: vh,
        cellSize: 26,
        maxItems: 800,
      });
      const baked = buildCircleObstacleGrid(this.islands, {
        width: vw,
        height: vh,
        cellSize: 28,
        wallMargin: 14,
        obstacleMargin: 12,
      });
      this.flowField = new FlowFieldGrid(baked);
      this.lastBeaconCell = '';
      this.setBeacon(vw * 0.5, vh * 0.48);
    }

    setCount(target: number): void {
      this.targetCount = Math.max(16, Math.min(700, target));
      while (this.world.count < this.targetCount) {
        const idx = this.world.count;
        const e = this.world.spawn();
        this.tmpPos.x = 30 + Math.random() * (this.vw - 60);
        this.tmpPos.y = 30 + Math.random() * (this.vh - 60);
        resolveCircleObstacles(this.tmpPos, 20, this.islands);
        this.world.add(e, Pos, { x: this.tmpPos.x, y: this.tmpPos.y, depth: this.tmpPos.y });
        this.world.add(e, Vel, {
          vx: (Math.random() - 0.5) * 50,
          vy: (Math.random() - 0.5) * 50,
        });
        this.world.add(e, Knock, { kx: 0, ky: 0 });
        this.world.add(e, Craft, { kind: idx % 5 === 0 ? 2 : idx % 2 });
      }
      while (this.world.count > this.targetCount) {
        const last = this.world.entityAt(this.world.count - 1);
        this.world.despawn(last);
      }
      this.pos = this.world.store(Pos);
      this.vel = this.world.store(Vel);
      this.knock = this.world.store(Knock);
      this.craft = this.world.store(Craft);
      this.syncFleetVisuals();
    }

    syncFleetVisuals(): void {
      if (!this.root) return;
      const n = this.world.count;
      const useRotatedSprites = n <= 64;

      if (useRotatedSprites) {
        this.swarmBlitter.visible = false;
        while (this.fleetSprites.length < n) {
          const idx = this.fleetSprites.length;
          const img = this.add.image(0, 0, 'harbor-fleet', this.craft.kind[idx] ?? 0);
          img.setScale(0.76);
          this.root.add(img);
          this.fleetSprites.push(img);
        }
        for (let i = 0; i < this.fleetSprites.length; i++) {
          this.fleetSprites[i].visible = i < n;
        }
        // Keep islands & particles above water/boats cleanly
        this.root.bringToTop?.(this.islandGfx);
        this.root.bringToTop?.(this.particleGfx);
      } else {
        for (const sp of this.fleetSprites) sp.visible = false;
        this.swarmBlitter.visible = true;
        while (this.swarmBobs.length < n) {
          const bob = this.swarmBlitter.create(0, 0, this.swarmBobs.length % 3);
          this.swarmBobs.push(bob);
        }
        for (let i = 0; i < this.swarmBobs.length; i++) {
          this.swarmBobs[i].visible = i < n;
        }
      }
    }

    setBeacon(x: number, y: number): void {
      this.beacon.x = Math.max(24, Math.min(this.vw - 24, x));
      this.beacon.y = Math.max(24, Math.min(this.vh - 24, y));
      resolveCircleObstacles(this.beacon, 22, this.islands);
      if (!this.flowField) return;
      const cx = Math.floor(this.beacon.x / this.flowField.cellSize);
      const cy = Math.floor(this.beacon.y / this.flowField.cellSize);
      const key = `${cx},${cy}`;
      if (key !== this.lastBeaconCell) {
        this.lastBeaconCell = key;
        this.flowField.compute(0, this.beacon.x, this.beacon.y);
      }
    }

    triggerHarborPulse(x: number, y: number): void {
      this.ripples.push({ x, y, r: 10, maxR: 155, a: 0.9 });
      this.particles.burst(x, y, {
        count: 26,
        speed: 165,
        color: 0x0d9488,
        color2: 0xf59e0b,
        size: 3.5,
        life: 0.5,
        shape: PARTICLE_SPARKLE,
      });
      this.particles.burst(x, y, {
        count: 14,
        speed: 95,
        color: 0x38bdf8,
        size: 4.5,
        life: 0.56,
        shape: PARTICLE_BUBBLE,
      });
      const n = this.world.count;
      for (let s = 0; s < n; s++) {
        const dx = this.pos.x[s] - x;
        const dy = this.pos.y[s] - y;
        const d = Math.hypot(dx, dy);
        if (d < 155 && d > 1) {
          const push = ((155 - d) / 155) * 320 + 60;
          this.knock.kx[s] += (dx / d) * push;
          this.knock.ky[s] += (dy / d) * push;
        }
      }
      this.juice.shake(0.28);
      if (audioOn) {
        const pan = (x / Math.max(1, this.vw) - 0.5) * 1.3;
        playPcm(splash, pan, 0.28);
        playPcm(chime, pan * 0.4, 0.2);
      }
    }

    update(timeMs: number, deltaMs: number): void {
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      this.fpsSmooth = this.fpsSmooth * 0.9 + (1 / dt) * 0.1;
      const t = timeMs * 0.001;

      if (!this.pointerSteered) {
        const ax = this.vw * 0.5 + Math.cos(t * 0.48) * (this.vw * 0.32);
        const ay = this.vh * 0.5 + Math.sin(t * 0.68) * (this.vh * 0.28);
        this.setBeacon(ax, ay);
      }

      const n = this.world.count;
      if (this.spatial && n > 0) this.spatial.rebuild(n, this.pos.x, this.pos.y);
      const decay = knockbackDecay(dt);
      const sepDist = n > 120 ? 15 : 26;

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

        // Smooth harbor orbit near buoy
        const bdx = this.beacon.x - px;
        const bdy = this.beacon.y - py;
        const bd = Math.hypot(bdx, bdy);
        if (bd < 58 && bd > 1) {
          dirX = dirX * 0.2 - (bdy / bd) * 0.88;
          dirY = dirY * 0.2 + (bdx / bd) * 0.88;
        }

        if (this.spatial) {
          this.spatial.accumulateSeparation(s, px, py, sepDist, this.pos.x, this.pos.y, this.sepOut, 1);
          dirX += this.sepOut.x * 2.1;
          dirY += this.sepOut.y * 2.1;
        }

        vx += (dirX * 112 - vx) * Math.min(1, dt * 3.8);
        vy += (dirY * 112 - vy) * Math.min(1, dt * 3.8);

        this.tmpKb.x = this.knock.kx[s];
        this.tmpKb.y = this.knock.ky[s];
        stepKnockback(this.tmpKb, decay);
        this.knock.kx[s] = this.tmpKb.x;
        this.knock.ky[s] = this.tmpKb.y;

        px += (vx + this.tmpKb.x) * dt;
        py += (vy + this.tmpKb.y) * dt;
        this.tmpPos.x = px;
        this.tmpPos.y = py;
        resolveCircleObstacles(this.tmpPos, 18, this.islands);
        px = Math.max(18, Math.min(this.vw - 18, this.tmpPos.x));
        py = Math.max(18, Math.min(this.vh - 18, this.tmpPos.y));

        this.pos.x[s] = px;
        this.pos.y[s] = py;
        this.pos.depth[s] = py;
        this.vel.vx[s] = vx;
        this.vel.vy[s] = vy;

        if (n <= 64 && this.fleetSprites[s]) {
          const sp = this.fleetSprites[s];
          sp.x = px;
          sp.y = py;
          if (this.craft.kind[s] === 2) {
            sp.rotation = Math.sin(t * 2.5 + s) * 0.08;
          } else {
            sp.rotation = Math.atan2(vy, vx);
          }
        }
      }

      if (n > 64) {
        for (let i = 0; i < n; i++) this.sortBuf[i] = i;
        sortSlotsByDepth(this.sortBuf, n, this.pos.depth);
        const tex = this.textures.get('harbor-fleet');
        for (let i = 0; i < n; i++) {
          const s = this.sortBuf[i];
          const bob = this.swarmBobs[i];
          if (!bob) continue;
          bob.frame = tex.get(this.craft.kind[s] % 3);
          bob.x = Math.round(this.pos.x[s] - 32);
          bob.y = Math.round(this.pos.y[s] - 32);
        }
      }

      this.juice.tick(deltaMs, timeMs);
      const cam = this.cameras.main;
      const ox = cam.width / 2;
      const oy = cam.height / 2;
      cam.setScroll(ox / this.dpr - ox + this.juice.ox, oy / this.dpr - oy + this.juice.oy);

      this.drawArchipelago(t, dt);
      this.particles.step(dt);
      this.particleGfx.clear();
      drawParticlePool(this.particleGfx, this.particles, timeMs);

      this.hudAccum += dt;
      if (this.hudAccum >= 0.2) {
        this.hudAccum = 0;
        const r = this.game.renderer as unknown as { stats?: () => { drawCalls: number } };
        const st = r?.stats?.();
        if (hudFps) hudFps.textContent = `${Math.round(this.fpsSmooth)} FPS`;
        if (hudMode) hudMode.textContent = `${n} coastal vessels`;
        if (hudDraws && st) hudDraws.textContent = `${st.drawCalls} draws`;
      }
    }

    drawArchipelago(t: number, dt: number): void {
      const w = this.waterGfx;
      w.clear();
      w.fillStyle(darkTheme ? 0x0d1b26 : 0xe6f4f8, 1);
      w.fillRect(0, 0, this.vw, this.vh);

      // Subtle nautical chart grid
      w.lineStyle(1, darkTheme ? 0x1e3548 : 0xcbe4ee, 0.55);
      for (let x = 44; x < this.vw; x += 44) w.lineBetween(x, 0, x, this.vh);
      for (let y = 44; y < this.vh; y += 44) w.lineBetween(0, y, this.vw, y);

      // Optional live BFS FlowField streamlines
      if (this.showFlow && this.flowField) {
        w.lineStyle(1.25, darkTheme ? 0x2dd4bf : 0x0284c7, darkTheme ? 0.28 : 0.24);
        const step = 42;
        for (let gy = 36; gy < this.vh - 24; gy += step) {
          for (let gx = 36; gx < this.vw - 24; gx += step) {
            let blocked = false;
            for (const isl of this.islands) {
              const dx = gx - isl.x;
              const dy = gy - isl.y;
              if (dx * dx + dy * dy < (isl.r + 14) * (isl.r + 14)) {
                blocked = true;
                break;
              }
            }
            if (blocked) continue;
            const wp = this.flowField.sample(0, gx, gy, this.beacon.x, this.beacon.y, undefined, {
              out: this.flowWp,
            });
            if (!wp) continue;
            const dx = wp[0] - gx;
            const dy = wp[1] - gy;
            const d = Math.hypot(dx, dy);
            if (d < 1) continue;
            const ux = dx / d;
            const uy = dy / d;
            w.lineBetween(gx - ux * 4, gy - uy * 4, gx + ux * 9, gy + uy * 9);
          }
        }
      }

      // Golden target buoy
      w.lineStyle(1.8, 0xd97706, 0.65);
      w.strokeCircle(this.beacon.x, this.beacon.y, 15 + Math.sin(t * 4) * 2.5);
      w.fillStyle(0xf59e0b, 0.95);
      w.fillCircle(this.beacon.x, this.beacon.y, 4.5);

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += dt * 310;
        rp.a = Math.max(0, 1 - rp.r / rp.maxR);
        if (rp.a <= 0.01) {
          this.ripples.splice(i, 1);
          continue;
        }
        w.lineStyle(2, 0x0d9488, rp.a * 0.7);
        w.strokeCircle(rp.x, rp.y, rp.r);
      }

      // Layered sunlit coastal islands
      const isl = this.islandGfx;
      isl.clear();
      for (const ob of this.islands) {
        // Shallow turquoise lagoon shelf + animated surf foam
        isl.fillStyle(darkTheme ? 0x133346 : 0xbce8f2, 0.75);
        isl.fillCircle(ob.x, ob.y + 2, ob.r + 11);
        isl.lineStyle(1.5, 0xffffff, darkTheme ? 0.22 : 0.75);
        isl.strokeCircle(ob.x, ob.y, ob.r + 5 + Math.sin(t * 2.1 + ob.x) * 1.5);

        // Warm sand beach ring
        isl.fillStyle(darkTheme ? 0xb48a4e : 0xfde68a, 1);
        isl.fillCircle(ob.x, ob.y, ob.r);

        // Lush coastal pine canopy
        isl.fillStyle(darkTheme ? 0x0f5c54 : 0x0f766e, 1);
        isl.fillCircle(ob.x - 2, ob.y - 3, ob.r * 0.76);
        isl.fillStyle(darkTheme ? 0x14877b : 0x14b8a6, 0.92);
        isl.fillCircle(ob.x - 5, ob.y - 6, ob.r * 0.48);

        if (ob.hasLighthouse) {
          isl.fillStyle(0xffffff, 1);
          isl.fillRect(ob.x + 2, ob.y - 16, 7, 16);
          isl.fillStyle(0xd97706, 1);
          isl.fillCircle(ob.x + 5.5, ob.y - 18, 4.5);
        }
      }
    }
  }

  const scene = new ArchipelagoScene();
  const game = new Game({
    type: AUTO,
    parent: hostEl,
    width: Math.max(320, hostEl.clientWidth || 960),
    height: Math.max(320, hostEl.clientHeight || 410),
    backgroundColor: '#e6f4f8',
    antialias: true,
    scene,
  });

  countBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = Number(btn.dataset.hbCount || 36);
      countBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      scene.setCount(c);
    });
  });

  flowBtn?.addEventListener('click', () => {
    scene.showFlow = !scene.showFlow;
    flowBtn.classList.toggle('is-active', scene.showFlow);
    flowBtn.textContent = scene.showFlow ? 'FlowField: ON' : 'FlowField: OFF';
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
      darkTheme = dark;
    },
  };
}
