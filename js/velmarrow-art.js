/* Griffinwood Village - js/velmarrow-art.js  (v32)  Art for Velmarrow (js/canal.js and the districts to come)
 * Plain browser script; attaches GW.VelArt. Needs js/island-art.js (GW.IslandArt). Painted at half resolution, shown at scale 2.
 * Every function returns { c, ax, ay } (vox pieces add data such as door or deck height) or { frames: { name: [{ c, ax, ay }] } }.
 * The look: gothic and Venetian, rain-soaked; slate, rain blue, lavender, plum, aged stone, moss, with warm amber windows.
 * house(o) is the shared, adjustable building kit; everything is original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var VA = (GW.VelArt = GW.VelArt || {});
  var IA = null;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function P(g, x, y, c) { IA.P(g, Math.round(x), Math.round(y), c); }
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function h2(a, b) { return IA.h2(a, b); }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  var OUT = 0x1a1428;
  var CACHE = {};
  function once(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away
  var RAMP = VA.RAMP = {
    stone: [0x3e384c, 0x544c64, 0x6e6680, 0x8a829c, 0xa8a0b8],
    pale: [0x5e5a6a, 0x7a7488, 0x9a94a6, 0xb8b2c2, 0xd4d0dc],
    rose: [0x5a3640, 0x7a4a54, 0x9a646c, 0xb8848a, 0xd0a4a6],
    ochre: [0x5a4428, 0x7a5e38, 0x9a7a4c, 0xb89a66, 0xd4b886],
    plum: [0x3a2440, 0x523458, 0x6c4874, 0x886290, 0xa480aa],
    blue: [0x283448, 0x384a62, 0x4c627e, 0x667e9a, 0x8a9eb6],
    moss: [0x2a3a2a, 0x3a4e36, 0x4e6644, 0x688454, 0x86a26a],
    slate: [0x1e1e34, 0x2c2c48, 0x3c3c5e, 0x50507a, 0x6a6a98],
    water: [0x1a2a44, 0x243856, 0x304a6a, 0x3e5c80, 0x527498],
    gold: [0x6a4a18, 0x9a7024, 0xc89a34, 0xe0bc54, 0xf4dc8a]
  };
  var WIN = [0xd88a30, 0xf0b850, 0xffd890];
  function windowCol(seed, lit) { return lit ? WIN[(seed % 3 + 3) % 3] : 0x2a3450; }

  // ------------------------------------------------------------------ the building kit
  // o: { A, B (grid), floors (1-4), roof: 'steep'|'mansard'|'spire'|'dome', wall: RAMP key, roofRamp: RAMP key, seed,
  //      door: a-position on the +b face (or null), doorA: b-position on the +a face, lit: fraction of windows lit (0..1),
  //      shop: 'post'|'cake'|'guild'|null (a painted sign over the door), balcony: true }
  // Returns the vox piece plus .door = { a, b } (the doorstep in grid units relative to the anchor), .H (wall height).
  VA.house = function (o) {
    ia(); o = o || {};
    var key = 'house' + JSON.stringify(o);
    return once(key, function () {
      var A1 = o.A || 2, B1 = o.B || 1.6, FL = o.floors || 2, WALL = 6 + FL * 18, seed = o.seed || 1, rf = o.roof || 'steep', LN = o.lean || 0;
      var Wr = RAMP[o.wall || 'stone'], Rr = RAMP[o.roofRamp || 'slate'], lit = o.lit == null ? 0.6 : o.lit;
      var RH = rf === 'steep' ? 26 + B1 * 4 : rf === 'mansard' ? 18 : rf === 'spire' ? 40 : 22;
      function roofTop(a, b) {
        if (rf === 'steep') return WALL + RH * (1 - Math.abs(b - B1 / 2) / (B1 / 2 + 0.12));
        if (rf === 'mansard') { var e = Math.min(a + 0.1, A1 + 0.1 - a, b + 0.1, B1 + 0.1 - b); return WALL + Math.min(RH, e * 70); }
        if (rf === 'spire') { var e2 = Math.min(a + 0.1, A1 + 0.1 - a, b + 0.1, B1 + 0.1 - b), m = Math.min(A1, B1) / 2 + 0.1; return WALL + RH * clamp(e2 / m, 0, 1); }
        var dx = (a - A1 / 2) / (A1 / 2 + 0.1), dy = (b - B1 / 2) / (B1 / 2 + 0.1); return WALL + RH * Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
      }
      function isWin(u, z, len) {                     // u along the face; arched windows on a floor grid
        var fl = Math.floor((z - 6) / 18), fz = (z - 6) - fl * 18;
        if (fl < 0 || fl >= FL) return false;
        var cols = Math.max(1, Math.round(len / 0.5)), cw = len / cols, cu = (u % cw) / cw;
        var top = 14 - (Math.abs(cu - 0.5) < 0.12 ? 0 : 1);
        return cu > 0.3 && cu < 0.7 && fz >= 5 && fz <= top;
      }
      function solid(a, b, z) {
        if (z < 0) return 0;
        a -= LN * z;                                    // v33: the Old Quarter's houses lean
        var inA = a > 0 && a < A1, inB = b > 0 && b < B1;
        // chimney and spire tip
        if (Math.abs(a - A1 * 0.75) < 0.07 && Math.abs(b - B1 * 0.3) < 0.07 && z < WALL + RH * 0.8 + 6 && z >= WALL) return 5;
        if (rf === 'spire' && Math.abs(a - A1 / 2) < 0.03 && Math.abs(b - B1 / 2) < 0.03 && z >= WALL + RH && z < WALL + RH + 10) return 6;
        if (rf === 'dome' && Math.abs(a - A1 / 2) < 0.04 && Math.abs(b - B1 / 2) < 0.04 && z >= WALL + RH && z < WALL + RH + 6) return 6;
        // roof (with a little overhang)
        if (a > -0.1 && a < A1 + 0.1 && b > -0.12 && b < B1 + 0.12 && z >= WALL) { var rt = roofTop(a, b); if (z < rt + 1 && z >= rt - 2) return 3; if (z < rt && (a < 0.06 || a > A1 - 0.06) && inA && inB && rf === 'steep') return 1; return 0; }
        // a balcony on the +b face, first floor
        if (o.balcony && b > B1 && b < B1 + 0.2 && a > A1 * 0.25 && a < A1 * 0.75 && z >= 24 && z < 27) return 7;
        if (o.balcony && b > B1 + 0.16 && b < B1 + 0.2 && a > A1 * 0.25 && a < A1 * 0.75 && z >= 27 && z < 32 && Math.floor(a * 20) % 2 === 0) return 7;
        if (!inA || !inB || z >= WALL) return 0;
        var shell = a < 0.08 || a > A1 - 0.08 || b < 0.08 || b > B1 - 0.08;
        if (!shell) return 0;
        if (o.door != null && b > B1 - 0.1 && Math.abs(a - o.door) < 0.2 && z < 15) return 8;
        if (o.doorA != null && a > A1 - 0.1 && Math.abs(b - o.doorA) < 0.2 && z < 15) return 8;
        if (o.shop && b > B1 - 0.1 && o.door != null && Math.abs(a - o.door) < 0.34 && z >= 16 && z < 22) return 9;
        if (b > B1 - 0.1 && isWin(a, z, A1)) return 4;
        if (a > A1 - 0.1 && isWin(b, z, B1)) return 4;
        return 1;
      }
      function color(a, b, z, face, m, top) {
        a -= LN * z;
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) { var tile = (Math.floor(z / 3) + Math.floor((face === 'L' ? a : b) * 8)) % 2; return sh(Rr, top ? 'T' : face, tile ? -0.25 : 0.1, hx, hy); }
        if (m === 4) { var lw = h2(Math.floor(a * 4) + seed * 7, Math.floor(b * 4) + Math.floor(z / 18) * 3) < lit; return Math.floor((face === 'L' ? a : b) * 20) % 5 === 0 ? 0x2a2234 : windowCol(seed + Math.floor(z / 18), lw); }
        if (m === 5) return sh(RAMP.stone, face, -0.4, hx, hy);
        if (m === 6) return RAMP.gold[3];
        if (m === 7) return 0x2a2a34;
        if (m === 8) return z === 14 || Math.abs((face === 'L' ? a : b) - (o.door != null ? o.door : o.doorA)) < 0.02 ? 0x1a1018 : sh([0x3a2418, 0x5a3420, 0x7a4a2c, 0x9a643c, 0xb8804e], face, 0, hx, hy);
        if (m === 9) return z === 16 || z === 21 ? RAMP.gold[2] : ({ post: 0x3a5a9a, cake: 0xc85a7a, clocks: 0x6a4a1a, umbrella: 0x3a6a9a, books: 0x5a2a3a })[o.shop] || 0x2a6a6a;
        // walls: dressed stone courses or plaster, a dark waterline band low down, moss creeping up the base
        var course = z % 6 === 0, base = z < 4;
        var dv = (course ? -0.35 : 0) + (base ? -0.5 : 0) + (h2(hx, hy) - 0.5) * 0.25;
        if (base && h2(hx * 3, hy) < 0.35) return sh(RAMP.moss, face, -0.2, hx, hy);
        if (z >= 4 && z < 6) return sh(RAMP.pale, face, 0.2, hx, hy);                         // a pale string course above the waterline
        if (z === WALL - 1 || z === WALL - 2) return sh(RAMP.pale, face, 0.1, hx, hy);        // cornice
        return sh(Wr, top ? 'T' : face, dv, hx, hy);
      }
      var ZM = WALL + RH + 12, out = IA.vox({ a0: -0.15 + Math.min(0, LN * ZM), a1: A1 + 0.15 + Math.max(0, LN * ZM), b0: -0.15, b1: B1 + 0.25, zmax: ZM, solid: solid, color: color, outline: OUT });
      out.door = o.door != null ? { a: o.door, b: B1 } : o.doorA != null ? { a: A1, b: o.doorA } : null; out.H = WALL; out.A = A1; out.B = B1;
      return out;
    });
  };

  // ------------------------------------------------------------------ the Rainmarket: arcaded stone hall under a glass barrel roof
  VA.market = function () {
    ia(); return once('market', function () {
      var A1 = 4.0, B1 = 3.0, WALL = 26, RH = 22;
      function roofZ(b) { var k = (b - B1 / 2) / (B1 / 2 + 0.05); return WALL + RH * Math.sqrt(Math.max(0, 1 - k * k)); }
      function solid(a, b, z) {
        if (z < 0) return 0;
        var inA = a > 0 && a < A1, inB = b > 0 && b < B1;
        if (a > -0.05 && a < A1 + 0.05 && b > -0.05 && b < B1 + 0.05 && z >= WALL) { var rz = roofZ(b); if (z < rz + 1 && z >= rz - 1) return Math.abs((a * 2.5) % 1 - 0.5) > 0.44 || Math.abs(b - B1 / 2) < 0.04 ? 3 : 2; return 0; }
        if (!inA || !inB || z >= WALL) return 0;
        if (!(a < 0.12 || a > A1 - 0.12 || b < 0.12 || b > B1 - 0.12)) return z < 2 ? 0 : (Math.abs(a - A1 / 2) < 1.2 && Math.abs(b - B1 / 2) < 0.8 && z < 10 ? 5 : 0);
        var u = (a < 0.12 || a > A1 - 0.12) ? b : a, cu = (u * 1.25) % 1, arch = 18 + 4 * Math.sqrt(Math.max(0, 1 - Math.pow((cu - 0.5) / 0.32, 2)));
        if (Math.abs(cu - 0.5) < 0.32 && z < arch) return 0;                               // arcade openings
        return z > WALL - 3 ? 4 : 1;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return h2(hx, hy) < 0.12 ? 0xe8f0f8 : sh([0x4a6a7a, 0x5e8292, 0x7aa0ae, 0x96bcc8, 0xbcd8e0], top ? 'T' : face, 0.1, hx, hy);
        if (m === 3) return sh(RAMP.gold, top ? 'T' : face, -0.1, hx, hy);
        if (m === 4) return sh(RAMP.pale, face, 0.2, hx, hy);
        if (m === 5) return h2(hx, hy) < 0.5 ? (h2(hy, hx) < 0.5 ? 0xd8483f : 0x5a2a7a) : 0xe8c060;   // the stalls inside, glimpsed through the arches
        return sh(RAMP.stone, face, (z % 6 === 0 ? -0.3 : 0) + (z < 4 ? -0.4 : 0), hx, hy);
      }
      var o = IA.vox({ a0: -0.1, a1: A1 + 0.1, b0: -0.1, b1: B1 + 0.1, zmax: WALL + RH + 3, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; return o;
    });
  };
  // ------------------------------------------------------------------ the Mesa Gate: two towers and an arch over the road (the road runs along a; the arch spans b)
  VA.gate = function () {                       // v33.1: a proper gatehouse: two tall towers, a thick arched span with battlements, the crest, a hanging banner
    ia(); return once('gate2', function () {
      var B1 = 4.0, H = 86, T = 0.95, D = 1.0, SPRING = 38, CROWN = 60, TOP = 72;
      function arcZ(b) { var k = (b - B1 / 2) / (B1 / 2 - T); return SPRING + (CROWN - SPRING) * Math.sqrt(Math.max(0, 1 - k * k)); }
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > D || b < 0 || b > B1) return 0;
        var tower = b < T || b > B1 - T;
        if (tower) {
          var tc = b < T ? T / 2 : B1 - T / 2, e = Math.max(Math.abs(a - D / 2), Math.abs(b - tc)), rt = H + 26 * clamp(1 - e / 0.52, 0, 1);
          if (z < H) { if (Math.abs(b - tc) < 0.12 && Math.abs(a - D) < 0.06 && ((z > 30 && z < 44) || (z > 58 && z < 70))) return 4; if (z >= H - 4) return 5; return 1; }
          if (z < rt + 1 && z >= rt - 2) return 3;
          if (Math.abs(a - D / 2) < 0.05 && Math.abs(b - tc) < 0.05 && z >= H + 26 && z < H + 36) return 6;
          return 0;
        }
        var az = arcZ(b);
        if (z >= az && z < TOP) { if (a > D - 0.06 && Math.abs(b - B1 / 2) < 0.3 && z > CROWN + 1 && z < TOP - 2) return 7; if (z < az + 2) return 5; return 1; }
        if (z >= TOP && z < TOP + 6 && Math.floor(b * 6) % 2 === 0) return 1;          // battlements
        // the banner, hanging in the archway: purple, a gold heron line, a gold fringe
        if (Math.abs(a - D / 2) < 0.04 && Math.abs(b - B1 / 2) < 0.42 && z < az && z > 22) return z < 25 ? 6 : 8;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.slate, top ? 'T' : face, (z % 4 === 0 ? -0.3 : 0.1), hx, hy);
        if (m === 4) return WIN[1];
        if (m === 5) return sh(RAMP.pale, face, 0.1, hx, hy);
        if (m === 6) return RAMP.gold[3];
        if (m === 7) return (z === CROWN + 6 && Math.abs(b - B1 / 2) < 0.12) || (Math.abs(b - B1 / 2) < 0.03 && z > CROWN + 3) ? 0xc89a34 : 0x5a2a7a;
        if (m === 8) return (Math.abs(b - B1 / 2) < 0.05 && z > 30 && z < 44) || (z === 37 && Math.abs(b - B1 / 2) < 0.16) ? 0xe0bc54 : (Math.abs(b - B1 / 2) > 0.36 ? 0xc89a34 : 0x5a2a7a);
        return sh(RAMP.stone, top ? 'T' : face, (z % 6 === 0 ? -0.35 : 0) + (z < 4 ? -0.45 : 0) + (h2(hx, hy) - 0.5) * 0.2, hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: D + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: H + 40, solid: solid, color: color, outline: OUT });
      o.B = B1; o.D = D; return o;
    });
  };
  // v33.2: the lower cable-car station, just outside the Mesa Gate: a stone landing stage, four posts, a purple roof with a gold edge
  //   and the heron crest. The cable comes down to it out of the sky from the east. .roof = { a, b, z } of the roof's middle
  VA.lowerStation = function () {
    ia(); return once('lowstation', function () {
      var A1 = 1.6, B1 = 2.6, ZR = 36;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        if (z < 4) return 1;
        var post = (a < 0.14 || a > A1 - 0.14) && (b < 0.14 || b > B1 - 0.14);
        if (post && z < ZR) return 2;
        if (z >= ZR && z < ZR + 3) return (a < 0.06 || a > A1 - 0.06 || b < 0.06 || b > B1 - 0.06) ? 4 : 3;
        if (z >= ZR + 3 && z < ZR + 8) { var e = Math.min(a, A1 - a, b, B1 - b); if (e > (z - ZR - 3) * 0.12) return z === ZR + 7 ? 4 : 3; }
        if (a > A1 - 0.05 && Math.abs(b - B1 / 2) < 0.18 && z >= ZR - 8 && z < ZR) return 5;      // the crest on the front
        if (b > B1 - 0.06 && a > 0.2 && a < A1 - 0.2 && z >= 4 && z < 10) return (Math.floor(a * 8) % 2 === 0 || z === 9) ? 2 : 0;   // a railing
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) return sh(RAMP.pale, top ? 'T' : face, ((Math.floor(a * 4) + Math.floor(b * 4)) % 2 ? -0.15 : 0.1), hx, hy);
        if (m === 2) return sh(RAMP.stone, face, 0, hx, hy);
        if (m === 3) return sh(RAMP.plum, top ? 'T' : face, 0, hx, hy);
        if (m === 4) return RAMP.gold[3];
        if (m === 5) return z === ZR - 4 || Math.abs(b - B1 / 2) < 0.04 ? RAMP.gold[3] : 0x5a2a7a;
        return 0xff00ff;
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: ZR + 10, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.roof = { a: A1 / 2, b: B1 / 2, z: ZR + 8 }; return o;
    });
  };
  // ------------------------------------------------------------------ stone bridges. kind: 'heron' (big arch, heron on the parapet, lamps), 'dry' (roofed), 'plain'
  // axis 'a' (runs along gx) or 'b' (runs along gy). L = length, W = width. deckZ(u) = deck height at u along the span (half-res px).
  VA.bridge = function (kind, L0, axis, W0) {
    ia(); return once('bridge' + kind + L0 + axis + W0, function () {
      var Wd = W0 || 1.0, rise = kind === 'heron' ? 9 : 6;
      function deckZ(u) { var k = clamp(u / L0, 0, 1); return 6 + Math.round(rise * Math.sin(k * Math.PI)); }
      function solid(a, b, z) {
        var u = axis === 'a' ? a : b, v = axis === 'a' ? b : a;
        if (u < -0.1 || u > L0 + 0.1 || v < -0.05 || v > Wd + 0.05 || z < 0) return 0;
        var dz = deckZ(u), side = v < 0.1 || v > Wd - 0.1, k = (u - L0 / 2) / (L0 / 2 - 0.5), under = Math.abs(k) < 1 ? (dz - 3) * Math.sqrt(Math.max(0, 1 - k * k)) : -1;
        if (z < under) return 0;                                                   // the arch's opening (water shows through)
        if (z < dz) return 1;
        if (side && z < dz + 6) return 2;                                           // parapets
        if (kind === 'heron' && side && Math.abs(u - L0 / 2) < 0.08 && z < dz + 22) return z > dz + 14 ? 5 : 2;     // the heron on its plinth
        if (kind === 'heron' && side && (Math.abs(u - 0.5) < 0.05 || Math.abs(u - L0 + 0.5) < 0.05) && z < dz + 20) return z > dz + 16 ? 6 : 7;   // lamps
        if (kind === 'dry') {
          if (side && Math.abs((u * 1.5) % 1 - 0.5) > 0.44 && z < dz + 24) return 7;                 // roof posts
          var rk = Math.abs(v - Wd / 2) / (Wd / 2 + 0.15), rz = dz + 24 + 8 * (1 - rk);
          if (u > -0.08 && u < L0 + 0.08 && v > -0.15 && v < Wd + 0.15 && z >= rz - 2 && z < rz) return 3;
        }
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.slate, top ? 'T' : face, (z % 3 === 0 ? -0.3 : 0.1), hx, hy);
        if (m === 5) return sh(RAMP.pale, face, 0.3, hx, hy);
        if (m === 6) return 0xffd890;
        if (m === 7) return 0x2a2a34;
        if (m === 2) return sh(RAMP.pale, top ? 'T' : face, -0.1, hx, hy);
        return sh(RAMP.stone, top ? 'T' : face, ((axis === 'a' ? a : b) * 4 % 1 < 0.08 ? -0.4 : 0) + (z < 3 ? -0.4 : 0), hx, hy);
      }
      var o = IA.vox({ a0: axis === 'a' ? -0.15 : -0.1, a1: axis === 'a' ? L0 + 0.15 : Wd + 0.1, b0: axis === 'a' ? -0.1 : -0.15, b1: axis === 'a' ? Wd + 0.1 : L0 + 0.15, zmax: 48, solid: solid, color: color, outline: OUT });
      o.deckZ = deckZ; o.L = L0; o.W = Wd; o.axis = axis;
      return o;
    });
  };
  // ------------------------------------------------------------------ the fountain: a round basin, water, and the heron of Velmarrow on a column
  VA.fountain = function () {
    ia(); return once('fountain', function () {
      var C = 1.0;
      function solid(a, b, z) {
        if (z < 0) return 0;
        var d = Math.hypot(a - C, b - C);
        if (d < 0.95 && d > 0.8 && z < 8) return 1;
        if (d <= 0.8 && z < 4) return 2;
        if (d < 0.14 && z < 30) return 1;
        if (d < 0.32 && z >= 14 && z < 17) return 1;                               // the upper bowl
        if (z >= 30 && z < 44) { var u = a - C, v = b - C; if (Math.abs(u + v) < 0.08 && Math.abs(u - v) < 0.18) return 3; if (z > 38 && Math.abs(u - v - 0.16) < 0.06 && Math.abs(u + v) < 0.06) return 3; }   // the heron
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return h2(hx, hy) < 0.15 ? 0xd8e8f8 : sh(RAMP.water, 'T', 0.4, hx, hy);
        if (m === 3) return sh(RAMP.gold, top ? 'T' : face, 0.1, hx, hy);
        return sh(RAMP.pale, top ? 'T' : face, (z % 4 === 0 ? -0.3 : 0), hx, hy);
      }
      var o = IA.vox({ a0: 0, a1: 2 * C, b0: 0, b1: 2 * C, zmax: 46, solid: solid, color: color, outline: OUT });
      o.C = C; return o;
    });
  };

  // ------------------------------------------------------------------ hand-painted pieces
  // a gondola heading down the canal (+gy: down-left on screen) or up it (-gy: up-right). kind: 'plain', 'royal', 'dark'
  // v33.1: gondolas are proper boats now, built along the canal they float in. dir: +1 (or false) = prow towards +b (heading +gy on the
  //   Grand Canal), -1 (or true) = prow towards -b. axis 'a' turns the boat to run along gx (the side canal). The anchor is the boat's
  //   middle at the waterline; .stern = how far behind the middle the gondolier stands (grid), .deck = his deck height (px, full res).
  VA.gondola = function (kind, dir, axis) {
    if (dir === true) dir = -1; else if (dir === false || dir == null) dir = 1;
    axis = axis || 'b';
    ia(); return once('gondola2' + kind + dir + axis, function () {
      var HL = 0.78, HW = 0.22, hull = kind === 'royal' ? 0x2a1a3a : 0x14121c, trim = kind === 'royal' ? RAMP.gold[3] : kind === 'dark' ? 0x4a4a5a : 0xc89a34;
      function split(a, b) { var u = axis === 'b' ? b : a, v = axis === 'b' ? a : b; return [u * dir, v]; }     // u: along the boat, prow at +u
      function half(u) { var k = Math.abs(u) / HL; return k >= 1 ? 0 : HW * Math.sqrt(1 - k * k * k); }
      function solid(a, b, z) {
        var q = split(a, b), u = q[0], v = q[1], w = half(u), av = Math.abs(v);
        if (z < 0) return 0;
        if (u > HL - 0.16 && u < HL + 0.06 && av < 0.05 && z < 18) return z > 13 ? (Math.abs(u - HL + 0.02) < 0.05 ? 6 : 0) : (u > HL - 0.04 ? 6 : 1);   // the prow: a rising neck, the silver comb
        if (u < -HL + 0.14 && u > -HL - 0.02 && av < 0.05 && z < 9) return 1;                                   // the stern post
        if (av >= w) return 0;
        var rimZ = 5 + Math.round(Math.pow(Math.abs(u) / HL, 4) * 5);                                           // the hull sweeps up at both ends
        if (z < 2) return 2;                                                                                      // the bottom
        if (z < rimZ && av > w - 0.06) return z === rimZ - 1 ? 3 : 1;                                             // the sides and the gold rim
        if (u > -0.62 && u < -0.36 && z < 4) return 5;                                                            // the stern platform (the gondolier's)
        if (kind === 'royal' && Math.abs(u) < 0.28 && z >= 5 && z < 16) return (z === 15 || z === 5 || av > w - 0.04) ? 3 : 7;   // the cabin
        if (kind === 'royal' && Math.abs(u) < 0.06 && av < 0.05 && z >= 16 && z < 19) return 3;                 // a little crown on top
        if (kind === 'royal' && Math.abs(u - 0.4) < 0.1 && z < 4) return 8;                                       // a cushion
        if (kind === 'dark' && Math.abs(u - (HL - 0.3)) < 0.03 && av < 0.03 && z < 24) return z > 19 ? 9 : 4;     // a lantern on a pole
        return z < 3 ? 4 : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1 || m === 2) return sh([0x0a0810, hull, hull + 0x101010, hull + 0x202024, 0x4a4458], top ? 'T' : face, m === 2 ? -0.4 : 0, hx, hy);
        if (m === 3) return trim;
        if (m === 4) return kind === 'royal' ? 0x5a2a3a : 0x5a3420;
        if (m === 5) return sh([0x3a2414, 0x5a3420, 0x7a4a2c, 0x8a5a34, 0x9a6a3c], top ? 'T' : face, 0.1, hx, hy);
        if (m === 6) return 0xd8d8e0;
        if (m === 7) return sh([0x2a1040, 0x3a1a5a, 0x5a2a7a, 0x6a3a8a, 0x7a4a9a], top ? 'T' : face, 0, hx, hy);
        if (m === 8) return 0x8a3a5a;
        if (m === 9) return 0xa8d8f0;
        return 0xff00ff;
      }
      var R0 = HL + 0.1, o = IA.vox({ a0: -R0, a1: R0, b0: -R0, b1: R0, zmax: 26, solid: solid, color: color, outline: OUT });
      o.stern = 0.48; o.deck = 8; o.dir = dir; o.axis = axis; return o;
    });
  };
  VA.stall = function (kind) {
    ia(); return once('stall' + kind, function () {
      var o = IA.cnv(48, 46), g = o.g, i, A = kind === 'fish' ? [0xd8483f, 0xf4ead0] : kind === 'umbrella' ? [0x5a2a7a, 0xe0bc54] : [0x2a6a6a, 0xf4ead0];
      R(g, 6, 14, 2, 28, 0x5a3420); R(g, 40, 14, 2, 28, 0x5a3420);
      for (i = 0; i < 38; i++) { R(g, 5 + i, 8 + Math.round(i * 0.1), 1, 8, Math.floor(i / 5) % 2 ? A[0] : A[1]); }
      for (i = 0; i < 38; i += 5) disc(g, 7 + i, 17 + Math.round(i * 0.1), 2, 1, Math.floor(i / 5) % 2 ? A[0] : A[1]);   // scalloped edge
      R(g, 6, 30, 36, 4, 0x7a5232); R(g, 6, 34, 36, 8, 0x5a3a22);
      if (kind === 'fish') for (i = 0; i < 6; i++) { disc(g, 10 + i * 5, 28, 2, 1, i % 2 ? 0xa8b8c8 : 0xd0a070); P(g, 12 + i * 5, 28, 0x1a1a20); }
      if (kind === 'umbrella') for (i = 0; i < 4; i++) { var ux = 11 + i * 8, uc = [0x5a2a7a, 0x3a6a9a, 0xd8483f, 0x2a6a4a][i]; disc(g, ux, 24, 4, 2, uc); R(g, ux, 24, 1, 6, 0x3a2a1a); }
      if (kind === 'candle') for (i = 0; i < 7; i++) { var hh = 3 + (i % 3) * 2; R(g, 9 + i * 5, 30 - hh, 2, hh, 0xf4ead0); P(g, 9 + i * 5, 29 - hh, 0xffc050); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 24, ay: 42 };
    });
  };
  VA.lamp = function () {
    ia(); return once('vlamp', function () {
      var o = IA.cnv(14, 46), g = o.g;
      R(g, 6, 10, 2, 34, 0x2a2a34); R(g, 4, 42, 6, 3, 0x2a2a34); R(g, 3, 4, 8, 7, 0x2a2a34); R(g, 4, 5, 6, 5, 0xffd890); R(g, 6, 1, 2, 3, 0x2a2a34); R(g, 2, 3, 10, 1, 0x2a2a34);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 44 };
    });
  };
  VA.banner = function () {
    ia(); return once('vbanner', function () {
      var o = IA.cnv(18, 60), g = o.g, i;
      R(g, 2, 2, 2, 56, 0x3a3a44); P(g, 2, 1, RAMP.gold[3]); R(g, 4, 6, 12, 1, 0x3a3a44);
      R(g, 5, 7, 10, 26, 0x5a2a7a); R(g, 5, 7, 1, 26, 0x6c3a8c); for (i = 0; i < 5; i++) P(g, 6 + i * 2, 33 + (i % 2), 0x5a2a7a);
      R(g, 5, 9, 10, 1, RAMP.gold[3]); R(g, 5, 30, 10, 1, RAMP.gold[3]);
      IA.line(g, 8, 26, 10, 14, RAMP.gold[3]); IA.line(g, 10, 14, 12, 13, RAMP.gold[3]); P(g, 9, 19, RAMP.gold[4]); R(g, 9, 12, 5, 2, 0x8a9ab8);   // the heron under its little cloud
      IA.outlinePx(o, OUT); return { c: o.c, ax: 3, ay: 58 };
    });
  };
  VA.sign = function (seed) {
    ia(); return once('vsign' + seed, function () {
      var o = IA.cnv(40, 44), g = o.g, i;
      R(g, 18, 16, 3, 26, 0x4a3a2a); R(g, 4, 6, 32, 14, 0x3a2a1c); R(g, 5, 7, 30, 12, 0xd8c8a0); R(g, 2, 4, 36, 3, 0x2c2c48);
      for (i = 0; i < 3; i++) R(g, 8, 10 + i * 3, 10 + ((seed * 7 + i * 5) % 14), 1, 0x3a2a1c);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 19, ay: 42 };
    });
  };
  VA.queue = function () {                           // the queue for the Dry Bridge: four small figures with umbrellas, patient
    ia(); return once('vqueue', function () {
      var o = IA.cnv(56, 34), g = o.g, i, U = [0x5a2a7a, 0x3a6a9a, 0xd8483f, 0x2a6a4a];
      for (i = 0; i < 4; i++) { var x = 6 + i * 12, y = 30 - i * 3; R(g, x, y - 12, 5, 12, [0x4a3a5a, 0x3a4a5a, 0x5a3a3a, 0x3a3a3a][i]); disc(g, x + 2, y - 15, 2, 2, 0xd8a888); disc(g, x + 2, y - 20, 6, 3, U[i]); R(g, x + 2, y - 20, 1, 6, 0x2a2a2a); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 28, ay: 32 };
    });
  };
  // the statue beneath the canal at the Heron Bridge: a stone face, seen through the water (normal, wink, smile)
  VA.statue = function () {
    ia(); return once('vstatue', function () {
      function fr(k) {
        var o = IA.cnv(30, 26), g = o.g;
        disc(g, 15, 13, 11, 11, 0x5a7a8a); disc(g, 14, 12, 9, 9, 0x6e8e9e); R(g, 5, 3, 20, 3, 0x5a7a8a); for (var i = 0; i < 5; i++) R(g, 7 + i * 4, 1, 2, 3, 0x6e8e9e);   // a stone crown
        if (k === 1) { R(g, 9, 11, 4, 1, 0x2a3a4a); } else { R(g, 10, 10, 2, 2, 0x2a3a4a); }
        R(g, 17, 10, 2, 2, 0x2a3a4a); R(g, 14, 13, 2, 3, 0x5a7a8a);
        if (k === 2) { R(g, 11, 18, 8, 1, 0x2a3a4a); P(g, 10, 17, 0x2a3a4a); P(g, 19, 17, 0x2a3a4a); } else R(g, 12, 18, 6, 1, 0x2a3a4a);
        return { c: o.c, ax: 15, ay: 24 };
      }
      return { frames: { look: [fr(0), fr(1), fr(2)] } };
    });
  };
  // the skyline beyond the back edge: cathedral (left), clock tower, the palace with crown banners (right), and the heron tower
  VA.skyline = function () {
    ia(); return once('vskyline', function () {
      var W = 560, H = 230, o = IA.cnv(W, H), g = o.g, i, base = 220;
      var F = 0x4a4466, F2 = 0x5a5478, ROOF = 0x2c2a48;
      function tower(x, w, h, roofH, win) { R(g, x, base - h, w, h, F); R(g, x, base - h, 1, h, F2); for (var k = 0; k < roofH; k++) R(g, x + Math.round(k * w / (2 * roofH)), base - h - k, Math.max(1, w - Math.round(k * w / roofH)), 1, ROOF);
        for (var y = base - h + 8; y < base - 10; y += 9) for (var xx = x + 2; xx < x + w - 2; xx += 4) if (h2(xx, y) < win) R(g, xx, y, 2, 3, WIN[(xx + y) % 3]); }
      // far houses along the bottom
      for (i = 0; i < W; i += 14) tower(i, 13, 24 + (h2(i, 1) * 26 | 0), 8, 0.5);
      // the cathedral (left): nave, rose window, two spires
      tower(40, 70, 90, 20, 0.5); disc(g, 75, base - 70, 9, 9, 0x6a5a8a); disc(g, 75, base - 70, 6, 6, WIN[2]); for (i = 0; i < 8; i++) IA.line(g, 75, base - 70, Math.round(75 + Math.cos(i * 0.785) * 6), Math.round(base - 70 + Math.sin(i * 0.785) * 6), 0x6a5a8a);
      tower(30, 14, 120, 40, 0.4); tower(106, 14, 128, 44, 0.4);
      // the clock tower
      tower(190, 18, 130, 16, 0.3); disc(g, 199, base - 112, 6, 6, 0xf4e0a0); R(g, 199, base - 116, 1, 4, 0x2a2a2a); R(g, 199, base - 112, 3, 1, 0x2a2a2a);
      // the heron tower: tallest, thin, the gold heron on top catching the rain
      tower(262, 12, 168, 12, 0.3); var hx = 268, hy = base - 186; IA.line(g, hx, hy + 6, hx + 1, hy, RAMP.gold[3]); IA.line(g, hx + 1, hy, hx + 5, hy - 2, RAMP.gold[3]); R(g, hx - 2, hy + 3, 4, 2, RAMP.gold[3]); R(g, hx - 1, hy + 7, 1, 4, RAMP.gold[2]);
      // the palace (right): wide, domed, purple banners with gold crowns
      tower(330, 190, 96, 10, 0.6); [360, 420, 480].forEach(function (x, k) { disc(g, x, base - 110, 18, 16, ROOF); R(g, x - 18, base - 104, 36, 10, F); R(g, x, base - 132, 1, 8, RAMP.gold[3]); if (k === 1) { disc(g, x, base - 128, 22, 20, ROOF); R(g, x - 1, base - 158, 3, 10, RAMP.gold[3]); P(g, x - 2, base - 160, RAMP.gold[4]); P(g, x + 2, base - 160, RAMP.gold[4]); } });
      [350, 395, 445, 500].forEach(function (x) { R(g, x, base - 80, 12, 30, 0x5a2a7a); R(g, x, base - 80, 12, 1, RAMP.gold[3]); P(g, x + 6, base - 72, RAMP.gold[4]); P(g, x + 5, base - 73, RAMP.gold[4]); P(g, x + 7, base - 73, RAMP.gold[4]); });
      return { c: o.c, ax: W / 2, ay: H - 2, heron: { x: hx - W / 2, y: hy - (H - 2) } };
    });
  };
  VA.ripple = function (f) {
    ia(); return once('vripple' + f, function () {
      var o = IA.cnv(20, 10), g = o.g, rr = 3 + f * 3, i;
      for (i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2; P(g, 10 + Math.cos(a) * rr, 5 + Math.sin(a) * rr * 0.45, f > 1 ? 0x8aa4c8 : 0xc8d8f0); }
      return { c: o.c, ax: 10, ay: 5 };
    });
  };
  VA.mist = function () {
    ia(); return once('vmist', function () {
      var o = IA.cnv(120, 40), g = o.g, i;
      for (i = 0; i < 40; i++) { g.globalAlpha = 0.05; disc(g, 60 + Math.sin(i) * 40, 20 + Math.cos(i * 1.7) * 6, 30 - i * 0.5, 10 - i * 0.2, 0xe8f0f8); }
      g.globalAlpha = 1; return { c: o.c, ax: 60, ay: 20 };
    });
  };
  // ------------------------------------------------------------------ creatures and the cat
  VA.carp = function () {
    ia(); return once('vcarp', function () {
      return { frames: { swim: [0, 1].map(function (f) {
        var o = IA.cnv(24, 14), g = o.g; g.globalAlpha = 0.35; disc(g, 12, 7, 10, 6, 0xffd060); g.globalAlpha = 1;
        disc(g, 12, 7, 5, 2, 0xf0b040); R(g, 4 + f, 5, 3, 5, 0xe8a030); P(g, 15, 6, 0x3a2a10); P(g, 10, 6, 0xffe8a0);
        return { c: o.c, ax: 12, ay: 7 };
      }) } };
    });
  };
  VA.frog = function () {
    ia(); return once('vfrog', function () {
      return { frames: { sing: [0, 1].map(function (f) {
        var o = IA.cnv(14, 12), g = o.g;
        disc(g, 7, 7, 5, 3, 0x4a8a3a); disc(g, 5, 4, 2, 2, 0x5a9a44); disc(g, 9, 4, 2, 2, 0x5a9a44); P(g, 5, 4, 0x1a1a10); P(g, 9, 4, 0x1a1a10);
        if (f) disc(g, 7, 8, 2, 2, 0xd8e8a0); else R(g, 5, 8, 4, 1, 0x2a4a20);
        R(g, 2, 10, 3, 1, 0x3a6a2a); R(g, 9, 10, 3, 1, 0x3a6a2a);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 11 };
      }) } };
    });
  };
  VA.gull = function () {
    ia(); return once('vgull', function () {
      return { frames: { sit: [0, 1].map(function (f) {
        var o = IA.cnv(18, 16), g = o.g;
        disc(g, 8, 10, 5, 3, 0xe8e8ee); R(g, 4, 8, 8, 2, 0x8a8a9a); disc(g, f ? 11 : 12, 5, 3, 3, 0xf4f4f8); P(g, f ? 10 : 13, 4, 0x1a1a20); R(g, f ? 7 : 14, 5, 3, 1, 0xf0b030);
        R(g, 7, 13, 1, 3, 0xd89a30); R(g, 10, 13, 1, 3, 0xd89a30);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 9, ay: 15 };
      }) } };
    });
  };
  VA.cat = function () {
    ia(); return once('vcat', function () {
      function fr(kind, f) {
        var o = IA.cnv(22, 18), g = o.g, i;
        if (kind === 'sit') { disc(g, 10, 12, 4, 4, 0x1a1620); disc(g, 10, 6, 3, 3, 0x1a1620); P(g, 8, 3, 0x1a1620); P(g, 12, 3, 0x1a1620); P(g, 9, 6, 0xd8e060); P(g, 11, 6, 0xd8e060); for (i = 0; i < 5; i++) P(g, 14 + i * 0.6, 15 - i * (f ? 1.2 : 0.8), 0x1a1620); }
        else { disc(g, 10, 11, 6, 3, 0x1a1620); disc(g, 16, 8, 3, 3, 0x1a1620); P(g, 15, 5, 0x1a1620); P(g, 17, 5, 0x1a1620); P(g, 17, 8, 0xd8e060); R(g, 5 + f, 13, 1, 4, 0x1a1620); R(g, 8 - f, 13, 1, 4, 0x1a1620); R(g, 12 + f, 13, 1, 4, 0x1a1620); R(g, 15 - f, 13, 1, 4, 0x1a1620); for (i = 0; i < 5; i++) P(g, 4 - i * 0.5, 10 - i, 0x1a1620); }
        IA.outlinePx(o, 0x3a3448); return { c: o.c, ax: 10, ay: 17 };
      }
      return { frames: { sit: [fr('sit', 0), fr('sit', 1)], walk: [fr('walk', 0), fr('walk', 1)] } };
    });
  };

  // ================================================================== v33: the Old Quarter
  // the backwards clock tower: a tall square tower, a clock face on the +b face, a lantern stage and a pointed roof. .face = { a, b, z } of the clock's centre
  VA.tower = function () {
    ia(); return once('vtower', function () {
      var A1 = 1.4, B1 = 1.4, H = 124, RH = 36, FZ = 92, FR = 0.42;
      function solid(a, b, z) {
        if (z < 0) return 0;
        var inA = a > 0 && a < A1, inB = b > 0 && b < B1;
        if (z >= H) { var e = Math.min(a + 0.08, A1 + 0.08 - a, b + 0.08, B1 + 0.08 - b), rt = H + RH * clamp(e / (A1 / 2 + 0.08), 0, 1); if (a > -0.08 && a < A1 + 0.08 && b > -0.08 && b < B1 + 0.08 && z < rt + 1 && z >= rt - 2) return 3; if (Math.abs(a - A1 / 2) < 0.04 && Math.abs(b - B1 / 2) < 0.04 && z >= H + RH - 1 && z < H + RH + 10) return 6; return 0; }
        if (!inA || !inB) return 0;
        if (z >= H - 14 && z < H - 2 && !(a < 0.12 || a > A1 - 0.12 || b < 0.12 || b > B1 - 0.12)) return 0;
        if (z >= H - 14 && z < H - 2) { var u = (a < 0.12 || a > A1 - 0.12) ? b : a; if (Math.abs(u - A1 / 2) < 0.3) return Math.abs(u - A1 / 2) < 0.1 && z < H - 6 ? 10 : 0; }   // the open bell stage, a little bell inside
        if (b > B1 - 0.1 && Math.hypot(a - A1 / 2, (z - FZ) / 26) < FR) return Math.hypot(a - A1 / 2, (z - FZ) / 26) > FR - 0.05 ? 6 : 9;   // the clock face
        if (a > A1 - 0.1 && Math.hypot(b - B1 / 2, (z - FZ) / 26) < FR) return Math.hypot(b - B1 / 2, (z - FZ) / 26) > FR - 0.05 ? 6 : 9;
        if (b > B1 - 0.1 && Math.abs(a - A1 / 2) < 0.18 && z < 16) return 8;                                     // the door
        if (z === H - 15 || z === H - 16 || z === 40 || z === 41) return 4;
        return 1;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.slate, top ? 'T' : face, (z % 4 === 0 ? -0.3 : 0.1), hx, hy);
        if (m === 6) return RAMP.gold[3];
        if (m === 9) return 0xf4e8c4;
        if (m === 10) return RAMP.gold[2];
        if (m === 8) return sh([0x3a2418, 0x5a3420, 0x7a4a2c, 0x9a643c, 0xb8804e], face, 0, hx, hy);
        if (m === 4) return sh(RAMP.pale, face, 0.2, hx, hy);
        return sh(RAMP.ochre, top ? 'T' : face, (z % 6 === 0 ? -0.35 : 0) + (z < 4 ? -0.5 : 0) + (h2(hx, hy) - 0.5) * 0.2, hx, hy);
      }
      var o = IA.vox({ a0: -0.12, a1: A1 + 0.12, b0: -0.12, b1: B1 + 0.12, zmax: H + RH + 12, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.face = { a: A1 / 2, b: B1, z: FZ }; o.faceR = { a: A1, b: B1 / 2, z: FZ }; o.H = H; return o;
    });
  };
  // a clock hand (hour or minute), drawn upright so Phaser can turn it
  VA.hand = function (long) {
    ia(); return once('vhand' + !!long, function () {
      var L0 = long ? 10 : 7, o = IA.cnv(4, L0 * 2 + 2), g = o.g;
      R(g, 1, 1, 2, L0 + 1, 0x1a1420); P(g, 1, L0 + 1, 0x1a1420);
      return { c: o.c, ax: 2, ay: L0 + 1 };
    });
  };
  // an archway over a lane (the Gossip): two leaning walls meeting overhead, plaster with a lantern. Spans b; the lane runs along a
  VA.arch = function (B1) {
    ia(); B1 = B1 || 2.0; return once('varch' + B1, function () {
      var T = 0.45, H = 64;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > 0.7 || b < 0 || b > B1) return 0;
        var side = b < T || b > B1 - T, k = (b - B1 / 2) / (B1 / 2 - T), arc = 30 + 14 * Math.sqrt(Math.max(0, 1 - k * k));
        if (side) return z < H ? (z > 34 && z < 44 && Math.abs(a - 0.35) < 0.12 && (b < 0.1 || b > B1 - 0.1) ? 4 : 1) : (z < H + 10 ? 3 : 0);
        if (z >= arc && z < H) return Math.abs(b - B1 / 2) < 0.1 && z < arc + 3 ? 6 : 1;
        if (z >= H && z < H + 6 + 6 * (1 - Math.abs(k))) return 3;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.slate, top ? 'T' : face, (z % 3 === 0 ? -0.3 : 0.1), hx, hy);
        if (m === 4) return WIN[1];
        if (m === 6) return 0xffd890;
        return sh(b < B1 / 2 ? RAMP.rose : RAMP.plum, top ? 'T' : face, (z < 4 ? -0.5 : 0) + (h2(hx, hy) - 0.5) * 0.25, hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: 0.75, b0: -0.05, b1: B1 + 0.05, zmax: H + 16, solid: solid, color: color, outline: OUT });
      o.B = B1; return o;
    });
  };
  // the Steps of Mild Regret: a stone stair rising along a, with a little landing and a lamp at the top
  VA.steps = function (L0) {
    ia(); L0 = L0 || 2.4; return once('vsteps' + L0, function () {
      var W = 0.9, N = 10, TOP = N * 4;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > L0 + 0.6 || b < 0 || b > W) return 0;
        var top = a > L0 ? TOP : Math.floor(a / L0 * N + 1) * 4;
        if (z < top) return (b < 0.08 || b > W - 0.08) ? 2 : 1;
        if (a > L0 + 0.3 && b < 0.12 && z < TOP + 26) return z > TOP + 20 ? 6 : 7;
        if ((b < 0.08 || b > W - 0.08) && z < top + 5) return 2;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 6) return 0xffd890; if (m === 7) return 0x2a2a34;
        if (m === 2) return sh(RAMP.pale, top ? 'T' : face, -0.1, hx, hy);
        return sh(RAMP.stone, top ? 'T' : face, (z % 4 === 3 ? 0.25 : -0.05) + (h2(hx, hy) < 0.1 ? -0.4 : 0), hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: L0 + 0.65, b0: -0.05, b1: W + 0.05, zmax: TOP + 30, solid: solid, color: color, outline: OUT });
      o.L = L0; o.W = W; o.TOP = TOP; return o;
    });
  };
  // the well in Crooked Square: round stone kerb, a little slate roof on two posts, a bucket
  VA.well = function () {
    ia(); return once('vwell', function () {
      function solid(a, b, z) {
        if (z < 0) return 0;
        var d = Math.hypot(a - 0.6, b - 0.6);
        if (d < 0.55 && d > 0.38 && z < 10) return 1;
        if (d <= 0.38 && z < 2) return 2;
        if ((Math.abs(a - 0.6) < 0.05) && Math.abs(Math.abs(b - 0.6) - 0.5) < 0.05 && z < 34) return 4;
        if (z >= 34 && z < 40) { var k = Math.abs(b - 0.6) / 0.7; if (Math.abs(a - 0.6) < 0.45 && k < 1 && z < 40 - k * 6 && z >= 37 - k * 6) return 3; }
        if (Math.abs(a - 0.6) < 0.06 && Math.abs(b - 0.6) < 0.06 && z >= 14 && z < 20) return 5;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return 0x1a2a44; if (m === 3) return sh(RAMP.slate, top ? 'T' : face, 0, hx, hy); if (m === 4) return 0x4a3020; if (m === 5) return 0x7a5232;
        return sh(RAMP.stone, top ? 'T' : face, (z % 4 === 0 ? -0.3 : 0) + (h2(hx, hy) < 0.2 ? -0.3 : 0), hx, hy);
      }
      return IA.vox({ a0: -0.05, a1: 1.25, b0: -0.05, b1: 1.25, zmax: 44, solid: solid, color: color, outline: OUT });
    });
  };
  // a washing line strung high across a lane, shirts and socks pegged on it
  VA.washing = function (seed) {
    ia(); return once('vwash' + seed, function () {
      var o = IA.cnv(86, 30), g = o.g, i, C = [0xf4f0e8, 0xc85a7a, 0x3a6a9a, 0xe0bc54, 0x6a8a5a, 0x8a5aa8];
      for (i = 0; i < 84; i++) P(g, 1 + i, 4 + Math.round(Math.sin(i / 84 * Math.PI) * 6), 0x3a3448);
      for (i = 0; i < 7; i++) { var x = 6 + i * 11 + ((seed * 3 + i) % 3), y = 5 + Math.round(Math.sin(x / 84 * Math.PI) * 6), c = C[(seed + i * 2) % C.length], k = (seed + i) % 3;
        if (k === 0) { R(g, x, y, 7, 9, c); R(g, x - 2, y, 2, 4, c); R(g, x + 7, y, 2, 4, c); }
        else if (k === 1) { R(g, x, y, 3, 8, c); R(g, x, y + 7, 5, 2, c); }
        else { R(g, x, y, 8, 6, c); R(g, x, y + 6, 3, 5, c); R(g, x + 5, y + 6, 3, 5, c); }
        P(g, x + 1, y - 1, 0x8a6a3a); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 43, ay: 28 };
    });
  };
  // Mabel Gamp's umbrella rack: odd umbrellas on a stand (one for sun, one upside down, one with a fish)
  VA.umbrellas = function () {
    ia(); return once('vumbrack', function () {
      var o = IA.cnv(46, 50), g = o.g, i, U = [0xe0bc54, 0x5a2a7a, 0x3a6a9a, 0xd8483f, 0x2a6a4a];
      R(g, 4, 34, 38, 3, 0x5a3420); R(g, 6, 37, 2, 11, 0x4a2a18); R(g, 38, 37, 2, 11, 0x4a2a18);
      for (i = 0; i < 5; i++) { var x = 8 + i * 8, up = i === 3; R(g, x, 16, 1, 18, 0x2a2a2a); if (up) { disc(g, x, 32, 5, 3, U[i]); R(g, x - 5, 32, 10, 1, 0x1a1420); } else { disc(g, x, 14 - (i % 2) * 3, 6, 3, U[i]); R(g, x - 6, 15 - (i % 2) * 3, 12, 1, 0x1a1420); } }
      disc(g, 16, 11, 2, 2, 0xfff0a0);                                              // a tiny sun painted on the sun umbrella
      disc(g, 40, 9, 3, 1, 0xa8b8c8); P(g, 42, 9, 0x1a1a20);                         // a fish, riding on the last one
      IA.outlinePx(o, OUT); return { c: o.c, ax: 23, ay: 48 };
    });
  };
  // the Gossip: a neighbour leaning out of a window with a flower box. k: 0 (Widow Pruett) or 1 (Mrs Haddow); f: 0 still, 1 talking
  VA.gossip = function (k, f) {
    ia(); return once('vgossip' + k + f, function () {
      var o = IA.cnv(26, 26), g = o.g, skin = k ? 0xe8b890 : 0xd8a888, hair = k ? 0x8a5a3a : 0xd0d0d8, dress = k ? 0x2a6a6a : 0x6a3a5a, dx = k ? -1 : 1;
      R(g, 2, 2, 22, 18, 0x2a2234); R(g, 3, 3, 20, 16, 0xffd890);
      R(g, 8, 10, 10, 9, dress); disc(g, 13 + dx, 7, 4, 4, skin); disc(g, 13 + dx, 4, 4, 2, hair); P(g, 12 + dx * 2, 7, 0x2a1a20);
      if (f) R(g, 13 + dx * 3, 9, 2, 1, 0x8a3a3a); else P(g, 13 + dx * 3, 9, 0x8a3a3a);
      R(g, 18 * (k ? 0 : 1) + (k ? 3 : 0), 12, 4, 2, skin);                          // an elbow on the sill
      R(g, 1, 19, 24, 5, 0x6a4028); for (var i = 0; i < 6; i++) disc(g, 4 + i * 4, 18, 2, 2, [0xd8483f, 0xf0cc30, 0xc85a7a][i % 3]);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 25 };
    });
  };
  // Nib's lamplighting pole
  VA.pole = function () {
    ia(); return once('vpole', function () {
      var o = IA.cnv(8, 56), g = o.g; R(g, 3, 6, 1, 48, 0x6a4a2a); R(g, 2, 2, 3, 5, 0x3a3a40); P(g, 3, 3, 0xffc050); P(g, 3, 1, 0xffe8a0);
      return { c: o.c, ax: 3, ay: 54 };
    });
  };
  // creatures: Tick Pigeons, Gutter Newts, Inkfish
  VA.pigeon = function () {
    ia(); return once('vpigeon', function () {
      return { frames: { coo: [0, 1].map(function (f) {
        var o = IA.cnv(14, 12), g = o.g;
        disc(g, 7, 7, 4, 3, 0x8a8aa0); disc(g, f ? 10 : 9, 4, 2, 2, 0x9a9ab0); P(g, f ? 11 : 10, 3, 0x1a1a20); P(g, f ? 12 : 11, 4, 0xd8a040);
        R(g, 6, 6, 3, 1, 0x6a8a7a); R(g, 2, 7, 3, 2, 0x6a6a80); R(g, 6, 10, 1, 2, 0xd87a60); R(g, 8, 10, 1, 2, 0xd87a60);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 11 };
      }) } };
    });
  };
  VA.newt = function () {
    ia(); return once('vnewt', function () {
      return { frames: { ride: [0, 1].map(function (f) {
        var o = IA.cnv(12, 14), g = o.g;
        R(g, 5, 3, 2, 8, 0xe86a20); R(g, 4, 2, 4, 2, 0xf08a30); P(g, 4, 2, 0x1a1a10); P(g, 7, 2, 0x1a1a10);
        R(g, 3 + f, 5, 1, 2, 0xe86a20); R(g, 8 - f, 5, 1, 2, 0xe86a20); R(g, 3 + (1 - f), 9, 1, 2, 0xe86a20); R(g, 8 - (1 - f), 9, 1, 2, 0xe86a20); R(g, 6, 11, 1, 2, 0xd85a18);
        IA.outlinePx(o, 0x3a1a10); return { c: o.c, ax: 6, ay: 13 };
      }) } };
    });
  };
  VA.inkfish = function () {
    ia(); return once('vinkfish', function () {
      return { frames: { swim: [0, 1].map(function (f) {
        var o = IA.cnv(40, 14), g = o.g, i;
        for (i = 0; i < 26; i++) P(g, 2 + i, 7 + Math.round(Math.sin((i + f * 3) * 0.6) * 3), i % 4 === 0 ? 0x2a2a48 : 0x1a1a34);   // the curly trail, like handwriting
        disc(g, 32, 7, 4, 2, 0x1a1a2a); R(g, 27 + f, 5, 2, 5, 0x1a1a2a); P(g, 34, 6, 0x8aa4c8);
        return { c: o.c, ax: 32, ay: 7 };
      }) } };
    });
  };

  // ================================================================== v34: Cathedral Heights
  // The hill: terraces rising to the back (small gy). T = { W, levels: [{ g, h }] (gy < g is at least h half-res px up; highest first),
  //   stairs: [{ a0, a1, g, len }] } (a stair cut into the edge at gy = g, climbing back over len tiles). terraceZ is shared with the
  //   map's height function, so people always stand on what is drawn.
  VA.terraceZ = function (T, a, b) {
    function level(bb) { var z = 0; T.levels.forEach(function (L) { if (bb < L.g && L.h > z) z = L.h; }); return z; }
    var z = level(b);
    (T.stairs || []).forEach(function (S) {
      if (a < S.a0 || a > S.a1 || b < S.g - S.len || b >= S.g) return;
      var lo = level(S.g + 0.001), hi = level(S.g - 0.001), k = (S.g - b) / S.len;
      z = Math.min(z, lo + Math.ceil(k * 8) / 8 * (hi - lo));                                       // eight treads up from the level in front
    });
    return z;
  };
  VA.terraces = function (T) {
    ia(); return once('terr' + JSON.stringify(T), function () {
      var A1 = T.W, B1 = T.levels[T.levels.length - 1].g + 0.2, ZM = T.levels[0].h + 2;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0) return 0;
        var top = VA.terraceZ(T, a, b); if (z >= top) return 0;
        var onStair = (T.stairs || []).some(function (S) { return a >= S.a0 && a <= S.a1 && b < S.g && b >= S.g - S.len; });
        if (onStair) return (z >= top - 1) ? 3 : 4;
        return (z >= top - 2) ? 1 : 2;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z), n = h2(hx, hy);
        if (m === 1 && top) { var cu = a * 3 + (Math.floor(b * 3) % 2) * 0.5, seam = (cu % 1) < 0.08 || ((b * 3) % 1) < 0.1; return seam ? 0x6a6478 : [0x9a92a8, 0xa49cb0, 0x928aa0][(Math.floor(cu) + Math.floor(b * 3)) % 3]; }
        if (m === 3) return top ? 0xb8b0c4 : 0x6a6278;
        if (m === 4) return sh(RAMP.stone, face, -0.2, hx, hy);
        // the retaining walls: big stones, ivy near the top, rain stains running down
        var lvl = VA.terraceZ(T, a, b - 0.3), fromTop = lvl - z, ivy = fromTop < 6 + Math.floor(h2(Math.floor(a * 5), 9) * 10) && h2(Math.floor(a * 6), Math.floor(z / 2)) < 0.55;
        if (ivy) return n < 0.4 ? 0x3e6a3a : 0x4e7e46;
        var brick = (z % 5 === 0) || ((Math.floor(a * 3 + (Math.floor(z / 5) % 2) * 0.5) % 1) === 0 && ((a * 3 + (Math.floor(z / 5) % 2) * 0.5) % 1) < 0.1);
        var stain = h2(Math.floor(a * 7), 3) < 0.25 && fromTop < 20;
        return sh(RAMP.stone, face, (brick ? -0.55 : 0) + (stain ? -0.3 : 0) + (n - 0.5) * 0.25, hx, hy);
      }
      var o = IA.vox({ a0: -0.02, a1: A1 + 0.02, b0: -0.02, b1: B1, zmax: ZM, solid: solid, color: color, outline: OUT });
      o.T = T; return o;
    });
  };
  // the cathedral: a long nave (front face +b, onto the square), a tall gable front with a round rose window, great doors, two turrets,
  //   buttresses, lancet windows down the side. .doors = { a, b } (the middle of the doors on the front), .rose = { a, b, z }
  VA.cathedral = function () {
    ia(); return once('cathedral', function () {
      var A1 = 10, B1 = 4.2, WALL = 70, RIDGE = 98, FRONT = 3.8;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        var turret = (a < 1.1 || a > A1 - 1.1) && b > B1 - 1.3;
        if (turret) { var tc = a < 1.1 ? 0.55 : A1 - 0.55, d = Math.max(Math.abs(a - tc), Math.abs(b - (B1 - 0.65))); if (z < 112) return d < 0.55 ? 1 : 0; var sp = 112 + 30 * (1 - d / 0.55); if (d < 0.55 && z < sp) return 3; if (d < 0.05 && z < 148) return 6; return 0; }
        if (b > FRONT) {                                                                          // the front: gable and buttresses
          if (b > B1 - 0.12 && ((Math.abs(a - 3.1) < 0.18 || Math.abs(a - 6.9) < 0.18)) && z < 80) return 1;
          if (b > B1 - 0.12) return 0;
          var gz = 104 - Math.abs(a - A1 / 2) * 9; if (z < Math.min(gz, 118) && a > 1.1 && a < A1 - 1.1) {
            if (Math.abs(a - A1 / 2) < 0.8 && z < 34 && z < 22 + 12 * Math.sqrt(Math.max(0, 1 - ((a - A1 / 2) / 0.8) * ((a - A1 / 2) / 0.8)))) return 8;   // the doors
            var rd = Math.hypot((a - A1 / 2) / 1.15, (z - 66) / 22); if (rd < 1) return rd > 0.9 ? 6 : 9;                                                    // the rose window
            if (z >= gz - 2) return 6;
            return 1;
          }
          if (Math.abs(a - A1 / 2) < 0.06 && z >= Math.min(gz, 118) && z < Math.min(gz, 118) + 12) return 6;                                                // a gold finial
          return 0;
        }
        // the nave
        if (z < WALL) { if (a > A1 - 0.08 && z > 24 && z < 58 && (Math.floor(b * 3) % 2 === 1) && Math.abs((b * 3) % 1 - 0.5) < 0.22) return 9; return 1; }
        var rz = WALL + (RIDGE - WALL) * (1 - Math.abs(b - FRONT / 2) / (FRONT / 2 + 0.1)); if (z < rz) return z >= rz - 2 ? 3 : 0 || 3;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.slate, top ? 'T' : face, (z % 4 === 0 ? -0.3 : 0.1), hx, hy);
        if (m === 6) return RAMP.gold[3];
        if (m === 8) return (Math.abs(a - A1 / 2) < 0.04) ? 0x1a0e08 : (z % 8 === 4 && (Math.floor(a * 6) % 2)) ? 0xc89a34 : 0x4a2a18;
        if (m === 9) { var ang = Math.atan2(z - 66, (a - A1 / 2) * 20), seg = Math.floor((ang + Math.PI) / (Math.PI / 6)); return face === 'R' ? WIN[1] : [0x5a2a7a, 0xe0bc54, 0x3a6aa8, 0xc85a7a, 0x6a3a8a, 0x3a8a8a][seg % 6]; }
        var block = (z % 6 === 0) || (((a + b) * 4 + Math.floor(z / 6) * 0.5) % 1 < 0.08);
        return sh(RAMP.pale, top ? 'T' : face, (block ? -0.4 : 0) + (z < 4 ? -0.5 : 0) + (h2(hx, hy) - 0.5) * 0.18, hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: 152, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.doors = { a: A1 / 2, b: B1 }; o.rose = { a: A1 / 2, b: FRONT, z: 66 }; return o;
    });
  };
  // the bell tower: a square stone shaft, an open belfry with a bell inside, a slate spire and the gold heron. .belfry = { a, b, z }
  VA.belltower = function () {
    ia(); return once('belltower', function () {
      var A1 = 2.2, B1 = 2.2, SH = 128, BF = 150, SP = 196, c = A1 / 2;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        var e = Math.max(Math.abs(a - c), Math.abs(b - c));
        if (z < SH) { if (b > B1 - 0.08 && Math.abs(a - c) < 0.3 && z < 26) return 8; if ((b > B1 - 0.08 || a > A1 - 0.08) && z > 60 && z < 76 && Math.abs((b > B1 - 0.08 ? a : b) - c) < 0.14) return 7; return (z === 40 || z === 96) ? 2 : 1; }
        if (z < BF) { var u = b > B1 - 0.2 ? a : b; if (e > c - 0.2 && Math.abs(u - c) > 0.62) return 1; if (e > c - 0.2 && z >= BF - 6) return 1; var bd = Math.hypot(a - c, b - c); if (bd < 0.42 - (BF - 4 - z) * 0.012 && z > SH + 4 && z < BF - 4) return 6; return 0; }
        if (z < BF + 3) return e < c + 0.02 ? 2 : 0;
        var sz = BF + 3 + (SP - BF - 3) * (1 - e / (c + 0.02)); if (z < sz) return 3;
        if (e < 0.05 && z < SP + 10) return 6;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.slate, top ? 'T' : face, (z % 4 === 0 ? -0.3 : 0.1), hx, hy);
        if (m === 6) return RAMP.gold[3];
        if (m === 7) return WIN[1];
        if (m === 8) return 0x3a2014;
        if (m === 2) return sh(RAMP.pale, face, 0.2, hx, hy);
        return sh(RAMP.pale, top ? 'T' : face, ((z % 6 === 0) ? -0.4 : 0) + (h2(hx, hy) - 0.5) * 0.18, hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: SP + 12, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.belfry = { a: c, b: c, z: (SH + BF) / 2 }; o.door = { a: c, b: B1 }; o.H = SP + 10; return o;
    });
  };
  VA.gargoyle = function (umb) {                       // a crouching gargoyle with a spout (umb: holding a tiny umbrella, not using it)
    ia(); return once('garg' + !!umb, function () {
      var o = IA.cnv(20, 18), g = o.g;
      R(g, 4, 8, 10, 7, 0x8a8298); R(g, 3, 5, 6, 5, 0x9a92a8); P(g, 4, 6, 0x2a2234); R(g, 1, 4, 2, 2, 0x8a8298); R(g, 8, 3, 2, 3, 0x7a7288);
      R(g, 0, 9, 4, 2, 0x6a6478); R(g, 12, 6, 4, 2, 0x7a7288); R(g, 6, 15, 2, 2, 0x7a7288); R(g, 11, 15, 2, 2, 0x7a7288);
      if (umb) { R(g, 15, 2, 1, 10, 0x3a2a1c); disc(g, 15, 2, 4, 2, 0xc85a7a); R(g, 11, 2, 9, 1, 0x8a3a5a); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 17 };
    });
  };
  VA.spout = function (f, len) {                       // the stream of rain pouring from a gargoyle's mouth (3 frames)
    ia(); return once('spout' + f + '_' + len, function () {
      var o = IA.cnv(8, len), g = o.g, r = IA.rng(11 + f * 7);
      for (var y = 0; y < len; y++) { var w = y < 4 ? 1 : 2, x = 2 + Math.round(y * y / (len * 6)); R(g, x, y, w, 1, (y + f * 2) % 5 === 0 ? 0xe8f0ff : 0xa8c0e0); if (r() < 0.08) P(g, x + 3, y, 0xc8d8f0); }
      return { c: o.c, ax: 2, ay: 0 };
    });
  };
  VA.hedge = function (L) {                            // a clipped box hedge along a (L tiles long)
    ia(); return once('hedge' + L, function () {
      function solid(a, b, z) { if (z < 0 || a < 0 || a > L || b < 0 || b > 0.5) return 0; var e = Math.min(b, 0.5 - b, a, L - a); return z < 10 + Math.min(3, e * 14) ? 1 : 0; }
      function color(a, b, z, face, m, top) { var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z); return sh(RAMP.moss, top ? 'T' : face, (h2(hx, hy) - 0.5) * 0.5, hx, hy); }
      return IA.vox({ a0: -0.02, a1: L + 0.02, b0: -0.02, b1: 0.52, zmax: 15, solid: solid, color: color, outline: OUT });
    });
  };
  VA.roses = function (seed) {                         // a wet rose bush
    ia(); return once('roses' + seed, function () {
      var o = IA.cnv(22, 16), g = o.g, r = IA.rng(seed), i;
      disc(g, 11, 9, 10, 6, 0x3e6a3a); disc(g, 10, 8, 8, 4, 0x4e7e46);
      for (i = 0; i < 9; i++) { var x = 3 + r() * 16, y = 4 + r() * 8; disc(g, x, y, 1, 1, [0xd8483f, 0xc85a7a, 0xf0e0e8][(r() * 3) | 0]); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 11, ay: 15 };
    });
  };
  VA.bench = function () {
    ia(); return once('vbench', function () {
      var o = IA.cnv(26, 14), g = o.g; R(g, 2, 5, 22, 3, 0x7a5232); R(g, 2, 2, 22, 2, 0x8a6240); R(g, 4, 8, 2, 5, 0x3a3440); R(g, 20, 8, 2, 5, 0x3a3440);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 13, ay: 13 };
    });
  };
  VA.trough = function () {                            // the horse trough on the lower terrace, full of rain
    ia(); return once('vtrough', function () {
      function solid(a, b, z) { if (z < 0 || a < 0 || a > 1.4 || b < 0 || b > 0.6) return 0; if (z < 2) return 1; var inner = a > 0.1 && a < 1.3 && b > 0.1 && b < 0.5; if (inner) return z < 7 ? 2 : 0; return z < 9 ? 1 : 0; }
      function color(a, b, z, face, m, top) { var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z); return m === 2 ? (h2(hx, hy) < 0.15 ? 0xa8c0e0 : 0x5a7aa8) : sh(RAMP.stone, top ? 'T' : face, 0, hx, hy); }
      return IA.vox({ a0: -0.02, a1: 1.42, b0: -0.02, b1: 0.62, zmax: 10, solid: solid, color: color, outline: OUT });
    });
  };
  // creatures: Spout Sparrows, Staff Snails, Bell Moths
  VA.sparrow = function () {
    ia(); return once('vsparrow', function () {
      return { frames: { sit: [0, 1].map(function (f) { var o = IA.cnv(12, 10), g = o.g; disc(g, 6, 6, 3, 2, 0x8a6a4a); disc(g, f ? 8 : 9, 3, 2, 2, 0x9a7a5a); P(g, f ? 9 : 10, 2, 0x1a1a20); P(g, f ? 10 : 11, 3, 0xd8a040); R(g, 2, 6, 2, 2, 0x6a4a3a); R(g, 5, 8, 1, 2, 0xd87a60); IA.outlinePx(o, OUT); return { c: o.c, ax: 6, ay: 9 }; }) } };
    });
  };
  VA.snail = function () {
    ia(); return once('vsnail', function () {
      return { frames: { crawl: [0, 1].map(function (f) { var o = IA.cnv(40, 14), g = o.g, i;
        for (i = 0; i < 5; i++) R(g, 0, 3 + i * 2, 28, 1, 0xc8d0e0);                                   // the stave it leaves behind
        R(g, 6, 4, 2, 2, 0x2a2234); R(g, 14, 6, 2, 2, 0x2a2234); R(g, 21, 3, 2, 2, 0x2a2234); R(g, 8, 4, 1, 5, 0x2a2234);   // and some notes
        disc(g, 33, 7, 4, 4, 0xa86a3a); disc(g, 33, 7, 2, 2, 0xd89a5a); R(g, 28 + f, 10, 10, 2, 0xc8b89a); R(g, 37 + f, 7, 1, 3, 0xc8b89a);
        return { c: o.c, ax: 34, ay: 12 }; }) } };
    });
  };
  VA.moth = function () {
    ia(); return once('vmoth', function () {
      return { frames: { fly: [0, 1].map(function (f) { var o = IA.cnv(10, 8), g = o.g; R(g, 4, 2, 2, 4, 0x8a7a6a); if (f) { R(g, 0, 1, 4, 3, 0xe8d8b8); R(g, 6, 1, 4, 3, 0xe8d8b8); } else { R(g, 1, 3, 3, 2, 0xe8d8b8); R(g, 6, 3, 3, 2, 0xe8d8b8); } IA.outlinePx(o, OUT); return { c: o.c, ax: 5, ay: 4 }; }) } };
    });
  };

  // ================================================================== v35: the Crown
  // the palace: a long front with a central block (the great doors, and the balcony above them), two side wings with tall windows,
  //   two corner towers with gold-ribbed domes, purple slate roofs and gold trim. The front faces +b. .doors / .balcony / .wingL / .wingR / .study
  VA.palace = function () {
    ia(); return once('palace', function () {
      var A1 = 11, B1 = 4.4, WALL = 64, CW = 2.4, CA0 = A1 / 2 - CW / 2, CA1 = A1 / 2 + CW / 2, CWALL = 84, TW = 1.5, TH = 96, FRONT = B1 - 0.1;
      function tower(a) { return a < TW || a > A1 - TW; }
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        // the balcony: a stone slab on the central block at z 50, with a gold rail, sticking out in front
        if (b > FRONT && b <= B1 && a > CA0 + 0.3 && a < CA1 - 0.3) { if (z >= 48 && z < 51) return 2; if (z >= 51 && z < 58 && (b > B1 - 0.08 || a < CA0 + 0.38 || a > CA1 - 0.38) && (Math.floor(a * 8) % 2 === 0 || z >= 56)) return 6; return 0; }
        if (b > FRONT) return 0;
        if (tower(a)) {
          var tc = a < TW ? TW / 2 : A1 - TW / 2, d = Math.hypot(a - tc, b - (FRONT - TW / 2)) / (TW / 2);
          if (d > 1) return 0;
          if (z < TH) { if (d > 0.82 && z > 30 && z < 80 && (z % 26) < 14 && Math.abs(b - (FRONT - TW / 2)) > TW * 0.3) return 4; return z === TH - 2 || z === 28 ? 2 : 1; }
          var dz = TH + 26 * Math.sqrt(Math.max(0, 1 - d * d)); if (z < dz) return (Math.floor(Math.atan2(b - (FRONT - TW / 2), a - tc) * 4) % 2 === 0 && d > 0.3) ? 6 : 3;
          if (d < 0.12 && z < TH + 36) return 6;
          return 0;
        }
        var central = a >= CA0 && a <= CA1, top = central ? CWALL : WALL, fr = b > FRONT - 0.08;
        if (z < top) {
          if (fr && central && Math.abs(a - A1 / 2) < 0.7 && z < 40 && z < 26 + 14 * Math.sqrt(Math.max(0, 1 - Math.pow((a - A1 / 2) / 0.7, 2)))) return 8;    // the great doors
          if (fr && central && Math.abs(a - A1 / 2) < 0.5 && z > 52 && z < 76) return z > 72 ? 6 : 4;                                                         // the balcony doors
          if (fr && !central && z > 14 && z < 54 && (Math.abs((a * 1.25) % 1 - 0.5) < 0.18) && (z < 30 || z > 34)) return 4;                                  // tall windows
          if ((z === top - 3 || z === 10) && fr) return 6;
          return 1;
        }
        if (central) { var pz = CWALL + 18 * (1 - Math.abs(a - A1 / 2) / (CW / 2)); if (z < pz && b > FRONT - 0.5) return z >= pz - 2 ? 6 : 5; if (b <= FRONT - 0.5 && z < CWALL + 14 - (FRONT - 0.5 - b) * 6) return 3; return 0; }
        var rz = WALL + 18 - Math.abs(b - FRONT / 2) * 7; if (z < rz) return 3;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.plum, top ? 'T' : face, (z % 4 === 0 ? -0.3 : 0.15), hx, hy);
        if (m === 4) return face === 'R' ? WIN[2] : WIN[(hx + hy) & 1 ? 1 : 2];
        if (m === 5) return sh(RAMP.pale, face, 0.3, hx, hy);
        if (m === 6) return sh(RAMP.gold, top ? 'T' : face, 0.2, hx, hy);
        if (m === 8) return Math.abs(a - A1 / 2) < 0.04 ? 0x1a0e08 : (z % 7 === 3 ? 0xc89a34 : 0x5a2a3a);
        if (m === 2) return sh(RAMP.pale, top ? 'T' : face, 0, hx, hy);
        var block = (z % 7 === 0) || (((a + b) * 3 + Math.floor(z / 7) * 0.5) % 1 < 0.06);
        return sh(RAMP.pale, top ? 'T' : face, 0.15 + (block ? -0.35 : 0) + (z < 5 ? -0.5 : 0) + (h2(hx, hy) - 0.5) * 0.15, hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: TH + 40, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.doors = { a: A1 / 2, b: B1 }; o.balcony = { a: A1 / 2, b: B1 - 0.05, z: 51 }; o.wingL = { a: 2.4, b: B1 }; o.wingR = { a: A1 - 2.4, b: B1 }; o.study = { a: A1 - TW / 2, b: FRONT, z: 60 };
      return o;
    });
  };
  // the water gate: an arched stone gateway standing in the moat by the island bank, a purple awning and two lanterns; the royal
  //   gondola rests under it. Spans along a (W tiles), anchored at its back-left foot.
  VA.waterGate = function () {
    ia(); return once('watergate', function () {
      var W = 2.2, D = 0.5, H = 56, SP = 26, CR = 44;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > W || b < 0 || b > D) return 0;
        var pier = a < 0.35 || a > W - 0.35;
        if (pier) { if (z < H) return z >= H - 3 ? 2 : 1; if (Math.abs(a - (a < 0.35 ? 0.17 : W - 0.17)) < 0.06 && Math.abs(b - D / 2) < 0.06 && z < H + 10) return z > H + 6 ? 4 : 7; return 0; }
        var k = (a - W / 2) / (W / 2 - 0.35), az = SP + (CR - SP) * Math.sqrt(Math.max(0, 1 - k * k));
        if (z >= az && z < H) return z < az + 2 ? 2 : (b > D - 0.06 && Math.abs(a - W / 2) < 0.2 && z > CR + 2 && z < H - 2) ? 6 : 1;
        if (z >= H && z < H + 4 && Math.floor(a * 5) % 2 === 0) return 1;
        if (z >= az - 6 && z < az && b > D - 0.1 && Math.abs(a - W / 2) < W / 2 - 0.4) return (Math.floor(a * 6) % 2) ? 5 : 6;     // the awning's scalloped edge
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return sh(RAMP.pale, top ? 'T' : face, 0.1, hx, hy);
        if (m === 4) return 0xffd890;
        if (m === 5) return 0x5a2a7a;
        if (m === 6) return RAMP.gold[3];
        if (m === 7) return 0x2a2a34;
        return sh(RAMP.stone, top ? 'T' : face, (z % 6 === 0 ? -0.35 : 0) + (z < 6 ? -0.3 : 0), hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: W + 0.05, b0: -0.05, b1: D + 0.05, zmax: H + 12, solid: solid, color: color, outline: OUT });
      o.W = W; o.D = D; return o;
    });
  };
  // the bandstand: an eight-sided stone platform, slim gold posts, a purple domed roof with a gold flag
  VA.bandstand = function () {
    ia(); return once('bandstand', function () {
      var C = 1.2;
      function oct(a, b) { var u = Math.abs(a - C), v = Math.abs(b - C); return Math.max(u, v, (u + v) * 0.72); }
      function solid(a, b, z) {
        if (z < 0) return 0; var d = oct(a, b);
        if (d < 1.15 && z < 8) return z >= 6 ? 2 : 1;
        if (d > 0.98 && d < 1.12 && z >= 8 && z < 40) { var ang = Math.atan2(b - C, a - C) / (Math.PI / 4); if (Math.abs(ang - Math.round(ang)) < 0.08) return 6; if (z >= 8 && z < 12 && ((Math.floor(z) + Math.floor(ang * 6)) % 2)) return 6; return 0; }
        if (z >= 40 && z < 44 && d < 1.2) return 6;
        var rz = 44 + 18 * Math.sqrt(Math.max(0, 1 - (d / 1.2) * (d / 1.2))); if (z >= 44 && z < rz) return 3;
        if (d < 0.05 && z < 72) return 6;
        if (z >= 66 && z < 71 && a - C > 0.02 && a - C < 0.35 && Math.abs(b - C) < 0.04) return 5;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.plum, top ? 'T' : face, (Math.floor(Math.atan2(b - C, a - C) * 4) % 2 ? 0.2 : -0.1), hx, hy);
        if (m === 5) return 0x5a2a7a;
        if (m === 6) return sh(RAMP.gold, top ? 'T' : face, 0.1, hx, hy);
        if (m === 2) return top ? ((hx + hy) & 4 ? 0xb8b2c2 : 0xa49eb0) : sh(RAMP.pale, face, 0, hx, hy);
        return sh(RAMP.stone, top ? 'T' : face, 0, hx, hy);
      }
      var o = IA.vox({ a0: 0, a1: 2 * C, b0: 0, b1: 2 * C, zmax: 74, solid: solid, color: color, outline: OUT });
      o.C = C; return o;
    });
  };
  // topiary on a square stone tub: 'duck' (the soggy duck in a crown, after the Duchess's figurehead), 'cone', 'ball'
  VA.topiary = function (kind) {
    ia(); return once('topiary' + kind, function () {
      var C = 0.45;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > 0.9 || b < 0 || b > 0.9) return 0;
        if (z < 6) return Math.max(Math.abs(a - C), Math.abs(b - C)) < 0.32 ? 1 : 0;
        var u = a - C, v = b - C;
        if (kind === 'cone') return Math.hypot(u, v) < 0.38 * (1 - (z - 6) / 40) ? 2 : 0;
        if (kind === 'ball') { if (Math.hypot(u, v) < 0.05 && z < 14) return 4; var dz = z - 24; return Math.hypot(u, v, dz / 24 * 0.36) < 0.36 ? 2 : 0; }
        // the duck: a round body, a neck and head, a flat bill, a gold crown on top
        var body = Math.hypot(u * 1.1, v, (z - 16) / 24 * 0.4) < 0.4, head = Math.hypot(u + 0.12, v + 0.12, (z - 34) / 22 * 0.2) < 0.2;
        if (body || head) return 2;
        if (z > 31 && z < 35 && u + 0.12 + 0.18 > 0 && Math.hypot(u + 0.32, v + 0.32) < 0.12) return 5;
        if (z >= 41 && z < 46 && Math.hypot(u + 0.12, v + 0.12) < 0.13 && (z < 43 || Math.floor((u + v) * 30) % 2 === 0)) return 6;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) return sh(RAMP.stone, top ? 'T' : face, 0.2, hx, hy);
        if (m === 4) return 0x5a3a22;
        if (m === 5) return 0xc8a040;
        if (m === 6) return RAMP.gold[3];
        return sh(RAMP.moss, top ? 'T' : face, (h2(hx, hy) - 0.5) * 0.5 + 0.15, hx, hy);
      }
      return IA.vox({ a0: -0.02, a1: 0.92, b0: -0.02, b1: 0.92, zmax: 48, solid: solid, color: color, outline: OUT });
    });
  };
  // the royal fountain: three tiers, gold trim, and never once switched on (a little rain collects in the top bowl)
  VA.tierFountain = function () {
    ia(); return once('tierfountain', function () {
      var C = 1.1;
      function solid(a, b, z) {
        if (z < 0) return 0; var d = Math.hypot(a - C, b - C);
        if (d < 1.05 && d > 0.88 && z < 9) return z >= 7 ? 6 : 1;
        if (d <= 0.88 && z < 3) return 2;
        if (d < 0.14 && z < 40) return 1;
        if (d < 0.55 && z >= 18 && z < 21) return d > 0.47 && z === 20 ? 6 : 1;
        if (d < 0.32 && z >= 32 && z < 35) return 1;
        if (d < 0.08 && z >= 40 && z < 46) return 6;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return h2(hx, hy) < 0.25 ? 0x8aa4c8 : 0x9a94a6;                 // a dry basin with a few rain puddles
        if (m === 6) return RAMP.gold[3];
        return sh(RAMP.pale, top ? 'T' : face, (z % 4 === 0 ? -0.25 : 0.1), hx, hy);
      }
      var o = IA.vox({ a0: 0, a1: 2 * C, b0: 0, b1: 2 * C, zmax: 48, solid: solid, color: color, outline: OUT });
      o.C = C; return o;
    });
  };
  // the hedge maze: low clipped hedges on a small grid (cells of 0.5 tile), a gap at the front, a bench in the middle
  VA.MAZE = ['############', '#....#.....#', '#.##.#.###.#', '#.#..#...#.#', '#.#.####.#.#', '#.#..CC..#.#', '#.##.CC.##.#', '#....##....#', '####....####', '#....#.....#', '######.#####'];
  VA.maze = function () {
    ia(); return once('maze', function () {
      var M = VA.MAZE, N = M.length, Wd = M[0].length, S = 0.5;
      function cell(a, b) { var i = Math.floor(b / S), j = Math.floor(a / S); if (i < 0 || j < 0 || i >= N || j >= Wd) return '.'; return M[i][j]; }
      function solid(a, b, z) {
        if (z < 0 || a < 0 || b < 0 || a > Wd * S || b > N * S) return 0;
        var c = cell(a, b);
        if (c === '#') return z < 13 ? 1 : 0;
        if (c === 'C') { var u = (a / S) % 1, v = (b / S) % 1; if (z < 1) return 3; if (Math.floor(b / S) === 5 && v > 0.3 && v < 0.7 && z >= 4 && z < 6) return 4; if (Math.floor(b / S) === 5 && v > 0.3 && v < 0.4 && z < 4 && (u < 0.1 || u > 0.9)) return 4; if (Math.floor(b / S) === 6 && Math.floor(a / S) === 6 && u < 0.6 && v < 0.5 && z >= 6 && z < 7) return 5; return 0; }
        return z < 1 ? 3 : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return (hx + hy) & 2 ? 0x9a94a6 : 0x8a8498;
        if (m === 4) return 0x7a5232;
        if (m === 5) return 0xf0e8d8;
        return sh(RAMP.moss, top ? 'T' : face, (h2(hx, hy) - 0.5) * 0.4 + 0.1, hx, hy);
      }
      var o = IA.vox({ a0: -0.02, a1: Wd * S + 0.02, b0: -0.02, b1: N * S + 0.02, zmax: 16, solid: solid, color: color, outline: OUT });
      o.W = Wd * S; o.N = N * S; o.centre = { a: 6 * S, b: 6 * S }; return o;
    });
  };
  // the rain garden: big leaves catching water, each holding a little silver pool
  VA.rainLeaves = function (seed) {
    ia(); return once('rainleaves' + seed, function () {
      var o = IA.cnv(40, 30), g = o.g, r = IA.rng(seed + 40), i;
      for (i = 0; i < 6; i++) { var x = 6 + r() * 28, y = 8 + r() * 16, w = 6 + r() * 5; disc(g, x, y, w, w * 0.55, [0x3a5a36, 0x4e7044, 0x5e8a4e][i % 3]); IA.line(g, x - w + 2, y, x + w - 2, y, 0x2a4a2a); if (r() < 0.7) disc(g, x + 1, y - 1, 2, 1, 0xc8d8f0); }
      R(g, 18, 24, 2, 5, 0x3a5a36);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 28 };
    });
  };
  // the Duchess's own raincloud (it follows her; they have an understanding). 3 frames of rain under it.
  VA.dcloud = function (f) {
    ia(); return once('dcloud' + f, function () {
      var o = IA.cnv(56, 50), g = o.g, r = IA.rng(70 + f * 13), i;
      for (i = 0; i < 14; i++) { var x = 8 + r() * 40, y = 22 + ((r() * 26 + f * 9) % 26); R(g, x, y, 1, 3, 0xa8c0e0); }
      disc(g, 28, 14, 20, 8, 0x8a8aa8); disc(g, 18, 12, 10, 7, 0x9a9ab8); disc(g, 36, 10, 11, 8, 0xa8a8c4); disc(g, 28, 8, 9, 6, 0xb8b8d0); R(g, 10, 18, 36, 3, 0x7a7a98);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 28, ay: 48 };
    });
  };
  VA.teacup = function (f) {                           // a still-warm teacup on a saucer, steaming (2 frames)
    ia(); return once('teacup' + f, function () {
      var o = IA.cnv(14, 16), g = o.g; R(g, 1, 13, 12, 2, 0xf0e8f0); R(g, 3, 9, 7, 4, 0xf4f0f8); R(g, 10, 10, 2, 2, 0xf4f0f8); R(g, 3, 9, 7, 1, RAMP.gold[3]); R(g, 4, 8, 5, 1, 0x7a4a2a);
      g.globalAlpha = 0.6; R(g, 5 + f, 2, 1, 4, 0xffffff); R(g, 7 - f, 0, 1, 4, 0xffffff); g.globalAlpha = 1;
      return { c: o.c, ax: 7, ay: 15 };
    });
  };
  VA.footprints = function () {                        // wet footprints up the palace steps
    ia(); return once('footprints', function () {
      var o = IA.cnv(40, 24), g = o.g, i; g.globalAlpha = 0.55;
      for (i = 0; i < 5; i++) { R(g, 4 + i * 7, 18 - i * 3 + (i % 2) * 3, 3, 2, 0x3a4a6a); R(g, 5 + i * 7, 17 - i * 3 + (i % 2) * 3, 2, 1, 0x3a4a6a); }
      g.globalAlpha = 1; return { c: o.c, ax: 4, ay: 20 };
    });
  };
  // creatures: Royal Koi (swim), Drizzle Peacocks (walk, fan), Moat Newts (sit; the existing newt, at attention)
  VA.koi = function () {
    ia(); return once('vkoi', function () {
      return { frames: { swim: [0, 1].map(function (f) {
        var o = IA.cnv(20, 10), g = o.g; disc(g, 10, 5, 6, 2, 0xf0b040); R(g, 8, 4, 3, 2, 0x7a3a9a); R(g, 12, 5, 2, 1, 0x7a3a9a); R(g, 2 + f, 3, 3, 5, 0xe8a030); P(g, 14, 4, 0x2a1a10);
        return { c: o.c, ax: 10, ay: 5 };
      }) } };
    });
  };
  VA.peacock = function () {
    ia(); return once('vpeacock', function () {
      function fr(fan, f) {
        var o = IA.cnv(36, 34), g = o.g, i;
        if (fan) { for (i = 0; i < 9; i++) { var ang = Math.PI * (0.12 + i * 0.095); IA.line(g, 16, 24, 16 + Math.cos(ang) * 15, 24 - Math.sin(ang) * 15, 0x5a8ac8); disc(g, 16 + Math.cos(ang) * 14, 24 - Math.sin(ang) * 14, 2, 2, 0xa8c8f0); P(g, Math.round(16 + Math.cos(ang) * 14), Math.round(24 - Math.sin(ang) * 14), 0xffffff); } }
        else { R(g, 2, 24, 13, 2, 0x4a7aa8); for (i = 0; i < 4; i++) P(g, 3 + i * 3, 23, 0xa8c8f0); }
        disc(g, 18, 25, 5, 4, 0x2a5a9a); R(g, 21, 15, 2, 10, 0x2a6aaa); disc(g, 23, 14, 2, 2, 0x2a6aaa); P(g, 24, 13, 0x1a1a1a); P(g, 26, 14, 0xc8a040); P(g, 22, 11, 0x5a8ac8); P(g, 23, 10, 0x5a8ac8);
        R(g, 17, 29, 1, 4, 0x8a7a5a); R(g, 20, 29 - (f ? 1 : 0), 1, 4, 0x8a7a5a);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 18, ay: 33 };
      }
      return { frames: { walk: [fr(false, 0), fr(false, 1)], fan: [fr(true, 0), fr(true, 1)] } };
    });
  };

  // ================================================================== v36: the Sunken Ward
  // the old sea wall with the round stone door (the mechanism gate): wall along a (W tiles), the door at its middle, half under the
  //   water line, with a keyhole the shape of the blue stone. .door {a, b} at the wall's front face.
  VA.seaWall = function (W) {
    ia(); return once('seawall' + W, function () {
      var D = 0.9, H = 70, C = W / 2, DR = 1.05;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > W || b < 0 || b > D) return 0;
        var top = H + (Math.floor(a * 2) % 2 === 0 ? 6 : 0);
        if (z >= top) return 0;
        if (b > D - 0.12) { var dx = a - C, dz = (z - 18) / 32; if (Math.hypot(dx / DR, dz) < 1) { if (Math.hypot(dx / DR, dz) > 0.86) return 2; if (Math.hypot(dx * 3, z - 26) < 3 || (Math.abs(dx) < 0.05 && z > 18 && z < 26)) return 4; return 3; } }
        if (z < 10 && b > D - 0.2) return 5;
        return 1;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return sh(RAMP.gold, face, -0.2, hx, hy);
        if (m === 3) return sh(RAMP.stone, face, ((Math.floor(Math.atan2(z - 18, a - C) * 3) % 2) ? -0.2 : 0.15), hx, hy);
        if (m === 4) return 0x3a7ae0;
        if (m === 5) return sh(RAMP.moss, face, (h2(hx, hy) - 0.5) * 0.6, hx, hy);
        var block = (z % 8 === 0) || ((a * 2 + Math.floor(z / 8) * 0.5) % 1 < 0.06);
        return sh(RAMP.stone, top ? 'T' : face, (block ? -0.4 : 0.05) + (h2(hx, hy) - 0.5) * 0.25 + (z < 12 ? -0.3 : 0), hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: W + 0.05, b0: -0.05, b1: D + 0.05, zmax: H + 8, solid: solid, color: color, outline: OUT });
      o.W = W; o.D = D; o.door = { a: C, b: D }; return o;
    });
  };
  // the open round door (drawn over the wall's door when the gate opens): a dark round opening with warm light inside
  VA.roundDoorOpen = function () {
    ia(); return once('rounddooropen', function () {
      var o = IA.cnv(40, 40), g = o.g; disc(g, 20, 20, 17, 17, 0x1a1420); disc(g, 20, 24, 12, 10, 0x6a4a2a); g.globalAlpha = 0.5; disc(g, 20, 26, 10, 8, 0xffd080); g.globalAlpha = 1;
      return { c: o.c, ax: 20, ay: 36 };
    });
  };
  // the Bell Dome: a small round building with a green copper dome and a bell on top, standing on its islet
  VA.bellDome = function () {
    ia(); return once('belldome', function () {
      var C = 1.2, R0 = 1.1;
      function solid(a, b, z) {
        if (z < 0) return 0; var d = Math.hypot(a - C, b - C) / R0;
        if (d > 1) return 0;
        if (z < 40) { if (d > 0.84 && z > 6 && z < 30 && b > C + 0.2 && Math.abs(a - C) < 0.3) return z > 26 ? 2 : 6; if (d > 0.84 && z > 14 && z < 26 && Math.abs(a - b) < 0.2 && a > C) return 4; return z === 39 || z === 38 ? 2 : 1; }
        var dz = 40 + 28 * Math.sqrt(Math.max(0, 1 - d * d)); if (z < dz) return 3;
        if (d < 0.1 && z < 76) return 2; if (d < 0.14 && z >= 76 && z < 82) return 5;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 3) return sh(RAMP.moss, top ? 'T' : face, ((Math.floor(Math.atan2(b - C, a - C) * 4) % 2) ? 0.35 : 0.05), hx, hy) & 0xffffff;
        if (m === 2) return sh(RAMP.gold, face, 0.1, hx, hy);
        if (m === 4) return WIN[2];
        if (m === 5) return RAMP.gold[3];
        if (m === 6) return 0x4a2a1a;
        return sh(RAMP.pale, top ? 'T' : face, (z % 6 === 0 ? -0.3 : 0.1) + (z < 8 ? -0.4 : 0), hx, hy);
      }
      var o = IA.vox({ a0: 0, a1: 2 * C, b0: 0, b1: 2 * C, zmax: 84, solid: solid, color: color, outline: OUT });
      o.C = C; o.door = { a: C, b: C + R0 }; return o;
    });
  };
  // Hob's level gauge: a tall post standing in the water, painted in marks, with one line "HERE. ALWAYS."
  VA.gauge = function () {
    ia(); return once('gauge', function () {
      var o = IA.cnv(16, 46), g = o.g, i;
      R(g, 6, 4, 5, 40, 0xe8e0d0); for (i = 6; i < 42; i += 4) R(g, 6, i, i % 12 === 2 ? 5 : 3, 1, 0x2a2a3a);
      R(g, 4, 30, 9, 2, 0xc83a3a); R(g, 5, 0, 7, 5, 0xc89a34); R(g, 7, 42, 3, 4, 0x5a5a6a);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 8, ay: 44 };
    });
  };
  // the rain ferry: a little blunt-bowed boat with a striped canopy, a funnel that only lets out rain, and a bell
  VA.rainFerry = function () {
    ia(); return once('rainferry', function () {
      var L0 = 3.0, W0 = 1.2;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > L0 || b < 0 || b > W0) return 0;
        var u = a / L0, half = W0 / 2 * (u > 0.82 ? 1 - (u - 0.82) * 2.4 : 1), v = Math.abs(b - W0 / 2);
        if (v > half) return 0;
        if (z < 10) return v > half - 0.08 || z < 2 || z === 9 ? 1 : (z === 8 ? 2 : 0);
        if (z >= 10 && z < 14 && v > half - 0.08 && (Math.floor(a * 6) % 2 === 0)) return 2;
        if (u > 0.2 && u < 0.62) { if ((Math.abs(a - L0 * 0.2) < 0.05 || Math.abs(a - L0 * 0.62) < 0.05) && v > half - 0.12 && z < 34) return 2; if (z >= 34 && z < 37 && v < half + 0.02) return (Math.floor(b * 8) % 2) ? 3 : 4; }
        if (Math.hypot(a - L0 * 0.75, b - W0 / 2) < 0.12 && z < 32) return z > 28 ? 2 : 5;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return sh(RAMP.gold, face, 0, hx, hy);
        if (m === 3) return 0x5a2a7a;
        if (m === 4) return 0xe8e0d0;
        if (m === 5) return 0x2a2a34;
        if (top) return (hx + hy) & 2 ? 0x8a6a42 : 0x7a5a36;
        return sh(RAMP.plum, face, z < 3 ? -0.5 : 0.1, hx, hy);
      }
      var o = IA.vox({ a0: -0.05, a1: L0 + 0.05, b0: -0.05, b1: W0 + 0.05, zmax: 40, solid: solid, color: color, outline: OUT });
      o.L = L0; o.W = W0; return o;
    });
  };
  // the statue in the Sunken Ward: a friendly stone face in the clear water. frames: calm, wink, smile, surprised
  // (v39.1: renamed from VA.statue, which it overwrote, breaking the Canal's statue under the Heron Bridge)
  VA.sunkStatue = function () {
    ia(); return once('vstatue-sunken', function () {
      function fr(k) {
        var o = IA.cnv(30, 34), g = o.g;
        disc(g, 15, 16, 11, 13, 0x8a94a4); disc(g, 15, 14, 9, 10, 0x9aa4b4); R(g, 6, 4, 18, 4, 0x7a8494); R(g, 9, 1, 12, 4, 0x7a8494);
        if (k === 1) { R(g, 9, 13, 4, 1, 0x2a3040); } else R(g, 10, 12, 2, 2 + (k === 3 ? 1 : 0), 0x2a3040);
        R(g, 18, 12, 2, 2 + (k === 3 ? 1 : 0), 0x2a3040);
        if (k === 0) R(g, 12, 20, 6, 1, 0x4a5464);
        if (k === 1 || k === 2) { R(g, 11, 20, 8, 1, 0x4a5464); P(g, 10, 19, 0x4a5464); P(g, 19, 19, 0x4a5464); }
        if (k === 3) disc(g, 15, 21, 2, 2, 0x2a3040);
        R(g, 14, 15, 2, 4, 0x7a8494); R(g, 3, 28, 24, 6, 0x6a7484);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 15, ay: 33 };
      }
      return { frames: { face: [fr(0), fr(1), fr(2), fr(3)] } };
    });
  };
  VA.bubbles = function (f) {
    ia(); return once('vbubbles' + f, function () {
      var o = IA.cnv(20, 24), g = o.g, r = IA.rng(90 + f), i;
      for (i = 0; i < 6; i++) { var x = 4 + r() * 12, y = ((r() * 20 + f * 6) % 20) + 2, s2 = 1 + (r() < 0.4 ? 1 : 0); g.globalAlpha = 0.8; disc(g, x, y, s2 + 1, s2 + 1, 0xd8eef8); g.globalAlpha = 1; P(g, Math.round(x - 1), Math.round(y - 1), 0xffffff); }
      return { c: o.c, ax: 10, ay: 22 };
    });
  };
  // creatures: Lamp Eels (swim, glowing), Puddle Crabs (scuttle)
  VA.eel = function () {
    ia(); return once('veel', function () {
      return { frames: { swim: [0, 1].map(function (f) {
        var o = IA.cnv(28, 12), g = o.g, i; g.globalAlpha = 0.35; disc(g, 14, 6, 13, 5, 0xffe090); g.globalAlpha = 1;
        for (i = 0; i < 20; i++) R(g, 4 + i, 5 + Math.round(Math.sin(i * 0.6 + f * 1.6) * 1.5), 2, 2, i > 15 ? 0x6a8ac0 : 0x3a5a8a);
        P(g, 24, 5, 0xffe090); P(g, 23, 4, 0xffffff);
        return { c: o.c, ax: 14, ay: 6 };
      }) } };
    });
  };
  VA.crab = function () {
    ia(); return once('vcrab', function () {
      return { frames: { walk: [0, 1].map(function (f) {
        var o = IA.cnv(12, 9), g = o.g; disc(g, 6, 5, 4, 2, 0xd86a4a); R(g, 1 + f, 6, 1, 2, 0xb84a3a); R(g, 10 - f, 6, 1, 2, 0xb84a3a); R(g, 0, 3, 2, 2, 0xd86a4a); R(g, 10, 3, 2, 2, 0xd86a4a); P(g, 5, 2, 0x1a1a1a); P(g, 7, 2, 0x1a1a1a);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 6, ay: 8 };
      }) } };
    });
  };
})();
