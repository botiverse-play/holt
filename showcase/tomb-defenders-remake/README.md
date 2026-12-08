# 卡塔尔坟墓守卫者重制版

A remake of Krafteers: Tomb Defenders on the web, built on `@holtjs/stage` and driven by the original's own data.

- `data/` — the original's static data as DataSheets: `content.dl`, `maps.dl`, `game.dl`, and `rules.dl`, the
  numbers and formulas that live in its code.
- `docs/original-behaviour.md` — how the original behaves, line by line, with the bytecode each line was read from.
- `tools/re/` — the scripts that read the original's package and write those sheets, and the check that reads
  them back.

The game itself comes next: rigid-body collision and a simulation that reads the sheets and nothing else, then
multiplayer.

## What runs today

`src/` is the rendering base: the page reads the four sheets, builds the world of one map and shows it in 3D on
`@holtjs/stage`. The ground is the map's own height grid in the terrains' own colours, with water over the cells
the original marks as water; everything the map places stands on its cell in a single batched draw. What the
four maps place is walls, fences, doors, towers, crates, a table, an anvil, a furnace, campfires, a shelter,
trees, boulders, stones, sticks, straw, gravel, springs, torches, portals, monoliths, decks and figures
(players and enemies). The props are plain stand-in shapes of original art, sized by the sheet's numbers; the
sheets' `color` attribute is not applied to them yet, because what it tints in the original is not established.

The figures are skeletal: `src/figure.js` builds a hooded figure with an axe in code (a mesh bound to eleven
bones) and three clips (idle, walk, attack), and the page draws every figure of the map in one crowd draw, each
with its own colour, heading and place in its clip. The walk keeps the planted foot on the ground at the speed
the figure moves. Until the simulation exists, `src/motion.js` moves them: each figure patrols a short clear
line out from its cell and back, then stands and attacks.

The page is not published to the site: `dist/index.html` is built and run locally, and where it goes live is
artin's call.

```
npm install
node build.mjs            # bundles src/ and the sheets into dist/index.html
npm run check             # reads every map and checks the figure (Node), then renders every map in headless Chromium (WebGPU)
node tools/record.mjs --map battle_island --seconds 12 --out clip.mp4   # frames → ffmpeg
```

Open `dist/index.html?map=<key>` in a WebGPU browser to look around (`battle_island` by default; the keys are
the ones in `data/maps.dl`). `?capture=1` turns the loop off so the tools can drive frames. The render check
needs a Chromium with WebGPU (`CHROME_BIN`) and `playwright-core`; the clip also needs ffmpeg (`FFMPEG`).

## The name

artin chose to keep the original's name. "Krafteers: Tomb Defenders" is the name of the original game and belongs
to its developer; this project is not affiliated with or endorsed by them.

## Multiplayer

The original has multiplayer (host, join, chat commands). The interface will be defined after the original's,
and the server side will run on holt's server (artin).
