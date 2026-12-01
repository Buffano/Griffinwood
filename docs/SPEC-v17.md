# Griffinwood v17 — SPEC (draft for approval)

Base: v16 (deployed). Same rules: Phaser 3.80.1, no build step, plain `<script>` files, global `GW`; all art original; lead owns index.html, journal.js, audio.js. Show screenshots + zip before each deploy.

## Your decisions so far
- Inn: BOTH — hall-sized building (outside and inside match) AND doors to guest rooms.
- Hild: walks a fixed path behind the bar; never stands on the bar top.
- Doors: keep-clear zones so nobody idles in front of a door.
- Villager list: triangle collapse on every screen size, starts open, remembers your choice.
- Snow fox: Rimeveil, shy wanderer, starts with 3 tails that grow.

## 1. Hollow Hearth Inn rework (js/rimeveil.js, js/interior-rimeveil.js)
Findings in v16: the outside sign/label says "The Cinder Inn" while the inside says "Hollow Hearth Inn" — one name must win (proposal: **The Hollow Hearth Inn** everywhere, since the journal and eggs use it). The exterior is a 4x3-cell cottage; the interior is an 8x7 room, so it reads as bigger inside than out.
- Exterior: enlarge the footprint to hall scale (about 7x5 cells, two storeys with a row of upper windows, a second chimney, a side door for the guest wing). Realm layout moves accordingly (braziers, villager spots and paths re-checked; Great Rime plaza stays).
- Interior: common room grows to hall size (about 13x7 like the Royal Hall), bar along one wall with a walkable floor lane behind it, hearth, patrons, shelf, sign; windows and door positions match the new outside.
- Guest rooms: 2 doors off the common room (stair/landing to "upstairs" rooms): **Room 1 "The Frost Garret"** and **Room 2 "The Snug"** (small rooms, bed, window onto the aurora). 2 new eggs per room is the proposal (4 total); you can veto. Rooms registered as new `rim-inn-room1/2`, counted in the master EGGS array (71 -> 75), journal riddles, icons and fallback entries added.
- Hild: replace roaming/idle with a fixed lane behind the bar (3 spots: tap, shelf, hearth-end), walking only on that lane, wipe animation at each stop; never on the bar top. She is excluded from click-blocking logic like other staff. Walk-test must show she never leaves the lane.
- The three frozen patrons get the village sprite style (they were left in the old style in v16).

## 2. Keep-clear door zones (all rooms + Rimeveil + village + island)
- Add a per-room list of door tiles (radius ~0.9 cell). Idle/wait spots are never placed inside them and a walker may pass through but never pause or reserve a spot there.
- Check every room that has people (houses, Great Staircase, classrooms, halls, kitchen, library, tower, inn) and the exterior entrances in Rimeveil (inn, observatory, mirror gate).
- Add a walk-test check ("nobody idle within 0.9 of a door") to the existing classroom harness approach and run it per room.

## 3. Collapsible villager list (index.html)
- The `Villagers` header gets a ▾/▸ triangle that toggles the list on every screen size (the desktop and mobile CSS currently use different classes, `hidden` vs `open`; unify to one `collapsed` class).
- Starts open; saved in localStorage `griffinwood-vlist-v1`; large tap target (header row, 44px high on phones); list contents unchanged.

## 4. Snow fox with multiple tails (kitsune-style), Rimeveil
- New original creature "Frostbrush" (name TBD): white-and-ice-blue fox, three fan tails with a faint aurora tint at the tips, small glowing tuft; drawn in the creatures.js style to match the other Rimeveil beasts (not like Sable).
- Behaviour: wanders the realm on safe tiles; when you approach it vanishes in a frost puff and returns elsewhere after a while; clicking it gives a lore line.
- Tails: starts with 3, grows over time. **Open question:** what makes it grow (see below).
- Bestiary entry + one egg; journal riddle and icon.

## Questions for you
1. Growth trigger for the fox: real play time spent in Rimeveil, braziers lit, or eggs found? (Proposal: eggs found in Rimeveil — 3 tails at start, 4 at 4 eggs, 5 at 8 eggs, 6 at all 12+.)
2. Inn name: OK to make it "The Hollow Hearth Inn" everywhere?
3. Guest-room eggs: 2 per room (4 total) OK?

## Build plan (parallel agents, disjoint files)
- A: js/rimeveil.js exterior inn + fox spawn hooks + keep-clear zones for Rimeveil.
- B: js/interior-rimeveil.js inn interior, guest rooms, Hild lane, patron restyle.
- C: keep-clear door zones for the other interiors + walk-test additions.
- D: js/creatures.js-style snow fox sprite/behaviour (new file js/rimeveil-fox.js).
- Lead: index.html (list toggle, EGGS, script tags), journal.js, audio.js wiring.
- Verify: node --check all, walk tests, headless renders, Chrome click-test, screenshots + zip for your approval.
