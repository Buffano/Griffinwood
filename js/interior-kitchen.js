/* Griffinwood Village - js/interior-kitchen.js (v9)
 * The Royal Kitchen, behind the swing door in the west wall of the Royal Hall (GW.Interior.go('kitchen') from the hall; the kitchen's
 * own swing door goes back with GW.Interior.go('royal')). No door in the village (noZone). Registers with GW.Interior.addRoom().
 * v13: a little round-topped door under the window in the west wall opens onto the Great Pantry (GW.Interior.go('pantry'); js/interior-pantry.js).
 * People: Mistress Hettie Crumb (cook: stirs, tastes, shouts orders), Pim Alder (scullery boy: carries platters; at supper time the
 * platters leave toward the hall), and Biscuit the cat asleep by the hearth. Egg: 'mushroom-stew' (a little pot with a note on the prep table).
 * All art, characters and jokes are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 10, ny: 7, wh: 104 };
  var COPPER = ['#e0884a', '#c46a34', '#8a4224', '#f6b078'], TH = 16;        // copper light/base/dark/highlight; prep table height
  function supper(t) { return t >= 0.66 && t < 0.80; }
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return { c: c, g: c.getContext('2d') }; }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  function shadowOn(g, cx, cy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function wallBlit(g, wall, a0, out, z0, cv) {
    var w = cv.width, h = cv.height, p0 = wall === 'R' ? P(a0, out, z0) : P(out, a0, z0), k;
    for (k = 0; k < w; k++) {
      if (wall === 'R') g.drawImage(cv, k, 0, 1, h, p0[0] + k, p0[1] + Math.floor(k / 2) - h, 1, h);
      else g.drawImage(cv, k, 0, 1, h, p0[0] - (w - 1) + k, p0[1] + Math.floor((w - 1 - k) / 2) - h, 1, h);
    }
    return { x: wall === 'R' ? p0[0] : p0[0] - (w - 1), y: Math.min(p0[1], p0[1] + Math.floor((w - 1) / 2)) - h, w: w, h: h + Math.floor(w / 2) };
  }
  var KFONT = { H: ['101', '101', '111', '101', '101'], A: ['010', '101', '111', '101', '101'], L: ['100', '100', '100', '100', '111'] };
  var HU = 124;                        // hall door: right wall, wall-space u 124..150 (ix 7.75..9.4)

  // ------------------------------------------------------------------ small original props
  function barrel(g, ix, iy, h, bandCol) {
    var c = P(ix, iy, 0), w = 8, j, body = ['#8a5a34', '#7a4c2a', '#9a6a40'];
    shadowOn(g, ix + 0.05, iy + 0.05, 11, 4);
    disc(g, c[0], c[1] - h, w + 1, 5, OUT); R(g, c[0] - w - 1, c[1] - h, 2 * w + 3, h, OUT); disc(g, c[0], c[1], w + 1, 5, OUT);
    for (j = 0; j < h; j++) { var bulge = Math.round(Math.sin((j + 1) / (h + 1) * Math.PI) * 1.4); for (var x = -w - bulge + 1; x <= w + bulge; x++) R(g, c[0] + x - 0, c[1] - h + j, 1, 1, body[((x + 40) >> 1) % 3]); }
    disc(g, c[0], c[1], w, 4, '#7a4c2a'); R(g, c[0] - w, c[1] - h, 2 * w + 1, h, body[1]); for (var xx = -w; xx <= w; xx++) R(g, c[0] + xx, c[1] - h, 1, h, body[((xx + 40) >> 1) % 3]);
    disc(g, c[0], c[1] - h, w, 4, '#b88250'); disc(g, c[0], c[1] - h, w - 2, 2, '#9a6a40'); R(g, c[0] - 2, c[1] - h - 1, 5, 1, '#c8955f');
    [2, h - 4].forEach(function (b) { R(g, c[0] - w - 1, c[1] - b - 1, 2 * w + 3, 2, bandCol || IRON[1]); R(g, c[0] - w - 1, c[1] - b - 1, 2 * w + 3, 1, IRON[2]); });
    R(g, c[0] - w + 1, c[1] - h + 2, 1, h - 4, '#b88250');
  }
  function sack(g, ix, iy, col, mark) {
    var c = P(ix, iy, 0); shadowOn(g, ix, iy, 9, 3);
    disc(g, c[0], c[1] - 6, 8, 7, OUT); disc(g, c[0], c[1] - 6, 7, 6, col); disc(g, c[0] - 2, c[1] - 8, 3, 3, mix(col, '#ffffff', 0.22));
    R(g, c[0] - 3, c[1] - 14, 7, 3, OUT); R(g, c[0] - 2, c[1] - 13, 5, 2, mix(col, '#000000', 0.12)); R(g, c[0] - 3, c[1] - 11, 7, 1, '#a8433f');
    if (mark) { R(g, c[0] - 3, c[1] - 7, 6, 1, '#8a6a4a'); R(g, c[0] - 2, c[1] - 5, 4, 1, '#8a6a4a'); R(g, c[0], c[1] - 3, 2, 1, '#8a6a4a'); }
  }
  function copperPot(g, cx, cy, r, h, lid) {        // a stockpot seen from the side (cy = its base), handles left and right, optional lid
    var j;
    R(g, cx - r - 2, cy - h - 1, 2 * r + 5, h + 2, OUT); R(g, cx - r, cy - h, 2 * r + 1, h, COPPER[1]);
    for (j = 0; j < h; j++) { R(g, cx - r, cy - h + j, 2, 1, COPPER[0]); R(g, cx + r - 1, cy - h + j, 2, 1, COPPER[2]); }
    R(g, cx - r - 1, cy - h, 2 * r + 3, 2, COPPER[0]); R(g, cx - r - 1, cy - h, 2 * r + 3, 1, COPPER[3]); R(g, cx - r + 2, cy - h + 3, 1, Math.max(1, h - 6), '#ffd0a0'); R(g, cx - r, cy - 1, 2 * r + 1, 1, COPPER[2]);
    R(g, cx - r - 2, cy - h + 2, 2, 2, IRON[1]); R(g, cx + r + 1, cy - h + 2, 2, 2, IRON[1]);
    if (lid) { R(g, cx - r, cy - h - 3, 2 * r + 1, 2, COPPER[1]); R(g, cx - r, cy - h - 3, 2 * r + 1, 1, COPPER[3]); R(g, cx - 1, cy - h - 5, 3, 2, COPPER[2]); }
  }
  function saucepan(g, cx, cy, r, h) {               // a small pot with a long handle to the right
    R(g, cx - r - 1, cy - h - 1, 2 * r + 3, h + 2, OUT); R(g, cx - r, cy - h, 2 * r + 1, h, COPPER[1]); R(g, cx - r, cy - h, 2 * r + 1, 1, COPPER[3]); R(g, cx - r, cy - h + 1, 1, h - 1, COPPER[0]); R(g, cx + r, cy - h + 1, 1, h - 1, COPPER[2]); R(g, cx - r + 1, cy - h + 3, 1, 2, '#ffd0a0');
    R(g, cx + r + 1, cy - h + 1, 7, 3, OUT); R(g, cx + r + 1, cy - h + 2, 6, 1, '#5e3a26'); R(g, cx + r + 7, cy - h + 2, 1, 1, IRON[1]);
  }
  function kettle(g, cx, cy, r) {                    // a round copper kettle with a spout and a handle arc
    disc(g, cx, cy - r, r + 1, r + 1, OUT); disc(g, cx, cy - r, r, r, COPPER[1]); disc(g, cx - 1, cy - r - 1, r - 2, r - 2, COPPER[0]); R(g, cx - r + 1, cy - r - 1, 1, 2, '#ffd0a0'); R(g, cx - r, cy - 2, 2 * r + 1, 2, COPPER[2]);
    R(g, cx + r, cy - r - 1, 4, 2, OUT); R(g, cx + r + 1, cy - r - 2, 3, 2, COPPER[1]); R(g, cx - 3, cy - 2 * r - 1, 7, 2, OUT); R(g, cx - 2, cy - 2 * r, 5, 1, IRON[1]); R(g, cx - 1, cy - 2 * r - 2, 3, 1, COPPER[3]);
  }
  function fryPan(g, cx, cy, r) {                    // a frying pan hung by its handle, seen from the front
    R(g, cx - 1, cy - 2 * r - 8, 3, 9, OUT); R(g, cx, cy - 2 * r - 7, 1, 8, '#5e3a26'); disc(g, cx, cy - r, r + 1, r + 1, OUT); disc(g, cx, cy - r, r, r, COPPER[1]); disc(g, cx, cy - r, r - 2, r - 2, '#3a2a28'); disc(g, cx - 1, cy - r - 1, r - 4, r - 4, '#4a3a38'); R(g, cx - r + 1, cy - r - 2, 1, 3, '#ffd0a0');
  }
  function crock(g, p, col, lid) {                    // stoneware crock with a cloth tied on top
    R(g, p[0] - 4, p[1] - 9, 9, 9, OUT); R(g, p[0] - 3, p[1] - 8, 7, 8, col); R(g, p[0] - 3, p[1] - 8, 2, 8, mix(col, '#ffffff', 0.25)); R(g, p[0] + 2, p[1] - 8, 2, 8, mix(col, '#000000', 0.2));
    R(g, p[0] - 4, p[1] - 10, 9, 2, mix(col, '#000000', 0.12)); R(g, p[0] - 3, p[1] - 12, 7, 3, lid); R(g, p[0] - 3, p[1] - 12, 7, 1, mix(lid, '#ffffff', 0.4)); R(g, p[0] - 1, p[1] - 13, 3, 1, lid); R(g, p[0] - 3, p[1] - 9, 7, 1, '#a8433f');
  }
  function jam(g, p, col) {                           // glass jar of preserves
    R(g, p[0] - 3, p[1] - 8, 7, 8, OUT); R(g, p[0] - 2, p[1] - 7, 5, 6, col); R(g, p[0] - 2, p[1] - 7, 1, 6, mix(col, '#ffffff', 0.5)); R(g, p[0] + 2, p[1] - 7, 1, 6, mix(col, '#000000', 0.3));
    R(g, p[0] - 3, p[1] - 10, 7, 2, '#d8c8a8'); R(g, p[0] - 3, p[1] - 9, 7, 1, '#f3ead6'); R(g, p[0] - 1, p[1] - 5, 3, 2, '#f6ecd8');
  }
  function cheese(g, p) {
    disc(g, p[0], p[1] - 3, 6, 3, OUT); R(g, p[0] - 6, p[1] - 6, 13, 6, OUT); R(g, p[0] - 5, p[1] - 5, 11, 5, '#e8b84a'); disc(g, p[0], p[1] - 5, 5, 2, '#f6d06a'); disc(g, p[0], p[1], 5, 2, '#c8902a');
    R(g, p[0] - 2, p[1] - 4, 2, 2, '#c8902a'); R(g, p[0] + 2, p[1] - 3, 1, 1, '#c8902a'); R(g, p[0] + 4, p[1] - 6, 3, 2, OUT); R(g, p[0] + 4, p[1] - 5, 2, 1, '#e8b84a');
  }
  function loaf(g, p) {
    disc(g, p[0], p[1] - 3, 7, 3, OUT); disc(g, p[0], p[1] - 3, 6, 2, '#c8803a'); disc(g, p[0], p[1] - 4, 5, 2, '#e0a050'); R(g, p[0] - 3, p[1] - 5, 1, 1, '#f6d8a0'); R(g, p[0], p[1] - 6, 1, 1, '#f6d8a0'); R(g, p[0] + 3, p[1] - 5, 1, 1, '#f6d8a0');
  }
  function plate(g, p, col) {                         // plate standing on edge
    disc(g, p[0], p[1] - 5, 5, 5, OUT); disc(g, p[0], p[1] - 5, 4, 4, '#f4f0e6'); disc(g, p[0], p[1] - 5, 3, 3, col); disc(g, p[0], p[1] - 5, 1, 1, '#f4f0e6'); R(g, p[0] - 3, p[1] - 8, 2, 1, '#ffffff');
  }
  function mug(g, p, col) { R(g, p[0] - 3, p[1] - 6, 7, 6, OUT); R(g, p[0] - 2, p[1] - 5, 5, 5, col); R(g, p[0] - 2, p[1] - 5, 1, 5, mix(col, '#ffffff', 0.35)); R(g, p[0] + 3, p[1] - 4, 2, 3, OUT); R(g, p[0] + 4, p[1] - 3, 1, 1, col); R(g, p[0] - 2, p[1] - 5, 5, 1, '#f6ecd8'); }
  function hamHook(g, p, kind) {                      // hanging ham / sausage string / garlic braid
    line(g, p[0], p[1], p[0], p[1] + 6, '#6e5346');
    if (kind === 0) { disc(g, p[0], p[1] + 14, 5, 7, OUT); disc(g, p[0], p[1] + 14, 4, 6, '#b8584a'); disc(g, p[0] - 1, p[1] + 12, 2, 3, '#d8806a'); R(g, p[0] - 1, p[1] + 6, 3, 3, '#e8c8a8'); R(g, p[0] + 2, p[1] + 16, 1, 3, '#8a3a34'); }
    else if (kind === 1) { for (var j = 0; j < 4; j++) { disc(g, p[0], p[1] + 9 + j * 5, 3, 2, OUT); disc(g, p[0], p[1] + 9 + j * 5, 2, 2, j & 1 ? '#a8433f' : '#c8584a'); R(g, p[0] - 1, p[1] + 8 + j * 5, 1, 1, '#e8908a'); } }
    else { for (var q = 0; q < 6; q++) { disc(g, p[0] + (q & 1 ? 2 : -2), p[1] + 8 + q * 3, 3, 2, OUT); disc(g, p[0] + (q & 1 ? 2 : -2), p[1] + 8 + q * 3, 2, 1, '#f3ead6'); R(g, p[0] + (q & 1 ? 2 : -2), p[1] + 8 + q * 3, 1, 1, '#c8a8d0'); } }
  }
  function tapestry() {                               // The Boat Fair (moved here from the Royal Hall): boats, bunting and a crowd on the quay
    var T = cvs(34, 40), g = T.g, i;
    R(g, 0, 0, 34, 40, GOLDD); R(g, 1, 1, 32, 37, '#3a5a6a'); for (i = 0; i < 34; i += 3) R(g, i, 38, 2, 2, GOLD);
    R(g, 1, 22, 32, 16, '#4f86a8'); R(g, 1, 18, 32, 5, '#d8cfbe');
    [[3, 27, '#c8402a'], [13, 31, '#f2c44e'], [22, 26, '#3f7a3a']].forEach(function (b) { R(g, b[0], b[1], 9, 3, '#8a5a3a'); R(g, b[0] + 4, b[1] - 8, 1, 8, '#5e3a26'); R(g, b[0] + 5, b[1] - 8, 3, 6, b[2]); });
    for (i = 1; i < 33; i += 2) R(g, i, 6 + Math.round(Math.sin(i / 5) * 2), 2, 2, ['#c8402a', '#f2c44e', '#4f86e0', '#9be06a'][i % 4]);
    for (i = 3; i < 32; i += 3) { R(g, i, 14, 2, 4, ['#c8402a', '#3f7a3a', '#6a4aa8', '#e8a040'][i % 4]); R(g, i, 12, 2, 2, '#f0c8a8'); }
    return T.c;
  }

  // ------------------------------------------------------------------ the room
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY;
    var STONE = ['#9a8e8a', '#a89c96', '#8a7e7c', '#b4a8a0'];
    var K = L.roomKit({
      seed: 909, noWindow: true, door: { none: true, u0: 400 },   // (u0 400: the stock wall door is parked off the wall; the little pantry door below is the one that opens)
      plaster: [['#f0e0bc', '#e6d0a4', '#cfb688'], ['#dcc8a2', '#cfb78e', '#b89e74']],
      wains: { base: '#3e281a', panel: '#5e3a26', hi: '#8a5a34', lo: '#2a1810', rail: '#8a5a34', mid: '#4a2c1c' },
      floorFn: function (ix, iy, x, y) {
        var row = Math.floor(iy / 0.85), off = ((row * 5) % 3) * 0.4 + (row & 1 ? 0.55 : 0), col = Math.floor((ix + off) / 1.25), fu = (ix + off) / 1.25 - col, fv = iy / 0.85 - row;
        var h = ((row * 31 + col * 17) % 11) / 11, base = STONE[(row * 3 + col) & 3];
        if (fu < 0.045 || fv < 0.07) return '#544a4c';
        var c = mix(base, '#6e6270', h * 0.3);
        if (fv > 0.88 || fu > 0.94) c = mix(c, '#544a4c', 0.35);
        if (fu < 0.14 && fv < 0.5) c = mix(c, '#ffffff', 0.12);
        if (((x * 13 + y * 7) % 23) === 0) c = mix(c, '#ffffff', 0.18);
        if (((x * 5 + y * 11) % 31) === 0) c = mix(c, '#3a3040', 0.35);
        if (ix > 1.0 && ix < 4.7 && iy < 1.9) c = mix(c, '#d8c0a0', 0.22 * (1 - iy / 1.9));            // warm hearth glow on the flags
        if (iy > 1.0 && iy < 2.9 && ix > 8.0 && ix < 9.5) c = mix(c, '#b8a080', 0.2);                  // worn path to the hall door
        return c;
      },
      decor: function (WR, WL, arch) {
        // the swing door to the Royal Hall (right wall): stone frame, two leaves, a brass plate, a lintel board
        WR.F(HU - 3, 0, 32, 56, WR.D('#8e7464')); WR.F(HU - 3, 0, 3, 56, WR.D('#a8987c')); WR.F(HU + 26, 0, 3, 56, WR.D('#6e5a48'));
        WR.F(HU, 0, 26, 46, WR.D('#2a1a14')); WR.F(HU + 1, 32, 24, 13, WR.D('#5a2a6a')); WR.F(HU + 4, 36, 4, 6, WR.D('#7a4a8a')); WR.F(HU + 16, 35, 5, 6, WR.D('#7a4a8a'));
        [HU, HU + 14].forEach(function (lu) { WR.F(lu, 3, 12, 29, WR.D('#8a5a34')); WR.F(lu, 3, 12, 1, WR.D('#4a2c1c')); for (var pq = 3; pq < 12; pq += 4) WR.F(lu + pq, 4, 1, 27, WR.D('#5e3a26')); WR.F(lu + 10, 4, 1, 27, WR.D('#b88250')); WR.F(lu, 30, 12, 2, WR.D(IRON[1])); });
        WR.F(HU + 9, 13, 8, 9, GOLDD); WR.F(HU + 10, 14, 6, 7, GOLD); WR.F(HU + 10, 20, 6, 1, GOLDH);
        WR.F(HU + 12, 15, 2, 4, WR.D('#5a2a6a')); WR.F(HU + 11, 17, 4, 1, WR.D('#5a2a6a')); WR.F(HU + 12, 19, 2, 1, WR.D('#5a2a6a'));
        WR.F(HU + 3, 18, 2, 2, GOLD); WR.F(HU + 21, 18, 2, 2, GOLD);
        WR.F(HU - 3, 46, 32, 9, WR.D(WOODD)); WR.F(HU - 3, 54, 32, 1, GOLDD); WR.F(HU - 3, 46, 32, 1, GOLDD);
        'HALL'.split('').forEach(function (ch, n) { KFONT[ch].forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') WR.F(HU + 5 + n * 4 + xx, 52 - yy, 1, 1, GOLDH); }); });
        // v13: the little door to the Great Pantry, left wall under the window: small, round-topped, ordinary
        arch(WL.F, 53, 16, 0, 29, WL.D(WOODX)); arch(WL.F, 54, 14, 0, 27, WL.D('#7a4a2e'));
        for (var pq = 57; pq < 66; pq += 4) WL.F(pq, 1, 1, 24, WL.D('#5a3420'));
        WL.F(54, 7, 14, 2, WL.D(IRON[1])); WL.F(54, 19, 14, 2, WL.D(IRON[1])); WL.F(64, 12, 3, 3, GOLD); WL.F(64, 13, 3, 1, GOLDH); WL.F(54, 1, 14, 1, WL.D('#3a2218'));
        // window on the left wall (glass painted in the overlays)
        arch(WL.F, 42, 30, 34, 50, WL.D(WOODX)); arch(WL.F, 44, 26, 36, 46, WL.D('#2a2840'));
        // soot over the hearth
        for (var su = 20; su < 70; su += 3) WR.F(su, 56 + ((su * 7) % 9), 3, 24, WR.D('#d0b890'));
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k, x, y;
    var add = function (s) { art.statics.push(s); return s; }, rs = rng(61);
    var pdh = P(0.12, 3.85, 3); halo(gg, pdh[0], pdh[1], 9, '#ffe9b0', 0.5);         // a thread of warm light under the little pantry door
    // ---- the great hearth (right wall, ix 1.2 .. 4.4): stone hood, dark mouth, crane and cauldron
    var f0 = 1.2, f1 = 4.4, fd = 0.75, top = 66, hood = 98;
    poly(g, [P(f0, fd, 0), P(f1, fd, 0), P(f1, fd, hood), P(f0, fd, hood)], '#a8987e'); poly(g, [P(f1, fd, 0), P(f1, 0, 0), P(f1, 0, hood), P(f1, fd, hood)], '#7a6a56');
    for (y = 3; y < hood; y += 7) { var a1 = P(f0, fd, y), b1 = P(f1, fd, y); line(g, a1[0], a1[1], b1[0], b1[1], '#6e604e'); for (k = 0; k < 11; k++) { var pa = P(f0 + k * 0.3 + ((y / 7) & 1 ? 0.15 : 0), fd, y); R(g, pa[0], pa[1] - 7, 1, 7, '#6e604e'); } }
    for (k = 0; k < 90; k++) { var sp = P(f0 + rs() * 3.2, fd, 4 + rs() * (hood - 8)); R(g, sp[0], sp[1], 2, 1, rs() < 0.5 ? '#c8b898' : '#8a7a66'); }
    for (k = 0; k < 40; k++) { var so = P(f0 + 0.3 + rs() * 2.6, fd, 62 + rs() * 34); R(g, so[0], so[1], 2, 1, 'rgba(60,40,36,0.28)'); }        // soot streaks
    for (k = 0; k <= 80; k++) {         // the arched mouth
      var t2 = k / 80, a2 = f0 + 0.35 + (f1 - f0 - 0.7) * t2, hz = 40 + Math.round(16 * Math.sin(t2 * Math.PI)), pb = P(a2, fd, 0);
      R(g, pb[0], pb[1] - hz, 1, hz, k < 3 || k > 77 ? '#5a4a3a' : mix('#2a1612', '#5a3226', t2 * (1 - t2) * 3));
    }
    poly(g, [P(f0 + 0.35, fd, 0), P(f1 - 0.35, fd, 0), P(f1 - 0.35, fd + 0.55, 0), P(f0 + 0.35, fd + 0.55, 0)], '#7a7066');       // hearthstone
    var hz0 = 62; poly(g, [P(f0 - 0.1, fd, hz0), P(f1 + 0.1, fd, hz0), P(f1 + 0.1, fd + 0.28, hz0), P(f0 - 0.1, fd + 0.28, hz0)], '#8a5a34'); poly(g, [P(f0 - 0.1, fd + 0.28, hz0), P(f1 + 0.1, fd + 0.28, hz0), P(f1 + 0.1, fd + 0.28, hz0 - 5), P(f0 - 0.1, fd + 0.28, hz0 - 5)], '#5e3a26');   // mantel beam
    var fireAt = P(2.8, fd - 0.05, 2); halo(gg, fireAt[0], fireAt[1] - 12, 56, '#ff9a40', 0.6); halo(gg, fireAt[0], fireAt[1] - 8, 30, '#ffd070', 0.5); halo(gg, fireAt[0], fireAt[1] - 8, 34, '#ffd070', 0.5);
    var lg1 = P(2.0, fd - 0.1, 3), lg2 = P(3.6, fd - 0.1, 3); line(g, lg1[0], lg1[1], lg2[0], lg2[1], '#5e3a26'); line(g, lg1[0], lg1[1] + 1, lg2[0], lg2[1] + 1, '#3a2218'); line(g, lg1[0], lg1[1] + 2, lg2[0], lg2[1] + 2, '#2a1810');
    // iron crane: a post at the left of the mouth, an arm over the fire and a chain
    var cp0 = P(1.75, fd - 0.02, 0), cp1 = P(1.75, fd - 0.02, 54), cp2 = P(2.8, fd - 0.02, 54);
    line(g, cp0[0], cp0[1], cp1[0], cp1[1], IRON[2]); line(g, cp0[0] + 1, cp0[1], cp1[0] + 1, cp1[1], IRON[1]); line(g, cp1[0], cp1[1], cp2[0], cp2[1], IRON[2]); line(g, cp1[0], cp1[1] + 1, cp2[0], cp2[1] + 1, IRON[1]);
    line(g, cp2[0], cp2[1], cp2[0], cp2[1] + 14, IRON[1]); for (k = 0; k < 14; k += 3) R(g, cp2[0] - 1, cp2[1] + k, 2, 2, IRON[2]);
    [[1.0, 18], [4.55, 18]].forEach(function (c) { var q = P(c[0], fd + 0.05, c[1]); R(g, q[0] - 1, q[1] - 3, 3, 6, GOLDD); K.candle(q[0], q[1] + 1, 5, false); });
    // herb bundles and cured things on a rail beside the hearth, and a pot rail over the pantry
    for (k = 0; k < 3; k++) K.herb(P(0.38 + k * 0.28, 0.06, 92), k, 5 + (k & 1) * 3);
    var railA = P(0.2, 0.1, 94), railB = P(1.15, 0.1, 94); line(g, railA[0], railA[1], railB[0], railB[1], WOODD); line(g, railA[0], railA[1] - 1, railB[0], railB[1] - 1, WOODH);
    var rl0 = P(4.85, 0.1, 86), rl1 = P(7.55, 0.1, 86); line(g, rl0[0], rl0[1], rl1[0], rl1[1], WOODD); line(g, rl0[0], rl0[1] - 1, rl1[0], rl1[1] - 1, WOODH);
    [[5.05, 0, 0], [5.55, 2, 4], [6.05, 1, 0], [6.55, 2, 3], [7.05, 0, 1]].forEach(function (h, j) { var q = P(h[0], 0.12, 86); if (j % 2) hamHook(g, q, h[1]); else hamHook(g, q, h[1] === 0 ? 1 : h[1]); });
    // copper pots on the wall hooks above the dresser, and a ladle set
    var dr = [[0.55, 60, 4, 6, 1], [1.05, 64, 5, 8, 0], [1.6, 58, 4, 5, 1]];
    // ---- pantry (right wall, ix 4.95 .. 7.45): shelves of crocks, jars, cheese and loaves
    var cr = ['#a8683a', '#7a8a98', '#c8a060', '#8a6a4a'];
    K.shelf('R', 4.95, 7.45, [16, 36, 56], 88, true, function (p, r3, zi) {
      var q = r3();
      if (zi === 0) { if (q < 0.4) { crock(g, p, cr[(r3() * 4) | 0], '#e6dcc4'); return 0.5; } if (q < 0.75) { cheese(g, p); return 0.62; } loaf(g, p); return 0.5; }
      if (zi === 1) { if (q < 0.65) { jam(g, p, ['#c8403a', '#e8a040', '#7a3a8a', '#6aa84a'][(r3() * 4) | 0]); return 0.34; } crock(g, p, cr[(r3() * 4) | 0], '#d8c8a8'); return 0.5; }
      if (q < 0.5) { jam(g, p, ['#c8403a', '#e8a040', '#7a3a8a', '#6aa84a', '#4f86a8'][(r3() * 5) | 0]); return 0.34; } crock(g, p, cr[(r3() * 4) | 0], '#e6dcc4'); return 0.5;
    });
    var pantryRect = (function () { var a = P(4.95, 0.3, 0), b = P(7.45, 0, 0), c2 = P(7.45, 0, 70); return { x: a[0], y: c2[1], w: b[0] - a[0], h: 72 }; })();
    add({ x: pantryRect.x, y: pantryRect.y, w: pantryRect.w, h: pantryRect.h, texts: ['The pantry: forty-one crocks, twelve cheeses, and one jar labelled "Do not open until the war is over." (Which war? Nobody remembers.)', 'Hettie knows the shelf of every jar by smell alone. Pim is learning. Slowly. Sneezing.', 'A jar of pickled onions winks in the light. Pickled onions do not wink. Probably the light.'] });
    // ---- dresser with plates and mugs (left wall, iy 0.25 .. 2.35) and a window
    K.shelf('L', 0.3, 2.3, [16, 36, 56], 77, false, function (p, r3, zi) {
      var q = r3(); if (zi === 2) { mug(g, p, ['#c8803a', '#7a8a98', '#a8433f'][(r3() * 3) | 0]); return 0.34; }
      if (q < 0.7) { plate(g, p, ['#4f86a8', '#c8403a', '#6aa84a'][(r3() * 3) | 0]); return 0.4; } mug(g, p, ['#c8803a', '#7a8a98'][(r3() * 2) | 0]); return 0.34;
    });
    var dresserRect = (function () { var a = P(0.1, 2.3, 0), b = P(0.1, 0.3, 0), c2 = P(0.1, 0.3, 70); return { x: a[0], y: c2[1], w: b[0] - a[0], h: 72 }; })();
    add({ x: dresserRect.x, y: dresserRect.y, w: dresserRect.w, h: dresserRect.h, texts: ['The dresser: sixty blue-and-white plates, one for each cook who ever shouted in this kitchen. Hettie has promoted herself to three.', 'A mug reads "WORLD\'S OKAYEST COOK". Hettie put it there herself. She says it is a test.'] });
    // window sill with a pot of mint, and the Boat Fair tapestry
    var sillP = P(0.1, 3.55, 36); R(g, sillP[0] - 7, sillP[1] - 1, 15, 2, WOODH); copperPot(g, sillP[0] - 3, sillP[1] - 1, 4, 5, false); R(g, sillP[0] - 5, sillP[1] - 12, 1, 6, '#3b8246'); R(g, sillP[0] - 3, sillP[1] - 14, 2, 8, '#5aa852'); R(g, sillP[0] - 1, sillP[1] - 11, 2, 5, '#7fbf6a'); R(g, sillP[0] + 1, sillP[1] - 12, 1, 6, '#3b8246');
    var tp = wallBlit(g, 'L', 4.72, 0.03, 30, tapestry()); add({ x: tp.x, y: tp.y, w: tp.w, h: tp.h, text: 'The Boat Fair: every spring the barges race for a golden oar. The winner usually drops it in the moat. (Moved to the kitchen after the great pie incident in the hall.)' });
    add({ x: P(0.1, 4.4, 0)[0], y: P(0.1, 2.7, 82)[1], w: P(0.1, 2.7, 0)[0] - P(0.1, 4.4, 0)[0], h: 56, kind: 'parch', fn: function (sc) { sc.say(lightText(sc.curT), P(0.1, 3.55, 40)[0], P(0.1, 3.55, 76)[1], 'parch'); }, stop: true });
    // ---- floor props: barrels, sacks, a washtub, a crate
    barrel(g, 0.7, 5.85, 17); barrel(g, 0.7, 6.55, 17); barrel(g, 1.55, 6.35, 13, '#a8433f');
    add({ x: P(0.7, 6.55, 0)[0] - 12, y: P(0.7, 6.55, 0)[1] - 24, w: 28, h: 34, texts: ['Barrels. One of cider, one of pickles, one of something nobody has been brave enough to open.', 'Pim hides in the empty barrel when Hettie shouts. She knows. She keeps shouting anyway.'] });
    sack(g, 9.2, 2.9, '#c8b890', true); sack(g, 8.55, 3.5, '#d8c8a0', true); sack(g, 9.4, 3.7, '#b8a880', false);
    add({ x: P(9.2, 3.5, 0)[0] - 18, y: P(9.2, 3.5, 0)[1] - 20, w: 34, h: 24, text: 'Flour sacks. They are heavier than they look and quieter than Pim. A paw-print on one reads: "Not me."' });
    var tub = P(8.9, 5.7, 0); shadowOn(g, 8.95, 5.75, 14, 5); disc(g, tub[0], tub[1] - 8, 11, 6, OUT); R(g, tub[0] - 11, tub[1] - 8, 23, 8, OUT); disc(g, tub[0], tub[1], 11, 6, OUT);
    R(g, tub[0] - 10, tub[1] - 8, 21, 8, '#8a5a34'); for (k = -10; k < 11; k += 3) R(g, tub[0] + k, tub[1] - 8, 1, 8, '#6a4228'); disc(g, tub[0], tub[1], 10, 5, '#7a4c2a'); disc(g, tub[0], tub[1] - 8, 10, 5, '#b88250'); disc(g, tub[0], tub[1] - 8, 8, 4, '#6aa0b8');
    R(g, tub[0] - 4, tub[1] - 10, 5, 1, '#c8e4f0'); R(g, tub[0] + 2, tub[1] - 7, 3, 1, '#c8e4f0'); R(g, tub[0] - 10, tub[1] - 5, 21, 2, IRON[1]); disc(g, tub[0] + 3, tub[1] - 9, 3, 1, '#fdfdff');
    add({ x: tub[0] - 12, y: tub[1] - 20, w: 26, h: 24, text: 'The washing-up tub. The water has seen better days. And worse ones. Mostly worse.' });
    // a rolled sleeping mat / the cat basket by the hearth (the cat is a sprite)
    var mat = P(1.95, 1.8); disc(g, mat[0], mat[1], 17, 7, '#4a2c1c'); disc(g, mat[0], mat[1], 15, 6, '#a8433f'); disc(g, mat[0], mat[1], 11, 4, '#d8a050'); disc(g, mat[0], mat[1], 6, 2, '#a8433f'); for (k = -14; k < 15; k += 4) R(g, mat[0] + k, mat[1] + (k & 4 ? -1 : 0), 2, 1, '#f3ead6');
    // ---- the prep table layer (drawn in front of seated/standing helpers behind it, behind those in front)
    var tx0 = 3.3, ty0 = 3.0, tx1 = 7.3, ty1 = 4.1, pieces = {}, tb = layer(), q = tb.g;
    shadowOn(q, (tx0 + tx1) / 2, ty1 - 0.1, 44, 9);
    [[tx0 + 0.14, ty0 + 0.14], [tx1 - 0.14, ty0 + 0.14], [tx0 + 0.14, ty1 - 0.14], [tx1 - 0.14, ty1 - 0.14]].forEach(function (l) { box(q, l[0] - 0.09, l[1] - 0.09, l[0] + 0.09, l[1] + 0.09, 0, TH, WOOD, WOOD, WOODD); });
    box(q, tx0 + 0.1, ty0 + 0.1, tx1 - 0.1, ty1 - 0.1, TH - 7, TH - 5, WOOD, WOODD, WOODD);                       // lower shelf
    box(q, tx0, ty0, tx1, ty1, TH - 3, TH, '#c8955f', '#9a6a40', '#7a4c2a');
    for (x = tx0 + 0.2; x < tx1; x += 0.6) { var pl = P(x, ty0, TH), pm = P(x, ty1, TH); line(q, pl[0], pl[1], pm[0], pm[1], '#b08050'); }
    for (k = 0; k < 40; k++) { var kp = P(tx0 + rs() * (tx1 - tx0), ty0 + rs() * (ty1 - ty0), TH); R(q, kp[0], kp[1], 2, 1, '#a8703c'); }
    poly(q, [P(tx0, ty1, TH - 3), P(tx1, ty1, TH - 3), P(tx1, ty1, TH - 3), P(tx0, ty1, TH - 3)], WOOD);
    // flour dusting and a rolled dough with a pin
    var fl = P(4.2, 3.75, TH); disc(q, fl[0], fl[1], 9, 3, '#f3ead6'); disc(q, fl[0] - 1, fl[1] - 1, 6, 2, '#fbf6ea'); disc(q, fl[0] + 1, fl[1] - 2, 5, 2, '#e8c890'); R(q, fl[0] - 9, fl[1] + 1, 18, 2, '#c8955f');
    R(q, fl[0] + 6, fl[1] - 4, 10, 2, OUT); R(q, fl[0] + 7, fl[1] - 3, 8, 1, '#d8a868'); R(q, fl[0] + 6, fl[1] - 5, 2, 3, '#8a5a34'); R(q, fl[0] + 15, fl[1] - 4, 2, 3, '#8a5a34');
    // chopping board with a pile of vegetables and a knife
    var cb = P(5.6, 3.45, TH); box(q, 5.1, 3.2, 6.15, 3.75, TH, TH + 1, '#d8a868', '#a8703c', '#8a5a34');
    [['#c8403a', -5, -3], ['#e8a040', 0, -3], ['#6aa84a', 4, -4], ['#7a3a8a', 2, -6], ['#e8a040', -3, -6]].forEach(function (v) { disc(q, cb[0] + v[1], cb[1] + v[2], 3, 2, OUT); disc(q, cb[0] + v[1], cb[1] + v[2], 2, 1, v[0]); R(q, cb[0] + v[1] - 1, cb[1] + v[2] - 1, 1, 1, mix(v[0], '#ffffff', 0.5)); });
    R(q, cb[0] + 7, cb[1] - 4, 8, 1, '#dfe6f0'); R(q, cb[0] + 7, cb[1] - 3, 8, 1, '#8a96a8'); R(q, cb[0] + 15, cb[1] - 4, 4, 2, '#5e3a26');
    // a mixing bowl, a jug and a basket of eggs
    var bw = P(6.5, 3.4, TH); disc(q, bw[0], bw[1] - 2, 7, 4, OUT); disc(q, bw[0], bw[1] - 2, 6, 3, '#e6dcc4'); disc(q, bw[0], bw[1] - 4, 5, 2, '#fbf6ea'); disc(q, bw[0], bw[1] - 4, 4, 1, '#e8d49a'); R(q, bw[0] - 5, bw[1] - 1, 10, 2, '#c8b890');
    var jg = P(3.75, 3.35, TH); R(q, jg[0] - 3, jg[1] - 12, 7, 12, OUT); R(q, jg[0] - 2, jg[1] - 11, 5, 11, '#6a8aa8'); R(q, jg[0] - 2, jg[1] - 11, 1, 11, '#9ab8d0'); R(q, jg[0] - 3, jg[1] - 13, 7, 2, '#4a6a88'); R(q, jg[0] + 3, jg[1] - 10, 2, 5, OUT); R(q, jg[0] + 4, jg[1] - 9, 1, 3, '#6a8aa8');
    var eb = P(4.7, 3.3, TH); disc(q, eb[0], eb[1] - 2, 6, 3, OUT); disc(q, eb[0], eb[1] - 2, 5, 2, '#a8703c'); [[-3, -4], [0, -5], [3, -4], [-1, -3]].forEach(function (e) { R(q, eb[0] + e[0] - 1, eb[1] + e[1] - 1, 3, 3, OUT); R(q, eb[0] + e[0] - 1, eb[1] + e[1] - 1, 2, 2, '#fbf3da'); });
    // the little stew pot with the glowing mushroom and a note (egg)
    var mp = P(7.0, 3.72, TH); shadowOn(q, 7.0, 3.78, 8, 2);
    disc(q, mp[0], mp[1] - 4, 7, 4, OUT); R(q, mp[0] - 7, mp[1] - 6, 15, 6, OUT); disc(q, mp[0], mp[1], 7, 3, OUT);
    R(q, mp[0] - 6, mp[1] - 6, 13, 6, IRON[1]); disc(q, mp[0], mp[1], 6, 2, IRON[2]); R(q, mp[0] - 6, mp[1] - 6, 2, 6, '#7a7a8e'); R(q, mp[0] + 4, mp[1] - 6, 2, 6, IRON[2]); disc(q, mp[0], mp[1] - 6, 6, 3, IRON[2]); disc(q, mp[0], mp[1] - 6, 4, 2, '#3a5a48');
    R(q, mp[0] - 9, mp[1] - 5, 3, 1, IRON[1]); R(q, mp[0] + 7, mp[1] - 5, 3, 1, IRON[1]);
    R(q, mp[0] - 2, mp[1] - 14, 5, 7, OUT); R(q, mp[0] - 1, mp[1] - 13, 3, 6, '#cfe0b8'); R(q, mp[0] - 1, mp[1] - 13, 1, 6, '#f3f8e8');                   // stalk
    disc(q, mp[0], mp[1] - 15, 6, 3, OUT); disc(q, mp[0], mp[1] - 15, 5, 2, '#58e8c0'); disc(q, mp[0] - 1, mp[1] - 16, 3, 1, '#c8fff0'); R(q, mp[0] - 3, mp[1] - 15, 1, 1, '#8a3ad0'); R(q, mp[0] + 2, mp[1] - 16, 1, 1, '#8a3ad0'); R(q, mp[0] + 1, mp[1] - 14, 2, 1, '#8a3ad0');
    halo(gg, mp[0], mp[1] - 14, 18, '#58e8c0', 0.5); halo(mg, mp[0], mp[1] - 14, 10, '#58e8c0', 0.5);
    R(q, mp[0] + 8, mp[1] - 10, 8, 9, OUT); R(q, mp[0] + 9, mp[1] - 9, 6, 7, '#fbf3da'); R(q, mp[0] + 10, mp[1] - 8, 4, 1, '#a89a84'); R(q, mp[0] + 10, mp[1] - 6, 4, 1, '#a89a84'); R(q, mp[0] + 10, mp[1] - 4, 3, 1, '#c8403a');   // the note
    art.statics.unshift({ x: mp[0] - 10, y: mp[1] - 22, w: 28, h: 26, egg: 'mushroom-stew', text: 'A little pot, a glowing mushroom, and a note: "Do not eat the glowing mushroom. (You will.)"' });
    art.eggs['mushroom-stew'] = { sx: mp[0] + 5, sy: mp[1] - 20 };
    pieces.table = tb.c; art.pieces = pieces;
    // the prep table's hit zone (the helpers and bowls are part of it)
    var tt0 = P(tx0, ty1, 0), tt1 = P(tx1, ty0, 0), tt2 = P(tx0, ty0, TH + 14); add({ x: tt0[0] - 2, y: tt2[1], w: tt1[0] - tt0[0] + 4, h: tt0[1] - tt2[1], texts: ['The prep table, scarred by a thousand onions. The knife marks spell something rude. Hettie says it is a recipe.', 'Hettie\'s rule: nothing leaves this table that she would not eat herself. She has eaten a lot of things.'] });
    // ---- platters waiting for supper (three, shown by the clock) and the hanging pot rack above the table
    var plat = [];
    [['roast', 4.45, 3.3], ['pie', 5.9, 3.7], ['fruit', 6.7, 3.25]].forEach(function (d, j) {
      var pc = cvs(20, 14), pq = pc.g; R(pq, 1, 10, 18, 3, OUT); R(pq, 2, 10, 16, 2, '#a8a8b8'); R(pq, 3, 9, 14, 1, '#e8e8f0');
      if (d[0] === 'roast') { R(pq, 5, 3, 10, 7, OUT); R(pq, 6, 4, 8, 6, '#a8582a'); R(pq, 7, 4, 6, 2, '#c87a3a'); R(pq, 13, 2, 3, 3, '#f6ecd8'); R(pq, 5, 8, 3, 2, '#5aa852'); R(pq, 13, 8, 3, 2, '#e8a040'); }
      else if (d[0] === 'pie') { R(pq, 4, 4, 12, 6, OUT); R(pq, 5, 5, 10, 5, '#d89a50'); R(pq, 5, 4, 10, 2, '#e8b870'); for (var pk = 6; pk < 15; pk += 2) R(pq, pk, 5, 1, 1, '#a86a30'); R(pq, 9, 2, 2, 3, '#f3ead6'); }
      else { [['#c83a3a', 5], ['#f2c44e', 8], ['#7a3aa8', 11], ['#5aa852', 13]].forEach(function (f) { R(pq, f[1], 6, 3, 3, OUT); R(pq, f[1], 6, 2, 2, f[0]); R(pq, f[1], 6, 1, 1, mix(f[0], '#ffffff', 0.5)); }); R(pq, 7, 4, 3, 3, '#e8607a'); }
      plat.push({ c: pc.c, ix: d[1], iy: d[2] });
    });
    art.plat = plat;
    var wp = cvs(34, 30), wq = wp.g;      // copper pots on a wall rail above the dresser (left wall)
    R(wq, 0, 2, 34, 2, WOODD); R(wq, 0, 2, 34, 1, WOODH);
    [[5, 0], [14, 1], [23, 2], [30, 3]].forEach(function (c, j) {
      R(wq, c[0], 3, 1, 3 + (j % 2), IRON[1]);
      if (c[1] === 0) copperPot(wq, c[0], 20, 4, 9, false); else if (c[1] === 1) saucepan(wq, c[0] - 2, 17, 3, 6); else if (c[1] === 2) kettle(wq, c[0], 22, 4); else fryPan(wq, c[0], 24, 3);
    });
    var wpb = wallBlit(g, 'L', 0.3, 0.05, 70, wp.c);
    add({ x: wpb.x, y: wpb.y, w: wpb.w, h: wpb.h, texts: ['Copper pots, polished daily. Hettie can see her own scowl in them, and she approves.', 'Clang! You tap a pot. A voice from somewhere shouts: "I HEARD THAT!"'] });
    art.fireAt = fireAt; art.cauldronAt = P(2.8, fd + 0.03, 14); art.boxes = { table: [tx0, ty0, tx1, ty1] };
    // ---- cauldron: three frames of bubbling stew (a rim, dark iron, a green-brown surface that boils)
    var CZ = cvs(36 * 3, 26), cz = CZ.g;
    for (k = 0; k < 3; k++) {
      var ox = k * 36 + 18;
      R(cz, ox - 1, 0, 2, 4, IRON[2]); R(cz, ox - 6, 3, 12, 2, IRON[2]);                       // bail hook
      disc(cz, ox, 14, 14, 11, OUT); disc(cz, ox, 14, 13, 10, '#55506c'); disc(cz, ox - 3, 12, 8, 6, '#6e6a88'); R(cz, ox - 11, 9, 2, 8, '#9a96b4'); R(cz, ox + 9, 12, 2, 5, '#3a3648');
      R(cz, ox - 15, 9, 31, 3, OUT); R(cz, ox - 14, 10, 29, 2, '#7a768e'); R(cz, ox - 14, 10, 29, 1, '#b4b0c8');
      disc(cz, ox, 10, 13, 3, '#2a2638'); disc(cz, ox, 10, 12, 2, k === 0 ? '#7a8a3a' : k === 1 ? '#8a9a42' : '#6e7e34'); disc(cz, ox - 2, 10, 6, 1, '#a8b85a');
      [[-8, 0], [-3, 1], [3, 0], [8, 1]].forEach(function (b, j) { var by2 = 8 + ((j + k) % 3 === 0 ? -1 : 0); if ((j + k) % 3 !== 1) { R(cz, ox + b[0], by2, 3, 2, '#c0d870'); R(cz, ox + b[0], by2, 1, 1, '#f0f8c0'); } });
      R(cz, ox - 15, 12, 2, 2, IRON[1]); R(cz, ox + 14, 12, 2, 2, IRON[1]); R(cz, ox - 2, 24, 5, 2, OUT);
    }
    art.cauldron = CZ.c;
    // the cauldron-pot click zone and the hearth zone
    var cz0 = art.cauldronAt;
    add({ x: cz0[0] - 15, y: cz0[1] - 22, w: 31, h: 24, id: 'cauldron', fn: function (sc) { sc.stirT = 1500; for (var j = 0; j < 7; j++) sc.puff(cz0[0] - 7 + j * 2, cz0[1] - 12, 'gwi-bubble', -22 - Math.random() * 10, 700 + Math.random() * 400, 5240); sc.puff(cz0[0], cz0[1] - 14, 'gwi-steam', -20, 1600, 5240); }, texts: ['The great pot. It bubbles. It has opinions. Hettie calls it "the Duchess".', 'Stew of the Day: whatever Pim has not hidden. Smells wonderful. Tastes better.', 'Something in the pot burbles a note that is almost a lullaby. Then burps.'] });
    add({ x: P(f0, fd, 0)[0], y: fireAt[1] - 62, w: P(f1, fd, 0)[0] - P(f0, fd, 0)[0], h: 66, fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 10, 'gwi-ember', 12, null, 40); }, texts: ['The great hearth. You could roast an ox in it. People have tried. Hettie has the receipts.', 'Snap! Embers climb the chimney like very small, very hot butterflies.'] });
    // copper pots on a rail above the pantry (hit zone) and the hung hams
    add({ x: P(4.85, 0, 0)[0], y: P(4.85, 0, 100)[1], w: P(7.6, 0, 0)[0] - P(4.85, 0, 0)[0], h: 34, texts: ['Hams, sausages and garlic braids, hung to cure. Vampires are not welcome. Neither are mice.', 'Hettie counts the sausages every morning. Pim has been unwise before.'] });
    // the door to the Hall: a click goes back through
    var hdA = P(7.75, 0.04, 0), hdB = P(9.4, 0.04, 0), hdT = P(9.4, 0.04, 55);
    art.statics.unshift({ id: 'hall-door', x: hdA[0] - 2, y: hdT[1] - 2, w: hdB[0] - hdA[0] + 4, h: hdA[1] - hdT[1] + 6, stop: true, fn: function (sc) { if (GW.Interior.go && GW.Interior.rooms().indexOf('royal') >= 0) GW.Interior.go('royal'); else sc.say('The swing door back to the Royal Hall.', (hdA[0] + hdB[0]) / 2, hdT[1], 'parch'); } });
    // v13: the little door to the Great Pantry (left wall, under the window): a click goes through
    var pa = P(0, 4.35, 0), pb = P(0, 3.3, 0), pt = P(0, 3.3, 31);
    art.statics.unshift({ id: 'pantry-door', x: pa[0] - 2, y: pt[1] - 2, w: pb[0] - pa[0] + 4, h: pa[1] - pt[1] + 6, stop: true, fn: function (sc) { var ok = false; try { ok = GW.Interior.go && GW.Interior.rooms().indexOf('pantry') >= 0; } catch (e) { ok = false; } if (ok) GW.Interior.go('pantry'); else sc.say('A small, ordinary door. It smells faintly of cheese, and is firmly shut.', (pa[0] + pb[0]) / 2, pt[1], 'parch'); } });
    // candles on the table end and a lantern for the glow layer
    var lampP = P(7.6, 4.35, 0); void lampP;
    L.finishKit(K);
    var FI = mk(30 * 3, 18);
    for (k = 0; k < 3; k++) for (x = 0; x < 26; x++) { var fh = 3 + Math.round(7 * Math.abs(Math.sin(x * 0.7 + k * 1.9))) + (x > 6 && x < 20 ? 6 : 0); for (y = 0; y < fh; y++) R(FI.g, k * 30 + 2 + x, 17 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 5 ? '#ffb030' : '#e8582a'); }
    art.fire = FI.c;
    ART = art;
    return art;
  }
  function lightText(t) {
    var n = L.nightOf(t != null ? t : 0.4).night;
    return n > 0.5 ? 'Black night out there. A lantern bobs along the moat path. Somebody is raiding the cheese.' : 'The kitchen garden: rows of cabbages guarded by a very smug scarecrow.';
  }

  function overlays() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NY * 16, WH), g = w.g, r = 13, u0 = 44;
      for (var k = 0; k < 26; k++) { var dx = k + 0.5 - r, topv = 36 + 46 - r + Math.sqrt(Math.max(0, r * r - dx * dx)); for (var v = 38; v < topv; v++) {
        var sky = kind === 'day' ? mix('#a8d0f0', '#fff0c8', (v - 36) / 46) : kind === 'dusk' ? mix('#f0a070', '#6a4a9a', (v - 36) / 46) : mix('#1a1a40', '#2a2a60', (v - 36) / 46);
        var lead = ((k + v) % 6 === 0) || ((k - v + 60) % 6 === 0) || k === 12; R(g, u0 + k, WH - v, 1, 1, lead ? '#3a3040' : sky);
        if (kind !== 'night' && v < 43 + Math.round(2 * Math.sin(k / 3))) R(g, u0 + k, WH - v, 1, 1, k % 4 === 1 ? '#7ab858' : '#5a9a48');          // the kitchen garden below the sill
      } }
      shearInto(Lc, w.c, true); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NX * 16, WH);       // the hall door ajar: a glimpse of purple and gold, leaves swung to the sides
    R(dw.g, HU, WH - 46, 26, 46, '#3e1a4a'); R(dw.g, HU + 2, WH - 44, 22, 42, '#6a3a7a'); R(dw.g, HU + 5, WH - 40, 16, 36, '#a8283a'); R(dw.g, HU + 9, WH - 36, 8, 32, '#f2c44e'); R(dw.g, HU + 11, WH - 30, 4, 4, '#fff0b0');
    for (var kq = 0; kq < 5; kq++) R(dw.g, HU + 3 + kq * 4, WH - 40 + (kq * 7) % 9, 2, 6, 'rgba(255,230,160,0.35)');
    R(dw.g, HU, WH - 40, 3, 36, '#8a5a34'); R(dw.g, HU + 23, WH - 40, 3, 36, '#8a5a34'); R(dw.g, HU, WH - 44, 26, 2, '#4a2c1c');
    shearInto(D, dw.c, false); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(0, 2.8, 76), P(0, 4.4, 76), P(4.2, 5.8, 0), P(2.9, 3.4, 0)], 'rgba(255,226,160,0.32)'); out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people
  var HETTIE = L.prep({ key: 'hettie', skin: 0xe4b08a, hair: 0x8a4a2a, dress: 0xa8483a, hem: 0xf6f2ea, shawl: 0xd8c8a8, apron: 0xf6f2ea, shoe: 0x3a2418, toque: true, wide: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var PIM = L.prep({ key: 'pim-alder', skin: 0xf0c8a0, hair: 0x5a3a20, dress: 0x5a7a4a, shawl: 0xb8a078, apron: 0xd8ccac, shoe: 0x4a3020, cap: 0xa86a3a, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var H = {                                                                          // the floor graph: waypoints and the spots people stop at
    door: { x: 8.7, y: 0.65, face: 'up' }, hdoor: { x: 8.6, y: 1.35, face: 'up', act: 'Carrying a platter through to the hall', wait: [400, 400] },
    B: { x: 8.3, y: 2.2 }, C: { x: 6.0, y: 2.1 }, D: { x: 3.4, y: 2.4 }, E: { x: 2.3, y: 4.2 }, F: { x: 4.6, y: 5.3 }, G: { x: 8.0, y: 5.0 }, Hh: { x: 1.9, y: 5.3 }
  };
  var BASE_EDGES = { door: ['hdoor', 'B'], hdoor: ['door', 'B'], B: ['door', 'hdoor', 'C', 'G'], C: ['B', 'D'], D: ['C', 'E'], E: ['D', 'F', 'Hh'], F: ['E', 'G', 'Hh'], G: ['F', 'B'], Hh: ['E', 'F'] };
  function spots(extra) { var o = {}, k; for (k in H) o[k] = H[k]; for (k in extra) o[k] = extra[k]; return o; }
  function edges(extra) { var o = {}, k; for (k in BASE_EDGES) o[k] = BASE_EDGES[k].slice(); for (k in extra) { o[k] = (o[k] || []).concat(extra[k]); extra[k].forEach(function (n) { o[n] = o[n] || []; if (o[n].indexOf(k) < 0) o[n].push(k); }); } return o; }
  var SHOUT = ['ORDERS! Pim, the SALT, not the sugar! ...Again!', 'Move, move, MOVE! Supper does not cook itself!', 'Who left the gravy boat on the cat?!', 'PIM! ...Oh, there you are. Platter. Now. Gently.', 'Mind the pot! The Duchess is in a mood!', 'One roast! Two pies! And someone find me a lemon!'];

  GW.Interior.addRoom({
    key: 'kitchen', geom: GEOM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Royal Kitchen', sub: 'Mistress Crumb\'s domain', subClosed: 'The fire is banked for the night',
    paint: paint, overlays: overlays,
    windowLine: function (t) { return lightText(t); },
    extraPeople: function (t, sc) {
      var asleep = !(t >= 0.3 && t < 0.4), c = sc && sc.cat;
      return [{ id: 'biscuit', name: 'Biscuit', role: 'Kitchen cat', here: true, activity: c && c.path && c.path.length ? 'Prowling for a dropped sausage' : asleep ? 'Asleep by the hearth' : 'Guarding the cheese (badly)' }];
    },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-kitchen-', cr = L.crisp;
      cr(sc, T0 + 'table', art.pieces ? art.pieces.table : null);
      sc.frames(cr(sc, T0 + 'fire', art.fire), 3, 30, 18); sc.frames(cr(sc, T0 + 'cauldron', art.cauldron), 3, 36, 26);
      sc.fireAt = art.fireAt;
      sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
      sc.fire2 = A(sc.add.image(art.fireAt[0] - 14, art.fireAt[1] + 1, T0 + 'fire', 'f1').setOrigin(0.5, 1).setDepth(3.05));
      sc.pot = A(sc.add.image(art.cauldronAt[0], art.cauldronAt[1], T0 + 'cauldron', 'f0').setOrigin(0.5, 1).setDepth(3.2)); sc.stirT = 0; sc.steamT = 800;
      sc.table = A(sc.add.image(0, 0, T0 + 'table').setOrigin(0, 0).setDepth(100 + (7.3 + 4.1) * 10));
      sc.boxes = [{ x0: 3.3, y0: 3.0, x1: 7.3, y1: 4.1, img: sc.table }];
      sc.plat = art.plat.map(function (d, j) { var p = P(d.ix, d.iy, TH); return A(sc.add.image(p[0], p[1] + 1, cr(sc, T0 + 'plat' + j, d.c) && T0 + 'plat' + j).setOrigin(0.5, 1).setDepth(sc.table.depth + 0.3 + j * 0.01).setVisible(false)); });
      sc.tripsDone = 0;
      cr(sc, T0 + 'carry', art.carry || art.plat[0].c); sc.carry = A(sc.add.image(0, 0, T0 + 'carry').setOrigin(0.5, 1).setDepth(300).setVisible(false));
    },
    tick: function (sc, dt, t, time) {
      sc.curT = t;
      var nk = L.nightOf(t).k;
      sc.fire.setFrame('f' + (Math.floor(time / 110) % 3)); sc.fire2.setFrame('f' + (Math.floor(time / 130 + 1) % 3));
      sc.stirT = Math.max(0, sc.stirT - dt);
      sc.pot.setFrame('f' + (Math.floor(time / (sc.stirT > 0 ? 90 : 220)) % 3));
      sc.steamT -= dt; if (sc.steamT <= 0) { sc.steamT = 900 + Math.random() * 900; sc.puff(sc.art.cauldronAt[0] + (Math.random() * 12 - 6), sc.art.cauldronAt[1] - 18, 'gwi-steam', -16, 2200, 5240); if (Math.random() < 0.5) sc.puff(sc.art.cauldronAt[0] + (Math.random() * 14 - 7), sc.art.cauldronAt[1] - 12, 'gwi-bubble', -14, 600, 5240); }
      // the cat dreams by the hearth
      if (sc.cat && sc.cs && sc.cs.visible && !sc.cat.path.length) { sc.zzT = (sc.zzT || 2000) - dt; if (sc.zzT <= 0) { sc.zzT = 3800 + Math.random() * 1600; var cp = P(sc.cat.x, sc.cat.y); sc.puff(cp[0] + 6, cp[1] - 12, 'gwi-zzz', -10, 2400, 5245); } }
      // platters: stacked on the table as supper nears, carried out to the hall one by one
      var avail = supper(t) ? 3 - sc.tripsDone : (t >= 0.58 && t < 0.66 ? Math.min(3, Math.floor((t - 0.58) / 0.027) + 1) : 0);
      if (!supper(t)) sc.tripsDone = 0;
      sc.plat.forEach(function (im, j) { im.setVisible(j < Math.max(0, avail)); });
      var pm = null; sc.people.forEach(function (v) { if (v.pd.name === 'Pim Alder') pm = v; });
      if (pm) {
        var last = pm.path.length ? pm.path[pm.path.length - 1] : null, carrying = !pm.away && !pm.leaving && last === 'hdoor' && pm.alpha > 0.5;
        if (carrying && !pm.wasCarry && supper(t)) sc.tripsDone = Math.min(3, sc.tripsDone + 1);
        pm.wasCarry = carrying;
        if (pm.at === 'hdoor' && !pm.path.length && !pm.leaving && !pm.away && !pm.trip) { pm.trip = 4200; sc.doorT = 1500; }       // through the door with the platter...
        if (pm.trip > 0) { pm.trip -= dt; pm.alpha = 0; pm.wait = Math.max(pm.wait, 400); if (pm.trip <= 0) { pm.alpha = 1; sc.doorT = 1200; pm.trip = 0; } }                // ...and back with an empty tray
        sc.carry.setVisible(!!carrying || (pm.at === 'hdoor' && pm.trip > 0 && false));
        if (carrying) { var pp = P(pm.x, pm.y); sc.carry.setPosition(Math.round(pp[0]) + (pm.dir === 'left' ? -7 : 7), Math.round(pp[1]) - 12).setDepth(pm.sp.depth + 0.1); }
      }
      void nk;
    },
    cat: { spots: { rug: { x: 1.95, y: 1.85 }, pantry: { x: 6.6, y: 1.5 }, sacks: { x: 8.1, y: 2.8 }, barrels: { x: 1.4, y: 5.0 } }, hub: 'rug', bed: 'rug', start: 'rug', awake: function (t) { return t >= 0.3 && t < 0.4; },
      lines: ['*purrs like a tiny cauldron*', 'Mrrp. (Not the cheese. Never the cheese.)', '*one ear twitches, nothing else*', 'Zzzmrp...', '*ignores you with the warmth of a hearth*'] },
    people: [
      {
        name: 'Mistress Hettie Crumb', role: 'Royal Cook', look: HETTIE, leaveAct: 'Banking the fire and hanging up her ladle', awayAct: 'Asleep above the bakehouse',
        present: function (t) { return t >= 0.18 && t < 0.88; },
        start: function (t) { return supper(t) ? 'prep' : 'stir'; },
        spots: spots({
          stir: { x: 3.15, y: 1.5, face: 'up', anim: 'brew', act: 'Stirring the great pot', wait: [7000, 10000] },
          taste: { x: 3.95, y: 1.55, face: 'up', anim: 'brew', act: 'Tasting the stew', wait: [4000, 6000] },
          prep: { x: 5.3, y: 4.75, face: 'up', anim: 'weave', act: 'Chopping at the prep table', wait: [6000, 9000] },
          pantry: { x: 6.2, y: 1.2, face: 'up', anim: 'reach', act: 'Fetching jars from the pantry', wait: [3200, 3200] },
          herbs: { x: 0.85, y: 1.25, face: 'up', anim: 'reach', act: 'Taking down the herbs', wait: [3200, 3200] },
          shout: { x: 3.9, y: 5.55, face: 'down', act: 'Shouting orders at everyone', wait: [4000, 6000] }
        }),
        edges: edges({ stir: ['D'], taste: ['D', 'C'], prep: ['F'], pantry: ['C'], herbs: ['D'], shout: ['F'] }),
        next: function (at, t) {
          var pool = supper(t) ? ['prep', 'shout', 'prep', 'taste', 'shout'] : ['stir', 'taste', 'prep', 'pantry', 'herbs', 'shout', 'prep'];
          pool = pool.filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0];
        },
        lines: {
          stir: ['Stir, stir, stir. The Duchess demands it.', 'Slow and steady. Never rush a stew. Rush Pim instead.'],
          taste: ['Hmm. Needs salt. ...Needs more salt. ...Perfect. Needs salt.', 'Mmm! The Queen will weep. With joy. Or pepper.'],
          weave: ['Chop, chop, chop! Onions fear me!', 'Do NOT cry, you vegetable. Cry on your own time.'],
          reach: ['Third shelf, second crock... got it!', 'Mice! Out of my cheese!'],
          shout: SHOUT,
          click: ['Hettie Crumb, Royal Cook, Terror of Turnips. Hands OFF the roast!', 'Are you hungry? Then WORK. Fetch me an onion!', 'That cake in the hall is NOT mine. I would never. Not that cake.', 'Lovely day for stew. It is always a lovely day for stew.'],
          arrive: ['Up! Up! The porridge will not stir itself!'], leave: ['Fire banked, pots scrubbed. Goodnight, you lot.']
        }
      },
      {
        name: 'Pim Alder', role: 'Scullery Boy', look: PIM, leaveAct: 'Mopping up and yawning', awayAct: 'Asleep in the flour sacks',
        present: function (t) { return t >= 0.2 && t < 0.9; },
        start: function (t) { return supper(t) ? 'load' : 'scrub'; },
        spots: spots({
          load: { x: 6.4, y: 2.6, face: 'down', act: 'Loading the platters for the hall', wait: [2200, 3000] },
          scrub: { x: 7.7, y: 4.75, face: 'right', anim: 'brew', act: 'Scrubbing pots in the tub', wait: [6000, 9000] },
          fetch: { x: 1.9, y: 5.55, face: 'left', anim: 'reach', act: 'Fetching from the barrels', wait: [3200, 3200] },
          pantryP: { x: 5.5, y: 1.2, face: 'up', anim: 'reach', act: 'Running errands to the pantry', wait: [3200, 3200] },
          sweep: { x: 3.0, y: 3.4, face: 'down', anim: 'weave', act: 'Sweeping flour off the flags', wait: [5000, 7000] }
        }),
        edges: edges({ load: ['C'], scrub: ['G'], fetch: ['Hh'], pantryP: ['C'], sweep: ['D', 'E'] }),
        next: function (at, t) {
          if (supper(t)) return at === 'load' ? 'hdoor' : 'load';
          var o = ['scrub', 'fetch', 'pantryP', 'sweep', 'scrub'].filter(function (s) { return s !== at; }); return o[(Math.random() * o.length) | 0];
        },
        lines: {
          load: ['One roast, two pies, one very large fruit. Careful, careful...', 'Platter for the Queen! Platter for the King! Platter for me! ...No, not for me.'],
          hdoor: ['Hot! Hot! Coming through!'],
          brew: ['Scrub, scrub. Why is the pot always the dirtiest one?'],
          reach: ['Not the glowing one, not the glowing one...', 'Mistress Crumb says fetch. Mistress Crumb always says fetch.'],
          weave: ['Sweep, sweep. The flour comes back. It always comes back.'],
          click: ['Pim Alder, scullery. I scrub, I fetch, I run. Mostly I run.', 'Please do not ask what is in the pie. I was told not to look.', 'Mistress Crumb is terrifying. Also wonderful. Mostly terrifying.', 'I have been here a year. I think I am nearly in charge of the mop.'],
          arrive: ['Morning! I am up! I am definitely up!'], leave: ['Home at last. Mind the pot, it bites.']
        }
      }
    ]
  });
  GW.Interior.EGGS.push(
    { id: 'mushroom-stew', room: 'kitchen', label: 'A little iron pot on the kitchen prep table, a glowing mushroom in it and a note tucked beside: "Do not eat the glowing mushroom. (You will.)"' }
  );
})();
