# Griffinwood Village — SPEC v21 (Large)

Base: v20 (live, 130 eggs, 47 rooms). Working copy `/home/claude/griffinwood-site-v21/`.
Standing rules (unchanged): original art only (nods in words), cozy + humorous, day/dusk/night variants, bubble cap 3, plain scripts on
global `GW`, fail soft (feature-check cross-module calls; text fallback if a target room/module is missing), door keep-clear (no idle
spot within 0.9 cell of a door), walkers never inside furniture, egg glints = small gold sparkles, clear to find. Match the look of
the existing modules named in each section.

## Owners (disjoint files — touch ONLY your own)
| Agent | Files |
|---|---|
| **A — Mournwhistle Cay** | `js/ferry.js` (third destination), `js/cay.js` (NEW map module), `js/interior-cay.js` (NEW rooms) |
| **B — Saltfang rivals + diving** | `js/pirate-rival.js` (NEW), `js/interior-pirate2.js` (NEW rooms), `js/pirate-isle.js`, `js/pirate-life.js`, `js/interior-pirate.js` (tavern banter only) |
| **C — Practice Grounds + lake** | `js/interior-courtyard.js` (second door), `js/interior-grounds.js` (NEW rooms) |
| **Lead** | `index.html`, `js/journal.js`, `js/audio.js`, `js/world.js`, wiring, tests, preview |

Each agent: headless renders with a stubbed Phaser (see `review/` harnesses and walk tests), 2+ look-and-improve rounds saved under
`review/v21-<agent>/`, `node --check` every file, finish with `review/v21-<agent>/NOTES.md`: room keys, egg ids + room + label,
Bestiary ids + one-line descriptions, script-tag positions, any localStorage key (+ its `clear()` for Reset Easter eggs), audio room
keys you'd like (reuse existing `ROOM_KEYS` where possible), anything the lead must wire. Eggs register like existing rooms/maps.

## A — Mournwhistle Cay (third ferry stop, spooky-silly)
Model on `js/pirate-isle.js` / `GW.Pirate` (map at world offset **+24000**, `GW.Cay` with the same enter/leave/isHere API the ferry uses).
- `js/ferry.js`: picker gets a third button **"Mournwhistle Cay"** — "Captain Roarick sails you there. He insists he is not scared."
  Sea crossing lines for the Cay (out/back) with Roarick at the helm getting jumpier as fog rolls in; a foggy, green-tinted sea
  variant in `drawSea` for dest `'cay'`. Keep Brinehaven/Saltfang behaviour identical.
- `js/cay.js`: a small foggy sandbar isle: a crooked jetty, a beached ghost galleon half-buried in sand (enterable), a graveyard of
  driftwood "headstones" with terrible puns, will-o'-wisp lights, a lantern-lit tea table. Day = grey drizzle mist, night = green glow.
  Characters (original): **Captain Wispwell Ninefog** (a ghost captain who is very bad at haunting, apologises after every "boo"),
  **Grizelda Gloam** (cheerful skeleton landlady who keeps losing her jaw), and **Captain Roarick** pacing the jetty, jumping at shadows.
  Eggs (room `'cay'`): `cay-headstone-pun` (a driftwood headstone: a pun so bad it haunts you), `cay-hat-seeks-head` (a tricorne
  drifting around looking for its head), `cay-roarick-hides` (click Roarick at night: he is hiding behind a barrel "on purpose").
  Bestiary: `wisp-crab` (a crab carrying its own lantern).
- `js/interior-cay.js`: room **`cay-hulk`** "The Hollow Hulk" (inside the beached galleon: tilted floor, ghostly parlour, portraits
  whose eyes follow you then get embarrassed, an organ playing itself badly, Ninefog's mirror where he practises "boo").
  Eggs: `hulk-boo-mirror` (Ninefog practising boo; the mirror says boo back and he faints), `hulk-snoring-chest` (a sea chest that
  snores). Bestiary: `boo-bat` (a bat that says "boo" in a very small voice). Door back to `'cay'` (or to the map, as Saltfang rooms do).

## B — Saltfang follow-ups: The Slightly Damp Duchess, the duel, wreck diving
- `js/pirate-rival.js` (NEW, `GW.PirateRival`): a rival ship **The Slightly Damp Duchess** moored off Saltfang (original design: a
  purple-and-teal ship with a very damp-looking figurehead of a duck in a crown). Crew: **Duchess Marisol Drenchwell** (haughty
  captain, always slightly soggy), **Gully Brack** (enormous, gentle first mate), **Wren Splash** (cabin kid, lookout).
  **The cannon duel**: once a day (afternoon, about t 0.42–0.48, and a short dusk rematch about t 0.70–0.72) the Duchess sails out and
  trades cannon fire with Roarick's ship — arcing cannonballs, splashes, smoke puffs, a few comic hits (a hat knocked off, a sail
  patched mid-fight, a cannonball full of socks), crew bubbles shouting insults. Nobody hurt. Aftermath until about t 0.6: patched
  sails, Duchess crew sulking on their deck, Roarick's crew claiming victory on the beach; both captains claim they won.
  A chalk **scoreboard** on the beach that both crews keep correcting.
  Eggs (room `'pirate'`): `rival-duck-figurehead`, `rival-sock-cannonball` (find the sock cannonball on the beach after a duel; if not
  duel time it is still lying there), `rival-scoreboard`.
- `js/interior-pirate2.js` (NEW): rooms **`duchess-deck`** (the Duchess's deck: puddles everywhere, a tea set in a bucket, crew
  life by time of day; reached by clicking the Duchess ship), **`dive-bow`** and **`dive-stern`** (wreck diving: click the bow and
  stern wrecks on the map → short underwater rooms: blue-green light rays, bubbles, a drifting fish school, kelp, the inside of the
  wreck, a way "up" back to `'pirate'`).
  Eggs: `duchess-tea-bucket` (duchess-deck), `dive-octopus-helmet` (an octopus wearing a diving helmet, dive-bow),
  `dive-left-boots` (a treasure chest full of left boots, dive-stern). Bestiary: `lantern-eel` (dive rooms), `seahorse-sentry`.
- `js/pirate-isle.js`: click zones for the Duchess ship and the bow/stern wrecks (keep the existing wreck egg clicks working — e.g.
  egg statics stay on top; whole-wreck click opens the dive with fallback text if the room is missing); call into GW.PirateRival hooks.
- `js/pirate-life.js`: Roarick/Marla/Pip/Cookie react during the duel (on deck/at cannons) and gloat in the aftermath; keep
  indoor/outdoor presence in sync with interior-pirate.js (no one in two places).
- `js/interior-pirate.js`: tavern banter lines about the Duchess (only this; no layout changes).

## C — The Practice Grounds and the student lake (beyond the Academy courtyard)
Model on `js/interior-greenhouse.js` (open-air rooms, sky/weather/time aware) and `js/interior-courtyard.js`.
- `js/interior-courtyard.js`: add a second door/archway (a hedge arch or wooden gate) to **`practice-grounds`**, without disturbing the
  existing garden-door, walkers, eggs or the left door. Text fallback if missing.
- `js/interior-grounds.js` (NEW):
  - **`practice-grounds`** "The Practice Grounds": a duelling lawn with a chalk circle, a target range of straw targets and floating
    rune-targets, benches, a weapons-and-wands rack, coach **Barnaby Thump** (barrel-chested, whistle, loves a pep talk) and 4–6
    students sparring/practising by day on a schedule (A* walkers, give-way, door keep-clear). Night: empty, fireflies, a lone
    student practising in secret. Doors: back to `'courtyard'`, on to `'student-lake'`.
    Eggs: `grounds-bowing-dummy` (a training dummy that bows politely before every duel), `grounds-boomerang-spell` (a practice spell
    that keeps coming back), `grounds-coach-whistle` (the whistle summons pigeons instead of students).
    Bestiary: `target-sprite` (a little sprite that hides inside rune-targets).
  - **`student-lake`** "The Student Lake": open water with rowboats (students rowing by day, slowly drifting), a dock with lanterns at
    night, reeds, a skipping-stones spot, lifeguard **Nessa Reedwell** in a tall chair, a boathouse door.
    Eggs: `lake-endless-skip` (a stone that skips forever, it has been going since Tuesday), `lake-rowboat-row` (two rowboats arguing).
    Bestiary: `lake-noodle` (a very shy long-necked lake creature, only its head peeks up, mostly at dusk), `dock-frog`.
    Doors: back to `'practice-grounds'`, and to `'boathouse'`.
  - **`boathouse`** "The Boathouse": oars, hanging life rings, a half-built boat, a noticeboard of rowing rotas, an old boatwright
    **Osric Plank** by day. Egg: `boathouse-oar-names` (every oar has a name and a grudge). Door back to `'student-lake'`.

## Lead
Wire all eggs into `index.html` EGGS + script tags, journal riddles/icons/groups (`['grounds','The Grounds']`, `cay` group, and
Saltfang additions), Bestiary creatures, audio branches for new room keys (fog/ghost bed for the Cay, underwater bed for dives,
reuse outdoor beds for grounds/lake), Reset hooks for any new storage. Target about 148 eggs, about 55 rooms.
