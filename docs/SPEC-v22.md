# Griffinwood Village — SPEC v22 (Large)

Base: v21 (live, 147 eggs, 54 rooms). Working copy `/home/claude/griffinwood-site-v22/`.
Owner choices: ship all together as v22; about 6 new eggs; Gearworks → Hall of Stopped Clocks gated by a Journal riddle;
cellar under the Hulk is a sunken treasure cellar (not a crypt); Duchess crew visits the village once a day in the morning;
Cay headstones become driftwood signposts; captain's bed becomes a giant round cat cushion.
Standing rules (unchanged): original art only (nods in words), cozy + humorous, day/dusk/night variants, bubble cap 3, plain scripts on
global `GW`, fail soft (feature-check cross-module calls; text fallback if a target room/module is missing), door keep-clear (no idle
spot within 0.9 cell of a door), walkers never inside furniture, nobody in two places at once, egg glints = small gold sparkles.
**Nothing spooky:** no graves, skulls-as-decor, coffins or tombstones anywhere new.

## Owners (disjoint files — touch ONLY your own)
| Agent | Files |
|---|---|
| **A — Fixes** | `js/cay.js`, `js/interior-pirate.js`, `js/ferry.js` |
| **B — Beyond the Mainspring Door** | `js/interior-dungeon3.js` (door hook only), `js/interior-gearworks.js` (NEW) |
| **C — Cellar + Duchess visit** | `js/interior-cay.js`, `js/pirate-rival.js`, `js/duchess-visit.js` (NEW) |
| **Lead** | `index.html`, `js/journal.js`, `js/audio.js`, wiring, tests, preview |

Each agent: headless renders with a stubbed Phaser, walk tests, 2+ look-and-improve rounds under `review/v22-<agent>/`,
`node --check` every file, finish with `review/v22-<agent>/NOTES.md` (room keys, egg ids + room + label, Bestiary ids, script-tag
position, localStorage keys + clear hook, audio keys wanted, anything the lead must wire).

## A — Fixes
1. **Cay headstones → driftwood signposts** (`js/cay.js`): replace `artHeadstone` with a leaning driftwood signpost (1–2 painted
   boards, rope-tied, a gull or lantern on some). Rename the area "The driftwood signposts" / "Signpost Corner". Rewrite the
   `LINES.headstones` lines as signpost jokes (no "here lies", no R.I.P.). Keep egg id **`cay-headstone-pun`** (saved progress) but
   change its text to a signpost pun and its label to "A truly terrible signpost". Ninefog/Grizelda routine acts updated
   ("Practising 'boo' on a signpost", "Straightening the signposts"). Keep the `graves` layout data (positions/blocking) under a new
   name if convenient; `Cay._art.headstone` → `Cay._art.signpost`.
2. **Purring Tempest cabin bed** (`js/interior-pirate.js`, room `pirate-cabin`): remove the wall hammock; add a **giant round cat
   cushion** (plush ring bed, red and gold, a knitted blanket, a paw-print pillow) on the floor in the front-left corner (blocks
   walking; keep-clear from the ladder). At night Roarick sleeps **curled in the cushion**, tail over his nose, purr Zzz bubble;
   by day he keeps his armchair tea. Update `ROARICK_SLEEP`, `extraPeople` activity ("Curled up asleep in his giant cushion") and
   the static's lines ("FOR EMERGENCY NAPS ONLY" joke moves to the cushion). Same time windows as now (`roarickInCabin`).
3. **Missing boat in the ferry crossing** (`js/ferry.js`): owner is not sure which crossing; test all six (out/back × Brinehaven,
   Saltfang, Cay) at day and night with headless renders, find every case where neither the Belle nor the Tempest is drawn
   (suspects: `tempestArt()` caching `null` forever if called before pirate-isle art is ready; ship scale/anchor off-canvas on small
   screens; `S.art.boat` missing after a scene restart). Fix so a boat always draws (Tempest for the Cay, Belle otherwise, the Belle as
   fallback if the Tempest art fails; never cache a failed result). Screenshot every crossing in NOTES.

## B — Beyond the Mainspring Door (`js/interior-gearworks.js` NEW)
- `js/interior-dungeon3.js`: once the 3:15 dial is solved and the door is up, the back of the Mainspring alcove gets a small
  brass hatch/archway behind the spring ("a draught smelling of oil and old Tuesdays"). Clicking it → `GW.Interior.go('gearworks')`
  (text fallback if missing). Keep the `clock-mainspring` egg click working (egg on top).
- Room **`gearworks`** "The Gearworks": a tall working machine hall — huge interlocking cogs on the walls, a conveyor carrying
  teacups, steam pipes that toot, catwalk, oil cans. Original character: **Cogsworthy Pell**, a small brass-and-copper clockwork
  tinkerer (very polite, winds himself up mid-sentence); Tickwick may visit from the vault. Busy by day, slower and lamp-lit at night.
  The far wall has the **Bell Door** to the Hall: three bells (small, middle, great). Pull them in the order from the Journal riddle
  (lead writes the riddle; order **middle, small, great**, then the door opens). Wrong order: a comic clank, the bells reset.
  Solved state persists in `localStorage` key `griffinwood-gearworks-v1` (cleared by Reset Easter eggs).
  Eggs: `gear-teacup-conveyor` (one teacup on the conveyor is a tiny clockwork mouse riding it), `gear-pell-windup` (click Pell three
  times: he winds down mid-bow and you have to wind him back up).
- Room **`stopped-clocks`** "The Hall of Stopped Clocks": quiet, golden, dusty-light gallery of clocks of every size, each stopped at
  a different moment with a little label ("The moment the kettle boiled over", "The last time anyone was on time"). Calm, not creepy.
  A curator: **Madame Ondine Halt**, a tall elegant clock-spirit with a pendulum skirt who speaks in pauses. Return door to `gearworks`.
  Eggs: `clocks-tuesday-twice` (a clock showing the same Tuesday twice — ties to the Mainspring sign), `clocks-cuckoo-strike`
  (a cuckoo clock whose cuckoo is on strike, tiny picket sign).
  Bestiary (group `clockwork`, new): `tick-beetle` (a beetle with a clock face shell), `cog-moth`.

## C — Sunken treasure cellar + Duchess crew in the village
- `js/interior-cay.js`: a trapdoor in the Hollow Hulk's floor → room **`hulk-cellar`** "The Sunken Cellar": the flooded-ankle hold
  under the galleon, treasure everywhere but all of it silly (a chest of mismatched spoons, a crown on a crab, gold coins that are
  chocolate), lantern light rippling on water, a gentle not-scary tone. Grizelda keeps it as her "savings". Ladder back up to
  `cay-hulk`. Egg: `cellar-chocolate-coins` (the treasure hoard is chocolate; Grizelda has eaten a suspicious amount).
  Bestiary: `coin-crab` (group `cay`).
- `js/duchess-visit.js` (NEW, `GW.DuchessVisit`) + `js/pirate-rival.js`: every morning (about t 0.26–0.36) the Slightly Damp Duchess
  sails into the village harbour and ties up at a free berth (use `GW.Harbor` spawn/onDock if possible; otherwise a self-drawn ship
  that sails in, moors, sails out). Marisol, Gully Brack and Wren Splash come ashore for a short loop (market/fish stall/pier),
  with village bubbles ("Is it raining on just her?"). They leave in time for the 0.40 duel. **Presence sync:** during the visit the
  three are hidden from Saltfang and the Duchess is absent from her Saltfang mooring (`GW.PirateRival` exposes `away(t)`); villager
  list entries while in the village. Egg: `duchess-umbrella` (Gully holds a tiny umbrella over the Duchess; it is still raining
  under it). Fail soft if Harbor or PirateRival is missing.

## Lead
- `index.html`: EGGS entries (6 new: gear-teacup-conveyor, gear-pell-windup, clocks-tuesday-twice, clocks-cuckoo-strike,
  cellar-chocolate-coins, duchess-umbrella → **153 eggs**, **57 rooms**); relabel `cay-headstone-pun`; script tags; Reset hook for
  `griffinwood-gearworks-v1`.
- `js/journal.js`: riddles for the 6 eggs, the Bell Door riddle (middle, small, great), FALLBACK list, 16×16 ICONS, Bestiary group
  `clockwork` + new creatures.
- `js/audio.js`: `ROOM_KEYS` for `gearworks` (ticking + steam), `stopped-clocks` (soft, slow tick), `hulk-cellar` (drips).
- Preview build with debug buttons (jump to gearworks, stopped-clocks, hulk-cellar, Duchess visit time, all 6 crossings), Chrome
  screenshots, owner approval, push only on "push", update the handoff doc.
