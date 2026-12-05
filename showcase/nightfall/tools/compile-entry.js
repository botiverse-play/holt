// The headless renderer as one executable: `bun build --compile tools/compile-entry.js --outfile out/nightfall-headless`
// embeds the engine, the canvas addon and the sprite atlas, so the result runs with no Node and no project folder.
// Usage: out/nightfall-headless [frames]
import atlas from '../assets/atlas.webp' with { type: 'file' };
import atlas1 from '../assets/atlas-1.webp' with { type: 'file' };
import { bootHeadless, installBot } from './headless-entry.js';

const frames = Number(process.argv[2] ?? 120);
const { stage, scene } = await bootHeadless({ atlasPaths: [atlas, atlas1], fps: 60 });
const bot = installBot(scene, 60, () => stage.step(1));
const t0 = performance.now();
for (let i = 0; i < frames; i++) bot();
const ms = performance.now() - t0;
console.log(`compiled headless: ${frames} frames in ${ms.toFixed(0)} ms (${(ms / frames).toFixed(1)} ms per frame), renderer ${scene.game.renderer.type === 1 ? 'Canvas2D' : scene.game.renderer.type}, ${scene.zworld.count} creatures`);
stage.destroy();
