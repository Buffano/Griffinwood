/* Griffinwood Village - js/crown.js  (v35)  Velmarrow, district 4: the Crown
 * The Duchess's palace on its island, across a moat, reached by the grand bridge; the water gate where the royal gondola rests; the
 * royal gardens (a fountain never switched on, topiary, a rain garden, a little hedge maze); the parade square with its bandstand.
 * Getting in (js/velmarrow-ui.js, GW.CrownInvite): with Tibbs's invitation you may walk up the royal lane to the parade square;
 *   Captain Sternwater at the bridge asks one riddle about the city before the island opens (once, for good).
 * People: Captain Mabel Sternwater, Corporal Stilt (heron folk, always half a step late) and two guards (the changing of the guard at
 *   0.30, 0.55 and 0.80); Chamberlain Aldous Dropwhistle (on the steps 0.26-0.32 and 0.70-0.74, otherwise the throne room); Juniper
 *   Mossbottom (hedgehog folk, head gardener; gardens 0.30-0.70, the maze 0.70-0.78); Gully Brack and Puddle Splash walk Her Grace
 *   home 0.86-0.92 (RT.crewAtCrown). The Duchess: home whenever she is not aboard (RT.duchessHome, 0.86-0.20). Her own raincloud
 *   is the tell: over the balcony when she steps out (0.885-0.91, even days), over the study tower on odd nights (0.88-0.98), over
 *   the palace roof otherwise at night, and gone by day.
 * Eggs: stilt-late, topiary-duck, dry-fountain, maze-centre, balcony-wave (+ three in the rooms, js/interior-velmarrow4.js).
 * Creatures: royal-koi, drizzle-peacock, moat-newt. All original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 30, ROWS = 22, MOAT = [8.0, 9.9];
  var ROAD = [[1.6, 21.2], [4.6, 18.8], [8.6, 16.8], [12.7, 16.2], [12.7, 12.0], [12.7, 10.4], [12.7, 7.2], [12.7, 6.45], [16.0, 6.6], [18.8, 6.6], [26.4, 6.6], [29.0, 6.4]];
  var BR = { gx: 12.0, gy: 7.6, L: 2.4, W: 1.4, axis: 'b', kind: 'heron' };
  var L = {
    palace: { gx: 7.2, gy: 1.4 }, fountain: { gx: 1.6, gy: 1.6 }, maze: { gx: 19.6, gy: 0.4 }, duck: { gx: 27.0, gy: 2.0 },
    cones: [[1.0, 5.6, 'cone'], [5.6, 5.4, 'cone'], [5.8, 0.4, 'ball'], [18.4, 0.6, 'ball'], [18.4, 4.6, 'cone'], [28.6, 0.6, 'cone']],
    leaves: [[27.4, 5.0], [28.8, 3.8], [3.4, 6.8]], teacup: { gx: 5.0, gy: 7.2 }, gate: { gx: 16.0, gy: 8.25 }, royal: { gx: 17.1, gy: 9.0 },
    bandstand: { gx: 4.4, gy: 11.0 }, sign: { gx: 2.6, gy: 20.0 },
    square: [[11.2, 12.6], [14.2, 12.6], [14.2, 15.4], [11.2, 15.4]], posts: [[13.9, 10.9], [10.4, 14.0], [15.0, 14.0]], stern: [11.5, 10.9], sternChange: [10.4, 12.0],
    steps: [12.0, 6.55], dropSteps: [11.9, 6.6], crewSteps: [[11.7, 6.7], [13.7, 6.7]],
    lamps: [[8.6, 15.4], [16.8, 15.4], [16.8, 12.0], [5.0, 18.0], [19.0, 7.2], [26.0, 7.2]],
    banners: [[10.6, 11.6], [14.8, 11.6], [10.6, 16.6], [14.8, 16.6], [7.0, 7.0], [18.4, 7.0]],
    garden: [[16.4, 6.8], [18.9, 6.9], [26.8, 6.8], [28.4, 5.6], [27.8, 3.6], [26.4, 6.9]], mazeDoor: [22.85, 6.5],
    newts: [[12.08, 9.2], [13.32, 9.2]], peacock: [[26.4, 7.3], [29.0, 7.1], [28.6, 6.0]]
  };
  var HOUSES = [
    { id: 'h1', gx: 19.4, gy: 11.0, o: { A: 2.6, B: 2.2, floors: 3, roof: 'mansard', wall: 'plum', balcony: true, lit: 0.6, seed: 201 } },
    { id: 'h2', gx: 22.6, gy: 11.2, o: { A: 2.4, B: 2.2, floors: 3, roof: 'dome', wall: 'pale', lit: 0.5, seed: 203 } },
    { id: 'h3', gx: 25.8, gy: 11.6, o: { A: 2.6, B: 2.2, floors: 2, roof: 'mansard', wall: 'rose', lit: 0.6, seed: 205 } },
    { id: 'h4', gx: 27.4, gy: 14.6, o: { A: 2.2, B: 2.4, floors: 3, roof: 'spire', wall: 'blue', lit: 0.5, seed: 207 } },
    { id: 'h6', gx: 22.2, gy: 16.8, o: { A: 2.6, B: 2.4, floors: 3, roof: 'mansard', wall: 'stone', balcony: true, lit: 0.5, seed: 211 } },
    { id: 'h7', gx: 25.8, gy: 16.6, o: { A: 2.4, B: 2.2, floors: 2, roof: 'steep', wall: 'plum', lit: 0.6, seed: 213 } },
    { id: 'h8', gx: 0.8, gy: 10.6, o: { A: 2.2, B: 2.4, floors: 3, roof: 'steep', wall: 'rose', lit: 0.5, seed: 215 } },
    { id: 'h9', gx: 0.6, gy: 14.6, o: { A: 2.4, B: 2.2, floors: 2, roof: 'mansard', wall: 'blue', lit: 0.6, seed: 217 } },
  ];
  var ROOMS = {
    throne: { key: 'crown-throne', name: 'The Throne Room', shut: 'The great doors. A footman says: "Her Grace is not receiving. Her Grace is never receiving. Do come in anyway."' },
    gallery: { key: 'crown-gallery', name: 'The Portrait Gallery', shut: 'The gallery wing: three hundred years of Duchesses, all slightly damp.' },
    study: { key: 'crown-study', name: 'The Private Study', shut: 'The private study. A brass plate: "PRIVATE." Underneath, smaller: "MOSTLY."' }
  };
  var CHANGES = [0.30, 0.55, 0.80], CHW = 0.02;
  function inWater(u, v) { return v > MOAT[0] && v < MOAT[1] && u > -1.6 && u < COLS + 1.6; }
  function onDeck(gx, gy) { var u = gy - BR.gy, v = gx - BR.gx; if (u > -0.05 && u < BR.L + 0.05 && v > 0.05 && v < BR.W - 0.05) return { u: clamp(u, 0, BR.L) }; return null; }
  function deckZ(u) { return 6 + Math.round(9 * Math.sin(clamp(u / BR.L, 0, 1) * Math.PI)); }
  function lift(K, gx, gy) { var d = onDeck(gx, gy); if (d) return deckZ(d.u) * 2; return inWater(gx, gy) ? -8 : 0; }
  function inHouse(gx, gy, pad) {
    pad = pad || 0;
    function inR(x, y, w, h) { return gx > x - pad && gx < x + w + pad && gy > y - pad && gy < y + h + pad; }
    return HOUSES.some(function (h) { return inR(h.gx, h.gy, h.o.A, h.o.B); }) || inR(L.palace.gx, L.palace.gy, 11, 4.4) || inR(L.maze.gx, L.maze.gy, 6, 5.5) || inR(L.bandstand.gx, L.bandstand.gy, 2.4, 2.4) || inR(L.fountain.gx, L.fountain.gy, 2.2, 2.2);
  }
  // schedules
  function dropOut(t) { return win(t, 0.26, 0.32) || win(t, 0.70, 0.74); }
  function junOut(t) { return win(t, 0.30, 0.78); }
  function changeAt(t) { t = tm(t); for (var i = 0; i < CHANGES.length; i++) if (t >= CHANGES[i] && t < CHANGES[i] + CHW) return { i: i, k: (t - CHANGES[i]) / CHW }; return null; }
  function changesBefore(t) { t = tm(t); var n = 0; CHANGES.forEach(function (c) { if (t >= c + CHW) n++; }); return n; }
  function guardsOn(t) { return win(t, 0.24, 0.92); }
  function sternOn(t) { return win(t, 0.24, 0.92); }
  function duchessHome(t) { return RT.duchessHome ? RT.duchessHome(t) : win(t, 0.86, 0.20); }
  function evenDay(day) { return ((day | 0) % 2 + 2) % 2 === 0; }
  function balcony(t, day) { return win(t, 0.885, 0.91) && evenDay(day); }
  function studyNight(t, day) { return win(t, 0.88, 0.98) && !evenDay(day); }
  function walkHome(t) { return win(t, 0.86, 0.88); }
  function crewHere(t) { return RT.crewAtCrown ? RT.crewAtCrown(t) : win(t, 0.86, 0.92); }
  function admitted() { return !!(GW.CrownInvite && GW.CrownInvite.admitted()); }

  var C = GW.Crown = RT.kit({
    name: 'Crown', OX: 90000, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'vk', amb: 'north', snow: 0.3, rumour: 'velmarrow-rain',
    BOUNDS: { x: 90000 - 820, y: -420, w: 1980, h: 1440 },
    title: 'Velmarrow · The Crown', role: 'The Duchess\'s palace on the water', blurb: 'Purple banners, gold trim, and the heaviest rain in the city. Somebody important must live here.',
    start: { east: [3.0, 20.2], canal: [3.0, 20.2], crown: [3.0, 20.2], west: [3.0, 20.2] },
    tints: { winter: 0xdce4f4, autumn: 0xffd8b0 },
    lift: lift, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: clear,
    onEnter: function () { if (GW.VelUI && GW.VelUI.show) GW.VelUI.show('crown'); },
    onLeave: function () { if (GW.VelUI && GW.VelUI.hide) GW.VelUI.hide(); }
  });
  C.layout = L; C.inWater = inWater; C.inHouse = inHouse; C.onDeck = onDeck;
  function st() { var s = C._state(); return s && s.t != null ? s.t : (RT.scene && RT.scene.timeOfDay) || 0; }
  function dayNow() { try { return C._K.dayIndex(); } catch (e) { return 0; } }
  C.dropOut = function (t) { return dropOut(t == null ? st() : t); };
  C.junOut = function (t) { return junOut(t == null ? st() : t); };
  C.duchessHome = function (t) { return duchessHome(t == null ? st() : t); };
  C.balcony = function (t, day) { return balcony(t == null ? st() : t, day == null ? dayNow() : day); };
  C.studyNight = function (t, day) { return studyNight(t == null ? st() : t, day == null ? dayNow() : day); };
  C.walkHome = walkHome; C.crewHere = crewHere; C.changeAt = changeAt;

  // ---------- ground: the moat, the island's pale paving and lawns, the mainland cobbles, the parade square ----------
  function ground(K, u, v, px, py, hp) {
    var IA = K.IA, VA = GW.VelArt, R = VA.RAMP, f = IA.fbm(u * 0.5 + 7, v * 0.5 + 2), k;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) {
      var ru = Math.floor(u * 1.4 + IA.h2(Math.floor(v * 1.4), 5) * 3), rv = Math.floor(v * 1.4 + IA.h2(Math.floor(u * 1.4), 9) * 3);
      if (v < MOAT[1] && v > MOAT[0]) return [R.water[2], 2];
      return [[0x2c2a48, 0x34325a, 0x3c3a62, 0x2a2840][(ru * 3 + rv * 5 + (((py >> 2) + (px >> 2)) & 1)) & 3], 2];
    }
    if (inWater(u, v)) {
      for (k = 1; k <= 5; k++) if (!inWater(u - k * 0.125, v - k * 0.125)) return [k < 2 ? 0xb4aac0 : (k + py) % 3 ? 0x6a6280 : 0x5a5270, 2];
      var ws = 2 + (f - 0.5) * 2 + (IA.h2(px, py) < 0.03 ? 2 : 0) + Math.sin((u + v) * 3 + f * 6) * 0.4;
      return [R.water[clamp(Math.round(ws), 0, 4)], 2];
    }
    if (inWater(u + 0.18, v + 0.18)) return [hp < 0.5 ? 0xd4d0dc : 0xb8b2c2, 1];
    var rd = K.segDist(u, v, ROAD), c;
    if (v < MOAT[0]) {                                                         // the island
      var lawn = (u < 6.9 || u > 18.9) && rd > 0.5 && v < 7.4;
      if (lawn) { c = [0x4e6a44, 0x56744a, 0x4a6440, 0x5a7a4e][(Math.floor(u * 4) * 3 + Math.floor(v * 4) * 5) & 3]; if (((u * 4 + v * 4) % 2) < 0.12) c = 0x3e5a3a; return [c, 0]; }
      var pu = u * 2, pv = v * 2; c = ((Math.floor(pu) + Math.floor(pv)) & 1) ? 0xb8b2c2 : 0xa49eb0; if (pu % 1 < 0.06 || pv % 1 < 0.06) c = 0x7a7488; return [c, 0];
    }
    // the parade square: a big chequer of purple and pale flags
    var sq = u > 10.6 && u < 14.8 && v > 12.0 && v < 16.0;
    if (sq) { c = ((Math.floor(u * 1.5) + Math.floor(v * 1.5)) & 1) ? 0x8a7aa0 : 0xb8b2c2; if (Math.abs(u - 12.7) < 0.08 || Math.abs(v - 14.0) < 0.08) c = 0xc8a040; return [c, 0]; }
    var cu = u * 3.2 + (Math.floor(v * 3.2) % 2) * 0.5, cv = v * 3.2, mu = cu % 1, mv = cv % 1;
    c = (mu < 0.1 || mv < 0.12) ? 0x3e384c : [0x6a627a, 0x766e88, 0x7e7690, 0x6e6680][(Math.floor(cu) * 7 + Math.floor(cv) * 3) & 3];
    if (IA.fbm(u * 1.2 + 4, v * 1.2) > 0.7) c = hp < 0.08 ? 0xc8d4ec : 0x525a76;
    if (rd < 0.55) c = ((c >> 16 & 255) + 10 << 16) | ((c >> 8 & 255) + 8 << 8) | Math.min(255, (c & 255) + 12);
    return [c, 0];
  }

  // ---------- build ----------
  function shut(K, z) { K.zsay(z, 'Captain Sternwater, at the bridge, would like a word first. She has a question for you. Only one. It is a good one.'); }
  function build(K) {
    var S = K.S, VA = GW.VelArt, MA = GW.MesaArt, sc = S.scene;
    S.L = L;
    function isoL(gx, gy, z) { var p = K.iso(gx, gy); return { x: p.x, y: p.y - lift(K, gx, gy) - (z || 0) * 2 }; }
    S.isoL = isoL;
    // the palace
    var PA = VA.palace(), p0 = L.palace; S.palace = K.put('palace', PA, p0.gx, p0.gy, K.depth(p0.gx + PA.A * 0.5, p0.gy + PA.B * 0.6));
    S.PA = PA;
    function door(id, room, a, w, h) {
      var p = K.iso(p0.gx + a, p0.gy + PA.B);
      K.zone('door-' + id, p.x, p.y - h / 2 - 4, w, h, { label: room.name + ' · tap to go in', pri: 5, act: function (z) { if (!admitted()) { shut(K, z); return; } K.goIn(room.key, z, room.shut); } });
    }
    door('throne', ROOMS.throne, PA.doors.a, 64, 76); door('gallery', ROOMS.gallery, PA.wingL.a, 50, 60); door('study', ROOMS.study, PA.wingR.a, 50, 60);
    var bp = isoL(p0.gx + PA.balcony.a, p0.gy + PA.balcony.b, PA.balcony.z); S.balconyP = bp;
    K.zone('palace', K.iso(p0.gx + 3, p0.gy + 2).x, K.iso(p0.gx + 3, p0.gy + 2).y - 120, 200, 80, { label: 'The palace', pri: 1, act: function (z) {
      var t = S.t, home = duchessHome(t);
      K.zsay(z, home ? 'The palace, every window lit, and a small dark raincloud hanging low over it, raining on one particular roof. Her Grace is home.' : 'The palace, quiet, half its windows dark. No little raincloud anywhere over the roofs. Her Grace is out. (At sea, they say. Or somewhere else. She never explains.)');
    } });
    // the grand bridge, its newts, the water gate and the royal gondola
    var BG = VA.bridge('heron', BR.L, 'b', BR.W); K.put('bridge', BG, BR.gx, BR.gy, K.depth(BR.gx + BR.W, BR.gy + BR.L) + 2);
    var gp = K.iso(BR.gx + BR.W / 2, BR.gy + BR.L + 0.6);
    K.zone('gate', gp.x, gp.y - 30, 90, 60, { label: 'The palace bridge', pri: 6, act: function (z) {
      if (admitted()) { K.zsay(z, ['The grand bridge to the palace island. Captain Sternwater nods you through. "As you were."', 'The guards salute. You salute back. Everybody feels very official.'][(S.gateN = ((S.gateN || 0) + 1)) % 2]); return; }
      K.zsay(z, '"Halt! Invitation? ... Very good. One question, then, as is customary. Customary since this morning. I made it up. Answer well!"');
      var n = (S.riddleN = ((S.riddleN || 0) + 1)) - 1;
      if (GW.VelUI && GW.VelUI.riddle) GW.VelUI.riddle(n, function () { K.zsay(z, '"Correct! Welcome to the Crown. Mind the puddles. Mind ALL the puddles." The guards step aside, and the whole island is yours to wander. Well, not yours. You know what I mean.'); K.sfx('egg'); },
        function () { K.zsay(z, '"Hmm. No. Try again tomorrow. No, now. I\'m not fussy." Captain Sternwater looks hopeful.'); });
    } });
    var NW = VA.newt(); S.newts = L.newts.map(function (np, j) { var n = K.creature('newt' + j, NW, np[0], np[1]); n.np = np; return n; });
    S.newtZone = K.zone('newts', 0, 0, 80, 30, { label: 'Something on the balustrade', pri: 7, act: function (z) { K.sight('moat-newt'); K.zsay(z, ['Two little orange newts on the bridge balustrade, one each side, perfectly still. Moat Newts. During the changing of the guard they sit up very straight, at attention.', 'A Moat Newt. It has not moved for an hour. It is on duty.'][(S.newtN = ((S.newtN || 0) + 1)) % 2]); } });
    var WG = VA.waterGate(); K.put('watergate', WG, L.gate.gx, L.gate.gy, K.depth(L.gate.gx + WG.W, L.gate.gy + WG.D) + 2);
    S.royal = K.put('royal', VA.gondola('royal', 1, 'a'), L.royal.gx, L.royal.gy, K.depth(L.royal.gx, L.royal.gy) + 1);
    var wp = K.iso(L.gate.gx + 1.1, L.gate.gy + 0.5);
    K.zone('watergate', wp.x, wp.y - 70, 90, 80, { label: 'The water gate', pri: 3, lines: ['The water gate: a stone arch in the moat with a purple awning, where the royal gondola rests. Its cushions are dry. They are the only dry cushions in Velmarrow. Nobody is allowed to sit on them, in case.'] });
    // the koi in the moat (in a crown shape when Her Grace is home)
    var KO = VA.koi(); S.koi = [0, 1, 2, 3, 4].map(function (j) { var k = K.creature('koi' + j, KO, 15 + j, 9.0); k.ph = j * 1.3; k.img.setAlpha(0.85); return k; });
    S.koiZone = K.zone('koi', K.iso(17.0, 9.0).x, K.iso(17.0, 9.0).y - 6, 90, 30, { label: 'Fish in the moat', pri: 6, act: function (z) { K.sight('royal-koi'); K.zsay(z, duchessHome(S.t) ? 'Royal Koi, gold and purple, lined up in the moat in the shape of a crown. They only do that when Her Grace is home. They are very well trained, or very loyal, or both.' : 'Royal Koi, gold with purple patches, drifting under the water gate. When the Duchess is home, they say, the koi line up in a crown.'); } });
    // the island: fountain, topiary, the duck, the rain garden, the maze, the teacup
    var TF = VA.tierFountain(); K.put('tierfountain', TF, L.fountain.gx, L.fountain.gy, K.depth(L.fountain.gx + TF.C, L.fountain.gy + TF.C) + 1);
    var fp = K.iso(L.fountain.gx + TF.C, L.fountain.gy + TF.C);
    K.zone('fountain', fp.x, fp.y - 60, 80, 70, { label: 'The royal fountain', pri: 6, act: function (z) { if (!admitted()) { shut(K, z); return; } K.zsay(z, 'The royal fountain, three gold-trimmed tiers. It has never once been switched on. There has never been any need. The rain fills the top bowl, spills into the middle, and the middle into the bottom. Nobody can tell the difference.'); K.egg('dry-fountain'); } });
    L.cones.forEach(function (cp, j) { K.put('top-' + j, VA.topiary(cp[2]), cp[0], cp[1]); });
    K.put('duck', VA.topiary('duck'), L.duck.gx, L.duck.gy);
    var dk = K.iso(L.duck.gx + 0.45, L.duck.gy + 0.45);
    K.zone('duck', dk.x, dk.y - 60, 50, 66, { label: 'A topiary duck', pri: 7, act: function (z) { if (!admitted()) { shut(K, z); return; } K.zsay(z, 'A topiary duck in a gold crown, clipped to look exactly like the figurehead of Her Grace\'s ship. It is dripping, steadily, from the bill. Just like the real one. Juniper says she did not plan that. Juniper is lying.'); K.egg('topiary-duck'); } });
    L.leaves.forEach(function (lp, j) { K.put('leaves' + j, VA.rainLeaves(j + 1), lp[0], lp[1]); });
    var lz = K.iso(L.leaves[0][0], L.leaves[0][1]);
    K.zone('raingarden', lz.x, lz.y - 30, 70, 40, { label: 'The rain garden', pri: 3, lines: ['The rain garden: leaves as big as umbrellas, each one holding its own small silver pool. When a pool gets too heavy, the leaf tips it into the next one, very politely.'] });
    var MZ = VA.maze(); K.put('maze', MZ, L.maze.gx, L.maze.gy, K.depth(L.maze.gx + MZ.W * 0.5, L.maze.gy + MZ.N * 0.5));
    var mc = K.iso(L.maze.gx + MZ.centre.a, L.maze.gy + MZ.centre.b); S.mazeN = 0;
    K.zone('maze-centre', mc.x, mc.y - 16, 50, 34, { label: 'The middle of the maze', pri: 7, act: function (z) { if (!admitted()) { shut(K, z); return; } K.zsay(z, 'You find your way to the middle of the hedge maze (left, left, right, you think, then a lot of guessing). A little bench, a neatly folded towel, and a sign: "WELL DONE. YOU ARE STILL WET."'); K.egg('maze-centre'); } });
    var me = K.iso(L.mazeDoor[0], L.mazeDoor[1]);
    K.zone('maze', me.x, me.y - 24, 60, 40, { label: 'The hedge maze', pri: 3, act: function (z) { if (!admitted()) { shut(K, z); return; } K.zsay(z, ['The royal hedge maze. Not very big. Big enough. A sign: "MAZE. PLEASE DO NOT CUT THROUGH. (JUNIPER WILL KNOW.)"', 'The hedges are clipped so neatly that the rain runs off them in straight lines.'][(S.mazeN++) % 2]); } });
    S.cupKeys = [0, 1].map(function (f) { return K.tex('vk-cup' + f, VA.teacup(f).c); });
    var cp = K.iso(L.teacup.gx, L.teacup.gy); K.put('cuptable', VA.bench(), L.teacup.gx, L.teacup.gy - 0.1);
    S.cup = K.reg(sc.add.image(cp.x + 4, cp.y - 22, S.cupKeys[0]).setOrigin(0.5, 1).setScale(2).setDepth(K.depth(L.teacup.gx, L.teacup.gy) + 4));
    S.cupZone = K.zone('teacup', cp.x, cp.y - 30, 40, 30, { label: 'A teacup', pri: 6, act: function (z) { K.zsay(z, 'A teacup on the terrace, still warm, still steaming, with a gold rim and a little purple heron on it. Somebody was sitting here not long ago, in the rain, drinking tea. Somebody with a cloud.'); } });
    S.fpKey = K.tex('vk-fp', VA.footprints().c); var stp = K.iso(12.3, 6.9);
    S.foot = K.reg(sc.add.image(stp.x - 30, stp.y + 8, S.fpKey).setOrigin(0, 1).setScale(2).setDepth(K.depth(12.3, 6.9) + 1));
    S.footZone = K.zone('footprints', stp.x - 10, stp.y - 6, 70, 24, { label: 'Wet footprints', pri: 6, act: function (z) { K.zsay(z, 'Wet footprints up the palace steps, small and quick, with a trail of drips beside them as if a little raincloud had come too. Somebody came home just now.'); } });
    // the Duchess's raincloud
    S.cloudKeys = [0, 1, 2].map(function (f) { return K.tex('vk-dcloud' + f, VA.dcloud(f).c); });
    S.cloud = K.reg(sc.add.image(0, 0, S.cloudKeys[0]).setOrigin(0.5, 1).setScale(2).setDepth(K.DEPTH.glow - 30));
    S.cloudZone = K.zone('dcloud', 0, 0, 100, 60, { label: 'A small raincloud', pri: 5, act: function (z) { K.zsay(z, ['A small dark raincloud, all on its own, raining on one particular spot. It follows her. They have an understanding.', 'The little raincloud drifts a few feet, stops, and rains a bit harder, as if to say: here. She is here.'][(S.cloudN = ((S.cloudN || 0) + 1)) % 2]); } });
    // the parade square: bandstand, sign home, peacock
    var BS = VA.bandstand(); K.put('bandstand', BS, L.bandstand.gx, L.bandstand.gy, K.depth(L.bandstand.gx + BS.C, L.bandstand.gy + BS.C) + 1);
    var bsp = K.iso(L.bandstand.gx + BS.C, L.bandstand.gy + BS.C);
    K.zone('bandstand', bsp.x, bsp.y - 70, 90, 80, { label: 'The bandstand', pri: 3, act: function (z) { K.zsay(z, ['The bandstand: purple roof, gold posts, music stands, no band. The band is "on its way". It has been on its way since spring.', 'Captain Sternwater, passing, glances at the empty bandstand and hums a march under her breath. She stops when she sees you looking.'][(S.bandN = ((S.bandN || 0) + 1)) % 2]); } });
    K.put('lanesign', VA.sign(9), L.sign.gx, L.sign.gy); var lsp = K.iso(L.sign.gx, L.sign.gy);
    K.zone('canal', lsp.x, lsp.y - 40, 90, 70, { label: 'Down the royal lane to the Grand Canal', pri: 5, act: function (z) { K.zsay(z, 'Back down the royal lane to the Grand Canal. The rain lightens a little as you leave. It always does.'); RT.hopTo('Crown', 'Canal', 'Crown>Canal', 'crown'); } });
    var PC = VA.peacock(); S.peacock = K.creature('peacock', PC, L.peacock[0][0], L.peacock[0][1]); S.peacock.leg = 0; S.peacock.wait = 3000; S.peacock.fan = 0;
    S.peacock.zone = K.zone('peacock', 0, 0, 50, 50, { label: 'A peacock', pri: 8, act: function (z) { S.peacock.fan = 4000; K.sight('drizzle-peacock'); K.zsay(z, 'A Drizzle Peacock lifts its tail, and it is not feathers at all but a fan of raindrops, each one with a little blue eye of sky in it. Then it puts it away again, before anyone gets ideas.'); } });
    K.place(S.peacock, L.peacock[0][0], L.peacock[0][1]);
    // lamps and banners
    S.lampGlows = [];
    L.lamps.forEach(function (lp) { K.put('lamp', VA.lamp(), lp[0], lp[1]); var g = isoL(lp[0], lp[1]); S.lampGlows.push(K.glow(g.x, g.y - 80, 70, 70, '255,210,130')); });
    L.banners.forEach(function (bn) { K.put('banner', VA.banner(), bn[0], bn[1]); });
    // houses round the square
    S.houses = {};
    HOUSES.forEach(function (h) { var art = VA.house(h.o), im = K.put('h-' + h.id, art, h.gx, h.gy, K.depth(h.gx + h.o.A * 0.5, h.gy + h.o.B * 0.5)); S.houses[h.id] = { img: im, art: art, h: h }; });
    // rain, heavier here (important people)
    var B = K.BOUNDS; S.rainKeys = [0, 1, 2].map(function (f) { return K.tex('vk-rain2-' + f, MA.rain(f, 170, 220, 140).c); }); S.rain = [];
    for (var ry = B.y - 100; ry < B.y + B.h; ry += 440) for (var rx = B.x; rx < B.x + B.w + 340; rx += 340) S.rain.push(K.reg(sc.add.image(rx, ry, S.rainKeys[0]).setOrigin(0.5, 0).setScale(2).setDepth(K.DEPTH.glow - 21).setAlpha(0.22)));
    buildPeople(K);
  }

  // ---------- people ----------
  var LOOKS = {
    stern: { id: 'stern', style: 'helm', hat: 0x5a2a7a, coat: 0x5a2a7a, skin: 0xe0b090, hair: 0x5a3a2a, accent: 0xe0bc54, sleeve: 0x5a2a7a, pants: 0x2a2440, shoe: 0x1a1420 },
    g1: { id: 'g1', style: 'helm', hat: 0x5a2a7a, coat: 0x6a3a8a, skin: 0xc89070, hair: 0x2a2020, accent: 0xe0bc54, sleeve: 0x6a3a8a, pants: 0x2a2440, shoe: 0x1a1420 },
    g2: { id: 'g2', style: 'helm', hat: 0x5a2a7a, coat: 0x6a3a8a, skin: 0xe8c0a0, hair: 0x8a5a2a, accent: 0xe0bc54, sleeve: 0x6a3a8a, pants: 0x2a2440, shoe: 0x1a1420 },
    stilt: { id: 'stilt', style: 'helm', hat: 0x5a2a7a, coat: 0x6a3a8a, skin: 0xd8dce4, hair: 0x8a8a9a, accent: 0xe0bc54, sleeve: 0x6a3a8a, pants: 0x2a2440, shoe: 0xe0a030, animal: 'heron', fur2: 0x4a4a5a },
    drop: { id: 'drop', style: 'tall', hat: 0x2a2030, coat: 0x2a2030, skin: 0xe8c8b0, hair: 0xd8d8e0, accent: 0xe0bc54, sleeve: 0x2a2030, pants: 0x2a2030, shoe: 0x1a1414 },
    jun: { id: 'jun', style: 'sun', hat: 0x6a8a4a, coat: 0x4a6a3a, skin: 0xa88a6a, hair: 0x5a4a3a, accent: 0xe0bc54, sleeve: 0x4a6a3a, pants: 0x3a3a2a, shoe: 0x2a1a14, animal: 'hedgehog', fur2: 0x3a2a1a, muzzle: 0xd8c0a0 },
    gully: { id: 'gully', style: 'knit', hat: 0x2f7a7a, coat: 0x6a3a8a, skin: 0xb88262, hair: 0x2a2026, accent: 0xe8d8a8, sleeve: 0x6a3a8a, pants: 0x3a3048, shoe: 0x2a2020 },
    puddle: { id: 'puddle', style: 'beret', hat: 0x2f5a8a, coat: 0x3a6a5a, skin: 0xe8c0a0, hair: 0xc85a2a, accent: 0xe0bc54, sleeve: 0x3a6a5a, pants: 0x3a3048, shoe: 0x2a2020 },
    duchess: { id: 'duchess', style: 'crown', hat: 0xe0bc54, coat: 0x6a3a8a, skin: 0xf0d0b8, hair: 0x2a1a2a, accent: 0xe0bc54, sleeve: 0x5a2a7a, pants: 0x5a2a7a, shoe: 0x2a1a2a }
  };
  var NAMES = { stern: 'Captain Mabel Sternwater', g1: 'Guardsman Pell-Brook', g2: 'Guardswoman Tamsin Rook', stilt: 'Corporal Stilt', drop: 'Chamberlain Aldous Dropwhistle', jun: 'Juniper Mossbottom', gully: 'Gully Brack', puddle: 'Puddle Splash', duchess: 'Duchess Marisol Drenchwell' };
  var ROLE = { stern: 'Captain of the Palace Guard', g1: 'The Palace Guard', g2: 'The Palace Guard', stilt: 'The Palace Guard (heron folk)', drop: 'Chamberlain of the Crown', jun: 'Head gardener (hedgehog folk)', gully: 'Crew of the Slightly Damp Duchess', puddle: 'Crew of the Slightly Damp Duchess', duchess: 'Duchess of Velmarrow' };
  var LINES = {
    stern: ['"Captain Sternwater, Palace Guard. Very proper. Extremely proper. Proper all the way down."', '"The changing of the guard is at half past the hour, roughly. Three times a day. We stamp a great deal. It keeps the feet warm."', '"The band? On its way. I am not waiting for it. I am simply standing near the bandstand. For security."'],
    g1: ['"Guardsman Pell-Brook. On duty. Very on duty."', 'The guardsman stares straight ahead. A raindrop runs down his nose. He does not blink. He is very good at this.'],
    g2: ['"Guardswoman Rook. Nothing to report. Except rain. Always rain. Reporting it would take all day."'],
    stilt: ['"Corporal Stilt, heron folk, reporting. I am always half a step behind. Captain says it\'s a gift. I think she\'s being kind."', '"Left, right, left... right. There. Caught up."'],
    drop: ['"Aldous Dropwhistle, Chamberlain. A towel? For you, on a silver tray. Protocol."', '"Her Grace? Her Grace is wherever her cloud is. I never ask. Asking makes the cloud cross."'],
    jun: ['"Juniper Mossbottom, head gardener. I talk to the topiary. The topiary listens. That is more than I can say for the guards."', '"The duck? Pure accident. Completely unplanned drip. Ahem."', '"Never water a garden in Velmarrow. It is the first rule. The second rule is: really, never."'],
    gully: ['"Walking Her Grace home. Shore leave is over. Shore leave is never over. It\'s complicated."'],
    puddle: ['"Puddle Splash! Escort duty. I escort. Mostly I hold the spare umbrella."'],
    duchess: ['The Duchess, in her crown with the blue stone, looks down at you from the balcony. "Oh. A visitor. How damp of you." She very nearly smiles.', '"The rain? We have an understanding. Do not mention it to the rain."']
  };
  function pathPos(pts, k) {
    var lens = [], tot = 0, i; for (i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(d); tot += d; }
    var want = clamp(k, 0, 1) * tot; for (i = 0; i < lens.length; i++) { if (want <= lens[i] || i === lens.length - 1) { var f = lens[i] ? clamp(want / lens[i], 0, 1) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]]; } want -= lens[i]; }
    return [pts[pts.length - 1][0], pts[pts.length - 1][1], 0, 0];
  }
  C._pathPos = pathPos;
  function buildPeople(K) {
    var S = K.S; S.who = {};
    Object.keys(LOOKS).forEach(function (id) {
      var nm = NAMES[id], a = K.walker(id, LOOKS[id], nm); a.nm = nm; a.alpha = 0; a.lnc = { n: 0 }; S.who[id] = a;
      a.tap = function (z) {
        a.talk = 3200;
        if (id === 'stilt' && changeAt(S.t)) { K.zsay(z, 'Mid-march, Corporal Stilt is exactly half a step behind everybody else: left when they go right, right when they go left. He catches up with a little hop at every corner, and loses it again straight away. Captain Sternwater pretends not to see. She is smiling.'); K.egg('stilt-late'); K.info(id, nm, ROLE[id], a.act); return; }
        if (id === 'duchess' && a.onBalcony) { K.zsay(z, 'You wave up at the balcony. The Duchess, crown and cloud and all, lifts one gloved hand and gives you the slow royal wave... then catches herself, frowns, and pretends she was adjusting the rain.'); K.egg('balcony-wave'); K.info(id, nm, ROLE[id], a.act); return; }
        K.zsay(z, K.cyc(LINES[id], a.lnc)); K.info(id, nm, ROLE[id], a.act);
      };
    });
  }
  function fadeTo(a, on, dt) { a.alpha = clamp(a.alpha + (on ? dt : -dt) / 700, 0, 1); }
  function tickPeople(K, dt, time) {
    var S = K.S, t = S.t, day = K.dayIndex(), ch = changeAt(t), n0 = changesBefore(t);
    // the guard
    ['g1', 'g2', 'stilt'].forEach(function (id, i) {
      var a = S.who[id], on = guardsOn(t); fadeTo(a, on, dt); if (a.talk > 0) a.talk -= dt;
      var from = L.posts[(i + (ch ? ch.i : n0)) % 3], to = L.posts[(i + (ch ? ch.i : n0) + 1) % 3];
      if (ch) {
        var k = ch.k - (id === 'stilt' ? 0.03 : 0), c0 = L.square[i % 4], pos;
        if (k < 0.15) pos = pathPos([from, c0], k / 0.15);
        else if (k < 0.85) { var lap = (k - 0.15) / 0.7, loop = [], j; for (j = 0; j <= 4; j++) loop.push(L.square[(i + j) % 4]); pos = pathPos(loop, lap); }
        else pos = pathPos([c0, to], (k - 0.85) / 0.15);
        a.x = pos[0]; a.y = pos[1]; a.face = K.faceOf(pos[2], pos[3]); a.anim = 'walk'; a.act = id === 'stilt' ? 'Marching in the changing of the guard (half a step behind)' : 'Marching in the changing of the guard, stamping';
      } else { a.x = from[0]; a.y = from[1]; a.face = 'down'; a.anim = a.talk > 0 ? 'wave' : 'idle'; a.act = 'On guard by the parade square'; }
      K.drawWalker(a, time);
    });
    var s = S.who.stern; fadeTo(s, sternOn(t), dt); if (s.talk > 0) s.talk -= dt;
    var sp = ch ? L.sternChange : L.stern; s.x = sp[0]; s.y = sp[1]; s.face = ch ? 'right' : 'down'; s.anim = s.talk > 0 ? 'wave' : ch ? (Math.floor(time / 400) % 2 ? 'reach' : 'idle') : 'idle';
    s.act = ch ? 'Calling the changing of the guard ("LEFT! ... RIGHT! ... Stilt!")' : admitted() ? 'At the palace bridge' : 'At the palace bridge, with a question ready'; K.drawWalker(s, time);
    // the chamberlain on the steps
    var d = S.who.drop; fadeTo(d, dropOut(t), dt); if (d.talk > 0) d.talk -= dt; d.x = L.dropSteps[0]; d.y = L.dropSteps[1]; d.face = 'down'; d.anim = d.talk > 0 ? 'wave' : 'idle'; d.act = 'On the palace steps with a towel on a silver tray, greeting arrivals'; K.drawWalker(d, time);
    // Juniper in the gardens (and the maze at dusk)
    var jn = S.who.jun, jo = junOut(t); fadeTo(jn, jo, dt); if (jn.talk > 0) jn.talk -= dt;
    if (win(t, 0.70, 0.78)) { jn.x = L.mazeDoor[0] + 0.5; jn.y = L.mazeDoor[1]; jn.face = 'up'; jn.anim = jn.talk > 0 ? 'wave' : 'reach'; jn.act = 'Clipping the hedge maze, very straight'; }
    else {
      var G = L.garden, kk = clamp((tm(t) - 0.30) / 0.40, 0, 0.9999) * G.length, seg = Math.floor(kk), fr = kk - seg, a0 = G[(seg + G.length - 1) % G.length], a1 = G[seg];
      if (fr < 0.35) { var pp = pathPos([a0, a1], fr / 0.35); jn.x = pp[0]; jn.y = pp[1]; jn.face = K.faceOf(pp[2], pp[3]); jn.anim = 'walk'; jn.act = 'Pottering round the royal gardens'; }
      else { jn.x = a1[0]; jn.y = a1[1]; jn.anim = jn.talk > 0 ? 'wave' : 'reach'; jn.act = 'Talking to the topiary (it listens)'; }
    }
    K.drawWalker(jn, time);
    // Her Grace comes home (0.86-0.88) with Gully and Puddle a few steps behind; they stand at the steps until 0.92
    var du = S.who.duchess, home = duchessHome(t), wk = walkHome(t), onB = balcony(t, day);
    var homePath = ROAD.slice(0, 8);
    if (wk) { var kh = (tm(t) - 0.86) / 0.02, ph = pathPos(homePath, kh); du.x = ph[0]; du.y = ph[1]; du.face = K.faceOf(ph[2], ph[3]); du.anim = 'walk'; du.liftAbs = null; du.onBalcony = false; du.act = 'Walking home to the Crown, under her own cloud'; fadeTo(du, kh < 0.96, dt * 2); }
    else if (onB) { du.x = S.PA ? L.palace.gx + S.PA.balcony.a : 12.7; du.y = L.palace.gy + 4.3; du.liftAbs = (S.PA ? S.PA.balcony.z : 51) * 2; du.face = 'down'; du.anim = du.talk > 0 ? 'wave' : 'idle'; du.onBalcony = true; du.act = 'On the palace balcony, in the crown with the blue stone, looking at the rain'; fadeTo(du, true, dt); }
    else { du.onBalcony = du.liftAbs != null && du.alpha > 0; fadeTo(du, false, dt * 2); if (du.alpha <= 0) du.liftAbs = null; }   // fading out where she stood
    if (du.talk > 0) du.talk -= dt;
    K.drawWalker(du, time, onB ? 30 : 0);
    ['gully', 'puddle'].forEach(function (id, j) {
      var a = S.who[id], on = crewHere(t); if (a.talk > 0) a.talk -= dt;
      if (wk) { var kc = (tm(t) - 0.86) / 0.02 - 0.06 - j * 0.03, pc = pathPos(homePath.slice(0, 7).concat([L.crewSteps[j]]), kc); a.x = pc[0]; a.y = pc[1]; a.face = K.faceOf(pc[2], pc[3]); a.anim = 'walk'; a.act = 'Walking Her Grace home, holding the spare umbrella'; }
      else { a.x = L.crewSteps[j][0]; a.y = L.crewSteps[j][1]; a.face = 'down'; a.anim = a.talk > 0 ? 'wave' : 'idle'; a.act = 'At the palace steps, off duty (sort of)'; }
      fadeTo(a, on && tm(t) < 0.917, dt); K.drawWalker(a, time);
    });
    S.duchessAt = wk ? 'walking' : onB ? 'balcony' : studyNight(t, day) ? 'study' : home ? 'palace' : null;
  }

  // ---------- world ----------
  function tickWorld(K, dt, time) {
    var S = K.S, t = S.t, day = K.dayIndex(), nk = K.sstep(0.35, 0.8, S.night), winter = K.season() === 'winter', fr = Math.floor(time / (winter ? 160 : 80)) % 3;
    S.rain.forEach(function (r, j) { r.setTexture(S.rainKeys[(fr + j) % 3]).setAlpha((winter ? 0.28 : 0.22) * (1 - 0.4 * nk) * (RT.rainHush ? RT.rainHush() : 1)).setVisible(S.active); if (winter) r.setTint(0xf4f8ff); else r.clearTint(); });
    // the cloud: over wherever she is
    var at = S.duchessAt, cp = null, PA = S.PA, p0 = L.palace;
    if (at === 'walking') { var du = S.who.duchess, q = S.isoL(du.x, du.y); cp = { x: q.x, y: q.y - 70 }; }
    else if (at === 'balcony') cp = { x: S.balconyP.x, y: S.balconyP.y - 70 };
    else if (at === 'study') { var sq = S.isoL(p0.gx + PA.study.a, p0.gy + PA.study.b, 130); cp = { x: sq.x, y: sq.y }; }
    else if (at === 'palace') { var pq = S.isoL(p0.gx + PA.A / 2, p0.gy + PA.B / 2, 120); cp = { x: pq.x, y: pq.y }; }
    S.cloud.setVisible(S.active && !!cp); S.cloudZone.off = !cp;
    if (cp) { S.cloud.setPosition(cp.x + Math.sin(time * 0.0007) * 6, cp.y + 46).setTexture(S.cloudKeys[Math.floor(time / 110) % 3]); K.moveZone(S.cloudZone, cp.x, cp.y - 30); }
    // the teacup (warm just after she leaves in the morning, and at night), the footprints (just after she comes in)
    var cupOn = win(t, 0.20, 0.30) || win(t, 0.92, 0.20); S.cup.setVisible(S.active).setTexture(S.cupKeys[cupOn ? Math.floor(time / 500) % 2 : 0]); S.cupZone.off = false;
    var fpOn = win(t, 0.875, 0.95); S.foot.setVisible(S.active && fpOn); S.footZone.off = !fpOn;
    // the koi: drifting, or lined up in a crown when she's home
    var home = duchessHome(t);
    S.koi.forEach(function (k, j) {
      var gx, gy;
      if (home) { gx = 16.4 + j * 0.45; gy = 9.0 - (j % 2 === 0 ? 0.25 : 0) + (j === 2 ? -0.2 : 0); }
      else { var a = time * 0.00025 + k.ph; gx = 17 + Math.sin(a) * 2.6; gy = 8.85 + Math.sin(a * 1.7) * 0.25; }
      var p = K.iso(gx, gy); k.img.setPosition(p.x, p.y + 4).setDepth(K.depth(gx, gy) - 1).setFlipX(!home && Math.cos(time * 0.00025 + k.ph) < 0).setTexture(k.keys.swim[Math.floor(time / 300 + j) % 2]).setVisible(S.active);
    });
    // the newts on the balustrade (sit up at attention during the changing of the guard)
    var ch = changeAt(t);
    S.newts.forEach(function (n) { K.place(n, n.np[0], n.np[1], ch ? -6 : 0); n.img.setTexture(n.keys.ride[ch ? 1 : 0]).setVisible(S.active); });
    var nq = S.isoL(12.7, 9.2); K.moveZone(S.newtZone, nq.x, nq.y - 14);
    // the peacock
    var pk = S.peacock; if (pk.fan > 0) pk.fan -= dt;
    K.walkBetween(pk, L.peacock, dt, 0.0004, 4000);
    var fanNow = pk.fan > 0 || (!pk.moving && Math.floor(time / 6000) % 3 === 0);
    pk.img.setTexture(fanNow ? pk.keys.fan[Math.floor(time / 400) % 2] : pk.keys.walk[pk.moving ? Math.floor(time / 250) % 2 : 0]);
    var lit = Math.max(nk, S.dusk * 0.9);
    S.lampGlows.forEach(function (gl, j) { gl.setAlpha(lit * (0.55 + 0.08 * Math.sin(time * 0.004 + j))); });
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), tint, a;
    if (t >= 0.20 && t < 0.36) { tint = 0xd0d8ec; a = 0.14; }
    else if (t >= 0.36 && t < 0.62) { tint = 0xa8a49c; a = 0.12; }
    else if (t >= 0.62 && t < 0.82) { tint = 0x7a4a6a; a = 0.15; }
    else { tint = 0x2a2a5a; a = 0.22; }
    S.wash.setTint(tint).setAlpha(a).setBlendMode(0);
  }
  function tick(K, dt, time) { tickWorld(K, dt, time); tickPeople(K, dt, time); if (GW.VelUI && GW.VelUI.tick) GW.VelUI.tick('crown'); }
  function clear(K) { var S = K.S; S.riddleN = 0; }
  function list(K) {
    var S = K.S, out = [];
    Object.keys(S.who || {}).forEach(function (id) { var a = S.who[id]; if (a.alpha > 0.5) out.push({ id: id, name: NAMES[id], role: ROLE[id], activity: a.act }); });
    return out;
  }
})();
