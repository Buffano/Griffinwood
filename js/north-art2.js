/* Griffinwood Village - js/north-art2.js  (v38)  Art for Bellmeadow and the Corkscrew (js/bellmeadow.js, js/corkscrew.js)
 * Adds to GW.NorthArt (js/north-art.js). Painted at half resolution, shown at scale 2. Everything is original.
 *   bothy(kind)       a stone hut with a slate roof (kind 'shelter': an open-fronted lean-to at the cliff foot)
 *   wallStone(seed)   one piece of a dry-stone wall; daisyChain() the daisy chain left on the wall
 *   flowers(seed, s)  a tuft of alpine flowers for season s (winter: a snowy tuft)
 *   bellgoat()        frames walk[2], graze[1]: a bell goat (a little gold bell at the neck)
 *   marmot()          frames sit, up (standing, whistling), innocent (looking away)
 *   bee(), cloudSheep(), swift(f), lizard(col), otter() (frames slide, swim)
 *   nearPeak()        the next peak, close now, for Bellmeadow's horizon (with .glow)
 *   cliff(o)          the Corkscrew cliff face: switchback path, waterfall gap, the hold's great door, the scorch streak.
 *                     o: { W, H, ox, oy } in half-res px; returns { c, path:[[x,y]...], door:{x,y}, falls:{x0,x1,y0,y1}, scorch:[[x,y],[x,y]], ledge:{x,y} }
 *   falls(f, frozen)  the waterfall strip (3 frames), or icicles in winter
 *   basket(), liftPost(), sorryRock(seed), sorry(), spray(f), winchDeck(), viewBench()   (Brannoc is GW.HoldArt.dwarf)
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var NA = (GW.NorthArt = GW.NorthArt || {});
  var IA = null;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function P(g, x, y, c) { IA.P(g, Math.round(x), Math.round(y), c); }
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function h2(a, b) { return IA.h2(a, b); }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function hex(c) { return '#' + ('000000' + (c >>> 0).toString(16)).slice(-6); }
  var OUT = 0x1a1a1e, CACHE = {};
  function once(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away
  function ramps() { return NA.RAMP; }
  var SLATE = [0x2a2e36, 0x3a404a, 0x4c5460, 0x606a76, 0x76808c];

  // ---------- Bellmeadow ----------
  NA.bothy = function (kind) {
    ia(); return once('bothy' + (kind || ''), function () {
      var RA = ramps(), shelter = kind === 'shelter', A1 = shelter ? 2.2 : 1.9, B1 = shelter ? 1.5 : 1.6, WALL = shelter ? 24 : 26, RH = shelter ? 8 : 16;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        if (z < WALL) {
          if (shelter) { if (b > B1 - 0.35 && a > 0.25 && a < A1 - 0.25 && z < WALL - 3) return 0; if (b > 0.3 && a > 0.25 && a < A1 - 0.25 && b < B1 - 0.35) return 0; return 1; }
          if (b > B1 - 0.06 && Math.abs(a - 0.7) < 0.22 && z < 20) return 3; if (a > A1 - 0.06 && z > 9 && z < 18 && Math.abs(b - 0.8) < 0.22) return 4; return 1;
        }
        var rz = shelter ? WALL + RH * (1 - b / B1) : WALL + RH * (1 - Math.abs(a - A1 / 2) / (A1 / 2 + 0.1)); return z < rz ? 2 : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) { var st = Math.floor(z / 5) * 7 + Math.floor((a + b) * 6 + (Math.floor(z / 5) % 2) * 0.5); return sh(RA.granite, face, (h2(st, 9) - 0.5) * 0.5 + ((z % 5 === 0) ? -0.35 : 0.15), hx, hy); }
        if (m === 2) return sh(SLATE, top ? 'T' : face, ((Math.floor(b * 9 + a * 2) % 2) ? -0.15 : 0.15) + 0.25, hx, hy);
        if (m === 3) return z === 10 ? 0xc89a34 : 0x5a3a20;
        if (m === 4) return [0xd88a30, 0xf0b850][z % 2];
        return 0xc8b48a;
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: WALL + RH + 2, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.door = { a: shelter ? A1 / 2 : 0.7, b: B1 }; o.chim = { a: 0.4, b: 0.4, z: WALL + RH }; return o;
    });
  };
  NA.wallStone = function (seed) {
    ia(); return once('wallst' + (seed % 4), function () {
      var o = IA.cnv(34, 18), g = o.g, i, RA = ramps();
      for (i = 0; i < 9; i++) { var x = 2 + (i % 4) * 8 + (Math.floor(i / 4) % 2) * 4, y = 12 - Math.floor(i / 4) * 5; disc(g, x + 3, y, 4, 2, RA.granite[1 + Math.floor(h2(i, seed) * 3)]); P(g, x + 2, y - 1, RA.granite[4]); }
      R(g, 3, 14, 28, 2, RA.moss[2]); IA.outlinePx(o, OUT); return { c: o.c, ax: 17, ay: 16 };
    });
  };
  NA.daisyChain = function () {
    ia(); return once('daisych', function () {
      var o = IA.cnv(18, 8), g = o.g, i; for (i = 0; i < 6; i++) { var x = 2 + i * 2.6, y = 4 + Math.sin(i) * 1.5; R(g, x, y, 2, 2, 0xf2f6fa); P(g, x, y, 0xe0bc54); }
      return { c: o.c, ax: 9, ay: 6 };
    });
  };
  NA.flowers = function (seed, s) {
    ia(); return once('flw' + (seed % 5) + (s || ''), function () {
      var o = IA.cnv(18, 12), g = o.g, i, COLS = s === 'autumn' ? [0xc8803a, 0xa85a3a, 0xdcbc5a] : [0xf2f6fa, 0x8a6ad8, 0xe0bc54, 0xd86a8a, 0x5a8ad8];
      if (s === 'winter') { disc(g, 9, 9, 7, 2, 0xdce4ee); R(g, 6, 7, 1, 2, 0x5a6a4a); R(g, 11, 6, 1, 3, 0x5a6a4a); return { c: o.c, ax: 9, ay: 11 }; }
      for (i = 0; i < 7; i++) { var x = 2 + h2(i, seed) * 14, y = 4 + h2(seed, i) * 6; R(g, x, y, 1, 11 - y, 0x4e6a32); if (s !== 'autumn' || i % 2) P(g, x, y, COLS[(i + seed) % COLS.length]); }
      return { c: o.c, ax: 9, ay: 11 };
    });
  };
  NA.bellgoat = function () {
    ia(); return once('bellgoat', function () {
      function fr(f, graze, brown) {
        var o = IA.cnv(30, 26), g = o.g, body = brown ? 0xa87c4a : 0xeeeae0, head = brown ? 0x8a6036 : 0xeeeae0;
        disc(g, 13, 14, 8, 5, body); R(g, 6 + f, 18, 2, 6, 0x5a5048); R(g, 18 - f, 18, 2, 6, 0x5a5048); R(g, 10, 18, 2, 6, 0x5a5048); R(g, 15, 18, 2, 6, 0x5a5048);
        var hy = graze ? 17 : 9; disc(g, 23, hy, 4, 3, head); R(g, 26, hy + 1, 2, 2, 0xd8c8c0); P(g, 24, hy - 1, 0x1a1a1e); R(g, 21, hy - 5, 1, 3, 0x8a7a5a); R(g, 24, hy - 5, 1, 3, 0x8a7a5a);
        R(g, 20, graze ? 15 : 13, 3, 3, 0xe0bc54); P(g, 21, graze ? 17 : 15, 0x8a6020);          // the bell
        IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 24 };
      }
      return { frames: { walk: [fr(0, false), fr(1, false)], graze: [fr(0, true)], walkB: [fr(0, false, 1), fr(1, false, 1)], grazeB: [fr(0, true, 1)] } };
    });
  };
  NA.marmot = function () {
    ia(); return once('marmot', function () {
      function fr(m) {
        var o = IA.cnv(16, 18), g = o.g, fur = 0x9a7a52;
        if (m === 'sit') { disc(g, 8, 13, 5, 4, fur); disc(g, 8, 8, 3, 3, fur); P(g, 9, 7, 0x1a1a1e); R(g, 7, 10, 2, 1, 0xc8a070); }
        else { R(g, 6, 6, 5, 10, fur); disc(g, 8, 5, 3, 3, fur); R(g, 5, 9, 1, 3, 0x7a5a3a); R(g, 11, 9, 1, 3, 0x7a5a3a); if (m === 'up') { P(g, 9, 4, 0x1a1a1e); R(g, 10, 6, 2, 1, 0xf2f6fa); } else { P(g, 6, 4, 0x1a1a1e); } }
        R(g, 4, 16, 8, 1, 0x6a5a3a); IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 17 };
      }
      return { frames: { sit: [fr('sit')], up: [fr('up')], innocent: [fr('innocent')] } };
    });
  };
  NA.bee = function () { ia(); return once('nbee', function () { var o = IA.cnv(7, 6), g = o.g; R(g, 1, 2, 5, 3, 0xe0bc54); R(g, 3, 2, 1, 3, 0x1a1a1e); R(g, 2, 0, 3, 2, 0xf2f6fa); return { c: o.c, ax: 3, ay: 5 }; }); };
  NA.cloudSheep = function () {
    ia(); return once('cloudsheep', function () {
      var o = IA.cnv(60, 26), g = o.g; disc(g, 22, 13, 14, 7, 0xf2f6fa); disc(g, 36, 12, 12, 8, 0xf2f6fa); disc(g, 28, 8, 10, 6, 0xffffff); disc(g, 47, 12, 4, 3, 0xd8dce4); P(g, 48, 11, 0x6a6a78);
      R(g, 20, 19, 1, 4, 0xc8ccd8); R(g, 28, 20, 1, 3, 0xc8ccd8); R(g, 36, 19, 1, 4, 0xc8ccd8); return { c: o.c, ax: 30, ay: 24 };
    });
  };
  // v46.2: the next peak, standing on the meadow's far (north-east) edge like the Corkscrew cliff does: its foot follows the map's back
  //   edges, and the meadow road runs on up the foothills in bends, smaller and smaller, to the zig-zag of the Corkscrew.
  NA.nearPeak = function (winter) {
    ia(); return once('nearpeak' + (winter ? 'w' : ''), function () {
      var W = 728, H = 490, ox = 190, oy = 252, cv = IA.cnv(W, H), g = cv.g, img = g.createImageData(W, H), D = img.data, x, y, i, EDGE = ox + 448;
      function px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; var q = (y * W + x) * 4; D[q] = (c >> 16) & 255; D[q + 1] = (c >> 8) & 255; D[q + 2] = c & 255; D[q + 3] = 255; }
      function mix(a, b, t) { t = Math.max(0, Math.min(1, t)); var r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t, gg = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t, bb = (a & 255) + ((b & 255) - (a & 255)) * t; return (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(bb); }
      function foot(x) { return oy + Math.min(Math.abs(x - ox), 448) / 2; }
      function hill(x) {                                                                                  // the top of the foothills
        var e = Math.min(1, x / 90, (W - x) / 90); return foot(x) - e * (52 + 16 * Math.sin(x * 0.021 + 1) + 9 * Math.sin(x * 0.053)) ;
      }
      var top = [];
      function mountain(cx, cy, kl, kr, far) {
        for (y = cy; y < H; y++) {
          var d = y - cy, j = (5 * Math.sin(y * 0.11 + cx) + 3 * Math.sin(y * 0.31 + cx) + 2 * h2(y >> 1, cx)) * Math.min(1, d / 40), xl = cx - d / kl - j, xr = cx + d / kr + j;
          var rd = cx + 11 * Math.sin(d * 0.045) + 5 * Math.sin(d * 0.13) + d * 0.05;                        // the ridge the light breaks on
          for (x = Math.max(0, Math.floor(xl)); x <= Math.min(W - 1, xr); x++) {
            if (y > hill(x) + 4) continue;
            var lit = x < rd, s = lit ? (rd - x) / (rd - xl + 1) : (x - rd) / (xr - rd + 1), rib = Math.sin(s * 11 + d * 0.035 + (lit ? 0 : 2) + 1.2 * Math.sin(d * 0.05));
            var snow = 74 + 26 * Math.sin(s * 8 + cx) + 14 * rib + (lit ? 0 : 14), c;
            if (d < snow) c = lit ? (rib > -0.3 ? 0xeef2f8 : 0xd4dce8) : (rib > 0.2 ? 0xc4cedd : 0xaab6ca);
            else { c = lit ? (rib > 0.1 ? 0x8a8a9e : 0x76768c) : (rib > 0.1 ? 0x626480 : 0x52546c); if (d < snow + 26 && rib > 0.75) c = lit ? 0xd4dce8 : 0xaab6ca; if (h2(x >> 1, y >> 1) < 0.05) c = mix(c, 0xb0b2c4, 0.35); }
            if (far) c = mix(c, 0xa8b8c8, 0.32);
            c = mix(c, winter ? 0xc8d2dc : 0x6e8a5a, (y - hill(x) + 46) / 46 * 0.55);                          // haze down into the foothills
            px(x, y, c); if (top[x] == null || y < top[x]) top[x] = y;
          }
        }
      }
      mountain(ox + 20, 150, 1.25, 1.1, true); mountain(ox + 436, 196, 1.3, 2.9, true); mountain(ox + 120, 104, 1.35, 1.2, true); mountain(ox + 372, 122, 1.2, 2.3, true);
      var PX = ox + 252, PY = 26; mountain(PX, PY, 1.55, 1.8, false);
      mountain(ox + 172, 176, 1.1, 1.0, false); mountain(ox + 346, 196, 1.0, 1.9, false);
      // the foothills
      var GR = winter ? [0xdce4ec, 0xcdd8e2, 0xe8eef4] : [0x6a9844, 0x72a04a, 0x5e8c3c];
      for (x = 0; x < W; x++) for (y = Math.floor(hill(x)); y < Math.min(H, foot(x)); y++) {
        var d2 = y - hill(x), hh = foot(x) - hill(x), f = IA.fbm(x * 0.03, y * 0.05), e2 = Math.min(1, x / 70, (W - 1 - x) / 70); if (h2(x, y) > e2 * 1.3) continue;
        var c3 = f > 0.58 ? GR[1] : f < 0.36 ? GR[2] : GR[0]; if (d2 < 2) c3 = mix(c3, 0xffffff, 0.18); else c3 = mix(c3, 0x5a6a5a, 0.34 * (1 - d2 / hh));
        if (!winter && h2(x * 3, y) < 0.012) c3 = [0xf2f6fa, 0xe0bc54, 0x8a6ad8][(x + y) % 3];
        px(x, y, c3);
      }
      // the brook comes down off the hill, from a little spring
      for (y = -16; y <= 28; y++) { var bw = 1 + (y + 16) * 0.1, bx = ox + 67 + 5 * Math.sin((28 - y) * 0.13); for (x = -Math.ceil(bw) - 1; x <= bw + 1; x++) px(bx + x, oy + y, Math.abs(x) > bw ? (winter ? 0xb8c4cc : 0x8a8a7a) : winter ? 0xa8c4d8 : h2(x + 9, y) < 0.2 ? 0x8ab4d0 : 0x4a84a8); }
      // the road: from the meadow's edge, up over the foothills, then the tiny zig-zag of the Corkscrew on the rock, and a glint of gold at its top
      var R0 = [[270, 135, 13], [268, 124, 11], [282, 113, 9], [294, 103, 7.5], [284, 94, 6], [268, 86, 5], [270, 78, 4], [284, 70, 3.4], [286, 60, 3]];
      function dot(cx, cy, w, c, c2) { for (var yy = -w / 2; yy <= w / 2; yy += 1) for (var xx = -w; xx <= w; xx += 1) if ((xx * xx) / (w * w) + (yy * yy) / (w * w / 4 + 0.1) <= 1) px(cx + xx, cy + yy, c2 && h2(Math.round(cx + xx) >> 2, Math.round(cy + yy) >> 1) < 0.4 ? c2 : c); }
      [0, 1].forEach(function (pass) { for (i = 1; i < R0.length; i++) for (var t = 0; t <= 1; t += 0.03) { var a = R0[i - 1], b = R0[i], w = a[2] + (b[2] - a[2]) * t; dot(ox + a[0] + (b[0] - a[0]) * t, oy + a[1] + (b[1] - a[1]) * t, w * 0.8 + (pass ? 0 : 1.6), pass ? 0xb4a07a : winter ? 0xa8b0b8 : 0x7a8a4a, pass ? 0xa8946e : 0); } });
      var Z = [[286, 60], [304, 50], [274, 38], [300, 28], [276, 17], [296, 8], [284, 0]];
      for (i = 1; i < Z.length; i++) for (var tt = 0; tt <= 1; tt += 0.02) { var zx = ox + Z[i - 1][0] + (Z[i][0] - Z[i - 1][0]) * tt, zy = oy + Z[i - 1][1] + (Z[i][1] - Z[i - 1][1]) * tt; px(zx, zy + 2, 0x3e4056); px(zx, zy + 1, 0xb4a07a); px(zx, zy, i < 4 ? 0xb4a07a : 0x9a8c74); }
      for (y = -7; y <= 0; y++) for (x = -3; x <= 3; x++) if (y > -5 || Math.abs(x) < 2) px(ox + 282 + x, oy - 1 + y, Math.abs(x) === 3 || y < -5 ? 0xe0bc54 : 0x4a2e18);
      g.putImageData(img, 0, 0);
      return { c: cv.c, ax: ox, ay: oy, glow: { x: 282 - 10, y: PY + 74 - oy } };
    });
  };

  // ---------- the Corkscrew ----------
  // the cliff face, painted to sit behind the map's two back edges (its bottom follows the iso edges: y = |x - ox| / 2 + oy)
  // v46.2: the way up is a real carved road: wide stone shelves cut into the rock (a dark cut above, a lit edge, a built-up wall and a
  //   shadow below), stairs one way and level shelves the other, round landings at each turn and a rope rail on the drop side. It joins
  //   the map's road at the cliff foot and ends on the terrace of the great door, which leans with the right-hand wall.
  NA.cliff = function (o) {
    ia(); return once('cliff' + o.W + 'x' + o.H + (o.snow ? 's' : ''), function () {
      var W = o.W, H = o.H, ox = o.ox, oy = o.oy, cv = IA.cnv(W, H), g = cv.g, RA = ramps(), x, y, i;
      var img = g.createImageData(W, H), D = img.data;
      function px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; var q = (y * W + x) * 4; D[q] = (c >> 16) & 255; D[q + 1] = (c >> 8) & 255; D[q + 2] = c & 255; D[q + 3] = 255; }
      function dim(x, y, k) { var q = (y * W + x) * 4; D[q] *= k; D[q + 1] *= k; D[q + 2] *= k; }
      var falls = { x0: ox + 228, x1: ox + 242, y0: 0 };
      function terY(x) { return 111 + (x - ox - 100) * 0.5; }                                             // the terrace runs with the wall
      var door = { x: ox + 52, y: Math.round(terY(ox + 52)) - 6 }, ledge = { x: ox + 88, y: Math.round(terY(ox + 88)) + 3 };
      var path = [[ox + 30, oy + 15], [ox + 188, oy - 17], [ox + 26, oy - 102], [ox + 184, oy - 134], [ox + 30, oy - 215], [ox + 152, oy - 241], [ox + 100, 111]];
      var scorch = [[ox - 150, oy - 30], [ox + 8, 26]];
      function bottom(x) { return Math.abs(x - ox) / 2 + oy; }
      function topAt(x) { var k = x < ox ? (ox - x) / ox : (x - ox) / (W - ox), fall = Math.pow(Math.min(1, k), 2.0); return Math.min(bottom(x) - 1, 18 + 10 * Math.sin(x * 0.03) + 6 * Math.sin(x * 0.11) + fall * (bottom(x) - 18)); }
      function segD(px, py, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)); return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); }
      falls.y0 = Math.round(Math.max(topAt(falls.x0 - 2), topAt(falls.x1 + 2))) + 1;
      // the rock: layers that run with each wall, broken into crags
      for (x = 0; x < W; x++) {
        var t0 = topAt(x), b0 = Math.min(H, bottom(x));
        for (y = Math.max(0, Math.floor(t0)); y < b0; y++) {
          var up = b0 - y, wob = Math.sin(x * 0.05) * 5 + Math.sin(x * 0.17) * 2, lay = up + wob, stra = Math.floor(lay / 11), inL = ((lay % 11) + 11) % 11;
          var col = Math.floor((x + Math.sin(y * 0.021) * 9 + h2(stra, 5) * 22) / 30), cn = h2(col, stra), big = IA.fbm(x * 0.018 + 4, up * 0.014 + 9), n = h2(x >> 1, y >> 1);
          var c = sh(RA.granite, x < ox ? 'L' : 'R', 0.3 + (big - 0.5) * 1.5 + (cn - 0.5) * 0.3 + (n - 0.5) * 0.14 - (y - t0) / H * 0.2 + (inL < 1.5 && cn < 0.75 ? -0.45 : inL > 9.4 && cn > 0.3 ? 0.22 : 0), x, y);
          if (inL > 10 && h2(x >> 2, stra) < 0.34) c = o.snow ? 0xe8eef4 : RA.moss[2];                                                // ledges: moss (snow in winter)
          if (y - t0 < 6 + 3 * Math.sin(x * 0.2)) c = o.snow || y - t0 < 3 ? 0xeef2f8 : 0xcfd8e4;                                      // snowy crest
          if (up < 5 && h2(x >> 1, y) < 0.8 - up * 0.12) c = up < 2 ? 0x3a5228 : 0x4a4a46;                                            // grass and rubble at the foot
          if (x >= falls.x0 - 2 && x <= falls.x1 + 2 && y > falls.y0) c = 0x2a3440;                                                   // the falls' wet gully (the water is drawn on top)
          px(x, y, c);
          var sd = segD(x, y, scorch[0], scorch[1]), fk = (scorch[0][1] - y) / (scorch[0][1] - scorch[1][1]);
          if (sd < 3.4 - fk * 1.4 && h2(x, y) < 0.86) px(x, y, (x + y) % 4 ? 0x1e1a1e : 0x3a2a24); else if (sd < 7 - fk * 3 && n < 0.5) dim(x, y, 0.72);   // the scorch streak, with a singed edge
        }
      }
      // the road's shape: 1 level shelf, 2 stairs, 3 landing, 4 terrace
      var M = new Uint8Array(W * H);
      function mark(x, y, v) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < Math.min(H, bottom(x))) M[y * W + x] = v; }
      function wAt(y) { return 7 + 4 * Math.max(0, Math.min(1, (y - 110) / 280)); }                       // wider low down (nearer)
      for (i = 1; i < path.length; i++) {
        var a = path[i - 1], b = path[i], xa = Math.min(a[0], b[0]), xb = Math.max(a[0], b[0]);
        for (x = xa; x <= xb; x++) { var k = (x - a[0]) / (b[0] - a[0]), yc = a[1] + (b[1] - a[1]) * k, w = wAt(yc) + (i === 1 ? Math.max(0, 7 - (x - a[0]) * 0.25) : 0); for (y = Math.round(yc - w / 2); y < yc + w / 2; y++) mark(x, y, b[0] > a[0] ? 2 : 1); }
      }
      for (i = 0; i < path.length - 1; i++) { var p = path[i], rw = i ? wAt(p[1]) * 1.15 : 11, rh = i ? wAt(p[1]) * 0.72 : 9, dirx = i ? (p[0] > ox + 100 ? 3 : -3) : 0; for (y = -rh; y <= rh; y++) for (x = -rw; x <= rw; x++) if ((x * x) / (rw * rw) + (y * y) / (rh * rh) <= 1) mark(p[0] + dirx + x, p[1] + y, 3); }
      for (x = ox + 14; x <= ox + 112; x++) for (y = Math.round(terY(x)) - 7; y <= terY(x) + 6; y++) mark(x, y, 4);
      function m(x, y) { return x >= 0 && y >= 0 && x < W && y < H ? M[y * W + x] : 0; }
      // below each edge: a built-up stone wall, then its shadow on the rock
      for (x = 0; x < W; x++) for (y = 1; y < H - 1; y++) {
        if (!m(x, y) || m(x, y + 1)) continue;
        var wl = m(x, y) === 4 ? 11 : Math.round(wAt(y) * 0.75), dd;
        if (y + 2 >= bottom(x)) continue;
        for (dd = 1; dd <= wl + 5; dd++) {
          var yy = y + dd; if (yy >= bottom(x) - 1 || m(x, yy)) break;
          if (dd <= wl) { var row = Math.floor(dd / 4), sx = x + row * 3; px(x, yy, dd === 1 ? 0xa8a8b0 : sx % 7 === 0 || dd % 4 === 0 ? 0x34343c : [0x7a7a84, 0x6c6c76, 0x868690][Math.floor(h2(Math.floor(sx / 7), row + i) * 3)]); }
          else dim(x, yy, 0.5 + (dd - wl) * 0.09);
        }
      }
      // above each shelf: the cut into the rock, dark at the back, with a lit lip
      for (x = 0; x < W; x++) for (y = 9; y < H; y++) {
        if (!m(x, y) || m(x, y - 1)) continue;
        if (m(x, y) === 4) continue;
        var cut = Math.round(wAt(y) * 0.62), blocked = false; for (dd = 1; dd <= cut + 1; dd++) if (m(x, y - dd)) blocked = true;
        for (dd = 1; dd <= cut; dd++) { if (m(x, y - dd)) break; px(x, y - dd, [0x26262c, 0x2e2e36, 0x383840, 0x42424a][Math.min(3, Math.floor((cut - dd) * 0.5 + h2(x >> 1, dd) * 1.2))]); }
        if (!blocked) px(x, y - cut - 1, o.snow ? 0xe8eef4 : 0x8e8e98);
      }
      // the surface: the same dusty colours as the road below, stair treads on the climbing legs, dwarf-cut flags on the terrace
      for (x = 0; x < W; x++) for (y = 0; y < H; y++) {
        var v = m(x, y); if (!v) continue;
        var c2;
        if (v === 4) { var su = (x - ox) % 10, sv = Math.round(y - terY(x) + 7); c2 = su === 0 || sv === 5 ? 0x5c5c6a : [0x8a8a96, 0x9a9aa6, 0x82828e][Math.floor(h2(Math.floor((x - ox) / 10), sv > 5 ? 1 : 0) * 3)]; }
        else if (v === 2) { var st = ((x - ox) % 6 + 6) % 6; c2 = st === 0 ? 0x7a6848 : st === 1 ? 0xc8b48c : st > 3 ? 0x9a8862 : 0xa8946e; }
        else c2 = [0xa8946e, 0x9a8862, 0xb4a07a][Math.floor(h2(x >> 2, y >> 1) * 3)];
        if (v !== 4 && (!m(x, y - 1) || !m(x, y - 2))) c2 = 0x6e6048;                                      // the shadow of the overhang
        if (!m(x, y + 1) && y + 2 < bottom(x)) c2 = v === 4 ? 0xc0c0ca : 0xd8c69c;                          // the worn, lit edge
        if (o.snow && h2(x >> 1, y >> 1) < 0.4) c2 = 0xe4eaf2;
        px(x, y, c2);
      }
      // the rope rail along the drop
      function rail(x, y, post) { var h; if (post) for (h = 0; h < 7; h++) px(x, y - h, h === 6 ? 0x8a6036 : 0x4a2e18); }
      for (x = ox + 44; x < ox + 208; x++) for (y = 1; y < H - 1; y++) {
        var v2 = m(x, y); if (!v2 || v2 === 4 || m(x, y + 1)) continue;
        if (y + 14 > bottom(x)) continue;
        var ph = (x - ox) % 14; if (ph === 0) rail(x, y, true); else px(x, y - 5 + (ph > 3 && ph < 11 ? 1 : 0), 0x8a6a3a);
      }
      // the great door: a carved arch leaning with the wall, set deep, two shut leaves with iron bands, a pillar each side, gold runes over it
      var DW = 19, DH = 46;
      function dpx(xx, yy, c) { px(door.x + xx, door.y + yy + Math.floor(xx / 2), c); }
      for (y = -DH - 4; y <= 0; y++) for (x = -DW - 8; x <= DW + 8; x++) {
        var r = Math.hypot(x, Math.min(0, y + DH * 0.52) * (DW / (DH * 0.48))), cc = null;
        if (Math.abs(x) > DW + 3) { if (y > -DH + 8) cc = y > -4 || y < -DH + 13 ? 0x9a9aa6 : Math.abs(x) === DW + 8 ? 0x4a4a56 : (x + 60) % 3 === 0 ? 0x6c6c78 : 0x82828e; }   // the pillars
        else if (r > DW + 3) cc = null;
        else if (r > DW) cc = 0x8a8a96;
        else if (r > DW - 2) cc = 0xc89a34;
        else if (x < 0 && r > DW - 6) cc = r > DW - 3 ? 0x5a5a66 : 0x3a3a44;                                                                             // the inside of the far jamb
        else { cc = x === 1 ? 0x1a1008 : (x + 40) % 5 === 0 ? 0x4a2e18 : 0x6e4828; if (Math.abs(y + 10) < 2 || Math.abs(y + 28) < 2) cc = 0x3a3a42; if ((x === -1 || x === 3) && y > -21 && y < -17) cc = 0xe0bc54; }
        if (cc != null) dpx(x, y, cc);
      }
      for (x = -10; x <= 10; x += 4) { dpx(x, -DH - 5, 0xe0bc54); dpx(x + 1, -DH - 5, 0xe0bc54); dpx(x + (x % 8 ? 0 : 1), -DH - 4, 0xe0bc54); }
      // the lip of the falls, the ladder from the third turn up to the winch deck, and the deck's braces
      for (x = falls.x0 - 1; x <= falls.x1 + 1; x++) for (y = Math.round(topAt(x)) - 1; y < falls.y0 + 2; y++) px(x, y, (y + x * 7) % 13 < 3 ? 0xf2f6fa : (y + x * 2) % 7 < 3 ? 0x8ab4d0 : 0x5a8aac);
      var dk = { x: ox + 187, y: 178 };                                                                    // the deck's north corner
      for (y = dk.y + 14; y < path[3][1] + 2; y++) { px(ox + 186, y, 0x5a3a1a); px(ox + 192, y, 0x5a3a1a); if (y % 4 === 0) for (x = 187; x < 192; x++) px(ox + x, y, 0x8a6036); }
      [[-20, 14], [4, 27], [24, 17]].forEach(function (q) { for (var t = 0; t < 22; t++) { px(dk.x + q[0] + (q[0] < 0 ? t * 0.5 : -t * 0.25), dk.y + q[1] + t, 0x4a2e18); px(dk.x + q[0] + 1 + (q[0] < 0 ? t * 0.5 : -t * 0.25), dk.y + q[1] + t, 0x6e4828); } });
      g.putImageData(img, 0, 0);
      return { c: cv.c, topAt: topAt, ax: ox, ay: oy, path: path, door: door, falls: falls, scorch: scorch, ledge: ledge, deck: dk, W: W, H: H };
    });
  };
  NA.winchDeck = function () {                       // v46.2: the timber deck the winch house stands on
    ia(); return once('winchdeck', function () {
      var A1 = 1.95, B1 = 1.65;
      return IA.vox({ a0: -0.1, a1: A1 + 0.05, b0: -0.1, b1: B1 + 0.05, zmax: 6, outline: OUT,
        solid: function (a, b, z) { return a >= -0.05 && a <= A1 && b >= -0.05 && b <= B1 && z >= 0 && z < 4 ? 1 : 0; },
        color: function (a, b, z, face, m, top) { return top ? (Math.floor(a * 7) % 2 ? 0x8a6036 : 0x7a5430) : z === 3 ? 0x6e4828 : 0x4a2e18; } });
    });
  };
  NA.viewBench = function () {                       // a log bench, set along gx
    ia(); return once('viewbench', function () {
      return IA.vox({ a0: -0.05, a1: 1.05, b0: -0.05, b1: 0.4, zmax: 9, outline: OUT,
        solid: function (a, b, z) { if (a < 0 || a > 1 || b < 0 || b > 0.35 || z < 0) return 0; if (z >= 5 && z < 8) return 1; return z < 5 && (a < 0.16 || a > 0.84) ? 2 : 0; },
        color: function (a, b, z, face, m, top) { return m === 2 ? 0x4a2e18 : top ? (Math.floor(b * 14) % 2 ? 0xa87c4a : 0x966c3e) : 0x6e4828; } });
    });
  };
  NA.falls = function (f, frozen, len) {
    ia(); return once('falls' + f + (frozen ? 'i' : '') + len, function () {
      var o = IA.cnv(18, len), g = o.g, x, y;
      for (y = 0; y < len; y++) for (x = 1; x < 17; x++) {
        var c = frozen ? ((x * 3 + y) % 11 === 0 ? 0xf2f6fa : (x % 4 === 0 ? 0xa8c4d8 : 0xcfdce8)) : (((y + f * 5 + x * 7) % 13 < 2) ? 0xf2f6fa : ((y + f * 3 + x * 2) % 7 < 3 ? 0x8ab4d0 : 0x5a8aac));
        if (!frozen && (x === 1 || x === 16)) c = 0xdce8f0;
        g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
      }
      return { c: o.c, ax: 9, ay: 0 };
    });
  };
  NA.spray = function (f) {
    ia(); return once('spray' + f, function () {
      var o = IA.cnv(40, 16), g = o.g, i; for (i = 0; i < 24; i++) { var a = h2(i, f) * Math.PI, r = 4 + h2(f, i) * 14; R(g, 20 + Math.cos(a) * r, 13 - Math.sin(a) * r * 0.6, 2, 1, i % 3 ? 0xf2f6fa : 0xcfdce8); }
      return { c: o.c, ax: 20, ay: 14 };
    });
  };
  NA.basket = function () {
    ia(); return once('basket', function () {
      var o = IA.cnv(18, 22), g = o.g; R(g, 8, 0, 1, 8, 0x5a5048); R(g, 3, 8, 12, 1, 0x5a5048); R(g, 2, 9, 14, 10, 0xa87c4a); for (var x = 3; x < 16; x += 3) R(g, x, 9, 1, 10, 0x6e4828); R(g, 2, 12, 14, 1, 0x8a6036); R(g, 2, 16, 14, 1, 0x8a6036);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 9, ay: 0 };
    });
  };
  NA.liftPost = function () {
    ia(); return once('liftpost', function () {
      var o = IA.cnv(36, 60), g = o.g; R(g, 4, 6, 3, 52, 0x5a3a1a); R(g, 29, 6, 3, 52, 0x5a3a1a); R(g, 2, 4, 32, 4, 0x8a6036); disc(g, 18, 9, 5, 5, 0x6a6a72); disc(g, 18, 9, 2, 2, 0x3a3a42);
      R(g, 6, 50, 24, 4, 0xa87c4a); R(g, 6, 54, 24, 2, 0x6e4828);                                    // the boarding step
      R(g, 31, 20, 1, 6, 0x3a2414); disc(g, 31, 28, 3, 3, 0xe0bc54); P(g, 31, 30, 0x8a6020);           // the bell
      IA.outlinePx(o, OUT); return { c: o.c, ax: 18, ay: 57 };
    });
  };
  NA.sorryRock = function (seed) {
    ia(); return once('sorryrock' + (seed % 3), function () {
      var o = IA.cnv(22, 20), g = o.g, RA = ramps(); disc(g, 11, 11, 9, 8, RA.granite[2]); disc(g, 9, 9, 5, 4, RA.granite[3]); P(g, 7, 7, RA.granite[4]);
      P(g, 8, 11, 0x1a1a1e); P(g, 13, 11, 0x1a1a1e); R(g, 9, 14, 4, 1, 0x3a3a42); if (seed % 3 === 1) R(g, 5, 4, 6, 2, RA.moss[3]);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 11, ay: 19 };
    });
  };
  NA.sorry = function () {
    ia(); return once('sorrybub', function () {
      var o = IA.cnv(34, 16), g = o.g; R(g, 1, 1, 32, 11, 0xf2f6fa); R(g, 6, 12, 3, 2, 0xf2f6fa);
      // "sorry" in a tiny pixel hand: s o r r y
      var G = { s: ['111', '100', '111', '001', '111'], o: ['111', '101', '101', '101', '111'], r: ['110', '101', '110', '101', '101'], y: ['101', '101', '111', '001', '111'] };
      'sorry'.split('').forEach(function (ch, i) { G[ch].forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') P(g, 4 + i * 5 + xx, 4 + yy, 0x3a3a42); }); });
      IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 15 };
    });
  };
  NA.swift = function (f) {
    ia(); return once('swift' + f, function () {
      var o = IA.cnv(14, 8), g = o.g; R(g, 5, 3, 4, 2, 0x2a2a36); P(g, 9, 3, 0xf2f6fa);
      if (f) { R(g, 1, 1, 4, 1, 0x2a2a36); R(g, 9, 1, 4, 1, 0x2a2a36); } else { R(g, 1, 5, 4, 1, 0x2a2a36); R(g, 9, 5, 4, 1, 0x2a2a36); }
      return { c: o.c, ax: 7, ay: 4 };
    });
  };
  NA.lizard = function (col) {
    ia(); return once('lizard' + col, function () {
      var o = IA.cnv(18, 8), g = o.g; R(g, 4, 3, 8, 2, col); R(g, 12, 3, 3, 2, col); P(g, 14, 3, 0x1a1a1e); R(g, 1, 4, 3, 1, col); R(g, 5, 5, 1, 2, col); R(g, 10, 5, 1, 2, col); R(g, 5, 1, 1, 2, col); R(g, 10, 1, 1, 2, col);
      return { c: o.c, ax: 9, ay: 7 };
    });
  };
  NA.otter = function () {
    ia(); return once('notter', function () {
      function fr(m, k) {
        var o = IA.cnv(20, 14), g = o.g, fur = 0x6e4828;
        if (m === 'slide') { R(g, 7, 1, 6, 10, fur); disc(g, 10, 10, 3, 3, fur); R(g, 8, 11, 4, 2, 0xc8a070); P(g, 9, 10, 0x1a1a1e); P(g, 11, 10, 0x1a1a1e); R(g, 5, 4 + k, 2, 1, fur); R(g, 13, 4 + k, 2, 1, fur); }
        else { R(g, 3, 8, 12, 3, fur); disc(g, 16, 8, 3, 2, fur); P(g, 17, 7, 0x1a1a1e); R(g, 2, 11, 16, 1, 0x8ab4d0); }
        IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 12 };
      }
      return { frames: { slide: [fr('slide', 0), fr('slide', 1)], swim: [fr('swim', 0)] } };
    });
  };
})();
