# Griffinwood test scripts

Python + Playwright (Chromium). Not part of the site: `tools/build-site.py` only ships `index.html` and `js/`.
Screenshots and reports go to `$GW_OUT` (default: a `griffinwood-tests` folder in the temp directory).
They run against stand-ins for Phaser, so they check logic and art, not the real engine: no real touch input, tints or cameras.

## Before every push
| Script | Checks | Good result |
|---|---|---|
| `python3 inline_check.py` | syntax of the inline scripts (needs node) | `bad = 0` |
| `python3 full_check.py` | egg, room and Bestiary counts | v52: 368 eggs, 130 rooms, 137 creatures. "errors" is stub noise, about 2 per room (284) |
| `python3 roomcheck.py` | nobody walks through furniture | `still crossing after detours: 0` |
| `python3 health_sweep.py` | every map, zone, room and the journal; takes minutes | `problems []`, `final errs []` |

## Looking at things
- `python3 map_shot.py Glowcap "snap('name',V)" "print(E(\"tap('spring')\"))"` : a road-kit map (names in `OXS`); extra arguments are Python, with `E`, `V`, `snap`.
- `python3 quay_shot.py North "snap('quay',{'x':30200,'y':-100,'w':520,'h':420})"` : the same, for Griffinwood Quay.
- `python3 village_shot.py name 0.45 -150 380 700 520 "()=>{...}"` : the village map (x y w h in world px), after some JS.
- `python3 room_shot.py glow-bath 0.5 name 300` : a room at a time of day (0 to 1), then ms to wait.

## Playing through
- `python3 play_underneath.py` : the Underneath, well to finale and back.
- `python3 play_milllane.py` : v47, rockfall to cellar, every railway stop, at phone size; ends with `FAILED []`.
- `python3 play_emberdown.py` : v48, feather to egg reset, at phone size; ends with `FAILED []`.
- `python3 play_windsteps.py` : v49, the travel card to the kite at the dock, at phone size; also checks that the folk are the same drawing indoors and out, and never in two places. Ends with `FAILED []`.
- `python3 play_highsteps.py` : v50, the great kite, the four levers and perches, and the real weather at home, at phone size. Ends with `FAILED []`.
- `python3 play_aerie.py` : v51, being fetched, the rota, the ending, and the four changes afterwards, at phone size; one drawing and one place per griffin. Ends with `FAILED []`.
- `python3 play_guests.py` : v52, the six visitors (whole visits, eggs, doors, one drawing, one place) and the villagers' chats. Ends with `FAILED []`.
- `python3 play_christmas.py` : v52.1, the Christmas layer goes up in winter in season and is tidied away. Ends with `FAILED []`.
- `python3 play_embermarch.py` : v53, Smudge wakes, the three things, the flight, Embermarch and its rooms, home and back, egg reset, at phone size. Ends with `FAILED []`.
- `python3 play_lanternfall.py` : v54, the High Pools, the sneeze, the night market, the prizes at home, egg reset, at phone size. Ends with `FAILED []`.
- `python3 play_bigmorrow.py` : v55, the lift, the teacup, the four kept things, the homecoming, every visitor, egg reset, at phone size. Ends with `FAILED []`.
- `python3 play_home.py` : v56, the six jobs by real taps, all 64 looks of the house, three rooms, every decoration, the garden day by day, twelve guests, egg reset (the house stays), at phone size. Ends with `FAILED []`.
- `python3 tidy_maps.py` : v52, maps put away and rebuilt: memory level, every picture the same as the first time. Ends with `FAILED []`.
- `python3 vox_same.py` : v52, every voxel drawing, the new caster against the old (`vox_old.js`). Must say `different []`.
- `python3 tap_well.py` : taps the well through the pointer handlers; saves the transition screen.

## Preview
- `python3 build_preview.py` : one self-contained `preview.html` with the debug buttons.
- `python3 preview_smoke.py <preview.html> "Down the well" ...` : presses debug buttons and reports errors.

## Stand-ins
`stub.js` draws maps to a canvas; `loose*.js` replace Phaser for whole-game runs (`loose4.js` also records pointer handlers); `icomp.js` composites rooms.
New maps go in the lists in `map_shot.py`, `quay_shot.py`, `health_sweep.py` and `build_preview.py`.
