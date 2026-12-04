// Checks the engine-driven character animation: direction quantisation, footstep events, stride phase across turns,
// swing timing, body/tool lockstep, zombies (walk / strike / die / slot reuse) and sim-only stepping.
// Usage: node tools/dbg/anim-check.mjs [path/to/nightfall.html]
import { chromium } from 'playwright-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const html = path.resolve(process.argv[2] ?? 'dist/nightfall.html');
const browser = await chromium.launch({
  executablePath: path.join(homedir(), '.cache/ms-playwright/chromium-1254/chrome-linux64/chrome'),
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
await page.goto(pathToFileURL(html).href + '?autostart=1');
await page.waitForFunction(() => window.__game);
await page.waitForTimeout(3000);

const result = await page.evaluate(() => {
  const g = window.__game;
  const out = [];
  const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: String(detail) });
  g.game.loop.sleep(); // frames are rendered only when this probe asks for one
  g.nightSpawned = 999;
  g.ui.showCraft = false;
  for (const n of g.nodes) if (n.def.solid && !n.type.startsWith('tree')) n.gone = true; // open ground, trees stay for the work test
  g.debug.set('hp', 1e6);
  const render = () => g.game.step(g.clock.wallTimeMs, 0);
  const dir8 = (a) => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
  const hero = g.hero, tool = g.heroTool, p = g.player;
  const dirOf = (key) => Number(/\/d(\d+)(?:\/|$)/.exec(key ?? '')?.[1] ?? -1);
  // The tool layer is bound to the survivor by the engine: it shows the frame that belongs to the survivor's frame.
  const toolIdx = () => (tool.visible ? Number(/\/f(\d+)$/.exec(tool.frame.name)?.[1] ?? -1) : -1);
  const toolDir = () => Number(/\/d(\d+)\//.exec(tool.frame.name)?.[1] ?? -1);
  const toolName = () => g.handTool()?.sprite.replace('tools/', '') ?? '';
  const toolWant = () => hero.frame.name.replace('chars/survivor/', `held/${toolName()}/`);
  const toolShouldShow = () => { const f = g.atlas.texture.get(toolWant()); return !!f && !f.empty; };

  // 1. the clip's direction is the facing, quantised the way the game quantises it
  let wrong = 0;
  for (let i = 0; i < 32; i++) {
    const a = i * (Math.PI / 16) + 0.013;
    p.face = a;
    render();
    if (hero.currentDirection !== dir8(a) || dirOf(hero.currentAnimKey) !== dir8(a)) wrong++;
  }
  check('direction of the clip follows the facing (32 headings)', wrong === 0, `${wrong} wrong`);

  // 2. animation advances in simulate-only steps (no render)
  p.face = 0;
  render();
  hero.play('chars/survivor/idle/d0', { startFrame: 0, repeat: -1 });
  const f0 = hero.currentFrameIndex;
  g.debug.ff(0.5);
  check('idle clip steps during a simulate-only fast-forward', hero.currentFrameIndex !== f0, `${f0} -> ${hero.currentFrameIndex}`);

  // 3. walking: the walk clip plays, footsteps fire on its footfall frames, the tool stays on the body's frame;
  //    half way through, the order turns the survivor around
  let steps = 0;
  const origFootstep = g.footstep.bind(g);
  g.footstep = () => { steps++; origFootstep(); };
  g.debug.give('axe');
  g.debug.give('spear');
  p.hand = p.inv.findIndex((s) => s && s.itemId === 'axe');
  g.setOrder({ kind: 'move', x: p.x + 420, y: p.y + 40 });
  let lockstep = 0, walkFrames = 0, frames = 0, turn = null, prevDir = hero.currentDirection, prevPhase = hero.cycleProgress;
  const seen = new Set();
  for (let i = 0; i < 150; i++) {
    if (i === 60) g.setOrder({ kind: 'move', x: p.x - 300, y: p.y - 60 });
    g.debug.ff(1 / 60);
    render();
    frames++;
    if (!hero.currentAnimKey?.includes('/walk/')) continue;
    walkFrames++;
    seen.add(hero.currentFrameIndex);
    if (tool.visible !== toolShouldShow() || (tool.visible && (toolIdx() !== hero.currentFrameIndex || toolDir() !== hero.currentDirection))) lockstep++;
    if (turn === null && hero.currentDirection !== prevDir) {
      const expected = (prevPhase + (1 / 60) / (hero.currentAnim.totalDurationMs / 1000)) % 1;
      const diff = Math.abs(hero.cycleProgress - expected);
      turn = { from: prevDir, to: hero.currentDirection, before: prevPhase, after: hero.cycleProgress, expected, ok: Math.min(diff, 1 - diff) < 0.03 };
    }
    prevDir = hero.currentDirection;
    prevPhase = hero.cycleProgress;
  }
  check('walk clip plays while walking', walkFrames > 120 && seen.size === 6, `${walkFrames}/${frames} frames, frames seen ${[...seen].sort().join('')}`);
  check('footsteps fire from the walk clip (2.5 s of walking)', steps >= 5 && steps <= 9, `${steps} footsteps`);
  check('held tool stays on the body frame and direction', lockstep === 0, `${lockstep} frames out of step`);
  check('turning mid-stride keeps the stride phase', turn?.ok === true,
    turn ? `dir ${turn.from} -> ${turn.to}, phase ${turn.before.toFixed(3)} -> ${turn.after.toFixed(3)} (expected ${turn.expected.toFixed(3)})` : 'the survivor never turned');

  // 5. a swing: the clip is stretched over exactly one swing and the tool follows it
  p.order = null;
  p.path = null;
  p.hand = p.inv.findIndex((s) => s && s.itemId === 'spear');
  p.swingT = 0;
  p.useCd = 0;
  p.face = Math.PI / 4;
  render();
  g.trySwing();
  const dur = p.swingDur;
  const trace = [];
  let swingLock = 0, nonAttack = 0;
  for (let i = 0; i < Math.ceil((dur + 0.2) * 60); i++) {
    g.debug.ff(1 / 60);
    render();
    const t = p.swingT > 0 ? dur - p.swingT : dur;
    trace.push([Number(t.toFixed(3)), hero.currentAnimKey?.replace('chars/survivor/', ''), hero.currentFrameIndex, toolIdx()]);
    if (p.swingT > 0) {
      if (!hero.currentAnimKey?.includes('/attack/')) nonAttack++;
      if (toolIdx() !== hero.currentFrameIndex || tool.frame.name !== toolWant()) swingLock++;
    }
  }
  const mid = trace.find((r) => r[0] >= dur / 2);
  const end = trace.filter((r) => r[0] < dur).pop();
  const afterSwing = trace[trace.length - 1];
  check('attack clip runs for exactly one swing', nonAttack === 0 && end && end[2] === 3 && mid && mid[2] >= 1 && mid[2] <= 2,
    `swing ${dur}s: at half ${mid?.[2]}, at the end ${end?.[2]}, then ${afterSwing[1]}`);
  check('held tool follows the swing frame for frame', swingLock === 0, `${swingLock} frames out of step`);

  // 6. working a node: the work clip repeats once per strike
  const node = g.debug.nearestNode('tree_a');
  if (node) {
    node.gone = false;
    g.setOrder({ kind: 'node', node });
    let work = 0, bad = 0, cycles = 0, prev = -1;
    for (let i = 0; i < 600 && work < 120; i++) {
      g.debug.ff(1 / 60);
      render();
      if (!hero.currentAnimKey?.includes('/work/')) continue;
      work++;
      if (toolIdx() !== hero.currentFrameIndex || tool.frame.name !== toolWant()) bad++;
      if (hero.currentFrameIndex < prev) cycles++;
      prev = hero.currentFrameIndex;
    }
    check('work clip plays at the node, tool in step, repeating per strike', work >= 120 && bad === 0 && cycles >= 2, `${work} frames, ${cycles} repeats, ${bad} out of step`);
    g.setOrder(null);
  } else {
    check('work clip plays at the node', false, 'no tree_a node found');
  }

  // 7. zombies: one sprite per slot, walk at their own pace, strike from frame 0, die once, slots reused
  for (let s = g.zworld.count - 1; s >= 0; s--) g.killMob(s, true);
  g.corpses.length = 0;
  g.debug.ff(1);
  render();
  const px = p.x, py = p.y;
  g.debug.spawnZombie(0, px + 70, py);
  g.debug.spawnZombie(1, px - 70, py);
  g.debug.spawnZombie(2, px, py + 70);
  for (let s = 0; s < g.zworld.count; s++) { g.zstat.speed[s] = 0; g.zstat.cd[s] = 1e9; }
  render();
  const zs = g.zsprites;
  // One sprite per live slot; slots the animals used earlier keep a hidden sprite, so only the live ones are counted.
  check('one sprite per zombie, each on its walk clip', g.zworld.count === 3 && zs.filter((z) => z.visible).length === 3 && zs.every((z, s) => s >= 3 || (z.visible && z.currentAnimKey === `chars/${['zombie', 'zombie_runner', 'zombie_brute'][g.zstat.kind[s]]}/walk/d${g.zstat.dir[s]}`)),
    zs.map((z) => z.currentAnimKey).join(' '));
  g.zstat.atk[0] = 0.45;
  render();
  const k1 = zs[0].currentAnimKey;
  g.debug.ff(0.1);
  render();
  const k2 = zs[0].currentAnimKey, i2 = zs[0].currentFrameIndex;
  g.zstat.atk[0] = 0;
  render();
  const k3 = zs[0].currentAnimKey;
  g.zstat.atk[0] = 0.45;
  render();
  check('a strike plays the attack clip, and a new strike starts from its first frame',
    k1.includes('/attack/') && k2.includes('/attack/') && k3.includes('/walk/') && zs[0].currentAnimKey.includes('/attack/') && zs[0].currentFrameIndex === 0,
    `${k1.replace('chars/', '')} f${i2} -> ${k3.replace('chars/', '')} -> ${zs[0].currentAnimKey.replace('chars/', '')} f${zs[0].currentFrameIndex}`);
  const moved = g.zworld.entityAt(2);
  g.killMob(1, true);
  render();
  const cs = g.corpseSprites;
  const dying = cs.find((x) => x.visible);
  check('a kill leaves a corpse sprite on its die clip; the slot is reused by the zombie that moved into it',
    g.zworld.count === 2 && g.corpses.length === 1 && dying && dying.currentAnimKey?.includes('/die/') && g.zslots[1].entity === moved && zs[1].visible && !zs[2].visible,
    `count ${g.zworld.count}, corpse ${dying?.currentAnimKey?.replace('chars/', '')}, slot1 entity ${g.zslots[1].entity === moved}`);
  g.debug.ff(0.8);
  render();
  check('the corpse and its sprite are gone after the fall', g.corpses.length === 0 && cs.every((x) => !x.visible));

  // 8. the tool layers are actors of their own: they inherit the body's clip rules (no rule of their own in the game)
  const clipOf = (key) => g.anims.resolveDirectionalOrThrow(key).dirClips[0];
  const body = clipOf('survivor/walk');
  const layer = clipOf('held/axe/walk');
  const attack = clipOf('survivor/attack'), layerAttack = clipOf('held/spear/attack');
  check('tool clips inherit the body frame rate and duration', layer.frameRate === body.frameRate && layer.totalDurationMs === body.totalDurationMs && layerAttack.frameRate === attack.frameRate,
    `walk ${layer.frameRate} fps ${layer.totalDurationMs.toFixed(1)} ms, attack ${layerAttack.frameRate} fps`);

  // 9. playDirectional startFrame: the frame to start from is honoured, also when the clip is already playing
  const s2 = g.add.sprite(0, 0, 'atlas', 'chars/zombie/attack/d0/f0');
  const pd = (o) => s2.playDirectional('zombie/attack', 0, { cameraYaw: Math.PI / 4, ...o });
  const run = () => { for (let i = 0; i < 10; i++) g.game.step(g.clock.wallTimeMs, 1000 / 60); };
  pd({ startFrame: 0 });
  const a0 = s2.currentFrameIndex;
  run();
  const a1 = s2.currentFrameIndex;
  pd({ startFrame: 0 });
  const a2 = s2.currentFrameIndex;
  pd({});
  const a3 = s2.currentFrameIndex;
  run();
  const a4 = s2.currentFrameIndex;
  s2.destroy();
  check('playDirectional startFrame restarts the clip, also when it is already playing', a0 === 0 && a1 >= 1 && a2 === 0 && a3 === 0 && a4 >= 1, `frames ${a0} -> ${a1} -> ${a2} -> ${a3} -> ${a4}`);

  // 10. a tool layer that is completely hidden behind the body: a 2×2 transparent placeholder keeps the frame count
  //     aligned, and the engine recognises it and draws nothing for it
  const cv = document.createElement('canvas');
  cv.width = 8;
  cv.height = 4;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#fff';
  cx.fillRect(4, 0, 4, 4);
  const cell = (x, frame) => ({ x, y: 0, w: x ? 4 : 2, h: x ? 4 : 2, ax: 1, ay: 2, char: 'held/probe', clip: 'idle', dir: 0, frame });
  const pt = g.textures.addAtlas('probe', cv, { frames: { 'held/probe/idle/d0/f0': cell(0, 0), 'held/probe/idle/d0/f1': cell(4, 1) } });
  const s3 = g.add.sprite(0, 0, 'probe', 'held/probe/idle/d0/f1');
  const img = g.make.image(0, 0, 'probe', 'held/probe/idle/d0/f0');
  s3.bindEquipment(img, 'held/probe');
  const shown = img.visible && img.frame.name === 'held/probe/idle/d0/f1' && !img.frame.empty;
  s3.setFrame('held/probe/idle/d0/f0');
  const hidden = !img.visible && img.frame.name === 'held/probe/idle/d0/f0' && img.frame.empty;
  s3.setFrame('held/probe/idle/d0/f2'); // a frame the layer does not have
  const missing = !img.visible;
  s3.destroy();
  img.destroy();
  check('a 2×2 transparent placeholder is recognised as an empty frame and not drawn', pt.get('held/probe/idle/d0/f0').empty && !pt.get('held/probe/idle/d0/f1').empty && shown && hidden && missing,
    `empty ${pt.get('held/probe/idle/d0/f0').empty}, shown ${shown}, hidden ${hidden}, missing frame hidden ${missing}`);

  return out;
});
await browser.close();

let failed = 0;
for (const r of result) {
  if (!r.ok) failed++;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? `  — ${r.detail}` : ''}`);
}
if (problems.length) {
  failed++;
  console.log(`page problems:\n${[...new Set(problems)].slice(0, 10).join('\n')}`);
}
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed, no console errors');
process.exitCode = failed ? 1 : 0;
