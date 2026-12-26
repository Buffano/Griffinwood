/* Griffinwood Village - js/home-art.js (v56)  Pictures for Bag-Ending, your own house on the Quay (js/home.js, js/interior-home.js)
 *   GW.HomeArt.house(st)   the house, carved like its neighbors (js/island-art.js). st: { door, roof, chim, win, floor, lamp: mended or not, col: door color }
 *   mortimer(cushion, f)   the armchair: one drawing, wherever he is standing. f 0 still, 1 a creak, 2 leaning on a door
 *   plant(kind, stage)     stage 0 a seed marker, 1 a sprout, 2 leaves, 3 ready     bed()  its planter     duck(f, plate)  jackdaw(f)
 *   sign(n), ladder(), souvenir(g, id, x, y), DOORS, CUSHIONS
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), H = (GW.HomeArt = {}), IA = null;
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return { c: c, g: c.getContext('2d') }; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2 + 1, 1); } }
  H.cv = cv; H.R = R; H.ell = ell;
  function edge(o, col) {                              // a one pixel outline round whatever has been drawn
    var w = o.c.width, h = o.c.height, d = o.g.getImageData(0, 0, w, h), s = new Uint8Array(w * h), i, x, y; for (i = 0; i < w * h; i++) s[i] = d.data[i * 4 + 3] > 120 ? 1 : 0;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (s[i]) continue; if ((x && s[i - 1]) || (x < w - 1 && s[i + 1]) || (y && s[i - w]) || (y < h - 1 && s[i + w])) R(o.g, x, y, 1, 1, col || '#2b2140'); }
    return o;
  }
  H.edge = edge;

  // ------------------------------------------------------------------ the house: tall and thin, with a little glass room on top
  var SHELL = [0x8a4a56, 0xb8686c, 0xdc8f88, 0xf2b6a8, 0xfcd8ca], OLD = [0x6e6664, 0x8e8480, 0xaca29a, 0xc6bcb0, 0xdcd4c8];
  H.DOORS = { sea: ['Sea blue', [0x1d3f6a, 0x2c5f9a, 0x3f86c8, 0x78b4e4, 0xb0daf6], '#3f86c8'], poppy: ['Poppy red', [0x6a1a22, 0x9a2a2e, 0xcc443c, 0xec7a5e, 0xf8ac8a], '#cc443c'], butter: ['Butter yellow', [0x8a5e18, 0xba8626, 0xe8b440, 0xf8d470, 0xffeca8], '#e8b440'], leaf: ['Leaf green', [0x1f4a2c, 0x2f6e3e, 0x4a9a54, 0x82c878, 0xb4e4a4], '#4a9a54'], plum: ['Plum', [0x3c1f4a, 0x5c3272, 0x7f4c9c, 0xac7cc8, 0xd4b0e4], '#7f4c9c'], white: ['Plain white', [0x8a92a8, 0xb4bccf, 0xd6dce8, 0xeceff6, 0xffffff], '#eceff6'] };
  var HC = {};
  H.key = function (st) { return ['door', 'roof', 'chim', 'win', 'floor', 'lamp'].map(function (k) { return st[k] ? 1 : 0; }).join('') + (st.door ? st.col || 'sea' : ''); };
  H.TOP = 94; H.WALL = 46;                             // how tall it stands, for the smoke, the light and the places you can tap
  H.house = function (st) {
    IA = IA || GW.IslandArt; var k = H.key(st); if (HC[k]) return HC[k];
    var RM = IA.RAMP, sh = IA.shade, h2 = IA.h2, A0 = -0.47, A1 = 1.47, oh = 0.2, all = st.door && st.roof && st.chim && st.win && st.floor && st.lamp, WR = all ? SHELL : OLD, WALL = 46, RT = 66, C = 0.5, cw = 0.42, CT = 82, TOP = 94;
    var DR = st.door ? (H.DOORS[st.col] || H.DOORS.sea)[1] : RM.drift;
    function roofHalf(z) { return (A1 - A0) / 2 + oh - (z - WALL) / (RT - WALL) * ((A1 - A0) / 2 + oh - cw); }
    function solid(a, b, z) {
      if (z < 0) return 0;
      var da = Math.abs(a - C), db = Math.abs(b - C), m = Math.max(da, db);
      if (Math.abs(a - 1.2) < 0.15 && Math.abs(b + 0.12) < 0.15) { if (z < 78) return 3; if (!st.chim && z < 84 && Math.max(Math.abs(a - 1.2), Math.abs(b + 0.12)) < 0.13 - (z - 78) * 0.006 && h2(Math.floor(a * 32), Math.floor(b * 32 + z * 7)) > 0.3) return 6; }
      if (!st.chim && z >= 78 && z < 81 && Math.abs(a - 1.2) < 0.27 && Math.abs(b + 0.12) < 0.27) return 6;      // the jackdaw's nest, hanging over the sides
      if (a >= A1 && a < A1 + 0.36 && b > 0.04 && b < 0.96) { if (z >= 3) return 0; if (!st.floor && (Math.floor(b * 16) === 5 || (Math.floor(b * 16) === 10 && a > A1 + 0.14))) return 0; return 5; }   // the front step
      if (z < WALL) return a >= A0 && a <= A1 && b >= A0 && b <= A1 ? 1 : 0;
      if (z < WALL + 2) return m < (A1 - A0) / 2 + oh ? 2 : 0;
      if (z < RT && m < roofHalf(z)) return 2;
      if (z >= RT - 4 && z < CT) return m < cw ? 4 : 0;
      if (z >= CT && z < TOP) return m < (cw + 0.12) * (1 - (z - CT) / (TOP - CT)) + 0.02 ? 7 : 0;
      return 0;
    }
    function hole(a, b, z, face) {                     // three tiles missing, on the sides you can see
      if (st.roof || z < WALL + 2) return false; if (face === 'T') face = a - C > Math.abs(b - C) - 0.02 ? 'R' : 'L'; var s = face === 'R' ? b : a, q = z - WALL;
      return face === 'R' ? (s > 0.55 && s < 0.9 && q > 3 && q < 9) : (s > 0.1 && s < 0.42 && q > 5 && q < 10) || (s > 0.82 && s < 1.06 && q > 11 && q < 15);
    }
    function win(face, s, z) {                         // [center along the wall, z, half width, height]
      var W = face === 'R' ? [[0.5, 27, 0.24, 11]] : [[-0.02, 8, 0.2, 11], [1.02, 8, 0.2, 11], [0.0, 28, 0.2, 10], [1.0, 28, 0.2, 10]];
      for (var i = 0; i < W.length; i++) { var w = W[i], u = (s - w[0]) / w[2], v = (z - w[1]) / w[3]; if (Math.abs(u) < 1 && v >= 0 && v < 1) return { k: 1, u: u, v: v, i: i }; if (Math.abs(s - w[0]) < w[2] + 0.07 && z >= w[1] - 1.5 && z < w[1] + w[3] + 1.5) return { k: 2 }; if (st.win && Math.abs(s - w[0]) < w[2] + 0.2 && z >= w[1] && z < w[1] + w[3]) return { k: 3 }; }
      return null;
    }
    function glass(face, u, v, hx, hy) {
      if (Math.abs(u) < 0.13 || Math.abs(v - 0.5) < 0.07) return sh(RM.white, face, -0.2, hx, hy);
      return [sh(RM.glass, face, (v > 0.55 ? 0.5 : -0.1) + (u < -0.2 && v > 0.55 ? 0.6 : 0), hx, hy), 0xffcf6a];
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((face === 'R' ? b : a) * 16), hy = face === 'T' ? Math.floor(b * 16) : Math.floor(z), s = face === 'R' ? b : a, d;
      if (m === 3) return sh(RM.stone, face, (z % 6 === 0 ? -1 : 0) + (h2(hx, hy >> 1) - 0.5) + (top ? -1.5 : 0), hx, hy);
      if (m === 5) return sh(st.floor ? RM.straw : RM.drift, face, (Math.floor(b * 16) % 3 === 0 ? -1 : 0.2) + (h2(hx, hy) - 0.5) * 0.5, hx, hy);
      if (m === 6) return h2(Math.floor(a * 32), Math.floor(b * 32 + z * 5)) > 0.9 ? 0xf4f6ff : sh(RM.wood, face, (h2(Math.floor(a * 32), Math.floor(z * 3 + b * 32)) - 0.5) * 2.4, hx, hy);
      if (m === 7) return sh(all ? RM.teal : RM.slate, face, (z % 3 === 0 ? -0.8 : 0.2) + (z > TOP - 2 ? 1.4 : 0), hx, hy);
      if (m === 2) {
        if (hole(a, b, z, face)) return 0x2a2230;
        var along = Math.floor(s * 16), row = Math.floor(z / 3);
        d = (z % 3 === 0 ? -1 : 0.2) + (((along + (row % 2) * 2) % 5) === 0 ? -0.7 : 0) + (h2(Math.floor((along + (row % 2) * 2) / 5) + 7, row) - 0.5) * (all ? 0.8 : 1.6);
        return sh(all ? RM.teal : RM.slate, top && z > RT - 2 ? 'T' : face, d, hx, hy);
      }
      if (m === 4) {                                   // the lookout: glass all round
        var u = (s - C) / cw; if (top) return sh(RM.white, 'T', -0.6, hx, hy);
        if (z < RT + 3 || z > CT - 3 || Math.abs(u) > 0.84 || Math.abs(u) < 0.08) return sh(all ? RM.white : RM.plaster, face, z < RT + 3 ? -0.3 : 0.3, hx, hy);
        if (!st.lamp) return sh(RM.glass, face, -0.9 + (u < -0.3 ? 0.4 : 0), hx, hy);
        return Math.abs(u) < 0.42 && z < CT - 6 ? [0xffe9a8, 0xffdc7a] : [0xf6c25e, 0xffb84a];
      }
      if (top) return sh(RM.slate, 'T', -0.3, hx, hy);
      if (face === 'R') {
        var du = (s - 0.5) / 0.29, lean = st.door ? 0 : (z - 10) * 0.004;
        if (Math.abs(du + lean) < 1 && z < 20 - (du * du > 0.55 ? (du * du - 0.55) * 7 : 0)) {
          if (!st.door && du > 0.62) return sh(RM.moss, face, z < 13 ? 0.4 : -0.6, hx, hy);                 // something large and green is leaning on it
          if (st.door && z > 12 && z < 17 && du * du * 6 + (z - 14.5) * (z - 14.5) * 0.3 < 1.4) return [0xffe2a0, 0xffcf6a];
          if (du > 0.42 && du < 0.66 && z > 8 && z < 11) return 0xf0c24c;
          return sh(DR, face, (Math.floor((du + 1) * 3.4) % 2 ? -0.5 : 0.2) + (st.door ? 0.2 : (h2(hx, hy) - 0.5) * 1.6), hx, hy);
        }
        if (Math.abs(s - 0.5) < 0.38 && z < 22) return sh(all ? RM.white : RM.plaster, face, 0.4, hx, hy);
        if (all && Math.abs(s - 0.5) < 0.3 && z >= 22.5 && z < 25.5) return z > 23.4 && z < 24.6 && (hx % 2) ? 0x6a3a24 : 0xf4dca4;          // the name over the door
      }
      var f = win(face, s, z);
      if (f && f.k === 1) { if (!st.win) return h2(hx * 3, hy * 5) > 0.35 ? 0xdfe4e6 : 0xb9c2c8; return glass(face, f.u, f.v, hx, hy); }
      if (f && f.k === 2) return sh(all ? RM.white : RM.plaster, face, 0.4, hx, hy);
      if (f && f.k === 3) return sh(all ? RM.teal : RM.drift, face, Math.floor(z) % 2 ? 0.3 : -0.5, hx, hy);
      d = (z % 3 === 0 ? -0.9 : z % 3 === 2 ? 0.4 : 0) + (h2(hx >> 1, hy >> 1) - 0.5) * (all ? 0.3 : 1.3); if (z < 3) d -= 0.8; if (z > WALL - 3) d -= 0.5;
      return sh(WR, face, d, hx, hy);
    }
    var o = IA.vox({ a0: A0 - 0.3, a1: A1 + 0.5, b0: A0 - 0.3, b1: A1 + 0.3, zmax: TOP + 3, solid: solid, color: color }); HC[k] = o; return o;
  };

  // ------------------------------------------------------------------ Mortimer
  H.CUSHIONS = { mustard: ['Mustard', '#d8a430', '#f0c860', '#a87820'], rose: ['Rose', '#d8708c', '#f0a0b4', '#a84a68'], sky: ['Sky', '#5a94cc', '#94c0e8', '#3a6a9c'], cream: ['Cream', '#e8dcc0', '#fff8e4', '#c0ae88'], plaid: ['Plaid', '#a83a3a', '#e8b44a', '#5a2430'], none: ['No cushion', null, null, null] };
  H.mortimer = function (cu, f) {
    var o = cv(62, 62), g = o.g, q = H.CUSHIONS[cu] || H.CUSHIONS.mustard, y = f === 1 ? 1 : 0, D = '#2f5a3a', M = '#47804e', L = '#629e62', B = '#9ab47a', i;
    R(g, 11, 53, 5, 6, '#6a4220'); R(g, 45, 53, 5, 6, '#6a4220'); R(g, 11, 58, 5, 2, '#c8a050'); R(g, 45, 58, 5, 2, '#c8a050');
    ell(g, 30, 13 + y, 20, 9, M); R(g, 10, 13 + y, 41, 32 - y, M); ell(g, 29, 11 + y, 17, 6, L); R(g, 10, 14 + y, 3, 28, L); R(g, 47, 14 + y, 4, 30, D);
    for (i = 0; i < 3; i++) { R(g, 20 + i * 10, 15 + y, 2, 2, D); R(g, 25 + i * 10 - 10 * (i === 2), 23 + y, 2, 2, D); }                                    // buttons
    R(g, 14, 36 + y, 33, 10 - y, L); R(g, 14, 45, 33, 9, M); R(g, 14, 45, 33, 1, D); R(g, 14, 53, 33, 1, D); for (i = 0; i < 11; i++) R(g, 15 + i * 3, 54, 1, 2, '#d8b860');
    ell(g, 9, 34 + y, 7, 5, L); R(g, 3, 34 + y, 13, 20 - y, M); R(g, 3, 36 + y, 2, 17, L); R(g, 14, 38 + y, 2, 15, D); ell(g, 9, 34 + y, 5, 3, B); ell(g, 8, 33 + y, 3, 1.4, '#c4d0a4');                   // bald on the arms
    ell(g, 52, 34 + y, 7, 5, L); R(g, 46, 34 + y, 13, 20 - y, M); R(g, 57, 36 + y, 2, 17, D); R(g, 46, 38 + y, 1, 15, D); ell(g, 52, 34 + y, 5, 3, B); ell(g, 51, 33 + y, 3, 1.4, '#c4d0a4');
    R(g, 34, 47, 7, 5, '#8a6a3a'); R(g, 35, 48, 5, 3, '#a88a4c'); R(g, 34, 47, 2, 1, '#e8dcc0'); R(g, 39, 51, 2, 1, '#e8dcc0');                                              // a patch
    if (q[1]) { ell(g, 30, 29 + y, 11, 8, q[1]); ell(g, 28, 27 + y, 8, 5, q[2]); if (cu === 'plaid') for (i = -8; i < 9; i += 4) { R(g, 30 + i, 23 + y, 1, 13, q[3]); R(g, 21, 29 + y + i / 2, 19, 1, q[1]); } R(g, 20, 34 + y, 2, 2, q[3]); R(g, 39, 34 + y, 2, 2, q[3]); R(g, 29, 29 + y, 2, 2, q[3]); }
    return edge(o).c;
  };

  // ------------------------------------------------------------------ the garden
  H.bed = function () { var o = cv(30, 20), g = o.g; R(g, 2, 7, 26, 11, '#8a5a34'); R(g, 2, 7, 26, 2, '#c08a54'); R(g, 2, 12, 26, 1, '#6a4226'); R(g, 4, 16, 2, 3, '#5a3820'); R(g, 24, 16, 2, 3, '#5a3820'); ell(g, 15, 7, 12, 3.4, '#5a3a28'); ell(g, 14, 6, 9, 2, '#7a5238'); return edge(o).c; };
  H.PW = 34; H.PH = 46;
  H.plant = function (kind, st) {
    var o = cv(34, 46), g = o.g, i, bx = 17, by = 44, G = '#4f9a4c', GL = '#8cd070', GD = '#2f6e3e';
    function stem(x, h, c) { R(g, x, by - h, 1, h, c || G); } function leaf(x, y, w, d) { for (var n = 0; n < w; n++) R(g, x + n * d, y - (n >> 1), 1, 2, n > w / 2 ? GL : G); }
    if (st === 0) { R(g, 16, by - 9, 2, 9, '#c89a5a'); R(g, 12, by - 14, 10, 7, '#fff6e0'); R(g, 14, by - 12, 6, 1, '#8a7a9a'); R(g, 14, by - 10, 4, 1, '#8a7a9a'); return edge(o).c; }
    if (st === 1) { stem(bx, 5); leaf(bx, by - 5, 4, 1); leaf(bx, by - 5, 4, -1); return edge(o).c; }
    var P = { radish: function (r) { for (i = -2; i < 3; i++) { stem(bx + i * 2, 8 + 3 * (2 - Math.abs(i))); ell(g, bx + i * 4, by - 10 - 3 * (2 - Math.abs(i)), 3, 2.4, i % 2 ? GL : G); } if (r) { ell(g, bx - 6, by - 2, 4, 3.4, '#e0486a'); ell(g, bx + 6, by - 2, 4, 3.4, '#e0486a'); ell(g, bx, by - 1, 4, 3.4, '#f06a88'); R(g, bx - 7, by - 4, 2, 1, '#ffc0cc'); R(g, bx + 5, by - 4, 2, 1, '#ffc0cc'); } },
      sunflower: function (r) { stem(bx, 30); stem(bx + 1, 30, GD); leaf(bx, by - 10, 7, 1); leaf(bx, by - 15, 7, -1); leaf(bx, by - 21, 6, 1); if (r) { for (i = 0; i < 10; i++) ell(g, bx + Math.cos(i * 0.628) * 8, by - 34 + Math.sin(i * 0.628) * 7, 3, 2.6, i % 2 ? '#f8c83c' : '#ffe070'); ell(g, bx, by - 34, 5, 4.6, '#7a4a24'); R(g, bx - 2, by - 35, 1, 1, '#2b2140'); R(g, bx + 2, by - 35, 1, 1, '#2b2140'); R(g, bx - 1, by - 32, 3, 1, '#2b2140'); } else ell(g, bx, by - 31, 3, 3, GL); },
      seapink: function (r) { for (i = -3; i < 4; i++) { ell(g, bx + i * 3, by - 3, 3, 3, i % 2 ? G : GD); if (i % 2 || !i) { stem(bx + i * 3, 13 + (i * 5 % 4)); ell(g, bx + i * 3, by - 14 - (i * 5 % 4), r ? 3 : 1, r ? 2.6 : 1, r ? (i ? '#f28ab4' : '#ffb8d4') : GL); } } },
      moonbell: function (r) { for (i = 0; i < 24; i++) R(g, bx - 6 + Math.sin(i * 0.12) * 11, by - i, 1, 2, G); for (i = 0; i < 24; i++) R(g, bx + 4 - Math.sin(i * 0.1) * 5, by - i, 1, 2, GD); leaf(bx - 2, by - 8, 6, -1); if (r) [[-1, -21], [6, -16], [-4, -24], [9, -24]].forEach(function (q, k) { ell(g, bx + q[0], by + q[1], 3, 3, k % 2 ? '#c4d4ff' : '#e8eeff'); R(g, bx + q[0] - 3, by + q[1] + 2, 7, 2, '#a4b4f4'); R(g, bx + q[0], by + q[1] + 4, 1, 2, '#fff0a0'); }); else ell(g, bx + 5, by - 22, 2, 2, GL); },
      rainlily: function (r) { for (i = -3; i < 4; i++) leaf(bx + (i > 0 ? 1 : -1), by - 4 - Math.abs(i) * 4, 5 + Math.abs(i) * 2, i > 0 ? 1 : -1); stem(bx, 24); if (r) { for (i = -8; i < 9; i++) R(g, bx + i, by - 26 - Math.abs(i) * 0.7, 1, 6, Math.abs(i) % 3 ? '#6aa8e4' : '#a8d4f8'); R(g, bx - 1, by - 32, 3, 5, '#f4d85a'); R(g, bx - 9, by - 22, 1, 3, '#a8dcf4'); R(g, bx + 9, by - 20, 1, 3, '#a8dcf4'); } else ell(g, bx, by - 25, 2, 3, '#a8d4f8'); },
      cloudpuff: function (r) { [[-7, 12], [0, 20], [7, 14]].forEach(function (q) { stem(bx + q[0], q[1]); leaf(bx + q[0], by - 5, 4, q[0] > 0 ? 1 : -1); if (r) { ell(g, bx + q[0], by - q[1] - 5, 6, 4, '#dfe8f8'); ell(g, bx + q[0] - 2, by - q[1] - 7, 4, 3, '#ffffff'); } else ell(g, bx + q[0], by - q[1], 2, 2, '#dfe8f8'); }); },
      lanternfruit: function (r) { for (i = 0; i < 26; i++) R(g, bx + Math.sin(i * 0.2) * 3, by - i, 2, 1, '#8a5a34'); [[-8, 18], [8, 14], [7, 26], [-6, 27]].forEach(function (q) { leaf(bx, by - q[1], 7, q[0] > 0 ? 1 : -1); if (r) { ell(g, bx + q[0], by - q[1] + 5, 4, 5, '#f07a34'); ell(g, bx + q[0] - 1, by - q[1] + 4, 2, 3, '#ffd87a'); R(g, bx + q[0] - 1, by - q[1] - 1, 3, 1, '#6a3a24'); } }); },
      shyfern: function (r) { for (var k = -3; k < 4; k++) for (i = 0; i < 20 - Math.abs(k) * 2; i++) { R(g, bx + k * i * 0.22, by - i, 1, 1, GD); if (i % 3 === 0) R(g, bx + k * i * 0.22 - 2, by - i, 5, 1, k % 2 ? G : GL); } if (r) { ell(g, bx, by - 24, 6, 5, '#8fcf7a'); R(g, bx - 3, by - 25, 1, 2, '#2b2140'); R(g, bx + 3, by - 25, 1, 2, '#2b2140'); R(g, bx - 5, by - 23, 2, 1, '#f2a0bf'); R(g, bx + 4, by - 23, 2, 1, '#f2a0bf'); } },
      dragontulip: function (r) { leaf(bx - 1, by - 3, 11, -1); leaf(bx + 2, by - 3, 11, 1); stem(bx, 22); stem(bx + 1, 22, GD); if (r) { ell(g, bx, by - 27, 7, 7, '#b04ad0'); for (i = 0; i < 3; i++) { R(g, bx - 7 + i * 6, by - 38 + (i % 2) * -2, 3, 8, '#d88af0'); } ell(g, bx - 2, by - 27, 3, 5, '#d88af0'); R(g, bx - 1, by - 40, 3, 3, '#ffb040'); } else ell(g, bx, by - 24, 3, 4, '#8cc070'); } }[kind];
    if (P) P(st >= 3); return edge(o).c;
  };

  // ------------------------------------------------------------------ the ducks (on their plates) and the jackdaw
  H.duck = function (f, plate) { var o = cv(26, 22), g = o.g, y = f ? 1 : 0; if (plate === 'tile') { R(g, 2, 17, 21, 3, '#566790'); R(g, 2, 17, 21, 1, '#7b8db6'); } else if (plate) { ell(g, 12, 18, 10, 2, '#ffffff'); ell(g, 12, 18, 6, 1, '#8ab4e0'); } ell(g, 11, 13, 7, 4.6, '#f4f0e4'); ell(g, 9, 12, 4, 3, '#ffffff'); ell(g, 17, 7 + y, 3.6, 3.4, '#f4f0e4'); R(g, 20, 7 + y, 4, 2, '#f0a030'); R(g, 18, 6 + y, 1, 1, '#2b2140'); R(g, 3, 10, 2, 3, '#ffffff'); return edge(o).c; };
  H.jackdaw = function (f) { var o = cv(22, 20), g = o.g, y = f ? 1 : 0; ell(g, 9, 11, 6, 4.4, '#33304a'); ell(g, 8, 10, 4, 2.6, '#4c4a6c'); ell(g, 15, 5 + y, 3.6, 3.4, '#33304a'); ell(g, 13, 6 + y, 2, 2, '#8a8aa4'); R(g, 18, 5 + y, 3, 1, '#1c1a28'); R(g, 15, 4 + y, 1, 1, '#e4f0ff'); R(g, 0, 11, 5, 2, '#24223a'); R(g, 8, 15, 1, 3, '#1c1a28'); R(g, 11, 15, 1, 3, '#1c1a28'); if (f === 2) { R(g, 20, 5, 1, 7, '#e4e8f0'); ell(g, 20, 12, 1, 1.4, '#ffffff'); } return edge(o).c; };
  H.sign = function (done) { var o = cv(30, 34), g = o.g; R(g, 13, 12, 3, 22, '#7a4e2c'); R(g, 13, 12, 1, 22, '#a87444'); R(g, 2, 2, 26, 14, '#d8ac6c'); R(g, 2, 2, 26, 1, '#f4d8a0'); R(g, 2, 15, 26, 1, '#946434'); if (done) { R(g, 5, 5, 20, 2, '#5a3420'); R(g, 7, 9, 16, 2, '#5a3420'); R(g, 13, 12, 4, 2, '#d6453d'); } else { R(g, 5, 4, 20, 10, '#fff6e0'); R(g, 7, 6, 15, 1, '#5a3420'); R(g, 7, 8, 12, 1, '#5a3420'); R(g, 7, 10, 15, 1, '#5a3420'); R(g, 14, 3, 2, 2, '#d6453d'); } return edge(o).c; };
  H.tile = function () { var o = cv(14, 9), g = o.g; R(g, 1, 3, 12, 4, '#566790'); R(g, 1, 3, 12, 1, '#a6b6d8'); R(g, 6, 3, 1, 4, '#39466c'); return edge(o).c; };

  // ------------------------------------------------------------------ souvenirs: the very pictures in your journal, and three of their own
  H.souvenir = function (g, id, x, y) {
    if (id === 'mushroom-lamp') { ell(g, x + 8, y + 5, 7, 4, '#d6453d'); ell(g, x + 6, y + 3, 3, 1.4, '#f08a7a'); R(g, x + 4, y + 5, 2, 2, '#ffffff'); R(g, x + 10, y + 4, 2, 2, '#ffffff'); R(g, x + 6, y + 9, 5, 6, '#ffe8b0'); R(g, x + 4, y + 15, 9, 1, '#9a6838'); return; }
    if (id === 'thimble') { R(g, x + 4, y + 3, 9, 13, '#a8a2b4'); R(g, x + 5, y + 2, 7, 1, '#c9c4d4'); R(g, x + 5, y + 4, 2, 10, '#e4e0ec'); R(g, x + 3, y + 14, 11, 2, '#8a8498'); for (var i = 0; i < 9; i++) R(g, x + 8 + (i % 3) * 2, y + 5 + Math.floor(i / 3) * 3, 1, 1, '#6a6478'); return; }
    try { GW.Journal.paintIcon(g, id, x, y); } catch (e) { R(g, x + 3, y + 3, 10, 10, '#e8b84a'); }
  };
})();
