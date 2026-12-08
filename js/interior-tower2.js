/* Griffinwood Village - js/interior-tower2.js (v20)
 * Two in-between levels of the Royal Wing tower, between the wing hallway and the Royal Tower Lookout:
 *   wing ('royalhall') tower-stair arch -> 'tower-study' -> 'tower-quarters' -> 'royal-tower' (the lookout), and back down the same way.
 * - 'tower-study'    The Tower Study: a stone room with a wall of books and a rolling ladder, a map table, a big globe on a stand,
 *                    a reading chair by a narrow sea window and a writing desk. The Dowager Countess Hesper Quill reads here in the
 *                    afternoon. Stair down (left wall, front) to the wing, stair up (right wall, front) to the quarters.
 *                    Eggs: 'study-globe-spin' (the globe), 'study-ladder-shelf' (the ladder that rolls off on its own errands).
 * - 'tower-quarters' The Tower Quarters: court sleeping quarters: a four-poster, a trunk, a washstand, a guard's cot by the stair, a
 *                    small hearth, a night window. By day the chambermaid Tilly Pennywort makes the bed; by night the Countess sleeps
 *                    in the four-poster and Sergeant Wendle Pike dozes on the edge of his cot. Stair down to the study, up to the lookout.
 *                    Eggs: 'quarters-tiny-crown' (a tiny crown on the bedpost), 'quarters-guard-bear' (a teddy in a matching helmet).
 * Both rooms are noZone rooms registered with GW.Interior.addRoom(); every stair falls back to the old target (or a text line) if the
 * room it leads to is missing. Load after js/interior.js, js/interior-bedroom.js and js/interior-tower.js. All art and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX;
  var ST = ['#ddd6c6', '#c8bfae', '#b0a692', '#928873', '#6e6656'];
  var FONT = { A: ['010', '101', '111', '101', '101'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], N: ['111', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '111', '011'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], W: ['101', '101', '101', '111', '101'], Y: ['101', '101', '010', '010', '010'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink) {
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, GOLDD); R(q, 1, 1, w - 2, h - 2, '#2a1830');
    lines.forEach(function (l, li) {
      var x = 2, y = 2 + li * 6; for (i = 0; i < l.length; i++) {
        if (l[i] === ' ') { x += 2; continue; }
        (FONT[l[i]] || FONT.O).forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); });
        x += 4;
      }
    });
    return c.c;
  }
  function archF(F, u0, w, v0, h, col) { var r = w / 2; for (var k = 0; k < w; k++) { var dx = k + 0.5 - r, top = v0 + h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); F(u0 + k, v0, 1, Math.round(top - v0), col); } }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function goRoom(sc, keys, soft) {
    var rs = []; try { rs = GW.Interior.rooms ? GW.Interior.rooms() : []; } catch (e) { rs = []; }
    for (var i = 0; i < keys.length; i++) if (rs.indexOf(keys[i]) >= 0) { GW.Interior.go(keys[i]); return; }
    if (sc && sc.say) sc.say(soft);
  }
  function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
  function ambOn(sc, key) {
    sc.ambOn = true; amb(key);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function box(g, x0, y0, x1, y1, z0, z1, top, l, r) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], l); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], r);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function edgeTop(g, x0, y0, x1, y1, z, col) { var a = P(x0, y1, z), b = P(x1, y1, z), c = P(x1, y0, z); line(g, a[0], a[1], b[0], b[1], col); line(g, b[0], b[1], c[0], c[1], col); }

  // ------------------------------------------------------------------ window panoramas (flat pictures copied into the arch)
  function pano(kind, w, h, opt) {
    var c = cvs(w, h), q = c.g, r = rng((opt.seed || 7) + (kind === 'night' ? 30 : kind === 'dusk' ? 20 : 10)), y, i, hz = Math.round(h * 0.62);
    var s = kind === 'day' ? ['#6fb0e6', '#d6ecfa'] : kind === 'dusk' ? ['#4a3a82', '#f6a47c'] : ['#0b0a2a', '#2a2468'];
    for (y = 0; y < hz; y++) R(q, 0, y, w, 1, mix(s[0], s[1], y / Math.max(1, hz - 1)));
    if (kind === 'night') { for (i = 0; i < w * hz / 12; i++) R(q, r() * w | 0, r() * hz | 0, 1, 1, r() < 0.25 ? '#ffe9a0' : '#e8eefc'); R(q, w - 10, 6, 5, 5, '#fff2c0'); R(q, w - 9, 6, 4, 5, '#0e0c2e'); }
    else if (kind === 'dusk') { R(q, 3, hz - 7, 9, 7, '#ffcf8a'); R(q, 5, hz - 9, 5, 9, '#ffcf8a'); R(q, 5, hz - 6, 5, 5, '#fff0b8'); }
    else { R(q, w - 9, 5, 4, 4, '#fff6c0'); R(q, 3, 12, 8, 2, '#ffffff'); R(q, 5, 10, 4, 2, '#ffffff'); R(q, w - 14, 20, 9, 2, '#eef6fc'); }
    var sea = kind === 'day' ? ['#4f95c8', '#8cc8e4'] : kind === 'dusk' ? ['#6a5aa0', '#f0a090'] : ['#10143c', '#222a70'];
    for (y = hz; y < h; y++) R(q, 0, y, w, 1, mix(sea[1], sea[0], (y - hz) / Math.max(1, h - hz)));
    for (i = 0; i < w * (h - hz) / 9; i++) R(q, r() * w | 0, hz + 1 + (r() * (h - hz - 1) | 0), 2, 1, kind === 'day' ? '#e6f6ff' : kind === 'dusk' ? '#ffd8b8' : '#3a4c9a');
    if (opt.isle) { var ic = kind === 'night' ? '#14183a' : kind === 'dusk' ? '#4a4a78' : '#5a9a6a'; ell(q, Math.round(w * 0.7), hz, 7, 2, ic); R(q, Math.round(w * 0.7), hz - 7, 2, 6, kind === 'night' ? '#8a9ac8' : '#f4f0e8'); R(q, Math.round(w * 0.7) - 1, hz - 8, 4, 1, kind === 'night' ? '#ffe9a0' : '#a8433f'); }
    if (opt.roofs) {   // the keep's battlements at the bottom of the view
      var tc = kind === 'night' ? '#2e2a48' : kind === 'dusk' ? '#7a6a82' : '#aca292';
      R(q, 0, h - 9, w, 9, tc); for (i = 0; i < w; i += 6) R(q, i, h - 12, 4, 3, tc); R(q, 0, h - 9, w, 1, mix(tc, '#ffffff', 0.2));
      if (kind !== 'day') R(q, 6, h - 6, 2, 2, '#ffd070');
    }
    return c.c;
  }
  function glassInto(wq, WH, win, pan) {
    var rd = win.w / 2, u, hh, dx, top;
    for (u = 0; u < win.w; u++) { dx = u + 0.5 - rd; top = win.v0 + win.h - rd + Math.sqrt(Math.max(0, rd * rd - dx * dx)); hh = Math.round(top - win.v0); wq.g.drawImage(pan, u, win.h - hh, 1, hh, win.u0 + u, WH - win.v0 - hh, 1, hh); }
    var m = '#2b2840'; R(wq.g, win.u0 + Math.floor(win.w / 2), WH - win.v0 - win.h, 1, win.h, m); R(wq.g, win.u0, WH - win.v0 - Math.round(win.h * 0.45), win.w, 1, m);
  }
  function windowOverlays(GEOMx, wall, win, opt) {
    L.setGeom(GEOMx);
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    ['day', 'dusk', 'night'].forEach(function (kind) {
      var Lc = mk(G.RW, G.RH), wq = mk((wall === 'R' ? NX : NY) * 16, WH);
      glassInto(wq, WH, win, pano(kind, win.w, win.h, opt)); shearInto(Lc, wq.c, wall === 'L'); out[kind] = Lc.c;
    });
    out.door = mk(G.RW, G.RH).c;
    return out;
  }
  // shared wall pieces: the stair down (dark well, treads going down) and the stair up (treads rising into the gloom)
  function stairDown(F, D, u0, w) {
    archF(F, u0 - 3, w + 6, 0, 58, D(ST[4])); archF(F, u0 - 2, w + 4, 0, 56, D(ST[2])); archF(F, u0, w, 0, 52, D('#1a1222'));
    for (var k = 0; k < 7; k++) { var sv = 3 + k * 7, ink = mix('#9a8f7c', '#241a30', 0.1 + k * 0.1); F(u0 + 1 + k * 2, sv, w - 2 - k * 2, 3, D(ink)); F(u0 + 1 + k * 2, sv + 3, w - 2 - k * 2, 3, D(mix(ink, '#000000', 0.35))); }
    F(u0 + w - 3, 4, 1, 36, D(WOODD)); for (k = 0; k < 8; k++) F(u0 + w - 4, 10 + k * 4, 2, 1, D('#c8a868'));
    F(u0 - 1, 54, w + 2, 2, D(ST[0]));
  }
  function stairUp(F, D, u0, w) {
    archF(F, u0 - 3, w + 6, 0, 60, D(ST[4])); archF(F, u0 - 2, w + 4, 0, 58, D(ST[2])); archF(F, u0, w, 0, 54, D('#1a1222'));
    for (var k = 0; k < 8; k++) { var sv = k * 6, ink = mix('#c8bca4', '#241a30', 0.08 + k * 0.1); F(u0 + 1, sv, w - 2 - k, 2, D(ink)); F(u0 + 1, sv + 2, w - 2 - k, 1, D(mix(ink, '#000000', 0.3))); }
    F(u0 + 2, 6, 1, 40, D(WOODD)); for (k = 0; k < 8; k++) F(u0 + 1, 10 + k * 4, 2, 1, D('#c8a868'));
    F(u0 - 1, 56, w + 2, 2, D(ST[0]));
  }
  function stoneWall(F, D, len, r2, WH) {
    var u, v, i;
    F(0, 0, len, WH, D(ST[1]));
    for (v = 0; v < WH; v += 9) { var off = (v / 9) % 2 ? 7 : 0; for (u = -off; u < len; u += 15) { var c = [ST[0], ST[1], ST[2], ST[1], ST[1]][(r2() * 5) | 0]; F(Math.max(0, u + 1), v + 1, 13, 7, D(c)); F(Math.max(0, u + 1), v + 7, 13, 1, D(ST[3])); F(Math.max(0, u + 1), v + 1, 13, 1, D(mix(c, '#ffffff', 0.25))); } }
    for (i = 0; i < len * WH / 40; i++) F(r2() * len | 0, r2() * WH | 0, 1, 1, D(ST[3]));
    F(0, 0, len, 10, D(ST[3])); F(0, 10, len, 2, D(ST[2])); F(0, 0, len, 1, D(ST[4]));
    F(0, 118, len, 8, D(WOODD)); F(0, 125, len, 1, D(WOODH)); F(0, 118, len, 1, D(WOODX));
    for (u = 3; u < len; u += 11) F(u, 119, 1, 6, D(WOOD));
    F(0, 126, len, 6, D(ST[2])); F(0, 126, len, 1, D(ST[4])); F(0, 131, len, 1, D(ST[0]));
  }
  function windowF(F, D, w) {
    archF(F, w.u0 - 4, w.w + 8, w.v0 - 3, w.h + 7, D(ST[4])); archF(F, w.u0 - 3, w.w + 6, w.v0 - 2, w.h + 5, D(ST[2])); archF(F, w.u0 - 1, w.w + 2, w.v0 - 1, w.h + 2, D(ST[3]));
    archF(F, w.u0, w.w, w.v0, w.h, D('#2a2560'));
    F(w.u0 - 6, w.v0 - 5, w.w + 12, 3, D(ST[0])); F(w.u0 - 6, w.v0 - 5, w.w + 12, 1, D(ST[4]));
  }
  function fireSheet() {        // a small hearth fire, three frames of 20 x 14
    var S = cvs(60, 14), g = S.g;
    for (var f = 0; f < 3; f++) {
      var ox = f * 20, hs = [[9, 4, 2], [11, 6, 3], [8, 5, 2]][f];
      R(g, ox + 3, 11, 14, 3, '#5a3020'); R(g, ox + 4, 11, 12, 1, '#7a4a2a');
      R(g, ox + 5, 13 - hs[0], 10, hs[0] - 2, '#e8603a'); R(g, ox + 7, 13 - hs[1] - 2, 6, hs[1], '#f2a040'); R(g, ox + 8 + (f % 2), 13 - hs[2] - 5, 3, hs[2] + 2, '#ffe08a');
      R(g, ox + 5 + f * 3, 1 + f, 1, 1, '#ffd070');
    }
    return S.c;
  }

  // ================================================================== THE TOWER STUDY
  var GEOM_S = { nx: 8, ny: 7, wh: 132 };
  var SWIN = { u0: 14, w: 26, v0: 40, h: 56 };          // the sea window (left wall)
  var SDOWN = { u0: 82, w: 26 };                         // stair down (left wall, front)
  var SUP = { u0: 92, w: 26 };                           // stair up (right wall, front)
  var TBL = { x0: 2.8, y0: 3.2, x1: 4.6, y1: 4.4 };      // map table
  var GLB = { x: 6.2, y: 4.6, x0: 5.75, y0: 4.15, x1: 6.65, y1: 5.05 };
  var LAD = { a0: 0.7, a1: 4.25 };                       // the ladder's rail along the shelves (right wall)
  var ART_S = null;
  function paintStudy() {
    L.setGeom(GEOM_S);
    if (ART_S && !ART_S._freed) return ART_S;
    var G = L.G(), WH = G.WH, OX = G.OX, OY = G.OY;
    function wp(wall, u, v) { return wall === 'R' ? [OX + u, OY + Math.floor(u / 2) - v] : [OX - 1 - u, OY + Math.floor(u / 2) - v]; }
    function wallRect(wall, u0, u1, v0, v1) {
      var q = [wp(wall, u0, v0), wp(wall, u1, v0), wp(wall, u1, v1), wp(wall, u0, v1)], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    function wallPaint(F, D, len, lit, r2) {
      stoneWall(F, D, len, r2, WH);
      if (lit) {
        stairUp(F, D, SUP.u0, SUP.w);
        F(80, 64, 6, 30, D(ST[3]));                 // a pier between the shelves and the stair
      } else {
        windowF(F, D, SWIN);
        stairDown(F, D, SDOWN.u0, SDOWN.w);
        // a pinned sea chart above the desk
        F(50, 58, 26, 32, D(WOODD)); F(51, 59, 24, 30, D('#e8d8a8')); F(51, 59, 24, 1, D('#f6ecc4'));
        F(53, 70, 10, 8, D('#8fb872')); F(56, 66, 6, 6, D('#8fb872')); F(64, 62, 8, 20, D('#7ab0d0')); F(54, 80, 9, 6, D('#7ab0d0'));
        F(58, 74, 2, 2, D('#c83a3a')); F(69, 77, 2, 2, D('#c83a3a')); F(51, 59, 2, 2, D('#c83a3a')); F(73, 87, 2, 2, D('#c83a3a'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 2020, noWindow: true, door: { none: true, u0: 400 }, wallPaint: wallPaint, postsR: [], postsL: [],
      planks: ['#a87a52', '#946844', '#6e4a32', '#5e3e2a', '#c4945e'],
      rug: function (ix, iy) {
        if (ix < 2.3 || ix > 5.1 || iy < 2.7 || iy > 4.9) return null;
        var e = Math.min(ix - 2.3, 5.1 - ix, iy - 2.7, 4.9 - iy);
        if (e < 0.08) return '#2b2140'; if (e < 0.18) return GOLD; if (e < 0.24) return '#4a1a4a';
        return ((Math.floor(ix * 4) + Math.floor(iy * 4)) & 1) ? '#7a2a5a' : '#6a2050';
      } });
    var g = K.g, art = K.art, add = function (s) { art.statics.push(s); return s; };
    function plaqueAt(wall, u, v, lines, ink) { var cv = plaqueCanvas(lines, ink), p = wp(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('L', SDOWN.u0 + SDOWN.w / 2, 62, ['DOWN'], GOLDH);
    plaqueAt('R', SUP.u0 + SUP.w / 2, 64, ['UP'], GOLDH);
    plaqueAt('L', 63, 96, ['STUDY'], '#e8d8a8');
    // ---- the wall of books (right wall), with a brass rail for the ladder
    var BT = K.shelf('R', 0.25, 4.75, [24, 46, 68, 90], 77, true, function (p, r3) { var n = 3 + (r3() * 4 | 0); if (r3() < 0.08) { R(g, p[0] - 3, p[1] - 6, 7, 6, OUT); R(g, p[0] - 2, p[1] - 5, 5, 4, '#d8c8a0'); return 0.5; } K.books(p[0], p[1], n, r3); return n / 8 + 0.1; });
    var ra = P(0.25, 0.46, BT - 6), rb = P(4.75, 0.46, BT - 6); line(g, ra[0], ra[1], rb[0], rb[1], GOLDD); line(g, ra[0], ra[1] - 1, rb[0], rb[1] - 1, GOLD);
    // ---- the writing desk (left wall, middle) with a quill, ink, papers and a candle
    K.shadow(0.55, 3.85, 14, 5);
    K.isoBox(0.12, 3.15, 0.92, 4.55, 0, 20, '#a8784a', '#8a5a36', '#6a4026');
    K.isoBox(0.12, 3.15, 0.92, 4.55, 20, 22, '#c4945e', '#9a6a40', '#7a4a2e');
    var dp = P(0.6, 3.6, 22); R(g, dp[0] - 4, dp[1] - 2, 8, 4, '#f4ecd4'); R(g, dp[0] - 3, dp[1] - 1, 5, 1, '#8a7a5a');
    var ik = P(0.45, 4.15, 22); R(g, ik[0] - 2, ik[1] - 3, 4, 4, OUT); R(g, ik[0] - 1, ik[1] - 2, 2, 2, '#2a2a5a'); line(g, ik[0], ik[1] - 3, ik[0] + 3, ik[1] - 12, '#f4f0e8'); line(g, ik[0] + 1, ik[1] - 4, ik[0] + 4, ik[1] - 12, '#d8d0c0');
    var cd = P(0.4, 4.4, 22); K.candle(cd[0], cd[1], 5, true);
    // ---- the reading chair by the window, and a little tea table
    K.shadow(0.65, 1.75, 13, 5);
    K.isoBox(0.25, 1.3, 0.95, 2.2, 0, 12, '#7a3a8a', '#5a2a6a', '#4a1a5a');
    K.isoBox(0.25, 1.3, 0.42, 2.2, 12, 34, '#8a4a9a', '#6a3a7a', '#5a2a6a');
    K.isoBox(0.42, 1.3, 0.95, 1.45, 12, 22, '#8a4a9a', '#6a3a7a', '#5a2a6a'); K.isoBox(0.42, 2.05, 0.95, 2.2, 12, 22, '#8a4a9a', '#6a3a7a', '#5a2a6a');
    edgeTop(g, 0.42, 1.45, 0.95, 2.05, 12, GOLD);
    K.isoBox(0.3, 2.45, 0.75, 2.85, 0, 16, '#a8784a', '#8a5a36', '#6a4026');
    var tp = P(0.52, 2.65, 16); R(g, tp[0] - 3, tp[1] - 4, 6, 4, OUT); R(g, tp[0] - 2, tp[1] - 3, 4, 3, '#f4f0f8'); R(g, tp[0] + 3, tp[1] - 3, 1, 2, OUT); R(g, tp[0] - 2, tp[1] - 3, 4, 1, '#9a6a3a');
    // ---- the map table (a separate sprite so people pass behind it properly)
    var TB = layer(), tg = TB.g;
    [[TBL.x0 + 0.1, TBL.y1 - 0.1], [TBL.x1 - 0.1, TBL.y1 - 0.1], [TBL.x1 - 0.1, TBL.y0 + 0.1]].forEach(function (f) { var a = P(f[0], f[1], 0), b = P(f[0], f[1], 16); R(tg, a[0] - 1, b[1], 3, a[1] - b[1], WOODD); R(tg, a[0], b[1], 1, a[1] - b[1], WOOD); });
    box(tg, TBL.x0, TBL.y0, TBL.x1, TBL.y1, 16, 20, '#a8784a', '#8a5a36', '#6a4026');
    poly(tg, [P(TBL.x0 + 0.15, TBL.y0 + 0.12, 20), P(TBL.x1 - 0.2, TBL.y0 + 0.12, 20), P(TBL.x1 - 0.2, TBL.y1 - 0.12, 20), P(TBL.x0 + 0.15, TBL.y1 - 0.12, 20)], '#e8d8a8');
    var mc = P(3.7, 3.8, 20); ell(tg, mc[0] - 4, mc[1], 7, 3, '#8fb872'); ell(tg, mc[0] + 7, mc[1] + 2, 4, 2, '#8fb872'); R(tg, mc[0] - 2, mc[1] - 1, 2, 2, '#c83a3a');
    line(tg, mc[0] - 12, mc[1] + 4, mc[0] + 12, mc[1] - 2, '#7ab0d0');
    var cm = P(3.1, 3.5, 20); ell(tg, cm[0], cm[1], 3, 2, GOLDD); R(tg, cm[0], cm[1] - 1, 1, 2, '#c83a3a');
    var rl = P(4.3, 4.1, 20); R(tg, rl[0] - 6, rl[1] - 3, 10, 3, OUT); R(tg, rl[0] - 5, rl[1] - 3, 8, 2, '#f4ecd4'); R(tg, rl[0] - 6, rl[1] - 3, 1, 3, GOLD);
    edgeTop(tg, TBL.x0, TBL.y0, TBL.x1, TBL.y1, 20, WOODH);
    art.tableTex = TB.c;
    // ---- the globe on its stand: four spin frames, 30 x 46 each
    var GS = mk(120, 46), gl = GS.g;
    for (var f = 0; f < 4; f++) {
      var gx = f * 30 + 15;
      R(gl, gx - 1, 26, 3, 14, WOODD); R(gl, gx, 26, 1, 14, WOOD); ell(gl, gx, 42, 9, 3, OUT); ell(gl, gx, 41, 8, 2, WOOD); R(gl, gx - 9, 40, 2, 4, WOODD); R(gl, gx + 8, 40, 2, 4, WOODD);
      ell(gl, gx, 14, 12, 12, OUT); ell(gl, gx, 14, 11, 11, '#3a7ab8'); ell(gl, gx - 3, 10, 4, 3, '#6aa8d8');
      [[-6, -3, 4, 3], [2, 2, 5, 4], [-2, 7, 3, 2], [6, -6, 3, 2]].forEach(function (c0, k) { var cx = ((c0[0] + f * 5 + 30) % 24) - 12; if (Math.abs(cx) < 10 - c0[2] / 2) ell(gl, gx + cx, 14 + c0[1], c0[2] * (1 - Math.abs(cx) / 18), c0[3], k === 3 ? '#e8d8a8' : '#6aa04a'); });
      line(gl, gx - 12, 3, gx + 12, 25, GOLD); R(gl, gx - 1, 1, 3, 2, GOLDD); R(gl, gx - 1, 26, 3, 1, GOLDD);
      if (f === 2) R(gl, gx + 3, 13, 2, 2, '#ff4a8a');                  // the place that is not on any map
    }
    art.globeTex = GS.c;
    // ---- the rolling ladder: 22 x 112, leaning from the floor to the shelf top
    var LD = mk(22, 112), lg = LD.g;
    line(lg, 2, 111, 13, 1, OUT); line(lg, 3, 111, 14, 1, WOOD); line(lg, 8, 111, 19, 1, OUT); line(lg, 9, 111, 20, 1, WOOD);
    for (var k2 = 0; k2 < 11; k2++) { var yy = 104 - k2 * 10, xa = 3 + Math.round((111 - yy) * 0.1); line(lg, xa, yy, xa + 6, yy + 3, WOODD); line(lg, xa, yy - 1, xa + 6, yy + 2, WOODH); }
    R(lg, 1, 109, 3, 3, IRON[1]); R(lg, 7, 109, 3, 3, IRON[1]); R(lg, 12, 0, 3, 3, GOLD); R(lg, 18, 0, 3, 3, GOLD);
    art.ladderTex = LD.c;
    // ---- statics ------------------------------------------------------------------------------------------
    var dr = wallRect('L', SDOWN.u0 - 2, SDOWN.u0 + SDOWN.w + 2, 0, 58);
    art.statics.unshift({ id: 'stair-down', x: dr.x, y: dr.y, w: dr.w, h: dr.h, stop: true, fn: function (sc) { goRoom(sc, ['royalhall'], 'The stair down to the Royal Wing. A brass plate: "DOWN. Mind the fourth step. It minds you."'); } });
    var ur = wallRect('R', SUP.u0 - 2, SUP.u0 + SUP.w + 2, 0, 60);
    art.statics.unshift({ id: 'stair-up', x: ur.x, y: ur.y, w: ur.w, h: ur.h, stop: true, fn: function (sc) { goRoom(sc, ['tower-quarters', 'royal-tower'], 'The stair up. Somebody is snoring politely at the top.'); } });
    var gp = P(GLB.x, GLB.y, 0);
    art.statics.unshift({ id: 'study-globe-spin', egg: 'study-globe-spin', x: gp[0] - 13, y: gp[1] - 46, w: 26, h: 44,
      text: 'You spin the great globe. It whirs, slows, and stops with one finger-smudge on a small pink island that is not on any map. The label, in very small letters: "Not yet."',
      fn: function (sc) { if (sc.spinGlobe) sc.spinGlobe(); } });
    art.eggs['study-globe-spin'] = { sx: gp[0] + 12, sy: gp[1] - 40 };
    var lp0 = P(2.0, 0.75, 0); art.eggs['study-ladder-shelf'] = { sx: lp0[0] + 8, sy: lp0[1] - 70 };
    var tr = P(TBL.x0, TBL.y1, 20), tr2 = P(TBL.x1, TBL.y0, 20);
    add({ id: 'map-table', x: tr[0], y: tr2[1] - 12, w: tr2[0] - tr[0], h: tr[1] - tr2[1] + 30, texts: ['The map table. Every kingdom on it has been labelled in the Countess\'s hand, mostly with remarks: "Rude", "Lovely cheese", "Owes me a teaspoon".', 'A map of the coast held down by a compass and a teacup. A pencil line marks "the long way round". It is the Countess\'s favourite way.'] });
    var bs = wallRect('R', 4, 76, 0, 106);
    add({ id: 'shelves', x: bs.x, y: bs.y, w: bs.w, h: bs.h - 10, texts: ['Books, floor to ceiling. A small card on the end: "Arranged by colour, then by mood, then by who borrowed them last."', 'One shelf is just atlases. One is just recipes. One is just books about other books, which are very smug about it.', '"A History of Griffinwood, Volume Nine". Volumes one to eight are missing. Nobody has ever seen them. Volume nine refers to them often.'] });
    var cr0 = P(0.6, 1.75, 30); add({ id: 'chair', x: cr0[0] - 14, y: cr0[1] - 6, w: 28, h: 34, texts: ['The Countess\'s reading chair. The cushion has learned the shape of her afternoon and will not unlearn it.', 'A plum chair, a shawl over its back, and a book face-down on the arm, saving its place with great dignity.'] });
    var ds = P(0.5, 3.85, 22); add({ id: 'desk', x: ds[0] - 14, y: ds[1] - 16, w: 28, h: 30, texts: ['A writing desk. The top letter begins "Dear Nephew, about the goat". It does not get better for the goat.', 'An inkwell, a quill, and a list: "1. Tea. 2. Read. 3. Disapprove of something. 4. Tea."'] });
    var sw = wallRect('L', SWIN.u0 - 4, SWIN.u0 + SWIN.w + 4, SWIN.v0, SWIN.v0 + SWIN.h);
    add({ id: 'window-sea', x: sw.x, y: sw.y, w: sw.w, h: sw.h, texts: ['A narrow window on the sea, the far isle and its lighthouse. Excellent light for reading. Excellent light for spying on the harbour, also.', 'The sea from up here is very blue and very busy. A gull is rowing a boat. No. It is just sitting in one.'] });
    var mp = wallRect('L', 50, 76, 58, 90);
    add({ id: 'chart', x: mp.x, y: mp.y, w: mp.w, h: mp.h, text: 'A sea chart with red pins. One pin is labelled "here be dragons". Another is labelled "here be my good gloves".' });
    L.finishKit(K);
    ART_S = art;
    return art;
  }
  function overlaysStudy() {
    var o = windowOverlays(GEOM_S, 'L', SWIN, { seed: 5, isle: true });
    var G = L.G(), S = mk(G.RW, G.RH); poly(S.g, [P(0, 1.0, 92), P(0, 2.4, 92), P(3.2, 3.6, 0), P(2.8, 1.6, 0)], 'rgba(255,230,170,0.28)'); o.shaft = S.c;
    return o;
  }

  // ---- people
  var HESPER = L.prep({ key: 'hesper', skin: 0xe8c4a0, hair: 0xd8d8e0, dress: 0x8a3a5a, hem: 0xe8dcc0, shawl: 0xe8dcc0, apron: null, shoe: 0x3a2a30, hennin: true, hat: 0xd8c8a0, hat2: 0xf4ece0, glasses: true, pin: 0x8a3a5a, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var TILLY = L.prep({ key: 'tilly-pennywort', skin: 0xf0c8a8, hair: 0xb8703a, dress: 0x4a6a9a, shawl: 0xf4ece0, apron: 0xf6f0e4, shoe: 0x3a2a30, cap: 0xf4ece0, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var WENDLE = L.prep({ key: 'guard-wendle', skin: 0xd8a880, hair: 0x6a4a30, beard: 0x8a6a4a, dress: 0x2a3a6a, shawl: 0x5a6a9a, apron: null, shoe: 0x2a2a3a, helmet: true, plume: 0xc83a5a, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  function graph(spots, edges) {
    var o = {}, k; for (k in edges) o[k] = edges[k].slice();
    for (k in edges) edges[k].forEach(function (n) { o[n] = o[n] || []; if (o[n].indexOf(k) < 0) o[n].push(k); });
    return o;
  }
  function pickW(list) { var tot = 0, i; list.forEach(function (e) { tot += e[1]; }); var r = Math.random() * tot; for (i = 0; i < list.length; i++) { r -= list[i][1]; if (r <= 0) return list[i][0]; } return list[0][0]; }
  var STUDY_SPOTS = {
    door: { x: 0.9, y: 5.9, face: 'down' }, mid: { x: 2.0, y: 5.3 }, hub: { x: 1.9, y: 2.8 },
    chair: { x: 1.15, y: 1.75, anim: 'sit', face: 'down', act: 'Reading by the window, disapproving of chapter three', wait: [14000, 24000] },
    shelf: { x: 2.3, y: 1.05, face: 'up', act: 'Hunting for a book the ladder ran off with', wait: [6000, 9000] },
    gway: { x: 7.1, y: 5.4 },
    globe: { x: 7.0, y: 4.5, face: 'left', act: 'Spinning the globe and tutting at it', wait: [6000, 9000] }
  };
  var STUDY_EDGES = graph(STUDY_SPOTS, { door: ['mid'], mid: ['hub', 'gway'], gway: ['globe'], hub: ['chair', 'shelf'] });
  function studyPresent(t) { return t >= 0.48 && t < 0.74; }

  GW.Interior.addRoom({
    key: 'tower-study', geom: GEOM_S, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Tower Study', sub: 'The Dowager Countess reads here', subClosed: 'A candle left burning · nobody home',
    paint: paintStudy, overlays: overlaysStudy,
    closed: function (sc, t) { return !studyPresent(t); },
    windowLine: function () { return 'The sea, the far isle and its winking lighthouse. Excellent light for reading.'; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-tstudy-', cr = L.crisp, ADDB = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
      sc.frames(cr(sc, T0 + 'globe', art.globeTex), 4, 30, 46); cr(sc, T0 + 'table', art.tableTex); cr(sc, T0 + 'ladder', art.ladderTex);
      var st = sc.tstudy = { spin: 0, gf: 0, gT: 0, a: 2.0, to: 2.0, ladT: 9000, said: 0 };
      var gp = P(GLB.x, GLB.y, 0);
      st.globe = A(sc.add.image(gp[0], gp[1] + 1, T0 + 'globe', 'f0').setOrigin(0.5, 1).setDepth(100 + (GLB.x0 + GLB.y0) * 10));
      st.table = A(sc.add.image(0, 0, T0 + 'table').setOrigin(0, 0).setDepth(100 + (TBL.x0 + TBL.y0) * 10));
      st.ladder = A(sc.add.image(0, 0, T0 + 'ladder').setOrigin(0, 0).setDepth(110));
      sc.boxes = [{ x0: TBL.x0, y0: TBL.y0, x1: TBL.x1, y1: TBL.y1, img: st.table }, { x0: GLB.x0, y0: GLB.y0, x1: GLB.x1, y1: GLB.y1, img: st.globe }];
      sc.spinGlobe = function () { st.spin = 2400; try { if (GW.Audio && GW.Audio.roomCue) GW.Audio.roomCue('wink'); } catch (e) { /* optional */ } };
      var LADDER_LINES = ['The ladder rolls along the shelf by itself, stops, and leans toward a book nobody asked for. It looks very pleased.', 'The rolling ladder fetches "Moss: A Love Story". Nobody asked. It insists.', 'The ladder squeaks along the brass rail and stops at the poetry shelf, which it considers its home.'];
      sc.dyn.push(function (ax, ay) {          // the ladder is wherever it has rolled to
        var p = P(st.a, 0.75, 0);
        if (ax > p[0] - 2 && ax < p[0] + 20 && ay > p[1] - 108 && ay < p[1] + 1) return { kind: 'static', s: { x: p[0], y: p[1] - 80, w: 20, h: 20, egg: 'study-ladder-shelf', texts: LADDER_LINES, i: (Math.random() * 3) | 0, fn: function () { st.ladT = 0; } } };
        return null;
      });
      ambOn(sc, 'guestroom');
    },
    after: function (sc) { sc.people.forEach(function (v) { if (v.away) v.act = v.pd.awayAct; }); },
    tick: function (sc, dt, t, time) {
      var st = sc.tstudy; if (!st) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      // the globe: spins down when poked, and turns a little now and then by itself
      if (st.spin > 0) { st.spin = Math.max(0, st.spin - dt); st.gT += dt; var per = 60 + (2400 - st.spin) / 14; if (st.gT > per) { st.gT = 0; st.gf = (st.gf + 1) % 4; } if (st.spin === 0) st.gf = 2; }
      st.globe.setFrame('f' + st.gf);
      // the ladder: rolls off on errands of its own
      st.ladT -= dt;
      if (st.ladT <= 0 && Math.abs(st.to - st.a) < 0.01) { st.to = LAD.a0 + Math.random() * (LAD.a1 - LAD.a0); st.ladT = 12000 + Math.random() * 9000; }
      var d = st.to - st.a, step = 0.55 * dt / 1000; st.a = Math.abs(d) <= step ? st.to : st.a + Math.sign(d) * step;
      var lp = P(st.a, 0.75, 0); st.ladder.setPosition(Math.round(lp[0] - 2), Math.round(lp[1] - 111)).setDepth(100 + (st.a + 0.3) * 10);
      if (sc.sparks && sc.sparks['study-ladder-shelf']) sc.sparks['study-ladder-shelf'].setPosition(Math.round(lp[0] + 9), Math.round(lp[1] - 72));
      void time;
    },
    people: [
      {
        name: 'Countess Hesper Quill', role: 'Dowager Countess', look: HESPER, leaveAct: 'Going down for supper', awayAct: 'Elsewhere in the castle, being formidable',
        present: studyPresent,
        start: function () { return 'chair'; },
        spots: STUDY_SPOTS, edges: STUDY_EDGES,
        next: function (at) { return pickW([['chair', 6], ['shelf', 2], ['globe', 2]].filter(function (e) { return e[0] !== at; })); },
        lines: {
          chair: ['Chapter three. The hero sulks for forty pages. I have done it in fewer.', 'Hush, dear. I am at the good part. Someone is about to be wrong.'],
          shelf: ['That ladder has taken my atlas again. It thinks it is a librarian.', 'Where is "Manners for Goats"? I was lending it to the cook.'],
          globe: ['Hm. That island was not there last week.', 'Round and round. Like the court. Equally dizzy.'],
          click: ['Hesper Quill, dear. Sit, if you can find a chair that has not been claimed by a book.', 'Do mind the ladder. It has opinions about where you stand.'],
          arrive: ['Ah. Quiet. And tea. In that order.'], leave: ['Supper. If it is turnip again I shall write a letter.']
        }
      }
    ]
  });

  // ================================================================== THE TOWER QUARTERS
  var GEOM_Q = { nx: 8, ny: 7, wh: 132 };
  var QWIN = { u0: 34, w: 28, v0: 54, h: 50 };          // the night window (right wall), above the bed's head
  var QDOWN = { u0: 82, w: 26 };                         // stair down (left wall, front)
  var QUP = { u0: 92, w: 26 };                           // stair up (right wall, front)
  var HEARTH = { u0: 12, w: 28 };                        // the hearth (left wall)
  var BED = { x0: 2.0, y0: 0.15, x1: 4.0, y1: 3.0, top: 74 };
  var COT = { x0: 0.15, y0: 3.3, x1: 0.95, y1: 4.85 };
  var ART_Q = null;
  function paintQuarters() {
    L.setGeom(GEOM_Q);
    if (ART_Q && !ART_Q._freed) return ART_Q;
    var G = L.G(), WH = G.WH, OX = G.OX, OY = G.OY;
    function wp(wall, u, v) { return wall === 'R' ? [OX + u, OY + Math.floor(u / 2) - v] : [OX - 1 - u, OY + Math.floor(u / 2) - v]; }
    function wallRect(wall, u0, u1, v0, v1) {
      var q = [wp(wall, u0, v0), wp(wall, u1, v0), wp(wall, u1, v1), wp(wall, u0, v1)], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    function wallPaint(F, D, len, lit, r2) {
      stoneWall(F, D, len, r2, WH);
      // a plum tapestry band and a warm limewash on the middle of the walls
      F(0, 30, len, 2, D(GOLDD)); F(0, 32, len, 76, D('#e8dcc8')); for (var i = 0; i < len * 76 / 14; i++) F(r2() * len | 0, 32 + (r2() * 76 | 0), 1, 1, D(r2() < 0.5 ? '#ddd0b8' : '#f2e8d6'));
      F(0, 108, len, 2, D(GOLDD)); F(0, 110, len, 8, D('#5a2a6a')); for (var u = 2; u < len; u += 8) F(u, 112, 4, 3, D('#8a5ac0'));
      if (lit) {
        windowF(F, D, QWIN);
        stairUp(F, D, QUP.u0, QUP.w);
        F(14, 60, 12, 16, D(GOLDD)); F(15, 61, 10, 14, D('#bcd0dc')); F(16, 62, 3, 6, D('#e8f4fc'));     // a mirror over the washstand
      } else {
        // the hearth: a stone surround, a dark firebox, a mantel with a clock and two candlesticks
        var h0 = HEARTH.u0, hw = HEARTH.w;
        F(h0 - 3, 0, hw + 6, 46, D(ST[3])); F(h0 - 2, 0, hw + 4, 45, D(ST[1])); F(h0 + 3, 0, hw - 6, 26, D('#1a1018')); F(h0 + 4, 0, hw - 8, 2, D('#4a2a20'));
        archF(F, h0 + 3, hw - 6, 18, 10, D('#1a1018'));
        F(h0 - 5, 44, hw + 10, 4, D(WOOD)); F(h0 - 5, 47, hw + 10, 1, D(WOODH)); F(h0 - 5, 44, hw + 10, 1, D(WOODD));
        F(h0 + 11, 48, 7, 9, D(WOODD)); F(h0 + 12, 49, 5, 6, D('#f4ecd4')); F(h0 + 14, 51, 1, 3, D(OUT)); F(h0 + 14, 52, 2, 1, D(OUT));
        F(h0 + 1, 48, 2, 7, D(GOLD)); F(h0 + hw - 3, 48, 2, 7, D(GOLD));
        stairDown(F, D, QDOWN.u0, QDOWN.w);
        // a small portrait of a very stern cat between the hearth and the stair
        F(52, 62, 18, 22, D(GOLDD)); F(53, 63, 16, 20, D('#4a3a5a')); F(57, 68, 8, 8, D('#d8883a')); F(57, 66, 2, 2, D('#d8883a')); F(63, 66, 2, 2, D('#d8883a')); F(58, 70, 1, 1, D(OUT)); F(62, 70, 1, 1, D(OUT)); F(55, 76, 12, 6, D('#8a3a5a'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 3030, noWindow: true, door: { none: true, u0: 400 }, wallPaint: wallPaint, postsR: [], postsL: [],
      planks: ['#b88a60', '#a27650', '#7e563a', '#6a462e', '#d4a472'],
      rug: function (ix, iy) {
        var d = Math.pow((ix - 3.3) / 1.9, 2) + Math.pow((iy - 4.6) / 1.2, 2);
        if (d > 1) return null; if (d > 0.86) return GOLD; if (d > 0.78) return '#2a3a6a';
        return ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) ? '#3a5a8a' : '#34507a';
      } });
    var g = K.g, art = K.art, add = function (s) { art.statics.push(s); return s; };
    function plaqueAt(wall, u, v, lines, ink) { var cv = plaqueCanvas(lines, ink), p = wp(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('L', QDOWN.u0 + QDOWN.w / 2, 62, ['DOWN'], GOLDH);
    plaqueAt('R', QUP.u0 + QUP.w / 2, 64, ['UP'], GOLDH);
    plaqueAt('R', 78, 96, ['QUARTERS'], '#e8d8a8');
    // ---- the washstand (right wall, back left)
    K.shadow(0.95, 0.45, 12, 4);
    K.isoBox(0.35, 0.1, 1.55, 0.7, 0, 22, '#e8e0d0', '#a8784a', '#8a5a36');
    var bw = P(0.95, 0.4, 22); ell(g, bw[0], bw[1], 7, 3, OUT); ell(g, bw[0], bw[1], 6, 2, '#f4f0f8'); ell(g, bw[0], bw[1], 4, 1, '#8ab8d8');
    var jg = P(1.35, 0.3, 22); R(g, jg[0] - 2, jg[1] - 8, 5, 8, OUT); R(g, jg[0] - 1, jg[1] - 7, 3, 6, '#f4f0f8'); R(g, jg[0] + 3, jg[1] - 6, 1, 3, OUT);
    // ---- the trunk (right wall, beyond the bed)
    K.shadow(4.7, 0.6, 9, 4);
    K.isoBox(4.35, 0.15, 5.1, 0.95, 0, 12, '#8a4a2a', '#6a3a22', '#4a2a1a');
    K.isoBox(4.35, 0.15, 5.1, 0.95, 12, 15, '#a85a32', '#7a4a2a', '#5a3020');
    var tk = P(5.1, 0.55, 8); R(g, tk[0] - 1, tk[1] - 2, 3, 4, GOLD);
    edgeTop(g, 4.35, 0.15, 5.1, 0.95, 15, GOLDD);
    // ---- the guard's cot by the stair, with a pillow and a teddy in a matching helmet
    K.shadow(0.55, 4.1, 10, 6);
    K.isoBox(COT.x0, COT.y0, COT.x1, COT.y1, 0, 9, '#6a4a32', '#5a3a26', '#4a2e1e');
    K.isoBox(COT.x0 + 0.03, COT.y0 + 0.03, COT.x1 - 0.03, COT.y1 - 0.03, 9, 12, '#3a6a7a', '#2e5a6a', '#244a58');
    var pw = P(0.55, 3.55, 12); ell(g, pw[0], pw[1] - 2, 7, 3, OUT); ell(g, pw[0], pw[1] - 2, 6, 2, '#f4f0e8');
    var tb = P(0.55, 3.85, 12);                                 // the teddy
    ell(g, tb[0], tb[1] - 4, 4, 4, OUT); ell(g, tb[0], tb[1] - 4, 3, 3, '#b8803a'); ell(g, tb[0], tb[1] - 10, 3, 3, OUT); ell(g, tb[0], tb[1] - 10, 2, 2, '#c8904a');
    R(g, tb[0] - 3, tb[1] - 13, 7, 3, '#8a96b0'); R(g, tb[0] - 3, tb[1] - 13, 7, 1, '#c8d0e0'); R(g, tb[0], tb[1] - 15, 1, 2, '#c83a5a'); R(g, tb[0] - 1, tb[1] - 10, 1, 1, OUT); R(g, tb[0] + 1, tb[1] - 10, 1, 1, OUT);
    // ---- the four-poster (a separate sprite so people pass behind it properly)
    var BL = layer(), bg = BL.g, BX0 = BED.x0, BY0 = BED.y0, BX1 = BED.x1, BY1 = BED.y1;
    function post(x, y) { var a = P(x, y, 0), b = P(x, y, BED.top); R(bg, a[0] - 2, b[1], 4, a[1] - b[1], OUT); R(bg, a[0] - 1, b[1], 2, a[1] - b[1], WOODH); R(bg, a[0] + 1, b[1], 1, a[1] - b[1], WOODD); R(bg, a[0] - 2, b[1] - 3, 4, 3, GOLD); }
    post(BX0 + 0.08, BY0 + 0.08); post(BX1 - 0.08, BY0 + 0.08);
    box(bg, BX0, BY0, BX1, BY1, 4, 11, '#6a3a22', '#5a3020', '#4a2618');
    box(bg, BX0 + 0.05, BY0 + 0.05, BX1 - 0.05, BY1 - 0.05, 11, 16, '#f4f0e8', '#e0d8c8', '#c8c0b0');
    box(bg, BX0, BY0, BX1, BY0 + 0.25, 11, 36, '#7a4a2a', '#6a3a22', '#5a3020');            // the headboard
    var hb = P((BX0 + BX1) / 2, BY0 + 0.1, 30); R(bg, hb[0] - 4, hb[1] - 2, 9, 4, GOLD); R(bg, hb[0] - 2, hb[1] - 4, 5, 2, GOLD);
    poly(bg, [P(BX0 + 0.25, BY0 + 0.35, 16), P(BX1 - 0.25, BY0 + 0.35, 16), P(BX1 - 0.25, BY0 + 0.85, 16), P(BX0 + 0.25, BY0 + 0.85, 16)], '#fbf8f0');   // pillows
    var pl = P(BX0 + 0.75, BY0 + 0.6, 18); ell(bg, pl[0], pl[1], 8, 3, '#ffffff'); var pr = P(BX1 - 0.75, BY0 + 0.6, 18); ell(bg, pr[0], pr[1], 8, 3, '#ffffff');
    box(bg, BX0 - 0.02, BY0 + 0.95, BX1 + 0.02, BY1 + 0.02, 12, 18, '#8a3a6a', '#6a2a5a', '#5a2048');   // the quilt
    for (var qi = 1.3; qi < BY1; qi += 0.45) { var qa = P(BX0, qi, 18), qb = P(BX1, qi, 18); line(bg, qa[0], qa[1], qb[0], qb[1], '#a85a8a'); }
    var qa2 = P(BX0, BY0 + 0.95, 18), qb2 = P(BX1, BY0 + 0.95, 18); line(bg, qa2[0], qa2[1], qb2[0], qb2[1], GOLD);
    post(BX0 + 0.08, BY1 - 0.08); post(BX1 - 0.08, BY1 - 0.08);
    // canopy: a plum valance on top of the four posts, curtains tied back at the front posts
    box(bg, BX0, BY0, BX1, BY1, BED.top, BED.top + 6, '#7a3a8a', '#5a2a6a', '#4a1a5a');
    var va = P(BX0, BY1, BED.top), vb = P(BX1, BY1, BED.top), vc = P(BX1, BY0, BED.top);
    for (var vi = 0; vi <= 10; vi++) { var vx = Math.round(va[0] + (vb[0] - va[0]) * vi / 10), vy = Math.round(va[1] + (vb[1] - va[1]) * vi / 10); R(bg, vx - 1, vy, 3, 3, vi % 2 ? '#5a2a6a' : GOLD); }
    for (vi = 0; vi <= 14; vi++) { var wx = Math.round(vb[0] + (vc[0] - vb[0]) * vi / 14), wy = Math.round(vb[1] + (vc[1] - vb[1]) * vi / 14); R(bg, wx - 1, wy, 3, 3, vi % 2 ? '#4a1a5a' : GOLDD); }
    [[BX0 + 0.08, BY1 - 0.08], [BX1 - 0.08, BY1 - 0.08]].forEach(function (pp, k) {     // tied-back curtains
      var top = P(pp[0], pp[1], BED.top), mid = P(pp[0], pp[1], 34), bot = P(pp[0], pp[1], 6), s = k ? 1 : -1;
      poly(bg, [[top[0], top[1]], [top[0] + s * 9, top[1] + 4], [mid[0] + s * 3, mid[1]], [mid[0], mid[1]]], '#8a4a9a');
      poly(bg, [[mid[0], mid[1]], [mid[0] + s * 3, mid[1]], [bot[0] + s * 6, bot[1]], [bot[0] + s * 1, bot[1]]], '#7a3a8a');
      R(bg, mid[0] - 2, mid[1] - 1, 5, 2, GOLD);
    });
    // the tiny crown on the front-right bedpost
    var tc = P(BX1 - 0.08, BY1 - 0.08, BED.top + 6);
    R(bg, tc[0] - 3, tc[1] - 3, 7, 3, OUT); R(bg, tc[0] - 2, tc[1] - 3, 5, 2, GOLD); R(bg, tc[0] - 3, tc[1] - 6, 1, 3, GOLD); R(bg, tc[0], tc[1] - 6, 1, 3, GOLD); R(bg, tc[0] + 3, tc[1] - 6, 1, 3, GOLD); R(bg, tc[0], tc[1] - 4, 1, 1, '#c83a5a');
    art.bedTex = BL.c;
    // the sleeper (the Countess under the quilt), faded in over the bed by the tick
    var SL = layer(), sg = SL.g;
    var bump = [P(BX0 + 0.5, BY0 + 1.0, 18), P(BX1 - 0.4, BY0 + 1.0, 18), P(BX1 - 0.4, BY1 - 0.4, 18), P(BX0 + 0.5, BY1 - 0.4, 18)];
    poly(sg, [[bump[0][0], bump[0][1] - 3], [bump[1][0], bump[1][1] - 3], [bump[2][0], bump[2][1] - 1], [bump[3][0], bump[3][1] - 1]], '#9a4a7a');
    var hp = P((BX0 + BX1) / 2, BY0 + 0.6, 20); ell(sg, hp[0], hp[1], 6, 5, OUT); ell(sg, hp[0], hp[1], 5, 4, '#e8c4a0');
    ell(sg, hp[0] - 1, hp[1] - 3, 6, 3, OUT); ell(sg, hp[0] - 1, hp[1] - 3, 5, 2, '#f4ece0'); R(sg, hp[0] + 4, hp[1] - 7, 3, 2, '#f4ece0'); R(sg, hp[0] + 6, hp[1] - 8, 2, 2, '#c83a5a');   // a nightcap with a tassel
    R(sg, hp[0] - 2, hp[1] + 1, 2, 1, '#8a6a5a'); R(sg, hp[0] + 1, hp[1] + 1, 2, 1, '#8a6a5a');
    art.sleepTex = SL.c;
    // the hearth fire and where it sits
    art.fireTex = fireSheet(); art.fireAt = wp('L', HEARTH.u0 + HEARTH.w / 2, 0);
    halo(K.gg, art.fireAt[0], art.fireAt[1] - 10, 34, '#ffa850', 0.55);
    var cs = wp('L', HEARTH.u0 + 2, 55); K.candle(cs[0], cs[1], 4, false); var cs2 = wp('L', HEARTH.u0 + HEARTH.w - 2, 55); K.candle(cs2[0], cs2[1], 4, false);
    // ---- statics ------------------------------------------------------------------------------------------
    var dr = wallRect('L', QDOWN.u0 - 2, QDOWN.u0 + QDOWN.w + 2, 0, 58);
    art.statics.unshift({ id: 'stair-down', x: dr.x, y: dr.y, w: dr.w, h: dr.h, stop: true, fn: function (sc) { goRoom(sc, ['tower-study', 'royalhall'], 'The stair down. It smells faintly of old books and older tea.'); } });
    var ur = wallRect('R', QUP.u0 - 2, QUP.u0 + QUP.w + 2, 0, 60);
    art.statics.unshift({ id: 'stair-up', x: ur.x, y: ur.y, w: ur.w, h: ur.h, stop: true, fn: function (sc) { goRoom(sc, ['royal-tower'], 'The stair up to the lookout. A brass plate: "UP. Pigeons have right of way."'); } });
    art.statics.unshift({ id: 'quarters-tiny-crown', egg: 'quarters-tiny-crown', x: tc[0] - 7, y: tc[1] - 9, w: 14, h: 12,
      text: 'A tiny gold crown balanced on the bedpost. A label on a thread: "For the bed. It has been very good this year."' });
    art.eggs['quarters-tiny-crown'] = { sx: tc[0] + 7, sy: tc[1] - 9 };
    art.statics.unshift({ id: 'quarters-guard-bear', egg: 'quarters-guard-bear', x: tb[0] - 7, y: tb[1] - 17, w: 14, h: 18,
      text: 'On the guard\'s pillow: a teddy bear in a tiny helmet with a red plume, exactly like the sergeant\'s. A tag: "Corporal Snuggles. Night watch. Undefeated."' });
    art.eggs['quarters-guard-bear'] = { sx: tb[0] + 7, sy: tb[1] - 17 };
    var bt = P(BX0, BY1, 0), bt2 = P(BX1, BY0, BED.top);
    add({ id: 'bed', x: bt[0], y: bt2[1], w: bt2[0] - bt[0], h: bt[1] - bt2[1], texts: ['A four-poster with a plum canopy. The mattress is so soft that a page once sat on it and was not seen until Tuesday.', 'The quilt is embroidered with sheep. Two hundred and twelve sheep. The Countess counts them every night and has never reached the end.'] });
    var wsr = P(0.95, 0.4, 22); add({ id: 'washstand', x: wsr[0] - 14, y: wsr[1] - 12, w: 28, h: 30, text: 'A washstand, a jug and a basin. The jug is labelled "COLD". It has never once been anything else.' });
    var tkr = P(4.72, 0.55, 12); add({ id: 'trunk', x: tkr[0] - 14, y: tkr[1] - 10, w: 28, h: 22, texts: ['The Countess\'s trunk: shawls, more shawls, and a shawl for the shawls.', 'A travelling trunk, stickered with labels from places the Countess insists she has been. One label just says "Abroad".'] });
    var ct = P(0.55, 4.2, 10); add({ id: 'cot', x: ct[0] - 12, y: ct[1] - 8, w: 24, h: 18, text: 'The tower guard\'s cot. It is very narrow, very neat and very close to the stair, in case of a dragon or a midnight snack.' });
    var hr = wallRect('L', HEARTH.u0 - 5, HEARTH.u0 + HEARTH.w + 5, 0, 58);
    add({ id: 'hearth', x: hr.x, y: hr.y, w: hr.w, h: hr.h, texts: ['A small hearth with a clock on the mantel. The clock runs five minutes fast "so the Countess is never late, only early and annoyed".', 'The fire purrs. Somebody has put a kettle by it, just in case of a crisis.'] });
    var pt = wallRect('L', 52, 70, 62, 84);
    add({ id: 'portrait', x: pt.x, y: pt.y, w: pt.w, h: pt.h, text: 'A portrait of a very stern ginger cat in a ruff. A brass plate: "Sir Whiskers the Second. He did not approve of the painter."' });
    var qw = wallRect('R', QWIN.u0 - 4, QWIN.u0 + QWIN.w + 4, QWIN.v0, QWIN.v0 + QWIN.h);
    add({ id: 'window-night', x: qw.x, y: qw.y, w: qw.w, h: qw.h, texts: ['Over the battlements: the sea, and a great deal of sky. At night the stars come right up to the glass to be counted.', 'The window frames the moon exactly. The Countess had it moved, she says. Nobody is sure she is joking.'] });
    L.finishKit(K);
    ART_Q = art;
    return art;
  }
  function overlaysQuarters() {
    var o = windowOverlays(GEOM_Q, 'R', QWIN, { seed: 9, roofs: true });
    var G = L.G(), S = mk(G.RW, G.RH); poly(S.g, [P(2.1, 0, 100), P(3.8, 0, 100), P(5.2, 3.0, 0), P(3.4, 3.2, 0)], 'rgba(255,230,170,0.24)'); o.shaft = S.c;
    return o;
  }
  var Q_SPOTS = {
    door: { x: 0.9, y: 5.95, face: 'down' }, mid: { x: 2.4, y: 4.95 }, east: { x: 4.7, y: 3.75 },
    foot: { x: 3.0, y: 3.55, face: 'up', anim: 'brew', act: 'Tucking in the corners, very tightly', wait: [7000, 10000] },
    side: { x: 4.6, y: 1.95, face: 'left', anim: 'brew', act: 'Plumping the pillows into submission', wait: [7000, 10000] },
    trunk: { x: 4.75, y: 1.45, face: 'up', act: 'Folding shawls into the trunk', wait: [6000, 9000] },
    post: { x: 1.2, y: 4.1, face: 'right', anim: 'sit', act: 'Dozing on the edge of his cot (on duty, technically)', wait: [60000, 60000] }
  };
  var Q_EDGES = graph(Q_SPOTS, { door: ['mid'], mid: ['foot', 'east', 'post'], east: ['side', 'trunk'], side: ['trunk'] });
  function qSpots(over) { var o = {}, k; for (k in Q_SPOTS) o[k] = Q_SPOTS[k]; for (k in over) o[k] = over[k]; return o; }
  function hesperNight(t) { return t >= 0.86 || t < 0.2; }

  GW.Interior.addRoom({
    key: 'tower-quarters', geom: GEOM_Q, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Tower Quarters', sub: 'Court lodgings · tidy by order', subClosed: 'Shh · the Countess is asleep',
    paint: paintQuarters, overlays: overlaysQuarters,
    closed: function (sc, t) { return hesperNight(t); },
    windowLine: function (t) { var n = L.nightOf(t != null ? t : 0.4).night; return n > 0.5 ? 'Stars right up to the glass, and the moon parked exactly in the middle of the window.' : 'The battlements, the sea and a lot of sky. A gull is asleep on the parapet, which seems unprofessional.'; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-tquart-', cr = L.crisp;
      sc.frames(cr(sc, T0 + 'fire', art.fireTex), 3, 20, 14); cr(sc, T0 + 'bed', art.bedTex); cr(sc, T0 + 'sleep', art.sleepTex);
      var st = sc.tquart = { sl: 0, zzT: 1500 };
      st.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1] - 1, T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
      st.bed = A(sc.add.image(0, 0, T0 + 'bed').setOrigin(0, 0).setDepth(100 + (BED.x0 + BED.y0) * 10));
      st.sleep = A(sc.add.image(0, 0, T0 + 'sleep').setOrigin(0, 0).setDepth(100 + (BED.x0 + BED.y0) * 10 + 0.3).setAlpha(0));
      sc.boxes = [{ x0: BED.x0, y0: BED.y0, x1: BED.x1, y1: BED.y1, img: st.bed }];
      sc.dyn.push(function (ax, ay) {
        if (st.sl < 0.5) return null;
        var hp = P((BED.x0 + BED.x1) / 2, BED.y0 + 0.6, 20);
        if (Math.abs(ax - hp[0]) < 12 && Math.abs(ay - hp[1]) < 9) return { kind: 'static', s: { x: hp[0] - 8, y: hp[1] - 10, w: 16, h: 4, kind: 'velda', texts: ['Zzz... another chapter... and then the goat... zzz...', 'Mm. I was not asleep. I was resting my opinions.', '*a dignified snore, in perfect iambic pentameter*'], info: function () { return { name: 'Countess Hesper Quill', role: 'Dowager Countess', activity: 'Fast asleep in the four-poster' }; } } };
        return null;
      });
      ambOn(sc, 'bedroom');
    },
    after: function (sc) { sc.people.forEach(function (v) { if (v.away) v.act = v.pd.awayAct; }); },
    tick: function (sc, dt, t, time) {
      var st = sc.tquart; if (!st) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      st.fire.setFrame('f' + (Math.floor(time / 120) % 3));
      var asleep = false;
      (sc.people || []).forEach(function (v) {
        if (v.pd.name.indexOf('Hesper') < 0) return;
        var s = !v.away && !v.leaving && !v.path.length && v.at === 'side' && v.alpha > 0.5;
        if (s) { asleep = true; v.sp.setVisible(false); if (v.sh) v.sh.setVisible(false); }
      });
      st.sl += ((asleep ? 1 : 0) - st.sl) * Math.min(1, dt / 300); st.sleep.setAlpha(st.sl);
      if (asleep) { st.zzT -= dt; if (st.zzT <= 0) { st.zzT = 2800 + Math.random() * 1800; var hp = P((BED.x0 + BED.x1) / 2, BED.y0 + 0.6, 26); if (sc.puff) sc.puff(hp[0] + 6, hp[1] - 6, 'gwi-zzz', -11, 2600, 5245); } }
      // the guard snores too, now and then
      (sc.people || []).forEach(function (v) {
        if (v.pd.name.indexOf('Wendle') < 0 || v.away || v.path.length || v.at !== 'post') return;
        v.zz = (v.zz || 2000) - dt; if (v.zz <= 0) { v.zz = 4200 + Math.random() * 2600; var gp = P(v.x, v.y, 0); if (sc.puff) sc.puff(gp[0] + 6, gp[1] - 34, 'gwi-zzz', -10, 2400, 5245); }
      });
    },
    people: [
      {
        name: 'Countess Hesper Quill', role: 'Dowager Countess', look: HESPER, leaveAct: 'Rising, and going down to frown at breakfast', awayAct: 'Up and about in the castle',
        present: hesperNight,
        start: function () { return 'side'; },
        spots: qSpots({ side: { x: 4.6, y: 1.95, face: 'left', act: 'Fast asleep in the four-poster', wait: [60000, 60000] } }), edges: Q_EDGES,
        next: function () { return 'side'; },
        lines: {
          side: ['Goodnight, tower. Goodnight, books. Goodnight, ladder, you menace.'],
          click: ['Hesper Quill, dear, in her nightcap. If you tell the court, I shall deny it in writing.'],
          arrive: ['Bed. At last. The stairs have grown since this morning.'], leave: ['Morning. Already? Who authorised that?']
        }
      },
      {
        name: 'Tilly Pennywort', role: 'Chambermaid', look: TILLY, leaveAct: 'Taking the laundry down', awayAct: 'Down in the laundry, singing',
        present: function (t) { return t >= 0.25 && t < 0.55; },
        start: function () { return 'foot'; },
        spots: Q_SPOTS, edges: Q_EDGES,
        next: function (at) { return pickW([['foot', 3], ['side', 3], ['trunk', 2]].filter(function (e) { return e[0] !== at; })); },
        lines: {
          foot: ['Hospital corners. The Countess checks with a ruler.', 'Tuck, tuck, smooth. Tuck, tuck, smooth. Oh, I missed a sheep.'],
          side: ['Fluff, fluff. These pillows have more opinions than the court.'],
          trunk: ['Seventeen shawls. Eighteen. Where did this one come from?'],
          click: ['Tilly Pennywort, chambermaid. Mind the bed, it is freshly made and very proud.', 'Do not touch the little crown. The bed gets upset.'],
          arrive: ['Morning, tower! Morning, bed!'], leave: ['Laundry day. Again. It is always laundry day.']
        }
      },
      {
        name: 'Sergeant Wendle Pike', role: 'Tower Guard', look: WENDLE, leaveAct: 'Handing over the watch at dawn', awayAct: 'Off watch, eating a very large breakfast',
        present: function (t) { return t >= 0.84 || t < 0.22; },
        start: function () { return 'post'; },
        spots: Q_SPOTS, edges: Q_EDGES,
        next: function () { return 'post'; },
        lines: {
          post: ['Zzz... halt... who goes... zzz...', 'Not asleep. Listening with my eyes shut.'],
          click: ['Halt! ...Oh. It is you. Carry on, quietly. The Countess bites.', 'Sergeant Wendle Pike, tower watch. Nothing gets past me. Except, sometimes, the night.'],
          arrive: ['Night watch, reporting. Hello, Corporal Snuggles.'], leave: ['Dawn. I have guarded this stair magnificently.']
        }
      }
    ]
  });

  GW.Interior.EGGS.push(
    { id: 'study-globe-spin', room: 'tower-study', label: 'The great globe in the Tower Study. Spin it and it always stops on a small pink island that is not on any map. The label says "Not yet."' },
    { id: 'study-ladder-shelf', room: 'tower-study', label: 'The rolling ladder in the Tower Study rolls along the shelves by itself to fetch books nobody asked for. It is very pleased with itself.' },
    { id: 'quarters-tiny-crown', room: 'tower-quarters', label: 'A tiny gold crown on the bedpost in the Tower Quarters. "For the bed. It has been very good this year."' },
    { id: 'quarters-guard-bear', room: 'tower-quarters', label: 'On the tower guard\'s pillow: Corporal Snuggles, a teddy in a tiny helmet with a red plume, exactly like the sergeant\'s.' }
  );
})();
