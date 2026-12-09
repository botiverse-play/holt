# 卡塔尔坟墓守卫者重制版

A remake of Krafteers: Tomb Defenders on the web, built on `@holtjs/stage` and driven by the original's own data.

- `data/` — the original's static data as DataSheets: `content.dl`, `maps.dl`, `game.dl`, and `rules.dl`, the
  numbers and formulas that live in its code.
- `docs/original-behaviour.md` — how the original behaves, line by line, with the bytecode each line was read from.
- `tools/re/` — the scripts that read the original's package and write those sheets, and the check that reads
  them back.

The game itself is being built in steps: the rendering base (done), a simulation that reads the sheets and
nothing else (its first step, the battle, is done), then players, rigid-body collision and multiplayer.

## What runs today

`src/` is the rendering base: the page reads the four sheets, builds the world of one map and shows it in 3D on
`@holtjs/stage`. The ground is the map's own height grid in the terrains' own colours, with water over the cells
the original marks as water; everything the map places stands on its cell in a single batched draw. What the
four maps place is walls, fences, doors, towers, crates, a table, an anvil, a furnace, campfires, a shelter,
trees, boulders, stones, sticks, straw, gravel, springs, torches, portals, monoliths, decks and figures
(players and enemies).

The models are the remake's own, built in code (`src/props.js` lists the parts of every shape, `src/shapes.js`
turns them into geometry). They are modelled after the original's sprites as a reference — the silhouettes, the
proportions and the colours, which are the lit mid-tones of each sprite in its package — and no image, sound or
other file of the original is used or shipped. The sheets' `color` attribute is not applied to them: what it
tints in the original is not established.

The figures are skeletal: `src/figure.js` builds fifteen kinds of figure in code, all on one skeleton of eleven
bones with three clips (idle, walk, attack) — four castaways, the krafteer, the skeleton soldier and archer, the
three undead leaders, the healer, the heavy and its boss, the spectre and the fire golem. Each kind is painted
from its own palette, which its mesh points at and its crowd's material carries. The page draws one crowd per
kind, each figure with its own heading and place in its clip. The walk keeps the planted foot on the ground at
the speed the figure moves. On the three maps that are not battles, `src/motion.js` moves them: each figure patrols a
short clear line out from its cell and back, then stands and attacks.

On `battle_island` — the one Battle map — the page runs the simulation instead. `src/sim/` is the original's
tick loop and rules, read off its bytecode and written against the sheets only: entities come from the records;
the 60-phase slow block and the minute block run as the original runs them; figures path around the walls and
through the door with its A*; melee, shots, area bursts, retaliation, vitals, the wave generator and the
battle's start and end follow the records' numbers; the dead drop and split into what their records say. The
page draws the simulation's entities as they are — figures in the crowd draw, shots, bodies and everything the
ground grows in the batched draw — and the line at the bottom is the wave, the clock, the krafteer's health and
the enemies left. A finished battle starts the next one with the next seed. A few records the simulation can
create have no stand-in shape yet; they are simulated but not drawn.

`tools/sim-check.mjs` recomputes every formula of the combat, vitals, movement and wave code independently and
compares it with the simulation on random inputs, then walks paths and runs duels and three seeded battles.
`tools/render-check.mjs` runs the same simulation in Node and requires the page to hold what Node holds after
20 s of battle, and again in the next battle.

What the remake does not do yet: players and their inventory, crafting, containers and their contents, links
and guards, the story, survival and tower-defense modes, the world generator, and the original's network
protocol.

Where the simulation is known to differ from the original's code, and why:

- there are no sessions: every entity is live from the moment it is created (the original also has sleeping
  entities and players);
- queries (`Entities.q`, `r`, `p`) walk the entities in creation order; the original's order inside a grid cell
  could not be recovered from the bytecode;
- the A* open list breaks ties by insertion order; the original's order among equal costs is not known;
- the original shuffles a wave's spawners and troopers with `java.util.Collections.shuffle`, an unseeded
  generator, so its battles cannot be replayed; the remake shuffles them with its own seeded one;
- numbers are doubles where the original uses 32-bit floats, so a long battle can diverge in what a random
  draw decides;
- `Entities.p`'s check for a stale blocker was not re-read, `World.o`'s scatter was read once, and
  `ConsumeTask` and `EvadeTask` start from the behaviour document rather than from the bytecode;
- a projectile that a `modifyBack` target would retaliate against calls a three-argument `G0` that the
  original's dex does not define; the remake answers with the two-argument one, and no record on the battle
  island reaches that branch.

The page is published like nightfall: `node build.mjs --publish` copies the built page to
`public/showcase/tomb-defenders-remake/index.html`, which the site serves at
https://holt.js.org/showcase/tomb-defenders-remake/ (artin, 2026-12-09).

```
npm install
node build.mjs            # bundles src/ and the sheets into dist/index.html
node build.mjs --publish  # …and copies it to public/showcase/tomb-defenders-remake/index.html for the site
npm run check             # reads every map, checks the figure and the simulation (Node), then renders every map in headless Chromium (WebGPU)
node tools/record.mjs --map battle_island --seconds 16 --seed 3 --from 57 --out clip.mp4   # frames → ffmpeg
```

Open `dist/index.html?map=<key>` in a WebGPU browser to look around (`battle_island` by default; the keys are
the ones in `data/maps.dl`). On a Battle map `?seed=<n>` picks the simulation's seed and `?from=<seconds>`
starts a clip that many seconds into the battle (the first enemies need about twenty seconds to reach the
fort); `?sim=0` shows the patrol instead. `?capture=1` turns the loop off so the tools can drive frames. The
render check needs a Chromium with WebGPU (`CHROME_BIN`) and `playwright-core`; the clip also needs ffmpeg
(`FFMPEG`).

## The name

artin chose to keep the original's name. "Krafteers: Tomb Defenders" is the name of the original game and belongs
to its developer; this project is not affiliated with or endorsed by them.

## Multiplayer

The original has multiplayer (host, join, chat commands). The interface will be defined after the original's,
and the server side will run on holt's server (artin).
