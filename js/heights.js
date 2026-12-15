/* Griffinwood Village - js/heights.js  (v34)  Velmarrow, district 3: Cathedral Heights
 * Three terraces up the hill, joined by broad stone stairs: the lower square (from the Old Quarter steps; a trough, benches), the
 * cloister garden and the Archives (middle), and the cathedral square at the top (the cathedral with its rose window, the bell tower,
 * gargoyles pouring the rain). One shared height function (VelArt.terraceZ) draws the hill and lifts the people, so nobody floats.
 * People: Bartholomew Toll (the bell-keeper; rings the handbell on the square morning and evening, otherwise in his tower),
 *   the Damp Choir (Choirmistress Viola Peal and three singers; a procession across the square at noon), Folio Ashgrove (archivist,
 *   mole folk; tends the cloister roses at dusk), Pocket the cat (on Heights days).
 * Eggs: wrong-bell, gargoyle-umbrella, frog-chorus, rose-window (+ three in the rooms, js/interior-velmarrow3.js).
 * Creatures: spout-sparrow, staff-snail, bell-moth. All original; the cathedral is a grand civic building of bells, choir and archives.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 30, ROWS = 20;
  var T = { W: 30, levels: [{ g: 7, h: 32 }, { g: 12.5, h: 16 }], stairs: [{ a0: 14.0, a1: 15.6, g: 12.5, len: 1.8 }, { a0: 10.0, a1: 11.6, g: 7, len: 1.8 }] };
  var ROAD = [[6.4, 19.4], [8.6, 16.4], [12.4, 14.2], [14.8, 13.4], [14.8, 10.4], [13.0, 9.6], [10.8, 8.0], [10.8, 4.95], [14.0, 5.4], [18.6, 5.0]];
  var L = {
    cath: { gx: 6.0, gy: 0.4 }, tower: { gx: 17.6, gy: 2.2 }, well: { gx: 4.4, gy: 9.2 },
    hedges: [[2.0, 7.7, 6], [2.0, 11.6, 6]], roses: [[2.6, 8.6], [7.2, 8.8], [2.8, 10.8], [7.0, 10.9], [8.6, 9.8]],
    trough: { gx: 9.0, gy: 17.4 }, benches: [[11.8, 17.0], [5.0, 15.4], [12.6, 5.9]],
    lamps: [[7.6, 18.6], [11.0, 15.6], [16.2, 13.0], [16.0, 9.8], [9.4, 7.6], [9.6, 5.4], [16.4, 5.8]],
    exitW: { gx: 5.2, gy: 19.6 }, crown: { gx: 28.4, gy: 3.4 },
    bellSpot: [18.0, 5.6], roseSpot: [5.8, 8.4],
    garg: [[6.3, 4.6, 74, false], [15.7, 4.6, 74, false], [18.2, 4.4, 122, true]],
    snail: { gx: 18.4, gy: 12.52 }
  };
  var HOUSES = [
    { id: 'h1', gx: 0.6, gy: 0.8, o: { A: 3.0, B: 2.4, floors: 3, roof: 'steep', wall: 'stone', lit: 0.5, seed: 81 } },
    { id: 'h2', gx: 21.4, gy: 0.6, o: { A: 2.6, B: 2.4, floors: 3, roof: 'mansard', wall: 'plum', lit: 0.5, seed: 83 } },
    { id: 'h3', gx: 24.8, gy: 1.2, o: { A: 2.6, B: 2.2, floors: 2, roof: 'steep', wall: 'pale', lit: 0.5, seed: 85 } },
    { id: 'archive', gx: 19.4, gy: 7.6, o: { A: 3.0, B: 2.2, floors: 2, roof: 'mansard', wall: 'stone', door: 1.5, shop: 'archive', lit: 0.8, seed: 87 } },
    { id: 'h4', gx: 23.8, gy: 7.4, o: { A: 2.4, B: 2.2, floors: 2, roof: 'steep', wall: 'rose', lit: 0.5, seed: 89 } },
    { id: 'h5', gx: 27.0, gy: 8.4, o: { A: 2.2, B: 2.2, floors: 2, roof: 'spire', wall: 'ochre', lit: 0.5, seed: 91 } },
    { id: 'h6', gx: 1.0, gy: 13.4, o: { A: 2.4, B: 2.2, floors: 2, roof: 'steep', wall: 'plum', lit: 0.5, seed: 93 } },
    { id: 'h7', gx: 18.4, gy: 14.0, o: { A: 2.4, B: 2.2, floors: 3, roof: 'steep', wall: 'stone', lit: 0.5, seed: 95 } },
    { id: 'h8', gx: 22.0, gy: 13.6, o: { A: 2.4, B: 2.2, floors: 2, roof: 'dome', wall: 'blue', lit: 0.5, seed: 97 } },
    { id: 'h9', gx: 25.4, gy: 15.0, o: { A: 2.4, B: 2.2, floors: 3, roof: 'steep', wall: 'rose', lit: 0.5, seed: 99 } },
    { id: 'h10', gx: 20.6, gy: 17.4, o: { A: 2.2, B: 2.0, floors: 2, roof: 'mansard', wall: 'ochre', lit: 0.5, seed: 101 } },
    { id: 'h11', gx: 15.6, gy: 17.6, o: { A: 2.2, B: 2.0, floors: 2, roof: 'steep', wall: 'pale', lit: 0.5, seed: 103 } }
  ];
  var CAT_STOPS = [0.4, 2.6, 4.6, 7.3, 8.8];
  var ROOMS = {
    nave: { key: 'velmarrow-nave', name: 'The Cathedral', shut: 'The great doors are shut. Inside, faintly, a choir sings the first half of a song, stops, and starts again.' },
    tower: { key: 'velmarrow-belltower', name: 'The Bell Tower', shut: 'The bell tower door. A note pinned to it: "UP THE LADDER. MIND THE BELLS. THE BELLS WILL NOT MIND YOU."' },
    archive: { key: 'velmarrow-archives', name: 'The Archives', shut: 'The Archives. A brass plate: "EVERYTHING VELMARROW HAS EVER WRITTEN DOWN. MOSTLY ABOUT THE RAIN."' }
  };
  function zAt(gx, gy) { return GW.VelArt ? GW.VelArt.terraceZ(T, gx, gy) : 0; }
  function lift(K, gx, gy) { return zAt(gx, gy) * 2; }
  function inHouse(gx, gy, pad) {
    pad = pad || 0;
    function inR(x, y, w, h) { return gx > x - pad && gx < x + w + pad && gy > y - pad && gy < y + h + pad; }
    return HOUSES.some(function (h) { return inR(h.gx, h.gy, h.o.A, h.o.B); }) || inR(L.cath.gx, L.cath.gy, 10, 4.2) || inR(L.tower.gx, L.tower.gy, 2.2, 2.2);
  }
  // schedules
  function bellOut(t) { return win(t, 0.34, 0.38) || win(t, 0.72, 0.76); }          // Bartholomew rings the handbell on the square
  function choirOut(t) { return win(t, 0.48, 0.54); }                                 // the noon procession
  function folioOut(t) { return win(t, 0.72, 0.80); }                                 // tending the cloister roses
  function folioIn(t) { return win(t, 0.26, 0.72); }

  var H = GW.Heights = RT.kit({
    name: 'Heights', OX: 84000, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'vh', amb: 'north', snow: 0.4, rumour: 'velmarrow-rain',
    BOUNDS: { x: 84000 - 760, y: -560, w: 1840, h: 1440 },
    title: 'Velmarrow · Cathedral Heights', role: 'Bells, a choir, and the archives', blurb: 'Three terraces up the hill to the cathedral. The bells are practising. So is the choir. Neither is winning.',
    start: { east: [6.8, 18.8], oldq: [6.8, 18.8], west: [6.8, 18.8] },
    tints: { winter: 0xdce4f4, autumn: 0xffd8b0 },
    lift: lift, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: clear,
    onEnter: function () { if (GW.VelUI && GW.VelUI.show) GW.VelUI.show('heights'); },
    onLeave: function () { if (GW.VelUI && GW.VelUI.hide) GW.VelUI.hide(); }
  });
  RT.register('Heights', H);
  H.terraces = T; H.zAt = zAt; H.inHouse = inHouse; H.layout = L;
  H.inWater = function () { return false; }; H.onDeck = function () { return null; };
  H.bellOut = function (t) { return bellOut(t == null ? H._state().t : t); };
  H.choirOut = function (t) { return choirOut(t == null ? H._state().t : t); };
  H.folioOut = function (t) { return folioOut(t == null ? H._state().t : t); };
  H.folioIn = function (t) { return folioIn(t == null ? H._state().t : t); };

  // ---------- ground (only the lower terrace and the edges show; the terraces are drawn by the hill slab) ----------
  function ground(K, u, v, px, py, hp) {
    var IA = K.IA;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) {                      // the city below, roofs in the rain
      var ru = Math.floor(u * 1.4 + IA.h2(Math.floor(v * 1.4), 5) * 3), rv = Math.floor(v * 1.4 + IA.h2(Math.floor(u * 1.4), 9) * 3);
      return [[0x2c2a48, 0x34325a, 0x3c3a62, 0x2a2840][(ru * 3 + rv * 5 + (((py >> 2) + (px >> 2)) & 1)) & 3], 2];
    }
    var cu = u * 3 + (Math.floor(v * 3) % 2) * 0.5, mu = cu % 1, mv = (v * 3) % 1, c = (mu < 0.08 || mv < 0.1) ? 0x4a4458 : [0x7a7088, 0x847a92, 0x726880][(Math.floor(cu) * 7 + Math.floor(v * 3) * 3) % 3];
    if (IA.fbm(u * 1.4 + 3, v * 1.4) > 0.72) c = hp < 0.08 ? 0xc8d4ec : 0x525a76;
    return [c, 0];
  }

  // ---------- build ----------
  function clue(id) { try { if (GW.Mystery && GW.Mystery.clue) GW.Mystery.clue(id); } catch (e) { /* optional */ } }
  function build(K) {
    var S = K.S, VA = GW.VelArt, MA = GW.MesaArt, sc = S.scene, i;
    S.L = L;
    function putT(key, art, gx, gy, d) { var p = K.iso(gx, gy); return K.putAt(key, art, p.x, p.y - lift(K, gx, gy), d == null ? K.depth(gx, gy) + 1 : d); }
    function isoT(gx, gy, z) { var p = K.iso(gx, gy); return { x: p.x, y: p.y - lift(K, gx, gy) - (z || 0) * 2 }; }
    S.isoT = isoT;
    // the hill itself, under everything on it
    K.put('hill', VA.terraces(T), 0, 0, -900);
    // houses (each raised to its terrace), with the Archive door
    S.houses = {};
    HOUSES.forEach(function (h) {
      var art = VA.house(h.o), im = putT('h-' + h.id, art, h.gx, h.gy, K.depth(h.gx + h.o.A * 0.5, h.gy + h.o.B * 0.5));
      S.houses[h.id] = { img: im, art: art, h: h };
      if (art.door) { var dp = isoT(h.gx + art.door.a, h.gy + art.door.b); S.houses[h.id].glow = K.glow(dp.x, dp.y - 20, 50, 44, '255,200,120'); S.houses[h.id].glow.setAlpha(0); }
    });
    function roomZone(id, room, gx, gy, w, hgt) {
      var p = isoT(gx, gy), go = function (z) { K.goIn(room.key, z, room.shut); };
      K.zone('door-' + id, p.x, p.y - hgt / 2, w, hgt, { label: room.name + ' · tap to go in', pri: 5, act: go });
    }
    var ah = S.houses.archive; roomZone('archive', ROOMS.archive, ah.h.gx + ah.art.door.a, ah.h.gy + ah.art.door.b, 46, 52);
    // the cathedral and the bell tower, on the top terrace
    var CA = VA.cathedral(), c0 = L.cath; S.cath = putT('cath', CA, c0.gx, c0.gy, K.depth(c0.gx + CA.A * 0.5, c0.gy + CA.B * 0.5));
    roomZone('nave', ROOMS.nave, c0.gx + CA.doors.a, c0.gy + CA.doors.b, 70, 80);
    var rp = isoT(c0.gx + CA.rose.a, c0.gy + CA.rose.b, CA.rose.z); S.roseN = 0;
    K.zone('rose', rp.x, rp.y, 70, 60, { label: 'The rose window', pri: 6, act: function (z) {
      if (S.dusk > 0.3 || win(S.t, 0.70, 0.82)) { S.roseHeron = 5000; K.zsay(z, 'The evening light comes through the rose window and falls across the wet square in pools of purple, gold and blue. For a moment, the colours on the cobbles make the shape of a heron, catching a raindrop. Then a cloud moves, and it is just pretty again.'); K.egg('rose-window'); return; }
      K.zsay(z, ['The rose window: a great round wheel of coloured glass over the doors, purple and gold and rain-blue. From inside, they say, it is even better.', 'The rose window, grey in the daylight rain. It is said to do something lovely at dusk. Everyone in Velmarrow says so, and then won\'t say what.'][(S.roseN++) % 2]);
    } });
    var TW = VA.belltower(), t0 = L.tower; S.tower = putT('tower', TW, t0.gx, t0.gy, K.depth(t0.gx + 1.1, t0.gy + 1.1));
    roomZone('tower', ROOMS.tower, t0.gx + TW.door.a, t0.gy + TW.door.b, 40, 56);
    var bp = isoT(t0.gx + TW.belfry.a, t0.gy + TW.belfry.b, TW.belfry.z); S.belfry = bp; S.bellN = 0;
    K.zone('belfry', bp.x, bp.y, 60, 50, { label: 'The bells', pri: 6, act: function (z) {
      S.bellN++; S.ring = 3000;
      if (S.bellN % 3 === 0) { K.zsay(z, 'You wave up at the belfry a third time. Somebody up there takes it as encouragement. The bells play the tune again, and this time, for the first time all week, they get it RIGHT. Every window on the square opens. Somebody claps. The bells, embarrassed, go back to getting it wrong.'); K.egg('wrong-bell'); }
      else K.zsay(z, ['The bells ring the hour. The tune goes up, and up, and then, confidently, somewhere else entirely. Bell practice is going well, says a sign. It is not.', 'BONG. Bong. Bing. BONG? The bells are practising. They have been practising for about three hundred years.'][(S.bellN - 1) % 2]);
    } });
    // gargoyles, their spouts, the sparrows that live in their mouths (one is keeping an umbrella dry)
    S.spouts = []; S.sparrows = [];
    L.garg.forEach(function (gp, j) {
      var p = isoT(gp[0], gp[1], gp[2]), G = VA.gargoyle(gp[3]);
      K.putAt('garg' + j, G, p.x, p.y, K.depth(gp[0], gp[1]) + 40);
      var sk = [0, 1, 2].map(function (f) { return K.tex('vh-spout' + f, VA.spout(f, 40).c); });
      S.spouts.push({ img: K.reg(sc.add.image(p.x - 20, p.y - 12, sk[0]).setOrigin(0, 0).setScale(2).setDepth(K.depth(gp[0], gp[1]) + 39).setAlpha(0.8)), keys: sk });
      if (gp[3]) K.zone('garg-umb', p.x, p.y - 16, 50, 40, { label: 'A gargoyle', pri: 7, act: function (z) { K.zsay(z, 'One of the gargoyles on the bell tower is holding a tiny umbrella. It is not holding it over itself. It is holding it over the umbrella\'s own little handle, keeping that dry. Gargoyles have their priorities.'); K.egg('gargoyle-umbrella'); } });
      else {
        var SP = VA.sparrow(), b = K.creature('sparrow' + j, SP, gp[0], gp[1]); b.img.setPosition(p.x - 16, p.y - 14).setDepth(K.depth(gp[0], gp[1]) + 41); b.ph = j * 700; S.sparrows.push(b);
        K.zone('sparrow' + j, p.x - 14, p.y - 14, 34, 26, { label: 'A sparrow in a gargoyle', pri: 7, act: function (z) { K.sight('spout-sparrow'); K.zsay(z, 'A little brown sparrow sitting in the gargoyle\'s mouth. Every so often the rain fills the spout and pours it, very gently, out onto the roof below, and it hops back in for another go. Spout Sparrows. They take turns.'); } });
      }
    });
    // the bell moths (round the belfry at dusk, and whenever the bells ring)
    var MO = VA.moth(); S.moths = [0, 1, 2, 3].map(function (j) { var m = K.creature('moth' + j, MO, t0.gx, t0.gy); m.img.setDepth(K.depth(t0.gx + 2, t0.gy + 2) + 50); m.ph = j * 1.57; return m; });
    K.zone('moths', bp.x, bp.y + 24, 70, 40, { label: 'Moths by the belfry', pri: 7, act: function (z) { if (!(S.moths[0].img.visible)) { K.zsay(z, 'Nothing there now. Come back at dusk, or when the bells ring.'); return; } K.sight('bell-moth'); K.zsay(z, 'Fuzzy pale moths dancing in circles round the belfry, faster whenever the bells ring, as if the bells were a lamp you could hear. Bell Moths.'); } });
    // the cloister on the middle terrace: hedges, roses, the mossy well
    L.hedges.forEach(function (hp, j) { putT('hedge' + j, VA.hedge(hp[2]), hp[0], hp[1]); });
    L.roses.forEach(function (rp2, j) { putT('roses' + j, VA.roses(j + 3), rp2[0], rp2[1]); });
    putT('well', VA.well(), L.well.gx, L.well.gy, K.depth(L.well.gx + 0.6, L.well.gy + 0.6));
    var wp = isoT(L.well.gx + 0.6, L.well.gy + 0.6);
    K.zone('well', wp.x, wp.y - 40, 60, 60, { label: 'The cloister well', pri: 3, lines: ['The cloister well, green with moss, in the middle of the wet rose garden. You lean over. Far, far down, you are almost sure you can hear a bell.'] });
    K.zone('cloister', isoT(5, 9.6).x, isoT(5, 9.6).y - 20, 200, 60, { label: 'The cloister garden', pri: 1, lines: ['The cloister garden: clipped hedges, wet roses, a mossy well. The roses are the only flowers in Velmarrow that like the rain. They like it a great deal. They have told everyone.'] });
    // the staff snail on the middle terrace wall
    var SN = VA.snail(); S.snail = K.creature('snail', SN, L.snail.gx, L.snail.gy); S.snail.u = 0;
    S.snailZone = K.zone('snail', 0, 0, 70, 30, { label: 'Something on the wall', pri: 6, act: function (z) { K.sight('staff-snail'); K.zsay(z, 'A snail on the terrace wall, leaving a silvery trail in five neat lines like a music stave. Here and there are little dots. You hum them. It is the first bar of the Damp Choir\'s song. A Staff Snail. It has been to rehearsals.'); } });
    // the lower square: the trough, benches, the way down to the Old Quarter
    putT('trough', VA.trough(), L.trough.gx, L.trough.gy);
    var tp = isoT(L.trough.gx + 0.7, L.trough.gy + 0.3);
    K.zone('trough', tp.x, tp.y - 16, 60, 34, { label: 'The horse trough', pri: 3, lines: ['A stone horse trough, full to the brim with rain. There are no horses on Cathedral Heights. The trough is full anyway. It is very proud of it.'] });
    L.benches.forEach(function (bp2, j) { putT('bench' + j, VA.bench(), bp2[0], bp2[1]); });
    var ep = isoT(L.exitW.gx, L.exitW.gy); putT('exitsign', VA.sign(4), L.exitW.gx, L.exitW.gy);
    K.zone('oldq', ep.x, ep.y - 40, 90, 70, { label: 'Down the steps to the Old Quarter', pri: 5, act: function (z) { K.zsay(z, 'Down the long steps to the Old Quarter. The rain comes too.'); RT.hopTo('Heights', 'OldQ', 'Heights>OldQ', 'heights'); } });
    var cp = isoT(L.crown.gx, L.crown.gy); putT('crownsign', VA.sign(6), L.crown.gx, L.crown.gy);
    K.zone('exit-crown', cp.x, cp.y - 40, 60, 60, { label: 'Across the rooftops: the Crown', pri: 4, lines: ['Across the wet rooftops, the Duchess\'s palace on the water, purple and gold banners hanging heavy in the rain. A sign on the railing: "THE CROWN. BY INVITATION. YOU ARE NOT INVITED. YET."'] });
    // lamps (each raised to its terrace) and banners
    S.lampGlows = [];
    L.lamps.forEach(function (lp, j) { putT('lamp', VA.lamp(), lp[0], lp[1]); var g = isoT(lp[0], lp[1]); S.lampGlows.push(K.glow(g.x, g.y - 80, 70, 70, '255,210,130')); });
    [[8.6, 6.6], [17.0, 6.4], [13.4, 12.2]].forEach(function (p, j) { putT('banner', VA.banner(), p[0], p[1]); });
    // rain, as elsewhere in Velmarrow
    var B = K.BOUNDS; S.rainKeys = [0, 1, 2].map(function (f) { return K.tex('vh-rain2-' + f, MA.rain(f, 170, 220, 120).c); }); S.rain = [];
    for (var ry = B.y - 100; ry < B.y + B.h; ry += 440) for (var rx = B.x; rx < B.x + B.w + 340; rx += 340) S.rain.push(K.reg(sc.add.image(rx, ry, S.rainKeys[0]).setOrigin(0.5, 0).setScale(2).setDepth(K.DEPTH.glow - 21).setAlpha(0.2)));
    buildPeople(K);
  }

  // ---------- people ----------
  var LOOKS = {
    toll: { id: 'toll', style: 'cap', hat: 0x3a2a4a, coat: 0x5a3a2a, skin: 0xe0b898, hair: 0xe8e8f0, accent: 0xe0bc54, sleeve: 0x5a3a2a, pants: 0x3a3440, shoe: 0x2a1a14 },
    viola: { id: 'viola', style: 'beret', hat: 0x5a2a7a, coat: 0x6a3a8a, skin: 0xe8c0a0, hair: 0x3a2a2a, accent: 0xe0bc54, sleeve: 0x6a3a8a, pants: 0x3a2a4a, shoe: 0x2a2020 },
    sing1: { id: 'sing1', style: 'hood', hat: 0xf4f0e8, coat: 0xf4f0e8, skin: 0xd8a888, hair: 0x5a3a2a, accent: 0x5a2a7a, sleeve: 0xf4f0e8, pants: 0x5a2a7a, shoe: 0x2a2020 },
    sing2: { id: 'sing2', style: 'hood', hat: 0xf4f0e8, coat: 0xf4f0e8, skin: 0x9a9a9a, hair: 0x2a2a2a, accent: 0x5a2a7a, sleeve: 0xf4f0e8, pants: 0x5a2a7a, shoe: 0x2a2020, animal: 'badger', fur2: 0x1a1a1a, muzzle: 0xf4f4f4 },
    sing3: { id: 'sing3', style: 'hood', hat: 0xf4f0e8, coat: 0xf4f0e8, skin: 0xf4f4f0, hair: 0xe8e8e0, accent: 0x5a2a7a, sleeve: 0xf4f0e8, pants: 0x5a2a7a, shoe: 0xe0a030, animal: 'heron', fur2: 0x3a3a3a },
    folio: { id: 'folio', style: 'cap', hat: 0x3a3a2a, coat: 0x6a5a4a, skin: 0x5a4a4a, hair: 0x3a3030, accent: 0xe0bc54, sleeve: 0x6a5a4a, pants: 0x3a3a2a, shoe: 0x2a1a14, animal: 'otter', fur2: 0x2a2020, muzzle: 0xd8a8a0 }
  };
  var NAMES = { toll: 'Bartholomew Toll', viola: 'Choirmistress Viola Peal', sing1: 'Ambrose (tenor)', sing2: 'Hetty (alto, badger)', sing3: 'Mrs Plume (soprano, goose)', folio: 'Folio Ashgrove' };
  var ROLE = { toll: 'The bell-keeper', viola: 'Choirmistress, the Damp Choir', sing1: 'The Damp Choir', sing2: 'The Damp Choir', sing3: 'The Damp Choir', folio: 'Archivist (mole)' };
  var LINES = {
    toll: ['"Eh? The bells? Yes, they\'re practising. Since about the year the rain agreed. Nearly got it, though." Bartholomew Toll beams, and rings his handbell, slightly out of tune with itself.', '"Five bells up there. Low to high. I know them like my own feet. Better, some days. My feet ring less."', '"I count everything in bells. You are about three bells tall. That\'s a compliment."'],
    viola: ['"Choirmistress Viola Peal. The Damp Choir. From the top, everyone! No, the OTHER top."', '"One day, we will finish a song. Then where will we be? At the end, I suppose. Lovely."'],
    sing1: ['"La la la... we\'re processing! Mind the puddle! La... there it is. Splash."'],
    sing2: ['Hetty, the badger alto, sings a low note so long that a passing gull stops to listen.'],
    sing3: ['Mrs Plume, a goose in a choir robe, hits a high note, and every window on the square rattles politely.'],
    folio: ['Folio Ashgrove, archivist, a mole in a cardigan, sniffs the air. "Ah. You smell like the Old Quarter. Ink and umbrellas. Welcome."', '"I know where everything in the Archives is by smell. The rain smells of three hundred years. So does the Duchess\'s handwriting, oddly."', '"The roses like the rain. I like the roses. It is a simple arrangement."']
  };
  function buildPeople(K) {
    var S = K.S; S.who = {};
    ['toll', 'viola', 'sing1', 'sing2', 'sing3', 'folio'].forEach(function (id) {
      var nm = NAMES[id], a = K.walker(id, LOOKS[id], nm); a.nm = nm; a.alpha = 0; a.lnc = { n: 0 }; S.who[id] = a;
      a.tap = function (z) { a.talk = 3200; K.zsay(z, K.cyc(LINES[id], a.lnc)); K.info(id, nm, ROLE[id], a.act); };
    });
    // the Choir Frogs, who join the noon procession (egg)
    var FR = GW.VelArt.frog ? GW.VelArt.frog() : null; S.frogs = [];
    if (FR) for (var j = 0; j < 3; j++) { var f = K.creature('frog' + j, FR, 7, 9); f.img.setAlpha(0); S.frogs.push(f); }
    S.frogZone = K.zone('frogs', 0, 0, 80, 34, { label: 'Frogs in the procession', pri: 8, act: function (z) { K.zsay(z, 'Three Choir Frogs have hopped up the stairs and fallen in at the back of the procession, singing in three parts. The Damp Choir pretends not to notice, and then sings a bit better. Hetty winks at the frogs.'); K.egg('frog-chorus'); } });
    var CT = GW.VelArt.cat(); S.cat = K.creature('cat', CT, ROAD[0][0], ROAD[0][1]); S.cat.zh = 18; S.cat.wait = 6000; S.cat.shadow = K.shadow(0, 0, 26, 9);
    S.cat.zone = K.zone('cat', 0, 0, 36, 30, { label: 'A black cat', pri: 7, act: function (z) { K.zsay(z, ['Pocket the black cat, up on Cathedral Heights today, sitting on the top step as if he owns the cathedral. He may.', 'Pocket watches the bells swing. When they get the tune wrong, his ear twitches. When they get it right, both ears do.'][(S.catN = (S.catN || 0) + 1) % 2]); K.info('pocket', 'Pocket', 'A black cat (in a different district each day)', 'Up on Cathedral Heights'); } });
  }
  function tickPeople(K, dt, time) {
    var S = K.S, t = S.t, i;
    // Bartholomew with his handbell on the square
    var b = S.who.toll, bon = bellOut(t); b.alpha = clamp(b.alpha + (bon ? dt : -dt) / 700, 0, 1); if (b.talk > 0) b.talk -= dt;
    b.x = L.bellSpot[0]; b.y = L.bellSpot[1]; b.face = 'down'; b.anim = b.talk > 0 ? 'wave' : (Math.floor(time / 500) % 2 ? 'reach' : 'idle'); b.act = 'Ringing the handbell on the cathedral square (a little out of tune with itself)';
    if (bon) S.ring = Math.max(S.ring || 0, 200);
    K.drawWalker(b, time);
    // the noon procession: from the cathedral doors along the square to the bell tower, and back (the frogs fall in behind)
    var con = choirOut(t), k = clamp((tm(t) - 0.48) / 0.06, 0, 1), head = 7 + Math.sin(k * Math.PI) * 1.85, going = k < 0.5;
    ['viola', 'sing1', 'sing2', 'sing3'].forEach(function (id, j) {
      var a = S.who[id], s = Math.max(7, head - j * 0.28), p = K.roadAt(s), q = K.roadAt(s + (going ? 0.05 : -0.05));
      a.alpha = clamp(a.alpha + (con ? dt : -dt) / 700, 0, 1); if (a.talk > 0) a.talk -= dt;
      a.x = p[0]; a.y = p[1]; a.face = K.faceOf(q[0] - p[0], q[1] - p[1]); a.anim = a.talk > 0 ? 'wave' : 'walk';
      a.act = id === 'viola' ? 'Leading the noon procession across the square, conducting with one finger' : 'In the noon procession, singing (most of a song)';
      K.drawWalker(a, time);
    });
    var lastS = Math.max(7, head - 4 * 0.28);
    S.frogs.forEach(function (f, j) {
      var s = Math.max(6.6, lastS - 0.25 - j * 0.18), p = K.roadAt(s), vis = con && k > 0.08 && k < 0.92;
      f.img.setAlpha(vis ? 1 : 0); K.place(f, p[0], p[1], -Math.abs(Math.sin(time * 0.012 + j)) * 6);
      if (f.keys && f.keys.sing) f.img.setTexture(f.keys.sing[Math.floor((time + j * 200) / 300) % f.keys.sing.length]);
    });
    if (S.frogs.length) { var fp = S.isoT(K.roadAt(lastS - 0.4)[0], K.roadAt(lastS - 0.4)[1]); K.moveZone(S.frogZone, fp.x, fp.y - 10); S.frogZone.off = !(con && k > 0.08 && k < 0.92); }
    // Folio at the roses at dusk
    var f2 = S.who.folio, fon = folioOut(t); f2.alpha = clamp(f2.alpha + (fon ? dt : -dt) / 700, 0, 1); if (f2.talk > 0) f2.talk -= dt;
    f2.x = L.roseSpot[0]; f2.y = L.roseSpot[1]; f2.face = 'left'; f2.anim = f2.talk > 0 ? 'wave' : 'reach'; f2.act = 'Tending the cloister roses (they like the rain; he likes them)';
    K.drawWalker(f2, time);
    // Pocket, on Heights days
    var c = S.cat, catOn = RT.catMap(K.dayIndex()) === 'Heights';
    c.zone.off = !catOn; c.img.setVisible(S.active && catOn); c.shadow.setVisible(S.active && catOn);
    if (catOn) { K.walkRoad(c, CAT_STOPS, dt, 0.0007, 10000); c.img.setTexture(c.moving ? c.keys.walk[Math.floor(time / 160) % 2] : c.keys.sit[Math.floor(time / 1400) % 2]); var cpp = S.isoT(c.gx, c.gy); c.shadow.setPosition(cpp.x, cpp.y); }
  }

  // ---------- world ----------
  function tickWorld(K, dt, time) {
    var S = K.S, t = S.t, nk = K.sstep(0.35, 0.8, S.night), winter = K.season() === 'winter', fr = Math.floor(time / (winter ? 160 : 80)) % 3;
    S.rain.forEach(function (r, j) { r.setTexture(S.rainKeys[(fr + j) % 3]).setAlpha((winter ? 0.26 : 0.2) * (1 - 0.4 * nk) * (RT.rainHush ? RT.rainHush() : 1)).setVisible(S.active); if (winter) r.setTint(0xf4f8ff); else r.clearTint(); });
    S.spouts.forEach(function (sp, j) { sp.img.setTexture(sp.keys[Math.floor((time + j * 90) / 110) % 3]).setVisible(S.active); });
    S.sparrows.forEach(function (b) { b.img.setTexture(b.keys.sit[Math.floor((time + b.ph) / 900) % 2]).setVisible(S.active); });
    if (S.ring > 0) S.ring -= dt;
    var mothOn = win(t, 0.68, 0.90) || S.ring > 0, bp = S.belfry;
    S.moths.forEach(function (m, j) { var a = time * (S.ring > 0 ? 0.004 : 0.0018) + m.ph; m.img.setPosition(bp.x + Math.cos(a) * 34, bp.y + 10 + Math.sin(a * 1.3) * 16).setTexture(m.keys.fly[Math.floor(time / 90 + j) % 2]).setVisible(S.active && mothOn); });
    // the staff snail inches along the middle terrace wall and back
    S.snail.u = (S.snail.u + dt * 0.000012) % 2; var su = S.snail.u < 1 ? S.snail.u : 2 - S.snail.u, sx = L.snail.gx + su * 2.5, sp2 = K.iso(sx, L.snail.gy);
    S.snail.img.setPosition(sp2.x, sp2.y - 14).setFlipX(S.snail.u >= 1).setTexture(S.snail.keys.crawl[Math.floor(time / 700) % 2]).setDepth(K.depth(sx, L.snail.gy) + 2).setVisible(S.active);
    K.moveZone(S.snailZone, sp2.x - 10, sp2.y - 18);
    var lit = Math.max(nk, S.dusk * 0.9);
    S.lampGlows.forEach(function (gl, j) { gl.setAlpha(lit * (0.55 + 0.08 * Math.sin(time * 0.004 + j))); });
    Object.keys(S.houses).forEach(function (k) { var h = S.houses[k]; if (h.glow) h.glow.setAlpha(lit * 0.5); });
    if (S.roseHeron > 0) S.roseHeron -= dt;
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), tint, a;
    if (t >= 0.20 && t < 0.36) { tint = 0xd0d8ec; a = 0.14; }
    else if (t >= 0.36 && t < 0.62) { tint = 0xa8a49c; a = 0.10; }
    else if (t >= 0.62 && t < 0.82) { tint = S.roseHeron > 0 ? 0x9a5aa8 : 0x7a4a6a; a = S.roseHeron > 0 ? 0.2 : 0.14; }
    else { tint = 0x2a2a5a; a = 0.22; }
    S.wash.setTint(tint).setAlpha(a).setBlendMode(0);
  }
  function tick(K, dt, time) { tickWorld(K, dt, time); tickPeople(K, dt, time); if (GW.VelUI && GW.VelUI.tick) GW.VelUI.tick('heights'); }
  function clear(K) { var S = K.S; S.bellN = 0; S.roseN = 0; }
  function list(K) {
    var S = K.S, t = S.t, out = [];
    if (bellOut(t)) out.push({ id: 'toll', name: NAMES.toll, role: ROLE.toll, activity: S.who.toll.act });
    if (choirOut(t)) ['viola', 'sing1', 'sing2', 'sing3'].forEach(function (id) { out.push({ id: id, name: NAMES[id], role: ROLE[id], activity: S.who[id].act }); });
    if (folioOut(t)) out.push({ id: 'folio', name: NAMES.folio, role: ROLE.folio, activity: S.who.folio.act });
    if (RT.catMap(K.dayIndex()) === 'Heights') out.push({ id: '', name: 'Pocket', role: 'A black cat', activity: 'Up on Cathedral Heights' });
    return out;
  }
})();
