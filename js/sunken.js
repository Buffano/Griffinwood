/* Griffinwood Village - js/sunken.js  (v36)  Velmarrow, district 5: the Sunken Ward (the finale)
 * The oldest part of the city, half under the water: front doors opening onto the canal, windows half drowned, plank walkways and dry
 * old squares between, friendly lights glowing under the water, a statue in the clear water that changes its face, a little stone
 * bridge with a passage under it, the old sea wall with the round stone door (the way to the Mechanism Hall: it opens once clues 1-11
 * are found, GW.Mystery.trusted()), the Bell Dome on its islet, and the ferry quay where the rain ferry sails home to Griffinwood.
 * Ways in and out: the low passage from the Grand Canal ('canal'), the district panel, the rain ferry (js/ferry.js destination
 *   'velmarrow': GW.SunkenFerry is its adapter; it builds the Velmarrow maps on first use), east to the Mesas by cable car.
 * People: Captain Wenna Drizzle (the rain ferry, 0.22-0.90), Old Hob Lowtide (otter folk, the lock-keeper; walks the walkways checking
 *   the gauges 0.26-0.70), Marigold Fathom (the diver; on the quay 0.24-0.30, 0.45-0.55, 0.70-0.78; underwater, as bubbles,
 *   0.30-0.45 and 0.55-0.70). The Ferry House room holds Hob and Wenna at other times (js/interior-velmarrow5.js).
 * Eggs: sunken-wink, door-on-water, passage-under, diver-wave, level-gauge (+ three in the rooms). Creatures: lamp-eel, puddle-crab,
 *   gauge-frog. All original; nothing spooky (the lights are friendly, the statue winks).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 30, ROWS = 22;
  var LAND = [[0.0, 14.0, 6.2, 20.8], [11.0, 9.0, 16.2, 13.2], [11.6, 1.0, 18.8, 4.4], [4.6, 5.0, 8.6, 8.8], [19.6, 17.2, 29.6, 21.4]];
  var WALKS = [[[5.8, 17.0], [11.4, 12.6]], [[14.6, 9.2], [14.6, 4.2]], [[16.0, 12.2], [20.4, 12.2]], [[20.4, 12.2], [20.4, 17.4]], [[11.2, 10.6], [8.2, 8.0]]];
  var ROAD = [[2.4, 17.8], [5.8, 17.0], [11.4, 12.6], [13.6, 11.2], [16.0, 12.2], [20.4, 12.2], [20.4, 17.4], [22.6, 18.6], [25.2, 19.4]];
  var BR = { gx: 17.2, gy: 11.7, L: 1.8, W: 1.0, axis: 'a' };
  var WALL = { gx: 9.6, gy: 0.1, W: 11.2 };
  var L = {
    dome: { gx: 5.4, gy: 5.6 }, ferry: { gx: 21.0, gy: 15.4 }, ferryHouse: { gx: 26.2, gy: 17.6 }, arch: { gx: 1.0, gy: 15.2 },
    statue: { gx: 17.6, gy: 9.6 }, gauges: [[13.0, 10.0], [9.4, 10.8], [18.6, 14.6], [22.8, 9.6]],
    lights: [[17.0, 8.4], [9.6, 14.0], [18.0, 15.2], [23.4, 11.0], [3.0, 11.4], [8.8, 3.2], [24.4, 4.8]],
    lamps: [[6.0, 16.0], [11.4, 9.4], [15.6, 9.4], [12.0, 4.0], [18.2, 4.0], [20.0, 17.8], [28.6, 18.4], [8.2, 6.0]],
    quay: [24.4, 17.7], wenna: [21.8, 17.9], ladder: [24.4, 17.4],
    hobStops: [[11.6, 10.4], [9.8, 11.2], [14.6, 6.0], [18.6, 13.0], [20.4, 15.6], [13.0, 10.6]],
    dive: [[16.8, 7.6], [18.6, 9.0], [18.2, 10.8], [16.8, 8.8], [9.0, 13.6], [10.6, 15.0]]
  };
  var HOUSES = [
    { id: 'h1', gx: 0.6, gy: 0.8, o: { A: 2.6, B: 2.2, floors: 3, roof: 'steep', wall: 'plum', lit: 0.4, seed: 301 } },
    { id: 'h2', gx: 3.8, gy: 1.2, o: { A: 2.4, B: 2.2, floors: 2, roof: 'mansard', wall: 'stone', lit: 0.4, seed: 303 } },
    { id: 'h3', gx: 22.4, gy: 1.0, o: { A: 2.6, B: 2.2, floors: 3, roof: 'steep', wall: 'rose', lit: 0.4, seed: 305 } },
    { id: 'h4', gx: 25.8, gy: 1.8, o: { A: 2.4, B: 2.4, floors: 2, roof: 'dome', wall: 'blue', lit: 0.4, seed: 307 } },
    { id: 'h5', gx: 25.0, gy: 6.6, o: { A: 2.4, B: 2.2, floors: 2, roof: 'steep', wall: 'ochre', lit: 0.4, seed: 309 } },
    { id: 'h6', gx: 0.8, gy: 8.6, o: { A: 2.4, B: 2.2, floors: 2, roof: 'mansard', wall: 'pale', lit: 0.4, seed: 311 } },
    { id: 'h7', gx: 23.2, gy: 13.2, o: { A: 2.4, B: 2.2, floors: 3, roof: 'spire', wall: 'plum', lit: 0.4, seed: 313 } },
    { id: 'h8', gx: 13.4, gy: 16.6, o: { A: 2.4, B: 2.2, floors: 2, roof: 'steep', wall: 'rose', lit: 0.6, seed: 315 } },
    { id: 'h9', gx: 8.4, gy: 18.8, o: { A: 2.4, B: 2.0, floors: 2, roof: 'mansard', wall: 'blue', lit: 0.4, seed: 317 } },
    { id: 'h10', gx: 16.6, gy: 18.8, o: { A: 2.2, B: 2.0, floors: 2, roof: 'steep', wall: 'stone', lit: 0.4, seed: 319 } }
  ];
  var ROOMS = {
    mech: { key: 'sunken-mechanism', name: 'The Mechanism Hall' },
    bells: { key: 'sunken-bells', name: 'The Bell Room', shut: 'The Bell Dome. Inside, very softly, five bells hum to themselves.' },
    ferry: { key: 'sunken-ferryhouse', name: 'The Ferry House', shut: 'The Ferry House. A sign: "BACK SOON. OR LATER. FERRY RUNS ANYWAY."' }
  };
  function inR(gx, gy, r, pad) { pad = pad || 0; return gx > r[0] - pad && gx < r[2] + pad && gy > r[1] - pad && gy < r[3] + pad; }
  function onWalk(gx, gy) { return WALKS.some(function (w) { return segD(gx, gy, w[0], w[1]) < 0.52; }); }
  function segD(px, py, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? clamp(((px - a[0]) * dx + (py - a[1]) * dy) / l2, 0, 1) : 0; return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); }
  function onDeck(gx, gy) { var u = gx - BR.gx, v = gy - BR.gy; if (u > -0.05 && u < BR.L + 0.05 && v > 0.02 && v < BR.W - 0.02) return { u: clamp(u, 0, BR.L) }; return null; }
  function deckZ(u) { return 6 + Math.round(6 * Math.sin(clamp(u / BR.L, 0, 1) * Math.PI)); }
  function dry(gx, gy) { return LAND.some(function (r) { return inR(gx, gy, r); }) || onWalk(gx, gy); }
  function inWater(gx, gy) { if (gx < -1.5 || gy < 0.1 || gx > COLS + 1.5 || gy > ROWS + 1.5) return gy >= 0.1; return !dry(gx, gy); }
  function lift(K, gx, gy) { var d = onDeck(gx, gy); if (d) return deckZ(d.u) * 2; return inWater(gx, gy) ? -8 : 0; }
  function inHouse(gx, gy, pad) {
    pad = pad || 0;
    function ib(x, y, w, h) { return gx > x - pad && gx < x + w + pad && gy > y - pad && gy < y + h + pad; }
    return HOUSES.some(function (h) { return ib(h.gx, h.gy, h.o.A, h.o.B); }) || ib(L.dome.gx, L.dome.gy, 2.4, 2.4) || ib(L.ferryHouse.gx, L.ferryHouse.gy, 2.6, 2.2) || ib(WALL.gx, 0, WALL.W, 1.0);
  }
  // schedules
  function wennaOut(t) { return win(t, 0.22, 0.90); }
  function hobOut(t) { return win(t, 0.26, 0.70); }
  function mariQuay(t) { return win(t, 0.24, 0.30) || win(t, 0.45, 0.55) || win(t, 0.70, 0.78); }
  function mariDive(t) { return win(t, 0.30, 0.45) || win(t, 0.55, 0.70); }

  var SW = GW.Sunken = RT.kit({
    name: 'Sunken', OX: 96000, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'vs', amb: 'north', snow: 0.3, rumour: 'velmarrow-rain',
    BOUNDS: { x: 96000 - 820, y: -420, w: 1980, h: 1440 },
    title: 'Velmarrow · The Sunken Ward', role: 'The oldest streets, half under the water', blurb: 'Front doors open onto the canal here. The water never rises. Somebody, somewhere, is keeping it level.',
    start: { east: [2.6, 17.6], canal: [2.6, 17.6], sunken: [2.6, 17.6], west: [2.6, 17.6], ferry: [23.4, 18.8] },
    tints: { winter: 0xdce4f4, autumn: 0xffd8b0 },
    lift: lift, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function () { if (GW.VelUI && GW.VelUI.show) GW.VelUI.show('sunken'); },
    onLeave: function () { if (GW.VelUI && GW.VelUI.hide) GW.VelUI.hide(); }
  });
  SW.layout = L; SW.inWater = inWater; SW.inHouse = inHouse; SW.onDeck = onDeck; SW.onWalk = onWalk; SW.dry = dry;
  function st() { var s = SW._state(); return s && s.t != null ? s.t : 0.4; }
  SW.hobOut = function (t) { return hobOut(t == null ? st() : t); };
  SW.wennaOut = function (t) { return wennaOut(t == null ? st() : t); };

  // the rain ferry adapter for js/ferry.js: builds Velmarrow on first use, enters the Sunken Ward, and leaves whichever Velmarrow map
  //   you are on when you sail home.
  var VMAPS = ['Canal', 'OldQ', 'Heights', 'Crown', 'Sunken'];
  function vActive() { for (var i = 0; i < VMAPS.length; i++) { var M = GW[VMAPS[i]]; if (M && M.active && M.active()) return M; } return null; }
  GW.SunkenFerry = {
    ready: function () { return !!GW.Sunken; },
    active: function () { return !!vActive(); },
    enter: function () {
      try { if (GW.LazyIsles && GW.LazyIsles.ensure) GW.LazyIsles.ensure('road'); } catch (e) { /* built already */ }
      if (!SW.ready || !SW.ready()) return false;
      if (vActive()) return true;
      return SW.enter({ fade: false, from: 'ferry' });
    },
    leave: function () { var M = vActive(); if (M) return M.leave({ fade: false }); return true; }
  };

  // ---------- ground: deep old water, the dry squares (worn paving), the plank walkways ----------
  function ground(K, u, v, px, py, hp) {
    var IA = K.IA, VA = GW.VelArt, R = VA.RAMP, f = IA.fbm(u * 0.5 + 3, v * 0.5 + 8), k, c;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [R.water[(Math.floor(u * 1.2 + v * 0.8 + f * 3) & 1) + 1], 2];
    if (onWalk(u, v)) {
      var along = WALKS.filter(function (w) { return segD(u, v, w[0], w[1]) < 0.52; })[0], dx = along[1][0] - along[0][0], dy = along[1][1] - along[0][1], ac = Math.abs(dx) > Math.abs(dy) ? u : v;
      c = ((Math.floor(ac * 5) % 2) ? 0x8a6a42 : 0x7a5a36); if ((ac * 5) % 1 < 0.1) c = 0x4a3420; if (IA.h2(px >> 2, py >> 2) < 0.04) c = 0xb8c8e0;
      return [c, 0];
    }
    if (dry(u, v)) {
      var pu = u * 2.5 + (Math.floor(v * 2.5) % 2) * 0.5, pv = v * 2.5; c = (pu % 1 < 0.08 || pv % 1 < 0.1) ? 0x3e3a4c : [0x7a7488, 0x6e687c, 0x847e92, 0x726c84][(Math.floor(pu) * 5 + Math.floor(pv) * 3) & 3];
      if (IA.fbm(u * 1.3, v * 1.3 + 9) > 0.66) c = 0x4a6a4a;
      if (IA.fbm(u * 1.1 + 4, v * 1.1) > 0.72) c = hp < 0.08 ? 0xc8d4ec : 0x525a76;
      return [c, 0];
    }
    for (k = 1; k <= 4; k++) if (dry(u - k * 0.12, v - k * 0.12)) return [k < 2 ? 0x8a8498 : (k + py) % 3 ? 0x4a4460 : 0x3a3450, 2];
    var ws = 1.6 + (f - 0.5) * 2 + (IA.h2(px, py) < 0.025 ? 2 : 0) + Math.sin((u - v) * 2.4 + f * 5) * 0.4;
    return [R.water[clamp(Math.round(ws), 0, 4)], 2];
  }

  // ---------- build ----------
  function build(K) {
    var S = K.S, VA = GW.VelArt, MA = GW.MesaArt, sc = S.scene;
    S.L = L;
    function isoL(gx, gy, z) { var p = K.iso(gx, gy); return { x: p.x, y: p.y - lift(K, gx, gy) - (z || 0) * 2 }; }
    S.isoL = isoL;
    // the old sea wall and its round door
    var SWA = VA.seaWall(WALL.W); K.put('seawall', SWA, WALL.gx, WALL.gy, K.depth(WALL.gx + SWA.W / 2, WALL.gy + SWA.D));
    var dp = K.iso(WALL.gx + SWA.door.a, WALL.gy + SWA.door.b); S.doorP = dp;
    S.doorOpen = K.reg(sc.add.image(dp.x, dp.y - 4, K.tex('vs-dooropen', VA.roundDoorOpen().c)).setOrigin(0.5, 1).setScale(2).setDepth(K.depth(WALL.gx + SWA.door.a, WALL.gy + SWA.D) + 3));
    S.humN = 0;
    K.zone('mechgate', dp.x, dp.y - 50, 90, 80, { label: 'The round door in the sea wall', pri: 6, act: function (z) {
      var ok = GW.Mystery && GW.Mystery.trusted && GW.Mystery.trusted();
      if (ok) { K.zsay(z, 'The round stone door rolls aside, slow and heavy and perfectly quiet, as if it has been waiting for you specifically. Warm lamplight inside, and a sound like a very big clock thinking.'); K.goIn(ROOMS.mech.key, z, 'The round door is open. Somewhere inside, wheels turn.'); return; }
      var n = GW.Mystery && GW.Mystery.count ? GW.Mystery.count() : 0;
      K.zsay(z, ['A round stone door, low in the old sea wall, half under the water. In the middle, a keyhole the shape of a small blue stone. It hums politely when you knock, and stays shut.', 'The door hums. It sounds almost like a question. Perhaps the city does not quite trust you yet. (Secrets found: ' + n + ' of 11.)', 'A carving above the door: "WHEN THE CITY TRUSTS YOU, I WILL TOO."'][(S.humN++) % 3]);
    } });
    // the stone footbridge, and the passage under it
    K.put('bridge', VA.bridge('stone', BR.L, 'a', BR.W), BR.gx, BR.gy, K.depth(BR.gx + BR.L, BR.gy + BR.W) + 2);
    var bp = K.iso(BR.gx + BR.L / 2, BR.gy + BR.W + 0.2);
    K.zone('passage', bp.x, bp.y - 6, 60, 26, { label: 'Under the little bridge', pri: 7, act: function (z) { K.zsay(z, 'Under the little stone bridge, just above the water, a passage you would never notice... and in it, the smallest shop in Velmarrow: LOST UMBRELLAS. Hundreds of them, hung up neatly, all labelled with where they were lost. One label says "GRIFFINWOOD PIER". That one is purple.'); K.egg('passage-under'); } });
    // the bell dome, the ferry house, the arch home
    var BD = VA.bellDome(); K.put('dome', BD, L.dome.gx, L.dome.gy, K.depth(L.dome.gx + BD.C, L.dome.gy + BD.C) + 1);
    var dd = K.iso(L.dome.gx + BD.door.a, L.dome.gy + BD.door.b);
    K.zone('door-bells', dd.x, dd.y - 30, 44, 54, { label: ROOMS.bells.name + ' · tap to go in', pri: 5, act: function (z) { K.goIn(ROOMS.bells.key, z, ROOMS.bells.shut); } });
    var FH = VA.house({ A: 2.6, B: 2.2, floors: 2, roof: 'steep', wall: 'blue', door: 1.3, shop: 'ferry', lit: 0.8, seed: 333 }); K.put('ferryhouse', FH, L.ferryHouse.gx, L.ferryHouse.gy, K.depth(L.ferryHouse.gx + 1.3, L.ferryHouse.gy + 1.1));
    var fd = K.iso(L.ferryHouse.gx + (FH.door ? FH.door.a : 1.3), L.ferryHouse.gy + (FH.door ? FH.door.b : 2.2));
    K.zone('door-ferry', fd.x, fd.y - 26, 44, 50, { label: ROOMS.ferry.name + ' · tap to go in', pri: 5, act: function (z) { K.goIn(ROOMS.ferry.key, z, ROOMS.ferry.shut); } });
    var ap = K.iso(L.arch.gx, L.arch.gy); K.put('archsign', VA.sign(11), L.arch.gx + 0.4, L.arch.gy + 0.6);
    K.zone('canal', ap.x, ap.y - 40, 90, 70, { label: 'Up the low passage to the Grand Canal', pri: 5, act: function (z) { K.zsay(z, 'Up the low passage, ducking under the old arch, back to the Grand Canal.'); RT.hopTo('Sunken', 'Canal', 'Sunken>Canal', 'sunken'); } });
    // the rain ferry at the quay
    var RF = VA.rainFerry(); S.ferry = K.put('rainferry', RF, L.ferry.gx, L.ferry.gy, K.depth(L.ferry.gx + RF.L, L.ferry.gy + RF.W) + 1); S.ferryY = S.ferry.y;
    var fp = K.iso(L.ferry.gx + RF.L / 2, L.ferry.gy + RF.W / 2);
    K.zone('ferry', fp.x, fp.y - 40, 130, 70, { label: 'The rain ferry · sail home to Griffinwood', pri: 6, act: function (z) {
      if (!GW.Ferry || !GW.Ferry.sailBack) { K.zsay(z, 'The rain ferry, moored at the quay. "Ferry resting," says a sign. "Captain also resting."'); return; }
      K.zsay(z, wennaOut(S.t) ? '"All aboard for Griffinwood!" calls Captain Drizzle. "Departs: whenever. Arrives: eventually. Rain: included, as far as the edge of the sky."' : 'The rain ferry. Captain Drizzle is asleep in the Ferry House, but the ferry knows the way. It always has.');
      if (!GW.Ferry.sailBack()) K.zsay(z, 'The ferry rocks gently. "Just a moment," it seems to say. Try again soon.');
    } });
    // houses, half in the water (doors onto the canal)
    S.houses = {};
    HOUSES.forEach(function (h) { var art = VA.house(h.o), im = K.put('h-' + h.id, art, h.gx, h.gy, K.depth(h.gx + h.o.A * 0.5, h.gy + h.o.B * 0.5)); im.y += 10; S.houses[h.id] = { img: im, art: art, h: h }; });
    var h8 = HOUSES[7], kn = K.iso(h8.gx + 1.2, h8.gy + h8.o.B); S.knockN = 0;
    K.zone('knock', kn.x, kn.y - 30, 50, 44, { label: 'A front door, on the water', pri: 6, act: function (z) {
      S.knockN++;
      if (S.knockN % 2 === 1) { K.zsay(z, 'You knock on a front door that opens straight onto the canal. A pause. Then the door opens, and out rows a small old lady in a small round boat, in her dressing gown. "Yes, dear? Oh, just knocking. How nice. Nobody knocks any more." She rows back in and shuts the door.'); K.egg('door-on-water'); return; }
      K.zsay(z, 'The front door, on the water. A tiny brass sign: "MRS PENNYWHISTLE. PLEASE KNOCK. SHE LIKES IT."');
    } });
    // Hob's gauges (and the gauge frogs), the statue, the underwater lights and the lamp eels
    S.gauges = L.gauges.map(function (gp, j) { return K.put('gauge' + j, VA.gauge(), gp[0], gp[1]); });
    var g0 = K.iso(L.gauges[0][0], L.gauges[0][1]);
    K.zone('gauge', g0.x, g0.y - 50, 34, 60, { label: 'Hob\'s level gauge', pri: 6, act: function (z) { K.zsay(z, 'A tall level gauge, painted with marks all the way up. Only one is red, with tiny writing beside it: "HERE. ALWAYS." The water is exactly at the red line. Hob has checked it every morning for forty years. It has never moved. He checks it anyway. It is good to be sure.'); K.egg('level-gauge'); } });
    var FR = VA.frog(); S.frogs = L.gauges.map(function (gp, j) { var f = K.creature('gfrog' + j, FR, gp[0], gp[1]); f.gp = gp; return f; });
    S.frogZone = K.zone('gfrogs', 0, 0, 40, 30, { label: 'A frog on a gauge', pri: 7, act: function (z) { K.sight('gauge-frog'); K.zsay(z, 'A small green frog, sitting on top of a level gauge. There is a frog on every gauge in the Ward, and every one of them is sitting at exactly the same height. Gauge Frogs. They are very particular.'); } });
    var SA = VA.sunkStatue(); S.statue = K.creature('statue', SA, L.statue.gx, L.statue.gy); S.statue.img.setAlpha(0.5).setTint(0x7aa4b4); S.statueFace = 0; S.statueN = 0;
    var sp = K.iso(L.statue.gx, L.statue.gy);
    K.zone('statue', sp.x, sp.y - 34, 60, 50, { label: 'Something under the water', pri: 6, act: function (z) {
      S.statueN++; S.statueFace = [1, 2, 3, 0][(S.statueN - 1) % 4]; S.statueHold = 5000;
      K.zsay(z, ['Under the clear water, a great stone face looks up at you... and winks. Definitely a wink. The ripples close over it again, looking innocent.', 'The stone face under the water is smiling now. It was not smiling before. You are fairly sure.', 'The stone face looks surprised to see you. Then you are surprised that it looks surprised. Then you both get over it.', 'The stone face, calm and old and patient, under the water. It has seen the water at the same height for three hundred years. It seems pleased about that.'][(S.statueN - 1) % 4]);
      if (S.statueFace === 1) K.egg('sunken-wink');   // v42: was 'statue-wink', the Canal statue's id
    } });
    S.lights = L.lights.map(function (lp, j) { var q = K.iso(lp[0], lp[1]); return K.glow(q.x, q.y + 4, 60, 26, j % 2 ? '120,180,255' : '255,210,120'); });
    var EL = VA.eel(); S.eels = [0, 1, 2].map(function (j) { var e = K.creature('eel' + j, EL, L.lights[j][0], L.lights[j][1]); e.ph = j * 2.1; e.img.setAlpha(0.8); return e; });
    S.eelZone = K.zone('eels', 0, 0, 60, 30, { label: 'A glow under the water', pri: 7, act: function (z) { K.sight('lamp-eel'); K.zsay(z, 'A long gentle eel, glowing softly gold, nosing one of the underwater lights along like a lantern. Lamp Eels. They carry the lights about so every street under the water has one. Very civic of them.'); } });
    // puddle crabs on the walkways
    var CR = VA.crab(); S.crabs = [0, 1].map(function (j) { var c = K.creature('crab' + j, CR, 7 + j * 2, 15.5 - j * 1.6); c.ph = j * 3; return c; });
    S.crabZone = K.zone('crabs', 0, 0, 40, 26, { label: 'A puddle on the planks', pri: 7, act: function (z) { K.sight('puddle-crab'); K.zsay(z, 'A tiny red crab, no bigger than a button, scuttling from one rain puddle on the planks to the next. Puddle Crabs. Each one has a favourite puddle. This is not its favourite. It is just visiting.'); } });
    // Marigold's bubbles (when she is diving)
    S.bubKeys = [0, 1, 2].map(function (f) { return K.tex('vs-bub' + f, VA.bubbles(f).c); });
    S.bub = K.reg(sc.add.image(0, 0, S.bubKeys[0]).setOrigin(0.5, 1).setScale(2).setDepth(K.depth(18, 10)));
    S.bubN = 0;
    S.bubZone = K.zone('bubbles', 0, 0, 50, 40, { label: 'Bubbles in the water', pri: 7, act: function (z) {
      S.bubN++;
      if (S.bubN % 3 === 0) { K.zsay(z, 'The bubbles stop... then rise again in a careful pattern: a little curved line, then another. A wave. Down below, Marigold Fathom is waving at you with a polishing cloth.'); K.egg('diver-wave'); return; }
      K.zsay(z, ['A trail of bubbles, moving slowly along under the water. Somebody is down there, in a brass helmet, polishing the underwater lights one by one.', 'The bubbles pause by one of the underwater lights. It gets a little brighter. Somebody has polished it.'][S.bubN % 2]); K.info('mari', 'Marigold Fathom', 'Diver, polisher of the underwater lights', 'Under the water, polishing the lights');
    } });
    // lamps, rain
    S.lampGlows = [];
    L.lamps.forEach(function (lp) { K.put('lamp', VA.lamp(), lp[0], lp[1]); var g = isoL(lp[0], lp[1]); S.lampGlows.push(K.glow(g.x, g.y - 80, 70, 70, '255,210,130')); });
    var B = K.BOUNDS; S.rainKeys = [0, 1, 2].map(function (f) { return K.tex('vs-rain2-' + f, MA.rain(f, 170, 220, 120).c); }); S.rain = [];
    for (var ry = B.y - 100; ry < B.y + B.h; ry += 440) for (var rx = B.x; rx < B.x + B.w + 340; rx += 340) S.rain.push(K.reg(sc.add.image(rx, ry, S.rainKeys[0]).setOrigin(0.5, 0).setScale(2).setDepth(K.DEPTH.glow - 21).setAlpha(0.2)));
    buildPeople(K);
  }

  // ---------- people ----------
  var LOOKS = {
    wenna: { id: 'wenna', style: 'souwester', hat: 0xe0a83a, coat: 0xe0a83a, skin: 0xe8c0a0, hair: 0x8a4a2a, accent: 0x5a2a7a, sleeve: 0xe0a83a, pants: 0x3a3048, shoe: 0x2a2020 },
    hob: { id: 'hob', style: 'cap', hat: 0x3a4a5a, coat: 0x4a5a6a, skin: 0x7a5a3a, hair: 0x5a3a22, accent: 0xe0bc54, sleeve: 0x4a5a6a, pants: 0x3a3a3a, shoe: 0x2a1a14, animal: 'otter', fur2: 0x4a3020, muzzle: 0xd8b890 },
    mari: { id: 'mari', style: 'helm', hat: 0xc89a34, coat: 0x3a5a6a, skin: 0xd8a888, hair: 0x2a1a1a, accent: 0xc89a34, sleeve: 0x3a5a6a, pants: 0x2a3a4a, shoe: 0x2a2a34 }
  };
  var NAMES = { wenna: 'Captain Wenna Drizzle', hob: 'Old Hob Lowtide', mari: 'Marigold Fathom' };
  var ROLE = { wenna: 'Skipper of the rain ferry', hob: 'Lock-keeper (otter folk)', mari: 'Diver, polisher of the underwater lights' };
  var LINES = {
    wenna: ['"Captain Wenna Drizzle. The rain ferry. To Griffinwood and back, any time you like. The rain comes as far as the edge of the sky, then it waves."', '"Sea-sick? Never. Rain-sick? Only on Tuesdays."', '"Unflappable, they call me. I flapped once. Nobody saw."'],
    hob: ['"Old Hob Lowtide, lock-keeper. Forty years I\'ve checked the gauges. Forty years they\'ve said the same thing. Lovely, that."', '"The water never rises. Never falls. Somebody\'s keeping it level, under the wall. I just check they\'re still doing it."', '"Mind the planks. And the crabs. Mostly the crabs. They have opinions."'],
    mari: ['"Marigold Fathom, diver! Somebody has to polish the underwater lights. They get ever so murky."', '"Down there? Streets, doors, a very friendly statue. He winks. Don\'t tell him I told you."']
  };
  function pathPos(pts, k) {
    var lens = [], tot = 0, i; for (i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(d); tot += d; }
    var want = clamp(k, 0, 1) * tot; for (i = 0; i < lens.length; i++) { if (want <= lens[i] || i === lens.length - 1) { var f = lens[i] ? clamp(want / lens[i], 0, 1) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]]; } want -= lens[i]; }
    return [pts[pts.length - 1][0], pts[pts.length - 1][1], 0, 0];
  }
  // Hob's walk: gauge to gauge along the walkways (each leg is a list of walkway points so he never steps in the water)
  var HOB_LEGS = [
    [[11.6, 10.4], [11.2, 10.6], [9.8, 9.4]],                 // the gauge square to the islet walkway
    [[9.8, 9.4], [11.2, 10.6], [13.6, 11.2], [14.6, 9.2], [14.6, 6.0]],
    [[14.6, 6.0], [14.6, 9.2], [16.0, 12.2], [20.4, 12.2], [20.4, 13.4]],
    [[20.4, 13.4], [20.4, 15.6]],
    [[20.4, 15.6], [20.4, 12.2], [16.0, 12.2], [13.0, 10.6]],
    [[13.0, 10.6], [11.6, 10.4]]
  ];
  SW._hobLegs = HOB_LEGS;
  function buildPeople(K) {
    var S = K.S; S.who = {};
    Object.keys(LOOKS).forEach(function (id) {
      var nm = NAMES[id], a = K.walker(id, LOOKS[id], nm); a.nm = nm; a.alpha = 0; a.lnc = { n: 0 }; S.who[id] = a;
      a.tap = function (z) { a.talk = 3200; K.zsay(z, K.cyc(LINES[id], a.lnc)); K.info(id, nm, ROLE[id], a.act); };
    });
  }
  function fadeTo(a, on, dt) { a.alpha = clamp(a.alpha + (on ? dt : -dt) / 700, 0, 1); }
  function tickPeople(K, dt, time) {
    var S = K.S, t = S.t;
    var w = S.who.wenna; fadeTo(w, wennaOut(t), dt); if (w.talk > 0) w.talk -= dt; w.x = L.wenna[0]; w.y = L.wenna[1]; w.face = 'up'; w.anim = w.talk > 0 ? 'wave' : (Math.floor(time / 3000) % 3 === 0 ? 'reach' : 'idle'); w.act = 'At the rain ferry, coiling a rope that does not need coiling'; K.drawWalker(w, time);
    // Hob: six legs across the working day, walking the first 40% of each and checking a gauge the rest
    var h = S.who.hob, on = hobOut(t); fadeTo(h, on, dt); if (h.talk > 0) h.talk -= dt;
    var kk = clamp((tm(t) - 0.26) / 0.44, 0, 0.9999) * HOB_LEGS.length, seg = Math.floor(kk), fr = kk - seg, leg = HOB_LEGS[seg];
    if (fr < 0.4) { var p = pathPos(leg, fr / 0.4); h.x = p[0]; h.y = p[1]; h.face = K.faceOf(p[2], p[3]); h.anim = 'walk'; h.act = 'Walking the planks between the level gauges'; }
    else { var e = leg[leg.length - 1]; h.x = e[0]; h.y = e[1]; h.face = 'up'; h.anim = h.talk > 0 ? 'wave' : 'reach'; h.act = 'Checking a level gauge (it says HERE, as always)'; }
    K.drawWalker(h, time);
    var m = S.who.mari, mq = mariQuay(t); fadeTo(m, mq, dt); if (m.talk > 0) m.talk -= dt; m.x = L.quay[0]; m.y = L.quay[1]; m.face = 'down'; m.anim = m.talk > 0 ? 'wave' : 'idle'; m.act = 'On the quay ladder in her brass helmet, between dives'; K.drawWalker(m, time);
    S.diving = mariDive(t);
  }

  // ---------- world ----------
  function tickWorld(K, dt, time) {
    var S = K.S, t = S.t, nk = K.sstep(0.35, 0.8, S.night), winter = K.season() === 'winter', fr = Math.floor(time / (winter ? 160 : 80)) % 3, hush = RT.rainHush ? RT.rainHush() : 1;
    S.rain.forEach(function (r, j) { r.setTexture(S.rainKeys[(fr + j) % 3]).setAlpha((winter ? 0.26 : 0.2) * (1 - 0.4 * nk) * hush).setVisible(S.active); if (winter) r.setTint(0xf4f8ff); else r.clearTint(); });
    var ok = GW.Mystery && GW.Mystery.trusted && GW.Mystery.trusted(); S.doorOpen.setVisible(S.active && !!ok);
    if (S.ferry) S.ferry.y = S.ferryY + Math.round(Math.sin(time * 0.0012) * 1) * 2;
    // the underwater lights pulse gently (brighter at night), the eels carry them about
    S.lights.forEach(function (gl, j) { gl.setAlpha((0.35 + 0.45 * Math.max(nk, S.dusk)) * (0.8 + 0.2 * Math.sin(time * 0.002 + j))); });
    S.eels.forEach(function (e, j) {
      var a = time * 0.00012 + e.ph, n = L.lights.length, i0 = Math.floor(a) % n, i1 = (i0 + 1) % n, f2 = a % 1, A0 = L.lights[(i0 + j * 2) % n], A1 = L.lights[(i1 + j * 2) % n];
      var gx = A0[0] + (A1[0] - A0[0]) * f2, gy = A0[1] + (A1[1] - A0[1]) * f2;
      if (!inWater(gx, gy)) { e.img.setVisible(false); return; }
      var p = K.iso(gx, gy); e.img.setPosition(p.x, p.y + 6).setDepth(K.depth(gx, gy) - 2).setFlipX(A1[0] - A1[1] < A0[0] - A0[1]).setTexture(e.keys.swim[Math.floor(time / 240 + j) % 2]).setVisible(S.active);
      if (j === 0) K.moveZone(S.eelZone, p.x, p.y);
    });
    // the gauge frogs, all at exactly the same height on their gauges
    S.frogs.forEach(function (f, j) { var p = K.iso(f.gp[0], f.gp[1]); f.img.setPosition(p.x, p.y - 84 + (lift(K, f.gp[0], f.gp[1]) < 0 ? 8 : 0)).setDepth(K.depth(f.gp[0], f.gp[1]) + 3).setTexture(f.keys.sing[Math.floor((time + j * 700) / 1200) % 2]).setVisible(S.active); if (j === 1) K.moveZone(S.frogZone, p.x, p.y - 96); });
    // the statue's face (back to calm after a while)
    if (S.statueHold > 0) { S.statueHold -= dt; if (S.statueHold <= 0) S.statueFace = 0; }
    S.statue.img.setTexture(S.statue.keys.face[S.statueFace || 0]).setVisible(S.active);
    // the crabs, along the first walkway
    S.crabs.forEach(function (c, j) { var k = (Math.sin(time * 0.00018 + c.ph) + 1) / 2, a = WALKS[0][0], b = WALKS[0][1], gx = a[0] + (b[0] - a[0]) * (0.2 + 0.6 * k), gy = a[1] + (b[1] - a[1]) * (0.2 + 0.6 * k) + (j ? 0.25 : -0.25); K.place(c, gx, gy); c.img.setTexture(c.keys.walk[Math.floor(time / 180) % 2]); if (j === 0) { var p = K.iso(gx, gy); K.moveZone(S.crabZone, p.x, p.y - 8); } });
    // Marigold's bubbles
    if (S.diving) {
      var dk = (time * 0.00005) % 1, dp = pathPos(L.dive.concat([L.dive[0]]), dk), q = K.iso(dp[0], dp[1]);
      S.bub.setPosition(q.x, q.y).setDepth(K.depth(dp[0], dp[1]) + 1).setTexture(S.bubKeys[Math.floor(time / 180) % 3]).setVisible(S.active); S.bubZone.off = false; K.moveZone(S.bubZone, q.x, q.y - 20);
    } else { S.bub.setVisible(false); S.bubZone.off = true; }
    var lit = Math.max(nk, S.dusk * 0.9);
    S.lampGlows.forEach(function (gl, j) { gl.setAlpha(lit * (0.55 + 0.08 * Math.sin(time * 0.004 + j))); });
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), tint, a;
    if (t >= 0.20 && t < 0.36) { tint = 0xc8d4ec; a = 0.16; }
    else if (t >= 0.36 && t < 0.62) { tint = 0x9aa4b4; a = 0.14; }
    else if (t >= 0.62 && t < 0.82) { tint = 0x6a4a7a; a = 0.16; }
    else { tint = 0x1a2a5a; a = 0.24; }
    S.wash.setTint(tint).setAlpha(a).setBlendMode(0);
  }
  function tick(K, dt, time) { tickWorld(K, dt, time); tickPeople(K, dt, time); if (GW.VelUI && GW.VelUI.tick) GW.VelUI.tick('sunken'); }
  function list(K) {
    var S = K.S, out = [];
    Object.keys(S.who || {}).forEach(function (id) { var a = S.who[id]; if (a.alpha > 0.5) out.push({ id: id, name: NAMES[id], role: ROLE[id], activity: a.act }); });
    if (S.diving) out.push({ id: 'mari', name: NAMES.mari, role: ROLE.mari, activity: 'Under the water, polishing the lights (follow the bubbles)' });
    return out;
  }
})();
