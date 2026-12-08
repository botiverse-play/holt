// Bundles src/main.js (+ @holtjs/stage, tree-shaken, and the four data sheets as text) into one self-contained page.
// Usage: node build.mjs   (run from this folder)
// Writes dist/index.html, the page the tools run against. It is not committed, and nothing is published to the
// site from here: where the page goes live is artin's call.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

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
