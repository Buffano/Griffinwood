/* Griffinwood Village - js/aerie-art.js  (v51)  Art for the Aerie
 * GW.AerieArt.griffin(id, pose, f)  a griffin at Aerie size: GW.Creatures.griffin (Old Thane's own village drawing, in each one's colours)
 *   doubled and smoothed. small() is Small Thane, who is the size griffins look on the statue. The map, the rooms, the castle tower and
 *   Emberdown all use these, so everybody looks the same everywhere.
 * house(kind) 'hall' | 'kitchen' | 'nursery', fire(f), beans(tile), cushion(), arch(), lamp(), bench(), eggs(n), finch(f), snail(f), magpie(f).
 * All { c, ax, ay } at half size. Original art.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var AA = (GW.AerieArt = GW.AerieArt || {});
  var IA = null, MEMO = {}, OUT = 0x2b2140;
  function once(k, fn) { if (!IA) IA = GW.IslandArt; return MEMO[k] || (MEMO[k] = fn()); }
  (GW.artForget = GW.artForget || []).push(function () { MEMO = {}; });     // v52: let go of the copies when far-off maps are put away
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function P(g, x, y, c) { IA.R(g, Math.round(x), Math.round(y), 1, 1, c); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -Math.ceil(ry); y <= ry; y++) { var k = 1 - (y * y) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function h2(a, b) { return IA.h2(a, b); }
  // the round roofs leave pinholes where the slope runs straight at you: take the colour next door
  function fill(c) { var g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), A = new Uint32Array(im.data.buffer); function dark(v) { return (v >>> 24) < 200 || (v & 255) + ((v >> 8) & 255) + ((v >> 16) & 255) < 190; } for (var pass = 0; pass < 3; pass++) { var B = A.slice(); for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) { var i = y * w + x; if (!dark(B[i])) continue; var n = 0, c2 = 0, air = 0; for (var q = -1; q < 2; q++) for (var r = -1; r < 2; r++) { var v = B[i + q * w + r]; if ((v >>> 24) < 200 && (q || r)) air++; if ((!q || !r) && (q || r) && !dark(v)) { n++; c2 = v; } } if (n >= 2 && !air) A[i] = c2; } } g.putImageData(im, 0, 0); return g; }
  AA.NAMES = { thane: 'Old Thane', maud: 'Maud', aurelia: 'Aurelia', crumpet: 'Crumpet', brisk: 'Brisk', small: 'Small Thane', linnet: 'Linnet', barley: 'Barley' };
  AA.ROLES = { thane: 'Watching over Griffinwood (it is his turn)', maud: 'Keeper of the rota', aurelia: 'The eldest', crumpet: 'The cook', brisk: 'Keeper of the beans', small: 'Has already packed', linnet: 'New at the nests', barley: 'New at the nests' };
  AA.griffin = function (id, pose, f) { return once('g' + id + pose + f, function () { var A = GW.Creatures.griffin(id, pose, f); return { c: GW.GreatKite.twice(A.c), ax: A.ax * 2, ay: A.ay * 2 }; }); };
  AA.small = function (pose, f) { return once('small' + pose + f, function () { return GW.Creatures.griffin('small', pose, f); }); };

  var MARB = [0xa08c8c, 0xc4b0a4, 0xe0d0bc, 0xf6ead4, 0xfffaf0], GOLD = [0x9a6418, 0xc88c28, 0xe8b440, 0xf8d878, 0xfff0b0];
  AA.MARB = MARB; AA.GOLD = GOLD;
  var HS = { hall: { w: 6.0, d: 3.2, h: 62, r: 34, roof: GOLD, dw: 0.85, dh: 46 }, kitchen: { w: 3.2, d: 2.6, h: 50, r: 24, roof: [0x6a2a24, 0x8e3e30, 0xb45a40, 0xd07c58, 0xe8a078], dw: 0.62, dh: 38 }, nursery: { w: 3.0, d: 3.0, h: 40, r: 40, roof: [0x3a5a8a, 0x4c74a8, 0x6a94c8, 0x90b4e0, 0xb8d4f0], dw: 0.6, dh: 34, dome: 1 } };
  AA.HOUSES = HS;
  AA.house = function (kind) {
    return once('house' + kind, function () {
      var H = HS[kind], w = H.w, d = H.d, F = 6, W1 = F + H.h, ov = 0.28, da = w / 2;
      function roofZ(a, b) { if (H.dome) { var q = Math.hypot((a - w / 2) / (w / 2 + ov), (b - d / 2) / (d / 2 + ov)); return q >= 1 ? -1 : W1 + H.r * Math.sqrt(1 - q * q); } var t = Math.abs(b - d / 2) / (d / 2 + ov); return t >= 1 ? -1 : W1 + H.r * Math.sqrt(1 - t * t) * 0.9; }      // a round, barrel roof
      function solid(a, b, z) {
        if (z >= W1 && a > -ov && a < w + ov) { var rz = roofZ(a, b); if (rz > 0 && z <= rz) return (!H.dome && (a < -ov + 0.14 || a > w + ov - 0.14)) ? 5 : 4; if (!H.dome && Math.abs(b - d / 2) < 0.08 && z <= rz + 4 && Math.floor(a * 1.6) % 2 === 0) return 5; if (H.dome && Math.hypot(a - w / 2, b - d / 2) < 0.1 && z < rz + 14) return 5; }
        if (z < F) return a > -0.2 && a < w + 0.2 && b > -0.2 && b < d + 0.2 ? 2 : 0;
        if (H.dome) return Math.hypot(a - w / 2, b - d / 2) < w / 2 && z < W1 ? 1 : 0;
        if (a < 0 || a > w || b < 0 || b > d) return 0;
        var edge = b > d - 0.2; if (edge && z < W1) { var col = (a * 1.5) % 1; if (Math.abs(a - da) > H.dw + 0.14 && col > 0.62) return 3; }
        return b < d - 0.2 && z < W1 ? 1 : 0;
      }
      function color(a, b, z, f, m) {
        var k = f === 'T' ? 4 : f === 'L' ? 3 : 1.6, n = h2(Math.round(a * 32) + Math.round(b * 32) * 57, z); if (n < 0.06) k -= 0.7;
        if (m === 5) return f === 'T' ? GOLD[4] : f === 'L' ? GOLD[2] : GOLD[1]; if (m === 2) return MARB[Math.round(Math.max(0, Math.min(4, k)))]; if (m === 3) return z < F + 4 || z > W1 - 5 ? GOLD[f === 'L' ? 2 : 1] : MARB[f === 'L' ? 4 : 2];
        if (m === 4) { var s = H.dome ? 2.2 + ((b - d / 2) - (a - w / 2)) * 0.7 + (z - W1) / H.r * 1.2 : 1.2 + (z - W1) / H.r * 2.4 + (b > d / 2 ? 0.7 : -0.6); if ((z + Math.floor(a * 8) % 2 * 2) % 5 === 0) s -= 0.8; if (z < W1 + 2) return GOLD[f === 'R' ? 1 : 2]; return H.roof[Math.max(0, Math.min(4, Math.round(s + (n > 0.93 ? 1 : 0))))]; }
        var side = f === 'L' ? a : b, len = f === 'L' ? w : d, zz = z - F; if (H.dome) { var an = Math.atan2(b - d / 2, a - w / 2); k = 2.6 + 1.3 * Math.sin(an - 0.2); if (zz % 10 === 0) k -= 0.7; if (Math.abs(an - 0.05) < 0.2 && zz > 14 && zz < 28) return [0xffe2a0, 0xffd070]; return MARB[Math.max(0, Math.min(4, Math.round(k)))]; }
        if (f === 'R') { var c = Math.abs(side - len / 2); if (c < 0.42 && zz > 16 && zz < 40 - c * 18) return c > 0.35 || zz < 18 ? GOLD[1] : [0xffe2a0, 0xffd070]; } if (zz % 12 === 0 || ((side * 3 + Math.floor(zz / 12) * 0.5) % 1) < 0.05) k -= 0.8; return MARB[Math.max(0, Math.min(4, Math.round(k)))];
      }
      var o = IA.vox({ a0: -ov - 0.02, a1: w + ov + 0.02, b0: -ov - 0.02, b1: d + ov + 0.02, zmax: W1 + H.r + 16, solid: solid, color: color }), g = fill(o.c), fz = H.dome ? 0.7071 * (w / 2) + d / 2 : d, fa = H.dome ? 0.7071 * (w / 2) + w / 2 : da, dx = o.ax + (fa - fz) * 16, dy = o.ay + (fa + fz) * 8 - (H.dome ? 5 : 8), i;
      // a griffin's door, and a small one beside it, just the right size for you
      var dw = H.dw * 16, sl = H.dome ? 0 : 0.5; for (i = -Math.round(dw); i <= dw; i++) { var hh = H.dh * (0.62 + 0.38 * Math.sqrt(Math.max(0, 1 - (i / dw) * (i / dw)))), yb = dy + i * sl, ed = Math.abs(i) > dw - 2; R(g, dx + i, yb - hh - 2, 1, hh + 2, GOLD[ed ? 1 : 2]); if (!ed) { R(g, dx + i, yb - hh, 1, hh, 0x4a2a24); R(g, dx + i, yb - hh * 0.72, 1, hh * 0.72, 0x7a4428); R(g, dx + i, yb - hh * 0.44, 1, hh * 0.44, 0xd88a3c); R(g, dx + i, yb - hh * 0.2, 1, hh * 0.2, 0xffc868); } }
      var sx = dx + dw + 5, sy = dy + (dw + 5) * sl; for (i = 0; i < 9; i++) { R(g, sx + i, sy + i * sl - 19 + (i === 0 || i === 8 ? 2 : 0), 1, 19, OUT); if (i > 0 && i < 8) R(g, sx + i, sy + i * sl - 17 + (i === 1 || i === 7 ? 1 : 0), 1, 17, 0xc84a3a); } P(g, sx + 6, sy - 5, GOLD[4]); R(g, sx + 3, sy - 13, 3, 3, 0xffe08a);
      if (kind === 'kitchen') { var cx = o.ax + (2.5 - 0.7) * 16, cy = o.ay + (2.5 + 0.7) * 8 - W1 - H.r; R(g, cx - 6, cy - 6, 13, 26, OUT); R(g, cx - 5, cy - 5, 11, 25, MARB[2]); R(g, cx - 5, cy - 5, 4, 25, MARB[4]); R(g, cx - 7, cy - 8, 15, 4, GOLD[2]); }
      return { c: o.c, ax: o.ax, ay: o.ay, glow: o.glow, door: { dx: dx - o.ax, dy: dy - o.ay, sx: sx + 4 - o.ax, sy: sy + 2 - o.ay }, smoke: kind === 'kitchen' ? { dx: 1.8 * 16, dy: 3.2 * 8 - W1 - H.r - 8 } : null };
    });
  };
  AA.fire = function (f) { return once('fire' + f, function () { var o = IA.cnv(66, 50), g = o.g, i; disc(g, 33, 36, 28, 11, MARB[1]); disc(g, 33, 34, 28, 11, MARB[4]); disc(g, 33, 34, 23, 8, 0x4a2a24); disc(g, 33, 35, 18, 5, 0xc85a2a); for (i = 0; i < 9; i++) { var x = 19 + i * 3.5, h = 9 + 9 * Math.sin((i + 1) / 10 * 3.14) + 4 * Math.sin(i * 2.3 + f * 2.1); R(g, x, 35 - h, 4, h, 0xf08a3a); R(g, x + 1, 35 - h * 0.7, 2, h * 0.7, 0xffd060); R(g, x + 1, 35 - h * 0.3, 2, h * 0.3, 0xfff4c0); } for (i = 0; i < 10; i++) { var a = i * 0.628; P(g, 33 + Math.cos(a) * 26, 35 + Math.sin(a) * 10, GOLD[2]); } IA.outlinePx(o, OUT); return { c: o.c, ax: 33, ay: 40 }; }); };
  AA.beans = function (tile) { return once('beans' + (tile ? 1 : 0), function () { var o = IA.cnv(96, 78), g = o.g, i, k; for (i = 0; i < 6; i++) { var x = 10 + i * 14, y = 66 - i * 3; R(g, x, y - 54, 2, 56, 0x9a6c44); for (k = 0; k < 24; k++) { var a = k * 0.9 + i, lx = x + Math.sin(a) * 5, ly = y - k * 2.2; R(g, lx - 1, ly, 4, 3, [0x3f8a4a, 0x5aa85a, 0x7cc46a][k % 3]); if (k % 7 === 3) R(g, lx + 2, ly + 2, 1, 5, 0xa8dc6a); if (k % 9 === 5) R(g, lx, ly - 1, 2, 2, 0xf06a5a); } disc(g, x + 1, y + 2, 6, 2, 0x6a4a2e); } if (tile) { R(g, 54, 34, 13, 8, OUT); R(g, 55, 35, 11, 6, GOLD[3]); R(g, 57, 37, 7, 1, 0x6a4a1c); R(g, 57, 39, 5, 1, 0x6a4a1c); } IA.outlinePx(o, OUT); return { c: o.c, ax: 46, ay: 62 }; }); };
  AA.cushion = function (c) { return once('cushion' + c, function () { var o = IA.cnv(78, 40), g = o.g, m = IA.mix; disc(g, 39, 25, 34, 11, m(c, 0x201838, 0.35)); disc(g, 39, 21, 34, 11, c); disc(g, 39, 19, 27, 8, m(c, 0xffffff, 0.18)); disc(g, 39, 20, 3, 1.4, GOLD[2]); [[5, 23], [73, 23], [39, 34]].forEach(function (p) { R(g, p[0] - 1, p[1], 3, 6, GOLD[2]); }); IA.outlinePx(o, OUT); return { c: o.c, ax: 39, ay: 26 }; }); };
  AA.lamp = function () { return once('lamp', function () { var o = IA.cnv(18, 62), g = o.g; R(g, 5, 55, 9, 4, MARB[2]); R(g, 8, 16, 3, 40, GOLD[1]); R(g, 8, 16, 1, 40, GOLD[3]); disc(g, 9, 10, 6, 7, GOLD[2]); disc(g, 9, 10, 4, 5, 0xffe8a8); R(g, 8, 1, 3, 3, GOLD[2]); IA.outlinePx(o, OUT); return { c: o.c, ax: 9, ay: 58 }; }); };
  AA.arch = function () { return once('arch', function () { var o = IA.cnv(80, 96), g = o.g, i; [[12, 82], [62, 90]].forEach(function (p) { R(g, p[0] - 5, p[1] - 66, 11, 66, MARB[2]); R(g, p[0] - 5, p[1] - 66, 4, 66, MARB[4]); R(g, p[0] - 7, p[1] - 4, 15, 5, GOLD[2]); R(g, p[0] - 7, p[1] - 68, 15, 4, GOLD[2]); }); for (i = 0; i <= 50; i++) { var t = i / 50, y = 16 + t * 8 - Math.sin(t * Math.PI) * 11; R(g, 12 + i, y, 2, 8, MARB[i % 10 < 1 ? 1 : 3]); R(g, 12 + i, y - 1, 2, 2, GOLD[2]); } R(g, 28, 24, 18, 11, 0xc84a3a); R(g, 30, 26, 14, 7, 0xe8b440); IA.outlinePx(o, OUT); return { c: o.c, ax: 37, ay: 86 }; }); };
  AA.pot = function (n) { return once('pot' + n, function () { var o = IA.cnv(34, 44), g = o.g, i; for (i = 0; i < 26; i++) { var x = 17 + (h2(i, n) - 0.5) * 24, y = 16 + (h2(n, i) - 0.5) * 18; disc(g, x, y, 3, 2, [0x4c9a5a, 0x6ab86a, 0x3a7a4a][i % 3]); if (i % 3 === 0) R(g, x, y - 2, 3, 3, [0xf4a0b8, 0xffe08a, 0xffffff][n % 3]); } disc(g, 17, 36, 9, 5, GOLD[1]); R(g, 8, 26, 19, 10, GOLD[2]); R(g, 8, 26, 5, 10, GOLD[3]); R(g, 6, 24, 23, 3, GOLD[3]); IA.outlinePx(o, OUT); return { c: o.c, ax: 17, ay: 39 }; }); };
  AA.eggs = function (n) { return once('eggs' + n, function () { var o = IA.cnv(40, 24), g = o.g, C = [0xf8ecd0, 0xb8d4f0, 0xf4c8b8]; [[11, 14], [21, 11], [30, 15]].forEach(function (p, i) { var c = C[(i + n) % 3]; disc(g, p[0], p[1], 5, 7, c); disc(g, p[0] - 1, p[1] - 2, 2, 3, 0xffffff); for (var k = 0; k < 5; k++) P(g, p[0] - 3 + h2(k, i + n) * 7, p[1] - 4 + h2(i, k) * 9, 0xc88c28); }); IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 20 }; }); };
  AA.finch = function (f) { return once('finch' + f, function () { var o = IA.cnv(18, 16), g = o.g; disc(g, 8, 9, 5, 4, 0xf4c030); disc(g, 7, 10, 3, 2, 0xfff0a0); disc(g, 12, 5, 3, 3, 0xffd848); P(g, 13, 4, 0x1a1210); R(g, 15, 5, 2, 1, 0xe87830); R(g, 1, 7, 4, 2, 0xc88c28); if (f) { R(g, 6, 2, 3, 6, 0xe8a820); R(g, 15, 6, 2, 1, 0xe87830); } else R(g, 5, 8, 5, 2, 0xe8a820); R(g, 7, 13, 1, 2, 0xc87830); R(g, 10, 13, 1, 2, 0xc87830); IA.outlinePx(o, OUT); return { c: o.c, ax: 9, ay: 15 }; }); };
  AA.snail = function (f) { return once('snail' + f, function () { var o = IA.cnv(22, 16), g = o.g; R(g, 3, 12, 15 + f, 2, 0xc8d890); R(g, 16 + f, 7, 3, 6, 0xc8d890); P(g, 16 + f, 5, 0xc8d890); P(g, 19 + f, 5, 0xc8d890); P(g, 18 + f, 8, 0x1a1210); disc(g, 9, 8, 5, 5, 0x3f8a4a); disc(g, 9, 8, 3, 3, 0x7cc46a); disc(g, 9, 8, 1, 1, 0x2f6a3a); IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 14 }; }); };
  AA.magpie = function (f) { return once('magpie' + f, function () { var o = IA.cnv(28, 20), g = o.g; disc(g, 13, 10, 6, 4, 0x1e2440); disc(g, 13, 12, 5, 2, 0xffffff); disc(g, 19, 6 + f, 3, 3, 0x1e2440); P(g, 20, 5 + f, 0xffffff); R(g, 22, 6 + f, 3, 1, 0x4a4a5a); R(g, 1, 9, 8, 2, 0x2a5a8a); R(g, 1, 8, 7, 1, 0x1e2440); R(g, 9, 8, 6, 3, 0x2a5a8a); R(g, 11, 15, 1, 3, 0x4a4a5a); R(g, 15, 15, 1, 3, 0x4a4a5a); R(g, 22, 8 + f, 3, 2, 0xd8a050); IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 18 }; }); };
})();
