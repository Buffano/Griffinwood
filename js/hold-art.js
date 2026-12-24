/* Griffinwood Village - js/hold-art.js  (v39)  Art for the dwarf-hold (js/gatehall.js and the districts to come)
 * Plain browser script; attaches GW.HoldArt. Needs js/island-art.js (GW.IslandArt). Painted at half resolution, shown at scale 2.
 * The look: deep blue-grey rock, dwarf-cut stone courses with gold rune bands, warm lantern light, cyan and gold crystal veins.
 * Cosy, never spooky: lots of lanterns. Everything is original.
 *   cavern(o)      the hall's back walls and ceiling, behind the map's two back edges (like GW.NorthArt.cliff).
 *                  o: { W, H, ox, oy, door: [hx, hy], stair: [hx, hy] }; returns { c, ax, ay }
 *   statue(k)      a stern stone ancestor (k 0..4); statue(5) the oldest, holding a carved star
 *   stall(k)       a lantern stall (k 0..4: lantern colours); chandelier(); board(); coracle(); waystone(); rope(); crystals(k)
 *   dwarf(pal)     frames idle[2], walk[2], talk[1]. pal: { coat, beard, helm, crest, trim, skin }
 *   glowfish(gold), moth(f), cricket()
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var HA = (GW.HoldArt = GW.HoldArt || {});
  var IA = null;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function P(g, x, y, c) { IA.P(g, Math.round(x), Math.round(y), c); }
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function h2(a, b) { return IA.h2(a, b); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function hex(c) { return '#' + ('000000' + (c >>> 0).toString(16)).slice(-6); }
  function mix(a, b, t) { var r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t, gg = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t, bb = (a & 255) + ((b & 255) - (a & 255)) * t; return (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(bb); }
  var OUT = 0x14161a, CACHE = {};
  function once(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away
  var ROCK = HA.ROCK = [0x1a1e28, 0x262c38, 0x343c4a, 0x46505e, 0x5c6676];
  var CUT = HA.CUT = [0x3a3a44, 0x4a4a56, 0x5c5c6a, 0x70707e, 0x8a8a96];
  var GOLD = 0xe0bc54, LAMP = [0xd88a30, 0xf0b850, 0xffe0a0];

  HA.cavern = function (o) {
    ia(); return once('cavern' + (o.key || '') + o.W + 'x' + o.H, function () {
      var W = o.W, H = o.H, ox = o.ox, oy = o.oy, cv = IA.cnv(W, H), g = cv.g, x, y;
      function bottom(x) { return Math.abs(x - ox) / 2 + oy; }
      var stal = []; for (var i = 0; i < 40; i++) stal.push([h2(i, 3) * W, 10 + h2(3, i) * 40, 2 + h2(i, 9) * 4]);
      for (x = 0; x < W; x++) {
        var b0 = Math.min(H, bottom(x));
        for (y = 0; y < b0; y++) {
          var up = b0 - y, c;
          if (up < 70) {                                                                                    // dwarf-cut stone courses at the foot of the wall
            var row = Math.floor(up / 10), brick = Math.floor((x + (row % 2) * 9) / 18);
            c = CUT[1 + Math.floor(h2(brick, row) * 3)]; if (up % 10 === 0 || (x + (row % 2) * 9) % 18 === 0) c = CUT[0];
            if (up >= 58 && up < 62) c = (x % 6 < 2) ? GOLD : 0x8a6a2a;                                       // the gold rune band
          } else {
            var n = IA.fbm(x * 0.045, y * 0.07), k = Math.min(1, (up - 70) / 220), blk = h2(Math.floor(x / 7) + Math.floor(y / 5) * 97, 3);
            c = ROCK[Math.max(0, Math.min(4, Math.round(1.9 - k * 1.7 + (n - 0.5) * 1.6 + (blk - 0.5) * 0.5)))];
            if (Math.floor(y / 5) % 3 === 0 && (y % 5 === 0) && blk < 0.5) c = ROCK[0];                        // rock seams
            if (h2(x >> 1, y >> 1) < 0.0012 && k < 0.6) c = [0x6ad8e8, GOLD][h2(y, x) < 0.5 ? 0 : 1];        // the odd crystal glint
            var edge = Math.min(y / 70, x / 50, (W - 1 - x) / 50); if (edge < 1) c = mix(0x14161c, c, Math.max(0, edge));
          }
          g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
        }
      }
      // crystal veins: short bright diagonals
      for (i = 0; i < (o.veins || 12); i++) { var vx = 40 + h2(i, 41) * (W - 80), vy = 90 + h2(41, i) * (H * 0.45), col = i % 3 ? 0x6ad8e8 : GOLD; if (vy > bottom(vx) - 80) continue; for (var t = 0; t < 8; t++) { P(g, vx + t, vy + t * 1.3, col); if (t % 4 === 0) P(g, vx + t + 1, vy + t * 1.3, 0xf2f6fa); } }
      // stalactites
      stal.forEach(function (s) { for (var yy = 0; yy < s[1]; yy++) { var w = Math.round(s[2] * (1 - yy / s[1])); R(g, s[0] - w, yy, w * 2 + 1, 1, yy > s[1] - 3 ? ROCK[2] : ROCK[1]); } });
      // the great door, from the inside: a carved arch with the two leaves and a bar
      // v46.2: every arch leans with its wall (the two back walls run down and away from the corner at ox), and shows the inside of its far jamb
      function arch(cx, by, w, h, inner) {
        var side = cx < ox ? -1 : 1;                                                                      // -1 left wall, 1 right wall
        for (var yy = -h; yy <= 0; yy++) for (var xx = -w - 4; xx <= w + 4; xx++) {
          var r = Math.hypot(xx, Math.min(0, yy + h * 0.55) * (w / (h * 0.45))); if (r > w + 4) continue;
          var cc = r > w + 1 ? CUT[4] : r > w - 1 ? GOLD : (xx * side < 0 && r > w - 4) ? (r > w - 2 ? CUT[2] : CUT[0]) : inner(xx, yy);
          if (cc == null) continue; g.fillStyle = hex(cc); g.fillRect(cx + xx, by + yy + Math.floor(xx * side / 2), 1, 1);
        }
      }
      if (o.doorUp) arch(o.door[0], o.door[1], 20, 52, function (xx, yy) { var d = -yy; return mix(0x8a8a96, 0x2a2c34, Math.min(1, d / 50)) + 0 * xx + ((d % 5 === 0) ? 0 : 0); });       // the great stair arriving from above
      else arch(o.door[0], o.door[1], 20, 52, function (xx, yy) { if (xx === 0) return 0x1a1008; if (Math.abs(yy + 20) < 2) return 0x3a3a42; return (Math.abs(xx) % 6 === 0) ? 0x4a2e18 : 0x6e4828; });
      // the great stair down to the Forge Deeps: an arch onto steps going down into a warm orange glow
      if (o.flue) arch(o.stair[0], o.stair[1], 10, 40, function (xx, yy) { var d = -yy; if ((d + 1) % 5 === 0) return 0x5c5c6a; return mix(0x3a3a44, 0xffd890, Math.min(1, d / 44) * 0.85); });     // the Old Flue: narrow steps going UP, warm light from above
      else arch(o.stair[0], o.stair[1], 18, 46, function (xx, yy) { var d = -yy; if (d < 26) { var step = Math.floor(d / 4); return mix(0xffa040, 0x3a2a24, Math.min(1, step / 6 + 0.25)); } return mix(0xff9040, 0x2a1a14, Math.min(1, (d - 20) / 30)); });
      // v41: windows onto the sky (o.windows: [hx, bottom y, half-width, height]); o.night picks the sky
      (o.windows || []).forEach(function (wd, j) {
        arch(wd[0], wd[1], wd[2], wd[3], function (xx, yy) {
          var d = -yy, f = d / wd[3];
          if (o.night) { var st = h2(wd[0] + xx * 3, yy * 7 + j) < 0.03; return st ? 0xfff4d0 : mix(0x1a2a5a, 0x0a1230, f); }
          if (d < 6) return 0xeef2f8;                                                                         // snow on the sill
          if (d < 16 && Math.abs(xx) % 9 < 5) return mix(0x8a96b0, 0xb8c2d6, (xx + wd[2]) / (wd[2] * 2));     // far peaks below
          return mix(0xa8c8ec, 0x5a8ad8, f);
        });
      });
      (o.arches || []).forEach(function (ar) { arch(ar[0], ar[1], 14, 40, function (xx, yy) { if (xx === 0) return 0x1a1008; if (Math.abs(yy + 16) < 2) return 0x3a3a42; return (Math.abs(xx) % 5 === 0) ? 0x4a2e18 : 0x7a5232; }); });
      return { c: cv.c, ax: ox, ay: oy };
    });
  };
  HA.statue = function (k) {
    ia(); return once('statue' + k, function () {
      var o = IA.cnv(32, 74), g = o.g, S = [0x6c6c78, 0x8a8a96, 0xa8a8b4, 0x52525c];
      R(g, 4, 62, 24, 10, S[3]); R(g, 6, 60, 20, 3, S[0]); R(g, 6, 63, 20, 1, 0x8a6a2a);                    // plinth with a gold rune line
      R(g, 8, 28, 16, 32, S[1]); R(g, 8, 28, 4, 32, S[2]); R(g, 20, 28, 4, 32, S[0]);                         // body
      disc(g, 16, 18, 7, 7, S[1]); R(g, 9, 8 - (k % 2) * 2, 14, 5 + (k % 2) * 2, S[2]);                       // head and helm
      R(g, 10, 20, 12, 18 + (k % 3) * 4, S[2]); for (var i = 0; i < 4; i++) R(g, 11 + i * 3, 24, 1, 14 + (k % 3) * 4, S[0]);   // the great beard
      P(g, 13, 17, 0x2a2a30); P(g, 19, 17, 0x2a2a30); R(g, 12, 15, 3, 1, S[3]); R(g, 18, 15, 3, 1, S[3]);     // stern brows
      if (k === 5) { R(g, 9, 40, 14, 5, S[2]); var cx = 16, cy = 37; [[0, -4], [-1, -3], [1, -3], [-4, -1], [4, -1], [-3, 0], [3, 0], [-2, 2], [2, 2], [-3, 3], [3, 3], [0, -2], [0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { P(g, cx + p[0], cy + p[1], GOLD); }); }
      else if (k % 2) { R(g, 25, 14, 2, 46, S[3]); R(g, 22, 12, 8, 6, S[2]); }                               // a great hammer
      else { R(g, 4, 16, 2, 44, S[3]); disc(g, 5, 14, 4, 3, S[2]); }                                           // an axe
      IA.outlinePx(o, OUT); return { c: o.c, ax: 16, ay: 72 };
    });
  };
  HA.stall = function (k) {
    ia(); return once('stall' + k, function () {
      var o = IA.cnv(48, 46), g = o.g, AW = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x7a4a8a, 0x8a6a2a][k % 5], i;
      R(g, 6, 26, 36, 14, 0x6e4828); R(g, 6, 26, 36, 2, 0x8a6036); R(g, 4, 40, 3, 4, 0x4a2e18); R(g, 41, 40, 3, 4, 0x4a2e18);
      R(g, 5, 4, 2, 24, 0x4a2e18); R(g, 41, 4, 2, 24, 0x4a2e18);
      for (i = 0; i < 9; i++) R(g, 3 + i * 5, 2, 5, 6, i % 2 ? AW : 0xe8dcc0); for (i = 0; i < 9; i++) P(g, 5 + i * 5, 8, i % 2 ? AW : 0xe8dcc0);
      for (i = 0; i < 4; i++) { var lx = 10 + i * 9, ly = 12 + (i % 2) * 3; R(g, lx + 2, 8, 1, ly - 8, 0x3a2a1a); R(g, lx, ly, 5, 6, 0x3a3a42); R(g, lx + 1, ly + 1, 3, 4, LAMP[(i + k) % 3]); }
      for (i = 0; i < 3; i++) { var bx = 10 + i * 11; R(g, bx, 21, 6, 5, 0x5a5a66); R(g, bx + 1, 22, 4, 3, [0x6ad8e8, LAMP[1], 0xff9a5a][(i + k) % 3]); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 24, ay: 44 };
    });
  };
  HA.chandelier = function () {
    ia(); return once('chandelier', function () {
      var o = IA.cnv(90, 40), g = o.g, i;
      for (i = 0; i < 160; i++) { var ra = i / 160 * Math.PI * 2; R(g, 45 + Math.cos(ra) * 38, 26 + Math.sin(ra) * 7, 2, 2, i % 8 ? 0x8a6a2a : 0xe0bc54); }
      for (i = 0; i < 4; i++) { var a = 0.3 + i * 0.8; R(g, 45 + Math.cos(a) * 18, 4 + i * 2, 1, 20, 0x3a2a1a); }
      R(g, 44, 0, 2, 26, 0x3a2a1a);
      for (i = 0; i < 9; i++) { var an = i / 9 * Math.PI * 2, lx = 45 + Math.cos(an) * 38, ly = 26 + Math.sin(an) * 7; R(g, lx - 2, ly - 6, 5, 7, 0x3a3a42); R(g, lx - 1, ly - 5, 3, 5, LAMP[i % 3]); }
      return { c: o.c, ax: 45, ay: 0 };
    });
  };
  HA.board = function () {
    ia(); return once('tboard', function () {
      var o = IA.cnv(40, 46), g = o.g, i;
      R(g, 6, 30, 3, 16, 0x4a2e18); R(g, 31, 30, 3, 16, 0x4a2e18); R(g, 2, 2, 36, 30, 0x6e4828); R(g, 4, 4, 32, 26, 0xa87c4a);
      for (i = 0; i < 9; i++) { var nx = 5 + (i % 3) * 10 + (i % 2), ny = 5 + Math.floor(i / 3) * 8; R(g, nx, ny, 8, 7, [0xf0e6d0, 0xe8dcc0, 0xf2eecc][i % 3]); R(g, nx + 1, ny + 2, 5, 1, 0x5a4a3a); R(g, nx + 1, ny + 4, 4, 1, 0x5a4a3a); P(g, nx + 4, ny, 0xc83a3a); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 45 };
    });
  };
  HA.coracle = function () { ia(); return once('coracle', function () { var o = IA.cnv(26, 14), g = o.g; disc(g, 13, 8, 11, 5, 0x6e4828); disc(g, 13, 7, 9, 3, 0x4a2e18); R(g, 3, 6, 20, 1, 0x8a6036); R(g, 18, 2, 1, 6, 0xa87c4a); IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 11 }; }); };
  HA.waystone = function () {
    ia(); return once('waystone', function () {
      var o = IA.cnv(26, 40), g = o.g; R(g, 4, 6, 18, 32, CUT[2]); R(g, 4, 6, 4, 32, CUT[3]); R(g, 6, 2, 14, 5, CUT[2]);
      R(g, 9, 12, 8, 1, GOLD); R(g, 9, 12, 2, 3, GOLD); R(g, 9, 20, 8, 1, GOLD); R(g, 15, 20, 2, 3, GOLD); R(g, 10, 28, 6, 1, 0x8a6a2a);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 38 };
    });
  };
  HA.rope = function () { ia(); return once('ropebar', function () { var o = IA.cnv(48, 22), g = o.g; R(g, 3, 4, 3, 17, 0x8a6a2a); R(g, 42, 4, 3, 17, 0x8a6a2a); disc(g, 4, 4, 2, 2, GOLD); disc(g, 43, 4, 2, 2, GOLD); for (var x = 5; x < 43; x++) P(g, x, 6 + Math.round(Math.sin((x - 5) / 38 * Math.PI) * 4), 0xa83a2a); R(g, 16, 10, 16, 8, 0xe8dcc0); R(g, 18, 12, 12, 1, 0x5a4a3a); R(g, 18, 14, 9, 1, 0x5a4a3a); IA.outlinePx(o, OUT); return { c: o.c, ax: 24, ay: 20 }; }); };
  HA.crystals = function (k) {
    ia(); return once('crys' + k, function () {
      var o = IA.cnv(22, 26), g = o.g, col = k % 2 ? [0x3a8aa8, 0x6ad8e8, 0xc8f4fa] : [0x8a6a2a, GOLD, 0xfff0b0];
      [[5, 10, 3], [11, 2, 4], [16, 12, 3], [8, 16, 2]].forEach(function (c, i) { for (var y = c[1]; y < 24; y++) { var w = Math.min(c[2], Math.round((y - c[1]) * 0.6)); R(g, c[0] - w + 3, y, w * 2 + 1, 1, col[(i + (y > 18 ? 0 : 1)) % 3]); R(g, c[0] + 3, y, 1, 1, col[2]); } });
      IA.outlinePx(o, OUT); return { c: o.c, ax: 11, ay: 24 };
    });
  };
  HA.dwarf = function (pal) {
    ia(); var key = 'hdw' + [pal.coat, pal.beard, pal.helm, pal.crest, pal.trim, pal.skin, pal.hair, pal.apron].join('_');
    return once(key, function () {
      function back(f) {                          // v46.2: from behind (used in rooms, at a stove or a desk)
        var o = IA.cnv(18, 26), g = o.g;
        R(g, 4, 13, 10, 9, pal.coat); R(g, 4, 18, 10, 1, pal.trim || 0x8a6a2a); R(g, 5, 22, 3, 3, 0x3a2414); R(g, 10, 22, 3, 3, 0x3a2414);
        disc(g, 9, 9, 4, 3, pal.hair || pal.beard); R(g, 5, 11, 8, 2, pal.hair || pal.beard); R(g, 5, 3 + f, 9, 5, pal.helm); R(g, 8, 1 + f, 2, 2, pal.crest || GOLD);
        R(g, 2, 14, 2, 5 - f, pal.coat); R(g, 14, 14, 2, 4 + f, pal.coat);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 9, ay: 25 };
      }
      function fr(f, walk, talk) {
        var o = IA.cnv(18, 26), g = o.g, sk = pal.skin || 0xd8a070;
        R(g, 4, 13, 10, 9, pal.coat); R(g, 4, 18, 10, 1, pal.trim || 0x8a6a2a);
        if (walk) { R(g, 5 + f, 22, 3, 3, 0x3a2414); R(g, 10 - f, 22, 3, 3, 0x3a2414); } else { R(g, 5, 22, 3, 3, 0x3a2414); R(g, 10, 22, 3, 3, 0x3a2414); }
        var b = talk ? 1 : 0; disc(g, 9, 9, 4, 3, sk); R(g, 5, 3 + f * (walk ? 0 : 1), 9, 4, pal.helm); R(g, 8, 1 + f * (walk ? 0 : 1), 2, 2, pal.crest || GOLD);
        if (pal.beard != null) { R(g, 5, 10 + b, 8, 8, pal.beard); R(g, 6, 18 + b, 6, 2, pal.beard); }
        else { R(g, 4, 8, 2, 8, pal.hair); R(g, 12, 8, 2, 8, pal.hair); R(g, 8, 11, 3, 1, 0x8a4a3a); }              // no beard: two long braids
        if (pal.apron) R(g, 6, 15, 6, 6, pal.apron);
        P(g, 7, 9, 0x1a1a1e); P(g, 11, 9, 0x1a1a1e);
        if (talk) R(g, 8, 10, 3, 1, 0x5a2a2a);
        if (walk) { R(g, 2, 14 + f, 2, 5, pal.coat); R(g, 14, 15 - f, 2, 5, pal.coat); } else R(g, 3, 15, 12, 2, pal.coat);   // arms (folded when still)
        IA.outlinePx(o, OUT); return { c: o.c, ax: 9, ay: 25 };
      }
      return { frames: { idle: [fr(0, false), fr(1, false)], walk: [fr(0, true), fr(1, true)], talk: [fr(0, false, true)], back: [back(0), back(1)] } };
    });
  };
  // v46.2: one list of the hold's folk, so each of them looks the same on every map and in every room
  HA.FOLK = {
    dorrit: { coat: 0x3a5a8a, beard: 0xd8d8d0, helm: 0x8a8a96, crest: 0xe0bc54, trim: 0xe0bc54, skin: 0xd8a070 },
    hamm: { coat: 0x8a3a3a, beard: 0x3a2a1a, helm: 0x8a6a2a, crest: 0xc83a3a, trim: 0xe0bc54, skin: 0xc89060 },
    brannoc: { coat: 0x5a6a8a, beard: 0xb05a2a, helm: 0x8a8a96, crest: 0xe0bc54, trim: 0x4a5a7a, skin: 0xd8a070 },
    ingrid: { coat: 0x5a3a2a, beard: 0xc86a2a, helm: 0x3a3a42, crest: 0xff9a40, trim: 0xe0bc54, skin: 0xd8a070 },
    maven: { coat: 0x5a4a6a, beard: 0xa8a8b0, helm: 0x5a4a6a, crest: 0xe0bc54, trim: 0x8a6a2a, skin: 0xc89070 },
    oskar: { coat: 0x6a6a4a, beard: 0xc8c8c0, helm: 0x6a4a2a, crest: 0x8a6a2a, skin: 0xd8a888 },
    bodil: { coat: 0x6a3a2a, beard: 0x8a8a8a, helm: 0x8a8a96, crest: 0xe0bc54, trim: 0x8a3a3a, skin: 0xd8a070 },
    smith: { coat: 0x4a4a56, beard: 0x3a2a1a, helm: 0xe0bc54, crest: 0xffe08a, trim: 0x6e4828, skin: 0xc89070 },
    pell: { coat: 0x3a5a4a, beard: 0x6a4a2a, helm: 0x3a5a4a, crest: 0xe0bc54, trim: 0xe0bc54, skin: 0xd8a888 },
    tamsa: { coat: 0x8a4a3a, beard: null, hair: 0xd8d8d0, helm: 0xe8e0d0, crest: 0xe8e0d0, trim: 0xe0bc54, skin: 0xc89070, apron: 0xe8e0d0 },
    sigrun: { coat: 0x2a3a6a, beard: null, hair: 0xc8c8d0, helm: 0x2a3a6a, crest: 0xe0bc54, trim: 0xe0bc54, skin: 0xd8a888 }
  };
  HA.roomDwarf = function (id) {                 // the 'custom' drawer for js/interior.js drawPerson
    return function (anim, dir, f) {
      var F = HA.dwarf(HA.FOLK[id]).frames, set = anim === 'walk' ? (dir === 'up' ? F.back : F.walk) : (anim === 'reach' || dir === 'up') && anim !== 'sit' ? F.back : F.idle;
      return set[f % set.length];
    };
  };
  HA.glowfish = function (gold) { ia(); return once('gfish' + (gold ? 'g' : 'b'), function () { var o = IA.cnv(12, 7), g = o.g, c = gold ? [0xe0bc54, 0xfff0b0] : [0x3a8aa8, 0xa8ecf4]; disc(g, 6, 3, 4, 2, c[0]); R(g, 1, 2, 2, 3, c[0]); R(g, 4, 3, 4, 1, c[1]); P(g, 9, 2, 0x14161a); return { c: o.c, ax: 6, ay: 4 }; }); };
  HA.moth = function (f) { ia(); return once('hmoth' + f, function () { var o = IA.cnv(9, 7), g = o.g; R(g, 4, 2, 1, 4, 0x8a7a5a); if (f) { R(g, 0, 1, 4, 3, 0xe8dcc0); R(g, 5, 1, 4, 3, 0xe8dcc0); } else { R(g, 1, 3, 3, 3, 0xd8ccb0); R(g, 5, 3, 3, 3, 0xd8ccb0); } return { c: o.c, ax: 4, ay: 4 }; }); };
  HA.cricket = function () { ia(); return once('hcricket', function () { var o = IA.cnv(12, 8), g = o.g; R(g, 3, 3, 6, 3, 0x6a5a3a); P(g, 9, 3, 0x14161a); R(g, 1, 1, 1, 4, 0x6a5a3a); R(g, 10, 1, 1, 3, 0x8a7a5a); R(g, 4, 6, 1, 2, 0x4a3a2a); R(g, 7, 6, 1, 2, 0x4a3a2a); return { c: o.c, ax: 6, ay: 7 }; }); };
  // ---------- the Forge Deeps (v40) ----------
  HA.forge = function (blue) {               // the great forge: a stone block with a huge glowing mouth and a chimney up into the dark
    ia(); return once('forge' + (blue ? 'b' : ''), function () {
      var A1 = 3.4, B1 = 2.6, WALL = 40, FIRE = blue ? [0x2a5aa8, 0x5a9ae8, 0xc8ecfa] : [0xa83a10, 0xf08a30, 0xffe08a];
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        if (z < WALL) { if (b > B1 - 0.06 && Math.abs(a - A1 / 2) < 0.9 && z < 22) return z < 4 ? 3 : 4; if (b > B1 - 0.06 && Math.abs(a - 0.45) < 0.18 && z < 20) return 5; return 1; }
        if (z < WALL + 3) return 2;
        if (z < WALL + 34 && Math.abs(a - A1 * 0.7) < 0.35 && Math.abs(b - B1 * 0.35) < 0.35) return 6;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) { var row = Math.floor(z / 6), br = Math.floor((a + b) * 5 + (row % 2) * 0.5); return IA.shade(CUT, face, (h2(br, row) - 0.5) * 0.4 + (z % 6 === 0 ? -0.4 : 0.1), hx, hy); }
        if (m === 2) return top ? ((Math.floor(a * 6) + Math.floor(b * 6)) % 2 ? CUT[3] : CUT[2]) : 0x8a6a2a;
        if (m === 3) return 0x2a1a14;
        if (m === 4) { var f = (z + Math.floor(a * 8)) % 6; return FIRE[f < 2 ? 0 : f < 5 ? 1 : 2]; }
        if (m === 5) return z === 10 ? 0xc89a34 : 0x4a2e18;
        if (m === 6) return IA.shade(CUT, face, (z % 5 === 0) ? -0.4 : 0.05, hx, hy);
        return 0x888888;
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: WALL + 36, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.door = { a: 0.45, b: B1 }; o.mouth = { a: A1 / 2, b: B1, z: 10 }; o.chim = { a: A1 * 0.7, b: B1 * 0.35, z: WALL + 34 }; return o;
    });
  };
  HA.cart = function () {
    ia(); return once('mcart', function () {
      function fr(full) {
        var o = IA.cnv(26, 20), g = o.g; R(g, 3, 6, 20, 9, 0x5a5a66); R(g, 3, 6, 20, 2, 0x8a8a96); R(g, 5, 8, 16, 6, 0x3a3a44);
        R(g, 2, 9, 22, 1, 0x8a6a2a); disc(g, 7, 16, 2, 2, 0x2a2a30); disc(g, 19, 16, 2, 2, 0x2a2a30); P(g, 7, 16, 0x8a8a96); P(g, 19, 16, 0x8a8a96);
        if (full === 1) { disc(g, 13, 6, 7, 3, 0x2a2420); P(g, 10, 5, 0xff9a40); P(g, 15, 4, 0xff9a40); }
        if (full === 2) { disc(g, 13, 6, 6, 2, 0x6ad8e8); P(g, 11, 4, 0xc8f4fa); }
        if (full === 3) { R(g, 10, 0, 6, 7, 0xe0bc54); disc(g, 13, 1, 3, 2, 0xd8a070); P(g, 12, 1, 0x1a1a1e); P(g, 14, 1, 0x1a1a1e); }   // you, riding
        IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 18 };
      }
      return { frames: { coal: [fr(1)], crystal: [fr(2)], empty: [fr(0)], you: [fr(3)] } };
    });
  };
  HA.platform = function () {
    ia(); return once('platform', function () {
      var o = IA.cnv(56, 30), g = o.g; R(g, 2, 14, 52, 8, CUT[2]); R(g, 2, 14, 52, 2, CUT[4]); R(g, 2, 22, 52, 4, CUT[0]);
      R(g, 6, 2, 2, 13, 0x4a2e18); R(g, 3, 1, 14, 5, 0xe8dcc0); R(g, 4, 2, 12, 1, 0x3a2a1a); R(g, 4, 4, 8, 1, 0x3a2a1a);   // a sign: "RIDES"
      R(g, 46, 6, 2, 9, 0x4a2e18); disc(g, 47, 5, 3, 3, GOLD);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 28, ay: 24 };
    });
  };
  HA.bucket = function () { ia(); return once('cbucket', function () { var o = IA.cnv(10, 10), g = o.g; R(g, 2, 3, 6, 6, 0x5a5a66); R(g, 2, 3, 6, 1, 0x8a8a96); R(g, 3, 2, 4, 1, 0xff9a40); P(g, 4, 1, 0xffe08a); R(g, 1, 0, 1, 4, 0x3a3a42); R(g, 8, 0, 1, 4, 0x3a3a42); R(g, 1, 0, 8, 1, 0x3a3a42); return { c: o.c, ax: 5, ay: 9 }; }); };
  HA.flueSign = function () { ia(); return once('fluesign', function () { var o = IA.cnv(30, 34), g = o.g; R(g, 13, 12, 3, 22, 0x4a2e18); R(g, 2, 2, 26, 12, 0xe8dcc0); R(g, 4, 5, 22, 1, 0x3a2a1a); R(g, 6, 8, 18, 1, 0x3a2a1a); R(g, 2, 13, 26, 1, 0x8a7a5a); IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 33 }; }); };
  HA.spark = function (f) { ia(); return once('spark' + f, function () { var o = IA.cnv(4, 4), g = o.g; R(g, 1, 1, 2, 2, f ? 0xffe08a : 0xff9a40); if (f) P(g, 0, 1, 0xf08a30); return { c: o.c, ax: 2, ay: 2 }; }); };
  HA.steam = function () { ia(); return once('steam', function () { var o = IA.cnv(16, 12), g = o.g; disc(g, 8, 6, 7, 5, 0xd8d8e0); disc(g, 6, 5, 4, 3, 0xf2f2f8); return { c: o.c, ax: 8, ay: 6 }; }); };
  HA.beetle = function (f) { ia(); return once('ebeetle' + f, function () { var o = IA.cnv(8, 6), g = o.g; disc(g, 4, 3, 3, 2, f ? 0xffb050 : 0xd86a20); P(g, 4, 1, 0xffe08a); R(g, 1, 5, 1, 1, 0x2a1a14); R(g, 6, 5, 1, 1, 0x2a1a14); return { c: o.c, ax: 4, ay: 5 }; }); };
  HA.snail = function () { ia(); return once('csnail', function () { var o = IA.cnv(12, 8), g = o.g; disc(g, 7, 3, 3, 3, 0x6ad8e8); P(g, 7, 3, 0xc8f4fa); R(g, 1, 5, 9, 2, 0x8a8a96); R(g, 1, 3, 1, 2, 0x8a8a96); return { c: o.c, ax: 6, ay: 7 }; }); };
  // ---------- the Star Chamber (v41) ----------
  HA.nest = function () {
    ia(); return once('snest', function () {
      var o = IA.cnv(70, 34), g = o.g, i;
      disc(g, 35, 22, 32, 10, 0x6e4828); disc(g, 35, 20, 28, 8, 0x8a5a3a);
      for (i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2; disc(g, 35 + Math.cos(a) * 24, 20 + Math.sin(a) * 6, 6, 3, [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0xc8a040][i % 4]); }    // blankets
      for (i = 0; i < 10; i++) { R(g, 18 + i * 4, 24 + (i % 2) * 2, 3, 2, i % 3 ? 0x3a2a24 : 0xff8a30); }                                                                // warm coals
      R(g, 8, 18, 3, 3, 0x8a8a96); R(g, 58, 17, 3, 3, 0x9a9aa6); R(g, 52, 25, 2, 2, 0x8a8a96);                                                                          // Tumble's star rocks
      IA.outlinePx(o, OUT); return { c: o.c, ax: 35, ay: 30 };
    });
  };
  HA.star = function () {               // the star: small, round, gold; frames sleep (breathing in, out) and wake (two sleepy eyes)
    ia(); return once('thestar', function () {
      function fr(r, eyes, yawn) {
        var o = IA.cnv(40, 40), g = o.g, x, y;
        for (y = 0; y < 40; y++) for (x = 0; x < 40; x++) { var d = Math.hypot(x - 20, y - 20); if (d > r + 6) continue; var c = d < r - 3 ? 0xfff0b0 : d < r ? 0xf0c050 : d < r + 3 ? 0xd89a30 : null; if (d >= r + 3) { if ((x + y) % 2) continue; c = 0xffe08a; } if (c != null) { g.fillStyle = hex(c); g.fillRect(x, y, 1, 1); } }
        if (eyes) { R(g, 15, 18, 3, 3, 0x3a2a14); R(g, 22, 18, 3, 3, 0x3a2a14); P(g, 16, 18, 0xffffff); P(g, 23, 18, 0xffffff); }
        else { R(g, 14, 19, 4, 1, 0x8a5a20); R(g, 22, 19, 4, 1, 0x8a5a20); }
        if (yawn) disc(g, 20, 25, 2, 2, 0x8a4a20); else R(g, 18, 24, 4, 1, 0xc87a30);
        R(g, 12, 23, 2, 1, 0xf0a070); R(g, 26, 23, 2, 1, 0xf0a070);                                                                                                         // rosy cheeks
        return { c: o.c, ax: 20, ay: 34 };
      }
      return { frames: { sleep: [fr(10, false), fr(11, false)], wake: [fr(11, true)], yawn: [fr(11, false, true)] } };
    });
  };
  HA.hatch = function (open) {
    ia(); return once('hatch' + (open ? 'o' : ''), function () {
      var o = IA.cnv(150, 60), g = o.g, x, y;
      for (y = 0; y < 60; y++) for (x = 0; x < 150; x++) {
        var dx = (x - 75) / 72, dy = (y - 30) / 28, d = Math.sqrt(dx * dx + dy * dy); if (d > 1) continue;
        var c = d > 0.9 ? GOLD : d > 0.84 ? CUT[3] : open ? (h2(x, y) < 0.02 ? 0xfff4d0 : mix(0x1a2a5a, 0x0a1230, d)) : (Math.floor(Math.atan2(dy, dx) * 4) % 2 ? CUT[2] : CUT[1]);
        g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
      }
      return { c: o.c, ax: 75, ay: 30 };
    });
  };
  HA.winch = function () {
    ia(); return once('swinch', function () {
      var o = IA.cnv(40, 60), g = o.g, i; R(g, 18, 20, 4, 40, 0x4a2e18); R(g, 10, 56, 20, 4, CUT[1]);
      for (i = 0; i < 40; i++) { var a = i / 40 * Math.PI * 2; R(g, 20 + Math.cos(a) * 14, 18 + Math.sin(a) * 14, 2, 2, 0xa87c4a); }
      for (i = 0; i < 4; i++) { var b = i / 4 * Math.PI; for (var r = -13; r <= 13; r += 2) P(g, 20 + Math.cos(b) * r, 18 + Math.sin(b) * r, 0x8a6036); }
      disc(g, 20, 18, 2, 2, GOLD); R(g, 20, 0, 1, 6, 0x5a5048);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 58 };
    });
  };
  HA.chair = function () { ia(); return once('wchair', function () { var o = IA.cnv(20, 26), g = o.g; R(g, 3, 4, 14, 3, 0x6e4828); R(g, 3, 4, 3, 20, 0x4a2e18); R(g, 14, 4, 3, 20, 0x4a2e18); R(g, 2, 14, 16, 3, 0x8a6036); R(g, 4, 9, 12, 5, 0x8a3a3a); IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 24 }; }); };
  HA.bowl = function () { ia(); return once('gbowl', function () { var o = IA.cnv(10, 6), g = o.g; disc(g, 5, 3, 4, 2, GOLD); R(g, 2, 2, 6, 1, 0xfff0b0); return { c: o.c, ax: 5, ay: 5 }; }); };
  HA.goatCart = function (hats) {            // a little cart pulled by the three Hat Goats (frames: wait[2], go[2])
    ia(); return once('goatcart', function () {
      var G = GW.NorthArt && GW.NorthArt.goat ? GW.NorthArt.goat() : null;
      function fr(f) {
        var o = IA.cnv(110, 34), g = o.g, i;
        R(g, 74, 10, 32, 14, 0x8a5a3a); R(g, 74, 10, 32, 2, 0xa87c4a); R(g, 72, 22, 36, 2, 0x6e4828); disc(g, 80, 28, 4, 4, 0x4a2e18); disc(g, 100, 28, 4, 4, 0x4a2e18); P(g, 80, 28, 0xa87c4a); P(g, 100, 28, 0xa87c4a);
        R(g, 30, 18, 46, 1, 0x5a3a1a);
        if (G) for (i = 0; i < 3; i++) { var fr2 = G.frames['hat' + i][f % 2]; g.drawImage(fr2.c, 2 + i * 24, 4 + (i % 2) * 2); }
        IA.outlinePx(o, OUT); return { c: o.c, ax: 60, ay: 32 };
      }
      return { frames: { wait: [fr(0), fr(0)], go: [fr(0), fr(1)] } };
    });
  };
  HA.finch = function (puff) { ia(); return once('sfinch' + (puff ? 'p' : ''), function () { var o = IA.cnv(10, 9), g = o.g; disc(g, 5, 5, puff ? 4 : 3, puff ? 3 : 2, 0xb05a3a); disc(g, 5, 4, 2, 2, 0xd8b090); P(g, 6, 3, 0x1a1a1e); R(g, 8, 4, 2, 1, 0xe0bc54); R(g, 4, 8, 1, 1, 0x3a2a1a); return { c: o.c, ax: 5, ay: 8 }; }); };
  HA.glassMoth = function (f) { ia(); return once('gmoth' + f, function () { var o = IA.cnv(11, 8), g = o.g; R(g, 5, 2, 1, 5, 0xe0bc54); if (f) { R(g, 0, 1, 5, 4, 0xc8f4fa); R(g, 6, 1, 5, 4, 0xc8f4fa); } else { R(g, 1, 3, 4, 3, 0xa8e8f4); R(g, 6, 3, 4, 3, 0xa8e8f4); } return { c: o.c, ax: 5, ay: 4 }; }); };
  HA.sleepSpark = function () { ia(); return once('sspark', function () { var o = IA.cnv(5, 5), g = o.g; R(g, 2, 0, 1, 5, 0xffe08a); R(g, 0, 2, 5, 1, 0xffe08a); P(g, 2, 2, 0xffffff); return { c: o.c, ax: 2, ay: 2 }; }); };
})();
