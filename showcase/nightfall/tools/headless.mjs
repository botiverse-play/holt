// Renders the showcase clip with @holtjs/stage/headless, deterministic 60 fps, no browser: the Canvas2D renderer, or
// native Headless WebGPU under Bun. Every frame is one headless tick of the real game scene, encoded to JPEG and piped
// into ffmpeg.
// Usage: bun tools/headless.mjs [out.webm] [--seconds 30] [--fps 60] [--dry] [--mp4] [--scenario fishing|look|siege|weather|pieces|fixes|levels|nights|menu|bag|feel|wavebase|sea|feedback|pad|tooltip|save|hover|chest|tree] [--digest]
//        [--query '?lang=en']   (the page's query string; the levels showcase starts from the title, so it wants one without autostart)
//        [--renderer auto|canvas|webgpu]
// It also runs under Bun (`bun tools/headless.mjs …`). The default is `auto`: native Headless WebGPU where the machine
// has it, Canvas2D otherwise. --digest prints a hash over every frame, so two runs on the same renderer can be compared
// frame by frame.
// The frames go through JPEG: the ffmpeg bundled with Playwright reads nothing but MJPEG (a full ffmpeg does too, and
// `--mp4` uses one for H.264). `stage.encodeVideo` wants an ffmpeg with rawvideo and libx264.
import { build } from 'esbuild';
import { createCanvas, ImageData } from '@napi-rs/canvas';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = process.argv.slice(2);
let outFile = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : path.join(root, 'out/nightfall-headless.webm'));
if (args.includes('--mp4')) outFile = outFile.replace(/\.webm$/, '') + '.mp4';
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const seconds = opt('seconds', 30);
const fps = opt('fps', 60);
const dry = args.includes('--dry'); // --dry: no video, only the keyframe stills in out/frames-headless
const scenario = args.includes('--scenario') ? args[args.indexOf('--scenario') + 1] : null; // which showcase to play
const hash = args.includes('--digest') ? createHash('sha256') : null; // over the bytes of every frame
const renderer = args.includes('--renderer') ? args[args.indexOf('--renderer') + 1] : 'auto';
const query = args.includes('--query') ? args[args.indexOf('--query') + 1] : '?autostart=1';
if (!['auto', 'canvas', 'webgpu'].includes(renderer)) throw new Error(`--renderer must be auto, canvas or webgpu, not ${renderer}`);
const cache = path.join(homedir(), '.cache/ms-playwright');
fs.mkdirSync(path.join(root, 'out'), { recursive: true });

// Bundle the game for Node. The atlas is loaded from disk here, so the embedded copy is left out.
const bundle = await build({
  entryPoints: [path.join(here, 'headless-entry.js')], bundle: true, platform: 'node', format: 'esm', write: false,
  external: ['@napi-rs/canvas'], loader: { '.png': 'empty', '.webp': 'empty', '.json': 'json' }, logLevel: 'warning',
});
const bundleFile = path.join(root, 'out/headless-bundle.mjs');
fs.writeFileSync(bundleFile, bundle.outputFiles[0].text);
const mod = await import(pathToFileURL(bundleFile).href);

const { stage, scene } = await mod.bootHeadless({ atlasPaths: ['atlas.webp', 'atlas-1.webp'].map((f) => path.join(root, 'assets', f)), fps, renderer, query });
const gpu = stage.backend !== 'canvas2d';
const bots = { fishing: mod.installFishing, look: mod.installLook, siege: mod.installSiege, weather: mod.installWeather, pieces: mod.installPieces, fixes: mod.installFixes, levels: mod.installLevels, nights: mod.installNights, menu: mod.installMenu, bag: mod.installBag, feel: mod.installFeel, wavebase: mod.installWavebase, sea: mod.installSea, feedback: mod.installFeedback, pad: mod.installPad, tooltip: mod.installTooltip, save: mod.installSave, hover: mod.installHover, chest: mod.installChest, tree: mod.installTree };
const bot = (bots[scenario] ?? mod.installBot)(scene, fps, () => stage.step(1));
const info = () => ({
  ...scene.constructor.name && { scene: scene.constructor.name },
  renderer: scene.game.renderer?.type === 1 ? 'Canvas2D' : scene.game.renderer?.type === 2 ? 'WebGL2' : 'WebGPU', backend: stage.backend,
  mode: scene.mode, phase: scene.phase, day: scene.day, dayT: Math.round(scene.dayT),
  hp: Math.round(scene.player.hp), hunger: Math.round(scene.player.hunger),
  inv: scene.player.inv.map((s) => (s ? `${s.itemId}x${s.count}` : '-')).join(' '),
  structures: scene.structures.map((s) => s.id).join(','), zombies: scene.zworld.count, kills: scene.kills,
});

// --mp4: an MP4 (H.264) instead of a WebM, encoded by a full ffmpeg from the PATH when there is one. Without it the
// frames go to the ffmpeg bundled with Playwright, which has no rawvideo demuxer and no H.264 encoder, so they go in
// as JPEG and come out as VP9.
const mp4 = args.includes('--mp4');
let encoder = null; // the full ffmpeg, when one is there
if (mp4) {
  for (const bin of ['ffmpeg', path.join(homedir(), '.local/bin/ffmpeg')]) {
    try {
      if (execFileSync(bin, ['-hide_banner', '-encoders'], { stdio: ['ignore', 'pipe', 'ignore'] }).includes('libx264')) { encoder = bin; break; }
    } catch { /* not there, or not runnable */ }
  }
  if (!encoder) throw new Error('--mp4 needs an ffmpeg with libx264 on the PATH (or at ~/.local/bin/ffmpeg); this machine has only the one bundled with Playwright');
}
const ffmpeg = dry ? null : spawn(encoder ?? path.join(cache, 'ffmpeg-1013/ffmpeg-linux'), [
  '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', 'pipe:0',
  ...(encoder
    ? ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    : ['-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-crf', '36', '-b:v', '0', '-pix_fmt', 'yuv420p']),
  outFile,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((resolve, reject) => {
  if (!ffmpeg) return resolve();
  ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}`))));
  ffmpeg.on('error', reject);
});

const total = Math.round(seconds * fps);
const t0 = Date.now();
const frameDir = path.join(root, `out/frames-headless${scenario ? `-${scenario}` : ''}`);
const every = Math.round(fps * 2);
const keyframes = new Set(Array.from({ length: Math.ceil(total / every) }, (_, k) => Math.min(total - 1, k * every + every - 1)));
fs.mkdirSync(frameDir, { recursive: true });
const encode = (canvas) => (canvas.encodeSync ? canvas.encodeSync('jpeg', 92) : canvas.toBuffer('image/jpeg', 92));
// WebGPU has no canvas to encode: its frame is raw RGBA, which is put on a canvas to be encoded as JPEG.
const rgbaToJpeg = (() => {
  const canvas = createCanvas(stage.width, stage.height);
  const ctx = canvas.getContext('2d');
  return (rgba) => {
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.byteLength), stage.width, stage.height), 0, 0);
    return encode(canvas);
  };
})();
for (let i = 0; i < total; i++) {
  bot();
  if (dry && !keyframes.has(i)) continue;
  const jpeg = gpu ? rgbaToJpeg(await stage.toRgbaAsync()) : encode(stage.canvas);
  if (hash) hash.update(jpeg);
  if (keyframes.has(i)) fs.writeFileSync(path.join(frameDir, `${scenario ?? 'headless'}-${String(i + 1).padStart(4, '0')}.jpg`), jpeg);
  if (ffmpeg && !ffmpeg.stdin.write(jpeg)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
  if (i % 300 === 299) console.log(`frame ${i + 1}/${total}  ${((Date.now() - t0) / 1000).toFixed(1)}s  ${JSON.stringify(info())}`);
}
if (ffmpeg) ffmpeg.stdin.end();
await done;
stage.destroy();
if (hash) console.log(`digest of ${hash === null ? 0 : total} frames: ${hash.digest('hex')}`);
console.log(`${dry ? 'dry run of' : 'wrote'} ${outFile} (${total} frames @ ${fps} fps, ${((Date.now() - t0) / 1000).toFixed(1)}s)  ${JSON.stringify(info())}`);
