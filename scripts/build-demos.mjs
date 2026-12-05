#!/usr/bin/env node
// Syncs pure-ESM browser modules and Agent Skills from installed @holtjs/stage into public/
// so standalone HTML demos and /stage/SKILL.md work with zero private-repo coupling.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'package.json'));
const stage2dIndex = require.resolve('@holtjs/stage');
const distDir = path.dirname(stage2dIndex);
const stage2dPkgDir = path.dirname(distDir);
const assetsOut = path.join(root, 'public/stage/assets');

fs.rmSync(assetsOut, { recursive: true, force: true });
fs.mkdirSync(assetsOut, { recursive: true });

let jsCount = 0;
for (const file of fs.readdirSync(distDir)) {
  if (!file.endsWith('.js')) continue;
  fs.copyFileSync(path.join(distDir, file), path.join(assetsOut, file));
  jsCount++;
}
if (jsCount === 0) throw new Error('build-demos: no .js files found in @holtjs/stage/dist');

const skillSrc = path.join(stage2dPkgDir, 'skills/stage/SKILL.md');
const videoSkillLocal = path.join(root, 'skills/stage-video/SKILL.md');
const videoSkillPkg = path.join(stage2dPkgDir, 'skills/stage-video/SKILL.md');
const subpathsSrc = path.join(stage2dPkgDir, 'skills/stage/references/subpaths.md');
if (fs.existsSync(skillSrc)) {
  fs.copyFileSync(skillSrc, path.join(root, 'public/SKILL.md'));
  fs.copyFileSync(skillSrc, path.join(root, 'public/stage/SKILL.md'));
}
const videoSkillSrc = fs.existsSync(videoSkillLocal) ? videoSkillLocal : videoSkillPkg;
if (fs.existsSync(videoSkillSrc)) {
  fs.mkdirSync(path.join(root, 'public/stage-video'), { recursive: true });
  fs.copyFileSync(videoSkillSrc, path.join(root, 'public/stage-video/SKILL.md'));
}
if (fs.existsSync(subpathsSrc)) {
  fs.copyFileSync(subpathsSrc, path.join(root, 'public/stage/subpaths.md'));
  fs.mkdirSync(path.join(root, 'public/stage/references'), { recursive: true });
  fs.copyFileSync(subpathsSrc, path.join(root, 'public/stage/references/subpaths.md'));
  fs.mkdirSync(path.join(root, 'public/references'), { recursive: true });
  fs.copyFileSync(subpathsSrc, path.join(root, 'public/references/subpaths.md'));
}

console.log(`build-demos: copied ${jsCount} ESM modules + Agent Skills from @holtjs/stage into public/`);
