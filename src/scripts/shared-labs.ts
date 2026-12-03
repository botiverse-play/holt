// color-check: ok
import {
  AUTO,
  FilterMode,
  Game,
  Scene,
  WEBGL,
  type Container,
  type Graphics,
  type PanelObject,
  type TextObject,
} from '@holtjs/stage2d';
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

let sharedAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new Ctor();
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playPcm(samples: Float32Array, pan = 0, gain = 0.45): void {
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

export function synthSplashAndChime(): { splash: Float32Array; chime: Float32Array; coin: Float32Array } {
  const splash = renderFoley(buildDiveInFoley(1), 44100);
  const chime = renderVoices(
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
  const coin = renderVoices(
    tune(
      [
        ['b5', 0.8],
        ['e6', 1.5],
      ],
      0.05,
      { w: 'square', a: 0.002, h: 0.02, d: 0.09, vol: 0.22 },
    ),
    44100,
  );
  return { splash, chime, coin };
}

/**
 * Pixel-art Holt sea otter sprite baker (16x18 pixel grid scaled cleanly with zero blur).
 * Palette:
 *  '#' dark cocoa outline (#231712)
 *  'B' rich otter fur (#8f5334)
 *  'L' warm fur highlight (#b56f48)
 *  'D' fur shadow (#6b3b22)
 *  'C' cream cheeks & belly (#f9edd6)
 *  'P' rosy cheek blush (#f48c94)
 *  'W' eye sparkle (#ffffff)
 *  'G' golden shell (#fbbf24)
 *  'Y' shell highlight (#fef08a)
 */
const OTTER_PALETTE: Record<string, string> = {
  '#': '#231712',
  B: '#8f5334',
  L: '#b56f48',
  D: '#6b3b22',
  C: '#f9edd6',
  P: '#f48c94',
  W: '#ffffff',
  G: '#fbbf24',
  Y: '#fef08a',
};

const OTTER_FRAME_A = [
  '....###..###....',
  '...#BBB##BBB#...',
  '..#BLLLLLLLLB#..',
  '..#BLBBBBBBBLB#.',
  '.#BLB#WBB#WBBL#.',
  '.#BLB##BB##BBL#.',
  '.#BCCCCCCCCCCB#.',
  '.#BCPCC##CCPCB#.',
  '..#BCCCCCCCCB#..',
  '..#DBCCCCCCBD#..',
  '.#DDBCCYYCCBDD#.',
  '.#D#BCCGGCCB#D#.',
  '..#.#CCCCCC#.#..',
  '....#BBBBBB#....',
  '...#DBBBBBBD#...',
  '...#DD####DD#...',
  '....##....##....',
];

const OTTER_FRAME_B = [
  '....###..###....',
  '...#BBB##BBB#...',
  '..#BLLLLLLLLB#..',
  '..#BLBBBBBBBLB#.',
  '.#BLB#WBB#WBBL#.',
  '.#BLB##BB##BBL#.',
  '.#BCCCCCCCCCCB#.',
  '.#BCPCC##CCPCB#.',
  '..#BCCCCCCCCB#..',
  '.#DDBCCCCCCBDD#.',
  '#D#BCCYYYYCCB#D#',
  '.#.#BCCGGCCB#.#.',
  '....#CCCCCC#....',
  '...#DBBBBBBD#...',
  '..#DDBBBBBBDD#..',
  '...##.####.##...',
  '................',
];

const SHELL_GRID = [
  '.....######.....',
  '...##YYYYYY##...',
  '..#YYGGGGGGYY#..',
  '.#YGG#YYYY#GGY#.',
  '.#YG#YGGGGY#GY#.',
  '.#YGYG#YY#GYGY#.',
  '..#YGGGGGGGGY#..',
  '...##GGGGGG##...',
  '....#GGGGGG#....',
  '.....######.....',
];

const STAR_GRID = [
  '......####......',
  '.....#YYYY#.....',
  '....#YYGGYY#....',
  '.####YGGGGY####.',
  '#YYYYGGGGGGYYYY#',
  '.#YYGGGGGGGGYY#.',
  '..#YYGGGGGGYY#..',
  '..#YGG####GGY#..',
  '.#YYG#....#GYY#.',
  '.###........###.',
];

export function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  ox: number,
  oy: number,
  scale: number,
  palette: Record<string, string> = OTTER_PALETTE,
): void {
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
    }
  }
}

/**
 * Bakes a 6-frame pastel 3D + pixel-art sprite sheet (each frame 96x96 at 2x resolution)
 * matching PixiJS v8's cheerful blend of glossy 3D geometric shapes + crisp pixel critters.
 * Frame 0: Pixel-Art Holt Sea Otter (crisp integer scale + soft drop shadow)
 * Frame 1: Glossy Violet 3D Sphere
 * Frame 2: Coral-Pink 3D Torus Ring
 * Frame 3: Sky-Blue 3D Rounded Pill / Cylinder
 * Frame 4: Rose-Berry Isometric Rounded Cube
 * Frame 5: Lavender-Mint Faceted 3D Octahedron Gem
 */
export function bakePixiToySpriteSheet(doc: Document = document): {
  canvas: HTMLCanvasElement;
  frameSize: number;
} {
  const frameSize = 96;
  const cols = 6;
  const canvas = doc.createElement('canvas');
  canvas.width = frameSize * cols;
  canvas.height = frameSize;
  const ctx = canvas.getContext('2d')!;

  const drawSoftShadow = (cx: number, cy: number, rx: number, ry: number, tint = 'rgba(30, 22, 58, 0.13)') => {
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    g.addColorStop(0, tint);
    g.addColorStop(1, 'rgba(30, 22, 58, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Frame 0: Crisp Pixel-Art Holt Sea Otter (16x17 * 4px = 64x68)
  {
    const ox = 0;
    drawSoftShadow(ox + 48, 84, 24, 7);
    ctx.imageSmoothingEnabled = false;
    drawPixelGrid(ctx, OTTER_FRAME_A, ox + 16, 12, 4);
  }

  // Frame 1: Glossy Lavender-Violet 3D Sphere
  {
    const ox = frameSize * 1;
    const cx = ox + 48;
    const cy = 46;
    const r = 30;
    drawSoftShadow(cx + 2, 83, 24, 6, 'rgba(88, 28, 135, 0.16)');
    const g = ctx.createRadialGradient(cx - 11, cy - 12, 4, cx, cy, r);
    g.addColorStop(0, '#e9d5ff');
    g.addColorStop(0.28, '#a855f7');
    g.addColorStop(0.76, '#7e22ce');
    g.addColorStop(1, '#581c87');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Soft specular highlight
    const spec = ctx.createRadialGradient(cx - 11, cy - 12, 1, cx - 11, cy - 12, 11);
    spec.addColorStop(0, 'rgba(255,255,255,0.82)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spec;
    ctx.beginPath();
    ctx.arc(cx - 11, cy - 12, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frame 2: Coral-Pink 3D Torus Donut
  {
    const ox = frameSize * 2;
    const cx = ox + 48;
    const cy = 46;
    drawSoftShadow(cx + 2, 83, 25, 6, 'rgba(190, 24, 93, 0.15)');
    ctx.save();
    ctx.lineWidth = 17;
    const ringGrad = ctx.createLinearGradient(cx - 26, cy - 26, cx + 26, cy + 26);
    ringGrad.addColorStop(0, '#fda4af');
    ringGrad.addColorStop(0.45, '#f43f5e');
    ringGrad.addColorStop(1, '#be123c');
    ctx.strokeStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.stroke();

    // Top-left rim sheen on torus
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255, 241, 242, 0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, 22, -Math.PI * 0.88, -Math.PI * 0.25);
    ctx.stroke();
    ctx.restore();
  }

  // Frame 3: Sky-Cyan 3D Capsule / Cylinder
  {
    const ox = frameSize * 3;
    const cx = ox + 48;
    const cy = 46;
    drawSoftShadow(cx + 2, 83, 24, 6, 'rgba(3, 105, 161, 0.14)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.42);
    const pillGrad = ctx.createLinearGradient(-26, -18, 26, 18);
    pillGrad.addColorStop(0, '#bae6fd');
    pillGrad.addColorStop(0.45, '#38bdf8');
    pillGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = pillGrad;
    ctx.beginPath();
    ctx.roundRect(-27, -16, 54, 32, 16);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath();
    ctx.roundRect(-20, -11, 30, 7, 4);
    ctx.fill();
    ctx.restore();
  }

  // Frame 4: Isometric 3D Soft Coral-Rose Cube
  {
    const ox = frameSize * 4;
    const cx = ox + 48;
    const cy = 47;
    drawSoftShadow(cx + 1, 84, 24, 6, 'rgba(225, 29, 72, 0.15)');
    const w = 26;
    const h = 15;
    const depth = 27;

    // Top face
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.moveTo(cx, cy - depth);
    ctx.lineTo(cx + w, cy - depth + h);
    ctx.lineTo(cx, cy - depth + h * 2);
    ctx.lineTo(cx - w, cy - depth + h);
    ctx.closePath();
    ctx.fill();

    // Left face
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(cx - w, cy - depth + h);
    ctx.lineTo(cx, cy - depth + h * 2);
    ctx.lineTo(cx, cy + h);
    ctx.lineTo(cx - w, cy);
    ctx.closePath();
    ctx.fill();

    // Right face
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(cx + w, cy - depth + h);
    ctx.lineTo(cx, cy - depth + h * 2);
    ctx.lineTo(cx, cy + h);
    ctx.lineTo(cx + w, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Frame 5: Faceted Mint-Teal & Lavender 3D Gem
  {
    const ox = frameSize * 5;
    const cx = ox + 48;
    const cy = 46;
    drawSoftShadow(cx, 83, 22, 6, 'rgba(13, 148, 136, 0.15)');

    // Top-left facet
    ctx.fillStyle = '#99f6e4';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.lineTo(cx - 26, cy);
    ctx.lineTo(cx, cy + 4);
    ctx.closePath();
    ctx.fill();

    // Top-right facet
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.lineTo(cx + 26, cy);
    ctx.lineTo(cx, cy + 4);
    ctx.closePath();
    ctx.fill();

    // Bottom-left facet
    ctx.fillStyle = '#14b8a6';
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy);
    ctx.lineTo(cx, cy + 30);
    ctx.lineTo(cx, cy + 4);
    ctx.closePath();
    ctx.fill();

    // Bottom-right facet
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(cx + 26, cy);
    ctx.lineTo(cx, cy + 30);
    ctx.lineTo(cx, cy + 4);
    ctx.closePath();
    ctx.fill();
  }

  return { canvas, frameSize };
}

/**
 * Bakes a crisp NEAREST pixel-art sprite sheet for KAPLAY's Otter Lagoon mini-game:
 * Frame 0: Otter A (idle/bob)
 * Frame 1: Otter B (paddle)
 * Frame 2: Golden Seashell collectible
 * Frame 3: Golden Star collectible
 */
export function bakeKaplayPixelSheet(doc: Document = document): {
  canvas: HTMLCanvasElement;
  frameSize: number;
} {
  const frameSize = 64;
  const canvas = doc.createElement('canvas');
  canvas.width = frameSize * 4;
  canvas.height = frameSize;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Frame 0 & 1: Pixel Otters (16x17 * 3px = 48x51)
  drawPixelGrid(ctx, OTTER_FRAME_A, 8, 6, 3);
  drawPixelGrid(ctx, OTTER_FRAME_B, frameSize + 8, 7, 3);

  // Frame 2: Golden Seashell (16x10 * 3px = 48x30)
  drawPixelGrid(ctx, SHELL_GRID, frameSize * 2 + 8, 17, 3);

  // Frame 3: Golden Star (16x10 * 3px = 48x30)
  drawPixelGrid(ctx, STAR_GRID, frameSize * 3 + 8, 17, 3);

  return { canvas, frameSize };
}

/** Safe DOM syntax highlighter for JSON (zero innerHTML). */
export function renderJsonInto(pre: HTMLElement, value: unknown, highlightTokens: Set<string>): void {
  const json = JSON.stringify(value, null, 2);
  const frag = document.createDocumentFragment();
  const tokenRe =
    /("(?:\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\],:])/g;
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

export function initCopyButtons(): void {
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
      if (label) label.textContent = 'Copied!';
      window.setTimeout(() => {
        btn.classList.remove('is-copied');
        if (label) label.textContent = prev;
      }, 1400);
    });
  });
}

export interface SubsystemLabOptions {
  theme: 'light' | 'kaplay';
}

/**
 * Initializes the 3-tab Interactive Engine Proof Deck:
 *  - Tab "sdf": Analytical GPU SDF PanelObject shader lab (radius, border, pixel-step, spring bounce)
 *  - Tab "trace": Live SurfaceTree + buildSceneDigest() X-Ray with interactive Modal Barrier & zero-PII proof
 *  - Tab "foley": Zero-asset @holtjs/stage2d/audio procedural foley & chiptune soundboard + PCM waveform
 * Uses a SINGLE shared Stage2D WebGL2 Game for the SDF + Trace canvases so GPU usage stays feather-light.
 */
export function initTabbedSubsystemDeck(opts: SubsystemLabOptions): void {
  const tabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lab-tab]'));
  const tabPanes = Array.from(document.querySelectorAll<HTMLElement>('[data-lab-pane]'));

  const stageHost = document.getElementById('deck-stage-host');
  const radiusInput = document.getElementById('sdf-radius') as HTMLInputElement | null;
  const radiusVal = document.getElementById('sdf-radius-val');
  const borderInput = document.getElementById('sdf-border') as HTMLInputElement | null;
  const borderVal = document.getElementById('sdf-border-val');
  const stepButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-sdf-step]'));
  const bounceBtn = document.getElementById('sdf-bounce-btn') as HTMLButtonElement | null;
  const statPill = document.getElementById('sdf-stat-pill');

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
  const btnTraceCopy = document.getElementById('trace-copy-btn') as HTMLButtonElement | null;

  let activeMode: 'trace' | 'sdf' | 'foley' = 'trace';
  for (const btn of tabButtons) {
    if (btn.classList.contains('is-active') && btn.dataset.labTab) {
      activeMode = btn.dataset.labTab as 'trace' | 'sdf' | 'foley';
    }
  }

  let curRadius = opts.theme === 'kaplay' ? 14 : 20;
  let curBorder = opts.theme === 'kaplay' ? 3 : 2;
  let curStep = opts.theme === 'kaplay' ? 2 : 0;

  const surfaces = createSurfaceTree();
  surfaces.register({ id: 'holt.lab.world', band: 'world', scope: 'map', barrier: 'none' });
  surfaces.register({ id: 'holt.lab.hud', band: 'hud', scope: 'map', barrier: 'none' });

  let modalOpen = false;
  let modalDisposer: (() => void) | null = null;
  let popoverOpen = false;
  let popoverDisposer: (() => void) | null = null;
  let piiInjected = false;
  let lastDigestObj: unknown = null;

  const surfaceDigestSource = {
    active: () => surfaces.active(),
    topBarrier: () => surfaces.topBarrier(),
    isWorldBlocked: () => surfaces.isWorldBlocked(),
    domZ: () => Object.fromEntries(computeSurfaceDomZ(surfaces.active())),
    activeFocus: () => ({
      tag: modalOpen ? 'dialog' : 'canvas',
      ui: modalOpen ? 'holt.demo.modal' : 'holt.lab.world',
      role: modalOpen ? 'dialog' : 'application',
    }),
  };

  let labSceneRef: SubsystemStageScene | null = null;

  class SubsystemStageScene extends Scene {
    dpr = 1;
    vw = 520;
    vh = 250;
    root: Container | null = null;
    traceGroup!: Container;
    sdfGroup!: Container;
    bgGfx!: Graphics;
    orbitGfx!: Graphics;
    piiPanel!: PanelObject;
    piiText!: TextObject;
    popoverGroup!: Container;
    modalGroup!: Container;

    cardGroup!: Container;
    mainPanel!: PanelObject;
    badgeA!: PanelObject;
    badgeB!: PanelObject;
    metaText!: TextObject;

    digestAccum = 0;
    statAccum = 0;
    otterTexReady = false;

    create(): void {
      if (!this.otterTexReady) {
        const { canvas, frameSize } = bakeKaplayPixelSheet(document);
        const tex = this.textures.addSpriteSheet('lab-otter', canvas, {
          frameWidth: frameSize,
          frameHeight: frameSize,
        });
        tex?.source[0]?.setFilter(FilterMode.NEAREST);
        this.otterTexReady = true;
      }
      this.applyDprCamera();
      this.buildScene();
      if (stageHost) {
        const ro = new ResizeObserver(() => {
          const nextW = Math.max(260, Math.round(stageHost.clientWidth || 520));
          if (Math.abs(nextW - this.vw) >= 8) {
            this.applyDprCamera();
            this.buildScene();
          }
        });
        ro.observe(stageHost);
      }
      refreshDigest(this);
    }

    applyDprCamera(): void {
      if (!stageHost) return;
      const cap = this.game.renderer?.type === WEBGL ? 2 : 1;
      this.dpr = Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      const vw = Math.max(260, Math.round(stageHost.clientWidth || 520));
      const vh = Math.max(210, Math.round(stageHost.clientHeight || 250));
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
      const isLight = opts.theme === 'light';
      const vw = this.vw;
      const vh = this.vh;
      this.root = this.add.container(0, 0);

      this.bgGfx = this.add.graphics();
      this.bgGfx.lineStyle(1, isLight ? 0xdce2f0 : 0x2f3646, isLight ? 0.65 : 0.45);
      for (let x = 28; x < vw; x += 28) this.bgGfx.lineBetween(x, 0, x, vh);
      for (let y = 28; y < vh; y += 28) this.bgGfx.lineBetween(0, y, vw, y);
      this.root.add(this.bgGfx);

      // 1. Trace X-Ray Interactive Scene Group
      this.traceGroup = this.add.container(0, 0);
      this.orbitGfx = this.add.graphics();
      const otterSprite = this.add.image(Math.round(vw * 0.24), Math.round(vh * 0.44), 'lab-otter', 0);
      otterSprite.trackId = 'holt.lab.otter-player';
      otterSprite.role = 'img';
      otterSprite.alt = 'Tracked sea otter actor';
      otterSprite.surface = 'holt.lab.world';

      const probeW = Math.min(vw - 28, 356);
      const probeY = vh - 44;
      this.piiPanel = this.add.panel(14, probeY, probeW, 30, {
        fillColor: isLight ? 0xffffff : 0x181c24,
        fillAlpha: 0.95,
        borderColor: isLight ? 0xe11d48 : 0xa3e635,
        borderAlpha: 0.45,
        borderWidth: 1.5,
        radius: 9,
      });
      this.piiPanel.trackId = 'holt.lab.pii-pill';
      this.piiPanel.role = 'status';
      this.piiPanel.surface = 'holt.lab.hud';

      this.piiText = this.add.text(24, probeY + 8, '', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11px',
        color: isLight ? '#1e293b' : '#e2e8f0',
        resolution: this.dpr,
      });
      this.piiText.trackId = 'holt.lab.pii-text';
      this.piiText.role = 'status';
      this.piiText.alt = 'Privacy-redacted canvas label';
      this.piiText.surface = 'holt.lab.hud';

      const pw = 216;
      const ph = 58;
      this.popoverGroup = this.add.container(vw - 14 - pw / 2, 14 + ph / 2);
      this.popoverGroup.visible = popoverOpen;
      const popPanel = this.add.panel(-pw / 2, -ph / 2, pw, ph, {
        fillColor: isLight ? 0x18181b : 0x262b38,
        fillAlpha: 0.95,
        borderColor: isLight ? 0xec4899 : 0x38bdf8,
        borderAlpha: 0.8,
        borderWidth: 1.5,
        radius: 11,
      });
      popPanel.trackId = 'holt.demo.inspector';
      popPanel.role = 'complementary';
      popPanel.surface = 'holt.demo.inspector';
      const popText = this.add.text(-pw / 2 + 12, -ph / 2 + 12, 'Popover · band=700\ndomZ stacked cleanly', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '10.5px',
        color: '#f8fafc',
        resolution: this.dpr,
      });
      popText.trackId = 'holt.demo.inspector.text';
      popText.surface = 'holt.demo.inspector';
      this.popoverGroup.add([popPanel, popText]);

      const mw = Math.min(340, vw - 36);
      const mh = 96;
      this.modalGroup = this.add.container(Math.round(vw / 2), Math.round(vh / 2 - 8));
      this.modalGroup.visible = modalOpen;
      const modPanel = this.add.panel(-mw / 2, -mh / 2, mw, mh, {
        fillColor: isLight ? 0x18181b : 0x151821,
        fillAlpha: 0.96,
        borderColor: isLight ? 0xf43f5e : 0xb5e853,
        borderAlpha: 0.95,
        borderWidth: 2,
        radius: 14,
      });
      modPanel.trackId = 'holt.demo.modal';
      modPanel.role = 'dialog';
      modPanel.surface = 'holt.demo.modal';
      const modTitle = this.add.text(-mw / 2 + 16, -mh / 2 + 15, 'MODAL BARRIER ACTIVE (band=600)', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: isLight ? '#fda4af' : '#b5e853',
        resolution: this.dpr,
      });
      modTitle.trackId = 'holt.demo.modal.title';
      modTitle.surface = 'holt.demo.modal';
      const modSub = this.add.text(
        -mw / 2 + 16,
        -mh / 2 + 39,
        'worldBlocked: true · World orbit paused.\nCheck live JSON SceneDigest on the right.',
        {
          fontFamily: 'Plus Jakarta Sans, Inter, sans-serif',
          fontSize: '11.5px',
          color: '#e2e8f0',
          resolution: this.dpr,
        },
      );
      modSub.trackId = 'holt.demo.modal.sub';
      modSub.surface = 'holt.demo.modal';
      this.modalGroup.add([modPanel, modTitle, modSub]);

      this.traceGroup.add([
        this.orbitGfx,
        otterSprite,
        this.piiPanel,
        this.piiText,
        this.popoverGroup,
        this.modalGroup,
      ]);
      this.root.add(this.traceGroup);

      // 2. Analytical GPU SDF Shader Lab Group
      this.sdfGroup = this.add.container(0, 0);
      const cw = Math.min(356, vw - 40);
      const ch = 148;
      this.cardGroup = this.add.container(Math.round(vw / 2), Math.round(vh / 2));

      this.mainPanel = this.add.panel(-cw / 2, -ch / 2, cw, ch, {
        fillColor: isLight ? 0xffffff : 0x202532,
        fillAlpha: 0.98,
        borderColor: isLight ? 0xe11d68 : 0xb5e853,
        borderAlpha: 0.92,
        borderWidth: curBorder,
        radius: curRadius,
        pixelStep: curStep,
      });

      this.badgeA = this.add.panel(-cw / 2 + 18, ch / 2 - 42, 118, 26, {
        fillColor: isLight ? 0xfdf2f8 : 0x2b3244,
        fillAlpha: 0.98,
        borderColor: isLight ? 0xec4899 : 0x38bdf8,
        borderAlpha: 0.75,
        borderWidth: 1.5,
        radius: Math.min(13, curRadius),
        pixelStep: curStep,
      });

      this.badgeB = this.add.panel(-cw / 2 + 146, ch / 2 - 42, 128, 26, {
        fillColor: isLight ? 0xf0fdf4 : 0x293624,
        fillAlpha: 0.98,
        borderColor: isLight ? 0x10b981 : 0xb5e853,
        borderAlpha: 0.75,
        borderWidth: 1.5,
        radius: Math.min(13, curRadius),
        pixelStep: curStep,
      });

      const titleText = this.add.text(-cw / 2 + 18, -ch / 2 + 18, 'PanelObject · Analytical GPU SDF', {
        fontFamily: 'Plus Jakarta Sans, Fredoka, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: isLight ? '#14151a' : '#f8fafc',
        resolution: this.dpr,
      });

      this.metaText = this.add.text(-cw / 2 + 18, -ch / 2 + 44, '', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11.5px',
        color: isLight ? '#475569' : '#cbd5e1',
        resolution: this.dpr,
      });

      const bAText = this.add.text(-cw / 2 + 28, ch / 2 - 35, '0 UI textures', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11px',
        color: isLight ? '#be185d' : '#7dd3fc',
        resolution: this.dpr,
      });
      const bBText = this.add.text(-cw / 2 + 156, ch / 2 - 35, '1 SDF draw', {
        fontFamily: 'JetBrains Mono, ui-monospace, monospace',
        fontSize: '11px',
        color: isLight ? '#047857' : '#bef264',
        resolution: this.dpr,
      });

      this.cardGroup.add([
        this.mainPanel,
        this.badgeA,
        this.badgeB,
        titleText,
        this.metaText,
        bAText,
        bBText,
      ]);
      this.sdfGroup.add(this.cardGroup);
      this.root.add(this.sdfGroup);

      this.syncPiiVisual();
      this.applySdfStyle();
      this.syncModeVisibility();
    }

    syncModeVisibility(): void {
      if (!this.traceGroup || !this.sdfGroup) return;
      this.traceGroup.visible = activeMode === 'trace';
      this.sdfGroup.visible = activeMode === 'sdf';
    }

    syncPiiVisual(): void {
      if (!this.piiText || !this.piiPanel) return;
      const isLight = opts.theme === 'light';
      const label = piiInjected
        ? 'TextObject: SECRET alice@corp.io · sk_live_9482'
        : 'TextObject: public_state = "otter_ready"';
      this.piiText.setText(label);
      this.piiText.setColor(
        piiInjected ? (isLight ? '#be123c' : '#fda4af') : isLight ? '#334155' : '#cbd5e1',
      );
      const targetW = Math.min(this.vw - 28, Math.max(290, Math.ceil(this.piiText.width) + 24));
      this.piiPanel.setSize(targetW, 30);
    }

    applySdfStyle(): void {
      if (!this.mainPanel) return;
      const isLight = opts.theme === 'light';
      const accent = isLight
        ? curStep > 0
          ? 0x7c3aed
          : 0xe11d68
        : curStep > 0
          ? 0xfde047
          : 0xb5e853;
      this.mainPanel.setRadius(curRadius).setPixelStep(curStep).setBorderStyle(curBorder, accent, 0.92);
      const smallR = Math.min(13, curRadius);
      const smallB = Math.max(1, Math.min(3, curBorder));
      this.badgeA
        .setRadius(smallR)
        .setPixelStep(curStep)
        .setBorderStyle(smallB, isLight ? 0xec4899 : 0x38bdf8, 0.78);
      this.badgeB
        .setRadius(smallR)
        .setPixelStep(curStep)
        .setBorderStyle(smallB, isLight ? 0x10b981 : 0xb5e853, 0.78);
      this.metaText.setText(
        `radius: ${curRadius}px · border: ${curBorder}px\npixelStep: ${curStep === 0 ? '0 (smooth analytic AA)' : `${curStep}px (retro pixel corners)`}`,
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

    animateOverlay(group: Container, visible: boolean): void {
      if (!group) return;
      group.visible = visible;
      if (visible) {
        this.tweens.spring({
          from: 0.88,
          to: 1,
          velocity: 2.2,
          stiffness: 340,
          damping: 17,
          onUpdate: (v) => group.setScale(v),
        });
      }
    }

    update(timeMs: number, deltaMs: number): void {
      if (activeMode === 'trace' && this.orbitGfx) {
        const isLight = opts.theme === 'light';
        const g = this.orbitGfx;
        g.clear();
        const cx = this.vw * 0.56;
        const cy = this.vh * 0.43;
        const r = 44;
        g.lineStyle(1.5, isLight ? 0xcbd5e1 : 0x475569, 0.65);
        g.strokeCircle(cx, cy, r);
        const angle = surfaces.isWorldBlocked() ? 0.9 : timeMs * 0.0026;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        g.fillStyle(isLight ? 0xe11d68 : 0xb5e853, 0.95);
        g.fillCircle(px, py, 8);
        g.fillStyle(isLight ? 0x8b5cf6 : 0x38bdf8, 0.85);
        g.fillCircle(cx - Math.cos(angle) * (r * 0.62), cy - Math.sin(angle) * (r * 0.62), 6);
      }

      this.digestAccum += deltaMs;
      if (this.digestAccum >= 240 && activeMode === 'trace') {
        this.digestAccum = 0;
        refreshDigest(this);
      }

      this.statAccum += deltaMs;
      if (this.statAccum >= 260 && activeMode === 'sdf') {
        this.statAccum = 0;
        const r = this.game.renderer as unknown as {
          stats?: () => { sdfPanels: number; sdfDraws: number };
        };
        const st = r?.stats?.();
        if (statPill && st) {
          statPill.textContent = `${st.sdfPanels} SDF panels · ${st.sdfDraws} draw · 0 UI tex`;
        }
      }
    }
  }

  function refreshDigest(sc: SubsystemStageScene): void {
    if (!traceJsonPre) return;
    const digest = buildSceneDigest(sc, {
      surfaces: surfaceDigestSource,
      traceId: opts.theme === 'kaplay' ? 'holt-kaplay-xray' : 'holt-pixi-xray',
      dpr: sc.dpr,
      maxNodes: 8,
    });
    const displayPayload = {
      traceId: digest.traceId,
      clock: digest.clock
        ? {
            frameSeq: digest.clock.frameSeq,
            simTimeMs: digest.clock.simTimeMs,
          }
        : null,
      surfaces: digest.surfaces
        ? {
            worldBlocked: digest.surfaces.worldBlocked,
            topBarrier: digest.surfaces.topBarrier,
            domZ: digest.surfaces.domZ,
          }
        : null,
      renderer: {
        type: digest.renderer.type,
        drawCalls: digest.renderer.drawCalls,
        sdfPanels: digest.renderer.sdfPanels,
        sdfDraws: digest.renderer.sdfDraws,
      },
      nodes: digest.nodes.slice(0, 4),
    };
    lastDigestObj = digest;
    const hl = new Set<string>(['holt.demo.modal', 'holt.demo.inspector', 'holt.lab.pii-text']);
    if (modalOpen) hl.add('__TRUE__');
    renderJsonInto(traceJsonPre, displayPayload, hl);

    if (traceFrameEl && digest.clock) {
      traceFrameEl.textContent = `frame #${digest.clock.frameSeq}`;
    }
    const rawStr = JSON.stringify(digest);
    const leaked = rawStr.includes('alice@corp.io') || rawStr.includes('sk_live');
    if (tracePiiBadge) {
      tracePiiBadge.textContent = leaked
        ? 'LEAK DETECTED'
        : piiInjected
          ? '0 leaks · secret text excluded'
          : '0 leaks · TextObject.text never read';
    }
    if (traceWorldBadge) {
      traceWorldBadge.textContent = digest.surfaces?.worldBlocked
        ? `BLOCKED (${digest.surfaces?.topBarrier?.id ?? 'modal'})`
        : 'OPEN (world interactive)';
    }
  }

  if (stageHost) {
    labSceneRef = new SubsystemStageScene();
    new Game({
      type: AUTO,
      parent: stageHost,
      width: Math.max(260, stageHost.clientWidth || 520),
      height: Math.max(210, stageHost.clientHeight || 250),
      backgroundColor: opts.theme === 'light' ? '#f6f7fb' : '#181b24',
      antialias: true,
      scene: labSceneRef,
    });
  }

  // Tab switching
  const stageWrap = document.getElementById('deck-stage-wrap');
  const foleyWrap = document.getElementById('deck-foley-wrap');

  function setTab(next: 'trace' | 'sdf' | 'foley'): void {
    activeMode = next;
    tabButtons.forEach((b) => {
      const on = b.dataset.labTab === next;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    tabPanes.forEach((p) => {
      p.hidden = p.dataset.labPane !== next;
    });
    if (stageWrap) stageWrap.hidden = next === 'foley';
    if (foleyWrap) foleyWrap.hidden = next !== 'foley';
    if (labSceneRef) {
      labSceneRef.syncModeVisibility();
      labSceneRef.applyDprCamera();
      if (next === 'sdf') labSceneRef.triggerSpring();
      if (next === 'trace') refreshDigest(labSceneRef);
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = (btn.dataset.labTab || 'trace') as 'trace' | 'sdf' | 'foley';
      setTab(target);
    });
  });

  // SDF controls
  radiusInput?.addEventListener('input', () => {
    curRadius = Number(radiusInput.value);
    if (radiusVal) radiusVal.textContent = `${curRadius}px`;
    labSceneRef?.applySdfStyle();
  });

  borderInput?.addEventListener('input', () => {
    curBorder = Number(borderInput.value);
    if (borderVal) borderVal.textContent = `${curBorder}px`;
    labSceneRef?.applySdfStyle();
  });

  stepButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      curStep = Number(btn.dataset.sdfStep || 0);
      stepButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      labSceneRef?.applySdfStyle();
    });
  });

  bounceBtn?.addEventListener('click', () => {
    labSceneRef?.triggerSpring();
  });

  // Trace controls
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
    if (labSceneRef) {
      labSceneRef.animateOverlay(labSceneRef.modalGroup, modalOpen);
      refreshDigest(labSceneRef);
    }
  });

  btnPii?.addEventListener('click', () => {
    piiInjected = !piiInjected;
    btnPii.classList.toggle('is-active', piiInjected);
    if (btnPiiState) btnPiiState.textContent = piiInjected ? 'INJECTED' : 'CLEAN';
    if (labSceneRef) {
      labSceneRef.syncPiiVisual();
      refreshDigest(labSceneRef);
    }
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
    btnPopover.classList.toggle('is-active', popoverOpen);
    if (btnPopoverState) btnPopoverState.textContent = popoverOpen ? 'ON' : 'OFF';
    if (labSceneRef) {
      labSceneRef.animateOverlay(labSceneRef.popoverGroup, popoverOpen);
      refreshDigest(labSceneRef);
    }
  });

  btnTraceCopy?.addEventListener('click', async () => {
    if (!lastDigestObj) return;
    try {
      await navigator.clipboard?.writeText(JSON.stringify(lastDigestObj, null, 2));
    } catch {}
    btnTraceCopy.textContent = 'Copied!';
    window.setTimeout(() => {
      btnTraceCopy.textContent = 'Copy JSON';
    }, 1200);
  });

  // Procedural Foley Soundboard
  initFoleyWaveform(opts.theme);
}

function initFoleyWaveform(theme: 'light' | 'kaplay'): void {
  const waveCanvas = document.getElementById('foley-wave-canvas') as HTMLCanvasElement | null;
  const waveTitle = document.getElementById('foley-wave-title');
  const waveMeta = document.getElementById('foley-wave-meta');
  const panInput = document.getElementById('foley-pan') as HTMLInputElement | null;
  const panVal = document.getElementById('foley-pan-val');
  const pads = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-foley-id]'));
  if (!waveCanvas) return;

  let variant = 0;
  let lastSamples: Float32Array = new Float32Array(0);
  let lastColor = theme === 'light' ? '#e11d68' : '#b5e853';

  const builders: Record<string, { label: string; color: string; synth: (v: number) => Float32Array }> = {
    wood: {
      label: 'buildStepWoodFoley()',
      color: theme === 'light' ? '#d97706' : '#fde047',
      synth: (v) => renderFoley(buildStepWoodFoley(v), 44100),
    },
    grass: {
      label: 'buildStepGrassFoley()',
      color: theme === 'light' ? '#059669' : '#a3e635',
      synth: (v) => renderFoley(buildStepGrassFoley(v), 44100),
    },
    stone: {
      label: 'buildStepStoneFoley()',
      color: theme === 'light' ? '#7c3aed' : '#c084fc',
      synth: (v) => renderFoley(buildStepStoneFoley(v), 44100),
    },
    swim: {
      label: 'buildSwimStrokeFoley()',
      color: theme === 'light' ? '#0284c7' : '#38bdf8',
      synth: (v) => renderFoley(buildSwimStrokeFoley(v), 44100),
    },
    chime: {
      label: 'tune() + renderVoices()',
      color: theme === 'light' ? '#e11d68' : '#fb923c',
      synth: (v) => {
        const chords = [
          [['c5', 1], ['e5', 1], ['g5', 1], ['c6', 1.6]] as const,
          [['d5', 1], ['f#5', 1], ['a5', 1], ['d6', 1.6]] as const,
          [['g4', 1], ['b4', 1], ['d5', 1], ['g5', 1.6]] as const,
        ];
        return renderVoices(
          tune(chords[v % chords.length], 0.06, {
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
    const h = Math.max(180, waveCanvas.clientHeight || 240);
    if (waveCanvas.width !== Math.round(w * dpr) || waveCanvas.height !== Math.round(h * dpr)) {
      waveCanvas.width = Math.round(w * dpr);
      waveCanvas.height = Math.round(h * dpr);
    }
    const ctx = waveCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const isLight = theme === 'light';
    ctx.strokeStyle = isLight ? 'rgba(148, 163, 184, 0.22)' : 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    if (samples.length === 0) return;

    const padX = 16;
    const usableW = w - padX * 2;
    const midY = h / 2 + 6;
    const amp = h * 0.36;
    const buckets = Math.max(64, Math.floor(usableW));
    const step = samples.length / buckets;

    ctx.fillStyle = isLight ? 'rgba(225, 29, 104, 0.10)' : 'rgba(181, 232, 83, 0.12)';
    ctx.beginPath();
    for (let i = 0; i < buckets; i++) {
      const start = Math.floor(i * step);
      const end = Math.min(samples.length, Math.max(start + 1, Math.floor((i + 1) * step)));
      let maxV = 0;
      for (let j = start; j < end; j++) if (samples[j] > maxV) maxV = samples[j];
      const x = padX + (i / (buckets - 1)) * usableW;
      const y = midY - maxV * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let i = buckets - 1; i >= 0; i--) {
      const start = Math.floor(i * step);
      const end = Math.min(samples.length, Math.max(start + 1, Math.floor((i + 1) * step)));
      let minV = 0;
      for (let j = start; j < end; j++) if (samples[j] < minV) minV = samples[j];
      const x = padX + (i / (buckets - 1)) * usableW;
      const y = midY - minV * amp;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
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

  function trigger(id: string, playAudio: boolean, btn?: HTMLButtonElement): void {
    const spec = builders[id];
    if (!spec) return;
    const t0 = performance.now();
    const samples = spec.synth(variant++);
    const elapsedMs = performance.now() - t0;
    lastSamples = samples;
    lastColor = spec.color;
    drawWaveform(samples, spec.color);
    const durMs = Math.round((samples.length / 44100) * 1000);
    if (waveTitle) waveTitle.textContent = spec.label;
    if (waveMeta) {
      waveMeta.textContent = `${samples.length.toLocaleString()} samples (${durMs} ms) · synthesized in ${elapsedMs.toFixed(2)} ms`;
    }
    if (btn) {
      pads.forEach((p) => p.classList.remove('is-hit'));
      btn.classList.add('is-hit');
    }
    if (playAudio) {
      const pan = Number(panInput?.value || 0);
      playPcm(samples, pan, 0.5);
    }
  }

  pads.forEach((pad) => {
    pad.addEventListener('click', () => {
      trigger(pad.dataset.foleyId ?? 'swim', true, pad);
    });
  });

  panInput?.addEventListener('input', () => {
    const v = Number(panInput.value);
    if (panVal) {
      panVal.textContent = v === 0 ? '0.0 C' : v < 0 ? `${v.toFixed(1)} L` : `+${v.toFixed(1)} R`;
    }
  });

  const ro = new ResizeObserver(() => {
    if (lastSamples.length > 0) drawWaveform(lastSamples, lastColor);
  });
  ro.observe(waveCanvas);
  trigger('swim', false, pads.find((p) => p.dataset.foleyId === 'swim'));
}
