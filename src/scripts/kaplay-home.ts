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
  bakeKaplayPixelSheet,
  initCopyButtons,
  initTabbedSubsystemDeck,
  playPcm,
  synthSplashAndChime,
} from './shared-labs';

const Pos = defineComponent('KpPos', { x: 'f32', y: 'f32', depth: 'f32' });
const Vel = defineComponent('KpVel', { vx: 'f32', vy: 'f32' });
const Knock = defineComponent('KpKnock', { kx: 'f32', ky: 'f32' });
const Critter = defineComponent('KpCritter', { animOffset: 'f32' });

interface TreatItem {
  x: number;
  y: number;
  frame: number;
  phase: number;
  sprite: ImageObject;
}

export function initKaplayHome(): void {
  initCopyButtons();
  const lagoon = initOtterLagoonGame();
  initTabbedSubsystemDeck({ theme: 'kaplay' });
  (window as unknown as Record<string, unknown>).__holtKaplayHome = lagoon;
}

function initOtterLagoonGame() {
  const hostEl = document.getElementById('kaplay-hero-game');
  if (!hostEl) return null;

  const scoreEl = document.getElementById('kp-shell-score');
  const otterCountEl = document.getElementById('kp-otter-count');
  const fpsEl = document.getElementById('kp-fps');
  const partyBtn = document.getElementById('kp-party-btn') as HTMLButtonElement | null;
  const soundBtn = document.getElementById('kp-sound-btn') as HTMLButtonElement | null;

  let soundOn = false;
  let shellsCollected = 0;
  let partyMode = false;
  const { splash, coin, chime } = synthSplashAndChime();

  class OtterLagoonScene extends Scene {
    dpr = 1;
    vw = 540;
    vh = 300;
    fpsSmooth = 60;
    hudAccum = 0;
    sheetReady = false;

    root: Container | null = null;
    bgGfx!: Graphics;
    blitter!: BlitterObject;
    bobs: Bob[] = [];
    treatGroup!: Container;
    particleGfx!: Graphics;

    world = new SoaWorld(400);
    pos = this.world.store(Pos);
    vel = this.world.store(Vel);
    knock = this.world.store(Knock);
    critter = this.world.store(Critter);
    sortBuf = new Int32Array(400);

    islets: Array<{ x: number; y: number; r: number }> = [];
    spatial: SpatialHashGrid | null = null;
    flowField: FlowFieldGrid | null = null;
    goal = { x: 270, y: 150 };
    lastGoalCell = '';
    treats: TreatItem[] = [];
    ripples: Array<{ x: number; y: number; r: number; maxR: number; a: number }> = [];

    tmpPos = { x: 0, y: 0 };
    tmpKb = { x: 0, y: 0 };
    sepOut = { x: 0, y: 0 };
    flowWp: [number, number] = [0, 0];

    particles = new ParticlePool({ capacity: 260 });
    juice = new JuiceController();

    create(): void {
      if (!this.sheetReady) {
        const { canvas, frameSize } = bakeKaplayPixelSheet(document);
        const tex = this.textures.addSpriteSheet('kp-pixel', canvas, {
          frameWidth: frameSize,
          frameHeight: frameSize,
        });
        tex?.source[0]?.setFilter(FilterMode.NEAREST);
        this.sheetReady = true;
      }

      this.applyDprCamera();
      this.rebuildLagoon();
      this.setOtterCount(24);
      this.spawnInitialTreats();

      this.input.on('pointerdown', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.dropTreat(x, y, true);
      });

      const ro = new ResizeObserver(() => {
        const nextW = Math.max(280, Math.round(hostEl.clientWidth || 540));
        const nextH = Math.max(240, Math.round(hostEl.clientHeight || 300));
        if (Math.abs(nextW - this.vw) >= 8 || Math.abs(nextH - this.vh) >= 8) {
          this.applyDprCamera();
          this.rebuildLagoon();
          this.spawnInitialTreats();
        }
      });
      ro.observe(hostEl);
    }

    applyDprCamera(): void {
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      const vw = Math.max(280, Math.round(hostEl.clientWidth || 540));
      const vh = Math.max(240, Math.round(hostEl.clientHeight || 300));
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

    rebuildLagoon(): void {
      if (this.root) {
        this.root.destroy(true);
        this.root = null;
      }
      this.bobs = [];
      this.treats = [];

      const vw = this.vw;
      const vh = this.vh;
      this.root = this.add.container(0, 0);
      this.bgGfx = this.add.graphics();
      this.treatGroup = this.add.container(0, 0);
      this.blitter = this.add.blitter(0, 0, 'kp-pixel');
      this.particleGfx = this.add.graphics();
      this.root.add([this.bgGfx, this.treatGroup, this.blitter, this.particleGfx]);

      this.islets = [
        { x: vw * 0.24, y: vh * 0.36, r: 26 },
        { x: vw * 0.75, y: vh * 0.33, r: 24 },
        { x: vw * 0.52, y: vh * 0.68, r: 28 },
      ];

      this.spatial = new SpatialHashGrid({
        width: vw,
        height: vh,
        cellSize: 24,
        maxItems: 400,
      });

      const baked = buildCircleObstacleGrid(this.islets, {
        width: vw,
        height: vh,
        cellSize: 24,
        wallMargin: 12,
        obstacleMargin: 8,
      });
      this.flowField = new FlowFieldGrid(baked);
      this.lastGoalCell = '';
      this.setGoal(vw * 0.5, vh * 0.42);
      this.syncBobPool();
    }

    syncBobPool(): void {
      const n = this.world.count;
      while (this.bobs.length < n) {
        const bob = this.blitter.create(0, 0, 0);
        this.bobs.push(bob);
      }
      for (let i = 0; i < this.bobs.length; i++) {
        this.bobs[i].visible = i < n;
      }
    }

    setOtterCount(target: number): void {
      const clamped = Math.max(12, Math.min(240, target));
      while (this.world.count < clamped) {
        const e = this.world.spawn();
        this.tmpPos.x = 32 + Math.random() * (this.vw - 64);
        this.tmpPos.y = 48 + Math.random() * (this.vh - 96);
        resolveCircleObstacles(this.tmpPos, 18, this.islets);
        this.world.add(e, Pos, { x: this.tmpPos.x, y: this.tmpPos.y, depth: this.tmpPos.y });
        this.world.add(e, Vel, {
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
        });
        this.world.add(e, Knock, { kx: 0, ky: 0 });
        this.world.add(e, Critter, { animOffset: Math.random() * 10 });
      }
      while (this.world.count > clamped) {
        const last = this.world.entityAt(this.world.count - 1);
        this.world.despawn(last);
      }
      this.pos = this.world.store(Pos);
      this.vel = this.world.store(Vel);
      this.knock = this.world.store(Knock);
      this.critter = this.world.store(Critter);
      this.syncBobPool();
      if (otterCountEl) otterCountEl.textContent = `${this.world.count} otters`;
    }

    spawnInitialTreats(): void {
      while (this.treats.length < 3) {
        const x = 44 + Math.random() * (this.vw - 88);
        const y = 52 + Math.random() * (this.vh - 104);
        this.dropTreat(x, y, false);
      }
    }

    dropTreat(rawX: number, rawY: number, userTriggered: boolean): void {
      const pt = {
        x: Math.max(30, Math.min(this.vw - 30, rawX)),
        y: Math.max(44, Math.min(this.vh - 44, rawY)),
      };
      resolveCircleObstacles(pt, 20, this.islets);
      const frame = Math.random() > 0.4 ? 2 : 3;
      const sprite = this.add.image(pt.x, pt.y, 'kp-pixel', frame);
      sprite.setScale(0.72);
      this.treatGroup.add(sprite);
      if (this.treats.length >= 8) {
        const oldest = this.treats.shift();
        oldest?.sprite.destroy();
      }
      this.treats.push({ x: pt.x, y: pt.y, frame, phase: Math.random() * 6.28, sprite });
      this.setGoal(pt.x, pt.y);

      if (userTriggered) {
        this.ripples.push({ x: pt.x, y: pt.y, r: 8, maxR: 96, a: 0.9 });
        this.particles.burst(pt.x, pt.y, {
          count: 18,
          speed: 130,
          color: 0xb5e853,
          color2: 0xfde047,
          size: 3.4,
          life: 0.45,
          shape: PARTICLE_SPARKLE,
        });
        this.juice.shake(0.24);
        if (soundOn) {
          const pan = (pt.x / Math.max(1, this.vw) - 0.5) * 1.2;
          playPcm(splash, pan, 0.25);
        }
      }
    }

    setGoal(x: number, y: number): void {
      this.goal.x = x;
      this.goal.y = y;
      if (!this.flowField) return;
      const cx = Math.floor(x / this.flowField.cellSize);
      const cy = Math.floor(y / this.flowField.cellSize);
      const key = `${cx},${cy}`;
      if (key !== this.lastGoalCell) {
        this.lastGoalCell = key;
        this.flowField.compute(0, x, y);
      }
    }

    update(timeMs: number, deltaMs: number): void {
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      this.fpsSmooth = this.fpsSmooth * 0.9 + (1 / dt) * 0.1;
      const t = timeMs * 0.001;

      if (this.treats.length > 0) {
        const activeTreat = this.treats[this.treats.length - 1];
        this.setGoal(activeTreat.x, activeTreat.y);
      }

      for (let i = 0; i < this.treats.length; i++) {
        const tr = this.treats[i];
        tr.sprite.y = tr.y + Math.sin(t * 3.2 + tr.phase) * 3.5;
      }

      const n = this.world.count;
      if (this.spatial && n > 0) this.spatial.rebuild(n, this.pos.x, this.pos.y);
      const decay = knockbackDecay(dt);
      const sepDist = n > 80 ? 15 : 22;

      for (let s = 0; s < n; s++) {
        let px = this.pos.x[s];
        let py = this.pos.y[s];
        let vx = this.vel.vx[s];
        let vy = this.vel.vy[s];

        let dirX = 0;
        let dirY = 0;
        if (this.flowField) {
          const wp = this.flowField.sample(0, px, py, this.goal.x, this.goal.y, undefined, {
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

        if (this.spatial) {
          this.spatial.accumulateSeparation(s, px, py, sepDist, this.pos.x, this.pos.y, this.sepOut, 1);
          dirX += this.sepOut.x * 2.0;
          dirY += this.sepOut.y * 2.0;
        }

        vx += (dirX * 116 - vx) * Math.min(1, dt * 4.5);
        vy += (dirY * 116 - vy) * Math.min(1, dt * 4.5);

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
        px = Math.max(20, Math.min(this.vw - 20, this.tmpPos.x));
        py = Math.max(38, Math.min(this.vh - 28, this.tmpPos.y));

        this.pos.x[s] = px;
        this.pos.y[s] = py;
        this.pos.depth[s] = py;
        this.vel.vx[s] = vx;
        this.vel.vy[s] = vy;

        // Check shell collection!
        for (let ti = this.treats.length - 1; ti >= 0; ti--) {
          const tr = this.treats[ti];
          const dx = px - tr.x;
          const dy = py - tr.y;
          if (dx * dx + dy * dy < 24 * 24) {
            shellsCollected++;
            if (scoreEl) scoreEl.textContent = `Shells: ${shellsCollected}`;
            this.particles.burst(tr.x, tr.y, {
              count: 20,
              speed: 145,
              color: 0xfde047,
              color2: 0xb5e853,
              size: 3.5,
              life: 0.42,
              shape: PARTICLE_SPARKLE,
            });
            this.particles.burst(tr.x, tr.y, {
              count: 8,
              speed: 75,
              color: 0x7dd3fc,
              size: 4,
              life: 0.48,
              shape: PARTICLE_BUBBLE,
            });
            if (soundOn) {
              playPcm(coin, (tr.x / Math.max(1, this.vw) - 0.5) * 1.1, 0.2);
            }
            tr.sprite.destroy();
            this.treats.splice(ti, 1);
            // Respawn a fresh treat elsewhere so the lagoon stays lively!
            if (this.treats.length < 3) {
              const nx = 44 + Math.random() * (this.vw - 88);
              const ny = 50 + Math.random() * (this.vh - 100);
              this.dropTreat(nx, ny, false);
            }
            break;
          }
        }
      }

      this.juice.tick(deltaMs, timeMs);
      const cam = this.cameras.main;
      const ox = cam.width / 2;
      const oy = cam.height / 2;
      cam.setScroll(ox / this.dpr - ox + this.juice.ox, oy / this.dpr - oy + this.juice.oy);

      // Sort & update otter bobs
      for (let i = 0; i < n; i++) this.sortBuf[i] = i;
      sortSlotsByDepth(this.sortBuf, n, this.pos.depth);
      const tex = this.textures.get('kp-pixel');
      const scaleOffset = n > 80 ? 24 : 32;
      for (let i = 0; i < n; i++) {
        const s = this.sortBuf[i];
        const bob = this.bobs[i];
        if (!bob) continue;
        const frameIdx = Math.floor(t * 4.5 + this.critter.animOffset[s]) % 2;
        bob.frame = tex.get(frameIdx);
        bob.x = Math.round(this.pos.x[s] - scaleOffset);
        bob.y = Math.round(this.pos.y[s] - scaleOffset);
      }

      // Draw cozy topographic lagoon waves + mossy rock islets
      const bg = this.bgGfx;
      bg.clear();
      bg.lineStyle(2, 0x282e3d, 0.75);
      for (let band = 0; band < 5; band++) {
        bg.beginPath();
        const baseX = this.vw * (0.22 + band * 0.17);
        for (let sy = 0; sy <= this.vh; sy += 24) {
          const wx = baseX + Math.sin(sy * 0.025 + band * 1.1 + t * 0.6) * 22;
          if (sy === 0) bg.moveTo(wx, sy);
          else bg.lineTo(wx, sy);
        }
        bg.strokePath();
      }

      for (const ob of this.islets) {
        // Soft water foam ring
        bg.lineStyle(2, 0x38bdf8, 0.25);
        bg.strokeCircle(ob.x, ob.y, ob.r + 6 + Math.sin(t * 2.2 + ob.x) * 1.8);
        // Cozy mossy island
        bg.fillStyle(0x2d3545, 1);
        bg.fillCircle(ob.x, ob.y + 3, ob.r);
        bg.fillStyle(0x4d7c4f, 1);
        bg.fillCircle(ob.x, ob.y - 1, ob.r * 0.86);
        bg.fillStyle(0x84cc16, 0.85);
        bg.fillCircle(ob.x - 4, ob.y - 4, ob.r * 0.5);
      }

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += dt * 260;
        rp.a = Math.max(0, 1 - rp.r / rp.maxR);
        if (rp.a <= 0.01) {
          this.ripples.splice(i, 1);
          continue;
        }
        bg.lineStyle(2, 0xb5e853, rp.a * 0.75);
        bg.strokeCircle(rp.x, rp.y, rp.r);
      }

      this.particles.step(dt);
      this.particleGfx.clear();
      drawParticlePool(this.particleGfx, this.particles, timeMs);

      this.hudAccum += dt;
      if (this.hudAccum >= 0.25) {
        this.hudAccum = 0;
        if (fpsEl) fpsEl.textContent = `${Math.round(this.fpsSmooth)} FPS`;
      }
    }
  }

  const scene = new OtterLagoonScene();
  const game = new Game({
    type: AUTO,
    parent: hostEl,
    width: Math.max(280, hostEl.clientWidth || 540),
    height: Math.max(240, hostEl.clientHeight || 300),
    backgroundColor: '#1d212b',
    pixelArt: true,
    antialias: false,
    scene,
  });

  partyBtn?.addEventListener('click', () => {
    partyMode = !partyMode;
    partyBtn.classList.toggle('is-active', partyMode);
    partyBtn.textContent = partyMode ? '24 Cozy Otters' : '+140 Otter Party!';
    scene.setOtterCount(partyMode ? 160 : 24);
    if (soundOn) playPcm(chime, 0, 0.22);
  });

  soundBtn?.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.classList.toggle('is-active', soundOn);
    soundBtn.textContent = soundOn ? 'SFX: ON' : 'SFX: OFF';
    if (soundOn) playPcm(coin, 0, 0.2);
  });

  return { game, scene };
}
