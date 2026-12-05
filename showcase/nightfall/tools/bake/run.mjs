// Bakes the sprite atlas: node tools/bake/run.mjs [--only name,name] [--held tool,..] [--clip name] [--out assets]
// With no --only it bakes every group but the style samples (`sample`): see GAME_GROUPS below.
// Renders every model in headless Chromium (software WebGL2) and writes atlas.webp (lossless), atlas.json and review sheets.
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
const GROUP_FILES = { sample: 'sample.js', env: 'env.js', struct: 'struct.js', items: 'items.js', tools: 'tools.js', chars: 'chars.js', animals: 'animals.js' };
// The game's atlas is every group but the style samples. `sample/survivor` would be a second actor named `survivor`
// next to `chars/survivor`, and the engine then drops the bare `survivor/<clip>` alias that the game plays clips by.
const GAME_GROUPS = Object.keys(GROUP_FILES).filter((g) => g !== 'sample');
const only = opt('only', null)?.split(',') ?? GAME_GROUPS;
const heldOnly = opt('held', null)?.split(',') ?? null; // bake only these held tools (quick iteration on a grip)
const clip = opt('clip', null); // bake only the frames of one clip (quick iteration on a pose)
const outDir = path.resolve(root, opt('out', 'assets'));
const previewDir = path.basename(outDir) === 'assets' ? path.resolve(root, 'out/bake') : outDir; // review sheets next to a scratch atlas
await mkdir(outDir, { recursive: true });
await mkdir(previewDir, { recursive: true });

// With --only, bundle just the named groups: a half-written group file must not break everyone else's bake.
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

// Two actor paths under one bare name make the engine drop the bare `<name>/<clip>` alias (anims.js: canBareAlias),
// and a game that plays clips by that name throws on its first frame. Fail the bake rather than ship such an atlas.
const actors = new Map();
for (const name of Object.keys(result.json.frames)) {
  const m = /^(.+)\/([^/]+)\/d\d+\/f\d+$/.exec(name);
  if (!m) continue;
  const bare = m[1].split('/').pop();
  if (!actors.has(bare)) actors.set(bare, new Set());
  actors.get(bare).add(m[1]);
}
const clashes = [...actors].filter(([, paths]) => paths.size > 1);
if (clashes.length) {
  console.error(`baked atlas has actors that share a name: ${clashes.map(([bare, paths]) => `${bare} (${[...paths].join(' and ')})`).join('; ')}`);
  process.exit(1);
}

const save = async (file, dataUrl) => writeFile(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
for (let i = 0; i < result.atlas.length; i++) await save(path.join(outDir, i ? `atlas-${i}.webp` : 'atlas.webp'), result.atlas[i]);
await writeFile(path.join(outDir, 'atlas.json'), JSON.stringify(result.json));
for (const [group, dataUrl] of Object.entries(result.previews)) await save(path.join(previewDir, `preview-${group}.png`), dataUrl);
console.log(`baked ${result.count} sprites into ${result.json.sizes.map((s) => s.join('×')).join(' + ')} in ${((Date.now() - t0) / 1000).toFixed(1)}s → ${path.relative(root, outDir)}/atlas.{webp,json}`);
console.log(`review sheets: ${Object.keys(result.previews).map((g) => `${path.relative(root, previewDir)}/preview-${g}.png`).join(', ')}`);
if (problems.length) { console.log(`problems:\n${[...new Set(problems)].slice(0, 10).join('\n')}`); process.exitCode = 1; }
