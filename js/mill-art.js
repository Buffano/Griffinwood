/* Griffinwood Village - js/mill-art.js  (v47)  Art for Mill Lane, the mole railway's new stops, and the running fountain
 * GW.MillArt: mill() the founders' stone watermill, wheel(f) its great wheel (4 frames), sluice(mark, open), grate(leafy), brake(off),
 *   sacks(), shaft(), rubble(), sign(), station() the little green-roofed shed by the village fountain, bell(), basinFull(f) the old town
 *   fountain running, vole(f, sneezed), snail(awake), water(o) the running mill race. All pictures { c, ax, ay } at half size, like
 *   js/under-art.js. All original. Needs js/island-art.js (IA.vox); js/under-art.js for the old basin.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var MA = (GW.MillArt = GW.MillArt || {});
  var IA = null, MEMO = {}, OUT = 0x1a120e;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function once(k, fn) { return MEMO[k] || (MEMO[k] = fn()); }
  (GW.artForget = GW.artForget || []).push(function () { MEMO = {}; });     // v52: let go of the copies when far-off maps are put away
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function P(g, x, y, c) { IA.R(g, Math.round(x), Math.round(y), 1, 1, c); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -Math.ceil(ry); y <= ry; y++) { var k = 1 - (y * y) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function h2(a, b) { return IA.h2(a, b); }
  function mix(a, b, t) { return IA.mix(a, b, t); }
  var STONE = [0x4a4240, 0x5e5550, 0x766c66, 0x8e847c, 0xa89e94], SLATE = [0x2e3a48, 0x3e4c5c, 0x526274, 0x6a7c8e, 0x8a9cac];
  var WOOD = [0x3a2414, 0x5a3a20, 0x7a5232, 0x9a6c44, 0xb88a5a], GREEN = [0x1e4a34, 0x2c6444, 0x3e8058, 0x589c70, 0x7cba8c], CREAM = [0xa8946c, 0xc8b48a, 0xe0d0a8, 0xf0e4c4, 0xfaf2dc];
  var GOLD = 0xe0bc54, IRON = 0x3a3a42;
  // a shaded colour from a five-step ramp: left faces mid, right faces darker, tops lighter
  function sh(ramp, face, d, hx, hy) { var i = (face === 'T' ? 3 : face === 'L' ? 2.4 : 1.3) + (d || 0), q = h2(hx, hy); if (q < 0.06) i += 0.7; else if (q > 0.95) i -= 0.7; return ramp[Math.max(0, Math.min(4, Math.round(i)))]; }

  // IA.vox with the pinholes on steep roofs filled in before the outline goes on
  function vx(o) {
    var out = o.outline; o.outline = false; var r = IA.vox(o), w = r.c.width, h = r.c.height, k = IA.cnv(w, h); k.g.drawImage(r.c, 0, 0);
    var id = k.g.getImageData(0, 0, w, h), d = id.data, src = new Uint8ClampedArray(d), x, y, q, n, D = [-4, 4, -w * 4, w * 4];
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { q = (y * w + x) * 4; if (src[q + 3]) continue; n = 0; var pick = -1; D.forEach(function (e) { if (src[q + e + 3]) { n++; pick = q + e; } }); if (n >= 3) { d[q] = src[pick] * 0.94; d[q + 1] = src[pick + 1] * 0.94; d[q + 2] = src[pick + 2] * 0.94; d[q + 3] = 255; } }
    k.g.putImageData(id, 0, 0); IA.outlinePx(k, out); return { c: k.c, ax: r.ax, ay: r.ay, w: w, h: h };
  }

  // ------------------------------------------------------------------ the founders' mill
  MA.mill = function () {
    ia(); return once('mill', function () {
      var A = 3.0, B = 2.4, WALL = 42, RH = 26, DA = 0.95;
      function roof(a) { return WALL + RH * (1 - Math.abs(a - A / 2) / (A / 2 + 0.14)); }
      function solid(a, b, z) {
        if (z < 0 || b < -0.1 || b > B + 0.1 || a < -0.14 || a > A + 0.14) return 0;
        if (z >= WALL - 5 && z < roof(a) && z >= roof(a) - 6) return 2;                                      // the roof, a slab with eaves
        if (a < 0 || a > A || b < 0 || b > B) return 0;
        if (z >= roof(a)) return 0;
        if (b > B - 0.07) {
          var r = Math.hypot((a - DA) * 19.6, Math.max(0, z - 15)); if (r < 7 && z < 22) return b > B - 0.05 ? 0 : 3;      // the arched door
          if (r < 9.4 && z < 25) return 6;
          if (Math.abs(a - DA) < 0.52 && z > 28 && z < 35) return 7;                                            // the carved panel over it
          if (Math.abs(a - 2.2) < 0.26 && z > 14 && z < 25) return 4;
          if (Math.hypot((a - A / 2) * 19.6, z - 50) < 5) return 4;                                             // a round window in the gable
        }
        if (a > A - 0.07 && Math.abs(b - 0.55) < 0.2 && z > 22 && z < 32) return 4;
        return 1;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) { var row = Math.floor(z / 6), al = face === 'R' ? b : a, col = Math.floor(al * 3.4 + (row % 2) * 0.5), e = z % 6 === 0 || ((al * 3.4 + (row % 2) * 0.5) % 1) < 0.07; if (z < 6 && h2(hx >> 1, hy >> 1) < 0.35) return face === 'R' ? 0x3a4e30 : 0x4e6a3c; return sh(STONE, face, (h2(col, row) - 0.5) * 1.1 - (e ? 0.9 : 0), hx, hy); }
        if (m === 2) { var k = Math.floor((A / 2 - Math.abs(a - A / 2)) * 11), sl = Math.floor(b * 7 + (k % 2) * 0.5); return sh(SLATE, top ? 'T' : face, (h2(sl, k) - 0.5) * 1.2 - (((b * 7 + (k % 2) * 0.5) % 1) < 0.12 ? 0.6 : 0), hx, hy); }
        if (m === 3) return z === 11 && a > DA + 0.18 && a < DA + 0.26 ? GOLD : (Math.floor((a - DA) * 26) % 3 === 0 ? WOOD[0] : WOOD[2]);
        if (m === 4) return (z % 5 === 0) ? WOOD[0] : [0xf0b850, 0xffe8a0];
        if (m === 6) return sh(STONE, face, 1.1, hx, hy);
        if (m === 7) { var q = Math.floor((a - DA + 0.52) * 9); return (z === 29 || z === 34) ? 0xc8a040 : ((q === 1 || q === 4 || q === 7) && z > 30 && z < 34) ? 0xc8a040 : CREAM[2]; }
        return STONE[2];
      }
      var o = vx({ a0: -0.2, a1: A + 0.2, b0: -0.15, b1: B + 0.15, zmax: WALL + RH + 2, solid: solid, color: color, outline: OUT });
      o.A = A; o.B = B; o.door = { a: DA, b: B }; o.top = WALL + RH; return o;
    });
  };
  // the great wheel, standing in the race against the mill's right wall; it turns in the b-z plane
  MA.wheel = function (f) {
    ia(); f = ((f || 0) % 4 + 4) % 4; return once('wheel' + f, function () {
      var RAD = 31, ZC = 26, N = 10, off = f / 4 * (Math.PI * 2 / N), W = 0.3;
      function solid(a, b, z) {
        if (z < -6 || Math.abs(a) > W + 0.08) return 0;
        var y = b * 19.6, dz = z - ZC, r = Math.hypot(y, dz); if (r > RAD + 3) return 0;
        if (r < 3.2) return 4; if (Math.abs(a) > W) return 0;
        var an = Math.atan2(dz, y) - off, st = Math.PI * 2 / N, k = an - Math.round(an / st) * st, perp = Math.abs(Math.sin(k)) * r;
        if (r > 21 && perp < 1.3 && Math.cos(k) > 0) return 2;                                                  // the paddles
        if (Math.abs(a) > W - 0.1) { if (r > 24.5 && r < 28.5) return 1; if (r < 25 && perp < 1.1 && Math.round(an / st) % 2 === 0) return 3; }   // rims and spokes
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z), wet = z < 8 ? -0.8 : 0;
        if (m === 4) return top ? 0x8a8a96 : IRON;
        if (z < 6 && m !== 3 && h2(hx >> 1, hy >> 1) < 0.3) return 0x4e6a3c;
        return sh(WOOD, face, (m === 2 ? 0.7 : m === 3 ? -0.3 : 0.3) + wet + (h2(Math.floor(z / 3), Math.floor(b * 6)) - 0.5) * 0.6, hx, hy);
      }
      return IA.vox({ a0: -0.42, a1: 0.42, b0: -1.8, b1: 1.8, zmin: -6, zmax: ZC + RAD + 4, solid: solid, color: color, outline: OUT });
    });
  };
  // a small sluice gate across the race: two posts, a beam and a board that slides up; a painted mark on a little shield
  var MARK = {
    sun: function (g, x, y) { disc(g, x, y, 2, 2, 0xf0b83a); [[0, -4], [0, 4], [-4, 0], [4, 0], [-3, -3], [3, 3], [-3, 3], [3, -3]].forEach(function (d) { P(g, x + d[0], y + d[1], 0xd88a30); }); },
    loaf: function (g, x, y) { disc(g, x, y, 4, 2, 0xa8642e); disc(g, x, y - 1, 3, 1, 0xd8984a); P(g, x - 2, y - 1, 0x7a4420); P(g, x, y - 1, 0x7a4420); P(g, x + 2, y - 1, 0x7a4420); },
    fish: function (g, x, y) { disc(g, x - 1, y, 4, 2, 0x3a7ab8); disc(g, x - 1, y - 1, 2, 0, 0x7ac0e8); R(g, x + 3, y - 1, 1, 3, 0x3a7ab8); R(g, x + 4, y - 2, 2, 2, 0x3a7ab8); R(g, x + 4, y + 1, 2, 2, 0x3a7ab8); P(g, x - 3, y, 0x1a1a1e); }
  };
  MA.sluice = function (mark, open) {
    ia(); return once('sluice' + mark + (open ? 1 : 0), function () {
      var o = IA.cnv(46, 66), g = o.g, i, up = open ? 14 : 0;                                                    // the gate runs along the a axis (down to the right, 2:1)
      function yy(x) { return 26 + x / 2; }
      for (i = 6; i < 38; i++) { var y = yy(i) - up; for (var k = 0; k < 15; k++) P(g, i, y + k, k === 0 ? WOOD[4] : (k % 5 === 4 ? WOOD[0] : (h2(i >> 2, k) < 0.2 ? WOOD[1] : WOOD[2]))); }
      [5, 37].forEach(function (x) { R(g, x, yy(x) - 23, 4, 40, WOOD[1]); R(g, x, yy(x) - 23, 1, 40, WOOD[3]); R(g, x - 1, yy(x) - 25, 6, 2, WOOD[3]); });
      for (i = 5; i < 41; i++) { R(g, i, yy(i) - 21, 1, 3, WOOD[1]); P(g, i, yy(i) - 21, WOOD[4]); }
      R(g, 22, yy(22) - 20, 2, 21 - up, IRON); disc(g, 22, yy(22) - 24, 3, 3, 0x8a6a2a); disc(g, 22, yy(22) - 24, 1, 1, GOLD);
      disc(g, 22, 10, 9, 8, WOOD[1]); disc(g, 22, 10, 8, 7, CREAM[3]); MARK[mark](g, 22, 10);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 22, ay: yy(22) + 13 };
    });
  };
  // the iron grate where the water tunnel ends: buried in old leaves, or clear
  MA.grate = function (leafy) {
    ia(); return once('grate' + (leafy ? 1 : 0), function () {
      var o = IA.cnv(48, 54), g = o.g, i, k; function yy(x) { return 16 + x / 2; }
      for (i = 4; i < 42; i++) { R(g, i, yy(i) - 6, 1, 2, 0x6a6a76); if (i % 4 < 2) R(g, i, yy(i) - 6, 1, 19, i % 4 ? IRON : 0x5a5a66); }
      if (leafy) for (k = 0; k < 190; k++) { var x = 4 + h2(k, 3) * 37, hh = h2(5, k), y = yy(x) + 13 - hh * (17 + 5 * Math.sin(x * 0.4)); R(g, x, y, 2 + (k % 2), 2, [0x8a4a20, 0xb06a28, 0xd0913a, 0x6a5a28, 0x9a3a20][k % 5]); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 23, ay: 40 };
    });
  };
  MA.brake = function (off) {
    ia(); return once('brake' + (off ? 1 : 0), function () {
      var o = IA.cnv(30, 34), g = o.g, i; R(g, 8, 24, 14, 6, STONE[2]); R(g, 8, 24, 14, 2, STONE[4]); R(g, 12, 18, 6, 7, IRON);
      for (i = 0; i < 18; i++) R(g, 14 + (off ? i * 0.55 : -i * 0.55), 19 - i, 2, 1, i % 6 === 0 ? 0x8a8a96 : 0x5a5a66);
      disc(g, off ? 24 : 5, 3, 2, 2, 0xc8402e); P(g, off ? 23 : 4, 2, 0xf09a80); IA.outlinePx(o, OUT); return { c: o.c, ax: 15, ay: 29 };
    });
  };
  MA.sacks = function () {
    ia(); return once('sacks', function () {
      var o = IA.cnv(50, 38), g = o.g; [[13, 27, 0], [28, 30, 1], [21, 17, 2], [38, 26, 3]].forEach(function (s) {
        disc(g, s[0], s[1], 8, 7, CREAM[1]); disc(g, s[0] - 1, s[1] - 1, 6, 5, CREAM[2]); R(g, s[0] - 3, s[1] - 10, 6, 4, CREAM[1]); R(g, s[0] - 3, s[1] - 7, 6, 1, 0x8a4a20); disc(g, s[0], s[1], 2, 2, 0xa8743a); P(g, s[0], s[1] - 3, 0xa8743a); P(g, s[0] + 3, s[1] - 1, 0xa8743a); });
      IA.outlinePx(o, OUT); return { c: o.c, ax: 25, ay: 35 };
    });
  };
  // the long wooden shaft from the mill roof up through the ceiling, to the windmill far above
  // up into the dark: the top h rows of a tall picture fade away to nothing
  function fade(g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gr; g.fillRect(0, 0, w, h); g.restore(); }
  MA.shaft = function (f) {
    ia(); return once('shaft' + (f ? 1 : 0), function () {
      var o = IA.cnv(12, 230), g = o.g, y; for (y = 0; y < 228; y++) { var b = ((y + (f ? 11 : 0)) % 22) < 3; R(g, 2, y, 8, 1, b ? IRON : WOOD[1]); R(g, 3, y, 3, 1, b ? 0x6a6a76 : WOOD[3]); if (!b && h2(y >> 2, f ? 4 : 2) < 0.3) P(g, 7, y, WOOD[0]); }
      IA.outlinePx(o, OUT); fade(g, 12, 120); return { c: o.c, ax: 6, ay: 228 };
    });
  };
  // the roots of the orchard far above: an apple tree, bottom half, coming down through the ceiling (n 0..3)
  MA.root = function (n) {
    ia(); return once('root' + n, function () {
      var H = 250, o = IA.cnv(66, H), g = o.g, y, i, C = [0x4a3626, 0x6a5038, 0x8a6c4c, 0xa88a64];
      function limb(x0, y0, x1, y1, w0, w1, bend) { for (var k = 0; k <= 110; k++) { var t = k / 110, x = x0 + (x1 - x0) * t + Math.sin(t * 3.14) * bend, yy = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t; R(g, x - w / 2, yy, Math.max(1, w), 3, C[1]); R(g, x - w / 2, yy, Math.max(1, w * 0.35), 3, C[2]); if (w > 3) R(g, x + w / 2 - 1, yy, 1, 3, C[0]); if (w > 5 && h2(k, n) < 0.3) R(g, x - w * 0.1, yy, 2, 1, C[3]); } }
      limb(33, 0, 33, 192, 9 + n, 12 + n, (n % 2 ? 4 : -4));
      [[-26, 238, -4], [-13, 245, 3], [2, 247, -2], [15, 244, 4], [27, 236, 5]].forEach(function (r, j) { limb(33, 188 + (j % 2) * 4, 33 + r[0], r[1] - h2(n, j) * 5, 7, 1.5, r[2]); });
      for (i = 0; i < 12; i++) { y = 40 + i * 13; var sd = i % 2 ? 1 : -1, len = 6 + h2(i, n) * 9; for (var k2 = 0; k2 < len; k2++) P(g, 33 + sd * (6 + k2), y + k2 * 0.8, C[1]); }
      IA.outlinePx(o, OUT); R(g, 24, 204, 18, 9, WOOD[1]); R(g, 25, 205, 16, 7, CREAM[3]); R(g, 27, 207, 11, 1, 0x7a4a2a); R(g, 27, 209, 7, 1, 0x7a4a2a);
      fade(g, 66, 110); return { c: o.c, ax: 33, ay: 243 };
    });
  };
  // a mole's vegetable bed: a planked box of dark earth; kind 0 turnips, 1 mushrooms, 2 something shy
  MA.bed = function (kind) {
    ia(); return once('bed' + kind, function () {
      var A = 2.6, B = 1.1;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || b < 0 || a > A || b > B) return 0; var e = Math.min(a, b, A - a, B - b); if (e < 0.09) return z < 8 ? 1 : 0; if (z < 6) return 2;
        var ca = (Math.floor(a / 0.42) + 0.5) * 0.42, cb = (Math.floor(b / 0.5) + 0.5) * 0.5; if (ca > A - 0.2 || cb > B - 0.1) return 0; var r = Math.hypot(a - ca, b - cb) * 19.6, k = h2(Math.floor(a / 0.42), Math.floor(b / 0.5) + kind * 7);
        if (kind === 0) { if (z < 9 && r < 2.6) return 3; return z < 14 + k * 4 && r < 1 + (z - 8) * 0.3 && h2(Math.floor(a * 30), Math.floor(b * 30)) < 0.6 ? 4 : 0; }
        if (kind === 1) { var top = 11 + k * 4; if (z < top && r < 1.2) return 5; return z >= top && z < top + 4 && r < 4 - (z - top) ? 6 : 0; }
        return z < 7 + k * 5 && r < 1 ? 4 : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z); if (m === 1) return sh(WOOD, top ? 'T' : face, 0, hx, hy); if (m === 2) return [0x2a1e16, 0x34261c, 0x3e2e22][Math.floor(h2(hx, hy) * 3)];
        if (m === 3) return top ? 0xb87ab0 : 0xe8dcd8; if (m === 4) return sh(GREEN, face, 0.6, hx, hy); if (m === 5) return 0xe8dcc0; return z > 14 && h2(hx, hy) < 0.2 ? 0xf8f0d8 : sh([0x7a2a20, 0x9a3a2a, 0xc05038, 0xd87050, 0xf09a78], face, 0.3, hx, hy);
      }
      return IA.vox({ a0: -0.05, a1: A + 0.05, b0: -0.05, b1: B + 0.05, zmax: 22, solid: solid, color: color, outline: OUT });
    });
  };
  MA.rubble = function () {
    ia(); return once('rubble', function () {
      var o = IA.cnv(50, 46), g = o.g, i; for (i = 0; i < 26; i++) { var row = Math.floor(i / 7), x = 9 + (i % 7) * 5 + (row % 2) * 2 + h2(i, 2) * 3, y = 38 - row * 8 - h2(2, i) * 3; if (Math.abs(x - 25) > 20 - row * 3) continue; disc(g, x, y, 4 + h2(i, 8) * 2, 4, STONE[1 + (i % 3)]); R(g, x - 2, y - 3, 3, 1, STONE[4]); }
      R(g, 23, 14, 2, 26, WOOD[1]); R(g, 13, 10, 22, 10, WOOD[1]); R(g, 14, 11, 20, 8, CREAM[3]); R(g, 16, 13, 16, 1, 0x7a4a2a); R(g, 18, 16, 12, 1, 0x7a4a2a);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 25, ay: 42 };
    });
  };
  MA.sign = function () {              // the finished sign, with a small gold star, and a much smaller note pinned under it
    ia(); return once('sign', function () {
      var o = IA.cnv(32, 38), g = o.g; R(g, 15, 14, 3, 22, WOOD[1]); R(g, 15, 14, 1, 22, WOOD[3]); R(g, 2, 3, 28, 12, WOOD[1]); R(g, 3, 4, 26, 10, CREAM[3]); R(g, 6, 7, 15, 2, 0x7a4a2a); R(g, 6, 11, 11, 1, 0xb89a6a);
      P(g, 25, 6, GOLD); R(g, 24, 7, 3, 2, GOLD); P(g, 23, 7, GOLD); P(g, 27, 7, GOLD); P(g, 24, 9, GOLD); P(g, 26, 9, GOLD); R(g, 12, 18, 9, 6, 0xfaf2dc); R(g, 13, 20, 6, 1, 0x9a8a6a); R(g, 13, 22, 4, 1, 0x9a8a6a);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 16, ay: 36 };
    });
  };
  // the running race: a see-through strip of moving water for u0..u1 (gx) and v0..v1 (gy); skip: [v0, v1] stays dry (the plank bridge)
  MA.water = function (o2, f) {
    ia(); return once('water' + f, function () {
      var x0 = Math.floor((o2.u0 - o2.v1) * 16), x1 = Math.ceil((o2.u1 - o2.v0) * 16), y0 = Math.floor((o2.u0 + o2.v0) * 8), y1 = Math.ceil((o2.u1 + o2.v1) * 8), W = x1 - x0, H = y1 - y0;
      var o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data;
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var X = x0 + x + 0.5, Y = y0 + y + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32; if (u < o2.u0 || u > o2.u1 || v < o2.v0 || v > o2.v1 || (v > o2.skip[0] && v < o2.skip[1])) continue;
        var e = Math.min(u - o2.u0, o2.u1 - u), s = Math.sin((v * 1.6 - f / 3) * Math.PI * 2 + Math.sin(u * 9) * 1.3), n = h2(Math.floor(u * 14), Math.floor((v - f * 0.21) * 5)), c = s > 0.82 && n > 0.35 ? 0xd8f0f8 : s > 0.45 ? 0x6ab4d8 : n > 0.75 ? 0x3a88b8 : 0x2e6c9c;
        if (e < 0.06) c = n > 0.5 ? 0xe8f8fc : 0x9ad0e8; if (v > o2.v1 - 1) c = mix(c, 0x120e0c, (v - o2.v1 + 1));
        var q = (y * W + x) * 4; d[q] = c >> 16 & 255; d[q + 1] = c >> 8 & 255; d[q + 2] = c & 255; d[q + 3] = 235;
      }
      o.g.putImageData(id, 0, 0); return { c: o.c, ax: -x0, ay: -y0 };
    });
  };
  // the old town fountain, running for the first time in three hundred years
  MA.basinFull = function (f) {
    ia(); return once('basinfull' + f, function () {
      var B = GW.UnderArt.basin(), o = IA.cnv(B.c.width, B.c.height), g = o.g, i, k; g.drawImage(B.c, 0, 0);
      var ox = B.ax - 45, oy = B.ay - 52;
      disc(g, 45 + ox, 40 + oy, 34, 11, 0x2e6c9c); disc(g, 45 + ox, 41 + oy, 29, 8, 0x3a88b8);
      for (i = 0; i < 26; i++) { var an = i * 2.4 + f, r = 0.35 + h2(i, f) * 0.6; R(g, 45 + ox + Math.cos(an) * 32 * r, 40 + oy + Math.sin(an) * 10 * r, 3 + (i % 3), 1, i % 3 ? 0x6ab4d8 : 0xd8f0f8); }
      g.drawImage(B.c, 36 + ox, 2 + oy, 18, 38, 36 + ox, 2 + oy, 18, 38);
      for (k = -2; k <= 2; k++) { if (!k) continue; for (i = 0; i < 16; i++) { var x = 45 + k * i * 0.75, y = 9 - i * 0.7 + i * i * 0.17; if ((i + f * 2) % 5 < 4) R(g, x + ox, y + oy, 1, 2, (i + f) % 3 ? 0x9ad0e8 : 0xf0fafe); } }
      [[-23, 0], [-12, 5], [12, 5], [23, 0]].forEach(function (s, j) { R(g, 45 + ox + s[0] - 2 - ((j + f) % 2), 39 + oy + s[1], 5 + ((j + f) % 2) * 2, 1, 0xf0fafe); });
      return { c: o.c, ax: B.ax, ay: B.ay };
    });
  };

  // ------------------------------------------------------------------ the village station: a little green-roofed shed, its cart mouth, a clock
  MA.station = function () {
    ia(); return once('station', function () {
      var A = 1.95, B = 1.15, WALL = 30, RH = 17, MO = 1.2;
      function roof(b) { return WALL + RH * (1 - Math.abs(b - B / 2) / (B / 2 + 0.16)); }
      function solid(a, b, z) {
        if (z < 0 || a < -0.12 || a > A + 0.12 || b < -0.16 || b > B + 0.16) return 0;
        var rf = roof(b); if (z >= WALL - 4 && z < rf && z >= rf - 5) return 2;
        if (a < 0 || a > A || b < 0 || b > B || z >= rf) return 0;
        if (b > B - 0.3) { var r = Math.hypot((a - MO) * 19.6, Math.max(0, z - 10)); if (r < 8.6 && z < 20) return b > B - 0.26 ? 0 : 3; if (r < 10.4 && z < 22 && b > B - 0.06) return 6; }
        if (b > B - 0.07 && Math.abs(a - 0.38) < 0.17 && z > 12 && z < 22) return 4;
        if (a > A - 0.07 && Math.hypot((b - B / 2) * 19.6, z - 30) < 6) return Math.hypot((b - B / 2) * 19.6, z - 30) < 4.8 ? 7 : 8;   // the clock
        if (a > A - 0.07 && Math.abs(b - B / 2) < 0.22 && z > 7 && z < 17) return 4;
        return z < 5 ? 5 : 1;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z), al = face === 'R' ? b : a;
        if (m === 1) { if (z === 5 || z === 23 || al < 0.06 || al > (face === 'R' ? B : A) - 0.06) return sh(WOOD, face, 0, hx, hy); return sh(CREAM, face, 0.3 + (h2(hx, hy) - 0.5) * 0.5, hx, hy); }
        if (m === 2) { var k = Math.floor((B / 2 - Math.abs(b - B / 2)) * 13), s = a * 8 + (k % 2) * 0.5; return sh(GREEN, top ? 'T' : face, (h2(Math.floor(s), k) - 0.5) * 1.1 - ((s % 1) < 0.14 ? 0.7 : 0), hx, hy); }
        if (m === 3) { if (z < 3 && Math.abs(Math.abs(a - MO) - 0.18) < 0.04) return 0x8a8a96; return z < 4 ? 0x2e221a : 0x140e0a; }
        if (m === 4) return (z % 5 === 0) ? WOOD[1] : [0xf0c868, 0xffe8a0];
        if (m === 5) return sh(STONE, face, (h2(Math.floor(al * 6), Math.floor(z / 3)) - 0.5) * 1.2 + 0.6, hx, hy);
        if (m === 6) return sh(STONE, face, 1.4, hx, hy);
        if (m === 7) return (Math.abs(b - B / 2) < 0.03 && z >= 30) || (z === 30 && b < B / 2) ? 0x2a1a10 : 0xfaf2dc;
        return GOLD;
      }
      var o = vx({ a0: -0.18, a1: A + 0.18, b0: -0.2, b1: B + 0.2, zmax: WALL + RH + 2, solid: solid, color: color, outline: 0x2b2140 });
      o.A = A; o.B = B; return o;
    });
  };
  MA.bell = function () {
    ia(); return once('bell', function () {
      var o = IA.cnv(16, 38), g = o.g; R(g, 3, 5, 2, 31, WOOD[1]); R(g, 3, 5, 1, 31, WOOD[3]); R(g, 2, 34, 5, 2, STONE[2]); R(g, 3, 4, 10, 2, IRON); R(g, 10, 6, 1, 2, IRON); disc(g, 10, 10, 3, 3, GOLD); R(g, 6, 12, 9, 2, 0xb88a20); P(g, 9, 8, 0xfff0a0); P(g, 10, 15, 0x5a4010);
      IA.outlinePx(o, 0x2b2140); return { c: o.c, ax: 4, ay: 36 };
    });
  };

  // ------------------------------------------------------------------ creatures
  MA.vole = function (f, brown) {
    ia(); return once('vole' + f + (brown ? 'b' : ''), function () {
      var o = IA.cnv(18, 13), g = o.g, C = brown ? [0x6a4a30, 0x8a6442] : [0xd8d0c0, 0xf6f0e4]; disc(g, 8, 8 - f, 5, 4, C[0]); disc(g, 8, 7 - f, 4, 3, C[1]); disc(g, 13, 8 - f, 3, 2, C[1]); R(g, 11, 4 - f, 2, 2, C[0]); P(g, 14, 7 - f, 0x1a1210); P(g, 16, 8 - f, 0xe8a0a8); R(g, 1, 9, 3, 1, 0xe8a0a8); R(g, 6, 11, 2, 1, 0xe8a0a8); R(g, 11, 11, 2, 1, 0xe8a0a8);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 12 };
    });
  };
  MA.snail = function (awake) {
    ia(); return once('snail' + (awake ? 1 : 0), function () {
      var o = IA.cnv(18, 14), g = o.g; R(g, 2, 10, 13, 2, 0x9ac0a8); disc(g, 7, 6, 4, 4, 0x3a7ab8); disc(g, 7, 6, 2, 2, 0x7ac0e8); P(g, 7, 6, 0x1e4a78); if (awake) { R(g, 13, 7, 2, 4, 0x9ac0a8); P(g, 13, 5, 0x9ac0a8); P(g, 15, 5, 0x9ac0a8); P(g, 13, 4, 0x1a1210); P(g, 15, 4, 0x1a1210); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 12 };
    });
  };
})();
