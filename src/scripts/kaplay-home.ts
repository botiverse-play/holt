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
} from '@holtjs/stage';
import { SoaWorld, defineComponent, sortSlotsByDepth } from '@holtjs/stage/ecs';
import { SpatialHashGrid } from '@holtjs/stage/spatial';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage/nav';
import { resolveCircleObstacles, knockbackDecay, stepKnockback } from '@holtjs/stage/hit';
import {
  ParticlePool,
  JuiceController,
  drawParticlePool,
  PARTICLE_SPARKLE,
  PARTICLE_BUBBLE,
} from '@holtjs/stage/particles';
import { buildSceneDigest } from '@holtjs/stage/trace';
import { createSurfaceTree, computeSurfaceDomZ } from '@holtjs/stage/surfaces';
import {
  bakeKaplayPixelSheet,
  initCopyButtons,
  playPcm,
  synthSplashAndChime,
} from './shared-labs';

const Pos = defineComponent('KpStagePos', { x: 'f32', y: 'f32', depth: 'f32' });
const Vel = defineComponent('KpStageVel', { vx: 'f32', vy: 'f32' });
const Knock = defineComponent('KpStageKnock', { kx: 'f32', ky: 'f32' });

const SwarmPos = defineComponent('KpHeroSwarmPos', { x: 'f32', y: 'f32', depth: 'f32' });
const SwarmVel = defineComponent('KpHeroSwarmVel', { vx: 'f32', vy: 'f32' });

export function initKaplayHome(): void {
  initCopyButtons();
  initMobileDrawer();
  const heroStage = initGreenHeroPlayground();
  const playground = initStickyCodePlayground();
  (window as unknown as Record<string, unknown>).__holtKaplayHome = {
    heroStage,
    playground,
  };
}

function initMobileDrawer(): void {
  const btn = document.getElementById('kp-mobile-menu-btn');
  const sidebar = document.getElementById('kp-sidebar');
  const backdrop = document.getElementById('kp-drawer-backdrop');
  if (!btn || !sidebar || !backdrop) return;

  const setOpen = (open: boolean) => {
    sidebar.classList.toggle('is-open', open);
    backdrop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  btn.addEventListener('click', () => {
    setOpen(!sidebar.classList.contains('is-open'));
  });
  backdrop.addEventListener('click', () => setOpen(false));
  sidebar.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
}

/**
 * Bakes the double-outlined KAPLAY-style HOLT Sea-Otter Mascot centerpiece
 * onto an offscreen HiDPI canvas (520x300) with open eye sockets so live pupils
 * track the user's cursor in real time!
 */
function bakeMascotCenterpiece(doc: Document): HTMLCanvasElement {
  const c = doc.createElement('canvas');
  c.width = 520;
  c.height = 300;
  const ctx = c.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawStickerShape = (drawPath: () => void, fill: string, halo = '#ffffff', ink = '#171921') => {
    ctx.save();
    drawPath();
    ctx.strokeStyle = halo;
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  };

  // Coral party crown
  drawStickerShape(() => {
    ctx.beginPath();
    ctx.moveTo(205, 76);
    ctx.lineTo(216, 40);
    ctx.lineTo(238, 62);
    ctx.lineTo(260, 32);
    ctx.lineTo(282, 62);
    ctx.lineTo(304, 42);
    ctx.lineTo(314, 78);
    ctx.closePath();
  }, '#fb7185');

  // Round ears
  for (const ex of [196, 324]) {
    drawStickerShape(() => {
      ctx.beginPath();
      ctx.arc(ex, 92, 20, 0, Math.PI * 2);
    }, '#8b4f2f');
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(ex, 92, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Plump otter head dome
  drawStickerShape(() => {
    ctx.beginPath();
    ctx.ellipse(260, 114, 70, 56, 0, 0, Math.PI * 2);
  }, '#a8643b');

  // Warm fur highlight arc
  ctx.strokeStyle = '#c87f52';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(260, 112, 48, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();

  // Cream snout & rosy cheeks
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#171921';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(260, 128, 46, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(251, 113, 133, 0.72)';
  ctx.beginPath();
  ctx.arc(220, 128, 8, 0, Math.PI * 2);
  ctx.arc(300, 128, 8, 0, Math.PI * 2);
  ctx.fill();

  // White sclera sockets (live pupils are rendered dynamically on top!)
  for (const ex of [235, 285]) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#171921';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ex, 108, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Cute dark nose & smile
  ctx.fillStyle = '#171921';
  ctx.beginPath();
  ctx.ellipse(260, 121, 8.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#171921';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(260, 126);
  ctx.lineTo(260, 134);
  ctx.moveTo(248, 132);
  ctx.quadraticCurveTo(260, 141, 272, 132);
  ctx.stroke();

  // Double-outlined chunky HOLT sticker banner
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(72, 142, 376, 116, 38);
  ctx.fill();

  ctx.fillStyle = '#171921';
  ctx.beginPath();
  ctx.roundRect(80, 150, 360, 100, 31);
  ctx.fill();

  // Striped neon-lime HOLT bubble letters
  const grad = ctx.createLinearGradient(0, 158, 0, 238);
  grad.addColorStop(0, '#d9f968');
  grad.addColorStop(0.5, '#a6e236');
  grad.addColorStop(0.52, '#84cc16');
  grad.addColorStop(1, '#bef264');
  ctx.font = '900 84px "Rubik Bubbles", "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#0f1117';
  ctx.strokeText('HOLT', 260, 203);
  ctx.fillStyle = grad;
  ctx.fillText('HOLT', 260, 203);

  // Cute otter paws gripping top of banner
  for (const px of [178, 342]) {
    ctx.fillStyle = '#8b4f2f';
    ctx.strokeStyle = '#171921';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(px, 152, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  return c;
}

/**
 * Bakes 8 crisp double-outlined KAPLAY game toy stickers (96x96 per frame)
 * so every interactive object pops off the spring-lime green canvas!
 */
function bakeStickerToyAtlas(doc: Document): { canvas: HTMLCanvasElement; frameSize: number } {
  const frameSize = 96;
  const canvas = doc.createElement('canvas');
  canvas.width = frameSize * 8;
  canvas.height = frameSize;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const sticker = (draw: () => void, fill: string) => {
    ctx.save();
    draw();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = '#171921';
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  };

  // Frame 0: Cute Sea Otter Sticker
  {
    const cx = 48;
    const cy = 50;
    sticker(() => {
      ctx.beginPath();
      ctx.arc(cx - 20, cy - 16, 9, 0, Math.PI * 2);
      ctx.arc(cx + 20, cy - 16, 9, 0, Math.PI * 2);
    }, '#8b4f2f');
    sticker(() => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 27, 24, 0, 0, Math.PI * 2);
    }, '#a8643b');
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 7, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#171921';
    ctx.beginPath();
    ctx.arc(cx - 9, cy - 3, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 9, cy - 3, 3.5, 0, Math.PI * 2);
    ctx.ellipse(cx, cy + 4, 4, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frame 1: Spinning Golden Coin
  {
    const cx = frameSize * 1 + 48;
    const cy = 48;
    sticker(() => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24, 27, 0, 0, Math.PI * 2);
    }, '#fde047');
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 15, 18, 0, 0, Math.PI * 2);
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx, cy + 10);
    ctx.stroke();
  }

  // Frame 2: Tangerine Mystery '?' Block
  {
    const ox = frameSize * 2 + 21;
    const oy = 21;
    sticker(() => {
      ctx.beginPath();
      ctx.roundRect(ox, oy, 54, 54, 12);
    }, '#fb923c');
    ctx.fillStyle = '#171921';
    ctx.font = '900 32px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', ox + 27, oy + 29);
  }

  // Frame 3: Happy Star Power-Up
  {
    const cx = frameSize * 3 + 48;
    const cy = 49;
    sticker(() => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 29 : 14;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }, '#fef08a');
    ctx.fillStyle = '#171921';
    ctx.beginPath();
    ctx.arc(cx - 5, cy, 2.8, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frame 4: Coral Glossy Heart
  {
    const cx = frameSize * 4 + 48;
    const cy = 48;
    sticker(() => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 25);
      ctx.bezierCurveTo(cx - 32, cy + 6, cx - 30, cy - 22, cx - 13, cy - 22);
      ctx.bezierCurveTo(cx - 4, cy - 22, cx, cy - 14, cx, cy - 11);
      ctx.bezierCurveTo(cx, cy - 14, cx + 4, cy - 22, cx + 13, cy - 22);
      ctx.bezierCurveTo(cx + 30, cy - 22, cx + 32, cy + 6, cx, cy + 25);
      ctx.closePath();
    }, '#fb7185');
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 10, 6, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();
  }

  // Frame 5: Cheeky Pixel Ghost
  {
    const cx = frameSize * 5 + 48;
    const cy = 48;
    sticker(() => {
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + 22);
      ctx.lineTo(cx - 22, cy - 4);
      ctx.arc(cx, cy - 4, 22, Math.PI, 0, false);
      ctx.lineTo(cx + 22, cy + 22);
      ctx.lineTo(cx + 14, cy + 15);
      ctx.lineTo(cx + 7, cy + 22);
      ctx.lineTo(cx, cy + 15);
      ctx.lineTo(cx - 7, cy + 22);
      ctx.lineTo(cx - 14, cy + 15);
      ctx.closePath();
    }, '#f5f3ff');
    ctx.fillStyle = '#171921';
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 3, 3.5, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frame 6: Violet Arcade Gamepad
  {
    const ox = frameSize * 6 + 18;
    const oy = 28;
    sticker(() => {
      ctx.beginPath();
      ctx.roundRect(ox, oy, 60, 40, 18);
    }, '#c084fc');
    ctx.strokeStyle = '#171921';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(ox + 15, oy + 20);
    ctx.lineTo(ox + 25, oy + 20);
    ctx.moveTo(ox + 20, oy + 15);
    ctx.lineTo(ox + 20, oy + 25);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(ox + 42, oy + 17, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(ox + 48, oy + 23, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frame 7: Sky-Blue Crystal Gem
  {
    const cx = frameSize * 7 + 48;
    const cy = 48;
    sticker(() => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 27);
      ctx.lineTo(cx + 24, cy - 4);
      ctx.lineTo(cx, cy + 27);
      ctx.lineTo(cx - 24, cy - 4);
      ctx.closePath();
    }, '#38bdf8');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx + 10, cy - 4);
    ctx.lineTo(cx - 10, cy - 4);
    ctx.closePath();
    ctx.fill();
  }

  return { canvas, frameSize };
}

interface ToyActor {
  sprite: ImageObject;
  x: number;
  y: number;
  vx: number;
  vy: number;
  vr: number;
  radius: number;
  baseScale: number;
  squash: number;
  phase: number;
}

interface RippleRing {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

/**
 * Initializes the full-bleed KAPLAY spring-lime green interactive playground on the right of the Hero!
 */
function initGreenHeroPlayground() {
  const hostEl = document.getElementById('kp-green-stage-host');
  if (!hostEl) return null;

  const statEl = document.getElementById('kp-hero-stat');
  const comboEl = document.getElementById('kp-hero-combo');
  const modeBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-hero-mode]'));
  const burstBtn = document.getElementById('kp-hero-burst') as HTMLButtonElement | null;
  const sfxBtn = document.getElementById('kp-hero-sfx') as HTMLButtonElement | null;

  let mode: 'magnet' | 'gravity' | 'swarm' = 'magnet';
  let sfxEnabled = false;
  let interactions = 0;
  const { splash, coin, chime } = synthSplashAndChime();

  const TOY_COUNT = 32;
  const SWARM_COUNT = 180;

  class GreenHeroScene extends Scene {
    dpr = 1;
    vw = 720;
    vh = 620;
    texReady = false;

    root: Container | null = null;
    bgGfx!: Graphics;
    swarmBlitter!: BlitterObject;
    swarmBobs: Bob[] = [];
    toyLayer!: Container;
    mascotGroup!: Container;
    mascotImg!: ImageObject;
    eyeGfx!: Graphics;
    overlayGfx!: Graphics;
    particleGfx!: Graphics;

    toys: ToyActor[] = [];
    ripples: RippleRing[] = [];
    mascotScale = 1;

    pointerX = 360;
    pointerY = 310;
    prevPointerX = 360;
    prevPointerY = 310;
    pointerActive = false;
    pointerTrailTick = 0;

    draggedToy: ToyActor | null = null;
    dragStartX = 0;
    dragStartY = 0;

    swarmWorld = new SoaWorld(SWARM_COUNT + 8);
    sPos = this.swarmWorld.store(SwarmPos);
    sVel = this.swarmWorld.store(SwarmVel);
    sSort = new Int32Array(SWARM_COUNT + 8);
    sSpatial: SpatialHashGrid | null = null;
    sFlow: FlowFieldGrid | null = null;
    sIslets: Array<{ x: number; y: number; r: number }> = [];
    sGoal = { x: 360, y: 310 };
    sLastGoalKey = '';
    sSep = { x: 0, y: 0 };
    sWp: [number, number] = [0, 0];
    sTmp = { x: 0, y: 0 };

    particles = new ParticlePool({ capacity: 360 });
    juice = new JuiceController();
    statAccum = 0;

    create(): void {
      if (!this.texReady) {
        const mascotCanvas = bakeMascotCenterpiece(document);
        const mascotTex = this.textures.addCanvas('kp-hero-mascot', mascotCanvas);
        if (document.fonts?.ready) {
          document.fonts.ready.then(() => {
            const refreshed = bakeMascotCenterpiece(document);
            const dctx = mascotCanvas.getContext('2d');
            if (dctx) {
              dctx.clearRect(0, 0, mascotCanvas.width, mascotCanvas.height);
              dctx.drawImage(refreshed, 0, 0);
              if (mascotTex && typeof mascotTex.refresh === 'function') {
                mascotTex.refresh();
              } else {
                mascotTex?.source?.[0]?.update?.();
              }
            }
          });
        }

        const { canvas: toyCanvas, frameSize } = bakeStickerToyAtlas(document);
        this.textures.addSpriteSheet('kp-hero-toys', toyCanvas, {
          frameWidth: frameSize,
          frameHeight: frameSize,
        });

        const { canvas: pxCanvas, frameSize: pxSize } = bakeKaplayPixelSheet(document);
        const pxTex = this.textures.addSpriteSheet('kp-hero-swarm', pxCanvas, {
          frameWidth: pxSize,
          frameHeight: pxSize,
        });
        pxTex?.source[0]?.setFilter(FilterMode.NEAREST);
        this.texReady = true;
      }

      this.applyDprCamera();
      this.rebuild();
      this.syncModeVisuals();

      this.input.on('pointermove', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.onPointerMove(x, y);
      });

      this.input.on('pointerdown', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.onPointerDown(x, y);
      });

      this.input.on('pointerup', (p: { x: number; y: number }) => {
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.onPointerUp(x, y);
      });

      const ro = new ResizeObserver(() => {
        const nextW = Math.max(320, Math.round(hostEl.clientWidth || 720));
        const nextH = Math.max(460, Math.round(hostEl.clientHeight || 620));
        if (Math.abs(nextW - this.vw) >= 8 || Math.abs(nextH - this.vh) >= 8) {
          this.applyDprCamera();
          this.rebuild();
          this.syncModeVisuals();
        }
      });
      ro.observe(hostEl);
    }

    applyDprCamera(): void {
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      const vw = Math.max(320, Math.round(hostEl.clientWidth || 720));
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

    rebuild(): void {
      if (this.root) {
        this.root.destroy(true);
        this.root = null;
      }
      this.toys = [];
      this.swarmBobs = [];

      const vw = this.vw;
      const vh = this.vh;
      const isWide = vw >= 860;
      const isPhone = vw < 640;
      const cx = isWide ? Math.round(vw * 0.71) : Math.round(vw * 0.5);
      const cy = isWide ? Math.round(vh * 0.46) : Math.round(vh - 208);
      this.pointerX = cx + 70;
      this.pointerY = cy - 50;

      this.root = this.add.container(0, 0);
      this.bgGfx = this.add.graphics();
      this.swarmBlitter = this.add.blitter(0, 0, 'kp-hero-swarm');
      this.toyLayer = this.add.container(0, 0);

      // Centerpiece interactive HOLT Sea-Otter Mascot
      this.mascotGroup = this.add.container(cx, cy);
      const mascotBaseScale = isWide
        ? Math.min(0.86, Math.max(0.68, vw / 1320))
        : Math.min(0.56, Math.max(0.42, vw / 700));
      this.mascotScale = mascotBaseScale;
      this.mascotImg = this.add.image(0, 0, 'kp-hero-mascot');
      this.mascotImg.trackId = 'holt.hero.mascot';
      this.mascotImg.role = 'button';
      this.mascotImg.alt = 'Interactive HOLT Sea Otter Mascot';
      this.eyeGfx = this.add.graphics();
      this.mascotGroup.add([this.mascotImg, this.eyeGfx]);
      this.mascotGroup.setScale(mascotBaseScale);

      this.overlayGfx = this.add.graphics();
      this.particleGfx = this.add.graphics();

      this.root.add([
        this.bgGfx,
        this.swarmBlitter,
        this.toyLayer,
        this.mascotGroup,
        this.overlayGfx,
        this.particleGfx,
      ]);

      // Spawn crisp double-outlined physics sticker toys (16 on phone so layout stays airy, 32 on desktop)
      const activeToyCount = isPhone ? 16 : TOY_COUNT;
      for (let i = 0; i < activeToyCount; i++) {
        const ang = (i / activeToyCount) * Math.PI * 2 + (i % 3) * 0.19;
        const rx = isWide ? (i % 2 === 0 ? vw * 0.22 : vw * 0.27) : vw * 0.38;
        const ry = isWide ? (i % 2 === 0 ? vh * 0.31 : vh * 0.39) : 115;
        let tx = cx + Math.cos(ang) * rx;
        let ty = cy + Math.sin(ang) * ry;
        if (isWide && i < 8) {
          tx = 70 + i * 58;
          ty = i % 2 === 0 ? vh - 108 : 66;
        }
        tx = Math.max(42, Math.min(vw - 42, tx));
        ty = isWide ? Math.max(66, Math.min(vh - 82, ty)) : Math.max(vh - 345, Math.min(vh - 102, ty));
        const frame = i % 8;
        const spr = this.add.image(tx, ty, 'kp-hero-toys', frame);
        const baseScale = (isPhone ? 0.46 : 0.56) + (i % 3) * 0.06;
        spr.setScale(baseScale);
        spr.trackId = `holt.hero.toy-${i}`;
        this.toyLayer.add(spr);

        this.toys.push({
          sprite: spr,
          x: tx,
          y: ty,
          vx: Math.cos(ang + 1.3) * (36 + (i % 4) * 14),
          vy: Math.sin(ang + 1.3) * (36 + (i % 4) * 14),
          vr: ((i % 2 === 0 ? 1 : -1) * (0.4 + (i % 3) * 0.25)),
          radius: 26 * baseScale + 8,
          baseScale,
          squash: 0,
          phase: i * 0.7,
        });
      }

      // Initialize 180-otter SoaWorld + FlowFieldGrid for Swarm Mode!
      this.sIslets = [{ x: cx, y: cy + 8, r: Math.round(135 * mascotBaseScale) }];
      this.sSpatial = new SpatialHashGrid({
        width: vw,
        height: vh,
        cellSize: 28,
        maxItems: SWARM_COUNT + 8,
      });
      const grid = buildCircleObstacleGrid(this.sIslets, {
        width: vw,
        height: vh,
        cellSize: 24,
        wallMargin: 16,
        obstacleMargin: 10,
      });
      this.sFlow = new FlowFieldGrid(grid);

      while (this.swarmWorld.count < SWARM_COUNT) {
        const e = this.swarmWorld.spawn();
        const a = (e / SWARM_COUNT) * Math.PI * 2;
        this.sTmp.x = cx + Math.cos(a) * (150 + (e % 5) * 26);
        this.sTmp.y = cy + Math.sin(a) * (130 + (e % 4) * 24);
        resolveCircleObstacles(this.sTmp, 16, this.sIslets);
        this.swarmWorld.add(e, SwarmPos, {
          x: Math.max(24, Math.min(vw - 24, this.sTmp.x)),
          y: Math.max(58, Math.min(vh - 70, this.sTmp.y)),
          depth: this.sTmp.y,
        });
        this.swarmWorld.add(e, SwarmVel, { vx: 0, vy: 0 });
      }
      this.sPos = this.swarmWorld.store(SwarmPos);
      this.sVel = this.swarmWorld.store(SwarmVel);

      for (let i = 0; i < SWARM_COUNT; i++) {
        this.swarmBobs.push(this.swarmBlitter.create(0, 0, i % 2));
      }
      this.updateSwarmGoal(vw * 0.76, vh * 0.28);
    }

    updateSwarmGoal(x: number, y: number): void {
      this.sGoal.x = Math.max(28, Math.min(this.vw - 28, x));
      this.sGoal.y = Math.max(60, Math.min(this.vh - 72, y));
      resolveCircleObstacles(this.sGoal, 18, this.sIslets);
      const key = `${Math.floor(this.sGoal.x / 24)},${Math.floor(this.sGoal.y / 24)}`;
      if (key !== this.sLastGoalKey && this.sFlow) {
        this.sLastGoalKey = key;
        this.sFlow.compute(0, this.sGoal.x, this.sGoal.y);
      }
    }

    syncModeVisuals(): void {
      if (!this.root) return;
      const isSwarm = mode === 'swarm';
      this.toyLayer.visible = !isSwarm;
      this.swarmBlitter.visible = isSwarm;
      if (mode === 'gravity') {
        for (const toy of this.toys) {
          toy.vy = -180 - Math.random() * 220;
          toy.vx = (Math.random() - 0.5) * 240;
          toy.squash = 0.28;
        }
      }
    }

    boopMascot(x: number, y: number): void {
      interactions++;
      const s = this.mascotScale;
      this.tweens.spring({
        from: s * 0.84,
        to: s,
        velocity: 3.4,
        stiffness: 360,
        damping: 12,
        onUpdate: (v) => this.mascotGroup.setScale(v),
      });
      this.ripples.push({ x, y, r: 24, alpha: 0.95 });
      this.particles.burst(x, y - 24, {
        count: 32,
        speed: 240,
        color: 0xfde047,
        color2: 0xffffff,
        size: 5,
        life: 0.62,
        shape: PARTICLE_SPARKLE,
      });
      for (const toy of this.toys) {
        const dx = toy.x - x;
        const dy = toy.y - y;
        const d = Math.hypot(dx, dy) || 1;
        const push = Math.max(120, 340 - d * 0.5);
        toy.vx += (dx / d) * push;
        toy.vy += (dy / d) * push - (mode === 'gravity' ? 180 : 0);
        toy.vr += (Math.random() - 0.5) * 5;
        toy.squash = 0.32;
      }
      this.juice.shake(0.35);
      if (comboEl) {
        comboEl.textContent = `OTTER BOOP x${interactions}! · Drag or click toys!`;
      }
      if (sfxEnabled) {
        playPcm(interactions % 2 === 0 ? chime : coin, 0, 0.26);
      }
    }

    partyBurst(): void {
      const cx = this.mascotGroup?.x ?? this.vw * 0.5;
      const cy = this.mascotGroup?.y ?? this.vh * 0.46;
      this.boopMascot(cx, cy);
      if (mode === 'swarm') {
        this.updateSwarmGoal(
          80 + Math.random() * (this.vw - 160),
          80 + Math.random() * (this.vh - 160),
        );
      }
    }

    onPointerMove(x: number, y: number): void {
      const mvx = x - this.prevPointerX;
      const mvy = y - this.prevPointerY;
      this.prevPointerX = x;
      this.prevPointerY = y;
      this.pointerX = x;
      this.pointerY = y;
      this.pointerActive = true;

      if (mode === 'swarm') {
        this.updateSwarmGoal(x, y);
      } else if (!this.draggedToy) {
        // Magnetic tactile wave as mouse sweeps through toys!
        const speed = Math.hypot(mvx, mvy);
        for (const toy of this.toys) {
          const dx = toy.x - x;
          const dy = toy.y - y;
          const d = Math.hypot(dx, dy);
          if (d > 0.1 && d < 92) {
            const factor = (1 - d / 92) * Math.min(26, 8 + speed * 0.65);
            toy.vx += (dx / d) * factor + mvx * 0.35;
            toy.vy += (dy / d) * factor + mvy * 0.35;
            toy.vr += ((dx * mvy - dy * mvx) * 0.0025);
            toy.squash = Math.max(toy.squash, 0.22);
          }
        }
      }

      this.pointerTrailTick++;
      if (this.pointerTrailTick % 3 === 0) {
        this.particles.burst(x, y, {
          count: 2,
          speed: 45,
          color: 0xffffff,
          color2: 0xfef08a,
          size: 3.2,
          life: 0.34,
          shape: PARTICLE_SPARKLE,
        });
      }
    }

    onPointerDown(x: number, y: number): void {
      this.pointerX = x;
      this.pointerY = y;
      const cx = this.mascotGroup.x;
      const cy = this.mascotGroup.y;

      // Check centerpiece HOLT mascot hit
      if (Math.abs(x - cx) < 138 * this.mascotScale && Math.abs(y - cy) < 92 * this.mascotScale) {
        this.boopMascot(x, y);
        return;
      }

      if (mode !== 'swarm') {
        // Check if grabbing a sticker toy to pull & slingshot-bounce!
        for (let i = this.toys.length - 1; i >= 0; i--) {
          const toy = this.toys[i];
          if (Math.hypot(x - toy.x, y - toy.y) <= toy.radius + 16) {
            this.draggedToy = toy;
            this.dragStartX = toy.x;
            this.dragStartY = toy.y;
            toy.vx = 0;
            toy.vy = 0;
            toy.squash = 0.3;
            if (sfxEnabled) playPcm(coin, (x / this.vw - 0.5) * 1.1, 0.2);
            return;
          }
        }
      }

      // Clicked green turf: shockwave + impulse!
      interactions++;
      this.ripples.push({ x, y, r: 14, alpha: 0.9 });
      this.particles.burst(x, y, {
        count: 24,
        speed: 195,
        color: 0xffffff,
        color2: 0xfde047,
        size: 4.4,
        life: 0.52,
        shape: PARTICLE_SPARKLE,
      });
      this.particles.burst(x, y, {
        count: 10,
        speed: 95,
        color: 0x171921,
        size: 3.8,
        life: 0.42,
        shape: PARTICLE_BUBBLE,
      });

      if (mode === 'swarm') {
        this.updateSwarmGoal(x, y);
      } else {
        for (const toy of this.toys) {
          const dx = toy.x - x;
          const dy = toy.y - y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 260) {
            const f = (1 - d / 260) * 320;
            toy.vx += (dx / d) * f;
            toy.vy += (dy / d) * f - (mode === 'gravity' ? 210 : 0);
            toy.squash = 0.26;
          }
        }
      }

      this.juice.shake(0.24);
      if (comboEl) {
        comboEl.textContent = `Combo x${interactions} · Click HOLT otter or drag-fling any sticker!`;
      }
      if (sfxEnabled) {
        playPcm(splash, (x / this.vw - 0.5) * 1.1, 0.24);
      }
    }

    onPointerUp(x: number, _y: number): void {
      if (!this.draggedToy) return;
      const toy = this.draggedToy;
      this.draggedToy = null;
      interactions++;
      // True elastic slingshot: shoot OPPOSITE to the pull vector back through the anchor!
      const launchDx = this.dragStartX - toy.x;
      const launchDy = this.dragStartY - toy.y;
      const pullLen = Math.hypot(launchDx, launchDy);
      if (pullLen < 8) {
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.1;
        toy.vx = Math.cos(ang) * 560;
        toy.vy = Math.sin(ang) * 560;
      } else {
        toy.vx = Math.max(-1150, Math.min(1150, launchDx * 7.4));
        toy.vy = Math.max(-1150, Math.min(1150, launchDy * 7.4));
      }
      toy.vr = (launchDx >= 0 ? 1 : -1) * (5 + Math.min(8, pullLen * 0.05));
      toy.squash = 0.42;
      this.ripples.push({ x: this.dragStartX, y: this.dragStartY, r: 12, alpha: 0.9 });
      this.particles.burst(toy.x, toy.y, {
        count: 22,
        speed: 210,
        color: 0xfde047,
        color2: 0xffffff,
        size: 4.5,
        life: 0.5,
        shape: PARTICLE_SPARKLE,
      });
      this.juice.shake(Math.min(0.32, 0.1 + pullLen * 0.0015));
      if (comboEl) {
        comboEl.textContent = `SLINGSHOT x${interactions}! · Watch it ricochet!`;
      }
      if (sfxEnabled) {
        playPcm(chime, (x / this.vw - 0.5) * 1.1, 0.26);
      }
    }

    update(timeMs: number, deltaMs: number): void {
      const dt = Math.min(0.04, Math.max(0.001, deltaMs / 1000));
      const t = timeMs * 0.001;
      const vw = this.vw;
      const vh = this.vh;
      const mCx = this.mascotGroup.x;
      const mCy = this.mascotGroup.y;

      // 1. Subtle breathing & cursor tilt on centerpiece HOLT Sea-Otter Mascot + live eye tracking!
      const lookDx = this.pointerX - mCx;
      const lookDy = this.pointerY - mCy;
      const lookAng = Math.atan2(lookDy, lookDx);
      const pupilDist = Math.min(4.2, Math.hypot(lookDx, lookDy) * 0.025);
      const baseCy = vw >= 860 ? Math.round(vh * 0.46) : Math.round(vh - 208);
      this.mascotGroup.y = baseCy + Math.sin(t * 2.4) * 4;
      this.mascotGroup.rotation = Math.sin(t * 1.6) * 0.022 + Math.max(-0.04, Math.min(0.04, lookDx * 0.0001));

      // Draw live pupils inside the baked white eye sockets (-25, -42) and (+25, -42) in 520x300 local coords
      this.eyeGfx.clear();
      for (const sockX of [-25, 25]) {
        const sockY = -42;
        const px = sockX + Math.cos(lookAng) * pupilDist;
        const py = sockY + Math.sin(lookAng) * pupilDist;
        this.eyeGfx.fillStyle(0x171921, 1);
        this.eyeGfx.fillCircle(px, py, 5.8);
        this.eyeGfx.fillStyle(0xffffff, 1);
        this.eyeGfx.fillCircle(px - 1.8, py - 2, 2.1);
      }

      // 2. Step Interactive Sticker Toys OR 180-Otter Swarm
      const topWall = 58;
      const botWall = vw < 640 ? vh - 96 : vh - 68;
      const leftWall = 32;
      const rightWall = vw - 32;
      const mascotKeepout = 128 * this.mascotScale;

      if (mode !== 'swarm') {
        const isGravity = mode === 'gravity';
        for (let i = 0; i < this.toys.length; i++) {
          const a = this.toys[i];
          if (a === this.draggedToy) {
            const pdx = this.pointerX - this.dragStartX;
            const pdy = this.pointerY - this.dragStartY;
            const pd = Math.hypot(pdx, pdy);
            const maxPull = 185;
            const targetX = pd > maxPull ? this.dragStartX + (pdx / pd) * maxPull : this.pointerX;
            const targetY = pd > maxPull ? this.dragStartY + (pdy / pd) * maxPull : this.pointerY;
            a.x += (targetX - a.x) * Math.min(1, dt * 24);
            a.y += (targetY - a.y) * Math.min(1, dt * 24);
            a.sprite.x = a.x;
            a.sprite.y = a.y;
            const stretch = Math.min(0.28, pd / 650);
            a.sprite.rotation = Math.atan2(this.dragStartY - a.y, this.dragStartX - a.x);
            a.sprite.setScale(a.baseScale * (1.15 + stretch), a.baseScale * (1.05 - stretch * 0.5));
            continue;
          }

          if (isGravity) {
            a.vy += 680 * dt;
            a.vx *= Math.pow(0.995, dt * 60);
          } else {
            const ox = a.x - mCx;
            const oy = a.y - mCy;
            const od = Math.hypot(ox, oy) || 1;
            const spd = Math.hypot(a.vx, a.vy);
            if (spd < 95) {
              a.vx += (-oy / od) * 14 * dt + Math.cos(t * 1.4 + a.phase) * 12 * dt;
              a.vy += (ox / od) * 14 * dt + Math.sin(t * 1.7 + a.phase) * 12 * dt;
              if (vw >= 860 && a.x < 520 && a.y > 84 && a.y < 525) {
                a.vx += 135 * dt;
              } else if (vw < 860 && a.y < vh - 350) {
                a.vy += 155 * dt;
              }
            } else {
              a.vx *= Math.pow(0.9965, dt * 60);
              a.vy *= Math.pow(0.9965, dt * 60);
            }
          }

          a.x += a.vx * dt;
          a.y += a.vy * dt;

          let hitWall = false;
          if (a.x < leftWall) {
            a.x = leftWall;
            a.vx = Math.abs(a.vx) * 0.92;
            hitWall = true;
          } else if (a.x > rightWall) {
            a.x = rightWall;
            a.vx = -Math.abs(a.vx) * 0.92;
            hitWall = true;
          }
          if (a.y < topWall) {
            a.y = topWall;
            a.vy = Math.abs(a.vy) * 0.92;
            hitWall = true;
          } else if (a.y > botWall) {
            a.y = botWall;
            a.vy = isGravity
              ? -Math.max(210, Math.abs(a.vy) * 0.86)
              : -Math.abs(a.vy) * 0.92;
            hitWall = true;
          }
          if (hitWall) {
            const impact = Math.hypot(a.vx, a.vy);
            a.squash = Math.min(0.42, 0.18 + impact * 0.0003);
            if (impact > 260) {
              this.particles.burst(a.x, a.y, {
                count: 8,
                speed: 120,
                color: 0xffffff,
                color2: 0xfde047,
                size: 3.5,
                life: 0.32,
                shape: PARTICLE_SPARKLE,
              });
              if (sfxEnabled) playPcm(coin, (a.x / vw - 0.5) * 1.1, 0.14);
            }
          }

          // Elastic 0.94 bounce off central HOLT mascot island
          const mdx = a.x - mCx;
          const mdy = a.y - mCy;
          const md = Math.hypot(mdx, mdy) || 1;
          const minM = mascotKeepout + a.radius * 0.65;
          if (md < minM) {
            const nx = mdx / md;
            const ny = mdy / md;
            a.x = mCx + nx * minM;
            a.y = mCy + ny * minM;
            const vn = a.vx * nx + a.vy * ny;
            if (vn < 0) {
              a.vx -= 1.94 * vn * nx;
              a.vy -= 1.94 * vn * ny;
              a.squash = 0.32;
            }
          }
        }

        // Elastic pairwise toy-to-toy collisions!
        for (let i = 0; i < this.toys.length; i++) {
          const a = this.toys[i];
          for (let j = i + 1; j < this.toys.length; j++) {
            const b = this.toys[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.radius + b.radius;
            const d2 = dx * dx + dy * dy;
            if (d2 > 0.01 && d2 < minDist * minDist) {
              const d = Math.sqrt(d2);
              const nx = dx / d;
              const ny = dy / d;
              const overlap = (minDist - d) * 0.5;
              if (a !== this.draggedToy) {
                a.x -= nx * overlap;
                a.y -= ny * overlap;
              }
              if (b !== this.draggedToy) {
                b.x += nx * overlap;
                b.y += ny * overlap;
              }
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const sepVel = rvx * nx + rvy * ny;
              if (sepVel < 0) {
                const imp = -sepVel * 0.92;
                a.vx -= imp * nx;
                a.vy -= imp * ny;
                b.vx += imp * nx;
                b.vy += imp * ny;
                a.squash = Math.max(a.squash, 0.2);
                b.squash = Math.max(b.squash, 0.2);
              }
            }
          }
        }

        // Apply squash-and-stretch + spin to sprites
        for (const a of this.toys) {
          if (a === this.draggedToy) continue;
          a.squash *= Math.pow(0.84, dt * 60);
          a.vr *= Math.pow(0.988, dt * 60);
          a.sprite.x = a.x;
          a.sprite.y = a.y;
          a.sprite.rotation += a.vr * dt;
          const sx = a.baseScale * (1 + a.squash);
          const sy = a.baseScale * Math.max(0.7, 1 - a.squash * 0.85);
          a.sprite.setScale(sx, sy);
        }
      } else {
        // Swarm mode: 180 SoA sea otters streaming via FlowFieldGrid + SpatialHashGrid!
        const n = this.swarmWorld.count;
        this.sSpatial?.rebuild(n, this.sPos.x, this.sPos.y);
        for (let s = 0; s < n; s++) {
          let px = this.sPos.x[s];
          let py = this.sPos.y[s];
          let vx = this.sVel.vx[s];
          let vy = this.sVel.vy[s];
          let dx = 0;
          let dy = 0;
          const wp = this.sFlow?.sample(0, px, py, this.sGoal.x, this.sGoal.y, undefined, {
            out: this.sWp,
          });
          if (wp) {
            const rx = wp[0] - px;
            const ry = wp[1] - py;
            const d = Math.hypot(rx, ry) || 1;
            dx = rx / d;
            dy = ry / d;
          }
          const gd = Math.hypot(this.sGoal.x - px, this.sGoal.y - py);
          if (gd < 54 && gd > 1) {
            dx = -(this.sGoal.y - py) / gd;
            dy = (this.sGoal.x - px) / gd;
          }
          if (this.sSpatial) {
            this.sSpatial.accumulateSeparation(s, px, py, 20, this.sPos.x, this.sPos.y, this.sSep, 1);
            dx += this.sSep.x * 2.1;
            dy += this.sSep.y * 2.1;
          }
          vx += (dx * 135 - vx) * Math.min(1, dt * 4.5);
          vy += (dy * 135 - vy) * Math.min(1, dt * 4.5);
          px += vx * dt;
          py += vy * dt;
          this.sTmp.x = px;
          this.sTmp.y = py;
          resolveCircleObstacles(this.sTmp, 16, this.sIslets);
          this.sPos.x[s] = Math.max(leftWall, Math.min(rightWall, this.sTmp.x));
          this.sPos.y[s] = Math.max(topWall, Math.min(botWall, this.sTmp.y));
          this.sPos.depth[s] = this.sPos.y[s];
          this.sVel.vx[s] = vx;
          this.sVel.vy[s] = vy;
        }

        for (let i = 0; i < n; i++) this.sSort[i] = i;
        sortSlotsByDepth(this.sSort, n, this.sPos.depth);
        const tex = this.textures.get('kp-hero-swarm');
        for (let i = 0; i < n; i++) {
          const s = this.sSort[i];
          const bob = this.swarmBobs[i];
          if (!bob) continue;
          bob.frame = tex.get(Math.floor(t * 5 + s) % 2);
          bob.x = Math.round(this.sPos.x[s] - 32);
          bob.y = Math.round(this.sPos.y[s] - 32);
        }
      }

      // 3. Draw Lush KAPLAY Spring-Lime Green Backdrop + Organic Contours + Contact Shadows
      this.juice.tick(deltaMs, timeMs);
      const cam = this.cameras.main;
      const ox = cam.width / 2;
      const oy = cam.height / 2;
      cam.setScroll(ox / this.dpr - ox + this.juice.ox, oy / this.dpr - oy + this.juice.oy);

      const bg = this.bgGfx;
      bg.clear();
      // Signature KAPLAY Spring-Lime Green (#a6e236)
      bg.fillStyle(0xa6e236, 1);
      bg.fillRect(0, 0, vw, vh);

      // Playful darker-lime organic contour patches across the full-bleed stage
      bg.fillStyle(0x96d326, 0.72);
      bg.fillCircle(vw * 0.08, vh * 0.16, 150);
      bg.fillCircle(vw * 0.52, vh * 0.18, 130);
      bg.fillCircle(vw * 0.9, vh * 0.24, 175);
      bg.fillCircle(vw * 0.84, vh * 0.82, 165);
      bg.fillCircle(vw * 0.38, vh * 0.86, 140);

      // Crisp game-turf grid lines
      bg.lineStyle(1, 0x82be19, 0.42);
      for (let gx = 36; gx < vw; gx += 36) bg.lineBetween(gx, 0, gx, vh);
      for (let gy = 36; gy < vh; gy += 36) bg.lineBetween(0, gy, vw, gy);

      // Soft ground contact shadow beneath centerpiece HOLT mascot (never hard brutal shadow!)
      bg.fillStyle(0x55830b, 0.28);
      bg.fillCircle(mCx, mCy + 78 * this.mascotScale, 118 * this.mascotScale);

      if (mode !== 'swarm') {
        bg.fillStyle(0x55830b, 0.22);
        for (const toy of this.toys) {
          bg.fillCircle(toy.x, toy.y + toy.radius * 0.65, toy.radius * 0.72);
        }
      }

      // 4. Overlay Ripples & Slingshot Aim Line
      const ov = this.overlayGfx;
      ov.clear();
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.r += 240 * dt;
        rp.alpha -= 1.65 * dt;
        if (rp.alpha <= 0) {
          this.ripples.splice(i, 1);
          continue;
        }
        ov.lineStyle(3, 0xffffff, rp.alpha);
        ov.strokeCircle(rp.x, rp.y, rp.r);
      }

      if (this.draggedToy) {
        const ax = this.dragStartX;
        const ay = this.dragStartY;
        const tx = this.draggedToy.x;
        const ty = this.draggedToy.y;
        const ldx = ax - tx;
        const ldy = ay - ty;
        const llen = Math.hypot(ldx, ldy);
        const px = llen > 1 ? (-ldy / llen) * 7 : 0;
        const py = llen > 1 ? (ldx / llen) * 7 : 0;

        // Twin taut slingshot bands
        ov.lineStyle(4, 0x171921, 0.92);
        ov.lineBetween(ax + px, ay + py, tx, ty);
        ov.lineBetween(ax - px, ay - py, tx, ty);
        ov.fillStyle(0xffffff, 1);
        ov.fillCircle(ax, ay, 7);
        ov.lineStyle(2.5, 0x171921, 1);
        ov.strokeCircle(ax, ay, 7);

        // Aiming trajectory preview dots shooting FORWARD from anchor!
        if (llen > 8) {
          for (let d = 1; d <= 6; d++) {
            const dotX = ax + ldx * (d * 0.34);
            const dotY = ay + ldy * (d * 0.34);
            const r = Math.max(2.5, 6.2 - d * 0.55);
            ov.fillStyle(0x171921, 0.9 - d * 0.1);
            ov.fillCircle(dotX, dotY, r + 1.8);
            ov.fillStyle(0xfde047, 1 - d * 0.1);
            ov.fillCircle(dotX, dotY, r);
          }
        }
      }

      if (mode === 'swarm') {
        ov.lineStyle(2.5, 0x171921, 0.75);
        ov.strokeCircle(this.sGoal.x, this.sGoal.y, 18 + Math.sin(t * 5) * 3);
      }

      this.particles.step(dt);
      this.particleGfx.clear();
      drawParticlePool(this.particleGfx, this.particles, timeMs);

      this.statAccum += deltaMs;
      if (this.statAccum >= 320 && statEl) {
        this.statAccum = 0;
        const backend = this.game.renderer?.type === WEBGL ? 'WebGL2' : 'Canvas2D';
        const fseq = this.game.clock?.frameSeq ?? 0;
        const label =
          mode === 'swarm'
            ? `${backend} · ${SWARM_COUNT} SoA Otters · frame #${fseq}`
            : `${backend} · ${this.toys.length} Physics Stickers · frame #${fseq}`;
        statEl.textContent = label;
      }
    }
  }

  const scene = new GreenHeroScene();
  const game = new Game({
    type: AUTO,
    parent: hostEl,
    width: Math.max(320, hostEl.clientWidth || 720),
    height: Math.max(460, hostEl.clientHeight || 620),
    backgroundColor: '#a6e236',
    antialias: true,
    scene,
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = (btn.dataset.heroMode || 'magnet') as 'magnet' | 'gravity' | 'swarm';
      mode = next;
      modeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      scene.syncModeVisuals();
      if (comboEl) {
        comboEl.textContent =
          next === 'swarm'
            ? '180 SoA Otters chasing your cursor via FlowFieldGrid!'
            : next === 'gravity'
              ? 'Bouncy Arcade Gravity! Click or drag-toss stickers!'
              : 'Move, drag-fling & click anywhere!';
      }
      if (sfxEnabled) playPcm(coin, 0, 0.22);
    });
  });

  burstBtn?.addEventListener('click', () => {
    scene.partyBurst();
  });

  sfxBtn?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    sfxBtn.classList.toggle('is-on', sfxEnabled);
    sfxBtn.textContent = sfxEnabled ? '8-Bit SFX: ON' : '8-Bit SFX: OFF';
    if (sfxEnabled) playPcm(chime, 0, 0.24);
  });

  return { game, scene };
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
