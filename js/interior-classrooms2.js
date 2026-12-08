/* Griffinwood Village - js/interior-classrooms2.js (v20)
 * Two more classrooms behind the Great Staircase: the staircase's RUNES arch (left wall) calls GW.Interior.go('class-runes') and its
 * MUSIC arch (right wall) calls GW.Interior.go('class-music'). Both are noZone rooms registered with GW.Interior.addRoom(); each has a
 * STAIRS door back to 'staircase' on the left wall (auto keep-clear: id 'stair-door').
 *  - 'class-runes' Runes and Riddles: a riddle board ("WHAT HAS KEYS BUT NO LOCKS?", answer written upside down), three rune tablets, a
 *                  bookcase, three desks carved with glowing runes, a rune circle on the floor. DAY (t 0.28 - 0.72): Prof. Quillon Ashgrave
 *                  (speaks only in questions) and four students; glyphs orbit the circle. NIGHT: nobody in; rune-moths circle the floor-runes.
 *                  Eggs: 'runes-sulking-desk', 'runes-chalk-riddle', 'runes-lost-vowel'. Bestiary: 'rune-moth' (night; seen or clicked).
 *  - 'class-music' The Music Room: a practice booth, an upright piano with a metronome, a harp, a violin on a stand, a shy tuba, drums, three
 *                  chairs with music stands. DAY: Maestra Lyra Bellweather conducts four students; the instruments play by themselves
 *                  (notes drift up; the tuba stops whenever you look at it). NIGHT: the metronome slows to a nap; the chord-cricket plays.
 *                  Eggs: 'music-shy-tuba', 'music-metronome-nap', 'music-harp-hums' (after it, the harp hums along to every click).
 *                  Bestiary: 'chord-cricket' (night; seen or clicked).
 * Walking: the v16 classroom walker (A* on a 0.25-cell grid, seat approaches, reservations, give-way, furniture clamp, door keep-clear).
 * Audio (optional): runes uses the 'staircase' ambience, music uses 'guestroom'. Needs only interior.js. Original art; nods in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 10, ny: 9, wh: 112 }, DOOR = { u: 104, w: 24 };
  var CREAM = '#f6ecd8', CREAMD = '#d8ccb0';

  // ------------------------------------------------------------------ small helpers (same shapes as interior-bedroom.js, kept local so this file stands alone)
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

  // ------------------------------------------------------------------ v20 sprites (frames side by side, drawn flat)
  function noteSheet() {             // drifting music notes: 3 frames of 8x10 (a quaver, two beamed quavers, a crotchet)
    var W = 8, H = 10, S = mk(W * 3, H), g = S.g, GD = '#f2c44e', GE = '#8a5a1a';
    R(g, 1, 7, 3, 2, GE); R(g, 1, 6, 3, 3, GD); R(g, 3, 1, 1, 6, GD); R(g, 4, 1, 2, 1, GD); R(g, 5, 2, 1, 2, GD);
    R(g, W + 0, 7, 3, 2, GD); R(g, W + 4, 6, 3, 2, GD); R(g, W + 2, 1, 1, 7, GD); R(g, W + 6, 0, 1, 7, GD); R(g, W + 2, 1, 5, 1, GD); R(g, W + 2, 2, 5, 1, GE);
    R(g, 2 * W + 1, 6, 4, 3, GD); R(g, 2 * W + 2, 7, 2, 1, '#fff0a0'); R(g, 2 * W + 4, 0, 1, 7, GD);
    return S.c;
  }
  function glyphSheet() {            // floating rune glyphs: 4 frames of 9x11, violet light
    var W = 9, H = 11, S = mk(W * 4, H), g = S.g, C1 = '#d8ccff', C2 = '#9a86f0', f;
    var shapes = [[[4, 0, 1, 11], [1, 2, 7, 1], [1, 8, 7, 1]], [[1, 0, 1, 11], [2, 4, 5, 1], [7, 4, 1, 7], [2, 0, 5, 1]], [[4, 0, 1, 11], [1, 0, 3, 1], [5, 10, 3, 1], [1, 5, 7, 1]], [[0, 5, 9, 1], [4, 1, 1, 9], [1, 1, 2, 2], [6, 8, 2, 2]]];
    for (f = 0; f < 4; f++) shapes[f].forEach(function (r) { R(g, f * W + r[0], r[1], r[2], r[3], C2); R(g, f * W + r[0], r[1], Math.max(1, r[2] - 1), Math.max(1, r[3] - 1), C1); });
    return S.c;
  }
  function mothSheet() {             // rune-moth: 2 frames of 11x8 (wings up, wings down), pale violet with a glowing rune on each wing
    var W = 11, H = 8, S = mk(W * 2, H), g = S.g;
    R(g, 5, 2, 1, 5, OUT); R(g, 5, 3, 1, 3, '#6a5a98'); R(g, 4, 0, 1, 2, OUT); R(g, 6, 0, 1, 2, OUT);
    R(g, 1, 0, 4, 4, OUT); R(g, 2, 1, 3, 2, '#c8b8f0'); R(g, 6, 0, 4, 4, OUT); R(g, 6, 1, 3, 2, '#c8b8f0'); R(g, 3, 1, 1, 1, '#ffffff'); R(g, 7, 1, 1, 1, '#ffffff');
    R(g, W + 5, 2, 1, 5, OUT); R(g, W + 5, 3, 1, 3, '#6a5a98'); R(g, W + 4, 0, 1, 2, OUT); R(g, W + 6, 0, 1, 2, OUT);
    R(g, W + 0, 3, 5, 3, OUT); R(g, W + 1, 4, 4, 1, '#c8b8f0'); R(g, W + 6, 3, 5, 3, OUT); R(g, W + 6, 4, 4, 1, '#c8b8f0'); R(g, W + 2, 4, 1, 1, '#ffffff'); R(g, W + 8, 4, 1, 1, '#ffffff');
    return S.c;
  }
  function cricketSheet() {          // chord-cricket: 2 frames of 14x9 (resting, wings up and playing)
    var W = 14, H = 9, S = mk(W * 2, H), g = S.g, f;
    for (f = 0; f < 2; f++) {
      var o = f * W;
      R(g, o + 3, 4, 8, 3, OUT); R(g, o + 4, 5, 6, 1, '#5aa83a'); R(g, o + 10, 3, 3, 3, OUT); R(g, o + 11, 4, 1, 1, '#86d060'); R(g, o + 12, 4, 1, 1, '#1a1020');
      R(g, o + 12, 0, 1, 3, OUT); R(g, o + 13, 0, 1, 1, OUT);                                   // feelers
      R(g, o + 2, 7, 1, 2, OUT); R(g, o + 5, 7, 1, 2, OUT); R(g, o + 8, 7, 1, 2, OUT); R(g, o + 0, 6, 3, 1, OUT);   // legs
      if (f) { R(g, o + 3, 1, 6, 3, OUT); R(g, o + 4, 2, 4, 1, '#a8e080'); R(g, o + 6, 0, 1, 1, '#f2c44e'); }      // wings raised, a gold glint
      else { R(g, o + 4, 3, 6, 1, '#3a7a2a'); }
    }
    return S.c;
  }
  function pendulumSheet() {         // the metronome's arm: 5 frames of 11x14 (swinging from left to right)
    var W = 11, H = 14, S = mk(W * 5, H), g = S.g, f;
    for (f = 0; f < 5; f++) { var a = (f - 2) * 0.32, k; for (k = 0; k < 12; k++) R(g, f * W + Math.round(5 + Math.sin(a) * k), 13 - k, 1, 1, '#2a1a10'); var wy = 13 - 8, wx = Math.round(5 + Math.sin(a) * 8); R(g, f * W + wx - 1, wy - 1, 3, 2, '#f2c44e'); }
    return S.c;
  }
  function bowSheet() {              // the violin bow sawing on its own: 3 frames of 18x8
    var W = 18, H = 8, S = mk(W * 3, H), g = S.g, f;
    for (f = 0; f < 3; f++) { var dx = (f - 1) * 3; line(g, f * W + 2 + dx, 6, f * W + 15 + dx, 1, '#f4ead0'); line(g, f * W + 2 + dx, 7, f * W + 15 + dx, 2, '#6a4024'); R(g, f * W + 1 + dx, 5, 2, 3, OUT); }
    return S.c;
  }
  function sticksSheet() {           // drumsticks tapping: 2 frames of 14x10
    var W = 14, H = 10, S = mk(W * 2, H), g = S.g;
    line(g, 2, 9, 6, 2, '#e8c88a'); line(g, 12, 9, 8, 3, '#e8c88a'); R(g, 6, 1, 1, 1, '#fff0c8'); R(g, 8, 2, 1, 1, '#fff0c8');
    line(g, W + 2, 9, W + 7, 6, '#e8c88a'); line(g, W + 12, 9, W + 7, 5, '#e8c88a'); R(g, W + 7, 5, 1, 1, '#fff0c8');
    return S.c;
  }
  function glowC(r, col, a) { var S = mk(r * 2 + 1, r * 2 + 1); halo(S.g, r, r, r, col, a); return S.c; }
  function chalkUD(F, x, v, str, col) {     // pixel text drawn upside down (rotated half a turn), for the riddle's answer
    var cx = 0, i, px = []; for (i = 0; i < str.length; i++) { var ch = str[i]; if (ch === ' ') { cx += 2; continue; } (FONT[ch] || FONT.I).forEach(function (row, r) { for (var c = 0; c < 3; c++) if (row[c] === '1') px.push([cx + c, r]); }); cx += 4; }
    var tw = cx - 1; px.forEach(function (q) { F(x + tw - 1 - q[0], v + q[1], 1, 1, col); });
  }

  // ------------------------------------------------------------------ RUNES AND RIDDLES: painting
  var DESKS = [{ x0: 3.4, y0: 3.0, x1: 4.8, y1: 3.9, sx: 4.1, sy: 4.65 }, { x0: 5.3, y0: 3.0, x1: 6.7, y1: 3.9, sx: 6.0, sy: 4.65 }, { x0: 7.2, y0: 3.0, x1: 8.6, y1: 3.9, sx: 7.9, sy: 4.65 }];
  var TDESK = { x0: 0.45, y0: 0.45, x1: 2.55, y1: 1.45 }, RC = [6.3, 6.4];          // RC = the rune circle's centre on the floor
  function decorRunes(WR, WL) {
    var F = WR.F, G = WL.F, D = WL.D, k;
    // the riddle board (right wall, u 5..65)
    F(5, 24, 60, 60, '#3a2418'); F(5, 82, 60, 2, '#7a5034'); F(5, 24, 2, 60, '#7a5034'); F(63, 24, 2, 60, '#24140c');
    F(7, 28, 56, 53, '#24243a'); F(7, 79, 56, 2, '#1a1a2c'); for (k = 0; k < 14; k++) F(9 + ((k * 41) % 50), 30 + ((k * 19) % 46), 3 + (k % 3), 1, '#2c2c46');
    F(5, 24, 60, 4, '#7a5034'); F(5, 27, 60, 1, '#b8885a'); F(12, 28, 5, 2, '#f4f0e0'); F(22, 28, 3, 2, '#c8b8ff');
    chalk(F, 10, 70, 'WHAT HAS', '#f4f0e0', 1); chalk(F, 10, 63, 'KEYS BUT', '#f4f0e0', 1); chalk(F, 10, 56, 'NO LOCKS', '#f4f0e0', 1);
    F(44, 56, 2, 14, '#c8b8ff'); F(45, 69, 6, 1, '#c8b8ff'); F(50, 64, 1, 6, '#c8b8ff'); F(47, 64, 4, 1, '#c8b8ff'); F(47, 60, 1, 4, '#c8b8ff'); F(47, 56, 1, 2, '#c8b8ff');   // a big chalk "?"
    F(10, 47, 44, 1, '#6a6a8a');
    chalkUD(F, 22, 36, 'A PIANO', '#d8d0ff');                                                      // the answer, written upside down
    F(13, 33, 5, 1, '#8a8aaa'); F(13, 33, 1, 3, '#8a8aaa');                                         // a little arrow pointing down at it
    // three rune tablets (right wall, u 110..152)
    [112, 126, 140].forEach(function (u, n) {
      F(u, 36, 11, 30, '#4a4458'); F(u + 1, 37, 9, 28, '#6a6478'); F(u + 1, 64, 9, 1, '#8a8498'); F(u + 9, 37, 1, 28, '#4a4458');
      var c = '#b8a8f8', h = '#e8e0ff';
      if (n === 0) { F(u + 5, 42, 1, 18, c); F(u + 3, 46, 5, 1, c); F(u + 3, 55, 5, 1, c); F(u + 5, 50, 1, 1, h); }
      else if (n === 1) { F(u + 3, 42, 1, 18, c); F(u + 4, 50, 4, 1, c); F(u + 7, 42, 1, 9, c); F(u + 4, 42, 3, 1, h); }
      else { F(u + 2, 50, 7, 1, c); F(u + 5, 43, 1, 15, c); F(u + 3, 44, 2, 2, h); F(u + 6, 55, 2, 2, h); }
    });
    // left wall: the riddle of the day (u 58..100)
    G(58, 40, 42, 52, D('#5a3820')); G(60, 42, 38, 48, D('#efe2c0')); G(60, 42, 38, 1, D('#c8b080')); G(60, 89, 38, 1, D('#c8b080'));
    chalk(G, 64, 80, 'RIDDLE', D('#5a3a88'), 1, true); chalk(G, 68, 72, 'OF THE DAY', D('#5a3a88'), 1, true);
    ring(G, 79, 58, 9, D('#7a5ac8')); ring(G, 79, 58, 5, D('#b85a8a'));
    G(78, 54, 3, 1, D('#3a2a5a')); G(80, 55, 1, 3, D('#3a2a5a')); G(79, 58, 1, 1, D('#3a2a5a')); G(79, 60, 1, 1, D('#3a2a5a'));
  }
  function runeRug(ix, iy) {
    var dx = (ix - RC[0]) / 1.75, dy = (iy - RC[1]) / 1.75, d = Math.sqrt(dx * dx + dy * dy); if (d > 1) return null;
    if (d > 0.93) return '#c8b8ff'; if (d > 0.86) return '#2e2050'; if (d > 0.8) return '#9a86f0';
    var a = Math.atan2(dy, dx), seg = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 12);
    if (d > 0.62 && d < 0.74 && (Math.floor(((a + Math.PI) / (2 * Math.PI)) * 48) % 4) === 0) return '#d8ccff';          // glyph ticks around the ring
    if (Math.abs(d - 0.45) < 0.035) return '#9a86f0';
    if (d < 0.14) return '#e8e0ff';
    return ((seg + Math.floor(d * 6)) & 1) ? '#3c2a6a' : '#34265e';
  }
  function paintRunes(cfg) {
    L.setGeom(GEOM); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({
      seed: 7311, noWindow: true, door: { none: true, u0: DOOR.u }, postsR: [], postsL: [],
      planks: ['#b8946a', '#98744a', '#7a5636', '#5e4028', '#d0aa80'], plaster: [['#ece4d8', '#dcd2c2', '#c6baa6'], ['#cec4b4', '#bcb09c', '#a69a84']],
      wains: { base: '#241c40', panel: '#3a2e68', hi: '#6a5aa8', lo: '#16102c', rail: '#c8b8ff', mid: '#2e2456' }, rug: runeRug,
      decor: function (WR, WL) { decorRunes(WR, WL); }
    });
    var g = K.g, gg = K.gg, art = K.art, k;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    // ---- the bookcase (left wall, near the corner) and sconces
    function fill(p, r3) { var q = r3(), x = p[0], y = p[1]; if (q < 0.55) { K.books(x, y, 3, r3); return 0.42; } if (q < 0.8) { R(g, x - 3, y - 6, 7, 6, OUT); R(g, x - 2, y - 5, 5, 4, '#6a6478'); R(g, x - 1, y - 4, 1, 3, '#c8b8ff'); return 0.32; } R(g, x - 2, y - 8, 5, 8, OUT); R(g, x - 1, y - 7, 3, 6, '#e8dcc0'); R(g, x - 1, y - 7, 3, 1, '#c8a860'); return 0.3; }
    var topL = K.shelf('L', 0.4, 3.0, [14, 34, 54, 74], 821, false, fill);
    var sl = wallRect('L', 6, 48, 0, topL);
    add({ x: sl.x, y: sl.y, w: sl.w, h: sl.h, texts: ['A bookcase of riddle-books. Every spine asks a question. One just says "WELL?"', 'The books are shelved by answer, not by title. Nobody can find anything unless they already know it.'] });
    [[3.0, 0.05, 62], [0.05, 4.4, 62], [8.4, 0.05, 70]].forEach(function (s) { var p = P(s[0], s[1], s[2]); R(g, p[0] - 1, p[1] + 1, 3, 4, GOLDD); K.candle(p[0], p[1] + 1, 5, true); });
    // ---- the teacher's desk: an owl bookend, an hourglass, a stack of riddle cards
    var T = TDESK; table(g, T.x0, T.y0, T.x1, T.y1, 20, '#a88a6a', '#6e5438', '#56402a', '#5e4630');
    var dp = P(1.5, 0.95, 24);
    R(g, dp[0] - 20, dp[1] - 9, 7, 9, OUT); R(g, dp[0] - 19, dp[1] - 8, 5, 7, '#8a6a4a'); R(g, dp[0] - 18, dp[1] - 7, 1, 1, '#f2c44e'); R(g, dp[0] - 16, dp[1] - 7, 1, 1, '#f2c44e'); R(g, dp[0] - 17, dp[1] - 5, 1, 1, '#e8a030'); R(g, dp[0] - 19, dp[1] - 10, 1, 1, OUT); R(g, dp[0] - 15, dp[1] - 10, 1, 1, OUT);   // the owl bookend
    R(g, dp[0] - 10, dp[1] - 6, 9, 5, OUT); R(g, dp[0] - 9, dp[1] - 5, 7, 3, '#f4ead0'); R(g, dp[0] - 9, dp[1] - 4, 7, 1, '#c8b8ff');                 // riddle cards
    R(g, dp[0] + 4, dp[1] - 10, 7, 1, GOLDD); R(g, dp[0] + 4, dp[1] - 1, 7, 1, GOLDD); R(g, dp[0] + 5, dp[1] - 9, 5, 8, OUT); R(g, dp[0] + 6, dp[1] - 8, 3, 2, '#e8d8a0'); R(g, dp[0] + 7, dp[1] - 6, 1, 2, '#e8d8a0'); R(g, dp[0] + 6, dp[1] - 4, 3, 2, '#e8d8a0');   // hourglass
    var tr = rect3(T.x0, T.y0, T.x1, T.y1, 0, 34, 2);
    add({ x: tr.x, y: tr.y + 8, w: tr.w, h: tr.h - 8, texts: ['The professor\'s desk: an owl bookend, an hourglass, and a stack of riddle cards. The top card says: "Why are you reading my desk?"', 'An hourglass that runs only while somebody is thinking. It has been stuck at half for a week.'] });
    // ---- student desks, each carved with a rune (desk 1 is the sulking one)
    art.deskPts = []; art.pieces = {}; art.boxes = {};
    function deskDraw(q, d, n) {
      table(q, d.x0, d.y0, d.x1, d.y1, 19, '#c8a478', '#8a6a44', '#6e5234', '#7a5a3a');
      var c = P((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, 23);
      R(q, c[0] - 4, c[1] - 2, 9, 1, '#5a3a88'); R(q, c[0], c[1] - 4, 1, 5, '#5a3a88'); R(q, c[0] - 3, c[1] - 1, 1, 1, '#5a3a88');      // carved rune groove
      if (n === 1) { R(q, c[0] + 7, c[1] - 1, 1, 1, '#3a2418'); R(q, c[0] + 10, c[1] - 1, 1, 1, '#3a2418'); R(q, c[0] + 7, c[1] + 2, 4, 1, '#3a2418'); R(q, c[0] + 7, c[1] + 1, 1, 1, '#3a2418'); R(q, c[0] + 10, c[1] + 1, 1, 1, '#3a2418'); }   // a little carved frown
      R(q, c[0] - 15, c[1], 6, 3, OUT); R(q, c[0] - 14, c[1], 4, 2, ['#3f7a78', '#a8433f', '#4e6394'][n]);
      return c;
    }
    DESKS.forEach(function (d, n) {
      var c = deskDraw(g, d, n); art.deskPts.push([c[0], c[1]]);
      NOSH = true; var pl = layer(); deskDraw(pl.g, d, n); stool(pl.g, d.sx, d.sy, '#b89068', '#6e5234'); NOSH = false;
      art.pieces['desk' + n] = pl.c; art.boxes['desk' + n] = { b: [d.x0, d.y0, d.x1, d.y1], dep: [d.x1, d.y1] };
      if (n !== 1) { var rr = rect3(d.x0, d.y0, d.x1, d.y1, 0, 22, 2); add({ x: rr.x, y: rr.y + 6, w: rr.w, h: rr.h - 6, texts: [['The rune on this desk glows faintly and asks, "Are you sure?" You were not, until it asked.', 'A desk that answers every question with a slightly better question. It is top of the class.'], null, ['This desk only speaks in rhymes. It is having trouble with "orange".', 'Carved in the lid: "THE ANSWER IS ALWAYS A CANDLE." Under it, smaller: "(not always)".']][n] }); }
    });
    DESKS.forEach(function (d) { stool(g, d.sx, d.sy, '#b89068', '#6e5234'); });
    var sd = rect3(DESKS[1].x0, DESKS[1].y0, DESKS[1].x1, DESKS[1].y1, 0, 22, 2);
    art.eggs['runes-sulking-desk'] = { sx: art.deskPts[1][0] + 12, sy: art.deskPts[1][1] - 12 };
    add({ x: sd.x, y: sd.y + 6, w: sd.w, h: sd.h - 6, egg: 'runes-sulking-desk', text: 'You ask this desk a riddle. Its rune goes dark and it says nothing at all. You say "please". The rune lights up at once: "Oh, a CANDLE. It was a candle. You only had to ask nicely."' });
    // ---- the lost vowel, peeking out from behind the bookcase
    var vp = P(0.32, 3.18, 0); art.vowelAt = vp;
    R(g, vp[0] - 3, vp[1] - 12, 7, 12, OUT); R(g, vp[0] - 2, vp[1] - 11, 5, 10, '#f4ead0'); R(g, vp[0] - 2, vp[1] - 11, 5, 2, '#fff8e8'); R(g, vp[0], vp[1] - 7, 3, 1, OUT); R(g, vp[0], vp[1] - 4, 3, 1, OUT);   // an "E", mostly hidden
    R(g, vp[0] - 1, vp[1] - 9, 1, 1, OUT); R(g, vp[0] + 1, vp[1] - 9, 1, 1, OUT);
    art.eggs['runes-lost-vowel'] = { sx: vp[0] + 6, sy: vp[1] - 14 };
    add({ x: vp[0] - 7, y: vp[1] - 17, w: 15, h: 20, egg: 'runes-lost-vowel', text: 'Behind the bookcase: a small runaway vowel, an E, hiding from the rune it escaped from. The rune has been spelling "RDDL" all week. The E says it will come back when it is appreciated.' });
    // ---- wall zones: the riddle board (egg), tablets, riddle of the day
    var bd = wallRect('R', 5, 65, 26, 84);
    art.eggs['runes-chalk-riddle'] = { sx: bd.x + bd.w - 6, sy: bd.y + 6 };
    add({ x: bd.x, y: bd.y, w: bd.w, h: bd.h, egg: 'runes-chalk-riddle', text: 'The board: "WHAT HAS KEYS BUT NO LOCKS?" Underneath, written upside down so you have to tilt your head: "A PIANO". Every student in the room has a slight crick in the neck.' });
    var tb = wallRect('R', 110, 152, 34, 68), rd = wallRect('L', 58, 100, 40, 92);
    add({ x: tb.x, y: tb.y, w: tb.w, h: tb.h, texts: ['Three rune tablets. Translated: "WHO", "WHAT" and "WHY ARE YOU STILL HERE". The professor\'s favourite is the third.', 'The rune tablets hum when you guess right. They have been very quiet today.'] });
    add({ x: rd.x, y: rd.y, w: rd.w, h: rd.h, texts: ['RIDDLE OF THE DAY: "The more you take, the more you leave behind." Underneath, in a student\'s hand: "biscuits?" Underneath that, in red: "footsteps."', 'Yesterday\'s riddle is crossed out. Somebody guessed it. The board is still sulking.'] });
    add({ x: P(RC[0] - 1.4, RC[1], 0)[0], y: P(RC[0], RC[1] - 1.4, 0)[1], w: P(RC[0] + 1.4, RC[1], 0)[0] - P(RC[0] - 1.4, RC[1], 0)[0], h: P(RC[0], RC[1] + 1.4, 0)[1] - P(RC[0], RC[1] - 1.4, 0)[1], texts: ['The rune circle. Stand in it and think a question. It answers in a whisper, and the answer is always another question.', 'A circle of floor-runes. The innermost one has been rubbed bright by people standing on it to look clever.'] });
    // ---- the door and its plaque
    var dA = P(0.05, (DOOR.u + DOOR.w) / 16, 0), dB = P(0.05, DOOR.u / 16, 0), dT = P(0.05, DOOR.u / 16, 55);
    var pl = plaqueCanvas(['STAIRS'], GOLDH), pc = P(0.05, (DOOR.u + DOOR.w / 2) / 16, 62); g.drawImage(pl, Math.round(pc[0] - pl.width / 2), Math.round(pc[1] - pl.height / 2));
    art.statics.unshift({ id: 'stair-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'staircase', 'The door back to the Great Staircase.', (dA[0] + dB[0]) / 2, dT[1]); } });
    art.circleAt = P(RC[0], RC[1], 0);
    L.finishKit(K); cfg.art = art; return art;
  }

  // ------------------------------------------------------------------ THE MUSIC ROOM: painting
  var BOOTH = { x0: 0.15, y0: 0.15, x1: 1.75, y1: 1.95 }, PIANO = { x0: 0.1, y0: 3.3, x1: 0.8, y1: 5.0 }, HARP = { x0: 8.6, y0: 0.4, x1: 9.6, y1: 1.4 },
    VSTAND = { x0: 6.6, y0: 0.55, x1: 7.0, y1: 0.95 }, TUBA = { x0: 8.6, y0: 3.1, x1: 9.6, y1: 4.1 }, DRUMS = { x0: 8.3, y0: 5.4, x1: 9.6, y1: 6.6 };
  var MSTOOLS = [{ sx: 3.3, sy: 4.6 }, { sx: 5.0, sy: 5.0 }, { sx: 6.7, sy: 4.6 }], MSTANDS = [[3.3, 3.85], [5.0, 4.25], [6.7, 3.85]], POD = [4.9, 1.55];
  function decorMusic(WR, WL) {
    var F = WR.F, G = WL.F, D = WL.D, k;
    // a stave of notes and instruments on pegs (right wall, u 30..66: clear of the practice booth in the corner)
    F(30, 62, 36, 22, '#3a2418'); F(31, 63, 34, 20, '#f4ead0'); for (k = 0; k < 5; k++) F(33, 66 + k * 3, 30, 1, '#8a7a6a');
    [[35, 67], [41, 71], [47, 66], [53, 73]].forEach(function (q) { F(q[0], q[1], 3, 2, '#2a1830'); F(q[0] + 2, q[1], 1, 7, '#2a1830'); });
    F(59, 66, 1, 13, '#2a1830'); F(61, 66, 2, 13, '#2a1830');
    F(37, 56, 1, 4, '#3a2418'); F(51, 56, 1, 4, '#3a2418'); F(62, 56, 1, 4, '#3a2418');                                         // pegs
    for (k = 0; k < 14; k++) { var w = Math.round(Math.sqrt(Math.max(0, 30 - (k - 7) * (k - 7) * 0.6))); F(37 - w, 24 + k, w * 2 + 1, 1, k < 1 || k > 12 ? '#6a4224' : '#b87a3a'); } F(36, 38, 2, 18, '#6a4224'); F(36, 29, 3, 3, '#2a1810'); F(35, 52, 4, 3, '#4a2a14');   // a lute
    for (k = 0; k < 11; k++) { var w2 = Math.round(Math.sqrt(Math.max(0, 25 - (k - 5) * (k - 5)))); F(51 - w2, 40 + k, w2 * 2 + 1, 1, k === 0 || k === 10 ? '#a87a20' : '#e8b840'); } F(49, 43, 4, 4, '#6a4a10'); F(55, 46, 5, 2, '#c89a30');   // a horn
    F(62, 30, 2, 26, '#8a5a34'); for (k = 0; k < 5; k++) F(62, 34 + k * 4, 2, 1, '#2a1810');                                      // a recorder
    // a pigeon-hole cabinet of sheet music (right wall, u 110..152)
    F(110, 20, 42, 60, '#3a2418'); for (k = 0; k < 12; k++) { var cx = 112 + (k % 4) * 10, cv = 24 + Math.floor(k / 4) * 18; F(cx, cv, 8, 15, '#24140c'); F(cx + 1, cv + 1, 6, 8 - (k % 3) * 2, '#f4ead0'); F(cx + 1, cv + 1, 6, 1, '#c8b8a0'); }
    // left wall: a sign (u 58..100)
    G(60, 48, 38, 30, D('#5a3820')); G(62, 50, 34, 26, D('#efe2c0')); chalk(G, 66, 64, 'NO TUBA', D('#8a2a3a'), 1, true); chalk(G, 70, 56, 'SOLOS', D('#8a2a3a'), 1, true);
    G(64, 52, 30, 1, D('#c8b080'));
  }
  function musicRug(ix, iy) {
    var pd = Math.hypot((ix - POD[0]) / 0.75, (iy - POD[1]) / 0.75); if (pd <= 1) return pd > 0.82 ? '#f2c44e' : pd > 0.7 ? '#6a1a2a' : (((Math.floor(ix * 4) + Math.floor(iy * 4)) & 1) ? '#8a2a3a' : '#7a2232');   // the conductor's mat
    var dx = (ix - 5.0) / 2.6, dy = (iy - 4.6) / 1.2; if (dx * dx + dy * dy > 1) return null; var d = Math.sqrt(dx * dx + dy * dy);   // the rehearsal rug under the chairs
    if (d > 0.92) return '#c89a5a'; if (d > 0.86) return '#4a2a3a'; return ((Math.floor(ix * 2) + Math.floor(iy * 2)) & 1) ? '#5a6a9a' : '#4e5e8c';
  }
  function paintMusic(cfg) {
    L.setGeom(GEOM); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({
      seed: 7312, noWindow: true, door: { none: true, u0: DOOR.u }, postsR: [], postsL: [],
      planks: ['#c89868', '#a87848', '#8a5a34', '#6a4426', '#dcb080'], plaster: [['#f6e8d4', '#e8d6bc', '#d2bea2'], ['#d8c8ae', '#c6b498', '#ae9c80']],
      wains: { base: '#3a1420', panel: '#6a2232', hi: '#9a4252', lo: '#260c14', rail: '#f2c44e', mid: '#521a28' }, rug: musicRug,
      decor: function (WR, WL) { decorMusic(WR, WL); }
    });
    var g = K.g, gg = K.gg, art = K.art, k;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    [[3.0, 0.05, 66], [0.05, 5.6, 62], [8.0, 0.05, 66]].forEach(function (s) { var p = P(s[0], s[1], s[2]); R(g, p[0] - 1, p[1] + 1, 3, 4, GOLDD); K.candle(p[0], p[1] + 1, 5, true); });
    // ---- the practice booth in the corner: a little wooden room with a curtain and a tiny window
    var B = BOOTH; shadowOn(g, 1.0, 1.1, 26, 12);
    box(g, B.x0, B.y0, B.x1, B.y1, 0, 62, '#8a5a34', '#b07a48', '#8a5a34');
    var c0 = P(0.45, B.y1, 0), c1 = P(1.35, B.y1, 0), c2 = P(1.35, B.y1, 44), c3 = P(0.45, B.y1, 44);
    poly(g, [c0, c1, c2, c3], '#2a1018'); for (k = 0; k < 6; k++) { var a0 = P(0.45 + k * 0.06, B.y1, 0), a1 = P(0.45 + k * 0.06, B.y1, 44); line(g, a0[0], a0[1], a1[0], a1[1], k & 1 ? '#8a2a3a' : '#b84a5a'); var b0 = P(1.35 - k * 0.06, B.y1, 0), b1 = P(1.35 - k * 0.06, B.y1, 44); line(g, b0[0], b0[1], b1[0], b1[1], k & 1 ? '#8a2a3a' : '#a83a4a'); }
    var wq = P(B.x1, 1.05, 40); R(g, wq[0] - 3, wq[1] - 6, 7, 8, OUT); R(g, wq[0] - 2, wq[1] - 5, 5, 6, '#ffe8a0'); halo(gg, wq[0], wq[1] - 2, 10, '#ffd070', 0.45);
    var bp = plaqueCanvas(['PRACTICE'], GOLDH), bq = P(0.95, B.y1, 54); g.drawImage(bp, Math.round(bq[0] - bp.width / 2), Math.round(bq[1] - bp.height / 2));
    var brr = rect3(B.x0, B.y0, B.x1, B.y1, 0, 62, 2);
    add({ x: brr.x, y: brr.y, w: brr.w, h: brr.h, texts: ['The practice booth. Inside, somebody is playing the same four notes very slowly, with great determination, and getting one of them wrong every time.', 'A sign on the curtain: "PRACTICE IN PROGRESS. PLEASE DO NOT CLAP. IT ONLY ENCOURAGES THEM."'] });
    // ---- the upright piano, with the metronome on top
    var Pn = PIANO; shadowOn(g, 0.5, 4.15, 14, 16);
    box(g, Pn.x0, Pn.y0, Pn.x1, Pn.y1, 0, 34, '#3a2418', '#2a1810', '#4a2e1c');
    for (k = 0; k < 13; k++) { var kp = P(Pn.x1 + 0.02, Pn.y0 + 0.1 + k * 0.12, 22), kq = P(Pn.x1 + 0.02, Pn.y0 + 0.16 + k * 0.12, 22); R(g, kp[0], kp[1] - 1, 2, 3, '#f6f0e0'); if (k % 7 !== 2 && k % 7 !== 6) R(g, kq[0], kq[1] - 2, 1, 2, '#1a1010'); }
    art.metAt = P(0.45, 4.55, 34); var mt = art.metAt;
    poly(g, [[mt[0] - 5, mt[1]], [mt[0] + 5, mt[1]], [mt[0] + 2, mt[1] - 14], [mt[0] - 2, mt[1] - 14]], OUT); poly(g, [[mt[0] - 4, mt[1] - 1], [mt[0] + 4, mt[1] - 1], [mt[0] + 1, mt[1] - 13], [mt[0] - 1, mt[1] - 13]], '#8a5a34');
    var cnd = P(0.45, 3.6, 34); K.candle(cnd[0], cnd[1], 6, true);
    var prr = rect3(Pn.x0, Pn.y0, Pn.x1, Pn.y1, 0, 34, 2);
    add({ x: prr.x, y: prr.y + 10, w: prr.w, h: prr.h - 10, texts: ['An upright piano. Middle C has been played so often it has gone slightly shiny and a bit smug.', 'The piano has one key that plays a duck sound. Nobody knows which one. Everyone has a theory.'] });
    art.eggs['music-metronome-nap'] = { sx: mt[0] + 8, sy: mt[1] - 20 };
    add({ x: mt[0] - 8, y: mt[1] - 20, w: 16, h: 22, egg: 'music-metronome-nap', text: 'The metronome, ticking slower... and slower... and slower... It has kept time for forty years. It is allowed a little nap. Tick. ... ... Tock. (A tiny snore.)' });
    // ---- the harp (it hums), the violin on its stand, the shy tuba, the drums
    var H = HARP; shadowOn(g, 9.1, 0.95, 14, 6);
    box(g, H.x0 + 0.1, H.y0 + 0.2, H.x1 - 0.1, H.y1 - 0.2, 0, 6, '#c89a40', '#a87a20', '#8a6010');
    var h0 = P(8.8, 1.1, 6), h1 = P(9.4, 0.7, 6), h2 = P(9.4, 0.7, 70), h3 = P(8.8, 1.1, 56);
    for (k = 0; k < 11; k++) { var tt = k / 10, s0 = [h0[0] + (h1[0] - h0[0]) * tt, h0[1] + (h1[1] - h0[1]) * tt], s1 = [h3[0] + (h2[0] - h3[0]) * tt, h3[1] + (h2[1] - h3[1]) * tt - Math.sin(tt * Math.PI) * 6]; line(g, s0[0], s0[1], s1[0], s1[1], k & 1 ? '#f4ead0' : '#e8d8b0'); }
    line(g, h0[0], h0[1], h3[0], h3[1], '#a87a20'); line(g, h0[0] - 1, h0[1], h3[0] - 1, h3[1], '#e8b840'); line(g, h1[0], h1[1], h2[0], h2[1], '#8a6010'); line(g, h1[0] + 1, h1[1], h2[0] + 1, h2[1], '#c89a40');
    for (k = 0; k <= 10; k++) { var tk = k / 10; R(g, Math.round(h3[0] + (h2[0] - h3[0]) * tk) - 1, Math.round(h3[1] + (h2[1] - h3[1]) * tk - Math.sin(tk * Math.PI) * 6) - 1, 3, 3, '#e8b840'); }
    art.harpAt = [(h2[0] + h3[0]) / 2, (h2[1] + h3[1]) / 2 - 2];
    var hr = rect3(H.x0, H.y0, H.x1, H.y1, 0, 72, 2);
    art.eggs['music-harp-hums'] = { sx: h2[0] + 2, sy: h2[1] - 4 };
    add({ x: hr.x, y: hr.y, w: hr.w, h: hr.h, egg: 'music-harp-hums', fn: function (sc) { if (sc.mu) { sc.mu.harpOn = true; sc.mu.hum = 5; } }, text: 'You pluck the harp. It hums the note back to you, then hums the one after it, then keeps going. From now on it hums along to whatever you click in this room. It is trying to help.' });
    var V = VSTAND; shadowOn(g, 6.8, 0.75, 7, 3);
    var vb = P(6.8, 0.75, 0), vt = P(6.8, 0.75, 22); R(g, vb[0] - 4, vb[1] - 1, 9, 2, OUT); R(g, vt[0], vt[1], 1, 22, OUT);
    disc(g, vt[0], vt[1] - 6, 4, 6, OUT); disc(g, vt[0], vt[1] - 6, 3, 5, '#a8501a'); R(g, vt[0] - 1, vt[1] - 6, 3, 1, OUT); R(g, vt[0], vt[1] - 20, 1, 9, '#3a1a0a'); R(g, vt[0] - 1, vt[1] - 21, 3, 2, OUT);
    art.bowAt = [vt[0] + 2, vt[1] - 7];
    var vr = rect3(V.x0, V.y0, V.x1, V.y1, 0, 46, 4);
    add({ x: vr.x, y: vr.y, w: vr.w, h: vr.h, texts: ['A violin on its stand, practising a tricky bit by itself. The bow keeps time. The violin keeps arguing with the bow.', 'The violin plays a very sad piece about having to be put back in its case.'] });
    var Tb = TUBA; shadowOn(g, 9.1, 3.6, 16, 7);
    box(g, 8.85, 3.35, 9.35, 3.85, 0, 8, '#6a4a2a', '#4a3018', '#3a2410');
    var tp = P(9.1, 3.6, 8); disc(g, tp[0], tp[1] - 14, 9, 13, OUT); disc(g, tp[0], tp[1] - 14, 8, 12, '#d8a830'); disc(g, tp[0] - 2, tp[1] - 18, 4, 5, '#f4d070');
    disc(g, tp[0] + 7, tp[1] - 32, 9, 4, OUT); disc(g, tp[0] + 7, tp[1] - 32, 8, 3, '#e8b840'); disc(g, tp[0] + 7, tp[1] - 32, 5, 2, '#3a2410');                       // the bell, turned up
    R(g, tp[0] + 3, tp[1] - 30, 5, 6, OUT); R(g, tp[0] + 4, tp[1] - 29, 3, 5, '#d8a830'); R(g, tp[0] - 7, tp[1] - 16, 2, 2, '#a87a20'); R(g, tp[0] - 7, tp[1] - 12, 2, 2, '#a87a20');
    art.tubaAt = [tp[0] + 7, tp[1] - 34];
    var tr2 = rect3(Tb.x0, Tb.y0, Tb.x1, Tb.y1, 0, 46, 2);
    art.eggs['music-shy-tuba'] = { sx: tp[0] + 14, sy: tp[1] - 40 };
    add({ x: tr2.x, y: tr2.y, w: tr2.w, h: tr2.h, egg: 'music-shy-tuba', fn: function (sc) { if (sc.mu) sc.mu.tubaQuiet = 6000; }, text: 'The tuba goes completely silent the moment you look at it. Look away, and a small, hopeful "oompah" floats out of the bell. Look back: silence, and the faintest blush of brass.' });
    var Dm = DRUMS; shadowOn(g, 8.95, 6.0, 22, 9);
    var bd0 = P(9.15, 6.05, 0); disc(g, bd0[0], bd0[1] - 13, 12, 12, OUT); disc(g, bd0[0], bd0[1] - 13, 11, 11, '#a8433f'); disc(g, bd0[0], bd0[1] - 13, 8, 8, '#f4ead0'); disc(g, bd0[0], bd0[1] - 13, 2, 2, '#f2c44e');
    var sn = P(8.6, 5.75, 0); R(g, sn[0] - 1, sn[1] - 16, 1, 16, OUT); disc(g, sn[0], sn[1] - 19, 7, 3, OUT); R(g, sn[0] - 7, sn[1] - 19, 15, 5, '#c8c8d8'); disc(g, sn[0], sn[1] - 19, 6, 2, '#f4f4f8'); disc(g, sn[0], sn[1] - 14, 7, 2, OUT);
    var cy0 = P(9.4, 5.55, 0); R(g, cy0[0], cy0[1] - 34, 1, 34, OUT); disc(g, cy0[0], cy0[1] - 35, 9, 2, '#a87a20'); disc(g, cy0[0], cy0[1] - 35, 7, 1, '#f2c44e');
    art.drumAt = [sn[0], sn[1] - 22];
    var dr = rect3(Dm.x0, Dm.y0, Dm.x1, Dm.y1, 0, 40, 2);
    add({ x: dr.x, y: dr.y, w: dr.w, h: dr.h, texts: ['The drums, keeping time all on their own. They are very proud of it. They are slightly fast.', 'A drum kit with a note pinned to the big drum: "BOOM (gently)".'] });
    // ---- chairs and music stands for the rehearsal
    art.pieces = {}; art.boxes = {}; art.standPts = [];
    function standDraw(q, x, y, n) { var b = P(x, y, 0), t = P(x, y, 24); R(q, b[0] - 4, b[1] - 1, 9, 2, OUT); R(q, t[0], t[1], 1, 24, OUT); R(q, t[0] - 7, t[1] - 7, 15, 8, OUT); R(q, t[0] - 6, t[1] - 6, 13, 6, '#f4ead0'); for (var j = 0; j < 3; j++) R(q, t[0] - 5, t[1] - 5 + j * 2, 11, 1, '#a89a84'); return [t[0], t[1] - 8]; }
    MSTOOLS.forEach(function (s, n) {
      art.standPts.push(standDraw(g, MSTANDS[n][0], MSTANDS[n][1], n));
      NOSH = true; var pl = layer(); stool(pl.g, s.sx, s.sy, '#c8484a', '#7a2232'); NOSH = false;
      art.pieces['stool' + n] = pl.c; art.boxes['stool' + n] = { b: [s.sx - 0.28, s.sy - 0.22, s.sx + 0.28, s.sy + 0.22], dep: [s.sx + 0.28, s.sy + 0.22] };
      stool(g, s.sx, s.sy, '#c8484a', '#7a2232');
    });
    var sr0 = { x: art.standPts[1][0] - 8, y: art.standPts[1][1] - 2, w: 16, h: 30 };
    add({ x: sr0.x, y: sr0.y, w: sr0.w, h: sr0.h, text: function (sc) { return isNight(sc) ? 'On the music stand, a cricket in a tiny bow tie, waiting for its moment.' : 'A music stand with a piece called "Etude for Nervous Tuba". It is mostly rests.'; } });
    // ---- the door and its plaque
    var dA = P(0.05, (DOOR.u + DOOR.w) / 16, 0), dB = P(0.05, DOOR.u / 16, 0), dT = P(0.05, DOOR.u / 16, 55);
    var pl2 = plaqueCanvas(['STAIRS'], GOLDH), pc = P(0.05, (DOOR.u + DOOR.w / 2) / 16, 62); g.drawImage(pl2, Math.round(pc[0] - pl2.width / 2), Math.round(pc[1] - pl2.height / 2));
    art.statics.unshift({ id: 'stair-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'staircase', 'The door back to the Great Staircase.', (dA[0] + dB[0]) / 2, dT[1]); } });
    var st0 = wallRect('R', 28, 66, 22, 86), cab = wallRect('R', 110, 152, 20, 80), sg = wallRect('L', 60, 98, 48, 78);
    add({ x: st0.x, y: st0.y, w: st0.w, h: st0.h, texts: ['A lute, a horn and a recorder on pegs, under a long stave of notes. The last bar is just a very big, very hopeful rest.', 'The horn on the peg toots softly when somebody walks past. It says it is a greeting. It is a complaint.'] });
    add({ x: cab.x, y: cab.y, w: cab.w, h: cab.h, texts: ['Pigeon-holes full of sheet music, filed by mood: "JOLLY", "SAD", "SAD BUT JOLLY", and "TUBA".', 'One pigeon-hole is labelled "THAT ONE AGAIN". It is the fullest.'] });
    add({ x: sg.x, y: sg.y, w: sg.w, h: sg.h, texts: ['A sign: "NO TUBA SOLOS". Underneath, in pencil, very small: "(unless nobody is looking)".', 'The sign has been taken down and put back up eleven times. The tuba denies everything.'] });
    L.finishKit(K); cfg.art = art; return art;
  }

  // ------------------------------------------------------------------ overlays: the window (day, dusk, night), the door ajar, the light shaft
  function overlays(cfg) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {}, runes = cfg.short === 'runes';
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = 16, u0 = 70, v0 = 34, k, v, night = kind === 'night', dusk = kind === 'dusk';
      for (k = 0; k < 32; k++) {
        var dx = k + 0.5 - r, topv = v0 + 45 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
        for (v = v0; v < topv; v++) {
          var f = (v - v0) / 45, vv = v - v0, col = night ? mix('#1a1a40', '#2a2a60', f) : dusk ? mix('#f0a070', '#6a4a9a', f) : mix('#e8f4ff', '#7ab8ec', f);
          if (runes) {           // a lone tower on a hill, with a lit window at the top
            if (vv < 7) col = night ? '#1e1a3e' : dusk ? '#5a4a6a' : '#7a9a6a';
            else if (vv < 30 && k > 12 && k < 18) col = night ? '#2a2650' : dusk ? '#6a5a7a' : '#a8a0b8';
            if (night && vv > 24 && vv < 27 && k > 13 && k < 17) col = '#ffd070';
          } else {               // academy roofs and the bell tower
            if (vv < 10) col = night ? (((k + vv) & 1) ? '#2a2650' : '#24204a') : dusk ? '#7a5a6a' : (((k + vv) & 1) ? '#b06a5a' : '#a05a4a');
            else if (vv < 34 && k > 20 && k < 27) col = night ? '#2a2650' : dusk ? '#6a5a7a' : '#c8b8a0';
            if (vv > 24 && vv < 29 && k > 22 && k < 25) col = night ? '#ffd070' : '#5a4a3a';
          }
          var lead = (v === v0 + 22 && k > 0) || k === 15 || k === 16 || ((k + v) % 16 === 0 && v > v0 + 23) || ((k - v + 96) % 16 === 0 && v > v0 + 23);
          R(g, u0 + k, WH - v, 1, 1, lead ? (night ? '#2a2038' : '#6a5a50') : col);
        }
      }
      if (night) { disc(g, u0 + 8, WH - (v0 + 38), 3, 3, '#fff2c0'); for (k = 0; k < 8; k++) R(g, u0 + 3 + k * 4, WH - (v0 + 30 + (k * 5) % 9), 1, 1, '#fff6d8'); }
      else if (dusk) disc(g, u0 + 22, WH - (v0 + 30), 4, 3, '#ffd070'); else for (k = 0; k < 3; k++) R(g, u0 + 4 + k * 10, WH - (v0 + 36 + (k * 3) % 5), 8, 1, 'rgba(255,255,255,0.85)');
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = DOOR.u, ow = DOOR.w;
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#4a3a4a'); R(dw.g, hu + 4, WH - 40, ow - 8, 38, '#8a7a8a'); R(dw.g, hu + 7, WH - 34, ow - 14, 30, '#f2c44e'); R(dw.g, hu + 9, WH - 28, 4, 4, '#fff0b0');
    R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + ow - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, ow, 2, '#4a2c1c');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH);
    poly(S2.g, [P(4.4, 0, 79), P(6.4, 0, 79), P(8.3, 3.7, 0), P(5.9, 3.9, 0)], runes ? 'rgba(210,200,255,0.26)' : 'rgba(255,230,170,0.30)');
    out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people and their spots
  function lk(key, skin, hair, dress, shawl, o) {
    o = o || {};
    return L.prep({ key: key, skin: skin, hair: hair, dress: dress, shawl: shawl, apron: o.apron || null, shoe: 0x3a2a30, hat: o.hat || dress, kerchief: !!o.kerchief, short: o.short != null ? o.short : !o.kerchief, glasses: !!o.glasses, pin: 0xf2c44e, sprig: o.sprig || 0x9a7ac8, eye: 0x2b1c30 });
  }
  function inClass(t, from, to) { return t >= from && t < to; }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  var RU = {
    door: { x: 0.7, y: 7.25, face: 'left' }, entry: { x: 1.9, y: 7.05 }, hub: { x: 3.6, y: 6.2 }, aisle: { x: 2.9, y: 3.5 },
    stool0: { x: 4.1, y: 4.7, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] }, stool1: { x: 6.0, y: 4.7, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] }, stool2: { x: 7.9, y: 4.7, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] },
    board: { x: 3.4, y: 1.9, face: 'up', anim: 'idle', wait: [5000, 8000] }, lecture: { x: 5.2, y: 2.2, face: 'down', anim: 'idle', wait: [6000, 9000] },
    tdesk: { x: 3.0, y: 1.0, face: 'left', anim: 'read', wait: [6000, 9000] }, books: { x: 0.95, y: 2.25, face: 'left', anim: 'reach', wait: [3800, 5200] },
    circle: { x: 6.4, y: 6.5, face: 'up', anim: 'weave', wait: [5000, 8000] }, tablets: { x: 8.3, y: 1.1, face: 'up', anim: 'read', wait: [4500, 6500] }, sill: { x: 6.0, y: 1.2, face: 'up', anim: 'idle', wait: [4000, 6000] }
  };
  var MU = {
    door: { x: 0.7, y: 7.25, face: 'left' }, entry: { x: 1.9, y: 7.05 }, hub: { x: 3.4, y: 6.5 }, aisle: { x: 2.4, y: 3.0 },
    stool0: { x: 3.3, y: 4.65, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] }, stool1: { x: 5.0, y: 5.05, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] }, stool2: { x: 6.7, y: 4.65, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] },
    podium: { x: POD[0], y: POD[1], face: 'down', anim: 'juggle', wait: [7000, 10000] }, piano: { x: 1.2, y: 4.15, face: 'left', anim: 'brew', wait: [5000, 8000] },
    booth: { x: 1.0, y: 2.5, face: 'up', anim: 'idle', wait: [4000, 6000] }, harp: { x: 8.15, y: 1.75, face: 'right', anim: 'reach', wait: [4000, 6000] },
    violin: { x: 6.8, y: 1.5, face: 'up', anim: 'reach', wait: [4000, 6000] }, tuba: { x: 8.1, y: 3.6, face: 'right', anim: 'reach', wait: [3800, 5200] }, drums: { x: 7.7, y: 6.0, face: 'right', anim: 'brew', wait: [5000, 7000] }
  };
  var WSTEP = 0.25, WRAD = 0.24, WALK = {};
  function bx(b) { return { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }; }
  var WALK_DEF = {
    runes: {
      blocks: [bx(TDESK)].concat(DESKS.map(bx), DESKS.map(function (d) { return { x0: d.sx - 0.28, y0: d.sy - 0.22, x1: d.sx + 0.28, y1: d.sy + 0.22 }; }), [{ x0: 0, y0: 0.4, x1: 0.55, y1: 3.0 }, { x0: 0, y0: 2.95, x1: 0.5, y1: 3.4 }]),
      seats: { stool0: [4.1, 5.25], stool1: [6.0, 5.25], stool2: [7.9, 5.25] }
    },
    music: {
      blocks: [bx(BOOTH), bx(PIANO), bx(HARP), bx(VSTAND), bx(TUBA), bx(DRUMS)].concat(MSTOOLS.map(function (s) { return { x0: s.sx - 0.28, y0: s.sy - 0.22, x1: s.sx + 0.28, y1: s.sy + 0.22 }; }), MSTANDS.map(function (s) { return { x0: s[0] - 0.18, y0: s[1] - 0.15, x1: s[0] + 0.18, y1: s[1] + 0.15 }; })),
      seats: { stool0: [3.3, 5.2], stool1: [5.0, 5.6], stool2: [6.7, 5.2] }
    }
  };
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
    var W = { blocks: WALK_DEF[short].blocks, seats: WALK_DEF[short].seats, spots: {}, edges: {}, named: {} }, k, i, j;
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
      // 0) safety net: nobody ever stands inside furniture (seats excepted) - ease them out to the nearest edge
      if (wVisible(v) && !/^(stool|bale)/.test(v.at || '') && !/^(stool|bale)/.test((v.path && v.path[0]) || '')) {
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
        var push = Math.min(0.05, 0.52 - dd0) * (wStill(u) || !wStill(v) ? 1 : 0.5), nx = v.x + ddx / dd0 * push, ny = v.y + ddy / dd0 * push;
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
        if (!atTarget) { var rp = wPlan(W, v.at, tgt, wObs(sc, v)); if (rp && rp.length) { var keep = v.path; v.path = rp; var nb = wBlocker(sc, v, rp); v.path = keep; if (!nb) { wGo(v, rp); return; } } }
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
  }
  var RUNES_PEOPLE = [
    { name: 'Prof. Quillon Ashgrave', role: 'Runes and Riddles teacher', look: lk('cls-ru-t', 0xe8c4a0, 0xc8c4bc, 0x6a5038, 0xc8a870, { glasses: true, hat: 0x4a3828 }), from: 0.28, to: 0.72, mine: null, pool: ['lecture', 'board', 'tdesk', 'books', 'circle', 'tablets', 'aisle'],
      acts: { lecture: 'Asking a question about a question', board: 'Chalking a riddle', tdesk: 'Marking answers (with more questions)', books: 'Looking for a book that is looking for him', circle: 'Standing in the rune circle, thinking very loudly', tablets: 'Reading the rune tablets', aisle: 'Wandering between the desks' },
      lines: { lecture: ['Who among you has read the chapter? And who among you has merely held it?', 'If a rune falls silent in an empty classroom, does it still know the answer?'], board: ['What is written upside down? And why have you all tilted your heads?', 'Is a riddle without an answer a riddle, or just a rude question?'], tdesk: ['Why is every answer on this paper "a candle"? Is it always a candle? Is it ever?', 'Who wrote "I don\'t know" here? Was it honest? Was it brave?'], books: ['Where is the book of answers? Did someone shelve it under Q?', 'Have you seen a small E? About so high? Sulking?'], circle: ['Can you hear it? Can you hear what it is asking you?', 'What do the runes want? Do they know? Do I?'], tablets: ['Who? What? Why are you still here? Is it not lunch?'], aisle: ['Is that your answer? Is it your final answer? Are you sure it is not a candle?'], arrive: ['Shall we begin? Have we not already begun?'], click: ['Why have you come to Runes and Riddles? Was it on purpose?', 'Do you have a question? Or does the question have you?'], leave: ['Class dismissed? Or simply... paused?'] } },
    { name: 'Wren Marlow', role: 'Runes student', look: lk('cls-ru-1', 0xf2ceac, 0x5a3a22, 0x3a2e68, 0xc8b8ff, {}), from: 0.30, to: 0.70, mine: 'stool0', pool: ['board', 'books', 'circle'],
      acts: { stool0: 'Asking her desk a riddle', board: 'At the board', books: 'At the bookcase', circle: 'In the rune circle' }, lines: { stool0: ['My desk says the answer is "a candle". Again.', 'I asked it what has a neck but no head. It said "you".'], board: ['I am tilting my head. Everyone is tilting their heads.'], books: ['There is a vowel back here. It told me to go away.'], circle: ['It whispered "why" at me. Just "why".'], arrive: ['Morning! Mind the circle. It asks things.'], click: ['The trick with riddles is to say "a candle" until it is right.'], leave: ['Bye! Do not ask the doorway anything.'] } },
    { name: 'Odo Finch', role: 'Runes student', look: lk('cls-ru-2', 0xdcae86, 0x2a2018, 0x4e6394, 0xb8c8e8, { glasses: true }), from: 0.31, to: 0.71, mine: 'stool1', pool: ['board', 'tablets', 'circle'],
      acts: { stool1: 'Saying please to a sulking desk', board: 'At the board', tablets: 'Copying a rune', circle: 'In the rune circle' }, lines: { stool1: ['My desk will not talk to me. I have been told to say please. I am working up to it.', 'Please? ... It glowed! It said "candle"!'], board: ['I copied the riddle down. Then I copied it upside down. To be safe.'], tablets: ['This one says WHO. That one says WHAT. That one says I should be at lunch.'], circle: ['I thought a question and it thought one back. Rude.'], arrive: ['Is my desk still sulking?'], click: ['Never ask a rune "how are you". It will tell you. For an hour.'], leave: ['See you. Bye, desk. (It did not say bye.)'] } },
    { name: 'Saffi Brook', role: 'Runes student', look: lk('cls-ru-3', 0xc8946a, 0x1c1018, 0x3f7a78, 0xb8e0d8, { kerchief: true }), from: 0.29, to: 0.69, mine: 'stool2', pool: ['books', 'sill', 'circle'],
      acts: { stool2: 'Solving a riddle in rhyme', books: 'At the bookcase', sill: 'Looking out at the tower', circle: 'In the rune circle' }, lines: { stool2: ['My desk only rhymes. Nothing rhymes with orange. We are stuck.', 'The answer is "footsteps". The desk wants it in verse.'], books: ['The books are filed by answer. I need the one filed under "I don\'t know".'], sill: ['There is a tower on the hill with one window lit. Who lives there? (Do not tell the professor I asked a question.)'], circle: ['The circle is warm. I think it likes me. I think it is a question.'], arrive: ['Hello! Has anyone found orange a rhyme?'], click: ['Runes are like riddles that stayed up late.'], leave: ['Bye! Sporange. No. That is not a word.'] } },
    { name: 'Juno Thatch', role: 'Runes student', look: lk('cls-ru-4', 0xf9d8b6, 0xc8783a, 0x6a4aa8, 0xe8d8b0, {}), from: 0.32, to: 0.68, mine: null, pool: ['books', 'board', 'circle', 'tablets', 'sill', 'aisle'],
      acts: { books: 'Hunting for the lost vowel', board: 'At the board', circle: 'Trying the rune circle', tablets: 'Rubbing a rune tablet', sill: 'At the window', aisle: 'Between the desks' }, lines: { books: ['E? Are you back there? The rune misses you. RDDL is not a word.'], board: ['I wrote "a candle" on the board. The board added "(no)".'], circle: ['I stood in the circle and it asked me if I had done my homework. Uncanny.'], tablets: ['Rubbing a rune for luck. It said "ow".'], sill: ['A tower, a hill, a cloud shaped like a question mark. This school has a theme.'], aisle: ['No seat for me. I am the riddle. Where is my chair?'], arrive: ['Morning! I am standing. I am always standing. Nobody knows why.'], click: ['I came for Charms and walked through the wrong arch. Now I am in too deep.'], leave: ['Bye! If you see a vowel, tell it we are sorry.'] } }
  ];
  var MUSIC_PEOPLE = [
    { name: 'Maestra Lyra Bellweather', role: 'Music teacher', look: lk('cls-mu-t', 0xf0c8a8, 0x2a1a22, 0x7a2232, 0xf2c44e, { hat: 0x4a1420 }), from: 0.28, to: 0.72, mine: null, pool: ['podium', 'podium', 'piano', 'aisle', 'harp', 'violin'],
      acts: { podium: 'Conducting the room', piano: 'At the piano', aisle: 'Listening very closely', harp: 'Tuning the harp', violin: 'Making peace between the violin and its bow' },
      lines: { podium: ['And... from the top! The TOP. Tuba, that is the bottom.', 'Lovely! Lovely! Drums, we are a lullaby, not a stampede.'], piano: ['Middle C. Find it. Love it. Return to it.', 'Which key is the duck? I do not know either. It is a mystery we live with.'], aisle: ['Breathe from the toes. All the way up from the toes.'], harp: ['Hush now, harp. You will get your solo.'], violin: ['You are both wonderful. Now play together, or neither of you plays at all.'], arrive: ['Good morning, musicians! Instruments, wake up. Tuba, I can see you pretending.'], click: ['Music is just very organised noise. With feelings.', 'Welcome! Do sit. Mind the drums; they bite the beat.'], leave: ['Beautiful. Mostly. Put the tuba to bed gently.'] } },
    { name: 'Rook Tamberlane', role: 'Music student', look: lk('cls-mu-1', 0xdcae86, 0x3a2a22, 0x4e6394, 0xb8c8e8, {}), from: 0.30, to: 0.70, mine: 'stool0', pool: ['booth', 'drums', 'tuba'],
      acts: { stool0: 'Sight-reading', booth: 'Queueing for the practice booth', drums: 'Keeping the drums company', tuba: 'Trying not to look at the tuba' }, lines: { stool0: ['This piece is mostly rests. I am very good at rests.', 'Bar twelve. The bar where I get lost.'], booth: ['Somebody has been in the booth for an hour. Same four notes.'], drums: ['The drums do not need me. They just like the company.'], tuba: ['If I look at it, it stops. So I am looking at the ceiling. Very musically.'], arrive: ['Morning! Has the tuba played yet?'], click: ['I play the triangle. It is harder than it looks. It looks very easy.'], leave: ['Bye! Do not clap at the booth.'] } },
    { name: 'Melly Coombe', role: 'Music student', look: lk('cls-mu-2', 0xf2ceac, 0xb8502a, 0xa8433f, 0xf4e0c8, { kerchief: true }), from: 0.31, to: 0.71, mine: 'stool1', pool: ['harp', 'piano', 'violin'],
      acts: { stool1: 'Singing scales', harp: 'Humming with the harp', piano: 'At the piano', violin: 'Listening to the violin argue' }, lines: { stool1: ['Do, re, mi... the harp is doing it too. It always does it too.', 'I sang a high note and the window hummed.'], harp: ['It hums along with everything. I sneezed. It hummed that.'], piano: ['I found the duck key! No. That was me.'], violin: ['The violin wants to play fast. The bow wants to play sad. Classic.'], arrive: ['Morning! Mi mi mi mi.'], click: ['Singing is just talking with confidence.'], leave: ['Goodbye-e-e-e! (That was a scale.)'] } },
    { name: 'Tobin Ashlock', role: 'Music student', look: lk('cls-mu-3', 0xc8946a, 0x1c1018, 0x3f7a3a, 0xd8c898, { glasses: true }), from: 0.29, to: 0.69, mine: 'stool2', pool: ['tuba', 'drums', 'booth'],
      acts: { stool2: 'Counting rests', tuba: 'Sneaking up on the tuba', drums: 'At the drums', booth: 'At the practice booth' }, lines: { stool2: ['Rest. Rest. Rest. Note! Rest.', 'I have a solo. It is one note. I have practised it for a month.'], tuba: ['If I walk past backwards, it plays. It played! It saw me. It stopped.'], drums: ['Slightly fast. Always slightly fast. It is their whole personality.'], booth: ['Who is in the booth? Is it the tuba? Is it hiding?'], arrive: ['Morning. I have brought earplugs and hope.'], click: ['A rest is still music. Maestra says. I believe her.'], leave: ['Right. Rest. Rest. Gone.'] } },
    { name: 'Posy Larkin', role: 'Music student', look: lk('cls-mu-4', 0xf9d8b6, 0xe8c070, 0x6a4aa8, 0xe8e0ff, {}), from: 0.32, to: 0.68, mine: null, pool: ['booth', 'harp', 'violin', 'drums', 'piano', 'aisle'],
      acts: { booth: 'Waiting for the practice booth', harp: 'Plucking the harp', violin: 'Holding the violin\'s bow still', drums: 'Turning the drums down', piano: 'Looking for the duck key', aisle: 'Wandering with a recorder' }, lines: { booth: ['Hello? Are you nearly done in there? It is the same four notes.'], harp: ['I plucked one string and it hummed me a whole song.'], violin: ['The bow is calmer now. The violin is sulking.'], drums: ['Shh. Shhh. They went faster.'], piano: ['Not this one. Not this one. QUACK. Found it.'], aisle: ['I play the recorder. Everyone is very brave about it.'], arrive: ['Morning! I am first in line for the booth. I am always first in line.'], click: ['I want to play the tuba. The tuba will not let anyone watch.'], leave: ['Bye! The booth is free! No it is not.'] } }
  ];
  function personFor(def, spec, W) {
    var spots = {}, edges = {}, k; for (k in W.spots) { var q = W.spots[k]; spots[k] = { x: q.x, y: q.y, face: q.face, anim: q.anim, z: q.z, wait: q.wait, act: spec.acts[k] }; } for (k in W.edges) edges[k] = W.edges[k].slice();
    return {
      name: spec.name, role: spec.role, look: spec.look, leaveAct: 'Heading off to lunch', awayAct: 'Not in class (the room is quiet)',
      present: function (t) { return inClass(t, spec.from, spec.to); },
      start: function () { return spec.mine || spec.pool[0]; },
      spots: spots, edges: edges,
      next: function (at) {
        if (spec.mine) return (at === spec.mine && Math.random() < 0.4) ? pick(spec.pool) : spec.mine;
        return pick(spec.pool.filter(function (s) { return s !== at; }));
      },
      lines: spec.lines
    };
  }

  // ------------------------------------------------------------------ registering the rooms
  var RUNES = {
    key: 'class-runes', short: 'runes', title: 'Runes and Riddles', sub: 'Every answer is a question. Every desk has opinions', subClosed: 'Quiet. Something flutters over the rune circle',
    windowLine: function (t) { var n = L.nightOf(t); return n.night > 0.55 ? 'A tower on a far hill with one lit window. Nobody knows who lives there. That is, everyone agrees, the point.' : n.dusk > 0.4 ? 'The sky goes violet. A cloud drifts past shaped exactly like a question mark. It is not a coincidence. Nothing here is.' : 'Green hills, a lone tower, a long sky. A crow on the sill looks at you and tilts its head, as if it has a riddle too.'; }
  };
  var MUSIC = {
    key: 'class-music', short: 'music', title: 'The Music Room', sub: 'The instruments rehearse whether you are here or not', subClosed: 'Quiet. A cricket is tuning up',
    windowLine: function (t) { var n = L.nightOf(t); return n.night > 0.55 ? 'The bell tower in moonlight. The bell is asleep. It snores in B flat.' : n.dusk > 0.4 ? 'The roofs glow orange. The bell tower rings six, then a seventh, quieter, as if it was not sure.' : 'Academy roofs and the old bell tower. Somebody on the roof is practising the trumpet and the pigeons are leaving.'; }
  };
  function reg(cfg, paintFn, SPOTS, SPECS, buildFn, tickFn, ambKey) {
    var T0 = 'gwi-' + cfg.key + '-', W = WALK[cfg.short] = makeWalk(cfg.short, SPOTS, {});
    GW.Interior.addRoom({
      key: cfg.key, geom: GEOM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
      zonePoly: function () { return null; },
      title: cfg.title, sub: cfg.sub, subClosed: cfg.subClosed,
      paint: function () { return paintFn(cfg); }, overlays: function () { return overlays(cfg); },
      closed: function (sc, t) { return L.nightOf(t).night > 0.5; },
      windowLine: cfg.windowLine,
      build: function (sc, art) { sc.classArt = art; buildFn(sc, art, T0); ambOn(sc, ambKey); },
      tick: function (sc, dt, t, time) { sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff(); walkTick(sc, W, dt, t); tickFn(sc, dt, t, time); },
      people: SPECS.map(function (s) { return personFor(cfg, s, W); })
    });
  }
  function addPieces(sc, art, T0) {
    var A = sc.A, cr = L.crisp;
    sc.boxes = Object.keys(art.pieces || {}).map(function (k) {
      cr(sc, T0 + 'pc-' + k, art.pieces[k]); var b = art.boxes[k];
      var im = A(sc.add.image(0, 0, T0 + 'pc-' + k).setOrigin(0, 0).setDepth(100 + (b.dep[0] + b.dep[1]) * 10));
      return { x0: b.b[0], y0: b.b[1], x1: b.b[2], y1: b.b[3], img: im };
    });
  }
  function sightAfter(sc, dt, id, on) { if (!on) { sc._seen = 0; return; } sc._seen = (sc._seen || 0) + dt; if (sc._seen > 1800 && !sc._sighted) { sc._sighted = true; try { L.sight(id); } catch (e) { /* optional */ } } }
  function hitList(list, ax, ay, hw, hh) { for (var n = 0; n < list.length; n++) { var im = list[n]; if (im.alpha > 0.3 && ax > im.x - hw && ax < im.x + hw && ay > im.y - hh && ay < im.y + hh) return im; } return null; }

  // ---- Runes: floating glyphs over the circle by day, rune-moths by night, desk runes pulsing
  function buildRunes(sc, art, T0) {
    var A = sc.A, cr = L.crisp;
    addPieces(sc, art, T0);
    cr(sc, T0 + 'glyph', glyphSheet()); sc.frames(sc.textures.get(T0 + 'glyph'), 4, 9, 11);
    cr(sc, T0 + 'moth', mothSheet()); sc.frames(sc.textures.get(T0 + 'moth'), 2, 11, 8);
    cr(sc, T0 + 'glow', glowC(14, '#b8a0ff', 0.6)); cr(sc, T0 + 'dglow', glowC(9, '#a890ff', 0.55));
    var c = art.circleAt; sc.ru = { glyphs: [], moths: [], mglow: [], dglow: [], cx: c[0], cy: c[1] };
    for (var i = 0; i < 4; i++) sc.ru.glyphs.push(A(sc.add.image(c[0], c[1] - 30, T0 + 'glyph', 'f' + i).setOrigin(0.5, 0.5).setDepth(4.6)));
    for (i = 0; i < 3; i++) { sc.ru.moths.push(A(sc.add.image(c[0], c[1] - 30, T0 + 'moth', 'f0').setOrigin(0.5, 0.5).setDepth(5000))); sc.ru.mglow.push(A(sc.add.image(c[0], c[1], T0 + 'glow').setOrigin(0.5, 0.5).setDepth(5220).setBlendMode(ADDM()).setAlpha(0))); }
    art.deskPts.forEach(function (p) { sc.ru.dglow.push(A(sc.add.image(p[0], p[1] - 2, T0 + 'dglow').setOrigin(0.5, 0.5).setDepth(5220).setBlendMode(ADDM()).setAlpha(0))); });
    sc.dyn.push(function (ax, ay) {
      var m = hitList(sc.ru.moths, ax, ay, 9, 8); if (!m || !isNight(sc)) return null;
      return { kind: 'static', s: { x: m.x - 6, y: m.y - 10, w: 12, h: 6, kind: 'parch', text: function () { try { L.sight('rune-moth'); } catch (e) { /* optional */ } return pick(['A rune-moth: pale wings, each marked with a tiny glowing rune. It circles the floor-runes all night, reading them over and over, like a favourite book.', 'The rune-moth lands on your sleeve and its wing-rune spells "?" Then it flutters back to the circle. It had a question. It decided to keep it.']); } } };
    });
  }
  function tickRunes(sc, dt, t, time) {
    var ru = sc.ru, nk = night01(t), night = nk > 0.5, k;
    ru.glyphs.forEach(function (gl, n) {
      var a = time / 2600 + n * 1.5708, x = ru.cx + Math.cos(a) * 30, y = ru.cy - 26 + Math.sin(a) * 11 + Math.sin(time / 500 + n) * 2;
      gl.setPosition(Math.round(x), Math.round(y)); gl.setAlpha(night ? 0.35 : 0.85 + 0.15 * Math.sin(time / 300 + n)); gl.setDepth(y > ru.cy - 26 ? 5000 : 4.6);
    });
    ru.moths.forEach(function (m, n) {
      var a = time / (900 + n * 170) + n * 2.1, r = 22 + n * 8 + Math.sin(time / 700 + n) * 4, x = ru.cx + Math.cos(a) * r * 1.6, y = ru.cy - 22 - n * 7 + Math.sin(a) * r * 0.55 + Math.sin(time / 120 + n) * 1.5;
      m.setPosition(Math.round(x), Math.round(y)); m.setFrame('f' + (Math.floor(time / 110 + n) % 2)); m.setAlpha(night ? 1 : 0);
      ru.mglow[n].setPosition(Math.round(x), Math.round(y)); ru.mglow[n].setAlpha(night ? 0.45 + 0.2 * Math.sin(time / 200 + n) : 0);
    });
    for (k = 0; k < ru.dglow.length; k++) ru.dglow[k].setAlpha((night ? 0.55 : 0.18) * (0.6 + 0.4 * Math.sin(time / (k === 1 ? 1400 : 700) + k * 2)) * (k === 1 && !night ? 0.3 : 1));
    sightAfter(sc, dt, 'rune-moth', night);
  }

  // ---- Music: notes drifting from the instruments, the violin's bow, drumsticks, the metronome, the shy tuba, the chord-cricket at night
  function buildMusic(sc, art, T0) {
    var A = sc.A, cr = L.crisp;
    addPieces(sc, art, T0);
    cr(sc, T0 + 'note', noteSheet()); sc.frames(sc.textures.get(T0 + 'note'), 3, 8, 10);
    cr(sc, T0 + 'pend', pendulumSheet()); sc.frames(sc.textures.get(T0 + 'pend'), 5, 11, 14);
    cr(sc, T0 + 'bow', bowSheet()); sc.frames(sc.textures.get(T0 + 'bow'), 3, 18, 8);
    cr(sc, T0 + 'sticks', sticksSheet()); sc.frames(sc.textures.get(T0 + 'sticks'), 2, 14, 10);
    cr(sc, T0 + 'cricket', cricketSheet()); sc.frames(sc.textures.get(T0 + 'cricket'), 2, 14, 9);
    cr(sc, T0 + 'glow', glowC(12, '#ffd890', 0.55));
    var mu = sc.mu = { notes: [], tubaQuiet: 0, metT: 0, chordT: 3000, hum: 0, met: A(sc.add.image(art.metAt[0], art.metAt[1] - 1, T0 + 'pend', 'f2').setOrigin(0.5, 1).setDepth(4.4)),
      bow: A(sc.add.image(art.bowAt[0], art.bowAt[1], T0 + 'bow', 'f1').setOrigin(0.5, 0.5).setDepth(4.4)), sticks: A(sc.add.image(art.drumAt[0] + 6, art.drumAt[1] - 2, T0 + 'sticks', 'f0').setOrigin(0.5, 1).setDepth(4.4)) };
    var sp = art.standPts[1]; mu.cricket = A(sc.add.image(sp[0] + 1, sp[1] + 1, T0 + 'cricket', 'f0').setOrigin(0.5, 1).setDepth(4.7));
    mu.cglow = A(sc.add.image(sp[0], sp[1] - 3, T0 + 'glow').setOrigin(0.5, 0.5).setDepth(5220).setBlendMode(ADDM()).setAlpha(0));
    for (var i = 0; i < 10; i++) mu.notes.push({ im: A(sc.add.image(0, 0, T0 + 'note', 'f' + (i % 3)).setOrigin(0.5, 1).setDepth(5000).setAlpha(0)), life: 0 });
    mu.spawn = function (x, y) { for (var n = 0; n < mu.notes.length; n++) { var q = mu.notes[n]; if (q.life <= 0) { q.life = 2200; q.x = x; q.y = y; q.vx = (Math.random() - 0.5) * 0.012; q.ph = Math.random() * 6; q.im.setFrame('f' + ((Math.random() * 3) | 0)); return; } } };
    sc.dyn.push(function (ax, ay) {             // the harp hums along to every click once you have found it (never blocks the click)
      if (mu.harpOn || (L.S && L.S.eggDone && L.S.eggDone['music-harp-hums'])) mu.hum = 3;
      if (ax > art.tubaAt[0] - 22 && ax < art.tubaAt[0] + 14 && ay > art.tubaAt[1] - 8 && ay < art.tubaAt[1] + 46) mu.tubaQuiet = 6000;   // looked at: hush
      var cx = mu.cricket; if (isNight(sc) && ax > cx.x - 9 && ax < cx.x + 9 && ay > cx.y - 12 && ay < cx.y + 2) {
        return { kind: 'static', s: { x: cx.x - 6, y: cx.y - 14, w: 12, h: 6, kind: 'parch', text: function () { try { L.sight('chord-cricket'); } catch (e) { /* optional */ } mu.chordT = 0; mu.spawn(cx.x, cx.y - 10); mu.spawn(cx.x + 4, cx.y - 12); mu.spawn(cx.x - 4, cx.y - 11); return pick(['The chord-cricket lifts its wings and plays one perfect chord. Every instrument in the room sighs in its sleep. Then the cricket bows, very low, and waits for applause.', 'A cricket in a tiny bow tie. It only knows one chord. It is, to be fair, the best chord.']); } } };
      }
      return null;
    });
  }
  function tickMusic(sc, dt, t, time) {
    var mu = sc.mu, nk = night01(t), night = nk > 0.5, art = sc.classArt, k;
    // the metronome: brisk by day; at night it slows and slows, naps, and starts again
    mu.metT += dt; var cyc = night ? mu.metT % 26000 : 0, per = night ? 600 + cyc / 26000 * 4200 : 600;
    var phase = Math.sin((time / per) * Math.PI), fr = Math.max(0, Math.min(4, Math.round(2 + phase * 2)));
    if (night && cyc > 22000) fr = 2; mu.met.setFrame('f' + fr);
    if (night && cyc > 22000 && !mu.napped) { mu.napped = true; sc.puff(art.metAt[0] + 4, art.metAt[1] - 16, 'gwi-zzz', -10, 2400, 5245); } if (cyc < 1000) mu.napped = false;
    // instruments play by day
    var play = !night;
    mu.bow.setFrame('f' + (play ? Math.floor(time / 180) % 3 : 1)); mu.bow.setAlpha(1);
    mu.sticks.setFrame('f' + (play ? Math.floor(time / 230) % 2 : 1));
    mu.tubaQuiet = Math.max(0, mu.tubaQuiet - dt);
    mu.nT = (mu.nT || 0) - dt;
    if (mu.nT <= 0) {
      mu.nT = 700 + Math.random() * 700;
      if (play) { var r = Math.random(); if (r < 0.35) mu.spawn(art.harpAt[0] + (Math.random() - 0.5) * 14, art.harpAt[1]); else if (r < 0.6) mu.spawn(art.bowAt[0], art.bowAt[1] - 6); else if (r < 0.8 && mu.tubaQuiet <= 0) mu.spawn(art.tubaAt[0], art.tubaAt[1]); else mu.spawn(art.drumAt[0], art.drumAt[1] - 4); }
      if (mu.hum > 0) { mu.hum--; mu.spawn(art.harpAt[0] + (Math.random() - 0.5) * 10, art.harpAt[1] - 6); }
    }
    mu.notes.forEach(function (q) {
      if (q.life <= 0) { q.im.setAlpha(0); return; }
      q.life -= dt; var age = 2200 - q.life; q.x += q.vx * dt; q.im.setPosition(Math.round(q.x + Math.sin(age / 260 + q.ph) * 3), Math.round(q.y - age * 0.018)); q.im.setAlpha(Math.min(1, q.life / 600) * Math.min(1, age / 200));
    });
    // the chord-cricket: hidden by day, on the middle music stand at night
    mu.chordT += dt; var playing = night && mu.chordT < 1400;
    mu.cricket.setAlpha(night ? 1 : 0); mu.cricket.setFrame(playing || (night && Math.floor(time / 4000) % 3 === 0) ? 'f1' : 'f0'); mu.cglow.setAlpha(playing ? 0.6 : 0);
    if (night && mu.chordT > 9000) { mu.chordT = 0; mu.spawn(mu.cricket.x, mu.cricket.y - 10); }
    if (night) { mu.zT = (mu.zT || 2500) - dt; if (mu.zT <= 0) { mu.zT = 3500 + Math.random() * 2500; sc.puff(art.tubaAt[0], art.tubaAt[1] - 4, 'gwi-zzz', -10, 2600, 5245); } }
    sightAfter(sc, dt, 'chord-cricket', night);
  }

  GW.Classrooms2 = { blocks: { 'class-runes': WALK_DEF.runes.blocks, 'class-music': WALK_DEF.music.blocks }, seats: { 'class-runes': WALK_DEF.runes.seats, 'class-music': WALK_DEF.music.seats } };
  reg(RUNES, paintRunes, RU, RUNES_PEOPLE, buildRunes, tickRunes, 'staircase');
  reg(MUSIC, paintMusic, MU, MUSIC_PEOPLE, buildMusic, tickMusic, 'guestroom');
})();
