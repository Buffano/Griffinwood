/* Griffinwood Village - js/bellmeadow.js  (v38)  The Road North, Day 2: Bellmeadow
 * High alpine meadows above Mossback Rise: drifts of wildflowers (snow in winter), a flock of bell goats in a walled pasture, a brook,
 * Ambrose Hale's stone bothy, a marmot sentry, bell-flower bees, and at dawn, low clouds that look exactly like sheep. The next peak
 * is close now, with the star's glow on it at night.
 * Ways in and out: south, back down to Mossback Rise (js/mossback.js 'north' zone hops here); north, on up to the Corkscrew
 *   (js/corkscrew.js); the signpost home.
 * People: Ambrose Hale (shepherd; counts his goats by song, out 0.26-0.76, in the bothy otherwise: js/interior-north2.js 'bell-bothy'),
 *   Pim Everything (on his Bellmeadow day, RT.pimMap). Tibbs does not come up: his post ends at Mossback.
 * Eggs: goat-roll-call, marmot-pretend, meadow-crown (+ song-sheet and goat-kettle in the bothy).
 * Creatures (Bestiary 'north'): bell-bees, marmot-sentry, cloud-sheep.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 28, ROWS = 22;
  var ROAD = [[13.8, 21.9], [14.6, 18.6], [13.2, 15.4], [15.4, 12.0], [16.6, 8.6], [15.2, 5.2], [16.4, 2.2], [16.9, -0.1]];
  var BROOK = [[3.8, -0.4], [5.0, 5.0], [4.2, 10.0], [6.2, 15.0], [5.4, 22.4]];
  var L = {
    bothy: { gx: 8.6, gy: 3.2 }, rock: [18.8, 12.2], burrow: [11.4, 9.2], wall: [[19.0, 5.6], [27.4, 5.6]], daisy: [21.0, 5.6],
    south: [13.8, 21.2], north: [18.1, 1.0], sign: [11.8, 20.2],
    pasture: { x0: 19.0, y0: 7.4, x1: 26.6, y1: 19.0 },
    ambroseWalk: [[9.3, 5.4], [12.4, 7.6], [15.9, 10.2], [18.0, 12.6]], ambroseStand: [18.0, 12.6],
    beePatch: [9.0, 15.6], boulders: [[18.8, 12.2, 2], [23.6, 20.2, 0], [2.0, 18.4, 3], [24.8, 2.6, 1], [10.6, 12.0, 4]]
  };
  function segD(px, py, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? clamp(((px - a[0]) * dx + (py - a[1]) * dy) / l2, 0, 1) : 0; return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); }
  function brookD(u, v) { var d = 9; for (var i = 1; i < BROOK.length; i++) d = Math.min(d, segD(u, v, BROOK[i - 1], BROOK[i])); return d; }
  function inBrook(u, v) { return brookD(u, v) < 0.38; }
  function inHouse(gx, gy, pad) { pad = pad || 0; return gx > L.bothy.gx - pad && gx < L.bothy.gx + 1.9 + pad && gy > L.bothy.gy - pad && gy < L.bothy.gy + 1.6 + pad; }
  function ambroseOut(t) { return win(t, 0.26, 0.76); }

  var BM = GW.Bellmeadow = RT.kit({
    name: 'Bellmeadow', OX: 108000, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'bm', amb: 'north', snow: 0.9, rumour: 'bellmeadow-count',
    BOUNDS: { x: 108000 - 820, y: -620, w: 1900, h: 1560 },
    title: 'Bellmeadow', role: 'The Road North, Day 2', blurb: 'High meadows full of flowers and goat bells. The peak is close enough to see the snow move.',
    start: { south: [13.9, 20.8], east: [13.9, 20.8], north: [16.6, 1.6] },
    tints: { winter: 0xdce6f2, autumn: 0xffe0a8 },
    lift: function (K, gx, gy) { return inBrook(gx, gy) ? -5 : 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: seasonSwap, clear: function () { },
    onEnter: function (K) {  if (GW.NorthUI) GW.NorthUI.show('Bellmeadow'); }, onLeave: function () { if (GW.NorthUI) GW.NorthUI.hide('Bellmeadow'); }
  });
  BM.layout = L; BM.inHouse = inHouse; BM.inWater = function (u, v) { return inBrook(u, v); }; BM.inBrook = inBrook;
  function st() { var s = BM._state(); return s && s.t != null ? s.t : 0.4; }
  BM.ambroseOut = function (t) { return ambroseOut(t == null ? st() : t); };

  function ground(K, u, v, px, py) {
    var IA = K.IA, f = IA.fbm(u * 0.5 + 7, v * 0.5 + 19), c, R = GW.NorthArt.RAMP;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x4a6a34, 0x52743a, 0x44622e][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x4a6a34, 0];
    var bd = brookD(u, v);
    if (bd < 0.38) return [bd > 0.3 ? 0x7a8a6a : R.lake[3 + (IA.h2(px >> 1, py >> 1) < 0.15 ? 1 : 0)], 2];
    if (bd < 0.5) return [[0x8a8a7a, 0x9a9a8a][(px + py) & 1], 1];
    var rd = K.segDist(u, v, ROAD);
    if (rd < 0.45) { c = [0xb4a07a, 0xa8946e, 0xc0ac84][(Math.floor(u * 4) * 3 + Math.floor(v * 4)) % 3]; return [c, 1]; }
    if (rd < 0.58) return [0x7a8a4a, 1];
    c = f > 0.6 ? [0x7aa04a, 0x86ac52][(px + py) & 1] : f < 0.35 ? [0x5a8a3a, 0x628e40][(px >> 1) & 1] : [0x6a9844, 0x72a04a, 0x66943e][(Math.floor(u * 3) * 5 + Math.floor(v * 3) * 3) % 3];
    var h = IA.h2(px, py), drift = IA.fbm(u * 0.9 + 41, v * 0.9 + 5), sea = K.season();
    if (sea !== 'winter' && (h < 0.02 || (drift > 0.6 && h < 0.03 + (drift - 0.6) * 0.5))) {                                  // flowers in the grass, thick in drifts
      var pal = sea === 'autumn' ? [0xc8803a, 0xa85a3a, 0xdcbc5a, 0xb86a3a] : drift > 0.66 ? [0x8a6ad8, 0x7a5ac8, 0xa88ae8, 0xf2f6fa] : [0xf2f6fa, 0xe0bc54, 0x8a6ad8, 0xd86a8a];
      c = pal[Math.floor(IA.h2(py, px) * 4)];
    }
    return [c, 0];
  }

  function build(K) {
    var S = K.S, NA = GW.NorthArt, sc = S.scene, i;
    S.L = L;
    // the next peak, close now, and its glow
    var PK = NA.nearPeak(); S.peak = K.putAt('nearpeak', PK, K.OX, 0, -1060);         // v46.2: it stands on the meadow's far edge, and the road climbs into it
    S.peakKeys = [K.tex('bm-nearpeak', PK.c), K.tex('bm-nearpeakw', NA.nearPeak(true).c)];
    var gp = { x: S.peak.x + PK.glow.x * 2, y: S.peak.y + PK.glow.y * 2 }; S.peakGlow = K.glow(gp.x, gp.y, 100, 80, '255,200,110');
    K.zone('peak', gp.x, gp.y + 60, 240, 160, { label: 'The peak', pri: 1, act: function (z) { K.zsay(z, (S.night > 0.4 || S.dusk > 0.3) ? 'The peak, close now. The glow on it is brighter from here, warm and gold, and it seems to come from inside the rock. Below it, a cliff face, and a road zig-zagging up it.' : 'The peak, close enough now to see the snow blowing off the top like a scarf. Somewhere in there is the hold. And the star.'); } });
    // the bothy and its chimney
    var BT = NA.bothy(); K.put('bothy', BT, L.bothy.gx, L.bothy.gy, K.depth(L.bothy.gx + BT.A / 2, L.bothy.gy + BT.B / 2));
    var bd = K.iso(L.bothy.gx + BT.door.a, L.bothy.gy + BT.door.b);
    K.zone('door-bothy', bd.x, bd.y - 26, 40, 48, { label: 'The shepherd\'s bothy · tap to go in', pri: 5, act: function (z) { K.goIn('bell-bothy', z, 'A stone bothy. A sign on the door: "BACK WHEN THE GOATS ARE." It does not say which goats.'); } });
    // the dry-stone wall and its daisy chain
    var wl = L.wall, n = Math.round(Math.hypot(wl[1][0] - wl[0][0], wl[1][1] - wl[0][1]));
    for (i = 0; i <= n; i++) { var wx = wl[0][0] + (wl[1][0] - wl[0][0]) * i / n, wy = wl[0][1] + (wl[1][1] - wl[0][1]) * i / n; K.put('wall' + (i % 4), NA.wallStone(i), wx, wy); }
    K.put('daisy', NA.daisyChain(), L.daisy[0], L.daisy[1] + 0.05, K.depth(L.daisy[0], L.daisy[1]) + 3);
    var dp = K.iso(L.daisy[0], L.daisy[1]);
    K.zone('daisy', dp.x, dp.y - 14, 40, 24, { label: 'A daisy chain on the wall', pri: 6, act: function (z) {
      S.daisyN = (S.daisyN || 0) + 1;
      if (S.daisyN === 1) { K.zsay(z, 'Someone has left a daisy chain on the top stone of the wall, carefully, like a crown. A note under a pebble: "FOR THE GOAT WHO WINS. - A." You decide you are the goat who wins. You wear it.'); K.egg('meadow-crown'); return; }
      K.zsay(z, 'The daisy chain, back on its stone. The goats have been told it is a prize. The goats do not believe in prizes. They believe in hats.');
    } });
    // flowers (season-dependent), a few pines at the edges, boulders
    S.flw = [];
    for (i = 0; i < 70; i++) {
      var fx = K.IA.h2(i, 701) * COLS, fy = K.IA.h2(i, 703) * ROWS;
      if (K.segDist(fx, fy, ROAD) < 1.0 || brookD(fx, fy) < 0.9 || inHouse(fx, fy, 0.8) || Math.abs(fy - 5.6) < 0.8 && fx > 18) continue;
      S.flw.push({ img: K.put('flw' + (i % 5), NA.flowers(i, ''), fx, fy), seed: i });
    }
    S.trees = [];
    for (i = 0; i < 26; i++) {
      var tx = K.IA.h2(i, 811) * (COLS + 2) - 1, ty = K.IA.h2(i, 813) * (ROWS + 2) - 1;
      if (!(tx < 2.6 || ty < 2.0 || tx > COLS - 1.2 || ty > ROWS - 1.2)) continue;
      if (K.segDist(tx, ty, ROAD) < 1.4 || brookD(tx, ty) < 0.9 || inHouse(tx, ty, 1.0)) continue;
      var size = i % 2, kind = i % 4 === 0 ? 'larch' : '';
      S.trees.push({ img: K.put('bpine' + (i % 6) + size + kind, NA.pine(i, size, kind || undefined), tx, ty), seed: i, size: size, kind: kind });
    }
    L.boulders.forEach(function (bp) { K.put('boulder' + bp[2], NA.boulder(bp[2]), bp[0], bp[1]); });
    // the ways out
    K.put('signpost', NA.signpost(3), L.sign[0], L.sign[1]);
    var sgp = K.iso(L.sign[0], L.sign[1]);
    K.zone('signpost', sgp.x, sgp.y - 50, 60, 80, { label: 'Signpost · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, 'The signpost: "THE HOLD, 2 days. (Up. Then up.)" "MOSSBACK RISE, down." "GRIFFINWOOD, home. (A long way down.)" You take the home road.'); K.home(); } });
    var sp = K.iso(L.south[0], L.south[1]);
    K.zone('south', sp.x, sp.y - 30, 80, 60, { label: 'Down the road to Mossback Rise', pri: 5, act: function (z) { K.zsay(z, 'Back down through the pines to the lake and the lodge.'); RT.hopTo('Bellmeadow', 'Mossback', 'Bellmeadow>Mossback', 'north'); } });
    K.put('northsign', NA.signpost(1), L.north[0], L.north[1]);
    var np = K.iso(L.north[0], L.north[1]);
    K.zone('north', np.x - 20, np.y - 50, 120, 90, { label: 'On up to the Corkscrew', pri: 4, act: function (z) { K.zsay(z, 'Up the road, to where the meadow stops and the cliff begins.'); RT.hopTo('Bellmeadow', 'Corkscrew', 'Bellmeadow>Corkscrew', 'south'); } });
    // the bell goats: eight in the pasture
    var BG = NA.bellgoat(); S.flock = [];
    for (i = 0; i < 8; i++) {
      var pa = L.pasture, spots = [0, 1, 2, 3].map(function (k) { return [pa.x0 + K.IA.h2(i, k + 31) * (pa.x1 - pa.x0), pa.y0 + K.IA.h2(k + 37, i) * (pa.y1 - pa.y0)]; });
      var gt = K.creature('bgoat' + i, BG, spots[0][0], spots[0][1]); gt.spots = spots; gt.wait = 600 + i * 700; gt.brown = i % 3 === 1; S.flock.push(gt);
    }
    S.flockZone = K.zone('flock', 0, 0, 90, 50, { label: 'Bell goats', pri: 6, act: function (z) { K.zsay(z, ['A goat looks up, rings its bell at you (on purpose, you are fairly sure), and goes back to the flowers.', 'Bell goats: every one has a little brass bell, and every bell is a slightly different note. Together they sound like a very slow tune.', 'A goat chews a flower thoughtfully, then rings, then chews. It seems to be keeping time.'][(S.goatN = ((S.goatN || 0) + 1)) % 3]); } });
    // v41: the Hat Goats, home at last (after the star goes home), still in their hats
    var HG = NA.goat(); S.hatGoats = [0, 1, 2].map(function (j) { var g = K.creature('hatgoat' + j, HG, 21.0 + j * 1.2, 15.6 + (j % 2) * 0.8); g.hat = j; g.spots = [[21.0 + j * 1.2, 15.6 + (j % 2) * 0.8], [23.4 - j, 12.4 + j], [20.6 + j, 17.6]]; g.wait = 1200 + j * 900; return g; });
    S.hatZone = K.zone('hat-goats', 0, 0, 80, 44, { label: 'Three goats in hats', pri: 6, act: function (z) { K.zsay(z, 'The Hat Goats, home at last, still in a guard\'s helmet, Pim\'s best pot and Hazel\'s straw hat. They have kept the hats. Nobody has dared ask for them back. The bell goats look at the hats with enormous envy.'); K.egg('hat-goats'); } });
    // the marmot sentry at its burrow
    var MM = NA.marmot(); S.marmot = K.creature('marmot', MM, L.burrow[0], L.burrow[1]); S.marmot.mode = 'sit'; S.marmotN = 0;
    var mp = K.iso(L.burrow[0], L.burrow[1]);
    K.zone('marmot', mp.x, mp.y - 16, 36, 30, { label: 'A marmot', pri: 7, act: function (z) {
      S.marmotN++; K.sight('marmot-sentry');
      if (S.marmotN === 1) { S.marmot.mode = 'up'; S.marmotT = 2500; K.zsay(z, 'The marmot shoots up on its back legs and WHISTLES, ear-splittingly, to warn the whole meadow. Every goat looks up. Nothing happens. The goats go back to eating.'); return; }
      S.marmot.mode = 'innocent'; S.marmotT = 3500;
      K.zsay(z, 'You look at the marmot. The marmot looks somewhere else entirely, very interested in a cloud. Whistle? What whistle? It has never whistled in its life.'); if (S.marmotN === 2) K.egg('marmot-pretend');
    } });
    // the bell-flower bees over a flower patch
    S.bees = [0, 1, 2, 3].map(function (j) { return K.reg(sc.add.image(0, 0, K.tex('bm-bee', NA.bee().c)).setScale(2)); });
    var bpp = K.iso(L.beePatch[0], L.beePatch[1]); S.beeC = bpp;
    for (i = 0; i < 4; i++) K.put('beeflw' + i, NA.flowers(i + 1, ''), L.beePatch[0] + (i % 2) * 0.6 - 0.3, L.beePatch[1] + Math.floor(i / 2) * 0.6 - 0.3);
    K.zone('bees', bpp.x, bpp.y - 20, 60, 40, { label: 'Bees in the flowers', pri: 6, act: function (z) { K.sight('bell-bees'); K.zsay(z, 'Bell-flower bees. Each one lands on a bell-flower and gives it a little shake, and the flower rings, very, very quietly, like a tiny spoon on a tiny cup. The whole patch is chiming.'); } });
    // the cloud sheep (dawn)
    S.clouds = [0, 1, 2].map(function (j) { return K.reg(sc.add.image(0, 0, K.tex('bm-cloud', NA.cloudSheep().c)).setScale(2).setDepth(K.depth(30, 30) + 200)); });
    S.cloudZone = K.zone('clouds', 0, 0, 120, 50, { label: 'Sheep?', pri: 7, act: function (z) { K.sight('cloud-sheep'); K.zsay(z, 'A sheep drifts past at knee height. It is a cloud. It is definitely a cloud. It has a face, and four little legs, and it says nothing at all, and it melts into the grass. Ambrose counts it anyway.'); } });
    buildPeople(K);
    seasonSwap(K, K.season());
  }
  function seasonSwap(K, s) {
    var S = K.S, NA = GW.NorthArt; if (!S.trees) return;
    S.peak.setTexture(S.peakKeys[s === 'winter' ? 1 : 0]);
    S.trees.forEach(function (t) { var kind = s === 'winter' ? 'snow' : (t.kind === 'larch' && s === 'autumn') ? 'larchgold' : (t.kind || undefined); t.img.setTexture(K.tex('bm-pv' + (t.seed % 6) + t.size + (kind || ''), NA.pine(t.seed, t.size, kind).c)); });
    var fs = s === 'winter' ? 'winter' : s === 'autumn' ? 'autumn' : '';
    S.flw.forEach(function (f) { f.img.setTexture(K.tex('bm-flw' + (f.seed % 5) + fs, NA.flowers(f.seed, fs).c)); });
  }
  function clueTry(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }
  BM._clue = clueTry;

  // ---------- people ----------
  var AMB = { id: 'ambrose', style: 'knit', hat: 0x6a7a4a, coat: 0x8a6a4a, skin: 0xd8a888, hair: 0xc8c0b0, accent: 0xc83a3a, sleeve: 0x8a6a4a, pants: 0x4a4a3a, shoe: 0x3a2414 };
  BM.LOOK = AMB;                                     // v46.2: the bothy (js/interior-north2.js) draws him from this too
  var VERSES = ['"One for the brown one, two for the white... three for the one that won\'t stay in sight..."', '"...seventeen, eighteen, the one with the spot... nineteen... no. Wait. That one moved. One for the brown one..."', '"...thirty-seven, thirty-eight, the one by the gate..." He stops. Looks at you. "Were you a goat? No? Good. I\'d have to start again."'];
  function buildPeople(K) {
    var S = K.S, a = S.amb = K.walker('ambrose', AMB, 'Ambrose Hale'); a.alpha = 0; a.lnc = { n: 0 }; a.n = 0;
    a.tap = function (z) {
      a.talk = 3600; a.n++;
      if (!ambroseOut(S.t)) { K.zsay(z, '"Evening. Flock\'s in. Count\'s done. Well. Count\'s nearly done."'); return; }
      if (a.n % 3 === 0 && GW.StarHome && GW.StarHome.done && GW.StarHome.done()) {
        K.zsay(z, '"...thirty-eight, thirty-nine... FORTY!" Ambrose Hale stops. He counts again, on his fingers. "FORTY. All present. Every one. Even the hats." He throws his crook in the air, and every bell on the mountain rings at once, all forty, and up on the peak, just for a moment, a small gold star seems to twinkle back.');
        K.egg('forty-goats'); K.egg('goat-roll-call'); return;
      }
      if (a.n % 3 === 0) {
        var hats = false; try { hats = !!(S.opts.isFound && S.opts.isFound('hat-goats')); } catch (e) { hats = false; }
        K.zsay(z, '"...thirty-nine... FORTY!" Ambrose Hale throws his crook in the air, and every bell goat rings at once. "Forty! All present!" A pause. "...Minus three." ' + (hats ? 'You tell him about the three goats in hats at Mossback. "HATS?" He sits down on the rock. "...That explains a great deal."' : '"Three of them went down the mountain a month ago. Took hats with them. I don\'t know why. I don\'t know whose."'));
        K.egg('goat-roll-call'); return;
      }
      K.zsay(z, VERSES[a.n % VERSES.length]); K.info('ambrose', 'Ambrose Hale', 'Shepherd of Bellmeadow (counts by song)', a.act);
    };
    K.makePim({
      stops: [{ s: 1.2, at: null, act: 'Trying to sell a goat a second bell', anim: 'wave', face: 'up' },
        { s: 3.0, at: [17.2, 13.4], act: 'Helping Ambrose count (and making it worse)', anim: 'wave', face: 'right' },
        { s: 5.2, at: null, act: 'Holding up a jar to catch a cloud', anim: 'idle', face: 'up' },
        { s: 2.2, at: null, act: 'Selling the marmot a whistle (it has one)', anim: 'idle', face: 'left' }],
      camp: { s: 4.4, via: [[13.4, 6.8]], at: [12.6, 6.4], act: 'Camping in the meadow, the rowing boat turned up as a roof (he carried it up)', anim: 'sit' },
      campWin: [0.84, 0.25], campWalk: 'Heading off to camp among the flowers',
      shop: ['"Pim Everything! Today in the meadows: a bottle of goat-bell echo! Eight rupees. Shake well. Do not shake near goats."', '"A cloud, in a jar! I nearly caught one. This is the jar I nearly caught it in. Six rupees."', '"Flowers that ring! Well. One flower. It rang once. Ten rupees."'],
      lines: ['"Ambrose has asked me to stop helping. I am helping by stopping. Very professional."', '"The goats here have bells. The goats down there have hats. Up here they have no hats. I see an opportunity."', '"See the cliff up there? The Corkscrew. I went up it once. Then I came down it, faster."'],
      iou: '"The goat-bell echo? Sold! Eight rupees. No rupees? An IOU will do." He writes it on a flower petal, and a bee takes it. The note, wherever it is, says: "I.O.U. 8 RUPEES. (A BEE HAS THIS.) - P. EVERYTHING"'
    });
    S.pim.o.stops.forEach(function (sp) { if (!sp.at) { var r = K.roadAt(sp.s); sp.at = [r[0], r[1]]; } });
  }
  function pathPos(pts, k) { return GW.Mossback && GW.Mossback._pathPos ? GW.Mossback._pathPos(pts, k) : [pts[0][0], pts[0][1], 0, 0]; }
  function fadeTo(a, on, dt) { a.alpha = clamp(a.alpha + (on ? dt : -dt) / 700, 0, 1); }
  function tickPeople(K, dt, time) {
    var S = K.S, t = tm(S.t), a = S.amb, on = ambroseOut(t); fadeTo(a, on, dt); if (a.talk > 0) a.talk -= dt;
    var walkOut = win(t, 0.26, 0.30), walkIn = win(t, 0.72, 0.76), W2 = L.ambroseWalk;
    if (walkOut) { var p = pathPos(W2, (t - 0.26) / 0.04); a.x = p[0]; a.y = p[1]; a.face = K.faceOf(p[2], p[3]); a.anim = 'walk'; a.act = 'Walking out to the pasture with his crook'; }
    else if (walkIn) { var q = pathPos(W2.slice().reverse(), (t - 0.72) / 0.04); a.x = q[0]; a.y = q[1]; a.face = K.faceOf(q[2], q[3]); a.anim = 'walk'; a.act = 'Walking home to the bothy, still counting'; }
    else { a.x = L.ambroseStand[0]; a.y = L.ambroseStand[1]; a.face = 'right'; a.anim = a.talk > 0 ? 'wave' : (Math.floor(time / 2200) % 3 === 0 ? 'wave' : 'idle'); a.act = 'By the counting rock, counting his goats by song (losing count)'; }
    K.drawWalker(a, time);
  }
  function tickWorld(K, dt, time) {
    var S = K.S, t = tm(S.t), nk = K.sstep(0.35, 0.8, S.night), dk = Math.max(nk, S.dusk), w = K.season() === 'winter';
    S.peakGlow.setAlpha(0.12 + 0.75 * dk);
    // the flock grazes (stays in the pasture); bells by the frame
    var gx0 = 0, gy0 = 0;
    S.flock.forEach(function (g, j) {
      K.walkBetween(g, g.spots, dt, 0.0005, 3000 + j * 400);
      var key = g.brown ? (g.moving ? 'walkB' : 'grazeB') : (g.moving ? 'walk' : 'graze'), fr = g.keys[key];
      g.img.setTexture(fr[g.moving ? Math.floor(time / 240) % fr.length : 0]).setVisible(S.active); gx0 += g.img.x; gy0 += g.img.y;
    });
    K.moveZone(S.flockZone, gx0 / S.flock.length, gy0 / S.flock.length - 20);
    // the Hat Goats (home after the finale)
    var hg = !!(GW.StarHome && GW.StarHome.done && GW.StarHome.done()), hx = 0, hy = 0;
    S.hatGoats.forEach(function (g) { if (hg) { K.walkBetween(g, g.spots, dt, 0.0004, 3500); g.img.setTexture(g.keys['hat' + g.hat][g.moving ? Math.floor(time / 240) % 2 : 0]); } g.img.setVisible(S.active && hg); hx += g.img.x; hy += g.img.y; });
    K.moveZone(S.hatZone, hx / 3, hy / 3 - 20); S.hatZone.off = !hg;
    // the marmot
    var M = S.marmot; if (S.marmotT > 0) { S.marmotT -= dt; if (S.marmotT <= 0) M.mode = 'sit'; } else if (Math.floor(time / 9000) % 4 === 3 && !S.marmotN) M.mode = Math.floor(time / 600) % 2 ? 'up' : 'sit';
    M.img.setTexture(M.keys[M.mode][0]).setVisible(S.active);
    // bees (not in winter, not at night)
    var beesOut = !w && nk < 0.5;
    S.bees.forEach(function (b, j) { var k = time * 0.002 + j * 1.7; b.setPosition(S.beeC.x + Math.sin(k) * 22 + Math.sin(k * 2.3) * 8, S.beeC.y - 18 + Math.cos(k * 1.4) * 8).setDepth(K.depth(L.beePatch[0] + 1, L.beePatch[1] + 1) + 5).setVisible(S.active && beesOut); });
    // the cloud sheep drift across at dawn
    var dawn = win(t, 0.18, 0.34), k2 = (t - 0.18) / 0.16;
    S.clouds.forEach(function (c, j) { var p = K.iso(2 + ((k2 * 30 + j * 9) % 30), 10 + j * 3.4); c.setPosition(p.x, p.y - 10).setAlpha(dawn ? 0.85 * Math.sin(Math.min(1, Math.max(0, k2)) * Math.PI) : 0).setVisible(S.active && dawn); if (j === 0) K.moveZone(S.cloudZone, p.x, p.y - 26); });
    S.cloudZone.off = !dawn;
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), tint, a;
    if (t >= 0.20 && t < 0.34) { tint = 0xffe0b8; a = 0.12; } else if (t >= 0.34 && t < 0.64) { tint = 0xffffff; a = 0; } else if (t >= 0.64 && t < 0.80) { tint = 0xd8844a; a = 0.15; } else { tint = 0x1a2a5a; a = 0.26; }
    S.wash.setTint(tint).setAlpha(a).setBlendMode(0);
  }
  function tick(K, dt, time) { tickWorld(K, dt, time); tickPeople(K, dt, time); K.tickPim(dt, time); }
  function list(K) {
    var S = K.S, out = [];
    if (S.amb && S.amb.alpha > 0.5) out.push({ id: 'ambrose', name: 'Ambrose Hale', role: 'Shepherd of Bellmeadow (counts by song)', activity: S.amb.act });
    if (S.pim && K.pimHere()) out.push({ id: 'pim', name: 'Pim Everything', role: 'Peddler of everything', activity: S.pim.act });
    return out;
  }
})();
