# 卡塔尔坟墓守卫者重制版

A remake of Krafteers: Tomb Defenders on the web, built on `@holtjs/stage` and driven by the original's own data.

- `data/` — the original's static data as DataSheets: `content.dl`, `maps.dl`, `game.dl`, and `rules.dl`, the
  numbers and formulas that live in its code.
- `docs/original-behaviour.md` — how the original behaves, line by line, with the bytecode each line was read from.
- `tools/re/` — the scripts that read the original's package and write those sheets, and the check that reads
  them back.

The game itself is being built in steps: the rendering base (done), a simulation that reads the sheets and
nothing else (its first step, the battle, is done), then the player with an inventory, crafting and hit
feedback (done), the main menu (done), links and guards (done), then rigid-body collision and multiplayer.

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
kind, each figure with its own heading and place in its clip. Where a figure is in its walk follows the ground
it has covered (one cycle per two strides), so the planted foot stays where it is at any speed, the player's
1.2 tiles a second included. On the three maps that are not battles, `src/motion.js` moves them: each figure patrols a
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

On the battle map the battle is also *played* (`src/play.js`, `src/hud.js`; `?play=0` only watches it). The
player — `player_male`, beside the shelter its record names, holding what the map's settings say (a bow, ten
arrows, a machete, a med kit) — is played with taps as the original's `InputActions` has them (`src/taps.js`;
`docs/original-behaviour.md`, "What a tap does"): a tap selects what is under it and walks to the tapped cell (an
enemy is selected and not walked into); what can be done to the selected thing stands in a row at the bottom, in
the order of the original's `PlayerAction.x` — its recipes or its craft window, pick, equip, view, switch, rotate,
drag, then what the player can use on it: the item in the hand, a medicine of the backpack, the strongest weapon,
the bare hands; a second tap within 200 ms does the first of them. The backpack
(20 slots that stack as the records say, plus the hand) is always on screen, and its slots work as the
original's do (`src/slots.js`; "The slots of the backpack" in the document): taps on a slot add up and act half a
second after the last — with a stash open they move that many into it, else what equips goes to the hand, what
can be eaten is eaten, and anything else is dropped, the whole slot, where the player stands; a tap on the hand
looks into a cup or a bucket; a drag moves one item (the whole slot after a long press) onto another slot, onto
the hand, or out onto the ground. There is no menu for an item, as there is none in the original. A button of the
row of actions takes no second press for a second (for the tool's `rate` after an extraction). Every one of these is the original's own task (`src/sim/tasks.js`), run by
the original's rules: `EntityContainer`, `Entity.t` (what a recipe needs), `CraftTask`, `PickTask`, `EquipTask`,
`ApplyTask`, `ConsumeTask`, `DropTask`, `DragTask`, `SwitchTask`, `RotateTask`, `ViewTask`, `TransferTask`. A
station lists the recipes its record takes part in, the player the ones that need no station; a product that
names the station with a count above 0 turns the station into the product (a wood fence and a plank make a wood
wall). A player whose health reaches 0 goes down and can respawn (below); with a player in it the battle is not
lost, it ends with its last wave.

A tap shows in the world (`src/markers.js`): a ripple where the ground was tapped, four brackets round what is
selected, and a mark with an arrow on what the player is attacking. They follow the shape and colour of
the original's `AssetSelection`, `AssetTargetMark` and `AssetTargetArrow`, as the models follow its sprites: the
marks are the remake's own meshes and none of the original's pictures are used. A tap takes what the original's
`EntityPicker` takes — a thing whose record is `selectable`, alive or able to be saved; not blood, not a body — and
the brackets are as wide as the sprite of what is selected, plus 0.1. A tap on the ground walks to that cell, the
one beside the player too.

What happens when something happens is the sheet's too (`src/fx.js`, `src/particles.js`): `game.dl`'s 39
particle records and 188 effect lists. A hit, a death, a shot, a craft, a step on grass show the particles the
record names (the list named like the record, and the lists its `fx` names: `DnaEffects`), with its camera shake, its wobble of what was struck and its phone vibration; a campfire smokes,
a portal fogs, a burning, frozen or infected body shows it, and a downed friend calls for help. How a record
becomes motion is read from the original's bytecode (`docs/original-behaviour.md`, §7h). A figure that is hit flashes, one that dies
sinks into the ground. 
What is heard is the sheet's too: every effect's `sounds`, by distance, the country by day, by night and under attack, a click on
every button, and two switches for music and sounds (§7i). None of the original's recordings is used. `src/sounds.js` makes each
sound as it is first needed, with the engine's synthesizer (`@holtjs/stage/audio`), from a recipe written to the measured length,
loudness and pitch of the original of that name; the music is the remake's own.

`tools/sim-check.mjs` recomputes every formula of the combat, vitals, movement and wave code independently and
compares it with the simulation on random inputs, then walks paths and runs duels and three seeded battles, and
checks the container's arithmetic and every player task against the bytecode's rules.
`tools/taps-check.mjs` checks what a tap does (select and walk, an enemy not walked into, the double tap, the
200 ms wait beside the last pick, what gives way when the selection is gone) with a clock the check moves.
`tools/fx-check.mjs` requires every particle record to spawn and age, and every effect the battle island can
reach to play (an enemy's blood, a fence's wood chips and wobble, a campfire's smoke, a portal's fog, the
burning and freezing of bodies), and checks the motion, the emitters' clocks, the footsteps, the wobble and the
shake against numbers worked out by hand.
`tools/view-check.mjs` checks, in Node with a stand-in for the scene, what the picture does with the simulation:
a figure is turned the way it walks, who strikes leans towards the target and comes back (who shoots does not),
and a tap hits the body under it — the bare ground beside a thing, in its own cell, is ground.
`tools/menu-check.mjs` reads the menu from the sheet in Node (the map, the 21 things and their shapes, the four
entries, the levels and what each entry starts), then opens the page: the menu shows with no query, every
dialog opens and closes, the battle starts from the menu and its button comes back.
`tools/sound-check.mjs` makes every sound (each the sheet names has a recipe, is as loud as it says and ends without a click), plays
the loudspeaker against a stand-in, checks who is heard and how loud, then opens the page: the music starts with the first touch and
the two switches work and are remembered. How it sounds, nobody has checked.
`tools/guide-check.mjs` checks the walk, the corners of fences, the guide's next tap and the torch.
`tools/call-check.mjs` checks the button that calls a wave, the map in the corner and the pictures on the tiles.
`tools/beast-check.mjs` checks the animals' meshes, clips and footing, that every animal of the sheet is drawn as one at its
sprite's size, and the plants' colours and sizes.
`tools/night-check.mjs` checks the hour's colours against the original's table, what lights the place, when a story's land sends
its beasts, and reads the page's picture at noon and at midnight against the original's formula.
`tools/render-check.mjs` runs the same simulation in Node and requires the page to hold what Node holds after
20 s of battle, and again in the next battle; then it plays a scripted stretch (`tools/play-scenario.mjs`)
through the page's own taps and HUD clicks and requires the same of it, second by second, with the HUD, the
menus, the recipe panel, the particles and the shake there when the script says so; then it reads the picture
for the marks of a tap and for the walk. The page is served the way the site serves it (`tools/serve.mjs`), so
the checks run against the engine the page loads from its import map, not one bundled into it.

What the remake does not do yet: entering and mounting, weather, and the original's network
protocol. (The original has survival and tower-defense modes in its code, but no map that starts one.) The story maps are played (below); what they still lack
is listed there.

Where the simulation is known to differ from the original's code, and why:

- what is far from the player sleeps, as in the original (`SessionManager.m`: only what is within the player's 20 cells, the
  enemies, the towers and the portals run; the rest only ages). The original's beds, which put a player to sleep and let
  the time run, are not there, and a battle that is only watched has no player, so everything in it is awake;
- queries (`Entities.q`, `r`, `p`) walk the entities in creation order; the original's order inside a grid cell
  could not be recovered from the bytecode;
- the A* open list breaks ties by insertion order; the original's order among equal costs is not known;
- the original shuffles a wave's spawners and troopers with `java.util.Collections.shuffle`, an unseeded
  generator, so its battles cannot be replayed; the remake shuffles them with its own seeded one;
- numbers are doubles where the original uses 32-bit floats, so a long battle can diverge in what a random
  draw decides;
- a projectile that a `modifyBack` target would retaliate against calls a three-argument `G0` that the
  original's dex does not define; the remake answers with the two-argument one, and no record on the battle
  island reaches that branch;
- of what a tap on an entity offers (`PlayerAction.x`, read), enter, mount and label stand in their
  place and refuse — the remake does not have them yet — and a double tap does the first action it has; the buttons are words where the original has icons; the original's joypad and target joystick are not
  there (a drag looks elsewhere instead, the remake's own);
- of the particles and effects, `bounce` (a dropped item's hop) is not
  shown, the weather's are not there, and a particle's picture is a soft puff or a hard chip;
- a blow reaches 1.1 cells on each axis, as in the original (`AbstractEntity.f`), which is up to a cell and a
  half across a corner; the original's sprites fill that distance and these figures are slim, so the one who
  strikes leans towards the target for the time of the blow (`src/show.js`, the picture only — the simulation's
  positions do not move). A tap takes, as the original's `EntityPicker`, the nearest thing within a
  cell of the tapped point of the ground; when that takes nothing, the body under the pixel (`src/pointer.js`, the
  remake's own, for the head of a figure that stands up in 3D);
- an emitter's `rate` is the time between two bursts (read from the original's `Emitter`): a frozen wall shows
  a few frost puffs every eight seconds. How fast a drifting puff moves is still this remake's reading (the
  sheet's `speed`, taken per frame of a 60 Hz picture);
- what a castaway or a krafteer holds (slot −4) is drawn in its right hand and moves with the hand through every
  clip (`src/show.js`, `handMatrix`: the figure's place · its turn · its size · the hand's bone at that moment ·
  the grip). The twenty held shapes (`src/props.js`, `HELD`) are the remake's own, like every model here: the
  original draws its own sprites of the items, none of which are used. An item without a held shape is drawn
  as a small block. The enemies' weapons stay parts of their figures;

### Going down and respawning

Read from the original (`docs/original-behaviour.md` §7c). At health 0 the player is not taken away: it stays
where it fell, doubled over, keeps what it carries and takes no order; what was already after it keeps striking,
nothing picks it as a new target. A heal that leaves its health above 0 puts it back up. The card「你受伤倒下了」
offers「重生」(the original's act −5): what it carried falls within 0.6 of where it fell, and the player stands
one cell on from the nearest shelter on both axes (else where it first stood), whole, with nothing, and takes no
movement order for a second. The original's second button, a recovery on the spot for watching an
advertisement, is left out.

As the original codes it, a battle with a player in it is not lost when the krafteer dies: the player's record
counts for the winning side, down or not. The battle ends with its last wave. `tools/respawn-check.mjs` checks
all of this in Node, and `tools/render-check.mjs` the card and the figure in the page.

### The story maps

`?map=archipelago` (the menu's「生存模式」entry), `?map=coast` and `?map=bridge` are played like the battle.

- **The world is generated**, as the original's `World.f` does it (`docs/original-behaviour.md`, "A new world"): three
  times over every cell in a shuffled order the terrain's `generate` list gives one standing thing, up to each
  record's population cap; the world then lives a thousand minutes (seeds grow, trees spread); twice over
  every cell the same for what moves; then the map's own things are placed. The Archipelago starts with about
  9000 things on its 512 × 512 cells. One seed gives one world (`?seed=`). The battle map
  is generated the same way, as in the original: about 250 things on its 64 × 64 cells (trees, stones, fruit, animals).
- **The start is the map's**: the player stands at `startPosition`; on the Archipelago beside a fenced camp
  with a monolith, three krafteers and a fourth who is down (the sheet places it with no health — a record that
  is `savable` stays down), and wounded soldiers around it. Medicine puts the krafteer back up: the story's
  second objective.
- **Only what is near the player is drawn** and heard: 28 cells on each axis (`src/show.js`). The simulation
  runs the whole map; its searches go through a grid of 8-cell squares (`World.near`, the remake's own — the
  results are those of a search over everything, checked).
- **Day and night** (`src/night.js`): the frame is drawn by daylight and then darkened by the hour's colour and lit by the
  fires, torches, gems and explosions in it, with the original's own formula and its 24-minute day; the night is as
  black as the original's. In a wave, after a lost battle and over damp land the colours fade. At night, every five
  minutes, a puma comes out of the forest at the edge of the player's own light, unless a fire lights that place.
  Not remade: the glow the original's sprites have of their own when they burn; the spots lie on the ground, so a
  figure is lit as the ground behind it is. `?clock=720` fixes the picture's hour.
- **Animals and plants**: each kind of animal has a skeleton and a mesh of its own (`src/beasts.js`) and four clips — it
  stands, walks, strikes, lies dead — at the size of the original's sprite; the young are the grown ones made smaller.
  The plants are models in `src/props.js`. All are the remake's own art, with the sprites' outlines and colours as the reference. The
  items that can be picked up and have no model are still drawn as a small bundle.
- **Not there yet**: weather; trees do not give fruit
  into a container; the story check plays the chain up to the first cooked meal and no further; the
  Coast's `Castaway` and the Bridge's `CastawayFollow` are names the content sheet has no record for, and are
  not placed; an item that has no model of its own has a tile of letters instead of a picture.

`tools/story-check.mjs` checks the generator, the start, the first eleven objectives played through the
player's commands, the search grid and that every record a terrain grows has something to draw;
`tools/render-check.mjs` opens the Archipelago played in the page.

### The objectives (the story)

What the original tells as a story while playing is its objective panel: one sentence at a time, with an icon,
from the chain a map lists in its sheet (`objectives` of `maps.dl`: 70 on the Archipelago, 5 on the Bridge, 1
on the Battle Island, plus one "a wave is on" objective each). `src/sim/objectives.js` is the original's
`ObjectiveManager`: the current objective is the first of the chain that is not complete; a deed of the player
(picked, crafted, killed, healed, linked, a wave started or won — the original's own event numbers, sent from
the same places in the tasks) completes it when the kind and the record match; an objective that asks to pick
what the player already carries is complete at once; while a wave is on, the wave objective is shown instead.
The panel (`src/hud.js`) shows the icon and the sentence, and what the original's pointer points at — the
nearest thing to pick, kill, heal or craft at, or the craft button, or the backpack — is marked by a gold arrow
in the world or an outline on the button.

The sentences (`src/objective-text.js`) are the remake's own wording, in Chinese. The translations file of the
original also holds an opening text and a story per level (`intro.Story`, `level.<name>.Story`); nothing in
the 4.0.3 code loads them, so they are not shown here either.

What is complete is saved with the game (see "Saved games"); a new battle starts its chain again.

### Saved games

A game goes on after a refresh, the story and a battle alike. `src/saves.js` keeps one game per map in the browser's
storage, as a `.dl` sheet, with the engine's save module (`@holtjs/stage/save`: the header, the checksum, the copy of the
sheet before); `src/sim/save.js` is what goes into it. It is written every 200 seconds of play and when the page is hidden
or left, as the original does. In the menu the Story dialog then offers「继续游戏」and「重新开始」, and a battle always starts
anew. A page opened with `seed`, `from` or `capture` (the tools) reads and writes none. What is kept, and how that differs from
the original: `docs/original-behaviour.md` §7j.

`tools/save-check.mjs` takes a battle and a story game through the sheet and back in Node, then refreshes the page.

### The main menu

With no query the page opens on the main menu (`src/menu.js` reads it, `src/menu-screen.js` shows it). The
original (4.0.3, `MainMenuScreen`) has no list of buttons and no level select: it shows a corner of the Coast
map with a camp on it — `game.dl`'s `menu` places 21 things there — and writes a label over four of them; a tap
on one opens its dialog. The remake does the same, from the same sheet:

- **the player** (the original writes the player's name over it and opens the character editor): a dialog that
  says the editor is not remade;
- **Play Survival** over the stone house (`StartLevelDialog`: the level `menu.world` names, Archipelago, in
  Story mode): the description and a start button that opens that map, played;
- **Quick Battle** over the active portal (`StartBattleDialog`: the levels whose mode is Battle, shuffled, the
  first one): starts the battle island;
- **Join Game** over the raft (`HostsDialog`): a dialog that says multiplayer is not remade.

A battle has a "主菜单" button (and one on its end card) that comes back. The menu starts a game by opening the
page with that game's query, so every game also has an address of its own.

Read from the bytecode: the scene's camera follows the `player` thing with the sheet's `cameraX`/`cameraY` as
its offset, at zoom 0.6 while the labels show; a label stands `h` tiles over its thing; `levels` lists three
levels (BattleIsland in Battle mode, Archipelago and Coast in Story mode), the Story levels open one after the
other as the one before is completed; Coast is in that list but nothing in the 4.0.3 menu opens it, and Bridge
is not in the list at all. Not remade: the scene's time of day (`time` 1200) and weather, the three other
players' labels (they show the hosts found on the local network), and that the camera moves closer when the menu's interface is hidden. The way the
sheet's `rotation` turns a figure (0° faces +x, 90° +y) is inferred from the scene — with it the four players
face the fire between them — not read. The house, the active portal, the apple tree, the skull, the bones and
the raft are new models; the original's package has no sprite named for the raft, so that one follows nothing.

The engine is not bundled into the page. `node build.mjs` leaves `@holtjs/stage` and `@holtjs/stage/*` external
and writes an import map that sends them to `/stage/assets/*.js` — the ESM modules the site's build copies out
of the installed engine (`scripts/build-demos.mjs` at the repository root). The page therefore runs whatever
engine version the site serves, and no engine version is pinned in it (artin, 2026-12-09: always the latest).
The tools serve the page the same way: `tools/serve.mjs` answers `/stage/assets/` from the engine Node
resolves here.

The page is published like nightfall: `node build.mjs --publish` copies the built page to
`public/showcase/tomb-defenders-remake/index.html`, which the site serves at
https://holt.js.org/showcase/tomb-defenders-remake/ (artin, 2026-12-09).

```
npm install
node build.mjs            # bundles src/ and the sheets into dist/index.html
node build.mjs --publish  # …and copies it to public/showcase/tomb-defenders-remake/index.html for the site
npm run check             # reads every map, checks the figure and the simulation (Node), then renders every map in headless Chromium
node tools/record.mjs --map battle_island --seconds 16 --seed 3 --from 57 --out clip.mp4   # frames → ffmpeg
node tools/record.mjs --screen menu --seconds 10 --out menu.mp4   # the menu, its dialogs, and the battle it starts
```

The page is served, not opened from a file (`tools/serve.mjs`). With no query it is the main menu; `?map=<key>`
opens a map directly (the keys are the ones in `data/maps.dl`). On a Battle map `?seed=<n>` picks the simulation's seed and `?from=<seconds>`
starts a clip that many seconds into the battle (the first enemies need about twenty seconds to reach the
fort); `?sim=0` shows the patrol instead. `?capture=1` turns the loop off so the tools can drive frames. The
render and menu checks need a Chromium (`CHROME_BIN`, else the newest one Playwright installed) and
`playwright-core`; the clip also needs ffmpeg
(`FFMPEG`).

The engine chooses what draws: WebGPU, else WebGL2, else software (`?gpu=webgl2` asks for one);
`tools/webgl-check.mjs` compares the two pictures.

On a phone (`src/phone.js`) the menu offers to put the game on the home screen, where it opens over the whole screen and
across; held upright, the game waits; the frame is 540 high in the screen's own shape. `tools/phone-check.mjs` checks it.

## The name

artin chose to keep the original's name. "Krafteers: Tomb Defenders" is the name of the original game and belongs
to its developer; this project is not affiliated with or endorsed by them.

## Multiplayer

The original has multiplayer (host, join, chat commands). The interface will be defined after the original's,
and the server side will run on holt's server (artin).
