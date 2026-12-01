# Griffinwood v18 — SPEC (draft for approval)

Base: v17 (built; awaiting your deploy confirmation). Size: LARGE (four features in parallel). Same rules: Phaser 3.80.1, no build step, plain `<script>` files, global `GW`; all art original, nods in words only; lead owns index.html, journal.js, audio.js; show screenshots + zip before deploy.

## Your decisions
- Student courtyard: door off the Great Staircase; outdoor academy yard.
- House bedrooms: one themed common room per house.
- Dungeon level 3: ancient clockwork vault.
- Seasons and weather: manual season button only, starts in spring.

## 1. Student courtyard (new js/interior-courtyard.js)
- Room `courtyard` entered from a new door in the Great Staircase room (interior-staircase.js).
- Open-air yard: cobbled lawn, fountain, benches, hedges, a far tower and crenellations (the view the house-room windows already describe: lantern at the far gate, fountain muttering, a guard pretending not to yawn).
- Students only: 4-6 students at lunch/study/chat by day, a few night-time wanderers tiptoeing back with cake; day lessons schedule like classrooms. Uses the v16/v17 collision-aware walking and the door keep-clear zones.
- Weather-aware (rain, snow follow the season button); 3 eggs (ideas: a sparrow that sits the exams, the fountain that argues, a lost-property bench).

## 2. House common rooms (interior-houses-1.js, interior-houses-2.js + a new js/interior-houses-common.js)
- Add a door in each house bedroom (Ember Hart, Tidewing, Thornfox, Starmoth) to its own themed common room: hearth, study tables, house banner, students always around (existing student framework), 1-2 eggs each (4-8 total).
- Return door to the bedroom; door keep-clear and walking rules apply.

## 3. Dungeon level 3: Clockwork Vault (new js/interior-dungeon3.js, small edits to interior-dungeon.js)
- Entered from the level-2 vault (new door/lift). Ancient clockwork: gears, brass bridges, pendulum, an automaton guardian (original design, gentle, humorous), clockwork creatures for the Bestiary, a puzzle (set the clock hands using a riddle clue from the Journal), 4-5 eggs, a reward egg at the end.
- Ambient sound: ticking, whirring (audio.js, `clockwork` room key).

## 4. Seasons and weather (weather.js, world.js, world-art.js, index.html HUD)
- A HUD season button (Spring / Summer / Autumn / Winter), manual only, starts in spring, saved in localStorage `griffinwood-season-v1`.
- Village tinting and props per season: autumn leaves and bare-ish trees, winter snow cover and snowfall, summer brighter flowers, spring blossom (current look). Weather odds per season (rain, snow, fog), villager lines and some activities adapt (winter coats optional).
- Interior windows show the season (house/guest windows, courtyard).
- Does not change Rimeveil (always winter) or interiors' layouts.

## Build plan (parallel agents, disjoint files)
- A: courtyard + staircase door.
- B: house common rooms.
- C: Clockwork Vault + dungeon edits + dungeon audio hooks.
- D: seasons/weather (weather.js, world art tint/props).
- Lead: index.html (season button, EGGS, script tags), journal.js (riddles, fallback, icons, Bestiary), audio.js, final tests, screenshots, zip.
- Verify: node --check, walk tests (door keep-clear included), headless renders, Chrome click-test, zip + screenshots for your approval.

## Open items before build
- Egg counts will be fixed once agents report (current 76).
