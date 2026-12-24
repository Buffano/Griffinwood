/* Griffinwood Village - js/oldquarter.js  (v33)  Velmarrow, district 2: the Old Quarter
 * Crooked lanes of leaning houses round Crooked Square and the backwards clock tower; Lean Street and the Gossip arch;
 * the Steps of Mild Regret; the Ink Canal with its humpback bridge and a gondola stop; a glimpse of Cathedral Heights.
 * Reached from the Grand Canal by the lane (the Old Quarter sign) or by Fennimore's gondola (while he is out on the water),
 * or by the district panel. Built with GW.RoadTrip.kit at OX 78000, lazily, on first entry.
 * People: Tockwell Pell (clockmaker, Cogsworthy Pell's cousin; clockwork), Mabel Gamp (umbrellas), Quillon Crane (books;
 *   heron folk), Widow Pruett and Mrs Haddow (the Gossip, at their windows), Nib (lamplighter; hedgehog folk),
 *   Pocket the cat (on Old Quarter days), the Boatman (the Ink Canal, late evening only).
 * Eggs: tower-forwards, gossip-arch, regret-steps, lamp-chat (+ three in the rooms, js/interior-velmarrow2.js).
 * Clues (GW.Mystery): clocks-canal (the tower runs forwards at 0.60-0.63, the minute the Grand Canal runs backwards).
 * Creatures: tick-pigeon, gutter-newt, inkfish. All original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 30, ROWS = 20;
  var ROAD = [[29.6, 9.6], [26.0, 10.2], [23.0, 8.4], [20.0, 7.6], [16.0, 6.8], [12.6, 7.4], [9.4, 9.0], [8.6, 12.9], [7.0, 13.0], [4.4, 13.0], [3.6, 15.8], [2.6, 18.2]];
  var INK = [5.0, 6.0];                                     // the Ink Canal runs along gy at gx 5.0-6.0
  var BR = { ink: { gx: 4.6, gy: 12.55, L: 1.8, W: 0.9, axis: 'a', kind: 'plain' } };
  var L = {
    tower: { gx: 10.8, gy: 4.6 }, square: { gx: 12.4, gy: 7.6 }, well: { gx: 13.4, gy: 8.3 },
    arch: { gx: 19.6, gy: 6.6, B: 2.0 }, steps: { gx: 18.8, gy: 3.4 }, rack: { gx: 24.3, gy: 8.0 },
    stop: { gx: 6.6, gy: 4.2 }, cath: { gx: 2.0, gy: 18.6 }, exitE: { gx: 28.6, gy: 8.6 },
    lamps: [[27.6, 9.0], [24.4, 8.8], [21.4, 8.6], [17.4, 6.0], [14.8, 8.0], [10.6, 8.6], [9.6, 11.4], [7.4, 12.2], [3.9, 12.2], [3.8, 17.0]],
    washing: [[16.6, 8.2, 1], [24.6, 9.6, 2], [9.8, 10.6, 3]],
    boatman: { w: [0.82, 0.95], at: [5.5, 7.4] },
    cat: [[12.0, 8.6], [21.6, 9.4], [7.6, 11.0], [14.6, 6.2]],
    newt: { house: 'h5' }
  };
  var CAT_STOPS = [1.2, 4.6, 6.4, 9.6];                  // Pocket's stopping points along the road (road s values)
  var HOUSES = [
    { id: 'clocks', gx: 12.9, gy: 3.6, o: { A: 2.6, B: 2.0, floors: 2, roof: 'steep', wall: 'ochre', door: 1.4, shop: 'clocks', lit: 0.8, seed: 41, lean: 0.0036 } },
    { id: 'h1', gx: 15.8, gy: 3.0, o: { A: 2.4, B: 2.2, floors: 3, roof: 'steep', wall: 'plum', lit: 0.5, seed: 43, lean: 0.0072 } },
    { id: 'umbrella', gx: 21.8, gy: 4.8, o: { A: 2.4, B: 1.9, floors: 2, roof: 'mansard', wall: 'blue', door: 1.0, shop: 'umbrella', lit: 0.8, seed: 45, lean: -0.0054 } },
    { id: 'h2', gx: 24.6, gy: 5.6, o: { A: 2.2, B: 2.0, floors: 3, roof: 'steep', wall: 'rose', balcony: true, lit: 0.5, seed: 47, lean: 0.0072 } },
    { id: 'books', gx: 1.0, gy: 9.4, o: { A: 2.6, B: 2.0, floors: 2, roof: 'steep', wall: 'stone', door: 2.0, shop: 'books', lit: 0.8, seed: 49, lean: 0.0090 } },
    { id: 'h3', gx: 7.0, gy: 5.6, o: { A: 2.2, B: 2.0, floors: 2, roof: 'spire', wall: 'pale', lit: 0.6, seed: 51, lean: -0.0054 } },
    { id: 'h4', gx: 1.0, gy: 4.2, o: { A: 2.4, B: 2.4, floors: 3, roof: 'steep', wall: 'ochre', lit: 0.5, seed: 53, lean: 0.0054 } },
    { id: 'h5', gx: 14.6, gy: 10.4, o: { A: 2.6, B: 2.2, floors: 3, roof: 'steep', wall: 'rose', lit: 0.5, seed: 55, lean: -0.0072 } },
    { id: 'h6', gx: 18.2, gy: 9.6, o: { A: 2.4, B: 2.0, floors: 2, roof: 'mansard', wall: 'plum', lit: 0.6, seed: 57, lean: 0.0054 } },
    { id: 'h7', gx: 21.6, gy: 10.6, o: { A: 2.4, B: 2.2, floors: 3, roof: 'steep', wall: 'stone', lit: 0.5, seed: 59, lean: -0.0054 } },
    { id: 'h8', gx: 25.4, gy: 12.4, o: { A: 2.2, B: 2.0, floors: 2, roof: 'dome', wall: 'blue', lit: 0.5, seed: 61 } },
    { id: 'h9', gx: 10.6, gy: 12.2, o: { A: 2.2, B: 2.2, floors: 2, roof: 'steep', wall: 'ochre', lit: 0.6, seed: 63, lean: 0.0072 } },
    { id: 'h10', gx: 13.8, gy: 14.0, o: { A: 2.4, B: 2.0, floors: 2, roof: 'steep', wall: 'plum', lit: 0.5, seed: 65, lean: -0.0036 } },
    { id: 'h11', gx: 18.0, gy: 13.2, o: { A: 2.4, B: 2.2, floors: 3, roof: 'spire', wall: 'rose', lit: 0.5, seed: 67, lean: 0.0054 } },
    { id: 'h12', gx: 1.0, gy: 0.8, o: { A: 2.4, B: 2.0, floors: 2, roof: 'mansard', wall: 'plum', lit: 0.5, seed: 69 } },
    { id: 'x1', gx: 6.2, gy: 18.0, o: { A: 2.4, B: 1.8, floors: 2, roof: 'mansard', wall: 'blue', lit: 0.5, seed: 73, lean: -0.005 } },
    { id: 'x2', gx: 9.6, gy: 16.4, o: { A: 2.2, B: 2.2, floors: 3, roof: 'steep', wall: 'plum', lit: 0.5, seed: 75, lean: 0.007 } },
    { id: 'x3', gx: 13.0, gy: 17.0, o: { A: 2.4, B: 2.0, floors: 2, roof: 'steep', wall: 'rose', lit: 0.5, seed: 77, lean: -0.006 } },
    { id: 'x4', gx: 16.8, gy: 16.4, o: { A: 2.4, B: 2.2, floors: 3, roof: 'spire', wall: 'stone', lit: 0.5, seed: 79, lean: 0.005 } },
    { id: 'x5', gx: 20.2, gy: 16.0, o: { A: 2.2, B: 2.2, floors: 2, roof: 'steep', wall: 'ochre', lit: 0.5, seed: 81, lean: -0.007 } },
    { id: 'x6', gx: 23.0, gy: 15.0, o: { A: 2.4, B: 2.2, floors: 3, roof: 'steep', wall: 'plum', lit: 0.5, seed: 83, lean: 0.006 } },
    { id: 'x7', gx: 26.0, gy: 15.4, o: { A: 2.2, B: 2.0, floors: 2, roof: 'dome', wall: 'pale', lit: 0.5, seed: 85 } },
    { id: 'x8', gx: 28.0, gy: 11.6, o: { A: 1.8, B: 2.2, floors: 2, roof: 'steep', wall: 'rose', lit: 0.5, seed: 87, lean: -0.005 } },
    { id: 'x9', gx: 0.4, gy: 13.8, o: { A: 2.0, B: 2.0, floors: 2, roof: 'steep', wall: 'blue', lit: 0.5, seed: 89, lean: 0.006 } },
    { id: 'x10', gx: 22.4, gy: 1.6, o: { A: 2.4, B: 2.0, floors: 3, roof: 'steep', wall: 'stone', lit: 0.5, seed: 91, lean: 0.005 } },
    { id: 'x11', gx: 25.6, gy: 2.6, o: { A: 2.2, B: 2.0, floors: 2, roof: 'mansard', wall: 'ochre', lit: 0.5, seed: 93, lean: -0.006 } },
    { id: 'x12', gx: 27.6, gy: 5.0, o: { A: 2.0, B: 2.4, floors: 3, roof: 'steep', wall: 'plum', lit: 0.5, seed: 95, lean: 0.006 } },
    { id: 'x13', gx: 8.8, gy: 1.4, o: { A: 2.4, B: 2.0, floors: 2, roof: 'steep', wall: 'rose', lit: 0.5, seed: 97, lean: -0.005 } },
    { id: 'x14', gx: 12.0, gy: 0.6, o: { A: 2.4, B: 2.0, floors: 3, roof: 'spire', wall: 'blue', lit: 0.5, seed: 99, lean: 0.004 } },
    { id: 'x15', gx: 6.4, gy: 1.2, o: { A: 2.2, B: 2.0, floors: 2, roof: 'steep', wall: 'stone', lit: 0.5, seed: 101, lean: 0.006 } }
  ];
  var ROOMS = {
    clocks: { key: 'velmarrow-clocks', name: 'Pell & Pell, Clocks', shut: 'Pell & Pell, Clocks. Every clock in the window is running backwards. The sign says OPEN, which, here, may mean SHUT.' },
    umbrella: { key: 'velmarrow-umbrellas', name: 'Gamp\'s Umbrellas', shut: 'Gamp\'s Umbrellas: "UMBRELLAS FOR EVERY WEATHER, INCLUDING SOME WE HAVE NOT HAD YET."' },
    books: { key: 'velmarrow-books', name: 'The Leaning Bookshop', shut: 'The Leaning Bookshop. The whole building leans one way, the books inside lean the other. It evens out.' }
  };
  function inInk(u, v) { return u > INK[0] && u < INK[1] && v > -1.5; }
  function inWater(u, v) { return inInk(u, v); }
  function beyond(u, v) { return u > COLS + 0.4 || v > ROWS + 0.4; }
  function inHouse(gx, gy, pad) { pad = pad || 0; return HOUSES.some(function (h) { return gx > h.gx - pad && gx < h.gx + h.o.A + pad && gy > h.gy - pad && gy < h.gy + h.o.B + pad; }) || (gx > L.tower.gx - pad && gx < L.tower.gx + 1.4 + pad && gy > L.tower.gy - pad && gy < L.tower.gy + 1.4 + pad); }
  function onDeck(gx, gy) {
    for (var k in BR) { var b = BR[k], u = gx - b.gx, v = gy - b.gy; if (u > -0.05 && u < b.L + 0.05 && v > 0.05 && v < b.W - 0.05) return { b: b, u: clamp(u, 0, b.L) }; }
    return null;
  }
  function deckZ(b, u) { return 6 + Math.round(6 * Math.sin(clamp(u / b.L, 0, 1) * Math.PI)); }
  function lift(K, gx, gy) { var d = onDeck(gx, gy); if (d) return deckZ(d.b, d.u) * 2; return inWater(gx, gy) ? -8 : 0; }

  // schedules (the rooms and the villager list read these)
  function tockOut(t) { return win(t, 0.74, 0.80); }                                 // winding the tower clock
  function mabelOut(t) { return win(t, 0.30, 0.36) || win(t, 0.78, 0.82); }          // putting the rack out, taking it in
  function quillonOut(t) { return win(t, 0.48, 0.54); }                              // looking for a book that fell in
  function quillonUp(t) { return win(t, 0.36, 0.42) || win(t, 0.62, 0.70); }         // v33.1: up in the Gallery, reshelving
  function gossipOn(t) { return win(t, 0.28, 0.84); }
  function nibOn(t) { return win(t, 0.72, 0.86); }                                   // the lamp round
  function forwards(t) { return win(t, 0.60, 0.63); }                                // the same minute the Grand Canal runs backwards
  function rackOut(t) { return win(t, 0.33, 0.80); }

  var OldQ = GW.OldQ = RT.kit({
    name: 'OldQ', OX: 78000, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'vo', amb: 'north', snow: 0.4, rumour: 'velmarrow-rain',
    BOUNDS: { x: 78000 - 800, y: -420, w: 1880, h: 1300 },
    title: 'Velmarrow · The Old Quarter', role: 'Crooked lanes, a backwards clock, and the gossip', blurb: 'The houses lean together to talk. The clock tower runs backwards. The rain is softer here; you hear it more than see it.',
    start: { east: [27.4, 9.8], oldq: [27.4, 9.8], gondola: [7.2, 4.8], heights: [3.4, 16.6] },
    tints: { winter: 0xdce4f4, autumn: 0xffd8b0 },
    lift: lift, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: clear,
    onEnter: function () { if (GW.VelUI && GW.VelUI.show) GW.VelUI.show('oldq'); },
    onLeave: function () { if (GW.VelUI && GW.VelUI.hide) GW.VelUI.hide(); }
  });
  RT.register('OldQ', OldQ);
  OldQ.layout = L; OldQ.inWater = inWater; OldQ.inHouse = inHouse; OldQ.onDeck = onDeck;
  OldQ.tockOut = function (t) { return tockOut(t == null ? OldQ._state().t : t); };
  OldQ.mabelOut = function (t) { return mabelOut(t == null ? OldQ._state().t : t); };
  OldQ.quillonOut = function (t) { return quillonOut(t == null ? OldQ._state().t : t); };
  OldQ.quillonUp = function (t) { return quillonUp(t == null ? OldQ._state().t : t); };
  OldQ.forwards = function (t) { return forwards(t == null ? OldQ._state().t : t); };
  OldQ.go = function (how) {                         // from the Grand Canal: 'lane' or 'gondola'
    return RT.hopTo('Canal', 'OldQ', how === 'gondola' ? 'gondola>OldQ' : 'Canal>OldQ', how === 'gondola' ? 'gondola' : 'oldq');
  };

  // ---------- ground: narrow cobbled lanes, Crooked Square, the Ink Canal, rooftops beyond ----------
  function ground(K, u, v, px, py, hp) {
    var IA = K.IA, R = GW.VelArt.RAMP, f = IA.fbm(u * 0.5 + 7, v * 0.5 + 3), k;
    if (u < -0.4 || v < -0.4 || beyond(u, v)) {                                       // the rest of the city: roofs in the rain
      if (u > -0.9 && v > -0.9 && !beyond(u, v) && Math.max(-u, -v) < 0.9) return [hp < 0.3 ? 0x3a3448 : 0x4a4458, 2];
      var ru = Math.floor(u * 1.4 + IA.h2(Math.floor(v * 1.4), 5) * 3), rv = Math.floor(v * 1.4 + IA.h2(Math.floor(u * 1.4), 9) * 3);
      var tile = ((Math.floor((py) / 3) + (px >> 2)) & 1) ? 0 : 1;
      return [[0x2c2a48, 0x34325a, 0x3c3a62, 0x2a2840][(ru * 3 + rv * 5 + tile) & 3], 2];
    }
    if (inWater(u, v)) {
      for (k = 1; k <= 5; k++) if (!inWater(u - k * 0.125, v - k * 0.125)) return [k < 2 ? 0x8a829c : (k + py) % 3 ? 0x544c64 : 0x4a4258, 2];
      var ws = 1 + (f - 0.5) * 2 + (IA.h2(px, py) < 0.02 ? 2 : 0) + Math.sin(v * 3 + f * 6) * 0.4;
      return [[0x101830, 0x18203c, 0x20284a, 0x2c3458, 0x404c78][clamp(Math.round(ws), 0, 4)], 2];   // ink-dark water
    }
    if (inWater(u + 0.18, v + 0.18) || inWater(u - 0.18, v - 0.18)) return [hp < 0.5 ? 0xb4aac0 : 0xa8a0b8, 1];
    var sx = L.square.gx, sy = L.square.gy, sd = Math.hypot(u - sx, v - sy), cobble;
    if (sd < 2.6) {                                                                     // Crooked Square: fan-pattern setts
      var ang = Math.atan2(v - sy, u - sx), fan = (sd * 3.2 + Math.abs(Math.sin(ang * 3)) * 0.6) % 1;
      cobble = fan < 0.12 ? 0x3e384c : [0x8a7c78, 0x7a6e6c, 0x968a84][(Math.floor(sd * 3.2) + Math.floor(ang * 4 + 8)) % 3];
    } else {
      var cu = u * 4 + (Math.floor(v * 4) % 2) * 0.5, cv = v * 4, mu = cu % 1, mv = cv % 1;
      cobble = (mu < 0.1 || mv < 0.12) ? (IA.h2(px, py) < 0.18 ? 0x3e5a3a : 0x3e384c) : [0x6a5e6a, 0x766a74, 0x5e5462, 0x70646e][(Math.floor(cu) * 7 + Math.floor(cv) * 3) & 3];
      var rd = K.segDist(u, v, ROAD);
      if (rd > 1.6) cobble = ((cobble >> 16 & 255) - 14 << 16) | ((cobble >> 8 & 255) - 14 << 8) | ((cobble & 255) - 8);   // the backs of the houses: darker, mossier
    }
    if (IA.fbm(u * 1.4 + 3, v * 1.4) > 0.7) cobble = hp < 0.08 ? 0xc8d4ec : hp < 0.5 ? 0x48506c : 0x525a76;   // puddles
    return [cobble, 0];
  }

  // ---------- build ----------
  var EXIT_LINES = ['The lane back to the Grand Canal. It is the straightest lane in the Old Quarter, which is to say it only bends twice.'];
  var CATH_LINES = ['Up the long steps towards Cathedral Heights. The chain is down; a new sign hangs on it: "BELL PRACTICE CONTINUING. ENTER ANYWAY." A bell rings, wrongly, and apologises.'];
  function clue(id) { try { if (GW.Mystery && GW.Mystery.clue) GW.Mystery.clue(id); } catch (e) { /* optional */ } }
  function build(K) {
    var S = K.S, VA = GW.VelArt, MA = GW.MesaArt, sc = S.scene, i;
    S.L = L;
    // the houses (leaning), with room doors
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
    // the backwards clock tower, its hands, the pigeons on it (egg + clue)
    var TW = VA.tower(), T0 = L.tower; S.tower = K.put('tower', TW, T0.gx, T0.gy, K.depth(T0.gx + 0.7, T0.gy + 0.7));
    var fp = K.iso(T0.gx + TW.face.a, T0.gy + TW.face.b); S.face = { x: fp.x, y: fp.y - TW.face.z * 2 };
    S.hHour = K.reg(sc.add.image(S.face.x, S.face.y, K.tex('vo-hand-h', VA.hand(false).c)).setOrigin(0.5, 0.92).setScale(2));
    S.hMin = K.reg(sc.add.image(S.face.x, S.face.y, K.tex('vo-hand-m', VA.hand(true).c)).setOrigin(0.5, 0.95).setScale(2));
    var dd = K.depth(T0.gx + 0.7, T0.gy + 0.7) + 2; S.hHour.setDepth(dd); S.hMin.setDepth(dd + 1);
    S.towerN = 0;
    K.zone('tower', S.face.x, S.face.y + 10, 70, 90, { label: 'The clock tower', pri: 4, act: function (z) {
      if (forwards(S.t)) { K.zsay(z, 'The clock tower is going FORWARDS. Just for now. Everyone in the square has stopped to look. Tockwell Pell says it happens at the very same minute the Grand Canal runs backwards. "The water and the clocks keep each other honest."'); clue('clocks-canal'); return; }
      S.towerN++;
      if (S.towerN % 3 === 0) { S.fwdT = 4000; K.zsay(z, 'You tap the tower a third time. CLUNK. The hands stop, think, and go FORWARDS. A bell rings. Everyone in Crooked Square looks up, says "ooh", and the hands go back the right way, which here is the wrong way.'); K.egg('tower-forwards'); }
      else K.zsay(z, ['The clock tower of the Old Quarter. Its hands go anticlockwise. Nobody remembers when it started. Nobody has been late since.', 'The tower strikes eleven, then ten, then nine. It is about half past one.'][(S.towerN - 1) % 2]);
    } });
    var PG = VA.pigeon(); S.pigeons = [0, 1, 2].map(function (j) { var p = K.creature('pigeon' + j, PG, T0.gx, T0.gy); var pp = K.iso(T0.gx + 0.3 + j * 0.4, T0.gy + 1.4); p.img.setPosition(pp.x, pp.y - (TW.H - 14) * 2 - 2).setDepth(dd + 2).setFlipX(j === 1); p.ph = j * 500; return p; });
    var pz = K.iso(T0.gx + 0.7, T0.gy + 1.4); K.zone('pigeons', pz.x, pz.y - (TW.H - 14) * 2 - 10, 60, 30, { label: 'Pigeons on the tower', pri: 6, act: function (z) { K.sight('tick-pigeon'); S.cooT = 2400; K.zsay(z, 'Three pigeons on the ledge of the clock tower, cooing the hour. Backwards: "Ooc. Ooc." Tick Pigeons. They have lived on the tower so long that they keep its time, and its manners.'); } });
    // Crooked Square: the well
    var WL = VA.well(); K.put('well', WL, L.well.gx, L.well.gy, K.depth(L.well.gx + 0.6, L.well.gy + 0.6));
    var wp = K.iso(L.well.gx + 0.6, L.well.gy + 0.6); K.zone('well', wp.x, wp.y - 40, 60, 60, { label: 'The well in Crooked Square', pri: 3, lines: ['The well in Crooked Square. You lean over. The water is exactly as high as the canals, to the inch. A bucket comes up full of rain, which is cheating.', 'Somebody has written on the well\'s little roof: "WISHES PROCESSED IN THE ORDER RECEIVED. ESTIMATED WAIT: A WHILE."'] });
    // the Gossip arch (Lean Street), with the two neighbours at their windows (egg)
    var AR = VA.arch(L.arch.B); S.arch = K.put('arch', AR, L.arch.gx, L.arch.gy, K.depth(L.arch.gx + 0.35, L.arch.gy + L.arch.B) + 1);
    S.gossips = [0, 1].map(function (k) {
      var gp2 = K.iso(L.arch.gx + 0.72, L.arch.gy + (k ? L.arch.B - 0.24 : 0.24));
      var keys = [K.tex('vo-gos' + k + '0', VA.gossip(k, 0).c), K.tex('vo-gos' + k + '1', VA.gossip(k, 1).c)];
      return { img: K.reg(sc.add.image(gp2.x, gp2.y - 78, keys[0]).setOrigin(0.5, 1).setScale(2).setDepth(K.depth(L.arch.gx + 0.8, L.arch.gy + L.arch.B) + 2)), keys: keys };
    });
    S.gossipN = 0;
    var ap = K.iso(L.arch.gx + 0.35, L.arch.gy + L.arch.B / 2);
    var GOSSIP = [
      ['"Have you SEEN who is under our arch, Agnes?" "I have, Dot." "Wiped their feet on the way in, Agnes." "Polite, Dot." "Very polite, Agnes."', '"Asked about the clocks, Agnes." "Clever, Dot." "Asked about the WATER, Agnes." "Ooh, Dot."'],
      ['Widow Pruett and Mrs Haddow lean out of their windows over Lean Street, as they do every day, close enough to pass a teacup across. They have not stopped talking since the houses started leaning. Some say the houses lean BECAUSE of them.']
    ];
    K.zone('gossip', ap.x, ap.y - 70, 80, 90, { label: 'The Gossip arch', pri: 4, act: function (z) {
      if (!gossipOn(S.t)) { K.zsay(z, 'The Gossip arch, where two leaning houses meet over Lean Street. The windows are dark. Somewhere above, very softly: "...and then she said..." Even asleep, they are not quite finished.'); return; }
      S.gossipN++; S.gosTalk = 3200;
      if (S.gossipN === 2) { K.zsay(z, 'You stand under the arch. Above you: "There they are again, Dot." "Came back to see us, Agnes." "They found the clock shop, you know." "And they were kind to the cat, Dot." "Kind to the cat, Agnes. That is the important thing." It is nice. It is also true.'); K.egg('gossip-arch'); }
      else K.zsay(z, S.gossipN === 1 ? GOSSIP[1][0] : GOSSIP[0][(S.gossipN - 3) % 2]);
      K.info('gossip', 'Widow Pruett and Mrs Haddow', 'The Gossip (neighbours, Lean Street)', 'Leaning out of their windows, talking');
    } });
    // the Steps of Mild Regret (egg on the third climb)
    var ST = VA.steps(2.4); K.put('steps', ST, L.steps.gx, L.steps.gy, K.depth(L.steps.gx + 1.4, L.steps.gy + 0.45));
    var sp = K.iso(L.steps.gx + 1.6, L.steps.gy + 0.45); S.stepsN = 0;
    K.zone('steps', sp.x, sp.y - 40, 100, 70, { label: 'The Steps of Mild Regret', pri: 3, act: function (z) {
      S.stepsN++;
      if (S.stepsN === 1) K.zsay(z, 'The Steps of Mild Regret. You start up them. Halfway, you stop. You have forgotten something. You come back down.');
      else if (S.stepsN === 2) K.zsay(z, 'Up the Steps of Mild Regret again. Nearly at the top this time. Was the kettle on? You come back down. A man coming the other way nods at you, understandingly, and turns round too.');
      else { K.zsay(z, 'All the way to the top of the Steps of Mild Regret! You stand under the little lamp and remember EXACTLY why you came up. Then you come back down, because that is what the steps are for. A small brass plaque at the bottom: "WELL DONE. NOW, WHAT WERE WE DOING?"'); K.egg('regret-steps'); S.stepsN = 0; }
    } });
    // Mabel's umbrella rack (out on the lane from mid-morning)
    S.rack = K.put('rack', VA.umbrellas(), L.rack.gx, L.rack.gy);
    var rp2 = K.iso(L.rack.gx, L.rack.gy); S.rackZone = K.zone('rack', rp2.x, rp2.y - 40, 60, 60, { label: 'Mabel Gamp\'s umbrella rack', pri: 4, lines: ['A rack of umbrellas outside Gamp\'s: one painted with a little sun, "FOR SUN, IF IT EVER COMES"; one upside down, "FOR COLLECTING"; one with a fish riding on top, "FOR THE FISH". None are for sale. All are for sale. Mabel says it depends.'] });
    // washing lines across the lanes
    L.washing.forEach(function (w) { var wp2 = K.iso(w[0], w[1]); K.putAt('wash', VA.washing(w[2]), wp2.x, wp2.y - 92, K.depth(w[0] + 1, w[1] + 1) + 30); });
    // the Ink Canal: its bridge, the gondola stop (a ride to the Grand Canal while Fennimore is out), the inkfish
    var b = BR.ink, BA = VA.bridge('plain', b.L, 'a', b.W); K.put('br-ink', BA, b.gx, b.gy, K.depth(b.gx, b.gy) - 2); b.depth = K.depth(b.gx, b.gy) - 2;
    var bm = K.iso(b.gx + 0.9, b.gy + 0.45); K.zone('inkbridge', bm.x, bm.y - 26, 60, 34, { label: 'The Ink Canal bridge', pri: 2, lines: ['A humpback bridge over the Ink Canal. The water below is so dark you can see the lamps in it, and the sky, and a little of yourself, in navy blue.'] });
    K.put('stopsign', VA.sign(9), L.stop.gx, L.stop.gy);
    var stp = K.iso(L.stop.gx, L.stop.gy);
    K.zone('stop', stp.x, stp.y - 40, 60, 60, { label: 'Gondola stop · a ride to the Grand Canal', pri: 5, act: function (z) {
      var C = GW.Canal, out = C && C.fennOut ? C.fennOut(S.t) : false;
      if (!out) { K.zsay(z, 'The gondola stop on the Ink Canal. A board: "NEXT GONDOLA: WHEN FENNIMORE IS UP." Fennimore is not up. Fennimore is asleep in the Guild, singing.'); return; }
      K.zsay(z, 'You wave from the gondola stop. Somewhere down the Ink Canal, a voice begins to sing, badly, and gets closer.');
      RT.hopTo('OldQ', 'Canal', 'gondola>Canal', 'gondola');
    } });
    var IF = VA.inkfish(); S.inkfish = [0, 1].map(function (j) { var c = K.creature('ink' + j, IF, 5.5, 3 + j * 8); c.img.setDepth(-655); c.u = j * 0.5; c.zone = K.zone('ink' + j, 0, 0, 50, 24, { label: 'Something in the Ink Canal', pri: 6, act: function (z) { K.sight('inkfish'); K.zsay(z, 'A small dark fish in the Ink Canal, leaving a curly line on the water behind it like handwriting. An Inkfish. You lean closer. The line says, quite clearly, "hello". Then it says "rain". Then it gets bored and does loops.'); } }); return c; });
    // the way out: the lane back to the Grand Canal; the glimpse of Cathedral Heights
    var ep = K.iso(L.exitE.gx, L.exitE.gy); K.put('exitsign', VA.sign(3), L.exitE.gx, L.exitE.gy);
    K.zone('east', ep.x, ep.y - 40, 90, 70, { label: 'The lane to the Grand Canal', pri: 5, act: function (z) { K.zsay(z, EXIT_LINES[0]); RT.hopTo('OldQ', 'Canal', 'OldQ>Canal', 'oldq'); } });
    var cpp = K.iso(L.cath.gx, L.cath.gy); K.put('cathsign', VA.sign(5), L.cath.gx, L.cath.gy);
    K.zone('exit-cath', cpp.x, cpp.y - 40, 70, 70, { label: 'Up the steps to Cathedral Heights', pri: 5, act: function (z) { K.zsay(z, CATH_LINES[0]); RT.hopTo('OldQ', 'Heights', 'OldQ>Heights', 'oldq'); } });   // v34: open
    // lamps (lit in order by Nib on his round), banners
    S.lampGlows = []; S.lampS = [];
    L.lamps.forEach(function (p) { K.put('lamp', VA.lamp(), p[0], p[1]); var lp = K.iso(p[0], p[1]); S.lampGlows.push(K.glow(lp.x, lp.y - 80, 70, 70, '255,210,130')); S.lampS.push(K.nearestS(p[0], p[1])); });
    [[11.6, 9.6], [26.4, 11.0], [8.2, 4.8]].forEach(function (p) { K.put('banner', VA.banner(), p[0], p[1]); });
    // rain (softer under the eaves), ripples on the Ink Canal
    var B = K.BOUNDS; S.rainKeys = [0, 1, 2].map(function (f) { return K.tex('vo-rain2-' + f, MA.rain(f, 170, 220, 120).c); }); S.rain = [];
    for (var ry = B.y - 100; ry < B.y + B.h; ry += 440) for (var rx = B.x; rx < B.x + B.w + 340; rx += 340) S.rain.push(K.reg(sc.add.image(rx, ry, S.rainKeys[0]).setOrigin(0.5, 0).setScale(2).setDepth(K.DEPTH.glow - 21).setAlpha(0.18)));
    S.ripKeys = [0, 1, 2].map(function (f) { return K.tex('vo-ripple' + f, VA.ripple(f).c); }); S.ripples = []; S.rr = K.IA.rng(7878);
    for (i = 0; i < 10; i++) S.ripples.push({ img: K.reg(sc.add.image(0, 0, S.ripKeys[0]).setScale(2).setDepth(-660).setAlpha(0.7)), gx: 5.5, gy: S.rr() * ROWS, t: S.rr() * 600 });
    // the Boatman's dark gondola (late evening, on the Ink Canal only)
    var G0 = VA.gondola('dark', 1);
    S.dark = K.reg(sc.add.image(0, 0, K.tex('vo-gon2-dd', G0.c)).setOrigin(G0.ax / G0.c.width, G0.ay / G0.c.height).setScale(2).setAlpha(0));
    buildPeople(K); buildNewts(K);
  }

  // ---------- people ----------
  var LOOKS = {
    tock: { id: 'tock', style: 'tall', hat: 0x3a2a1a, coat: 0xa87838, skin: 0xd8a858, hair: 0x8a5a2a, accent: 0xe0bc54, sleeve: 0xb88848, pants: 0x6a4a28, shoe: 0x3a2818 },
    mabel: { id: 'mabel', style: 'beret', hat: 0x5a2a7a, coat: 0x3a6a9a, skin: 0xe8b890, hair: 0x8a3a2a, accent: 0xe0bc54, sleeve: 0x3a6a9a, pants: 0x3a3a48, shoe: 0x2a2020 },
    quillon: { id: 'quillon', style: 'tall', hat: 0x3a4a5a, coat: 0x8a9aaa, skin: 0xe8ecf0, hair: 0x9aa4b0, accent: 0x2a3440, sleeve: 0x8a9aaa, pants: 0x4a5462, shoe: 0xc8a040, animal: 'heron', fur2: 0x3a4450 },
    nib: { id: 'nib', style: 'cap', hat: 0x2a3a2a, coat: 0x6a4a2a, skin: 0xb8906a, hair: 0x5a3a20, accent: 0xffc050, sleeve: 0x6a4a2a, pants: 0x3a3a2a, shoe: 0x2a1a14, animal: 'hedgehog', fur2: 0x3a2a1a, fur2b: 0x8a6a4a, muzzle: 0xe8d4b8 },
    boatman: { id: 'boatman', style: 'hood', hat: 0x1a1a2a, coat: 0x1e1e30, skin: 0xb8a898, hair: 0x6a6a7a, accent: 0xa8d8f0, sleeve: 0x1e1e30, pants: 0x1a1a24, shoe: 0x101018 }
  };
  OldQ.LOOKS = LOOKS;                                   // v52: js/guests.js
  var NAMES = { tock: 'Tockwell Pell', mabel: 'Mabel Gamp', quillon: 'Quillon Crane', nib: 'Nib', boatman: 'The Boatman' };
  var ROLE = { tock: 'Clockmaker (Cogsworthy Pell\'s cousin)', mabel: 'Umbrella maker', quillon: 'Bookseller (heron)', nib: 'Lamplighter (hedgehog)', boatman: 'A boatman. Nobody knows more.' };
  var LINES = {
    tock: ['"Goodbye! Goodbye, and welcome." Tockwell Pell bows, and something inside him ticks the wrong way. "Tockwell Pell. My cousin Cogsworthy and I were wound by the same hand, in opposite directions. He says hello first. I say it last."', '"The tower? I wind it every evening. Anticlockwise. If I wound it the other way, I think the whole Quarter would come unstuck."', '"Cogsworthy writes to me from under Griffinwood. I write back. We say the same things. Mine are backwards. Regards to Tuesday."'],
    mabel: ['"Mabel Gamp! Umbrellas! One for sun, one for indoors, one for a fish. The ordinary ones? Sold out. Always sold out. Nobody here opens an umbrella, you know. The rain takes it personally."', '"My best seller is the one that rains on you. People like to feel at home."'],
    quillon: ['Quillon Crane, very tall, very slow, peering into a puddle. "A book fell in. Last spring. I keep looking. It was about staying dry."', '"Books dry on the line like washing. Some come out better. One came out a different book entirely. I sell it anyway."'],
    nib: ['"Evening! Nib, lamplighter. Every lamp in the Quarter, one after another, in order." He points his pole at the next lamp, then remembers something to tell you instead.', '"It takes me all evening. People keep saying hello. I keep saying hello back. The lamps wait. Lamps are patient."'],
    boatman: ['The Boatman, in his dark gondola on the Ink Canal. He nods. The Ink Canal is even quieter than the Grand one. So is he, which you would not have thought possible.', '"Soon," says the Boatman. That is all.']
  };
  var SP = {
    tock: { at: [11.6, 6.6], face: 'up', anim: 'reach', act: 'At the foot of the clock tower, winding it anticlockwise with a key as long as his arm' },
    mabel: { at: [23.6, 8.3], face: 'down', anim: 'reach', act: 'Putting out (or taking in) the umbrella rack' }
  };
  function buildPeople(K) {
    var S = K.S; S.who = {};
    ['tock', 'mabel', 'quillon', 'nib', 'boatman'].forEach(function (id) {
      var nm = NAMES[id], a = K.walker(id, LOOKS[id], nm); a.nm = nm; a.alpha = 0; a.lnc = { n: 0 }; S.who[id] = a;
      a.tap = function (z) {
        if (id === 'nib' && nibOn(S.t)) { S.nibN = (S.nibN || 0) + 1; if (S.nibN % 3 === 0) { a.talk = 6000; S.lampOut = 4000; K.zsay(z, 'Nib lights the lamp beside you with a flourish. "There! Now, did I tell you about my cousin? He is a hedgehog too. Lovely chap. Lives in a hedge, which is a bit obvious..." By the time he finishes, the lamp has gone out. He lights it again. "Where was I?"'); K.egg('lamp-chat'); K.info(id, nm, ROLE[id], a.act); return; } }
        a.talk = 3200; K.zsay(z, K.cyc(LINES[id], a.lnc)); K.info(id, nm, ROLE[id], a.act);
      };
      var sp2 = SP[id]; if (sp2) { a.x = sp2.at[0]; a.y = sp2.at[1]; a.face = sp2.face; a.anim = sp2.anim; a.act = sp2.act; }
    });
    S.pole = K.reg(S.scene.add.image(0, 0, K.tex('vo-pole', GW.VelArt.pole().c)).setOrigin(0.4, 0.96).setScale(2).setAlpha(0));
    var CA = GW.VelArt.cat(); S.cat = K.creature('cat', CA, L.cat[0][0], L.cat[0][1]); S.cat.zh = 18; S.cat.wait = 6000; S.cat.shadow = K.shadow(0, 0, 26, 9);
    S.cat.zone = K.zone('cat', 0, 0, 36, 30, { label: 'A black cat', pri: 7, act: function (z) { K.zsay(z, ['Pocket the black cat, in the Old Quarter today, sitting under the Gossip arch as if it is listening. It probably is.', 'Pocket walks along the top of the Ink Canal wall without looking down. The Inkfish write something under it. Pocket reads it, and looks at you.', 'Pocket sits at the foot of the clock tower and watches the hands go round the wrong way, perfectly calm about it.'][(S.catN = (S.catN || 0) + 1) % 3]); K.info('pocket', 'Pocket', 'A black cat (in a different district each day)', 'Wandering the crooked lanes'); } });
  }
  function buildNewts(K) {
    var S = K.S, h = S.houses[L.newt.house], hh = h.h, gx = hh.gx + hh.o.A - 0.1, gy = hh.gy + hh.o.B, p = K.iso(gx, gy);
    S.pipe = { x: p.x + 2, y0: p.y - 4, y1: p.y - h.art.H * 2 + 6 };
    var pc = K.IA.cnv(4, Math.round((S.pipe.y0 - S.pipe.y1) / 2) + 4); K.IA.R(pc.g, 1, 0, 2, pc.c.height, 0x3a3a48); K.IA.R(pc.g, 1, 0, 1, pc.c.height, 0x5a5a6a);
    K.putAt('pipe', { c: pc.c, ax: 2, ay: pc.c.height - 1 }, S.pipe.x, S.pipe.y0, K.depth(gx, gy) + 1);
    var NW = GW.VelArt.newt(); S.newts = [0, 1].map(function (j) { var n = K.creature('newt' + j, NW, gx, gy); n.img.setDepth(K.depth(gx, gy) + 2); n.u = j * 0.5; return n; });
    K.zone('newts', S.pipe.x, (S.pipe.y0 + S.pipe.y1) / 2, 30, S.pipe.y0 - S.pipe.y1, { label: 'Something on the drainpipe', pri: 6, act: function (z) { K.sight('gutter-newt'); K.zsay(z, 'Two tiny orange newts ride the rainwater down the drainpipe, whoosh, plop onto the cobbles, and climb straight back up for another go. Gutter Newts. Velmarrow has a lot of rain, and they intend to use all of it.'); } });
  }
  function here(id, t) {
    switch (id) {
      case 'tock': return tockOut(t);
      case 'mabel': return mabelOut(t);
      case 'quillon': return quillonOut(t);
      case 'nib': return nibOn(t);
      default: return false;
    }
  }
  function tickPeople(K, dt, time) {
    var S = K.S, t = S.t;
    ['tock', 'mabel'].forEach(function (id) {
      var a = S.who[id], sp2 = SP[id], on = here(id, t);
      a.alpha = clamp(a.alpha + (on ? dt : -dt) / 700, 0, 1); if (a.talk > 0) a.talk -= dt;
      a.x = sp2.at[0]; a.y = sp2.at[1]; a.anim = a.talk > 0 ? 'wave' : sp2.anim; a.face = sp2.face; a.act = sp2.act;
      K.drawWalker(a, time);
    });
    // Quillon stalks the lanes at noon, looking for a book that fell in (between the square and the arch, slowly)
    var q = S.who.quillon, qon = here('quillon', t);
    q.alpha = clamp(q.alpha + (qon ? dt : -dt) / 700, 0, 1); if (q.talk > 0) q.talk -= dt;
    var qk = clamp((tm(t) - 0.48) / 0.06, 0, 1), qs = 5.0 - Math.sin(qk * Math.PI) * 1.6, qp = K.roadAt(qs), qq = K.roadAt(qs + 0.05);
    var stalking = qon && q.talk <= 0 && Math.floor(time / 2600) % 2 === 0;
    q.x = qp[0]; q.y = qp[1]; q.anim = q.talk > 0 ? 'wave' : stalking ? 'walk' : 'idle'; q.face = stalking ? K.faceOf(qq[0] - qp[0], qq[1] - qp[1]) : 'down';
    q.act = stalking ? 'Stalking slowly along the lane, peering into puddles' : 'Standing on one leg, looking into a puddle for a book that fell in';
    K.drawWalker(q, time);
    // Nib walks the lamp round at dusk, from the canal lane to the cathedral steps, lighting each lamp as he passes
    var n = S.who.nib, non = here('nib', t), nk = clamp((tm(t) - 0.72) / 0.14, 0, 1);
    n.alpha = clamp(n.alpha + (non ? dt : -dt) / 700, 0, 1); if (n.talk > 0) n.talk -= dt;
    var ns = nk * (ROAD.length - 1.2), np = K.roadAt(ns), nq = K.roadAt(ns + 0.05), nwalk = non && n.talk <= 0 && Math.floor(time / 1800) % 3 !== 2;
    S.nibS = non ? ns : (win(t, 0.86, 0.25) ? 99 : -1);
    n.x = np[0]; n.y = np[1]; n.anim = n.talk > 0 ? 'wave' : nwalk ? 'walk' : 'reach'; n.face = nwalk ? K.faceOf(nq[0] - np[0], nq[1] - np[1]) : 'up';
    n.act = nwalk ? 'Walking the lamp round with his long pole' : 'Lighting a lamp (and chatting to whoever passes)';
    K.drawWalker(n, time);
    var nw = K.iso(n.x, n.y); S.pole.setPosition(nw.x + 10, nw.y - 4).setDepth(K.depth(n.x, n.y) + 4).setAlpha(n.alpha).setVisible(S.active && n.alpha > 0.05).setAngle(nwalk ? 8 : -6);
    // the Boatman, on the Ink Canal late in the evening (the Grand Canal hands him over at 0.82)
    var b = S.who.boatman, bon = win(t, L.boatman.w[0], L.boatman.w[1]);
    b.alpha = clamp(b.alpha + (bon ? dt : -dt) / 900, 0, 1); if (b.talk > 0) b.talk -= dt;
    var bx = L.boatman.at[0], by = L.boatman.at[1], bp = K.iso(bx, by), bb = Math.sin(time * 0.0017) * 1.2;
    S.dark.setPosition(bp.x, bp.y + 4 + bb).setDepth(K.depth(bx, by) + 2).setAlpha(b.alpha).setVisible(S.active && b.alpha > 0.02);
    b.x = bx; b.y = by - 0.48; b.liftAbs = 4 + Math.round(bb); b.face = 'down'; b.anim = 'idle'; b.act = 'Waiting in a dark gondola on the Ink Canal';
    K.drawWalker(b, time);
    // the Gossip at their windows
    var gon = gossipOn(t), talk = S.gosTalk > 0; if (talk) S.gosTalk -= dt;
    S.gossips.forEach(function (g, k) { g.img.setTexture(g.keys[(talk || gon) && Math.floor((time + k * 700) / (talk ? 220 : 900)) % 2 ? 1 : 0]).setAlpha(gon ? 1 : 0).setVisible(S.active && gon); });
    // Pocket (Old Quarter days only)
    var c = S.cat, catOn = RT.catMap(K.dayIndex()) === 'OldQ';
    c.zone.off = !catOn; c.img.setVisible(S.active && catOn); c.shadow.setVisible(S.active && catOn);
    if (catOn) { K.walkRoad(c, CAT_STOPS, dt, 0.0007, 10000);   /* v34: along the streets and over the bridges, never across the water */ c.img.setTexture(c.moving ? c.keys.walk[Math.floor(time / 160) % 2] : c.keys.sit[Math.floor(time / 1400) % 2]); var cpp = K.iso(c.gx, c.gy); c.shadow.setPosition(cpp.x, cpp.y); }
  }

  // ---------- world: the clock, the lamps, the rain, the creatures ----------
  function tickWorld(K, dt, time) {
    var S = K.S, t = S.t, nk = K.sstep(0.35, 0.8, S.night), winter = K.season() === 'winter', fr = Math.floor(time / (winter ? 160 : 80)) % 3;
    S.rain.forEach(function (r, j) { r.setTexture(S.rainKeys[(fr + j) % 3]).setAlpha((winter ? 0.24 : 0.18) * (1 - 0.4 * nk) * (RT.rainHush ? RT.rainHush() : 1)).setVisible(S.active); if (winter) r.setTint(0xf4f8ff); else r.clearTint(); });
    S.ripples.forEach(function (r) { r.t += dt; var k = Math.floor(r.t / 220); if (k > 2) { r.t = 0; k = 0; r.gy = S.rr() * ROWS; r.gx = INK[0] + 0.2 + S.rr() * 0.6; } var p = K.iso(r.gx, r.gy); r.img.setTexture(S.ripKeys[k]).setPosition(p.x, p.y).setVisible(S.active); });
    // the clock: backwards, except at 0.60-0.63 (and for a moment after the egg)
    var fwd = forwards(t) || S.fwdT > 0; if (S.fwdT > 0) S.fwdT -= dt;
    var hrs = tm(t) * 24, sgn = fwd ? 1 : -1;
    if (S.hHour.setRotation) { S.hHour.setRotation(sgn * (hrs % 12) / 12 * Math.PI * 2); S.hMin.setRotation(sgn * (hrs % 1) * Math.PI * 2 + (S.fwdT > 0 ? time * 0.01 : 0)); }
    // lamps: dark by day; Nib lights them in order at dusk; all lit through the night; out at dawn
    S.lampGlows.forEach(function (gl, j) { var on = S.lampS[j] <= S.nibS; if (S.lampOut > 0 && j === nearestLampToNib(S)) on = false; gl.setAlpha(on ? 0.55 + 0.08 * Math.sin(time * 0.004 + j) : 0); });
    if (S.lampOut > 0) S.lampOut -= dt;
    var lit = Math.max(nk, S.dusk * 0.9);
    Object.keys(S.houses).forEach(function (k) { var h = S.houses[k]; if (h.glow) h.glow.setAlpha(lit * 0.5); });
    // the umbrella rack is out from mid-morning to evening
    var ro = rackOut(t); S.rack.setVisible(S.active && ro); S.rackZone.off = !ro;
    // creatures
    S.pigeons.forEach(function (p) { p.img.setTexture(p.keys.coo[Math.floor((time + p.ph) / (S.cooT > 0 ? 200 : 1300)) % 2]); }); if (S.cooT > 0) S.cooT -= dt;
    S.inkfish.forEach(function (c, j) {
      c.u = (c.u + dt * 0.000016 * (j ? -1 : 1) + 1) % 1; var gy = 0.5 + c.u * (ROWS - 1), gx = 5.5 + Math.sin(c.u * 9 + j) * 0.2, p = K.iso(gx, gy);
      var under = onDeckSpan(gx, gy); c.img.setPosition(p.x, p.y + 3).setTexture(c.keys.swim[Math.floor((time + j * 300) / 500) % 2]).setFlipX(!!j).setVisible(S.active).setDepth(under ? BR.ink.depth - 2 : -655);
      K.moveZone(c.zone, p.x, p.y - 2);
    });
    S.newts.forEach(function (n) {
      n.u = (n.u + dt * 0.00025) % 1; var down = n.u < 0.2, k = down ? n.u / 0.2 : (n.u - 0.2) / 0.8;   // a quick ride down, a slow climb back up
      var y = down ? S.pipe.y1 + (S.pipe.y0 - S.pipe.y1) * k : S.pipe.y0 - (S.pipe.y0 - S.pipe.y1) * k;
      n.img.setPosition(S.pipe.x, y).setTexture(n.keys.ride[down ? 0 : Math.floor(time / 240) % 2]).setVisible(S.active); if (n.img.setFlipY) n.img.setFlipY(down);
    });
  }
  function nearestLampToNib(S) { var best = -1, bd = 9; S.lampS.forEach(function (s, j) { var d = Math.abs(s - (S.nibS > 50 ? -9 : S.nibS)); if (d < bd) { bd = d; best = j; } }); return best; }
  function onDeckSpan(gx, gy) { var b = BR.ink; return gx > b.gx && gx < b.gx + b.L && gy > b.gy - 0.3 && gy < b.gy + b.W + 0.3; }
  function ambient(K) {                                // warm lamp-gold evenings; otherwise the canal's washes, a little warmer
    var S = K.S, t = tm(S.t), tint, a;
    if (t >= 0.20 && t < 0.36) { tint = 0xd0d8ec; a = 0.14; }
    else if (t >= 0.36 && t < 0.62) { tint = 0xa8a49c; a = 0.10; }
    else if (t >= 0.62 && t < 0.82) { tint = 0x7a4a6a; a = 0.14; }
    else { tint = 0x2a2a5a; a = 0.22; }
    S.wash.setTint(tint).setAlpha(a).setBlendMode(0);
  }
  function tick(K, dt, time) {
    tickWorld(K, dt, time); tickPeople(K, dt, time);
    if (GW.VelUI && GW.VelUI.tick) GW.VelUI.tick('oldq');
  }
  function clear(K) { var S = K.S; S.towerN = 0; S.gossipN = 0; S.stepsN = 0; S.nibN = 0; }
  function list(K) {
    var S = K.S, out = [], t = S.t;
    ['tock', 'mabel', 'quillon', 'nib'].forEach(function (id) { if (here(id, t)) out.push({ id: id, name: NAMES[id], role: ROLE[id], activity: S.who[id].act }); });
    if (gossipOn(t)) out.push({ id: 'gossip', name: 'Widow Pruett and Mrs Haddow', role: 'The Gossip (neighbours, Lean Street)', activity: 'Leaning out of their windows, talking' });
    if (S.who.boatman.alpha > 0.5) out.push({ id: 'boatman', name: 'The Boatman', role: ROLE.boatman, activity: 'Waiting in a dark gondola on the Ink Canal' });
    if (RT.catMap(K.dayIndex()) === 'OldQ') out.push({ id: '', name: 'Pocket', role: 'A black cat', activity: 'Wandering the crooked lanes' });
    return out;
  }
})();
