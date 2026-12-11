#!/usr/bin/env node
// Syncs pure-ESM browser modules, interactive 3D WebGPU examples, and Agent Skills
// from installed @holtjs/stage and @holtjs/craft into public/.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformWithOxc } from 'vite';

const INLINE_DEFINE_PROPERTY =
  'const _defineProperty = (obj, key, value) => (key in obj ? Object.defineProperty(obj, key, { value, enumerable: true, configurable: true, writable: true }) : (obj[key] = value), obj);';

async function downlevelJsToChrome78(code, filename) {
  const cleaned = code.replace(
    /^\s*import\s+_defineProperty\s+from\s+["']@oxc-project\/runtime\/helpers\/defineProperty["'];?\s*$/gm,
    INLINE_DEFINE_PROPERTY,
  );
  const out = await transformWithOxc(cleaned, filename, {
    target: 'chrome78',
    lang: 'js',
    assumptions: { setPublicClassFields: true },
  });
  return out.code;
}

async function downlevelHtmlInlineScripts(html, filename) {
  const scriptRe = /(<script\b([^>]*)>)([\s\S]*?)(<\/script>)/gi;
  let cursor = 0;
  let out = '';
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
    const transformed = await downlevelJsToChrome78(body, `${filename}.inline.js`);
    out += `${openTag}\n${transformed.trim()}\n${closeTag}`;
  }
  out += html.slice(cursor);
  return out;
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'package.json'));
const stage2dIndex = require.resolve('@holtjs/stage');
const distDir = path.dirname(stage2dIndex);
const stage2dPkgDir = path.dirname(distDir);
const stageVer = JSON.parse(fs.readFileSync(path.join(stage2dPkgDir, 'package.json'), 'utf8')).version || 'latest';
const assetsOut = path.join(root, 'public/stage/assets');
const assetsVersionedOut = path.join(assetsOut, `v${stageVer}`);

fs.rmSync(assetsOut, { recursive: true, force: true });
fs.mkdirSync(assetsVersionedOut, { recursive: true });

let jsCount = 0;
for (const file of fs.readdirSync(distDir)) {
  if (!file.endsWith('.js')) continue;
  fs.copyFileSync(path.join(distDir, file), path.join(assetsOut, file));
  fs.copyFileSync(path.join(distDir, file), path.join(assetsVersionedOut, file));
  jsCount++;
}
if (jsCount === 0) throw new Error('build-demos: no .js files found in @holtjs/stage/dist');

// Guard: pages under public/ load the engine unbundled through import maps, so the
// entry file names in @holtjs/stage/dist are public API. Fail the build when a page
// references an engine file that this version no longer ships, or when a shipped
// file imports a sibling that is missing.
{
  const shipped = new Set(fs.readdirSync(distDir).filter((f) => f.endsWith('.js')));
  const problems = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (full === assetsOut) continue;
        walk(full);
      } else if (entry.name.endsWith('.html')) {
        const html = fs.readFileSync(full, 'utf8');
        for (const m of html.matchAll(/["']\/stage\/assets\/(?:v[0-9.]+\/)?([A-Za-z0-9._-]+\.js)["']/g)) {
          if (!shipped.has(m[1])) problems.push(`${path.relative(root, full)} references /stage/assets/${m[1]}, not shipped by @holtjs/stage@${stageVer}`);
        }
      }
    }
  };
  walk(path.join(root, 'public'));
  for (const file of shipped) {
    const js = fs.readFileSync(path.join(distDir, file), 'utf8');
    for (const m of js.matchAll(/(?:from|import)\s*\(?\s*["']\.\/([A-Za-z0-9._-]+\.js)["']/g)) {
      if (!shipped.has(m[1])) problems.push(`dist/${file} imports ./${m[1]}, which is missing from @holtjs/stage@${stageVer}`);
    }
  }
  if (problems.length) throw new Error(`build-demos: engine asset check failed:\n  ${[...new Set(problems)].join('\n  ')}`);
}

// Sync @holtjs/craft pure-ESM browser modules & Craft Agent Skill into public/craft/
let craftJsCount = 0;
let craftVer = 'latest';
try {
  const craftIndex = require.resolve('@holtjs/craft');
  const craftDistDir = path.dirname(craftIndex);
  const craftPkgDir = path.dirname(craftDistDir);
  craftVer = JSON.parse(fs.readFileSync(path.join(craftPkgDir, 'package.json'), 'utf8')).version || 'latest';
  const craftAssetsOut = path.join(root, 'public/craft/assets');
  const craftAssetsVersionedOut = path.join(craftAssetsOut, `v${craftVer}`);
  fs.rmSync(craftAssetsOut, { recursive: true, force: true });
  fs.mkdirSync(craftAssetsVersionedOut, { recursive: true });
  for (const file of fs.readdirSync(craftDistDir)) {
    if (!file.endsWith('.js')) continue;
    fs.copyFileSync(path.join(craftDistDir, file), path.join(craftAssetsOut, file));
    fs.copyFileSync(path.join(craftDistDir, file), path.join(craftAssetsVersionedOut, file));
    craftJsCount++;
  }
  const craftSkillSrc = path.join(craftPkgDir, 'skills/craft/SKILL.md');
  const craftSubpathsSrc = path.join(craftPkgDir, 'skills/craft/references/subpaths.md');
  if (fs.existsSync(craftSkillSrc)) {
    fs.copyFileSync(craftSkillSrc, path.join(root, 'public/craft/SKILL.md'));
  }
  if (fs.existsSync(craftSubpathsSrc)) {
    fs.copyFileSync(craftSubpathsSrc, path.join(root, 'public/craft/subpaths.md'));
    fs.mkdirSync(path.join(root, 'public/craft/references'), { recursive: true });
    fs.copyFileSync(craftSubpathsSrc, path.join(root, 'public/craft/references/subpaths.md'));
  }
} catch {
  // Optional if @holtjs/craft is not installed
}

// Sync 3D WebGPU runnable examples from @holtjs/stage/examples/3d into public/stage/examples/3d/
let example3dCount = 0;
const examples3dSrc = path.join(stage2dPkgDir, 'examples/3d');
const examples3dOut = path.join(root, 'public/stage/examples/3d');
if (fs.existsSync(examples3dSrc)) {
  fs.rmSync(examples3dOut, { recursive: true, force: true });
  fs.mkdirSync(examples3dOut, { recursive: true });
  for (const file of fs.readdirSync(examples3dSrc)) {
    if (file === 'run-example.mjs' || file === 'README.md') continue;
    const srcPath = path.join(examples3dSrc, file);
    if (!fs.statSync(srcPath).isFile()) continue;
    if (file.endsWith('.html')) {
      const rawHtml = fs.readFileSync(srcPath, 'utf8');
      const rumTag = '<script src="https://rum.botiverse.build/rum.js" defer></script>';
      let rewrittenHtml = rawHtml
        .replaceAll('../../.pack/dist/', `/stage/assets/v${stageVer}/`)
        .replaceAll('../../node_modules/@holtjs/craft/dist/', `/craft/assets/v${craftVer}/`)
        .replace('src="./example-shell.js"', `src="./example-shell.js?v=${stageVer}"`);
      if (!rewrittenHtml.includes('rum.botiverse.build/rum.js')) {
        rewrittenHtml = rewrittenHtml.replace('</head>', `  ${rumTag}\n</head>`);
      }
      rewrittenHtml = await downlevelHtmlInlineScripts(rewrittenHtml, file);
      fs.writeFileSync(path.join(examples3dOut, file), rewrittenHtml);
      if (file !== 'index.html') example3dCount++;
    } else if (file.endsWith('.js')) {
      const rawJs = fs.readFileSync(srcPath, 'utf8');
      const compatJs = await downlevelJsToChrome78(rawJs, file);
      fs.writeFileSync(path.join(examples3dOut, file), compatJs);
    } else {
      fs.copyFileSync(srcPath, path.join(examples3dOut, file));
    }
  }
}

// Sync the device check page (a page to open on a real computer or phone) into public/stage/examples/.
const deviceCheckHtml = path.join(stage2dPkgDir, 'examples/device-check.html');
const deviceCheckDir = path.join(stage2dPkgDir, 'examples/device-check');
if (fs.existsSync(deviceCheckHtml) && fs.existsSync(deviceCheckDir)) {
  const examplesOut = path.join(root, 'public/stage/examples');
  const raw = fs.readFileSync(deviceCheckHtml, 'utf8');
  const rewritten = raw.replaceAll('"../.pack/dist/', `"/stage/assets/v${stageVer}/`);
  if (rewritten === raw) throw new Error('build-demos: failed to rewrite the import map of device-check.html');
  fs.mkdirSync(examplesOut, { recursive: true });
  fs.writeFileSync(path.join(examplesOut, 'device-check.html'), await downlevelHtmlInlineScripts(rewritten, 'device-check.html'));
  const outDir = path.join(examplesOut, 'device-check');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  for (const file of fs.readdirSync(deviceCheckDir)) {
    const srcPath = path.join(deviceCheckDir, file);
    if (!fs.statSync(srcPath).isFile()) continue;
    if (file.endsWith('.js')) fs.writeFileSync(path.join(outDir, file), await downlevelJsToChrome78(fs.readFileSync(srcPath, 'utf8'), file));
    else fs.copyFileSync(srcPath, path.join(outDir, file));
  }
}

const skillSrc = path.join(stage2dPkgDir, 'skills/stage/SKILL.md');
const videoSkillLocalDir = path.join(root, 'skills/stage-video');
const videoSkillPkgDir = path.join(stage2dPkgDir, 'skills/stage-video');
const subpathsSrc = path.join(stage2dPkgDir, 'skills/stage/references/subpaths.md');
if (fs.existsSync(skillSrc)) {
  fs.copyFileSync(skillSrc, path.join(root, 'public/SKILL.md'));
  fs.copyFileSync(skillSrc, path.join(root, 'public/stage/SKILL.md'));
}
const videoSkillSrcDir = fs.existsSync(videoSkillLocalDir) ? videoSkillLocalDir : videoSkillPkgDir;
if (fs.existsSync(videoSkillSrcDir)) {
  fs.cpSync(videoSkillSrcDir, path.join(root, 'public/stage-video'), { recursive: true });
}
if (fs.existsSync(subpathsSrc)) {
  fs.copyFileSync(subpathsSrc, path.join(root, 'public/stage/subpaths.md'));
  fs.mkdirSync(path.join(root, 'public/stage/references'), { recursive: true });
  fs.copyFileSync(subpathsSrc, path.join(root, 'public/stage/references/subpaths.md'));
  fs.mkdirSync(path.join(root, 'public/references'), { recursive: true });
  fs.copyFileSync(subpathsSrc, path.join(root, 'public/references/subpaths.md'));
}

console.log(
  `build-demos: copied ${jsCount} stage ESM + ${craftJsCount} craft ESM + ${example3dCount} 3D WebGPU examples + Agent Skills into public/`,
);
