/* Griffinwood Village - js/interior-royal.js (v8, v9: King Tobiah, courtiers at supper, night guard swap, kitchen door)
 * The Royal Hall of Griffinwood, behind the main gabled castle gate at (20,0). Registers with GW.Interior.addRoom();
 * load after js/interior.js. Court of Queen Maelis, with Steward Barnaby Crane, the jester Pip Motley, two royal guards,
 * and Ser Bram on guard while GW.Activities.inRoyal() lists 'knight' (fallback t 0.50-0.58). Supper feast t 0.72-0.80.
 * Eggs: 'another-castle-note' (note on the throne-side chair), 'suspicious-cake' (cake on the feast table).
 * All art, crests, tapestries and characters are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 13, ny: 7, wh: 112 }, PLUM = '#5a2a6a', PLUMD = '#3e1a4a', PLUMH = '#7a4a8a', RED = '#a8283a', REDD = '#781a2a';
  function feast(t) { return t >= 0.72 && t < 0.80; }

  // ------------------------------------------------------------------ small helpers
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function shadowOn(g, cx, cy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function wallBlit(g, wall, a0, out, z0, cv) {
    var w = cv.width, h = cv.height, p0 = wall === 'R' ? P(a0, out, z0) : P(out, a0, z0), k;
    for (k = 0; k < w; k++) {
      if (wall === 'R') g.drawImage(cv, k, 0, 1, h, p0[0] + k, p0[1] + Math.floor(k / 2) - h, 1, h);
      else g.drawImage(cv, k, 0, 1, h, p0[0] - (w - 1) + k, p0[1] + Math.floor((w - 1 - k) / 2) - h, 1, h);
    }
    return { x: wall === 'R' ? p0[0] : p0[0] - (w - 1), y: Math.min(p0[1], p0[1] + Math.floor((w - 1) / 2)) - h, w: w, h: h + Math.floor(w / 2) };
  }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return { c: c, g: c.getContext('2d') }; }
  // original royal crest: a gold griffin rampant on a plum shield
  function crest(g, x, y) {
    R(g, x, y, 14, 12, GOLDD); R(g, x + 1, y + 1, 12, 11, PLUM); R(g, x + 2, y + 12, 10, 2, PLUM); R(g, x + 4, y + 14, 6, 1, PLUM); R(g, x + 1, y + 12, 1, 1, GOLDD); R(g, x + 12, y + 12, 1, 1, GOLDD); R(g, x + 3, y + 14, 1, 1, GOLDD); R(g, x + 10, y + 14, 1, 1, GOLDD); R(g, x + 5, y + 15, 4, 1, GOLDD);
    [[7, 3, 2, 2], [6, 5, 3, 3], [5, 8, 4, 2], [5, 10, 1, 3], [8, 10, 1, 3], [9, 2, 2, 1], [10, 3, 1, 1], [3, 4, 3, 1], [2, 3, 2, 1], [4, 5, 2, 2], [9, 7, 2, 1], [10, 8, 1, 2]].forEach(function (r) { R(g, x + r[0], y + r[1], r[2], r[3], GOLD); });
    R(g, x + 8, y + 3, 1, 1, PLUMD); R(g, x + 9, y + 4, 2, 1, '#e8a040');
  }
  function tapestry(kind) {
    var T = cvs(34, 40), g = T.g, i;
    R(g, 0, 0, 34, 40, GOLDD); R(g, 1, 1, 32, 37, kind === 1 ? '#2f4a7a' : kind === 2 ? '#3a5a6a' : '#6a3a2a');
    for (i = 0; i < 34; i += 3) R(g, i, 38, 2, 2, GOLD);
    if (kind === 0) {           // the founding: a lantern tower by the water, two founders, a boat
      R(g, 1, 28, 32, 10, '#4f7aa8'); R(g, 1, 26, 32, 3, '#5a8a48'); R(g, 6, 10, 6, 17, '#d8cfbe'); R(g, 5, 8, 8, 3, '#8a3a3a'); R(g, 8, 4, 2, 4, GOLD); R(g, 7, 12, 4, 3, '#ffd060');
      R(g, 17, 18, 3, 8, '#c8402a'); R(g, 17, 15, 3, 3, '#f0c8a8'); R(g, 23, 19, 3, 7, '#3f7a3a'); R(g, 23, 16, 3, 3, '#e0b088'); R(g, 20, 20, 3, 1, '#f0c8a8');
      R(g, 22, 31, 9, 2, '#8a5a3a'); R(g, 26, 25, 1, 6, '#5e3a26'); R(g, 27, 25, 3, 5, '#f6ecd8'); R(g, 3, 2, 3, 3, '#fff6cf');
    } else if (kind === 1) {    // a griffin over the lake by moonlight
      R(g, 1, 26, 32, 12, '#3f6ca0'); for (i = 2; i < 32; i += 4) R(g, i, 30 + (i % 3), 2, 1, '#8fc0e6'); R(g, 24, 4, 5, 5, '#fff2c0');
      [[8, 12, 10, 4], [6, 10, 4, 2], [4, 8, 3, 2], [16, 9, 4, 3], [19, 7, 3, 3], [21, 6, 2, 1], [10, 16, 2, 3], [15, 16, 2, 3], [12, 6, 6, 3], [14, 3, 4, 3], [17, 4, 2, 1]].forEach(function (r) { R(g, r[0], r[1], r[2], r[3], GOLD); });
      R(g, 22, 7, 2, 1, '#e8a040'); R(g, 21, 7, 1, 1, PLUMD);
      for (i = 0; i < 9; i++) R(g, 3 + i * 3, 2 + (i * 7) % 6, 1, 1, '#fff6d8');
    } else {                    // the boat fair: boats with bunting and a crowd on the quay
      R(g, 1, 22, 32, 16, '#4f86a8'); R(g, 1, 18, 32, 5, '#d8cfbe');
      [[3, 27, '#c8402a'], [13, 31, '#f2c44e'], [22, 26, '#3f7a3a']].forEach(function (b) { R(g, b[0], b[1], 9, 3, '#8a5a3a'); R(g, b[0] + 4, b[1] - 8, 1, 8, '#5e3a26'); R(g, b[0] + 5, b[1] - 8, 3, 6, b[2]); });
      for (i = 1; i < 33; i += 2) R(g, i, 6 + Math.round(Math.sin(i / 5) * 2), 2, 2, ['#c8402a', '#f2c44e', '#4f86e0', '#9be06a'][i % 4]);
      for (i = 3; i < 32; i += 3) { R(g, i, 14, 2, 4, ['#c8402a', '#3f7a3a', '#6a4aa8', '#e8a040'][i % 4]); R(g, i, 12, 2, 2, '#f0c8a8'); }
    }
    return T.c;
  }
  function armourCanvas(wave) {     // a suit of armour on a stand, 18x38 (two frames for the waver)
    var A = cvs(18, 38), g = A.g, S = '#b4bfd0', SD = '#7f8ba3', SH = '#e6eef6';
    R(g, 3, 35, 12, 3, WOODD); R(g, 4, 34, 10, 1, WOOD);
    R(g, 6, 26, 2, 8, S); R(g, 10, 26, 2, 8, S); R(g, 5, 32, 3, 2, SD); R(g, 10, 32, 3, 2, SD);
    R(g, 5, 14, 8, 12, S); R(g, 5, 14, 2, 12, SH); R(g, 11, 14, 2, 12, SD); R(g, 5, 22, 8, 1, SD); R(g, 8, 16, 2, 5, PLUM);
    R(g, 3, 13, 3, 3, S); R(g, 12, 13, 3, 3, S);
    R(g, 3, 16, 2, 8, S); R(g, 3, 24, 2, 2, SD);
    if (wave) { R(g, 14, 6, 2, 8, S); R(g, 14, 4, 3, 2, SD); R(g, 16, 3, 1, 2, SD); } else { R(g, 13, 16, 2, 8, S); R(g, 13, 24, 2, 2, SD); }
    R(g, 6, 6, 6, 8, S); R(g, 6, 6, 2, 8, SH); R(g, 7, 9, 4, 1, '#2b2840'); R(g, 6, 12, 6, 1, SD); R(g, 8, 2, 2, 4, '#c83a5a'); R(g, 9, 1, 2, 2, '#e8607a');
    var o = A.c, out = cvs(18, 38); out.g.fillStyle = OUT;
    for (var y = 0; y < 38; y++) for (var x = 0; x < 18; x++) { var d = g.getImageData(x, y, 1, 1).data[3]; if (!d && ((x > 0 && g.getImageData(x - 1, y, 1, 1).data[3]) || (x < 17 && g.getImageData(x + 1, y, 1, 1).data[3]) || (y < 37 && g.getImageData(x, y + 1, 1, 1).data[3]))) out.g.fillRect(x, y, 1, 1); }
    out.g.drawImage(o, 0, 0); return out.c;
  }

  var KFONT = { K: ['101', '101', '110', '101', '101'], I: ['111', '010', '010', '010', '111'], T: ['111', '010', '010', '010', '010'], C: ['011', '100', '100', '100', '011'], H: ['101', '101', '111', '101', '101'], E: ['111', '100', '110', '100', '111'], N: ['101', '111', '111', '101', '101'] };
  var KU = 7;                         // kitchen door: left wall, wall-space u 7..33 (iy 0.44..2.06), tucked under the gallery near the throne corner
  // ------------------------------------------------------------------ the room
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY;
    var K = L.roomKit({
      seed: 777, noWindow: true, door: { none: true },
      floorFn: function (ix, iy, x, y) {
        if (ix > 1.4 && ix < 2.35 && iy > 1.8) return (ix < 1.47 || ix > 2.28) ? GOLD : (((x + y) & 7) === 0 ? '#b8303f' : RED);   // red-and-gold runner to the throne
        if (iy > 5.05 && iy < 5.95 && ix > 0.2 && ix < 1.4) return (iy < 5.12 || iy > 5.88) ? GOLD : RED;
        var cIx = Math.floor(ix / 0.8), cIy = Math.floor(iy / 0.8), fu = ix / 0.8 - cIx, fv = iy / 0.8 - cIy, dark = (cIx + cIy) & 1;
        var base = dark ? '#8a7a6a' : '#e0d4bc';
        if (fu < 0.05 || fv < 0.05) return dark ? '#6a5a4a' : '#b8aa94';
        if (((x * 11 + y * 5) % 19) === 0) base = mix(base, '#ffffff', 0.25);
        return base;
      },
      wallPaint: function (F, D, len, lit, r2) {
        var st = lit ? ['#f2dfb8', '#e6cfa0', '#d4b888', '#c4a474', '#9a7a58'] : ['#dcc4a0', '#cdb48c', '#b89c78', '#a88c68', '#7a5c48'], v, u;
        F(0, 0, len, WH, st[1]);
        for (v = 26; v < WH - 16; v += 8) { var off = (v / 8) % 2 ? 7 : 0; for (u = -off; u < len; u += 15) { F(Math.max(0, u + 1), v + 1, 13, 6, [st[0], st[1], st[2], st[1]][(r2() * 4) | 0]); } F(0, v, len, 1, st[4]); }
        F(0, 0, len, 24, D(PLUMD)); for (u = 2; u < len - 4; u += 14) { F(u, 3, 12, 17, D(PLUM)); F(u, 19, 12, 1, D(PLUMH)); F(u + 5, 8, 2, 6, D(GOLDD)); F(u + 4, 10, 4, 2, D(GOLDD)); }
        F(0, 22, len, 3, GOLD); F(0, 24, len, 1, GOLDH);
        F(0, WH - 16, len, 16, D('#3a2218')); for (u = 0; u < len; u += 12) { F(u, WH - 16, 3, 16, D('#5e3a26')); F(u + 3, WH - 15, 1, 14, D('#2a1810')); }
        F(0, WH - 17, len, 2, GOLDD);
      },
      decor: function (WR, WL, arch) {
        // two tall windows on the right wall (glass in the overlays)
        [118, 186].forEach(function (u0) { arch(WR.F, u0 - 2, 20, 30, 56, '#9a7a58'); });
        // entrance double doors on the left wall (u 78..104)
        arch(WL.F, 76, 30, 0, 64, WL.D('#8e7464')); arch(WL.F, 78, 26, 0, 60, WL.D('#7a4a2e'));
        for (var k = 80; k < 102; k += 3) WL.F(k, 0, 1, 52, WL.D('#5a3420')); WL.F(90, 0, 2, 58, WL.D('#3a2218'));
        WL.F(78, 14, 26, 2, GOLDD); WL.F(78, 40, 26, 2, GOLDD); WL.F(86, 28, 2, 3, GOLD); WL.F(94, 28, 2, 3, GOLD);
        // the new kitchen door: a stone frame, a swing door in two leaves, a brass plate, and a lintel board
        WL.F(KU - 3, 0, 32, 56, WL.D('#8e7464')); WL.F(KU - 3, 0, 3, 56, WL.D('#a8987c')); WL.F(KU + 26, 0, 3, 56, WL.D('#6e5a48'));
        WL.F(KU, 0, 26, 46, WL.D('#2a1a14')); WL.F(KU + 1, 32, 24, 13, WL.D('#7a4a2a')); WL.F(KU + 3, 35, 5, 3, WL.D('#c8803a')); WL.F(KU + 15, 39, 6, 3, WL.D('#c8803a'));
        [KU, KU + 14].forEach(function (lu) { WL.F(lu, 3, 12, 29, WL.D('#8a5a34')); WL.F(lu, 3, 12, 1, WL.D('#4a2c1c')); for (var pq = 3; pq < 12; pq += 4) WL.F(lu + pq, 4, 1, 27, WL.D('#5e3a26')); WL.F(lu + 1, 4, 1, 27, WL.D('#b88250')); WL.F(lu, 30, 12, 2, WL.D(IRON[1])); });
        WL.F(KU + 9, 13, 8, 9, GOLDD); WL.F(KU + 10, 14, 6, 7, GOLD); WL.F(KU + 10, 20, 6, 1, GOLDH);
        WL.F(KU + 11, 15, 4, 2, WL.D('#3a2218')); WL.F(KU + 12, 17, 2, 2, WL.D('#3a2218')); WL.F(KU + 10, 16, 1, 1, WL.D('#3a2218')); WL.F(KU + 15, 16, 1, 1, WL.D('#3a2218')); WL.F(KU + 12, 19, 2, 1, WL.D('#3a2218'));
        WL.F(KU + 3, 18, 2, 2, GOLD); WL.F(KU + 21, 18, 2, 2, GOLD);
        WL.F(KU - 3, 46, 32, 9, WL.D(WOODD)); WL.F(KU - 3, 54, 32, 1, GOLDD); WL.F(KU - 3, 46, 32, 1, GOLDD);
        'KITCHEN'.split('').forEach(function (ch, n) { KFONT[ch].forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') WL.F(KU + 25 - (n * 4 + xx), 52 - yy, 1, 1, GOLDH); }); });
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, W = K.W, i, k, x, y;
    var add = function (s) { art.statics.push(s); return s; };
    // throne dais under a canopy (right wall, ix 1.0..4.6)
    box(g, 1.0, 0.1, 5.0, 1.8, 0, 6, '#8a2a3a', '#6a4a3a', '#4a2c20'); poly(g, [P(1.0, 1.62, 6), P(5.0, 1.62, 6), P(5.0, 1.8, 6), P(1.0, 1.8, 6)], GOLD);
    for (k = 0; k < 3; k++) box(g, 1.45, 1.8 + k * 0.17, 2.3, 1.97 + k * 0.17, 0, 4 - k * 1.5, '#a8283a', '#8a2a3a', '#5a1a2a');
    poly(g, [P(1.3, 0.03, 100), P(4.9, 0.03, 100), P(4.9, 0.03, 36), P(1.3, 0.03, 36)], PLUM);          // canopy cloth on the wall
    for (k = 0; k < 10; k++) { var cf = P(1.3 + k * 0.4, 0.03, 100); line(g, cf[0], cf[1], cf[0], cf[1] + 60 - k * 0, k % 2 ? PLUMD : PLUMH); }
    poly(g, [P(1.1, 0.03, 104), P(5.0, 0.03, 104), P(5.0, 0.9, 100), P(1.1, 0.9, 100)], PLUMD); poly(g, [P(1.1, 0.9, 100), P(5.0, 0.9, 100), P(5.0, 0.9, 94), P(1.1, 0.9, 94)], PLUM);
    for (k = 0; k < 16; k++) { var fq = P(1.15 + k * 0.25, 0.9, 94); R(g, fq[0], fq[1], 1, 3, GOLD); }
    var crc = cvs(16, 18); crest(crc.g, 1, 1); wallBlit(g, 'R', 2.95, 0.04, 72, crc.c);
    // the throne (gold and plum, tall back with a griffin finial) and the empty throne-side chair
    var th = P(2.75, 0.45, 6); R(g, th[0] - 9, th[1] - 52, 18, 52, OUT); R(g, th[0] - 8, th[1] - 51, 16, 51, GOLDD); R(g, th[0] - 6, th[1] - 48, 12, 30, PLUM); R(g, th[0] - 6, th[1] - 48, 12, 1, GOLDH);
    R(g, th[0] - 10, th[1] - 22, 20, 4, GOLD); R(g, th[0] - 10, th[1] - 22, 20, 1, GOLDH); R(g, th[0] - 8, th[1] - 18, 16, 6, '#8a2a3a'); R(g, th[0] - 3, th[1] - 58, 6, 6, GOLD); R(g, th[0] - 1, th[1] - 61, 3, 3, GOLDH); R(g, th[0] + 2, th[1] - 57, 2, 1, '#e8a040');
    add({ x: th[0] - 10, y: th[1] - 60, w: 20, h: 40, texts: ['The Griffin Throne. The armrests are worn smooth by seven queens and one very determined cat.', 'A plaque on the throne: "Please do not sit. Yes, you."'] });
    // King Tobiah's throne beside the Queen's: a broader seat, crimson cushion, a short crown finial
    var kt = P(4.15, 0.45, 6); R(g, kt[0] - 9, kt[1] - 50, 18, 50, OUT); R(g, kt[0] - 8, kt[1] - 49, 16, 49, GOLDD); R(g, kt[0] - 6, kt[1] - 46, 12, 28, '#2f3f7a'); R(g, kt[0] - 6, kt[1] - 46, 12, 1, GOLDH);
    for (k = 0; k < 5; k++) R(g, kt[0] - 5 + k * 3, kt[1] - 41 + (k & 1) * 6, 2, 2, GOLD);
    R(g, kt[0] - 10, kt[1] - 22, 20, 4, GOLD); R(g, kt[0] - 10, kt[1] - 22, 20, 1, GOLDH); R(g, kt[0] - 8, kt[1] - 18, 16, 6, REDD);
    R(g, kt[0] - 6, kt[1] - 55, 12, 6, GOLD); R(g, kt[0] - 6, kt[1] - 58, 2, 3, GOLD); R(g, kt[0] - 1, kt[1] - 59, 2, 4, GOLDH); R(g, kt[0] + 4, kt[1] - 58, 2, 3, GOLD); R(g, kt[0] - 1, kt[1] - 52, 2, 2, RED);
    add({ x: kt[0] - 10, y: kt[1] - 59, w: 20, h: 40, texts: ['King Tobiah\'s throne. The cushion is much comfier than the Queen\'s. He will never, ever admit it.', 'A smaller crest is stitched on the cushion: a griffin holding a teaspoon. The King insisted.'] });
    // the princess's little chair (empty) on the Queen's other side, with the folded note and red wax seal (egg)
    var sc2 = P(1.5, 0.55, 6); R(g, sc2[0] - 5, sc2[1] - 27, 10, 27, OUT); R(g, sc2[0] - 4, sc2[1] - 26, 8, 26, '#8a5a3a'); R(g, sc2[0] - 3, sc2[1] - 24, 6, 11, '#e88aa8'); R(g, sc2[0] - 5, sc2[1] - 11, 10, 3, GOLDD);
    R(g, sc2[0] - 3, sc2[1] - 24, 7, 6, '#fbf3da'); R(g, sc2[0] - 3, sc2[1] - 24, 7, 1, '#d8ccac'); R(g, sc2[0] - 2, sc2[1] - 22, 4, 1, '#a89a84'); R(g, sc2[0], sc2[1] - 20, 2, 2, '#c8283a'); R(g, sc2[0], sc2[1] - 20, 1, 1, '#f06070'); R(g, sc2[0] + 3, sc2[1] - 25, 1, 2, GOLDH);
    art.statics.unshift({ x: sc2[0] - 6, y: sc2[1] - 28, w: 12, h: 18, egg: 'another-castle-note', text: 'A note in neat royal ink: "Sorry! The princess is visiting another castle this week."' });
    art.eggs['another-castle-note'] = { sx: sc2[0] + 6, sy: sc2[1] - 28 };
    // tapestries: founding (right wall), griffin over the lake and the boat fair (left wall, under the minstrels' gallery)
    var TP = [['R', 5.0, 0.03, 30, 0, 'The Founding: a hedge-wizard lights the first lantern tower while a baker hands out bread to the fog-bound ferry folk.'],
      ['L', 2.6, 0.03, 26, 1, 'The Griffin over the Lake: on a midsummer night the griffin circled the moat three times and then, so they say, waved.']];
    TP.forEach(function (t) { var b = wallBlit(g, t[0], t[1], t[2], t[3], tapestry(t[4])); add({ x: b.x, y: b.y, w: b.w, h: b.h, text: t[5] }); });
    // the kitchen door (left wall): a click goes through to the kitchen
    var kdA = P(0.05, 2.06, 0), kdB = P(0.05, 0.44, 0), kdT = P(0.05, 0.44, 55);
    art.statics.unshift({ id: 'kitchen-door', x: kdA[0] - 3, y: kdT[1] - 3, w: kdB[0] - kdA[0] + 6, h: kdA[1] - kdT[1] + 3, stop: true, fn: function (sc) { if (GW.Interior.go && GW.Interior.rooms().indexOf('kitchen') >= 0) GW.Interior.go('kitchen'); else sc.say('The swing door to the kitchen. Something smells wonderful behind it.', (kdA[0] + kdB[0]) / 2, kdT[1], 'parch'); } });
    // v13: the great arched door at the front left (the one the court and guards walk through at night) leads on to the Royal Wing
    var wdA = P(0.05, 6.65, 0), wdB = P(0.05, 4.7, 0), wdT = P(0.05, 4.7, 64);
    art.statics.unshift({ id: 'wing-door', x: wdA[0] - 3, y: wdT[1] - 3, w: wdB[0] - wdA[0] + 6, h: wdA[1] - wdT[1] + 3, stop: true, fn: function (sc) { if (GW.Interior.go && GW.Interior.rooms().indexOf('royalhall') >= 0) GW.Interior.go('royalhall'); else sc.say('The great arched door to the Royal Wing. A draught whistles through the keyhole.', (wdA[0] + wdB[0]) / 2, wdT[1], 'parch'); } });
    // great fireplace with a carved griffin mantel (right wall, ix 9.0..11.4)
    var f0 = 9.0, f1 = 11.4, fd = 0.65, top = WH - 18, rs = rng(31);
    poly(g, [P(f0, fd, 0), P(f1, fd, 0), P(f1, fd, top), P(f0, fd, top)], '#d8c8a8'); poly(g, [P(f1, fd, 0), P(f1, 0, 0), P(f1, 0, top), P(f1, fd, top)], '#a8987c');
    for (y = 3; y < top; y += 7) { var a1 = P(f0, fd, y), b1 = P(f1, fd, y); line(g, a1[0], a1[1], b1[0], b1[1], '#a8987c'); for (k = 0; k < 8; k++) { var pa = P(f0 + k * 0.3 + ((y / 7) & 1 ? 0.15 : 0), fd, y); R(g, pa[0], pa[1] - 7, 1, 7, '#a8987c'); } }
    for (k = 0; k < 60; k++) { var sp = P(f0 + rs() * 2.4, fd, 4 + rs() * (top - 8)); R(g, sp[0], sp[1], 2, 1, rs() < 0.5 ? '#e8dcc0' : '#b8aa90'); }
    for (k = 0; k <= 60; k++) { var t2 = k / 60, a2 = 9.4 + 1.6 * t2, hz = 26 + Math.round(8 * Math.sin(t2 * Math.PI)), pb = P(a2, fd, 0); R(g, pb[0], pb[1] - hz, 1, hz, k < 3 || k > 57 ? '#6a5a4a' : mix('#1a1012', '#3a2420', t2 * (1 - t2) * 2)); }
    poly(g, [P(9.3, fd, 0), P(11.1, fd, 0), P(11.1, fd + 0.5, 0), P(9.3, fd + 0.5, 0)], '#7a7066');
    var fireAt = P(10.2, fd - 0.05, 2); halo(gg, fireAt[0], fireAt[1] - 10, 50, '#ff9a40', 0.65);
    var lg1 = P(9.7, fd - 0.1, 3), lg2 = P(10.7, fd - 0.1, 3); line(g, lg1[0], lg1[1], lg2[0], lg2[1], '#5e3a26'); line(g, lg1[0], lg1[1] + 1, lg2[0], lg2[1] + 1, '#3a2218');
    var mz = 50; poly(g, [P(f0 - 0.1, fd, mz), P(f1 + 0.1, fd, mz), P(f1 + 0.1, fd + 0.25, mz), P(f0 - 0.1, fd + 0.25, mz)], '#e8dcc0'); poly(g, [P(f0 - 0.1, fd + 0.25, mz), P(f1 + 0.1, fd + 0.25, mz), P(f1 + 0.1, fd + 0.25, mz - 4), P(f0 - 0.1, fd + 0.25, mz - 4)], '#a8987c');
    var gm = cvs(30, 14), gq = gm.g;   // carved stone griffin relief on the mantel front
    R(gq, 0, 0, 30, 14, '#cdbb98'); [[4, 8, 12, 3], [3, 6, 3, 2], [16, 5, 5, 4], [19, 3, 4, 3], [22, 4, 2, 1], [6, 11, 2, 3], [13, 11, 2, 3], [8, 3, 6, 4], [10, 1, 5, 2], [24, 6, 3, 1], [26, 7, 2, 2]].forEach(function (r) { R(gq, r[0], r[1], r[2], r[3], '#f0e4c8'); });
    [[4, 10, 12, 1], [16, 8, 5, 1], [8, 6, 6, 1]].forEach(function (r) { R(gq, r[0], r[1], r[2], r[3], '#9a8a70'); }); R(gq, 21, 4, 1, 1, '#6a5a4a');
    wallBlit(g, 'R', 9.45, fd + 0.26, mz - 18, gm.c);
    [9.2, 11.2].forEach(function (a) { var cp = P(a, fd + 0.1, mz); K.candle(cp[0], cp[1], 7, true); });
    var crc2 = cvs(16, 18); crest(crc2.g, 1, 1); wallBlit(g, 'R', 9.95, fd + 0.02, mz + 8, crc2.c);
    add({ x: P(f0, fd, 0)[0], y: fireAt[1] - 48, w: P(f1, fd, 0)[0] - P(f0, fd, 0)[0], h: 50, fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 10, 'gwi-ember', 14, null, 40); }, texts: ['The great fire roars. The carved griffin on the mantel looks smug about it.', 'Snap! Sparks pinwheel up the royal chimney.'] });
    // minstrels' gallery high on the left wall
    var gz = 74; box(g, 0, 0.1, 1.0, 4.6, gz - 6, gz, '#8a5a34', '#6e4428', '#4a2c1c');
    for (k = 0; k <= 14; k++) { var rp = P(1.0, 0.1 + k * 0.32, gz), rq = P(1.0, 0.1 + k * 0.32, gz + 11); line(g, rp[0], rp[1], rq[0], rq[1], k % 2 ? WOODD : GOLDD); }
    var r0 = P(1.0, 0.1, gz + 11), r1 = P(1.0, 4.6, gz + 11); line(g, r0[0], r0[1], r1[0], r1[1], WOODH); line(g, r0[0], r0[1] + 1, r1[0], r1[1] + 1, WOODD);
    var e0 = P(1.0, 4.6, gz + 11), e1 = P(0, 4.6, gz + 11); line(g, e0[0], e0[1], e1[0], e1[1], WOODH);
    [1.05, 3.8, 4.45].forEach(function (a, j) { var bp = P(1.0, a, gz); poly(g, [[bp[0] - 4, bp[1] + 1], [bp[0] + 4, bp[1] + 5], [bp[0] + 4, bp[1] + 19], [bp[0], bp[1] + 23], [bp[0] - 4, bp[1] + 15]], j === 1 ? RED : PLUM); R(g, bp[0] - 1, bp[1] + 8, 3, 3, GOLD); });
    var lu = P(0.5, 1.4, gz); R(g, lu[0] - 3, lu[1] - 8, 6, 6, '#c08a58'); R(g, lu[0] + 2, lu[1] - 16, 1, 9, WOODD); R(g, lu[0] - 1, lu[1] - 6, 2, 2, OUT);
    var dr = P(0.5, 3.0, gz); R(g, dr[0] - 4, dr[1] - 6, 8, 6, RED); R(g, dr[0] - 4, dr[1] - 7, 8, 1, '#f6ecd8'); R(g, dr[0] - 4, dr[1] - 4, 8, 1, GOLD);
    add({ x: P(1.0, 4.6, gz + 14)[0] - 2, y: P(1.0, 0.1, gz + 14)[1] - 4, w: 70, h: 30, text: 'The minstrels\' gallery. The minstrels are on their tea break. They are always on their tea break.' });
    // suits of armour along the walls (the one by the window waves back)
    var ARM = [[6.6, 0.32, 'R'], [12.4, 0.32, 'R'], [0.32, 6.6, 'L']];
    var still = armourCanvas(false);
    ARM.forEach(function (a, j) { if (j === 0) return; var ap = P(a[0], a[1]); shadowOn(g, a[0], a[1], 8, 3); g.drawImage(still, ap[0] - 9, ap[1] - 38); add({ x: ap[0] - 9, y: ap[1] - 38, w: 18, h: 38, text: j === 1 ? 'A suit of armour. It is definitely empty. Probably. It just coughed.' : 'A suit of armour holding a very polished spoon. Ceremonial, apparently.' }); });
    var wa = P(ARM[0][0], ARM[0][1]); shadowOn(g, ARM[0][0], ARM[0][1], 8, 3); art.waverAt = [wa[0], wa[1]];
    add({ x: wa[0] - 9, y: wa[1] - 38, w: 18, h: 38, fn: function (sc) { sc.waveT = 1800; }, texts: ['You wave at the armour. The armour waves back. You both pretend this did not happen.'] });
    // candle sconces and night glow
    [[4.8, 0.05, 54], [8.6, 0.05, 54], [12.0, 0.05, 54], [0.05, 4.4, 50], [0.05, 6.8, 50]].forEach(function (s) { var p = s[0] < 0.1 ? P(s[0], s[1], s[2]) : P(s[0], s[1], s[2]); R(g, p[0] - 1, p[1] - 3, 3, 6, GOLDD); K.candle(p[0], p[1] + 1, 5, false); });
    // ---- furniture: the feast table with chairs, the queen's tall chair, and the armour waver
    var pieces = {}, tx0 = 3.4, tx1 = 12.0, ty0 = 3.4, ty1 = 4.2, TH = 20;
    var tb = layer(), q = tb.g;
    shadowOn(q, (tx0 + tx1) / 2, ty1, 70, 8);
    var chL = layer(), chq = chL.g;
    for (x = tx0 + 0.6; x < tx1 - 0.3; x += 1.1) { if (Math.abs(x - 7.4) < 0.5 || Math.abs(x - 8.4) < 0.2) continue; var cb = P(x, ty0 - 0.35, 0); R(chq, cb[0] - 4, cb[1] - 30, 8, 30, OUT); R(chq, cb[0] - 3, cb[1] - 29, 6, 29, '#6e4428'); R(chq, cb[0] - 2, cb[1] - 27, 4, 12, RED); R(chq, cb[0] - 3, cb[1] - 14, 6, 2, GOLDD); }
    var qc = P(7.4, 2.85, 0); R(chq, qc[0] - 6, qc[1] - 44, 12, 44, OUT); R(chq, qc[0] - 5, qc[1] - 43, 10, 43, GOLDD); R(chq, qc[0] - 4, qc[1] - 40, 8, 22, PLUM); R(chq, qc[0] - 2, qc[1] - 48, 4, 5, GOLD); R(chq, qc[0] - 6, qc[1] - 18, 12, 3, GOLD);
    var kc = P(8.5, 2.85, 0); R(chq, kc[0] - 6, kc[1] - 44, 12, 44, OUT); R(chq, kc[0] - 5, kc[1] - 43, 10, 43, GOLDD); R(chq, kc[0] - 4, kc[1] - 40, 8, 22, '#2f3f7a'); R(chq, kc[0] - 4, kc[1] - 49, 8, 5, GOLD); R(chq, kc[0] - 4, kc[1] - 51, 2, 2, GOLD); R(chq, kc[0] + 2, kc[1] - 51, 2, 2, GOLD); R(chq, kc[0] - 6, kc[1] - 18, 12, 3, GOLD);
    pieces.chairs = chL.c;
    [[tx0 + 0.12, ty0 + 0.12], [tx1 - 0.12, ty0 + 0.12], [tx0 + 0.12, ty1 - 0.12], [tx1 - 0.12, ty1 - 0.12], [(tx0 + tx1) / 2, ty1 - 0.12]].forEach(function (l) { box(q, l[0] - 0.07, l[1] - 0.07, l[0] + 0.07, l[1] + 0.07, 0, TH, WOOD, WOOD, WOODD); });
    box(q, tx0, ty0, tx1, ty1, TH - 3, TH, '#f6ecd8', '#e8dcc0', '#c8bca0');
    poly(q, [P(tx0, ty1, TH), P(tx1, ty1, TH), P(tx1, ty1, TH - 8), P(tx0, ty1, TH - 8)], '#f0e4cc'); for (x = tx0 + 0.2; x < tx1; x += 0.55) { var dp = P(x, ty1, TH - 8); R(q, dp[0], dp[1], 1, 2, '#c8bca0'); }
    poly(q, [P(tx0, (ty0 + ty1) / 2 - 0.12, TH), P(tx1, (ty0 + ty1) / 2 - 0.12, TH), P(tx1, (ty0 + ty1) / 2 + 0.12, TH), P(tx0, (ty0 + ty1) / 2 + 0.12, TH)], RED);
    for (x = tx0 + 0.5; x < tx1 - 0.3; x += 1.1) { [ty0 + 0.15, ty1 - 0.15].forEach(function (py) { var p = P(x, py, TH); R(q, p[0] - 3, p[1] - 1, 7, 2, '#ffffff'); R(q, p[0] - 2, p[1] - 2, 5, 1, '#e8e8f0'); var gp = P(x + 0.3, py, TH); R(q, gp[0] - 1, gp[1] - 5, 3, 3, GOLD); R(q, gp[0], gp[1] - 2, 1, 2, GOLDD); R(q, gp[0] - 1, gp[1], 3, 1, GOLDD); }); }
    for (x = tx0 + 1.6; x < tx1; x += 3.0) { var cdl = P(x, (ty0 + ty1) / 2, TH); R(q, cdl[0] - 2, cdl[1] - 2, 5, 2, GOLDD); R(q, cdl[0], cdl[1] - 12, 1, 10, GOLD); art.flames.push([cdl[0], cdl[1] - 18]); R(q, cdl[0] - 1, cdl[1] - 18, 3, 6, '#fff1d8'); halo(gg, cdl[0], cdl[1] - 20, 22, '#ffc070', 0.45); }
    // the suspicious cake (egg): pink and chocolate layers, one candle, a tiny flag
    var ck = P(11.2, 3.8, TH); R(q, ck[0] - 7, ck[1] - 2, 14, 2, '#e8e8f0'); R(q, ck[0] - 6, ck[1] - 13, 12, 11, OUT);
    [['#5a3020', 3], ['#f08aa8', 2], ['#5a3020', 3], ['#f6c0d0', 2]].reduce(function (yy, l) { R(q, ck[0] - 5, ck[1] - 2 - yy - l[1], 10, l[1], l[0]); return yy + l[1]; }, 0);
    R(q, ck[0] - 5, ck[1] - 13, 10, 2, '#fbf6ea'); R(q, ck[0] - 4, ck[1] - 11, 1, 2, '#fbf6ea'); R(q, ck[0] + 1, ck[1] - 11, 1, 3, '#fbf6ea'); R(q, ck[0] + 4, ck[1] - 11, 1, 1, '#fbf6ea'); R(q, ck[0] - 2, ck[1] - 14, 1, 1, '#c83a5a'); R(q, ck[0] + 3, ck[1] - 14, 1, 1, '#c83a5a');
    R(q, ck[0], ck[1] - 19, 1, 5, '#7fb0ff'); art.flames.push([ck[0], ck[1] - 19]);
    R(q, ck[0] - 4, ck[1] - 20, 1, 7, '#8a8a8a'); R(q, ck[0] - 3, ck[1] - 20, 4, 3, '#fbf6ea'); R(q, ck[0] - 2, ck[1] - 19, 2, 1, '#2b2840');
    art.statics.unshift({ x: ck[0] - 8, y: ck[1] - 22, w: 16, h: 22, egg: 'suspicious-cake', text: 'A perfect layered cake. The tiny flag says "Totally real." The cake says nothing. Suspiciously.' });
    art.eggs['suspicious-cake'] = { sx: ck[0] + 7, sy: ck[1] - 20 };
    pieces.table = tb.c;
    var fs = layer(), fq2 = fs.g;    // the feast (supper only): platters, a roast, fruit, pies
    for (x = tx0 + 1.0; x < tx1 - 1.2; x += 1.6) {
      var pp = P(x, (ty0 + ty1) / 2, TH), kind = Math.round(x * 3) % 4;
      R(fq2, pp[0] - 7, pp[1] - 2, 14, 3, '#c8c8d8'); R(fq2, pp[0] - 6, pp[1] - 2, 12, 1, '#e8e8f0');
      if (kind === 0) { R(fq2, pp[0] - 5, pp[1] - 7, 10, 5, '#a8582a'); R(fq2, pp[0] - 4, pp[1] - 8, 8, 2, '#c87a3a'); R(fq2, pp[0] + 4, pp[1] - 9, 2, 3, '#f6ecd8'); }
      else if (kind === 1) { [['#c83a3a', -4], ['#f2c44e', -1], ['#7a3aa8', 2], ['#5aa852', 4]].forEach(function (f) { R(fq2, pp[0] + f[1], pp[1] - 5, 3, 3, f[0]); }); R(fq2, pp[0] - 2, pp[1] - 7, 3, 3, '#e8607a'); }
      else if (kind === 2) { R(fq2, pp[0] - 5, pp[1] - 6, 10, 4, '#d89a50'); for (k = -4; k < 5; k += 2) R(fq2, pp[0] + k, pp[1] - 6, 1, 1, '#a86a30'); }
      else { R(fq2, pp[0] - 5, pp[1] - 5, 10, 3, '#e8b870'); R(fq2, pp[0] - 3, pp[1] - 7, 6, 2, '#9be06a'); }
    }
    for (x = tx0 + 0.5; x < tx1 - 0.3; x += 1.1) [ty0 + 0.15, ty1 - 0.15].forEach(function (py) { var p = P(x, py, TH); R(fq2, p[0] - 1, p[1] - 2, 3, 1, ['#d89a50', '#9be06a', '#e8607a'][Math.round(x) % 3]); });
    pieces.feast = fs.c;
    // chandeliers over the table
    art.chand = [8.6, 11.4].map(function (cx) { return P(cx, 4.0, 72); });
    art.pieces = pieces; art.fireAt = fireAt;
    art.boxes = { table: [tx0, ty0, tx1, ty1] };
    art.armWave = [armourCanvas(false), armourCanvas(true)];
    var PL = cvs(16, 10), pq = PL.g; R(pq, 1, 7, 14, 2, '#8a8a9a'); R(pq, 0, 8, 16, 1, '#c8c8d8'); R(pq, 2, 6, 12, 1, '#e8e8f0'); R(pq, 4, 3, 8, 4, '#a8582a'); R(pq, 5, 2, 6, 2, '#c87a3a'); R(pq, 10, 1, 3, 3, '#f6ecd8'); R(pq, 3, 5, 2, 2, '#c83a3a'); R(pq, 12, 5, 2, 2, '#5aa852'); art.platter = PL.c;
    var LT = cvs(7, 11), lq = LT.g; R(lq, 2, 0, 3, 1, IRON[2]); R(lq, 1, 1, 1, 1, IRON[2]); R(lq, 5, 1, 1, 1, IRON[2]); R(lq, 1, 2, 5, 1, IRON[1]); R(lq, 1, 3, 5, 5, '#ffd070'); R(lq, 2, 4, 3, 3, '#fff2b0'); R(lq, 1, 3, 1, 5, IRON[1]); R(lq, 5, 3, 1, 5, IRON[1]); R(lq, 1, 8, 5, 1, IRON[1]); R(lq, 2, 9, 3, 1, IRON[2]); art.lantern = LT.c;
    var LH = cvs(44, 44); halo(LH.g, 22, 22, 16, '#ffc060', 0.8); art.lanthalo = LH.c;
    L.finishKit(K);
    var FI = mk(30 * 3, 18);
    for (k = 0; k < 3; k++) for (x = 0; x < 26; x++) { var fh = 3 + Math.round(6 * Math.abs(Math.sin(x * 0.7 + k * 1.9))) + (x > 6 && x < 20 ? 5 : 0); for (y = 0; y < fh; y++) R(FI.g, k * 30 + 2 + x, 17 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 5 ? '#ffb030' : '#e8582a'); }
    art.fire = FI.c;
    var CH = mk(30, 14), chg = CH.g; for (k = 0; k < 30; k++) { var ang = k / 30 * Math.PI * 2; R(chg, Math.round(15 + Math.cos(ang) * 13), Math.round(9 + Math.sin(ang) * 4), 2, 2, IRON[1]); }
    [[4, 5], [10, 3], [20, 3], [26, 5], [8, 11], [15, 12], [22, 11]].forEach(function (c) { R(chg, c[0], c[1] - 3, 2, 4, '#fff1d8'); }); line(chg, 15, 0, 3, 8, IRON[2]); line(chg, 15, 0, 27, 8, IRON[2]);
    art.chandTex = CH.c;
    ART = art;
    return art;
  }

  function overlays() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g;
      [118, 186].forEach(function (u0) {
        for (var k = 0; k < 16; k++) { var r = 8, dx = k + 0.5 - r, topv = 30 + 52 - r + Math.sqrt(Math.max(0, r * r - dx * dx)); for (var v = 32; v < topv; v++) {
          var sky = kind === 'day' ? mix('#a8d0f0', '#fff0c8', (v - 30) / 56) : kind === 'dusk' ? mix('#f0a070', '#6a4a9a', (v - 30) / 56) : mix('#1a1a40', '#2a2a60', (v - 30) / 56);
          var lead = ((k + v) % 6 === 0) || ((k - v + 60) % 6 === 0); R(g, u0 + k, WH - v, 1, 1, lead ? '#3a3040' : sky); } }
      });
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH);
    for (var u = 78; u < 104; u++) { var rr = 13, dx = u + 0.5 - 91, top = 60 - rr + Math.sqrt(Math.max(0, rr * rr - dx * dx)); R(dw.g, u, WH - Math.round(top), 1, Math.round(top), u < 82 || u > 100 ? '#6e4630' : '#1a1222'); }
    shearInto(D, dw.c, true); out.door = D.c;
    var KD = mk(G.RW, G.RH), kw = mk(NY * 16, WH);
    R(kw.g, KU, WH - 46, 26, 46, '#9a5a2e'); R(kw.g, KU + 2, WH - 44, 22, 42, '#e8a850'); R(kw.g, KU + 5, WH - 40, 16, 34, '#ffd48a'); R(kw.g, KU + 9, WH - 30, 8, 18, '#fff0c0');
    for (var kq = 0; kq < 6; kq++) R(kw.g, KU + 3 + kq * 4, WH - 42 + (kq * 5) % 9, 2, 5, 'rgba(255,255,255,0.25)');
    R(kw.g, KU, WH - 40, 3, 36, '#8a5a34'); R(kw.g, KU + 23, WH - 40, 3, 36, '#8a5a34'); R(kw.g, KU, WH - 44, 26, 2, '#4a2c1c');
    shearInto(KD, kw.c, true); out.kdoor = KD.c;
    var S2 = mk(G.RW, G.RH); [7.3, 11.6].forEach(function (a) { poly(S2.g, [P(a, 0, 80), P(a + 1.0, 0, 80), P(a + 2.2, 3.4, 0), P(a + 1.2, 3.6, 0)], 'rgba(255,226,160,0.32)'); }); out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people
  var MAELIS = L.prep({ key: 'maelis', skin: 0xf0c8a8, hair: 0xb8582a, dress: 0x5a2a6a, shawl: 0xf4ece0, apron: null, shoe: 0x3a1a2a, crown: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var BARNABY = L.prep({ key: 'barnaby', skin: 0xe4b68e, hair: 0xa8a8b0, dress: 0x2f4a3a, shawl: 0xd8b050, apron: null, shoe: 0x2a2024, short: true, glasses: true, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var PIP = L.prep({ key: 'pip', skin: 0xf6d2b0, hair: 0x2a2030, dress: 0xc83a5a, shawl: 0xf2c44e, apron: null, shoe: 0x4f86e0, hat: 0xf2c44e, hat2: 0xc83a5a, jester: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var GUARD = L.prep({ key: 'guard', skin: 0xdba474, hair: 0x5a3a24, dress: 0x5a2a6a, shawl: 0xb4bfd0, apron: null, shoe: 0x3a3a4a, helmet: true, plume: 0xf2c44e, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var GUARD2 = L.prep({ key: 'guard2', skin: 0x8f5e3c, hair: 0x2a2030, dress: 0x5a2a6a, shawl: 0xb4bfd0, apron: null, shoe: 0x3a3a4a, helmet: true, plume: 0xc83a5a, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var GUARD3 = L.prep({ key: 'guard3', skin: 0xe8b890, hair: 0x7a4a2a, dress: 0x2a3a6a, shawl: 0x5a6a9a, apron: null, shoe: 0x2a2a3a, helmet: true, plume: 0x4f86e0, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var GUARD4 = L.prep({ key: 'guard4', skin: 0xb27a54, hair: 0x2a2030, dress: 0x2a3a6a, shawl: 0x5a6a9a, apron: null, shoe: 0x2a2a3a, helmet: true, plume: 0x9be06a, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var KING = L.prep({ key: 'tobiah', skin: 0xf0c49c, hair: 0x8a6a4a, beard: 0xb8905a, dress: 0x2f3f7a, hem: 0xf2c44e, shawl: 0xf4ece0, apron: null, shoe: 0x3a1a2a, kcrown: true, wide: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var ORSOLYA = L.prep({ key: 'orsolya', skin: 0xf6d2b0, hair: 0x2a2030, dress: 0x2f6f78, hem: 0xf2c44e, shawl: 0xd8b050, apron: null, shoe: 0x3a2a40, hennin: true, hat: 0x7a3a8a, hat2: 0xe8e0f8, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var DUNMORE = L.prep({ key: 'dunmore', skin: 0xe4b68e, hair: 0x4a3020, beard: 0x4a3020, dress: 0x3f6a3a, hem: 0xf2c44e, shawl: 0xc8402a, apron: null, shoe: 0x2a2024, feathercap: true, hat: 0x3a3a6a, feather: 0xe8604a, wide: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var HESPER = L.prep({ key: 'hesper', skin: 0xe8c4a0, hair: 0xd8d8e0, dress: 0x8a3a5a, hem: 0xe8dcc0, shawl: 0xe8dcc0, apron: null, shoe: 0x3a2a30, hennin: true, hat: 0xd8c8a0, hat2: 0xf4ece0, glasses: true, pin: 0x8a3a5a, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var PIMH = L.prep({ key: 'pim-alder', skin: 0xf0c8a0, hair: 0x5a3a20, dress: 0x5a7a4a, shawl: 0xb8a078, apron: 0xd8ccac, shoe: 0x4a3020, cap: 0xa86a3a, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  // night guard swap: day pair leaves and the lantern pair arrives (t 0.82+), reversed at dawn (t 0.22)
  var GCFG = [
    { name: 'Royal Guard Hesketh', night: false, off: 0, post: [1.05, 4.45], look: GUARD }, { name: 'Royal Guard Tamsworth', night: false, off: 0.18, post: [1.05, 6.6], look: GUARD2 },
    { name: 'Night Guard Corvin Thatch', night: true, off: 0, post: [1.05, 4.45], look: GUARD3 }, { name: 'Night Guard Ness Harrow', night: true, off: 0.18, post: [1.05, 6.6], look: GUARD4 }
  ];
  var DOORPT = [0.8, 5.5];
  function dayGone(t) { if (t >= 0.82) return Math.min(1, (t - 0.82) / 0.05); if (t < 0.22) return 1; if (t < 0.26) return 1 - (t - 0.22) / 0.04; return 0; }   // 0 = day pair on post, 1 = gone
  function guardP(cfg, t) { var q = cfg.night ? 1 - dayGone(t) : dayGone(t); return Math.max(0, Math.min(1, (q - cfg.off) / (1 - cfg.off))); }
  function guardAct(cfg, t, p) { var dg = dayGone(t), swap = dg > 0.001 && dg < 0.999; return swap ? 'Handing over the watch' : cfg.night ? 'Night watch, lantern lit' : 'Standing guard at the doors'; }
  var JOKES = ['Why did the griffin cross the moat? To prove it could fly, obviously.', 'What do you call a knight who is afraid to fight? Sir Render!', 'I told the Queen a joke about the throne. She was not amused, but she was seated.', 'How does the castle stay cool? Lots of fans in the bleachers... I mean, the moat.', 'I juggle three things: balls, deadlines, and my dignity. Two of them are on the floor.', 'Knock knock. Who is there? Lettuce. Lettuce who? Lettuce in, it is cold on the drawbridge!'];
  var NIGHT_LINES = ['Halt! Who goes... oh. Go on, then. Quietly.', 'Lantern oil is low. So is my mood.', 'The Queen sleeps. So should you. So should I.', 'I count the stars. There are always more than I expect.'];
  function timeOf(sc) { return (sc && sc.curT != null) ? sc.curT : 0.5; }
  var GUARD_LINES = ['Halt! ...Oh, it is you. Carry on.', 'Nothing to report. A pigeon. It was dealt with. Politely.', 'I am not allowed to laugh at the jester. It is very hard.', 'The Queen is in. Wipe your boots.'];
  function inRoyalIds(t) {
    var ids = null;
    try { if (GW.Activities && typeof GW.Activities.inRoyal === 'function') ids = GW.Activities.inRoyal(); } catch (e) { ids = null; }
    if (!ids) { ids = []; if (t >= 0.5 && t < 0.58) ids.push('knight'); }
    return ids || [];
  }
  var HUB = { door: { x: 0.8, y: 5.5, face: 'left' }, entry: { x: 1.9, y: 5.5 }, runnerN: { x: 1.9, y: 2.6 }, aisleF: { x: 6.5, y: 5.2 }, aisleF2: { x: 11.0, y: 5.2 }, back: { x: 6.0, y: 2.4 }, back2: { x: 10.0, y: 2.2 } };
  function spots(extra) { var o = {}, k; for (k in HUB) o[k] = HUB[k]; for (k in extra) o[k] = extra[k]; return o; }
  var BASE_EDGES = { door: ['entry'], entry: ['door', 'runnerN', 'aisleF'], runnerN: ['entry', 'back'], aisleF: ['entry', 'aisleF2'], aisleF2: ['aisleF', 'back2'], back: ['runnerN', 'back2'], back2: ['back', 'aisleF2'] };
  function edges(extra) { var o = {}, k; for (k in BASE_EDGES) o[k] = BASE_EDGES[k].slice(); for (k in extra) { o[k] = (o[k] || []).concat(extra[k]); extra[k].forEach(function (n) { o[n] = o[n] || []; if (o[n].indexOf(k) < 0) o[n].push(k); }); } return o; }

  GW.Interior.addRoom({
    key: 'royal', geom: GEOM, building: null, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
    zonePoly: function (iso) {          // the grand arched gate at (20,0) and its steps only
      var F = -0.25, a = iso(18.75, F), b = iso(21.25, F), c = iso(21.9, F + 0.9), d = iso(18.1, F + 0.9);
      return [[a.x, a.y - 150], [b.x, b.y - 150], [b.x, b.y], [c.x, c.y], [d.x, d.y], [a.x, a.y]];
    },
    signAt: function (iso) { var d = iso(20, 0.1); return { x: d.x, y: d.y - 168 }; },
    title: 'The Royal Hall', sub: 'Court of Queen Maelis', subClosed: 'The court has retired for the night',
    paint: paint, overlays: overlays,
    extraPeople: function (t) {          // guards and Ser Bram, for villager cards
      var out = []; GCFG.forEach(function (cf) { var p = guardP(cf, t); if (p < 0.999) out.push({ id: cf.look.key, name: cf.name, role: cf.night ? 'Night Guard' : 'Royal Guard', here: true, activity: guardAct(cf, t, p) }); });
      if (inRoyalIds(t).indexOf('knight') >= 0) out.push({ id: 'knight', name: 'Ser Bram', role: 'Knight-errant', here: true, activity: 'On guard in the Royal Hall' });
      return out;
    },
    closed: function (sc) { var v = sc.people[0]; return v && v.away && !v.leaving; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-royal-', cr = L.crisp;
      Object.keys(art.pieces).forEach(function (k) { cr(sc, T0 + k, art.pieces[k]); });
      sc.frames(cr(sc, T0 + 'fire', art.fire), 3, 30, 18); cr(sc, T0 + 'chand', art.chandTex);
      cr(sc, T0 + 'arm0', art.armWave[0]); cr(sc, T0 + 'arm1', art.armWave[1]);
      sc.fireAt = art.fireAt;
      sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
      sc.chairs = A(sc.add.image(0, 0, T0 + 'chairs').setOrigin(0, 0).setDepth(100));
      sc.table = A(sc.add.image(0, 0, T0 + 'table').setOrigin(0, 0).setDepth(100 + (12.0 + 4.2) * 10));
      sc.feast = A(sc.add.image(0, 0, T0 + 'feast').setOrigin(0, 0).setDepth(sc.table.depth + 0.3).setAlpha(0));
      sc.boxes = [{ x0: 3.4, y0: 3.4, x1: 12.0, y1: 4.2, img: sc.table }];
      sc.waver = A(sc.add.image(art.waverAt[0], art.waverAt[1], T0 + 'arm0').setOrigin(0.5, 1).setDepth(5)); sc.waveT = 0;
      sc.chands = art.chand.map(function (c, i) { A(sc.add.rectangle(c[0], c[1] - 60, 1, 54, 0x2f3344, 1).setOrigin(0.5, 0).setDepth(3999)); return { y: c[1], ph: i * 2.1, img: A(sc.add.image(c[0], c[1], T0 + 'chand').setOrigin(0.5, 0.5).setDepth(4000)), glow: A(sc.add.image(c[0], c[1] + 4, 'gwi-sparkle', 'f0').setDepth(4001)) }; });
      sc.dyn.push(function (ax, ay) {
        for (var i = 0; i < sc.chands.length; i++) { var c = sc.chands[i].img; if (Math.abs(ax - c.x) < 15 && Math.abs(ay - c.y) < 9) return { kind: 'static', s: { x: c.x - 15, y: c.y - 8, w: 30, h: 4, texts: ['The chandelier sways. Twenty-one candles, lit each night by a steward on a very tall ladder.', 'A wrought-iron chandelier. Somewhere, a ladder sighs.'] } }; }
        return null;
      });
      // the kitchen door swings open (an overlay) whenever Pim or the courtiers pass it
      cr(sc, T0 + 'kdoor', sc.def._ov.kdoor); sc.kdoorOpen = A(sc.add.image(0, 0, T0 + 'kdoor').setOrigin(0, 0).setDepth(2.5).setAlpha(0)); sc.kdoorT = 0;
      cr(sc, T0 + 'platter', art.platter); sc.platter = A(sc.add.image(0, 0, T0 + 'platter').setOrigin(0.5, 1).setDepth(300).setVisible(false));
      cr(sc, T0 + 'lantern', art.lantern); cr(sc, T0 + 'lanthalo', art.lanthalo);
      // guards at the doors: the day pair and the night pair (lanterns); one pair on post at a time, the swap walks through the great door
      sc.guards = GCFG.map(function (cf) {
        var sheet = L.paintPerson(cf.look), tex = cr(sc, 'gwi-p-' + cf.look.key, sheet.c);
        Object.keys(sheet.frames).forEach(function (k) { sheet.frames[k].list.forEach(function (fr) { if (!tex.has(fr.n)) tex.add(fr.n, 0, fr.x, fr.y, 26, 36); }); });
        var p = P(cf.post[0], cf.post[1]), gd = { cf: cf, name: cf.name, sheet: sheet, dir: 'right', t: 2000 + Math.random() * 4000, x: cf.post[0], y: cf.post[1], moving: false, a: 1, yawn: 6000 + Math.random() * 9000 };
        gd.img = A(sc.add.image(p[0], p[1], 'gwi-p-' + cf.look.key, 'idle-right-0').setOrigin(0.5, 1).setDepth(sc.depthAt(cf.post[0], cf.post[1])));
        gd.pole = A(sc.add.rectangle(p[0] + 8, p[1] - 24, 1, 48, 0x5e3a26, 1).setDepth(gd.img.depth + 0.1)); gd.blade = A(sc.add.rectangle(p[0] + 9, p[1] - 44, 3, 6, 0xb4bfd0, 1).setDepth(gd.img.depth + 0.2));
        if (cf.night) { gd.lamp = A(sc.add.image(p[0] - 9, p[1] - 17, T0 + 'lantern').setOrigin(0.5, 0).setDepth(gd.img.depth + 0.3)); gd.halo = A(sc.add.image(p[0] - 9, p[1] - 12, T0 + 'lanthalo').setOrigin(0.5, 0.5).setDepth(5150).setBlendMode(Phaser.BlendModes ? Phaser.BlendModes.ADD : 1)); }
        return gd;
      });
      var bp = P(4.95, 2.15); sc.bram = sc.textures.exists('gw-char-knight') ? { a: 0, img: A(sc.add.image(bp[0], bp[1], 'gw-char-knight', 'idle-down-0').setOrigin(0.5, 1).setDepth(sc.depthAt(4.95, 2.15)).setAlpha(0)) } : null;
      sc.dyn.push(function (ax, ay) {
        var i;
        if (sc.bram && sc.bram.a > 0.5 && ax > sc.bram.img.x - 10 && ax < sc.bram.img.x + 10 && ay > sc.bram.img.y - 34 && ay < sc.bram.img.y) return { kind: 'static', s: { x: sc.bram.img.x - 9, y: sc.bram.img.y - 36, w: 18, h: 4, kind: 'velda', texts: ['On guard for Her Majesty. Also guarding the cake. Mostly the cake.', 'A knight serves where needed. Today: next to the throne, standing very straight.'], info: function () { return { name: 'Ser Bram', role: 'Knight-errant', activity: 'On guard in the Royal Hall' }; } } };
        for (i = 0; i < sc.guards.length; i++) { var g2 = sc.guards[i]; if (g2.a > 0.5 && ax > g2.img.x - 9 && ax < g2.img.x + 9 && ay > g2.img.y - 36 && ay < g2.img.y) return { kind: 'static', s: { x: g2.img.x - 9, y: g2.img.y - 38, w: 18, h: 4, kind: 'velda', text: (g2.cf.night ? NIGHT_LINES : GUARD_LINES)[(Math.random() * 4) | 0], info: (function (gq) { return function () { return { name: gq.name, role: gq.cf.night ? 'Night Guard' : 'Royal Guard', activity: guardAct(gq.cf, timeOf(sc), gq.p) }; }; })(g2) } }; }
        return null;
      });
    },
    after: function () {},
    tick: function (sc, dt, t, time) {
      var k = Math.min(1, dt / 400), ids = inRoyalIds(t);
      sc.fire.setFrame('f' + (Math.floor(time / 110) % 3));
      sc.feast.setAlpha(sc.feast.alpha + ((feast(t) ? 1 : 0) - sc.feast.alpha) * k);
      sc.chands.forEach(function (c) { var off = Math.sin(time / 1300 + c.ph) * 1.2; c.img.y = c.y + off; c.glow.y = c.y + 4 + off; c.glow.setAlpha(0.4 + 0.6 * L.nightOf(t).k); });
      if (sc.waveT > 0) { sc.waveT -= dt; sc.waver.setTexture('gwi-royal-arm' + (Math.floor(time / 250) % 2 ? 1 : 0)); } else sc.waver.setTexture('gwi-royal-arm0');
      sc.curT = t;
      var nightK = L.nightOf(t).k;
      sc.guards.forEach(function (gd) {
        var cf = gd.cf, p = guardP(cf, t), dg = dayGone(t), swapping = dg > 0.001 && dg < 0.999, a = p > 0.82 ? Math.max(0, (1 - p) / 0.18) : 1;
        var tx = cf.post[0] + (DOORPT[0] - cf.post[0]) * p, ty = cf.post[1] + (DOORPT[1] - cf.post[1]) * p, dx = tx - gd.x, dy = ty - gd.y;
        gd.p = p; gd.a = a;
        if (Math.abs(dx) + Math.abs(dy) > 0.0008) { var sx = dx - dy, sy = (dx + dy) / 2; gd.dir = Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); gd.moving = true; gd.still = 0; } else { gd.still = (gd.still || 0) + dt; if (gd.still > 120) gd.moving = false; }
        gd.x = tx; gd.y = ty;
        if (!gd.moving) { gd.t -= dt; if (gd.t <= 0) { gd.t = 3000 + Math.random() * 5000; gd.dir = ['right', 'right', 'down', 'right', 'left'][(Math.random() * 5) | 0]; } }
        var fr = gd.moving ? gd.sheet.frames['walk-' + gd.dir] : gd.sheet.frames['idle-' + gd.dir], f = fr.list[fr.seq[Math.floor(time / (gd.moving ? 100 : 330)) % fr.seq.length]]; gd.img.setFrame(f.n);
        var gp = P(gd.x, gd.y), dd = sc.depthAt(gd.x, gd.y), face = gd.dir === 'left' ? -1 : 1;
        gd.img.setPosition(Math.round(gp[0]), Math.round(gp[1])).setDepth(dd).setAlpha(a).setVisible(a > 0.02);
        gd.pole.setPosition(gp[0] + 8 * face, gp[1] - 24).setDepth(dd + 0.1).setAlpha(a).setVisible(a > 0.02); gd.blade.setPosition(gp[0] + 9 * face, gp[1] - 44).setDepth(dd + 0.2).setAlpha(a).setVisible(a > 0.02);
        if (gd.lamp) {
          var sw = Math.sin(time / 420 + gd.x * 3) * 1.2, lx = gp[0] - 9 * face + sw;
          gd.lamp.setPosition(lx, gp[1] - 17).setDepth(dd + 0.3).setAlpha(a).setVisible(a > 0.02); gd.halo.setPosition(lx, gp[1] - 12).setAlpha(a * (0.4 + 0.6 * nightK)).setVisible(a > 0.02);
        }
        // the handover: a nod as the pairs pass, and a yawn from a lamp guard late in the night
        if (swapping && p > 0.35 && p < 0.65 && !gd.said && a > 0.5) { gd.said = true; sc.say(cf.night ? 'All quiet? Your watch, then.' : 'Your watch. Mind the draught.', gp[0], gp[1] - 38, 'velda'); }
        if (!swapping) gd.said = false;
        if (cf.night && a > 0.9 && !swapping) { gd.yawn -= dt; if (gd.yawn <= 0) { gd.yawn = 14000 + Math.random() * 14000; sc.say(['*yaaaawn*', 'Is it morning yet?', 'Two more hours. Or ten.'][(Math.random() * 3) | 0], gp[0], gp[1] - 38, 'velda'); } }
      });
      sc.kdoorT -= dt; sc.kdoorOpen.setAlpha(sc.kdoorT > 0 ? 1 : 0);
      if (sc.pimIx == null) { sc.pimIx = -1; sc.people.forEach(function (v, i) { if (v.pd.name === 'Pim Alder') sc.pimIx = i; }); }
      var pm = sc.people[sc.pimIx];
      if (pm) {
        if (!pm.away && Math.hypot(pm.x - 0.55, pm.y - 1.25) < 1.5 && pm.alpha > 0.1) sc.kdoorT = Math.max(sc.kdoorT, 350);
        var last = pm.path.length ? pm.path[pm.path.length - 1] : null, carry = !pm.away && !pm.leaving && last && (last === 'platA' || last === 'platB');
        sc.platter.setVisible(!!carry && pm.alpha > 0.5);
        if (carry) { var pp = P(pm.x, pm.y); sc.platter.setPosition(Math.round(pp[0]) + (pm.dir === 'left' ? -7 : 7), Math.round(pp[1]) - 12).setDepth(pm.sp.depth + 0.1); }
      }
      if (sc.bram) { var on = ids.indexOf('knight') >= 0; sc.bram.a += ((on ? 1 : 0) - sc.bram.a) * k; sc.bram.img.setAlpha(sc.bram.a).setVisible(sc.bram.a > 0.02); var nm = 'idle-down-' + (Math.floor(time / 600) % 2); if (sc.textures.get('gw-char-knight').has(nm)) sc.bram.img.setFrame(nm); }
    },
    people: [
      {
        name: 'Queen Maelis of Griffinwood', role: 'Queen of Griffinwood', look: MAELIS, leaveAct: 'Retiring to the royal chambers', awayAct: 'Asleep in the royal chambers',
        present: function (t) { return t >= 0.22 && t < 0.9; },
        start: function (t) { return feast(t) ? 'feastSeat' : t < 0.66 ? 'throne' : 'tapR'; },
        spots: spots({
          daisTop: { x: 1.9, y: 1.4, z: 6 },
          throne: { x: 2.75, y: 0.62, z: 6, face: 'down', anim: 'sit', act: 'Holding court on the throne', wait: [4000, 6000] },
          feastSeat: { x: 7.4, y: 3.1, z: 5, face: 'down', anim: 'sit', act: 'Dining at the head of the feast', wait: [4000, 6000] },
          tapR: { x: 5.8, y: 1.3, face: 'up', act: 'Admiring the Founding tapestry', wait: [5000, 7000] },
          fire: { x: 10.2, y: 1.7, face: 'up', act: 'Warming her hands at the great fire', wait: [6000, 8000] },
          tapL: { x: 1.3, y: 1.9, face: 'left', act: 'Studying the old tapestries', wait: [5000, 6000] }
        }),
        edges: edges({ daisTop: ['runnerN', 'throne'], feastSeat: ['back'], tapR: ['back'], fire: ['back2'], tapL: ['runnerN'] }),
        next: function (at, t) {
          if (feast(t)) return 'feastSeat';
          if (t < 0.66) return 'throne';
          var o = ['tapR', 'fire', 'tapL'].filter(function (s) { return s !== at; }); return o[(Math.random() * o.length) | 0];
        },
        lines: {
          throne: ['Next petition, Barnaby.', 'Court is in session. Mostly about pumpkins.', 'Is the jester behaving? Do not answer that.'],
          sit: ['Pass the gravy, someone. Royally.', 'A toast: to Griffinwood!'],
          tapR: ['My great-great-grandmother wove the founders\' faces. Very flattering.'],
          fire: ['There is nothing a good fire cannot improve. Except the jester.'],
          tapL: ['The griffin in this one waves. Ask the armour; it learnt from him.'],
          click: ['Welcome to the Royal Hall. Do mind the cake; it is... for show.', 'Maelis, Queen of Griffinwood. The throne is comfier than it looks. Slightly.', 'If you find the princess, tell her to write home.'],
          arrive: ['Good morning, court!'], leave: ['Goodnight, Griffinwood. Bank the fire, please.']
        }
      },
      {
        name: 'Barnaby Crane', role: 'Royal Steward', look: BARNABY, leaveAct: 'Locking the great doors', awayAct: 'Off duty (finally)',
        present: function (t) { return t >= 0.2 && t < 0.92; },
        start: function () { return 'petition'; },
        spots: spots({
          petition: { x: 5.5, y: 2.25, face: 'down', anim: 'read', act: 'Reading petitions to the King and Queen', wait: [5000, 8000] },
          announce: { x: 1.9, y: 4.7, face: 'left', act: 'Announcing visitors at the doors', wait: [4000, 5000] },
          serve: { x: 8.4, y: 2.55, face: 'down', act: 'Serving the feast', wait: [4000, 6000] },
          tableF: { x: 8.0, y: 4.75, face: 'up', anim: 'reach', act: 'Straightening the table settings', wait: [3200, 3200] }
        }),
        edges: edges({ petition: ['back'], announce: ['entry'], serve: ['back'], tableF: ['aisleF'] }),
        next: function (at, t) { if (feast(t)) return 'serve'; var o = ['petition', 'petition', 'announce', 'tableF'].filter(function (s) { return s !== at; }); return o[(Math.random() * o.length) | 0]; },
        lines: {
          petition: ['Item nine: a duck claims the fountain. Item ten: the duck has a lawyer.', 'Your Majesty, the bakers request a holiday. And a larger oven.'],
          announce: ['Presenting... nobody. Carry on.', 'Announcing: a visitor! Oh. It is the cat again.'],
          serve: ['More gravy, Your Majesty?', 'The roast is ready. The jester is not.'],
          reach: ['Forks to the left. Spoons to the right. Jester to the cellar.'],
          click: ['Barnaby Crane, Royal Steward. Have you an appointment? No? Good, neither has anyone.', 'Please do not touch the cake. Orders from... somewhere.'],
          arrive: ['Doors open! Court is in session.'], leave: ['Doors closing. Goodnight, all.']
        }
      },
      {
        name: 'Pip Motley', role: 'Court Jester', look: PIP, leaveAct: 'Tumbling off to bed', awayAct: 'Asleep in a hammock in the gallery',
        present: function (t) { return t >= 0.25 && t < 0.88; },
        start: function () { return 'juggle1'; },
        spots: spots({
          juggle1: { x: 6.5, y: 5.3, face: 'down', anim: 'juggle', act: 'Juggling for the court', wait: [6000, 9000] },
          juggle2: { x: 3.0, y: 2.5, face: 'down', anim: 'juggle', act: 'Juggling for the Queen', wait: [5000, 7000] },
          feastJ: { x: 9.6, y: 4.85, face: 'down', anim: 'juggle', act: 'Entertaining the feast', wait: [5000, 7000] },
          lounge: { x: 11.4, y: 5.6, face: 'left', act: 'Practising a new joke on the armour', wait: [4000, 6000] }
        }),
        edges: edges({ juggle1: ['aisleF'], juggle2: ['runnerN'], feastJ: ['aisleF2'], lounge: ['aisleF2'] }),
        next: function (at, t) { if (feast(t)) return 'feastJ'; var o = ['juggle1', 'juggle2', 'lounge'].filter(function (s) { return s !== at; }); return o[(Math.random() * o.length) | 0]; },
        lines: { juggle: ['Hup! Hup! Ta-daa!', 'Three balls! Watch closely! ...Two balls!'], lounge: ['Knock knock, armour! ...Tough crowd.'], click: JOKES, arrive: ['Good morning, everyone! Laughter at noon, sharp!'], leave: ['Goodnight! I will be here all week!'] }
      },
      {
        name: 'King Tobiah of Griffinwood', role: 'King of Griffinwood', look: KING, leaveAct: 'Retiring with a yawn and a biscuit', awayAct: 'Asleep in the royal chambers',
        present: function (t) { return t >= 0.23 && t < 0.9; },
        start: function (t) { return feast(t) ? 'kseat' : t < 0.66 ? 'kthrone' : 'kfire'; },
        spots: spots({
          daisTop: { x: 1.9, y: 1.4, z: 6 },
          kthrone: { x: 4.15, y: 0.62, z: 6, face: 'down', anim: 'sit', act: 'Holding court beside the Queen', wait: [5000, 8000] },
          kseat: { x: 8.5, y: 3.1, z: 5, face: 'down', anim: 'sit', act: 'Dining with the Queen', wait: [4000, 6000] },
          kfire: { x: 9.5, y: 1.8, face: 'up', act: 'Warming his toes at the great fire', wait: [6000, 8000] },
          kwin: { x: 8.2, y: 1.15, face: 'up', act: 'Counting boats from the tall window', wait: [5000, 7000] },
          kread: { x: 3.6, y: 2.7, face: 'down', anim: 'read', act: 'Reading the harvest reports', wait: [6000, 8000] }
        }),
        edges: edges({ daisTop: ['runnerN', 'kthrone'], kseat: ['back2'], kfire: ['back2'], kwin: ['back2'], kread: ['runnerN'] }),
        next: function (at, t) {
          if (feast(t)) return 'kseat';
          if (t < 0.66) return at === 'kthrone' && Math.random() < 0.18 ? 'kread' : 'kthrone';
          var o = ['kfire', 'kwin', 'kread'].filter(function (q) { return q !== at; }); return o[(Math.random() * o.length) | 0];
        },
        lines: {
          kthrone: ['Hm? Oh yes. Granted. What was it?', 'Barnaby, is it lunch yet? ...Is it lunch yet-ish?', 'A fine petition. I especially liked the ducks.'],
          sit: ['Maelis, my dear, this roast is magnificent!', 'A second helping? For the good of the realm.', 'To the cook! May her gravy never thin!'],
          kfire: ['Ahh. Toes. Finally.', 'The fire is the one honest courtier in this castle.'],
          kwin: ['Seven boats. Eight! ...Nine. Someone is waving at me.'],
          read: ['Turnips up, pumpkins down. Ah, the realm in balance.'],
          get click() { var A = ['Tobiah of Griffinwood, at your service. Mostly at the biscuit tin\'s.', 'Welcome, friend! Do try the cake. ...No, wait. Not that cake.', 'Being king is mostly nodding, and then lunch.']; return GW.East && GW.East.has('crown') ? A.concat(['My spare crown? In a NEST? ...Is it happy there? Then we shall say no more about it.']) : A; },   // v48
          arrive: ['Good morning! Is there tea?'], leave: ['Off to bed. Wake me for pumpkins.']
        }
      },
      {
        name: 'Lady Orsolya Vane', role: 'Lady of the Court', look: ORSOLYA, leaveAct: 'Sweeping out in a rustle of veils', awayAct: 'Back at her manor by the lake',
        present: function (t) { return t >= 0.66 && t < 0.83; },
        start: function (t) { return t >= 0.715 ? 'seatO' : 'mingleO'; },
        spots: spots({
          mingleO: { x: 9.6, y: 1.95, face: 'up', act: 'Admiring the carved mantel', wait: [4000, 6000] },
          seatO: { x: 5.1, y: 3.1, z: 5, face: 'down', anim: 'sit', act: 'Dining at the royal table', wait: [4000, 6000] }
        }),
        edges: edges({ mingleO: ['back2'], seatO: ['back'] }),
        next: function (at, t) { return t >= 0.715 ? 'seatO' : 'mingleO'; },
        lines: { mingleO: ['That griffin is smugger every year.'], sit: ['Barnaby, the salt. No, the other salt.', 'Quite the cake. I would not touch it.'], click: ['Lady Orsolya Vane. I know everyone. Everyone knows I know.', 'The court is delightful, once you stop listening to it.'], arrive: ['Am I late? I am fashionably late.'], leave: ['Ta, ta. Do not let the jester near the pudding.'] }
      },
      {
        name: 'Lord Dunmore Pike', role: 'Lord of the Court', look: DUNMORE, leaveAct: 'Bowing out with a flourish', awayAct: 'Out hunting for a very elusive pheasant',
        present: function (t) { return t >= 0.66 && t < 0.83; },
        start: function (t) { return t >= 0.715 ? 'seatD' : 'mingleD'; },
        spots: spots({
          mingleD: { x: 6.6, y: 5.0, face: 'up', act: 'Inspecting the roast with great interest', wait: [4000, 6000] },
          seatD: { x: 9.6, y: 3.1, z: 5, face: 'down', anim: 'sit', act: 'Dining at the royal table', wait: [4000, 6000] }
        }),
        edges: edges({ mingleD: ['aisleF'], seatD: ['back2'] }),
        next: function (at, t) { return t >= 0.715 ? 'seatD' : 'mingleD'; },
        lines: { mingleD: ['That is a three-pheasant roast, if I am any judge.'], sit: ['I once ate a whole boar. The boar started it.', 'Pass the pie. The pie and I have an understanding.'], click: ['Dunmore Pike! Hunter, hero, hedge-trimmer. In that order.', 'Have I told you about the boar?'], arrive: ['Is that roast I smell?'], leave: ['Farewell! I am off to chase something. Anything.'] }
      },
      {
        name: 'Countess Hesper Quill', role: 'Dowager Countess', look: HESPER, leaveAct: 'Leaning on her cane toward the door', awayAct: 'Asleep in her tower rooms',
        present: function (t) { return t >= 0.66 && t < 0.83; },
        start: function (t) { return t >= 0.715 ? 'seatH' : 'mingleH'; },
        spots: spots({
          mingleH: { x: 2.7, y: 2.7, face: 'left', act: 'Complaining about the draught', wait: [4000, 6000] },
          seatH: { x: 6.2, y: 3.1, z: 5, face: 'down', anim: 'sit', act: 'Dining at the royal table', wait: [4000, 6000] }
        }),
        edges: edges({ mingleH: ['runnerN'], seatH: ['back'] }),
        next: function (at, t) { return t >= 0.715 ? 'seatH' : 'mingleH'; },
        lines: { mingleH: ['There is a draught. There has been one since my wedding.'], sit: ['In my day, soup had more soup in it.', 'Pip, if you juggle near me, I shall use the cane.'], click: ['Hesper Quill, dear. I remember the Queen\'s grandmother. Dreadful posture.', 'Speak up, dear! The jester has made me deaf in one ear.'], arrive: ['Well. Here I am. Do not all rush at once.'], leave: ['Good night. Tell the cook the gravy was almost good.'] }
      },
      {
        name: 'Pim Alder', role: 'Scullery Boy', look: PIMH, leaveAct: 'Hauling empty platters back to the kitchen', awayAct: 'Scrubbing pots in the kitchen',
        present: function (t) { return t >= 0.7 && t < 0.8; },
        doorFx: function (sc) { sc.kdoorT = 1600; },
        start: function () { return 'kn'; },
        spots: spots({
          door: { x: 0.55, y: 1.25, face: 'left' }, kn: { x: 0.6, y: 2.5, face: 'left', act: 'Fetching the next platter', wait: [900, 1300] },
          platA: { x: 10.6, y: 2.5, face: 'down', act: 'Setting down the platters', wait: [2200, 3000] }, platB: { x: 5.3, y: 2.5, face: 'down', act: 'Setting down the platters', wait: [2200, 3000] }
        }),
        edges: (function () { var e = edges({ kn: ['door', 'runnerN'], platA: ['back2'], platB: ['back'] }); e.door = ['kn']; e.entry = e.entry.filter(function (n) { return n !== 'door'; }); return e; })(),
        next: function (at) { if (at === 'platA' || at === 'platB') return 'kn'; return Math.random() < 0.5 ? 'platA' : 'platB'; },
        lines: { platA: ['Platter! Hot! Coming through!', 'Mistress Crumb says: eat it while it is hot.'], platB: ['One roast, one pie, one very nervous boy.'], kn: ['Back in a flash!'], click: ['Pim Alder, scullery. I carry things. Heavy things. Hot things.', 'Do not ask what is in the pie. I was told not to look.', 'Mistress Crumb is terrifying. Also wonderful. Mostly terrifying.'], arrive: ['Supper! Supper! Make way!'], leave: ['Back to the pots...'] }
      }
    ]
  });
  GW.Interior.EGGS.push(
    { id: 'another-castle-note', room: 'royal', label: 'A note with a red wax seal pinned to the empty chair beside the throne: "Sorry! The princess is visiting another castle this week."' },
    { id: 'suspicious-cake', room: 'royal', label: 'A perfect pink-and-chocolate layered cake with one candle and a tiny flag reading "Totally real." It is extremely real. Probably.' }
  );
})();
