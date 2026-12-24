/* Griffinwood Village - js/north-art.js  (v37)  Art for the Road North (js/mossback.js and the maps to come)
 * Plain browser script; attaches GW.NorthArt. Needs js/island-art.js (GW.IslandArt). Painted at half resolution, shown at scale 2.
 * Every function returns { c, ax, ay } (vox pieces add data such as .door) or { frames: { name: [{ c, ax, ay }] } }.
 * The look: pine green, larch gold, granite grey, warm log brown, lake blue, and snow on the peaks. Everything is original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var NA = (GW.NorthArt = GW.NorthArt || {});
  var IA = null;
  function ia() { if (!IA) IA = GW.IslandArt; return IA; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function P(g, x, y, c) { IA.P(g, Math.round(x), Math.round(y), c); }
  function R(g, x, y, w, h, c) { IA.R(g, Math.round(x), Math.round(y), Math.round(w), Math.round(h), c); }
  function h2(a, b) { return IA.h2(a, b); }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  function disc(g, cx, cy, rx, ry, c) { for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); R(g, cx - w, cy + y, w * 2 + 1, 1, c); } }
  var OUT = 0x1a1a1e;
  var CACHE = {};
  function once(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  (GW.artForget = GW.artForget || []).push(function () { CACHE = {}; });     // v52: let go of the copies when far-off maps are put away
  var RAMP = NA.RAMP = {
    pine: [0x14281e, 0x1e3a28, 0x2a4e32, 0x3a663e, 0x52824e],
    larch: [0x4a3a14, 0x6e5620, 0x96782c, 0xbc9a3a, 0xdcbc5a],
    granite: [0x3a3a42, 0x52525c, 0x6c6c78, 0x8a8a96, 0xaaaab4],
    log: [0x3a2414, 0x54341c, 0x6e4828, 0x8a6036, 0xa87c4a],
    moss: [0x2a3a1e, 0x3a5228, 0x4e6a32, 0x66843e, 0x84a050],
    lake: [0x1a3448, 0x22465e, 0x2e5a74, 0x3e708a, 0x5a8ca4],
    snow: [0x8a96aa, 0xa8b4c6, 0xc4ceda, 0xdce4ee, 0xf2f6fa],
    roof: [0x2a2228, 0x3a3036, 0x4c4046, 0x605258, 0x786a70]
  };
  var WIN = [0xd88a30, 0xf0b850, 0xffd890];

  // a pine: stacked tiers on a short trunk. size 0..2, seed for shape; season 'winter' dusts the tiers with snow, 'larch'
  //   makes a larch (gold in autumn)
  NA.pine = function (seed, size, kind) {
    ia(); return once('pine' + (seed % 6) + '_' + size + '_' + (kind || ''), function () {
      var H = 40 + size * 14 + (seed % 3) * 4, Rb = 0.42 + size * 0.1, tiers = 3 + size, larch = kind === 'larch' || kind === 'larchgold', snow = kind === 'snow';
      var ramp = kind === 'larchgold' ? RAMP.larch : larch ? RAMP.moss : RAMP.pine;
      function solid(a, b, z) {
        var u = a - 0.6, v = b - 0.6, d = Math.hypot(u, v);
        if (z < 0) return 0;
        if (z < 8) return d < 0.07 ? 2 : 0;
        if (z > H) return 0;
        var k = (z - 8) / (H - 8), tier = k * tiers, f = tier % 1, r = Rb * (1 - k * 0.85) * (0.55 + 0.45 * (1 - f));
        return d < r ? (snow && f < 0.22 && h2(Math.floor(a * 20), Math.floor(b * 20)) < 0.7 ? 3 : 1) : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 2) return sh(RAMP.log, face, 0, hx, hy);
        if (m === 3) return sh(RAMP.snow, top ? 'T' : face, 0.2, hx, hy);
        return sh(ramp, top ? 'T' : face, (h2(hx, hy) - 0.5) * 0.6 + ((z % 7) < 2 ? -0.25 : 0.1), hx, hy);
      }
      return IA.vox({ a0: 0, a1: 1.2, b0: 0, b1: 1.2, zmax: H + 2, solid: solid, color: color, outline: OUT });
    });
  };
  // a mossy granite boulder (the "mossbacks" the hill is named for)
  NA.boulder = function (seed) {
    ia(); return once('boulder' + (seed % 5), function () {
      var r1 = 0.5 + (seed % 3) * 0.12, hz = 14 + (seed % 4) * 4;
      function solid(a, b, z) { var u = (a - 0.7) / r1, v = (b - 0.7) / (r1 * 0.85), w = z / hz; if (z < 0) return 0; var d = u * u + v * v + w * w * 1.1; return d < 1 ? (z > hz * 0.55 && h2(Math.floor(a * 14), Math.floor(b * 14)) < 0.75 ? 2 : 1) : 0; }
      function color(a, b, z, face, m, top) { var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z); return sh(m === 2 ? RAMP.moss : RAMP.granite, top ? 'T' : face, (h2(hx, hy) - 0.5) * 0.5, hx, hy); }
      return IA.vox({ a0: 0, a1: 1.4, b0: 0, b1: 1.4, zmax: hz + 2, solid: solid, color: color, outline: OUT });
    });
  };
  // the Bramblecoat Lodge: log walls, a stone chimney, a deep porch on posts, a door, lit windows. .door { a, b }
  NA.lodge = function () {
    ia(); return once('lodge', function () {
      var A1 = 4.2, B1 = 3.0, PD = 0.6, WALL = 42, RH = 34, CH = { a: 0.6, b: 1.3 };
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1 + PD) return 0;
        if (b > B1) {                                                     // the porch: floor, posts, its own lean-to roof
          if (z < 3) return 4;
          if ((Math.abs(a - 0.15) < 0.08 || Math.abs(a - A1 - 0 + 0.15) < 0.08 || Math.abs(a - A1 / 2 - 0.9) < 0.08 || Math.abs(a - A1 / 2 + 0.9) < 0.08) && b > B1 + PD - 0.16 && z < 30) return 4;
          if (z >= 30 && z < 34 - (b - B1) * 6) return 3;
          return 0;
        }
        if (Math.abs(a - CH.a) < 0.3 && Math.abs(b - CH.b) < 0.3 && z < WALL + RH + 10) return 5;    // the chimney
        if (z < WALL) {
          var fr = b > B1 - 0.06, sd = a > A1 - 0.06;
          if (fr && Math.abs(a - A1 / 2) < 0.32 && z < 28) return 6;                                 // the door
          if (fr && z > 12 && z < 30 && (Math.abs(a - 0.9) < 0.3 || Math.abs(a - A1 + 0.9) < 0.3)) return 7;
          if (sd && z > 12 && z < 30 && Math.abs(b - B1 / 2) < 0.4) return 7;
          if (fr && z > 34 && z < 40 && Math.abs(a - A1 / 2) < 0.6) return 8;                        // the name board
          return 1;
        }
        var rz = WALL + RH * (1 - Math.abs(b - B1 / 2) / (B1 / 2 + 0.15)); if (z < rz) return 2;
        return 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) { var log = z % 6; return sh(RAMP.log, face, (log === 0 ? -0.6 : log === 5 ? -0.25 : 0.15) + (h2(hx, Math.floor(z / 6)) - 0.5) * 0.3, hx, hy); }
        if (m === 2) return sh(RAMP.roof, top ? 'T' : face, ((Math.floor((a + b) * 6) % 2) ? -0.15 : 0.15), hx, hy);
        if (m === 9) return sh(RAMP.snow, top ? 'T' : face, 0, hx, hy);
        if (m === 3) return sh(RAMP.roof, top ? 'T' : face, 0.25, hx, hy);
        if (m === 4) return sh(RAMP.log, top ? 'T' : face, 0.35, hx, hy);
        if (m === 5) return sh(RAMP.granite, top ? 'T' : face, ((z % 5) === 0 ? -0.4 : 0.1) + (h2(hx, hy) - 0.5) * 0.3, hx, hy);
        if (m === 6) return Math.abs(a - A1 / 2) < 0.03 ? 0x1a1008 : (z === 14 ? 0xc89a34 : 0x5a3018);
        if (m === 7) return (Math.abs((a * 8) % 1 - 0.5) < 0.1 || z === 21) ? 0x3a2414 : WIN[(hx + z) & 1 ? 1 : 2];
        if (m === 8) return z === 37 ? 0xf0e0b0 : 0x6a3a1a;
        return 0xff00ff;
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + PD + 0.05, zmax: WALL + RH + 14, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1 + PD; o.door = { a: A1 / 2, b: B1 + PD }; o.chim = { a: CH.a, b: CH.b, z: WALL + RH + 10 }; return o;
    });
  };
  // Ferris's fishing hut: plank walls, a tin roof, nets drying on the side, a door. .door
  NA.hut = function () {
    ia(); return once('fishhut', function () {
      var A1 = 1.7, B1 = 1.4, WALL = 28, RH = 14;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > B1) return 0;
        if (z < WALL) { if (b > B1 - 0.06 && Math.abs(a - 0.6) < 0.22 && z < 22) return 3; if (a > A1 - 0.06 && z > 10 && z < 22 && Math.abs(b - 0.7) < 0.25) return 4; if (a > A1 - 0.06 && z < 26 && Math.abs(b - 0.25) < 0.2 && (Math.floor(z / 3) + Math.floor(b * 30)) % 2 === 0) return 5; return 1; }
        var rz = WALL + RH * (1 - Math.abs(a - A1 / 2) / (A1 / 2 + 0.1)); return z < rz ? 2 : 0;
      }
      function color(a, b, z, face, m, top) {
        var hx = Math.floor((a - b) * 16), hy = Math.floor((a + b) * 8 - z);
        if (m === 1) return sh(RAMP.log, face, ((Math.floor((a + b) * 10) % 2) ? -0.1 : 0.2) + 0.15, hx, hy);
        if (m === 2) return sh(RAMP.granite, top ? 'T' : face, ((Math.floor(b * 8) % 2) ? -0.1 : 0.2) + 0.3, hx, hy);
        if (m === 3) return z === 11 ? 0xc89a34 : 0x4a2a14;
        if (m === 4) return WIN[1];
        return 0xc8b48a;
      }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: B1 + 0.05, zmax: WALL + RH + 2, solid: solid, color: color, outline: OUT });
      o.A = A1; o.B = B1; o.door = { a: 0.6, b: B1 }; return o;
    });
  };
  NA.woodpile = function () {
    ia(); return once('woodpile', function () {
      var o = IA.cnv(40, 26), g = o.g, i, j;
      for (j = 0; j < 3; j++) for (i = 0; i < 6 - j; i++) { var x = 4 + i * 6 + j * 3, y = 20 - j * 5; disc(g, x, y, 3, 2, 0x8a6036); disc(g, x, y, 1, 1, 0xc8a070); }
      R(g, 30, 14, 2, 10, 0x5a3a1a); R(g, 26, 12, 9, 3, 0x8a8a96);                    // the axe in a stump
      IA.outlinePx(o, OUT); return { c: o.c, ax: 18, ay: 24 };
    });
  };
  NA.rowboat = function () {
    ia(); return once('rowboat', function () {
      var o = IA.cnv(40, 18), g = o.g; disc(g, 20, 10, 17, 5, 0x6e4828); disc(g, 20, 9, 14, 3, 0x8a6036); R(g, 8, 8, 24, 1, 0x3a2414); R(g, 18, 7, 4, 3, 0x5a3a1a); R(g, 6, 4, 1, 8, 0xa87c4a); R(g, 33, 4, 1, 8, 0xa87c4a);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 14 };
    });
  };
  NA.lantern = function () {
    ia(); return once('nlantern', function () {
      var o = IA.cnv(12, 46), g = o.g; R(g, 5, 10, 2, 34, 0x3a2414); R(g, 3, 4, 6, 7, 0x2a2a2a); R(g, 4, 5, 4, 5, 0xffd890); R(g, 2, 3, 8, 1, 0x2a2a2a); R(g, 3, 43, 6, 2, 0x3a2414);
      IA.outlinePx(o, OUT); return { c: o.c, ax: 6, ay: 45 };
    });
  };
  NA.signpost = function (arms) {
    ia(); return once('nsign' + arms, function () {
      var o = IA.cnv(40, 50), g = o.g, i; R(g, 19, 8, 3, 40, 0x5a3a1a);
      for (i = 0; i < arms; i++) { var y = 10 + i * 10, l = i % 2 ? 4 : 18; R(g, l, y, 18, 6, 0xc8a070); R(g, l, y + 5, 18, 1, 0x6e4828); R(g, l + 3, y + 2, 10, 1, 0x5a3a1a); }
      IA.outlinePx(o, OUT); return { c: o.c, ax: 20, ay: 48 };
    });
  };
  NA.stile = function () {                          // v46.2: a real stile across the road: posts and rails along gx, a step on each side (origin: its north corner)
    ia(); return once('nstile', function () {
      var A1 = 1.5;
      function solid(a, b, z) {
        if (z < 0 || a < 0 || a > A1 || b < 0 || b > 0.8) return 0;
        var on = b > 0.34 && b < 0.46;
        if (on && (a < 0.1 || a > A1 - 0.1) && z < 25) return 1;
        if (on && ((z >= 8 && z < 11) || (z >= 16 && z < 19))) return 2;
        if (a > 0.45 && a < 1.05) { if (z >= 9 && z < 11 && b > 0.18 && b < 0.62) return 3; if (z >= 4 && z < 6) return 3; if (z < 4 && (b < 0.1 || b > 0.7) && (a < 0.53 || a > 0.97)) return 1; }
        return 0;
      }
      function color(a, b, z, face, m, top) { return m === 1 ? (top ? 0x8a6036 : face === 'R' ? 0x4a2e18 : 0x5e3e22) : m === 2 ? (top ? 0xa87c4a : face === 'R' ? 0x6e4828 : 0x8a6036) : (top ? 0xb48a56 : 0x6e4828); }
      var o = IA.vox({ a0: -0.05, a1: A1 + 0.05, b0: -0.05, b1: 0.85, zmax: 27, solid: solid, color: color, outline: OUT }); o.A = A1; return o;
    });
  };
  NA.peak = function () {
    ia(); return once('npeak', function () {
      var W = 600, H = 240, o = IA.cnv(W, H), g = o.g, x, y, PX = 340;
      function ridge(x) { return (Math.max(0, 200 - Math.abs(x - PX) * 0.9) + Math.max(0, 120 - Math.abs(x - 130) * 0.85) + Math.max(0, 90 - Math.abs(x - 500) * 0.8) + 8 * Math.sin(x * 0.11) + 30) * Math.min(1, x / 70, (W - x) / 70); }
      function hex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
      function mix(a, b, t) { var r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t, gg = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t, bb = (a & 255) + ((b & 255) - (a & 255)) * t; return (Math.round(r) << 16) | (Math.round(gg) << 8) | Math.round(bb); }
      for (x = 0; x < W; x++) {
        var top = H - ridge(x), lit = ridge(x + 9) > ridge(x - 9);                    // lit on the west-facing slopes
        for (y = Math.max(0, Math.floor(top)); y < H; y++) {
          var depth = y - top, snowline = 34 + 14 * Math.sin(x * 0.07) + 8 * Math.sin(x * 0.23);
          var c = depth < snowline ? (lit ? 0xeef2f8 : 0xbcc6d6) : (lit ? 0x7a7e98 : 0x5c607a);
          if (depth >= snowline && depth < snowline + 3 && (x + y) % 3 === 0) c = 0xc4ceda;               // snow streaks
          if (depth > snowline && ((x * 3 + y * 5) % 41 === 0)) c = lit ? 0xa8acc0 : 0x8a8ea8;
          var haze = Math.min(1, Math.max(0, (y - (H - 90)) / 90)); c = mix(c, 0x46624e, haze * 0.75);          // fading down into the forest haze
          g.fillStyle = hex(c); g.fillRect(x, y, 1, 1);
        }
      }
      for (x = 0; x < W; x += 5) { var th = 14 + ((x * 7) % 11); for (y = 0; y < th; y++) { var hw = Math.round((th - y) * 0.35); g.fillStyle = y % 4 === 0 ? '#22402c' : '#1e3a28'; g.fillRect(x + 2 - hw, H - 6 - y, hw * 2 + 1, 1); } }
      g.fillStyle = '#1e3a28'; g.fillRect(0, H - 6, W, 6);
      return { c: o.c, ax: PX, ay: H, glow: { x: 0, y: -(ridge(PX) - 40) } };
    });
  };
  // the falling star's trail across the sky: a soft gold streak fading to nothing
  NA.trail = function () {
    ia(); return once('ntrail', function () {
      var o = IA.cnv(360, 120), g = o.g, i;
      for (i = 0; i < 340; i++) { var x = 10 + i, y = 6 + i * 0.3 + Math.sin(i * 0.03) * 3, a = Math.min(1, i / 300); g.globalAlpha = 0.15 + 0.6 * a; R(g, x, y, 1, 1 + (a > 0.7 ? 1 : 0), a > 0.9 ? 0xfff4c0 : 0xf0c860); if (i % 23 === 0) { g.globalAlpha = 0.5 * a; P(g, x + 2, y - 3, 0xfff4c0); } }
      g.globalAlpha = 1; return { c: o.c, ax: 0, ay: 0 };
    });
  };
  // creatures and characters
  NA.mossback = function () {                       // the shy lake creature: a mossy back like an island, a kind head; frames up (head up / blink)
    ia(); return once('nmossback', function () {
      function fr(k) {
        var o = IA.cnv(70, 34), g = o.g, i;
        disc(g, 34, 22, 26, 10, 0x4e5a3a); disc(g, 34, 19, 22, 8, 0x66843e); for (i = 0; i < 14; i++) disc(g, 14 + i * 3, 16 + Math.round(Math.sin(i) * 2), 2, 2, i < 4 ? 0xd8f0a0 : 0x84a050);
        disc(g, 60, 22, 7, 5, 0x6a7a5a); R(g, 56, 23, 10, 2, 0x5a6a4a); P(g, 62, 20, k ? 0x5a6a4a : 0x1a1a1e); P(g, 63, 20, k ? 0x5a6a4a : 0x1a1a1e);
        R(g, 6, 28, 58, 2, 0x3e708a);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 34, ay: 30 };
      }
      return { frames: { up: [fr(0), fr(1)] } };
    });
  };
  NA.goat = function () {                           // a hat goat; frames walk (bare) and hat0..3 (helmet, pot, straw hat, sun hat)
    ia(); return once('ngoat', function () {
      function fr(f, hat) {
        var o = IA.cnv(30, 26), g = o.g;
        disc(g, 13, 14, 8, 5, 0xeeeae0); R(g, 6 + f, 18, 2, 6, 0x5a5048); R(g, 18 - f, 18, 2, 6, 0x5a5048); R(g, 10, 18, 2, 6, 0x5a5048); R(g, 15, 18, 2, 6, 0x5a5048);
        disc(g, 23, 9, 4, 3, 0xeeeae0); R(g, 26, 10, 2, 2, 0xd8c8c0); P(g, 24, 8, 0x1a1a1e); R(g, 22, 13, 2, 3, 0xc8c0b0); R(g, 21, 4, 1, 3, 0x8a7a5a); R(g, 24, 4, 1, 3, 0x8a7a5a);
        if (hat === 0) { R(g, 19, 2, 8, 3, 0x5a2a7a); R(g, 22, 0, 2, 2, 0xe0bc54); }
        if (hat === 1) { R(g, 19, 2, 8, 4, 0x6a6a72); R(g, 18, 5, 10, 1, 0x4a4a52); }
        if (hat === 2) { disc(g, 23, 5, 7, 1, 0xdcbc5a); R(g, 21, 2, 5, 3, 0xdcbc5a); R(g, 21, 4, 5, 1, 0xc83a3a); }
        if (hat === 3) { disc(g, 23, 5, 6, 1, 0x8a5ab0); R(g, 21, 2, 5, 3, 0x8a5ab0); }
        IA.outlinePx(o, OUT); return { c: o.c, ax: 14, ay: 24 };
      }
      return { frames: { walk: [fr(0, -1), fr(1, -1)], hat0: [fr(0, 0), fr(1, 0)], hat1: [fr(0, 1), fr(1, 1)], hat2: [fr(0, 2), fr(1, 2)], hat3: [fr(0, 3), fr(1, 3)] } };
    });
  };
  NA.trout = function () {                          // a mirror trout leaping (its scales show the sky)
    ia(); return once('ntrout', function () {
      return { frames: { jump: [0, 1, 2].map(function (k) {
        var o = IA.cnv(20, 14), g = o.g; disc(g, 10, 7, 6, 2, 0xa8c8e8); R(g, 6, 6, 8, 1, 0xf2f6fa); R(g, 3 - k, 5, 3, 5, 0x8aa4c8); P(g, 15, 6, 0x1a1a1e);
        IA.outlinePx(o, OUT); return { c: o.c, ax: 10, ay: 8 };
      }) } };
    });
  };
  NA.hopper = function () {                         // a cone hopper: a pinecone... until it hops (legs out, eyes open)
    ia(); return once('nhopper', function () {
      function fr(hop) {
        var o = IA.cnv(14, 14), g = o.g, i;
        disc(g, 7, 8, 4, 5, 0x6e4828); for (i = 0; i < 4; i++) R(g, 4, 5 + i * 2, 7, 1, 0x8a6036);
        if (hop) { R(g, 1, 10, 3, 1, 0x4e6a32); R(g, 10, 10, 3, 1, 0x4e6a32); P(g, 5, 4, 0xf2f6fa); P(g, 9, 4, 0xf2f6fa); P(g, 5, 4, 0x1a1a1e); }
        IA.outlinePx(o, OUT); return { c: o.c, ax: 7, ay: 13 };
      }
      return { frames: { sit: [fr(false)], hop: [fr(true)] } };
    });
  };
  NA.bubbles = function (f) {
    ia(); return once('nbub' + f, function () {
      var o = IA.cnv(16, 16), g = o.g, r = IA.rng(40 + f), i; g.globalAlpha = 0.8;
      for (i = 0; i < 4; i++) disc(g, 4 + r() * 8, ((r() * 12 + f * 4) % 12) + 2, 1, 1, 0xe8f4fa);
      g.globalAlpha = 1; return { c: o.c, ax: 8, ay: 14 };
    });
  };
})();
