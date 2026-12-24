/* Griffinwood Village - js/wind-art.js  (v49)  Art for the Windsteps
 * GW.WindArt.LOOKS: the red panda folk. ONE look each, used by the map (js/windsteps.js, K.walker) and by the rooms (js/interior-wind.js,
 *   RT.roomPerson), so everybody looks the same indoors and out. The cloud yak is one drawing too: yak(f, mood) in the cave and on the grass.
 * peak(kind) the green mountains, house(kind) on stilts with a curled roof, bridge(dx, dy, planks) a rope bridge between two points,
 *   pine(n), pole(n), line() the washing, lantern(), perch() the Old Perch, jetty(), hare(f), moth(f), cloud(n). All { c, ax, ay }, half size.
 * Needs js/island-art.js and js/east-art.js (terrain). Original art.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var WA = (GW.WindArt = GW.WindArt || {});
  var IA = null, MEMO = {}, OUT = 0x2b2140;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function once(k, fn) { return MEMO[k] || (MEMO[k] = (ia(), fn())); }
  (GW.artForget = GW.artForget || []).push(function () { MEMO = {}; });     // v52: let go of the copies when far-off maps are put away
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function P(g, x, y, c) { IA.R(g, Math.round(x), Math.round(y), 1, 1, c); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -Math.ceil(ry); y <= ry; y++) { var k = 1 - (y * y) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function h2(a, b) { return IA.h2(a, b); }
  function mix(a, b, t) { return IA.mix(a, b, Math.max(0, Math.min(1, t))); }
  function line(g, x0, y0, x1, y1, c, w) { var n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (var i = 0; i <= n; i++) R(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w || 1, w || 1, c); }
  var WOOD = [0x3a2414, 0x5a3a20, 0x7a5232, 0x9a6c44, 0xb88a5a], STONE = [0x3a4448, 0x566468, 0x76868a, 0x98a8a8, 0xbccac4], MOSS = [0x24584a, 0x337258, 0x468e62, 0x64aa6e, 0x8cc884];
  WA.STONE = STONE; WA.MOSS = MOSS; WA.WOOD = WOOD;

  // ------------------------------------------------------------------ the folk (indoors and out: change a look here and nowhere else)
  var FUR = 0xb8522a, DARK = 0x3a1c14;
  function look(id, o) { return Object.assign({ id: id, skin: FUR, hair: 0x9a4020, fur2: DARK, animal: 'panda', glove: DARK, shoe: DARK, pants: DARK }, o); }
  WA.LOOKS = {
    persimmon: look('persimmon', { style: 'toque', hat: 0xe8e0d0, coat: 0x6a5a9a, accent: 0xf0c86a, sleeve: 0x6a5a9a, skin: 0xc07850, hair: 0xe0d0c0 }),
    bristle: look('bristle', { style: 'beret', hat: 0x2f7a78, coat: 0x3a8a86, accent: 0xf4d470, sleeve: 0xf4ead0 }),
    skein: look('skein', { style: 'knit', hat: 0x3a5a9a, coat: 0xd8a040, accent: 0xf4ead0, sleeve: 0xd8a040 }),
    paprika: look('paprika', { style: 'sun', hat: 0xf0d890, coat: 0xd85a5a, accent: 0xf8f0e0, sleeve: 0xf8f0e0 }),
    ginkgo: look('ginkgo', { style: 'cap', hat: 0xf4c838, coat: 0xf4c838, accent: 0x4a9a6a, sleeve: 0xf4ead0, small: 1, skin: 0xd0683a, hair: 0x5a2a1a })
  };
  WA.NAMES = { persimmon: 'Granny Persimmon', bristle: 'Bristle', skein: 'Skein', paprika: 'Paprika', ginkgo: 'Ginkgo' };
  WA.ROLES = { persimmon: 'Keeper of the teahouse (red panda folk)', bristle: 'Master kite-maker (red panda folk)', skein: 'Mender of bridges, afraid of heights (red panda folk)', paprika: 'Keeper of the washing lines (red panda folk)', ginkgo: 'Very small, and helping (red panda folk)' };

  // ------------------------------------------------------------------ the mountains
  function peakCol(top, dark) {
    return function (u, v, z, sl, face, x, y) {
      var n = (IA.fbm(u * 2.4 + 5, v * 2.4 + z * 0.03) - 0.5) * 2.2, lit = sl > 4 ? -0.9 : sl < -4 ? 0.9 : 0, led = (z + Math.round(n * 4)) % 26;
      if (face && led < 9 && IA.fbm(u * 1.7, v * 1.7 + z * 0.05) > 0.46) { var s = Math.max(0, Math.min(4, Math.round(2.1 + lit + n * 0.6 - (dark ? 0.7 : 0)))); return STONE[s]; }
      var t = Math.max(0, Math.min(4, Math.round((face ? 1.7 : 2.7) + lit + n))); if (h2(x, y) < 0.012) return 0xf4b8c8; return mix(MOSS[t], 0xe8f4f0, Math.max(0, (z / top - 0.55) * 0.55));
    };
  }
  WA.peak = function (kind) {
    return once('peak' + kind, function () {
      var D = { door: [7.4, 4.4, 178], landing: [3.0, 2.6, 96], perch: [2.6, 2.2, 104] }[kind], A = D[0], B = D[1], Z = D[2];
      function bump(u, v, cu, cv, r, h, p) { var a = Math.atan2(v - cv, u - cu), q = Math.hypot(u - cu, v - cv) / r * (1 + 0.1 * Math.sin(a * 3 + cu) + 0.05 * Math.sin(a * 7)); return q >= 1 ? 0 : h * (1 - Math.pow(q, p)); }
      function hf(u, v) {
        var z, n = (IA.fbm(u * 1.6 + 2, v * 1.6) - 0.5) * 12;
        if (kind === 'door') z = Math.max(bump(u, v, 3.7, 2.1, 2.2, 172, 1.8), bump(u, v, 1.7, 2.3, 1.6, 104, 1.9), bump(u, v, 5.7, 2.0, 1.6, 122, 1.8));
        else if (kind === 'landing') z = Math.max(bump(u, v, 1.4, 1.3, 1.25, 90, 2.2), bump(u, v, 2.2, 1.5, 0.75, 44, 2));
        else z = Math.max(bump(u, v, 1.1, 1.1, 0.95, 98, 2.6), bump(u, v, 1.9, 1.1, 0.65, 52, 2.2));
        return z <= 2 ? 0 : Math.max(1, Math.min(Z - 2, z + n * Math.min(1, z / 40)));
      }
      var o = GW.EastArt.terrain(A, B, Z, hf, peakCol(Z, false)), g = o.g, r = { c: o.c, ax: o.ax, ay: o.ay }, i;
      if (kind === 'door') {
        var dx = o.ax + (3.7 - 4.1) * 16, dy = o.ay + (3.7 + 4.1) * 8 - 12;       // the Wind's Door: a round mouth with a stone lip and chimes
        disc(g, dx, dy - 8, 21, 22, OUT); disc(g, dx, dy - 8, 20, 21, STONE[3]); for (i = 0; i < 14; i++) { var an = i * Math.PI / 7; P(g, dx + Math.cos(an) * 18, dy - 8 + Math.sin(an) * 19, STONE[1]); P(g, dx + Math.cos(an) * 19, dy - 8 + Math.sin(an) * 20, STONE[1]); }
        disc(g, dx, dy - 7, 16, 17, 0x14202a); disc(g, dx, dy - 4, 12, 12, 0x1e3440); r.door = { dx: dx - o.ax, dy: dy - 8 - o.ay };
        for (i = 0; i < 5; i++) { R(g, dx - 10 + i * 5, dy - 22 + Math.abs(i - 2), 1, 6 + (i % 2) * 3, 0xd8c890); R(g, dx - 11 + i * 5, dy - 16 + Math.abs(i - 2) + (i % 2) * 3, 3, 4, [0xe8bc48, 0x8ad0c0][i % 2]); }
        var sx = o.ax + 40, sy = o.ay + 74; for (i = 0; i < 27; i++) { var bend = i < 15 ? 1 : -1, px = sx + (i < 15 ? i * 1.9 : 28.5 - (i - 15) * 2.4), py = sy - i * 4.6; R(g, px, py, 9, 2, STONE[4]); R(g, px, py + 2, 9, 2, STONE[1]); void bend; }   // the old stairs, up into the clouds
        r.stairs = { dx: 56, dy: 14 };
      }
      return r;
    });
  };

  // ------------------------------------------------------------------ houses: stilts, a veranda, and a roof that curls at the corners
  var HS = { tea: { w: 3.0, d: 2.4, h: 27, r: 30, roof: [0x5a2430, 0x7e3440, 0xa04a50, 0xc06860, 0xdc8c74], wall: [0x9a8468, 0xc0aa88, 0xdcc8a4, 0xf0e0c0, 0xfaf0d8], two: 1 }, loft: { w: 3.0, d: 2.4, h: 34, r: 28, roof: [0x1c4a50, 0x2a666a, 0x3a8684, 0x58a69c, 0x84c4b4], wall: [0x8a6040, 0xa87850, 0xc49468, 0xdcb084, 0xecc8a0] }, home: { w: 2.0, d: 1.8, h: 22, r: 24, roof: [0x54421c, 0x76602a, 0x9a803a, 0xbca050, 0xd8c072], wall: [0x9a8468, 0xc0aa88, 0xdcc8a4, 0xf0e0c0, 0xfaf0d8] }, hut: { w: 1.7, d: 1.5, h: 20, r: 22, roof: [0x5a2430, 0x7e3440, 0xa04a50, 0xc06860, 0xdc8c74], wall: [0x8a6040, 0xa87850, 0xc49468, 0xdcb084, 0xecc8a0] } };
  WA.HOUSES = HS;
  WA.house = function (kind) {
    return once('house' + kind, function () {
      var H = HS[kind], w = H.w, d = H.d, F0 = 8, F1 = 11, W0 = F1, W1 = F1 + H.h, ov = 0.42, m = 0.22, da = w / 2, dw = 0.34;
      function edge(a, b) { return Math.min(a + ov, w + ov - a, b + ov, d + ov - b); }
      function roofZ(a, b) { var e = edge(a, b), D = d / 2 + ov, q = Math.min(1, e / D), ca = Math.max(0, 1 - Math.min(a + ov, w + ov - a) / 0.8), cb = Math.max(0, 1 - Math.min(b + ov, d + ov - b) / 0.8); return W1 - 4 + H.r * Math.pow(q, 1.35) + 13 * ca * cb; }
      function solid(a, b, z) {
        if (a > -ov && a < w + ov && b > -ov && b < d + ov && z > W1 - 10) { var rz = roofZ(a, b); if (z <= rz && z > rz - 5) return 4; if (Math.abs(b - d / 2) < 0.07 && a > d / 2 - 0.1 && a < w - d / 2 + 0.1 && z <= rz + 3 && z > rz) return 5; }
        if (a < 0 || a > w || b < 0 || b > d) return 0;
        if (z < F0) return ((a < 0.14 || a > w - 0.14 || Math.abs(a - w / 2) < 0.07) && (b < 0.14 || b > d - 0.14)) ? 1 : 0;
        if (z < F1) return 2;
        var inn = a > m && a < w - m && b > m && b < d - m; if (inn && z < Math.min(W1 + 8, roofZ(a, b) - 4)) return 3;
        if (!inn && z < W1 && (a < 0.1 || a > w - 0.1) && (b < 0.1 || b > d - 0.1)) return 6;
        return 0;
      }
      function color(a, b, z, f, mt) {
        var k = f === 'T' ? 3 : f === 'L' ? 2 : 1, n = h2(Math.round(a * 32) + Math.round(b * 32) * 57, z);
        if (mt === 1) return WOOD[f === 'L' ? 1 : 0]; if (mt === 2) return f === 'T' ? (((b * 6) % 1) < 0.16 ? WOOD[1] : WOOD[3]) : WOOD[f === 'L' ? 2 : 1]; if (mt === 6) return f === 'L' ? 0xc8443a : 0x962e2e; if (mt === 5) return f === 'T' ? 0xf4d470 : f === 'L' ? 0xd8a83a : 0xa87820;
        if (mt === 4) { var e = edge(a, b); if (e < 0.09) return f === 'T' ? 0xf4d470 : f === 'L' ? 0xd8a83a : 0xa87820; var near = Math.min(a + ov, w + ov - a) < Math.min(b + ov, d + ov - b), rib = ((near ? b : a) * 5 + 20) % 1; var t = k + (near ? -1 : 0) + (rib < 0.22 ? -1 : rib > 0.7 ? 0.6 : 0) + (n < 0.08 ? -1 : 0); return H.roof[Math.max(0, Math.min(4, Math.round(t + 0.4)))]; }
        var side = f === 'L' ? a : b, len = f === 'L' ? w : d, zz = z - W0;
        if (f === 'L' && Math.abs(a - da) < dw + 0.06 && zz < 21) { if (Math.abs(a - da) > dw - 0.02 || zz > 19) return WOOD[1]; var cl = kind === 'tea' ? [0xb83a3a, 0xd85a4a] : kind === 'loft' ? [0x2a6a70, 0x3f8e8c] : [0x7a5232, 0x9a6c44]; if (zz > 12 && Math.abs(a - da) > 0.04) return cl[1]; return ((a * 9) % 1) < 0.2 ? WOOD[0] : cl[0]; }
        var wins = f === 'L' ? [da - 0.88, da + 0.88] : [d / 2]; for (var i = 0; i < wins.length; i++) { var q = Math.abs(side - wins[i]); if (w > 2.4 || f === 'R' ? q < 0.32 && zz > 7 && zz < 18 : q < 0.2 && zz > 8 && zz < 17) { if (q > (w > 2.4 || f === 'R' ? 0.26 : 0.15) || zz === 8 || zz === 17) return WOOD[1]; if (q < 0.03 || zz === 12) return WOOD[2]; return [0xffe2a0, 0xffd070]; } }
        if (Math.abs(side - m) < 0.06 || Math.abs(side - len + m) < 0.06 || zz < 2 || zz === Math.round(H.h * 0.78)) return WOOD[f === 'L' ? 1 : 0];
        return H.wall[Math.max(0, Math.min(4, k + (n < 0.1 ? -1 : n > 0.93 ? 1 : 0)))];
      }
      var o = IA.vox({ a0: -ov - 0.02, a1: w + ov + 0.02, b0: -ov - 0.02, b1: d + ov + 0.02, zmax: W1 + H.r + 18, solid: solid, color: color }), g = o.c.getContext('2d');
      // front steps, lanterns at the corners, a sign
      var dx = o.ax + (da - d) * 16, dy = o.ay + (da + d) * 8; for (var i = 0; i < 3; i++) { R(g, dx - 8 - i, dy - 9 + i * 3, 13, 2, WOOD[3]); R(g, dx - 8 - i, dy - 7 + i * 3, 13, 1, WOOD[0]); }
      [[0, d], [w, d]].forEach(function (c) { var lx = o.ax + (c[0] - c[1]) * 16, ly = o.ay + (c[0] + c[1]) * 8 - W1 + 9; R(g, lx, ly - 4, 1, 4, WOOD[0]); R(g, lx - 2, ly, 5, 6, OUT); R(g, lx - 1, ly, 3, 6, 0xf07040); R(g, lx, ly + 1, 1, 4, 0xffe08a); });
      if (kind === 'tea') { R(g, dx + 12, dy - 32, 13, 11, WOOD[0]); R(g, dx + 13, dy - 31, 11, 9, 0xf6e7c4); disc(g, dx + 18, dy - 26, 3, 2, 0xb83a3a); R(g, dx + 21, dy - 27, 2, 1, 0xb83a3a); R(g, dx + 17, dy - 30, 1, 1, 0x9a8a7a); }
      if (kind === 'loft') { R(g, dx + 12, dy - 34, 13, 13, WOOD[0]); R(g, dx + 13, dy - 33, 11, 11, 0xf6e7c4); for (i = 0; i < 4; i++) { R(g, dx + 18 - i, dy - 32 + i, i * 2 + 1, 1, 0xd85a4a); R(g, dx + 18 - 3 + i, dy - 28 + i, 7 - i * 2, 1, 0x3a8a86); } }
      return { c: o.c, ax: o.ax, ay: o.ay, glow: o.glow, door: { a: da, b: d }, top: W1 + H.r };
    });
  };

  // ------------------------------------------------------------------ rope bridges, drawn between two map points (dx, dy in half pixels)
  WA.bridge = function (key, dx, dy, mended) {
    return once('bridge' + key + (mended ? 'm' : 'b'), function () {
      var len = Math.hypot(dx, dy * 2), px = 26, sag = Math.min(14, len * 0.1), W = Math.abs(dx) + px * 2 + 30, H = Math.abs(dy) + 80, o = IA.cnv(W, H), g = o.g, ox = (dx < 0 ? -dx : 0) + px + 14, oy = (dy < 0 ? -dy : 0) + 44, n = Math.max(6, Math.round(len / 7)), i, s;
      var nx = -dy * 2 / len, ny = dx / len, hx = nx * 9, hy = ny * 9 / 2;           // half the width of the walkway, across the bridge
      function at(t) { return [ox + dx * t, oy + dy * t + Math.sin(t * Math.PI) * sag]; }
      var gaps = [0.2, 0.46, 0.72], far = hy < 0 ? 1 : -1;
      function rail(sd) { for (i = 0; i <= n * 7; i++) { var t = i / (n * 7), p = at(t); P(g, p[0] + hx * sd, p[1] + hy * sd - 14 + Math.sin(t * Math.PI) * 3, 0xd84a3a); P(g, p[0] + hx * sd, p[1] + hy * sd - 13 + Math.sin(t * Math.PI) * 3, 0x8a2a28); P(g, p[0] + hx * sd, p[1] + hy * sd, 0x9a3a30); if (i % 14 === 0) R(g, p[0] + hx * sd, p[1] + hy * sd - 13, 1, 13, 0xb86a50); } }
      rail(far);
      for (i = 0; i <= n; i++) { var t = i / n; if (!mended && gaps.some(function (q) { return Math.abs(q - t) < 0.085; })) continue; var p = at(t), c = mended && gaps.some(function (q) { return Math.abs(q - t) < 0.085; }) ? 0xe0b880 : [WOOD[3], WOOD[4], 0xa87a4c][i % 3]; for (s = 0; s <= 18; s++) { var k = s / 9 - 1; R(g, p[0] + hx * k - Math.abs(dx / len) * 2, p[1] + hy * k - 1, 2 + Math.abs(dx / len) * 2.4, 3, c); P(g, p[0] + hx * k, p[1] + hy * k + 2, WOOD[1]); } }
      rail(-far);
      [0, 1].forEach(function (e) { [1, -1].forEach(function (sd) { var p = at(e), x = p[0] + hx * sd, y = p[1] + hy * sd; R(g, x - 2, y - 22, 4, 24, WOOD[1]); R(g, x - 2, y - 22, 1, 24, WOOD[3]); R(g, x - 3, y - 16, 6, 3, 0xd84a3a); R(g, x - 3, y - 24, 6, 3, 0xf4d470); }); });
      IA.outlinePx(o, OUT); return { c: o.c, ax: ox, ay: oy };
    });
  };

  // ------------------------------------------------------------------ things that stand about
  WA.pine = function (n) {
    return once('pine' + n, function () {
      var o = IA.cnv(70, 76), g = o.g, i, x = 30, s = n % 2 ? -1 : 1, T = [[0, 0]]; for (i = 0; i < 46; i++) { x += s * (Math.sin(i * 0.13 + n) * 0.7 + 0.12); R(g, x, 70 - i, 5 - i * 0.07, 2, WOOD[1]); R(g, x, 70 - i, 1.6, 2, WOOD[3]); T.push([x, 70 - i]); }
      [[46, 0, 17, 5], [36, 11 * s, 13, 4], [26, -11 * s, 12, 4], [40, -9 * s, 11, 4]].forEach(function (b, j) { var q = T[b[0]], cx = q[0] + b[1], cy = q[1] - 2; line(g, q[0], q[1], cx, cy, WOOD[1], 2); disc(g, cx, cy + 1, b[2], b[3], 0x1e4c40); disc(g, cx - 1, cy - 1, b[2] - 1, b[3] - 1, 0x2f6e52); disc(g, cx - 3, cy - 3, b[2] - 5, b[3] - 2, 0x4c9264); for (var m = 0; m < 16; m++) P(g, cx - b[2] + h2(m, j) * b[2] * 2, cy - 3 + h2(j, m) * 5, h2(m, m) < 0.5 ? 0x7ab87c : 0x1e4c40); });
      IA.outlinePx(o, OUT); return { c: o.c, ax: 32, ay: 71 };
    });
  };
  WA.tuft = function (n) { return once('tuft' + n, function () { var o = IA.cnv(18, 14), g = o.g; for (var i = 0; i < 9; i++) { var x = 3 + i * 1.4, h = 4 + h2(i, n) * 6; line(g, x, 12, x + (h2(n, i) - 0.5) * 5, 12 - h, [MOSS[3], MOSS[2], MOSS[4]][i % 3]); } if (n % 2) { R(g, 6, 3, 2, 2, 0xfff0c0); R(g, 11, 5, 2, 2, 0xf4b8c8); } return { c: o.c, ax: 9, ay: 12 }; }); };
  WA.pole = function () { return once('pole', function () { var o = IA.cnv(16, 84), g = o.g; R(g, 6, 4, 4, 76, WOOD[1]); R(g, 6, 4, 1, 76, WOOD[3]); for (var i = 0; i < 5; i++) { R(g, 5, 20 + i * 12, 6, 3, 0xd84a3a); } disc(g, 8, 4, 3, 3, 0xf4d470); R(g, 3, 77, 10, 4, STONE[2]); IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 79 }; }); };
  WA.lantern = function () { return once('lantern', function () { var o = IA.cnv(16, 36), g = o.g; R(g, 4, 30, 9, 4, STONE[2]); R(g, 6, 18, 5, 12, STONE[3]); R(g, 6, 18, 1, 12, STONE[4]); R(g, 3, 15, 11, 3, STONE[2]); R(g, 4, 9, 9, 6, STONE[1]); R(g, 6, 10, 5, 4, 0xffe08a); R(g, 2, 6, 13, 3, STONE[3]); R(g, 4, 4, 9, 2, STONE[4]); R(g, 7, 2, 3, 2, STONE[3]); IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 33 }; }); };
  WA.washing = function (f) {                               // two posts, a sagging line, and a week of wet washing; f: 0 limp, 1 and 2 blowing
    return once('washing' + f, function () {
      var o = IA.cnv(112, 74), g = o.g, i, k; [[10, 26], [98, 26]].forEach(function (p) { R(g, p[0], p[1] - 16, 3, 58, WOOD[1]); R(g, p[0], p[1] - 16, 1, 58, WOOD[3]); });
      function ly(x) { return 14 + Math.sin((x - 11) / 88 * Math.PI) * 6; } for (i = 11; i < 99; i++) P(g, i, ly(i), 0xe8dcc0);
      [[16, 12, 22, 0xf8f0e0, 0xd85a5a], [32, 8, 14, 0x3a8a86, 0x3a8a86], [44, 16, 18, 0xf4c838, 0xf8f0e0], [64, 5, 13, 0xd85a5a, 0xf8f0e0], [73, 5, 13, 0x6a5a9a, 0xf0c86a], [82, 13, 20, 0x9ac8e0, 0xf8f0e0]].forEach(function (c, j) { for (k = 0; k < c[2]; k++) { var sh = f ? k * 0.45 + Math.sin(k * 0.5 + f * 2 + j) * 1.6 : 0; R(g, c[0] + sh, ly(c[0] + c[1] / 2) + 1 + k * (f ? 0.86 : 1), c[1], 1, k % 6 < 3 ? c[3] : c[4]); } P(g, c[0] + 1, ly(c[0]) - 1, WOOD[4]); P(g, c[0] + c[1] - 2, ly(c[0] + c[1]) - 1, WOOD[4]); if (!f && j % 2) P(g, c[0] + 3, ly(c[0]) + c[2] + 4, 0xa0d8f0); });
      IA.outlinePx(o, OUT); return { c: o.c, ax: 55, ay: 66 };
    });
  };
  WA.perch = function () { return once('perch', function () { var o = GW.EastArt.terrain(2.6, 2.0, 30, function (u, v) { var q = Math.hypot((u - 1.3) / 1.25, (v - 1.0) / 0.95); if (q > 1) return 0; return q > 0.82 ? 20 * (1 - q) / 0.18 : 20 - Math.max(0, 1 - Math.hypot((u - 0.55) / 0.5, (v - 1.35) / 0.45)) * 7; }, function (u, v, z, sl, face, x, y) { var t = (face ? 1.6 : 3.2) + (sl > 3 ? -0.8 : sl < -3 ? 0.6 : 0) + (IA.fbm(u * 3, v * 3) - 0.5) * 1.6; if (!face && h2(x, y) < 0.02) return 0xf0d890; return STONE[Math.max(0, Math.min(4, Math.round(t)))]; }); return { c: o.c, ax: o.ax, ay: o.ay }; }); };
  WA.jetty = function () { return once('jetty', function () { var o = IA.cnv(84, 70), g = o.g, i; for (i = 0; i < 13; i++) { R(g, 60 - i * 1.4, 2 + i * 3, 14, 2, STONE[4]); R(g, 60 - i * 1.4, 4 + i * 3, 14, 1, STONE[1]); } for (i = 0; i < 30; i++) { var x = 44 - i * 1.2, y = 40 + i * 0.6; R(g, x, y, 14, 7, i % 4 === 0 ? WOOD[1] : [WOOD[3], WOOD[4]][(i >> 2) % 2]); } [[12, 60], [26, 65], [52, 46]].forEach(function (p) { R(g, p[0], p[1] - 10, 3, 14, WOOD[1]); R(g, p[0], p[1] - 11, 3, 2, 0xd84a3a); }); IA.outlinePx(o, OUT); return { c: o.c, ax: 66, ay: 4 }; }); };
  WA.stool = function () { return once('stool', function () { var o = IA.cnv(26, 22), g = o.g; disc(g, 9, 14, 7, 4, 0xb83a30); disc(g, 9, 12, 7, 4, 0xd84a3a); disc(g, 9, 11, 4, 2, 0x8a2a28); disc(g, 9, 11, 2, 1, 0xe87a60); R(g, 17, 12, 7, 3, WOOD[4]); R(g, 16, 15, 8, 3, WOOD[3]); IA.outlinePx(o, OUT); return { c: o.c, ax: 12, ay: 18 }; }); };
  WA.fall = function (f) { return once('fall' + f, function () { var o = IA.cnv(18, 62), g = o.g; for (var y = 0; y < 56; y++) { R(g, 5, y, 8, 1, 0x9adcec); for (var i = 0; i < 3; i++) if ((y * 3 + i * 7 - f * 6) % 13 < 6) R(g, 5 + ((i * 3 + (y >> 3)) % 7), y, 2, 1, 0xf4ffff); } disc(g, 9, 56, 7, 3, 0xe8fbff); disc(g, 9, 55, 4, 2, 0xffffff); return { c: o.c, ax: 9, ay: 0 }; }); };
  WA.cloud = function (n) { return once('cloud' + n, function () { var o = IA.cnv(150, 34), g = o.g; for (var i = 0; i < 9 + n; i++) { var x = 20 + h2(i, n) * 110, r = 10 + h2(n, i) * 13; disc(g, x, 22 - h2(i, 9) * 7, r, r * 0.42, 0xfffaf4); } for (i = 0; i < 7; i++) disc(g, 25 + h2(i, n + 5) * 100, 26, 16, 3, 0xdce6f0); return { c: o.c, ax: 75, ay: 24 }; }); };

  // ------------------------------------------------------------------ creatures
  // the cloud yak: one drawing for the cave and the terrace. f breathing in or out; mood 'sleep' | 'twitch' | 'sneeze'
  WA.yak = function (f, mood) {
    mood = mood || 'sleep';
    return once('yak' + f + mood, function () {
      var o = IA.cnv(120, 82), g = o.g, i, b = f ? 2 : 0, C = [0xb8c8dc, 0xd4e0ee, 0xeaf2fa, 0xffffff], up = mood === 'sneeze' ? 4 : 0;
      [[34, 46, 27, 22], [58, 40, 32, 26 + b], [82, 44, 25, 22], [22, 56, 16, 14], [98, 56, 13, 13]].forEach(function (p) { disc(g, p[0], p[1] - b / 2, p[2], p[3], C[1]); });
      for (i = 0; i < 74; i++) { var a = h2(i, 3) * 6.283, r = Math.sqrt(h2(i, 4)), x = 59 + Math.cos(a) * 44 * r, y = 45 - b + Math.sin(a) * 23 * r; disc(g, x, y, 7, 5, y < 38 ? C[3] : y < 52 ? C[2] : C[1]); R(g, x - 4, y + 5, 7, 1, C[0]); }
      for (i = 0; i < 40; i++) { var fx = 14 + i * 2.35; line(g, fx, 62 + h2(i, 6) * 4, fx + (h2(i, 7) - 0.5) * 3, 71 + h2(i, 8) * 3, i % 3 ? C[1] : C[0], 2); }
      disc(g, 92, 56 - up, 17, 14, C[2]); for (i = 0; i < 9; i++) disc(g, 80 + i * 3, 44 - up + (i % 3), 5, 4, C[3]);                 // the head, and a fringe
      line(g, 78, 44 - up, 68, 37 - up, 0x6a5a4a, 3); line(g, 68, 37 - up, 68, 30 - up, 0x8a7862, 2); line(g, 103, 43 - up, 112, 36 - up, 0x6a5a4a, 3); line(g, 112, 36 - up, 111, 29 - up, 0x8a7862, 2);
      disc(g, 95, 64 - up, 10, 7, 0xf4c8c0); disc(g, 95, 63 - up, 9, 5, 0xffdcd4); R(g, 90, 63 - up, 2, 2, 0x9a5a5a); R(g, 98, 63 - up, 2, 2, 0x9a5a5a);
      if (mood === 'sneeze') { disc(g, 95, 69 - up, 5, 4, 0x8a3a44); R(g, 83, 53 - up, 6, 1, 0x3a3040); R(g, 100, 53 - up, 6, 1, 0x3a3040); R(g, 85, 51 - up, 3, 1, 0x3a3040); R(g, 102, 51 - up, 3, 1, 0x3a3040); }
      else { R(g, 83, 55, 6, 1, 0x3a3040); P(g, 82, 54, 0x3a3040); P(g, 89, 54, 0x3a3040); R(g, 100, 55, 6, 1, 0x3a3040); P(g, 99, 54, 0x3a3040); P(g, 106, 54, 0x3a3040); if (mood === 'twitch') { R(g, 86, 60, 3, 1, 0xf08a8a); R(g, 102, 60, 3, 1, 0xf08a8a); R(g, 94, 60, 3, 1, 0xf08a8a); } }
      disc(g, 34, 68, 9, 4, C[2]); disc(g, 74, 71, 8, 3, C[2]); R(g, 28, 71, 11, 2, 0x5a4a44); R(g, 69, 73, 11, 2, 0x5a4a44);
      IA.outlinePx(o, 0x5a6a8a); return { c: o.c, ax: 59, ay: 74 };
    });
  };
  WA.hare = function (f) { return once('hare' + f, function () { var o = IA.cnv(24, 24), g = o.g, y = f ? -2 : 0; disc(g, 10, 15 + y, 6, 4, 0xcfc4ae); disc(g, 10, 17 + y, 4, 2, 0xf4ecdc); disc(g, 17, 10 + y, 3, 3, 0xcfc4ae); line(g, 16, 8 + y, f ? 12 : 15, 1, 0xcfc4ae, 2); line(g, 18, 8 + y, f ? 15 : 18, 1, 0xb8a88c, 2); P(g, 18, 9 + y, 0x1a1210); P(g, 20, 11 + y, 0xd88a8a); disc(g, 4, 14 + y, 2, 2, 0xffffff); if (f) { line(g, 6, 17, 1, 19, 0xb8a88c, 2); line(g, 14, 17, 20, 18, 0xb8a88c, 2); } else { R(g, 5, 19, 6, 2, 0xb8a88c); R(g, 14, 19, 3, 2, 0xb8a88c); } R(g, 13, 13 + y, 6, 2, 0x3a8a86); IA.outlinePx(o, OUT); return { c: o.c, ax: 11, ay: 21 }; }); };
  WA.moth = function (f) { return once('moth' + f, function () { var o = IA.cnv(24, 26), g = o.g, i, w = f ? 0.5 : 1; for (i = 0; i < 9; i++) { var k = Math.round((9 - Math.abs(i - 4)) * w) + 1; R(g, 11 - k, 4 + i, k, 1, i % 3 === 1 ? 0xf08a6a : 0xf8e8c0); R(g, 13, 4 + i, k, 1, i % 3 === 1 ? 0xf08a6a : 0xf8e8c0); } if (!f) { disc(g, 6, 8, 1, 1, 0x3a8a86); disc(g, 18, 8, 1, 1, 0x3a8a86); } R(g, 11, 4, 2, 10, 0x8a6a5a); P(g, 10, 2, 0x8a6a5a); P(g, 13, 2, 0x8a6a5a); for (i = 0; i < 9; i++) P(g, 12 + Math.sin(i * 0.9) * 1.5, 14 + i, i % 3 ? 0xe8dcc0 : 0xd84a3a); IA.outlinePx(o, OUT); return { c: o.c, ax: 12, ay: 12 }; }); };
})();
