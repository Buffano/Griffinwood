/* Griffinwood Village - js/lantern-art.js  (v54)  Art for Lanternfall and the High Pools, up in the warm red mountains
 * GW.LanternArt  { c, ax, ay } at half size, original art:
 *   bath() the bathhouse, under a dragon's soup bowl; maker() the lantern maker's, grown from a seed pod; boiler(open) the little iron door in the cliff
 *   (lit: false dark and cold, true lit, 2 by day)   house(k) 0..2; stall(kind, open) duck mask tune wind toast yesterday; lantern(c, lit) COLS 0..5; post(); stairs(w, h); arch()
 *   teen(id, pose) clove rumble sorrel / lean fall wow; monkey(k, pose, f) 0 Granny Yuzu, 1 the one in the plug, 2..5 / soak out sit
 *   fall(w, h, warm, f), water(rx, ry, warm, f), rim(rx, ry); rock(k), sponge(wet), hats: bucket() leaf() cosy() plug(); towels(), pipe()
 *   duck(s), mask(k), windup(f), paper(lit) and the creatures bat(f, lit), cat(f), otter(f), heron(f)
 *   floor(K, X, Y, px, py, cliffs) the red terraces: [colour, mask] for a map's ground()
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), A = (GW.LanternArt = {}), IA = null, MEMO = {}, OUT = 0x2b2140;
  function once(k, fn) { if (!IA) IA = GW.IslandArt; return MEMO[k] || (MEMO[k] = fn()); }
  (GW.artForget = GW.artForget || []).push(function () { MEMO = {}; });
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function P(g, x, y, c) { IA.R(g, Math.round(x), Math.round(y), 1, 1, c); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -Math.ceil(ry); y <= ry; y++) { var k = 1 - (y * y) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function line(g, x0, y0, x1, y1, w, c) { var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (var i = 0; i <= n; i++) R(g, x0 + (x1 - x0) * i / n - w / 2, y0 + (y1 - y0) * i / n - w / 2, w, w, c); }
  function h2(a, b) { return IA.h2(a, b); }
  function mix(a, b, t) { return IA.mix(a, b, t); }
  function done(o, ax, ay, x) { IA.outlinePx(o, OUT); return Object.assign({ c: o.c, ax: ax, ay: ay }, x || {}); }
  var ROCK = [0x6e2e34, 0x8e4038, 0xae5644, 0xc87058, 0xe09070, 0xf4b490], SAND = [0xb87a5c, 0xcc9070, 0xdca484, 0xe8b898, 0xf4ccac], WOOD = [0x5a2a24, 0x7e3c30, 0xa85440, 0xc87450], GO = 0xf0c24c;

  // ------------------------------------------------------------------ the ground: terraces of red rock
  A.floor = function (K, X, Y, px, py, cliffs) {
    IA = IA || GW.IslandArt; var i, f = IA.fbm(X * 0.012 + 9, Y * 0.026 + 3), h = IA.h2(px, py), wob = (IA.fbm(X * 0.011 + 2, 4) - 0.5) * 26 + Math.sin(X * 0.013) * 5;
    for (i = 0; i < cliffs.length; i++) {
      var q = cliffs[i], y0 = q[0] + wob * (q[2] == null ? 1 : q[2]), d = Y - y0; if (d < -7 || d > q[1] + 9) continue;
      if (d < 0) return [mix(ROCK[5], SAND[4], d < -4 ? 0.7 : 0.1), 1];
      if (d > q[1]) return [mix(ROCK[1], SAND[1], (d - q[1]) / 9), 1];
      var k = 3.6 - d / q[1] * 1.7 + (IA.fbm(X * 0.05, Y * 0.02 + i) - 0.5) * 2.4, st = Math.floor((d + Math.sin(X * 0.03) * 3) / 11); if (Math.floor(d + Math.sin(X * 0.03) * 3) % 11 < 2) k -= 1.3; if (st % 2) k += 0.35; if (h < 0.06) k += 1; if (Math.abs(IA.fbm(X * 0.045 + 30, 7 + i) - 0.5) < 0.012) k -= 1.6;
      return [ROCK[Math.max(0, Math.min(5, Math.round(k)))], 2];
    }
    var s = 2 + (f - 0.5) * 4, u = Y / 16 + X / 32, v = Y / 16 - X / 32, sx = Math.floor(u * 0.62), sy = Math.floor(v * 0.62), fx = u * 0.62 - sx, fy = v * 0.62 - sy, slab = IA.h2(sx, sy);     // big worn paving stones, with sand blown over them
    if (IA.fbm(X * 0.009 + 40, Y * 0.02) < 0.56) { if (fx < 0.045 || fy < 0.045) s -= 1.3; else if (fx < 0.09 || fy < 0.09) s += 0.6; s += (slab - 0.5) * 1.3; } if (h < 0.04) s += 1; else if (h > 0.96) s -= 1;
    return [SAND[Math.max(0, Math.min(4, Math.round(s)))], 0];
  };

  // ------------------------------------------------------------------ houses
  function lamp(g, x, y) { R(g, x - 4, y - 4, 9, 9, 0x4a2420); R(g, x - 3, y - 3, 7, 7, 0xffd890); R(g, x, y - 3, 1, 7, 0x4a2420); R(g, x - 3, y, 7, 1, 0x4a2420); }
  A.bath = function () {
    return once('bath', function () {
      var o = IA.cnv(196, 142), g = o.g, i, x, y;
      for (y = 78; y < 128; y++) for (x = 26; x < 170; x++) { var s = 2 - (x - 98) / 90 + (h2(x >> 1, y) - 0.5) * 0.8; if ((x - 26) % 24 < 4) s = x % 24 < 3 ? 0.4 : 1; if (y > 122) s = 0; R(g, x, y, 1, 1, (x - 26) % 24 < 4 || y > 122 || y < 82 ? WOOD[Math.max(0, Math.min(3, Math.round(s + 0.4)))] : mix(0xf0d0a8, 0xb88468, Math.max(0, Math.min(1, (x - 30) / 150)) + (y - 82) * 0.004)); }
      for (y = 0; y < 62; y++) { var t = y / 62, w = 34 + 58 * Math.pow(t, 0.62); for (x = -w; x <= w; x++) { s = 0.62 - x / 100 * 0.45 - t * 0.12 + (h2(x + 99, y) - 0.5) * 0.05; var c = mix(0x5a7ab0, 0xf4f8ff, Math.max(0, Math.min(1, s))); if ((y > 40 && y < 45) || (y > 48 && y < 50)) c = mix(0x2f56a0, 0x7aa4e0, s); if (y > 18 && y < 34 && Math.sin(x * 0.22 + 1) * 6 + 26 > y - 2 && Math.sin(x * 0.22 + 1) * 6 + 26 < y + 2) c = 0x3f6ac0; R(g, 98 + x, 18 + y, 1, 1, c); } }      // the bowl, upside down, with a wave round it
      R(g, 62, 14, 72, 6, 0xd0dcf0); R(g, 62, 14, 72, 2, 0xffffff); R(g, 5, 78, 186, 4, 0x3a5a98); R(g, 5, 78, 186, 1, 0xa8c8f0);
      [[2, 1], [186, -1]].forEach(function (q) { disc(g, q[0] + 4, 80, 4, 4, 0x3f6ac0); });
      R(g, 146, 2, 12, 26, 0xa85a30); R(g, 146, 2, 4, 26, 0xe89a60); R(g, 143, 0, 18, 5, 0xd07a42);                                    // chimney
      for (y = 0; y < 38; y++) R(g, 82, 90 + y, 34, 1, y < 2 ? WOOD[0] : 0x4a2430); for (i = 0; i < 5; i++) { R(g, 83 + i * 7, 92, 5, 17 - (i & 1) * 2, i % 2 ? 0xfff0d8 : 0x4a94a0); } R(g, 80, 88, 38, 3, WOOD[2]); [-4, 0, 4].forEach(function (q) { line(g, 99 + q, 102, 100 + q, 96, 1, 0xf0a868); });   // the door, with a striped curtain and a puff of steam on it
      [[44, 98], [66, 98], [130, 98], [154, 98]].forEach(function (p) { lamp(g, p[0], p[1]); });
      R(g, 20, 127, 156, 4, 0x8a6a60); R(g, 20, 127, 156, 1, 0xd8b8a0); R(g, 76, 130, 46, 4, 0xa8887a); R(g, 76, 130, 46, 1, 0xe8c8b0); for (i = 0; i < 6; i++) { R(g, 30 + i * 2, 114 - i * 3 + (i % 2), 9, 3, [0xffffff, 0xf0a0b0, 0xa0d0f0][i % 3]); }
      return done(o, 99, 131, { door: [0, -22], smoke: [53, -130] });
    });
  };
  A.maker = function () {                              // a seed pod as big as a house, with its ribs lit up
    return once('maker', function () {
      var o = IA.cnv(104, 132), g = o.g, x, y, i; for (y = 0; y < 96; y++) { var t = y / 96, w = 40 * Math.sin(Math.min(1, 0.12 + t * 0.98) * Math.PI * 0.86) + 4; for (x = -w; x <= w; x++) { var k = x / w, rib = Math.abs(((Math.asin(Math.max(-1, Math.min(1, k))) / Math.PI + 0.5) * 7) % 1 - 0.5), s = 0.62 - k * 0.36 - Math.abs(t - 0.4) * 0.3 + (h2(x + 60, y) - 0.5) * 0.07; R(g, 52 + x, 24 + y, 1, 1, rib > 0.43 ? 0xa84a2a : mix(0xc85a2a, 0xffc070, Math.max(0, Math.min(1, s)))); } }
      for (i = 0; i < 22; i++) line(g, 52 + Math.sin(i * 0.16) * 6, 26 - i, 53 + Math.sin(i * 0.16) * 6, 25 - i, 4 - i * 0.08, 0x6a8a3a); [[-1, 20], [1, 16]].forEach(function (q) { for (i = 0; i < q[1]; i++) R(g, 52 + q[0] * i, 25 - Math.sin(i / q[1] * 3) * 7, 2, 4, i % 4 ? 0x7a9a44 : 0x5a7a34); });
      for (i = 0; i < 30; i++) { var dw = i < 9 ? 9 * Math.sqrt(1 - Math.pow((9 - i) / 9.5, 2)) : 9; R(g, 52 - dw - 2, 92 + i, dw * 2 + 5, 1, 0x5a2a20); if (i > 2) R(g, 52 - dw, 92 + i, dw * 2 + 1, 1, i % 7 === 0 ? 0x2f6a6a : 0x4a9a94); } R(g, 57, 108, 2, 2, GO); [[32, 72], [72, 72], [52, 56]].forEach(function (p) { disc(g, p[0], p[1], 7, 7, 0x6a3020); disc(g, p[0], p[1], 5, 5, 0xffe8a0); R(g, p[0], p[1] - 5, 1, 11, 0x6a3020); R(g, p[0] - 5, p[1], 11, 1, 0x6a3020); });
      [[14, 96, 0xe85a6a], [90, 92, 0x6ab0e0], [20, 112, 0xf0c24c]].forEach(function (q) { line(g, q[0], q[1] - 12, q[0], q[1] - 5, 1, 0x4a2a1a); disc(g, q[0], q[1], 5, 5, q[2]); R(g, q[0] - 2, q[1] - 6, 5, 2, 0x4a2a1a); }); disc(g, 30, 121, 8, 3, 0x7a9a44); disc(g, 76, 121, 9, 3, 0x5a7a34);
      return done(o, 52, 122, { door: [0, -16] });
    });
  };
  A.house = function (k) {
    return once('house' + k, function () {
      var o = IA.cnv(104, 96), g = o.g, x, y, i, wall = [0xf0d8b0, 0xe8c0a0, 0xf4e0c8][k], roof = [[0x2f6a7a, 0x4a94a0, 0x8ac8c8], [0x7a4a8a, 0x9a6aaa, 0xc8a0d4], [0x3f7a4a, 0x5a9a5e, 0x9acc8c]][k], hh = [40, 48, 36][k];
      for (y = 0; y < hh; y++) for (x = 0; x < 72; x++) R(g, 16 + x, 86 - hh + y, 1, 1, x < 3 || x > 68 || y < 3 || y > hh - 4 || (k === 1 && x > 34 && x < 38) ? WOOD[x > 50 ? 1 : 2] : mix(wall, 0x8a5a48, x / 72 * 0.38 + (h2(x, y) - 0.5) * 0.06));
      for (y = 0; y < 30; y++) { var w = 26 + y * 0.82; for (x = -w; x <= w; x++) { var r = Math.floor(y / 5), q = (x + 100 + (r & 1) * 5) % 10, s = y % 5 === 4 || q < 1 ? 0 : (y % 5 === 0 || x < -w * 0.3) ? 2 : 1; R(g, 52 + x, 86 - hh - 26 + y, 1, 1, roof[s]); } } R(g, 24, 86 - hh - 28, 56, 3, roof[2]); R(g, 0, 86 - hh + 3, 104, 2, roof[0]);
      var dx = [30, 66, 52][k]; for (i = 0; i < 24; i++) R(g, dx - 7, 62 + i, 15, 1, i < 2 ? WOOD[0] : [0xc85a48, 0x4a88a8, 0xd8983a][k]); R(g, dx + 4, 74, 2, 2, GO); [[60, 60], [34, 60], [28, 64]].slice(k, k + 1).concat(k === 1 ? [[34, 52]] : k === 0 ? [[76, 60]] : [[76, 64]]).forEach(function (p) { lamp(g, p[0], p[1]); });
      R(g, 12, 85, 80, 3, 0x8a6a60); R(g, 12, 85, 80, 1, 0xd8b8a0); return done(o, 52, 87);
    });
  };
  A.boiler = function (open) {
    return once('boiler' + (open ? 1 : 0), function () {
      var o = IA.cnv(92, 62), g = o.g, i; [[8, 20], [20, 8], [74, 14]].forEach(function (q, n) { R(g, q[0], q[1], 7, 60 - q[1], 0xa85a30); R(g, q[0], q[1], 2, 60 - q[1], 0xf0b080); R(g, q[0] - 1, q[1] + 12, 9, 3, 0x7a3a20); if (n === 1) { R(g, q[0], q[1], 40, 7, 0xa85a30); R(g, q[0], q[1], 40, 2, 0xf0b080); } });
      disc(g, 46, 38, 20, 20, 0x4a4654); disc(g, 46, 38, 18, 18, 0x74707e); disc(g, 45, 36, 15, 15, 0x8e8a98); for (i = 0; i < 12; i++) P(g, 46 + Math.cos(i * 0.524) * 18, 38 + Math.sin(i * 0.524) * 18, 0xe0dce8);
      disc(g, 46, 41, 10, 11, 0x2a2430); disc(g, 46, 42, 8, 9, open ? 0xf08a3a : 0x3a3440); if (open) { disc(g, 46, 45, 6, 5, 0xffd060); disc(g, 46, 47, 3, 3, 0xfff6c0); } else { R(g, 38, 41, 17, 2, 0x5a5464); R(g, 38, 47, 17, 2, 0x5a5464); }
      disc(g, 68, 20, 6, 6, 0x4a4654); disc(g, 68, 20, 4, 4, 0xfff6e0); line(g, 68, 20, open ? 71 : 65, open ? 18 : 22, 1, 0xc83a3a); R(g, 28, 57, 36, 4, 0x6a5a5a); return done(o, 46, 60);
    });
  };
  A.stairs = function (w, h) { return once('stairs' + w + 'x' + h, function () { var o = IA.cnv(w + 8, h + 6), g = o.g, n = Math.round(h / 5), i; for (i = 0; i < n; i++) { var y = 3 + i * h / n, k = i / n, ex = k * 4; R(g, 4 - ex, y, w + ex * 2, Math.ceil(h / n), mix(0xd8a88c, 0xf0c8ac, k)); R(g, 4 - ex, y, w + ex * 2, 1, 0xffe8d0); R(g, 4 - ex, y + Math.ceil(h / n) - 1, w + ex * 2, 1, 0x9a5a48); } R(g, 0, 2, 4, h + 2, 0xae5644); R(g, w + 4, 2, 4, h + 2, 0x8e4038); R(g, 0, 2, 4, 2, 0xf4b490); R(g, w + 4, 2, 4, 2, 0xf4b490); return done(o, w / 2 + 4, h + 4); }); };
  A.arch = function () { return once('arch', function () { var o = IA.cnv(92, 92), g = o.g, i; [[14, 0], [70, 0]].forEach(function (p) { R(g, p[0], 20, 8, 68, WOOD[2]); R(g, p[0], 20, 2, 68, 0xe8a080); R(g, p[0] - 2, 84, 12, 5, 0x8a6a60); }); for (i = 0; i < 84; i++) { var y = 14 - Math.sin(i / 83 * Math.PI) * 9; R(g, 4 + i, y, 1, 8, i % 9 < 1 ? WOOD[1] : WOOD[2]); P(g, 4 + i, y, 0xf0b090); } R(g, 32, 24, 28, 12, 0xfff0d8); R(g, 36, 28, 8, 2, 0x5a3420); R(g, 47, 28, 9, 2, 0x5a3420); for (i = 0; i < 3; i++) disc(g, 40 + i * 6, 32, 1.5, 1.5, 0x6ab0e0); return done(o, 46, 88); }); };
  A.post = function () { return once('post', function () { var o = IA.cnv(20, 96), g = o.g; R(g, 8, 6, 4, 84, WOOD[1]); R(g, 8, 6, 1, 84, WOOD[3]); R(g, 5, 88, 10, 4, 0x8a6a60); disc(g, 9, 5, 3, 3, GO); return done(o, 10, 91); }); };
  A.COLS = [['Poppy', 0xe85a5a], ['Marigold', 0xf4a83a], ['Buttercup', 0xf4d85a], ['Fern', 0x6cb86a], ['Bluebell', 0x6a90e8], ['Plum', 0xb07ad8]];
  A.lantern = function (k, lit, big) { lit = +lit || 0; return once('lan' + k + (lit | 0) + (big ? 'b' : ''), function () { var s = big ? 2 : 1, o = IA.cnv(16 * s, 22 * s), g = o.g, c = A.COLS[k][1], d = lit === 2 ? mix(c, 0x6a4a50, 0.22) : lit ? c : mix(c, 0x4a3a52, 0.55), i; R(g, 8 * s - 1, 0, 1, 4 * s, 0x4a2a1a); disc(g, 8 * s - 1, 11 * s, 6 * s, 6 * s, mix(d, 0x3a1a2a, 0.25)); disc(g, 8 * s - 2, 11 * s - 1, 5.4 * s, 5.6 * s, d); if (lit && lit !== 2) { disc(g, 8 * s - 1, 11 * s, 3.6 * s, 4.4 * s, mix(c, 0xffffff, 0.5)); disc(g, 8 * s - 1, 12 * s, 2 * s, 2.6 * s, 0xfffbe0); } for (i = -1; i < 2; i += 2) for (var y = -5 * s; y <= 5 * s; y++) P(g, 8 * s - 1 + i * 3 * s * Math.sqrt(1 - y * y / (36 * s * s)), 11 * s + y, mix(d, 0x3a1a2a, 0.35)); R(g, 6 * s, 4 * s, 4 * s - 1, 2 * s, 0x5a3a20); R(g, 6 * s, 17 * s, 4 * s - 1, s, 0x5a3a20); R(g, 8 * s - 1, 18 * s, 1, 3 * s, GO); return done(o, 8 * s - 1, 0); }); };

  // ------------------------------------------------------------------ the night market
  var ST = { duck: [0x4a90d0, 0xf4f8ff], mask: [0xc84a5a, 0xf8e0b0], tune: [0xf0a83a, 0xfff4d0], wind: [0x5aa87a, 0xf0f8e0], toast: [0xd8683a, 0xfbe0b0], yesterday: [0x6a4aa0, 0xd0c0f0] };
  A.stall = function (kind, open) {
    return once('stall' + kind + (open ? 1 : 0), function () {
      var o = IA.cnv(92, 86), g = o.g, i, x, S = ST[kind]; R(g, 10, 20, 4, 62, WOOD[1]); R(g, 78, 20, 4, 62, WOOD[1]); R(g, 14, 28, 64, 30, open ? 0x4a2a38 : WOOD[2]);
      if (!open) for (i = 0; i < 6; i++) { R(g, 14, 28 + i * 5, 64, 1, WOOD[1]); R(g, 14, 29 + i * 5, 64, 1, WOOD[3]); } R(g, 8, 56, 76, 5, WOOD[3]); R(g, 8, 56, 76, 1, 0xf0b890); R(g, 10, 61, 72, 20, WOOD[2]); for (i = 0; i < 6; i++) R(g, 10 + i * 12, 61, 1, 20, WOOD[1]);
      for (i = 0; i < 88; i++) { x = 2 + i; var c = Math.floor(i / 11) % 2 ? S[1] : S[0], y = 24 + Math.abs(Math.sin(i / 11 * Math.PI)) * 5; for (var j = 8 + Math.abs(i - 44) * 0.02; j < y; j++) R(g, x, j, 1, 1, mix(c, 0x3a1a3a, (j - 8) / 26 * 0.35)); }
      if (open) {
        if (kind === 'duck') [22, 38, 54, 68].forEach(function (q, n) { disc(g, q, 51, 5, 3.4, 0xf8d84a); disc(g, q + 3, 46, 3, 3, 0xf8d84a); R(g, q + 6, 46, 2, 1, 0xf08a3a); P(g, q + 4, 45, OUT); }); if (kind === 'mask') [24, 40, 56, 70].forEach(function (q, n) { mask(g, q, 42 + (n % 2) * 3, n, 6); });
        if (kind === 'tune') [22, 34, 46, 58, 70].forEach(function (q, n) { disc(g, q, 42, 5, 5, A.COLS[n][1]); disc(g, q, 42, 2, 3, 0xfffbe0); R(g, q - 1, 30, 1, 7, 0xd8b080); }); if (kind === 'wind') [26, 46, 66].forEach(function (q, n) { disc(g, q, 51, 6, 3.6, [0x6cc08a, 0xe8785a, 0x6ab0e0][n]); disc(g, q + 5, 46, 3, 3, [0x6cc08a, 0xe8785a, 0x6ab0e0][n]); P(g, q + 6, 45, OUT); R(g, q - 7, 45, 1, 5, GO); R(g, q - 9, 44, 5, 2, GO); });
        if (kind === 'toast') { for (i = 0; i < 6; i++) { line(g, 20 + i * 10, 54, 23 + i * 10, 38, 1, 0xe8c890); disc(g, 23 + i * 10, 40, 3, 4, i % 2 ? 0xd88a3c : 0xf4e0b0); } R(g, 36, 50, 22, 5, 0x4a4654); R(g, 38, 49, 18, 1, 0xf08a3a); } if (kind === 'yesterday') { disc(g, 46, 47, 8, 8, 0x9ab0f0); disc(g, 43, 44, 3, 3, 0xffffff); R(g, 38, 53, 17, 3, GO); for (i = 0; i < 9; i++) P(g, 18 + (i * 23) % 56, 31 + (i * 7) % 14, 0xfff0a0); }
      } R(g, 34, 64, 24, 12, 0xfff0d8); if (kind === 'yesterday') { R(g, 42, 67, 8, 2, 0x5a3420); R(g, 38, 71, 16, 1, 0x5a3420); } else { R(g, 38, 68, 16, 1, 0x5a3420); R(g, 40, 71, 11, 1, 0x5a3420); }
      return done(o, 46, 82);
    });
  };
  function mask(g, x, y, k, r) { var c = [0xe85a4a, 0xf4f0e4, 0x6cc08a, 0x8a6ad0][k], q; disc(g, x, y, r, r * 1.1, c); if (k === 0) { [[-1], [1]].forEach(function (s) { line(g, x + s[0] * r * 0.5, y - r * 0.8, x + s[0] * r, y - r * 1.6, 2, 0xf4ecd0); }); } if (k === 1) { [[-1], [1]].forEach(function (s) { disc(g, x + s[0] * r * 0.7, y - r, 2, 3, c); }); } if (k === 2) { [[-1], [1]].forEach(function (s) { disc(g, x + s[0] * r * 0.55, y - r * 0.9, 2, 2, 0x9ae0b0); }); } if (k === 3) for (q = -2; q < 3; q++) R(g, x + q * r * 0.4, y - r * 1.5 + Math.abs(q), 1, 3, 0xffd060); R(g, x - r * 0.55, y - r * 0.25, 2, 2, OUT); R(g, x + r * 0.35, y - r * 0.25, 2, 2, OUT); R(g, x - r * 0.35, y + r * 0.5, r * 0.8, 1, k === 1 ? 0xe85a6a : OUT); P(g, x - r * 0.35 - 1, y + r * 0.5 - 1, k === 1 ? 0xe85a6a : OUT); P(g, x - r * 0.35 + Math.round(r * 0.8), y + r * 0.5 - 1, k === 1 ? 0xe85a6a : OUT); P(g, x - r * 0.7, y + r * 0.2, 0xffb0a0); P(g, x + r * 0.7, y + r * 0.2, 0xffb0a0); }
  A.mask = function (k, r) { r = r || 9; return once('mask' + k + '-' + r, function () { var o = IA.cnv(r * 3 + 2, r * 4), g = o.g; mask(g, r * 1.5, r * 2.2, k, r); return done(o, r * 1.5, r * 2.2); }); };
  A.duck = function (s) { return once('duck' + s, function () { var o = IA.cnv(22 * s, 20 * s), g = o.g; disc(g, 9 * s, 13 * s, 8 * s, 5 * s, 0xf0c030); disc(g, 8 * s, 12 * s, 7 * s, 4 * s, 0xf8dc50); disc(g, 14 * s, 6 * s, 5 * s, 5 * s, 0xf8dc50); disc(g, 13 * s, 5 * s, 3 * s, 3 * s, 0xfff09a); R(g, 18 * s, 6 * s, 3 * s, 2 * s, 0xf08a3a); R(g, 15 * s, 4 * s, s * 1.4, s * 1.4, OUT); disc(g, 7 * s, 11 * s, 4 * s, 2 * s, 0xe8b428); R(g, 1 * s, 8 * s, 2 * s, 3 * s, 0xf8dc50); return done(o, 10 * s, 17 * s); }); };
  A.windup = function (f) { return once('windup' + f, function () { var o = IA.cnv(28, 24), g = o.g, s = f % 2; disc(g, 13, 15, 8, 5, 0x5ab07a); disc(g, 12, 13, 6, 3, 0x9ae0b0); disc(g, 21, 9, 4, 4, 0x5ab07a); P(g, 22, 8, OUT); R(g, 24, 10, 2, 1, 0x9ae0b0); R(g, 19, 4, 1, 3, 0xf4ecd0); R(g, 9 - s, 20, 3, 2, GO); R(g, 16 + s, 20, 3, 2, GO); R(g, 2, 13, 4, 1, 0xc8ccd8); R(g, 1, s ? 9 : 11, 2, s ? 9 : 5, 0xe0e4f0); for (var i = 0; i < 4; i++) P(g, 9 + i * 3, 15, GO); return done(o, 13, 22); }); };
  A.paper = function (lit) { lit = +lit || 0; return once('paper' + (lit | 0), function () { var o = IA.cnv(28, 58), g = o.g; R(g, 4, 6, 3, 48, WOOD[1]); R(g, 4, 6, 1, 48, WOOD[3]); R(g, 4, 6, 16, 2, WOOD[2]); R(g, 1, 53, 9, 3, 0x8a6a60); var L = A.lantern(1, lit).c; g.drawImage(L, 11, 8); return done(o, 5, 55); }); };

  // ------------------------------------------------------------------ who lives here
  A.TEENS = { clove: { c: [0x6a4a9a, 0x8a6aba, 0xb49ae0], b: 0xe8d8f4, h: 0xf08ab0, name: 'Clove', role: 'Teenage dragon. It is not a phase' }, rumble: { c: [0x2f6a7a, 0x4a94a4, 0x8accd0], b: 0xe0f4e8, h: 0xf4c84a, name: 'Rumble', role: 'Teenage dragon. Whatever' }, sorrel: { c: [0x9a4a24, 0xc8703a, 0xf0a868], b: 0xfff0d0, h: 0x6ac08a, name: 'Sorrel', role: 'Teenage dragon. Did not laugh' } };
  A.teen = function (id, pose) {
    return once('teen' + id + pose, function () {
      var T = A.TEENS[id], C = T.c, o = IA.cnv(80, 84), g = o.g, i, fall = pose === 'fall', wow = pose === 'wow', dx = fall ? 8 : 0, dy = fall ? 6 : 0;
      for (i = 0; i < 26; i++) disc(g, 30 - i * 0.95, 70 + Math.sin(i * 0.2) * 6, 5 - i * 0.15, 4 - i * 0.12, C[i % 5 === 4 ? 0 : 1]); line(g, 7, 65, 2, 59, 3, T.h); line(g, 7, 65, 1, 66, 2, T.h);
      disc(g, 28, 78, 8, 3.4, C[0]); disc(g, 48, 79, 9, 3.6, C[1]); [22, 25, 28, 44, 48, 52].forEach(function (x) { P(g, x, 80, 0xf4ecd0); });                     // feet that he will grow into
      disc(g, 38, 60, 14, 17, C[1]); disc(g, 34, 56, 8, 12, C[2]); disc(g, 41, 62, 9, 13, T.b); for (i = 0; i < 5; i++) R(g, 34, 53 + i * 5, 15, 1, mix(T.b, C[1], 0.45));
      line(g, 27, 48, 14, 38, 3, C[0]); for (i = 0; i < 12; i++) line(g, 26 - i * 0.9, 50 + i * 0.5, 14 - i * 0.2, 38 + i * 1.3, 1, i % 4 ? T.h : C[0]);                                      // wings, not quite enough of them
      for (i = 0; i < 20; i++) disc(g, 40 + i * 0.5 + dx * i / 20, 46 - i * 1.3 + dy * i / 20, 7 - i * 0.1, 5, i % 5 === 4 ? C[0] : C[1]); var hx = 52 + dx, hy = 18 + dy;
      disc(g, hx, hy, 11, 9, C[1]); disc(g, hx - 2, hy - 3, 8, 5, C[2]); disc(g, hx + 9, hy + 4, 8, 5, C[1]); disc(g, hx + 9, hy + 3, 7, 3, C[2]); P(g, hx + 15, hy + 1, OUT); P(g, hx + 12, hy + 1, OUT);
      line(g, hx - 6, hy - 6, hx - 14, hy - 13, 3, 0xf4ecd0); line(g, hx - 1, hy - 8, hx - 6, hy - 16, 3, 0xf4ecd0);
      if (wow) { disc(g, hx + 2, hy - 1, 3.4, 4, 0xffffff); R(g, hx + 2, hy - 2, 2, 3, OUT); disc(g, hx + 9, hy + 8, 4, 3, 0x7a2a3a); } else if (fall) { disc(g, hx + 2, hy - 1, 3.4, 3.4, 0xffffff); P(g, hx + 3, hy - 1, OUT); line(g, hx + 5, hy + 8, hx + 13, hy + 6, 1, OUT); } else { R(g, hx, hy - 1, 6, 1, OUT); R(g, hx + 2, hy, 3, 2, OUT); line(g, hx + 5, hy + 8, hx + 13, hy + 8, 1, C[0]); }
      for (i = 0; i < 9; i++) line(g, hx - 4 + i, hy - 9, hx + 1 + i * 0.9, hy - 3 + (i % 3) - (wow ? 4 : 0), 2, i % 3 ? T.h : mix(T.h, 0xffffff, 0.4));                                               // the fringe
      if (fall || wow) { line(g, 48, 50, 60, 42, 4, C[1]); line(g, 30, 52, 20, 44, 4, C[0]); } else { line(g, 30, 54, 48, 60, 5, C[0]); line(g, 48, 54, 32, 61, 5, C[1]); }
      return done(o, 38, 81);
    });
  };
  A.MONK = [{ f: [0xb8aca8, 0xe0d8d4, 0xfffaf4], name: 'Granny Yuzu', role: 'In charge of the pools' }, { f: [0xa89c94, 0xd0c8c0, 0xf4ece4], name: 'Bobbin', role: 'Snow monkey, with a hat' }, { f: [0xb4a890, 0xdcd0b8, 0xfaf2e0] }, { f: [0xa8a4b0, 0xd0ccd8, 0xf4f0fa] }, { f: [0xb8a498, 0xe0ccc0, 0xfff0e6] }, { f: [0xa8a89c, 0xd4d4c8, 0xf8f8ee] }];
  A.monkey = function (k, pose, f, hat) {
    return once('monk' + k + pose + f + (hat || ''), function () {
      var F = A.MONK[k].f, o = IA.cnv(36, 46), g = o.g, i, soak = pose === 'soak', b = f ? 1 : 0, sh = pose === 'out' && f ? 1 : 0, y0 = (soak ? 24 : 14) + (soak ? b : 0), x = 18 + sh;
      if (!soak) { disc(g, 12, 42, 4, 2, F[0]); disc(g, 24, 42, 4, 2, F[0]); disc(g, x, 33, 9, 9, F[1]); disc(g, x - 2, 30, 6, 6, F[2]); disc(g, x + 1, 35, 5, 5, F[2]); if (pose === 'out') { line(g, x - 8, 28, x + 4, 32, 4, F[0]); line(g, x + 8, 28, x - 4, 33, 4, F[1]); } else { line(g, x - 8, 28, x - 9, 38, 4, F[0]); line(g, x + 8, 28, x + 9, 37, 4, F[1]); } for (i = 0; i < 14; i++) P(g, x - 9 + (i * 7) % 18, 26 + (i * 5) % 14, i % 2 ? F[2] : F[0]); }
      else { disc(g, x, y0 + 13, 9, 5, F[1]); disc(g, x - 2, y0 + 11, 6, 3, F[2]); }
      disc(g, x, y0, 9, 8, F[1]); disc(g, x - 2, y0 - 3, 6, 4, F[2]); disc(g, x - 9, y0 + 1, 2, 2.6, 0xe08a80); disc(g, x + 9, y0 + 1, 2, 2.6, 0xe08a80); for (i = 0; i < 10; i++) P(g, x - 9 + i * 2, y0 + 7 + (i % 2), F[2]);
      disc(g, x, y0 + 2, 6, 5, 0xe8958a); disc(g, x, y0 + 4, 4, 3, 0xf4b0a4); P(g, x - 1, y0 + 3, 0x8a4a48); P(g, x + 1, y0 + 3, 0x8a4a48);
      if (pose === 'out') { R(g, x - 4, y0, 3, 2, OUT); R(g, x + 2, y0, 3, 2, OUT); R(g, x - 3, y0 + 6, 7, 1, 0x7a3a3a); P(g, x - 3 + b, y0 + 7, 0x7a3a3a); P(g, x + 2 - b, y0 + 5, 0x7a3a3a); line(g, x - 5, y0 - 2, x - 1, y0 - 1, 1, 0x7a5a50); line(g, x + 5, y0 - 2, x + 1, y0 - 1, 1, 0x7a5a50); } else { line(g, x - 5, y0 + 1, x - 2, y0 + 1, 1, OUT); line(g, x + 2, y0 + 1, x + 5, y0 + 1, 1, OUT); P(g, x - 5, y0, OUT); P(g, x + 5, y0, OUT); line(g, x - 2, y0 + 6, x + 2, y0 + 6, 1, 0x8a4a48); P(g, x - 3, y0 + 5, 0x8a4a48); P(g, x + 3, y0 + 5, 0x8a4a48); }
      if (k === 0) { R(g, x - 7, y0 - 11, 15, 5, 0xffffff); R(g, x - 7, y0 - 8, 15, 1, 0x7ab0e0); R(g, x - 6, y0 - 12, 13, 1, 0xf0f4ff); } if (hat === 'plug') { disc(g, x, y0 - 8, 8, 3, 0x2f3a4a); disc(g, x, y0 - 10, 7, 3, 0x4a5a70); R(g, x - 1, y0 - 15, 2, 4, 0xd0d4e0); disc(g, x, y0 - 16, 2, 2, 0xe8ecf4); } if (hat === 'cosy') cosyAt(g, x, y0 - 9); if (k > 1 && k % 2 === 0) { R(g, x - 5, y0 - 10, 11, 3, [0xf0a0b0, 0xa0d8b0][k / 2 % 2]); }
      return done(o, 18, soak ? 40 : 43);
    });
  };
  function cosyAt(g, x, y) { disc(g, x, y, 9, 7, 0xe85a7a); for (var i = -8; i <= 8; i += 4) R(g, x + i, y - 6 + Math.abs(i) * 0.6, 2, 12 - Math.abs(i) * 0.6, 0xfff0d8); disc(g, x, y - 8, 3, 3, 0xf4c84a); R(g, x - 9, y + 5, 19, 2, 0xb83a5a); }
  A.cosy = function () { return once('cosy', function () { var o = IA.cnv(26, 24), g = o.g; cosyAt(g, 12, 14); return done(o, 12, 21); }); };
  A.bucket = function () { return once('bucket', function () { var o = IA.cnv(24, 24), g = o.g, i; for (i = 0; i < 13; i++) R(g, 5 + i * 0.25, 8 + i, 14 - i * 0.5, 1, i === 3 || i === 10 ? 0x8a8a9a : 0xc88c50); disc(g, 12, 8, 7, 2, 0x6a4a30); for (i = 0; i < 14; i++) P(g, 5 + i, 8 - Math.sin(i / 13 * 3.14) * 6, 0x8a8a9a); return done(o, 12, 21); }); };
  A.leaf = function () { return once('leaf', function () { var o = IA.cnv(28, 18), g = o.g, i; for (i = 0; i < 22; i++) R(g, 3 + i, 9 - Math.sin(i / 21 * 3.14) * 6, 1, Math.sin(i / 21 * 3.14) * 9 + 1, i % 5 === 2 ? 0x4a7a3a : 0x7ab050); line(g, 3, 9, 26, 10, 1, 0xc0dc8a); return done(o, 14, 14); }); };
  A.plug = function () { return once('plug', function () { var o = IA.cnv(30, 26), g = o.g, i; disc(g, 14, 19, 12, 5, 0x2f3a4a); disc(g, 14, 16, 11, 5, 0x4a5a70); disc(g, 12, 15, 6, 2, 0x7a8aa0); R(g, 13, 8, 3, 6, 0xd0d4e0); for (i = 0; i < 12; i++) P(g, 14 + Math.cos(i * 0.52) * 4, 5 + Math.sin(i * 0.52) * 4, 0xe8ecf4); return done(o, 14, 23); }); };
  A.rock = function (k) { return once('rock' + k, function () { var w = [44, 38, 32, 26, 20][k], h = w * 0.62, o = IA.cnv(w + 4, h + 6), g = o.g, x, y; for (y = 0; y < h; y++) { var q = Math.sqrt(1 - Math.pow((y - h * 0.55) / (h * 0.6), 2)) || 0, ww = w / 2 * q; for (x = -ww; x < ww; x++) { var s = 3.5 - (x / w * 2 + y / h * 2) + (h2(x + k * 9 + 40, y) - 0.5) * 1.2; R(g, w / 2 + 2 + x, y + 2, 1, 1, ROCK[Math.max(0, Math.min(5, Math.round(s)))]); } } return done(o, w / 2 + 2, h + 2); }); };
  A.sponge = function () { return once('sponge', function () { var o = IA.cnv(112, 74), g = o.g, i, x, y; for (y = 0; y < 62; y++) for (x = 0; x < 100; x++) { var e = Math.pow(Math.abs(x - 50) / 50, 5) + Math.pow(Math.abs(y - 32) / 31, 5); if (e > 1) continue; R(g, 5 + x, 5 + y, 1, 1, mix(0xf8e078, 0xc88a30, Math.max(0, Math.min(1, x / 160 + y / 90 + (h2(x, y) - 0.5) * 0.2)))); } for (i = 0; i < 46; i++) { x = 12 + h2(i, 3) * 86; y = 10 + h2(i, 5) * 50; var r = 1 + h2(i, 8) * 3; disc(g, x, y, r, r * 0.8, 0xa86a24); disc(g, x, y + 1, r * 0.6, r * 0.4, 0x7a4a1a); } return done(o, 56, 66); }); };
  A.towels = function () { return once('towels', function () { var o = IA.cnv(46, 44), g = o.g, i; R(g, 4, 6, 3, 36, WOOD[1]); R(g, 38, 6, 3, 36, WOOD[1]); R(g, 2, 8, 42, 3, WOOD[3]); R(g, 2, 24, 42, 3, WOOD[3]); [[8, 0xf0a0b0], [18, 0xffffff], [28, 0xa0d0f0]].forEach(function (q, n) { R(g, q[0], 8, 9, 13 + n, q[1]); R(g, q[0], 17 + n, 9, 1, 0xffffff); R(g, q[0] + 2, 24, 9, 12 + n, [0xa0d8b0, 0xf4d890, 0xd0b0f0][n]); }); return done(o, 23, 41); }); };
  A.pipe = function (mouth) { return once('pipe' + (mouth ? 1 : 0), function () { var o = IA.cnv(48, 40), g = o.g, i; R(g, 2, 10, 32, 13, 0xa85a30); R(g, 2, 10, 32, 4, 0xf0b080); R(g, 2, 21, 32, 2, 0x7a3a20); R(g, 30, 7, 9, 19, 0xc87848); R(g, 30, 7, 9, 3, 0xffc898); R(g, 36, 10, 4, 13, 0x3a2430); if (mouth) for (i = 0; i < 22; i++) line(g, 38, 12 + (i % 9), 42 + h2(i, 2) * 5, 14 + h2(i, 4) * 18, 1, [0xe6c057, 0xf6da80, 0xa8842e][i % 3]); return done(o, 24, 26); }); };
  A.kettle = function () { return once('kettle', function () { var o = IA.cnv(28, 26), g = o.g, i; disc(g, 13, 17, 9, 6, 0xc87848); disc(g, 11, 14, 6, 3, 0xffc898); line(g, 20, 16, 25, 10, 3, 0xa85a30); R(g, 11, 8, 5, 3, 0xa85a30); for (i = 0; i < 14; i++) P(g, 6 + i, 9 - Math.sin(i / 13 * 3.14) * 6, 0x4a4654); return done(o, 13, 23); }); };

  safeAdd(); function safeAdd() { var D = GW.DragonArt; if (!D) return; Object.assign(D.THIM, {       // six more Thimblings, who came up the mountain for the weather
    cumin: { hat: [0x9aa6b8, 0xd8e0ec, 0x68748a], coat: 0xd8683a, skin: 0xa86a48, hair: 0x5a5058, apron: 0xfff4e0, name: 'Old Cumin', role: 'Toasts things on sticks (Thimbling)' }, yester: { hat: [0x8a6ad0, 0xc8b0f4, 0x5a3f9a], coat: 0x3a2a6a, skin: 0xf6d0b0, hair: 0xe8e0f0, name: 'Madam Yesterday', role: 'Tells you about yesterday (Thimbling)' },
    wick: { hat: [0xf0a83a, 0xffe0a0, 0xb87420], coat: 0xa83a4a, skin: 0x8a5438, hair: 0x2a1a18, apron: 0xf4d8a0, name: 'Wick', role: 'Makes the lanterns (Thimbling)' }, s1: { hat: [0x4a90d0, 0xa8d4f8, 0x2f6098], coat: 0xf0d05a, skin: 0xe8b48a, hair: 0x7a3a20, name: 'Bibb', role: 'Minds the ducks (Thimbling)' },
    s2: { hat: [0xc84a5a, 0xf4a0a8, 0x8a2a3a], coat: 0xf4f0e4, skin: 0xd89a70, hair: 0x2a1a18, name: 'Moppet', role: 'Has a face for everything (Thimbling)' }, s3: { hat: [0x5aa87a, 0xa8e0bc, 0x3a7a54], coat: 0x7a5ab0, skin: 0xf6d0b0, hair: 0xe8a040, name: 'Sprocket', role: 'Winds things up (Thimbling)' }, s4: { hat: [0xf0d060, 0xfff0b0, 0xb89030], coat: 0x3f8a8a, skin: 0xa86a48, hair: 0x4a3020, name: 'Chime', role: 'Plays the lanterns (Thimbling)' } }); }

  // ------------------------------------------------------------------ water
  A.rim = function (rx, ry) { return once('rim' + rx + 'x' + ry, function () { var o = IA.cnv(rx * 2 + 24, ry * 2 + 26), g = o.g, cx = rx + 12, cy = ry + 12, i; disc(g, cx, cy + 3, rx + 9, ry + 7, ROCK[1]); disc(g, cx, cy, rx + 9, ry + 7, 0xe8b898); disc(g, cx, cy + 1, rx + 1, ry + 1, ROCK[0]); disc(g, cx, cy + 4, rx - 1, ry - 3, 0x9a5a4a); for (i = 0; i < rx * 0.7; i++) { var a = h2(i, 1) * 6.28, q = Math.sqrt(h2(i, 2)) * 0.86; R(g, cx + Math.cos(a) * rx * q, cy + 4 + Math.sin(a) * (ry - 3) * q, 3, 1, i % 2 ? 0xb87058 : 0x7e463c); } for (i = 0; i < 40; i++) { a = i / 40 * 6.283; disc(g, cx + Math.cos(a) * (rx + 5), cy + Math.sin(a) * (ry + 4), 4 + h2(i, 6) * 3, 3 + h2(i, 7) * 2, [0xd89878, 0xf0c8a8, 0xc07a60][i % 3]); } return done(o, cx, cy); }); };
  A.water = function (rx, ry, warm, f) { return once('wat' + rx + 'x' + ry + (warm ? 1 : 0) + f, function () { var o = IA.cnv(rx * 2 + 2, ry * 2 + 2), g = o.g, C = warm ? [0x2f9a9a, 0x5ac8bc, 0xa8f0dc] : [0x3a6aa0, 0x5a8cc4, 0xb0d0f0], i; disc(g, rx, ry, rx, ry, C[0]); disc(g, rx, ry + 2, rx - 5, ry - 4, C[1]); for (i = 0; i < rx * 0.6; i++) { var a = h2(i, 11) * 6.28, q = Math.sqrt(h2(i, 12)) * 0.88, w = 4 + h2(i, 13) * 9; R(g, rx + Math.cos(a) * rx * q - w / 2 + (f ? 2 : 0), ry + Math.sin(a) * ry * q, w, 1, (i + f) % 3 ? C[2] : mix(C[1], 0xffffff, 0.2)); } return { c: o.c, ax: rx, ay: ry }; }); };
  A.fall = function (w, h, warm, f) { return once('fall' + w + 'x' + h + (warm ? 1 : 0) + f, function () { var o = IA.cnv(w, h), g = o.g, C = warm ? [0x4ab8b0, 0x8ae4d4, 0xe8fff6] : [0x4a7cb8, 0x84b0e4, 0xeaf4ff], x, y; for (x = 0; x < w; x++) for (y = 0; y < h; y++) { var k = (y + h2(x, 3) * 40 - f * 5 + 80) % 15; R(g, x, y, 1, 1, x < 1 || x > w - 2 ? C[0] : k < 3 ? C[2] : k < 9 ? C[1] : C[0]); } for (x = 0; x < w; x += 2) R(g, x + (f & 1), h - 3 + h2(x, f) * 2, 2, 2, 0xffffff); return { c: o.c, ax: w / 2, ay: 0 }; }); };

  A.stream = function (dx, dy, st, f) {                  // st: 0 dry bed, 1 cold, 2 warm. Half-size pixels, from the top end down
    return once('str' + dx + ',' + dy + ',' + st + f, function () {
      var w = Math.abs(dx) + 26, h = dy + 22, o = IA.cnv(w, h), g = o.g, n = Math.ceil(Math.hypot(dx, dy) * 1.5), i, x0 = dx < 0 ? w - 13 : 13, C = st === 2 ? [0x2f9a9a, 0x5ac8bc, 0xc8fff0] : [0x3a6aa0, 0x5a8cc4, 0xd0e8ff];
      function at(k) { return [x0 + dx * k + Math.sin(k * 6.28) * 5, 11 + dy * k]; } for (i = 0; i <= n; i++) { var p = at(i / n); if (!st) { disc(g, p[0], p[1], 8, 5, 0xf0c8a8); } }
      for (i = 0; i <= n; i++) { p = at(i / n); disc(g, p[0], p[1] + 1, 6, 3.6, st ? C[0] : ROCK[1]); } for (i = 0; i <= n; i++) { p = at(i / n); disc(g, p[0], p[1] + 1, 4, 2.4, st ? C[1] : 0x9a5a4a); if (st && (i + f * 4) % 9 < 3) R(g, p[0] - 2 + (i * 7) % 5, p[1], 3, 1, C[2]); }
      return { c: o.c, ax: x0, ay: 11 };
    });
  };

  // ------------------------------------------------------------------ small creatures
  A.bat = function (f, lit) { return once('bat' + f + (lit ? 1 : 0), function () { var o = IA.cnv(18, 24), g = o.g, c = lit ? 0xf4a83a : 0x9a6a5a; R(g, 8, 0, 1, 4, 0x4a2a1a); disc(g, 8, 11, 6, 7, c); disc(g, 7, 10, 4, 5, lit ? 0xffd080 : 0xb88474); if (f) { disc(g, 8, 13, 3, 3, 0x6a4a5a); P(g, 7, 13, 0xffffff); P(g, 9, 13, 0xffffff); R(g, 5, 17, 2, 3, 0x6a4a5a); R(g, 10, 17, 2, 3, 0x6a4a5a); } else { R(g, 8, 5, 1, 12, 0x6a3a3a); R(g, 6, 17, 1, 2, 0x6a4a5a); R(g, 10, 17, 1, 2, 0x6a4a5a); } return done(o, 8, 0); }); };
  A.cat = function (f) { return once('cat' + f, function () { var o = IA.cnv(32, 26), g = o.g, i; disc(g, 15, 21, 13, 3, 0xa8743c); R(g, 2, 15, 27, 7, 0xd8a860); for (i = 0; i < 6; i++) R(g, 3 + i * 5, 15, 1, 7, 0xa8743c); disc(g, 15, 13 - f, 9, 6, 0xfff4e8); for (i = -2; i < 3; i++) line(g, 15, 6 - f, 15 + i * 4, 11 - f, 1, 0xe0d0c0); disc(g, 10, 8 - f, 1.5, 2, 0xfff4e8); disc(g, 20, 8 - f, 1.5, 2, 0xfff4e8); R(g, 10, 14 - f, 3, 1, OUT); R(g, 17, 14 - f, 3, 1, OUT); P(g, 15, 15 - f, 0xf08a90); return done(o, 15, 24); }); };
  A.otter = function (f) { return once('otter' + f, function () { var o = IA.cnv(40, 24), g = o.g, i; for (i = 0; i < 12; i++) disc(g, 10 - i * 0.7, 17 - (f ? i * 0.4 : 0), 3 - i * 0.15, 2.4 - i * 0.12, 0x7a5a48); disc(g, 18, 16, 10, 5, 0x9a7258); disc(g, 17, 14, 7, 2, 0xc09a7c); disc(g, 30, 13, 5, 5, 0x9a7258); disc(g, 32, 15, 3, 3, 0xf0dcc4); P(g, 30, 12, OUT); P(g, 34, 14, OUT); for (i = 0; i < 9; i++) disc(g, 14 + (i * 5) % 15, 9 - (i * 3) % 6 - (f ? 1 : 0), 2.4, 2.4, i % 2 ? 0xffffff : 0xe4f2ff); return done(o, 19, 21); }); };
  A.heron = function (f) { return once('heron' + f, function () { var o = IA.cnv(34, 56), g = o.g, i; R(g, 15, 36, 1, 18, 0xe09a3a); if (f) line(g, 18, 36, 21, 42, 1, 0xe09a3a); else R(g, 19, 36, 1, 18, 0xe09a3a); disc(g, 15, 30, 9, 7, 0xb8c4d8); disc(g, 12, 28, 6, 4, 0xe4ecf8); R(g, 4, 28, 8, 3, 0x7a8aa8); for (i = 0; i < 18; i++) disc(g, 21 + Math.sin(i * 0.3) * 2, 27 - i, 2, 1.6, 0xe4ecf8); disc(g, 22, 8, 3.4, 3, 0xe4ecf8); P(g, 23, 7, OUT); for (i = 0; i < 9; i++) R(g, 25 + i, 8 + i * 0.2, 1, i < 5 ? 2 : 1, 0xf0a83a); line(g, 19, 6, 13, 4, 1, 0x3a4a6a); R(g, 8, 20, 6, 13, 0xf0a0b0); R(g, 8, 30, 6, 1, 0xffffff); R(g, 9, 18, 8, 3, 0xf0a0b0); return done(o, 16, 53); }); };
})();
