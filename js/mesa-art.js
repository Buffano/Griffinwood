/* Griffinwood Village - js/mesa-art.js  (v31)  Art for the Rumbleback Mesas (js/mesa.js), the third stretch of the road to Velmarrow
 * Plain browser script; attaches GW.MesaArt. Needs js/island-art.js (GW.IslandArt). Painted at half resolution, shown at scale 2.
 * Every function returns { c, ax, ay } or { frames: { name: [{ c, ax, ay }] } }. Stone and wood use the voxel caster (IA.vox).
 * The Velmarrow skyline is an original silhouette: towers, canal bridges and its own little rain cloud. All art is original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var MA = (GW.MesaArt = GW.MesaArt || {});
  var IA = null;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function P(g, x, y, c) { IA.P(g, Math.round(x), Math.round(y), c); }
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function h2(a, b) { return IA.h2(a, b); }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  var OUT = 0x2a1418;
  var CACHE = {};
  function once(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away
  function disc(g, cx, cy, rx, ry, c) { for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  // the rock strata, top to bottom: rust, cream, brick, sand, deep red, purple
  var STRATA = MA.STRATA = [0xb85a3a, 0xe0b48a, 0xa8462e, 0xd89a64, 0x8a3424, 0x6a3a4a, 0xc0704a, 0x7a2a22];
  var ROCK = MA.ROCK = [0x5a2a22, 0x8a3e2c, 0xb05a3c, 0xd07c52, 0xe8a070];
  MA.strata = function (d) { var b = Math.floor(d / 5 + Math.sin(d * 0.37) * 0.6); return STRATA[((b % STRATA.length) + STRATA.length) % STRATA.length]; };

  // ------------------------------------------------------------------ a butte (decor, beyond the playfield): a flat-topped tower of striped rock
  MA.butte = function (seed, A1, B1, H) {
    ia(); return once('butte' + seed + '_' + A1 + '_' + B1 + '_' + H, function () {
      function edge(a, b) { return 0.12 + h2(Math.floor(a * 6) + seed, Math.floor(b * 6)) * 0.12; }
      function solid(a, b, z) {
        if (z < 0) return 0;
        var shrink = z > H - 6 ? (z - (H - 6)) * 0.03 : 0, wob = Math.sin(z * 0.5 + seed) * 0.04;
        var e = edge(a, b) + shrink + wob;
        return a > e && a < A1 - e && b > e && b < B1 - e && z < H ? 1 : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (top) return h2(hx, hy) < 0.3 ? 0x8a8a4a : sh(ROCK, 'T', 0.4, hx, hy);
        var c = MA.strata(H - z + seed * 3), dk = face === 'L' ? 0.82 : 0.62;
        var r = ((c >> 16) & 255) * dk, gg = ((c >> 8) & 255) * dk, bb = (c & 255) * dk;
        if (h2(hx, z) < 0.08) { r *= 0.85; gg *= 0.85; bb *= 0.85; }
        return ((r | 0) << 16) | ((gg | 0) << 8) | (bb | 0);
      }
      return IA.vox({ a0: 0, a1: A1, b0: 0, b1: B1, zmax: H + 2, solid: solid, color: color, outline: OUT });
    });
  };
  // a rock pillar (playfield): the goat's ledge and the lizard's launch rocks. Returns { c, ax, ay, top } (top = height in art px)
  MA.pillar = function (seed, H) {
    ia(); return once('pillar' + seed + '_' + H, function () {
      var A1 = 0.9, B1 = 0.8;
      function solid(a, b, z) {
        if (z < 0 || z >= H) return 0;
        var cx = A1 / 2, cy = B1 / 2, r = 0.36 - (z > H - 4 ? 0 : z < 6 ? -0.06 : 0.02 * Math.sin(z * 0.6 + seed));
        return Math.hypot(a - cx, (b - cy) * 1.1) < r ? 1 : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (top) return sh(ROCK, 'T', 0.5, hx, hy);
        var c = MA.strata(H - z + seed), dk = face === 'L' ? 0.85 : 0.65;
        return ((((c >> 16) & 255) * dk | 0) << 16) | ((((c >> 8) & 255) * dk | 0) << 8) | ((c & 255) * dk | 0);
      }
      var o = IA.vox({ a0: 0, a1: A1, b0: 0, b1: B1, zmax: H + 2, solid: solid, color: color, outline: OUT });
      o.top = H; o.mid = { a: A1 / 2, b: B1 / 2 };
      return o;
    });
  };
  // ------------------------------------------------------------------ the rope bridge (along a): plank deck that sags in the middle, rope rails, tall end posts
  MA.ropeBridge = function (L0) {
    ia(); return once('ropebridge' + L0, function () {
      var Wd = 0.9;
      function deckZ(a) { return 7 - Math.round(4 * Math.sin(clamp(a / L0, 0, 1) * Math.PI)); }
      function rope(a) { return deckZ(a) + 12 - Math.round(2 * Math.sin(clamp(a / L0, 0, 1) * Math.PI)); }
      function solid(a, b, z) {
        if (a < -0.1 || a > L0 + 0.1 || b < -0.05 || b > Wd + 0.05) return 0;
        var side = b < 0.06 || b > Wd - 0.06, post = (a < 0.1 || a > L0 - 0.1) && side;
        if (post && z < 28) return 3;
        if (z < 0 || a < 0 || a > L0) return 0;
        var dz = deckZ(a);
        if (z >= dz - 2 && z < dz && Math.abs((a * 7) % 1 - 0.5) < 0.42) return 1;       // planks with gaps
        if (side && Math.abs(z - rope(a)) < 1) return 2;                                   // hand ropes
        if (side && z >= dz && z < rope(a) && Math.abs((a * 3) % 1 - 0.5) < 0.04) return 2; // hangers
        if (side && z >= dz - 3 && z < dz - 2) return 2;                                   // the rope under the planks
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return sh([0x5a4a2a, 0x7a6a3a, 0x9a8a52, 0xc8b47a, 0xe0d098], face, 0.2, hx, hy);
        if (m === 3) return sh(IA.RAMP.wood, top ? 'T' : face, -0.2, hx, hy);
        return sh(IA.RAMP.wood, top ? 'T' : face, (Math.floor(a * 7) % 2 ? -0.3 : 0.2) + (h2(Math.floor(a * 7), 2) - 0.5) * 0.5, hx, hy);
      }
      var o = IA.vox({ a0: -0.15, a1: L0 + 0.15, b0: -0.1, b1: Wd + 0.1, zmax: 30, solid: solid, color: color, outline: 0x2a1a10 });
      o.deckZ = deckZ; o.L = L0; o.W = Wd;
      return o;
    });
  };
  // ------------------------------------------------------------------ Kettle Rock: Auntie Sabra's painted caravan (door on the +b face), with steps
  MA.caravan = function () {
    ia(); return once('caravan', function () {
      var A1 = 2.0, B1 = 1.0, WB = 8, WALL = 30, TOP = 44;
      function roofZ(b) { var k = (b - B1 / 2) / (B1 / 2 + 0.1); return WALL + (TOP - WALL) * Math.sqrt(Math.max(0, 1 - k * k)); }
      function solid(a, b, z) {
        if (z < 0) return 0;
        // wheels (on the -b and +b sides), the chassis, the body, the arched roof, a chimney, the steps at the door
        var wa = [0.4, 1.6];
        for (var i = 0; i < 2; i++) if ((b < 0.06 || b > B1 - 0.06) && b > -0.1 && b < B1 + 0.1 && Math.hypot(a - wa[i], (z - 6) / 16) < 0.36) return Math.hypot(a - wa[i], (z - 6) / 16) > 0.28 || Math.abs(a - wa[i]) < 0.03 || Math.abs(z - 6) < 1 ? 4 : 0;
        if (a > 0.1 && a < A1 - 0.1 && b > 0.08 && b < B1 - 0.08 && z >= 6 && z < WB) return 5;
        if (a > 1.6 && a < 1.75 && b > 0.25 && b < 0.4 && z < TOP + 8) return 6;
        if (a > -0.08 && a < A1 + 0.08 && b > -0.1 && b < B1 + 0.1 && z >= WALL && z < roofZ(b) + 1 && z >= roofZ(b) - 1) return 3;
        if (a > 0 && a < A1 && b > 0 && b < B1 && z >= WB && z < WALL) {
          if (b > B1 - 0.1 && Math.abs(a - 1.4) < 0.2 && z < 27) return 7;                                     // the door
          if (b > B1 - 0.1 && Math.abs(a - 0.55) < 0.17 && z > 15 && z < 24) return 8;                           // a round-topped window
          return (a < 0.08 || a > A1 - 0.08 || b < 0.08 || b > B1 - 0.08) ? 1 : 0;
        }
        if (a > 0 && a < A1 && b > 0 && b < B1 && z >= WALL && z < roofZ(b) && (a < 0.07 || a > A1 - 0.07)) return 1;
        if (b > B1 && b < B1 + 0.35 && Math.abs(a - 1.4) < 0.18 && z < 8 - Math.floor((b - B1) / 0.12) * 2) return 9;   // steps
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(IA.RAMP.red, top ? 'T' : face, (Math.floor(a * 8) % 2 ? -0.1 : 0.3), hx, hy);
        if (m === 4) return 0x3a2a1c;
        if (m === 5 || m === 9) return sh(IA.RAMP.wood, top ? 'T' : face, -0.4, hx, hy);
        if (m === 6) return 0x3a3a40;
        if (m === 7) return z === 14 && Math.abs(a - 1.5) < 0.04 ? 0xf0cc30 : z > 22 ? 0xf0cc30 : sh([0x1a3a3a, 0x2a5a5a, 0x3a7a72, 0x5a9a8a, 0x7abaa8], face, 0, hx, hy);
        if (m === 8) return z > 21 ? 0xffe0a0 : 0xe8a850;
        // painted body: teal with a gold band and red flowers
        if (z >= 18 && z <= 19) return 0xf0cc30;
        if (z === 12 && ((face === 'L' ? a : b) * 9) % 1 < 0.2) return 0xd8483f;
        return sh([0x1a4a4a, 0x2a6a66, 0x3a8a80, 0x5aa898, 0x7ac4b0], top ? 'T' : face, (z % 5 === 0 ? -0.4 : 0), hx, hy);
      }
      var o = IA.vox({ a0: -0.15, a1: A1 + 0.15, b0: -0.2, b1: B1 + 0.45, zmax: TOP + 10, solid: solid, color: color, outline: OUT });
      o.door = { a: 1.4, b: B1 };
      return o;
    });
  };
  // the awning: a striped canvas lean-to on two poles (hand-painted), over Sabra's tea table
  MA.awning = function () {
    ia(); return once('awning', function () {
      var o = IA.cnv(80, 54), g = o.g, i, j;
      R(g, 8, 18, 2, 34, 0x6b4126); R(g, 70, 26, 2, 26, 0x6b4126);
      for (j = 0; j < 14; j++) for (i = 0; i < 64; i++) { var x = 8 + i, y = 10 + j + Math.round(i * 0.18) - Math.round(j * 0.1); P(g, x, y, Math.floor(i / 8) % 2 ? 0xe8d8b0 : 0xc8403a); }
      for (i = 0; i < 64; i += 4) R(g, 8 + i, 24 + Math.round(i * 0.18), 3, 2, Math.floor(i / 8) % 2 ? 0xe8d8b0 : 0xc8403a);   // scalloped edge
      R(g, 22, 36, 30, 3, 0x7e5430); R(g, 24, 39, 2, 12, 0x5e3a20); R(g, 48, 39, 2, 12, 0x5e3a20);                           // the tea table
      disc(g, 30, 34, 3, 2, 0xf4f0e8); disc(g, 40, 34, 3, 2, 0x8ac0d8); disc(g, 35, 33, 3, 2, 0xd8a050);                       // cups
      IA.outlinePx(o, OUT); return { c: o.c, ax: 40, ay: 51 };
    });
  };
  // the kettle over its little fire (3 flame frames)
  MA.kettleFire = function (f) {
    ia(); return once('kettlefire' + f, function () {
      var o = IA.cnv(28, 34), g = o.g, i;
      IA.line(g, 4, 30, 14, 6, 0x3a3a40); IA.line(g, 24, 30, 14, 6, 0x3a3a40); R(g, 14, 6, 1, 8, 0x3a3a40);
      disc(g, 14, 18, 6, 4, 0x6a7488); disc(g, 13, 17, 4, 2, 0x8a94a8); R(g, 19, 15, 4, 2, 0x6a7488); R(g, 12, 13, 4, 1, 0x3a3a48);
      R(g, 8, 28, 12, 3, 0x5e3a20);
      var hgt = [5, 8, 6][f]; for (i = 0; i < hgt; i++) { var w = Math.round((hgt - i) / hgt * 4) + 1; R(g, 14 - w + Math.round(Math.sin(i + f) * 1), 27 - i, w * 2, 1, i < hgt * 0.4 ? 0xe8702a : 0xffc050); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 31 };
    });
  };
  // ------------------------------------------------------------------ the stone arch at the west end, gate shut, banner half-stitched
  MA.arch = function (open) {                      // v32: open = the gate stands open (Velmarrow is open)
    ia(); return once('arch' + !!open, function () {
      var B1 = 1.6, H = 58;
      function solid(a, b, z) {
        if (z < 0) return 0;
        var pier = (b < 0.32 || b > B1 - 0.32) && a > 0 && a < 0.5;
        if (pier && z < H) return 1;
        if (a > 0 && a < 0.5 && b > 0 && b < B1) {
          var k = (b - B1 / 2) / (B1 / 2 - 0.32), arcTop = 36 + 10 * Math.sqrt(Math.max(0, 1 - k * k));
          if (z >= arcTop && z < H) return 1;
          if (z >= H && z < H + 4 && Math.floor(b * 10) % 2 === 0) return 1;                     // battlements
          if (!open && a > 0.2 && a < 0.3 && z < arcTop - 1) return 2;
          if (open && a > 0.2 && a < 0.3 && z < arcTop - 1 && (b < 0.42 || b > B1 - 0.42)) return 2;   // the gate leaves folded back                                      // the gate
        }
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return Math.abs(b - B1 / 2) < 0.03 ? 0x2a1810 : z === 12 || z === 26 ? 0x3a3a40 : sh(IA.RAMP.wood, face, (Math.floor(b * 14) % 2 ? -0.3 : 0), hx, hy);
        var brick = (z % 6 === 0) || ((Math.floor(b * 8) + Math.floor(z / 6)) % 2 === 0 && Math.abs((b * 8) % 1) < 0.08);
        return sh([0x6a4a3a, 0x8a6450, 0xb08468, 0xc8a080, 0xe0bc98], top ? 'T' : face, brick ? -0.7 : (h2(hx, hy) - 0.5) * 0.4, hx, hy);
      }
      return IA.vox({ a0: -0.05, a1: 0.55, b0: -0.05, b1: B1 + 0.05, zmax: H + 6, solid: solid, color: color, outline: OUT });
    });
  };
  // v33.2: the cable-car station on the cliff edge (replaces the arch). A plank deck; a timber lift-house (open at the front, a hole in
  //   the back wall for the cable) with a gable roof and the heron crest; a Velmarrow ticket booth (purple, gold dome); two banner posts.
  MA.station = function () {
    ia(); return once('station', function () {
      var A1 = 2.2, B1 = 2.4, HB0 = 0.7, HB1 = 1.9, HA = 0.9, WALL = 40;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        if (z < 4) return 1;                                                                     // the deck
        var inHouse = a < HA + 0.1 && b > HB0 - 0.1 && b < HB1 + 0.1;
        if (inHouse && z >= WALL) { var zr = WALL + 14 * (1 - Math.abs(b - (HB0 + HB1) / 2) / ((HB1 - HB0) / 2 + 0.1)); if (z <= zr && z >= zr - 2) return 3; if (a > HA + 0.04 && z < zr && Math.abs(b - (HB0 + HB1) / 2) < 0.14 && z > WALL + 3 && z < WALL + 9) return 6; if (a > HA + 0.04 && z < zr - 2) return 2; return 0; }
        if (a < 0.08 && b > HB0 && b < HB1 && z < WALL) return (b > 1.1 && b < 1.5 && z > 14 && z < 30) ? 0 : 2;   // the back wall, a hole for the cable
        if ((Math.abs(b - HB0) < 0.05 || Math.abs(b - HB1) < 0.05) && a < HA && z < WALL) return 2;                 // the side walls
        if (a > HA - 0.06 && a < HA && (Math.abs(b - HB0) < 0.06 || Math.abs(b - HB1) < 0.06) && z < WALL) return 4;  // corner posts
        if (a > 1.5 && a < 2.1 && b > 1.85 && b < 2.35) {                                         // the ticket booth (nobody in it: it is automatic)
          if (z < 28) return (a > 2.06 && z > 13 && z < 23 && b > 1.95 && b < 2.25) ? (z === 14 || z === 22 ? 6 : 7) : 5;
          var d = Math.hypot(a - 1.8, b - 2.1); if (z < 28 + 8 * Math.sqrt(Math.max(0, 1 - (d / 0.3) * (d / 0.3)))) return 6; return 0;
        }
        if (a > A1 - 0.1 && (b < 0.1 || b > B1 - 0.1) && z < 52) return 4;                       // the banner posts at the front
        if (b > B1 - 0.06 && a < 1.4 && z < 10 && z >= 4) return (Math.floor(a * 8) % 2 === 0 || z === 9) ? 4 : 0;   // a railing
        if (b < 0.06 && a < A1 - 0.1 && z < 10 && z >= 4) return (Math.floor(a * 8) % 2 === 0 || z === 9) ? 4 : 0;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) return sh(IA.RAMP.wood, top ? 'T' : face, (Math.floor((top ? a : z) * (top ? 6 : 0.5)) % 2 ? -0.25 : 0.05), hx, hy);
        if (m === 2) return sh(IA.RAMP.wood, face, (Math.floor(b * 10) % 2 ? -0.15 : 0.1) + (h2(hx, hy) - 0.5) * 0.2 - 0.2, hx, hy);
        if (m === 3) return sh([0x3a1e18, 0x5a2e22, 0x7a3e2c, 0x9a5038, 0xb86448], top ? 'T' : face, (z % 3 === 0 ? -0.3 : 0.1), hx, hy);
        if (m === 4) return sh([0x2a1a10, 0x3a2414, 0x5a3820, 0x6a4428, 0x7a5232], face, 0, hx, hy);
        if (m === 5) return sh([0x2a1040, 0x3a1a5a, 0x5a2a7a, 0x6a3a8a, 0x7a4a9a], top ? 'T' : face, 0, hx, hy);
        if (m === 6) return 0xe0bc54;
        if (m === 7) return 0x8ab4d8;
        return 0xff00ff;
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: 60, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.wheel = { a: HA * 0.5, b: (HB0 + HB1) / 2, z: WALL + 6 }; o.hole = { a: 0, b: 1.3, z: 22 }; return o;
    });
  };
  MA.cableWheel = function (f) {                       // the big turning wheel over the lift-house (4 frames)
    ia(); return once('cwheel' + f, function () {
      var o = IA.cnv(34, 34), g = o.g, i, a0 = f * Math.PI / 8;
      for (i = 0; i < 64; i++) { var t = i / 64 * Math.PI * 2; R(g, 17 + Math.round(Math.cos(t) * 14), 17 + Math.round(Math.sin(t) * 14), 2, 2, 0x5a3820); }
      for (i = 0; i < 6; i++) { var s = a0 + i * Math.PI / 3; IA.line(g, 17, 17, 17 + Math.round(Math.cos(s) * 13), 17 + Math.round(Math.sin(s) * 13), 0x7a5232); }
      R(g, 15, 15, 5, 5, 0x3a3a44); R(g, 16, 16, 3, 3, 0xc89a34);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 17, ay: 17 };
    });
  };
  MA.cableCar = function () {                          // the spare car, hanging at the platform (timber cabin, Velmarrow purple-and-gold roof)
    ia(); return once('ccar', function () {
      var o = IA.cnv(28, 34), g = o.g, i;
      R(g, 13, 0, 2, 10, 0x2a2430); R(g, 9, 0, 10, 2, 0x2a2430);
      R(g, 2, 10, 24, 3, 0x5a2a7a); R(g, 2, 10, 24, 1, 0xc89a34);
      R(g, 3, 13, 22, 17, 0xb8804e); R(g, 3, 28, 22, 2, 0x8a5a34);
      for (i = 0; i < 3; i++) R(g, 5 + i * 7, 15, 5, 6, 0xffe0a0);
      R(g, 22, 22, 1, 4, 0xc89a34);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 0 };
    });
  };
  MA.cableBoard = function () {                        // RING, THEN HOLD ON: a painted board on a post, and a brass bell
    ia(); return once('cboard', function () {
      var o = IA.cnv(40, 46), g = o.g, i;
      R(g, 18, 16, 3, 28, 0x6b4126); R(g, 3, 4, 34, 16, 0x3a2a1c); R(g, 4, 5, 32, 14, 0xe8d8b0);
      for (i = 0; i < 3; i++) R(g, 7, 8 + i * 3, 26 - i * 5, 1, 0x5a2a7a);
      R(g, 30, 20, 1, 4, 0x3a2a1c); R(g, 27, 24, 7, 6, 0xd8a838); R(g, 26, 29, 9, 2, 0xb88828); R(g, 30, 31, 1, 1, 0x6a4a18);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 44 };
    });
  };
  MA.honesty = function () {                           // the honesty box (full of IOUs)
    ia(); return once('chonest', function () {
      var o = IA.cnv(16, 26), g = o.g;
      R(g, 7, 12, 2, 13, 0x6b4126); R(g, 2, 3, 12, 10, 0x5a2a7a); R(g, 2, 3, 12, 2, 0xc89a34); R(g, 5, 6, 6, 1, 0x1a1020);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 25 };
    });
  };
  // the half-stitched welcome banner (hung across the arch): WELC... and a needle on a long thread
  MA.banner = function (full) {                    // v32: full = finished, WELCOME stitched all the way across
    ia(); return once('banner' + !!full, function () {
      var o = IA.cnv(56, 20), g = o.g, i;
      for (i = 0; i < 52; i++) R(g, 2 + i, 4 + Math.round(Math.sin(i / 52 * Math.PI) * 3), 1, 11, full ? 0x5a2a7a : i < 26 ? 0x3a5a9a : 0x5a7aba);
      if (full) { for (i = 0; i < 7; i++) R(g, 6 + i * 6.4, 8 + Math.round(Math.sin((6 + i * 6.4) / 52 * Math.PI) * 3), 3, 4, 0xf0cc30); R(g, 2, 4, 52, 1, 0xf0cc30); IA.outlinePx(o, OUT); return { c: o.c, ax: 28, ay: 18 }; }
      for (i = 0; i < 4; i++) R(g, 6 + i * 5, 8 + Math.round(Math.sin((6 + i * 5) / 52 * Math.PI) * 3), 3, 4, 0xf0cc30);   // four letters stitched
      R(g, 28, 10, 2, 1, 0xf0cc30); IA.line(g, 30, 10, 38, 16, 0xf0cc30); R(g, 38, 16, 2, 1, 0xc0c0c8);                   // the needle hanging on its thread
      IA.outlinePx(o, OUT); return { c: o.c, ax: 28, ay: 18 };
    });
  };
  MA.switchSign = function () {
    ia(); return once('switchsign', function () {
      var o = IA.cnv(40, 40), g = o.g;
      R(g, 18, 14, 3, 24, 0x6b4126); R(g, 4, 4, 32, 14, 0x3a2a1c); R(g, 5, 5, 30, 12, 0xe8d8b0);
      for (var i = 0; i < 6; i++) IA.line(g, 8 + i * 4, i % 2 ? 7 : 14, 10 + i * 4, i % 2 ? 14 : 7, 0x8a3a2a);        // the zig-zag of the switchback
      IA.outlinePx(o, OUT); return { c: o.c, ax: 19, ay: 38 };
    });
  };
  // ------------------------------------------------------------------ plants and small things
  MA.grass = function (seed, f) {                   // wind-bent grass, 2 frames (leaning, leaning more)
    ia(); return once('mgrass' + seed + f, function () {
      var r = IA.rng(seed * 9 + 2), o = IA.cnv(24, 18), g = o.g, i, k;
      for (i = 0; i < 9; i++) { var x0 = 6 + r() * 12, len = 7 + r() * 8, bend = 0.5 + f * 0.35 + r() * 0.2; for (k = 0; k < len; k++) P(g, x0 + k * k * bend * 0.04 + k * bend * 0.3, 16 - k, k > len - 3 ? 0xd8c070 : i % 2 ? 0xa8a050 : 0x8a8a40); }
      return { c: o.c, ax: 12, ay: 16 };
    });
  };
  MA.rock = function (seed, big) {
    ia(); return once('mrock' + seed + !!big, function () {
      var r = IA.rng(seed * 13 + 1), W = big ? 40 : 24, H = big ? 28 : 16, o = IA.cnv(W, H), g = o.g, i, cx = W / 2, cy = H - 5, rx = W / 2 - 3, ry = H / 2 - 3;
      disc(g, cx, cy, rx, ry, ROCK[1]); disc(g, cx - 1, cy - 2, rx - 2, ry - 2, ROCK[2]); disc(g, cx - 3, cy - 3, rx / 3, ry / 3, ROCK[3]);
      for (i = 0; i < 4; i++) R(g, cx - rx + 2, cy - ry + 2 + i * 3, rx * 2 - 4, 1, ROCK[0]);
      for (i = 0; i < W; i++) P(g, cx - rx + r() * rx * 2, cy + r() * ry * 0.8, ROCK[0]);
      IA.outlinePx(o, OUT); return { c: o.c, ax: cx, ay: cy + ry };
    });
  };
  // ------------------------------------------------------------------ the sky: Velmarrow on the horizon, storm clouds, rain, a dust devil
  MA.velmarrow = function () {
    ia(); return once('velmarrow', function () {
      var o = IA.cnv(170, 96), g = o.g, i, base = 86, SIL = 0x6a6a8a, LIT = 0x8a8aaa, WIN = 0xf0d890;
      R(g, 0, base, 170, 10, 0x5a5a7a);
      var towers = [[14, 26, 8], [30, 40, 6], [44, 22, 10], [62, 58, 8], [78, 34, 12], [96, 48, 7], [112, 28, 9], [128, 42, 6], [144, 24, 10], [158, 34, 7]];
      towers.forEach(function (t, j) {
        var x = t[0], h = t[1], w = t[2];
        R(g, x - w / 2, base - h, w, h, SIL); R(g, x - w / 2, base - h, 1, h, LIT);
        for (var k = 0; k < 6; k++) R(g, x - w / 2 + k * 0.5, base - h - k * 2 - 1, Math.max(1, w - k), 2, j % 3 === 0 ? 0x5a6aa0 : SIL);   // pointed roofs
        if (j % 2) R(g, x - 1, base - h - 16, 1, 6, SIL);                                                                                   // little spires
        for (var y = base - h + 6; y < base - 8; y += 7) if (h2(x, y) < 0.5) P(g, x - 1 + (h2(y, x) * (w - 2) | 0) - w / 2 + 2, y, WIN);
      });
      for (i = 0; i < 3; i++) { var bx = 20 + i * 50; for (var k2 = 0; k2 < 30; k2++) P(g, bx + k2, base - 4 - Math.round(Math.sin(k2 / 30 * Math.PI) * 6), 0x7a7a9a); R(g, bx, base - 4, 30, 1, 0x7a7a9a); }   // canal bridges
      R(g, 0, base + 3, 170, 2, 0x8aa0c8);                                                                                                  // a gleam of canal
      return { c: o.c, ax: 85, ay: 95 };
    });
  };
  MA.cloud = function (seed, w, dark) {
    ia(); return once('mcloud' + seed + '_' + w + !!dark, function () {
      var r = IA.rng(seed * 7 + 5), h = Math.round(w * 0.42), o = IA.cnv(w, h), g = o.g, i, C0 = dark ? [0x4a4a62, 0x5e5e78, 0x74748e, 0x8a8aa4] : [0xc8c8d8, 0xdcdce8, 0xeeeef6, 0xffffff];
      for (i = 0; i < 9; i++) { var cx = w * (0.15 + r() * 0.7), cy = h * (0.45 + r() * 0.25), rr = w * (0.1 + r() * 0.12); disc(g, cx, cy, rr, rr * 0.7, C0[1]); disc(g, cx - rr * 0.2, cy - rr * 0.25, rr * 0.7, rr * 0.45, C0[2]); disc(g, cx - rr * 0.35, cy - rr * 0.4, rr * 0.35, rr * 0.2, C0[3]); }
      R(g, w * 0.12, h * 0.72, w * 0.76, h * 0.12, C0[0]);
      return { c: o.c, ax: w / 2, ay: h };
    });
  };
  MA.rain = function (f, w, h, sparse) {             // a sheet of rain streaks (3 frames) to hang under a cloud; sparse: fewer streaks (v33.2, Velmarrow)
    ia(); return once('mrain' + f + '_' + w + '_' + h + '_' + (sparse || 40), function () {
      var o = IA.cnv(w, h), g = o.g, i, r = IA.rng(5 + f * 31);
      for (i = 0; i < w * h / (sparse || 40); i++) { var x = r() * w, y = r() * h; R(g, x, y, 1, 3, r() < 0.5 ? 0xa8b8e0 : 0xc8d8f8); }
      return { c: o.c, ax: w / 2, ay: 0 };
    });
  };
  MA.dustDevil = function (f) {
    ia(); return once('devil' + f, function () {
      var o = IA.cnv(24, 40), g = o.g, i;
      for (i = 0; i < 36; i++) { var w = 2 + i * 0.25, x = 12 + Math.sin(i * 0.5 + f * 1.5) * 2; R(g, x - w / 2 + Math.sin(i + f) * w * 0.4, 38 - i, 2, 1, i % 3 ? 0xd8a070 : 0xe8c090); }
      return { c: o.c, ax: 12, ay: 38 };
    });
  };
  // ------------------------------------------------------------------ creatures
  // the Stormhorn Goat: idle (2), butting upward (2)
  MA.goat = function () {
    ia(); return once('goat', function () {
      function fr(k) {
        var o = IA.cnv(26, 24), g = o.g, up = k >= 2 ? 3 : 0, lean = k === 3 ? 2 : 0;
        R(g, 6, 16, 2, 6, 0x3a3030); R(g, 16, 16, 2, 6, 0x3a3030); R(g, 9, 17, 2, 5, 0x4a4040); R(g, 19, 17, 2, 5, 0x4a4040);
        disc(g, 13, 14, 8, 4, 0xe8e0d0); disc(g, 12, 13, 6, 2, 0xf8f4ec);
        disc(g, 21 + lean, 9 - up, 3, 3, 0xe8e0d0); R(g, 23 + lean, 10 - up, 2, 2, 0xd8d0c0); P(g, 21 + lean, 8 - up, 0x1a1210); R(g, 22 + lean, 12 - up, 1, 3, 0xd8d0c0);   // head and beard
        IA.line(g, 19 + lean, 6 - up, 16 + lean, 1 - up, 0x8a7a5a); IA.line(g, 20 + lean, 6 - up, 18 + lean, 0 - up, 0xa89a7a);                                          // curling horns
        R(g, 4, 11, 2, 3, 0xe8e0d0);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 22 };
      }
      return { frames: { idle: [fr(0), fr(1)], butt: [fr(2), fr(3)] } };
    });
  };
  // the Kite Lizard: perched (1), gliding with frills spread (2)
  MA.lizard = function () {
    ia(); return once('lizard', function () {
      function body(g, spread, f) {
        R(g, 6, 12, 14, 3, 0x6a8a3a); R(g, 19, 11, 5, 4, 0x7a9a44); P(g, 22, 11, 0x1a1210); R(g, 1, 13, 6, 1, 0x5a7a30);
        if (spread) { for (var i = 0; i < 9; i++) { R(g, 8 + i, 4 + Math.abs(i - 4) * 0.6 + f, 1, 8 - Math.abs(i - 4) * 0.6 - f, i % 2 ? 0xe86a3a : 0xf0a040); R(g, 8 + i, 15, 1, 6 - Math.abs(i - 4) * 0.6 - f, i % 2 ? 0xd85a2a : 0xe8903a); } }
        else { R(g, 8, 15, 2, 2, 0x5a7a30); R(g, 16, 15, 2, 2, 0x5a7a30); R(g, 9, 11, 8, 1, 0xe8903a); }
      }
      var p = IA.cnv(26, 22); body(p.g, false, 0); IA.outlinePx(p, OUT);
      var gl = [0, 1].map(function (f) { var o = IA.cnv(26, 22); body(o.g, true, f); IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 18 }; });
      return { frames: { perch: [{ c: p.c, ax: 13, ay: 18 }], glide: gl } };
    });
  };
  // the Thunder-snail: tiny, with a storm-grey shell; it rumbles before you see it
  MA.snail = function () {
    ia(); return once('snail', function () {
      var fr = [0, 1].map(function (f) {
        var o = IA.cnv(16, 12), g = o.g;
        R(g, 2, 9, 11 + f, 2, 0xb8a888); R(g, 11 + f, 6, 2, 4, 0xb8a888); P(g, 12 + f, 4, 0x3a3030); P(g, 13 + f, 4, 0x3a3030);
        disc(g, 7, 6, 4, 4, 0x5a5a72); disc(g, 7, 6, 2, 2, 0x8a8aa4); P(g, 7, 6, 0xf0e060); P(g, 8, 5, 0xf0e060);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 11 };
      });
      return { frames: { walk: fr } };
    });
  };
  // ---- v31.1 beasts ----
  // the Ledge Wyrmling: a tiny copper dragon that naps in the sun on the canyon rim. nap (2, breathing), awake (1), smoke ring (1), tucked (1, wing over its head in a storm)
  MA.wyrmling = function () {
    ia(); return once('wyrmling', function () {
      var CU = [0x6a3018, 0x9a4a24, 0xc86a34, 0xe89050];
      function fr(kind, f) {
        var o = IA.cnv(34, 24), g = o.g, br = kind === 'nap' ? f : 0, i;
        for (i = 0; i < 10; i++) R(g, 2 + i, 18 - Math.round(Math.sin(i / 10 * Math.PI) * 2), 2, 2, CU[1]);           // tail curled round
        disc(g, 16, 16 - br, 8, 5, CU[2]); disc(g, 15, 15 - br, 6, 3, CU[3]); for (i = 0; i < 5; i++) P(g, 11 + i * 2, 11 - br, CU[0]);   // body, back ridges
        var up = kind === 'nap' || kind === 'tuck' ? 0 : 4, hx = 25, hy = 16 - up;
        disc(g, hx, hy, 4, 3, CU[2]); R(g, hx + 3, hy, 3, 2, CU[2]); P(g, hx + 5, hy, CU[0]);
        if (kind === 'nap' || kind === 'tuck') R(g, hx - 1, hy - 1, 3, 1, 0x3a1a10); else { P(g, hx, hy - 1, 0xf0e060); P(g, hx + 1, hy - 1, 0x1a1210); }
        R(g, hx - 2, hy - 5, 1, 3, CU[0]); R(g, hx + 1, hy - 5, 1, 3, CU[0]);                                            // little horns
        if (kind === 'tuck') { for (i = 0; i < 9; i++) R(g, 16 + i, 8 + Math.abs(i - 4), 1, 9 - Math.abs(i - 4), i % 2 ? 0xb85a2a : 0xd87a3a); }
        else { for (i = 0; i < 6; i++) R(g, 12 + i, 8 + Math.abs(i - 3) - br, 1, 4, i % 2 ? 0xb85a2a : 0xd87a3a); }   // folded wing
        if (kind === 'ring') { for (i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; P(g, 30 + Math.cos(a) * 3, 6 + Math.sin(a) * 3, 0xd8d8e0); } }
        if (kind === 'nap' && f) { R(g, 31, 6, 2, 1, 0xe8e0ff); }
        IA.outlinePx(o, OUT); return { c: o.c, ax: 16, ay: 21 };
      }
      return { frames: { nap: [fr('nap', 0), fr('nap', 1)], awake: [fr('awake', 0)], ring: [fr('ring', 0)], tuck: [fr('tuck', 0)] } };
    });
  };
  // the Dust Bunny: a bunny-shaped puff of red dust that rolls along behind the dust devils. roll (3), sit (1)
  MA.dustBunny = function () {
    ia(); return once('dustbunny', function () {
      function fr(k) {
        var o = IA.cnv(22, 20), g = o.g, i, r = IA.rng(31 + k);
        var sit = k === 3, cx = 11, cy = sit ? 13 : 12;
        disc(g, cx, cy, 6, 5, 0xd8a070); disc(g, cx - 1, cy - 1, 4, 3, 0xe8c090);
        R(g, cx + (sit ? 0 : 2) - 2, cy - 10, 2, 6, 0xd8a070); R(g, cx + (sit ? 0 : 2) + 1, cy - 9, 2, 5, 0xe8c090);              // ears
        P(g, cx + 3, cy - 2, 0x3a1a10);
        for (i = 0; i < 14; i++) P(g, cx - 8 + r() * 16, cy - 6 + r() * 12, r() < 0.5 ? 0xe8c090 : 0xc88a5a);                   // drifting specks
        if (!sit) for (i = 0; i < 6; i++) P(g, 2 + i + k, 16 + (i % 2), 0xd8a070);
        return { c: o.c, ax: 11, ay: 18 };
      }
      return { frames: { roll: [fr(0), fr(1), fr(2)], sit: [fr(3)] } };
    });
  };
})();
