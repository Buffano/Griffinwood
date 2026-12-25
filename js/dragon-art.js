/* Griffinwood Village - js/dragon-art.js  (v53)  Art for Embermarch, the dragons' country
 * GW.DragonArt.fly(f, riders)  Mother Moss properly grown, flying (faces right, 4 frames): what everybody took for a shawl is her wings
 *   hill(k, awake)  a dragon asleep under the grass, 0..2; hollow(): the way in under a wing
 *   thim(id, pose, f)  the Thimblings (THIM: nib, tansy, fenn, button and three hands); kitchen(), scale(), pancake(), comb(), dandelion(blown),
 *   seed(), post(), tuft(k), bag(), trowel(), specs(), mountains(), cricket(f), vole(f), lark(f). All { c, ax, ay } at half size. Original art.
 * Smudge and the other baby dragons are GW.Creatures.dragonling(id, f); Mother Moss is GW.Creatures.mossFrame(f): one drawing each.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), DA = (GW.DragonArt = {}), IA = null, MEMO = {}, OUT = 0x2b2140;
  function once(k, fn) { if (!IA) IA = GW.IslandArt; return MEMO[k] || (MEMO[k] = fn()); }
  (GW.artForget = GW.artForget || []).push(function () { MEMO = {}; });
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function P(g, x, y, c) { IA.R(g, Math.round(x), Math.round(y), 1, 1, c); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -Math.ceil(ry); y <= ry; y++) { var k = 1 - (y * y) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function h2(a, b) { return IA.h2(a, b); }
  function done(o, ax, ay, x) { IA.outlinePx(o, OUT); return Object.assign({ c: o.c, ax: ax, ay: ay }, x || {}); }

  // ------------------------------------------------------------------ Mother Moss, properly grown
  var M0 = 0x6fae55, MD = 0x4a8446, ML = 0xa3d36f, BE = 0xe8e0a0, WI = 0xb28be0, WD = 0x8161bd, WL = 0xd7bdf4, GO = 0xf0c24c, CR = 0xf4ecd0, SK = 0x9c6246, SD = 0x734330;
  function drawFly(b, f, riders) {
    var a = [-1, -0.25, 0.75, -0.1][f % 4], bob = [1, 0, -1, 0][f % 4], i, x, y;
    function wing(sx, sy, c, cd, cl, k) {              // shoulder, elbow, tip, then the scalloped edge back to her side
      var Q = [ { e: [10, -30], t: [-30, -46], s: [[-31, -22], [-24, -30], [-22, -10], [-17, -17], [-16, 2]] }, { e: [6, -20], t: [-46, -22], s: [[-41, -4], [-33, -12], [-28, 1], [-22, -6], [-17, 5]] },
        { e: [-2, 17], t: [-40, 32], s: [[-30, 25], [-29, 17], [-20, 21], [-19, 12], [-14, 10]] }, { e: [6, -14], t: [-46, -10], s: [[-41, 5], [-33, -4], [-28, 7], [-22, 0], [-17, 7]] } ][f % 4];
      function at(q) { return [sx + q[0], sy + q[1]]; } var E = at(Q.e), T = at(Q.t), pts = [[sx + 7, sy + 1], E, T].concat(Q.s.map(at), [[sx - 4, sy + 7]]); b.part();
      b.poly(pts, function (X, Y) { return (X + Y * 2) % 9 === 0 ? cl : (X * 2 - Y) % 17 === 0 ? cd : c; });
      [[sx + 6, sy, E[0], E[1]], [E[0], E[1], T[0], T[1]]].forEach(function (l) { b.line(l[0], l[1], l[2], l[3], M0, true); b.line(l[0], l[1] + 1, l[2], l[3] + 1, MD, true); }); [0, 2, 4].forEach(function (n) { var z = at(Q.s[n]); b.line(E[0], E[1] + 1, z[0], z[1], cd, true); });
      if (k) { b.px(E[0], E[1] - 1, CR); b.px(E[0] + 1, E[1] - 2, CR); }
    }
    wing(86, 46 + bob, WD, 0x5f4596, 0x9c7cd0, 0);
    b.part(); for (i = 0; i <= 26; i++) { x = 52 - i * 1.8; y = 58 + bob + Math.sin(i * 0.28 + f * 0.8) * (2 + i * 0.16); b.ell(x, y, 8 - i * 0.24, 7 - i * 0.22, i % 3 === 2 ? MD : M0); }
    b.part(); b.poly([[6, y - 1], [-0, y - 8], [2, y + 1], [0, y + 8], [8, y + 3]], 0x8fd35a);
    b.part(); b.ell(74, 57 + bob, 30, 15, function (X, Y, dx, dy) { return dy < -0.55 ? ML : dy > 0.35 ? BE : (X * 3 + Y * 5) % 17 === 0 ? MD : M0; });
    b.part(); b.ell(54, 58 + bob, 13, 14, function (X, Y) { return (X + Y) % 6 === 0 ? SD : SK; }); for (y = 46; y < 71; y += 2) b.px(66 - Math.abs(y - 58) * 0.25, y + bob, 0xc68a62);
    b.part(); b.ell(62, 71 + bob, 5, 3.4, MD); b.ell(56, 72 + bob, 5, 3.4, M0); b.part(); b.ell(88, 71 + bob, 5, 3, MD); b.ell(94, 70 + bob, 5, 3, M0); [52, 55, 58, 95, 98].forEach(function (q) { b.px(q, 74 + bob, CR); });
    b.part(); for (i = 0; i < 8; i++) b.ell(98 + i * 2.6, 50 - i * 2.5 + bob, 9 - i * 0.35, 8 - i * 0.25, i % 3 === 1 ? MD : M0);
    for (i = 0; i < 9; i++) { b.part(); b.poly([[54 + i * 7, 45 + bob - (i > 5 ? (i - 5) * 4 : 0) + (i < 2 ? 3 - i : 0)], [57 + i * 7, 39 + bob - (i > 5 ? (i - 5) * 4 : 0)], [60 + i * 7, 45 + bob - (i > 5 ? (i - 5) * 4 : 0)]], 0x8fd35a); }
    // head, horns, moss, and the traveling spectacles
    b.part(); b.poly([[116, 20 + bob], [106, 11 + bob], [109, 20 + bob]], CR); b.part(); b.ell(121, 27 + bob, 12, 10, M0); b.ell(118, 20 + bob, 7, 3, ML); b.part(); b.poly([[121, 18 + bob], [113, 7 + bob], [116, 19 + bob]], CR);
    b.part(); b.ell(133, 31 + bob, 9, 6.5, ML); b.px(139, 28 + bob, OUT); b.px(136, 28 + bob, OUT); b.line(128, 35 + bob, 137, 35 + bob, MD, true); b.px(127, 34 + bob, MD); b.px(119, 32 + bob, 0xf8a8b8); b.px(120, 32 + bob, 0xf8a8b8);
    b.part(); b.ell(126, 24 + bob, 5.4, 5.4, GO); b.ell(126, 24 + bob, 3.9, 3.9, 0xe8fbff); b.rect(126, 23 + bob, 2, 3, OUT); b.px(124, 22 + bob, 0xffffff); b.line(120, 24 + bob, 112, 22 + bob, GO, true); b.rect(131, 24 + bob, 2, 1, GO);
    // the very large scarf
    b.part(); for (i = 0; i < 46; i++) { x = 108 - i * 2; y = 41 + bob - i * 0.42 + Math.sin(i * 0.22 + f * 1.57) * (1 + i * 0.12); b.rect(x - 1, y - 3, 3, 7, Math.floor(i / 4) % 2 ? 0xe85a6a : 0xfff0d8); }
    b.part(); b.ell(108, 41 + bob, 7, 6, function (X) { return Math.floor(X / 3) % 2 ? 0xe85a6a : 0xfff0d8; });
    if (riders) {                                      // Smudge, and you
      b.part(); b.ell(83, 38 + bob, 5, 3.6, 0x6cc08a); b.ell(88, 34 + bob, 3.6, 3, 0x6cc08a); b.px(89, 33 + bob, OUT); b.px(91, 35 + bob, 0x3f8a5c); b.px(86, 31 + bob, CR); b.px(88, 30 + bob, CR); b.ell(81, 36 + bob, 2.6, 2, 0xb79be0);
      b.part(); b.rect(70, 34 + bob, 6, 8, 0x3f6ac0); b.rect(69, 37 + bob, 2, 5, 0x2f4f98); b.part(); b.rect(71, 29 + bob, 5, 5, 0xf6d0a8); b.rect(70, 27 + bob, 7, 3, 0x7a4a2a); b.rect(70, 29 + bob, 1, 3, 0x7a4a2a); b.px(75, 31 + bob, OUT); b.rect(75, 36 + bob, 4, 2, 0x3f6ac0);
    }
    wing(82, 47 + bob, WI, WD, WL, 1);
  }
  DA.fly = function (f, riders) { return once('fly' + (f % 4) + (riders ? 1 : 0), function () { var A = GW.Creatures._sheet(146, 124, 1, function (b) { var q = Object.create(b); ['set', 'px'].forEach(function (m) { q[m] = function (x, y, c) { b[m](x, y + 24, c); return q; }; }); drawFly(q, f, riders); }, 74, 82); return { c: A.c, ax: 74, ay: 82 }; }); };

  // ------------------------------------------------------------------ the hills
  var GR = [0x7a6428, 0xa8842e, 0xcda23c, 0xe6c057, 0xf6da80, 0xfff0b4], GG = [0x5a6a30, 0x7a8a3a, 0x9aa848];
  DA.GR = GR;
  var H = [ // body humps [x, height, half width], head [x, y, rx, ry]
    { w: 250, hump: [[92, 74, 74], [150, 58, 54], [46, 30, 40]], head: [206, 26, 32, 21], tail: 1, name: 'Old Hummock' },
    { w: 230, hump: [[84, 60, 66], [136, 50, 50]], head: [186, 24, 29, 19], tail: 1, name: 'The Long One' },
    { w: 200, hump: [[88, 82, 70]], head: [160, 24, 27, 18], tail: 0, name: 'Duvet' }
  ];
  DA.HILLS = H;
  DA.hill = function (k) {
    return once('hill' + k, function () {
      var q = H[k], o = IA.cnv(q.w, 118), g = o.g, base = 104, x, y, i, tops = [];
      for (x = 4; x < q.w - 4; x++) {
        var t = 0, sl = 0, sw = 0; q.hump.forEach(function (h) { var d = (x - h[0]) / h[2]; if (Math.abs(d) < 1) { var z = h[1] * Math.pow(1 - d * d, 0.62), ww = Math.pow(z, 6); t = Math.max(t, z); sl += d * ww; sw += ww; } }); if (sw) sl /= sw;
        var hd = (x - q.head[0]) / q.head[2], hz = Math.abs(hd) < 1 ? q.head[1] + q.head[3] * Math.sqrt(1 - hd * hd) - 6 : 0, kh = Math.max(0, Math.min(1, (hz - t + 9) / 18)); tops[x] = Math.max(t, hz); sl = sl * (1 - kh) + hd * kh; if (tops[x] <= 1) continue;
        var bot = base + 8 * Math.sqrt(Math.max(0, 1 - Math.pow((x - q.w / 2) / (q.w / 2 - 3), 2)));
        for (y = Math.round(base - tops[x]); y < bot; y++) {
          var dn = (y - base + tops[x]) / (tops[x] + 8), n = IA.fbm(x * 0.09 + k * 7, y * 0.16), s = 4.4 - dn * 2.6 - sl * 1.5 + (n - 0.5) * 2.4; if (((x * 2 + y * 3 + Math.floor(n * 9) * 5) % 11) < 2) s -= 0.8; if (h2(x, y) < 0.05) s += 1.1;
          var c = GR[Math.max(0, Math.min(5, Math.round(s)))]; if (dn > 0.72 && n > 0.5) c = GG[Math.max(0, Math.min(2, Math.round(s)))]; R(g, x, y, 1, 1, c);
        }
      }
      function top(xx) { return base - (tops[Math.round(xx)] || 0); }
      // where the back stops being a hill: standing stones down the spine, a folded wing, a tail
      for (i = 0; i < 11; i++) { x = q.hump[0][0] - q.hump[0][2] * 0.78 + i * (q.head[0] - q.hump[0][0] + q.hump[0][2] * 0.62) / 11; var sh = 6 + 7 * Math.sin((i + 0.6) / 11 * Math.PI); y = top(x) + 2; for (var j = 0; j < sh; j++) R(g, x - (sh - j) / 4 - 0.5, y - j, Math.max(1, (sh - j) / 2), 1, j % 5 === 0 ? 0xb8a888 : j > sh - 3 ? 0xfff6dc : 0xe4d6b4); R(g, x - 2, y, 4, 1, GG[1]); }
      var wx = q.hump[0][0] + 6, wy = top(q.hump[0][0]) + 22; for (i = 0; i < 46; i++) { var yy = wy + Math.sin(i / 46 * Math.PI) * -10 + i * 0.5; R(g, wx - 24 + i, yy, 2, 2, GR[0]); R(g, wx - 24 + i, yy + 2, 2, 1, GR[5]); if (i % 11 === 5) for (j = 0; j < 24 - i * 0.2; j++) P(g, wx - 24 + i - j * 0.35, yy + 3 + j, GR[1]); }
      if (q.tail) for (i = 0; i < 40; i++) { var a = 0.2 + i * 0.045, tx = 44 - Math.cos(a) * 34 + i * 0.7, ty = base - 6 + Math.sin(a * 1.4) * 12; disc(g, tx, ty, 7 - i * 0.13, 5 - i * 0.09, GR[2 + ((i >> 2) & 1)]); R(g, tx - 3, ty - 4 + i * 0.08, 5, 1, GR[5]); }
      // the face, very fast asleep
      var hx = q.head[0], hy = base - q.head[1] + 1; disc(g, hx + q.head[2] - 9, hy + 13, 13, 9, GR[3]); disc(g, hx + q.head[2] - 10, hy + 10, 11, 6, GR[4]); R(g, hx + q.head[2] - 5, hy + 7, 2, 2, GR[0]); R(g, hx + q.head[2] + 1, hy + 9, 2, 2, GR[0]);
      for (i = 0; i < 13; i++) R(g, hx - 1 + i, hy + 2 + Math.sin(i / 12 * Math.PI) * 4, 1, 2, 0x5a3e1c); [2, 6, 10].forEach(function (e) { R(g, hx - 1 + e, hy + 6 + (e === 6 ? 1 : 0), 1, 2, 0x5a3e1c); });
      for (i = 0; i < 16; i++) P(g, hx + q.head[2] - 18 + i, hy + 18 + Math.sin(i / 15 * Math.PI) * 2, 0x5a3e1c);
      [[-12, 13], [-3, 11]].forEach(function (e) { for (j = 0; j < e[1]; j++) R(g, hx + e[0] - j * 0.8, top(hx + e[0]) + 2 - j, Math.max(1, 5 - j * 0.35), 1, j % 4 === 0 ? 0xb8a888 : 0xf4ecd0); });
      for (i = 0; i < 46; i++) { x = 10 + h2(i, k + 3) * (q.w - 20); if (!tops[Math.round(x)]) continue; y = top(x) + 6 + h2(i, k + 5) * (tops[Math.round(x)] - 4); R(g, x, y, 2, 2, [0xfff6e0, 0xe85a5a, 0x7ab0e8][i % 3]); P(g, x, y, 0xfff0a0); }
      return done(o, q.w / 2, base + 2, { nose: [hx + q.head[2] - 2 - q.w / 2, hy + 7 - base - 2], top: Math.max.apply(null, q.hump.map(function (h) { return h[1]; })) });
    });
  };
  DA.hollow = function () { return once('hollow', function () { var o = IA.cnv(44, 40), g = o.g, i; for (i = 0; i < 30; i++) { var w = 15 * Math.sqrt(1 - Math.pow((29 - i) / 30, 2)); R(g, 22 - w, 6 + i, w * 2, 1, i < 8 ? 0x3a2434 : 0x4a2e38); } disc(g, 22, 33, 11, 4, 0xe89a50); disc(g, 22, 33, 7, 2.5, 0xffd890); for (i = 0; i < 26; i++) { var a = Math.PI + i / 25 * Math.PI; R(g, 22 + Math.cos(a) * 17 - 1, 36 + Math.sin(a) * 30, 3, 4, i % 3 ? WI : WD); } R(g, 4, 34, 3, 4, CR); R(g, 37, 34, 3, 4, CR); return done(o, 22, 38); }); };

  // ------------------------------------------------------------------ the Thimblings
  DA.THIM = {
    nib: { hat: [0x9aa6b8, 0xd8e0ec, 0x68748a], coat: 0xb8503a, skin: 0xe8b48a, hair: 0x8a8a94, name: 'Nib', role: 'Head of Combing (Thimbling)' },
    tansy: { hat: [0xc8924a, 0xf4d08a, 0x8a5c28], coat: 0x4a8a5a, skin: 0xa86a48, hair: 0x3a2420, apron: 0xfff4e0, name: 'Tansy', role: 'Makes the breakfast (Thimbling)' },
    fenn: { hat: [0xb87058, 0xe8a888, 0x7a4436], coat: 0x3f6ac0, skin: 0xf6d0b0, hair: 0xc86a2a, name: 'Fennimore', role: 'Keeps the lookout (Thimbling)' },
    button: { hat: [0xd8b0c8, 0xf8dcec, 0x9a7088], coat: 0x7a5ab0, skin: 0xd89a70, hair: 0xf4f0f0, name: 'Grandmother Button', role: 'The oldest Thimbling' },
    h1: { hat: [0x9aa6b8, 0xd8e0ec, 0x68748a], coat: 0xd8a03a, skin: 0xe8b48a, hair: 0x4a3020 }, h2: { hat: [0xc8924a, 0xf4d08a, 0x8a5c28], coat: 0x5a9ab0, skin: 0x8a5438, hair: 0x2a1a18 }, h3: { hat: [0x9aa6b8, 0xd8e0ec, 0x68748a], coat: 0xc06a8a, skin: 0xf6d0b0, hair: 0xe8c060 }
  };
  DA.thim = function (id, pose, f) {
    return once('th' + id + pose + f, function () {
      var T = DA.THIM[id], o = IA.cnv(20, 26), g = o.g, b = pose === 'idle' && f ? 1 : 0, st = pose === 'walk' ? (f ? 1 : -1) : 0, i;
      R(g, 7 + (st > 0 ? 1 : 0), 21, 2, 3, 0x4a3020); R(g, 11 - (st < 0 ? 1 : 0), 21, 2, 3, 0x4a3020);
      R(g, 6, 14 + b, 8, 8 - b, T.coat); R(g, 12, 14 + b, 2, 8 - b, IA.mix(T.coat, 0x201838, 0.35)); if (T.apron) { R(g, 7, 16 + b, 5, 5, T.apron); } else R(g, 9, 15 + b, 1, 6, IA.mix(T.coat, 0xffffff, 0.45));
      R(g, 4, 15 + b, 2, 4, T.coat); R(g, 14, (pose === 'wave' ? 10 + f * 2 : 15) + b, 2, 4, T.coat); R(g, 4, 19 + b, 2, 1, T.skin); R(g, 14, pose === 'wave' ? 9 + f * 2 : 19 + b, 2, 1, T.skin);
      R(g, 6, 8 + b, 8, 6, T.skin); R(g, 5, 9 + b, 1, 4, T.hair); R(g, 14, 9 + b, 1, 4, T.hair); R(g, 7, 10 + b, 1, 2, OUT); R(g, 12, 10 + b, 1, 2, OUT); R(g, 9, 12 + b, 2, 1, 0xb85a50); P(g, 6, 12 + b, 0xf09a8a); P(g, 13, 12 + b, 0xf09a8a);
      R(g, 5, 7 + b, 10, 2, T.hat[2]); R(g, 6, 2 + b, 8, 5, T.hat[0]); R(g, 7, 1 + b, 6, 1, T.hat[1]); R(g, 6, 3 + b, 2, 4, T.hat[1]); for (i = 0; i < 6; i++) P(g, 9 + (i % 3) * 2 - (i > 2 ? 1 : 0), 3 + b + (i > 2 ? 2 : 0), T.hat[2]);
      return done(o, 10, 24);
    });
  };

  // ------------------------------------------------------------------ what they have built
  DA.scale = function () { // a dropped scale, stood on its edge, with a front door in it
    return once('scale', function () {
      var o = IA.cnv(104, 104), g = o.g, x, y; for (y = 0; y < 88; y++) { var t = y / 88, w = 44 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, t * 1.25), 2))) * (t > 0.8 ? 1 : 1); for (x = -w; x <= w; x++) { var r = Math.hypot(x / 44, (y - 96) / 92), k = r * 9, c = IA.mix(0x3f8a7a, 0x8ad8b8, 0.5 - x / (w + 1) * 0.42 - t * 0.12); if (k % 1 < 0.22) c = IA.mix(c, 0x1e4a5a, 0.45); else if (k % 1 < 0.36) c = IA.mix(c, 0xf0fff0, 0.4); if (h2(x + 90, y) < 0.04) c = IA.mix(c, WL, 0.7); R(g, 52 + x, 10 + y, 1, 1, c); } }
      for (y = 0; y < 8; y++) R(g, 8 + y, 96 + y / 2, 88 - y * 2, 1, y < 3 ? GR[3] : GR[1]);
      for (y = 0; y < 26; y++) { var dw = y < 8 ? 8 * Math.sqrt(1 - Math.pow((8 - y) / 8.5, 2)) : 8; R(g, 52 - dw - 2, 70 + y, dw * 2 + 5, 1, 0x5a3a20); if (y > 2) R(g, 52 - dw, 70 + y, dw * 2 + 1, 1, y % 7 === 0 ? 0x8a3a30 : 0xc85a48); } R(g, 57, 84, 2, 2, GO);
      [[30, 56], [74, 56], [52, 38]].forEach(function (p) { disc(g, p[0], p[1], 6, 6, 0x5a3a20); disc(g, p[0], p[1], 4, 4, 0xffe090); R(g, p[0], p[1] - 4, 1, 9, 0x5a3a20); R(g, p[0] - 4, p[1], 9, 1, 0x5a3a20); }); R(g, 68, 6, 7, 16, 0x9a5a48); R(g, 67, 5, 9, 3, 0xc88068); disc(g, 38, 92, 5, 4, GG[1]); disc(g, 68, 93, 6, 4, GG[2]); P(g, 66, 90, 0xe85a5a); P(g, 70, 91, 0xfff6e0);
      return done(o, 52, 98, { door: { dx: 0, dy: -14 }, smoke: { dx: 19, dy: -94 } });
    });
  };
  DA.kitchen = function () { // a dragon's teapot, lying about, with windows
    return once('kitchen', function () {
      var o = IA.cnv(150, 104), g = o.g, i, C = [0x7a3a24, 0xa8542e, 0xd07a42, 0xeca468, 0xffd0a0]; for (i = 0; i < 40; i++) { var a = -1.2 + i / 39 * 2.5; disc(g, 116 + Math.cos(a) * 18, 58 + Math.sin(a) * 26, 4, 4, C[i > 20 ? 0 : 1]); }
      for (i = 0; i < 34; i++) disc(g, 38 - i * 0.85, 62 - i * 1.05, 7 - i * 0.1, 6 - i * 0.08, C[2 + (i & 1)]); disc(g, 10, 27, 6, 3, C[0]);
      for (var y = -36; y <= 34; y++) { var w = 46 * Math.sqrt(1 - Math.pow(y / 38, 2)); for (var x = -w; x <= w; x++) { var s = 2.5 - x / 46 * 1.5 - y / 38 * 1.1; if (Math.abs(y + 14) < 1.5 || Math.abs(y - 18) < 1) s -= 1; if (h2(x + 60, y + 60) < 0.05) s += 0.7; R(g, 74 + x, 60 + y, 1, 1, C[Math.max(0, Math.min(4, Math.round(s)))]); } }
      disc(g, 74, 25, 25, 5, C[0]); disc(g, 74, 23, 24, 5, C[3]); disc(g, 74, 21, 14, 3, C[4]); disc(g, 74, 14, 6, 6, C[1]); disc(g, 72, 12, 3, 3, C[4]);
      for (i = 0; i < 28; i++) { var dw = i < 9 ? 9 * Math.sqrt(1 - Math.pow((9 - i) / 9.5, 2)) : 9; R(g, 74 - dw - 2, 66 + i, dw * 2 + 5, 1, 0x3a2418); if (i > 2) R(g, 74 - dw, 66 + i, dw * 2 + 1, 1, i % 7 === 0 ? 0x3a6a5a : 0x5a9a80); } R(g, 80, 82, 2, 2, GO);
      [[48, 58], [100, 58], [74, 46]].forEach(function (p) { disc(g, p[0], p[1], 6, 6, 0x3a2418); disc(g, p[0], p[1], 4, 4, 0xffe090); R(g, p[0], p[1] - 4, 1, 9, 0x3a2418); R(g, p[0] - 4, p[1], 9, 1, 0x3a2418); }); for (i = 0; i < 14; i++) disc(g, 34 + i * 6, 95 + (i % 2), 5, 2.5, GR[2 + i % 3]);
      return done(o, 74, 94, { door: { dx: 0, dy: -14 }, spout: { dx: -64, dy: -70 } });
    });
  };
  DA.pancake = function () { return once('pancake', function () { var o = IA.cnv(126, 62), g = o.g, i; disc(g, 63, 44, 58, 15, 0x9a8a8a); disc(g, 63, 41, 58, 15, 0xd8ccc4); disc(g, 63, 40, 52, 12, 0xf4ece4); disc(g, 63, 36, 46, 12, 0xa8682e); disc(g, 63, 31, 46, 12, 0xe0a04a); disc(g, 63, 30, 42, 10, 0xf0bc68); for (i = 0; i < 40; i++) { var a = h2(i, 2) * 6.28, q = Math.sqrt(h2(i, 3)); R(g, 63 + Math.cos(a) * 38 * q, 30 + Math.sin(a) * 8 * q, 4, 1, i % 2 ? 0xd8963e : 0xf8d08a); } disc(g, 63, 27, 26, 6, 0xc8782a); disc(g, 60, 26, 22, 4, 0xf0a040); [[86, 32, 10], [40, 33, 8], [70, 37, 9]].forEach(function (p) { R(g, p[0], p[1], 4, p[2], 0xe89038); }); R(g, 54, 14, 18, 10, 0xffe88a); R(g, 54, 14, 18, 3, 0xfff8d0); R(g, 66, 17, 6, 7, 0xe8c050); R(g, 8, 6, 2, 34, 0x9a6a3c); R(g, 14, 6, 2, 30, 0x9a6a3c); for (i = 0; i < 5; i++) R(g, 9, 10 + i * 6, 6, 1, 0x9a6a3c); return done(o, 63, 52); }); };
  DA.comb = function () { return once('comb', function () { var o = IA.cnv(92, 44), g = o.g, i; for (i = 0; i < 18; i++) R(g, 8 + i * 4.4, 12 + i * 0.35, 2, 20, i % 2 ? 0xc89a5a : 0xe0b878); R(g, 4, 6, 84, 8, 0xb07a40); for (i = 0; i < 84; i++) { R(g, 4 + i, 5 + i * 0.08, 1, 8, 0xb07a40); P(g, 4 + i, 5 + i * 0.08, 0xf0d0a0); } [20, 44, 68].forEach(function (x) { R(g, x, 7, 6, 2, 0x7a4a24); }); return done(o, 46, 36); }); };
  DA.dandelion = function (blown) { return once('dand' + (blown ? 1 : 0), function () { var o = IA.cnv(64, 126), g = o.g, i; for (i = 0; i < 82; i++) R(g, 31 + Math.sin(i * 0.035) * 5, 120 - i, 3, 1, i % 9 < 2 ? 0x5a8a3a : 0x7ab04c); [[-1, 16], [1, 13]].forEach(function (q) { for (i = 0; i < 24; i++) R(g, 32 + q[0] * i, 120 - Math.sin(i / 24 * 3.1) * q[1], 2, 4 - i / 8, 0x5a8a3a); }); var cx = 35, cy = 32; if (!blown) for (i = 0; i < 150; i++) { var a = h2(i, 1) * 6.283, r = 10 + h2(i, 2) * 17; R(g, cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r, 3, 1, i % 3 ? 0xffffff : 0xe8ecf8); R(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r - 1, 1, 3, 0xffffff); } disc(g, cx, cy, 5, 5, 0x9a8a5a); disc(g, cx - 1, cy - 1, 3, 3, 0xc8b884); if (blown) [[8, -22], [-18, -14]].forEach(function (p) { R(g, cx + p[0] - 1, cy + p[1], 3, 1, 0xffffff); R(g, cx + p[0], cy + p[1] - 1, 1, 3, 0xffffff); }); return done(o, 32, 121); }); };
  DA.fluff = function () { return once('fluff', function () { var o = IA.cnv(9, 12), g = o.g; R(g, 0, 2, 9, 1, 0xffffff); R(g, 1, 0, 7, 2, 0xf4f6ff); R(g, 4, 3, 1, 6, 0xe0e0e8); R(g, 4, 9, 1, 3, 0x9a7a4a); return { c: o.c, ax: 4, ay: 6 }; }); };
  DA.seed = function () { return once('seed', function () { var o = IA.cnv(24, 24), g = o.g, i; disc(g, 11, 12, 9, 9, 0xb84a3a); disc(g, 9, 9, 5, 5, 0xe07858); for (i = 0; i < 16; i++) { var a = i * 0.39; R(g, 11 + Math.cos(a) * 6, 12 + Math.sin(a) * 6, 1, 1, 0xf8d8a0); } P(g, 8, 7, 0xffffff); R(g, 10, 1, 3, 3, 0x7ab04c); return done(o, 11, 21); }); };
  DA.post = function () { return once('post', function () { var o = IA.cnv(70, 96), g = o.g, i; [[14, 90], [46, 90]].forEach(function (p) { R(g, p[0], 30, 4, 60, 0x9a6a3c); R(g, p[0], 30, 1, 60, 0xc8965c); }); for (i = 0; i < 8; i++) R(g, 16, 38 + i * 7, 32, 2, 0xb8844c); R(g, 6, 26, 52, 5, 0xb8844c); R(g, 6, 26, 52, 1, 0xe0b47c); R(g, 6, 14, 2, 13, 0x9a6a3c); R(g, 56, 14, 2, 13, 0x9a6a3c); R(g, 6, 14, 52, 2, 0xb8844c); R(g, 38, 10, 20, 5, GO); R(g, 56, 9, 4, 7, 0xc88c28); R(g, 34, 11, 5, 3, 0xc88c28); R(g, 45, 15, 2, 11, 0x5a3a20); return done(o, 32, 90); }); };
  DA.sign = function () { return once('sign', function () { var o = IA.cnv(60, 48), g = o.g, i; R(g, 28, 18, 4, 28, 0x7a4a2a); R(g, 4, 4, 48, 18, 0xc8965c); R(g, 4, 4, 48, 2, 0xf0cc94); for (i = 0; i < 9; i++) R(g, 52 + i, 4 + i, 1, 18 - i * 2, 0xc8965c); [[9, 9, 14], [26, 9, 18], [9, 14, 20], [32, 14, 10]].forEach(function (p) { R(g, p[0], p[1], p[2], 2, 0x5a3420); }); return done(o, 30, 45); }); };
  DA.tuft = function (k) { return once('tuft' + k, function () { var o = IA.cnv(30, 30 + k * 6), g = o.g, i, j, Hh = 22 + k * 6; for (i = 0; i < 13; i++) { var x = 15 + (h2(i, k) - 0.5) * 14, hh = Hh * (0.5 + 0.5 * h2(i, k + 9)), bend = (h2(i, k + 4) - 0.35) * 7; for (j = 0; j < hh; j++) P(g, x + bend * Math.pow(j / hh, 2), Hh + 6 - j, GR[Math.min(5, 1 + Math.floor(j / hh * 4.4))]); if (i % 3 === 0) { R(g, x + bend - 1, Hh + 4 - hh, 2, 4, GR[5]); P(g, x + bend, Hh + 3 - hh, 0xffffff); } } if (k === 2) { R(g, 8, 18, 3, 3, 0xe85a5a); P(g, 9, 19, 0x3a1a20); R(g, 21, 12, 3, 3, 0xe85a5a); P(g, 22, 13, 0x3a1a20); } return { c: o.c, ax: 15, ay: Hh + 5 }; }); };
  DA.bag = function () { return once('bag', function () { var o = IA.cnv(34, 30), g = o.g, i; for (i = 0; i < 16; i++) { var a = Math.PI + i / 15 * Math.PI; R(g, 17 + Math.cos(a) * 7, 10 + Math.sin(a) * 7, 2, 2, 0x7a4a2a); } R(g, 4, 11, 26, 15, 0x8a4a6a); R(g, 4, 11, 26, 3, GO); for (i = 0; i < 12; i++) R(g, 6 + (i * 7) % 22, 15 + (i * 5) % 9, 2, 2, [0xe8a0b0, 0x7ab86a, 0xf4d8a0][i % 3]); R(g, 15, 12, 4, 4, 0xfff0b0); R(g, 25, 14, 5, 12, 0x6a3450); return done(o, 17, 27); }); };
  DA.trowel = function () { return once('trowel', function () { var o = IA.cnv(20, 30), g = o.g, i; R(g, 8, 2, 4, 10, 0xa8683a); R(g, 8, 2, 1, 10, 0xd8985c); R(g, 9, 12, 2, 3, 0x8a8a9a); for (i = 0; i < 11; i++) R(g, 5 + Math.max(0, i - 6), 15 + i, 10 - Math.max(0, i - 6) * 2, 1, i < 3 ? 0xf0f4f8 : 0xc0c8d4); disc(g, 10, 27, 8, 2, 0x6a4a30); return done(o, 10, 27); }); };
  DA.specs = function () { return once('specs', function () { var o = IA.cnv(62, 34), g = o.g; [[16, 16], [45, 16]].forEach(function (p) { disc(g, p[0], p[1], 13, 13, 0xc88c28); disc(g, p[0], p[1], 12, 12, GO); disc(g, p[0], p[1], 10, 10, 0xc8ecf8); disc(g, p[0] - 3, p[1] - 3, 4, 3, 0xffffff); }); R(g, 28, 13, 6, 3, GO); return done(o, 31, 29); }); };
  DA.mountains = function () { return once('mount', function () { var o = IA.cnv(900, 120), g = o.g, i, x, L = [[0xe0b0a8, 1.05, 3], [0xc87a6c, 0.72, 7], [0xa85048, 0.42, 13]]; L.forEach(function (l, n) { for (x = 0; x < 900; x++) { var z = 0; for (i = 0; i < 9; i++) { var cx = (i * 113 + l[2] * 37) % 900, w = 60 + (i * 29 + l[2] * 11) % 60, hh = (46 + (i * 41) % 58) * l[1]; z = Math.max(z, hh * (1 - Math.abs(x - cx) / w)); } z = Math.floor(z / 5) * 5 * 0.4 + z * 0.6; if (z < 1) continue; R(g, x, 118 - z, 1, z, l[0]); if ((x + Math.floor(z)) % 7 < 3) R(g, x, 118 - z, 1, Math.min(z, 3), IA.mix(l[0], 0xfff0d8, 0.4)); for (var y = 8; y < z; y += 9) if (n > 0) P(g, x, 118 - z + y, IA.mix(l[0], 0x3a1838, 0.25)); } }); return { c: o.c, ax: 450, ay: 118 }; }); };
  DA.steam = function () { return once('steam', function () { var o = IA.cnv(18, 14), g = o.g; disc(g, 6, 8, 5, 4, 0xffffff); disc(g, 11, 6, 5, 5, 0xffffff); disc(g, 10, 10, 6, 3, 0xf4f0f8); return { c: o.c, ax: 9, ay: 7 }; }); };
  // small creatures
  DA.cricket = function (f) { return once('cricket' + f, function () { var o = IA.cnv(22, 16), g = o.g; disc(g, 10, 10, 6, 3, 0xd8982a); R(g, 6, 7, 9, 2, 0xf8d470); disc(g, 16, 8, 2, 2, 0xe8b040); P(g, 17, 7, OUT); R(g, 18, 3, 1, 4, 0xb07818); R(g, 20, 2 + f, 1, 4, 0xb07818); R(g, 4, 4 + f * 2, 2, 7 - f * 2, 0xb07818); R(g, 2, 11, 3, 2, 0xb07818); R(g, 12, 12, 1, 2, 0xb07818); return done(o, 10, 14); }); };
  DA.vole = function (f) { return once('vole' + f, function () { var o = IA.cnv(30, 24), g = o.g, i; disc(g, 15, 18, 7, 4, 0x9a6a48); disc(g, 22, 16, 4, 3, 0xb0805a); P(g, 24, 15, OUT); R(g, 26, 16, 1, 1, 0xf09a9a); R(g, 20, 12, 2, 2, 0xb0805a); R(g, 10 + f * 2, 21, 2, 2, 0x6a4630); R(g, 19 - f * 2, 21, 2, 2, 0x6a4630); for (i = 0; i < 9; i++) R(g, 14 - i, 4 + i, i * 2 + 1, 1, i % 2 ? 0xe6c057 : 0xf6da80); R(g, 7, 13, 14, 3, 0xcda23c); R(g, 12, 11, 4, 4, 0x5a3a20); return done(o, 15, 22); }); };
  DA.lark = function (f) { return once('lark' + f, function () { var o = IA.cnv(20, 18), g = o.g; disc(g, 9, 11, 5, 4, 0xc87848); disc(g, 8, 12, 3, 2, 0xf8e0c0); disc(g, 14, 7, 3, 3, 0xd88a58); P(g, 15, 6, OUT); R(g, 17, 7, 2 + f, 1, 0xf0b030); R(g, 12, 2, 1, 3, 0xd88a58); R(g, 1, 9, 5, 2, 0x8a4a2c); R(g, 8, 15, 1, 2, 0xf0b030); R(g, 11, 15, 1, 2, 0xf0b030); if (f) { R(g, 17, 2, 1, 1, 0xffffff); R(g, 19, 0, 1, 2, 0xffffff); } return done(o, 9, 16); }); };
})();
