import { build } from 'esbuild';
const here = process.cwd() + "/tools/bake";
const entry = `import { bakeGroups } from './bake.js';
import { chars } from './models/chars.js';
import { items } from './models/items.js';
import { tools } from './models/tools.js';
window.__bake = (o) => bakeGroups({ chars, items, tools }, o);
`;
try {
  const r = await build({ stdin: { contents: entry, resolveDir: here, sourcefile: 'bake-entry.js' }, bundle: true, format: 'iife', write: false, logLevel: 'warning', nodePaths: [here + '/node_modules'] });
  console.log('bundle ok', r.outputFiles[0].text.length);
} catch (e) { console.log('bundle failed'); }
