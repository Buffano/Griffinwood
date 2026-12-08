/* Griffinwood Village - js/interior-tavern.js (v12)
 * The Salted Anchor, the fishermen's tavern on Brinehaven Isle. No door in the village: the island module opens it with
 * GW.Interior.go('tavern') (it falls back to open() when no room is open); clicking the door inside (or the close button / Esc) leaves.
 * Registers with GW.Interior.addRoom(); load after js/interior.js (and after js/interior-kitchen.js if you want the same load order).
 * Low beams, a big stone hearth, a bar with a back-bar of bottles and tankards, barrels, stools, two round tables, a dart board, a tide
 * and fish chart, mounted trophies (a pike, an old boot), a hung net with glass floats, a small stage corner and a porthole onto the sea.
 * People: Marta Brine (keeper; people[0] drives the "closed" title), Old Wendell Tuck (retired deckhand, darts and dozing) and Rowan Lark
 * (a travelling bard who plays in the evenings), plus Bilge, the ship's cat, asleep on the hearth rug. No Easter egg lives here.
 * All art, characters and jokes are original; nods to other games live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 10, ny: 7, wh: 100 };
  var BRASS = ['#8a5f22', '#c8902a', '#f2c44e', '#fff0a0'], TH = 15, BARH = 17;
  var PEW = ['#5a6070', '#8a92a4', '#c4ccd8', '#eef2f8'];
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
  function fishBody(g, x0, yc, len, th, col, belly, dark) {   // a side-on fish, nose to the right
    for (var x = 0; x < len; x++) {
      var t = x / len, h = Math.max(0.6, th * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)) * (t < 0.12 ? 0.6 : 1)), hh = Math.round(h);
      R(g, x0 + x, yc - hh, 1, hh * 2 + 1, col); if (belly) R(g, x0 + x, yc + Math.round(hh * 0.3), 1, Math.max(1, Math.round(hh * 0.7)), belly);
      if (dark && x % 3 === 1) R(g, x0 + x, yc - hh, 1, Math.max(1, hh - 1), dark);
    }
    R(g, x0 - 3, yc - Math.round(th * 0.8), 3, Math.round(th * 1.6) + 1, col); R(g, x0 - 4, yc - Math.round(th * 0.4) - 1, 1, Math.round(th * 0.8) + 3, dark || col);
  }

  // ------------------------------------------------------------------ props
  function barrel(g, ix, iy, h, bandCol, tap) {
    var c = P(ix, iy, 0), w = 8, j, body = ['#8a5a34', '#7a4c2a', '#9a6a40'];
    shadowOn(g, ix + 0.05, iy + 0.05, 11, 4);
    disc(g, c[0], c[1] - h, w + 1, 5, OUT); R(g, c[0] - w - 1, c[1] - h, 2 * w + 3, h, OUT); disc(g, c[0], c[1], w + 1, 5, OUT);
    for (j = 0; j < h; j++) { var bulge = Math.round(Math.sin((j + 1) / (h + 1) * Math.PI) * 1.4); for (var x = -w - bulge + 1; x <= w + bulge; x++) R(g, c[0] + x, c[1] - h + j, 1, 1, body[((x + 40) >> 1) % 3]); }
    disc(g, c[0], c[1], w, 4, '#7a4c2a'); R(g, c[0] - w, c[1] - h, 2 * w + 1, h, body[1]); for (var xx = -w; xx <= w; xx++) R(g, c[0] + xx, c[1] - h, 1, h, body[((xx + 40) >> 1) % 3]);
    disc(g, c[0], c[1] - h, w, 4, '#b88250'); disc(g, c[0], c[1] - h, w - 2, 2, '#9a6a40'); R(g, c[0] - 2, c[1] - h - 1, 5, 1, '#c8955f');
    [2, h - 4].forEach(function (b) { R(g, c[0] - w - 1, c[1] - b - 1, 2 * w + 3, 2, bandCol || IRON[1]); R(g, c[0] - w - 1, c[1] - b - 1, 2 * w + 3, 1, IRON[0]); });
    R(g, c[0] - w + 1, c[1] - h + 2, 1, h - 4, '#b88250');
    if (tap) { R(g, c[0] + 2, c[1] - 6, 5, 3, OUT); R(g, c[0] + 3, c[1] - 5, 4, 1, BRASS[2]); R(g, c[0] + 6, c[1] - 4, 2, 4, BRASS[1]); R(g, c[0] + 6, c[1] - 1, 2, 1, OUT); }
  }
  function stool(g, ix, iy, h, col) {
    var c = P(ix, iy, 0); shadowOn(g, ix + 0.03, iy + 0.03, 8, 3, 0.22);
    [[-4, 0], [4, 0], [0, 3]].forEach(function (l) { R(g, c[0] + l[0] - 1, c[1] + l[1] - h, 3, h, OUT); R(g, c[0] + l[0], c[1] + l[1] - h, 1, h, WOODH); });
    R(g, c[0] - 4, c[1] - 5, 9, 1, WOODD);
    disc(g, c[0], c[1] - h, 7, 4, OUT); disc(g, c[0], c[1] - h, 6, 3, WOOD); disc(g, c[0], c[1] - h - 1, 5, 2, col || '#a8703c'); R(g, c[0] - 3, c[1] - h - 2, 3, 1, '#e0b27a');
  }
  function tankard(g, p, lid) { R(g, p[0] - 3, p[1] - 7, 7, 7, OUT); R(g, p[0] - 2, p[1] - 6, 5, 6, PEW[1]); R(g, p[0] - 2, p[1] - 6, 2, 6, PEW[3]); R(g, p[0] + 2, p[1] - 6, 1, 6, PEW[0]); R(g, p[0] + 4, p[1] - 5, 2, 4, OUT); R(g, p[0] + 4, p[1] - 4, 1, 2, PEW[2]); R(g, p[0] - 2, p[1] - 7, 5, 1, '#f6ecd8'); if (lid) R(g, p[0] - 2, p[1] - 8, 5, 1, PEW[2]); }
  function jug(g, p, col) { R(g, p[0] - 3, p[1] - 9, 7, 9, OUT); R(g, p[0] - 2, p[1] - 8, 5, 8, col); R(g, p[0] - 2, p[1] - 8, 1, 8, mix(col, '#ffffff', 0.4)); R(g, p[0] + 2, p[1] - 8, 1, 8, mix(col, '#000000', 0.25)); R(g, p[0] - 1, p[1] - 11, 3, 3, OUT); R(g, p[0] - 1, p[1] - 10, 3, 2, mix(col, '#000000', 0.2)); R(g, p[0] + 4, p[1] - 7, 2, 4, OUT); R(g, p[0] + 4, p[1] - 6, 1, 2, col); }
  function bot(g, p, col, tall) { var h = tall ? 12 : 9; R(g, p[0] - 2, p[1] - h, 5, h, OUT); R(g, p[0] - 1, p[1] - h + 3, 3, h - 3, col); R(g, p[0] - 1, p[1] - h + 3, 1, h - 3, mix(col, '#ffffff', 0.45)); R(g, p[0], p[1] - h - 2, 1, 3, OUT); R(g, p[0], p[1] - h - 1, 1, 1, '#c8955f'); R(g, p[0] - 1, p[1] - 4, 3, 2, '#f3ead6'); }
  function lantern(g, x, y, h) { R(g, x - 4, y, 9, h + 2, OUT); R(g, x - 3, y + 1, 7, h, '#ffe9a8'); R(g, x - 3, y + 1, 2, h, '#fffbe0'); R(g, x - 4, y - 1, 9, 1, IRON[1]); R(g, x - 2, y - 3, 5, 2, IRON[1]); R(g, x - 4, y + h + 2, 9, 1, IRON[1]); R(g, x, y + 3, 1, h - 4, '#e0a83a'); }

  // ------------------------------------------------------------------ the room
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH;
    var glows = [], add, rs = rng(77), fU = null;
    function circ(F, cx, cv, r, col) { for (var d = -r; d <= r; d++) { var h = Math.floor(Math.sqrt(r * r - d * d + 0.5)); F(cx + d, cv - h, 1, h * 2 + 1, col); } }
    var K = L.roomKit({
      seed: 5151, door: { none: true },
      plaster: [['#ecd9ae', '#e0c898', '#c8ac78'], ['#cdb48a', '#bfa47a', '#a68c62']],
      wains: { base: '#3a2418', panel: '#5a3a24', hi: '#7a5230', lo: '#26160e', rail: '#7a5230', mid: '#44301e' },
      postsR: [[0, 3], [42, 3], [122, 4], [157, 3]], postsL: [[0, 3], [47, 3], [83, 3], [109, 3]], noWindow: true,
      rug: function (ix, iy) {
        var d = Math.sqrt(Math.pow((ix - 2.5) / 1.0, 2) + Math.pow((iy - 1.85) / 1.25, 2));
        if (d > 1) return null; return d > 0.9 ? '#243556' : d > 0.78 ? '#d8c8a0' : d > 0.6 ? '#9a3a36' : d > 0.5 ? '#d8c8a0' : d > 0.3 ? '#2f4570' : '#c88a3a';
      },
      floorFn: function (ix, iy, x, y) {
        var row = Math.floor(iy / 0.5), off = (row * 1.7) % 2.6, seg = Math.floor((ix + off) / 2.6), fu = (ix + off) / 2.6 - seg, fv = iy / 0.5 - row;
        var t = ((row * 7 + seg * 13) % 6) / 6, c = mix('#8a5c34', '#6e4626', t);
        if (fv < 0.12 || fu < 0.012) c = '#3e2616'; else if (fv < 0.24) c = mix(c, '#b07a48', 0.22);
        if (Math.sin(ix * 7 + row * 2.3) > 0.92) c = mix(c, '#4a2c18', 0.4);
        if (((x * 7 + y * 13) % 11) === 0) c = mix(c, '#3a2416', 0.3);
        var pd = Math.abs((iy - 6.0) + (ix - 0.8) * 0.62); if (pd < 0.55 && ix > 0.4 && ix < 6.5) c = mix(c, '#c8a070', 0.2 * (1 - pd / 0.55));   // worn path, door to bar
        if (ix < 1.7 && iy > 0.3 && iy < 3.0) { var sf = ((Math.floor(ix / 0.55) * 3 + Math.floor(iy / 0.55) * 5) % 4); c = ['#8a8478', '#9a948a', '#7c766c', '#a6a094'][sf]; if (((x + y) % 5) === 0) c = mix(c, '#4a443c', 0.25); if (fv < 0.1) c = '#5a544c'; }
        if (((x * 17 + y * 5) % 23) === 0) c = mix(c, '#f0dca0', 0.5);                                     // sawdust
        return c;
      },
      decor: function (WR, WL, arch) {
        var i;
        // heavy low beams along the tops of both walls, with corbels at the posts
        [WR, WL].forEach(function (W, wi) {
          var len = wi ? NY * 16 : NX * 16;
          W.F(0, WH - 14, len, 11, W.D('#3a2418')); W.F(0, WH - 5, len, 2, W.D('#6a4428')); W.F(0, WH - 14, len, 1, W.D('#1e100a')); W.F(0, WH - 12, len, 1, W.D('#4a3020'));
          for (i = 6; i < len - 4; i += 17 + (i * 3) % 11) W.F(i, WH - 11, 1, 6, W.D('#26160e'));
          (wi ? [47, 83, 109] : [42, 122, 157]).forEach(function (u) { W.F(u - 3, WH - 22, 9, 8, W.D('#3a2418')); W.F(u - 1, WH - 25, 5, 3, W.D('#3a2418')); W.F(u - 3, WH - 22, 9, 1, W.D('#6a4428')); });
        });
        // right wall: the porthole over the stage (glass painted in the overlays), an anchor board under the beam
        circ(WR.F, 146, 60, 14, WR.D('#8a5f22')); circ(WR.F, 146, 60, 13, WR.D('#f2c44e')); circ(WR.F, 146, 60, 11, WR.D('#8a5f22')); circ(WR.F, 146, 60, 10, WR.D('#1e2a44'));
        for (i = 0; i < 8; i++) { var a8 = i / 8 * Math.PI * 2; WR.F(146 + Math.round(Math.cos(a8) * 12.5) - 1, 60 + Math.round(Math.sin(a8) * 12.5) - 1, 2, 2, WR.D('#fff0a0')); }
        // left wall: a plank over the door with an anchor, the door itself
        var du = 85;
        arch(WL.F, du - 4, 30, 0, 56, WL.D('#2a1810')); arch(WL.F, du - 2, 26, 0, 52, WL.D('#4a2c1c'));
        arch(WL.F, du, 22, 2, 46, WL.D('#7a4c2a'));
        for (i = du + 3; i < du + 21; i += 4) WL.F(i, 2, 1, 44, WL.D('#5a3420'));
        WL.F(du, 12, 22, 3, WL.D(IRON[2])); WL.F(du, 32, 22, 3, WL.D(IRON[2])); for (i = du + 2; i < du + 21; i += 6) { WL.F(i, 12, 2, 3, WL.D(IRON[1])); WL.F(i, 32, 2, 3, WL.D(IRON[1])); }
        circ(WL.F, du + 17, 24, 4, WL.D(BRASS[1])); circ(WL.F, du + 17, 24, 3, WL.D('#3a2418')); WL.F(du + 14, 21, 2, 1, WL.D(BRASS[3]));      // brass ring handle
        WL.F(du + 4, 44, 14, 1, WL.D('#b88250'));
        // the glow of the porthole's sill and a clutter of hooks and oilskins at the right of the door
        for (i = 0; i < 3; i++) { WL.F(du + 25 + i * 0, 36 + i * 0, 1, 1, WL.D(IRON[1])); }
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k, x, y;
    add = function (s) { art.statics.push(s); return s; };
    function glowAt(p, r, col, a) { halo(gg, p[0], p[1], r, col, a); }
    // ---- stage corner (right wall, far end): a low platform, a curtain, a music stand and a tip hat
    var sx0 = 8.35, sx1 = 9.95, sy0 = 0.3, sy1 = 2.55, SZ = 5;
    shadowOn(g, 9.2, 1.6, 34, 10, 0.2);
    box(g, sx0, sy0, sx1, sy1, 0, SZ, '#b88250', '#8a5a34', '#6a4228');
    for (k = 0; k < 6; k++) { var pl = P(sx0, sy0 + k * 0.38, SZ), pm = P(sx1, sy0 + k * 0.38, SZ); line(g, pl[0], pl[1], pm[0], pm[1], '#a07040'); }
    for (k = 0; k < 8; k++) { var lq = P(sx0 + k * 0.2, sy1, 0), lr = P(sx0 + k * 0.2, sy1, SZ); line(g, lq[0], lq[1], lr[0], lr[1], '#6a4228'); }
    var lp = P(sx0, sy1, SZ), lq2 = P(sx1, sy1, SZ); line(g, lp[0], lp[1], lq2[0], lq2[1], '#e0b27a');
    box(g, 8.9, sy1, 9.6, sy1 + 0.45, 0, 2.5, '#c8955f', '#9a6a40', '#7a4c2a');                                   // step
    var cur = [P(8.5, 0.04, 8), P(9.95, 0.04, 8)];                                                                // a teal sea-cloth hung behind the stage
    for (k = 0; k < 4; k++) { var cp = P(8.55 + k * 0.36, 0.05, SZ), ct = P(8.55 + k * 0.36, 0.05, 40 - (k & 1) * 3); poly(g, [[cp[0] - 3, cp[1]], [cp[0] + 3, cp[1]], [ct[0] + 3, ct[1]], [ct[0] - 3, ct[1]]], k & 1 ? '#25605f' : '#3a8579'); line(g, cp[0], cp[1], ct[0], ct[1], '#173a40'); }
    void cur;
    var ms = P(8.5, 1.9, SZ); R(g, ms[0], ms[1] - 17, 1, 17, IRON[1]); R(g, ms[0] - 3, ms[1] - 20, 8, 5, OUT); R(g, ms[0] - 2, ms[1] - 19, 6, 3, '#f6ecd8'); R(g, ms[0] - 1, ms[1] - 18, 4, 1, '#8a7a64'); R(g, ms[0] - 3, ms[1] - 1, 7, 1, IRON[1]);
    var tp = P(9.6, 2.15, SZ); disc(g, tp[0], tp[1] - 2, 5, 3, OUT); disc(g, tp[0], tp[1] - 2, 4, 2, '#27406a'); disc(g, tp[0], tp[1] - 3, 3, 1, '#0e1a30'); R(g, tp[0] - 1, tp[1] - 3, 1, 1, '#f2c44e'); R(g, tp[0] + 1, tp[1] - 3, 1, 1, '#c8c8d4');   // tip hat
    stool(g, 9.0, 1.55, 11, '#a8433f');
    add({ x: P(sx0, sy1, 0)[0] - 4, y: P(sx0, sy0, SZ + 18)[1], w: P(sx1, sy0, 0)[0] - P(sx0, sy1, 0)[0] + 8, h: P(sx0, sy1, 0)[1] - P(sx0, sy0, SZ + 18)[1] + 2, id: 'stage', texts: ['The stage: three planks and a dream. The sign says "No tomatoes". The tomatoes say otherwise.', 'A teal cloth, a stool and a cap for coins. Every legend started somewhere damp.', 'The bard plays the Ballad of the Very Long Eel. It is a very long ballad.'] });
    // ---- barrels along the left wall under the net, a coil of rope, and a boot-and-umbrella corner by the door
    barrel(g, 0.8, 3.45, 17, null, true); barrel(g, 0.8, 4.35, 17); barrel(g, 1.55, 3.95, 12, '#a8433f');
    add({ x: P(0.8, 4.4, 0)[0] - 13, y: P(0.8, 3.45, 0)[1] - 32, w: 40, h: 46, texts: ['Barrels. One is ale, one is cider, one is "Marta\'s Private Reserve". Nobody has asked what is in that one twice.', 'The ale tap drips in a tidy rhythm. The tavern cat counts the drips.', 'Marked "BRINE" on the lid. It is not brine. It never was.'] });
    var rp = P(1.0, 5.0); disc(g, rp[0], rp[1] - 2, 9, 4, OUT); disc(g, rp[0], rp[1] - 2, 8, 3, '#b09a68'); disc(g, rp[0], rp[1] - 3, 5, 2, '#d8c690'); disc(g, rp[0], rp[1] - 3, 2, 1, '#8a7048'); for (k = -7; k < 8; k += 3) R(g, rp[0] + k, rp[1] - 3 + (k & 1), 1, 1, '#8a7048');
    var ub = P(1.0, 5.45, 0); R(g, ub[0] - 3, ub[1] - 12, 7, 12, OUT); R(g, ub[0] - 2, ub[1] - 11, 5, 11, '#4d5a78'); R(g, ub[0] - 2, ub[1] - 11, 1, 11, '#7a88a8'); R(g, ub[0] - 3, ub[1] - 14, 7, 2, '#8a5a34'); R(g, ub[0], ub[1] - 18, 1, 5, '#2a2230'); R(g, ub[0] + 2, ub[1] - 18, 2, 6, '#3a8579');
    add({ x: ub[0] - 10, y: ub[1] - 20, w: 22, h: 24, texts: ['A pair of sea boots and a very patient umbrella. Nobody on the isle has ever used the umbrella. The wind has opinions.', 'Boots by the door. Someone has written "Not yours" in chalk on one. It is Wendell\'s. It is always Wendell\'s.'] });
    // ---- armchair by the fire (the retired deckhand dozes in it)
    var ax0 = 2.15, ax1 = 3.15, ay0 = 2.55, ay1 = 3.45;
    shadowOn(g, 2.65, 3.0, 17, 7, 0.24);
    box(g, ax0, ay0, ax0 + 0.22, ay1, 0, 20, '#b8504a', '#8a3a36', '#6a2a2a');                                      // left arm + back-left
    box(g, ax0, ay0, ax1, ay0 + 0.22, 0, 26, '#b8504a', '#8a3a36', '#6a2a2a');                                      // high back
    box(g, ax0 + 0.22, ay0 + 0.22, ax1, ay1, 0, 8, '#d06a5a', '#9a4238', '#7a3028');                              // seat
    box(g, ax1 - 0.22, ay0, ax1, ay1, 0, 18, '#b8504a', '#8a3a36', '#6a2a2a');                                      // right arm
    for (k = 0; k < 4; k++) { var st = P(ax0 + 0.3 + k * 0.2, ay0 + 0.22, 20); R(g, st[0], st[1], 1, 1, BRASS[2]); }
    add({ x: P(ax0, ay1, 0)[0] - 2, y: P(ax0, ay0, 28)[1], w: P(ax1, ay0, 0)[0] - P(ax0, ay1, 0)[0] + 4, h: 44, texts: ['The armchair by the fire. Its dents are shaped exactly like Wendell. Sit elsewhere. Please.', 'A cushion embroidered "Home is where the anchor drops". It is badly embroidered. It is also very comfy.'] });
    // ---- the hearth (left wall, iy 0.35 .. 2.95): stone breast, dark mouth, mantel shelf, trophy plank above
    var f0 = 0.35, f1 = 2.95, fd = 0.8, hood = 58;
    poly(g, [P(fd, f0, 0), P(fd, f1, 0), P(fd, f1, hood), P(fd, f0, hood)], '#9a8e7a'); poly(g, [P(0, f1, 0), P(fd, f1, 0), P(fd, f1, hood), P(0, f1, hood)], '#6e6252');
    for (y = 3; y < hood; y += 7) { var a1 = P(fd, f0, y), b1 = P(fd, f1, y); line(g, a1[0], a1[1], b1[0], b1[1], '#6a5e4e'); for (k = 0; k < 12; k++) { var pa = P(fd, f0 + k * 0.22 + ((y / 7) & 1 ? 0.11 : 0), y); R(g, pa[0], pa[1] - 7, 1, 7, '#6a5e4e'); } }
    for (k = 0; k < 90; k++) { var sp = P(fd, f0 + rs() * 2.5, 4 + rs() * (hood - 8)); R(g, sp[0], sp[1], 2, 1, rs() < 0.5 ? '#c4b498' : '#847660'); }
    for (k = 0; k < 40; k++) { var so = P(fd, f0 + 0.3 + rs() * 2.0, 24 + rs() * 32); R(g, so[0], so[1], 2, 1, 'rgba(50,34,30,0.3)'); }
    for (k = 0; k <= 70; k++) {                                                                                      // the arched mouth
      var t2 = k / 70, a2 = f0 + 0.3 + (f1 - f0 - 0.6) * t2, hz = 24 + Math.round(12 * Math.sin(t2 * Math.PI)), pb = P(fd, a2, 0);
      R(g, pb[0], pb[1] - hz, 1, hz, k < 3 || k > 67 ? '#5a4a3a' : mix('#241210', '#58301f', t2 * (1 - t2) * 3));
    }
    poly(g, [P(fd, f0 + 0.3, 0), P(fd, f1 - 0.3, 0), P(fd + 0.5, f1 - 0.3, 0), P(fd + 0.5, f0 + 0.3, 0)], '#756c60');   // hearthstone
    box(g, 0, f0 - 0.1, fd + 0.15, f1 + 0.1, hood, hood + 4, '#8a5a34', '#5e3a26', '#4a2c1c');                       // mantel shelf
    var fireAt = P(0.45, 1.65, 2); art.fireAt = fireAt;
    halo(gg, fireAt[0], fireAt[1] - 10, 50, '#ff9a40', 0.6); halo(gg, fireAt[0], fireAt[1] - 8, 28, '#ffd070', 0.55);
    var lg1 = P(0.35, 1.0, 3), lg2 = P(0.35, 2.3, 3); line(g, lg1[0], lg1[1], lg2[0], lg2[1], '#5e3a26'); line(g, lg1[0], lg1[1] + 1, lg2[0], lg2[1] + 1, '#3a2218');
    var ship = P(0.3, 2.45, hood + 4); R(g, ship[0] - 5, ship[1] - 2, 11, 2, OUT); R(g, ship[0] - 4, ship[1] - 7, 9, 5, '#bfe6f0'); R(g, ship[0] - 4, ship[1] - 7, 2, 5, '#e8f8ff'); R(g, ship[0] - 3, ship[1] - 4, 7, 1, '#25605f'); R(g, ship[0], ship[1] - 7, 1, 4, '#5e3a26'); poly(g, [[ship[0] + 1, ship[1] - 7], [ship[0] + 4, ship[1] - 4], [ship[0] + 1, ship[1] - 4]], '#f6ecd8'); R(g, ship[0] + 5, ship[1] - 6, 3, 2, OUT); R(g, ship[0] + 5, ship[1] - 5, 2, 1, '#d8c8a0');   // ship in a bottle
    add({ x: ship[0] - 7, y: ship[1] - 10, w: 15, h: 13, stop: false, texts: ['A ship in a bottle. Marta swears the sailors on board are real. They wave if you do not look.', 'The tiny ship has been sailing the bottle for forty years. It has never once hit the sides. Show-off.'] });
    var cn = P(0.3, 0.7, hood + 4); K.candle(cn[0], cn[1] + 1, 5, true);
    add({ x: P(fd, f0, 0)[0] - 2, y: fireAt[1] - 68, w: P(fd, f1, 0)[0] - P(fd, f0, 0)[0] + 4, h: 72, id: 'hearth', fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 12, 'gwi-ember', 14, null, 44); }, texts: ['The great hearth. Seven hundred meals and one extremely brave sausage have passed through it.', 'Snap! Embers climb the chimney like very small, very hot gulls.', 'Marta feeds the fire driftwood and gossip. It burns blue sometimes. Nobody asks.'] });
    // ---- wall pictures: the pike over the mantel, the fish chart, the dart board, the net, a chalkboard, a boot trophy
    var T1 = cvs(42, 22), q = T1.g;                                                                                // mounted pike on a plaque
    R(q, 0, 0, 42, 22, OUT); R(q, 1, 1, 40, 20, '#6a4428'); R(q, 1, 1, 40, 2, '#8a5a34'); R(q, 1, 19, 40, 2, '#4a2c1c'); for (k = 3; k < 40; k += 6) R(q, k, 3, 1, 15, '#5a3820');
    fishBody(q, 6, 10, 30, 3.4, '#6a8a4a', '#e8dca0', '#42603a'); for (k = 8; k < 34; k += 4) { R(q, k, 7 + (k >> 3) % 2, 2, 1, '#e8dca0'); }
    R(q, 9, 5, 12, 2, '#42603a'); R(q, 27, 7, 7, 4, '#6a8a4a'); R(q, 34, 8, 3, 2, '#6a8a4a'); R(q, 33, 11, 5, 1, '#f6ecd8'); R(q, 34, 12, 3, 1, '#c8ccd8'); R(q, 31, 8, 2, 2, '#f2c44e'); R(q, 31, 8, 1, 1, OUT);
    R(q, 14, 15, 12, 3, '#d8c8a0'); R(q, 15, 16, 10, 1, '#8a7a5e'); R(q, 4, 9, 2, 3, '#42603a'); R(q, 2, 7, 2, 7, '#3a5030');
    var pk = wallBlit(g, 'L', 0.45, 0.04, hood + 8, T1.c); add({ x: pk.x, y: pk.y, w: pk.w, h: pk.h, texts: ['The Great Pike of the Isle, caught by Great-Uncle Silas in a storm. Marta says he won. Silas says it won. The pike has no comment.', 'Plaque: "Length: yes." That is the whole plaque. Silas was a modest man.', 'It has a very expressive eye. It judges your fishing.'] });
    var T2 = cvs(38, 52), q2 = T2.g;                                                                                // the tide-and-fish chart
    R(q2, 0, 0, 38, 52, OUT); R(q2, 1, 1, 36, 50, '#ecd9a8'); R(q2, 1, 1, 36, 3, '#c8a868'); R(q2, 1, 48, 36, 3, '#c8a868'); R(q2, 3, 6, 32, 6, '#4f86a8'); for (k = 4; k < 34; k += 4) R(q2, k, 8 + ((k >> 2) % 2) * 2, 3, 1, '#bfe6f0');
    [[6, 16, 9, '#c8503a'], [20, 16, 12, '#6a8a9a'], [5, 25, 11, '#d89a3a'], [22, 25, 8, '#5a7a4a'], [7, 34, 8, '#8a8aa8'], [20, 34, 12, '#c86a8a']].forEach(function (f, j) {
      fishBody(q2, f[0] + 3, f[1] + 2, f[2], 2.2, f[3], null, mix(f[3], '#000000', 0.35)); R(q2, f[0] + f[2] + 1, f[1] + 1, 1, 1, OUT); R(q2, f[0] + 3, f[1] + 6, f[2] - 1, 1, '#a89a7a'); R(q2, f[0] + 3, f[1] + 8, Math.max(3, f[2] - 5), 1, '#a89a7a'); if (j % 2) R(q2, f[0] + 2, f[1] - 3, 4, 1, '#c8403a');
    });
    disc(q2, 29, 44, 4, 4, '#d8c090'); R(q2, 29, 40, 1, 9, OUT); R(q2, 25, 44, 9, 1, OUT); R(q2, 29, 41, 1, 3, '#c8403a'); R(q2, 5, 42, 14, 1, '#a89a7a'); R(q2, 5, 44, 10, 1, '#a89a7a'); R(q2, 5, 46, 12, 1, '#a89a7a');
    R(q2, 1, 1, 3, 3, '#a8433f'); R(q2, 34, 1, 3, 3, '#a8433f'); R(q2, 33, 2, 3, 2, '#ecd9a8'); R(q2, 35, 48, 3, 3, '#ecd9a8');
    var ch = wallBlit(g, 'R', 0.3, 0.04, 33, T2.c); add({ x: ch.x, y: ch.y, w: ch.w, h: ch.h, texts: ['The Fish of the Isle, Illustrated. Labels: "Fish", "Other fish", "Probably fish" and "Do not."', 'The tide table is mostly right. The tide has stopped reading it.', 'Someone has coloured the pike pink. It is Wendell. It is always Wendell.', 'A tiny red X marks "the spot". The spot is under the bar. Nobody digs there.'] });
    var D1 = cvs(15, 15), q3 = D1.g; disc(q3, 7, 7, 7, 7, OUT); disc(q3, 7, 7, 6, 6, '#241a14'); disc(q3, 7, 7, 5, 5, '#e8d8b0'); disc(q3, 7, 7, 4, 4, '#2c8a5a'); disc(q3, 7, 7, 3, 3, '#e8d8b0'); disc(q3, 7, 7, 2, 2, '#c8403a'); R(q3, 7, 7, 1, 1, '#f2c44e');
    for (k = 0; k < 8; k++) { var aa = k / 8 * 6.283; R(q3, 7 + Math.round(Math.cos(aa) * 4.5), 7 + Math.round(Math.sin(aa) * 4.5), 1, 1, '#241a14'); }
    R(q3, 4, 4, 3, 1, '#c8c8d4'); R(q3, 3, 3, 1, 2, '#c8403a'); R(q3, 9, 9, 3, 1, '#c8c8d4'); R(q3, 12, 8, 1, 2, '#3a8579'); R(q3, 6, 9, 1, 3, '#c8c8d4'); R(q3, 5, 12, 2, 1, '#f2c44e');
    var db = wallBlit(g, 'R', 3.0, 0.04, 44, D1.c); art.dartTarget = { x: db.x + 7, y: db.y + 7 };
    add({ x: db.x - 1, y: db.y - 1, w: db.w + 2, h: db.h + 2, id: 'dartboard', fn: function (sc) { sc.def.throwDart && sc.def.throwDart(sc, true); }, texts: ['The dart board. The score is mostly the wall. The wall is winning.', 'Thunk! Eleven. "Eleven" is the number of the wall.', 'A sign by it: "No darting in the fish." Nobody remembers why.'] });
    var sb = cvs(15, 9), q4 = sb.g; R(q4, 0, 0, 15, 9, OUT); R(q4, 1, 1, 13, 7, '#2a3a34'); R(q4, 2, 2, 5, 1, '#e8e8d8'); R(q4, 2, 4, 7, 1, '#e8e8d8'); R(q4, 2, 6, 4, 1, '#e8e8d8'); R(q4, 9, 2, 3, 1, '#e8e8d8'); R(q4, 10, 5, 3, 1, '#c8403a');
    var sbr = wallBlit(g, 'R', 3.05, 0.04, 33, sb.c); add({ x: sbr.x, y: sbr.y, w: sbr.w, h: sbr.h, text: 'The scoreboard. Wendell: 3. Wendell\'s opinion of the wall: lower.' });
    // the net, with glass floats, cork floats and a starfish
    var N1 = cvs(34, 58), q5 = N1.g;
    for (y = 0; y < 52; y++) { var wid = 34 - Math.round(Math.pow(y / 52, 2.1) * 12), xo = Math.round(Math.sin(y / 9) * 2) + (34 - wid) / 2; for (x = 0; x < wid; x++) { var gx = Math.round(xo + x); if (((x + y) % 6 === 0) || ((x - y + 60) % 6 === 0)) R(q5, gx, y + 4, 1, 1, '#c8b890'); } }
    for (x = 0; x < 34; x += 2) R(q5, x, 3, 2, 2, '#8a7048'); R(q5, 0, 2, 34, 1, '#5e3a26');
    [[6, 14, '#58c8b0'], [24, 20, '#7ab8e0'], [12, 34, '#58c8b0'], [27, 40, '#9ad8b0']].forEach(function (f) { disc(q5, f[0], f[1], 4, 4, OUT); disc(q5, f[0], f[1], 3, 3, f[2]); R(q5, f[0] - 2, f[1] - 2, 1, 2, '#f0ffff'); R(q5, f[0] - 1, f[1] + 2, 3, 1, mix(f[2], '#000000', 0.3)); });
    [[17, 24], [5, 44], [20, 50]].forEach(function (f) { R(q5, f[0] - 2, f[1] - 3, 5, 6, OUT); R(q5, f[0] - 1, f[1] - 2, 3, 4, '#c8955f'); R(q5, f[0] - 1, f[1] - 2, 1, 4, '#e0b27a'); });
    var sf = [[15, 46], [16, 47], [17, 46], [18, 47], [19, 46]]; sf.forEach(function (s) { R(q5, s[0], s[1], 2, 2, '#e0603a'); }); R(q5, 17, 44, 1, 7, '#e0603a'); R(q5, 14, 48, 7, 1, '#e0603a');
    var nt = wallBlit(g, 'L', 3.0, 0.04, 22, N1.c); add({ x: nt.x, y: nt.y, w: nt.w, h: nt.h, texts: ['A net, hung to dry. And hung. And hung. It has been drying since the storm of the year of the very big storm.', 'Glass floats from far-off beaches. One hums when the wind is right. Wendell says it is a ghost. It is a bottle.', 'A starfish stuck to it. Marta says it was a gift. The starfish says nothing. Starfish do not.'] });
    var BT = cvs(15, 18), q6 = BT.g; R(q6, 0, 0, 15, 18, OUT); R(q6, 1, 1, 13, 16, '#6a4428'); R(q6, 3, 3, 9, 12, '#d8c898'); R(q6, 5, 5, 4, 6, '#5e3a26'); R(q6, 5, 3, 5, 3, '#3a2418'); R(q6, 4, 10, 8, 3, '#5e3a26'); R(q6, 9, 11, 3, 2, '#3a2418'); R(q6, 6, 6, 1, 3, '#7a4c2a'); R(q6, 4, 14, 8, 1, '#a89a7a'); R(q6, 7, 15, 2, 1, '#a89a7a');
    var bo = wallBlit(g, 'R', 0.95, 0.04, 66, BT.c); add({ x: bo.x, y: bo.y, w: bo.w, h: bo.h, texts: ['A framed old boot. Label: "Second Biggest Catch". The biggest is the pike. The boot is bitter about it.', 'The boot was caught three times. It keeps coming back. It must like the isle.'] });
    var CB = cvs(24, 18), q7 = CB.g; R(q7, 0, 0, 24, 18, OUT); R(q7, 1, 1, 22, 16, '#7a4c2a'); R(q7, 2, 2, 20, 14, '#26332e'); R(q7, 4, 5, 8, 1, '#e8e8d8'); R(q7, 4, 8, 12, 1, '#e8e8d8'); R(q7, 4, 11, 6, 1, '#e8e8d8'); R(q7, 15, 4, 5, 3, '#6aa0c8'); R(q7, 17, 8, 3, 3, '#e8e8d8'); R(q7, 18, 12, 3, 1, '#c8403a'); R(q7, 3, 16, 5, 1, '#e8e8d8');
    var cbr = wallBlit(g, 'R', 8.55, 0.04, 32, CB.c); add({ x: cbr.x, y: cbr.y, w: cbr.w, h: cbr.h, fn: function (sc) { sc.say(sc.def.chalkLine(sc.curT || 0.4), cbr.x + cbr.w / 2, cbr.y, 'parch'); }, stop: true });
    // ---- the back-bar behind the counter (right wall, ix 3.9 .. 7.5): shelves of tankards, jugs and bottles
    var SZS = [16, 36, 56], BOT = ['#2f6a4a', '#6a3a2a', '#c88a3a', '#3a5a8a', '#7a3a6a'];
    K.shelf('R', 3.95, 7.5, SZS, 421, true, function (p, r3, zi) {
      var qq = r3(); if (zi === 0) { if (qq < 0.5) { jug(g, p, ['#a8683a', '#7a8a98', '#c8a060'][(r3() * 3) | 0]); return 0.42; } tankard(g, p, false); return 0.36; }
      if (qq < 0.4) { bot(g, p, BOT[(r3() * 5) | 0], qq < 0.2); return 0.26; } if (qq < 0.7) { tankard(g, p, true); return 0.36; } jug(g, p, ['#a8683a', '#c8a060'][(r3() * 2) | 0]); return 0.42;
    });
    var bbA = P(3.95, 0.3, 0), bbB = P(7.5, 0, 0), bbT = P(7.5, 0, 70);
    add({ x: bbA[0], y: bbT[1], w: bbB[0] - bbA[0], h: 74, texts: ['The back-bar: Kelp Cordial, Old Sea Dog, Ginger Squall and Bilgewater No. 3. The last one is not for drinking. It is for the boat.', 'A row of tankards, each engraved with a captain who owed Marta money.', 'Every bottle is dusted every morning. Every bottle also winks at Marta. She has never admitted it.'] });
    var sp0 = P(5.4, 0.1, 0); void sp0;
    // wall lanterns (their glow shows at night through the glow layer)
    function wallLamp(wall, a, v) { var p = wall === 'R' ? P(a, 0.12, v) : P(0.12, a, v); R(g, p[0] - 1, p[1] - 4, 3, 8, IRON[2]); R(g, p[0] - 4, p[1] + 1, 9, 2, IRON[1]); lantern(g, p[0], p[1] + 3, 7); glowAt([p[0], p[1] + 8], 26, '#ffb860', 0.6); glowAt([p[0], p[1] + 8], 12, '#ffe0a0', 0.5); halo(mg, p[0], p[1] + 8, 8, '#ffd890', 0.4); art.flames.push([p[0], p[1] + 8, 5300]); }
    wallLamp('R', 2.7, 78); wallLamp('R', 8.1, 78); wallLamp('L', 2.85, 80); wallLamp('L', 5.1, 78);
    // ---- layers: the bar counter and two round tables (people stand behind and in front of them)
    var pieces = {}, bc = layer(), b = bc.g, bx0 = 3.95, bx1 = 7.65, by0 = 1.35, by1 = 2.15;
    shadowOn(b, (bx0 + bx1) / 2, by1 + 0.1, 66, 10, 0.26);
    box(b, bx0, by0, bx1, by1, 0, BARH, '#6a4428', '#5a3820', '#4a2c18');
    for (k = 0; k < 18; k++) { var pf0 = P(bx0 + 0.2 + k * 0.2, by1, 2), pf1 = P(bx0 + 0.2 + k * 0.2, by1, BARH - 3); line(b, pf0[0], pf0[1], pf1[0], pf1[1], '#44301e'); }
    var tp0 = P(bx0, by1, BARH), tp1 = P(bx1, by1, BARH); line(b, tp0[0], tp0[1] + 1, tp1[0], tp1[1] + 1, '#8a5a34');
    var tt0 = P(bx0 - 0.08, by1 + 0.05, BARH - 1), tt1 = P(bx1 + 0.08, by1 + 0.05, BARH - 1); poly(b, [tt0, tt1, P(bx1 + 0.08, by0 - 0.05, BARH - 1), P(bx0 - 0.08, by0 - 0.05, BARH - 1)], '#9a6a40'); poly(b, [P(bx0 - 0.08, by0 - 0.05, BARH - 1), P(bx1 + 0.08, by0 - 0.05, BARH - 1), P(bx1 + 0.08, by1 + 0.05, BARH - 1), P(bx0 - 0.08, by1 + 0.05, BARH - 1)], '#a8743f');
    for (k = 0; k < 7; k++) { var gp0 = P(bx0 + k * 0.52, by0, BARH - 1), gp1 = P(bx0 + k * 0.52, by1, BARH - 1); line(b, gp0[0], gp0[1], gp1[0], gp1[1], '#8a5a34'); }
    var fr0 = P(bx0 + 0.1, by1 + 0.32, 4), fr1 = P(bx1 - 0.1, by1 + 0.32, 4); line(b, fr0[0], fr0[1], fr1[0], fr1[1], BRASS[1]); line(b, fr0[0], fr0[1] - 1, fr1[0], fr1[1] - 1, BRASS[3]);   // foot rail
    [0.3, 1.6, 3.0].forEach(function (o) { var a = P(bx0 + o, by1 + 0.32, 0), c2 = P(bx0 + o, by1 + 0.32, 4); line(b, a[0], a[1], c2[0], c2[1], IRON[1]); });
    [[4.65, 1.75], [5.3, 1.72], [5.95, 1.74]].forEach(function (pp, j) {                                              // beer pulls
      var p = P(pp[0], pp[1], BARH); R(b, p[0] - 2, p[1] - 3, 5, 3, BRASS[0]); R(b, p[0] - 1, p[1] - 11, 3, 9, BRASS[1]); R(b, p[0] - 1, p[1] - 11, 1, 9, BRASS[3]); R(b, p[0] - 1, p[1] - 17, 3, 6, ['#a8433f', '#2f6a4a', '#3a5a8a'][j]); R(b, p[0] - 1, p[1] - 17, 1, 6, '#ffffff'); R(b, p[0] + 1, p[1] - 8, 3, 1, BRASS[2]);
    });
    var ml = [[4.3, 1.9], [6.5, 1.55], [7.15, 1.85]]; tankard(b, P(ml[0][0], ml[0][1], BARH), false); tankard(b, P(ml[1][0], ml[1][1], BARH), true);
    var jr = P(7.2, 1.75, BARH); R(b, jr[0] - 4, jr[1] - 11, 9, 11, OUT); R(b, jr[0] - 3, jr[1] - 10, 7, 9, '#cfe6dc'); R(b, jr[0] - 3, jr[1] - 10, 2, 9, '#f0fff8'); for (k = 0; k < 4; k++) disc(b, jr[0] - 1 + (k & 1) * 3, jr[1] - 3 - k * 2, 1, 1, '#f3ead6'); R(b, jr[0] - 4, jr[1] - 13, 9, 3, '#8a6a44'); R(b, jr[0] - 4, jr[1] - 13, 9, 1, '#c8a870');   // jar of pickled eggs
    var sh = P(6.45, 1.95, BARH); disc(b, sh[0], sh[1] - 2, 5, 3, OUT); disc(b, sh[0], sh[1] - 2, 4, 2, '#f0d8c8'); disc(b, sh[0] - 1, sh[1] - 3, 2, 1, '#fff0e8'); R(b, sh[0] + 3, sh[1] - 4, 1, 1, '#e08a6a'); R(b, sh[0] - 3, sh[1] - 1, 7, 1, '#c8a080');   // a shell for tips
    pieces.bar = bc.c;
    add({ x: P(bx0, by1, 0)[0] - 2, y: P(bx0, by0, BARH + 14)[1] - 6, w: P(bx1, by0, 0)[0] - P(bx0, by1, 0)[0] + 4, h: P(bx0, by1, 0)[1] - P(bx0, by0, BARH + 14)[1] + 8, id: 'bar', texts: ['The bar. Thirty years of rings and one carved fish. Nobody remembers who carved it. Everybody blames Wendell.', 'The foot rail is polished by feet only. Marta has never touched it. She says.', 'A shell for tips. A sign: "Gratitude accepted in coin, fish or good gossip."', 'Pickled eggs. They are ready when they stop looking at you.'] });
    function table(cx, cy, key) {
      var tl = layer(), t = tl.g;
      shadowOn(t, cx, cy + 0.08, 28, 9, 0.24);
      var pe = P(cx, cy, 0); R(t, pe[0] - 3, pe[1] - TH + 2, 7, TH - 2, OUT); R(t, pe[0] - 2, pe[1] - TH + 2, 5, TH - 2, '#7a4c2a'); R(t, pe[0] - 2, pe[1] - TH + 2, 1, TH - 2, '#b88250');
      [[-9, 0], [9, 0], [0, 4]].forEach(function (f) { line(t, pe[0], pe[1] - 3, pe[0] + f[0], pe[1] + f[1], OUT); line(t, pe[0], pe[1] - 4, pe[0] + f[0], pe[1] + f[1] - 1, '#7a4c2a'); R(t, pe[0] + f[0] - 1, pe[1] + f[1] - 1, 3, 2, OUT); });
      poly(t, ringPoly(cx, cy, 0.7, TH - 2, 24), OUT); poly(t, ringPoly(cx, cy, 0.68, TH - 2, 24), '#6a4428'); poly(t, ringPoly(cx, cy, 0.7, TH, 24), OUT); poly(t, ringPoly(cx, cy, 0.67, TH, 24), '#b8824c'); poly(t, ringPoly(cx - 0.04, cy - 0.04, 0.56, TH, 24), '#c8955f');
      for (var kk = -3; kk <= 3; kk++) { var l0 = P(cx - 0.55, cy + kk * 0.18, TH), l1 = P(cx + 0.55, cy + kk * 0.18, TH); line(t, l0[0], l0[1], l1[0], l1[1], '#a8743f'); }
      return { tl: tl, t: t };
    }
    var t1 = table(4.7, 4.95), q8 = t1.t; tankard(q8, P(4.35, 4.85, TH), false); tankard(q8, P(5.1, 5.05, TH), false);
    for (k = 0; k < 4; k++) { var dm = P(4.55 + k * 0.12, 5.3 - k * 0.08, TH); R(q8, dm[0] - 2, dm[1] - 2, 4, 2, OUT); R(q8, dm[0] - 1, dm[1] - 2, 3, 1, '#f3ead6'); R(q8, dm[0], dm[1] - 2, 1, 1, OUT); }
    pieces.t1 = t1.tl.c;
    var t2 = table(7.6, 3.95), q9 = t2.t; var cd = P(7.6, 3.95, TH); R(q9, cd[0] - 2, cd[1] - 9, 5, 9, '#fff1d8'); R(q9, cd[0] + 1, cd[1] - 9, 2, 9, '#e6cfa8'); R(q9, cd[0] - 2, cd[1] - 1, 5, 1, GOLDD); art.flames.push([cd[0], cd[1] - 9, 5300]); halo(gg, cd[0], cd[1] - 11, 24, '#ffb860', 0.55);
    tankard(q9, P(7.25, 4.1, TH), true); tankard(q9, P(8.0, 3.8, TH), false); var bw = P(7.95, 4.25, TH); disc(q9, bw[0], bw[1] - 2, 5, 2, OUT); disc(q9, bw[0], bw[1] - 2, 4, 2, '#c88a3a'); disc(q9, bw[0], bw[1] - 3, 3, 1, '#e8c070');
    pieces.t2 = t2.tl.c;
    art.boxes = { bar: [bx0, by0, bx1, by1], t1: [4.0, 4.25, 5.4, 5.65], t2: [6.9, 3.25, 8.3, 4.65] };
    var tz = function (cx, cy, a) { var p0 = P(cx - 0.7, cy + 0.7, 0), p1 = P(cx + 0.7, cy - 0.7, TH + 12); return { x: p0[0] - 2, y: p1[1] - 2, w: p1[0] - p0[0] + 4, h: p0[1] - p1[1] + 4 }; };
    var z1 = tz(4.7, 4.95), z2 = tz(7.6, 3.95);
    add({ x: z1.x, y: z1.y, w: z1.w, h: z1.h, texts: ['A game of dominoes, the fish-pip kind. Whoever has the double-cod must say so out loud. It is the law.', 'Two tankards, a rim of sea-salt and a small pile of fishbone dice. Serious business.'] });
    add({ x: z2.x, y: z2.y, w: z2.w, h: z2.h, texts: ['A table by the stage with a candle in a bottle. The bard says it is for the mood. The candle says it is for the draught.', 'Someone has carved "WENDELL WAS HERE (AGAIN)" into the edge. The edge has given up.'] });
    // stools: three at the bar, and a pair at each table
    [[4.6, 2.78], [5.75, 2.78], [6.9, 2.78]].forEach(function (s) { stool(g, s[0], s[1], 12, '#a8433f'); });
    stool(g, 3.75, 4.95, 10); stool(g, 5.65, 5.05, 10); stool(g, 4.7, 4.05, 10); stool(g, 6.75, 3.95, 10); stool(g, 8.45, 3.95, 10); stool(g, 7.6, 3.15, 10);
    add({ x: P(4.6, 2.9, 0)[0] - 10, y: P(4.6, 2.78, 22)[1], w: P(6.9, 2.9, 0)[0] - P(4.6, 2.9, 0)[0] + 20, h: 24, texts: ['Bar stools, three of them. Each has a regular. Each regular has a name carved on the seat. Wendell\'s has been re-carved six times.', 'The stools are bolted down. This is not because of the fights. It is because of the dancing.'] });
    // door bell by the door and the door itself (clickable)
    var dr = wallBlit(g, 'L', 5.4, 0.04, 26, (function () { var c = cvs(14, 16), z = c.g; R(z, 6, 0, 2, 4, OUT); R(z, 2, 5, 10, 2, OUT); R(z, 3, 4, 8, 3, BRASS[1]); R(z, 3, 4, 2, 3, BRASS[3]); R(z, 1, 7, 12, 7, OUT); R(z, 2, 7, 10, 6, BRASS[1]); R(z, 2, 7, 2, 6, BRASS[3]); R(z, 9, 8, 3, 5, BRASS[0]); R(z, 6, 13, 2, 3, OUT); R(z, 6, 13, 2, 2, BRASS[2]); return c.c; })());
    void dr;
    art.statics.unshift({ id: 'door', x: P(0.04, 6.95, 0)[0] - 4, y: P(0.04, 5.4, 52)[1] - 2, w: P(0.04, 5.4, 0)[0] - P(0.04, 6.95, 0)[0] + 8, h: P(0.04, 6.95, 0)[1] - P(0.04, 5.4, 52)[1] + 4, stop: true, fn: function (sc) { sc.say('Out into the sea air. Mind the gulls.', P(0.04, 6.2, 56)[0], P(0.04, 6.2, 56)[1], 'parch'); setTimeout(function () { if (GW.Interior && GW.Interior.close && GW.Interior.current() === 'tavern') GW.Interior.close(); }, 700); } });
    art.statics.unshift({ id: 'porthole', x: P(9.1, 0.04, 0)[0] - 12, y: P(9.1, 0.04, 74)[1] - 8, w: 30, h: 28, stop: true, fn: function (sc) { sc.say(sc.def.windowLine(sc.curT || 0.4), P(9.1, 0.04, 70)[0], P(9.1, 0.04, 76)[1], 'parch'); } });
    // the hanging overhead lantern over the bar is painted on the wall beam: strings of paper lanterns above the stage (glow only)
    for (k = 0; k < 5; k++) { var sp1 = P(8.4 + k * 0.38, 0.05, 76 + (k & 1) * 2); R(g, sp1[0] - 2, sp1[1], 4, 4, OUT); R(g, sp1[0] - 1, sp1[1] + 1, 2, 2, ['#e86a5a', '#f2c44e', '#6ac8b0', '#e8a0d0', '#f08a3a'][k]); glowAt([sp1[0], sp1[1] + 2], 9, '#ffc880', 0.5); }
    L.finishKit(K);
    var FI = mk(30 * 3, 18);
    for (k = 0; k < 3; k++) for (x = 0; x < 26; x++) { var fh = 3 + Math.round(7 * Math.abs(Math.sin(x * 0.7 + k * 1.9))) + (x > 6 && x < 20 ? 6 : 0); for (y = 0; y < fh; y++) R(FI.g, k * 30 + 2 + x, 17 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 5 ? '#ffb030' : '#e8582a'); }
    art.fire = FI.c; art.pieces = pieces; art.lute = lute();
    var nt2 = cvs(7, 9), nq = nt2.g; R(nq, 3, 0, 1, 7, '#ffffff'); R(nq, 4, 0, 3, 2, '#ffffff'); R(nq, 1, 6, 3, 3, '#ffffff'); R(nq, 2, 7, 1, 1, '#c8b8ff'); art.note = nt2.c;
    ART = art;
    return art;
  }
  function lute() {                                  // a round-bellied lute (16 x 12), neck up and to the right
    var c = cvs(18, 14), g = c.g;
    disc(g, 6, 8, 5, 5, OUT); disc(g, 6, 8, 4, 4, '#c8803a'); disc(g, 5, 7, 2, 2, '#e8a850'); disc(g, 6, 8, 1, 1, '#4a2c1c'); R(g, 4, 11, 5, 1, '#8a5022');
    line(g, 9, 6, 16, 1, OUT); line(g, 9, 7, 16, 2, '#5e3a26'); R(g, 15, 0, 3, 2, OUT); R(g, 15, 0, 2, 1, '#e0b27a'); R(g, 13, 2, 1, 1, '#f2c44e');
    return c.c;
  }
  function chalk(t) {
    var n = L.nightOf(t).night;
    return n > 0.5 || t >= 0.6 ? 'Chalkboard: "TONIGHT: Rowan Lark & the Very Long Eel. Stew: fish. Also fish."' : 'Chalkboard: "TODAY: Stew (fish). Pie (fish). Bread (not fish, we checked). Music at dusk."';
  }
  function lightText(t) {
    var n = L.nightOf(t).night;
    if (n > 0.5) return 'Black night over the sea. Far out the lighthouse swings its great slow beam, and a few stars lean in to look.';
    if (t < 0.32 || t > 0.66) return 'Gold light low on the water. A dinghy is heading in with something silver and wriggling.';
    return 'Blue water, white gulls and the lighthouse, standing around being handsome.';
  }

  function overlays() {
    var G = L.G(), NX = G.NX, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, cx = 146, cv = 60, r = 10, d, v;
      for (d = -r; d <= r; d++) { var hh = Math.floor(Math.sqrt(r * r - d * d + 0.5)); for (v = cv - hh; v <= cv + hh; v++) {
        var kk = (v - (cv - r)) / (2 * r), hor = 0.52, col;
        if (kind === 'day') col = kk < hor ? mix('#8ec8ee', '#e4f2f4', kk / hor) : mix('#3f86b2', '#2a6a9a', (kk - hor) / (1 - hor));
        else if (kind === 'dusk') col = kk < hor ? mix('#6a4a9a', '#f6a070', kk / hor) : mix('#7a5a8a', '#3a3a6a', (kk - hor) / (1 - hor));
        else col = kk < hor ? mix('#0e1230', '#2a2a5a', kk / hor) : mix('#142848', '#0a1630', (kk - hor) / (1 - hor));
        R(g, cx + d, WH - v - 1, 1, 1, col);
        if (kind !== 'night' && kk > hor && ((cx + d + v) % 5 === 0)) R(g, cx + d, WH - v - 1, 1, 1, kind === 'day' ? '#bfe6f0' : '#f6c0a0');
      } }
      R(g, cx - 6, WH - (cv - 1) - 1, 2, 4, kind === 'night' ? '#1a2038' : '#efe2c0'); R(g, cx - 6, WH - (cv + 3) - 1, 2, 1, kind === 'night' ? '#fff2a0' : '#b8453a');   // the lighthouse in the distance
      if (kind === 'night') { [[-4, 5], [3, 6], [6, 2], [-7, 1], [0, 8]].forEach(function (s) { R(g, cx + s[0], WH - (cv + s[1]) - 1, 1, 1, '#fff6d8'); }); R(g, cx + 4, WH - (cv + 4) - 1, 2, 2, '#f6f0d0'); }
      R(g, cx - 10, WH - (cv - 1) - 1, 20, 1, kind === 'night' ? '#0a1224' : kind === 'dusk' ? '#5a4a7a' : '#4a7a9a');   // a thin horizon line
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(G.NY * 16, WH), du = 85;                                              // the door ajar: a glimpse of the quay light
    R(dw.g, du, WH - 46, 22, 46, '#2a1810'); R(dw.g, du + 2, WH - 44, 18, 42, '#bfe0d8'); R(dw.g, du + 2, WH - 44, 18, 20, '#e8f4e8'); R(dw.g, du + 2, WH - 14, 18, 12, '#8a7a5a'); for (var qd = 0; qd < 4; qd++) R(dw.g, du + 3 + qd * 5, WH - 12, 4, 1, '#6a5a3e'); R(dw.g, du + 14, WH - 30, 2, 6, '#c8403a');
    R(dw.g, du, WH - 44, 4, 42, '#7a4c2a'); R(dw.g, du, WH - 46, 22, 2, '#2a1810');
    for (var d3 = 0; d3 < dw.c.width; d3++) D.g.drawImage(dw.c, d3, 0, 1, WH, OX - 1 - d3, OY + Math.floor(d3 / 2) - WH, 1, WH); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(8.8, 0, 76), P(9.6, 0, 52), P(7.9, 3.8, 0), P(6.4, 3.0, 0)], 'rgba(255,230,170,0.30)'); out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people
  var MARTA = L.prep({ key: 'marta-brine', skin: 0xe6b08a, hair: 0x9a4a22, dress: 0x3d5f7a, hem: 0xd8c8a8, shawl: 0x3a8579, apron: 0xf0e8d8, shoe: 0x3a2418, kerchief: true, hat: 0xb83a3a, wide: true, glasses: false, pin: 0xf2c44e, sprig: 0xe0a640, eye: 0x2b1c30 });
  var WENDELL = L.prep({ key: 'wendell-tuck', skin: 0xd8a47e, hair: 0x9a9aa8, dress: 0x35527a, hem: 0xd8d0c0, shawl: 0xd8c8a8, shoe: 0x2a2018, cap: 0x27406a, beard: 0xd6d6de, glasses: false, pin: 0xc8902a, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var ROWAN = L.prep({ key: 'rowan-lark', skin: 0xf0c8a0, hair: 0x2a1e1a, dress: 0x7a3a6a, hem: 0xe0a640, shawl: 0xe0a640, shoe: 0x3a2418, feathercap: true, hat: 0x2f6a5a, feather: 0xf2c44e, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var H = {                                                                          // waypoints and stops on the floor graph (ix, iy)
    door: { x: 0.8, y: 6.2, face: 'right' }, F1: { x: 1.9, y: 5.6 }, H1: { x: 3.2, y: 3.3 }, H2: { x: 5.6, y: 3.65 }, H3: { x: 7.4, y: 2.95 }, G: { x: 3.3, y: 1.35 },
    P1: { x: 3.2, y: 5.8 }, P2: { x: 5.7, y: 5.9 }, P3: { x: 8.3, y: 5.2 }, P4: { x: 6.2, y: 4.45 }
  };
  var BASE = { door: ['F1'], F1: ['door', 'H1', 'P1'], H1: ['F1', 'H2', 'G', 'P1'], H2: ['H1', 'H3', 'P2', 'P4'], H3: ['H2', 'P4', 'P3'], G: ['H1'], P1: ['F1', 'P2', 'H1'], P2: ['P1', 'P3', 'H2', 'P4'], P3: ['P2', 'H3', 'P4'], P4: ['H2', 'H3', 'P2', 'P3'] };
  function spots(extra) { var o = {}, k; for (k in H) o[k] = H[k]; for (k in extra) o[k] = extra[k]; return o; }
  function edges(extra) { var o = {}, k; for (k in BASE) o[k] = BASE[k].slice(); for (k in extra) { o[k] = (o[k] || []).concat(extra[k]); extra[k].forEach(function (n) { o[n] = o[n] || []; if (o[n].indexOf(k) < 0) o[n].push(k); }); } return o; }
  function eve(t) { return t >= 0.6 && t < 0.94; }
  var CAT = ['*purrs like a small, warm kettle*', 'Zzzmrp... (the fish may stay. The pike may not.)', '*one ear flicks at the sound of a tankard*', 'Mrrp. (Bilge is at his post. His post is the rug.)', '*ignores you with the warmth of the hearth*'];

  GW.Interior.addRoom({
    key: 'tavern', geom: GEOM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 }, zonePoly: function () { return null; },
    title: 'The Salted Anchor', sub: 'Marta Brine\'s tavern · Brinehaven Isle', subClosed: 'Shuttered for the night',
    paint: paint, overlays: overlays,
    windowLine: function (t) { return lightText(t); }, chalkLine: chalk,
    extraPeople: function (t, sc) {
      var c = sc && sc.cat, awake = t >= 0.5 && t < 0.54;
      return [{ id: 'bilge', name: 'Bilge', role: 'Ship\'s cat', here: true, activity: c && c.path && c.path.length ? 'Padding off to inspect a dropped fish' : awake ? 'Guarding the fish pie (badly)' : 'Asleep on the hearth rug' }];
    },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-tavern-', cr = L.crisp, ADDB = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
      cr(sc, T0 + 'bar', art.pieces.bar); cr(sc, T0 + 't1', art.pieces.t1); cr(sc, T0 + 't2', art.pieces.t2);
      sc.frames(cr(sc, T0 + 'fire', art.fire), 3, 30, 18); cr(sc, T0 + 'lute', art.lute); cr(sc, T0 + 'note', art.note);
      sc.fireAt = art.fireAt; sc.def = this;
      sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
      sc.fire2 = A(sc.add.image(art.fireAt[0] - 6, art.fireAt[1] - 1, T0 + 'fire', 'f1').setOrigin(0.5, 1).setDepth(3.05));
      var bb = art.boxes;
      sc.barImg = A(sc.add.image(0, 0, T0 + 'bar').setOrigin(0, 0).setDepth(100 + (bb.bar[2] + bb.bar[3]) * 10));
      sc.t1Img = A(sc.add.image(0, 0, T0 + 't1').setOrigin(0, 0).setDepth(100 + (bb.t1[2] + bb.t1[3]) * 10));
      sc.t2Img = A(sc.add.image(0, 0, T0 + 't2').setOrigin(0, 0).setDepth(100 + (bb.t2[2] + bb.t2[3]) * 10));
      sc.boxes = [{ x0: bb.bar[0], y0: bb.bar[1], x1: bb.bar[2], y1: bb.bar[3], img: sc.barImg }, { x0: bb.t1[0], y0: bb.t1[1], x1: bb.t1[2], y1: bb.t1[3], img: sc.t1Img }, { x0: bb.t2[0], y0: bb.t2[1], x1: bb.t2[2], y1: bb.t2[3], img: sc.t2Img }];
      sc.lute = A(sc.add.image(0, 0, T0 + 'lute').setOrigin(0.3, 0.7).setDepth(300).setVisible(false)); sc.noteT = 900;
      sc.dart = A(sc.add.image(0, 0, 'gwi-sparkle', 'f0').setOrigin(0.5, 0.5).setDepth(5420).setVisible(false)); sc.dartFly = null; sc.dartT = 5000;
      sc.beamGlow = A(sc.add.image(P(9.1, 0, 60)[0], P(9.1, 0, 60)[1] - 2, 'gwi-sparkle', 'f1').setDepth(5215).setBlendMode(ADDB).setScale(2.2).setAlpha(0));
    },
    throwDart: function (sc, fromClick) {
      if (sc.dartFly) return false; var tg = sc.art.dartTarget, from = P(3.3, 3.5, 22); sc.dartFly = { t: 0, x0: from[0], y0: from[1], x1: tg[0] + (Math.random() * 6 - 3), y1: tg[1] + (Math.random() * 6 - 3) }; sc.dart.setVisible(true); void fromClick; return true;
    },
    tick: function (sc, dt, t, time) {
      sc.curT = t; var nk = L.nightOf(t).k, ni = L.nightOf(t).night;
      sc.fire.setFrame('f' + (Math.floor(time / 110) % 3)); sc.fire2.setFrame('f' + (Math.floor(time / 130 + 1) % 3));
      sc.fire.setScale(0.62 + 0.04 * Math.sin(time / 230));sc.fire2.setScale(0.45); sc.fire.setAlpha(0.82 + 0.18 * nk);
      sc.beamGlow.setAlpha(ni > 0.3 ? (0.15 + 0.3 * (0.5 + 0.5 * Math.sin(time / 1300))) * ni : 0);
      if (sc.cat && sc.cs && sc.cs.visible && !sc.cat.path.length) { sc.zzT = (sc.zzT || 2000) - dt; if (sc.zzT <= 0) { sc.zzT = 3600 + Math.random() * 1600; var cp = P(sc.cat.x, sc.cat.y); sc.puff(cp[0] + 6, cp[1] - 12, 'gwi-zzz', -10, 2400, 5245); } }
      sc.smokeT = (sc.smokeT || 1500) - dt; if (sc.smokeT <= 0) { sc.smokeT = 1800 + Math.random() * 1200; var fa = sc.art.fireAt; sc.puff(fa[0] + (Math.random() * 14 - 7), fa[1] - 36, 'gwi-steam', -14, 2600, 5240); }
      var bard = null, deck = null; sc.people.forEach(function (v) { if (v.pd.name === 'Rowan Lark') bard = v; else if (v.pd.name === 'Old Wendell Tuck') deck = v; });
      if (bard) {                                                           // the lute rides with the bard while he plays, and notes float up
        var play = !bard.away && !bard.leaving && bard.at === 'stage' && !bard.path.length && bard.alpha > 0.5, bp = P(bard.x, bard.y, bard.z || 0);
        sc.lute.setVisible(play); if (play) { sc.lute.setPosition(Math.round(bp[0]) + 3, Math.round(bp[1]) - 9 + (Math.floor(time / 260) % 2)).setDepth(bard.sp.depth + 0.2); sc.noteT -= dt; if (sc.noteT <= 0) { sc.noteT = 700 + Math.random() * 500; var np = sc.puff(bp[0] + 8, bp[1] - 26, 'gwi-tavern-note', -16, 1800, 5246); if (np) np.setTint && np.setTint([0xffffff, 0xffe9a0, 0xc8e8ff][Math.floor(Math.random() * 3)]); } }
      }
      if (deck && !deck.away && !deck.leaving && deck.at === 'oche' && !deck.path.length && !sc.dartFly) { sc.dartT -= dt; if (sc.dartT <= 0) { sc.dartT = 2600 + Math.random() * 1800; sc.def.throwDart(sc); } }
      if (sc.dartFly) { var f = sc.dartFly; f.t += dt; var k = Math.min(1, f.t / 380); sc.dart.setPosition(f.x0 + (f.x1 - f.x0) * k, f.y0 + (f.y1 - f.y0) * k - Math.sin(k * Math.PI) * 6); if (k >= 1) { sc.dart.setVisible(false); sc.dartFly = null; sc.sparkBurst(f.x1, f.y1); L.sfx('click'); if (Math.random() < 0.6 && deck && !deck.away) sc.sayP(deck, ['Eleven! A new record. Of eleven.', 'Bullseye! ...of the wall next to it.', 'The board moved. I saw it move.', 'Triple fish! (That is not a real score.)'][Math.floor(Math.random() * 4)]); } }
      void deck;
    },
    cat: { spots: { rug: { x: 2.5, y: 1.85 }, hearth: { x: 1.3, y: 1.6 }, barrel: { x: 1.25, y: 4.3 }, mat: { x: 1.2, y: 5.5 } }, hub: 'rug', bed: 'rug', start: 'rug', awake: function (t) { return t >= 0.5 && t < 0.54; }, lines: CAT },
    people: [
      {
        name: 'Marta Brine', role: 'Tavern keeper', look: MARTA, leaveAct: 'Banking the fire and locking up', awayAct: 'Asleep in the room above the bar',
        present: function (t) { return t >= 0.26 && t < 0.95; },
        start: function (t) { return eve(t) ? 'b2' : 'b1'; },
        spots: spots({
          b1: { x: 4.8, y: 0.85, face: 'down', anim: 'brew', act: 'Polishing a tankard', wait: [7000, 11000] },
          b2: { x: 5.9, y: 0.85, face: 'down', anim: 'brew', act: 'Pulling a pint', wait: [5000, 8000] },
          b3: { x: 7.0, y: 0.85, face: 'up', anim: 'reach', act: 'Fetching a bottle from the shelf', wait: [3200, 3200] },
          sweep: { x: 3.6, y: 4.2, face: 'down', anim: 'weave', act: 'Sweeping the sawdust', wait: [5500, 8000] },
          tidy1: { x: 5.7, y: 4.7, face: 'up', anim: 'reach', act: 'Collecting empty tankards', wait: [3200, 3200] },
          tidy2: { x: 7.4, y: 3.3, face: 'up', anim: 'reach', act: 'Wiping down a table', wait: [3200, 3200] },
          fire: { x: 1.8, y: 1.0, face: 'up', anim: 'reach', act: 'Stoking the fire', wait: [3200, 3200] },
          doorstep: { x: 1.3, y: 5.55, face: 'left', act: 'Looking out of the door and humming', wait: [4500, 6500] }
        }),
        edges: edges({ b1: ['b2'], b2: ['b1', 'b3'], b3: ['b2', 'G'], G: ['b1'], sweep: ['H1', 'P1'], tidy1: ['H2', 'P2'], tidy2: ['H3', 'P4'], fire: ['G'], doorstep: ['F1', 'door'] }),
        next: function (at, t) {
          var pool = eve(t) ? ['b1', 'b2', 'b2', 'b3', 'tidy1', 'tidy2', 'b1'] : ['b1', 'b2', 'b3', 'sweep', 'tidy1', 'fire', 'doorstep', 'b1', 'sweep'];
          pool = pool.filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0];
        },
        lines: {
          b1: ['Polish, polish. Thirty years and still not a face in these tankards.', 'Spotless. Well. Spotless-ish. It is a tavern.'],
          b2: ['Another pint of the Old Sea Dog. Mind the foam, it bites.', 'Pull slow, pour slower. That is the whole trade.'],
          reach: ['Third shelf, past the bottle that winks. Got it.', 'Sweep the table, save the crumbs. Gulls get the rest.'],
          weave: ['Sweep, sweep. Sand gets everywhere. It is the beach\'s revenge.', 'Sawdust today, sawdust tomorrow. The floor is basically a tradition.'],
          fire: ['Another log, another yarn. The fire likes a good yarn.', 'Mind the hearth, it nips.'],
          doorstep: ['Salt on the wind. Weather\'s turning. It always is.', 'Lovely evening for it. Whatever "it" is.'],
          click: ['Marta Brine, keeper of the Salted Anchor. What will it be: stew, pie, or a long look at the sea?', 'The pike is NOT for sale. Neither is the boot.', 'Wendell has a tab. Wendell has always had a tab. The tab has a tab.', 'Welcome to the Anchor. Wipe your feet. Or do not. Sawdust forgives everything.'],
          arrive: ['Up and at it! The kettle will not boil itself.'], leave: ['Fire banked, floor swept, sea quiet. Goodnight, you lot.']
        }
      },
      {
        name: 'Old Wendell Tuck', role: 'Retired deckhand', look: WENDELL, leaveAct: 'Shuffling home along the quay', awayAct: 'Snoring in his cottage by the quay',
        present: function (t) { return t >= 0.3 && t < 0.9; },
        start: function (t) { return t < 0.5 ? 'chair' : 'seatT1'; },
        spots: spots({
          chair: { x: 2.65, y: 3.05, z: 4, face: 'down', anim: 'sit', act: 'Dozing in the armchair by the fire', wait: [14000, 22000] },
          seatT1: { x: 4.7, y: 4.1, z: 4, face: 'down', anim: 'sit', act: 'Playing dominoes against himself', wait: [10000, 16000] },
          barS: { x: 5.75, y: 2.95, z: 4, face: 'down', anim: 'sit', act: 'Nursing a half-pint at the bar', wait: [9000, 14000] },
          oche: { x: 3.2, y: 3.55, face: 'up', anim: 'reach', act: 'Throwing darts (badly)', wait: [14000, 20000] }
        }),
        edges: edges({ chair: ['H1'], seatT1: ['H2', 'P2'], barS: ['H2'], oche: ['H1'] }),
        next: function (at, t) {
          var pool = t < 0.46 ? ['chair', 'chair', 'oche', 'barS'] : ['seatT1', 'barS', 'oche', 'chair', 'seatT1'];
          pool = pool.filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0];
        },
        lines: {
          sit: ['Zzz... that is not a fish, that is a sock... zzz.', 'In my day the sea was wetter and the rum was stronger.', 'Dominoes. Me against me. I am winning. I am also losing.', 'Marta, same again. And one for the cat.'],
          reach: ['Steady... steady... FIRE! ...Hm. Missed the wall.', 'The board is crooked. It has always been crooked.'],
          click: ['Wendell Tuck, forty years before the mast, and ten years before the bar. Mind your head.', 'Sit down, sit down. I will tell you about the Great Eel. It was longer than this tavern.', 'Never trust a seagull. Never trust a lighthouse. Trust the stew.', 'My tab? Ask Marta. Ask her gently.'],
          arrive: ['Morning, Marta. The chair kept my shape, I hope.'], leave: ['Off home. Mind the cat, he thinks he owns the chair.']
        }
      },
      {
        name: 'Rowan Lark', role: 'Travelling bard', look: ROWAN, leaveAct: 'Packing up the lute for the road', awayAct: 'On the road to the next harbour',
        present: function (t) { return t >= 0.58 && t < 0.94; },
        start: function () { return 'stage'; },
        spots: spots({
          stage: { x: 9.0, y: 1.55, z: 5, face: 'down', anim: 'brew', act: 'Playing the Ballad of the Very Long Eel', wait: [18000, 28000] },
          tuneT2: { x: 7.6, y: 3.15, z: 4, face: 'down', anim: 'sit', act: 'Tuning the lute at the stage-side table', wait: [8000, 12000] },
          barB: { x: 6.9, y: 2.95, z: 4, face: 'down', anim: 'sit', act: 'Wetting the whistle', wait: [8000, 12000] }
        }),
        edges: edges({ stage: ['H3'], tuneT2: ['H3', 'P4'], barB: ['H2', 'H3'] }),
        next: function (at, t) {
          if (at === 'stage') return Math.random() < 0.5 ? 'tuneT2' : 'barB';
          return 'stage';
        },
        lines: {
          brew: ['And the eel went on, and on, and on... and on...', 'A one, a two, a "mind the cat", a three...', 'This one is a love song. About a lighthouse. It is not going well for the lighthouse.'],
          sit: ['Tuning, tuning. A lute is a very opinionated chair.', 'Marta, a cordial for the throat. And a small one for the lute.'],
          click: ['Rowan Lark, bard of nobody in particular. Requests: yes. Tomatoes: no.', 'I know four hundred songs. Three hundred and ninety-nine are about eels.', 'The acoustics here are splendid. The ceiling hums back.', 'Tip the hat and I will play the quiet one. Do not tip and I will play the long one.'],
          arrive: ['Evening, all! Where is the stage? Ah, the planks.'], leave: ['Thank you, thank you! Tip your keeper! Goodnight, Brinehaven!']
        }
      }
    ]
  });
})();
