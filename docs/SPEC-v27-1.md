# Griffinwood v27.1 spec: Old Wood and Sunken Garden polish

Status: **Approved by owner and built (2026-12-11).**
Base: v27 (`a5d3fb1`). Background: the v27 review found the Old Wood and the Sunken Garden below the standard of the rest of the build.

## Owner decisions (2026-12-11)
- All four fix groups are in: isometric redraws, filling the maps, the six creatures, lighting and dialogue.
- Ships as its own update (v27.1), then v28.
- No new eggs, no new creatures, no puzzle changes. Egg count stays 174 and every existing egg keeps its spot and trigger.
- Added after the preview: the root-arch mound on the Quay hid the chicken run, so the way into the wood is now a **trailhead** in the near corner past the wheat field (a dirt lane, a log gateway with a lantern, a signpost). The way back inside the Old Wood uses the same gateway.

## 1. Isometric redraws
- Buried hall, stone doors, stair down, glade thicket, courtyard walls, fountain, statue, hedges and pillars are drawn with the voxel caster (IA.vox), like the Quay houses and the castle. New shared art module: `js/wood-art.js` (GW.WoodArt).
- The garden courtyard really is sunk below the lawn, with retaining walls, two flights of steps, coping and worn paving.

## 2. Filling the maps
- Old Wood: a southern clearing (a fallen log over the stream, a toadstool ring, stumps, rocks, brambles, a looping path).
- Both maps: oak, beech, birch and pine in two sizes; mixed undergrowth.

## 3. Creatures
- All six redrawn with shading and idle animations. The Sentinel paces, the Hushling hops, the Moss Warden potters along the hedges, the moth flaps. Tap reactions and egg triggers unchanged.

## 4. Lighting and motion
- Bug fix: night moss glows sit above the night grade.
- Light pools from lanterns, doors, the fountain and the moth. Fountain water animates when full. Door carvings and pool stones glow after dark.

## 5. Script pass
- Each creature speaks in its own voice with 4 or more cycling lines; most objects gained extra lines. Egg texts and Journal riddles unchanged.

## Files
js/wood-art.js (new), js/forest.js, js/garden.js, js/northvillage.js, index.html, README.md.
