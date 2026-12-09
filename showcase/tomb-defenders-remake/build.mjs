// Bundles src/main.js and the four data sheets (as text) into one page. The engine is not bundled: the page
// loads @holtjs/stage through an import map from /stage/assets/*.js, the ESM modules the site's build copies
// out of the installed engine (scripts/build-demos.mjs at the repository root), so the page always runs the
// engine the site serves and no engine version is pinned in the page.
// Usage: node build.mjs [--publish]   (run from this folder)
// Writes dist/index.html, the page the tools run against (tools/serve.mjs serves it with the engine); it is
// not committed. With --publish the same page is copied to the site's public folder
// (public/showcase/tomb-defenders-remake/index.html at the repository root), which is what
// https://holt.js.org/showcase/tomb-defenders-remake/ serves.
import { build } from 'esbuild';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

await mkdir('dist', { recursive: true });
const result = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020',
  legalComments: 'inline',
  write: false,
  external: ['@holtjs/stage', '@holtjs/stage/*'],
  logLevel: 'warning',
  tsconfigRaw: '{}', // the site's own tsconfig.json (Astro) is not this project's; do not let esbuild read it
  loader: { '.dl': 'text' },
});
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
// the import map: every engine module the bundle imports, under the name the site publishes it by
const specifiers = [...new Set([...js.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](@holtjs\/stage(?:\/[^"']+)?)["']/g)].map((m) => m[1]))].sort();
if (specifiers.length === 0) throw new Error('the bundle imports no engine module: the external pattern no longer matches');
const imports = Object.fromEntries(specifiers.map((s) => [s, s === '@holtjs/stage' ? '/stage/assets/index.js' : `/stage/assets/${s.slice('@holtjs/stage/'.length)}.js`]));
const template = await readFile('src/index.html', 'utf8');
for (const marker of ['/*__IMPORT_MAP__*/', '/*__BUNDLE__*/']) if (!template.includes(marker)) throw new Error(`src/index.html has no ${marker} marker`);
const html = template.replace('/*__IMPORT_MAP__*/', () => JSON.stringify({ imports }, null, 2)).replace('/*__BUNDLE__*/', () => js);
await writeFile('dist/index.html', html);
console.log(`tomb-defenders-remake: ${(html.length / 1024).toFixed(1)} kB (bundle ${(js.length / 1024).toFixed(1)} kB, engine from /stage/assets: ${specifiers.join(', ')}) → dist/index.html`);
if (process.argv.includes('--publish')) {
  const target = path.join(root, 'public', 'showcase', 'tomb-defenders-remake', 'index.html');
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile('dist/index.html', target);
  console.log(`published → ${path.relative(root, target)}`);
}
