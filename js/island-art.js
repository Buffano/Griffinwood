/* Griffinwood Village - js/island-art.js  (v12)
 * Original procedural art for Brinehaven Isle. Plain browser script; attaches GW.IslandArt.
 * Everything here is painted in code at art-pixel resolution (1 AP = 2 world px, shown at scale 2, NEAREST).
 * Method: a tiny voxel ray-caster. A model is a function solid(a,b,z) over iso axes (a = grid x, b = grid y, in cells; z in AP
 * above the ground plane). Every exposed voxel is plotted with a z-buffer, shaded by face (top lightest, left-facing lighter than
 * right-facing, light from the upper left) and painted by a colour function, so walls get planks, stones, windows, doors and
 * runes by position. A second "glow" canvas collects lit windows and glowing runes for the night pass.
 * Every maker returns { c, ax, ay, glow? } (anchor = the pixel of cell (0,0)'s centre at ground level).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var IA = (GW.IslandArt = GW.IslandArt || {});

  // ---------- tiny maths ----------
  function h2(i, j) {
    var n = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  }
  function h3(i, j, k) { return h2(i * 7 + k * 131, j * 13 + k * 17 + 5); }
  function vn(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    var a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  function fbm(x, y) { return (vn(x, y) + 0.5 * vn(x * 2.03 + 17.3, y * 2.03 + 9.1)) / 1.5; }
  function mix(a, b, t) {
    var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255;
    return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
  }
  function rng(seed) {
    var s = ((seed * 2654435761) | 0) || 88675123;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  }
  IA.h2 = h2; IA.fbm = fbm; IA.vn = vn; IA.mix = mix; IA.rng = rng;

  // ---------- palettes (5-step ramps, dark to light) ----------
  var OUT = 0x2e2238;
  var RAMP = IA.RAMP = {
    stone: [0x5e5a64, 0x817c86, 0xa8a3a8, 0xcfc9c8, 0xece7e0],
    ruin: [0x3f4e4d, 0x5b6c66, 0x81917f, 0xa9b6a0, 0xcad4bd],
    moss: [0x24502f, 0x346f3d, 0x4f9a4c, 0x7cc45c, 0xa8e07c],
    wood: [0x45281a, 0x6b4126, 0x8f5d36, 0xb48049, 0xd5a566],
    drift: [0x6a5e54, 0x8c8074, 0xb0a490, 0xd0c4aa, 0xe8dcc4],
    plaster: [0x9a8a76, 0xbaa98e, 0xd8c9ac, 0xece0c4, 0xfaf1dc],
    blue: [0x243e63, 0x35588a, 0x4e7db4, 0x78a8d8, 0xa6cdee],
    teal: [0x1b4448, 0x2a6a70, 0x438f8c, 0x6ebcb2, 0xa0ddd0],
    red: [0x5e1f23, 0x8f2f2c, 0xb94a3a, 0xde7656, 0xf2a07a],
    slate: [0x232c48, 0x39466c, 0x566790, 0x7b8db6, 0xa6b6d8],
    straw: [0x5e4422, 0x8a6430, 0xb48a42, 0xd8b062, 0xf0d28a],
    ochre: [0x7a4a1c, 0xa4682a, 0xcc8a3a, 0xe8aa56, 0xf8cc84],
    iron: [0x211d34, 0x383254, 0x58507c, 0x8078a6, 0xa8a0cc],
    glass: [0x1b2c4a, 0x2f4d80, 0x4c7ab8, 0x86b6e6, 0xc4e2f8],
    white: [0x8a92a8, 0xb4bccf, 0xd6dce8, 0xeceff6, 0xffffff]
  };
  var GLOW_WIN = 0xffcf6a, GLOW_RUNE = 0x9ff0e0, GLOW_RUNE2 = 0xc2a8ff;
  IA.GLOW_RUNE = GLOW_RUNE;

  // ---------- canvas helpers ----------
  function cnv(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
    var g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    return { c: c, g: g, w: c.width, h: c.height };
  }
  var HEX = {};
  function hexs(c) { return HEX[c] || (HEX[c] = '#' + ('000000' + c.toString(16)).slice(-6)); }
  function R(g, x, y, w, h, c, a) {
    if (a != null) g.globalAlpha = a;
    g.fillStyle = hexs(c); g.fillRect(Math.round(x), Math.round(y), w, h);
    if (a != null) g.globalAlpha = 1;
  }
  function P(g, x, y, c, a) { R(g, x, y, 1, 1, c, a); }
  function line(g, x0, y0, x1, y1, c) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (var i = 0; i <= n; i++) P(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c);
  }
  function outlinePx(o, col) {
    var id = o.g.getImageData(0, 0, o.w, o.h), d = id.data, w = o.w, h = o.h, hit = [], x, y, i;
    function op(xx, yy) { return xx >= 0 && yy >= 0 && xx < w && yy < h && d[(yy * w + xx) * 4 + 3] > 200; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 40) continue;
      if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) hit.push(y * w + x);
    }
    var c = col == null ? OUT : col;
    for (i = 0; i < hit.length; i++) { var k = hit[i] * 4; d[k] = c >> 16 & 255; d[k + 1] = c >> 8 & 255; d[k + 2] = c & 255; d[k + 3] = 255; }
    o.g.putImageData(id, 0, 0);
  }
  // v23: crop a mostly-empty full-island layer to the box that has pixels in it (same picture, far less memory). Returns { c, x, y }.
  IA.trim = function (c) {
    var w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, x, y;
    for (y = 0; y < h; y++) { var row = y * w * 4; for (x = 0; x < w; x++) if (d[row + x * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 0; }
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > w * h * 0.8) return { c: c, x: 0, y: 0 };
    var o = cnv(x1 - x0 + 1, y1 - y0 + 1); o.g.drawImage(c, x0, y0, o.w, o.h, 0, 0, o.w, o.h);
    return { c: o.c, x: x0, y: y0 };
  };
  IA.cnv = cnv; IA.R = R; IA.P = P; IA.line = line; IA.outlinePx = outlinePx;

  function tone(ramp, i) {
    var n = ramp.length, k = Math.round(i * (n - 1) / 4);
    return ramp[k < 0 ? 0 : k >= n ? n - 1 : k];
  }
  IA.tone = tone;
  var FACE = { T: 3.1, L: 2.2, R: 1.15 };           // base ramp index per face (0..4)

  // ---------- the voxel ray-caster ----------
  // S: { a0,a1,b0,b1,zmin?,zmax, solid(a,b,z)->mat|0, color(a,b,z,face,mat)->hex | [hex, glowHex] | null, step?, outline?, ao? }
  // Returns { c, ax, ay, glow }. Anchor = ground-level pixel of cell (0,0)'s centre.
  function vox(S) {
    var sa = S.step || 1 / 32, a0 = S.a0, a1 = S.a1, b0 = S.b0, b1 = S.b1, zmax = S.zmax, zmin = S.zmin || 0;
    var xmin = Math.floor((a0 - b1) * 16) - 2, xmax = Math.ceil((a1 - b0) * 16) + 3;
    var ymin = Math.floor((a0 + b0) * 8 - zmax) - 3, ymax = Math.ceil((a1 + b1) * 8 - zmin) + 3;
    var W = xmax - xmin, H = ymax - ymin;
    var zb = new Int16Array(W * H).fill(-9999), col = new Int32Array(W * H).fill(-1), gl = new Int32Array(W * H).fill(-1);
    var nA = Math.round((a1 - a0) / sa), nB = Math.round((b1 - b0) / sa), solid = S.solid, ia, ib, z, a, b, m, k;
    var e = sa * 1.5, hasGlow = false;
    // v52: from the top down and the front back, so whatever is already covered is never worked out. The highest face on a pixel wins, and
    //   the nearest of equals, exactly as when this ran the other way round (tools/tests/vox_same.py compares the two on every drawing).
    var nC = nA * nB, X = new Int32Array(nC), Y8 = new Float64Array(nC), Y0 = new Int32Array(nC), AS = new Float64Array(nA), BS = new Float64Array(nB), above = new Uint8Array(nC), now = new Uint8Array(nC), sw, i;
    for (ia = 0; ia < nA; ia++) AS[ia] = a0 + (ia + 0.5) * sa;
    for (ib = 0; ib < nB; ib++) BS[ib] = b0 + (ib + 0.5) * sa;
    for (ia = 0; ia < nA; ia++) for (ib = 0; ib < nB; ib++) { i = ia * nB + ib; X[i] = Math.floor((AS[ia] - BS[ib]) * 16) - xmin; var y8 = Y8[i] = (AS[ia] + BS[ib]) * 8, yr = Math.round(y8 - 0.5); Y0[i] = Math.abs(y8 - 0.5 - yr) < 1e-6 ? 1e9 : Math.floor(y8 - 0.5) - ymin; }   // 1e9: right on an edge, so worked out afresh for each z
    for (z = zmin + Math.floor(zmax - zmin); z >= zmin; z--) {
      now.fill(0);                                     // 0: not asked, 1: empty, 2: solid
      for (ia = nA - 1; ia >= 0; ia--) {
        a = AS[ia];
        for (ib = nB - 1; ib >= 0; ib--) {
          i = ia * nB + ib;
          var x = X[i]; if (x < 0 || x >= W) continue;
          var ys = Y0[i], yt; if (ys === 1e9) { ys = Math.floor(Y8[i] - z - 0.5) - ymin; yt = Math.floor(Y8[i] - (z + 1) - 0.5) - ymin; } else { ys -= z; yt = ys - 1; }
          var canS = ys >= 0 && ys < H && z > zb[ys * W + x], canT = yt >= 0 && yt < H && z + 1 > zb[yt * W + x];
          if (!canS && !canT) continue;
          b = BS[ib];
          m = solid(a, b, z);
          if (!m) { now[i] = 1; continue; }
          now[i] = 2;
          var top = above[i] ? above[i] === 1 : !solid(a, b, z + 1);
          if (top ? !canT : !canS) continue;
          var fl = !solid(a, b + e, z), fr = !solid(a + e, b, z);
          if (!top && !fl && !fr) continue;
          var face = top ? 'T' : (fl && (!fr || ((ia + ib) & 1))) ? 'L' : fr ? 'R' : 'L';
          var zz = top ? z + 1 : z;
          k = (top ? yt : ys) * W + x;
          var r = S.color(a, b, zz, face, m, top);
          if (r == null) continue;
          zb[k] = zz;
          if (typeof r === 'number') { col[k] = r; gl[k] = -1; }
          else { col[k] = r[0]; gl[k] = r[1] == null ? -1 : r[1]; if (r[1] != null) hasGlow = true; }
        }
      }
      sw = above; above = now; now = sw;
    }
    var o = cnv(W, H), id = o.g.createImageData(W, H), d = id.data, gc = null, gd = null, gi = null;
    if (hasGlow) { gc = cnv(W, H); gi = gc.g.createImageData(W, H); gd = gi.data; }
    for (k = 0; k < W * H; k++) {
      var c = col[k];
      if (c < 0) continue;
      d[k * 4] = c >> 16 & 255; d[k * 4 + 1] = c >> 8 & 255; d[k * 4 + 2] = c & 255; d[k * 4 + 3] = 255;
      if (gd && gl[k] >= 0) { var q = gl[k]; gd[k * 4] = q >> 16 & 255; gd[k * 4 + 1] = q >> 8 & 255; gd[k * 4 + 2] = q & 255; gd[k * 4 + 3] = 255; }
    }
    o.g.putImageData(id, 0, 0);
    if (gc) gc.g.putImageData(gi, 0, 0);
    if (S.outline !== false) outlinePx(o, S.outline == null ? OUT : S.outline);
    return { c: o.c, ax: -xmin, ay: -ymin, w: W, h: H, glow: gc ? gc.c : null };
  }
  IA.vox = vox;

  // shaded colour from a ramp; d = detail offset in ramp steps, with a little dither noise
  function shade(ramp, face, d, hx, hy) {
    var i = FACE[face] + (d || 0);
    if (hx != null) { var q = h2(hx, hy); if (q < 0.07) i += 0.9; else if (q > 0.94) i -= 0.9; }
    return tone(ramp, i);
  }
  IA.shade = shade;
  function mshade(face, d, hx, hy) { return shade(RAMP.moss, face, (d || 0) - 0.95, hx, hy); }

  // ---------- rune glyphs (original angular marks, seeded) ----------
  var GLYPHS = [];
  (function () {
    var r = rng(2024), n, g, i, j;
    for (n = 0; n < 14; n++) {
      g = [];
      for (j = 0; j < 7; j++) g.push([0, 0, 0, 0, 0]);
      var kind = (r() * 3) | 0, s = 1 + ((r() * 3) | 0);
      for (j = 0; j < 7; j++) g[j][2] = 1;                         // spine
      if (kind === 0) { g[1][1] = 1; g[0][0] = 1; g[1][3] = 1; g[0][4] = 1; g[4][1] = 1; g[5][0] = 1; }
      else if (kind === 1) { g[1][3] = 1; g[2][4] = 1; g[3][3] = 1; g[4][1] = 1; g[5][0] = 1; g[3][0] = 1; }
      else { g[0][1] = 1; g[0][3] = 1; g[3][1] = 1; g[3][3] = 1; g[5][4] = 1; g[6][0] = 1; }
      for (i = 0; i < s; i++) { var yy = (r() * 7) | 0, xx = r() < 0.5 ? 0 : 4; g[yy][xx] = 1; }
      GLYPHS.push(g);
    }
  })();
  IA.GLYPHS = GLYPHS;
  function glyphAt(gi, x, y) { var g = GLYPHS[gi % GLYPHS.length]; return (y >= 0 && y < 7 && x >= 0 && x < 5 && g[y][x]) ? 1 : 0; }
  IA.glyphAt = glyphAt;

  // ---------- generic helpers for shapes ----------
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }

  // ======================================================================================================
  // HOUSES (cottages and the tavern)
  // ======================================================================================================
  // o: { nx, ny, wallH, roofH, ridge:'a'|'b', wall:{ramp,style:'clap'|'plaster'|'stone'|'timber', trim}, roof:{ramp,style:'shingle'|'tile'|'thatch'},
  //      door:{face:'R'|'L', at:cell offset along the face, w, h, ramp}, wins:[{face, at, z, w, h, shutter}], storeys, chim:{a,b,h}, seed, flowerboxes }
  IA.house = function (o) {
    var nx = o.nx, ny = o.ny, wallH = o.wallH, roofH = o.roofH, ridgeA = o.ridge !== 'b', seed = o.seed || 1;
    var A0 = -0.5 + 0.03, A1 = nx - 0.5 - 0.03, B0 = -0.5 + 0.03, B1 = ny - 0.5 - 0.03, oh = 0.2;
    var ac = (A0 + A1) / 2, bc = (B0 + B1) / 2, W = o.wall, RF = o.roof, D = o.door, wins = o.wins || [], ch = o.chim, stor = o.storeys || 1;
    var halfSpan = ridgeA ? (B1 - B0) / 2 : (A1 - A0) / 2;
    function roofH_at(a, b, ext) {                                    // height of roof surface above the eave line
      var d = ridgeA ? Math.abs(b - bc) : Math.abs(a - ac), hs = halfSpan + ext;
      return roofH * Math.max(0, 1 - d / hs) * (hs / (halfSpan + oh));
    }
    function inWall(a, b) { return a >= A0 && a <= A1 && b >= B0 && b <= B1; }
    function inRoof(a, b) { return a >= A0 - oh && a <= A1 + oh && b >= B0 - oh && b <= B1 + oh; }
    function inChim(a, b) { return ch && Math.abs(a - ch.a) < 0.17 && Math.abs(b - ch.b) < 0.17; }
    function solid(a, b, z) {
      if (z < 0) return 0;
      if (inChim(a, b) && z < wallH + (ch.h || 26)) return 3;
      if (inWall(a, b)) {
        if (z < wallH) return 1;
        var hg = roofH * Math.max(0, 1 - (ridgeA ? Math.abs(b - bc) : Math.abs(a - ac)) / halfSpan);   // gable fill
        if (z < wallH + hg) { return (ridgeA ? (a > A1 - 0.1 || a < A0 + 0.1) : (b > B1 - 0.1 || b < B0 + 0.1)) ? 1 : 2; }
      }
      if (inRoof(a, b)) {
        var rh = roofH_at(a, b, oh);
        if (z >= wallH && z < wallH + Math.max(3, rh + 2)) return 2;
      }
      return 0;
    }
    // window / door tests on a face. face R: plane a = A1, along-face coordinate s = b - B0. face L: plane b = B1, s = a - A0.
    function featureAt(face, s, z) {
      if (D && D.face === face) {
        var dw = (D.w || 0.72) / 2, dh = D.h || 20;
        if (Math.abs(s - D.at) < dw && z < dh) return { k: 'door', u: (s - D.at) / dw, v: z / dh };
        if (Math.abs(s - D.at) < dw + 0.1 && z < dh + 2) return { k: 'frame' };
      }
      for (var i = 0; i < wins.length; i++) {
        var w = wins[i];
        if (w.face !== face) continue;
        var hw = (w.w || 0.5) / 2, hh = w.h || 10;
        if (Math.abs(s - w.at) < hw && z >= w.z && z < w.z + hh) return { k: 'win', w: w, u: (s - w.at) / hw, v: (z - w.z) / hh };
        if (w.shutter && Math.abs(s - w.at) < hw + 0.2 && Math.abs(s - w.at) >= hw && z >= w.z && z < w.z + hh) return { k: 'shut', w: w, side: s > w.at ? 1 : -1 };
        if (Math.abs(s - w.at) < hw + 0.07 && z >= w.z - 1.5 && z < w.z + hh + 1.5) return { k: 'frame' };
        if (o.flowerboxes && w.box && Math.abs(s - w.at) < hw + 0.1 && z >= w.z - 4 && z < w.z - 1) return { k: 'box', s: s };
      }
      return null;
    }
    function wallCol(face, s, z, hx, hy) {
      var rp = W.ramp, st = W.style;
      if (W.base && z < W.baseH) { rp = W.base; st = 'stone'; }
      var d = 0;
      if (st === 'clap') { var row = Math.floor(z / 3); d = (z % 3 === 0 ? -1 : 0) + (h2(row, Math.floor(s * 3)) < 0.08 ? -0.6 : 0) + (z % 3 === 2 ? 0.45 : 0); }
      else if (st === 'stone') {
        var rr = Math.floor(z / 5), off = (rr % 2) * 0.28, bi = Math.floor((s + off) * 3.2), bx = ((s + off) * 3.2) % 1;
        d = (z % 5 === 0 ? -1.4 : 0) + (bx < 0.1 ? -1.2 : 0) + (h2(bi + seed, rr) - 0.5) * 1.1;
      }
      else if (st === 'timber') {
        var cell = (s * 2.1 + seed) % 1;
        var beam = (cell < 0.09) || ((z + 3) % 17 < 2.2);
        if (beam) return shade(RAMP.wood, face, -0.5, hx, hy);
        d = (h2(hx >> 1, hy >> 1) - 0.5) * 0.5;
      }
      else d = (h2(hx >> 1, hy >> 1) - 0.5) * 0.6;
      if (z < 2) d -= 0.9;                                              // dirty footing
      return shade(rp, face, d, hx, hy);
    }
    function roofCol(a, b, z, face, top) {
      var rp = RF.ramp, key = ridgeA ? (b - bc) : (a - ac), along = ridgeA ? a : b, slopeSide = key > 0 ? 1 : -1;
      var ft = ridgeA ? (slopeSide > 0 ? 'L' : 'R') : (slopeSide > 0 ? 'R' : 'L');
      var f2 = top ? ft : face, d = 0, row, sw;
      var dist = Math.abs(key) * 16;                                    // AP from the ridge, roughly
      if (RF.style === 'tile') { row = Math.floor(dist / 2.6); sw = Math.floor((along * 16 + (row % 2) * 3) / 5.4); d = ((dist % 2.6) < 0.7 ? -1.0 : 0.15) + (((along * 16 + (row % 2) * 3) % 5.4) < 0.9 ? -0.8 : 0) + (h2(sw + seed, row) - 0.5) * 0.7; }
      else if (RF.style === 'thatch') { d = (h2(Math.floor(along * 16), Math.floor(dist / 2)) - 0.5) * 1.2 + ((dist % 3) < 0.6 ? -0.6 : 0.1); }
      else { row = Math.floor(dist / 2.2); sw = Math.floor((along * 16 + (row % 2) * 2) / 4); d = ((dist % 2.2) < 0.6 ? -1.0 : 0.1) + (h2(sw + seed * 3, row) - 0.5) * 1.0; }
      if (!top && face !== 'T') d -= 0.4;
      var edge = ridgeA ? Math.abs(a - (slopeSide > 0 ? 0 : 0)) : 0;
      return shade(rp, f2, d, Math.floor(a * 16), Math.floor(b * 16 + z));
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((face === 'R' ? b : a) * 16), hy = face === 'T' ? Math.floor(b * 16) : Math.floor(z);
      if (m === 3) return shade(RAMP.stone, face, (z % 6 === 0 ? -1 : 0) + (h2(hx, hy >> 1) - 0.5), hx, hy);
      if (m === 2) {
        var gableWall = inWall(a, b) && z >= wallH && !(top);
        if (gableWall && !inRoof2(a, b)) return wallCol(face, face === 'R' ? b - B0 : a - A0, z, hx, hy);
        return roofCol(a, b, z, face, top);
      }
      if (top) return shade(RF.ramp, 'T', -0.3, hx, hy);
      var s = face === 'R' ? b - B0 : a - A0, fz = z;
      if (face === 'R' && a < A1 - 0.06) return wallCol(face, s, z, hx, hy);
      if (face === 'L' && b < B1 - 0.06) return wallCol(face, s, z, hx, hy);
      var f = featureAt(face, s, fz);
      if (f) {
        if (f.k === 'door') {
          var dr = D.ramp || RAMP.wood, pl = Math.floor((f.u + 1) * 3.4);
          if (f.v > 0.78 && f.u * f.u + (f.v - 0.78) * 4 > 1.35) return shade(dr, face, -1.2, hx, hy);
          if (Math.abs(f.v - 0.2) < 0.045 || Math.abs(f.v - 0.7) < 0.045) return shade(RAMP.iron, face, 0.4, hx, hy);
          if (f.u > 0.42 && f.u < 0.62 && f.v > 0.4 && f.v < 0.5) return shade(RAMP.ochre, 'T', 0.6, hx, hy);
          return shade(dr, face, (pl % 2 ? -0.5 : 0.2) + (f.v > 0.9 ? -0.7 : 0), hx, hy);
        }
        if (f.k === 'frame') return shade(W.trim || RAMP.wood, face, 0.6, hx, hy);
        if (f.k === 'shut') return shade(f.w.shutter, face, (Math.floor(z) % 2) ? 0.2 : -0.5, hx, hy);
        if (f.k === 'box') return shade(RAMP.wood, face, -0.3, hx, hy);
        if (f.k === 'win') {
          var gx = Math.abs(f.u) < 0.12 || Math.abs(f.v - 0.5) < 0.07;
          if (gx) return shade(W.trim || RAMP.wood, face, 0.5, hx, hy);
          var gcol = shade(RAMP.glass, face, (f.v > 0.55 ? 0.4 : -0.1) + (f.u < -0.2 && f.v > 0.55 ? 0.5 : 0), hx, hy);
          return [gcol, mix(GLOW_WIN, 0xff9a40, clamp(0.4 - f.v * 0.5, 0, 1))];
        }
      }
      return wallCol(face, s, z, hx, hy);
    }
    function inRoof2(a, b) { return a >= A0 - 0.001 && a <= A1 + 0.001 && b >= B0 - 0.001 && b <= B1 + 0.001; }
    var pad = oh + 0.1;
    var mz = wallH + roofH + (ch ? (ch.h || 26) : 0) + 4;
    var out = vox({ a0: A0 - pad, a1: A1 + pad, b0: B0 - pad, b1: B1 + pad, zmax: mz, solid: solid, color: color });
    out.a0 = A0; out.a1 = A1; out.b0 = B0; out.b1 = B1;
    return out;
  };

  // ======================================================================================================
  // LIGHTHOUSE
  // ======================================================================================================
  IA.lighthouse = function (seed) {
    seed = seed || 5;
    var H = 112, rBase = 1.05, rTop = 0.66, cx = 0, cy = 0, galZ = H, lanH = 16, doorZ = 22;
    function rAt(z) { return rBase + (rTop - rBase) * clamp(z / H, 0, 1); }
    function solid(a, b, z) {
      if (z < 0) return 0;
      var dx = a - cx, dy = b - cy, d = Math.hypot(dx, dy);
      if (z < 6) { var rr = rBase + 0.22 - z * 0.012; if (d < rr) return 5; }                        // footing
      if (z < H) return d < rAt(z) ? 1 : 0;
      if (z < H + 3) return d < rTop + 0.3 && d > 0.2 ? 2 : (d < rTop + 0.3 ? 2 : 0);              // gallery floor
      if (z < H + 9) { var rr2 = rTop + 0.28; if (d < rr2 && d > rr2 - 0.05 && (Math.floor(Math.atan2(dy, dx) * 9 + 9.4) % 2 === 0 || z > H + 7)) return 4; }  // railing posts
      if (z >= H + 3 && z < H + 3 + lanH) { var rl = 0.44; if (d < rl) return (d > rl - 0.07 || z > H + lanH) ? 6 : 7; }   // lantern room (glass inside frame)
      if (z >= H + 3 + lanH && z < H + 3 + lanH + 4) return d < 0.52 ? 8 : 0;                         // lantern roof lip
      if (z >= H + 3 + lanH + 4 && z < H + 3 + lanH + 15) { var k = (z - (H + 3 + lanH + 4)) / 11; return d < 0.5 * (1 - k) + 0.03 ? 8 : 0; }
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var ang = Math.atan2(b - cy, a - cx), hx = Math.floor(ang * 40), hy = Math.floor(z);
      if (m === 5) return shade(RAMP.stone, face, (z % 3 === 0 ? -0.9 : 0.1) + (h2(hx, hy) - 0.5), hx, hy);
      if (m === 1) {
        var band = (z > 36 && z < 54) || (z > 78 && z < 96);
        if (face === 'T') return shade(RAMP.stone, 'T', 0, hx, hy);
        // door on the +b ('L') side at ang ~ 90deg
        var da = ang - Math.PI / 2;
        if (z < 22 && Math.abs(da) < 0.2) {
          var u = da / 0.2, v = z / 22;
          if (v > 0.8 && u * u + (v - 0.8) * 5 > 1.3) return shade(RAMP.stone, face, -1, hx, hy);
          if (Math.abs(v - 0.5) < 0.04) return shade(RAMP.iron, face, 0.5, hx, hy);
          return shade(RAMP.wood, face, (Math.floor((u + 1) * 3) % 2) ? -0.4 : 0.3, hx, hy);
        }
        if (z < 22 && Math.abs(da) < 0.27 && z < 24) return shade(RAMP.stone, face, 1, hx, hy);
        // small windows spiralling up
        for (var wz = 32; wz < H - 8; wz += 22) {
          var wa = Math.PI * 0.5 - 0.45 + ((wz / 22) % 2) * 0.9;
          if (Math.abs(ang - wa) < 0.1 && z >= wz && z < wz + 8) {
            var iy = (z - wz) / 8;
            if (Math.abs(ang - wa) < 0.015 || Math.abs(iy - 0.5) < 0.05) return shade(RAMP.stone, face, 0.6, hx, hy);
            return [shade(RAMP.glass, face, 0.2, hx, hy), GLOW_WIN];
          }
        }
        if (band) return shade(RAMP.teal, face, (z % 4 === 0 ? -0.6 : 0.1) + (h2(hx, hy >> 1) - 0.5) * 0.5, hx, hy);
        var courses = Math.floor(z / 6), off = (courses % 2) * 0.5, bi = Math.floor(ang * 14 + off), bx = (ang * 14 + off) % 1;
        var d = (z % 6 === 0 ? -0.9 : 0) + (Math.abs(bx) < 0.07 ? -0.8 : 0) + (h2(bi + seed, courses) - 0.5) * 0.7;
        return shade(RAMP.plaster, face, d + 0.2, hx, hy);
      }
      if (m === 2) return shade(RAMP.stone, face, face === 'T' ? 0.5 : -0.4, hx, hy);
      if (m === 4) return shade(RAMP.iron, face, 0.3, hx, hy);
      if (m === 6) return shade(RAMP.iron, face, 0.3, hx, hy);
      if (m === 7) return [shade(RAMP.glass, face, 1.1, hx, hy), 0xfff0a0];
      if (m === 8) return shade(RAMP.teal, face === 'T' ? 'T' : face, z > H + 12 + lanH ? 0.5 : 0, hx, hy);
      return shade(RAMP.stone, face, 0, hx, hy);
    }
    var o = vox({ a0: -1.4, a1: 1.4, b0: -1.4, b1: 1.4, zmax: H + 3 + lanH + 16, solid: solid, color: color });
    o.lampY = -(H + 3 + lanH * 0.5);                                   // lantern room centre, px above the anchor
    o.H = H + 3 + lanH * 0.5;
    return o;
  };

  // ======================================================================================================
  // BOATS (clinker rowboats, bow toward +a; use flipX for the other way, rotate with `axis:'b'` to lie along b)
  // ======================================================================================================
  // o: { len (cells), wid (cells), ramp (hull), trim, axis:'a'|'b', upturned, oars, seed, lantern, sail (furled) }
  IA.boat = function (o) {
    var len = o.len || 2.2, wid = o.wid || 0.8, axisB = o.axis === 'b', hull = o.ramp || RAMP.teal, trim = o.trim || RAMP.wood, up = !!o.upturned, seed = o.seed || 3;
    var hl = len / 2, hw = wid / 2, Hh = up ? 9 : 8;
    function prof(s) { var q = clamp(Math.abs(s) / hl, 0, 1); return Math.pow(1 - Math.pow(q, 2.2), 0.62); }
    function solid(a0, b0, z) {
      var s = axisB ? b0 : a0, t = axisB ? a0 : b0;
      if (z < 0) return 0;
      var w = hw * prof(s), bowLift = Math.pow(Math.abs(s) / hl, 3) * 4.5;
      if (up) { var hh = Hh * Math.max(0, 1 - (t / (w + 0.001)) ** 2) ** 0.5; if (Math.abs(t) <= w && z < hh + bowLift * 0.4) return 1; if (z < 1.4 && Math.abs(t) < w * 1.02) return 1; return 0; }
      var depth = 1.8 + (z - 1.5);                                      // hull shell thickness in plan
      var base = z < 2 ? 0.55 + z * 0.22 : 1;                           // narrower keel
      var wz = w * (z < 2 ? 0.5 + z * 0.25 : 1) * (1 + (z - 2) * 0.012);
      if (z >= Hh + bowLift * 0.5) return 0;
      if (Math.abs(t) > wz) return 0;
      if (z < 2) return 1;                                              // keel and bottom
      var wall = 0.055 + (z > Hh - 1.6 ? 0.012 : 0);
      if (Math.abs(t) > wz - wall) return z > Hh - 1.5 + bowLift * 0.5 ? 2 : 1;       // gunwale / planking
      if (z < 3.2) return 3;                                           // floor boards
      if (Math.abs(s) < 0.04 && z < 6) return 0;
      // thwarts (seats)
      var ts = [-0.4 * hl, 0.15 * hl, 0.6 * hl];
      for (var i = 0; i < ts.length; i++) if (Math.abs(s - ts[i]) < 0.07 && z < 5.5 && z >= 3.2) return 4;
      return 0;
    }
    function color(a0, b0, z, face, m, top) {
      var s = axisB ? b0 : a0, t = axisB ? a0 : b0, hx = Math.floor(s * 20), hy = Math.floor(z);
      if (m === 2) return shade(trim, face, 0.6, hx, hy);
      if (m === 3) return shade(RAMP.wood, face, -0.5 + (Math.floor(t * 16) % 2) * 0.5, hx, hy);
      if (m === 4) return shade(RAMP.wood, face, 0.4, hx, hy);
      var plank = Math.floor(z / 2.2), d = (z % 2.2 < 0.7 ? -0.9 : 0.1) + (h2(plank, Math.floor(s * 5) + seed) - 0.5) * 0.5;
      if (up && top) d += 0.2;
      if (!up && z > Hh - 4 && Math.abs(Math.abs(t) - hw * prof(s) * 0.98) < 0.1 && (plank === 2)) return shade(RAMP.cream || RAMP.plaster, face, 0, hx, hy);
      return shade(hull, face, d, hx, hy);
    }
    var ex = hl + 0.2, ey = hw + 0.2;
    var out = vox({ a0: axisB ? -ey : -ex, a1: axisB ? ey : ex, b0: axisB ? -ex : -ey, b1: axisB ? ex : ey, zmax: Hh + 12, solid: solid, color: color });
    // oars shipped at the sides, a lantern or a coiled rope on the floor, drawn flat on top
    var g = out.c.getContext('2d');
    if (o.oars && !up) {
      var cxp = out.ax, cyp = out.ay;
      var oa = axisB ? [-14, 6] : [14, 6], ob = axisB ? [14, 6] : [-14, 6];
      line(g, cxp + oa[0] - 12, cyp - 12, cxp + oa[0] + 12, cyp - 2, 0x8a5a30); line(g, cxp + oa[0] - 12, cyp - 11, cxp + oa[0] + 12, cyp - 1, 0xb48049);
      R(g, cxp + oa[0] + 12, cyp - 3, 3, 2, 0xd5a566);
    }
    return out;
  };

  // ======================================================================================================
  // DOCK / PIER (deck along +a), nx cells long, ny cells wide. top plane at z=0; posts rise above, piles drop below.
  // ======================================================================================================
  IA.pier = function (o) {
    var nx = o.nx, ny = o.ny, seed = o.seed || 7, A0 = -0.5, A1 = nx - 0.5, B0 = -0.5, B1 = ny - 0.5;
    function post(a, b) {
      var pa = [], i, j;
      for (i = 0; i <= nx; i++) { pa.push([A0 + i, B0 + 0.04], [A0 + i, B1 - 0.04]); }
      for (i = 0; i < pa.length; i++) if (Math.abs(a - pa[i][0]) < 0.075 && Math.abs(b - pa[i][1]) < 0.075) return pa[i];
      return null;
    }
    function solid(a, b, z) {
      if (z < -9) return 0;
      var inD = a >= A0 && a <= A1 && b >= B0 && b <= B1;
      if (inD && z >= -3 && z < 1) return 1;
      var ps = post(a, b);
      if (ps && z >= -9 && z < (o.deckOnly ? 0 : (h2(Math.round(ps[0] * 3), Math.round(ps[1] * 3)) < 0.5 ? 9 : 5))) return 2;
      // under-deck beams
      if (inD && z >= -6 && z < -3 && (Math.abs(((a - A0) % 1) - 0.5) < 0.05)) return 3;
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor(a * 16), hy = Math.floor(b * 16);
      if (m === 2) return shade(RAMP.wood, face, -0.6 + (z > 7 ? 0.4 : 0) + (h2(hx, Math.floor(z / 2)) - 0.5), Math.floor(a * 8), Math.floor(z));
      if (m === 3) return shade(RAMP.wood, face, -1.5, hx, hy);
      if (top) {
        var pl = Math.floor((b - B0) * 6.4), d = ((((b - B0) * 6.4) % 1) < 0.14 ? -1.1 : 0.2) + (h2(pl + seed, Math.floor((a * 2 + (pl % 2) * 0.7))) - 0.5) * 0.9;
        if ((((a - A0) * 2.7) % 1) < 0.05 && h2(pl, hx) < 0.5) d -= 0.8;
        return shade(RAMP.wood, 'T', d + 0.3, hx, hy);
      }
      return shade(RAMP.wood, face, z < -1 ? -0.9 : -0.2, hx, z);
    }
    var out = vox({ a0: A0 - 0.1, a1: A1 + 0.1, b0: B0 - 0.1, b1: B1 + 0.1, zmin: -9, zmax: 11, solid: solid, color: color });
    return out;
  };

  // a single mooring post (rises above the deck; placed separately so people sort in front of / behind it)
  IA.piling = function (h, seed) {
    seed = seed || 1;
    function solid(a, b, z) { return z >= 0 && z < h && Math.abs(a) < 0.085 && Math.abs(b) < 0.085 ? 1 : (z >= h - 3 && z < h - 1 && Math.abs(a) < 0.12 && Math.abs(b) < 0.12 ? 2 : 0); }
    function color(a, b, z, face, m) {
      var hx = Math.floor(a * 30), hy = Math.floor(z);
      if (m === 2) return shade(RAMP.drift, face, 0.2, hx, hy);                         // rope wrap
      return shade(RAMP.wood, face, -0.4 + (z > h - 1.5 ? 0.6 : 0) + (h2(hx, hy) - 0.5), hx, hy);
    }
    return vox({ a0: -0.2, a1: 0.2, b0: -0.2, b1: 0.2, zmax: h + 1, solid: solid, color: color });
  };

  // ======================================================================================================
  // STANDING STONES / PILLARS / ALTAR / RUIN GATE
  // ======================================================================================================
  // Standing stone: tall rough slab leaning a little; hum:true carves a glowing spiral rune.
  IA.stone = function (o) {
    var seed = o.seed || 1, Hh = o.h || 36, w = o.w || 0.3, d = o.d || 0.22, lean = o.lean || 0, broken = o.broken, rune = o.rune, glyph = o.glyph || 0;
    function prof(z) {                                                  // slab outline wobbles with height
      var k = z / Hh, ww = w * (0.92 - 0.2 * k * k + (h2(seed, Math.floor(z / 4)) - 0.5) * 0.12), dd = d * (0.95 - 0.25 * k);
      return [ww, dd];
    }
    function top(z, a, b) {
      if (!broken) return Hh + (h2(Math.floor(a * 18), Math.floor(b * 18)) - 0.5) * 3 - Math.abs(a) * 5 * (1 - 0.2 * seed % 1);
      return Hh * 0.85 - (a + 0.5 * w) * 14 * (broken > 0 ? 1 : -1) + (h2(Math.floor(a * 10), seed) - 0.5) * 4;
    }
    function solid(a, b, z) {
      if (z < 0) return 0;
      var p = prof(z), sh = lean * z / Hh;
      var aa = a - sh;
      if (Math.abs(aa) > p[0] || Math.abs(b) > p[1]) return 0;
      if (z > top(z, aa, b)) return 0;
      return 1;
    }
    function color(a, b, z, face, m, tp) {
      var hx = Math.floor((face === 'R' ? b : a) * 18), hy = Math.floor(z), sh = lean * z / Hh;
      var mossy = fbm(a * 7 + seed * 3, z * 0.12 + b * 3) + (1 - z / Hh) * 0.35 + (tp ? 0.5 : 0);
      var base = (face === 'T') ? 'T' : face;
      if (tp && mossy > 0.7 || (z < 5 && mossy > 0.78) || (mossy > 1.02)) return mshade(base, (h2(hx, hy) - 0.5) * 0.8 - 0.1, hx, hy);
      var d = (h2(Math.floor(a * 6) + seed, Math.floor(z / 3)) - 0.5) * 1.0 + (z % 9 === 0 ? -0.5 : 0);
      if (rune && face !== 'T' && z > Hh * 0.3 && z < Hh * 0.8) {
        var fa = face === 'R' ? (b + d * 0) : (a - sh), gx = Math.floor((fa + 0.14) * 18), gyy = Math.floor((Hh * 0.68 - z) / 1.5);
        var gi = glyphAt(glyph + Math.floor(z / 11), gx, ((z - Hh * 0.3) % 11) > 8 ? -1 : Math.floor(((z - Hh * 0.3) % 11)));
        if (rune === 'spiral') {
          var cx = Math.hypot((fa) * 17, (z - Hh * 0.55) * 0.9), ang = Math.atan2((z - Hh * 0.55), fa * 17);
          if (cx < 7 && Math.abs(((cx * 1.1 + ang * 1.15) % 3.14159)) < 0.55) return [shade(RAMP.ruin, base, -1.6, hx, hy), GLOW_RUNE];
        } else if (gi) return [shade(RAMP.ruin, base, -1.6, hx, hy), GLOW_RUNE];
      }
      return shade(RAMP.ruin, base, d, hx, hy);
    }
    return vox({ a0: -w - 0.2 - Math.abs(lean) * 0.4, a1: w + 0.2 + Math.abs(lean) * 0.4, b0: -d - 0.1, b1: d + 0.1, zmax: Hh + 4, solid: solid, color: color });
  };

  // fluted pillar (full / broken) and a fallen drum
  IA.pillar = function (o) {
    var seed = o.seed || 1, Hh = o.h || 40, r = 0.3;
    function solid(a, b, z) {
      if (z < 0) return 0;
      var d = Math.hypot(a, b);
      if (z < 4) return d < r + 0.1 ? 2 : 0;                                       // plinth
      if (z > Hh) return 0;
      if (z > Hh - 4 && !o.broken) return d < r + 0.09 ? 3 : 0;                    // capital
      var top = o.broken ? Hh - 6 * Math.abs(Math.sin(Math.atan2(b, a) * 1.5 + seed)) : Hh;
      if (z > top) return 0;
      return d < r * (1 + 0.04 * Math.sin(Math.atan2(b, a) * 8)) ? 1 : 0;
    }
    function color(a, b, z, face, m, tp) {
      var ang = Math.atan2(b, a), hx = Math.floor(ang * 20), hy = Math.floor(z);
      var mossy = fbm(ang * 2 + seed, z * 0.1) + (1 - z / Hh) * 0.5 + (tp ? 0.45 : 0);
      if (mossy > 0.95 || (tp && mossy > 0.55)) return mshade(face, (h2(hx, hy) - 0.5) * 0.7, hx, hy);
      var d = (Math.sin(ang * 8) > 0.55 ? 0.5 : -0.2) + (h2(Math.floor(ang * 5), Math.floor(z / 6)) - 0.5) * 0.8 + (m !== 1 ? 0.3 : 0);
      return shade(RAMP.ruin, face, d, hx, hy);
    }
    return vox({ a0: -0.55, a1: 0.55, b0: -0.55, b1: 0.55, zmax: Hh + 2, solid: solid, color: color });
  };
  IA.drum = function (seed) {                                                         // fallen column drum lying along a
    function solid(a, b, z) { var dz = z - 4.5, d = Math.hypot(b * 16, dz); return a > -0.45 && a < 0.45 && d < 5 && z >= 0 ? 1 : 0; }
    function color(a, b, z, face, m, tp) {
      var hx = Math.floor(a * 16), hy = Math.floor(z), mo = fbm(a * 5 + seed, b * 5) + (tp ? 0.5 : 0);
      if (mo > 0.82) return mshade(face, 0, hx, hy);
      return shade(RAMP.ruin, face, (Math.abs(a) > 0.4 ? 0.7 : 0) + (h2(hx, hy) - 0.5) * 0.6, hx, hy);
    }
    return vox({ a0: -0.55, a1: 0.55, b0: -0.4, b1: 0.4, zmax: 11, solid: solid, color: color });
  };

  // dry altar-fountain: round stepped basin, pedestal, hollow bowl; empty, leaf-strewn, with a glowing rune ring on the rim at night
  IA.altar = function () {
    function solid(a, b, z) {
      var d = Math.hypot(a, b) , ang = Math.atan2(b, a);
      if (z < 0) return 0;
      if (z < 4) return d < 1.05 ? 1 : 0;                                         // wide step
      if (z < 9) { var rr = 0.88 + (z - 4) * 0.012; if (d < rr) { return (d > rr - 0.12 || z < 5) ? 2 : (z < 6 ? 5 : 0); } return 0; }   // dry basin wall
      if (z < 11) { var rr2 = 0.88; if (d < rr2 && d > rr2 - 0.12) return 2; }
      if (z < 22) { var pr = 0.2 + 0.05 * Math.sin((z - 9) * 0.5) ; if (d < pr) return 3; }     // pedestal
      if (z < 24 && d < 0.36) return 3;
      if (z < 28) { var br = 0.36 + (z - 24) * 0.1; if (d < br && (d > br - 0.12 || z < 26)) return d < br - 0.12 ? 5 : 3; }     // upper bowl
      return 0;
    }
    function color(a, b, z, face, m, tp) {
      var ang = Math.atan2(b, a), hx = Math.floor(ang * 18), hy = Math.floor(z), d = Math.hypot(a, b);
      var mossy = fbm(a * 6 + 4, b * 6) + (z < 5 ? 0.25 : 0) + (tp && z < 12 ? 0.18 : 0);
      if (m === 5) return shade(RAMP.drift, 'L', -1 + (h2(hx, hy) - 0.5) * 1.4, hx, hy);               // dust and dry leaves in the basin
      if (mossy > 0.86) return mshade(face, (h2(hx, hy) - 0.5) * 0.9, hx, hy);
      if (m === 2 && z > 9 && z < 12 && face !== 'L' && Math.abs(Math.sin(ang * 6)) < 0.3) return [shade(RAMP.ruin, face, -1.2, hx, hy), GLOW_RUNE];
      var dd = (m === 3 ? 0.3 : 0) + (Math.sin(ang * 8 + 1) > 0.7 ? -0.5 : 0.1) + (h2(hx, hy) - 0.5) * 0.8 + (z % 5 === 0 ? -0.6 : 0);
      return shade(RAMP.ruin, face, dd, hx, hy);
    }
    return vox({ a0: -1.2, a1: 1.2, b0: -1.2, b1: 1.2, zmax: 30, solid: solid, color: color });
  };

  // The sealed gate: a crumbled mossy wall (face toward +a) with a runed arch and a sealed stone door in a deep reveal.
  IA.gate = function () {
    var wB0 = -2.6, wB1 = 2.6, T = 0.6, Hh = 60, aw = 0.95, ah = 44;                 // wall spans b in [-2.2,2.2], thickness T along a (a from -T..0)
    function crown(b) {                                                              // crumbled skyline
      var base = Hh - 14 * sstep(0.6, 2.6, b) - 7 * sstep(0.6, 2.6, -b) + (h2(Math.floor(b * 8), 4) - 0.5) * 6;
      return base - (b > 1.5 ? (b - 1.5) * 9 : 0);
    }
    function inArch(b, z) {
      if (Math.abs(b) >= aw) return false;
      if (z < ah - aw * 20) return true;
      var dz = (z - (ah - aw * 20)) / 20; return b * b + dz * dz < aw * aw;
    }
    function solid(a, b, z) {
      if (z < 0 || b < wB0 || b > wB1 || a < -T || a > 0) return 0;
      var cz = crown(b);
      if (z > cz) return 0;
      var reveal = a > -0.3;
      if (inArch(b, z) && reveal) return 0;                                         // deep reveal around the door
      if (inArch(b, z) && a > -0.35) return 2;                                      // the sealed door slab
      return 1;
    }
    function color(a, b, z, face, m, tp) {
      var hx = Math.floor(b * 16), hy = Math.floor(z);
      var mossy = fbm(b * 3 + 11, z * 0.07) * 0.9 + (1 - z / Hh) * 0.28 + (tp ? 0.55 : 0) + (Math.abs(b) > 1.4 ? 0.12 : 0);
      if (m === 2) {                                                                // door slab with a carved ring and glyph column
        var u = b / aw, v = (z - 2) / (ah - 2);
        var ring = Math.abs(Math.hypot(u * 7.5, (v - 0.5) * 17) - 6.2);
        var col = shade(RAMP.stone, 'R', -0.5 + (h2(hx, hy) - 0.5) * 0.6 + (Math.abs(u) < 0.04 ? -0.8 : 0), hx, hy);
        if (ring < 0.7) return [shade(RAMP.ruin, 'R', -1.8, hx, hy), GLOW_RUNE];
        for (var gi = 0; gi < 5; gi++) {
          var gzc = 7 + gi * 6.6;
          if (Math.abs(b) < 0.32) { var gxx = Math.floor((b + 0.2) * 16), gyy = Math.floor(gzc + 3 - z); if (glyphAt(gi * 3 + 1, gxx, gyy)) return [shade(RAMP.ruin, 'R', -2, hx, hy), GLOW_RUNE2]; }
        }
        if (mossy > 0.95 && z < 8) return mshade('R', -0.4, hx, hy);
        return col;
      }
      // keystone arch ring: voussoirs
      var dz = (z - (ah - aw * 20)) / 20, ra = Math.hypot(b, dz);
      if (z > ah - aw * 20 - 2 && ra > aw - 0.02 && ra < aw + 0.2 && face !== 'T') {
        var vs = Math.floor(Math.atan2(dz, b) * 6);
        return shade(RAMP.stone, face, (vs % 2 ? 0.7 : -0.1), hx, hy);
      }
      if (mossy > 0.9) return mshade(face, (h2(hx, hy) - 0.5) * 0.9 + (mossy > 1.15 ? 0.4 : 0), hx, hy);
      // stone courses
      var row = Math.floor(z / 6), off = (row % 2) * 0.22, bi = Math.floor((b + off) * 3.6), bx = ((b + off) * 3.6) % 1;
      var d = (z % 6 === 0 ? -1.1 : 0) + (Math.abs(bx) < 0.08 ? -1 : 0) + (h2(bi + 31, row) - 0.5) * 1.0;
      // faint runes carved on the pilasters at night
      if (face !== 'T' && Math.abs(Math.abs(b) - 1.9) < 0.2 && z > 10 && z < 46) {
        var gx2 = Math.floor((Math.abs(b) - 1.7) * 16), gy2 = Math.floor((z - 10) % 12);
        if (gy2 < 7 && glyphAt(Math.floor((z - 10) / 12) + (b > 0 ? 5 : 0), gx2, 6 - gy2)) return [shade(RAMP.ruin, face, -1.4, hx, hy), GLOW_RUNE];
      }
      return shade(RAMP.ruin, face, d + (face === 'R' ? 0 : 0.2), hx, hy);
    }
    var o = vox({ a0: -T - 0.1, a1: 0.1, b0: wB0 - 0.1, b1: wB1 + 0.1, zmax: Hh + 2, solid: solid, color: color });
    o.doorTopZ = ah;
    return o;
  };

  // ======================================================================================================
  // RACKS AND NETS
  // ======================================================================================================
  // fish drying rack along a, n cells: posts, two cross poles, hanging split fish
  IA.fishRack = function (n, seed) {
    seed = seed || 3;
    var A1 = n - 0.5, A0 = -0.5;
    function solid(a, b, z) {
      if (z < 0) return 0;
      var px = false, i;
      for (i = 0; i <= n; i++) if (Math.abs(a - (A0 + i * (n) / n)) < 0.05 && Math.abs(b) < 0.05 && z < 26) return 1;   // posts at cell edges
      if (a > A0 && a < A1 + 0.05 && Math.abs(b) < 0.035 && ((z >= 22 && z < 24) || (z >= 12 && z < 13.5))) return 2;      // poles
      if (z > 4 && z < 22 && Math.abs(b) < 0.03 && a > A0 + 0.1 && a < A1) {                                              // hanging fish
        var f = Math.floor((a - A0) * 3.4), fa = ((a - A0) * 3.4) % 1, len = 9 + h2(f, seed) * 4;
        if (fa > 0.16 && fa < 0.7 && z < 22 && z > 22 - len - (fa > 0.4 ? 0 : 0) && z > 12 - (h2(f + 9, seed) > 0.6 ? 3 : 0)) return 3 + (h2(f, seed + 4) > 0.55 ? 1 : 0);
      }
      return 0;
    }
    function color(a, b, z, face, m) {
      var hx = Math.floor(a * 18), hy = Math.floor(z);
      if (m === 1) return shade(RAMP.wood, face, -0.2 + (h2(hx, hy) - 0.5), hx, hy);
      if (m === 2) return shade(RAMP.wood, face, 0.5, hx, hy);
      var fz = z; var body = m === 3 ? RAMP.straw : RAMP.drift;
      var c = shade(m === 3 ? RAMP.ochre : RAMP.drift, 'L', (z % 3 === 0 ? -0.5 : 0.2), hx, hy);
      if (z > 20) return shade(RAMP.iron, 'L', 0, hx, hy);                      // fish tails/heads near the pole
      return c;
    }
    return vox({ a0: A0 - 0.1, a1: A1 + 0.1, b0: -0.2, b1: 0.2, zmax: 28, solid: solid, color: color });
  };

  // net rack: two tall posts with a big draped net (mesh holes) and glass floats; spans n cells along a (or b with axis)
  IA.netRack = function (n, axis, seed) {
    seed = seed || 5;
    var axB = axis === 'b', A0 = -0.5, A1 = n - 0.5, Hh = 34;
    function solid(a0, b0, z) {
      var a = axB ? b0 : a0, b = axB ? a0 : b0;
      if (z < 0) return 0;
      if ((Math.abs(a - (A0 + 0.08)) < 0.06 || Math.abs(a - (A1 - 0.08)) < 0.06) && Math.abs(b) < 0.06 && z < Hh + 3) return 1;
      if (a > A0 && a < A1 && Math.abs(b) < 0.03 && z >= Hh - 1 && z < Hh + 1) return 2;                  // top pole
      if (a > A0 + 0.1 && a < A1 - 0.1 && Math.abs(b) < 0.03 && z > 5 && z < Hh - 1) {
        var sag = Math.sin(((a - A0) / n) * Math.PI * 4) * 1.2, droop = 4 + (Math.abs(Math.sin(((a - A0) / n) * 9)) * 7);
        if (z > Hh - 2 - droop * 2.2 - sag) return 3;
      }
      return 0;
    }
    function color(a0, b0, z, face, m) {
      var a = axB ? b0 : a0, hx = Math.floor(a * 18), hy = Math.floor(z);
      if (m === 1) return shade(RAMP.wood, face, -0.3 + (h2(hx, hy) - 0.5), hx, hy);
      if (m === 2) return shade(RAMP.wood, face, 0.4, hx, hy);
      // diamond mesh
      var u = a * 16 + z * 1, v = a * 16 - z * 1, mesh = (((u % 5) + 5) % 5 < 1.1) || (((v % 5) + 5) % 5 < 1.1);
      if (!mesh) return null;
      var tp = (z > Hh - 6 && (hx % 6 === 0));
      if (tp) return shade(RAMP.glass, 'T', 1.4 - (hx % 12 === 0 ? 0 : 0.8), hx, hy);                      // glass floats
      return shade(RAMP.straw, face, -1.1 + (h2(hx, hy) - 0.5) * 0.5, hx, hy);
    }
    var o = vox({ a0: axB ? -0.15 : A0 - 0.1, a1: axB ? 0.15 : A1 + 0.1, b0: axB ? A0 - 0.1 : -0.15, b1: axB ? A1 + 0.1 : 0.15, zmax: Hh + 5, solid: solid, color: color });
    return o;
  };

  // stacked lobster pots (wicker cages) and a coil of rope
  IA.pots = function (seed) {
    function solid(a, b, z) {
      var s1 = Math.abs(a + 0.12) < 0.24 && Math.abs(b) < 0.2 && z < 9, s2 = Math.abs(a - 0.25) < 0.2 && Math.abs(b - 0.18) < 0.17 && z < 8, s3 = Math.abs(a + 0.05) < 0.2 && Math.abs(b + 0.02) < 0.16 && z >= 9 && z < 16;
      return (s1 || s2 || s3) ? 1 : 0;
    }
    function color(a, b, z, face, m, tp) {
      var hx = Math.floor((a + b) * 16), hy = Math.floor(z), edge = (Math.floor(a * 14 + b * 14) % 3 === 0) || (Math.floor(z) % 4 === 0);
      if (tp) return shade(RAMP.straw, 'T', 0.3, hx, hy);
      if (edge) return shade(RAMP.wood, face, 0.1, hx, hy);
      return shade(RAMP.straw, face, -1.4 + (h2(hx, hy) - 0.5) * 0.7, hx, hy);
    }
    return vox({ a0: -0.5, a1: 0.5, b0: -0.4, b1: 0.4, zmax: 18, solid: solid, color: color });
  };

  // ======================================================================================================
  // 2D PIECES: hanging tavern sign, harbour post lamp, flag, seal rock, buoy, bucket with a fish
  // ======================================================================================================
  IA.tavernSign = function () {
    var o = cnv(46, 56), g = o.g, i;
    R(g, 3, 6, 3, 48, 0x4a2c1c); R(g, 3, 6, 1, 48, 0x6b4126); R(g, 3, 52, 7, 3, 0x2e1a12);               // post
    R(g, 3, 6, 36, 3, 0x2e2238); R(g, 3, 6, 36, 1, 0x58507c);                                                // iron arm
    line(g, 6, 22, 14, 9, 0x2e2238); line(g, 6, 21, 14, 8, 0x58507c);                                       // brace
    R(g, 14, 9, 1, 4, 0x2e2238); R(g, 33, 9, 1, 4, 0x2e2238);                                                 // hangers
    var bx = 10, by = 13, bw = 28, bh = 24;
    R(g, bx - 1, by - 1, bw + 2, bh + 2, 0x2e2238);
    R(g, bx, by, bw, bh, 0x2f6a78);                                                                          // teal board
    R(g, bx, by, bw, 2, 0x5ab0b8); R(g, bx, by, 2, bh, 0x4a98a2); R(g, bx + bw - 2, by, 2, bh, 0x1d4651); R(g, bx, by + bh - 2, bw, 2, 0x1d4651);
    for (i = 0; i < 8; i++) P(g, bx + 3 + i * 3, by + 3 + ((i * 7) % 3), 0x3f8590);
    // anchor emblem, cream
    var cx = bx + 14, cy = by + 12, c = 0xf6eeda, d = 0xc8bc9a;
    R(g, cx - 1, cy - 8, 3, 3, c); R(g, cx, cy - 7, 1, 1, 0x2f6a78);                                        // ring
    R(g, cx, cy - 5, 1, 14, c); R(g, cx - 4, cy - 3, 9, 2, c);                                               // shank + stock
    for (i = 0; i < 6; i++) { P(g, cx - 1 - i, cy + 6 + (i > 3 ? 4 - i : i) * 0 + Math.floor(i * 0.6), c); P(g, cx + 1 + i, cy + 6 + Math.floor(i * 0.6), c); }
    P(g, cx - 7, cy + 4, c); P(g, cx + 7, cy + 4, c); P(g, cx - 7, cy + 3, c); P(g, cx + 7, cy + 3, c);
    R(g, cx - 1, cy + 9, 3, 1, d);
    // rope border dots
    for (i = 0; i < 7; i++) { P(g, bx + 3 + i * 4, by + bh - 4, d); }
    outlinePx(o, OUT);
    return { c: o.c, ax: 5, ay: 54 };
  };

  IA.postLamp = function () {                                                                              // harbour post-lantern: wooden post, iron hook, ship lantern
    var o = cnv(26, 58), g = o.g;
    R(g, 10, 14, 4, 40, 0x6b4126); R(g, 10, 14, 1, 40, 0x8f5d36); R(g, 13, 14, 1, 40, 0x45281a);
    R(g, 8, 52, 8, 4, 0x4a2c1c); R(g, 8, 52, 8, 1, 0x6b4126);
    R(g, 9, 24, 6, 2, 0x58507c); R(g, 9, 38, 6, 1, 0x383254);
    R(g, 10, 12, 10, 2, 0x383254); R(g, 17, 12, 2, 5, 0x383254);                                             // hook arm
    R(g, 14, 17, 10, 14, 0x211d34); R(g, 15, 18, 8, 12, 0xffe9a8); R(g, 16, 19, 4, 8, 0xfffbe0); R(g, 19, 18, 1, 12, 0x6b4126, 0.6);
    R(g, 13, 15, 12, 2, 0x58507c); R(g, 15, 13, 8, 2, 0x383254); R(g, 17, 11, 4, 2, 0x8078a6);
    R(g, 14, 31, 10, 2, 0x58507c);
    outlinePx(o, OUT);
    return { c: o.c, ax: 12, ay: 54, lx: (19 - 12) * 2, ly: (24 - 54) * 2 };
  };

  IA.sealRock = function () {                                                                              // flat wave-washed rock with a wet dark base (in the shallows)
    var o = cnv(60, 30), g = o.g, T = [0x4e4a56, 0x6f6a76, 0x948f98, 0xbab4b8, 0xd8d2d2], x, y;
    for (y = 0; y < 30; y++) for (x = 0; x < 60; x++) {
      var nx = (x - 30) / 28, ny = (y - 17) / 10 + (fbm(x * 0.12, y * 0.2) - 0.5) * 0.5, dd = nx * nx + ny * ny;
      if (dd > 1) continue;
      var top = ny < 0.05 - nx * 0.2, v = top ? 3.2 : 1.4;
      v += (fbm(x * 0.22 + 3, y * 0.4) - 0.5) * 1.4 + (h2(x, y) - 0.5) * 0.5 - (ny > 0.55 ? 1.2 : 0) + (nx < -0.4 ? 0.4 : 0);
      if (ny > 0.4 && ny < 0.72) v -= 0.9;                                                                   // wet line
      P(g, x, y, T[clamp(Math.round(v), 0, 4)]);
      if (top && fbm(x * 0.3, y * 0.5) > 0.74 && ny < -0.1) P(g, x, y, RAMP.moss[2 + ((x + y) & 1)]);       // tiny moss tufts
    }
    R(g, 8, 25, 44, 1, 0x2a2840, 0.35);
    outlinePx(o, OUT);
    return { c: o.c, ax: 30, ay: 22 };
  };

  IA.smallRock = function (seed, big) {
    var w = big ? 36 : 22, h = big ? 26 : 16, o = cnv(w, h), g = o.g, T = [0x4e4a56, 0x6f6a76, 0x948f98, 0xbab4b8, 0xd8d2d2], x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var nx = (x - w / 2) / (w / 2 - 1), ny = (y - h * 0.58) / (h * 0.4) + (fbm(x * 0.2 + seed, y * 0.3) - 0.5) * 0.6;
      if (nx * nx + ny * ny > 1) continue;
      var v = 2.2 - nx * 0.9 - ny * 0.9 + (h2(x + seed, y) - 0.5) * 0.7 + (fbm(x * 0.4 + seed, y * 0.5) - 0.5) * 0.8;
      P(g, x, y, T[clamp(Math.round(v), 0, 4)]);
    }
    R(g, 4, h - 4, 5, 1, RAMP.moss[2]); P(g, 7, h - 5, RAMP.moss[3]);
    outlinePx(o, OUT);
    return { c: o.c, ax: w / 2, ay: h - 3 };
  };

  IA.bucket = function () {                                                                                // wooden bucket with a silver carp mid-flop
    var o = cnv(34, 36), g = o.g, i;
    for (var y = 16; y < 30; y++) { var hw = 6 + (y - 16) * 0.18; for (var x = -Math.round(hw); x < Math.round(hw); x++) { var q = (x + hw) / (2 * hw); P(g, 14 + x, y, (x + 20) % 4 === 0 ? 0x6b4126 : q < 0.3 ? 0xb48049 : q < 0.7 ? 0x8f5d36 : 0x6b4126); } }
    R(g, 7, 20, 14, 1, 0x58507c); R(g, 8, 26, 12, 1, 0x383254);
    for (i = 0; i < 12; i++) { P(g, 14 + 6 - Math.round(Math.sin(i / 11 * 3.14) * 0), 12 + i, 0); }
    R(g, 7, 15, 14, 2, 0x45281a); R(g, 8, 15, 12, 1, 0x211d34);
    line(g, 8, 16, 14, 6, 0x6b4126); line(g, 20, 16, 14, 6, 0x6b4126);
    // the fish: silver body leaping out of the bucket, tail curved
    var fish = [[16, 15, 0xb8c8d8], [17, 14, 0xd8e4ee], [18, 13, 0xd8e4ee], [19, 12, 0xeef4f8], [20, 11, 0xd8e4ee], [21, 10, 0xb8c8d8], [22, 9, 0x8aa0b8], [15, 15, 0x8aa0b8], [18, 12, 0x8aa0b8]];
    fish.forEach(function (f) { R(g, f[0], f[1], 2, 2, f[2]); });
    R(g, 23, 7, 3, 2, 0x8aa0b8); R(g, 24, 5, 2, 2, 0xb8c8d8); R(g, 25, 9, 2, 2, 0x8aa0b8);                  // tail fan
    R(g, 15, 12, 3, 2, 0xb8c8d8); P(g, 15, 12, 0x211d34); P(g, 16, 13, 0xe0483e);                           // head, eye, gill
    for (i = 0; i < 5; i++) P(g, 25 + i, 4 + (i % 2) * 2, 0xcdeef8);                                         // splash drops
    outlinePx(o, OUT);
    return { c: o.c, ax: 14, ay: 30 };
  };

  // little pennant string / flag on the lighthouse? (kept as a single pennant sprite, sways in island.js)
  IA.pennant = function (c1, c2) {
    var o = cnv(20, 12), g = o.g;
    for (var x = 0; x < 18; x++) { var hh = Math.max(1, Math.round(10 * (1 - x / 18))); for (var y = 0; y < hh; y++) P(g, x, y + Math.floor((10 - hh) / 2), (x + y) % 5 === 0 ? c2 : c1); }
    outlinePx(o, OUT);
    return { c: o.c, ax: 1, ay: 5 };
  };

  // buoy (red/white) for the harbour water
  IA.buoy = function () {
    var o = cnv(14, 22), g = o.g;
    for (var y = 6; y < 18; y++) { var hw = Math.round(5 * Math.sin((y - 5) / 13 * 3.14) + 1); for (var x = -hw; x <= hw; x++) P(g, 7 + x, y, (Math.floor((y - 6) / 3) % 2) ? 0xf6eeda : (x < 0 ? 0xde7656 : 0xb94a3a)); }
    R(g, 6, 2, 2, 5, 0x383254); R(g, 5, 1, 4, 2, 0xe9bb4c);
    outlinePx(o, OUT);
    return { c: o.c, ax: 7, ay: 17 };
  };

  // sea grass / beach reed tuft and driftwood, drawn as 2D sprites
  IA.seaGrass = function (seed) {
    var r = rng(seed), o = cnv(22, 22), g = o.g, i;
    for (i = 0; i < 9; i++) {
      var x = 3 + ((r() * 16) | 0), h = 8 + ((r() * 11) | 0), lean = (r() - 0.5) * 6, c = i % 3 === 0 ? 0xd8c070 : i % 3 === 1 ? 0xa6b858 : 0x7aa04a;
      for (var t = 0; t < h; t++) P(g, x + Math.round(lean * (t / h) * (t / h)), 20 - t, t > h - 3 ? mix(c, 0xf0e4a0, 0.5) : c);
    }
    return { c: o.c, ax: 11, ay: 20 };
  };
  IA.driftwood = function (seed) {
    var o = cnv(34, 14), g = o.g;
    for (var x = 2; x < 32; x++) { var y = 8 - Math.round((x - 2) * 0.12) + Math.round(Math.sin(x * 0.5 + seed) * 0.8); R(g, x, y, 1, 3, x % 7 < 2 ? 0xa59780 : 0xc9bda4); P(g, x, y, 0xe6dcc4); P(g, x, y + 2, 0x7a6f5c); }
    R(g, 24, 4, 2, 4, 0xb4a88e); R(g, 26, 3, 2, 3, 0xc9bda4);
    outlinePx(o, OUT);
    return { c: o.c, ax: 17, ay: 11 };
  };
})();
