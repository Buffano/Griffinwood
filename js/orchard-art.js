/* Griffinwood Village - js/orchard-art.js  (v28)  Art for Applecross Hill (js/orchard.js) and its field gate on the Quay
 * Plain browser script; attaches GW.OrchardArt. Needs js/island-art.js (GW.IslandArt) and js/wood-art.js (GW.WoodArt).
 * Painted at half resolution and shown at scale 2. Every function returns { c, ax, ay } (anchor = ground point under the thing),
 * creatures return { frames: { name: [P...] } }. Stonework and woodwork use the voxel caster (IA.vox) like the Quay. All art is original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var OA = (GW.OrchardArt = GW.OrchardArt || {});
  var IA = null, WA = null;
  function ia() { if (!IA) { IA = GW.IslandArt; WA = GW.WoodArt; } return IA; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function P(g, x, y, c) { IA.P(g, x, y, c); }
  function R(g, x, y, w, h, c, a) { IA.R(g, x, y, w, h, c, a); }
  function h2(a, b) { return IA.h2(a, b); }
  var B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  function dith(x, y) { return B4[(y + 64) & 3][(x + 64) & 3] / 16 - 0.47; }
  function sc(ramp, v) { return ramp[clamp(Math.round(v), 0, ramp.length - 1)]; }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  var OUT = 0x1e1a2c, OUTG = 0x0f2219;
  var CACHE = {};
  function once(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away

  var PAL = OA.PAL = {
    leaf: [0x15361f, 0x204e2c, 0x2f6c3a, 0x4a8e44, 0x72b452, 0x9ed46a],
    blossom: [0x7a4a62, 0xb06a8a, 0xe09ab4, 0xf6c4d6, 0xffe6ee, 0xffffff],
    autumn: [0x3a3018, 0x5a5020, 0x7e7a2a, 0xa69a34, 0xd0b44a, 0xf0d470],
    bark: [0x2a1a12, 0x45281a, 0x5e3a24, 0x7c5232, 0x9c6e44],
    apple: [0x6a1418, 0xa82a26, 0xd84a3a, 0xf47a5a],
    green: [0x4a6a1a, 0x78a02a, 0xa8cc48, 0xd4ec7a],
    fur: [0x5a4030, 0x8a6448, 0xb48a64, 0xd8b088, 0xf0d4b0],
    hare: [0x4a3a2a, 0x7a6248, 0xa88a68, 0xccb08c, 0xece0c8],
    crow: [0x12101a, 0x1e1a2c, 0x2e2a44, 0x46426a, 0x6a6a98]
  };

  // ======================================================================================================
  // APPLE TREES by season: 'spring' blossom, 'summer' green with small apples, 'autumn' red apples, 'winter' bare and snowy
  // ======================================================================================================
  function branch(g, x, y, ang, len, w, depth, r, col, tips) {
    var steps = Math.max(2, Math.round(len)), dx = Math.cos(ang), dy = Math.sin(ang);
    for (var i = 0; i < steps; i++) { var px = Math.round(x + dx * i), py = Math.round(y + dy * i), ww = Math.max(1, Math.round(w * (1 - i / steps * 0.5))); R(g, px - (ww >> 1), py, ww, 1, col[2]); if (ww > 1) P(g, px - (ww >> 1), py, col[3]); }
    var ex = x + dx * len, ey = y + dy * len;
    if (depth <= 0 || len < 3) { tips.push([ex, ey]); return; }
    var n = 2 + (r() < 0.35 ? 1 : 0);
    for (var k = 0; k < n; k++) branch(g, ex, ey, ang + (k - (n - 1) / 2) * (0.5 + r() * 0.35) + (r() - 0.5) * 0.3, len * (0.62 + r() * 0.15), Math.max(1, w * 0.62), depth - 1, r, col, tips);
  }
  OA.appleTree = function (season, seed, big) {
    ia(); return once('apple' + season + seed + (big ? 'B' : ''), function () {
      var s = big ? 1.25 : 1, r = IA.rng(seed * 17 + 3), W = Math.round(70 * s), H = Math.round(78 * s), o = IA.cnv(W, H), g = o.g, cx = W >> 1, base = H - 5, i, x, y;
      // a short, gnarled trunk that splits into a few limbs
      var th = Math.round(22 * s);
      for (y = base - th; y < base; y++) { var k = (y - (base - th)) / th, w = Math.round((3 + k * 3) * s), lean = Math.round(Math.sin(k * 3 + seed) * 1.5);
        for (x = -w; x < w; x++) { var q = (x + w) / (2 * w); P(g, cx + x + lean, y, sc(PAL.bark, (q < 0.3 ? 3.4 : q < 0.65 ? 2.4 : 1.4) + dith(x, y) * 0.7)); } }
      R(g, cx - Math.round(8 * s), base - 1, Math.round(16 * s), 2, PAL.bark[1]);
      var tips = [];
      [-1.9, -1.45, -1.05].forEach(function (a, j) { branch(g, cx + (j - 1) * 2, base - th + 1, a + (r() - 0.5) * 0.2, 12 * s, 3 * s, 2, r, PAL.bark, tips); });
      if (season === 'winter') {
        tips.forEach(function (t) { R(g, Math.round(t[0]) - 1, Math.round(t[1]) - 1, 3, 1, 0xf4f8ff); });
        for (i = 0; i < 26; i++) { var tp = tips[(r() * tips.length) | 0]; P(g, Math.round(tp[0] + (r() - 0.5) * 6), Math.round(tp[1] + r() * 4), 0xe8f0fa); }
        if (seed % 4 === 1) { var ft = tips[(tips.length / 2) | 0]; WA.orb(g, ft[0], ft[1] + 3, 2.2, 2.2, PAL.apple); P(g, Math.round(ft[0]), Math.round(ft[1]), 0x45281a); }   // one forgotten apple
        IA.outlinePx(o, OUT);
        return { c: o.c, ax: cx, ay: base };
      }
      // the canopy: clustered balls round the branch tips
      var ramp = season === 'spring' ? PAL.blossom : season === 'autumn' ? PAL.autumn : PAL.leaf, blobs = [];
      tips.forEach(function (t, j) { if (j % 2 === 0 || tips.length < 8) blobs.push([t[0] + (r() - 0.5) * 3, t[1] + 2, (7 + r() * 4) * s, (6 + r() * 3) * s]); });
      blobs.push([cx, base - th - 18 * s, 15 * s, 11 * s]); blobs.push([cx - 9 * s, base - th - 10 * s, 11 * s, 8 * s]); blobs.push([cx + 10 * s, base - th - 11 * s, 11 * s, 8 * s]);
      blobs.sort(function (a, b) { return a[1] - b[1]; });
      blobs.forEach(function (b) { WA.orb(g, b[0], b[1] + 2, b[2], b[3], [ramp[0], ramp[0], ramp[0]]); });
      blobs.forEach(function (b) { WA.orb(g, b[0], b[1], b[2], b[3], season === 'spring' ? [PAL.leaf[1], PAL.leaf[2], PAL.leaf[3], ramp[3], ramp[4], ramp[5]] : ramp); });
      for (i = 0; i < 240 * s; i++) {                                      // leaf curls (and blossom petals in spring)
        var b2 = blobs[(r() * blobs.length) | 0], a = r() * 6.283, d = Math.sqrt(r()) * 0.9, px2 = Math.round(b2[0] + Math.cos(a) * b2[2] * d), py2 = Math.round(b2[1] + Math.sin(a) * b2[3] * d);
        var up = Math.sin(a) < -0.1;
        P(g, px2, py2, season === 'spring' ? (r() < 0.6 ? ramp[up ? 5 : 3] : PAL.leaf[up ? 4 : 2]) : up ? ramp[5] : Math.sin(a) > 0.4 ? ramp[0] : ramp[2]);
      }
      if (season === 'autumn' || season === 'summer') {                      // apples
        var ar = season === 'autumn' ? PAL.apple : PAL.green;
        for (i = 0; i < (season === 'autumn' ? 14 : 9) * s; i++) { var b3 = blobs[(r() * blobs.length) | 0], a3 = r() * 6.283, d3 = Math.sqrt(r()) * 0.8, ax = b3[0] + Math.cos(a3) * b3[2] * d3, ay = b3[1] + Math.sin(a3) * b3[3] * d3 + 1;
          R(g, Math.round(ax) - 1, Math.round(ay) - 1, 3, 3, ar[1]); P(g, Math.round(ax) - 1, Math.round(ay) - 1, ar[3]); P(g, Math.round(ax) + 1, Math.round(ay) + 1, ar[0]); }
      }
      IA.outlinePx(o, OUTG);
      return { c: o.c, ax: cx, ay: base };
    });
  };
  // fallen apples in the grass, a basket of apples, a ladder leaning on nothing in particular
  OA.windfalls = function (seed) {
    ia(); return once('wind' + seed, function () { var o = IA.cnv(30, 12), g = o.g, r = IA.rng(seed); for (var i = 0; i < 6; i++) { var x = 3 + r() * 24, y = 3 + r() * 6; WA.orb(g, x, y, 1.8, 1.6, PAL.apple); } IA.outlinePx(o, OUT); return { c: o.c, ax: 15, ay: 8 }; });
  };
  OA.basket = function (full) {
    ia(); return once('basket' + !!full, function () {
      var o = IA.cnv(24, 22), g = o.g, x, y;
      for (y = 9; y < 20; y++) { var w = 9 - Math.round((y - 9) * 0.15); for (x = -w; x < w; x++) P(g, 12 + x, y, ((x + y) & 1) ? 0xb48049 : (x < -w / 2 ? 0xd5a566 : 0x8f5d36)); }
      R(g, 3, 9, 18, 2, 0x6b4126);
      if (full) for (var i = 0; i < 7; i++) WA.orb(g, 6 + (i % 4) * 4 + (i > 3 ? 2 : 0), 8 - (i > 3 ? 3 : 0), 2.4, 2.2, PAL.apple);
      for (x = 4; x < 21; x++) { var yy = Math.round(9 - Math.sin((x - 4) / 16 * Math.PI) * 8); P(g, x, yy, 0x6b4126); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 12, ay: 19 };
    });
  };
  OA.ladder = function () {
    ia(); return once('ladder', function () { var o = IA.cnv(20, 52), g = o.g; for (var y = 2; y < 50; y++) { var k = y / 50; P(g, Math.round(6 + k * 3), y, 0x8f5d36); P(g, Math.round(13 + k * 3), y, 0x8f5d36); P(g, Math.round(7 + k * 3), y, 0xb48049); if (y % 7 === 3) R(g, Math.round(6 + k * 3), y, 8, 1, 0xb48049); } IA.outlinePx(o, OUT); return { c: o.c, ax: 12, ay: 49 }; });
  };

  // ======================================================================================================
  // THE WINDMILL: a post mill on a round stone footing. Body faces +b (door, steps) and +a (the sails). Returns P plus hub {x,y}, door {x,y}
  // ======================================================================================================
  OA.mill = function () {
    ia(); return once('mill', function () {
      var BA = 1.02, BB = 0.76, Z0 = 26, Z1 = 78, RH = 26, HZ = 64, SL = 1.3;
      function solid(a, b, z) {
        if (z < 0) return 0;
        var d = Math.hypot(a, b);
        if (z < 10) return d < 1.3 - z * 0.012 ? 1 : 0;                                         // round stone footing
        if (z < Z0) { if (d < 0.13) return 2; var leg = Math.abs(Math.abs(a) - Math.abs(b)) < 0.07 && d < 0.95 - (z - 10) * 0.045 && d > 0.12; return leg ? 2 : 0; }   // the post and its quarterbars
        if (a > BA && a < BA + 0.14 && Math.hypot(b * 16, z - HZ) < 2.8) return 6;             // the windshaft stub
        if (b > BB && b < BB + SL && Math.abs(a - 0.12) < 0.22) { var k = (b - BB) / SL; var st = Z0 - k * Z0; if (z < st + 2 && z > st - 2.5) return 5; if (Math.abs(Math.abs(a - 0.12) - 0.2) < 0.03 && z < st + 10 && z > st) return 5; return 0; }   // the steps up to the door
        if (Math.abs(a) <= BA && Math.abs(b) <= BB) {
          if (z < Z1) return 3;
          var ridge = Z1 + RH * (1 - Math.abs(b) / (BB + 0.06)); if (z < ridge) return 4;          // gabled roof, ridge along a
        }
        if (Math.abs(a) <= BA + 0.05 && Math.abs(b) <= BB + 0.08 && z >= Z1 && z < Z1 + RH * (1 - Math.abs(b) / (BB + 0.08)) + 0.5 && (Math.abs(a) > BA - 0.02)) return 4;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((face === 'R' ? b : a) * 16), hy = Math.floor(z);
        if (m === 1) { var row = Math.floor(z / 3), ang = Math.atan2(b, a); return sh(IA.RAMP.stone, top ? 'T' : face, (z % 3 === 0 ? -0.9 : 0) + (h2(Math.floor(ang * 4 + row), row) - 0.5) * 0.9, hx, hy); }
        if (m === 2) return sh(IA.RAMP.wood, top ? 'T' : face, -0.4 + (h2(hx, hy >> 2) - 0.5) * 0.6, hx, hy);
        if (m === 5) return sh(IA.RAMP.wood, top ? 'T' : face, 0.3 + (h2(hx, hy) - 0.5) * 0.5, hx, hy);
        if (m === 6) return sh(IA.RAMP.iron, face, 0.6, hx, hy);
        if (m === 4) { var s2 = Math.floor((z - Z1) / 2.2), sx = Math.floor(a * 16 + (s2 % 2) * 2) ; return sh(IA.RAMP.slate, top ? 'T' : face, ((sx & 3) === 0 ? -0.8 : 0) + (h2(sx >> 2, s2) - 0.5) * 0.6, hx, hy); }
        // weatherboarded body, white-washed, with a door, a lit window and a sack hoist
        if (face === 'L' && Math.abs(a - 0.12) < 0.2 && z < Z0 + 26) return z > Z0 + 24 ? sh(IA.RAMP.wood, face, 1, hx, hy) : sh(IA.RAMP.wood, face, (Math.abs(a - 0.12) < 0.01 ? -1 : -0.2) + (h2(hx, 3) - 0.5) * 0.4, hx, hy);
        if (face === 'L' && Math.abs(a + 0.55) < 0.12 && z > Z0 + 24 && z < Z0 + 36) return z > Z0 + 34 || Math.abs(a + 0.55) < 0.01 ? sh(IA.RAMP.wood, face, 0.4, hx, hy) : [0x2a2238, 0xffcf6a];
        if (face === 'R' && Math.abs(b + 0.38) < 0.11 && z > Z0 + 8 && z < Z0 + 19) return z > Z0 + 17 || Math.abs(b + 0.38) < 0.01 ? sh(IA.RAMP.wood, face, 0.4, hx, hy) : [0x2a2238, 0xffcf6a];
        var board = Math.floor(z / 4), dd = (z % 4 === 0 ? -0.9 : 0.1) + (h2(board, Math.floor((face === 'R' ? b : a) * 3)) - 0.5) * 0.4;
        if (z < Z0 + 3) dd -= 0.6;
        return sh(IA.RAMP.plaster, top ? 'T' : face, dd, hx, hy);
      }
      var o = IA.vox({ a0: -1.4, a1: 1.4, b0: -1.4, b1: BB + SL + 0.1, zmax: Z1 + RH + 3, solid: solid, color: color, outline: OUT });
      o.hub = { x: Math.round((BA + 0.14) * 16), y: Math.round((BA + 0.14) * 8 - HZ) };
      o.door = { x: Math.round((0.12 - BB) * 16), y: Math.round((0.12 + BB) * 8 - Z0 - 12) };
      return o;
    });
  };
  // one sail: a lattice of spars, bare or with its canvas unfurled. Drawn pointing up from the hub (anchor at the hub end)
  OA.sail = function (cloth) {
    ia(); return once('sail' + !!cloth, function () {
      var L = 70, o = IA.cnv(22, L + 4), g = o.g, y, x;
      R(g, 10, 2, 2, L, 0x6b4126); R(g, 10, 2, 1, L, 0x8f5d36);                      // the whip
      for (y = 8; y < L - 2; y += 4) R(g, 3, y, 16, 1, 0x8f5d36);                 // bars
      R(g, 3, 8, 1, L - 11, 0x6b4126); R(g, 18, 8, 1, L - 11, 0x6b4126);              // hemlath and leading board
      if (cloth) for (y = 9; y < L - 3; y++) for (x = 4; x < 18; x++) { if (x === 10 || x === 11) continue; var v = (x < 10 ? 3.2 : 2.3) + dith(x, y) * 0.6 + (y % 4 === 2 ? -0.5 : 0); P(g, x, y, sc([0xa89a80, 0xc8b898, 0xe0d4b8, 0xf4ecd8, 0xfffaf0], v)); }
      IA.outlinePx(o, OUT);
      return { c: o.c, ax: 11, ay: L + 1 };
    });
  };
  OA.hub = function () { ia(); return once('hub', function () { var o = IA.cnv(14, 14); WA.orb(o.g, 7, 7, 5, 5, [0x2a1a12, 0x45281a, 0x6b4126, 0x8f5d36, 0xb48049]); P(o.g, 6, 6, 0xd5a566); IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 7 }; }); };
  // the long brake lever on the footing: up (on) or down (released)
  OA.lever = function (released) {
    ia(); return once('lever' + !!released, function () {
      var o = IA.cnv(30, 34), g = o.g, i, a = released ? -0.45 : -1.2;
      R(g, 11, 26, 8, 6, 0x5a5f70); R(g, 11, 26, 8, 1, 0x8d92a0);
      for (i = 0; i < 24; i++) { var x = Math.round(15 + Math.cos(a) * i), y = Math.round(27 + Math.sin(a) * i); R(g, x - 1, y, 2, 2, i > 20 ? 0xd9483f : 0x8f5d36); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 15, ay: 31 };
    });
  };
  // a shadow of one sail, cast long across the grass (rotated with the sails, shown at dusk)
  OA.sailShadow = function () { ia(); return once('sshadow', function () { var o = IA.cnv(20, 120), g = o.g; for (var y = 0; y < 118; y++) { var w = Math.round(3 + 6 * Math.sin(y / 118 * Math.PI)); R(g, 10 - w, y, w * 2, 1, 0x101820, 0.5); } return { c: o.c, ax: 10, ay: 118 }; }); };

  // ======================================================================================================
  // THE POND, a bench, fences and a stile, the field gate, garden beds, a flour sack, the harvest moon, dandelion seeds
  // ======================================================================================================
  OA.pond = function () {
    ia(); return once('pond', function () {
      var o = IA.cnv(120, 60), g = o.g, x, y, r = IA.rng(5);
      for (y = 0; y < 60; y++) for (x = 0; x < 120; x++) {
        var nx = (x - 60) / 56, ny = (y - 30) / 26, d = nx * nx + ny * ny + (IA.fbm(x * 0.08, y * 0.1) - 0.5) * 0.3;
        if (d > 1) continue;
        var col = d > 0.82 ? (h2(x, y) < 0.5 ? 0x6a5a40 : 0x7c6a4c) : d > 0.7 ? 0x2a5a70 : sc([0x1a3a58, 0x214a6a, 0x2a5a7c, 0x3a7090], 1.6 + ny * -1.2 + dith(x, y) * 0.6);
        P(g, x, y, col);
      }
      for (var i = 0; i < 5; i++) { var px = 34 + i * 12 + r() * 4, py = 22 + r() * 16; R(g, px, py, 8, 1, 0x8cc6dd); }
      for (i = 0; i < 4; i++) { var lx = 30 + r() * 60, ly = 18 + r() * 20; WA.orb(g, lx, ly, 3.4, 1.8, [0x2a6a2a, 0x3f8a3a, 0x6aaa4a]); if (i % 2) P(g, Math.round(lx), Math.round(ly) - 1, 0xffe0ec); }   // lily pads
      for (i = 0; i < 24; i++) { var a = r() * 6.283, rx = 60 + Math.cos(a) * 56, ry = 30 + Math.sin(a) * 26; if (Math.sin(a) > 0.2) continue; for (var t = 0; t < 6 + r() * 6; t++) P(g, Math.round(rx + t * 0.15), Math.round(ry - t), t > 8 ? 0x8a6a34 : 0x5a8a3a); }   // reeds at the back
      return { c: o.c, ax: 60, ay: 30 };
    });
  };
  OA.bench = function () {
    ia(); return once('bench', function () {
      function solid(a, b, z) { if (z < 0) return 0; if (z >= 7 && z < 9 && Math.abs(a) < 0.62 && Math.abs(b) < 0.14) return 1; if (z >= 9 && z < 17 && Math.abs(a) < 0.62 && b < -0.1 && b > -0.16) return 1; if (z < 7 && Math.abs(Math.abs(a) - 0.5) < 0.05 && Math.abs(b) < 0.12) return 2; return 0; }
      function color(a, b, z, face, m, top) { var hx = Math.floor(a * 16); return sh(IA.RAMP.wood, top ? 'T' : face, (m === 2 ? -0.6 : 0.3) + (z % 3 === 0 ? -0.4 : 0) + (h2(hx, z) - 0.5) * 0.4, hx, z); }
      return IA.vox({ a0: -0.75, a1: 0.75, b0: -0.25, b1: 0.25, zmax: 18, solid: solid, color: color, outline: OUT });
    });
  };
  // a post-and-rail fence of length len cells along a (alongA) or b, with an optional stile at offset st
  OA.fence = function (len, alongA, st) {
    ia(); return once('fence' + len + alongA + st, function () {
      function solid(a, b, z) {
        if (z < 0) return 0; var s = alongA ? a : b, t = alongA ? b : a;
        if (s < 0 || s > len || Math.abs(t) > 0.08) { if (st != null && Math.abs(s - st) < 0.22 && Math.abs(t) < 0.32 && (z === 6 || z === 7 || z === 12 || z === 13) && Math.abs(Math.abs(t) - 0.2) < 0.12) return 3; return 0; }
        var post = Math.abs(s - Math.round(s / 0.8) * 0.8) < 0.05;
        if (post && z < 18) return 1;
        if (st != null && Math.abs(s - st) < 0.3) return (z === 9 || z === 10) && Math.abs(t) < 0.05 ? 2 : 0;
        if ((z === 7 || z === 8 || z === 14 || z === 15) && Math.abs(t) < 0.04) return 2;
        return 0;
      }
      function color(a, b, z, face, m, top) { var s = alongA ? a : b, hx = Math.floor(s * 16); return sh(IA.RAMP.wood, top ? 'T' : face, (m === 1 ? -0.3 : m === 3 ? 0.6 : 0.2) + (h2(hx, z) - 0.5) * 0.5, hx, z); }
      var pad = st != null ? 0.4 : 0.15;
      return IA.vox(alongA ? { a0: -0.1, a1: len + 0.1, b0: -pad, b1: pad, zmax: 19, solid: solid, color: color, outline: OUT }
                           : { a0: -pad, a1: pad, b0: -0.1, b1: len + 0.1, zmax: 19, solid: solid, color: color, outline: OUT });
    });
  };
  // a low five-bar field gate between two posts, spanning b (the track runs along a... or along b with alongB)
  OA.fieldGate = function (alongB) {
    ia(); return once('fgate' + !!alongB, function () {
      function solid(a, b, z) {
        var s = alongB ? a : b, t = alongB ? b : a;
        if (z < 0) return 0;
        if (Math.abs(Math.abs(s) - 0.62) < 0.07 && Math.abs(t) < 0.07 && z < 24) return 1;
        if (Math.abs(s) < 0.58 && Math.abs(t) < 0.035) { if (z % 4 === 2 && z > 4 && z < 22) return 2; if (Math.abs(s - (z - 5) / 17 * 1.1 + 0.55) < 0.05 && z > 5 && z < 21) return 2; if (Math.abs(s) > 0.52 && z > 4 && z < 22) return 2; }
        return 0;
      }
      function color(a, b, z, face, m, top) { var hx = Math.floor((alongB ? a : b) * 16); return sh(IA.RAMP.wood, top ? 'T' : face, (m === 1 ? -0.4 : 0.5) + (h2(hx, z) - 0.5) * 0.4, hx, z); }
      return IA.vox({ a0: -0.75, a1: 0.75, b0: -0.75, b1: 0.75, zmax: 25, solid: solid, color: color, outline: OUT });
    });
  };
  // Mabel's garden: a raised bed of vegetables (season-aware), along a
  OA.bed = function (season, seed) {
    ia(); return once('bed' + season + seed, function () {
      var r = IA.rng(seed);
      function solid(a, b, z) { if (z < 0) return 0; if (Math.abs(a) < 0.9 && Math.abs(b) < 0.38 && z < 5) return (Math.abs(a) > 0.84 || Math.abs(b) > 0.32) ? 1 : (z < 4 ? 2 : 0); return 0; }
      function color(a, b, z, face, m, top) { var hx = Math.floor(a * 16), hy = Math.floor(b * 16); if (m === 2) return season === 'winter' && top ? (h2(hx, hy) < 0.7 ? 0xe8f0fa : 0x5a4030) : sh(IA.RAMP.wood, 'L', -1.6 + (h2(hx, hy) - 0.5) * 0.8, hx, hy); return sh(IA.RAMP.wood, top ? 'T' : face, 0.2 + (h2(hx, z) - 0.5) * 0.4, hx, z); }
      var o = IA.vox({ a0: -1, a1: 1, b0: -0.5, b1: 0.5, zmax: 6, solid: solid, color: color, outline: OUT }), g = o.c.getContext('2d');
      if (season !== 'winter') for (var i = 0; i < 8; i++) { var a = -0.7 + (i % 4) * 0.46, b = i < 4 ? -0.12 : 0.14, x = Math.round(o.ax + (a - b) * 16), y = Math.round(o.ay + (a + b) * 8 - 5);
        if (seed % 2) { WA.orb(g, x, y - 2, 3, 2.4, PAL.leaf); if (season === 'autumn') WA.orb(g, x, y - 1, 2, 1.6, [0xa04a10, 0xd8742a, 0xf09a4a]); }
        else { for (var t = 0; t < 7; t++) P(g, x + ((t * 3) % 3) - 1, y - t, PAL.leaf[3 + (t & 1)]); if (season === 'summer') P(g, x, y - 7, 0xf2c232); } }
      return o;
    });
  };
  OA.sacks = function () {
    ia(); return once('sacks', function () { var o = IA.cnv(36, 26), g = o.g; WA.orb(g, 12, 15, 9, 9, [0xa89a80, 0xc8b898, 0xe0d4b8, 0xf4ecd8]); WA.orb(g, 24, 16, 8, 8, [0xa89a80, 0xc8b898, 0xe0d4b8, 0xf4ecd8]); R(g, 9, 6, 6, 2, 0x8a7a58); R(g, 22, 8, 5, 2, 0x8a7a58); R(g, 9, 14, 5, 4, 0xd9483f); IA.outlinePx(o, OUT); return { c: o.c, ax: 18, ay: 23 }; });
  };
  OA.moon = function () {
    ia(); return once('moon', function () {
      var o = IA.cnv(72, 72), g = o.g;
      WA.orb(g, 36, 36, 33, 33, [0xb05a1a, 0xd87a2a, 0xf09a3a, 0xf8b858, 0xfcd890], { lx: -0.4, ly: -0.5 });
      [[24, 26, 5], [44, 22, 4], [40, 44, 7], [22, 46, 3], [52, 36, 3]].forEach(function (c) { WA.orb(g, c[0], c[1], c[2], c[2] * 0.8, [0xb05a1a, 0xc86a22, 0xd87a2a]); });
      return { c: o.c, ax: 36, ay: 36 };
    });
  };
  OA.seed = function () { ia(); return once('seed', function () { var o = IA.cnv(9, 9), g = o.g; R(g, 4, 4, 1, 4, 0xd8d0c0); for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; P(g, Math.round(4 + Math.cos(a) * 3), Math.round(3 + Math.sin(a) * 3), 0xffffff); } P(g, 4, 3, 0xf0e8d8); return { c: o.c, ax: 4, ay: 4 }; }); };
  OA.petal = function () { ia(); return once('petal', function () { var o = IA.cnv(4, 3); R(o.g, 0, 0, 3, 2, 0xf6c4d6); P(o.g, 1, 0, 0xffffff); return { c: o.c, ax: 2, ay: 1 }; }); };

  // ======================================================================================================
  // CREATURES
  // ======================================================================================================
  function frameSet(W, H, ax, ay, list) {
    var out = {};
    Object.keys(list).forEach(function (k) { out[k] = list[k].map(function (fn) { var o = IA.cnv(W, H); fn(o.g); IA.outlinePx(o, OUT); return { c: o.c, ax: ax, ay: ay }; }); });
    return { frames: out };
  }
  function eye(g, x, y, big) { R(g, x, y, big ? 2 : 1, 2, 0x12101a); P(g, x, y, 0xffffff); }
  // Orchard Dormouse: a round sleepy mouse with a huge fluffy tail. idle = curled asleep (breathing), alt = awake and yawning, walk = hopping
  OA.dormouse = function () {
    ia(); return once('dormouse', function () {
      function curled(g, br) { WA.orb(g, 12, 14 - br, 8, 6 + br, PAL.fur); WA.orb(g, 17, 13, 5, 4, PAL.fur, { bias: 0.4 }); WA.orb(g, 8, 10 - br, 3, 3, PAL.fur); R(g, 6, 10 - br, 3, 1, 0x3a2a20); P(g, 13, 16, 0x3a2a20); }
      function awake(g, yawn, hop) { var y0 = hop ? -3 : 0; WA.orb(g, 18, 12 + y0, 5, 6, PAL.fur, { bias: 0.4 }); WA.orb(g, 11, 13 + y0, 6, 5, PAL.fur); WA.orb(g, 9, 6 + y0, 2.4, 2.4, PAL.fur, { bias: -0.4 }); WA.orb(g, 14, 6 + y0, 2.4, 2.4, PAL.fur, { bias: -0.4 });
        if (yawn) { R(g, 9, 10 + y0, 2, 1, 0x12101a); R(g, 13, 10 + y0, 2, 1, 0x12101a); WA.orb(g, 11.5, 14 + y0, 1.6, 1.6, [0x5a2028, 0x7a3a3a, 0x9a4e4e]); } else { eye(g, 9, 10 + y0, true); eye(g, 13, 10 + y0, true); P(g, 11, 13 + y0, 0xd27a7a); }
        R(g, 8, 17, 3, 2, PAL.fur[1]); R(g, 13, 17, 3, 2, PAL.fur[1]); }
      return frameSet(26, 20, 13, 18, {
        idle: [function (g) { curled(g, 0); }, function (g) { curled(g, 1); }],
        alt: [function (g) { awake(g, true); }, function (g) { awake(g, false); }],
        walk: [function (g) { awake(g, false, true); }, function (g) { awake(g, false, false); }]
      });
    });
  };
  // Scrumping Crow: a glossy black crow; idle (two), peck, alt = holding a polished apple
  OA.crow = function () {
    ia(); return once('crow', function () {
      function bird(g, peck, apple, look) {
        var hy = peck ? 13 : 8;
        WA.orb(g, 13, 15, 8, 6, PAL.crow); R(g, 3, 13, 6, 3, PAL.crow[1]); R(g, 1, 14, 3, 2, PAL.crow[1]);   // body, tail
        WA.orb(g, 20, hy, 4.5, 4, PAL.crow); R(g, 24, hy, 4, 2, 0x3a3428); P(g, 27, hy + 1, 0x5a5040); eye(g, 20 + (look ? 1 : 0), hy - 1, true);
        R(g, 11, 20, 1, 4, 0x3a3428); R(g, 15, 20, 1, 4, 0x3a3428); R(g, 10, 23, 3, 1, 0x3a3428); R(g, 14, 23, 3, 1, 0x3a3428);
        for (var i = 0; i < 4; i++) P(g, 9 + i * 2, 13, PAL.crow[4]);
        if (apple) { WA.orb(g, 28, hy + 3, 3, 3, PAL.apple); P(g, 27, hy + 1, 0xffffff); P(g, 28, hy + 1, 0xffffff); P(g, 28, hy - 1, 0x45281a); }
      }
      return frameSet(34, 26, 14, 24, {
        idle: [function (g) { bird(g, false, false, 0); }, function (g) { bird(g, false, false, 1); }],
        walk: [function (g) { bird(g, true, false, 0); }, function (g) { bird(g, false, false, 0); }],
        alt: [function (g) { bird(g, false, true, 0); }]
      });
    });
  };
  // Hill Hare: long ears, long legs; idle = sitting, walk = a four-frame bound
  OA.hare = function () {
    ia(); return once('hare', function () {
      function sit(g, ear) { WA.orb(g, 16, 18, 8, 7, PAL.hare); WA.orb(g, 24, 11, 4.5, 4, PAL.hare); R(g, 21, 1 + ear, 2, 8, PAL.hare[2]); R(g, 25, 2, 2, 8, PAL.hare[2]); P(g, 21, 1 + ear, 0x2a2018); P(g, 25, 2, 0x2a2018); eye(g, 25, 10, true); P(g, 28, 12, 0xd27a7a); WA.orb(g, 8, 17, 2.4, 2.4, [0xccc0a8, 0xe8e0d0, 0xffffff]); R(g, 14, 24, 8, 2, PAL.hare[1]); }
      function run(g, f) { var st = [[0, 4, -6, 6], [-3, 2, -3, 3], [0, -1, 2, -2], [3, 0, 6, -5]][f];
        WA.orb(g, 16, 15 + (f === 1 ? -2 : 0), 10, 5, PAL.hare); WA.orb(g, 27, 11 + (f === 1 ? -2 : 0), 4, 3.6, PAL.hare); R(g, 24, 3, 2, 7, PAL.hare[2]); R(g, 27, 4, 2, 6, PAL.hare[2]); eye(g, 28, 10, true);
        R(g, 22 + st[0], 18, 2, 6 + st[1], PAL.hare[1]); R(g, 9 + st[2], 18, 3, 6 + st[3] * 0.4, PAL.hare[1]); WA.orb(g, 6, 13, 2.2, 2.2, [0xccc0a8, 0xe8e0d0, 0xffffff]); }
      return frameSet(36, 28, 17, 26, {
        idle: [function (g) { sit(g, 0); }, function (g) { sit(g, 2); }],
        walk: [function (g) { run(g, 0); }, function (g) { run(g, 1); }, function (g) { run(g, 2); }, function (g) { run(g, 3); }]
      });
    });
  };
  // v28.1: an apple cart, heaped with apples, standing where the field gates were (the way between the Quay and the hill).
  // The cart runs along b (shafts towards +b); alongA turns it to run along a. snow = a white dusting on top (winter).
  OA.appleCart = function (alongA, snow) {
    ia(); return once('cart' + !!alongA + !!snow, function () {
      function heap(a, b) { var k = 1 - (a * a) / 0.19 - (b * b) / 0.34; return k <= 0 ? -1 : 20 + 10 * Math.sqrt(k); }
      function wheelR(b, z) { return Math.hypot((b + 0.05) * 16, z - 9); }
      function solid(a0, b0, z) {
        var a = alongA ? b0 : a0, b = alongA ? a0 : b0;
        if (z < 0) return 0;
        if (Math.abs(Math.abs(a) - 0.5) < 0.05 && wheelR(b, z) < 9) return 5;                            // wheels
        if (Math.abs(a) < 0.48 && Math.abs(b) < 0.62) {
          if (z >= 10 && z < 12) return 1;                                                                // floor
          if (z >= 12 && z < 20 && (Math.abs(a) > 0.42 || Math.abs(b) > 0.56)) return 2;                  // sides
          var hz = heap(a, b); if (z >= 12 && z < hz) return 3;                                           // the heap
        }
        if (z >= 9 && z < 11 && b > 0.6 && b < 1.5 && Math.abs(Math.abs(a) - 0.22) < 0.05) return 1;     // shafts
        if (z < 10 && Math.abs(b + 0.5) < 0.05 && Math.abs(a) < 0.08) return 1;                           // a prop leg at the back
        return 0;
      }
      function color(a0, b0, z, face, m, top) {
        var a = alongA ? b0 : a0, b = alongA ? a0 : b0, hx = Math.floor((a0 - b0) * 16), hy = Math.floor((a0 + b0) * 8 - z);
        if (m === 3) return snow && top ? 0xdfe8f2 : 0x7a1a1c;                                           // shade between the apples
        if (m === 5) { var r = wheelR(b, z), ang = Math.atan2(z - 9, (b + 0.05) * 16); if (r > 7.2) return sh(IA.RAMP.wood, face, 0.5, hx, hy); if (r < 2) return sh(IA.RAMP.iron, face, 0.5, hx, hy); return Math.abs(Math.sin(ang * 3)) < 0.22 ? sh(IA.RAMP.wood, face, 0.1, hx, hy) : sh(IA.RAMP.wood, face, -1.4, hx, hy); }
        if (m === 2 && face !== 'T' && z === 15) return 0x45281a;
        return sh(IA.RAMP.wood, top ? 'T' : face, (m === 1 ? -0.2 : 0.3) + (z % 3 === 0 ? -0.5 : 0) + (h2(hx, z) - 0.5) * 0.4, hx, hy);
      }
      var o = IA.vox(alongA ? { a0: -0.7, a1: 1.6, b0: -0.75, b1: 0.75, zmax: 34, solid: solid, color: color, outline: OUT }
                            : { a0: -0.75, a1: 0.75, b0: -0.7, b1: 1.6, zmax: 34, solid: solid, color: color, outline: OUT });
      var g = o.c.getContext('2d'), r2 = IA.rng(31), list = [], a, b;
      for (a = -0.38; a <= 0.38; a += 0.11) for (b = -0.52; b <= 0.52; b += 0.11) { var hz = heap(a, b); if (hz < 0) continue; var aa = alongA ? b : a, bb = alongA ? a : b; list.push([o.ax + (aa - bb) * 16 + (r2() - 0.5), o.ay + (aa + bb) * 8 - hz + 1, aa + bb]); }
      list.sort(function (p, q) { return p[2] - q[2]; });
      list.forEach(function (p, k) {
        var green = r2() < 0.14, ramp = green ? [0x4a6a1a, 0x78a02a, 0xa8cc48, 0xd4ec7a] : [0x6a1418, 0xa82a26, 0xd84a3a, 0xf47a5a];
        WA.orb(g, p[0], p[1], 2.1, 1.9, ramp); if (r2() < 0.3) P(g, Math.round(p[0]), Math.round(p[1]) - 2, 0x45281a);
        if (snow && r2() < 0.6) { P(g, Math.round(p[0]), Math.round(p[1]) - 2, 0xf4f8ff); P(g, Math.round(p[0]) - 1, Math.round(p[1]) - 2, 0xe8f0fa); }
      });
      // a chalk slate hung on the side: an apple and an arrow
      var sx = o.ax + (alongA ? 6 : -10), sy = o.ay - 15;
      R(g, sx - 6, sy - 4, 12, 7, 0x2a2a30); R(g, sx - 5, sy - 3, 10, 5, 0x3a4040); P(g, sx - 3, sy - 1, 0xd84a3a); P(g, sx - 3, sy, 0xd84a3a); R(g, sx - 1, sy, 4, 1, 0xf4f0e8); P(g, sx + 2, sy - 1, 0xf4f0e8); P(g, sx + 2, sy + 1, 0xf4f0e8);
      o.top = { x: 0, y: -34 };
      return o;
    });
  };
})();
