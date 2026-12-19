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
 *   basket(), liftPost(), sorryRock(seed), sorry(), dwarf(f), spray(f)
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
  NA.nearPeak = function () {
    ia(); return once('nearpeak', function () {
      var W = 520, H = 230, o = IA.cnv(W, H), g = o.g, x, y, PX = 280;
      function ridge(x) { return (Math.max(0, 215 - Math.abs(x - PX) * 1.05) + Math.max(0, 110 - Math.abs(x - 110) * 0.9) + Math.max(0, 130 - Math.abs(x - 420) * 0.9) + 6 * Math.sin(x * 0.13) + 26) * Math.min(1, x / 60, (W - x) / 60); }
      function mix(a, b, t) { var r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t, gg = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t, bb = (a & 255) + ((b & 255) - (a & 255)) * t; return (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(bb); }
      for (x = 0; x < W; x++) {
        var top = H - ridge(x), lit = ridge(x + 9) > ridge(x - 9);
        for (y = Math.max(0, Math.floor(top)); y < H; y++) {
          var d = y - top, snow = 44 + 16 * Math.sin(x * 0.06) + 6 * Math.sin(x * 0.21);
          var c = d < snow ? (lit ? 0xeef2f8 : 0xb8c2d2) : (lit ? 0x7e7e94 : 0x5a5c74);
          if (d > snow && (x * 5 + y * 3) % 37 === 0) c = lit ? 0xa0a2b6 : 0x82849c;
          c = mix(c, 0x6e8a52, Math.min(1, Math.max(0, (y - (H - 70)) / 70)) * 0.8);
          g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
        }
      }
      return { c: o.c, ax: PX, ay: H, glow: { x: 0, y: -(ridge(PX) - 34) } };
    });
  };

  // ---------- the Corkscrew ----------
  // the cliff face, painted to sit behind the map's two back edges (its bottom follows the iso edges: y = |x - ox| / 2 + oy)
  NA.cliff = function (o) {
    ia(); return once('cliff' + o.W + 'x' + o.H + (o.snow ? 's' : ''), function () {
      var W = o.W, H = o.H, ox = o.ox, oy = o.oy, cv = IA.cnv(W, H), g = cv.g, RA = ramps(), x, y;
      var falls = { x0: ox + 222, x1: ox + 236, y0: 0 }, door = { x: ox + 50, y: 52 }, ledge = { x: ox + 82, y: 70 };
      // the switchback path: zig-zag legs from the cliff foot up to the ledge by the door
      var path = [[ox + 30, oy + 18], [ox + 150, oy - 22], [ox - 60, oy - 70], [ox + 150, oy - 120], [ox - 40, oy - 168], [ox + 120, oy - 212], [ledge.x, ledge.y + 4]];
      var scorch = [[ox - 150, oy - 30], [ox + 60, 20]];
      function bottom(x) { return Math.abs(x - ox) / 2 + oy; }
      function topAt(x) { var k = x < ox ? (ox - x) / ox : (x - ox) / (W - ox), fall = Math.pow(Math.min(1, k), 2.0); return Math.min(bottom(x) - 1, 18 + 10 * Math.sin(x * 0.03) + 6 * Math.sin(x * 0.11) + fall * (bottom(x) - 18)); }
      function segD(px, py, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)); return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); }
      falls.y0 = Math.round(topAt((falls.x0 + falls.x1) / 2)) + 3;
      function onPath(x, y) { for (var i = 1; i < path.length; i++) if (segD(x, y, path[i - 1], path[i]) < 2.6) return true; return false; }
      for (x = 0; x < W; x++) {
        var t0 = topAt(x), b0 = Math.min(H, bottom(x));
        for (y = Math.max(0, Math.floor(t0)); y < b0; y++) {
          var stra = Math.floor((y + Math.sin(x * 0.05) * 6) / 9), col = Math.floor((x + Math.sin(y * 0.021) * 9) / 26), cn = h2(col, 77), n = h2(Math.floor(x / 4) + stra * 31, stra);
          var face = cn < 0.5 ? 'L' : 'R', crack = ((x + Math.round(Math.sin(y * 0.021) * 9)) % 26 === 0) && h2(col, stra) < 0.7;
          var c = sh(RA.granite, face, 0.25 + (n - 0.5) * 0.18 + (cn - 0.5) * 0.3 + (((y + Math.round(Math.sin(x * 0.05) * 6)) % 9 === 0 && n < 0.6) ? -0.3 : 0) - (y - t0) / H * 0.25 + (crack ? -0.5 : 0), x, y);
          if (((y + Math.round(Math.sin(x * 0.05) * 6)) % 9 === 1) && h2(x >> 2, stra) < 0.5) c = o.snow ? 0xe8eef4 : RA.moss[2];       // ledges: moss (snow in winter)
          if (y - t0 < 6 + 3 * Math.sin(x * 0.2)) c = o.snow || y - t0 < 3 ? 0xeef2f8 : 0xcfd8e4;                                      // snowy crest
          if (onPath(x, y)) c = (x + y) % 5 === 0 ? 0x8a7a5a : 0xb49c74;
          if (x >= falls.x0 - 2 && x <= falls.x1 + 2 && y > falls.y0) c = 0x2a3440;                                                   // the falls' wet gully (the water is drawn on top)
          if (Math.abs(segD(x, y, scorch[0], scorch[1])) < 2.2 + (x - scorch[0][0]) * 0.006 && h2(x, y) < 0.85) c = (x + y) % 4 ? 0x1e1a1e : 0x3a2a24;   // the scorch streak
          g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
        }
      }
      // path edges: little wooden rails on the outside of each bend
      for (var i = 1; i < path.length - 1; i++) { var p = path[i]; R(g, p[0] - 3, p[1] - 5, 1, 5, 0x5a3a1a); R(g, p[0] + 3, p[1] - 5, 1, 5, 0x5a3a1a); R(g, p[0] - 4, p[1] - 5, 9, 1, 0x8a6036); }
      // the great door: a carved arch in the rock, two shut leaves, bands of iron, runes in the lintel
      for (y = -30; y <= 0; y++) for (x = -18; x <= 18; x++) { var r = Math.hypot(x, Math.min(0, y + 12) * 1.4); if (r > 18) continue; var cc = r > 15 ? 0x8a8a96 : r > 13 ? 0x5a5a66 : (x === 0 ? 0x1a1a1e : (Math.abs(y + 6) < 1 || Math.abs(y + 20) < 1 ? 0x3a3a42 : 0x6e4828)); g.fillStyle = hex(cc); g.fillRect(door.x + x, door.y + y, 1, 1); }
      for (x = -10; x <= 10; x += 4) R(g, door.x + x, door.y - 35, 2, 2, 0xe0bc54);
      R(g, door.x - 30, door.y + 1, 72, 3, 0x6c6c78); R(g, door.x - 30, door.y + 4, 72, 1, 0x3a3a42);                                // the ledge in front
      return { c: cv.c, topAt: topAt, ax: ox, ay: oy, path: path, door: door, falls: falls, scorch: scorch, ledge: ledge, W: W, H: H };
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
  NA.dwarf = function (f) {
    ia(); return once('dwarf' + f, function () {
      var o = IA.cnv(16, 22), g = o.g;
      R(g, 4, 12, 8, 8, 0x5a6a8a); R(g, 4, 20, 3, 2, 0x3a2414); R(g, 9, 20, 3, 2, 0x3a2414);                    // body, boots
      disc(g, 8, 8 + f, 3, 3, 0xd8a070); R(g, 4, 3 + f, 8, 3, 0x8a8a96); R(g, 7, 1 + f, 2, 2, 0xe0bc54);        // head, iron helm with a gold crest
      R(g, 5, 9 + f, 6, 7, 0xb05a2a); R(g, 6, 16, 4, 2, 0xb05a2a); P(g, 6, 8 + f, 0x1a1a1e); P(g, 9, 8 + f, 0x1a1a1e);   // the beard (very large, very red)
      R(g, 3, 14, 10, 2, 0x4a5a7a);                                                                              // arms folded
      IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 21 };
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
