// Bun's bundler against esbuild for the game page: build time, bundle size, and a page built with Bun to boot.
// Usage: bun tools/dbg/bun-build-check.mjs      (then: node tools/shot.mjs --html out/nightfall-bun.html --query "autostart=1")
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dir, '../..');
const entry = path.join(root, 'src/main.js');
const loaders = { '.png': 'dataurl', '.json': 'json' };
const esbuildOnce = async () => {
  const r = await build({
    entryPoints: [entry], bundle: true, format: 'iife', minify: true, target: 'es2020', legalComments: 'inline', write: false,
    tsconfigRaw: '{}', loader: loaders, logLevel: 'warning',
  });
  return { text: r.outputFiles[0].text };
};
// Bun.build's own `loader: { '.png': 'dataurl' }` left the import empty in 1.4.5 (even for a 70-byte PNG), so the
// atlas is inlined by a load plugin instead.
const inlinePng = {
  name: 'png-data-url',
  setup(b) {
    b.onLoad({ filter: /\.png$/ }, async (args) => {
      const data = await readFile(args.path);
      return { contents: `export default ${JSON.stringify(`data:image/png;base64,${data.toString('base64')}`)};`, loader: 'js' };
    });
  },
};
const bunOnce = async () => {
  const r = await Bun.build({ entrypoints: [entry], target: 'browser', format: 'iife', minify: true, loader: { '.json': 'json' }, plugins: [inlinePng] });
  if (!r.success) throw new Error(r.logs.map(String).join('\n'));
  return { text: await r.outputs.find((o) => o.kind === 'entry-point').text() };
};
const run = async (name, fn) => {
  const times = [];
  let out;
  for (let i = 0; i < 3; i++) {
    const t = performance.now();
    out = await fn();
    times.push(performance.now() - t);
  }
  const kb = (out.text.length / 1024).toFixed(0);
  console.log(`${name.padEnd(8)} ${times.map((t) => `${t.toFixed(0)} ms`).join(', ')}   bundle ${kb} kB`);
  return out.text;
};
const es = await run('esbuild', esbuildOnce);
const bun = await run('Bun.build', bunOnce);
const template = await readFile(path.join(root, 'src/nightfall.html'), 'utf8');
await mkdir(path.join(root, 'out'), { recursive: true });
await writeFile(path.join(root, 'out/nightfall-bun.html'), template.replace('/*__BUNDLE__*/', () => bun.replace(/<\/script/gi, '<\\/script')));
console.log(`wrote out/nightfall-bun.html (${(bun.length / 1024).toFixed(0)} kB; esbuild's bundle is ${((bun.length - es.length) / 1024).toFixed(0)} kB ${bun.length >= es.length ? 'smaller' : 'larger'})`);
