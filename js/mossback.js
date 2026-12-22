/* Griffinwood Village - js/mossback.js  (v37)  The Road North, Day 1: Mossback Rise
 * Pine foothills north of Applecross Hill: a dusty road climbing through pines and mossy boulders, a stream with a little bridge,
 * Larch Lake (mirror reflections, the star's trail showing in the water at night, frozen in winter), the Bramblecoat Lodge, Ferris
 * Pike's fishing hut and jetty, a wooded island, and the far peak on the north horizon with a warm glow high on it.
 * Ways in and out: the north stile on Applecross Hill (js/orchard.js -> GW.RoadTrip 'Orchard' adapter), back down to the orchard
 *   (south end), the signpost home, and (north end) the way on to Bellmeadow, not open yet (the goats are negotiating).
 * People: Hazel Bramblecoat (bear folk; lodge kitchen, porch at dusk 0.70-0.80), Orvald Bramblecoat (bear folk; woodpile 0.30-0.60,
 *   skating his figure eight in winter 0.60-0.66), Tumble (bear cub; chasing the Hat Goats 0.30-0.70, skating in winter), Ferris Pike
 *   (the fisher; jetty 0.22-0.32 and 0.66-0.78; ice-fishing in winter), Tibbs (evening post 0.82-0.90, RT.TIBBS.Mossback), Pim
 *   Everything (on his Mossback day, RT.pimMap). The Mossback (lake creature) surfaces now and then; in winter it sleeps under the ice.
 * Eggs: hat-goats, mossback-boulder, skate-figure, star-rock (+ three in the rooms, js/interior-north.js).
 * Clues (GW.StarMystery): reflection, glowing-moss, warm-letters. Creatures (Bestiary 'north'): mossback, mirror-trout, cone-hopper.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 30, ROWS = 22;
  var LAKE = { cx: 21.0, cy: 7.0, rx: 5.6, ry: 4.6 }, ISLE = { cx: 22.6, cy: 6.2, r: 1.15 };
  var JETTY = [14.6, 7.7, 17.6, 8.3];
  var STREAM = [[18.4, 11.2], [17.0, 14.0], [14.6, 17.4], [12.0, 19.4], [9.0, 21.9]];
  var ROAD = [[13.4, 21.9], [12.6, 20.2], [12.55, 17.7], [10.9, 16.0], [11.2, 13.4], [12.4, 11.0], [12.0, 8.2], [10.4, 5.4], [8.8, 2.8], [7.6, 0.4]];
  var BR = { gx: 12.05, gy: 17.9, L: 2.2, W: 1.0 };                    // the little bridge over the stream (axis b, along the road)
  var L = {
    lodge: { gx: 3.2, gy: 10.0 }, hut: { gx: 13.5, gy: 9.4 }, woodpile: [8.2, 13.6], stile: [13.3, 21.4], sign: [16.2, 20.4], north: [8.4, 0.9],
    boat: { gx: 17.2, gy: 8.6 }, peak: { gx: 0, gy: -4 },
    lanterns: [[7.4, 13.8], [3.6, 13.8], [13.2, 11.0], [14.4, 7.6], [11.0, 16.4]],
    boulders: [[5.6, 18.0, 1], [8.0, 6.4, 2], [16.4, 16.4, 3], [24.8, 14.0, 0], [2.4, 4.2, 4], [27.0, 18.6, 2], [9.8, 19.6, 1]],
    goatRock: [24.6, 14.2], goatLoop: [[24.2, 15.0], [19.6, 17.0], [16.0, 19.6], [20.4, 19.8], [26.0, 17.0]],
    tumble: [[9.0, 14.6], [12.0, 15.0], [11.4, 17.4], [8.6, 17.0], [10.2, 12.0]],
    hazelPorch: [5.4, 13.9], orvaldPile: [7.6, 14.0], jettyEnd: [17.3, 8.0], ice: [[18.0, 8.6], [20.6, 10.0], [23.6, 9.6], [24.8, 7.4], [21.0, 4.0], [18.4, 5.6]],
    hopperSpots: [[6.6, 16.6], [15.4, 13.0], [4.0, 7.0]]
  };
  function lakeD(u, v) { var a = (u - LAKE.cx) / LAKE.rx, b = (v - LAKE.cy) / LAKE.ry; return a * a + b * b; }
  function onIsle(u, v) { return Math.hypot(u - ISLE.cx, v - ISLE.cy) < ISLE.r; }
  function onJetty(u, v) { return u > JETTY[0] && u < JETTY[2] && v > JETTY[1] && v < JETTY[3]; }
  function segD(px, py, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? clamp(((px - a[0]) * dx + (py - a[1]) * dy) / l2, 0, 1) : 0; return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); }
  function streamD(u, v) { var d = 9; for (var i = 1; i < STREAM.length; i++) d = Math.min(d, segD(u, v, STREAM[i - 1], STREAM[i])); return d; }
  function inLake(u, v) { return lakeD(u, v) < 1 && !onIsle(u, v) && !onJetty(u, v); }
  function inStream(u, v) { return streamD(u, v) < 0.42 && lakeD(u, v) >= 1; }
  function onDeck(gx, gy) { var a = gy - BR.gy, b = gx - BR.gx; return a > -0.05 && a < BR.L + 0.05 && b > 0.02 && b < BR.W - 0.02 ? { u: clamp(a, 0, BR.L) } : null; }
  function winter(K) { return K.season() === 'winter'; }
  function inWater(u, v, K) { if (inStream(u, v)) return true; return inLake(u, v) && !(K && winter(K)); }
  function lift(K, gx, gy) { var d = onDeck(gx, gy); if (d) return (5 + Math.round(5 * Math.sin(d.u / BR.L * Math.PI))) * 2; if (inStream(gx, gy)) return -6; return inLake(gx, gy) && !winter(K) ? -8 : 0; }
  function inHouse(gx, gy, pad) {
    pad = pad || 0;
    function ib(x, y, w, h) { return gx > x - pad && gx < x + w + pad && gy > y - pad && gy < y + h + pad; }
    return ib(L.lodge.gx, L.lodge.gy, 4.2, 3.0) || ib(L.hut.gx, L.hut.gy, 1.7, 1.4);
  }
  // schedules
  function hazelOut(t) { return win(t, 0.70, 0.80); }
  function orvaldOut(t) { return win(t, 0.30, 0.66); }
  function tumbleOut(t) { return win(t, 0.30, 0.70); }
  function ferrisOut(t) { return win(t, 0.22, 0.32) || win(t, 0.66, 0.78); }

  var MB = GW.Mossback = RT.kit({
    name: 'Mossback', OX: 102000, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'nm', amb: 'north', snow: 0.9, rumour: 'north-star',
    BOUNDS: { x: 102000 - 820, y: -560, w: 1980, h: 1560 },
    title: 'Mossback Rise', role: 'The Road North, Day 1', blurb: 'Pine woods, a still lake and a log lodge. The air smells of pine, and of something faintly singed.',
    start: { orchard: [13.4, 20.8], south: [13.4, 20.8], east: [13.4, 20.8], north: [8.6, 1.6] },
    tibbsSpan: [0, ROAD.length - 1], tibbsRole: 'the evening post north',
    tibbsAct: function (tr) { return tr && tr.dir < 0 ? 'Riding north with the evening post' : 'Riding back down to Griffinwood, bag empty'; },
    tibbsTap: function (K, z, tr) { clueTry('warm-letters'); return '"Evening, evening! The north round, new this month." Tibbs pats his post bag, and frowns. "Funny thing. Ever since I rode under that star\'s trail, this side of the bag\'s been warm. Toasty. The letters come out like fresh bread." He offers you one to feel. It is warm.'; },
    tints: { winter: 0xdce6f2, autumn: 0xffe0a8 },
    lift: lift, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: seasonSwap, clear: function () { },
    onEnter: function (K) {  if (GW.NorthUI) GW.NorthUI.show('Mossback'); }, onLeave: function () { if (GW.NorthUI) GW.NorthUI.hide('Mossback'); }
  });
  MB.layout = L; MB.inLake = inLake; MB.inHouse = inHouse; MB.onDeck = onDeck;
  MB.inWater = function (u, v) { return !onDeck(u, v) && inWater(u, v, MB._K); };
  function st() { var s = MB._state(); return s && s.t != null ? s.t : 0.4; }
  MB.hazelOut = function (t) { return hazelOut(t == null ? st() : t); };
  MB.orvaldOut = function (t) { return orvaldOut(t == null ? st() : t); };
  MB.ferrisOut = function (t) { return ferrisOut(t == null ? st() : t); };

  // ---------- ground: pine needles and moss, the dusty road, the lake (deep blue, reflections painted on top), the stream ----------
  function ground(K, u, v, px, py, hp) {
    var IA = K.IA, NA = GW.NorthArt, R = NA.RAMP, f = IA.fbm(u * 0.6 + 11, v * 0.6 + 3), c;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x1e3a28, 0x22422c, 0x1a3424][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x1e3a28, 0];
    if (onJetty(u, v)) { c = (Math.floor(u * 5) % 2) ? 0x8a6036 : 0x6e4828; if ((u * 5) % 1 < 0.1) c = 0x3a2414; return [c, 2]; }
    if (inLake(u, v)) {
      var d = lakeD(u, v);
      if (d > 0.9) return [(py + px) % 3 ? 0x5a6a5a : 0x6a7a64, 2];
      var ws = 2 + (f - 0.5) * 1.6 + (IA.h2(px, py) < 0.02 ? 2 : 0) - (d < 0.3 ? 0.6 : 0);
      return [R.lake[clamp(Math.round(ws), 0, 4)], 2];
    }
    if (inStream(u, v)) return [streamD(u, v) > 0.32 ? 0x6a6a5a : R.lake[2 + (IA.h2(px >> 1, py >> 1) < 0.2 ? 1 : 0)], 2];
    if (onIsle(u, v)) return [[0x3a5228, 0x4e6a32, 0x2e4622][(Math.floor(u * 3) + Math.floor(v * 3)) % 3], 0];
    var rd = K.segDist(u, v, ROAD);
    if (rd < 0.5) { c = [0xa8906a, 0x9a8260, 0xb49c74][(Math.floor(u * 4) * 3 + Math.floor(v * 4)) % 3]; if (IA.h2(px >> 1, py >> 1) < 0.05) c = 0x7a6a50; return [c, 1]; }
    if (rd < 0.62) return [0x6a6040, 1];
    c = f > 0.62 ? [0x4e6a32, 0x5a7a3a][(px + py) & 1] : f < 0.32 ? [0x5a4a30, 0x6a5636][(px >> 1) & 1] : [0x3a5228, 0x445e2e, 0x3e5629][(Math.floor(u * 3) * 5 + Math.floor(v * 3) * 3) % 3];
    if (IA.h2(px, py) < 0.012) c = 0xc8a040;                                   // a fallen larch needle catching the light
    return [c, 0];
  }

  // ---------- build ----------
  function build(K) {
    var S = K.S, NA = GW.NorthArt, VA = GW.VelArt, sc = S.scene, i;
    S.L = L;
    // the far peak (behind everything) and its glow, and the star trail
    var PK = NA.peak(); S.peak = K.putAt('peak', PK, K.OX + 230, 30, -1060);        // v46.2: over the end of the road, not off to its left
    var gp = { x: S.peak.x + PK.glow.x * 2, y: S.peak.y + PK.glow.y * 2 }; S.peakGlow = K.glow(gp.x, gp.y, 90, 70, '255,200,110');
    S.trail = K.reg(sc.add.image(gp.x - 700, gp.y - 216, K.tex('nm-trail', NA.trail().c)).setOrigin(0, 0).setScale(2).setDepth(-1055));
    K.zone('peak', gp.x, gp.y + 40, 220, 140, { label: 'The far peak', pri: 1, act: function (z) { K.zsay(z, (S.night > 0.4 || S.dusk > 0.3) ? 'The great peak on the northern horizon, and high on its side, a soft warm glow, like a lantern left on in a window. That is where the star went. Everyone says so. Nobody knows why it is still glowing.' : 'The great peak on the northern horizon, white with snow. Somewhere inside it, they say, is a whole hold full of dwarves. Grumpy ones. Kind ones. Grumpy-kind.'); } });
    // the lake: reflections of the peak (in the water), the trail's reflection at night, the ice in winter
    var lb = { x0: LAKE.cx - LAKE.rx, y0: LAKE.cy - LAKE.ry, x1: LAKE.cx + LAKE.rx, y1: LAKE.cy + LAKE.ry };
    var p0 = K.iso(lb.x0, lb.y1), p1 = K.iso(lb.x1, lb.y0), p2 = K.iso(lb.x0, lb.y0), p3 = K.iso(lb.x1, lb.y1);
    var X0 = Math.floor(p0.x), X1 = Math.ceil(p1.x), Y0 = Math.floor(p2.y), Y1 = Math.ceil(p3.y), W = Math.ceil((X1 - X0) / 2), H = Math.ceil((Y1 - Y0) / 2);
    function lakePx(paint) {
      var o = K.IA.cnv(W, H), g = o.g;
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var sx = X0 + x * 2 - K.OX, sy = Y0 + y * 2, gx = (sx / 32 + sy / 16) / 2, gy = (sy / 16 - sx / 32) / 2;
        if (!inLake(gx, gy) || lakeD(gx, gy) > 0.9) continue;
        var col = paint(gx, gy, x, y); if (col == null) continue;
        g.fillStyle = typeof col === 'string' ? col : '#' + ('000000' + col.toString(16)).slice(-6); g.fillRect(x, y, 1, 1);
      }
      return o.c;
    }
    S.refl = K.reg(sc.add.image(X0, Y0, K.tex('nm-refl', lakePx(function (gx, gy, x, y) {
      var k = (gy - (LAKE.cy - LAKE.ry)) / (LAKE.ry * 2);                // the peak, upside down and a little wobbly
      if (k < 0.55 && Math.abs(gx - LAKE.cx + (gy - LAKE.cy) * 0.2) < 3.2 * (0.55 - k) / 0.55) return (y % 3) ? 'rgba(220,230,240,0.22)' : null;
      if ((x + y * 3) % 17 === 0) return 'rgba(255,255,255,0.18)';
      return null;
    }))).setOrigin(0, 0).setScale(2).setDepth(-1000));
    S.trailRefl = K.reg(sc.add.image(X0, Y0, K.tex('nm-trailrefl', lakePx(function (gx, gy, x, y) {
      var d = Math.abs((gy - LAKE.cy) + (gx - LAKE.cx) * 0.35 - 0.2); return d < 0.18 && y % 2 === 0 ? 'rgba(255,220,130,0.75)' : d < 0.4 && (x + y) % 3 === 0 ? 'rgba(255,220,130,0.3)' : null;
    }))).setOrigin(0, 0).setScale(2).setDepth(-999));
    S.ice = K.reg(sc.add.image(X0, Y0, K.tex('nm-ice', lakePx(function (gx, gy, x, y) {
      var h = K.IA.h2(x >> 2, y >> 2); if (Math.abs(gx - 18.2) < 0.25 && Math.abs(gy - 8.4) < 0.25) return '#1e3444';                // the ice-fishing hole
      return h < 0.08 ? '#f2f6fa' : (x * 3 + y) % 29 === 0 ? '#9ab4c8' : h > 0.8 ? '#cfdce8' : '#dfe8f0';
    }))).setOrigin(0, 0).setScale(2).setDepth(-998));
    var lc = K.iso(LAKE.cx - 1, LAKE.cy + 1.5);
    K.zone('lake', lc.x, lc.y, 260, 100, { label: 'Larch Lake', pri: 1, act: function (z) {
      if (winter(K)) { K.zsay(z, 'Larch Lake, frozen solid and swept clear for skating. Under the ice, far out, a big dark round shape lies perfectly still, and a few bubbles rise and stop. Something is having a very long nap.'); return; }
      if (S.night > 0.4 || S.dusk > 0.4) { K.zsay(z, 'Larch Lake at night, still as glass. The sky is clear now, every star in its place... but in the water, a long golden streak still shines, pointing at the mountain. The lake remembers what it saw.'); clueTry('reflection'); return; }
      K.zsay(z, ['Larch Lake: so still that the peaks stand upside down in it. A duck paddles across and the mountains wobble, then settle.', 'The water is so clear you can see the stones on the bottom, and a trout looking up at you, unimpressed.'][(S.lakeN = ((S.lakeN || 0) + 1)) % 2]);
    } });
    // the island, the jetty's boat, the fishing hut
    [[22.2, 5.4, 1, 'larch'], [23.1, 6.2, 0, ''], [21.9, 6.6, 0, 'larch']].forEach(function (tp, j) { S.trees = S.trees || []; var im = K.put('isle-tree' + j, NA.pine(j + 2, tp[2], tp[3] || undefined), tp[0], tp[1]); S.trees.push({ img: im, seed: j + 2, size: tp[2], kind: tp[3] }); });
    S.boat = K.put('rowboat', NA.rowboat(), L.boat.gx, L.boat.gy, K.depth(L.boat.gx, L.boat.gy) - 2); S.boatY = S.boat.y;
    var HT = NA.hut(); K.put('hut', HT, L.hut.gx, L.hut.gy, K.depth(L.hut.gx + HT.A / 2, L.hut.gy + HT.B / 2));
    var hd = K.iso(L.hut.gx + HT.door.a, L.hut.gy + HT.door.b);
    K.zone('door-fishhut', hd.x, hd.y - 24, 40, 46, { label: 'Ferris\'s fishing hut · tap to go in', pri: 5, act: function (z) { K.goIn('north-fishhut', z, 'The fishing hut. A sign: "GONE FISHING. (OR IN. KNOCK.)"'); } });
    // the lodge, its woodpile, its chimney smoke
    var LG = NA.lodge(); K.put('lodge', LG, L.lodge.gx, L.lodge.gy, K.depth(L.lodge.gx + LG.A / 2, L.lodge.gy + LG.B / 2));
    var ld = K.iso(L.lodge.gx + LG.door.a, L.lodge.gy + LG.door.b);
    K.zone('door-lodge', ld.x, ld.y - 30, 50, 56, { label: 'The Bramblecoat Lodge · tap to go in', pri: 5, act: function (z) { K.goIn('north-lodge', z, 'The lodge door. Warm air, woodsmoke, and the smell of pancakes.'); } });
    var chp = K.iso(L.lodge.gx + LG.chim.a, L.lodge.gy + LG.chim.b); var puff = K.IA.cnv(12, 12); (function (g) { g.fillStyle = '#dcdce4'; g.beginPath(); g.arc(6, 6, 5.5, 0, Math.PI * 2); g.fill(); })(puff.g);
    var pk = K.tex('nm-puff', puff.c); S.smoke = []; for (i = 0; i < 4; i++) S.smoke.push(K.reg(sc.add.image(chp.x, chp.y - LG.chim.z * 2, pk).setScale(1 + i * 0.4).setDepth(K.depth(L.lodge.gx + 4, L.lodge.gy + 3) + 20)));
    S.chim = { x: chp.x, y: chp.y - LG.chim.z * 2 };
    K.put('woodpile', NA.woodpile(), L.woodpile[0], L.woodpile[1]);
    // the little bridge, the stile home, the signpost, the way north
    K.put('bridge', VA.bridge('stone', BR.L, 'b', BR.W), BR.gx, BR.gy, K.depth(BR.gx + BR.W, BR.gy + BR.L) + 2);
    K.put('stile', NA.stile(), L.stile[0] - 0.75, L.stile[1] - 0.4, K.depth(L.stile[0], L.stile[1]) + 1);
    var sp = K.iso(L.stile[0], L.stile[1]);
    K.zone('orchard', sp.x, sp.y - 30, 80, 60, { label: 'Over the stile, down to Applecross Hill', pri: 5, act: function (z) { K.zsay(z, 'Back over the stile and down the cart track to the orchard. The windmill waves.'); RT.hopTo('Mossback', 'Orchard', 'Mossback>Orchard', 'north'); } });
    K.put('signpost', NA.signpost(3), L.sign[0], L.sign[1]);
    var sgp = K.iso(L.sign[0], L.sign[1]);
    K.zone('signpost', sgp.x, sgp.y - 50, 60, 80, { label: 'Signpost · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, 'The signpost: "THE HOLD, 3 days. (Up.)" "APPLECROSS HILL, a stroll. (Down.)" "GRIFFINWOOD, home. (Also down.)" You take the home arm.'); K.home(); } });
    K.put('northsign', NA.signpost(1), L.north[0], L.north[1]);
    var np = K.iso(L.north[0], L.north[1]);
    K.zone('north', np.x, np.y - 50, 70, 80, { label: 'The road on north, to Bellmeadow', pri: 4, act: function (z) { K.zsay(z, 'The road climbs on through the last of the pines. A sign: "BELLMEADOW, 1 day. ROAD OPEN. (THE GOATS LOST THE NEGOTIATION.)"'); RT.hopTo('Mossback', 'Bellmeadow', 'Mossback>Bellmeadow', 'south'); } });
    // pines and boulders everywhere else (deterministic)
    S.trees = S.trees || [];
    for (i = 0; i < 90; i++) {
      var gx = K.IA.h2(i, 501) * (COLS + 2) - 1, gy = K.IA.h2(i, 503) * (ROWS + 2) - 1;
      if (K.segDist(gx, gy, ROAD) < 1.3 || lakeD(gx, gy) < 1.25 || streamD(gx, gy) < 0.9 || inHouse(gx, gy, 0.9) || Math.hypot(gx - L.woodpile[0], gy - L.woodpile[1]) < 1.2 || Math.hypot(gx - L.sign[0], gy - L.sign[1]) < 1.5) continue;
      var size = i % 3, kind = (i % 5 === 0) ? 'larch' : '';
      var im2 = K.put('pine' + (i % 6) + size + kind, NA.pine(i, size, kind || undefined), gx, gy);
      S.trees.push({ img: im2, seed: i, size: size, kind: kind });
    }
    L.boulders.forEach(function (bp, j) { K.put('boulder' + bp[2], NA.boulder(bp[2]), bp[0], bp[1]); });
    // lanterns (lit at dusk)
    S.lampGlows = L.lanterns.map(function (lp) { K.put('lantern', NA.lantern(), lp[0], lp[1]); var g = K.iso(lp[0], lp[1]); return K.glow(g.x, g.y - 82, 60, 60, '255,210,130'); });
    // the Mossback (surfaces now and then; under the ice in winter), its bubbles
    var MS = NA.mossback(); S.mossback = K.creature('mossback', MS, 20.0, 8.4); S.mossN = 0;
    S.bubKeys = [0, 1, 2].map(function (f) { return K.tex('nm-bub' + f, NA.bubbles(f).c); }); S.bub = K.reg(sc.add.image(0, 0, S.bubKeys[0]).setOrigin(0.5, 1).setScale(2));
    S.mossZone = K.zone('mossback', 0, 0, 120, 50, { label: 'A mossy boulder in the lake', pri: 7, act: function (z) {
      if (winter(K)) { K.zsay(z, 'Under the ice, the big round shape. A slow stream of bubbles rises, pauses, and rises again. It is snoring. Very politely.'); K.sight('mossback'); return; }
      if (!S.mossUp) { K.zsay(z, 'Just ripples where the mossy boulder was a moment ago. Boulders do not usually go anywhere. Keep watching.'); return; }
      S.mossN++; K.sight('mossback');
      if (S.mossN % 3 === 0) { K.zsay(z, 'You tap the "boulder" in the lake a third time. A great kind eye opens on the side of it, looks at you, and blinks. Slowly. Then the boulder sinks, very politely, with hardly a ripple.'); K.egg('mossback-boulder'); S.mossUp = false; S.mossT = 0; return; }
      K.zsay(z, ['A mossy boulder out in the lake... with a head. The Mossback lifts its long gentle neck, looks at the mountains, and puts it down again. On the side facing the peak, its moss is glowing, faintly, like embers.', 'The Mossback drifts, back up like a little green island. A duck is sitting on it. The glowing side of its moss is warm when the duck sits there; the duck clearly knows.'][S.mossN % 2]);
      clueTry('glowing-moss');
    } });
    // the trout, the cone hoppers
    var TR = NA.trout(); S.trout = K.creature('trout', TR, 19, 9); S.troutT = 0;
    S.troutZone = K.zone('trout', 0, 0, 40, 30, { label: 'A splash', pri: 7, act: function (z) { K.sight('mirror-trout'); K.zsay(z, 'A trout leaps, and for a moment its scales are not silver at all: they show the sky, clouds and all, as if it had a little window in its side. Mirror Trout. They are very hard to catch. They see you coming. Literally.'); } });
    var HP = NA.hopper(); S.hoppers = L.hopperSpots.map(function (hp, j) { var h = K.creature('hopper' + j, HP, hp[0], hp[1]); h.hp = hp; h.ph = j * 1700; return h; });
    S.hopZone = K.zone('hoppers', 0, 0, 34, 30, { label: 'A pinecone', pri: 7, act: function (z) { S.hopNow = 900; K.sight('cone-hopper'); K.zsay(z, 'You reach for a pinecone and it hops. It has legs. It has eyes. It is a frog that looks exactly like a pinecone, until it does not. Cone Hoppers. They think it is hilarious.'); } });
    // the Hat Goats (three, each in a stolen hat) and their boulder
    var GT = NA.goat(); S.goats = [0, 1, 2].map(function (j) { var g = K.creature('goat' + j, GT, L.goatLoop[j][0], L.goatLoop[j][1]); g.leg = j; g.wait = 1000 + j * 900; g.hat = j; return g; });
    S.goatZone = K.zone('goats', 0, 0, 70, 44, { label: 'Goats', pri: 6, act: function (z) {
      var onRock = S.goatsHome;
      if (onRock) { K.zsay(z, 'There they are: the Hat Goats, all three, up on their boulder, wearing a guard\'s helmet, Pim\'s best pot, Hazel\'s straw hat and, somehow, a little purple sun hat that looks very like the Duchess\'s. They look at you. They do not give anything back.'); K.egg('hat-goats'); return; }
      K.zsay(z, ['Three goats trot past in a neat line, each wearing a hat that is very obviously not theirs. One is chewing the brim.', 'A goat stops, looks at your head, sees you have no hat, and moves on, disappointed.'][(S.goatN = ((S.goatN || 0) + 1)) % 2]);
    } });
    buildPeople(K);
    seasonSwap(K, K.season());
  }
  function clueTry(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }
  function seasonSwap(K, s) {
    var S = K.S, NA = GW.NorthArt; if (!S.trees) return;
    S.trees.forEach(function (t) {
      var kind = s === 'winter' ? 'snow' : (t.kind === 'larch' && s === 'autumn') ? 'larchgold' : (t.kind || undefined);
      var art = NA.pine(t.seed, t.size, kind); t.img.setTexture(K.tex('nm-pv' + (t.seed % 6) + t.size + (kind || ''), art.c));
    });
  }

  // ---------- people ----------
  var LOOKS = {
    hazel: { id: 'hazel', style: 'toque', hat: 0xc85a3a, coat: 0xa85a3a, skin: 0x8a5a32, hair: 0x6a4226, accent: 0xf0e0b0, sleeve: 0xa85a3a, pants: 0x5a3a2a, shoe: 0x3a2414, animal: 'bear', fur2: 0x5a3a20, muzzle: 0xc8a070 },
    orvald: { id: 'orvald', style: 'cap', hat: 0x3a5a3a, coat: 0x5a3a2a, skin: 0x7a4e2a, hair: 0x5a3a20, accent: 0xc83a3a, sleeve: 0xc83a3a, pants: 0x3a3a4a, shoe: 0x2a1a10, animal: 'bear', fur2: 0x4a3018, muzzle: 0xb89060 },
    tumble: { id: 'tumble', style: 'knit', hat: 0xe0bc54, coat: 0x4a6a9a, skin: 0x9a6a3a, hair: 0x7a5030, accent: 0xe0bc54, sleeve: 0x4a6a9a, pants: 0x3a3a4a, shoe: 0x3a2414, animal: 'bear', fur2: 0x6a4428, muzzle: 0xd8b080 },
    ferris: { id: 'ferris', style: 'souwester', hat: 0x3a5a6a, coat: 0x4a6a5a, skin: 0xd8a888, hair: 0x9a9aa0, accent: 0xc8a040, sleeve: 0x4a6a5a, pants: 0x3a3a3a, shoe: 0x2a2a2a }
  };
  MB.LOOKS = LOOKS;                                  // v46.2: the rooms (js/interior-north.js) draw them from these too
  var NAMES = { hazel: 'Hazel Bramblecoat', orvald: 'Orvald Bramblecoat', tumble: 'Tumble Bramblecoat', ferris: 'Ferris Pike' };
  var ROLE = { hazel: 'Keeper of the Bramblecoat Lodge (bear folk)', orvald: 'Woodcutter of the Lodge (bear folk)', tumble: 'Bear cub, collector of star rocks', ferris: 'The fisher of Larch Lake' };
  var LINES = {
    hazel: ['"Come in, come in, you\'re skin and bone! Hazel Bramblecoat. Pancakes are on. They are always on."', '"The star? Oh, I saw it. Lit up the whole valley like a lamp. I said to Orvald, I said: that\'s going to be in the papers. There aren\'t any papers. Still."'],
    orvald: ['"Hm." Orvald Bramblecoat splits a log, very slowly, very carefully, into two exactly equal halves. "Hm," he says again, approvingly.', '"Star went over. Hm. Warm night. Hm. Good for wood."'],
    tumble: ['"I\'m Tumble! I collect STAR ROCKS. This one\'s a star rock. And this one. They\'re all star rocks, really, if you believe in them."', '"The goats stole my hat AND my other hat. I\'m going to get them. Tomorrow. Probably."'],
    ferris: ['"Ferris Pike. Fisher. Fish caught this year: none. Stars seen: one."', '"I saw it in the water first, see. In the lake. Before I looked up. Which is backwards, I know. Water knows things before the sky does, round here."']
  };
  function buildPeople(K) {
    var S = K.S; S.who = {};
    Object.keys(LOOKS).forEach(function (id) {
      var nm = NAMES[id], a = K.walker(id, LOOKS[id], nm); a.nm = nm; a.alpha = 0; a.lnc = { n: 0 }; S.who[id] = a;
      a.tap = function (z) {
        a.talk = 3200;
        if (id === 'ferris') { K.zsay(z, K.cyc(LINES.ferris, a.lnc)); clueTry('reflection'); K.info(id, nm, ROLE[id], a.act); return; }
        if (id === 'tumble' && !(S.rockGiven)) { S.rockGiven = true; K.zsay(z, 'Tumble runs up, very serious, and presses something into your hand. "That\'s a STAR ROCK. It fell off the star. I found it. You can have it." It is a pebble. It is a very nice pebble. He is extremely proud.'); K.egg('star-rock'); K.info(id, nm, ROLE[id], a.act); return; }
        if (id === 'orvald' && a.skating) { K.zsay(z, 'Out on the ice, Orvald Bramblecoat skates. Very slowly. Very carefully. A perfect figure eight, then another exactly on top of it. Hazel watches from the shore with her paws over her mouth. "Hm," says Orvald, pleased.'); K.egg('skate-figure'); K.info(id, nm, ROLE[id], a.act); return; }
        K.zsay(z, K.cyc(LINES[id], a.lnc)); K.info(id, nm, ROLE[id], a.act);
      };
    });
    // the Peddler, every fourth day (RT.pimMap), and Tibbs with the evening post (RT.TIBBS.Mossback)
    K.makePim({
      stops: [{ s: 2.2, at: null, act: 'Trying to sell a goat a hat (the goat already has a hat)', anim: 'wave', face: 'up' },
        { s: 3.4, at: [6.8, 14.8], act: 'Showing Hazel Bramblecoat a slightly used pancake pan (she is not buying)', anim: 'wave', face: 'left' },
        { s: 6.2, at: null, act: 'Looking up at the glow on the peak, and pricing it', anim: 'idle', face: 'up' },
        { s: 4.4, at: null, act: 'Selling the stream a bucket', anim: 'idle', face: 'down' }],
      camp: { s: 6.6, via: [[10.2, 6.8]], at: [9.4, 6.6], act: 'Camping under the pines, the rowing boat turned up as a roof', anim: 'sit' },
      campWin: [0.84, 0.25], campWalk: 'Heading up into the pines to camp',
      shop: ['"Pim Everything! Today in the mountains: a piece of the falling star! Twelve rupees. It is a pebble. But it is a very confident pebble."', '"Mountain air, in a jar! Fresh from the top! I have not been to the top. Nobody has. The goats will not allow it."', '"A spare echo, for the cliffs! Gently used. Mostly says \'hello\'."'],
      lines: ['"The dwarves up there? Never met one. They buy nothing. They make everything. Bad for business, very good for chairs."', '"Hazel gave me pancakes and an IOU for the pancakes. I think that is my job."', '"The glow on the mountain started the night the star fell. I have a theory. My theory costs four rupees."'],
      iou: '"The mountain air? Sold! Twelve rupees. No rupees? An IOU will do." He writes it on a pine needle, very small. The note says: "I.O.U. 12 RUPEES. (THE AIR IS REAL. PROBABLY.) - P. EVERYTHING"'
    });
    S.pim.o.stops.forEach(function (sp) { if (!sp.at) { var r = K.roadAt(sp.s); sp.at = [r[0], r[1]]; } });
    K.makeTibbs(['"Post! Evening post, north! The last stop, then pancakes. The pony knows. The pony is faster on the way to pancakes."', '"Letters for the hold, too. Nobody signs for them. I leave them on a rock and in the morning they are gone, and there is a nail on the rock. A very good nail."', '"Cold up here! The pony has a winter coat. I have a winter scarf. We are both very proud."']);
  }
  function pathPos(pts, k) {
    var lens = [], tot = 0, i; for (i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(d); tot += d; }
    var want = clamp(k, 0, 1) * tot; for (i = 0; i < lens.length; i++) { if (want <= lens[i] || i === lens.length - 1) { var f = lens[i] ? clamp(want / lens[i], 0, 1) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]]; } want -= lens[i]; }
    return [pts[pts.length - 1][0], pts[pts.length - 1][1], 0, 0];
  }
  MB._pathPos = pathPos;
  function fadeTo(a, on, dt) { a.alpha = clamp(a.alpha + (on ? dt : -dt) / 700, 0, 1); }
  function tickPeople(K, dt, time) {
    var S = K.S, t = S.t, w = winter(K);
    var h = S.who.hazel; fadeTo(h, hazelOut(t), dt); if (h.talk > 0) h.talk -= dt; h.x = L.hazelPorch[0]; h.y = L.hazelPorch[1]; h.face = 'down'; h.anim = h.talk > 0 ? 'wave' : 'idle'; h.act = 'On the lodge porch at dusk, calling everyone in for supper'; K.drawWalker(h, time);
    var o = S.who.orvald, oOn = orvaldOut(t); fadeTo(o, oOn, dt); if (o.talk > 0) o.talk -= dt;
    o.skating = w && win(t, 0.60, 0.66);
    if (o.skating) { var ka = ((tm(t) - 0.60) / 0.06) * Math.PI * 4, ex = 20.6 + Math.sin(ka) * 1.6, ey = 8.0 + Math.sin(ka * 2) * 0.9; o.x = ex; o.y = ey; o.face = K.faceOf(Math.cos(ka), Math.cos(ka * 2)); o.anim = 'walk'; o.act = 'Skating a perfect figure eight on the frozen lake, very slowly'; }
    else { o.x = L.orvaldPile[0]; o.y = L.orvaldPile[1]; o.face = 'up'; o.anim = o.talk > 0 ? 'wave' : (Math.floor(time / 1600) % 2 ? 'reach' : 'idle'); o.act = 'Splitting wood at the woodpile, very slowly, very carefully'; }
    K.drawWalker(o, time);
    var tb = S.who.tumble, tOn = tumbleOut(t); fadeTo(tb, tOn, dt); if (tb.talk > 0) tb.talk -= dt;
    var route = w ? L.ice : L.tumble, kk = ((tm(t) - 0.30) / 0.40 * 4) % 1, pp = pathPos(route.concat([route[0]]), kk);
    tb.x = pp[0]; tb.y = pp[1]; tb.face = K.faceOf(pp[2], pp[3]); tb.anim = tb.talk > 0 ? 'wave' : 'walk'; tb.act = w ? 'Skating round and round the frozen lake, very fast, mostly upright' : 'Chasing the Hat Goats (and collecting star rocks on the way)'; K.drawWalker(tb, time);
    var f = S.who.ferris, fOn = ferrisOut(t); fadeTo(f, fOn, dt); if (f.talk > 0) f.talk -= dt;
    if (w) { f.x = 18.6; f.y = 8.7; f.act = 'Ice-fishing at his hole in the lake, on a little chair'; f.anim = f.talk > 0 ? 'wave' : 'sit'; }
    else { f.x = L.jettyEnd[0]; f.y = L.jettyEnd[1]; f.act = 'Fishing off the end of the jetty (fish caught this year: none)'; f.anim = f.talk > 0 ? 'wave' : 'reach'; }
    f.face = 'right'; K.drawWalker(f, time);
  }

  // ---------- world ----------
  function tickWorld(K, dt, time) {
    var S = K.S, t = S.t, nk = K.sstep(0.35, 0.8, S.night), w = winter(K), dk = Math.max(nk, S.dusk);
    S.trail.setAlpha(0.15 + 0.75 * dk).setVisible(S.active);
    S.peakGlow.setAlpha(0.15 + 0.7 * dk);
    S.ice.setVisible(S.active && w); S.refl.setVisible(S.active && !w); S.trailRefl.setVisible(S.active && !w).setAlpha(0.2 + 0.8 * dk);
    S.boat.y = S.boatY + (w ? 0 : Math.round(Math.sin(time * 0.0012)) * 2);
    // chimney smoke
    S.smoke.forEach(function (s2, j) { var k = ((time * 0.0003 + j * 0.25) % 1); s2.setPosition(S.chim.x + Math.sin(k * 6 + j) * 6 + k * 20, S.chim.y - k * 70).setAlpha(0.45 * (1 - k)).setVisible(S.active); });
    // the Mossback: up for a while, then under (in winter: asleep under the ice, bubbles only)
    var M2 = S.mossback, mp = K.iso(20.0, 8.4);
    if (w) { S.mossUp = false; M2.img.setVisible(S.active).setAlpha(0.3).setTint(0x30404a).setPosition(mp.x, mp.y + 8).setDepth(-997); }
    else {
      S.mossT = (S.mossT || 0) + dt; var cyc = S.mossT % 40000; if (!S.mossUp && cyc < 16000 && S.mossT > 2000) S.mossUp = true; if (S.mossUp && cyc >= 16000) S.mossUp = false;
      M2.img.clearTint(); M2.img.setVisible(S.active).setAlpha(S.mossUp ? 1 : 0).setPosition(mp.x, mp.y + 6 + (S.mossUp ? Math.round(Math.sin(time * 0.001)) * 2 : 10)).setDepth(K.depth(20, 8.4)).setTexture(M2.keys.up[Math.floor(time / 2600) % 7 === 0 ? 1 : 0]);
    }
    K.moveZone(S.mossZone, mp.x, mp.y - 18);
    var showBub = w || !S.mossUp; S.bub.setVisible(S.active && showBub).setPosition(mp.x + 6, mp.y).setTexture(S.bubKeys[Math.floor(time / 200) % 3]).setDepth(-996);
    // the trout leaps now and then (not in winter)
    S.troutT += dt; var jt = S.troutT % 7000, tp = K.iso(23.2 + Math.sin(S.troutT * 0.0001) * 1.2, 9.6);
    if (!w && jt < 700) { var k2 = jt / 700; S.trout.img.setVisible(S.active).setPosition(tp.x + k2 * 30, tp.y - Math.sin(k2 * Math.PI) * 30).setTexture(S.trout.keys.jump[Math.min(2, Math.floor(k2 * 3))]).setDepth(K.depth(23, 9.8)); S.troutZone.off = false; K.moveZone(S.troutZone, tp.x + 15, tp.y - 20); }
    else { S.trout.img.setVisible(false); S.troutZone.off = jt > 2500; }
    // the cone hoppers: sit like pinecones, hop now and then (or when tapped)
    if (S.hopNow > 0) S.hopNow -= dt;
    S.hoppers.forEach(function (hp, j) { var hk = (time + hp.ph) % 5000, hop = hk < 500 || S.hopNow > 0, p = K.iso(hp.hp[0], hp.hp[1]); hp.img.setPosition(p.x, p.y - (hop ? Math.sin((hk % 500) / 500 * Math.PI) * 14 : 0)).setTexture(hop ? hp.keys.hop[0] : hp.keys.sit[0]).setDepth(K.depth(hp.hp[0], hp.hp[1]) + 1).setVisible(S.active); if (j === 0) K.moveZone(S.hopZone, p.x, p.y - 10); });
    // the Hat Goats: wander their loop by day, home on their boulder at dusk and at noon
    var home = win(t, 0.48, 0.56) || win(t, 0.72, 0.90), gone = !!(GW.StarHome && GW.StarHome.done && GW.StarHome.done()); S.goatsHome = home;   // v41: gone home to Bellmeadow after the finale
    S.goats.forEach(function (g, j) {
      if (home) { var rp = [L.goatRock[0] + (j - 1) * 0.45, L.goatRock[1] + (j % 2) * 0.3]; K.place(g, rp[0], rp[1], -22); g.img.setTexture(g.keys['hat' + g.hat][0]); }
      else { K.walkBetween(g, L.goatLoop, dt, 0.0007, 2500); g.img.setTexture(g.keys['hat' + g.hat][g.moving ? Math.floor(time / 220) % 2 : 0]); }
      g.img.setVisible(S.active && !gone);
    });
    var gp2 = S.goats[1].img; K.moveZone(S.goatZone, gp2.x, gp2.y - 20); S.goatZone.off = gone;
    S.lampGlows.forEach(function (gl, j) { gl.setAlpha(dk * (0.55 + 0.08 * Math.sin(time * 0.004 + j))); });
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), tint, a;
    if (t >= 0.20 && t < 0.34) { tint = 0xffd8a0; a = 0.12; }
    else if (t >= 0.34 && t < 0.64) { tint = 0xffffff; a = 0.0; }
    else if (t >= 0.64 && t < 0.80) { tint = 0xd07a4a; a = 0.16; }
    else { tint = 0x1a2a5a; a = 0.26; }
    S.wash.setTint(tint).setAlpha(a).setBlendMode(0);
  }
  function tick(K, dt, time) { tickWorld(K, dt, time); tickPeople(K, dt, time); K.tickPim(dt, time); K.tickTibbs(dt, time); }
  function list(K) {
    var S = K.S, out = [];
    Object.keys(S.who || {}).forEach(function (id) { var a = S.who[id]; if (a.alpha > 0.5) out.push({ id: id, name: NAMES[id], role: ROLE[id], activity: a.act }); });
    if (S.pim && K.pimHere()) out.push({ id: 'pim', name: 'Pim Everything', role: 'Peddler of everything', activity: S.pim.act });
    var tr = RT.tibbs('Mossback', S.t); if (tr) out.push({ id: 'tibbs', name: 'Tibbs', role: 'Postal rider (and the evening post north)', activity: 'Riding up with the evening post, the pony thinking about pancakes' });
    return out;
  }

  // ---------- the orchard adapter (so RT.hopTo can go Orchard <-> Mossback with one fade) ----------
  RT.register('Orchard', {
    ready: function () { return !!GW.Orchard; },
    active: function () { return !!(GW.Orchard && GW.Orchard.active && GW.Orchard.active()); },
    enter: function () { try { if (GW.LazyIsles) { GW.LazyIsles.ensure('north'); GW.LazyIsles.ensure('orchard'); } } catch (e) { /* built already */ } return GW.Orchard && GW.Orchard.enter ? GW.Orchard.enter({ fade: false }) : false; },   // v41: the goat-cart can arrive before the orchard was ever painted
    leave: function () {
      var ok = GW.Orchard && GW.Orchard.leave ? GW.Orchard.leave({ fade: false }) : false;
      try { if (GW.North && GW.North.active && GW.North.active()) GW.North.leave({ via: 'orchard', fade: false }); } catch (e) { /* stays */ }
      return ok;
    }
  });
})();
