#!/usr/bin/env node
// Syncs pure-ESM browser assets and Agent Skills from installed @holtjs/stage2d into docs/public/
// so standalone HTML demos (Showcase + minimal examples) and /stage2d/SKILL.md work with zero private-repo dependencies.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'package.json'));
const stage2dIndex = require.resolve('@holtjs/stage2d');
const distDir = path.dirname(stage2dIndex);
const stage2dPkgDir = path.dirname(distDir);
const assetsOut = path.join(root, 'docs/public/stage2d/assets');

fs.rmSync(assetsOut, { recursive: true, force: true });
fs.mkdirSync(assetsOut, { recursive: true });

let jsCount = 0;
for (const file of fs.readdirSync(distDir)) {
  if (!file.endsWith('.js')) continue;
  fs.copyFileSync(path.join(distDir, file), path.join(assetsOut, file));
  jsCount++;
}
if (jsCount === 0) throw new Error('build-demos: no .js files found in @holtjs/stage2d/dist');

const skillSrc = path.join(stage2dPkgDir, 'skills/stage2d/SKILL.md');
const subpathsSrc = path.join(stage2dPkgDir, 'skills/stage2d/references/subpaths.md');
if (fs.existsSync(skillSrc)) {
  fs.copyFileSync(skillSrc, path.join(root, 'docs/public/SKILL.md'));
  fs.copyFileSync(skillSrc, path.join(root, 'docs/public/stage2d/SKILL.md'));
}
if (fs.existsSync(subpathsSrc)) {
  fs.copyFileSync(subpathsSrc, path.join(root, 'docs/public/stage2d/subpaths.md'));
  fs.mkdirSync(path.join(root, 'docs/public/stage2d/references'), { recursive: true });
  fs.copyFileSync(subpathsSrc, path.join(root, 'docs/public/stage2d/references/subpaths.md'));
  fs.mkdirSync(path.join(root, 'docs/public/references'), { recursive: true });
  fs.copyFileSync(subpathsSrc, path.join(root, 'docs/public/references/subpaths.md'));
}

console.log(`build-demos: copied ${jsCount} ESM modules + Agent Skills from @holtjs/stage2d`);
