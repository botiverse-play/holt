// 卡塔尔坟墓守卫者重制版 — the page. Reads the four sheets, builds the world of one map and shows it in 3D.
//
//   ?map=<key>       which map of maps.dl (default battle_island)
//   ?capture=1       no loop: the tools drive frames with window.__renderFrame(t) and read window.__RENDER_DONE__
//   ?w=1280&h=720    the size of the frame
import { OrbitControls3D, createEngine, isRgbaFrameBlank3D } from '@holtjs/stage/entity';
import contentDl from '../data/content.dl';
import gameDl from '../data/game.dl';
import mapsDl from '../data/maps.dl';
import rulesDl from '../data/rules.dl';
import { VIEW, buildScene, focusOf } from './render.js';
import { buildWorld, readSheets } from './world.js';

const params = new URLSearchParams(location.search);
const capture = params.get('capture') === '1';
const W = Number(params.get('w') ?? 1280);
const H = Number(params.get('h') ?? 720);

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

async function main() {
  const sheets = readSheets({ content: contentDl, maps: mapsDl, game: gameDl, rules: rulesDl });
  const world = buildWorld(sheets, params.get('map') ?? 'battle_island');

  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw new Error('WebGPU is not available in this browser');
  const device = await adapter.requestDevice();
  const errors = [];
  device.addEventListener('uncapturederror', (e) => errors.push(String(e.error?.message ?? e.error ?? e)));

  const engine = await createEngine({ width: W, height: H, device, msaaSamples: 4 });
  const view = buildScene(engine, world, { aspect: W / H });

  const canvas = document.getElementById('view');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const show = (rgba) => ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), W, H), 0, 0);
  const hud = document.getElementById('hud');

  const focus = focusOf(world);
  const middle = [world.size / 2, 0, world.size / 2];
  const wide = VIEW.tilesAcross / (world.size * 1.25); // far enough to see the whole map
  /**
   * The camera's path for a clip of `seconds` length: the whole map from above, then down to the original's
   * framing on what the map places, then a push in on the first figure, which walks and then attacks. The
   * target drifts in a small circle while the camera is far, so the overview is not a still.
   */
  const path = (t, seconds = 12) => {
    const k = smooth((t - seconds * 0.3) / (seconds * 0.35));
    const close = smooth((t - seconds * 0.65) / (seconds * 0.3));
    const a = t * 0.22;
    const r = (1 - k) * world.size * 0.08;
    const target = [middle[0] + (focus[0] - middle[0]) * k + Math.cos(a) * r, 0, middle[2] + (focus[2] - middle[2]) * k + Math.sin(a) * r];
    if (view.counts.agents) {
      const figure = view.figurePose(0, t).position;
      target[0] += (figure[0] - target[0]) * close;
      target[1] += (figure[1] + 0.45 - target[1]) * close;
      target[2] += (figure[2] - target[2]) * close;
    }
    return { target, zoom: wide + (1 - wide) * k + 3.5 * close };
  };
  const draw = async () => {
    engine.update(1 / 30);
    const rgba = await engine.renderFrameAsync();
    show(rgba);
    return { ...engine.lastRenderStats, blank: isRgbaFrameBlank3D(rgba, W, H), errors };
  };
  /** One frame of the clip at `t` seconds. */
  const renderFrame = async (t, seconds) => {
    const { target, zoom } = path(t, seconds);
    view.setFigures(t);
    view.setView(target, zoom);
    return draw();
  };
  /** Looks straight at a cell, at the original's framing: the tools read the colour of the ground there. */
  const lookAt = async (x, y) => {
    view.setFigures(0);
    view.setView([x + 0.5, 0, y + 0.5], 1);
    return draw();
  };

  window.__world = {
    key: world.key,
    size: world.size,
    terrains: world.terrains.length,
    things: world.things.length,
    loose: world.loose,
    view: VIEW,
    ...view.counts,
  };
  /** Looks at figure `i` at time `t`, close up: the tools check that it is drawn and that it moves. */
  const lookAtFigure = async (i, t, zoom = 3) => {
    view.setFigures(t);
    const p = view.figurePose(i, t).position;
    view.setView([p[0], p[1] + 0.45, p[2]], zoom);
    return draw();
  };

  window.__renderFrame = renderFrame;
  window.__lookAt = lookAt;
  window.__lookAtFigure = lookAtFigure;

  const caption = `${world.name} · ${world.size}×${world.size} · ${world.things.length} things · ${view.counts.agents} figures`;
  if (capture) {
    const stats = await renderFrame(Number(params.get('t') ?? 0), Number(params.get('seconds') ?? 12));
    hud.textContent = caption;
    window.__RENDER_DONE__ = { stats, world: window.__world };
    return;
  }

  const controls = new OrbitControls3D({ camera: view.camera, target: focus, minDistance: 6, maxDistance: 900 });
  hud.textContent = `${caption} · drag to orbit, wheel to zoom`;
  let last = performance.now();
  const loop = async (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    controls.update(dt);
    view.setFigures(now / 1000);
    engine.update(dt);
    show(await engine.renderFrameAsync());
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

main().catch((err) => {
  console.error(err);
  window.__RENDER_ERROR__ = String(err?.stack ?? err);
  const hud = document.getElementById('hud');
  if (hud) hud.textContent = `could not start: ${err?.message ?? err}`;
});
