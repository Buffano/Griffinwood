/* Griffinwood Village - js/interior-owlery-home.js (v22.3)
 * 'owlery-home'  Old Mother Thistledown's cottage: a snug room through the little arched door at the back of the Owlery.
 * A patchwork bed with a bedpost perch, a hearth with a kettle and a basket for the smallest owl, a plum armchair, a braided rug,
 * a tea table with an owl-shaped teapot, and a brass letter-sorting contraption. Noon (tea) and night (bed) are spent here;
 * the rest of the day she is in the loft (js/interior-owlery.js decides: GW.OwleryParts.keeperHome(t)).
 * Pipkin (basket) and Clementine (bedpost) nap here at night, using the Owlery's own owl art (GW.OwleryParts).
 * Eggs (room 'owlery-home'): 'home-hoot-teapot', 'home-letter-sorter'.
 * Load AFTER js/interior-owlery.js. All art, names and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib || !GW.OwleryParts) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var PARTS = GW.OwleryParts, OWLS = PARTS.OWLS, OFW = PARTS.OFW, OFH = PARTS.OFH, night = PARTS.night, keeperHome = PARTS.keeperHome;
  var GEOM = { nx: 7, ny: 6, wh: 112 }, DU = 57;
  var STONE = ['#8f8272', '#a09282', '#76695a', '#b0a290'];
  var BED = { x0: 0.05, y0: 0.35, x1: 1.45, y1: 2.55 }, HEARTH = { x0: 2.1, y0: 0, x1: 4.5, y1: 0.75 }, CHAIR = { x0: 2.55, y0: 1.55, x1: 3.45, y1: 2.4 };
  var TABLE = { x0: 4.7, y0: 1.7, x1: 5.7, y1: 2.5 }, SORT = { x0: 5.5, y0: 0, x1: 6.9, y1: 0.62 }, BASKET = [5.0, 0.95];
  var STOOLS = [[4.3, 2.1], [5.2, 2.95]];
  var POST = [1.3, 2.5], POSTZ = 36;                  // the bedpost Clementine perches on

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
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function ambience(sc, key) {
    function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
    sc.ambOn = true; amb(key);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* the tick covers it */ }
  }

  // ------------------------------------------------------------------ the room
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), WH = G.WH, i, k;
    var K = L.roomKit({
      seed: 2323, noWindow: true, door: { u0: DU },
      planks: ['#c4915a', '#a87644', '#8a5a34', '#74492a', '#dcaa72'],
      plaster: [['#ead8b4', '#e0cba2', '#c9b088'], ['#c9b088', '#bba078', '#a38a66']],
      wains: { base: '#5a3a26', panel: '#7e5538', hi: '#b0804e', lo: '#3a2416', rail: '#d09e64', mid: '#6a4630' },
      rug: function (ix, iy) {                     // a braided oval rug
        var d = Math.pow((ix - 3.5) / 1.95, 2) + Math.pow((iy - 3.45) / 1.25, 2); if (d > 1) return null;
        return d > 0.8 ? '#8a3040' : d > 0.62 ? '#e0b868' : d > 0.42 ? '#4a7a68' : d > 0.24 ? '#c86a50' : '#e8d0a0';
      },
      decor: function (WR, WL) {                   // a round window with a never-quite-dark sky, over the bed end of the right wall
        var cu = 20, cv = 62, rr = 11, a2, x, y;
        for (x = -rr - 2; x <= rr + 2; x++) for (y = -rr - 2; y <= rr + 2; y++) { var d = Math.sqrt(x * x + y * y);
          if (d <= rr + 2 && d > rr) WR.F(cu + x, cv + y, 1, 1, WR.D(WOODX));
          else if (d <= rr) WR.F(cu + x, cv + y, 1, 1, mix('#141236', '#3a2a6a', (y + rr) / (2 * rr))); }
        WR.F(cu - 1, cv - rr, 2, rr * 2, WR.D(WOODD)); WR.F(cu - rr, cv - 1, rr * 2, 2, WR.D(WOODD));
        [[-6, 5], [4, 7], [7, -3], [-4, -6], [2, -8]].forEach(function (s) { WR.F(cu + s[0], cv + s[1], 1, 1, '#fff6d8'); });
        WR.F(cu + 4, cv + 3, 4, 4, '#fff2c0'); WR.F(cu + 6, cv + 2, 3, 4, '#2a2460');          // a moon, bitten by the sky
        void a2;
        // a row of hooks by the door on the left wall, with a shawl and a hat
        [[8, 52], [20, 52]].forEach(function (h, j) { WL.F(DU - 26 + h[0], h[1], 2, 2, WL.D(IRON[1])); if (!j) { WL.F(DU - 26 + 6, 36, 6, 16, WL.D('#7a5a3a')); WL.F(DU - 26 + 7, 37, 4, 14, WL.D('#9a7a52')); } else { WL.F(DU - 26 + 17, 48, 8, 4, WL.D('#5a7a4a')); WL.F(DU - 26 + 19, 51, 4, 1, WL.D('#3a5a2a')); } });
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    var rs = rng(77);

    // ---- the bed (against the left wall): wooden frame, a patchwork quilt, a pillow, a footboard with a perch post
    shadowOn(g, (BED.x0 + BED.x1) / 2 + 0.1, (BED.y0 + BED.y1) / 2 + 0.1, 26, 10);
    // v29: the headboard is painted FIRST (behind everything), with a capped top, so it no longer covers the pillow and quilt
    box(g, BED.x0, BED.y0, BED.x1, BED.y0 + 0.1, 0, 27, '#a8744a', '#8a5a34', '#6e4426');
    box(g, BED.x0 - 0.03, BED.y0 - 0.02, BED.x1 + 0.03, BED.y0 + 0.12, 27, 30, '#c08a58', '#a8744a', '#8a5a34');
    box(g, BED.x0, BED.y0, BED.x1, BED.y1, 0, 8, '#8a5a34', '#7a4c2a', '#5e3a22');
    box(g, BED.x0 + 0.04, BED.y0 + 0.04, BED.x1 - 0.04, BED.y1 - 0.04, 8, 15, '#f2e8d0', '#e0d0b0', '#c8b890');
    var QC = ['#c8503a', '#e8c060', '#5a8a6a', '#4a6aa8', '#a85a8a', '#f2e8d0'], qa = 0.12, qb = BED.x1 - 0.1, qy0 = BED.y0 + 0.78, qy1 = BED.y1 - 0.08, nc = 3, nr = 5, cx, cy;
    for (cy = 0; cy < nr; cy++) for (cx = 0; cx < nc; cx++) {
      var xa = qa + (qb - qa) * cx / nc, xb = qa + (qb - qa) * (cx + 1) / nc, ya = qy0 + (qy1 - qy0) * cy / nr, yb = qy0 + (qy1 - qy0) * (cy + 1) / nr;
      poly(g, [P(xa, ya, 16), P(xb, ya, 16), P(xb, yb, 16), P(xa, yb, 16)], QC[(cx * 2 + cy * 3) % QC.length]);
    }
    poly(g, [P(qa, qy1, 16), P(qb, qy1, 16), P(qb, qy1, 11), P(qa, qy1, 11)], '#a8442e');                 // the quilt's hanging edge
    var pl = P((BED.x0 + BED.x1) / 2, BED.y0 + 0.4, 17); ell(g, pl[0], pl[1], 11, 5, OUT); ell(g, pl[0], pl[1], 10, 4, '#fbf6e8'); ell(g, pl[0] - 2, pl[1] - 1, 6, 2, '#ffffff');
    box(g, BED.x0, BED.y1 - 0.08, BED.x1, BED.y1, 0, 19, '#a8744a', '#8a5a34', '#6e4426');                    // footboard (low, in front)
    art.sleepBed = { B: BED, quilt: ['#c8503a', '#e8c060', '#5a8a6a', '#4a6aa8', '#a85a8a'], key: 'owlery-home', ok: night };   // v29: she sleeps IN the bed
    var bp = P(POST[0], POST[1] + 0.04, 22); R(g, bp[0] - 2, bp[1] - 15, 4, 16, WOODD); R(g, bp[0] - 3, bp[1] - 16, 6, 2, WOODH); R(g, bp[0] - 1, bp[1] - 15, 1, 15, WOODH);  // the bedpost, topped with a knob for an owl
    art.perch = { bed: { p: P(POST[0], POST[1] + 0.04, 22 + 2), z: 24 } };
    var bz = boxRect(BED.x0, BED.y0, BED.x1, BED.y1, 0, 38, 2);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['A patchwork bed. Every patch is from a different owl-keeper\'s apron. The tiny one in the middle is from a tea towel.', 'The quilt is four winters old and has never once been straight. It has opinions about corners.', 'A bedpost with a smooth knob worn flat. It fits an owl exactly. This is not a coincidence.'] });

    // ---- the hearth and chimney (right wall): stone, a kettle on a hook, logs, a mantel with a clock and a candle
    shadowOn(g, (HEARTH.x0 + HEARTH.x1) / 2 + 0.2, HEARTH.y1 + 0.1, 36, 8, 0.3);
    box(g, HEARTH.x0, HEARTH.y0, HEARTH.x1, HEARTH.y1, 0, 38, STONE[3], STONE[0], STONE[2]);
    for (var sr = 0; sr < 6; sr++) for (var sc0 = 0; sc0 < 9; sc0++) {            // stone courses on the front face
      var a0 = HEARTH.x0 + (sc0 + (sr % 2) * 0.5) * 0.28, p1 = P(a0, HEARTH.y1, 4 + sr * 6), p2 = P(a0 + 0.26, HEARTH.y1, 4 + sr * 6);
      if (a0 + 0.26 < HEARTH.x1 - 0.02 && a0 > HEARTH.x0) line(g, p1[0], p1[1], p2[0], p2[1], mix(STONE[2], '#4a4458', 0.4));
    }
    var hx0 = HEARTH.x0 + 0.42, hx1 = HEARTH.x1 - 0.42, hy = HEARTH.y1;
    poly(g, [P(hx0, hy, 0), P(hx1, hy, 0), P(hx1, hy, 24), P((hx0 + hx1) / 2, hy, 30), P(hx0, hy, 24)], '#150a08');
    poly(g, [P(hx0 + 0.15, hy, 0), P(hx1 - 0.15, hy, 0), P(hx1 - 0.15, hy, 14), P(hx0 + 0.15, hy, 14)], '#3a1a10');
    var lg1 = P((hx0 + hx1) / 2 - 0.25, hy, 3), lg2 = P((hx0 + hx1) / 2 + 0.25, hy, 3);
    R(g, lg1[0] - 10, lg1[1] - 4, 20, 4, '#4a2c1c'); R(g, lg1[0] - 10, lg1[1] - 4, 20, 1, '#6a4026'); R(g, lg2[0] - 9, lg2[1] - 6, 18, 4, '#5a3620'); R(g, lg2[0] - 9, lg2[1] - 6, 18, 1, '#7a4a2a');
    [[-12, 2], [-3, 3], [7, 1], [13, 3]].forEach(function (o) { art.flames.push([lg1[0] + 6 + o[0], lg1[1] - 8 - (o[1] > 2 ? 1 : 0), 5290]); });
    halo(gg, lg1[0] + 6, lg1[1] - 10, 60, '#ff9a40', 0.6); halo(mg, lg1[0] + 6, lg1[1] - 8, 20, '#ffd890', 0.55);
    var fl = P((hx0 + hx1) / 2, hy + 0.4, 0); halo(gg, fl[0], fl[1], 46, '#ffb860', 0.4);
    var ho = P(hx1 - 0.05, hy, 24); line(g, ho[0], ho[1], ho[0] - 12, ho[1], IRON[2]); line(g, ho[0] - 12, ho[1], ho[0] - 12, ho[1] + 4, IRON[2]);                  // a kettle on a swing arm
    var kt = [ho[0] - 12, ho[1] + 4]; ell(g, kt[0], kt[1] + 5, 6, 5, OUT); ell(g, kt[0], kt[1] + 5, 5, 4, '#b8b4c4'); R(g, kt[0] + 4, kt[1] + 2, 4, 1, '#b8b4c4'); R(g, kt[0] - 3, kt[1] - 1, 7, 1, IRON[2]); R(g, kt[0] - 2, kt[1] + 3, 2, 1, '#e8e4f0');
    art.kettleAt = [kt[0], kt[1]];
    box(g, HEARTH.x0 - 0.15, HEARTH.y0, HEARTH.x1 + 0.15, HEARTH.y1 + 0.12, 38, 42, '#d09e64', '#a8744a', '#7a4c2a');                                 // mantel
    box(g, HEARTH.x0 + 0.55, HEARTH.y0, HEARTH.x1 - 0.55, HEARTH.y0 + 0.45, 42, GEOM.wh - 4, STONE[3], STONE[0], STONE[2]);                             // chimney breast
    for (var bz2 = 48; bz2 < GEOM.wh - 6; bz2 += 7) { var bq0 = P(HEARTH.x0 + 0.55, HEARTH.y0 + 0.45, bz2), bq1 = P(HEARTH.x1 - 0.55, HEARTH.y0 + 0.45, bz2); line(g, bq0[0], bq0[1], bq1[0], bq1[1], mix(STONE[2], '#4a4458', 0.35)); }
    var mc = P(HEARTH.x0 + 0.45, HEARTH.y1 - 0.15, 42); K.candle(mc[0], mc[1], 6, true);
    var ck = P((HEARTH.x0 + HEARTH.x1) / 2 + 0.2, HEARTH.y1 - 0.2, 42); R(g, ck[0] - 5, ck[1] - 10, 11, 10, OUT); R(g, ck[0] - 4, ck[1] - 9, 9, 8, '#e8d8b0'); R(g, ck[0] - 4, ck[1] - 9, 9, 1, '#f8ecd0'); R(g, ck[0], ck[1] - 8, 1, 4, '#3a2a1a'); R(g, ck[0], ck[1] - 5, 3, 1, '#3a2a1a'); R(g, ck[0] - 6, ck[1] - 6, 1, 2, GOLD); R(g, ck[0] + 6, ck[1] - 6, 1, 2, GOLD);
    var ow = P(HEARTH.x1 - 0.5, HEARTH.y1 - 0.15, 42); ell(g, ow[0], ow[1] - 5, 4, 5, OUT); ell(g, ow[0], ow[1] - 5, 3, 4, '#a8683a'); R(g, ow[0] - 2, ow[1] - 8, 1, 1, '#f2c44e'); R(g, ow[0] + 1, ow[1] - 8, 1, 1, '#f2c44e'); R(g, ow[0] - 2, ow[1] - 11, 1, 2, '#6e4426'); R(g, ow[0] + 2, ow[1] - 11, 1, 2, '#6e4426');   // a carved wooden owl
    var hz = boxRect(HEARTH.x0, HEARTH.y0, HEARTH.x1, HEARTH.y1, 0, 44, 2);
    add({ x: hz.x, y: hz.y + 8, w: hz.w, h: hz.h - 6, texts: ['A deep stone hearth. The fire has been burning for forty years and has never once asked to be put out.', 'The kettle sings in three notes. The owls have learned the tune and sing it back, flat.', 'On the mantel: a wooden owl, a stopped-then-started clock, and a candle that has not gone out since the Fourth Storm.'] });

    // ---- the plum armchair (the keeper sits in it) and a footstool
    shadowOn(g, 3.0, 1.95, 22, 8);
    box(g, CHAIR.x0, CHAIR.y0 - 0.12, CHAIR.x1, CHAIR.y0 + 0.08, 0, 34, '#8a3a62', '#6a2a4a', '#5a2040');                                          // the chair back
    box(g, CHAIR.x0 - 0.1, CHAIR.y0, CHAIR.x0 + 0.12, CHAIR.y1, 0, 20, '#8a3a62', '#6a2a4a', '#5a2040'); box(g, CHAIR.x1 - 0.12, CHAIR.y0, CHAIR.x1 + 0.1, CHAIR.y1, 0, 20, '#8a3a62', '#6a2a4a', '#5a2040');   // the arms
    box(g, CHAIR.x0 + 0.1, CHAIR.y0 + 0.08, CHAIR.x1 - 0.1, CHAIR.y1, 0, 11, '#b05a84', '#8a3a62', '#6a2a4a');                                       // the seat
    var cb = P((CHAIR.x0 + CHAIR.x1) / 2, CHAIR.y0, 30); for (i = -6; i <= 6; i += 4) R(g, cb[0] + i, cb[1] - 4, 1, 3, '#c46a98');                         // tufting
    box(g, CHAIR.x0 + 0.1, CHAIR.y1 + 0.2, CHAIR.x0 + 0.65, CHAIR.y1 + 0.6, 0, 6, '#d8a860', '#a8743a', '#7a4c26');
    var chz = boxRect(CHAIR.x0 - 0.1, CHAIR.y0 - 0.12, CHAIR.x1 + 0.1, CHAIR.y1 + 0.6, 0, 34, 2);
    add({ x: chz.x, y: chz.y, w: chz.w, h: chz.h, texts: ['The armchair has a dent exactly the shape of Thistledown. It will not accept anyone else. I tried.', 'A knitting basket on the arm. The needles are crossed, like a warning.'] });

    // ---- the tea table, two stools, an owl-shaped teapot (egg), cups and a plate of biscuits
    shadowOn(g, 5.2, 2.1, 28, 10);
    box(g, TABLE.x0 + 0.05, TABLE.y0 + 0.05, TABLE.x0 + 0.2, TABLE.y0 + 0.2, 0, 13, '#8a5a34', '#7a4c2a', '#5e3a22'); box(g, TABLE.x1 - 0.2, TABLE.y0 + 0.05, TABLE.x1 - 0.05, TABLE.y0 + 0.2, 0, 13, '#8a5a34', '#7a4c2a', '#5e3a22');
    box(g, TABLE.x0 + 0.05, TABLE.y1 - 0.2, TABLE.x0 + 0.2, TABLE.y1 - 0.05, 0, 13, '#8a5a34', '#7a4c2a', '#5e3a22'); box(g, TABLE.x1 - 0.2, TABLE.y1 - 0.2, TABLE.x1 - 0.05, TABLE.y1 - 0.05, 0, 13, '#8a5a34', '#7a4c2a', '#5e3a22');
    box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 13, 16, '#dcb078', '#a8743a', '#8a5a34');
    poly(g, [P(TABLE.x0 + 0.1, TABLE.y0 + 0.1, 16.1), P(TABLE.x1 - 0.1, TABLE.y0 + 0.1, 16.1), P(TABLE.x1 - 0.1, TABLE.y1 - 0.1, 16.1), P(TABLE.x0 + 0.1, TABLE.y1 - 0.1, 16.1)], 'rgba(240,236,224,0.85)');   // a lace cloth
    for (k = 0; k < 6; k++) { var lp = P(TABLE.x0 + 0.15 + k * 0.15, TABLE.y1 - 0.1, 16); R(g, lp[0], lp[1], 1, 2, '#e8e0cc'); }
    STOOLS.forEach(function (s) { shadowOn(g, s[0], s[1], 8, 3, 0.25); var sp = P(s[0], s[1], 11); ell(g, sp[0], sp[1], 9, 4, OUT); ell(g, sp[0], sp[1], 8, 3, '#e8c878'); ell(g, sp[0], sp[1] + 1, 8, 3, '#c8a050'); [[-5, 0], [5, 0], [0, 3]].forEach(function (l) { R(g, sp[0] + l[0] - 1, sp[1] + 3 + l[1], 2, 8, WOODD); }); });
    var tp = P(5.2, 2.1, 16);
    ell(g, tp[0] - 14, tp[1] - 1, 4, 2, '#f4f0e8'); ell(g, tp[0] - 14, tp[1] - 3, 3, 2, '#d8d0c0'); ell(g, tp[0] + 15, tp[1] - 2, 4, 2, '#f4f0e8'); ell(g, tp[0] + 15, tp[1] - 4, 3, 2, '#d8d0c0');       // two cups
    ell(g, tp[0] + 2, tp[1] + 4, 7, 3, '#f4f0e8'); R(g, tp[0] - 2, tp[1] + 2, 3, 2, '#d89a4a'); R(g, tp[0] + 2, tp[1] + 3, 3, 2, '#c8803a'); R(g, tp[0] + 5, tp[1] + 2, 2, 2, '#e8b860');                 // a plate of biscuits
    var pt = [tp[0] - 3, tp[1] - 2];                                                                                                                       // the owl teapot
    ell(g, pt[0], pt[1] - 6, 8, 7, OUT); ell(g, pt[0], pt[1] - 6, 7, 6, '#4f9a96'); ell(g, pt[0], pt[1] - 4, 4, 4, '#e8dcb8'); R(g, pt[0] - 6, pt[1] - 13, 3, 3, OUT); R(g, pt[0] + 4, pt[1] - 13, 3, 3, OUT); R(g, pt[0] - 5, pt[1] - 12, 2, 2, '#4f9a96'); R(g, pt[0] + 4, pt[1] - 12, 2, 2, '#4f9a96');
    ell(g, pt[0] - 3, pt[1] - 8, 2, 2, '#f2c44e'); ell(g, pt[0] + 3, pt[1] - 8, 2, 2, '#f2c44e'); R(g, pt[0] - 3, pt[1] - 8, 1, 1, '#140e1c'); R(g, pt[0] + 3, pt[1] - 8, 1, 1, '#140e1c'); R(g, pt[0], pt[1] - 6, 1, 2, '#d8a030');
    R(g, pt[0] + 7, pt[1] - 8, 4, 2, OUT); R(g, pt[0] + 7, pt[1] - 8, 3, 1, '#4f9a96'); R(g, pt[0] + 10, pt[1] - 10, 2, 3, '#4f9a96'); R(g, pt[0] - 10, pt[1] - 9, 2, 6, OUT); R(g, pt[0] - 9, pt[1] - 8, 1, 4, '#4f9a96'); R(g, pt[0] - 1, pt[1] - 14, 3, 2, '#2f6a66');
    art.eggs['home-hoot-teapot'] = { sx: pt[0] + 11, sy: pt[1] - 18 }; art.teapotAt = [pt[0] + 11, pt[1] - 12];
    var tz = boxRect(TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 18, 2);
    add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['A small round table with a lace cloth. Two cups. One has a beak mark.', 'A plate of biscuits shaped like mice. They are not made of mice. Grandmother Hoot checked.'] });
    add({ id: 'teapot', egg: 'home-hoot-teapot', x: pt[0] - 12, y: pt[1] - 16, w: 26, h: 18,
      text: 'The owl-shaped teapot gives a soft, affronted HOO as you lift the lid. The tea inside is mint. "A gift from Grandmother Hoot," says a tag. "As a joke. In an earlier century."',
      fn: function (sc) { for (var j = 0; j < 4; j++) sc.puff(art.teapotAt[0] + (Math.random() - 0.5) * 8, art.teapotAt[1], 'gwi-steam', -14, 1800, 5240); L.sfx('click'); sc.potHoot = 700; } });

    // ---- the letter-sorting contraption (right wall): hopper, crank, brass chutes to eleven pigeonholes (egg)
    shadowOn(g, (SORT.x0 + SORT.x1) / 2 + 0.1, SORT.y1 + 0.1, 30, 7, 0.28);
    box(g, SORT.x0, SORT.y0, SORT.x1, SORT.y1, 0, 22, '#a8744a', '#8a5a34', '#6e4426');
    for (k = 0; k < 5; k++) { var ph0 = P(SORT.x0 + 0.1 + k * 0.26, SORT.y1, 4), ph1 = P(SORT.x0 + 0.3 + k * 0.26, SORT.y1, 4); poly(g, [ph0, ph1, [ph1[0], ph1[1] - 11], [ph0[0], ph0[1] - 11]], '#3a2418'); R(g, ph0[0] + 1, ph0[1] - 9 + (k % 3) * 2, 5, 3, k & 1 ? '#f8f0dc' : '#efe4c8'); R(g, ph0[0] + 3, ph0[1] - 8 + (k % 3) * 2, 1, 1, '#c8403a'); }
    var hop = P((SORT.x0 + SORT.x1) / 2, SORT.y0 + 0.28, 22);
    poly(g, [[hop[0] - 12, hop[1] - 14], [hop[0] + 12, hop[1] - 14], [hop[0] + 5, hop[1]], [hop[0] - 5, hop[1]]], GOLDD); poly(g, [[hop[0] - 11, hop[1] - 13], [hop[0] + 11, hop[1] - 13], [hop[0] + 4, hop[1] - 1], [hop[0] - 4, hop[1] - 1]], GOLD); R(g, hop[0] - 12, hop[1] - 15, 25, 2, GOLDH);
    var ev = P((SORT.x0 + SORT.x1) / 2 + 0.2, SORT.y0 + 0.2, 24); R(g, ev[0] - 8, ev[1] - 20, 8, 5, '#f8f0dc'); R(g, ev[0] - 5, ev[1] - 19, 1, 1, '#c8403a');                    // a letter, mid-fall
    var cr0 = P(SORT.x1 - 0.1, SORT.y1, 12); R(g, cr0[0] - 1, cr0[1] - 1, 3, 3, IRON[2]); line(g, cr0[0], cr0[1], cr0[0] + 8, cr0[1] - 6, IRON[1]); R(g, cr0[0] + 7, cr0[1] - 8, 4, 4, GOLD);   // the crank
    for (k = 0; k < 4; k++) { var cg = P(SORT.x0 + 0.2 + k * 0.3, SORT.y0 + 0.05, 34 + (k % 2) * 6); ell(g, cg[0], cg[1], 4, 4, GOLDD); ell(g, cg[0], cg[1], 3, 3, GOLD); R(g, cg[0], cg[1] - 1, 1, 3, GOLDD); }   // cogs on the wall above
    var sz = boxRect(SORT.x0, SORT.y0, SORT.x1, SORT.y1, 0, 46, 2);
    art.eggs['home-letter-sorter'] = { sx: hop[0] + 14, sy: hop[1] - 20 };
    add({ id: 'letter-sorter', egg: 'home-letter-sorter', x: sz.x, y: sz.y, w: sz.w, h: sz.h,
      text: 'A brass letter-sorting contraption: a hopper, a crank, eleven chutes. You post a letter. It rattles, ponders, and drops it in the chute marked "NOT FOR DRAGONS". Somewhere, a dragon is relieved.',
      fn: function (sc) { sc.sortSpin = 1800; L.sfx('click'); } });

    // ---- small things: a coat-hook shelf is on the wall; a bookshelf-ish ledge, a pot plant, the door
    var pp = P(6.5, 4.1, 0); shadowOn(g, 6.5, 4.1, 9, 3, 0.25); R(g, pp[0] - 6, pp[1] - 10, 13, 10, OUT); R(g, pp[0] - 5, pp[1] - 9, 11, 9, '#b8683a'); R(g, pp[0] - 5, pp[1] - 9, 11, 2, '#d88a54');
    for (k = 0; k < 9; k++) { var ang = -2.6 + k * 0.45; line(g, pp[0], pp[1] - 10, pp[0] + Math.round(Math.cos(ang) * 11), pp[1] - 10 + Math.round(Math.sin(ang) * 13), k % 2 ? '#4f8f48' : '#6fb060'); }
    add({ x: pp[0] - 12, y: pp[1] - 24, w: 24, h: 26, texts: ['A pot plant that Thistledown talks to every morning. It has grown toward the owls.', 'A label on the pot: "MINT. Not for owls. (It is for the teapot.)"'] });
    var door = W('L', DU / 16 + 0.75, 0, 0);
    add({ id: 'owlery-back-door', x: door[0] - 14, y: door[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) {
      sc.say('Back through to the loft. The owls pretend they were not listening.', door[0], door[1] - 58, 'parch'); L.sfx('door');
      setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'owlery-home') GW.Interior.go('owlery'); } catch (e) { /* stays */ } }, 550);
    } });
    var wr = W('R', 20 / 16, 0, 62);
    add({ x: wr[0] - 14, y: wr[1] - 14, w: 28, h: 28, kind: 'parch', texts: ['A round window. The sky outside is always a little darker than you expect, and one star is a lamp on the roof of the keep.', 'Through the round window: night, a moon, and a very late owl being very smug about it.'] });
    // moon / window light on the floor and a lamp over the table
    var lamp = P(5.2, 2.1, 30); halo(gg, lamp[0], lamp[1], 44, '#ffc070', 0.4);
    L.finishKit(K);
    art.keepOut = [];
    ART = art;
    return art;
  }

  // ------------------------------------------------------------------ the open door (the keeper walks through it) and window blanks
  function overlays() {
    L.setGeom(GEOM);
    var G = L.G(), OX = G.OX, OY = G.OY, out = {};
    out.day = mk(G.RW, G.RH).c; out.dusk = mk(G.RW, G.RH).c; out.night = mk(G.RW, G.RH).c; out.shaft = mk(G.RW, G.RH).c;
    var D = mk(G.RW, G.RH);
    for (var u = 0; u < 20; u++) {
      var r = 10, dx = u + 0.5 - r, top = 2 + 44 - r + Math.sqrt(Math.max(0, r * r - dx * dx)), hh = Math.round(top - 2), X = OX - 1 - (DU + 2 + u), Y = OY + Math.floor((DU + 2 + u) / 2) - 2;
      R(D.g, X, Y - hh, 1, hh, u < 5 ? '#4a2c1c' : mix('#2a1a20', '#4a3a48', u / 20)); if (u > 14) R(D.g, X, Y - hh, 1, hh, '#6a4026');
    }
    out.door = D.c;
    return out;
  }

  // ------------------------------------------------------------------ the keeper (same face as in the loft)
  var THISTLE = L.prep({ key: 'thistledown-home', skin: 0xe8c0a0, hair: 0xd8d4cc, dress: 0x4e6a8a, hem: 0x3a4e6a, shawl: 0x7a5a3a, apron: 0xe8dcc0, shoe: 0x3a2a24, kerchief: true, hat: 0x5a7a4a, glasses: true, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var H = {
    door: { x: 0.55, y: 4.35, face: 'left' },
    rug: { x: 3.5, y: 3.7, face: 'down', anim: 'weave', act: 'Knitting a scarf for a very long owl', wait: [6000, 9000] },
    chair: { x: 3.0, y: 2.0, face: 'down', anim: 'sit', act: 'Sitting in the plum armchair', wait: [8000, 12000] },
    hearth: { x: 3.4, y: 1.15, face: 'up', anim: 'brew', act: 'Tending the kettle at the hearth', wait: [4000, 6500] },
    bed: { x: 1.85, y: 1.55, face: 'left', anim: 'sit', act: 'Asleep under the patchwork quilt', wait: [12000, 18000] },
    tea: { x: 5.2, y: 3.05, face: 'up', anim: 'sit', act: 'Having tea at the little table', wait: [8000, 12000] },
    tbl: { x: 6.3, y: 2.25, face: 'up', act: 'Crossing to the letter sorter', wait: [200, 400] },
    sorter: { x: 6.2, y: 1.1, face: 'up', anim: 'weave', act: 'Cranking the letter sorter', wait: [5000, 7000] }
  };
  var EDGES = { door: ['rug'], rug: ['door', 'chair', 'bed', 'tea', 'hearth'], chair: ['rug', 'hearth'], hearth: ['chair', 'rug', 'sorter'], bed: ['rug', 'chair'], tea: ['rug', 'tbl'], tbl: ['tea', 'sorter'], sorter: ['tbl', 'hearth'] };

  GW.Interior.addRoom({
    key: 'owlery-home', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Keeper\'s Cottage', sub: 'Old Mother Thistledown\'s snug', subClosed: 'Empty. The kettle is still warm.',
    paint: paint, overlays: overlays,
    closed: function (sc, t) { return !keeperHome(t); },
    windowLine: function () { return 'A round window, a moon, a lamp. The sky here is always a little cosier.'; },
    extraPeople: function (t, sc) {
      var out = [];
      [['pipkin', 'Pipkin'], ['clementine', 'Clementine']].forEach(function (p) { var O = OWLS.filter(function (o) { return o.key === p[0]; })[0]; out.push({ id: 'owl-' + p[0] + '-nap', name: O.name, role: O.role, here: night(t), activity: p[0] === 'pipkin' ? 'Curled up in a basket by the hearth' : 'Dozing on the bedpost' }); });
      return out;
    },
    build: function (sc, art) {
      ambience(sc, 'cottage');
      var A = sc.A, T0 = 'gwi-ohome-', cr = L.crisp;
      sc.naps = [{ key: 'pipkin', at: BASKET, z: 5, dep: 100 + (BASKET[0] + BASKET[1]) * 10 + 4 }, { key: 'clementine', at: null, dep: 100 + (POST[0] + POST[1]) * 10 + 12 }].map(function (n, i) {
        var idx = OWLS.map(function (o) { return o.key; }).indexOf(n.key), O = OWLS[idx];
        var tex = cr(sc, T0 + n.key, PARTS.owlSheet(O)); for (var f = 0; f < 8; f++) if (!tex.has('f' + f)) tex.add('f' + f, 0, f * OFW, 0, OFW, OFH);
        var pos = n.at ? P(n.at[0], n.at[1], n.z) : art.perch.bed.p;
        n.O = O; n.x = pos[0]; n.y = pos[1]; n.pose = 2; n.poseT = 0; n.zz = 1200 + i * 700;
        n.img = A(sc.add.image(n.x, n.y + 1, T0 + n.key, 'f2').setOrigin(0.5, 1).setDepth(n.dep).setVisible(false));
        return n;
      });
      // the basket Pipkin sleeps in (drawn as a sprite so the owl can sit "in" it)
      var bk = P(BASKET[0], BASKET[1], 0), bc = mk(24, 12), bq = bc.g;
      ell(bq, 12, 7, 11, 5, OUT); ell(bq, 12, 7, 10, 4, '#b8883a'); for (var wv = 2; wv < 22; wv += 3) R(bq, wv, 5 + (wv % 2), 2, 5, '#8a6026'); R(bq, 3, 3, 18, 2, '#d8a860'); ell(bq, 12, 5, 8, 2, '#c85a50');
      cr(sc, T0 + 'basket', bc.c); sc.basketImg = A(sc.add.image(bk[0], bk[1] + 1, T0 + 'basket').setOrigin(0.5, 1).setDepth(100 + (BASKET[0] + BASKET[1]) * 10 + 5).setVisible(true));
      sc.basketImg.setDepth(sc.naps[0].dep + 1);
      sc.dyn.push(function (ax, ay) {
        for (var i = sc.naps.length - 1; i >= 0; i--) {
          var n = sc.naps[i], im = n.img; if (!im.visible) continue;
          var hw = Math.max(6, 6 * n.O.k), hh = Math.max(10, 16 * n.O.k);
          if (ax > im.x - hw && ax < im.x + hw && ay > im.y - hh && ay < im.y + 1)
            return { kind: 'static', s: { x: im.x - hw, y: im.y - hh - 2, w: hw * 2, h: 4, kind: 'velda', fn: function () { n.pose = 3; n.poseT = 900; L.sfx('click'); }, texts: n.O.key === 'pipkin' ? ['Mmf. I am FIERCE. I am fiercely asleep.', 'Zzz... small letters... zzz...'] : ['Mm? Oh. I was only resting my eyes. And the rest of me.', 'Five more minutes of being the prettiest owl. Zzz.'], info: function () { return { name: n.O.name, role: n.O.role, activity: n.O.key === 'pipkin' ? 'Curled up in a basket by the hearth' : 'Dozing on the bedpost' }; } } };
        }
        return null;
      });
      sc.sortSpin = 0; sc.potHoot = 0; sc.kz = 1800; sc.steam = 1500;
    },
    tick: function (sc, dt, t, time) {
      if (!sc.naps) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      var nt = night(t), art = sc.art;
      sc.naps.forEach(function (n) {
        n.img.setVisible(nt);
        if (!nt) return;
        n.poseT -= dt; if (n.poseT <= 0) { n.pose = 2; n.poseT = 2500; }
        n.img.setFrame('f' + (n.pose === 3 ? 3 : (Math.floor(time / 2600 + n.zz) % 9 === 0 ? 1 : 2)));
        n.zz -= dt; if (n.zz <= 0) { n.zz = 2600 + Math.random() * 1500; sc.puff(n.x + 8, n.y - 22 * n.O.k, 'gwi-zzz', -9, 2400, 5260); }
      });
      // steam from the kettle, now and then; the teapot's affronted hoot after a poke; the sorter's cogs ticking after a crank
      sc.steam -= dt; if (sc.steam <= 0) { sc.steam = 900 + Math.random() * 900; sc.puff(art.kettleAt[0] + 5, art.kettleAt[1], 'gwi-steam', -12, 1600, 5240); }
      if (sc.potHoot > 0) sc.potHoot -= dt;
      if (sc.sortSpin > 0) { sc.sortSpin -= dt; if (Math.floor(sc.sortSpin / 140) !== Math.floor((sc.sortSpin + dt) / 140)) sc.puff(art.eggs['home-letter-sorter'].sx - 18, art.eggs['home-letter-sorter'].sy + 8, 'gwi-sparkle', 8, 500, 5240); }
      // the keeper snoring in bed
      L.sleepTick(sc, dt, t);                                                          // v29: lying in bed under the patchwork, with zzz over the pillow
    },
    people: [{
      name: 'Old Mother Thistledown', role: 'Owl-keeper', look: THISTLE, leaveAct: 'Heading back through to her owls', awayAct: 'Up in the loft with the owls',
      present: function (t) { return keeperHome(t); },
      start: function (t) { return night(t) ? 'bed' : 'tea'; },
      spots: H, edges: EDGES,
      next: function (at, t) {
        if (night(t)) return at === 'bed' ? (Math.random() < 0.15 ? 'chair' : 'bed') : 'bed';
        var pool = ['tea', 'tea', 'hearth', 'chair', 'rug', 'sorter'].filter(function (s) { return s !== at; });
        return pool[(Math.random() * pool.length) | 0];
      },
      lines: {
        rug: ['Knit one, purl one, drop the stitch, blame the owl.', 'This scarf is for Grandmother Hoot. She has a long neck. Longer every winter, she says.'],
        chair: ['Five minutes. Wake me if the hen starts anything.', 'This chair knows my back better than my own doctor.'],
        hearth: ['The kettle has opinions about when it is ready. It is never when I am.', 'A watched pot never boils. A sung-at pot boils at once.'],
        bed: ['Zzz... no, Pipkin... you cannot carry the piano...', 'Mmf. Is that the hen? Let her wait. Let them ALL wait.'],
        tea: ['Mint, with two biscuits. The second biscuit is a medical necessity.', 'Tea at noon, or the afternoon deliveries all arrive late. It is a known thing.'],
        sorter: ['Another one for the lake serpent. Into the chute it goes. The chute coughs.', 'It sorts by smell, not by address. That is why it is so accurate.'],
        click: ['Welcome in, dear. Wipe your talons. Do not tell the owls how comfortable it is down here.', 'Forty years of stairs, and all I ever wanted was a kettle and a door that closes.', 'Do mind the teapot. He is a little sensitive. About being a teapot.'],
        arrive: ['Tea time! Kettle on, owls out, door shut.'], leave: ['Back to my feathered lot. They will have rearranged the perches again.']
      }
    }]
  });
  GW.Interior.EGGS.push(
    { id: 'home-hoot-teapot', room: 'owlery-home', label: 'An owl-shaped teapot in the keeper\'s cottage that hoots when you lift the lid. A gift from Grandmother Hoot, "as a joke, in an earlier century".' },
    { id: 'home-letter-sorter', room: 'owlery-home', label: 'A brass letter-sorting contraption that drops your letter down a chute marked "NOT FOR DRAGONS". Somewhere, a dragon is relieved.' }
  );
})();
