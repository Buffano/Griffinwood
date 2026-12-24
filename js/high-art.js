/* Griffinwood Village - js/high-art.js  (v50)  Art for the High Windsteps
 * GW.HighArt.mizzle() the weather-keeper, a snowy owl in a very long scarf. ONE set of frames, used by the map (js/highsteps.js) and the
 *   rooms (js/interior-high.js), so Mizzle looks the same indoors and out.
 * tower() the griffins' broken tower and its enormous door, perch(n, lit) the four great perches (n 0-3; lit = the right weather),
 *   aerie(lit) the far peak, trout(f), cock(f) the weathercock, mouse(f, bang), bamboo(). All { c, ax, ay } at half size. Original art.
 * Needs js/island-art.js, js/east-art.js (terrain).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var HA = (GW.HighArt = GW.HighArt || {});
  var IA = null, MEMO = {}, OUT = 0x2b2140;
  function once(k, fn) { if (!IA) IA = GW.IslandArt; return MEMO[k] || (MEMO[k] = fn()); }
  (GW.artForget = GW.artForget || []).push(function () { MEMO = {}; });     // v52: let go of the copies when far-off maps are put away
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function P(g, x, y, c) { IA.R(g, Math.round(x), Math.round(y), 1, 1, c); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -Math.ceil(ry); y <= ry; y++) { var k = 1 - (y * y) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function h2(a, b) { return IA.h2(a, b); }
  function mix(a, b, t) { return IA.mix(a, b, Math.max(0, Math.min(1, t))); }
  var MARB = [0x8088a0, 0xa4aabc, 0xc8ccd6, 0xe6e6e8, 0xfaf8f2], GOLD = [0x9a6a1c, 0xc8932a, 0xe8bc48, 0xfbe08a], ROCK = [0x4a5470, 0x68728c, 0x8a94a8, 0xaeb6c4, 0xd4dae2];
  HA.MARB = MARB; HA.ROCK = ROCK; HA.GOLD = GOLD;

  // ------------------------------------------------------------------ Mizzle
  HA.NAME = 'Mizzle'; HA.ROLE = 'Keeper of the weather (owl folk)';
  HA.mizzle = function () {
    return once('mizzle', function () {
      function fr(f, walk, talk, blink) {
        var o = IA.cnv(28, 34), g = o.g, b = !walk && f ? 1 : 0, sw = walk ? (f ? 1 : -1) : 0, i;
        disc(g, 13, 21 + b, 9, 9, 0xdfe4ee); disc(g, 12, 20 + b, 8, 8, 0xf8f8fc);                                        // a round, fluffy body
        for (i = 0; i < 15; i++) { var x = 7 + (i % 5) * 3, y = 18 + Math.floor(i / 5) * 3 + b; P(g, x, y, 0xa8b4cc); P(g, x + 1, y + 1, 0xa8b4cc); }
        R(g, 3, 17 + b, 3, 9, 0xc8d0e0); R(g, 21, 17 + b, 3, 9, 0xc8d0e0); P(g, 4, 25 + b, 0x8a96b4); P(g, 22, 25 + b, 0x8a96b4);                          // wings, folded
        disc(g, 13, 10 + b, 8, 7, 0xdfe4ee); disc(g, 13, 9 + b, 7, 6, 0xfcfcff); disc(g, 10, 10 + b, 3, 3, 0xe8ecf6); disc(g, 17, 10 + b, 3, 3, 0xe8ecf6);  // face
        if (blink) { R(g, 9, 10 + b, 3, 1, 0x3a3448); R(g, 16, 10 + b, 3, 1, 0x3a3448); } else { disc(g, 10, 10 + b, 2, 2, 0xf4c030); disc(g, 17, 10 + b, 2, 2, 0xf4c030); R(g, 10, 9 + b, 2, 2, 0x1a1420); R(g, 17, 9 + b, 2, 2, 0x1a1420); P(g, 10, 9 + b, 0xffffff); P(g, 17, 9 + b, 0xffffff); }
        R(g, 13, 11 + b, 2, 3, 0x5a5470); if (talk) R(g, 13, 14 + b, 2, 1, 0xc86a6a); R(g, 8, 6 + b, 4, 1, 0xa8b4cc); R(g, 16, 6 + b, 4, 1, 0xa8b4cc);
        R(g, 7, 3 + b, 13, 3, 0x4a5a9a); R(g, 9, 0 + b, 9, 3, 0x4a5a9a); R(g, 9, 1 + b, 9, 1, 0x7a8ac8); R(g, 6, 5 + b, 15, 1, 0x34407a); P(g, 13, 0 + b, 0xf4d470);  // a keeper's cap
        for (i = 0; i < 15; i++) R(g, 6 + i, 16 + b, 1, 3, i % 4 < 2 ? 0xd8503a : 0xf4d8a0);                                     // the scarf: round once, and all the way down
        for (i = 0; i < 13; i++) R(g, 19 + sw * (i > 6 ? 1 : 0) + (i > 9 ? 1 : 0), 18 + b + i, 4, 1, i % 4 < 2 ? 0xd8503a : 0xf4d8a0); R(g, 20 + sw, 31 + b, 1, 2, 0xf4d8a0); R(g, 22 + sw, 31 + b, 1, 2, 0xd8503a);
        if (walk) { R(g, 8 + f * 2, 30, 4, 2, 0xe8a040); R(g, 15 - f * 2, 30, 4, 2, 0xe8a040); } else { R(g, 8, 30, 4, 2, 0xe8a040); R(g, 15, 30, 4, 2, 0xe8a040); }
        IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 32 };
      }
      return { frames: { idle: [fr(0), fr(1), fr(0, false, false, true)], walk: [fr(0, true), fr(1, true)], talk: [fr(0, false, true), fr(1, false, true)] } };
    });
  };

  // ------------------------------------------------------------------ the tower: round, white, broken off, and not built for people
  HA.tower = function () {
    return once('tower', function () {
      var C = 2.5, RO = 2.35, RI = 1.95, Z = 168;
      function top(an) { return 128 + 26 * Math.sin(an * 1 + 2.2) + 9 * Math.sin(an * 5) + 5 * Math.sin(an * 13); }
      function solid(a, b, z) { var x = a - C, y = b - C, r = Math.sqrt(x * x + y * y); if (z < 7) return r < RO + 0.3 ? 2 : 0; if (r > RO) { return (z > 98 && z < 104 && r < RO + 0.14 && z < top(Math.atan2(y, x))) ? 3 : 0; } if (r < RI && z > 90) return 0; var t = top(Math.atan2(y, x)); return z < t ? 1 : 0; }
      function color(a, b, z, f, m) {
        var x = a - C, y = b - C, r = Math.sqrt(x * x + y * y), an = Math.atan2(y, x), lit = 2.5 + 1.5 * Math.sin(an - 0.2) * 0.9 - (x > y ? 0.5 : 0), n = h2(Math.round(a * 32), Math.round(b * 32) * 3 + z * 7);
        if (r < RI - 0.03 && f !== 'T') return MARB[1 - (n < 0.4 ? 1 : 0)]; if (m === 3) return f === 'T' ? GOLD[3] : GOLD[lit > 2.6 ? 2 : 1]; if (f === 'T') return m === 2 ? MARB[3] : MARB[4];
        var row = Math.floor(z / 9), q = ((an * 5.2 + (row % 2) * 0.5) % 1 + 1) % 1, s = lit + (n < 0.07 ? -0.8 : n > 0.95 ? 0.6 : 0); if (z % 9 === 0 || q < 0.05) s -= 1;
        if (IA.fbm(an * 3 + 9, z * 0.03) > 0.63 && z < 96) return [0x337258, 0x468e62, 0x64aa6e][Math.floor(n * 3)];
        if (IA.fbm(an * 2.2, z * 0.024 + 4) > 0.68) return GOLD[Math.min(3, Math.max(0, Math.round(s - 0.5)))];
        // tall windows either side
        var w = [-0.35, 1.92]; for (var i = 0; i < 2; i++) { var d = Math.abs(an - w[i]); if (d < 0.16 && z > 44 && z < 82 - d * 60) return d > 0.12 || z < 47 ? MARB[0] : [0x26304a, 0x9ac8e8]; }
        return MARB[Math.max(0, Math.min(4, Math.round(s)))];
      }
      var o = IA.vox({ a0: -0.3, a1: 5.3, b0: -0.3, b1: 5.3, zmax: Z, solid: solid, color: color }), g = o.c.getContext('2d'), dx = o.ax, dy = o.ay + (C + C) * 8 + RO * 0.7071 * 16 - 7, i;
      // the doors: four times your height, bronze, with a griffin's face for a knocker, and one small door cut in the corner
      function arch(w, h, c) { R(g, dx - w, dy - h + w, w * 2, h - w, c); disc(g, dx - 0.5, dy - h + w, w - 0.5, w, c); }
      arch(25, 74, OUT); arch(24, 73, MARB[4]); arch(20, 68, 0x3a2a1c); arch(18, 66, 0x7a5a2c); R(g, dx, dy - 65, 1, 65, 0x3a2a1c); for (i = 0; i < 5; i++) { R(g, dx - 15, dy - 14 - i * 11, 12, 8, 0x8e6c36); R(g, dx + 4, dy - 14 - i * 11, 12, 8, 0x8e6c36); R(g, dx - 15, dy - 14 - i * 11, 12, 1, 0xc09a50); R(g, dx + 4, dy - 14 - i * 11, 12, 1, 0xc09a50); }
      disc(g, dx - 8, dy - 34, 4, 4, GOLD[1]); disc(g, dx - 8, dy - 35, 3, 3, GOLD[2]); P(g, dx - 10, dy - 36, OUT); P(g, dx - 7, dy - 36, OUT); R(g, dx - 9, dy - 33, 2, 2, GOLD[0]); R(g, dx - 13, dy - 38, 2, 3, GOLD[2]); R(g, dx - 4, dy - 38, 2, 3, GOLD[2]);
      R(g, dx + 5, dy - 19, 11, 19, OUT); R(g, dx + 6, dy - 18, 9, 18, 0xd8503a); R(g, dx + 6, dy - 18, 9, 1, 0xf08a6a); P(g, dx + 13, dy - 9, GOLD[3]); R(g, dx + 8, dy - 15, 5, 4, 0xffe08a);
      // the four small pictures beside the door
      [[0, 0xe8a030], [1, 0x4a88d0], [2, 0xb0b8c8], [3, 0x3a9a98]].forEach(function (p) { var x = dx + 32 + p[0] * 6, y = dy - 36 - p[0] * 3; R(g, x, y, 5, 14, MARB[0]); R(g, x + 1, y + 1, 3, 3, p[1]); for (var k = 0; k <= p[0]; k++) P(g, x + 1 + (k % 2) * 2, y + 7 + Math.floor(k / 2) * 3, OUT); });
      return { c: o.c, ax: o.ax, ay: o.ay, glow: o.glow, door: { dx: dx - o.ax, dy: dy - o.ay } };
    });
  };

  // ------------------------------------------------------------------ the great perches
  HA.perch = function (n, lit) {
    return once('perch' + n + (lit ? 'l' : ''), function () {
      var o = GW.EastArt.terrain(3.4, 2.6, 78, function (u, v) {
        var q = Math.hypot((u - 1.7) / 1.62, (v - 1.35) / 1.2); if (q > 1) return 0; var z = q > 0.86 ? 15 * (1 - q) / 0.14 : 15; if (n === 0 && Math.abs(u - 0.75) < 0.17 && v > 0.35 && v < 1.9) z = 62 - Math.abs(v - 1.0) * 22; if (n === 2 && Math.hypot(u - 0.9, v - 0.7) < 0.42) z = 15 + 40 * (1 - Math.hypot(u - 0.9, v - 0.7)); if (n === 3 && (Math.hypot(u - 0.65, v - 1.75) < 0.2 || Math.hypot(u - 1.75, v - 0.55) < 0.2)) z = 68; return z;
      }, function (u, v, z, sl, face, x, y) { var t = (face ? 1.8 : 3.4) + (sl > 3 ? -0.8 : sl < -3 ? 0.6 : 0) + (IA.fbm(u * 3 + n, v * 3) - 0.5) * 1.5; if (!face && z < 20 && Math.abs(((u + v) * 2.2) % 1 - 0.5) < 0.05) t -= 0.8; if (face && IA.fbm(u * 2, v * 2 + z * 0.05 + n) > 0.62) return h2(x, y) < 0.5 ? 0x468e62 : 0x64aa6e; return MARB[Math.max(0, Math.min(4, Math.round(t)))]; });
      var g = o.g, i, ax = o.ax, ay = o.ay; function pt(u, v, z) { return [ax + (u - v) * 16, ay + (u + v) * 8 - (z || 0)]; }
      if (n === 0) { var w = pt(0.92, 1.1, 44); for (i = 0; i < 7; i++) { R(g, w[0] - 10 + i, w[1] - 8 + i * 4, 14 - i, 2, GOLD[2]); R(g, w[0] - 10 + i, w[1] - 6 + i * 4, 14 - i, 1, GOLD[0]); }                                   // a carved wing, and the line its shadow falls on
        for (i = 0; i < 26; i++) { var q = pt(1.3 + i * 0.05, 1.25 - i * 0.008, 15); R(g, q[0], q[1], 2, 1, lit ? GOLD[3] : MARB[1]); if (lit && i > 3) R(g, q[0] - 2, q[1] + 2, 4, 3, i > 20 ? GOLD[2] : 0x6a7090); } if (lit) { var tp = pt(2.7, 1.2, 15); for (i = 0; i < 5; i++) { R(g, tp[0] - i, tp[1] - i + 1, 1, i * 2 + 1, GOLD[3]); } } }
      if (n === 1) for (i = 0; i < 60; i++) { var u = 0.7 + i * 0.033, v = 1.35 + Math.sin(i * 0.2) * 0.35, p2 = pt(u, v, 15); R(g, p2[0], p2[1], 3, 2, lit ? (h2(i, 3) < 0.4 ? 0xfff4c0 : GOLD[2]) : MARB[1]); if (lit) P(g, p2[0] + 1, p2[1] + 2, 0x8ad0f0); }
      if (n === 2) { var lp = pt(1.02, 0.9, 38); disc(g, lp[0], lp[1], 5, 6, MARB[0]); disc(g, lp[0], lp[1], 3, 4, lit ? 0xffe08a : 0x3a4058); if (lit) { disc(g, lp[0], lp[1], 2, 2, 0xffffff); for (i = 0; i < 7; i++) { var s = pt(1.4 + i * 0.18, 1.2 - i * 0.03, 15); disc(g, s[0], s[1], 2, 1, 0xffe08a); } } }
      if (n === 3) { var a = pt(0.65, 1.75, 68), b = pt(1.75, 0.55, 68); for (i = 0; i <= 40; i++) { R(g, a[0] + (b[0] - a[0]) * i / 40 - 1, a[1] + (b[1] - a[1]) * i / 40 - 5, 3, 7, MARB[i % 9 === 0 ? 1 : 3]); } var cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 + 4; [-14, -7, 0, 7, 14].forEach(function (d, j) { var l = 10 + (j % 2) * 5, tilt = lit ? 7 : 0; for (var k = 0; k < l; k++) P(g, cx + d + tilt * k / l, cy + k, 0xd8c890); R(g, cx + d - 1 + tilt, cy + l, 4, 9, j === 2 ? GOLD[2] : 0x8ad0c0); R(g, cx + d - 1 + tilt, cy + l, 1, 9, 0xffffff); }); }
      return { c: o.c, ax: ax, ay: ay };
    });
  };

  HA.aerie = function (lit) {                                // the highest peak of all, far off; lit: a gold light at the top
    return once('aerie' + (lit ? 1 : 0), function () {
      var o = IA.cnv(240, 210), g = o.g, x, k; [[120, 184, 74], [62, 104, 52], [184, 118, 50]].forEach(function (p, j) { for (x = -p[2]; x <= p[2]; x++) { var t = 1 - Math.pow(Math.abs(x) / p[2], 1.35), tp = p[1] * t + (IA.fbm((x + j * 70) * 0.08, j) - 0.5) * 14 * t; if (tp < 2) continue; for (k = 0; k < tp; k += 2) { var sn = k > p[1] * 0.55 + (h2(x >> 1, j) * 16), c = sn ? (x < 0 ? 0xffffff : 0xdce6f6) : (x < -p[2] * 0.08 ? 0x8a9ac4 : 0x6a7aac); c = mix(c, 0xd6e0f2, 0.6 - k / p[1] * 0.6); P(g, p[0] + x, 204 - k, c); P(g, p[0] + x, 203 - k, c); } } });
      if (lit) { disc(g, 120, 32, 4, 4, GOLD[2]); disc(g, 120, 32, 2, 2, 0xffffff); [[0, -9], [0, 9], [-9, 0], [9, 0]].forEach(function (d) { R(g, 120 + d[0] - (d[0] ? 2 : 0), 32 + d[1] - (d[1] ? 2 : 0), d[0] ? 5 : 1, d[1] ? 5 : 1, GOLD[3]); }); }
      return { c: o.c, ax: 120, ay: 204 };
    });
  };
  HA.trout = function (f) { return once('trout' + f, function () { var o = IA.cnv(26, 18), g = o.g; disc(g, 13, 9, 8, 4, 0xb8ccec); disc(g, 13, 8, 7, 3, 0xe8f0fc); R(g, 9, 10, 9, 2, 0xffffff); for (var i = 0; i < 5; i++) P(g, 9 + i * 2, 7 + (i % 2), 0x8aa4d0); disc(g, 19, 8, 1, 1, 0x1a1420); R(g, 2, f ? 4 : 6, 4, 8 - f * 2, 0xc8d8f4); R(g, 11, 3, 5, 2, 0xc8d8f4); IA.outlinePx(o, 0x5a6a9a); return { c: o.c, ax: 13, ay: 9 }; }); };
  HA.cock = function (f) { return once('cock' + f, function () { var o = IA.cnv(28, 32), g = o.g, i; R(g, 13, 22, 2, 9, 0x4a4a5a); R(g, 5, 23, 18, 1, 0x4a4a5a); R(g, 21, 21, 1, 5, 0x4a4a5a); P(g, 22, 22, 0x4a4a5a); P(g, 22, 24, 0x4a4a5a); disc(g, 13, 15, 6, 5, 0xc85a2a); disc(g, 12, 14, 4, 3, 0xe88a3a); disc(g, 18, 9 - f, 3, 3, 0xe88a3a); R(g, 17, 3 - f, 2, 3, 0xd83a3a); R(g, 19, 4 - f, 2, 2, 0xd83a3a); P(g, 19, 8 - f, 0x1a1210); R(g, 21, 9 - f, 3, 1, 0xf4c838); R(g, 20, 11 - f, 1, 2, 0xd83a3a); for (i = 0; i < 6; i++) R(g, 7 - i, 13 - i * 1.4, 3, 5 - i * 0.4, [0x2a7a78, 0x3a9a98, 0x4a5a9a][i % 3]); R(g, 11, 19, 1, 4, 0xf4c838); R(g, 15, 19, 1, 4, 0xf4c838); IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 31 }; }); };
  HA.mouse = function (f, bang) { return once('tmouse' + f + (bang ? 'b' : ''), function () { var o = IA.cnv(30, 26), g = o.g, i; disc(g, 13, 19, 5, 3, 0x5a5a80); disc(g, 12, 18, 4, 2, 0x7a7aa4); disc(g, 18, 17, 3, 3, 0x7a7aa4); disc(g, 16, 13, 2, 2, 0xf0b8c0); disc(g, 20, 13, 2, 2, 0xf0b8c0); P(g, 19, 17, 0x1a1210); P(g, 22, 18, 0xf0b8c0); R(g, 10 + f, 22, 2, 1, 0xf0b8c0); R(g, 15 - f, 22, 2, 1, 0xf0b8c0); [[8, 18], [6, 16], [8, 15], [5, 12], [7, 11]].forEach(function (p) { R(g, p[0], p[1], 2, 2, 0xf4d040); }); if (bang) for (i = 0; i < 8; i++) { var a = i * 0.785; R(g, 14 + Math.cos(a) * 12, 13 + Math.sin(a) * 10, 2, 2, i % 2 ? 0xfff4a0 : 0xf4d040); } IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 23 }; }); };
  HA.bamboo = function () { return once('bamboo', function () { var o = IA.cnv(44, 78), g = o.g, i, k; for (i = 0; i < 6; i++) { var x = 8 + i * 5, h = 46 + h2(i, 2) * 22, ln = (h2(i, 5) - 0.5) * 8; for (k = 0; k < h; k++) { var xx = x + ln * k / h; R(g, xx, 74 - k, 3, 1, k % 11 === 0 ? 0x4a8a3a : 0x8ac05a); P(g, xx, 74 - k, k % 11 === 0 ? 0x3a7030 : 0xb8e080); } for (k = 0; k < 4; k++) { var ly = 74 - h + k * 9, d = k % 2 ? 1 : -1; for (var m = 0; m < 7; m++) R(g, x + ln + d * m + 1, ly + m * 0.6, 1, 2, m % 2 ? 0x4a9a4a : 0x6ab85a); } } IA.outlinePx(o, OUT); return { c: o.c, ax: 22, ay: 75 }; }); };
})();
