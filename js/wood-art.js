/* Griffinwood Village - js/wood-art.js  (v27.1)  Art for the Old Wood (js/forest.js) and the Sunken Garden (js/garden.js)
 * Plain browser script; attaches GW.WoodArt. Needs js/island-art.js (GW.IslandArt: cnv, R, P, vox, shade, RAMP, outlinePx, rng, h2, fbm).
 * Everything is painted in code at half resolution and shown at scale 2, like the rest of the islands.
 * Every function returns { c: canvas, ax, ay } (anchor = the ground point under the thing), or for creatures { frames: {name: [P...]} }.
 * The stone buildings use the same voxel ray-caster (IA.vox) as the Quay houses and the castle, so they sit in the same isometric world.
 * All art is original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var WA = (GW.WoodArt = GW.WoodArt || {});
  var IA = null;
  function ia() { return IA || (IA = GW.IslandArt); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  var B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  var OUT = 0x1e1a2c, OUTG = 0x0f2219;

  // ---------- palettes (dark to light) ----------
  var PAL = WA.PAL = {
    leaf: [0x12321f, 0x1d4d30, 0x2c6c3e, 0x4a8f48, 0x76b85a, 0xa6d870],
    leafB: [0x203a16, 0x34581e, 0x56802c, 0x82aa3c, 0xb4d058, 0xdcec84],     // birch: bright yellow-green
    leafC: [0x2a2c16, 0x48461e, 0x6e6a2a, 0x96903a, 0xc4b858, 0xe4d888],     // beech: coppery olive
    pine: [0x0c2622, 0x143a32, 0x1f5444, 0x2f705a, 0x4a9076, 0x76b498],
    bark: [0x2a1a12, 0x45281a, 0x6b4126, 0x8f5d36, 0xb48049],
    birch: [0x5a5650, 0x9a968c, 0xc8c4b8, 0xe8e4d8, 0xfaf8f0],
    beechBark: [0x3a3e44, 0x5a6068, 0x7c848c, 0x9ea6ac, 0xc0c8cc],
    stone: [0x3a3e4c, 0x5a5f70, 0x7c8292, 0xa0a6b4, 0xc6cad4],
    moss: [0x1e4628, 0x2e6a36, 0x4a9446, 0x78bf58, 0xa8e07c],
    acorn: [0x6a3a1c, 0x9a5a2c, 0xc88c4a, 0xe4b06a, 0xf6d498],
    cap: [0x3a2214, 0x5a3820, 0x7a4e2c, 0x9c6a3c, 0xbc8a52],
    shell: [0x4a2a18, 0x7a4a2a, 0xa8743e, 0xcc9a58, 0xe8c48a],
    snail: [0x7a6a50, 0xa89470, 0xc8b890, 0xe0d4b0, 0xf4ecd0],
    hush: [0x6a8a5a, 0x98b884, 0xc4dca8, 0xe2f0cc, 0xf8fff0],
    hushEar: [0x1e4a2a, 0x2e6a36, 0x4f8a48, 0x7ab060, 0xa8e07c],
    newt: [0x1c2e20, 0x2e4a32, 0x44683e, 0x62884e, 0x8aac66],
    belly: [0x8a3a10, 0xc0601c, 0xf29a3a, 0xf8c060, 0xfde4a0],
    moth: [0x5a4a7a, 0x8a78b0, 0xb6a4d8, 0xdcd0f0, 0xf6f0ff],
    mothBody: [0x3a2e44, 0x5a4a66, 0x7a6a8a, 0x9c8eac, 0xbcb0cc],
    topi: [0x14361f, 0x1e5230, 0x2e6e3c, 0x4a9446, 0x72b85a, 0x9ed870]
  };

  // ---------- painting helpers ----------
  function P(g, x, y, c) { ia().P(g, x, y, c); }
  function R(g, x, y, w, h, c, a) { ia().R(g, x, y, w, h, c, a); }
  // a shaded ellipse lit from the upper left, with a soft ordered dither between tones (pixel-art "ball")
  function orb(g, cx, cy, rx, ry, ramp, o) {
    o = o || {};
    var n = ramp.length - 1, bias = o.bias || 0, lx = o.lx == null ? -0.55 : o.lx, ly = o.ly == null ? -0.65 : o.ly;
    for (var y = -Math.ceil(ry); y <= Math.ceil(ry); y++) for (var x = -Math.ceil(rx); x <= Math.ceil(rx); x++) {
      var nx = x / rx, ny = y / ry, d = nx * nx + ny * ny;
      if (d > 1) continue;
      if (o.cut && o.cut(x, y)) continue;
      var nz = Math.sqrt(1 - d), L = lx * nx + ly * ny + 0.6 * nz;
      var v = (L + 0.45) / 1.45 * n + bias + (B4[(y + 64) & 3][(x + 64) & 3] / 16 - 0.47) * 0.7;
      P(g, Math.round(cx + x), Math.round(cy + y), ramp[clamp(Math.round(v), 0, n)]);
    }
  }
  WA.orb = orb;
  function memo2(fn) { var m = new Map(); return function (a, b) { var k = Math.round(a * 96) * 100003 + Math.round(b * 96); var v = m.get(k); if (v === undefined) { v = fn(a, b); m.set(k, v); } return v; }; }
  var CACHE = {};
  function once(key, make) { return CACHE[key] || (CACHE[key] = make()); }        // the same piece asked for twice (wood and garden) is painted once
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away
  function shadeCol(ramp, v) { return ramp[clamp(Math.round(v), 0, ramp.length - 1)]; }
  function dith(x, y) { return B4[(y + 64) & 3][(x + 64) & 3] / 16 - 0.47; }

  // ======================================================================================================
  // TREES: oak, birch, pine, beech, each with seeded variety; s = size (1 big, ~0.8 small)
  // ======================================================================================================
  function trunk(g, cx, y0, y1, w0, w1, ramp, r, knots) {
    for (var y = y0; y < y1; y++) {
      var k = (y - y0) / (y1 - y0), w = Math.round(w0 + (w1 - w0) * k * k);
      for (var x = -w; x < w; x++) {
        var q = (x + w) / (2 * w), v = q < 0.22 ? 3.4 : q < 0.5 ? 2.5 : q < 0.82 ? 1.7 : 1.0;
        v += dith(x, y) * 0.8 + ((y * 7 + x * 3) % 11 === 0 ? -0.8 : 0);
        P(g, cx + x, y, shadeCol(ramp, v));
      }
    }
    for (var i = 0; i < knots; i++) {
      var ky = Math.round(y0 + 6 + r() * (y1 - y0 - 14)), kx = Math.round(cx + (r() - 0.5) * w0 * 1.2);
      R(g, kx - 1, ky - 2, 3, 4, ramp[0]); P(g, kx - 1, ky - 3, ramp[3]);
    }
  }
  function roots(g, cx, y, w, ramp, r) {
    var n = 3 + ((r() * 3) | 0);
    for (var i = 0; i < n; i++) {
      var dir = i % 2 ? 1 : -1, len = 5 + r() * 9, x0 = cx + dir * (w * 0.5 + r() * 3);
      for (var t = 0; t < len; t++) { var xx = Math.round(x0 + dir * t), yy = Math.round(y - 2 + t * 0.35), th = Math.max(1, Math.round(3 - t / len * 2.5)); R(g, xx, yy, 1, th, t < 2 ? ramp[2] : ramp[1]); P(g, xx, yy, ramp[3]); }
    }
  }
  function canopy(g, blobs, ramp, r, speck) {
    blobs.forEach(function (b) { orb(g, b[0], b[1] + 2, b[2], b[3], [ramp[0], ramp[0], ramp[0]]); });
    blobs.forEach(function (b, j) { orb(g, b[0], b[1], b[2], b[3], ramp, { bias: (b[4] || 0) }); });
    for (var i = 0; i < speck; i++) {                                       // leaf clusters: little bright curls on the lit side, dark ones below
      var b2 = blobs[(r() * blobs.length) | 0], a = r() * 6.283, d = Math.sqrt(r()) * 0.9;
      var x = Math.round(b2[0] + Math.cos(a) * b2[2] * d), y = Math.round(b2[1] + Math.sin(a) * b2[3] * d), up = Math.sin(a) < -0.1 && Math.cos(a) < 0.5;
      var c = up ? ramp[ramp.length - 1] : Math.sin(a) > 0.45 ? ramp[0] : ramp[2];
      P(g, x, y, c); P(g, x + 1, y, c); if (up) P(g, x, y - 1, ramp[ramp.length - 2]);
    }
  }
  WA.tree = function (kind, seed, s) { return once('tree' + kind + seed + '/' + (s || 1), function () { return tree(kind, seed, s); }); };
  function tree(kind, seed, s) {
    ia(); s = s || 1;
    var r = IA.rng(seed * 31 + 7), W = Math.round(84 * s), H = Math.round(130 * s), o = IA.cnv(W, H), g = o.g, cx = Math.round(W / 2), base = H - 6, i;
    if (kind === 'pine') {
      trunk(g, cx, base - Math.round(34 * s), base, Math.round(3 * s), Math.round(5 * s), PAL.bark, r, 0);
      roots(g, cx, base, 8 * s, PAL.bark, r);
      var tiers = 5, top = Math.round(8 * s), bot = base - Math.round(22 * s);
      for (i = 0; i < tiers; i++) {
        var k = i / (tiers - 1), ty = Math.round(top + (bot - top) * k), tw = Math.round((10 + 26 * k) * s), th = Math.round((22 + 6 * k) * s);
        for (var yy = 0; yy < th; yy++) {
          var ww = Math.round(tw * (yy / th)), wob = Math.round(Math.sin(yy * 0.9 + i * 2) * 1.2);
          for (var xx = -ww; xx <= ww; xx++) {
            var q = (xx + ww) / (2 * ww + 1), v = 4.2 - q * 3.2 - (yy > th - 4 ? 1.2 : 0) + dith(xx, yy) * 0.9;
            if (yy > th - 3 && ((xx + i) & 3) === 0) continue;                // ragged hem
            P(g, cx + xx + wob, ty + yy, shadeCol(PAL.pine, v));
          }
        }
      }
      var dat = o.g.getImageData(0, 0, W, H).data;
      for (i = 0; i < 70; i++) { var px = cx + Math.round((r() - 0.5) * 50 * s), py = Math.round(top + 6 + r() * (bot - top + 10)); if (px >= 0 && px < W && py >= 0 && py < H && dat[(py * W + px) * 4 + 3] > 0) P(g, px, py, r() < 0.5 ? PAL.pine[5] : PAL.pine[1]); }
      IA.outlinePx(o, OUTG);
      return { c: o.c, ax: cx, ay: base };
    }
    if (kind === 'birch') {
      var lean = (r() - 0.5) * 6 * s;
      for (var y = Math.round(40 * s); y < base; y++) {
        var k2 = (y - 40 * s) / (base - 40 * s), w = Math.round((3 + k2 * 1.6) * s), x0 = Math.round(cx + lean * (1 - k2));
        for (var x = -w; x < w; x++) { var q2 = (x + w) / (2 * w); P(g, x0 + x, y, shadeCol(PAL.birch, q2 < 0.35 ? 4 : q2 < 0.7 ? 3 : 2)); }
        if (h2(y, seed) < 0.16) R(g, x0 - w + ((h2(y, 3) * 2) | 0), y, 2 + ((h2(seed, y) * w) | 0), 1, 0x2e2a28);
      }
      roots(g, cx, base, 6 * s, PAL.birch, r);
      var bl = [];
      for (i = 0; i < 9; i++) bl.push([cx + lean * 0.6 + (r() - 0.5) * 34 * s, (14 + r() * 40) * s, (9 + r() * 7) * s, (7 + r() * 5) * s, (r() - 0.5) * 0.6]);
      bl.sort(function (a, b) { return a[1] - b[1]; });
      canopy(g, bl, PAL.leafB, r, Math.round(260 * s));
      IA.outlinePx(o, OUTG);
      return { c: o.c, ax: cx, ay: base };
    }
    if (kind === 'beech') {
      trunk(g, cx, Math.round(44 * s), base, Math.round(4 * s), Math.round(7 * s), PAL.beechBark, r, 1 + ((r() * 2) | 0));
      roots(g, cx, base, 11 * s, PAL.beechBark, r);
      var bb = [[cx, 30 * s, 26 * s, 20 * s], [cx - 16 * s, 40 * s, 15 * s, 12 * s], [cx + 17 * s, 42 * s, 15 * s, 12 * s], [cx - 6 * s, 16 * s, 17 * s, 12 * s], [cx + 9 * s, 20 * s, 15 * s, 11 * s]];
      bb.forEach(function (b) { b[0] += (r() - 0.5) * 6 * s; b[1] += (r() - 0.5) * 4 * s; });
      canopy(g, bb, PAL.leafC, r, Math.round(300 * s));
      IA.outlinePx(o, OUTG);
      return { c: o.c, ax: cx, ay: base };
    }
    // oak: thick buttressed trunk, broad layered canopy
    trunk(g, cx, Math.round(56 * s), base, Math.round(7 * s), Math.round(15 * s), PAL.bark, r, (r() * 3) | 0);
    roots(g, cx, base, 26 * s, PAL.bark, r);
    if (r() < 0.5) { var hy = Math.round(base - 30 * s + r() * 12 * s); orb(g, cx + (r() - 0.5) * 8 * s, hy, 3 * s, 4 * s, [0x140c08, 0x1e120c, 0x2a1a12]); }
    var ob = [[cx, 44, 34, 22], [cx - 19, 52, 19, 14], [cx + 19, 53, 19, 14], [cx, 27, 27, 18, 0.2], [cx - 13, 31, 18, 13, 0.2], [cx + 14, 33, 18, 13], [cx + 1, 14, 17, 11, 0.35]];
    ob = ob.map(function (b) { return [b[0] + (b[0] - cx) * (s - 1) + (r() - 0.5) * 5 * s, b[1] * s + (r() - 0.5) * 4 * s, b[2] * s, b[3] * s, b[4] || 0]; });
    var pal = r() < 0.3 ? [0x10301c, 0x1a462a, 0x285e34, 0x3e7c3e, 0x62a050, 0x8cc466] : PAL.leaf;
    canopy(g, ob, pal, r, Math.round(380 * s));
    IA.outlinePx(o, OUTG);
    return { c: o.c, ax: cx, ay: base };
  }
  function h2(a, b) { return ia().h2(a, b); }

  // ======================================================================================================
  // UNDERGROWTH
  // ======================================================================================================
  WA.fern = function (seed) {
    ia(); var r = IA.rng(seed + 5), o = IA.cnv(46, 30), g = o.g, n = 6 + ((r() * 3) | 0), ramp = seed % 3 === 2 ? PAL.leafB : PAL.leaf, i;
    for (i = 0; i < n; i++) {
      var a = Math.PI * (0.06 + 0.88 * (i + r() * 0.4) / n), len = 14 + r() * 8, curl = (r() - 0.5) * 0.5;
      for (var t = 1; t <= len; t++) {
        var k = t / len, aa = a + curl * k, x = 23 - Math.cos(aa) * t, y = 27 - Math.sin(aa) * t * 0.9 + k * k * 6, w = Math.max(1, Math.round(4 * (1 - k) + 1));
        var lit = Math.cos(aa) > 0.1;
        for (var j = -w; j <= w; j++) P(g, Math.round(x + j * Math.sin(aa) * 0.7), Math.round(y + j * Math.cos(aa) * 0.4), j === 0 ? ramp[1] : lit ? ramp[4] : ramp[2 + (j & 1)]);
      }
    }
    IA.outlinePx(o, OUTG);
    return { c: o.c, ax: 23, ay: 27 };
  };
  WA.bush = function (seed, big) {
    ia(); var r = IA.rng(seed + 11), W = big ? 52 : 38, H = big ? 34 : 26, o = IA.cnv(W, H), g = o.g, i, bl = [];
    var ramp = seed % 4 === 1 ? [0x1a3418, 0x2a4e22, 0x3e6e2c, 0x5c903a, 0x86b452, 0xb0d470] : PAL.leaf;
    for (i = 0; i < (big ? 6 : 4); i++) bl.push([W / 2 + (r() - 0.5) * W * 0.5, H - 10 - r() * H * 0.35, 7 + r() * (big ? 9 : 6), 6 + r() * 4, 0]);
    bl.sort(function (a, b) { return a[1] - b[1]; });
    canopy(g, bl, ramp, r, big ? 120 : 70);
    if (seed % 3 === 0) for (i = 0; i < 6; i++) { var b = bl[i % bl.length]; P(g, Math.round(b[0] + (r() - 0.5) * b[2]), Math.round(b[1] + (r() - 0.6) * b[3]), [0xe85a6a, 0xf6f0ff, 0xb694ee][seed % 3]); }
    IA.outlinePx(o, OUTG);
    return { c: o.c, ax: Math.round(W / 2), ay: H - 4 };
  };
  WA.flowers = function (seed) {
    ia(); var r = IA.rng(seed + 23), o = IA.cnv(30, 20), g = o.g, i, cols = [[0xf6adc8, 0xffe0ec], [0xb694ee, 0xe0d0ff], [0xfff0b0, 0xffffff], [0x8cc6f0, 0xe0f4ff], [0xf29a3a, 0xffd890]][seed % 5];
    for (i = 0; i < 14; i++) { var x = 4 + ((r() * 22) | 0), h = 3 + ((r() * 7) | 0); for (var t = 0; t < h; t++) P(g, x + (t > h * 0.6 ? (i & 1) : 0), 18 - t, t < 2 ? PAL.leaf[2] : PAL.leaf[3]); }
    for (i = 0; i < 7; i++) { var fx = 5 + ((r() * 20) | 0), fy = 6 + ((r() * 8) | 0); P(g, fx, fy, cols[0]); P(g, fx + 1, fy, cols[0]); P(g, fx, fy + 1, cols[0]); P(g, fx + 1, fy + 1, cols[0]); P(g, fx, fy, cols[1]); }
    return { c: o.c, ax: 15, ay: 18 };
  };
  WA.toadstools = function (seed) {
    ia(); var r = IA.rng(seed + 41), o = IA.cnv(30, 24), g = o.g, n = 2 + ((r() * 2) | 0), red = seed % 2 === 0, i;
    var capR = red ? [0x6a1418, 0x9a2224, 0xc83a32, 0xe8604a, 0xf89070] : [0x4a2e1a, 0x6e4628, 0x926238, 0xb48250, 0xd4a46c];
    var shrooms = [];
    for (i = 0; i < n; i++) shrooms.push([7 + i * 8 + ((r() * 3) | 0), 20 - ((r() * 2) | 0), 3 + ((r() * 3) | 0)]);
    shrooms.forEach(function (m) {
      var x = m[0], y = m[1], s = m[2];
      R(g, x - 1, y - s - 3, 3, s + 3, 0xe8e0cc); R(g, x + 1, y - s - 3, 1, s + 3, 0xb8ae98);
      orb(g, x, y - s - 4, s + 2, s * 0.7 + 1, capR, { cut: function (xx, yy) { return yy > 1; } });
      if (red) { P(g, x - 2, y - s - 5, 0xf8f4ec); P(g, x + 1, y - s - 6, 0xf8f4ec); P(g, x + 2, y - s - 4, 0xf8f4ec); }
    });
    IA.outlinePx(o, OUT);
    return { c: o.c, ax: 15, ay: 20 };
  };
  WA.stump = function (seed) {
    ia(); var o = IA.cnv(34, 30), g = o.g, x, y, r = IA.rng(seed + 3);
    for (y = 9; y < 26; y++) for (x = -12; x <= 12; x++) { var q = (x + 12) / 25, v = q < 0.25 ? 3.2 : q < 0.6 ? 2.3 : 1.4; v += dith(x, y) * 0.8 + ((x + 40) % 5 === 0 ? -0.7 : 0); P(g, 17 + x, y, shadeCol(PAL.bark, v)); }
    roots(g, 17, 26, 20, PAL.bark, r);
    orb(g, 17, 9, 12, 5, [0x8a6440, 0xa8824e, 0xc8a064, 0xe0bc80], { lx: -0.2, ly: -0.3 });
    for (var k = 1; k < 4; k++) for (var a = 0; a < 6.283; a += 0.18) P(g, Math.round(17 + Math.cos(a) * k * 3), Math.round(9 + Math.sin(a) * k * 1.2), 0x8a6440);
    R(g, 7, 8, 5, 2, PAL.moss[2]); R(g, 8, 7, 3, 1, PAL.moss[3]);
    IA.outlinePx(o, OUT);
    return { c: o.c, ax: 17, ay: 25 };
  };
  WA.rock = function (seed, big) {
    ia(); var W = big ? 44 : 28, H = big ? 30 : 20, o = IA.cnv(W, H), g = o.g, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var nx = (x - W / 2) / (W / 2 - 1), ny = (y - H * 0.6) / (H * 0.42) + (IA.fbm(x * 0.18 + seed, y * 0.25) - 0.5) * 0.7;
      if (nx * nx + ny * ny > 1) continue;
      var v = 2.3 - nx * 1.0 - ny * 1.1 + dith(x, y) * 0.9 + (IA.fbm(x * 0.35 + seed, y * 0.45) - 0.5) * 0.8;
      var moss = ny < -0.2 && IA.fbm(x * 0.3 + seed * 2, y * 0.3) > 0.52;
      P(g, x, y, moss ? shadeCol(PAL.moss, v + 0.6) : shadeCol(PAL.stone, v));
    }
    IA.outlinePx(o, OUT);
    return { c: o.c, ax: W / 2, ay: H - 3 };
  };
  WA.bramble = function (seed) {
    ia(); var r = IA.rng(seed + 9), o = IA.cnv(50, 30), g = o.g, i;
    for (i = 0; i < 9; i++) {
      var x0 = 6 + r() * 38, h = 10 + r() * 14, d = (r() - 0.5) * 1.6;
      for (var t = 0; t < 30; t++) { var k = t / 29, x = x0 + d * t * 0.9 + Math.sin(k * 5 + i) * 2, y = 28 - Math.sin(k * Math.PI) * h; P(g, Math.round(x), Math.round(y), k < 0.5 ? 0x5a2e3a : 0x7a3e4a); if (t % 5 === 2) P(g, Math.round(x), Math.round(y) - 1, 0xc8a0a0); }
    }
    for (i = 0; i < 16; i++) orb(g, 6 + r() * 38, 12 + r() * 14, 3 + r() * 2, 2 + r() * 1.5, PAL.leaf);
    for (i = 0; i < 7; i++) { var bx = Math.round(8 + r() * 34), by = Math.round(10 + r() * 14); R(g, bx, by, 2, 2, 0x3a1a4a); P(g, bx, by, 0x8a5aa8); }
    IA.outlinePx(o, OUTG);
    return { c: o.c, ax: 25, ay: 27 };
  };
  WA.lantern = function () {
    ia(); var o = IA.cnv(22, 44), g = o.g;
    R(g, 10, 14, 3, 28, 0x6b4126); R(g, 10, 14, 1, 28, 0x8f5d36); R(g, 6, 41, 11, 2, 0x45281a); R(g, 8, 39, 7, 2, 0x6b4126);
    R(g, 4, 3, 14, 13, 0x2e2848); R(g, 5, 4, 12, 11, 0x8fd8c0); R(g, 6, 5, 4, 8, 0xd8fff0); R(g, 12, 5, 4, 9, 0x6ab8a0);
    R(g, 10, 3, 2, 13, 0x2e2848); R(g, 3, 1, 16, 3, 0x4a4266); R(g, 4, 1, 14, 1, 0x7a70a0); R(g, 9, -1, 4, 3, 0x4a4266); R(g, 3, 15, 16, 2, 0x4a4266);
    R(g, 13, 17, 5, 1, 0x4a4266); R(g, 17, 17, 1, 3, 0x4a4266);   // a little hook
    IA.outlinePx(o, OUT);
    return { c: o.c, ax: 11, ay: 42 };
  };

  // ======================================================================================================
  // STONEWORK (voxel)
  // ======================================================================================================
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  function course(a, z, rowH, len, seed) {                       // ashlar courses: returns a shade offset for joints and stone-to-stone variety
    var row = Math.floor(z / rowH), off = (row % 2) * 0.5, s = a * len + off, bi = Math.floor(s), bx = s - bi;
    return (z % rowH === 0 ? -1.1 : 0) + (bx < 0.07 ? -0.9 : 0) + (h2(bi + seed, row) - 0.5) * 0.9;
  }
  function mossy(a, b, z, seed, top, H) { return IA.fbm(a * 3.2 + seed, z * 0.08 + b * 3) * 0.9 + (1 - z / H) * 0.3 + (top ? 0.5 : 0); }
  function mshade(face, d, hx, hy) { return IA.shade(IA.RAMP.moss, face, (d || 0) - 0.95, hx, hy); }

  // The stone door in a crumbled wall. Wall runs along a; its face looks toward +b (lower left on screen).
  // Above the arch three carved signs (a wave, a lamp, a ring), each over a socket the key fireflies settle into.
  // open: the slab is gone and green-gold light comes through. Returns P plus sockets (world px offsets from the anchor, scale 2).
  var DOOR = { A: 1.6, T: 0.4, H: 66, aw: 0.6, ah: 46, sockZ: 55, sockA: [-0.42, 0, 0.42] };
  WA.door = function (open, variant, alongB) {
    ia();
    var A = DOOR.A, T = DOOR.T, Hh = DOOR.H, aw = DOOR.aw, ah = DOOR.ah, seed = variant ? 41 : 17;
    function crown(a) { return Hh - 12 * sstep(0.7, A, Math.abs(a)) + (h2(Math.floor(a * 9) + seed, 4) - 0.5) * 5 - (a > 1.1 ? (a - 1.1) * 14 : 0); }
    function inArch(a, z) { if (Math.abs(a) >= aw) return false; var zs = ah - aw * 18; if (z < zs) return true; var dz = (z - zs) / 18; return a * a + dz * dz < aw * aw; }
    function solid(a, b, z) {
      if (z < 0 || Math.abs(a) > A || b < -T || b > 0) return 0;
      if (z > crown(a)) return 0;
      if (inArch(a, z)) {
        if (b > -0.14) return 0;                                                  // reveal
        if (!open && b > -0.2) return 2;                                          // the slab
        if (open) return b > -0.36 ? 0 : 6;                                       // light beyond
      }
      if (z < 4 && b > -0.02) return 1;
      return 1;
    }
    function color(a, b, z, face, m, top, rot) {
      var hx = Math.floor(a * 16), hy = Math.floor(z), front = rot ? face === 'R' : face === 'L', side = rot ? face === 'L' : face === 'R';
      if (m === 6) return [0x24402c, z < 10 ? 0xd8f0a0 : z < 30 ? 0x9ce0a8 : 0x6ac8a0];
      var mo = mossy(a, b, z, seed, top, Hh) + (Math.abs(a) > 1.2 ? 0.12 : 0);
      if (m === 2) {                                                              // the slab: a carved ring and a seam
        var u = a / aw, v = (z - 2) / (ah - 2), ring = Math.abs(Math.hypot(u * 7, (v - 0.48) * 15) - 5);
        if (ring < 0.6) return [sh(IA.RAMP.ruin, face, -1.6, hx, hy), 0x9ff0e0];
        if (Math.abs(a) < 0.025) return sh(IA.RAMP.stone, face, -1.4, hx, hy);
        if (mo > 1.0 && z < 8) return mshade(face, -0.3, hx, hy);
        return sh(IA.RAMP.stone, face, -0.4 + (h2(hx, hy) - 0.5) * 0.6, hx, hy);
      }
      var zs = ah - aw * 18, dz = (z - zs) / 18, ra = Math.hypot(a, dz);
      if (z > zs - 2 && ra > aw - 0.01 && ra < aw + 0.17 && face !== 'T') return sh(IA.RAMP.stone, face, (Math.floor(Math.atan2(dz, a) * 5) % 2 ? 0.8 : 0), hx, hy);   // voussoirs
      if (front && b > -0.03 && !variant) {
        for (var i = 0; i < 3; i++) {                                              // sockets and their carved signs
          var sa = DOOR.sockA[i], da = (a - sa) * 16, dzz = z - DOOR.sockZ;
          var dd = Math.hypot(da * 1.0, dzz * 1.0);
          if (dd < 2.2) return 0x141820;
          if (dd < 3.6) return [sh(IA.RAMP.stone, face, 1.2, hx, hy), 0x9ff0e0];
          if (Math.abs(da) < 4 && dzz > 4 && dzz < 11) {
            var gx = Math.round(da) + 3, gy = Math.round(dzz) - 5, on = false;
            if (i === 0) on = (gy === 2 || gy === 3) && Math.abs(Math.sin(gx * 1.4) * 1.3 + 2.5 - gy) < 0.8;   // a wave
            else if (i === 1) on = (gx >= 2 && gx <= 4 && gy >= 1 && gy <= 4 && (gx !== 3 || gy === 1 || gy === 4)) || (gx === 3 && gy === 5);   // a lamp
            else on = Math.abs(Math.hypot(gx - 3, (gy - 3) * 1.1) - 2.2) < 0.6;  // a ring
            if (on) return [sh(IA.RAMP.ruin, face, -1.5, hx, hy), 0xc2f8e8];
          }
        }
      }
      if (mo > 0.92) return mshade(face, (h2(hx, hy) - 0.5) * 0.8 + (mo > 1.15 ? 0.4 : 0), hx, hy);
      var d = course(side ? b : a, z, 6, 3.6, seed);
      return sh(IA.RAMP.ruin, face, d + (front ? 0.25 : 0), hx, hy);
    }
    var vs = alongB ? function (a, b, z) { return solid(b, a, z); } : solid;
    var vc = alongB ? function (a, b, z, face, m, top) { return color(b, a, z, face, m, top, true); } : color;
    var o = IA.vox(alongB ? { a0: -T - 0.1, a1: 0.1, b0: -A - 0.1, b1: A + 0.1, zmax: Hh + 4, solid: vs, color: vc, outline: OUT }
                          : { a0: -A - 0.1, a1: A + 0.1, b0: -T - 0.1, b1: 0.1, zmax: Hh + 4, solid: vs, color: vc, outline: OUT });
    // roots and ivy draped over the top
    var g = o.c.getContext('2d'), r = IA.rng(seed), i;
    for (i = 0; i < 10; i++) {
      var a0 = -A + 0.1 + i * (2 * A - 0.2) / 9, x = Math.round(o.ax + (alongB ? -a0 : a0) * 16), y = Math.round(o.ay + a0 * 8 - crown(a0) + 1), len = 6 + r() * (Math.abs(a0) < aw + 0.1 ? 8 : 22);
      for (var t = 0; t < len; t++) { var xx = x + Math.round(Math.sin(t * 0.35 + i) * 1.5); P(g, xx, y + t, t % 4 === 0 ? 0x6a4a32 : 0x4a3226); if (t % 3 === 1) P(g, xx + 1, y + t, i % 2 ? 0x4f8a48 : 0x6aa856); }
    }
    o.sockets = DOOR.sockA.map(function (sa) { return { x: (alongB ? -sa : sa) * 32, y: sa * 16 - 2 * DOOR.sockZ }; });
    o.topY = -2 * Hh;
    return o;
  };

  // The thicket that hides the glade until it opens: a deep mound of leaves, brambles and briar, drawn as a solid
  WA.thicket = function () {
    ia();
    var Rr = 3.7;
    var hgt = memo2(function (a, b) { var d = Math.hypot(a, b) / Rr; if (d >= 1) return -1; return 50 * (1 - d * d) + (IA.fbm(a * 1.6 + 3, b * 1.6 + 1) - 0.5) * 22 + (IA.fbm(a * 4, b * 4) - 0.5) * 8; });
    function solid(a, b, z) { if (z < 0) return 0; var h = hgt(a, b); return z < h ? (z < 6 && IA.fbm(a * 3 + 9, b * 3) > 0.55 ? 2 : 1) : 0; }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z), n = IA.fbm(a * 5 + 2, b * 5 + z * 0.1);
      if (m === 2) return sh(IA.RAMP.wood, face, (h2(hx, hy) - 0.5) * 1.2 - 0.4, hx, hy);
      var cl = IA.fbm(a * 2.2 + 7, b * 2.2 + z * 0.05), q = cl > 0.56 ? 0.9 : cl < 0.42 ? -0.8 : 0;
      var ga = (hgt(a + 0.09, b) - hgt(a - 0.09, b)) / 0.18, gb = (hgt(a, b + 0.09) - hgt(a, b - 0.09)) / 0.18;   // shade by the slope, not the voxel face (no terrace stripes)
      var v = 3.4 + clamp(0.024 * gb + 0.045 * ga, -2.2, 0.6) + q + (n - 0.5) * 1.0 + dith(hx, hy) * 0.5;
      if (top && h2(hx, hy) > 0.985) return 0xf6adc8;
      if (top && h2(hx + 5, hy) > 0.99) return 0xfff0b0;
      return PAL.leaf[clamp(Math.round(v), 0, 5)];
    }
    var o = IA.vox({ a0: -Rr, a1: Rr, b0: -Rr, b1: Rr, zmax: 64, solid: solid, color: color, step: 1 / 22, outline: OUTG });
    var g = o.c.getContext('2d'), r = IA.rng(66), i;                       // briar canes poking out
    for (i = 0; i < 26; i++) {
      var ang = r() * 6.283, rr = Rr * (0.55 + r() * 0.4), a = Math.cos(ang) * rr, b = Math.sin(ang) * rr, h = Math.max(4, hgt(a, b));
      var x = Math.round(o.ax + (a - b) * 16), y = Math.round(o.ay + (a + b) * 8 - h);
      for (var t = 0; t < 8 + r() * 8; t++) { P(g, x + Math.round(Math.sin(t * 0.5 + i) * 2), y - t, t % 3 ? 0x6a3a44 : 0x8a4e58); }
    }
    return o;
  };

  // Half of the root tangle across the way into the glade (side -1 / +1); the halves slide apart when the glade opens.
  // The tangle runs along the screen-horizontal line through the gate cell (a - b direction).
  WA.roots = function (side) {
    ia();
    var strands = [];
    for (var k = 0; k < 6; k++) strands.push({ z: 6 + k * 7, amp: 4 + (k % 3) * 2, f: 1.3 + k * 0.29, ph: k * 1.9, r: 3.4 - (k % 2) * 0.7 });
    function solid(a, b, z) {
      if (z < 0) return 0;
      var p = (a - b) * 0.7071, q = (a + b) * 0.7071;
      if (Math.abs(q) > 0.24) return 0;
      if (side < 0 ? p > 0.25 : p < -0.25) return 0;
      if (Math.abs(p) > 1.9) return 0;
      for (var i = 0; i < strands.length; i++) {
        var s = strands[i], zc = s.z + Math.sin(p * s.f + s.ph + side) * s.amp, qc = Math.sin(p * 2.4 + i) * 0.1;
        if (Math.abs(z - zc) < s.r && Math.abs(q - qc) < 0.1) return 1;
      }
      for (var j = 0; j < 3; j++) { var pc = -1.3 + j * 1.3 + side * 0.2, dz = z / 46; if (Math.abs(p - pc - Math.sin(z * 0.15 + j) * 0.12) < 0.1 + (1 - dz) * 0.08 && Math.abs(q) < 0.1 && z < 46 - (j % 3) * 7) return 1; }
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((a - b) * 16), hy = Math.floor(z);
      if (top && h2(hx, hy) < 0.45) return mshade('T', 0.1, hx, hy);
      return sh(IA.RAMP.wood, face, (top ? 0.6 : 0) + (h2(hx >> 1, hy >> 1) - 0.5) * 0.9, hx, hy);
    }
    return IA.vox({ a0: -1.6, a1: 1.6, b0: -1.6, b1: 1.6, zmax: 52, solid: solid, color: color, step: 1 / 24, outline: OUT });
  };

  // ---------- Sunken Garden stonework ----------
  // The buried hall: a pillared front (facing +b), a pediment, a dark doorway, half swallowed by an earth bank on its right and back.
  WA.hall = function () {
    ia();
    var A0 = -1.75, A1 = 1.75, B0 = -1.15, B1 = 0.55, WH = 38;
    var bank = memo2(function (a, b) {                        // an earth mound: over the back and right of the roof, sloping away on every open side
      var n = (IA.fbm(a * 2 + 4, b * 2) - 0.5) * 8, inA = a >= A0 && a <= A1, inB = b >= B0 && b <= B1;
      var front = clamp((B1 + 0.25 - b) / 0.9, 0, 1);
      if (inA && inB) { if (a < 0.35 && b > -0.45) return -1; return WH + 4 + 9 * sstep(0.35, 1.4, a) + 9 * sstep(-0.45, -1.0, b) + n * 0.6; }
      var peak = WH + 14 + n;
      if (a > A1) return peak * clamp(1 - (a - A1) / 1.0, 0, 1) * front;
      if (b < B0) return peak * clamp(1 - (B0 - b) / 0.65, 0, 1);
      return -1;
    });
    function inDoor(a, z) { if (Math.abs(a) > 0.42) return false; if (z < 22) return true; var dz = (z - 22) / 10; return a * a / 0.1764 + dz * dz < 1; }
    function solid(a, b, z) {
      if (z < 0) return 0;
      if (a > A0 - 0.2 && a < A1 + 1.0 && b > B0 - 0.65 && b < B1 + 0.2) { var bk = bank(a, b); if (bk > 0 && z < bk && (z >= WH + 4 || a > A1 || b < B0)) return 4; }   // earth bank
      if (z < 4) return (a > A0 - 0.12 && a < A1 + 0.12 && b > B0 - 0.1 && b < B1 + 0.18) ? 3 : 0;        // plinth step
      if (a < A0 || a > A1 || b < B0 || b > B1 + 0.12) return 0;
      if (b > B1 - 0.02) {                                                                             // the portico: columns and pediment overhang
        if (z < WH) { var cols = [-1.45, -0.85, 0.85, 1.45]; for (var i = 0; i < cols.length; i++) if (Math.hypot(a - cols[i], b - (B1 + 0.05)) < 0.12) return 5; return 0; }
        if (z < WH + 4) return 6;
        var pz = WH + 4 + (1 - Math.abs(a) / A1) * 14; return z < pz ? 6 : 0;
      }
      if (inDoor(a, z) && b > B1 - 0.3) return 0;
      if (z < WH) return 1;
      if (z < WH + 4) return 6;
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((face === 'R' ? b : a) * 16), hy = Math.floor(z);
      if (m === 4) {                                                                                  // earth: grass on top, soil and roots on the faces
        if (top) return shadeCol(PAL.moss, 2.6 + (h2(hx, Math.floor(b * 16)) - 0.5) * 1.6 + (IA.fbm(a * 3, b * 3) - 0.5) * 1.5);
        if (z < 5 || h2(hx, hy) < 0.06) return sh(IA.RAMP.wood, face, -1.0 + (h2(hx >> 1, hy >> 1) - 0.5) * 1.0, hx, hy);
        return shadeCol(PAL.moss, (face === 'L' ? 2.0 : 1.1) + (IA.fbm(a * 4, z * 0.15) - 0.5) * 1.6 + (h2(hx, hy) - 0.5) * 0.8);
      }
      var mo = mossy(a, b, z, 23, top, WH + 18);
      if (m === 5) { var ang = Math.atan2(b - B1, a), fl = Math.sin(ang * 9) > 0.4 ? 0.5 : -0.1; if (mo > 1.0) return mshade(face, 0, hx, hy); return sh(IA.RAMP.stone, face, fl + 0.3 + (h2(hx, hy) - 0.5) * 0.5, hx, hy); }
      if (m === 6) { if (top && mo > 0.75) return mshade('T', 0.1, hx, hy); return sh(IA.RAMP.stone, face, (z === WH || z === WH + 3 ? -0.8 : 0.5) + (h2(hx, hy) - 0.5) * 0.5, hx, hy); }
      if (m === 3) return sh(IA.RAMP.stone, face, 0.2 + (h2(hx, hy) - 0.5) * 0.7, hx, hy);
      if (face === 'L' && b > B1 - 0.32 && Math.abs(a) < 0.44 && b < B1 - 0.05) return [0x10141c, null];   // inside the doorway
      if (face === 'L') {
        var wq = Math.abs(Math.abs(a) - 1.18); if (wq < 0.13 && z > 16 && z < 30) return z > 28 ? sh(IA.RAMP.stone, face, 1, hx, hy) : 0x161a24;   // two dark windows
      }
      if (mo > 0.95) return mshade(face, (h2(hx, hy) - 0.5) * 0.8, hx, hy);
      return sh(IA.RAMP.stone, face, course(face === 'R' ? b : a, z, 6, 3.2, 23) + 0.15, hx, hy);
    }
    var o = IA.vox({ a0: A0 - 0.3, a1: A1 + 1.0, b0: B0 - 0.7, b1: B1 + 0.3, zmax: WH + 26, solid: solid, color: color, outline: OUT });
    var g = o.c.getContext('2d'), r = IA.rng(77), i;                       // roots trailing down over the front
    for (i = 0; i < 9; i++) {
      var a0 = -1.6 + i * 0.4 + r() * 0.1, x = Math.round(o.ax + (a0 - B1) * 16), y = Math.round(o.ay + (a0 + B1) * 8 - (WH + 4 + (1 - Math.abs(a0) / A1) * 14)), len = 4 + r() * 16;
      for (var t = 0; t < len; t++) { P(g, x + Math.round(Math.sin(t * 0.4 + i)), y + t, t % 4 === 0 ? 0x6a4a32 : 0x4a3226); if (t % 3 === 0) P(g, x + 1, y + t, 0x4f8a48); }
    }
    o.doorY = -2 * 16; o.frontB = B1;
    return o;
  };

  // A flight of steps cut down into the paving, ending in dark water (seen from the courtyard side)
  WA.stairPit = function () {
    ia();
    var HA = 0.62, B0 = -0.62, B1 = 0.66, ZM = -22;
    function stepTop(b) { if (b < -0.5) return 0; if (b > 0.32) return ZM; return -Math.floor((b + 0.5) / 0.1 + 1) * 2.4; }
    function solid(a, b, z) {
      if (z >= 0 || z < ZM - 2 || Math.abs(a) > HA + 0.2 || b < B0 - 0.2 || b > B1 + 0.2) return 0;
      if (Math.abs(a) < HA && b > B0 && b < B1) { var st = stepTop(b); if (b > 0.32) return z < ZM ? 9 : 0; return z < st ? 2 : 0; }
      return 1;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
      if (m === 1) {
        if (top) { var nearOpen = Math.abs(a) < HA + 0.18 && b > B0 - 0.18 && b < B1 + 0.18; if (!nearOpen || z < -1) return null; return sh(IA.RAMP.ruin, 'T', -0.6 + (h2(hx, hy) - 0.5) * 0.7, hx, hy); }
        if (face === 'L' && b > B1) return null;                                 // outer faces never show
        if (face === 'R' && a > HA) return null;
        return sh(IA.RAMP.stone, face, -0.9 + z * 0.06 + course(face === 'R' ? b : a, -z, 5, 3, 9) * 0.6, hx, hy);
      }
      if (m === 9) { var w = Math.sin(a * 22 + b * 9) + Math.sin(a * 9 - b * 17); return w > 1.3 ? [0x5a9fc6, 0x3a7aa8] : w > 0.6 ? 0x2a5a88 : 0x1a3a64; }
      var dd = top ? 0.6 : -0.7, mo = IA.fbm(a * 6, b * 6 + z * 0.2);
      if (mo > 0.62) return mshade(top ? 'T' : face, -0.2, hx, hy);
      return sh(IA.RAMP.stone, top ? 'T' : face, dd + (h2(hx, hy) - 0.5) * 0.6 + z * 0.07, hx, hy);
    }
    return IA.vox({ a0: -HA - 0.25, a1: HA + 0.25, b0: B0 - 0.25, b1: B1 + 0.25, zmin: ZM - 2, zmax: 1, solid: solid, color: color, outline: false });
  };

  // Retaining walls of the sunken courtyard. drop = depth of the courtyard floor (half-res px).
  // Back wall: along a at b = b0 (its face looks toward +b). Left wall: along b at a = a0 (face toward +a).
  // Flights of steps break each wall once (fa: a of the back flight, fb: b of the left flight). Anchor = cell (0,0).
  WA.courtWalls = function (c) {
    ia();
    var a0 = c.a0, a1 = c.a1, b0 = c.b0, b1 = c.b1, D = c.drop, T = 0.32, FW = 0.7;
    function flightBack(a, b) {                                                    // steps down from the rim toward +b; null when not on the flight
      if (Math.abs(a - c.fa) > FW / 2) return null;
      var k = (b - (b0 - T)) / (T + 0.9); if (k < 0 || k > 1) return null;
      return -Math.ceil(k * 6) * D / 6;
    }
    function flightLeft(a, b) {
      if (Math.abs(b - c.fb) > FW / 2) return null;
      var k = (a - (a0 - T)) / (T + 0.9); if (k < 0 || k > 1) return null;
      return -Math.ceil(k * 6) * D / 6;
    }
    function solid(a, b, z) {
      if (z >= 0 || z < -D) return 0;
      var f = flightBack(a, b); if (f == null) f = flightLeft(a, b);
      if (f != null) return z < f ? 3 : 0;
      var inBack = b >= b0 - T && b < b0 && a >= a0 - T && a <= a1, inLeft = a >= a0 - T && a < a0 && b >= b0 - T && b <= b1;
      return inBack || inLeft ? 1 : 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((face === 'R' ? b : a) * 16), hy = Math.floor(-z);
      if (top && m === 1) return z >= -1 ? sh(IA.RAMP.ruin, 'T', -0.5 + (h2(hx, Math.floor(b * 16)) - 0.5) * 0.7, hx, hy) : null;
      if (m === 3) { if (top) return sh(IA.RAMP.stone, 'T', 0.5 + (h2(hx, Math.floor(a * 16 + b * 16)) - 0.5) * 0.6, hx, hy); return sh(IA.RAMP.stone, face, -0.4 + (h2(hx, hy) - 0.5) * 0.5, hx, hy); }
      if (face === 'L' && b < b0 - 0.05) return null;
      if (face === 'R' && a < a0 - 0.05) return null;
      var mo = IA.fbm((face === 'R' ? b : a) * 2.6 + 7, -z * 0.1) + (z > -4 ? 0.25 : 0) + (z < -D + 4 ? 0.2 : 0);
      if (mo > 0.86) return mshade(face, (h2(hx, hy) - 0.5) * 0.8, hx, hy);
      if (z > -3) return sh(IA.RAMP.ruin, face, 0.6, hx, hy);                       // coping
      return sh(IA.RAMP.ruin, face, course(face === 'R' ? b : a, -z, 5, 2.6, 61) + (face === 'L' ? 0.2 : 0), hx, hy);
    }
    var o = IA.vox({ a0: a0 - T - 0.05, a1: a1 + 0.05, b0: b0 - T - 0.05, b1: b1 + 0.05, zmin: -D - 1, zmax: 1, solid: solid, color: color, outline: false, step: 1 / 24 });
    // trailing ivy over the walls
    var g = o.c.getContext('2d'), r = IA.rng(91), i;
    for (i = 0; i < 34; i++) {
      var back = i % 2 === 0, s = back ? a0 + r() * (a1 - a0) : b0 + r() * (b1 - b0);
      if (back && Math.abs(s - c.fa) < 0.6) continue; if (!back && Math.abs(s - c.fb) < 0.6) continue;
      var a = back ? s : a0, b = back ? b0 : s, x = Math.round(o.ax + (a - b) * 16), y = Math.round(o.ay + (a + b) * 8), len = 3 + r() * (D * 0.8);
      for (var t = 0; t < len; t++) P(o.g || g, x + Math.round(Math.sin(t * 0.5 + i)), y + t, t % 3 ? 0x3f7a42 : 0x6aa856);
    }
    return o;
  };
  // A low coping lip along the near edges, so the drop reads from the front too (line along a at b, or along b at a)
  WA.coping = function (len, alongA, seed) {
    ia();
    function solid(a, b, z) { if (z < 0 || z > 2) return 0; var s = alongA ? a : b, t = alongA ? b : a; return s >= 0 && s <= len && t >= -0.16 && t <= 0 ? 1 : 0; }
    function color(a, b, z, face, m, top) {
      var s = alongA ? a : b, hx = Math.floor(s * 16), hy = z;
      if (IA.fbm(s * 2 + seed, 3) > 0.62) return mshade(top ? 'T' : face, 0, hx, hy);
      return sh(IA.RAMP.ruin, top ? 'T' : face, course(s, z + 3, 3, 2.4, seed) * 0.6 - 0.5, hx, hy);
    }
    return IA.vox({ a0: alongA ? -0.05 : -0.25, a1: alongA ? len + 0.05 : 0.05, b0: alongA ? -0.25 : -0.05, b1: alongA ? 0.05 : len + 0.05, zmax: 4, solid: solid, color: color, outline: OUT, step: 1 / 24 });
  };

  // The fountain: stepped round basin, a fluted pedestal and an upper bowl. full: water in both, with a spout.
  WA.fountain = function (full, frame) {
    ia(); frame = frame || 0;
    function solid(a, b, z) {
      var d = Math.hypot(a, b);
      if (z < 0) return 0;
      if (z < 3) return d < 1.2 ? 1 : 0;
      if (z < 10) { if (d < 1.05 && d > 0.9) return 2; if (d < 0.9) return full && z === 8 ? 8 : z < 4 ? 7 : 0; return 0; }
      if (z < 11) return d < 1.08 && d > 0.88 ? 2 : 0;
      if (z < 24) { var pr = 0.17 + 0.04 * Math.sin((z - 10) * 0.6); return d < pr ? 3 : 0; }
      if (z < 30) { var br = 0.22 + (z - 24) * 0.075; if (d < br && d > br - 0.09) return 3; if (d < br - 0.09) return z < 26 ? 3 : (full && z === 28 ? 8 : 0); return 0; }
      if (z < 36) return d < 0.07 + (z === 30 ? 0.04 : 0) ? 3 : 0;
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var ang = Math.atan2(b, a), hx = Math.floor(ang * 20), hy = Math.floor(z), d = Math.hypot(a, b);
      if (m === 8) { var w = Math.sin(d * 18 - frame * 2.1) + 0.4 * Math.sin(ang * 5 + frame); return w > 1.0 ? [0xb4e4f4, 0x6ab8e0] : w > 0.2 ? [0x5aa0d0, 0x2a6aa0] : [0x3a7ab8, 0x1a4a80]; }
      if (m === 7) { var lv = IA.fbm(a * 6 + 1, b * 6); return lv > 0.6 ? shadeCol(PAL.moss, 1 + lv * 2) : lv > 0.45 ? 0x6a5236 : 0x4a3a28; }
      var mo = IA.fbm(a * 5 + 4, b * 5 + z * 0.08) + (z < 4 ? 0.25 : 0) + (top && z < 12 ? 0.15 : 0);
      if (mo > 0.88) return mshade(face, (h2(hx, hy) - 0.5) * 0.9, hx, hy);
      var dd = (m === 3 ? 0.4 : 0) + (Math.sin(ang * 10) > 0.6 ? -0.4 : 0.1) + (h2(hx, hy) - 0.5) * 0.7 + (z % 5 === 0 ? -0.5 : 0);
      return sh(IA.RAMP.stone, face, dd + 0.2, hx, hy);
    }
    var o = IA.vox({ a0: -1.3, a1: 1.3, b0: -1.3, b1: 1.3, zmax: 38, solid: solid, color: color, outline: OUT });
    if (full) {                                                                           // the spout: a little crown of falling water
      var g = o.c.getContext('2d'), cx = o.ax, top = o.ay - 36, i;
      for (i = 0; i < 6; i++) { var ang2 = i / 6 * 6.283 + frame * 0.5, ex = Math.cos(ang2) * 7, ey = Math.sin(ang2) * 3.5;
        for (var t = 0; t < 9; t++) { var k = t / 8, x = Math.round(cx + ex * k), y = Math.round(top + 2 + ey * k - 5 * Math.sin(k * Math.PI) + k * 6); P(g, x, y, (t + frame + i) % 3 === 0 ? 0xffffff : 0xb4e4f4); } }
      for (i = 0; i < 10; i++) { var a3 = i / 10 * 6.283 + frame; P(g, Math.round(cx + Math.cos(a3) * 18), Math.round(o.ay - 9 + Math.sin(a3) * 8 - ((i + frame) % 2)), 0xd8fff4); }
    }
    return o;
  };

  // The statue: a stone gardener on a plinth, holding a watering can, wearing a hat of moss with a nest in it
  WA.statue = function () {
    ia();
    function solid(a, b, z) {
      var d = Math.hypot(a, b);
      if (z < 0) return 0;
      if (z < 10) return Math.abs(a) < 0.42 && Math.abs(b) < 0.42 ? 1 : 0;              // plinth
      if (z < 12) return Math.abs(a) < 0.46 && Math.abs(b) < 0.46 ? 1 : 0;
      if (z < 34) { var rr = 0.25 - (z - 12) * 0.004; if (d < rr) return 2; if (z > 24 && z < 28 && a > 0.1 && a < 0.42 && Math.abs(b) < 0.06) return 2; return 0; }   // robe, arm
      if (z < 40) return d < 0.17 ? 2 : 0;                                               // head
      if (z < 42) return d < 0.36 ? 4 : 0;                                               // hat brim (moss)
      if (z < 47) return d < 0.2 - (z - 42) * 0.015 ? 4 : 0;                             // crown
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((face === 'R' ? b : a) * 16), hy = Math.floor(z);
      if (m === 4) return top ? shadeCol(PAL.moss, 3 + (h2(hx, Math.floor(b * 16)) - 0.5) * 2) : shadeCol(PAL.moss, face === 'L' ? 2 : 1.2);
      var mo = IA.fbm(a * 7, z * 0.12 + b * 3) + (z < 12 ? 0.3 : 0);
      if (mo > 0.92) return mshade(face, 0, hx, hy);
      if (m === 1) return sh(IA.RAMP.stone, face, (z === 9 || z === 11 ? 0.8 : -0.1) + (h2(hx, hy) - 0.5) * 0.6, hx, hy);
      if (z > 34 && face === 'L' && Math.abs(a) < 0.12 && (z === 37 || z === 36)) return (Math.abs(Math.abs(a) - 0.06) < 0.03) ? 0x3a4052 : sh(IA.RAMP.stone, face, 0.5, hx, hy);  // eyes
      var fold = Math.sin(Math.atan2(b, a) * 7) > 0.5 && z < 33 ? -0.5 : 0.2;
      return sh(IA.RAMP.stone, face, fold + 0.3 + (h2(hx, hy) - 0.5) * 0.5, hx, hy);
    }
    var o = IA.vox({ a0: -0.6, a1: 0.6, b0: -0.6, b1: 0.6, zmax: 50, solid: solid, color: color, outline: OUT });
    var g = o.c.getContext('2d'), x = o.ax, y = o.ay;
    // watering can in the outstretched hand, a nest with an egg in the hat, a few flowers
    R(g, x + 6, y - 30, 5, 5, 0x7c8292); R(g, x + 6, y - 30, 5, 1, 0xa0a6b4); R(g, x + 11, y - 31, 4, 1, 0x7c8292); R(g, x + 14, y - 33, 1, 2, 0x7c8292);
    orb(g, x - 2, y - 47, 4, 2, [0x4a3226, 0x6a4a32, 0x8a6440]); R(g, x - 3, y - 49, 2, 2, 0xf4f0e8); P(g, x - 3, y - 49, 0xffffff);
    P(g, x + 3, y - 46, 0xf6adc8); P(g, x - 5, y - 45, 0xfff0b0);
    return o;
  };

  // Clipped hedge pieces (box topiary): kind 0 long, 1 short block, 2 ball on a block, 3 wild half-clipped. The long axis runs along a.
  WA.hedge = function (kind, seed) {
    ia();
    var L = kind === 0 ? 0.9 : kind === 3 ? 0.8 : 0.42, Wd = kind === 0 || kind === 3 ? 0.32 : 0.42, H = kind === 2 ? 14 : 18;
    function solid(a, b, z) {
      if (z < 0) return 0;
      var n = (IA.fbm(a * 7 + seed, b * 7 + z * 0.2) - 0.5);
      if (kind === 2) { if (z < 10) return Math.abs(a) < 0.3 && Math.abs(b) < 0.3 ? 1 : 0; var d = Math.hypot(a, b, (z - 20) / 16); return d < 0.4 + n * 0.08 ? 1 : 0; }
      var wild = kind === 3 && a > 0 ? 0.12 + n * 0.25 : n * 0.05, hh = H + (kind === 3 && a > 0 ? n * 10 + 4 : 0);
      var r = 0.06, ea = Math.abs(a) - (L - r), eb = Math.abs(b) - (Wd - r), ez = z - (hh - 4);
      if (Math.abs(a) > L + wild || Math.abs(b) > Wd + wild || z > hh) return 0;
      if (ez > 0 && ea > 0 && eb > 0 && ea * ea + eb * eb > r * r) return 0;
      return 1;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z), v = (top ? 4 : face === 'L' ? 2.9 : 1.9) + (h2(hx, hy) - 0.5) * 1.1 + (IA.fbm(a * 9 + seed, b * 9 + z * 0.3) - 0.5) * 1.4;
      if (kind !== 3 && seed % 3 === 0 && h2(hx, hy) > 0.985) return 0xf6adc8;
      return PAL.topi[clamp(Math.round(v), 0, 5)];
    }
    var zmax = kind === 2 ? 30 : H + 16;
    return IA.vox({ a0: -1.1, a1: 1.1, b0: -0.7, b1: 0.7, zmax: zmax, solid: solid, color: color, outline: OUTG });
  };
  WA.pillar = function (h, broken, seed) { ia(); return once('pillar' + h + '/' + !!broken + '/' + seed, function () { return IA.pillar({ h: h, broken: broken, seed: seed || 1 }); }); };
  WA.drum = function (seed) { ia(); return IA.drum(seed); };
  WA.log = function (len) {                       // a mossy fallen log lying along a (crosses a stream that runs along b)
    ia();
    function solid(a, b, z) { if (z < 0) return 0; var d = Math.hypot(b * 16, z - 5); return Math.abs(a) < len / 2 && d < 5.5 ? (Math.abs(a) > len / 2 - 0.08 ? 2 : 1) : 0; }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor(a * 16), hy = Math.floor(z);
      if (m === 2 && face === 'R') { var rr = Math.hypot(b * 16, z - 5); return rr % 2 < 1 ? 0xc8a064 : 0xa8824e; }
      if (top && IA.fbm(a * 3, b * 4) > 0.48) return mshade('T', (h2(hx, hy) - 0.5) * 0.8, hx, hy);
      return sh(IA.RAMP.wood, face, (h2(hx, hy >> 1) - 0.5) * 0.9 + (hx % 5 === 0 ? -0.6 : 0), hx, hy);
    }
    return IA.vox({ a0: -len / 2 - 0.1, a1: len / 2 + 0.1, b0: -0.45, b1: 0.45, zmax: 12, solid: solid, color: color, outline: OUT });
  };

  // ======================================================================================================
  // CREATURES: each returns { frames: { idle:[...], alt:[...], walk?:[...] } }, all frames one size with one anchor
  // ======================================================================================================
  function frameSet(W, H, ax, ay, list) {
    var out = {};
    Object.keys(list).forEach(function (k) {
      out[k] = list[k].map(function (fn) { var o = IA.cnv(W, H); fn(o.g, o); IA.outlinePx(o, OUT); return { c: o.c, ax: ax, ay: ay }; });
    });
    return { frames: out };
  }
  function eye(g, x, y, big, look) { R(g, x, y, big ? 3 : 2, big ? 3 : 2, 0x1a1428); P(g, x + (look || 0), y, 0xffffff); }
  function blinkEye(g, x, y, w) { R(g, x, y + 1, w || 3, 1, 0x1a1428); }

  // Ruinback Snail: a snail carrying a tiny ruined tower; lit = windows glowing and a flag out
  WA.snail = function () {
    ia();
    function draw(g, lit, ant, slide) {
      var sx = slide || 0;
      // foot
      for (var x = 6; x < 40; x++) { var t = (x - 6) / 34, yy = 40 - Math.round(Math.sin(t * Math.PI) * 1.5); R(g, x + sx, yy, 1, 5 - (x < 9 ? 2 : 0), x % 3 === 0 ? PAL.snail[1] : PAL.snail[2]); P(g, x + sx, yy, PAL.snail[3]); }
      orb(g, 41 + sx, 36, 6, 7, PAL.snail);
      var a1 = ant ? 1 : 0;
      R(g, 39 + sx, 23 + a1, 1, 9 - a1, PAL.snail[2]); R(g, 44 + sx, 24, 1, 8, PAL.snail[2]);
      orb(g, 39 + sx, 22 + a1, 1.6, 1.6, [0x1a1428, 0x2e2238, 0x4a3e58]); orb(g, 44 + sx, 23, 1.6, 1.6, [0x1a1428, 0x2e2238, 0x4a3e58]);
      eye(g, 42 + sx, 34, false, 0); R(g, 42 + sx, 39, 3, 1, 0x7a5a40);
      // shell
      orb(g, 22, 31, 14, 11, PAL.shell);
      for (var a = 0; a < 12.5; a += 0.12) { var rr = 1 + a * 0.85; P(g, Math.round(23 + Math.cos(a) * rr), Math.round(32 + Math.sin(a) * rr * 0.75), PAL.shell[1]); }
      // the tower on its back
      for (var y = 6; y < 24; y++) for (var xx = 14; xx < 27; xx++) { var q = (xx - 14) / 13, v = q < 0.3 ? 3.6 : q < 0.7 ? 2.6 : 1.6; P(g, xx, y, shadeCol(PAL.stone, v + dith(xx, y) * 0.6 + (y % 5 === 0 ? -0.8 : 0))); }
      [[14, 3], [18, 2], [22, 3], [25, 4]].forEach(function (m, i) { if (i % 2 === 0) { R(g, m[0], m[1], 3, 6 - m[1] + 1, PAL.stone[i ? 2 : 3]); } });
      R(g, 17, 10, 3, 4, lit ? 0xffe27a : 0x262a38); R(g, 21, 16, 3, 4, lit ? 0xffd060 : 0x262a38); P(g, 17, 10, lit ? 0xfff4c0 : 0x3a4052);
      R(g, 14, 21, 13, 3, PAL.moss[2]); R(g, 15, 21, 5, 1, PAL.moss[3]); P(g, 24, 20, PAL.moss[3]);
      if (lit) { R(g, 25, 0, 1, 8, 0x4a3226); R(g, 26, 0, 7, 2, 0xd6453d); R(g, 26, 2, 5, 2, 0xb93a32); }
    }
    return frameSet(52, 48, 26, 44, {
      idle: [function (g) { draw(g, false, 0, 0); }, function (g) { draw(g, false, 1, 0); }],
      alt: [function (g) { draw(g, true, 0, 0); }, function (g) { draw(g, true, 1, 0); }]
    });
  };

  // Acorn Sentinel: a very serious acorn on guard with a twig spear; alt = cap slipped over the eyes
  WA.sentinel = function () {
    ia();
    function draw(g, capDown, blink, step, salute) {
      var bx = 15, by = 0;
      R(g, bx - 4 - step, 38, 3, 5, 0x5a3a22); R(g, bx + 2 + step, 38, 3, 5, 0x5a3a22); R(g, bx - 5 - step, 42, 4, 1, 0x3a2414); R(g, bx + 2 + step, 42, 4, 1, 0x3a2414);
      orb(g, bx, 28, 8, 11, PAL.acorn);
      R(g, bx - 1, 37, 2, 2, PAL.acorn[1]);
      if (!capDown) { if (blink) { blinkEye(g, bx - 5, 25, 3); blinkEye(g, bx + 2, 25, 3); } else { eye(g, bx - 5, 24, true, 1); eye(g, bx + 2, 24, true, 1); } R(g, bx - 3, 23, 3, 1, PAL.acorn[0]); R(g, bx + 2, 23, 3, 1, PAL.acorn[0]); R(g, bx - 1, 30, 3, 1, 0x6a3a22); }
      var cy = capDown ? 24 : 17;
      orb(g, bx, cy, 10, 6, PAL.cap, { cut: function (x, y) { return y > 3; } });
      for (var i = -9; i <= 9; i += 2) P(g, bx + i, cy + (Math.abs(i) > 7 ? -1 : 0), PAL.cap[0]);
      for (var x = -9; x <= 9; x++) if ((x + 20) % 3 === 0) P(g, bx + x, cy - 2 + (Math.abs(x) > 6 ? 1 : 0), PAL.cap[4]);
      R(g, bx, cy - 9, 2, 4, 0x4a2e16); P(g, bx + 1, cy - 9, 0x6a4a2a);
      if (salute && !capDown) { R(g, bx + 8, 20, 2, 7, PAL.acorn[2]); R(g, bx + 8, 18, 3, 3, PAL.acorn[3]); }
      else { R(g, bx + 8, 28, 3, 2, PAL.acorn[2]); }
      // twig spear with a leaf
      R(g, 3, 12, 1, 31, 0x8a6440); P(g, 3, 12, 0xb48049);
      orb(g, 3, 9, 2, 4, PAL.moss); R(g, 4, 28, 2, 2, PAL.acorn[2]);
    }
    return frameSet(30, 46, 15, 43, {
      idle: [function (g) { draw(g, false, false, 0); }, function (g) { draw(g, false, false, 0); }, function (g) { draw(g, false, true, 0); }],
      walk: [function (g) { draw(g, false, false, 1); }, function (g) { draw(g, false, false, -1); }],
      salute: [function (g) { draw(g, false, false, 0, true); }],
      alt: [function (g) { draw(g, true, false, 0); }]
    });
  };

  // Hushling: a small round leaf-eared creature that shushes everything; alt = the great sneeze
  WA.hushling = function () {
    ia();
    function draw(g, sneeze, earUp, hop, finger) {
      var y0 = hop ? -4 : 0;
      var ey = (sneeze ? 18 : earUp ? 8 : 11) + y0;
      orb(g, 8, ey, 5, 10, PAL.hushEar, { lx: -0.8, ly: -0.3 }); orb(g, 34, ey, 5, 10, PAL.hushEar, { lx: -0.8, ly: -0.3 });
      R(g, 8, ey - 7, 1, 13, PAL.hushEar[4]); R(g, 34, ey - 7, 1, 13, PAL.hushEar[4]);
      orb(g, 21, 23 + y0, 11, 10, PAL.hush);
      if (sneeze) { R(g, 15, 21 + y0, 4, 1, 0x1a1428); R(g, 23, 21 + y0, 4, 1, 0x1a1428); orb(g, 21, 27 + y0, 3, 2.5, [0x5a2028, 0x7a3a3a, 0x9a4e4e]); for (var i = 0; i < 5; i++) P(g, 30 + i * 2, 25 + y0 + (i % 2) * 2, 0xdff4ff); R(g, 34, 22 + y0, 3, 1, 0xdff4ff); }
      else { eye(g, 15, 20 + y0, true, 1); eye(g, 24, 20 + y0, true, 1); P(g, 14, 25 + y0, 0xf2b0a0); P(g, 28, 25 + y0, 0xf2b0a0); R(g, 20, 26 + y0, 3, 1, 0x7a5a50);
        if (finger) { R(g, 21, 22 + y0, 2, 7, PAL.hush[1]); P(g, 21, 22 + y0, PAL.hush[3]); } }
      R(g, 15, 32 + (hop ? -2 : 0), 4, 3, PAL.hush[0]); R(g, 24, 32 + (hop ? -2 : 0), 4, 3, PAL.hush[0]);
    }
    return frameSet(44, 38, 22, 35, {
      idle: [function (g) { draw(g, false, false, false, true); }, function (g) { draw(g, false, true, false, true); }],
      walk: [function (g) { draw(g, false, true, true, false); }, function (g) { draw(g, false, false, false, false); }],
      alt: [function (g) { draw(g, true, false, false, false); }]
    });
  };

  // Moss Warden: a walking box-hedge gardener with shears and a little apron; alt = clipped into a perfect cube, blushing
  WA.warden = function () {
    ia();
    function body(g, x0, y0, w, h, cube) {
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var top = y < 4, edge = x > w - 5, v = top ? 4.2 : edge ? 1.8 : 2.8;
        if (!cube) { var rr = (x - w / 2) / (w / 2), rh = (y - h / 2) / (h / 2); if (rr * rr + rh * rh > 1.05 + IA.fbm(x * 0.5, y * 0.5) * 0.25) continue; v = 3.2 - rr * 1.3 - rh * 1.5; }
        v += (h2(x * 3 + 1, y * 5) - 0.5) * 1.3 + dith(x, y) * 0.6;
        P(g, x0 + x, y0 + y, PAL.topi[clamp(Math.round(v), 0, 5)]);
      }
    }
    function draw(g, cube, rustle, step, snip) {
      var lx = step ? 1 : 0;
      R(g, 15 - lx, 46, 4, 6, 0x5a3a22); R(g, 25 + lx, 46, 4, 6, 0x5a3a22); R(g, 14 - lx, 51, 6, 2, 0x3a2414); R(g, 24 + lx, 51, 6, 2, 0x3a2414);
      if (cube) body(g, 8, 14, 28, 32, true); else body(g, 6 + (rustle ? 1 : 0), 10, 32, 38, false);
      // apron and a pocket of clippings
      R(g, 13, 32, 18, 12, 0xc8b490); R(g, 13, 32, 18, 1, 0xe8d8b0); R(g, 13, 43, 18, 1, 0x8a7a58); R(g, 19, 36, 6, 4, 0xa89470); P(g, 20, 35, PAL.topi[4]); P(g, 23, 35, PAL.topi[3]);
      if (cube) { eye(g, 15, 22, true, 0); eye(g, 25, 22, true, 0); R(g, 13, 27, 3, 2, 0xf27a8a); R(g, 28, 27, 3, 2, 0xf27a8a); R(g, 19, 28, 6, 1, 0x1a1428); R(g, 33, 18, 2, 4, 0x9fd8f0); }
      else { eye(g, 15, 21, true, 1); eye(g, 25, 21, true, 1); R(g, 15, 19, 3, 1, PAL.topi[0]); R(g, 25, 19, 3, 1, PAL.topi[0]); R(g, 19, 28, 5, 1, 0x1a1428); }
      // shears
      var s = snip ? 2 : 0;
      R(g, 37, 26, 2, 3, 0xd04a3a); R(g, 37, 30, 2, 3, 0xd04a3a); R(g, 38, 22 - s, 1, 6, 0xb0b8c8); R(g, 40, 22 + s, 1, 6, 0x8a92a8); P(g, 39, 25, 0x5a6070);
      if (snip) { P(g, 42, 20, PAL.topi[4]); P(g, 43, 23, PAL.topi[3]); P(g, 41, 18, PAL.topi[4]); }
    }
    return frameSet(46, 54, 22, 52, {
      idle: [function (g) { draw(g, false, false, false, false); }, function (g) { draw(g, false, true, false, true); }],
      walk: [function (g) { draw(g, false, false, true, false); }, function (g) { draw(g, false, true, false, false); }],
      alt: [function (g) { draw(g, true, false, false, false); }]
    });
  };

  // Fountain Newt: an orange-bellied newt; alt = mid-dive splash
  WA.newt = function () {
    ia();
    function draw(g, splash, tail, throat) {
      var tw = tail ? 1 : -1;
      for (var i = 0; i < 16; i++) { var x = 4 + i, y = 22 + Math.round(Math.sin(i * 0.35) * 2 * tw), w = Math.max(1, Math.round(3 - i / 8)); R(g, 20 - i, y - w + 1, 1, w, i % 3 === 0 ? PAL.newt[3] : PAL.newt[2]); }
      orb(g, 24, 21, 9, 5, PAL.newt);
      for (var x2 = 17; x2 < 32; x2++) P(g, x2, 24, x2 % 2 ? PAL.belly[2] : PAL.belly[3]);
      R(g, 18, 25, 12, 1, PAL.belly[1]);
      orb(g, 34, 18, 6, 4.5, PAL.newt);
      R(g, 31, throat ? 22 : 21, 6, 1, PAL.belly[2]);
      eye(g, 35, 15, false, 1); P(g, 37, 16, 0x1a1428); R(g, 37, 20, 2, 1, 0x1a2a1a);
      for (var k = 0; k < 6; k++) P(g, 18 + k * 2, 17 + (k % 2), PAL.belly[2]);
      R(g, 18, 25, 2, 3, PAL.newt[1]); R(g, 28, 25, 2, 3, PAL.newt[1]); R(g, 16, 27, 3, 1, PAL.newt[1]); R(g, 29, 27, 3, 1, PAL.newt[1]);
      if (splash) for (var s = 0; s < 9; s++) { P(g, 6 + s * 4, 6 + (s * 5) % 8, 0x9fd8f0); P(g, 7 + s * 4, 10 + (s * 3) % 6, 0xd8fff4); R(g, 5 + s * 4, 13 + (s % 3), 2, 1, 0xb4e4f4); }
    }
    return frameSet(44, 30, 24, 27, {
      idle: [function (g) { draw(g, false, false, false); }, function (g) { draw(g, false, true, false); }, function (g) { draw(g, false, true, true); }],
      alt: [function (g) { draw(g, true, false, false); }]
    });
  };

  // Lantern Moth: a soft lilac moth carrying a tiny lantern; wings flap through three frames
  WA.moth = function () {
    ia();
    function draw(g, wing) {
      var wy = [2, 6, 10][wing], wh = [9, 7, 5][wing];
      orb(g, 9, wy + 7, 8, wh, PAL.moth, { lx: -0.3, ly: -0.8 }); orb(g, 25, wy + 7, 8, wh, PAL.moth, { lx: -0.3, ly: -0.8 });
      orb(g, 10, wy + 12, 5, wh * 0.6, PAL.moth, { bias: -0.6 }); orb(g, 24, wy + 12, 5, wh * 0.6, PAL.moth, { bias: -0.6 });
      orb(g, 8, wy + 6, 2, 1.6, [0x4a3a7a, 0x6a5a9a, 0x8a7ab8]); orb(g, 26, wy + 6, 2, 1.6, [0x4a3a7a, 0x6a5a9a, 0x8a7ab8]);
      orb(g, 17, 17, 3, 7, PAL.mothBody); orb(g, 17, 10, 3, 3, PAL.mothBody);
      R(g, 14, 3, 1, 5, 0x7a6a8a); R(g, 20, 3, 1, 5, 0x7a6a8a); P(g, 13, 2, 0x9c8eac); P(g, 21, 2, 0x9c8eac);
      P(g, 15, 9, 0xffffff); P(g, 19, 9, 0xffffff);
      R(g, 17, 23, 1, 3, 0x6a5a4a); R(g, 14, 26, 7, 6, 0x3a3456); R(g, 15, 27, 5, 4, 0xfff0b0); R(g, 16, 27, 2, 3, 0xffffff); R(g, 15, 25, 5, 1, 0x5a5276);
    }
    return frameSet(34, 34, 17, 32, { idle: [function (g) { draw(g, 0); }, function (g) { draw(g, 1); }, function (g) { draw(g, 2); }, function (g) { draw(g, 1); }] });
  };
  // ======================================================================================================
  // TRAILHEAD: a log gateway over a woodland path, with a little shingle hood and a hanging lantern (v27.1)
  // The path runs along a; the posts stand either side at b = +-0.86. Returns P plus lamp {x, y} (half-res offset from the anchor).
  // ======================================================================================================
  WA.trailGate = function () {
    ia();
    return once('trailGate', function () {
      var PH = 40;
      function solid(a, b, z) {
        if (z < 0) return 0;
        var db = Math.abs(b) - 0.86;
        if (z < PH && Math.hypot(a, db) < 0.1 + (z < 3 ? 0.04 : 0)) return 1;                               // posts
        if (Math.abs(b) < 1.08 && z >= PH - 1 && z < PH + 6 && Math.hypot(a * 16, z - (PH + 2.5)) < 3.2) return 2;   // crossbar log
        if (z >= PH + 5 && z < PH + 11) { var hw = 0.26 - (z - PH - 5) * 0.042; if (Math.abs(a) < hw && Math.abs(b) < 1.16) return 3; }   // shingle hood
        if (z >= PH - 12 && z < PH - 2 && Math.abs(a) < 0.05 && Math.abs(b) < 0.36 && Math.abs(b) > 0.02) return 4;     // name board
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((face === 'R' ? b : a) * 16), hy = Math.floor(z);
        if (m === 3) { var row = Math.floor((z - PH - 5) / 2); return sh(IA.RAMP.red, top ? 'T' : face, ((hx + row * 2) % 4 === 0 ? -0.9 : 0) + (top && IA.fbm(b * 5, a * 5) > 0.55 ? 0 : 0) - 0.5, hx, hy); }
        if (m === 4) {
          if (face === 'R' && Math.abs(Math.abs(b) - 0.36) > 0.05 && z > PH - 11 && z < PH - 3) { var lx = Math.round(b * 16), ly = z - (PH - 7); if ((Math.abs(lx) < 4 && ly === 0) || (Math.abs(lx) < 2 && Math.abs(ly) === 1) || (lx === 0 && ly === -2)) return 0x3a5a2a; }   // a carved leaf
          return sh(IA.RAMP.wood, face, 0.6 + (h2(hx, hy) - 0.5) * 0.5, hx, hy);
        }
        var mo = IA.fbm(b * 6 + 3, z * 0.12) + (z < 8 ? 0.3 : 0);
        if (m === 1 && mo > 0.86) return mshade(face, (h2(hx, hy) - 0.5) * 0.8, hx, hy);
        if (m === 2 && face === 'L' && Math.abs(b) > 1.04) { var rr = Math.hypot(a * 16, z - (PH + 2.5)); return rr % 2 < 1 ? 0xc8a064 : 0xa8824e; }
        return sh(IA.RAMP.wood, top ? 'T' : face, (top ? 0.4 : 0) + (h2(hx, hy >> 1) - 0.5) * 0.9 + (hy % 6 === 0 ? -0.6 : 0) - 0.3, hx, hy);
      }
      var o = IA.vox({ a0: -0.4, a1: 0.4, b0: -1.25, b1: 1.25, zmax: PH + 12, solid: solid, color: color, outline: OUT });
      var g = o.c.getContext('2d'), x = o.ax, y = o.ay - PH - 1, i;
      for (i = 0; i < 5; i++) P(g, x, y + i, 0x3a3350);                                   // chain
      R(g, x - 3, y + 5, 7, 7, 0x2e2848); R(g, x - 2, y + 6, 5, 5, 0xffd890); R(g, x - 1, y + 6, 2, 4, 0xfff4d0); R(g, x - 3, y + 4, 7, 1, 0x4a4266); R(g, x - 3, y + 12, 7, 1, 0x4a4266);
      var r = IA.rng(12);                                                                  // ivy up one post
      for (i = 0; i < 22; i++) { var px = Math.round(x + 0.86 * -16 + (r() - 0.5) * 4), py = Math.round(o.ay + 0.86 * 8 - r() * 30); P(g, px, py, r() < 0.5 ? 0x4f8a48 : 0x6aa856); }
      o.lamp = { x: 0, y: -PH + 7 };
      return o;
    });
  };
  WA.signpost = function () {
    ia();
    return once('signpost', function () {
      var o = IA.cnv(40, 52), g = o.g, i;
      R(g, 18, 6, 4, 44, 0x6b4126); R(g, 18, 12, 2, 38, 0x8f5d36); R(g, 15, 48, 10, 3, 0x45281a);
      for (i = 0; i < 4; i++) { var yy = 4 + i * 8, w = 22 - i * 2, dir = i % 2 ? -1 : 1, x0 = dir > 0 ? 20 : 20 - w;
        for (var t = 0; t < 6; t++) for (var xx = 0; xx < w; xx++) { var tip = dir > 0 ? xx - (w - 4) : 3 - xx; if (tip > 0 && Math.abs(t - 2.5) > 3 - tip) continue; P(g, x0 + xx, yy + t, t === 0 ? 0xf0dcb0 : t === 5 ? 0x8f5d36 : 0xc89a5c); }
        for (xx = 3; xx < w - 5; xx += 3) P(g, x0 + xx + (dir > 0 ? 0 : 2), yy + 2 + (xx % 2), 0x4a2e1c); }
      R(g, 14, 44, 3, 4, 0x4f8a48); R(g, 23, 45, 4, 3, 0x6aa856); P(g, 12, 43, 0xf6adc8);
      IA.outlinePx(o, OUT);
      return { c: o.c, ax: 20, ay: 49 };
    });
  };
})();

