# tools/re — reading the original's data

These scripts read the original game's package (which is not in this repository) and write the sheets in `data/`.
The package is data: it is only read, never executed. Run Python as `python3 -I` (isolated mode), with paths as
arguments.

## Pipeline

| step | command | gives |
|---|---|---|
| 1 | `python3 -I tools/re/dna-dump.py <pkg>/assets/data/dna.dat <dump>/dna.json` | every record of the content table, with the original's attribute names, enums and references resolved |
| 2 | `python3 -I tools/re/dna-summary.py <dump>/dna.json <dump>/dna-summary.md` | the same as readable tables |
| 3 | `python3 -I tools/re/xml2json.py <pkg>/assets/data/game.xml <dump>/game.json` | `game.xml` as JSON |
| 4 | for each map: `xml2json.py <pkg>/assets/data/maps/<Name>.xml <dump>/maps/<Name>.xml.json`, then `python3 -I tools/re/maps-dump.py <pkg>/assets/data <dump>/dna.json <dump>/maps` | the map's settings, placed things, objectives, terrain grid and outline |
| 5 | `node tools/re/dl.mjs <dump> data` | `data/content.dl`, `data/maps.dl`, `data/game.dl` |
| 6 | `node tools/re/check-data.mjs` | reads the sheets back with `@holtjs/stage/save` and checks them |

`dna-dump.py` carries the enum tables as constants; `enums.py` is what read them out of the DEX
(`python3 -I tools/re/enums.py <pkg>/classes.dex Lg8/a; Lg8/j; …`).

## Reading the code

`dexstr.py`, `dexdis.py`, `kd.py` and `index.py` are a small Dalvik reader: `kd.py <dex> dis <Lclass;> <method regex>`,
`grep <regex> [class regex]`, `xf <field regex>`, `xm <method regex>`, `xs <string regex>`; `index.py <dex> [source-file regex]`.
The DEX is obfuscated but keeps each class's source-file name, so classes can be found by source file (for example
`WaveGenerator.java`). `atlas.py` lists the regions of the original's sprite atlas (names and geometry only).
