# Griffinwood v27 spec: The Sunken Garden and the Quay interiors

Status: **Approved by owner and built (2026-12-11).**
Base: v26 (`472b829`). Read `griffinwood-handoff-v26.md`, `griffinwood-handoff-v25.md` and `griffinwood-lore-canon.md` first.

## 1. Owner decisions (2026-12-11)
- v26 needs no fixes.
- v27 = the deeper forest AND the remaining Quay house interiors, built large.
- The sealed door opens with a **firefly key** (a new night puzzle building on the lantern).
- The deeper forest is a **sunken ruin garden**.
- Interiors for **all four** missing houses: Maudie's, the Nettles', the Brakes', the cat's shut-up house.

## 2. Scope
- **Eggs:** 10 new (6 in the sunken garden, 1 per interior). Total 164 to 174.
- **Mood:** same gentle ancient mystery as the Old Wood; nothing spooky, no graves.

## 3. The firefly key (opens the sealed door)
- Only after the glade is open. At night, the sealed door shows faint glowing carvings (a ring of 3 sockets).
- Three fireflies settle at the stream, the lantern and the pool; the player taps each in the order the carvings show (stream, lantern, pool), with the Journal riddle as the hint.
- Right order: the sockets glow, the roots lift, the door slides open. Wrong order: the fireflies flicker and the sequence restarts; no penalty.
- Once opened it stays open (Reset closes both glade and door; key `griffinwood-forest-v1` gains a `door` state).

## 4. The Sunken Garden (new map via GW.Garden, lazy-built with the forest, offset +42000)
- 20 x 18 cells, reached by walking through the open door; the same door leads back.
- A sunken old courtyard: a buried hall half under roots, a dry fountain that fills at night, hedges, a mossy statue, a stair down to a flooded cellar (scenery only).
- Day: dappled light; night: glowing moss and a lantern-lit fountain. All 4 seasons.
- No villagers. Journal group "The Sunken Garden" (id `sunken`).

## 5. New creatures (3)
| Name | What it does |
|---|---|
| Moss Warden | A slow, hedge-shaped caretaker that trims itself and then looks embarrassed |
| Fountain Newt | Sits on the dry fountain; fills it with a splash when you tap it at night |
| Lantern Moth | Carries a tiny glowing lantern; leads you around, then forgets where it was going |

## 6. Eggs, sunken garden (6)
garden-newt-splash, garden-fountain-wish, garden-warden-trim, garden-moth-lost, garden-statue-hat, garden-hall-doormat.

## 7. Quay interiors (js/interior-quay.js, rooms via GW.Interior)
Owners are inside exactly when the Quay map shows them at home.
- **`quay-maudie`** (Maudie Marl, net-mender): nets with a fish-shaped gap in the window. Egg: quay-maudie-fish-window.
- **`quay-nettle`** (the Nettles, Ottilie's home): swing, toy boats, Ottilie's map. Egg: quay-nettle-map.
- **`quay-brake`** (Hollis and Hattie Brake): boots, hay chair, chart, Houdini's wanted poster. Egg: quay-brake-houdini-poster.
- **`quay-cat`** (the shut-up house): opens only after the night "NO VISITORS" egg (quay-cat-in-charge); cat on a throne, mouse council, treaty. Egg: quay-cat-treaty.

## 8. Files
index.html (EGGS, GARDEN_EGGS, lazy build), js/forest.js (door state, key puzzle, `Forest.kit`, `pass`/`resume`), js/garden.js (new), js/interior-quay.js (4 rooms), js/northvillage.js (door hooks for all seven houses), js/journal.js, js/duchess-visit.js, js/pirate-visit.js, README (v27).

## 9. Future builds
- Orchard and windmill; land beyond the castle wall; the flooded cellar under the buried hall.
