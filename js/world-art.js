/* Griffinwood Village - js/world-art.js  (load BEFORE js/world.js)
 * Procedural pixel-art painters for the world module. Everything is original art drawn in code
 * at "art pixel" resolution (1 AP = 2 world px) and shown by world.js at scale 2, NEAREST.
 * Light comes from the upper left. Exposes GW.WorldArt.
 */
(function () {
  'use strict';
  var GW = (window.GW = window.GW || {});
  var A = (GW.WorldArt = {});

  // ---------- palette ----------
  var ST = A.ST = { hi: 0xf7efd9, base: 0xe6d8b8, mid: 0xcfbd9a, sh: 0xb09b7a, dk: 0x8b7762, ol: 0x56474c };
  var STT = [0x8b7762, 0xb09b7a, 0xcfbd9a, 0xe6d8b8, 0xf7efd9];
  var IR = { d: 0x2b2640, m: 0x453d63, l: 0x6f6596 };
  var WD = [0x55341f, 0x74492a, 0x96643a, 0xb9834b, 0xd8a868];
  var TR = [0x432a20, 0x5f3d2b, 0x80583a, 0xa2764c];
  var GOLD = 0xe9bb4c, GOLD_D = 0xb5832e, VIOLET = 0x6a48b4, VIOLET_D = 0x4a3187, CREAM = 0xf6eeda;
  var LEAF = A.LEAF = {
    oak: [0x1f5433, 0x2c733a, 0x40953e, 0x66b548, 0x9ed65e],
    linden: [0x33692f, 0x4c9236, 0x73b53d, 0xa3d250, 0xd3ec78],
    blossom: [0x8d3f70, 0xbb5b8d, 0xe384ab, 0xf6adc8, 0xffdcea],
    violet: [0x49378a, 0x664cb0, 0x8b6fd0, 0xb49bea, 0xdccdf9],
    willow: [0x356f38, 0x4f913b, 0x7bb244, 0xa9d05a, 0xd0e884],
    hedge: [0x1f5433, 0x2a6c39, 0x3b8a3f, 0x58a848, 0x86c85a],
    fern: [0x2f7a4c, 0x49a062, 0x74c888, 0xa6e6ae, 0xa6e6ae]
  };
  var BLOOMS = A.BLOOMS = [0xe0483e, 0xf6c343, 0x8d5fd3, 0xf08fb0, 0xf6f0e6, 0xf08a3c, 0x5f8fe0];
  var OUT = 0x2e2238;
  var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bay(x, y) { return BAY[((y & 3) << 2) | (x & 3)] / 16; }

  // ---------- maths ----------
  function mix(a, b, t) {
    var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255;
    return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
  }
  function rng(seed) {
    var s = ((seed * 2654435761) | 0) || 88675123;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  }
  function h2(i, j) {
    var n = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    var a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  function fbm(x, y) { return (vnoise(x, y) + 0.5 * vnoise(x * 2.03 + 17.3, y * 2.03 + 9.1)) / 1.5; }
  function pick(r, arr) { return arr[(r() * arr.length) | 0]; }
  A.mix = mix; A.rng = rng; A.h2 = h2; A.fbm = fbm; A.vnoise = vnoise; A.bay = bay; A.pick = pick;

  // ---------- canvas primitives ----------
  var HEX = {};
  function hexs(c) { return HEX[c] || (HEX[c] = '#' + ('000000' + c.toString(16)).slice(-6)); }
  function pc(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    var g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    return { c: c, g: g, w: c.width, h: c.height };
  }
  function px(g, x, y, c, a) {
    if (a != null) g.globalAlpha = a;
    g.fillStyle = hexs(c); g.fillRect(Math.round(x), Math.round(y), 1, 1);
    if (a != null) g.globalAlpha = 1;
  }
  function rect(g, x, y, w, h, c, a) {
    if (a != null) g.globalAlpha = a;
    g.fillStyle = hexs(c); g.fillRect(Math.round(x), Math.round(y), w, h);
    if (a != null) g.globalAlpha = 1;
  }
  function line(g, x0, y0, x1, y1, c, th) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (var i = 0; i <= n; i++) rect(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, th || 1, th || 1, c);
  }
  function inPoly(x, y, p) {
    var c = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      var xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function poly(g, pts, fn) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, i, isF = typeof fn === 'function';
    for (i = 0; i < pts.length; i++) {
      x0 = Math.min(x0, pts[i][0]); x1 = Math.max(x1, pts[i][0]);
      y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]);
    }
    for (var y = Math.floor(y0); y <= Math.ceil(y1); y++) for (var x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      if (!inPoly(x + 0.5, y + 0.5, pts)) continue;
      var c = isF ? fn(x, y) : fn;
      if (c != null) px(g, x, y, c);
    }
  }
  // filled ellipse; fn(x,y,nx,ny) or colour
  function ell(g, cx, cy, rx, ry, fn) {
    var isF = typeof fn === 'function';
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny > 1) continue;
      var c = isF ? fn(x, y, nx, ny) : fn;
      if (c != null) px(g, x, y, c);
    }
  }
  // sphere-shaded ellipse using a dark->light tone ramp
  function shEll(g, cx, cy, rx, ry, T, bias) {
    ell(g, cx, cy, rx, ry, function (x, y, nx, ny) {
      var v = -(nx * 0.62 + ny * 0.78) + (bay(x, y) - 0.5) * 0.4 + (bias || 0);
      var i = Math.floor((v + 1.05) / 2.1 * T.length);
      return T[i < 0 ? 0 : i >= T.length ? T.length - 1 : i];
    });
  }
  // wall face: top edge (x0,y0)-(x1,y1), h px tall; fn(s,t,x,y)
  function face(g, x0, y0, x1, y1, h, fn) {
    if (x1 < x0) { var tx = x0, ty = y0; x0 = x1; y0 = y1; x1 = tx; y1 = ty; }
    var xa = Math.round(x0), xb = Math.round(x1);
    for (var x = xa; x < xb; x++) {
      var yt = Math.floor(y0 + (y1 - y0) * (x + 0.5 - x0) / (x1 - x0));
      for (var t = 0; t < h; t++) { var c = fn(x - xa, t, x, yt + t); if (c != null) px(g, x, yt + t, c); }
    }
  }
  // dark 1px outline around opaque pixels
  function outline(o, col) {
    var id = o.g.getImageData(0, 0, o.w, o.h), d = id.data, w = o.w, h = o.h, hit = [], x, y, i;
    function op(xx, yy) { return xx >= 0 && yy >= 0 && xx < w && yy < h && d[(yy * w + xx) * 4 + 3] > 200; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 40) continue;
      if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) hit.push(y * w + x);
    }
    var c = col == null ? OUT : col;
    for (i = 0; i < hit.length; i++) {
      var k = hit[i] * 4; d[k] = c >> 16 & 255; d[k + 1] = c >> 8 & 255; d[k + 2] = c & 255; d[k + 3] = 255;
    }
    o.g.putImageData(id, 0, 0);
    return o;
  }
  A.pc = pc; A.px = px; A.rect = rect; A.line = line; A.poly = poly; A.ell = ell; A.shEll = shEll; A.face = face; A.outline = outline;

  // iso run canvas for a footprint of nx x ny cells; cell (0,0) centre is (ox,oy)
  function run(nx, ny, upm, pad) {
    pad = pad || 0;
    var ox = ny * 16 + 2 + pad, oy = upm + 9;
    var o = pc(ox + nx * 16 + 2 + pad, oy + (nx + ny - 1) * 8 + 10 + pad);
    o.ox = ox; o.oy = oy;
    o.P = function (a, b, z) { return [ox + (a - b) * 16, oy + (a + b) * 8 - (z || 0)]; };
    return o;
  }
  function isoBox(o, a0, b0, a1, b1, z0, z1, topFn, lfFn, rfFn) {
    var P = o.P, A1 = P(a0, b1, z1), B1 = P(a1, b1, z1), C1 = P(a1, b0, z1);
    if (lfFn) face(o.g, A1[0], A1[1], B1[0], B1[1], z1 - z0, lfFn);
    if (rfFn) face(o.g, B1[0], B1[1], C1[0], C1[1], z1 - z0, rfFn);
    if (topFn) poly(o.g, [P(a0, b0, z1), C1, B1, A1], topFn);
  }
  function fin(o, extra) { var r = { c: o.c, ax: o.ox, ay: o.oy }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  A.run = run; A.isoBox = isoBox;

  // ---------- surface textures ----------
  function stoneFace(lit, ch, bw, cap) {
    var b = lit ? ST.base : ST.mid, hi = lit ? ST.hi : ST.base, gr = lit ? ST.sh : ST.dk;
    return function (s, t, x, y) {
      if (cap) { if (t < 2) return hi; if (t === 2) return gr; t -= 3; }
      var course = Math.floor(t / ch);
      if (t % ch === ch - 1) return gr;
      if ((x + course * (bw >> 1)) % bw === 0) return gr;
      var h = h2(x, y);
      return h < 0.08 ? hi : h > 0.9 ? mix(b, gr, 0.5) : b;
    };
  }
  function stoneTop(lit) {
    return function (x, y) { var h = h2(x, y); return h < 0.1 ? ST.base : h > 0.93 ? 0xffffff : ST.hi; };
  }
  function woodFace(lit, pw) {
    return function (s, t, x, y) {
      if (t === 0) return WD[lit ? 4 : 3];
      if (x % pw === 0) return WD[lit ? 1 : 0];
      return h2(x, y) < 0.12 ? WD[lit ? 2 : 1] : WD[lit ? 3 : 2];
    };
  }
  function leafFace(T, lit) {
    return function (s, t, x, y) {
      var h = h2(x, y), i = (lit ? 2 : 1) + (h < 0.2 ? 1 : h > 0.8 ? -1 : 0) + (t < 2 ? 1 : 0);
      return T[i];
    };
  }
  A.stoneFace = stoneFace;

  // ---------- plants ----------
  function clump(g, cx, cy, rad, T, G, r) {
    cx = Math.round(cx); cy = Math.round(cy);
    var n = T.length - 1;
    for (var dy = -rad; dy <= rad; dy++) for (var dx = -rad; dx <= rad; dx++) {
      var d2 = dx * dx + dy * dy;
      if (d2 > rad * rad + rad * 0.6) continue;
      var d = Math.sqrt(d2) / rad, l = -(dx * 0.62 + dy * 0.78) / rad;
      var v = l * 0.95 + G * 1.15 + (bay(cx + dx, cy + dy) - 0.5) * 0.45;
      var i = v < -0.8 ? 0 : v < -0.25 ? 1 : v < 0.35 ? 2 : v < 0.95 ? 3 : 4;
      if (d > 0.78 && l < -0.3) i = 0;
      px(g, cx + dx, cy + dy, T[i > n ? n : i]);
    }
    for (var k = 0; k < rad * 1.6; k++) {
      var a = r() * 6.283, q = Math.sqrt(r()) * rad * 0.8, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q;
      var lit = -(Math.cos(a) * 0.62 + Math.sin(a) * 0.78) * (q / rad) + G;
      rect(g, x, y, 2, 1, T[Math.min(n, lit > 0.1 ? 4 : lit > -0.5 ? 3 : 1)]);
    }
  }
  function canopy(g, CX, CY, rx, ry, n, r0, r1, T, r) {
    var cl = [], i;
    for (i = 0; i < n; i++) {
      var a = r() * 6.283, d = Math.sqrt(r());
      cl.push({ x: CX + Math.cos(a) * d * (rx - r1 * 0.7), y: CY + Math.sin(a) * d * (ry - r1 * 0.7), r: Math.round(r0 + r() * (r1 - r0)) });
    }
    for (i = 0; i < 10; i++) {            // guarantee a full silhouette
      a = i / 10 * 6.283;
      cl.push({ x: CX + Math.cos(a) * (rx - r1 * 0.8), y: CY + Math.sin(a) * (ry - r1 * 0.8), r: Math.round((r0 + r1) / 2) });
    }
    cl.sort(function (p, q) { return (q.y + q.x * 0.3) - (p.y + p.x * 0.3); });
    cl.forEach(function (c) {
      var G = -(((c.x - CX) / rx) * 0.55 + ((c.y - CY) / ry) * 0.8);
      clump(g, c.x, c.y, c.r, T, G, r);
    });
  }
  function bloomDot(g, x, y, col) { rect(g, x, y, 2, 2, col); px(g, x, y, mix(col, 0xffffff, 0.55)); }
  function daisy(g, x, y, col) { rect(g, x - 1, y, 3, 1, col); rect(g, x, y - 1, 1, 3, col); px(g, x, y, 0xffe27a); }
  function tulip(g, x, y, col, h) {
    rect(g, x, y - h, 1, h, 0x2f7a3c); px(g, x - 1, y - 2, 0x49a04a); px(g, x + 1, y - 3, 0x49a04a); px(g, x - 1, y - 1, 0x2f7a3c);
    rect(g, x - 1, y - h - 3, 3, 3, col); px(g, x - 1, y - h - 4, col); px(g, x + 1, y - h - 4, col);
    px(g, x - 1, y - h - 3, mix(col, 0xffffff, 0.45)); px(g, x + 1, y - h - 1, mix(col, 0, 0.3));
  }
  function fern(g, x, y, size, r) {
    var T = LEAF.fern, n = 7;
    for (var i = 0; i < n; i++) {
      var a = (-1.25 + 2.5 * i / (n - 1)) + (r() - 0.5) * 0.2, len = size * (0.75 + r() * 0.4), c = T[1 + (i % 3)];
      for (var t = 0; t <= len; t++) {
        var k = t / len, fx = x + Math.sin(a) * t, fy = y - Math.cos(a) * t * 0.9 + k * k * size * 0.55;
        var w = k < 0.2 ? 1 : k > 0.85 ? 1 : 3;
        rect(g, fx - (w >> 1), fy, w, 1, c);
        if (w === 3 && (t & 1)) px(g, fx, fy, T[0]);
      }
    }
  }
  A.clump = clump; A.bloomDot = bloomDot; A.daisy = daisy; A.tulip = tulip; A.fern = fern;

  var TREES = {
    oak: { rx: 50, ry: 38, cy: 52, n: 34, r0: 9, r1: 15, T: LEAF.oak },
    linden: { rx: 38, ry: 44, cy: 52, n: 30, r0: 8, r1: 13, T: LEAF.linden },
    blossom: { rx: 44, ry: 32, cy: 58, n: 28, r0: 8, r1: 13, T: LEAF.blossom, fl: [0xffffff, 0xffe3ee], green: LEAF.oak },
    violet: { rx: 46, ry: 34, cy: 56, n: 28, r0: 8, r1: 13, T: LEAF.violet, fl: [0xf3ecff, 0xffd6f2], green: LEAF.linden }
  };
  function trunk(g, bx, by, top, w0, seed) {
    for (var y = top; y <= by; y++) {
      var k = (y - top) / (by - top), hw = w0 + (k > 0.78 ? (k - 0.78) * 26 : 0) + (1 - k) * 1.2;
      var lean = Math.sin(k * 2.2 + seed) * 1.5;
      for (var x = Math.round(-hw); x <= Math.round(hw); x++) {
        var q = (x + hw) / (2 * hw), c = q < 0.22 ? TR[3] : q < 0.55 ? TR[2] : q < 0.82 ? TR[1] : TR[0];
        if (h2(x + seed * 7, y >> 2) < 0.16) c = mix(c, 0, 0.18);
        px(g, bx + lean + x, y, c);
      }
    }
  }
  A.tree = function (kind, seed) {
    var K = TREES[kind] || TREES.oak, r = rng(seed), W = 124, H = 140, bx = 62, by = 132;
    var tr = pc(W, H), ca = pc(W, H), g = tr.g, i;
    trunk(g, bx, by, K.cy, 3.4, seed);
    line(g, bx - 1, K.cy + 24, bx - 17, K.cy + 4, TR[1], 2); line(g, bx + 1, K.cy + 26, bx + 16, K.cy + 6, TR[0], 2);
    outline(tr, OUT);
    if (K.green) canopy(ca.g, bx, K.cy + 3, K.rx - 6, K.ry - 5, 10, 8, 12, K.green, r);
    canopy(ca.g, bx, K.cy, K.rx, K.ry, K.n, K.r0, K.r1, K.T, r);
    if (K.fl) for (i = 0; i < 40; i++) {
      var a = r() * 6.283, d = Math.sqrt(r()), x = bx + Math.cos(a) * d * (K.rx - 4), y = K.cy + Math.sin(a) * d * (K.ry - 4);
      bloomDot(ca.g, x, y, pick(r, K.fl));
    }
    outline(ca, mix(K.T[0], OUT, 0.55));
    return { trunk: { c: tr.c, ax: bx, ay: by }, canopy: { c: ca.c, ax: bx, ay: by }, sw: K.rx * 2 + 10 };
  };
  A.willow = function (seed) {
    var r = rng(seed), W = 150, H = 170, bx = 75, by = 160, T = LEAF.willow;
    var tr = pc(W, H), ca = pc(W, H), g = ca.g, i, s;
    trunk(tr.g, bx, by, 62, 5.5, seed);
    line(tr.g, bx - 2, 92, bx - 26, 60, TR[1], 3); line(tr.g, bx + 2, 96, bx + 26, 62, TR[0], 3);
    line(tr.g, bx, 84, bx - 6, 50, TR[2], 2);
    outline(tr, OUT);
    function strands(n, y0, y1, l0, l1, dark) {
      for (i = 0; i < n; i++) {
        var sx = bx + (r() * 2 - 1) * 62, k = 1 - Math.abs(sx - bx) / 62, sy = y0 + r() * (y1 - y0) - k * 8;
        var len = Math.round((l0 + r() * (l1 - l0)) * (0.55 + 0.45 * k)), li = (sx < bx - 10 ? 3 : sx < bx + 22 ? 2 : 1) - dark;
        var ph = r() * 6;
        for (s = 0; s < len; s++) {
          var c = T[Math.max(0, Math.min(4, li + ((s + i) % 5 === 0 ? 1 : 0) - (s > len - 4 ? 1 : 0)))];
          rect(g, sx + Math.sin(s * 0.09 + ph) * 1.6, sy + s, 2, 1, c);
          if (s % 4 === 1) px(g, sx + Math.sin(s * 0.09 + ph) * 1.6 + (i & 1 ? 2 : -1), sy + s, c);
        }
      }
    }
    strands(70, 56, 78, 40, 74, 1);
    canopy(g, bx, 48, 62, 34, 40, 9, 15, T, r);
    strands(80, 44, 74, 34, 80, 0);
    outline(ca, mix(T[0], OUT, 0.55));
    return { trunk: { c: tr.c, ax: bx, ay: by }, canopy: { c: ca.c, ax: bx, ay: by }, sw: 150 };
  };
  A.bush = function (kind, seed) {
    var r = rng(seed), o = pc(48, 38), g = o.g, i;
    var T = kind === 'dark' ? LEAF.hedge : kind === 'lime' ? LEAF.linden : LEAF.oak;
    canopy(g, 24, 20, 19, 11, 9, 5, 8, T, r);
    if (kind === 'hydrangea' || kind === 'rose') {
      var cols = kind === 'rose' ? [0xe0483e, 0xf08fb0, 0xffd0dc] : pick(r, [[0xf08fb0, 0xf6b8d0, 0xd36a9a], [0x7f9cf0, 0xa9c0ff, 0x8d5fd3], [0xb694ee, 0xdccdf9, 0x8d5fd3]]);
      for (i = 0; i < 9; i++) {
        var a = r() * 6.283, d = Math.sqrt(r()), x = 24 + Math.cos(a) * d * 15, y = 17 + Math.sin(a) * d * 8;
        ell(g, x, y, 3.2, 2.6, function (xx, yy, nx, ny) { return (nx + ny) < -0.5 ? cols[1] : (nx + ny) > 0.7 ? cols[2] : cols[0]; });
        px(g, x - 1, y - 1, 0xffffff);
      }
    }
    outline(o, mix(T[0], OUT, 0.55));
    return { c: o.c, ax: 24, ay: 33 };
  };
  A.cone = function (seed) {
    var r = rng(seed), o = pc(34, 70), g = o.g, T = LEAF.hedge, y;
    rect(g, 15, 58, 4, 6, TR[1]); rect(g, 15, 58, 1, 6, TR[3]);
    for (y = 58; y >= 12; y -= 5) {
      var k = (58 - y) / 46, rad = Math.round(11 * (1 - k * 0.82));
      clump(g, 17 + (r() - 0.5) * 2, y - 2, Math.max(3, rad), T, 0.25 - k * 0.1, r);
    }
    clump(g, 17, 8, 3, T, 0.5, r);
    outline(o, mix(T[0], OUT, 0.55));
    return { c: o.c, ax: 17, ay: 64 };
  };
  // hedge run of n cells along 'x' (down-right) or 'y' (down-left)
  A.hedge = function (n, axis, seed) {
    var r = rng(seed), nx = axis === 'x' ? n : 1, ny = axis === 'x' ? 1 : n, Z = 15, o = run(nx, ny, Z + 6), T = LEAF.hedge, i;
    isoBox(o, -0.42, -0.42, nx - 0.58, ny - 0.58, 0, Z, function (x, y) { var h = h2(x, y); return T[h < 0.25 ? 4 : h > 0.8 ? 2 : 3]; },
      leafFace(T, true), leafFace(T, false));
    for (i = 0; i < n * 5; i++) {
      var t = r() * (n - 0.3) - 0.35, e = r() < 0.5, a = axis === 'x' ? t : (e ? -0.4 : 0.38), b = axis === 'x' ? (e ? -0.4 : 0.38) : t;
      var p = o.P(a, b, Z);
      clump(o.g, p[0], p[1], 3 + (r() * 2 | 0), T, e ? 0.5 : 0.1, r);
    }
    for (i = 0; i < n * 3; i++) {
      var q = o.P(axis === 'x' ? r() * (n - 0.4) - 0.3 : r() * 0.6 - 0.3, axis === 'x' ? r() * 0.6 - 0.3 : r() * (n - 0.4) - 0.3, Z + 1);
      bloomDot(o.g, q[0], q[1], pick(r, [0xffffff, 0xf6b8d0, 0xffe27a]));
    }
    outline(o, mix(T[0], OUT, 0.6));
    return fin(o);
  };
  // stone planter of n cells with tulips, small flowers and ferns
  A.planter = function (n, axis, seed) {
    var r = rng(seed), nx = axis === 'x' ? n : 1, ny = axis === 'x' ? 1 : n, Z = 10, o = run(nx, ny, Z + 22, 4), g = o.g, i;
    var a0 = -0.4, b0 = -0.4, a1 = nx - 0.6, b1 = ny - 0.6;
    isoBox(o, a0, b0, a1, b1, 0, Z, stoneTop(), stoneFace(true, 4, 9, true), stoneFace(false, 4, 9, true));
    poly(g, [o.P(a0 + 0.12, b0 + 0.12, Z), o.P(a1 - 0.12, b0 + 0.12, Z), o.P(a1 - 0.12, b1 - 0.12, Z), o.P(a0 + 0.12, b1 - 0.12, Z)],
      function (x, y) { return h2(x, y) < 0.3 ? 0x4a3324 : 0x5e4230; });
    var pl = [];
    for (i = 0; i < n * 9; i++) pl.push({ a: a0 + 0.2 + r() * (a1 - a0 - 0.4), b: b0 + 0.2 + r() * (b1 - b0 - 0.4), k: r(), c: pick(r, BLOOMS) });
    pl.sort(function (p, q) { return (p.a + p.b) - (q.a + q.b); });
    var ends = axis === 'x' ? [[a0 + 0.2, 0], [a1 - 0.2, 0]] : [[0, b0 + 0.2], [0, b1 - 0.2]];
    var f0 = o.P(ends[0][0], ends[0][1], Z);
    fern(g, f0[0], f0[1] + 1, 10, r);
    pl.forEach(function (p) {
      var q = o.P(p.a, p.b, Z);
      if (p.k < 0.55) tulip(g, Math.round(q[0]), Math.round(q[1]), p.c, 5 + (p.k * 14 | 0));
      else if (p.k < 0.8) { clump(g, q[0], q[1] - 2, 2, LEAF.oak, 0.3, r); daisy(g, Math.round(q[0]), Math.round(q[1]) - 4, p.c); }
      else { rect(g, q[0], q[1] - 3, 1, 3, 0x2f7a3c); bloomDot(g, q[0] - 1, q[1] - 5, p.c); bloomDot(g, q[0] + 1, q[1] - 3, p.c); }
    });
    var f1 = o.P(ends[1][0], ends[1][1], Z);
    fern(g, f1[0], f1[1] + 2, 11, r);
    outline(o, ST.ol);
    return fin(o);
  };

  // ---------- balustrade ----------
  // segment on the front edge of a cell. axis 'x': lower-left edge (runs down-right, lit); 'y': lower-right edge (shaded)
  A.bal = function (axis, post) {
    var o = pc(24, 34), g = o.g, lit = axis === 'x', ox = 12, oy = 22;
    var x0 = lit ? ox - 16 : ox + 16, y0 = oy, x1 = ox, y1 = oy + 8;
    var hi = lit ? ST.hi : ST.base, b = lit ? ST.base : ST.mid, sh = lit ? ST.sh : ST.dk;
    face(g, x0, y0 - 2, x1, y1 - 2, 3, function (s, t) { return t === 0 ? hi : t === 2 ? sh : b; });
    for (var i = 0; i < 4; i++) {
      var k = (i + 0.5) / 4, bx = Math.round(x0 + (x1 - x0) * k), by = Math.round(y0 + (y1 - y0) * k) - 2;
      rect(g, bx - 1, by - 8, 2, 8, b); rect(g, bx - 2, by - 6, 4, 3, b); px(g, bx - 2, by - 6, hi); px(g, bx - 1, by - 8, hi);
      px(g, bx + 1, by - 4, sh); px(g, bx, by - 1, sh);
    }
    face(g, x0, y0 - 14, x1, y1 - 14, 4, function (s, t) { return t === 0 ? 0xffffff : t === 1 ? hi : t === 3 ? sh : b; });
    if (post) {
      var pxx = lit ? 0 : 18, pyy = oy - 19;
      rect(g, pxx, pyy + 4, 6, 17, b); rect(g, pxx, pyy + 4, 2, 17, hi); rect(g, pxx + 5, pyy + 4, 1, 17, sh);
      rect(g, pxx - 1 < 0 ? 0 : pxx - 1, pyy + 2, 7, 2, hi); rect(g, pxx + 1, pyy, 4, 2, b); rect(g, pxx + 2, pyy - 2, 2, 2, hi);
      rect(g, pxx, pyy + 19, 6, 2, sh);
    }
    outline(o, ST.ol);
    return { c: o.c, ax: ox, ay: oy };
  };
  A.post = function () {
    var o = pc(12, 26), g = o.g;
    rect(g, 3, 8, 6, 14, ST.base); rect(g, 3, 8, 2, 14, ST.hi); rect(g, 8, 8, 1, 14, ST.sh);
    rect(g, 2, 6, 8, 2, ST.hi); rect(g, 4, 4, 4, 2, ST.base); rect(g, 5, 2, 2, 2, ST.hi); rect(g, 2, 21, 8, 2, ST.sh);
    outline(o, ST.ol);
    return { c: o.c, ax: 6, ay: 22 };
  };

  // ---------- furniture and props ----------
  A.lamp = function (kind) {
    var arm = kind === 'arm', W = arm ? 36 : 24, o = pc(W, 66), g = o.g, x = arm ? 10 : 11, y, lx = arm ? 24 : x + 1, ly = arm ? 20 : 13;
    rect(g, x - 4, 56, 10, 5, ST.base); rect(g, x - 4, 56, 10, 1, ST.hi); rect(g, x + 4, 57, 2, 4, ST.sh);
    rect(g, x - 2, 52, 6, 4, ST.mid); rect(g, x - 2, 52, 6, 1, ST.hi);
    rect(g, x, arm ? 8 : 19, 2, arm ? 44 : 33, IR.m); rect(g, x, arm ? 8 : 19, 1, arm ? 44 : 33, IR.l);
    rect(g, x - 1, 46, 4, 2, IR.d); rect(g, x - 1, 36, 4, 1, IR.d); rect(g, x - 1, 50, 4, 2, IR.m);
    if (arm) {
      for (var t = 0; t <= 14; t++) px(g, x + 1 + t, 8 - Math.round(Math.sin(t / 14 * 3.14) * 3), IR.m);
      rect(g, x - 1, 5, 4, 3, IR.d); rect(g, lx, 8, 1, 6, IR.d);
    } else rect(g, x - 2, 18, 6, 1, IR.d);
    rect(g, lx - 4, ly - 5, 8, 10, IR.d);
    rect(g, lx - 3, ly - 4, 6, 8, 0xffe9a8); rect(g, lx - 2, ly - 3, 3, 5, 0xfffbe0); rect(g, lx, ly - 4, 1, 8, IR.m, 0.55);
    rect(g, lx - 5, ly - 7, 10, 2, IR.m); rect(g, lx - 5, ly - 7, 10, 1, IR.l); rect(g, lx - 3, ly - 9, 6, 2, IR.d);
    if (!arm) { rect(g, lx - 1, ly - 12, 2, 3, IR.m); rect(g, lx - 1, ly - 13, 1, 1, GOLD); }
    rect(g, lx - 3, ly + 5, 6, 1, IR.l);
    if (kind === 'garland') for (y = 50; y > 20; y--) {
      var vx = x + 0.5 + Math.sin(y * 0.55) * 3;
      px(g, vx, y, (y & 1) ? 0x49a04a : 0x2f7a3c);
      if (y % 5 === 0) bloomDot(g, vx - 1, y - 1, y % 10 ? 0xf6adc8 : 0xffffff);
    }
    outline(o, OUT);
    return { c: o.c, ax: x + 1, ay: 61, lx: (lx - x - 1) * 2, ly: (ly - 61) * 2 };
  };
  // bench facing +gx (down-right); flip X for +gy
  A.bench = function () {
    var o = pc(48, 36), g = o.g, ox = 24, oy = 24;
    function P(a, b, z) { return [ox + (a - b) * 16, oy + (a + b) * 8 - (z || 0)]; }
    function leg(a, b, z0, z1, c) { var p = P(a, b, z1); rect(g, p[0], p[1], 2, z1 - z0, c); }
    [-0.85, 0.85].forEach(function (b) { leg(-0.3, b, 0, 18, IR.m); });
    var bt = P(-0.3, -0.95, 18), bb = P(-0.3, 0.95, 18);
    face(g, bt[0], bt[1], bb[0], bb[1], 9, function (s, t, x, y) {
      if (t === 3 || t === 7) return null;
      return t === 0 || t === 4 ? WD[4] : (x % 9 === 0 ? WD[1] : WD[3]);
    });
    poly(g, [P(-0.3, -0.95, 8), P(0.3, -0.95, 8), P(0.3, 0.95, 8), P(-0.3, 0.95, 8)], function (x, y) {
      var q = (x - ox) + 2 * (y - oy + 8);
      return (q % 4 === 0) ? WD[1] : h2(x, y) < 0.15 ? WD[3] : WD[4];
    });
    var f0 = P(0.3, 0.95, 8), f1 = P(0.3, -0.95, 8);
    face(g, f0[0], f0[1], f1[0], f1[1], 2, function () { return WD[1]; });
    [-0.85, 0.85].forEach(function (b) {
      leg(0.25, b, 0, 7, IR.d);
      var a0 = P(-0.3, b, 13), a1 = P(0.3, b, 12);
      line(g, a0[0], a0[1], a1[0], a1[1], IR.l); px(g, a1[0], a1[1] + 1, IR.m); px(g, a1[0] - 1, a1[1] + 2, IR.m);
      rect(g, a1[0], a1[1] + 1, 1, 4, IR.m);
    });
    outline(o, OUT);
    return { c: o.c, ax: ox, ay: oy };
  };
  A.stall = function () {
    var o = run(3, 1, 48, 8), g = o.g, P = o.P, i;
    function postAt(a, b, z, c) { var p = P(a, b, z); rect(g, p[0] - 1, p[1], 2, z, c); px(g, p[0] - 1, p[1], WD[4]); }
    postAt(-0.45, -0.45, 38, WD[1]); postAt(2.45, -0.45, 38, WD[0]);
    isoBox(o, -0.45, -0.25, 2.45, 0.45, 0, 11, function (x, y) { return h2(x, y) < 0.2 ? WD[3] : WD[4]; }, woodFace(true, 5), woodFace(false, 5));
    var goods = [[0xd8433a, 0xf08a7a], [0xf09a3a, 0xffd08a], [0x6ab04a, 0xb4e07a], [0x7a4fb0, 0xb694ee], [0xe9bb4c, 0xfff0a0], [0xd8433a, 0xf08a7a]];
    for (i = 0; i < 6; i++) {
      var c = P(-0.2 + i * 0.48, 0.08, 11), cx = Math.round(c[0]), cy = Math.round(c[1]);
      rect(g, cx - 4, cy - 2, 9, 4, WD[2]); rect(g, cx - 4, cy - 2, 9, 1, WD[4]); rect(g, cx - 4, cy + 1, 9, 1, WD[0]);
      for (var k = 0; k < 6; k++) { var gx = cx - 3 + (k % 3) * 3, gy = cy - 5 + ((k / 3) | 0) * 2; rect(g, gx, gy, 2, 2, goods[i][0]); px(g, gx, gy, goods[i][1]); }
    }
    postAt(-0.45, 0.5, 31, WD[2]); postAt(2.45, 0.5, 31, WD[1]);
    var N = 9, a0 = -0.75, a1 = 2.75;
    for (i = 0; i < N; i++) {
      var sa = a0 + (a1 - a0) * i / N, sb = a0 + (a1 - a0) * (i + 1) / N, col = i % 2 ? CREAM : VIOLET;
      poly(g, [P(sa, -0.65, 41), P(sb, -0.65, 41), P(sb, 0.9, 31), P(sa, 0.9, 31)], (function (cc) {
        return function (x, y) { return h2(x, y) < 0.1 ? mix(cc, 0, 0.1) : cc; };
      })(col));
    }
    var v0 = P(a0, 0.9, 31), v1 = P(a1, 0.9, 31), sw = (v1[0] - v0[0]) / N;
    face(g, v0[0], v0[1], v1[0], v1[1], 6, function (s, t) {
      var k2 = Math.floor(s / sw), u = s - k2 * sw;
      if (t === 0) return GOLD;
      if (t >= 4 && (u < 1.5 || u > sw - 1.5)) return null;
      if (t === 5 && (u < 2.5 || u > sw - 2.5)) return null;
      return k2 % 2 ? mix(CREAM, 0, 0.12) : VIOLET_D;
    });
    var s0 = P(a1, 0.9, 31), s1 = P(a1, -0.65, 41);
    face(g, s0[0], s0[1], s1[0], s1[1], 5, function (s, t) { return t === 0 ? GOLD_D : ((s >> 2) & 1) ? mix(CREAM, 0, 0.25) : mix(VIOLET_D, 0, 0.15); });
    var r0 = P(a0, -0.65, 41), r1 = P(a1, -0.65, 41);
    line(g, r0[0], r0[1] - 1, r1[0], r1[1] - 1, GOLD);
    [0.3, 1.0, 1.75].forEach(function (a, j) {     // hanging herbs and a lantern
      var h = P(a, 0.9, 25), hx = Math.round(h[0]), hy = Math.round(h[1]);
      rect(g, hx, hy - 2, 1, 3, 0xcdb48a);
      if (j === 1) { rect(g, hx - 2, hy + 1, 5, 6, IR.d); rect(g, hx - 1, hy + 2, 3, 4, 0xffe9a8); }
      else { rect(g, hx - 1, hy + 1, 3, 5, j ? 0x8d5fd3 : 0x49a04a); px(g, hx - 1, hy + 1, j ? 0xb694ee : 0x86c85a); }
    });
    outline(o, OUT);
    return fin(o);
  };
  A.well = function (seed) {
    var r = rng(seed || 3), o = pc(48, 66), g = o.g, cx = 24, cy = 44, x, t;
    rect(g, 9, 20, 2, 26, WD[1]); rect(g, 9, 20, 1, 26, WD[3]);
    for (x = cx - 15; x < cx + 15; x++) {
      var nx = (x + 0.5 - cx) / 15, yf = Math.floor(cy + 7.5 * Math.sqrt(1 - nx * nx));
      for (t = 0; t < 11; t++) {
        var b = nx < -0.45 ? ST.base : nx < 0.3 ? ST.mid : ST.sh, course = (t / 4) | 0;
        var c = t % 4 === 3 ? ST.dk : ((Math.round(Math.asin(nx) * 12) + course * 2) % 5 === 0 ? ST.dk : b);
        if (h2(x, t) < 0.08) c = ST.hi;
        px(g, x, yf + t, c);
      }
    }
    ell(g, cx, cy, 15, 7.5, function (xx, yy) { return h2(xx, yy) < 0.12 ? ST.base : ST.hi; });
    ell(g, cx, cy + 0.5, 11, 5.2, 0x1d3550); ell(g, cx - 2, cy + 2, 6, 2, 0x2c5f8a); rect(g, cx - 5, cy + 2, 3, 1, 0x9fd0e8);
    rect(g, 37, 20, 2, 26, WD[1]); rect(g, 37, 20, 1, 26, WD[3]);
    rect(g, 9, 27, 30, 2, WD[1]); rect(g, 9, 27, 30, 1, WD[3]); rect(g, 39, 26, 4, 1, IR.m); rect(g, 42, 26, 1, 5, IR.m);
    rect(g, cx, 29, 1, 9, 0xd8c090); rect(g, cx - 3, 37, 7, 6, WD[2]); rect(g, cx - 3, 37, 7, 1, WD[4]); rect(g, cx - 3, 40, 7, 1, IR.m);
    poly(g, [[3, 22], [45, 22], [39, 7], [9, 7]], function (xx, yy) {
      var row = ((yy - 7) / 4) | 0, u = (xx + row * 3) % 6;
      if ((yy - 7) % 4 === 3 || u === 0) return 0x5a3524;
      return h2(xx >> 1, row) < 0.2 ? 0x6f9a4a : (row === 0 ? 0xc98a5a : h2(xx, yy) < 0.2 ? 0x96583a : 0xb06e45);
    });
    rect(g, 9, 6, 31, 1, 0xe0a878);
    for (t = 0; t < 26; t++) { var ix = cx - 15 + (r() * 9 | 0), iy = cy + 4 + (r() * 12 | 0); rect(g, ix, iy, 2, 1, pick(r, LEAF.oak.slice(1, 4))); }
    outline(o, OUT);
    return { c: o.c, ax: cx, ay: cy + 10 };
  };
  A.barrel = function () {
    var o = pc(18, 24), g = o.g, y, x;
    for (y = 5; y <= 20; y++) {
      var hw = 6 + (y > 8 && y < 18 ? 1 : 0);
      for (x = -hw; x < hw; x++) { var q = (x + hw) / (2 * hw); px(g, 9 + x, y, (x + 20) % 3 === 0 ? WD[1] : q < 0.3 ? WD[4] : q < 0.7 ? WD[3] : WD[2]); }
    }
    rect(g, 3, 7, 12, 1, IR.l); rect(g, 2, 13, 14, 1, IR.m); rect(g, 3, 18, 12, 1, IR.d);
    ell(g, 9, 5, 6, 2.6, WD[4]); ell(g, 9, 5, 4, 1.5, WD[3]);
    outline(o, OUT);
    return { c: o.c, ax: 9, ay: 19 };
  };
  A.crate = function (stack) {
    var o = run(1, 1, stack ? 30 : 16), g = o.g;
    function box(z0, z1, s, da) {
      isoBox(o, -s + da, -s, s + da, s, z0, z1, function (x, y) { return h2(x, y) < 0.2 ? WD[3] : WD[4]; },
        function (ss, t, x) { return t === 0 || t === z1 - z0 - 1 || x % 5 === 0 ? WD[1] : (ss + t) % 9 === 0 ? WD[2] : WD[3]; },
        function (ss, t, x) { return t === 0 || t === z1 - z0 - 1 || x % 5 === 0 ? WD[0] : WD[2]; });
    }
    box(0, 11, 0.4, 0);
    if (stack) box(11, 20, 0.3, -0.05);
    outline(o, OUT);
    return fin(o);
  };
  A.sacks = function () {
    var o = pc(26, 22), g = o.g, T = [0x8a6a44, 0xa98556, 0xc9a672, 0xe2c898];
    shEll(g, 8, 13, 6, 6, T); shEll(g, 18, 14, 6, 5, T); shEll(g, 13, 8, 5, 5, T);
    rect(g, 12, 2, 2, 2, T[1]); rect(g, 7, 6, 2, 2, T[1]);
    shEll(g, 22, 18, 3, 2.5, [0xb85a1e, 0xe07a2a, 0xf09a3a, 0xffc070]); px(g, 22, 15, 0x49a04a);
    outline(o, OUT);
    return { c: o.c, ax: 13, ay: 18 };
  };
  A.pumpkins = function () {
    var o = pc(26, 20), g = o.g, T = [0xa84a16, 0xd66a22, 0xf08a3c, 0xffb868];
    [[8, 12, 6, 5], [18, 13, 5, 4], [13, 7, 4, 3.4]].forEach(function (p) {
      shEll(g, p[0], p[1], p[2], p[3], T); rect(g, p[0], p[1] - p[3] + 1, 1, p[3] * 2 - 2, T[0], 0.6); rect(g, p[0], p[1] - p[3] - 1, 1, 2, 0x49a04a);
    });
    outline(o, OUT);
    return { c: o.c, ax: 13, ay: 16 };
  };
  A.sign = function () {
    var o = pc(30, 44), g = o.g;
    rect(g, 14, 6, 2, 34, WD[2]); rect(g, 14, 6, 1, 34, WD[4]); rect(g, 13, 4, 4, 2, WD[1]);
    poly(g, [[15, 9], [25, 9], [28, 12], [25, 15], [15, 15]], function (x, y) { return y === 9 ? WD[4] : y === 14 ? WD[1] : WD[3]; });
    poly(g, [[15, 18], [5, 18], [2, 21], [5, 24], [15, 24]], function (x, y) { return y === 18 ? WD[4] : y === 23 ? WD[1] : WD[3]; });
    [[18, 12, 5], [7, 21, 6]].forEach(function (m) { for (var i = 0; i < m[2]; i += 2) px(g, m[0] + i, m[1] - (i % 4 ? 0 : 1), WD[0]); });
    rect(g, 12, 39, 6, 1, 0x2c733a); px(g, 11, 38, 0x66b548); px(g, 18, 38, 0x66b548); px(g, 13, 37, 0x40953e);
    outline(o, OUT);
    return { c: o.c, ax: 15, ay: 40 };
  };
  A.telescope = function () {
    var o = pc(30, 38), g = o.g, B = [0x8a5f22, 0xc08a34, 0xe9bb4c, 0xfff0a0];
    line(g, 14, 16, 7, 34, WD[1]); line(g, 15, 16, 22, 34, WD[0]); line(g, 14, 16, 14, 33, WD[2], 2);
    rect(g, 12, 14, 5, 3, IR.m);
    for (var t = 0; t <= 18; t++) { var x = 5 + t, y = 16 - Math.round(t * 0.55), w = t > 12 ? 5 : t > 5 ? 4 : 3; rect(g, x, y - w + 1, 1, w, B[2]); px(g, x, y - w + 1, B[3]); px(g, x, y, B[0]); }
    rect(g, 11, 9, 1, 5, B[0]); rect(g, 18, 5, 1, 6, B[0]); rect(g, 23, 1, 2, 7, B[1]); rect(g, 4, 14, 2, 3, IR.d);
    outline(o, OUT);
    return { c: o.c, ax: 14, ay: 34 };
  };
  A.harp = function () {
    var o = pc(32, 48), g = o.g, y;
    rect(g, 7, 42, 16, 3, GOLD_D); rect(g, 7, 42, 16, 1, GOLD);
    for (y = 6; y <= 42; y++) { rect(g, 21, y, 3, 1, GOLD); px(g, 21, y, 0xfff0a0); px(g, 23, y, GOLD_D); }
    for (var t = 0; t <= 20; t++) { var x = 22 - t * 0.8, yy = 6 + Math.sin(t / 20 * 3.14) * -3 + t * 0.25; rect(g, x, yy, 2, 3, GOLD); px(g, x, yy, 0xfff0a0); }
    line(g, 6, 11, 12, 42, GOLD_D, 3); line(g, 6, 11, 12, 42, GOLD, 2);
    for (var i = 0; i < 7; i++) { var sx = 9 + i * 1.8; line(g, sx, 11 + i * 0.3, sx + 1.5 + (6 - i) * 0.2, 41 - (6 - i) * 4.2, 0xfff6c8); }
    ell(g, 23, 5, 2.5, 2.5, GOLD); px(g, 22, 4, 0xfff0a0);
    outline(o, OUT);
    return { c: o.c, ax: 15, ay: 44 };
  };
  A.urn = function (seed) {
    var r = rng(seed), o = pc(28, 40), g = o.g, cols = pick(r, [[0xf08fb0, 0xf6b8d0], [0x8d5fd3, 0xb694ee], [0xf6c343, 0xfff0a0], [0x7f9cf0, 0xc2d2ff]]);
    rect(g, 9, 34, 10, 3, ST.mid); rect(g, 9, 34, 10, 1, ST.hi); rect(g, 11, 31, 6, 3, ST.base); rect(g, 15, 31, 2, 3, ST.sh);
    shEll(g, 14, 26, 9, 6, STT); rect(g, 4, 20, 20, 3, ST.base); rect(g, 4, 20, 20, 1, ST.hi); rect(g, 20, 21, 4, 2, ST.sh);
    canopy(g, 14, 13, 11, 8, 5, 4, 6, LEAF.oak, r);
    for (var i = 0; i < 12; i++) { var a = r() * 6.283, d = Math.sqrt(r()); bloomDot(g, 13 + Math.cos(a) * d * 10, 12 + Math.sin(a) * d * 7, cols[i % 3 ? 0 : 1]); }
    outline(o, OUT);
    return { c: o.c, ax: 14, ay: 36 };
  };
  A.stoneLantern = function () {
    var o = pc(20, 34), g = o.g;
    rect(g, 4, 28, 12, 3, ST.mid); rect(g, 4, 28, 12, 1, ST.hi); rect(g, 8, 18, 4, 10, ST.base); rect(g, 8, 18, 1, 10, ST.hi); rect(g, 11, 18, 1, 10, ST.sh);
    rect(g, 4, 16, 12, 2, ST.base); rect(g, 5, 9, 10, 7, ST.mid); rect(g, 5, 9, 2, 7, ST.base);
    rect(g, 7, 11, 6, 5, 0xffe9a8); rect(g, 8, 12, 3, 3, 0xfffbe0); rect(g, 10, 11, 1, 5, ST.dk);
    poly(g, [[2, 9], [18, 9], [13, 4], [7, 4]], function (x, y) { return y === 4 ? ST.hi : x > 12 ? ST.sh : ST.base; });
    rect(g, 9, 2, 2, 2, ST.hi); rect(g, 3, 27, 3, 1, 0x40953e); px(g, 14, 28, 0x66b548);
    outline(o, OUT);
    return { c: o.c, ax: 10, ay: 30, lx: 0, ly: -34 };
  };
  A.arch = function (seed) {
    var r = rng(seed), o = run(1, 2, 60, 6), g = o.g, P = o.P, i;
    var p0 = P(0, -0.5, 0), p1 = P(0, 1.5, 0), H = 42;
    [p0, p1].forEach(function (p) { rect(g, p[0] - 1, p[1] - H, 3, H, IR.m); rect(g, p[0] - 1, p[1] - H, 1, H, IR.l); rect(g, p[0] - 2, p[1] - 2, 5, 2, ST.mid); });
    var pts = [];
    for (i = 0; i <= 40; i++) { var s = i / 40; pts.push([p0[0] + (p1[0] - p0[0]) * s, p0[1] - H + (p1[1] - p0[1]) * s - Math.sin(s * 3.1416) * 13]); }
    pts.forEach(function (p) { rect(g, p[0], p[1], 2, 2, IR.m); rect(g, p[0], p[1] + 4, 1, 1, IR.d); });
    pts.forEach(function (p, j) { if (j % 3 === 0) clump(g, p[0], p[1], 3 + (r() * 2 | 0), LEAF.oak, 0.3, r); });
    [p0, p1].forEach(function (p) { for (var y = 6; y < H; y += 5) clump(g, p[0] + (r() - 0.5) * 3, p[1] - y, 3, LEAF.oak, 0.2, r); });
    pts.forEach(function (p, j) { if (j % 4 === 1) bloomDot(g, p[0] + (r() - 0.5) * 4, p[1] + (r() - 0.5) * 4, pick(r, [0xf08fb0, 0xffd0dc, 0xe0483e, 0xffffff])); });
    [p0, p1].forEach(function (p) { for (var y = 8; y < H; y += 7) bloomDot(g, p[0] + (r() - 0.5) * 5, p[1] - y, pick(r, [0xf08fb0, 0xffd0dc, 0xffffff])); });
    outline(o, OUT);
    return fin(o);
  };
  A.rock = function (seed) {
    var o = pc(22, 16), g = o.g, T = [0x6f6a72, 0x8f8a90, 0xb4aeb0, 0xd8d2cc];
    shEll(g, 9, 9, 8, 5, T); shEll(g, 16, 11, 4.5, 3, T); rect(g, 4, 12, 3, 1, 0x40953e); px(g, 13, 13, 0x66b548);
    outline(o, OUT);
    return { c: o.c, ax: 11, ay: 13 };
  };
  A.mushrooms = function () {
    var o = pc(16, 12), g = o.g;
    [[4, 7, 3], [10, 8, 2.2]].forEach(function (m) {
      rect(g, m[0] - 1, m[1], 2, 3, 0xf6eeda); ell(g, m[0], m[1], m[2], m[2] * 0.7, 0xd8433a); px(g, m[0] - 1, m[1] - 1, 0xffffff); px(g, m[0] + 1, m[1], 0xffffff);
    });
    outline(o, OUT);
    return { c: o.c, ax: 8, ay: 10 };
  };
  A.lily = function (flower) {
    var o = pc(12, 9), g = o.g;
    ell(g, 6, 5, 5, 2.6, function (x, y, nx, ny) { return (nx > 0.3 && Math.abs(ny) < 0.25) ? null : (nx + ny < -0.3 ? 0x86c85a : 0x4f9a4a); });
    if (flower) { rect(g, 4, 2, 3, 2, 0xf6adc8); px(g, 5, 1, 0xffdcea); px(g, 5, 3, 0xffe27a); }
    return { c: o.c, ax: 6, ay: 5 };
  };
  A.reeds = function (seed) {
    var r = rng(seed), o = pc(18, 26), g = o.g;
    for (var i = 0; i < 7; i++) {
      var x = 2 + (r() * 13 | 0), h = 10 + (r() * 12 | 0), c = pick(r, [0x4f913b, 0x7bb244, 0x356f38]);
      for (var t = 0; t < h; t++) px(g, x + Math.round(Math.sin(t * 0.15 + i) * 1.2), 24 - t, c);
      if (i % 2) rect(g, x + Math.round(Math.sin(h * 0.15 + i) * 1.2), 24 - h - 3, 2, 4, 0x74492a);
    }
    return { c: o.c, ax: 9, ay: 24 };
  };

  // griffin statue on a round pedestal (original design)
  A.griffin = function () {
    var o = pc(56, 78), g = o.g, T = [0x6f6458, 0x9a8c78, 0xbfb196, 0xddd1b8, 0xf4ecd8], cx = 28, i;
    function drum(cy, rx, ry, h) {
      for (var x = Math.ceil(cx - rx); x < cx + rx; x++) {
        var nx = (x + 0.5 - cx) / rx, yf = Math.floor(cy + ry * Math.sqrt(1 - nx * nx));
        for (var t = 0; t < h; t++) px(g, x, yf + t, t === h - 1 ? T[0] : nx < -0.4 ? T[3] : nx < 0.35 ? T[2] : T[1]);
      }
      ell(g, cx, cy, rx, ry, function (x, y) { return h2(x, y) < 0.1 ? T[3] : T[4]; });
    }
    drum(64, 20, 9, 7); drum(56, 14, 6.5, 8);
    // tail, haunch, wing (behind), chest, legs, neck, head
    for (i = 0; i <= 14; i++) { var a = i / 14, tx = 38 + Math.sin(a * 2.6) * 7, ty = 50 - a * 17; rect(g, tx, ty, 2, 2, T[2]); }
    shEll(g, 44, 31, 3, 3.4, T);
    shEll(g, 34, 44, 8, 8, T);
    [[30, 26, 11, 17, -0.5], [35, 22, 8, 15, -0.2], [39, 20, 5, 12, 0.1]].forEach(function (w, j) {
      for (var t = 0; t <= w[3]; t++) {
        var k = t / w[3], wx = w[0] + k * w[2] * 0.6 + k * k * 4, wy = w[1] - t + 10, ww = Math.round(w[2] * (1 - k * 0.75));
        rect(g, wx - ww / 2, wy, ww, 1, T[3 - j]); px(g, wx - ww / 2, wy, T[4]);
        if (t % 4 === 3) rect(g, wx - ww / 2 + 1, wy, ww - 1, 1, T[1]);
      }
    });
    shEll(g, 23, 40, 7, 10, T);
    rect(g, 18, 47, 3, 8, T[3]); rect(g, 23, 48, 3, 7, T[2]); rect(g, 16, 54, 5, 2, T[3]); rect(g, 22, 54, 5, 2, T[2]);
    rect(g, 31, 50, 9, 4, T[2]); rect(g, 30, 53, 5, 2, T[2]);
    for (i = 0; i < 4; i++) { rect(g, 19 + i, 28 + i * 2, 7, 2, T[i % 2 ? 2 : 3]); px(g, 18 + i, 29 + i * 2, T[4]); }
    shEll(g, 21, 23, 6, 5.5, T);
    poly(g, [[16, 22], [10, 25], [15, 27], [17, 26]], T[2]); px(g, 11, 25, T[0]); rect(g, 12, 26, 3, 1, T[1]);
    rect(g, 19, 21, 2, 1, T[0]); px(g, 19, 20, T[1]);
    poly(g, [[22, 18], [24, 12], [26, 18]], T[3]); poly(g, [[18, 18], [19, 13], [21, 17]], T[4]);
    outline(o, 0x4a4048);
    return { c: o.c, ax: cx, ay: 70 };
  };

  // ---------- tiered fountain: static base + animated water frames ----------
  A.fountain = function () {
    var W = 132, H = 122, cx = 66, gy0 = 88, RX = 57, RY = 28.5, ry0 = gy0 - 9;
    var o = pc(W, H), g = o.g, x, t, f;
    var WA = [0x2f6f9c, 0x4a8fba, 0x6cb0d2, 0xa6d8ea, 0xe4f6fb];
    for (x = cx - RX; x < cx + RX; x++) {                      // basin wall
      var nx = (x + 0.5 - cx) / RX, yf = Math.floor(ry0 + RY * Math.sqrt(1 - nx * nx)), ang = Math.round(Math.asin(nx) * 30);
      for (t = 0; t < 11; t++) {
        var b = nx < -0.55 ? ST.hi : nx < 0.1 ? ST.base : nx < 0.6 ? ST.mid : ST.sh, c = b;
        if (t < 2) c = nx < 0.3 ? ST.hi : ST.base; else if (t === 2) c = ST.dk;
        else if (t === 9) c = ST.sh; else if (t === 10) c = ST.dk;
        else if (ang % 8 === 0) c = mix(b, ST.dk, 0.6);
        else if (t === 4 || t === 7) c = h2(x, t) < 0.6 ? mix(b, ST.dk, 0.35) : b;
        px(g, x, yf + t, c);
      }
    }
    ell(g, cx, ry0, RX, RY, function (xx, yy, nx2, ny2) {    // rim top
      var a2 = Math.atan2(ny2, nx2);
      if (Math.round(a2 * 40) % 13 === 0) return ST.mid;
      return h2(xx, yy) < 0.1 ? ST.base : (nx2 + ny2 < -0.2 ? 0xffffff : ST.hi);
    });
    ell(g, cx, ry0, 50, 25, ST.sh);
    ell(g, cx, ry0, 50, 25, function (xx, yy, nx2, ny2) {     // water with a visible back wall
      var bx = (xx + 0.5 - cx) / 50, by = (yy + 0.5 - (ry0 + 4)) / 25;
      if (bx * bx + by * by > 1) return (yy - ry0) % 2 ? ST.sh : ST.dk;
      var n = fbm(xx * 0.09, yy * 0.3) + (bay(xx, yy) - 0.5) * 0.15 - (by < -0.55 ? 0.25 : 0);
      return WA[n < 0.34 ? 0 : n < 0.56 ? 1 : n < 0.74 ? 2 : 3];
    });
    function column(yTop, yBot, hw) {
      for (var y = yTop; y <= yBot; y++) for (var xx = -hw; xx < hw; xx++) {
        var q = (xx + hw) / (2 * hw), w = y > yBot - 3 || y < yTop + 2 ? 1 : 0;
        px(g, cx + xx, y, q < 0.25 ? ST.hi : q < 0.6 ? ST.base : q < 0.85 ? ST.mid : ST.sh);
        if (w) { px(g, cx - hw - 1, y, ST.base); px(g, cx + hw, y, ST.sh); }
      }
    }
    function bowl(cy, rx, ry, under, wr) {
      ell(g, cx, cy, rx, under, function (xx, yy, nx2, ny2) {
        if (ny2 < 0) return null;
        var v = -(nx2 * 0.8) - ny2 * 0.5 + (bay(xx, yy) - 0.5) * 0.3;
        return v > 0.35 ? ST.base : v > -0.2 ? ST.mid : v > -0.75 ? ST.sh : ST.dk;
      });
      ell(g, cx, cy, rx, ry, function (xx, yy, nx2, ny2) { return nx2 + ny2 < -0.1 ? 0xffffff : ST.hi; });
      ell(g, cx, cy, rx - 1, ry - 0.6, function (xx, yy, nx2, ny2) { return ny2 > 0.55 ? ST.base : null; });
      ell(g, cx, cy, rx - wr, ry - wr * 0.5, function (xx, yy, nx2, ny2) {
        return ny2 < -0.5 ? WA[0] : (h2(xx, yy >> 1) < 0.25 ? WA[3] : nx2 < -0.2 ? WA[2] : WA[1]);
      });
    }
    column(ry0 - 14, ry0 + 5, 7); ell(g, cx, ry0 + 6, 12, 5, WA[2]); ell(g, cx, ry0 + 5, 9, 3.6, ST.base);
    column(ry0 - 14, ry0 + 4, 6);
    bowl(ry0 - 27, 28, 11.5, 19, 3);
    column(ry0 - 40, ry0 - 27, 4);
    bowl(ry0 - 49, 15, 6.5, 12, 2);
    rect(g, cx - 1, ry0 - 58, 2, 9, ST.base); px(g, cx - 1, ry0 - 58, ST.hi);
    shEll(g, cx, ry0 - 58, 3.4, 3.4, STT); rect(g, cx - 1, ry0 - 64, 2, 3, ST.hi);
    outline(o, ST.ol);

    var frames = [];
    for (f = 0; f < 4; f++) {
      var w = pc(W, H), q = w.g;
      // ripples in the basin
      [0, 1, 2].forEach(function (k) {
        var rr = 16 + ((k * 11 + f * 3) % 30);
        for (var a = 0; a < 6.283; a += 0.05) {
          if (((a * 9 + k * 3 + f) | 0) % 3 === 0) continue;
          var ex = cx + Math.cos(a) * rr * 1.5, ey = ry0 + 5 + Math.sin(a) * rr * 0.75;
          var bx2 = (ex - cx) / 49, by2 = (ey - (ry0 + 4)) / 24;
          if (bx2 * bx2 + by2 * by2 < 1 && Math.hypot((ex - cx) / 12, (ey - ry0 - 5) / 5) > 1) px(q, ex, ey, WA[4], 0.55);
        }
      });
      function stream(x0, y0, x1, y1, wd) {
        var n = Math.round(y1 - y0);
        for (var s = 0; s <= n; s++) {
          var k = s / n, sx = x0 + (x1 - x0) * k * k, sy = y0 + s, ph = (s + 4 - f * 2 + Math.round(x0)) % 5;
          if (ph < 0) ph += 5;
          if (ph === 4) continue;
          rect(q, sx, sy, wd, 1, ph < 2 ? WA[4] : WA[3], ph < 2 ? 0.95 : 0.8);
        }
        var sp = f % 2 ? 2 : 3;
        rect(q, x1 - sp, y1, sp * 2 + wd, 1, WA[4], 0.9); px(q, x1 - sp - 1 + (f % 3), y1 - 2, WA[4]); px(q, x1 + sp + 1 - (f % 2), y1 - 1 - (f % 2), WA[4]);
      }
      [20, 55, 90, 125, 160].forEach(function (d) {
        var a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        stream(cx + c * 28, ry0 - 27 + s * 11.5, cx + c * 34, ry0 + 5 + s * 13, 2);
      });
      [30, 90, 150].forEach(function (d) {
        var a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        stream(cx + c * 15, ry0 - 49 + s * 6.5, cx + c * 19, ry0 - 27 + s * 6, 1);
      });
      [-1, 1].forEach(function (sd) {                          // top jet
        for (var s = 0; s <= 8; s++) {
          if ((s + f) % 3 === 0) continue;
          var k = s / 8; px(q, cx + sd * k * 7 - (sd < 0 ? 1 : 0), ry0 - 66 + (k * k * 16 - k * 8), WA[4]);
        }
      });
      rect(q, cx - 1, ry0 - 67 - (f % 2), 2, 3, WA[4]);
      frames.push(w.c);
    }
    return { base: { c: o.c, ax: cx, ay: gy0 }, frames: frames };
  };

  // ---------- low slabs (drawn as ground decals) ----------
  A.dais = function () {
    var o = pc(92, 58), g = o.g, cx = 46, cy = 26, x, t;
    function ring(rx, ry, yc, h) {
      for (x = Math.ceil(cx - rx); x < cx + rx; x++) {
        var nx = (x + 0.5 - cx) / rx, yf = Math.floor(yc + ry * Math.sqrt(1 - nx * nx));
        for (t = 0; t < h; t++) px(g, x, yf + t, t === h - 1 ? ST.dk : (Math.round(Math.asin(nx) * 20) % 6 === 0) ? ST.dk : nx < -0.3 ? ST.base : nx < 0.4 ? ST.mid : ST.sh);
      }
    }
    ring(42, 21, cy + 4, 3); ell(g, cx, cy + 4, 42, 21, function (xx, yy) { return h2(xx, yy) < 0.15 ? ST.mid : ST.base; });
    ring(36, 18, cy, 4);
    ell(g, cx, cy, 36, 18, function (xx, yy, nx, ny) {
      var r = Math.sqrt(nx * nx + ny * ny), a = Math.atan2(ny, nx), band = Math.floor(r * 4), fr = r * 4 - band;
      var N = [1, 8, 14, 20][band], fa = ((a / 6.2832 + 1) * N + band * 0.5) % 1;
      if (band > 0 && (fr < 0.08 || fa < 0.06)) return ST.sh;
      if (band === 0) return h2(xx, yy) < 0.2 ? GOLD : 0xd9c08a;
      var hh = h2(band * 31 + Math.floor(((a / 6.2832 + 1) * N + band * 0.5)), 5);
      return hh < 0.3 ? ST.hi : hh < 0.7 ? 0xefe2c4 : ST.base;
    });
    return { c: o.c, ax: cx, ay: cy + 4 };
  };
  // raised overlook slab for nx x ny cells plus one extra column on the +gx side for the steps (rows s0..s1)
  A.overlook = function (nx, ny, s0, s1, Z, flagFn) {
    var r = rng(77), o = run(nx + 1, ny, Z + 4), g = o.g, i;
    isoBox(o, nx - 0.5, s0 - 0.5, nx + 0.1, s1 + 0.5, 0, Math.round(Z / 3), stoneTop(), stoneFace(true, 5, 9, false), stoneFace(false, 5, 9, false));
    isoBox(o, nx - 0.5, s0 - 0.5, nx - 0.2, s1 + 0.5, 0, Math.round(Z * 2 / 3), stoneTop(), stoneFace(true, 5, 9, false), stoneFace(false, 5, 9, false));
    isoBox(o, -0.5, -0.5, nx - 0.5, ny - 0.5, 0, Z, function (x, y) {
      var a = ((x - o.ox) / 16 + (y - o.oy + Z) / 8) / 2, b = ((y - o.oy + Z) / 8 - (x - o.ox) / 16) / 2;
      return flagFn(a, b, x, y);
    }, stoneFace(true, 4, 10, true), stoneFace(false, 4, 10, true));
    for (i = 0; i < 40; i++) {                                   // ivy on the right face
      var b0 = r() * ny - 0.5, p = o.P(nx - 0.5, b0, Z - 2 - r() * (Z - 2));
      if (b0 > s0 - 0.6 && b0 < s1 + 0.6) continue;
      rect(g, p[0], p[1], 2, 1, pick(r, LEAF.oak.slice(1, 5)));
    }
    return fin(o);
  };
})();
