/* Griffinwood Village - js/under-art.js  (v43)  Art for Underneath, the tunnels under Griffinwood
 * Plain browser script; attaches GW.UnderArt. Needs js/island-art.js (GW.IslandArt). Painted at half resolution, shown at scale 2.
 * The look: warm brown earth, old brick at the foot of the walls (somebody built these), timber props, roots hanging from the ceiling,
 * lantern light, moss. Cosy, never spooky. Everything is original.
 *   tunnel(o)     the back walls and ceiling behind a map's two back edges (like GW.HoldArt.cavern). o: { key, W, H, ox, oy,
 *                 mouths: [[hx, hy, kind]] (kind 'well' a ladder up to a disc of daylight, 'vault' stone steps up, 'library' wooden
 *                 steps up past the back of a bookcase, 'rail' a low round tunnel with rails, 'arch' a plain dark arch),
 *                 plaques: [[hx, hy]] (painted signs), mush: true (glowcap colours) }; returns { c, ax, ay }
 *   mole(pal)     frames idle[2], walk[2], talk[1]. pal: { coat, cap, specs: true } (velvet fur, pink paws, big round spectacles)
 *   burrow(kind)  a moss-topped earth mound with a round door (kind 'red' | 'green' | 'old' (a timber door in a brick arch))
 *   signpost(n)   a wooden signpost with n arms; board(); worms(f); pool(); frog(f); glowworm(); bookworm(f); pick(); bucket(); rope()
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var UA = (GW.UnderArt = GW.UnderArt || {});
  var IA = null;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function P(g, x, y, c) { IA.P(g, Math.round(x), Math.round(y), c); }
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function h2(a, b) { return IA.h2(a, b); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function hex(c) { return '#' + ('000000' + (c >>> 0).toString(16)).slice(-6); }
  function mix(a, b, t) { var r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t, gg = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t, bb = (a & 255) + ((b & 255) - (a & 255)) * t; return (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(bb); }
  var OUT = 0x1a120e, CACHE = {};
  function once(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away
  var EARTH = UA.EARTH = [0x1e1612, 0x2e221a, 0x3e2e22, 0x52402e, 0x6a5440];
  var BRICK = UA.BRICK = [0x4a2a1e, 0x7a4430, 0x8e5238, 0xa4644a, 0xb87a5a];
  var WOOD = UA.WOOD = [0x3a2414, 0x5a3a20, 0x7a5232, 0x9a6c44];
  var MOSS = UA.MOSS = [0x2e4a24, 0x3e6230, 0x527a3a, 0x6a9248];
  var GOLD = 0xe0bc54;

  // ------------------------------------------------------------------ the tunnel walls and ceiling
  UA.tunnel = function (o) {
    ia(); return once('tunnel' + (o.key || '') + (o.open ? 'o' : '') + o.W + 'x' + o.H, function () {
      var W = o.W, H = o.H, ox = o.ox, oy = o.oy, cv = IA.cnv(W, H), g = cv.g, x, y, i;
      var ROCK = o.mush ? [0x1a1420, 0x2a2030, 0x3a2c40, 0x4a3a4e, 0x5c4a5e] : EARTH;
      function bottom(x) { return Math.abs(x - ox) / 2 + oy; }
      for (x = 0; x < W; x++) {
        var b0 = Math.min(H, bottom(x));
        for (y = 0; y < b0; y++) {
          var up = b0 - y, c;
          if (up < 44) {                                                                                   // old brick at the foot of the wall
            var row = Math.floor(up / 6), brick = Math.floor((x + (row % 2) * 6) / 12);
            c = BRICK[1 + Math.floor(h2(brick, row + 7) * 3)]; if (up % 6 === 0 || (x + (row % 2) * 6) % 12 === 0) c = BRICK[0];
            if (up >= 42) c = WOOD[1];                                                                     // a timber sill along the top of the brick
            if (o.mush && h2(x >> 1, up >> 1) < 0.12) c = MOSS[1 + Math.floor(h2(up, x) * 2)];
          } else {
            var n = IA.fbm(x * 0.05, y * 0.08), k = Math.min(1, (up - 44) / 220), blk = h2(Math.floor(x / 6) + Math.floor(y / 4) * 97, 5);
            c = ROCK[Math.max(0, Math.min(4, Math.round(2.4 - k * 1.9 + (n - 0.5) * 1.4 + (blk - 0.5) * 0.4)))];
            if (h2(x >> 1, y >> 1) < 0.004 && k < 0.7) c = o.mush ? 0x8ad8c8 : 0x8a7a5a;                     // pebbles (glints of spore, in the caverns)
            var edge = Math.min(y / 60, x / 50, (W - 1 - x) / 50); if (edge < 1) c = mix(0x140e0a, c, Math.max(0, edge));
          }
          g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
        }
      }
      // timber props: posts up the wall with a lintel across, every so often (not in the caverns)
      if (!o.mush) for (x = 40; x < W - 30; x += 74) {
        var bx = bottom(x), top = bx - 120; if (top < 30) continue;
        var skip = (o.mouths || []).concat(o.panels || [], o.banners || []).some(function (m) { return Math.abs(m[0] - x) < 44; }); if (skip) continue;
        for (y = Math.round(top); y < bx - 44; y++) { R(g, x - 2, y, 4, 1, y % 7 === 0 ? WOOD[0] : WOOD[2]); P(g, x - 2, y, WOOD[3]); }
        for (i = -18; i <= 18; i++) { var ly = Math.round(top + (x + i < ox ? -i : i) / 2 * 0); R(g, x + i, ly - 4, 1, 4, i % 9 === 0 ? WOOD[0] : WOOD[1]); P(g, x + i, ly - 4, WOOD[3]); }
      }
      // roots hanging from the ceiling (the village's trees, far above), and moss
      for (i = 0; i < (o.roots || 46); i++) {
        var rx = 30 + h2(i, 61) * (W - 60), len = 14 + h2(61, i) * 46, wob = h2(i, 7) * 6;
        for (y = 0; y < len; y++) { var px = rx + Math.sin(y * 0.18 + wob) * 2; P(g, px, y, y > len - 3 ? WOOD[2] : o.mush ? 0x6a5a4a : WOOD[1]); if (y % 9 === 4) P(g, px + (i % 2 ? 1 : -1), y + 1, WOOD[1]); }
      }
      // v46: carved panels (the founders' roll: many little lines of names) and griffin banners
      (o.panels || []).forEach(function (pn) {
        var cx = pn[0], by = pn[1], w = pn[2], h = pn[3], sl = pn[4] || 0;
        for (var yy = 0; yy < h; yy++) for (var xx = -w; xx <= w; xx++) { var y2 = by - yy + Math.round(xx * sl); var c = (yy < 2 || yy > h - 3 || Math.abs(xx) > w - 2) ? 0xc8a040 : 0xd8c8a0; if (yy > 4 && yy < h - 4 && Math.abs(xx) < w - 4 && (yy % 4 === 1) && h2(xx >> 2, yy) < 0.85) c = 0x7a5a3a; P(g, cx + xx, y2, c); }
      });
      (o.banners || []).forEach(function (bn) {
        var cx = bn[0], ty = bn[1], sl = bn[2] || 0;
        for (var yy = 0; yy < 46; yy++) for (var xx = -8; xx <= 8; xx++) { if (yy > 38 && Math.abs(xx) > 46 - yy) continue; var c = Math.abs(xx) > 6 ? 0x7a2020 : 0xa83a2a; if (yy > 12 && yy < 26 && Math.abs(xx) < 4) c = 0xe0bc54; if (yy > 8 && yy < 14 && Math.abs(xx) < 7 && Math.abs(xx) > 2) c = 0xe0bc54; P(g, cx + xx, ty + yy + Math.round(xx * sl), c); }
        R(g, cx - 10, ty - 2, 21, 2, WOOD[0]);
      });
      // the painted signs (house names): small cream boards with faded letters
      (o.plaques || []).forEach(function (pq) {
        R(g, pq[0] - 13, pq[1] - 8, 26, 12, 0x2a1a10); R(g, pq[0] - 12, pq[1] - 7, 24, 10, 0xd8c8a0); R(g, pq[0] - 12, pq[1] - 7, 24, 1, 0xe8dcc0);
        for (var k2 = 0; k2 < 3; k2++) R(g, pq[0] - 9 + k2 * 6, pq[1] - 4, 4, 1, 0x7a4a2a); R(g, pq[0] - 7, pq[1] - 1, 14, 1, 0x7a4a2a);
        P(g, pq[0], pq[1] - 10, 0x6a6a6a); R(g, pq[0] - 1, pq[1] + 4, 2, 2, 0x5a3a20);                                   // a nail, and an arrow pointing up
      });
      // the tunnel mouths
      function arch(cx, by, w, h, inner) {
        for (var yy = -h; yy <= 0; yy++) for (var xx = -w - 4; xx <= w + 4; xx++) {
          var r = Math.hypot(xx, Math.min(0, yy + h * 0.55) * (w / (h * 0.45))); if (r > w + 4) continue;
          var cc = r > w + 1 ? (o.mush ? 0x5c4a5e : WOOD[(Math.floor((yy + xx) / 3) & 1) ? 2 : 1]) : r > w - 1 ? WOOD[0] : inner(xx, yy, -yy);
          if (cc == null) continue; g.fillStyle = hex(cc); g.fillRect(cx + xx, by + yy, 1, 1);
        }
      }
      (o.mouths || []).forEach(function (m) {
        var kind = m[2], hx = m[0], hy = m[1];
        if (kind === 'well') arch(hx, hy, 16, 70, function (xx, yy, d) {             // a ladder up a round brick shaft to a disc of daylight
          if (d > 50 && Math.hypot(xx, d - 62) < 7) return d > 62 ? 0xf6f0d0 : 0xc8e0f0;
          if (Math.abs(xx) === 6 || Math.abs(xx) === 5) return WOOD[2];
          if ((d % 7) === 3 && Math.abs(xx) < 6) return WOOD[3];
          return mix(BRICK[0], 0x0e0a08, Math.min(1, 0.4 + Math.abs(xx) / 30));
        });
        else if (kind === 'vault') arch(hx, hy, 15, 52, function (xx, yy, d) {        // grey stone steps going up into torchlight
          var step = Math.floor(d / 5); if (d % 5 === 0) return 0x3a3846; return mix(0x8a8696, 0x2a2834, Math.min(1, step / 9)) + (step > 7 ? 0 : 0);
        });
        else if (kind === 'library') arch(hx, hy, 15, 52, function (xx, yy, d) {      // wooden steps up, and the back of a bookcase (spines turned in)
          if (d > 30) { if ((xx + 40) % 5 === 0) return WOOD[0]; return [0x7a2e33, 0x2f5a4a, 0x4c2a88, 0x8a6a30][((xx + 40) / 5 | 0) % 4]; }
          if (d % 5 === 0) return WOOD[0]; return mix(WOOD[3], 0x1a120e, Math.min(1, d / 34));
        });
        else if (kind === 'rail') arch(hx, hy, 18, 40, function (xx, yy, d) {         // a low round tunnel, dark, with the rails running in
          var rr = Math.abs(xx) - (d * 0.18); if (d < 14 && (Math.abs(Math.abs(xx) - (8 - d * 0.35)) < 1)) return 0x8a8a96;
          if (d < 14 && d % 3 === 0 && Math.abs(xx) < 9 - d * 0.35) return WOOD[1];
          return mix(o.mush ? 0x2a2030 : 0x2a1e16, 0x0a0806, Math.min(1, d / 30 + rr * 0));
        });
        else if (kind === 'doors') arch(hx, hy, 26, 70, function (xx, yy, d) {       // the great doors of the Founders' Hall: two oak leaves, iron bands, a carved griffin
          if (o.open) return mix(0xffd890, 0x5a3a20, Math.min(1, d / 80));
          if (Math.abs(xx) < 1) return 0x1a1008; if ((d % 16) < 2) return 0x3a3a42; var gx = Math.abs(xx) - 12, gy = d - 40;
          if (Math.abs(gx) < 4 && Math.abs(gy) < 6) return 0xc8a040;
          return (Math.abs(xx) % 6 === 0) ? WOOD[0] : WOOD[2];
        });
        else arch(hx, hy, 14, 44, function (xx, yy, d) { return mix(0x2a1e16, 0x0a0806, Math.min(1, d / 30)); });
      });
      return { c: cv.c, ax: ox, ay: oy };
    });
  };

  // ------------------------------------------------------------------ mole folk
  UA.mole = function (pal) {
    ia(); pal = pal || {}; var key = 'mole' + [pal.coat, pal.cap, pal.apron, pal.small ? 's' : ''].join('_');
    return once(key, function () {
      var FUR = [0x2a2428, 0x3a3238, 0x4c4248], PINK = 0xe8a0a8, PINKD = 0xc87a88, sm = pal.small ? 2 : 0;
      function fr(f, walk, talk) {
        var o = IA.cnv(20, 24), g = o.g, b = (!walk && f) ? 1 : 0;
        disc(g, 10, 15 + b, 7 - sm / 2, 7 - sm / 2, FUR[1]); disc(g, 9, 14 + b, 5, 5, FUR[2]);            // round velvet body
        if (pal.coat) { R(g, 4 + sm / 2, 15 + b, 12 - sm, 6, pal.coat); R(g, 9, 15 + b, 2, 6, mix(pal.coat, 0xffffff, 0.25)); }   // waistcoat
        if (pal.apron) R(g, 6, 16 + b, 8, 6, pal.apron);
        disc(g, 10, 8 + b + sm, 5, 4, FUR[1]); disc(g, 9, 7 + b + sm, 3, 2, FUR[2]);                          // head
        R(g, 9, 11 + b + sm - (talk ? 1 : 0), 3, 2, PINK); P(g, 10, 12 + b + sm - (talk ? 1 : 0), PINKD);      // the pink snout (up when talking)
        if (talk) P(g, 10, 13 + b + sm, 0x5a2a2a);
        if (pal.specs !== false) { [7, 12].forEach(function (cx) { disc(g, cx, 8 + b + sm, 2, 2, GOLD); P(g, cx, 8 + b + sm, 0xc8dce8); P(g, cx - 1, 7 + b + sm, 0xf2f6fa); }); P(g, 9, 8 + b + sm, GOLD); P(g, 10, 8 + b + sm, GOLD); }
        if (pal.cap) { R(g, 6, 3 + b + sm, 9, 3, pal.cap); R(g, 5, 5 + b + sm, 11, 1, mix(pal.cap, 0x000000, 0.3)); }
        // the big pink digging paws
        var pa = walk ? (f ? -1 : 1) : 0;
        R(g, 2, 14 + b + pa, 3, 3, PINK); P(g, 2, 17 + b + pa, PINKD); R(g, 15, 14 + b - pa, 3, 3, PINK); P(g, 17, 17 + b - pa, PINKD);
        // feet
        if (walk) { R(g, 6 + f, 21, 3, 2, PINKD); R(g, 11 - f, 21, 3, 2, PINKD); } else { R(g, 6, 21, 3, 2, PINKD); R(g, 11, 21, 3, 2, PINKD); }
        IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 23 };
      }
      return { frames: { idle: [fr(0, false), fr(1, false)], walk: [fr(0, true), fr(1, true)], talk: [fr(0, false, true)] } };
    });
  };

  // ------------------------------------------------------------------ burrow homes: earth mounds with round doors
  UA.burrow = function (kind) {
    ia(); kind = kind || 'red'; return once('burrow' + kind, function () {
      var old = kind === 'old', A1 = old ? 2.0 : 1.9, B1 = old ? 1.7 : 1.7, HT = old ? 34 : 30, DOOR = { red: 0xa83a2a, green: 0x3a7a4a, blue: 0x3a5a8a, old: 0x6a4a2a }[kind] || 0xa83a2a;
      function hgt(a, b) { var u = (a - A1 / 2) / (A1 / 2), v = (b - B1 / 2) / (B1 / 2); var d = u * u + v * v; return d >= 1 ? -1 : HT * Math.sqrt(1 - d); }
      function solid(a, b, z) {
        if (z < 0) return 0;
        var hh = hgt(a, b); if (hh < 0 || z > hh) {
          if (a > A1 * 0.66 && a < A1 * 0.66 + 0.16 && b > B1 * 0.3 && b < B1 * 0.3 + 0.16 && z < HT + 6) return 5;          // a chimney pipe
          return 0;
        }
        var dx = a - A1 / 2;
        if (b > B1 - 0.32 && Math.abs(dx) < 0.36 && z < 18) { var r = Math.hypot(dx * 30, Math.max(0, z - 9)); if (r < 10.8) return r > 9.4 ? 4 : 3; }   // the round door
        if (b > B1 - 0.3 && Math.abs(dx - 0.62) < 0.15 && z > 12 && z < 19) return 6;                                       // a round window
        return z > HT * 0.6 ? 2 : 1;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) { var c = EARTH[1 + Math.floor(h2(hx >> 1, hy >> 1) * 3)]; if (old && z < 22 && Math.abs(a - A1 / 2) < 0.6 && b > B1 - 0.4) c = BRICK[((Math.floor(z / 3) + Math.floor((a - b) * 8 + (Math.floor(z / 3) % 2) * 0.5)) % 3) + 1]; return face === 'R' ? mix(c, 0x000000, 0.25) : c; }
        if (m === 2) return MOSS[(top ? 2 : 1) + (h2(hx, hy) < 0.3 ? 1 : 0)];
        if (m === 3) { if (Math.abs(a - A1 / 2) < 0.02 && !old) return mix(DOOR, 0x000000, 0.3); if (z === 8 && a > A1 / 2 + 0.1 && a < A1 / 2 + 0.16) return GOLD; return old && (Math.floor((a - A1 / 2) * 30) % 3 === 0) ? WOOD[0] : DOOR; }
        if (m === 4) return old ? BRICK[0] : WOOD[1];
        if (m === 5) return [0x6a6a72, 0x8a8a96][z % 2];
        if (m === 6) return [0xf0b850, 0xffe8a0];
        return 0x8a6a4a;
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: HT + 8, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.door = { a: A1 / 2, b: B1 }; o.chim = { a: A1 * 0.66 + 0.08, b: B1 * 0.3 + 0.08, z: HT + 6 }; return o;
    });
  };

  // ------------------------------------------------------------------ small things
  UA.signpost = function (n) {
    ia(); return once('signpost' + n, function () {
      var o = IA.cnv(46, 62), g = o.g, i;
      R(g, 22, 8, 3, 52, WOOD[1]); R(g, 22, 8, 1, 52, WOOD[3]);
      var arms = [[0, 10, 1], [1, 20, -1], [2, 30, 1], [3, 40, -1]].slice(0, n);
      arms.forEach(function (a) { var y = a[1], d = a[2], x0 = d > 0 ? 25 : 4, w = 17; R(g, x0, y, w, 7, WOOD[2]); R(g, x0, y, w, 1, WOOD[3]); for (i = 0; i < 3; i++) R(g, x0 + 3 + i * 4, y + 3, 3, 1, 0xe8dcc0); var tip = d > 0 ? x0 + w : x0 - 1; for (i = 0; i < 4; i++) R(g, tip + (d > 0 ? i : -i), y + i, 1, 7 - i * 2, WOOD[2]); });
      R(g, 18, 58, 11, 3, EARTH[2]);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 23, ay: 60 };
    });
  };
  UA.board = function () {          // a chalkboard on legs: "WHO DUG THESE TUNNELS? THEORIES WELCOME"
    ia(); return once('board', function () {
      var o = IA.cnv(36, 40), g = o.g, i;
      R(g, 5, 24, 2, 16, WOOD[1]); R(g, 29, 24, 2, 16, WOOD[1]); R(g, 2, 2, 32, 24, WOOD[1]); R(g, 4, 4, 28, 20, 0x26302a);
      R(g, 7, 6, 22, 2, 0xe8e8e0); for (i = 0; i < 4; i++) R(g, 7 + (i % 2) * 3, 11 + i * 3, 12 + (i * 5) % 9, 1, [0xe8e8e0, 0xf0c860, 0xe8a0a8, 0x9ad8b8][i]);
      R(g, 24, 20, 4, 2, 0xe8e8e0);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 18, ay: 39 };
    });
  };
  UA.worms = function (f) {        // a queue of earthworms crossing, very orderly, the last one with a tiny flag
    ia(); return once('worms' + f, function () {
      var o = IA.cnv(44, 12), g = o.g, i, k;
      for (i = 0; i < 5; i++) { var x0 = 2 + i * 8 + (f ? 1 : 0); for (k = 0; k < 6; k++) R(g, x0 + k, 8 - Math.round(Math.abs(Math.sin((k + f * 2 + i) * 0.9)) * 2), 1, 2, k === 5 ? 0xe89aa0 : 0xc87a80); }
      R(g, 40 + (f ? 1 : 0), 1, 1, 7, 0x6a4a2a); R(g, 41 + (f ? 1 : 0), 1, 3, 2, 0xe0bc54);
      return { c: o.c, ax: 22, ay: 10 };
    });
  };
  UA.pool = function () {          // a small round pool with a brick rim (the bottom of the well)
    ia(); return once('pool', function () {
      var o = IA.cnv(70, 30), g = o.g; disc(g, 35, 15, 33, 13, BRICK[0]); disc(g, 35, 15, 31, 12, BRICK[2]); disc(g, 35, 15, 27, 10, 0x1a3a4a); disc(g, 35, 13, 20, 6, 0x24505e);
      R(g, 22, 12, 8, 1, 0x6ab0c8); R(g, 40, 16, 6, 1, 0x6ab0c8); disc(g, 35, 10, 5, 2, 0xc8e0f0);              // the little disc of sky, reflected
      IA.outlinePx(o, OUT); return { c: o.c, ax: 35, ay: 26 };
    });
  };
  UA.frog = function (f) { ia(); return once('frog' + f, function () { var o = IA.cnv(12, 10), g = o.g; disc(g, 6, 6 - f, 4, 3, 0x5a8a3a); disc(g, 6, 7 - f, 3, 1, 0xc8d890); P(g, 4, 3 - f, 0x1a1a10); P(g, 8, 3 - f, 0x1a1a10); disc(g, 6, 8 - f * 2, f ? 3 : 0, f ? 2 : 0, 0xe8e0b0); R(g, 2, 9, 2, 1, 0x4a7a2a); R(g, 8, 9, 2, 1, 0x4a7a2a); IA.outlinePx(o, OUT); return { c: o.c, ax: 6, ay: 9 }; }); };
  UA.glowworm = function () { ia(); return once('glowworm', function () { var o = IA.cnv(5, 5), g = o.g; R(g, 1, 1, 3, 3, 0xb8f0a0); P(g, 2, 2, 0xf4ffe8); return { c: o.c, ax: 2, ay: 2 }; }); };
  UA.bookworm = function (f) { ia(); return once('bookworm' + f, function () { var o = IA.cnv(14, 9), g = o.g; for (var k = 0; k < 8; k++) R(g, 2 + k, 5 - Math.round(Math.abs(Math.sin((k + f * 2) * 0.8)) * 2), 1, 2, 0xd8a8a0); disc(g, 11, 3, 2, 2, 0xd8a8a0); disc(g, 10, 3, 2, 1, GOLD); P(g, 9, 3, 0xc8dce8); P(g, 12, 3, 0xc8dce8); R(g, 1, 7, 6, 2, 0x7a2e33); return { c: o.c, ax: 7, ay: 8 }; }); };
  UA.pick = function () { ia(); return once('pick', function () { var o = IA.cnv(16, 14), g = o.g; R(g, 7, 3, 2, 10, WOOD[2]); R(g, 2, 2, 12, 2, 0x8a8a96); P(g, 1, 3, 0x8a8a96); P(g, 14, 3, 0x8a8a96); IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 13 }; }); };
  UA.rope = function () {          // the old sideways rope: coils along the wall, very old, knotted
    ia(); return once('oldrope', function () { var o = IA.cnv(60, 14), g = o.g, k; for (k = 0; k < 58; k++) { var y = 6 + Math.sin(k * 0.12) * 3; P(g, k + 1, y, k % 4 === 0 ? 0x6a5030 : 0x9a7a4a); P(g, k + 1, y + 1, 0x5a4024); } disc(g, 8, 8, 4, 3, 0x9a7a4a); disc(g, 8, 8, 2, 1, 0x5a4024); IA.outlinePx(o, OUT); return { c: o.c, ax: 30, ay: 12 }; });
  };
  UA.lamp = function () {          // a mole lamp: a jar of glow-worms on a crook
    ia(); return once('molelamp', function () { var o = IA.cnv(16, 44), g = o.g; R(g, 7, 6, 2, 38, WOOD[1]); R(g, 7, 6, 8, 2, WOOD[1]); R(g, 13, 8, 1, 4, 0x3a3a42); R(g, 10, 12, 7, 9, 0x3a3a42); R(g, 11, 13, 5, 7, 0xc8f0a8); P(g, 12, 15, 0xf4ffe8); P(g, 14, 17, 0xf4ffe8); R(g, 10, 11, 7, 1, 0x6a6a72); IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 43 }; });
  };
  UA.bucket = function () { ia(); return once('wbucket', function () { var o = IA.cnv(14, 16), g = o.g; R(g, 6, 0, 1, 5, 0x9a7a4a); R(g, 2, 5, 10, 1, 0x3a3a42); R(g, 3, 6, 8, 8, WOOD[2]); R(g, 3, 8, 8, 1, 0x3a3a42); R(g, 3, 12, 8, 1, 0x3a3a42); R(g, 4, 6, 1, 8, WOOD[3]); IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 15 }; }); };
  UA.closedSign = function () {    // a sawhorse across the rails: MUSHROOMS ON THE LINE
    ia(); return once('closedsign', function () { var o = IA.cnv(40, 26), g = o.g, i; R(g, 4, 10, 2, 16, WOOD[1]); R(g, 34, 10, 2, 16, WOOD[1]); R(g, 1, 8, 38, 7, 0xe8dcc0); for (i = 0; i < 38; i += 8) R(g, 1 + i, 8, 4, 7, 0xa83a2a); R(g, 12, 2, 16, 6, 0xd8c8a0); R(g, 14, 4, 12, 1, 0x5a3a20); disc(g, 33, 4, 3, 3, 0xc84a7a); disc(g, 33, 3, 3, 1, 0xe8a0c0); R(g, 32, 5, 2, 3, 0xe8dcc0); IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 25 }; });
  };
  // ------------------------------------------------------------------ v44: the Glowcap Caverns
  var CAPS = UA.CAPS = { red: [0xa83a2a, 0xd85a3a, 0xf0a080], blue: [0x2a5aa8, 0x4a8ad8, 0xa8d8f0], green: [0x3a8a4a, 0x5ab86a, 0xb8f0a8], gold: [0xb88a20, 0xe0bc54, 0xfff0a0], violet: [0x6a3a9a, 0x9a6ad8, 0xe0c8f8] };
  UA.shroom = function (pal) {        // mushroom folk: a stout pale stem with a face, little arms, and a big spotted cap
    ia(); pal = pal || {}; var cap = CAPS[pal.cap || 'red'], key = 'shroom' + (pal.cap || 'red') + (pal.old ? 'o' : '') + (pal.small ? 's' : '');
    return once(key, function () {
      var STEM = [0xc8b898, 0xe8dcc0, 0xf6f0e0], sm = pal.small ? 3 : 0;
      function fr(f, walk, talk) {
        var o = IA.cnv(22, 28), g = o.g, b = (!walk && f) ? 1 : 0, top = 3 + sm + b;
        R(g, 7, 12 + sm, 8, 13 - sm, STEM[1]); R(g, 7, 12 + sm, 2, 13 - sm, STEM[2]); R(g, 13, 12 + sm, 2, 13 - sm, STEM[0]);
        if (pal.old) { R(g, 8, 19 + sm, 6, 5 - sm, 0xd8d0c0); }                                                // a long white beard of gills
        P(g, 9, 15 + sm + b, 0x2a1a10); P(g, 13, 15 + sm + b, 0x2a1a10); if (talk) R(g, 10, 18 + sm, 3, 1, 0x7a3a2a); else P(g, 11, 18 + sm + b, 0xc87a6a);
        P(g, 8, 17 + sm, 0xf0a0a0); P(g, 14, 17 + sm, 0xf0a0a0);
        var a = walk ? (f ? 1 : -1) : 0; R(g, 4, 16 + sm + a, 3, 2, STEM[1]); R(g, 15, 16 + sm - a, 3, 2, STEM[1]);
        if (walk) { R(g, 7 + f, 25, 3, 2, STEM[0]); R(g, 12 - f, 25, 3, 2, STEM[0]); } else { R(g, 7, 25, 3, 2, STEM[0]); R(g, 12, 25, 3, 2, STEM[0]); }
        disc(g, 11, top + 5, 10, 5, cap[1]); R(g, 1, top + 7, 21, 2, cap[0]); disc(g, 9, top + 3, 5, 2, cap[2]);
        [[5, top + 5], [11, top + 2], [16, top + 6], [13, top + 7]].forEach(function (d) { R(g, d[0], d[1], 2, 2, 0xf6f0e0); });
        IA.outlinePx(o, OUT); return { c: o.c, ax: 11, ay: 27 };
      }
      return { frames: { idle: [fr(0, false), fr(1, false)], walk: [fr(0, true), fr(1, true)], talk: [fr(0, false, true)] } };
    });
  };
  UA.capHouse = function (col) {      // a house in a giant mushroom: a fat stem with a round door and window, a huge spotted cap
    ia(); return once('caphouse' + col, function () {
      var C3 = CAPS[col] || CAPS.red, A1 = 2.0, B1 = 2.0, ST = 26, CT = 50, cx = A1 / 2, cy = B1 / 2;
      function solid(a, b, z) {
        if (z < 0) return 0; var r = Math.hypot(a - cx, b - cy);
        if (z < ST) { if (r < 0.62) { if (b > cy + 0.3 && Math.abs(a - cx) < 0.2 && z < 16) return 3; if (a > cx + 0.32 && Math.abs(b - cy - 0.1) < 0.14 && z > 12 && z < 19) return 4; return 1; } return 0; }
        var capR = 1.0 * Math.sqrt(Math.max(0, 1 - Math.pow((z - ST) / (CT - ST + 1), 2) * 0.9)) + 0.0; if (z < ST + 3) capR = 1.0;
        return r < capR ? 2 : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) { var c = [0xd8ccac, 0xe8dcc0, 0xc8b898][Math.floor(h2(hx >> 1, hy >> 2) * 3)]; return face === 'R' ? mix(c, 0x000000, 0.2) : c; }
        if (m === 2) { if (z < ST + 3) return mix(C3[0], 0xe8dcc0, 0.35); var sp = h2(Math.floor(hx / 4), Math.floor(hy / 3)) < 0.12; var c2 = sp ? 0xf6f0e0 : top ? C3[1] : (face === 'R' ? C3[0] : C3[1]); return [c2, sp ? null : C3[2]]; }
        if (m === 3) return z === 8 ? GOLD : 0x6a4a2a;
        if (m === 4) return [0xf0d880, 0xfff0b0];
        return 0xe8dcc0;
      }
      var o = IA.vox({ a0: -0.1, a1: A1 + 0.1, b0: -0.1, b1: B1 + 0.1, zmax: CT + 2, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.door = { a: cx, b: cy + 0.62 }; return o;
    });
  };
  UA.glowcap = function (k) {          // a giant glowing mushroom, k 0..3 (colours), tall thin stem
    ia(); return once('glowcap' + k, function () {
      var C3 = [CAPS.green, CAPS.blue, CAPS.gold, CAPS.violet][k % 4], hgt = 40 + (k % 3) * 10, o = IA.cnv(40, hgt + 16), g = o.g, i;
      R(g, 18, 14, 4, hgt, 0xd8ccac); R(g, 18, 14, 1, hgt, 0xf6f0e0); R(g, 21, 14, 1, hgt, 0xa89878);
      disc(g, 20, 12, 18, 8, C3[1]); R(g, 2, 13, 37, 3, C3[0]); disc(g, 16, 8, 8, 3, C3[2]);
      for (i = 0; i < 6; i++) R(g, 6 + i * 5, 14, 1, 2, 0xe8dcc0);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: hgt + 14, col: C3[2] };
    });
  };
  UA.pillar = function (state) {       // the oldest pillar: moss-covered (0), cleared with a carved griffin (1); or the height-mark pillar (2)
    ia(); return once('pillar' + state, function () {
      var o = IA.cnv(28, 96), g = o.g, y;
      for (y = 8; y < 92; y++) { R(g, 6, y, 16, 1, (y % 12 === 0) ? 0x3a2c40 : 0x5c4a5e); P(g, 6, y, 0x7a6a7e); P(g, 21, y, 0x3a2c40); }
      R(g, 3, 4, 22, 5, 0x6a5a6e); R(g, 3, 88, 22, 6, 0x4a3a4e);
      if (state === 0) for (y = 14; y < 80; y++) for (var x = 6; x < 22; x++) if (h2(x, y) < 0.6) P(g, x, y, MOSS[1 + Math.floor(h2(y, x) * 3)]);
      if (state === 1) {                 // a carved griffin, wings up, one claw raised
        var GC = 0x2a1e2e; R(g, 11, 40, 6, 10, GC); R(g, 9, 32, 2, 12, GC); R(g, 17, 32, 2, 12, GC); R(g, 7, 30, 3, 4, GC); R(g, 18, 30, 3, 4, GC); R(g, 12, 36, 4, 4, GC); P(g, 16, 37, 0xe0bc54); R(g, 11, 50, 2, 6, GC); R(g, 15, 48, 3, 2, GC);
        for (y = 60; y < 80; y++) if (h2(3, y) < 0.5) P(g, 7 + (y % 3), y, MOSS[2]);
      }
      if (state === 2) for (var k = 0; k < 9; k++) { R(g, 8, 80 - k * 6 - (k % 3), 7, 1, 0xe8dcc0); R(g, 16, 80 - k * 6 - (k % 3), 3, 1, 0xc8b898); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 93 };
    });
  };
  UA.spring = function () {            // a round steaming hot spring, stone-rimmed, very blue
    ia(); return once('spring', function () {
      var o = IA.cnv(110, 46), g = o.g; disc(g, 55, 23, 52, 21, 0x3a2c40); disc(g, 55, 23, 49, 19, 0x6a5a6e); disc(g, 55, 23, 44, 16, 0x2a8ab0); disc(g, 55, 21, 36, 11, 0x4ab0d0); disc(g, 50, 18, 14, 4, 0x8ad8ec);
      for (var i = 0; i < 9; i++) R(g, 14 + i * 9, 22 + (i % 3) * 3, 4, 1, 0xc8f0f8);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 55, ay: 42 };
    });
  };
  UA.axolotl = function (f) { ia(); return once('axo' + f, function () { var o = IA.cnv(16, 8), g = o.g; disc(g, 7, 4, 4, 2, 0xf0b0c0); R(g, 1, 3 + f, 4, 2, 0xf0b0c0); P(g, 10, 3, 0x2a1a20); R(g, 11, 1, 1, 2, 0xe87090); R(g, 11, 5, 1, 2, 0xe87090); R(g, 12, 2, 1, 1, 0xe87090); return { c: o.c, ax: 8, ay: 6 }; }); };
  UA.capCrab = function (f) { ia(); return once('capcrab' + f, function () { var o = IA.cnv(16, 14), g = o.g; disc(g, 8, 5, 6, 4, CAPS.red[1]); R(g, 5, 3, 2, 2, 0xf6f0e0); R(g, 10, 4, 2, 2, 0xf6f0e0); R(g, 4, 9, 9, 2, 0xd87a4a); P(g, 3 - f, 10, 0xd87a4a); P(g, 13 + f, 10, 0xd87a4a); R(g, 5, 11, 1, 2, 0xb85a3a); R(g, 11, 11, 1, 2, 0xb85a3a); P(g, 6, 8, 0x1a1a1a); P(g, 10, 8, 0x1a1a1a); IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 13 }; }); };
  UA.sporeMoth = function (f) { ia(); return once('smoth' + f, function () { var o = IA.cnv(9, 7), g = o.g; R(g, 4, 2, 1, 4, 0x6a5a7a); if (f) { R(g, 0, 1, 4, 3, 0xb8f0a8); R(g, 5, 1, 4, 3, 0xb8f0a8); } else { R(g, 1, 3, 3, 3, 0x9ad88a); R(g, 5, 3, 3, 3, 0x9ad88a); } return { c: o.c, ax: 4, ay: 4 }; }); };
  UA.spore = function () { ia(); return once('spore', function () { var o = IA.cnv(5, 5), g = o.g; R(g, 1, 1, 3, 3, 0xe8f0c8); P(g, 2, 2, 0xffffff); return { c: o.c, ax: 2, ay: 2 }; }); };
  UA.bigcap = function (awake) {       // Old Bigcap, asleep in the archway (a huge mushroom with a sleepy face)
    ia(); return once('bigcap' + (awake ? 'a' : ''), function () {
      var o = IA.cnv(70, 74), g = o.g, C3 = CAPS.violet;
      R(g, 22, 30, 26, 40, 0xe8dcc0); R(g, 22, 30, 5, 40, 0xf6f0e0); R(g, 43, 30, 5, 40, 0xc8b898);
      if (awake) { R(g, 28, 44, 3, 3, 0x2a1a10); R(g, 39, 44, 3, 3, 0x2a1a10); R(g, 32, 54, 6, 2, 0x7a3a2a); } else { R(g, 27, 46, 5, 1, 0x2a1a10); R(g, 38, 46, 5, 1, 0x2a1a10); R(g, 33, 54, 4, 1, 0x7a3a2a); }
      disc(g, 35, 22, 34, 18, C3[1]); R(g, 1, 26, 68, 4, C3[0]); disc(g, 28, 14, 14, 6, C3[2]);
      [[12, 20], [30, 10], [50, 18], [40, 26], [20, 28]].forEach(function (d) { disc(g, d[0], d[1], 3, 2, 0xf6f0e0); });
      IA.outlinePx(o, OUT); return { c: o.c, ax: 35, ay: 71 };
    });
  };
  // ------------------------------------------------------------------ v45: the Old Streets
  UA.sprite = function (hue, f) {      // a lantern sprite: a little teardrop of flame with a face (hue 0 gold, 1 rose, 2 blue)
    ia(); return once('sprite' + hue + f, function () {
      var C = [[0xd88a30, 0xf0c050, 0xfff0b0], [0xc85a6a, 0xf09aa0, 0xffe0e0], [0x3a7ab8, 0x7ac0e8, 0xe0f4ff]][hue], o = IA.cnv(14, 18), g = o.g, k = f % 3;
      disc(g, 7, 11, 5, 5, C[0]); disc(g, 7, 10, 4, 4, C[1]); disc(g, 7, 11, 2, 2, C[2]);
      for (var y = 0; y < 6; y++) R(g, 7 - Math.round((5 - y) / 3) + (k === 1 && y < 3 ? 1 : 0) + (k === 2 && y < 3 ? -1 : 0), 1 + y, Math.max(1, Math.round((6 - (5 - y)) / 2) * 2 - 1), 1, C[1]);
      P(g, 5, 10, 0x2a1a10); P(g, 9, 10, 0x2a1a10); P(g, 7, 12, 0x7a3a2a);
      return { c: o.c, ax: 7, ay: 17 };
    });
  };
  UA.oldLamp = function (lit) {        // an old iron lamp post with a glass lantern, unlit (cold) or lit
    ia(); return once('oldlamp' + (lit ? 1 : 0), function () {
      var o = IA.cnv(16, 56), g = o.g; R(g, 7, 12, 2, 42, 0x3a3a42); R(g, 5, 52, 6, 3, 0x2a2a30); R(g, 4, 4, 8, 9, 0x2a2a30);
      R(g, 5, 5, 6, 7, lit ? 0xf0c050 : 0x4a4a56); if (lit) { R(g, 6, 6, 4, 5, 0xfff0b0); } else { P(g, 6, 6, 0x8a8a96); }
      R(g, 3, 3, 10, 1, 0x3a3a42); R(g, 6, 1, 4, 2, 0x3a3a42);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 54 };
    });
  };
  UA.basin = function () {             // the dry fountain basin in the old square: a round stone bowl, no water, a carved griffin plinth
    ia(); return once('basin', function () {
      var o = IA.cnv(90, 60), g = o.g; disc(g, 45, 42, 42, 16, 0x6a6260); disc(g, 45, 40, 40, 14, 0x8a8280); disc(g, 45, 40, 34, 11, 0x5a5250); disc(g, 45, 42, 30, 8, 0x4a4240);
      R(g, 39, 14, 12, 28, 0x8a8280); R(g, 39, 14, 3, 28, 0xa8a09e); R(g, 36, 10, 18, 5, 0x9a9290); R(g, 42, 4, 6, 7, 0x7a7270); R(g, 40, 2, 3, 3, 0x7a7270); R(g, 47, 2, 3, 3, 0x7a7270);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 45, ay: 52 };
    });
  };
  UA.bat = function (f) { ia(); return once('ebat' + f, function () { var o = IA.cnv(16, 9), g = o.g; disc(g, 8, 4, 2, 2, 0x5a4a5a); if (f) { R(g, 1, 2, 5, 2, 0x4a3a4a); R(g, 10, 2, 5, 2, 0x4a3a4a); } else { R(g, 2, 4, 4, 3, 0x4a3a4a); R(g, 10, 4, 4, 3, 0x4a3a4a); } P(g, 7, 3, 0xf0d080); P(g, 9, 3, 0xf0d080); R(g, 7, 1, 1, 1, 0x5a4a5a); R(g, 9, 1, 1, 1, 0x5a4a5a); return { c: o.c, ax: 8, ay: 5 }; }); };
  UA.dustBunny = function (f) { ia(); return once('dbun' + f, function () { var o = IA.cnv(14, 12), g = o.g; disc(g, 7, 7 - f, 5, 4, 0xa8a098); for (var i = 0; i < 10; i++) P(g, 2 + h2(i, 4) * 10, 3 + h2(4, i) * 8 - f, 0xc8c0b8); R(g, 4, 1 - f, 2, 4, 0xa8a098); R(g, 8, 1 - f, 2, 4, 0xa8a098); P(g, 5, 6 - f, 0x2a2a2a); P(g, 9, 6 - f, 0x2a2a2a); IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 11 }; }); };
  UA.sootCat = function (f) { ia(); return once('scat' + f, function () { var o = IA.cnv(20, 12), g = o.g; disc(g, 9, 8, 7, 3, 0x2a2a30); disc(g, 15, 6, 3, 3, 0x2a2a30); R(g, 13, 2, 2, 2, 0x2a2a30); R(g, 17, 2, 2, 2, 0x2a2a30); if (f) { R(g, 14, 6, 1, 1, 0xf0d050); R(g, 17, 6, 1, 1, 0xf0d050); } else { R(g, 14, 6, 2, 1, 0x4a4a52); R(g, 16, 6, 2, 1, 0x4a4a52); } R(g, 1, 7, 3, 2, 0x2a2a30); IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 11 }; }); };
  // ------------------------------------------------------------------ v46: the Founders' Hall
  UA.longTable = function () {        // a long oak feast table with benches, laid with old pewter
    ia(); return once('longtable', function () {
      var A1 = 3.6, B1 = 1.4;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        var tb = b > 0.35 && b < 1.05;
        if (tb) { if (z >= 13 && z < 16) return 1; if (z < 13 && (a < 0.15 || a > A1 - 0.15) && (b < 0.5 || b > 0.9)) return 2; if (z === 16 && Math.floor(a * 3) % 2 === 0 && Math.abs(b - 0.7) < 0.14) return 3; return 0; }
        if ((b < 0.22 || b > 1.18) && z >= 7 && z < 9) return 1; if ((b < 0.22 || b > 1.18) && z < 7 && (a < 0.2 || a > A1 - 0.2)) return 2; return 0;
      }
      function color(a, b, z, face, m, top) { if (m === 1) return top ? WOOD[3] : face === 'R' ? WOOD[1] : WOOD[2]; if (m === 2) return WOOD[0]; return [0x9a9aa6, 0xd8d8e0][top ? 1 : 0]; }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: 18, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; return o;
    });
  };
})();
