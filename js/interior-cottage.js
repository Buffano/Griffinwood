/* Griffinwood Village - js/interior-cottage.js (v5)
 * The blue-roof cottage interior: Tallow Cottage, home of Wren Tallow (weaver) and her daughter Nell.
 * Registers itself with GW.Interior.addRoom(); load after js/interior.js. All art is original.
 * By day Wren weaves, bakes and tidies while Nell is out playing; from t 0.82 to 0.20 Nell sleeps in her bed.
 * Eggs: 'blue-ocarina' (mantel) and 'big-sleepy-plush' (bedroom corner), reported through onEgg once each.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, STONE = C.STONE, IRON = C.IRON, RW = C.RW, RH = C.RH, WH = C.WH;
  function nellAsleep(t) { return t >= 0.82 || t < 0.2; }

  var WREN = L.prep({ key: 'wren', skin: 0xe8b08a, hair: 0x7a3e22, dress: 0x5f8a4a, shawl: 0x4f7fb0, apron: 0xf0e2c8, apronD: 0xd2c2a2, shoe: 0x4a3020, hat: 0xd8607a, kerchief: true, glasses: false, pin: 0xd8607a, sprig: 0x9a7ac8, eye: 0x2b1c30 });

  // full-room canvas helper for furniture that needs its own depth
  function layer() { var l = mk(RW, RH); l.g.imageSmoothingEnabled = false; return l; }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function shadowOn(g, cx, cy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }

  var ART = null;
  function paint() {
    if (ART && !ART._freed) return ART;
    var K = L.roomKit({
      seed: 777, door: { u0: 78 },
      planks: ['#c8955a', '#ad7a46', '#8a5a34', '#6e4428', '#e0b078'],
      plaster: [['#fbf4e6', '#f2e6cc', '#e0d0b0'], ['#e4d4b8', '#d4c2a2', '#bea98a']],
      wains: { base: '#2f5f7a', panel: '#4f86a8', hi: '#7fb0cc', lo: '#264a60', rail: '#e8dcc0', mid: '#3f7090' },
      postsR: [[0, 3], [44, 3], [92, 3], [125, 3]], postsL: [[0, 3], [24, 3], [64, 3], [109, 3]],
      rug: function (ix, iy) {
        var rx = (ix - 1.85) / 1.05, ry = (iy - 3.05) / 0.9, rd = Math.sqrt(rx * rx + ry * ry);
        if (rd < 1) { var ring = Math.floor(rd * 7); return ['#e8dcc0', '#4f86a8', '#e8dcc0', '#d8607a', '#4f86a8', '#e8dcc0', '#2f5f7a'][ring]; }
        var tx = (ix - 6.2) / 1.15, ty = (iy - 3.55) / 0.95, td = Math.sqrt(tx * tx + ty * ty);
        if (td < 1) return td > 0.86 ? '#c8a050' : ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1 ? '#a8d0b0' : '#f0d8a0');
        return null;
      },
      decor: function (WR, WL) {   // stencilled flowers along the plaster above the wainscot
        [[WR, 128], [WL, 112]].forEach(function (q) { for (var u = 6; u < q[1] - 4; u += 12) { q[0].F(u, 31, 1, 3, '#7aa86a'); q[0].F(u - 1, 34, 3, 1, '#d8607a'); q[0].F(u, 35, 1, 1, '#f0b0c0'); q[0].F(u + 5, 32, 2, 1, '#7fb0cc'); } });
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, W = K.W, i, y, x, k;
    var add = function (s) { art.statics.push(s); return s; };

    // ---- chimney breast with hearth on the left wall (iy 2.0..3.6), mantel with the blue ocarina
    var b0 = 2.0, b1 = 3.6, bd = 0.55, rs = rng(91);
    poly(g, [P(0, b1, 0), P(bd, b1, 0), P(bd, b1, WH), P(0, b1, WH)], '#cfc5b2');
    poly(g, [P(bd, b1, 0), P(bd, b0, 0), P(bd, b0, WH), P(bd, b1, WH)], '#a99f8e');
    for (y = 2; y < WH; y += 6) {
      for (k = 0; k < 6; k++) { var a = b0 + k * 0.27 + ((y / 6) & 1 ? 0.13 : 0), p0 = P(bd, a, y); R(g, p0[0], p0[1] - 5, 1, 5, '#8a8072'); }
      var l0 = P(bd, b0, y), l1 = P(bd, b1, y); line(g, l0[0], l0[1], l1[0], l1[1], '#8a8072');
      var f0 = P(0, b1, y), f1 = P(bd, b1, y); line(g, f0[0], f0[1], f1[0], f1[1], '#ada390');
    }
    for (k = 0; k < 40; k++) { var sp = P(bd, b0 + rs() * 1.6, 4 + rs() * 80); R(g, sp[0], sp[1], 2, 1, rs() < 0.5 ? '#bdb3a0' : '#958b7c'); }
    // firebox opening (dark arch) on the +ix face
    var fz = 22, fa = 2.35, fb = 3.25;
    for (k = 0; k <= 40; k++) { var t = k / 40, a2 = fa + (fb - fa) * t, hz = fz - 6 + Math.round(6 * Math.sin(t * Math.PI)), pb = P(bd, a2, 0); R(g, pb[0], pb[1] - hz, 1, hz, k < 3 || k > 37 ? '#5a5048' : mix('#1a1012', '#3a2420', t * (1 - t) * 2)); }
    var hb = P(bd + 0.25, fb + 0.05, 0), ha = P(bd + 0.25, fa - 0.05, 0); poly(g, [P(bd, fa - 0.1, 0), P(bd + 0.35, fa - 0.1, 0), P(bd + 0.35, fb + 0.1, 0), P(bd, fb + 0.1, 0)], '#7a7066');
    void hb; void ha;
    var logA = P(bd - 0.1, 2.55, 3), logB = P(bd - 0.1, 3.05, 3); line(g, logA[0], logA[1], logB[0], logB[1], '#5e3a26'); line(g, logA[0], logA[1] + 1, logB[0], logB[1] + 1, '#3a2218');
    var fireAt = P(bd - 0.05, 2.8, 2);
    halo(gg, fireAt[0], fireAt[1] - 6, 38, '#ff9a40', 0.6);
    // kettle on a hook
    var kp = P(bd - 0.1, 2.8, 15); line(g, kp[0], kp[1] - 8, kp[0], kp[1] - 3, IRON[2]); R(g, kp[0] - 4, kp[1] - 3, 9, 6, IRON[2]); R(g, kp[0] - 3, kp[1] - 3, 7, 1, IRON[0]); R(g, kp[0] + 5, kp[1] - 2, 2, 1, IRON[2]);
    // mantel shelf
    var mz = 40;
    poly(g, [P(bd - 0.05, b0 - 0.1, mz), P(bd + 0.18, b0 - 0.1, mz), P(bd + 0.18, b1 + 0.1, mz), P(bd - 0.05, b1 + 0.1, mz)], WOODH);
    poly(g, [P(bd + 0.18, b0 - 0.1, mz), P(bd + 0.18, b1 + 0.1, mz), P(bd + 0.18, b1 + 0.1, mz - 3), P(bd + 0.18, b0 - 0.1, mz - 3)], WOODD);
    // mantel things: candle, clock, jar of buttons, the ocarina, candle
    var mp = function (a) { return P(bd + 0.06, a, mz); };
    var c1 = mp(2.15); K.candle(c1[0], c1[1], 6, true);
    var ck = mp(2.55); R(g, ck[0] - 4, ck[1] - 11, 8, 11, OUT); R(g, ck[0] - 3, ck[1] - 10, 6, 10, WOOD); R(g, ck[0] - 2, ck[1] - 9, 4, 4, '#f6ecd8'); R(g, ck[0], ck[1] - 8, 1, 2, OUT); R(g, ck[0], ck[1] - 7, 2, 1, OUT); R(g, ck[0] - 1, ck[1] - 4, 2, 3, GOLD);
    var oc = mp(2.95);       // the small blue ocarina (egg)
    R(g, oc[0] - 5, oc[1] - 5, 10, 4, OUT); R(g, oc[0] - 4, oc[1] - 6, 7, 1, OUT); R(g, oc[0] + 4, oc[1] - 7, 3, 3, OUT);
    R(g, oc[0] - 4, oc[1] - 5, 8, 3, '#4f86e0'); R(g, oc[0] - 3, oc[1] - 6, 5, 1, '#7fb0ff'); R(g, oc[0] + 4, oc[1] - 6, 2, 1, '#4f86e0');
    R(g, oc[0] - 2, oc[1] - 4, 1, 1, '#1e2e60'); R(g, oc[0], oc[1] - 4, 1, 1, '#1e2e60'); R(g, oc[0] + 2, oc[1] - 4, 1, 1, '#1e2e60'); R(g, oc[0] - 3, oc[1] - 5, 1, 1, '#d8e8ff'); R(g, oc[0] - 4, oc[1] - 3, 7, 1, '#2f5fb0');
    halo(mg, oc[0], oc[1] - 4, 8, '#5f9aff', 0.4);
    add({ x: oc[0] - 7, y: oc[1] - 10, w: 15, h: 12, egg: 'blue-ocarina', text: 'A small blue ocarina. Hum one note and the clock seems to tick backwards.' });
    art.eggs['blue-ocarina'] = { sx: oc[0] + 6, sy: oc[1] - 10 };
    var c2 = mp(3.4); K.candle(c2[0], c2[1], 5, true);
    add({ x: P(bd + 0.3, 3.25, 0)[0] - 4, y: fireAt[1] - 26, w: 30, h: 28, fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 6, 'gwi-ember', 10, null, 30); L.sfx('click'); }, texts: ['The fire crackles and pops.', 'Snap! A spark jumps out and fizzles on the stones.', 'Warm as toast. The kettle starts to sing.'] });

    // ---- dresser with crockery (left wall, iy 0.35..1.75)
    var dish = ['#f6ecd8', '#7fb0cc', '#d8607a', '#f2c44e', '#9ac08a'];
    K.shelf('L', 0.35, 1.75, [16, 34, 50, 66], 41, false, function (p, r3, zi) {
      var c = dish[(r3() * dish.length) | 0];
      if (zi % 2 === 0) { R(g, p[0] - 4, p[1] - 9, 8, 9, OUT); R(g, p[0] - 3, p[1] - 8, 6, 7, c); R(g, p[0] - 1, p[1] - 6, 2, 2, mix(c, '#2a1838', 0.3)); R(g, p[0] - 3, p[1] - 8, 1, 2, '#ffffff'); return 0.42; }
      R(g, p[0] - 3, p[1] - 6, 6, 6, OUT); R(g, p[0] - 2, p[1] - 5, 4, 5, c); R(g, p[0] - 3, p[1] - 6, 6, 1, '#b0703a'); R(g, p[0] + 3, p[1] - 4, 1, 2, OUT); R(g, p[0] - 2, p[1] - 4, 1, 1, '#ffffff'); return 0.3;
    });
    add({ x: P(0.2, 1.75, 70)[0] - 2, y: P(0.2, 0.35, 70)[1] - 4, w: 26, h: 60, texts: ['Plates with painted flowers. One has a crayon cat on it.', 'Jars of jam: plum, gooseberry, and one labelled "NELL\'S - KEEP OUT".'] });

    // ---- tapestry above the loom (right wall), bunting and a drawing over the bed
    poly(g, [P(0.9, 0.03, 86), P(2.75, 0.03, 86), P(2.75, 0.03, 58), P(0.9, 0.03, 58)], WOODD);
    for (k = 0; k < 10; k++) { var z0 = 84 - k * 2.6, col = ['#2f5f7a', '#4f86a8', '#7fb0cc', '#e8dcc0', '#d8607a', '#4f86a8', '#2f5f7a', '#f2c44e', '#7fb0cc', '#2f5f7a'][k]; poly(g, [P(0.98, 0.04, z0), P(2.67, 0.04, z0), P(2.67, 0.04, z0 - 2.6), P(0.98, 0.04, z0 - 2.6)], col); }
    for (k = 0; k < 8; k++) { var tp = P(1.05 + k * 0.22, 0.05, 58); R(g, tp[0], tp[1], 1, 3, '#e8dcc0'); }
    add({ x: P(0.9, 0.03, 86)[0], y: P(0.9, 0.03, 86)[1], w: 32, h: 40, text: 'A wall-hanging in seven blues: the moat at seven times of day.' });
    var bz = 80; for (k = 0; k < 9; k++) { var q0 = P(5.6 + k * 0.24, 0.05, bz - Math.sin(k / 8 * Math.PI) * 6); poly(g, [[q0[0] - 2, q0[1]], [q0[0] + 3, q0[1] + 2], [q0[0], q0[1] + 7]], ['#d8607a', '#f2c44e', '#7fb0cc', '#9ac08a'][k % 4]); }
    var dr = [P(6.3, 0.03, 70), P(7.1, 0.03, 70), P(7.1, 0.03, 56), P(6.3, 0.03, 56)]; poly(g, dr, '#fbf6ea');
    var dc = P(6.7, 0.04, 66); R(g, dc[0] - 4, dc[1], 8, 1, '#4f86a8'); R(g, dc[0] - 2, dc[1] - 3, 4, 3, '#f2c44e'); R(g, dc[0] + 2, dc[1] + 2, 1, 4, '#5aa852'); R(g, dc[0] - 3, dc[1] + 4, 3, 2, '#d8607a'); R(g, dc[0] + 1, dc[1] + 1, 1, 1, OUT);
    add({ x: dr[0][0], y: dr[0][1] - 2, w: 14, h: 18, text: 'A crayon drawing: "MUM, ME AND A DRAGON (FRIENDLY)".' });
    // hanging dried flowers by the hearth, window sill pot, bedside lantern
    for (i = 0; i < 4; i++) K.herb(P(0.12, 0.5 + i * 0.45, WH - 6), i + 1, 3 + (i * 3) % 5);
    for (i = 0; i < 3; i++) K.herb(P(0.12, 4.2 + i * 0.5, WH - 6), i, 4 + i);
    poly(g, [P(3.4, 0, 34), P(5.3, 0, 34), P(5.3, 0.3, 34), P(3.4, 0.3, 34)], WOODH); poly(g, [P(3.4, 0.3, 34), P(5.3, 0.3, 34), P(5.3, 0.3, 31), P(3.4, 0.3, 31)], WOODD);
    var wp = P(4.6, 0.18, 34); R(g, wp[0] - 4, wp[1] - 5, 8, 5, '#4f86a8'); R(g, wp[0] - 4, wp[1] - 5, 8, 1, '#7fb0cc'); [[-3, -8, '#d8607a'], [0, -10, '#f2c44e'], [3, -8, '#d8607a'], [-1, -7, '#5aa852'], [2, -6, '#5aa852']].forEach(function (o) { R(g, wp[0] + o[0], wp[1] + o[1], 2, 2, o[2]); });
    var ls = P(5.3, 0.45); shadowOn(g, 5.3, 0.45, 7, 3); R(g, ls[0] - 5, ls[1] - 12, 10, 3, WOODH); R(g, ls[0] - 4, ls[1] - 9, 2, 9, WOODD); R(g, ls[0] + 2, ls[1] - 9, 2, 9, WOODD);
    R(g, ls[0] - 3, ls[1] - 20, 6, 8, IRON[2]); R(g, ls[0] - 2, ls[1] - 19, 4, 6, '#ffd98a'); R(g, ls[0] - 2, ls[1] - 21, 4, 1, IRON[1]); halo(gg, ls[0], ls[1] - 16, 26, '#ffc070', 0.5);
    // yarn basket by the loom
    shadowOn(g, 3.05, 1.5, 9, 4); var yb = P(3.05, 1.5); for (y = 0; y < 6; y++) { var yw = 7 - Math.abs(y - 3); R(g, yb[0] - yw - 1, yb[1] - y, yw * 2 + 2, 1, (y & 1) ? '#c49a5a' : '#8f6a36'); }
    [[-4, -8, '#d8607a'], [0, -9, '#4f86a8'], [4, -8, '#f2c44e'], [-2, -11, '#9ac08a']].forEach(function (b) { R(g, yb[0] + b[0] - 2, yb[1] + b[1], 5, 4, OUT); R(g, yb[0] + b[0] - 1, yb[1] + b[1], 3, 3, b[2]); R(g, yb[0] + b[0] - 1, yb[1] + b[1], 1, 1, '#ffffff'); });
    line(g, yb[0] + 4, yb[1] - 7, yb[0] + 10, yb[1] + 2, '#f2c44e');
    add({ x: yb[0] - 9, y: yb[1] - 13, w: 18, h: 15, text: 'Yarn: rose, sky, butter and moss. One ball has clearly met the cat next door.' });
    // ---- toys on the play rug
    var hp = P(5.6, 3.1); shadowOn(g, 5.6, 3.1, 9, 3);       // wooden horse on wheels
    R(g, hp[0] - 7, hp[1] - 4, 14, 2, WOODD); R(g, hp[0] - 6, hp[1] - 2, 3, 3, OUT); R(g, hp[0] + 4, hp[1] - 2, 3, 3, OUT);
    R(g, hp[0] - 5, hp[1] - 11, 10, 7, '#c08a58'); R(g, hp[0] + 3, hp[1] - 17, 5, 8, '#c08a58'); R(g, hp[0] + 6, hp[1] - 15, 3, 2, '#c08a58'); R(g, hp[0] + 2, hp[1] - 17, 2, 7, '#5e3a26'); R(g, hp[0] + 6, hp[1] - 16, 1, 1, OUT); R(g, hp[0] - 7, hp[1] - 10, 2, 5, '#5e3a26'); R(g, hp[0] - 4, hp[1] - 9, 7, 1, '#d8607a');
    add({ x: hp[0] - 9, y: hp[1] - 19, w: 19, h: 20, text: 'A wooden horse on wheels, named Biscuit. He is very fast (when pushed).' });
    var bk = P(6.55, 3.3); [['#d8607a', 0, 0], ['#4f86a8', 6, 0], ['#f2c44e', 3, -6], ['#9ac08a', 12, 2]].forEach(function (q) { R(g, bk[0] + q[1] - 3, bk[1] + q[2] - 6, 6, 6, OUT); R(g, bk[0] + q[1] - 2, bk[1] + q[2] - 5, 4, 4, q[0]); R(g, bk[0] + q[1] - 1, bk[1] + q[2] - 4, 2, 2, '#ffffff'); });
    add({ x: bk[0] - 5, y: bk[1] - 13, w: 21, h: 15, text: 'Blocks spelling N-E-L-L. Well, N-E-L and one upside-down L.' });
    var bl = P(6.9, 4.15); R(g, bl[0] - 3, bl[1] - 6, 6, 6, OUT); R(g, bl[0] - 2, bl[1] - 5, 4, 4, '#d8607a'); R(g, bl[0] - 2, bl[1] - 3, 4, 1, '#ffffff'); R(g, bl[0] - 1, bl[1] - 5, 1, 1, '#ffe0e8');
    var tb = P(5.85, 4.25); poly(g, [[tb[0] - 7, tb[1] - 3], [tb[0] + 7, tb[1] - 3], [tb[0] + 5, tb[1]], [tb[0] - 5, tb[1]]], '#8a5a3a'); R(g, tb[0], tb[1] - 12, 1, 9, WOODD); poly(g, [[tb[0] + 1, tb[1] - 12], [tb[0] + 6, tb[1] - 5], [tb[0] + 1, tb[1] - 5]], '#fbf6ea'); R(g, tb[0] - 5, tb[1] - 3, 10, 1, '#4f86a8');
    add({ x: tb[0] - 8, y: tb[1] - 13, w: 17, h: 14, text: 'A toy boat, the Nellie May. Undefeated in the bathtub.' });
    add({ x: bl[0] - 4, y: bl[1] - 7, w: 8, h: 8, text: 'A red ball. It has a bite mark. Nobody owns a dog. Mysterious.' });

    // ---- front of the room: woodpile by the hearth, boots by the door, laundry basket, a potted lemon tree
    shadowOn(g, 0.55, 4.2, 12, 5);
    for (k = 0; k < 9; k++) { var lg = P(0.32 + (k % 3) * 0.17, 3.95 + (k % 3) * 0.12, 4 + Math.floor(k / 3) * 5); R(g, lg[0] - 6, lg[1] - 4, 12, 5, OUT); R(g, lg[0] - 5, lg[1] - 3, 10, 3, k & 1 ? '#8a5a34' : '#a9744a'); R(g, lg[0] + 4, lg[1] - 3, 2, 3, '#e0c08a'); R(g, lg[0] + 5, lg[1] - 2, 1, 1, '#a9744a'); }
    add({ x: P(0.3, 4.4)[0] - 10, y: P(0.3, 4.4)[1] - 22, w: 26, h: 22, text: 'Firewood, stacked by someone small and very proud of it.' });
    [[0.95, 6.55], [1.3, 6.65]].forEach(function (b) { var bt = P(b[0], b[1]); R(g, bt[0] - 3, bt[1] - 9, 6, 9, OUT); R(g, bt[0] - 2, bt[1] - 8, 4, 7, '#6e4428'); R(g, bt[0] - 2, bt[1] - 2, 7, 3, OUT); R(g, bt[0] - 1, bt[1] - 1, 5, 1, '#6e4428'); R(g, bt[0] - 2, bt[1] - 8, 4, 1, '#d8607a'); });
    var lb = P(5.6, 6.3); shadowOn(g, 5.6, 6.3, 12, 4); for (y = 0; y < 9; y++) { var lw = 11 - Math.abs(y - 5); R(g, lb[0] - lw - 1, lb[1] - y, lw * 2 + 2, 1, (y & 1) ? '#c49a5a' : '#8f6a36'); }
    R(g, lb[0] - 9, lb[1] - 12, 8, 4, '#7fb0cc'); R(g, lb[0] - 2, lb[1] - 13, 9, 5, '#f6ecd8'); R(g, lb[0] + 4, lb[1] - 11, 5, 3, '#d8607a'); R(g, lb[0] - 1, lb[1] - 12, 3, 1, '#ffffff');
    add({ x: lb[0] - 12, y: lb[1] - 15, w: 24, h: 16, text: 'Laundry. One small sock has escaped and is hiding under the bed.' });
    var lt = P(7.3, 5.75); shadowOn(g, 7.3, 5.75, 9, 4); R(g, lt[0] - 5, lt[1] - 9, 10, 9, '#b8603a'); R(g, lt[0] - 5, lt[1] - 9, 10, 2, '#d8804a'); R(g, lt[0], lt[1] - 20, 1, 11, '#6e4428');
    for (k = 0; k < 22; k++) { var la = k * 2.4, lr = 3 + (k % 4) * 2; R(g, lt[0] + Math.round(Math.cos(la) * lr), lt[1] - 26 + Math.round(Math.sin(la) * lr * 0.7), 2, 2, k % 3 ? '#3b8246' : '#5aa852'); }
    [[-4, -27], [3, -24], [-1, -31], [5, -29]].forEach(function (o) { R(g, lt[0] + o[0], lt[1] + o[1], 2, 2, '#f5d040'); });
    add({ x: lt[0] - 9, y: lt[1] - 34, w: 18, h: 34, text: 'A potted lemon tree. Four lemons. Nell has named all of them.' });

    // ---- furniture with their own depth: loom, table, bed, plush
    var lm = layer(), q = lm.g, lx0 = 1.05, lx1 = 2.6, ly = 0.75;
    shadowOn(q, 1.85, 0.95, 26, 6);
    [lx0, lx1].forEach(function (x0) { box(q, x0 - 0.06, 0.3, x0 + 0.06, 1.15, 0, 46, WOODH, WOOD, WOODD); });
    box(q, lx0, 0.38, lx1, 0.5, 42, 46, WOODH, WOOD, WOODD);
    var wt = ['#2f5f7a', '#4f86a8', '#7fb0cc', '#e8dcc0', '#d8607a', '#f2c44e'];
    for (k = 0; k < 26; k++) { var ax = lx0 + 0.08 + k * (lx1 - lx0 - 0.16) / 25, top2 = P(ax, 0.48, 42), bot = P(ax, ly + 0.25, 20); line(q, top2[0], top2[1], bot[0], bot[1], wt[k % wt.length]); }
    for (k = 0; k < 6; k++) { var zc = 20 + k * 2; poly(q, [P(lx0 + 0.06, ly + 0.25, zc), P(lx1 - 0.06, ly + 0.25, zc), P(lx1 - 0.06, ly + 0.25, zc + 2), P(lx0 + 0.06, ly + 0.25, zc + 2)], wt[k]); }
    box(q, lx0, ly + 0.2, lx1, ly + 0.35, 16, 20, WOODH, WOOD, WOODD);
    box(q, lx0 + 0.1, 1.0, lx1 - 0.1, 1.12, 4, 6, WOODH, WOOD, WOODD);
    var sh = P(1.6, ly + 0.27, 28); R(q, sh[0] - 5, sh[1] - 1, 10, 2, '#c79460'); R(q, sh[0] - 2, sh[1] - 2, 4, 1, '#d8607a');
    var loomHit = { x: P(lx0, 1.15, 46)[0] - 2, y: P(lx0, 0.3, 46)[1] - 4, w: 30, h: 46, texts: ['A blanket in seven blues, half woven. "For Nell\'s birthday. Don\'t tell."', 'Over, under, over. The loom clacks like a happy duck.'] };
    // kitchen table with bread, teapot, cups and an oil lamp; two stools
    var tl = layer(), t2 = tl.g, tx0 = 2.6, tx1 = 4.2, ty0 = 3.9, ty1 = 5.0, TH = 18;
    shadowOn(t2, 3.4, 4.55, 28, 9);
    [[tx0 + 0.1, ty0 + 0.1], [tx1 - 0.1, ty0 + 0.1], [tx0 + 0.1, ty1 - 0.1], [tx1 - 0.1, ty1 - 0.1]].forEach(function (l) { box(t2, l[0] - 0.05, l[1] - 0.05, l[0] + 0.05, l[1] + 0.05, 0, TH, WOOD, WOOD, WOODD); });
    box(t2, tx0, ty0, tx1, ty1, TH - 3, TH, '#d8aa70', '#b98450', '#86583a');
    for (k = 1; k < 4; k++) { var e0 = P(tx0, ty0 + k * 0.27, TH), e1 = P(tx1, ty0 + k * 0.27, TH); line(t2, e0[0], e0[1], e1[0], e1[1], '#c08a58'); }
    var bp = P(3.0, 4.35, TH); R(t2, bp[0] - 7, bp[1] - 5, 14, 5, OUT); R(t2, bp[0] - 6, bp[1] - 5, 12, 4, '#d89a50'); R(t2, bp[0] - 5, bp[1] - 6, 10, 1, OUT); R(t2, bp[0] - 4, bp[1] - 6, 8, 1, '#e8b870'); R(t2, bp[0] - 3, bp[1] - 4, 1, 1, '#f4d8a0'); R(t2, bp[0], bp[1] - 4, 1, 1, '#f4d8a0'); R(t2, bp[0] + 3, bp[1] - 4, 1, 1, '#f4d8a0');
    var breadHit = { x: bp[0] - 8, y: bp[1] - 8, w: 16, h: 9, text: 'Fresh bread. Do not poke it. (You poked it.)' };
    var tp2 = P(3.75, 4.3, TH); R(t2, tp2[0] - 5, tp2[1] - 8, 10, 8, OUT); R(t2, tp2[0] - 4, tp2[1] - 7, 8, 6, '#7fb0cc'); R(t2, tp2[0] - 4, tp2[1] - 7, 8, 1, '#a8d0e8'); R(t2, tp2[0] - 1, tp2[1] - 10, 3, 2, OUT); R(t2, tp2[0] + 4, tp2[1] - 6, 3, 1, OUT); R(t2, tp2[0] + 6, tp2[1] - 8, 1, 2, OUT); R(t2, tp2[0] - 6, tp2[1] - 6, 1, 4, OUT); R(t2, tp2[0] - 2, tp2[1] - 5, 2, 2, '#d8607a');
    var teaHit = { x: tp2[0] - 7, y: tp2[1] - 11, w: 15, h: 12, text: 'The teapot is still warm. Chamomile, with a cheeky spoon of honey.' };
    [[3.5, 4.75], [3.95, 4.7]].forEach(function (c) { var cp = P(c[0], c[1], TH); R(t2, cp[0] - 2, cp[1] - 4, 5, 4, OUT); R(t2, cp[0] - 1, cp[1] - 3, 3, 3, '#f6ecd8'); R(t2, cp[0] + 3, cp[1] - 3, 1, 2, OUT); });
    var lpp = P(3.4, 4.05, TH); R(t2, lpp[0] - 3, lpp[1] - 3, 7, 3, GOLDD); R(t2, lpp[0] - 2, lpp[1] - 9, 5, 6, 'rgba(255,240,200,0.6)'); R(t2, lpp[0] - 2, lpp[1] - 10, 5, 1, GOLD);
    var tableFlame = [lpp[0], lpp[1] - 4]; halo(gg, lpp[0], lpp[1] - 6, 30, '#ffc070', 0.55);
    [[2.85, 5.35], [3.9, 5.4]].forEach(function (s) { shadowOn(t2, s[0], s[1], 7, 3); box(t2, s[0] - 0.2, s[1] - 0.2, s[0] + 0.2, s[1] + 0.2, 0, 10, '#c08a58', '#9a6a40', '#6e4630'); });
    // Nell's bed along the right wall (ix 5.6..7.7, iy 0.15..1.55)
    var bdL = layer(), bg2 = bdL.g, bx0 = 5.6, bx1 = 7.7, by0 = 0.15, by1 = 1.5;
    shadowOn(bg2, 6.65, 1.3, 30, 7);
    box(bg2, bx0, by0, bx0 + 0.14, by1, 0, 30, WOODH, WOOD, WOODD);
    for (k = 0; k < 3; k++) { var hz = 30 - k; var hb2 = P(bx0 + 0.14, by0 + 0.2 + k * 0.4, hz); R(bg2, hb2[0] - 1, hb2[1] - 3, 3, 3, GOLD); }
    box(bg2, bx0 + 0.14, by0, bx1, by1, 0, 9, '#c08a58', '#9a6a40', '#6e4630');
    box(bg2, bx0 + 0.14, by0 + 0.05, bx1 - 0.05, by1 - 0.05, 9, 13, '#f6ecd8', '#e6dcc4', '#c8bca0');
    box(bg2, bx1 - 0.1, by0, bx1, by1, 0, 18, WOODH, WOOD, WOODD);
    // pillow
    box(bg2, bx0 + 0.2, by0 + 0.25, bx0 + 0.6, by1 - 0.25, 13, 17, '#ffffff', '#efe6d4', '#d8ccb4');
    // patchwork quilt over the lower two thirds
    var qc = ['#d8607a', '#f2c44e', '#7fb0cc', '#9ac08a', '#e8dcc0', '#4f86a8'];
    for (var qi = 0; qi < 6; qi++) for (var qj = 0; qj < 3; qj++) {
      var u0 = bx0 + 0.7 + qi * 0.16, v0 = by0 + 0.02 + qj * 0.44, u1 = u0 + 0.16, v1 = v0 + 0.44, z = 14;
      poly(bg2, [P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)], qc[(qi + qj * 2) % qc.length]);
    }
    poly(bg2, [P(bx0 + 0.7, by1 - 0.02, 14), P(bx1 - 0.1, by1 - 0.02, 14), P(bx1 - 0.1, by1 + 0.02, 4), P(bx0 + 0.7, by1 + 0.02, 4)], '#c8506a');
    for (k = 0; k < 6; k++) { var fq = P(bx0 + 0.75 + k * 0.16, by1 + 0.02, 6); R(bg2, fq[0], fq[1] - 6, 2, 6, qc[(k + 1) % qc.length]); }
    var qline = P(bx0 + 0.7, by0 + 0.02, 14), qline2 = P(bx0 + 0.7, by1 - 0.02, 14); line(bg2, qline[0], qline[1], qline2[0], qline2[1], '#f6ecd8');
    // sleeping Nell overlay (head on the pillow and a lump under the quilt)
    var NL = layer(), n2 = NL.g, hd = P(bx0 + 0.42, by0 + 0.72, 19);
    poly(n2, [P(bx0 + 0.7, by0 + 0.35, 14), P(bx0 + 1.6, by0 + 0.35, 14), P(bx0 + 1.6, by1 - 0.3, 14), P(bx0 + 0.7, by1 - 0.3, 14)], 'rgba(0,0,0,0)');
    for (k = 0; k < 4; k++) { var lu = P(bx0 + 0.75 + k * 0.22, by0 + 0.7, 15 + (k === 1 || k === 2 ? 3 : 2)); R(n2, lu[0] - 6, lu[1] - 1, 12, 3, k & 1 ? '#e8607a' : '#f2c44e'); R(n2, lu[0] - 6, lu[1] - 1, 12, 1, '#fff0c8'); }
    R(n2, hd[0] - 6, hd[1] - 8, 12, 9, OUT); R(n2, hd[0] - 5, hd[1] - 7, 10, 7, '#f9d8b6'); R(n2, hd[0] - 5, hd[1] - 8, 10, 3, '#f2c452'); R(n2, hd[0] - 6, hd[1] - 6, 2, 5, '#f2c452'); R(n2, hd[0] + 4, hd[1] - 6, 2, 5, '#f2c452');
    R(n2, hd[0] - 3, hd[1] - 3, 2, 1, '#2b1c30'); R(n2, hd[0] + 1, hd[1] - 3, 2, 1, '#2b1c30'); R(n2, hd[0] - 4, hd[1] - 2, 1, 1, '#f08a98'); R(n2, hd[0] + 3, hd[1] - 2, 1, 1, '#f08a98'); R(n2, hd[0], hd[1] - 1, 1, 1, '#c86a6a');
    R(n2, hd[0] - 7, hd[1] - 2, 3, 3, '#3aa69c'); R(n2, hd[0] - 7, hd[1] - 2, 3, 1, '#5fc8bc');
    // the huge sleepy plush in the bedroom corner (egg)
    var PL = layer(), p2 = PL.g, pc = P(7.3, 2.45), pw2 = 17, ph = 26;
    shadowOn(p2, 7.3, 2.45, 19, 6);
    // an original giant moon-owl plush: lavender body, cream chest, ear tufts, sleepy closed eyes, orange beak and feet
    for (y = 0; y < ph; y++) { var rr = Math.sqrt(Math.max(0, 1 - Math.pow((y - ph * 0.55) / (ph * 0.55), 2))), ww = Math.round(pw2 * rr); if (ww < 1) continue; R(p2, pc[0] - ww - 1, pc[1] - y - 1, ww * 2 + 2, 1, OUT); R(p2, pc[0] - ww, pc[1] - y - 1, ww * 2, 1, y < 4 ? '#6f5c9e' : '#8a74b8'); R(p2, pc[0] - ww, pc[1] - y - 1, 3, 1, '#a892d6'); }
    for (y = 2; y < 15; y++) { var bw = Math.round(9 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 8) / 7.5, 2)))); R(p2, pc[0] - bw, pc[1] - y - 1, bw * 2, 1, '#ece2f6'); if (y % 3 === 0 && bw > 3) { R(p2, pc[0] - 4, pc[1] - y - 1, 1, 1, '#c9b8e4'); R(p2, pc[0] + 3, pc[1] - y - 1, 1, 1, '#c9b8e4'); } }
    R(p2, pc[0] - 12, pc[1] - ph - 4, 3, 6, OUT); R(p2, pc[0] + 9, pc[1] - ph - 4, 3, 6, OUT); R(p2, pc[0] - 11, pc[1] - ph - 3, 2, 5, '#8a74b8'); R(p2, pc[0] + 9, pc[1] - ph - 3, 2, 5, '#8a74b8');
    R(p2, pc[0] - 10, pc[1] - 21, 7, 4, '#ece2f6'); R(p2, pc[0] + 3, pc[1] - 21, 7, 4, '#ece2f6');
    R(p2, pc[0] - 9, pc[1] - 19, 5, 1, OUT); R(p2, pc[0] + 4, pc[1] - 19, 5, 1, OUT); R(p2, pc[0] - 10, pc[1] - 20, 1, 1, OUT); R(p2, pc[0] + 9, pc[1] - 20, 1, 1, OUT);
    R(p2, pc[0] - 2, pc[1] - 17, 4, 2, '#f2a640'); R(p2, pc[0] - 1, pc[1] - 15, 2, 1, '#c97a26');
    R(p2, pc[0] - 18, pc[1] - 15, 4, 9, '#6f5c9e'); R(p2, pc[0] + 14, pc[1] - 15, 4, 9, '#6f5c9e'); R(p2, pc[0] - 18, pc[1] - 15, 1, 9, OUT); R(p2, pc[0] + 17, pc[1] - 15, 1, 9, OUT);
    R(p2, pc[0] - 7, pc[1] - 2, 4, 2, '#f2a640'); R(p2, pc[0] + 3, pc[1] - 2, 4, 2, '#f2a640');
    var plushHit = { x: pc[0] - 18, y: pc[1] - ph - 4, w: 36, h: ph + 5, egg: 'big-sleepy-plush', text: 'A huge, round, very sleepy moon-owl plush. It blocks the corner. It has never once moved.' };
    art.eggs['big-sleepy-plush'] = { sx: pc[0] + 12, sy: pc[1] - ph };

    // statics are tested front-first: plush, table things, bed, loom, then the wall items added above
    art.statics.unshift(plushHit, teaHit, breadHit, loomHit); art.plushHit = plushHit;
    art.pieces = { loom: lm.c, table: tl.c, bed: bdL.c, nell: NL.c, plush: PL.c };
    art.fireAt = fireAt; art.tableFlame = tableFlame;
    art.bedRect = { x: P(bx0, by1, 13)[0] - 2, y: P(bx0, by0, 30)[1] - 2, w: P(bx1, by1)[0] - P(bx0, by1)[0] + 4, h: P(bx1, by1)[1] - P(bx0, by0, 30)[1] + 2 };
    art.nellHead = hd;
    L.finishKit(K);
    // fire frames for the hearth
    var FI = mk(24 * 3, 14);
    for (k = 0; k < 3; k++) for (x = 0; x < 20; x++) { var fh = 3 + Math.round(4 * Math.abs(Math.sin(x * 0.8 + k * 1.9))) + (x > 5 && x < 15 ? 4 : 0); for (y = 0; y < fh; y++) R(FI.g, k * 24 + 2 + x, 13 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 5 ? '#ffb030' : '#e8582a'); }
    art.fire = FI.c;
    ART = art;
    return art;
  }

  var WL = {
    loom: ['Over, under, over... seven blues for one blanket.', 'This one is for Nell\'s birthday. Shh!', 'The loom hums when it is happy.'],
    hearth: ['Kettle\'s on!', 'Mind the fire, it pops.'],
    table: ['Bread for the morning.', 'Flour on my nose again, isn\'t it?'],
    window: ['Nell! Supper soon! ...she can\'t hear me.', 'Boats on the water today.'],
    bed: ['Who leaves a frog in a bed? Nell does.', 'Hospital corners. Nell will undo them by noon.'],
    fire: ['Nice and toasty.', 'Shh. Nell is sleeping.'],
    click: ['Hello, love! Mind your boots on the rug.', 'Nell\'s out playing, I expect.', 'Fancy a cup of tea?', 'Wren Tallow, weaver. Blankets, scarves, the odd sock.'],
    arrive: ['Morning! Up before the hens.'], leave: ['Off to bed. Night-night, little one.']
  };

  GW.Interior.addRoom({
    key: 'cottage', building: 'gwb-cottage', foot: { x0: 33, y0: 17, x1: 36, y1: 20, h: 220 },
    signAt: function (iso) { var d = iso(32.7, 19.7); return { x: d.x, y: d.y - 88 }; },
    title: 'Tallow Cottage', sub: 'Home of Wren & Nell', subClosed: 'Shh, the house is asleep', view: 'water', doorU: 78,
    paint: paint,
    closed: function (sc) { var v = sc.people[0]; return v && v.away && !v.leaving; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-cottage-', pc = art.pieces;
      Object.keys(pc).forEach(function (k) { L.crisp(sc, T0 + k, pc[k]); });
      sc.frames(L.crisp(sc, T0 + 'fire', art.fire), 3, 24, 14);
      sc.fireAt = art.fireAt;
      sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
      sc.loom = A(sc.add.image(0, 0, T0 + 'loom').setOrigin(0, 0).setDepth(100 + (1.85 + 1.15) * 10));
      sc.table = A(sc.add.image(0, 0, T0 + 'table').setOrigin(0, 0).setDepth(100 + (4.2 + 5.0) * 10));
      sc.bed = A(sc.add.image(0, 0, T0 + 'bed').setOrigin(0, 0).setDepth(100 + (5.6 + 1.5) * 10));
      sc.nell = A(sc.add.image(0, 0, T0 + 'nell').setOrigin(0, 0).setDepth(sc.bed.depth + 0.2));
      sc.plush = A(sc.add.image(0, 0, T0 + 'plush').setOrigin(0, 0).setDepth(100 + (7.3 + 2.45) * 10));
      sc.boxes = [{ x0: 1.0, y0: 0.3, x1: 2.65, y1: 1.15, img: sc.loom }, { x0: 2.6, y0: 3.9, x1: 4.2, y1: 5.0, img: sc.table }, { x0: 5.6, y0: 0.15, x1: 7.7, y1: 1.5, img: sc.bed }];
      sc.extraFlames = [[art.tableFlame[0], art.tableFlame[1], sc.table.depth + 0.2]];
      sc.zT = 0;
      sc.dyn.push(function (ax, ay) {
        var asleep = nellAsleep(L.timeNow()), h = art.nellHead, b = art.bedRect, ph = art.plushHit;
        if (ax >= ph.x && ay >= ph.y && ax < ph.x + ph.w && ay < ph.y + ph.h) return null;
        if (asleep && ax > h[0] - 9 && ax < h[0] + 9 && ay > h[1] - 12 && ay < h[1] + 3) return { kind: 'static', s: { x: h[0] - 9, y: h[1] - 12, w: 18, h: 15, kind: 'velda', text: 'Zzz... five more minutes... zzz...', info: function () { return { name: 'Nell', role: 'Child', activity: 'Fast asleep at home' }; } } };
        if (ax > b.x && ax < b.x + b.w && ay > b.y && ay < b.y + b.h) return { kind: 'static', s: { x: b.x, y: b.y, w: b.w, h: 4, text: asleep ? 'Nell is tucked in tight. Tiptoe!' : 'Nell\'s bed. Not made. Not even a little.' } };
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var asleep = nellAsleep(t);
      sc.fire.setFrame('f' + (Math.floor(time / 110) % 3));
      sc.nell.setVisible(asleep);
      if (asleep) { sc.zT -= dt; if (sc.zT <= 0) { sc.zT = 1700; var h = sc.art.nellHead; var z = sc.puff(h[0] + 5, h[1] - 10, 'gwi-zzz', -9, 2600, 5260); z.setScale(1); } }
      if (Math.random() < dt / 900) { var f = sc.fireAt; var e = sc.add.image(f[0] + (Math.random() - 0.5) * 10, f[1] - 8, 'gwi-ember').setDepth(5245); sc.uiCam.ignore(e); sc.fx.push({ im: e, vx: (Math.random() - 0.5) * 10, vy: -18 - Math.random() * 10, life: 900, t: 0 }); }
    },
    windowLine: function (t) { return nellAsleep(t) ? 'Moonlight on the moat. A night boat glides by with its lantern lit.' : 'Sunshine on the water. Somewhere out there, Nell is up to something.'; },
    people: [{
      name: 'Wren Tallow', role: 'Weaver, Nell\'s mum', look: WREN, leaveAct: 'Heading to bed', awayAct: 'Asleep upstairs',
      present: function (t) { return t >= 0.2 && t < 0.95; },
      start: function (t) { return t >= 0.82 ? 'fire' : 'loom'; },
      spots: {
        door: { x: 0.75, y: 5.6, face: 'left' }, hub: { x: 3.2, y: 2.6 },
        loom: { x: 1.8, y: 1.6, face: 'up', anim: 'weave', act: 'Weaving at the loom', wait: [9000, 14000] },
        hearth: { x: 1.15, y: 2.8, face: 'up', anim: 'reach', act: 'Putting the kettle on', wait: [3200, 3200] },
        table: { x: 3.4, y: 3.5, face: 'down', anim: 'brew', act: 'Kneading bread', wait: [7000, 10000] },
        window: { x: 4.3, y: 0.95, face: 'up', act: 'Watching for Nell', wait: [4500, 4500] },
        bed: { x: 6.3, y: 1.95, face: 'up', act: 'Tidying Nell\'s bed', wait: [3500, 3500] },
        fire: { x: 1.3, y: 4.0, face: 'left', act: 'Warming her hands by the fire', wait: [20000, 30000] }
      },
      edges: { door: ['hub', 'fire'], hub: ['door', 'loom', 'hearth', 'table', 'window', 'bed', 'fire'], loom: ['hub', 'hearth'], hearth: ['hub', 'loom', 'fire'], table: ['hub'], window: ['hub'], bed: ['hub'], fire: ['hub', 'door', 'hearth'] },
      next: function (at, t) { if (t >= 0.82) return 'fire'; var o = ['loom', 'loom', 'hearth', 'table', 'window', 'bed'].filter(function (s) { return s !== at; }); return o[(Math.random() * o.length) | 0]; },
      lines: WL
    }]
  });
  GW.Interior.EGGS.push(
    { id: 'blue-ocarina', room: 'cottage', label: 'A small blue ocarina on the mantel. Hum one note and the clock ticks backwards.' },
    { id: 'big-sleepy-plush', room: 'cottage', label: 'A huge round sleepy plush blocking the bedroom corner. It has never once moved.' }
  );
})();
