// Bakes a sample of the game's models with this project's baker and with @holtjs/craft/three and compares them.
// Usage: node tools/bake/crosscheck.mjs
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const bundle = await build({ entryPoints: [path.join(here, 'crosscheck.js')], bundle: true, format: 'iife', write: false, logLevel: 'warning', nodePaths: [path.join(root, 'node_modules')] });
const candidates = [process.env.CHROMIUM_PATH, path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), '/usr/bin/chromium', '/usr/bin/google-chrome'].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const result = await page.evaluate((o) => window.__crosscheck(o), {
  names: ['env/tree_a#0', 'env/boulder#0', 'env/berry_bush#0', 'struct/tower_arrow', 'struct/campfire#0', 'struct/chest', 'items/axe', 'items/berries', 'tools/axe', 'tools/spear', 'chars/survivor', 'chars/zombie'],
  clips: ['idle', 'walk'],
});
await browser.close();

console.log(`view: ${JSON.stringify(result.view)}`);
console.log('model                 frames  size        craft size  size≠  worst  mean    core worst  core mean  anchorΔ');
for (const r of result.rows) {
  console.log(`${r.name.padEnd(21)} ${String(r.frames).padStart(6)}  ${r.size.join('×').padEnd(10)}  ${r.craftSize.join('×').padEnd(10)}  ${String(r.sizeMismatch).padStart(5)}  ${String(r.worstDiff).padStart(5)}  ${String(r.meanDiff).padEnd(6)}  ${String(r.coreWorst).padStart(10)}  ${String(r.coreMean).padEnd(9)}  ${String(r.anchorDelta).padStart(7)}`);
}
console.log(`unknown names: ${JSON.stringify(result.unknown)}`);
console.log(`trim: ${JSON.stringify(result.trim)}`);
console.log(`channels: ${JSON.stringify(result.channels)}`);
console.log(`atlas: ${JSON.stringify(result.atlas)}`);
await mkdir(path.join(root, 'out'), { recursive: true });
await writeFile(path.join(root, 'out/crosscheck-craft-three.json'), JSON.stringify(result, null, 1));
if (problems.length) { console.log(`problems:\n${[...new Set(problems)].slice(0, 10).join('\n')}`); process.exitCode = 1; }
