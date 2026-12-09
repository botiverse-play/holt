// Bundles src/main.js (+ @holtjs/stage, tree-shaken, and the four data sheets as text) into one self-contained page.
// Usage: node build.mjs [--publish]   (run from this folder)
// Writes dist/index.html, the page the tools run against; it is not committed. With --publish the same page is
// copied to the site's public folder (public/showcase/tomb-defenders-remake/index.html at the repository root),
// which is what https://holt.js.org/showcase/tomb-defenders-remake/ serves.
import { build } from 'esbuild';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

await mkdir('dist', { recursive: true });
const result = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  target: 'es2020',
  legalComments: 'inline',
  write: false,
  logLevel: 'warning',
  tsconfigRaw: '{}', // the site's own tsconfig.json (Astro) is not this project's; do not let esbuild read it
  loader: { '.dl': 'text' },
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const template = await readFile('src/index.html', 'utf8');
if (!template.includes('/*__BUNDLE__*/')) throw new Error('src/index.html has no /*__BUNDLE__*/ marker');
const html = template.replace('/*__BUNDLE__*/', () => js);
await writeFile('dist/index.html', html);
console.log(`tomb-defenders-remake: ${(html.length / 1024).toFixed(1)} kB (bundle ${(js.length / 1024).toFixed(1)} kB) → dist/index.html`);
if (process.argv.includes('--publish')) {
  const target = path.join(root, 'public', 'showcase', 'tomb-defenders-remake', 'index.html');
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile('dist/index.html', target);
  console.log(`published → ${path.relative(root, target)}`);
}
