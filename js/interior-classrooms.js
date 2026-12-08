/* Griffinwood Village - js/interior-classrooms.js (v16)
 * Two classrooms behind the sealed arches of the Great Staircase (the Staircase arches call GW.Interior.go('class-charms') / ('class-beasts')).
 * Both are noZone rooms registered with GW.Interior.addRoom(); each has a STAIRS door back to 'staircase' on the left wall.
 *  - 'class-charms' Charms: a blackboard that says FLOAT / LOWER LATER, three desks, a teacher desk with an inkwell and a rolled scroll, shelves of
 *                   brass charm-bells and teacups. DAY (about t 0.30 - 0.70): Professor Idris Aldermoor teaches, three students sit at the desks and
 *                   lift a teacup, a feather and a book. NIGHT: nobody is in, but five drowsy floating-candle "glimmers" drift in the rafters and
 *                   a self-tidying quill writes a note in the dark.
 *                   Eggs: 'charms-floating-teacup', 'charms-lesson-board', and the NIGHT-ONLY 'charms-midnight-quill'.
 *  - 'class-beasts' Beast-keeping: a straw pen with a moss-wyrm's nest, a perch with an owlet-cat, a feed bench with buckets, hay-bale seats, a feeding
 *                   chart. DAY: Warden Ysolde Fennimore teaches, three students feed and sketch. NIGHT: nobody is in, but the moss-wyrm and the
 *                   owlet-cat stay and sleep (sleeping poses only at night).
 *                   Eggs: 'beasts-feed-chart', 'beasts-welly-doorbell', and the NIGHT-ONLY 'beasts-snore-chorus'.
 * Audio (optional, fails soft): charms uses the 'staircase' ambience, beasts uses 'bedroom' (cleared on leaving).
 * Self-contained: needs only interior.js. All art, characters and jokes are original; nods live only in words.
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

  // ------------------------------------------------------------------ little sprites (frames side by side, drawn flat)
  function cv(w, h) { return mk(w, h); }
  function wyrmSheet() {            // moss-wyrm: 4 frames of 44x30: awake breathing x2, asleep breathing x2
    var W = 44, H = 30, S = cv(W * 4, H), g = S.g, f;
    var BD = '#3b7440', BM = '#5a9a4a', BL = '#86c060', BEL = '#dde8a8', MOSS = '#b4de78', MOSD = '#6a9a3a';
    for (f = 0; f < 4; f++) {
      var ox = f * W, asleep = f >= 2, br = f & 1, r = function (x, y, w, h, c) { R(g, ox + x, y, w, h, c); }, d = function (cx, cy, rx, ry, c) { disc(g, ox + cx, cy, rx, ry, c); };
      d(22, 25, 17, 7, OUT); d(22, 24, 16, 6, BD); d(22, 23, 15, 5, BM); d(22, 25, 12, 2, BEL);                              // the lower coil, belly lit
      d(23, 19 - br, 13, 5, OUT); d(23, 19 - br, 12, 4, BM); d(23, 17 - br, 10, 2, BL);                                       // upper coil, breathing
      d(37, 24, 4, 3, OUT); d(37, 24, 3, 2, BM); d(40, 21, 3, 3, OUT); d(40, 21, 2, 2, BM); d(41, 17, 2, 2, OUT); r(41, 17, 1, 2, BD); r(41, 15, 2, 1, BL);   // tail tip curling
      var k; for (k = 0; k < 11; k++) { var mx = 12 + ((k * 13) % 22), my = (k & 1 ? 12 : 14) + ((k * 5) % 4) - br; r(mx, my, 2, 1, MOSS); if (k % 3 === 0) r(mx + 1, my - 1, 1, 1, MOSD); }  // moss tufts on the back
      r(26, 11 - br, 6, 4, OUT); r(27, 12 - br, 4, 2, BL); r(31, 13 - br, 4, 3, OUT); r(31, 14 - br, 3, 1, BL);               // small leafy wings folded on the back
      if (!asleep) {
        d(15, 15 - br, 4, 7, OUT); d(15, 15 - br, 3, 6, BM); d(14, 13 - br, 2, 4, BL);                                        // neck, lifted
        d(11, 8 - br, 6, 5, OUT); d(11, 8 - br, 5, 4, BM); d(9, 7 - br, 3, 2, BL); r(4, 9 - br, 5, 3, OUT); r(5, 9 - br, 4, 2, BM); r(5, 11 - br, 3, 1, BEL);   // head and snout
        r(5, 8 - br, 1, 1, OUT); r(10, 6 - br, 3, 3, OUT); r(11, 6 - br, 2, 2, '#fff6d8'); r(12, 7 - br, 1, 1, OUT); r(10, 5 - br, 3, 1, BD);   // a big sleepy-wide eye and a nostril
        r(14, 3 - br, 2, 3, OUT); r(14, 3 - br, 1, 2, '#e8d8a0'); r(8, 3 - br, 2, 3, OUT); r(8, 3 - br, 1, 2, '#e8d8a0'); r(10, 4 - br, 4, 2, MOSS);   // little horns, a moss tuft crown
      } else {
        d(12, 20 - br, 7, 5, OUT); d(12, 20 - br, 6, 4, BM); d(10, 19 - br, 3, 2, BL); r(5, 21 - br, 5, 3, OUT); r(6, 21 - br, 4, 2, BM); r(6, 23 - br, 3, 1, BEL);  // head resting on the coil
        r(10, 19 - br, 4, 1, OUT); r(11, 20 - br, 2, 1, BD); r(15, 15 - br, 2, 3, OUT); r(15, 15 - br, 1, 2, '#e8d8a0'); r(8, 15 - br, 2, 3, OUT); r(8, 15 - br, 1, 2, '#e8d8a0'); r(10, 16 - br, 5, 2, MOSS);   // eye shut, horns, moss
        r(9, 22 - br, 1, 1, '#f08a9a');
      }
    }
    return S.c;
  }
  function owletSheet() {           // owlet-cat: 4 frames of 22x26: awake, blink, asleep, asleep (breath)
    var W = 22, H = 26, S = cv(W * 4, H), g = S.g, f;
    var FUR = '#b88a58', FURD = '#8a6038', FURL = '#d8aa78', CH = '#f0dcb0', FACE = '#f6e8c8', EYE = '#ffd23a', FT = '#e8b060';
    for (f = 0; f < 4; f++) {
      var ox = f * W, asleep = f >= 2, br = f === 3 ? 1 : 0, blink = f === 1, r = function (x, y, w, h, c) { R(g, ox + x, y, w, h, c); }, d = function (cx, cy, rx, ry, c) { disc(g, ox + cx, cy, rx, ry, c); };
      r(1, 23, 20, 2, OUT); r(1, 23, 20, 1, '#a8703c');                                                                   // the perch bar under its feet
      d(16, 18, 3, 4, OUT); d(16, 18, 2, 3, FURD); r(15, 17, 3, 1, FUR); r(15, 20, 3, 1, FUR);                           // striped tail hanging
      if (!asleep) {
        d(10, 16, 7, 7, OUT); d(10, 16, 6, 6, FUR); d(10, 18, 3, 4, CH); r(5, 14, 2, 6, FURD); r(14, 14, 2, 6, FURD); r(6, 13, 1, 2, FURL); r(8, 20, 1, 1, FURD); r(11, 21, 1, 1, FURD);   // body, chest, folded wings
        d(10, 8, 7, 6, OUT); d(10, 8, 6, 5, FUR); d(10, 9, 5, 4, FACE);                                                  // head and face disc
        poly(g, [[ox + 3, 7], [ox + 4, 0], [ox + 8, 3]], OUT); poly(g, [[ox + 4, 6], [ox + 4.5, 2], [ox + 7, 4]], FURD); poly(g, [[ox + 18, 7], [ox + 17, 0], [ox + 13, 3]], OUT); poly(g, [[ox + 17, 6], [ox + 16.5, 2], [ox + 14, 4]], FURD);
        r(4, 0, 1, 2, OUT); r(17, 0, 1, 2, OUT);                                                                         // ear tufts
        if (blink) { r(6, 9, 4, 1, OUT); r(12, 9, 4, 1, OUT); }
        else { d(7.5, 9, 3, 3, OUT); d(7.5, 9, 2, 2, EYE); r(7, 8, 2, 2, OUT); r(8, 8, 1, 1, '#fff'); d(13.5, 9, 3, 3, OUT); d(13.5, 9, 2, 2, EYE); r(13, 8, 2, 2, OUT); r(14, 8, 1, 1, '#fff'); }
        r(10, 11, 2, 2, OUT); r(10, 11, 2, 1, '#e08a3a'); r(10, 13, 1, 1, '#e8a0a0');                                   // little beak-nose
        r(7, 22, 2, 2, OUT); r(7, 22, 2, 1, FT); r(12, 22, 2, 2, OUT); r(12, 22, 2, 1, FT);                              // feet
      } else {
        d(10, 17 - br, 8, 6 + br, OUT); d(10, 17 - br, 7, 5 + br, FUR); d(10, 19, 4, 3, CH); r(4, 15, 2, 6, FURD); r(15, 15, 2, 6, FURD);   // a plump round sleeping body
        d(10, 11 - br, 6, 4, OUT); d(10, 11 - br, 5, 3, FUR); d(10, 12 - br, 4, 2, FACE);                                 // head tucked down into the shoulders
        poly(g, [[ox + 4, 9 - br], [ox + 4, 4 - br], [ox + 8, 7 - br]], OUT); poly(g, [[ox + 17, 9 - br], [ox + 17, 4 - br], [ox + 13, 7 - br]], OUT);
        r(5, 5 - br, 2, 3, FURD); r(15, 5 - br, 2, 3, FURD);                                                              // ears folded flat
        r(7, 12 - br, 3, 1, OUT); r(12, 12 - br, 3, 1, OUT); r(8, 13 - br, 1, 1, OUT); r(13, 13 - br, 1, 1, OUT);        // closed eyes, little smile-lines
        r(10, 14 - br, 2, 1, '#e08a3a');
      }
    }
    return S.c;
  }
  function glimmerSheet() {         // a floating drowsy candle: 4 frames of 9x15: lit, lit (flicker), lit (small), snuffed
    var W = 9, H = 15, S = cv(W * 4, H), g = S.g, f;
    for (f = 0; f < 4; f++) {
      var ox = f * W, r = function (x, y, w, h, c) { R(g, ox + x, y, w, h, c); };
      r(1, 6, 7, 9, OUT); r(2, 7, 5, 7, '#fff1d8'); r(5, 7, 2, 7, '#e6cfa8'); r(2, 7, 1, 3, '#ffffff'); r(2, 13, 5, 1, '#d8bf98'); r(6, 9, 1, 3, '#f6ecd0');       // body, shade, drip
      r(3, 9, 1, 1, f === 3 ? OUT : '#6a4a58'); r(5, 9, 1, 1, f === 3 ? OUT : '#6a4a58'); r(3, 11, 3, 1, f === 3 ? OUT : '#c8806a');                                  // sleepy eyes and a small smile
      if (f === 3) { r(4, 4, 1, 2, '#9a8aa8'); r(3, 3, 1, 1, '#b8a8c8'); }
      else if (f === 2) { r(3, 3, 3, 3, OUT); r(4, 3, 1, 3, '#ffb840'); r(4, 4, 1, 1, '#fff0a0'); }
      else { var o = f === 1 ? 1 : 0; r(3, 1 + o, 3, 5 - o, OUT); r(4, 1 + o, 1, 5 - o, '#ff9a30'); r(4, 2 + o, 1, 3 - o, '#ffd860'); r(4, 4, 1, 1, '#fff6c0'); }
    }
    return S.c;
  }
  function glowCanvas(r, col, a) { var S = cv(r * 2 + 1, r * 2 + 1); halo(S.g, r, r, r, col, a); return S.c; }
  function quillSheet() {           // the self-tidying quill: 3 frames of 16x24: upright in the inkwell, writing left, writing right
    var W = 16, H = 24, S = cv(W * 3, H), g = S.g, f;
    for (f = 0; f < 3; f++) {
      var ox = f * W, tilt = f === 0 ? 0 : f === 1 ? -4 : 4, nx = 8 - tilt * 0.5, ny = 23, tx = 8 + tilt * 1.6, ty = 3, i;
      for (i = -2; i <= 2; i++) { line(g, ox + nx + i * 0.4, ny, ox + tx + i * 1.7, ty + Math.abs(i) * 2, i === 0 ? OUT : OUT); }
      line(g, ox + nx, ny, ox + tx, ty, '#7a5a38');
      for (i = 0; i < 12; i++) {                                                                                           // vane: pale feather with a teal edge
        var tt = i / 12, px = nx + (tx - nx) * (0.28 + 0.72 * tt), py = ny + (ty - ny) * (0.28 + 0.72 * tt), wv = Math.round(3 - Math.abs(tt - 0.4) * 5);
        R(g, ox + px - wv - 1, py, wv, 1, '#f4f0e0'); R(g, ox + px + 1, py, wv, 1, '#dcd4c0'); if (i % 3 === 0) { R(g, ox + px - wv - 1, py, 1, 1, '#5ab0b8'); R(g, ox + px + wv, py, 1, 1, '#4a98a0'); }
      }
      R(g, ox + nx, ny, 1, 1, '#2a2a4a');
    }
    return S.c;
  }
  function scrollSheet() {          // an unrolled scroll with 0..4 lines of looping handwriting: 5 frames of 26x16
    var W = 26, H = 16, S = cv(W * 5, H), g = S.g, f, i;
    for (f = 0; f < 5; f++) {
      var ox = f * W;
      R(g, ox + 1, 1, 24, 13, OUT); R(g, ox + 2, 2, 22, 11, '#f4e8c8'); R(g, ox + 2, 12, 22, 1, '#d8c498'); R(g, ox + 0, 0, 3, 15, '#c8a860'); R(g, ox + 23, 0, 3, 15, '#c8a860'); R(g, ox + 0, 0, 3, 1, OUT); R(g, ox + 23, 14, 3, 1, OUT);
      R(g, ox + 1, 1, 1, 13, '#e8d098'); R(g, ox + 24, 1, 1, 13, '#a88840');
      for (i = 0; i < f; i++) { var y = 3 + i * 2.4; for (var x = 5; x < 21; x++) if (((x * 7 + i * 3) % 5) !== 0) R(g, ox + x, Math.round(y + Math.sin(x * 1.3 + i) * 0.6), 1, 1, '#3a2a5a'); }
    }
    return S.c;
  }
  function itemSheet() {            // floating lesson objects: teacup, feather, book, apple: 4 frames of 12x12
    var W = 12, H = 12, S = cv(W * 4, H), g = S.g;
    R(g, 1, 4, 8, 6, OUT); R(g, 2, 4, 6, 5, '#f6f2e6'); R(g, 2, 8, 6, 1, '#cfc6b0'); R(g, 3, 5, 3, 1, '#7a4a2a'); R(g, 9, 5, 2, 3, OUT); R(g, 10, 5, 1, 2, '#f6f2e6'); R(g, 2, 9, 6, 1, OUT); R(g, 2, 5, 1, 3, '#2f6fa8');   // teacup (blue stripe)
    R(g, W + 5, 0, 2, 11, OUT); R(g, W + 6, 1, 1, 9, '#f4f0e0'); R(g, W + 4, 2, 1, 5, '#dcd4c0'); R(g, W + 7, 3, 1, 5, '#b8e0d8'); R(g, W + 5, 10, 1, 1, '#7a5a38');                                     // feather
    R(g, 2 * W + 1, 3, 10, 7, OUT); R(g, 2 * W + 2, 4, 8, 5, '#7a4a98'); R(g, 2 * W + 2, 4, 8, 1, '#a07ac8'); R(g, 2 * W + 3, 5, 1, 4, '#f2c44e'); R(g, 2 * W + 4, 9, 6, 1, '#f6ecd0');                  // book
    R(g, 3 * W + 3, 3, 6, 7, OUT); R(g, 3 * W + 2, 4, 8, 5, OUT); R(g, 3 * W + 3, 4, 6, 5, '#d8402a'); R(g, 3 * W + 4, 4, 2, 2, '#f08a70'); R(g, 3 * W + 5, 1, 1, 3, '#5a3820'); R(g, 3 * W + 6, 2, 2, 1, '#4a9a3a');  // apple
    return S.c;
  }

  // ------------------------------------------------------------------ CHARMS: painting
  function decorCharms(WR, WL) {
    var F = WR.F, k, D = WL.D, G = WL.F;
    // the blackboard on the right wall (u 5..65)
    F(5, 25, 60, 59, '#4a2e1a'); F(5, 82, 60, 2, '#8a5a34'); F(5, 25, 2, 59, '#8a5a34'); F(63, 25, 2, 59, '#2a1810');
    F(7, 30, 56, 52, '#27403a'); F(7, 80, 56, 2, '#1c302c');
    for (k = 0; k < 16; k++) F(9 + ((k * 37) % 50), 32 + ((k * 23) % 46), 3 + (k % 3), 1, '#2f4c45');
    F(5, 24, 60, 4, '#8a5a34'); F(5, 27, 60, 1, '#c8955f'); F(5, 24, 60, 1, '#5a3820');                       // chalk tray
    F(10, 28, 5, 2, '#f4f0e0'); F(18, 28, 3, 2, '#e8b0b0'); F(24, 28, 3, 2, '#b8d8f0'); F(46, 27, 9, 4, '#6a5a48'); F(46, 30, 9, 1, '#8a7a68');
    chalk(F, 11, 62, 'FLOAT', '#f4f0e0', 2);
    chalk(F, 11, 50, 'LOWER LATER', '#c8e0d8', 1);
    F(51, 58, 7, 5, '#f4f0e0'); F(52, 59, 5, 3, '#27403a'); F(58, 59, 2, 3, '#f4f0e0'); F(59, 60, 1, 1, '#27403a');   // chalk doodle: a teacup, with lift arrows
    F(54, 65, 1, 7, '#c8e0d8'); F(53, 70, 1, 1, '#c8e0d8'); F(55, 70, 1, 1, '#c8e0d8'); F(52, 69, 1, 1, '#c8e0d8'); F(56, 69, 1, 1, '#c8e0d8');
    for (k = 0; k < 3; k++) F(11, 38 + k * 4, 16 + k * 6, 1, '#7a9a92');
    // the rune chart on the left wall (u 62..102)
    G(62, 36, 40, 56, D('#5a3820')); G(64, 38, 36, 52, D('#e8d8b0')); G(64, 38, 36, 1, D('#c8b080')); G(64, 89, 36, 1, D('#c8b080'));
    ring(G, 82, 66, 15, D('#5a3a88')); ring(G, 82, 66, 11, D('#b85a5a')); ring(G, 82, 66, 6, D('#2f6fa8'));
    for (k = 0; k < 5; k++) { var a = k * 1.2566 - 1.5708; for (var s = 0; s <= 9; s++) { var a2 = a + 2.5133 * (s / 9); G(Math.round(82 + Math.cos(a) * 11 + (Math.cos(a + 2.5133) - Math.cos(a)) * 11 * (s / 9)), Math.round(66 + Math.sin(a) * 11 + (Math.sin(a + 2.5133) - Math.sin(a)) * 11 * (s / 9)), 1, 1, D('#7a5ac8')); void a2; } }
    G(81, 65, 3, 3, D('#f2c44e')); chalk(G, 66, 41, 'LIFT', D('#5a3a88'), 1, true); G(68, 82, 28, 1, D('#c8b080'));
  }
  function charmsRug(ix, iy) {
    var d = Math.pow((ix - 6.1) / 2.5, 2) + Math.pow((iy - 6.4) / 1.55, 2); if (d > 1) return null; if (d > 0.9) return '#f2c44e'; if (d > 0.8) return '#3a2a68';
    var a = Math.atan2((iy - 6.4) / 1.55, (ix - 6.1) / 2.5), m = Math.sqrt(d), star = Math.abs(Math.sin(a * 4)) * 0.45 + 0.1;
    if (m < star) return m < star * 0.5 ? '#fff0a0' : '#f2c44e';
    return ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) ? '#6a4aa8' : '#5a3a98';
  }
  var DESKS = [{ x0: 3.4, y0: 3.0, x1: 4.8, y1: 3.9, sx: 4.1, sy: 4.65 }, { x0: 5.3, y0: 3.0, x1: 6.7, y1: 3.9, sx: 6.0, sy: 4.65 }, { x0: 7.2, y0: 3.0, x1: 8.6, y1: 3.9, sx: 7.9, sy: 4.65 }];
  var TDESK = { x0: 0.45, y0: 0.45, x1: 2.55, y1: 1.45 };
  function paintCharms(cfg) {
    L.setGeom(GEOM); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({
      seed: 7301, noWindow: true, door: { none: true, u0: DOOR.u }, postsR: [], postsL: [],
      planks: ['#c8a070', '#a88050', '#8a6038', '#6a4a2a', '#dcb888'], plaster: [['#f4ead4', '#e6d8b8', '#d0c0a0'], ['#d4c6aa', '#c4b490', '#ac9c78']],
      wains: { base: '#2c2250', panel: '#4a3a82', hi: '#7a66b8', lo: '#1c1438', rail: '#d8b060', mid: '#3a2e68' }, rug: charmsRug,
      decor: function (WR, WL) { decorCharms(WR, WL); }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    // ---- shelves of charm-bells, teacups and books (right wall, far end; left wall, near the corner)
    function fill(p, r3) {
      var q = r3(), x = p[0], y = p[1];
      if (q < 0.3) { R(g, x - 3, y - 7, 6, 6, OUT); R(g, x - 2, y - 6, 4, 4, '#e8b840'); R(g, x - 2, y - 6, 1, 3, '#fff0a0'); R(g, x - 1, y - 9, 2, 2, OUT); R(g, x - 4, y - 2, 8, 2, OUT); R(g, x - 3, y - 2, 6, 1, '#c89a3c'); R(g, x, y - 1, 1, 1, '#fff0a0'); return 0.3; }
      if (q < 0.55) { R(g, x - 3, y - 5, 7, 5, OUT); R(g, x - 2, y - 4, 5, 3, '#f6f2e6'); R(g, x - 2, y - 2, 5, 1, '#cfc6b0'); R(g, x + 3, y - 4, 2, 3, OUT); R(g, x + 3, y - 3, 1, 1, '#f6f2e6'); R(g, x - 1, y - 3, 3, 1, '#2f6fa8'); return 0.34; }
      if (q < 0.75) { K.books(x, y, 3, r3); return 0.42; }
      R(g, x - 2, y - 8, 5, 8, OUT); R(g, x - 1, y - 7, 3, 6, '#a8e0d8'); R(g, x - 1, y - 4, 3, 3, '#5ab0b8'); R(g, x, y - 12, 1, 5, '#f4f0e0'); R(g, x - 1, y - 11, 1, 3, '#dcd4c0'); R(g, x + 1, y - 10, 1, 3, '#b8e0d8'); return 0.3;
    }
    var topR = K.shelf('R', 6.95, 9.7, [14, 34, 54], 811, true, fill), topL = K.shelf('L', 0.4, 3.0, [14, 34, 54], 812, false, fill);
    var sr = wallRect('R', 111, 155, 0, topR), sl = wallRect('L', 6, 48, 0, topL);
    add({ x: sr.x, y: sr.y, w: sr.w, h: sr.h, texts: ['Shelves of brass charm-bells. Each one lifts exactly one thing: the pink one lifts only scarves, and has opinions about it.', 'Teacups, little bells and a jar of pre-owned feathers. A label says: "PLEASE RETURN TO THE SHELF. THE SHELF WILL KNOW."'] });
    add({ x: sl.x, y: sl.y, w: sl.w, h: sl.h, texts: ['The second shelf. The bells here are labelled by mood. "SULKY" has been put at the back.', 'A shelf of lesson things: teacups, a bell, three books that float a little when you are not looking.'] });
    // ---- wall sconces
    [[3.0, 0.05, 60], [0.05, 4.4, 62]].forEach(function (s) { var p = P(s[0], s[1], s[2]); R(g, p[0] - 1, p[1] + 1, 3, 4, GOLDD); K.candle(p[0], p[1] + 1, 5, true); });
    // ---- the teacher's desk, against the blackboard wall
    var T = TDESK; table(g, T.x0, T.y0, T.x1, T.y1, 20, '#c89a64', '#8a5a34', '#6e4428', '#7a4a2a');
    var dp = P(1.4, 0.95, 24);
    R(g, dp[0] - 18, dp[1] - 4, 7, 3, OUT); R(g, dp[0] - 17, dp[1] - 4, 5, 2, '#5a3a88'); R(g, dp[0] - 17, dp[1] - 5, 5, 1, '#a07ac8');                         // a book
    R(g, dp[0] - 9, dp[1] - 6, 11, 4, OUT); R(g, dp[0] - 8, dp[1] - 5, 9, 2, '#e8d8b0'); R(g, dp[0] - 9, dp[1] - 6, 2, 4, '#c8a860'); R(g, dp[0], dp[1] - 6, 2, 4, '#c8a860');   // the rolled scroll
    R(g, dp[0] + 6, dp[1] - 6, 7, 7, OUT); R(g, dp[0] + 7, dp[1] - 5, 5, 5, '#2a2a5a'); R(g, dp[0] + 7, dp[1] - 5, 2, 3, '#4a4a8a'); R(g, dp[0] + 8, dp[1] - 7, 3, 2, OUT); R(g, dp[0] + 9, dp[1] - 7, 1, 1, '#8a8ab8');   // the inkwell
    art.inkAt = [dp[0] + 9, dp[1] - 6]; art.scrollAt = [dp[0] - 4, dp[1] - 7];
    var lamp = P(0.95, 0.8, 24); R(g, lamp[0] - 2, lamp[1] - 3, 5, 3, GOLDD); R(g, lamp[0], lamp[1] - 11, 1, 8, GOLD); disc(g, lamp[0], lamp[1] - 13, 5, 3, OUT); disc(g, lamp[0], lamp[1] - 13, 4, 2, '#fff0c0'); halo(gg, lamp[0], lamp[1] - 13, 20, '#ffd890', 0.5);
    var tr = rect3(T.x0, T.y0, T.x1, T.y1, 0, 34, 2);
    add({ x: tr.x, y: tr.y + 8, w: tr.w, h: tr.h - 8, texts: ['The teacher\'s desk. A neat stack of marking with a very polite teacup perched on the top. Nothing on it is quite flat.', 'A rolled scroll and an inkwell. The inkwell has been told several times not to be so dramatic.'] });
    // ---- the student desks and stools
    art.deskPts = [];
    function deskDraw(q, d, n) {
      table(q, d.x0, d.y0, d.x1, d.y1, 19, '#d8aa74', '#9a6a3a', '#7a4a2a', '#8a5a34');
      var c = P((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, 23);
      R(q, c[0] - 15, c[1] - 1, 6, 3, OUT); R(q, c[0] - 14, c[1] - 1, 4, 2, ['#3f7a78', '#a8433f', '#4e6394'][n]); R(q, c[0] + 10, c[1] - 3, 3, 4, OUT); R(q, c[0] + 11, c[1] - 4, 1, 3, '#2a2a5a');
      return c;
    }
    art.pieces = {}; art.boxes = {};
    DESKS.forEach(function (d, n) {
      var c = deskDraw(g, d, n); art.deskPts.push([c[0], c[1]]);
      NOSH = true; var pl = layer(); deskDraw(pl.g, d, n); stool(pl.g, d.sx, d.sy, '#c89a64', '#7a4a2a'); NOSH = false;
      art.pieces['desk' + n] = pl.c; art.boxes['desk' + n] = { b: [d.x0, d.y0, d.x1, d.y1], dep: [d.x1, d.y1] };
      var rr = rect3(d.x0, d.y0, d.x1, d.y1, 0, 22, 2); add({ x: rr.x, y: rr.y + 6, w: rr.w, h: rr.h - 6, texts: [['A student desk. Someone has carved "LIFT" into the lid and then, underneath, "LOWER?" with a question mark.', 'The desk has a ring where a teacup was set down at some point. It is slightly hovering on one side. Just the ring.'], ['A desk with a feather-shaped dent in the lid. The feather is on loan from a very proud pigeon.', 'Inkwell, blotter and a single quill. The quill has been writing the same word for a week. It is "ahem".'], ['A tidy desk. The tidiest in the room, and the only one whose book keeps trying to float away on its own.', 'Carved on the corner: "THIS DESK IS NOT A BOAT". Beneath it, a small and very optimistic sketch of a boat.']][n] });
    });
    DESKS.forEach(function (d) { stool(g, d.sx, d.sy, '#c89a64', '#7a4a2a'); });
    // ---- a floating teacup near the window (egg) and the night quill egg zone
    var cupP = P(5.4, 1.15, 50); art.cupAt = cupP;
    art.eggs['charms-floating-teacup'] = { sx: cupP[0] + 9, sy: cupP[1] - 14 };
    add({ x: cupP[0] - 10, y: cupP[1] - 14, w: 21, h: 22, egg: 'charms-floating-teacup', text: 'A teacup hovering at eye level, patiently. It will not be poured, spilled or caught. A tag on its handle reads: "ON LOAN FROM A VERY STUBBORN KETTLE."' });
    var bd = wallRect('R', 5, 65, 28, 84);
    art.eggs['charms-lesson-board'] = { sx: bd.x + bd.w - 4, sy: bd.y + 4 };
    add({ x: bd.x, y: bd.y, w: bd.w, h: bd.h, egg: 'charms-lesson-board', text: 'The board says "FLOAT" in big chalk, and underneath, smaller: "LOWER LATER". Today\'s lesson is Making Things Float. Tomorrow\'s lesson is Getting Them Down. Nobody has ever reached tomorrow.' });
    art.eggs['charms-midnight-quill'] = { sx: art.inkAt[0] + 8, sy: art.inkAt[1] - 20 };
    art.statics.unshift({ id: 'quill-night', x: art.inkAt[0] - 22, y: art.inkAt[1] - 24, w: 44, h: 32, stop: true, fn: function (sc, s) {
      eggT(sc, s, 'charms-midnight-quill', 'A quill writes by itself in the dark, in neat looping letters: "Dear Professor, the glimmers have again been told to go to bed. They have again declined." It dots the i, signs its name with a flourish, and tidies itself into the inkwell.', 'An inkwell, a rolled scroll, a quill standing at attention. In the day it behaves. It is, you suspect, saving its energy.');
    } });
    // ---- the glimmers' rafter spots are drawn by the scene; the rug has no click zone. The door and the plaque:
    var dA = P(0.05, (DOOR.u + DOOR.w) / 16, 0), dB = P(0.05, DOOR.u / 16, 0), dT = P(0.05, DOOR.u / 16, 55);
    var pl = plaqueCanvas(['STAIRS'], GOLDH), pc = P(0.05, (DOOR.u + DOOR.w / 2) / 16, 62); g.drawImage(pl, Math.round(pc[0] - pl.width / 2), Math.round(pc[1] - pl.height / 2));
    art.statics.unshift({ id: 'stair-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'staircase', 'The door back to the Great Staircase.', (dA[0] + dB[0]) / 2, dT[1]); } });
    var rp = wallRect('L', 62, 102, 36, 92);
    add({ x: rp.x, y: rp.y, w: rp.w, h: rp.h, texts: ['A rune chart: three rings and a five-pointed star. It says LIFT in the middle. The ring on the outside is for lowering things, and has been scribbled over.', 'The chart is slightly crooked. A small tag explains: "It is straight. The wall is leaning."'] });
    L.finishKit(K); cfg.art = art; return art;
  }

  // ------------------------------------------------------------------ BEASTS: painting
  var PEN = { x0: 7.0, y0: 0.3, x1: 9.85, y1: 3.45 }, NEST = [8.6, 1.9], PERCH = [2.7, 1.5];
  function decorBeasts(WR, WL) {
    var F = WR.F, G = WL.F, D = WL.D, k;
    // peg rail with leather aprons, a long net, buckets (right wall, u 6..58)
    F(6, 58, 52, 3, '#5a3820'); F(6, 60, 52, 1, '#8a5a34');
    [12, 24, 36, 48].forEach(function (x, n) { F(x, 55, 2, 3, '#3a2a1a'); });
    [[10, '#8a5a34', '#6a4224'], [22, '#a8703c', '#7a4a26'], [34, '#7a5a3a', '#5a3e24']].forEach(function (a) { F(a[0], 30, 9, 26, a[1]); F(a[0] + 6, 30, 3, 26, a[2]); F(a[0], 48, 9, 2, '#d8c898'); F(a[0] + 3, 32, 3, 4, '#d8c898'); F(a[0], 30, 9, 1, a[2]); });   // aprons
    F(48, 28, 1, 30, '#6a4a2a'); F(46, 56, 5, 1, '#6a4a2a'); for (k = 0; k < 6; k++) F(46 + (k & 1), 28 + k * 2, 5, 1, '#d8c898');                                      // a net on a pole
    F(54, 28, 5, 5, '#7a8a96'); F(54, 32, 5, 1, '#4d5266'); F(55, 33, 3, 3, '#7a8a96');
    // the hayloft hatch above the pen (right wall, u 112..152)
    F(112, 36, 40, 54, '#3a2218'); F(114, 38, 36, 50, '#7a4a2a');
    F(114, 38, 17, 50, '#8a5a34'); F(133, 38, 17, 50, '#8a5a34'); F(131, 38, 2, 50, '#3a2218'); F(114, 60, 36, 2, '#5a3820'); F(114, 76, 36, 2, '#5a3820');
    for (k = 0; k < 18; k++) { F(116 + k * 2, 38, 1, 50, k & 1 ? '#6a4224' : '#9a6a3a'); }
    for (k = 0; k < 9; k++) F(124 + k * 4, 33 + (k % 3), 3, 1, '#d8b860');
    F(128, 34, 12, 3, '#d8b860'); F(131, 33, 7, 2, '#e8cc78');                                                                                                       // straw spilling out
    F(144, 52, 4, 3, '#f2c44e'); F(145, 53, 2, 1, '#3a2218');
    // pin-board with sketches (left wall, u 8..50) and the feeding chart (left wall, u 58..100)
    G(8, 44, 44, 46, D('#5a3820')); G(10, 46, 40, 42, D('#b88a58')); for (k = 0; k < 20; k++) G(11 + (k * 7) % 36, 47 + (k * 13) % 38, 2, 1, D('#a8783c'));
    [[13, 66, '#f4e8c8'], [28, 62, '#e8d8b0'], [16, 50, '#f0e0c0'], [34, 49, '#f4e8c8']].forEach(function (s, n) {
      G(s[0], s[1], 12, 14, D(s[2])); G(s[0], s[1] + 13, 12, 1, D('#c8b080')); G(s[0] + 5, s[1] + 12, 2, 2, D('#c8301a'));
      for (var j = 0; j < 8; j++) G(s[0] + 2 + ((j * 3 + n) % 8), s[1] + 3 + ((j * 5 + n * 2) % 8), 2, 1, D(['#3f7a3a', '#6a4a2a', '#5a3a88', '#2f6fa8'][(j + n) % 4]));
    });
    G(58, 46, 42, 48, D('#4a2e1a')); G(60, 48, 38, 44, D('#efe0bc')); G(76, 90, 6, 4, D('#7a8a96')); G(77, 91, 4, 2, D('#4d5266'));
    chalk(G, 62, 80, 'FEED', D('#3a2a5a'), 2, true);
    for (k = 0; k < 3; k++) { G(62, 70 - k * 9, 6, 6, D(['#4a9a3a', '#b88a58', '#b8c8e0'][k])); G(63, 71 - k * 9, 4, 2, D(['#86c060', '#d8aa78', '#f4f8ff'][k])); G(70, 73 - k * 9, 24 - k * 3, 1, D('#5a4a6a')); G(70, 70 - k * 9, 18, 1, D('#8a7a9a')); }
  }
  function strawRug(ix, iy) {
    if (ix < 6.75 + 0.22 * Math.sin(iy * 3.1) || iy > 3.7 + 0.15 * Math.sin(ix * 2.3)) return null;
    var h = (Math.floor(ix * 11) * 7 + Math.floor(iy * 11) * 13) % 9;
    return h < 2 ? '#a88438' : h < 5 ? '#d4b058' : h < 8 ? '#e4c878' : '#f0dc98';
  }
  function bale(g, x0, y0, x1, y1) {
    shadowOn(g, (x0 + x1) / 2, (y0 + y1) / 2 + 0.05, 24, 8);
    box(g, x0, y0, x1, y1, 0, 12, '#e4c878', '#c8a850', '#a88838');
    var p, q, k; for (k = 1; k < 5; k++) { p = P(x0 + (x1 - x0) * k / 5, y1, 0); q = P(x0 + (x1 - x0) * k / 5, y1, 12); line(g, p[0], p[1], q[0], q[1], '#a88838'); }
    [0.3, 0.7].forEach(function (t) { var a = P(x0, y1, 12 * t), b = P(x1, y1, 12 * t); line(g, a[0], a[1], b[0], b[1], '#8a6a2a'); });
    for (k = 0; k < 9; k++) { var tp = P(x0 + (x1 - x0) * ((k * 37) % 100) / 100, y0 + (y1 - y0) * ((k * 53) % 100) / 100, 12); R(g, tp[0], tp[1], 3, 1, k & 1 ? '#f4e8a8' : '#a88838'); }
  }
  function bucket(g, cx, cy, col) { disc(g, cx, cy - 1, 6, 3, OUT); R(g, cx - 6, cy - 9, 13, 8, OUT); R(g, cx - 5, cy - 8, 11, 7, col); R(g, cx - 5, cy - 8, 2, 7, mix(col, '#ffffff', 0.3)); R(g, cx - 5, cy - 5, 11, 1, mix(col, '#2a1830', 0.35)); disc(g, cx, cy - 9, 6, 2, '#5a3a22'); disc(g, cx, cy - 9, 5, 1, '#3a6a34'); }
  function paintBeasts(cfg) {
    L.setGeom(GEOM); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({
      seed: 7302, noWindow: true, door: { none: true, u0: DOOR.u }, postsR: [], postsL: [],
      planks: ['#b88250', '#9a663e', '#7a4a2a', '#6a4026', '#d49a62'], plaster: [['#f0e4c6', '#e0d0a8', '#c8b88e'], ['#d0c2a0', '#bcaa82', '#a49468']],
      wains: { base: '#2c4a30', panel: '#3f7a3a', hi: '#6aa85a', lo: '#1c321e', rail: '#d8b060', mid: '#2e5a2e' }, rug: strawRug,
      decor: function (WR, WL) { decorBeasts(WR, WL); }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    // ---- wall lantern over the pen, and a sconce by the left wall
    var lp = P(6.4, 0.05, 74); R(g, lp[0], lp[1] - 8, 1, 8, OUT); disc(g, lp[0], lp[1] + 3, 5, 4, OUT); disc(g, lp[0], lp[1] + 3, 4, 3, '#ffe9a0'); R(g, lp[0] - 1, lp[1] + 1, 3, 4, '#ffd070'); halo(gg, lp[0], lp[1] + 3, 26, '#ffc060', 0.55);
    var sp0 = P(0.05, 4.9, 66); R(g, sp0[0] - 1, sp0[1] + 1, 3, 4, GOLDD); K.candle(sp0[0], sp0[1] + 1, 5, true);
    // ---- the feed bench along the left wall, with buckets and a hanging scale
    var B = { x0: 0.15, y0: 1.95, x1: 1.25, y1: 4.6 };
    shadowOn(g, 0.7, 3.3, 20, 14);
    [[B.x0 + 0.05, B.y0 + 0.05], [B.x1 - 0.15, B.y0 + 0.05], [B.x0 + 0.05, B.y1 - 0.15], [B.x1 - 0.15, B.y1 - 0.15]].forEach(function (p) { box(g, p[0], p[1], p[0] + 0.1, p[1] + 0.1, 0, 17, '#8a5a34', '#6e4428', '#5a3820', false); });
    box(g, B.x0, B.y0, B.x1, B.y1, 17, 21, '#c89a64', '#8a5a34', '#6e4428');
    var b1 = P(0.7, 2.5, 21), b2 = P(0.7, 3.4, 21), b3 = P(0.75, 4.1, 21);
    bucket(g, b1[0], b1[1], '#7a8a96'); bucket(g, b2[0], b2[1], '#a8703c'); bucket(g, b3[0], b3[1], '#3f7a78');
    var sc0 = P(1.0, 3.0, 21); R(g, sc0[0] - 7, sc0[1] - 3, 9, 3, OUT); R(g, sc0[0] - 6, sc0[1] - 3, 7, 2, '#e4c878'); R(g, sc0[0] - 5, sc0[1] - 4, 1, 1, '#4a9a3a'); R(g, sc0[0] - 2, sc0[1] - 4, 2, 1, '#b88a58');
    var br = rect3(B.x0, B.y0, B.x1, B.y1, 0, 34, 2);
    add({ x: br.x, y: br.y + 8, w: br.w, h: br.h - 8, texts: ['The feed bench. Three buckets: damp lettuce, things with whiskers, and one marked "DO NOT GIVE TO THE WYRM, IT WILL BE SMUG".', 'A set of scales and a spoon with a name carved on it: HERBERT. The spoon is not allowed near the owlet-cat.'] });
    // ---- the perch: a tall wooden stand with a bar across the top
    var pp = P(PERCH[0], PERCH[1], 0), pt = P(PERCH[0], PERCH[1], 44);
    shadowOn(g, PERCH[0], PERCH[1], 14, 5); disc(g, pp[0], pp[1] - 1, 9, 4, OUT); disc(g, pp[0], pp[1] - 2, 8, 3, '#8a5a34'); disc(g, pp[0], pp[1] - 3, 5, 2, '#a8703c');
    R(g, pp[0] - 2, pt[1], 5, 44, OUT); R(g, pp[0] - 1, pt[1], 3, 44, '#7a4a2a'); R(g, pp[0] - 1, pt[1], 1, 44, '#a8703c');
    art.perchAt = [pt[0], pt[1] + 2];
    // ---- hay bales (seats)
    bale(g, 3.7, 5.55, 4.9, 6.35); bale(g, 5.6, 5.9, 6.8, 6.7);
    art.pieces = {}; art.boxes = {};
    [[3.7, 5.55, 4.9, 6.35, 6.0], [5.6, 5.9, 6.8, 6.7, 6.35]].forEach(function (b, n) {       // v16: bales drawn again as depth pieces (the sitter counts as in front)
      NOSH = true; var pl = layer(); bale(pl.g, b[0], b[1], b[2], b[3]); NOSH = false;
      art.pieces['bale' + n] = pl.c; art.boxes['bale' + n] = { b: [b[0], b[1], b[2], b[4] - 0.05], dep: [b[2], b[3]] };
    });
    // ---- the boot with a tiny door and a doorbell (egg), standing in the straw near the gate
    var bt = P(7.7, 2.9, 0);
    shadowOn(g, 7.7, 3.0, 10, 4);
    R(g, bt[0] - 5, bt[1] - 14, 10, 14, OUT); R(g, bt[0] - 4, bt[1] - 13, 8, 12, '#4a8a52'); R(g, bt[0] - 4, bt[1] - 13, 2, 12, '#6aaa72'); R(g, bt[0] - 4, bt[1] - 4, 8, 1, '#2a5a32');
    R(g, bt[0] - 6, bt[1] - 4, 15, 5, OUT); R(g, bt[0] - 5, bt[1] - 3, 13, 3, '#3a7a42'); R(g, bt[0] - 5, bt[1] - 3, 13, 1, '#5aa062'); R(g, bt[0] - 6, bt[1] - 1, 15, 1, '#2a2a2a');
    R(g, bt[0] - 5, bt[1] - 16, 11, 3, OUT); R(g, bt[0] - 4, bt[1] - 15, 9, 2, '#86c060'); for (k = 0; k < 4; k++) R(g, bt[0] - 4 + k * 3, bt[1] - 17, 2, 2, k & 1 ? '#a8d870' : '#6a9a3a');   // moss in the top
    R(g, bt[0] - 1, bt[1] - 9, 4, 6, OUT); R(g, bt[0], bt[1] - 8, 2, 4, '#7a4a2a'); R(g, bt[0], bt[1] - 8, 1, 1, '#f2c44e'); R(g, bt[0] + 4, bt[1] - 8, 1, 3, '#f2c44e');   // the tiny door and a bell pull
    art.eggs['beasts-welly-doorbell'] = { sx: bt[0] + 7, sy: bt[1] - 18 };
    add({ x: bt[0] - 9, y: bt[1] - 21, w: 20, h: 26, egg: 'beasts-welly-doorbell', text: 'A green wellington boot, full of moss, with a very small door in the side and a bell pull. A label: "BELL IS FOR GUESTS. PLEASE WAIT. SOMEONE IS FINISHING THEIR TEA."' });
    // ---- the nest in the middle of the pen
    var np = P(NEST[0], NEST[1], 0); art.nestAt = np;
    shadowOn(g, NEST[0], NEST[1] + 0.1, 24, 9);
    disc(g, np[0], np[1] - 1, 23, 9, OUT); disc(g, np[0], np[1] - 2, 22, 8, '#8a6a30'); disc(g, np[0], np[1] - 3, 19, 6, '#6a9a3a'); disc(g, np[0], np[1] - 3, 14, 4, '#a8d870'); disc(g, np[0], np[1] - 3, 9, 3, '#d8c870');
    for (k = 0; k < 20; k++) { var a = k * 0.6283 * 1.1, nx = np[0] + Math.cos(a) * 20, ny = np[1] - 3 + Math.sin(a) * 6.5; R(g, nx - 2, ny, 4, 1, k & 1 ? '#a88838' : '#d8b860'); R(g, nx, ny - 1, 1, 2, '#6a4a22'); }
    // ---- the pen fence: the west side (with a gate gap) and the south side, in front of the nest
    function post(ix, iy, h) { box(g, ix - 0.07, iy - 0.07, ix + 0.07, iy + 0.07, 0, h, '#c89a64', '#8a5a34', '#6e4428'); }
    function rail(ax, ay, bx2, by2, z) { var x0 = Math.min(ax, bx2), x1 = Math.max(ax, bx2), y0 = Math.min(ay, by2), y1 = Math.max(ay, by2); box(g, x0 - (x1 > x0 ? 0 : 0.05), y0 - (y1 > y0 ? 0 : 0.05), x1 + (x1 > x0 ? 0 : 0.05), y1 + (y1 > y0 ? 0 : 0.05), z, z + 3, '#d8aa74', '#9a6a3a', '#7a4a2a', false); }
    var yy, xx; post(PEN.x0, PEN.y0, 22);
    for (yy = 0.3; yy <= 3.46; yy += 0.5) { if (yy > 1.9 && yy < 3.0) continue; if (yy > 0.35) post(PEN.x0, yy, 22); }
    rail(PEN.x0, 0.3, PEN.x0, 1.95, 7); rail(PEN.x0, 0.3, PEN.x0, 1.95, 15); rail(PEN.x0, 2.95, PEN.x0, 3.45, 7); rail(PEN.x0, 2.95, PEN.x0, 3.45, 15);
    post(PEN.x0, 1.95, 26); post(PEN.x0, 2.95, 26);
    for (xx = PEN.x0 + 0.5; xx <= PEN.x1 + 0.01; xx += 0.5) post(xx, PEN.y1, 22);
    post(PEN.x0, PEN.y1, 22); rail(PEN.x0, PEN.y1, PEN.x1, PEN.y1, 7); rail(PEN.x0, PEN.y1, PEN.x1, PEN.y1, 15);
    var gp = P(PEN.x0, 2.45, 26); R(g, gp[0] - 5, gp[1], 10, 2, '#c8a860'); R(g, gp[0] - 5, gp[1], 1, 4, '#b88a58'); R(g, gp[0] + 4, gp[1], 1, 4, '#b88a58');    // a rope across the gate
    var pr = rect3(PEN.x0, PEN.y0, PEN.x1, PEN.y1, 0, 20, 2);
    add({ x: pr.x, y: pr.y + 10, w: pr.w, h: pr.h - 10, texts: ['A pen full of straw, scrubbed fresh every morning and rumpled again by lunch. A sign: "THE STRAW IS FOR SLEEPING. NOT FOR EATING. WE HAVE DISCUSSED THIS."', 'A sturdy fence with a rope across the gate. The rope is mostly a suggestion. The wyrm has never once tested it.'] });
    // ---- the nest zone (day text vs the night egg) and the perch zone are dynamic statics
    art.eggs['beasts-snore-chorus'] = { sx: np[0] + 13, sy: np[1] - 28 };
    art.statics.unshift({ id: 'nest-night', x: np[0] - 21, y: np[1] - 28, w: 43, h: 30, stop: true, fn: function (sc, s) {
      eggT(sc, s, 'beasts-snore-chorus', 'The moss-wyrm snores low and long. The owlet-cat answers from the perch with a small, whistling snore. Together they almost have a tune. It is, unmistakably, the school song, slightly flat.',
        'A moss-wyrm, awake and a little damp, regarding you with huge, kind, faintly suspicious eyes. It has a small leaf on its head and is trying to look dangerous. It is not working. It is lovely.');
    } });
    add({ id: 'perch-owlet', x: art.perchAt[0] - 11, y: art.perchAt[1] - 26, w: 22, h: 30, text: function (sc) { return isNight(sc) ? 'The owlet-cat sleeps on the perch, wings folded, one ear twitching at a dream mouse.' : 'An owlet-cat: cat from the whiskers down, owl from the glare up. It is judging your posture. You straighten up. It looks away. You have been forgiven.'; } });
    // ---- the door and the plaque
    var dA = P(0.05, (DOOR.u + DOOR.w) / 16, 0), dB = P(0.05, DOOR.u / 16, 0), dT = P(0.05, DOOR.u / 16, 55);
    var pl = plaqueCanvas(['STAIRS'], GOLDH), pc = P(0.05, (DOOR.u + DOOR.w / 2) / 16, 62); g.drawImage(pl, Math.round(pc[0] - pl.width / 2), Math.round(pc[1] - pl.height / 2));
    art.statics.unshift({ id: 'stair-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'staircase', 'The door back to the Great Staircase.', (dA[0] + dB[0]) / 2, dT[1]); } });
    // ---- wall things: the feeding chart (egg), the pin-board, the apron rail, the loft hatch
    var fc = wallRect('L', 58, 100, 46, 94);
    art.eggs['beasts-feed-chart'] = { sx: fc.x + fc.w - 3, sy: fc.y + 3 };
    add({ x: fc.x, y: fc.y, w: fc.w, h: fc.h, egg: 'beasts-feed-chart', text: 'The feeding chart: "MOSS-WYRM: damp lettuce, three o\'clock. OWLET-CAT: mice, but ask first. SNOW-WISPS: do not feed. They are not hungry. They are just sad."' });
    var pb = wallRect('L', 8, 52, 44, 90), ar = wallRect('R', 6, 58, 28, 62), lh = wallRect('R', 112, 152, 36, 90);
    add({ x: pb.x, y: pb.y, w: pb.w, h: pb.h, texts: ['A pin-board of student sketches. Most of them are the wyrm. One is a very detailed drawing of a sandwich.', 'Sketches of the owlet-cat in nine poses. Under each: "NOT A SKETCH OF YOU, PROFESSOR. I PROMISE."'] });
    add({ x: ar.x, y: ar.y, w: ar.w, h: ar.h, texts: ['Three leather aprons on pegs, with a net on a pole. The smallest apron has been mended so many times it is mostly mending.', 'A hat-peg with a hat on it. The hat is not anyone\'s. It was left by a visitor in the autumn and has been trusted with the pegs ever since.'] });
    add({ x: lh.x, y: lh.y, w: lh.w, h: lh.h, texts: ['The hayloft hatch, with straw spilling out. A notice says: "NO CLIMBING. NO JUMPING. NO EXPLAINING TO THE WYRM WHAT A HATCH IS."', 'A hayloft door with a small brass latch. Something up there has been very quiet for years. It is good at being quiet.'] });
    L.finishKit(K); cfg.art = art; return art;
  }

  // ------------------------------------------------------------------ overlays: the window (day, dusk, night), the door ajar, the light shaft
  function overlays(cfg) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {}, charms = cfg.short === 'charms';
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = 16, u0 = 70, v0 = 34, k, v, night = kind === 'night', dusk = kind === 'dusk';
      for (k = 0; k < 32; k++) {
        var dx = k + 0.5 - r, topv = v0 + 45 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
        for (v = v0; v < topv; v++) {
          var f = (v - v0) / 45, vv = v - v0, col = night ? mix('#1a1a40', '#2a2a60', f) : dusk ? mix('#f0a070', '#6a4a9a', f) : mix('#e8f4ff', '#7ab8ec', f);
          if (charms) {         // far hills with a spire and a scatter of lantern-lit roofs
            if (vv < 8) col = night ? '#1e1a3e' : dusk ? '#6a4a7a' : '#8a9ad0';
            else if (vv < 14 && k > 18 && k < 24) col = night ? '#2a2650' : dusk ? '#7a5a8a' : '#a8a0d8';
            else if (vv < 22 && k > 20 && k < 22) col = night ? '#2a2650' : dusk ? '#7a5a8a' : '#a8a0d8';
            else if (vv < 14 && k > 4 && k < 14 && ((k + vv) & 1)) col = night ? '#2a2650' : dusk ? '#8a5a7a' : '#b0a8d8';
            if (night && vv < 14 && vv > 7 && ((k * 5 + vv * 3) % 13 === 0)) col = '#ffd070';
          } else {              // a paddock: green grass, a dry-stone wall, a lone tree
            if (vv < 9) col = night ? (((k + vv) & 1) ? '#244a30' : '#1c3e28') : dusk ? (((k + vv) & 1) ? '#6a8a4a' : '#5a7a3a') : (((k + vv) & 1) ? '#6aa850' : '#58963e');
            else if (vv < 12 && ((k >> 2) & 1)) col = night ? '#3a3a4a' : dusk ? '#9a8a7a' : '#b8b0a0';
            else if (vv < 20 && k > 22 && k < 25) col = night ? '#2a1a1a' : '#6a4a2a';
            else if (vv < 28 && vv > 12 && Math.hypot(k - 24, vv - 21) < 6.5) col = night ? '#244a30' : dusk ? '#5a7a3a' : '#4a9a3a';
          }
          var lead = (v === v0 + 22 && k > 0) || k === 15 || k === 16 || ((k + v) % 16 === 0 && v > v0 + 23) || ((k - v + 96) % 16 === 0 && v > v0 + 23);
          R(g, u0 + k, WH - v, 1, 1, lead ? (night ? '#2a2038' : '#6a5a50') : col);
        }
      }
      if (night) { disc(g, u0 + 8, WH - (v0 + 38), 3, 3, '#fff2c0'); for (k = 0; k < 8; k++) R(g, u0 + 3 + k * 4, WH - (v0 + 30 + (k * 5) % 9), 1, 1, '#fff6d8'); if (charms) for (k = 0; k < 3; k++) R(g, u0 + 8 + k * 7, WH - (v0 + 26 + (k * 4) % 7), 2, 2, '#ffe8a0'); }
      else if (dusk) disc(g, u0 + 22, WH - (v0 + 30), 4, 3, '#ffd070'); else for (k = 0; k < 3; k++) R(g, u0 + 4 + k * 10, WH - (v0 + 36 + (k * 3) % 5), 8, 1, 'rgba(255,255,255,0.85)');
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = DOOR.u, ow = DOOR.w;                // the door ajar: a glimpse of the torchlit stair
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#4a3a4a'); R(dw.g, hu + 4, WH - 40, ow - 8, 38, '#8a7a8a'); R(dw.g, hu + 7, WH - 34, ow - 14, 30, '#f2c44e'); R(dw.g, hu + 9, WH - 28, 4, 4, '#fff0b0');
    R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + ow - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, ow, 2, '#4a2c1c');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH);
    poly(S2.g, [P(4.4, 0, 79), P(6.4, 0, 79), P(8.3, 3.7, 0), P(5.9, 3.9, 0)], charms ? 'rgba(220,210,255,0.28)' : 'rgba(255,236,170,0.32)');
    out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people: a teacher and three students per classroom, in only while lessons run
  function lk(key, skin, hair, dress, shawl, o) {
    o = o || {};
    return L.prep({ key: key, skin: skin, hair: hair, dress: dress, shawl: shawl, apron: o.apron || null, shoe: 0x3a2a30, hat: o.hat || dress, kerchief: !!o.kerchief, short: o.short != null ? o.short : !o.kerchief, glasses: !!o.glasses, pin: 0xf2c44e, sprig: o.sprig || 0x9a7ac8, eye: 0x2b1c30 });
  }
  function inClass(t, from, to) { return t >= from && t < to; }
  var CH = {
    door: { x: 0.7, y: 7.25, face: 'left' }, entry: { x: 1.9, y: 7.05 }, hub: { x: 5.0, y: 5.7 }, aisle: { x: 2.9, y: 3.5 },
    stool0: { x: 4.1, y: 4.7, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] }, stool1: { x: 6.0, y: 4.7, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] }, stool2: { x: 7.9, y: 4.7, face: 'up', anim: 'sit', z: 4, wait: [9000, 14000] },
    board: { x: 3.4, y: 1.9, face: 'up', anim: 'idle', wait: [5000, 8000] }, lecture: { x: 5.2, y: 2.2, face: 'down', anim: 'juggle', wait: [6000, 9000] },
    tdesk: { x: 3.0, y: 1.0, face: 'left', anim: 'read', wait: [6000, 9000] }, shelf: { x: 8.4, y: 1.3, face: 'up', anim: 'reach', wait: [3800, 5200] }
  };
  var CH_EDGES = { door: ['entry'], entry: ['door', 'hub'], hub: ['entry', 'stool0', 'stool1', 'stool2', 'aisle'], stool0: ['hub'], stool1: ['hub'], stool2: ['hub'], aisle: ['hub', 'board'], board: ['aisle', 'lecture', 'tdesk'], tdesk: ['board'], lecture: ['board', 'shelf'], shelf: ['lecture'] };
  var BE = {
    door: { x: 0.7, y: 7.25, face: 'left' }, entry: { x: 1.9, y: 7.05 }, hub: { x: 4.9, y: 5.0 }, aisle: { x: 2.7, y: 4.5 }, mid: { x: 5.5, y: 3.7 },
    bale0: { x: 4.3, y: 6.0, face: 'up', anim: 'sit', z: 4, wait: [8000, 13000] }, bale1: { x: 6.2, y: 6.35, face: 'up', anim: 'sit', z: 4, wait: [8000, 13000] },
    bucket: { x: 1.9, y: 3.3, face: 'left', anim: 'brew', wait: [4500, 6500] }, perch: { x: 3.5, y: 2.3, face: 'up', anim: 'reach', wait: [3800, 5200] },
    gate: { x: 6.4, y: 2.4, face: 'right', anim: 'reach', wait: [4000, 6000] }, pen: { x: 9.15, y: 4.15, face: 'up', anim: 'reach', wait: [4000, 6000] }
  };
  var BE_EDGES = { door: ['entry'], entry: ['door', 'hub'], hub: ['entry', 'bale0', 'bale1', 'aisle', 'mid'], bale0: ['hub'], bale1: ['hub'], aisle: ['hub', 'bucket', 'perch'], bucket: ['aisle'], perch: ['aisle', 'mid'], mid: ['hub', 'perch', 'gate', 'pen'], gate: ['mid'], pen: ['mid'] };
  function cloneSpots(src, acts) { var o = {}, k; for (k in src) { o[k] = { x: src[k].x, y: src[k].y, face: src[k].face, anim: src[k].anim, z: src[k].z, wait: src[k].wait, act: acts[k] }; } return o; }
  function cloneEdges(src) { var o = {}, k; for (k in src) o[k] = src[k].slice(); return o; }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  // ------------------------------------------------------------------ v16 fix: walking that goes around the furniture and around each other
  // A fine grid of floor waypoints (0.25 cells) avoiding every furniture footprint, with the named spots hooked on (seats only from
  // their aisle side). Each fresh walk is re-planned here with A* and pulled straight where the floor is clear; destinations are
  // reserved so two people never head for the same spot, and a walker gives way (waits, then steps around) when someone is in the way.
  var WSTEP = 0.25, WRAD = 0.24, WALK = {};
  var WALK_DEF = {
    charms: {
      blocks: [TDESK].concat(DESKS.map(function (d) { return { x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 }; }), DESKS.map(function (d) { return { x0: d.sx - 0.28, y0: d.sy - 0.22, x1: d.sx + 0.28, y1: d.sy + 0.22 }; }),
        [{ x0: 6.95, y0: 0, x1: 9.7, y1: 0.55 }, { x0: 0, y0: 0.4, x1: 0.55, y1: 3.0 }]),
      seats: { stool0: [4.1, 5.25], stool1: [6.0, 5.25], stool2: [7.9, 5.25] }
    },
    beasts: {
      blocks: [{ x0: 7.0, y0: 0.0, x1: 10, y1: 3.45 }, { x0: 0.0, y0: 1.95, x1: 1.25, y1: 4.6 }, { x0: 2.45, y0: 1.25, x1: 2.95, y1: 1.75 },
        { x0: 3.7, y0: 5.55, x1: 4.9, y1: 6.35 }, { x0: 5.6, y0: 5.9, x1: 6.8, y1: 6.7 }],
      seats: { bale0: [4.3, 6.75], bale1: [6.2, 7.1] }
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
  var CHARMS_PEOPLE = [
    { name: 'Prof. Idris Aldermoor', role: 'Charms teacher', look: lk('cls-ch-t', 0xe8c4a0, 0xd8d4cc, 0x5a3a88, 0xf2c44e, { glasses: true, hat: 0x3a2a60 }), from: 0.28, to: 0.72, home: 'lecture', mine: null,
      acts: { lecture: 'Keeping three teacups in the air', board: 'Chalking the board', tdesk: 'Marking at the desk', shelf: 'Fetching a charm-bell', aisle: 'Checking on the desks' },
      lines: { lecture: ['Lift from the wrist. The teacup will tell you when it is ready. The teacup is often wrong.', 'Remember: if it spins, you are doing it right. If it explodes, you are doing it enthusiastically.'], board: ['Lifting is easy. Putting things down is the hard part. That is for next term.', 'Today: FLOAT. Tomorrow: LOWER. There is a LATER. Do not ask.'], tdesk: ['Marking. Someone has turned in an essay that is mostly doodles. It is quite good.', 'Hm. This essay on "why my toast floated" is, annoyingly, correct.'], shelf: ['The pink bell lifts scarves. Only scarves. I did not make the rules.', 'Where is the sulky one... there you are.'], aisle: ['Elbows in. You are not conducting an orchestra. Yet.'], arrive: ['Good morning! Open your desks. Mind the teacups.'], click: ['Charms is the art of persuading objects to be somewhere else. Politely.', 'Ah! A visitor. Do take a seat. Do not lift anything without asking.'], leave: ['Class dismissed. Mind the glimmers; they get sleepy.'] } },
    { name: 'Tess Pell', role: 'Charms student', look: lk('cls-ch-1', 0xf2ceac, 0xb8502a, 0x6a4aa8, 0xc8b8e8, { kerchief: false }), from: 0.30, to: 0.70, home: 'stool0', mine: 'stool0',
      acts: { stool0: 'Lifting a teacup', board: 'Trying the board', hub: 'Walking to the board' }, lines: { stool0: ['Lift... and... oh. It went up. It went UP.', 'Do not look at it. It is shy.'], board: ['I am writing on the board. Do not read it. It says LOWER.'], arrive: ['Morning! Is that a teacup on the ceiling?'], click: ['Charms is brilliant. It is also, apparently, all about posture.'], leave: ['Bye! Mind the teacup.'] } },
    { name: 'Bram Cutler', role: 'Charms student', look: lk('cls-ch-2', 0xdcae86, 0x3a2a22, 0x4e6394, 0xb8c8e8, {}), from: 0.31, to: 0.71, home: 'stool1', mine: 'stool1',
      acts: { stool1: 'Floating a feather', board: 'At the board' }, lines: { stool1: ['The feather is doing a very smug little spiral.', 'I got it to go sideways. Professor says that counts as "interpretive".'], board: ['I think this chalk is floating on its own, actually.'], arrive: ['Right. Feather. Ready.'], click: ['It took me a week to lift a feather. Now it will not come down.'], leave: ['Feather! Come on! We are going!'] } },
    { name: 'Nia Fairweather', role: 'Charms student', look: lk('cls-ch-3', 0xc8946a, 0x1c1018, 0x3f7a78, 0xb8e0d8, { kerchief: true }), from: 0.29, to: 0.69, home: 'stool2', mine: 'stool2',
      acts: { stool2: 'Keeping a book aloft', board: 'At the board' }, lines: { stool2: ['The book wants to read itself. I am letting it.', 'Page sixty: a very serious chapter about not dropping things.'], board: ['It is hard to lower things. I tried and made it worse.'], arrive: ['Is the book here? Oh, it is. It has been waiting.'], click: ['The trick is to float it a bit lower than you think you want to.'], leave: ['Right. Bye, everyone. Bye, book.'] } }
  ];
  var BEASTS_PEOPLE = [
    { name: 'Warden Ysolde Fennimore', role: 'Beast-keeping teacher', look: lk('cls-be-t', 0xe8c4a0, 0x8a5a38, 0x3f6a3a, 0xc8a870, { kerchief: true, apron: 0xc8a870 }), from: 0.28, to: 0.72, home: 'gate', mine: null,
      acts: { gate: 'Checking the wyrm\'s gate', bucket: 'Mixing the feed', perch: 'Talking to the owlet-cat', mid: 'Walking the pen', pen: 'Raking fresh straw' },
      lines: { gate: ['Gate rope up. The wyrm is behaving. The wyrm is always behaving. It is waiting for me to relax.', 'Never turn your back on a moss-wyrm. Not because it is dangerous. Because it will want a hug.'], bucket: ['Lettuce, damp. Whiskers, dry. The wyrm gets lettuce. Do not get them confused.', 'Herbert the spoon needs a name tag. Oh, it already has one.'], perch: ['Who is a very judgemental owlet-cat? You are. Yes you are.', 'Posture, please. The owlet-cat can see everything.'], mid: ['Good. Everyone is where they should be. That is suspicious.'], pen: ['Fresh straw. The wyrm will have it flattened by lunch. This is the circle of life.'], arrive: ['Morning! Aprons on. Mind the boot. It has a doorbell now.'], click: ['The secret to beasts is to be calm and a little boring. They like you more.', 'Welcome to Beast-keeping. Wellingtons by the door. Please do not tell the wyrm about pudding.'], leave: ['That is the lesson, then. Wash up. Do not forget to say goodnight to the wyrm.'] } },
    { name: 'Kit Ashgrove', role: 'Beast-keeping student', look: lk('cls-be-1', 0xf9d8b6, 0x7a3e22, 0x3f7a3a, 0xd8c898, {}), from: 0.30, to: 0.70, home: 'bale0', mine: 'bale0',
      acts: { bale0: 'Sketching the wyrm', bucket: 'Mixing the feed', perch: 'Treating the owlet-cat', pen: 'Raking straw', gate: 'At the gate' },
      lines: { bale0: ['I have drawn the wyrm nine times. In all nine it looks smug.', 'The wyrm just yawned. I put a tiny leaf on the sketch.'], bucket: ['Lettuce. Damp. Not wet. There is a difference and I am learning it.'], perch: ['Treat. Offered. Judged. Rejected. Offered again.'], pen: ['Raking. Very calmly. It is trying to eat the rake.'], gate: ['Gate rope. Tied. Triple-tied. The wyrm winked.'], arrive: ['Morning. Is the boot at the door? The boot rings now.'], click: ['The owlet-cat bit me once. It was an apology bite. They do those.'], leave: ['See you at tea. Say hi to the wyrm for me.'] } },
    { name: 'Dilly Oake', role: 'Beast-keeping student', look: lk('cls-be-2', 0xf2ceac, 0x2a2018, 0xa8433f, 0xd8c898, { kerchief: true }), from: 0.31, to: 0.71, home: 'bale1', mine: 'bale1',
      acts: { bale1: 'Writing up the feeding chart', bucket: 'Mixing the feed', perch: 'Treating the owlet-cat', pen: 'Raking straw', gate: 'At the gate' },
      lines: { bale1: ['I wrote on the chart: "wisps — do not feed." Then I added "(they are sad)". I felt that was fair.', 'The chart says three o\'clock for lettuce. The wyrm says "now". We are at war.'], bucket: ['Lettuce. Whiskers. Lettuce. Spoon.'], perch: ['The owlet-cat blinked at me. I think that was a yes.'], pen: ['The straw is warm. It has been slept on. By a wyrm.'], gate: ['Gate. Rope. Wyrm. All in order.'], arrive: ['Morning! I brought a snack for the owlet-cat. Is that allowed?'], click: ['It is best to approach the wyrm from the side. It is shy. From the front, it is dramatic.'], leave: ['Bye! Mind the straw.'] } },
    { name: 'Ferris Wick', role: 'Beast-keeping student', look: lk('cls-be-3', 0xdcae86, 0x1c1018, 0x4e6394, 0xd8c898, {}), from: 0.32, to: 0.68, home: 'pen', mine: null,
      acts: { pen: 'Raking fresh straw', bucket: 'Mixing the feed', perch: 'Treating the owlet-cat', gate: 'Tying the gate rope', mid: 'Walking the pen' },
      lines: { pen: ['The wyrm is lying on the rake. I will get another rake.', 'Fresh straw. The wyrm will love it. Then flatten it. Then love it more.'], bucket: ['I think the buckets have been swapped again. Check the smell.'], perch: ['The owlet-cat does not like my hat. It is a very good hat.'], gate: ['Tying the rope. It is a gate. It is a rope. We are fine.'], mid: ['All good. Everything is calm. It is fine. It is fine.'], arrive: ['Morning! Wellingtons: on. Dignity: off.'], click: ['I like the mornings. They are the only time the wyrm is polite.'], leave: ['Right. See you later. Do not tell the wyrm I was nervous.'] } }
  ];
  function personFor(def, spec, SP, EDG, mineList) {
    var spots = cloneSpots(SP, spec.acts), edges = cloneEdges(EDG), others = mineList.filter(function (s) { return s !== spec.mine && !(spec.mine == null && false); });
    var chores = Object.keys(spots).filter(function (k) { return ['door', 'entry', 'hub', 'aisle', 'mid'].indexOf(k) < 0 && !/^(stool|bale)/.test(k) && !/^g\d/.test(k) && !/~$/.test(k); });
    var student = spec.mine != null || (spec.home && spec.role.indexOf('student') >= 0);
    return {
      name: spec.name, role: spec.role, look: spec.look, leaveAct: 'Heading off to lunch', awayAct: 'Not in class (the room is quiet)',
      present: function (t) { return inClass(t, spec.from, spec.to); },
      start: function () { return spec.home; },
      spots: spots, edges: edges,
      next: function (at) {
        if (def.short === 'charms') {
          if (spec.mine) { var o = (at === spec.mine && Math.random() < 0.35) ? 'board' : spec.mine; return o; }
          var tp = ['lecture', 'board', 'tdesk', 'shelf', 'aisle'].filter(function (s) { return s !== at; }); return pick(tp);
        }
        var pool = chores.filter(function (s) { return s !== at; });
        if (student && spec.mine && at !== spec.mine && Math.random() < 0.55) return spec.mine;
        return pick(pool);
      },
      lines: spec.lines
    };
  }

  // ------------------------------------------------------------------ registering the rooms
  var CHARMS = {
    key: 'class-charms', short: 'charms', title: 'Charms Classroom', sub: 'Where things are taught to float. Getting them down is next term', subClosed: 'Quiet. Something hums in the rafters',
    windowLine: function (t) { var n = L.nightOf(t); return n.night > 0.55 ? 'Stars out over the academy roofs. A few of them are visibly bobbing: somebody forgot to put the astronomy homework down.' : n.dusk > 0.4 ? 'The roofs go violet. A glimmer drifts past the window and then thinks better of it and drifts back.' : 'The academy roofs and a long sky. A first-year in the courtyard is chasing her own hat. The hat is winning.'; }
  };
  var BEASTS = {
    key: 'class-beasts', short: 'beasts', title: 'Beast-keeping Classroom', sub: 'A pen, a perch and a wyrm who knows exactly what it is doing', subClosed: 'Quiet. Something is snoring in the straw',
    windowLine: function (t) { var n = L.nightOf(t); return n.night > 0.55 ? 'A moonlit paddock. A very large shape is asleep at the far end. It might be a hill. It might be a hill that snores.' : n.dusk > 0.4 ? 'The paddock glows gold. A goose is leading a tiny parade somewhere important.' : 'A green paddock under a big sky. Something shaggy is eating a fence post and is being told off.'; }
  };

  function reg(cfg, paintFn, SPOTS, EDGES, SPECS, buildFn, tickFn) {
    var T0 = 'gwi-' + cfg.key + '-', mine = SPECS.map(function (s) { return s.mine; }).filter(Boolean);
    var W = WALK[cfg.short] = makeWalk(cfg.short, SPOTS, EDGES);
    GW.Interior.addRoom({
      key: cfg.key, geom: GEOM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
      zonePoly: function () { return null; },
      title: cfg.title, sub: cfg.sub, subClosed: cfg.subClosed,
      paint: function () { return paintFn(cfg); }, overlays: function () { return overlays(cfg); },
      closed: function (sc, t) { return L.nightOf(t).night > 0.5; },
      windowLine: cfg.windowLine,
      build: function (sc, art) { sc.classArt = art; buildFn(sc, art, T0); },
      tick: function (sc, dt, t, time) { sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff(); walkTick(sc, W, dt, t); tickFn(sc, dt, t, time); },
      people: SPECS.map(function (s) { return personFor(cfg, s, W.spots, W.edges, mine); })
    });
  }

  function addPieces(sc, art, T0) {     // v16: furniture with its own depth, so a person behind a desk or a bale is drawn behind it
    var A = sc.A, cr = L.crisp, imgs = {};
    sc.boxes = Object.keys(art.pieces || {}).map(function (k) {
      cr(sc, T0 + 'pc-' + k, art.pieces[k]); var bx = art.boxes[k];
      var im = imgs[k] = A(sc.add.image(0, 0, T0 + 'pc-' + k).setOrigin(0, 0).setDepth(100 + (bx.dep[0] + bx.dep[1]) * 10));
      return { x0: bx.b[0], y0: bx.b[1], x1: bx.b[2], y1: bx.b[3], img: im };
    });
    return imgs;
  }
  // ---- Charms: the scene bits (floating lesson items, rafter glimmers, the midnight quill, the floating teacup)
  function buildCharms(sc, art, T0) {
    var A = sc.A, cr = L.crisp, i;
    cr(sc, T0 + 'items', itemSheet()); sc.frames(sc.textures.get(T0 + 'items'), 4, 12, 12);
    cr(sc, T0 + 'glim', glimmerSheet()); sc.frames(sc.textures.get(T0 + 'glim'), 4, 9, 15);
    cr(sc, T0 + 'quill', quillSheet()); sc.frames(sc.textures.get(T0 + 'quill'), 3, 16, 24);
    cr(sc, T0 + 'scroll', scrollSheet()); sc.frames(sc.textures.get(T0 + 'scroll'), 5, 26, 16);
    cr(sc, T0 + 'glow', glowCanvas(16, '#ffc870', 0.6));
    var pcs = addPieces(sc, art, T0);
    sc.items = []; sc.itemSpark = []; sc.lift = [0, 0, 0];
    art.deskPts.forEach(function (p, n) {
      var fr = ['f0', 'f1', 'f2'][n];
      var dd = pcs['desk' + n] ? pcs['desk' + n].depth : 4;
      sc.items.push(A(sc.add.image(p[0] - 1, p[1] - 5, T0 + 'items', fr).setOrigin(0.5, 1).setDepth(dd + 0.5)));
      sc.itemSpark.push(A(sc.add.image(p[0] + 7, p[1] - 17, 'gwi-sparkle', 'f0').setOrigin(0.5, 0.5).setDepth(dd + 0.7).setAlpha(0)));
    });
    sc.cup = A(sc.add.image(art.cupAt[0], art.cupAt[1], T0 + 'items', 'f0').setOrigin(0.5, 0.5).setDepth(4.1));
    sc.glims = []; sc.glimGlow = [];
    var base = [[4.5, 5.0, 80], [6.5, 4.1, 84], [8.0, 5.6, 74], [3.0, 4.6, 82], [5.9, 6.9, 76]];
    base.forEach(function (b, n) {
      var p = P(b[0], b[1], b[2]);
      sc.glims.push({ bx: p[0], by: p[1], ph: n * 1.3, im: A(sc.add.image(p[0], p[1], T0 + 'glim', 'f3').setOrigin(0.5, 1).setDepth(90)) });
      sc.glimGlow.push(A(sc.add.image(p[0], p[1] - 10, T0 + 'glow').setOrigin(0.5, 0.5).setDepth(5220).setBlendMode(ADDM()).setAlpha(0)));
    });
    sc.quill = A(sc.add.image(art.inkAt[0], art.inkAt[1] + 1, T0 + 'quill', 'f0').setOrigin(0.5, 1).setDepth(4.5));
    sc.scrollImg = A(sc.add.image(art.scrollAt[0] + 6, art.scrollAt[1] + 2, T0 + 'scroll', 'f0').setOrigin(0.5, 0.5).setDepth(4.3).setAlpha(0));
    sc.qT = 0; sc.qLines = 0; sc.zzT = 2500;
    sc.dyn.push(function (ax, ay) {        // the glimmers are clickable (they are sleepy)
      for (var n = 0; n < sc.glims.length; n++) { var gm = sc.glims[n], gx = gm.im.x, gy = gm.im.y; if (ax > gx - 8 && ax < gx + 8 && ay > gy - 16 && ay < gy + 2) { return { kind: 'static', s: { x: gx - 8, y: gy - 18, w: 16, h: 6, kind: 'parch', text: function (s2) { return isNight(s2) ? pick(['A glimmer drifts past, flame half-lidded. "Five more minutes," it hums, "of being on fire."', 'The glimmer is humming a lullaby to itself. It is, technically, the school song. Backwards.', 'A drowsy glimmer bumps gently into the rafter, says "oh", and keeps drifting.']) : pick(['A glimmer, snuffed and clinging to a rafter like a sleepy bat. It does not like being looked at before sunset.', 'The glimmers sleep through lessons. They say it is for safety. They are not wrong.']); } } }; } }
      return null;
    });
    ambOn(sc, 'staircase');
  }
  function tickCharms(sc, dt, t, time) {
    var nk = night01(t), nightOn = nk > 0.5, k = Math.min(1, dt / 260), i;
    sc.people.forEach(function (v, idx) {
      if (idx === 0) return; var n = idx - 1, seated = !v.away && !v.leaving && !v.path.length && v.at === 'stool' + n && v.alpha > 0.5;
      sc.lift[n] += ((seated ? 1 : 0) - sc.lift[n]) * k;
      var it = sc.items[n], rest = sc.classArt.deskPts[n], lift = sc.lift[n], bob = Math.sin(time / 520 + n * 2) * 1.6 * lift;
      it.setPosition(Math.round(rest[0] + (n === 1 ? 0 : -1)), Math.round(rest[1] - 5 - lift * 17 + bob));
      var spk = sc.itemSpark[n]; spk.setFrame('f' + (Math.floor(time / 300 + n) % 2)); spk.setAlpha(lift > 0.6 ? 0.5 + 0.5 * Math.sin(time / 250 + n) : 0); spk.setPosition(it.x + 7, it.y - 12);
    });
    sc.cup.setPosition(sc.classArt.cupAt[0], Math.round(sc.classArt.cupAt[1] + Math.sin(time / 640) * 2.2));
    sc.glims.forEach(function (gm, n) {
      var drift = nightOn ? 1 : 0.15, x = gm.bx + Math.sin(time / 1900 + gm.ph) * 7 * drift, y = gm.by + Math.cos(time / 1500 + gm.ph * 1.7) * 3.5 * drift;
      gm.im.setPosition(Math.round(x), Math.round(y)); gm.im.setFrame(nightOn ? 'f' + ((Math.floor(time / 380 + n) % 4 === 3) ? 2 : (Math.floor(time / 200 + n) % 2)) : 'f3'); gm.im.setAlpha(nightOn ? 1 : 0.55);
      var gl = sc.glimGlow[n]; gl.setPosition(Math.round(x), Math.round(y) - 10); gl.setAlpha(nk * (0.55 + 0.25 * Math.sin(time / 300 + n * 2)));
    });
    // the midnight quill: it writes four lines, rolls the scroll up, and tidies itself back into the inkwell
    if (nightOn) {
      sc.qT += dt; var cyc = sc.qT % 14000, lines = Math.min(4, Math.floor(cyc / 2600)), writing = cyc < 10400, tw = (cyc % 2600) / 2600;
      sc.scrollImg.setAlpha(cyc < 12000 ? 1 : 0); sc.scrollImg.setFrame('f' + (cyc < 12000 ? lines : 0));
      var sp = sc.classArt.scrollAt, qx = sp[0] + 6 + (writing ? (-8 + tw * 16) : 0), qy = sp[1] + 3 - (writing ? 2 : 6) + (writing ? Math.sin(time / 90) * 1 : 0);
      sc.quill.setPosition(Math.round(qx), Math.round(qy)); sc.quill.setFrame(writing ? (Math.floor(time / 140) % 2 ? 'f1' : 'f2') : 'f0'); sc.quill.setDepth(4.5);
      if (!writing) sc.quill.setPosition(Math.round(sc.classArt.inkAt[0]), Math.round(sc.classArt.inkAt[1] + 1));
    } else { sc.scrollImg.setAlpha(0); sc.quill.setFrame('f0'); sc.quill.setPosition(Math.round(sc.classArt.inkAt[0]), Math.round(sc.classArt.inkAt[1] + 1)); sc.qT = 0; }
    var sp2 = sc.sparks && sc.sparks['charms-midnight-quill']; if (sp2) { if (!nightOn) { sp2.setAlpha(0); sc._qHid = true; } else if (sc._qHid) { sc._qHid = false; sp2.setAlpha(0.15); } }
    if (nightOn) { sc.zzT -= dt; if (sc.zzT <= 0) { sc.zzT = 2800 + Math.random() * 2200; var gm2 = sc.glims[(Math.random() * sc.glims.length) | 0]; sc.puff(gm2.im.x + 4, gm2.im.y - 14, 'gwi-zzz', -10, 2600, 5245); } }
  }

  // ---- Beasts: the scene bits (the moss-wyrm and the owlet-cat, awake by day and asleep at night)
  function buildBeasts(sc, art, T0) {
    var A = sc.A, cr = L.crisp;
    addPieces(sc, art, T0);
    cr(sc, T0 + 'wyrm', wyrmSheet()); sc.frames(sc.textures.get(T0 + 'wyrm'), 4, 44, 30);
    cr(sc, T0 + 'owlet', owletSheet()); sc.frames(sc.textures.get(T0 + 'owlet'), 4, 22, 26);
    var np = art.nestAt, pa = art.perchAt;
    sc.wyrm = A(sc.add.image(np[0], np[1] - 2, T0 + 'wyrm', 'f0').setOrigin(0.5, 1).setDepth(3));
    sc.owlet = A(sc.add.image(pa[0], pa[1], T0 + 'owlet', 'f0').setOrigin(0.5, 1).setDepth(3));
    sc.zzT = 1800; sc.puffT = 5000; sc.blinkT = 2500; sc.blink = 0;
    ambOn(sc, 'bedroom');
  }
  function tickBeasts(sc, dt, t, time) {
    var nk = night01(t), asleep = nk > 0.5, np = sc.classArt.nestAt;
    var breath = Math.floor(time / 900) % 2, wf = asleep ? 'f' + (2 + breath) : 'f' + breath;
    sc.wyrm.setFrame(wf); sc.wyrm.setPosition(np[0], np[1] - 2);
    sc.blinkT -= dt; if (sc.blinkT <= 0) { if (sc.blink) { sc.blink = 0; sc.blinkT = 2600 + Math.random() * 3200; } else { sc.blink = 1; sc.blinkT = 160; } }
    sc.owlet.setFrame(asleep ? 'f' + (2 + (Math.floor(time / 1100) % 2)) : 'f' + sc.blink);
    if (asleep) { sc.zzT -= dt; if (sc.zzT <= 0) { sc.zzT = 2200 + Math.random() * 1800; if (Math.random() < 0.5) sc.puff(np[0] - 14, np[1] - 26, 'gwi-zzz', -11, 2600, 5245); else sc.puff(sc.owlet.x + 5, sc.owlet.y - 24, 'gwi-zzz', -11, 2600, 5245); } }
    else { sc.puffT -= dt; if (sc.puffT <= 0) { sc.puffT = 6000 + Math.random() * 4500; sc.puff(np[0] - 17, np[1] - 20, 'gwi-steam', -14, 1800, 5245); } }
    var sp = sc.sparks && sc.sparks['beasts-snore-chorus']; if (sp) { if (!asleep) { sp.setAlpha(0); sc._nHid = true; } else if (sc._nHid) { sc._nHid = false; sp.setAlpha(0.15); } }
  }

  reg(CHARMS, paintCharms, CH, CH_EDGES, CHARMS_PEOPLE, buildCharms, tickCharms);
  reg(BEASTS, paintBeasts, BE, BE_EDGES, BEASTS_PEOPLE, buildBeasts, tickBeasts);
})();
