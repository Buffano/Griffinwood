/* Griffinwood Village - js/interior-courtyard.js (v18)
 * The Academy Courtyard: an open-air cobbled lawn behind the Great Staircase (the staircase's garden gate calls GW.Interior.go('courtyard')).
 * A noZone room registered with GW.Interior.addRoom(); the door in the left wall goes back to 'staircase'.
 *  - v20: the iron gate in the far wall ('garden-door') opens on to the Glasshouse (GW.Interior.go('greenhouse'), js/interior-greenhouse.js).
 *  - v21: a wooden gate in the far right corner ('grounds-door') opens on to the Practice Grounds (GW.Interior.go('practice-grounds'), js/interior-grounds.js); hedge2 shortened to make room.
 *  - low crenellated academy walls with a painted skyline behind them (a far tower, hills, a lantern-hung iron gate), a three-tier fountain that
 *    mutters, stone benches, a picnic blanket, a study table, hedges and planters.
 *  - STUDENTS ONLY: by day (about t 0.28 - 0.72) five students eat, study, chat and juggle; at night two others tiptoe back from the kitchens with cake.
 *  - eggs: 'court-fountain-mutters', 'court-lost-property', 'court-sparrow-exams'.
 * Audio (optional, fails soft): uses the 'staircase' ambience while inside (cleared on leaving).
 * Needs only interior.js. All art, characters and jokes are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 12, ny: 9, wh: 124 }, DOOR = { u: 104, w: 24 }, WALLH = 52, MERL = 62;
  var CREAM = '#f6ecd8', CREAMD = '#d8ccb0';
  var SEATRE = /^(bench|study)/;       // seats: standing "inside" their own bench footprint is fine
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  var NOSH = false;   // v16: furniture pieces painted a second time for depth carry no shadow (the background already has it)
  function shadowOn(g, ix, iy, rx, ry) { if (NOSH) return; g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(ix, iy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function dk(c, t) { return mix(c, '#1c1020', t == null ? 0.45 : t); }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf, edge) {   // an iso box: top, left face (+iy side), right face (+ix side), a darker edge on the silhouette
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
    if (edge !== false) {
      var e = edge || dk(lf, 0.55), a = P(x0, y1, z0), b = P(x1, y1, z0), c = P(x1, y0, z0), d = P(x0, y1, z1), f = P(x1, y1, z1), h = P(x1, y0, z1), k = P(x0, y0, z1);
      line(g, a[0], a[1], b[0], b[1], e); line(g, b[0], b[1], c[0], c[1], e); line(g, a[0], a[1], d[0], d[1], e); line(g, b[0], b[1], f[0], f[1], dk(e, 0.2)); line(g, c[0], c[1], h[0], h[1], e);
      line(g, d[0], d[1], k[0], k[1], e); line(g, k[0], k[1], h[0], h[1], e);
      line(g, d[0], d[1], f[0], f[1], mix(top, '#ffffff', 0.35)); line(g, f[0], f[1], h[0], h[1], mix(top, '#ffffff', 0.18));
    }
  }
  function octo(x0, y0, x1, y1, z, cut) { var cx = (x1 - x0) * cut, cy = (y1 - y0) * cut; return [P(x0 + cx, y0, z), P(x1 - cx, y0, z), P(x1, y0 + cy, z), P(x1, y1 - cy, z), P(x1 - cx, y1, z), P(x0 + cx, y1, z), P(x0, y1 - cy, z), P(x0, y0 + cy, z)]; }
  function puff(g, x0, y0, x1, y1, z, h, col, cut) {            // a soft rounded cushion / pillow / quilt bump, lit from the top left
    cut = cut || 0.22; var cx = (x1 - x0) * cut, cy = (y1 - y0) * cut, lfc = mix(col, '#6a5a78', 0.2), rfc = mix(col, '#4a3a60', 0.42), mdc = mix(col, '#5a4a70', 0.3), ed = mix(col, '#2a1830', 0.55);
    function face(ax, ay, bx, by, c) { poly(g, [P(ax, ay, z), P(bx, by, z), P(bx, by, z + h), P(ax, ay, z + h)], c); }
    face(x0 + cx, y1, x1 - cx, y1, lfc); face(x0, y1 - cy, x0 + cx, y1, mix(lfc, '#ffffff', 0.12)); face(x1 - cx, y1, x1, y1 - cy, mdc); face(x1, y1 - cy, x1, y0 + cy, rfc);
    poly(g, octo(x0, y0, x1, y1, z + h, cut), mix(col, '#ffffff', 0.18));
    var o = octo(x0, y0, x1, y1, z + h, cut), i; for (i = 0; i < o.length; i++) { var q = o[(i + 1) % o.length]; if (i >= 2 && i <= 5) line(g, o[i][0], o[i][1], q[0], q[1], i >= 3 ? mix(col, '#ffffff', 0.05) : mix(col, '#ffffff', 0.32)); }
    var b0 = octo(x0, y0, x1, y1, z, cut); for (i = 3; i <= 6; i++) { var q2 = b0[(i + 1) % b0.length]; line(g, b0[i][0], b0[i][1], q2[0], q2[1], ed); }
  }
  function amb(fn, a) { try { if (GW.Audio && typeof GW.Audio[fn] === 'function') GW.Audio[fn](a); } catch (e) { /* audio is optional */ } }
  var curAmb = null;
  function ambOn(sc, key) {
    curAmb = key; amb('setRoomAmbience', key); sc.ambKey = key;
    var off = function () { if (sc.ambKey === key && curAmb === key) { curAmb = null; amb('setRoomAmbience', null); } sc.ambKey = null; };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function goRoom(sc, key, soft, ax, ay) { if (GW.Interior.go && GW.Interior.rooms().indexOf(key) >= 0) GW.Interior.go(key); else sc.say(soft, ax, ay, 'parch'); }
  function wp(side, u, v) { return side === 'R' ? P(u / 16, 0, v) : P(0, u / 16, v); }           // wall-space point -> screen
  function wallRect(side, u0, u1, v0, v1) {
    var p = [wp(side, u0, v0), wp(side, u1, v0), wp(side, u0, v1), wp(side, u1, v1)], xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys); return { x: x0, y: y0, w: Math.max.apply(null, xs) - x0, h: Math.max.apply(null, ys) - y0 };
  }
  function discF(F, cx, cy, r, col) { for (var j = -r; j <= r; j++) { var w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); F(cx - w, cy + j, w * 2 + 1, 1, col); } }
  function pix(F, ox, oy, pts, col, flip) { pts.forEach(function (p) { F(ox + (flip ? -p[0] : p[0]), oy + p[1], 1, 1, col); }); }
var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], W: ['101', '101', '101', '111', '101'], X: ['101', '101', '010', '101', '101'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink) {            // flat brass plaque with 3x5 pixel text (drawn unsheared so it stays readable)
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, GOLDD); R(q, 1, 1, w - 2, h - 2, '#2a1830');
    lines.forEach(function (l, li) {
      var x = 2, y = 2 + li * 6; for (i = 0; i < l.length; i++) {
        if (l[i] === ' ') { x += 2; continue; }
        (FONT[l[i]] || FONT.I).forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); });
        x += 4;
      }
    });
    return c.c;
  }

  // ------------------------------------------------------------------ shared bits
  FONT.P = ['110', '101', '110', '100', '100']; FONT.U = ['101', '101', '101', '101', '111']; FONT.Y = ['101', '101', '010', '010', '010']; FONT.K = ['101', '101', '110', '101', '101']; FONT.V = ['101', '101', '101', '101', '010'];
  var ADDM = function () { return (window.Phaser && Phaser.BlendModes && Phaser.BlendModes.ADD) || 1; };
  function night01(t) { return L.nightOf(t == null ? L.timeNow() : t).night; }
  function isNight(sc) { return night01(sc.curT) > 0.55; }
  function chalk(F, x, v, str, col, s, flip) {          // pixel text on a wall (wall space: x along the wall, v up from the floor); flip = left wall (drawn mirrored so it reads right)
    s = s || 1; var cx = 0, i, px = [], tw;
    for (i = 0; i < str.length; i++) {
      var ch = str[i]; if (ch === ' ') { cx += 2 * s; continue; }
      (FONT[ch] || FONT.I).forEach(function (row, r) { for (var c = 0; c < 3; c++) if (row[c] === '1') px.push([cx + c * s, (4 - r) * s]); });
      cx += 4 * s;
    }
    tw = cx - s;
    px.forEach(function (q) { F(flip ? x + tw - q[0] - s : x + q[0], v + q[1], s, s, col); });
  }
  function ring(F, cx, cv, r, col) { for (var a = 0; a < 6.283; a += 0.09) F(Math.round(cx + Math.cos(a) * r), Math.round(cv + Math.sin(a) * r), 1, 1, col); }
  function rect3(x0, y0, x1, y1, z0, z1, pad) {          // screen rect around an iso box (for click zones)
    pad = pad == null ? 3 : pad; var xa = P(x0, y1, z0)[0], xb = P(x1, y0, z0)[0], ya = P(x0, y0, z1)[1], yb = P(x1, y1, z0)[1];
    return { x: Math.min(xa, xb) - pad, y: ya - pad, w: Math.abs(xb - xa) + 2 * pad, h: yb - ya + 2 * pad };
  }
  function stool(g, ix, iy, top, side) {
    shadowOn(g, ix, iy, 8, 3); var c = P(ix, iy);
    R(g, c[0] - 5, c[1] - 9, 2, 9, OUT); R(g, c[0] + 4, c[1] - 9, 2, 9, OUT); R(g, c[0] - 4, c[1] - 8, 1, 8, side); R(g, c[0] + 4, c[1] - 8, 1, 8, dk(side, 0.3));
    disc(g, c[0] + 0.5, c[1] - 11, 8, 4, OUT); disc(g, c[0] + 0.5, c[1] - 11, 7, 3, top); disc(g, c[0], c[1] - 12, 5, 2, mix(top, '#ffffff', 0.25));
  }
  function table(g, x0, y0, x1, y1, h, top, lf, rf, leg) {        // a four-legged table or desk (top thickness 4)
    shadowOn(g, (x0 + x1) / 2, (y0 + y1) / 2 + 0.05, (x1 - x0) * 17, (y1 - y0) * 8 + 4);
    [[x0 + 0.08, y0 + 0.08], [x1 - 0.2, y0 + 0.08], [x0 + 0.08, y1 - 0.2], [x1 - 0.2, y1 - 0.2]].forEach(function (p) { box(g, p[0], p[1], p[0] + 0.12, p[1] + 0.12, 0, h - 1, leg, dk(leg, 0.2), dk(leg, 0.4), false); });
    box(g, x0, y0, x1, y1, h - 1, h + 3, top, lf, rf);
  }
  function wallRectS(side, u0, u1, v0, v1) { return wallRect(side, u0, u1, v0, v1); }
  function eggT(sc, s, id, text, dayText, onFound) {      // a night-only egg: counts only after dark; by day it is only a remark
    if (isNight(sc)) { sc.sparkBurst(s.x + s.w / 2, s.y + 4); sc.findEgg(id); sc.say(text, s.x + s.w / 2, s.y - 2, 'parch'); if (onFound) onFound(sc); }
    else sc.say(dayText, s.x + s.w / 2, s.y - 2, 'parch');
  }

  // ------------------------------------------------------------------ the world: floor, walls, furniture
  var STONE = ['#c9bca2', '#b9ab90', '#a89a80', '#968970'], MORT = '#7c705c';
  function hsh(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  var FC = { x: 6.0, y: 4.5 };
  function onPath(ix, iy) {
    var d = Math.hypot(ix - FC.x, (iy - FC.y) * 1.0);
    return d < 2.75 || Math.abs(ix - 6.0) < 0.72 || Math.abs(iy - 4.5) < 0.62 || (ix < 6 && Math.abs(iy - 7.2) < 0.72);
  }
  function floorFn(ix, iy) {
    var h;
    if (onPath(ix, iy)) {
      var row = Math.floor(iy * 3.4), cx = Math.floor(ix * 3.4 + (row & 1) * 0.5), fx = ix * 3.4 + (row & 1) * 0.5 - cx, fy = iy * 3.4 - row;
      if (fx < 0.1 || fy < 0.13) return MORT;
      h = hsh(cx, row); var c = STONE[Math.floor(h * 4) % 4]; if (fy > 0.82) c = mix(c, '#6a5e4a', 0.2); if (fy < 0.3 && fx > 0.15) c = mix(c, '#ffffff', 0.12);
      var edge = Math.hypot(ix - FC.x, iy - FC.y); if (edge > 2.55 && edge < 2.75) c = mix(c, '#8a7e68', 0.35);
      return c;
    }
    h = hsh(Math.floor(ix * 9), Math.floor(iy * 9));
    var stripe = (Math.floor(ix * 1.6 + iy * 1.6) & 1), g0 = stripe ? '#6aae52' : '#5f9f48', c2 = h < 0.5 ? g0 : mix(g0, '#4a8a3a', 0.35);
    if (h > 0.965) c2 = '#8fcb64'; if (h < 0.025) c2 = '#3f7a34';
    var fh = hsh(Math.floor(ix * 13) + 7, Math.floor(iy * 13) + 3); if (fh < 0.018) c2 = ['#f2c44e', '#f2f2f2', '#f08a9a', '#c8a0f0'][Math.floor(fh * 1000) % 4];
    var edgeD = Math.hypot(ix - FC.x, iy - FC.y); if (edgeD > 2.75 && edgeD < 3.0 && !onPath(ix, iy)) c2 = mix(c2, '#4a7a3a', 0.4);
    return c2;
  }
  function wallPaint(F, D, len, lit, r2) {
    // a stone academy wall: courses of ashlar, moss, a crenellated top; sky is a painted mural in the overlays
    var x, v, row;
    F(0, 0, len, WALLH, D('#bfb298'));
    for (row = 0; row < 7; row++) {
      var v0 = row * 7.5 | 0, off = (row & 1) ? 7 : 0;
      F(0, v0, len, 1, D('#8e8268'));
      for (x = -off; x < len; x += 14) { if (x >= 0) F(x, v0, 1, 7, D('#8e8268')); var hh = hsh(x + 99, row); F(Math.max(0, x + 1), v0 + 1, 12, 1, D(mix('#d6cab0', '#ffffff', 0.12))); if (hh < 0.18) F(Math.max(0, x + 2), v0 + 2, 9, 5, D('#b3a58a')); if (hh > 0.88) F(Math.max(0, x + 2), v0 + 2, 9, 5, D('#cdbfa4')); }
    }
    F(0, WALLH - 3, len, 3, D('#a89a80')); F(0, WALLH - 3, len, 1, D('#d8ccb2'));         // a string course
    for (x = 0; x < len; x += 14) { F(x, WALLH, 9, MERL - WALLH, D('#bfb298')); F(x, WALLH, 9, 1, D('#8e8268')); F(x + 1, MERL - 1, 7, 1, D('#e0d4ba')); F(x, WALLH, 1, MERL - WALLH, D('#d6cab0')); F(x + 8, WALLH, 1, MERL - WALLH, D('#8a7e66')); F(x + 3, WALLH + 4, 3, 1, D('#6a5e4a')); }
    for (x = 0; x < len; x += 14) F(x - 1, MERL, 11, 1, D('#a89a80'));
    for (var k = 0; k < 26; k++) { var mx = (r2() * len) | 0, mv = (r2() * 42) | 0; F(mx, mv, 2 + (r2() * 3 | 0), 1 + (r2() * 2 | 0), D(r2() < 0.5 ? '#7aa860' : '#5f8f4a')); }
    if (lit) {
      // the iron gate in the far wall (u 80..106), pillars, lantern
      F(74, 0, 7, WALLH + 6, D('#b0a288')); F(74, 0, 1, WALLH + 6, D('#d6cab0')); F(80, 0, 1, WALLH + 6, D('#7a6e58')); F(104, 0, 7, WALLH + 6, D('#b0a288')); F(104, 0, 1, WALLH + 6, D('#d6cab0')); F(110, 0, 1, WALLH + 6, D('#7a6e58'));
      F(73, WALLH + 6, 9, 3, D('#c9bca2')); F(103, WALLH + 6, 9, 3, D('#c9bca2')); F(72, WALLH + 9, 11, 2, D('#8e8268')); F(102, WALLH + 9, 11, 2, D('#8e8268'));
      var r = 12; for (var k2 = 0; k2 < 24; k2++) { var dx = k2 + 0.5 - r, top = 30 + Math.sqrt(Math.max(0, r * r - dx * dx)) * 1.2; F(81 + k2, 0, 1, Math.round(top), D('#2c3a2a')); }
      for (k2 = 0; k2 < 24; k2++) { var dx2 = k2 + 0.5 - r, top2 = 28 + Math.sqrt(Math.max(0, r * r - dx2 * dx2)) * 1.2; F(81 + k2, 0, 1, Math.round(top2), D(k2 & 1 ? '#4f8f48' : '#5fa356')); }
      for (k2 = 0; k2 < 24; k2++) F(81 + k2, 0, 1, 8 + ((k2 * 5) % 6), D('#e8d29a'));
      for (k2 = 83; k2 < 103; k2 += 4) F(k2, 0, 1, 42, D('#2a2438')); F(81, 10, 24, 2, D('#2a2438')); F(81, 32, 24, 2, D('#2a2438')); F(92, 18, 2, 4, D('#d8a838'));
      F(92, 44, 1, 6, D('#2a2438')); F(89, 36, 7, 8, D('#2a2438')); F(90, 37, 5, 6, D('#ffd070')); F(91, 38, 3, 3, D('#fff2c0'));        // the hanging lantern
      // v21: a wooden gate in the far right corner, out to the Practice Grounds (u 174..188), between two stone pillars
      F(169, 0, 6, WALLH + 6, D('#b0a288')); F(169, 0, 1, WALLH + 6, D('#d6cab0')); F(174, 0, 1, WALLH + 6, D('#7a6e58')); F(187, 0, 5, WALLH + 6, D('#b0a288')); F(187, 0, 1, WALLH + 6, D('#d6cab0'));
      F(168, WALLH + 6, 8, 3, D('#c9bca2')); F(186, WALLH + 6, 6, 3, D('#c9bca2'));
      var rg = 7; for (var k4 = 0; k4 < 14; k4++) { var dx4 = k4 + 0.5 - rg, top4 = 34 + Math.sqrt(Math.max(0, rg * rg - dx4 * dx4)) * 1.1; F(174 + k4 - 1, 0, 1, Math.round(top4) + 1, D('#3a2418')); F(174 + k4, 0, 1, Math.round(top4), D((k4 % 4) === 0 ? '#5a3a24' : '#8a5a34')); }
      F(174, 10, 13, 2, D('#2a2438')); F(174, 28, 13, 2, D('#2a2438')); F(184, 18, 2, 3, D('#d8a838'));
      F(176, 22, 9, 6, D('#5fa356')); F(177, 23, 7, 4, D('#7fc06a')); F(179, 24, 3, 2, D('#f4f0e0'));      // a peep-hole: green lawn and a chalk line
    } else {
      // a pin-board of notices on the left wall (u 26..66)
      F(62, 12, 34, 30, D('#5a3820')); F(63, 13, 32, 28, D('#b88a58'));
      [[65, 25, 8, 11, '#f4e8c8'], [75, 27, 8, 10, '#efe2c0'], [85, 24, 8, 12, '#f6e7c4'], [66, 15, 11, 8, '#e8e0ff'], [80, 15, 11, 8, '#f3ead6']].forEach(function (p) { F(p[0], p[1], p[2], p[3], D(p[4])); F(p[0] + 3, p[1] + p[3] - 2, 2, 2, D('#a8433f')); for (var tl = 0; tl < p[3] - 4; tl += 3) F(p[0] + 1, p[1] + 1 + tl, p[2] - 3, 1, D('#8a7a6a')); });
      // the stair door gets a stone arch (the wooden door itself is drawn by roomKit at u 106..126)
      var r2a = 17; for (var k3 = 0; k3 < 34; k3++) { var dx3 = k3 + 0.5 - r2a, topA = 42 + Math.sqrt(Math.max(0, r2a * r2a - dx3 * dx3)) * 0.5; F(DOOR.u - 5 + k3, 0, 1, Math.round(topA), D(k3 < 3 || k3 > 30 ? '#8e8268' : '#d2c6aa')); }
    }
  }

  // ------------------------------------------------------------------ furniture (iso boxes, drawn into the background and again as depth pieces)
  var BLOCKS = {
    fountain: { x0: 4.7, y0: 3.2, x1: 7.3, y1: 5.8 }, benchA: { x0: 2.4, y0: 0.4, x1: 4.4, y1: 1.15 }, benchB: { x0: 0.35, y0: 1.55, x1: 1.15, y1: 3.45 },
    study: { x0: 8.45, y0: 2.65, x1: 10.25, y1: 4.95 }, hedge1: { x0: 7.0, y0: 0.3, x1: 9.0, y1: 1.0 }, hedge2: { x0: 9.4, y0: 0.3, x1: 10.5, y1: 1.0 },
    planter: { x0: 0.25, y0: 3.8, x1: 0.9, y1: 5.7 }, stool: { x0: 4.55, y0: 0.4, x1: 4.95, y1: 0.85 }
  };
  function drawFountain(g) {
    var fx = FC.x, fy = FC.y;
    shadowOn(g, fx + 0.1, fy + 0.25, 56, 26);
    puff(g, 4.75, 3.25, 7.25, 5.75, 0, 11, '#cbbfa6', 0.28);                                   // the wide lower basin
    poly(g, octo(4.95, 3.45, 7.05, 5.55, 10, 0.28), '#4f9fd0'); poly(g, octo(5.1, 3.6, 6.9, 5.4, 10, 0.28), '#6ab8e0'); poly(g, octo(5.4, 3.9, 6.6, 5.1, 10, 0.28), '#8fd0ee');
    var w0 = P(5.2, 4.9, 10), w1 = P(5.6, 5.1, 10); line(g, w0[0], w0[1], w1[0], w1[1], '#d8f0fa');
    puff(g, 5.7, 4.2, 6.3, 4.8, 10, 13, '#c0b498', 0.3);                                       // the pedestal
    puff(g, 5.35, 3.85, 6.65, 5.15, 22, 5, '#cbbfa6', 0.28); poly(g, octo(5.5, 4.0, 6.5, 5.0, 27, 0.28), '#6ab8e0');   // the upper bowl
    puff(g, 5.85, 4.35, 6.15, 4.65, 27, 6, '#c0b498', 0.3);                                    // the spout
  }
  function drawBench(g, x0, y0, x1, y1, wallSide) {
    shadowOn(g, (x0 + x1) / 2, (y0 + y1) / 2 + 0.05, (x1 - x0) * 14 + 4, (y1 - y0) * 8 + 5);
    var tp = '#d8ccb4', lf = '#a89c84', rf = '#8e8270';
    if (wallSide === 'R') {            // back against the right wall (small iy): legs, seat, back
      box(g, x0 + 0.05, y0 + 0.1, x0 + 0.3, y1 - 0.05, 0, 8, '#bfb298', lf, rf, false); box(g, x1 - 0.3, y0 + 0.1, x1 - 0.05, y1 - 0.05, 0, 8, '#bfb298', lf, rf, false);
      box(g, x0, y0 + 0.15, x1, y1, 8, 11, tp, lf, rf); box(g, x0, y0, x1, y0 + 0.16, 11, 22, '#cbbfa6', '#b0a48a', rf);
    } else {                           // back against the left wall (small ix)
      box(g, x0 + 0.1, y0 + 0.05, x1 - 0.05, y0 + 0.3, 0, 8, '#bfb298', lf, rf, false); box(g, x0 + 0.1, y1 - 0.3, x1 - 0.05, y1 - 0.05, 0, 8, '#bfb298', lf, rf, false);
      box(g, x0 + 0.15, y0, x1, y1, 8, 11, tp, lf, rf); box(g, x0, y0, x0 + 0.16, y1, 11, 22, '#cbbfa6', '#b0a48a', rf);
    }
  }
  function drawStudy(g) {
    var B = BLOCKS.study; shadowOn(g, 9.35, 3.8, 34, 17);
    box(g, 8.55, 2.75, 10.15, 3.2, 0, 11, '#d8ccb4', '#a89c84', '#8e8270'); box(g, 8.55, 4.4, 10.15, 4.85, 0, 11, '#d8ccb4', '#a89c84', '#8e8270');
    box(g, 8.7, 3.4, 8.95, 4.2, 0, 17, '#bfb298', '#a89c84', '#8e8270', false); box(g, 9.85, 3.4, 10.1, 4.2, 0, 17, '#bfb298', '#a89c84', '#8e8270', false);
    box(g, 8.55, 3.35, 10.15, 4.25, 17, 21, '#e0d2b4', '#b8a888', '#9a8c70');
    var q = P(9.0, 3.65, 21); R(g, q[0] - 6, q[1] - 2, 11, 4, '#f4e8c8'); R(g, q[0] - 6, q[1] - 3, 11, 1, '#fffbe8'); R(g, q[0] - 4, q[1] - 1, 7, 1, '#8a7a6a');                 // an open book
    var q2 = P(9.75, 3.85, 21); R(g, q2[0] - 3, q2[1] - 4, 5, 4, OUT); R(g, q2[0] - 2, q2[1] - 3, 3, 2, '#c8a860'); R(g, q2[0], q2[1] - 5, 1, 2, '#e8e8f0');                      // a mug
  }
  function drawHedge(g, x0, y0, x1, y1, flo) {
    shadowOn(g, (x0 + x1) / 2, (y0 + y1) / 2 + 0.1, (x1 - x0) * 14 + 4, 8);
    puff(g, x0, y0, x1, y1, 0, 17, '#4a8a3c', 0.22);
    var n = Math.round((x1 - x0) * 7), k; for (k = 0; k < n; k++) { var p = P(x0 + 0.1 + (k / n) * (x1 - x0 - 0.2), y1 - 0.12 - (k % 3) * 0.13, 14 + (k * 7 % 4)); R(g, p[0] - 1, p[1], 3, 2, k & 1 ? '#6aae52' : '#3f7a34'); if (flo && k % 3 === 0) R(g, p[0], p[1] - 1, 2, 2, flo[k % flo.length]); }
  }
  function drawPlanter(g) {
    var B = BLOCKS.planter; shadowOn(g, 0.55, 4.75, 12, 22);
    box(g, B.x0, B.y0, B.x1, B.y1, 0, 9, '#7a4a2a', '#8a5a34', '#6a4026'); box(g, B.x0 + 0.06, B.y0 + 0.06, B.x1 - 0.06, B.y1 - 0.06, 9, 10, '#4a3022', '#4a3022', '#4a3022', false);
    for (var k = 0; k < 14; k++) { var p = P(0.35 + (k % 2) * 0.35, B.y0 + 0.1 + (k / 14) * (B.y1 - B.y0 - 0.2), 10 + (k % 3)); R(g, p[0] - 1, p[1] - 4 - (k % 3), 1, 5, '#3f7a34'); R(g, p[0] - 2, p[1] - 6 - (k % 3), 4, 3, ['#f08a9a', '#f2c44e', '#c8a0f0', '#f2f2f2'][k % 4]); R(g, p[0] - 1, p[1] - 5 - (k % 3), 2, 1, '#fff6d8'); }
  }
  function drawBlanket(g) {
    poly(g, [P(1.95, 5.95), P(4.85, 5.95), P(4.85, 7.25), P(1.95, 7.25)], OUT); poly(g, [P(2.0, 6.0), P(4.8, 6.0), P(4.8, 7.2), P(2.0, 7.2)], '#c8433f');
    for (var i = 0; i < 7; i++) poly(g, [P(2.0 + i * 0.4, 6.0), P(2.2 + i * 0.4, 6.0), P(2.2 + i * 0.4, 7.2), P(2.0 + i * 0.4, 7.2)], '#f2e4c4');
    for (i = 0; i < 3; i++) poly(g, [P(2.0, 6.0 + i * 0.45), P(4.8, 6.0 + i * 0.45), P(4.8, 6.15 + i * 0.45), P(2.0, 6.15 + i * 0.45)], 'rgba(200,67,63,0.55)');
    var b = P(3.35, 6.55, 0); shadowOn(g, 3.35, 6.6, 9, 4);
    R(g, b[0] - 7, b[1] - 9, 15, 9, OUT); R(g, b[0] - 6, b[1] - 8, 13, 7, '#a8783c'); for (var k = 0; k < 6; k++) R(g, b[0] - 6 + k * 2, b[1] - 8, 1, 7, '#8a5a2c');
    R(g, b[0] - 5, b[1] - 12, 11, 1, OUT); R(g, b[0] - 5, b[1] - 13, 1, 4, OUT); R(g, b[0] + 5, b[1] - 13, 1, 4, OUT); R(g, b[0] - 5, b[1] - 13, 11, 1, '#a8783c');
    R(g, b[0] - 3, b[1] - 11, 4, 3, '#e8c878'); R(g, b[0] + 1, b[1] - 11, 3, 2, '#c8433f');
  }
  var STOOL_AT = [4.75, 0.62];
  function drawSentry(g) {
    var c = P(STOOL_AT[0], STOOL_AT[1], 0); shadowOn(g, STOOL_AT[0], STOOL_AT[1], 8, 3);
    R(g, c[0] - 5, c[1] - 11, 2, 11, OUT); R(g, c[0] + 4, c[1] - 11, 2, 11, OUT); R(g, c[0] - 4, c[1] - 10, 1, 10, '#a8703c'); R(g, c[0] + 4, c[1] - 10, 1, 10, '#7a4a26');
    disc(g, c[0] + 0.5, c[1] - 12, 8, 4, OUT); disc(g, c[0] + 0.5, c[1] - 12, 7, 3, '#c89a64');
    disc(g, c[0] + 0.5, c[1] - 17, 6, 5, OUT); disc(g, c[0] + 0.5, c[1] - 17, 5, 4, '#9aa6b4'); disc(g, c[0] - 1, c[1] - 19, 2, 2, '#d8e2ee'); R(g, c[0] - 2, c[1] - 15, 6, 2, '#6a7684');     // the guard's helmet, left on the stool
    R(g, c[0] + 0.5, c[1] - 24, 1, 3, '#a8433f');
  }

  var LAMP = { x: 11.3, y: 8.3 };
  function drawLamp(g) {
    var lp = P(LAMP.x, LAMP.y, 0); shadowOn(g, LAMP.x, LAMP.y + 0.05, 6, 3);
    R(g, lp[0] - 2, lp[1] - 3, 5, 3, OUT); R(g, lp[0] - 1, lp[1] - 3, 3, 2, '#6a7a8a');
    R(g, lp[0] - 1, lp[1] - 36, 3, 34, OUT); R(g, lp[0], lp[1] - 35, 1, 33, '#7a8a9a'); R(g, lp[0] + 1, lp[1] - 35, 1, 33, '#4a5a6a');
    R(g, lp[0] - 5, lp[1] - 46, 11, 11, OUT); R(g, lp[0] - 4, lp[1] - 45, 9, 9, '#ffe9a0'); R(g, lp[0] - 1, lp[1] - 44, 3, 6, '#fff6d0'); R(g, lp[0] - 6, lp[1] - 48, 13, 2, OUT); R(g, lp[0] - 3, lp[1] - 50, 7, 2, OUT);
  }

  // ------------------------------------------------------------------ the room
  function paintCourt(cfg) {
    L.setGeom(GEOM); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({
      seed: 7410, noWindow: true, door: { none: true, u0: DOOR.u }, postsR: [], postsL: [], floorFn: floorFn, wallPaint: wallPaint,
      planks: ['#6aae52', '#5f9f48', '#4a8a3a', '#3f7a34', '#8fcb64']
    });
    var g = K.g, gg = K.gg, art = K.art, k;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    art.pieces = {}; art.boxes = {};
    function piece(name, bx, dep, fn) { NOSH = false; fn(g); NOSH = true; var pl = layer(); fn(pl.g); NOSH = false; art.pieces[name] = pl.c; art.boxes[name] = { b: bx, dep: dep }; }
    // ---- the blanket (flat on the lawn, so it stays in the background)
    drawBlanket(g);
    // ---- depth pieces
    piece('fountain', [BLOCKS.fountain.x0, BLOCKS.fountain.y0, BLOCKS.fountain.x1, BLOCKS.fountain.y1], [7.3, 5.8], drawFountain);
    piece('benchA', [2.4, 0.4, 4.4, 0.7], [4.4, 1.15], function (q) { drawBench(q, 2.4, 0.4, 4.4, 1.15, 'R'); });
    piece('benchB', [0.35, 1.55, 0.65, 3.45], [1.15, 3.45], function (q) { drawBench(q, 0.35, 1.55, 1.15, 3.45, 'L'); });
    piece('study', [8.45, 2.65, 10.25, 4.35], [10.25, 4.95], drawStudy);
    piece('hedge1', [7.0, 0.3, 9.0, 1.0], [9.0, 1.0], function (q) { drawHedge(q, 7.0, 0.3, 9.0, 1.0, ['#f08a9a', '#f2f2f2']); });
    piece('hedge2', [9.4, 0.3, 10.5, 1.0], [10.5, 1.0], function (q) { drawHedge(q, 9.4, 0.3, 10.5, 1.0, ['#f2c44e', '#c8a0f0']); });   // v21: shortened to make room for the Practice Grounds gate
    piece('planter', [0.25, 3.8, 0.9, 5.7], [0.9, 5.7], drawPlanter);
    drawSentry(g);
    // ---- the lantern's glow over the gate, and a lamp-post by the fountain path
    var lg = P(92 / 16, 0.05, 40); halo(gg, lg[0], lg[1], 34, '#ffc060', 0.55);
    var lp = P(LAMP.x, LAMP.y, 0); halo(gg, lp[0], lp[1] - 40, 34, '#ffc060', 0.5);
    piece('lamp', [LAMP.x - 0.15, LAMP.y - 0.15, LAMP.x + 0.15, LAMP.y + 0.15], [LAMP.x + 0.15, LAMP.y + 0.15], drawLamp);

    // ---- statics
    var fr = rect3(4.7, 3.2, 7.3, 5.8, 0, 30, 2);
    art.eggs['court-fountain-mutters'] = { sx: fr.x + fr.w - 6, sy: fr.y + 4 };
    add({ x: fr.x, y: fr.y + 4, w: fr.w, h: fr.h - 4, egg: 'court-fountain-mutters', text: 'The fountain gurgles in a voice like a retired caretaker: "Walk, do not run. Mind the bench. No, the other bench. Is that a sandwich? It is a sandwich." The water chuckles and settles back into being water.' });
    var sr = rect3(4.55, 0.4, 4.95, 0.85, 0, 26, 3);
    art.eggs['court-lost-property'] = { sx: sr.x + sr.w - 2, sy: sr.y + 1 };
    add({ x: sr.x, y: sr.y, w: sr.w, h: sr.h, egg: 'court-lost-property', text: 'A helmet on a stool, with a luggage tag: "LOST PROPERTY. FOUND NEAR THE FOUNTAIN. OWNER: THE GATE GUARD. PLEASE DO NOT TELL HIM WE FOUND IT. HE THINKS IT IS ON A SHELF."' });
    var br = rect3(2.4, 0.4, 4.4, 1.15, 0, 22, 2), bb = rect3(0.35, 1.55, 1.15, 3.45, 0, 22, 2), st = rect3(8.45, 2.65, 10.25, 4.95, 0, 22, 2);
    add({ x: br.x, y: br.y + 8, w: br.w, h: br.h - 8, texts: ['A stone bench against the wall, worn smooth by a hundred years of students waiting for lessons to be less dull. It has a very faint carving: "SIT, THINK, DON\'T LEAN".', 'The bench is warm from the sun. The pigeon on it refuses to share. The pigeon has been here longer than most of the teachers.'] });
    add({ x: bb.x, y: bb.y + 8, w: bb.w, h: bb.h - 8, texts: ['A bench beneath the left wall. Under it someone has hidden a sandwich in a napkin, labelled "EMERGENCY". The napkin is slightly gnawed.', 'A cosy bench in a sun-trap. A student has stitched a small cushion that says "NO HOMEWORK ON THIS BENCH". It is mostly honoured.'] });
    add({ x: st.x, y: st.y + 10, w: st.w, h: st.h - 10, texts: ['The outdoor study table: benches on both sides, two open books, a mug, and a pencil stub that is gradually becoming an essay on its own.', 'A study table. Pages of notes lean against a mug of something cold. The top page says "REVISION: THINGS I WILL REMEMBER" and then, underneath, in tiny writing, "(nothing)".'] });
    var bk = P(3.35, 6.55, 0);
    add({ x: bk[0] - 70, y: bk[1] - 26, w: 140, h: 40, texts: ['A picnic blanket in red and cream, with a wicker basket on it. Inside: sandwiches, a flask, and a lot of crumbs. The crumbs are a very well-organised society.', 'The picnic basket has a note: "PLEASE SHARE WITH THE SPARROW. HE HAS A WIFE AND SIX EXAMS."'] });
    var pr = rect3(0.25, 3.8, 0.9, 5.7, 0, 20, 2);
    add({ x: pr.x, y: pr.y + 8, w: pr.w, h: pr.h - 8, texts: ['A flower planter, cheerful and a bit smug: pansies, a stray tulip, and a very serious daisy. A label reads "PLEASE DO NOT PICK. THE DAISY KNOWS."', 'The planter has been watered, abandoned, rewatered, and talked to. The flowers are thriving out of spite.'] });
    var h1 = rect3(7.0, 0.3, 9.0, 1.0, 0, 20, 2), h2 = rect3(9.4, 0.3, 10.5, 1.0, 0, 20, 2);
    add({ x: h1.x, y: h1.y + 6, w: h1.w, h: h1.h - 6, texts: ['A trimmed hedge with a very neat flat top and one unruly sprig that always grows back. The gardener has given up. The sprig has a name now.', 'A hedge, trimmed into a perfect rectangle by someone with ruthless standards.'] });
    add({ x: h2.x, y: h2.y + 6, w: h2.w, h: h2.h - 6, texts: ['A flowering hedge, buzzing with something that is certainly a bee and not a charm. Probably.', 'A hedge with pink and gold flowers. A student is allergic and refuses to admit it.'] });
    var lr = { x: lp[0] - 6, y: lp[1] - 50, w: 12, h: 52 };
    add({ x: lr.x, y: lr.y, w: lr.w, h: lr.h, texts: ['A lamp-post, lit by something that is not quite a candle and not quite a lightning bug. It flickers politely when you look at it.', 'The lamp-post hums a very quiet tune. It is the academy song, played at half speed by a patient moth.'] });
    // ---- the gate, the wall, the pin-board
    var gt = wallRect('R', 74, 111, 0, 56), nb = wallRect('L', 62, 96, 12, 42);
    // v20: the far gate now opens on to the Glasshouse (and the Hedge Maze beyond it); text fallback if that room is missing
    var gpl = plaqueCanvas(['GLASS', 'HOUSE'], GOLDH), gpc = P(92 / 16, 0.05, 44); g.drawImage(gpl, Math.round(gpc[0] - gpl.width / 2), Math.round(gpc[1] - gpl.height / 2));
    // v21: the corner gate out to the Practice Grounds (js/interior-grounds.js); text fallback if that room is missing
    var gg2 = wallRect('R', 172, 190, 0, 50), gpl2 = plaqueCanvas(['GROUNDS'], GOLDH), gpc2 = P(181 / 16, 0.05, 47); g.drawImage(gpl2, Math.round(gpc2[0] - gpl2.width / 2), Math.round(gpc2[1] - gpl2.height / 2));
    art.statics.unshift({ id: 'grounds-door', x: gg2.x, y: gg2.y, w: gg2.w, h: gg2.h, stop: true, fn: function (sc) { goRoom(sc, 'practice-grounds', 'A wooden gate in the corner of the courtyard wall. Through the peep-hole: green lawn, a chalk circle, and somebody bowing. The gate is locked for lessons.', gg2.x + gg2.w / 2, gg2.y); } });
    art.statics.unshift({ id: 'garden-door', x: gt.x, y: gt.y, w: gt.w, h: gt.h, stop: true, fn: function (sc) { goRoom(sc, 'greenhouse', 'An iron gate in the far wall, hung with ivy and a single swinging lantern. Beyond it, glass glints: the Glasshouse. The gate is stuck. The kitchen has the oil.', gt.x + gt.w / 2, gt.y); } });
    add({ x: nb.x, y: nb.y, w: nb.w, h: nb.h, texts: ['The courtyard notice-board: a roster of lunch duties, a missing-hat poster ("LAST SEEN LEAVING WITH A GOOSE"), and a hand-drawn map of which benches are the sunny ones.', 'A pinned note: "LOST: ONE TEACUP. IT FLOATED OFF. IF FOUND, PLEASE ASK IT NICELY TO COME BACK."'] });
    // ---- the door and the plaque
    var dA = P(0.05, (DOOR.u + DOOR.w) / 16, 0), dB = P(0.05, DOOR.u / 16, 0), dT = P(0.05, DOOR.u / 16, 55);
    var pl = plaqueCanvas(['STAIRS'], GOLDH), pc = P(0.05, (DOOR.u + DOOR.w / 2) / 16, 47); g.drawImage(pl, Math.round(pc[0] - pl.width / 2), Math.round(pc[1] - pl.height / 2));
    art.statics.unshift({ id: 'stair-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'staircase', 'The door back to the Great Staircase.', (dA[0] + dB[0]) / 2, dT[1]); } });
    // ---- the sparrow's study-table perch (egg zone) and positions for the animated bits
    var sp = P(9.95, 3.1, 21); art.sparrowAt = sp;
    art.eggs['court-sparrow-exams'] = { sx: sp[0] + 6, sy: sp[1] - 18 };
    art.statics.unshift({ id: 'sparrow-spot', x: sp[0] - 11, y: sp[1] - 16, w: 22, h: 20, stop: true, fn: function (sc, s) {
      if (isNight(sc)) { sc.say('The sparrow is tucked in a puffed-up ball on the study table, fast asleep on somebody\'s essay. Nobody has the heart to move it.', s.x + s.w / 2, s.y - 2, 'parch'); return; }
      sc.sparkBurst(s.x + s.w / 2, s.y + 4); sc.findEgg('court-sparrow-exams');
      sc.say('A sparrow is marching across the exam paper, leaving tiny inky footprints. A pencilled note: "ANSWER 4: B (THE SPARROW THINKS). ANSWER 5: SEEDS." It seems to be getting top marks.', s.x + s.w / 2, s.y - 2, 'parch');
    } });
    art.fountainTop = P(FC.x, FC.y, 33); art.basin = P(FC.x, FC.y, 10);
    L.finishKit(K); cfg.art = art; return art;
  }

  // ------------------------------------------------------------------ overlays: the painted sky above the walls (day, dusk, night), the door ajar, a sun-beam
  function overlays(cfg) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function sky(kind, left) {
      var len = (left ? NY : NX) * 16, w = mk(len, WH), g = w.g, night = kind === 'night', dusk = kind === 'dusk', u, v, k, top = WH, base = MERL, f0 = WALLH;
      for (u = 0; u < len; u++) {
        var hill = 6 + Math.round(4 * Math.sin(u * 0.07 + (left ? 1.3 : 0)) + 3 * Math.sin(u * 0.21 + 2));
        for (v = f0; v < top; v++) {
          if (v < MERL && (u % 14) < 9) continue;                     // the merlons stay stone; the gaps between them are sky
          var f = Math.max(0, (v - base) / (top - base)), col = night ? mix('#2a2a62', '#0e0e30', f) : dusk ? mix('#f6b07a', '#5a4a9a', f) : mix('#bfe2fa', '#6aa8e6', f);
          if (v < base + hill - 3) col = night ? '#16204a' : dusk ? '#6a4a7a' : '#8fb2c8';
          else if (v < base + hill) col = night ? '#243a5a' : dusk ? '#8a6a88' : '#7ab07a';
          R(g, u, WH - v, 1, 1, col);
        }
      }
      // distant tower with a cone roof (right wall) / a keep with a flag (left wall)
      function tower(u0, wd, v0, hh, wall, roof) { for (var i = 0; i < wd; i++) for (var j = 0; j < hh; j++) R(g, u0 + i, WH - (v0 + j), 1, 1, night ? mix(wall, '#10102a', 0.45) : dusk ? mix(wall, '#7a4a6a', 0.3) : wall);
        for (j = 0; j < 12; j++) { var rw = Math.round(wd / 2 + 2 - j * (wd / 2 + 2) / 12); for (var i2 = -rw; i2 <= rw; i2++) R(g, u0 + wd / 2 + i2, WH - (v0 + hh + j), 1, 1, night ? mix(roof, '#10102a', 0.45) : dusk ? mix(roof, '#7a4a6a', 0.3) : roof); }
        R(g, u0 + wd / 2, WH - (v0 + hh + 14), 1, 3, '#d8c8b0'); R(g, u0 + wd / 2 + 1, WH - (v0 + hh + 14), 4, 2, night ? '#8a4a4a' : '#c8433f');
        for (var wv = v0 + 6; wv < v0 + hh - 4; wv += 9) R(g, u0 + wd / 2 - 1, WH - wv - 3, 2, 3, night ? '#ffd070' : dusk ? '#f2c44e' : '#4a5a7a'); }
      if (!left) { tower(138, 12, MERL + 1, 30, '#c8bca2', '#9a4a58'); tower(26, 9, MERL + 1, 16, '#b8ac94', '#6a5a9a'); }
      else { tower(78, 11, MERL + 1, 24, '#c0b49a', '#5a7a9a'); }
      // clouds by day and dusk, stars and a moon by night
      if (night) { for (k = 0; k < 34; k++) R(g, Math.floor(hsh(k, left ? 3 : 8) * (len - 2)), WH - (MERL + 18 + Math.floor(hsh(k + 50, left ? 5 : 9) * (WH - MERL - 22))), 1, 1, k % 4 ? '#fff6d8' : '#ffd070'); if (!left) { discF(function (x, y, w2, h2, c) { R(g, x, y, w2, h2, c); }, 112, WH - 98, 6, 'rgba(255,242,192,0.25)'); discF(function (x, y, w2, h2, c) { R(g, x, y, w2, h2, c); }, 112, WH - 98, 4, '#fff2c0'); R(g, 110, WH - 99, 2, 2, '#e8dca8'); } }
      else for (k = 0; k < 3; k++) { var cu = (left ? 20 : 8) + k * (left ? 45 : 58), cv = 84 + (k * 7) % 14, cw = 14 + (k * 5) % 8; R(g, cu, WH - cv, cw, 3, dusk ? 'rgba(255,200,170,0.85)' : 'rgba(255,255,255,0.9)'); R(g, cu + 3, WH - cv - 2, cw - 6, 2, dusk ? 'rgba(255,214,184,0.85)' : 'rgba(255,255,255,0.9)'); R(g, cu + 2, WH - cv + 3, cw - 4, 1, dusk ? 'rgba(200,140,140,0.6)' : 'rgba(200,215,240,0.7)'); }
      if (dusk) discF(function (x, y, w2, h2, c) { R(g, x, y, w2, h2, c); }, left ? 60 : 168, WH - (MERL + 8), 6, '#ffd070');
      var Lc = mk(G.RW, G.RH); shearInto(Lc, w.c, left); return Lc;
    }
    ['day', 'dusk', 'night'].forEach(function (kd) { var A = sky(kd, false), B = sky(kd, true), Z = mk(G.RW, G.RH); Z.g.drawImage(A.c, 0, 0); Z.g.drawImage(B.c, 0, 0); out[kd] = Z.c; });
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = DOOR.u, ow = DOOR.w;                // the door ajar: a glimpse of the torchlit stair
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#4a3a4a'); R(dw.g, hu + 4, WH - 40, ow - 8, 38, '#8a7a8a'); R(dw.g, hu + 7, WH - 34, ow - 14, 30, '#f2c44e'); R(dw.g, hu + 9, WH - 28, 4, 4, '#fff0b0');
    R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + ow - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, ow, 2, '#4a2c1c');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH);
    poly(S2.g, [P(4.5, 0, 40), P(6.8, 0, 40), P(9.4, 5.4, 0), P(5.8, 5.6, 0)], 'rgba(255,240,180,0.20)');
    out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people: five students by day (not in the rain), two cake-smuggling students at night
  function lk(key, skin, hair, dress, shawl, o) {
    o = o || {};
    return L.prep({ key: key, skin: skin, hair: hair, dress: dress, shawl: shawl, apron: o.apron || null, shoe: 0x3a2a30, hat: o.hat || dress, kerchief: !!o.kerchief, short: o.short != null ? o.short : !o.kerchief, glasses: !!o.glasses, pin: 0xf2c44e, sprig: o.sprig || 0x9a7ac8, eye: 0x2b1c30 });
  }
  function inDay(t, from, to) { return t >= from && t < to && !wetNow(); }
  function wetNow() { try { var s = GW.Weather && GW.Weather.state && GW.Weather.state(); return !!(s && ((s.rain || 0) > 0.35 || /rain|storm|snow|sleet/i.test(String(s.kind || '')))); } catch (e) { return false; } }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function cloneSpots(src, acts) { var o = {}, k; for (k in src) { o[k] = { x: src[k].x, y: src[k].y, face: src[k].face, anim: src[k].anim, z: src[k].z, wait: src[k].wait, act: acts[k] }; } return o; }
  function cloneEdges(src) { var o = {}, k; for (k in src) o[k] = src[k].slice(); return o; }
  var CY = {
    door: { x: 0.7, y: 7.25, face: 'left' }, entry: { x: 1.9, y: 7.05 }, hub: { x: 3.4, y: 5.4 },
    bench0: { x: 3.0, y: 0.82, face: 'down', anim: 'sit', z: 9, wait: [9000, 14000] }, bench1: { x: 3.85, y: 0.82, face: 'down', anim: 'sit', z: 9, wait: [9000, 14000] },
    bench2: { x: 0.85, y: 2.0, face: 'right', anim: 'sit', z: 9, wait: [9000, 14000] }, bench3: { x: 0.85, y: 2.9, face: 'right', anim: 'sit', z: 9, wait: [9000, 14000] },
    study0: { x: 9.0, y: 2.98, face: 'down', anim: 'sit', z: 9, wait: [10000, 15000] }, study1: { x: 9.0, y: 4.62, face: 'up', anim: 'sit', z: 9, wait: [10000, 15000] }, study2: { x: 9.75, y: 2.98, face: 'down', anim: 'sit', z: 9, wait: [10000, 15000] },
    picnic0: { x: 2.55, y: 6.55, face: 'right', anim: 'sit', z: 2, wait: [9000, 14000] }, picnic1: { x: 4.2, y: 6.55, face: 'left', anim: 'sit', z: 2, wait: [9000, 14000] },
    rimW: { x: 4.2, y: 4.5, face: 'right', anim: 'reach', wait: [3800, 5600] }, rimS: { x: 6.0, y: 6.4, face: 'up', anim: 'idle', wait: [4500, 7000] }, rimE: { x: 7.9, y: 4.5, face: 'left', anim: 'reach', wait: [3800, 5600] },
    lawn: { x: 9.6, y: 6.5, face: 'down', anim: 'juggle', wait: [6000, 9000] }, plant: { x: 1.55, y: 4.8, face: 'left', anim: 'reach', wait: [3800, 5200] },
    gate: { x: 5.8, y: 2.0, face: 'up', anim: 'idle', wait: [4500, 7000] }, board: { x: 1.3, y: 6.15, face: 'left', anim: 'read', wait: [4500, 7000] }
  };
  var CY_EDGES = { door: ['entry'], entry: ['door', 'hub'], hub: ['entry', 'rimW', 'rimS', 'picnic0', 'picnic1', 'lawn', 'bench0'] };
  var PEOPLE = [
    { name: 'Pip Larkwater', role: 'First-year student', look: lk('cy-pip', 0xf2ceac, 0xc8793a, 0x3f7a8a, 0xd8c898, { short: true }), mode: 'day', from: 0.29, to: 0.71, home: 'picnic0', mine: 'picnic0',
      acts: { picnic0: 'Eating a fourth sandwich', picnic1: 'Sharing lunch', rimW: 'Tossing a coin in', rimS: 'Watching the fountain', rimE: 'Tossing a coin in', lawn: 'Practising juggling', plant: 'Sniffing the flowers', gate: 'Peering at the gate', board: 'Reading the notices', bench0: 'On the wall bench', bench1: 'On the wall bench', bench2: 'On the bench', bench3: 'On the bench', study2: 'Revising', hub: 'Strolling' },
      lines: { picnic0: ['Four sandwiches. The sparrow has had none and filed a formal complaint.', 'I packed lunch for two. I regret nothing and also I am full.'], picnic1: ['Sharing is caring. Also I have too many pickles.'], rimW: ['I wished for no homework. The fountain said "ha".'], rimE: ['One coin, one wish. I am wishing for a second coin.'], rimS: ['The water is saying something. I think it is "WALK".'], lawn: ['Three apples. Three! Okay, two. Mind your head.'], plant: ['The daisy is looking at me again.'], gate: ['Out of bounds. Which makes it interesting. Which is why it is out of bounds.'], board: ['"Missing hat last seen leaving with a goose". Ha.'], bench0: ['The sun is just right. Do not wake me.'], bench2: ['I am not hiding. I am sitting very quietly.'], study2: ['Chapter nine. Chapter nine is a lie.'], hub: ['Lunch, lunch, lunch.'],
        arrive: ['Lunch time! The sun is out. Mostly. Hello!'], click: ['The courtyard is the best bit of the academy. No walls. Well. Some walls.', 'Mind the sparrow. He has opinions about sandwiches.'], leave: ['Back inside! The bell rings in nine minutes and the staircase is long.'] } },
    { name: 'Calla Briar', role: 'Second-year student', look: lk('cy-calla', 0xe8c4a0, 0x3a2418, 0x7a4a8a, 0xd8c898, { kerchief: true }), mode: 'day', from: 0.30, to: 0.70, home: 'picnic1', mine: 'picnic1',
      acts: { picnic1: 'Pouring tea from a flask', picnic0: 'Sharing lunch', rimW: 'Tossing a coin in', rimS: 'Watching the fountain', rimE: 'Tossing a coin in', lawn: 'Watching the juggler', plant: 'Watering the flowers', gate: 'Peering at the gate', board: 'Reading the notices', bench0: 'On the wall bench', bench1: 'On the wall bench', bench2: 'On the bench', bench3: 'On the bench', study2: 'Revising', hub: 'Strolling' },
      lines: { picnic1: ['Tea. Hot. Sweet. It has not yet been stolen by the sparrow.', 'I made a flask for two and I am on my second cup. Slightly rude, slightly necessary.'], picnic0: ['Pip, you have crumbs on your ear.'], rimW: ['I always toss a coin here. The fountain has paid for my whole education, apparently.'], rimS: ['Is the fountain getting louder? Or is it muttering?'], rimE: ['Heads: a good term. Tails: an exam.'], lawn: ['Rafe, if one of those lands on my tea I will say a word.'], plant: ['Watering. Gently. The daisy is supervising.'], gate: ['The lantern flickers when I look at it. It is shy.'], board: ['A poster for lost teacups. Again.'], bench0: ['Sun on the wall. Stone is warm. Bliss.'], study2: ['If I draw a diagram I understand it. If I look at the page I do not.'], hub: ['A lap. For my legs.'],
        arrive: ['Good afternoon, the courtyard! Tea first, then thoughts.'], click: ['Sit down, have a biscuit, and do not mention the exams.', 'The sparrow is called Professor Crumb. He answers to it. Sometimes.'], leave: ['Right. Bell. Back to the great stair of doom.'] } },
    { name: 'Tilda Ashdown', role: 'Third-year student', look: lk('cy-wren', 0xdcae86, 0x1c1018, 0x2f5a8a, 0xd8c898, { glasses: true }), mode: 'day', from: 0.28, to: 0.72, home: 'study0', mine: 'study0',
      acts: { study0: 'Revising for the exam', study1: 'Revising', study2: 'Revising', picnic0: 'Visiting the picnic', picnic1: 'Visiting the picnic', rimW: 'Pacing by the fountain', rimS: 'Pacing by the fountain', rimE: 'Pacing by the fountain', lawn: 'Watching the juggler', plant: 'Sniffing the flowers', gate: 'Peering at the gate', board: 'Reading the notices', bench0: 'On the wall bench', bench1: 'On the wall bench', bench2: 'On the bench', bench3: 'On the bench', hub: 'Pacing' },
      lines: { study0: ['Chapter eleven. I can recite the margin notes. I cannot recite the chapter.', 'The sparrow just walked across my essay. His footprints are better than my paragraph.'], study1: ['Two books, one mug, no hope.'], study2: ['I will revise in the sun. The sun will do half of it.'], picnic0: ['Is that a pickle? Is that my pickle?'], picnic1: ['I came to borrow a biscuit. I will return it. By osmosis.'], rimW: ['I am pacing. Pacing is learning. Pacing is also not learning.'], rimS: ['I asked the fountain for the answer to question four. It said "walk".'], rimE: ['The wishes sink. The revision does not.'], lawn: ['Rafe is juggling my revision notes. That is — oh. That is rude.'], plant: ['I like the smell. It reminds me of the days before exams.'], gate: ['That gate leads out. Exams do not.'], board: ['Revision timetable. Nine hours of "nothing, hopefully".'], bench0: ['A quiet bench. I read one line. The line was "quiet".'], hub: ['I walk, I think, I forget. Repeat.'],
        arrive: ['Exams next week. I have a plan. The plan is the courtyard.'], click: ['Revision tip: stare at one page until it blinks first.', 'The study table is the best table. The sparrow agrees, and he has a degree.'], leave: ['Right. Bell. More revision. In the dark. Joy.'] } },
    { name: 'Odo Fenwick', role: 'Second-year student', look: lk('cy-odo', 0xf9d8b6, 0x7a3e22, 0xa8433f, 0xd8c898, {}), mode: 'day', from: 0.31, to: 0.69, home: 'study1', mine: 'study1',
      acts: { study1: 'Copying out notes', study0: 'Revising', study2: 'Revising', picnic0: 'Visiting the picnic', picnic1: 'Visiting the picnic', rimW: 'Tossing a coin in', rimS: 'Watching the fountain', rimE: 'Tossing a coin in', lawn: 'Watching the juggler', plant: 'Sniffing the flowers', gate: 'Peering at the gate', board: 'Reading the notices', bench0: 'On the wall bench', bench1: 'On the wall bench', bench2: 'On the bench', bench3: 'On the bench', hub: 'Strolling' },
      lines: { study1: ['I am copying my notes. Then I will copy the copy. This is how knowledge is made.', 'My mug has a lid and a tiny label: "ODO\'S. NOT TEA. DO NOT ASK."'], study0: ['Tilda, you are on page two hundred. We are only on forty.'], picnic0: ['Pip, is that a pickle? You are the pickle queen.'], picnic1: ['Calla, spare tea?'], rimW: ['I tossed a coin. It was a button. That is fine too.'], rimS: ['I will not be intimidated by water.'], rimE: ['The fountain has seen worse than my homework.'], lawn: ['Rafe is wonderful. Nobody should drop an apple.'], plant: ['I am looking at the flowers instead of at my notes. It is a lesson in focus.'], gate: ['Do you think the guard has his helmet back yet?'], board: ['Somebody has written "ALSO WE ARE OUT OF PICKLES" on the roster. That seems fair.'], bench0: ['One quick nap on the bench. Wake me before the bell. No, wake me after.'], hub: ['Just a stroll.'],
        arrive: ['Notes! Mug! Pencil! Sunshine! All here.'], click: ['I do my best revision in the sun. By "best" I mean "most pleasant".', 'The fountain is on our side. Mostly. Sometimes it mutters.'], leave: ['Bell! Books! Mug! Pencil! Dignity! Mostly dignity.'] } },
    { name: 'Rafe Dunmore', role: 'Third-year student', look: lk('cy-rafe', 0xe8c4a0, 0x4a3018, 0x4e6394, 0xd8c898, { short: true }), mode: 'day', from: 0.32, to: 0.68, home: 'lawn', mine: 'lawn',
      acts: { lawn: 'Practising juggling', picnic0: 'Visiting the picnic', picnic1: 'Visiting the picnic', rimW: 'Tossing a coin in', rimS: 'Watching the fountain', rimE: 'Tossing a coin in', plant: 'Sniffing the flowers', gate: 'Peering at the gate', board: 'Reading the notices', bench0: 'On the wall bench', bench1: 'On the wall bench', bench2: 'On the bench', bench3: 'On the bench', study2: 'Borrowing a pencil', hub: 'Strolling' },
      lines: { lawn: ['Three apples, one pear, one fear.', 'The trick is not to look at the apple. The apple knows when you look.', 'Four now. Five soon. Sixteen at the exam. Probably.'], picnic0: ['I smell sandwiches. I do not smell apples. Confusing.'], picnic1: ['Calla, I owe you a tea. And an apple.'], rimW: ['I wished for a fifth apple. The fountain gave me a stern look.'], rimS: ['I have been told the fountain is judging my footwork.'], rimE: ['Nice splash. Not a coin, but nice.'], plant: ['Do not tell the flowers about the apple that landed on them. They are fine now.'], gate: ['Someone should oil that hinge. Someone, not me.'], board: ['I would like to apply for "chief juggler". Where do I sign?'], bench0: ['A quick sit between throws. For safety.'], study2: ['Borrowing a pencil from the study table. It is about to be returned. Maybe.'], hub: ['Juggling in motion. Very difficult. Very silly.'],
        arrive: ['Afternoon! Apples ready! Watch your hats!'], click: ['I am learning to juggle for the end-of-term show. I am also learning not to drop things on teachers.', 'The apples are named. The red one is called Gerald.'], leave: ['Bell! Apples in the bag! Gerald, do not roll off!'] } },
    { name: 'Nell Pennywhistle', role: 'Student, up late', look: lk('cy-nell', 0xf2ceac, 0x2a2018, 0x5a3a7a, 0xd8c898, { kerchief: true }), mode: 'night', home: 'rimS', mine: null,
      acts: { rimS: 'Sharing a stolen cake', rimW: 'Tiptoeing', rimE: 'Tiptoeing', bench0: 'Hiding with the cake', bench1: 'Hiding with the cake', bench2: 'Hiding with the cake', bench3: 'Hiding with the cake', gate: 'Looking at the moon', hub: 'Tiptoeing', plant: 'Looking at the flowers' },
      lines: { rimS: ['Shh. Cake. Kitchen. Do not ask where I found it.', 'It is a very good cake. It is also very much not ours.'], rimW: ['Tiptoe, tiptoe, tiptoe. We are ninja.'], rimE: ['Mind the gravel. It tells on you.'], bench0: ['Under the moon, behind the bench, with the cake. Peak adventure.'], bench2: ['If the guard finds us, we are looking at the stars. Scientifically.'], gate: ['It is a very good moon. We are not breaking any rules. We are only meeting it.'], plant: ['The flowers have closed up. Sensible flowers.'], hub: ['Tiptoe.'],
        arrive: ['Shh. The cake has arrived. Do not mention the kitchen.'], click: ['Shh! We are not here. This is a very quiet cake.', 'If anyone asks, we are star-gazing. That is not a lie. We are gazing at stars. We are also gazing at cake.'], leave: ['Back to bed! Before the bell! Before the guard! Before the cake gets eaten!'] } },
    { name: 'Brann Oakes', role: 'Student, up late', look: lk('cy-brann', 0xdcae86, 0x3a2418, 0x3f7a3a, 0xd8c898, { short: true }), mode: 'night', home: 'bench0', mine: null,
      acts: { bench0: 'Hiding with the cake', bench1: 'Hiding with the cake', bench2: 'Hiding with the cake', bench3: 'Hiding with the cake', rimS: 'Sharing a stolen cake', rimW: 'Tiptoeing', rimE: 'Tiptoeing', gate: 'Looking at the moon', hub: 'Tiptoeing', plant: 'Looking at the flowers' },
      lines: { bench0: ['If it is dark enough, the guard cannot see the icing on my face. I have checked.', 'This cake has candles. I am not lighting them. I am just thinking about it.'], bench1: ['Shh. Nobody is here. Nobody is eating cake.'], bench2: ['The wall is cold. The cake is warm. Life is balanced.'], rimS: ['Nell, you have cake on your nose.'], rimW: ['Moonlit fountain. Very romantic. Very cakey.'], rimE: ['I can hear someone coming. It is the fountain. It is always the fountain.'], gate: ['That is a big moon. It is judging our cake.'], plant: ['The flowers are asleep. I am being very quiet around them.'], hub: ['Tiptoe.'],
        arrive: ['Right. Cake. Plates. Silence. Go.'], click: ['Shh! This is a secret midnight cake. There are no secrets about secret midnight cakes.', 'It is for charity. The charity is us.'], leave: ['Time to go! Before the bell! Before the guard! Before the sparrow wakes up!'] } }
  ];
  function personFor(spec, SP, EDG, mineList) {
    var spots = cloneSpots(SP, spec.acts), edges = cloneEdges(EDG);
    var pool0 = Object.keys(spots).filter(function (k) { return ['door', 'entry'].indexOf(k) < 0 && !/^g\d/.test(k) && !/~$/.test(k) && (mineList.indexOf(k) < 0 || k === spec.mine); });
    return {
      name: spec.name, role: spec.role, look: spec.look, leaveAct: spec.mode === 'night' ? 'Sneaking back to bed' : 'Heading back to lessons', awayAct: spec.mode === 'night' ? 'In bed (the courtyard is empty at night)' : 'In lessons (not in the courtyard)',
      present: function (t) { var lag = spec.mode === 'night' ? 0.012 * Math.max(0, PEOPLE.indexOf(spec) - PEOPLE.filter(function (q) { return q.mode !== 'night'; }).length) : 0; return spec.mode === 'night' ? (L.nightOf(t).night > 0.8 && L.nightOf((t - lag + 1) % 1).night > 0.8) : inDay(t, spec.from, spec.to); },   // v21.1: the night pair arrive a moment apart, not on top of each other
      start: function () { return spec.home; },
      spots: spots, edges: edges,
      next: function (at) {
        if (spec.mine && at !== spec.mine && Math.random() < 0.55) return spec.mine;
        var pool = pool0.filter(function (s) { return s !== at && (spec.mode === 'day' || !/^(study)/.test(s)); }); return pick(pool);
      },
      lines: spec.lines
    };
  }

  // ------------------------------------------------------------------ walking (the v16 A* grid, with this yard's furniture)
  var WALK_BLOCKS = [BLOCKS.fountain, BLOCKS.benchA, BLOCKS.benchB, BLOCKS.study, BLOCKS.hedge1, BLOCKS.hedge2, BLOCKS.planter, BLOCKS.stool,
    { x0: 3.1, y0: 6.35, x1: 3.6, y1: 6.75 }, { x0: 11.15, y0: 8.15, x1: 11.45, y1: 8.45 }];
  var WALK_SEATS = { bench0: [3.0, 1.55], bench1: [3.85, 1.55], bench2: [1.7, 2.0], bench3: [1.7, 2.9], study0: [9.0, 2.2], study1: [9.0, 5.5], study2: [9.75, 2.2] };
  // ------------------------------------------------------------------ v16 fix: walking that goes around the furniture and around each other
  // A fine grid of floor waypoints (0.25 cells) avoiding every furniture footprint, with the named spots hooked on (seats only from
  // their aisle side). Each fresh walk is re-planned here with A* and pulled straight where the floor is clear; destinations are
  // reserved so two people never head for the same spot, and a walker gives way (waits, then steps around) when someone is in the way.
  var WSTEP = 0.25, WRAD = 0.24, WALK = {};
  function wFree(W, x, y, m) {
    if (x < 0.3 || y < 0.3 || x > GEOM.nx - 0.3 || y > GEOM.ny - 0.3) return false;
    for (var i = 0; i < W.blocks.length; i++) { var b = W.blocks[i]; if (x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m) return false; }
    return true;
  }
  function wSeg(W, ax, ay, bx, by, skipA, skipB, obs) {     // is the straight line clear of furniture (and of standing people in obs)?
    var d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 0.07));
    for (var i = 0; i <= n; i++) {
      var f = i / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
      if ((skipA && d * f < skipA) || (skipB && d * (1 - f) < skipB)) continue;
      if (!wFree(W, x, y, WRAD)) return false;
      if (obs) for (var k = 0; k < obs.length; k++) if (Math.hypot(obs[k].x - x, obs[k].y - y) < 0.62) return false;
    }
    return true;
  }
  function makeWalk(short, SP, EDG) {
    var W = { blocks: WALK_BLOCKS, seats: WALK_SEATS, spots: {}, edges: {}, named: {} }, k, i, j;
    for (k in SP) { W.spots[k] = SP[k]; W.named[k] = 1; W.edges[k] = []; }
    function link(a, b) { if (W.edges[a].indexOf(b) < 0) W.edges[a].push(b); if (W.edges[b].indexOf(a) < 0) W.edges[b].push(a); }
    var NX = Math.round(GEOM.nx / WSTEP), NY = Math.round(GEOM.ny / WSTEP), grid = [];
    for (i = 1; i < NX; i++) for (j = 1; j < NY; j++) { var gx = i * WSTEP, gy = j * WSTEP; if (!wFree(W, gx, gy, WRAD)) continue; var nm = 'g' + i + '_' + j; W.spots[nm] = { x: gx, y: gy }; W.edges[nm] = []; grid.push(nm); }
    grid.forEach(function (nm) {
      var p = W.spots[nm], ii = Math.round(p.x / WSTEP), jj = Math.round(p.y / WSTEP);
      [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(function (o) { var m = 'g' + (ii + o[0]) + '_' + (jj + o[1]), q = W.spots[m]; if (q && wSeg(W, p.x, p.y, q.x, q.y)) link(nm, m); });
    });
    function hook(name, x, y, skip) {      // connect a point to nearby grid nodes it can see
      var best = grid.map(function (g) { var q = W.spots[g]; return { g: g, d: Math.hypot(q.x - x, q.y - y) }; }).filter(function (o) { return o.d < 0.75; }).sort(function (a, b) { return a.d - b.d; });
      var n = 0; best.forEach(function (o) { if (n >= 6) return; var q = W.spots[o.g]; if (wSeg(W, x, y, q.x, q.y, skip, 0)) { link(name, o.g); n++; } });
      return n;
    }
    for (k in SP) {
      var s = SP[k], seat = W.seats[k];
      if (seat) { var an = k + '~'; W.spots[an] = { x: seat[0], y: seat[1] }; W.edges[an] = []; link(k, an); hook(an, seat[0], seat[1], 0); }
      else if (!hook(k, s.x, s.y, 0.2)) (EDG[k] || []).forEach(function (m) { link(k, m); });   // (never needed in these rooms; the old graph is the fallback)
    }
    return W;
  }
  function wPos(W, n) { return W.spots[n]; }
  function wPlan(W, from, to, obs) {        // A* over the grid, then string-pulled; obs are standing people to keep clear of
    if (from === to) return [];
    var goal = wPos(W, to), start = wPos(W, from); if (!goal || !start) return null;
    var open = [from], g = {}, f = {}, came = {}, closed = {}; g[from] = 0; f[from] = Math.hypot(goal.x - start.x, goal.y - start.y);
    function near(n) { if (!obs || n === to || n === from) return false; var q = wPos(W, n); if (Math.hypot(q.x - start.x, q.y - start.y) < 0.4) return false; for (var i = 0; i < obs.length; i++) if (Math.hypot(obs[i].x - q.x, obs[i].y - q.y) < 0.62) return true; return false; }
    var guard = 0;
    while (open.length && guard++ < 6000) {
      var bi = 0; for (var i = 1; i < open.length; i++) if (f[open[i]] < f[open[bi]]) bi = i;
      var cur = open.splice(bi, 1)[0]; if (cur === to) break; closed[cur] = 1;
      var cp = wPos(W, cur);
      (W.edges[cur] || []).forEach(function (m) {
        if (closed[m]) return; if (W.named[m] && m !== to && !W.seats[m] && m !== from) { /* named spots may be passed through */ }
        if (W.seats[m] && m !== to) return;                       // never walk through someone's seat
        if (near(m)) return;
        var q = wPos(W, m), ng = g[cur] + Math.hypot(q.x - cp.x, q.y - cp.y);
        if (g[m] == null || ng < g[m]) { g[m] = ng; f[m] = ng + Math.hypot(goal.x - q.x, goal.y - q.y); came[m] = cur; if (open.indexOf(m) < 0) open.push(m); }
      });
    }
    if (g[to] == null) return null;
    var path = [to]; while (path[0] !== from) path.unshift(came[path[0]]);
    // string-pull: skip waypoints while the straight line stays clear (never across a seat's own approach)
    var out = [], a = 0;
    while (a < path.length - 1) {
      var b = path.length - 1;
      for (; b > a + 1; b--) {
        var pa = wPos(W, path[a]), pb = wPos(W, path[b]);
        if (W.seats[path[b]] || W.seats[path[a]]) continue;
        if (wSeg(W, pa.x, pa.y, pb.x, pb.y, W.named[path[a]] ? 0.2 : 0, W.named[path[b]] ? 0.2 : 0, obs)) break;
      }
      out.push(path[b]); a = b;
    }
    return out;
  }
  function wRe(W, v, to, obs) {          // plan from where we really stand (not from the last node we passed), so a held walker never cuts across furniture
    var cur = W.spots[v.at];
    if (!cur || W.seats[v.at] || Math.hypot(v.x - cur.x, v.y - cur.y) < 0.15) return wPlan(W, v.at, to, obs);
    var bn = null, bd = 9; for (var gk in W.spots) { if (!/^g/.test(gk)) continue; var gq = W.spots[gk], gd = Math.hypot(gq.x - v.x, gq.y - v.y); if (gd < bd && gd < 1.0 && wSeg(W, v.x, v.y, gq.x, gq.y)) { bd = gd; bn = gk; } }
    if (!bn) return wPlan(W, v.at, to, obs);
    var p2 = wPlan(W, bn, to, obs); if (p2 == null) return null; return [bn].concat(p2);
  }
  function wVisible(u) { return !u.away && u.alpha > 0.3; }
  function wStill(u) { return !u.path.length || !!u._held; }
  function wBlocker(sc, v, path) {
    var n = wPos(v.pd, path[0]); if (!n) return null;
    var dx = n.x - v.x, dy = n.y - v.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, la = Math.min(0.45, d + 0.2), ax = v.x + ux * la, ay = v.y + uy * la, hit = null;
    sc.people.forEach(function (u, k) {
      if (u === v || !wVisible(u) || hit) return;
      var rx = u.x - v.x, ry = u.y - v.y, dist = Math.hypot(rx, ry);
      if (dist > 1.1 || rx * ux + ry * uy <= 0.02) return;                 // only someone ahead of us matters
      if (Math.hypot(u.x - ax, u.y - ay) < 0.62 || dist < 0.6) hit = { u: u, k: k };
    });
    return hit;
  }
  function wObs(sc, v) { var o = []; sc.people.forEach(function (u) { if (u !== v && wVisible(u) && wStill(u)) o.push({ x: u.x, y: u.y }); }); return o; }
  function wAnim(sc, v, a) { if (sc.setAnim) sc.setAnim(v, a); else v.anim = a; }
  function wGo(v, path) { v.path = path; v._mine = path; v._held = null; v._blk = null; v._holdT = 0; v.wait = 0; }
  function wSide(W, sc, v, b) {           // a short step out of the way: the free grid node near us that is furthest from whoever blocks us
    var best = null, bd = 0;
    for (var k in W.spots) { if (!/^g/.test(k)) continue; var q = W.spots[k], d0 = Math.hypot(q.x - v.x, q.y - v.y); if (d0 > 0.62 || d0 < 0.2) continue;
      if (!wSeg(W, v.x, v.y, q.x, q.y, 0, 0, null)) continue;
      var clear = sc.people.every(function (u) { return u === v || !wVisible(u) || Math.hypot(u.x - q.x, u.y - q.y) > 0.62; }); if (!clear) continue;
      var d = Math.hypot(q.x - b.x, q.y - b.y); if (d > bd) { bd = d; best = k; } }
    return best;
  }
  function walkTick(sc, W, dt, t) {
    if (!sc.people) return;
    sc.people.forEach(function (v, idx) {
      if (v.away) { v._held = null; v._target = null; return; }
      // v21.1: a door queue. Someone arriving waits, unseen, behind the door while anyone else is standing in the doorway (no popping in on top of them)
      if (v.arriving && v.at === 'door' && v.alpha < 0.5) {
        var dS = v.pd.spots.door, busy = sc.people.some(function (u, ui) { if (u === v || u.away || !(u.alpha > 0.05 || (u.arriving && u.at === 'door' && ui < idx))) return false; var dd = Math.hypot(u.x - dS.x, u.y - dS.y); return dd < 0.9 || ((u.leaving || (u.arriving && u.alpha < 0.95)) && dd < 1.8); });
        if (busy) { v.alpha = 0; v.x = dS.x; v.y = dS.y; v.z = dS.z || 0; return; }
      }
      // 0) safety net: nobody ever stands inside furniture (seats excepted) - ease them out to the nearest edge
      if (wVisible(v) && !SEATRE.test(v.at || '') && !SEATRE.test((v.path && v.path[0]) || '')) {
        for (var bi0 = 0; bi0 < W.blocks.length; bi0++) { var bb = W.blocks[bi0];
          if (v.x > bb.x0 - 0.02 && v.x < bb.x1 + 0.02 && v.y > bb.y0 - 0.02 && v.y < bb.y1 + 0.02) {
            var dl = v.x - bb.x0, dr = bb.x1 - v.x, du = v.y - bb.y0, dd = bb.y1 - v.y, m0 = Math.min(dl, dr, du, dd);
            var st = Math.min(0.06, m0 + 0.04);
            if (m0 === dl) v.x -= st; else if (m0 === dr) v.x += st; else if (m0 === du) v.y -= st; else v.y += st;
          } }
      }
      // 0b) personal space: if two people drift closer than ~0.5 cells, ease the walker away from the other (only onto free floor)
      if (wVisible(v) && v.alpha > 0.95) sc.people.forEach(function (u) {
        if (u === v || !wVisible(u) || u.alpha < 0.95) return;
        var ddx = v.x - u.x, ddy = v.y - u.y, dd0 = Math.hypot(ddx, ddy);
        if (dd0 >= 0.5 || (wStill(v) && !wStill(u))) return;
        if (dd0 < 0.001) { ddx = 1; ddy = 0; dd0 = 1; }
        var push = Math.min(0.05, 0.52 - dd0) * (wStill(u) || !wStill(v) ? 1 : 0.5); if (!wStill(v)) push = Math.min(push, 0.018);   // v21.1: a walker is nudged less than a step, so nobody moonwalks
        var nx = v.x + ddx / dd0 * push, ny = v.y + ddy / dd0 * push;
        if (wFree(W, nx, ny, 0.05) || !wFree(W, v.x, v.y, 0.05)) { v.x = nx; v.y = ny; }
      });
      // 1) a fresh walk from the framework: reserve the destination and re-plan it around furniture and standing people
      if (v.path.length && v.path !== v._mine) {
        v._held = null; v._holdT = 0; v._blk = null;
        var to = v.path[v.path.length - 1], tries = 0;
        var taken = function (n) {
          if (n === 'door' || !W.named[n]) return false; var q = W.spots[n];
          if (GW.Interior._doors && GW.Interior._doors.spot(sc.art, v.pd, n) && !v.leaving) return true;      // v17: never stop where you would hide the door
          return sc.people.some(function (u) { return u !== v && !u.away && ((u._target || u.at) === n || (wVisible(u) && Math.hypot(u.x - q.x, u.y - q.y) < 0.6)); });
        };
        while (taken(to) && tries++ < 6 && !v.leaving) { var alt = v.pd.next(v.at, t); if (alt && alt !== v.at) to = alt; }
        if (taken(to) && !v.leaving) { v.path = []; v._mine = null; v._target = v.at; v.wait = 1200 + Math.random() * 1500; wAnim(sc, v, (v.pd.spots[v.at] || {}).anim || 'idle'); return; }
        var plan = wPlan(W, v.at, to, wObs(sc, v)) || wPlan(W, v.at, to, null);
        var cur = W.spots[v.at], f0 = plan && plan.length ? W.spots[plan[0]] : null;
        if (cur && f0 && !W.seats[v.at] && Math.hypot(v.x - cur.x, v.y - cur.y) > 0.12 && !wSeg(W, v.x, v.y, f0.x, f0.y)) {   // we stopped between waypoints and the way on cuts furniture: rejoin the grid from where we really stand
          var bn = null, bd = 9; for (var gk in W.spots) { if (!/^g/.test(gk)) continue; var gq = W.spots[gk], gd = Math.hypot(gq.x - v.x, gq.y - v.y); if (gd < bd && gd < 1.0 && wSeg(W, v.x, v.y, gq.x, gq.y)) { bd = gd; bn = gk; } }
          if (bn) { var p2 = wPlan(W, bn, to, wObs(sc, v)) || wPlan(W, bn, to, null) || []; plan = [bn].concat(p2); }
        }
        if (plan && plan.length) v.path = plan;
        v._mine = v.path; v._target = to;
      }
      // 2) give way: someone is in front of us
      var path = v._held || v.path;
      if (!path.length || v.alpha < 0.95 || v.fading) return;
      if (v._ghostT > 0) { v._ghostT -= dt; return; }
      var b = wBlocker(sc, v, path);
      if (!v._held) {
        if (!b) return;
        if (!wStill(b.u) && b.k > idx) return;                         // they are walking and give way to us
        v._held = v.path; v.path = []; v._mine = null; v._holdT = 0; v._blk = b.u; v.wait = 1e9; wAnim(sc, v, 'idle'); return;
      }
      v._holdT += dt; v._blk = b ? b.u : null;
      if (!b) { wGo(v, v._held); return; }
      var tgt = v._target || path[path.length - 1], still = wStill(b.u) || v._holdT > 2500, mutual = b.u._held && b.u._blk === v;
      if (mutual && idx < b.k && v._holdT < 2500) return;               // the other one steps aside
      if (still && v._holdT > 350) {
        var tq = W.spots[tgt], atTarget = tq && Math.hypot(b.u.x - tq.x, b.u.y - tq.y) < 0.6;
        if (!atTarget) { var rp = wRe(W, v, tgt, wObs(sc, v)); if (rp && rp.length) { var keep = v.path; v.path = rp; var nb = wBlocker(sc, v, rp); v.path = keep; if (!nb) { wGo(v, rp); return; } } }
        if (mutual || v._holdT > 1400) {
          var side = wSide(W, sc, v, b.u);
          if (side) { var back = wPlan(W, side, tgt, null) || []; wGo(v, [side].concat(back)); v._ghostT = 0; return; }
        }
      }
      if (v._holdT > 6000) {
        if (v.leaving) { wGo(v, v._held); v._ghostT = 1200; }                              // the door: let them out
        else { v.path = []; v._held = null; v._mine = null; v._blk = null; v._target = v.at; v.wait = 600; wAnim(sc, v, 'idle'); }   // give up this errand, pick another
      }
    });
  }  function addPieces(sc, art, T0) {     // v16: furniture with its own depth, so a person behind a desk or a bale is drawn behind it
    var A = sc.A, cr = L.crisp, imgs = {};
    sc.boxes = Object.keys(art.pieces || {}).map(function (k) {
      cr(sc, T0 + 'pc-' + k, art.pieces[k]); var bx = art.boxes[k];
      var im = imgs[k] = A(sc.add.image(0, 0, T0 + 'pc-' + k).setOrigin(0, 0).setDepth(100 + (bx.dep[0] + bx.dep[1]) * 10));
      return { x0: bx.b[0], y0: bx.b[1], x1: bx.b[2], y1: bx.b[3], img: im };
    });
    smartDepth(sc, art);   // v21.1
    return imgs;
  }

  // v21.1: a person's depth is set only by the furniture their sprite actually overlaps on screen. The framework's rule takes every piece
  // in turn, so a long hedge (or a bench, or a post) far away could lift a walker over a hedge right in front of them, or sink them behind
  // one they had already passed. Where two overlapping pieces disagree, the side that hides fewer of the person's pixels wins.
  function smartDepth(sc, art) {
    var proto = Object.getPrototypeOf(sc), base = proto && proto.depthAt, P0 = L.P;
    var M = (sc.boxes || []).map(function (bx) {
      var key = Object.keys(art.pieces || {}).filter(function (k) { return art.boxes[k] && art.boxes[k].b[0] === bx.x0 && art.boxes[k].b[1] === bx.y0 && art.boxes[k].b[2] === bx.x1 && art.boxes[k].b[3] === bx.y1; })[0];
      var pc = key != null ? art.pieces[key] : null, cv = pc && (pc.c || pc), m = null;
      if (cv && cv.getContext) { m = pc._mask; if (!m) { try { m = pc._mask = { w: cv.width, h: cv.height, d: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }; } catch (e) { m = null; } } }
      return { b: bx, m: m };
    });
    function cover(o, px, py) {
      var m = o.m, ox = o.b.img.x, oy = o.b.img.y, n = 0, xx, yy;
      if (!m) return 1;
      if (px + 6 < ox || px - 6 > ox + m.w || py < oy || py - 33 > oy + m.h) return 0;
      for (yy = py - 32; yy < py - 1; yy += 2) for (xx = px - 5; xx <= px + 5; xx += 2) { var u = xx - ox, w = yy - oy; if (u < 0 || w < 0 || u >= m.w || w >= m.h) continue; if (m.d[(w * m.w + u) * 4 + 3] > 120) n++; }
      return n;
    }
    var fn = function (x, y) {
      if (sc.art !== art) return base ? base.call(sc, x, y) : 100 + (x + y) * 10;
      var p = P0(x, y, 0), px = Math.round(p[0]), py = Math.round(p[1]), d = 100 + (x + y) * 10, lo = -1e9, hi = 1e9, hits = [];
      for (var i = 0; i < M.length; i++) {
        var b = M[i].b, bd = b.img.depth, front = x > b.x1 || y > b.y1;
        var ov = cover(M[i], px, py); if (!ov) continue;
        hits.push([bd, front, ov]);
        if (front) lo = Math.max(lo, bd + 0.6); else hi = Math.min(hi, bd - 0.6);
      }
      if (lo <= hi) return Math.max(lo, Math.min(hi, d));
      var cost = function (c) { var s = 0; hits.forEach(function (h) { if ((h[1] && c < h[0]) || (!h[1] && c > h[0])) s += h[2]; }); return s; };
      return cost(hi) <= cost(lo) ? hi : lo;
    };
    sc.depthAt = fn;
    try { sc.events.once('shutdown', function () { if (sc.depthAt === fn) delete sc.depthAt; }); } catch (e) { /* the harness has no events */ }
  }
  // ------------------------------------------------------------------ little sprites: the water jet (4 frames), the sparrow (awake x2, asleep)
  function jetSheet() {
    var W = 20, H = 30, S = mk(W * 4, H), g = S.g, f;
    for (f = 0; f < 4; f++) {
      var ox = f * W, h = 14 + (f % 2) * 4 + (f === 2 ? 3 : 0);
      R(g, ox + 9, H - h, 2, h, 'rgba(210,240,252,0.9)'); R(g, ox + 9, H - h, 1, h, '#ffffff');
      R(g, ox + 7, H - h + 2, 1, 5 + (f & 1), 'rgba(190,230,248,0.8)'); R(g, ox + 12, H - h + 3, 1, 4 + ((f + 1) & 1), 'rgba(190,230,248,0.8)');
      R(g, ox + 5, H - h + 7, 1, 4, 'rgba(170,220,244,0.7)'); R(g, ox + 14, H - h + 8, 1, 3, 'rgba(170,220,244,0.7)');
      R(g, ox + 8, H - h - 1, 4, 2, '#ffffff'); R(g, ox + 4 + (f & 1), H - 4, 12 - 2 * (f & 1), 2, 'rgba(210,240,252,0.7)');
    }
    return S.c;
  }
  function sparrowSheet() {
    var W = 12, H = 10, S = mk(W * 3, H), g = S.g, f;
    for (f = 0; f < 3; f++) {
      var ox = f * W, asleep = f === 2, peck = f === 1;
      disc(g, ox + 6, 6, 4, 3, OUT); disc(g, ox + 6, 6, 3, 2, asleep ? '#9a7a5a' : '#a8784c'); R(g, ox + 4, 7, 5, 2, '#d8c8a8');
      R(g, ox + 1, 5, 3, 2, OUT); R(g, ox + 2, 5, 2, 1, '#7a5a3a');
      disc(g, ox + 8 + (peck ? 1 : 0), peck ? 5 : 3, 2, 2, OUT); disc(g, ox + 8 + (peck ? 1 : 0), peck ? 5 : 3, 1, 1, '#b08858');
      R(g, ox + 10 + (peck ? 1 : 0), peck ? 6 : 3, 2, 1, OUT); R(g, ox + 10 + (peck ? 1 : 0), peck ? 6 : 3, 1, 1, '#e8b838');
      if (!asleep) R(g, ox + 8 + (peck ? 1 : 0), peck ? 5 : 2, 1, 1, '#1a1020'); else R(g, ox + 8, 3, 2, 1, '#1a1020');
      R(g, ox + 5, 6, 3, 1, '#7a5a3a'); R(g, ox + 6, 9, 1, 1, '#c8a070'); R(g, ox + 8, 9, 1, 1, '#c8a070');
    }
    return S.c;
  }
  function dropTex() { var S = mk(2, 8), g = S.g; R(g, 0, 0, 1, 6, 'rgba(190,210,240,0.85)'); R(g, 1, 3, 1, 4, 'rgba(190,210,240,0.5)'); return S.c; }

  // ------------------------------------------------------------------ the scene: spray, mist, sparrow, fireflies, rain
  function buildCourt(sc, art, T0) {
    var A = sc.A, cr = L.crisp, k;
    addPieces(sc, art, T0);
    if (GW.RoomSeason) GW.RoomSeason.attach(sc, art, { T0: T0, greenPieces: /^(hedge|planter)/ });   // v21.1: winter and the other seasons
    cr(sc, T0 + 'jet', jetSheet()); sc.frames(sc.textures.get(T0 + 'jet'), 4, 20, 30);
    cr(sc, T0 + 'sparrow', sparrowSheet()); sc.frames(sc.textures.get(T0 + 'sparrow'), 3, 12, 10);
    cr(sc, T0 + 'drop', dropTex());
    var ft = art.fountainTop, sa = art.sparrowAt, dep = 100 + (7.3 + 5.8) * 10;
    sc.jet = A(sc.add.image(ft[0], ft[1] + 2, T0 + 'jet', 'f0').setOrigin(0.5, 1).setDepth(dep + 2));
    sc.sparrow = A(sc.add.image(sa[0], sa[1] + 1, T0 + 'sparrow', 'f0').setOrigin(0.5, 1).setDepth(100 + (10.25 + 4.0) * 10 + 4));
    var G = L.G();
    sc.flies = []; for (k = 0; k < 9; k++) { var fl = A(sc.add.image(0, 0, 'gwi-sparkle', 'f0').setDepth(5200).setAlpha(0)); try { fl.setBlendMode(ADDM()); } catch (e) { /* soft */ } sc.flies.push({ im: fl, a: Math.random() * 6.28, r: 14 + Math.random() * 20, cx: 60 + Math.random() * (G.RW - 120), cy: 110 + Math.random() * 120, sp: 0.0004 + Math.random() * 0.0006 }); }
    sc.drops = []; for (k = 0; k < 40; k++) { var dr = A(sc.add.image(0, 0, T0 + 'drop').setOrigin(0.5, 0).setDepth(5300).setAlpha(0)); sc.drops.push({ im: dr, x: Math.random() * G.RW, y: Math.random() * G.RH, v: 0.28 + Math.random() * 0.14 }); }
    sc.mistT = 700; sc.sprT = 2200; sc.sprHop = 0; sc.cyG = G;
    ambOn(sc, 'staircase');
  }
  function tickCourt(sc, dt, t, time) {
    if (GW.RoomSeason) GW.RoomSeason.tick(sc, dt);
    var nk = night01(t), art = sc.classArt, wet = wetNow(), k;
    sc.jet.setFrame('f' + (Math.floor(time / 130) % 4));
    sc.mistT -= dt; if (sc.mistT <= 0) { sc.mistT = 800 + Math.random() * 900; sc.puff(art.fountainTop[0] + (Math.random() * 10 - 5), art.fountainTop[1] - 8, 'gwi-steam', -9, 1300, 5245); }
    if (nk > 0.55) sc.sparrow.setFrame('f2'); else { sc.sprT -= dt; if (sc.sprT <= 0) { sc.sprT = 900 + Math.random() * 2400; sc.sprHop = 140; } if (sc.sprHop > 0) { sc.sprHop -= dt; sc.sparrow.setFrame('f1'); } else sc.sparrow.setFrame('f0'); }
    sc.sparrow.setAlpha(wet ? 0 : 1);
    for (k = 0; k < sc.flies.length; k++) { var o = sc.flies[k]; o.a += o.sp * dt; var ph = 0.5 + 0.5 * Math.sin(o.a * 7 + k); o.im.setPosition(o.cx + Math.cos(o.a) * o.r, o.cy + Math.sin(o.a * 1.3) * o.r * 0.5); o.im.setAlpha(nk > 0.5 && !wet ? 0.15 + 0.55 * ph : 0); }
    for (k = 0; k < sc.drops.length; k++) { var d = sc.drops[k]; if (!wet) { d.im.setAlpha(0); continue; } d.y += d.v * dt; d.x -= d.v * dt * 0.12; if (d.y > sc.cyG.RH) { d.y = -8; d.x = Math.random() * sc.cyG.RW; } d.im.setPosition(d.x, d.y); d.im.setAlpha(0.6); }
  }

  // ------------------------------------------------------------------ registering the room
  var CFG = {
    key: 'courtyard', title: 'The Academy Courtyard', sub: 'Lunch, revision, a muttering fountain and one sparrow with opinions', subClosed: 'Moonlit and quiet. Somebody has hidden a cake',
    windowLine: function () { return 'No window. The whole room is a window. It is an outdoors.'; }
  };
  (function reg() {
    var T0 = 'gwi-courtyard-', mine = PEOPLE.map(function (s) { return s.mine; }).filter(Boolean);
    var W = WALK.courtyard = makeWalk('courtyard', CY, CY_EDGES);
    GW.Courtyard = { walks: { courtyard: W } };   // v21.1: for the review harness
    GW.Interior.addRoom({
      key: CFG.key, geom: GEOM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
      zonePoly: function () { return null; },
      title: CFG.title, sub: CFG.sub, subClosed: CFG.subClosed,
      paint: function () { return paintCourt(CFG); }, overlays: function () { return overlays(CFG); },
      closed: function () { return false; },
      windowLine: CFG.windowLine,
      build: function (sc, art) { sc.classArt = art; buildCourt(sc, art, T0); },
      tick: function (sc, dt, t, time) { sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff(); walkTick(sc, W, dt, t); tickCourt(sc, dt, t, time); },
      people: PEOPLE.map(function (s) { return personFor(s, W.spots, W.edges, mine); })
    });
  })();
})();

// v21.1: seasons for the open-air Academy rooms (Courtyard, Hedge Maze, Practice Grounds, Student Lake, the Glasshouse's view).
// GW.RoomSeason.attach(sc, art, o) once in a room's build, GW.RoomSeason.tick(sc, dt) from its tick. It repaints the room's own canvases in
// place from a spring snapshot (recoloured once per season, then cached) and refreshes their textures, so a season change while the room is
// open shows within half a second. Winter: frosted grass and hedges with soft snow patches (smooth noise, no speckle), snow caps on hedge and
// fence tops, benches, posts and the far towers' roofs, a dusting on the paths, and (where a room says so) ice round the edges of the water.
// Autumn: a light warm turn of the greens. Summer: a touch richer. Spring: the room as painted.
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  function h2(x, y, s) { var h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function sm(t) { return t * t * (3 - 2 * t); }
  function vn(x, y, s) { var x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0), a = h2(x0, y0, s), b = h2(x0 + 1, y0, s), c = h2(x0, y0 + 1, s), d = h2(x0 + 1, y0 + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
  function sn(x, y, s, sc) { return vn(x / sc, y / sc, s) * 0.7 + vn(x / (sc * 0.45), y / (sc * 0.45), s + 7) * 0.3; }
  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return sm(t); }
  function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn; if (d > 1e-6) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
  function rgb(h, s, l) { h = ((h % 360) + 360) % 360 / 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l)); if (!s) return [l * 255, l * 255, l * 255]; function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; } var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]; }
  function mixA(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var SNOW_LO = [196, 210, 230], SNOW_HI = [246, 250, 255], FROST = [150, 172, 170];
  function snowAt(L, n) { return mixA(SNOW_LO, SNOW_HI, Math.max(0, Math.min(1, (L - 0.12) / 0.62 + (n - 0.5) * 0.2))); }
  function isGreen(H, S, L) { return H > 62 && H < 168 && S > 0.16 && L > 0.1; }
  function isTan(H, S, L) { return H > 24 && H < 58 && S > 0.12 && S < 0.7 && L > 0.5; }
  function isBlue(r, g, b, H, S) { return H > 180 && H < 228 && S > 0.2 && b > r + 15; }
  function isSkyDay(r, g, b, H, S, L) { return (H > 185 && H < 225 && S > 0.35 && L > 0.6) || (L > 0.86 && b >= r - 4); }
  // one season's recolour of one canvas (d = a copy of the spring pixels)
  function inFloor(G, x, y) { var q = invP(G, x, y); return q[0] > -0.02 && q[1] > -0.02 && q[0] < G.NX + 0.02 && q[1] < G.NY + 0.02; }
  function recolor(d, w, h, season, kind, o, mask, seed) {
    var x, y, i, px = d.data, G = o.G, greenAt = new Uint8Array(w * h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = (y * w + x) * 4; if (px[i + 3] < 8) continue;
      if (mask && !mask[y * w + x]) continue;
      var r = px[i], g = px[i + 1], b = px[i + 2], c = hsl(r, g, b), H = c[0], S = c[1], L = c[2], out = null, n = sn(x, y, seed, 9);
      var green = isGreen(H, S, L) && (kind !== 'piece' || o.greenPiece), floor = kind === 'bg' && inFloor(G, x, y + 1);
      if (kind === 'bg' && !floor && !green) { var q0 = invP(G, x, y); if (q0[0] > G.NX + 0.02 || q0[1] > G.NY + 0.02) continue; }   // (the room's frame and foundation stay as they are)
      if (green) greenAt[y * w + x] = 1;
      if (season === 'winter') {
        if (green) {
          var fr = mixA([r, g, b], FROST, floor ? 0.5 : 0.34); fr = floor ? [fr[0] * 0.96 + 6, fr[1] * 0.96 + 6, fr[2] * 0.96 + 10] : [fr[0] * 0.92 + 2, fr[1] * 0.92 + 2, fr[2] * 0.92 + 8];   // (hedges and trees keep their depth: frosted, not washed out)
          var k = floor ? Math.min(0.97, 0.6 + 0.36 * ss(0.3, 0.72, sn(x, y, seed + 1, 15))) : 0.55 * ss(0.58, 0.8, n + (L - 0.45) * 0.6);
          out = mixA(fr, snowAt(L + (floor ? 0.12 : 0), n), k);
        }
        else if (kind === 'bg' && o.water && isBlue(r, g, b, H, S)) { var q = invP(G, x, y), ice = o.water(q[0], q[1]); if (ice >= 0) { var base = mixA([r, g, b], [150, 186, 214], 0.16), ic = mixA([206, 224, 238], [240, 247, 252], sn(x, y, seed + 3, 4)); out = ice > 0 ? mixA(base, ic, ss(0.2, 0.6, ice * (0.7 + 0.6 * n))) : base; } }
        else if (floor && isTan(H, S, L)) { var kd = ss(0.52, 0.72, 0.7 * sn(x, y, seed + 6, 12) + 0.3 * sn(x, y, seed + 5, 3)); if (kd > 0) out = mixA([r, g, b], snowAt(L + 0.15, n), kd * 0.8); }
      } else if (season === 'autumn') {
        if (green) { var a = 0.3 + 0.4 * sn(x, y, seed + 2, 14); out = rgb(H - (H - 40) * a, S * 1.04, L * 0.97); }
      } else if (season === 'summer') {
        if (green) out = rgb(H - 4, S * 1.1, L + 0.015);
      }
      if (out) { px[i] = out[0]; px[i + 1] = out[1]; px[i + 2] = out[2]; }
    }
    if (season === 'winter') caps(d, w, h, kind, o, mask, seed, greenAt);
  }
  function invP(G, sx, sy) { var a = (sx - G.OX) / 16, b = (sy - G.OY) / 8; return [(a + b) / 2, (b - a) / 2]; }
  // snow caps: an opaque pixel with nothing (or sky) above it starts a cap; hedges and trees get a deep soft layer (3-5 px), rails, benches,
  // posts and roofs a thin one (1-2 px). Lone pixels (a twig, a pole tip) stay bare.
  function caps(d, w, h, kind, o, mask, seed, greenAt) {
    var px = d.data, sky = o.skyMask, x, y, i, j, top = new Uint8Array(w * h);
    function solid(k) { return px[k * 4 + 3] >= 120 && !(kind === 'sky' && sky && sky[k]); }
    for (y = 1; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x; if (!solid(i) || (mask && !mask[i])) continue;
      var up = i - w, open = kind === 'sky' ? (sky && sky[up]) : (px[up * 4 + 3] < 40 || (kind === 'bg' && sky && sky[up] && o.skyA && o.skyA[i * 4 + 3] < 40));   // (a wall top under the open sky of the overlay counts too)
      if (open) top[i] = 1;
    }
    if (kind === 'bg') { var G = o.G; for (i = 0; i < w * h; i++) if (top[i] && inFloor(G, i % w, ((i / w) | 0) + 1) && !greenAt[i]) top[i] = 0; }   // (no caps on the floor's own back edge)
    var tint = o.capTint || null;
    for (i = 0; i < w * h; i++) {
      if (!top[i]) continue; x = i % w; y = (i / w) | 0;
      if (!(top[i - 1] || top[i + 1])) continue;
      var leafy = greenAt[i] || (i + w < w * h && greenAt[i + w]) || (i + 2 * w < w * h && greenAt[i + 2 * w]), deep = leafy ? 4 + Math.round(2 * sn(x, 0, seed + 9, 5)) : (h2(x, y, seed + 11) < 0.5 ? 2 : 1);   // (an outline pixel on top of a hedge still counts as hedge)
      for (j = 0; j < deep; j++) { var k = (y + j) * w + x; if (y + j >= h || !solid(k)) break;
        var c = mixA([248, 251, 255], [206, 220, 238], deep > 1 ? j / (deep - 1) : 0); if (tint) c = mixA(c, tint[0], tint[1]);
        px[k * 4] = c[0]; px[k * 4 + 1] = c[1]; px[k * 4 + 2] = c[2]; }
    }
  }
  function cur() { try { return (GW.Season && GW.Season.get && GW.Season.get()) || 'spring'; } catch (e) { return 'spring'; } }
  // v21.1: a room's art is repainted on every open, but its Phaser textures live on from the first open, bound to the FIRST canvas;
  // so always recolour the canvas the texture actually shows
  function shown(sc, key, c) { try { if (sc.textures && sc.textures.exists(key)) { var t = sc.textures.get(key), s = t && t.getSourceImage && t.getSourceImage(); if (s && s.getContext) return s; } } catch (e) { /* soft */ } return c; }
  function list(sc, art, o) {
    var T0 = o.T0, B0 = sc.T0 || T0, out = [], def = sc.def || {}, ov = def._ov || o.ov;   // v21.1: bg/sky textures use the scene's own prefix (gwi-<room key>-); a room's pieces may use its own
    if (o.bg !== false && art.bg && art.bg.c) out.push({ key: B0 + 'bg', c: shown(sc, B0 + 'bg', art.bg.c), kind: 'bg' });
    if (o.sky !== false && ov) ['day', 'dusk', 'night'].forEach(function (k) { if (ov[k]) out.push({ key: B0 + k, c: shown(sc, B0 + k, ov[k]), kind: 'sky', time: k }); });
    if (o.pieces !== false) Object.keys(art.pieces || {}).forEach(function (k) { var pc = art.pieces[k], c = pc && (pc.c || pc); if (c && c.getContext) out.push({ key: T0 + 'pc-' + k, c: shown(sc, T0 + 'pc-' + k, c), kind: 'piece', name: k }); });
    return out;
  }
  function apply(sc, season) {
    var R = sc._rs; if (!R) return; var art = R.art, o = R.o, items = list(sc, art, o), skyM = null;
    // the day sky decides where the sky is (the towers and trees stand in it); the same mask serves dusk and night
    items.forEach(function (it) { var c = it.c, g = c.getContext('2d'); if (!c._gwSpring) c._gwSpring = g.getImageData(0, 0, c.width, c.height); });
    var dayIt = items.filter(function (it) { return it.time === 'day'; })[0];
    if (dayIt && !dayIt.c._gwSky) { var dd = dayIt.c._gwSpring.data, m = new Uint8Array(dayIt.c.width * dayIt.c.height); for (var i = 0; i < m.length; i++) { if (dd[i * 4 + 3] < 8) continue; var cc = hsl(dd[i * 4], dd[i * 4 + 1], dd[i * 4 + 2]); if (isSkyDay(dd[i * 4], dd[i * 4 + 1], dd[i * 4 + 2], cc[0], cc[1], cc[2])) m[i] = 1; } dayIt.c._gwSky = m; }
    skyM = dayIt ? dayIt.c._gwSky : null;
    items.forEach(function (it, n) {
      var c = it.c, g = c.getContext('2d'), cache = c._gwSeas || (c._gwSeas = {});
      if (season === 'spring') { g.putImageData(c._gwSpring, 0, 0); }
      else {
        if (!cache[season]) {
          var src = c._gwSpring, d = g.createImageData(src.width, src.height); d.data.set(src.data);
          var oo = { G: o.G, water: it.kind === 'bg' ? o.water : null, greenPiece: it.kind === 'piece' && o.greenPieces && o.greenPieces.test(it.name), skyMask: skyM, skyA: dayIt ? dayIt.c._gwSpring.data : null, noCapBelow: o.noCapBelow, capTint: it.time === 'night' ? [[90, 104, 140], 0.55] : it.time === 'dusk' ? [[240, 190, 200], 0.3] : null };
          recolor(d, src.width, src.height, season, it.kind, oo, it.kind === 'sky' ? null : (o.mask && o.mask[it.kind]) || null, 4100 + n * 13);
          cache[season] = d;
        }
        g.putImageData(cache[season], 0, 0);
      }
      try { var t = sc.textures && sc.textures.exists(it.key) && sc.textures.get(it.key); if (t) { if (t.refresh) t.refresh(); else (t.source || []).forEach(function (so) { if (so && so.update) so.update(); }); } } catch (e) { /* soft */ }   // v21.1: addCanvas textures have no refresh(); re-upload their source to the GPU
    });
    R.season = season;
  }
  GW.RoomSeason = {
    attach: function (sc, art, o) {
      try { o.G = GW.Interior._lib.G(); sc._rs = { art: art, o: o, season: null, t: 0 }; apply(sc, cur()); } catch (e) { if (window.console) console.warn('[RoomSeason]', e && e.message); }
    },
    tick: function (sc, dt) {
      var R = sc._rs; if (!R || sc.art !== R.art) return; R.t += dt || 16; if (R.t < 500) return; R.t = 0;
      var s = cur(); if (s !== R.season) { try { apply(sc, s); } catch (e) { /* soft */ } }
    },
    _apply: apply
  };
})();
