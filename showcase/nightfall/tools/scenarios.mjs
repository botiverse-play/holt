// Scripted play-throughs for tools/shot.mjs: node tools/shot.mjs --query "" --scenario nightfall
// Coordinates are CSS pixels in the 1280x720 logical view. The game is played through real mouse and keyboard
// input; time is fast-forwarded with debug.ff so the whole run takes seconds. Every step logs what the game
// state says, so a regression shows up as a diff.

const info = (page) => page.evaluate(() => window.__demoInfo());
const ff = (page, seconds) => page.evaluate((s) => window.__game.debug.ff(s), seconds);
const snap = (page) => page.evaluate(() => window.__game.updateCamera(0, true));
const KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];

/** Real click on the nearest node of a type; falls back to the same order through the debug hook if something covers it. */
async function gather(page, type, seconds) {
  const target = await page.evaluate((t) => {
    const g = window.__game;
    const n = g.debug.nearestNode(t);
    if (!n) return null;
    g.updateCamera(0, true);
    const f = g.spriteSize(g.nodeFrame(n));
    const s = g.debug.screenOf(n.x, n.y, f ? f.h * 0.45 : 6);
    const covered = s.x < 296 && s.y > 84 && s.y < 446; // under the crafting panel
    if (covered) g.ui.showCraft = false;
    return { x: s.x, y: s.y, covered };
  }, type);
  if (!target) return false;
  await page.mouse.click(target.x, target.y);
  const ok = await page.evaluate((t) => window.__game.player.order?.node?.type === t, type);
  if (!ok) {
    await page.evaluate((t) => {
      const g = window.__game;
      g.setOrder({ kind: 'node', node: g.debug.nearestNode(t) });
    }, type);
  }
  if (target.covered) await page.evaluate(() => { window.__game.ui.showCraft = true; });
  await ff(page, seconds);
  return ok;
}

/** Real clicks: the category tab, then the recipe row. */
async function craft(page, id) {
  const pos = await page.evaluate((recipeId) => {
    const g = window.__game;
    const row = g.ui.rows.find((r) => r.r.id === recipeId);
    if (!row) return null;
    const tab = g.ui.tabs[row.cat];
    const bg = row.parts[0];
    return { tab: [tab.x + tab.w / 2, tab.y + tab.h / 2], row: [bg.x + bg.width / 2, bg.y + bg.height / 2] };
  }, id);
  if (!pos) return false;
  await page.mouse.click(pos.tab[0], pos.tab[1]);
  await page.mouse.click(pos.row[0], pos.row[1]);
  return page.evaluate((recipeId) => window.__game.player.inv.some((s) => s && s.itemId === recipeId), id);
}

/** Press the number key that selects the hotbar slot holding an item. */
async function pressSlot(page, id) {
  const key = await page.evaluate((itemId) => {
    const i = window.__game.player.inv.findIndex((s) => s && s.itemId === itemId);
    return i < 0 ? null : ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'][i];
  }, id);
  if (!key) return false;
  await page.keyboard.press(key);
  return true;
}

async function clickSlot(page, i) {
  const pos = await page.evaluate((index) => {
    const s = window.__game.ui.slots[index];
    return [s.x + 25, s.y + 25];
  }, i);
  await page.mouse.click(pos[0], pos[1]);
}

/** Select a kit in the hotbar, then click a valid tile near the player to build it. */
async function place(page, id, side = 0) {
  const slot = await page.evaluate((itemId) => window.__game.player.inv.findIndex((s) => s && s.itemId === itemId), id);
  if (slot < 0) return false;
  await clickSlot(page, slot);
  const tiles = await page.evaluate(([itemId, dir]) => {
    const g = window.__game;
    g.updateCamera(0, true);
    const p = g.player;
    const ptx = Math.floor(p.x / 40);
    const pty = Math.floor(p.y / 40);
    const out = [];
    for (let r = 1; r <= 5; r++) {
      for (let oy = -r; oy <= r; oy++) {
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r || ox * dir < 0) continue;
          if (g.whyNot(itemId, ptx + ox, pty + oy)) continue;
          const s = g.debug.screenOf((ptx + ox + 0.5) * 40, (pty + oy + 0.5) * 40, 0);
          out.push({ x: s.x, y: s.y, d: ox * ox + oy * oy });
        }
      }
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 6);
  }, [id, side]);
  for (const t of tiles) {
    await page.mouse.move(t.x, t.y);
    await page.mouse.click(t.x, t.y);
    if (await page.evaluate((itemId) => window.__game.structures.some((s) => s.id === itemId), id)) return true;
  }
  console.log(`  place ${id}: no tile worked`, JSON.stringify(await page.evaluate(() => {
    const g = window.__game;
    return { toast: g.lastToast, placing: g.placing, openChest: g.openChest?.id ?? null, mode: g.mode, inv: g.player.inv.map((s) => (s ? s.itemId : '-')).join(' ') };
  })));
  return false;
}

async function clickStructure(page, id) {
  const pos = await page.evaluate((sid) => {
    const g = window.__game;
    const s = g.structures.find((b) => b.id === sid);
    if (!s) return null;
    g.updateCamera(0, true);
    return g.debug.screenOf(s.x, s.y, 8);
  }, id);
  if (!pos) return false;
  await page.mouse.click(pos.x, pos.y);
  const hit = await page.evaluate((sid) => window.__game.player.order?.s?.id === sid, id);
  if (!hit) {
    // The click landed on something else (or the sprite is not in the atlas yet): issue the same order directly.
    await page.evaluate((sid) => {
      const g = window.__game;
      g.setOrder({ kind: 'struct', s: g.structures.find((b) => b.id === sid) });
    }, id);
  }
  // Walk there in fast-forward, until the player stands next to it and has nothing left to do.
  for (let i = 0; i < 30; i++) {
    const busy = await page.evaluate((sid) => {
      const g = window.__game;
      const s = g.structures.find((b) => b.id === sid);
      return !!g.player.order || Math.hypot(g.player.x - s.x, g.player.y - s.y) > s.r + 44;
    }, id);
    if (!busy) break;
    await ff(page, 0.5);
  }
  return hit;
}

/**
 * Teleport the survivor to the land tile with the fewest trees and the least water around it: a clear view for
 * screenshots, and room for animals and crops.
 */
async function toOpenGround(page) {
  await page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    const w = g.world;
    let spot = null;
    let bestScore = 1e9;
    for (let ty = 8; ty < 88; ty++) {
      for (let tx = 8; tx < 88; tx++) {
        if (w.biome[ty * 96 + tx] === 0 || w.blocked[ty * 96 + tx]) continue;
        let sea = 0;
        let solids = 0;
        for (let oy = -7; oy <= 7; oy++) {
          for (let ox = -7; ox <= 7; ox++) {
            const i = (ty + oy) * 96 + tx + ox;
            if (w.biome[i] === 0) sea++;
            else if (Math.max(Math.abs(ox), Math.abs(oy)) <= 3 && w.blocked[i]) solids++;
          }
        }
        const score = sea * 2000 + solids * 400 + Math.hypot((tx + 0.5) * 40 - p.x, (ty + 0.5) * 40 - p.y);
        if (score < bestScore) { bestScore = score; spot = [(tx + 0.5) * 40, (ty + 0.5) * 40]; }
      }
    }
    g.debug.teleport(spot[0], spot[1]);
  });
}

export const scenarios = {
  // Save and continue: build a camp, stock the chest, pick something, save, reload the page, compare.
  save: async ({ page, shot, sleep, goto }) => {
    await goto('autostart=1');
    await sleep(800);
    const before = await page.evaluate(() => {
      const g = window.__game;
      const p = g.player;
      for (const [id, n] of [['log', 12], ['rock', 6], ['twigs', 5], ['flint', 3], ['axe', 1]]) g.debug.give(id, n);
      g.debug.build('campfire', p.x + 80, p.y + 30);
      g.debug.build('chest', p.x - 80, p.y + 40);
      const chest = g.structures.find((s) => s.id === 'chest');
      g.setOrder({ kind: 'struct', s: chest });
      for (let i = 0; i < 60 && (g.player.order || Math.hypot(p.x - chest.x, p.y - chest.y) > chest.r + 44); i++) g.debug.ff(0.5);
      const logSlot = p.inv.findIndex((s) => s && s.itemId === 'log');
      g.chestPut(logSlot, 5);
      g.closeChest();
      const node = g.debug.nearestNode('twigs');
      g.setOrder({ kind: 'node', node });
      g.debug.ff(6);
      g.debug.skipTo('dusk');
      g.debug.ff(3);
      const ok = g.debug.save();
      return {
        saved: ok, ...window.__demoInfo(), pos: [Math.round(p.x), Math.round(p.y)], hand: p.hand,
        chest: chest.slots.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' '),
        node: { tx: node.tx, ty: node.ty, gone: node.gone, empty: node.empty },
        stored: (localStorage.getItem('nightfall-v4-save') || '').length,
      };
    });
    console.log('before reload', JSON.stringify(before));
    await goto('autostart=1');
    await sleep(800);
    const after = await page.evaluate(([tx, ty]) => {
      const g = window.__game;
      const p = g.player;
      const chest = g.structures.find((s) => s.id === 'chest');
      const node = g.nodes.find((n) => n.tx === tx && n.ty === ty);
      return {
        ...window.__demoInfo(), pos: [Math.round(p.x), Math.round(p.y)],
        chest: chest ? chest.slots.filter(Boolean).map((s) => `${s.itemId}x${s.count}`).join(' ') : null,
        node: node ? { gone: node.gone, empty: node.empty } : null,
        stored: (localStorage.getItem('nightfall-v4-save') || '').length,
      };
    }, [before.node.tx, before.node.ty]);
    console.log('after reload ', JSON.stringify(after));
    const same = after.mode === 'play' && after.day === before.day && after.phase === before.phase && after.inv === before.inv
      && after.structures === before.structures && after.chest === before.chest && after.kills === before.kills
      && Math.abs(after.hp - before.hp) <= 1 && Math.abs(after.hunger - before.hunger) <= 1
      && after.node && after.node.gone === before.node.gone && after.node.empty === before.node.empty
      && Math.hypot(after.pos[0] - before.pos[0], after.pos[1] - before.pos[1]) < 30;
    console.log(same ? 'PASS: the run continued where it was saved' : 'FAIL: the reloaded run differs from the saved one');
    await shot('save');
    // Dying wipes the save, so the next run starts from scratch.
    const wiped = await page.evaluate(() => {
      const g = window.__game;
      g.debug.hurt(0);
      return localStorage.getItem('nightfall-v4-save') === null;
    });
    console.log(wiped ? 'PASS: death cleared the save' : 'FAIL: the save survived death');
    if (!same || !wiped) throw new Error('save scenario failed');
  },
  nightfall: async ({ page, shot, sleep, goto }) => {
    await goto('');
    await sleep(1200);
    await shot('01-title');
    await page.keyboard.press('Enter');
    await sleep(500);

    // Day 1: twigs, flint and grass by hand, then the axe and the pick through the crafting list.
    const clicks = [];
    const plan = [['twigs', 5], ['flint', 5], ['twigs', 5], ['flint', 5], ['twigs', 5], ['flint', 5], ['twigs', 5], ['flint', 5], ['twigs', 5], ['twigs', 5], ['twigs', 5], ['twigs', 5], ['twigs', 5], ['twigs', 5], ['flint', 5], ['flint', 5]];
    for (let i = 0; i < 11; i++) plan.push(['grass', 5]);
    for (const [type, seconds] of plan) clicks.push(await gather(page, type, seconds));
    console.log('gathered (real clicks hit the target):', clicks.join(' '), JSON.stringify(await info(page)));
    console.log('craft axe', await craft(page, 'axe'), 'craft pick', await craft(page, 'pick'), 'craft spear', await craft(page, 'spear'));
    await ff(page, 1);
    console.log('tools', JSON.stringify(await info(page)));

    // Berries: pick a bush, eat from the hotbar.
    await gather(page, 'berry_bush', 5);
    const before = await page.evaluate(() => Math.round(window.__game.player.hunger));
    const berrySlot = await page.evaluate(() => window.__game.player.inv.findIndex((s) => s && s.itemId === 'berries'));
    await clickSlot(page, berrySlot);
    console.log('ate berries: hunger', before, '->', await page.evaluate(() => Math.round(window.__game.player.hunger)));

    // Chop two trees, mine a boulder.
    await gather(page, 'tree_a', 9);
    await gather(page, 'tree_a', 9);
    await gather(page, 'boulder', 8);
    for (let i = 0; i < 3; i++) await gather(page, 'grass', 5);
    await snap(page);
    await sleep(300);
    console.log('stock', JSON.stringify(await info(page)));
    await shot('02-day-gather');

    // Campfire and chest: craft, place, open the chest, move logs in, close.
    console.log('craft campfire', await craft(page, 'campfire'), 'placed', await place(page, 'campfire', -1));
    console.log('craft chest', await craft(page, 'chest'), 'placed', await place(page, 'chest', 1));
    await clickStructure(page, 'chest');
    const logSlot = await page.evaluate(() => window.__game.player.inv.findIndex((s) => s && s.itemId === 'log'));
    await clickSlot(page, logSlot);
    await sleep(300);
    console.log('chest open', await page.evaluate(() => !!window.__game.openChest), 'chest holds', await page.evaluate(() => JSON.stringify(window.__game.openChest?.slots.filter(Boolean).map((s) => `${s.itemId}x${s.count}`))));
    await shot('03-chest');
    await page.mouse.click(640, 300, { button: 'right' });
    console.log('chest closed', await page.evaluate(() => !window.__game.openChest));

    // Torch in hand, then the sky turns.
    console.log('craft torch', await craft(page, 'torch'), 'equipped', await pressSlot(page, 'torch'));
    // A fire needs feeding: three logs in hand, three clicks on the fire.
    await pressSlot(page, 'log');
    for (let i = 0; i < 3; i++) await clickStructure(page, 'campfire');
    console.log('campfire fuel', await page.evaluate(() => Math.round(window.__game.structures.find((s) => s.id === 'campfire')?.fuel ?? -1)));
    await page.evaluate(() => window.__game.debug.skipTo('dusk'));
    await ff(page, 20);
    await snap(page);
    await sleep(400);
    await shot('04-dusk');

    // Night: zombies climb out; the player stands by the fire and fights.
    console.log('equipped spear', await pressSlot(page, 'spear'));
    await page.evaluate(() => window.__game.debug.skipTo('night'));
    await ff(page, 9);
    await snap(page);
    await sleep(400);
    console.log('night falls', JSON.stringify(await info(page)));
    await shot('05-night');
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Space');
      await ff(page, 0.6);
    }
    await snap(page);
    await sleep(300);
    await shot('05b-fight');
    const berrySlot2 = await page.evaluate(() => window.__game.player.inv.findIndex((s) => s && s.itemId === 'berries'));
    if (berrySlot2 >= 0) await clickSlot(page, berrySlot2);
    console.log('after fighting', JSON.stringify(await info(page)));

    // A base: workbench, arrow tower loaded with arrows.
    await page.evaluate(() => {
      const g = window.__game;
      for (const [id, n] of [['log', 6], ['rock', 8], ['flint', 4], ['planks', 8], ['arrows', 12]]) g.debug.give(id, n);
      g.debug.skipTo('day');
      g.dayT = 5;
      g.phase = 'day';
      g.debug.ff(3);
    });
    // The inventory is full: store the grass and the food in the chest (that is what it is for), which frees slots.
    await clickStructure(page, 'chest');
    for (const item of ['grass', 'berries_cooked', 'berries']) {
      const i = await page.evaluate((id) => window.__game.player.inv.findIndex((s) => s && s.itemId === id), item);
      if (i >= 0) await clickSlot(page, i);
    }
    await page.mouse.click(640, 300, { button: 'right' });
    console.log('after storing', JSON.stringify(await info(page)), 'chest closed', await page.evaluate(() => !window.__game.openChest));
    // Refuel the campfire with a log (click the fire with logs in the bag), then build the workbench and an arrow tower.
    await clickStructure(page, 'campfire');
    console.log('campfire fuel', await page.evaluate(() => Math.round(window.__game.structures.find((s) => s.id === 'campfire')?.fuel ?? -1)));
    console.log('craft science', await craft(page, 'science'), 'placed', await place(page, 'science', -1));
    await ff(page, 0.5);
    console.log('craft tower', await craft(page, 'tower_arrow'), 'placed', await place(page, 'tower_arrow', 1));
    await clickStructure(page, 'tower_arrow');
    console.log('tower ammo', await page.evaluate(() => window.__game.structures.find((s) => s.id === 'tower_arrow')?.ammo));
    await ff(page, 2);
    await snap(page);
    await sleep(300);
    await shot('06-base');

    // Second night: the tower shoots, the player stays by the fire.
    await page.evaluate(() => window.__game.debug.skipTo('night'));
    await ff(page, 34);
    await snap(page);
    await sleep(400);
    console.log('night 2', JSON.stringify(await info(page)));
    await shot('07-siege');

    // Dawn.
    await page.evaluate(() => window.__game.debug.skipTo('day'));
    await ff(page, 8);
    await snap(page);
    await sleep(300);
    console.log('dawn', JSON.stringify(await info(page)));
    await shot('08-dawn');

    // Death and restart.
    await page.evaluate(() => {
      const g = window.__game;
      g.debug.hurt(0);
      g.debug.ff(2);
    });
    await sleep(900);
    console.log('dead', JSON.stringify(await info(page)));
    await shot('09-gameover');
    await Promise.all([page.waitForNavigation(), page.keyboard.press('Enter')]);
    await page.waitForTimeout(2500);
    console.log('restarted', JSON.stringify(await info(page)));
  },

  // The features of 0.11 one by one: five maps, swimming, animals, farming, hit feel, and the language switch.
  features: async ({ page, shot, sleep, goto }) => {
    const failures = [];
    const check = (ok, what) => {
      console.log(`${ok ? 'PASS' : 'FAIL'}: ${what}`);
      if (!ok) failures.push(what);
    };
    const still = async (label) => {
      await snap(page);
      await sleep(250);
      await shot(label);
    };

    // --- maps
    for (const id of ['island', 'archipelago', 'mire', 'highlands', 'woods']) {
      await goto(`autostart=1&lang=en&map=${id}`);
      await sleep(900);
      const m = await page.evaluate(() => {
        const g = window.__game;
        const w = g.world;
        const count = {};
        for (const b of w.biome) count[b] = (count[b] ?? 0) + 1;
        return { map: g.mapId, spawn: [Math.round(w.spawn.x), Math.round(w.spawn.y)], biomes: count, nodes: g.nodes.length, mobs: g.debug.mobs().map((x) => x.name).sort().join(',') };
      });
      console.log('map', id, JSON.stringify(m));
      check(m.map === id && m.mobs.length > 0 && m.nodes > 100, `map ${id} generates with animals and nodes`);
      await still(`map-${id}`);
    }

    // --- swimming
    await goto('autostart=1&lang=en&map=island');
    await sleep(700);
    const swim = await page.evaluate(() => {
      const g = window.__game;
      const p = g.player;
      const w = g.world;
      // The nearest open water: a sea tile with no land within two tiles.
      let best = null;
      let bestD = 1e9;
      for (let ty = 4; ty < 92; ty++) {
        for (let tx = 4; tx < 92; tx++) {
          if (w.biome[ty * 96 + tx] !== 0) continue;
          let land = false;
          for (let oy = -2; oy <= 2 && !land; oy++) for (let ox = -2; ox <= 2; ox++) if (w.biome[(ty + oy) * 96 + tx + ox] !== 0) { land = true; break; }
          if (land) continue;
          const d = Math.hypot((tx + 0.5) * 40 - p.x, (ty + 0.5) * 40 - p.y);
          if (d < bestD) { bestD = d; best = [(tx + 0.5) * 40, (ty + 0.5) * 40]; }
        }
      }
      g.debug.give('axe', 1);
      p.hand = p.inv.findIndex((s) => s && s.itemId === 'axe');
      g.debug.teleport(best[0], best[1]);
      const from = [p.x, p.y];
      g.setOrder({ kind: 'move', x: best[0] + 80, y: best[1] + 30 });
      g.debug.ff(0.5);
      const out = { d: Math.round(bestD), swim: p.swim, moved: Math.round(Math.hypot(p.x - from[0], p.y - from[1])), clip: g.hero.currentAnimKey, tool: g.heroEquip.prefix, order: p.order?.kind ?? null };
      g.mode = 'still';
      return out;
    });
    console.log('swim', JSON.stringify(swim));
    check(swim.swim && /\/swim\//.test(swim.clip) && swim.tool === null && swim.moved > 30 && swim.moved < 60, 'in water the survivor swims: swim clip, no tool in hand, slower than walking');
    await still('swim');
    const back = await page.evaluate(() => {
      const g = window.__game;
      const p = g.player;
      g.mode = 'play';
      const land = g.world.spawn;
      g.setOrder({ kind: 'move', x: land.x, y: land.y });
      let t = 0;
      while (p.order && t < 40) { g.debug.ff(0.5); t += 0.5; }
      return { t, swim: p.swim, onLand: g.world.isLand(p.x, p.y), d: Math.round(Math.hypot(p.x - land.x, p.y - land.y)) };
    });
    console.log('back', JSON.stringify(back));
    check(!back.swim && back.onLand && back.d < 20, 'swimming back to shore reaches the target on land');

    // --- animals
    await toOpenGround(page);
    const idle = await page.evaluate(() => {
      const g = window.__game;
      const p = g.player;
      const w = g.world;
      while (g.zworld.count) g.zworld.despawn(g.zworld.entityAt(0));
      // The nearest free land tile to a point: animals never start inside a tree or in the sea.
      const free = (x, y) => {
        const tx0 = Math.floor(x / 40);
        const ty0 = Math.floor(y / 40);
        let best = null;
        let bd = 1e9;
        for (let oy = -2; oy <= 2; oy++) {
          for (let ox = -2; ox <= 2; ox++) {
            const i = (ty0 + oy) * 96 + tx0 + ox;
            if (w.biome[i] === 0 || w.blocked[i]) continue;
            const d = Math.hypot((tx0 + ox + 0.5) * 40 - x, (ty0 + oy + 0.5) * 40 - y);
            if (d < bd) { bd = d; best = [(tx0 + ox + 0.5) * 40, (ty0 + oy + 0.5) * 40]; }
          }
        }
        return best;
      };
      const put = (name, dx, dy) => { const [x, y] = free(p.x + dx, p.y + dy); g.debug.spawnMob(name, x, y); };
      put('wolf', 230, 130); // beyond a wolf's sight
      put('boar', -140, 20);
      put('crocodile', 40, 200); // beyond a crocodile's
      g.debug.ff(0.4);
      g.mode = 'still';
      return g.debug.mobs().map((m) => `${m.name}:${m.mode}`).join(' ');
    });
    check(/Wild wolf:1/.test(idle) && /Boar:1/.test(idle) && /Crocodile:1/.test(idle), `animals keep to themselves until provoked (${idle})`);
    await still('animals-idle');

    const hit = await page.evaluate(() => {
      const g = window.__game;
      const p = g.player;
      g.mode = 'play';
      g.debug.give('spear', 1);
      p.hand = p.inv.findIndex((s) => s && s.itemId === 'spear');
      const s = Array.from({ length: g.zworld.count }, (_, i) => i).find((i) => g.debug.mobs()[i].sprite === 'wolf');
      const e = g.zworld.entityAt(s);
      g.setOrder({ kind: 'mob', entity: e });
      const hp0 = g.zstat.hp[s];
      let hit = false;
      for (let i = 0; i < 900 && !hit; i++) {
        g.debug.ff(1 / 60);
        hit = g.zstat.flash[s] > 0.9;
      }
      const st = g.zstat;
      const out = {
        hit, hp0, hp: st.hp[s], mode: st.mode[s], stun: +st.stun[s].toFixed(2), pops: g.pops.map((x) => x.text), impacts: g.impacts.length,
        juice: { stop: g.juice.stop, lag: g.juice.lag, trauma: +g.juice.trauma.toFixed(2) }, kick: +Math.hypot(g.kick.x, g.kick.y).toFixed(1),
      };
      g.mode = 'still';
      return { e, ...out };
    });
    console.log('hit', JSON.stringify(hit));
    check(hit.hit && hit.hp < hit.hp0 && hit.mode === 0 && hit.pops.length > 0 && hit.impacts > 0 && hit.juice.trauma > 0, 'a blow lands: damage number, impact flash, shake, hitstop, and the wolf turns on the survivor');
    await still('hit-flash');
    const kill = await page.evaluate((e) => {
      const g = window.__game;
      const p = g.player;
      g.mode = 'play';
      let t = 0;
      while (g.zworld.alive(e) && t < 30) { g.debug.ff(0.25); t += 0.25; p.hp = Math.max(p.hp, 60); }
      return { t, dead: !g.zworld.alive(e), kills: g.kills, loot: [...g.ground.map((i) => i.id), ...p.inv.filter(Boolean).map((s) => s.itemId)].join(',') };
    }, hit.e);
    console.log('kill', JSON.stringify(kill));
    check(kill.dead && kill.kills >= 1, `the wolf dies (${JSON.stringify(kill)})`);

    const boar = await page.evaluate(() => {
      const g = window.__game;
      const p = g.player;
      p.hp = 100;
      const s = Array.from({ length: g.zworld.count }, (_, i) => i).find((i) => g.debug.mobs()[i].sprite === 'boar');
      const before = g.zstat.mode[s];
      const e = g.zworld.entityAt(s);
      g.damageMob(s, 5, p.x, p.y, 100, true); // a blow rouses it
      const roused = g.zstat.mode[s];
      let t = 0;
      while (p.hp >= 100 && t < 10) { g.debug.ff(1 / 60); t += 1 / 60; }
      g.mode = 'still';
      return { e, before, roused, hurtAfter: +t.toFixed(2), hp: Math.round(p.hp) };
    });
    console.log('boar', JSON.stringify(boar));
    check(boar.before === 1 && boar.roused === 0 && boar.hp < 100, 'a struck boar charges back and hits');
    await still('boar-charge');
    const hunt = await page.evaluate((e) => {
      const g = window.__game;
      const p = g.player;
      g.mode = 'play';
      g.setOrder({ kind: 'mob', entity: e });
      let t = 0;
      while (g.zworld.alive(e) && t < 40) { g.debug.ff(0.25); t += 0.25; p.hp = Math.max(p.hp, 60); }
      return { t, dead: !g.zworld.alive(e), loot: [...g.ground.map((i) => i.id), ...p.inv.filter(Boolean).map((s) => s.itemId)].join(',') };
    }, boar.e);
    console.log('hunt', JSON.stringify(hunt));
    check(hunt.dead && /raw_meat/.test(hunt.loot) && /hide/.test(hunt.loot), 'the boar dies and leaves meat and hide');

    const croc = await page.evaluate(() => {
      const g = window.__game;
      const p = g.player;
      const w = g.world;
      g.mode = 'play';
      // A crocodile in the shallows just off a beach, the survivor on the beach.
      let best = null;
      let bestD = 1e9;
      let beach = null;
      for (let ty = 5; ty < 91; ty++) {
        for (let tx = 5; tx < 91; tx++) {
          if (w.biome[ty * 96 + tx] !== 0) continue;
          let land = null;
          let ld = 1e9;
          for (let oy = -4; oy <= 4; oy++) {
            for (let ox = -4; ox <= 4; ox++) {
              const i = (ty + oy) * 96 + tx + ox;
              if (w.biome[i] === 0 || w.blocked[i]) continue;
              const d = Math.hypot(ox, oy);
              if (d < ld) { ld = d; land = [(tx + ox + 0.5) * 40, (ty + oy + 0.5) * 40]; }
            }
          }
          if (!land || ld < 2 || ld > 3) continue;
          const d = Math.hypot((tx + 0.5) * 40 - p.x, (ty + 0.5) * 40 - p.y);
          if (d < bestD) { bestD = d; best = [(tx + 0.5) * 40, (ty + 0.5) * 40]; beach = land; }
        }
      }
      g.debug.teleport(beach[0], beach[1]);
      const e = g.debug.spawnMob('crocodile', best[0], best[1]);
      const s = g.zworld.slotOf(e);
      g.debug.ff(0.5);
      const inWater = !w.isLand(g.zpos.x[s], g.zpos.y[s]);
      const v = Math.round(Math.hypot(g.zvel.vx[s], g.zvel.vy[s]));
      const mode = g.zstat.mode[s];
      p.hp = 100;
      let t = 0;
      while (p.hp >= 100 && t < 12) { g.debug.ff(1 / 60); t += 1 / 60; }
      g.mode = 'still';
      return { inWater, v, mode, hurtAfter: +t.toFixed(2), hp: Math.round(p.hp), onLand: w.isLand(g.zpos.x[s], g.zpos.y[s]) };
    });
    console.log('crocodile', JSON.stringify(croc));
    check(croc.inWater && croc.mode === 0 && croc.v > 70 && croc.hp < 100, 'a crocodile swims fast, comes ashore and bites');
    await still('crocodile');

    // --- farming
    await toOpenGround(page);
    await page.evaluate(() => {
      const g = window.__game;
      g.mode = 'play';
      while (g.zworld.count) g.zworld.despawn(g.zworld.entityAt(0)); // nothing may eat the farmer
      for (const n of g.nodes) if (Math.hypot(n.x - g.player.x, n.y - g.player.y) < 230) n.gone = true; // a clearing, so the crops are in plain view
      g.player.hp = 100;
      for (const [id, n] of [['grass', 4], ['twigs', 4]]) g.debug.give(id, n);
    });
    check(await craft(page, 'farm_plot'), 'the farm plot is craftable by hand from the Survival tab');
    check(await place(page, 'farm_plot', 1), 'the farm plot is placed');
    await clickStructure(page, 'farm_plot');
    const planted = await page.evaluate(() => {
      const g = window.__game;
      const s = g.structures.find((b) => b.id === 'farm_plot');
      return { crop: s.crop ? Math.round(s.crop.t) : null, seeds: g.countItem('corn_seeds') };
    });
    check(planted.crop !== null && planted.seeds === 2, `clicking the plot plants a seed (${JSON.stringify(planted)})`);
    await still('farm-planted');
    await ff(page, 40);
    await still('farm-growing');
    await ff(page, 40);
    await still('farm-ripe');
    await clickStructure(page, 'farm_plot');
    const harvest = await page.evaluate(() => {
      const g = window.__game;
      return { corn: g.countItem('corn'), seeds: g.countItem('corn_seeds'), crop: g.structures.find((b) => b.id === 'farm_plot').crop };
    });
    console.log('harvest', JSON.stringify(harvest));
    check(harvest.corn >= 2 && harvest.seeds > 2 && harvest.crop === null, 'the ripe corn is harvested: corn to eat and seeds to replant');

    // --- the title screen: language and map by real clicks
    await goto('lang=en');
    await sleep(1000);
    const buttons = await page.evaluate(() => window.__game.modal.buttons.map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })));
    await page.mouse.click(buttons.at(-1).x, buttons.at(-1).y);
    await sleep(400);
    const zh = await page.evaluate(() => {
      const g = window.__game;
      return { lang: window.__demoInfo().lang, heading: g.modal.root.list[1].list[1].text, step: g.ui.goalSub.text, goal: g.ui.goalText.text, title: g.debug.objective().title, total: g.debug.objectives.length - 1 };
    });
    console.log('zh', JSON.stringify(zh));
    check(zh.lang === 'zh' && zh.heading === '孤岛守夜' && zh.goal.startsWith(zh.title) && new RegExp(`^目标 \\d+\\/${zh.total}$`).test(zh.step), 'the language button switches the whole screen to Chinese, objective bar included');
    await still('title-zh');
    // The map chips (108 px wide), in order, the map being played left out: the second of the others is Mire.
    const mapButtons = await page.evaluate(() => window.__game.modal.buttons.filter((b) => b.w === 108).map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })));
    await Promise.all([page.waitForNavigation(), page.mouse.click(mapButtons[1].x, mapButtons[1].y)]);
    await sleep(1000);
    const mire = await page.evaluate(() => ({ map: window.__demoInfo().map, lang: window.__demoInfo().lang, url: window.location.search }));
    console.log('mire', JSON.stringify(mire));
    check(mire.map === 'mire' && mire.lang === 'zh', 'a map button reloads the game onto that map, keeping the language');
    await still('title-mire-zh');

    if (failures.length) throw new Error(`${failures.length} feature check(s) failed`);
  },
};
