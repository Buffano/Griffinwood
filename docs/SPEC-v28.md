# Griffinwood v28 spec: Applecross Hill, the orchard and the windmill

Status: **Approved by owner and built (2026-12-11).**
Base: v27.1 (`7e17179`).

## 1. Owner decisions (2026-12-11)
- v28 = the orchard and windmill, medium size (6 eggs, 3 creatures).
- Its own map off the Quay farm (like the Old Wood). The Quay itself stays uncluttered.
- The windmill has a puzzle to start it.
- A miller lives there, with a mill interior.
- The orchard changes with the seasons.

## 2. Getting there
- On the Quay, a cart track runs down the gap between the pumpkin field and the far wheat field to a low field gate at the near edge. Only flat fields sit behind it, so it hides nothing.
- The Quay signpost gains a fourth arm: "APPLECROSS HILL".
- New map **Applecross Hill** (`js/orchard.js`, GW.Orchard, world offset +48000, 22 x 20 cells), painted on the first visit behind the fade. The same gate leads back.
- On the hill: the windmill on top, an orchard of 12 apple trees plus Old Pippin, a fence with a stile, Mabel's garden beds, a duck pond with a bench, flour sacks, and the wood round the edges.

## 3. The orchard by season
Spring blossom with drifting petals; summer green with small apples; autumn red apples, windfalls, baskets and a ladder; winter bare snowy branches with one forgotten apple.

## 4. The windmill puzzle
1. Wake the dormouse asleep in the gears.
2. Unfurl all four sails, in any order.
3. Release the brake lever while dandelion seeds drift past (the breeze). Rain or fog always counts as a breeze.
- A calm release: the sails creak a quarter turn and stop, and Mabel says there is not enough wind. No penalty.
- Once started it turns for good (faster in a breeze, slower at night); flour puffs from the door, sail shadows sweep the grass at dusk, the gear inside turns. Saved in localStorage `griffinwood-mill-v1`; Reset stops it.

## 5. Mabel Hopkirk, the miller
Morning in the mill, midday picking apples (sweeping snow in winter), afternoon in her garden, evening on the bench, night asleep upstairs with a lit window. Her lines change once the windmill turns. The mill door opens the interior when she is home; otherwise "GONE PICKING".

## 6. The mill interior (`mill`)
Millstones in a tun with a hopper, the great gear (turning once the mill runs), her bunk and ladder, the bread oven, the recipe book, flour sacks with a cat. The room lives in `js/interior-quay.js` to reuse the Quay room helpers.

## 7. Creatures (Bestiary group "Applecross Hill")
Orchard Dormouse, Scrumping Crow, Hill Hare.

## 8. Easter eggs (6, total 174 → 180)
| id | Where | What |
|---|---|---|
| `mill-sails-turn` | Hill | Start the windmill |
| `orchard-blossom-swirl` | Hill, spring | Tap Old Pippin: the blossom swirls into a heart |
| `crow-polished-apple` | Hill | Tap the crow 3 times |
| `hare-shadow-race` | Hill, dusk | Tap the hare racing the sail shadows (mill running) |
| `harvest-moon` | Hill, autumn night | Tap the harvest moon (a nod to Harvest Moon) |
| `mill-cake-not-a-lie` | Mill interior | The recipe book (a nod to Portal) |

## 9. Files
New: js/orchard-art.js, js/orchard.js. Edited: js/interior-quay.js, js/northvillage.js, js/wood-art.js, index.html, js/journal.js, js/duchess-visit.js, js/pirate-visit.js, README.md.

## 10. Future builds
- The flooded cellar under the Sunken Garden's buried hall.
- The land beyond the castle wall.
