/* Griffinwood Village - js/sallow-art.js  (v31)  Art for the Sallow Flats (js/sallow.js) and the horses of the whole road
 * Plain browser script; attaches GW.SallowArt. Needs js/island-art.js (GW.IslandArt), js/wood-art.js, js/westroad-art.js.
 * Painted at half resolution and shown at scale 2. Every function returns { c, ax, ay } or { frames: { name: [{ c, ax, ay }] } }.
 * Horses: horse(o) paints a horse without tack (the wild herd, the ranch horses, the striking horses of the Dune Drifters),
 * with a 6-frame trot, a 6-frame gallop, a 2-frame graze and a drink pose, all facing right (flip for left). All art is original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var SA = (GW.SallowArt = GW.SallowArt || {});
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
  function thick(g, x0, y0, x1, y1, c, w) { for (var k = 0; k < w; k++) IA.line(g, Math.round(x0 + k), Math.round(y0), Math.round(x1 + k), Math.round(y1), c); }
  var PAL = SA.PAL = {
    sand: [0xc8ae78, 0xd8c08a, 0xe2cc98, 0xeadaa8, 0xf4e8c0],
    rock: [0x6a5a48, 0x8a7660, 0xa8927a, 0xc8b49a],
    cactus: [0x2a4a2a, 0x3a6a34, 0x5a8a44, 0x7aaa5a],
    plank: [0x5a3a22, 0x7a5232, 0x9a6c42, 0xba8a58, 0xd8aa78]
  };
  // coats: [darkest .. lightest], mane, and a few markings
  SA.COATS = {
    bay: { c: [0x3a2014, 0x5e341c, 0x86502a, 0xa8703e, 0xc89258], m: 0x1a100c },
    chestnut: { c: [0x5a2410, 0x863818, 0xb05428, 0xc87038, 0xe09458], m: 0x6a2a14 },
    grey: { c: [0x5a5a64, 0x7a7a84, 0x9c9ca6, 0xbcbcc4, 0xdedee4], m: 0xe8e8ee },
    black: { c: [0x141218, 0x242028, 0x34303a, 0x48444e, 0x605c66], m: 0x0c0a0e },
    palomino: { c: [0x8a6a2a, 0xb08a3a, 0xd0aa52, 0xe4c46e, 0xf4dc94], m: 0xf8f0d8 },
    white: { c: [0x9a98a0, 0xbcbac2, 0xd8d6dc, 0xeceaf0, 0xfafaff], m: 0xd0d0da },
    dun: { c: [0x6a5034, 0x8a6a44, 0xaa8a5a, 0xc8a874, 0xe0c494], m: 0x3a2a1c },
    pinto: { c: [0x4a2a18, 0x6e4024, 0x94603a, 0xb47c4e, 0xd09a68], m: 0x2a180e, patch: 0xf4f0e8 }
  };

  // ------------------------------------------------------------------ a horse: trot (6), gallop (6), graze (2), drink (1); right-facing
  // o: { coat: key of COATS, blaze, socks, placard: text colour (the strike placard of the Dune Drifters) }
  SA.horse = function (o) {
    ia(); o = o || {};
    var key = 'horse-' + (o.coat || 'bay') + (o.blaze ? 'B' : '') + (o.socks ? 'S' : '') + (o.placard ? 'P' : '');
    return once(key, function () {
      var C = SA.COATS[o.coat] || SA.COATS.bay, pal = C.c;
      function paint(kind, f) {
        var cv = IA.cnv(52, 56), g = cv.g, N = kind === 'graze' ? 2 : 6, ph = f / N * Math.PI * 2;
        g.translate(0, 4);
        var gallop = kind === 'gallop', still = kind === 'graze' || kind === 'drink';
        var bob = still ? 0 : Math.round(Math.abs(Math.sin(ph)) * (gallop ? 3 : 2)), BY = 27 - bob, stretch = gallop ? Math.round(Math.sin(ph) * 2) : 0;
        function leg(hx, phase, far) {
          var sw = still ? 0 : Math.sin(phase) * (gallop ? 1.6 : 1), lift = still ? 0 : Math.max(0, Math.cos(phase)) * (gallop ? 6 : 4), hy = BY + 4;
          var kx = hx + sw * 3, ky = hy + 6 - lift * 0.4, fx = hx + sw * 6, fy = 45 - lift;
          var c1 = far ? pal[0] : pal[1], c2 = far ? 0x1a120c : 0x2a1c14;
          thick(g, hx, hy, kx, ky, c1, 3); thick(g, kx, ky, fx, fy - 2, c1, 2);
          if (o.socks && !far) R(g, Math.round(fx), Math.round(fy - 5), 2, 3, 0xf4f0e8);
          R(g, Math.round(fx), Math.round(fy - 2), 3, 2, c2);
          if (!far && !still && lift < 1) R(g, Math.round(fx) - 2, 46, 6, 1, 0xc8ae78);     // a puff of sand where the hoof lands
        }
        if (gallop) { leg(13 - stretch, ph + 0.5, true); leg(31 + stretch, ph + 0.2, true); }
        else { leg(14, ph + Math.PI, true); leg(30, ph, true); }
        // tail
        var tw = still ? Math.sin(f * 2) : Math.sin(ph) * 2, lift2 = gallop ? -3 : 0;
        for (var t = 0; t < 10; t++) R(g, Math.round(8 - t * (gallop ? 0.9 : 0.5) + tw * t / 10), BY - 2 + t + Math.round(lift2 * (1 - t / 10)), 3, 1, C.m);
        // body
        disc(g, 21, BY, 13, 6, pal[2]); disc(g, 19, BY - 2, 10, 3, pal[3]); R(g, 11, BY + 4, 20, 1, pal[1]);
        if (C.patch) { disc(g, 17, BY + 1, 4, 3, C.patch); disc(g, 26, BY - 2, 3, 2, C.patch); }
        // neck and head
        var HX, HY, nk;
        if (kind === 'graze' || kind === 'drink') {
          var low = kind === 'drink' ? 13 : 15 + f;
          for (nk = 0; nk < 9; nk++) R(g, 30 + Math.round(nk * 0.9), BY - 2 + Math.round(nk * low / 9), 5, 2, pal[2]);
          HX = 40; HY = BY - 1 + low;
          disc(g, HX, HY, 4, 3, pal[2]); R(g, HX + 2, HY + 1, 4, 3, pal[2]); R(g, HX + 4, HY + 3, 2, 1, pal[1]); P(g, HX, HY - 1, 0x140c08);
          R(g, HX - 3, HY - 4, 2, 3, pal[1]);
          for (var mm = 0; mm < 7; mm++) R(g, 29 + mm, BY - 4 + Math.round(mm * low / 9), 2, 3, C.m);
          if (o.blaze) R(g, HX + 1, HY - 1, 2, 3, 0xf4f0e8);
        } else {
          var nod = Math.round(Math.sin(ph + 0.8) * (gallop ? 2 : 1.2)), reach = gallop ? 3 : 0;
          HX = 38 + reach; HY = BY - 11 + nod + (gallop ? 3 : 0);
          for (nk = 0; nk < 8; nk++) R(g, 30 + Math.round(nk * (0.8 + reach / 16)), BY - 3 - Math.round(nk * (gallop ? 0.7 : 1)) + Math.round(nod * nk / 8), 6, 2, pal[2]);
          disc(g, HX, HY, 5, 3, pal[2]); R(g, HX + 3, HY, 5, 3, pal[2]); R(g, HX + 6, HY + 1, 2, 2, pal[1]); P(g, HX + 1, HY - 1, 0x140c08); P(g, HX + 7, HY + 1, 0x140c08);
          R(g, HX - 2, HY - 5, 2, 3, pal[1]);
          if (o.blaze) R(g, HX + 3, HY - 2, 2, 4, 0xf4f0e8);
          for (var m = 0; m < 7; m++) R(g, 29 + m + (m % 2 ? Math.round(Math.sin(ph) * (gallop ? 2 : 1)) : 0) - (gallop ? Math.round(m * 0.4) : 0), BY - 4 - m * (gallop ? 0.9 : 1.3) + nod * m / 7, 2, 4, C.m);
          R(g, HX - 2, HY - 3, 3, 3, C.m);
        }
        // near legs
        if (gallop) { leg(15 - stretch, ph, false); leg(33 + stretch, ph - 0.3, false); }
        else { leg(16, ph, false); leg(32, ph + Math.PI, false); }
        // the strike placard (Dune Drifters' horses): a board on a pole strapped to the saddle pad
        if (o.placard) {
          R(g, 15, BY - 6, 12, 3, 0x8a6a3a);                                     // the pad
          R(g, 20, BY - 22, 2, 17, 0x6b4126);                                    // the pole
          R(g, 12, BY - 30, 18, 10, 0x3a2a1c); R(g, 13, BY - 29, 16, 8, 0xf4ead0);
          R(g, 14, BY - 27, 6, 1, 0xc8403a); R(g, 21, BY - 27, 7, 1, 0xc8403a); R(g, 14, BY - 24, 10, 1, 0xc8403a); R(g, 25, BY - 24, 3, 1, 0xc8403a);
        }
        g.setTransform(1, 0, 0, 1, 0, 0); IA.outlinePx(cv, OUT);
        return { c: cv.c, ax: 23, ay: 53 };
      }
      var fr = { trot: [], gallop: [], graze: [], drink: [] }, i;
      for (i = 0; i < 6; i++) { fr.trot.push(paint('trot', i)); fr.gallop.push(paint('gallop', i)); }
      fr.graze.push(paint('graze', 0)); fr.graze.push(paint('graze', 1)); fr.drink.push(paint('drink', 0));
      return { frames: fr };
    });
  };

  // ------------------------------------------------------------------ the cactus, wearing a hat (tipped when tapped)
  SA.cactus = function (tipped) {
    ia(); return once('cactus' + !!tipped, function () {
      var o = IA.cnv(34, 58), g = o.g, i, Cc = PAL.cactus;
      R(g, 13, 14, 8, 42, Cc[1]); R(g, 14, 14, 3, 42, Cc[2]); R(g, 19, 14, 1, 42, Cc[0]);                         // trunk
      R(g, 4, 26, 4, 14, Cc[1]); R(g, 5, 26, 1, 14, Cc[2]); R(g, 4, 37, 10, 4, Cc[1]); disc(g, 6, 26, 2, 2, Cc[2]);   // left arm
      R(g, 26, 20, 4, 12, Cc[1]); R(g, 27, 20, 1, 12, Cc[2]); R(g, 20, 30, 10, 4, Cc[1]); disc(g, 28, 20, 2, 2, Cc[2]); // right arm
      for (i = 0; i < 18; i++) P(g, 13 + (h2(i, 3) * 8 | 0), 16 + (h2(i, 9) * 38 | 0), 0xe8e0b0);                     // spines
      disc(g, 17, 14, 4, 2, Cc[2]);
      P(g, 24, 18, 0xf088a8); P(g, 25, 17, 0xf8b0c8);                                                                  // one pink flower
      // the hat: a wide-brimmed straw hat, tipped up on one side when tipped
      if (tipped) { IA.line(g, 8, 13, 26, 5, 0x8a6a2a); IA.line(g, 8, 14, 26, 6, 0xd8b060); R(g, 13, 3, 9, 6, 0xd8b060); R(g, 13, 7, 9, 1, 0xa83a2a); R(g, 14, 3, 7, 1, 0xe8c878); }
      else { R(g, 6, 11, 22, 2, 0xd8b060); R(g, 6, 12, 22, 1, 0x8a6a2a); R(g, 12, 4, 10, 7, 0xd8b060); R(g, 12, 9, 10, 2, 0xa83a2a); R(g, 13, 4, 8, 1, 0xe8c878); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 17, ay: 55 };
    });
  };
  // a road stake: standing, or lying down having a rest
  SA.stake = function (lying, seed) {
    ia(); return once('stake' + !!lying + (seed || 0), function () {
      var o = IA.cnv(lying ? 24 : 10, lying ? 10 : 26), g = o.g, lean = ((h2(seed || 0, 4) - 0.5) * 3) | 0;
      if (lying) { R(g, 2, 4, 18, 3, 0x9a6c42); R(g, 2, 4, 18, 1, 0xba8a58); R(g, 18, 3, 3, 5, 0x7a5232); R(g, 2, 4, 3, 3, 0xd8483f); return (IA.outlinePx(o, OUT), { c: o.c, ax: 11, ay: 8 }); }
      for (var y = 2; y < 24; y++) R(g, 4 + Math.round(lean * (24 - y) / 24), y, 3, 1, y < 6 ? 0xd8483f : y % 7 === 0 ? 0x7a5232 : 0x9a6c42);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 5, ay: 24 };
    });
  };
  SA.rock = function (seed, big) {
    ia(); return once('srock' + seed + !!big, function () {
      var r = IA.rng(seed * 11 + 3), W = big ? 44 : 26, H = big ? 30 : 18, o = IA.cnv(W, H), g = o.g, i;
      var cx = W / 2, cy = H - 6, rx = W / 2 - 3, ry = H / 2 - 3;
      disc(g, cx, cy, rx, ry, PAL.rock[1]); disc(g, cx - 2, cy - 2, rx - 3, ry - 2, PAL.rock[2]); disc(g, cx - 4, cy - 3, rx / 3, ry / 3, PAL.rock[3]);
      for (i = 0; i < W; i++) P(g, cx - rx + r() * rx * 2, cy + r() * ry * 0.8, PAL.rock[0]);
      R(g, cx - rx, cy + ry - 1, rx * 2, 1, PAL.rock[0]);
      IA.outlinePx(o, OUT); return { c: o.c, ax: cx, ay: cy + ry };
    });
  };
  SA.scrub = function (seed) {                       // a dry little desert bush
    ia(); return once('dscrub' + seed, function () {
      var r = IA.rng(seed * 5 + 9), o = IA.cnv(26, 18), g = o.g, i, k;
      for (i = 0; i < 9; i++) { var a = -Math.PI / 2 + (r() - 0.5) * 2.4, len = 5 + r() * 7; for (k = 0; k < len; k++) P(g, 13 + Math.cos(a) * k, 16 + Math.sin(a) * k * 0.8, k > len - 3 ? 0x9aa064 : 0x7a6a44); }
      IA.outlinePx(o, 0x3a2e1c); return { c: o.c, ax: 13, ay: 16 };
    });
  };
  SA.tumbleweed = function (f) {
    ia(); return once('tweed' + f, function () {
      var o = IA.cnv(22, 22), g = o.g, i;
      for (i = 0; i < 40; i++) { var a = i * 2.4 + f * 0.8, rr = 3 + (i % 5) * 1.5; IA.line(g, 11, 11, Math.round(11 + Math.cos(a) * rr), Math.round(11 + Math.sin(a) * rr), i % 3 ? 0xb09a64 : 0x8a7448); }
      return { c: o.c, ax: 11, ay: 20 };
    });
  };
  // ------------------------------------------------------------------ the windpump: a lattice tower with a turning wheel (4 frames) and a tail vane
  SA.windpump = function (f) {
    ia(); return once('windpump' + f, function () {
      var o = IA.cnv(48, 92), g = o.g, i, cx = 22;
      for (i = 0; i < 62; i++) { var w = Math.round(3 + i * 0.16); P(g, cx - w, 88 - i, 0x5a4a3a); P(g, cx + w, 88 - i, 0x4a3a2a); if (i % 10 === 0) R(g, cx - w, 88 - i, w * 2, 1, 0x6a5a48); if (i % 10 < 10) { P(g, cx - w + ((i % 10) * w / 5 | 0), 88 - i, 0x7a6a58); } }
      R(g, cx - 1, 22, 3, 6, 0x4a4a54);                                                                          // the head
      for (i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2 + f * Math.PI / 24; IA.line(g, cx, 20, Math.round(cx + Math.cos(a) * 15), Math.round(20 + Math.sin(a) * 15), i % 2 ? 0xc8c0b0 : 0xa8a094); }
      for (i = 0; i < 24; i++) { var b = i / 24 * Math.PI * 2; P(g, cx + Math.cos(b) * 15, 20 + Math.sin(b) * 15, 0x8a8478); }
      disc(g, cx, 20, 2, 2, 0x3a3a40);
      R(g, cx + 2, 19, 14, 2, 0x5a5a64); R(g, cx + 14, 14, 8, 10, 0xc8403a); R(g, cx + 15, 15, 6, 8, 0xe05a4a);   // the tail vane
      R(g, cx - 10, 86, 3, 3, 0x4a4a54); R(g, cx - 12, 88, 7, 2, 0x6a6a74);                                        // the pump spout at the foot
      IA.outlinePx(o, OUT); return { c: o.c, ax: cx, ay: 89 };
    });
  };
  // ------------------------------------------------------------------ the corral: a ring of split rails, in two halves (back and front) so horses stand inside
  // r: radius in grid units. The anchor is the corral's centre on the ground.
  SA.corral = function (r, front) {
    ia(); return once('corral' + r + !!front, function () {
      var RX = Math.round(r * 32 * 0.7071 * 2) / 2, RY = RX / 2, W = Math.ceil(RX * 2 + 10), H = Math.ceil(RY * 2 + 30), o = IA.cnv(W, H), g = o.g, cx = W / 2, cy = 24 + RY, i;
      var N = 18, gateA = Math.PI * 0.25;                                       // the gate faces the stable (north-east in grid = up-right on screen)
      function pt(a) { return [cx + Math.cos(a) * RX, cy + Math.sin(a) * RY]; }
      function inHalf(a) { var s = Math.sin(a); return front ? s >= -0.05 : s <= 0.05; }
      for (i = 0; i < N; i++) {
        var a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, am = (a0 + a1) / 2;
        if (!inHalf(am)) continue;
        var p0 = pt(a0), p1 = pt(a1), gate = Math.abs(((am - gateA + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.2;
        if (!gate) { IA.line(g, Math.round(p0[0]), Math.round(p0[1] - 8), Math.round(p1[0]), Math.round(p1[1] - 8), 0xa07848); IA.line(g, Math.round(p0[0]), Math.round(p0[1] - 14), Math.round(p1[0]), Math.round(p1[1] - 14), 0xb88a58); IA.line(g, Math.round(p0[0]), Math.round(p0[1] - 13), Math.round(p1[0]), Math.round(p1[1] - 13), 0x7a5232); }
        if (inHalf(a0)) { R(g, Math.round(p0[0]) - 1, Math.round(p0[1]) - 18, 3, 18, 0x6b4126); R(g, Math.round(p0[0]) - 1, Math.round(p0[1]) - 18, 1, 18, 0x8f5d36); }
      }
      IA.outlinePx(o, OUT); return { c: o.c, ax: cx, ay: cy };
    });
  };
  // ------------------------------------------------------------------ the stable: a little plank barn, gable roof along a, big door on the +b face, weathervane
  SA.stable = function () {
    ia(); return once('stable', function () {
      var A1 = 2.0, B1 = 1.4, WALL = 28, RIDGE = 46;
      function roofZ(a, b) { return WALL + (RIDGE - WALL) * (1 - Math.abs(b - B1 / 2) / (B1 / 2 + 0.2)); }
      function solid(a, b, z) {
        if (z < 0) return 0;
        var inA = a > 0 && a < A1, inB = b > 0 && b < B1;
        if (Math.abs(a - 1.0) < 0.03 && Math.abs(b - B1 / 2) < 0.03 && z >= RIDGE && z < RIDGE + 12) return 4;           // weathervane pole
        if (z >= RIDGE + 9 && z < RIDGE + 11 && Math.abs(b - B1 / 2) < 0.03 && a > 0.85 && a < 1.25) return 5;             // its arrow
        if (a > -0.12 && a < A1 + 0.12 && b > -0.2 && b < B1 + 0.2 && z >= WALL && z < roofZ(a, b) + 2 && z >= roofZ(a, b) - 1) return 3;
        if (inA && inB && z < WALL) {
          if (b > B1 - 0.12 && Math.abs(a - 1.0) < 0.34 && z < 24) return 6;                                            // the big door
          if (b > B1 - 0.12 && Math.abs(a - 0.3) < 0.1 && z > 12 && z < 20) return 7;                                     // a little window
          if (a > A1 - 0.12 && Math.abs(b - 0.7) < 0.12 && z > 13 && z < 20) return 7;
          return (a < 0.1 || a > A1 - 0.1 || b < 0.1 || b > B1 - 0.1) ? 1 : 0;
        }
        if (inA && inB && z >= WALL && z < roofZ(a, b) && (a < 0.08 || a > A1 - 0.08)) return 1;
        if (b > B1 + 0.05 && b < B1 + 0.18 && Math.abs(a - 1.0) < 0.6 && z < 2) return 8;                              // a worn step of boards
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(IA.RAMP.red, top ? 'T' : face, (Math.floor((a + 0.12) * 7) % 2 ? -0.4 : 0.1) - 0.3, hx, hy);
        if (m === 4) return 0x3a3a40;
        if (m === 5) return 0xc8902a;
        if (m === 6) { if (Math.abs(a - 1.0) < 0.02) return 0x2a1810; var xb = Math.abs(Math.abs(a - 1.0) - z / 24 * 0.32) < 0.03 || z === 12; return xb ? 0xd8c8a8 : sh(PAL.plank, face, -0.6, hx, hy); }
        if (m === 7) return [0x8ac8e0, 0xc8e6f8];
        if (m === 8) return sh(PAL.plank, top ? 'T' : face, -0.2, hx, hy);
        return sh(PAL.plank, top ? 'T' : face, (Math.floor((face === 'L' ? a : b) * 14) % 2 ? -0.35 : 0.15) + (h2(hx, 3) - 0.5) * 0.3, hx, hy);
      }
      var o = IA.vox({ a0: -0.2, a1: A1 + 0.2, b0: -0.25, b1: B1 + 0.3, zmax: RIDGE + 14, solid: solid, color: color, outline: OUT });
      o.door = { a: 1.0, b: B1 };
      return o;
    });
  };
  // the ranch sign over the yard: DUSTSPUR RANCH, with a horseshoe
  SA.ranchSign = function () {
    ia(); return once('ranchsign', function () {
      var o = IA.cnv(46, 46), g = o.g, i;
      R(g, 4, 6, 3, 38, 0x6b4126); R(g, 39, 6, 3, 38, 0x6b4126); R(g, 2, 4, 42, 3, 0x7a5232);
      R(g, 8, 10, 30, 10, 0x3a2a1c); R(g, 9, 11, 28, 8, 0xd8b878); for (i = 0; i < 7; i++) R(g, 11 + i * 3.6, 13, 2, 4, 0x6a3a1a);
      IA.line(g, 12, 7, 14, 10, 0x3a3a40); IA.line(g, 34, 7, 32, 10, 0x3a3a40);
      for (i = 0; i < 9; i++) { var a = Math.PI * (0.1 + i / 8 * 0.8); P(g, 23 + Math.cos(a) * 4, 27 - Math.sin(a) * 4, 0x9a9aa4); }   // a horseshoe, open side up (for luck)
      IA.outlinePx(o, OUT); return { c: o.c, ax: 23, ay: 43 };
    });
  };
  // the hay pile by the stable and a water butt
  SA.hay = function () {
    ia(); return once('hay', function () {
      var o = IA.cnv(30, 20), g = o.g, i;
      disc(g, 15, 13, 12, 6, 0xc8a050); disc(g, 14, 11, 9, 4, 0xe0bc68); for (i = 0; i < 40; i++) P(g, 4 + (h2(i, 1) * 22 | 0), 8 + (h2(i, 2) * 10 | 0), i % 2 ? 0xf0d488 : 0xa88038);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 15, ay: 18 };
    });
  };
  // the stake ring where Pim camps on the Flats: a fire circled by spare road stakes
  SA.stakeRing = function () {
    ia(); return once('stakering', function () {
      var o = IA.cnv(40, 26), g = o.g, i;
      for (i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2, x = 20 + Math.cos(a) * 16, y = 16 + Math.sin(a) * 7; R(g, x - 1, y - 8, 2, 8, i % 3 ? 0x9a6c42 : 0x7a5232); P(g, x - 1, y - 8, 0xd8483f); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 17 };
    });
  };

  // ------------------------------------------------------------------ creatures
  // the Sand-Whale: only a fin gliding through the far dunes (2 frames), and once a day a breach (4 frames: up, out, over, splash of sand)
  SA.sandwhale = function () {
    ia(); return once('sandwhale', function () {
      function fin(f) { var o = IA.cnv(40, 26), g = o.g, i; for (i = 0; i < 14; i++) R(g, 14 + Math.round(i * 0.55), 20 - i, Math.max(1, 10 - Math.round(i * 0.7)), 1, i < 3 ? 0x7a7890 : 0x9a98b0); R(g, 6, 20, 28, 2, 0xd8c08a); R(g, 4 + f * 2, 22, 8, 1, 0xf4e8c0); R(g, 26 - f * 2, 22, 8, 1, 0xf4e8c0); IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 23 }; }
      function breach(k) {
        var o = IA.cnv(72, 64), g = o.g, i, up = [8, 24, 18, 0][k], tilt = [0, -0.2, 0.25, 0][k];
        if (k < 3) {
          for (i = 0; i < 44; i++) { var x = 14 + i, y = 50 - up - Math.round(Math.sin(i / 44 * Math.PI) * 14) + Math.round((i - 22) * tilt); R(g, x, y, 1, 10 + Math.round(Math.sin(i / 44 * Math.PI) * 6), i < 8 ? 0x6a6882 : 0x8a88a2); P(g, x, y + 8, 0xc8c4d8); }
          P(g, 50, 44 - up, 0x1a1828); R(g, 10, 44 - up + 4, 6, 3, 0x7a7890); R(g, 6, 41 - up + 4, 4, 3, 0x7a7890);
        }
        for (i = 0; i < 18; i++) { var a = i / 18 * Math.PI, rr = [6, 14, 20, 24][k]; R(g, 36 + Math.cos(a) * rr * 1.4, 56 - Math.sin(a) * rr * 0.6, 3, 2, i % 2 ? 0xf4e8c0 : 0xe2cc98); }
        IA.outlinePx(o, OUT); return { c: o.c, ax: 36, ay: 58 };
      }
      return { frames: { swim: [fin(0), fin(1)], breach: [breach(0), breach(1), breach(2), breach(3)] } };
    });
  };
  // the Mirage-Moth (2 frames), and the little picture it shows (a glass of water) at noon
  SA.moth = function () {
    ia(); return once('moth', function () {
      var fr = [0, 1].map(function (f) {
        var o = IA.cnv(14, 12), g = o.g;
        disc(g, 4, 6 - f, 3, 3 - f, 0xe8d8a8); disc(g, 10, 6 - f, 3, 3 - f, 0xe8d8a8); P(g, 4, 6 - f, 0xc8a0e0); P(g, 10, 6 - f, 0x90d0e8);
        R(g, 6, 4, 2, 6, 0x8a7a5a); P(g, 6, 3, 0x3a2a1a); P(g, 8, 3, 0x3a2a1a);
        IA.outlinePx(o, 0x4a3a2a); return { c: o.c, ax: 7, ay: 10 };
      });
      var m = IA.cnv(30, 30), g = m.g;
      disc(g, 15, 15, 13, 13, 0xd8f0f8); disc(g, 15, 15, 11, 11, 0xeef8fc);
      R(g, 11, 8, 8, 13, 0x9ad0e8); R(g, 12, 13, 6, 7, 0x4aa8d8); R(g, 12, 13, 6, 1, 0xc8ecf8); R(g, 11, 8, 1, 13, 0xffffff); R(g, 10, 21, 10, 2, 0x8ac0d8);
      P(g, 14, 10, 0xffffff); P(g, 16, 16, 0xffffff);
      return { frames: { fly: fr }, mirage: { c: m.c, ax: 15, ay: 29 } };
    });
  };
  // the Tumble-hog: a hedgehog that rolls about like a tumbleweed (4 rolling frames), then sits up looking embarrassed (1)
  SA.tumblehog = function () {
    ia(); return once('tumblehog', function () {
      var roll = [0, 1, 2, 3].map(function (f) {
        var o = IA.cnv(20, 18), g = o.g, i;
        disc(g, 10, 10, 7, 6, 0x8a6a44); for (i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2 + f * Math.PI / 8; IA.line(g, 10, 10, Math.round(10 + Math.cos(a) * 9), Math.round(10 + Math.sin(a) * 8), i % 2 ? 0x6a4e30 : 0xb09a64); }
        disc(g, 10, 10, 3, 3, 0xa88a5a);
        return { c: o.c, ax: 10, ay: 17 };
      });
      var s = IA.cnv(20, 18), g = s.g, i;
      disc(g, 10, 11, 7, 5, 0x7a5a38); for (i = 0; i < 12; i++) IA.line(g, 10, 10, Math.round(4 + i), Math.round(4 + (i % 3)), 0x6a4e30);
      disc(g, 13, 12, 4, 3, 0xd8b890); P(g, 15, 11, 0x1a1210); P(g, 17, 12, 0x2a1a14); P(g, 13, 13, 0xf08888); P(g, 14, 13, 0xf08888);   // blushing
      R(g, 9, 16, 2, 1, 0x4a3a2a); R(g, 13, 16, 2, 1, 0x4a3a2a);
      IA.outlinePx(s, OUT);
      return { frames: { roll: roll, sit: [{ c: s.c, ax: 10, ay: 17 }] } };
    });
  };
  // ---- v31.1 beasts ----
  // the Stake Owl: a small burrowing owl that lives in a hole by a road stake. hole (empty), peek (2: just the head, bobbing), out (standing)
  SA.stakeOwl = function () {
    ia(); return once('stakeowl', function () {
      function base(g) { disc(g, 12, 19, 7, 2, 0x6a5034); disc(g, 12, 19, 5, 1, 0x2a1c12); }
      function owl(g, up, bob) {
        var y0 = 19 - up;
        if (up > 8) { disc(g, 12, y0 + 5, 5, 6, 0xa8845a); disc(g, 12, y0 + 7, 3, 4, 0xe8d8b8); R(g, 9, y0 + 11, 2, 3, 0xc8a050); R(g, 14, y0 + 11, 2, 3, 0xc8a050); }
        disc(g, 12, y0 - 1 + bob, 5, 4, 0xa8845a); disc(g, 10, y0 - 1 + bob, 2, 2, 0xf4f0e8); disc(g, 14, y0 - 1 + bob, 2, 2, 0xf4f0e8);
        P(g, 10, y0 - 1 + bob, 0xf0c030); P(g, 14, y0 - 1 + bob, 0xf0c030); P(g, 12, y0 + 1 + bob, 0xd8a040); R(g, 8, y0 - 5 + bob, 8, 1, 0x8a6a44);
      }
      function mk(fn) { var o = IA.cnv(24, 24), g = o.g; base(g); fn(g); IA.outlinePx(o, OUT); return { c: o.c, ax: 12, ay: 21 }; }
      return { frames: { hole: [mk(function () {})], peek: [mk(function (g) { owl(g, 3, 0); }), mk(function (g) { owl(g, 3, -1); })], out: [mk(function (g) { owl(g, 12, 0); })] } };
    });
  };
  // the Jackalope: a desert hare with small branching antlers; seen only at dusk. bounding (3) and sitting up (1)
  SA.jackalope = function () {
    ia(); return once('jackalope', function () {
      function fr(k) {
        var o = IA.cnv(30, 30), g = o.g, up = [0, 4, 2, 0][k], st = [3, -1, 1, 0][k], i;
        if (k === 3) { disc(g, 14, 22, 5, 6, 0xb89a72); disc(g, 15, 15, 4, 4, 0xc8aa80); disc(g, 9, 24, 2, 2, 0xf4f0e8); }
        else { disc(g, 13, 22 - up, 8, 4, 0xb89a72); disc(g, 21, 19 - up, 4, 3, 0xc8aa80); disc(g, 5, 21 - up, 2, 2, 0xf4f0e8); R(g, 6 - st, 25 - up, 6, 2, 0x9a7a52); R(g, 18 + st, 24 - up, 4, 2, 0x9a7a52); }
        var hx = k === 3 ? 15 : 21, hy = k === 3 ? 15 : 19 - up;
        P(g, hx + 1, hy - 1, 0x1a1210); R(g, hx - 2, hy - 7, 2, 5, 0xc8aa80); R(g, hx + 1, hy - 7, 2, 5, 0xb89a72);       // long ears
        for (i = 0; i < 6; i++) { P(g, hx - 3 - (i >> 1), hy - 3 - i, 0xe8dcc0); P(g, hx + 4 + (i >> 1), hy - 3 - i, 0xe8dcc0); }   // antlers
        P(g, hx - 6, hy - 6, 0xe8dcc0); P(g, hx + 7, hy - 6, 0xe8dcc0); P(g, hx - 4, hy - 9, 0xe8dcc0); P(g, hx + 5, hy - 9, 0xe8dcc0);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 28 };
      }
      return { frames: { run: [fr(0), fr(1), fr(2)], sit: [fr(3)] } };
    });
  };
})();
