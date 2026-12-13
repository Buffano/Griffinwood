/* Griffinwood Village - js/interior-pirate2.js (v21, agent B)  Saltfang Key, part two: the rival's deck and two wreck dives.
 * Three noZone rooms, opened from the isle map (js/pirate-isle.js) with GW.Interior.go(key); the exit (or Esc / the close button) goes
 * back to the isle with GW.Interior.close().
 *   'duchess-deck'  The deck of the Slightly Damp Duchess (js/pirate-rival.js): puddles everywhere, a parasol and a chaise where the
 *                   Duchess dries (it never works), a tea set bobbing in a bucket, laundry that will not dry, two purple-trimmed cannons.
 *                   Duchess Marisol Drenchwell, Gully Brack and Puddle Splash, by time of day; after the afternoon duel the Duchess sulks.
 *   'dive-bow'      Inside the sunken bow (the wreck with the smiling figurehead): light through the broken planks, sand, kelp,
 *                   a drifting school of fish, rising bubbles, an octopus living in an old brass diving helmet.
 *   'dive-stern'    Inside the sunken stern of "The Unsinkable II": the drowned cabin, a desk, the stern windows glowing green,
 *                   a treasure chest that turns out to be full of left boots.
 * Eggs (room key = the room): duchess-tea-bucket, dive-octopus-helmet, dive-left-boots.
 * Bestiary: L.sight('lantern-eel') (both dives, by night, also on click), L.sight('seahorse-sentry') (both dives, by day, also on click).
 * v29: both dives also have a teacup crab, a pufferfish, a shy octopus (egg 'dive-octopus-ink': tap it three times), a jellyfish,
 *   a starfish and a second tiny school (bestiary: teacup-crab, puff-pufferfish, light-jelly, slow-starfish; the stern's octopus is the
 *   existing Wreck Octopus, which lives there; the bow already has the helmet octopus egg).
 * Audio: GW.Audio.setRoomAmbience('pirate-ship') on the deck, ('underwater') in the dives (the lead adds that key; until then it is quiet).
 * People use GW.PirateCrew sheets ('gw-char-<id>', the rival crew are registered by js/pirate-rival.js) when they exist, otherwise
 * stand-ins painted with the village body generator. Walkers follow fixed, checked lanes; no idle spot is within 0.9 cell of a door.
 * All art, names and jokes are original. Load after js/interior.js and js/pirate-rival.js.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C || {}, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT || '#3a2a3a', GOLD = C.GOLD || '#f2c44e', GOLDD = C.GOLDD || '#b98628', GOLDH = C.GOLDH || '#fde79a', IRON = C.IRON || ['#7a8198', '#4d5266', '#2f3344', '#1e2030'];
  var FW = 26, FH = 36;
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function safe(fn) { try { return fn(); } catch (e) { if (window.console) console.warn('[pirate rooms 2]', e); return null; } }
  function RV() { return GW.PirateRival; }
  function duelPhase(t) { var r = RV(); try { return r && r.phase ? r.phase(t) : { mode: 'moored', after: false, duel: -1 }; } catch (e) { return { mode: 'moored', after: false, duel: -1 }; } }

  // ------------------------------------------------------------------ small drawing helpers
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function wpf(wall, u, v) { var G = L.G(); return wall === 'R' ? [G.OX + u, G.OY + Math.floor(u / 2) - v] : [G.OX - 1 - u, G.OY + Math.floor(u / 2) - v]; }
  function wallRect(wall, u0, u1, v0, v1) {
    var q = [wpf(wall, u0, v0), wpf(wall, u1, v0), wpf(wall, u1, v1), wpf(wall, u0, v1)], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function isoBoxOn(q, x0, y0, x1, y1, z0, z1, top, l, r) {
    poly(q, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], l); poly(q, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], r);
    poly(q, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(30,16,28,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var ww = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - ww, c[1] + j, ww * 2, 1); } }
  function barrelOn(g, cx, cy, h, rx, tops, wood) {
    var b = P(cx, cy, 0), y, W = wood || ['#9a6a3e', '#8a5a34', '#b98450', '#5e3a22'];
    for (y = 0; y < h; y++) { var bw = rx + (y > 2 && y < h - 3 ? 1 : 0); R(g, b[0] - bw, b[1] - y - 1, bw * 2, 1, (y % 6 === 2) ? IRON[1] : (y & 1 ? W[0] : W[1])); R(g, b[0] - bw, b[1] - y - 1, 2, 1, W[2]); R(g, b[0] + bw - 2, b[1] - y - 1, 2, 1, W[3]); }
    ell(g, b[0], b[1] - h, rx, Math.max(2, rx * 0.4), OUT); ell(g, b[0], b[1] - h, rx - 1, Math.max(1, rx * 0.4 - 1), tops || '#b88250');
    return [b[0], b[1] - h];
  }
  function lanternOn(g, gg, x, y, lit, glass) {
    R(g, x - 3, y, 7, 2, IRON[1]); R(g, x - 3, y + 2, 7, 8, IRON[2]); R(g, x - 2, y + 3, 5, 6, lit ? (glass || '#ffd98a') : '#5a4a3a'); R(g, x, y + 3, 1, 6, IRON[1]); R(g, x - 2, y + 10, 5, 1, IRON[1]); R(g, x - 1, y - 2, 3, 2, IRON[2]);
    if (lit && gg) halo(gg, x, y + 6, 26, glass === '#9ff0d0' ? '#7fe0c0' : '#ffb860', 0.5);
  }
  var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['111', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], W: ['101', '101', '101', '111', '101'], Y: ['101', '101', '010', '010', '010'], '!': ['010', '010', '010', '000', '010'], '.': ['000', '000', '000', '000', '010'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink, bg, edge) {
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, edge || GOLDD); R(q, 1, 1, w - 2, h - 2, bg || '#2a1a2a');
    lines.forEach(function (l, li) {
      var x = 2 + Math.floor((w - 4 - textW(l)) / 2), y = 2 + li * 6;
      for (i = 0; i < l.length; i++) { if (l[i] === ' ') { x += 2; continue; } (FONT[l[i]] || FONT.O).forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); }); x += 4; }
    });
    return c.c;
  }
  function ambience(sc, key) {
    function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
    sc.ambOn = true; amb(key);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* the tick covers it */ }
  }
  function leaveTo(from, line2, wall, u, v) {
    return function (sc) { var p = wpf(wall, u, v); sc.say(line2, p[0], p[1], 'parch'); L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === from) GW.Interior.close(); } catch (e) { /* stays */ } }, 700); };
  }
  var NOWHERE = { building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; } };
  function roomDef(o) { var d = {}; Object.keys(NOWHERE).forEach(function (k) { d[k] = NOWHERE[k]; }); Object.keys(o).forEach(function (k) { d[k] = o[k]; }); return d; }

  // ------------------------------------------------------------------ views through the walls
  var SKY = { day: ['#5fa8e2', '#cdeaf8'], dusk: ['#4e3484', '#f8a468'], night: ['#0a0c2a', '#25305c'] };
  var SEA = { day: ['#3a9ac8', '#14608e'], dusk: ['#8a5a8e', '#3a2c62'], night: ['#16305a', '#08142c'] };
  function seaPano(w, h, kind, seed, o) {            // the open sea, the isle, and (o.tempest) the Purring Tempest far off
    o = o || {};
    var c = cvs(w, h), q = c.g, r = rng(seed), hz = Math.round(h * (o.hz || 0.56)), x, y, i, sk = SKY[kind], se = SEA[kind];
    for (y = 0; y < hz; y++) R(q, 0, y, w, 1, mix(sk[0], sk[1], Math.pow(y / Math.max(1, hz), 1.25)));
    if (kind === 'night') { for (i = 0; i < w * hz / 26; i++) R(q, r() * w | 0, r() * hz * 0.9 | 0, 1, 1, r() < 0.3 ? '#ffe9a8' : '#eef2ff'); var mx = Math.round(w * (o.moonX || 0.7)), my = Math.round(hz * 0.32); ell(q, mx, my, 5, 5, '#fff2c8'); ell(q, mx + 2, my - 1, 4, 4, sk[0]); }
    else if (kind === 'day') { for (i = 0; i < 3; i++) { var cx = r() * w, cy = hz * (0.15 + r() * 0.4); ell(q, cx, cy, 8 + r() * 6, 2, '#ffffff'); ell(q, cx + 4, cy - 2, 5, 2, '#ffffff'); } }
    else { var sx = Math.round(w * (o.sunX || 0.3)); ell(q, sx, hz, 8, 6, '#ffd070'); ell(q, sx, hz, 5, 4, '#fff0b0'); }
    if (o.shore) {
      var base = hz + 1;
      for (x = 0; x < w; x++) { var sh = Math.round(4 + 3 * Math.sin(x * 0.07 + 1) + 2 * Math.sin(x * 0.19)); R(q, x, base - sh, 1, sh + 2, kind === 'night' ? '#2a2a3a' : kind === 'dusk' ? '#8a6a6a' : '#e8d29a'); R(q, x, base - sh - 3, 1, 3, kind === 'night' ? '#1a2a24' : kind === 'dusk' ? '#4a5a48' : '#4f9a52'); }
      for (i = 0; i < 5; i++) {
        var px = Math.round(w * (0.1 + i * 0.19) + r() * 6), pb = base - 6, ph = 12 + (r() * 8 | 0), lean = (r() - 0.5) * 6, trunk = kind === 'night' ? '#2a2030' : '#8a6a44', leaf = kind === 'night' ? '#14261e' : kind === 'dusk' ? '#3a5a3e' : '#3a8a48';
        for (var k = 0; k < ph; k++) R(q, Math.round(px + lean * k / ph), pb - k, 1, 1, trunk);
        var tx = Math.round(px + lean), ty = pb - ph; [[-5, 1], [-3, -1], [3, -1], [5, 1], [0, -2]].forEach(function (f) { line(q, tx, ty, tx + f[0], ty + f[1] + 2, leaf); line(q, tx, ty + 1, tx + f[0], ty + f[1] + 3, leaf); });
      }
    }
    if (o.tempest != null) {                         // a red-sailed ship at the jetty: the enemy (they would say "the friend")
      var tx2 = Math.round(w * o.tempest), tb = hz + 2, hull = kind === 'night' ? '#2a1a20' : '#6a2a22', sail = kind === 'night' ? '#4a2a34' : '#c83a30';
      poly(q, [[tx2 - 14, tb - 4], [tx2 + 14, tb - 5], [tx2 + 11, tb + 1], [tx2 - 11, tb + 1]], hull);
      [[-6, 18], [3, 22], [10, 14]].forEach(function (m) { R(q, tx2 + m[0], tb - 4 - m[1], 1, m[1], kind === 'night' ? '#1a1018' : '#3a2418'); R(q, tx2 + m[0] - 4, tb - 4 - m[1] + 3, 8, m[1] - 9, sail); R(q, tx2 + m[0] - 4, tb - 4 - m[1] + 3, 8, 1, kind === 'night' ? '#6a3a40' : '#e86a5a'); });
      if (kind !== 'day') { R(q, tx2 + 9, tb - 3, 1, 1, '#ffd070'); R(q, tx2 + 11, tb - 3, 1, 1, '#ffd070'); }
    }
    for (y = hz; y < h; y++) R(q, 0, y, w, 1, mix(se[0], se[1], (y - hz) / Math.max(1, h - hz)));
    R(q, 0, hz, w, 1, kind === 'night' ? '#3a5a8a' : kind === 'dusk' ? '#f8c8a0' : '#bfe6f8');
    for (i = 0; i < w * (h - hz) / 40; i++) { var gx = r() * w | 0, gy = hz + 2 + (r() * (h - hz - 2) | 0); R(q, gx, gy, 2 + (r() * 3 | 0), 1, kind === 'night' ? '#4a6a9a' : kind === 'dusk' ? '#e8a8a0' : '#9fd8f2'); }
    return c.c;
  }
  var UW = { day: ['#7fd6d8', '#2a8ea0', '#145a78'], dusk: ['#a88ad0', '#4a5a9a', '#24305e'], night: ['#1a3a5a', '#0c2440', '#050e20'] };
  function uwPano(w, h, kind, seed) {                // open water seen through a hole in the hull: light above, rocks and kelp below
    var c = cvs(w, h), q = c.g, r = rng(seed), x, y, i, U = UW[kind];
    for (y = 0; y < h; y++) { var k = y / Math.max(1, h - 1); R(q, 0, y, w, 1, k < 0.5 ? mix(U[0], U[1], k * 2) : mix(U[1], U[2], (k - 0.5) * 2)); }
    if (kind !== 'night') for (i = 0; i < 5; i++) { var rx = r() * w | 0; q.fillStyle = kind === 'day' ? 'rgba(240,255,250,0.16)' : 'rgba(255,220,240,0.12)'; poly(q, [[rx, 0], [rx + 5, 0], [rx - 10 + (r() * 6 | 0), h], [rx - 16, h]], q.fillStyle); }
    for (x = 0; x < w; x++) { var rh = Math.round(h * 0.18 + 5 * Math.sin(x * 0.11 + seed) + 3 * Math.sin(x * 0.29)); R(q, x, h - rh, 1, rh, kind === 'night' ? '#081428' : mix(U[2], '#0a2a3a', 0.5)); }
    for (i = 0; i < 4; i++) { var kx = r() * w | 0, kh = h * (0.3 + r() * 0.35) | 0; for (y = 0; y < kh; y++) R(q, kx + Math.round(Math.sin(y * 0.25 + i) * 2), h - y, 2, 1, kind === 'night' ? '#0e2a2a' : '#2a6a4a'); }
    if (kind === 'night') for (i = 0; i < w * h / 60; i++) R(q, r() * w | 0, r() * h | 0, 1, 1, r() < 0.5 ? '#7ff0e0' : '#4ab0d0');
    else for (i = 0; i < 3; i++) { var fx = r() * w | 0, fy = h * (0.25 + r() * 0.4) | 0; R(q, fx, fy, 3, 1, kind === 'day' ? '#1a5a70' : '#3a3a6a'); R(q, fx + 3, fy - 1, 1, 3, kind === 'day' ? '#1a5a70' : '#3a3a6a'); }
    return c.c;
  }
  function maskInto(wq, win, pan, WH) {
    var u, hh, top, rd, dx;
    if (win.shape === 'arch') { rd = win.w / 2; for (u = 0; u < win.w; u++) { dx = u + 0.5 - rd; top = win.v0 + win.h - rd + Math.sqrt(Math.max(0, rd * rd - dx * dx)); hh = Math.round(top - win.v0); wq.g.drawImage(pan, u, win.h - hh, 1, hh, win.u0 + u, WH - win.v0 - hh, 1, hh); } }
    else if (win.shape === 'jag') { for (u = 0; u < win.w; u++) { var tj = win.jag(u), bj = win.jagB ? win.jagB(u) : 0; hh = Math.max(0, win.h - tj - bj); if (hh) wq.g.drawImage(pan, u, tj, 1, hh, win.u0 + u, WH - win.v0 - win.h + tj, 1, hh); } }
    else wq.g.drawImage(pan, 0, 0, win.w, win.h, win.u0, WH - win.v0 - win.h, win.w, win.h);
  }
  function shearInto(g, src, left) { var G = L.G(); for (var u = 0; u < src.width; u++) g.drawImage(src, u, 0, 1, G.WH, left ? G.OX - 1 - u : G.OX + u, G.OY + Math.floor(u / 2) - G.WH, 1, G.WH); }
  function winOverlays(geom, wins, seed, pano, after, shaft) {
    return function (art) {
      L.setGeom(geom);
      var G = L.G(), out = {};
      ['day', 'dusk', 'night'].forEach(function (kind) {
        var room = mk(G.RW, G.RH);
        ['R', 'L'].forEach(function (wall) {
          var ws = wins.filter(function (w) { return w.wall === wall; }); if (!ws.length) return;
          var wc = mk(wall === 'R' ? G.NX * 16 : G.NY * 16, G.WH);
          ws.forEach(function (w, k) { maskInto(wc, w, pano(w.w, w.h, kind, seed + k * 7 + (wall === 'L' ? 50 : 0), w.pano), G.WH); if (w.frame) w.frame(wc.g, G.WH, kind); });
          shearInto(room.g, wc.c, wall === 'L');
        });
        if (after) after(room.g, kind, G);
        out[kind] = room.c;
      });
      out.door = mk(G.RW, G.RH).c; var sh = mk(G.RW, G.RH); if (shaft) shaft(sh.g, G); out.shaft = sh.c;
      return out;
    };
  }

  // ------------------------------------------------------------------ people
  var LOOKS = {                                        // stand-ins, only if js/pirate-crew.js (or the rival's looks) are missing
    'duchess-marisol': { style: 'sun', hat: 0x5a2a7a, coat: 0x2f7a7a, skin: 0xeec4ac, hair: 0x3a2440, accent: 0xd8e0ec, pants: 0x3a2a4a, shoe: 0x2a1c2a },
    'gully-brack': { style: 'knit', hat: 0x2f7a7a, coat: 0x6a3a8a, skin: 0xb88262, hair: 0x2a2026, accent: 0xe8d8a8, pants: 0x3a3048, shoe: 0x2a2020 },
    'wren-splash': { style: 'cap', hat: 0x7a46b0, coat: 0xe8d8b0, skin: 0xf0c8a4, hair: 0x7a3a2a, accent: 0x2f7a7a, pants: 0x4a4a6a, shoe: 0x4a3024 }
  };
  var DIRS = ['down', 'up', 'left', 'right'];
  function ownSheet(look) {
    if (!(GW.Sprites && typeof GW.Sprites._drawChar === 'function')) return null;
    var list = [], f, k;
    function draw(o) { return GW.Sprites._drawChar(look, o); }
    try {
      DIRS.forEach(function (d) { for (f = 0; f < 3; f++) list.push({ n: 'idle-' + d + '-' + f, b: draw({ anim: 'idle', dir: d, f: f }) }); });
      DIRS.forEach(function (d) { for (f = 0; f < 6; f++) list.push({ n: 'walk-' + d + '-' + f, b: draw({ anim: 'walk', dir: d, f: f }) }); });
      ['sit', 'wave', 'sweep'].forEach(function (an) { for (f = 0; f < (an === 'sit' ? 2 : 4); f++) list.push({ n: an + '-' + f, b: draw({ anim: an, dir: 'down', f: f }) }); });
    } catch (e) { if (!list.length) return null; }
    var o = mk(FW * list.length, FH), img = o.g.createImageData(FW * list.length, FH), d = img.data;
    list.forEach(function (it, i) { var b = it.b; for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * FW * list.length + i * FW + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; } });
    o.g.putImageData(img, 0, 0);
    for (k = 0; k < list.length; k++) list[k].x = k * FW;
    return { c: o.c, frames: list };
  }
  function crewKey(sc, id) {
    var own = 'gw-char-' + id;
    safe(function () { if (GW.PirateCrew && typeof GW.PirateCrew.ensure === 'function') GW.PirateCrew.ensure(sc); });
    var t = sc.textures.exists(own) && sc.textures.get(own);
    if (t && (!t.has || t.has('idle-down-0'))) return own;
    var key = 'gwi-pir2-' + id;
    if (!sc.textures.exists(key)) {
      var sh = ownSheet(LOOKS[id] || LOOKS['gully-brack']);
      if (!sh) { var b = mk(FW, FH); R(b.g, 8, 14, 10, 20, OUT); R(b.g, 9, 4, 8, 10, '#e8c0a0'); sh = { c: b.c, frames: [{ n: 'idle-down-0', x: 0 }] }; }
      var tex = L.crisp(sc, key, sh.c);
      sh.frames.forEach(function (fr) { if (!tex.has(fr.n)) tex.add(fr.n, 0, fr.x, 0, FW, FH); });
    }
    return key;
  }
  function hasFrame(sc, key, n) { var t = sc.textures.get(key); return !!(t && (!t.has || t.has(n))); }
  function crewInfo(id) { var c = null; try { c = GW.PirateCrew && GW.PirateCrew.byId && GW.PirateCrew.byId(id); } catch (e) { c = null; } if (!c && RV() && RV().CREW) RV().CREW.forEach(function (x) { if (x.id === id) c = x; }); return c || { name: id, role: '' }; }
  /* A walker with a plan per mode: o.plans = { mode: [stops] }, o.mode(t) picks one. Stops: { x, y, z, anim, face, dwell:[a,b], act }
   * (no dwell = a waypoint). When the mode changes the walker heads for the first stop of the new plan. present(t) false fades out. */
  function makeActor(sc, o) {
    var ci = crewInfo(o.id); o.name = o.name || ci.name; o.role = o.role || ci.role; o.lines = o.lines || ci.lines || ['...'];
    var key = crewKey(sc, o.id), m = o.mode ? o.mode(0.4) : 'day', s0 = o.plans[m][0], p = P(s0.x, s0.y, s0.z || 0);
    var a = { o: o, id: o.id, key: key, m: m, x: s0.x, y: s0.y, z: s0.z || 0, i: 0, dir: 1, dwell: 1500 + Math.random() * 2000, moving: false, anim: s0.anim || 'idle', face: s0.face || 'down', act: s0.act || '', alpha: 1, chat: 8000 + Math.random() * 12000, talk: 0 };
    a.img = sc.A(sc.add.image(p[0], p[1] + 2, key, 'idle-down-0').setOrigin(0.5, 1).setDepth(150));
    return a;
  }
  var ANIM = { idle: { seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], fps: 3 }, walk: { n: 6, fps: 10 }, sit: { seq: [0, 0, 0, 1, 1, 1], fps: 2 }, wave: { n: 4, fps: 7 }, sweep: { n: 4, fps: 6 } };
  function frameName(sc, a, time) {
    var an = ANIM[a.anim] || ANIM.idle, seq = an.seq, n = seq ? seq.length : an.n, k = Math.floor(time / (1000 / an.fps)) % n, f = seq ? seq[k] : k;
    var nm = (a.anim === 'idle' || a.anim === 'walk') ? a.anim + '-' + a.face + '-' + f : a.anim + '-' + f;
    if (hasFrame(sc, a.key, nm)) return nm;
    nm = 'idle-' + a.face + '-0'; return hasFrame(sc, a.key, nm) ? nm : 'idle-down-0';
  }
  function depthAt(boxes, x, y) { var d = 100 + (x + y) * 10; (boxes || []).forEach(function (b) { if (x > b.x1 || y > b.y1) d = Math.max(d, b.d + 0.6); else if (x > b.x0 - 1.2 && y > b.y0 - 1.2) d = Math.min(d, b.d - 0.6); }); return d; }
  function stopsOf(a) { return a.o.plans[a.m] || a.o.plans.day; }
  // v21.1: walkers steer round the room's furniture, and come in / go out by a door instead of fading where they stand.
  //   o.door = { at: [x, y], from: anchorStopIndex, via: [[x, y], ...] }   the way from the anchor stop to the door
  function obIn(o, x, y, pad) { return o.kind === 'rect' ? (x > o.x0 - pad && x < o.x1 + pad && y > o.y0 - pad && y < o.y1 + pad) : Math.hypot(x - o.x, y - o.y) < o.r + pad; }
  function segHits(o, ax, ay, bx, by, pad) { var n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.08)); for (var i = 1; i < n; i++) { var u = i / n; if (obIn(o, ax + (bx - ax) * u, ay + (by - ay) * u, pad)) return true; } return false; }
  function steerPoint(sc, a, tx, ty) {
    var ob = OBST[sc.def && sc.def.key] || [], G = L.G();
    for (var i = 0; i < ob.length; i++) {
      var o = ob[i];
      if (obIn(o, tx, ty, 0.3) || obIn(o, a.x, a.y, 0.05) || !segHits(o, a.x, a.y, tx, ty, 0.18)) continue;
      // candidate corners round the obstacle (a circle gets eight), pushed out a little; take the shortest way round that is clear
      var cs = [], k;
      if (o.kind === 'rect') [[o.x0, o.y0, -1, -1], [o.x1, o.y0, 1, -1], [o.x1, o.y1, 1, 1], [o.x0, o.y1, -1, 1]].forEach(function (q) { cs.push({ x: q[0] + q[2] * 0.42, y: q[1] + q[3] * 0.42 }); });
      else for (k = 0; k < 8; k++) cs.push({ x: o.x + Math.cos(k * Math.PI / 4) * (o.r + 0.45), y: o.y + Math.sin(k * Math.PI / 4) * (o.r + 0.45) });
      var best = null, bd = 1e9;
      cs.forEach(function (c) {
        if (c.x < 0.25 || c.y < 0.25 || c.x > G.NX - 0.25 || c.y > G.NY - 0.25) return;
        if (Math.hypot(c.x - a.x, c.y - a.y) < 0.05) return;
        if (segHits(o, a.x, a.y, c.x, c.y, 0.12)) return;
        if (ob.some(function (o2) { return o2 !== o && obIn(o2, c.x, c.y, 0.15); })) return;
        var d = Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(tx - c.x, ty - c.y);
        if (d < bd) { bd = d; best = c; }
      });
      if (best) return best;
    }
    return null;
  }
  function faceTo(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
  // one step towards (tx, ty, tz), round any furniture in the way; true on arrival
  function stepTo(sc, a, tx, ty, tz, dt) {
    var dv = a.o.float ? null : steerPoint(sc, a, tx, ty), gx = dv ? dv.x : tx, gy = dv ? dv.y : ty;
    var dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy), step = (a.o.speed || 1.1) * dt / 1000;
    if (!dv && d <= step) { a.x = tx; a.y = ty; a.z = tz || 0; return true; }
    if (d > 1e-6) { var k = Math.min(1, step / d); a.x += dx * k; a.y += dy * k; a.z = (a.z || 0) + ((tz || 0) - (a.z || 0)) * k; a.face = faceTo(dx, dy); }
    a.anim = 'walk'; a.moving = true; return false;
  }
  function doorTick(sc, a, here, dt, stops, time) {      // true = the door walk handled this frame
    var D = a.o.door; if (!D) return false;
    var an = stops[D.from || 0], dk = D.at[0] + ',' + D.at[1];
    if (a.dw == null) { a.dw = here ? 'in' : 'gone'; a.alpha = here ? 1 : 0; }
    if (here && a.dw === 'gone') {                       // one at a time through a door (no two people stepping in stacked)
      sc.dwT = sc.dwT || {};
      if (sc.dwT[dk] != null && time - sc.dwT[dk] < 1300 && time >= sc.dwT[dk]) { a.alpha = 0; return true; }
      sc.dwT[dk] = time;
    }
    if (here && (a.dw === 'gone' || a.dw === 'out')) {
      if (a.dw === 'gone') { a.x = D.at[0]; a.y = D.at[1]; a.z = 0; a.alpha = 0; }
      a.dpath = D.via.slice().reverse().map(function (q) { return { x: q[0], y: q[1] }; }).concat([{ x: an.x, y: an.y, z: an.z || 0 }]); a.dw = 'enter';
    }
    if (!here && (a.dw === 'in' || a.dw === 'enter')) a.dw = 'anchor';
    if (here && a.dw === 'anchor') a.dw = 'in';
    if (a.dw === 'anchor') {
      // v32: walk the plan's own stops round to the door's stop (the plan already routes round the mast; a straight line may not)
      var ai = stops[a.i] ? a.i : (D.from || 0), tg = stops[ai];
      if (stepTo(sc, a, tg.x, tg.y, tg.z || 0, dt)) {
        if (ai === (D.from || 0) || (D.exits && D.exits.indexOf(ai) >= 0)) { a.dpath = D.via.map(function (q) { return { x: q[0], y: q[1] }; }).concat([{ x: D.at[0], y: D.at[1] }]); a.dw = 'out'; }
        else { a.i = (ai + 1) % stops.length; }
      }
      return true;
    }
    if (a.dw === 'enter' || a.dw === 'out') {
      if (a.dw === 'enter') a.alpha = Math.min(1, a.alpha + dt / 500);
      if (a.dpath.length) { var n = a.dpath[0]; if (stepTo(sc, a, n.x, n.y, n.z || 0, dt)) a.dpath.shift(); return true; }
      if (a.dw === 'enter') { a.dw = 'in'; a.i = D.from || 0; a.dir = 1; a.moving = false; a.anim = an.anim || 'idle'; a.face = an.face || 'down'; a.dwell = an.dwell ? an.dwell[0] + Math.random() * (an.dwell[1] - an.dwell[0]) : 600; if (an.act) a.act = an.act; return true; }
      a.anim = 'idle'; a.moving = false; a.alpha = Math.max(0, a.alpha - dt / 450); if (a.alpha === 0) a.dw = 'gone'; return true;
    }
    if (a.dw === 'gone') { a.alpha = 0; return true; }
    return false;
  }
  function tickActor(sc, a, dt, t, time, boxes) {
    var o = a.o, here = o.present ? o.present(t) : true, m = o.mode ? o.mode(t) : 'day';
    // v31.2: on the first tick, someone whose plan has changed since the room was built (opened at night, say) starts where that
    //   plan rests, not at the day plan's first stop. Walking over from there could get Gully caught behind the mast.
    if (!a.seeded) { a.seeded = true; if (m !== a.m && o.plans[m]) { var ps = o.plans[m], rs = ps[ps.length - 1]; a.m = m; a.i = ps.length - 1; a.dir = 1; a.x = rs.x; a.y = rs.y; a.z = rs.z || 0; a.moving = false; a.anim = rs.anim || 'idle'; a.face = rs.face || 'down'; if (rs.act) a.act = rs.act; a.dwell = rs.dwell ? rs.dwell[0] : 1500; } }
    if (m !== a.m && o.plans[m]) { a.m = m; a.i = 0; a.dir = 1; a.moving = true; a.dwell = 0; }
    var dw = doorTick(sc, a, here, dt, stopsOf(a), time);
    if (dw) a.talk = Math.max(0, a.talk - dt);
    else {
    if (!here) { a.alpha = Math.max(0, a.alpha - dt / 600); if (a.alpha === 0) { var s0 = stopsOf(a)[0]; a.x = s0.x; a.y = s0.y; a.z = s0.z || 0; a.i = 0; a.dir = 1; a.moving = false; a.anim = s0.anim || 'idle'; a.face = s0.face || 'down'; a.dwell = 1500; if (s0.act) a.act = s0.act; } }
    else a.alpha = Math.min(1, a.alpha + dt / 600);
    a.talk = Math.max(0, a.talk - dt);
    var st = stopsOf(a);
    if (here && a.alpha > 0.3 && a.talk <= 0) {
      var tg = st[a.i];
      if (a.moving) {
        if (stepTo(sc, a, tg.x, tg.y, tg.z || 0, dt)) {
          if (tg.dwell) { a.moving = false; a.anim = tg.anim || 'idle'; a.face = tg.face || 'down'; a.dwell = tg.dwell[0] + Math.random() * (tg.dwell[1] - tg.dwell[0]); if (tg.act) a.act = tg.act; }
          else nextStop(a, st);
        }
      } else if (st.length > 1) { a.dwell -= dt; if (a.dwell <= 0) { nextStop(a, st); a.moving = true; } }
    } else if (a.moving && a.talk > 0) a.anim = 'idle';
    }
    var p = P(a.x, a.y, a.z);
    a.img.setPosition(Math.round(p[0]), Math.round(p[1] + 2)).setAlpha(a.alpha).setDepth(depthAt(boxes, a.x, a.y));
    a.img.setFrame(frameName(sc, a, time + (o.phase || 0)));
    if (here && a.alpha > 0.9 && o.chatter) { a.chat -= dt; if (a.chat <= 0) { a.chat = 15000 + Math.random() * 15000; if (Math.random() < 0.6) sc.say(pick((o.chatterBy && o.chatterBy[a.m]) || o.chatter), p[0], p[1] - 36, 'velda'); } }
  }
  function nextStop(a, st) {
    var n = st.length;
    if (a.o.pingpong) { if (a.i >= n - 1) a.dir = -1; else if (a.i <= 0) a.dir = 1; a.i = Math.max(0, Math.min(n - 1, a.i + a.dir)); }
    else a.i = (a.i + 1) % n;
  }
  function actorHit(sc, actors) {
    sc.dyn.push(function (ax, ay) {
      for (var i = actors.length - 1; i >= 0; i--) {
        var a = actors[i]; if (a.alpha < 0.6) continue;
        var im = a.img; if (Math.abs(ax - im.x) < 9 && ay > im.y - 34 && ay < im.y + 1) return { kind: 'static', s: { x: im.x - 9, y: im.y - 34, w: 18, h: 34, kind: 'velda', texts: a.o.lines, info: function () { return { name: a.o.name, role: a.o.role, activity: a.act }; }, fn: function () { a.talk = 2600; } } };
      }
      return null;
    });
  }
  function peopleOf(list) { return function (t, sc) { var acts = sc && sc.pir2 && sc.pir2.actors; if (acts) return acts.map(function (a) { var lh = a.o.listHere; return { id: a.id, name: a.o.name, role: a.o.role, here: lh ? lh(t) : a.o.present ? a.o.present(t) : true, activity: lh && !(a.o.present && a.o.present(t)) ? (a.o.listAct || a.act) : a.act }; }); return list.map(function (o) { var ci = crewInfo(o.id); return { id: o.id, name: ci.name, role: ci.role, here: o.present ? o.present(t) : true, activity: o.act }; }); }; }

  var OBST = {}, DOORS = {};     // for the headless lane checks: room -> obstacles / door cells
  GW.PirateRooms2 = { _obst: OBST, _doors: DOORS };

  // =================================================================== 1. THE DECK OF THE SLIGHTLY DAMP DUCHESS
  var GEOM_DD = { nx: 10, ny: 7, wh: 128 }, RAIL = 24;
  var DMAST = { x: 5.2, y: 3.1 }, DHELM = { x0: 8.4, y0: 3.5, x1: 9.9, y1: 4.9 }, CHAISE = { x0: 1.5, y0: 4.3, x1: 3.0, y1: 5.3 }, PARA = { x: 2.3, y: 4.2 };
  var BUCKET = { x: 4.1, y: 6.0 }, MOP = { x: 7.3, y: 6.2 }, DCANNONS = [2.6, 7.0], GANG = { u0: 66, w: 24 };
  OBST['duchess-deck'] = [{ kind: 'circle', x: DMAST.x, y: DMAST.y, r: 0.55 }, { kind: 'rect', x0: DHELM.x0, y0: DHELM.y0, x1: DHELM.x1, y1: DHELM.y1 }, { kind: 'rect', x0: CHAISE.x0, y0: CHAISE.y0, x1: CHAISE.x1, y1: CHAISE.y1 },
    { kind: 'circle', x: BUCKET.x, y: BUCKET.y, r: 0.4 }, { kind: 'circle', x: MOP.x, y: MOP.y, r: 0.4 }, { kind: 'rect', x0: 1.9, y0: 0, x1: 3.3, y1: 1.15 }, { kind: 'rect', x0: 6.3, y0: 0, x1: 7.7, y1: 1.15 }, { kind: 'rect', x0: 0, y0: 0, x1: 1.2, y1: 1.2 }];
  var DHATCH = { x0: 8.65, y0: 5.7, x1: 9.65, y1: 6.6 };        // v21.1: the companionway down to her cabin ("asleep below")
  OBST['duchess-deck'].push({ kind: 'rect', x0: DHATCH.x0, y0: DHATCH.y0, x1: DHATCH.x1, y1: DHATCH.y1 });
  DOORS['duchess-deck'] = [[0.1, (GANG.u0 + GANG.w / 2) / 16], [(DHATCH.x0 + DHATCH.x1) / 2, (DHATCH.y0 + DHATCH.y1) / 2], [DMAST.x + 0.55, DMAST.y + 0.45]];   // gangway, companionway, the foot of the mast (Puddle's ladder)
  var DD = null, DMASTPC = null, DNESTPC = null, PARAPC = null;
  function ddFloor(ix, iy, x, y) {                  // teal-stained planks, always wet: puddles that hold the sky
    var row = Math.floor(iy / 0.34), fv = iy / 0.34 - row, off = (row * 1.7) % 3, seg = Math.floor((ix + off) / 3), fu = (ix + off) / 3 - seg;
    var c = ['#9a8a6a', '#8a7a5c', '#a49472', '#907e60'][(row * 3 + seg * 5) & 3];
    if (fv < 0.12) c = '#4a4034'; else if (fv < 0.22) c = mix(c, '#c8c0a0', 0.25);
    if (fu < 0.015) c = '#4a4034';
    c = mix(c, '#3a6a70', 0.28);                                              // the damp
    var pud = [[3.6, 2.4, 0.9, 0.5], [6.8, 5.2, 0.7, 0.45], [1.2, 2.6, 0.55, 0.4], [8.6, 1.8, 0.6, 0.35], [5.6, 6.3, 0.5, 0.3]];
    for (var i = 0; i < pud.length; i++) { var p = pud[i], d = Math.hypot((ix - p[0]) / p[2], (iy - p[1]) / p[3]) + (((x * 5 + y * 3) % 7) - 3) * 0.015; if (d < 1) { c = d > 0.86 ? '#6a9aa8' : ((x + y * 2) % 9 === 0 ? '#d8f0f4' : mix('#7ab8cc', '#a8d8e4', (1 - d) * 0.6)); break; } }
    if (((x * 11 + y * 5) % 23) === 0) c = mix(c, '#2a4a50', 0.3);
    return c;
  }
  function paintDD() {
    L.setGeom(GEOM_DD);
    if (DD && !DD._freed) return DD;
    var G = L.G(), WH = G.WH, i;
    function wallPaint(F, D, len, lit, r2) {
      F(0, RAIL, len, WH - RAIL, '#7fb8e8');
      F(0, 0, len, RAIL, D('#2a5a5e'));
      for (var v = 2; v < RAIL - 2; v += 5) F(0, v, len, 1, D('#1e4246'));
      for (var u = 0; u < len; u += 8 + (r2() * 6 | 0)) { F(u, 0, 1, RAIL - 3, D('#173638')); if (r2() < 0.5) F(u + 2, 3 + (r2() * 10 | 0), 1, 5, D('#4a8a8c')); }     // wet streaks
      F(0, RAIL - 4, len, 4, D('#6a3a8a')); F(0, RAIL - 1, len, 1, D('#9a6ac0')); F(0, RAIL - 4, len, 1, D('#3a1e52'));
      for (u = 5; u < len; u += 20) F(u, RAIL - 4, 2, 4, D('#d8e0ec'));
      if (lit) {
        DCANNONS.forEach(function (cx) { var cu = Math.round(cx * 16); F(cu - 7, 5, 14, 12, D('#10141e')); F(cu - 8, 17, 16, 2, D('#d8e0ec')); F(cu - 8, 4, 16, 1, D('#d8e0ec')); });
      } else {
        var p0 = GANG.u0; F(p0, 0, GANG.w, RAIL, D('#10141e'));
        for (i = 0; i < 6; i++) F(p0 + 1, 2 + i * 4, GANG.w - 2, 3, D(i % 2 ? '#6a8a8a' : '#4a6a6a'));
        F(p0 - 2, 0, 2, RAIL + 8, D('#3a1e52')); F(p0 + GANG.w, 0, 2, RAIL + 8, D('#3a1e52')); F(p0 - 3, RAIL + 8, 4, 2, D('#d8e0ec')); F(p0 + GANG.w - 1, RAIL + 8, 4, 2, D('#d8e0ec'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 921, noWindow: true, door: { none: true, u0: 400 }, floorFn: ddFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, art = K.art;
    var pc = plaqueCanvas(['TO THE', 'ROWBOAT'], '#d8e0ec', '#2a1a3a', '#6a3a8a'), pp = wpf('L', GANG.u0 + GANG.w / 2, RAIL + 18); g.drawImage(pc, Math.round(pp[0] - pc.width / 2), Math.round(pp[1] - pc.height / 2));
    var gr = wallRect('L', GANG.u0 - 2, GANG.u0 + GANG.w + 2, 0, RAIL + 10);
    art.statics.unshift({ id: 'gangway-exit', x: gr.x, y: gr.y, w: gr.w, h: gr.h, stop: true, fn: leaveTo('duchess-deck', 'Down into the rowboat. Gully rows you ashore, very gently, humming.', 'L', GANG.u0 + 12, 50) });
    // ---- v21.1: the companionway hatch (the Duchess goes below at night, and comes up again in the morning)
    shadowOn(g, (DHATCH.x0 + DHATCH.x1) / 2, (DHATCH.y0 + DHATCH.y1) / 2, 18, 7);
    isoBoxOn(g, DHATCH.x0, DHATCH.y0, DHATCH.x1, DHATCH.y1, 0, 5, '#3a1e52', '#5a3a7a', '#4a2a6a');
    poly(g, [P(DHATCH.x0 + 0.12, DHATCH.y0 + 0.12, 5), P(DHATCH.x1 - 0.12, DHATCH.y0 + 0.12, 5), P(DHATCH.x1 - 0.12, DHATCH.y1 - 0.12, 5), P(DHATCH.x0 + 0.12, DHATCH.y1 - 0.12, 5)], '#10141e');
    for (i = 0; i < 3; i++) { var hla = P(DHATCH.x0 + 0.3 + i * 0.2, DHATCH.y0 + 0.15, 5), hlb = P(DHATCH.x0 + 0.3 + i * 0.2, DHATCH.y1 - 0.15, 5); line(g, hla[0], hla[1], hlb[0], hlb[1], '#6a8a8a'); }
    var dhr = boxRect(DHATCH.x0, DHATCH.y0, DHATCH.x1, DHATCH.y1, 0, 12, 2);
    art.statics.push({ id: 'companionway', x: dhr.x, y: dhr.y, w: dhr.w, h: dhr.h, texts: ['The companionway down to Her Grace\'s cabin. A sign: "PRIVATE. DAMP. KNOCK."', 'You hear, from below, someone wringing out a hat.'] });
    // ---- the back corner: a heap of wet towels on a crate
    shadowOn(g, 0.6, 0.6, 18, 8);
    isoBoxOn(g, 0.1, 0.1, 1.1, 1.1, 0, 12, '#7a9a9a', '#5a7a7a', '#3a5a5a');
    for (i = 0; i < 4; i++) { var tw = P(0.6, 0.6, 12 + i * 3); ell(g, tw[0] + (i % 2 ? 2 : -2), tw[1], 10 - i, 3, OUT); ell(g, tw[0] + (i % 2 ? 2 : -2), tw[1] - 1, 9 - i, 2, ['#e8d8f0', '#c8e8e0', '#f0e0c8', '#d0c0e8'][i]); }
    var tr = boxRect(0.1, 0.1, 1.1, 1.1, 0, 26, 2);
    art.statics.push({ id: 'towels', x: tr.x, y: tr.y, w: tr.w, h: tr.h, texts: ['A tall stack of towels. Every single one is damp. The one at the bottom is a sort of pond.', 'A note pinned to the towels: "Her Grace\'s DRY towel. (If found, please inform Her Grace.)"'] });
    // ---- two cannons along the starboard rail, purple carriages, silver bands
    DCANNONS.forEach(function (cx, n) {
      shadowOn(g, cx, 0.75, 14, 5);
      isoBoxOn(g, cx - 0.4, 0.55, cx + 0.4, 1.1, 0, 6, '#5a3a7a', '#4a2a6a', '#3a1e52');
      [[cx - 0.3, 1.1], [cx + 0.3, 1.1]].forEach(function (wv) { var wp = P(wv[0], wv[1], 3); ell(g, wp[0], wp[1], 3, 3, OUT); ell(g, wp[0], wp[1], 2, 2, '#3a1e52'); });
      var m0 = P(cx, 0.95, 9), m1 = P(cx, 0.2, 13);
      for (var k = -3; k <= 3; k++) line(g, m0[0], m0[1] + k, m1[0], m1[1] + k * 0.8, Math.abs(k) === 3 ? OUT : Math.abs(k) < 1 ? '#8a9ab0' : '#4a5a70');
      ell(g, m0[0], m0[1], 4, 4, OUT); ell(g, m0[0], m0[1], 3, 3, '#d8e0ec');
      if (n === 0) { R(g, m0[0] - 2, m0[1] - 1, 4, 2, '#f2ece0'); R(g, m0[0] - 1, m0[1] - 1, 2, 1, '#c8363a'); }      // a sock in the barrel
      var cr = boxRect(cx - 0.45, 0.4, cx + 0.5, 1.15, 0, 16, 2);
      art.statics.push({ id: 'cannon-' + n, x: cr.x, y: cr.y, w: cr.w, h: cr.h, texts: n === 0 ? ['A cannon with a sock poking out of the barrel. "Emergency ammunition," says a label. "Do not ask whose."', 'The cannon has been polished so often it has stopped being a cannon and started being a mirror.'] : ['A purple cannon named "Her Grace\'s Opinion". It is loud and mostly misses.', 'Scratched on the carriage: a tally of hits on the Purring Tempest. Several have been rubbed out by a paw.'] });
    });
    // ---- the helm, with a little crown on the hub
    shadowOn(g, 9.2, 4.2, 24, 9, 0.26);
    isoBoxOn(g, DHELM.x0, DHELM.y0, DHELM.x1, DHELM.y1, 0, 6, '#8a7a6a', '#6a5040', '#4a3428');
    poly(g, [P(DHELM.x0 + 0.1, DHELM.y0 + 0.1, 6), P(DHELM.x1 - 0.1, DHELM.y0 + 0.1, 6), P(DHELM.x1 - 0.1, DHELM.y1 - 0.1, 6), P(DHELM.x0 + 0.1, DHELM.y1 - 0.1, 6)], '#6a3a8a');   // a purple carpet on the step (damp)
    var WHP = mk(G.RW, G.RH), wq = WHP.g, hb = P(9.1, 4.2, 6);
    R(wq, hb[0] - 2, hb[1] - 18, 4, 18, '#3a2a30'); R(wq, hb[0] - 1, hb[1] - 18, 1, 18, '#6a5a60');
    var wc = [hb[0] + 1, hb[1] - 24];
    for (i = 0; i < 8; i++) { var an = i * Math.PI / 4 + 0.2; line(wq, wc[0], wc[1], wc[0] + Math.cos(an) * 12, wc[1] + Math.sin(an) * 12, '#4a2a5a'); line(wq, wc[0] + 1, wc[1], wc[0] + 1 + Math.cos(an) * 11, wc[1] + Math.sin(an) * 11, '#7a5a8a'); R(wq, Math.round(wc[0] + Math.cos(an) * 12) - 1, Math.round(wc[1] + Math.sin(an) * 12) - 1, 3, 3, '#d8e0ec'); }
    for (i = 0; i < 64; i++) { var ra = i / 64 * Math.PI * 2; R(wq, Math.round(wc[0] + Math.cos(ra) * 8) - 1, Math.round(wc[1] + Math.sin(ra) * 8) - 1, 3, 3, OUT); }
    for (i = 0; i < 64; i++) { var rb = i / 64 * Math.PI * 2; R(wq, Math.round(wc[0] + Math.cos(rb) * 8), Math.round(wc[1] + Math.sin(rb) * 8), 1, 1, '#9a6ac0'); }
    R(wq, wc[0] - 3, wc[1] - 2, 7, 3, GOLD); [[-3, -4], [0, -5], [3, -4]].forEach(function (t2) { R(wq, wc[0] + t2[0], wc[1] + t2[1], 1, 2, GOLD); });
    art.wheelPiece = WHP.c;
    var helmR = boxRect(DHELM.x0, DHELM.y0, DHELM.x1, DHELM.y1, 0, 40, 0);
    art.statics.push({ id: 'helm', x: helmR.x, y: helmR.y, w: helmR.w, h: helmR.h, texts: ['The helm, with a tiny gold crown on the hub. A brass plate: "HER GRACE STEERS. EVERYONE ELSE SUGGESTS."', 'The wheel is slightly damp. Of course it is.'] });
    // ---- the tea set in a bucket (egg): a pot and three cups bobbing in seawater
    shadowOn(g, BUCKET.x, BUCKET.y, 10, 4, 0.3);
    var bt = barrelOn(g, BUCKET.x, BUCKET.y, 10, 7, '#5aa0b4', ['#8a8a7a', '#7a7a6a', '#a8a898', '#4a4a3a']);
    ell(g, bt[0], bt[1], 6, 2, '#7ac0d0'); R(g, bt[0] - 5, bt[1] - 1, 3, 1, '#d8f4f8');
    R(g, bt[0] - 1, bt[1] - 6, 6, 5, OUT); R(g, bt[0], bt[1] - 5, 4, 3, '#f4ecf8'); R(g, bt[0] + 4, bt[1] - 4, 2, 1, OUT); R(g, bt[0], bt[1] - 5, 4, 1, '#9a6ac0'); R(g, bt[0] + 1, bt[1] - 7, 2, 1, '#9a6ac0');
    [[-5, -1], [-2, 1], [3, 1]].forEach(function (c2) { R(g, bt[0] + c2[0], bt[1] + c2[1] - 2, 3, 2, OUT); R(g, bt[0] + c2[0], bt[1] + c2[1] - 2, 3, 1, '#f4ecf8'); });
    art.eggs['duchess-tea-bucket'] = { sx: bt[0] + 8, sy: bt[1] - 10 };
    var tbr = boxRect(BUCKET.x - 0.5, BUCKET.y - 0.5, BUCKET.x + 0.5, BUCKET.y + 0.5, 0, 22, 2);
    art.statics.unshift({ id: 'tea-bucket', egg: 'duchess-tea-bucket', x: tbr.x, y: tbr.y, w: tbr.w, h: tbr.h,
      texts: ['A whole tea set, floating in a bucket of seawater. "It keeps the tea at sea temperature," says the Duchess. "Which is the correct temperature. For tea. At sea."'] });
    // ---- Gully's mop and bucket
    var mb = barrelOn(g, MOP.x, MOP.y, 9, 6, '#5a8a9a', ['#6a7a8a', '#5a6a7a', '#8a9aaa', '#3a4a5a']);
    line(g, mb[0] + 2, mb[1], mb[0] + 9, mb[1] - 30, '#8a5a3a'); line(g, mb[0] + 3, mb[1], mb[0] + 10, mb[1] - 30, '#a9744a');
    for (i = -3; i <= 3; i++) line(g, mb[0] + 1, mb[1] + 1, mb[0] + 1 + i, mb[1] + 5, '#e8e0c8');
    var mr = boxRect(MOP.x - 0.45, MOP.y - 0.45, MOP.x + 0.45, MOP.y + 0.45, 0, 34, 2);
    art.statics.push({ id: 'mop', x: mr.x, y: mr.y, w: mr.w, h: mr.h, texts: ['Gully\'s mop. It has mopped this deck eleven thousand times. The deck remains wet. The mop remains hopeful.'] });
    // ---- v32: a brass gauge by the helm, VELMARROW: LEVEL, needle dead in the middle (a hint: she keeps an eye on more than the weather)
    var gz = P(DHELM.x0 - 0.15, DHELM.y0 + 0.1, 30); R(g, gz[0] - 6, gz[1] - 6, 12, 12, '#3a2a1c'); R(g, gz[0] - 5, gz[1] - 5, 10, 10, '#c8a040'); R(g, gz[0] - 4, gz[1] - 4, 8, 8, '#f4ead0');
    R(g, gz[0], gz[1] - 3, 1, 4, '#3a2a2a'); R(g, gz[0] - 3, gz[1] + 2, 7, 1, '#3a6a9a'); var gp = P(DHELM.x0 - 0.15, DHELM.y0 + 0.1, 0); line(g, gp[0], gp[1], gz[0], gz[1] + 6, '#8a6a3a');
    art.statics.push({ id: 'level-gauge', x: gz[0] - 8, y: gz[1] - 8, w: 16, h: 30, texts: ['A brass gauge on a post by the helm, labelled VELMARROW: LEVEL. The needle sits exactly in the middle. It has never moved. The Duchess polishes it every morning, and taps it, and looks relieved.', 'Under the gauge, a tiny plate: "IF THIS MOVES, TURN BACK AT ONCE." The Duchess says it is decorative. She says it a bit too quickly.'] });
    // ---- the chaise (the parasol is its own depth piece)
    shadowOn(g, 2.25, 4.8, 22, 9, 0.28);
    isoBoxOn(g, CHAISE.x0, CHAISE.y0, CHAISE.x1, CHAISE.y1, 0, 6, '#6a4a2a', '#5a3a22', '#4a2a18');
    isoBoxOn(g, CHAISE.x0 + 0.05, CHAISE.y0 + 0.05, CHAISE.x1 - 0.05, CHAISE.y1 - 0.05, 6, 9, '#8a5ab0', '#6a3a8a', '#5a2a7a');
    isoBoxOn(g, CHAISE.x0 + 0.05, CHAISE.y0 + 0.05, CHAISE.x0 + 0.4, CHAISE.y1 - 0.05, 9, 18, '#9a6ac0', '#7a4aa0', '#5a2a7a');
    var chr = boxRect(CHAISE.x0, CHAISE.y0, CHAISE.x1, CHAISE.y1, 0, 20, 1);
    art.statics.push({ id: 'chaise', x: chr.x, y: chr.y, w: chr.w, h: chr.h, texts: ['A purple velvet chaise. It squelches. Her Grace sits on it to dry in the sun. Her Grace has never once been dry.'] });
    // ---- (the laundry line hangs from the mast: see the mast piece)
    var la = P(DMAST.x, DMAST.y, 70), lb = P(0, 1.2, 74);
    var socks = ['#f2ece0', '#c8363a', '#2f6aa8', '#e8c04a', '#7a46b0'];
    var LAUNDRY = function (q2) {
      line(q2, la[0], la[1], lb[0], lb[1], '#3a2a30');
      for (var n = 0; n < 7; n++) { var tt = 0.12 + n * 0.12, lx = Math.round(la[0] + (lb[0] - la[0]) * tt), ly = Math.round(la[1] + (lb[1] - la[1]) * tt + Math.sin(tt * Math.PI) * 5); if (n === 3) { R(q2, lx - 3, ly, 7, 10, OUT); R(q2, lx - 2, ly, 5, 9, '#c8e0e8'); R(q2, lx - 2, ly + 2, 5, 1, '#9ac0c8'); R(q2, lx, ly + 10, 1, 1, '#9ad8e8'); continue; } R(q2, lx - 1, ly, 4, 7, OUT); R(q2, lx, ly, 2, 6, socks[n % 5]); R(q2, lx, ly + 2, 2, 1, socks[(n + 2) % 5]); R(q2, lx, ly + 5, 4, 3, OUT); R(q2, lx + 1, ly + 6, 2, 1, socks[n % 5]); R(q2, lx + 1, ly + 8, 1, 1, '#9ad8e8'); }
    };
    var lr = { x: Math.min(la[0], lb[0]), y: Math.min(la[1], lb[1]) - 2, w: Math.abs(la[0] - lb[0]), h: Math.abs(la[1] - lb[1]) + 14 };
    art.statics.push({ id: 'laundry', x: lr.x, y: lr.y, w: lr.w, h: lr.h, texts: ['A laundry line of socks, drying. They have been drying since spring. Two of them are fewer than this morning; nobody will say where they went.', 'One towel among the socks. It is crying gently, drip by drip.'] });
    // ---- a deck lantern on the mast
    var ml = P(DMAST.x, DMAST.y, 44); halo(gg, ml[0] + 8, ml[1] + 10, 40, '#ffb860', 0.5);
    art.mastLamp = [ml[0] + 8, ml[1] + 2];
    L.finishKit(K);
    // ---- the mast piece: pole, yard, furled purple sail, crow's nest, the crown flag
    var mp = mk(G.RW, G.RH), q = mp.g, base = P(DMAST.x, DMAST.y, 0), top = P(DMAST.x, DMAST.y, WH + 66);
    shadowOn(g, DMAST.x, DMAST.y, 9, 4, 0.3);
    R(q, base[0] - 4, top[1], 8, base[1] - top[1], OUT); R(q, base[0] - 3, top[1], 6, base[1] - top[1], '#5a4a4a'); R(q, base[0] - 3, top[1], 2, base[1] - top[1], '#7a6a6a'); R(q, base[0] + 2, top[1], 1, base[1] - top[1], '#3a2a2a');
    for (i = 0; i < 4; i++) R(q, base[0] - 4, base[1] - 30 - i * 40, 8, 2, '#d8e0ec');
    var yd = P(DMAST.x, DMAST.y, WH + 4); R(q, yd[0] - 52, yd[1] - 2, 104, 4, OUT); R(q, yd[0] - 51, yd[1] - 1, 102, 2, '#5a4a4a');
    for (i = 0; i < 8; i++) { var sx = yd[0] - 48 + i * 13; ell(q, sx + 6, yd[1] + 4, 7, 4, OUT); ell(q, sx + 6, yd[1] + 3, 6, 3, i % 2 ? '#7a46b0' : '#6a3a9c'); R(q, sx + 4, yd[1] + 1, 4, 1, '#a07ad8'); R(q, sx + 6, yd[1] + 6, 1, 2, '#9ad8e8'); }
    var ny = P(DMAST.x, DMAST.y, WH + 34);
    ell(q, ny[0], ny[1] + 2, 13, 5, OUT); ell(q, ny[0], ny[1] + 1, 12, 4, '#4a3a3a');
    lanternOn(q, null, art.mastLamp[0], art.mastLamp[1], true); R(q, art.mastLamp[0] - 9, art.mastLamp[1] - 1, 10, 1, IRON[2]);
    var fp = P(DMAST.x, DMAST.y, WH + 66); R(q, fp[0] + 3, fp[1], 24, 15, OUT); R(q, fp[0] + 4, fp[1] + 1, 22, 13, '#2f7a7a');
    R(q, fp[0] + 10, fp[1] + 6, 11, 4, GOLD); [[10, 3], [15, 2], [20, 3]].forEach(function (c2) { R(q, fp[0] + c2[0], fp[1] + c2[1], 1, 3, GOLD); });
    R(q, fp[0] + 26, fp[1] + 13, 1, 2, '#9ad8e8');                                 // even the flag drips
    LAUNDRY(q);
    DMASTPC = mp.c;
    var mrr = { x: base[0] - 6, y: top[1] + 20, w: 12, h: base[1] - top[1] - 20 };
    art.statics.push({ id: 'mast', x: mrr.x, y: mrr.y, w: mrr.w, h: mrr.h, texts: ['The mainmast. Carved into it: "WREN, AGE 10", "WREN, AGE 11", and much higher: "WREN, AGE 11 (ON GULLY)".'] });
    art.flagRect = { x: fp[0] + 2, y: fp[1] - 1, w: 27, h: 17 };
    art.statics.push({ id: 'flag', x: art.flagRect.x, y: art.flagRect.y, w: art.flagRect.w, h: art.flagRect.h, texts: ['The Duchess\'s flag: a gold crown on teal. It drips.'] });
    var np = mk(G.RW, G.RH); ell(np.g, ny[0], ny[1] + 6, 14, 5, OUT); ell(np.g, ny[0], ny[1] + 5, 13, 4, '#5a4a4a'); R(np.g, ny[0] - 13, ny[1] + 2, 26, 4, '#5a4a4a'); R(np.g, ny[0] - 14, ny[1] - 2, 28, 3, OUT); R(np.g, ny[0] - 13, ny[1] - 1, 26, 2, '#6a3a8a');
    np.g.globalCompositeOperation = 'destination-out'; ell(np.g, ny[0], ny[1] - 3, 12, 3, '#000'); np.g.globalCompositeOperation = 'source-over';
    DNESTPC = np.c; art.nestAt = ny;
    // ---- the parasol over the chaise (purple and teal stripes, a scalloped edge that drips)
    var pa = mk(G.RW, G.RH), pq = pa.g, pb = P(PARA.x, PARA.y, 0), ptop = P(PARA.x, PARA.y, 56);
    R(pq, pb[0] - 1, ptop[1], 2, pb[1] - ptop[1], '#3a2a30');
    var PRX = 30, PRY = 13, PCY = ptop[1] + 10;
    for (var yy = -PRY - 2; yy <= PRY + 3; yy++) for (var xx = -PRX - 2; xx <= PRX + 2; xx++) {
      var dd = Math.hypot(xx / PRX, yy / PRY); if (dd > 1.04) continue;
      var dome = Math.max(0, 1 - dd), hgt = Math.round(dome * 9), th = Math.atan2(yy / PRY, xx / PRX), sg = Math.floor((th + Math.PI + 0.2) / (Math.PI / 4)) % 2;
      var colr = sg ? '#7a46b0' : '#2f8a8a'; if (dd > 0.94) colr = OUT; else if (yy < -PRY * 0.3 && dd < 0.6) colr = sg ? '#9a6ad0' : '#4aaaa8'; else if (yy > PRY * 0.4) colr = sg ? '#5a2e86' : '#1f6a6a';
      R(pq, ptop[0] + xx, PCY + yy - hgt, 1, 1, colr);
    }
    for (i = 0; i < 18; i++) { var th2 = i / 18 * Math.PI * 2; if (Math.sin(th2) < -0.2) continue; ell(pq, ptop[0] + Math.cos(th2) * (PRX - 1), PCY + Math.sin(th2) * (PRY - 1) + 2, 2, 1, i % 2 ? '#5a2e86' : '#1f6a6a'); }
    R(pq, ptop[0] - 1, ptop[1] - 4, 2, 4, GOLD);
    PARAPC = pa.c; art.paraDrips = [[ptop[0] - 28, PCY + 3], [ptop[0] + 26, PCY + 5], [ptop[0] - 6, PCY + 14]];
    art.statics.push({ id: 'parasol', x: ptop[0] - 32, y: ptop[1] - 6, w: 64, h: 26, texts: ['A striped parasol, to keep off the sun. Also, unhelpfully, the sun.'] });
    DD = art; return art;
  }
  var DD_WINS = function () {
    return [{ wall: 'R', u0: 0, w: GEOM_DD.nx * 16, v0: RAIL, h: GEOM_DD.wh - RAIL, shape: 'full', pano: { hz: 0.62, moonX: 0.3 } },
            { wall: 'L', u0: 0, w: GEOM_DD.ny * 16, v0: RAIL, h: GEOM_DD.wh - RAIL, shape: 'full', pano: { hz: 0.62, shore: true, tempest: 0.66, moonX: 0.8, sunX: 0.7 } }];
  };
  function ddSkyFix(g, kind, G) {
    var top = SKY[kind][0], T = 0.28;
    poly(g, [P(0, 0, G.WH), P(G.NX, 0, G.WH), P(G.NX, -T, G.WH), P(-T, -T, G.WH), P(-T, G.NY, G.WH), P(0, G.NY, G.WH)], top);
    for (var z = RAIL; z <= G.WH; z++) { var c = mix(SKY[kind][1], top, Math.pow((z - RAIL) / (G.WH - RAIL), 0.8)); poly(g, [P(G.NX, 0, z), P(G.NX, -T, z), P(G.NX, -T, z + 1), P(G.NX, 0, z + 1)], c); poly(g, [P(0, G.NY, z), P(-T, G.NY, z), P(-T, G.NY, z + 1), P(0, G.NY, z + 1)], c); }
  }
  function ddMode(t) { var ph = duelPhase(t); return ph.after && ph.duel === 0 ? 'after' : (t >= 0.86 || t < 0.2) ? 'night' : 'day'; }
  function duchessHere(t) { return !(t >= 0.86 || t < 0.2); }
  function wrenNest(t) { return t >= 0.22 && t < 0.76 && ddMode(t) !== 'after'; }   // v32: shore leave in Velmarrow 0.76-0.86
  function crewAboard(t) { var RT = GW.RoadTrip; return !(RT && RT.crewAshore && RT.crewAshore(t)); }
  function wrenDeck(t) { return ddMode(t) === 'after'; }
  GW.Interior.addRoom(roomDef({
    key: 'duchess-deck', geom: GEOM_DD, title: 'Deck of the Slightly Damp Duchess', sub: 'Duchess Marisol Drenchwell\'s ship', subClosed: 'Night watch · lantern lit · still damp',
    paint: paintDD, overlays: winOverlays(GEOM_DD, DD_WINS(), 61, seaPano, ddSkyFix),
    closed: function (sc, t) { return t >= 0.86 || t < 0.2; },
    windowLine: function () { return 'The Purring Tempest, across the water. Someone over there is waving a paw rudely.'; },
    extraPeople: peopleOf([{ id: 'duchess-marisol', present: duchessHere, act: 'Drying (it is not working)' }, { id: 'gully-brack', present: crewAboard, act: 'Mopping' }, { id: 'wren-splash', present: function (t) { return wrenNest(t) || wrenDeck(t); }, act: 'On lookout' }]),
    build: function (sc, art) {
      ambience(sc, 'pirate-ship');
      var A = sc.A, T0 = 'gwi-ddeck-', cr = L.crisp, st = sc.pir2 = { t: 0, actors: [] };
      cr(sc, T0 + 'mast', DMASTPC); cr(sc, T0 + 'nest', DNESTPC); cr(sc, T0 + 'para', PARAPC);
      var md = 100 + (DMAST.x + DMAST.y) * 10;
      A(sc.add.image(0, 0, T0 + 'mast').setOrigin(0, 0).setDepth(md));
      cr(sc, T0 + 'wheel', art.wheelPiece); var wd = 100 + (9.1 + 4.2) * 10; A(sc.add.image(0, 0, T0 + 'wheel').setOrigin(0, 0).setDepth(wd));
      var pd = 100 + (PARA.x + PARA.y + 1.2) * 10; A(sc.add.image(0, 0, T0 + 'para').setOrigin(0, 0).setDepth(pd));
      st.boxes = [{ x0: DMAST.x - 0.3, y0: DMAST.y - 0.3, x1: DMAST.x + 0.3, y1: DMAST.y + 0.3, d: md }, { x0: 9.0, y0: 4.1, x1: 9.2, y1: 4.3, d: wd }];
      var RVC = (RV() && RV().CREW) || [];
      function lines(id, dflt) { var c = null; RVC.forEach(function (x) { if (x.id === id) c = x; }); return (c && c.lines) || dflt; }
      st.actors.push(makeActor(sc, { id: 'duchess-marisol', present: duchessHere, mode: ddMode, free: true, door: { at: [8.4, 6.15], from: 0, via: [[8.0, 5.45]] }, lines: lines('duchess-marisol', ['"I am not wet. I am DEWY."']),
        plans: {
          day: [{ x: 8.0, y: 4.3, face: 'right', anim: 'wave', dwell: [5000, 8000], act: 'At the helm, steering towards the sun (to dry)' }, { x: 6.6, y: 5.2 }, { x: 3.5, y: 4.4 }, { x: 2.3, y: 4.8, z: 9, anim: 'sit', dwell: [7000, 11000], act: 'Drying on her chaise. It is not working.' }, { x: 3.5, y: 4.4 }, { x: 6.6, y: 5.2 }],
          after: [{ x: 3.5, y: 4.4 }, { x: 2.3, y: 4.8, z: 9, anim: 'sit', dwell: [9e9, 9e9], act: 'Sulking under her parasol after the duel' }],
          night: [{ x: 8.0, y: 4.3, face: 'right', dwell: [9e9, 9e9], act: 'Asleep below' }]
        },
        chatter: ['"Puddle! Is it drier over THERE?"', '"Steer for the sun!"', '"Gully, my towel. A DRY one."'], chatterBy: { after: ['"We won. Technically. In spirit."', '"My HAT."', '"Goldmane will hear of this. Loudly."'] } }));
      st.actors.push(makeActor(sc, { id: 'gully-brack', present: crewAboard, listHere: crewAboard, listAct: 'Ashore in Velmarrow on shore leave', door: { at: [8.4, 6.15], from: 2, exits: [2, 3, 4], via: [[8.0, 5.45]] }, mode: ddMode, lines: lines('gully-brack', ['"Biscuit?"']), speed: 0.8,
        plans: {
          day: [{ x: 4.0, y: 1.9, anim: 'sweep', face: 'down', dwell: [5000, 8000], act: 'Mopping. The deck is winning.' }, { x: 7.4, y: 2.1, anim: 'sweep', face: 'down', dwell: [4000, 7000], act: 'Mopping round the cannons, gently' }, { x: 7.0, y: 3.6 }, { x: 6.4, y: 5.9, anim: 'sweep', face: 'left', dwell: [4000, 7000], act: 'Wringing out the mop. Into the sea. It comes back.' }, { x: 6.6, y: 3.9 }, { x: 6.0, y: 2.0 }],
          after: [{ x: 4.0, y: 1.9 }, { x: 6.2, y: 1.9, anim: 'sweep', face: 'up', dwell: [5000, 8000], act: 'Sweeping up after the duel (mostly socks)' }, { x: 3.9, y: 1.9, anim: 'sweep', face: 'up', dwell: [5000, 8000], act: 'Telling the cannons they did their best' }],
          night: [{ x: 6.0, y: 2.0 }, { x: 7.0, y: 3.6 }, { x: 8.0, y: 4.3, face: 'right', anim: 'idle', dwell: [9e9, 9e9], act: 'On night watch, humming to the cannons' }]   // v31.2: round the mast's north side first
        },
        pingpong: false, chatter: ['"Mmm-hmm-hmm."', '"Wet again. Lovely."', '"There, there, cannon."'] }));
      st.actors.push(makeActor(sc, { id: 'wren-splash', present: wrenDeck, door: { at: [DMAST.x + 0.6, DMAST.y + 0.5], from: 0, via: [] }, listHere: function (t) { return wrenNest(t) || wrenDeck(t); }, listAct: 'On lookout in the crow\'s nest', mode: ddMode, lines: lines('wren-splash', ['"I am nearly an adult."']), speed: 1.3,
        plans: { after: [{ x: 8.7, y: 1.8, anim: 'wave', face: 'down', dwell: [9e9, 9e9], act: 'Waving rudely across the water at Pip' }], day: [{ x: 8.7, y: 1.8, anim: 'wave', face: 'down', dwell: [9e9, 9e9], act: 'Waving rudely at Pip' }], night: [{ x: 8.7, y: 1.8, dwell: [9e9, 9e9], act: 'Asleep below' }] },
        chatter: ['"PIP! YOUR AIM IS TERRIBLE!"', '"Ha!"'] }));
      // Puddle up in the crow's nest by day (drawn between the mast piece and the nest lip)
      var ny = art.nestAt, wk = crewKey(sc, 'wren-splash');
      st.wren = A(sc.add.image(ny[0] + 2, ny[1] + 3, wk, 'idle-down-0').setOrigin(0.5, 1).setDepth(md + 0.2)); st.wrenKey = wk;
      A(sc.add.image(0, 0, T0 + 'nest').setOrigin(0, 0).setDepth(md + 0.3));
      actorHit(sc, st.actors);
      var WREN_NEST = ['Puddle, from the crow\'s nest: "I can see the Tempest\'s lookout! He is looking at a CLOUD!"', '"Ahoy below!" shouts Puddle. A drip lands on your head. "Sorry! That was the sail!"'];
      sc.dyn.push(function (ax, ay) { var im = st.wren; if (!im.visible || im.alpha < 0.5) return null; if (Math.abs(ax - im.x) < 9 && ay > im.y - 30 && ay < im.y + 6) return { kind: 'static', s: { x: im.x - 9, y: im.y - 30, w: 18, h: 34, kind: 'velda', texts: WREN_NEST, info: function () { var c = crewInfo('wren-splash'); return { name: c.name, role: c.role, activity: 'On lookout in the crow\'s nest' }; } } }; return null; });
      // drips off the parasol and the rigging
      var dk = 'gwi-ddeck-drip'; if (!sc.textures.exists(dk)) { var dc = mk(2, 3); R(dc.g, 0, 0, 2, 3, '#9ad8e8'); R(dc.g, 0, 0, 1, 1, '#e8fcff'); L.crisp(sc, dk, dc.c); }
      st.drips = art.paraDrips.concat([[art.nestAt[0] - 10, art.nestAt[1] + 8], [art.nestAt[0] + 9, art.nestAt[1] + 9]]).map(function (q, i2) { return { x: q[0], y: q[1], ph: i2 * 0.37, img: A(sc.add.image(q[0], q[1], dk).setDepth(pd + 1)) }; });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.pir2; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt; st.actors.forEach(function (a) { tickActor(sc, a, dt, t, time, st.boxes); });
      var up = wrenNest(t); st.wren.setVisible(up).setAlpha(up ? 1 : 0);
      var pf = Math.floor(time / 1700) % 7 === 0 ? 'wave-' + (Math.floor(time / 140) % 4) : 'idle-down-' + (Math.floor(time / 330) % 2);
      st.wren.setFrame(hasFrame(sc, st.wrenKey, pf) ? pf : 'idle-down-0');
      st.drips.forEach(function (d) { var u = ((time / 1100 + d.ph) % 1); d.img.setPosition(d.x, d.y + u * u * 40).setAlpha(u < 0.85 ? 0.9 : (1 - u) * 6); });
    }
  }));

  // =================================================================== 2 + 3. THE WRECK DIVES
  var GEOM_DV = { nx: 9, ny: 7, wh: 120 };
  function sandFloor(seed) {
    return function (ix, iy, x, y) {
      var rip = Math.sin(ix * 3.1 + iy * 1.3 + Math.sin(iy * 2.1) * 0.8), c = rip > 0.55 ? '#a8b8a0' : rip < -0.7 ? '#7a9488' : '#93a896';
      var hh = ((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) >>> 0;
      if (hh % 257 === 0) c = '#e8e0d0'; else if (hh % 389 === 0) c = '#c87a7a'; else if (hh % 97 === 0) c = mix(c, '#5a7068', 0.4);   // shells, pebbles
      var ed = Math.min(ix, iy); if (ed < 0.5) c = mix(c, '#3a5450', (0.5 - ed) * 1.2);
      return c;
    };
  }
  function hullWall(holes) {                           // the wreck's own planking, broken open; holes are painted dark (the overlay fills them)
    return function (F, D, len, lit, r2) {
      var G = L.G(), WH = G.WH, side = lit ? 'R' : 'L';
      F(0, 0, len, WH, D('#24403e'));
      for (var v = 0; v < WH; v += 6) { F(0, v, len, 5, D(((v / 6) % 2) ? '#3a524a' : '#34504a')); F(0, v + 5, len, 1, D('#1a2e2c')); }
      for (var u = 0; u < len; u += 26) { F(u, 0, 4, WH, D('#4a3a2a')); F(u, 0, 1, WH, D('#6a5a44')); }                          // ribs
      for (var k = 0; k < len * WH / 60; k++) { var x = r2() * len | 0, y = r2() * WH | 0; F(x, y, 2, 1, D(r2() < 0.5 ? '#5a8a5a' : '#2a4a3a')); }   // weed and barnacles
      holes.filter(function (h) { return h.wall === side; }).forEach(function (h) {
        for (var uu = 0; uu < h.w; uu++) { var tj = h.jag(uu), bj = h.jagB ? h.jagB(uu) : 0; F(h.u0 + uu, h.v0 + bj, 1, h.h - tj - bj, D('#0a1e2a')); F(h.u0 + uu, h.v0 + h.h - tj, 1, 1, D('#6a5a44')); F(h.u0 + uu, h.v0 + bj - 1, 1, 1, D('#6a5a44')); }
      });
      return null;
    };
  }
  function jagFn(seed, amp) { return function (u) { return Math.round(Math.abs(Math.sin(u * 0.7 + seed) * amp + Math.sin(u * 1.9 + seed * 2) * amp * 0.5)); }; }
  function godRays(seed) {
    return function (g, G) {
      var r = rng(seed);
      for (var i = 0; i < 5; i++) {
        var x0 = G.OX - 120 + r() * 240, w0 = 6 + r() * 10, dx = 60 + r() * 30;
        var gr = g.createLinearGradient(0, 0, 0, G.RH); gr.addColorStop(0, 'rgba(230,255,250,0.75)'); gr.addColorStop(0.8, 'rgba(200,250,240,0.15)'); gr.addColorStop(1, 'rgba(200,250,240,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + w0, 0); g.lineTo(x0 + w0 - dx + w0 * 2, G.RH); g.lineTo(x0 - dx, G.RH); g.closePath(); g.fill();
      }
      g.globalCompositeOperation = 'destination-in'; g.fillStyle = '#fff'; g.beginPath(); G.OUTLINE.forEach(function (q, j) { if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
    };
  }
  function seaweedFrames(h, seed) {                  // a kelp frond, 4 sway frames, 10 x h
    var c = mk(40, h), r = rng(seed);
    for (var f = 0; f < 4; f++) for (var y = 0; y < h; y++) { var k = y / h, sw = Math.round(Math.sin(k * 3.2 + f * Math.PI / 2) * 3 * k); R(c.g, f * 10 + 4 + sw, h - 1 - y, 2, 1, y % 7 === 3 ? '#5ab06a' : '#3a8a50'); if (y % 9 === 4) R(c.g, f * 10 + 6 + sw, h - 1 - y, 2, 1, '#6ac07a'); void r; }
    return c.c;
  }
  function fishSheet() {                             // 2 frames, 8 x 5, a little silver fish
    var c = mk(16, 5); [0, 1].forEach(function (f) { var o = f * 8; R(c.g, o + 1, 1, 5, 3, '#c8dce8'); R(c.g, o + 2, 1, 3, 1, '#e8f4fc'); R(c.g, o + 5, 2, 1, 1, '#1a2a3a'); R(c.g, o, f ? 0 : 1, 1, f ? 2 : 3, '#8aa4b8'); R(c.g, o + 6, 2, 2, 1, '#8aa4b8'); }); return c.c;
  }
  function bubbleTex() { var c = mk(4, 4); R(c.g, 1, 0, 2, 4, '#d8f8ff'); R(c.g, 0, 1, 4, 2, '#d8f8ff'); R(c.g, 1, 1, 2, 2, '#7ac8d8'); R(c.g, 1, 1, 1, 1, '#ffffff'); return c.c; }
  function eelSheet() {                              // the lantern eel: 3 wiggle frames 22 x 10, a glowing lure on its head
    var c = mk(66, 10);
    for (var f = 0; f < 3; f++) for (var x = 0; x < 18; x++) { var y = 5 + Math.round(Math.sin(x * 0.55 + f * 2.1) * 2 * (x / 18)); R(c.g, f * 22 + 20 - x, y - 1, 1, 3, x < 3 ? '#4a6a7a' : '#2a4a5a'); R(c.g, f * 22 + 20 - x, y - 1, 1, 1, '#6a9aaa'); }
    for (f = 0; f < 3; f++) { R(c.g, f * 22 + 19, 3, 1, 1, '#0a1a20'); R(c.g, f * 22 + 20, 1, 1, 2, '#3a5a6a'); R(c.g, f * 22 + 20, 0, 2, 2, '#bfffe8'); }
    return c.c;
  }
  function seahorseSheet() {                         // 2 frames 10 x 16, a seahorse in a tiny admiral's hat, on guard
    var c = mk(20, 16);
    [0, 1].forEach(function (f) {
      var o = f * 10, b = f;
      R(c.g, o + 3, 4 + b, 3, 8, '#e8a040'); R(c.g, o + 4, 3 + b, 3, 2, '#e8a040'); R(c.g, o + 6, 4 + b, 2, 1, '#e8a040'); R(c.g, o + 5, 3 + b, 1, 1, '#1a1a2a');
      R(c.g, o + 2, 11 + b, 2, 2, '#e8a040'); R(c.g, o + 3, 13 + b, 2, 1, '#c88030'); R(c.g, o + 4, 13 + b, 1, 2, '#c88030');
      R(c.g, o + 2, 6 + b, 1, 4, '#f8c870'); R(c.g, o + 6, 6 + b, 1, 2, '#c88030');
      R(c.g, o + 2, 1 + b, 6, 2, '#2a2a5a'); R(c.g, o + 4, 0 + b, 2, 1, '#2a2a5a'); R(c.g, o + 4, 1 + b, 1, 1, GOLD);
    });
    var W = 20, H = 16, id = c.g.getImageData(0, 0, W, H), d = id.data, hit = [];
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { if (d[(y * W + x) * 4 + 3]) continue; var fx = x % 10; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (q) { var X = x + q[0], Y = y + q[1]; return X >= 0 && Y >= 0 && X < W && Y < H && (X % 10 === fx + q[0]) && d[(Y * W + X) * 4 + 3]; })) hit.push([x, y]); }
    hit.forEach(function (q) { R(c.g, q[0], q[1], 1, 1, '#3a2a3a'); });
    return c.c;
  }
  var EEL_LINES = ['A lantern eel, hanging in the dark with a little light on its head. It is reading. It does not want to be disturbed.', 'The lantern eel blinks its lure twice, politely, which means "the exit is that way" or possibly "you are standing on my sofa".'];
  var HORSE_LINES = ['A seahorse in a tiny admiral\'s hat, standing guard. Over what, it will not say. It salutes with a fin.', 'The seahorse sentry has been on duty since this ship sank. Nobody told it the war was a game of cards.'];
  // ---- v29: more life in the wrecks. A hermit crab in a teacup, a pufferfish, a shy octopus, a jellyfish in the light,
  //      a slow starfish, and a second school of tiny fish that turns all at once. All original pixel art.
  function crabSheet() {                             // 2 frames, 14 x 10: a white teacup with a blue band, a crab's legs and eye-stalks poking out
    var c = mk(28, 10), g = c.g, f, o;
    for (f = 0; f < 2; f++) {
      o = f * 14;
      R(g, o + 2, 3, 9, 6, '#2a2a3a'); R(g, o + 3, 3, 7, 5, '#f4f0e8'); R(g, o + 3, 5, 7, 1, '#3a6ab0'); R(g, o + 3, 3, 7, 1, '#ffffff'); R(g, o + 10, 4, 2, 3, '#2a2a3a'); R(g, o + 11, 5, 1, 1, '#f4f0e8');   // the cup and its handle
      R(g, o + 4, 1, 1, 2, '#c8503a'); R(g, o + 7, 1, 1, 2, '#c8503a'); R(g, o + 4, 0, 1, 1, '#1a1a20'); R(g, o + 7, 0, 1, 1, '#1a1a20');                                        // eye-stalks
      [[1, 8], [3, 9], [9, 9], [11, 8]].forEach(function (l, i) { R(g, o + l[0] + ((i + f) % 2), l[1], 1, 1, '#c8503a'); });                                                   // scuttling legs
      R(g, o + 0, 6 - f, 2, 2, '#d8603a'); R(g, o + 12, 6 - (1 - f), 2, 2, '#d8603a');                                                                                       // claws
    }
    return c.c;
  }
  function pufferSheet() {                           // 2 frames, 16 x 14: calm, and puffed into a spiky ball
    var c = mk(32, 14), g = c.g;
    // calm
    R(g, 3, 4, 9, 6, '#2a2a3a'); R(g, 4, 5, 7, 4, '#e0c060'); R(g, 4, 8, 7, 1, '#f4f0d8'); R(g, 1, 5, 2, 4, '#c8a040'); R(g, 9, 5, 1, 1, '#1a1a20'); R(g, 11, 7, 1, 1, '#c85a5a');
    // puffed
    for (var y = -5; y <= 5; y++) { var w = Math.round(Math.sqrt(36 - y * y)); R(g, 24 - w, 7 + y, w * 2, 1, '#2a2a3a'); if (Math.abs(y) < 5) R(g, 25 - w, 7 + y, w * 2 - 2, 1, y > 2 ? '#f4f0d8' : '#e0c060'); }
    [[18, 2], [24, 0], [30, 2], [17, 8], [31, 8], [20, 12], [28, 12]].forEach(function (s) { R(g, s[0], s[1], 1, 2, '#8a6a20'); });
    R(g, 27, 5, 1, 1, '#1a1a20'); R(g, 29, 7, 2, 1, '#c85a5a');
    return c.c;
  }
  function octoSheet() {                             // 2 frames, 16 x 14: just the eyes peeking over the edge, then head and arms
    var c = mk(32, 14), g = c.g;
    // peeking: the top of the head and two eyes
    R(g, 4, 8, 8, 6, '#2a2a3a'); R(g, 5, 9, 6, 5, '#c8607a'); R(g, 5, 10, 2, 2, '#ffffff'); R(g, 9, 10, 2, 2, '#ffffff'); R(g, 6, 11, 1, 1, '#1a1a20'); R(g, 10, 11, 1, 1, '#1a1a20');
    // out: head, eyes, curling arms
    R(g, 20, 1, 8, 7, '#2a2a3a'); R(g, 21, 2, 6, 6, '#c8607a'); R(g, 22, 2, 2, 1, '#e8a0b0'); R(g, 21, 4, 2, 2, '#ffffff'); R(g, 25, 4, 2, 2, '#ffffff'); R(g, 22, 5, 1, 1, '#1a1a20'); R(g, 26, 5, 1, 1, '#1a1a20');
    [[17, 9], [19, 11], [22, 12], [25, 12], [28, 11], [30, 9]].forEach(function (a, i) { R(g, a[0], a[1], 2, 2, '#b8506a'); R(g, 20 + i, 8, 1, a[1] - 7, '#b8506a'); });
    return c.c;
  }
  function jellySheet() {                            // 2 frames, 10 x 16: a glassy bell that pulses, trailing threads
    var c = mk(20, 16), g = c.g, f, o;
    for (f = 0; f < 2; f++) {
      o = f * 10; var w = f ? 4 : 5;
      for (var y = 0; y < 5; y++) { var ww = Math.round(w * Math.sqrt(1 - Math.pow((4 - y) / 5, 2))); R(g, o + 5 - ww, y + 1, ww * 2, 1, y === 0 ? '#e8d8ff' : 'rgba(200,170,255,0.85)'); }
      R(g, o + 5 - w, 6, w * 2, 1, '#a888e8'); R(g, o + 4, 2, 2, 2, '#f4ecff');
      for (var t = 0; t < 4; t++) for (var k = 0; k < 8; k++) R(g, o + 2 + t * 2 + Math.round(Math.sin(k * 0.8 + f * 2 + t) * 0.6), 7 + k, 1, 1, 'rgba(220,200,255,0.7)');
    }
    return c.c;
  }
  function starTex() { var c = mk(9, 9), g = c.g; [[4, 0], [4, 1], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3], [5, 3], [6, 3], [7, 3], [8, 3], [3, 4], [4, 4], [5, 4], [2, 5], [6, 5], [1, 6], [7, 6], [1, 7], [7, 7], [4, 3]].forEach(function (p) { R(g, p[0], p[1], 1, 1, '#e8803a'); }); R(g, 4, 3, 1, 1, '#f8c070'); R(g, 4, 4, 1, 1, '#c85a2a'); return c.c; }
  function inkTex() {                                // a dark ink cloud with a smiley face in it
    var c = mk(30, 24), g = c.g;
    [[15, 12, 13, 10], [8, 9, 7, 6], [22, 8, 7, 6], [10, 16, 7, 6], [21, 16, 7, 6]].forEach(function (e) { ell(g, e[0], e[1], e[2], e[3], 'rgba(30,20,50,0.82)'); });
    R(g, 10, 8, 2, 3, '#e8f4ff'); R(g, 18, 8, 2, 3, '#e8f4ff'); R(g, 9, 14, 1, 1, '#e8f4ff'); R(g, 10, 15, 1, 1, '#e8f4ff'); R(g, 11, 16, 8, 1, '#e8f4ff'); R(g, 19, 15, 1, 1, '#e8f4ff'); R(g, 20, 14, 1, 1, '#e8f4ff');
    return c.c;
  }
  var CRAB_LINES = ['A hermit crab living in a teacup. Fine bone china, blue band. It says the teacup chose it.', 'The teacup crab scuttles sideways, sloshing nothing. It has never once been offered tea. It lives in hope.'];
  var PUFF_LINES = ['A pufferfish. You tapped it. It is now a spiky ball and it is not happy about it.', 'The pufferfish deflates with a sigh like a tiny accordion, and glares at you.'];
  var OCTO_LINES = ['Two eyes peek over the edge, then duck back down. Something with a lot of arms is being very shy.', 'The octopus peeks again. It waves one arm, then remembers it is shy.'];
  var JELLY_LINES = ['A jellyfish drifting up through the light, glowing faintly. It has no plans and it is very good at them.'];
  var STAR_LINES = ['A starfish, crossing the sand. It set out last week. It is nearly a hand-span along.', 'The starfish pauses to consider where it is going. It considers for some time.'];
  function critterBuild(sc, o) {
    var A = sc.A, cr = L.crisp, st = sc.dive, T0 = 'gwi-dive-', c = o.cr; if (!c) return;
    if (!sc.textures.exists(T0 + 'crab')) sc.frames(cr(sc, T0 + 'crab', crabSheet()), 2, 14, 10);
    if (!sc.textures.exists(T0 + 'puff')) sc.frames(cr(sc, T0 + 'puff', pufferSheet()), 2, 16, 14);
    if (!sc.textures.exists(T0 + 'octo')) sc.frames(cr(sc, T0 + 'octo', octoSheet()), 2, 16, 14);
    if (!sc.textures.exists(T0 + 'jelly')) sc.frames(cr(sc, T0 + 'jelly', jellySheet()), 2, 10, 16);
    if (!sc.textures.exists(T0 + 'star')) cr(sc, T0 + 'star', starTex());
    if (!sc.textures.exists(T0 + 'ink')) cr(sc, T0 + 'ink', inkTex());
    if (!sc.textures.exists(T0 + 'tiny')) { var tc = mk(4, 2); R(tc.g, 0, 0, 3, 2, '#e8f0f8'); R(tc.g, 3, 0, 1, 2, '#a8c0d0'); cr(sc, T0 + 'tiny', tc.c); }
    var cb = st.crab = { a: c.crab[0], b: c.crab[1], y: c.crab[2], x: c.crab[0], dir: 1, wait: 0 };
    cb.img = A(sc.add.image(0, 0, T0 + 'crab', 'f0').setOrigin(0.5, 1));
    var pp = P(c.puff[0], c.puff[1], c.puff[2]); st.puff = { x: pp[0], y: pp[1], t: 0, img: A(sc.add.image(pp[0], pp[1], T0 + 'puff', 'f0').setDepth(3990)) };
    st.octo = null; st.ink = null;
    if (c.octo) {                                                // the stern only: the Wreck Octopus lives there (the bow's helmet already has a lodger)
      var op = P(c.octo[0], c.octo[1], c.octo[2] || 0); st.octo = { x: op[0], y: op[1], t: 0, peek: 0, taps: 0, img: A(sc.add.image(op[0], op[1], T0 + 'octo', 'f0').setOrigin(0.5, 1).setDepth(c.octo[3] || 100 + (c.octo[0] + c.octo[1]) * 10 - 1)) };
      st.ink = { t: 0, img: A(sc.add.image(op[0], op[1] - 30, T0 + 'ink').setDepth(3995).setAlpha(0)) };
    }
    st.jelly = { ix: c.jelly[0], iy: c.jelly[1], img: A(sc.add.image(0, 0, T0 + 'jelly', 'f0').setDepth(3980).setAlpha(0.9)) };
    st.star = { a: [c.star[0], c.star[1]], b: [c.star[2], c.star[3]], img: A(sc.add.image(0, 0, T0 + 'star').setOrigin(0.5, 0.6)) };
    st.tiny = []; st.tinyDir = 1; st.tinyT = 3000; st.tinyC = P(c.tiny[0], c.tiny[1], c.tiny[2]);
    for (var i = 0; i < 14; i++) st.tiny.push({ img: A(sc.add.image(0, 0, T0 + 'tiny').setDepth(4005)), dx: (i % 5) * 6 - 12 + (i % 2) * 2, dy: Math.floor(i / 5) * 4 - 4 + (i % 3) });
    st.tinyX = 0;
    sc.dyn.push(function (ax, ay) {
      var k = st.crab.img; if (Math.abs(ax - k.x) < 9 && ay > k.y - 11 && ay < k.y + 1) return { kind: 'static', s: { x: k.x - 9, y: k.y - 11, w: 18, h: 12, texts: CRAB_LINES, fn: function () { L.sight('teacup-crab'); st.crab.wait = 2500; } } };
      var pf = st.puff.img; if (Math.abs(ax - pf.x) < 9 && Math.abs(ay - pf.y) < 8) return { kind: 'static', s: { x: pf.x - 9, y: pf.y - 8, w: 18, h: 16, texts: PUFF_LINES, i: st.puff.t > 0 ? 1 : 0, fn: function () { L.sight('puff-pufferfish'); st.puff.t = 3500; } } };
      var oc = st.octo && st.octo.img; if (oc && oc.alpha > 0.4 && Math.abs(ax - oc.x) < 9 && ay > oc.y - 15 && ay < oc.y + 1) return { kind: 'static', s: { x: oc.x - 9, y: oc.y - 15, w: 18, h: 16, texts: OCTO_LINES, fn: function () { L.sight('wreck-octopus'); octoTap(sc); } } };
      var jf = st.jelly.img; if (Math.abs(ax - jf.x) < 7 && ay > jf.y - 9 && ay < jf.y + 9) return { kind: 'static', s: { x: jf.x - 7, y: jf.y - 9, w: 14, h: 18, texts: JELLY_LINES, fn: function () { L.sight('light-jelly'); } } };
      var sf = st.star.img; if (Math.abs(ax - sf.x) < 7 && Math.abs(ay - sf.y) < 6) return { kind: 'static', s: { x: sf.x - 7, y: sf.y - 6, w: 14, h: 12, texts: STAR_LINES, fn: function () { L.sight('slow-starfish'); } } };
      return null;
    });
  }
  function octoTap(sc) {
    var oc = sc.dive.octo; oc.taps++; oc.peek = 2600;
    if (oc.taps >= 3) { oc.taps = 0; sc.dive.ink.t = 5000; L.sfx('splash'); if (sc.findEgg) sc.findEgg('dive-octopus-ink'); }
  }
  function critterTick(sc, dt, t, time, nt) {
    var st = sc.dive; if (!st.crab) return;
    // the teacup crab: scuttles sideways along its stretch of sand, pausing now and then
    var cb = st.crab; if (cb.wait > 0) cb.wait -= dt; else { cb.x += cb.dir * dt * 0.00018; if (cb.x > cb.b) { cb.x = cb.b; cb.dir = -1; cb.wait = 1800; } if (cb.x < cb.a) { cb.x = cb.a; cb.dir = 1; cb.wait = 1800; } }
    var cp = P(cb.x, cb.y, 0); cb.img.setPosition(Math.round(cp[0]), Math.round(cp[1])).setDepth(100 + (cb.x + cb.y) * 10 + 1).setFrame(cb.wait > 0 ? 'f0' : 'f' + (Math.floor(time / 180) % 2));
    if (!cb.seen) { cb.seen = 0; } cb.seen += dt; if (cb.seen > 4000) L.sight('teacup-crab');
    // the pufferfish: bobs, puffs when tapped
    var pf = st.puff; if (pf.t > 0) pf.t -= dt;
    pf.img.setPosition(Math.round(pf.x + Math.sin(time * 0.0006) * 14), Math.round(pf.y + Math.sin(time * 0.0011) * 4)).setFrame(pf.t > 0 ? 'f1' : 'f0').setFlipX(Math.cos(time * 0.0006) < 0);
    // the octopus: peeks over its hiding place every so often, longer after a tap
    var oc = st.octo;
    if (oc) {
      oc.t += dt; if (oc.peek > 0) oc.peek -= dt;
      var cyc = (oc.t % 9000) / 9000, up = oc.peek > 0 ? 1 : cyc < 0.18 ? Math.sin(cyc / 0.18 * Math.PI) : 0;
      oc.img.setPosition(oc.x, Math.round(oc.y + (1 - up) * 8)).setAlpha(up > 0.05 ? 1 : 0).setFrame(oc.peek > 0 ? 'f1' : 'f0');
      var ink = st.ink; if (ink.t > 0) { ink.t -= dt; ink.img.setPosition(oc.x, Math.round(oc.y - 34 - (5000 - ink.t) * 0.004)).setAlpha(Math.min(1, ink.t / 1200)); } else ink.img.setAlpha(0);
    }
    // the jellyfish: drifts up through the room and starts again from the sand, brighter at night
    var jf = st.jelly, q = (time * 0.00004) % 1, jp = P(jf.ix + Math.sin(q * 6.28) * 0.4, jf.iy, 10 + q * 95);
    jf.img.setPosition(Math.round(jp[0]), Math.round(jp[1])).setFrame('f' + (Math.floor(time / 500) % 2)).setAlpha((q < 0.08 ? q / 0.08 : q > 0.9 ? (1 - q) / 0.1 : 1) * (0.7 + 0.3 * nt.night));
    // the starfish: a hand-span a week (here, very slowly, there and back)
    var sk = 0.5 - 0.5 * Math.cos(time * 0.00005), sx = st.star.a[0] + (st.star.b[0] - st.star.a[0]) * sk, sy = st.star.a[1] + (st.star.b[1] - st.star.a[1]) * sk, sp = P(sx, sy, 0);
    st.star.img.setPosition(Math.round(sp[0]), Math.round(sp[1])).setDepth(100 + (sx + sy) * 10);
    // the tiny school: drifts one way, then every few seconds the whole school turns at once
    st.tinyT -= dt; if (st.tinyT <= 0) { st.tinyT = 2500 + Math.random() * 2500; st.tinyDir = -st.tinyDir; }
    st.tinyX += st.tinyDir * dt * 0.012; st.tinyX = Math.max(-40, Math.min(40, st.tinyX));
    st.tiny.forEach(function (f, i) { f.img.setPosition(Math.round(st.tinyC[0] + st.tinyX + f.dx), Math.round(st.tinyC[1] + f.dy + Math.sin(time * 0.003 + i) * 1.2)).setFlipX(st.tinyDir < 0); });
  }
  // shared build for both dive rooms: kelp, fish, bubbles, the eel by night and the seahorse by day
  function diveBuild(sc, art, o) {
    ambience(sc, 'underwater');
    var A = sc.A, cr = L.crisp, st = sc.dive = { t: 0, fish: [], bubbles: [], kelp: [] }, T0 = 'gwi-dive-';
    if (!sc.textures.exists(T0 + 'kelp')) sc.frames(cr(sc, T0 + 'kelp', seaweedFrames(44, 3)), 4, 10, 44);
    if (!sc.textures.exists(T0 + 'fish')) sc.frames(cr(sc, T0 + 'fish', fishSheet()), 2, 8, 5);
    if (!sc.textures.exists(T0 + 'bub')) cr(sc, T0 + 'bub', bubbleTex());
    if (!sc.textures.exists(T0 + 'eel')) sc.frames(cr(sc, T0 + 'eel', eelSheet()), 3, 22, 10);
    if (!sc.textures.exists(T0 + 'horse')) sc.frames(cr(sc, T0 + 'horse', seahorseSheet()), 2, 10, 16);
    o.kelp.forEach(function (k, i) { var p = P(k[0], k[1], 0); st.kelp.push({ img: A(sc.add.image(p[0], p[1] + 1, T0 + 'kelp', 'f0').setOrigin(0.5, 1).setDepth(100 + (k[0] + k[1]) * 10)), ph: i * 0.7 }); });
    for (var i = 0; i < 9; i++) st.fish.push({ img: A(sc.add.image(0, 0, T0 + 'fish', 'f0').setOrigin(0.5, 0.5).setDepth(4000)), ph: i * 0.42, dx: (i % 3) * 7 - 7, dy: Math.floor(i / 3) * 5 - 5 });
    for (i = 0; i < 10; i++) st.bubbles.push({ img: A(sc.add.image(0, 0, T0 + 'bub').setDepth(4100)), src: o.vents[i % o.vents.length], ph: i / 10, sp: 0.8 + (i % 4) * 0.15 });
    var ep = P(o.eel[0], o.eel[1], o.eel[2]); st.eel = { img: A(sc.add.image(ep[0], ep[1], T0 + 'eel', 'f0').setDepth(3900)), x: ep[0], y: ep[1], seen: 0 };
    var hp = P(o.horse[0], o.horse[1], o.horse[2]); st.horse = { img: A(sc.add.image(hp[0], hp[1], T0 + 'horse', 'f0').setOrigin(0.5, 1).setDepth(100 + (o.horse[0] + o.horse[1]) * 10 + 2)), x: hp[0], y: hp[1], seen: 0 };
    sc.dyn.push(function (ax, ay) {
      var e = st.eel; if (e.img.alpha > 0.5 && Math.abs(ax - e.img.x) < 13 && Math.abs(ay - e.img.y) < 8) return { kind: 'static', s: { x: e.img.x - 13, y: e.img.y - 8, w: 26, h: 16, texts: EEL_LINES, fn: function () { L.sight('lantern-eel'); } } };
      var h = st.horse; if (h.img.alpha > 0.5 && Math.abs(ax - h.img.x) < 9 && ay > h.img.y - 34 && ay < h.img.y + 2) return { kind: 'static', s: { x: h.img.x - 9, y: h.img.y - 34, w: 18, h: 36, texts: HORSE_LINES, fn: function () { L.sight('seahorse-sentry'); } } };
      return null;
    });
    // the water itself: a cool tint over everything, and caustic light rippling on the sand by day
    var G = L.G(), key = T0 + 'tint-' + G.NX + 'x' + G.NY;
    if (!sc.textures.exists(key)) {
      var tc = mk(G.RW, G.RH), tg = tc.g, gr = tg.createLinearGradient(0, 0, 0, G.RH);
      gr.addColorStop(0, 'rgba(150,240,235,0.20)'); gr.addColorStop(0.55, 'rgba(40,150,170,0.22)'); gr.addColorStop(1, 'rgba(10,70,110,0.30)');
      tg.fillStyle = gr; tg.fillRect(0, 0, G.RW, G.RH);
      tg.globalCompositeOperation = 'destination-in'; tg.fillStyle = '#fff'; tg.beginPath(); G.OUTLINE.forEach(function (q, j) { if (j) tg.lineTo(q[0], q[1]); else tg.moveTo(q[0], q[1]); }); tg.closePath(); tg.fill();
      cr(sc, key, tc.c);
      var cc = mk(G.RW * 2, G.RH), cg = cc.g, rr2 = rng(77);
      for (var f = 0; f < 2; f++) for (var n = 0; n < 70; n++) {
        var ix = rr2() * G.NX, iy = rr2() * G.NY, p0 = P(ix, iy, 0), len = 4 + (rr2() * 6 | 0), ph = rr2() * 6;
        for (var k = 0; k < len; k++) R(cg, f * G.RW + p0[0] + k, p0[1] + Math.round(Math.sin(k * 0.8 + ph + f * 2) * 1.5), 1, 1, 'rgba(220,255,250,0.55)');
      }
      var ct = cr(sc, key + '-c', cc.c); if (ct && ct.add && !(ct.has && ct.has('f0'))) { ct.add('f0', 0, 0, 0, G.RW, G.RH); ct.add('f1', 0, G.RW, 0, G.RW, G.RH); }
    }
    st.tint = A(sc.add.image(0, 0, key).setOrigin(0, 0).setDepth(3950));
    st.caus = A(sc.add.image(0, 0, key + '-c', 'f0').setOrigin(0, 0).setDepth(96).setBlendMode(window.Phaser && Phaser.BlendModes ? Phaser.BlendModes.ADD : 1));
    if (!sc.textures.exists(T0 + 'lure')) { var lc = mk(24, 24); halo(lc.g, 12, 12, 11, '#9ff0e0', 0.8); cr(sc, T0 + 'lure', lc.c); }
    st.lure = A(sc.add.image(0, 0, T0 + 'lure').setDepth(3960).setBlendMode(window.Phaser && Phaser.BlendModes ? Phaser.BlendModes.ADD : 1));
    st.o = o;
    critterBuild(sc, o);                                         // v29
    if (o.cr && st.octo) sc.art.eggs['dive-octopus-ink'] = { sx: st.octo.x + 10, sy: st.octo.y - 14 };
  }
  function diveTick(sc, dt, t, time) {
    var st = sc.dive; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
    var nt = L.nightOf(t), o = st.o, G = L.G();
    st.kelp.forEach(function (k) { k.img.setFrame('f' + (Math.floor(time / 380 + k.ph * 4) % 4)); });
    // the school: a slow loop round the room, each fish a little behind its neighbour
    var u = time * 0.00012, cx = G.OX + Math.sin(u * 2 * Math.PI) * 70, cy = G.OY + 20 + Math.sin(u * 4 * Math.PI) * 18 - 30, vx = Math.cos(u * 2 * Math.PI);
    st.fish.forEach(function (f) { var w = Math.sin(time * 0.004 + f.ph * 6) * 2; f.img.setPosition(Math.round(cx + f.dx + Math.sin(f.ph * 9) * 4), Math.round(cy + f.dy + w)).setFlipX(vx < 0).setFrame('f' + (Math.floor(time / 160 + f.ph * 3) % 2)).setAlpha(1 - 0.45 * nt.night); });
    st.bubbles.forEach(function (b) { var p = P(b.src[0], b.src[1], b.src[2] || 0), q = ((time * 0.00025 * b.sp + b.ph) % 1); b.img.setPosition(Math.round(p[0] + Math.sin(q * 12 + b.ph * 7) * 3), Math.round(p[1] - q * 150)).setAlpha(q < 0.9 ? 0.85 : (1 - q) * 8); });
    // the lantern eel comes out at night; the seahorse stands guard by day
    var e = st.eel, ev = nt.night > 0.5;
    e.img.setAlpha(Math.max(0, Math.min(1, (nt.night - 0.45) * 4))).setFrame('f' + (Math.floor(time / 220) % 3)).setPosition(Math.round(e.x + Math.sin(time * 0.0007) * 10), Math.round(e.y + Math.sin(time * 0.0013) * 3));
    if (ev) { e.seen += dt; if (e.seen > 2500) L.sight('lantern-eel'); }
    st.lure.setPosition(e.img.x + 9, e.img.y - 4).setAlpha(e.img.alpha * (0.75 + 0.25 * Math.sin(time * 0.006)));
    st.tint.setAlpha(1 - 0.3 * nt.night);
    st.caus.setFrame('f' + (Math.floor(time / 700) % 2)).setAlpha((1 - nt.night) * (0.55 + 0.25 * Math.sin(time * 0.002)));
    var h = st.horse, hv = nt.night < 0.5; h.img.setAlpha(hv ? 1 : 0).setFrame('f' + (Math.floor(time / 600) % 2));
    if (hv) { h.seen += dt; if (h.seen > 3000) L.sight('seahorse-sentry'); }
    critterTick(sc, dt, t, time, nt);                            // v29
    if (o.tick) o.tick(sc, dt, t, time, nt);
  }
  function exitUp(from, ix, iy) {
    return function (sc) { var p = P(ix, iy, 60); sc.say('You kick up towards the light. Air! Lovely, salty air.', p[0], p[1], 'parch'); L.sfx('splash'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === from) GW.Interior.close(); } catch (e) { /* stays */ } }, 700); };
  }
  function upRope(g, gg, ix, iy) {                     // a knotted rope hanging from a hole in the hull: the way up
    var a = P(ix, iy, L.G().WH), b = P(ix, iy, 0);
    for (var y = a[1]; y < b[1]; y++) { R(g, a[0] + Math.round(Math.sin(y * 0.08) * 1.5), y, 2, 1, (y % 9 < 2) ? '#c8a870' : '#a8884a'); if (y % 18 === 0) R(g, a[0] - 1 + Math.round(Math.sin(y * 0.08) * 1.5), y, 4, 3, '#8a6a3a'); }
    halo(gg, a[0], a[1] + 30, 28, '#c8fff0', 0.35);
    var pc = plaqueCanvas(['UP'], '#e8fcf8', '#1a3a3a', '#6a9a8a'); g.drawImage(pc, Math.round(b[0] + 5), Math.round(b[1] - 48));
    return { x: a[0] - 10, y: a[1] + 10, w: 22, h: b[1] - a[1] - 8 };
  }

  // ---- 2. the bow
  var BOW_HOLES = [{ wall: 'R', u0: 18, w: 30, v0: 46, h: 40, shape: 'jag', jag: jagFn(1, 4), jagB: jagFn(5, 3) }, { wall: 'R', u0: 92, w: 26, v0: 30, h: 56, shape: 'jag', jag: jagFn(3, 5), jagB: jagFn(2, 4) }, { wall: 'L', u0: 30, w: 34, v0: 52, h: 44, shape: 'jag', jag: jagFn(7, 5), jagB: jagFn(4, 3) }];
  var HELMET = { x: 5.9, y: 4.6 }, ROPE_B = { x: 1.0, y: 5.6 };
  OBST['dive-bow'] = [{ kind: 'circle', x: HELMET.x, y: HELMET.y, r: 0.6 }];
  DOORS['dive-bow'] = [[ROPE_B.x, ROPE_B.y]];
  var BOW = null;
  function paintBow() {
    L.setGeom(GEOM_DV);
    if (BOW && !BOW._freed) return BOW;
    var K = L.roomKit({ seed: 333, noWindow: true, door: { none: true, u0: 400 }, floorFn: sandFloor(3), wallPaint: hullWall(BOW_HOLES) });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i;
    // the figurehead from behind, lying on the sand where the bow broke: a carved lady pointing left (the wrong left)
    shadowOn(g, 2.6, 2.0, 30, 10, 0.3);
    var fb = P(1.8, 1.6, 0);
    poly(g, [[fb[0] - 6, fb[1] - 4], [fb[0] + 42, fb[1] + 10], [fb[0] + 40, fb[1] + 24], [fb[0] - 10, fb[1] + 7]], OUT);                 // the carved robe, faded blue
    poly(g, [[fb[0] - 5, fb[1] - 3], [fb[0] + 40, fb[1] + 11], [fb[0] + 38, fb[1] + 22], [fb[0] - 8, fb[1] + 6]], '#5a7a96');
    for (i = 0; i < 5; i++) line(g, fb[0] + 2 + i * 8, fb[1] + 1 + i * 2, fb[0] + i * 8, fb[1] + 9 + i * 3, '#7a9ab4');
    line(g, fb[0] + 10, fb[1] + 1, fb[0] + 8, fb[1] + 11, GOLDD); line(g, fb[0] + 11, fb[1] + 1, fb[0] + 9, fb[1] + 11, GOLD);
    ell(g, fb[0] - 8, fb[1] - 1, 7, 6, OUT); ell(g, fb[0] - 8, fb[1] - 1, 6, 5, '#d8b088'); ell(g, fb[0] - 6, fb[1] - 3, 6, 4, '#c8a040');                // her head, hair carved in gold
    R(g, fb[0] - 11, fb[1] - 1, 1, 1, '#3a2a2a'); R(g, fb[0] - 12, fb[1] + 2, 3, 1, '#a86a5a');                                            // a confident smile
    for (i = 0; i < 14; i++) { R(g, fb[0] - 10 - i, fb[1] - 6 - Math.round(i * 0.55), 3, 3, OUT); R(g, fb[0] - 9 - i, fb[1] - 5 - Math.round(i * 0.55), 2, 2, '#d8b088'); }   // the arm, pointing (the wrong way)
    R(g, fb[0] - 26, fb[1] - 15, 4, 3, '#d8b088'); R(g, fb[0] - 28, fb[1] - 15, 2, 1, '#d8b088');
    for (i = 0; i < 7; i++) R(g, fb[0] + 4 + i * 5, fb[1] + 14 + (i % 3), 2, 2, i % 2 ? '#e8e0d0' : '#5a9a5a');                         // barnacles and weed
    var fr = { x: fb[0] - 26, y: fb[1] - 18, w: 70, h: 44 };
    art.statics.push({ id: 'figurehead-back', x: fr.x, y: fr.y, w: fr.w, h: fr.h, texts: ['The back of the figurehead, lying in the sand. From behind you can see she is pointing left. She has always been pointing left. That was the problem.', 'Carved on her back: "IF FOUND, TURN THE OTHER WAY."'] });
    // the anchor chain snaking across the sand
    for (i = 0; i < 26; i++) { var cp = P(2.6 + i * 0.19, 6.4 - Math.sin(i * 0.35) * 0.6, 0); ell(g, cp[0], cp[1], 3, 2, OUT); ell(g, cp[0], cp[1], 2, 1, i % 2 ? '#6a7080' : '#5a6070'); }
    art.statics.push({ id: 'chain', x: P(2.6, 6.4, 0)[0] - 6, y: P(7.5, 6.0, 0)[1] - 20, w: 90, h: 30, texts: ['The anchor chain. The anchor is nowhere to be seen. It left, apparently, on its own.'] });
    // a barrel half buried, and a toppled bunk
    barrelOn(g, 7.6, 1.2, 14, 7, '#6a8a7a', ['#6a7a6a', '#5a6a5a', '#8a9a8a', '#3a4a3a']);
    isoBoxOn(g, 6.3, 0.2, 8.2, 0.8, 0, 10, '#5a5a4a', '#4a4a3a', '#3a3a2a'); isoBoxOn(g, 6.4, 0.25, 8.1, 0.75, 10, 12, '#8a9a8a', '#7a8a7a', '#5a6a5a');
    var bkr = boxRect(6.3, 0.2, 8.2, 1.6, 0, 22, 2);
    art.statics.push({ id: 'bunk', x: bkr.x, y: bkr.y, w: bkr.w, h: bkr.h, texts: ['A sailor\'s bunk, now a crab\'s bunk. The crab has made the bed. Neatly. Better than the sailor did.'] });
    // the brass diving helmet, with an octopus living in it (egg)
    shadowOn(g, HELMET.x, HELMET.y, 16, 6, 0.32);
    var hp = P(HELMET.x, HELMET.y, 0);
    ell(g, hp[0], hp[1] - 12, 13, 12, OUT); ell(g, hp[0], hp[1] - 12, 12, 11, '#b8862a'); ell(g, hp[0] - 3, hp[1] - 16, 6, 5, '#e8c050'); ell(g, hp[0] - 4, hp[1] - 18, 2, 2, '#fff0b0');
    R(g, hp[0] - 13, hp[1] - 4, 26, 4, OUT); R(g, hp[0] - 12, hp[1] - 3, 24, 2, '#8a6020');
    ell(g, hp[0] + 2, hp[1] - 11, 6, 6, OUT); ell(g, hp[0] + 2, hp[1] - 11, 5, 5, '#2a5a6a'); ell(g, hp[0] + 2, hp[1] - 11, 3, 3, '#c86a8a');                   // the porthole, with the octopus looking out
    R(g, hp[0] + 1, hp[1] - 12, 1, 1, '#ffffff'); R(g, hp[0] + 3, hp[1] - 12, 1, 1, '#ffffff'); R(g, hp[0] + 1, hp[1] - 11, 1, 1, '#1a1a2a'); R(g, hp[0] + 3, hp[1] - 11, 1, 1, '#1a1a2a');
    [[-12, 0], [-8, 2], [10, 1], [13, -2]].forEach(function (t2, k) { for (var j = 0; j < 7; j++) R(g, hp[0] + t2[0] + Math.round(Math.sin(j * 0.9 + k) * 2) * (t2[0] < 0 ? 1 : -1) + (t2[0] < 0 ? -j : j), hp[1] + t2[1] - 1, 2, 2, j < 2 ? '#c86a8a' : '#d88aa0'); });
    art.eggs['dive-octopus-helmet'] = { sx: hp[0] + 14, sy: hp[1] - 26 };
    art.statics.unshift({ id: 'octopus-helmet', egg: 'dive-octopus-helmet', x: hp[0] - 18, y: hp[1] - 28, w: 36, h: 32,
      texts: ['An octopus has moved into an old brass diving helmet. It peers out of the porthole at you. You are, it seems, the one in the strange outfit.'] });
    // the way up
    var rr = upRope(g, gg, ROPE_B.x, ROPE_B.y);
    art.statics.unshift({ id: 'exit-up', x: rr.x, y: rr.y, w: rr.w, h: rr.h, stop: true, fn: exitUp('dive-bow', ROPE_B.x, ROPE_B.y) });
    halo(mg, hp[0] - 3, hp[1] - 16, 14, '#ffe090', 0.3);
    L.finishKit(K);
    BOW = art; return art;
  }
  function bowHoleFrames(holes) { return holes.map(function (h) { h.pano = {}; return h; }); }
  GW.Interior.addRoom(roomDef({
    key: 'dive-bow', geom: GEOM_DV, title: 'Inside the Sunken Bow', sub: 'Underwater, off Saltfang Key · hold your breath', subClosed: 'Dark water · something glows',
    paint: paintBow, overlays: winOverlays(GEOM_DV, bowHoleFrames(BOW_HOLES), 41, uwPano, null, godRays(41)),
    closed: function (sc, t) { return t >= 0.86 || t < 0.18; },
    windowLine: function () { return 'Open water through the broken planks. A turtle swims past, wearing a very calm expression.'; },
    extraPeople: function () { return []; },
    build: function (sc, art) { diveBuild(sc, art, { kelp: [[0.5, 3.4], [0.6, 4.3], [8.4, 2.6], [3.6, 0.5], [4.4, 0.4], [8.5, 5.8]], vents: [[HELMET.x, HELMET.y, 24], [3.2, 3.6, 0], [7.0, 4.0, 0]], eel: [4.4, 2.6, 46], horse: [7.4, 5.7, 0],
      cr: { crab: [3.0, 5.0, 3.3], puff: [4.2, 2.6, 46], jelly: [6.8, 2.2], star: [7.2, 5.6, 8.0, 6.2], tiny: [3.5, 4.0, 70] } }); },
    tick: diveTick
  }));

  // ---- 3. the stern of "The Unsinkable II"
  var STERN_WINS = [{ wall: 'R', u0: 40, w: 18, v0: 48, h: 26, shape: 'rect' }, { wall: 'R', u0: 64, w: 18, v0: 48, h: 26, shape: 'rect' }, { wall: 'R', u0: 88, w: 18, v0: 48, h: 26, shape: 'rect' },
    { wall: 'L', u0: 66, w: 30, v0: 38, h: 52, shape: 'jag', jag: jagFn(9, 5), jagB: jagFn(6, 4) }];
  STERN_WINS.forEach(function (w) { if (w.shape === 'rect') { w.jag = function () { return 0; }; w.frame = function (g, WH, kind) { var x0 = w.u0, y0 = WH - w.v0 - w.h; R(g, x0 + Math.round(w.w / 2), y0, 1, w.h, '#1a2a20'); R(g, x0, y0 + Math.round(w.h / 2), w.w, 1, '#1a2a20'); g.fillStyle = kind === 'night' ? 'rgba(80,255,180,0.18)' : 'rgba(120,255,200,0.12)'; g.fillRect(x0, y0, w.w, w.h); }; } });
  var DESK = { x0: 3.2, y0: 0.3, x1: 5.4, y1: 1.2 }, CHEST = { x: 6.6, y: 4.4 }, ROPE_S = { x: 1.0, y: 1.6 };
  OBST['dive-stern'] = [{ kind: 'rect', x0: DESK.x0, y0: DESK.y0, x1: DESK.x1, y1: DESK.y1 }, { kind: 'circle', x: CHEST.x, y: CHEST.y, r: 0.7 }];
  DOORS['dive-stern'] = [[ROPE_S.x, ROPE_S.y]];
  var STN = null;
  function paintStern() {
    L.setGeom(GEOM_DV);
    if (STN && !STN._freed) return STN;
    var holes = STERN_WINS.map(function (w) { return { wall: w.wall, u0: w.u0 - (w.shape === 'rect' ? 2 : 0), w: w.w + (w.shape === 'rect' ? 4 : 0), v0: w.v0 - (w.shape === 'rect' ? 2 : 0), h: w.h + (w.shape === 'rect' ? 4 : 0), jag: w.jag, jagB: w.jagB }; });
    var K = L.roomKit({ seed: 444, noWindow: true, door: { none: true, u0: 400 }, floorFn: sandFloor(7), wallPaint: hullWall(holes) });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i;
    // the captain's desk, tilted, with a drowned logbook and an inkpot
    shadowOn(g, 4.3, 0.8, 30, 9, 0.3);
    isoBoxOn(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 14, '#7a5a3a', '#5a3e26', '#432c1a');
    for (i = 0; i < 9; i++) { var sl = P(DESK.x0 + 0.2 + i * 0.22, DESK.y1, 2 + (i % 3) * 3); R(g, sl[0], sl[1], 2, 2, i % 2 ? '#5a9a5a' : '#3a7a4a'); }
    var bk = P(4.0, 0.7, 14); R(g, bk[0] - 6, bk[1] - 3, 12, 6, OUT); R(g, bk[0] - 5, bk[1] - 2, 10, 4, '#d8d0b0'); R(g, bk[0], bk[1] - 2, 1, 4, '#8a8070');
    var dr = boxRect(DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 22, 2);
    art.statics.push({ id: 'desk', x: dr.x, y: dr.y, w: dr.w, h: dr.h, texts: ['The captain\'s log, last entry: "Lighthouse ahead. Lovely bright one. Steering straight for it. What could go wr"', 'An inkpot, still full. Of seawater. It writes beautifully, briefly.'] });
    // a lantern hanging from a beam: still glowing faintly green
    var lp = P(2.4, 3.0, 84); R(g, lp[0], lp[1] - 20, 1, 20, '#3a3030'); lanternOn(g, gg, lp[0], lp[1], true, '#9ff0d0');
    // the treasure chest, lid open: full of left boots (egg)
    shadowOn(g, CHEST.x, CHEST.y, 18, 7, 0.32);
    isoBoxOn(g, CHEST.x - 0.55, CHEST.y - 0.4, CHEST.x + 0.55, CHEST.y + 0.4, 0, 12, '#8a4a2a', '#7a3a20', '#5a2a18');
    var ct = P(CHEST.x - 0.55, CHEST.y - 0.4, 12), ct2 = P(CHEST.x + 0.55, CHEST.y - 0.4, 12);
    poly(g, [ct, ct2, [ct2[0], ct2[1] - 14], [ct[0], ct[1] - 14]], '#7a5030'); line(g, ct[0], ct[1] - 14, ct2[0], ct2[1] - 14, GOLDD);
    var bp = P(CHEST.x, CHEST.y, 12);
    for (i = 0; i < 7; i++) { var bx = bp[0] - 12 + (i % 4) * 7, by = bp[1] - 3 - (i > 3 ? 4 : 0); R(g, bx, by - 6, 4, 7, OUT); R(g, bx + 1, by - 5, 2, 6, i % 2 ? '#a8683a' : '#c8884a'); R(g, bx + 1, by - 3, 2, 1, GOLD); R(g, bx - 3, by, 6, 3, OUT); R(g, bx - 2, by + 1, 4, 1, i % 2 ? '#a8683a' : '#c8884a'); }   // toes all pointing left
    [[-0.55, -0.4], [0.55, -0.4], [0.55, 0.4], [-0.55, 0.4]].forEach(function (c2) { var q = P(CHEST.x + c2[0], CHEST.y + c2[1], 6); R(g, q[0] - 1, q[1] - 6, 2, 12, GOLDD); });
    halo(mg, bp[0], bp[1] - 6, 16, '#ffe090', 0.25);
    art.eggs['dive-left-boots'] = { sx: bp[0] + 14, sy: bp[1] - 22 };
    var chr = boxRect(CHEST.x - 0.6, CHEST.y - 0.45, CHEST.x + 0.6, CHEST.y + 0.45, 0, 28, 2);
    art.statics.unshift({ id: 'chest-boots', egg: 'dive-left-boots', x: chr.x, y: chr.y, w: chr.w, h: chr.h,
      texts: ['A treasure chest! Full of... boots. Left boots. Forty-one left boots. Somewhere, a ship\'s worth of sailors is hopping.'] });
    // a fallen chair and a portrait of the captain, looking confident
    isoBoxOn(g, 7.6, 1.6, 8.2, 2.2, 0, 3, '#5a4030', '#4a3020', '#3a2010'); isoBoxOn(g, 7.6, 1.6, 7.75, 2.2, 3, 14, '#5a4030', '#4a3020', '#3a2010');
    var pr = wallRect('L', 24, 46, 52, 78); R(g, pr.x + 2, pr.y + 2, pr.w - 4, pr.h - 4, '#3a3020');
    var pc0 = wpf('L', 35, 66); ell(g, pc0[0], pc0[1], 5, 6, '#c8a080'); R(g, pc0[0] - 6, pc0[1] - 8, 12, 3, '#2a2a3a'); R(g, pc0[0] - 2, pc0[1] + 2, 4, 1, '#6a3030'); R(g, pc0[0] - 7, pc0[1] + 6, 14, 6, '#2a3a5a');
    art.statics.push({ id: 'portrait', x: pr.x, y: pr.y, w: pr.w, h: pr.h, texts: ['A portrait of the captain of The Unsinkable II. Plaque: "NEVER WRONG." Someone has added, in barnacles: "ONCE."'] });
    var rr = upRope(g, gg, ROPE_S.x, ROPE_S.y);
    art.statics.unshift({ id: 'exit-up', x: rr.x, y: rr.y, w: rr.w, h: rr.h, stop: true, fn: exitUp('dive-stern', ROPE_S.x, ROPE_S.y) });
    L.finishKit(K);
    STN = art; return art;
  }
  GW.Interior.addRoom(roomDef({
    key: 'dive-stern', geom: GEOM_DV, title: 'The Drowned Cabin of The Unsinkable II', sub: 'Underwater, off Saltfang Key · hold your breath', subClosed: 'Dark water · the windows glow green',
    paint: paintStern, overlays: winOverlays(GEOM_DV, STERN_WINS, 53, uwPano, null, godRays(53)),
    closed: function (sc, t) { return t >= 0.86 || t < 0.18; },
    windowLine: function () { return 'Through the stern windows: open water, and a lighthouse beam wobbling far above. It is pointing at you. Rude.'; },
    extraPeople: function () { return []; },
    build: function (sc, art) { diveBuild(sc, art, { kelp: [[0.5, 4.6], [0.4, 5.6], [8.5, 3.6], [8.6, 6.2], [2.4, 6.5]], vents: [[CHEST.x, CHEST.y, 14], [4.6, 4.8, 0], [2.0, 3.8, 0]], eel: [5.6, 2.6, 52], horse: [5.0, 5.8, 0],
      cr: { crab: [2.0, 4.0, 5.6], puff: [5.0, 3.4, 52], octo: [CHEST.x, CHEST.y - 0.1, 18], jelly: [2.6, 3.4], star: [7.4, 1.8, 8.2, 2.6], tiny: [5.6, 5.0, 74] } }); },
    tick: diveTick
  }));
})();
