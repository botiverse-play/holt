// Bundles src/main.js (+ @holtjs/stage, tree-shaken, and the embedded sprite atlas) into one self-contained page.
// Usage: node build.mjs   (run from this folder)
// Writes the page the tools run against (dist/nightfall.html, not committed) and the showcase page that ships with
// the site (../../public/showcase/nightfall/index.html, committed).
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const showcase = path.resolve('../../public/showcase/nightfall/index.html');
await mkdir('dist', { recursive: true });
await mkdir(path.dirname(showcase), { recursive: true });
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
  loader: { '.png': 'dataurl', '.webp': 'dataurl', '.json': 'json' },
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const template = await readFile('src/nightfall.html', 'utf8');
if (!template.includes('/*__BUNDLE__*/')) throw new Error('src/nightfall.html has no /*__BUNDLE__*/ marker');
const html = template.replace('/*__BUNDLE__*/', () => js);
await writeFile('dist/nightfall.html', html);
await writeFile(showcase, html);
console.log(`nightfall: ${(html.length / 1024).toFixed(1)} kB (bundle ${(js.length / 1024).toFixed(1)} kB) → dist/nightfall.html, ${path.relative(process.cwd(), showcase)}`);
