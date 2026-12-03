import {
  AUTO,
  Game,
  Scene,
  WEBGL,
  type Container,
  type Graphics,
  type PanelObject,
  type TextObject,
} from '@holtjs/stage2d';
import { SoaWorld, defineComponent, sortSlotsByDepth } from '@holtjs/stage2d/ecs';
import { SpatialHashGrid } from '@holtjs/stage2d/spatial';
import { FlowFieldGrid, buildCircleObstacleGrid } from '@holtjs/stage2d/nav';
import { resolveCircleObstacles, knockbackDecay, stepKnockback } from '@holtjs/stage2d/hit';
import {
  ParticlePool,
  AmbientEmitterPool,
  JuiceController,
  drawParticlePool,
  PARTICLE_SPARKLE,
  PARTICLE_BUBBLE,
} from '@holtjs/stage2d/particles';
import { buildSceneDigest } from '@holtjs/stage2d/trace';
import { createSurfaceTree, computeSurfaceDomZ } from '@holtjs/stage2d/surfaces';
import {
  renderFoley,
  buildStepWoodFoley,
  buildStepGrassFoley,
  buildStepStoneFoley,
  buildSwimStrokeFoley,
  buildDiveInFoley,
  renderVoices,
  tune,
} from '@holtjs/stage2d/audio';

const Pos = defineComponent('Pos', { x: 'f32', y: 'f32', depth: 'f32' });
const Vel = defineComponent('Vel', { vx: 'f32', vy: 'f32' });
const Knock = defineComponent('Knock', { kx: 'f32', ky: 'f32' });
const Agent = defineComponent('Agent', { colorIdx: 'u8', radius: 'f32', flash: 'f32' });

const AGENT_COLORS = [0xffd866, 0x67d4ff, 0x7ee7a8, 0xf7b980, 0x9cd6ff] as const;

interface Obstacle {
  x: number;
  y: number;
  r: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

let sharedAudioCtx: AudioContext | null = null;
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new Ctor();
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playPcm(samples: Float32Array, pan = 0, gain = 0.45): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const buf = ctx.createBuffer(1, samples.length, 44100);
  buf.getChannelData(0).set(samples);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gainNode = ctx.createGain();
  gainNode.gain.value = gain;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    src.connect(panner);
    panner.connect(gainNode);
  } else {
    src.connect(gainNode);
  }
  gainNode.connect(ctx.destination);
  src.start();
}

/** Safe DOM syntax highlighter for JSON (zero innerHTML). */
function renderJsonInto(pre: HTMLElement, value: unknown, highlightTokens: Set<string>): void {
  const json = JSON.stringify(value, null, 2);
  const frag = document.createDocumentFragment();
  const tokenRe = /("(?:\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\],:])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(json)) !== null) {
    if (m.index > last) {
      frag.appendChild(document.createTextNode(json.slice(last, m.index)));
    }
    const raw = m[0];
    const span = document.createElement('span');
    if (raw.startsWith('"') && raw.endsWith(':')) {
      span.className = 'jt-key';
    } else if (raw.startsWith('"')) {
      const inner = raw.slice(1, -1);
      span.className = highlightTokens.has(inner) ? 'jt-str jt-hl' : 'jt-str';
    } else if (raw === 'true' || raw === 'false') {
      span.className = raw === 'true' && highlightTokens.has('__TRUE__') ? 'jt-bool jt-hl' : 'jt-bool';
    } else if (raw === 'null') {
      span.className = 'jt-null';
    } else if (/^-?\d/.test(raw)) {
      span.className = 'jt-num';
    } else {
      span.className = 'jt-punct';
    }
    span.textContent = raw;
    frag.appendChild(span);
    last = m.index + raw.length;
  }
  if (last < json.length) {
    frag.appendChild(document.createTextNode(json.slice(last)));
  }
  pre.replaceChildren(frag);
}

export function initHoltHomeLabs(): void {
  initCopyButtons();
  const heroController = initHeroAndTracingLab();
  initSdfShaderLab();
  initFoleyLab();

  // Expose live handles for automated browser inspection
  (window as unknown as Record<string, unknown>).__holtHome = heroController;
}

function initCopyButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copyText ?? '';
      if (!text) return;
      try {
        await navigator.clipboard?.writeText(text);
      } catch {
        // Fallback no-op in non-secure/headless context
      }
      const label = btn.querySelector<HTMLElement>('[data-copy-label]');
      const prev = label?.textContent ?? '';
      btn.classList.add('is-copied');
      if (label) label.textContent = 'Copied';
      window.setTimeout(() => {
        btn.classList.remove('is-copied');
        if (label) label.textContent = prev;
      }, 1500);
    });
  });
}

function initHeroAndTracingLab() {
  const hostEl = document.getElementById('hero-canvas-host');
  if (!hostEl) return null;

  const hudFps = document.getElementById('hud-fps');
  const hudBackend = document.getElementById('hud-backend');
  const hudDraws = document.getElementById('hud-draws');
  const hudEntities = document.getElementById('hud-entities');
  const hudTris = document.getElementById('hud-tris');

  const traceJsonPre = document.getElementById('trace-json-pre');
  const traceFrameEl = document.getElementById('trace-frame-seq');
  const tracePiiBadge = document.getElementById('trace-pii-badge');
  const traceWorldBadge = document.getElementById('trace-world-badge');
  const btnModal = document.getElementById('trace-toggle-modal') as HTMLButtonElement | null;
  const btnModalState = document.getElementById('trace-modal-state');
  const btnPii = document.getElementById('trace-toggle-pii') as HTMLButtonElement | null;
  const btnPiiState = document.getElementById('trace-pii-state');
  const btnPopover = document.getElementById('trace-toggle-popover') as HTMLButtonElement | null;
  const btnPopoverState = document.getElementById('trace-popover-state');
  const btnTracePause = document.getElementById('trace-pause-btn') as HTMLButtonElement | null;
  const btnTraceCopy = document.getElementById('trace-copy-btn') as HTMLButtonElement | null;

  const btnFlowToggle = document.getElementById('hero-flow-toggle') as HTMLButtonElement | null;
  const btnShockwave = document.getElementById('hero-shockwave-btn') as HTMLButtonElement | null;
  const btnAudioToggle = document.getElementById('hero-audio-toggle') as HTMLButtonElement | null;
  const countButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-entity-count]'));

  const surfaces = createSurfaceTree();
  surfaces.register({
    id: 'holt.hero.world',
    band: 'world',
    scope: 'map',
    barrier: 'none',
  });
  surfaces.register({
    id: 'holt.hero.hud',
    band: 'hud',
    scope: 'map',
    barrier: 'none',
  });

  let modalOpen = false;
  let modalDisposer: (() => void) | null = null;
  let popoverOpen = false;
  let popoverDisposer: (() => void) | null = null;
  let piiInjected = false;
  let tracePaused = false;
  let audioEnabled = false;
  let lastDigestObj: unknown = null;

  const divePcm = renderFoley(buildDiveInFoley(1), 44100);
  const chimePcm = renderVoices(
    tune(
      [
        ['e5', 1],
        ['g5', 1],
        ['b5', 1.4],
      ],
      0.055,
      { w: 'tri', a: 0.004, h: 0.015, d: 0.12, vol: 0.28 },
    ),
    44100,
  );

  const surfaceDigestSource = {
    active: () => surfaces.active(),
    topBarrier: () => surfaces.topBarrier(),
    isWorldBlocked: () => surfaces.isWorldBlocked(),
    domZ: () => Object.fromEntries(computeSurfaceDomZ(surfaces.active())),
    activeFocus: () => ({
      tag: modalOpen ? 'dialog' : 'canvas',
      ui: modalOpen ? 'holt.demo.modal' : 'holt.hero.world',
      role: modalOpen ? 'dialog' : 'application',
    }),
  };

  class HeroStageScene extends Scene {
    dpr = 1;
    vw = 960;
    vh = 440;
    flowEnabled = true;
    targetCount = 300;
    fpsSmooth = 60;
    hudAccum = 0;
    digestAccum = 0;

    world = new SoaWorld(1600);
    pos = this.world.store(Pos);
    vel = this.world.store(Vel);
    knock = this.world.store(Knock);
    agent = this.world.store(Agent);
    sortBuf = new Int32Array(1600);

    spatial: SpatialHashGrid | null = null;
    flowField: FlowFieldGrid | null = null;
    obstacles: Obstacle[] = [];
    beacon = { x: 480, y: 220 };
    lastBeaconCell = '';
    tmpPos = { x: 0, y: 0 };
    tmpKb = { x: 0, y: 0 };
    sepOut = { x: 0, y: 0 };
    flowWp: [number, number] = [0, 0];

    particles = new ParticlePool({ capacity: 320 });
    ambient = new AmbientEmitterPool(this.particles);
    juice = new JuiceController();
    shockwaves: Shockwave[] = [];

    root: Container | null = null;
    bgGfx!: Graphics;
    entityGfx!: Graphics;
    particleGfx!: Graphics;
    piiPanel!: PanelObject;
    piiText!: TextObject;
    modalGroup!: Container;
    modalPanel!: PanelObject;
    modalTitle!: TextObject;
    modalSub!: TextObject;
    popoverGroup!: Container;
    popoverPanel!: PanelObject;
    popoverTitle!: TextObject;

    create(): void {
      this.applyDprCamera();
      this.rebuildWorld();
      this.setEntityCount(this.targetCount);

      this.input.on('pointermove', (p: { x: number; y: number }) => {
        if (surfaces.isWorldBlocked()) return;
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        if (x > 16 && x < this.vw - 16 && y > 48 && y < this.vh - 16) {
          this.setBeacon(x, y);
        }
      });

      this.input.on('pointerdown', (p: { x: number; y: number }) => {
        if (surfaces.isWorldBlocked()) return;
        const x = p.x / this.dpr;
        const y = p.y / this.dpr;
        this.setBeacon(x, y);
        this.triggerShockwave(x, y);
      });

      const ro = new ResizeObserver(() => {
        const nextW = Math.max(320, Math.round(hostEl.clientWidth || 960));
        if (Math.abs(nextW - this.vw) >= 8) {
          this.applyDprCamera();
          this.rebuildWorld();
        }
      });
      ro.observe(hostEl);

      refreshTracingUi(this, true);
    }

    applyDprCamera(): void {
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      const vw = Math.max(320, Math.round(hostEl.clientWidth || 960));
      const vh = Math.max(320, Math.round(hostEl.clientHeight || 440));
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

    rebuildWorld(): void {
      if (this.root) {
        this.root.destroy(true);
        this.root = null;
      }

      const vw = this.vw;
      const vh = this.vh;
      this.root = this.add.container(0, 0);

      this.bgGfx = this.add.graphics();
      this.entityGfx = this.add.graphics();
      this.particleGfx = this.add.graphics();
      this.root.add([this.bgGfx, this.entityGfx, this.particleGfx]);

      const rBase = Math.max(26, Math.min(44, Math.min(vw, vh) * 0.095));
      this.obstacles = [
        { x: vw * 0.24, y: vh * 0.36, r: rBase },
        { x: vw * 0.74, y: vh * 0.34, r: rBase * 0.94 },
        { x: vw * 0.36, y: vh * 0.72, r: rBase * 0.88 },
        { x: vw * 0.65, y: vh * 0.68, r: rBase * 1.04 },
      ];

      this.spatial = new SpatialHashGrid({
        width: vw,
        height: vh,
        cellSize: 22,
        maxItems: 1600,
      });

      const baked = buildCircleObstacleGrid(this.obstacles, {
        width: vw,
        height: vh,
        cellSize: 30,
        wallMargin: 10,
        obstacleMargin: 8,
      });
      this.flowField = new FlowFieldGrid(baked);
      this.lastBeaconCell = '';
      this.setBeacon(vw * 0.5, vh * 0.5);

      this.ambient.setEmitters(
        this.obstacles.map((ob, idx) => ({
          id: `reef-${idx}`,
          kind: 'firefly',
          x: ob.x,
          y: ob.y,
          radius: ob.r + 18,
          rate: 2.6,
          color: idx % 2 === 0 ? 0xffd866 : 0x67d4ff,
        })),
      );

      // Privacy probe HUD node inside the live WebGL2 canvas
      const probeY = vh - 46;
      this.piiPanel = this.add.panel(14, probeY, 316, 32, {
        fillColor: 0x0d1622,
        fillAlpha: 0.84,
        borderColor: 0x67d4ff,
        borderAlpha: 0.32,
        borderWidth: 1,
        radius: 9,
      });
      this.piiPanel.trackId = 'holt.hero.pii-probe';
      this.piiPanel.role = 'status';
      this.piiPanel.alt = 'Canvas privacy probe pill';
      this.piiPanel.surface = 'holt.hero.hud';

      this.piiText = this.add.text(24, probeY + 9, this.currentProbeString(), {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11px',
        color: piiInjected ? '#ffb59e' : '#b8d7f5',
        resolution: this.dpr,
      });
      this.piiText.trackId = 'holt.hero.pii-text';
      this.piiText.role = 'status';
      this.piiText.alt = 'Redacted text object';
      this.piiText.surface = 'holt.hero.hud';
      this.root.add([this.piiPanel, this.piiText]);

      // Popover surface node (SURFACE_BAND.popover = 700), center-anchored for smooth spring scale
      const pw = 232;
      const ph = 68;
      this.popoverGroup = this.add.container(vw - 14 - pw / 2, 56 + ph / 2);
      this.popoverGroup.visible = popoverOpen;
      this.popoverPanel = this.add.panel(-pw / 2, -ph / 2, pw, ph, {
        fillColor: 0x101c2c,
        fillAlpha: 0.94,
        borderColor: 0x67d4ff,
        borderAlpha: 0.65,
        borderWidth: 1.5,
        radius: 12,
        topGlintHeight: 2,
        topGlintColor: 0x67d4ff,
        topGlintAlpha: 0.45,
      });
      this.popoverPanel.trackId = 'holt.demo.inspector';
      this.popoverPanel.role = 'complementary';
      this.popoverPanel.alt = 'Floating inspector popover';
      this.popoverPanel.surface = 'holt.demo.inspector';

      this.popoverTitle = this.add.text(-pw / 2 + 14, -ph / 2 + 14, 'SURFACE_BAND.popover (700)\nNon-blocking stacked inspector', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11px',
        color: '#bfeaff',
        resolution: this.dpr,
      });
      this.popoverTitle.trackId = 'holt.demo.inspector.label';
      this.popoverTitle.role = 'note';
      this.popoverTitle.alt = 'Popover inspector summary';
      this.popoverTitle.surface = 'holt.demo.inspector';
      this.popoverGroup.add([this.popoverPanel, this.popoverTitle]);
      this.root.add(this.popoverGroup);

      // Modal barrier node (SURFACE_BAND.modal = 600, barrier: 'modal'), center-anchored
      const mw = Math.min(416, vw - 48);
      const mh = 114;
      this.modalGroup = this.add.container(Math.round(vw / 2), Math.round(vh / 2));
      this.modalGroup.visible = modalOpen;
      this.modalPanel = this.add.panel(-mw / 2, -mh / 2, mw, mh, {
        fillColor: 0x0d1521,
        fillAlpha: 0.95,
        borderColor: 0xffd866,
        borderAlpha: 0.85,
        borderWidth: 2,
        radius: 14,
        topGlintHeight: 2,
        topGlintColor: 0xffd866,
        topGlintAlpha: 0.55,
      });
      this.modalPanel.trackId = 'holt.demo.modal';
      this.modalPanel.role = 'dialog';
      this.modalPanel.alt = 'Active modal input barrier';
      this.modalPanel.surface = 'holt.demo.modal';

      this.modalTitle = this.add.text(-mw / 2 + 18, -mh / 2 + 18, 'MODAL BARRIER ACTIVE · band=600', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffd866',
        resolution: this.dpr,
      });
      this.modalTitle.trackId = 'holt.demo.modal.title';
      this.modalTitle.role = 'heading';
      this.modalTitle.alt = 'Modal barrier heading';
      this.modalTitle.surface = 'holt.demo.modal';

      this.modalSub = this.add.text(
        -mw / 2 + 18,
        -mh / 2 + 44,
        'surfaces.isWorldBlocked() === true\nWorld pointer steering paused cleanly.\nInspect topBarrier & domZ below.',
        {
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: '12px',
          color: '#c9d7e6',
          padding: { left: 0, right: 8, top: 0, bottom: 2 },
          resolution: this.dpr,
        },
      );
      this.modalSub.trackId = 'holt.demo.modal.body';
      this.modalSub.role = 'note';
      this.modalSub.alt = 'Modal barrier status description';
      this.modalSub.surface = 'holt.demo.modal';

      this.modalGroup.add([this.modalPanel, this.modalTitle, this.modalSub]);
      this.root.add(this.modalGroup);
      this.syncProbeVisual();
    }

    currentProbeString(): string {
      return piiInjected
        ? 'TextObject: SECRET alice@corp.io · sk_live_9482'
        : 'TextObject: public_status = "harbor_ready"';
    }

    syncProbeVisual(): void {
      if (!this.piiText || !this.piiPanel) return;
      this.piiText.setText(this.currentProbeString());
      this.piiText.setColor(piiInjected ? '#ffb39b' : '#b8d7f5');
      const targetW = Math.min(this.vw - 28, Math.max(300, Math.ceil(this.piiText.width) + 24));
      this.piiPanel.setSize(targetW, 32);
      this.piiPanel.setBorderStyle(1, piiInjected ? 0xff8c7a : 0x67d4ff, piiInjected ? 0.65 : 0.32);
    }

    animateOverlay(group: Container, visible: boolean): void {
      if (!group) return;
      group.visible = visible;
      if (visible) {
        this.tweens.spring({
          from: 0.9,
          to: 1,
          velocity: 2.4,
          stiffness: 340,
          damping: 18,
          onUpdate: (v) => {
            group.setScale(v);
          },
        });
      }
    }

    setEntityCount(target: number): void {
      this.targetCount = Math.max(60, Math.min(1500, target));
      const vw = this.vw;
      const vh = this.vh;
      while (this.world.count < this.targetCount) {
        const idx = this.world.count;
        const e = this.world.spawn();
        const rad = idx < 400 ? 4.2 + (idx % 3) * 0.7 : 3.2 + (idx % 3) * 0.55;
        this.tmpPos.x = 24 + Math.random() * (vw - 48);
        this.tmpPos.y = 54 + Math.random() * (vh - 104);
        resolveCircleObstacles(this.tmpPos, rad + 2, this.obstacles);
        this.world.add(e, Pos, { x: this.tmpPos.x, y: this.tmpPos.y, depth: this.tmpPos.y });
        this.world.add(e, Vel, {
          vx: (Math.random() - 0.5) * 44,
          vy: (Math.random() - 0.5) * 44,
        });
        this.world.add(e, Knock, { kx: 0, ky: 0 });
        this.world.add(e, Agent, {
          colorIdx: idx % AGENT_COLORS.length,
          radius: rad,
          flash: 0,
        });
      }
      while (this.world.count > this.targetCount) {
        const last = this.world.entityAt(this.world.count - 1);
        this.world.despawn(last);
      }
      this.pos = this.world.store(Pos);
      this.vel = this.world.store(Vel);
      this.knock = this.world.store(Knock);
      this.agent = this.world.store(Agent);
      if (this.sortBuf.length < this.world.capacity) {
        this.sortBuf = new Int32Array(this.world.capacity);
      }
    }

    setBeacon(x: number, y: number): void {
      this.beacon.x = Math.max(24, Math.min(this.vw - 24, x));
      this.beacon.y = Math.max(54, Math.min(this.vh - 54, y));
      if (this.obstacles.length > 0) {
        resolveCircleObstacles(this.beacon, 16, this.obstacles);
        this.beacon.x = Math.max(24, Math.min(this.vw - 24, this.beacon.x));
        this.beacon.y = Math.max(54, Math.min(this.vh - 54, this.beacon.y));
      }
      if (!this.flowField) return;
      const cx = Math.floor(this.beacon.x / this.flowField.cellSize);
      const cy = Math.floor(this.beacon.y / this.flowField.cellSize);
      const key = `${cx},${cy}`;
      if (key !== this.lastBeaconCell) {
        this.lastBeaconCell = key;
        this.flowField.compute(0, this.beacon.x, this.beacon.y);
      }
    }

    triggerShockwave(x = this.beacon.x, y = this.beacon.y): void {
      const radius = 156;
      const rSq = radius * radius;
      const n = this.world.count;
      for (let s = 0; s < n; s++) {
        const dx = this.pos.x[s] - x;
        const dy = this.pos.y[s] - y;
        const dSq = dx * dx + dy * dy;
        if (dSq > rSq || dSq < 1e-4) continue;
        const d = Math.sqrt(dSq);
        const power = (1 - d / radius) * 440 + 115;
        this.knock.kx[s] += (dx / d) * power;
        this.knock.ky[s] += (dy / d) * power;
        this.agent.flash[s] = 1;
      }
      this.shockwaves.push({ x, y, r: 10, maxR: radius, alpha: 1 });
      this.particles.burst(x, y, {
        count: 34,
        speed: 190,
        color: 0xffd866,
        color2: 0x67d4ff,
        size: 3.2,
        life: 0.45,
        shape: PARTICLE_SPARKLE,
      });
      this.particles.burst(x, y, {
        count: 14,
        speed: 95,
        color: 0x67d4ff,
        size: 4.5,
        life: 0.55,
        shape: PARTICLE_BUBBLE,
      });
      this.juice.shake(0.42);
      if (audioEnabled) {
        const pan = ((x / Math.max(1, this.vw)) - 0.5) * 1.4;
        playPcm(divePcm, pan, 0.34);
        playPcm(chimePcm, pan * 0.5, 0.22);
      }
    }

    update(_time: number, deltaMs: number): void {
      const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
      const instFps = 1 / dt;
      this.fpsSmooth = this.fpsSmooth * 0.9 + instFps * 0.1;

      const vw = this.vw;
      const vh = this.vh;
      const n = this.world.count;

      // Gentle autonomous orbital drift when modal is open or idle
      if (!surfaces.isWorldBlocked()) {
        const driftT = _time * 0.00045;
        const autoX = vw * 0.5 + Math.cos(driftT) * (vw * 0.17);
        const autoY = vh * 0.5 + Math.sin(driftT * 1.4) * (vh * 0.14);
        if (this.lastBeaconCell === '') {
          this.setBeacon(autoX, autoY);
        }
      }

      if (this.spatial && n > 0) {
        this.spatial.rebuild(n, this.pos.x, this.pos.y);
      }

      const sepDist = n > 900 ? 11 : 14;
      const steerSpeed = n > 900 ? 118 : 132;
      const decay = knockbackDecay(dt);

      for (let s = 0; s < n; s++) {
        let px = this.pos.x[s];
        let py = this.pos.y[s];
        let vx = this.vel.vx[s];
        let vy = this.vel.vy[s];

        let dirX = 0;
        let dirY = 0;
        if (this.flowEnabled && this.flowField) {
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
        if (dirX === 0 && dirY === 0) {
          const dx = this.beacon.x - px;
          const dy = this.beacon.y - py;
          const d = Math.hypot(dx, dy);
          if (d > 14) {
            dirX = dx / d;
            dirY = dy / d;
          }
        }

        // Tangential orbit when very close to beacon so entities swirl smoothly
        const bdx = this.beacon.x - px;
        const bdy = this.beacon.y - py;
        const bd = Math.hypot(bdx, bdy);
        if (bd < 46 && bd > 1) {
          dirX = dirX * 0.25 - (bdy / bd) * 0.85;
          dirY = dirY * 0.25 + (bdx / bd) * 0.85;
        }

        if (this.spatial) {
          this.spatial.accumulateSeparation(s, px, py, sepDist, this.pos.x, this.pos.y, this.sepOut, 1);
          dirX += this.sepOut.x * 2.1;
          dirY += this.sepOut.y * 2.1;
        }

        const speedFactor = surfaces.isWorldBlocked() ? 0.35 : 1;
        vx += (dirX * steerSpeed * speedFactor - vx) * Math.min(1, dt * 4.5);
        vy += (dirY * steerSpeed * speedFactor - vy) * Math.min(1, dt * 4.5);

        this.tmpKb.x = this.knock.kx[s];
        this.tmpKb.y = this.knock.ky[s];
        stepKnockback(this.tmpKb, decay);
        this.knock.kx[s] = this.tmpKb.x;
        this.knock.ky[s] = this.tmpKb.y;

        px += (vx + this.tmpKb.x) * dt;
        py += (vy + this.tmpKb.y) * dt;

        this.tmpPos.x = px;
        this.tmpPos.y = py;
        resolveCircleObstacles(this.tmpPos, this.agent.radius[s] + 1, this.obstacles);
        px = Math.max(12, Math.min(vw - 12, this.tmpPos.x));
        py = Math.max(48, Math.min(vh - 14, this.tmpPos.y));

        this.pos.x[s] = px;
        this.pos.y[s] = py;
        this.pos.depth[s] = py;
        this.vel.vx[s] = vx;
        this.vel.vy[s] = vy;
        if (this.agent.flash[s] > 0) {
          this.agent.flash[s] = Math.max(0, this.agent.flash[s] - dt * 2.4);
        }
      }

      // Advance ambient emitters + particles + camera trauma
      this.ambient.step(dt, _time);
      this.juice.tick(deltaMs, _time);
      const cam = this.cameras.main;
      const ox = cam.width / 2;
      const oy = cam.height / 2;
      cam.setScroll(ox / this.dpr - ox + this.juice.ox, oy / this.dpr - oy + this.juice.oy);

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r += dt * 390;
        sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
        if (sw.alpha <= 0.01) this.shockwaves.splice(i, 1);
      }

      this.drawFrame(_time);

      // Update live HUD telemetry ~6x/sec
      this.hudAccum += dt;
      if (this.hudAccum >= 0.16) {
        this.hudAccum = 0;
        const r = this.game.renderer as unknown as {
          type?: number;
          isWebGL2?: boolean;
          stats?: () => { drawCalls: number; tris: number };
        };
        const st = r?.stats?.();
        if (hudFps) hudFps.textContent = `${Math.round(this.fpsSmooth)} FPS`;
        if (hudBackend) {
          hudBackend.textContent = r?.type === WEBGL ? (r.isWebGL2 ? 'WEBGL2' : 'WEBGL') : 'CANVAS2D';
        }
        if (hudDraws && st) hudDraws.textContent = `${st.drawCalls} draws`;
        if (hudEntities) hudEntities.textContent = `${n.toLocaleString()} entities`;
        if (hudTris && st) hudTris.textContent = `${st.tris.toLocaleString()} tris`;
      }

      // Refresh live Tracing-Native JSON digest ~4.5x/sec
      this.digestAccum += dt;
      if (this.digestAccum >= 0.22) {
        this.digestAccum = 0;
        if (!tracePaused) {
          refreshTracingUi(this, false);
        }
      }
    }

    drawFrame(timeMs: number): void {
      const vw = this.vw;
      const vh = this.vh;
      const bg = this.bgGfx;
      bg.clear();

      // Subtle maritime bathymetry grid
      bg.lineStyle(1, 0x26415e, 0.22);
      const step = 48;
      for (let x = step; x < vw; x += step) {
        bg.lineBetween(x, 0, x, vh);
      }
      for (let y = step; y < vh; y += step) {
        bg.lineBetween(0, y, vw, y);
      }

      // Visualize live BFS FlowField vectors across the ocean grid when FlowField is ON
      if (this.flowEnabled && this.flowField) {
        const cs = this.flowField.cellSize;
        bg.lineStyle(1.15, 0x67d4ff, 0.24);
        for (let gy = cs * 1.5; gy < vh - 24; gy += cs * 1.5) {
          for (let gx = cs * 1.5; gx < vw - 24; gx += cs * 1.5) {
            let insideOb = false;
            for (let k = 0; k < this.obstacles.length; k++) {
              const ob = this.obstacles[k];
              const dx = gx - ob.x;
              const dy = gy - ob.y;
              if (dx * dx + dy * dy < (ob.r + 14) * (ob.r + 14)) {
                insideOb = true;
                break;
              }
            }
            if (insideOb) continue;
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
            const len = 9;
            bg.lineBetween(gx - ux * 3, gy - uy * 3, gx + ux * len, gy + uy * len);
          }
        }
      }

      // Draw harbor reef obstacles with clean concentric nautical rings
      for (let i = 0; i < this.obstacles.length; i++) {
        const ob = this.obstacles[i];
        bg.fillStyle(0x132234, 0.92);
        bg.fillCircle(ob.x, ob.y, ob.r);
        bg.lineStyle(1.5, 0x67d4ff, 0.36);
        bg.strokeCircle(ob.x, ob.y, ob.r);
        bg.lineStyle(1, 0xffd866, 0.16);
        bg.strokeCircle(ob.x, ob.y, ob.r + 9);
        bg.fillStyle(0x1c3148, 0.8);
        bg.fillCircle(ob.x, ob.y, ob.r * 0.48);
      }

      // Glowing steering beacon
      const pulse = 1 + Math.sin(timeMs * 0.0055) * 0.14;
      bg.lineStyle(1.5, 0xffd866, 0.52);
      bg.strokeCircle(this.beacon.x, this.beacon.y, 18 * pulse);
      bg.fillStyle(0xffd866, 0.92);
      bg.fillCircle(this.beacon.x, this.beacon.y, 4.2);

      // Shockwaves
      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        bg.lineStyle(2.2, 0xffd866, sw.alpha * 0.85);
        bg.strokeCircle(sw.x, sw.y, sw.r);
        bg.lineStyle(1, 0x67d4ff, sw.alpha * 0.45);
        bg.strokeCircle(sw.x, sw.y, Math.max(2, sw.r * 0.72));
      }

      // Batched ECS entities sorted back-to-front by Y depth
      const g = this.entityGfx;
      g.clear();
      const n = this.world.count;
      for (let i = 0; i < n; i++) this.sortBuf[i] = i;
      sortSlotsByDepth(this.sortBuf, n, this.pos.depth);
      for (let i = 0; i < n; i++) {
        const s = this.sortBuf[i];
        const x = this.pos.x[s];
        const y = this.pos.y[s];
        const r = this.agent.radius[s];
        const flash = this.agent.flash[s];
        const color = flash > 0.2 ? 0xfff6d6 : AGENT_COLORS[this.agent.colorIdx[s] % AGENT_COLORS.length];

        // Soft glow backdrop + crisp glowing square/lantern core (only 4 tris per entity!)
        g.fillStyle(color, 0.22 + flash * 0.35);
        g.fillRect(x - r * 1.25, y - r * 1.25, r * 2.5, r * 2.5);
        g.fillStyle(color, 0.94);
        g.fillRect(x - r * 0.65, y - r * 0.65, r * 1.3, r * 1.3);
      }

      this.particleGfx.clear();
      drawParticlePool(this.particleGfx, this.particles, timeMs);
    }
  }

  const scene = new HeroStageScene();
  const game = new Game({
    type: AUTO,
    parent: hostEl,
    width: Math.max(320, hostEl.clientWidth || 960),
    height: Math.max(320, hostEl.clientHeight || 440),
    backgroundColor: '#09111b',
    antialias: true,
    scene,
  });

  function refreshTracingUi(sc: HeroStageScene, force = false): void {
    if (!traceJsonPre) return;
    if (tracePaused && !force) return;
    const digest = buildSceneDigest(sc, {
      surfaces: surfaceDigestSource,
      traceId: 'holt-home-live',
      dpr: sc.dpr,
      maxNodes: 10,
    });

    // Put key tracing signals up top so worldBlocked, topBarrier, domZ & renderer are immediately visible
    const displayPayload = {
      traceId: digest.traceId,
      clock: digest.clock
        ? {
            frameSeq: digest.clock.frameSeq,
            simTimeMs: digest.clock.simTimeMs,
            lastDeltaMs: digest.clock.lastDeltaMs,
          }
        : null,
      surfaces: digest.surfaces
        ? {
            worldBlocked: digest.surfaces.worldBlocked,
            topBarrier: digest.surfaces.topBarrier,
            domZ: digest.surfaces.domZ,
            activeCount: digest.surfaces.active.length,
          }
        : null,
      renderer: {
        type: digest.renderer.type,
        drawCalls: digest.renderer.drawCalls,
        tris: digest.renderer.tris,
        sdfPanels: digest.renderer.sdfPanels,
        sdfDraws: digest.renderer.sdfDraws,
        texBinds: digest.renderer.texBinds,
      },
      nodes: digest.nodes.slice(0, 5),
    };
    lastDigestObj = digest;

    const hl = new Set<string>(['holt.demo.modal', 'holt.demo.inspector', 'holt.hero.pii-text']);
    if (modalOpen) hl.add('__TRUE__');
    renderJsonInto(traceJsonPre, displayPayload, hl);

    if (traceFrameEl && digest.clock) {
      traceFrameEl.textContent = `frame #${digest.clock.frameSeq}`;
    }

    const rawDigestStr = JSON.stringify(digest);
    const leaked = rawDigestStr.includes('alice@corp.io') || rawDigestStr.includes('sk_live');
    if (tracePiiBadge) {
      tracePiiBadge.textContent = leaked
        ? 'LEAK DETECTED'
        : piiInjected
          ? '0 leaks · "alice@corp.io" excluded'
          : '0 leaks · TextObject.text never read';
      tracePiiBadge.className = `h-proof-badge ${leaked ? 'warn' : 'ok'}`;
    }
    if (traceWorldBadge) {
      const blocked = Boolean(digest.surfaces?.worldBlocked);
      traceWorldBadge.textContent = blocked
        ? `BLOCKED BY ${digest.surfaces?.topBarrier?.id ?? 'modal'}`
        : 'OPEN (no active barrier)';
      traceWorldBadge.className = `h-proof-badge ${blocked ? 'warn' : 'ok'}`;
    }
  }

  // Hero dock wiring
  countButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = Number(btn.dataset.entityCount || 300);
      countButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      scene.setEntityCount(next);
      refreshTracingUi(scene, true);
    });
  });

  btnFlowToggle?.addEventListener('click', () => {
    scene.flowEnabled = !scene.flowEnabled;
    btnFlowToggle.classList.toggle('is-on', scene.flowEnabled);
    btnFlowToggle.textContent = `FlowField: ${scene.flowEnabled ? 'ON' : 'OFF'}`;
  });

  btnShockwave?.addEventListener('click', () => {
    scene.triggerShockwave(scene.beacon.x, scene.beacon.y);
  });

  btnAudioToggle?.addEventListener('click', () => {
    audioEnabled = !audioEnabled;
    btnAudioToggle.classList.toggle('is-mint', audioEnabled);
    btnAudioToggle.textContent = `Foley Audio: ${audioEnabled ? 'ON' : 'OFF'}`;
    if (audioEnabled) {
      playPcm(chimePcm, 0, 0.22);
    }
  });

  // Tracing-Native Lab controls
  btnModal?.addEventListener('click', () => {
    modalOpen = !modalOpen;
    if (modalOpen) {
      modalDisposer = surfaces.register({
        id: 'holt.demo.modal',
        band: 'modal',
        scope: 'global',
        barrier: 'modal',
      });
    } else {
      modalDisposer?.();
      modalDisposer = null;
    }
    btnModal.classList.toggle('is-active', modalOpen);
    if (btnModalState) btnModalState.textContent = modalOpen ? 'ACTIVE' : 'OFF';
    scene.animateOverlay(scene.modalGroup, modalOpen);
    refreshTracingUi(scene, true);
  });

  btnPii?.addEventListener('click', () => {
    piiInjected = !piiInjected;
    btnPii.classList.toggle('is-active', piiInjected);
    if (btnPiiState) btnPiiState.textContent = piiInjected ? 'INJECTED' : 'CLEAN';
    scene.syncProbeVisual();
    refreshTracingUi(scene, true);
  });

  btnPopover?.addEventListener('click', () => {
    popoverOpen = !popoverOpen;
    if (popoverOpen) {
      popoverDisposer = surfaces.register({
        id: 'holt.demo.inspector',
        band: 'popover',
        scope: 'global',
        barrier: 'none',
      });
    } else {
      popoverDisposer?.();
      popoverDisposer = null;
    }
    btnPopover.classList.toggle('is-cyan-active', popoverOpen);
    if (btnPopoverState) btnPopoverState.textContent = popoverOpen ? 'STACKED' : 'OFF';
    scene.animateOverlay(scene.popoverGroup, popoverOpen);
    refreshTracingUi(scene, true);
  });

  btnTracePause?.addEventListener('click', () => {
    tracePaused = !tracePaused;
    btnTracePause.textContent = tracePaused ? 'Resume' : 'Pause';
    if (!tracePaused) refreshTracingUi(scene, true);
  });

  btnTraceCopy?.addEventListener('click', async () => {
    if (!lastDigestObj) return;
    try {
      await navigator.clipboard?.writeText(JSON.stringify(lastDigestObj, null, 2));
    } catch {
      // ignore in headless/restricted context
    }
    btnTraceCopy.textContent = 'Copied';
    window.setTimeout(() => {
      btnTraceCopy.textContent = 'Copy JSON';
    }, 1200);
  });

  return {
    game,
    scene,
    surfaces,
    getDigest: () => lastDigestObj,
  };
}

function initSdfShaderLab(): void {
  const hostEl = document.getElementById('sdf-canvas-host');
  if (!hostEl) return;

  const radiusInput = document.getElementById('sdf-radius') as HTMLInputElement | null;
  const radiusVal = document.getElementById('sdf-radius-val');
  const borderInput = document.getElementById('sdf-border') as HTMLInputElement | null;
  const borderVal = document.getElementById('sdf-border-val');
  const stepButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-sdf-step]'));
  const bounceBtn = document.getElementById('sdf-bounce-btn') as HTMLButtonElement | null;
  const statPill = document.getElementById('sdf-stat-pill');

  let curRadius = 18;
  let curBorder = 2;
  let curStep = 0;

  class SdfLabScene extends Scene {
    root: Container | null = null;
    dpr = 1;
    vw = 480;
    vh = 228;
    cardGroup!: Container;
    mainPanel!: PanelObject;
    badgeA!: PanelObject;
    badgeB!: PanelObject;
    titleText!: TextObject;
    metaText!: TextObject;
    bgGfx!: Graphics;
    statAccum = 0;

    create(): void {
      this.applyDprCamera();
      this.buildScene();
      const ro = new ResizeObserver(() => {
        const nextW = Math.max(260, Math.round(hostEl.clientWidth || 480));
        if (Math.abs(nextW - this.vw) >= 8) {
          this.applyDprCamera();
          this.buildScene();
        }
      });
      ro.observe(hostEl);
    }

    applyDprCamera(): void {
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      const vw = Math.max(260, Math.round(hostEl.clientWidth || 480));
      const vh = Math.max(180, Math.round(hostEl.clientHeight || 228));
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

    buildScene(): void {
      if (this.root) {
        this.root.destroy(true);
        this.root = null;
      }
      this.root = this.add.container(0, 0);
      this.bgGfx = this.add.graphics();
      this.bgGfx.lineStyle(1, 0x243a54, 0.28);
      for (let x = 24; x < this.vw; x += 24) this.bgGfx.lineBetween(x, 0, x, this.vh);
      for (let y = 24; y < this.vh; y += 24) this.bgGfx.lineBetween(0, y, this.vw, y);
      this.root.add(this.bgGfx);

      const cw = Math.min(350, this.vw - 44);
      const ch = 148;
      this.cardGroup = this.add.container(Math.round(this.vw / 2), Math.round(this.vh / 2));

      this.mainPanel = this.add.panel(-cw / 2, -ch / 2, cw, ch, {
        fillColor: 0x111d2d,
        fillAlpha: 0.96,
        borderColor: 0xffd866,
        borderAlpha: 0.9,
        borderWidth: curBorder,
        radius: curRadius,
        pixelStep: curStep,
        topGlintHeight: 2,
        topGlintColor: 0xfff0bf,
        topGlintAlpha: 0.45,
      });

      this.badgeA = this.add.panel(-cw / 2 + 18, ch / 2 - 42, 118, 26, {
        fillColor: 0x162b42,
        fillAlpha: 0.96,
        borderColor: 0x67d4ff,
        borderAlpha: 0.72,
        borderWidth: Math.max(1, Math.min(3, curBorder)),
        radius: Math.min(13, curRadius),
        pixelStep: curStep,
      });

      this.badgeB = this.add.panel(-cw / 2 + 146, ch / 2 - 42, 128, 26, {
        fillColor: 0x1f2818,
        fillAlpha: 0.96,
        borderColor: 0x7ee7a8,
        borderAlpha: 0.72,
        borderWidth: Math.max(1, Math.min(3, curBorder)),
        radius: Math.min(13, curRadius),
        pixelStep: curStep,
      });

      this.titleText = this.add.text(-cw / 2 + 18, -ch / 2 + 18, 'PanelObject · Analytical GPU SDF', {
        fontFamily: 'Space Grotesk, Inter, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#f5f2e9',
        resolution: this.dpr,
      });

      this.metaText = this.add.text(-cw / 2 + 18, -ch / 2 + 44, '', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11.5px',
        color: '#9fc5e8',
        resolution: this.dpr,
      });

      const badgeAText = this.add.text(-cw / 2 + 28, ch / 2 - 35, '0 tex binds', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11px',
        color: '#88deff',
        resolution: this.dpr,
      });
      const badgeBText = this.add.text(-cw / 2 + 156, ch / 2 - 35, '1 SDF draw', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11px',
        color: '#8be9a8',
        resolution: this.dpr,
      });

      this.cardGroup.add([
        this.mainPanel,
        this.badgeA,
        this.badgeB,
        this.titleText,
        this.metaText,
        badgeAText,
        badgeBText,
      ]);
      this.root.add(this.cardGroup);
      this.applyStyle();
    }

    applyStyle(): void {
      if (!this.mainPanel) return;
      this.mainPanel.setRadius(curRadius).setPixelStep(curStep).setBorderStyle(curBorder, curStep > 0 ? 0x67d4ff : 0xffd866, 0.92);
      const smallR = Math.min(13, curRadius);
      const smallB = Math.max(1, Math.min(3, curBorder));
      this.badgeA.setRadius(smallR).setPixelStep(curStep).setBorderStyle(smallB, 0x67d4ff, 0.72);
      this.badgeB.setRadius(smallR).setPixelStep(curStep).setBorderStyle(smallB, 0x7ee7a8, 0.72);
      this.metaText.setText(
        `radius: ${curRadius}px · border: ${curBorder}px\npixelStep: ${curStep === 0 ? '0 (analytic AA)' : `${curStep}px (stair-stepped)`}`,
      );
    }

    triggerSpring(): void {
      if (!this.cardGroup) return;
      this.tweens.spring({
        from: 0.82,
        to: 1,
        velocity: 2.8,
        stiffness: 340,
        damping: 12,
        onUpdate: (v) => {
          this.cardGroup.setScale(v);
        },
      });
    }

    update(_t: number, deltaMs: number): void {
      this.statAccum += deltaMs;
      if (this.statAccum >= 250) {
        this.statAccum = 0;
        const r = this.game.renderer as unknown as {
          stats?: () => { sdfPanels: number; sdfDraws: number; texBinds: number };
        };
        const st = r?.stats?.();
        if (statPill && st) {
          statPill.textContent = `${st.sdfPanels} SDF panels · ${st.sdfDraws} draw · 0 UI tex`;
        }
      }
    }
  }

  const sdfScene = new SdfLabScene();
  new Game({
    type: AUTO,
    parent: hostEl,
    width: Math.max(260, hostEl.clientWidth || 480),
    height: 228,
    backgroundColor: '#080d14',
    antialias: true,
    scene: sdfScene,
  });

  radiusInput?.addEventListener('input', () => {
    curRadius = Number(radiusInput.value);
    if (radiusVal) radiusVal.textContent = `${curRadius}px`;
    sdfScene.applyStyle();
  });

  borderInput?.addEventListener('input', () => {
    curBorder = Number(borderInput.value);
    if (borderVal) borderVal.textContent = `${curBorder}px`;
    sdfScene.applyStyle();
  });

  stepButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      curStep = Number(btn.dataset.sdfStep || 0);
      stepButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      sdfScene.applyStyle();
    });
  });

  bounceBtn?.addEventListener('click', () => {
    sdfScene.triggerSpring();
  });
}

function initFoleyLab(): void {
  const waveCanvas = document.getElementById('foley-wave-canvas') as HTMLCanvasElement | null;
  const waveTitle = document.getElementById('foley-wave-title');
  const waveMeta = document.getElementById('foley-wave-meta');
  const panInput = document.getElementById('foley-pan') as HTMLInputElement | null;
  const panVal = document.getElementById('foley-pan-val');
  const pads = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-foley-id]'));
  if (!waveCanvas) return;

  let variant = 0;
  let lastSamples: Float32Array = new Float32Array(0);
  let lastAccent = '#67d4ff';

  const builders: Record<string, { label: string; color: string; synth: (v: number) => Float32Array }> = {
    wood: {
      label: 'buildStepWoodFoley()',
      color: '#ffd866',
      synth: (v) => renderFoley(buildStepWoodFoley(v), 44100),
    },
    grass: {
      label: 'buildStepGrassFoley()',
      color: '#7ee7a8',
      synth: (v) => renderFoley(buildStepGrassFoley(v), 44100),
    },
    stone: {
      label: 'buildStepStoneFoley()',
      color: '#b8c7d9',
      synth: (v) => renderFoley(buildStepStoneFoley(v), 44100),
    },
    swim: {
      label: 'buildSwimStrokeFoley()',
      color: '#67d4ff',
      synth: (v) => renderFoley(buildSwimStrokeFoley(v), 44100),
    },
    chime: {
      label: 'tune() + renderVoices()',
      color: '#ffd866',
      synth: (v) => {
        const chordSets = [
          [['c5', 1], ['e5', 1], ['g5', 1], ['b5', 1.6]] as const,
          [['d5', 1], ['f#5', 1], ['a5', 1], ['d6', 1.6]] as const,
          [['g4', 1], ['b4', 1], ['d5', 1], ['g5', 1.6]] as const,
        ];
        return renderVoices(
          tune(chordSets[v % chordSets.length], 0.06, {
            w: 'tri',
            a: 0.004,
            h: 0.018,
            d: 0.14,
            vol: 0.34,
          }),
          44100,
        );
      },
    },
  };

  function drawWaveform(samples: Float32Array, strokeColor: string): void {
    if (!waveCanvas) return;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const w = Math.max(240, waveCanvas.clientWidth || 460);
    const h = Math.max(160, waveCanvas.clientHeight || 228);
    if (waveCanvas.width !== Math.round(w * dpr) || waveCanvas.height !== Math.round(h * dpr)) {
      waveCanvas.width = Math.round(w * dpr);
      waveCanvas.height = Math.round(h * dpr);
    }
    const ctx = waveCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Subtle studio grid
    ctx.strokeStyle = 'rgba(130, 175, 224, 0.1)';
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(130, 175, 224, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    if (samples.length === 0) return;

    const padX = 14;
    const usableW = w - padX * 2;
    const midY = h / 2 + 8;
    const amp = h * 0.36;
    const buckets = Math.max(64, Math.floor(usableW));
    const step = samples.length / buckets;

    // Filled peak envelope
    const grad = ctx.createLinearGradient(padX, 0, w - padX, 0);
    grad.addColorStop(0, '#67d4ff');
    grad.addColorStop(0.55, strokeColor);
    grad.addColorStop(1, '#ffd866');

    ctx.fillStyle = 'rgba(103, 212, 255, 0.14)';
    ctx.beginPath();
    for (let i = 0; i < buckets; i++) {
      const start = Math.floor(i * step);
      const end = Math.min(samples.length, Math.max(start + 1, Math.floor((i + 1) * step)));
      let maxV = 0;
      for (let j = start; j < end; j++) {
        if (samples[j] > maxV) maxV = samples[j];
      }
      const x = padX + (i / (buckets - 1)) * usableW;
      const y = midY - maxV * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let i = buckets - 1; i >= 0; i--) {
      const start = Math.floor(i * step);
      const end = Math.min(samples.length, Math.max(start + 1, Math.floor((i + 1) * step)));
      let minV = 0;
      for (let j = start; j < end; j++) {
        if (samples[j] < minV) minV = samples[j];
      }
      const x = padX + (i / (buckets - 1)) * usableW;
      const y = midY - minV * amp;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp center trace
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    for (let i = 0; i < buckets; i++) {
      const idx = Math.min(samples.length - 1, Math.floor(i * step));
      const x = padX + (i / (buckets - 1)) * usableW;
      const y = midY - samples[idx] * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function triggerPad(id: string, playAudio: boolean, btn?: HTMLButtonElement): void {
    const spec = builders[id];
    if (!spec) return;
    const t0 = performance.now();
    const samples = spec.synth(variant++);
    const elapsedMs = performance.now() - t0;
    lastSamples = samples;
    lastAccent = spec.color;
    drawWaveform(samples, spec.color);

    const durMs = Math.round((samples.length / 44100) * 1000);
    if (waveTitle) waveTitle.textContent = spec.label;
    if (waveMeta) {
      waveMeta.textContent = `${samples.length.toLocaleString()} samples (${durMs} ms) · ${elapsedMs.toFixed(2)} ms synth`;
    }

    if (btn) {
      pads.forEach((p) => p.classList.remove('is-hit'));
      btn.classList.add('is-hit');
    }

    if (playAudio) {
      const pan = Number(panInput?.value || 0);
      playPcm(samples, pan, 0.52);
    }
  }

  pads.forEach((pad) => {
    pad.addEventListener('click', () => {
      const id = pad.dataset.foleyId ?? 'swim';
      triggerPad(id, true, pad);
    });
  });

  panInput?.addEventListener('input', () => {
    const v = Number(panInput.value);
    if (panVal) {
      panVal.textContent = v === 0 ? '0.0 C' : v < 0 ? `${v.toFixed(1)} L` : `+${v.toFixed(1)} R`;
    }
  });

  const ro = new ResizeObserver(() => {
    if (lastSamples.length > 0) drawWaveform(lastSamples, lastAccent);
  });
  ro.observe(waveCanvas);

  // Render initial live synthesized waveform immediately (without auto-playing audio)
  triggerPad('swim', false, pads.find((p) => p.dataset.foleyId === 'swim'));
}
