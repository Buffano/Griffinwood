# Griffinwood Village — SPEC v19 (Large)

Base: v18.2 (live on GitHub Pages, 93 eggs). Working copy `/home/claude/griffinwood-site-v19/`.
Standing rules: all art and characters original (nods only in words); cozy + humorous; day/dusk/night variants; bubble cap 3;
plain browser scripts on global `GW`, Phaser 3.80.1, no build step; fail soft (`try/catch`, feature-check every cross-module call);
door keep-clear (no idle spot within 0.9 cell of a door); egg glints = small gold sparkles, clear to find.

## Owners (disjoint files — touch ONLY your own)
| Agent | Files |
|---|---|
| **A — Pirate Isle map** | `js/pirate-crew.js` (NEW, write FIRST), `js/pirate-isle.js` (NEW), `js/pirate-life.js` (NEW), `js/pirate-visit.js` (NEW), `js/ferry.js` |
| **B — Pirate interiors** | `js/interior-pirate.js` (NEW) |
| **C — Rimeveil expansion** | `js/rimeveil.js`, `js/rimeveil-fox.js`, `js/rimeveil-lake.js` (NEW, optional) |
| **Lead** | `index.html`, `js/journal.js`, `js/audio.js`, `js/world.js` (winter speckle fix), wiring, tests |

Each agent: headless renders with a stubbed Phaser (see `review/` harnesses from earlier versions) and **2+ look-and-improve rounds**,
saved under `review/v19-<agent>/`. Finish with a short NOTES.md (API, spots, egg ids, anything the lead must wire).

---

## 1. Pirate Isle — "Saltfang Key" (Agent A)
Third sea map. World offset **OX = 18000, OY = 0** (village 0, Brinehaven +6000, Rimeveil +12000). Grid about 30×22.
Look: sun-bleached sand, palms, rocky teeth, darker teal water than Brinehaven, rope bridges, tar-black timber, red/gold sails.

**Content outdoors**
- **Ferry landing** (spot `ferry-landing`, tap → `GW.Ferry.sailBack()`), plank dock.
- **Captain's ship "The Purring Tempest"** moored at a long jetty: tall hull, red sails with a gold lion-paw emblem (original),
  gangplank spot `ship-gangplank` → `GW.Interior.go('pirate-deck')`.
- **Smugglers' tavern "The Crooked Cutlass"** exterior (driftwood + barrel walls, lantern, swinging sign) door → `'pirate-tavern'`.
- **Treasure cave** mouth in a rocky headland (skull-ish rock that is clearly just a rock with two puddles), door → `'pirate-cave'`.
- **Lighthouse of Lies**: a crooked wooden tower on a rock spit, its "lamp" is a lantern behind painted glass; door → `'pirate-lighthouse'`.
  By night its beam swings the WRONG way (toward the rocks).
- **Shipwrecks (user request, required):** at least **4 wrecks** in the water around the isle, parts sticking out — a bow pointing up,
  a snapped mast with a tattered sail, a half-sunk stern with a cabin window, ribs of a hull on a reef; plus floating barrels/crates.
  Gentle bob/foam, gulls perch on them. Placed where the fake lighthouse beam points (story: lighthouse + pirates caused them).
- Palm trees, a hammock, a plank sign, a beached rowboat, a "WANTED" board, campfire (night).
- 6 outdoor eggs (below). Door keep-clear zones for every door/gangplank.

**API — `GW.Pirate`** (mirror of `GW.Island`):
`world` {cols, rows, iso, depth, blocked, spots, bounds, center, offset, land, cellAt, ferryBerth}, `install(scene, opts)`
(opts same as Island: getTime, eggs, isFound, onEgg, onInfo, onSight), `update(t,dt)`, `enter(o)`, `leave(o)` (leave returns the camera
to the village south pier like Island.leave), `active()`, `ready()`, `on(fn)`, `markFound(id)`, `eggSprites`, `say(gx,gy,text)`, `nightK()`.

**`GW.PirateCrew`** (`js/pirate-crew.js`, write FIRST so Agent B can use it): character sheets in the villager style
(reuse `GW.Sprites._drawChar` where it fits, plus a custom finishing pass). `ensure(scene)` builds textures `gw-char-<id>` (same
frame layout as island-life villagers), `CHARACTERS` list, `paint(id)` → canvas for headless previews.
- **Captain Roarick Goldmane** (`roarick`) — an anthropomorphic lion: big golden-russet mane, broad muzzle, round ears, tufted tail,
  long red captain's coat with gold buttons, tricorn, a knitted scarf. Original design; the nod to a famous card game's lion
  planeswalker is in WORDS only (e.g. a line about "walking between planes, mostly gangplanes"). Personality: dramatic softie —
  thundering speeches, secretly loves tea, knitting and naps.
- **Pirates** (4): `bosun-marla` (one-eyed bosun, swears by tide tables), `cookie-flint` (ship's cook, ladle cutlass),
  `pip-scuttle` (young lookout, always in the wrong place), `old-tarbeard` (retired, sells maps that are all of the same rock).
- **`parrot`**: Squawkins, the parrot quartermaster (does the books).

**`GW.Pirate.life`** (`js/pirate-life.js`): captain + pirates walk daily routes outdoors (ship ↔ tavern ↔ beach), night positions
(campfire / tavern / ship), click → info `{name, role, activity}`; `list()`, `focus(id)`, `unfocus()`, `inside(door)`.
Creatures (Bestiary ids via onSight): `eyepatch-gull` (a gull with an eyepatch, perches on wrecks), `wreck-octopus` (peeks from a wreck),
`lantern-crab` (carries a tiny lantern along the spit at night).

**`GW.PirateVisit`** (`js/pirate-visit.js`): every few game days the Purring Tempest sails slowly past the VILLAGE harbor out at sea
(behind the piers, never through them), drops anchor offshore for a while; click → info line from the captain. `install(scene,{getTime,onInfo})`, `update`.

**Ferry** (`js/ferry.js`): tapping the sign or boat in the village opens a small parchment picker "Where to?" →
**Brinehaven Isle** / **Saltfang Key** (cancel by tapping outside). `GW.Ferry.sail(dest)` with dest `'brinehaven'|'saltfang'`
(no arg = Brinehaven, backwards compatible). Track where the boat is (`S.where`). `sailBack()` works from either isle.
Crossing vignette caption + Captain Barnaby lines per destination (he is nervous about Saltfang: "Keep your eyes off that lighthouse").
On arrival at Saltfang show info "Saltfang Key · A pirate isle · Tap the ferry landing to sail home."
`GW.Ferry.where()` → null | 'brinehaven' | 'saltfang'.

## 2. Pirate interiors (Agent B) — `js/interior-pirate.js`
All via `GW.Interior.addRoom`, `noZone: true` (entered from the isle via `GW.Interior.go(key)`); exit door returns to the isle (close()).
Use `GW.PirateCrew.ensure(scene)` + textures `gw-char-<id>` for people (fallback: draw simple placeholder if missing).
Ambience: call `GW.Audio.setRoomAmbience(key)` on open, null on close, keys `'pirate-ship'`, `'pirate-tavern'`, `'pirate-cave'`, `'lighthouse'` (existing).
- **`pirate-deck`** "Deck of the Purring Tempest": open-air deck, mast, wheel, cannons, rigging, sea beyond; hatch → `pirate-cabin`; gangplank exit.
  Pip in the crow's nest by day.
- **`pirate-cabin`** "The Captain's Cabin": stern windows, desk with the TREASURE MAP (click: shows the clue), knitting chair, tea set,
  hammock. Roarick here at night (asleep, snoring softly, knitting in lap) and in the afternoon (tea).
- **`pirate-tavern`** "The Crooked Cutlass": barrel tables, a shanty board, arm-wrestling table where an octopus is winning,
  hearth; Cookie Flint behind the bar lane (walks a fixed lane, never on the bar), 2-3 pirates by day/night.
- **`pirate-cave`** "Saltfang Grotto": glowing pools, stalactites, three markers (a ship's bell, a parrot carving, a skull-shaped rock),
  and a chest. **Puzzle:** the cabin map's clue gives the order "First the bell, then the bird, then the bony grin" → tap bell, parrot, skull rock
  in order → chest opens → final egg `pir-cave-treasure`. Wrong order: markers reset with a funny echo line. State: `GW.PirateTreasure.solved()/clear()`,
  localStorage `griffinwood-pirate-v1`. Lead's "Reset Easter eggs" calls `GW.PirateTreasure.clear()`.
- **`pirate-lighthouse`** "The Lighthouse of Lies": a cramped tower room: a lantern behind a painted-moon board, a crank that turns the
  beam toward the rocks, a "SHIPS LURED" tally board, a guilty-looking hermit (Wick Shelley, the keeper, deeply sorry about it all).
Each room: day/dusk/night, 1+ jokes, eggs listed below, keep-clear around doors, walkers never inside furniture.
Bestiary: `parrot-quartermaster` (Squawkins, in the cabin by day).

## 3. Rimeveil expansion (Agent C)
- **Frozen lake + aurora:** a new frozen lake area (extend the map if needed; keep the inn, gate, braziers, fox and everything else working,
  door keep-clear intact). A skating spot where a resident skates figure eights. By night an aurora curtain over the lake (soft animated
  green/violet ribbons, behind the land, additive, subtle). Fish under the ice.
- **2–3 new frost folk** in the Rimeveil villager style, with daily walks, added to `GW.Rim.list()`; e.g. a skating grandmother
  (Granny Floe), an ice-fisher (Sten Holloway), an aurora-watcher child (Lumi).
- **Tail-count shrine:** a small fox shrine with six candle niches; lit niches = `GW.RimFox.tails()` (3→6). Clicking explains in a lore line.
  Its egg `rim-shrine-five-candles` is findable once **5 or more** tails are lit (never require 6 — 6 needs every rim egg).
- Bestiary: `skate-hare` (a white hare that skates).
- 5 eggs (below). Fox tail thresholds stay as is (counts rim-* eggs found).

## 4. Lead
- `index.html`: script tags (pirate-crew, pirate-isle, pirate-life, pirate-visit after island scripts; interior-pirate after other interiors),
  EGGS + PIRATE_EGGS (room 'pirate') install, update loop, villager list for Saltfang, reset → `GW.PirateTreasure.clear()`.
- `journal.js`: riddles, FALLBACK, 16×16 ICONS for all new eggs; Bestiary group `'saltfang'` with eyepatch-gull, wreck-octopus,
  lantern-crab, parrot-quartermaster; `skate-hare` to Rimeveil group.
- `audio.js`: ROOM_KEYS += pirate-ship, pirate-tavern, pirate-cave (creaks + gulls + waves; rowdy murmurs + fiddle hint; drips + echo).
- `world.js`: winter season texture speckle cleanup.
- Handoff doc to v19 + GitHub push workflow.

## 5. Egg ids (fixed — lead wires journal in parallel)
Pirate outdoors (room `'pirate'`):
`pir-wreck-bell` (a sunken ship's bell that still rings the hour, wrongly), `pir-wreck-figurehead` (a figurehead giving directions),
`pir-bottle-letter` (message in a bottle: "Do not rescue until Thursday"), `pir-plank-sign` ("WALK THE PLANK" … "(optional, mind the step)"),
`pir-x-marks-wrong` (a dug-up X with a note "Not here. —Management"), `pir-nest-gull` (a gull in an eyepatch in a wreck's crow's nest).
`pirate-deck`: `pir-deck-tea-cannon`, `pir-deck-knitted-flag`.
`pirate-cabin`: `pir-cabin-five-sleeves` (a sweater with five sleeves in five colours of yarn), `pir-cabin-mane-brush`.
`pirate-tavern`: `pir-tavern-octopus-wins`, `pir-tavern-shanty-board`.
`pirate-cave`: `pir-cave-echo`, `pir-cave-treasure` (puzzle reward).
`pirate-lighthouse`: `pir-lies-painted-moon`, `pir-lies-logbook` ("Ships lured: 7. Ships apologised to: 7.").
Rimeveil (room `'rimeveil'`): `rim-lake-grocery-eights`, `rim-lake-waving-fish`, `rim-aurora-snag`, `rim-shrine-offering`, `rim-shrine-five-candles`.
Total: 93 + 16 + 5 = **114**.
