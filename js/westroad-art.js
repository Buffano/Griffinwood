/* Griffinwood Village - js/westroad-art.js  (v30)  Art for Thistledown Way (js/westroad.js), the first stretch of the road to Velmarrow
 * Plain browser script; attaches GW.WestRoadArt. Needs js/island-art.js (GW.IslandArt) and js/wood-art.js (GW.WoodArt).
 * Painted at half resolution and shown at scale 2. Every function returns { c, ax, ay } (anchor = the ground point under the thing).
 * Woodwork uses the voxel caster (IA.vox) like the Quay and the Orchard. All art is original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var WR = (GW.WestRoadArt = GW.WestRoadArt || {});
  var IA = null, WA = null;
  function ia() { if (!IA) { IA = GW.IslandArt; WA = GW.WoodArt; } return IA; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function P(g, x, y, c) { IA.P(g, Math.round(x), Math.round(y), c); }
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function h2(a, b) { return IA.h2(a, b); }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  var OUT = 0x1e1a2c;
  var CACHE = {};
  function once(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away
  function disc(g, cx, cy, rx, ry, c) { for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }

  var PAL = WR.PAL = {
    gorse: [0x1c3a20, 0x2a5228, 0x3c6c30, 0x58883c, 0x7aa44a],
    bloom: [0xa87a10, 0xd8a820, 0xf0cc30, 0xffe468],
    bracken: [0x5a2e12, 0x8a4a1a, 0xb46a2a, 0xd8904a],
    log: [0x3e2616, 0x5e3a20, 0x7e5430, 0xa0703e, 0xc49058],
    pony: [0x3a2416, 0x5e3c22, 0x86603a, 0xa88052, 0xccaa7a],
    fox: [0x5a2410, 0x8a3a14, 0xc05a20, 0xe8843a, 0xfff0e0],
    shell: [0x2a2a18, 0x4a4a24, 0x6a6a32, 0x8a8a44],
    sparrow: [0x3a2a1c, 0x6a4a2c, 0x9a7048, 0xd8c8a8]
  };

  // ------------------------------------------------------------------ gorse: a low spiky bush, gold-flowered in spring
  WR.gorse = function (seed, bloom) {
    ia(); return once('gorse' + seed + (bloom ? 'b' : ''), function () {
      var r = IA.rng(seed * 13 + 5), W = 40, H = 28, o = IA.cnv(W, H), g = o.g, i;
      var blobs = [[20, 18, 13, 8], [12, 20, 8, 6], [28, 20, 9, 6], [20, 12, 9, 6]];
      blobs.forEach(function (b) { WA.orb(g, b[0], b[1], b[2], b[3], PAL.gorse); });
      for (i = 0; i < 120; i++) { var b = blobs[(r() * blobs.length) | 0], a = r() * 6.283, d = Math.sqrt(r()), x = b[0] + Math.cos(a) * b[2] * d, y = b[1] + Math.sin(a) * b[3] * d; P(g, x, y, Math.sin(a) < 0 ? PAL.gorse[4] : PAL.gorse[1]); }
      if (bloom) for (i = 0; i < 46; i++) { var bb = blobs[(r() * blobs.length) | 0], aa = r() * 6.283, dd = Math.sqrt(r()) * 0.9, xx = bb[0] + Math.cos(aa) * bb[2] * dd, yy = bb[1] + Math.sin(aa) * bb[3] * dd; P(g, xx, yy, PAL.bloom[2 + ((r() * 2) | 0)]); if (r() < 0.4) P(g, xx + 1, yy, PAL.bloom[1]); }
      IA.outlinePx(o, 0x0f2219);
      return { c: o.c, ax: 20, ay: 25 };
    });
  };
  // bracken: a tuft of curled fronds (autumn gold)
  WR.bracken = function (seed) {
    ia(); return once('bracken' + seed, function () {
      var r = IA.rng(seed * 7 + 1), o = IA.cnv(34, 26), g = o.g, i, k;
      for (i = 0; i < 7; i++) { var ang = -Math.PI / 2 + (i - 3) * 0.35 + (r() - 0.5) * 0.2, len = 10 + r() * 8; for (k = 0; k < len; k++) { var x = 17 + Math.cos(ang) * k, y = 24 + Math.sin(ang) * k + (k * k) * 0.02; P(g, x, y, PAL.bracken[1]); if (k % 2 === 0) { P(g, x - 2, y + 1, PAL.bracken[2]); P(g, x + 2, y + 1, PAL.bracken[3]); } } }
      IA.outlinePx(o, 0x2a160a);
      return { c: o.c, ax: 17, ay: 24 };
    });
  };

  // ------------------------------------------------------------------ palisade: a row of pointed logs. Along a (gx) or b (gy), with an optional gap
  WR.palisade = function (len, alongA, gap) {
    ia(); return once('pal' + len + !!alongA + (gap ? gap.join('_') : ''), function () {
      var R0 = 0.17, H0 = 40;
      function solid(a0, b0, z) {
        var u = alongA ? a0 : b0, v = alongA ? b0 : a0;
        if (z < 0 || u < 0 || u > len) return 0;
        if (gap && u > gap[0] && u < gap[1]) return 0;
        var k = Math.floor(u / (2 * R0)), cu = (k + 0.5) * 2 * R0, du = u - cu, d = Math.hypot(du, v);
        var top = H0 - (h2(k, 3) * 5 | 0);
        if (d < R0 && z < top) return 1;
        if (d < R0 * (1 - (z - top) / 6) && z >= top && z < top + 6) return 1;                       // pointed tops
        if (Math.abs(v + 0.12) < 0.05 && (z === 12 || z === 13 || z === 28 || z === 29)) return 2;    // cross rails on the inside
        return 0;
      }
      function color(a0, b0, z, face, m, top) {
        var u = alongA ? a0 : b0, k = Math.floor(u / (2 * R0)), hx = Math.floor((a0 - b0) * 16), hy = Math.floor((a0 + b0) * 8 - z);
        if (m === 2) return sh(IA.RAMP.wood, face, -0.6, hx, hy);
        return sh(PAL.log, top ? 'T' : face, (h2(k, 7) - 0.5) * 1.2 + (z % 9 === 0 ? -0.6 : 0), hx, hy);
      }
      return IA.vox(alongA ? { a0: -0.05, a1: len + 0.05, b0: -0.25, b1: 0.2, zmax: 48, solid: solid, color: color, outline: OUT }
                           : { a0: -0.25, a1: 0.2, b0: -0.05, b1: len + 0.05, zmax: 48, solid: solid, color: color, outline: OUT });
    });
  };
  // ------------------------------------------------------------------ the guardhouse: a log cabin, plank roof, a door on the +b (south) face, a chimney
  WR.cabin = function () {
    ia(); return once('cabin', function () {
      var A1 = 2.2, B1 = 1.6, WALL = 30, RIDGE = 50;
      function roofZ(a, b) { return WALL + (RIDGE - WALL) * (1 - Math.abs(b - B1 / 2) / (B1 / 2 + 0.2)); }
      function solid(a, b, z) {
        if (z < 0) return 0;
        var inA = a > 0 && a < A1, inB = b > 0 && b < B1;
        if (a > 1.65 && a < 1.9 && b > 0.35 && b < 0.6 && z < RIDGE + 8) return 4;                       // chimney
        if (a > -0.12 && a < A1 + 0.12 && b > -0.2 && b < B1 + 0.2 && z >= WALL && z < roofZ(a, b) + 2 && z >= roofZ(a, b) - 1) return 3;   // roof
        if (inA && inB && z < WALL) {
          if (b > B1 - 0.12 && Math.abs(a - 1.1) < 0.26 && z < 22) return 5;                              // door
          if (b > B1 - 0.12 && Math.abs(a - 0.45) < 0.16 && z > 12 && z < 21) return 6;                    // window
          if (a > A1 - 0.12 && Math.abs(b - 0.8) < 0.18 && z > 12 && z < 21) return 6;
          return (a < 0.12 || a > A1 - 0.12 || b < 0.12 || b > B1 - 0.12) ? 1 : 0;
        }
        if (inA && inB && z >= WALL && z < roofZ(a, b) && (a < 0.08 || a > A1 - 0.08)) return 1;           // gable ends
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(IA.RAMP.wood, top ? 'T' : face, ((Math.floor((a + 0.12) * 6) % 2) ? -0.3 : 0.2) - 0.4, hx, hy);
        if (m === 4) return sh(IA.RAMP.stone, top ? 'T' : face, (z % 4 === 0 ? -0.6 : 0), hx, hy);
        if (m === 5) return Math.abs(a - 1.1) < 0.03 ? 0x2a1810 : (z === 10 && Math.abs(a - 1.25) < 0.05 ? 0xc8902a : sh(IA.RAMP.wood, face, -0.3 + ((Math.floor(a * 20) % 2) ? -0.3 : 0), hx, hy));
        if (m === 6) return [z > 16 ? 0xffd890 : 0xe8a850, 0xffc070];
        return sh(PAL.log, top ? 'T' : face, (z % 5 === 0 ? -0.9 : z % 5 === 4 ? 0.4 : 0) + (h2(hx, z) - 0.5) * 0.5, hx, hy);
      }
      var o = IA.vox({ a0: -0.2, a1: A1 + 0.2, b0: -0.25, b1: B1 + 0.25, zmax: RIDGE + 10, solid: solid, color: color, outline: OUT });
      o.door = { a: 1.1, b: B1 };
      return o;
    });
  };
  // ------------------------------------------------------------------ the watchtower: four posts, a railed platform, a small pointed roof, a ladder
  WR.tower = function () {
    ia(); return once('tower', function () {
      var S0 = 1.0, PZ = 64, RZ = 104;
      function solid(a, b, z) {
        if (z < 0) return 0;
        var post = (Math.abs(a - 0.08) < 0.07 || Math.abs(a - S0 + 0.08) < 0.07) && (Math.abs(b - 0.08) < 0.07 || Math.abs(b - S0 + 0.08) < 0.07);
        if (post && z < RZ + 2) return 1;
        if (a > -0.06 && a < S0 + 0.06 && b > -0.06 && b < S0 + 0.06 && z >= PZ && z < PZ + 3) return 2;               // platform
        var edge = a < 0.04 || a > S0 - 0.04 || b < 0.04 || b > S0 - 0.04;
        if (edge && a > -0.02 && a < S0 + 0.02 && b > -0.02 && b < S0 + 0.02 && z >= PZ + 3 && z < PZ + 11 && (z >= PZ + 9 || Math.floor((a + b) * 9) % 2 === 0)) return 2;   // railing
        if (z >= RZ && z < RZ + 18) { var k = (z - RZ) / 18, m = (S0 / 2 + 0.18) * (1 - k); if (Math.abs(a - S0 / 2) < m && Math.abs(b - S0 / 2) < m) return 3; }   // roof
        if (Math.abs(a - S0 / 2) < 0.03 && Math.abs(b - S0 / 2) < 0.03 && z >= RZ + 18 && z < RZ + 28) return 4;          // flagpole
        if (z >= RZ + 22 && z < RZ + 28 && a > S0 / 2 && a < S0 / 2 + 0.4 && Math.abs(b - S0 / 2) < 0.02) return 5;        // flag
        if (b > S0 - 0.02 && b < S0 + 0.08 && Math.abs(a - 0.5) < 0.18 && z < PZ && (Math.abs(a - 0.36) < 0.03 || Math.abs(a - 0.64) < 0.03 || z % 6 === 0)) return 6;   // ladder
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(IA.RAMP.red, top ? 'T' : face, (z % 3 === 0 ? -0.5 : 0), hx, hy);
        if (m === 4) return 0x2a2a30;
        if (m === 5) return z % 3 === 0 ? 0xf0cc30 : 0x2f6a4a;
        if (m === 6) return sh(IA.RAMP.wood, face, 0.5, hx, hy);
        return sh(PAL.log, top ? 'T' : face, (m === 2 ? 0.3 : 0) + (z % 7 === 0 ? -0.6 : 0), hx, hy);
      }
      var o = IA.vox({ a0: -0.1, a1: S0 + 0.5, b0: -0.1, b1: S0 + 0.12, zmax: RZ + 30, solid: solid, color: color, outline: OUT });
      o.deck = { a: S0 / 2, b: S0 / 2, z: PZ + 3 };
      return o;
    });
  };
  // ------------------------------------------------------------------ the plank bridge over the creek (along a), with low rails
  WR.bridge = function () {
    ia(); return once('bridge', function () {
      var L0 = 1.9, Wd = 0.9;
      function deckZ(a) { return 6 + Math.round(3 * Math.sin(clamp(a / L0, 0, 1) * Math.PI)); }
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > L0 || b < 0 || b > Wd) return 0;
        var dz = deckZ(a);
        if (z >= dz - 2 && z < dz) return 1;
        var rail = b < 0.06 || b > Wd - 0.06;
        if (rail && z >= dz && z < dz + 10 && (z >= dz + 8 || Math.abs((a * 4) % 1 - 0.5) < 0.12)) return 2;
        if (rail && z < dz && (a < 0.1 || a > L0 - 0.1)) return 2;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1 && top) return sh(IA.RAMP.wood, 'T', (Math.floor(a * 12) % 2 ? -0.4 : 0.2) + (h2(Math.floor(a * 12), 1) - 0.5) * 0.6, hx, hy);
        return sh(IA.RAMP.wood, top ? 'T' : face, m === 2 ? 0.2 : -0.4, hx, hy);
      }
      return IA.vox({ a0: -0.05, a1: L0 + 0.05, b0: -0.05, b1: Wd + 0.05, zmax: 22, solid: solid, color: color, outline: OUT });
    });
  };
  // ------------------------------------------------------------------ small props, hand-painted
  WR.milestone = function () {
    ia(); return once('mile', function () {
      var o = IA.cnv(20, 30), g = o.g;
      R(g, 4, 6, 12, 22, 0x8a8478); R(g, 5, 6, 5, 22, 0xb0aa9c); R(g, 14, 6, 2, 22, 0x6a6458); disc(g, 10, 6, 6, 4, 0xa8a294); disc(g, 9, 5, 3, 2, 0xc8c2b4);
      R(g, 6, 11, 8, 1, 0x3a3630); R(g, 6, 14, 6, 1, 0x3a3630); R(g, 6, 18, 8, 1, 0x3a3630); R(g, 7, 21, 4, 1, 0x3a3630);
      for (var i = 0; i < 10; i++) P(g, 4 + (h2(i, 2) * 12 | 0), 20 + (h2(i, 5) * 8 | 0), 0x5a8a44);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 28 };
    });
  };
  WR.signpost = function (flip) {
    ia(); return once('sign' + !!flip, function () {
      var o = IA.cnv(44, 48), g = o.g, s = flip ? -1 : 1;
      R(g, 21, 8, 3, 38, 0x6b4126); R(g, 21, 8, 1, 38, 0x8f5d36);
      function arrow(y, dir, col, len) { var x0 = dir > 0 ? 24 : 21 - len; R(g, x0, y, len, 6, col); for (var k = 0; k < 4; k++) R(g, dir > 0 ? x0 + len + k : x0 - 1 - k, y + k / 1.2, 1, 6 - k * 1.5, col); R(g, x0 + 2, y + 2, len - 4, 1, 0x2a1810); }
      arrow(10, -s, 0xd8b070, 16); arrow(19, s, 0xc8a060, 14);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 22, ay: 46 };
    });
  };
  WR.barrier = function () {
    ia(); return once('barrier', function () {
      var o = IA.cnv(70, 46), g = o.g, i;
      [[8, 0], [60, 0]].forEach(function (t) { R(g, t[0] - 4, 30, 2, 14, 0x6b4126); R(g, t[0] + 2, 30, 2, 14, 0x6b4126); R(g, t[0] - 5, 28, 10, 3, 0x8f5d36); });
      for (i = 0; i < 60; i++) R(g, 5 + i, 24 + Math.round(i * 0.05), 1, 4, Math.floor(i / 8) % 2 ? 0xd8483f : 0xf4f0e8);
      R(g, 22, 4, 28, 16, 0x3a2a1c); R(g, 23, 5, 26, 14, 0xe8d8b0); R(g, 25, 7, 22, 1, 0x8a2a22); R(g, 25, 10, 18, 1, 0x3a2a1c); R(g, 25, 13, 20, 1, 0x3a2a1c); R(g, 25, 16, 12, 1, 0x3a2a1c);
      R(g, 35, 20, 2, 5, 0x6b4126);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 34, ay: 44 };
    });
  };
  // v31: the barrier, lifted (the pole swung up on its left post), with a new sign: ROAD OPEN
  WR.barrierUp = function () {
    ia(); return once('barrierUp', function () {
      var o = IA.cnv(70, 66), g = o.g, i;
      [[8, 0], [60, 0]].forEach(function (t) { R(g, t[0] - 4, 50, 2, 14, 0x6b4126); R(g, t[0] + 2, 50, 2, 14, 0x6b4126); R(g, t[0] - 5, 48, 10, 3, 0x8f5d36); });
      for (i = 0; i < 46; i++) R(g, 7 + Math.round(i * 0.12), 46 - i, 4, 1, Math.floor(i / 7) % 2 ? 0xd8483f : 0xf4f0e8);       // the pole, standing up
      R(g, 4, 44, 8, 4, 0x3a3a40);                                                                                          // the counterweight
      R(g, 24, 24, 30, 16, 0x3a2a1c); R(g, 25, 25, 28, 14, 0xe8d8b0); R(g, 27, 27, 24, 1, 0x2f6a4a); R(g, 27, 30, 18, 1, 0x3a2a1c); R(g, 27, 33, 22, 1, 0x3a2a1c); R(g, 27, 36, 12, 1, 0x3a2a1c);
      R(g, 38, 40, 2, 24, 0x6b4126);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 34, ay: 64 };
    });
  };
  WR.notice = function () {
    ia(); return once('notice', function () {
      var o = IA.cnv(32, 40), g = o.g;
      R(g, 5, 14, 3, 25, 0x6b4126); R(g, 24, 14, 3, 25, 0x6b4126); R(g, 2, 4, 28, 18, 0x7e5430); R(g, 3, 5, 26, 16, 0xa0703e);
      [[5, 7, 8, 10, 0xf4ead0], [15, 6, 10, 7, 0xe8dcc0], [15, 14, 7, 6, 0xf0e4c8], [6, 15, 6, 5, 0xd8e8f0]].forEach(function (p) { R(g, p[0], p[1], p[2], p[3], p[4]); R(g, p[0] + 1, p[1] + 2, p[2] - 2, 1, 0x6a5a4a); P(g, p[0] + p[2] / 2, p[1], 0xc8403a); });
      R(g, 1, 3, 30, 2, 0x5e3a20);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 16, ay: 39 };
    });
  };
  WR.campfire = function (f) {
    ia(); return once('fire' + f, function () {
      var o = IA.cnv(30, 30), g = o.g, i;
      for (i = 0; i < 9; i++) { var a = i / 9 * 6.283; disc(g, 15 + Math.round(Math.cos(a) * 10), 24 + Math.round(Math.sin(a) * 4), 2, 1, i % 2 ? 0x8a8478 : 0x6a6458); }
      R(g, 8, 22, 14, 3, 0x5e3a20); R(g, 11, 20, 8, 3, 0x7e5430);
      if (f > 0) {
        var hgt = [0, 12, 15, 11][f];
        for (i = 0; i < hgt; i++) { var w = Math.round((hgt - i) / hgt * 5) + 1, wob = Math.round(Math.sin(i * 0.9 + f) * 1.2); R(g, 15 - w + wob, 21 - i, w * 2, 1, i < hgt * 0.35 ? 0xe8702a : i < hgt * 0.7 ? 0xf0a83a : 0xffe08a); }
      } else { P(g, 13, 21, 0xe8702a); P(g, 16, 22, 0xc84a1a); P(g, 18, 21, 0xe8702a); }
      return { c: o.c, ax: 15, ay: 25 };
    });
  };
  WR.logBench = function () {
    ia(); return once('logbench', function () {
      var o = IA.cnv(40, 18), g = o.g, i;
      for (i = 0; i < 32; i++) { R(g, 4 + i, 6 + Math.round(i * 0.25), 1, 7, i % 5 === 0 ? 0x5e3a20 : 0x7e5430); P(g, 4 + i, 6 + Math.round(i * 0.25), 0xa0703e); }
      disc(g, 4, 9, 2, 3, 0xc49058); P(g, 4, 9, 0x7e5430);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 15 };
    });
  };
  WR.trough = function () {
    ia(); return once('trough', function () {
      var o = IA.cnv(36, 18), g = o.g;
      R(g, 4, 6, 28, 9, 0x5e3a20); R(g, 5, 6, 26, 3, 0x6a9ab8); R(g, 5, 6, 26, 1, 0xa8d4e8); R(g, 6, 14, 3, 3, 0x3e2616); R(g, 27, 14, 3, 3, 0x3e2616);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 18, ay: 16 };
    });
  };
  WR.rail = function () {
    ia(); return once('rail', function () {
      var o = IA.cnv(44, 24), g = o.g;
      R(g, 4, 6, 3, 16, 0x5e3a20); R(g, 37, 6, 3, 16, 0x5e3a20); R(g, 2, 6, 40, 3, 0x7e5430); R(g, 2, 6, 40, 1, 0xa0703e);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 22, ay: 22 };
    });
  };
  // Wendell Pell's lunchbox, by stage: 0 a whole pie, 1 half a pie, 2 a crumb with a label
  WR.lunchbox = function (stage) {
    ia(); return once('lunch' + stage, function () {
      var o = IA.cnv(20, 16), g = o.g;
      R(g, 2, 7, 16, 8, 0x5a6a7a); R(g, 2, 7, 16, 2, 0x8a9aaa); R(g, 2, 3, 16, 3, 0x6a7a8a); R(g, 9, 2, 2, 2, 0x2a2a30);
      if (stage === 0) { disc(g, 10, 9, 5, 2, 0xc88a3a); R(g, 7, 8, 6, 1, 0xe8b870); }
      else if (stage === 1) { disc(g, 8, 9, 3, 2, 0xc88a3a); R(g, 10, 8, 1, 3, 0xe8c890); }
      else { P(g, 10, 9, 0xc88a3a); R(g, 12, 8, 4, 3, 0xf4f0e8); P(g, 13, 9, 0x3a2a1c); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 15 };
    });
  };
  // Pim Everything's backpack: three times his size, with pots, a ladder, a birdcage, a rowing boat, and a smaller backpack
  WR.backpack = function () {
    ia(); return once('backpack', function () {
      var o = IA.cnv(46, 62), g = o.g, i;
      R(g, 12, 24, 24, 32, 0x6a4a2a); R(g, 13, 25, 22, 30, 0x8a6438); R(g, 13, 38, 22, 2, 0x5a3a20); R(g, 22, 42, 6, 6, 0x5a3a20); R(g, 23, 43, 4, 1, 0xc8902a);   // the pack
      for (i = 0; i < 6; i++) R(g, 8, 6 + i * 8, 32, 1, 0xa0703e); R(g, 8, 4, 2, 48, 0xa0703e); R(g, 38, 4, 2, 48, 0xa0703e);                                        // the ladder, strapped across
      R(g, 4, 10, 40, 6, 0x3a6a8a); R(g, 5, 9, 38, 2, 0x5a8aaa); R(g, 2, 12, 3, 2, 0x3a6a8a); R(g, 43, 12, 3, 2, 0x3a6a8a);                                         // the rowing boat on top
      disc(g, 10, 30, 5, 4, 0x2a2a30); disc(g, 10, 29, 4, 3, 0x4a4a54); R(g, 14, 30, 4, 1, 0x2a2a30);                                                                // a pot
      disc(g, 38, 34, 4, 4, 0xa86a3a); R(g, 35, 34, 7, 1, 0x6a3a1a);                                                                                                 // a pan
      R(g, 30, 18, 10, 12, 0xc8a040); for (i = 31; i < 40; i += 2) R(g, i, 19, 1, 10, 0x8a6a20); disc(g, 35, 17, 5, 2, 0xc8a040); P(g, 34, 25, 0xf0cc30);              // the birdcage (empty: the bird is "on holiday")
      R(g, 18, 48, 12, 10, 0x8a3a3a); R(g, 19, 49, 10, 4, 0xa84a4a);                                                                                                 // the smaller backpack
      R(g, 16, 2, 2, 8, 0x8a8a8a); disc(g, 17, 2, 2, 1, 0xd8483f);                                                                                                   // an umbrella handle
      IA.outlinePx(o, OUT); return { c: o.c, ax: 24, ay: 60 };
    });
  };
  // Tibbs the postal rider on her shaggy pony: a 6-frame trot (diagonal leg pairs, body bob, nodding head, swishing tail,
  // Tibbs rising and sitting in the saddle), facing right (flip for left). v30.1: replaces the old 2-frame shuffle.
  WR.pony = function () {
    ia(); return once('pony6c', function () {
      var N = 6, fr = [];
      function thick(g, x0, y0, x1, y1, c, w) { for (var k = 0; k < w; k++) IA.line(g, Math.round(x0 + k), Math.round(y0), Math.round(x1 + k), Math.round(y1), c); }
      for (var f = 0; f < N; f++) {
        var o = IA.cnv(48, 56), g = o.g, ph = f / N * Math.PI * 2;
        g.translate(0, 6);                                                                                  // room above for Tibbs's cap
        var bob = Math.round(Math.abs(Math.sin(ph)) * 2), BY = 27 - bob;                                 // the body rises between footfalls
        // legs: hip, knee, hoof; a pair moves together (near-front with far-back), the other pair half a cycle later
        function leg(hx, phase, far) {
          var sw = Math.sin(phase), lift = Math.max(0, Math.cos(phase)) * 4, hy = BY + 4;
          var kx = hx + sw * 3, ky = hy + 6 - lift * 0.4, fx = hx + sw * 6, fy = 45 - lift;
          var c1 = far ? PAL.pony[0] : PAL.pony[1], c2 = far ? 0x1a120c : 0x2a1c14;
          thick(g, hx, hy, kx, ky, c1, 3); thick(g, kx, ky, fx, fy - 2, c1, 2); R(g, Math.round(fx), Math.round(fy - 2), 3, 2, c2);
          if (!far && lift < 1) R(g, Math.round(fx) - 1, 46, 5, 1, 0x6a5a40);                              // a little dust where the hoof lands
        }
        leg(14, ph + Math.PI, true); leg(30, ph, true);                                                    // far legs first, darker
        // tail, swishing
        var tw = Math.sin(ph) * 2;
        for (var t = 0; t < 9; t++) R(g, Math.round(8 - t * 0.5 + tw * t / 9), BY - 2 + t, 3, 1, t < 3 ? PAL.pony[1] : PAL.pony[0]);
        // body and belly light
        disc(g, 21, BY, 12, 6, PAL.pony[2]); disc(g, 19, BY - 2, 9, 3, PAL.pony[3]); R(g, 12, BY + 4, 18, 1, PAL.pony[1]);
        // neck and head, nodding against the bob
        var nod = Math.round(Math.sin(ph + 0.8) * 1.2), HX = 37, HY = BY - 11 + nod;
        for (var nk = 0; nk < 8; nk++) R(g, 29 + Math.round(nk * 0.8), BY - 3 - nk + Math.round(nod * nk / 8), 6, 2, PAL.pony[2]);
        disc(g, HX, HY, 5, 3, PAL.pony[2]); R(g, HX + 3, HY, 5, 3, PAL.pony[2]); R(g, HX + 6, HY + 1, 2, 2, PAL.pony[1]); P(g, HX + 1, HY - 1, 0x140c08); P(g, HX + 7, HY + 1, 0x140c08);
        R(g, HX - 2, HY - 5, 2, 3, PAL.pony[1]);                                                             // ear
        // mane, bouncing
        for (var m = 0; m < 7; m++) R(g, 28 + m + (m % 2 ? Math.round(Math.sin(ph) * 1) : 0), BY - 4 - m * 1.3 + nod * m / 7, 2, 4, PAL.pony[0]);
        R(g, HX - 2, HY - 3, 3, 3, PAL.pony[0]);                                                             // forelock
        // near legs, over the body
        leg(16, ph, false); leg(32, ph + Math.PI, false);
        // bridle and reins
        IA.line(g, HX + 4, HY + 1, HX - 1, HY - 1, 0x3a1a10); IA.line(g, HX - 1, HY + 1, 26, BY - 9, 0x5a2a18);
        // saddle cloth
        R(g, 14, BY - 6, 12, 4, 0x8a2a2a); R(g, 14, BY - 6, 12, 1, 0xb04a3a); R(g, 15, BY - 2, 10, 1, 0xf0cc30);
        // v30.2: Tibbs herself is a proper character sprite placed on the saddle by js/westroad.js (she rises a beat after the pony);
        // here only her near leg and boot hang down the pony's side, and the mail bag bounces on its strap
        var rise = Math.round(Math.max(0, Math.sin(ph - 0.6)) * 2);
        R(g, 18, BY - 6 - rise, 3, 8 + rise, 0x2a3a5a); R(g, 18, BY + 1, 4, 2, 0x2a1c14);
        R(g, 11, BY - 9 - rise, 6, 7, 0xc8a060); R(g, 12, BY - 8 - rise, 4, 1, 0x6a4a2a); P(g, 14, BY - 5 - rise, 0xd8483f); IA.line(g, 14, BY - 9 - rise, 19, BY - 14 - rise, 0x6a4a2a);
        g.setTransform(1, 0, 0, 1, 0, 0); IA.outlinePx(o, OUT); fr.push({ c: o.c, ax: 22, ay: 53, seat: [20, 6 + BY - 6 - rise] });   // seat: where her hips go, in canvas pixels
      }
      return { frames: { walk: fr } };
    });
  };
  // Pim's backpack seen from the side (when he walks left or right): the boat along the top, the ladder down the back, a pot swinging
  WR.backpackSide = function () {
    ia(); return once('backpackSide', function () {
      var o = IA.cnv(40, 62), g = o.g, i;
      R(g, 10, 24, 18, 32, 0x6a4a2a); R(g, 11, 25, 16, 30, 0x8a6438); R(g, 11, 38, 16, 2, 0x5a3a20); R(g, 26, 30, 3, 12, 0x5a3a20);    // the pack, side on, with a strap
      for (i = 0; i < 6; i++) R(g, 6, 8 + i * 8, 6, 1, 0xa0703e); R(g, 6, 6, 2, 48, 0xa0703e); R(g, 10, 6, 2, 48, 0xa0703e);           // the ladder, edge on, behind the pack
      R(g, 2, 10, 34, 6, 0x3a6a8a); R(g, 3, 9, 32, 2, 0x5a8aaa); R(g, 34, 8, 3, 4, 0x3a6a8a); R(g, 1, 12, 2, 3, 0x3a6a8a);               // the rowing boat, bow forward
      disc(g, 8, 44, 4, 3, 0x2a2a30); disc(g, 8, 43, 3, 2, 0x4a4a54); R(g, 8, 38, 1, 4, 0x2a2a30);                                          // a pot on a string
      R(g, 22, 16, 8, 9, 0xc8a040); for (i = 23; i < 30; i += 2) R(g, i, 17, 1, 7, 0x8a6a20); disc(g, 26, 15, 4, 2, 0xc8a040);          // the birdcage
      R(g, 14, 50, 10, 8, 0x8a3a3a); R(g, 15, 51, 8, 3, 0xa84a4a);                                                                           // the smaller backpack
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 60 };
    });
  };
  // the Mossback Tortoise: 2 plodding frames, a tiny garden on its shell (with a tiny scarecrow)
  WR.tortoise = function () {
    ia(); return once('tort', function () {
      var fr = [0, 1].map(function (f) {
        var o = IA.cnv(34, 26), g = o.g;
        R(g, 6 + f, 19, 4, 4, 0x6a6a4a); R(g, 22 - f, 19, 4, 4, 0x6a6a4a); R(g, 27, 14, 5, 5, 0x7a7a5a); P(g, 30, 15, 0x1a1a10);
        disc(g, 16, 16, 11, 6, PAL.shell[1]); disc(g, 16, 15, 9, 4, PAL.shell[2]); for (var i = 0; i < 5; i++) P(g, 9 + i * 3, 16 + (i % 2), PAL.shell[0]);
        disc(g, 16, 11, 9, 3, 0x4a8a3a); P(g, 11, 9, 0xf0cc30); P(g, 20, 9, 0xd8483f); P(g, 14, 8, 0xffffff);      // the garden: moss, two flowers
        R(g, 17, 3, 1, 7, 0x6b4126); R(g, 15, 5, 5, 1, 0x6b4126); P(g, 17, 3, 0xd8b070); P(g, 16, 6, 0x8a2a2a);      // the tiny scarecrow
        IA.outlinePx(o, OUT); return { c: o.c, ax: 16, ay: 23 };
      });
      return { frames: { walk: fr } };
    });
  };
  // the Fern Fox: folded (it looks almost exactly like a fern) and unfolded (sitting up, tail curled)
  WR.fox = function () {
    ia(); return once('fox', function () {
      var a = IA.cnv(30, 28), g = a.g;
      disc(g, 14, 19, 10, 6, PAL.fox[2]); disc(g, 9, 13, 5, 5, PAL.fox[3]); R(g, 6, 6, 3, 4, PAL.fox[2]); R(g, 11, 6, 3, 4, PAL.fox[2]); P(g, 7, 12, 0x1a1210); P(g, 11, 12, 0x1a1210); R(g, 8, 15, 3, 2, PAL.fox[4]);
      disc(g, 22, 20, 6, 4, PAL.fox[3]); disc(g, 26, 18, 3, 2, PAL.fox[4]); R(g, 9, 24, 2, 3, 0x2a1a14); R(g, 16, 24, 2, 3, 0x2a1a14);
      IA.outlinePx(a, OUT);
      return { frames: { idle: [{ c: a.c, ax: 14, ay: 26 }] } };
    });
  };
  // the Signpost Sparrow: 2 frames (perched, hopping)
  WR.sparrow = function () {
    ia(); return once('sparrow', function () {
      var fr = [0, 1].map(function (f) {
        var o = IA.cnv(14, 12), g = o.g;
        disc(g, 7, 7 - f, 4, 3, PAL.sparrow[2]); disc(g, 6, 8 - f, 3, 2, PAL.sparrow[3]); disc(g, 10, 5 - f, 2, 2, PAL.sparrow[1]); P(g, 11, 4 - f, 0x1a1210); P(g, 12, 5 - f, 0xd8a040);
        R(g, 2, 6 - f, 3, 2, PAL.sparrow[0]); R(g, 6, 10, 1, 2 - f, 0x6a4a2a); R(g, 8, 10, 1, 2 - f, 0x6a4a2a);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 11 };
      });
      return { frames: { idle: [fr[0]], walk: fr } };
    });
  };
  // ---- v31.1 beasts ----
  // the Gorse Hare: ears like two gorse leaves; bounding (3 frames) and sitting up (1)
  WR.hare = function () {
    ia(); return once('hare', function () {
      function fr(k) {
        var o = IA.cnv(28, 24), g = o.g, up = [0, 4, 2, 0][k], st = [3, -1, 1, 0][k];
        if (k === 3) { disc(g, 14, 16, 5, 6, 0x9a7a52); disc(g, 15, 9, 4, 4, 0xa8885e); R(g, 12, 20, 6, 2, 0x8a6a44); disc(g, 9, 18, 2, 2, 0xf4f0e8); }
        else { disc(g, 13, 16 - up, 8, 4, 0x9a7a52); disc(g, 12, 15 - up, 6, 2, 0xb0906a); disc(g, 21, 13 - up, 4, 3, 0xa8885e); disc(g, 5, 15 - up, 2, 2, 0xf4f0e8);
          R(g, 6 - st, 19 - up, 6, 2, 0x7a5a3a); R(g, 18 + st, 18 - up, 4, 2, 0x7a5a3a); }
        var hx = k === 3 ? 15 : 21, hy = k === 3 ? 9 : 13 - up;
        P(g, hx + 1, hy - 1, 0x1a1210); P(g, hx + 3, hy, 0xd88a8a);
        for (var i = 0; i < 7; i++) { R(g, hx - 2 + Math.round(i * 0.15), hy - 3 - i, 2, 1, 0x58883c); R(g, hx + Math.round(i * 0.35), hy - 3 - i, 2, 1, 0x7aa44a); }   // leaf ears
        P(g, hx - 1, hy - 10, 0xf0cc30);                                                                                                   // a gorse flower caught on one ear
        IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 22 };
      }
      return { frames: { run: [fr(0), fr(1), fr(2)], sit: [fr(3)] } };
    });
  };
  // the Pebble Newt: orange with blue spots, sunning on a creek stone; blinks (2 frames); the stone and a ripple ring
  WR.newt = function () {
    ia(); return once('newt', function () {
      var fr = [0, 1].map(function (f) {
        var o = IA.cnv(26, 14), g = o.g;
        disc(g, 13, 10, 9, 3, 0x7a7a84); disc(g, 12, 9, 7, 2, 0x9a9aa4);
        R(g, 6, 6, 12, 3, 0xe0782a); R(g, 7, 6, 10, 1, 0xf0a050); R(g, 17, 5, 4, 3, 0xe0782a); IA.line(g, 6, 7, 2, 9, 0xe0782a);
        P(g, 9, 7, 0x3a6ab8); P(g, 13, 7, 0x3a6ab8); P(g, 16, 6, 0x3a6ab8);
        R(g, 8, 9, 1, 2, 0xc8602a); R(g, 15, 9, 1, 2, 0xc8602a); P(g, 19, 5, f ? 0xe0782a : 0x1a1210); if (f) R(g, 21, 7, 2, 1, 0xd84a6a);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 12 };
      });
      var r = IA.cnv(26, 12), rg = r.g; for (var i = 0; i < 28; i++) { var a = i / 28 * Math.PI * 2; P(rg, 13 + Math.cos(a) * 10, 6 + Math.sin(a) * 4, 0xd8f0f8); }
      return { frames: { idle: fr }, ripple: { c: r.c, ax: 13, ay: 8 } };
    });
  };
})();
