/* Griffinwood Village - js/interior-isle.js (v13)
 * Three small interiors on Brinehaven Isle, opened from the isle by the door zones in js/island.js with GW.Interior.go(key):
 *   'cottage-nan'   Nan Tidewell's net-mender's cottage (people: Nan by day and evening; asleep in her bed at night). Egg: nan-lucky-knot
 *   'cottage-boat'  the spare boat-builder's cottage with a half-built model ship (Barnaby the ferryman sleeps in the bunk at night). Egg: half-built-boat
 *   'isle-boatshed' (v29) the boat shed off the slipway: the dinghy Sprat, the tar pot, the patient spider. Egg: shed-patient-spider
 *   'lighthouse'    the lamp room: the great lens (turns slowly, glints, the beam sweeps the sea window at night), Odo Lamplight, logbook, kettle, cot. Egg: lens-wink
 * All three are noZone rooms (no village door); clicking the room's own door, the close button or Esc leaves back onto the isle.
 * Load after js/interior.js (and after js/interior-tavern.js for the same order). Registers with GW.Interior.addRoom().
 * Audio (all optional, fail soft): setRoomAmbience('cottage' | 'boatwright' | 'lighthouse') on entry and null on leaving; roomCue('wink') when the lens winks,
 *   roomCue('creak') when the bunk or the ship in the bottle is poked.
 * ORIGINALITY: every pixel, name and joke is original; nods to other games live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, IRON = C.IRON;
  var BRASS = ['#8a5f22', '#c8902a', '#f2c44e', '#fff0a0'];

  // ------------------------------------------------------------------ small shared helpers
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(40,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function wallBlit(g, wall, a0, out, z0, cv) {          // a flat picture on a wall; the returned rect is its hit zone
    var w = cv.width, h = cv.height, p0 = wall === 'R' ? P(a0, out, z0) : P(out, a0, z0), k;
    if (wall === 'L') { var q = cv.getContext('2d'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(58,36,48,0.17)'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'; }
    for (k = 0; k < w; k++) {
      if (wall === 'R') g.drawImage(cv, k, 0, 1, h, p0[0] + k, p0[1] + Math.floor(k / 2) - h, 1, h);
      else g.drawImage(cv, k, 0, 1, h, p0[0] - (w - 1) + k, p0[1] + Math.floor((w - 1 - k) / 2) - h, 1, h);
    }
    return { x: wall === 'R' ? p0[0] : p0[0] - (w - 1), y: Math.min(p0[1], p0[1] + Math.floor((w - 1) / 2)) - h, w: w, h: h + Math.floor(w / 2) };
  }
  function ringPoly(cx, cy, r, z, n) { var pts = [], i; for (i = 0; i < n; i++) { var a = i / n * Math.PI * 2; pts.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z)); } return pts; }
  function zoneOf(x0, y0, x1, y1, z0, z1, pad) { var a = P(x0, y1, z0), b = P(x1, y0, z1), c = P(x0, y0, z1), d = P(x1, y1, z0), xs = [a[0], b[0], c[0], d[0]], ys = [a[1], b[1], c[1], d[1]], p = pad || 2; var mnx = Math.min.apply(null, xs), mxx = Math.max.apply(null, xs), mny = Math.min.apply(null, ys), mxy = Math.max.apply(null, ys); return { x: mnx - p, y: mny - p, w: mxx - mnx + 2 * p, h: mxy - mny + 2 * p }; }
  function amb(fn, a) { try { if (GW.Audio && typeof GW.Audio[fn] === 'function') GW.Audio[fn](a); } catch (e) { /* audio is optional */ } }
  function ambient(sc, name) {                       // a room bed while the room is open; stops on leaving or switching rooms
    sc.ambOn = true; amb('setRoomAmbience', name);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb('setRoomAmbience', null); } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function night(t) { return t >= 0.9 || t < 0.22; }
  function lanternAt(g, gg, mg, art, x, y, h) {          // an iron-and-glass hurricane lantern hung at (x,y) with its glow
    R(g, x - 1, y - 4, 3, 5, IRON[2]); R(g, x - 4, y + 1, 9, 2, IRON[1]); R(g, x - 4, y + 3, 9, h + 2, OUT); R(g, x - 3, y + 4, 7, h, '#ffe9a8'); R(g, x - 3, y + 4, 2, h, '#fffbe0'); R(g, x, y + 6, 1, h - 4, '#e0a83a'); R(g, x - 4, y + h + 5, 9, 1, IRON[1]);
    halo(gg, x, y + 8, 28, '#ffb860', 0.6); halo(gg, x, y + 8, 12, '#ffe0a0', 0.5); halo(mg, x, y + 8, 8, '#ffd890', 0.35); art.flames.push([x, y + 8 + 3, 5300]);
  }
  function ropeCoil(g, p, rx, ry, col) { disc(g, p[0], p[1] - 2, rx, ry, OUT); disc(g, p[0], p[1] - 2, rx - 1, ry - 1, col); disc(g, p[0], p[1] - 3, rx - 3, Math.max(1, ry - 2), mix(col, '#ffffff', 0.25)); disc(g, p[0], p[1] - 3, Math.max(1, rx - 6), Math.max(1, ry - 3), mix(col, '#000000', 0.45)); for (var k = -rx + 2; k < rx - 1; k += 3) R(g, p[0] + k, p[1] - 2 + ((k >> 1) & 1), 1, 1, mix(col, '#000000', 0.35)); }
  function bobber(g, x, y, col) { disc(g, x, y, 3, 3, OUT); disc(g, x, y, 2, 2, col); R(g, x - 1, y - 2, 1, 1, '#ffffff'); R(g, x - 2, y, 4, 1, '#f6ecd8'); }
  function mug(g, p, col) { R(g, p[0] - 2, p[1] - 6, 5, 6, OUT); R(g, p[0] - 1, p[1] - 5, 3, 5, col); R(g, p[0] - 1, p[1] - 5, 1, 5, mix(col, '#ffffff', 0.4)); R(g, p[0] + 3, p[1] - 5, 2, 3, OUT); R(g, p[0] + 3, p[1] - 4, 1, 1, col); R(g, p[0] - 1, p[1] - 6, 3, 1, '#7a4a2a'); }
  function candleOn(g, art, gg, p, h) { R(g, p[0] - 1, p[1] - h, 3, h, '#fff1d8'); R(g, p[0] + 1, p[1] - h, 1, h, '#e6cfa8'); R(g, p[0] - 3, p[1], 7, 1, BRASS[1]); art.flames.push([p[0], p[1] - h]); halo(gg, p[0] + 0.5, p[1] - h - 2, 22, '#ffb860', 0.55); }
  function stool(g, ix, iy, h, col) {
    var c = P(ix, iy, 0); shadowOn(g, ix + 0.03, iy + 0.03, 8, 3, 0.22);
    [[-4, 0], [4, 0], [0, 3]].forEach(function (l) { R(g, c[0] + l[0] - 1, c[1] + l[1] - h, 3, h, OUT); R(g, c[0] + l[0], c[1] + l[1] - h, 1, h, WOODH); });
    R(g, c[0] - 4, c[1] - 5, 9, 1, WOODD);
    disc(g, c[0], c[1] - h, 7, 4, OUT); disc(g, c[0], c[1] - h, 6, 3, WOOD); disc(g, c[0], c[1] - h - 1, 5, 2, col || '#a8703c'); R(g, c[0] - 3, c[1] - h - 2, 3, 1, '#e0b27a');
  }
  function barrel(g, ix, iy, h, bandCol) {
    var c = P(ix, iy, 0), w = 8, j, body = ['#8a5a34', '#7a4c2a', '#9a6a40'];
    shadowOn(g, ix + 0.05, iy + 0.05, 11, 4);
    disc(g, c[0], c[1] - h, w + 1, 5, OUT); R(g, c[0] - w - 1, c[1] - h, 2 * w + 3, h, OUT); disc(g, c[0], c[1], w + 1, 5, OUT);
    for (j = 0; j < h; j++) { var bulge = Math.round(Math.sin((j + 1) / (h + 1) * Math.PI) * 1.4); for (var x = -w - bulge + 1; x <= w + bulge; x++) R(g, c[0] + x, c[1] - h + j, 1, 1, body[((x + 40) >> 1) % 3]); }
    disc(g, c[0], c[1] - h, w, 4, '#b88250'); disc(g, c[0], c[1] - h, w - 2, 2, '#9a6a40'); R(g, c[0] - 2, c[1] - h - 1, 5, 1, '#c8955f');
    [2, h - 4].forEach(function (b) { R(g, c[0] - w - 1, c[1] - b - 1, 2 * w + 3, 2, bandCol || IRON[1]); R(g, c[0] - w - 1, c[1] - b - 1, 2 * w + 3, 1, IRON[0]); });
    R(g, c[0] - w + 1, c[1] - h + 2, 1, h - 4, '#b88250');
  }

  // ------------------------------------------------------------------ window panes (a painted view, day / dusk / night), sheared onto the walls
  // spec: { windows: [{ wall:'R'|'L', u0, w, v0, h, arch:true|false, scene(kind, g, w, h, hor) }], hor: 0..1 (horizon height fraction from the pane top), shaft(P) -> polygon }
  function skyBase(g, w, h, hor, kind) {
    var hy = Math.round(h * hor), y, x;
    for (y = 0; y < h; y++) {
      var col;
      if (y < hy) { var k = y / hy; col = kind === 'day' ? mix('#8ec8ee', '#e4f2f4', k) : kind === 'dusk' ? mix('#6a4a9a', '#f6a070', k) : mix('#0e1230', '#2a2a5a', k); }
      else { var k2 = (y - hy) / Math.max(1, h - hy); col = kind === 'day' ? mix('#4a94bc', '#2a6a9a', k2) : kind === 'dusk' ? mix('#8a5a8a', '#3a3a6a', k2) : mix('#142848', '#0a1630', k2); }
      R(g, 0, y, w, 1, col);
    }
    for (y = hy + 2; y < h; y += 3) for (x = (y * 7) % 5; x < w; x += 5) R(g, x, y, 2, 1, kind === 'day' ? '#bfe6f0' : kind === 'dusk' ? '#f6c0a0' : '#2c4a78');
    R(g, 0, hy, w, 1, kind === 'night' ? '#0a1224' : kind === 'dusk' ? '#5a4a7a' : '#4a7a9a');
    if (kind === 'night') { for (var s = 0; s < w * hy / 70; s++) R(g, (s * 37 + 11) % w, (s * 53 + 5) % Math.max(1, hy - 2), 1, 1, s % 3 ? '#fff6d8' : '#c8d8ff'); }
    else if (kind === 'day') { for (var c2 = 0; c2 < 2; c2++) { var cx = (c2 * 41 + 6) % Math.max(8, w - 10), cy = 3 + c2 * 5; R(g, cx, cy, 9, 2, '#ffffff'); R(g, cx + 2, cy - 1, 5, 1, '#ffffff'); R(g, cx + 1, cy + 2, 7, 1, '#dbe9f2'); } }
    return hy;
  }
  function mkOverlays(spec) {
    return function () {
      var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
      function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
      function variant(kind) {
        var Lc = mk(G.RW, G.RH), wr = mk(NX * 16, WH), wl = mk(NY * 16, WH);
        spec.windows.forEach(function (win) {
          var pane = cvs(win.w, win.h), g = pane.g, hor = skyBase(g, win.w, win.h, win.hor == null ? (spec.hor || 0.55) : win.hor, kind);
          if (win.scene) win.scene(kind, g, win.w, win.h, hor);
          var mask = cvs(win.w, win.h), mg = mask.g, r = win.w / 2, k;
          for (k = 0; k < win.w; k++) { var dx = k + 0.5 - r, cut = win.arch ? Math.max(0, Math.round(r - Math.sqrt(Math.max(0, r * r - dx * dx)))) : 0; mg.fillStyle = '#fff'; mg.fillRect(k, cut, 1, win.h - cut); }
          g.globalCompositeOperation = 'destination-in'; g.drawImage(mask.c, 0, 0); g.globalCompositeOperation = 'source-over';
          if (win.bars !== false) { var wg = pane.g; R(wg, Math.floor(win.w / 2) - 1, 0, 2, win.h, kind === 'night' ? '#2a1a14' : '#5a3a26'); R(wg, 0, Math.round(win.h * 0.55), win.w, 2, kind === 'night' ? '#2a1a14' : '#5a3a26'); }
          var tg = (win.wall === 'L' ? wl : wr).g; tg.drawImage(pane.c, win.u0, WH - win.v0 - win.h);
        });
        shearInto(Lc, wr.c, false); shearInto(Lc, wl.c, true); return Lc.c;
      }
      out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
      out.door = mk(G.RW, G.RH).c;
      var S2 = mk(G.RW, G.RH); if (spec.shaft) poly(S2.g, spec.shaft(P), 'rgba(255,230,170,0.30)'); out.shaft = S2.c;
      return out;
    };
  }
  function boatOnSea(g, x, y, hullCol, sailCol, sc) { sc = sc || 1; R(g, x, y, 8 * sc, 2, OUT); R(g, x + 1, y, 6 * sc, 1, hullCol); R(g, x + 3 * sc, y - 6 * sc, 1, 6 * sc, OUT); poly(g, [[x + 4 * sc, y - 6 * sc], [x + 7 * sc, y - 1], [x + 4 * sc, y - 1]], sailCol); }

  // =====================================================================================================================
  // 1. NAN TIDEWELL'S COTTAGE
  // =====================================================================================================================
  var G_NAN = { nx: 7, ny: 6, wh: 90 }, ART_NAN = null;
  function knotArt() {                                  // the lucky knot: three interlaced rope rings on a driftwood board
    var c = cvs(24, 36), g = c.g, k, a, x, y;
    R(g, 0, 0, 24, 36, OUT); R(g, 1, 1, 22, 34, '#7a6a52'); R(g, 1, 1, 22, 2, '#9a8a6c'); R(g, 1, 33, 22, 2, '#5a4a3a'); for (k = 4; k < 34; k += 7) R(g, 2, k, 20, 1, '#6a5a44');
    R(g, 11, 2, 2, 3, IRON[1]); R(g, 10, 1, 4, 1, IRON[0]);
    function ring(cx, cy, rx, ry, ph) {
      for (a = 0; a < 6.3; a += 0.05) { x = Math.round(cx + Math.cos(a) * rx); y = Math.round(cy + Math.sin(a) * ry); R(g, x - 1, y - 1, 3, 3, OUT); }
      for (a = 0; a < 6.3; a += 0.05) { x = Math.round(cx + Math.cos(a) * rx); y = Math.round(cy + Math.sin(a) * ry); var tw = ((a * 7 + ph) % 2.4) < 1.2; R(g, x - 1, y - 1, 2, 2, tw ? '#d8c08a' : '#a88a52'); R(g, x, y, 1, 1, tw ? '#f0e0b0' : '#8a6a3a'); }
    }
    ring(12, 12, 7, 4, 0); ring(8, 18, 4, 7, 1); ring(16, 18, 4, 7, 2);
    [[5, 25], [17, 25]].forEach(function (t) { for (k = 0; k < 5; k++) { R(g, t[0] + (k >> 1), t[1] + k, 2, 1, OUT); R(g, t[0] + (k >> 1), t[1] + k, 1, 1, '#c8aa6a'); } });
    R(g, 8, 29, 8, 4, OUT); R(g, 9, 30, 6, 2, BRASS[1]); R(g, 9, 30, 6, 1, BRASS[3]); R(g, 11, 31, 2, 1, '#6a4a22');
    return c.c;
  }
  function paintNan() {
    L.setGeom(G_NAN);
    if (ART_NAN && !ART_NAN._freed) return ART_NAN;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, art, i, k, x, y, rs = rng(31);
    function circ(F, cx, cv, r, col) { for (var d = -r; d <= r; d++) { var h = Math.floor(Math.sqrt(r * r - d * d + 0.5)); F(cx + d, cv - h, 1, h * 2 + 1, col); } }
    var K = L.roomKit({
      seed: 6161, door: { none: true },
      plaster: [['#f3ead2', '#e8dcbc', '#d2c29a'], ['#d6c9aa', '#c8b994', '#b0a07c']],
      wains: { base: '#2e4a52', panel: '#3f6872', hi: '#5f9096', lo: '#1c3036', rail: '#7a9ea0', mid: '#4a7882' },
      postsR: [[0, 3], [108, 3]], postsL: [[0, 3], [92, 3]], noWindow: true,
      rug: function (ix, iy) {
        var d = Math.sqrt(Math.pow((ix - 3.65) / 1.7, 2) + Math.pow((iy - 3.55) / 1.15, 2)); if (d > 1) return null;
        return d > 0.92 ? '#1f2f4a' : d > 0.8 ? '#e8dcc0' : d > 0.64 ? '#2f5f7a' : d > 0.56 ? '#e8dcc0' : d > 0.4 ? '#b8584a' : d > 0.32 ? '#e8dcc0' : '#2f5f7a';
      },
      floorFn: function (ix, iy, x, y) {
        var row = Math.floor(iy / 0.42), off = (row * 1.9) % 2.8, seg = Math.floor((ix + off) / 2.8), fu = (ix + off) / 2.8 - seg, fv = iy / 0.42 - row;
        var t = ((row * 5 + seg * 11) % 6) / 6, c = mix('#b49a74', '#94795a', t);
        if (fv < 0.12 || fu < 0.012) c = '#5e4a36'; else if (fv < 0.26) c = mix(c, '#d8c298', 0.22);
        if (Math.sin(ix * 6 + row * 2.1) > 0.9) c = mix(c, '#6e5a42', 0.4);
        if (((x * 7 + y * 13) % 13) === 0) c = mix(c, '#5a4630', 0.3);
        if (((x * 17 + y * 5) % 29) === 0) c = mix(c, '#f4ead0', 0.5);     // sand
        return c;
      },
      decor: function (WR, WL, arch) {
        // low beams along the tops of both walls
        [WR, WL].forEach(function (W, wi) {
          var len = wi ? NY * 16 : NX * 16;
          W.F(0, WH - 13, len, 10, W.D('#4a3222')); W.F(0, WH - 5, len, 2, W.D('#7a5434')); W.F(0, WH - 13, len, 1, W.D('#26160e')); W.F(0, WH - 11, len, 1, W.D('#5a3c28'));
          for (i = 6; i < len - 4; i += 19 + (i * 3) % 9) W.F(i, WH - 10, 1, 5, W.D('#2e1c12'));
        });
        // right wall: a small sea window with checked curtains, and the wall behind the bed
        arch(WR.F, 58, 30, 28, 48, '#3a2a1e'); arch(WR.F, 60, 26, 30, 44, '#a07a50');
        WR.F(54, 25, 38, 3, '#c8a070'); WR.F(54, 25, 38, 1, '#e8c898'); WR.F(54, 22, 38, 3, '#5a3a24');
        for (i = 0; i < 4; i++) { WR.F(52 + i * 1, 30 + i * 2, 4, 36 - i * 4, i & 1 ? '#3a8a9a' : '#e8f0e8'); WR.F(88 - i * 1 + 0, 30 + i * 2, 4, 36 - i * 4, i & 1 ? '#3a8a9a' : '#e8f0e8'); }
        for (y = 30; y < 66; y += 4) { WR.F(52, y, 4, 2, '#2f7080'); WR.F(88, y, 4, 2, '#2f7080'); }
        WR.F(50, 66, 46, 2, '#7a5434'); circ(WR.F, 52, 68, 2, BRASS[1]); circ(WR.F, 94, 68, 2, BRASS[1]);
        // left wall: a stout blue door with a rope handle
        var du = 62;
        arch(WL.F, du - 3, 30, 0, 56, WL.D('#2a1810')); arch(WL.F, du - 1, 26, 0, 52, WL.D('#6a4a30'));
        arch(WL.F, du, 24, 2, 48, WL.D('#3f7a86'));
        for (i = du + 3; i < du + 22; i += 4) WL.F(i, 2, 1, 46, WL.D('#2f6672'));
        WL.F(du, 12, 24, 3, WL.D('#2a4a52')); WL.F(du, 32, 24, 3, WL.D('#2a4a52'));
        for (i = du + 2; i < du + 22; i += 6) { WL.F(i, 12, 2, 3, WL.D(IRON[1])); WL.F(i, 32, 2, 3, WL.D(IRON[1])); }
        circ(WL.F, du + 18, 24, 3, WL.D('#d8c08a')); circ(WL.F, du + 18, 24, 1, WL.D('#3a2418')); WL.F(du + 18, 21, 1, 5, WL.D('#d8c08a'));
        WL.F(du + 4, 44, 12, 1, WL.D('#7aaeb8'));
        // a strip of bunting under the beam, left wall
        for (i = 4; i < NY * 16 - 4; i += 6) WL.F(i, WH - 19 - (i % 12 < 6 ? 1 : 0), 4, 4, ['#d8483f', '#f2c44e', '#e8f0e8', '#3f7a86'][(i / 6 | 0) % 4]);
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg; art = K.art;
    function add(s) { art.statics.push(s); return s; }
    function glowAt(p, r, col, a) { halo(gg, p[0], p[1], r, col, a); }
    var pieces = {};
    // ---- the hearth (left wall, iy 0.35 .. 2.05): rubble stone, a low arch, an iron crane with the kettle
    var f0 = 0.35, f1 = 2.05, fd = 0.75, hood = 52;
    poly(g, [P(fd, f0, 0), P(fd, f1, 0), P(fd, f1, hood), P(fd, f0, hood)], '#a69a86'); poly(g, [P(0, f1, 0), P(fd, f1, 0), P(fd, f1, hood), P(0, f1, hood)], '#74685a');
    for (y = 3; y < hood; y += 6) { var a1 = P(fd, f0, y), b1 = P(fd, f1, y); line(g, a1[0], a1[1], b1[0], b1[1], '#756a5a'); for (k = 0; k < 8; k++) { var pa = P(fd, f0 + k * 0.22 + ((y / 6) & 1 ? 0.11 : 0), y); R(g, pa[0], pa[1] - 6, 1, 6, '#756a5a'); } }
    for (k = 0; k < 60; k++) { var sp = P(fd, f0 + rs() * 1.6, 4 + rs() * (hood - 8)); R(g, sp[0], sp[1], 2, 1, rs() < 0.5 ? '#cfc2a8' : '#8c7e68'); }
    for (k = 0; k <= 50; k++) {
      var t2 = k / 50, a2 = f0 + 0.22 + (f1 - f0 - 0.44) * t2, hz = 20 + Math.round(10 * Math.sin(t2 * Math.PI)), pb = P(fd, a2, 0);
      R(g, pb[0], pb[1] - hz, 1, hz, k < 3 || k > 47 ? '#5a4a3a' : mix('#241210', '#58301f', t2 * (1 - t2) * 3));
    }
    poly(g, [P(fd, f0 + 0.22, 0), P(fd, f1 - 0.22, 0), P(fd + 0.45, f1 - 0.22, 0), P(fd + 0.45, f0 + 0.22, 0)], '#7e7568');
    box(g, 0, f0 - 0.08, fd + 0.12, f1 + 0.08, hood, hood + 4, '#9a6a3a', '#6a4426', '#523420');
    var fireAt = P(0.62, 1.2, 1); art.fireAt = fireAt;
    halo(gg, fireAt[0], fireAt[1] - 8, 44, '#ff9a40', 0.6); halo(gg, fireAt[0], fireAt[1] - 6, 24, '#ffd070', 0.55);
    var lg1 = P(0.34, 0.7, 3), lg2 = P(0.34, 1.75, 3); line(g, lg1[0], lg1[1], lg2[0], lg2[1], '#5e3a26'); line(g, lg1[0], lg1[1] + 1, lg2[0], lg2[1] + 1, '#3a2218');
    // iron crane and the blue enamel kettle hanging in the fire
    var cr0 = P(0.2, 0.55, 40), cr1 = P(0.52, 0.55, 40), kt = P(0.5, 0.95, 26);
    line(g, cr0[0], cr0[1], cr1[0], cr1[1], IRON[2]); line(g, cr0[0], cr0[1] + 1, cr1[0], cr1[1] + 1, IRON[1]); line(g, cr1[0], cr1[1], kt[0], kt[1] - 9, IRON[1]);
    art.kettle = [kt[0], kt[1] - 9];
    R(g, kt[0] - 5, kt[1] - 8, 11, 9, OUT); R(g, kt[0] - 4, kt[1] - 7, 9, 7, '#3a6aa8'); R(g, kt[0] - 4, kt[1] - 7, 2, 7, '#7aa8e0'); R(g, kt[0] - 6, kt[1] - 5, 2, 2, OUT); R(g, kt[0] + 5, kt[1] - 6, 3, 2, OUT); R(g, kt[0] - 2, kt[1] - 10, 5, 2, OUT); R(g, kt[0] - 1, kt[1] - 10, 3, 1, '#7aa8e0');
    add({ x: kt[0] - 8, y: kt[1] - 14, w: 17, h: 16, stop: false, texts: ['The kettle sings a thin little song. Nan says it only knows one verse and it is about tea.', 'A blue enamel kettle, black with a thousand fires. It boils the instant you stop watching it.'] });
    // mantel items: a shell, a tiny lighthouse, a candle
    var ms = P(0.3, 0.6, hood + 4); R(g, ms[0] - 3, ms[1] - 3, 7, 3, OUT); R(g, ms[0] - 2, ms[1] - 2, 5, 2, '#f0d8c8'); R(g, ms[0] - 1, ms[1] - 3, 3, 1, '#f8e8e0');
    var lh = P(0.3, 1.05, hood + 4); R(g, lh[0] - 2, lh[1] - 10, 5, 10, OUT); R(g, lh[0] - 1, lh[1] - 9, 3, 9, '#f4ecd0'); R(g, lh[0] - 1, lh[1] - 6, 3, 2, '#3f7a86'); R(g, lh[0] - 1, lh[1] - 11, 3, 2, '#c8403a');
    var cn = P(0.3, 1.5, hood + 4); candleOn(g, art, gg, [cn[0], cn[1] + 1], 5);
    add({ x: P(fd, f0, 0)[0] - 2, y: fireAt[1] - 62, w: P(fd, f1, 0)[0] - P(fd, f0, 0)[0] + 4, h: 66, id: 'hearth', fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 10, 'gwi-ember', 12, null, 40); }, texts: ['A small hearth with a big heart. The fire pops and a spark winks out on the hearthstone.', 'Peat, driftwood and one stubborn log named Gerald. The fire has been trying to burn Gerald for a decade.', 'Warm. Drying nets and one very patient sock.'] });
    // ---- the lucky knot (egg), left wall between the hearth and the door
    var KN = knotArt(), kz = wallBlit(g, 'L', 2.25, 0.04, 34, KN);
    art.eggs['nan-lucky-knot'] = { sx: kz.x + 12, sy: kz.y + 20 };
    art.statics.unshift({ x: kz.x - 1, y: kz.y - 1, w: kz.w + 2, h: kz.h + 2, egg: 'nan-lucky-knot', texts: [
      'The knot that holds the whole isle together. Nan will not say which rope it is. Sailor\'s saying: "Tie it true, tie it twice, and the sea will think twice."',
      'The knot that holds the whole isle together. Sailor\'s saying: "A loose knot loses the boat. A loose tongue loses the catch."',
      'The knot that holds the whole isle together. Sailor\'s saying: "Fair winds are free. Good knots are earned."'] });
    // ---- oilskins and a sou'wester on pegs, left wall by the door; a net with floats draped over the door beam
    var OS = cvs(20, 32), q = OS.g;
    R(q, 0, 0, 20, 2, '#5a3a24'); [3, 10, 17].forEach(function (px) { R(q, px, 1, 2, 3, IRON[1]); });
    R(q, 2, 4, 7, 17, OUT); R(q, 3, 5, 5, 15, '#d8b83a'); R(q, 3, 5, 2, 15, '#f0d868'); R(q, 7, 5, 1, 15, '#a8882a'); R(q, 3, 18, 5, 2, '#a8882a');
    R(q, 10, 4, 9, 9, OUT); R(q, 11, 5, 7, 6, '#d8b83a'); R(q, 11, 5, 2, 6, '#f0d868'); R(q, 9, 11, 11, 2, OUT); R(q, 10, 11, 9, 1, '#d8b83a'); R(q, 17, 9, 2, 6, OUT); R(q, 17, 9, 1, 5, '#a8882a');
    var osp = P(0.75, 5.7, 0); R(g, osp[0] - 1, osp[1] - 40, 2, 40, OUT); R(g, osp[0], osp[1] - 39, 1, 38, '#a8703c'); R(g, osp[0] - 6, osp[1] - 1, 13, 2, OUT); R(g, osp[0] - 5, osp[1] - 1, 11, 1, '#8a5a34');
    g.drawImage(OS.c, 0, 4, 20, 26, osp[0] - 10, osp[1] - 44, 20, 26);
    add({ x: osp[0] - 11, y: osp[1] - 46, w: 22, h: 48, texts: ['Oilskins on a stand. The sou\'wester has seen worse storms than you. It tells you so every time it rains.', 'Nan\'s yellow oilskin. It is not for fashion. It is for fashion in a hurricane.'] });
    // ---- right wall: the framed chart over the bed, window sill pot, and the dresser (cupboard + two shelves of crockery)
    var CH = cvs(34, 24), c2 = CH.g; R(c2, 0, 0, 34, 24, OUT); R(c2, 1, 1, 32, 22, '#6a4a2a'); R(c2, 2, 2, 30, 20, '#ecdcb0'); R(c2, 2, 2, 30, 2, '#d8c490');
    R(c2, 4, 6, 12, 8, '#a8c8b0'); R(c2, 6, 7, 8, 5, '#7a9a68'); R(c2, 16, 5, 14, 10, '#8ab8d0'); for (k = 0; k < 6; k++) R(c2, 18 + k * 2, 8 + (k & 1) * 3, 1, 1, '#d8f0f8');
    for (k = 0; k < 10; k++) R(c2, 4 + k * 2, 18 + (k & 1), 1, 1, '#8a6a3a'); R(c2, 22, 17, 5, 1, '#c8403a'); R(c2, 24, 15, 1, 5, '#c8403a'); R(c2, 6, 9, 1, 1, '#c8403a'); R(c2, 11, 10, 1, 1, '#c8403a');
    var chz = wallBlit(g, 'R', 2.2, 0.04, 54, CH.c); add({ x: chz.x, y: chz.y, w: chz.w, h: chz.h, texts: ['Nan\'s chart of the isle. Every rock has a name. Several are rude.', 'A red X marks "where the good mackerel are". It has been moved eleven times. The mackerel are unimpressed.', 'The sea is drawn blue. In truth it is more of a mood.'] });
    var DR = K.shelf('R', 5.8, 6.9, [18, 38], 811, true, function (p, r3, zi) {
      var qq = r3();
      if (zi === 0) { if (qq < 0.5) { disc(g, p[0], p[1] - 1, 4, 2, OUT); disc(g, p[0], p[1] - 2, 3, 1, ['#f0e8d8', '#6a98b8'][(r3() * 2) | 0]); R(g, p[0] - 1, p[1] - 3, 2, 1, '#ffffff'); return 0.34; } mug(g, p, ['#c8503a', '#3a7a8a', '#d8b83a'][(r3() * 3) | 0]); return 0.3; }
      if (qq < 0.4) { R(g, p[0] - 5, p[1] - 11, 1, 11, '#d8cfb8'); R(g, p[0] + 5, p[1] - 11, 1, 11, '#d8cfb8'); disc(g, p[0], p[1] - 6, 5, 6, OUT); disc(g, p[0], p[1] - 6, 4, 5, '#f4ecd8'); disc(g, p[0], p[1] - 6, 3, 4, '#3a7a8a'); R(g, p[0] - 1, p[1] - 8, 2, 2, '#f4ecd8'); return 0.46; }
      if (qq < 0.7) { jug(g, p, ['#a8683a', '#7a8a98', '#6a9a7a'][(r3() * 3) | 0]); return 0.4; }
      mug(g, p, '#c8503a'); return 0.3;
    });
    void DR;
    var dA = P(5.8, 0.3, 0), dB = P(6.9, 0, 0), dT = P(6.9, 0, 56);
    add({ x: dA[0], y: dT[1], w: dB[0] - dA[0], h: 60, texts: ['The dresser. Plates for the good days, mugs for the rest, one chipped saucer for the cat that does not live here.', 'Cups on hooks, plates on edge. Nan counts them every night. Nothing is ever missing. She counts anyway.', 'A jar labelled "Buttons" holds no buttons. A jar labelled "Not buttons" holds all the buttons.'] });
    // the pot of geraniums on the sill
    var sp0 = P(4.5, 0.16, 28); R(g, sp0[0] - 4, sp0[1] - 5, 8, 5, '#b8603a'); R(g, sp0[0] - 4, sp0[1] - 5, 8, 1, '#d8804a');
    [[-3, -9, '#5aa852'], [-1, -11, '#3b8246'], [1, -10, '#5aa852'], [3, -8, '#3b8246'], [0, -8, '#5aa852']].forEach(function (o) { R(g, sp0[0] + o[0], sp0[1] + o[1], 1, 5, o[2]); });
    [[-2, -12], [1, -13], [3, -10]].forEach(function (o) { R(g, sp0[0] + o[0], sp0[1] + o[1], 2, 2, '#e8483a'); R(g, sp0[0] + o[0], sp0[1] + o[1], 1, 1, '#ff8a70'); });
    // ---- wall lamps (glow only shows at night)
    function wallLamp(wall, a, v) { var p = wall === 'R' ? P(a, 0.12, v) : P(0.12, a, v); R(g, p[0] - 1, p[1] - 4, 3, 8, IRON[2]); lanternAt(g, gg, mg, art, p[0], p[1] + 2, 6); }
    wallLamp('R', 1.2, 70); wallLamp('R', 6.3, 74); wallLamp('L', 5.8, 70);
    // ---- the bed (right wall, ix 0.15 .. 2.05): wooden frame, patchwork quilt, pillow
    var bx0 = 1.7, bx1 = 3.6, by0 = 0.1, by1 = 1.14, BZ = 8;
    shadowOn(g, 2.65, 0.7, 40, 12, 0.22);
    box(g, bx0, by0, bx1, by1, 0, BZ, '#b88250', '#8a5a34', '#6a4228');
    box(g, bx0, by0, bx0 + 0.16, by1, 0, 26, '#c8955f', '#9a6a40', '#7a4c2a');                                    // headboard
    box(g, bx1 - 0.12, by0, bx1, by1, 0, 14, '#c8955f', '#9a6a40', '#7a4c2a');                                    // footboard
    var QZ = BZ + 3, qc = ['#c8503a', '#e8dcc0', '#3a7a8a', '#d8b83a', '#6a9a7a'];
    for (i = 0; i < 6; i++) for (k = 0; k < 3; k++) {
      var qx0 = bx0 + 0.2 + i * 0.27, qx1 = qx0 + 0.27, qy0 = by0 + 0.04 + k * 0.33, qy1 = qy0 + 0.33;
      poly(g, [P(qx0, qy0, QZ), P(qx1, qy0, QZ), P(qx1, qy1, QZ), P(qx0, qy1, QZ)], qc[(i * 2 + k * 3) % 5]);
    }
    poly(g, [P(bx0 + 0.2, by1 - 0.0, QZ), P(bx1 - 0.14, by1, QZ), P(bx1 - 0.14, by1, QZ - 6), P(bx0 + 0.2, by1, QZ - 6)], '#d8cfb8');
    var pl0 = P(bx0 + 0.24, by0 + 0.5, QZ + 2); poly(g, [P(bx0 + 0.2, by0 + 0.08, QZ + 1), P(bx0 + 0.6, by0 + 0.08, QZ + 1), P(bx0 + 0.6, by1 - 0.08, QZ + 1), P(bx0 + 0.2, by1 - 0.08, QZ + 1)], '#f4ecd8');
    line(g, pl0[0] + 6, pl0[1] - 3, pl0[0] + 10, pl0[1] - 1, '#d8cfb8'); art.bedRect = zoneOf(bx0, by0, bx1, by1, 0, 26);
    add({ x: art.bedRect.x, y: art.bedRect.y, w: art.bedRect.w, h: art.bedRect.h, id: 'bed', text: function (sc) {
      var a = night(sc.curT || 0.4) ? ['A hump under the quilt, snoring in a slow, rolling rhythm. Very much like the tide.', 'Nan is asleep. The quilt rises and falls. The knot on the wall seems to be listening.'] : ['A patchwork quilt: one square for every boat Nan has ever mended a net for. There are a lot of squares.', 'The bed is made so tight you could bounce a pebble on it.'];
      return a[(Math.random() * a.length) | 0];
    } });
    // ---- sea chest at the foot of the bed
    var cx0 = 3.75, cx1 = 4.5, cy0 = 0.2, cy1 = 0.85;
    shadowOn(g, 4.1, 0.55, 18, 6, 0.22);
    box(g, cx0, cy0, cx1, cy1, 0, 11, '#7a4c2a', '#5e3a26', '#4a2c1c');
    box(g, cx0 - 0.02, cy0 - 0.02, cx1 + 0.02, cy1 + 0.02, 11, 15, '#9a6a3a', '#6e4428', '#583620');
    var cb = P(cx0 + 0.15, cy1 + 0.02, 7); R(g, cb[0], cb[1] - 2, 2, 12, BRASS[1]); var cb2 = P(cx1 - 0.2, cy1 + 0.02, 7); R(g, cb2[0], cb2[1] - 2, 2, 12, BRASS[1]);
    var lk = P((cx0 + cx1) / 2, cy1 + 0.02, 9); R(g, lk[0] - 2, lk[1] - 3, 5, 5, BRASS[1]); R(g, lk[0], lk[1] - 1, 1, 2, OUT);
    var cz = zoneOf(cx0, cy0, cx1, cy1, 0, 16); add({ x: cz.x, y: cz.y, w: cz.w, h: cz.h, texts: ['A sea chest, brass-banded. Inside: spare rope, spare rope, a very old biscuit and, Nan says, "a storm I am saving".', 'Do not open on a Friday. Nan will not say why. The chest hums slightly.'] });
    // ---- the net-mending frame (a net on a tall wooden frame), right side
    var fr0 = 5.3, fr1 = 6.9, fy = 1.9;
    var FRm = cvs(26, 44), q3 = FRm.g;
    R(q3, 0, 0, 3, 44, OUT); R(q3, 1, 0, 1, 44, '#a8703c'); R(q3, 23, 0, 3, 44, OUT); R(q3, 24, 0, 1, 44, '#a8703c'); R(q3, 0, 0, 26, 3, OUT); R(q3, 1, 1, 24, 1, '#c8955f'); R(q3, 0, 41, 26, 3, OUT); R(q3, 1, 42, 24, 1, '#8a5a34');
    for (y = 3; y < 41; y += 3) for (x = 3; x < 23; x += 3) { if (((x + y) / 3) % 2 === 0) { R(q3, x, y, 3, 1, '#c8b890'); R(q3, x, y, 1, 3, '#c8b890'); } }
    for (y = 3; y < 24; y += 3) for (x = 3; x < 23; x += 3) R(q3, x + 1, y + 1, 1, 1, '#e8dcb8');
    for (x = 4; x < 22; x += 3) R(q3, x, 16 + (x % 3), 1, 14, '#9a8860');            // the unmended tear, hanging threads
    [[8, 30, '#d8483f'], [16, 34, '#3f7a86']].forEach(function (f) { disc(q3, f[0], f[1], 2, 2, f[2]); });
    var frz = wallBlit(g, 'R', fr0, fy, 0, FRm.c); void fr1;
    add({ x: frz.x, y: frz.y, w: frz.w, h: frz.h, texts: ['A net on its frame, half mended. The hole is exactly the size of "the one that got away".', 'Over, under, through. Nan says mending a net is like mending a day: patient, and a little knotty.', 'A needle made of whalebone-looking driftwood. She wouldn\'t say what whale.'] });
    // ---- rocking chair by the fire, and a basket of floats; a cat bed with nobody in it
    var rc0 = 1.25, rc1 = 1.95, ry0 = 2.2, ry1 = 2.9;
    shadowOn(g, 1.6, 2.55, 15, 7, 0.22);
    box(g, rc0, ry0, rc0 + 0.14, ry1, 0, 28, '#a8703c', '#7e5028', '#603c1e');
    box(g, rc0, ry0, rc1, ry1, 0, 9, '#c8955f', '#8a5a34', '#6a4228');
    poly(g, [P(rc0 + 0.14, ry0 + 0.05, 10), P(rc1 - 0.05, ry0 + 0.05, 10), P(rc1 - 0.05, ry1 - 0.05, 10), P(rc0 + 0.14, ry1 - 0.05, 10)], '#b8584a');
    box(g, rc0, ry0 - 0.02, rc1, ry0 + 0.1, 9, 18, '#a8703c', '#7e5028', '#603c1e');
    var rk = P(1.6, 2.95, 0); R(g, rk[0] - 12, rk[1] - 1, 24, 2, OUT); R(g, rk[0] - 11, rk[1] - 1, 22, 1, '#8a5a34');
    var rcz = zoneOf(rc0, ry0, rc1, ry1, 0, 30); add({ x: rcz.x, y: rcz.y, w: rcz.w, h: rcz.h, texts: ['Nan\'s rocking chair. It creaks "in time with the sea", which is a lie, but a lovely one.', 'The cushion is knitted in the colours of the tide: slate, foam and a surprising amount of orange.'] });
    var bk = P(6.3, 3.8, 0); shadowOn(g, 6.3, 3.8, 14, 5, 0.22);
    for (y = 0; y < 10; y++) { var bw2 = 11 - Math.abs(y - 6) * 0.4; R(g, bk[0] - bw2, bk[1] - y - 1, bw2 * 2, 1, (y & 1) ? '#c49a5a' : '#8f6a36'); } R(g, bk[0] - 12, bk[1] - 11, 25, 1, '#5e4220');
    bobber(g, bk[0] - 6, bk[1] - 13, '#d8483f'); bobber(g, bk[0] - 1, bk[1] - 14, '#f2c44e'); bobber(g, bk[0] + 5, bk[1] - 12, '#3a8a9a'); bobber(g, bk[0] + 9, bk[1] - 13, '#e8dcc0');
    add({ x: bk[0] - 14, y: bk[1] - 19, w: 28, h: 22, texts: ['A basket of cork floats and glass bobbers. One of them is a very bored apple.', 'Floats for the nets. Nan names the red ones. The red ones answer, but only the first time.'] });
    ropeCoil(g, P(6.3, 5.1, 0), 12, 5, '#c8aa6a');
    add({ x: P(6.3, 5.1, 0)[0] - 13, y: P(6.3, 5.1, 0)[1] - 12, w: 26, h: 14, texts: ['A coil of rope, thick as a sleepy cat. Nan uses it to haul up the boats and the occasional cow. (No cow has ever been seen.)'] });
    // ---- the door: an exit click zone (the door's own bell and a word as you leave)
    art.statics.unshift({ id: 'door', x: P(0.04, 5.6, 0)[0] - 4, y: P(0.04, 4.0, 54)[1] - 2, w: P(0.04, 4.0, 0)[0] - P(0.04, 5.6, 0)[0] + 8, h: P(0.04, 5.6, 0)[1] - P(0.04, 4.0, 54)[1] + 4, stop: true, fn: function (sc) { sc.say('Out into the sea air. Mind the gulls, and the knot.', P(0.04, 4.8, 58)[0], P(0.04, 4.8, 58)[1], 'parch'); setTimeout(function () { if (GW.Interior && GW.Interior.close && GW.Interior.isOpen && GW.Interior.isOpen() && GW.Interior.current() === 'cottage-nan') GW.Interior.close(); }, 650); } });
    art.statics.unshift({ id: 'window', x: P(3.6, 0.04, 0)[0] - 2, y: P(3.6, 0.04, 78)[1] - 2, w: 62, h: 62, stop: true, fn: function (sc) { sc.say(sc.def.windowLine(sc.curT || 0.4), P(4.5, 0.04, 80)[0], P(4.5, 0.04, 80)[1], 'parch'); } });
    // ---- the table (round, with a stool each side), a layered piece so people pass in front of and behind it
    var tl = layer(), t = tl.g, TH = 14, tcx = 3.65, tcy = 3.55;
    shadowOn(t, tcx, tcy + 0.08, 26, 8, 0.24);
    var pe = P(tcx, tcy, 0); R(t, pe[0] - 3, pe[1] - TH + 2, 7, TH - 2, OUT); R(t, pe[0] - 2, pe[1] - TH + 2, 5, TH - 2, '#7a4c2a'); R(t, pe[0] - 2, pe[1] - TH + 2, 1, TH - 2, '#b88250');
    [[-9, 0], [9, 0], [0, 4]].forEach(function (f) { line(t, pe[0], pe[1] - 3, pe[0] + f[0], pe[1] + f[1], OUT); line(t, pe[0], pe[1] - 4, pe[0] + f[0], pe[1] + f[1] - 1, '#7a4c2a'); R(t, pe[0] + f[0] - 1, pe[1] + f[1] - 1, 3, 2, OUT); });
    poly(t, ringPoly(tcx, tcy, 0.66, TH - 2, 22), OUT); poly(t, ringPoly(tcx, tcy, 0.64, TH - 2, 22), '#6a4428'); poly(t, ringPoly(tcx, tcy, 0.66, TH, 22), OUT); poly(t, ringPoly(tcx, tcy, 0.63, TH, 22), '#c8a070'); poly(t, ringPoly(tcx - 0.04, tcy - 0.04, 0.53, TH, 22), '#dab888');
    var cl = P(tcx, tcy + 0.05, TH); poly(t, [[cl[0] - 14, cl[1] - 1], [cl[0], cl[1] - 8], [cl[0] + 14, cl[1] - 1], [cl[0], cl[1] + 6]], '#e8dcc0'); for (k = -12; k < 12; k += 4) { R(t, cl[0] + k, cl[1] - 4 + Math.abs(k) / 3 - 2, 2, 1, '#c8503a'); }
    var tp = P(tcx - 0.2, tcy - 0.15, TH); R(t, tp[0] - 4, tp[1] - 7, 9, 7, OUT); R(t, tp[0] - 3, tp[1] - 6, 7, 5, '#d8c8a8'); R(t, tp[0] - 3, tp[1] - 6, 2, 5, '#f4ecd8'); R(t, tp[0] + 4, tp[1] - 5, 3, 3, OUT); R(t, tp[0] - 6, tp[1] - 6, 3, 2, OUT); R(t, tp[0] - 2, tp[1] - 9, 5, 2, OUT); R(t, tp[0] - 1, tp[1] - 8, 3, 1, '#a8433f');
    mug(t, P(tcx + 0.3, tcy + 0.1, TH), '#c8503a'); mug(t, P(tcx - 0.3, tcy + 0.3, TH), '#3a7a8a');
    var jr = P(tcx + 0.1, tcy - 0.3, TH); R(t, jr[0] - 3, jr[1] - 8, 7, 8, OUT); R(t, jr[0] - 2, jr[1] - 7, 5, 7, '#bfe6f0'); R(t, jr[0] - 2, jr[1] - 7, 1, 7, '#f0fff8'); R(t, jr[0] - 1, jr[1] - 5, 3, 1, '#d8483f');   // a jar of lamp-bugs? no: a jar of sea-glass
    candleOn(t, art, gg, P(tcx + 0.42, tcy - 0.18, TH), 6);
    pieces.t = tl.c;
    art.boxes = { t: [tcx - 0.7, tcy - 0.7, tcx + 0.7, tcy + 0.7] };
    var tz = zoneOf(tcx - 0.7, tcy - 0.7, tcx + 0.7, tcy + 0.7, 0, TH + 8); add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['A round table. Teapot, two mugs, a jar of sea-glass and a tablecloth stitched with small red fish. Cosy as a clam.', 'Nan\'s knitting goes here when it is not on the needles. It has opinions about being knitted.', 'The sea-glass is sorted by colour. The blue ones are "for luck". The brown ones are "for beer". Nan is thorough.'] });
    stool(g, 3.65, 4.5, 10, '#3a7a8a'); stool(g, 2.7, 3.55, 10, '#b8584a');
    // the leaning broom, the washing line of three socks
    var bm = P(6.55, 2.9, 0); R(g, bm[0] - 1, bm[1] - 38, 2, 38, OUT); R(g, bm[0], bm[1] - 37, 1, 36, '#a8703c'); R(g, bm[0] - 4, bm[1] - 7, 9, 7, OUT); R(g, bm[0] - 3, bm[1] - 6, 7, 5, '#d8b050'); for (k = -3; k < 4; k += 2) R(g, bm[0] + k, bm[1] - 6, 1, 5, '#a88a30');
    L.finishKit(K);
    art.pieces = pieces;
    var FI = mk(30 * 3, 18);
    for (k = 0; k < 3; k++) for (x = 0; x < 22; x++) { var fh = 3 + Math.round(6 * Math.abs(Math.sin(x * 0.7 + k * 1.9))) + (x > 5 && x < 17 ? 4 : 0); for (y = 0; y < fh; y++) R(FI.g, k * 30 + 4 + x, 17 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 5 ? '#ffb030' : '#e8582a'); }
    art.fire = FI.c;
    // Nan asleep in the bed: the same patchwork quilt raised over a sleeping shape, grey plait, a red nightcap on the pillow
    var sl = layer(), sg = sl.g, bp = P(bx0 + 0.42, by0 + 0.52, QZ + 3);
    for (i = 1; i < 6; i++) for (k = 0; k < 3; k++) {
      var sx0 = bx0 + 0.2 + i * 0.27, sx1 = sx0 + 0.27, sy0 = by0 + 0.04 + k * 0.33, sy1 = sy0 + 0.33, lift = 3 + (k === 1 ? 2 : 0) - (i > 4 ? 2 : 0), colr = qc[(i * 2 + k * 3) % 5];
      if (k === 2) poly(sg, [P(sx0, sy1, QZ), P(sx1, sy1, QZ), P(sx1, sy1, QZ + lift), P(sx0, sy1, QZ + lift)], mix(colr, '#2a1838', 0.35));
      poly(sg, [P(sx0, sy0, QZ + lift), P(sx1, sy0, QZ + lift), P(sx1, sy1, QZ + lift), P(sx0, sy1, QZ + lift)], k === 1 ? mix(colr, '#ffffff', 0.15) : colr);
    }
    disc(sg, bp[0] + 2, bp[1] - 4, 6, 4, OUT); disc(sg, bp[0] + 2, bp[1] - 4, 5, 3, '#c88a62'); R(sg, bp[0] - 2, bp[1] - 7, 9, 3, '#b8b8c4'); R(sg, bp[0] - 3, bp[1] - 10, 9, 4, '#d8483f'); R(sg, bp[0] + 4, bp[1] - 11, 3, 3, '#f4ecd8'); R(sg, bp[0] + 1, bp[1] - 4, 4, 1, '#7a4a32');
    art.sleeper = sl.c; art.zzAt = [bp[0] + 8, bp[1] - 14];
    ART_NAN = art;
    return art;
  }
  function jug(g, p, col) { R(g, p[0] - 3, p[1] - 9, 7, 9, OUT); R(g, p[0] - 2, p[1] - 8, 5, 8, col); R(g, p[0] - 2, p[1] - 8, 1, 8, mix(col, '#ffffff', 0.4)); R(g, p[0] + 2, p[1] - 8, 1, 8, mix(col, '#000000', 0.25)); R(g, p[0] - 1, p[1] - 11, 3, 3, OUT); R(g, p[0] - 1, p[1] - 10, 3, 2, mix(col, '#000000', 0.2)); R(g, p[0] + 4, p[1] - 7, 2, 4, OUT); R(g, p[0] + 4, p[1] - 6, 1, 2, col); }
  var NAN_OV = mkOverlays({
    hor: 0.55,
    windows: [{ wall: 'R', u0: 60, w: 26, h: 44, v0: 30, arch: true, scene: function (kind, g, w, h, hor) {
      var dark = kind === 'night';
      R(g, 0, hor - 1, 10, 2, dark ? '#0c1a10' : '#6a8a5a'); disc(g, 5, hor - 1, 6, 2, dark ? '#0c1a10' : '#7a9a68');                                 // the far headland
      R(g, 3, hor - 6, 2, 5, dark ? '#1a2038' : '#efe2c0'); R(g, 3, hor - 8, 2, 2, dark ? '#fff2a0' : '#b8453a');                                       // the lighthouse
      R(g, 0, h - 8, w, 3, dark ? '#1a1c2a' : '#7a5a3a'); for (var q = 2; q < w; q += 6) R(g, q, h - 12, 2, 6, dark ? '#1a1c2a' : '#5a3e26');           // the quay and its posts
      boatOnSea(g, 14, hor + 8, dark ? '#1a2038' : '#a8433f', dark ? '#2a3050' : '#f4ecd8', 1); boatOnSea(g, 5, hor + 15, dark ? '#1a2038' : '#2f6a8a', dark ? '#2a3050' : '#f2c44e', 1);
      if (dark) { R(g, 20, hor + 3, 2, 2, '#fff2a0'); R(g, 7, h - 14, 2, 2, '#ffd890'); }
    } }],
    shaft: function (P2) { return [P2(4.4, 0, 76), P2(5.3, 0, 52), P2(4.6, 4.4, 0), P2(3.3, 3.6, 0)]; }
  });
  function nanLine(t) {
    var n = L.nightOf(t).night;
    if (n > 0.5) return 'Black sea, bright stars. The lighthouse beam sweeps the water slowly, like a very patient hand.';
    if (t < 0.32 || t > 0.66) return 'Gold light on the harbour. Two boats bob by the quay, and a gull is arguing with its reflection.';
    return 'The quay, a few moored boats and the lighthouse, standing around being handsome. A gull is stealing something.';
  }
  var NAN = L.prep({ key: 'nan-tidewell', skin: 0xc88a62, hair: 0xb8b8c4, dress: 0x4a8a9a, hem: 0xd8c8a8, shawl: 0xe6cf86, shoe: 0x4a3024, kerchief: true, hat: 0xe6cf86, wide: false, glasses: false, pin: 0x2f7a8a, sprig: 0xd8483f, eye: 0x2b1c30, apron: 0xf0e8d8 });

  function spotsOf(base, extra) { var o = {}, k; for (k in base) o[k] = base[k]; for (k in extra) o[k] = extra[k]; return o; }
  function edgesOf(base, extra) { var o = {}, k; for (k in base) o[k] = base[k].slice(); for (k in extra) { o[k] = (o[k] || []).concat(extra[k]); extra[k].forEach(function (n) { o[n] = o[n] || []; if (o[n].indexOf(k) < 0) o[n].push(k); }); } return o; }
  var NH = { door: { x: 3.0, y: 1.6, face: 'right' }, A: { x: 3.2, y: 2.3 }, B: { x: 5.0, y: 2.7 }, C: { x: 2.1, y: 3.3 }, D: { x: 3.65, y: 5.0 }, E: { x: 5.2, y: 4.3 } };
  var NE = { door: ['A'], A: ['door', 'B', 'C'], B: ['A', 'E'], C: ['A', 'D'], D: ['C', 'E'], E: ['D', 'B'] };
  var NAN_TALK = {
    frame: ['Over, under, through. Over, under, through. Now find the hole.', 'Mending a net is mending a day: patient, and a little knotty.', 'This hole is the size of the one that got away. I would know.'],
    chair: ['Creak, creak. The sea has a rhythm. So does this chair.', 'Just resting my hands. They have been busy since the Great Mackerel Year.'],
    hearth: ['The kettle is shy. It boils when you look away.', 'Peat, driftwood, and one very stubborn log named Gerald.'],
    window: ['The tide is a slow clock. I can set my day by it.', 'Barnaby is late. Barnaby is always late. It is practically a tide of its own.'],
    dresser: ['Two cups, a chipped saucer, one mystery spoon. The usual.', 'Where did I put the good tin? Ah. Behind the not-so-good tin.'],
    sit: ['A cup of tea, a knot to tie, and nobody asking where the mackerel went. Perfect.', 'Knit one, purl one, drop the whole thing, sigh.'],
    click: ['Nan Tidewell, net-mender of the isle. Mind the knot on the wall. It is holding more than you think.', 'Come in, come in, wipe your feet. The mat is a little offended already.', 'Sit by the fire. Tea? It is mostly sea. In spirit.', 'Odo says the lamp hums at night. I say it is the net getting restless.'],
    arrive: ['Up with the gulls, as usual. Kettle, kettle, where are you?'], leave: ['Off to bed, old knees. Goodnight, knot. Goodnight, sea.']
  };
  GW.Interior.addRoom({
    key: 'cottage-nan', geom: G_NAN, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 }, zonePoly: function () { return null; },
    title: 'Nan Tidewell\'s Cottage', sub: 'The net-mender\'s home · Brinehaven Isle', subClosed: 'Nan is asleep (shh!)',
    paint: paintNan, overlays: NAN_OV, windowLine: nanLine,
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-nan-', cr = L.crisp, ADDB = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
      cr(sc, T0 + 'tab', art.pieces.t); sc.frames(cr(sc, T0 + 'fire', art.fire), 3, 30, 18); cr(sc, T0 + 'sleep', art.sleeper);
      sc.fireAt = art.fireAt; sc.def = this;
      sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
      sc.fire2 = A(sc.add.image(art.fireAt[0] - 5, art.fireAt[1] - 1, T0 + 'fire', 'f1').setOrigin(0.5, 1).setDepth(3.05));
      var bb = art.boxes.t;
      sc.tabImg = A(sc.add.image(0, 0, T0 + 'tab').setOrigin(0, 0).setDepth(100 + (bb[2] + bb[3]) * 10));
      sc.boxes = [{ x0: bb[0], y0: bb[1], x1: bb[2], y1: bb[3], img: sc.tabImg }];
      sc.sleepImg = A(sc.add.image(0, 0, T0 + 'sleep').setOrigin(0, 0).setDepth(4).setAlpha(night(L.timeNow()) ? 1 : 0));
      sc.beamGlow = A(sc.add.image(P(4.5, 0, 62)[0], P(4.5, 0, 62)[1], 'gwi-sparkle', 'f1').setDepth(5215).setBlendMode(ADDB).setScale(2.4).setAlpha(0));
      ambient(sc, 'cottage');
    },
    tick: function (sc, dt, t, time) {
      sc.curT = t; var ni = L.nightOf(t).night, nk = L.nightOf(t).k, nan = sc.people[0], asleep = night(t) && (!nan || nan.away);
      if (sc.closing && sc.ambOff) sc.ambOff();
      sc.fire.setFrame('f' + (Math.floor(time / 120) % 3)); sc.fire2.setFrame('f' + (Math.floor(time / 140 + 1) % 3)); sc.fire.setScale(0.6 + 0.04 * Math.sin(time / 240)); sc.fire2.setScale(0.42); sc.fire.setAlpha(0.82 + 0.18 * nk);
      sc.beamGlow.setAlpha(ni > 0.3 ? (0.12 + 0.28 * (0.5 + 0.5 * Math.sin(time / 1300))) * ni : 0);
      var sa = sc.sleepImg.alpha, tgt = asleep ? 1 : 0; sc.sleepImg.setAlpha(sa + Math.max(-dt / 700, Math.min(dt / 700, tgt - sa)));
      if (asleep && sc.sleepImg.alpha > 0.9) { sc.zzT = (sc.zzT || 1500) - dt; if (sc.zzT <= 0) { sc.zzT = 3200 + Math.random() * 1400; sc.puff(sc.art.zzAt[0], sc.art.zzAt[1], 'gwi-zzz', -10, 2400, 5245); } }
      sc.smokeT = (sc.smokeT || 1500) - dt; if (sc.smokeT <= 0) { sc.smokeT = 1900 + Math.random() * 1200; var fa = sc.art.fireAt; sc.puff(fa[0] + (Math.random() * 10 - 5), fa[1] - 30, 'gwi-steam', -14, 2600, 5240); }
      sc.kettleT = (sc.kettleT || 900) - dt; if (sc.kettleT <= 0) { sc.kettleT = 700 + Math.random() * 500; sc.puff(sc.art.kettle[0] + 6, sc.art.kettle[1] - 3, 'gwi-steam', -16, 1700, 5242); }
    },
    people: [{
      name: 'Nan Tidewell', role: 'Net-mender', look: NAN, leaveAct: 'Yawning and heading for the bed', awayAct: 'Asleep under the patchwork quilt', doorFx: function () { /* the bedside is her "door": no door swings open */ },
      present: function (t) { return t >= 0.22 && t < 0.9; },
      start: function (t) { return t < 0.55 ? 'frame' : 'tableA'; },
      spots: spotsOf(NH, {
        frame: { x: 6.0, y: 2.8, face: 'up', anim: 'weave', act: 'Mending a net on the frame', wait: [10000, 16000] },
        chair: { x: 1.6, y: 2.55, z: 4, face: 'down', anim: 'sit', act: 'Rocking by the fire', wait: [9000, 14000] },
        hearth: { x: 1.3, y: 1.3, face: 'up', anim: 'reach', act: 'Seeing to the kettle', wait: [3200, 3200] },
        window: { x: 4.5, y: 1.0, face: 'up', anim: 'idle', act: 'Watching the harbour', wait: [6000, 9000] },
        dresser: { x: 5.9, y: 1.0, face: 'up', anim: 'reach', act: 'Fetching the good tin', wait: [3200, 3200] },
        tableA: { x: 3.65, y: 4.5, z: 4, face: 'down', anim: 'sit', act: 'Having tea and knitting', wait: [9000, 14000] },
        tableB: { x: 2.7, y: 3.55, z: 4, face: 'down', anim: 'sit', act: 'Knotting by lamplight', wait: [9000, 13000] }
      }),
      edges: edgesOf(NE, { A: ['chair', 'hearth', 'window'], B: ['frame', 'dresser', 'window'], C: ['tableB'], D: ['tableA'] }),
      next: function (at, t) {
        var pool = t < 0.55 ? ['frame', 'frame', 'window', 'chair', 'hearth', 'dresser', 'tableA'] : ['tableA', 'tableB', 'chair', 'hearth', 'window', 'frame'];
        pool = pool.filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0];
      },
      lines: NAN_TALK
    }]
  });

  // =====================================================================================================================
  // 2. THE BOAT-BUILDER'S COTTAGE (Barnaby's spare room with the half-built model ship)
  // =====================================================================================================================
  var G_BOAT = { nx: 8, ny: 6, wh: 92 }, ART_BOAT = null;
  function wheelArt() {                                // a ship's wheel, eight spokes, brass hub
    var c = cvs(22, 22), g = c.g, k, a;
    disc(g, 11, 11, 10, 10, OUT); disc(g, 11, 11, 9, 9, '#8a5a34'); disc(g, 11, 11, 7, 7, '#3a2418'); disc(g, 11, 11, 6, 6, '#26332e');
    for (k = 0; k < 8; k++) { a = k / 8 * Math.PI * 2; for (var r = 2; r < 11; r++) R(g, Math.round(11 + Math.cos(a) * r), Math.round(11 + Math.sin(a) * r), 1, 1, '#c8955f'); R(g, Math.round(11 + Math.cos(a) * 10) - 1, Math.round(11 + Math.sin(a) * 10) - 1, 3, 3, '#e0b27a'); }
    disc(g, 11, 11, 2, 2, OUT); disc(g, 11, 11, 1, 1, BRASS[2]);
    return c.c;
  }
  function pegboard() {
    var c = cvs(50, 28), g = c.g, k;
    R(g, 0, 0, 50, 28, OUT); R(g, 1, 1, 48, 26, '#8a6a48'); R(g, 1, 1, 48, 2, '#a88a62'); R(g, 1, 25, 48, 2, '#6a4e32');
    for (var y = 5; y < 25; y += 4) for (var x = 4; x < 48; x += 4) R(g, x, y, 1, 1, '#5a4430');
    R(g, 5, 5, 11, 2, '#c8ccd8'); poly(g, [[5, 7], [16, 7], [16, 13]], '#b8bcc8'); for (k = 6; k < 16; k += 2) R(g, k, 7, 1, 1, '#8a8e9a'); R(g, 3, 4, 3, 5, '#a8433f');       // hand saw
    R(g, 21, 5, 2, 12, '#a8703c'); R(g, 18, 4, 8, 4, '#6a6e7a'); R(g, 18, 4, 8, 1, '#aab0be');                                                  // hammer
    [[28, '#c8403a'], [31, '#d8b83a'], [34, '#3a8a9a'], [37, '#5a8a52']].forEach(function (ch) { R(g, ch[0], 5, 2, 10, '#c8ccd8'); R(g, ch[0], 14, 2, 7, ch[1]); });  // chisels
    R(g, 41, 5, 6, 14, '#a8703c'); R(g, 42, 6, 4, 12, '#c8955f'); R(g, 43, 9, 2, 6, '#6a4a2a');                                                // a plane
    R(g, 5, 17, 20, 4, '#e8d89a'); for (k = 6; k < 25; k += 3) R(g, k, 17, 1, 2, '#3a2c22');                                                   // a rule
    return c.c;
  }
  function modelBottle() {                              // the egg: a green bottle lying on its cradle with a ship inside that is bigger than the bottle
    var c = cvs(44, 26), g = c.g, k;
    disc(g, 20, 15, 18, 9, OUT); R(g, 34, 9, 9, 10, OUT);
    disc(g, 20, 15, 17, 8, '#3f8a6a'); disc(g, 20, 14, 15, 6, '#a8dcc0'); disc(g, 20, 13, 12, 4, '#c8ecd8'); R(g, 34, 11, 8, 6, '#3f8a6a'); R(g, 35, 12, 7, 4, '#a8dcc0');
    R(g, 42, 11, 1, 6, '#c79460'); R(g, 43, 12, 1, 4, '#c79460');                                                  // the cork, dangling off the neck
    R(g, 6, 12, 3, 1, '#ffffff'); R(g, 5, 13, 1, 3, '#ffffff'); R(g, 8, 10, 6, 1, '#e8fff4');
    poly(g, [[7, 17], [31, 17], [28, 21], [10, 21]], '#7a4c2a'); R(g, 8, 17, 22, 1, '#c8955f'); for (k = 11; k < 28; k += 4) R(g, k, 18, 1, 3, '#4a2c1c');         // the hull
    R(g, 31, 16, 7, 1, '#5e3a26'); R(g, 37, 15, 4, 1, '#5e3a26'); R(g, 41, 14, 3, 1, '#c8955f');                                             // the bowsprit pokes out of the neck
    [[13, 2, 10], [20, 0, 13], [27, 4, 9]].forEach(function (m) { R(g, m[0], m[1], 1, m[2] + 4, '#4a2c1c'); poly(g, [[m[0] + 1, m[1] + 1], [m[0] + 7, m[1] + m[2] - 2], [m[0] + 1, m[1] + m[2] - 2]], '#f6ecd8'); poly(g, [[m[0] - 1, m[1] + 2], [m[0] - 6, m[1] + m[2] - 3], [m[0] - 1, m[1] + m[2] - 3]], '#e8dcc0'); });   // three masts, taller than the bottle
    R(g, 20, 0, 5, 1, '#d8483f'); R(g, 20, 0, 1, 2, '#d8483f');
    R(g, 11, 6, 3, 1, '#ffffff'); R(g, 10, 7, 1, 1, '#ffffff'); R(g, 22, 3, 1, 3, '#ffffff'); R(g, 26, 5, 4, 1, '#c8ecd8');                         // cracks of light where the masts leave the glass
    R(g, 3, 20, 36, 4, OUT); R(g, 4, 20, 34, 3, '#8a5a34'); R(g, 4, 20, 34, 1, '#c8955f');                                                      // the cradle
    return c.c;
  }
  function paintBoat() {
    L.setGeom(G_BOAT);
    if (ART_BOAT && !ART_BOAT._freed) return ART_BOAT;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, art, i, k, x, y, rs = rng(47);
    function circ(F, cx, cv, r, col) { for (var d = -r; d <= r; d++) { var h = Math.floor(Math.sqrt(r * r - d * d + 0.5)); F(cx + d, cv - h, 1, h * 2 + 1, col); } }
    var K = L.roomKit({
      seed: 7373, door: { none: true },
      plaster: [['#d8e0d2', '#c8d2c4', '#aebcaf'], ['#b4c0b2', '#a6b3a3', '#8c9c8d']],
      wains: { base: '#2a2420', panel: '#463828', hi: '#6a5238', lo: '#1c140e', rail: '#8a6a48', mid: '#54402c' },
      postsR: [[0, 3], [124, 3]], postsL: [[0, 3], [92, 3]], noWindow: true,
      floorFn: function (ix, iy, x, y) {
        var row = Math.floor(iy / 0.45), off = (row * 1.6) % 2.4, seg = Math.floor((ix + off) / 2.4), fu = (ix + off) / 2.4 - seg, fv = iy / 0.45 - row;
        var t = ((row * 5 + seg * 9) % 6) / 6, c = mix('#c8aa7c', '#a98a60', t);
        if (fv < 0.12 || fu < 0.012) c = '#6a5238'; else if (fv < 0.26) c = mix(c, '#e8cc9c', 0.2);
        if (Math.sin(ix * 6 + row * 2.3) > 0.9) c = mix(c, '#7a6040', 0.4);
        if (((x * 7 + y * 13) % 11) === 0) c = mix(c, '#5a4430', 0.3);
        if (((x * 11 + y * 3) % 19) === 0) c = mix(c, '#f4e4b8', 0.6);                      // shavings
        if (Math.sin(ix * 3.1 + iy * 2.3) > 0.97) c = mix(c, '#2a2018', 0.35);            // tar drips
        return c;
      },
      decor: function (WR, WL, arch) {
        [WR, WL].forEach(function (W, wi) {
          var len = wi ? NY * 16 : NX * 16;
          W.F(0, WH - 13, len, 10, W.D('#4a3222')); W.F(0, WH - 5, len, 2, W.D('#7a5434')); W.F(0, WH - 13, len, 1, W.D('#26160e')); W.F(0, WH - 11, len, 1, W.D('#5a3c28'));
          for (i = 6; i < len - 4; i += 19 + (i * 3) % 9) W.F(i, WH - 10, 1, 5, W.D('#2e1c12'));
        });
        // right wall: a wide sea window with plain shutters
        arch(WR.F, 70, 34, 28, 50, '#2a1e14'); arch(WR.F, 72, 30, 30, 46, '#a07a50');
        WR.F(66, 25, 42, 3, '#c8a070'); WR.F(66, 25, 42, 1, '#e8c898'); WR.F(66, 22, 42, 3, '#5a3a24');
        WR.F(62, 30, 7, 44, '#3a6a7a'); WR.F(63, 30, 1, 44, '#5a8a9a'); for (y = 32; y < 72; y += 6) WR.F(64, y, 4, 1, '#2a4a58');
        WR.F(108, 30, 6, 44, '#3a6a7a'); WR.F(109, 30, 1, 44, '#5a8a9a'); for (y = 32; y < 72; y += 6) WR.F(110, y, 3, 1, '#2a4a58');
        // the stove pipe through the wall
        WR.F(117, 44, 5, 40, '#3a3a46'); WR.F(117, 44, 1, 40, '#6a6a7a'); WR.F(115, 60, 9, 3, '#4a4a58'); WR.F(115, 60, 9, 1, '#8a8a9a');
        // left wall: the door, a pale-blue one
        var du = 70;
        arch(WL.F, du - 3, 30, 0, 56, WL.D('#2a1810')); arch(WL.F, du - 1, 26, 0, 52, WL.D('#6a4a30'));
        arch(WL.F, du, 24, 2, 48, WL.D('#8aa8a0'));
        for (i = du + 3; i < du + 22; i += 4) WL.F(i, 2, 1, 46, WL.D('#6a8a84'));
        WL.F(du, 12, 24, 3, WL.D('#3a4a4a')); WL.F(du, 32, 24, 3, WL.D('#3a4a4a'));
        for (i = du + 2; i < du + 22; i += 6) { WL.F(i, 12, 2, 3, WL.D(IRON[1])); WL.F(i, 32, 2, 3, WL.D(IRON[1])); }
        circ(WL.F, du + 18, 24, 3, WL.D(BRASS[1])); circ(WL.F, du + 18, 24, 1, WL.D('#3a2418'));
        // a row of little paper boats pinned under the beam
        for (i = 6; i < NX * 16 - 20; i += 11) WR.F(i, WH - 22 - (i % 22 < 11 ? 1 : 0), 6, 4, ['#f4ecd8', '#d8483f', '#f2c44e', '#3f7a86'][(i / 11 | 0) % 4]);
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg; art = K.art;
    function add(s) { art.statics.push(s); return s; }
    // ---- the pegboard of tools over the workbench, and the workbench (right wall, ix 0.45 .. 3.75)
    var PB = pegboard(), pz = wallBlit(g, 'R', 1.3, 0.04, 36, PB);
    add({ x: pz.x, y: pz.y, w: pz.w, h: pz.h, texts: ['A pegboard of tools, each with its outline drawn in chalk. One outline is a mystery. The tool has never been found.', 'Saw, hammer, chisels, plane. Barnaby knows where every one is. He is wrong about the plane.', 'A rule marked in "hands", "thumbs" and "a bit". Boat-builders have their own units.'] });
    var wx0 = 1.35, wx1 = 4.25, wy0 = 0.08, wy1 = 0.95, WZ = 19;
    shadowOn(g, 2.8, 0.62, 56, 12, 0.22);
    [wx0 + 0.08, wx1 - 0.2].forEach(function (lx) { box(g, lx, wy0 + 0.06, lx + 0.14, wy1 - 0.08, 0, WZ, '#8a5a34', '#6a4228', '#5a3820'); });
    box(g, wx0, wy0, wx1, wy1, WZ - 3, WZ, '#d8b078', '#a8783e', '#8a5a34');
    var sh = P(wx0 + 0.3, wy1 - 0.05, 7); var sh2 = P(wx1 - 0.3, wy1 - 0.05, 7); line(g, sh[0], sh[1], sh2[0], sh2[1], '#6a4228'); line(g, sh[0], sh[1] + 1, sh2[0], sh2[1] + 1, '#8a5a34');
    var vs = P(wx0 + 0.25, wy1 - 0.15, WZ); R(g, vs[0] - 3, vs[1] - 8, 7, 8, OUT); R(g, vs[0] - 2, vs[1] - 7, 5, 6, '#6a6e7a'); R(g, vs[0] - 2, vs[1] - 7, 5, 1, '#aab0be'); R(g, vs[0] + 3, vs[1] - 5, 4, 1, '#6a6e7a'); R(g, vs[0] + 6, vs[1] - 7, 1, 5, '#6a6e7a');    // vice
    var hp = P(2.25, 0.55, WZ); R(g, hp[0] - 6, hp[1] - 4, 13, 4, OUT); R(g, hp[0] - 5, hp[1] - 3, 11, 2, '#c8955f'); R(g, hp[0] - 3, hp[1] - 5, 4, 2, '#a8433f'); R(g, hp[0] - 5, hp[1] - 3, 11, 1, '#e0b27a');   // hand plane
    for (k = 0; k < 4; k++) { var cu = P(2.7 + k * 0.1, 0.35 + (k & 1) * 0.2, WZ); R(g, cu[0] - 2, cu[1] - 1, 5, 1, '#f4e4b8'); R(g, cu[0] - 1, cu[1] - 2, 2, 1, '#f4e4b8'); }    // curls of wood
    var tn = P(3.9, 0.7, WZ); R(g, tn[0] - 4, tn[1] - 6, 9, 6, OUT); R(g, tn[0] - 3, tn[1] - 5, 7, 4, '#c8ccd8'); R(g, tn[0] - 3, tn[1] - 5, 7, 1, '#eef2f8'); R(g, tn[0] - 2, tn[1] - 3, 5, 1, '#8a8e9a');    // tin of nails
    var mr = P(3.3, 0.3, WZ); R(g, mr[0] - 1, mr[1] - 8, 3, 8, '#a8703c'); R(g, mr[0] - 4, mr[1] - 10, 9, 4, OUT); R(g, mr[0] - 3, mr[1] - 9, 7, 2, '#8a5a34'); R(g, mr[0] - 3, mr[1] - 9, 7, 1, '#c8955f');   // mallet
    var wz = zoneOf(wx0, wy0, wx1, wy1, 0, WZ + 4); add({ x: wz.x, y: wz.y, w: wz.w, h: wz.h, texts: ['The workbench. Scarred, oily and loved. Every mark is a boat that was almost finished.', 'A vise, a plane, a mallet and a tin of nails. Barnaby says every great vessel began with a bad cut.', 'Wood curls, a pencil behind nothing in particular. The bench smells of pine and tar and secrets.'] });
    // the egg: the ship in the bottle that is bigger than the bottle, lying on the bench by the window end
    var MB = modelBottle(), bp0 = P(3.0, 0.5, WZ);
    g.drawImage(MB, bp0[0] - 22, bp0[1] - 24);
    halo(mg, bp0[0], bp0[1] - 12, 14, '#bff0d8', 0.25);
    art.eggs['half-built-boat'] = { sx: bp0[0] + 2, sy: bp0[1] - 18 };
    art.statics.unshift({ x: bp0[0] - 23, y: bp0[1] - 25, w: 46, h: 28, egg: 'half-built-boat', fn: function () { amb('roomCue', 'creak'); }, texts: [
      'A ship in a bottle, except the ship is bigger than the bottle. Barnaby: "It went in small. It has not stopped growing since." The bottle has not complained.',
      'The masts poke out through the glass. The bowsprit pokes out of the neck. Barnaby says that is "how you know it is a real ship".',
      'Three masts, a very small flag and a very large problem. The cork sits next to it, looking guilty.'] });
    // ---- the window sill: a shell, a coil of twine; lamp on a bracket
    function wallLamp(wall, a, v) { var p = wall === 'R' ? P(a, 0.12, v) : P(0.12, a, v); R(g, p[0] - 1, p[1] - 4, 3, 8, IRON[2]); lanternAt(g, gg, mg, art, p[0], p[1] + 2, 6); }
    wallLamp('R', 1.2, 78); wallLamp('R', 6.75, 80); wallLamp('L', 5.15, 74);
    // ---- the cabin stove (right wall, far end): round iron belly, a door that glows, a kettle on top
    var sx = 7.0, sy = 0.85, st = P(sx, sy, 0); shadowOn(g, sx, sy + 0.1, 17, 6, 0.26);
    R(g, st[0] - 7, st[1] - 5, 2, 6, OUT); R(g, st[0] + 6, st[1] - 5, 2, 6, OUT); R(g, st[0] - 6, st[1] - 5, 1, 5, IRON[1]); R(g, st[0] + 6, st[1] - 5, 1, 5, IRON[1]);
    disc(g, st[0], st[1] - 17, 10, 14, OUT); disc(g, st[0], st[1] - 17, 9, 13, '#3a3a46'); disc(g, st[0] - 2, st[1] - 19, 5, 9, '#5a5a6a'); R(g, st[0] - 7, st[1] - 24, 1, 12, '#7a7a8a');
    R(g, st[0] - 9, st[1] - 31, 19, 3, OUT); R(g, st[0] - 8, st[1] - 30, 17, 2, '#6a6a7a');
    R(g, st[0] - 4, st[1] - 20, 9, 8, OUT); R(g, st[0] - 3, st[1] - 19, 7, 6, '#ffb030'); R(g, st[0] - 2, st[1] - 18, 5, 4, '#ffe890'); R(g, st[0] - 3, st[1] - 19, 7, 1, '#8a4a1a');
    art.flames.push([st[0], st[1] - 14, 5300]); halo(gg, st[0], st[1] - 16, 36, '#ff9a40', 0.55); halo(gg, st[0], st[1] - 16, 16, '#ffd070', 0.5);
    var kp = P(sx - 0.05, sy, 22); R(g, kp[0] - 5, kp[1] - 7, 11, 8, OUT); R(g, kp[0] - 4, kp[1] - 6, 9, 6, '#c8903a'); R(g, kp[0] - 4, kp[1] - 6, 2, 6, '#f2c44e'); R(g, kp[0] + 5, kp[1] - 5, 3, 2, OUT); R(g, kp[0] - 2, kp[1] - 10, 5, 3, OUT); R(g, kp[0] - 1, kp[1] - 9, 3, 1, '#f2c44e');
    art.kettle = [kp[0] + 5, kp[1] - 7];
    var szs = zoneOf(sx - 0.55, sy - 0.5, sx + 0.55, sy + 0.5, 0, 34); add({ x: szs.x, y: szs.y, w: szs.w, h: szs.h, id: 'stove', fn: function (sc) { sc.burst(sc.art.kettle[0] - 6, sc.art.kettle[1] + 6, 'gwi-ember', 8, null, 30); }, texts: ['A pot-bellied stove with a heart of coals and a very small opinion about draughts.', 'The kettle is always on. Barnaby says tea is the real ballast.', 'It ticks as it cools, like a clock that has given up on the hour.'] });
    // ---- the bunk (left wall, iy 0.3 .. 2.65): two berths, a lee rail, a blue blanket and Barnaby's sou'wester on the post
    var by0 = 0.3, by1 = 2.7, bxA = 0.06, bxB = 1.15;
    shadowOn(g, 0.6, 1.5, 22, 22, 0.22);
    poly(g, [P(bxA, by0, 0), P(bxA, by1, 0), P(bxA, by1, 58), P(bxA, by0, 58)], '#4a3626');                                    // back boards
    box(g, bxA, by0, bxB, by1, 0, 8, '#a8783e', '#7a5430', '#5e3e22');                                                            // lower frame
    poly(g, [P(bxA + 0.06, by0 + 0.05, 8), P(bxB - 0.06, by0 + 0.05, 8), P(bxB - 0.06, by1 - 0.05, 8), P(bxA + 0.06, by1 - 0.05, 8)], '#e8dcc0');
    var lz = 11; poly(g, [P(bxA + 0.06, by0 + 0.05, lz), P(bxB - 0.06, by0 + 0.05, lz), P(bxB - 0.06, by1 - 0.05, lz), P(bxA + 0.06, by1 - 0.05, lz)], '#d8cfb8');
    poly(g, [P(bxB - 0.06, by0 + 0.05, 8), P(bxB - 0.06, by1 - 0.05, 8), P(bxB - 0.06, by1 - 0.05, lz), P(bxB - 0.06, by0 + 0.05, lz)], '#b8ae98');
    poly(g, [P(bxA + 0.08, by0 + 0.08, lz + 1), P(bxA + 0.55, by0 + 0.08, lz + 1), P(bxA + 0.55, by0 + 0.62, lz + 1), P(bxA + 0.08, by0 + 0.62, lz + 1)], '#f4ecd8');    // pillow
    [[bxA + 0.02, by0], [bxB - 0.1, by0], [bxA + 0.02, by1 - 0.1], [bxB - 0.1, by1 - 0.1]].forEach(function (pp) { box(g, pp[0], pp[1], pp[0] + 0.1, pp[1] + 0.1, 0, 56, '#9a6a3a', '#7a5028', '#5e3e22'); });
    box(g, bxA, by0, bxB, by1, 34, 38, '#a8783e', '#7a5430', '#5e3e22');                                                          // upper berth
    var uz = 40; poly(g, [P(bxA + 0.06, by0 + 0.05, uz), P(bxB - 0.06, by0 + 0.05, uz), P(bxB - 0.06, by1 - 0.05, uz), P(bxA + 0.06, by1 - 0.05, uz)], '#6a98b8');
    for (k = 0; k < 5; k++) { var ub0 = P(bxA + 0.06, by0 + 0.05 + k * 0.48, uz), ub1 = P(bxB - 0.06, by0 + 0.05 + k * 0.48, uz); line(g, ub0[0], ub0[1], ub1[0], ub1[1], '#8ab8d8'); }
    var duf = P(0.55, 2.0, uz); R(g, duf[0] - 7, duf[1] - 7, 14, 7, OUT); R(g, duf[0] - 6, duf[1] - 6, 12, 5, '#8a7a52'); R(g, duf[0] - 6, duf[1] - 6, 12, 1, '#b8a876'); R(g, duf[0] + 6, duf[1] - 5, 3, 3, OUT);   // a duffel bag on the top berth
    var lr0 = P(bxB, by0, 52), lr1 = P(bxB, by1, 52); line(g, lr0[0], lr0[1], lr1[0], lr1[1], '#c8955f'); line(g, lr0[0], lr0[1] + 1, lr1[0], lr1[1] + 1, '#8a5a34');
    var sw = P(bxB - 0.05, by1 - 0.05, 50); R(g, sw[0] - 5, sw[1] - 7, 11, 5, OUT); R(g, sw[0] - 4, sw[1] - 6, 9, 3, '#1f2c4a'); R(g, sw[0] - 7, sw[1] - 3, 15, 3, OUT); R(g, sw[0] - 6, sw[1] - 3, 13, 2, '#2c4a72'); R(g, sw[0] - 3, sw[1] - 6, 3, 1, '#4a6a9a');   // the sou'wester on the rail
    art.bunkRect = zoneOf(bxA, by0, bxB, by1, 0, 58);
    add({ x: art.bunkRect.x, y: art.bunkRect.y, w: art.bunkRect.w, h: art.bunkRect.h, id: 'bunk', fn: function () { amb('roomCue', 'creak'); }, text: function (sc) {
      var a = night(sc.curT || 0.4) ? ['A hump in the lower berth, snoring like a foghorn with a head cold. The sou\'wester on the rail twitches in time.', 'Barnaby is asleep. A white beard rises and falls over the blanket. Somewhere in a dream, a very slow ferry sails on.'] : ['Two berths, a blue blanket and a duffel bag. The lower bunk is neat as a ship. The top one has never been slept in. Barnaby says it is "reserved for storms".', 'Barnaby\'s bunk. A sou\'wester hangs on the rail. It is waiting for him to come back from the crossing.'];
      return a[(Math.random() * a.length) | 0];
    } });
    // ---- the ship's wheel on the left wall
    var WH2 = wheelArt(), whz = wallBlit(g, 'L', 2.85, 0.04, 34, WH2);
    add({ x: whz.x, y: whz.y, w: whz.w, h: whz.h, texts: ['A ship\'s wheel, retired. It turns nothing. Barnaby gives it a spin on his way past. It always comes back to north-ish.', 'The wheel of the Old Gull, which sank in a puddle in the year of the Great Tide. The puddle was very large.'] });
    // ---- a little drafting table with the plans for the boat, by the door (left front)
    var dtx0 = 1.7, dtx1 = 3.0, dty0 = 4.6, dty1 = 5.5, DZ = 17;
    shadowOn(g, 2.35, 5.05, 28, 9, 0.24);
    [[dtx0 + 0.05, dty0 + 0.05], [dtx1 - 0.15, dty0 + 0.05], [dtx0 + 0.05, dty1 - 0.15], [dtx1 - 0.15, dty1 - 0.15]].forEach(function (lp) { box(g, lp[0], lp[1], lp[0] + 0.1, lp[1] + 0.1, 0, DZ, '#8a5a34', '#6a4228', '#5a3820'); });
    box(g, dtx0, dty0, dtx1, dty1, DZ - 3, DZ, '#c8955f', '#9a6a40', '#7a4c2a');
    poly(g, [P(dtx0 + 0.08, dty0 + 0.08, DZ + 0.5), P(dtx1 - 0.08, dty0 + 0.08, DZ + 0.5), P(dtx1 - 0.08, dty1 - 0.08, DZ + 0.5), P(dtx0 + 0.08, dty1 - 0.08, DZ + 0.5)], '#e8dcb0');
    var pl = P(2.2, 5.0, DZ); line(g, pl[0] - 8, pl[1] - 1, pl[0] + 8, pl[1] - 5, '#3a6a9a'); line(g, pl[0] - 6, pl[1] + 1, pl[0] + 4, pl[1] - 3, '#3a6a9a'); line(g, pl[0] - 8, pl[1] - 2, pl[0] - 2, pl[1] - 4, '#c8403a');
    mug(g, P(2.75, 4.85, DZ), '#3a7a8a'); candleOn(g, art, gg, P(1.95, 4.9, DZ), 5);
    var dz = zoneOf(dtx0, dty0, dtx1, dty1, 0, DZ + 6); add({ x: dz.x, y: dz.y, w: dz.w, h: dz.h, texts: ['The plans for a boat called the Pelican. The plan says "a boat". The boat says "a bit of a boat". Both are right.', 'Measurements in three inks, with notes like "ask Nan" and "NOT like last time". The mug has a ring on it. So does the plan.', 'A pencil, a candle and a half-eaten biscuit. Barnaby builds boats the way other people build suspense.'] });
    stool(g, 2.35, 5.85, 10, '#3a6a7a');
    // ---- the half-built skiff on trestles in the middle of the floor: keel, stem, ribs, three strakes of planking
    var kx0 = 2.6, kx1 = 6.3, ky = 3.4, KZ = 14;
    shadowOn(g, 4.5, 3.5, 66, 16, 0.24);
    [3.4, 5.6].forEach(function (tx) { [ky - 0.5, ky + 0.5].forEach(function (ty) { box(g, tx - 0.06, ty - 0.06, tx + 0.06, ty + 0.06, 0, KZ - 1, '#8a5a34', '#6a4228', '#5a3820'); }); var t0 = P(tx, ky - 0.5, KZ - 1), t1 = P(tx, ky + 0.5, KZ - 1); line(g, t0[0], t0[1], t1[0], t1[1], '#a8703c'); line(g, t0[0], t0[1] + 1, t1[0], t1[1] + 1, '#6a4228'); });
    var kp0 = P(kx0, ky, KZ), kp1 = P(kx1, ky, KZ); line(g, kp0[0], kp0[1] - 1, kp1[0], kp1[1] - 1, OUT); line(g, kp0[0], kp0[1], kp1[0], kp1[1], '#c8955f'); line(g, kp0[0], kp0[1] + 1, kp1[0], kp1[1] + 1, '#8a5a34');
    var stp0 = P(kx1, ky, KZ), stp1 = P(kx1 + 0.15, ky, KZ + 30); line(g, stp0[0], stp0[1], stp1[0], stp1[1], OUT); line(g, stp0[0] + 1, stp0[1], stp1[0] + 1, stp1[1], '#c8955f'); line(g, stp0[0] - 1, stp0[1], stp1[0] - 1, stp1[1], '#a8783e');     // stem post
    var sp1 = P(kx0, ky, KZ), sp2 = P(kx0 - 0.1, ky, KZ + 22); line(g, sp1[0], sp1[1], sp2[0], sp2[1], OUT); line(g, sp1[0] + 1, sp1[1], sp2[0] + 1, sp2[1], '#c8955f');                                            // stern post
    var NR = 8;
    function ribAt(i, side) {                                // one frame: a curve from the keel up and out to the gunwale
      var u = i / (NR - 1), ix = kx0 + 0.3 + u * (kx1 - kx0 - 0.6), beam = 1.05 * Math.sin(Math.PI * (0.1 + 0.82 * u)), top = 16 + 24 * Math.sin(Math.PI * (0.15 + 0.7 * u)) + u * 9;
      var pts = [], j; for (j = 0; j <= 10; j++) { var s2 = j / 10; pts.push(P(ix, ky + side * beam * Math.pow(s2, 0.75), KZ + (1 - Math.cos(s2 * 1.2)) * top * 0.9 + s2 * 2)); }
      return pts;
    }
    function thick(a, b, col) { line(g, a[0], a[1] - 1, b[0], b[1] - 1, OUT); line(g, a[0], a[1], b[0], b[1], col); line(g, a[0] + 1, a[1], b[0] + 1, b[1], col); line(g, a[0], a[1] + 1, b[0], b[1] + 1, OUT); }
    for (i = 1; i < NR; i++) { var rA = ribAt(i, -1); for (k = 0; k < rA.length - 1; k++) thick(rA[k], rA[k + 1], '#a8783e'); }       // the far ribs (open)
    for (i = 0; i < NR; i++) { var rB = ribAt(i, 1); for (k = 0; k < rB.length - 1; k++) thick(rB[k], rB[k + 1], '#c8955f'); }       // the near ribs, then the planks go over them
    for (i = 0; i < NR - 1; i++) { var ga = ribAt(i, -1)[10], gb = ribAt(i + 1, -1)[10]; thick(ga, gb, '#e0b27a'); }               // the far gunwale
    var strake = [[0, 3.4, 1], [3.4, 6.8, 2], [6.8, 10, 4]], PC = ['#e6b87e', '#d8a468', '#ecc590'];
    strake.forEach(function (sd, sk) {
      var pa = [], pb = [];
      for (i = sd[2]; i < NR; i++) { var rr = ribAt(i, 1); pa.push(rr[Math.round(sd[0])]); pb.push(rr[Math.round(sd[1])]); }
      for (i = 0; i < pa.length - 1; i++) { poly(g, [pa[i], pa[i + 1], pb[i + 1], pb[i]], PC[(i + sk) % 3]); }
      for (i = 0; i < pa.length - 1; i++) { line(g, pa[i][0], pa[i][1], pa[i + 1][0], pa[i + 1][1], '#7a5030'); }
      var l1 = pb[pb.length - 1], l0 = pb[0]; line(g, l0[0], l0[1], l1[0], l1[1], '#7a5030');
      for (i = 0; i < pa.length; i++) { R(g, pa[i][0], pa[i][1] + 2, 1, 1, '#f2c44e'); R(g, pb[i][0], pb[i][1] - 2, 1, 1, '#f2c44e'); }
    });
    var skz = zoneOf(kx0 - 0.1, ky - 1.05, kx1 + 0.3, ky + 1.05, 0, 44); add({ x: skz.x, y: skz.y, w: skz.w, h: skz.h, id: 'skiff', fn: function () { amb('roomCue', 'creak'); }, texts: ['The Pelican: a skiff in the middle of being a skiff. Nine ribs, three planks and a lot of hope. Barnaby says "any day now". He has said that for six winters.', 'A keel, a stem and ribs like a whale\'s smile. The planks are a very handsome shade of "not finished".', 'Barnaby sleeps in the bunk and dreams of this hull. The hull dreams of the water. Everybody has a dream.', 'A tin of pitch is open next to it. Do not touch. The pitch will remember.'] });
    // ---- planks stacked against the left wall by the door, a pitch barrel, paint tins, a broom, a heap of shavings
    for (k = 0; k < 5; k++) { var pk0 = P(0.15, 4.2 + 0.05 * k, 9 * k + 2), pk1 = P(0.15, 5.7 + 0.05 * k, 9 * k + 2); void pk0; void pk1; }
    var shp = P(6.5, 4.4); disc(g, shp[0], shp[1] - 2, 14, 5, '#e8d49a'); disc(g, shp[0] - 2, shp[1] - 4, 9, 4, '#f4e4b8'); disc(g, shp[0] + 3, shp[1] - 6, 5, 3, '#f8ecc8'); for (k = 0; k < 10; k++) R(g, shp[0] - 12 + k * 2.6, shp[1] - 5 + (k % 3), 2, 1, '#c8a870');
    add({ x: shp[0] - 15, y: shp[1] - 11, w: 30, h: 14, texts: ['A drift of wood shavings. Barnaby calls it "the carpet". The cat that does not live here sleeps on it anyway.', 'Pine shavings, fresh and golden. The room smells like a forest being very patient.'] });
    barrel(g, 7.2, 3.0, 17, '#2a2a34'); var bpt = P(7.2, 3.0, 17); disc(g, bpt[0], bpt[1] - 17, 5, 3, '#1c1410'); R(g, bpt[0] - 3, bpt[1] - 19, 6, 1, '#3a2c22');
    var sgn = P(7.5, 3.4, 11); R(g, sgn[0] - 4, sgn[1] - 8, 9, 7, OUT); R(g, sgn[0] - 3, sgn[1] - 7, 7, 5, '#f4ecd8'); R(g, sgn[0] - 2, sgn[1] - 5, 5, 1, '#c8403a'); R(g, sgn[0] - 1, sgn[1] - 3, 3, 1, '#c8403a');
    add({ x: P(7.2, 3.0, 0)[0] - 12, y: P(7.2, 3.0, 17)[1] - 8, w: 28, h: 40, texts: ['A barrel of pitch. A note on the lid: "NOT JAM." Under it, in different writing: "We found out."', 'Sticky, black and smelling of old summers. Barnaby says the secret is in the pitch. The pitch says the secret is in the pine.'] });
    [[6.4, 5.3, '#3a8aa8'], [6.75, 5.55, '#5aa8c0'], [6.55, 5.8, '#2a6a8a']].forEach(function (cn) { var p = P(cn[0], cn[1], 0); shadowOn(g, cn[0], cn[1], 6, 2, 0.2); R(g, p[0] - 4, p[1] - 8, 9, 9, OUT); R(g, p[0] - 3, p[1] - 7, 7, 7, '#c8ccd8'); R(g, p[0] - 3, p[1] - 7, 2, 7, '#eef2f8'); R(g, p[0] - 3, p[1] - 5, 7, 3, cn[2]); R(g, p[0] - 4, p[1] - 9, 9, 2, OUT); R(g, p[0] - 3, p[1] - 9, 7, 1, '#8a8e9a'); });
    add({ x: P(6.4, 5.3, 0)[0] - 6, y: P(6.4, 5.3, 0)[1] - 14, w: 26, h: 28, texts: ['Three tins of blue paint. Barnaby cannot tell them apart. The boat will be "blue-ish". It is a proud tradition.', 'The tins are labelled Sea, Sky and "Probably Sea". The brush is dried to a point and has opinions.'] });
    var br = P(1.0, 5.95, 0); R(g, br[0] - 1, br[1] - 36, 2, 36, OUT); R(g, br[0], br[1] - 35, 1, 34, '#a8703c'); R(g, br[0] - 4, br[1] - 7, 9, 7, OUT); R(g, br[0] - 3, br[1] - 6, 7, 5, '#d8b050'); for (k = -3; k < 4; k += 2) R(g, br[0] + k, br[1] - 6, 1, 5, '#a88a30');
    // ---- the door: the way out
    art.statics.unshift({ id: 'door', x: P(0.04, 5.9, 0)[0] - 4, y: P(0.04, 4.15, 54)[1] - 2, w: P(0.04, 4.15, 0)[0] - P(0.04, 5.9, 0)[0] + 8, h: P(0.04, 5.9, 0)[1] - P(0.04, 4.15, 54)[1] + 4, stop: true, fn: function (sc) { sc.say('Out to the slipway. Mind the shavings. They stick.', P(0.04, 5.0, 58)[0], P(0.04, 5.0, 58)[1], 'parch'); setTimeout(function () { if (GW.Interior && GW.Interior.close && GW.Interior.isOpen && GW.Interior.isOpen() && GW.Interior.current() === 'cottage-boat') GW.Interior.close(); }, 650); } });
    art.statics.unshift({ id: 'window', x: P(4.4, 0.04, 0)[0] - 2, y: P(4.4, 0.04, 80)[1] - 2, w: 62, h: 64, stop: true, fn: function (sc) { sc.say(sc.def.windowLine(sc.curT || 0.4), P(5.3, 0.04, 82)[0], P(5.3, 0.04, 82)[1], 'parch'); } });
    L.finishKit(K);
    var FI = null; void FI;
    // Barnaby asleep in the lower berth: a blue blanket mound, a white beard and a nightcap over the pillow
    var sl = layer(), sg = sl.g, hp2 = P(bxA + 0.34, by0 + 0.36, lz + 2);
    for (i = 0; i < 6; i++) { var yy0 = by0 + 0.62 + i * 0.33, lift = 3 + Math.round(2 * Math.sin(i / 5 * Math.PI)); poly(sg, [P(bxA + 0.07, yy0, lz + lift), P(bxB - 0.07, yy0, lz + lift), P(bxB - 0.07, yy0 + 0.33, lz + lift), P(bxA + 0.07, yy0 + 0.33, lz + lift)], i & 1 ? '#2c4a72' : '#3a5a88'); poly(sg, [P(bxB - 0.07, yy0, lz), P(bxB - 0.07, yy0 + 0.33, lz), P(bxB - 0.07, yy0 + 0.33, lz + lift), P(bxB - 0.07, yy0, lz + lift)], '#1f3452'); }
    for (i = 0; i < 6; i++) { var sy2 = by0 + 0.62 + i * 0.33, sa = P(bxA + 0.07, sy2, lz + 5), sb = P(bxB - 0.07, sy2, lz + 5); R(sg, (sa[0] + sb[0]) / 2 - 2, (sa[1] + sb[1]) / 2 - 1, 4, 1, '#e3b23c'); }
    disc(sg, hp2[0] + 1, hp2[1] - 3, 6, 4, OUT); disc(sg, hp2[0] + 1, hp2[1] - 3, 5, 3, '#d9a07a'); R(sg, hp2[0] - 4, hp2[1] - 6, 10, 3, '#f0f0f4'); R(sg, hp2[0] - 2, hp2[1] - 2, 8, 5, '#eeeef2'); R(sg, hp2[0] - 1, hp2[1] + 2, 6, 2, '#d8d8e0'); R(sg, hp2[0] - 5, hp2[1] - 9, 9, 3, '#8c3a34'); R(sg, hp2[0] + 3, hp2[1] - 10, 3, 3, '#e3b23c');
    art.sleeper = sl.c; art.zzAt = [hp2[0] + 8, hp2[1] - 14];
    ART_BOAT = art;
    return art;
  }
  var BOAT_OV = mkOverlays({
    hor: 0.5,
    windows: [{ wall: 'R', u0: 72, w: 26, h: 46, v0: 30, arch: true, scene: function (kind, g, w, h, hor) {
      var dark = kind === 'night';
      R(g, 0, hor - 1, w, 1, dark ? '#0a1224' : '#6a8a7a');
      disc(g, 20, hor - 1, 9, 3, dark ? '#0a1a14' : '#6f9b62'); disc(g, 22, hor - 3, 4, 3, dark ? '#0a1a14' : '#5f8a55');
      var gx = 2, gy = h - 14; R(g, gx, gy, 20, 14, dark ? '#10131f' : '#6a4a2a'); poly(g, [[gx - 1, gy], [gx + 11, gy - 9], [gx + 21, gy]], dark ? '#1a1c2c' : '#a8433f');            // the boat shed roof
      R(g, gx + 5, gy + 5, 7, 9, dark ? '#0a0c14' : '#2a1810'); if (dark) R(g, gx + 14, gy + 4, 3, 3, '#ffd890');
      R(g, 0, h - 5, w, 5, dark ? '#16141c' : '#b8a272'); for (var q = 1; q < w; q += 5) R(g, q, h - 5, 1, 5, dark ? '#0a0810' : '#8a7648');      // the slipway
      boatOnSea(g, 4, hor + 7, dark ? '#1a2038' : '#2f6a8a', dark ? '#2a3050' : '#f4ecd8', 1);
    } }],
    shaft: function (P2) { return [P2(4.5, 0, 78), P2(6.1, 0, 52), P2(6.0, 4.6, 0), P2(3.8, 3.8, 0)]; }
  });
  function boatLine(t) {
    var n = L.nightOf(t).night;
    if (n > 0.5) return 'Black water and a lantern or two on the slipway. The shed roof is just a darker shape against the stars.';
    if (t < 0.32 || t > 0.66) return 'Gold light slides down the slipway. A hull-shaped cloud drifts over the headland. Barnaby would say it is a good omen. Barnaby says that about clouds.';
    return 'The boat shed, the slipway and a skiff bobbing on the blue. Someone has left a mug on a post.';
  }
  GW.Interior.addRoom({
    key: 'cottage-boat', geom: G_BOAT, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 }, zonePoly: function () { return null; },
    title: 'Boat-Builder\'s Cottage', sub: 'The Pelican, half built · Brinehaven Isle', subClosed: 'Barnaby is asleep in the bunk',
    paint: paintBoat, overlays: BOAT_OV, windowLine: boatLine, closed: function (sc, t) { return night(t); },
    extraPeople: function (t) { var n = night(t); return [{ id: 'barnaby', name: 'Captain Barnaby Brun', role: 'Ferryman', here: n, activity: n ? 'Asleep in the lower bunk, snoring like a foghorn' : 'Out on the isle (the bunk is made)' }]; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-boat-', cr = L.crisp;
      cr(sc, T0 + 'sleep', art.sleeper); sc.def = this;
      sc.sleepImg = A(sc.add.image(0, 0, T0 + 'sleep').setOrigin(0, 0).setDepth(4).setAlpha(night(L.timeNow()) ? 1 : 0));
      ambient(sc, 'boatwright');
    },
    tick: function (sc, dt, t, time) {
      sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff();
      var asleep = night(t), sa = sc.sleepImg.alpha; sc.sleepImg.setAlpha(sa + Math.max(-dt / 700, Math.min(dt / 700, (asleep ? 1 : 0) - sa)));
      if (asleep && sc.sleepImg.alpha > 0.9) { sc.zzT = (sc.zzT || 1200) - dt; if (sc.zzT <= 0) { sc.zzT = 2800 + Math.random() * 1200; sc.puff(sc.art.zzAt[0], sc.art.zzAt[1], 'gwi-zzz', -10, 2600, 5245); } }
      sc.stT = (sc.stT || 900) - dt; if (sc.stT <= 0) { sc.stT = 800 + Math.random() * 500; sc.puff(sc.art.kettle[0], sc.art.kettle[1], 'gwi-steam', -14, 1800, 5242); }
    },
    people: []
  });

  // =====================================================================================================================
  // 2b. THE BOAT SHED (v29): the slipway, a dinghy half-tarred on trestles, nets, oars, a tar pot, a window on the water,
  // and the very patient spider. Captain Barnaby comes in by day to patch the dinghy (his 'in' task at 'boat-shed-door' in
  // js/island-life.js; he is only here while that task has him indoors, so he is never on the dock and in here at once).
  // Egg: shed-patient-spider.
  // =====================================================================================================================
  var G_SHED = { nx: 7, ny: 5, wh: 88 }, ART_SHED = null, SH_DU = 40;
  var SH = { HULL: { x0: 2.2, y0: 1.3, x1: 4.6, y1: 2.5 }, SLOT: { x0: 5.4, y0: 1.0, x1: 7.0, y1: 2.8 }, TAR: [2.0, 4.3], ROPE: [5.4, 4.2] };
  function paintShed() {
    L.setGeom(G_SHED);
    if (ART_SHED && !ART_SHED._freed) return ART_SHED;
    var G = L.G(), i, k;
    var K = L.roomKit({
      seed: 4747, door: { u0: SH_DU }, noWindow: true,
      planks: ['#9a7a54', '#8a6a46', '#6a4e32', '#5a4028', '#b8946a'],
      floorFn: function (ix, iy, x, y) {
        var S0 = SH.SLOT;
        if (ix > S0.x0 && iy > S0.y0 && iy < S0.y1) {                 // the slip of open water running out under the front of the shed
          var w = ((x * 3 + y * 7) % 13) < 2 ? '#7ac0d0' : ((x + y * 2) % 9) < 1 ? '#3a7890' : '#4a8aa0';
          if (ix < S0.x0 + 0.08 || iy < S0.y0 + 0.06 || iy > S0.y1 - 0.06) w = '#2a4a5a';
          return w;
        }
        if (iy > 1.5 && iy < 1.62 && ix > 1.2 && ix < S0.x0) return '#5a5a62';   // the two slipway rails
        if (iy > 2.18 && iy < 2.3 && ix > 1.2 && ix < S0.x0) return '#5a5a62';
        var row = Math.floor(iy / 0.3), fv = iy / 0.3 - row, off = (row * 1.37) % 2.2, fu = ((ix + off) / 2.2) % 1;   // weathered planks
        var c = ((row * 7 + Math.floor((ix + off) / 2.2) * 13) % 5) < 2 ? '#9a7a54' : '#8a6a46';
        if (fv < 0.17) c = '#5a4028'; else if (fv < 0.3) c = '#a8865c'; if (fu < 0.012) c = '#5a4028'; if (((x * 7 + y * 13) % 11) === 0) c = '#7a5c3c';
        return c;
      },
      plaster: [['#a88a62', '#9a7c56', '#8a6c48'], ['#8a7050', '#7c6446', '#6a543a']],
      wains: { base: '#5a4430', panel: '#6a5038', hi: '#8a6c4c', lo: '#3a2a1e', rail: '#9a7c56', mid: '#5a4430' },
      postsR: [[0, 3], [56, 3], [108, 3]], postsL: [[0, 3], [76, 3]],
      decor: function (WR, WL) {
        // a window on the water (right wall)
        WR.F(68, 40, 30, 26, WR.D('#4a3424')); WR.F(70, 42, 26, 22, '#8ac8e0'); WR.F(70, 42, 26, 8, '#4a90b0'); WR.F(70, 50, 26, 1, '#c8e8f4'); WR.F(82, 42, 2, 22, '#4a3424'); WR.F(70, 52, 26, 2, '#4a3424');
        for (k = 0; k < 5; k++) WR.F(72 + k * 5, 44 + (k % 2), 3, 1, '#c8e8f4');
        // nets hung on the right wall: a diamond mesh with cork floats
        for (var u = 6; u < 58; u++) for (var v = 34; v < 74; v++) if (((u + v) % 6 === 0 || (u - v + 600) % 6 === 0) && v < 74 - Math.abs(u - 32) * 0.35) WR.F(u, v, 1, 1, WR.D('#c8b48a'));
        [10, 22, 34, 46].forEach(function (u2) { WR.F(u2, 72, 4, 3, WR.D('#d8843a')); WR.F(u2, 72, 4, 1, WR.D('#f0a860')); });
        // oars in a rack on the left wall
        for (k = 0; k < 3; k++) { var u3 = 8 + k * 7; WL.F(u3, 10, 2, 50, WL.D('#c8a06a')); WL.F(u3 - 1, 10, 4, 10, WL.D(['#d8483f', '#e3b23c', '#3a8aa0'][k])); }
        WL.F(4, 46, 26, 3, WL.D('#5a4028')); WL.F(4, 20, 26, 3, WL.D('#5a4028'));
        // the spider's web in the top corner of the right wall
        for (k = 0; k < 8; k++) { var a = k / 8 * Math.PI / 2; for (var r = 0; r < 22; r += 1) WR.F(2 + Math.round(Math.cos(a) * r), 84 - Math.round(Math.sin(a) * r * 0.9), 1, 1, '#e8e8f0'); }
        for (var rr = 5; rr < 22; rr += 5) for (k = 0; k < 20; k++) { var b = k / 20 * Math.PI / 2; WR.F(2 + Math.round(Math.cos(b) * rr), 84 - Math.round(Math.sin(b) * rr * 0.9), 1, 1, '#d0d0dc'); }
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    // ---- the dinghy on two trestles, tarred below the waterline, bare planks above
    var H = SH.HULL, hy = (H.y0 + H.y1) / 2;
    [H.x0 + 0.4, H.x1 - 0.4].forEach(function (tx) { box(g, tx - 0.08, H.y0 + 0.1, tx + 0.08, H.y1 - 0.1, 0, 14, '#8a6a46', '#6a4e32', '#5a4028'); });
    shadowOn(g, (H.x0 + H.x1) / 2, hy, 40, 11);
    for (k = 0; k <= 26; k++) {                                            // stacked hull sections from keel to gunwale, widest in the middle
      var zz = 14 + k, sp = 0.12 + 0.46 * Math.pow(k / 26, 0.6);
      var a0 = P(H.x0 + 0.1 + (1 - k / 26) * 0.25, hy - sp, zz), a1 = P(H.x1 - (1 - k / 26) * 0.1, hy - sp * 0.7, zz), a2 = P(H.x1 - (1 - k / 26) * 0.1, hy + sp * 0.7, zz), a3 = P(H.x0 + 0.1 + (1 - k / 26) * 0.25, hy + sp, zz);
      var col = k < 13 ? (k % 4 === 0 ? '#1a1a20' : '#2a2a32') : (k % 4 === 0 ? '#7a5a3a' : '#b08458');
      poly(g, [a0, [a1[0] + 10, a1[1] - 3], a1, a2, a3], col);
    }
    var gw = [P(H.x0 + 0.1, hy - 0.58, 40), P(H.x1 - 0.1, hy - 0.4, 40), P(H.x1 + 0.25, hy, 42), P(H.x1 - 0.1, hy + 0.4, 40), P(H.x0 + 0.1, hy + 0.58, 40)];
    poly(g, gw, '#6a4a2a'); var inner = gw.map(function (p) { return [Math.round(p[0] + (P((H.x0 + H.x1) / 2, hy, 40)[0] - p[0]) * 0.18), Math.round(p[1] + (P((H.x0 + H.x1) / 2, hy, 40)[1] - p[1]) * 0.25)]; }); poly(g, inner, '#c8a06a');
    for (k = 1; k < 4; k++) { var t0 = P(H.x0 + 0.1 + k * 0.55, hy - 0.5, 40), t1 = P(H.x0 + 0.1 + k * 0.55, hy + 0.5, 40); line(g, t0[0], t0[1], t1[0], t1[1], '#8a6a46'); }   // thwarts
    var bp = P(H.x0 + 1.4, hy + 0.55, 30); R(g, bp[0] - 6, bp[1] - 3, 12, 5, '#e8dcc0'); R(g, bp[0] - 5, bp[1] - 2, 10, 1, '#2a3a5a'); R(g, bp[0] - 5, bp[1], 6, 1, '#2a3a5a');   // a name board: SPRAT
    var hz = zoneOf(H.x0, H.y0, H.x1, H.y1, 0, 44); add({ x: hz.x, y: hz.y, w: hz.w, h: hz.h, texts: ['The dinghy SPRAT, half tarred. Below the line: black and proud. Above: bare planks, waiting their turn.', 'A note tacked to the transom: "DO NOT LAUNCH. NOT A BOAT YET. ALSO NOT A BATH."', 'Barnaby says the Sprat has "a good heart and a leaky bottom". He is fixing the bottom first.'] });
    // ---- the tar pot over a little brazier
    var tp = P(SH.TAR[0], SH.TAR[1], 0); shadowOn(g, SH.TAR[0], SH.TAR[1], 12, 4);
    R(g, tp[0] - 7, tp[1] - 10, 14, 10, OUT); R(g, tp[0] - 6, tp[1] - 9, 12, 8, '#3a3a42'); R(g, tp[0] - 4, tp[1] - 4, 8, 3, '#e8702a'); R(g, tp[0] - 2, tp[1] - 4, 4, 1, '#ffd060'); halo(gg, tp[0], tp[1] - 4, 26, '#ff9a40', 0.45);
    disc(g, tp[0], tp[1] - 14, 7, 4, OUT); disc(g, tp[0], tp[1] - 14, 6, 3, '#2a2a30'); disc(g, tp[0], tp[1] - 15, 5, 2, '#121216'); R(g, tp[0] + 3, tp[1] - 24, 2, 10, '#8a6a46');
    art.tarAt = [tp[0], tp[1] - 18];
    add({ x: tp[0] - 9, y: tp[1] - 26, w: 18, h: 28, texts: ['A pot of tar on a little brazier. A label on the handle: "NOT JAM". Brinehaven has learned this one the hard way.', 'It bubbles slowly, like it is thinking about something sad and sticky.'] });
    // ---- a coil of rope and a stack of floats by the water
    ropeCoil(g, P(SH.ROPE[0], SH.ROPE[1], 0), 10, 5, '#c8a86a'); add({ x: P(SH.ROPE[0], SH.ROPE[1], 0)[0] - 11, y: P(SH.ROPE[0], SH.ROPE[1], 0)[1] - 10, w: 22, h: 12, texts: ['A coil of good rope. Barnaby coils it clockwise. Nan coils it the other way. They do not discuss it.'] });
    bobber(g, P(6.2, 4.0, 0)[0], P(6.2, 4.0, 0)[1] - 3, '#d8483f'); bobber(g, P(6.4, 4.3, 0)[0], P(6.4, 4.3, 0)[1] - 3, '#e3b23c');
    // ---- the slip of water: zone, and a lantern on the post by it
    var wz = zoneOf(SH.SLOT.x0, SH.SLOT.y0, SH.SLOT.x1, SH.SLOT.y1, 0, 4); add({ x: wz.x, y: wz.y, w: wz.w, h: wz.h, texts: ['The slipway runs straight down into the sea under the shed doors. A crab is using it as a ramp.', 'Clear water. A fish looks up at the dinghy as if to say: "Well?"'] });
    var lp = P(5.3, 0.9, 64); lanternAt(g, gg, mg, art, lp[0], lp[1], 6);
    var nz = zoneOf(0.3, 0, 3.6, 0.1, 30, 76); add({ x: nz.x, y: nz.y, w: nz.w, h: nz.h, texts: ['Nets drying on the wall, with cork floats. Nan mends them. Barnaby tangles them. It is a partnership.'] });
    var oz = zoneOf(0, 0.4, 0.1, 2.0, 8, 64); add({ x: oz.x, y: oz.y, w: oz.w, h: oz.h, texts: ['Three oars in a rack: red, yellow and blue. Barnaby always picks the red one. The blue one is "for emergencies".'] });
    var win = P(5.2, 0, 52); add({ x: win[0] - 2, y: win[1] - 30, w: 34, h: 40, texts: ['A window on the water. Out there: the ferry landing, the sea, and a gull pretending not to be interested in the bait tin.'] });
    // ---- the web corner (the spider is a sprite) and the way out
    var wb = P(0.3, 0, 76); art.spiderAt = [wb[0] + 2, wb[1] + 2]; art.eggs['shed-patient-spider'] = { sx: wb[0] + 12, sy: wb[1] - 4 };
    var dA = P(0.04, (SH_DU + 24) / 16, 0), dB = P(0.04, SH_DU / 16, 52);
    art.statics.unshift({ id: 'door', x: dA[0] - 4, y: dB[1] - 2, w: dB[0] - dA[0] + 8, h: dA[1] - dB[1] + 4, stop: true, fn: function (sc) { sc.say('Out to the slipway. Mind the tar. It remembers.', dA[0] + 8, dB[1], 'parch'); setTimeout(function () { if (GW.Interior && GW.Interior.close && GW.Interior.isOpen && GW.Interior.isOpen() && GW.Interior.current() === 'isle-boatshed') GW.Interior.close(); }, 650); } });
    L.finishKit(K);
    art.keepOut = [];
    ART_SHED = art; return art;
  }
  function shedBarnaby() {
    try { var lf = GW.Island && GW.Island.life; if (lf && typeof lf.insideTasks === 'function') return lf.insideTasks('boat-shed-door').some(function (e) { return e.id === 'barnaby' && !e.hold; }); } catch (e) { /* fall back */ }
    return false;
  }
  var BARNABY = L.prep({ key: 'barnaby-shed', skin: 0xd9a07a, hair: 0xeeeef2, dress: 0x2c4a72, hem: 0x1f2c4a, shawl: 0x8c3a34, shoe: 0x2a2a30, hat: 0xe3b23c, beard: 0xeeeef2, short: true, glasses: false, pin: 0xe3b23c, sprig: 0xd8483f, eye: 0x2b1c30 });
  GW.Interior.addRoom({
    key: 'isle-boatshed', geom: G_SHED, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Boat Shed', sub: 'The slipway · Brinehaven Isle', subClosed: 'Just the Sprat, and the spider',
    paint: paintShed, closed: function () { return false; },
    overlays: mkOverlays({ hor: 0.45, windows: [{ wall: 'R', u0: 70, w: 26, h: 22, v0: 42, arch: false, scene: function (kind, g, w, h, hor) {
      var dark = kind === 'night'; R(g, 0, hor, w, h - hor, dark ? '#0e1a30' : '#3a80a8'); for (var q = 2; q < w; q += 6) R(g, q, hor + 3 + (q % 4), 3, 1, dark ? '#2a3a5a' : '#a8d8ec');
      boatOnSea(g, 6, hor + 5, dark ? '#1a2038' : '#2f6a8a', dark ? '#2a3050' : '#f4ecd8', 1);
    } }] }),
    windowLine: function () { return 'Through the window: the ferry landing and the sea. A gull is reading the bait tin.'; },
    build: function (sc, art) {
      ambient(sc, 'boatwright');
      var A = sc.A, T0 = 'gwi-shed-', cr = L.crisp, sa = art.spiderAt;
      var spc = cvs(24, 14), q = spc.g, f;                                    // the spider: two frames (resting, waving one leg)
      for (f = 0; f < 2; f++) {
        var bx = f * 12; R(q, bx + 5, 0, 1, 4, '#d0d0dc'); disc(q, bx + 6, 7, 3, 3, OUT); disc(q, bx + 6, 7, 2, 2, '#3a3040'); R(q, bx + 5, 6, 1, 1, '#ffffff'); R(q, bx + 7, 6, 1, 1, '#ffffff');
        [[1, 5], [1, 8], [10, 8]].forEach(function (lg) { R(q, bx + lg[0], lg[1], 2, 1, OUT); });
        if (f === 0) R(q, bx + 9, 5, 2, 1, OUT); else { R(q, bx + 9, 4, 1, 1, OUT); R(q, bx + 10, 2, 1, 2, OUT); R(q, bx + 11, 1, 1, 1, OUT); }
        R(q, bx + 2, 10, 1, 2, OUT); R(q, bx + 9, 10, 1, 2, OUT);
      }
      sc.frames(cr(sc, T0 + 'spider', spc.c), 2, 12, 14);
      var hc = cvs(22, 14), h = hc.g, k;                                       // the "HI" it knits into the web
      for (k = 0; k < 22; k += 3) R(h, k, 0, 1, 14, 'rgba(232,232,240,0.6)'); for (k = 0; k < 14; k += 3) R(h, 0, k, 22, 1, 'rgba(232,232,240,0.6)');
      R(h, 4, 2, 2, 10, '#ffffff'); R(h, 10, 2, 2, 10, '#ffffff'); R(h, 4, 6, 8, 2, '#ffffff'); R(h, 15, 2, 2, 10, '#ffffff');
      cr(sc, T0 + 'hi', hc.c);
      var st = sc.shed = { spT: 0, f: 0, bob: 0 };
      st.spider = A(sc.add.image(sa[0], sa[1], T0 + 'spider', 'f0').setOrigin(0.5, 0).setDepth(5));
      st.hi = A(sc.add.image(sa[0] + 16, sa[1] + 6, T0 + 'hi').setOrigin(0.5, 0.5).setDepth(5).setAlpha(0));
      sc.dyn.push(function (ax, ay) {
        var s = st.spider;
        if (ax > s.x - 8 && ax < s.x + 8 && ay > s.y - 2 && ay < s.y + 16) {
          return { kind: 'static', s: { x: s.x - 8, y: s.y - 2, w: 16, h: 18, egg: 'shed-patient-spider', fn: function () { st.spT = 5000; },
            text: 'The very patient spider. It waves one leg at you, then knits a tiny sign into its web: "HI".' } };
        }
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      if (sc.closing && sc.ambOff) sc.ambOff();
      var st = sc.shed; if (!st) return;
      st.bob += dt; var by = Math.round(Math.sin(st.bob / 900) * 2);
      if (st.spT > 0) st.spT -= dt;
      st.spider.setPosition(sc.art.spiderAt[0], sc.art.spiderAt[1] + by).setFrame(st.spT > 3500 ? 'f' + (Math.floor(time / 200) % 2) : 'f0');
      var ha = st.hi.alpha, tgt = st.spT > 0 && st.spT < 4200 ? 1 : 0; st.hi.setAlpha(ha + Math.max(-dt / 400, Math.min(dt / 400, tgt - ha)));
      sc.tarT = (sc.tarT || 900) - dt; if (sc.tarT <= 0) { sc.tarT = 1300 + Math.random() * 900; sc.puff(sc.art.tarAt[0], sc.art.tarAt[1], 'gwi-steam', -10, 1500, 5240); }
    },
    people: [{
      name: 'Captain Barnaby Brun', role: 'Ferryman', look: BARNABY, leaveAct: 'Back to the ferry landing', awayAct: 'Out on the isle or on the water',
      present: function () { return shedBarnaby(); }, start: function () { return 'hull'; },
      spots: { door: { x: 0.55, y: (SH_DU + 12) / 16, face: 'left' }, mid: { x: 3.0, y: 3.6, face: 'down', act: 'Hunting for the good brush', wait: [600, 900] },
        hull: { x: 3.4, y: 2.95, face: 'up', anim: 'reach', act: 'Patching a plank on the Sprat', wait: [8000, 12000] },
        tar: { x: 2.0, y: 3.75, face: 'down', anim: 'brew', act: 'Stirring the tar pot (it is not jam)', wait: [6000, 9000] },
        oars: { x: 0.7, y: 1.2, face: 'left', anim: 'reach', act: 'Choosing an oar (the red one, as always)', wait: [4000, 6000] },
        aft: { x: 5.0, y: 3.1, face: 'up', act: 'Squeezing past the Sprat', wait: [400, 700] },
        window: { x: 4.9, y: 0.6, face: 'up', act: 'Checking the tide through the window', wait: [5000, 7000] } },
      edges: { door: ['mid'], mid: ['door', 'hull', 'tar', 'oars', 'aft'], hull: ['mid', 'aft'], aft: ['mid', 'hull', 'window'], window: ['aft'], tar: ['mid'], oars: ['mid'] },
      next: function (at) { var pool = ['hull', 'hull', 'tar', 'oars', 'window'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        hull: ['One more plank. Then tea. Then one more plank.'], tar: ['Stir it slow. Tar does not like to be rushed. Nor do I.'], oars: ['Red one. Always the red one.'],
        window: ['Tide is turning. Tide is always turning.'], mid: ['Where is that brush? It was here. It is always "here".'],
        click: ['Mind the tar. And the spider. The spider has seniority.', 'The Sprat will float by spring. Which spring, I did not say.'],
        arrive: ['Right, Sprat. Let us see that bottom of yours.'], leave: ['Back to the landing. The tide will not wait, and nor will the passengers. Well. The passengers will.']
      }
    }]
  });

  // =====================================================================================================================
  // 3. THE LIGHTHOUSE LAMP ROOM
  // =====================================================================================================================
  var G_LH = { nx: 7, ny: 7, wh: 118 }, ART_LH = null, LENS_N = 8, BEAM_N = 10;
  var LHX = 3.55, LHY = 3.45;                                // the lens pedestal centre on the floor grid
  var LH_WINS = [
    { wall: 'R', u0: 12, w: 34, h: 70, v0: 26, arch: true, scene: function (kind, g, w, h, hor) {            // A: the Hollow Ring on a far green shore
      var dark = kind === 'night', gc = dark ? '#0a1a14' : '#6f9b62', k;
      disc(g, 8, hor - 1, 16, 4, gc); disc(g, 12, hor - 3, 8, 3, dark ? '#0a1a14' : '#5f8a55'); R(g, 0, hor - 1, 30, 1, gc);
      for (k = 0; k < 7; k++) { var a = k / 7 * Math.PI * 2, sx = 10 + Math.round(Math.cos(a) * 7), sy = hor - 6 + Math.round(Math.sin(a) * 1.5); R(g, sx, sy - 3, 2, 4, dark ? '#16241e' : '#7a8a7a'); R(g, sx, sy - 3, 1, 1, dark ? '#2a4a40' : '#a8b8a8'); if (dark) R(g, sx, sy - 2, 1, 2, k % 2 ? '#58f0d0' : '#8affe0'); }
      if (dark) halo(g, 10, hor - 5, 12, '#58f0d0', 0.18);
      boatOnSea(g, 24, hor + 12, dark ? '#1a2038' : '#2f6a8a', dark ? '#2a3050' : '#f4ecd8', 1); boatOnSea(g, 6, hor + 24, dark ? '#1a2038' : '#a8433f', dark ? '#2a3050' : '#f2c44e', 1);
    } },
    { wall: 'R', u0: 62, w: 34, h: 70, v0: 26, arch: true, scene: function (kind, g, w, h, hor) {            // B: open sea, the ferry and the far village
      var dark = kind === 'night', k;
      for (k = 0; k < 6; k++) { var bx = 20 + k * 3, bh = 3 + (k * 5) % 5; R(g, bx, hor - bh, 3, bh, dark ? '#10131f' : '#8a7a8a'); if (dark && k % 2) R(g, bx + 1, hor - bh + 1, 1, 1, '#ffd890'); }
      R(g, 26, hor - 11, 2, 11, dark ? '#10131f' : '#a89aaa'); R(g, 25, hor - 12, 4, 2, dark ? '#10131f' : '#c8403a');                           // a far castle spire
      boatOnSea(g, 6, hor + 10, dark ? '#1a2038' : '#6a4a2a', dark ? '#2a3050' : '#f4ecd8', 2);
      for (k = 0; k < 3; k++) R(g, 2 + k * 11, hor + 22 + (k & 1) * 4, 5, 1, dark ? '#4a6aa8' : '#e8f8ff');
    } }
  ];
  var LH_OV = (function () {
    var base = mkOverlays({ hor: 0.4, windows: LH_WINS, shaft: function (P2) { return [P2(0.8, 0, 100), P2(3.2, 0, 40), P2(5.0, 5.2, 0), P2(2.2, 5.4, 0)]; } });
    return base;
  })();
  function beamSheet() {                                 // frames of a bright band sweeping both sea windows (added on top of the night view)
    var G = L.G(), NX = G.NX, WH = G.WH, OX = G.OX, OY = G.OY, RW = G.RW, RH = G.RH, sheet = cvs(RW * BEAM_N, RH), f, k;
    var uMin = LH_WINS[0].u0 - 8, uMax = LH_WINS[1].u0 + LH_WINS[1].w + 8;
    for (f = 0; f < BEAM_N; f++) {
      var wr = cvs(NX * 16, WH), uc = uMin + (f + 0.5) / BEAM_N * (uMax - uMin);
      LH_WINS.forEach(function (win) {
        var pane = cvs(win.w, win.h), g = pane.g, hor = Math.round(win.h * 0.4), dx;
        for (dx = -11; dx <= 11; dx++) {
          var x = Math.round(uc - win.u0 + dx), a = Math.pow(1 - Math.abs(dx) / 11.5, 1.6);
          if (x < 0 || x >= win.w) continue;
          var gr = g.createLinearGradient(0, 0, 0, win.h); gr.addColorStop(0, 'rgba(255,244,200,' + (a * 0.25).toFixed(3) + ')'); gr.addColorStop(hor / win.h, 'rgba(255,248,214,' + (a * 0.7).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,240,190,' + (a * 0.35).toFixed(3) + ')');
          g.fillStyle = gr; g.fillRect(x, 0, 1, win.h);
        }
        var mask = cvs(win.w, win.h), mg = mask.g, r = win.w / 2;
        for (k = 0; k < win.w; k++) { var ddx = k + 0.5 - r, cut = Math.max(0, Math.round(r - Math.sqrt(Math.max(0, r * r - ddx * ddx)))); mg.fillStyle = '#fff'; mg.fillRect(k, cut, 1, win.h - cut); }
        g.globalCompositeOperation = 'destination-in'; g.drawImage(mask.c, 0, 0); g.globalCompositeOperation = 'source-over';
        wr.g.drawImage(pane.c, win.u0, WH - win.v0 - win.h);
      });
      for (var u = 0; u < NX * 16; u++) sheet.g.drawImage(wr.c, u, 0, 1, WH, f * RW + OX + u, OY + Math.floor(u / 2) - WH, 1, WH);
    }
    return sheet.c;
  }
  function lensFrame(f) {                                // pedestal + the great rotating lens, 52 x 112, bottom of the pedestal at y 112
    var c = cvs(56, 112), g = c.g, cx = 28, ph = f / LENS_N * (Math.PI / 2), x, y, i, a;
    var IR = ['#26323e', '#3a4a5a', '#52667a', '#7a90a4'];
    // pedestal: iron drum with brass bands and a ring of gear teeth that turns with the lens
    disc(g, cx, 104, 19, 8, OUT); disc(g, cx, 104, 18, 7, IR[1]);
    for (x = -18; x <= 18; x++) { R(g, cx + x, 84, 1, 20, x < -8 ? IR[2] : x < 6 ? IR[1] : IR[0]); if (x === -16 || x === -15) R(g, cx + x, 84, 1, 20, IR[3]); }
    for (x = -18; x <= 18; x++) { var by = Math.round(7 * Math.sqrt(Math.max(0, 1 - (x / 18.5) * (x / 18.5)))); R(g, cx + x, 104 + by - 1, 1, 2, IR[0]); }
    [88, 100].forEach(function (yc) { for (x = -18; x <= 18; x++) { var yy = yc + Math.round(6 * Math.sqrt(Math.max(0, 1 - (x / 18.5) * (x / 18.5)))); R(g, cx + x, yy, 1, 2, BRASS[0]); R(g, cx + x, yy, 1, 1, BRASS[2]); } });
    for (i = 0; i < 18; i++) { a = i / 18 * Math.PI * 2 + ph * 0.5; if (Math.sin(a) < 0.05) continue; var tx = Math.round(cx + Math.cos(a) * 18.5), ty = 94 + Math.round(Math.sin(a) * 6); R(g, tx - 1, ty - 1, 3, 3, OUT); R(g, tx - 1, ty - 1, 2, 2, i & 1 ? BRASS[2] : BRASS[1]); }
    R(g, cx - 5, 91, 11, 8, OUT); R(g, cx - 4, 92, 9, 6, IR[0]); R(g, cx - 4, 92, 9, 1, IR[3]); R(g, cx + 1, 94, 2, 2, BRASS[2]);                            // the little service hatch
    disc(g, cx, 84, 19, 7, OUT); disc(g, cx, 84, 18, 6, BRASS[0]); disc(g, cx, 83, 17, 5, BRASS[1]); disc(g, cx - 2, 82, 10, 3, BRASS[2]);
    // the glass drum (z 34 .. 82 in the sprite), vertical glass shaded left to right
    var TOP = 34, BOT = 80, RX = 16;
    disc(g, cx, BOT, RX + 1, 7, OUT);
    for (x = -RX; x <= RX; x++) {
      var t = (x + RX) / (2 * RX), bul = Math.round(Math.sin((0.5) * Math.PI) * 1), yb = BOT + Math.round(6.5 * Math.sqrt(Math.max(0, 1 - (x / (RX + 0.5)) * (x / (RX + 0.5)))));
      var col = t < 0.15 ? '#d8f4ef' : t < 0.4 ? '#9fdcd6' : t < 0.7 ? '#6cb8b8' : '#3f8a98'; void bul;
      R(g, cx + x, TOP, 1, yb - TOP, col);
    }
    for (y = TOP + 5; y < BOT + 5; y += 6) for (x = -RX; x <= RX; x++) { var cu = Math.round(2.4 * Math.sqrt(Math.max(0, 1 - (x / (RX + 0.5)) * (x / (RX + 0.5))))); R(g, cx + x, y + cu, 1, 1, '#2f7a86'); if ((x & 1) === 0) R(g, cx + x, y + cu + 1, 1, 1, 'rgba(255,255,255,0.55)'); }
    R(g, cx - RX - 1, TOP, 1, BOT - TOP + 1, '#2a5a64'); R(g, cx + RX + 1, TOP, 1, BOT - TOP + 1, '#1e4a52');
    // the lamp inside: a warm column seen through the glass
    R(g, cx - 3, 46, 7, 30, '#e8d9a0'); R(g, cx - 2, 48, 5, 26, '#f6ecc0'); R(g, cx - 1, 52, 2, 18, '#fffbe8'); R(g, cx - 4, 74, 9, 3, BRASS[1]);
    // ribs and bullseye panels, turning with the phase
    for (i = 0; i < 4; i++) {
      var th = ph + i * Math.PI / 2, rx = Math.sin(th) * (RX + 0.5), front = Math.cos(th) > 0;
      if (front) { for (y = TOP; y < BOT + 5; y++) { var yy3 = y + (y > BOT ? 0 : 0); void yy3; R(g, Math.round(cx + rx) - 1, y, 2, 1, BRASS[1]); R(g, Math.round(cx + rx) - 1, y, 1, 1, BRASS[3]); } }
      else for (y = TOP; y < BOT + 3; y += 2) R(g, Math.round(cx + rx), y, 1, 1, '#4a8a92');
      var tm = th + Math.PI / 4, cm = Math.cos(tm), xm = Math.round(cx + Math.sin(tm) * (RX - 1)), wr = Math.max(0, Math.round(9 * cm));
      if (cm > 0.12 && wr >= 1) {
        for (var yb2 = -11; yb2 <= 11; yb2++) { var ww = Math.round(wr * Math.sqrt(1 - (yb2 * yb2) / 124)); if (ww > 0) { R(g, xm - ww - 1, 58 + yb2, ww * 2 + 2, 1, '#1e5a66'); R(g, xm - ww, 58 + yb2, ww * 2, 1, ww > wr * 0.78 ? '#7fd0cc' : ww > wr * 0.5 ? '#d8f6f0' : '#ffffff'); } }
        if (cm > 0.9) { R(g, xm - 1, 55, 2, 2, '#ffffff'); R(g, xm - 3, 53, 1, 1, '#ffffff'); R(g, xm + 2, 61, 1, 1, '#ffffff'); }
      }
    }
    // brass rims and the crown
    [TOP, BOT].forEach(function (yc, j) { for (x = -RX - 1; x <= RX + 1; x++) { var yy4 = yc + Math.round(6.5 * Math.sqrt(Math.max(0, 1 - (x / (RX + 1.5)) * (x / (RX + 1.5))))); R(g, cx + x, yy4 - 1, 1, 3, OUT); R(g, cx + x, yy4, 1, 2, BRASS[j ? 0 : 1]); R(g, cx + x, yy4, 1, 1, BRASS[j ? 1 : 3]); } });
    disc(g, cx, TOP, RX + 1, 6, OUT); disc(g, cx, TOP, RX, 5, '#e8fbf6'); disc(g, cx - 2, TOP - 1, 9, 3, '#ffffff');
    poly(g, [[cx - RX - 1, TOP - 1], [cx + RX + 1, TOP - 1], [cx + 4, 16], [cx - 4, 16]], OUT); poly(g, [[cx - RX, TOP - 2], [cx + RX, TOP - 2], [cx + 3, 17], [cx - 3, 17]], BRASS[1]); poly(g, [[cx - RX, TOP - 2], [cx - 2, TOP - 2], [cx - 2, 17], [cx - 3, 17]], BRASS[3]); poly(g, [[cx + 4, TOP - 2], [cx + RX, TOP - 2], [cx + 3, 17], [cx + 3, 17]], BRASS[0]);
    disc(g, cx, 15, 5, 3, OUT); disc(g, cx, 15, 4, 2, BRASS[2]); disc(g, cx, 11, 4, 4, OUT); disc(g, cx, 11, 3, 3, BRASS[1]); R(g, cx - 2, 9, 1, 2, BRASS[3]); R(g, cx - 1, 6, 3, 2, OUT); R(g, cx, 6, 1, 1, BRASS[2]);
    return c.c;
  }
  function lensSheet() { var c = cvs(56 * LENS_N, 112), f; for (f = 0; f < LENS_N; f++) c.g.drawImage(lensFrame(f), f * 56, 0); return c.c; }
  function lidArt() { var c = cvs(20, 10), g = c.g, x, y; for (x = 0; x < 20; x++) { var h = Math.round(5 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 9.5) / 9.8, 2)))); for (y = 0; y < h + 1; y++) R(g, x, y, 1, 1, y >= h ? OUT : '#2a5a64'); if (h > 1) R(g, x, 0, 1, 1, '#6aa8b0'); } for (x = 3; x < 17; x += 3) R(g, x, 5, 1, 2, OUT); return c.c; }
  function logbookArt() { var c = cvs(22, 12), g = c.g, k; R(g, 0, 3, 22, 9, OUT); R(g, 1, 4, 20, 7, '#6a2a3a'); R(g, 1, 0, 9, 9, OUT); R(g, 11, 0, 10, 9, OUT); R(g, 2, 1, 8, 7, '#fbf3da'); R(g, 12, 1, 8, 7, '#fbf3da'); for (k = 2; k < 8; k += 2) { R(g, 3, k, 6, 1, '#8a7a64'); R(g, 13, k, 6, 1, '#8a7a64'); } R(g, 10, 0, 1, 9, '#c8b890'); R(g, 15, 3, 3, 1, '#2a2a5a'); return c.c; }
  function lifeRing() { var c = cvs(22, 22), g = c.g, k, a; disc(g, 11, 11, 10, 10, OUT); disc(g, 11, 11, 9, 9, '#f4ecd8'); disc(g, 11, 11, 5, 5, OUT); disc(g, 11, 11, 4, 4, '#2a1a22'); for (k = 0; k < 4; k++) { a = k * Math.PI / 2 + 0.4; for (var r = 5; r < 10; r++) { disc(g, Math.round(11 + Math.cos(a) * r), Math.round(11 + Math.sin(a) * r), 1, 1, '#d8483f'); disc(g, Math.round(11 + Math.cos(a) * r) + 0, Math.round(11 + Math.sin(a) * r), 1, 1, '#d8483f'); } } R(g, 8, 4, 6, 1, '#ffffff'); return c.c; }
  function paintLH() {
    L.setGeom(G_LH);
    if (ART_LH && !ART_LH._freed) return ART_LH;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, art, i, k, x, y;
    function circ(F, cx, cv, r, col) { for (var d = -r; d <= r; d++) { var h = Math.floor(Math.sqrt(r * r - d * d + 0.5)); F(cx + d, cv - h, 1, h * 2 + 1, col); } }
    var K = L.roomKit({
      seed: 8181, door: { none: true }, noWindow: true,
      wallPaint: function (F, D, len, lit, r2) {                       // whitewashed lighthouse masonry with a teal dado, like the stripe outside
        F(0, 0, len, WH, D('#ece7d8')); var row = 0, v, u;
        for (v = 32; v < WH; v += 9, row++) { F(0, v, len, 1, D('#c8c2b0')); for (u = (row & 1) * 9; u < len; u += 18) F(u, v, 1, 9, D('#c8c2b0')); }
        for (i = 0; i < len * WH / 22; i++) F(r2() * len | 0, 30 + (r2() * (WH - 40) | 0), 1, 1, r2() < 0.5 ? D('#f6f2e6') : D('#d4cebc'));
        F(0, 0, len, 28, D('#2f6f78')); v = 0; row = 0; for (v = 0; v < 28; v += 7, row++) { F(0, v, len, 1, D('#1f4f58')); for (u = (row & 1) * 10; u < len; u += 20) F(u, v, 1, 7, D('#1f4f58')); for (u = 2; u < len; u += 20) F(u + (row & 1) * 10, v + 2, 8, 1, D('#4a8f98')); }
        F(0, 28, len, 3, D('#c8902a')); F(0, 28, len, 1, D('#f2c44e')); F(0, 30, len, 1, D('#8a5f22'));
        F(0, WH - 14, len, 11, D('#3a4a5a')); F(0, WH - 6, len, 2, D('#52667a')); F(0, WH - 14, len, 1, D('#1e2a36')); F(0, WH - 3, len, 3, D('#26323e'));
        for (u = 6; u < len - 4; u += 14) F(u, WH - 12, 2, 7, D('#26323e'));
      },
      floorFn: function (ix, iy, x, y) {
        var tx = Math.floor(ix / 0.8), ty = Math.floor(iy / 0.8), fu = (ix / 0.8) - tx, fv = (iy / 0.8) - ty, c = ((tx + ty) & 1) ? '#7e8c9a' : '#6a7886';
        if (fu < 0.035 || fv < 0.035) c = '#3e4a58'; else if (fu < 0.1 || fv < 0.1) c = mix(c, '#aab6c2', 0.18);
        if (((x * 7 + y * 13) % 11) === 0) c = mix(c, '#3a4654', 0.3);
        var rg = Math.pow((ix - 5.2) / 0.95, 2) + Math.pow((iy - 1.7) / 0.55, 2); if (rg < 1) { c = rg > 0.8 ? '#e8dcc0' : rg > 0.55 ? '#2f6f78' : rg > 0.4 ? '#e8dcc0' : '#d8483f'; if (((x + y) & 3) === 0) c = mix(c, '#000000', 0.12); }
        var d = Math.hypot(ix - LHX, iy - LHY);
        if (d < 1.62) { c = mix(c, '#4a5666', 0.5); if (d > 1.34 && d < 1.5) c = d > 1.4 ? '#c8902a' : '#f2c44e'; if (d > 1.0 && d < 1.06) c = '#8a5f22'; var ang = Math.atan2(iy - LHY, ix - LHX); if (d < 1.0 && Math.floor((ang + 3.1416) / 0.3927) % 2 === 0 && d > 0.55) c = mix(c, '#c8902a', 0.35); }
        return c;
      },
      decor: function (WR, WL, arch) {
        // right wall: two tall sea windows, a barometer and a clock on the pier between them
        LH_WINS.forEach(function (w) {
          arch(WR.F, w.u0 - 2, w.w + 4, w.v0 - 2, w.h + 4, '#2a2a30'); arch(WR.F, w.u0, w.w, w.v0, w.h, '#9a8a6a');
          WR.F(w.u0 - 4, w.v0 - 4, w.w + 8, 3, '#c8c2b0'); WR.F(w.u0 - 4, w.v0 - 4, w.w + 8, 1, '#f6f2e6'); WR.F(w.u0 - 4, w.v0 - 6, w.w + 8, 2, '#8a8478');
        });
        circ(WR.F, 54, 76, 8, '#26323e'); circ(WR.F, 54, 76, 7, '#c8902a'); circ(WR.F, 54, 76, 6, '#f6f2e6'); WR.F(54, 76, 1, 5, '#2a2a30'); WR.F(54, 76, 4, 1, '#2a2a30'); for (k = 0; k < 8; k++) { var aa = k / 8 * 6.283; WR.F(54 + Math.round(Math.cos(aa) * 5), 76 + Math.round(Math.sin(aa) * 5), 1, 1, '#8a8478'); } WR.F(50, 80, 3, 1, '#d8483f');
        circ(WR.F, 54, 50, 6, '#26323e'); circ(WR.F, 54, 50, 5, '#8a5f22'); circ(WR.F, 54, 50, 4, '#ece7d8'); WR.F(54, 50, 1, 3, '#2a2a30'); WR.F(54, 50, 3, 1, '#2a2a30');
        // left wall: the stair door, iron-banded, with a plaque
        var du = 82;
        arch(WL.F, du - 3, 30, 0, 58, WL.D('#1e2a36')); arch(WL.F, du - 1, 26, 0, 54, WL.D('#52667a'));
        arch(WL.F, du, 24, 2, 50, WL.D('#6a4a30'));
        for (i = du + 3; i < du + 22; i += 4) WL.F(i, 2, 1, 48, WL.D('#523620'));
        WL.F(du, 10, 24, 3, WL.D('#26323e')); WL.F(du, 30, 24, 3, WL.D('#26323e')); WL.F(du, 44, 24, 3, WL.D('#26323e'));
        for (i = du + 2; i < du + 22; i += 5) { WL.F(i, 10, 2, 3, WL.D(IRON[1])); WL.F(i, 30, 2, 3, WL.D(IRON[1])); WL.F(i, 44, 2, 3, WL.D(IRON[1])); }
        circ(WL.F, du + 18, 24, 3, WL.D('#c8902a')); circ(WL.F, du + 18, 24, 1, WL.D('#3a2418'));
        WL.F(du + 28, 40, 10, 8, WL.D('#26323e')); WL.F(du + 29, 41, 8, 6, WL.D('#c8902a')); WL.F(du + 30, 43, 6, 1, WL.D('#3a2418')); WL.F(du + 30, 45, 4, 1, WL.D('#3a2418'));
        // the stove pipe on the left wall
        WL.F(46, 40, 5, 62, WL.D('#3a3a46')); WL.F(46, 40, 1, 62, WL.D('#6a6a7a')); WL.F(44, 62, 9, 3, WL.D('#4a4a58')); WL.F(44, 62, 9, 1, WL.D('#8a8a9a'));
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg; art = K.art;
    function add(s) { art.statics.push(s); return s; }
    function wallLamp(wall, a, v) { var p = wall === 'R' ? P(a, 0.12, v) : P(0.12, a, v); R(g, p[0] - 1, p[1] - 4, 3, 8, IRON[2]); lanternAt(g, gg, mg, art, p[0], p[1] + 2, 7); }
    wallLamp('R', 0.55, 96); wallLamp('L', 4.75, 98); wallLamp('R', 6.6, 92);
    // ---- the cot (right wall, under the second sea window, ix 4.4 .. 6.3): a narrow iron-framed bed, a teal-striped wool blanket, a pillow
    var cx0 = 4.4, cx1 = 6.3, cy0 = 0.12, cy1 = 0.98, CZ = 9;
    shadowOn(g, 5.35, 0.6, 38, 11, 0.22);
    [[cx0, cy0, 9], [cx1 - 0.08, cy0, 16], [cx0, cy1 - 0.08, 9], [cx1 - 0.08, cy1 - 0.08, 16]].forEach(function (lp) { box(g, lp[0], lp[1], lp[0] + 0.08, lp[1] + 0.08, 0, lp[2], '#52667a', '#3a4a5a', '#26323e'); });
    box(g, cx0, cy0, cx1, cy1, CZ - 3, CZ, '#7a90a4', '#52667a', '#3a4a5a');
    poly(g, [P(cx0 + 0.04, cy0 + 0.04, CZ + 1), P(cx1 - 0.04, cy0 + 0.04, CZ + 1), P(cx1 - 0.04, cy1 - 0.04, CZ + 1), P(cx0 + 0.04, cy1 - 0.04, CZ + 1)], '#e8dcc0');
    for (i = 0; i < 5; i++) { var s0 = cx0 + 0.05 + i * 0.28; poly(g, [P(s0, cy0 + 0.04, CZ + 3), P(s0 + 0.28, cy0 + 0.04, CZ + 3), P(s0 + 0.28, cy1 - 0.04, CZ + 3), P(s0, cy1 - 0.04, CZ + 3)], i & 1 ? '#e8dcc0' : '#2f6f78'); }
    poly(g, [P(cx0 + 0.04, cy1 - 0.04, CZ + 1), P(cx0 + 1.45, cy1 - 0.04, CZ + 1), P(cx0 + 1.45, cy1 - 0.04, CZ + 3), P(cx0 + 0.04, cy1 - 0.04, CZ + 3)], '#1f4f58');
    poly(g, [P(cx1 - 0.48, cy0 + 0.06, CZ + 2), P(cx1 - 0.08, cy0 + 0.06, CZ + 2), P(cx1 - 0.08, cy1 - 0.06, CZ + 2), P(cx1 - 0.48, cy1 - 0.06, CZ + 2)], '#f4ecd8');
    var cz = zoneOf(cx0, cy0, cx1, cy1, 0, 18); add({ x: cz.x, y: cz.y, w: cz.w, h: cz.h, texts: ['A narrow cot with a wool blanket in the lighthouse\'s own teal stripes. Odo says he sleeps "in shifts". The cot says it has never seen him do it.', 'A pillow with a dent shaped like a very tired head. The cot has the best view of the beam on the isle and does not mind.', 'One blanket, one pillow, one very long night. The cot is under the window so the stars can check in.'] });
    // ---- the iron stove with the kettle (left wall, iy 2.45 .. 3.3)
    var sx = 0.72, sy = 2.95, st = P(sx, sy, 0); shadowOn(g, sx + 0.1, sy, 14, 6, 0.26);
    R(g, st[0] - 7, st[1] - 5, 2, 6, OUT); R(g, st[0] + 6, st[1] - 5, 2, 6, OUT); R(g, st[0] - 6, st[1] - 5, 1, 5, IRON[1]); R(g, st[0] + 6, st[1] - 5, 1, 5, IRON[1]);
    disc(g, st[0], st[1] - 15, 9, 12, OUT); disc(g, st[0], st[1] - 15, 8, 11, '#3a3a46'); disc(g, st[0] - 2, st[1] - 17, 4, 8, '#5a5a6a');
    R(g, st[0] - 8, st[1] - 27, 17, 3, OUT); R(g, st[0] - 7, st[1] - 26, 15, 2, '#6a6a7a');
    R(g, st[0] - 4, st[1] - 18, 8, 7, OUT); R(g, st[0] - 3, st[1] - 17, 6, 5, '#ffb030'); R(g, st[0] - 2, st[1] - 16, 4, 3, '#ffe890');
    art.flames.push([st[0], st[1] - 13, 5300]); halo(gg, st[0], st[1] - 14, 32, '#ff9a40', 0.5); halo(gg, st[0], st[1] - 14, 14, '#ffd070', 0.5);
    var kp = P(sx, sy, 23); R(g, kp[0] - 5, kp[1] - 7, 11, 8, OUT); R(g, kp[0] - 4, kp[1] - 6, 9, 6, '#c86a3a'); R(g, kp[0] - 4, kp[1] - 6, 2, 6, '#f0905a'); R(g, kp[0] + 5, kp[1] - 5, 3, 2, OUT); R(g, kp[0] - 2, kp[1] - 10, 5, 3, OUT); R(g, kp[0] - 1, kp[1] - 9, 3, 1, '#f2c44e');
    art.kettle = [kp[0] + 5, kp[1] - 7];
    var szs = zoneOf(sx - 0.5, sy - 0.5, sx + 0.5, sy + 0.5, 0, 34); add({ x: szs.x, y: szs.y, w: szs.w, h: szs.h, id: 'stove', fn: function (sc) { sc.burst(sc.art.kettle[0] - 6, sc.art.kettle[1] + 10, 'gwi-ember', 8, null, 30); }, texts: ['The kettle. It has been boiling since 1 a.m. Odo says it will be ready by morning. It is not clear which morning.', 'A little iron stove and a big blue-black kettle. The tea inside is "a fisherman\'s strength": it holds a spoon up and a conversation down.', 'It ticks and sighs. Odo says it sings along to the lens. They are not in the same key.'] });
    // ---- the writing desk (left wall, iy 3.5 .. 4.55): the logbook, an inkwell, a candle, a stool
    var dx0 = 0.12, dx1 = 0.95, dy0 = 3.55, dy1 = 4.6, DZ = 16;
    shadowOn(g, 0.55, 4.1, 18, 12, 0.22);
    [[dx0 + 0.04, dy0 + 0.04], [dx1 - 0.12, dy0 + 0.04], [dx0 + 0.04, dy1 - 0.12], [dx1 - 0.12, dy1 - 0.12]].forEach(function (lp) { box(g, lp[0], lp[1], lp[0] + 0.08, lp[1] + 0.08, 0, DZ, '#6a4a30', '#523620', '#3a2418'); });
    box(g, dx0, dy0, dx1, dy1, DZ - 3, DZ, '#a8783e', '#7a5430', '#5e3e22');
    var lg = logbookArt(), lgp = P(0.5, 4.0, DZ); g.drawImage(lg, lgp[0] - 11, lgp[1] - 13);
    art.logAt = [lgp[0], lgp[1] - 8];
    var ink = P(0.28, 3.75, DZ); R(g, ink[0] - 2, ink[1] - 5, 5, 5, OUT); R(g, ink[0] - 1, ink[1] - 4, 3, 3, '#2a2a5a'); R(g, ink[0] + 3, ink[1] - 12, 1, 8, '#f0f0f4'); R(g, ink[0] + 2, ink[1] - 13, 3, 2, '#c8403a');
    candleOn(g, art, gg, P(0.65, 3.7, DZ), 6);
    stool(g, 1.5, 4.05, 11, '#3a7a8a');
    var dsz = zoneOf(dx0, dy0, dx1, dy1, 0, DZ + 6); add({ x: dsz.x, y: dsz.y, w: dsz.w, h: dsz.h, id: 'logbook', text: function (sc) {
      var n = night(sc.curT || 0.4), a = n ? ['The logbook. Tonight: "Lamp lit. Sea calm. One owl, one star, one very large moth in the lens. All present."', 'Last entry, in a shaky hand: "The lamp winked at me again. I winked back. Do not tell Nan."'] : ['The logbook. Today: "Calm seas. Boring. Perfect." Under it, in a different hand: "Barnaby was late. Again."', 'Every page is a day: weather, boats, birds. One page just says "The tide did a funny thing." No more.', 'Logbook rule one: write it down. Rule two: do not write down the strange bits. Odo breaks rule two a lot.'];
      return a[(Math.random() * a.length) | 0];
    } });
    // ---- wall bits: a ring buoy over the cot, a shelf of lamp oil and spare wicks over the desk
    var LR = lifeRing(), lrz = wallBlit(g, 'L', 0.75, 0.04, 60, LR);
    add({ x: lrz.x, y: lrz.y, w: lrz.w, h: lrz.h, texts: ['A ring buoy marked "LAMP ROOM". It has never been thrown. Odo says it is for the ones who get lost in the logbook.', 'A life ring on the wall. Never used. It has opinions about being so far from water.'] });
    var SH = cvs(30, 22), q = SH.g; R(q, 0, 0, 30, 22, OUT); R(q, 1, 1, 28, 20, '#6a4a30'); R(q, 1, 10, 28, 2, '#8a6a48'); R(q, 1, 1, 28, 1, '#8a6a48'); R(q, 1, 19, 28, 2, '#523620');
    [[3, '#c8902a'], [10, '#3a8a9a'], [17, '#d8483f']].forEach(function (cn) { R(q, cn[0], 3, 6, 7, OUT); R(q, cn[0] + 1, 4, 4, 5, cn[1]); R(q, cn[0] + 1, 4, 1, 5, '#ffffff'); R(q, cn[0] + 2, 2, 2, 2, OUT); });
    R(q, 24, 2, 4, 8, OUT); R(q, 25, 3, 2, 6, '#e8fbf6'); for (k = 0; k < 4; k++) { R(q, 4 + k * 6, 13, 3, 6, '#f6ecd8'); R(q, 5 + k * 6, 12, 1, 2, '#2a1a22'); }
    var shz = wallBlit(g, 'L', 3.55, 0.04, 66, SH.c);
    add({ x: shz.x, y: shz.y, w: shz.w, h: shz.h, texts: ['Lamp oil in three colours, a spare chimney and a row of wicks. Labelled "OIL", "OTHER OIL" and "DO NOT". The last one hums.', 'Spare wicks, tidy as spaghetti. Odo counts them every night. There is always one extra. Nobody knows where it comes from.'] });
    // ---- on the right pier: the barometer and the clock
    var bz = P(7.0, 0.04, 0); void bz;
    add({ x: P(3.2, 0.04, 0)[0] - 3, y: P(3.2, 0.04, 90)[1] - 4, w: 22, h: 34, id: 'barometer', texts: ['A brass barometer. The needle points to "STORMY (probably)". Odo taps it every day, in case.', 'The barometer reads "Changeable". So does Odo.'] });
    add({ x: P(3.2, 0.04, 0)[0] - 3, y: P(3.2, 0.04, 64)[1] - 4, w: 22, h: 24, id: 'clock', texts: ['A small clock that is always three minutes slow. Odo says that is how the lamp knows what time it is. The lamp does not own a clock.', 'Tick. Tock. Tick. The pendulum swings to the beat of the lens. It does not know it is a metronome.'] });
    // ---- a brass telescope on a tripod at the first window
    var tp = P(2.7, 0.95, 0);
    [[-8, 4], [8, 4], [0, -4]].forEach(function (l) { line(g, tp[0], tp[1] - 22, tp[0] + l[0], tp[1] + l[1], OUT); line(g, tp[0] + 1, tp[1] - 22, tp[0] + l[0] + 1, tp[1] + l[1], '#8a5a34'); });
    line(g, tp[0] - 11, tp[1] - 17, tp[0] + 7, tp[1] - 27, OUT); line(g, tp[0] - 11, tp[1] - 18, tp[0] + 7, tp[1] - 28, BRASS[1]); line(g, tp[0] - 11, tp[1] - 19, tp[0] + 7, tp[1] - 29, BRASS[3]); R(g, tp[0] - 14, tp[1] - 18, 4, 4, OUT); R(g, tp[0] - 13, tp[1] - 17, 2, 2, BRASS[2]);
    add({ x: tp[0] - 16, y: tp[1] - 34, w: 28, h: 40, texts: ['A brass spyglass aimed at the ruin. Through it: the standing stones, one wisp, and a very rude crab on a pebble.', 'A brass spyglass on a tripod. Odo says he only uses it for watching ships. It is currently pointed at a gull in a hat.', 'Squint through the glass: the ferry, Barnaby waving crossly, and a sail that looks like a handkerchief.'] });
    // ---- the door: the stairs down (712 of them)
    art.statics.unshift({ id: 'door', x: P(0.04, 6.4, 0)[0] - 4, y: P(0.04, 5.1, 56)[1] - 2, w: P(0.04, 5.1, 0)[0] - P(0.04, 6.4, 0)[0] + 8, h: P(0.04, 6.4, 0)[1] - P(0.04, 5.1, 56)[1] + 4, stop: true, fn: function (sc) { sc.say('Down the spiral stair: seven hundred and twelve steps. Mind the third one. It is lying.', P(0.04, 5.8, 60)[0], P(0.04, 5.8, 60)[1], 'parch'); setTimeout(function () { if (GW.Interior && GW.Interior.close && GW.Interior.isOpen && GW.Interior.isOpen() && GW.Interior.current() === 'lighthouse') GW.Interior.close(); }, 800); } });
    add({ x: P(0.04, 6.4, 0)[0] - 6, y: P(0.04, 6.9, 48)[1] - 2, w: 14, h: 14, texts: ['Plaque: "712 STEPS". Under it, scratched: "713 if you count the dog." There is no dog.'] });
    art.statics.unshift({ id: 'window', x: P(0.75, 0.04, 0)[0] - 2, y: P(0.75, 0.04, 98)[1] - 2, w: 36, h: 86, stop: true, fn: function (sc) { sc.say(sc.def.windowLine(sc.curT || 0.4), P(1.9, 0.04, 100)[0], P(1.9, 0.04, 100)[1], 'parch'); } });
    add({ x: P(3.85, 0.04, 0)[0] - 2, y: P(3.85, 0.04, 98)[1] - 2, w: 36, h: 86, id: 'windowB', stop: true, fn: function (sc) { sc.say(sc.def.windowLine2(sc.curT || 0.4), P(5.0, 0.04, 100)[0], P(5.0, 0.04, 100)[1], 'parch'); } });
    // ---- maintenance clutter: a lamp-oil chest in the front corner, a coil of rope, a bucket with a rag, a ladder to the roof hatch
    var ch0 = 5.9, ch1 = 6.9, cy2 = 5.7, cy3 = 6.8;
    shadowOn(g, 6.4, 6.25, 22, 8, 0.25);
    box(g, ch0, cy2, ch1, cy3, 0, 12, '#6a4a30', '#523620', '#3a2418'); box(g, ch0 - 0.02, cy2 - 0.02, ch1 + 0.02, cy3 + 0.02, 12, 16, '#8a6a48', '#6a4a30', '#523620');
    var cl2 = P(ch0 + 0.5, cy3 + 0.02, 8); R(g, cl2[0] - 2, cl2[1] - 3, 5, 5, BRASS[1]); R(g, cl2[0], cl2[1] - 1, 1, 2, OUT); R(g, cl2[0] - 9, cl2[1] - 8, 2, 10, IRON[1]); R(g, cl2[0] + 8, cl2[1] - 8, 2, 10, IRON[1]);
    var czz = zoneOf(ch0, cy2, ch1, cy3, 0, 18); add({ x: czz.x, y: czz.y, w: czz.w, h: czz.h, texts: ['The maintenance chest: spare chimneys, a sponge, polishing cloths and one extra wick that nobody can account for.', 'Stencilled on the lid: "LAMP SUPPLIES". Under it, in chalk: "Odo\'s lunch (do not)".'] });
    ropeCoil(g, P(6.2, 2.5, 0), 11, 5, '#b09a68'); add({ x: P(6.2, 2.5, 0)[0] - 12, y: P(6.2, 2.5, 0)[1] - 12, w: 24, h: 14, texts: ['A coil of tarry rope for the roof hatch. Odo says it is "for emergencies". The emergency has not arrived. The rope waits.'] });
    var bk = P(6.5, 1.35, 0); shadowOn(g, 6.5, 1.35, 8, 3, 0.22); R(g, bk[0] - 5, bk[1] - 9, 11, 9, OUT); R(g, bk[0] - 4, bk[1] - 8, 9, 7, '#8a96a2'); R(g, bk[0] - 4, bk[1] - 8, 2, 7, '#c8d2dc'); R(g, bk[0] - 4, bk[1] - 9, 9, 2, '#52667a'); R(g, bk[0] - 2, bk[1] - 12, 5, 3, '#e8dcc0'); R(g, bk[0] - 1, bk[1] - 13, 3, 1, '#f4ecd8');
    add({ x: bk[0] - 7, y: bk[1] - 16, w: 15, h: 18, texts: ['A bucket with a polishing rag draped over the rim. The rag has seen more sea-spray than a cormorant.', 'Water in the bucket, a rag, a smell of vinegar. The secret of a lens that shines like new.'] });
    // ---- the great lens (a sprite with turning frames; its click zone is the egg)
    var lp = P(LHX, LHY, 0); art.lensAt = [lp[0], lp[1] + 8]; art.lensBox = [LHX - 0.85, LHY - 0.85, LHX + 0.85, LHY + 0.85];
    shadowOn(g, LHX + 0.15, LHY + 0.1, 30, 13, 0.3);
    halo(gg, lp[0], lp[1] - 56, 60, '#ffd890', 0.55); halo(gg, lp[0], lp[1] - 56, 30, '#fff0b8', 0.6); halo(mg, lp[0], lp[1] - 56, 16, '#ffeaa0', 0.5);
    art.eggs['lens-wink'] = { sx: lp[0] + 1, sy: lp[1] - 56 };
    art.statics.unshift({ x: lp[0] - 18, y: lp[1] - 98, w: 36, h: 108, egg: 'lens-wink', fn: function (sc) { sc.def.wink(sc, true); }, texts: [
      'The great lens turns, catches the lamp, and winks. "An eye that sees all," says Odo. "Mostly boats. Sometimes you."',
      'The lens winks, once, slowly. Odo does not look up. "She does that. Do not wink back. She takes it as an invitation."',
      'A glass eye the size of a barrel, turning and turning. It winks. You are fairly sure it was not a reflection. Fairly.'] });
    L.finishKit(K);
    art.beamSheet = beamSheet(); art.lensSheet = lensSheet(); art.lid = lidArt();
    ART_LH = art;
    return art;
  }
  function lhLine(t) {
    var n = L.nightOf(t).night;
    if (n > 0.5) return 'The sea is black glass and the beam walks across it, slow and patient, picking out a wave here and a gull there. Far off, the Hollow Ring gives a faint teal glow.';
    if (t < 0.32 || t > 0.66) return 'Gold light on every wave. The Hollow Ring sits on the far shore with its stones in a circle, looking as if it knows something.';
    return 'Blue water, a green shore, and the old stone ring on the far side, sitting quietly with its secrets. A ferry crawls across like a patient beetle.';
  }
  function lhLine2(t) {
    var n = L.nightOf(t).night;
    if (n > 0.5) return 'Lights of the village glitter far across the water. Between here and there, only dark and the beam. And the odd fish, asleep.';
    return 'To the west, Griffinwood: a clutter of rooftops, a spire and, if you squint, the castle. To the nearer water: the ferry, rowing with great dignity.';
  }
  var ODO = L.prep({ key: 'odo-lamplight', skin: 0xf0c8a0, hair: 0xcfcfd8, dress: 0xc99a3c, hem: 0xf4ecd0, shawl: 0x2c4a6a, shoe: 0x3a2a22, cap: 0x2c4a6a, beard: 0xcfcfd8, glasses: false, pin: 0xf4ecd0, sprig: 0xf2c44e, eye: 0x2b1c30 });
  var OH = { door: { x: 0.95, y: 5.75, face: 'right' }, F1: { x: 2.3, y: 5.4 }, F2: { x: 3.6, y: 5.5 }, F3: { x: 5.3, y: 5.0 }, F4: { x: 5.9, y: 3.5 }, F5: { x: 4.4, y: 1.7 }, F6: { x: 3.6, y: 1.9 }, F7: { x: 2.4, y: 2.2 }, W1: { x: 2.0, y: 3.4 } };
  var OE = { door: ['F1'], F1: ['door', 'F2', 'W1'], F2: ['F1', 'F3'], F3: ['F2', 'F4'], F4: ['F3', 'F5'], F5: ['F4', 'F6'], F6: ['F5', 'F7'], F7: ['F6', 'W1'], W1: ['F1', 'F7'] };
  var ODO_TALK = {
    reach: ['Oil, wick, trim, repeat. That is the whole secret.', 'Steady, old lamp. Steady.', 'A tiny bit more wick. There. She purrs.'],
    weave: ['Polish, polish. The glass likes it. It would never say so.', 'Check the glass. Check the glass. The glass is checked.'],
    read: ['Calm seas. Boring. Perfect.', 'Wind: west. Boats: three. Gulls: a lot. Tide: a funny one.', 'Do not write down the strange bits. Do not. ...Oh.'],
    brew: ['The kettle boils when I look away. So I do not look.', 'Tea. The lighthouse keeper\'s oil.'],
    idle: ['Ahoy, ferry! Do not wave. You will fall in.', 'Some nights the lamp hums back at me.', 'Odd. The ring over there is glowing. Probably the moth.'],
    sit: ['Seven hundred and twelve steps, round trip. I counted. Twice.', 'Just resting my legs. They are not as young as the lamp.'],
    click: ['Odo Lamplight, keeper of the light. It is dangerous to go alone! Take this lamp. ...Actually, I need that back.', 'Seven hundred twelve steps up. You came all this way for tea? Sit. Sit.', 'The lens winks at night. Do not tell anyone. She is shy.', 'Mind the lens. It sees everything. Including the biscuit you did not ask for.'],
    arrive: ['Back up the stairs. My knees say hello. Out loud.'], leave: ['Off for a bite at the Anchor. Keep an eye on the lamp.']
  };
  GW.Interior.addRoom({
    key: 'lighthouse', geom: G_LH, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 }, zonePoly: function () { return null; },
    title: 'The Lamp Room', sub: 'Brinehaven Lighthouse · Odo Lamplight', subClosed: 'The keeper is out (the lamp keeps watch)',
    paint: paintLH, overlays: LH_OV, windowLine: lhLine, windowLine2: lhLine2,
    wink: function (sc, force) {
      if (sc.winkT > 0) return false; sc.winkT = 520;
      amb('roomCue', 'wink'); void force;
      return true;
    },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-lh-', cr = L.crisp, ADDB = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
      sc.def = this; sc.winkT = 0; sc.winkNext = 6000;
      sc.frames(cr(sc, T0 + 'lens', art.lensSheet), LENS_N, 56, 112); cr(sc, T0 + 'beam', art.beamSheet); sc.frames(sc.textures.get(T0 + 'beam'), BEAM_N, art.beamSheet.width / BEAM_N, art.beamSheet.height); cr(sc, T0 + 'lid', art.lid);
      var bb = art.lensBox;
      sc.lens = A(sc.add.image(art.lensAt[0], art.lensAt[1], T0 + 'lens', 'f0').setOrigin(0.5, 1).setDepth(100 + (bb[2] + bb[3]) * 10));
      sc.boxes = [{ x0: bb[0], y0: bb[1], x1: bb[2], y1: bb[3], img: sc.lens }];
      sc.lid = A(sc.add.image(art.lensAt[0], art.lensAt[1] - 54, T0 + 'lid').setOrigin(0.5, 0).setDepth(sc.lens.depth + 0.2).setAlpha(0));
      sc.beam = A(sc.add.image(0, 0, T0 + 'beam', 'f0').setOrigin(0, 0).setDepth(5105).setBlendMode(ADDB).setAlpha(0));
      sc.flare = A(sc.add.image(art.lensAt[0], art.lensAt[1] - 56, 'gwi-sparkle', 'f1').setDepth(5220).setBlendMode(ADDB).setScale(3).setAlpha(0));
      sc.glint = A(sc.add.image(art.lensAt[0], art.lensAt[1] - 54, 'gwi-sparkle', 'f0').setDepth(5221).setBlendMode(ADDB).setScale(1.4).setAlpha(0));
      ambient(sc, 'lighthouse');
    },
    tick: function (sc, dt, t, time) {
      sc.curT = t; var N = L.nightOf(t), ni = N.night, lit = Math.min(1, N.k * 1.1);
      if (sc.closing && sc.ambOff) sc.ambOff();
      var fr = Math.floor(time / 700) % LENS_N; sc.lens.setFrame('f' + fr);
      var ph = (time % 8000) / 8000, bf = Math.floor(ph / 0.5 * BEAM_N);
      if (ph < 0.5 && lit > 0.25) { sc.beam.setFrame('f' + Math.min(BEAM_N - 1, bf)); sc.beam.setAlpha(Math.min(1, lit * 1.1) * (0.55 + 0.45 * Math.sin(ph / 0.5 * Math.PI))); } else sc.beam.setAlpha(0);
      sc.flare.setAlpha(lit * (0.35 + 0.15 * Math.sin(time / 600)));
      sc.glint.setAlpha(fr === 0 ? 0.9 * (0.4 + 0.6 * lit) : 0);
      sc.winkNext -= dt; if (sc.winkNext <= 0 && ni > 0.3) { sc.winkNext = 9000 + Math.random() * 6000; sc.def.wink(sc); } else if (sc.winkNext <= 0) sc.winkNext = 4000;
      if (sc.winkT > 0) { sc.winkT = Math.max(0, sc.winkT - dt); var k = 1 - sc.winkT / 520; sc.lid.setAlpha(Math.sin(k * Math.PI) > 0.1 ? 1 : 0).setScale(1, Math.max(0.2, Math.sin(k * Math.PI))); if (sc.winkT <= 0) { sc.lid.setAlpha(0); sc.sparkBurst(sc.art.lensAt[0], sc.art.lensAt[1] - 54); } } else sc.lid.setAlpha(0);
      sc.stT = (sc.stT || 900) - dt; if (sc.stT <= 0) { sc.stT = 800 + Math.random() * 500; sc.puff(sc.art.kettle[0], sc.art.kettle[1], 'gwi-steam', -14, 1800, 5242); }
    },
    people: [{
      name: 'Odo Lamplight', role: 'Lighthouse keeper', look: ODO, leaveAct: 'Heading down the 712 steps for lunch', awayAct: 'Having a bite at The Salted Anchor', doorFx: function () { /* the stair door is out of the picture */ },
      present: function (t) { return !(t >= 0.5 && t < 0.6); },
      start: function (t) { return t >= 0.78 || t < 0.2 ? 'lamp' : 'desk'; },
      spots: spotsOf(OH, {
        lamp: { x: 3.6, y: 5.0, face: 'up', anim: 'reach', act: 'Trimming the wick', wait: [3200, 3200] },
        polish: { x: 5.0, y: 3.5, face: 'up', anim: 'weave', act: 'Polishing the lens glass', wait: [7000, 10000] },
        desk: { x: 1.5, y: 4.05, z: 4, face: 'down', anim: 'read', act: 'Writing in the logbook', wait: [9000, 14000] },
        stove: { x: 1.55, y: 2.95, face: 'down', anim: 'brew', act: 'Stirring the kettle', wait: [6000, 9000] },
        window: { x: 2.2, y: 1.25, face: 'up', anim: 'idle', act: 'Scanning the sea with the spyglass', wait: [8000, 12000] },
        windowB: { x: 3.9, y: 1.25, face: 'up', anim: 'idle', act: 'Watching the ferry', wait: [6000, 9000] },
        cot: { x: 5.2, y: 1.45, z: 4, face: 'down', anim: 'sit', act: 'Resting his legs on the cot', wait: [8000, 12000] }
      }),
      edges: edgesOf(OE, { F2: ['lamp'], F4: ['polish'], W1: ['desk', 'stove'], F7: ['window'], F5: ['windowB', 'cot'] }),
      next: function (at, t) {
        var nt = t >= 0.74 || t < 0.2, pool = nt ? ['lamp', 'lamp', 'polish', 'window', 'windowB', 'stove', 'desk'] : ['desk', 'polish', 'window', 'windowB', 'stove', 'cot', 'lamp', 'desk'];
        pool = pool.filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0];
      },
      lines: ODO_TALK
    }]
  });
})();
