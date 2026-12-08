// Bundles src/main.js (+ @holtjs/stage, tree-shaken, and the embedded sprite atlas) into one self-contained page.
// Usage: node build.mjs   (run from this folder)
// Writes the page the tools run against (dist/nightfall.html, not committed) and the showcase page that ships with
// the site (../../public/showcase/nightfall/index.html, committed), and next to each the files that make the page an
// app on a phone: the manifest, the icons (assets/pwa, drawn by tools/icons.mjs) and the service worker (src/sw.js).
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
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

// The service worker's version is the page's own hash: a new page is a new worker, which takes a fresh copy of it.
const worker = await readFile('src/sw.js', 'utf8');
if (!worker.includes('__VERSION__')) throw new Error('src/sw.js has no __VERSION__ marker');
const manifest = {
  name: '孤岛守夜 · Nightfall',
  short_name: '孤岛守夜',
  description: '白天采集，天黑前生起火，守住孤岛。 A survival game built on @holtjs/stage.',
  lang: 'zh-CN',
  start_url: './',
  scope: './',
  display: 'fullscreen',
  orientation: 'landscape',
  background_color: '#17222b',
  theme_color: '#17222b',
  icons: [
    { src: './icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: './icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
const extras = [
  ['manifest.webmanifest', `${JSON.stringify(manifest, null, 2)}\n`],
  ['sw.js', worker.replace('__VERSION__', createHash('sha256').update(html).digest('hex').slice(0, 12))],
];
for (const file of (await readdir('assets/pwa')).sort()) extras.push([file, await readFile(path.join('assets/pwa', file))]);
for (const dir of ['dist', path.dirname(showcase)]) for (const [file, body] of extras) await writeFile(path.join(dir, file), body);
console.log(`nightfall: ${(html.length / 1024).toFixed(1)} kB (bundle ${(js.length / 1024).toFixed(1)} kB) → dist/nightfall.html, ${path.relative(process.cwd(), showcase)}; + ${extras.map(([file]) => file).join(', ')}`);
