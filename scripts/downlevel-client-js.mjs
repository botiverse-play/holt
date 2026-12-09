#!/usr/bin/env node
// Post-build downleveling pass ensuring all non-showcase client JS bundles
// (Starlight /_astro/*.js, Pagefind /pagefind/*.js, /stage/**, /craft/**)
// and inline <script> blocks in generated HTML parse cleanly on older mobile
// browser engines (Chrome 78+ / ES2019, avoiding ?., ??, ??=, ||=, &&=).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformWithOxc } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');

if (!fs.existsSync(distDir)) {
  throw new Error('downlevel-client-js: dist/ directory not found; run astro build first');
}

function stripStringsAndComments(src) {
  // Strip JS comments and string/template literals conservatively for post-transform verification
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""');
}

function findEs2020OperatorsOutsideStrings(code) {
  // Use Oxc itself at target es2022 vs chrome78? Even simpler: scan token stream skipping strings, regexes, comments.
  const stripped = stripStringsAndComments(code);
  const hits = [];
  if (/\?\.(?!\d)/.test(stripped)) hits.push('?.');
  if (/\?\?=/.test(stripped)) hits.push('??=');
  if (/\|\|=/.test(stripped)) hits.push('||=');
  if (/&&=/.test(stripped)) hits.push('&&=');
  if (/\?\?(?!=)/.test(stripped)) hits.push('??');
  return hits;
}

const INLINE_DEFINE_PROPERTY =
  'const _defineProperty = (obj, key, value) => (key in obj ? Object.defineProperty(obj, key, { value, enumerable: true, configurable: true, writable: true }) : (obj[key] = value), obj);';

async function downlevelJs(code, label) {
  const cleaned = code.replace(
    /^\s*import\s+_defineProperty\s+from\s+["']@oxc-project\/runtime\/helpers\/defineProperty["'];?\s*$/gm,
    INLINE_DEFINE_PROPERTY,
  );
  const res = await transformWithOxc(cleaned, label, {
    target: 'chrome78',
    lang: 'js',
    assumptions: { setPublicClassFields: true },
  });
  if (res.code.includes('@oxc-project/runtime')) {
    throw new Error(`downlevel-client-js: unresolved @oxc-project/runtime helper emitted in ${label}`);
  }
  return res.code;
}

async function downlevelHtmlInlineScripts(html, relPath) {
  const scriptRe = /(<script\b([^>]*)>)([\s\S]*?)(<\/script>)/gi;
  let cursor = 0;
  let out = '';
  let changed = 0;
  let match;
  while ((match = scriptRe.exec(html)) !== null) {
    out += html.slice(cursor, match.index);
    cursor = match.index + match[0].length;
    const [full, openTag, attrs, body, closeTag] = match;
    if (/\bsrc\s*=/i.test(attrs) || !body.trim()) {
      out += full;
      continue;
    }
    const typeMatch = attrs.match(/\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const scriptType = (typeMatch ? (typeMatch[1] || typeMatch[2] || typeMatch[3] || '') : '').trim().toLowerCase();
    const isJs =
      scriptType === '' ||
      scriptType === 'module' ||
      scriptType === 'text/javascript' ||
      scriptType === 'application/javascript';
    if (!isJs) {
      out += full;
      continue;
    }
    const transformed = await downlevelJs(body, `${relPath}.inline.js`);
    out += `${openTag}${transformed}${closeTag}`;
    changed++;
  }
  out += html.slice(cursor);
  return { html: out, count: changed };
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(distDir, full).replaceAll(path.sep, '/');
    // Respect showcase ownership boundary: never touch showcase/*
    if (rel === 'showcase' || rel.startsWith('showcase/')) continue;
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push({ full, rel });
    }
  }
  return out;
}

const files = walkFiles(distDir);
let jsFilesProcessed = 0;
let htmlFilesProcessed = 0;
let inlineScriptsProcessed = 0;
const residualWarnings = [];

for (const { full, rel } of files) {
  if (rel.endsWith('.js') || rel.endsWith('.mjs')) {
    const raw = fs.readFileSync(full, 'utf8');
    const transformed = await downlevelJs(raw, rel);
    if (transformed !== raw) {
      fs.writeFileSync(full, transformed);
    }
    jsFilesProcessed++;
    if (rel.startsWith('_astro/') || rel.startsWith('pagefind/') || rel.startsWith('stage/examples/')) {
      const hits = findEs2020OperatorsOutsideStrings(transformed);
      if (hits.length > 0) {
        residualWarnings.push(`${rel}: ${hits.join(', ')}`);
      }
    }
  } else if (rel.endsWith('.html')) {
    const raw = fs.readFileSync(full, 'utf8');
    const { html, count } = await downlevelHtmlInlineScripts(raw, rel);
    if (count > 0 && html !== raw) {
      fs.writeFileSync(full, html);
    }
    if (count > 0) {
      htmlFilesProcessed++;
      inlineScriptsProcessed += count;
    }
  }
}

console.log(
  `downlevel-client-js: compiled ${jsFilesProcessed} JS bundles + ${inlineScriptsProcessed} inline scripts across ${htmlFilesProcessed} HTML pages to chrome78 (ES2019)`,
);
if (residualWarnings.length > 0) {
  console.warn('downlevel-client-js: note residual patterns (check template/regex literals):', residualWarnings);
}
