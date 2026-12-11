# Krafteers 4.0.3 — formulas and constants that live in the code

Everything is read from `classes.dex` with `tools/re/kd.py` (annotated disassembly). Evidence is
`SourceFile.java · Lclass;->method(sig) · 0xOFFSET: instruction`; offsets are code units inside the method.
Data examples come from the original's `assets/data/dna.dat` and `maps/*.xml`, which are the sheets in `data/`.

**Reading notes**
- `kd.py` labels the receiver `(this=vN)`: the **first** parameter register `v(registers − ins)`
  (e.g. `E(F,F,F,F)Z`, `registers=13 ins=5` → `this = v8`). It printed the last one until 2026-12-09; a header that
  says `this=v<last>` was written by the old tool, and the body is to be read with `this` = the first.
- `kd.py` used to mislabel `const-wide/high16` (the literal shifted left by 16 instead of 32, so `0.75` printed as
  `3.47e-310`); fixed. The only game formula with such a constant is `Entity.M()` (× 0.75, §3).
- Dna masks: XML attribute `group` → `Lo7/e;->M:I` (what the thing **counts as** / is targeted as) and XML attribute
  `modify` → `Lo7/e;->N:I` (what it **acts on**). `DnaCompiler.java · Lcom/krafteers/core/compiler/DnaCompiler;->t(Ljava/io/File;)V · 0x0187–0x018d` (`group`→M), `0x01d3–0x01d9` (`modify`→N).
  `stash` is a *container* flag (`Lo7/c;->c:Z`, `0x01cb–0x01d1`). `dna-dump.py` writes the two as `group` and `modify`.
- `MathUtils`: `f(n)` = `nextInt(n+1)` (0..n), `g(a,b)` = `a + nextInt(b−a+1)` (inclusive), `e(a,b)` = `a + nextFloat()·(b−a)`,
  `d(x)` = `nextFloat()·x`, `i(f)` = `floor(f+0.5)`, `c()` = `nextFloat()`, `h()` = `nextBoolean()`.
  `MathUtils.java · Ll8/a;->f(I)I · 0x0000–0x0008`, `->g(I,I)I · 0x0000–0x000a`, `->e(F,F)F · 0x0000–0x0009`,
  `->d(F)F · 0x0000–0x0007`, `->i(F)I · 0x0000–0x000a`, `->h()Z · 0x0000–0x0006`.
- `Range`: `a` = start, `b` = end; `a(t) = a + (b−a)·t`; `b(t) = a + trunc((b−a)·t)` on the integer values;
  `c()` = `a + trunc((b−a)·rand())` as a byte, `d()` = `a + (b−a)·rand()`, `e()` = `a + trunc((b−a)·rand())`.
  `Range.java · La9/d;->a(F)F · 0x0000–0x0015`, `->b(F)I · 0x0000–0x0017`, `->c()B`, `->d()F`, `->e()I`.
- Bit enums: Group `PLAYER 1, MEAT 2, VEGETABLE 4, WOOD 8, ROCK 16, WATER 32, CARNIVORE 64, HERBIVORE 128, FLESH 256,
  METAL 512, LEADER 1024, HOME 2048, STRUCTURE 4096, ENEMY 8192, FISH 16384, FOOD 32768, POWER 65536, PORTAL 131072,
  TARGET 262144, VEGETATION 524288, TRAP 1048576, WAVE 2097152, TEAM 4194304, SPAWN 8388608, BIRD 16777216`
  (`Group.java · Lg8/g;->b(Ljava/lang/String;)I · 0x000d–0x0131`; `Group.a(a,b)` = `(a & b) != 0`, `->a(I,I)Z · 0x0000–0x0006`).
  Surface `water 1, land 2, sand 4, sea 8, ground 16 (built floor), field 32` (`Surface.java · Lg8/j;->b(Ljava/lang/String;)I · 0x0000–0x0040`).
  Action `craft 1, pick 2, switch 4, view 8, rotate 16, consume 32, label 64, drag 128, apply 256, link 512, guard 1024,
  enter 2048, mount 4096` (`Action.java · Lg8/a;->b(Ljava/lang/String;)I · 0x000d–0x009c`; `Action.a(a,b)` = all bits of b).
  GameState `winning 1, losing 2` (`GameState.java · Lg8/f;->c(Ljava/lang/String;)B · 0x000d–0x0022`; `a(B)` = both bits, `b(I,I)` = any bit).
  GameMode `Story 1, TowerDefense 2, Sandbox 3, Survival 4, TeamArena 5, Arena 6, Battle 7` (`GameMode.java · Lg8/e;->b(Ljava/lang/String;)B · 0x0000–0x0046`).
  Targeting `closest 0, best 1`; pathfindMode `closest 0, smart 1` (`Intelligence.java · Lo7/k;->a(Ljava/lang/String;)B · 0x0000–0x0014`, `->b(Ljava/lang/String;)B`).
  A Group filter `Lo7/j` = `{a: include mask, b: exclude mask, c: include dna ids, d: exclude dna ids}`; `a()` = non-empty,
  `b(entity)` = not excluded ∧ (include mask ∧ entity.group, or entity dna in include ids).
  `GroupBehavior.java · Lo7/j;->a()Z · 0x0000–0x0016`, `->b(Lp7/b;)Z · 0x0000–0x003c`.

**How this was checked**
- Every number on a line that cites a method was matched against the constants (int, float, double, instruction
  literals) of those methods: `python3 -I tools/re/const-audit.py <pkg>/classes.dex docs/original-behaviour.md`;
  with `--near` the lines that cite nothing are matched against the nearest citations above and below. What the
  audit cannot match is a value read from the data, a derived one, or prose. The one number that failed and was
  wrong is the speed multiplier (0.25 → 0.75).
- Read in full, instruction by instruction, a second time: `World.r`, `WorldState.m` / `h` / `r`, `Entities.s`,
  `Entities.r`, `Entity.M`, `Entity.G0`, `Entity.H0`, `Entity.o0`, `Entity.O`, `Entity.E`, `Entity.K`, `Entity.C`,
  `Wave.c`, `Range.*`, `Action.b`, `GameState.c`, `WaveGenerator.d`, `ModifyTask.f`, and the constants of `Entity.i0`,
  `Entity.Y`, `DayColor.<clinit>`, `Environment.c`, `DnaCounter.f`, `Physics`, `GameCamera`. That reading found the
  slow-down rule in §5 and the selection rule in §3.
- Read a third time on 2026-12-09, for the simulation core: `Entities.s`, `Entity.l1` / `p0` / `O` / `k0` / `q0` / `l0` /
  `i0` / `Y` / `G0` / `H0` / `o0` / `C` / `L`, `ModifyTask.e` / `b` / `f` / `g` / `d`, `ReachTask.b`, `PathFinder` and
  `Path`, `Entities.q` / `r` / `p` / `l`. That reading corrected the slow-down rule (§3, §5), the choice of pathfinder
  and the meaning of `pathfindRange` (§3), the blocker condition, the target of `e0` and the per-frame projectile
  hit (§4).
- The values quoted from the data were compared with `data/content.dl` and `data/maps.dl`.
- The rest is the first reading, with the offsets it was taken from: check a line against the bytecode before
  building on it.

---

## 0. Tick structure (everything below depends on it)

- Server loop (`Game.java · Lh8/a;->run()V`): `delta` = real elapsed seconds since the previous iteration
  (`(nanoTime − last)/1e9`, uncapped) `0x0012–0x001c`; **paused** → no world update, `Thread.sleep(1000)` ms
  `0x001d–0x002c`; drain the task queue `0x002d–0x0040`; if there is ≥ 1 connected session `world.r(delta)`,
  else nothing (`world.s()`) `0x004d–0x0072`; autosave when `o > Lh8/c.h` (= **200 s**) `0x0059–0x006f`
  (`GameManager.java · Lr6/f;-><init>()V · 0x0015–0x0017`); `Thread.sleep(Lh8/c.m)` = **16 ms** per iteration
  `0x009e–0x00a0` (`S.java · Lh8/c;-><clinit>()V · 0x001c–0x001e`, `const-wide/16 v0, #16`).
- `World.r(delta)` order — `World.java · Lq8/c;->r(F)V · 0x0000–0x0064`:
  save-if-dirty (`n > 0 → c()`) → `SessionManager.b()` → `Entities.s(delta)` → `SessionManager.h()` →
  sleep-skip (`0x0014–0x002d`) → weather `u(delta)` → **1-second world tick** `i += delta; if (i > 1.0) { i = 0;
  state.m(); t(); i(); SessionManager.c(15, state) }` (`0x0032–0x004f`) → **every 3 s** `o += delta; if (o > 3.0)
  { o = 0; World.o(entities.j) }` (`0x0050–0x0061`).
- The 3-second block is **ground regeneration**, not terrain meshing: pick a random cell `(randint(0,size−1),
  randint(0,size−1))`; skip if the path node's DNA `density > 75` or its `surface` has the `ground` bit (16); take the
  terrain DNA of that cell; if it has `generate`, spawn one random DNA of `generate.dnas` there if
  `DnaCounter.f(size, dna)` allows. `World.java · Lq8/c;->o(Lk8/b;)V · 0x0000–0x005e`.
  (The eleven terrain generators have `generate.interval 10`; the 3-second block ignores that interval.)
- **A new world** — `World.java · Lq8/c;->f()V` ("Generating new world of size"), with
  `WorldEntityGenerator.java · Lq8/e;`:
  1. `generator.a(0, 3, …)` (0x0040–0x004a): **three passes** over every cell, the cells shuffled before each
     (`Collections.shuffle` with a `Random` seeded from `nanoTime`). For a cell (`Lq8/e;->a · 0x0026–0x0059`): skip
     when the path node's DNA has `density > 75`; else `World.d(x, y, terrainDna, 0, counter)`.
  2. `World.d` (`Lq8/c;->d · 0x0000–0x003e`): when the terrain DNA has `generate` (`l0`), one DNA of its list at
     `randint(0, n−1)` goes to `World.g`; otherwise, on kind 0 only, a terrain with the second list `k0` is noted
     for `World.b` (of the shipped terrains only `forest` has one, and it has `generate` too, so none is noted).
  3. `World.g(dna, x, y, kind, counter)` (`0x0000–0x0026`): kind 0 refuses a DNA whose `speed` (`K`) is above 0,
     kind 1 one whose `speed` is 0; then `counter.f(size, dna)` — the generator's **own** `DnaCounter`, the
     population cap of §2 — must allow it; `counter.b(dnaId)`; `World.a(dna, x, y)`. Nothing asks whether the cell
     is free.
  4. `World.a` (`Lq8/c;->a(Lo7/e;, F, F) · 0x0000–0x00e3`): the entity; a random phase `f(59)`; a DNA with
     `starve` starts with health and stamina in `[max/2, max]`; one random item of its list `B0` (read as `createWith`) is put
     on it; **and one random DNA of its own `generate` list is put into it** (a tree starts with a fruit).
  5. `World.b()` (the noted `k0` cells), then **"Evolving the static world 1000 times"** (0x005c–0x0084):
     `Entities.s(delta)` once, then `Entities.m()` a thousand times — each call evolves (`Entity.W`) the entities
     whose phase is the minute counter and steps it (`Entities.java · Lk8/c;->m()V · 0x0034–0x0078`, wrapping at
     59 to −1): every entity sixteen or seventeen times.
  6. `generator.a(1, 2, …)` (0x00a1–0x00a9): **two passes** for what moves.
  7. The map's own `add` list (0x00b4–0x0172: `chance`, `health` and `stamina` as fractions of the maxima when
     ≥ 0, `createWith`), then `k()` (the first wave) and a save.
- `Entities.s(delta)` — `Entities.java · Lk8/c;->s(F)V`:
  - `e += delta; if (e > 1.0) { e = 0; g++ }` (1-second counter) `0x0000–0x0013`; `f++` every tick (frame counter) `0x0015–0x0019`.
  - both wrap: `if (x >= 59) x = −1` → they cycle `−1, 0 … 58` (60 values) `0x012d–0x013a`.
  - every entity has a fixed random phase `z ∈ [0, 58]`, set when its DNA is set: `Entity.java · Lk8/d;->Z0(Lt7/d;)V · 0x0010–0x0017` (`f(58)`).
  - **per-frame block** for "live" entities only: `SessionManager.m(e)` = `dna.visibility == 1`, or a connected
    player (`Entity.Q()` = `B != null && C`), or any session player's `Entity.A(e)` (owner / in a container / within
    `range²` of that player). For them `Entity.l1(delta)` runs **every tick**.
    `SessionManager.java · Lm8/b;->m(Lk8/d;)Z · 0x0000–0x0024`; `Entity.java · Lk8/d;->z0()Z · 0x0000–0x000b`,
    `->Q()Z · 0x0000–0x0007`, `->A(Lk8/d;)Z · 0x0000–0x0064`; `Entities.java · Lk8/c;->s(F)V · 0x007e–0x008b`.
  - **minute block**: when `e == 0` (the tick right after the 1-second reset) **and** `z == g` → `Entity.W()`,
    `DeployBehavior.d`, `SensorBehavior.a`. `g` cycles through 60 values and `z` is fixed → `W()` runs
    **once per 60 seconds per entity**. `Entities.java · Lk8/c;->s(F)V · 0x008c–0x00a4`.
    Consequence: `expire`, `interval`, `generate.interval`, `morph.delay`, `deploy.interval` are in **minutes**.
  - **slow block** (~1 s): same entities, when `z == f` → `SensorBehavior.b`, `Entity.i0()` (AI), `Entity.q0()`
    (reach), `Entity.o0()` (vitals). `Entities.java · Lk8/c;->s(F)V · 0x00aa–0x00c1`.
  - behaviours: `GameBehavior.c(world, delta)` at the start (`0x0020–0x0025`), `a(world, entity)` per entity (`0x00c2–0x00c8`),
    `b(world, delta)` at the end (`0x0121–0x0127`).
- World generation: `Entities.s(1.0)` once, then `Entities.m()` **1000 times** ("Evolving the static world 1000 times"),
  then the map `add` list, then `World.k()`. `Entities.m()` is the same minute block (`z == g → W()`).
  Every entity's age `y` therefore starts at `randint(0,59)` + 16 or 17.
  `World.java · Lq8/c;->f()V · 0x0050–0x0084`, `0x0174`; `Entities.java · Lk8/c;->m()V · 0x0034–0x0078`;
  `World.java · Lq8/c;->a(Lo7/e;, F, F)Lk8/d; · 0x0012–0x0018`.
- `Entity.l1(delta)` (per frame, live entities) — `Entity.java · Lk8/d;->l1(F)V`:
  dead → `n0()` (credit killer) then `m0(false)` (drops, respawn or remove) `0x0034–0x0058`; `Z −= delta` `0x0059–0x0061`;
  if casting → `k0(delta)`, else if `speed > 0` → `p0(delta)` `0x0062–0x0070`; `j0`, `r0`, `l0` `0x0071–0x0077`;
  AI timer `if (F > 0) F −= delta` `0x007a–0x0082`; `health <= 0 && !G → G = true; P0(14, id, true)` (death event) `0x009c–0x00b3`.

---

## 1. Time

- **World time unit = seconds; a day = 1440 units.** `totalTime` (`WorldState.b`, float seconds); time of day =
  `ceil(totalTime) mod 1440`; clock hours = that / 60, minutes = that mod 60, printed `"%d:%02d"`.
  `WorldState.java · Lu7/b;->h()I · 0x0000–0x000a` (`rem-int/lit16 v0, v0, #1440`), `->e()I · 0x0000–0x0006`,
  `->g()I · 0x0000–0x0006`, `->i()Ljava/lang/String; · 0x001f–0x0025`. Day number = `ceil(t/1440)`: `->d()I · 0x0000–0x000b`;
  `floor(t/1440)+1`: `->a(F)I · 0x0000–0x000b`.
- **Advance:** once per real second `totalTime += timeScale`; `timeScale` (`WorldState.a`) defaults to 1.0 and is only
  ever written to 1.0 → **no speed-up**. `WorldState.java · Lu7/b;->m()V · 0x0000–0x0007`, `-><init>()V · 0x0003–0x0005`;
  `World.java · Lq8/c;->f()V · 0x0028–0x002c`. So 1 game second = 1 real second, a full day = **24 real minutes**,
  one HUD "hour" = 60 real seconds. Pause only stops the server loop (above).
- **`startTime`** (`WorldConfig.c`, a `Range`, default **360** = 06:00): text `"a"` or `"a b"` → `Range(a,a)` / `Range(a,b)`
  (split on a space). A new world sets `totalTime = startTime.a(random)`.
  `WorldConfig.java · Lq8/d;-><init>(Ljava/lang/String;)V · 0x000a–0x0015`, `->b(Ln1/b0$a;, F)La9/d; · 0x0014–0x0046`;
  `World.java · Lq8/c;->f()V · 0x0018–0x0026`.
- **Sleep / time skip (the only "speed-up")**: for every entity with `Entity.Q()` (player state present and flag `C`)
  whose `LinkState.h()` is true (`p > 0 && o == 4`, i.e. entered a structure) take `max(forwardTime)` where
  `forwardTime` = `Lo7/e;->H0:S` of the linked structure (`StoneHouse` 360 = 06:00; `Entity.d0()`). If **all** such
  entities are asleep and the max > 0 and `World.t == 1.0` → `World.t = WorldState.b(max)` =
  `floor((totalTime+1440)/1440)·1440 + max` (that time of day on the **next** day). Otherwise `World.t = 1.0`.
  `Entities.java · Lk8/c;->s(F)V · 0x00d2–0x0120`; `WorldState.java · Lu7/b;->b(I)F · 0x0000–0x0014`;
  `LinkState.java · Lt7/h;->h()Z · 0x0000–0x000b`; `Entity.java · Lk8/d;->d0()S · 0x0000–0x001d`.
  `World.r` then jumps **instantly**: `totalTime = World.t; nextWaveTime = World.t + (nextWaveTime − totalTime); world.i = 1.0`
  (so the 1-second tick fires at once). `World.java · Lq8/c;->r(F)V · 0x0014–0x002d`.
- **Phase boundaries** (`h = timeOfDay / 360`, one unit = 6 clock hours = 360 s):
  - `h < 0.8` → **NIGHT** (00:00–04:48); `0.8 ≤ h < 3.0` → **DAY** (04:48–18:00); `h ≥ 3.0` → **NIGHT** (18:00–24:00).
    `Environment.java · Lr6/c;->c(F, Lu7/b;, Lp6/a;, Lr6/g;)V · 0x0034–0x0036` (`div-float … #360`), `0x004b–0x00a0`
    (0.8 → NIGHT; 1.0, 2.0, 3.0 → DAY; 3.2 and above → NIGHT). Night = 648 s (10 h 48 min), day = 792 s (13 h 12 min).
  - ambient-colour ramps: 0.8→1.0 (04:48–06:00) and 3.0→3.2 (18:00–19:12): `DayColor.java · Lk7/a;->b(Lb1/b;, F)V · 0x0003–0x0050`.
  - these keys only select the effect emitters (`<environment><fx on="Day|Night|Wave|Rain|Storm|Snow|Blizzard">`) from
    `game.xml` lines 57–95; there is no dawn/dusk emitter. `GameContext.java · Lr6/e;->f()Lr6/c; · 0x0000–0x0050`.
  - "WAVE" replaces day/night while a wave is active (`WorldState.p()`): `Environment.java · Lr6/c;->c(...) · 0x0037–0x004a`.
- **Ambient colour by hour** — `DayColor.b(color, timeOfDay)` writes the RGBA ambient colour (linear interpolation
  between 6 key colours; `Color` fields `a,b,c,d` = r,g,b,a). `DayColor.java · Lk7/a;-><clinit>()V · 0x0000–0x0067`
  (a `0x0000–0x000c`, b `0x000e–0x0019`, c `0x001b–0x002c`, d `0x002e–0x0038`, e `0x003a–0x004a`, f `0x004c–0x0054`, h `0x0062–0x0067`),
  interpolation `DayColor.java · Lk7/a;->b(Lb1/b;, F)V · 0x0051–0x0076`:

  | key | r, g, b, a | segment |
  |---|---|---|
  | a | 0, 0, 0.01, 0.05 | `h<0.8`: lerp(a→b, h·1.25) |
  | b | 0, 0, 0.005, 0.025 | `0.8≤h<1.0`: lerp(b→c, (h−0.8)·5) |
  | c | 0.4, 0.071, 0.2, 0.9 | `1.0≤h<2.0`: lerp(c→d, h−1) |
  | d | 0.1, 0.1, 0.1, 1.0 | `2.0≤h<3.0`: lerp(d→e, h−2) |
  | e | 0.25, 0.126, 0.3, 0.8 | `3.0≤h<3.2`: lerp(e→f, (h−3)·5) |
  | f | 0.3, 0.1, 0.15, 0.2 | `h≥3.2`: lerp(f→a, (h−3.2)·1.25) |

  Key `g` (0, 0.3, 0.6, 0.5) is never read. Applied as `u_ambientColor`: `LightMap.java · La7/b;->e(Lr6/c;)V · 0x0000–0x0004`,
  `EntityRenderer.java · Lc7/b;->r(Lr6/d;, Lr6/c;)V · 0x008c–0x009a`.
- **Light map** (`LightMap.java · La7/b;->e(Lr6/c;)V · 0x0000–0x0039`): `a = DayColor.b(env.f)`; if `env.d > 0` the
  "clear" colour `b` becomes `(1, 1−d, 1−d)` and `a` is lerped toward key `h` by `d` (`DayColor.a`, `0x0007–0x0021`);
  `a.alpha += env.h`, clamped to 1 (`0x002a–0x0037`).
- **What lights the map** (`GameScene.java · Lr6/g;->N(F)V · 0x00bd–0x00ea`, `Entity.java · Lp6/a;->z()Z`): everything in
  view whose record has `light`, at most 64 (`LightMap.java · La7/b;-><init>()V · 0x0013`); what is worn or held
  lights where its holder is, what is in a bag or has entered a structure does not. Each is drawn into a black target
  with `data/terrain/light.png` as a square `radius` cells wide (so it reaches `radius / 2`), tinted with the record's
  colour and blended `SRC_ALPHA, ONE` (`LightRenderer.java · Lc7/e;->i(...) · 0x0022–0x004e`, `-><init>()V · 0x003b`).
  A particle with `light` gives one `light² / 4` cells wide in its colour of the moment
  (`LightMap.java · La7/b;->a(...) · 0x000e–0x0012`, `ParticleController.java · Li7/b;->c(...) · 0x0029–0x0035`).
- **Desaturation** (`Environment.c`, uniform `u_desaturation`), `c += (target − c)·delta·0.25`
  (`Environment.java · Lr6/c;->c(...) · 0x0157–0x015f`):
  - `target = 0.2` while a wave is active, `0.9` when `WorldState.f == 2`, else `0` (`0x00e6–0x00fb`);
  - `hum = min(100, state.humidity + groundDna.humidity)` of the terrain cell under the camera; if `hum > 0` →
    `target = hum/100·0.8` (`0x00cb–0x0102`);
  - weather emitters: `hum > 20` → SNOW if the cell's `temperature < 0` else RAIN; `hum > 50` → BLIZZARD / STORM (`0x0103–0x0143`).
  - `WorldState.humidity` is a slow random walk: `h += delta·0.005; i = clamp((noise(h,h) + 0.1)·2·100, 0, 100)`.
    `World.java · Lq8/c;->u(F)V · 0x0000–0x0024`.
- **Red vignette pulse** (`Environment.d`): while `player.health/maxHealth < g0` **or** `player.stamina/maxStamina < g0`
  (`Lp6/a;->K()`, `->a0()`), `b += delta; d = 0.5 + 0.5·sin(b·π)`; otherwise `d −= delta·0.5` down to 0.
  `Environment.java · Lr6/c;->c(...) · 0x0161–0x01a0`. The threshold `Lp6/a;->g0:F` is **never assigned anywhere**
  (only read at `Environment.java · Lr6/c;->c(...) · 0x016b`, `0x0177` and `WarningPanel.java · Lz6/d;->y(F)V · 0x0021`),
  so it is 0.0 and the pulse and the "LowHealth" warning never trigger.
- `Environment.e` is a smoothed copy of `totalTime` (`e += (b − e)·delta·10`, or `e = b` when `e == 0`);
  `Environment.f = ceil(e) mod 1440` is the value fed to `DayColor`. `Environment.java · Lr6/c;->c(...) · 0x0014–0x0032`.
  `Environment.g += delta` is a free-running clock for the water shader (`u_time = g·0.2`):
  `Environment.java · Lr6/c;->c(...) · 0x0000–0x0003`, `WaterRenderer.java · Lc7/i;->i(Lb1/a;, Lr6/c;, La7/b;)V · 0x0025–0x002d`.
  `Environment.h = max(0, Ld6/a.H − delta)` is a screen-fade timer (`0x0005–0x0013`).

---

## 2. Waves

### Configuration (`WorldConfig.java · Lq8/d;-><init>(Ljava/lang/String;)V`)

| map element | field | default when the element is missing | per-attribute default | code |
|---|---|---|---|---|
| `mode` | `h:B` | `Story` (1) | — | 0x00b1–0x00bd |
| `levels` start/end | `d` (bytes) | 0 / 100 | 0 / 0 | 0x0017–0x002b, 0x00bf–0x00dc |
| — | `o:B` = levels.start, `p:B` = levels.end; Battle: `o = d.c()` (random), `p = o + 1` | | | 0x00de–0x0104 |
| `firstWaveCountdown` | `e:F` | 0 | 0 | 0x002d–0x0032, 0x0104–0x010a |
| `waveCountdown` start/end | `f` (floats) | **0 / 0** | 0 / 0 | 0x0034–0x0039, 0x010c–0x0129 |
| `enemyLevel` start/end | `i` (ints) | 0 / 100 | 0 / 100 | 0x003e–0x0047, 0x012b–0x0148 |
| `difficulty` start/end | `j` (floats) | **0 / 0** | 1.0 / 1.0 | 0x0049–0x004e, 0x014a–0x0169 |
| `minions` start/end | `k` (ints) | **0 / 0** | 1 / 10 | 0x0050–0x0055, 0x016b–0x018a |
| `startPosition` x/y | `b:Ll8/b;` | null | 0 | 0x018c–0x01ae |
| `startWith` | `g:[S` | null | — | 0x01b0–0x01c5 |
| `startTime` | `c` | 360 | — | 0x000a–0x0015, 0x01c5–0x01cf |
| `add` (list) | `l` | empty | — | 0x01d1–0x01f1 |
| `excludeDnas` | `n:[Lo7/e;` | empty | — | 0x01f2–0x0205 |
| `objective` (list) | `m` | empty | — | 0x0205–0x0225 |

`WorldConfig.a(dna)` = false when the dna id is in `excludeDnas`: `WorldConfig.java · Lq8/d;->a(Lo7/e;)Z · 0x0000–0x0014`.

### Building a wave

- Candidate pool = every DNA whose **`group` (M)** has the WAVE bit (2097152) (or `group == 0` only when the mask is 0);
  cached per generator. `WaveGenerator.java · Lp8/b;->c()Ljava/util/List; · 0x0004–0x000c` →
  `DnaMap.java · Ly7/b;->b(I)Ljava/util/List; · 0x000f–0x002e`. **`excludeDnas` is not applied here** — it is only
  consulted by `Entities.l(dna)` (scatter spawns `Entity.e1`, timed morphs `Entity.W`, deploys, extraction):
  `Entities.java · Lk8/c;->l(Lo7/e;)Z · 0x0000–0x001c`.
- **Leaders** = pool with the LEADER bit (1024) in `group` and `level ≤ waveLevel`; **troopers** = the rest with
  `level ≤ waveLevel` (a DNA with `level ≤ 0` always qualifies). `WaveGenerator.java · Lp8/b;->d(I)Ljava/util/ArrayList; · 0x0019–0x003a`,
  `->e(I)Ljava/util/ArrayList; · 0x0019–0x003a`. Leaders are sorted **ascending by level** (`Lp8/b$a;`, `Lp8/b$b;`); troopers are not sorted.
- Story / TowerDefense (`WaveGenerator.a(waveIndex, config)`), `WaveGenerator.java · Lp8/b;->a(I, Lq8/d;)Lp8/a;`:
  - `waveLevel = min(enemyLevel.start + waveIndex, enemyLevel.end)` — 0x0000–0x0018
  - `t = min(1, waveIndex / (levels.end > 0 ? levels.end : 50))` — 0x0019–0x0028
  - `difficulty = difficulty.a(t)` (linear in the wave index) → `new Wave(difficulty)` — 0x0029–0x0033
  - both lists empty → log "Wave error: no enemies found for level", empty wave — 0x0092–0x00b4
  - **no leaders**: shuffle troopers, then `minions.b(t)` troopers `troopers[i % size]` — 0x00b5–0x00d9
  - otherwise per leader in level order: shuffle troopers, `minions.b(t)` troopers, **3 empty slots**, the leader,
    **10 empty slots** if it is not the last leader — 0x00da–0x011c (`Wave.b(3)`/`Wave.b(10)` append entries with
    `dna == null`, `Wave.java · Lp8/a;->b(I)V · 0x0000–0x0011`).
- Battle mode (`WaveGenerator.b(config)`): `waveLevel = config.o`, `difficulty = difficulty.d()` (random in range),
  `minions = minions.e()` (random in range); same composition. `WaveGenerator.java · Lp8/b;->b(Lq8/d;)Lp8/a; · 0x0000–0x00dd`.
- `World.h()` picks the generator: mode 7 → `b(config)`, else `a(state.d, config)` with `state.d` = wave index.
  `World.java · Lq8/c;->h()Lp8/a; · 0x0000–0x0018`.

### Timing, spawning, ending

- First wave: at world creation `nextWaveTime c = totalTime + firstWaveCountdown`, `waveIndex = levels.start`.
  `World.java · Lq8/c;->k()V · 0x0000–0x000f`. `firstWaveCountdown` is in **seconds**; maps without it (0) start wave 1 immediately.
- `World.t()` runs on the 1-second tick, `World.java · Lq8/c;->t()V`:
  - no waves at all when `levels.end == 0` — 0x0000–0x0006
  - no current wave: if `state.p()` (bit 0 of `WorldState.e`, "wave active") create it now; else if `c − b > 0` set the
    armed flag `World.s = true` and wait; else if armed create it — 0x0007–0x0035
  - while the wave has entries left (`Wave.e()` = `lastIndex < size`): `wave.c(state.l())`, `state.l() = b − c` (seconds
    since the wave was due) — 0x0038–0x004b, `WorldState.java · Lu7/b;->l()F · 0x0000–0x0006`
  - end: no entries left **and** `state.p()` → drop the wave, broadcast objective event **21** when `waveIndex <= 0`
    else **30** (`SessionManager.c(22, Act(−1, 21|30, 0))`), queue event 30 to every session (`SessionManager.e(30)`),
    `waveIndex++` (`state.q()`), then `WorldState.r(config)` — 0x004c–0x008a
  - next wave: `c = b + waveCountdown.a(min(1, waveIndex / levels.end))`, **only if** `waveCountdown.end > 0`,
    `levels.end > 0` and the interpolated value > 0. With the default (0,0) **no further wave is ever scheduled**.
    `WorldState.java · Lu7/b;->r(Lq8/d;)V · 0x0000–0x0030`.
- `state.p()` is maintained by the behaviours: `TowerDefenseBehavior.c` sets bit 0 while `world.r != null && wave.e()`
  and clears it otherwise (and zeroes `WorldState.f`); `TowerDefenseBehavior.a` sets it for every entity whose
  `LifeState.s` has bit 64 (every wave / deploy / map-`add deployed="true"` spawn).
  `TowerDefenseBehavior.java · Li8/h;->c(Lq8/c;, F)V · 0x0000–0x0022`, `->a(Lq8/c;, Lk8/d;)V · 0x0000–0x001b`,
  `Entity.java · Lk8/d;->A0()Z · 0x0000–0x000c`.
- **Spawn cadence: one list entry per second.** `Wave.c(time)`: `index = floor(time)`; nothing if `index` equals the
  last index or is past the end; a `null` entry (delay slot) only advances the index; a spawner is popped from the
  shuffled spawner list on **every** call (even when nothing spawns).
  `Wave.java · Lp8/a;->c(F)Z · 0x0000–0x005b`, `->f()Lk8/d; · 0x0000–0x002d`, filter `Wave.java · Lp8/a$a;->b(Lk8/d;)Z`.
  HUD countdown = `max(c − b, 0)` printed `m:ss`: `WorldState.java · Lu7/b;->k()Ljava/lang/String; · 0x0000–0x002f`.
- **Spawn position**: a spawner = any live entity whose DNA has `waveSpawner`; the list is queried once, shuffled, one
  spawner removed per spawn (re-queried when exhausted); position = spawner cell + `randint(−1, 1)` on x and on y.
  `Wave.java · Lp8/a;->f()Lk8/d; · 0x0000–0x002d`, `->g(Lo7/e;, F, F, F)V · 0x0000–0x0010`.
- **Per-spawn stats**: `health = round(rand(0.9, 1.1)·maxHealth)`, `stamina = maxStamina`, `LifeState.s |= 64`,
  `entity.U = 1 / difficulty`; **leaders** (LEADER bit in `group`) are spawned with difficulty **1.0**.
  `Wave.java · Lp8/a;->g(Lo7/e;, F, F, F)V · 0x0014–0x0040`, `->c(F)Z · 0x0031–0x0057`.
  `U` multiplies both the damage the entity deals and the damage it receives (§4). With the shipped maps
  `difficulty` starts at 0.1 (Archipelago, BattleIsland) → `U = 10`, and on Bridge (no `difficulty` element → 0)
  `U = 1/0 = +∞` (as coded; `E` clamps, so one hit kills).
- Early start: any connected player can send the wave request (`S.c` only checks `Entity.Q()`); the server sets
  `c = b` and creates the wave at once and broadcasts objective event **33**. `WaveDispatcher.java · Lj8/t;->d(Lz8/h;, Lz8/e;, Lm7/a;)V · 0x0000–0x0023`,
  `World.java · Lq8/c;->p()V · 0x0000–0x000b`, `S.java · Lh8/c;->c(Lz8/h;, I, Ljava/lang/String;)Z · 0x0011–0x0022`.
  The HUD button is enabled when `levels.end > 0 ? (state.f & 1) != 0 : (state.f & 3) != 3` and no wave is active:
  `WaveButton.java · Ly6/h0;->l1()Z · 0x0000–0x0024`.
- Win/lose: TowerDefense/Story set `WorldState.f = 1` once `waveIndex > levels.end`
  (`TowerDefenseBehavior.java · Li8/h;->b(Lq8/c;, F)V · 0x0000–0x000f`); `WorldState.f` is otherwise the OR of the
  `gameState` bits of every entity's DNA (`Li8/h;->a · 0x000f–0x001b`). A change of `f` calls `Q0(31)` (winning) or
  `Q0(32)` (losing) on every session player and broadcasts objective event 31/32, unless both bits are set.
  `World.java · Lq8/c;->i()V · 0x0000–0x0069`.
- Battle mode: `BattleBehavior.c` starts the battle at once when there is no wave and `waveIndex < levels.end`
  (`World.p()`, timer `b = 5.0`, hides the start-wave button via `Ls7/b.j &= ~4`); `b` counts down while
  `state.f == 2` or `waveIndex >= levels.end` (which sets `f = 1`), and at 0 `SessionManager.p()` ends the match.
  `BattleBehavior.java · Li8/a;->c(Lq8/c;, F)V · 0x0000–0x0067`, `->b(Lq8/c;, F)V · 0x0000–0x0046`.
- **Rewards: none in the game logic.** Finishing a wave only sends the objective/achievement event (21/30) and
  reschedules; the client shows an ad dialog ("store.ContinueWithAd" / "store.SkipAds") on event 30.
  `World.java · Lq8/c;->t()V · 0x0055–0x0088`; `ObjectiveEventDispatcher.java · Lj6/a;->d(Lz8/h;, Lz8/e;, Lq7/h;)V · 0x0005–0x001b`;
  `WaveCompleteWindow.java · Ly6/i0;-><init>(F, F)V · 0x003a–0x0047`, `0x0087–0x0094`.
- **Survival mode** has its own ambient spawner (not a wave). Every **10 s**, at night (`0 < tod < 300` or `tod > 1140` s),
  with `day = floor(t/1440)+1`, `t = min(1, day/(levels.end > 0 ? levels.end : 50))`, while the number of alive
  wave-flagged entities `< minions.b(t)`: spawn one trooper `troopers[f % n]` at a light source with
  `difficulty.a(t)`; `level = min(enemyLevel.start + day, enemyLevel.end)`; a leader every `randint(20, 50)` spawns;
  `health = round(rand(0.9,1.1)·maxHealth·difficulty)`, `stamina = round(rand(0.9,1.1)·maxStamina·difficulty)`, `U = 1/difficulty`.
  Pool = DNAs whose `group` has WAVE **or** SPAWN. `SurvivalBehavior.java · Li8/g;->b(Lq8/c;, F)V · 0x0000–0x011a`,
  `->e(I)V · 0x000a–0x0053`, `->f(Lq8/c;, Lo7/e;, Lk8/d;, F)V · 0x0000–0x00df`, `->c(Lq8/c;, F)V · 0x0000–0x000d`,
  `->a(Lq8/c;, Lk8/d;)V · 0x0000–0x0017`.
- **Story mode**: at night (same window), when the timer `d ≤ 0`, pick a connected player (`Entity.Q()`),
  find a cell within the player's light radius (or `range`) that is walkable, not a built floor (surface bit 16),
  whose terrain DNA has `interval`, and not within that radius of another light; spawn one random DNA of that
  terrain's `interval.dnas`; next delay = `interval.b·60` s (or 60 s if none); `health/stamina = round(rand(0.9,1.1)·max)`, `U = 1`.
  Of the shipped terrains only `forest` has an `interval` (5 minutes, `puma`), so on a story map a puma comes out of the
  forest every five minutes of the night. The circle is tried from a random angle in steps of π/10; its cells are truncated.
  `StoryBehavior.java · Li8/f;->b(Lq8/c;, F)V · 0x0000–0x005d`, `->e(Lq8/c;, Lk8/d;)Lo7/e; · 0x0000–0x00d7`, `->c(Lq8/c;, F)V · 0x0000–0x0012`.
- `deploy` blocks (unused by any shipped DNA): per minute block, when the per-entity countdown `LifeState.t` reaches 0
  and `waveIndex ≥ minLevel` and (if `triggers` non-empty) one trigger DNA exists:
  `difficulty = min(a + waveIndex/maxLevel, 1)` (constants `Lh8/c.k = Lh8/c.l = 1.0`); each `(count, dna)` with
  `dna.level ≤ waveIndex` under the population cap is spawned `count` times at the deployer's cell ± 1 with
  `health/stamina = round(rand(0.9,1.1)·max·difficulty)`, `U = max(1, 1/difficulty)`, `LifeState.s |= 64`; then
  `LifeState.t = deploy.interval` (minutes). `DeployBehavior.java · Li8/b;->d(Lq8/c;, Lk8/d;)V · 0x000f–0x011f`,
  `->c(Lo7/e;, F, F, F)V · 0x0000–0x0076`; `S.java · Lh8/c;-><clinit>()V · 0x0016–0x001a`.
- **Population cap** (`populationRatio`, `Lo7/e;->J:B`): a DNA may exist at most
  `floor(((0.002·N² + N)/80)·populationRatio)` times, `N` = map size in tiles (64 → 0.90·ratio, 512 → 12.95·ratio;
  `ratio ≤ 0` = unlimited). `DnaCounter.java · Lk8/b;->f(I, Lo7/e;)Z · 0x0000–0x0021`, used by `Entities.java · Lk8/c;->l(Lo7/e;)Z · 0x000c–0x001c`
  (which also requires `entityCount < 50000` and not excluded).

### Shipped maps (data) and what the code does with them

| map | size | mode | startTime | firstWaveCountdown | waveCountdown | levels | enemyLevel | difficulty | minions |
|---|---|---|---|---|---|---|---|---|---|
| Archipelago | 512 | Story | 300 | 0 | 900→1500 | 0→50 | 1→50 | 0.1→1 | 10→20 |
| BattleIsland | 64 | Battle | 300–1200 | 10 | (0,0) | 5→20 | (0,100) | 0.1→0.5 | 5→10 |
| Bridge | 64 | Story | 420 | 0 | (0,0) | (0,100) (`startLevel`/`endLevel` are not read) | (0,100) | (0,0) | (0,0) |
| Coast | 64 | Story | 600 | 0 | (0,0) | 1→10 | 2→4 | 0.3→1 | 10→25 |

Consequences: only Archipelago has more than one wave. Archipelago wave `i` (0-based): `L = min(1+i, 50)`,
`minions = 10 + 10·i/50`, `difficulty = 0.1 + 0.9·i/50`, `U = 1/difficulty` (10 → 1), countdown to the next wave
`900 + 600·(i+1)/50` s. Wave pool by level: EnemySoldier 1 (trooper), EnemyLeader 2 (leader), EnemySoldierEquipped 3,
EnemyArcher 5, FireEnemyLeader 10 (leader), IceEnemyLeader 15 (leader), FireGolem 20, EnemyHealer 25 (leader, heals
WAVE-group entities +3), EnemyHeavy 30, Spectre 40, EnemyBoss 50 (leader). With `k` leaders the list has
`k·(minions + 4) + 10·(k − 1)` entries (or just `minions` when `k = 0`) → that many seconds.

---

## 3. Units and bodies

- **World unit = 1 terrain cell ("tile").** Positions are floats in cell units; `x()`/`y()` = `PositionState.p/q`;
  integer cell = `round`. Terrain mesh vertices sit at `(x + 0.5, y)`.
  `AbstractEntity.java · Lp7/b;->k()F · 0x0000–0x0004`, `->l()F · 0x0000–0x0004`, `->b()I · 0x0000–0x0008`,
  `->e()I · 0x0000–0x0008`; `TerrainRendererBuffer.java · Lc7/h$a;-><init>(Lc7/h;, I, I, I)V · 0x006c–0x007e`.
- **`speed` (byte) = tiles per second.** Movement step per tick = `speed · S · delta`, consumed along the path
  segments toward the node positions. `Path.java · Lb8/b;->b(F, F, Lt7/j;)Z · 0x000c` (`mul-float/2addr v6, v7`),
  position/velocity update `0x003d–0x0076`; caller `Entity.java · Lk8/d;->p0(F)V · 0x0029–0x0040`.
  Effective speed `M() = speed·S`, × **0.75** when stamina is exactly 0, floored at **0.1**:
  `Entity.java · Lk8/d;->M()F · 0x0000–0x001d`. `S` (default 1.0) is the slow-down factor from the vitals tick
  (§5). The test reads the stamina ratio twice (`sr < 0.2 || sr > 0.01`), so **S is 0.3 after the first vitals tick of
  every entity** — the original runs at 30 % of the record's speed. `Entity.java · Lk8/d;->o0()V · 0x00e5–0x00f3`,
  reset to 1.0 `Entity.java · Lk8/d;->m()V · 0x0034–0x0038`.
- **`range` (short) = search radius in tiles** for target queries, squared and compared with the Euclidean distance².
  `Entities.java · Lk8/c;->q(Lk8/d;, Lk8/g;)Lk8/d; · 0x002e–0x005c` (mode `o` = `range²`, `n` = `2·range²`,
  `p` = `actionRange²`, `q` = custom radius², `m` = all entities; the spatial-grid prefilter uses `range`),
  distance test `0x00f4–0x010d`. Selection (`Lk8/g;->e`): `0` = closest (first found wins ties), `1` = first match,
  `2` = the first candidate is taken; a strictly closer one replaces it only on a coin flip (`MathUtils.h()`): `0x010e–0x0131`. Candidates must pass `E0` (active, has DNA, not removed,
  not dead; a player only while its `C` flag is set), differ in entity id and DNA id, not be in a container unless
  equipped, pass the optional predicate and Group filter, mobility/surface checks, and (when the searcher's
  `modifyHealth > 0`) not be at full health: `0x006c–0x00f3`. `Entity.java · Lk8/d;->y0(Lk8/d;)Z · 0x0000–0x001d`.
- **`actionRange` (float) = attack reach in tiles.** `ReachTask` reach radius `i = max(modifier.actionRange, modifier.cast.d)`
  (`cast.d` is 0 for every tower and bow except `NPCBow`, which has 5). `ReachTask.java · Ln8/o;->a()V · 0x0000–0x0012`.
  "Within radius r" is **Chebyshev** (`round(max(|dx|,|dy|)) ≤ r`) for `r < 2`, **Euclidean** (`dx²+dy² ≤ r²`) otherwise.
  `AbstractEntity.java · Lp7/b;->f(F, F, F)Z · 0x0000–0x002e`, `->g(F, F, F)Z · 0x0000–0x0012`.
  In reach when `modifier == target`, or the attacker is linked to the target (`LinkState.o == 4`), or the target is
  in the attacker's container, or `target.f(attacker.x, attacker.y, i)`: `ReachTask.java · Ln8/o;->d()Z · 0x0000–0x0043`.
- **`pathfindRange` (short) = search limit for *walking* attackers**: `PathFinder.d(attacker, x0, y0, x1, y1, pathfindRange,
  pathfindMode == 1)` — an A\* over the 8 neighbours that stops once a node of depth `pathfindRange` was created or after
  `2·pathfindRange` pops, and falls back to the node that got furthest when the goal is not reached; **flyers** (`fly > 0`)
  use `PathFinder.c(attacker, x0, y0, x1, y1)`, a straight line with no limit. `ReachTask.java · Ln8/o;->b()Z · 0x00e4–0x0130`.
  `pathfindMode` 1 = "smart" (step cost `max(1 + 0.2·density, 1)`, Euclidean heuristic); 0 = step cost 0, squared heuristic.
  The path is (re)computed in the slow block, once per second per entity, and only when the target's cell changed.
- **`height` (float) = terrain elevation in tiles.** An entity's altitude above the ground cell is
  `max(0.1, speed·S·(100 − groundDensity)/100)` for walkers, `speed·S` for flyers (`fly > 0`), 0 when `speed == 0`;
  the ground's own `height` is stored as the base elevation (`PositionState.r`). Standing on a built floor
  (surface bit 16, e.g. a Deck) makes that floor the "ground". `Entity.java · Lk8/d;->s()V · 0x001b–0x007f`.
- **`bounds` (byte)** is a terrain-mesh vertex jitter: `height + noise(x·0.25, y·0.25)·0.1` and
  `bounds/100 + noise(x·0.175, y·0.175)·0.1`. `TerrainRendererBuffer.java · Lc7/h$a;-><init>(Lc7/h;, I, I, I)V · 0x003b–0x004d`, `0x0074–0x0087`.
- **`density` (byte, 0..100)** = how much the cell blocks: `≥ 100` → nothing can be placed there (`e1`), it blocks
  paths and is a line-of-sight blocker for `Entities.p`; `> 75` blocks ground regeneration; it also scales walking
  altitude and selects the Box2D fixture. `Entity.java · Lk8/d;->e1(Lo7/e;, F, Z, Z)Lk8/d; · 0x0034–0x0062`,
  `Entities.java · Lk8/c;->p(Lk8/d;, Lk8/d;, I)Lk8/d; · 0x0074–0x007a`, `World.java · Lq8/c;->o(Lk8/b;)V · 0x001b–0x0021`.
- **`rate` (float) = cooldown in seconds between attacks/shots** (not a frequency). The modifier's timer `J`
  starts at `rate` when the attack task starts and fires when `J ≥ rate`, then resets to 0; it only accrues while in reach.
  The first hit therefore lands as the attack starts, and the following ones are `rate` seconds apart.
  `ModifyTask.java · Ln8/k;->e(Lk8/d;, Lq7/f;)Z · 0x0141–0x0149`, `->b(Lk8/d;, F)Z · 0x0053–0x0063`.
  Applies to creature bites, player weapons and towers alike.
- **Box2D is client-only** (the simulation is grid + A\*; bodies exist for the local player and for blockers).
  1 tile = **1 m**. World gravity (0,0), sleeping on. The local player gets a dynamic circle of radius **0.25**,
  linear damping **5.0**, bullet = true, fixture density 0.9 / friction 0.05 / restitution 0.1. Entities with
  `density ≥ 100` get a static box of half-extents **0.5 × 0.5** (friction 0). The island outline is a static chain
  (friction 0). World step: fixed **1/60 s**, 6 velocity and 2 position iterations, frame delta capped at 0.25 s.
  `Physics.java · Lb7/a;-><init>()V · 0x0003–0x0068`, `->i(Lp6/a;)V · 0x0000–0x0056`, `->g(Lu7/a;)V · 0x0005–0x0028`, `->p(F)V · 0x0000–0x0021`.
- **Pixels:** the main camera is perspective with vertical FOV **18.18°**, viewport width **1000/55 = 18.18 tiles**
  (55 virtual px per tile), viewport height `1000·(screenH/screenW)/55` tiles, near 0.5, far 3000.
  `KrafteersGame.java · Lc6/m;->d()V · 0x000e–0x0020` (`Ld6/a.a = 1000·height/width`); `GameCamera.java · Lr6/d;-><init>()V · 0x0000–0x0039`.
  The light map is a separate 16 px-per-tile target: `LightRenderer.java · Lc7/e;->i(Lr6/d;, La7/b;)V · 0x0022–0x0036`.

---

## 4. Combat

### Damage

`Entity.G0(target, modifier)` is the single-target hit; `this` is the attacker (or the projectile itself when it
lands), arg1 the target, arg2 the modifier (weapon / bite / projectile / food).
`Entity.java · Lk8/d;->G0(Lk8/d;, Lk8/d;)Z`:

```
if (modifier.dna.equip != 0 && !modifier.pickState.e())  return false          0x0000–0x0035  ("not equipped")
if (modifier.dna.modifyRange > 0)  return H0(modifier.L(), modifyRange)        0x0036–0x0045  (area)
staminaFactor = clamp(2 · attacker.stamina / attacker.maxStamina, 0.1, 1.0)    0x0046–0x0061
resist        = (modifier.modifyHealth < 0) ? 1 − K(target) : 1.0               0x0062–0x006f
counterFactor = (attacker.counterMode == 1) ? 1 + attacker.counter/100 : 1.0    0x0070–0x007e
k             = staminaFactor · counterFactor · attacker.U · target.U          0x007f–0x0085
Δhealth       = modifier.modifyHealth      · k · resist                       0x0086–0x008c
Δstamina      = modifier.modifyStamina     · k                                 0x008d–0x0090
Δinfection    = modifier.modifyInfection   · k                                 0x0091–0x0094
Δtemperature  = modifier.modifyTemperature · k                                 0x0095–0x0098
if (attacker is a player)  N(1, modifier)    // tool durability −1              0x0099–0x00a1
target.K = true;  target.P = modifier.L()   // owner / last attacker           0x00a2–0x00a5
target.E(Δhealth, Δstamina, Δinfection, Δtemperature)                          0x00a6–0x00aa
```

- The stamina factor is `min(1, 2·sr)`; the 0.1 floor applies only when stamina is exactly 0 (`0x005a–0x0061`).
- `modify*` are **shorts in the same units as the vitals** (health points, stamina points, infection points of 100,
  temperature points of ±100). Damage has **no random spread** in this path.
- `K(target)` = `target.dna.resistDamage + Σ equipped.resistCold` over slots −1 (head), −2 (torso), −3 (legs),
  −5 (feet) — **not** the hand, and only when the target's container is a stash — capped at 1.0. (The equipment
  contributes its `resistCold`, not its `resistDamage`: that is what the bytecode reads.)
  `Entity.java · Lk8/d;->K()F · 0x0000–0x0043`.
- `E` clamps: health `[0, maxHealth]`, stamina `[0, maxStamina]`, infection `[0, 100]`, temperature `[−100, 100]`;
  returns true when any of the four integer-truncated values changed, marks the state dirty, and clears the dead flag
  if health > 0. `Entity.java · Lk8/d;->E(F, F, F, F)Z · 0x0000–0x007c`.
- `U` (default 1.0) scales damage **both ways** — dealt and received. Set to `1/difficulty` for wave/survival spawns
  and `max(1, 1/multiplier)` for deploys (§2). `Entity.java · Lk8/d;->m()V · 0x0034–0x0036`.
- **Tool durability**: each hit by a player costs the modifier 1 health; at ≤ 0 the item's health is 0, it is dropped
  (`R`) and objective event 29 fires. `Entity.java · Lk8/d;->N(I, Lk8/d;)V · 0x0000–0x002b` (only for equipped items).
  A cast costs the bow 1 health per shot: `ModifyTask.java · Ln8/k;->g(Lk8/d;)Z · 0x0075–0x0080`.
  Crafting costs the tool 1 health: `CraftTask.java · Ln8/c;->d(...) · 0x009b–0x00ab`.

### Area effect (`modifyRange > 0`)

`Entity.H0(center, range)` — `this` = the modifier, `center` = `modifier.L()` (its holder or itself):
`Entity.java · Lk8/d;->H0(Lk8/d;, I)Z · 0x0000–0x00d2`.
- every entity from `Entities.r(modifier, range, GroupFilter(modifier.modify, 0))` except the modifier itself:
  active, not dead, different DNA and entity id, not in a container unless equipped, mobility-compatible,
  **Euclidean distance < range**,
  and not at full health when `modifyHealth > 0` (`Entities.java · Lk8/c;->r(Lk8/d;, F, Lo7/j;)Lk8/e; · 0x000b–0x00ba`);
- each gets `modifyHealth·U·rand(1,1.05)·(modifyHealth < 0 ? 1 − K(target) : 1)`, `modifyStamina·U·rand(1,1.05)`,
  `modifyInfection·rand(1,1.05)`, `modifyTemperature·rand(1,1.05)` (infection/temperature are **not** scaled by `U`;
  the attacker's stamina factor is **not** applied), `target.P = center`, and event 10 from the modifier: `0x0023–0x0083`;
- **`modifyExplode`** (`Lo7/e;->T:Z`): after the burst the modifier emits event 9 and its own health is set to 0 — `0x00c2–0x00d2`.
- Examples: `Iceball`/`TowerIceball` `modifyRange 3`, `Explosion`/`KreepBomb` 4, `LandMine` 5 (`modify` = ENEMY only),
  `EnemyBoss` 2.

### Attack loop, reach, timing

- `ModifyTask.e(attacker, msg)` (start) — `ModifyTask.java · Ln8/k;->e(Lk8/d;, Lq7/f;)Z`:
  target ≠ attacker `0x0018–0x0027`; attacker not in a limited char state (else event 38) `0x0028–0x003e`; attacker
  not linked to the target `0x003f–0x0069`; `modifier.w(target)` must hold `0x008c–0x00b8`; no PvP on other players
  unless the PvP setting is on `0x00b9–0x00d8`; no modifying items inside another player's container `0x00d9–0x0102`;
  the modifier must be equipped in the hand slot (−4) unless it is the attacker itself `0x0103–0x0140`; then
  `modifier.J = modifier.rate` and `attacker.O0(modifier, target)` starts a `ReachTask(attacker, modifier, target)`
  `0x0141–0x014f`.
  `w(target)` = `Group.a(modifier.modify, target.group)` or (chase filter non-empty and matching):
  `Entity.java · Lk8/d;->w(Lk8/d;)Z · 0x0000–0x0026`.
- `ModifyTask.b(attacker, delta)` (per frame) — `ModifyTask.java · Ln8/k;->b(Lk8/d;, F)Z`:
  ends if the reach task is invalid (`!B0()`), the target's health ≤ 0, or `!modifier.w(target)` `0x0000–0x0025`;
  for players sets the current target id `0x0027–0x003b`; if not in reach: remembers the blocker
  (`ReachTask.h`) and ends when there is one, otherwise waits `0x003c–0x004f`; `J += delta`, fires when `J ≥ rate`,
  `J = 0` `0x0050–0x0063`; if the attacker's `speed > 0` and `!z(target)` (`Entity.java · Lk8/d;->z(Lk8/d;)Z · 0x0000–0x0017`: the **attacker's** mobility `D.z` against the surface of the ground the **target** is on, `target.V.y`; true when either is 0 or they share a bit)
  → stops `0x0065–0x00a2`; then `f(attacker)` `0x00a3–0x00a7`.
- `ModifyTask.f(attacker)` — `ModifyTask.java · Ln8/k;->f(Lk8/d;)Z`:
  if the modifier has `cast` and the target's DNA lacks the `consume` action → `g(attacker)` `0x0000–0x001a`;
  else `attacker.G0(target, modifier)`; on failure the attack stops `0x001b–0x004d`; **`modifyBack`**: if
  `target != attacker && target.modifyBack && (target.modify == 0 || target.w(attacker))` → `target.G0(attacker, target)`
  (the target hits back with its own `modify*`) `0x004e–0x0067`; damage → events 9 (from the modifier) and 10 (on
  the target), the task ends when the target's health ≤ 0 `0x0067–0x008f`; heal → event 15, ends at full health `0x0090–0x00ae`.
- Reach — `ReachTask.java · Ln8/o;->b()Z · 0x0000–0x0164`: in range → true; an attacker with `speed ≤ 0` (towers,
  traps) is **always** in reach `0x0025–0x002d`; a guard-linked attacker (`LinkState.o == 2`) counts as in reach, one
  that has entered a structure (`o == 4`) or sits in a container does not move `0x002e–0x004c`; if the target cell is
  unreachable (`Entity.y`) → false `0x004d–0x005b`; while it has a path, the last search did **not** reach the goal, the
  modifier has no cast, `targeting == 1` ("best") and the target is within `range`, it looks for a blocker with
  `Entities.p(attacker, target, modifier.modify)` (an entity with `density ≥ 100`, `modify` ∩ its `group`, closer to both)
  and stores it in `h` `0x005c–0x00d6`; then (re)computes the path
  `0x00e4–0x0130`. So a tower's effective range is its `range` (target search), not `actionRange`.
- AI decision (`Entity.i0()`, slow block) — `Entity.java · Lk8/d;->i0()V · 0x0000–0x01ad`:
  runs only when `L` is set (`speed > 0 || starve || activeHours || cast || chase filter non-empty`:
  `Entity.java · Lk8/d;->Z0(Lt7/d;)V · 0x0020–0x003f`), the entity is active, not a player, and not sitting in a
  container slot (`PickState.f()`) `0x0000–0x0019`; **re-evaluated every `rand(10, 20)` seconds** (`F` timer) `0x001a–0x002a`;
  guard link (`LinkState.f()`: `p >= 0 && o == 2`) → `X()`, else `Y()` `0x0047–0x0055`.
  - `Y()` — `Entity.java · Lk8/d;->Y()V · 0x0000–0x01b7`: `speed == 0` → closest `chase` match within `range`
    (`0x0000–0x0022`, towers); else **evade** (`evade` filter, within `range`, only when not linked) `0x0023–0x0051`
    → **eat** when `stamina·100/maxStamina < 50` `0x0052–0x00a2` → **chase** (`chase` filter; `targeting == best`
    searches all entities, `closest` uses `range`; what follows an owner does not search by its filter at all — see §7e) `0x00a3–0x0152`
    → **eat** again when `< 90` `0x0153–0x0173` → **follow** (the link owner, or the `follow` filter within `√2·range`) `0x0174–0x01b7`.
  - `X()` (guard) — `Entity.java · Lk8/d;->X()V · 0x0000–0x00ec`: eat when `< 90 %` within `actionRange`
    (`Entities$Query` limit `ACTION_RANGE`); else what §7e says of an owner. (Its last branch, the closest `chase`
    match, is for an entity that does not guard — and `i0` calls `X()` only for one that does.)
  - task dispatch: evade target → `EvadeTask` `0x0056–0x0075`; food → `ConsumeTask` `0x0076–0x0092`; blocker `b0`
    → `ModifyTask` "aiChaseBlocker" `0x0093–0x00d7`; chase target → `ModifyTask` with `e0(target)` as the modifier
    `0x00d8–0x00fc`; follow target: owner moving and distance ≥ `range·0.5` → follow, owner still and distance > `range`
    → walk to a random cell within ±`range` of the owner `0x00fd–0x0160`; idle wander every `randint(2, 12)` AI ticks
    to a random cell within ±`max(1, fly)` `0x0161–0x01ad`.
  - `e0(target)` = the equipped item whose `modify` mask shares a bit with the **target's** `group`, else myself:
    `Entity.java · Lk8/d;->e0(Lk8/d;)Lk8/d; · 0x0000–0x002e`.
  - A task that ends clears the target it was about: a `ModifyTask` sets `b0` to its blocker (or null) and clears
    the chase target, a `ConsumeTask` clears the food, an `EvadeTask` clears the threat
    (`ModifyTask.java · Ln8/k;->a(Lk8/d;)V · 0x0000–0x0003`, `Entity.java · Lk8/d;->F()V`, `->G()V`, `->H()V`).
    The next decision, 10–20 s later, picks again — a blocker first.
  - `EvadeTask` re-evaluates every 1 s and, while not already moving and the threat is within `range`, walks to
    `self + (randint(k+1, k+3)·dx/d, randint(2, k+3)·dy/d)` for `k = 4, 3, 2, 1` until the cell is walkable.
    `EvadeTask.java · Ln8/h;->b(Lk8/d;, F)Z · 0x0000–0x0088`.
- **Knockback: none.** Searched the whole DEX for `applyLinearImpulse|applyForce|setLinearVelocity|
  applyAngularImpulse|applyTorque` (no hits outside libGDX/Box2D) and for the strings `knock|impulse|recoil|shove`
  (no hits).

### Projectiles (`cast`)

- `cast` = `Lo7/b` `{a:[S dnas, b:F speed, c:Z, d:F}`. `c == true` → a **new** projectile entity is created at the
  caster's cell from `cast.dnas` (the single entry, or a random one); `c == false` → an **inventory item** whose DNA
  is in `cast.dnas` is taken from the caster's container (or its holder's) and becomes the projectile; if neither is
  available the attack stops with event 16. `ModifyTask.java · Ln8/k;->g(Lk8/d;)Z · 0x0000–0x0074`,
  `->d(Lo7/b;, F, F)Lk8/d; · 0x0000–0x0024`, `Entity.java · Lk8/d;->Z([S)Lk8/d; · 0x0000–0x001b`.
- Flight: `cast.C(caster, projectile, target)` — called on the cast block — stores from = caster position, to = target position at cast
  time, speed = `cast.b`; duration = `distance / speed`; straight line; arrived when `elapsed > duration`.
  `Cast.java · Lo7/b;->C(Lk8/d;, Lk8/d;, Lk8/d;)V · 0x0000–0x0047`; `CastMovement.java · Lz7/a;-><init>(Lt7/b;)V · 0x0026–0x0048`,
  `->a(F)Z · 0x0000–0x0037` (true while flying).
- **On every frame of the flight** (`Entity.java · Lk8/d;->k0(F)V · 0x0000–0x006b`), not on arrival: the projectile
  hits if it is valid (`F0`) **and** `t0(target)`: the target is the projectile itself, or its holder, or **the
  projectile is within the target's own `actionRange`** of the target's current position
  (`Entity.java · Lk8/d;->t0(Lk8/d;)Z · 0x0000–0x001e` → `s0` → `f`) — a target that moved away is missed. Then
  `G0(target, projectile)` and events 9 and 10. A shot therefore lands as soon as it is inside the target's reach,
  and again on every frame it stays there: a 10 tiles/s arrow passing a target with `actionRange 1.1` is in reach for
  about 0.15 s, i.e. 9–10 hits at 60 Hz, each for the full `modifyHealth`. The `modifyBack` retaliation against the
  projectile follows if `Group.a(target.modify, projectile.group)`; it calls a three-argument `G0` that the dex does
  not define `0x003f–0x005b`.
  The projectile is removed on arrival **only if `cast.c`**; with `c == false` (player arrows) it stays in the world
  (the shipped `Arrow`/`PoisonArrow` have no `expire`).
- **The projectile is its own attacker**: `G0` reads the stamina ratio and the damage scale `U` of the projectile, not
  of the shooter. `U` is written only by the wave, survival, story and deploy spawners (`Entity.java · Lk8/d;->m()V · 0x0034–0x0036`
  leaves it 1.0), so a shot does not carry the shooter's difficulty scale; the target's `U` still applies.
  `Entity.java · Lk8/d;->k0(F)V · 0x0026` (`projectile.G0(target, projectile)`).
- Speeds (tiles/s): ArrowTower 10, IceTower 25, FireTower 30, PoisonArrowTower 40, StoneArrowTower 45,
  StoneIceTower 30, StoneFireTower 35, StonePoisonArrowTower 45, Bow 30, EnemyBow 40, NPCBow 30 (reach `cast.d` 5),
  FireBow/IceBow 20, FireEnemyLeader 20, IceEnemyLeader 15.

### `modifyBack`, `modifyExplode`, `modifyCounter`, `counterMode`, `countdown`

- `modifyBack` (`Lo7/e;->E0:Z`) — retaliation, see `f()` above and `Entity.java · Lk8/d;->k0(F)V · 0x003f–0x0059`.
- `modifyExplode` (`Lo7/e;->T:Z`) — the modifier dies after its area burst (`H0`, above).
- `counterMode` (`Lo7/e;->V:B`) + `countdown` (`Lo7/e;->F0:B`, **seconds**) — `Entity.java · Lk8/d;->l0(F)V · 0x0000–0x004b`:
  a per-entity float timer `Y` is decremented by `delta`; when it reaches 0 it resets to 1.0 and `LifeState.t++`;
  when `t ≥ countdown`:
  - `counterMode == 2` → `H0(self, self, modifyRange)`, event 9, own health = 0, `t = 0` (bomb: `KreepBomb` 2 s; `Explosion` has countdown 0 and goes off at once);
  - `counterMode == 3` → morph into a random DNA of `morph.dnas` (`Kreep` 12 s → `KreepBomb`);
  - `counterMode == 1` → no timer effect; the counter boosts this entity's own damage by `+counter/100` (`G0` above).
    The player DNAs have `counterMode 1`.
- `modifyCounter` (`Lo7/e;->U:B`) — on death, if the **victim's** `counterMode != 0 && modifyCounter != 0`, the killer's
  counter += `modifyCounter` (capped at 100, event 34 when the counter level rises) and, for killers with
  `counterMode == 1`, `kills += 1`, `points += modifyCounter`. The killer also gets objective event 14 (kill).
  `Entity.java · Lk8/d;->n0()V · 0x000f–0x0032`, `->v0(B)V · 0x0000–0x0029`, `->V0(S)V · 0x0000–0x0034`.
  (Shipped wave enemies have `modifyCounter` 1–10 but `counterMode` 0, so they give no score.)
- Death: `l1` flags the entity and broadcasts event 14, then `n0()` and `m0(false)`: container items are dropped
  (`rand(0,100) < split.dropItemsChance`, else removed) at ±0.6, each `drop` entry is rolled
  (`rand(0,100) < chance`, radius `d`, event 11), `split` pieces are created (`e1`, event 11), then respawn or remove.
  `Entity.java · Lk8/d;->l1(F)V · 0x0034–0x0058`, `0x009c–0x00b3`; `->m0(Z)V · 0x0000–0x002e`; `->f1()V · 0x0000–0x0122`;
  `MathUtils.java · Ll8/a;->d(F)F · 0x0000–0x0007`.

---

## 5. Vitals

All of it is in `Entity.o0()` — the per-entity block that runs **once per 60 ticks ≈ once per second**
(`Entities.java · Lk8/c;->s(F)V · 0x00b2–0x00bf`). `Entity.java · Lk8/d;->o0()V · 0x0000–0x010d`:

```
sr        = stamina / maxStamina                                   0x0005–0x000d
body      = LifeState.u / 100            (temperature −100..100)   0x000e–0x0012
inf       = LifeState.q / 100            (infection 0..100)        0x0013–0x0015
ambient   = groundDna.temperature (0 if none)                      0x0016–0x001e
resistCold/Heat/Infection = dna value; with a stash container: + equipped (slots −1,−2,−3,−5), each then capped at 1.0
                            (without one the caps are skipped: 0x0029 and 0x002d jump past them)
                                                                     0x001f–0x0085
cold      = −clamp(resistCold + body, −1, 0)                       0x0086–0x008e   (0..1)
heat      = clamp(body − 0.5 − resistHeat, 0, 1)                   0x008f–0x0096
infF      = clamp(inf − resistInfection, 0, 1)                     0x0097–0x009b
Δstamina  = dna.healStamina − cold · 0.01 · maxStamina             0x009c–0x00a5, 0x00c9–0x00cb
Δhealth   = (infF ≤ 0 && sr > 0.9 ? dna.healHealth : 0)
            − (heat > 0 ? maxHealth · 0.01 : 0)
            − (infF > 0 ? maxHealth · 0.01 : 0)                    0x00a6–0x00c8
Δtemp     = (ambient − LifeState.u) · 0.05, ambient × (1 − resistCold) when negative
                                                                     0x00cc–0x00db
Δinfection= LifeState.q > 0 ? −dna.healInfection : 0               0x00dc–0x00e4
S         = (sr < 0.2 || sr > 0.01) ? 0.3 : 1.0   — both tests read sr (0x00ec), so S is always 0.3   0x00e5–0x00f3
E(Δhealth, Δstamina, Δinfection, Δtemp); if health dropped → event 10  0x00f5–0x010d
```

- **Health regeneration** = `healHealth` per tick, only when infection is under control (`infF ≤ 0`) **and**
  `stamina > 90 %`; otherwise 0. `PlayerMale`/`PlayerFemale`: `healHealth 1.0` (≈1 HP/s), `healInfection 1.0`,
  `resistCold 0.5`, **no `healStamina`** → player stamina never regenerates by itself.
- **Stamina drains**:
  - walking: for entities with `starve`, each successful movement step adds `groundDna.modifyStamina · 0.01` (signed),
    clamped to `[0, maxStamina]` (ground values: Fields/Forest/Rocks/Sand/Snow/FieldGrass −1, Lake/Swamp/Desert −2,
    Ocean −5 → 0.01 … 0.05 stamina **per step**, i.e. per tick while moving ≈ 0.6–3 stamina/s at 60 Hz).
    `Entity.java · Lk8/d;->O()V · 0x0000–0x002f`, called from `p0` after a successful path step
    (`Entity.java · Lk8/d;->p0(F)V · 0x0029–0x0040`).
  - cold: `cold · 0.01 · maxStamina` per tick (above).
  - being hit / any `modifyStamina` of the modifier applied through `G0`/`H0`.
  - **no per-attack stamina cost for the attacker**: `E(F,F,F,F)Z` is only called from `G0`, `H0` and `o0`.
- **`starve` at zero stamina** (`Lo7/e;->s:Z`):
  - movement speed × 0.75 (`M()`, §3), `S` is 0.3 in any case (above);
  - the AI seeks food (`consume` filter) — first at `< 50 %`, again at `< 90 %` (§4);
  - `generate` production stops (`Entity.java · Lk8/d;->a0()V · 0x0007–0x0014`) and scatter spawns are refused
    (`Entity.java · Lk8/d;->e1 · 0x0063–0x0070`);
  - a wounded starving entity is kept "active" (`Entity.java · Lk8/d;->W()V · 0x00d4–0x00e5`);
  - **no direct health damage at zero stamina** exists in `o0`.
  - New `starve` entities start at `rand(max/2, max)` health and stamina; others start full.
    `World.java · Lq8/c;->a(Lo7/e;, F, F)Lk8/d; · 0x001a–0x0036`; `AbstractEntities.java · Lp7/a;->c(Lo7/e;, F, F)Lp7/b; · 0x0000–0x000c`.
- **Food / drink / medicine** = an ordinary `modify` on the consumer: `ConsumeTask` calls
  `food.G0(consumer, food)` — so the stamina factor is the **consumer's own** `clamp(2·sr, 0.1, 1)` (eating at low
  stamina gives less), `U` and the resist rules apply — then the item's health is set to 0 and events 15 (heal) or
  13 (eat) fire. `ConsumeTask.java · Ln8/b;->b(Lk8/d;, F)Z · 0x005a–0x008c`. If the food has `morphConsumerTo` > 0 the
  consumer's DNA is replaced and its health/stamina set to the new maxima (`0x0010–0x0059`, event 2).
  Values: `Water` stamina +15, `Apple` +10, `CookedMeat` +50, `CornBread` health +15 / stamina +100, `Honey` +5,
  `MedKit` health +250 (`Meat` +10 is not consumable: its actions are `pick` only).
  "Apply" (e.g. a medkit on another entity) is the same `G0` without the eat events:
  `ApplyTask.java · Ln8/a;->b(Lk8/d;, F)Z · 0x0010–0x0041`.
- **Player's own rates** are the generic ones above (no special player path): hunger = walking drain only;
  infection decays by `healInfection` per tick while infected; body temperature relaxes 5 %/tick toward the ground
  cell's `temperature` (Snow −10, Lake 10, Fields/Forest/Sand 20, Rocks/FieldGrass/Swamp 25, Desert 40, Ocean 0).
- `expire` (`Lo7/e;->A0:B`) = lifetime in **minutes**: removed when `age % expire == 0` in the minute block
  (`Entity.java · Lk8/d;->W()V · 0x00b2–0x00bd`; `->R0()V · 0x0000–0x000f` deactivates). Food: `DeadWolf`/`DeadRabbit` 20,
  `Meat` 40, `Honey` 50, `CookedMeat`/`CornBread` 120; `TowerArrow`/`TowerFireball`/`TowerIceball`/`Iceball` 1.
  `age` (`Entity.y`) starts at `randint(0, 59)` and +1 per minute block.
- `interval` (`Lo7/q`): every `interval.b` minutes (when the entity is not in a container and the world has < 50000
  entities) a random DNA of `interval.dnas` is scattered within `interval.c` tiles; `generate` (`Lo7/i`): every
  `interval` minutes one random item is put into the container if a slot is free; `morph` (`Lo7/m`): every `delay`
  minutes → random DNA of the list (subject to `excludeDnas` unless `always`; an empty list kills the entity);
  `activeHours`: `K = start ≤ hour ≤ end`, or `hour ≥ start || hour ≤ end` when `start ≥ end` (wrap-around).
  `Entity.java · Lk8/d;->W()V · 0x0021–0x00d2`, `->a0()V · 0x0015–0x00a5`; `ActiveHours.java · Lo7/a;->a(I)Z · 0x0000–0x0013`.

---

## 6. Towers and structures

- A tower is an ordinary entity with `density 100` (blocks), **no `speed`**, a `chase` filter and a `cast` block.
  It gets an AI because `cast != null` (`Entity.java · Lk8/d;->Z0(Lt7/d;)V · 0x0020–0x003f`), and in `Y()` the
  `speed == 0` branch runs one target query: filter = `chase`, mode `o` (`range²`), selection `0` = **closest**,
  no surface check. `Entity.java · Lk8/d;->Y()V · 0x0006–0x0022`.
- It then starts a `ModifyTask` on itself as the modifier (no inventory → `e0()` returns the entity itself).
  `Entity.java · Lk8/d;->i0()V · 0x00d8–0x00fc`; `Entity.java · Lk8/d;->e0(Lk8/d;)Lk8/d; · 0x0000–0x002e`.
- Fire cadence = `rate` seconds; reach is trivially satisfied for `speed == 0` (`ReachTask.b · 0x0025–0x002d`), so the
  effective range is `range` = 10 tiles for all of them (`actionRange` 7/8 only matters for moving attackers).
  Data: `ArrowTower` rate 3, cast `TowerArrow` 10 t/s; `FireTower` 3 / `TowerFireball` 30; `IceTower` 4 / `TowerIceball` 25;
  `PoisonArrowTower` 3 / `TowerPoisonArrow` 40; `Stone*` rate 2, `actionRange` 8, speeds 45 / 35 / 30 / 45.
- `cast` for a tower: `cast.c == true` → a fresh projectile entity is created at the tower's cell and flies at
  `cast.b` tiles/s; on arrival `G0(target, projectile)` applies the **projectile's** `modify*`:
  `TowerArrow` health −20; `TowerFireball` health −10, temperature +100; `TowerIceball` health −10, temperature −50,
  `modifyRange 3` → area; `TowerPoisonArrow` health −2, infection +10. The hit test uses the **target's**
  `actionRange` (§4). `ModifyTask.java · Ln8/k;->f(Lk8/d;)Z · 0x0000–0x001a`, `->g(Lk8/d;)Z · 0x0000–0x008c`;
  `Entity.java · Lk8/d;->k0(F)V · 0x0019–0x006b`. The tower's own `modifyStamina` (−2 / −3 for stone) is never used
  for its shots (no melee path), and a tower never consumes ammo.
- **Upgrades are recipes, not levels.** A recipe pair `(count > 0, dnaId)` naming the **station's own DNA** makes the
  station morph into the product: `ArrowTower + 6 Stone → StoneArrowTower`, `FireTower + 6 Stone + FireGem → StoneFireTower`,
  `IceTower + 6 Stone + IceGem → StoneIceTower`, `PoisonArrowTower + 6 Stone → StonePoisonArrowTower`.
  `Entity.java · Lk8/d;->t(Lk8/d;, Lo7/e;, I, Ln8/c$a;)Z · 0x0028–0x0030`; `CraftTask.java · Ln8/c;->d(...) · 0x0000–0x0065`.
  The `level` attribute exists on tower DNAs (e.g. `FireTower` 14) but is only read by `WaveGenerator`,
  `SurvivalBehavior` and `DeployBehavior` (enemy unlock); there is no numeric tower level in the code.
- **What enemies do to structures**: they target them through their `chase` filter (`PLAYER`, `TARGET`, `HOME`,
  `STRUCTURE` bits of the candidate's `group`; `PitTrap`/`LandMine` are in the filter's exclude-dna list), walk to
  them (A\* around `density ≥ 100` cells) and run the same `ModifyTask`/`G0` with themselves as the modifier —
  e.g. `FireGolem` `modifyHealth −10`, `rate 8`, `actionRange 1.0`, `modify` = PLAYER|STRUCTURE|TARGET. Structures
  have no `resistDamage` by default and retaliate through `modifyBack` (e.g. `StoneWall` `modifyStamina −3`).
  No special "siege" code exists.
- Traps use the same machinery: `LandMine`/`PitTrap` have no speed, `chase {ENEMY}`, `actionRange 1.5`;
  `LandMine` has `modifyRange 5`, `modify` = ENEMY, `modifyExplode`.

---

## 7. Crafting and items

- **Craft time = the time to walk to the station (or to the drop cell); there is no fixed craft duration.**
  `CraftTask.e()` validates the recipe, then starts a reach task on the station (or a move to the drop cell when the
  crafter *is* the station); the craft happens in the tick the reach task is satisfied, `count` times (re-validating
  the recipe each time). `CraftTask.java · Ln8/c;->e(Lk8/d;, Lq7/b;)Z · 0x0045–0x00b7`, `->b(Lk8/d;, F)Z · 0x0000–0x00a3`.
- **Recipe format** `recipe[i] = flat [count, dnaId, count, dnaId, …]` — `Entity.java · Lk8/d;->t(Lk8/d;, Lo7/e;, I, Ln8/c$a;)Z · 0x0000–0x0091`:
  - a pair whose `dnaId` equals the **crafter's** DNA is skipped (the `PlayerMale`/`PlayerFemale` entries);
  - a pair whose `dnaId` equals the **station's** DNA: `count ≤ 0` → skipped (it *is* the station requirement — the
    server does not otherwise verify the station); `count > 0` → the station is consumed (morph flag);
  - `instant` flag set → all remaining pairs are skipped;
  - other pairs: `count == 0` = a required **tool**, not consumed (`container.s(dnaId, 1)` must be non-empty; the
    last one in the list is used unless an *equipped* one is found; it loses **1 health** per craft and is equipped
    in slot −4 first if it is not); `count > 0` = consumed ingredients, `container.s(dnaId, count)` must return
    `count` items.
  - `CraftTask.d()` (`CraftTask.java · Ln8/c;->d(Lk8/d;, Ln8/c$a;, I, I, Z)Lk8/d; · 0x0000–0x018f`): morph path
    (`station.I0(product)`, consumed items removed) or create at (x, y); consumed items removed; with `pick` the
    product goes into the container slot (`L0`, else it is dropped); otherwise it stays on the ground with the
    crafter's rotation; a picked product whose `equip` is the hand slot is auto-equipped (event 8)
    (`->b · 0x008b–0x00a2`); event 18 to the station, event 1 on the product and objective event 1 (craft) for the
    crafter `0x0174–0x018f`.
- **Which recipes the client lists** (`RecipeHolder.a(crafter, container)`, client only; re-read with `this` = the
  first parameter register, `research/krafteers/dump/play/RecipeHolder.a.txt`): for every recipe of every DNA,
  against the crafter's container (the entity looked at counts as one of its own DNA), with
  `craftable = min over ingredients of floor(have/count)` (0 when something is missing; 1 when only tools are
  required and present). A recipe is listed when **the entity looked at is the crafter and no ingredient DNA has
  the `craft` action bit** (so the hand recipes: no station in them), or when **the recipe names the entity's
  DNA** (the station recipes: `0 station` tools and `N station` upgrades). The list is de-duplicated per product
  (the recipe that can be made most often stays) and sorted by `recipePriority`.
  `RecipeHolder.java · Lk7/f;->a(Lp6/a;, Ljava/util/List;)Ljava/util/ArrayList; · 0x007c–0x012f`;
  `PlayerAction.java · Ls6/o;->y(Lp6/a;)Ljava/util/List; · 0x0012–0x007d`.
- **`instantCraft`** (`Lo7/e;->C0:Z`): `g.a = dna.instantCraft && (requestFlags & 1) != 0`; when set, `Entity.t` skips
  **all** ingredient/tool checks. The normal client path sends flags = 0; `RecipeWindow.p1` sends 1.
  `CraftTask.java · Ln8/c;->e(...) · 0x0036–0x0043`; `Entity.java · Lk8/d;->t(...) · 0x0031–0x0035`;
  `RecipeAction.java · Ls6/p;->k(F, F)V · 0x0013–0x0025`, `->E(B)V · 0x0044`; `RecipeWindow.java · Ly6/a0;->p1()V · 0x0003–0x0006`.
- **`recipePriority`** (`Lo7/e;->p0:S`, default 32767): sort key of the craft list — ascending, ties by DNA name.
  `PlayerAction.java · Ls6/o$a;->a(Lk7/f;, Lk7/f;)I · 0x0000–0x0018`.
- **Tool durability** = the item's own `health` (starts at `maxHealth`): −1 per player hit (§4), −1 per cast shot,
  −1 per craft, −1 per extraction; at 0 it breaks (drop + event 29). `Entity.java · Lk8/d;->N(I, Lk8/d;)V · 0x0000–0x002b`;
  `ExtractTask.java · Ln8/i;->b(Lk8/d;, F)Z · 0x0010–0x001d`.
  (The basic tools also carry `expire 5`, i.e. 5 minutes: `StoneAxe` 100 hp, `StonePick` 50, `StoneSpear` 40, `Club` 30.)
- **Stacking**: slots are bytes; `0 … container.size−1` are inventory slots, `−1` head, `−2` torso, `−3` legs,
  `−4` hand, `−5` feet, `−128` none. A slot holds `dna.stack` items **only in a "stash" container**
  (`container.stash == true`, the player's inventory); otherwise 1 per slot. Free capacity of a slot =
  `stack − itemsInSlot` (stash) or 1 (empty) / 0 (non-stash, occupied). Placement (`l(dna)`) scans inventory slots
  and prefers an existing stack of the same DNA, then the first empty slot; `s(dnaId, n)` returns up to n matching items.
  `c(slot, n, dna)` — "would n of that record go into the slot?" — says yes to **any n for an empty slot** (0x0004),
  and for a slot that holds the same record when its free capacity is at least n. `TransferTask.d` asks it once for
  the whole lot (0x00f5); `TransferTask.b` then moves the items one by one through `Entity.L0`, each only while the
  slot is not full (`Entity.x` 0x0054–0x0064), and what does not go stays where it was.
  `EntityContainer.java · Lp7/d;->e(B)I · 0x0000–0x001b`, `->l(Lo7/e;)B · 0x0000–0x002b`, `->c(B, I, Lo7/e;)Z · 0x0000–0x001f`,
  `->m()I · 0x0000–0x000a`, `->r()Z · 0x0000–0x000f`, `->o()Z · 0x0000–0x0014`, `->s(I, I)Ljava/util/List; · 0x0000–0x002a`.
- **Extraction** (`extract`, `Lo7/h;`: `a` the records it brings up, `b` the chance, `c` the terrain it works on —
  in the shipped table `bamboo_cup` and `bucket` bring `water` from `Lake` (7) at 100, `stone_pick` brings
  stone ×3 / spider from `Rocks` (10) at 10, `iron_pick` stone ×3 / iron ore / spider at 20):
  - selecting — `InputActions.a(x, y) 0x0000–0x0025`, called by `InputActions.e 0x0010–0x002b` when the tap took
    no entity: the item of the player's hand, when its record has `extract` and the terrain at the point
    (`Terrain.a`: the coordinates cut to integers) has the id `c`, becomes the selection; the tap walks there as
    any tap on the ground does. `PlayerAction.x 0x007b–0x0097`: for that selection the list is **Extract** alone.
  - `ExtractAction.k(x, y)` (`Ls6/h;`): the action cool-down (`Ld6/a;->S`) is set to the tool's `rate`; message 28
    with the tool's id and the point — the tapped point for a double tap, the last tap's (`Ld6/a;->z`) for the
    button (`ActionButton$a.l 0x0042`).
  - `ExtractTask.e 0x0015–0x002f`: a tool without `extract` is refused; the task is the walk to the point (`M0`).
  - `ExtractTask.b 0x0010–0x0178`, once there: the item of the hand loses 1 health (`Entity.N`); success when
    `randint(0, 100) ≤ extract.b` (else the tool's event 24); a random record of `extract.a`. If the **tool**
    has a container and the product has the `pick` action (`d 0x0000–0x0013`), the product is created and put
    into the tool's own container (`tool.M.l(product)`, `tool.L0`) — no slot → the player's event 16 and
    nothing; on success the tool's event 5 and the player's objective event 5 (`Extract`) with the tool's
    record. Otherwise it is created on the ground at the player ± 0.5 if `Entities.l(record)` allows (else
    event 24), with the tool's event 5 and no objective event.
  - The remake: `src/sim/tasks.js` `ExtractTask`, `src/sim/player.js` `toolFor`. The button's cool-down is §7f.
    The page says in a line of text what came up, that nothing did, or that the tool is full.
- `expire` on food = minutes until it disappears (§5).

---

## 7b. Objectives

- **Data**: a map's `<objective>` elements, in order (`WorldConfig.java · Lq8/d;-><init> · 0x0205–0x0225`). Attributes
  (`Objective.java · La8/a;-><init>(XmlReader.Element) · 0x0000–0x00c0`): `id`, `icon` (a DNA name), `dnas` (DNA names,
  lower-cased, split on spaces), `autoHide`, `highlight`, `highlightDna`, `wave`, `reward` (read, never used by the
  manager), `on` (default `None`) and `fail` — both a reaction name, of which the first is taken; an unknown name
  throws.
- **Reaction numbers** (`Reaction.java · Lg8/h;->a · 0x0000–0x027f`): CRAFT 1, SWITCH 2, VIEW 3, ROTATE 4, EXTRACT 5,
  STASH 6, STRIP 7, EQUIP 8, ATTACK 9, HIT 10, DROP 11, PICK 12, CONSUME 13, DEAD 14, HEAL 15, DENIED 16, RESPAWN 17,
  CRAFTED 18, MODIFY 19, RENAME 20, COMPLETED 21, STUCK 22, FAILED 24, DRAG 25, PURCHASE 27, WAVECOMPLETE 30,
  GAMEOVERWIN 31, GAMEOVERLOSE 32, WAVESTART 33, RANKED 34, LINK 35, ENTER 36, SWING 37, UNAUTHORIZED 38.
- **Manager** (`ObjectiveManager.java · La8/b;`): the objective with `wave` is kept apart (`a`); the others form the
  chain (`c`); a duplicate id throws (`<init> · 0x0035–0x0078`). `k` (`0x0000–0x004d`): the current objective `b` is the
  first of the chain that is not complete; if it is a PICK and the player's container already holds one of its DNAs
  (`EntityContainer.h([S) · Lp7/d;`, any one of them), it is completed at once. `d(player, type, dna)`
  (`0x0000–0x0062`): if a wave is on (`WorldState.p()`, bit 0 of `e`) and the event completes the wave objective, it is
  completed; then, if objectives are enabled, the current one is failed when the event is its `fail` (and it has no
  DNAs or the DNA is one of them), else completed when the event completes it. Completing or failing saves every
  chain objective's flag in the preferences `krafteers.objectives.<map>` and tells analytics the id.
- **What completes** (`Objective.a · 0x0000–0x002a`): the type equals `on`, and — no DNAs listed, or `on` is SWITCH, or
  `on` is PICK and the container holds one of the DNAs, or the event's DNA is one of them.
- **What is shown** (`e · 0x0000–0x000b`): the wave objective while a wave is on, else the current one.
  `ObjectivePanel.java · Lz6/b;->y(F) · 0x0000–0x009d`: when the manager's stamp changes — nothing to show: fade out 1 s;
  else fade out 0.5 s, set the icon (`icon`, else the first of `dnas`) and the text (`objective.<id>` of the
  translations, every `{Name}` replaced by `dna.<Name>`), wait 0.2 s, fade in 0.5 s; with `autoHide`, wait 10 s and
  fade out 0.5 s.
- **Enabled** (`C.java · Ld6/a;->o()Z`): the setting "objectives", and in Story mode also `Ld6/a;->n()`.
- **Who sends events** (`Entity.java · Lk8/d;->X0(B, I)V`: only an entity that is a connected player sends, with a DNA
  id): PickTask 12 (7 when the item was equipped) with the item; TransferTask 12 with the item, only into the actor's
  own container; EquipTask 8; DropTask 11; DragTask 25; SwitchTask 2; ViewTask 3; EnterTask and MountTask 36 with the
  target; LinkTask 35 and ExtractTask with the target; CraftTask 1 with the product; ApplyTask 15 with the **target's**
  DNA, only when the applied item's `modifyHealth > 0`; ConsumeTask 15 when the food's `modifyHealth > 0`, else 13,
  with the food; a kill sends 14 with the victim to its last attacker (`n0 · 0x0013`); a respawn 17 (`S0 · 0x005c`).
  The world broadcasts 33 when a wave starts (`WaveDispatcher.java · Lj8/t;->d · 0x001e`), 30 when one ends (21 when
  `waveIndex <= 0`; `World.t · 0x0055–0x0074`), and 31 / 32 when the state turns to winning / losing (`World.i`).
- **The pointer** (`Highlight.java · Ly6/q;->g1(F, Z) · 0x0000–0x010a`), once a second, for an objective with
  `highlight`: PICK, LINK, VIEW, DEAD → the nearest entity of its `dnas`, else of `highlightDna`; HEAL → the same with
  its own filter; CRAFT → the entity of `highlightDna` when there is one, else the craft button (and the matching
  recipe is remembered); CONSUME → the inventory button; anything else → nothing. The pointer bobs on a sine of
  3 rad/s and eases to its target at 10 per second (`y(F) · 0x0034–0x0064`).
- **Not loaded by the code**: `intro.Story`, `intro.Skip` and every `level.<name>.Story` of the translations. Only
  `level.<id>.Title` and `.Failed` are built (`Level.c`, `BattleCompleteUI`).
- **Emitters** (`Emission.java · Lq6/i;`, `Emitter.java · Lq6/j;->c(Entity, F) · 0x0000–0x0066`, `StateEmitter.java ·
  Lq6/k;`): an `<emit>` or `<cause>` has `rate` (a range, default 1) and `duration`. `rate` is **the time between two
  bursts, in seconds**: a countdown starts at a value of the range, runs down with the frame time, and when it
  reaches 0 the effect plays once and the countdown starts again. With a `duration > 0` the emission is dropped once
  it has run longer than that. The state lists (`Burning`, `Freezing`, …; `Effects.java · Lq6/h;->e`) keep one
  countdown per emission for all entities in that state.
- **Which lists a record takes** (`DnaEffects.java · Lq6/e;-><init>(Lo7/e;)V · 0x000f–0x006d`): the `<fx>` whose id is
  the record's own **name** (`Lo7/e;->n`), when there is one, then every `<fx>` its `fx` attribute names
  (`Lo7/e;->K0`; a name with no list only logs a warning). Nothing else — not the sprite's name, and no list for a
  record with `modifyExplode` (234 of the 235 records have it; only the record named `Explosion` takes the
  `Explosion` list, whose `Dead` shakes the camera). A reaction plays, for each of those lists, the emission the
  list has for that event (`->a(Lp6/a;, B)V · 0x0000–0x0015`).
- **What a tap takes** (`EntityPicker.java · Lr6/b;->b(F, F, F, Lr6/b$a;)Lp6/a; · 0x0000–0x005c`, called with 1.0 by
  `->a(F, F)`): of the entities the client holds — not the player's own, active, with a record, not in a container —
  those that `Entity.O()` allows (`Lp6/a;->O()Z`: the record is `selectable`, and the entity has health or the
  record is `savable`); the one whose position is nearest the tapped point of the world, if the squared distance
  is at most 1. `InputActions.java · Lr6/j;->b(F, F)V` adds 30 px to the tap's y before it is turned into a point
  of the world; `->c()V · 0x0000–0x0040`: the tap selects (`->e()`), and — unless the HUD holds the tap, or what was
  selected is a record with `modifyHealth < 0` and `speed > 0` — asks to move to the tapped point with both
  coordinates **rounded** (message 20), wherever that is; `->d(F, F)V`: a second tap within 200 ms on something
  selected does its first action (`PlayerAction.x`), unless that is the recipe action.
- **The selection mark** (`EntityRenderer.java · Lc7/b;->i(Lp6/a;)V · 0x00c2–0x0100`): `AssetSelection`, at the
  selected entity's position, as large as that entity's sprite plus 0.1 on each axis.
- **Camera shake** (`Effect.java · Lq6/f;->a · 0x0079–0x0091`, `GameCamera.java · Lr6/d;->i · 0x0035–0x009a`): an effect's
  `shake` is a **time in seconds** written to one global; while it is above 0 the camera gets a new random offset
  every 0.03 s, each axis within ±10 (scaled by the time left when that is under 1 s — it is 0.03 after the first
  draw), and follows it at rate 100 instead of 4. No distance test: any shaking effect shakes the screen.

## 7c. Death, going down, respawn

- **A dead entity** (`Entity.java · Lk8/d;->l1(F)V · 0x0034–0x0058`): while the dead flag `G` is set, the frame
  credits the killer (`n0`) and then, **if the record's flags have `savable`** (`DnaFlags.a()`, `Lg8/c;->a`),
  only sets `G = (health <= 0)` and returns — nothing else of its frame runs, and it is not removed. Otherwise
  `m0(false)`. `Entity.E` (0x006e–0x007a) also clears `G` as soon as a change of vitals leaves health above 0:
  a heal puts a downed one back up.
- **Savable records** (data): `krafteer`, `player_1`…`player_4`, `player_male`, `player_female`.
  `battle_krafteer` is not: it dies and is removed.
- **Two tests of "valid"**: `D0` (`Lk8/d;->D0 · 0x0000–0x0018`) accepts a dead entity whose record is savable —
  it is what `ModifyTask.b`, `ReachTask.b`, `World.e`, `Session.d` and `Entity.i0` ask, so a downed one can be
  healed, and is still struck by what was already after it. `E0` / `F0` / `x0` refuse every dead entity — they
  are what the searches for a new target ask (`Entities.p/q/r`).
- **`m0(boolean)`** (`Lk8/d;->m0(Z)V · 0x0000–0x002e`): clears `G`; `m0(true)` sets health and stamina to their
  maximum, the infection to 0 and sends event 15 (Heal) — a recovery on the spot. `m0(false)` runs `f1()` and
  then `S0()` when the record has `respawn`, else `R0()` (removal).
- **The acts** (`ActDispatcher.java · Lj8/a;->d · 0x0095–0x00a4`): act **−5 → `m0(false)`**, act **−6 →
  `m0(true)`**, with no test of the dead flag. The page offers them in the dialog `respawn.Title` ("You are
  injuried!"), `respawn.Description` ("Ask for help, or use one the options below."), `respawn.RespawnNow`
  ("Respawn") and `respawn.RecoverWithAds` ("Recover (Watch Ad)").
- **`f1()`** (`Lk8/d;->f1()V`, 0x0000–0x0078 for the container): chance = the split's `dropItemsChance` when the
  record has a split, else 100. For each carried item: `rand(100) >= chance` → removed; else dropped at
  (x ± 0.6, y ± 0.6), and removed when it cannot be dropped there. Then the record's `drop` entries and its
  split pieces, as for any death.
- **`S0()`** (`Lk8/d;->S0()V · 0x0000–0x005f`): `Z = 1.0` — for one second movement messages are ignored
  (`Entity.J`); the position from `World.e`; reach and tasks cleared; health and stamina to their maximum, the
  infection 0, the counter 0 when `counterMode == 1`; the container cleared; event 17 (Respawn) and the
  objective event Respawn with its own record.
- **`World.e`** (`World.java · Lq8/c;->e · 0x0000–0x0069`): among the entities that pass `D0` and whose record
  is in the respawning record's `respawn` list, the one at the least squared distance → **(x + 1, y + 1)** of
  it, with no test of that cell. Else (0x006a–0x0078) the session's start position when it has one; else
  (0x0079…) a random search along a line from a map edge for a shore cell.
- **Consequence for a battle**, as coded: the game state is the OR of the `gameState` bits of every entity
  that is not removed (§2), and the player's record carries `winning`. A player who is down is not removed,
  so with a player in the battle the state is never exactly `losing`: the krafteer's death does not end the
  battle; only its last wave does (as a win).

---

## 7d. What a tap does

Read from `InputActions.java` (`Lr6/j;`), `EntityPicker.java` (`Lr6/b;`), `PlayerAction.java` (`Ls6/o;`) and its
subclasses, `ActionsPanel.java` (`Ly6/b;`), `GameScreen.d` (`Ld7/b;`). The remake: `src/taps.js`, `src/sim/player.js`
(`actionsFor`, `modifiersFor`, `messageFor`), `src/play.js`.

### Picking (`EntityPicker.b`, `Entity.O`)

Of the entities that are not the player, are active, have a record, are in no container, and whose record is
`selectable` and that are alive — or can be saved (`flags & 4`) — the one nearest to the tapped point, no further than
**1.0** (`0x004f`). A thing no further than the best so far replaces it (`0x0054`), so of things equally near the last
of the list wins. The Hud shifts the tap by 30 stage pixels before it is unprojected (`InputActions.b 0x000e`).

### A tap (`InputActions.d`, `.c`, `.e`, `.g`)

| where | what |
|---|---|
| `d 0x0012` | a tap less than **200 ms** after the one before is the second of a double tap |
| `d 0x0021` | nothing is selected (`Ld6/a;->x`) → the tap settles at once (`c`) |
| `d 0x0027` | second tap, something selected: the first of `PlayerAction.x`'s list is done at the tapped point (`j`); if the list is empty, or its first is a `RecipeAction`, the tap settles instead |
| `d 0x0051` | otherwise: a tap within 1.0 of the point of the last pick (`EntityPicker.c`) waits; any other settles at once |
| `g` | every frame: a tap that waits settles once 200 ms have passed since it |
| `c` → `e` | settling: the tap picks. What it takes becomes the selection, nothing when it takes nothing. `e` returns true only for a pick whose record has `modifyHealth < 0` and `speed > 0` |
| `c 0x0008` | unless `e` returned true (or something is being dragged), the player is sent to the tapped point, each coordinate rounded (message 20) |
| `c 0x0043` | the Hud goes back to its plain state, the inventory panel hides, the craft window's entity (`Ld6/a;->D`) is cleared |
| `GameScreen.d 0x0076` | every frame: a selection that is no longer in the world is picked again at the same point (`InputActions.f`) |

So: one tap selects and walks to the tapped cell — but an enemy is selected and not walked into — and a second tap
within 200 ms does the default action.

### The actions of an entity (`PlayerAction.x`), in order

1. `0x0016` the player is linked into the target (`LinkState.g`) → **Enter** alone (the way out).
2. `0x0029` the target is what the player's `CharState.q` holds (what its ModifyTask is on) → **Cancel** alone.
3. `0x003a` `actions & 1` (craft): `RecipeHolder.a(target, the player's items)` — at most two holders → one
   **Recipe** action each; more → **Craft** (opens the craft window, and walks the player to the station).
4. `0x006f` the target is the craft window's entity, or the player itself → the list ends here.
5. `0x007b` the item in the player's hand has `extract` and *is* the target → **Extract**, and the list ends.
   (`InputActions.a`: a tap on terrain whose record is the hand item's `extract` terrain selects the hand item.)
6. by the bits of `actions`, in this order: pick `2` · **Equip** when the record's `equip` slot is `< 0` · view `8` ·
   link `512` · guard `1024` (not when the target's link state is `2`) · enter `2048` · mount `4096` · switch `4` ·
   rotate `16` · drag `128` · label `64`.
7. `0x0137` consume `32` → **Consume** and nothing more; else `PlayerAction.e`:

### What the player can use on it (`PlayerAction.e`)

- `0x0000` the item in the hand, when `Entity.u(hand, target)` → a **Modify** with it.
- `0x0028` every other item of the container (not the hand's, nor one of the hand's record): an item with
  `actions & 256` (apply) whose `modify` mask meets the target's `group` is an **Apply**; else, when
  `Entity.u(item, target)`, a **Modify** of priority `|modifyHealth|` — a heal when `modifyHealth > 0`, else a blow.
- `0x0094` the first Apply.
- `0x00a1` a target of group `PLAYER`: only when its health is below `maxHealth`, the heal of the highest priority;
  nothing else.
- `0x00c9` any other target: the blow of the highest priority, then the bare hands (a Modify with the player itself)
  when `Entity.u(player, target)`.

`Entity.u(modifier, target)` (client): the modifier's `modify` meets the target's `group`; an item that sits in an
inventory slot needs an `equip` slot of its own; a record with `cast` needs its ammunition in its owner's container;
a modifier with `modifyHealth > 0` does not act on a target at full health.

### What each action sends (`…Action.k`)

| action | message |
|---|---|
| Cancel | 21 (act) with −1 |
| Pick, Consume, Link, Guard, Enter, Mount | 21 with the action's bit and the target |
| Recipe (`E`) | 23 (craft): the product, `min(count, craftable)`, at the tapped point; a recipe that cannot be made opens the shop hint instead |
| Equip | 24 with the target and slot −4 |
| Extract | 28 with the hand item and the point |
| Modify | 29 with the modifier and the target — `ModifyDispatcher.d` drops it when the running ModifyTask already has both |
| Apply | 31 with the item and the target |

On the server: `ModifyTask.e 0x0103` — a modifier that is not the attacker and is not equipped is put into the hand
(`Entity.V(modifier, −4)`); the task fails only when that fails. `EquipTask.d` and `ConsumeTask.d` do not ask that the
item is in the backpack: the player walks to it (`N0`) and equips or eats it where it lies.

### The remake

Follows all of the above, with these differences, each one the remake's own:

- enter, mount and label are shown in their place and refuse ("not in the remake yet"); a double tap does
  the first action the remake has. Link and guard are §7e. Extract is §7 (Extraction).
- the buttons are words, not icons.
- when the tapped point of the ground takes nothing, the 3D body under the pixel is taken (the head of a figure
  stands over the ground behind it). The 30-pixel shift is not applied.
- with the hand recipes open, a tap on bare ground chooses where a product that cannot be carried goes.
- a drag looks elsewhere (the original has a joypad and a target joystick instead; neither is in the remake).

## 7e. Link and guard

`LinkState` (`Lt7/h;`) is part of every entity: `o` the mode (0 none, 1 follows, 2 guards, 4 inside a structure,
8 mounted), `p` the owner's id (−1 none). `e()` = `p ≥ 0 && o == 1`, `f()` = `p ≥ 0 && o == 2`, `i()` = `p ≥ 0`,
`k()` clears it. It is cleared when an entity is set up and when it is removed (`AbstractEntity.h 0x0051`, `.n 0x001d`).

- The actions — `PlayerAction.x 0x00c3–0x00e2`: `link` (bit 512) is always offered, and its icon is another one on
  what is linked to me (`LinkAction.l`: `p == my id`); `guard` (bit 1024) is offered unless the entity's mode is
  already 2. Both send message 21 with their bit, and `ActDispatcher.d` starts a `LinkTask` for either. In the
  shipped table the records with these bits are `Krafteer`, `TamedWolf` and the players.
- `LinkTask` (`Ln8/j;`) — `d 0x0000–0x0042`: a target linked to someone else → refused ("cannot link a linked
  entity"); act 512 → −2 (let go) when it is linked to me, else mode 1; act 1024 → mode 2. `e 0x0041`: the task is
  the walk to the target (`Entity.N0`). `b 0x0010–0x008b`, once there: let go sets `o = 0`, `p = −1` and clears the
  target's chase target, follow target and walk (`F()`, `I()`, `g1()`); else `o = mode`, `p = my id`, and I get
  event 35 (`Link`) with the target's record — what the objectives `on: Link` wait for. So a guard that is told to
  come along is first let go (512 on what is linked to me), and what follows can be posted directly (1024).
- What follows (`Entity.Y`):
  - it does not evade (`0x002b`: evade only when `!i()`);
  - with a `chase` filter, it does **not** search by it. `0x00b9–0x0100`: an owner that no longer exists → `k()`;
    with a valid owner, the nearest entity within `range` that passes `Entity$a` — I act on it (`Entity.w`) and its
    own target (`c0()`, the target of its `ModifyTask`) is my owner or me — else the owner's own target, when it is
    not me, is valid and I act on it. Nothing else is attacked;
  - `0x0174`: the owner is the follow target (`e0`), before the `follow` filter;
  - `i0 0x0110`: a follow target that moves (`speed > 0`) is walked up to (`N0`) once it is `range·0.5` away or more;
    around one that stands, a random cell within ±`range` of it is walked to once it is farther than `range`.
- What guards (`Entity.X`, chosen by `i0 0x0047`): no evade, follow or blocker; food within `actionRange` when
  stamina is under 90 %; then the same owner rule as above (`Entity$b` is `Entity$a` again). `i0 0x0161`: it does
  not stroll. `ReachTask.b 0x002e`: its reach task never moves it — it strikes what comes within reach.
- `ModifyTask.e 0x003f`: an entity never starts on its owner ("cannot modify target … (linked to)").
- `Entities.q` (the target query) — `0x0098`: the query's own test (`Query.f`, the `Entity$a` above) is asked before
  the filter; `0x00b0–0x00c3`: a candidate whose record is the **first record of my `interval`** — what I breed — is
  skipped (a wolf never targets its cub).
- `EntityStats.S1 0x0048`: the panel of what is selected shows an icon when it is linked — one for what follows,
  another otherwise.

### The remake

`src/sim/tasks.js` `LinkTask`, `src/sim/entity.js` `defend` / `chooseGuard`, `src/sim/world.js` `query`. Modes 4 and 8
(inside, mounted) are not there. The card of what is selected says 同行中 or 驻守中 in words.

Two rules of this section were already in the remake and were written the wrong way round; both are corrected with
it. The query kept **only** what the searcher breeds, so every record with an `interval` — hog, wolf, puma, snake,
alligator, shark, crab, rabbit — found no target but its own young and attacked nothing of its own accord. And the
`range·0.5` rule of following was applied to a follow target that stands, the `range` rule to one that moves.

## 7f. The slots of the backpack

`InventoryButton.java · Ly6/s;` is one slot of a container on the HUD (fields: `J0` the entity whose container it
is, `K0` the slot, `S0` how many the slot holds, `Q0` the number shown, `P0` the taps not acted on yet, `R0` how many
a drag carries, `O0` the wait). `n2()` (the slot's content changed) sets `P0 = 0`, `R0 = 1`, `Q0 = S0`.

- **A tap** (`Ly6/s$a;->h · 0x0014–0x005c`): while `P0 < Q0`, the wait `O0` becomes 0.5 s when more than one item
  is still left to ask for (`Q0 − P0 > 1`) and 0.01 s otherwise, `P0` goes up by one, and the label shows what was
  left before the tap. Every frame (`Ly6/s;->y · 0x0000–0x0034`) the wait runs down; when it is over, the window's
  handler is called with the slot — `k2()` is `P0`, the number of taps. So taps add up: n taps move n items, half
  a second after the last one.
- **A long press** (`Ly6/s$a;->d · 0x002d–0x0040`): `R0 = Q0` — a drag of the slot now carries everything in it
  (a sound when that is more than one). **A pan** (`->e`) starts a drag when the slot holds something and no taps
  wait (`O0 ≤ 0`). The gesture listener is libGDX's `ActorGestureListener` with its default times (tap square 20
  px, long press 1.1 s — libGDX's values, not read from this file).
- **Taps on a slot of the player's backpack** (`Hud.java · Ly6/r$e;->a · 0x0000–0x006a`), in this order:
  1. the entity whose window is open (`Hud.S`) has a stash container (`Ly6/r$e;->b`) → `TransferAction(player,
     slot, that entity, −1, taps)` — message 27;
  2. the item's record equips with `(equip & −4) == −4` (any slot from −1 to −4) → `EquipAction(item, −4)` —
     message 24. (`EquipTask.d` asks `Entity.v(item, −4)`, so of these only what equips to the hand goes on.)
  3. the record can be consumed (`actions & 32`) → `ConsumeAction(item)`;
  4. else `player.w(player.x, player.y, S0, slot)` — message 25: the **whole slot** is dropped where the player
     stands.
  There is no menu for an item.
- **Taps on a slot of the container that is open** (`Ly6/r$f;->a · 0x0000–0x0019`): with at least one tap,
  `TransferAction(that entity, slot, player, −1, taps)`.
- **A tap on the slot of the hand** (`Ly6/r$c;->l · 0x0000–0x002f`, `EquippedItemButton.java · Ly6/n;`): when the
  record of what is held has a stash container, `ViewAction(item)` — this is how the water in a cup or a bucket is
  reached. Otherwise nothing.
- **Something dragged onto a slot** (`Ly6/s;->n · 0x0000–0x0031`, `->h · 0x0000–0x0036`): accepted when that
  container is a stash and `c(slot, count, record)` holds. From the hand's slot: `EquipAction(item, slot)` — a slot
  ≥ 0 takes the item off into it (`EquipTask.d · 0x0019–0x002c`). From another slot: `TransferAction(its entity,
  its slot, this entity, this slot, count)`.
- **Onto the slot of the hand** (`Ly6/n;->c2`, `->h · 0x0000–0x0010`): a record with `(equip & O0) == O0` →
  `EquipAction(item, −4)`.
- **Out into the world** (`DropPanel.java · Ly6/k;->h · 0x0007–0x003b`): the point of the ground under the screen
  point 10 pixels above the finger; a slot → `its entity.w(x, y, count, slot)` (message 25, a drop at that point).
- `BackPackButton.h`: the hand's item dragged onto the backpack's button → `EquipAction(item, 0)`; a slot of an
  open container dragged there → a Transfer to the player when it has room.
- **The row of actions waits** (`ActionButton.java · Ly6/a$a;->l · 0x0006–0x0013`): a press while `Ld6/a;->S > 0`
  only plays a sound; else `S = 1.0` and the action runs. `ExtractAction.k` (0x0000–0x0006) sets `S` to the tool's
  `rate` instead — from a double tap too. `GameScreen.d` (0x0045) takes the frame's time off `S`.

### The remake

`src/slots.js` holds these rules; the page (`src/play.js`, `src/hud.js`) and the checks run the same code. The
remake's own differences:

- the backpack is always open at the bottom of the screen (the original opens it with a button), so there is no
  backpack button to drop things on: the hand's item comes off by dragging it onto a slot;
- the waits run on the simulation's clock, not the frame's;
- the head, torso, legs and feet slots are shown and are not buttons (nothing in the table can be worn in play);
- a refused press of the row of actions makes no sound; the row is dimmed while it waits.

## 7g. What takes a cell, where things fall, what a change of record keeps

**A cell** (`Node.java · Lb8/a;`) has its terrain (`o`), a lower slot (`p`) and an upper one (`q`). What the cell
*is* (`r`, set by `F() · 0x0000–0x001a`) is the record of `q`, else of `p`, else the terrain.

- **What takes a slot** (`PathFinder.java · Lb8/c;->s · 0x0000–0x005a`): not what is in a slot of a container; a
  record with a `surface` (a floor: paving, wood floor, deck, raft) takes the **lower** one, whatever its density;
  any other record with a `density` above 0 takes the **upper** one; everything else — creatures, items, seeds —
  takes none. A taken slot changes hands only to something **denser**; otherwise the old thing stays in it.
- **May a record be put on a cell?** (`PathFinder.m · 0x0000–0x0027`; `n` rounds the point and asks `m`): inside the
  map, `r.density < 100`, and the record's `mobility` is 0, or `r.surface` is 0, or they share a bit. A floor's
  mobility has no `ground` bit, so a floor does not go on a floor. Asked by `CraftTask.e`, `DropTask.d` and
  `Entity.u` (a drop), `Entity.I0` (below) and the spawns of the survival mode. **`DragTask.d` does not ask**: a
  thing may be dragged onto any cell.
- **`Entity.e1(record, radius, always, free)`** (`0x0000–0x0082`) puts one entity at `x + uniform(−radius, radius)`,
  the same for y, each held in `[1, size − 1]` — not rounded, and never tried again. `always`: at once. Otherwise
  `free` asks of the rounded cell: `r.density < 100`; the record's mobility is 0 or shares a bit with `r.surface`
  (a cell without a surface refuses it, unlike `m`); the upper slot is empty. Then: a record that starves has no young
  when its parent's stamina is 0 (`0x0063`), and the population's cap holds (`Entities.l`). It is made by
  `World.a` (a random age). The minute block's `interval` (`W · 0x0040–0x0072`) calls it with `free`; a death's
  drops (`f1 · 0x0079–0x00ec`) with the entry's `always`; the pieces of a `split` (`0x00ed–0x0122`, unless it is
  carried) with `always`.
- **A change of record** (`Entity.I0 · 0x0000–0x012f`: a morph, a switch, a splash, a station that becomes its
  product): it leaves its cell first. Carried, and the new record cannot be picked up (`actions & 2`) → it is
  removed (`0x0007–0x002e`). The cell does not take the new record (`m`) → removed (`0x0032–0x00a5`). A new record
  without a container → what the old one held is removed (`0x00a9–0x00d1`). Health and stamina keep their **ratio**
  to the maximum (`0x00d4–0x010b`): a damaged door stays damaged when it is opened.
- **A drop that splashes** (`Entity.J0 · 0x0020–0x0067`): the item changes record *before* it leaves the container,
  so a splash that cannot be picked up (water, blood: both) is removed on the spot.

### The remake

Before this was read, `src/sim/path.js` had the slots the wrong way round: every walker and every item took a cell,
and a floor without density — paving, wood floor, gravel, raft — took none, so it changed nothing. The remake asks
`m` of what is carried only whether it can be picked up (`I0` also asks it of the cell the carrier is on), and a
morph keeps the links and the task of the old record, which `AbstractEntity.h` clears.

## 7h. Particles and effects

- **What a particle record holds** (`GameContext.java · Lr6/e;->h`): `sprite` (default: the record's id), `amount` 1,
  `time` 1, `delay` 0, `fadeInTime` 0, `size` 1, `startSize` 1, `endSize` 1, `offsetX/Y/Z` 0, `velX/Y/Z` 0,
  `gravity` 0, `startColor` white, `endColor` clear white, `light` 0, `interpolation` linear (or `pow2`, `pow4`).
  `minOffset`, `maxOffset`, `minDirection`, `maxDirection`, `minSpeed`, `maxSpeed` are in the data and **never read**.
- **A burst** (`ParticleEffect.java · Li7/b;->b`): the whole part of min + (max − min) × random particles. Each is at the
  entity plus `offsetX/Y` × the entity's sprite size, at the entity's height + the effect's `height` + half the sprite
  + `offsetZ`; its size is `size` × the effect's `scale`; `attach` makes it follow the entity.
- **A frame** (`->d`): first the delay, unseen. Then e = interpolation(age / time); upward speed −= `gravity` × dt;
  place += speed × dt; size × lerp(`startSize`, `endSize`, e); colour lerp(e), its opacity × age / `fadeInTime` while
  younger than that. `pow2`/`pow4` are libGDX's `Pow`, in and out.
- **An effect** (`Effect.java · Lq6/f;->a · 0x0039–0x00ea`): its particles, then `vibrate` (seconds), `shake`, `flash`,
  and one of `wobble` (preferred) or `bounce` — each a range, drawn once. `wobble` is a time: for so long the sprite's
  width and height are SwingOut(2, 10, 5, 0.35)(age / time) (`WobbleEffect.java · Lq6/l;`). `bounce` is a time too: the
  thing hangs 1 − BounceOut(3)(age / time) higher (`BounceEffect.java · Lq6/d;`).
- **`on`** may name several events, separated by spaces (`Reaction.java · Lg8/h;->a`). A `<cause>` is put on the other
  entity's emitter, for `duration` seconds (default 1). An entity runs at most **10** emitters (`Lq6/j;->a · 0x0002`).
- **The states** (`Effects.java · Lq6/h;->g`): Freezing (< −1), Burning (> 50), Infecting (infection > 0) and Injured
  (health ≤ 0 and the record is `savable`) are tested independently; each has one countdown for all entities, run
  down before the frame and started again after it (`StateEmitter.java · Lq6/k;->b`, `->c`, `->d`).
- **Footsteps** (`EntityRenderer.java · Lc7/b;->q · 0x0045–0x007a`, `Entity.java · Lp6/a;->y · 0x0013`, `Effects.d`):
  while a walker's displacement is above 0.005, its frame is round(sin(212.06 × M) + 1), where M sums displacement ×
  dt (`c0 · 0x004f`); each time that becomes 0 the ground's `<footsteps>` plays. The ground's list is the one with
  the ground's own **name** (not its `fx`), and nothing is heard more than 5 above the ground's height. The player's
  displacement is its speed × 0.02 (`f0 · 0x0025–0x0032`), another's speed × dt on both axes (`Lz7/a;->a`): at 60
  frames a second, 4.2 and 5.0 radians for each cell walked.

## 7i. Sounds

- **An effect's sound** (`Effect.java · Lq6/f;->a`): one of its `sounds` by chance, at `volume` (default 1) × (1 − d² / 81),
  d the cells between the entity and the listener: silent from nine cells on, never above 1, with no side. The same file is
  not played twice within 100 ms (`SoundHolder.java`).
- **Who reacts** (server `Entity.java · Lk8/d;->P0`, `->Q0`; client `Lp6/a;->M`): a blow — the tool its Attack, the target its Hit;
  mending — tool and target their Heal; a burst — the victims their Hit, what bursts its Attack; drawing water — the tool its
  Extract or Failed, its holder Denied when it is full; what is put down its Drop; switching, dragging — the target.
- **Who is heard of** (`Lk8/d;->A`): what the player carries, and of what others carry only what they wear or hold. A thing in a slot
  of a backpack gets no frame (`GameScene.java · Lr6/g;->N · 0x00bb`), so it reacts to nothing; what is held is where its
  holder is (`Lp6/a;->c0 · 0x0029`) and emits as it would on the ground. An entity plays the last reaction of a frame,
  except Dead, which plays at once (`M · 0x000a`).
- **The country** (`Environment.java`): while a wave is on, Wave; else by the hour h = minute of the day / 360 — Night for h < 0.8 and
  h ≥ 3, Day between. On a change the music changes; each of the list's emissions sounds every `rate` seconds, at the camera.
- **Music** (`Sounds.java · Lj7/d;->l`, `->o`): at 0.2 of full volume; a new piece rises over four seconds (0.25 a second) while the old
  one falls, then the old one stops. Day and Night play once, Wave over and over.
- **The interface** (`Sounds.j`, `.k`): Click1 on a button, LongPress1 on a long press of a slot. Two settings: music, sounds.

### The remake

- the sounds are its own (README); the weather lists (Rain, Storm, Snow, Blizzard) and their thunder have nothing to play them;
- every reaction is played, not the last of a frame; a reaction of a thing in a backpack is lost, where the original keeps
  the last one until the thing is taken out;
- the listener is the player (the original's camera stands on it); a click sounds on every button that has an action.

## 7k. The HUD of a story: the wave button, the map, the icons

- **The wave button** (`WaveButton.java · Ly6/h0;`): shown in a land that has waves (`levels.end > 0`) to the player whose
  own session it is (`y · 0x0021–0x0027`; `GameSession.g`: the host is "localhost"); it slides in from the left while a
  wave can be called (`l1`, §5 "Early start") and out when not (`y · 0x002e–0x004b`). It says the time to the next wave,
  `max(next − total, 0)` as m:ss. A press sends the wave request (`h0$a.l · 0x0012–0x0027`); in a battle (mode 7) it
  does nothing. An objective whose `on` is WaveStart (33) points at it (`y · 0x0062`, `Highlight.e1`).
- **The map** (`MiniMap.java · Ly6/y;`, `MiniMapTexture.java · Ly6/z;`): visible while the player's container holds record 110,
  the Map (`y · 0x0011–0x0030`). A 140-pixel square at the top right with the whole land, one pixel a cell in its
  record's colour, at twice the square's size (`T1`), turned 45°, moved by the player's place
  (`y · 0x003a–0x0082`). On it, upright and 10 pixels wide, the icons of at most 64 entities whose record's `visibility`
  is "always" (`GameScene.N · 0x00ad`).
- **A record's colour** is stored A B G R (`DnaUtils.java · Lk7/b;->a · 0x0002–0x001a`: red is the lowest byte).
- **An objective's icon** is its `icon` record's, else the first of its `dnas`, else none (`ObjectivePanel.java · Lz6/b;->T1`).

### The remake

`src/minimap.js`, `Simulation.canCallWave`, `Hud.call`. The map is turned the way the remake's camera looks. The pictures on the
tiles (`src/icons.js`) are drawn from the models the game shows, not the original's sprites; a record without a
model keeps the first characters of its name. Until this the sheet's colours were read with red and blue changed over, so
the sand was pale blue and the sea's bed brown.

## 7j. Saved games

- **What is written** (`World.java · Lq8/c;->c`): two files per map, `<map>_state.data` (`WorldStateSerializer`: the clock, the
  wave's number and when the next is due) and `<map>_entities.data`, every entity (`EntitySerializer`, `Lk8/f;->i`): its number,
  record, position, life (the four vitals as whole numbers, the counter, the flags), what holds it and in which slot, whom
  it is linked to; a player's name. No task, path, target, timer, wave list or projectile's flight: a loaded world decides anew.
- **When** (`Game.java · Lh8/a;->run`): every 200 seconds of play (`0x0059–0x006f`), when the server stops (`0x00ae`), when the game goes to
  the background (`GameScreen.java · Ld7/b;->a`: pause and save), and when a world has been made (`World.f 0x01a0`).
- **Reading it** (`World.m`, `.l`): when both files are there the world is loaded, else made new. Then what is held goes back into
  its holders (`Entities.k`); a player that joins gets back the entity with its token (`World.j 0x019a`).
- **Throwing it away** (`C.d`: both files and the map's objectives): "Restart" in the Story dialog, after "Are you sure you want to
  delete the current and start a new game?" (`StartLevelDialog$c`); a Battle started from the menu, always (`MatchMaker.c 0x0026–0x002b`);
  playing a game again (`GameManager.a`). The Story dialog says "Start game" without a saved world, "Continue Game" and "Restart" with one
  (`StartLevelDialog.o1 0x006a–0x0092`). Restart only throws away; the dialog then offers "Start game".
- **Objectives** are kept per map in the preferences `krafteers.objectives.<map>`, at once when one is complete.

### The remake

- one `.dl` sheet per map in the browser's storage, by the engine's `@holtjs/stage/save` (src/saves.js), with one copy of the sheet
  before it; the objectives are in it, so they are written with the world and not before it;
- "to the background" is the page hidden or left, so a refresh writes the game and goes on with it, a battle too;
- it also keeps the wave's list and how far it is: the original makes the wave again, which in a battle would call it twice;
- an arrow in flight lies where it was, as in the original; a bolt that ends with its flight is gone;
- a battle that is over is not kept.

## 8. Unknown / not established

- The exact **A\* cost function** of `PathFinder.c`/`d` (not disassembled; only the call sites and the
  `pathfindRange` / `smart` arguments are known), and the client-side camera follow/zoom (only the 18.18-tile
  viewport width is fixed in `GameCamera`).
- Tried and found absent: knockback (§4); any wave reward in the game logic (§2); any use of `excludeDnas` in
  `WaveGenerator`; any assignment to `Lp6/a;->g0`; any write to `WorldState.a` other than 1.0.

## 8. Where the remake leaves the original, at its owner's word

- **The player's pace** is twice the original's (`PLAYER_PACE`, `src/sim/entity.js`), and so is that of whoever comes
  along. The original's player is at the record's 4 × 0.3 = 1.2 cells a second (§3).
- **The player's walk** goes straight from node to node (`follow`, `src/sim/path.js`). The original's count of the path
  takes it that a walker sets out from the middle of its cell; one that does not shuffles over a node, a frame each
  way, until the count is through. The original's client does not show it: it moves its own player by itself.
- **What works by hand works close by** (`touches`, `src/sim/tasks.js`): the true distance to the target is at most the
  record's `actionRange`, or the target fills a neighbouring cell. The original counts cells below a radius of 2
  (`round(max(|dx|,|dy|)) ≤ r`, §3), so a hand with 1.1 hits up to 2.1 cells away across a corner. An attacker
  that has to come close looks for its way four times a second instead of once.
- **Keys and a stick** push the player (`push`, `src/sim/entity.js`), after the original's `JoyPad`
  (`JoyPad.java · Ly6/v;->y(F)V`): there a push of `speed · 0.01` a frame on a round body of radius 0.25.
- **The row of actions** stands over the selected thing, with how much of it is left; the original's is at the bottom.
- **Fences and walls** turn corners by themselves (`joinedShape`, `src/props.js`). In the original the player turns a
  piece, or switches it for its corner.
- **The guide** (`src/guide.js`): the spotlight, the arrows on the ground and the steps of an objective. The
  original has the arrow over the thing and the highlighted button (`Highlight`, `Ly6/q;`).
- **On a longer screen** than 16:9 the camera shows more of the map (`cameraPose`, `src/render.js`): the original's 18.18 cells
  across would be larger there.
- **A fire glows by day** (`glow`, `src/night.js`). The original's lights add nothing while the hour's colour is full.
