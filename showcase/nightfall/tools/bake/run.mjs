// Bakes the sprite atlas: node tools/bake/run.mjs [--only name,name] [--held tool,..] [--clip name] [--out assets]
// Renders every model in headless Chromium (software WebGL2) and writes atlas.png, atlas.json and review sheets.
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const only = opt('only', null)?.split(',') ?? null;
const heldOnly = opt('held', null)?.split(',') ?? null; // bake only these held tools (quick iteration on a grip)
const clip = opt('clip', null); // bake only the frames of one clip (quick iteration on a pose)
const outDir = path.resolve(root, opt('out', 'assets'));
const previewDir = path.basename(outDir) === 'assets' ? path.resolve(root, 'out/bake') : outDir; // review sheets next to a scratch atlas
await mkdir(outDir, { recursive: true });
await mkdir(previewDir, { recursive: true });

// With --only, bundle just the named groups: a half-written group file must not break everyone else's bake.
const GROUP_FILES = { sample: 'sample.js', env: 'env.js', struct: 'struct.js', items: 'items.js', tools: 'tools.js', chars: 'chars.js', animals: 'animals.js' };
const subset = only && only.length > 0 && only.every((g) => GROUP_FILES[g]) ? only : null;
const entry = subset
  ? `import { bakeGroups } from './bake.js';
${subset.map((g) => `import { ${g} } from './models/${GROUP_FILES[g]}';`).join('\n')}
window.__bake = (o) => bakeGroups({ ${subset.join(', ')} }, o);
`
  : null;
const bundle = await build({
  ...(entry ? { stdin: { contents: entry, resolveDir: here, sourcefile: 'bake-entry.js' } } : { entryPoints: [path.join(here, 'page.js')] }),
  bundle: true, format: 'iife', write: false, logLevel: 'warning', nodePaths: [path.join(root, 'node_modules')],
});
const candidates = [process.env.CHROMIUM_PATH, path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'), '/usr/bin/chromium', '/usr/bin/google-chrome'].filter(Boolean);
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chromium binary found');

const browser = await chromium.launch({ executablePath, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const t0 = Date.now();
let result;
try {
  result = await page.evaluate((o) => window.__bake(o), { only, heldOnly, clip });
} catch (err) {
  // A failure inside the page (a model that throws while building, say) must not hide the page's own error log.
  console.error(`bake failed: ${err.message.split('\n')[0]}`);
  if (problems.length) console.error(`page errors:\n${[...new Set(problems)].slice(0, 10).join('\n')}`);
  await browser.close();
  process.exit(1);
}
await browser.close();

const save = async (file, dataUrl) => writeFile(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
await save(path.join(outDir, 'atlas.png'), result.atlas);
await writeFile(path.join(outDir, 'atlas.json'), JSON.stringify(result.json));
for (const [group, dataUrl] of Object.entries(result.previews)) await save(path.join(previewDir, `preview-${group}.png`), dataUrl);
console.log(`baked ${result.count} sprites into ${result.json.size.join('×')} in ${((Date.now() - t0) / 1000).toFixed(1)}s → ${path.relative(root, outDir)}/atlas.{png,json}`);
console.log(`review sheets: ${Object.keys(result.previews).map((g) => `${path.relative(root, previewDir)}/preview-${g}.png`).join(', ')}`);
if (problems.length) { console.log(`problems:\n${[...new Set(problems)].slice(0, 10).join('\n')}`); process.exitCode = 1; }
