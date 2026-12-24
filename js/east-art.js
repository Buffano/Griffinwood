/* Griffinwood Village - js/east-art.js  (v48)  Art for the Sunrise Isles
 * GW.EastArt: boat(name-free little sailboat, f), feather(f), crag(open) the island's black rock with its round stone door, mound() the
 *   hatching cave, nest(kind) front and back halves in one, item(id) the five rolled-away treasures, hills() the Windsteps far off,
 *   tree(n), thrift(n), rock(n), tuft(), crab(f, s), wren(f), newt(f), gull(f). All { c, ax, ay } at half size. Original art.
 * Needs js/island-art.js.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var EA = (GW.EastArt = GW.EastArt || {});
  var IA = null, MEMO = {}, OUT = 0x2b2140;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function once(k, fn) { return MEMO[k] || (MEMO[k] = (ia(), fn())); }
  (GW.artForget = GW.artForget || []).push(function () { MEMO = {}; });     // v52: let go of the copies when far-off maps are put away
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function P(g, x, y, c) { IA.R(g, Math.round(x), Math.round(y), 1, 1, c); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -Math.ceil(ry); y <= ry; y++) { var k = 1 - (y * y) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function h2(a, b) { return IA.h2(a, b); }
  function mix(a, b, t) { return IA.mix(a, b, Math.max(0, Math.min(1, t))); }
  var GOLD = [0x9a6a1c, 0xc8932a, 0xe8bc48, 0xfbe08a], WOOD = [0x3a2414, 0x5a3a20, 0x7a5232, 0x9a6c44, 0xb88a5a], ROCK = [0x201c26, 0x2e2934, 0x3e3846, 0x524b5a, 0x6c6474];

  // a hill drawn from a height function: columns from back to front, each a strip of rock
  function terrain(A, B, zmax, hf, col, pad) {
    var ST = 22, W = Math.ceil((A + B) * 16) + 8, H = Math.ceil((A + B) * 8) + zmax + 10, o = IA.cnv(W, H), g = o.g, ox = B * 16 + 4, oy = zmax + 4, n = Math.round((A + B) * ST), s, i;
    for (s = 0; s <= n; s++) for (i = 0; i <= s; i++) {
      var u = i / ST, v = (s - i) / ST; if (u > A || v > B) continue; var z = hf(u, v); if (z <= 0) continue;
      var x = ox + (u - v) * 16, y = oy + (u + v) * 8, d = 0.09, sl = (hf(u + d, v) - hf(u - d, v)) - (hf(u, v + d) - hf(u, v - d)), fr = hf(u + d, v + d), drop = Math.max(3, z - fr + 4), q;
      for (q = 0; q < drop && q < z + 2; q += 3) R(g, x, y - z + q, 2, 3, col(u, v, z - q, sl, q > 2 || drop > 9, x | 0, (y - z + q) | 0));
    }
    IA.outlinePx(o, OUT); return { c: o.c, ax: ox, ay: oy, W: W, H: H, g: g };
  }
  EA.terrain = function (A, B, zmax, hf, col) { ia(); return terrain(A, B, zmax, hf, col); };      // v49: js/wind-art.js draws the Windsteps with it
  function crack(u, v, z) { var a = IA.fbm(u * 1.3 + z * 0.02, v * 1.3 - z * 0.03); return Math.abs(a - 0.5) < 0.012; }
  function rockCol(glow) {
    return function (u, v, z, sl, face, x, y) {
      if (crack(u, v, z)) return glow ? (h2(x, y) < 0.5 ? 0xffe08a : 0xf0a83a) : (h2(x, y) < 0.35 ? 0xd89a34 : 0x8a5a24);
      var t = (face ? 1.4 : 2.7) + (sl > 5 ? -0.8 : sl < -5 ? 0.9 : 0) + (IA.fbm(u * 3, v * 3 + z * 0.05) - 0.5) * 2 + ((z % 13) < 2 && face ? -0.7 : 0);
      if (!face && IA.fbm(u * 2 + 9, v * 2) > 0.52) return [0x3f7a48, 0x4f9156, 0x62a862][Math.floor(h2(x, y) * 3)];
      return ROCK[Math.max(0, Math.min(4, Math.round(t)))];
    };
  }
  // the crag: three rough steps up to a flat top with the highest nest on it; the round door at its foot. mode 0 shut, 1 lit, 2 open
  EA.crag = function (mode) {
    return once('crag' + mode, function () {
      var A = 6, B = 6, Z = 128;
      function hf(u, v) {
        var du = u - 2.7, dv = v - 2.7, a = Math.atan2(dv, du), r = Math.hypot(du, dv) * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7)), n = (IA.fbm(u * 1.8 + 4, v * 1.8) - 0.5) * 10;
        if (r > 2.75) return 0; if (r < 0.95) return Z - 6 + n * 0.2; if (r < 1.12) return Z - 6 - (r - 0.95) / 0.17 * 34; if (r < 1.62) return 84 + n * 0.6; if (r < 1.8) return 84 - (r - 1.62) / 0.18 * 34; if (r < 2.25) return 46 + n * 0.7;
        return Math.max(0, 46 * (1 - (r - 2.25) / 0.5) + n * 0.4);
      }
      var o = terrain(A, B, Z, hf, rockCol(mode > 0)), g = o.g;
      // the door, set in the foot of the rock, facing you
      var dx = o.ax + 0, dy = o.ay + (4.55 + 4.55) * 8 - 22;
      disc(g, dx, dy, 21, 20, OUT); disc(g, dx, dy, 20, 19, ROCK[4]); disc(g, dx, dy, 17, 16, mode === 2 ? 0x120c10 : ROCK[1]);
      if (mode === 2) { disc(g, dx, dy + 4, 12, 9, 0x5a3412); disc(g, dx, dy + 7, 9, 5, 0xc8862a); disc(g, dx + 1, dy + 9, 5, 2, 0xffe08a); disc(g, dx + 27, dy + 5, 12, 16, OUT); disc(g, dx + 27, dy + 5, 11, 15, ROCK[2]); disc(g, dx + 26, dy + 5, 7, 11, ROCK[3]); }
      else { disc(g, dx, dy, 16, 15, ROCK[2]); var gl = mode ? 0xffe08a : 0x9a6a2a; for (var i = 0; i < 40; i++) { var an = i * Math.PI / 20; P(g, dx + Math.cos(an) * 12, dy + Math.sin(an) * 11, gl); P(g, dx + Math.cos(an) * 12 + 1, dy + Math.sin(an) * 11, gl); } for (i = 0; i < 5; i++) { an = i * Math.PI * 2 / 5 - 1.57; disc(g, dx + Math.cos(an) * 6.5, dy + Math.sin(an) * 6, 2, 2, gl); } }
      // the vine steps up the left side
      for (i = 0; i < 20; i++) { var sx = dx - 48 + i * 1.7, sy = dy - 4 - i * 4.2; R(g, sx, sy, 7, 2, WOOD[3]); R(g, sx, sy + 2, 7, 1, WOOD[0]); if (i % 3 === 0) P(g, sx - 1, sy - 1, 0x62a862); }
      nestOn(g, o.ax, o.ay + 5.4 * 8 - Z + 6, 30, 11, 7);
      return { c: o.c, ax: o.ax, ay: o.ay, door: { dx: dx - o.ax, dy: dy - o.ay }, top: { dx: 0, dy: 5.4 * 8 - Z } };
    });
  };
  EA.mound = function () {
    return once('mound', function () {
      function hf(u, v) { var r = Math.hypot(u - 1.6, v - 1.6) * (1 + 0.07 * Math.sin(Math.atan2(v - 1.6, u - 1.6) * 4)); return r > 1.55 ? 0 : 44 * Math.sqrt(1 - r * r / 2.41) + (IA.fbm(u * 2, v * 2) - 0.5) * 6; }
      var o = terrain(3.2, 3.2, 50, hf, rockCol(false)), g = o.g, dx = o.ax, dy = o.ay + 41; disc(g, dx, dy - 9, 13, 14, OUT); disc(g, dx, dy - 9, 12, 13, ROCK[4]); disc(g, dx, dy - 8, 9, 11, 0x1a1216); disc(g, dx, dy - 2, 6, 4, 0x6a3a1c); disc(g, dx, dy, 4, 2, 0xd8933a);
      return { c: o.c, ax: o.ax, ay: o.ay, door: { dx: 0, dy: 32 } };
    });
  };

  // ------------------------------------------------------------------ nests
  function nestOn(g, cx, cy, rx, ry, h) {                   // a woven ring: the far wall, the soft inside, and the near wall
    var i, C = [0x5a3e22, 0x7a5a32, 0x9a7a48, 0xb89a62, 0xd4b880];
    for (i = 0; i <= h; i++) disc(g, cx, cy - i, rx - (h - i) * 0.5, ry - (h - i) * 0.25, i === 0 ? OUT : C[1]);
    for (i = 0; i < rx * 9; i++) { var a = h2(i, 5) * 6.283, q = 0.8 + h2(i, 9) * 0.2, x = cx + Math.cos(a) * rx * q, y = cy - h * (0.15 + 0.85 * h2(i, 2)) + Math.sin(a) * ry * q, l = 3 + h2(i, 4) * 5; R(g, x - l / 2, y, l, 1, C[Math.floor(h2(i, 7) * 5)]); }
    disc(g, cx, cy - h, rx * 0.74, ry * 0.68, C[0]); disc(g, cx, cy - h + 1, rx * 0.7, ry * 0.62, 0xe8dcc4); for (i = 0; i < rx * 1.6; i++) { a = i * 2.4; q = Math.sqrt(h2(i, 3)) * 0.6; R(g, cx + Math.cos(a) * rx * q, cy - h + 1 + Math.sin(a) * ry * q * 0.85, 3, 1, i % 3 ? 0xf8f0de : 0xd0c0a0); }
  }
  var FILL = {
    empty: function () { },
    shiny: function (g, x, y) { [[-14, 0], [-6, 3], [6, 2], [14, -1], [0, -3]].forEach(function (p, i) { disc(g, x + p[0], y + p[1], 3, 2, GOLD[1]); disc(g, x + p[0], y + p[1] - 1, 2, 1, GOLD[3]); if (i % 2) P(g, x + p[0] + 1, y + p[1] - 4, 0xffffff); }); R(g, x - 5, y - 8, 11, 5, GOLD[2]); [-5, 0, 5].forEach(function (k) { R(g, x + k - 0.5, y - 11, 2, 3, GOLD[2]); P(g, x + k, y - 12, 0xd84a5a); }); R(g, x - 5, y - 4, 11, 1, GOLD[0]); },
    round: function (g, x, y) { [[-13, 0, 0xd8604a], [-3, 2, 0xf0d060], [8, 1, 0x7ab86a], [15, -2, 0xb87ac0], [2, -4, 0xf0f0f0]].forEach(function (p) { disc(g, x + p[0], y + p[1] - 2, 4, 4, mix(p[2], 0x201830, 0.35)); disc(g, x + p[0] - 0.5, y + p[1] - 2.5, 3, 3, p[2]); P(g, x + p[0] - 2, y + p[1] - 4, 0xffffff); }); },
    blue: function (g, x, y) { disc(g, x - 11, y - 1, 5, 3, 0x2f5fa8); disc(g, x - 11, y - 2, 4, 2, 0x5a8fd8); R(g, x + 2, y - 8, 7, 9, 0x3a72b8); R(g, x + 3, y - 10, 5, 2, 0x2a4a88); R(g, x + 3, y - 6, 1, 5, 0x9ac8f0); disc(g, x + 15, y, 3, 2, 0x4ab0c8); R(g, x - 3, y + 1, 7, 2, 0x7aa8e8); R(g, x - 4, y - 4, 4, 4, 0x24407a); },
    bells: function (g, x, y) { [[-13, 0, 1], [-1, 2, 1.3], [11, 0, 1]].forEach(function (p) { var s = p[2]; disc(g, x + p[0], y + p[1] - 5 * s, 4 * s, 4 * s, GOLD[1]); R(g, x + p[0] - 5 * s, y + p[1] - 3 * s, 10 * s + 1, 2, GOLD[2]); P(g, x + p[0] - 2, y + p[1] - 7 * s, GOLD[3]); P(g, x + p[0], y + p[1], 0x5a3a10); R(g, x + p[0] - 1, y + p[1] - 10 * s, 2, 2, GOLD[0]); }); },
    soft: function (g, x, y) { [[-12, 0, 0xd87a8a], [1, 2, 0x8ab0d0], [13, -1, 0xe8c070]].forEach(function (p) { disc(g, x + p[0], y + p[1] - 2, 7, 4, mix(p[2], 0x201830, 0.3)); disc(g, x + p[0], y + p[1] - 3, 6, 3, p[2]); P(g, x + p[0], y + p[1] - 3, 0xfff4e0); }); },
    spoons: function (g, x, y) { for (var i = 0; i < 26; i++) { var px = x - 20 + h2(i, 1) * 40, py = y - 4 + h2(i, 2) * 8, d = i % 2 ? 1 : -1; for (var k = 0; k < 6; k++) P(g, px + d * k, py - k * 0.5, k % 2 ? 0xb8bcc8 : 0xe8ecf4); disc(g, px + d * 7, py - 3, 2, 1, 0xf4f8ff); } }
  };
  EA.nest = function (kind) { return once('nest' + kind, function () { var o = IA.cnv(84, 48), g = o.g; nestOn(g, 42, 30, 38, 15, 11); FILL[kind](g, 42, 20); IA.outlinePx(o, OUT); return { c: o.c, ax: 42, ay: 32 }; }); };

  var ITEM = {
    mirror: function (g) { disc(g, 10, 8, 6, 6, GOLD[1]); disc(g, 10, 8, 4, 4, 0xbfe4f4); R(g, 8, 6, 2, 3, 0xffffff); R(g, 9, 14, 3, 6, GOLD[1]); R(g, 9, 14, 1, 6, GOLD[3]); },
    marble: function (g) { disc(g, 10, 12, 7, 7, 0x3a8a6a); disc(g, 10, 12, 6, 6, 0x6ac89a); for (var i = 0; i < 9; i++) R(g, 6 + i, 15 - i * 0.8, 2, 2, i % 2 ? 0xf8f0a0 : 0xd8604a); R(g, 6, 8, 2, 2, 0xffffff); },
    boot: function (g) { R(g, 6, 3, 7, 12, 0x2f5fa8); R(g, 6, 3, 2, 12, 0x5a8fd8); R(g, 6, 12, 12, 6, 0x2f5fa8); R(g, 7, 12, 10, 2, 0x5a8fd8); R(g, 5, 18, 14, 2, 0x1e2a48); R(g, 5, 2, 9, 2, 0x9ac8f0); },
    bell: function (g) { disc(g, 10, 11, 6, 6, GOLD[1]); disc(g, 9, 10, 4, 4, GOLD[2]); R(g, 3, 14, 15, 3, GOLD[2]); R(g, 3, 16, 15, 1, GOLD[0]); R(g, 9, 2, 3, 5, WOOD[2]); disc(g, 10, 18, 1, 1, 0x5a3a10); P(g, 7, 7, 0xffffff); },
    cosy: function (g) { disc(g, 10, 11, 8, 7, 0xc85a4a); R(g, 2, 12, 17, 7, 0xc85a4a); for (var i = 0; i < 4; i++) R(g, 2, 8 + i * 3, 17, 1, i % 2 ? 0xf0d8a0 : 0xe89a6a); disc(g, 10, 3, 3, 3, 0xf0d8a0); R(g, 0, 11, 2, 4, 0x8a3a30); R(g, 18, 10, 2, 5, 0x8a3a30); }
  };
  EA.item = function (id) { return once('item' + id, function () { var o = IA.cnv(22, 24), g = o.g; ITEM[id](g); IA.outlinePx(o, OUT); return { c: o.c, ax: 11, ay: 20 }; }); };

  // ------------------------------------------------------------------ the boat and the feather
  EA.boat = function (f) {
    return once('boat' + f, function () {
      var o = IA.cnv(58, 76), g = o.g, i, k; f = f || 0;
      for (i = 0; i < 44; i++) { var t = i / 43, w = Math.sin(Math.min(1, t * 1.25 + 0.08) * 2.6) * 7 + 2, x = 7 + i, y = 48 + i * 0.36; if (t > 0.8) w *= 1 - (t - 0.8) * 3.4; R(g, x, y - w * 0.35, 1, w + 6, WOOD[2]); R(g, x, y - w * 0.35 + w + 2, 1, 4, WOOD[1]); R(g, x, y - w * 0.35, 1, 2, 0xe05a4a); R(g, x, y - w * 0.35 + 2, 1, Math.max(0, w - 3), WOOD[0]); if (i % 9 === 4 && w > 5) R(g, x, y, 1, 3, WOOD[4]); P(g, x, y - w * 0.35 + w + 3, WOOD[3]); }
      R(g, 27, 6, 2, 50, WOOD[1]); R(g, 27, 6, 1, 50, WOOD[3]);
      for (i = 0; i < 38; i++) { k = Math.round(i * 0.58 + Math.sin(i / 38 * 3.14) * (3 + f)); R(g, 30, 9 + i, k, 1, i % 10 < 5 ? 0xfbe6c0 : 0xf4a078); P(g, 30 + k - 1, 9 + i, 0xc87850); }
      for (i = 0; i < 28; i++) { k = Math.round(i * 0.5); R(g, 26 - k, 14 + i, k, 1, i % 10 < 5 ? 0xf4a078 : 0xfbe6c0); }
      R(g, 28, 2, 8, 3, 0xe8bc48); R(g, 36, 3, 2, 1, 0xe8bc48);
      IA.outlinePx(o, OUT); R(g, 5, 66, 26, 1, 0xbfe4f4); R(g, 22, 70, 28, 1, 0xbfe4f4); return { c: o.c, ax: 29, ay: 62 };
    });
  };
  EA.feather = function () { return once('feather', function () { var o = IA.cnv(34, 24), g = o.g, i; for (i = 0; i < 28; i++) { var x = 3 + i, y = 18 - i * 0.5, w = Math.sin((i + 2) / 30 * 3.1) * 5; R(g, x, y - w, 1, w * 1.7, i % 5 === 0 ? GOLD[1] : GOLD[2]); P(g, x, y - w, GOLD[3]); P(g, x, y, 0xfff6d0); } R(g, 1, 18, 4, 1, 0xfff6d0); IA.outlinePx(o, OUT); return { c: o.c, ax: 17, ay: 18 }; }); };

  // ------------------------------------------------------------------ far off, and small green things
  EA.hills = function () {
    return once('hills', function () {
      var W = 330, H = 190, o = IA.cnv(W, H), g = o.g, x, k; [[70, 78, 46], [140, 150, 60], [205, 118, 50], [262, 92, 44], [180, 60, 90]].forEach(function (p, j) {
        for (x = -p[2]; x <= p[2]; x++) { var t = 1 - Math.pow(Math.abs(x) / p[2], 1.7), top = p[1] * t + (IA.fbm((x + j * 70) * 0.09, j) - 0.5) * 16 * t; if (top < 2) continue; for (k = 0; k < top; k += 2) { var c = mix(x < -p[2] * 0.1 ? 0x8ac8a0 : 0x5a9a8a, 0xf6cfc0, 0.38 - k / p[1] * 0.2 + (k < 14 ? 0.3 : 0)); if (h2((p[0] + x) >> 1, k >> 1) < 0.1) c = mix(c, 0x3a7a70, 0.35); if (k > p[1] * 0.72 && (Math.floor(k / 5) + j) % 3 === 0) c = mix(c, 0xffffff, 0.35); P(g, p[0] + x, 168 - k, c); P(g, p[0] + x, 167 - k, c); } } });
      [[40, 128, 60], [150, 92, 80], [212, 118, 70], [90, 150, 90]].forEach(function (c) { for (var i = 0; i < c[2]; i++) { var y = Math.sin(i / c[2] * 3.14) * 6; R(g, c[0] + i, c[1] - y, 1, y + 3, 'rgba(255,240,232,0.85)'); } });
      return { c: o.c, ax: 165, ay: 168 };
    });
  };
  EA.tree = function (n) {                                  // a wind-bent tree, leaning east like everything else here
    return once('tree' + n, function () {
      var o = IA.cnv(64, 66), g = o.g, i; for (i = 0; i < 34; i++) { var x = 14 + i * i * 0.018; R(g, x, 60 - i, 5 - i * 0.08, 1, WOOD[1]); R(g, x, 60 - i, 2, 1, WOOD[3]); }
      [[32, 24, 16, 9], [44, 20, 15, 8], [38, 14, 15, 8], [50, 27, 10, 6]].forEach(function (b, j) { disc(g, b[0], b[1], b[2], b[3], [0x2f6a4a, 0x3a7a50][j % 2]); disc(g, b[0] - 1, b[1] - 2, b[2] - 3, b[3] - 3, 0x4f9a5c); }); for (i = 0; i < 90; i++) { var a = h2(i, n) * 6.28, r = h2(n, i); P(g, 41 + Math.cos(a) * 21 * r, 19 + Math.sin(a) * 11 * r, h2(i, i) < 0.35 ? 0xf4a8b8 : 0x78bc70); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 16, ay: 60 };
    });
  };
  EA.thrift = function (n) { return once('thrift' + n, function () { var o = IA.cnv(20, 16), g = o.g, i; disc(g, 10, 12, 7, 3, 0x4f9156); for (i = 0; i < 6 + n; i++) { var x = 3 + h2(i, n) * 14, y = 3 + h2(n, i) * 6; R(g, x, y, 1, 12 - y, 0x3f7a48); R(g, x - 1, y - 1, 3, 2, i % 3 ? 0xf4a0b8 : 0xfcd0d8); } return { c: o.c, ax: 10, ay: 14 }; }); };
  EA.rock = function (n) { return once('rock' + n, function () { var r = 0.55 + n * 0.16; return terrain(r * 2, r * 2, 26, function (u, v) { var q = Math.hypot(u - r, v - r) / r; return q > 0.95 ? 0 : (14 + n * 5) * Math.sqrt(1 - q * q) + (IA.fbm(u * 4 + n, v * 4) - 0.5) * 6; }, rockCol(false)); }); };

  // ------------------------------------------------------------------ creatures
  EA.crab = function (f, salute) { return once('crab' + f + (salute ? 's' : ''), function () { var o = IA.cnv(22, 18), g = o.g; disc(g, 11, 12, 6, 3, 0xd8604a); disc(g, 11, 11, 5, 2, 0xf08868); [-1, 1].forEach(function (s) { R(g, 11 + s * 7, 13 + (f ? 1 : 0), 2, 1, 0xa83a30); R(g, 11 + s * 5, 15, 2, 1, 0xa83a30); disc(g, 11 + s * 8, salute && s > 0 ? 5 : 9, 2, 2, 0xd8604a); }); R(g, 9, 8, 1, 2, 0x1a1210); R(g, 13, 8, 1, 2, 0x1a1210); disc(g, 11, 5, 4, 2, GOLD[1]); disc(g, 11, 4, 3, 1, GOLD[3]); P(g, 10, 4, GOLD[0]); P(g, 12, 4, GOLD[0]); IA.outlinePx(o, OUT); return { c: o.c, ax: 11, ay: 16 }; }); };
  EA.wren = function (f) { return once('wren' + f, function () { var o = IA.cnv(16, 14), g = o.g; disc(g, 7, 8 - f, 4, 3, 0x9a6a40); disc(g, 7, 9 - f, 3, 2, 0xe8d0a8); disc(g, 11, 5 - f, 2, 2, 0x9a6a40); P(g, 12, 5 - f, 0x1a1210); R(g, 13, 6 - f, 2, 1, 0xe8a030); R(g, 2, 3 - f, 1, 5, 0x6a4a2c); R(g, 3, 4 - f, 1, 4, 0x6a4a2c); R(g, 6, 11, 1, 2, 0xc88a40); R(g, 9, 11, 1, 2, 0xc88a40); IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 13 }; }); };
  EA.newt = function (f) { return once('newt' + f, function () { var o = IA.cnv(28, 14), g = o.g, i; for (i = 0; i < 9; i++) R(g, 2 + i, 9 - Math.sin(i * 0.5 + f) * 2, 2, 2, 0x6a2a24); disc(g, 14, 8, 6, 3, 0x7a3028); disc(g, 21, 7, 4, 3, 0x7a3028); for (i = 0; i < 5; i++) P(g, 9 + i * 3, 7 + (i % 2), f ? 0xffd070 : 0xf08a30); R(g, 20, 6, 3, 1, 0x1a1210); R(g, 10, 11, 2, 2, 0x5a201c); R(g, 17, 11, 2, 2, 0x5a201c); IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 12 }; }); };
  EA.gull = function (f) { return once('gull' + f, function () { var o = IA.cnv(24, 14), g = o.g, i; for (i = 0; i < 9; i++) { var y = f ? 6 - i * 0.5 : 4 + i * 0.4; R(g, 11 - i, y, 1, 2, i > 6 ? 0x3a3a4a : 0xf8f8fc); R(g, 13 + i, y, 1, 2, i > 6 ? 0x3a3a4a : 0xf8f8fc); } R(g, 10, 5, 5, 3, 0xffffff); P(g, 15, 6, 0xe8a030); return { c: o.c, ax: 12, ay: 7 }; }); };
})();
