/* Griffinwood Village - js/canal.js  (v32)  Velmarrow, district 1: the Grand Canal and the Rainmarket
 * A map at world x offset +72000, built with the road kit in js/roadtrip.js. Reached through the open arch at the west end of the
 * Rumbleback Mesas (GW.RoadTrip.hop('Mesa','west')). Painted on the first visit. Plain browser script; attaches GW.Canal.
 * Needs js/roadtrip.js, js/westroad-art.js, js/mesa-art.js (rain sheets, clouds), js/velmarrow-art.js. All original.
 *
 * It rains always, heaviest on important people (Lord Mantle has his own cloud); sleet in winter, with ice on the side canal.
 * The Grand Canal runs down the middle (gx 12.8-17.2); a side canal (gy 14.2-15.8) cuts the west bank. Three of the nine bridges:
 *   the Heron Bridge (gy 7.1), the Dry Bridge (roofed, gy 18.6), the Bridge of Second Thoughts (over the side canal, gx 6).
 * East bank: the Mesa Gate, the post office, the Gondoliers' Guild, the Dry Slice. West bank: the Rainmarket and its stalls,
 *   Fountain Square (old waterlines on the stones). Beyond the back edge: the skyline of the districts still to come.
 * People: Ondine Weir, Fennimore Slipp (otter, gondolier), Mother Hesketh (badger), Bettony Fairweather, Crier Tobias Drum,
 *   Lord Pluvius Mantle, two stallholders, Tibbs (0.50-0.58), Gully Brack and Puddle Splash (shore leave 0.76-0.86),
 *   Pocket the black cat (2 days in 3), the Boatman. The Duchess is away; her royal gondola waits, empty.
 * Creatures (Bestiary group 'velmarrow'): lantern-carp, choir-frogs, spout-gull.
 * Eggs: heron-tower, statue-wink, dry-bridge-queue, noble-cloud, fountain-rupee (+ three in the rooms, js/interior-velmarrow.js).
 * Mystery clues (GW.Mystery, js/velmarrow-ui.js): old-waterlines, backwards-canal, underwater-bell (its four notes are the bell-tower
 *   puzzle's answer, v34) (+ crown-keyhole in the post office).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 32, ROWS = 22;
  var ROAD = [[31.6, 4.0], [26.0, 5.6], [20.2, 7.1], [18.0, 7.1], [12.0, 7.1], [10.2, 7.6], [7.6, 9.6], [6.0, 12.4], [6.0, 13.6], [6.0, 16.4], [7.4, 18.0], [11.4, 18.6], [12.0, 18.6], [18.0, 18.6], [20.4, 18.4], [22.0, 15.0], [22.4, 12.0]];
  var GRAND = [12.8, 17.2], SIDE = [14.2, 15.8];
  var BR = {                                               // the bridges: anchor, length, width, axis
    heron: { gx: 12.0, gy: 6.6, L: 6.0, W: 1.0, axis: 'a', kind: 'heron' },
    dry: { gx: 12.0, gy: 18.1, L: 6.0, W: 1.0, axis: 'a', kind: 'dry' },
    second: { gx: 5.5, gy: 13.6, L: 2.8, W: 1.0, axis: 'b', kind: 'plain' }
  };
  var L = {
    gate: { gx: 30.4, gy: 2.4 }, sign: { gx: 28.6, gy: 6.6 },
    market: { gx: 4.8, gy: 1.6 }, fountain: { gx: 8.0, gy: 19.0 },
    stalls: { fish: [9.8, 5.6], umbrella: [7.9, 6.9], candle: [11.4, 5.4] },
    royal: { gx: 15.4, gy: 0.9 }, statue: { gx: 14.3, gy: 8.5 }, bell: { gx: 15.6, gy: 12.4 },
    queue: { gx: 10.6, gy: 17.9 }, frogs: [[12.45, 10.6], [12.5, 11.1], [12.45, 11.6]],
    exits: { oldq: [2.2, 12.6], cath: [3.4, 0.7], crown: [12.2, 0.7], sunken: [5.0, 21.3] },
    lamps: [[12.4, 3.0], [12.4, 10.0], [12.4, 13.0], [17.6, 3.2], [17.6, 10.4], [17.6, 13.4], [17.6, 21.0], [12.4, 21.0], [8.6, 13.6], [3.6, 13.6]],
    banners: [[19.2, 6.2], [27.6, 3.2], [11.2, 9.0], [6.6, 17.2], [12.2, 17.4]],
    gondola: [15.0, 1.8, 21.0], stops: [2.6, 20.6],
    boatman: [{ w: [0.25, 0.45], at: [14.0, 4.4] }, { w: [0.45, 0.70], at: [16.0, 11.8] }, { w: [0.70, 0.82], at: [13.9, 21.2] }],
    cat: [[9.9, 21.2], [23.6, 4.7], [7.0, 5.1], [10.6, 19.9]]
  };
  // the houses: anchor, size, kit options (doors face the road)
  var CAT_STOPS = [1.3, 4.0, 7.5, 11.5, 15.2];                  // Pocket's stopping points along the road (road s values)
  var HOUSES = [
    { id: 'post', gx: 21.6, gy: 2.0, o: { A: 2.6, B: 2.0, floors: 2, roof: 'mansard', wall: 'blue', door: 1.3, shop: 'post', lit: 0.8, seed: 3 } },
    { id: 'h1', gx: 18.0, gy: 0.4, o: { A: 2.4, B: 2.0, floors: 3, roof: 'steep', wall: 'plum', lit: 0.5, seed: 5 } },
    { id: 'h2', gx: 25.2, gy: 1.2, o: { A: 2.4, B: 2.2, floors: 2, roof: 'steep', wall: 'rose', balcony: true, lit: 0.6, seed: 7 } },
    { id: 'guild', gx: 23.2, gy: 8.8, o: { A: 2.4, B: 1.8, floors: 2, roof: 'steep', wall: 'ochre', door: 0.8, shop: 'guild', lit: 0.7, seed: 9 } },
    { id: 'h3', gx: 27.0, gy: 8.4, o: { A: 2.2, B: 2.0, floors: 3, roof: 'spire', wall: 'blue', lit: 0.5, seed: 11 } },
    { id: 'h4', gx: 26.4, gy: 12.8, o: { A: 2.4, B: 2.0, floors: 2, roof: 'mansard', wall: 'stone', lit: 0.6, seed: 13 } },
    { id: 'cake', gx: 18.4, gy: 14.0, o: { A: 2.4, B: 1.8, floors: 2, roof: 'steep', wall: 'rose', door: 1.2, shop: 'cake', lit: 0.9, seed: 15 } },
    { id: 'h5', gx: 23.8, gy: 17.6, o: { A: 2.4, B: 2.0, floors: 3, roof: 'steep', wall: 'plum', balcony: true, lit: 0.5, seed: 17 } },
    { id: 'h6', gx: 28.0, gy: 16.4, o: { A: 2.2, B: 2.2, floors: 2, roof: 'dome', wall: 'pale', lit: 0.5, seed: 19 } },
    { id: 'h7', gx: 0.8, gy: 0.6, o: { A: 2.2, B: 2.4, floors: 3, roof: 'steep', wall: 'stone', lit: 0.4, seed: 21 } },
    { id: 'h8', gx: 9.6, gy: 0.5, o: { A: 2.4, B: 1.8, floors: 2, roof: 'steep', wall: 'ochre', lit: 0.6, seed: 23 } },
    { id: 'h9', gx: 1.0, gy: 5.2, o: { A: 2.4, B: 2.2, floors: 2, roof: 'mansard', wall: 'rose', lit: 0.6, seed: 25 } },
    { id: 'h10', gx: 1.2, gy: 9.0, o: { A: 2.6, B: 2.2, floors: 3, roof: 'spire', wall: 'plum', lit: 0.5, seed: 27 } },
    { id: 'h11', gx: 1.0, gy: 16.6, o: { A: 2.4, B: 2.0, floors: 2, roof: 'steep', wall: 'ochre', lit: 0.6, seed: 29 } },
    { id: 'h12', gx: 2.2, gy: 19.4, o: { A: 2.0, B: 2.0, floors: 2, roof: 'steep', wall: 'blue', lit: 0.5, seed: 31 } },
    { id: 'marks', gx: 10.8, gy: 20.0, o: { A: 1.8, B: 1.8, floors: 2, roof: 'mansard', wall: 'pale', lit: 0.7, seed: 33 } }
  ];
  var ROOMS = {
    post: { key: 'velmarrow-post', name: 'The Velmarrow Post Office', shut: 'The Velmarrow Post Office: "ALL POST STAMPED TWICE."' },
    cake: { key: 'velmarrow-cake', name: 'The Dry Slice', shut: 'The Dry Slice: cakes under glass domes, the only dry things in Velmarrow.' },
    guild: { key: 'velmarrow-guild', name: 'The Gondoliers\' Guild', shut: 'The Gondoliers\' Guild. Somebody inside is singing, badly.' }
  };
  function inGrand(u, v) { return u > GRAND[0] && u < GRAND[1] && v > -1.5; }
  function inSide(u, v) { return v > SIDE[0] && v < SIDE[1] && u < GRAND[0] + 0.1 && u > -1.5; }
  function inWater(u, v) { return inGrand(u, v) || inSide(u, v) || u > COLS + 0.4 || v > ROWS + 0.4; }
  function inHouse(gx, gy, pad) { pad = pad || 0; return HOUSES.some(function (h) { return gx > h.gx - pad && gx < h.gx + h.o.A + pad && gy > h.gy - pad && gy < h.gy + h.o.B + pad; }) || (gx > L.market.gx - pad && gx < L.market.gx + 4 + pad && gy > L.market.gy - pad && gy < L.market.gy + 3 + pad); }
  function onDeck(gx, gy) {
    for (var k in BR) { var b = BR[k], u = b.axis === 'a' ? gx - b.gx : gy - b.gy, v = b.axis === 'a' ? gy - b.gy : gx - b.gx; if (u > -0.05 && u < b.L + 0.05 && v > 0.05 && v < b.W - 0.05) return { b: b, u: clamp(u, 0, b.L) }; }
    return null;
  }
  // v33.1: in the water under a bridge or just upstream of it (behind it on screen): drawn behind that bridge
  function behindBridge(gx, gy) { for (var k in BR) { var b = BR[k], u = b.axis === 'a' ? gx - b.gx : gy - b.gy, v = b.axis === 'a' ? gy - b.gy : gx - b.gx; if (u > -0.2 && u < b.L + 0.2 && v > -1.7 && v < b.W + 0.15) return b; } return null; }
  function underDeck(gx, gy) { for (var k in BR) { var b = BR[k], u = b.axis === 'a' ? gx - b.gx : gy - b.gy, v = b.axis === 'a' ? gy - b.gy : gx - b.gx; if (u > 0 && u < b.L && v > -0.3 && v < b.W + 0.3) return b; } return null; }
  function deckZ(b, u) { var rise = b.kind === 'heron' ? 9 : 6; return 6 + Math.round(rise * Math.sin(clamp(u / b.L, 0, 1) * Math.PI)); }
  function lift(K, gx, gy) { var d = onDeck(gx, gy); if (d) return deckZ(d.b, d.u) * 2; return inWater(gx, gy) ? -8 : 0; }

  // schedules other modules read (the rooms, the villager list)
  function ondineOut(t) { return win(t, 0.50, 0.58); }
  function fennOut(t) { return win(t, 0.26, 0.82); }
  function heskethOut(t) { return win(t, 0.28, 0.80); }
  function bettonyOut(t) { return win(t, 0.40, 0.46); }
  function backwards(t) { return win(t, 0.60, 0.63); }
  function bellTime(t) { return win(t, 0.97, 0.03); }
  function statueTime(t) { return win(t, 0.68, 0.86); }

  var Canal = GW.Canal = RT.kit({
    name: 'Canal', OX: 72000, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'vc', amb: 'north', snow: 0.3, rumour: 'velmarrow-rain',
    BOUNDS: { x: 72000 - 860, y: -380, w: 2040, h: 1380 },
    title: 'Velmarrow · The Grand Canal', role: 'The city that never dries, and never forgets', blurb: 'It is raining. It is always raining. The canals are full to the brim, and not one drop more.',
    start: { east: [27.4, 5.4], west: [8.0, 9.2], oldq: [4.6, 12.3], gondola: [11.6, 3.7], crown: [12.2, 2.4], sunken: [7.6, 18.2] }, tibbsSpan: [0, 1.6],
    tints: { winter: 0xdce4f4, autumn: 0xffd8b0 },
    lift: lift, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: seasonFn, clear: clear,
    onEnter: function () { if (GW.VelUI && GW.VelUI.show) GW.VelUI.show('canal'); },
    onLeave: function () { if (GW.VelUI && GW.VelUI.hide) GW.VelUI.hide(); }
  });
  Canal.layout = L; Canal.inWater = inWater; Canal.inHouse = inHouse; Canal.onDeck = onDeck;
  Canal.ondineOut = function (t) { return ondineOut(t == null ? Canal._state().t : t); };
  Canal.fennOut = function (t) { var st = Canal._state(); return fennOut(t == null ? (st && st.t != null ? st.t : (RT.scene && RT.scene.timeOfDay) || 0) : t); };
  Canal.bettonyOut = function (t) { return bettonyOut(t == null ? Canal._state().t : t); };

  // ---------- ground: wet cobbles, quays, canals with a stone wall on the far side, fountain square, the lagoon in front, haze behind ----------
  function ground(K, u, v, px, py, hp) {
    var IA = K.IA, VA = GW.VelArt, R = VA.RAMP, f = IA.fbm(u * 0.5 + 3, v * 0.5 + 9), k;
    if (u < -0.4 || v < -0.4) {                                                       // behind: rain haze over the rest of the city
      var sky = clamp((py + 40) / 330, 0, 1), hz = [0x3a3660, 0x4a4470, 0x5c5480, 0x6e6690][clamp(Math.floor(sky * 4 + (IA.h2(px >> 2, py >> 2) - 0.5) * 0.5), 0, 3)];
      if (Math.max(-u, -v) < 0.9) return [hp < 0.3 ? 0x3a3448 : 0x4a4458, 2];                 // the last row of cobbles at the edge
      return [hz, 2];
    }
    if (inWater(u, v)) {
      if (!(u > COLS + 0.4 || v > ROWS + 0.4)) for (k = 1; k <= 5; k++) if (!inWater(u - k * 0.125, v - k * 0.125)) return [k < 2 ? 0x8a829c : (k + py) % 3 ? 0x544c64 : 0x4a4258, 2];   // the canal's far wall
      var w = R.water, ws = 2 + (f - 0.5) * 2 + (IA.h2(px, py) < 0.03 ? 2 : 0) + Math.sin((u + v) * 3 + f * 6) * 0.4;
      if (u > COLS + 0.4 || v > ROWS + 0.4) ws -= 0.6;
      return [w[clamp(Math.round(ws), 0, 4)], 2];
    }
    if (inWater(u + 0.18, v + 0.18)) return [hp < 0.5 ? 0xb4aac0 : 0xa8a0b8, 1];             // coping stones along the quay
    // fountain square: rings of paving round the fountain
    var fx = L.fountain.gx + 1, fy = L.fountain.gy + 1, fd = Math.hypot(u - fx, (v - fy) * 1.0);
    var rot = 0, cobble;
    if (fd < 3.4) { var ring = fd * 3 % 1; cobble = ring < 0.12 ? 0x3e384c : (Math.floor(fd * 3) % 2 ? 0x8a829c : 0x7a7290); rot = 1; }
    else {
      var cu = u * 3.2 + (Math.floor(v * 3.2) % 2) * 0.5, cv = v * 3.2, mu = cu % 1, mv = cv % 1;
      cobble = (mu < 0.1 || mv < 0.12) ? (IA.h2(px, py) < 0.15 ? 0x3e5a3a : 0x3e384c) : [0x5e566e, 0x6a627a, 0x766e88, 0x635b74][(Math.floor(cu) * 7 + Math.floor(cv) * 3) & 3];
    }
    if (!rot && IA.fbm(u * 1.2 + 11, v * 1.2) > 0.68) cobble = hp < 0.08 ? 0xc8d4ec : hp < 0.5 ? 0x48506c : 0x525a76;   // puddles, catching the light
    var rd = K.segDist(u, v, ROAD); if (rd < 0.5 && !rot) cobble = ((cobble >> 16 & 255) + 10 << 16) | ((cobble >> 8 & 255) + 8 << 8) | Math.min(255, (cobble & 255) + 12);   // the worn main way
    return [cobble, 0];
  }

  // ---------- build ----------
  var SIGN_LINES = ['A signpost by the Mesa Gate: THE ROAD (KETTLE ROCK, 1 DAY). And underneath, on a newer board: "GO HOME (IT IS DRY THERE)."'];
  var GATE_LINES = ['The Mesa Gate: two slate-roofed towers and an arch, the heron of Velmarrow over the keystone. Rain runs off the crest in two neat streams, like a fountain that has been asked to be quiet.'];
  var EXITS = {
    oldq: ['A lane into the Old Quarter. The old sign, "LANES BEING MADE CROOKEDER", has a new board nailed under it: "FINISHED. MIND THE LEAN."'],
    cath: ['Steps up towards Cathedral Heights. A chain across them: "CLOSED FOR BELL PRACTICE." Far above, a bell rings, stops, and says sorry.'],
    crown: ['The water-gate at the head of the canal, towards the Crown. A sign: "BY INVITATION. YOU ARE NOT INVITED. YET." The "YET" has been added in gold paint.'],
    sunken: ['A stair going down towards the Sunken Ward. The bottom steps are underwater. A sign: "MIND THE WATER. NO, REALLY."']
  };
  function build(K) {
    var S = K.S, VA = GW.VelArt, MA = GW.MesaArt, sc = S.scene, i;
    S.L = L; S.placed = [];
    // the skyline beyond the back edge (the districts to come), and the heron on the tallest tower (egg)
    var SK = VA.skyline(), skx = K.OX + 150, sky = -6;
    K.putAt('skyline', SK, skx, sky, -1050);
    var hp = { x: skx + SK.heron.x * 2, y: sky + SK.heron.y * 2 };
    S.heronN = 0;
    K.zone('heron', hp.x, hp.y + 10, 40, 60, { label: 'The heron on the tallest tower', pri: 3, act: function (z) {
      S.heronN++; S.heronFlash = 1600;
      K.zsay(z, 'High on the tallest tower in Velmarrow, the gold heron tips its beak up and catches a raindrop. Just one. Then it waits for the next. It has been doing this for a very long time.'); K.egg('heron-tower');
    } });
    S.heronGlint = K.glow(hp.x, hp.y, 30, 30, '255,220,140', -1040); S.heronGlint.setAlpha(0);
    // the houses
    S.houses = {};
    HOUSES.forEach(function (h) {
      var art = VA.house(h.o);
      var im = K.put('h-' + h.id, art, h.gx, h.gy, K.depth(h.gx + h.o.A * 0.5, h.gy + h.o.B * 0.5));
      S.houses[h.id] = { img: im, art: art, h: h };
      if (art.door) { var dp = K.iso(h.gx + art.door.a, h.gy + art.door.b); S.houses[h.id].glow = K.glow(dp.x, dp.y - 20, 50, 44, '255,200,120'); S.houses[h.id].glow.setAlpha(0); }
      var room = ROOMS[h.id];
      if (room && art.door) {
        var rp = K.iso(h.gx + art.door.a, h.gy + art.door.b), go = function (z) { K.goIn(room.key, z, room.shut); };
        K.zone('door-' + h.id, rp.x, rp.y - 26, 46, 52, { label: room.name + ' · tap to go in', pri: 5, act: go });
        var cp = K.iso(h.gx + h.o.A / 2, h.gy + h.o.B / 2); K.zone('house-' + h.id, cp.x, cp.y - 70, 110, 90, { label: room.name + ' · tap to go in', pri: 2, act: go });
      }
    });
    // the waterlines house (a clue): old marks scratched high on the stone, far above today's water
    var mh = HOUSES[HOUSES.length - 1], mp = K.iso(mh.gx + 0.9, mh.gy + mh.o.B);
    var mk = K.IA.cnv(30, 26), mg = mk.g; for (i = 0; i < 3; i++) { K.IA.R(mg, 2, 4 + i * 8, 26, 1, 0x2a2438); K.IA.R(mg, 2, 5 + i * 8, 4 + i * 3, 1, 0xd8d0dc); }
    K.putAt('waterlines', { c: mk.c, ax: 15, ay: 25 }, mp.x, mp.y - 24, K.depth(mh.gx + mh.o.A, mh.gy + mh.o.B) + 1);
    K.zone('waterline', mp.x, mp.y - 40, 60, 50, { label: 'Marks on the wall', pri: 5, act: function (z) {
      K.zsay(z, 'Three old lines scratched into the stone, each with a date too worn to read, all far above your head. Waterlines. Once, the canals came up to here. Now they come exactly to the top of the quay, and not one drop more.');
      clue('old-waterlines');
    } });
    // the Rainmarket
    var MK = VA.market(); K.put('market', MK, L.market.gx, L.market.gy, K.depth(L.market.gx + 2, L.market.gy + 1.5));
    var mkp = K.iso(L.market.gx + 2, L.market.gy + 3);
    K.zone('market', mkp.x, mkp.y - 60, 180, 90, { label: 'The Rainmarket', pri: 2, lines: ['The Rainmarket: a long glass roof on stone arches, rain drumming on it like a thousand small fingers. Inside, stalls of umbrellas, candles, fish and something called "dry socks (genuine)".', 'Under the glass, everything is lit gold. Out here, everything is lit blue. Velmarrow likes to keep the two colours apart.'] });
    S.marketGlow = K.glow(mkp.x, mkp.y - 40, 220, 120, '255,200,120'); S.marketGlow.setAlpha(0);
    // the stalls
    S.stallImgs = {};
    Object.keys(L.stalls).forEach(function (k) { var p = L.stalls[k]; S.stallImgs[k] = K.put('stall-' + k, VA.stall(k), p[0], p[1]); });
    // the Mesa Gate, the signpost, the way back to the road
    var GA = VA.gate(); K.put('gate', GA, L.gate.gx, L.gate.gy, K.depth(L.gate.gx + 0.9, L.gate.gy + GA.B) + 2);
    var gp = K.iso(L.gate.gx + 0.45, L.gate.gy + GA.B / 2); K.zone('gate', gp.x, gp.y - 80, 120, 100, { label: 'The Mesa Gate · tap to go back to the Mesas', pri: 3, act: function (z) { K.zsay(z, GATE_LINES[(S.gateN = ((S.gateN || 0) + 1)) % GATE_LINES.length]); K.hop('east'); } });
    K.put('sign', K.WR.signpost(false), L.sign.gx, L.sign.gy);
    var sp = K.iso(L.sign.gx, L.sign.gy); K.zone('signpost', sp.x, sp.y - 50, 70, 80, { label: 'Signpost · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, SIGN_LINES[0]); K.home(); } });
    var ep = K.iso(ROAD[0][0] + 0.2, ROAD[0][1]); K.zone('east', ep.x, ep.y - 20, 100, 80, { label: 'Out through the Mesa Gate · back to the Mesas', pri: 4, act: function () { K.hop('east'); } });
    // district exits (not open yet)
    var XN = { oldq: 'To the Old Quarter (not yet open)', cath: 'To Cathedral Heights (closed for bell practice)', crown: 'To the Crown (by invitation)', sunken: 'Down to the Sunken Ward (mind the water)' };
    XN.oldq = 'The lane to the Old Quarter · tap to walk there';
    Object.keys(L.exits).forEach(function (k, j) {
      var p = L.exits[k]; K.put('exit-' + k, VA.sign(j + 1), p[0], p[1]); var xp = K.iso(p[0], p[1]);
      if (k === 'oldq') K.zone('exit-oldq', xp.x, xp.y - 40, 70, 70, { label: XN.oldq, pri: 5, act: function (z) { K.zsay(z, EXITS.oldq[0]); if (GW.OldQ && GW.OldQ.go) GW.OldQ.go('lane'); } });
      else if (k === 'crown') K.zone('exit-crown', xp.x, xp.y - 40, 70, 70, { label: 'The royal lane to the Crown', pri: 5, act: function (z) {         // v35: open with an invitation
        var CI = GW.CrownInvite;
        if (CI && CI.invited()) { K.zsay(z, 'Up the royal lane, under the purple banners, with your invitation held carefully out of the rain.'); RT.hopTo('Canal', 'Crown', 'Canal>Crown', 'canal'); return; }
        K.zsay(z, CI && CI.canInvite() ? 'The royal lane to the Crown. A guard taps a sign: "BY INVITATION." "The post comes at midday," he adds, which seems unrelated, but he winks.' : EXITS.crown[(S.crownN = ((S.crownN || 0) + 1)) % EXITS.crown.length]);
      } });
      else if (k === 'sunken') K.zone('exit-sunken', xp.x, xp.y - 40, 70, 70, { label: 'Down the low passage to the Sunken Ward', pri: 5, act: function (z) {      // v36: open
        if (GW.Sunken && GW.Sunken.ready && GW.Sunken.ready()) { K.zsay(z, 'Down the low passage, ducking under the old arch. The bottom steps are underwater, but somebody has laid planks.'); RT.hopTo('Canal', 'Sunken', 'Canal>Sunken', 'canal'); return; }
        K.zsay(z, EXITS.sunken[0]);
      } });
      else K.zone('exit-' + k, xp.x, xp.y - 40, 60, 60, { label: XN[k], lines: EXITS[k], pri: 4 });
    });
    // v33.2: the lower cable-car station, just outside the Mesa Gate; the cable rises out of the sky to the east. Tap to ride back up.
    var LS = { gx: 31.7, gy: 5.7 }, LO = VA.lowerStation(), ldep = K.depth(LS.gx + LO.A, LS.gy + LO.B) + 2;   // in front of the gatehouse
    K.put('lowstation', LO, LS.gx, LS.gy, ldep);
    var rp0 = K.iso(LS.gx + LO.roof.a, LS.gy + LO.roof.b), rx = rp0.x, ry = rp0.y - LO.roof.z * 2, ex = K.BOUNDS.x + K.BOUNDS.w + 20, ey = K.BOUNDS.y - 20;
    var lw = Math.ceil(ex - rx) + 4, lh = Math.ceil(ry - ey) + 4, lc = K.IA.cnv(Math.ceil(lw / 2), Math.ceil(lh / 2)), lg = lc.g;
    for (var lq = 0; lq <= 300; lq++) { var lk = lq / 300, lx = lk * (lw / 2 - 2), ly = (lh / 2 - 2) * (1 - lk) + Math.sin(lk * Math.PI) * 6; K.IA.R(lg, Math.round(lx), Math.round(ly), 1, 1, 0x2a2430); K.IA.R(lg, Math.round(lx), Math.round(ly) - 3, 1, 1, 0x3a3440); }
    K.putAt('lowcables', { c: lc.c, ax: 0, ay: lh / 2 - 2 }, rx, ry + 2, ldep - 1);
    if (GW.MesaArt && GW.MesaArt.cableCar) { S.lowCar = K.reg(S.scene.add.image(rx, ry + 6, K.tex('vc-ccar', GW.MesaArt.cableCar().c)).setOrigin(0.5, 0).setScale(2).setDepth(ldep + 1)); }
    var lsp = K.iso(LS.gx + LO.A * 0.5, LS.gy + LO.B * 0.5);
    K.zone('lowstation', lsp.x, lsp.y - 40, 120, 100, { label: 'The cable car · up to the Rumbleback Mesas', pri: 5, act: function (z) { K.zsay(z, 'You ring the little bell on the landing stage. Somewhere very high up, a big wheel starts to turn.'); K.hop('east'); } });
    // v33: Fennimore's stop at the head of the canal: a ride to the Old Quarter while he is out on the water
    K.put('ridesign', VA.sign(7), 12.3, 2.3); var rsp = K.iso(12.3, 2.3);
    K.zone('ride', rsp.x, rsp.y - 40, 60, 60, { label: 'Gondola stop · a ride to the Old Quarter', pri: 5, act: function (z) {
      if (!fennOut(S.t)) { K.zsay(z, 'Fennimore\'s gondola stop: "RIDES TO THE OLD QUARTER, WHEN I AM UP. - F." He is not up. He is in his hammock at the Guild, singing in his sleep.'); return; }
      K.zsay(z, 'You wave. Fennimore poles over, singing, and holds the gondola steady for you. "The Old Quarter? Lovely. Nine verses. Sit tight."');
      if (GW.OldQ && GW.OldQ.go) GW.OldQ.go('gondola');
    } });
    // the bridges
    S.bridges = {};
    Object.keys(BR).forEach(function (k) {
      var b = BR[k], art = VA.bridge(b.kind, b.L, b.axis, b.W);
      S.bridges[k] = K.put('br-' + k, art, b.gx, b.gy, K.depth(b.gx, b.gy) - 2); b.depth = K.depth(b.gx, b.gy) - 2;
    });
    var hm = K.iso(BR.heron.gx + 3, BR.heron.gy + 0.5); K.zone('heronbridge', hm.x, hm.y - 30, 70, 40, { label: 'The Heron Bridge', pri: 2, lines: ['The Heron Bridge, first of the nine famous bridges of Velmarrow. A stone heron stands in the middle of the parapet, looking down at the water as if it has dropped something in.'] });
    var sm = K.iso(BR.second.gx + 0.5, BR.second.gy + 1.4); K.zone('secondbridge', sm.x, sm.y - 20, 50, 40, { label: 'The Bridge of Second Thoughts', pri: 3, lines: ['The Bridge of Second Thoughts. People walk to the middle, stop, think, and turn round. A sign halfway: "ARE YOU SURE?" Nobody ever is.'] });
    // the Dry Bridge and its queue (egg)
    var QP = VA.queue(); K.put('queue', QP, L.queue.gx, L.queue.gy); S.queueN = 0;
    var qp = K.iso(L.queue.gx, L.queue.gy);
    K.zone('queue', qp.x, qp.y - 30, 90, 50, { label: 'The queue for the Dry Bridge', pri: 5, act: function (z) {
      S.queueN++;
      if (S.queueN === 1) K.zsay(z, 'A queue for the Dry Bridge, the only place in Velmarrow where it does not rain. You join it. The man in front says it moves "at the speed of politeness".');
      else if (S.queueN === 2) K.zsay(z, 'The queue shuffles forward. Somebody at the front is standing under the roof, eyes closed, saying "ahh". Everyone waits for them to finish. Nobody minds.');
      else { K.zsay(z, 'You reach the front, step under the roof of the Dry Bridge, close your eyes, and... a single drip lands on your nose. Then another. It has started raining UNDER the roof. The queue applauds. Apparently this happens to everyone, eventually.'); K.egg('dry-bridge-queue'); S.queueN = 0; }
    } });
    var dm = K.iso(BR.dry.gx + 3, BR.dry.gy + 0.5); K.zone('drybridge', dm.x, dm.y - 50, 90, 40, { label: 'The Dry Bridge', pri: 2, lines: ['The Dry Bridge, roofed in slate. The only place in Velmarrow where it does not rain, which is why there is always a queue, and why nobody ever crosses it quickly.'] });
    // the fountain (egg: a rupee)
    var FO = VA.fountain(); K.put('fountain', FO, L.fountain.gx, L.fountain.gy, K.depth(L.fountain.gx + 1, L.fountain.gy + 1)); S.fountainN = 0;
    var fp = K.iso(L.fountain.gx + 1, L.fountain.gy + 1);
    K.zone('fountain', fp.x, fp.y - 50, 80, 80, { label: 'The heron fountain', pri: 4, act: function (z) {
      S.fountainN++;
      if (S.fountainN % 2 === 1) K.zsay(z, 'The heron fountain, in Fountain Square. People toss rupees in for luck. You reach into your pocket. You have no rupees. Nobody has rupees. You toss in the idea of a rupee.');
      else { K.zsay(z, 'The fountain burbles, considers, and spits a tiny damp card back out at your feet: "I.O.U. ONE (1) LUCK. NO RUSH. - THE FOUNTAIN." Someone named Pim would be proud.'); K.egg('fountain-rupee'); }
    } });
    // the royal gondola, moored and empty
    S.royal = K.put('royal', VA.gondola('royal', -1), L.royal.gx, L.royal.gy, K.depth(L.royal.gx, L.royal.gy) + 1);   // v33.1: moored along the canal, prow to the palace
    var rp = K.iso(L.royal.gx, L.royal.gy); K.zone('royal', rp.x, rp.y - 30, 80, 50, { label: 'The royal gondola', pri: 4, lines: ['The royal gondola, moored at the head of the canal: purple and gold, a little gold crown on the canopy, cushions plumped. Empty. A small sign on the seat: "THE DUCHESS IS OUT. AT SEA. AGAIN."', 'The cushions in the royal gondola are perfectly dry. Everything else in Velmarrow is wet. You wonder how.'] });
    // the statue under the canal (egg: winks in the evening)
    var STA = VA.statue(); S.statue = K.creature('statue', STA, L.statue.gx, L.statue.gy); S.statue.img.setAlpha(0.5).setDepth(-700); S.statue.zh = 20;
    S.statue.zone = K.zone('statue', 0, 0, 50, 40, { label: 'Something under the water', pri: 4, act: function (z) {
      if (statueTime(S.t)) { S.statueT = 2400; K.zsay(z, 'A stone face under the canal, wearing a stone crown, looks up at you through the water... and winks. Quite slowly. Then it goes back to being a statue, as if nothing happened.'); K.egg('statue-wink'); }
      else K.zsay(z, 'Under the water by the Heron Bridge, a stone face wearing a stone crown looks up at the rain. Its expression is hard to read. It might be patience. It might be a joke it has not told yet.');
    } });
    K.place(S.statue, L.statue.gx, L.statue.gy); S.statue.img.setDepth(-700);
    // the underwater bell (a clue, at midnight) and the backwards canal (a clue, at 0.60)
    var bp = K.iso(L.bell.gx, L.bell.gy);
    S.bellRings = [0, 1, 2].map(function (j) { return K.reg(sc.add.image(bp.x, bp.y, K.tex('vc-ripple' + j, VA.ripple(j).c)).setScale(3).setDepth(-650).setAlpha(0)); });
    K.zone('bell', bp.x, bp.y - 10, 80, 40, { label: 'The canal', pri: 3, act: function (z) {
      if (bellTime(S.t)) { K.zsay(z, 'Very softly, from somewhere under the Grand Canal, a bell. Four notes: BONG (the deepest), ding (a high one), dong (the middle), DING (the highest). Rings spread out across the water from right here. Then only the rain. Somebody down there is keeping time, and playing a tune.'); clue('underwater-bell'); }
      else if (backwards(S.t)) { K.zsay(z, 'The canal is flowing BACKWARDS. The gondolas drift the wrong way, the ripples run upstream, and the gondoliers stand very still and pretend not to notice. In a moment it turns round again, as if nothing happened.'); clue('backwards-canal'); }
      else K.zsay(z, 'The Grand Canal, full exactly to the brim. Rain falls into it all day and all night, and it never rises. Not one drop.');
    } });
    var cp2 = K.iso(15.0, 4.5); K.zone('canalN', cp2.x, cp2.y - 10, 90, 40, { label: 'The canal', pri: 1, act: function (z) {
      if (backwards(S.t)) { K.zsay(z, 'The canal is flowing BACKWARDS. The gondolas drift the wrong way, and everyone pretends not to notice. In a moment it turns round again.'); clue('backwards-canal'); }
      else K.zsay(z, 'The Grand Canal, full exactly to the brim. Rain falls into it all day, and it never rises.');
    } });
    // lamps and banners
    S.lampGlows = []; S.lampRefl = [];
    L.lamps.forEach(function (p, j) {
      K.put('lamp', VA.lamp(), p[0], p[1]); var lp = K.iso(p[0], p[1]);
      S.lampGlows.push(K.glow(lp.x, lp.y - 80, 70, 70, '255,210,130'));
      if (inWater(p[0] + 0.6, p[1] + 0.6) || inWater(p[0] - 0.6, p[1] + 0.6)) { var wp2 = K.iso(p[0] + (p[0] > 15 ? -0.7 : 0.7), p[1] + 0.3); S.lampRefl.push(K.reg(sc.add.image(wp2.x, wp2.y + 20, K.radial('vc-refl', 32, [[0, 'rgba(255,200,120,0.8)'], [1, 'rgba(255,200,120,0)']])).setDisplaySize(16, 70).setBlendMode(K.BM('ADD')).setDepth(-640).setAlpha(0))); }
      void j;
    });
    L.banners.forEach(function (p) { K.put('banner', VA.banner(), p[0], p[1]); });
    // rain over everything (sleet in winter), ripples on the water, mist in the morning
    var B = K.BOUNDS; S.rainKeys = [0, 1, 2].map(function (f) { return K.tex('vc-rain2-' + f, MA.rain(f, 170, 220, 120).c); }); S.rain = [];
    for (var ry = B.y - 100; ry < B.y + B.h; ry += 440) for (var rx = B.x; rx < B.x + B.w + 340; rx += 340) S.rain.push(K.reg(sc.add.image(rx, ry, S.rainKeys[0]).setOrigin(0.5, 0).setScale(2).setDepth(K.DEPTH.glow - 21).setAlpha(0.22)));
    S.ripKeys = [0, 1, 2].map(function (f) { return K.tex('vc-ripple' + f, VA.ripple(f).c); }); S.ripples = [];
    var rr = K.IA.rng(7272);
    for (i = 0; i < 36; i++) { var p = ripSpot(rr); S.ripples.push({ img: K.reg(sc.add.image(0, 0, S.ripKeys[0]).setScale(2).setDepth(-660).setAlpha(0.7)), gx: p[0], gy: p[1], t: rr() * 900 }); }
    S.ripRng = rr;
    S.mists = [0, 1, 2, 3].map(function (j) { return { img: K.reg(sc.add.image(0, 0, K.tex('vc-mist', VA.mist().c)).setScale(4).setDepth(K.DEPTH.glow - 22).setAlpha(0)), u: j / 4, y: 120 + j * 170 }; });
    // the side canal's winter ice
    var ice = K.IA.cnv(K.gw, K.gh), ig = ice.g, id = ig.createImageData(K.gw, K.gh), d = id.data, X0 = (B.x - K.OX) / 2, Y0 = B.y / 2;
    for (var y = 0; y < K.gh; y += 1) for (var x = 0; x < K.gw; x += 1) { var X = X0 + x + 0.5, Y = Y0 + y + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32; if (inSide(u, v) && u > -0.3) { var q = (y * K.gw + x) * 4, hh = K.IA.h2(x, y); d[q] = 200 + hh * 30; d[q + 1] = 216 + hh * 24; d[q + 2] = 236; d[q + 3] = hh < 0.04 ? 255 : 170; } }
    ig.putImageData(id, 0, 0); S.ice = K.reg(sc.add.image(B.x, B.y, K.tex('vc-ice', ice.c)).setOrigin(0, 0).setScale(2).setDepth(-1090).setVisible(false));
    // gondolas: Fennimore's, and the Boatman's
    S.gKeys = { down: K.tex('vc-gon2-d', VA.gondola('plain', 1).c), up: K.tex('vc-gon2-u', VA.gondola('plain', -1).c), dd: K.tex('vc-gon2-dd', VA.gondola('dark', 1).c), du: K.tex('vc-gon2-du', VA.gondola('dark', true).c) };
    var G0 = VA.gondola('plain', 1);
    S.gon = { img: K.reg(sc.add.image(0, 0, S.gKeys.down).setOrigin(G0.ax / G0.c.width, G0.ay / G0.c.height).setScale(2)), gy: 6, dir: 1, wait: 0 };
    S.dark = { img: K.reg(sc.add.image(0, 0, S.gKeys.dd).setOrigin(G0.ax / G0.c.width, G0.ay / G0.c.height).setScale(2).setAlpha(0)) };
    buildPeople(K); buildCreatures(K);
  }
  function ripSpot(r) { var x, y, k = 0; do { x = r() < 0.75 ? GRAND[0] + 0.3 + r() * (GRAND[1] - GRAND[0] - 0.6) : r() * 12; y = r() * ROWS; k++; } while (!inWater(x, y) && k < 20); return [x, y]; }
  function clue(id) { try { if (GW.Mystery && GW.Mystery.clue) GW.Mystery.clue(id); } catch (e) { /* optional */ } }

  // ---------- people ----------
  var LOOKS = {
    ondine: { id: 'ondine', style: 'beret', hat: 0x2a3a6a, coat: 0x3a5a9a, skin: 0xe8c0a0, hair: 0x6a3a2a, accent: 0xc89a34, sleeve: 0x3a5a9a, pants: 0x2a2a3a, shoe: 0x1a1a24 },
    fenn: { id: 'fenn', style: 'sun', hat: 0xe0c070, coat: 0xf0ece4, skin: 0x8a5a36, hair: 0x5a3a20, accent: 0xc8303a, sleeve: 0x1a1a2a, pants: 0x1a1a2a, shoe: 0x2a1a14, animal: 'otter', fur2: 0x4a2a16, muzzle: 0xd8b890 },
    hesketh: { id: 'hesketh', style: 'knit', hat: 0x6a3a5a, coat: 0x5a6a5a, skin: 0x8a8a92, hair: 0x2a2a2e, accent: 0xf0ece4, sleeve: 0x5a6a5a, pants: 0x3a3a3a, shoe: 0x2a2020, animal: 'badger', fur2: 0x1a1a1e, muzzle: 0xf0ece4 },
    bettony: { id: 'bettony', style: 'toque', hat: 0xf4f0e8, coat: 0xc85a7a, skin: 0xf0c8a8, hair: 0xd8a040, accent: 0xf4f0e8, sleeve: 0xf4f0e8, pants: 0x5a3a4a, shoe: 0x3a2a2a },
    drum: { id: 'drum', style: 'tall', hat: 0x2a1a2a, coat: 0xa8302a, skin: 0xc89070, hair: 0x3a2a1a, accent: 0xe0bc54, sleeve: 0xa8302a, pants: 0x2a2a3a, shoe: 0x1a1a1a },
    mantle: { id: 'mantle', style: 'tall', hat: 0x3a1a4a, coat: 0x6a2a8a, skin: 0xf0d0b8, hair: 0xd8d0c8, accent: 0xe0bc54, sleeve: 0x6a2a8a, pants: 0x3a2a4a, shoe: 0x1a1a24 },
    umbrella: { id: 'umb', style: 'souwester', hat: 0x3a6a9a, coat: 0x2a4a6a, skin: 0xb8805a, hair: 0x2a1a14, accent: 0xf0cc30, sleeve: 0x2a4a6a, pants: 0x3a3a48, shoe: 0x2a2020 },
    candle: { id: 'cdl', style: 'hood', hat: 0x5a4a3a, coat: 0x7a6a4a, skin: 0xe8c0a0, hair: 0xa8a8b0, accent: 0xffd890, sleeve: 0x7a6a4a, pants: 0x4a3a3a, shoe: 0x2a2020 },
    gully: { id: 'gully', style: 'knit', hat: 0x2f7a7a, coat: 0x6a3a8a, skin: 0xb88262, hair: 0x2a2026, accent: 0xe8d8a8, sleeve: 0x6a3a8a, pants: 0x3a3048, shoe: 0x2a2020 },
    puddle: { id: 'puddle', style: 'cap', hat: 0x5a2a7a, coat: 0x2f7a7a, skin: 0xe8b890, hair: 0x2a1a2a, accent: 0xf0cc30, sleeve: 0x2f7a7a, pants: 0x3a2a4a, shoe: 0x2a1c2a },
    boatman: { id: 'boatman', style: 'hood', hat: 0x1a1a2a, coat: 0x1e1e30, skin: 0xb8a898, hair: 0x6a6a7a, accent: 0xa8d8f0, sleeve: 0x1e1e30, pants: 0x1a1a24, shoe: 0x101018 }
  };
  var LINES = {
    ondine: ['"Postmistress Ondine Weir. Everything gets stamped twice in Velmarrow. Once to send it, once to be sure. Twice to be very sure. That is three. I lose count."', '"Your letter? Everything here is damp, dear. The ink runs. We read the run."', '"Tibbs comes at half past the middle of the day, every day, rain or rain."'],
    fenn: ['"Fennimore Slipp, gondolier! I sing as I pole. Badly! Proudly! The canal does not mind. The canal has heard worse. The canal has heard the Duchess."', '"Hold on to your hat! No, really. The last one is still going round the Grand Canal. It has seen more of Velmarrow than I have."', '"Some afternoons the canal flows the wrong way for a minute. We stand very still and let it. You do not argue with water."'],
    hesketh: ['"Mother Hesketh\'s fish! Fried in the dry, served in the wet. Hot as an argument."', '"Badger? Yes. Badger who fries fish in the rain. Every city has one. Velmarrow has the best one."', '"Gully Brack eats here when he is ashore. Very gentle with the batter. Says it has feelings."'],
    bettony: ['"Cake? The only dry things in Velmarrow are under my glass domes. Come in! Wipe your feet! Wipe your eyebrows!"', '"Sabra at Kettle Rock says my cake is very good. I say her tea is very good. We have been saying it for twenty years."'],
    drum: ['"HEAR YE! THE WEATHER! RAIN! CONTINUING!" He lowers his bell. "Same as yesterday. Same as tomorrow. People like to be told."', '"Crier Tobias Drum. Forty years of announcing the rain. One day I shall announce sun, and the city will faint."', '"The water? It never rises. Not one drop. I do not announce that. Nobody asked me to. Nobody asks."'],
    mantle: ['"Lord Pluvius Mantle. Yes, it is my OWN cloud. It rains harder on me because I am important. Look how important I am! Positively DRENCHED."', '"The Dry Bridge? Me? Stand under a ROOF? Like a nobody? I would sooner be dry. I mean, I would sooner DIE. Same thing, really."', '"The Duchess has the biggest cloud of all. Follows her across the sea. One day, mine will be that big."'],
    umbrella: ['"Umbrellas! Very nice umbrellas! For looking at. Nobody here actually opens one. The rain takes it personally."', '"The proper umbrella shop is in the Old Quarter. Very strange stock. I am just the stall."'],
    candle: ['"Candles! For the windows! Every window in Velmarrow has a light in it at night, so the city can see itself in the water."', '"Wax keeps dry. Wicks keep dry. I keep dry. Mostly."'],
    gully: ['Gully Brack, ashore, holding a paper cone of Mother Hesketh\'s fish very gently. "Shore leave. The ship is moored. The cannons are having a rest."', '"Her Grace? At home, up at the Crown, with her feet up. Or at sea. Or both. Hard to tell with her."'],
    puddle: ['Puddle Splash, on the Heron Bridge, leaning over the parapet. "I am LOOKING OUT. Somebody has to. The canal never rises. I check anyway."', '"Pip owes ME a biscuit now. It is complicated."'],
    boatman: ['A hooded boatman in a dark gondola, with a pale lantern. He looks at you, nods politely, and says nothing at all. The rain does not seem to land on him.', 'The Boatman lifts one hand from his pole, points down at the water, and then at the sky, and then at you. Then he goes back to waiting. For what, he does not say.', '"Not today," says the Boatman, very quietly. "But soon." It is the only thing he has ever said.']
  };
  var SP = {
    ondine: { at: [22.9, 4.5], face: 'down', act: 'At the post office door, waiting for Tibbs (and the post, and the rain, all at once)' },
    hesketh: { at: [9.9, 5.15], face: 'down', anim: 'sweep', act: 'Frying fish at her stall, hot as an argument' },
    bettony: { at: [20.6, 16.5], face: 'down', anim: 'wave', act: 'Out on the quay with a tray of cake, under a cloth' },
    drum: { at: [9.2, 15.6], face: 'down', act: 'In Fountain Square, waiting for the hour to announce the rain' },
    umbrella: { at: [8.0, 6.45], face: 'down', act: 'Selling umbrellas nobody opens' },
    candle: { at: [11.5, 4.95], face: 'down', act: 'Selling candles for the windows' },
    gully: { at: [10.5, 6.6], face: 'up', act: 'Ashore on shore leave, eating fish very gently' },
    puddle: { at: [15.3, 7.1], face: 'down', anim: 'wave', act: 'On the Heron Bridge, looking out (the canal is not rising; she checks anyway)' }
  };
  function buildPeople(K) {
    var S = K.S; S.who = {};
    ['ondine', 'hesketh', 'bettony', 'drum', 'mantle', 'umbrella', 'candle', 'gully', 'puddle', 'fenn', 'boatman'].forEach(function (id) {
      var nm = { ondine: 'Postmistress Ondine Weir', hesketh: 'Mother Hesketh', bettony: 'Bettony Fairweather', drum: 'Crier Tobias Drum', mantle: 'Lord Pluvius Mantle', umbrella: 'The umbrella seller', candle: 'The candle seller', gully: 'Gully Brack', puddle: 'Puddle Splash', fenn: 'Fennimore Slipp', boatman: 'The Boatman' }[id];
      var a = K.walker(id, LOOKS[id], nm); a.nm = nm; a.alpha = 0; a.lnc = { n: 0 }; S.who[id] = a;
      a.tap = function (z) { a.talk = 3200; K.zsay(z, K.cyc(LINES[id], a.lnc)); K.info(id, nm, ROLE[id], a.act); };
      var sp = SP[id]; if (sp) { a.x = sp.at[0]; a.y = sp.at[1]; a.face = sp.face || 'down'; a.anim = sp.anim || 'idle'; a.act = sp.act; }
    });
    // Lord Mantle's own cloud, which rains harder on him (egg)
    var MA = GW.MesaArt, sc = S.scene;
    S.mCloud = K.reg(sc.add.image(0, 0, K.tex('vc-mcloud', MA.cloud(9, 34, true).c)).setOrigin(0.5, 1).setScale(2));
    S.mRainKeys = [0, 1, 2].map(function (f) { return K.tex('vc-mrain' + f, MA.rain(f, 24, 34).c); });
    S.mRain = K.reg(sc.add.image(0, 0, S.mRainKeys[0]).setOrigin(0.5, 0).setScale(2).setAlpha(0.9)); S.mCloudN = 0;
    S.mCloudZone = K.zone('mcloud', 0, 0, 60, 34, { label: 'Lord Mantle\'s cloud', pri: 7, act: function (z) {
      S.mCloudN++; S.mBoost = 2500;
      if (S.mCloudN % 3 === 0) { K.zsay(z, 'You poke Lord Mantle\'s cloud a third time. It rains HARDER. Much harder. Lord Mantle is soaked to the bone and absolutely thrilled. "DID YOU SEE THAT? I AM THE MOST IMPORTANT MAN IN THE STREET!"'); K.egg('noble-cloud'); }
      else K.zsay(z, ['Lord Mantle\'s very own cloud, a little grey one, raining on him and only him. It grumbles when you poke it.', 'The cloud rains a little harder. Lord Mantle beams. "Yes. YES. More. I am important today."'][(S.mCloudN - 1) % 2]);
    } });
    // Pocket, the black cat
    var CA = GW.VelArt.cat(); S.cat = K.creature('cat', CA, L.cat[0][0], L.cat[0][1]); S.cat.zh = 18; S.cat.wait = 6000; S.cat.shadow = K.shadow(0, 0, 26, 9);
    S.cat.zone = K.zone('cat', 0, 0, 36, 30, { label: 'A black cat', pri: 7, act: function (z) { K.zsay(z, ['A small black cat with yellow eyes, perfectly dry in the pouring rain. A tag on its collar: POCKET. It looks at you as if it knows where you are going next. It probably does.', 'Pocket washes one paw, unhurried. The rain goes round it. Nobody in Velmarrow finds this strange. Nobody in Velmarrow finds anything strange.', 'Pocket gets up, walks three steps, and sits down again, facing the water. Whatever it is waiting for is under there.'][(S.catN = (S.catN || 0) + 1) % 3]); K.info('pocket', 'Pocket', 'A black cat (in a different district each day)', 'Watching the water'); } });
    K.makeTibbs(['"Post! Last stop! Velmarrow post office, and then all the way back. The pony likes Velmarrow. The pony likes puddles."', '"Ondine stamps everything twice. I have stopped asking."', '"Wet? I came from the desert this morning. This is lovely."']);
  }
  var ROLE = { ondine: 'Postmistress of Velmarrow', hesketh: 'Fried fish, the Rainmarket (badger)', bettony: 'Baker, the Dry Slice', drum: 'Town crier', mantle: 'A noble, with his own cloud', umbrella: 'Stallholder, the Rainmarket', candle: 'Stallholder, the Rainmarket', gully: 'First mate of the Duchess (on shore leave)', puddle: 'Cabin kid of the Duchess (on shore leave)', fenn: 'Gondolier (otter)', boatman: 'A boatman. Nobody knows more.' };
  function here(id, t) {
    switch (id) {
      case 'ondine': return ondineOut(t);
      case 'hesketh': return heskethOut(t);
      case 'bettony': return bettonyOut(t);
      case 'drum': return win(t, 0.25, 0.85);
      case 'mantle': return win(t, 0.30, 0.78);
      case 'umbrella': case 'candle': return win(t, 0.28, 0.80);
      case 'gully': case 'puddle': return RT.crewAshore(t) && !(RT.crewAtCrown && RT.crewAtCrown(t));   // v35: 0.86-0.92 they walk Her Grace home to the Crown
      default: return false;
    }
  }
  function tickPeople(K, dt, time) {
    var S = K.S, t = S.t;
    ['ondine', 'hesketh', 'bettony', 'drum', 'umbrella', 'candle', 'gully', 'puddle'].forEach(function (id) {
      var a = S.who[id], sp = SP[id], on = here(id, t);
      a.alpha = clamp(a.alpha + (on ? dt : -dt) / 700, 0, 1);
      if (a.talk > 0) a.talk -= dt;
      a.x = sp.at[0]; a.y = sp.at[1]; a.anim = a.talk > 0 ? 'wave' : (sp.anim || 'idle'); a.face = sp.face || 'down'; a.act = sp.act;
      K.drawWalker(a, time);
    });
    // the crier: every hour, on the hour, he announces the rain
    var hr = Math.floor(tm(t) * 24); if (here('drum', t) && hr !== S.lastHour) { S.lastHour = hr; var dp = K.iso(SP.drum.at[0], SP.drum.at[1]); K.puff(dp.x - 40, dp.y - 90, 'RAIN! CONTINUING!', '#f0c860'); S.who.drum.talk = 1500; }
    // Lord Mantle strolls the main way between the market and the Dry Bridge (and never under its roof), with his cloud
    var m = S.who.mantle, on = here('mantle', t);
    if (m.first == null) { m.first = true; m.s = 6.0; m.dir = 1; m.x = K.roadAt(6)[0]; m.y = K.roadAt(6)[1]; }
    m.alpha = clamp(m.alpha + (on ? dt : -dt) / 700, 0, 1);
    var walking = false;
    if (m.talk > 0) m.talk -= dt; else if (on) { m.s += m.dir * dt * 0.00018; if (m.s > 11.3) { m.s = 11.3; m.dir = -1; m.pause = 4000; } if (m.s < 5.2) { m.s = 5.2; m.dir = 1; m.pause = 4000; } if (m.pause > 0) { m.pause -= dt; m.s -= m.dir * dt * 0.00018; } else walking = true; }
    var mp = K.roadAt(m.s), mq = K.roadAt(m.s + m.dir * 0.05); m.x = mp[0]; m.y = mp[1];
    m.anim = walking ? 'walk' : (m.talk > 0 ? 'wave' : 'idle'); if (walking) m.face = K.faceOf(mq[0] - mp[0], mq[1] - mp[1]);
    m.act = walking ? 'Strolling in his own personal downpour, nodding at people (they nod back, wetly)' : 'Standing very importantly in the rain';
    K.drawWalker(m, time);
    var mw = K.iso(m.x, m.y), boost = S.mBoost > 0; if (boost) S.mBoost -= dt;
    S.mCloud.setPosition(mw.x, mw.y - (m.lift || 0) - 92 + Math.sin(time * 0.003) * 2).setDepth(K.depth(m.x, m.y) + 6).setAlpha(m.alpha).setVisible(S.active && m.alpha > 0.05).setScale(boost ? 2.4 : 2);
    S.mRain.setPosition(mw.x, mw.y - (m.lift || 0) - 94).setTexture(S.mRainKeys[Math.floor(time / (boost ? 50 : 90)) % 3]).setDepth(K.depth(m.x, m.y) + 5).setAlpha(m.alpha * (boost ? 1 : 0.85)).setVisible(S.active && m.alpha > 0.05);
    K.moveZone(S.mCloudZone, mw.x, mw.y - (m.lift || 0) - 104); S.mCloudZone.off = m.alpha < 0.5;
    // Fennimore on his gondola, the Boatman in his
    tickGondolas(K, dt, time);
    // Pocket the cat (on cat days): walks between four spots
    var c = S.cat, catOn = RT.catMap(K.dayIndex()) === 'Canal';
    c.zone.off = !catOn; c.img.setVisible(S.active && catOn); c.shadow.setVisible(S.active && catOn);
    if (catOn) { K.walkRoad(c, CAT_STOPS, dt, 0.0007, 10000);   /* v34: along the streets and over the bridges, never across the water */ c.img.setTexture(c.moving ? c.keys.walk[Math.floor(time / 160) % 2] : c.keys.sit[Math.floor(time / 1400) % 2]); var cpp = K.iso(c.gx, c.gy); c.shadow.setPosition(cpp.x, cpp.y); }
  }
  function tickGondolas(K, dt, time) {
    var S = K.S, t = S.t, g = S.gon, f = S.who.fenn, back = backwards(t), on = fennOut(t);
    // the gondola runs the Grand Canal between the two stops; it pauses at each; at 0.60 the canal briefly runs backwards
    var hush = GW.bellsAnswered && Date.now() - GW.bellsAnswered < 8000;   // v34: when the tower bells are rung as the water rings, every gondola stops for a moment
    if (hush) dt = 0;
    if (on) {
      if (g.wait > 0) g.wait -= dt;
      else { g.gy += (back ? -g.dir * 0.6 : g.dir) * dt * 0.0011; if (g.gy > L.stops[1]) { g.gy = L.stops[1]; g.dir = -1; g.wait = 7000; } if (g.gy < L.stops[0]) { g.gy = L.stops[0]; g.dir = 1; g.wait = 7000; } }
    } else { g.gy += (L.stops[1] - g.gy) * Math.min(1, dt * 0.002); g.dir = 1; }
    var gx = L.gondola[0], gy = g.gy, gp = K.iso(gx, gy), under = behindBridge(gx, gy), bob = Math.sin(time * 0.002) * 1.5;
    var dd = under ? under.depth - 1 : K.depth(gx, gy) + 2;
    g.img.setTexture(g.dir > 0 ? S.gKeys.down : S.gKeys.up).setPosition(gp.x, gp.y + 4 + bob).setDepth(dd).setVisible(S.active);
    f.alpha = clamp(f.alpha + (on ? dt : -dt) / 700, 0, 1);
    if (f.talk > 0) f.talk -= dt;
    // v33.1: Fennimore stands on the stern platform, in the boat, at deck height; under a bridge he crouches
    var near = under || underDeck(gx, gy + 0.5 * g.dir) || underDeck(gx, gy - 0.5 * g.dir);
    f.x = gx; f.y = gy - g.dir * 0.48; f.liftAbs = 4 + Math.round(bob); f.face = g.dir > 0 ? 'down' : 'up';
    f.anim = near ? 'sit' : f.talk > 0 ? 'wave' : g.wait > 0 ? 'idle' : 'sweep';
    f.act = back ? 'Standing very still while the canal goes backwards' : g.wait > 0 ? 'Waiting at the gondola stop, humming' : 'Poling his gondola down the Grand Canal, singing (badly)';
    var uf = behindBridge(f.x, f.y);                    // v33.1: under a bridge, the deck hides him (he ducks)
    K.drawWalker(f, time, uf ? (uf.depth - 2) - (K.depth(f.x, f.y) + 3 + (f.liftAbs > 0 ? 8 : 0)) : 0);
    // the Boatman: at one of three canal spots by time of day, never two; none in the small hours
    var b = S.who.boatman, spot = null; L.boatman.forEach(function (q) { if (win(t, q.w[0], q.w[1])) spot = q; });
    b.alpha = clamp(b.alpha + (spot ? dt : -dt) / 900, 0, 1);
    if (spot && b.spot !== spot && b.alpha < 0.05) b.spot = spot;
    if (!b.spot) b.spot = spot || L.boatman[0];
    var bx = b.spot.at[0], by = b.spot.at[1], bp = K.iso(bx, by), bb = Math.sin(time * 0.0017) * 1.2;
    S.dark.img.setPosition(bp.x, bp.y + 4 + bb).setDepth(K.depth(bx, by) + 2).setAlpha(b.alpha).setVisible(S.active && b.alpha > 0.02);
    if (b.talk > 0) b.talk -= dt;
    b.x = bx; b.y = by - 0.48; b.liftAbs = 4 + Math.round(bb); b.face = 'down'; b.anim = 'idle'; b.act = 'Waiting in a dark gondola, saying nothing';
    K.drawWalker(b, time);
  }

  // ---------- creatures ----------
  function buildCreatures(K) {
    var S = K.S, VA = GW.VelArt;
    var CP = VA.carp(); S.carp = [0, 1, 2, 3].map(function (j) { var c = K.creature('carp' + j, CP, 15, 3 + j * 5); c.img.setBlendMode(K.BM('ADD')).setDepth(-655); c.zh = 6; c.u = j * 0.25; c.zone = K.zone('carp' + j, 0, 0, 40, 26, { label: 'A light under the water', pri: 6, act: function (z) { K.sight('lantern-carp'); K.zsay(z, 'A golden glow under the canal, drifting. A Lantern Carp: a fish that shines at night so the canal can see where it is going. It turns, slowly, and lights up the underside of the bridge.'); } }); return c; });
    var FR = VA.frog(); S.frogs = L.frogs.map(function (p, j) { var f = K.creature('frog' + j, FR, p[0], p[1]); f.zh = 10; f.ph = j * 300; K.place(f, p[0], p[1]); return f; });
    var fp = K.iso(L.frogs[1][0], L.frogs[1][1]); K.zone('frogs', fp.x, fp.y - 10, 60, 40, { label: 'Frogs on the canal steps', pri: 6, act: function (z) { K.sight('choir-frogs'); S.frogLoud = 3000; K.zsay(z, 'Three frogs on the canal steps, singing in three parts: low, middle, and very slightly flat. Choir Frogs. They sing louder when it rains harder, which in Velmarrow means always. The flat one is the conductor.'); } });
    var GU = VA.gull(), ph = S.houses.post, gx = ph.h.gx + ph.h.o.A, gy = ph.h.gy + ph.h.o.B, gp = K.iso(gx, gy);
    S.gull = K.creature('gull', GU, gx, gy); S.gull.img.setPosition(gp.x - 2, gp.y - ph.art.H * 2 - 2).setDepth(K.depth(gx, gy) + 4);
    K.zone('gull', gp.x, gp.y - ph.art.H * 2 - 12, 34, 30, { label: 'A gull on the gutter', pri: 6, act: function (z) { K.sight('spout-gull'); K.zsay(z, 'A gull on the corner of the post office roof, drinking from the gargoyle spout. A Spout Gull: it drinks only from spouts, never from puddles, and it looks at you as if you drink from puddles.'); } });
  }
  function tickCreatures(K, dt, time) {
    var S = K.S, night = win(S.t, 0.85, 0.22);
    S.carp.forEach(function (c, j) {
      c.u = (c.u + dt * 0.00002 * (j % 2 ? 1 : -1) + 1) % 1; var gy = 1 + c.u * 20, gx = 14.0 + j * 0.6 + Math.sin(c.u * 12 + j) * 0.5;
      var p = K.iso(gx, gy), under = underDeck(gx, gy);
      c.img.setPosition(p.x, p.y + 2).setTexture(c.keys.swim[Math.floor((time + j * 400) / 600) % 2]).setFlipX(j % 2 === 0).setAlpha(night ? 0.85 : 0).setVisible(S.active && night).setDepth(under ? under.depth - 2 : -655);
      K.moveZone(c.zone, p.x, p.y - 4); c.zone.off = !night;
    });
    S.frogs.forEach(function (f) { f.img.setTexture(f.keys.sing[Math.floor((time + f.ph) / (S.frogLoud > 0 ? 160 : 420)) % 2]); });
    if (S.frogLoud > 0) S.frogLoud -= dt;
    S.gull.img.setTexture(S.gull.keys.sit[Math.floor(time / 2300) % 2]);
  }

  // ---------- weather, light, the canal's habits ----------
  function tickWorld(K, dt, time) {
    if (K.S.lowCar && K.S.lowCar.setRotation) K.S.lowCar.setRotation(0.05 * Math.sin(time * 0.0016));   // v33.2: the waiting car sways a little
    var S = K.S, t = S.t, nk = K.sstep(0.35, 0.8, S.night), winter = K.season() === 'winter', back = backwards(t);
    var fr = Math.floor(time / (winter ? 160 : 80)) % 3;
    S.rain.forEach(function (r, j) { r.setTexture(S.rainKeys[(fr + j) % 3]).setAlpha((winter ? 0.28 : 0.22) * (1 - 0.4 * nk) * (RT.rainHush ? RT.rainHush() : 1)).setVisible(S.active); if (winter) r.setTint(0xf4f8ff); else r.clearTint(); });
    S.ripples.forEach(function (r) {
      r.t += dt; var k = Math.floor(r.t / 220);
      if (k > 2) { r.t = 0; k = 0; var p = ripSpot(S.ripRng); r.gx = p[0]; r.gy = p[1]; }
      if (back) r.gy -= dt * 0.0006;
      var p2 = K.iso(r.gx, r.gy); r.img.setTexture(S.ripKeys[k]).setPosition(p2.x, p2.y).setVisible(S.active && !(winter && inSide(r.gx, r.gy)));
    });
    // mist in the morning
    var morning = Math.max(0, 1 - Math.abs(tm(t) - 0.28) / 0.08);
    S.mists.forEach(function (m) { m.u = (m.u + dt * 0.000006) % 1; m.img.setPosition(K.BOUNDS.x + m.u * K.BOUNDS.w, K.BOUNDS.y + m.y).setAlpha(0.55 * morning).setVisible(S.active && morning > 0.02); });
    // lamps and windows light up at dusk; reflections on the water
    var lit = Math.max(nk, S.dusk * 0.9);
    S.lampGlows.forEach(function (gl) { gl.setAlpha(lit * (0.55 + 0.08 * Math.sin(time * 0.004))); });
    S.lampRefl.forEach(function (rf, j) { rf.setAlpha(lit * (0.5 + 0.2 * Math.sin(time * 0.006 + j))); });
    Object.keys(S.houses).forEach(function (k) { var h = S.houses[k]; if (h.glow) h.glow.setAlpha(lit * 0.5); });
    S.marketGlow.setAlpha(lit * 0.45 + 0.1);
    S.ice.setVisible(S.active && winter);
    // the bell rings at midnight; the statue winks when tapped in the evening; the heron glints when tapped
    var bell = bellTime(t), bk = (time % 2400) / 2400;
    S.bellRings.forEach(function (r, j) { var kk = (bk + j / 3) % 1; r.setScale(2 + kk * 4).setAlpha(bell ? 0.7 * (1 - kk) : 0); });
    if (bell && Math.floor(time / 2400) !== S.lastBong) { S.lastBong = Math.floor(time / 2400); var bp = K.iso(L.bell.gx, L.bell.gy); K.puff(bp.x - 10, bp.y - 30, 'bong', '#c8d8f8'); }
    if (S.statueT > 0) { S.statueT -= dt; S.statue.img.setTexture(S.statue.keys.look[S.statueT > 1200 ? 1 : 2]); } else S.statue.img.setTexture(S.statue.keys.look[0]);
    S.statue.img.setAlpha(0.42 + 0.06 * Math.sin(time * 0.002)).setDepth(-700);
    if (S.heronFlash > 0) { S.heronFlash -= dt; S.heronGlint.setAlpha(Math.sin(S.heronFlash / 1600 * Math.PI) * 0.9); } else S.heronGlint.setAlpha(0);
  }
  function ambient(K) {                                // morning silver-blue, afternoon grey-green, evening plum, midnight indigo
    var S = K.S, t = tm(S.t), tint, a;
    if (t >= 0.20 && t < 0.36) { tint = 0xc8d8f0; a = 0.16; }
    else if (t >= 0.36 && t < 0.62) { tint = 0x9aa89c; a = 0.10; }
    else if (t >= 0.62 && t < 0.82) { tint = 0x6a4a8a; a = 0.14; }
    else { tint = 0x2a2a6a; a = 0.22; }
    S.wash.setTint(tint).setAlpha(a).setBlendMode(0);
  }
  function seasonFn() { }
  function tick(K, dt, time) {
    tickWorld(K, dt, time); tickPeople(K, dt, time); K.tickTibbs(dt, time); tickCreatures(K, dt, time);
    if (GW.VelUI && GW.VelUI.tick) GW.VelUI.tick('canal');
  }
  function clear(K) { var S = K.S; S.queueN = 0; S.fountainN = 0; S.mCloudN = 0; S.heronN = 0; }
  function list(K) {
    var S = K.S, out = [], t = S.t;
    ['ondine', 'hesketh', 'bettony', 'drum', 'mantle', 'umbrella', 'candle', 'gully', 'puddle'].forEach(function (id) { if (here(id, t)) out.push({ id: id, name: S.who[id].nm, role: ROLE[id], activity: S.who[id].act }); });
    if (fennOut(t)) out.push({ id: 'fenn', name: 'Fennimore Slipp', role: ROLE.fenn, activity: S.who.fenn.act });
    if (S.who.boatman.alpha > 0.5) out.push({ id: 'boatman', name: 'The Boatman', role: ROLE.boatman, activity: 'Waiting in a dark gondola' });
    var tr = RT.tibbs('Canal', t); if (tr) out.push({ id: 'tibbs', name: 'Tibbs', role: 'Postal rider of the West Road', activity: tr.dir < 0 ? 'Riding in to the post office' : 'Riding back out through the Mesa Gate' });
    if (RT.catMap(K.dayIndex()) === 'Canal') out.push({ id: '', name: 'Pocket', role: 'A black cat', activity: 'Watching the water' });
    return out;
  }
})();
