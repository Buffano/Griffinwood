# Griffinwood Village — SPEC v20 (Large)

Base: v19 (live, 114 eggs). Working copy `/home/claude/griffinwood-site-v20/`.
Standing rules: original art only (nods in words), cozy + humorous, day/dusk/night variants, bubble cap 3, plain scripts on global `GW`,
fail soft (feature-check cross-module calls, text fallback if a target room is missing), door keep-clear (no idle spot within 0.9 cell
of a door), walkers never inside furniture, egg glints = small gold sparkles, clear to find. Match the look of the existing
Academy rooms (interior-classrooms.js, interior-courtyard.js) and Royal Wing rooms (interior-bedroom.js, interior-tower.js).

## Owners (disjoint files — touch ONLY your own)
| Agent | Files |
|---|---|
| **A — Classrooms** | `js/interior-staircase.js` (two new arches), `js/interior-classrooms2.js` (NEW) |
| **B — Greenhouse + maze** | `js/interior-courtyard.js` (new far-end door), `js/interior-greenhouse.js` (NEW) |
| **C — Royal tower** | `js/interior-bedroom.js` (wing stair target), `js/interior-tower.js` (stair-down target), `js/interior-tower2.js` (NEW) |
| **Lead** | `index.html`, `js/journal.js`, `js/audio.js`, `js/world.js`, wiring, tests |

Each agent: headless renders with a stubbed Phaser (see `review/` harnesses; walk tests like review/walk-test.py), 2+ look-and-improve
rounds saved under `review/v20-<agent>/`, `node --check` every file, finish with `review/v20-<agent>/NOTES.md` (room keys, eggs,
Bestiary ids, script-tag position, anything the lead must wire). Each room registers eggs via its own `EGGS.push`/statics pattern like
existing rooms; the lead adds the same ids to index.html EGGS and journal.

## A — Two new classrooms off the Great Staircase
Add two new arches in the Great Staircase (wherever they fit cleanly without overlapping the existing arches, house doors, notice
board or courtyard gate). Both noZone rooms with a STAIRS door back to `'staircase'`; lessons by day (teacher + 4–6 students walking
the classroom A* grid like interior-classrooms.js), at night empty except a creature or two.
- **`class-runes`** "Runes and Riddles": desks carved with glowing runes that talk back (click → riddles and sulks), a chalkboard of
  riddles, a rune-circle on the floor, teacher **Professor Quillon Ashgrave** (owlish, speaks only in questions).
  Eggs: `runes-sulking-desk` (a desk that refuses to answer until you say please), `runes-chalk-riddle` (a riddle whose answer is
  written upside down under it), `runes-lost-vowel` (a vowel that escaped a rune and is hiding behind the bookcase).
  Bestiary: `rune-moth` (night, flutters around the rune circle).
- **`class-music`** "The Music Room": enchanted instruments rehearsing on their own (a harp, a tuba, drums, a violin on a stand),
  sheet-music stands, a small practice-room corner, teacher **Maestra Lyra Bellweather** conducting.
  Eggs: `music-shy-tuba` (a tuba that only plays when nobody looks), `music-metronome-nap` (a metronome asleep, ticking slower and
  slower), `music-harp-hums` (the harp hums along to whatever you click).
  Bestiary: `chord-cricket` (night, plays one perfect chord).

## B — Greenhouse and hedge maze beyond the Academy Courtyard
Add a door/gate at the far end of the courtyard (keep the courtyard's existing layout, walkers and eggs working).
- **`greenhouse`** "The Glasshouse": iron-and-glass walls (sky visible through the panes, weather-aware like the courtyard), potting
  benches, odd plants (a grumpy fern, singing bulbs, a tomato with opinions), a student with a watering can, a head gardener
  **Mistress Hollyhock Fenn**. Door back to `'courtyard'`, second door on to `'hedge-maze'`.
  Eggs: `green-grumpy-fern`, `green-tomato-confession` (a tomato that confesses it is a fruit), `green-weather-dome` (a tiny
  weather inside a jar on the bench: a cloud raining on one seedling).
  Bestiary: `glass-snail` (a snail with a see-through shell, on the panes).
- **`hedge-maze`** "The Hedge Maze": open-air, tall clipped hedges as walls, a few walkable paths with dead ends, a hidden centre with a
  sundial and bench, topiary animals. One student lost in it by day (wanders), the maze-keeper hedgehog at night.
  Eggs: `maze-centre-sundial` (centre: the sundial tells time in excuses), `maze-signpost-lies` (a signpost that points every way),
  `maze-topiary-wink` (a topiary griffin that winks). Door back to `'greenhouse'`.
  Bestiary: `maze-hedgehog`.

## C — Royal Wing tower: two in-between levels
New route: Royal Wing hallway's tower-stair arch → **`tower-study`** → **`tower-quarters`** → existing **`royal-tower`** (lookout).
Down: lookout → quarters → study → wing (`'royalhall'`). Update interior-bedroom.js (stair → `'tower-study'`) and interior-tower.js
(stair down → `'tower-quarters'`), with fallbacks to the old targets if the new rooms are missing.
- **`tower-study`** "The Tower Study": round-feeling stone room, map table, a big globe, a ladder against floor-to-ceiling shelves, a
  reading chair by a narrow window, a writing desk. The Dowager Countess Hesper Quill reads here by afternoon (she already exists in
  interior-royal.js; draw her in the same style). Stairs down (to wing) and up (to quarters).
  Eggs: `study-globe-spin` (spin the globe; it stops on a place that is not on any map), `study-ladder-shelf` (the ladder rolls along
  the shelf on its own to fetch a book nobody asked for).
- **`tower-quarters`** "The Tower Quarters": court sleeping quarters: a four-poster, a trunk, a washstand, a guard's cot by the stair,
  a small hearth. By night a court member asleep and the guard dozing; by day a maid making the bed. Stairs down (study) and up (lookout).
  Eggs: `quarters-tiny-crown` (a tiny crown on the bedpost, for the bed), `quarters-guard-bear` (the guard's cot has a teddy bear in
  a matching helmet).

## Lead
EGGS + journal (riddles, FALLBACK, 16×16 ICONS), Bestiary entries (rune-moth, chord-cricket, glass-snail, maze-hedgehog),
audio ROOM_KEYS (class-runes/class-music/greenhouse/hedge-maze/tower rooms can reuse existing beds), script tags, winter tune.
New egg total: 114 + 16 = **130**.
