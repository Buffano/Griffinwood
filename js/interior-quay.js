/* Griffinwood Village - js/interior-quay.js (v25)
 * Three cottages on Griffinwood Quay (js/northvillage.js), opened from their front doors on the Quay map:
 *   'quay-corwin'   Corwin Tupper's fisherman's cottage: nets on the ceiling, a mounted "big one" (a boot), oilskins, a stove and kettle, a tide chart.
 *   'quay-elsie'    Elsie Bilberry's laundry cottage: washtubs, a mangle, a clothes line of sheets, a basket of odd socks, a pot of tea.
 *   'quay-dunstan'  Dunstan Kettering's lamplighter's house: a candle in the window, rows of spare wicks, the drawbridge key, a wall clock, an armchair.
 * Each owner is in when the Quay map has them at home (GW.North.life.isHome), so nobody is in two places at once.
 * No Easter eggs in these rooms this round. Ambience reuses 'cottage'. All art, names and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, IRON = C.IRON, GOLD = C.GOLD, GOLDD = C.GOLDD;
  var GEOM = { nx: 6, ny: 5, wh: 100 }, DU = 40;

  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(40,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function ambience(sc, key) {
    function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
    sc.ambOn = true; amb(key);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } if (GW.North && GW.North.active && GW.North.active()) amb('north'); };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* the tick covers it */ }
  }
  function home(id, t) { try { if (GW.North && GW.North.life && GW.North.life.isHome) return !!GW.North.life.isHome(id, t); } catch (e) { /* fall back */ } return false; }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function nightOf(t) { t = tm(t); return t >= 0.8 || t < 0.24; }
  // a bed against the left wall with a quilt in the given colours (and optional curtains)
  function bed(g, B, quilt, curtains) {
    shadowOn(g, (B.x0 + B.x1) / 2 + 0.1, (B.y0 + B.y1) / 2 + 0.1, 24, 9);
    box(g, B.x0, B.y0, B.x1, B.y1, 0, 8, '#8a5a34', '#7a4c2a', '#5e3a22');
    box(g, B.x0 + 0.04, B.y0 + 0.04, B.x1 - 0.04, B.y1 - 0.04, 8, 15, '#f2e8d0', '#e0d0b0', '#c8b890');
    var qy0 = B.y0 + 0.62, qy1 = B.y1 - 0.06, nr = 4;
    for (var k = 0; k < nr; k++) { var ya = qy0 + (qy1 - qy0) * k / nr, yb = qy0 + (qy1 - qy0) * (k + 1) / nr; poly(g, [P(B.x0 + 0.1, ya, 16), P(B.x1 - 0.1, ya, 16), P(B.x1 - 0.1, yb, 16), P(B.x0 + 0.1, yb, 16)], quilt[k % quilt.length]); }
    poly(g, [P(B.x0 + 0.1, qy1, 16), P(B.x1 - 0.1, qy1, 16), P(B.x1 - 0.1, qy1, 11), P(B.x0 + 0.1, qy1, 11)], mix(quilt[0], '#000000', 0.25));
    var pl = P((B.x0 + B.x1) / 2, B.y0 + 0.35, 17); ell(g, pl[0], pl[1], 10, 4, OUT); ell(g, pl[0], pl[1], 9, 3, '#fbf6e8');
    box(g, B.x0, B.y0, B.x1, B.y0 + 0.1, 0, 28, '#a8744a', '#8a5a34', '#6e4426');
    if (curtains) {
      box(g, B.x0, B.y0, B.x0 + 0.06, B.y1, 44, 47, '#6a4630', '#5a3a26', '#4a2c1c');
      [B.y1 - 0.02].forEach(function (yy) { for (var z = 6; z < 44; z += 1) { var p0 = P(B.x0 + 0.05, yy, z), p1 = P(B.x1 - 0.2, yy, z); line(g, p0[0], p0[1], p0[0] + 10 + (z % 5), p0[1] + 5, (z % 4) < 2 ? curtains[0] : curtains[1]); line(g, p1[0], p1[1], p1[0] - 6, p1[1] - 3, (z % 4) < 2 ? curtains[0] : curtains[1]); } });
    }
    var bz = boxRect(B.x0, B.y0, B.x1, B.y1, 0, curtains ? 46 : 30, 2);
    return bz;
  }
  function exitDoor(add, key, line0) {
    var door = W('L', DU / 16 + 0.75, 0, 0);
    add({ id: key + '-door', x: door[0] - 14, y: door[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) {
      sc.say(line0, door[0], door[1] - 58, 'parch'); L.sfx('door');
      setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === key) GW.Interior.close(); } catch (e) { /* stays */ } }, 550);
    } });
  }
  function hooks(WL, list) { list.forEach(function (h) { WL.F(h[0], 56, 2, 2, WL.D(IRON[1])); if (h[1]) h[1](WL, h[0]); }); }

  // =====================================================================================================
  // Corwin's cottage
  // =====================================================================================================
  var CW = { STOVE: { x0: 3.6, y0: 0, x1: 4.7, y1: 0.7 }, BED: { x0: 0.05, y0: 0.3, x1: 1.3, y1: 2.0 }, TABLE: { x0: 2.6, y0: 2.2, x1: 3.6, y1: 3.0 }, CHEST: { x0: 5.1, y0: 0.2, x1: 5.9, y1: 0.8 } };
  var ART_C = null;
  function paintCorwin() {
    L.setGeom(GEOM);
    if (ART_C && !ART_C._freed) return ART_C;
    var K = L.roomKit({
      seed: 3131, door: { u0: DU },
      planks: ['#b88a5a', '#9a6e44', '#7a5232', '#6a4428', '#d0a06c'],
      plaster: [['#d8e0e4', '#c8d2d8', '#b0bcc4'], ['#b8c4cc', '#a8b4bc', '#94a0a8']],
      wains: { base: '#2f5a62', panel: '#3a6e78', hi: '#5a9aa4', lo: '#1e3a40', rail: '#8ac0c8', mid: '#2f5a62' },
      rug: function (ix, iy) { var d = Math.pow((ix - 2.6) / 1.4, 2) + Math.pow((iy - 3.6) / 0.9, 2); if (d > 1) return null; return d > 0.75 ? '#2f6f78' : d > 0.5 ? '#e8dcc0' : d > 0.25 ? '#c8643c' : '#e8dcc0'; },
      decor: function (WR, WL) {
        // a tide chart on the right wall: a wavy line and the moon in four shapes
        WR.F(10, 44, 30, 22, WR.D('#f4ead0')); WR.F(10, 65, 30, 1, WR.D('#c8b890'));
        for (var x = 0; x < 26; x++) WR.F(12 + x, 50 + Math.round(Math.sin(x / 4) * 4), 1, 1, '#2f5a8a');
        [[14, '#f4e08a'], [21, '#c8b860'], [28, '#f4e08a'], [35, '#8a8060']].forEach(function (m) { WR.F(m[0], 60, 3, 3, m[1]); });
        // the mounted "big one": a boot on a plaque, above the stove
        WR.F(88, 70, 20, 14, WR.D('#7a4c2a')); WR.F(89, 71, 18, 12, WR.D('#a87444')); WR.F(92, 73, 7, 8, '#4a3a30'); WR.F(96, 73, 9, 4, '#4a3a30'); WR.F(92, 80, 13, 1, '#2a201c'); WR.F(93, 74, 2, 2, '#6a5a4a');
        WR.F(94, 84, 8, 2, WR.D(GOLD));
        // oilskins and a sou'wester on hooks by the door
        hooks(WL, [[DU - 22, function (F, u) { F.F(u - 3, 36, 9, 20, F.D('#f2c232')); F.F(u - 2, 37, 7, 18, F.D('#f8d24a')); F.F(u - 3, 36, 9, 1, F.D('#c89a1a')); }], [DU - 10, function (F, u) { F.F(u - 3, 50, 8, 5, F.D('#f2c232')); F.F(u - 4, 49, 10, 2, F.D('#c89a1a')); }]]);
        // a net draped along the top of both walls, with cork floats
        [WR, WL].forEach(function (F, j) { var len = j ? GEOM.ny * 16 : GEOM.nx * 16; for (var u = 0; u < len; u++) { var sag = Math.round(Math.sin(u / 7) * 3) + 6; for (var v = 0; v < sag; v++) if ((u + v) % 3 === 0) F.F(u, GEOM.wh - 9 - v, 1, 1, F.D('#c8b890')); if (u % 14 === 7) F.F(u - 1, GEOM.wh - 9 - sag, 3, 2, F.D('#e07a2a')); } });
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    // the stove, with a kettle and a pan
    var S0 = CW.STOVE;
    shadowOn(g, (S0.x0 + S0.x1) / 2 + 0.1, S0.y1 + 0.05, 22, 6);
    box(g, S0.x0, S0.y0, S0.x1, S0.y1, 0, 26, '#4a4458', '#3a3448', '#2a2638');
    var fd = P((S0.x0 + S0.x1) / 2, S0.y1, 8); R(g, fd[0] - 7, fd[1] - 8, 14, 7, '#1a1218'); R(g, fd[0] - 5, fd[1] - 6, 10, 4, '#e8702a'); R(g, fd[0] - 3, fd[1] - 5, 6, 2, '#ffd060');
    halo(gg, fd[0], fd[1] - 4, 36, '#ff9a40', 0.5);
    var pipe = P((S0.x0 + S0.x1) / 2, S0.y0 + 0.25, 26); R(g, pipe[0] - 2, pipe[1] - 70, 5, 70, '#3a3448'); R(g, pipe[0] - 2, pipe[1] - 70, 1, 70, '#5a5468');
    var kt = P(S0.x0 + 0.35, S0.y0 + 0.4, 26); ell(g, kt[0], kt[1] - 5, 6, 5, OUT); ell(g, kt[0], kt[1] - 5, 5, 4, '#b8b4c4'); R(g, kt[0] + 4, kt[1] - 8, 4, 1, '#b8b4c4'); R(g, kt[0] - 3, kt[1] - 11, 6, 1, IRON[2]);
    var pn = P(S0.x1 - 0.3, S0.y0 + 0.45, 26); ell(g, pn[0], pn[1] - 2, 7, 3, OUT); ell(g, pn[0], pn[1] - 2, 6, 2, '#5a5468'); R(g, pn[0] + 6, pn[1] - 2, 7, 1, '#3a2a1a');
    art.kettleAt = [kt[0], kt[1] - 10];
    var sz = boxRect(S0.x0, S0.y0, S0.x1, S0.y1, 0, 30, 2);
    add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['A little iron stove. The kettle is always on. Corwin says it is "for the tea". It is for the warmth, and also the tea.', 'Something in the pan smells of herring. Corwin says it is breakfast. It is always breakfast.'] });
    // the bed, a sea chest, a table and stool with a bucket and a pipe
    var bz = bed(g, CW.BED, ['#2f6f78', '#e8dcc0', '#c8643c', '#e8dcc0']);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['A narrow bed with a blue-and-white quilt. It is made, in the sense that the quilt is on it.', 'Under the pillow: a fishing almanac with every good day circled. Every day is circled.'] });
    var CH = CW.CHEST; shadowOn(g, 5.5, 0.6, 16, 5); box(g, CH.x0, CH.y0, CH.x1, CH.y1, 0, 14, '#8a5a34', '#7a4c2a', '#5e3a22'); var cl = P(5.5, CH.y1, 8); R(g, cl[0] - 2, cl[1] - 3, 4, 3, GOLD);
    var chz = boxRect(CH.x0, CH.y0, CH.x1, CH.y1, 0, 16, 2); add({ x: chz.x, y: chz.y, w: chz.w, h: chz.h, texts: ['A sea chest. Inside: three jumpers, all identical, all called "the good jumper".'] });
    var T = CW.TABLE; shadowOn(g, 3.1, 2.7, 24, 8);
    [[T.x0 + 0.1, T.y0 + 0.1], [T.x1 - 0.2, T.y0 + 0.1], [T.x0 + 0.1, T.y1 - 0.2], [T.x1 - 0.2, T.y1 - 0.2]].forEach(function (q) { box(g, q[0], q[1], q[0] + 0.1, q[1] + 0.1, 0, 13, '#8a5a34', '#7a4c2a', '#5e3a22'); });
    box(g, T.x0, T.y0, T.x1, T.y1, 13, 16, '#c89a64', '#a8744a', '#8a5a34');
    var tp = P(3.1, 2.6, 16); R(g, tp[0] - 10, tp[1] - 5, 7, 5, '#8a92a8'); R(g, tp[0] - 9, tp[1] - 5, 5, 1, '#c8ccd8'); ell(g, tp[0] + 6, tp[1] - 1, 5, 2, '#f4f0e8'); R(g, tp[0] + 4, tp[1] - 3, 4, 2, '#c8803a');
    var tz = boxRect(T.x0, T.y0, T.x1, T.y1, 0, 18, 2); add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['A table with a bait tin, a mug of strong tea, and a list titled "FISH I HAVE NEARLY CAUGHT".', 'The bait tin says WORMS. It is full of buttons. Corwin will not explain.'] });
    var st = P(3.1, 3.4, 0); ell(g, st[0], st[1] - 9, 7, 3, OUT); ell(g, st[0], st[1] - 9, 6, 2, '#c89a64'); R(g, st[0] - 4, st[1] - 8, 1, 8, '#7a4c2a'); R(g, st[0] + 3, st[1] - 8, 1, 8, '#7a4c2a');
    var bk = P(4.9, 3.9, 0); shadowOn(g, 4.9, 3.9, 8, 3); R(g, bk[0] - 6, bk[1] - 10, 12, 10, OUT); R(g, bk[0] - 5, bk[1] - 9, 10, 9, '#8a92a8'); R(g, bk[0] - 5, bk[1] - 9, 10, 2, '#5a9fc6'); R(g, bk[0] - 2, bk[1] - 11, 1, 2, '#c8ccd8');
    add({ x: bk[0] - 10, y: bk[1] - 18, w: 20, h: 20, texts: ['A bucket of river water with one small fish in it. "Not dinner," says a note. "A guest."'] });
    var bp = W('R', 98 / 16, 0, 77); add({ x: bp[0] - 14, y: bp[1] - 12, w: 28, h: 24, texts: ['"THE BIG ONE", says the brass plate. It is a boot. Corwin caught it in his first summer and has never been prouder.', 'Under the plate, smaller: "It put up a terrible fight."'] });
    var ch = W('R', 25 / 16, 0, 55); add({ x: ch[0] - 18, y: ch[1] - 14, w: 34, h: 28, kind: 'parch', texts: ['A tide chart, with every high tide marked in ink and every low tide marked with a small sad face.'] });
    var hk = W('L', (DU - 16) / 16, 0, 46); add({ x: hk[0] - 14, y: hk[1] - 16, w: 26, h: 32, texts: ['Yellow oilskins and a sou\'wester hat on the hooks, still damp from the morning.'] });
    exitDoor(add, 'quay-corwin', 'Back out to the Quay. Mind the bait tin on the step.');
    halo(gg, tp[0], tp[1] - 20, 40, '#ffc070', 0.3);
    L.finishKit(K);
    art.keepOut = [];
    ART_C = art; return art;
  }

  // =====================================================================================================
  // Elsie's laundry cottage
  // =====================================================================================================
  var EL = { BED: { x0: 0.05, y0: 0.3, x1: 1.3, y1: 1.9 }, MANGLE: { x0: 2.2, y0: 0, x1: 3.0, y1: 0.55 }, TABLE: { x0: 3.2, y0: 2.5, x1: 4.0, y1: 3.2 }, TUBS: [[4.5, 0.7], [5.4, 1.2]], BASKET: [4.9, 3.5] };
  var ART_E = null;
  function paintElsie() {
    L.setGeom(GEOM);
    if (ART_E && !ART_E._freed) return ART_E;
    var K = L.roomKit({
      seed: 5151, door: { u0: DU },
      planks: ['#d4b088', '#bc966c', '#9a7450', '#8a6444', '#e8c8a0'],
      plaster: [['#f4e4ec', '#ecd8e2', '#d8c0cc'], ['#d8c0cc', '#c8b0bc', '#b49aa8']],
      wains: { base: '#6a8ab0', panel: '#7fa0c4', hi: '#a6c4e2', lo: '#4a6a8a', rail: '#c4dcf0', mid: '#6a8ab0' },
      rug: function (ix, iy) { if (ix < 1.6 || ix > 3.8 || iy < 3.2 || iy > 4.5) return null; return ((Math.floor(ix * 4) + Math.floor(iy * 4)) % 2) ? '#f6adc8' : '#fbf3da'; },
      decor: function (WR, WL) {
        // a sampler on the right wall: WASH · RINSE · GOSSIP · REPEAT, done as four rows of coloured stitches
        WR.F(12, 40, 26, 20, WR.D('#7a4c2a')); WR.F(13, 41, 24, 18, '#fbf3da');
        ['#d9483f', '#4f86e0', '#3aa69c', '#f2c232'].forEach(function (c, i) { for (var x = 0; x < 18; x += 2) WR.F(16 + x, 44 + i * 4, 1, 2, c); });
        // shelves of folded linen on the left wall
        [44, 62].forEach(function (v) { WL.F(8, v, 26, 2, WL.D(WOODD)); for (var x = 0; x < 24; x += 6) { WL.F(9 + x, v + 2, 5, 5, WL.D(['#fbf3da', '#a6cdee', '#f6adc8', '#fbf3da'][x / 6])); WL.F(9 + x, v + 6, 5, 1, WL.D('#c8b890')); } });
        hooks(WL, [[DU - 14, function (F, u) { F.F(u - 3, 38, 8, 18, F.D('#f6adc8')); F.F(u - 3, 38, 8, 3, F.D('#fbf3da')); }]]);
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    var bz = bed(g, EL.BED, ['#f6adc8', '#fbf3da', '#a6cdee', '#fbf3da']);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['A bed with the crispest sheets on the Quay. You could cut bread with the corners.', 'A hot-water bottle in a knitted cover shaped like a duck.'] });
    // two washtubs with suds
    EL.TUBS.forEach(function (q, j) {
      shadowOn(g, q[0], q[1] + 0.1, 16, 6); var p0 = P(q[0], q[1], 0), p1 = P(q[0], q[1], 14);
      ell(g, p0[0], p0[1] - 4, 15, 6, OUT); for (var z = 0; z < 14; z++) ell(g, p0[0], p0[1] - z - 4, 14, 5, z % 5 === 2 ? '#8a92a8' : '#a87444');
      ell(g, p1[0], p1[1] - 4, 14, 5, OUT); ell(g, p1[0], p1[1] - 4, 13, 4, '#8cc6dd'); for (var b = 0; b < 7; b++) ell(g, p1[0] - 9 + b * 3, p1[1] - 5 - (b % 2), 2, 2, '#ffffff');
      if (j === 0) { line(g, p1[0] + 4, p1[1] - 4, p1[0] + 10, p1[1] - 22, '#c79460'); R(g, p1[0] + 8, p1[1] - 25, 5, 4, '#c79460'); }   // a wooden paddle
    });
    art.tubAt = P(EL.TUBS[0][0], EL.TUBS[0][1], 18);
    var tz = boxRect(4.0, 0.2, 5.9, 1.6, 0, 18, 2);
    add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['Two washtubs full of suds. One for whites, one for "everything Corwin owns".', 'A bubble floats up, wobbles, and pops in a very self-important way.'] });
    // the mangle
    var M = EL.MANGLE; shadowOn(g, 2.6, 0.45, 14, 5); box(g, M.x0, M.y0, M.x1, M.y1, 0, 22, '#4a4458', '#3a3448', '#2a2638');
    var mr = P(2.6, M.y1, 18); R(g, mr[0] - 10, mr[1] - 4, 20, 3, '#e8dcc0'); R(g, mr[0] - 10, mr[1] - 8, 20, 3, '#c8b890'); ell(g, mr[0] + 13, mr[1] - 10, 4, 4, IRON[2]); line(g, mr[0] + 13, mr[1] - 10, mr[0] + 18, mr[1] - 18, IRON[1]);
    var mz = boxRect(M.x0, M.y0, M.x1, M.y1, 0, 30, 4); add({ x: mz.x, y: mz.y, w: mz.w, h: mz.h, texts: ['A mangle. You turn the handle and the sheets come out flat. So, once, did a sock. It has never been the same.'] });
    // the tea table with a pot of tea
    var T = EL.TABLE; shadowOn(g, 3.6, 2.9, 18, 7);
    [[T.x0 + 0.1, T.y0 + 0.1], [T.x1 - 0.2, T.y0 + 0.1], [T.x0 + 0.1, T.y1 - 0.2], [T.x1 - 0.2, T.y1 - 0.2]].forEach(function (q) { box(g, q[0], q[1], q[0] + 0.1, q[1] + 0.1, 0, 13, '#8a5a34', '#7a4c2a', '#5e3a22'); });
    box(g, T.x0, T.y0, T.x1, T.y1, 13, 16, '#e8c8a0', '#bc966c', '#9a7450');
    var tp = P(3.6, 2.85, 16); ell(g, tp[0], tp[1] - 6, 6, 5, OUT); ell(g, tp[0], tp[1] - 6, 5, 4, '#f6adc8'); R(g, tp[0] + 5, tp[1] - 8, 4, 1, '#f6adc8'); R(g, tp[0] - 1, tp[1] - 12, 3, 2, '#fbf3da'); ell(g, tp[0] - 11, tp[1] - 1, 3, 2, '#fbf3da');
    art.teaAt = [tp[0], tp[1] - 12];
    var ttz = boxRect(T.x0, T.y0, T.x1, T.y1, 0, 20, 2); add({ x: ttz.x, y: ttz.y, w: ttz.w, h: ttz.h, texts: ['A pot of tea in a pink cosy. Elsie says washing is thirsty work. So is gossiping.', 'A note under the teapot: "Mistress Velda\'s aprons, Thursday. Saffron insists on starch."'] });
    // the basket of odd socks
    var bq = P(EL.BASKET[0], EL.BASKET[1], 0); shadowOn(g, EL.BASKET[0], EL.BASKET[1], 12, 4);
    ell(g, bq[0], bq[1] - 6, 12, 6, OUT); ell(g, bq[0], bq[1] - 6, 11, 5, '#b8883a'); for (var wv = -9; wv < 10; wv += 3) R(g, bq[0] + wv, bq[1] - 9, 2, 6, '#8a6026');
    [['#d9483f', -6], ['#4f86e0', -1], ['#f2c232', 4], ['#3aa69c', 8], ['#f6adc8', 0]].forEach(function (s0, i) { R(g, bq[0] + s0[1], bq[1] - 14 - (i % 2) * 2, 4, 5, s0[0]); R(g, bq[0] + s0[1] + 2, bq[1] - 10 - (i % 2) * 2, 3, 2, s0[0]); });
    add({ x: bq[0] - 14, y: bq[1] - 22, w: 28, h: 22, texts: ['A basket of odd socks. Not one pair. Elsie has a theory that they are all from the same very large octopus.', 'A label on the basket: "LONELY SOCKS. ADOPT ONE."'] });
    // a clothes line across the room, high up, with sheets
    var a0 = W('L', 0.6, 0, 84), a1 = W('R', 4.6, 0, 84);
    for (var i = 0; i <= 40; i++) { var u = i / 40; R(g, Math.round(a0[0] + (a1[0] - a0[0]) * u), Math.round(a0[1] + (a1[1] - a0[1]) * u + Math.sin(u * Math.PI) * 10), 1, 1, '#6a5a4a'); }
    [0.25, 0.45, 0.68].forEach(function (u, j) { var x = Math.round(a0[0] + (a1[0] - a0[0]) * u), y = Math.round(a0[1] + (a1[1] - a0[1]) * u + Math.sin(u * Math.PI) * 10); var c = ['#fbf3da', '#a6cdee', '#fbf3da'][j]; R(g, x - 9, y, 18, 22, OUT); R(g, x - 8, y + 1, 16, 20, c); R(g, x - 8, y + 1, 16, 2, mix(c, '#ffffff', 0.5)); R(g, x - 6, y, 1, 2, '#8a5a34'); R(g, x + 5, y, 1, 2, '#8a5a34'); if (j === 1) R(g, x - 2, y + 8, 5, 3, '#f6adc8'); });
    var lz = W('L', 2.2, 0, 70); add({ x: lz[0] - 30, y: lz[1] - 30, w: 120, h: 30, texts: ['Sheets drying on a line across the room. One has a patch in the shape of a fish. It was like that when she got it.'] });
    exitDoor(add, 'quay-elsie', 'Back out to the Quay, smelling faintly of soap.');
    halo(gg, tp[0], tp[1] - 20, 40, '#ffc070', 0.3);
    L.finishKit(K);
    art.keepOut = [];
    ART_E = art; return art;
  }

  // =====================================================================================================
  // Dunstan's lamplighter's house
  // =====================================================================================================
  var DN = { BED: { x0: 0.05, y0: 0.3, x1: 1.4, y1: 2.0 }, CHAIR: { x0: 3.3, y0: 2.1, x1: 4.1, y1: 2.9 }, BENCH: { x0: 4.4, y0: 0, x1: 5.9, y1: 0.6 } };
  var ART_D = null;
  function paintDunstan() {
    L.setGeom(GEOM);
    if (ART_D && !ART_D._freed) return ART_D;
    var K = L.roomKit({
      seed: 7171, door: { u0: DU },
      planks: ['#a8784a', '#8a6038', '#6e4a2a', '#5e3e22', '#c89058'],
      plaster: [['#ead8b4', '#e0cba2', '#c9b088'], ['#c9b088', '#bba078', '#a38a66']],
      wains: { base: '#4a3a5a', panel: '#5a4a6a', hi: '#8a7a9a', lo: '#2a2238', rail: '#b0a0c0', mid: '#4a3a5a' },
      rug: function (ix, iy) { var d = Math.pow((ix - 3.7) / 1.1, 2) + Math.pow((iy - 3.2) / 1.0, 2); if (d > 1) return null; return d > 0.7 ? '#6a4a7a' : d > 0.4 ? '#f2b83c' : '#6a4a7a'; },
      decor: function (WR, WL) {
        // a tall wall clock on the right wall, between the window and the corner
        WR.F(16, 30, 14, 52, WR.D('#5a3a22')); WR.F(17, 31, 12, 50, WR.D('#7a4c2a')); WR.F(18, 64, 10, 10, '#f4e6bf'); WR.F(22, 69, 1, 4, '#2a2238'); WR.F(22, 68, 4, 1, '#2a2238');
        WR.F(21, 40, 4, 16, WR.D('#3a2a1a')); WR.F(22, 40, 2, 4, GOLD);
        // rows of spare wicks drying on a rack on the left wall
        [46, 56, 66].forEach(function (v) { WL.F(6, v, 32, 2, WL.D(WOODD)); for (var x = 0; x < 30; x += 3) WL.F(7 + x, v - 7, 1, 7, WL.D('#f4ecd8')); });
        // the drawbridge key on its own hook by the door, under a small brass sign
        WL.F(DU - 14, 60, 10, 4, WL.D(GOLDD)); WL.F(DU - 13, 61, 8, 2, WL.D(GOLD)); WL.F(DU - 10, 50, 2, 2, WL.D(IRON[1])); WL.F(DU - 11, 44, 3, 6, WL.D('#8a8a96')); WL.F(DU - 12, 41, 5, 4, WL.D('#8a8a96')); WL.F(DU - 11, 42, 3, 2, WL.D('#3a3348'));
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    var bz = bed(g, DN.BED, ['#6a4a7a', '#f2b83c', '#6a4a7a', '#e8dcc0'], ['#8a3040', '#6a2030']);
    art.bedAt = P(0.7, 1.0, 20);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['A curtained bed, for sleeping through the bright part of the day. A lamplighter keeps lamplighter\'s hours.', 'A sign pinned to the curtain: "ASLEEP. THE SUN IS ON DUTY."'] });
    // the armchair
    var CHR = DN.CHAIR; shadowOn(g, 3.7, 2.5, 20, 7);
    box(g, CHR.x0, CHR.y0 - 0.12, CHR.x1, CHR.y0 + 0.08, 0, 32, '#5a7a4a', '#4a6a3a', '#3a5a2a');
    box(g, CHR.x0 - 0.1, CHR.y0, CHR.x0 + 0.12, CHR.y1, 0, 19, '#5a7a4a', '#4a6a3a', '#3a5a2a'); box(g, CHR.x1 - 0.12, CHR.y0, CHR.x1 + 0.1, CHR.y1, 0, 19, '#5a7a4a', '#4a6a3a', '#3a5a2a');
    box(g, CHR.x0 + 0.1, CHR.y0 + 0.08, CHR.x1 - 0.1, CHR.y1, 0, 11, '#7a9a5a', '#5a7a4a', '#4a6a3a');
    var cz = boxRect(CHR.x0 - 0.1, CHR.y0 - 0.12, CHR.x1 + 0.1, CHR.y1, 0, 32, 2); add({ x: cz.x, y: cz.y, w: cz.w, h: cz.h, texts: ['A green armchair with a dent in it. Dunstan has his morning cocoa here before bed. His morning is everyone else\'s bedtime.'] });
    // the workbench of lamp glass and oil cans, and a candle on it
    var B = DN.BENCH; shadowOn(g, 5.1, 0.5, 22, 6); box(g, B.x0, B.y0, B.x1, B.y1, 0, 20, '#a8744a', '#8a5a34', '#6e4426');
    [[4.7, 0.3], [5.1, 0.25], [5.5, 0.35]].forEach(function (q, j) { var p = P(q[0], q[1], 20); if (j === 1) { R(g, p[0] - 4, p[1] - 9, 8, 9, OUT); R(g, p[0] - 3, p[1] - 8, 6, 7, '#c8d8e8'); R(g, p[0] - 1, p[1] - 6, 2, 3, '#fff0b0'); } else { R(g, p[0] - 3, p[1] - 7, 6, 7, OUT); R(g, p[0] - 2, p[1] - 6, 4, 6, j ? '#8a92a8' : '#5a8a6a'); R(g, p[0] + 1, p[1] - 9, 1, 3, IRON[2]); } });
    var cd = P(5.7, 0.35, 20); K.candle(cd[0], cd[1], 6, true);
    var bnz = boxRect(B.x0, B.y0, B.x1, B.y1, 0, 30, 2); add({ x: bnz.x, y: bnz.y, w: bnz.w, h: bnz.h, texts: ['A workbench of lamp glass, oil cans and polishing rags. Every lamp on the Quay passes through here at least once a year.', 'A spare lamp glass, polished so clean it is nearly invisible. Dunstan has walked into it twice.'] });
    // a candle in the window (the window is on the right wall)
    var wc = W('R', 70 / 16, 0, 34); K.candle(wc[0], wc[1] + 2, 5, true);
    add({ x: wc[0] - 22, y: wc[1] - 32, w: 44, h: 36, texts: ['A candle in the window, every night, every window. "Professional pride," says Dunstan.'] });
    var ck = W('R', 23 / 16, 0, 55); add({ x: ck[0] - 12, y: ck[1] - 30, w: 24, h: 60, texts: ['A tall clock. It runs exactly eleven minutes slow, on purpose, so Dunstan is never late to light the lamps.', 'The pendulum swings. Tick. Tock. Lamp.'] });
    var wk = W('L', 1.4, 0, 55); add({ x: wk[0] - 24, y: wk[1] - 24, w: 48, h: 40, texts: ['Rows of spare wicks drying on a rack, lined up neatly, like small soldiers waiting for a war against the dark.'] });
    var ky = W('L', (DU - 10) / 16, 0, 50); add({ x: ky[0] - 10, y: ky[1] - 18, w: 20, h: 26, texts: ['The drawbridge key, on its own hook. The brass sign says "DO NOT LEND TO GEESE".'] });
    exitDoor(add, 'quay-dunstan', 'Back out to the Quay. Dunstan murmurs something about wicks in his sleep.');
    halo(gg, cd[0], cd[1] - 10, 50, '#ffc070', 0.45); halo(gg, wc[0], wc[1] - 6, 40, '#ffc070', 0.4);
    L.finishKit(K);
    art.keepOut = [];
    ART_D = art; return art;
  }

  function overlays() {
    L.setGeom(GEOM);
    var G = L.G(), OX = G.OX, OY = G.OY, out = {};
    out.day = mk(G.RW, G.RH).c; out.dusk = mk(G.RW, G.RH).c; out.night = mk(G.RW, G.RH).c; out.shaft = mk(G.RW, G.RH).c;
    var D = mk(G.RW, G.RH);
    for (var u = 0; u < 20; u++) { var r = 10, dx = u + 0.5 - r, top = 2 + 44 - r + Math.sqrt(Math.max(0, r * r - dx * dx)), hh = Math.round(top - 2), X = OX - 1 - (DU + 2 + u), Y = OY + Math.floor((DU + 2 + u) / 2) - 2; R(D.g, X, Y - hh, 1, hh, u < 5 ? '#4a2c1c' : mix('#2a1a20', '#4a3a48', u / 20)); if (u > 14) R(D.g, X, Y - hh, 1, hh, '#6a4026'); }
    out.door = D.c;
    return out;
  }

  // ------------------------------------------------------------------ people
  var DOORY = DU / 16 + 0.75;
  function looks(o) { return L.prep(Object.assign({ shoe: 0x3a2a24, apron: null, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 }, o)); }
  var CORWIN = looks({ key: 'q-corwin', skin: 0xcb8e62, hair: 0x5a3a24, dress: 0xc8643c, hem: 0x8a3a22, shawl: 0x2f6f78, hat: 0x2f6f78, short: true, beard: 0x6a4a30, wide: true });
  var ELSIE = looks({ key: 'q-elsie', skin: 0xf7cba6, hair: 0xb4581e, dress: 0x7fbfe0, hem: 0x4f86b0, shawl: 0xfaf6ec, apron: 0xfaf6ec, hat: 0xf6adc8, kerchief: true });
  var DUNSTAN = looks({ key: 'q-dunstan', skin: 0xe4b68e, hair: 0xa9a9b6, dress: 0x6a4a7a, hem: 0x4a2a5a, shawl: 0x3a4a6a, hat: 0x3a4a6a, short: true, beard: 0xb8b8c4, glasses: true });

  function room(def) {
    GW.Interior.addRoom(Object.assign({
      geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
      zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      overlays: overlays,
      build: function (sc) { ambience(sc, 'cottage'); sc.steam = 1200; sc.zz = 1600; },
      tick: function (sc, dt, t) {
        if (sc.closing && sc.ambOff) sc.ambOff();
        var art = sc.art, kp = sc.people && sc.people[0];
        if (art && art.kettleAt) { sc.steam -= dt; if (sc.steam <= 0) { sc.steam = 900 + Math.random() * 900; sc.puff(art.kettleAt[0] + 4, art.kettleAt[1], 'gwi-steam', -12, 1600, 5240); } }
        if (art && art.teaAt) { sc.steam -= dt; if (sc.steam <= 0) { sc.steam = 1400 + Math.random() * 900; sc.puff(art.teaAt[0], art.teaAt[1], 'gwi-steam', -10, 1500, 5240); } }
        if (kp && !kp.path.length && kp.at === 'bed' && kp.alpha > 0.5) { sc.zz -= dt; if (sc.zz <= 0) { sc.zz = 2300; var q = P(kp.x, kp.y); sc.puff(q[0] + 7, q[1] - 34, 'gwi-zzz', -9, 2400, 5260); } }
      }
    }, def));
  }
  room({
    key: 'quay-corwin', title: 'Corwin\'s Cottage', sub: 'A fisherman\'s cottage on the Quay', subClosed: 'Empty. The kettle is still warm.', paint: paintCorwin,
    closed: function (sc, t) { return !home('corwin', t); },
    windowLine: function () { return 'Through the window: the river, the piers, and a gull who is watching the bait tin.'; },
    people: [{
      name: 'Corwin Tupper', role: 'Fisherman', look: CORWIN, leaveAct: 'Heading out to the boat', awayAct: 'Out on the Quay or on the river',
      present: function (t) { return home('corwin', t); }, start: function (t) { return nightOf(t) ? 'bed' : 'table'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.2, y: 3.9, face: 'down', act: 'Pottering about', wait: [600, 900] },
        stove: { x: 4.1, y: 1.25, face: 'up', anim: 'brew', act: 'Frying a herring for breakfast', wait: [6000, 9000] },
        table: { x: 3.1, y: 3.45, face: 'up', anim: 'sit', act: 'Writing down the fish that got away', wait: [8000, 12000] },
        bed: { x: 1.75, y: 1.1, face: 'left', anim: 'sit', act: 'Fast asleep, dreaming of a very large fish', wait: [12000, 18000] },
        chest: { x: 5.5, y: 1.4, face: 'up', anim: 'reach', act: 'Choosing between three identical jumpers', wait: [4000, 6000] } },
      edges: { door: ['mid'], mid: ['door', 'stove', 'table', 'bed', 'chest'], stove: ['mid', 'chest'], table: ['mid'], bed: ['mid'], chest: ['mid', 'stove'] },
      next: function (at, t) { if (nightOf(t)) return 'bed'; var pool = ['stove', 'table', 'table', 'chest'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        stove: ['Herring again. Herring is a breakfast, a lunch, and a personality.'], table: ['"Fish that got away, number two hundred and six: a big one. Possibly a boot."'],
        bed: ['Zzz... reel it in... reel it IN... oh, it is a boot... zzz.'], chest: ['The good jumper, or the good jumper? Hard call.'], mid: ['Mind the bucket. There is a guest in it.'],
        click: ['Come in, come in! Wipe your boots. Not on the bucket.', 'You have met the Big One, I see. On the wall. A fine catch, whatever Elsie says.'],
        arrive: ['Home again. The river was in a mood.'], leave: ['Right. Out to the boat.']
      }
    }]
  });
  room({
    key: 'quay-elsie', title: 'Elsie\'s Cottage', sub: 'Washing, rinsing and gossip', subClosed: 'Empty. The suds are still fizzing.', paint: paintElsie,
    closed: function (sc, t) { return !home('elsie', t); },
    windowLine: function () { return 'Through the window: the washing line outside, and a sock making a break for it.'; },
    people: [{
      name: 'Elsie Bilberry', role: 'Laundress', look: ELSIE, leaveAct: 'Heading out to hang the washing', awayAct: 'Out at the washing line',
      present: function (t) { return home('elsie', t); }, start: function (t) { return nightOf(t) ? 'bed' : 'tea'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 3.9, face: 'down', act: 'Folding something', wait: [600, 900] },
        tubs: { x: 4.6, y: 1.9, face: 'up', anim: 'weave', act: 'Scrubbing at the washtubs', wait: [7000, 10000] },
        mangle: { x: 2.6, y: 1.2, face: 'up', anim: 'reach', act: 'Turning the mangle', wait: [5000, 7000] },
        tea: { x: 3.6, y: 3.7, face: 'up', anim: 'sit', act: 'Having a cup of tea and a think', wait: [8000, 12000] },
        socks: { x: 4.5, y: 4.3, face: 'right', anim: 'read', act: 'Sorting the odd socks (all of them)', wait: [5000, 7000] },
        bed: { x: 1.75, y: 1.1, face: 'left', anim: 'sit', act: 'Asleep under the crispest sheets on the Quay', wait: [12000, 18000] } },
      edges: { door: ['mid'], mid: ['door', 'mangle', 'tea', 'socks', 'bed', 'tubs'], tubs: ['mid', 'mangle'], mangle: ['mid', 'tubs'], tea: ['mid'], socks: ['mid'], bed: ['mid'] },
      next: function (at, t) { if (nightOf(t)) return 'bed'; var pool = ['tubs', 'mangle', 'tea', 'socks'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        tubs: ['Scrub, rinse, gossip. Mostly gossip.'], mangle: ['Round and round. Mind your fingers. Mind your socks.'], tea: ['Tea first. Then the world.'],
        socks: ['Red, blue, yellow... not one of them has a partner. Tragic.'], bed: ['Zzz... starch... more starch...'], mid: ['Excuse me, laundry coming through!'],
        click: ['Oh! Come in, love. Do not sit on the clean pile.', 'Mistress Velda sends her aprons on Thursdays. Saffron insists on starch, she says. I have still never met this Saffron.'],
        arrive: ['In from the line. The wind took a sock. It always takes one.'], leave: ['Out to the line before the clouds get ideas.']
      }
    }]
  });
  room({
    key: 'quay-dunstan', title: 'The Lamplighter\'s House', sub: 'Dunstan Kettering\'s', subClosed: 'Empty. Out on his lamp round.', paint: paintDunstan,
    closed: function (sc, t) { return !home('dunstan', t); },
    windowLine: function () { return 'Through the window: the lane and its lamps. You can see three from here. He can see all six. He checks.'; },
    people: [{
      name: 'Dunstan Kettering', role: 'Lamplighter and drawbridge keeper', look: DUNSTAN, leaveAct: 'Heading out to sweep the road', awayAct: 'Out on the road or on his lamp round',
      present: function (t) { return home('dunstan', t); }, start: function (t) { t = tm(t); return t < 0.26 ? 'bed' : 'chair'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 3.9, face: 'down', act: 'Shuffling about in his slippers', wait: [600, 900] },
        bed: { x: 1.8, y: 1.15, face: 'left', anim: 'sit', act: 'Asleep behind the curtains (lamplighters sleep in the mornings)', wait: [14000, 20000] },
        chair: { x: 3.7, y: 3.25, face: 'up', anim: 'sit', act: 'Having his morning cocoa before bed', wait: [8000, 12000] },
        bench: { x: 5.1, y: 1.25, face: 'up', anim: 'brew', act: 'Polishing a lamp glass', wait: [6000, 9000] },
        clock: { x: 1.9, y: 3.0, face: 'up', anim: 'reach', act: 'Winding the clock (eleven minutes slow, on purpose)', wait: [4000, 5000] } },
      edges: { door: ['mid'], mid: ['door', 'chair', 'bench', 'bed', 'clock'], chair: ['mid'], bench: ['mid'], bed: ['mid', 'clock'], clock: ['mid', 'bed'] },
      next: function (at, t) { t = tm(t); if (t < 0.24) return 'bed'; var pool = ['chair', 'bench', 'clock'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        bed: ['Zzz... lamp the fourth... lamp the fifth... zzz.'], chair: ['Cocoa, then bed. The sun can take it from here.'], bench: ['Polish the glass and the light comes out twice as proud.'],
        clock: ['Eleven minutes slow. Exactly. On purpose. Trust me.'], mid: ['Mind the wicks. They are drying.'],
        click: ['Ah, a visitor! In the daytime! How exotic.', 'If you see the key, leave it on its hook. The geese are always looking for it.'],
        arrive: ['Home. Lamps out, bridge down, cocoa on.'], leave: ['Off to sweep the road. The road likes to be swept.']
      }
    }]
  });
})();
