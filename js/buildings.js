/* Griffinwood Village - js/buildings.js (v3)
 * Castle (L-shaped, behind the gy=0 and gx=0 map edges), potion shop and cottage.
 * All art is original, painted on canvases at "art pixel" resolution (1 AP = 2 world px)
 * and shown at scale 2 with NEAREST filtering.
 *   GW.Buildings.build(scene)  -> { blocked:[ "gx,gy", ... ], sprites, glows }
 *   GW.Buildings.setNight(k)   -> k in 0..1, windows and lanterns glow
 *   GW.Buildings.paint()       -> raw canvases (used by the review test page)
 *   GW.Buildings.BARRACKS      -> v9 barracks door: {cell, hit(), at(wx,wy), say(scene,opts), open()}; v10: a tap opens GW.Interior.go('barracks')
 *   GW.Buildings.OWLERY        -> v10 owlery window on the corner keep: {window, sill, ledge, perch, lantern, foot (world px), hit(), at(), say(), open()};
 *                                 a tap opens GW.Interior.go('owlery'). Missing room -> a short "opens soon" line instead.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  function ISO(gx, gy) { return (GW.iso || function (x, y) { return { x: (x - y) * 32, y: (x + y) * 16 }; })(gx, gy); }
  function DEPTH(gx, gy) { return (GW.depth || function (x, y) { return (x + y) * 10; })(gx, gy); }

  // ------------------------------------------------------------------ helpers
  function mk(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    return { c: c, g: g, w: w, h: h };
  }
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(a, b) { var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }
  function fr(v) { return v - Math.floor(v); }
  function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function hx(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(a, b, t) { var A = hx(a), B = hx(b), o = '#', i, v; for (i = 0; i < 3; i++) { v = Math.round(A[i] + (B[i] - A[i]) * t); o += (v < 16 ? '0' : '') + v.toString(16); } return o; }
  function poly(g, pts, col) {
    var y0 = 1e9, y1 = -1e9, i, n = pts.length;
    for (i = 0; i < n; i++) { y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
    g.fillStyle = col;
    for (var y = Math.floor(y0); y < y1; y++) {
      var xs = [], yc = y + 0.5;
      for (i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) { var xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); if (xb > xa) g.fillRect(xa, y, xb - xa, 1); }
    }
  }
  function line(g, x0, y0, x1, y1, col) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; g.fillStyle = col;
    for (var i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
  }

  // ------------------------------------------------------------------ palettes
  var LIT = { hi: '#fff8e2', l: '#f7e9c6', m: '#ecd9b0', d: '#dcc296', mo: '#cdb088', sh: '#a98a6c', out: '#6e5346' };
  var SHD = { hi: '#e9d2b4', l: '#d9bd9c', m: '#c8a98a', d: '#b3927a', mo: '#a08069', sh: '#806258', out: '#57403a' };
  var GREY = { hi: '#e9e2d2', l: '#d6cdbb', m: '#c2b8a6', d: '#aba090', mo: '#978b7d', sh: '#7a6f66', out: '#4f4640' };
  var GREYS = { hi: '#cfc6b6', l: '#bcb2a2', m: '#a89e90', d: '#93897d', mo: '#81776d', sh: '#675e58', out: '#453d39' };
  var SLATE = ['#9db3dc', '#7f97c6', '#657db0', '#4e6394', '#3a4a76'];
  var REDT = ['#f6a07c', '#e57a5c', '#cc5a4a', '#a8433f', '#7c2e33'];
  var BLUET = ['#a5cdf0', '#7fb0e2', '#5f90cc', '#4671ac', '#335287'];
  var GOLD = '#f2c44e', GOLDH = '#fde79a', GOLDD = '#b98628';
  var PUR = '#6c40b4', PURH = '#8a5fd0', PURD = '#4c2a88';
  var WOOD = '#8a5a3a', WOODH = '#a9744a', WOODD = '#5e3a26', WOODX = '#3a2218';
  var LEAD = '#434a7c';
  var LEAF = ['#2a5f3a', '#3b8246', '#5aa852', '#8bcf68'];
  var FLOW = [['#f08aa8', '#ffc4d4'], ['#e2506c', '#ff8fa0'], ['#6f8ee8', '#aac0ff'], ['#f5d35a', '#fff0a8'], ['#b77ae8', '#dcb4ff'], ['#ffffff', '#ffffff'], ['#ff9a4a', '#ffc890']];

  // ------------------------------------------------------------------ elevation canvas (y = height above base)
  function El(w, h, pal, flip) {
    var a = mk(w, h), b = mk(w, h);
    var e = { a: a, b: b, w: w, h: h, pal: pal, flip: !!flip, halos: [] };
    e.r = function (x, y, ww, hh, col) { R(a.g, x, h - y - hh, ww, hh, col); };
    e.p = function (x, y, col) { a.g.fillStyle = col; a.g.fillRect(x, h - 1 - y, 1, 1); };
    e.gp = function (x, y, col) { b.g.fillStyle = col; b.g.fillRect(x, h - 1 - y, 1, 1); };
    e.clear = function (x, y, ww, hh) { a.g.clearRect(x, h - y - hh, ww, hh); b.g.clearRect(x, h - y - hh, ww, hh); };
    e.L = flip ? pal.d : pal.hi; e.Rr = flip ? pal.hi : pal.d;   // light-side / dark-side edge colours
    return e;
  }
  function stone(e, x0, y0, w, h, pal, rnd, ch) {
    ch = ch || 6; e.r(x0, y0, w, h, pal.m);
    for (var r = 0; r * ch < h; r++) {
      var y = y0 + r * ch, hh = Math.min(ch, h - r * ch), x = x0 - ((r % 2) ? 6 : 0) - (rnd() * 4 | 0);
      while (x < x0 + w) {
        var bw = 9 + (rnd() * 7 | 0), a = Math.max(x, x0), b = Math.min(x + bw, x0 + w);
        if (b > a) {
          var q = rnd(), col = q < 0.22 ? pal.l : q < 0.36 ? pal.d : q < 0.42 ? pal.hi : null;
          if (col) e.r(a, y + 1, b - a - 1, hh - 1, col);
          if (hh > 2 && rnd() < 0.6) e.r(a, y + hh - 1, b - a - 1, 1, col === pal.hi ? pal.hi : pal.l);
          if (rnd() < 0.5) e.p(a + (rnd() * (b - a) | 0), y + 1 + (rnd() * Math.max(1, hh - 2) | 0), rnd() < 0.5 ? pal.d : pal.l);
          e.r(b - 1, y, 1, hh, pal.mo);
        }
        x += bw;
      }
      e.r(x0, y, w, 1, pal.mo);
    }
  }
  function archHalf(w, h, t, pointed) {
    var hw = w / 2, ah = pointed ? w * 0.866 : hw, sp = h - ah;
    if (t < sp) return hw;
    var d = t - sp;
    return pointed ? Math.sqrt(Math.max(0, w * w - d * d)) - hw : Math.sqrt(Math.max(0, hw * hw - d * d));
  }
  function archPix(cx, w, h, pointed, cb) {
    for (var t = 0; t < h; t++) {
      var hw = archHalf(w, h, t + 0.5, pointed);
      if (hw <= 0) continue;
      for (var x = Math.floor(cx - hw - 0.5) + 1; x <= Math.ceil(cx + hw - 0.5) - 1; x++) cb(x, t, hw, x + 0.5 - cx);
    }
  }
  var GL_B = ['#7fb4e8', '#a6d2f4', '#d9effc'], GL_V = ['#8766cf', '#ab90e8'], GL_G = ['#f0c24c', '#fbe183'];
  function glowOf(c) { return mix(mix(c, '#ffc266', 0.45), '#000000', 0.3); }
  /* stained-glass arched window: put(x,t,col) / putG(x,t,col) position the pixels (t = height above sill) */
  function drawWin(put, putG, cx, w, h, pal, seed, flip, pointed) {
    if (pointed === undefined) pointed = true;
    archPix(cx, w + 6, h + 4, pointed, function (x, t) { put(x, t - 1, pal.sh); });
    archPix(cx, w + 4, h + 3, pointed, function (x, t, hw, dx) { put(x, t - 1, (dx < 0) !== !!flip ? pal.hi : pal.l); });
    archPix(cx, w + 2, h + 1, pointed, function (x, t) { put(x, t, WOOD); });
    var sp = Math.round(h - (pointed ? w * 0.866 : w / 2));
    archPix(cx, w, h, pointed, function (x, t, hw, dx) {
      var a = x + t + 600, b = x - t + 600, col;
      var edge = Math.min(hw - Math.abs(dx), t + 0.5);
      var hd = t - sp, rr = Math.sqrt(dx * dx + (hd - w * 0.3) * (hd - w * 0.3));
      if (Math.abs(dx) < 0.6 && t < sp) col = LEAD;
      else if (t === sp || t === sp - 1 && false) col = LEAD;
      else if (hd > 0 && rr < w * 0.2) col = GL_G[rr < w * 0.1 ? 1 : 0];
      else if (hd > 0 && rr < w * 0.2 + 1) col = LEAD;
      else if (edge < 1.2) col = GL_V[(x + t) & 1];
      else if (edge < 2.2 && w > 9) col = LEAD;
      else if (a % 6 === 0 || b % 6 === 0) col = LEAD;
      else {
        var k = hash(Math.floor(a / 6) + seed, Math.floor(b / 6));
        col = k < 0.14 ? GL_V[1] : k < 0.24 ? GL_G[0] : k < 0.6 ? GL_B[0] : GL_B[1];
        if ((x * 2 + t + seed * 3) % 19 < 2 && k >= 0.24) col = GL_B[2];
      }
      put(x, t, col);
      if (col !== LEAD) putG(x, t, glowOf(col));
    });
  }
  function elWin(e, cx, sill, w, h, seed, pointed) {
    drawWin(function (x, t, c) { e.p(x, sill + t, c); }, function (x, t, c) { e.gp(x, sill + t, c); }, cx, w, h, e.pal, seed, e.flip, pointed);
    var x0 = Math.floor(cx - w / 2) - 3;                         // sill
    e.r(x0, sill - 3, w + 7, 2, e.pal.hi); e.r(x0, sill - 4, w + 7, 1, e.pal.sh);
    e.halos.push([cx, sill + h * 0.5, Math.max(w, h * 0.6) * 1.5]);
  }
  function flowerRow(e, x0, x1, y, rnd, tall) {
    for (var x = x0; x <= x1; x++) {
      e.p(x, y, LEAF[1 + (rnd() * 2 | 0)]); if (rnd() < 0.7) e.p(x, y + 1, LEAF[(rnd() * 4) | 0]);
      if (rnd() < 0.3) e.p(x, y - 1 - (rnd() * 2 | 0), LEAF[1 + (rnd() * 2 | 0)]);
    }
    for (x = x0; x <= x1; x += 2) {
      var f = FLOW[(rnd() * FLOW.length) | 0], yy = y + 1 + (rnd() * (tall || 2) | 0);
      e.p(x, yy, f[0]); e.p(x + (rnd() < 0.5 ? 1 : 0), yy + 1, f[1]); if (rnd() < 0.5) e.p(x + 1, yy, f[0]);
    }
  }
  function winBox(e, cx, sill, w, rnd) {
    var x0 = Math.floor(cx - w / 2) - 2;
    e.r(x0, sill - 7, w + 5, 5, e.pal.l); e.r(x0, sill - 3, w + 5, 1, e.pal.hi); e.r(x0, sill - 8, w + 5, 1, e.pal.sh);
    e.r(x0, sill - 7, 1, 5, e.pal.mo); e.r(x0 + w + 4, sill - 7, 1, 5, e.pal.mo);
    for (var i = 2; i < w + 3; i += 3) e.p(x0 + i, sill - 5, e.pal.d);
    flowerRow(e, x0, x0 + w + 4, sill - 2, rnd, 3);
  }
  function garland(e, x0, x1, y, sag, rnd) {
    var n = x1 - x0;
    for (var i = 0; i <= n; i++) {
      var t = i / n, yy = Math.round(y - sag * 4 * t * (1 - t)), x = x0 + i;
      e.p(x, yy, LEAF[1 + (i & 1)]); e.p(x, yy - 1, LEAF[(rnd() * 3) | 0]); if (rnd() < 0.5) e.p(x, yy + 1, LEAF[2 + (rnd() * 2 | 0)]);
      if (rnd() < 0.25) e.p(x, yy - 2, LEAF[1]);
      if (i % 3 === 1) { var f = FLOW[(rnd() * 5) | 0]; e.p(x, yy, f[0]); e.p(x, yy + 1, f[1]); e.p(x + 1, yy, f[0]); if (rnd() < 0.5) e.p(x + 1, yy - 1, f[0]); }
    }
    for (i = 0; i < 2; i++) { x = i ? x1 : x0; for (var k = 0; k < 5; k++) e.p(x + (k & 1) - (i ? 1 : 0), y - k, k % 2 ? FLOW[(rnd() * 5) | 0][0] : LEAF[2]); }
  }
  function ivy(e, x0, y0, w, h, rnd, dens, bloom) {
    var stems = Math.max(2, Math.round(w / 3 * (dens || 1)));
    for (var s = 0; s < stems; s++) {
      var x = x0 + rnd() * w, y = y0, top = y0 + h * (0.35 + rnd() * 0.65);
      while (y < top) {
        y += 1 + rnd() * 1.6; x += rnd() * 3 - 1.5;
        var px = Math.round(x), py = Math.round(y), c = LEAF[(rnd() * 3) | 0];
        e.p(px, py, c); e.p(px + 1, py, LEAF[1 + (rnd() * 2 | 0)]); if (rnd() < 0.6) e.p(px, py + 1, LEAF[2 + (rnd() * 2 | 0)]);
        if (rnd() < 0.4) e.p(px - 1, py, LEAF[0]);
        if (rnd() < (bloom || 0.05)) { var f = FLOW[(rnd() * 5) | 0]; e.p(px, py + 1, f[1]); if (bloom) { e.p(px, py, f[0]); e.p(px + 1, py + 1, f[0]); e.p(px + 1, py, f[0]); } }
      }
    }
  }
  function banner(e, cx, top, w, h) {
    var x0 = Math.round(cx - w / 2);
    e.r(x0 - 2, top, w + 4, 2, GOLD); e.r(x0 - 2, top + 1, w + 4, 1, GOLDH); e.p(x0 - 3, top, GOLDD); e.p(x0 + w + 2, top, GOLDD);
    for (var i = 0; i < h; i++) {
      var y = top - 1 - i, notch = Math.max(0, i - (h - 5));
      for (var x = 0; x < w; x++) {
        var dc = Math.abs(x - (w - 1) / 2);
        if (notch && dc < notch) continue;
        var edge = x === 0 || x === w - 1 || (notch && dc < notch + 1) || i === 1;
        var c = edge ? GOLD : (x < w * 0.38) !== e.flip ? PURH : x > w * 0.7 ? PURD : PUR;
        if (!edge && (x === Math.round(w * 0.62))) c = PURD;
        e.p(x0 + x, y, c);
      }
    }
    var my = top - Math.round(h * 0.45), m = (w - 1) / 2;        // gold diamond emblem
    for (var dy = -4; dy <= 4; dy++) for (var dx = -3; dx <= 3; dx++) {
      var d = Math.abs(dx) / 3 + Math.abs(dy) / 4;
      if (d <= 1.01 && d > 0.55) e.p(Math.round(x0 + m + dx), my + dy, GOLDH); else if (d <= 0.3) e.p(Math.round(x0 + m + dx), my + dy, GOLD);
    }
    e.p(Math.round(x0 + m), top - 5, GOLDH); e.p(Math.round(x0 + m), top - h + 8, GOLDH);
  }
  function buttress(e, cx, base, h, w) {
    var p = e.pal, x0 = Math.round(cx - w / 2);
    e.r(x0 - 1, base, w + 2, h, p.sh);
    e.r(x0, base, w, h, p.l); e.r(x0, base, 1, h, e.L); e.r(x0 + w - 1, base, 1, h, e.Rr);
    for (var y = base + 5; y < base + h; y += 7) e.r(x0 + 1, y, w - 2, 1, p.mo);
    e.r(x0 - 2, base, w + 4, 9, p.sh); e.r(x0 - 1, base, w + 2, 8, p.m); e.r(x0 - 1, base + 7, w + 2, 1, p.hi);   // foot
    e.r(x0 - 2, base + h - 3, w + 4, 3, p.sh); e.r(x0 - 1, base + h - 2, w + 2, 2, p.hi);                          // cap
  }
  function pinnacle(e, cx, base, hgt) {
    var p = e.pal;
    for (var i = 0; i < hgt; i++) { var hw = Math.max(0, Math.round(2.4 * (1 - i / hgt))); e.r(Math.floor(cx) - hw, base + i, hw * 2 + 1, 1, i % 4 === 3 ? p.sh : hw ? p.l : p.hi); if (hw) { e.p(Math.floor(cx) - hw, base + i, e.L); e.p(Math.floor(cx) + hw, base + i, p.sh); } }
    e.r(Math.floor(cx) - 3, base - 1, 7, 2, p.hi); e.r(Math.floor(cx) - 3, base - 2, 7, 1, p.sh);
    e.p(Math.floor(cx), base + hgt, GOLD); e.p(Math.floor(cx), base + hgt + 1, GOLDH);
  }
  function lantern(e, x, y, big) {
    var w = big ? 5 : 3, h = big ? 7 : 5;
    e.r(x - 1, y + h, w + 2, 1, '#3a3350'); e.r(x + (w >> 1), y + h + 1, 1, 2, '#3a3350');
    e.r(x, y, w, h, '#4a4266'); e.r(x + 1, y + 1, w - 2, h - 2, '#ffe6a0'); e.p(x + (w >> 1), y + 2, '#fff8dc');
    e.r(x - 1, y - 1, w + 2, 1, '#3a3350');
    for (var i = 0; i < w - 2; i++) for (var j = 0; j < h - 2; j++) e.gp(x + 1 + i, y + 1 + j, '#fff0b0');
    e.halos.push([x + w / 2, y + h / 2, big ? 26 : 18]);
  }
  function door(e, cx, base, w, h, seed) {
    var p = e.pal, rings = [[14, 9, p.sh], [12, 8, p.hi], [9, 6, p.l], [7, 5, p.d], [5, 4, p.hi], [3, 2, p.sh], [1, 1, WOODX]];
    rings.forEach(function (q) { archPix(cx, w + q[0], h + q[1], false, function (x, t, hw, dx) { e.p(x, base + t, q[2] === p.l && ((x + t) % 5 === 0) ? p.mo : q[2]); }); });
    var sp = h - w / 2;
    archPix(cx, w, h, false, function (x, t, hw, dx) {
      var adx = Math.abs(dx), k = Math.floor((dx + 100) / 4), c = hash(k, seed) < 0.4 ? WOODH : WOOD;
      if (((Math.floor(dx + 100)) % 4) === 0) c = WOODD;
      if (t < 2) c = WOODD;
      if ((t + k * 3) % 11 === 0) c = WOODD;
      if (adx < 1) c = WOODX;
      // gold ironwork
      var s1 = Math.round(h * 0.2), s2 = Math.round(h * 0.55), reach = hw - 2.5;
      if (adx >= 1 && adx < 2.2) c = GOLD;
      [s1, s2].forEach(function (s) {
        if ((t === s || t === s + 1) && adx > 3 && adx < reach + 2) c = t === s ? GOLD : GOLDH;
        var ex = 4.5; if (Math.abs(adx - ex) < 1.1 && (t === s + 2 || t === s - 1 || t === s + 3 && false)) c = GOLD;
        if (Math.abs(adx - ex - 1) < 0.6 && (t === s + 3 || t === s - 2)) c = GOLDD;
      });
      var hy = Math.round(h * 0.4); if (adx > 3 && adx < 6 && Math.abs(t - hy) < 2 && !(Math.abs(adx - 4.5) < 0.6 && t === hy)) c = GOLDH;
      var hd = t - sp; if (hd > 1) { var rr = Math.sqrt(dx * dx + hd * hd); if (Math.abs(rr - (w / 2 - 4)) < 1) c = GOLD; if (Math.abs(Math.abs(dx) - hd * 0.9) < 0.8 && rr < w / 2 - 4) c = GOLDD; }
      if (t === Math.round(sp) || t === Math.round(sp) + 1) c = adx < reach + 2 ? (t === Math.round(sp) ? GOLDD : GOLD) : c;
      e.p(x, base + t, c);
    });
    for (var i = -2; i <= 2; i++) for (var j = 0; j < 6; j++) if (Math.abs(i) <= 2 - Math.max(0, j - 3)) e.p(Math.floor(cx) + i, base + h + 3 + j, j === 5 || Math.abs(i) === 2 ? GOLDD : (i < 0 ? GOLDH : GOLD));   // keystone crest
  }
  function rose(e, cx, cy, r, seed) {
    for (var dy = -r - 2; dy <= r + 2; dy++) for (var dx = -r - 2; dx <= r + 2; dx++) {
      var d = Math.sqrt(dx * dx + dy * dy), x = Math.floor(cx) + dx, y = Math.round(cy) + dy, c = null, a = Math.atan2(dy, dx);
      if (d > r + 2.4) continue;
      if (d > r + 1.4) c = e.pal.sh; else if (d > r + 0.4) c = (dx + dy < 0) !== e.flip ? e.pal.hi : e.pal.l; else if (d > r - 0.6) c = WOOD;
      else if (d < 1.6) c = GL_G[1]; else if (d < 2.6) c = LEAD;
      else if (fr(a / (Math.PI / 4) + 0.5) < 0.16) c = LEAD;
      else if (Math.abs(d - r * 0.62) < 0.55) c = LEAD;
      else { var k = (Math.floor(a / (Math.PI / 4) + 0.5) + 8) % 8; c = d > r * 0.62 ? (k % 2 ? GL_V[1] : GL_B[0]) : (k % 2 ? GL_B[1] : GL_G[0]); }
      e.p(x, y, c); if (d <= r - 0.6 && c !== LEAD) e.gp(x, y, glowOf(c));
    }
    e.halos.push([cx, cy, r * 3.2]);
  }
  function parapet(e, x0, x1, H, rnd) {
    var p = e.pal, x;
    e.r(x0, H - 6, x1 - x0, 6, p.l); e.r(x0, H - 1, x1 - x0, 1, p.hi); e.r(x0, H - 7, x1 - x0, 1, p.sh); e.r(x0, H - 4, x1 - x0, 1, p.mo);
    for (x = x0; x < x1; x += 4) { e.r(x, H - 10, 2, 3, p.d); e.p(x, H - 10, p.sh); e.p(x + 1, H - 10, p.sh); }      // dentils
    e.r(x0, H, x1 - x0, 4, p.m); e.r(x0, H + 3, x1 - x0, 1, p.l);
    for (x = x0 + 1; x < x1 - 6; x += 10) {
      e.r(x - 1, H + 4, 8, 7, p.sh); e.r(x, H + 4, 6, 6, p.l); e.r(x, H + 9, 6, 1, p.hi); e.r(x, H + 4, 1, 6, e.L); e.r(x + 5, H + 4, 1, 5, e.Rr);
      if (rnd() < 0.5) e.p(x + 2 + (rnd() * 2 | 0), H + 6, p.mo);
    }
  }
  function roofEl(len, rows, pal, off, seed) {
    var e = El(len, rows, LIT), rnd = rng(seed), o = off || 0;
    for (var y = 0; y < rows; y++) {
      var r = Math.floor(y / 4), f = y % 4;
      for (var x = 0; x < len; x++) {
        var k = Math.floor((x + (r % 2) * 3) / 6), hv = hash(k, r + seed), i = 1 + o + (hv < 0.2 ? -1 : hv < 0.45 ? 1 : 0);
        if (f === 0) i += 2; else if (f === 3) i -= 1;
        if ((x + (r % 2) * 3) % 6 === 0 && f !== 3) i += 1;
        e.p(x, y, pal[Math.max(0, Math.min(4, i))]);
      }
    }
    e.r(0, rows - 3, len, 3, pal[Math.min(4, 2 + o)]); e.r(0, rows - 1, len, 1, pal[0]);
    for (x = 2; x < len; x += 5) e.p(x, rows - 2, pal[0]);
    return e;
  }
  /* shear-blit an elevation onto a screen-space canvas with exact 2:1 iso slopes.
   * dst X = ox + dx*sx + round(hh*sl),  Y = oy + dy*floor(sx/2) - hh   (hh = row height above base) */
  function blit(dst, src, ox, oy, dx, dy, sl, cmin, cmax) {
    // v23.1: back to the v22 method (a fresh full-size canvas per wall), which draws correctly on iPad Safari; the v23 shared scratch
    // canvas left the castle walls blank there. The temporary canvas is emptied straight after use so its memory goes back at once.
    var s = src.g.getImageData(0, 0, src.w, src.h).data, t = mk(dst.w, dst.h), im = t.g.createImageData(dst.w, dst.h), d = im.data;
    for (var sy = 0; sy < src.h; sy++) {
      var hh = src.h - 1 - sy, sh = sl ? Math.round(hh * sl) : 0;
      for (var sx = 0; sx < src.w; sx++) {
        var i = (sy * src.w + sx) * 4; if (!s[i + 3]) continue;
        var X = ox + dx * sx + sh, Y = oy + dy * (sx >> 1) - hh;
        if (X < 0 || X >= dst.w || (cmin != null && X < cmin) || (cmax != null && X > cmax)) continue;
        for (var rep = 0; rep < (sl ? 2 : 1); rep++, Y++) {
          if (Y < 0 || Y >= dst.h) continue;
          var j = (Y * dst.w + X) * 4; d[j] = s[i]; d[j + 1] = s[i + 1]; d[j + 2] = s[i + 2]; d[j + 3] = 255;
        }
      }
    }
    t.g.putImageData(im, 0, 0); dst.g.drawImage(t.c, 0, 0);
    t.c.width = 0; t.c.height = 0;
  }
  function blitEl(A, G, halos, e, ox, oy, dx, dy, sl, cmin, cmax) {
    blit(A, e.a, ox, oy, dx, dy, sl, cmin, cmax); blit(G, e.b, ox, oy, dx, dy, sl, cmin, cmax);
    e.halos.forEach(function (h) { halos.push([ox + dx * h[0], oy + dy * h[0] / 2 - h[1], h[2]]); });
  }
  function drawHalos(G, halos) {
    var g = G.g; g.save(); g.globalCompositeOperation = 'lighter';
    halos.forEach(function (h) {
      var gr = g.createRadialGradient(h[0], h[1], 1, h[0], h[1], h[2]);
      gr.addColorStop(0, 'rgba(255,214,130,0.42)'); gr.addColorStop(0.45, 'rgba(255,180,100,0.16)'); gr.addColorStop(1, 'rgba(255,150,90,0)');
      g.fillStyle = gr; g.fillRect(h[0] - h[2], h[1] - h[2], h[2] * 2, h[2] * 2);
    });
    g.restore();
  }
  function isoBox(g, P, x0, y0, x1, y1, z0, z1, c) {
    poly(g, [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], c.l);
    poly(g, [P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0)], c.r);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], c.t);
    var a = P(x0, y1, z1), b = P(x1, y1, z1), d = P(x1, y0, z1);
    if (c.e) { line(g, a[0], a[1], b[0] - 1, b[1], c.e); line(g, b[0], b[1], d[0], d[1], c.e); }
  }
  function planter(g, P, x0, y0, x1, y1, pal, rnd, zh) {
    zh = zh || 8;
    isoBox(g, P, x0, y0, x1, y1, 0, zh, { t: '#5b4634', l: pal.l, r: pal.d, e: pal.hi });
    var a = P(x0, y1, 0), b = P(x1, y1, 0), c = P(x1, y0, 0);
    line(g, a[0], a[1] - 1, b[0], b[1] - 1, pal.sh); line(g, b[0], b[1] - 1, c[0], c[1] - 1, pal.sh);
    line(g, a[0], a[1] - 4, b[0], b[1] - 4, pal.mo);
    var pts = [], n = Math.round(((x1 - x0) + (y1 - y0)) * 20);
    for (var i = 0; i < n; i++) pts.push([x0 + 0.06 + rnd() * (x1 - x0 - 0.12), y0 + 0.06 + rnd() * (y1 - y0 - 0.12)]);
    pts.sort(function (p, q) { return (p[0] + p[1]) - (q[0] + q[1]); });
    pts.forEach(function (p, idx) {
      var s = P(p[0], p[1], zh), hgt = 2 + (rnd() * 6 | 0), f = FLOW[(rnd() * FLOW.length) | 0], k;
      if (idx % 5 === 0) {                                             // fern / shrub clump
        for (k = 0; k < 9; k++) { g.fillStyle = LEAF[(rnd() * 4) | 0]; g.fillRect(s[0] - 3 + (rnd() * 7 | 0), s[1] - (rnd() * 6 | 0), 2, 1); }
        return;
      }
      g.fillStyle = LEAF[1 + (rnd() * 2 | 0)]; g.fillRect(s[0], s[1] - hgt, 1, hgt + 1);
      g.fillStyle = LEAF[2]; g.fillRect(s[0] - 1, s[1] - 1, 1, 1); g.fillRect(s[0] + 1, s[1] - 2, 1, 1);
      g.fillStyle = f[0]; g.fillRect(s[0] - 1, s[1] - hgt - 2, 3, 2); g.fillRect(s[0], s[1] - hgt - 3, 1, 1);
      g.fillStyle = f[1]; g.fillRect(s[0] - 1, s[1] - hgt - 2, 1, 1);
    });
  }

  // ------------------------------------------------------------------ round tower (screen space)
  function tower(A, G, halos, cx, by, rx, h, o) {
    var g = A.g, gg = G.g, ry = rx / 2, pal = o.pal || LIT, cols = [pal.hi, pal.l, pal.m, pal.d, pal.sh], rnd = rng(o.seed || 1);
    function cv(x) { var t = x / rx; return ry * Math.sqrt(Math.max(0, 1 - t * t)); }
    function lvl(t, x, y) { t += ((x + y) & 1) * 0.08; return t < -0.93 ? 2 : t < -0.72 ? 1 : t < -0.38 ? 0 : t < 0.02 ? 1 : t < 0.42 ? 2 : t < 0.76 ? 3 : 4; }
    function P1(x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
    var x, y, t, L, c;
    for (x = -rx; x <= rx; x++) {
      var cu = Math.round(cv(x)); t = x / rx; var a = Math.asin(Math.max(-1, Math.min(1, t))), ca = Math.cos(a);
      for (y = 0; y <= h; y++) {
        var py = by - y + cu, row = Math.floor(y / 6);
        L = lvl(t, x, y);
        var u = a * rx / 9 + (row % 2) * 0.5, hv = hash(Math.floor(u) + (o.seed || 0) * 7, row);
        if (hv < 0.16) L = Math.max(0, L - 1); else if (hv > 0.86) L = Math.min(4, L + 1);
        if (y % 6 === 0 || (ca > 0.3 && fr(u) < 1 / (9 * ca))) L = Math.min(4, L + 1);
        else if (y % 6 === 5 && hv < 0.6) L = Math.max(0, L - 1);
        if (y < 10) L = Math.min(4, L + 1);
        if (Math.abs(x) === rx) L = 4;
        P1(cx + x, py, cols[L]);
      }
    }
    // base moulding, string rings, ribs
    function ring(hgt, th, ext) {
      for (var xx = -rx - ext; xx <= rx + ext; xx++) {
        var tt = xx / (rx + ext), cc = Math.round((rx + ext) / 2 * Math.sqrt(Math.max(0, 1 - tt * tt))), l = lvl(tt, xx, 0);
        P1(cx + xx, by - hgt + cc - th, cols[Math.max(0, l - 1)]);
        for (var k = 0; k < th; k++) P1(cx + xx, by - hgt + cc - k, cols[k === 0 ? Math.min(4, l + 1) : l]);
        P1(cx + xx, by - hgt + cc + 1, cols[Math.min(4, l + 2)]);
      }
    }
    (o.ribs || [-0.9, -0.32, 0.32, 0.9]).forEach(function (rt) {
      var xx = Math.round(rt * rx), cc = Math.round(cv(xx)), l = lvl(rt, 0, 0);
      R(g, cx + xx - 1, by - h + cc, 3, h - 8, cols[Math.max(0, l - 1)]); R(g, cx + xx + 1, by - h + cc, 1, h - 8, cols[Math.min(4, l + 2)]);
      R(g, cx + xx - 1, by - h + cc, 1, h - 8, cols[Math.max(0, l - 2)]);
    });
    ring(10, 3, 1); (o.rings || []).forEach(function (r) { ring(r, 3, 1); });
    // windows
    (o.floors || []).forEach(function (f, fi) {
      [-0.62, 0, 0.62].forEach(function (wt, wi) {
        var w = wt ? f.w - 4 : f.w, wx = cx + Math.round(wt * rx) + 0.5;
        if (f.only && wi !== 1) return;
        if (f.skipMid && wi === 1) return;            // v10: the keep's top-floor middle window is the owlery arch
        var put = function (xx, tt, col) { P1(xx, by - f.y - tt + Math.round(cv(xx - cx)), col); };
        var putG = function (xx, tt, col) { gg.fillStyle = col; gg.fillRect(xx, by - f.y - tt + Math.round(cv(xx - cx)), 1, 1); };
        var wp = wt > 0.3 ? SHD : pal;
        drawWin(put, putG, wx, w, f.h, wp, (o.seed || 0) + fi * 3 + wi, false, true);
        for (var sx = Math.floor(wx - w / 2) - 3; sx <= Math.floor(wx + w / 2) + 3; sx++) { put(sx, -3, wp.hi); put(sx, -4, wp.sh); }
        if (f.box) for (sx = Math.floor(wx - w / 2) - 2; sx <= Math.floor(wx + w / 2) + 2; sx++) {
          put(sx, -5, wp.l); put(sx, -6, wp.d); put(sx, -7, wp.sh); put(sx, -2, LEAF[1 + (rnd() * 3 | 0)]); if (rnd() < 0.7) put(sx, -1, LEAF[(rnd() * 4) | 0]);
          if (sx % 2) { var fl = FLOW[(rnd() * 5) | 0]; put(sx, (rnd() * 2 | 0), fl[0]); put(sx, 1 + (rnd() * 2 | 0), fl[1]); }
        }
        halos.push([wx, by - f.y - f.h / 2 + cv(wx - cx), f.h * 0.95]);
      });
    });
    // banner on the lit flank
    if (o.banner) {
      var be = El(13, o.banner.h + 4, pal); banner(be, 6.5, o.banner.h + 1, 9, o.banner.h);
      var bx = cx + Math.round(o.banner.t * rx) - 6; g.drawImage(be.a.c, bx, by - o.banner.y - be.h + Math.round(cv(bx + 6 - cx)));
    }
    // ivy creeping up from the base
    if (o.ivy) {
      for (var s = 0; s < o.ivy; s++) {
        var ix = (rnd() * 2 - 1) * rx * 0.95, iy = 0, top = h * (0.15 + rnd() * 0.5) * (o.ivyH || 1);
        while (iy < top) { iy += 1 + rnd() * 1.5; ix += rnd() * 3 - 1.5; ix = Math.max(-rx + 1, Math.min(rx - 2, ix)); var qx = cx + Math.round(ix), qy = by - Math.round(iy) + Math.round(cv(ix)); P1(qx, qy, LEAF[(rnd() * 3) | 0]); P1(qx + 1, qy, LEAF[1 + (rnd() * 2 | 0)]); if (rnd() < 0.6) P1(qx, qy - 1, LEAF[2 + (rnd() * 2 | 0)]); if (rnd() < 0.04) P1(qx, qy - 1, FLOW[(rnd() * 5) | 0][1]); }
      }
    }
    // corbel table + crenellated crown
    var ex = 3, top = by - h;
    for (x = -rx - ex; x <= rx + ex; x++) {
      t = x / (rx + ex); var cc = Math.round((rx + ex) / 2 * Math.sqrt(Math.max(0, 1 - t * t))); L = lvl(t, x, 0);
      var aa = Math.asin(Math.max(-1, Math.min(1, t))), seg = Math.floor(aa * (rx + ex) / 4), mer = ((seg % 2) + 2) % 2 === 0;
      for (y = -6; y < 9; y++) {
        var l2 = L;
        if (y < -3) { if (!mer) continue; l2 = L; if (y === -6) l2 = Math.max(0, L - 1); }   // merlons
        else if (y === -3) l2 = Math.max(0, L - 1);
        else if (y === 2) l2 = Math.min(4, L + 1);
        else if (y > 4) { if (((seg % 2) + 2) % 2) l2 = Math.min(4, L + 2); else l2 = Math.min(4, L + 1); if (y === 8 && mer) continue; }
        if (Math.abs(x) >= rx + ex) l2 = 4;
        P1(cx + x, top + cc + y, cols[l2]);
      }
    }
    // conical roof
    var rc = Math.round(rx * (o.coneR || 0.92)), ryc = rc / 2, ch = o.cone, ax = cx, ay = top - 2 - ch, n = Math.round(ch / 4.5), kk = o.shingles || 9;
    for (y = 0; y <= ch + ryc + 1; y++) for (x = -rc; x <= rc; x++) {
      var s = y / (ch + ryc * 0.7), tt = 0, it;
      for (it = 0; it < 5; it++) { tt = Math.max(-1, Math.min(1, x / Math.max(0.001, s * rc))); s = y / (ch + ryc * Math.sqrt(1 - tt * tt)); }
      if (s > 1.0 || Math.abs(x) > s * rc + 0.5) continue;
      L = lvl(tt, x, y);
      var rr = Math.floor(s * n), f2 = s * n - rr, an = Math.asin(tt), wpx = s * rc * Math.cos(an) * Math.PI / (2 * kk);
      var hv2 = hash(Math.floor((an / Math.PI + 0.5) * kk * 2 + (rr % 2) * 0.5), rr + 40);
      if (hv2 < 0.18) L = Math.max(0, L - 1); else if (hv2 > 0.85) L = Math.min(4, L + 1);
      if (f2 > 0.74) L = Math.min(4, L + 1); else if (f2 < 0.2 && rr > 0) L = Math.max(0, L - 1);
      if (wpx > 2.2 && fr((an / Math.PI + 0.5) * kk * 2 + (rr % 2) * 0.5) < 1 / wpx) L = Math.min(4, L + 1);
      if (s > 0.965) L = s > 0.985 ? 4 : Math.max(0, L - 1);
      if (Math.abs(x) > s * rc - 0.6) L = 4;
      P1(ax + x, ay + y, SLATE[L]);
    }
    R(g, ax - 1, ay - 2, 3, 4, GOLD); R(g, ax, ay - 9, 1, 8, GOLD); R(g, ax - 1, ay - 5, 3, 2, GOLDH); P1(ax, ay - 10, GOLDH); P1(ax - 1, ay - 1, GOLDH);
    if (o.flag) { for (y = 0; y < 5; y++) for (x = 0; x < 9 - y; x++) P1(ax + 1 + x, ay - 9 + y + ((x >> 2) & 1), x === 8 - y || y === 0 ? GOLD : (y < 2 ? PURH : PUR)); }
  }

  // ------------------------------------------------------------------ castle wing face (flat elevation)
  var WALL_H = 136, EL_H = 200;
  function wingFace(len, pal, flip, cfg, seed) {
    var e = El(len, EL_H, pal, flip), rnd = rng(seed), H = WALL_H, i;
    stone(e, 0, 0, len, H, pal, rnd, 6);
    for (i = 0; i < len; i++) for (var y = 0; y < H; y += 1) { if (y > 100 && ((i + y) % 7 === 0) && rnd() < 0.25) e.p(i, y, pal.l); if (y < 26 && ((i * 3 + y) % 5 === 0) && rnd() < 0.3) e.p(i, y, pal.d); }
    e.r(0, 0, len, 11, pal.d); for (i = 0; i < len; i += 13) e.r(i + (rnd() * 3 | 0), 0, 1, 10, pal.sh);          // plinth
    e.r(0, 5, len, 1, pal.mo); e.r(0, 11, len, 2, pal.hi); e.r(0, 10, len, 1, pal.sh); e.r(0, 13, len, 1, pal.mo);
    e.r(0, 80, len, 4, pal.l); e.r(0, 84, len, 1, pal.hi); e.r(0, 79, len, 1, pal.sh);                            // carved string course
    for (i = 3; i < len; i += 8) { e.r(i, 81, 3, 2, pal.d); e.p(i + 1, 82, pal.hi); e.p(i + 5, 81, pal.mo); }
    parapet(e, 0, len, H, rnd);
    for (i = 0; i < len; i++) { e.p(i, H - 11, pal.d); if (i & 1) e.p(i, H - 12, pal.d); e.p(i, 78, pal.d); if (i & 1) e.p(i, 77, pal.d); }
    var obs = cfg.obs.slice().sort(function (a, b) { return a[0] - b[0]; }), segs = [], cur = cfg.start;
    obs.forEach(function (o) { if (o[0] - o[1] - cur > 24) segs.push([cur, o[0] - o[1]]); cur = o[0] + o[1]; });
    if (cfg.end - cur > 24) segs.push([cur, cfg.end]);
    segs.forEach(function (sg, si) {
      var a = sg[0], b = sg[1], n = Math.max(1, Math.round((b - a) / 31)), sp = (b - a) / n, k;
      for (k = 0; k < n; k++) {
        var cx = Math.floor(a + sp * (k + 0.5)) + 0.5, sd = seed + si * 17 + k * 5;
        elWin(e, cx, 26, 15, 46, sd); winBox(e, cx, 26, 15, rnd);
        elWin(e, cx, 93, 11, 30, sd + 2);
        if (rnd() < 0.55) winBox(e, cx, 93, 11, rnd);
        garland(e, Math.round(a + sp * k) + 4, Math.round(a + sp * (k + 1)) - 4, 88, 7, rnd);
      }
      for (k = 0; k <= n; k++) {
        var bx = Math.round(a + sp * k);
        buttress(e, bx, 0, 124, 7); e.r(bx - 4, 60, 9, 3, pal.hi); e.r(bx - 4, 59, 9, 1, pal.sh);
        pinnacle(e, bx + 0.5, H + 4, 16);
        if ((k + si) % 2 === 0) banner(e, bx + 0.5, 122, 9, 36);
        else { for (var q = 0; q < 7; q++) for (var p2 = -2; p2 <= 2; p2++) if (Math.abs(p2) <= (q < 4 ? 2 : 6 - q)) e.p(bx + p2, 112 - q, (p2 === 0 || q === 2) ? GOLDH : Math.abs(p2) === 2 || q === 0 ? GOLDD : PUR); }   // crest shield
        if (rnd() < 0.55) ivy(e, bx - 6, 0, 12, 40 + rnd() * 70, rnd, 0.8, rnd() < 0.4 ? 0.2 : 0);
      }
      if (rnd() < 0.8) ivy(e, a + rnd() * (b - a - 20), 0, 16, 30 + rnd() * 40, rnd, 0.6);
    });
    return e;
  }

  // ------------------------------------------------------------------ barracks door (v9): barred iron, shut, plaque "BARRACKS"
  var BARRACKS_GX = 26;
  var FONT3 = { B: ['110', '101', '110', '101', '110'], A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'],
    C: ['011', '100', '100', '100', '011'], K: ['101', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'],
    T: ['111', '010', '010', '010', '010'], O: ['010', '101', '101', '101', '010'], H: ['101', '101', '111', '101', '101'], E: ['111', '100', '110', '100', '111'],
    Q: ['010', '101', '101', '011', '001'], U: ['101', '101', '101', '101', '011'], Y: ['101', '101', '010', '010', '010'],
    W: ['101', '101', '101', '111', '101'], D: ['110', '101', '101', '101', '110'] };   // v29: W, D for WEST ROAD
  // v24: the side gate to Griffinwood Quay, in wing A just west of the Royal Hall gate. A small arched plank door, a lantern,
  // and a slate plaque "TO THE QUAY". Tap it to walk through to the village north of the castle (GW.North).
  var SIDEGATE_GX = 16;
  function sideGate(e, cx) {
    var p = e.pal, B0 = 6, i, j, q;
    door(e, cx + 0.5, B0, 21, 38, 7);
    lantern(e, Math.floor(cx) + 15, B0 + 26, false);
    e.r(Math.floor(cx) + 13, B0 + 31, 4, 1, '#3a3350');
    var word = 'TO THE QUAY', w = word.length * 4 + 5, x0 = Math.floor(cx) - Math.floor(w / 2), y0 = B0 + 50, h = 9;
    e.r(x0 - 1, y0 - 1, w + 2, h + 2, GOLDD); e.r(x0, y0, w, h, '#2e3347'); e.r(x0, y0, w, 1, '#20232f'); e.r(x0 - 1, y0 + h, w + 2, 1, GOLD);
    for (i = 0; i < word.length; i++) {
      var gl = FONT3[word.charAt(i)]; if (!gl) continue;
      for (j = 0; j < 5; j++) for (q = 0; q < 3; q++) if (gl[j].charAt(q) === '1') { e.p(x0 + 3 + i * 4 + q, y0 + h - 2 - j, '#f4e6bf'); e.gp(x0 + 3 + i * 4 + q, y0 + h - 2 - j, '#6a5a38'); }
    }
    void p;
  }

  // v29: the West Gate, in wing B (the gx = 0 wall) a little south of the Wizard Hall door: an iron-banded plank gate, padlocked,
  // with a small barred window onto a dusty road and low trees, and a plaque "WEST ROAD". It does not open yet (the road to
  // Velmarrow is coming); a tap gives a line, and the third tap blows a soggy postcard through the window (egg velmarrow-postcard).
  // Wing B's face is drawn mirrored on screen, so its lettering is laid out right to left here.
  var WESTGATE_GY = 19;
  function westGate(e, cx) {
    var B0 = 6, i, j, q, X = Math.floor(cx), IR = ['#2a2d3a', '#3a3f50', '#4d5468', '#69718a'];
    door(e, cx + 0.5, B0, 21, 38, 9);
    [9, 22].forEach(function (s) { e.r(X - 10, B0 + s, 21, 3, IR[0]); e.r(X - 10, B0 + s + 1, 21, 1, IR[2]); for (i = -9; i <= 9; i += 3) e.p(X + i, B0 + s + 1, '#aab2c6'); });
    // the barred window: sky, a line of low trees, a dusty road curving away
    for (j = 0; j < 8; j++) for (i = -4; i <= 4; i++) {
      var edge = j === 0 || j === 7 || Math.abs(i) === 4, bar = !edge && (i === -2 || i === 0 || i === 2), c = edge ? IR[2] : bar ? IR[1] : j > 4 ? '#c8a870' : j === 4 ? '#5a8a4a' : j === 3 ? '#7aa860' : '#9ad0f0';
      if (!edge && !bar && j === 5 && i === 1) c = '#e0c890';
      e.p(X + i, B0 + 26 + (7 - j), c);
    }
    // v30: the padlock is off and the gate stands ajar: a dark gap down one side, with a sliver of sunny road showing through
    for (j = 0; j < 36; j++) { e.p(X + 7, B0 + 2 + j, '#1c1828'); e.p(X + 8, B0 + 2 + j, j < 30 ? '#1c1828' : '#c8a870'); if (j < 4) e.p(X + 9, B0 + 2 + j, '#c8a870'); }
    e.r(X + 10, B0 + 15, 2, 2, IR[3]); e.p(X + 11, B0 + 14, IR[3]);                                                       // the open padlock, hanging on the hasp
    lantern(e, X + 15, B0 + 26, false); e.r(X + 13, B0 + 31, 4, 1, '#3a3350');
    var word = 'WEST ROAD', n = word.length, w = n * 4 + 5, x0 = X - Math.floor(w / 2), y0 = B0 + 50, h = 9;
    e.r(x0 - 1, y0 - 1, w + 2, h + 2, GOLDD); e.r(x0, y0, w, h, '#2e3347'); e.r(x0, y0, w, 1, '#20232f'); e.r(x0 - 1, y0 + h, w + 2, 1, GOLD);
    for (i = 0; i < n; i++) {
      var gl = FONT3[word.charAt(i)]; if (!gl) continue;
      var bx = x0 + 3 + (e.flip ? (n - 1 - i) : i) * 4;                      // mirrored face: last letter first
      for (j = 0; j < 5; j++) for (q = 0; q < 3; q++) if (gl[j].charAt(e.flip ? 2 - q : q) === '1') { e.p(bx + q, y0 + h - 2 - j, '#f4e6bf'); e.gp(bx + q, y0 + h - 2 - j, '#6a5a38'); }
    }
  }
  function barracksDoor(e, cx, rnd) {
    var p = e.pal, IR = ['#2a2d3a', '#3a3f50', '#4d5468', '#69718a'], RIV = '#aab2c6', RUST = '#8a5238', B0 = 4, i, j;
    cx = Math.round(cx) + 0.5;
    // stone surround: dressed voussoir arch, darker keystone
    archPix(cx, 34, 56, false, function (x, t) { e.p(x, B0 + t, p.sh); });
    archPix(cx, 32, 55, false, function (x, t, hw, dx) { e.p(x, B0 + t, (dx < 0) !== e.flip ? p.hi : p.l); });
    archPix(cx, 28, 50, false, function (x, t, hw, dx) { e.p(x, B0 + t, ((x + t) % 5 === 0) ? p.mo : p.d); });
    for (i = -1; i <= 1; i++) for (j = 0; j < 4; j++) e.p(Math.floor(cx) + i, B0 + 51 + j, j === 3 ? p.sh : p.mo);        // keystone
    // iron-bound door: dark vertical planks, riveted straps, a bar-grille window, a great lock plate
    archPix(cx, 24, 46, false, function (x, t, hw, dx) {
      var k = Math.floor(dx + 100), c = IR[(k % 4 === 0) ? 0 : (hash(k, 7) < 0.35 ? 2 : 1)];
      if (t < 2) c = IR[0];
      if (Math.abs(dx) < 0.6) c = IR[0];                                              // centre seam
      e.p(x, B0 + t, c);
    });
    [8, 21, 34].forEach(function (s, k) {                                              // horizontal straps with rivets
      if (k === 2 && false) return;
      e.r(Math.floor(cx) - 11, B0 + s, 23, 3, IR[0]); e.r(Math.floor(cx) - 11, B0 + s + 1, 23, 1, IR[3]);
      for (i = -10; i <= 10; i += 3) { e.p(Math.floor(cx) + i, B0 + s + 1, RIV); }
      
    });
    
    // barred grille window (upper door): dark gap, warm glint deep inside, 4 vertical bars
    for (j = 0; j < 10; j++) for (i = -5; i <= 5; i++) {
      var gx0 = Math.floor(cx) + i, gy0 = B0 + 25 + j, bar = (i % 2 !== 0), edge = (j === 0 || j === 9 || Math.abs(i) === 5);
      e.p(gx0, gy0, edge ? IR[3] : bar ? IR[2] : '#15121d');
      if (!edge && !bar) e.gp(gx0, gy0, (j > 2 && j < 7) ? '#ffcf86' : '#c98a4c');
    }
    // lock plate + ring handle
    e.r(Math.floor(cx) + 4, B0 + 13, 5, 6, IR[0]); e.r(Math.floor(cx) + 5, B0 + 14, 3, 4, IR[2]); e.p(Math.floor(cx) + 6, B0 + 16, IR[0]); e.p(Math.floor(cx) + 6, B0 + 15, IR[0]);
    e.p(Math.floor(cx) - 6, B0 + 13, RIV); e.p(Math.floor(cx) - 7, B0 + 12, RIV); e.p(Math.floor(cx) - 5, B0 + 12, RIV); e.p(Math.floor(cx) - 6, B0 + 11, RIV);
    for (i = 0; i < 5; i++) e.p(Math.floor(cx) - 7 + (i % 2), B0 + 9 - i, RUST);                                          // a rust streak
    // plaque above the arch: slate plate, gold edge, cream letters on a dark field
    var w = 41, x0 = Math.floor(cx) - 20, y0 = B0 + 60, h = 11;
    e.r(x0 - 1, y0 - 1, w + 2, h + 2, GOLDD); e.r(x0, y0, w, h, '#2e3347'); e.r(x0, y0 + h - 1, w, 1, '#434a63'); e.r(x0, y0, w, 1, '#20232f');
    e.r(x0 - 1, y0 + h, w + 2, 1, GOLD); e.p(x0 - 1, y0 + h - 1, GOLD);
    [x0 + 1, x0 + w - 2].forEach(function (bx) { e.p(bx, y0 + h - 2, RIV); e.p(bx, y0 + 1, RIV); });
    var word = 'BARRACKS', lx = x0 + 5;
    for (i = 0; i < word.length; i++) {
      var gl = FONT3[word.charAt(i)], gxx = lx + i * 4;
      for (j = 0; j < 5; j++) for (var q = 0; q < 3; q++) if (gl[j].charAt(q) === '1') { e.p(gxx + q, y0 + h - 3 - j, '#f4e6bf'); e.gp(gxx + q, y0 + h - 3 - j, '#6a5a38'); }
    }
    // crossed practice swords beneath the plaque corners and a chain to the plaque
    [x0 + 3, x0 + w - 4].forEach(function (cxx) { e.r(cxx, y0 - 5, 1, 4, IR[3]); });
    // flanking buttresses frame the door; arrow slits and a small crest fill the wall above
    buttress(e, Math.floor(cx) - 22, 0, 124, 7); buttress(e, Math.floor(cx) + 22, 0, 124, 7);
    pinnacle(e, Math.floor(cx) - 21.5, WALL_H + 4, 14); pinnacle(e, Math.floor(cx) + 22.5, WALL_H + 4, 14);
    [-12, 12].forEach(function (dx) {
      e.r(Math.floor(cx) + dx - 2, B0 + 84, 5, 16, p.sh); e.r(Math.floor(cx) + dx - 1, B0 + 85, 3, 14, p.mo);
      e.r(Math.floor(cx) + dx, B0 + 86, 1, 12, '#1c1828'); e.gp(Math.floor(cx) + dx, B0 + 90, '#ffcf86'); e.gp(Math.floor(cx) + dx, B0 + 91, '#ffcf86');
      e.r(Math.floor(cx) + dx - 1, B0 + 91, 3, 1, '#1c1828');
    });
    for (j = 0; j < 9; j++) for (i = -4; i <= 4; i++) if (Math.abs(i) <= (j < 5 ? 4 : 8 - j)) e.p(Math.floor(cx) + i, B0 + 90 - j + 12, (i === 0 || j === 3) ? GOLDH : Math.abs(i) === 4 || j === 0 ? GOLDD : PUR);
    // sword rack with practice blades (left) ...
    var rx = Math.floor(cx) - 42, ry = B0 + 8;
    e.r(rx - 1, ry, 14, 30, '#5a3d2a'); e.r(rx - 1, ry, 1, 30, WOODD); e.r(rx + 12, ry, 1, 30, WOODD);       // backing board
    e.r(rx - 1, ry, 14, 3, WOODD); e.r(rx, ry + 1, 12, 1, WOODH);
    e.r(rx - 1, ry + 27, 14, 3, WOODD); e.r(rx, ry + 28, 12, 1, WOODH);
    for (i = 0; i < 4; i++) {
      var sx = rx + 1 + i * 3;
      e.r(sx, ry + 4, 1, 15, i % 2 ? '#d4dae6' : '#aab3c6'); e.p(sx, ry + 3, '#7e879c');       // blade, point down
      e.r(sx - 1, ry + 19, 3, 1, GOLD); e.r(sx, ry + 20, 1, 4, i % 2 ? WOOD : PUR); e.p(sx, ry + 24, GOLDH);   // guard, grip, pommel
    }
    e.r(rx + 11, ry + 8, 1, 3, RUST);
    // ... and a lantern + round shield on the right
    var lx2 = Math.floor(cx) + 38; e.r(lx2 - 3, B0 + 46, 4, 1, IR[0]); e.r(lx2, B0 + 46, 1, 4, IR[0]); lantern(e, lx2 - 2, B0 + 38, false);
    for (j = -5; j <= 5; j++) for (i = -5; i <= 5; i++) { var rr = i * i + j * j; if (rr <= 26) e.p(lx2 - 1 + i, B0 + 18 + j, rr > 19 ? IR[0] : rr < 3 ? GOLDH : (i + j) % 4 === 0 ? PURH : (i < 0 ? PURH : PUR)); }
  }
  function frontispiece(e, cx, hw, rnd, grand) {
    var p = e.pal, H = WALL_H, x0 = Math.round(cx - hw), w = hw * 2, pk = grand ? 34 : 22, i;
    e.clear(x0, H - 1, w, EL_H - H + 1);
    stone(e, x0, 0, w, H + 6, { hi: p.hi, l: p.hi, m: p.l, d: p.m, mo: p.mo, sh: p.sh }, rnd, 6);
    e.r(x0, 0, w, 11, p.m); e.r(x0, 11, w, 2, p.hi); e.r(x0, 10, w, 1, p.sh);
    for (i = 0; i < pk + 8; i++) {                                                // gable
      var gw = Math.round(hw * (1 - i / (pk + 8)));
      if (gw < 1) break;
      e.r(Math.round(cx) - gw, H + 6 + i, gw * 2, 1, (i % 6 === 0) ? p.mo : p.l);
      e.r(Math.round(cx) - gw - 1, H + 6 + i, 3, 1, p.hi); e.r(Math.round(cx) + gw - 2, H + 6 + i, 3, 1, p.hi);
      e.p(Math.round(cx) - gw - 2, H + 6 + i, p.sh); e.p(Math.round(cx) + gw + 1, H + 6 + i, p.sh);
      if (i % 5 === 2) { e.p(Math.round(cx) - gw - 2, H + 7 + i, GOLD); e.p(Math.round(cx) + gw + 1, H + 7 + i, GOLD); }
    }
    e.r(x0 - 1, H + 2, w + 2, 4, p.hi); e.r(x0 - 1, H + 1, w + 2, 1, p.sh); e.r(x0 - 1, H + 6, w + 2, 1, p.sh);
    e.r(x0, 80, w, 4, p.l); e.r(x0, 84, w, 1, p.hi); e.r(x0, 79, w, 1, p.sh);
    [x0, x0 + w - 6].forEach(function (bx, k) { buttress(e, bx + 3, 0, H + 6, 7); pinnacle(e, bx + 3.5, H + 6, grand ? 26 : 18); });
    var top = H + 6 + pk + 6; e.r(Math.round(cx) - 1, top - 4, 3, 5, GOLD); e.r(Math.round(cx), top, 1, 8, GOLD); e.r(Math.round(cx) - 2, top + 3, 5, 1, GOLDH); e.p(Math.round(cx), top + 8, GOLDH);
  }

  // ------------------------------------------------------------------ owlery (v10): an open arched loft window high on the corner keep
  // Painted in screen space straight onto the castle canvas, following the keep's curved front (rx 34 AP, ry 17).
  // A deep round arch (straw, roost beam and a few amber eyes inside), a semicircular plank landing ledge on stone
  // corbels, a T-perch, a crook-post lantern (glows at night) and an OWLERY board over the arch. All original.
  var OWL_Z = 136, OWL_W = 17, OWL_H = 30;           // sill height above the keep base, opening width / height (AP)
  FONT3.O = ['010', '101', '101', '101', '010']; FONT3.W = ['101', '101', '101', '111', '101']; FONT3.L = ['100', '100', '100', '100', '111'];
  FONT3.E = ['111', '100', '110', '100', '111']; FONT3.Y = ['101', '101', '010', '010', '010'];
  function owlery(A, G, halos, cx, by, rx, pal) {
    var g = A.g, gg = G.g, ry = rx / 2, rnd = rng(404), c = cx + 0.5, x, y, t, i, j;
    function cv(dx) { var q = dx / rx; return ry * Math.sqrt(Math.max(0, 1 - q * q)); }
    function wy(px, z) { return by + Math.round(cv(px + 0.5 - c)) - z; }          // wall surface row at column px, height z
    function P1(px, py, col) { g.fillStyle = col; g.fillRect(px, py, 1, 1); }
    function PG(px, py, col) { gg.fillStyle = col; gg.fillRect(px, py, 1, 1); }
    function put(px, tt, col) { P1(px, wy(px, OWL_Z + tt), col); }
    function putG(px, tt, col) { PG(px, wy(px, OWL_Z + tt), col); }
    var W = OWL_W, H = OWL_H;
    // --- stone surround: outline, dressed voussoirs (lit from the left), deep dark reveal
    archPix(c, W + 14, H + 8, false, function (px, tt) { put(px, tt - 2, pal.out); });
    archPix(c, W + 12, H + 7, false, function (px, tt) { put(px, tt - 2, pal.sh); });
    archPix(c, W + 10, H + 6, false, function (px, tt, hw, dx) {
      var a = Math.atan2(tt - (H - W / 2), dx), seg = Math.floor((a + 4) * 4.2);
      put(px, tt - 2, (seg % 3 === 0) ? pal.mo : dx < -2 ? pal.hi : (seg % 2 ? pal.l : pal.m));
    });
    archPix(c, W + 4, H + 2, false, function (px, tt, hw, dx) { put(px, tt - 1, dx < 0 ? '#5a4258' : '#3a2a3e'); });
    for (i = -1; i <= 1; i++) for (j = 0; j < 4; j++) put(Math.floor(c) + i, H + 3 + j, j === 3 ? pal.sh : (i < 0 ? pal.hi : pal.l));   // keystone
    // --- the loft beyond: dusky back wall, roost beam, perch rail, straw, eyes in the dark
    var sp = H - W / 2;
    archPix(c, W, H, false, function (px, tt, hw, dx) {
      var col = tt > sp + 2 ? '#1c1424' : ((px + tt * 3) % 7 === 0 ? '#2e2236' : '#271c30'), gl = tt < 10 ? '#8a5424' : tt < 18 ? '#6a3e1c' : '#3e2412';
      if (Math.abs(dx) > hw - 1.2) col = '#120c18';                                                   // inner shadow at the reveal
      if (tt === 19 || tt === 20) { col = tt === 19 ? '#4a3222' : '#6b4a30'; gl = '#5a3818'; }          // roost beam across the loft
      if (tt === 9) { col = '#5e3c22'; gl = '#7a4c22'; }                                                  // perch rail
      if (tt === 10 && (px & 1)) col = '#3a2618';
      if (tt < 3) { var q = rnd(); col = q < 0.3 ? '#e0bf62' : q < 0.7 ? '#c9a24a' : '#9c7a32'; gl = '#a8782a'; }   // straw
      if (tt === 3 && rnd() < 0.45) col = '#c9a24a';
      put(px, tt, col); putG(px, tt, gl);
    });
    [[-5, 13], [-3, 13], [3, 23], [5, 23], [2, 11], [4, 11]].forEach(function (e, k) {                   // three pairs of amber eyes
      put(Math.floor(c) + e[0], e[1], k < 2 ? GOLDH : GOLD); putG(Math.floor(c) + e[0], e[1], '#ffe070');
    });
    for (i = -6; i <= 6; i += 3) put(Math.floor(c) + i, 8, (i & 1) ? '#8a6a3a' : '#6e5230');           // a roosting shape on the rail
    put(Math.floor(c) - 1, 22, '#f2dcb4'); put(Math.floor(c) + 1, 22, '#f2dcb4');                       // a pale face up on the beam
    // straw spilling over the sill
    for (i = -9; i <= 9; i++) { if (rnd() < 0.55) put(Math.floor(c) + i, -1, rnd() < 0.5 ? '#e0bf62' : '#b89038'); }
    // --- landing ledge: a semicircular plank deck at the sill, on two stone corbels
    var RO = rx + 14, ROy = RO / 2, top = by - OWL_Z, half = 15;
    function outerY(px) { var q = (px + 0.5 - c) / RO; return top + Math.round(ROy * Math.sqrt(Math.max(0, 1 - q * q))); }
    for (x = Math.floor(c) - half; x <= Math.floor(c) + half; x++) {
      var w0 = wy(x, OWL_Z), w1 = outerY(x), board = Math.floor((x - Math.floor(c) + 100) / 4);
      for (y = w0; y <= w1; y++) {
        var col = (x - Math.floor(c) + 100) % 4 === 0 ? WOODD : (hash(board, 3) < 0.5 ? WOODH : WOOD);
        if (y === w0) col = WOODX;                                                                        // shadow line under the wall
        else if (y === w0 + 1) col = WOODD;
        if (y === w1) col = '#c4895a';                                                                      // sunlit front edge
        P1(x, y, col);
      }
      for (y = 1; y <= 3; y++) P1(x, w1 + y, y === 3 ? WOODX : (y === 1 ? WOOD : WOODD));                    // front lip
    }
    for (y = 0; y <= 3; y++) { P1(Math.floor(c) - half, outerY(Math.floor(c) - half) + y, WOODX); P1(Math.floor(c) + half, outerY(Math.floor(c) + half) + y, WOODX); }
    [-11, 10].forEach(function (ox) {                                                                     // stone corbels under the deck
      var x0 = Math.floor(c) + ox, ly = outerY(x0) + 4;
      for (j = 0; j < 9; j++) { var ww = Math.max(1, 4 - (j >> 1)); for (i = 0; i < ww; i++) P1(x0 + i, ly + j, i === 0 ? pal.hi : i === ww - 1 ? pal.sh : pal.l); }
      P1(x0, ly, pal.sh); P1(x0 + 1, ly, pal.sh); P1(x0 + 2, ly, pal.sh); P1(x0 + 3, ly, pal.sh);
    });
    // a feather and a few straw wisps on the deck
    P1(Math.floor(c) - 7, outerY(Math.floor(c) - 7) - 3, '#fdfaf2'); P1(Math.floor(c) - 6, outerY(Math.floor(c) - 6) - 3, '#d8d0c4'); P1(Math.floor(c) - 5, outerY(Math.floor(c) - 5) - 4, '#fdfaf2');
    for (i = 0; i < 9; i++) { var sx = Math.floor(c) - 12 + ((rnd() * 24) | 0); P1(sx, outerY(sx) - 1 - ((rnd() * 4) | 0), rnd() < 0.5 ? '#e0bf62' : '#c9a24a'); }
    // --- T-perch on the right of the deck
    var px0 = Math.floor(c) + 11, pb = outerY(px0) - 1, ph = 14;
    for (y = 0; y < ph; y++) { P1(px0, pb - y, WOODH); P1(px0 + 1, pb - y, WOODD); }
    for (i = -4; i <= 5; i++) { P1(px0 + i, pb - ph, WOODH); P1(px0 + i, pb - ph + 1, WOODD); }
    P1(px0 - 5, pb - ph + 1, WOODX); P1(px0 + 6, pb - ph + 1, WOODX); P1(px0 - 1, pb, WOODX); P1(px0 + 2, pb, WOODX);
    // --- shepherd's-crook lantern post on the left of the deck; the lantern hangs in front of the dark arch
    var IRN = '#3a3350', lpx = Math.floor(c) - 13, lpb = outerY(lpx) - 1, lph = 19;
    for (y = 0; y < lph; y++) { P1(lpx, lpb - y, IRN); }
    for (i = 1; i <= 4; i++) P1(lpx + i, lpb - lph - (i < 3 ? 1 : 0), IRN);                              // crook arm over the deck
    P1(lpx + 5, lpb - lph + 1, IRN); P1(lpx + 5, lpb - lph + 2, IRN);                                    // hook
    var lxx = lpx + 3, lyy = lpb - lph + 3;
    for (i = 0; i < 5; i++) P1(lxx + i, lyy, IRN);                                                       // cap
    P1(lxx + 1, lyy - 1, IRN); P1(lxx + 2, lyy - 1, IRN); P1(lxx + 3, lyy - 1, IRN);
    for (j = 0; j < 6; j++) for (i = 0; i < 5; i++) {
      var edge = i === 0 || i === 4 || j === 5;
      P1(lxx + i, lyy + 1 + j, edge ? '#4a4266' : (j === 2 && i === 2 ? '#fff8dc' : '#ffe6a0'));
      if (!edge) PG(lxx + i, lyy + 1 + j, '#fff0b0');
    }
    P1(lxx + 1, lyy + 7, IRN); P1(lxx + 3, lyy + 7, IRN); P1(lxx + 2, lyy + 8, IRN);
    halos.push([lxx + 2.5, lyy + 3, 26]);
    halos.push([c, by - OWL_Z - 8 + ry, 22]);                                                            // warm loft light at night
    // --- OWLERY board fixed to the wall above the arch (variable-width pixel letters)
    var GLY = { O: ['0110', '1001', '1001', '1001', '0110'], W: ['10001', '10001', '10101', '10101', '01010'], L: FONT3.L, E: FONT3.E, R: FONT3.R, Y: FONT3.Y };
    var word = 'OWLERY', wpx = 0; for (i = 0; i < word.length; i++) wpx += GLY[word.charAt(i)][0].length + 1;
    var bw = wpx + 5, bh = 9, bz = OWL_Z + H + 4;
    var bx = Math.floor(c) - (bw >> 1);
    for (i = 0; i < bw; i++) for (j = 0; j < bh; j++) {
      var e2 = i === 0 || i === bw - 1 || j === 0 || j === bh - 1, bxx = bx + i, byy2 = wy(bxx, bz) - j;
      P1(bxx, byy2 + 1, e2 ? WOODX : (j === bh - 2 ? WOODH : (j === 1 ? WOODD : WOOD)));
    }
    for (i = 0; i < bw; i++) P1(bx + i, wy(bx + i, bz) + 2, pal.sh);                                     // shadow under the board
    var lxp = bx + 3;
    for (i = 0; i < word.length; i++) {
      var gl3 = GLY[word.charAt(i)], gw = gl3[0].length;
      for (j = 0; j < 5; j++) for (var q3 = 0; q3 < gw; q3++) if (gl3[j].charAt(q3) === '1') { var yy3 = wy(lxp + q3, bz) - 6 + j; P1(lxp + q3, yy3, '#f4e6bf'); PG(lxp + q3, yy3, '#6a5a38'); }
      lxp += gw + 1;
    }
    [bx + 1, bx + bw - 2].forEach(function (nx) { P1(nx, wy(nx, bz) - 6, GOLDH); P1(nx, wy(nx, bz) - 2, GOLD); });   // brass nails
    return { cx: c, sill: by - OWL_Z, top: by - OWL_Z - H };
  }

  // ------------------------------------------------------------------ castle
  var FACE = -0.25;
  function paintCastle() {
    var W = 1184, H = 616, OX = 516, OY = 280, A = mk(W, H), G = mk(W, H), halos = [], g = A.g;
    function P(gx, gy, z) { return [Math.round(OX + (gx - gy) * 16), Math.round(OY + (gx + gy) * 8 - (z || 0))]; }
    var rnd = rng(11), c0 = P(FACE, FACE, 0);
    var lenA = Math.round((39.5 - FACE) * 16), lenB = Math.round((29.5 - FACE) * 16);
    function exA(gx) { return (gx - FACE) * 16; }
    var doorA = exA(20), doorB = exA(14), BARR_X = exA(BARRACKS_GX), GATE_X = exA(SIDEGATE_GX), tA = [9.5, 30.5], tB = [6.5, 22.5];

    // --- faces
    var fa = wingFace(lenA, LIT, false, { start: 38, end: lenA - 26, obs: tA.map(function (t) { return [exA(t), 26]; }).concat([[doorA, 46], [BARR_X, 28], [GATE_X, 22]]) }, 3);
    frontispiece(fa, doorA, 44, rng(5), true);
    barracksDoor(fa, BARR_X, rng(33));
    sideGate(fa, GATE_X);
    door(fa, doorA + 0.5, 6, 39, 70, 2);
    rose(fa, doorA + 0.5, 110, 11, 1);
    elWin(fa, doorA + 0.5, WALL_H + 12, 7, 14, 9);
    banner(fa, doorA - 33.5, 76, 11, 46); banner(fa, doorA + 34.5, 76, 11, 46);
    lantern(fa, doorA - 36, 14, true); lantern(fa, doorA + 32, 14, true);
    garland(fa, Math.round(doorA) - 26, Math.round(doorA) + 27, 99, 9, rng(8));
    ivy(fa, doorA + 30, 0, 12, 118, rng(9), 1.3, 0.22); ivy(fa, doorA - 43, 0, 9, 96, rng(10), 1.2, 0.22);
    ivy(fa, doorA - 40, 84, 80, 14, rng(13), 0.5, 0.3);

    var fb = wingFace(lenB, SHD, true, { start: 38, end: lenB - 26, obs: tB.map(function (t) { return [exA(t), 26]; }).concat([[doorB, 30], [exA(WESTGATE_GY), 22]]) }, 21);
    westGate(fb, exA(WESTGATE_GY));                                                     // v29
    frontispiece(fb, doorB, 28, rng(6), false);
    door(fb, doorB + 0.5, 6, 25, 50, 5);
    rose(fb, doorB + 0.5, 100, 9, 4);
    banner(fb, doorB - 20.5, 84, 9, 30); banner(fb, doorB + 21.5, 84, 9, 30);
    lantern(fb, doorB - 23, 30, false); lantern(fb, doorB + 21, 30, false);
    ivy(fb, doorB - 30, 0, 14, 100, rng(12), 1.2, 0.2); ivy(fb, doorB + 18, 0, 10, 70, rng(14), 1.1, 0.2);

    // --- roofs (behind the parapets), end gables
    var RR = 58, sl = 24 / RR;
    var ra = roofEl(lenA + 40, RR, SLATE, 0, 31), rb = roofEl(lenB + 40, RR, SLATE, 1, 32);
    function endGable(pal, ox, oy, dx, seed) {
      var ge = El(48, WALL_H + 50, pal, dx < 0), r2 = rng(seed), x, y;
      stone(ge, 0, 0, 48, WALL_H + 46, pal, r2, 6);
      for (x = 0; x < 48; x++) { var lim = WALL_H + 2 + 44 * (1 - Math.abs(x - 23.5) / 24); ge.clear(x, Math.ceil(lim), 1, 60); ge.p(x, Math.floor(lim), SLATE[3]); ge.p(x, Math.floor(lim) - 1, SLATE[1]); ge.p(x, Math.floor(lim) - 2, SLATE[2]); }
      ge.r(0, 0, 48, 11, pal.d); ge.r(0, 11, 48, 2, pal.hi); ge.r(0, 80, 48, 4, pal.l); ge.r(0, 84, 48, 1, pal.hi);
      elWin(ge, 23.5, 30, 13, 40, seed); elWin(ge, 23.5, 96, 9, 26, seed + 1); rose(ge, 23.5, WALL_H + 14, 6, seed);
      ivy(ge, 2, 0, 40, 60, r2, 0.5);
      blitEl(A, G, halos, ge, ox, oy, dx, -1, 0);
    }
    var eA = P(39.5, FACE, 0), eB = P(FACE, 29.5, 0);
    endGable(SHD, eA[0], eA[1] - 1, 1, 41);
    endGable(LIT, eB[0] - 1, eB[1] - 1, -1, 42);
    blit(A, ra.a, c0[0] - 20, c0[1] - 1 - WALL_H + 2 - 10, 1, 1, sl, c0[0]);
    blit(A, rb.a, c0[0] - 1 + 20, c0[1] - 1 - WALL_H + 2 - 10, -1, 1, -sl, null, c0[0] - 1);
    // dormers on the lit roof
    [4.5, 14.5, 25.5, 35].forEach(function (gx, i) {
      var de = El(15, 24, LIT); stone(de, 1, 0, 13, 12, LIT, rng(50 + i), 6);
      for (var k = 0; k < 9; k++) { de.r(7 - (8 - k), 11 + k, (8 - k) * 2 + 1, 1, SLATE[k % 3 === 0 ? 3 : 1]); }
      de.r(0, 11, 15, 1, SLATE[4]);
      drawWin(function (x, t, c) { de.p(x, 1 + t, c); }, function (x, t, c) { de.gp(x, 1 + t, c); }, 7.5, 5, 9, LIT, i, false, true);
      de.halos.push([7.5, 6, 12]);
      blitEl(A, G, halos, de, c0[0] + Math.round(exA(gx)) + 10, c0[1] + (Math.round(exA(gx)) >> 1) - WALL_H - 26, 1, 1, 0);
    });
    [5, 12, 18.5, 26].forEach(function (gy, i) {
      var de = El(15, 24, SHD, true); stone(de, 1, 0, 13, 12, SHD, rng(60 + i), 6);
      for (var k = 0; k < 9; k++) { de.r(7 - (8 - k), 11 + k, (8 - k) * 2 + 1, 1, SLATE[k % 3 === 0 ? 4 : 2]); }
      de.r(0, 11, 15, 1, SLATE[4]);
      drawWin(function (x, t, c) { de.p(x, 1 + t, c); }, function (x, t, c) { de.gp(x, 1 + t, c); }, 7.5, 5, 9, SHD, i, true, true);
      de.halos.push([7.5, 6, 12]);
      blitEl(A, G, halos, de, c0[0] - 1 - Math.round(exA(gy)) - 10, c0[1] + (Math.round(exA(gy)) >> 1) - WALL_H - 26, -1, 1, 0);
    });
    blitEl(A, G, halos, fb, c0[0] - 1, c0[1] - 1, -1, 1, 0);
    blitEl(A, G, halos, fa, c0[0], c0[1] - 1, 1, 1, 0);

    // --- kerb, steps, planters in the row-0 strip
    var KE = { t: '#e9d7b4', l: '#d9c29a', r: '#bfa281', e: '#f7ead0' };
    isoBox(g, P, 0.6, FACE, 39.5, FACE + 0.22, 0, 3, KE);
    isoBox(g, P, FACE, 0.6, FACE + 0.22, 29.5, 0, 3, { t: '#dcc8a4', l: '#d9c29a', r: '#b79a7c', e: '#eadbbd' });
    function steps(ax, c, hw, n) {              // ax 0: door on wing A (along gx); 1: wing B
      for (var k = 0; k < n; k++) {
        var out = FACE + 0.74 - k * 0.19, w = hw + (n - 1 - k) * 0.22, z = (k + 1) * 2, col = { t: k % 2 ? '#f3e4c4' : '#ead8b6', l: '#d6bf99', r: '#b89b7c', e: '#fff6e0' };
        if (ax === 0) isoBox(g, P, c - w, FACE, c + w, out, 0, z, col); else isoBox(g, P, FACE, c - w, out, c + w, 0, z, col);
      }
      // purple runner with gold edge on the top tread
      var o2 = FACE + 0.74 - (n - 1) * 0.19, zz = n * 2;
      if (ax === 0) { poly(g, [P(c - 0.5, FACE, zz), P(c + 0.5, FACE, zz), P(c + 0.5, o2, zz), P(c - 0.5, o2, zz)], PUR); poly(g, [P(c - 0.5, FACE, zz), P(c - 0.38, FACE, zz), P(c - 0.38, o2, zz), P(c - 0.5, o2, zz)], GOLD); poly(g, [P(c + 0.38, FACE, zz), P(c + 0.5, FACE, zz), P(c + 0.5, o2, zz), P(c + 0.38, o2, zz)], GOLD); }
      else { poly(g, [P(FACE, c - 0.5, zz), P(o2, c - 0.5, zz), P(o2, c + 0.5, zz), P(FACE, c + 0.5, zz)], PURD); poly(g, [P(FACE, c - 0.5, zz), P(o2, c - 0.5, zz), P(o2, c - 0.38, zz), P(FACE, c - 0.38, zz)], GOLDD); poly(g, [P(FACE, c + 0.38, zz), P(o2, c + 0.38, zz), P(o2, c + 0.5, zz), P(FACE, c + 0.5, zz)], GOLDD); }
    }
    steps(0, 20, 1.45, 3); steps(1, 14, 1.0, 3);
    [0, 1].forEach(function (k) {         // two worn stone treads up to the barracks door (decorative; the door does not open)
      var w = 0.95 + (1 - k) * 0.2, out = FACE + 0.62 - k * 0.2;
      isoBox(g, P, BARRACKS_GX - w, FACE, BARRACKS_GX + w, out, 0, (k + 1) * 2, { t: k ? '#e4d2ae' : '#d9c6a2', l: '#cfb892', r: '#ae9274', e: '#f3e6c8' });
    });
    isoBox(g, P, SIDEGATE_GX - 0.8, FACE, SIDEGATE_GX + 0.8, FACE + 0.5, 0, 2, { t: '#ddc9a5', l: '#cfb892', r: '#ae9274', e: '#f3e6c8' });
    isoBox(g, P, FACE, WESTGATE_GY - 0.8, FACE + 0.5, WESTGATE_GY + 0.8, 0, 2, { t: '#ddc9a5', l: '#cfb892', r: '#ae9274', e: '#f3e6c8' });   // v29: the West Gate's step   // v24: a worn step at the side gate
    var pr = rng(77);
    function planters(ax, from, to, skip) {
      for (var a = from; a + 2.2 <= to; a += 3.1) {
        var b = a + 2.3, bad = skip.some(function (s) { return b > s[0] && a < s[1]; });
        if (bad) continue;
        if (ax === 0) planter(g, P, a, FACE + 0.06, b, FACE + 0.5, LIT, pr); else planter(g, P, FACE + 0.06, a, FACE + 0.5, b, SHD, pr);
      }
    }
    planters(0, 2.4, 38, [[7.8, 11.2], [14.6, 17.3], [17.6, 22.4], [24.6, 28.2], [28.8, 32.2]]);
    planters(1, 2.4, 28, [[4.8, 8.2], [12.4, 15.6], [18.1, 19.9], [20.8, 24.2]]);   // v29: a gap for the West Gate

    // --- towers (back to front), corner keep last
    var FL = [{ y: 30, w: 11, h: 34, box: true }, { y: 84, w: 11, h: 30 }, { y: 134, w: 9, h: 20 }];
    function bay(gx, gy, seed, o) {
      var p = P(gx, gy, 0), d = { seed: seed, cone: 52, floors: FL, rings: [70, 122], ivy: 9, flag: true, banner: null };
      for (var k in (o || {})) d[k] = o[k];
      tower(A, G, halos, p[0], p[1], d.rx || 23, d.h || 166, d);
    }
    tB.forEach(function (t, i) { bay(-0.45, t, 70 + i, { pal: SHD, banner: { t: -0.3, y: 76, h: 30 } }); });
    bay(-0.5, 28.95, 73, { pal: SHD, h: 150, rings: [70, 118], floors: FL.slice(0, 2), cone: 48 });
    tA.forEach(function (t, i) { bay(t, -0.45, 80 + i, { banner: { t: -0.3, y: 76, h: 30 } }); });
    bay(38.95, -0.5, 83, { h: 150, rings: [70, 118], floors: FL.slice(0, 2), cone: 48 });
    var kp = P(-0.56, -0.56, 0);
    tower(A, G, halos, kp[0], kp[1], 34, 196, {
      seed: 90, cone: 76, coneR: 0.9, shingles: 13, flag: true, ivy: 18, ivyH: 1.1, rings: [74, 132, 172],
      ribs: [-0.93, -0.5, -0.17, 0.17, 0.5, 0.93],
      floors: [{ y: 30, w: 13, h: 38, box: true }, { y: 88, w: 13, h: 36, box: true }, { y: 142, w: 11, h: 24, skipMid: true }], banner: null
    });
    owlery(A, G, halos, kp[0], kp[1], 34, LIT);
    // garland looped round the keep + big banners between its windows
    drawHalos(G, halos);
    return { key: 'gwb-castle', A: A, G: G, wx: -OX * 2, wy: -OY * 2, depth: 4 };
  }

  // ------------------------------------------------------------------ houses
  function timber(e, x, y, w, h) { e.r(x, y, w, h, WOOD); if (w > h) { e.r(x, y + h - 1, w, 1, WOODH); e.r(x, y, w, 1, WOODD); } else { e.r(e.flip ? x + w - 1 : x, y, 1, h, WOODH); e.r(e.flip ? x : x + w - 1, y, 1, h, WOODD); } }
  function plaster(e, x, y, w, h, pal, rnd) {
    e.r(x, y, w, h, pal[1]);
    for (var i = 0; i < w * h / 7; i++) e.p(x + (rnd() * w | 0), y + (rnd() * h | 0), pal[rnd() < 0.5 ? 0 : 2]);
    for (i = 0; i < w * h / 60; i++) { var px = x + (rnd() * (w - 3) | 0), py = y + (rnd() * h | 0); e.r(px, py, 3, 1, pal[2]); }
  }
  function brace(e, x0, y0, x1, y1) { var n = Math.abs(y1 - y0); for (var i = 0; i <= n; i++) { var x = Math.round(x0 + (x1 - x0) * i / n), y = y0 + (y1 > y0 ? i : -i); e.p(x, y, WOOD); e.p(x + 1, y, WOODD); } }
  function houseWin(e, x, y, w, h, o) {
    o = o || {};
    e.r(x - 1, y - 1, w + 2, h + 2, WOODD); e.r(x, y, w, h, o.lit ? '#ffd98a' : '#8fc0e6');
    for (var i = 0; i < w; i++) for (var j = 0; j < h; j++) {
      var c = o.lit ? (((i + j) % 5 === 0) ? '#fff2c0' : (j < h / 3 ? '#ffc86a' : '#ffdf96')) : ((i - j + 20) % 6 < 2 ? '#c6e4f8' : (j < 2 ? '#6fa3d2' : '#8fc0e6'));
      e.p(x + i, y + j, c); e.gp(x + i, y + j, o.lit ? '#fff0b8' : '#ffd98a');
    }
    var mx = x + (w >> 1); e.r(mx, y, 1, h, WOODD); e.r(x, y + (h >> 1), w, 1, WOODD);
    if (w > 12) { e.r(x + (w >> 2), y, 1, h, WOODD); e.r(x + w - (w >> 2) - 1, y, 1, h, WOODD); }
    for (i = 0; i < w; i++) { e.gp(mx, y, '#000'); }
    e.b.g.clearRect(mx, e.h - y - h, 1, h); e.b.g.clearRect(x, e.h - 1 - (y + (h >> 1)), w, 1);
    e.r(x - 2, y - 3, w + 4, 2, WOODH); e.r(x - 2, y - 3, w + 4, 1, WOODD);
    if (o.shut) { [x - 5, x + w + 1].forEach(function (sx) { e.r(sx, y - 1, 4, h + 2, o.shut[0]); e.r(sx, y - 1, 1, h + 2, o.shut[1]); for (var j = y + 1; j < y + h; j += 2) e.r(sx + 1, j, 2, 1, o.shut[1]); }); }
    if (o.box) { e.r(x - 2, y - 6, w + 4, 3, WOOD); e.r(x - 2, y - 6, w + 4, 1, WOODD); flowerRow(e, x - 2, x + w + 1, y - 3, o.box, 3); }
    e.halos.push([x + w / 2, y + h / 2, Math.max(w, h) * (o.lit ? 2.2 : 1.6)]);
  }
  function chimney(g, P, gx, gy, z, hgt, pal) {
    isoBox(g, P, gx - 0.22, gy - 0.22, gx + 0.22, gy + 0.22, z, z + hgt, { t: '#3b302c', l: pal.l, r: pal.d, e: pal.hi });
    var a = P(gx - 0.22, gy + 0.22, z + hgt), b = P(gx + 0.22, gy + 0.22, z + hgt), c = P(gx + 0.22, gy - 0.22, z + hgt), i;
    for (i = 3; i < hgt; i += 4) { line(g, a[0], a[1] + i, b[0], b[1] + i, pal.mo); line(g, b[0], b[1] + i, c[0], c[1] + i, pal.sh); }
    isoBox(g, P, gx - 0.3, gy - 0.3, gx + 0.3, gy + 0.3, z + hgt - 1, z + hgt + 3, { t: '#4a3d38', l: pal.hi, r: pal.m, e: '#ffffff' });
    return P(gx, gy, z + hgt + 4);
  }
  /* generic gabled house.  s: {fx0,fx1,fy0,fy1 footprint; bx0 body start (gx); wallH; rh; ridge:'x'|'y'; roof pal; paintL(e), paintR(e), extra(ctx)} */
  function paintHouse(s) {
    var bx0 = s.bx0 != null ? s.bx0 : s.fx0, WLf = (s.fx1 - s.fx0 + 1) * 16, WL = (s.fx1 - bx0 + 1) * 16, WR = (s.fy1 - s.fy0 + 1) * 16;
    var pad = 14, top = s.wallH + s.rh + Math.max(WLf, WR) / 2 + 34, W = WLf + WR + pad * 2, H = top + pad + 8;
    var A = mk(W, H), G = mk(W, H), halos = [], g = A.g, Fx = pad + WLf, Fy = H - pad;
    function P(gx, gy, z) { return [Math.round(Fx + ((gx - s.fx1 - 0.5) - (gy - s.fy1 - 0.5)) * 16), Math.round(Fy + ((gx - s.fx1 - 0.5) + (gy - s.fy1 - 0.5)) * 8 - (z || 0))]; }
    var ctx = { A: A, G: G, g: g, P: P, halos: halos, Fx: Fx, Fy: Fy, WL: WL, WR: WR, s: s };
    // soft ground shadow
    g.fillStyle = 'rgba(40,30,50,0.22)'; poly(g, [P(bx0 - 0.5, s.fy1 + 0.5), P(s.fx1 + 0.5, s.fy1 + 0.5), P(s.fx1 + 0.9, s.fy1 + 0.1), P(s.fx1 + 0.9, s.fy0 - 0.3), P(s.fx1 + 0.5, s.fy0 - 0.5), P(bx0, s.fy0)], 'rgba(40,30,50,0.22)');
    if (s.before) s.before(ctx);
    var gl = s.ridge === 'y', eh = s.wallH + s.rh + 4;
    var eL = El(WL, eh, s.palL, false), eR = El(WR, eh, s.palR, false);
    s.paintL(eL); s.paintR(eR);
    function cut(e, w) { for (var x = 0; x < w; x++) { var lim = s.wallH + s.rh * (1 - Math.abs(x + 0.5 - w / 2) / (w / 2)); e.clear(x, Math.ceil(lim), 1, eh); for (var k = 0; k < 3; k++) e.p(x, Math.ceil(lim) - 1 - k, s.roof[k === 0 ? 4 : k === 1 ? 1 : 3]); } }
    if (gl) { cut(eL, WL); eR.clear(0, s.wallH, WR, eh); } else { cut(eR, WR); eL.clear(0, s.wallH, WL, eh); }
    blitEl(A, G, halos, eL, Fx - WL, Fy - WL / 2 - 1, 1, 1, 0);
    blitEl(A, G, halos, eR, Fx, Fy - 1, 1, -1, 0);
    // roof slope
    var ov = 4, drop = 5, back = (gl ? WL : WR) / 2, rows = s.rh + back / 2 + drop, slp = back / (s.rh + back / 2), re;
    if (!gl) { re = roofEl(WL + ov * 2, rows, s.roof, 0, s.seed); blit(A, re.a, Fx - WL - ov - Math.round(drop * slp), Fy - WL / 2 - ov / 2 - 1 - s.wallH + drop, 1, 1, slp); }
    else { re = roofEl(WR + ov * 2, rows, s.roof, 1, s.seed); blit(A, re.a, Fx - ov + Math.round(drop * slp), Fy + ov / 2 - 1 - s.wallH + drop, 1, -1, -slp); }
    ctx.roofPt = function (along, up) {  // point on the visible slope: along = AP from the slope's low-left start, up = 0..1 eave->ridge
      var hh = Math.round(up * (rows - 1));
      return gl ? [Fx - ov + Math.round(drop * slp) + along - Math.round(hh * slp), Fy + ov / 2 - 1 - s.wallH + drop - (along >> 1) - hh]
                : [Fx - WL - ov - Math.round(drop * slp) + along + Math.round(hh * slp), Fy - WL / 2 - ov / 2 - 1 - s.wallH + drop + (along >> 1) - hh];
    };
    ctx.faceL = function (ex, h) { return [Fx - WL + ex, Fy - WL / 2 - 1 + (ex >> 1) - h]; };
    ctx.faceR = function (ex, h) { return [Fx + ex, Fy - 1 - (ex >> 1) - h]; };
    if (s.after) s.after(ctx);
    drawHalos(G, halos);
    // depth strips: every 16 AP column belongs to one footprint front cell
    var strips = [], x;
    for (x = 0; x < W; x += 16) {
      var x0 = x, x1 = Math.min(W, x + 16), mid = (x0 + x1) / 2, d;
      if (mid < Fx) { var gx = Math.max(s.fx0, Math.min(s.fx1, s.fx1 - Math.floor((Fx - 1 - mid) / 16))); d = DEPTH(gx, s.fy1) + 5; }
      else { var gy = Math.max(s.fy0, Math.min(s.fy1, s.fy1 - Math.floor((mid - Fx) / 16))); d = DEPTH(s.fx1, gy) + 5; }
      strips.push({ x: x0, w: x1 - x0, depth: d });
    }
    var f = ISO(s.fx1 + 0.5, s.fy1 + 0.5), out = { key: s.key, A: A, G: G, wx: f.x - Fx * 2, wy: f.y - Fy * 2, depth: DEPTH(s.fx1, s.fy1), strips: strips };
    if (ctx.smoke) out.smoke = { x: out.wx + ctx.smoke[0] * 2, y: out.wy + ctx.smoke[1] * 2 };
    return out;
  }
  var PLA = ['#fff5dc', '#f3e4c2', '#e2cfa8'], PLAS = ['#e6d3b0', '#d6c09c', '#c0a886'];

  function paintShop() {
    var rnd = rng(301);
    return paintHouse({
      key: 'gwb-shop', fx0: 3, fx1: 7, fy0: 3, fy1: 5, wallH: 58, rh: 40, ridge: 'x', roof: REDT, seed: 5, palL: LIT, palR: SHD,
      paintL: function (e) {                                    // +gy face, 80 AP, lit, shop front
        var w = e.w; plaster(e, 0, 9, w, 49, PLA, rnd); stone(e, 0, 0, w, 10, GREY, rnd, 5);
        e.r(0, 10, w, 1, GREY.hi);
        timber(e, 0, 30, w, 3); timber(e, 0, 55, w, 3); timber(e, 0, 11, w, 2);
        [0, 25, 62, w - 3].forEach(function (x) { timber(e, x, 11, 3, 46); });
        [43].forEach(function (x) { timber(e, x, 33, 3, 22); });
        brace(e, 4, 33, 12, 54); brace(e, 60, 33, 52, 54); brace(e, 66, 33, 74, 54); brace(e, 66, 13, 75, 29);
        // door
        archPix(13.5, 15, 22, false, function (x, t) { e.p(x, 10 + t, WOODX); });
        archPix(13.5, 13, 21, false, function (x, t, hw, dx) { var c = (x % 3 === 0) ? WOODD : (hash(x, 3) < 0.5 ? '#a0603a' : '#b3703f'); if (t > 12 && t < 18 && Math.abs(dx) < 3) c = Math.abs(dx) < 2 && t > 13 && t < 17 ? '#ffd98a' : WOODX; if (t === 8 && dx > 2 && dx < 5) c = GOLDH; e.p(x, 10 + t, c); if (c === '#ffd98a') e.gp(x, 10 + t, '#fff0b8'); });
        e.r(5, 6, 18, 2, GREY.hi); e.r(5, 5, 18, 1, GREY.sh); e.r(4, 2, 20, 3, GREY.l); e.r(4, 1, 20, 1, GREY.sh);
        // display window with bottles
        houseWin(e, 30, 14, 29, 14, { lit: true });
        var bc = ['#b46ae0', '#5fd0a0', '#f07a9a', '#6fa0f0', '#f5c040'];
        for (var i = 0; i < 6; i++) { var bx = 32 + i * 4 + (i > 2 ? 3 : 0), c = bc[i % 5]; e.r(bx, 15, 3, 3, c); e.p(bx + 1, 18, c); e.p(bx + 1, 19, '#8a6a4a'); e.p(bx, 17, '#ffffff'); }
        e.r(29, 11, 31, 2, WOODH); e.r(29, 11, 31, 1, WOODD);
        // upper windows
        houseWin(e, 9, 38, 9, 12, { shut: ['#4f8f7a', '#356a5c'], box: rnd }); houseWin(e, 31, 38, 9, 12, { shut: ['#4f8f7a', '#356a5c'], box: rnd, lit: true }); houseWin(e, 50, 38, 9, 12, { shut: ['#4f8f7a', '#356a5c'], box: rnd });
        lantern(e, 26, 22, false);
        ivy(e, 70, 0, 9, 50, rnd, 1);
      },
      paintR: function (e) {                                    // +gx face, 48 AP, shaded, gable end
        var w = e.w; e.flip = true; plaster(e, 0, 9, w, 95, PLAS, rnd); stone(e, 0, 0, w, 10, GREYS, rnd, 5);
        timber(e, 0, 30, w, 3); timber(e, 0, 55, w, 3); timber(e, 0, 11, w, 2); timber(e, 0, 11, 3, 46); timber(e, w - 3, 11, 3, 46); timber(e, 22, 11, 3, 80);
        brace(e, 4, 33, 12, 54); brace(e, 43, 33, 35, 54);
        timber(e, 8, 74, 32, 2); brace(e, 12, 58, 20, 73); brace(e, 36, 58, 28, 73);
        houseWin(e, 7, 15, 11, 12, { box: rnd }); houseWin(e, 30, 15, 11, 12, { lit: true, box: rnd });
        houseWin(e, 8, 37, 9, 12, { shut: ['#3f7868', '#2c5a4e'] }); houseWin(e, 31, 37, 9, 12, { shut: ['#3f7868', '#2c5a4e'], lit: true });
        houseWin(e, 20, 62, 7, 8, { lit: true });
        ivy(e, 0, 0, 12, 46, rnd, 1);
      },
      after: function (c) {
        var g = c.g, i, k;
        // chimney
        var ch = chimney(g, c.P, 4.2, 3.6, 58 + 40 - 10, 18, GREY); c.smoke = ch;
        // dormer on the roof slope
        var dp = c.roofPt(44, 0.42), de = El(15, 20, LIT); plaster(de, 1, 0, 13, 12, PLA, rnd); timber(de, 0, 0, 1, 12); timber(de, 14, 0, 1, 12);
        for (k = 0; k < 9; k++) de.r(7 - (8 - k), 11 + k, (8 - k) * 2 + 1, 1, REDT[k % 3 === 0 ? 3 : 1]); de.r(0, 11, 15, 1, REDT[4]);
        houseWin(de, 5, 3, 5, 6, { lit: true }); blitEl(c.A, c.G, c.halos, de, dp[0], dp[1], 1, 1, 0);
        // striped awning over door + window
        var a0 = 4, a1 = 64, hh = 37;
        for (i = a0; i < a1; i += 6) {
          var p0 = c.faceL(i, hh), p1 = c.faceL(Math.min(a1, i + 6), hh), col = ((i - a0) / 6) % 2 ? '#f6ecd8' : PUR, col2 = ((i - a0) / 6) % 2 ? '#d9cbb0' : PURD;
          poly(g, [p0, p1, [p1[0] - 6, p1[1] + 9], [p0[0] - 6, p0[1] + 9]], col);
          poly(g, [[p0[0] - 6, p0[1] + 9], [p1[0] - 6, p1[1] + 9], [p1[0] - 6, p1[1] + 12], [p0[0] - 3, p0[1] + 13], [p0[0] - 6, p0[1] + 12]], col2);
        }
        var q0 = c.faceL(a0, hh), q1 = c.faceL(a1, hh); line(g, q0[0], q0[1], q1[0], q1[1], GOLD); line(g, q0[0] - 6, q0[1] + 9, q1[0] - 6, q1[1] + 9, GOLDH);
        R(g, q0[0] - 6, q0[1] + 9, 1, 27, WOODD); R(g, q1[0] - 7, q1[1] + 9, 1, 28, WOODD);
        // hanging potion sign near the front corner
        var sp = c.faceL(73, 50); line(g, sp[0], sp[1], sp[0] - 9, sp[1] + 4, '#3a3350'); line(g, sp[0], sp[1] + 5, sp[0] - 5, sp[1] + 3, '#3a3350');
        var sx = sp[0] - 15, sy = sp[1] + 6;
        R(g, sx + 3, sy - 2, 1, 2, '#3a3350'); R(g, sx + 9, sy - 2, 1, 2, '#3a3350');
        R(g, sx - 1, sy - 1, 15, 16, WOODX); R(g, sx, sy, 13, 14, '#e9d3a2'); R(g, sx, sy, 13, 1, GOLD); R(g, sx, sy + 13, 13, 1, GOLDD); R(g, sx, sy, 1, 14, GOLD); R(g, sx + 12, sy, 1, 14, GOLDD);
        R(g, sx + 4, sy + 6, 5, 5, '#a45ce0'); R(g, sx + 3, sy + 7, 7, 3, '#a45ce0'); R(g, sx + 4, sy + 6, 5, 1, '#d7b0ff'); R(g, sx + 5, sy + 3, 3, 3, '#c9e6f5'); R(g, sx + 5, sy + 2, 3, 1, '#8a5a3a'); R(g, sx + 4, sy + 8, 1, 1, '#ffffff'); R(g, sx + 7, sy + 9, 2, 1, '#7a3cb8');
        R(g, sx + 9, sy + 3, 1, 1, '#ffe07a'); R(g, sx + 3, sy + 4, 1, 1, '#ffe07a');
        // barrel + crates by the wall
        var b = c.P(7.75, 5.75, 0);
        R(g, b[0] - 5, b[1] - 12, 10, 12, '#9a6a3e'); R(g, b[0] - 5, b[1] - 12, 2, 12, '#b98450'); R(g, b[0] + 3, b[1] - 12, 2, 12, '#6e4526'); R(g, b[0] - 5, b[1] - 10, 10, 1, '#4a4266'); R(g, b[0] - 5, b[1] - 4, 10, 1, '#4a4266'); R(g, b[0] - 4, b[1] - 13, 8, 1, '#c79a62');
      }
    });
  }

  function paintCottage() {
    var rnd = rng(402);
    return paintHouse({
      key: 'gwb-cottage', fx0: 33, fx1: 36, fy0: 17, fy1: 20, bx0: 34, wallH: 50, rh: 44, ridge: 'y', roof: BLUET, seed: 9, palL: LIT, palR: SHD,
      before: function (c) {                                    // porch + garden in the gx=33 column (door is on the -gx wall)
        var g = c.g, P = c.P, i;
        isoBox(g, P, 32.55, 16.6, 33.5, 20.45, 0, 2, { t: '#d9c9a8', l: GREY.l, r: GREY.d, e: GREY.hi });
        for (i = 0; i < 9; i++) { var p = P(32.6, 16.7 + i * 0.22, 2); R(g, p[0], p[1] - 9, 2, 9, '#f3ead6'); R(g, p[0], p[1] - 10, 1, 1, '#ffffff'); R(g, p[0] + 1, p[1] - 9, 1, 9, '#cdbf9f'); }
        var f0 = P(32.6, 16.7, 8), f1 = P(32.6, 18.5, 8); line(g, f0[0], f0[1], f1[0], f1[1], '#e6dcc4');
        planter(g, P, 32.75, 16.8, 33.45, 18.4, GREY, rnd, 5);
      },
      paintL: function (e) {                                    // +gy gable face, 48 AP, lit
        var w = e.w; stone(e, 0, 0, w, 24, GREY, rnd, 6); plaster(e, 0, 24, w, 74, PLA, rnd);
        timber(e, 0, 24, w, 3); timber(e, 0, 47, w, 3); timber(e, 0, 0, 2, 50); timber(e, w - 2, 0, 2, 50); timber(e, 23, 27, 2, 20);
        timber(e, 10, 66, 28, 2); brace(e, 14, 51, 22, 65); brace(e, 34, 51, 26, 65); timber(e, 23, 68, 2, 22);
        houseWin(e, 7, 9, 11, 13, { box: rnd, shut: ['#5f8fd0', '#40689f'] }); houseWin(e, 30, 9, 11, 13, { box: rnd, lit: true, shut: ['#5f8fd0', '#40689f'] });
        houseWin(e, 8, 31, 9, 11, { box: rnd }); houseWin(e, 31, 31, 9, 11, { box: rnd });
        archPix(24, 10, 12, false, function (x, t) { e.p(x, 53 + t, WOODD); }); archPix(24, 8, 11, false, function (x, t, hw, dx) { var c = (Math.abs(dx) < 0.6 || t === 5) ? WOODD : '#ffd98a'; e.p(x, 53 + t, c); if (c !== WOODD) e.gp(x, 53 + t, '#fff0b8'); });
        e.halos.push([24, 58, 16]);
        ivy(e, 38, 0, 9, 60, rnd, 1.1); ivy(e, 0, 0, 5, 30, rnd, 1);
      },
      paintR: function (e) {                                    // +gx face, 64 AP, shaded, under the roof slope
        var w = e.w; e.flip = true; stone(e, 0, 0, w, 24, GREYS, rnd, 6); plaster(e, 0, 24, w, 28, PLAS, rnd);
        timber(e, 0, 24, w, 3); timber(e, 0, 47, w, 3); timber(e, 0, 0, 2, 50); timber(e, w - 2, 0, 2, 50); timber(e, 31, 27, 2, 20);
        brace(e, 4, 27, 11, 46); brace(e, 58, 27, 51, 46);
        houseWin(e, 10, 10, 13, 13, { box: rnd, lit: true }); houseWin(e, 41, 10, 13, 13, { box: rnd });
        houseWin(e, 15, 31, 7, 10, {}); houseWin(e, 43, 31, 7, 10, { lit: true });
        ivy(e, 28, 0, 10, 44, rnd, 1);
      },
      after: function (c) {
        var g = c.g, P = c.P, k;
        c.smoke = chimney(g, P, 35.4, 17.6, 50 + 44 - 16, 20, GREYS);
        // gabled porch roof on posts over the side door (gx=33 column, gy 19-20)
        var z = 30;
        [[32.65, 20.4], [33.4, 20.4], [32.65, 18.9]].forEach(function (q) { var p = P(q[0], q[1], 2); R(g, p[0], p[1] - z, 2, z, WOOD); R(g, p[0], p[1] - z, 1, z, WOODH); });
        var r0 = P(32.5, 20.55, z), r1 = P(33.55, 20.55, z), r2 = P(33.55, 19.65, z + 14), r3 = P(32.5, 19.65, z + 14);
        poly(g, [r0, r1, r2, r3], BLUET[1]);
        for (k = 1; k < 5; k++) line(g, r0[0] + (r3[0] - r0[0]) * k / 5, r0[1] + (r3[1] - r0[1]) * k / 5, r1[0] + (r2[0] - r1[0]) * k / 5, r1[1] + (r2[1] - r1[1]) * k / 5, BLUET[3]);
        line(g, r0[0], r0[1], r1[0], r1[1], BLUET[4]); line(g, r3[0], r3[1], r2[0], r2[1], BLUET[0]); line(g, r0[0], r0[1], r3[0], r3[1], BLUET[0]);
        var lp = P(32.65, 20.4, z - 9); R(g, lp[0] - 3, lp[1], 3, 5, '#4a4266'); R(g, lp[0] - 2, lp[1] + 1, 1, 3, '#ffe6a0'); c.G.g.fillStyle = '#fff0b0'; c.G.g.fillRect(lp[0] - 2, lp[1] + 1, 1, 3); c.halos.push([lp[0] - 1.5, lp[1] + 2, 20]);
        var st = P(32.2, 19.6, 0); poly(g, [P(32.0, 19.2, 0), P(32.55, 19.2, 0), P(32.55, 20.1, 0), P(32.0, 20.1, 0)], GREY.l); poly(g, [P(32.0, 20.1, 0), P(32.55, 20.1, 0), P(32.55, 20.1, -2), P(32.0, 20.1, -2)], GREY.d);
        // dormer on the blue slope
        var dp = c.roofPt(26, 0.36), de = El(15, 20, SHD, true); plaster(de, 1, 0, 13, 12, PLAS, rnd);
        for (k = 0; k < 9; k++) de.r(7 - (8 - k), 11 + k, (8 - k) * 2 + 1, 1, BLUET[k % 3 === 0 ? 4 : 2]); de.r(0, 11, 15, 1, BLUET[4]);
        houseWin(de, 5, 3, 5, 6, { lit: true }); blitEl(c.A, c.G, c.halos, de, dp[0], dp[1], 1, -1, 0);
        // flower tubs by the lit gable
        planter(g, P, 34.0, 20.56, 35.3, 20.86, GREY, rnd, 5);
      }
    });
  }

  // ------------------------------------------------------------------ public API
  var cache = null, state = { glows: [], sprites: [], night: 0 };
  function paintAll() { if (!cache) cache = [paintCastle(), paintShop(), paintCottage()]; return cache; }
  function blockedCells() {
    var out = [], x, y;
    for (x = 0; x < 40; x++) out.push(x + ',0');
    for (y = 1; y < 30; y++) out.push('0,' + y);
    for (x = 3; x <= 7; x++) for (y = 3; y <= 5; y++) out.push(x + ',' + y);
    for (x = 33; x <= 36; x++) for (y = 17; y <= 20; y++) out.push(x + ',' + y);
    return out;
  }
  function addTex(scene, key, canvas) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    var t = scene.textures.addCanvas(key, canvas);
    try { t.setFilter(Phaser.Textures.FilterMode.NEAREST); } catch (e) { /* fail soft */ }
    return t;
  }
  function build(scene, opts) {
    var res = { blocked: blockedCells(), sprites: [], glows: [] };
    state.glows = res.glows; state.sprites = res.sprites;
    var ADD = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
    try {
      paintAll().forEach(function (p) {
        var ta = addTex(scene, p.key, p.A.c), tg = addTex(scene, p.key + '-glow', p.G.c);
        (p.strips || [{ x: 0, w: p.A.w, depth: p.depth }]).forEach(function (s, i) {
          var fn = 's' + i;
          ta.add(fn, 0, s.x, 0, s.w, p.A.h); tg.add(fn, 0, s.x, 0, s.w, p.G.h);
          res.sprites.push(scene.add.image(p.wx + s.x * 2, p.wy, p.key, fn).setOrigin(0, 0).setScale(2).setDepth(s.depth));
          res.glows.push(scene.add.image(p.wx + s.x * 2, p.wy, p.key + '-glow', fn).setOrigin(0, 0).setScale(2).setDepth(s.depth + 0.5).setBlendMode(ADD).setAlpha(state.night));
        });
        if (p.smoke) smoke(scene, p.smoke.x, p.smoke.y, p.depth + 6, res);
      });
    } catch (err) { if (window.console) console.warn('GW.Buildings.build failed soft:', err); }
    try { installZones(scene, opts || {}, res); } catch (err2) { if (window.console) console.warn('barracks/owlery click failed soft:', err2); }
    return res;
  }
  function smoke(scene, x, y, depth, res) {
    try {
      if (!scene.textures.exists('gwb-smoke')) {
        var s = mk(9, 9), i, j;
        for (i = 0; i < 9; i++) for (j = 0; j < 9; j++) { var d = Math.sqrt((i - 4) * (i - 4) + (j - 4) * (j - 4)); if (d < 4.3) R(s.g, i, j, 1, 1, d < 2 ? '#ffffff' : (i + j) % 2 ? '#efe9f2' : '#d9d2e2'); }
        addTex(scene, 'gwb-smoke', s.c);
      }
      for (var k = 0; k < 4; k++) (function (k) {
        var im = scene.add.image(x, y, 'gwb-smoke').setScale(1.2).setAlpha(0).setDepth(depth);
        res.sprites.push(im);
        scene.tweens.add({ targets: im, y: y - 84, x: x + 22 + k * 5, alpha: { from: 0.75, to: 0 }, scale: { from: 1.2, to: 3.6 }, duration: 5200, delay: k * 1300, repeat: -1, ease: 'Sine.easeOut' });
      })(k);
    } catch (e) { /* fail soft */ }
  }
  function setNight(k) {
    k = Math.max(0, Math.min(1, +k || 0)); state.night = k;
    for (var i = 0; i < state.glows.length; i++) { try { state.glows[i].setAlpha(k); } catch (e) { /* ignore */ } }
  }

  // ------------------------------------------------------------------ village click zones: barracks door (v9) + owlery window (v10)
  // Both open their interior room with GW.Interior.go(name) when that room is registered; otherwise they fall back to a
  // short parchment line (and opts.onInfo). Taps that were drags, pinches, landed on a game object (a villager, an owl)
  // or happened while a room is open are ignored. Hovering shows a pointer and a small label.
  // Barracks hit rect = door + arch + plaque in world px (wing A face at gy -0.25, door at gx 26). Cell in front: (26, 1).
  var BARR_INFO = { id: 'barracks', name: 'The barracks', role: 'Guards in training', activity: 'The door is barred. Opens soon.',
    text: 'The barracks — guards in training. Opens soon.' };
  var OWL_INFO = { id: 'owlery', name: 'The Owlery', role: 'Home of the courier owls', activity: 'The owls are settling in. Opens soon.',
    text: 'The Owlery — the owls are settling in. Opens soon.' };
  function barracksHit() {
    var c = ISO(BARRACKS_GX, -0.25);
    return { x0: c.x - 44, x1: c.x + 44, y0: c.y - 152, y1: c.y + 24, cx: c.x, cy: c.y };
  }
  function barracksAt(wx, wy) { var h = barracksHit(); return wx >= h.x0 && wx <= h.x1 && wy >= h.y0 && wy <= h.y1; }
  // Owlery geometry in world px. The keep stands at grid (-0.56,-0.56); the front of its base is at world (0, 16) and a
  // point z art-pixels up the front face is at world y = 16 - 2z (castle canvas -> world is (canvas - origin) * 2).
  function owlZ(z) { return 16 - 2 * z; }
  var OWLERY_GEO = {
    window: { x: 1, y: owlZ(OWL_Z + OWL_H / 2) },        // centre of the open arch            (1, -286)
    sill: { x: 1, y: owlZ(OWL_Z) },                        // bottom of the opening (straw line)  (1, -256)
    ledge: { x: 2, y: owlZ(OWL_Z) + 10 },                  // where an owl stands on the deck     (2, -246)
    perch: { x: 24, y: owlZ(OWL_Z) - 18 },                 // top of the T-perch                  (24, -274)
    lantern: { x: -15, y: owlZ(OWL_Z) - 16 },              // the crook-post lantern              (-15, -272)
    foot: { x: 1, y: 16 }                                  // ground point under the window (flyer shadows)
  };
  function owleryHit() { var w = OWLERY_GEO.window; return { x0: w.x - 40, x1: w.x + 40, y0: owlZ(OWL_Z + OWL_H + 17), y1: owlZ(OWL_Z) + 34, cx: w.x, cy: w.y }; }
  function owleryAt(wx, wy) { var h = owleryHit(); return wx >= h.x0 && wx <= h.x1 && wy >= h.y0 && wy <= h.y1; }
  function hasRoom(name) {
    var I = GW.Interior; if (!I || typeof I.go !== 'function') return false;
    if (typeof I.rooms === 'function') { try { return (I.rooms() || []).indexOf(name) >= 0; } catch (e) { return false; } }
    return true;
  }
  function enterRoom(name) {
    if (!hasRoom(name)) return false;
    try { return GW.Interior.go(name) !== false; } catch (e) { if (window.console) console.warn('GW.Interior.go(' + name + ') failed soft:', e); return false; }
  }
  // v24: the side gate (hit rect = door + plaque; cell in front (15, 1)). Tap walks you through to Griffinwood Quay.
  var GATE_INFO = { id: 'sidegate', name: 'The side gate', role: 'The way to Griffinwood Quay', activity: 'Open. Mind the geese.', text: 'The road to the Quay is being swept. Try the boat.' };
  function sideGateHit() { var c = ISO(SIDEGATE_GX, -0.25); return { x0: c.x - 30, x1: c.x + 30, y0: c.y - 128, y1: c.y + 20, cx: c.x, cy: c.y }; }
  function sideGateAt(wx, wy) { var h = sideGateHit(); return wx >= h.x0 && wx <= h.x1 && wy >= h.y0 && wy <= h.y1; }
  function northReady() { return !!(GW.North && typeof GW.North.enter === 'function' && (typeof GW.North.ready !== 'function' || GW.North.ready())); }
  function goNorth() { if (!northReady()) return false; try { return GW.North.enter({ via: 'gate' }) !== false; } catch (e) { if (window.console) console.warn('GW.North.enter failed soft:', e); return false; } }

  // v29: the West Gate (wing B, gy 19; cell in front (1, 19)). Locked: the road to Velmarrow is not open yet.
  var WEST_LINES = [
    'The West Gate is locked until the road crew finish. The road crew is one man named Pell, and he is having lunch.',
    'A note pinned to the gate: "Bandits ahead. They are mostly polite." Through the bars: a dusty road, low trees, and a very long way.',
    'A milestone just past the bars says VELMARROW, and then a number that has been rubbed out and written again, larger.',
    'The padlock has a little label: "PROPERTY OF THE DUCHY OF VELMARROW. Do not pick. It is raining in there."'
  ];
  var WEST_INFO = { id: 'westgate', name: 'The West Gate', role: 'The road west, to Velmarrow', activity: 'Open. Pell finished his lunch.', text: WEST_LINES[0] };
  function roadReady() { return !!(GW.Road && typeof GW.Road.enter === 'function' && (typeof GW.Road.ready !== 'function' || GW.Road.ready() || (GW.LazyIsles && !GW.LazyIsles.built.road))); }
  function goWest() {                                                     // v30: the gate is open; walk through to Thistledown Way (js/westroad.js)
    try { if (GW.LazyIsles) GW.LazyIsles.ensure('road'); } catch (e) { /* fall back to the locked lines */ }
    if (!(GW.Road && GW.Road.ready && GW.Road.ready())) return false;
    try { return GW.Road.enter() !== false; } catch (e) { if (window.console) console.warn('GW.Road.enter failed soft:', e); return false; }
  }
  function westGateHit() { var c = ISO(-0.25, WESTGATE_GY); return { x0: c.x - 30, x1: c.x + 30, y0: c.y - 128, y1: c.y + 20, cx: c.x, cy: c.y }; }
  function westGateAt(wx, wy) { var h = westGateHit(); return wx >= h.x0 && wx <= h.x1 && wy >= h.y0 && wy <= h.y1; }
  var WG = { taps: 0, scene: null, card: null };
  function westTap() {
    if (roadReady() && goWest()) return true;                             // v30: open; the postcard now blows in when you come back (GW.Road leave)
    WEST_INFO.text = WEST_LINES[WG.taps % WEST_LINES.length]; WG.taps++;
    try { if (GW.Journal && GW.Journal.rumour) GW.Journal.rumour('velmarrow-gate'); } catch (e) { /* journal is optional */ }
    if (WG.taps % 3 === 0) postcard();
    return false;                                                         // never "enters": zoneSay shows the line
  }
  function postcard() {                                                    // a soggy postcard blows through the bars and drifts down
    var sc = WG.scene; if (!sc) return;
    try { if (typeof sc.collectEgg === 'function') sc.collectEgg('velmarrow-postcard'); } catch (e) { /* fail soft */ }
    try {
      if (!sc.textures.exists('gwb-postcard')) {
        var c = mk(16, 11), g = c.g;
        R(g, 0, 0, 16, 11, '#3a2a1c'); R(g, 1, 1, 14, 9, '#e8dcc0'); R(g, 1, 1, 8, 9, '#7aa0c0'); R(g, 2, 6, 6, 3, '#5a7a9a');
        R(g, 3, 3, 1, 4, '#c8b070'); R(g, 6, 2, 1, 5, '#c8b070'); R(g, 4, 2, 2, 1, '#7a8aa0'); for (var k = 1; k < 9; k += 2) R(g, k, 1 + (k % 3), 1, 2, '#c8e0f0');
        R(g, 10, 2, 4, 1, '#6a5a4a'); R(g, 10, 4, 4, 1, '#6a5a4a'); R(g, 10, 6, 3, 1, '#6a5a4a'); R(g, 13, 1, 2, 2, '#c8503a');
        sc.textures.addCanvas('gwb-postcard', c.c);
      }
      var h = westGateHit(), im = sc.add.image(h.cx, h.y1 - 70, 'gwb-postcard').setScale(2).setDepth(950010);
      if (WG.card) { try { WG.card.destroy(); } catch (e2) { /* gone */ } }
      WG.card = im;
      if (sc.tweens) sc.tweens.add({ targets: im, x: h.cx + 46, y: h.y1 + 4, angle: 200, duration: 2600, ease: 'Sine.easeOut', onComplete: function () { if (sc.tweens) sc.tweens.add({ targets: im, alpha: 0, delay: 3200, duration: 800, onComplete: function () { try { im.destroy(); } catch (e3) { /* gone */ } } }); } });
    } catch (e4) { /* fail soft */ }
  }
  // v43: the village well (clutter cell (9, 10)): the bucket ride down to Underneath (js/under-ui.js, js/crossways.js)
  var WELL_LINES = ['The village well. Drop a pebble and listen: a long, long fall, and then, very faintly, "thank you," in a small polite voice. A warm draught comes up, smelling of toast. (Tap again to climb into the bucket.)',
    'Leaning over the well, you feel a warm draught coming UP. It smells of earth, and lamp oil, and toast. The bucket is big enough to sit in. Tap again to climb in.'];
  var WELL_INFO = { id: 'well', name: 'The village well', role: 'Very deep. Deeper than it ought to be.', activity: 'There is a warm draught coming up', text: WELL_LINES[0] };
  function underReady() { return !!(GW.Under && GW.Under.down && GW.Crossways); }
  function wellHit() { var c = ISO(9.5, 10.5); return { x0: c.x - 52, x1: c.x + 52, y0: c.y - 132, y1: c.y + 14, cx: c.x, cy: c.y - 30 }; }   // the whole well, roof and winch included
  function wellAt(wx, wy) { var h = wellHit(); return wx >= h.x0 && wx <= h.x1 && wy >= h.y0 && wy <= h.y1; }
  var WL = { taps: 0 };
  function wellTap() {
    var found = !!(GW.Under && GW.Under.found && GW.Under.found('well'));
    if (underReady() && (found || WL.taps >= 1)) {
      try { if (WG.scene && WG.scene.collectEgg) WG.scene.collectEgg('bucket-ride'); } catch (e) { /* fail soft */ }
      WL.taps = 0; return GW.Under.down('well', 250) !== false;
    }
    WELL_INFO.text = WELL_LINES[Math.min(WL.taps, WELL_LINES.length - 1)]; if (!underReady()) WELL_INFO.text = WELL_LINES[0];
    WL.taps++; return false;
  }
  // v46: after the Underneath finale: the founders' plaque by the fountain (and the fountain stair down), and Nutmeg on the rim
  var PLAQUE_INFO = { id: 'plaque', name: 'The founders\' plaque', role: 'By the fountain', activity: 'New. Very old.', text: '' };
  function uv() { return GW.UnderVillage || {}; }
  function plaqueHit() { var P2 = uv().PLAQUE || [17.2, 13.4], c = ISO(P2[0], P2[1]); return { x0: c.x - 22, x1: c.x + 22, y0: c.y - 64, y1: c.y + 6, cx: c.x, cy: c.y }; }
  function plaqueAt(wx, wy) { if (!(uv().visible && uv().visible())) return false; var h = plaqueHit(); return wx >= h.x0 && wx <= h.x1 && wy >= h.y0 && wy <= h.y1; }
  var PQ = { taps: 0 };
  function plaqueTap() {
    PQ.taps++;
    if (PQ.taps === 1) { PLAQUE_INFO.text = 'A small stone plaque by the fountain, new and very old at once: "TO THE FOUNDERS, WHO DUG DOWN TO BE SAFE, AND CLIMBED UP TO BUILD IT ALL AGAIN IN THE LIGHT. MIND THE MOLES." Under it, very small: "(AND THE STAIR.)"'; try { if (WG.scene && WG.scene.collectEgg) WG.scene.collectEgg('founders-plaque'); } catch (e) { /* fail soft */ } return false; }
    PQ.taps = 0; if (GW.Under && GW.Under.down && GW.Founders) return GW.Under.down('fountain', 250) !== false;
    return false;
  }
  var NUT_INFO = { id: 'nutmeg', name: 'Nutmeg Delve', role: 'A young mole who has seen the sky', activity: 'Sitting on the fountain rim, looking up', text: '' };
  var NUT_LINES = ['"It\'s BLUE. All of it. All the way up. Nobody said it would MOVE. The white bits move!"', '"Gran came up yesterday. She said \'well I never,\' four hundred times. Then she made toast."', '"Mr Burrowby says the railway could go up here one day. A station by the fountain. ABOUT NOW, he says."', '"I don\'t look at the bright lamp. You said not to. I\'m being very good. ...It\'s warm though, isn\'t it."'];
  function nutHit() { var P2 = uv().NUTMEG || [17.8, 16.6], c = ISO(P2[0], P2[1]); return { x0: c.x - 18, x1: c.x + 18, y0: c.y - 56, y1: c.y - 6, cx: c.x, cy: c.y - 20 }; }
  function nutAt(wx, wy) { if (!(uv().nutmegHere && uv().visible && uv().visible() && uv().nutmegHere())) return false; var h = nutHit(); return wx >= h.x0 && wx <= h.x1 && wy >= h.y0 && wy <= h.y1; }
  var NT = { n: 0 };
  function nutTap() { if (GW.Rail && GW.Rail.open()) NUT_LINES[2] = '"There\'s a STATION! By the fountain! I rode up in the front. I said \'hello\' to the sky and I think it said it back."'; NUT_INFO.text = NUT_LINES[NT.n % NUT_LINES.length]; NT.n++; try { if (uv().talk) uv().talk(); } catch (e) { /* fail soft */ } return false; }
  function kiteAt(wx, wy) { return !!(GW.Kite && GW.Kite.at && GW.Kite.at(wx, wy)); }   // v49
  function sailAt(wx, wy) { return !!(GW.Sail && GW.Sail.at && GW.Sail.at(wx, wy)); }   // v48
  function stationAt(wx, wy) { return !!(GW.Rail && GW.Rail.at && GW.Rail.at(wx, wy)); }   // v47
  var ZONES = {
    barracks: { key: 'barracks', info: BARR_INFO, hit: barracksHit, at: barracksAt, label: 'Barracks', st: { n: 0 } },
    owlery: { key: 'owlery', info: OWL_INFO, hit: owleryHit, at: owleryAt, label: 'Owlery', st: { n: 0 } },
    sidegate: { key: 'sidegate', info: GATE_INFO, hit: sideGateHit, at: sideGateAt, label: 'Side gate', st: { n: 0 }, go: goNorth, hint: function () { return northReady() ? 'Side gate · to Griffinwood Quay' : 'Side gate'; } },
    westgate: { key: 'westgate', info: WEST_INFO, hit: westGateHit, at: westGateAt, label: 'West Gate', st: { n: 0 }, go: westTap, hint: function () { return roadReady() ? 'West Gate · to Thistledown Way' : 'West Gate · the road to Velmarrow'; } },
    plaque: { key: 'plaque', info: PLAQUE_INFO, hit: plaqueHit, at: plaqueAt, label: 'The plaque', st: { n: 0 }, go: plaqueTap, hint: function () { return 'The founders\' plaque · the fountain stair'; } },
    nutmeg: { key: 'nutmeg', info: NUT_INFO, hit: nutHit, at: nutAt, label: 'Nutmeg', st: { n: 0 }, go: nutTap, hint: function () { return 'Nutmeg Delve'; } },
    kite: { key: 'kite', get info() { return (GW.Kite && GW.Kite.info) || {}; }, hit: function () { return GW.Kite.hit(); }, at: kiteAt, label: 'Your kite', st: { n: 0 }, go: function () { return GW.Kite.tap(); }, hint: function () { return GW.Kite.label(); } },   // v49
    sail: { key: 'sail', get info() { return (GW.Sail && GW.Sail.info) || {}; }, hit: function () { return GW.Sail.hit(); }, at: sailAt, label: 'Your boat', st: { n: 0 }, go: function () { return GW.Sail.tap(); }, hint: function () { return GW.Sail.label(); } },   // v48
    station: { key: 'station', get info() { return (GW.Rail && GW.Rail.info) || {}; }, hit: function () { return GW.Rail.hit(); }, at: stationAt, label: 'The station', st: { n: 0 }, go: function () { return GW.Rail.tap(); }, hint: function () { return 'Griffinwood Fountain \u00b7 the Underneath Railway'; } },   // v47
    well: { key: 'well', info: WELL_INFO, hit: wellHit, at: wellAt, label: 'The well', st: { n: 0 }, go: wellTap, hint: function () { return (GW.Under && GW.Under.found && GW.Under.found('well')) ? 'The well · down to Underneath' : 'The well'; } }
  };
  function hintOf(z) { if (z.hint) return z.hint(); return z.label + (hasRoom(z.key) ? ' · tap to enter' : ' · opens soon'); }
  function zoneSay(scene, opts, z) {
    var h = z.hit(), I = z.info, info = { id: I.id, name: I.name, role: I.role, activity: I.activity, text: I.text }, st = z.st;
    st.n++; opts = opts || {};
    try { if (typeof opts.onInfo === 'function') opts.onInfo(info); } catch (e) { /* fail soft */ }
    try {                                    // own little parchment line above the zone, so it works with no wiring
      if (st.tip) { try { st.tip.destroy(); } catch (e2) { /* gone */ } st.tip = null; }
      if (!scene || !scene.add || !scene.add.text) return info;
      var t = scene.add.text(h.cx, h.y0 - 8, I.text, { fontFamily: 'Georgia, serif', fontSize: '15px', color: '#4a2f1a', backgroundColor: '#f3e3bb',
        padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 230 } });
      t.setOrigin(0.5, 1).setDepth(950020);
      st.tip = t;
      if (scene.tweens) scene.tweens.add({ targets: t, alpha: 0, delay: 2800, duration: 600, onComplete: function () { try { t.destroy(); } catch (e3) { /* gone */ } if (st.tip === t) st.tip = null; } });
      else if (scene.time) scene.time.delayedCall(3400, function () { try { t.destroy(); } catch (e4) { /* gone */ } });
    } catch (e5) { /* fail soft */ }
    return info;
  }
  function barracksSay(scene, opts) { return zoneSay(scene, opts, ZONES.barracks); }
  function zoneClick(scene, opts, z) { if (z.go ? z.go() : enterRoom(z.key)) { z.st.n++; return 'enter'; } zoneSay(scene, opts, z); return 'line'; }
  var hov = { z: null, tag: null };
  function setHover(scene, z) {
    if (z === hov.z) return;
    hov.z = z;
    try { scene.game.canvas.style.cursor = z ? 'pointer' : ''; } catch (e) { /* ignore */ }
    if (hov.tag) { try { hov.tag.destroy(); } catch (e2) { /* gone */ } hov.tag = null; }
    if (!z || !scene.add || !scene.add.text) return;
    try {
      var h = z.hit();
      hov.tag = scene.add.text(h.cx, h.y0 - 4, hintOf(z), { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f0c860', backgroundColor: '#3d2a63',
        padding: { x: 7, y: 4 }, align: 'center' }).setOrigin(0.5, 1).setDepth(950015);
    } catch (e3) { /* fail soft */ }
  }
  function zoneAt(wx, wy) { if (owleryAt(wx, wy)) return ZONES.owlery; if (barracksAt(wx, wy)) return ZONES.barracks; if (sideGateAt(wx, wy)) return ZONES.sidegate; if (westGateAt(wx, wy)) return ZONES.westgate; if (wellAt(wx, wy)) return ZONES.well; if (nutAt(wx, wy)) return ZONES.nutmeg; if (plaqueAt(wx, wy)) return ZONES.plaque; if (stationAt(wx, wy)) return ZONES.station; if (sailAt(wx, wy)) return ZONES.sail; if (kiteAt(wx, wy)) return ZONES.kite; return null; }
  function installZones(scene, opts, res) {
    if (!scene || !scene.input || typeof scene.input.on !== 'function') return;
    var down = null;
    function world(p) { var cam = scene.cameras && scene.cameras.main; return cam && cam.getWorldPoint ? cam.getWorldPoint(p.x, p.y) : { x: p.worldX, y: p.worldY }; }
    function inRoom() { return !!(GW.Interior && typeof GW.Interior.isOpen === 'function' && GW.Interior.isOpen()); }
    function pinch() { var p2 = scene.input.pointer2; return !!(p2 && p2.isDown); }
    scene.input.on('pointerdown', function (p) { down = pinch() ? null : { x: p.x, y: p.y }; });
    scene.input.on('pointerup', function (p, over) {
      var d = down; down = null;
      if (!d || inRoom() || pinch() || Math.hypot(p.x - d.x, p.y - d.y) > 10) return;
      if (over && over.length) return;               // a villager, owl or egg in front of the zone got the tap
      var w = world(p), z = w && zoneAt(w.x, w.y);
      if (z) { setHover(scene, null); zoneClick(scene, opts, z); }
    });
    scene.input.on('pointermove', function (p) {
      if (p.isDown || inRoom()) { setHover(scene, null); return; }
      var w = world(p); setHover(scene, w ? zoneAt(w.x, w.y) : null);
    });
    res.barracks = barracksHit(); res.owlery = owleryHit(); res.sidegate = sideGateHit(); res.westgate = westGateHit(); res.well = wellHit(); WG.scene = scene;
  }
  GW.Buildings = { build: build, setNight: setNight, paint: paintAll, blockedCells: blockedCells,
    BARRACKS: { gx: BARRACKS_GX, gy: 1, cell: { gx: BARRACKS_GX, gy: 1 }, hit: barracksHit, at: barracksAt, say: barracksSay, info: BARR_INFO,
      room: 'barracks', open: function () { return enterRoom('barracks'); } },
    OWLERY: { gx: -0.56, gy: -0.56, room: 'owlery', window: OWLERY_GEO.window, sill: OWLERY_GEO.sill, ledge: OWLERY_GEO.ledge, perch: OWLERY_GEO.perch,
      lantern: OWLERY_GEO.lantern, foot: OWLERY_GEO.foot, hit: owleryHit, at: owleryAt, info: OWL_INFO,
      say: function (scene, opts) { return zoneSay(scene, opts, ZONES.owlery); }, open: function () { return enterRoom('owlery'); } },
    PLAQUE: { hit: plaqueHit, at: plaqueAt, info: PLAQUE_INFO, tap: plaqueTap }, NUTMEG: { hit: nutHit, at: nutAt, info: NUT_INFO, tap: nutTap },   // v46
    WELL: { gx: 9, gy: 10, hit: wellHit, at: wellAt, info: WELL_INFO, tap: wellTap },   // v43
    WESTGATE: { gx: 1, gy: WESTGATE_GY, cell: { gx: 1, gy: WESTGATE_GY }, hit: westGateHit, at: westGateAt, info: WEST_INFO, tap: westTap, postcard: postcard },   // v29; v30 opens it
    SIDEGATE: { gx: SIDEGATE_GX, gy: 1, cell: { gx: 16, gy: 1 }, hit: sideGateHit, at: sideGateAt, info: GATE_INFO, open: goNorth,
      say: function (scene, opts) { return zoneSay(scene, opts, ZONES.sidegate); } },
    hasRoom: hasRoom,
    FOOTPRINTS: { shop: { x0: 3, y0: 3, x1: 7, y1: 5 }, cottage: { x0: 33, y0: 17, x1: 36, y1: 20 } } };
})();
