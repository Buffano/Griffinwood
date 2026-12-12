/* Griffinwood Village - js/interior-quay.js (v25, v27)
 * Three cottages on Griffinwood Quay (js/northvillage.js), opened from their front doors on the Quay map:
 *   'quay-corwin'   Corwin Tupper's fisherman's cottage: nets on the ceiling, a mounted "big one" (a boot), oilskins, a stove and kettle, a tide chart.
 *   'quay-elsie'    Elsie Bilberry's laundry cottage: washtubs, a mangle, a clothes line of sheets, a basket of odd socks, a pot of tea.
 *   'quay-dunstan'  Dunstan Kettering's lamplighter's house: a candle in the window, rows of spare wicks, the drawbridge key, a wall clock, an armchair.
 *   v28: 'mill' (Mabel Hopkirk's windmill on Applecross Hill, js/orchard.js; egg mill-cake-not-a-lie; the great gear turns once the windmill runs).
 *   v27: 'quay-maudie' (net loft), 'quay-nettle' (Ottilie's), 'quay-brake' (Hollis and Hattie's farmhouse), 'quay-cat' (the cat's shut-up house, opened after the NO VISITORS egg).
 * Each owner is in when the Quay map has them at home (GW.North.life.isHome), so nobody is in two places at once.
 * Eggs (v27): quay-maudie-fish-window, quay-nettle-map, quay-brake-houdini-poster, quay-cat-treaty. Ambience reuses 'cottage'. All art, names and jokes are original.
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
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } if ((GW.North && GW.North.active && GW.North.active()) || (GW.Orchard && GW.Orchard.active && GW.Orchard.active())) amb('north'); };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* the tick covers it */ }
  }
  function home(id, t) { try { if (GW.North && GW.North.life && GW.North.life.isHome) return !!GW.North.life.isHome(id, t); } catch (e) { /* fall back */ } return false; }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function nightOf(t) { t = tm(t); return t >= 0.8 || t < 0.24; }
  // a bed against the left wall with a quilt in the given colours (and optional curtains)
  var LASTBED = null;
  function bed(g, B, quilt, curtains) {
    LASTBED = { B: B, quilt: quilt };
    shadowOn(g, (B.x0 + B.x1) / 2 + 0.1, (B.y0 + B.y1) / 2 + 0.1, 24, 9);
    // v28.2: the headboard goes in first, so the mattress, quilt and pillow are painted in front of it (it used to cover them)
    box(g, B.x0, B.y0, B.x1, B.y0 + 0.1, 0, 26, '#a8744a', '#8a5a34', '#6e4426');
    box(g, B.x0 - 0.02, B.y0 - 0.02, B.x1 + 0.02, B.y0 + 0.12, 26, 29, '#c08a5a', '#9a6a40', '#7a4c2a');
    box(g, B.x0, B.y0, B.x1, B.y1, 0, 8, '#8a5a34', '#7a4c2a', '#5e3a22');
    box(g, B.x0 + 0.04, B.y0 + 0.04, B.x1 - 0.04, B.y1 - 0.04, 8, 15, '#f2e8d0', '#e0d0b0', '#c8b890');
    var qy0 = B.y0 + 0.62, qy1 = B.y1 - 0.06, nr = 4;
    for (var k = 0; k < nr; k++) { var ya = qy0 + (qy1 - qy0) * k / nr, yb = qy0 + (qy1 - qy0) * (k + 1) / nr; poly(g, [P(B.x0 + 0.1, ya, 16), P(B.x1 - 0.1, ya, 16), P(B.x1 - 0.1, yb, 16), P(B.x0 + 0.1, yb, 16)], quilt[k % quilt.length]); }
    poly(g, [P(B.x0 + 0.1, qy1, 16), P(B.x1 - 0.1, qy1, 16), P(B.x1 - 0.1, qy1, 11), P(B.x0 + 0.1, qy1, 11)], mix(quilt[0], '#000000', 0.25));
    var pl = P((B.x0 + B.x1) / 2, B.y0 + 0.35, 17); ell(g, pl[0], pl[1], 10, 4, OUT); ell(g, pl[0], pl[1], 9, 3, '#fbf6e8');
    box(g, B.x0, B.y1 - 0.08, B.x1, B.y1, 0, 19, '#a8744a', '#8a5a34', '#6e4426');                            // a low footboard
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

  // v28.2 sleepers live in interior.js since v29 (L.sleeperKey / L.sleepTick)
  var sleeperKey = L.sleeperKey, sleepTick = L.sleepTick;
  GW.InteriorQuay = { _sleeperKey: sleeperKey };                                   // for the test harness
  function room(def) {
    var paint0 = def.paint;
    if (paint0) def.paint = function () { LASTBED = null; var art = paint0.apply(this, arguments); if (art && !art.sleepBed && LASTBED) art.sleepBed = { B: LASTBED.B, quilt: LASTBED.quilt, key: def.key }; return art; };
    var tick0 = def.tick;
    if (tick0) def.tick = function (sc, dt, t, time) { tick0.call(this, sc, dt, t, time); sleepTick(sc, dt, t); };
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
        sleepTick(sc, dt);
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
  // =====================================================================================================
  // v27: the other four houses. Maudie's, the Nettles', the Brakes' and the cat's shut-up house.
  // =====================================================================================================
  function tableOf(g, T, top, lf, rf) {
    shadowOn(g, (T.x0 + T.x1) / 2 + 0.1, (T.y0 + T.y1) / 2 + 0.1, 22, 7);
    [[T.x0 + 0.1, T.y0 + 0.1], [T.x1 - 0.2, T.y0 + 0.1], [T.x0 + 0.1, T.y1 - 0.2], [T.x1 - 0.2, T.y1 - 0.2]].forEach(function (q) { box(g, q[0], q[1], q[0] + 0.1, q[1] + 0.1, 0, 13, '#8a5a34', '#7a4c2a', '#5e3a22'); });
    box(g, T.x0, T.y0, T.x1, T.y1, 13, 16, top || '#c89a64', lf || '#a8744a', rf || '#8a5a34');
  }
  function ovalRug(cx, cy, rx, ry, cols) { return function (ix, iy) { var d = Math.pow((ix - cx) / rx, 2) + Math.pow((iy - cy) / ry, 2); if (d > 1) return null; return cols[d > 0.75 ? 0 : d > 0.5 ? 1 : d > 0.25 ? 2 : 3]; }; }

  // ---- Maudie's net loft ----
  var MD = { BED: { x0: 0.05, y0: 0.3, x1: 1.3, y1: 1.9 }, FRAME: { x0: 2.3, y0: 0.08, x1: 4.3, y1: 0.5 }, TABLE: { x0: 3.2, y0: 2.5, x1: 4.1, y1: 3.3 }, BASKET: [5.3, 1.7] };
  var ART_M = null;
  function paintMaudie() {
    L.setGeom(GEOM);
    if (ART_M && !ART_M._freed) return ART_M;
    var K = L.roomKit({
      seed: 9191, door: { u0: DU },
      planks: ['#c09a6a', '#a8825a', '#8a6644', '#7a5838', '#d8b27e'],
      plaster: [['#dfe6d8', '#d0dac8', '#b8c4ae'], ['#b8c4ae', '#a8b49e', '#94a088']],
      wains: { base: '#7a4a38', panel: '#8a5a46', hi: '#b08068', lo: '#4a2a20', rail: '#d8b8a0', mid: '#7a4a38' },
      rug: ovalRug(2.9, 3.9, 1.5, 0.8, ['#7a4a38', '#d8b8a0', '#6a8ab0', '#d8b8a0']),
      decor: function (WR, WL) {
        // a washing line of cork floats on the right wall
        for (var i = 0; i < 6; i++) { WR.F(10 + i * 13, 46, 7, 7, WR.D(i % 2 ? '#e0b070' : '#d9483f')); WR.F(10 + i * 13, 46, 7, 2, WR.D('#fff0c8')); WR.F(13 + i * 13, 42, 1, 4, WR.D('#6a5a4a')); }
        WR.F(8, 42, 80, 1, WR.D('#6a5a4a'));
        // a framed rosette on the left wall: "NET OF THE YEAR (SECOND)"
        WL.F(8, 40, 26, 20, WL.D('#7a4c2a')); WL.F(9, 41, 24, 18, WL.D('#f4ead0')); WL.F(14, 44, 14, 2, '#c8b890'); WL.F(14, 48, 14, 1, '#c8b890'); WL.F(18, 50, 6, 6, '#d9483f'); WL.F(19, 51, 4, 4, '#f4e08a'); WL.F(16, 56, 3, 3, '#d9483f'); WL.F(23, 56, 3, 3, '#d9483f');
        hooks(WL, [[DU - 14, function (F, u) { F.F(u - 4, 36, 10, 18, F.D('#d8d4d0')); F.F(u - 4, 36, 10, 2, F.D('#b8b4b0')); }]]);
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
    var bz = bed(g, MD.BED, ['#6a7a9a', '#d8d4d0', '#d9483f', '#d8d4d0']);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['A neat bed with a quilt stitched in net-knot patterns. Maudie says it is the only thing she has ever finished.', 'Under the pillow: a needle, a spare needle, and a third needle in case the other two have a plan.'] });
    // the net frame: two posts, a top rail and a net with a gap
    var F0 = MD.FRAME; shadowOn(g, 3.3, 0.45, 26, 5);
    box(g, F0.x0, F0.y0, F0.x0 + 0.12, F0.y1, 0, 50, '#8a5a34', '#7a4c2a', '#5e3a22'); box(g, F0.x1 - 0.12, F0.y0, F0.x1, F0.y1, 0, 50, '#8a5a34', '#7a4c2a', '#5e3a22');
    box(g, F0.x0, F0.y0, F0.x1, F0.y1, 44, 50, '#a8744a', '#8a5a34', '#6e4426');
    for (i = 0; i <= 14; i++) { var nx = F0.x0 + 0.14 + (F0.x1 - F0.x0 - 0.28) * i / 14, a = P(nx, F0.y1, 44), b = P(nx, F0.y1, 14 + (i % 3) * 2); line(g, a[0], a[1], b[0], b[1], '#e0d0a8'); }
    for (i = 0; i < 5; i++) { var a2 = P(F0.x0 + 0.14, F0.y1, 40 - i * 6), b2 = P(F0.x1 - 0.14, F0.y1, 40 - i * 6 + (i % 2 ? -2 : 2)); line(g, a2[0], a2[1], b2[0], b2[1], '#c8b890'); }
    var hole = P(3.3, F0.y1, 30); ell(g, hole[0], hole[1], 6, 3, '#3a2a20'); ell(g, hole[0], hole[1], 5, 2, '#bcd4c4'); R(g, hole[0] + 5, hole[1] - 1, 3, 3, '#3a2a20');   // a gap shaped like a fish
    art.eggs['quay-maudie-fish-window'] = { sx: hole[0] + 8, sy: hole[1] - 8 };
    var fz = boxRect(F0.x0, F0.y0, F0.x1, F0.y1, 0, 52, 2);
    add({ x: fz.x, y: fz.y, w: fz.w, h: hole[1] - fz.y - 8, texts: ['A half-mended net on its frame. Maudie says she can do forty knots a minute, "when no one is watching".', 'Every knot has a name. This one is Gerald.'] });
    add({ x: hole[0] - 12, y: hole[1] - 8, w: 24, h: 16, egg: 'quay-maudie-fish-window', text: 'A gap in the net, exactly the shape of a fish. "That is a window," says Maudie. "The fish like a view."' });
    // the tea table with a tray and a drying fish
    var T = MD.TABLE; tableOf(g, T, '#e0c08c', '#bc966c', '#9a7450');
    var tp = P(3.65, 2.9, 16); R(g, tp[0] - 11, tp[1] - 3, 22, 3, '#8a5a34'); ell(g, tp[0] - 4, tp[1] - 7, 5, 4, OUT); ell(g, tp[0] - 4, tp[1] - 7, 4, 3, '#6a8ab0'); R(g, tp[0] - 1, tp[1] - 9, 4, 1, '#6a8ab0'); ell(g, tp[0] + 7, tp[1] - 5, 4, 2, '#d8d4d0');
    art.teaAt = [tp[0] - 4, tp[1] - 12];
    var tz = boxRect(T.x0, T.y0, T.x1, T.y1, 0, 20, 2); add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['A tea tray with one mug, one sugar bowl and a saucer of crumbs. Nobody has been fed the crumbs. Nobody admits who ate the cake.', 'On the saucer, a dried herring, hanging by a thread. Maudie says it is there "for the smell of the sea". Everyone has stopped asking.'] });
    var fh = P(3.65, 3.0, 40); line(g, fh[0], fh[1] - 20, fh[0], fh[1], '#6a5a4a'); ell(g, fh[0], fh[1] + 4, 7, 3, OUT); ell(g, fh[0], fh[1] + 4, 6, 2, '#b8bcc4'); R(g, fh[0] + 6, fh[1] + 2, 4, 5, '#b8bcc4'); R(g, fh[0] - 4, fh[1] + 3, 2, 1, '#2a2638');
    // a basket of cork floats
    var bq = P(MD.BASKET[0], MD.BASKET[1], 0); shadowOn(g, MD.BASKET[0], MD.BASKET[1], 12, 4);
    ell(g, bq[0], bq[1] - 6, 12, 6, OUT); ell(g, bq[0], bq[1] - 6, 11, 5, '#b8883a'); for (i = 0; i < 6; i++) { ell(g, bq[0] - 8 + i * 3.4, bq[1] - 11 - (i % 2) * 2, 3, 3, i % 2 ? '#e0b070' : '#d9483f'); R(g, bq[0] - 9 + i * 3.4, bq[1] - 12 - (i % 2) * 2, 2, 1, '#fff0c8'); }
    add({ x: bq[0] - 14, y: bq[1] - 22, w: 28, h: 24, texts: ['A basket of cork floats, sorted by mood. Red for bold, brown for sulking, and one with a face on it.'] });
    // a rack of needles and a spool on the left wall, as a tall stool by the frame
    var st = P(3.3, 1.5, 0); ell(g, st[0], st[1] - 9, 7, 3, OUT); ell(g, st[0], st[1] - 9, 6, 2, '#c89a64'); R(g, st[0] - 4, st[1] - 8, 1, 8, '#7a4c2a'); R(g, st[0] + 3, st[1] - 8, 1, 8, '#7a4c2a');
    var rz = W('R', 14 / 16, 0, 49); add({ x: rz[0] - 4, y: rz[1] - 18, w: 76, h: 30, texts: ['Cork floats on a washing line, all swaying slightly. They are not listening. They are just buoyant.'] });
    var cz = W('L', 1.3, 0, 50); add({ x: cz[0] - 20, y: cz[1] - 20, w: 40, h: 34, texts: ['A framed rosette: "NET OF THE YEAR (SECOND)". First place went to a net that was, strictly speaking, a hammock.'] });
    exitDoor(add, 'quay-maudie', 'Back out to the Quay. Mind the loose knots.');
    halo(gg, tp[0], tp[1] - 20, 40, '#ffc070', 0.3);
    L.finishKit(K);
    art.keepOut = [];
    ART_M = art; return art;
  }

  // ---- The Nettles' house (Ottilie's) ----
  var NT = { BED: { x0: 0.05, y0: 0.3, x1: 1.2, y1: 1.8 }, SWING: [3.7, 1.8], BOOT: [5.3, 3.6] };
  var ART_N = null;
  function paintNettle() {
    L.setGeom(GEOM);
    if (ART_N && !ART_N._freed) return ART_N;
    var K = L.roomKit({
      seed: 4141, door: { u0: DU },
      planks: ['#d0a870', '#b88c58', '#98703e', '#845c30', '#e0bc84'],
      plaster: [['#cfe4e0', '#bcd8d4', '#a0c4c0'], ['#a0c4c0', '#90b4b0', '#7ca09c']],
      wains: { base: '#c8643c', panel: '#d8784c', hi: '#f0a070', lo: '#8a3a22', rail: '#f8d0b0', mid: '#c8643c' },
      rug: function (ix, iy) { if (ix < 2.0 || ix > 5.0 || iy < 2.9 || iy > 4.7) return null; var d = Math.hypot(ix - 3.5, iy - 3.8); return d > 1.1 ? '#ecd078' : d > 0.7 ? '#4f86e0' : d > 0.3 ? '#f6adc8' : '#ecd078'; },
      decor: function (WR, WL) {
        // a shelf of sandcastles on the right wall
        WR.F(10, 52, 44, 2, WR.D(WOODD));
        for (var i = 0; i < 4; i++) { var x = 12 + i * 10; WR.F(x, 44, 7, 8, WR.D('#e8d0a0')); WR.F(x, 42, 2, 2, WR.D('#e8d0a0')); WR.F(x + 3, 42, 2, 2, WR.D('#e8d0a0')); WR.F(x + 2, 47, 3, 5, WR.D('#b89860')); }
        WR.F(54, 36, 1, 1, WR.D('#d9483f'));
        // Ottilie's map: PLACES I WILL GO
        WL.F(7, 40, 30, 24, WL.D('#7a4c2a')); WL.F(8, 41, 28, 22, WL.D('#f4ead0')); WL.F(10, 43, 14, 1, '#6a5a4a');
        WL.F(10, 48, 6, 4, '#4f86e0'); WL.F(18, 50, 8, 6, '#3aa69c'); WL.F(28, 46, 4, 4, '#d9483f'); WL.F(14, 58, 18, 1, '#c8b890'); WL.F(24, 54, 6, 2, '#f2c232');
        hooks(WL, [[DU - 14, function (F, u) { F.F(u - 3, 38, 9, 14, F.D('#d9483f')); F.F(u - 3, 38, 9, 3, F.D('#ecd078')); }]]);
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
    var bz = bed(g, NT.BED, ['#ecd078', '#3aa69c', '#d9483f', '#ecd078']);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['A small bed with the world\'s tidiest pile of stuffed ducks along the wall. They are sorted by importance.', 'The pillow has been drawn on, in chalk, with a tiny crown. "THE QUEEN OF THE QUAY," it says.'] });
    // the rope swing from a ceiling beam
    var sw = NT.SWING, top = P(sw[0], sw[1], 98), seat = P(sw[0], sw[1], 22);
    R(g, top[0] - 14, top[1] - 2, 28, 3, '#6e4426'); line(g, top[0] - 5, top[1], seat[0] - 5, seat[1], '#c8b890'); line(g, top[0] + 5, top[1], seat[0] + 5, seat[1], '#c8b890');
    R(g, seat[0] - 9, seat[1], 18, 3, OUT); R(g, seat[0] - 8, seat[1], 16, 2, '#a87444'); R(g, seat[0] - 8, seat[1], 16, 1, '#c89a64');
    shadowOn(g, sw[0], sw[1], 12, 4);
    art.swingAt = [seat[0], seat[1]];
    add({ x: seat[0] - 12, y: top[1], w: 24, h: seat[1] - top[1] + 6, texts: ['A rope swing hung from the beam, indoors. Ottilie says the ceiling "is not a rule". The beam has not been consulted.', 'It creaks. It has been creaking since the day it was hung. It enjoys it.'] });
    // the floor: toy boats on the rug and a boot with a tadpole
    [[2.9, 3.6, '#d9483f'], [3.8, 4.2, '#4f86e0'], [4.4, 3.4, '#f2c232']].forEach(function (b0) { var p = P(b0[0], b0[1], 0); R(g, p[0] - 6, p[1] - 4, 12, 4, OUT); R(g, p[0] - 5, p[1] - 4, 10, 3, b0[2]); line(g, p[0], p[1] - 4, p[0], p[1] - 10, '#6a5a4a'); R(g, p[0], p[1] - 10, 4, 4, '#f4f0e8'); });
    add({ x: P(2.7, 3.0, 0)[0] - 4, y: P(2.7, 3.0, 0)[1] - 8, w: 110, h: 60, texts: ['A fleet of toy boats on the rug, in a hopeless battle with the cat\'s tail. The red one is named after Corwin.', 'The little yellow boat is "HMS Also Not Sinking". There is some friendly rivalry with the tub outside.'] });
    var bt = P(NT.BOOT[0], NT.BOOT[1], 0); shadowOn(g, NT.BOOT[0], NT.BOOT[1], 10, 4);
    R(g, bt[0] - 6, bt[1] - 13, 9, 13, OUT); R(g, bt[0] - 5, bt[1] - 12, 7, 12, '#a87444'); R(g, bt[0] - 6, bt[1] - 3, 15, 4, OUT); R(g, bt[0] - 5, bt[1] - 2, 13, 3, '#a87444'); R(g, bt[0] - 5, bt[1] - 13, 7, 2, '#8cc6dd'); R(g, bt[0] - 3, bt[1] - 13, 2, 1, '#2a4a2a');
    add({ x: bt[0] - 10, y: bt[1] - 18, w: 22, h: 22, texts: ['A small boot full of river water and one very confused tadpole. It has been named Admiral.', 'The tadpole looks up. Hopes. Looks away.'] });
    // the map and the sandcastle shelf
    var mp = W('L', 1.35, 0, 52); art.eggs['quay-nettle-map'] = { sx: mp[0] + 18, sy: mp[1] - 14 };
    add({ x: mp[0] - 22, y: mp[1] - 20, w: 44, h: 38, egg: 'quay-nettle-map', text: 'Ottilie\'s map, "PLACES I WILL GO". In the middle, in huge letters: "HERE BE DUCKS". She has been there. They were not impressed.' });
    var sh = W('R', 2.0, 0, 50); add({ x: sh[0] - 20, y: sh[1] - 18, w: 80, h: 28, texts: ['A shelf of sandcastles, each with a tiny flag. One has a moat, which turned out to be a puddle and a bucket and a mistake.'] });
    exitDoor(add, 'quay-nettle', 'Back out to the Quay. Mind the duck on the step.');
    halo(gg, seat[0], seat[1] - 20, 40, '#ffc070', 0.3);
    L.finishKit(K);
    art.keepOut = [];
    ART_N = art; return art;
  }

  // ---- The Brakes' farmhouse ----
  var BR = { BED: { x0: 0.05, y0: 0.3, x1: 1.3, y1: 1.9 }, RANGE: { x0: 2.3, y0: 0, x1: 3.5, y1: 0.7 }, TABLE: { x0: 3.0, y0: 2.4, x1: 4.2, y1: 3.3 }, CHAIR: { x0: 5.0, y0: 2.4, x1: 5.9, y1: 3.3 } };
  var ART_B = null;
  function paintBrake() {
    L.setGeom(GEOM);
    if (ART_B && !ART_B._freed) return ART_B;
    var K = L.roomKit({
      seed: 6161, door: { u0: DU },
      planks: ['#c49a62', '#a87e48', '#8a6234', '#744e28', '#dcb078'],
      plaster: [['#f0e4c8', '#e6d8b8', '#cfc09c'], ['#cfc09c', '#bfb08c', '#a89a78']],
      wains: { base: '#5a7a4a', panel: '#6a8a58', hi: '#92b27a', lo: '#3a5230', rail: '#c0d8a8', mid: '#5a7a4a' },
      rug: ovalRug(2.6, 4.0, 1.3, 0.8, ['#5a7a4a', '#e8dcc0', '#c8643c', '#e8dcc0']),
      decor: function (WR, WL) {
        // a chart of the animals' names, in rows of coloured dots and dashes
        WR.F(10, 40, 26, 24, WR.D('#7a4c2a')); WR.F(11, 41, 24, 22, WR.D('#f4ead0'));
        ['#d8d4d0', '#e0c060', '#d9483f', '#8a5a34', '#3aa69c'].forEach(function (c, i) { WR.F(14, 44 + i * 4, 3, 2, c); WR.F(19, 44 + i * 4, 13 - (i % 3) * 2, 1, '#6a5a4a'); });
        // a wanted poster for a hen
        WR.F(64, 42, 18, 24, WR.D('#e8d0a0')); WR.F(65, 43, 16, 22, WR.D('#f4e4b8')); WR.F(66, 45, 14, 2, '#6a2a22'); WR.F(70, 49, 6, 6, '#f4f0e8'); WR.F(75, 50, 2, 1, '#e0a030'); WR.F(72, 51, 1, 1, '#2a2638'); WR.F(67, 58, 12, 1, '#6a5a4a'); WR.F(67, 60, 10, 1, '#6a5a4a');
        hooks(WL, [[DU - 20, function (F, u) { F.F(u - 3, 38, 9, 12, F.D('#7a5a3a')); F.F(u - 4, 36, 11, 3, F.D('#d8b450')); }], [DU - 8, function (F, u) { F.F(u - 3, 38, 7, 10, F.D('#3aa69c')); }]]);
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
    var bz = bed(g, BR.BED, ['#5a7a4a', '#e8dcc0', '#c8643c', '#e8dcc0']);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['Hollis\'s bed. A pitchfork leans beside it, because "you never know".', 'There is hay in the pillow. Hollis insists it is "country stuffing".'] });
    // the range with a stew pot
    var S0 = BR.RANGE; shadowOn(g, 2.9, 0.75, 22, 6); box(g, S0.x0, S0.y0, S0.x1, S0.y1, 0, 26, '#4a4458', '#3a3448', '#2a2638');
    var fd = P(2.9, S0.y1, 8); R(g, fd[0] - 7, fd[1] - 8, 14, 7, '#1a1218'); R(g, fd[0] - 5, fd[1] - 6, 10, 4, '#e8702a'); R(g, fd[0] - 3, fd[1] - 5, 6, 2, '#ffd060'); halo(gg, fd[0], fd[1] - 4, 36, '#ff9a40', 0.5);
    var pp = P(2.9, 0.35, 26); ell(g, pp[0], pp[1] - 6, 7, 5, OUT); ell(g, pp[0], pp[1] - 6, 6, 4, '#7a7488'); ell(g, pp[0], pp[1] - 8, 5, 2, '#c8803a'); art.kettleAt = [pp[0], pp[1] - 14];
    var pipe = P(2.9, 0.25, 26); R(g, pipe[0] - 2, pipe[1] - 70, 5, 70, '#3a3448'); R(g, pipe[0] - 2, pipe[1] - 70, 1, 70, '#5a5468');
    var sz = boxRect(S0.x0, S0.y0, S0.x1, S0.y1, 0, 30, 2); add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['A black range with a stew that is always "nearly ready". It has been nearly ready since breakfast.', 'A handwritten note: "STIR ME. LOVE, THE STEW."'] });
    // the table with bowls and a ledger
    var T = BR.TABLE; tableOf(g, T, '#c89a64', '#a8744a', '#8a5a34');
    var tp = P(3.6, 2.85, 16); ell(g, tp[0] - 7, tp[1] - 2, 5, 2, '#f4f0e8'); ell(g, tp[0] + 2, tp[1] - 2, 5, 2, '#f4f0e8'); R(g, tp[0] + 8, tp[1] - 5, 9, 5, '#6a2a3a'); R(g, tp[0] + 9, tp[1] - 4, 7, 3, '#f4ead0');
    var tz = boxRect(T.x0, T.y0, T.x1, T.y1, 0, 20, 2); add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['A scrubbed table with two bowls and a farm ledger. "SHEEP: 3. COW: 1. HENS: 3 AND A HALF."', 'A line in the ledger is crossed out: "Houdini: escaped (again). Reward for return: one cuddle."'] });
    // the hay chair: a chair stuffed with hay
    var C = BR.CHAIR; shadowOn(g, 5.45, 2.9, 20, 7);
    box(g, C.x0, C.y0 - 0.1, C.x1, C.y0 + 0.1, 0, 30, '#e0c060', '#c8a640', '#a88a2c'); box(g, C.x0 - 0.1, C.y0, C.x0 + 0.1, C.y1, 0, 17, '#e0c060', '#c8a640', '#a88a2c'); box(g, C.x1 - 0.1, C.y0, C.x1 + 0.1, C.y1, 0, 17, '#e0c060', '#c8a640', '#a88a2c'); box(g, C.x0 + 0.1, C.y0 + 0.1, C.x1 - 0.1, C.y1, 0, 10, '#f0d878', '#d8b850', '#b89a38');
    var hc = P(5.45, 2.9, 30); for (i = 0; i < 8; i++) R(g, hc[0] - 9 + i * 2.5, hc[1] - 6 - (i % 3) * 2, 1, 5, '#f0d878');
    var cz = boxRect(C.x0 - 0.1, C.y0 - 0.1, C.x1 + 0.1, C.y1, 0, 32, 2); add({ x: cz.x, y: cz.y, w: cz.w, h: cz.h, texts: ['A hay chair. Hattie\'s idea. It is more comfortable than it looks, and it looks like a haystack.', 'It rustles every time you look at it. Possibly a hen is in there. Possibly Houdini.'] });
    // boots by the door
    var bk = P(0.5, 4.3, 0); shadowOn(g, 0.5, 4.3, 12, 4);
    [[0, '#4a3020'], [9, '#4a3020'], [20, '#6b4126']].forEach(function (b0, j) { R(g, bk[0] - 4 + b0[0], bk[1] - (j === 2 ? 8 : 12), j === 2 ? 6 : 8, j === 2 ? 8 : 12, OUT); R(g, bk[0] - 3 + b0[0], bk[1] - (j === 2 ? 7 : 11), j === 2 ? 4 : 6, j === 2 ? 7 : 11, b0[1]); R(g, bk[0] - 3 + b0[0], bk[1] - 2, j === 2 ? 4 : 6, 2, '#2a1810'); });
    add({ x: bk[0] - 8, y: bk[1] - 18, w: 34, h: 22, texts: ['A pair of muddy boots, a smaller pair of muddy boots, and a hen\'s boot. The hen has a boot. She is very proud.'] });
    var ch = W('R', 22 / 16, 0, 52); add({ x: ch[0] - 18, y: ch[1] - 18, w: 36, h: 32, kind: 'parch', texts: ['A chart of the animals\' names. Wool, Woollier, Mr. Fleece. Buttercup. Henrietta, Dot, Pepper. And "HOUDINI", underlined three times.'] });
    var po = W('R', 72 / 16, 0, 53); art.eggs['quay-brake-houdini-poster'] = { sx: po[0] + 14, sy: po[1] - 20 };
    add({ x: po[0] - 14, y: po[1] - 22, w: 28, h: 44, egg: 'quay-brake-houdini-poster', text: 'A hand-drawn wanted poster. "WANTED: HOUDINI. Last seen: everywhere. Answers to: nothing. Reward: one (1) cuddle."' });
    exitDoor(add, 'quay-brake', 'Back out to the Quay. A hen takes your place on the mat.');
    halo(gg, tp[0], tp[1] - 20, 40, '#ffc070', 0.3);
    L.finishKit(K);
    art.keepOut = [];
    ART_B = art; return art;
  }

  // ---- The cat's shut-up house ----
  var ART_K = null;
  function paintCat() {
    L.setGeom(GEOM);
    if (ART_K && !ART_K._freed) return ART_K;
    var K = L.roomKit({
      seed: 1717, door: { u0: DU },
      planks: ['#9a8aa8', '#827294', '#6a5c7c', '#5a4c6c', '#b4a4c0'],
      plaster: [['#dcd4e4', '#cfc6da', '#b8aec6'], ['#b8aec6', '#a89eb6', '#948aa4']],
      wains: { base: '#3a2a4a', panel: '#4a3a5c', hi: '#7a6a8c', lo: '#241a30', rail: '#b0a0c8', mid: '#3a2a4a' },
      rug: ovalRug(3.7, 2.4, 1.4, 1.0, ['#7a2a3a', '#c8a050', '#7a2a3a', '#e8dcc0']),
      decor: function (WR, WL) {
        // a visitor log with a very short tally
        WR.F(10, 40, 28, 24, WR.D('#4a3a2a')); WR.F(11, 41, 26, 22, WR.D('#f4ead0')); WR.F(13, 43, 20, 2, '#6a2a22'); WR.F(13, 48, 18, 1, '#8a7a6a'); WR.F(13, 52, 18, 1, '#8a7a6a'); WR.F(13, 56, 8, 1, '#8a7a6a'); WR.F(24, 55, 8, 4, '#c0392b');
        // the Treaty, on the left wall
        WL.F(7, 38, 30, 28, WL.D('#7a4c2a')); WL.F(8, 39, 28, 26, WL.D('#f0e0b0')); [43, 47, 51, 55].forEach(function (v) { WL.F(11, v, 22, 1, '#6a5a4a'); }); WL.F(26, 58, 6, 4, '#3a2a30'); WL.F(14, 59, 2, 2, '#3a2a30'); WL.F(17, 59, 2, 2, '#3a2a30'); WL.F(20, 59, 2, 2, '#3a2a30');
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
    // the throne: a velvet cushion on a stool, and the cat
    var T0 = { x0: 3.2, y0: 1.7, x1: 4.3, y1: 2.8 }; shadowOn(g, 3.75, 2.3, 24, 8);
    box(g, T0.x0 + 0.1, T0.y0 + 0.1, T0.x1 - 0.1, T0.y1 - 0.1, 0, 14, '#6a4a30', '#5a3a24', '#4a2c1c'); box(g, T0.x0, T0.y0, T0.x1, T0.y1, 14, 22, '#c0392b', '#9a2a22', '#7a1c18');
    var cp = P(3.75, 2.25, 22); R(g, cp[0] - 15, cp[1] - 1, 30, 1, '#f2c232');
    ell(g, cp[0], cp[1] - 12, 11, 12, OUT); ell(g, cp[0], cp[1] - 12, 10, 11, '#d88a3c'); ell(g, cp[0], cp[1] - 8, 6, 7, '#f2dcb0'); R(g, cp[0] - 8, cp[1] - 14, 2, 8, '#a8602a'); R(g, cp[0] + 6, cp[1] - 14, 2, 8, '#a8602a'); R(g, cp[0] - 3, cp[1] - 21, 6, 1, '#a8602a');
    ell(g, cp[0] - 1, cp[1] - 25, 8, 7, OUT); ell(g, cp[0] - 1, cp[1] - 25, 7, 6, '#d88a3c'); R(g, cp[0] - 8, cp[1] - 33, 4, 5, OUT); R(g, cp[0] - 7, cp[1] - 32, 2, 4, '#d88a3c'); R(g, cp[0] + 3, cp[1] - 33, 4, 5, OUT); R(g, cp[0] + 4, cp[1] - 32, 2, 4, '#d88a3c');
    R(g, cp[0] - 5, cp[1] - 27, 3, 2, '#7ad07a'); R(g, cp[0] + 1, cp[1] - 27, 3, 2, '#7ad07a'); R(g, cp[0] - 4, cp[1] - 27, 1, 2, '#1a1218'); R(g, cp[0] + 2, cp[1] - 27, 1, 2, '#1a1218'); R(g, cp[0] - 2, cp[1] - 23, 2, 1, '#e0707a');
    R(g, cp[0] - 5, cp[1] - 37, 11, 5, '#f2c232'); R(g, cp[0] - 5, cp[1] - 37, 2, 2, '#f2c232'); R(g, cp[0] - 1, cp[1] - 38, 2, 2, '#f2c232'); R(g, cp[0] + 4, cp[1] - 37, 2, 2, '#f2c232');   // a paper crown
    line(g, cp[0] + 10, cp[1] - 4, cp[0] + 18, cp[1] - 12, '#d88a3c'); line(g, cp[0] + 18, cp[1] - 12, cp[0] + 16, cp[1] - 22, '#d88a3c');
    art.catAt = [cp[0], cp[1] - 25];
    var tz = boxRect(T0.x0, T0.y0, T0.x1, T0.y1, 0, 44, 6);
    add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['The cat is in charge. It looks at you the way a cat looks at a very small bureaucrat.', 'A slow blink. This is, from a cat, a signed permit. You may stay for ten minutes.', 'The paper crown is on straight. Do not mention the crown.'] });
    // the mouse council: a thimble-sized table with tiny stools
    var mt = P(1.7, 0.7, 0); shadowOn(g, 1.7, 0.7, 9, 3);
    R(g, mt[0] - 7, mt[1] - 9, 14, 3, OUT); R(g, mt[0] - 6, mt[1] - 9, 12, 2, '#c89a64'); R(g, mt[0] - 5, mt[1] - 6, 2, 6, '#7a4c2a'); R(g, mt[0] + 4, mt[1] - 6, 2, 6, '#7a4c2a');
    [[-9, '#c8c4d0'], [10, '#8a7a6a'], [0, '#e8dcc0']].forEach(function (m, j) { var mx = mt[0] + m[0], my = mt[1] - (j === 2 ? 14 : 3); ell(g, mx, my, 3, 2, OUT); ell(g, mx, my, 2, 1, m[1]); R(g, mx + (j === 0 ? -3 : 2), my - 3, 2, 2, m[1]); });
    add({ x: mt[0] - 18, y: mt[1] - 20, w: 36, h: 24, texts: ['The mouse council meets here, in a quorum of three. The cat attends "as an observer". The mice have stopped asking it to leave.', 'The agenda is, in teeny letters: "1. The cat. 2. The cat\'s opinion. 3. Cheese."'] });
    // a food bowl and a scratching post
    var fb = P(5.4, 3.6, 0); shadowOn(g, 5.4, 3.6, 10, 3); ell(g, fb[0], fb[1] - 3, 8, 3, OUT); ell(g, fb[0], fb[1] - 3, 7, 2, '#8cc6dd'); R(g, fb[0] - 3, fb[1] - 5, 6, 1, '#f4f0e8'); R(g, fb[0] - 2, fb[1] - 4, 4, 1, '#8a92a8');
    add({ x: fb[0] - 10, y: fb[1] - 10, w: 20, h: 14, texts: ['A bowl with "THE CAT" painted on the side. Underneath, smaller: "(NOT A VISITOR)."'] });
    var sp = P(0.9, 4.4, 0); shadowOn(g, 0.9, 4.4, 9, 3); R(g, sp[0] - 5, sp[1] - 3, 10, 3, OUT); R(g, sp[0] - 4, sp[1] - 3, 8, 2, '#6a4a30'); R(g, sp[0] - 3, sp[1] - 26, 6, 24, OUT); R(g, sp[0] - 2, sp[1] - 25, 4, 22, '#c8a870'); for (i = 0; i < 9; i++) R(g, sp[0] - 2, sp[1] - 24 + i * 2.5, 4, 1, '#a88850');
    add({ x: sp[0] - 8, y: sp[1] - 28, w: 16, h: 32, texts: ['A scratching post, shredded to the shape of a small and angry hurricane.'] });
    // the visitor log and the treaty
    var lg = W('R', 24 / 16, 0, 52); add({ x: lg[0] - 18, y: lg[1] - 18, w: 36, h: 32, texts: ['The visitor log. "TODAY: 0. YESTERDAY: 0. THE DAY BEFORE: 0. (A CAT-SHAPED EXCEPTION: 1)." You are number one. Not zero.'] });
    var tr = W('L', 1.4, 0, 52); art.eggs['quay-cat-treaty'] = { sx: tr[0] + 22, sy: tr[1] - 22 };
    add({ x: tr[0] - 24, y: tr[1] - 24, w: 48, h: 44, egg: 'quay-cat-treaty', text: 'A treaty. "Clause 1: the cat is in charge. Clause 2: see clause 1." It is signed with one big paw print and, smaller, seven mouse paws.' });
    exitDoor(add, 'quay-cat', 'Back out to the Quay. The door shuts itself. Firmly.');
    halo(gg, cp[0], cp[1] - 20, 44, '#ffc070', 0.25);
    L.finishKit(K);
    art.keepOut = [];
    ART_K = art; return art;
  }

  // ---- people for the four houses ----
  var MAUDIE = looks({ key: 'q-maudie', skin: 0xe8b890, hair: 0xd8d4d0, dress: 0x6a7a9a, hem: 0x4a5a7a, shawl: 0xd9483f, hat: 0x8a6a4a, glasses: true });
  var OTTILIE = looks({ key: 'q-ottilie', skin: 0xe2ac7e, hair: 0x5a3a24, dress: 0xecd078, hem: 0xc8a840, shawl: 0xd9483f, hat: 0xd9483f, short: true });
  var HOLLIS = looks({ key: 'q-hollis', skin: 0xd09a70, hair: 0x8a5a34, dress: 0x7a5a3a, hem: 0x5a3a22, shawl: 0x4f86e0, hat: 0xd8b450, beard: 0x8a5a34, wide: true });
  var HATTIE = looks({ key: 'q-hattie', skin: 0xe2ac7e, hair: 0xb4581e, dress: 0xd9483f, hem: 0xa03a30, shawl: 0x3aa69c, hat: 0x3aa69c, short: true });
  room({
    key: 'quay-maudie', title: 'Maudie\'s Cottage', sub: 'A net-mender\'s loft on the Quay', subClosed: 'Empty. The nets are waiting.', paint: paintMaudie,
    closed: function (sc, t) { return !home('maudie', t); },
    windowLine: function () { return 'Through the window: the river, and a net on the pier that is gently mending itself. Maudie says it is not. It is.'; },
    people: [{
      name: 'Maudie Marl', role: 'Net-mender', look: MAUDIE, leaveAct: 'Heading out to the nets', awayAct: 'Out on the pier with her nets',
      present: function (t) { return home('maudie', t); }, start: function (t) { return nightOf(t) ? 'bed' : 'frame'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 3.9, face: 'down', act: 'Looking for her other needle', wait: [600, 900] },
        frame: { x: 3.3, y: 1.15, face: 'up', anim: 'weave', act: 'Mending a net, one knot at a time', wait: [8000, 12000] },
        table: { x: 3.65, y: 3.75, face: 'up', anim: 'sit', act: 'Having tea and not mentioning the cake', wait: [7000, 10000] },
        floats: { x: 5.0, y: 2.4, face: 'right', anim: 'reach', act: 'Sorting floats by mood', wait: [4000, 6000] },
        bed: { x: 1.75, y: 1.1, face: 'left', anim: 'sit', act: 'Asleep, dreaming of a perfect knot', wait: [12000, 18000] } },
      edges: { door: ['mid'], mid: ['door', 'frame', 'table', 'floats', 'bed'], frame: ['mid', 'floats'], table: ['mid'], floats: ['mid', 'frame'], bed: ['mid'] },
      next: function (at, t) { if (nightOf(t)) return 'bed'; var pool = ['frame', 'frame', 'table', 'floats'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        frame: ['Over, under, through. Gerald is a tricky one.'], table: ['Tea. And a crumb. For purposes unknown.'], floats: ['Red is for bold. Brown is for sulking. This one is for me.'],
        bed: ['Zzz... forty knots a minute... forty-one...'], mid: ['Mind the net. It bites.'],
        click: ['Come in, come in, mind the nets. They have opinions.', 'Corwin brings me the holes. I mend them. The fish are rather cross about the whole arrangement.'],
        arrive: ['Home. Nets mended, fish insulted.'], leave: ['Off to the pier. The nets will not mend themselves. (They try.)']
      }
    }]
  });
  room({
    key: 'quay-nettle', title: 'The Nettles\' House', sub: 'Ottilie\'s home on the Quay', subClosed: 'Empty. The swing is still swinging.', paint: paintNettle,
    closed: function (sc, t) { return !home('ottilie', t); },
    windowLine: function () { return 'Through the window: a duck on the step, looking in. It is a regular. It has a cushion.'; },
    build: function (sc) { ambience(sc, 'cottage'); sc.steam = 1200; sc.zz = 1600; },
    people: [{
      name: 'Ottilie Nettle', role: 'A child of the Quay', look: OTTILIE, leaveAct: 'Off to see the ducks', awayAct: 'Out on the Quay, with the ducks',
      present: function (t) { return home('ottilie', t); }, start: function (t) { return nightOf(t) ? 'bed' : 'swing'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 4.2, face: 'down', act: 'Hopping about', wait: [500, 800] },
        swing: { x: 3.7, y: 2.4, face: 'up', anim: 'sit', act: 'Swinging, loudly, indoors', wait: [7000, 10000] },
        boats: { x: 3.5, y: 3.8, face: 'down', anim: 'reach', act: 'Commanding the toy fleet', wait: [6000, 9000] },
        map: { x: 1.9, y: 1.7, face: 'left', anim: 'read', act: 'Adding "more ducks" to her map', wait: [5000, 7000] },
        bed: { x: 1.75, y: 1.0, face: 'left', anim: 'sit', act: 'Asleep, with her ducks sorted by importance', wait: [12000, 18000] } },
      edges: { door: ['mid'], mid: ['door', 'swing', 'boats', 'map', 'bed'], swing: ['mid'], boats: ['mid'], map: ['mid', 'bed'], bed: ['mid', 'map'] },
      next: function (at, t) { if (nightOf(t)) return 'bed'; var pool = ['swing', 'boats', 'map'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        swing: ['Higher! Higher! The ceiling is only a suggestion!'], boats: ['Fire! No, not at Corwin. At the cat. No. At the sofa.'], map: ['"Here be ducks." Also "here be more ducks." Also "ducks, probably."'],
        bed: ['Zzz... ducks... in a line... zzz.'], mid: ['I am a pirate. Also a queen. Also a duck.'],
        click: ['Hello! Do you like ducks? Say yes. Say yes.', 'Mum says I am not allowed to swing on the beam. The beam says it is fine.'],
        arrive: ['Home! Is it tea yet? It is always tea.'], leave: ['Off to see the ducks! Back for tea. Probably.']
      }
    }]
  });
  room({
    key: 'quay-brake', title: 'The Brakes\' Farmhouse', sub: 'Hollis and Hattie\'s, on the Quay', subClosed: 'Empty. The stew is nearly ready.', paint: paintBrake,
    closed: function (sc, t) { return !home('hollis', t) && !home('hattie', t); },
    windowLine: function () { return 'Through the window: the barn, the pens, and a hen sitting on the fence looking back at the house. It is Houdini. She is plotting.'; },
    people: [{
      name: 'Hollis Brake', role: 'Farmer', look: HOLLIS, leaveAct: 'Heading out to the farm', awayAct: 'Out on the farm',
      present: function (t) { return home('hollis', t); }, start: function (t) { return nightOf(t) ? 'bed' : 'range'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.2, y: 3.9, face: 'down', act: 'Looking for his other boot', wait: [600, 900] },
        range: { x: 2.9, y: 1.3, face: 'up', anim: 'brew', act: 'Stirring a stew that is nearly ready', wait: [7000, 10000] },
        table: { x: 3.6, y: 3.7, face: 'up', anim: 'sit', act: 'Counting hens (again)', wait: [7000, 10000] },
        boots: { x: 1.0, y: 4.0, face: 'down', anim: 'reach', act: 'Choosing the correct muddy boots', wait: [4000, 5000] },
        bed: { x: 1.8, y: 1.1, face: 'left', anim: 'sit', act: 'Asleep, with a pitchfork nearby, just in case', wait: [12000, 18000] } },
      edges: { door: ['mid'], mid: ['door', 'range', 'table', 'boots', 'bed'], range: ['mid'], table: ['mid'], boots: ['mid'], bed: ['mid'] },
      next: function (at, t) { if (nightOf(t)) return 'bed'; var pool = ['range', 'table', 'boots'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        range: ['Stir, stir. It is nearly ready. It has been nearly ready since breakfast.'], table: ['Three hens, and a half. The half is Houdini. Nobody knows which half.'], boots: ['Muddy. Muddier. The muddy one.'],
        bed: ['Zzz... sheep... one, two... Woollier, jump the fence... zzz.'], mid: ['Mind the hay. It is everywhere. It is a lifestyle.'],
        click: ['Come in, come in. Do not sit on the hay chair. Hattie says it is hers, and it is.', 'I wanted a cow on the door knocker. Hattie won the vote. A fish. A FISH. On a farm.'],
        arrive: ['In from the farm. The cow is happy. The hens are not. They are never.'], leave: ['Off to the farm. If a hen is in the house, it is not my hen.']
      }
    }, {
      name: 'Hattie Brake', role: 'The farmer\'s daughter', look: HATTIE, leaveAct: 'Off to feed the chickens', awayAct: 'Out on the farm, chasing Houdini',
      present: function (t) { return home('hattie', t); }, start: function (t) { return nightOf(t) ? 'chair' : 'table'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.5, y: 4.3, face: 'down', act: 'Looking for Houdini', wait: [500, 800] },
        table: { x: 3.6, y: 2.0, face: 'down', anim: 'read', act: 'Writing a plan to farm the whole forest, with permission from the trees', wait: [8000, 12000] },
        chair: { x: 5.45, y: 3.5, face: 'up', anim: 'sit', act: 'Sitting in her hay chair, keeping watch for Houdini', wait: [10000, 14000] },
        chart: { x: 2.0, y: 0.9, face: 'up', anim: 'reach', act: 'Updating the animals\' name chart', wait: [4000, 5000] } },
      edges: { door: ['mid'], mid: ['door', 'table', 'chair', 'chart'], table: ['mid'], chair: ['mid'], chart: ['mid', 'table'] },
      next: function (at, t) { if (nightOf(t)) return 'chair'; var pool = ['table', 'chair', 'chart'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        table: ['Chapter one: ask the trees nicely. Chapter two: bring a biscuit.'], chair: ['Quiet. If Houdini comes back, she will try to sit here. She will fail.'], chart: ['Wool. Woollier. Mr. Fleece. Buttercup. Henrietta. Dot. Pepper. Houdini. Houdini?'],
        mid: ['Have you seen a very smug hen?'],
        click: ['Hi! I named all the animals. Even the ones that bite.', 'One day I will farm the whole forest. With permission from the trees. I am writing to them.'],
        arrive: ['In for lunch. Houdini is on the roof. Do not look.'], leave: ['Off to find Houdini. And feed the others. Mostly find Houdini.']
      }
    }]
  });
  room({
    key: 'quay-cat', title: 'The Cat\'s House', sub: 'A shut-up cottage, in new management', subClosed: 'Closed. The cat is in a meeting.', paint: paintCat,
    closed: function () { return false; },
    windowLine: function () { return 'Through the window: the Quay, very small, as seen by someone who owns it.'; },
    build: function (sc) { ambience(sc, 'cottage'); sc.steam = 1200; sc.zz = 1600; },
    people: []
  });
  // =====================================================================================================
  // v29: the red barn on the Quay farm (Hollis and Hattie, at set times: GW.North.life.inBarn). Opened from the barn doors.
  // A hay loft with a ladder (Moss the loft cat sits in the loft door), two stalls (Buttercup's, empty: she prefers the paddock),
  // a butter churn, a feed bin, tack on pegs, and Houdini's nest box with a broken latch. Eggs: barn-loft-cat, barn-houdini-latch.
  // =====================================================================================================
  var BN = { LOFT: { x0: 0, y0: 0, x1: 2.2, y1: 1.8, z: 54 }, BALES: { x0: 0.2, y0: 0.2, x1: 1.6, y1: 1.3 }, STALLS: [2.9, 3.95, 5.0], STALLY: 1.4,
             NEST: { x0: 5.15, y0: 0, x1: 5.95, y1: 0.7, z0: 20, z1: 44 }, CHURN: [3.9, 2.4], BIN: { x0: 4.6, y0: 3.6, x1: 5.4, y1: 4.2 }, LADDER: 2.38 };
  var ART_BN = null;
  function barnIn(id, t) {
    try { if (GW.North && GW.North.life && GW.North.life.inBarn) return !!GW.North.life.inBarn(id, t); } catch (e) { /* fall back */ }
    t = tm(t); return id === 'hollis' ? ((t >= 0.255 && t < 0.31) || (t >= 0.62 && t < 0.66)) : ((t >= 0.34 && t < 0.40) || (t >= 0.665 && t < 0.70));
  }
  function paintBarn() {
    L.setGeom(GEOM);
    if (ART_BN && !ART_BN._freed) return ART_BN;
    var RED = ['#b8433a', '#a03a32', '#8a2f2a', '#d0584a'];
    var K = L.roomKit({
      seed: 2929, door: { u0: DU }, noWindow: true,
      floorFn: function (ix, iy, x, y) {                                   // packed earth with scattered straw; straw bedding in the stalls
        var c = ((x * 13 + y * 7) % 9) < 2 ? '#a88a5a' : ((x * 5 + y * 11) % 7) < 1 ? '#7a6040' : '#9a7c50';
        if (((x * 3 + y * 17) % 23) === 0 || (iy < BN.STALLY && ix > BN.STALLS[0] && ix < BN.STALLS[2] && ((x + y * 3) % 4) < 2)) c = '#e0c470';
        return c;
      },
      wallPaint: function (F, D, len, lit, r2) {                         // vertical red boards with dark seams and a white rail
        var WHt = 100, i, k;
        F(0, 0, len, WHt, D(RED[0]));
        for (i = 0; i < len; i += 7) { F(i, 0, 1, WHt, D(RED[2])); F(i + 1, 0, 1, WHt, D(RED[3])); }
        for (i = 0; i < len * 3; i++) F(r2() * len | 0, r2() * WHt | 0, 1, 1, D(RED[r2() < 0.5 ? 1 : 2]));
        F(0, 0, len, 3, D('#5a2a24')); F(0, 26, len, 2, D('#f2e8d8')); F(0, 25, len, 1, D('#c8b8a0'));
        F(0, WHt - 6, len, 6, D('#6a3a2a')); F(0, WHt - 6, len, 1, D('#4a2a1e'));
      },
      decor: function (WR, WL) {
        // the loft door, high on the right wall: an opening onto the sky (Moss the cat sits in it; a sprite)
        WR.F(16, 58, 26, 30, WR.D('#4a2a1e')); WR.F(18, 60, 22, 26, '#9ad0f0'); WR.F(18, 76, 22, 10, '#c8e6f8'); WR.F(18, 60, 22, 4, '#7aa860');
        WR.F(28, 60, 1, 26, '#6a4a30'); WR.F(16, 88, 26, 3, WR.D('#f2e8d8'));
        // name boards over the two stalls
        [BN.STALLS[0] * 16 + 4, BN.STALLS[1] * 16 + 4].forEach(function (u) { WR.F(u, 38, 26, 8, WR.D('#6a4a30')); WR.F(u + 1, 39, 24, 6, WR.D('#f2e8d8')); WR.F(u + 3, 43, 18, 1, '#6a2a22'); WR.F(u + 3, 41, 12, 1, '#6a2a22'); });
        // a small sign over Houdini's nest box
        WR.F(BN.NEST.x0 * 16 + 1, 50, 12, 7, WR.D('#e8d0a0')); WR.F(BN.NEST.x0 * 16 + 2, 54, 9, 1, '#6a2a22'); WR.F(BN.NEST.x0 * 16 + 2, 52, 6, 1, '#6a2a22');
        // tack on pegs on the left wall: a harness, a bridle, a coil of rope
        [[16, '#5a3a24'], [24, '#3a2a1e'], [32, '#c8a060']].forEach(function (h, j) {
          WL.F(h[0], 52, 2, 2, WL.D(IRON[1]));
          if (j === 0) { WL.F(h[0] - 3, 36, 2, 16, WL.D(h[1])); WL.F(h[0] + 3, 36, 2, 16, WL.D(h[1])); WL.F(h[0] - 3, 36, 8, 2, WL.D(h[1])); WL.F(h[0] - 1, 40, 3, 3, WL.D('#d8c070')); }
          else if (j === 1) { WL.F(h[0] - 2, 40, 6, 12, WL.D(h[1])); WL.F(h[0] - 1, 42, 4, 8, WL.D(RED[0])); WL.F(h[0], 44, 2, 2, WL.D('#d8c070')); }
          else { for (var r = 0; r < 4; r++) WL.F(h[0] - 4 + r, 38 + r * 3, 8 - r * 2, 2, WL.D(h[1])); }
        });
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i, j;
    var HAY = ['#f0d070', '#d8b450', '#b8923a'];
    function bale(x0, y0, x1, y1, z0, z1) { box(g, x0, y0, x1, y1, z0, z1, HAY[0], HAY[1], HAY[2]); var a = P(x0, y1, (z0 + z1) / 2), b = P(x1, y1, (z0 + z1) / 2), c2 = P(x1, y0, (z0 + z1) / 2); line(g, a[0], a[1], b[0], b[1], '#8a5a2a'); line(g, b[0], b[1], c2[0], c2[1], '#8a5a2a'); }
    // ---- hay bales under the loft (two layers)
    var BB = BN.BALES; shadowOn(g, 0.9, 0.8, 24, 9);
    bale(BB.x0, BB.y0, BB.x0 + 0.7, BB.y1, 0, 14); bale(BB.x0 + 0.72, BB.y0, BB.x1, BB.y1, 0, 14); bale(BB.x0 + 0.3, BB.y0, BB.x0 + 1.0, BB.y1 - 0.1, 14, 28);
    var bbz = boxRect(BB.x0, BB.y0, BB.x1, BB.y1, 0, 30, 2); add({ x: bbz.x, y: bbz.y, w: bbz.w, h: bbz.h, texts: ['Hay bales, stacked "neatly". One has a hen-shaped dent in it.', 'The bales are labelled by month. This one says "AUGUST (GOOD)".'] });
    // ---- the loft: a platform on posts, hay heaped on top, a ladder up
    var LF = BN.LOFT;
    [[LF.x1 - 0.08, LF.y1 - 0.08], [LF.x1 - 0.08, 0.05], [0.05, LF.y1 - 0.08]].forEach(function (q) { box(g, q[0] - 0.06, q[1] - 0.06, q[0] + 0.06, q[1] + 0.06, 0, LF.z, '#8a5a34', '#7a4c2a', '#5e3a22'); });
    box(g, LF.x0, LF.y0, LF.x1, LF.y1, LF.z, LF.z + 4, '#a8744a', '#8a5a34', '#6e4426');
    for (i = 0; i < 9; i++) { var hq = P(0.3 + (i % 3) * 0.6, 0.3 + Math.floor(i / 3) * 0.5, LF.z + 4); ell(g, hq[0], hq[1] - 3, 12, 6, HAY[2]); ell(g, hq[0], hq[1] - 4, 11, 5, HAY[1]); ell(g, hq[0] - 2, hq[1] - 6, 6, 2, HAY[0]); }
    for (i = 0; i < 18; i++) { var sp = P(LF.x1 - 0.05, 0.1 + i * 0.095, LF.z + 4); R(g, sp[0], sp[1] - 1, 1, 3 + (i % 3), HAY[i % 2]); }   // straw hanging over the edge
    var la = BN.LADDER;
    [0.95, 1.35].forEach(function (yy) { var a0 = P(la, yy, 0), a1 = P(LF.x1, yy, LF.z + 4); line(g, a0[0], a0[1], a1[0], a1[1], '#6e4426'); line(g, a0[0] + 1, a0[1], a1[0] + 1, a1[1], '#a8744a'); });
    for (i = 1; i < 8; i++) { var k0 = i / 8, z0 = (LF.z + 4) * k0, xx = la + (LF.x1 - la) * k0, r0 = P(xx, 0.95, z0), r1 = P(xx, 1.35, z0); line(g, r0[0], r0[1], r1[0], r1[1], '#c08a58'); }
    var lz = boxRect(LF.x0, LF.y0, LF.x1, LF.y1, LF.z - 6, LF.z + 16, 2); add({ x: lz.x, y: lz.y, w: lz.w, h: lz.h, texts: ['The hay loft. Hattie says it is "the best room on the farm". It is not technically a room.', 'A ladder up to the loft. The third rung has been "about to be fixed" for two summers.'] });
    // ---- the stalls (partitions with a top rail; straw inside)
    BN.STALLS.forEach(function (sx) { box(g, sx - 0.05, 0, sx + 0.05, BN.STALLY, 0, 30, '#a8744a', '#8a5a34', '#6e4426'); box(g, sx - 0.07, BN.STALLY - 0.08, sx + 0.07, BN.STALLY, 0, 34, '#c08a58', '#a8744a', '#8a5a34'); });
    var s0 = boxRect(BN.STALLS[0], 0, BN.STALLS[1], BN.STALLY, 0, 30, 2), s1 = boxRect(BN.STALLS[1], 0, BN.STALLS[2], BN.STALLY, 0, 30, 2);
    add({ x: s0.x, y: s0.y, w: s0.w, h: s0.h, texts: ['Buttercup\'s stall. Clean straw, a name board, a hay net. Buttercup prefers the paddock. She visits the stall to disapprove of it.', 'A note on the board: "BUTTERCUP. Do not sing to her. She has heard you."'] });
    add({ x: s1.x, y: s1.y, w: s1.w, h: s1.h, texts: ['The winter stall for the sheep. The board says "WOOL, WOOLLIER, MR. FLEECE". Mr. Fleece has chewed his name.', 'Spare straw, a bucket, and one sheep-shaped dent in the bedding.'] });
    // ---- the butter churn
    var ch = BN.CHURN; shadowOn(g, ch[0], ch[1], 9, 4);
    for (j = 0; j < 22; j++) { var cp = P(ch[0], ch[1], j); ell(g, cp[0], cp[1], 7, 3, j % 7 === 0 ? '#5a4a3a' : j < 1 ? '#6e4426' : '#a8744a'); }
    var ct = P(ch[0], ch[1], 22); ell(g, ct[0], ct[1], 7, 3, '#c08a58'); R(g, ct[0], ct[1] - 16, 2, 16, '#8a5a34'); R(g, ct[0] - 3, ct[1] - 17, 8, 2, '#a8744a');
    add({ x: ct[0] - 10, y: ct[1] - 18, w: 20, h: 42, texts: ['A butter churn. Hollis churns. Hattie supervises. The butter is "nearly ready", like the stew.'] });
    // ---- the feed bin
    var B = BN.BIN; shadowOn(g, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, 18, 6); box(g, B.x0, B.y0, B.x1, B.y1, 0, 18, '#a8744a', '#8a5a34', '#6e4426'); box(g, B.x0 - 0.04, B.y0 - 0.04, B.x1 + 0.04, B.y1 + 0.04, 18, 21, '#c08a58', '#a8744a', '#8a5a34');
    var bl = P((B.x0 + B.x1) / 2, B.y1, 10); R(g, bl[0] - 6, bl[1] - 3, 12, 5, '#e8dcc0'); R(g, bl[0] - 4, bl[1] - 2, 8, 1, '#6a2a22');
    var bz2 = boxRect(B.x0, B.y0, B.x1, B.y1, 0, 22, 2); add({ x: bz2.x, y: bz2.y, w: bz2.w, h: bz2.h, texts: ['A feed bin labelled "CORN. NOT FOR HOUDINI." Someone has added, in a different hand: "TOO LATE."'] });
    // ---- Houdini's nest box on legs against the right wall (its door is a sprite: it swings open for the egg)
    var N = BN.NEST; shadowOn(g, (N.x0 + N.x1) / 2, 0.45, 14, 5);
    [[N.x0 + 0.06, N.y1 - 0.06], [N.x1 - 0.06, N.y1 - 0.06]].forEach(function (q) { box(g, q[0] - 0.04, q[1] - 0.04, q[0] + 0.04, q[1] + 0.04, 0, N.z0, '#8a5a34', '#7a4c2a', '#5e3a22'); });
    box(g, N.x0, N.y0, N.x1, N.y1, N.z0, N.z1, '#c08a58', '#a8744a', '#8a5a34');
    var nh = P((N.x0 + N.x1) / 2, N.y1, (N.z0 + N.z1) / 2); R(g, nh[0] - 6, nh[1] - 6, 12, 10, '#2a1a14'); for (i = 0; i < 5; i++) R(g, nh[0] - 5 + i * 2, nh[1] + 1, 2, 2, HAY[i % 2]);
    art.nestAt = [nh[0], nh[1]];
    // ---- a lantern on the cross-beam, and its warm pool
    var ln = P(4.6, 3.3, 76); line(g, ln[0], ln[1] - 14, ln[0], ln[1] - 4, IRON[1]); R(g, ln[0] - 3, ln[1] - 4, 7, 8, OUT); R(g, ln[0] - 2, ln[1] - 3, 5, 6, '#ffd060'); R(g, ln[0] - 1, ln[1] - 2, 3, 3, '#fff4b0');
    halo(gg, ln[0], ln[1], 90, '#ffc070', 0.32); var fl = P(4.6, 3.3, 0); halo(gg, fl[0], fl[1], 70, '#ffb860', 0.22);
    add({ x: ln[0] - 8, y: ln[1] - 16, w: 16, h: 22, texts: ['A lantern on the cross-beam. Dunstan lights it on his round. Nobody asked him to. He insists.'] });
    // ---- the loft door (Moss the cat is a sprite there) and the tack pegs
    var ld = W('R', 29 / 16, 0, 60); art.catAt = [ld[0], ld[1]];
    art.eggs['barn-loft-cat'] = { sx: ld[0] + 9, sy: ld[1] - 16 }; art.eggs['barn-houdini-latch'] = { sx: nh[0] + 9, sy: nh[1] - 4 };
    var tk = W('L', 24 / 16, 0, 44); add({ x: tk[0] - 18, y: tk[1] - 12, w: 36, h: 24, texts: ['Tack on pegs: a harness for a horse the farm does not have yet ("one day"), a bridle, and a coil of rope.', 'A peg labelled "HATTIE\'S LASSO". It has never caught anything. Houdini has been lassoed by nothing, eleven times.'] });
    exitDoor(add, 'quay-barn', 'Back out to the farmyard. Moss watches you go, unimpressed.');
    L.finishKit(K);
    art.keepOut = [];
    ART_BN = art; return art;
  }
  var CAT_LINES = ['Moss, the loft cat, sitting in the loft door. She owns the barn. The farm is on loan.', 'Moss blinks at you, very slowly. This is either love or a warning.'];
  function barnBuild(sc, art) {
    ambience(sc, 'cottage');
    var A = sc.A, T0 = 'gwi-barn-', cr = L.crisp, ca = art.catAt, f, k;
    // Moss: a grey tabby sitting in the loft door, tail swishing (two frames)
    var cc = mk(32, 16), q = cc.g;
    for (f = 0; f < 2; f++) {
      var bx = f * 16;
      R(q, bx + 3, 6, 9, 9, OUT); R(q, bx + 4, 7, 7, 8, '#8a8a92'); R(q, bx + 5, 9, 2, 5, '#6a6a72'); R(q, bx + 8, 9, 2, 5, '#6a6a72');
      R(q, bx + 4, 1, 7, 6, OUT); R(q, bx + 5, 2, 5, 5, '#9a9aa2'); R(q, bx + 4, 0, 2, 2, OUT); R(q, bx + 9, 0, 2, 2, OUT); R(q, bx + 6, 4, 1, 1, '#c8d040'); R(q, bx + 8, 4, 1, 1, '#c8d040');
      if (f === 0) { R(q, bx + 11, 12, 3, 2, OUT); R(q, bx + 13, 9, 2, 4, OUT); R(q, bx + 13, 10, 1, 2, '#8a8a92'); } else { R(q, bx + 11, 13, 4, 2, OUT); R(q, bx + 14, 11, 2, 3, OUT); }
    }
    sc.frames(cr(sc, T0 + 'cat', cc.c), 2, 16, 16);
    var bc = mk(18, 12); R(bc.g, 0, 0, 18, 12, OUT); R(bc.g, 1, 1, 16, 10, '#d8b450'); R(bc.g, 1, 1, 16, 3, '#f0d070'); R(bc.g, 1, 6, 16, 1, '#8a5a2a'); cr(sc, T0 + 'bale', bc.c);
    var dc = mk(14, 12); R(dc.g, 0, 0, 14, 12, OUT); R(dc.g, 1, 1, 12, 10, '#c08a58'); R(dc.g, 1, 5, 12, 1, '#8a5a34'); R(dc.g, 11, 4, 2, 3, IRON[1]); cr(sc, T0 + 'door', dc.c);
    var pc = mk(26, 40); for (k = 0; k < 6; k++) { var px = 6 + (k % 2) * 8, py = 36 - k * 7; R(pc.g, px, py, 1, 3, '#5a3020'); R(pc.g, px - 2, py - 2, 1, 2, '#5a3020'); R(pc.g, px + 2, py - 2, 1, 2, '#5a3020'); } cr(sc, T0 + 'prints', pc.c);
    var st = sc.barn = { catTaps: 0, bale: null, nestT: 0, f: 0, ft: 0 };
    st.cat = A(sc.add.image(ca[0], ca[1], T0 + 'cat', 'f0').setOrigin(0.5, 1).setDepth(4));
    st.baleImg = A(sc.add.image(0, 0, T0 + 'bale').setOrigin(0.5, 1).setDepth(400).setVisible(false));
    var na = art.nestAt;
    st.door = A(sc.add.image(na[0], na[1] + 5, T0 + 'door').setOrigin(0.5, 1).setDepth(6));
    st.prints = A(sc.add.image(na[0] + 4, na[1] - 12, T0 + 'prints').setOrigin(0.5, 1).setDepth(3).setVisible(false));
    sc.dyn.push(function (ax, ay) {
      var c = st.cat;
      if (ax > c.x - 9 && ax < c.x + 9 && ay > c.y - 17 && ay < c.y + 1) {
        return { kind: 'static', s: { x: c.x - 9, y: c.y - 17, w: 18, h: 18, fn: function () { catTap(sc); }, texts: CAT_LINES, i: st.catTaps % 2 } };
      }
      var d = st.door;
      if (ax > d.x - 9 && ax < d.x + 9 && ay > d.y - 14 && ay < d.y + 2) {
        return { kind: 'static', s: { x: d.x - 9, y: d.y - 14, w: 18, h: 16, egg: 'barn-houdini-latch', fn: function () { st.nestT = 6000; L.sfx('door'); },
          text: 'Houdini\'s nest box. The latch is "broken". The door swings open: empty. A trail of tiny hen footprints goes straight up the wall.' } };
      }
      return null;
    });
  }
  function catTap(sc) {
    var st = sc.barn; st.catTaps++;
    if (st.catTaps < 3 || st.bale) return;
    st.catTaps = 0;
    var hol = (sc.people || []).filter(function (v) { return v.pd && v.pd.name === 'Hollis Brake' && !v.away && v.alpha > 0.5; })[0];
    var tgt = hol ? P(hol.x, hol.y, 0) : P(2.6, 2.1, 0);
    st.bale = { x: tgt[0], y1: tgt[1] - (hol ? 30 : 0), y: Math.min(tgt[1] - 120, sc.art.catAt[1]), v: 0, hit: false, hol: hol, t: 0 };
    L.sfx('click');
    if (sc.findEgg) sc.findEgg('barn-loft-cat');
  }
  function barnTick(sc, dt) {
    if (sc.closing && sc.ambOff) sc.ambOff();
    var st = sc.barn; if (!st) return;
    st.ft += dt; if (st.ft > 700) { st.ft = 0; st.f = 1 - st.f; } st.cat.setFrame('f' + st.f);
    var b = st.bale;
    if (b) {
      b.t += dt;
      if (!b.hit) {
        b.v += dt * 0.0012; b.y += b.v * dt;
        if (b.y >= b.y1) { b.y = b.y1; b.hit = true; b.t = 0; L.sfx('click');
          if (b.hol && sc.sayP) sc.sayP(b.hol, 'MOSS. ...Thank you, Moss. Very helpful.'); else sc.say('A hay bale thumps down from the loft, narrowly missing nobody. Moss looks pleased.'); }
      }
      st.baleImg.setVisible(true).setPosition(Math.round(b.x), Math.round(b.y)).setAlpha(b.hit ? Math.max(0, 1 - b.t / 2500) : 1);
      if (b.hit && b.t > 2500) { st.bale = null; st.baleImg.setVisible(false); }
    }
    if (st.nestT > 0) st.nestT -= dt;
    var open = st.nestT > 0; st.door.setScale(open ? 0.35 : 1, 1).setPosition(sc.art.nestAt[0] + (open ? -7 : 0), sc.art.nestAt[1] + 5); st.prints.setVisible(open);
  }
  room({
    key: 'quay-barn', title: 'The Red Barn', sub: 'The Brakes\' barn, on the Quay farm', subClosed: 'Just the hay, and Moss.', paint: paintBarn,
    closed: function () { return false; },
    windowLine: function () { return 'Through the loft door: sky, and the tops of the apple trees on the hill.'; },
    build: barnBuild, tick: barnTick,
    people: [{
      name: 'Hollis Brake', role: 'Farmer', look: HOLLIS, leaveAct: 'Heading back out to the fields', awayAct: 'Out on the farm (or at home)',
      present: function (t) { return barnIn('hollis', t); }, start: function () { return 'churn'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 3.4, face: 'down', act: 'Stamping the mud off', wait: [600, 900] },
        stall: { x: 3.4, y: 1.8, face: 'up', anim: 'reach', act: 'Mucking out Buttercup\'s stall (she is in the paddock, supervising)', wait: [7000, 10000] },
        churn: { x: 3.9, y: 2.95, face: 'up', anim: 'brew', act: 'Churning the butter', wait: [8000, 11000] },
        hay: { x: 2.75, y: 1.6, face: 'up', anim: 'reach', act: 'Forking hay down from the loft', wait: [6000, 9000] },
        tack: { x: 0.65, y: 1.95, face: 'left', anim: 'reach', act: 'Oiling a harness for a horse they do not have yet', wait: [5000, 7000] } },
      edges: { door: ['mid'], mid: ['door', 'churn', 'hay', 'tack'], churn: ['mid', 'stall'], stall: ['churn', 'hay'], hay: ['mid', 'stall'], tack: ['mid'] },
      next: function (at) { var pool = ['stall', 'churn', 'hay', 'tack'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        stall: ['Buttercup will not use her stall. She will inspect it. Every day.'], churn: ['Churn, churn. The butter is nearly ready. Like the stew.'],
        hay: ['One forkful for Buttercup, one for the sheep, one for Moss to sit on.'], tack: ['A harness. For a horse. One day. Hattie has already named it.'],
        mid: ['Mind the straw. And the cat. Mostly the cat.'],
        click: ['Welcome to the barn! Do not look Moss in the eye. She takes it personally.', 'Every farm needs a barn cat. This barn has a cat that needs a farm.'],
        arrive: ['Morning, barn. Morning, Moss.'], leave: ['Right. Back to the fields.']
      }
    }, {
      name: 'Hattie Brake', role: 'The farmer\'s daughter', look: HATTIE, leaveAct: 'Off to find Houdini', awayAct: 'Out on the farm (or at home)',
      present: function (t) { return barnIn('hattie', t); }, start: function () { return 'pitch'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 3.9, face: 'down', act: 'Looking for Houdini behind the bin', wait: [500, 800] },
        pitch: { x: 1.9, y: 2.35, face: 'up', anim: 'reach', act: 'Forking hay into the barrow', wait: [7000, 10000] },
        nest: { x: 5.5, y: 1.2, face: 'up', anim: 'reach', act: 'Checking Houdini\'s nest box (empty, as usual)', wait: [4000, 6000] },
        feed: { x: 5.0, y: 3.3, face: 'down', anim: 'reach', act: 'Scooping corn from the feed bin', wait: [5000, 7000] } },
      edges: { door: ['mid'], mid: ['door', 'pitch', 'feed'], pitch: ['mid'], feed: ['mid', 'nest'], nest: ['feed'] },
      next: function (at) { var pool = ['pitch', 'nest', 'feed'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        pitch: ['Hay, hay, hay. I am going to be very strong. Stronger than Ser Bram. Maybe.'], nest: ['Empty. AGAIN. She is out. She is always out.'],
        feed: ['Corn for the hens. Not for Houdini. Houdini has her own arrangements.'], mid: ['HOUDINI? ...No. Just a sack.'],
        click: ['This is the best room on the farm. The loft is the best room in the best room.', 'Moss knocked a bale on Dad last week. He said thank you. We do not know why.'],
        arrive: ['Hay time! Hello, Moss!'], leave: ['Back out. Somebody has to find Houdini.']
      }
    }]
  });
  // =====================================================================================================
  // v28: the mill on Applecross Hill (Mabel Hopkirk). Opened from the mill door in js/orchard.js when she is home.
  // =====================================================================================================
  var ML = { BED: { x0: 0.05, y0: 0.25, x1: 1.25, y1: 1.7 }, STONES: [4.35, 1.25], OVEN: { x0: 5.2, y0: 2.6, x1: 5.95, y1: 3.6 }, TABLE: { x0: 2.5, y0: 2.6, x1: 3.5, y1: 3.4 }, SACKS: [1.7, 3.9] };
  var ART_ML = null;
  function millHome(t) { try { if (GW.Orchard && GW.Orchard.isHome) return !!GW.Orchard.isHome(t); } catch (e) { /* fall back */ } return false; }
  function millOn() { try { return !!(GW.Orchard && GW.Orchard.millRunning && GW.Orchard.millRunning()); } catch (e) { return false; } }
  function paintMill() {
    L.setGeom(GEOM);
    if (ART_ML && !ART_ML._freed) return ART_ML;
    var K = L.roomKit({
      seed: 2828, door: { u0: DU },
      planks: ['#d8c09a', '#c0a67e', '#a08660', '#8a7050', '#ead4ae'],
      plaster: [['#f0ead8', '#e4dcc4', '#ccc2a8'], ['#ccc2a8', '#bcb298', '#a89e84']],
      wains: { base: '#8a6a48', panel: '#9a7a56', hi: '#c8a47c', lo: '#5a4430', rail: '#ead4ae', mid: '#8a6a48' },
      rug: ovalRug(3.0, 4.0, 1.4, 0.75, ['#b05a3a', '#ead4ae', '#6a8a4a', '#ead4ae']),
      decor: function (WR, WL) {
        // a shelf of jars on the left wall, a string of dried apple rings, a framed drawing of the mill
        WL.F(40, 50, 40, 2, WL.D(WOODD));
        for (var i = 0; i < 6; i++) { WL.F(42 + i * 6, 43, 4, 7, WL.D(i % 2 ? '#e0b070' : '#d9483f')); WL.F(42 + i * 6, 43, 4, 1, WL.D('#f4ecd8')); }
        for (i = 0; i < 9; i++) { WL.F(8 + i * 3, 56 - (i % 2), 3, 3, WL.D('#f0d48a')); WL.F(9 + i * 3, 57 - (i % 2), 1, 1, WL.D('#c8a050')); }
        WL.F(8, 30, 22, 18, WL.D('#7a4c2a')); WL.F(9, 31, 20, 16, WL.D('#f4ead0')); WL.F(15, 36, 8, 9, '#e4dcc4'); WL.F(14, 34, 10, 2, '#566790'); WL.F(18, 33, 1, 3, '#6b4126'); WL.F(11, 36, 16, 1, '#8f5d36'); WL.F(18, 30, 1, 12, '#8f5d36');
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
    // her bunk up a little ladder
    var bz = bed(g, ML.BED, ['#b05a3a', '#ead4ae', '#6a8a4a', '#ead4ae']);
    var lp0 = P(1.35, 1.3, 0); for (i = 0; i < 6; i++) { R(g, lp0[0] - 4, lp0[1] - 6 - i * 6, 9, 1, '#8f5d36'); } R(g, lp0[0] - 5, lp0[1] - 40, 1, 40, '#6b4126'); R(g, lp0[0] + 4, lp0[1] - 40, 1, 40, '#6b4126');
    add({ x: bz.x, y: bz.y, w: bz.w + 10, h: bz.h, texts: ['Mabel\'s bunk, up a short ladder, with a patchwork quilt the colours of apples and flour.', 'A note pinned to the pillow: "DO NOT WAKE BEFORE THE WINDMILL. (SHE IS NOT A MORNING MILL.)"'] });
    // the millstones in their wooden tun, fed by a hopper, and the great gear on the wall
    var st = ML.STONES; shadowOn(g, st[0], st[1] + 0.2, 30, 10);
    box(g, st[0] - 0.75, st[1] - 0.55, st[0] + 0.75, st[1] + 0.55, 0, 16, '#a8744a', '#8a5a34', '#6e4426');
    var sc0 = P(st[0], st[1], 16); ell(g, sc0[0], sc0[1], 24, 11, OUT); ell(g, sc0[0], sc0[1], 23, 10, '#8d92a0'); ell(g, sc0[0], sc0[1] - 1, 20, 8, '#a6acba');
    for (i = 0; i < 8; i++) { var a = i / 8 * 6.283; line(g, sc0[0], sc0[1], Math.round(sc0[0] + Math.cos(a) * 19), Math.round(sc0[1] + Math.sin(a) * 7), '#7c8292'); }
    ell(g, sc0[0], sc0[1], 4, 2, '#3a3e4c'); ell(g, sc0[0] + 10, sc0[1] + 4, 6, 2, '#f4ecd8');
    var hp = P(st[0], st[1], 34); poly(g, [[hp[0] - 10, hp[1] - 10], [hp[0] + 10, hp[1] - 10], [hp[0] + 3, hp[1] + 2], [hp[0] - 3, hp[1] + 2]], '#8a5a34'); R(g, hp[0] - 10, hp[1] - 11, 20, 2, '#6e4426');
    R(g, hp[0] - 1, hp[1] + 2, 2, 12, '#e8dcc0');
    var gw = W('R', 4.4, 0, 54); art.gearAt = [gw[0], gw[1]];
    if (!millOn()) drawGear(g, gw[0], gw[1], 0);
    add({ x: sc0[0] - 30, y: hp[1] - 14, w: 60, h: sc0[1] - hp[1] + 26, texts: millOn() ? ['The millstones rumble round, turning grain into flour with a sound like a very large cat purring.', 'Flour sifts down into a sack below. The whole floor hums through your shoes.'] : ['The millstones sit still under a dusting of old flour. "When she turns," says Mabel, "you feel it in your teeth."', 'A hopper of grain waits above the stones, patient as a held breath.'] });
    add({ x: gw[0] - 26, y: gw[1] - 26, w: 52, h: 52, texts: ['The great wooden gear, cogs as big as your hand. "Mind your fingers," says a sign. "And your scarf. And your hair. And Dave."', 'Every cog has a tiny name carved on it. One just says "SPARE".'] });
    // the oven and the table with the recipe book
    var O = ML.OVEN; box(g, O.x0, O.y0, O.x1, O.y1, 0, 34, '#c8643c', '#a84a2a', '#8a3a22');
    var od = P(O.x0, (O.y0 + O.y1) / 2, 14); ell(g, od[0] - 1, od[1], 7, 9, OUT); ell(g, od[0] - 1, od[1], 6, 8, '#2a1a14'); ell(g, od[0] - 1, od[1] + 3, 4, 3, '#f28a3a'); ell(g, od[0] - 1, od[1] + 3, 2, 2, '#ffd890');
    halo(gg, od[0], od[1], 34, '#ff9a4a', 0.4);
    var oz = boxRect(O.x0, O.y0, O.x1, O.y1, 0, 36, 2); add({ x: oz.x, y: oz.y, w: oz.w, h: oz.h, texts: ['A brick bread oven, warm all day. It smells of apples, cinnamon and something you suspect is a cake.', 'Something in the oven is rising. Mabel says not to open the door "or it will be embarrassed".'] });
    var T = ML.TABLE; tableOf(g, T, '#e0c08c', '#bc966c', '#9a7450');
    var bk = P(3.0, 3.0, 17); R(g, bk[0] - 9, bk[1] - 5, 18, 7, OUT); R(g, bk[0] - 8, bk[1] - 4, 8, 5, '#f4ecd8'); R(g, bk[0] + 1, bk[1] - 4, 7, 5, '#f4ecd8'); R(g, bk[0], bk[1] - 4, 1, 5, '#b05a3a');
    for (i = 0; i < 3; i++) { R(g, bk[0] - 7, bk[1] - 3 + i * 1.5, 6, 1, '#a89a80'); R(g, bk[0] + 2, bk[1] - 3 + i * 1.5, 5, 1, '#a89a80'); }
    var ap = P(3.35, 2.75, 17); ell(g, ap[0], ap[1] - 2, 3, 3, OUT); ell(g, ap[0], ap[1] - 2, 2, 2, '#d84a3a');
    art.eggs['mill-cake-not-a-lie'] = { sx: bk[0] + 10, sy: bk[1] - 10 };
    var tz = boxRect(T.x0, T.y0, T.x1, T.y1, 0, 20, 2); add({ x: tz.x, y: tz.y, w: tz.w, h: bk[1] - tz.y - 6, texts: ['A kitchen table with one apple on it, polished. You suspect a crow.', 'A rolling pin, a jug of milk, and a cat-shaped dent in the flour.'] });
    add({ x: bk[0] - 12, y: bk[1] - 8, w: 24, h: 14, egg: 'mill-cake-not-a-lie', text: 'Mabel\'s recipe book, open at a page in big underlined letters: "THE CAKE IS NOT A LIE." And underneath, smaller: "(It is in the oven. Wait.)"' });
    // sacks of flour with a cat asleep on top
    var sk = P(ML.SACKS[0], ML.SACKS[1], 0); shadowOn(g, ML.SACKS[0], ML.SACKS[1], 20, 6);
    ell(g, sk[0] - 6, sk[1] - 9, 11, 10, OUT); ell(g, sk[0] - 6, sk[1] - 9, 10, 9, '#e0d4b8'); ell(g, sk[0] + 8, sk[1] - 7, 9, 8, OUT); ell(g, sk[0] + 8, sk[1] - 7, 8, 7, '#ece2c8'); R(g, sk[0] - 9, sk[1] - 10, 6, 4, '#d84a3a');
    ell(g, sk[0] - 4, sk[1] - 20, 8, 4, OUT); ell(g, sk[0] - 4, sk[1] - 20, 7, 3, '#f4ecd8'); ell(g, sk[0] + 2, sk[1] - 22, 3, 3, OUT); ell(g, sk[0] + 2, sk[1] - 22, 2, 2, '#f4ecd8'); R(g, sk[0] + 1, sk[1] - 26, 1, 2, '#f4ecd8'); R(g, sk[0] + 3, sk[1] - 26, 1, 2, '#f4ecd8'); R(g, sk[0] - 11, sk[1] - 19, 3, 1, '#e0d4b8');
    art.catAt = [sk[0] - 2, sk[1] - 24];
    add({ x: sk[0] - 20, y: sk[1] - 30, w: 40, h: 32, texts: ['A white cat asleep on the flour sacks. Or a grey cat, very well floured. Nobody knows any more.', 'The cat opens one eye. It has decided you may stay, provisionally.'] });
    exitDoor(add, 'mill', 'Back out onto the hill. Mind the steps, they are steep and a bit floury.');
    halo(gg, sc0[0], sc0[1] - 20, 50, '#ffe0a0', 0.22);
    L.finishKit(K);
    art.keepOut = [];
    ART_ML = art; return art;
  }
  function drawGear(g, x, y, rot) {
    var i, a;
    for (i = 0; i < 12; i++) { a = rot + i / 12 * 6.283; var cx = Math.round(x + Math.cos(a) * 21), cy = Math.round(y + Math.sin(a) * 21); R(g, cx - 2, cy - 2, 5, 5, '#5e3a24'); }
    ell(g, x, y, 20, 20, OUT); ell(g, x, y, 19, 19, '#8a5a34'); ell(g, x, y, 14, 14, '#a8744a');
    for (i = 0; i < 4; i++) { a = rot + i / 4 * 6.283; line(g, x, y, Math.round(x + Math.cos(a) * 15), Math.round(y + Math.sin(a) * 15), '#5e3a24'); }
    ell(g, x, y, 4, 4, OUT); ell(g, x, y, 3, 3, '#58507c');
  }
  var MABEL = looks({ key: 'm-mabel', skin: 0xf0c4a0, hair: 0x9a5a34, dress: 0x8a9ab8, hem: 0x5a6a88, shawl: 0xb05a3a, apron: 0xfaf6ec, hat: 0xfaf6ec, kerchief: true });
  room({
    key: 'mill', title: 'Applecross Mill', sub: 'Mabel Hopkirk\'s windmill', subClosed: 'Empty. The cat is in charge.', paint: paintMill,
    closed: function (sc, t) { return !millHome(t); },
    windowLine: function () { return millOn() ? 'Through the little window: a sail sweeps past, then another, then another. It is very hard to look away.' : 'Through the little window: a bare sail, standing still, and an orchard full of apples.'; },
    after: function (sc, art) {
      if (!millOn() || !art.gearAt) return;
      try {
        if (!sc.textures.exists('gwi-mill-gear')) { var c = mk(48, 48); drawGear(c.g, 24, 24, 0); sc.textures.addCanvas('gwi-mill-gear', c.c); }
        sc.millGear = sc.A(sc.add.image(art.gearAt[0], art.gearAt[1], 'gwi-mill-gear').setDepth(3));
      } catch (e) { sc.millGear = null; }
    },
    tick: function (sc, dt, t) {
      if (sc.closing && sc.ambOff) sc.ambOff();
      var art = sc.art, kp = sc.people && sc.people[0];
      if (sc.millGear) { try { sc.millGear.rotation += dt * 0.0012; } catch (e) { sc.millGear = null; } }
      if (art && millOn() && art.gearAt) { sc.flour = (sc.flour || 0) - dt; if (sc.flour <= 0) { sc.flour = 700 + Math.random() * 700; var q0 = P(ML.STONES[0], ML.STONES[1], 18); sc.puff(q0[0] - 8 + Math.random() * 16, q0[1], 'gwi-steam', -14, 1500, 5240); } }
    },
    people: [{
      name: 'Mabel Hopkirk', role: 'Miller', look: MABEL, leaveAct: 'Heading out to the orchard', awayAct: 'Out on the hill: the orchard, her garden or the bench by the pond',
      present: function (t) { return millHome(t); }, start: function (t) { return nightOf(t) ? 'bed' : 'stones'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 3.9, face: 'down', act: 'Dusting the flour off everything, including herself', wait: [600, 900] },
        stones: { x: 4.3, y: 2.25, face: 'up', anim: 'reach', act: 'Checking the millstones', wait: [7000, 10000] },
        oven: { x: 4.6, y: 3.2, face: 'right', anim: 'reach', act: 'Peeking at whatever is in the oven', wait: [4000, 6000] },
        book: { x: 2.95, y: 3.9, face: 'up', anim: 'sit', act: 'Reading her recipe book', wait: [6000, 9000] },
        bed: { x: 1.65, y: 1.0, face: 'left', anim: 'sit', act: 'Asleep upstairs, dreaming of cake', wait: [12000, 18000] } },
      edges: { door: ['mid'], mid: ['door', 'stones', 'oven', 'book', 'bed'], stones: ['mid', 'oven'], oven: ['mid', 'stones'], book: ['mid'], bed: ['mid'] },
      next: function (at, t) { if (nightOf(t)) return 'bed'; var pool = ['stones', 'stones', 'oven', 'book'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        stones: [millOn() ? 'Listen to her purr. Best sound on the hill.' : 'Still as a stone. Well. She is a stone.'], oven: ['Not yet. Not yet. Nearly. Not yet.'], book: ['Two eggs, one apple, and a pinch of patience.'],
        bed: ['Zzz... more flour... less cat... zzz.'], mid: ['Mind the cat. Mind the flour. Mind the other cat. There is no other cat. Probably.'],
        click: ['Come in, pet! Wipe your feet. Or don\'t, it\'s all flour in here anyway.', 'The windmill is a stubborn old horse. You have to talk to her nicely. And sometimes wake the mouse.'],
        arrive: ['Home! Kettle on, cat off the table.'], leave: ['Off to the orchard. The apples will not pick themselves. The crow tries, mind.']
      }
    }]
  });
})();
