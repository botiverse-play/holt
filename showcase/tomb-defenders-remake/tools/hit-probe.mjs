// A probe: screenshots of the frames around a moment of a played battle, to look at what a hit does to the
// picture.   node tools/hit-probe.mjs --seed 2 --from 68 --seconds 0.8 --fps 30 --out <dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { chromePath, servePage } from './serve.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const seed = opt('--seed', '2');
const from = opt('--from', '68');
const seconds = Number(opt('--seconds', 0.8));
const fps = Number(opt('--fps', 30));
const out = path.resolve(opt('--out', 'out/hit-probe'));
mkdirSync(out, { recursive: true });
const site = await servePage();
const browser = await chromium.launch({
  executablePath: chromePath(),
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-webgpu', '--enable-features=Vulkan,UseSkiaRenderer', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${site.url}?capture=1&map=${opt("--map", "battle_island")}&w=960&h=540&seconds=${seconds}&seed=${seed}&from=${from}`);
await page.waitForFunction(() => window.__RENDER_DONE__ || window.__RENDER_ERROR__, null, { timeout: 180000 });
const error = await page.evaluate(() => window.__RENDER_ERROR__ ?? null);
if (error) throw new Error(error);
const rows = [];
for (let i = 0; i < Math.round(seconds * fps); i++) {
  await page.evaluate(([t, s]) => window.__renderFrame(t, s), [i / fps, seconds]);
  const png = await page.screenshot({ type: 'png' });
  writeFileSync(path.join(out, `f${String(i).padStart(3, '0')}.png`), png);
  const info = await page.evaluate(() => {
    const p = window.__play?.state?.() ?? null; if (p) { delete p.items; }
    return { ui: document.getElementById('ui')?.getBoundingClientRect().toJSON(), canvas: document.querySelector('canvas')?.getBoundingClientRect().toJSON(), play: p };
  }).catch((e) => ({ err: String(e) }));
  rows.push({ i, t: i / fps, ...info });
}
writeFileSync(path.join(out, 'frames.json'), JSON.stringify({ rows, errors }, null, 1));
await browser.close();
await site.close();
console.log(`${rows.length} frames in ${out}; ${errors.length} console errors`);
