// Writes data/rules.dl: the numbers and formulas that live in the original's code rather than in its data files.
//
// They are transcribed from docs/original-behaviour.md, which carries the bytecode evidence for each line. Nothing
// here is tuned. A formula is written the way the original computes it. rand(a, b) is a uniform float in [a, b),
// randint(a, b) a uniform integer in [a, b], trunc() rounds toward zero.
//
// Usage: node tools/re/rules.mjs [out dir]      (default: ../../data)
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

const require = createRequire(import.meta.url);
let formatDataSheet;
let parseDataSheet;
try {
  ({ formatDataSheet, parseDataSheet } = await import(pathToFileURL(require.resolve('@holtjs/stage/save')).href));
} catch {
  console.error('rules.mjs needs @holtjs/stage installed: run `pnpm install` (or `bun install`) in the repository root first.');
  process.exit(1);
}

const rules = {
  meta: {
    source: 'classes.dex of the original game, version 4.0.3',
    evidence: 'docs/original-behaviour.md',
    note: 'transcribed from the code; nothing here is tuned',
  },

  // §0 Tick structure
  tick: {
    loopSleepMs: 16,
    autosaveSeconds: 200,
    worldTickSeconds: 1,
    groundRegenSeconds: 3,
    entityPhases: 60,
    slowBlock: 'per entity, once per 60 ticks on its own phase: sensor, AI, reach, vitals',
    minuteBlock: 'per entity, once per 60 seconds on its own phase: expire, interval, generate, morph, deploy, sensor',
    liveOnly: 'the per-frame, slow and minute blocks run only for an entity that is visible, a connected player, or within range of one',
    worldGenEvolutions: 1000,
    maxEntities: 50000,
    groundRegen: 'a random cell whose terrain has density <= 75 and no built floor grows one random record of its generate list, if the population cap allows',
  },

  // §1 Time
  time: {
    dayLength: 1440,
    timeScale: 1,
    startTimeDefault: 360,
    phaseUnit: 360,
    day: { from: 0.8, to: 3 },
    night: [{ from: 0, to: 0.8 }, { from: 3, to: 4 }],
    ambient: {
      order: 'r, g, b, a; h = timeOfDay / 360',
      keys: {
        a: [0, 0, 0.01, 0.05],
        b: [0, 0, 0.005, 0.025],
        c: [0.4, 0.071, 0.2, 0.9],
        d: [0.1, 0.1, 0.1, 1],
        e: [0.25, 0.126, 0.3, 0.8],
        f: [0.3, 0.1, 0.15, 0.2],
        g: [0, 0.3, 0.6, 0.5],
        h: [0.5, 0.2, 0.2, 0.5],
      },
      segments: [
        { from: 0, to: 0.8, fromKey: 'a', toKey: 'b', t: 'h * 1.25' },
        { from: 0.8, to: 1, fromKey: 'b', toKey: 'c', t: '(h - 0.8) * 5' },
        { from: 1, to: 2, fromKey: 'c', toKey: 'd', t: 'h - 1' },
        { from: 2, to: 3, fromKey: 'd', toKey: 'e', t: 'h - 2' },
        { from: 3, to: 3.2, fromKey: 'e', toKey: 'f', t: '(h - 3) * 5' },
        { from: 3.2, to: 4, fromKey: 'f', toKey: 'a', t: '(h - 3.2) * 1.25' },
      ],
    },
    sleep: 'when every player is asleep in a structure, the clock jumps to the largest forwardTime of those structures, on the next day',
    lowHealthPulse: 'never triggers: its threshold is never assigned (0)',
  },

  // §2 Waves
  waves: {
    pool: 'records whose group has WAVE',
    leaders: 'in the pool, with LEADER in group, level <= waveLevel',
    troopers: 'in the pool, without LEADER, level <= waveLevel',
    waveLevel: 'min(enemyLevel.start + waveIndex, enemyLevel.end)',
    t: 'min(1, waveIndex / (levels.end > 0 ? levels.end : 50))',
    difficulty: 'difficulty.start + (difficulty.end - difficulty.start) * t',
    minions: 'minions.start + trunc((minions.end - minions.start) * t)',
    composition: [
      'per leader, in ascending level order: minions troopers (the trooper list shuffled, taken round robin), 3 empty slots, the leader, 10 empty slots unless it is the last leader',
      'no leaders: minions troopers',
    ],
    spawnIntervalSeconds: 1,
    spawner: 'a live entity whose record has waveSpawner; the list is shuffled and one is taken per spawn',
    spawnerJitter: 1,
    health: 'round(rand(0.9, 1.1) * maxHealth)',
    stamina: 'maxStamina',
    damageScale: '1 / difficulty; leaders 1',
    firstWave: 'totalTime + firstWaveCountdown seconds; the wave index starts at levels.start',
    nextWave: 'totalTime + waveCountdown.start + (waveCountdown.end - waveCountdown.start) * min(1, waveIndex / levels.end); only when waveCountdown.end > 0, levels.end > 0 and the value > 0',
    earlyStart: 'any connected player can start the wave at once',
    win: 'waveIndex > levels.end',
    rewards: 'none',
    battle: 'waveLevel = levels.start; difficulty and minions random in their ranges',
    survival: {
      everySeconds: 10,
      night: '0 < timeOfDay < 300 or timeOfDay > 1140',
      pool: 'records whose group has WAVE or SPAWN',
      level: 'min(enemyLevel.start + day, enemyLevel.end)',
      t: 'min(1, day / (levels.end > 0 ? levels.end : 50))',
      cap: 'alive wave-flagged entities < minions(t)',
      leaderEvery: 'randint(20, 50) spawns',
      health: 'round(rand(0.9, 1.1) * maxHealth * difficulty)',
      stamina: 'round(rand(0.9, 1.1) * maxStamina * difficulty)',
      damageScale: '1 / difficulty',
    },
    story: {
      when: 'at night, near a connected player, on a cell within the light that is walkable, not a built floor, whose terrain has interval, and not within the light of another light',
      spawn: 'one random record of the terrain interval list',
      everySeconds: 'interval.b * 60, or 60 when there is none',
      health: 'round(rand(0.9, 1.1) * maxHealth)',
      stamina: 'round(rand(0.9, 1.1) * maxStamina)',
      damageScale: 1,
    },
    populationCap: 'floor(((0.002 * N * N + N) / 80) * populationRatio), N = map size in tiles; populationRatio <= 0: unlimited',
  },

  // §3 Units and bodies
  units: {
    tileMetres: 1,
    tile: 'round(x), round(y)',
    speed: {
      unit: 'tiles per second',
      formula: 'max(0.1, speed * slowFactor * (stamina == 0 ? 0.75 : 1))',
      noStaminaFactor: 0.75,
      floor: 0.1,
    },
    slowFactor: { below: 0.3, staminaBelow: 0.2, staminaAbove: 0.01, default: 1, note: 'both tests read the stamina ratio, so the factor is 0.3 after the first vitals tick' },
    range: { unit: 'tiles', test: 'Euclidean, compared squared' },
    actionRange: { unit: 'tiles', test: 'Chebyshev (round(max(|dx|, |dy|)) <= r) for r < 2, else Euclidean', reach: 'max(actionRange, cast.d)' },
    rate: { unit: 'seconds between attacks', note: 'the timer runs only while in reach' },
    pathfindRange: { unit: 'tiles', note: 'search limit for walking attackers (node depth, and twice that many pops); flyers fly straight' },
    height: { unit: 'tiles', walker: 'max(0.1, speed * slowFactor * (100 - groundDensity) / 100)', flyer: 'speed * slowFactor', still: 0 },
    density: { blocksAt: 100, regenBlockedAbove: 75 },
    selection: { 0: 'closest (the first found wins ties)', 1: 'first match', 2: 'the first candidate; a strictly closer one replaces it on a coin flip' },
    candidate: 'active, has a record, not removed, not dead; a different entity and record; not in a container unless equipped; passes the group filter; mobility-compatible; and, when the searcher heals, not at full health',
  },

  // §4 Combat
  combat: {
    damage: {
      k: 'staminaFactor * counterFactor * attacker.damageScale * target.damageScale',
      health: 'modifyHealth * k * resist',
      stamina: 'modifyStamina * k',
      infection: 'modifyInfection * k',
      temperature: 'modifyTemperature * k',
      staminaFactor: 'min(1, 2 * attacker.stamina / attacker.maxStamina); 0.1 when stamina is 0',
      staminaFactorMin: 0.1,
      staminaFactorMax: 1,
      counterFactor: '1 + attacker.counter / 100 when attacker.counterMode == 1, else 1',
      resist: '1 - targetResist when modifyHealth < 0, else 1',
      targetResist: 'min(1, target.resistDamage + sum of equipped resistCold over head, torso, legs, feet)',
      spread: 'none',
      equipped: 'the modifier must be equipped when its record has equip; a player attacker wears the tool down by 1',
    },
    clamps: { health: '[0, maxHealth]', stamina: '[0, maxStamina]', infection: '[0, 100]', temperature: '[-100, 100]' },
    area: {
      when: 'modifyRange > 0',
      test: 'Euclidean distance < modifyRange, the record\'s modify mask, not at full health when modifyHealth > 0',
      health: 'modifyHealth * modifier.damageScale * rand(1, 1.05) * (modifyHealth < 0 ? 1 - targetResist : 1)',
      stamina: 'modifyStamina * modifier.damageScale * rand(1, 1.05)',
      infection: 'modifyInfection * rand(1, 1.05)',
      temperature: 'modifyTemperature * rand(1, 1.05)',
      explode: 'with modifyExplode the modifier dies after the burst',
    },
    attack: {
      canHit: 'the modifier\'s modify mask shares a bit with the target\'s group, or the attacker\'s chase filter matches the target',
      reach: 'a still attacker (speed 0: towers, traps) is always in reach; a guard link counts as in reach',
      timer: 'rate seconds, counted while in reach; the timer starts full, so the first hit lands as the attack starts; reset after each hit',
      hitsBack: 'with modifyBack the target hits the attacker back with its own modify values, unless its modify mask is set and does not match the attacker',
      knockback: 'none',
    },
    projectile: {
      create: 'cast.c: a new entity from cast.dnas at the shooter\'s cell; otherwise an inventory item named in cast.dnas becomes the projectile',
      flight: 'straight line from the shooter to where the target was, duration = distance / cast.b',
      hit: 'on every frame of the flight while the projectile is within the target\'s own actionRange of the target; each frame is a full hit with the projectile as attacker and modifier',
      attacker: 'the projectile itself: its own stamina ratio and damage scale (1), not the shooter\'s',
      removal: 'removed on arrival only when cast.c',
    },
    counter: {
      mode1: 'damage + counter / 100',
      mode2: 'after countdown seconds: area burst on itself and it dies',
      mode3: 'after countdown seconds: morphs into a random record of its morph list',
      onKill: 'when the victim has counterMode != 0 and modifyCounter != 0: killer.counter += modifyCounter (at most 100); with counterMode 1 also kills += 1 and points += modifyCounter',
    },
  },

  // §4 AI
  ai: {
    everySeconds: 'rand(10, 20)',
    order: [
      'speed 0: the closest chase match within range',
      'evade: a match of the evade filter within range, unless linked',
      'eat: stamina < 50 %',
      'chase: a match of the chase filter (best: any distance; closest: within range; a linked pet attacks what its owner attacks)',
      'eat: stamina < 90 %',
      'follow: the link owner, or a match of the follow filter within sqrt(2) * range',
    ],
    guard: 'eat when stamina < 90 % within actionRange; else the closest chase match within range, or the owner\'s target',
    follow: 'owner moving and distance >= range * 0.5: follow; owner still and distance > range: walk to a random cell within range of the owner',
    wander: 'every randint(2, 12) decisions, to a random cell within max(1, fly)',
    weapon: 'the equipped item whose modify mask shares a bit with the target\'s group, else itself',
  },

  // §4 Death
  death: {
    drops: 'each drop entry: rand(0, 100) < chance, scattered over radius',
    carried: 'each carried item: rand(0, 100) < split.dropItemsChance drops it, else it is lost',
    pieces: 'the split pieces are created in place',
  },

  // §5 Vitals
  vitals: {
    everySeconds: 1,
    cold: '-clamp(resistCold + body, -1, 0), body = temperature / 100',
    heat: 'clamp(body - 0.5 - resistHeat, 0, 1)',
    infection: 'clamp(infection / 100 - resistInfection, 0, 1)',
    stamina: 'healStamina - cold * 0.01 * maxStamina',
    health: '(infection <= 0 && stamina / maxStamina > 0.9 ? healHealth : 0) - (heat > 0 ? 0.01 * maxHealth : 0) - (infection > 0 ? 0.01 * maxHealth : 0)',
    temperature: '(ambient * (ambient < 0 ? 1 - resistCold : 1) - temperature) * 0.05',
    infectionDelta: 'infection > 0 ? -healInfection : 0',
    resists: 'the record\'s value plus the equipped items over head, torso, legs, feet, each capped at 1',
    slowFactor: 'stamina / maxStamina < 0.2 || stamina / maxStamina > 0.01 ? 0.3 : 1',
    walking: 'per step, for records with starve: stamina += ground.modifyStamina * 0.01 (signed)',
    starving: 'at stamina 0: speed * 0.75, no production, no scatter spawns; no direct health loss',
    spawn: 'records with starve start at rand(max / 2, max) health and stamina; others start full',
    expire: { unit: 'minutes', rule: 'removed when age % expire == 0' },
    interval: { unit: 'minutes', rule: 'scatters one random record of the list within interval.c tiles' },
    generate: { unit: 'minutes', rule: 'puts one random item of the list into the container if a slot is free' },
    morph: { unit: 'minutes', rule: 'becomes a random record of the list; an empty list kills it' },
    activeHours: 'start <= hour <= end, or hour >= start || hour <= end when start >= end',
    food: 'an ordinary hit of the food on the eater, then the food is used up; the eater\'s own stamina factor applies',
  },

  // §6 Towers and structures
  towers: {
    target: 'the closest chase match within range',
    range: 'the record\'s range (10 for every shipped tower)',
    rate: 'seconds between shots',
    ammo: 'none',
    upgrade: 'a recipe that names the tower itself with a count > 0 turns it into the product',
    level: 'the level on a tower record is not read',
  },

  // §7 Crafting and items
  crafting: {
    time: 'none: the craft happens when the crafter reaches the station',
    recipe: [
      'a pair naming the crafter\'s own record is skipped',
      'a pair naming the station: count <= 0 means the station is required; count > 0 consumes the station and makes it morph into the product',
      'count == 0: a required tool, not consumed; it loses 1 health per craft and is equipped in the hand',
      'count > 0: consumed ingredients',
    ],
    instantCraft: 'skips all ingredient and tool checks when the request asks for it',
    recipePriority: { default: 32767, order: 'ascending, ties by name' },
    slots: { inventory: '0 .. container.size - 1', head: -1, torso: -2, legs: -3, hand: -4, feet: -5, none: -128 },
    stacking: 'a slot holds stack items only in a stash container; otherwise 1',
    durability: 'the item\'s own health: -1 per player hit, per shot, per craft, per extraction; at 0 it breaks',
    extraction: 'the hand tool loses 1 health; success when randint(0, 100) <= chance',
    listing: 'every recipe of every record that has at least one ingredient with the craft action, de-duplicated per product',
  },

  // §1 Environment, §3 camera and physics
  environment: {
    humidity: 'a slow random walk in 0..100',
    weather: { rainOrSnowAbove: 20, stormOrBlizzardAbove: 50, snowBelowTemperature: 0 },
    desaturation: { wave: 0.2, losing: 0.9, humid: 'humidity / 100 * 0.8', rate: 0.25 },
    waterTimeScale: 0.2,
  },
  camera: { fovDegrees: 18.181818, pixelsPerTile: 55, viewportTiles: 18.181818, near: 0.5, far: 3000 },
  physics: {
    note: 'client only; the simulation is grid and A*',
    stepSeconds: '1 / 60',
    velocityIterations: 6,
    positionIterations: 2,
    maxFrameDelta: 0.25,
    player: { radius: 0.25, linearDamping: 5, density: 0.9, friction: 0.05, restitution: 0.1 },
    blocker: { halfExtent: 0.5 },
  },
};

const outDir = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../../data'));
const text = `# The rules of the original game (Krafteers: Tomb Defenders 4.0.3) that live in its code rather than in its
# data files: time, waves, movement, damage, vitals, crafting. Every value is the original's; docs/original-behaviour.md
# carries the evidence for each line. Generated by tools/re/rules.mjs; do not edit by hand.
` + formatDataSheet(rules);
assert.deepStrictEqual(parseDataSheet(text), rules, 'rules.dl: the sheet does not read back as it was written');
writeFileSync(path.join(outDir, 'rules.dl'), text);
console.log(`rules.dl ${text.length} bytes (${Object.keys(rules).filter((k) => k !== 'meta').join(', ')})`);
