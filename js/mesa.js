/* Griffinwood Village - js/mesa.js  (v31)  The Rumbleback Mesas: the last stretch of the road before Velmarrow ("1 day")
 * A map at world x offset +66000, built with the road kit in js/roadtrip.js. Reached by walking west off the Sallow Flats.
 * The playfield is the top of two red mesas split by a canyon; the road crosses the canyon on a swaying rope bridge.
 * Painted on the first visit. Plain browser script; attaches GW.Mesa. Needs js/roadtrip.js, js/westroad-art.js, js/sallow-art.js,
 * js/mesa-art.js. All art, names and jokes are original.
 *
 * Weather: soft storms roll over every couple of minutes (dark clouds, rain, a far-off flash and a small shake; nothing scary);
 *   between them it is sunny and windy, with dust devils. On the far west horizon: Velmarrow, under its own rain cloud, always.
 * Kettle Rock Waystation: Auntie Sabra Vell's painted caravan and awning (room 'kettle-rock-caravan', js/interior-caravan.js).
 * The Echo Gang: two bandits on the canyon floor who shout demands up at you; the echo comes back politer each time.
 * West end: the cable-car station on the cliff edge (v33.2; was a stone arch): ring the bell, ride down to Velmarrow.
 * Creatures (Bestiary group 'westroad'): stormhorn-goat, kite-lizard, thunder-snail; v31.1: ledge-wyrmling, dust-bunny. The wild herd grazes here every third day.
 * Eggs: echo-politeness, goat-cloud, rope-bridge-middle, sabra-opinions, welcome-banner (and velmarrow-rain-jar, in the caravan).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win;

  var ROAD = [[27.9, 3.4], [24.4, 5.2], [20.8, 6.8], [17.6, 8.4], [17.1, 8.45], [11.7, 8.45], [10.8, 8.7], [7.6, 10.6], [4.6, 13.0], [1.6, 14.2]];
  var CHASM = [[15.2, -6], [14.6, 2], [14.4, 8.45], [14.0, 14], [14.6, 24]], HWID = 2.2, HW = 18;   // the canyon: centre line (gx at each gy), half width, wall height (half-res px)
  var L = {
    bridge: { gx: 11.7, gy: 8.0, L: 5.4 },
    caravan: { gx: 5.4, gy: 5.6 }, awning: { gx: 6.6, gy: 7.5 }, kettle: { gx: 8.3, gy: 7.6 },
    arch: { gx: 2.4, gy: 13.0 }, station: { gx: 1.0, gy: 12.8 }, sign: { gx: 26.4, gy: 2.2 }, switchSign: { gx: 25.6, gy: 6.9 },
    goatRock: { gx: 21.2, gy: 2.4, h: 40 }, lizA: { gx: 9.6, gy: 3.6, h: 30 }, lizB: { gx: 18.6, gy: 11.4, h: 26 }, snailRock: { gx: 24.2, gy: 11.0 },
    meadow: [22.2, 13.4], pool: { gx: 20.2, gy: 15.2 },
    echo: [[15.2, 12.3], [15.7, 13.1]], wyrm: { gx: 11.1, gy: 6.5 },   // v31.1: the wyrmling's ledge
    velmarrow: [-5.5, 8.5]
  };
  function chasmX(v) { for (var i = 0; i + 1 < CHASM.length; i++) { var a = CHASM[i], b = CHASM[i + 1]; if (v <= b[1]) { var k = clamp((v - a[1]) / (b[1] - a[1]), 0, 1); return a[0] + (b[0] - a[0]) * k; } } return CHASM[CHASM.length - 1][0]; }
  function inChasm(u, v) { return Math.abs(u - chasmX(v)) < HWID; }
  var HERD = [{ coat: 'grey', off: [0, 0] }, { coat: 'bay', blaze: true, off: [-0.9, 0.5] }, { coat: 'dun', off: [0.7, 0.8] }, { coat: 'chestnut', socks: true, off: [-0.5, -0.8] }, { coat: 'pinto', off: [0.9, -0.5] }];
  function sabraOut(t) { return win(t, 0.26, 0.84); }

  var Mesa = GW.Mesa = RT.kit({
    name: 'Mesa', OX: 66000, COLS: 28, ROWS: 18, ROAD: ROAD, prefix: 'me', amb: 'north', snow: 0.4, rumour: 'velmarrow-rain',
    title: 'Day 3 · The Rumbleback Mesas', role: 'One day from Velmarrow', blurb: 'Red rock, big wind, a rope bridge, and on the horizon, under its own rain cloud: Velmarrow.',
    start: { east: [24.0, 6.4], west: [6.0, 11.4] },
    tints: { winter: 0xdce0ee, autumn: 0xffd8a8 },
    lift: lift, ground: ground, build: build, tick: tick, list: list, ambient: ambient, clear: clear
  });
  Mesa.layout = L; Mesa.inChasm = inChasm; Mesa.sabraOut = function (t) { var S = Mesa._state(); return sabraOut(t == null ? S.t : t); };
  Mesa.storm = function (on) { var S = Mesa._state(); S.forceStorm = on; };

  // ---------- heights: the rope bridge deck ----------
  function deckZ(a) { return 7 - Math.round(4 * Math.sin(clamp(a / L.bridge.L, 0, 1) * Math.PI)); }
  function lift(K, gx, gy) {
    var a = gx - L.bridge.gx, b = gy - L.bridge.gy;
    if (a < -0.05 || a > L.bridge.L + 0.05 || b < 0.05 || b > 0.85) return 0;
    return deckZ(clamp(a, 0, L.bridge.L)) * 2;
  }
  Mesa.deckLift = function (gx, gy) { return lift(null, gx, gy); };

  // ---------- ground: red rock plateau, the canyon (far wall in strata, the floor below), striped cliffs at the front, haze behind ----------
  var RD = [0x9a4a32, 0xac5a3a, 0xbe6c44, 0xcc7c50, 0xd88e5e];
  function ground(K, u, v, px, py, hp) {
    var IA = K.IA, MA = GW.MesaArt, f = IA.fbm(u * 0.4 + 7, v * 0.4 + 3), k;
    var COLS = K.COLS, ROWS = K.ROWS, inPlay = u > -0.3 && v > -0.3 && u < COLS + 0.3 && v < ROWS + 0.3;
    if (!inPlay) {
      if (u > COLS + 0.3 || v > ROWS + 0.3) {                 // the front: the mesa's own striped cliff, falling away
        for (k = 1; k < 90; k++) { var uu = u - k * 0.125, vv = v - k * 0.125; if (uu < COLS + 0.3 && vv < ROWS + 0.3 && uu > -0.3 && vv > -0.3) break; }
        if (k < 90 && !inChasm(u - k * 0.125, v - k * 0.125)) { var sc = MA.strata(k + (py & 0)), dk = 0.78 - k * 0.003 + (IA.h2(px, py) < 0.06 ? -0.08 : 0); return [((((sc >> 16) & 255) * dk | 0) << 16) | ((((sc >> 8) & 255) * dk | 0) << 8) | (((sc & 255) * dk) | 0), 2]; }
        return [py % 7 === 0 && IA.h2(px, py) < 0.2 ? 0x8a6a7a : 0x7a5a6a, 2];   // far below: hazy canyon country
      }
      // behind: sky haze down to the horizon, distant mesas in silhouette
      var dOut = Math.max(-u, -v), sky = clamp((py - 0) / 260, 0, 1);
      var mh = 1.1 + 1.8 * (IA.fbm(px * 0.012, 3) > 0.52 ? 1 : 0) + (IA.fbm(px * 0.05, 9) - 0.5) * 0.3;
      if (dOut < 0.7) return [hp < 0.3 ? 0x7a3a2a : 0x8a4630, 2];                                     // the back rim
      if (dOut < 0.7 + mh * 0.9 && dOut > 0.9) return [IA.h2(px, py) < 0.1 ? 0xa86a62 : 0xb47a6a, 2];   // distant mesas
      var c0 = [0xf0d0b8, 0xe8c0aa, 0xdcae9c, 0xcc9c90][clamp(Math.floor((1 - sky) * 4 + (IA.h2(px >> 2, py >> 2) - 0.5) * 0.4), 0, 3)];
      return [c0, 2];
    }
    if (inChasm(u, v)) {
      for (k = 1; k <= HW; k++) if (!inChasm(u - k * 0.125, v - k * 0.125)) break;
      if (k <= HW) { var st = MA.strata(k * 1.6), dw = 0.72 + (IA.h2(px, py) < 0.08 ? -0.1 : 0); return [((((st >> 16) & 255) * dw | 0) << 16) | ((((st >> 8) & 255) * dw | 0) << 8) | (((st & 255) * dw) | 0), 2]; }
      var floorC = Math.abs(u - chasmX(v) - 1.15) < 0.12 ? 0x6a7a8a : hp < 0.15 ? 0x5a3028 : IA.fbm(u * 2, v * 2) > 0.5 ? 0x6e3a2e : 0x7a4434;   // the dry stream bed
      return [floorC, 2];
    }
    if (inChasm(u - 0.125, v - 0.125)) return [0x4a2018, 2];                                          // the near lip of the canyon
    var ri = 2 + (f - 0.5) * 2.4 + (hp < 0.06 ? -1 : hp > 0.96 ? 1 : 0) + (Math.sin((u + v) * 2.2 + f * 4) > 0.9 ? -0.6 : 0), col = RD[clamp(Math.round(ri), 0, 4)], m = 0;
    if (IA.fbm(u * 0.7 + 30, v * 0.7) > 0.6 && hp > 0.3) col = hp > 0.7 ? 0xa89a52 : 0x8e8444;                     // patches of tough grass
    var md = Math.hypot(u - L.meadow[0], (v - L.meadow[1]) * 1.2) + (IA.fbm(u * 1.4 + 5, v * 1.4) - 0.5) * 2.2; if (md < 2.2 && (md < 1.3 || hp > 0.35)) { col = hp < 0.3 ? 0x8a8444 : hp < 0.7 ? 0x968e4c : 0xa49a56; }
    if (Math.hypot((u - L.pool.gx) * 1.3, v - L.pool.gy) < 0.75) { col = Math.hypot((u - L.pool.gx) * 1.3, v - L.pool.gy) < 0.6 ? (hp < 0.1 ? 0xc8e0f0 : 0x6a9ab8) : 0x6a4a3a; m = 1; }   // a rain pool
    var rd = K.segDist(u, v, ROAD);
    if (rd < 0.55 + (IA.fbm(u * 2.5, v * 2.5) - 0.5) * 0.25) { col = hp < 0.1 ? 0xc08a62 : IA.fbm(u * 1.8, v * 1.8) > 0.5 ? 0xdcac80 : 0xd09e74; m = 1; }
    if (Math.hypot((u - 7.0) * 0.8, v - 7.9) < 1.6) { col = hp < 0.3 ? 0xb87a56 : 0xc88a62; m = 1; }               // the waystation yard
    return [col, m];
  }

  // ---------- build ----------
  var SIGN_LINES = ['A signpost: VELMARROW, 1 DAY. Another arm: KETTLE ROCK (TEA). A third, newer arm: "GO HOME. NO SHAME IN IT."'];
  var SWITCH_LINES = ['A sign at the top of the switchback: "FOURTEEN BENDS. WE COUNTED. THEN WE SAT DOWN."', 'Looking back down the switchback you can see the Sallow Flats, pale and flat and far away. A tiny windpump is turning.'];
  var VEL_LINES = ['On the far horizon: towers, spires, canal bridges. Velmarrow. Over it, and only over it, a little grey rain cloud. It is raining there. It is always raining there.',
    'The sun is shining everywhere except over Velmarrow. Over Velmarrow it is raining, steadily, as if by appointment.', 'If you squint, you can see a tiny gold heron on the tallest tower, catching the rain in its beak.'];
  var ARCH_LINES = ['The cable-car station, its car hanging still. A sign: "VELMARROW, 1 DAY (BY CABLE, 1 MINUTE). CLOSED: the Duchess has not finished the welcome banner."',
    'Up on the station, the welcome banner: W, E, L, C, and then a needle hanging on a long gold thread. Someone has gone for more thread.',
    'You ring the bell. From a very long way down the cable, faintly: "Not yet! Nearly! Do you like gold? We are doing it in gold."'];
  function build(K) {
    var S = K.S, MA = GW.MesaArt, WR = K.WR, sc = S.scene, i;
    S.L = L;
    // the sky beyond the back edge: Velmarrow under its rain cloud, and two distant buttes
    var vp = K.iso(L.velmarrow[0], L.velmarrow[1]);
    S.vel = K.putAt('velmarrow', MA.velmarrow(), vp.x, vp.y, -1050).setAlpha(0.88);
    S.velCloud = K.putAt('velcloud', MA.cloud(11, 120, true), vp.x + 10, vp.y - 160, -1048).setAlpha(0.95);
    S.velRain = [0, 1, 2].map(function (f) { return K.tex('me-velrain' + f, MA.rain(f, 96, 70).c); });
    S.velRainImg = K.reg(sc.add.image(vp.x + 10, vp.y - 164, S.velRain[0]).setOrigin(0.5, 0).setScale(2).setDepth(-1049).setAlpha(0.85));
    K.zone('velmarrow', vp.x, vp.y - 110, 320, 180, { label: 'Velmarrow, on the horizon', pri: 1, act: function (z) { K.zsay(z, K.cyc(VEL_LINES, z)); safe(function () { if (GW.Journal && GW.Journal.rumour) GW.Journal.rumour('velmarrow-towers'); }); } });
    // the canyon rope bridge
    S.bridge = MA.ropeBridge(L.bridge.L);
    K.put('bridge', S.bridge, L.bridge.gx, L.bridge.gy, K.depth(L.bridge.gx, L.bridge.gy) - 2);
    var mid = K.iso(L.bridge.gx + L.bridge.L / 2, L.bridge.gy + 0.45);
    K.zone('bridgemid', mid.x, mid.y - 12, 56, 34, { label: 'The middle of the rope bridge', pri: 5, act: function (z) {
      S.swayT = 2600;
      K.zsay(z, 'You stop in the middle of the rope bridge. It sways. The wind sings through the ropes, three notes, the same three notes as a squeaky plank back on Thistledown Way. The road is humming you a tune.'); K.egg('rope-bridge-middle');
    } });
    var bl = K.iso(L.bridge.gx + 0.6, L.bridge.gy + 0.45); K.zone('bridge', bl.x, bl.y - 10, 60, 30, { pri: 2, lines: ['A rope bridge over the canyon. A sign on the post: "ONE PONY AT A TIME. ONE BANDIT AT A TIME. NO TIME AT ALL FOR DAWDLING."'] });
    // the canyon: a zone over the floor, for the view
    var cv = K.iso(14.6, 15.6); K.zone('canyon', cv.x, cv.y - 20, 120, 60, { pri: 1, lines: ['The canyon. Far down, a dry stream bed, and the stripes of a hundred thousand years of rock, rust and cream and brick and purple, like a cake nobody is allowed to eat.'] });
    // scenery: rocks and grass tufts on the plateau (off the road, the canyon and the waystation)
    var r = K.IA.rng(6606), placed = [];
    var reserved = [[6.4, 6.6, 2.4], [8.3, 7.6, 1.2], [L.arch.gx - 0.3, L.arch.gy + 1.0, 2.6], [L.sign.gx, L.sign.gy, 1.2], [L.switchSign.gx, L.switchSign.gy, 1.0], [L.goatRock.gx + 0.45, L.goatRock.gy + 0.4, 1.3],
      [L.lizA.gx + 0.45, L.lizA.gy + 0.4, 1.2], [L.lizB.gx + 0.45, L.lizB.gy + 0.4, 1.2], [L.snailRock.gx, L.snailRock.gy, 1.4], [L.meadow[0], L.meadow[1], 2.8], [L.pool.gx, L.pool.gy, 1.2], [5.6, 8.4, 1.0], [24.0, 4.3, 0.8], [5.9, 11.6, 0.8], [19.4, 8.9, 0.8], [9.2, 9.3, 0.8], [7.0, 8.1, 0.8], [L.wyrm.gx, L.wyrm.gy, 1.0]];
    function free(gx, gy, rr) {
      if (K.segDist(gx, gy, ROAD) < 1.0 + rr || Math.abs(gx - chasmX(gy)) < HWID + 0.6 + rr) return false;
      if (K.segDist(gx, gy, [[5.6, 8.6], [7.0, 9.8], K.roadAt(7.2)]) < 0.7 + rr || K.segDist(gx, gy, [[6.8, 7.0], [7.0, 8.1], [8.8, 8.3], [9.2, 9.3]]) < 0.6 + rr) return false;   // Pim's way to camp, Sabra's yard
      if (reserved.some(function (s) { return Math.hypot(gx - s[0], gy - s[1]) < s[2] + rr; })) return false;
      return !placed.some(function (p) { return Math.hypot(gx - p[0], gy - p[1]) < p[2] + rr; });
    }
    S.grass = [];
    for (i = 0; i < 500 && placed.length < 46; i++) {
      var gx = 0.4 + r() * (K.COLS - 0.8), gy = 0.4 + r() * (K.ROWS - 0.8), kk = r(), n = (r() * 4) | 0;
      if (!free(gx, gy, 0.25)) continue;
      if (kk < 0.3) K.put('rock' + n + (kk < 0.1 ? 'b' : ''), MA.rock(n + 3, kk < 0.1), gx, gy);
      else { var k0 = K.tex('me-grass' + n + 'a', MA.grass(n, 0).c), k1 = K.tex('me-grass' + n + 'b', MA.grass(n, 1).c), gi = K.put('grass' + n + 'a', MA.grass(n, 0), gx, gy); S.leafy.push(gi); S.grass.push({ img: gi, k: [k0, k1], ph: r() * 1000 }); }
      placed.push([gx, gy, kk < 0.1 ? 0.7 : 0.4]);
    }
    S.placed = placed;
    // the rocks the creatures live on
    S.goatRockArt = MA.pillar(1, L.goatRock.h); K.put('goatrock', S.goatRockArt, L.goatRock.gx, L.goatRock.gy);
    S.lizAArt = MA.pillar(2, L.lizA.h); K.put('liza', S.lizAArt, L.lizA.gx, L.lizA.gy);
    S.lizBArt = MA.pillar(3, L.lizB.h); K.put('lizb', S.lizBArt, L.lizB.gx, L.lizB.gy);
    K.put('snailrock', MA.rock(9, true), L.snailRock.gx, L.snailRock.gy);
    // signs, the ways on, back and home
    K.put('sign', WR.signpost(true), L.sign.gx, L.sign.gy);
    var gp = K.iso(L.sign.gx, L.sign.gy); K.zone('signpost', gp.x, gp.y - 50, 70, 80, { label: 'Signpost · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, SIGN_LINES[0]); K.home(); } });
    K.put('switchsign', MA.switchSign(), L.switchSign.gx, L.switchSign.gy); var ssp = K.iso(L.switchSign.gx, L.switchSign.gy); K.zone('switchsign', ssp.x, ssp.y - 30, 50, 50, { label: 'The top of the switchback', lines: SWITCH_LINES, pri: 3 });
    var ep = K.iso(ROAD[0][0] + 0.3, ROAD[0][1] - 0.2); K.zone('east', ep.x, ep.y - 20, 110, 80, { label: 'Down the switchback · back to the Sallow Flats', pri: 4, act: function () { K.hop('east'); } });
    // v33.2: the cable-car station on the cliff edge (replaces the arch, which did not stand up): ring the bell and ride down to Velmarrow.
    //   Before Velmarrow is ready it stays shut (fails soft); the welcome banner and its egg are kept.
    var open = !!(GW.Canal && GW.Canal.ready && GW.Canal.ready()), sc = S.scene, i;
    var SG = L.station, STA = MA.station(), sdep = K.depth(SG.gx + STA.A * 0.5, SG.gy + STA.B * 0.5);
    S.station = K.put('station', STA, SG.gx, SG.gy, sdep);
    // the wheel over the lift-house (it turns while the car is moving) and the cables off the cliff edge, down towards the city
    var wp = K.iso(SG.gx + STA.wheel.a, SG.gy + STA.wheel.b); S.wheelPos = { x: wp.x, y: wp.y - STA.wheel.z * 2 - 22 };
    S.wheelKeys = [0, 1, 2, 3].map(function (f) { return K.tex('mw-wheel' + f, MA.cableWheel(f).c); });
    S.wheel = K.reg(sc.add.image(S.wheelPos.x, S.wheelPos.y, S.wheelKeys[0]).setScale(2).setDepth(sdep + 1));
    var hp = K.iso(SG.gx + STA.hole.a, SG.gy + STA.hole.b), x0 = S.wheelPos.x, y0 = S.wheelPos.y - 4, x1 = K.BOUNDS.x - 20, y1 = y0 + 190;
    var cw = Math.ceil(x0 - x1) + 4, ch = Math.ceil(y1 - y0) + 40, cc = K.IA.cnv(Math.ceil(cw / 2), Math.ceil(ch / 2)), cg = cc.g;
    for (var q = 0; q <= 400; q++) { var k = q / 400, cx = (1 - k) * (cw / 2 - 2), cy = 2 + k * (ch / 2 - 22) + Math.sin(k * Math.PI) * 10; K.IA.R(cg, Math.round(cx), Math.round(cy), 1, 1, 0x2a2430); K.IA.R(cg, Math.round(cx), Math.round(cy) + 3, 1, 1, 0x3a3440); }
    K.putAt('cables', { c: cc.c, ax: cw / 2 - 2, ay: 2 }, x0, y0, sdep - 1);
    S.cableArc = { x0: x0, y0: y0, w: cw, h: ch };
    // the spare car, hanging on the cable just out over the drop; it sways (more in the storm)
    var ck = 0.16, carX = x0 - ck * (cw - 4), carY = y0 + (2 + ck * (ch / 2 - 22) + Math.sin(ck * Math.PI) * 10) * 2 - 2;
    S.car = K.reg(sc.add.image(carX, carY, K.tex('mw-car', MA.cableCar().c)).setOrigin(0.5, 0).setScale(2).setDepth(sdep + 0.5));
    // the board (RING, THEN HOLD ON), the bell, the honesty box, the banner across the front posts
    var BD = [SG.gx + 2.4, SG.gy - 0.3], HB = [SG.gx + 2.4, SG.gy + 2.25];
    K.put('cboard', MA.cableBoard(), BD[0], BD[1]);
    K.put('honesty', MA.honesty(), HB[0], HB[1]);
    // the banner, hung along the front edge of the deck between the two posts: skewed to lie along the edge (it runs down-left on screen)
    var p0 = K.iso(SG.gx + STA.A, SG.gy), p1 = K.iso(SG.gx + STA.A, SG.gy + STA.B), ban = MA.banner(open), bw = Math.round((p0.x - p1.x) / 2), bh = ban.c.height;
    var sk = K.IA.cnv(bw + 2, bh + Math.ceil(bw / 2) + 2), sg = sk.g; sg.imageSmoothingEnabled = false;
    for (var col = 0; col < bw; col++) { var sx = Math.floor(col / bw * ban.c.width); sg.drawImage(ban.c, sx, 0, 1, bh, col, Math.round((bw - col) / 2), 1, bh); }
    K.putAt('banner' + (open ? 'f' : '') + 'sk', { c: sk.c, ax: 0, ay: 0 }, p1.x, p0.y - 100, sdep + 2);
    var bp = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 - 100 + bh }; S.archN = 0;
    var zp = K.iso(SG.gx + STA.wheel.a, SG.gy + STA.wheel.b);                            // the lift-house and its wheel (the banner has the front edge)
    K.zone('arch', zp.x, zp.y - 70, 90, 120, { label: open ? 'The cable car · down to Velmarrow' : 'The cable car · not running yet', pri: 4, act: function (z) {
      if (open) { K.zsay(z, 'You ring the bell. DING. The wheel creaks, the car swings in, you climb aboard and hold on, as instructed.'); S.spin = 6000; if (K.hop('west')) return; }
      S.archN++; K.zsay(z, ARCH_LINES[(S.archN - 1) % ARCH_LINES.length]);
      if (S.archN % 3 === 0) K.egg('welcome-banner');
    } });
    var bdp = K.iso(BD[0], BD[1]);
    K.zone('cboard', bdp.x, bdp.y - 56, 60, 60, { label: 'RING, THEN HOLD ON', pri: 5, lines: ['A painted board: "VELMARROW CABLE CAR. RING, THEN HOLD ON. TICKETS: ONE RUPEE (HONESTY BOX). NO REFUNDS FOR RAIN."', 'Underneath, smaller: "THE CAR IS AUTOMATIC. IT KNOWS THE WAY. IT HAS NEVER ONCE BEEN LATE, OR EARLY, OR DRY."'] });
    var hbp = K.iso(HB[0], HB[1]);
    K.zone('honesty', hbp.x, hbp.y - 40, 40, 44, { label: 'The honesty box', pri: 5, lines: ['The honesty box. Tickets are one rupee. You peer in: it is full of little paper IOUs. "I.O.U. ONE RUPEE." "I.O.U. ONE RUPEE." "I.O.U. ONE GOAT." Somebody has had a very interesting trip.'] });
    if (open) K.zone('banner', bp.x, bp.y - 6, 90, 40, { label: 'The welcome banner', pri: 6, act: function (z) {
      S.archN++;
      if (S.archN % 3 === 0) { K.zsay(z, '"Finished!" calls a voice, a very long way down the cable. "Come down, come down! You are dripping on the banner!" (You are not. You are on a dry mesa. It is the thought that counts.) The banner says WELCOME, in gold, all the way across. Nine years and a great deal of thread.'); K.egg('welcome-banner'); }
      else K.zsay(z, ['The welcome banner, finished at last, strung across the cable-car station: WELCOME, in gold thread on purple.', 'Somebody has stitched a tiny heron into the corner of the banner, under a tiny cloud. And a tiny cable car.'][(S.archN - 1) % 2]);
    } });
    if (open) { var wq = K.iso(ROAD[ROAD.length - 1][0] + 0.2, ROAD[ROAD.length - 1][1] + 0.3); K.zone('west', wq.x, wq.y - 20, 100, 70, { label: 'The cable car to Velmarrow', pri: 3, act: function () { S.spin = 6000; K.hop('west'); } }); }
    // Kettle Rock Waystation
    buildWaystation(K);
    buildPeople(K); buildHerd(K); buildEcho(K); buildCreatures(K); buildWeather(K); buildBeasts(K);
  }
  function safe(fn) { try { fn(); } catch (e) { /* optional */ } }

  // ---------- Kettle Rock ----------
  var KETTLE_LINES = ['A kettle on a little fire, always on. Steam goes up, and the wind takes it west, towards Velmarrow, as if it is going on ahead to put the kettle on there too.'];
  function buildWaystation(K) {
    var S = K.S, MA = GW.MesaArt;
    S.caravanArt = MA.caravan(); K.put('caravan', S.caravanArt, L.caravan.gx, L.caravan.gy, K.depth(L.caravan.gx + 1.0, L.caravan.gy + 0.5));
    K.put('awning', MA.awning(), L.awning.gx, L.awning.gy, K.depth(L.caravan.gx + 2.0, L.caravan.gy + 1.0) + 1);
    var dp = K.iso(L.caravan.gx + 1.4, L.caravan.gy + 1.0);
    S.caravanGlow = K.glow(dp.x, dp.y - 34, 46, 40, '255,200,120'); S.caravanGlow.setAlpha(0);
    function goIn(z) { K.goIn('kettle-rock-caravan', z, 'Auntie Sabra\'s caravan: teal and gold, with red flowers painted round the windows, and a sign on the door: "KETTLE ROCK. TEA. OPINIONS. (BOTH FREE.)"'); }
    K.zone('caravandoor', dp.x, dp.y - 34, 40, 56, { label: 'Kettle Rock caravan · tap to go in', pri: 4, act: goIn });
    var cp = K.iso(L.caravan.gx + 1.0, L.caravan.gy + 0.5); K.zone('caravan', cp.x, cp.y - 60, 130, 80, { label: 'Kettle Rock Waystation · tap to go in', pri: 2, act: goIn });
    S.kettle = [0, 1, 2].map(function (f) { return K.tex('me-kettle' + f, MA.kettleFire(f).c); });
    S.kettleImg = K.put('kettle0', MA.kettleFire(0), L.kettle.gx, L.kettle.gy); var kp = K.iso(L.kettle.gx, L.kettle.gy);
    S.kettleGlow = K.glow(kp.x, kp.y - 10, 90, 60, '255,150,70'); S.kettlePool = K.pool(kp.x, kp.y, 180, 90, '255,170,90'); S.steam = 0;
    K.zone('kettle', kp.x, kp.y - 24, 40, 44, { label: 'The kettle', lines: KETTLE_LINES, pri: 3 });
    var ap = K.iso(L.awning.gx, L.awning.gy); K.zone('awning', ap.x - 10, ap.y - 60, 100, 40, { pri: 2, lines: ['A striped awning, a tea table and three cups: one white, one blue, one gold. The gold one is for "whoever comes next".'] });
  }

  // ---------- people: Auntie Sabra Vell, Pim Everything, Tibbs ----------
  var SABRA_LOOK = { id: 'sabra', style: 'knit', hat: 0x8a2a4a, coat: 0x3a6a6a, skin: 0x9a6040, hair: 0xe8e0d8, accent: 0xf0cc30, sleeve: 0xd8483f, pants: 0x5a3a4a, shoe: 0x3a2a20 };
  var SABRA_LINES = ['"Auntie Sabra Vell, Kettle Rock. Sit. Tea? Of course tea. There is always tea. That is the rock\'s whole job."',
    '"Wendell Pell? Lovely man. Eats too fast. Tibbs? Rides too fast. Pim? Talks too fast. You? I have not decided. Give me a minute."',
    '"Velmarrow? Wet. Proud. Very good cake. The Duchess drinks her tea out of a rain gauge. I have told her. She will not be told."',
    '"They finished the banner. It only took them nine years and a great deal of thread. Go on, then. Mind the puddles. All of them."'];
  var SABRA_VERDICT = '"Right. I have decided." She looks you up and down. "You are the sort who taps on everything to see what it does. Good. The road needs people like that. Have the gold cup."';
  var S_SPOTS = {
    door: { at: [6.8, 7.0], act: 'On the caravan steps, watching the road', anim: 'idle', face: 'down' },
    tea: { at: [7.0, 8.1], act: 'Pouring tea under the awning (three cups, one for whoever comes next)', anim: 'sit' },
    kettle: { at: [8.8, 8.3], act: 'Seeing to the kettle', anim: 'sweep', face: 'left' },
    road: { at: [9.2, 9.3], act: 'Waving at travellers on the road (and at the clouds)', anim: 'wave', face: 'down' }
  };
  function buildPeople(K) {
    var S = K.S;
    var a = S.sabra = K.walker('sabra', SABRA_LOOK, 'Auntie Sabra Vell'); a.taps = 0; a.wait = 3000;
    a.tap = function (z) {
      a.talk = 3400; a.taps++;
      if (a.taps % 3 === 0) { K.zsay(z, SABRA_VERDICT); K.egg('sabra-opinions'); }
      else K.zsay(z, K.cyc(SABRA_LINES, a.ln));
      K.info('sabra', 'Auntie Sabra Vell', 'Keeper of Kettle Rock Waystation', a.act);
    };
    K.makePim({
      stops: [{ s: 1.0, at: [24.0, 4.3], act: 'Trying to sell an umbrella to a storm cloud', anim: 'wave', face: 'up' },
        { s: 4.6, at: null, act: 'Standing on the rope bridge, selling the canyon an echo', anim: 'idle', face: 'down' },
        { s: 7.6, at: [5.9, 11.6], act: 'Showing Auntie Sabra a slightly used echo (she is not buying)', anim: 'wave', face: 'up' },
        { s: 2.6, at: [19.4, 8.9], act: 'Trying to fold up the wind, for sale', anim: 'idle', face: 'down' }],
      camp: { s: 7.2, via: [[7.0, 9.8]], at: [5.6, 8.6], act: 'Camping by Kettle Rock, the rowing boat turned up as a roof', anim: 'sit' },
      campWin: [0.84, 0.25], campWalk: 'Heading for Kettle Rock to camp',
      shop: ['"Pim Everything! Today on the Mesas: a slightly used echo! Nine rupees. It has only been shouted into twice."', '"A bottle of wind! Very fresh! Do not open it indoors. Do not open it outdoors either, actually."', '"A spare thunder! Small. Makes a noise like a cupboard door. Fifteen rupees."'],
      lines: ['"The bridge? It sways. So do I. We get on."', '"Auntie Sabra says I talk too fast. I have a lot to sell. It all has to be said before the wind takes it."', '"Velmarrow, over there, see? Under the cloud. I have never been. Nobody buys anything in the rain."'],
      iou: '"The echo? Sold! Nine rupees. No rupees? An IOU will do." He writes it, and shouts it into the canyon for luck. It comes back: "...I.O.U...no rush...no rush...". The note says: "I.O.U. 9 RUPEES. (THE ECHO HAS BEEN TOLD.) - P. EVERYTHING"'
    });
    var bm = K.roadAt(4.6); S.pim.o.stops[1].at = [bm[0], bm[1]];
    K.makeTibbs(['"Post! Last stretch! The gate opens for the post. A little door in the big door. Only for me. I feel very important."', '"Velmarrow letters, damp as ever. Look at that cloud. Never moves. The Duchess pays it."', '"Can\'t stop on the bridge! Well. I can. The pony cannot. The pony has opinions about bridges."']);
  }
  function sRoute(a, to) {
    var pts = [], from = a.spot;
    if (from && from !== S_SPOTS.door) pts.push(S_SPOTS.door.at);
    pts.push(to.at); a.path = pts.map(function (p) { return { x: p[0], y: p[1] }; }); a.spot = to;
  }
  function tickSabra(K, dt, time) {
    var S = K.S, a = S.sabra, out = sabraOut(S.t);
    if (a.first == null) { a.first = true; a.spot = S_SPOTS.door; a.x = S_SPOTS.door.at[0]; a.y = S_SPOTS.door.at[1]; a.path = []; a.alpha = out ? 1 : 0; }
    if (!out) { if (a.spot !== S_SPOTS.door && !a.path.length) sRoute(a, S_SPOTS.door); }
    else if (!a.path.length) { a.wait -= dt; if (a.wait <= 0 && a.talk <= 0) { var keys = ['tea', 'tea', 'kettle', 'road', 'door'].filter(function (k) { return S_SPOTS[k] !== a.spot; }); sRoute(a, S_SPOTS[keys[(Math.random() * keys.length) | 0]]); a.wait = 9000 + Math.random() * 6000; } }
    var walking = a.talk > 0 ? false : K.stepWalker(a, dt, 0.8);
    if (a.talk > 0) a.talk -= dt;
    var atDoor = a.spot === S_SPOTS.door && !a.path.length;
    a.alpha = clamp(a.alpha + ((!out && atDoor) ? -dt / 600 : dt / 600), 0, 1);
    var sp = a.spot || S_SPOTS.door;
    a.anim = walking ? 'walk' : a.talk > 0 && sp.anim !== 'sit' ? 'wave' : (sp.anim || 'idle'); if (!walking && sp.face) a.face = sp.face;
    a.act = !out && atDoor ? 'In the caravan for the night' : walking ? (out ? 'Bustling about the waystation' : 'Going in for the night') : sp.act;
    K.drawWalker(a, time);
  }

  // ---------- the wild herd (here every third day; GW.RoadTrip.herdMap) ----------
  var HERD_LINES = ['The wild herd, up on the mesa today, grazing the tough grass. The wind combs their manes for them.', 'One of the wild horses stands at the canyon edge, looking across at Velmarrow. Then it goes back to the grass. It has seen cities before.'];
  function buildHerd(K) {
    var S = K.S;
    S.herd = HERD.map(function (h, j) {
      var set = GW.SallowArt.horse({ coat: h.coat, blaze: h.blaze, socks: h.socks }), c = K.creature('wild' + j, set, L.meadow[0] + h.off[0], L.meadow[1] + h.off[1]);
      c.off = h.off; c.zh = 40; c.shadow = K.shadow(0, 0, 72, 22); c.ph = j * 330; c.img.setScale(2.1);
      c.zone = K.zone('wild-' + j, 0, 0, 72, 60, { label: 'The wild herd', pri: 5, act: function (z) { K.zsay(z, K.cyc(HERD_LINES, S.herdLn)); } });
      return c;
    });
    S.herdLn = { n: 0 };
  }
  function herdHere(K) { return RT.herdMap(K.dayIndex()) === 'Mesa'; }
  function tickHerd(K, dt, time) {
    var S = K.S, here = herdHere(K), drink = win(S.t, 0.70, 0.80);
    S.herd.forEach(function (c, j) {
      c.zone.off = !here;
      if (!here) { c.img.setVisible(false); c.shadow.setVisible(false); return; }
      var tx = drink ? L.pool.gx + Math.cos(j * 1.26) * 0.95 : L.meadow[0] + c.off[0] + Math.sin(time * 0.00018 + j) * 0.35, ty = drink ? L.pool.gy + Math.sin(j * 1.26) * 0.7 : L.meadow[1] + c.off[1] + Math.cos(time * 0.00015 + j * 2) * 0.25;
      if (c.cx == null) { c.cx = tx; c.cy = ty; }
      var ox = c.cx, oy = c.cy, k = Math.min(1, dt * 0.003); c.cx += (tx - c.cx) * k; c.cy += (ty - c.cy) * k;
      var vx = c.cx - ox, vy = c.cy - oy, spd = Math.hypot(vx, vy) / Math.max(1, dt) * 1000;
      if (Math.abs(vx - vy) > 0.0005) c.img.setFlipX(vx - vy < 0);
      K.place(c, c.cx, c.cy);
      c.img.setTexture(drink && spd < 0.15 ? c.keys.drink[0] : spd > 0.15 ? c.keys.trot[Math.floor((time + c.ph) / 120) % 6] : c.keys.graze[Math.floor((time + c.ph * 3) / 1100) % 2]).setVisible(K.S.active);
      var p = K.iso(c.cx, c.cy); c.shadow.setPosition(p.x, p.y).setAlpha(0.7).setVisible(K.S.active);
    });
  }

  // ---------- the Echo Gang, on the canyon floor ----------
  var ECHO = [
    { id: 'holler', name: 'Holler Pete', look: { id: 'holler', style: 'hood', hat: 0x8a3a2a, coat: 0xa8583a, skin: 0xe2ac7e, hair: 0x2a1a14, accent: 0xf0cc30, sleeve: 0xa8583a, pants: 0x4a3a30, shoe: 0x2a2018 } },
    { id: 'brindle', name: 'Brindle', look: { id: 'brindle', style: 'hood', hat: 0x5a4a3a, coat: 0x7a6a4a, skin: 0xb87a52, hair: 0x6a3a1a, accent: 0xd8483f, sleeve: 0x7a6a4a, pants: 0x3a3a30, shoe: 0x2a2018 } }
  ];
  var ECHO_LINES = ['From the canyon floor, very loud: "HAND OVER YOUR GOLD!" The echo comes back up: "...your gold... if it is convenient..."',
    '"AND YOUR SANDWICHES!" The echo: "...sandwiches... only if you have a spare one... thank you..."',
    '"THIS IS A ROBBERY!" The echo, gentler than ever: "...no pressure... lovely to meet you... safe travels..." The Echo Gang look at each other. They think the canyon is on your side.',
    'HOLLER PETE: "We cannot get up there. We have tried. The canyon likes us down here." BRINDLE: "It is nice, actually. Good acoustics."'];
  function buildEcho(K) {
    var S = K.S; S.echoN = 0;
    ECHO.forEach(function (m, j) {
      var a = K.walker(m.id, m.look, 'The Echo Gang'); a.alpha = 1; a.x = L.echo[j][0]; a.y = L.echo[j][1]; m.a = a;
      a.tap = function (z) {
        S.echoN++; ECHO.forEach(function (o) { o.a.talk = 3000; });
        if (win(S.t, 0.86, 0.22)) { K.zsay(z, 'The Echo Gang are asleep on the canyon floor. One of them snores. The canyon snores back, very softly.'); return; }
        K.zsay(z, ECHO_LINES[(S.echoN - 1) % ECHO_LINES.length]); if ((S.echoN - 1) % ECHO_LINES.length === 2) K.egg('echo-politeness');
        K.info('echo-gang', 'The Echo Gang', 'Bandits (on the canyon floor)', 'Shouting demands up at you');
      };
    });
  }
  function tickEcho(K, dt, time) {
    var S = K.S, asleep = win(S.t, 0.86, 0.22);
    ECHO.forEach(function (m, j) {
      var a = m.a; if (a.talk > 0) a.talk -= dt;
      a.anim = asleep ? 'sit' : a.talk > 0 ? 'wave' : (Math.floor((time + j * 3000) / 6000) % 4 === 0 ? 'wave' : 'idle'); a.face = 'down';
      a.act = asleep ? 'Asleep on the canyon floor' : 'Shouting demands up at the bridge, very politely echoed';
      var p = K.iso(a.x, a.y);
      a.img.setPosition(Math.round(p.x), Math.round(p.y)).setDepth(-600 + j).setFrame(K.frameName(a, time)).setAlpha(1).setVisible(S.active);
      a.shadow.setPosition(p.x, p.y).setDepth(-601).setVisible(S.active);
      K.moveZone(a.zone, p.x, p.y - 34); a.zone.off = false;
    });
  }

  // ---------- creatures ----------
  var GOAT_LINES = ['A white goat with curling horns, right up on top of the rock pillar. How it got there is a mystery. How it gets down is a bigger one. A Stormhorn Goat.', 'The Stormhorn Goat watches the sky. Every so often a small cloud drifts too close, and it gets a look in its eye.'];
  var LIZ_LINES = ['A lizard on the rock, with a frill folded along its sides like a closed umbrella. A Kite Lizard. It is waiting for a good gust.', 'The Kite Lizard tastes the wind with its tongue. Not yet. Not yet.'];
  var SNAIL_LINES = ['Rrrrmmmmble. You look round for the storm. It is a snail. A very small snail with a storm-grey shell, rumbling to itself. A Thunder-snail.', 'The Thunder-snail rumbles again, very pleased with itself, and moves a quarter of an inch.'];
  function buildCreatures(K) {
    var S = K.S, MA = GW.MesaArt, sc = S.scene;
    var GT = MA.goat(), gr = L.goatRock;
    S.goat = K.creature('goat', GT, gr.gx + 0.45, gr.gy + 0.4); S.goat.zh = 20; S.goat.bT = 0;
    S.goat.zone = K.zone('goat', 0, 0, 44, 36, { label: 'Stormhorn Goat', pri: 7, act: function (z) {
      K.sight('stormhorn-goat');
      if (S.gcNear && !(S.gcT > 0)) { S.goat.bT = 900; S.gcT = 4000; K.zsay(z, 'A little cloud drifts too close. The Stormhorn Goat lowers its horns, springs, and BOP: the cloud bursts into a puff, and a few drops of rain land on the goat. It looks extremely satisfied.'); K.egg('goat-cloud'); }
      else K.zsay(z, K.cyc(GOAT_LINES, z));
    } });
    S.gcKey = K.tex('me-gcloud', MA.cloud(5, 36, false).c); S.gcloud = K.reg(sc.add.image(0, 0, S.gcKey).setOrigin(0.5, 1).setScale(2).setDepth(K.DEPTH.glow - 30)); S.gcT = 0;
    var LZ = MA.lizard(); S.liz = K.creature('liz', LZ, L.lizA.gx + 0.45, L.lizA.gy + 0.4); S.liz.zh = 16; S.liz.at = 0; S.liz.wait = 12000; S.liz.fly = 0;
    S.liz.zone = K.zone('lizard', 0, 0, 40, 30, { label: 'Kite Lizard', pri: 7, act: function (z) { K.sight('kite-lizard'); K.zsay(z, S.liz.fly > 0 ? 'The Kite Lizard sails over the canyon with its frills spread wide, orange as a sunset, steering with its tail. It does not flap. It does not need to.' : K.cyc(LIZ_LINES, z)); } });
    var SN = MA.snail(); S.snail = K.creature('snail', SN, L.snailRock.gx + 0.7, L.snailRock.gy + 0.2); S.snail.zh = 10; S.snail.rum = 3000;
    S.snail.zone = K.zone('snail', 0, 0, 30, 24, { label: 'A rumbling', pri: 7, act: function (z) { K.sight('thunder-snail'); K.zsay(z, K.cyc(SNAIL_LINES, z)); } });
    S.devils = [0, 1].map(function (j) { var keys = [0, 1, 2].map(function (f) { return K.tex('me-devil' + f, MA.dustDevil(f).c); }); return { img: K.reg(sc.add.image(0, 0, keys[0]).setOrigin(0.5, 0.95).setScale(2).setAlpha(0.8)), keys: keys, u: j * 0.5 }; });
  }
  function pillarTop(K, rock, art) { return K.iso(rock.gx + art.mid.a, rock.gy + art.mid.b).y - art.top * 2; }
  function tickCreatures(K, dt, time) {
    var S = K.S;
    // the goat, on its pillar; a small cloud drifts back and forth past it
    var g = S.goat, gr = L.goatRock, gp = K.iso(gr.gx + 0.45, gr.gy + 0.4), topY = pillarTop(K, gr, S.goatRockArt);
    g.img.setPosition(gp.x, topY + 2).setDepth(K.depth(gr.gx + 0.9, gr.gy + 0.8) + 2);
    if (g.bT > 0) { g.bT -= dt; g.img.setTexture(g.keys.butt[g.bT > 450 ? 0 : 1]); } else g.img.setTexture(g.keys.idle[Math.floor(time / 1300) % 2]);
    K.moveZone(g.zone, gp.x, topY - 14);
    var cx = gp.x + Math.sin(time * 0.00026) * 170, cy = topY - 40 + Math.sin(time * 0.0007) * 6;
    S.gcNear = Math.abs(cx - gp.x) < 46;
    if (S.gcT > 0) { S.gcT -= dt; S.gcloud.setAlpha(clamp(1 - (S.gcT > 3200 ? (4000 - S.gcT) / 800 : 1) + (S.gcT < 800 ? 1 - S.gcT / 800 : 0), 0, 1)); } else S.gcloud.setAlpha(0.95);
    S.gcloud.setPosition(cx, cy).setVisible(S.active);
    // the lizard: perched on one pillar; every so often glides across the canyon to the other
    var lz = S.liz, A = [L.lizA, S.lizAArt], B = [L.lizB, S.lizBArt], from = lz.at === 0 ? A : B, to = lz.at === 0 ? B : A;
    var pa = K.iso(from[0].gx + 0.45, from[0].gy + 0.4), pb = K.iso(to[0].gx + 0.45, to[0].gy + 0.4), ya = pillarTop(K, from[0], from[1]), yb = pillarTop(K, to[0], to[1]);
    if (lz.fly > 0) {
      lz.fly = Math.min(1, lz.fly + dt / 5200); var u = lz.fly, x = pa.x + (pb.x - pa.x) * u, y = ya + (yb - ya) * u - Math.sin(u * Math.PI) * 90;
      lz.img.setPosition(x, y).setTexture(lz.keys.glide[Math.floor(time / 160) % 2]).setFlipX(pb.x < pa.x).setDepth(K.DEPTH.glow - 40); K.moveZone(lz.zone, x, y - 10);
      if (lz.fly >= 1) { lz.fly = 0; lz.at = 1 - lz.at; lz.wait = 14000 + Math.random() * 10000; }
    } else {
      var here = lz.at === 0 ? A : B, ph = K.iso(here[0].gx + 0.45, here[0].gy + 0.4), yh = pillarTop(K, here[0], here[1]);
      lz.img.setPosition(ph.x, yh + 2).setTexture(lz.keys.perch[0]).setDepth(K.depth(here[0].gx + 0.9, here[0].gy + 0.8) + 2); K.moveZone(lz.zone, ph.x, yh - 8);
      lz.wait -= dt; if (lz.wait <= 0) lz.fly = 0.0001;
    }
    // the snail: crawls a little; rumbles now and then
    var sn = S.snail, sx = L.snailRock.gx + 0.7 + Math.sin(time * 0.00005) * 0.3;
    K.place(sn, sx, L.snailRock.gy + 0.25); sn.img.setTexture(sn.keys.walk[Math.floor(time / 700) % 2]);
    sn.rum -= dt; if (sn.rum <= 0) { sn.rum = 7000 + Math.random() * 6000; var sp = K.iso(sx, L.snailRock.gy); K.puff(sp.x + 6, sp.y - 26, 'rrrmmble', '#c8c8e0'); }
    // dust devils, when there is no storm
    var calm = S.storm < 0.2;
    S.devils.forEach(function (d, j) {
      d.u = (d.u + dt * 0.000018) % 1; var gx = 26 - d.u * 8 - j * 2, gy = 1.5 + d.u * 5 + j * 6 + Math.sin(d.u * 20) * 0.4, p = K.iso(gx, gy);
      d.img.setPosition(p.x, p.y).setDepth(K.depth(gx, gy) + 2).setTexture(d.keys[Math.floor(time / 110) % 3]).setVisible(S.active && calm).setAlpha(0.75 * clamp(Math.min(d.u, 1 - d.u) / 0.1, 0, 1));
    });
  }

  // ---------- weather: storms roll over every couple of minutes; rain; a far-off flash; Velmarrow's own little rain ----------
  var STORM_PERIOD = 150000;
  function buildWeather(K) {
    var S = K.S, MA = GW.MesaArt, sc = S.scene, B = K.BOUNDS;
    S.storm = 0; S.flash = 0; S.nextFlash = 4000;
    S.rainKeys = [0, 1, 2].map(function (f) { return K.tex('me-rain' + f, MA.rain(f, 170, 220).c); });
    S.clouds = [0, 1, 2].map(function (j) {
      var ck = K.tex('me-storm' + j, MA.cloud(20 + j, 200, true).c);
      return { img: K.reg(sc.add.image(0, 0, ck).setOrigin(0.5, 1).setScale(2).setDepth(K.DEPTH.glow - 20).setAlpha(0)), rain: K.reg(sc.add.image(0, 0, S.rainKeys[0]).setOrigin(0.5, 0).setScale(2).setDepth(K.DEPTH.glow - 21).setAlpha(0)), off: j / 3, y: B.y + 230 + j * 150 };
    });
  }
  function stormLevel(K, time) {
    var S = K.S; if (S.forceStorm != null) return S.forceStorm ? 1 : 0;
    var ph = (time % STORM_PERIOD) / STORM_PERIOD;
    return ph > 0.6 && ph < 0.9 ? Math.min(1, (ph - 0.6) / 0.05, (0.9 - ph) / 0.05) : 0;   // calm when you arrive; a storm rolls in after a minute and a half
  }
  function tickWeather(K, dt, time) {
    var S = K.S, B = K.BOUNDS, st = S.storm = stormLevel(K, time), fr = Math.floor(time / 90) % 3;
    S.clouds.forEach(function (c, j) {
      var u = ((time * 0.000016 + c.off) % 1), x = B.x + B.w + 300 - u * (B.w + 600);
      c.img.setPosition(x, c.y).setAlpha(0.9 * st).setVisible(S.active && st > 0.01);
      c.rain.setPosition(x, c.y - 10).setTexture(S.rainKeys[(fr + j) % 3]).setAlpha(0.7 * st).setVisible(S.active && st > 0.01);
    });
    // a far-off flash now and then (and a very small shake: the thunder)
    if (st > 0.6) { S.nextFlash -= dt; if (S.nextFlash <= 0) { S.nextFlash = 6000 + Math.random() * 6000; S.flash = 160; safe(function () { var cam = S.scene.cameras.main; if (cam.shake) cam.shake(220, 0.0016); }); } }
    if (S.flash > 0) S.flash -= dt;
    S.velRainImg.setTexture(S.velRain[fr]);
    // the grass bends with the wind, harder in a storm
    var gust = st > 0.3 ? 1 : (Math.sin(time * 0.0006) > 0.2 ? 1 : 0);
    S.grass.forEach(function (gr) { gr.img.setTexture(gr.k[gust && Math.floor((time + gr.ph) / (st > 0.3 ? 220 : 700)) % 2 ? 1 : 0]); });
  }
  function ambient(K) {
    var S = K.S;
    if (S.flash > 0) S.wash.setTint(0xffffff).setAlpha(0.28 * (S.flash / 160)).setBlendMode(K.BM('ADD'));
    else if (S.storm > 0.01) S.wash.setTint(0x3a4a70).setAlpha(0.22 * S.storm).setBlendMode(0);
    else S.wash.setAlpha(0);
  }

  // ---------- v31.1 beasts: the Ledge Wyrmling and the Dust Bunny ----------
  var WYRM_LINES = ['A tiny copper dragon, no bigger than a cat, asleep in the sun on the canyon rim. A Ledge Wyrmling. Its sides go in and out. Every so often a wisp of smoke comes out of its nose.', 'The Ledge Wyrmling opens one golden eye, looks at you, decides you are not the sun, and closes it again.'];
  function buildBeasts(K) {
    var S = K.S, MA = GW.MesaArt; if (!MA.wyrmling) return;
    var WY = MA.wyrmling(), wy = S.wyrm = K.creature('wyrm', { frames: WY.frames }, L.wyrm.gx, L.wyrm.gy); wy.zh = 18; wy.taps = 0; wy.awake = 0;
    wy.zone = K.zone('wyrmling', 0, 0, 50, 32, { label: 'Ledge Wyrmling', pri: 7, act: function (z) {
      K.sight('ledge-wyrmling'); wy.taps++;
      if (S.storm > 0.3) { K.zsay(z, 'The Ledge Wyrmling has its wing pulled over its head against the rain. A small, cross voice from under the wing: "mrrp."'); return; }
      if (wy.taps % 3 === 0) { wy.awake = 2600; wy.ring = 1; var p = K.iso(L.wyrm.gx, L.wyrm.gy); K.puff(p.x + 30, p.y - 44, 'o', '#e0e0ea'); K.zsay(z, 'The Ledge Wyrmling lifts its head, takes a deep breath, and puffs out a perfect smoke ring. It drifts up over the canyon, wobbling. The wyrmling watches it go, extremely proud, then goes back to sleep.'); K.egg('wyrmling-smoke-ring'); }
      else { wy.awake = 2200; wy.ring = 0; K.zsay(z, WYRM_LINES[(wy.taps - 1) % WYRM_LINES.length]); }
    } });
    K.place(wy, L.wyrm.gx, L.wyrm.gy);
    var DB = MA.dustBunny(), db = S.bunny = K.creature('bunny', { frames: DB.frames }, 24, 3); db.zh = 16;
    db.zone = K.zone('dustbunny', 0, 0, 34, 30, { label: 'A puff of dust?', pri: 7, act: function (z) { K.sight('dust-bunny'); K.zsay(z, 'A little puff of red dust, rolling along behind the dust devil. It stops. It has ears. It is a Dust Bunny, and it is made entirely of mesa. It sneezes, and is briefly two Dust Bunnies.'); } });
  }
  function tickBeasts(K, dt, time) {
    var S = K.S, wy = S.wyrm, db = S.bunny; if (!wy) return;
    if (wy.awake > 0) wy.awake -= dt;
    var tex = S.storm > 0.3 ? wy.keys.tuck[0] : wy.awake > 0 ? (wy.ring && wy.awake < 1800 ? wy.keys.ring[0] : wy.keys.awake[0]) : wy.keys.nap[Math.floor(time / 1100) % 2];
    wy.img.setTexture(tex);
    // the dust bunny follows the first dust devil, a little behind it; hidden in a storm (like the devils)
    var d = S.devils && S.devils[0], calm = S.storm < 0.2;
    if (d) { var u = Math.max(0, d.u - 0.03), gx = 26 - u * 8, gy = 1.5 + u * 5 + Math.sin(u * 20) * 0.4 + 0.5; K.place(db, gx, gy); db.img.setTexture(db.keys.roll[Math.floor(time / 120) % 3]).setAlpha(d.img.alpha).setVisible(S.active && calm); db.zone.off = !calm || d.img.alpha < 0.4; }
  }

  // ---------- tick, list ----------
  function tickStation(K, dt, time) {                // v33.2: the wheel turns while a car is moving; the spare car sways (harder in the storm)
    var S = K.S; if (!S.wheel) return;
    if (S.spin > 0) S.spin -= dt;
    S.wheel.setTexture(S.wheelKeys[Math.floor(time / (S.spin > 0 ? 70 : 900)) % 4]).setVisible(S.active);
    var sway = (0.04 + 0.12 * (S.storm || 0)) * Math.sin(time * (0.0018 + 0.002 * (S.storm || 0)));
    if (S.car.setRotation) S.car.setRotation(sway); S.car.setVisible(S.active);
  }
  function tick(K, dt, time) {
    var S = K.S, nk = K.sstep(0.35, 0.8, S.night);
    tickWeather(K, dt, time);
    tickSabra(K, dt, time); K.tickPim(dt, time); K.tickTibbs(dt, time); tickHerd(K, dt, time); tickEcho(K, dt, time); tickCreatures(K, dt, time); tickBeasts(K, dt, time); tickStation(K, dt, time);
    S.kettleImg.setTexture(S.kettle[Math.floor(time / 150) % 3]);
    S.kettleGlow.setAlpha((0.25 + 0.1 * Math.sin(time * 0.01)) * Math.max(0.3, nk)); S.kettlePool.setAlpha(0.6 * nk);
    S.caravanGlow.setAlpha(!sabraOut(S.t) ? 0.3 + 0.6 * nk : 0.12 * nk);
    S.steam -= dt; if (S.steam <= 0) { S.steam = 2400; var kp = K.iso(L.kettle.gx, L.kettle.gy); K.puff(kp.x + 8, kp.y - 40, '~', '#f0f0f8'); }
  }
  function clear(K) { var S = K.S; S.archN = 0; if (S.wyrm) S.wyrm.taps = 0; S.echoN = 0; if (S.sabra) S.sabra.taps = 0; }
  function list(K) {
    var S = K.S, out = [];
    if (S.sabra) out.push({ id: 'sabra', name: 'Auntie Sabra Vell', role: 'Keeper of Kettle Rock Waystation', activity: S.sabra.act });
    if (S.pim && K.pimHere()) out.push({ id: 'pim', name: 'Pim Everything', role: 'Peddler of everything', activity: S.pim.act });
    ECHO.forEach(function (m) { if (m.a) out.push({ id: m.id, name: m.name, role: 'The Echo Gang (bandits, on the canyon floor)', activity: m.a.act }); });
    var tr = RT.tibbs('Mesa', S.t); if (tr) out.push({ id: 'tibbs', name: 'Tibbs', role: 'Postal rider of the West Road', activity: tr.dir > 0 ? 'Riding east with the Velmarrow post' : 'Riding west to Velmarrow with the Griffinwood post' });
    if (herdHere(K)) out.push({ id: '', name: 'The wild herd', role: 'Five horses, no names', activity: win(S.t, 0.70, 0.80) ? 'Drinking at the rain pool' : 'Grazing the mesa grass' });
    return out;
  }
})();
