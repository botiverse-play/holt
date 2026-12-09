#!/usr/bin/env node
// Syncs pure-ESM browser modules, interactive 3D WebGPU examples, and Agent Skills
// from installed @holtjs/stage and @holtjs/craft into public/.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
      fs.writeFileSync(path.join(examples3dOut, file), rewrittenHtml);
      if (file !== 'index.html') example3dCount++;
    } else {
      fs.copyFileSync(srcPath, path.join(examples3dOut, file));
    }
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
