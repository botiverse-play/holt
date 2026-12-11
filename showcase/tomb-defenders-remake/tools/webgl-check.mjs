// The page without WebGPU: it must draw with WebGL2 (the engine's second backend), and draw the same picture.
//   1. a browser that has no navigator.gpu starts the game, on WebGL2, with no error and a frame that is not blank;
//   2. so does one whose WebGPU gives no adapter, and one whose adapter refuses a device;
//   3. the frame is close to the WebGPU one: the same seed and moment, compared in blocks of pixels;
//   4. played live, the frames follow the player; the menu starts too;
//   5. with neither, the engine's software renderer draws.
//
//   node build.mjs --publish && node tools/webgl-check.mjs [folder for screenshots]
import path from 'node:path';
import { chromium } from 'playwright-core';
import { chromePath, servePage } from './serve.mjs';

const shots = process.argv[2] ?? null;
const problems = [];
const expect = (ok, msg) => ok || problems.push(msg);
const site = await servePage();
const browser = await chromium.launch({ executablePath: chromePath(), args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const WITHOUT = {
  none: () => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }),
  adapter: () => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => ({ requestAdapter: async () => null }) }),
  device: () => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => ({ requestAdapter: async () => ({ requestDevice: async () => { throw new Error('no device'); } }) }) }),
  both: () => {
    Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined });
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return /webgl/.test(kind) ? null : real.call(this, kind, ...rest);
    };
    if (globalThis.OffscreenCanvas) OffscreenCanvas.prototype.getContext = () => null;
  },
};
const open = async (query, without, wait = () => window.__RENDER_DONE__ || window.__RENDER_ERROR__) => {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.setDefaultTimeout(240000);
  page.on('pageerror', (e) => problems.push(`${query} (${without}): ${e.message}`));
  if (without) await page.addInitScript(WITHOUT[without]);
  await page.goto(`${site.url}${query}`);
  await page.waitForFunction(wait);
  return page;
};
const look = (page) =>
  page.evaluate(() => {
    const c = document.getElementById('view');
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    // the mean colour of each block of 20 x 20 pixels
    const blocks = [];
    for (let by = 0; by < c.height; by += 20)
      for (let bx = 0; bx < c.width; bx += 20) {
        const m = [0, 0, 0];
        let n = 0;
        for (let y = by; y < Math.min(c.height, by + 20); y++)
          for (let x = bx; x < Math.min(c.width, bx + 20); x++, n++) for (let k = 0; k < 3; k++) m[k] += px[(y * c.width + x) * 4 + k];
        blocks.push(m.map((v) => v / n));
      }
    return { error: window.__RENDER_ERROR__ ?? null, backend: window.__engine?.backend ?? null, done: window.__RENDER_DONE__?.stats ?? null, blocks };
  });

try {
  const QUERY = '?capture=1&seed=3&w=640&h=360&clock=720&t=2&map=';
  for (const map of ['battle_island', 'archipelago']) {
    const a = await open(`${QUERY}${map}&gpu=webgpu`, null);
    const b = await open(QUERY + map, 'none');
    const [gpu, gl] = [await look(a), await look(b)];
    if (shots) for (const [p, n] of [[a, 'webgpu'], [b, 'webgl2']]) await p.screenshot({ path: path.join(shots, `${map}-${n}.png`) });
    await a.close();
    await b.close();
    expect(gpu.error === null && gpu.backend === 'webgpu', `${map} with WebGPU: ${gpu.backend}, ${gpu.error}`);
    expect(gl.error === null && gl.backend === 'webgl2', `${map} without WebGPU: ${gl.backend}, ${gl.error}`);
    if (gl.error || gpu.error) continue;
    expect(gl.done.blank === false && gl.done.errors.length === 0, `${map} on WebGL2: blank ${gl.done.blank}, ${gl.done.errors}`);
    const off = gpu.blocks.map((m, i) => Math.max(...m.map((v, k) => Math.abs(v - gl.blocks[i][k]))));
    const mean = off.reduce((x, y) => x + y, 0) / off.length;
    const far = off.filter((v) => v > 60).length / off.length;
    console.log(`${map}: WebGL2 is ${mean.toFixed(1)} of 255 from WebGPU, ${(far * 100).toFixed(1)}% of the blocks are more than 60 off`);
    expect(mean < 25 && far < 0.05, `${map}: the WebGL2 frame is not the WebGPU one (${mean.toFixed(1)} of 255, ${(far * 100).toFixed(1)}% far off)`);
  }
  for (const without of ['adapter', 'device']) {
    const p = await open(`${QUERY}battle_island`, without);
    const got = await look(p);
    expect(got.error === null && got.backend === 'webgl2', `no ${without}: ${got.backend}, ${got.error}`);
    await p.close();
  }
  {
    // live
    const p = await open('?map=battle_island&seed=3&w=640&h=360&clock=720', 'none', () => window.__RENDER_ERROR__ || (window.__game && window.__play.state().time > 2));
    const before = await look(p);
    expect(before.error === null && before.backend === 'webgl2', `live: ${before.backend}, ${before.error}`);
    if (!before.error) {
      await p.evaluate(() => window.__game.run({ type: 'move', x: window.__game.player.cellX + 4, y: window.__game.player.cellY + 4 }));
      const t = await p.evaluate(() => window.__play.state().time);
      await p.waitForFunction((x) => window.__play.state().time > x + 3, t);
      const after = await look(p);
      const moved = after.blocks.filter((m, i) => m.some((v, k) => Math.abs(v - before.blocks[i][k]) > 8)).length;
      expect(moved > 20 && after.backend === 'webgl2', `live, the picture does not follow the player (${moved} blocks changed, ${after.backend})`);
      // what the page shows is the engine's frame: the same scene, read back from the engine, looks like it
      const off = await p.evaluate(async () => {
        const c = document.getElementById('view');
        const page = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        const frame = await window.__engine.renderFrameAsync();
        let sum = 0;
        for (let i = 0; i < page.length; i++) if (i % 4 < 3) sum += Math.abs(page[i] - frame[i]);
        return sum / (page.length * 0.75);
      });
      expect(off < 25, `live, the page does not show the engine's frame (${off.toFixed(1)} of 255 apart)`);
      console.log(`live: the page is ${off.toFixed(1)} of 255 from the engine's own frame`);
      if (shots) await p.screenshot({ path: path.join(shots, 'live-webgl2.png') });
    }
    await p.close();
    const m = await open('?screen=menu&w=640&h=360', 'none', () => window.__RENDER_ERROR__ || window.__menu);
    const menu = await look(m);
    expect(menu.error === null && menu.backend === 'webgl2', `the menu: ${menu.backend}, ${menu.error}`);
    await m.close();
    const q = await open(`${QUERY}battle_island`, 'both');
    const none = await look(q);
    expect(none.error === null && none.backend === 'software' && none.done.blank === false, `with neither WebGPU nor WebGL2: ${none.backend}, ${none.error}`);
    await q.close();
  }
} finally {
  await browser.close();
  await site.close();
}
if (problems.length) {
  console.error(`${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('without WebGPU the page draws with WebGL2');
