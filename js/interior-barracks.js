/* Griffinwood Village - js/interior-barracks.js (v10)
 * The Barracks of the Griffinwood Watch, behind the barred door on the castle front (GW.Buildings.BARRACKS). No village zone of its
 * own: js/buildings.js opens it with GW.Interior.go('barracks'). Registers with GW.Interior.addRoom(); load after js/interior.js.
 * People: Sergeant Gruff Ironside (drill sergeant, barks orders), recruits Wynn and Tamsy (spar, whack the straw dummies, polish
 * armour, eat; asleep in their bunks at night with zzz), and Ser Bram drilling them while GW.Activities.inBarracks() lists
 * 'knight' (fallback: GW.Activities.describe('knight') mentions the barracks inside, else t 0.36-0.44).
 * Props: bunks, weapon racks, straw dummies, armour stands, a mess table, a map table with tokens, a notice board, and a heavy
 * heavy trapdoor to the dungeon (v11: a tap lifts the hatch with a creak and descends with GW.Interior.go('dungeon'); the dungeon's stair
 * leads back up here. If the dungeon room is not loaded it stays "Locked. Something below is snoring.").
 * All art, characters and jokes are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 12, ny: 8, wh: 104 }, PLUM = '#5a2a6a', PLUMD = '#3e1a4a', PLUMH = '#7a4a8a';
  var WIN = { u0: 124, w: 28, v0: 40, h: 44 }, DU = 96, TH = 15, MH = 16;
  var TABLE = [3.2, 4.45, 6.8, 5.15], MAPT = [8.0, 5.0, 9.6, 6.1], TRAP = [10.05, 6.05, 11.45, 7.35];
  var BUNKS = [[0.3, 2.3], [2.75, 4.75]], BX = 1.05;
  function awakeHours(t) { return t >= 0.22 && t < 0.88; }

  // ------------------------------------------------------------------ small helpers
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(40,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function wallBlit(g, wall, a0, out, z0, cv) {
    var w = cv.width, h = cv.height, p0 = wall === 'R' ? P(a0, out, z0) : P(out, a0, z0), k;
    for (k = 0; k < w; k++) {
      if (wall === 'R') g.drawImage(cv, k, 0, 1, h, p0[0] + k, p0[1] + Math.floor(k / 2) - h, 1, h);
      else g.drawImage(cv, k, 0, 1, h, p0[0] - (w - 1) + k, p0[1] + Math.floor((w - 1 - k) / 2) - h, 1, h);
    }
    return { x: wall === 'R' ? p0[0] : p0[0] - (w - 1), y: Math.min(p0[1], p0[1] + Math.floor((w - 1) / 2)) - h, w: w, h: h + Math.floor(w / 2) };
  }
  function archTop(win, k) { var r = win.w / 2, dx = k + 0.5 - r; return win.v0 + win.h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); }
  function rectOf(pts) { var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
  // a little pixel font for the plaques and the notice
  var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], K: ['101', '110', '100', '110', '101'], N: ['101', '111', '111', '111', '101'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], W: ['101', '101', '111', '111', '101'], '!': ['010', '010', '010', '000', '010'] };
  function text(g, s, x, y, col) { s.split('').forEach(function (ch, i) { var f = FONT[ch]; if (!f) return; f.forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') R(g, x + i * 4 + xx, y + yy, 1, 1, col); }); }); }

  // ------------------------------------------------------------------ props
  function weaponRack() {            // spears, swords and round shields on a timber rack (wall space canvas)
    var T = cvs(44, 62), g = T.g, i;
    R(g, 0, 52, 44, 4, WOODD); R(g, 0, 52, 44, 1, WOODH); R(g, 0, 22, 44, 3, WOODD); R(g, 0, 22, 44, 1, WOODH); R(g, 1, 4, 3, 58, WOODD); R(g, 40, 4, 3, 58, WOODD);
    for (i = 0; i < 5; i++) { var x = 6 + i * 4; R(g, x, 4, 1, 52, i & 1 ? '#7a4c30' : '#9a6a40'); R(g, x - 1, 1, 3, 4, '#c8ccd8'); R(g, x, 0, 1, 1, '#e8ecf4'); R(g, x - 1, 5, 3, 1, IRON[2]); }   // spears
    for (i = 0; i < 2; i++) { var sx = 28 + i * 6; R(g, sx, 28, 2, 22, '#d8dce6'); R(g, sx, 28, 1, 22, '#f0f4fa'); R(g, sx - 2, 48, 6, 2, GOLDD); R(g, sx, 50, 2, 5, '#5e3a26'); R(g, sx, 55, 2, 2, GOLD); }   // swords hilt-down
    [[30, 10], [12, 32]].forEach(function (c, j) { ell(g, c[0], c[1], 7, 7, OUT); ell(g, c[0], c[1], 6, 6, j ? '#3f6a8a' : PLUM); ell(g, c[0], c[1], 4, 4, j ? '#4f7a9a' : PLUMH); R(g, c[0] - 1, c[1] - 1, 3, 3, GOLD); R(g, c[0] - 6, c[1], 12, 1, GOLDD); R(g, c[0], c[1] - 6, 1, 12, GOLDD); });
    return T.c;
  }
  function noticeBoard() {           // cork board with pinned notes; the big one is the dungeon notice
    var T = cvs(30, 26), g = T.g;
    R(g, 0, 0, 30, 26, WOODD); R(g, 1, 1, 28, 24, '#b88a5a'); for (var i = 0; i < 40; i++) R(g, 2 + (i * 7) % 26, 2 + (i * 11) % 22, 1, 1, '#a07448');
    R(g, 3, 3, 15, 13, '#f6ecd0'); R(g, 3, 3, 15, 1, '#fff8e8'); R(g, 10, 2, 2, 2, '#c8403a');
    for (var l = 0; l < 4; l++) R(g, 5, 6 + l * 2, l === 1 ? 9 : 11, 1, l === 0 ? '#a8283a' : '#5a4a3a');
    R(g, 20, 4, 7, 8, '#e8e0c8'); R(g, 23, 3, 1, 2, '#3f7a9a'); R(g, 21, 6, 5, 1, '#6a5a4a'); R(g, 21, 8, 4, 1, '#6a5a4a');
    R(g, 5, 18, 9, 6, '#f0d8a0'); R(g, 9, 17, 1, 2, '#3f9a5a'); R(g, 6, 20, 7, 1, '#6a5a4a');
    R(g, 17, 15, 10, 8, '#f6ecd0'); R(g, 21, 14, 2, 2, GOLD); R(g, 18, 17, 2, 2, '#a8283a'); R(g, 21, 18, 4, 1, '#6a5a4a'); R(g, 21, 20, 3, 1, '#6a5a4a');
    return T.c;
  }
  function banner() {
    var T = cvs(20, 40), g = T.g, i;
    R(g, 0, 0, 20, 2, WOODD); R(g, 1, 2, 18, 32, PLUM); R(g, 1, 2, 1, 32, PLUMH); R(g, 18, 2, 1, 32, PLUMD);
    for (i = 0; i < 18; i += 2) { R(g, 1 + i, 34, 2, 2 + ((i >> 1) & 1) * 2, PLUM); }
    R(g, 2, 4, 16, 1, GOLD); R(g, 2, 32, 16, 1, GOLD);
    // the Watch's badge: a tower with a gold feather crossed over it (original)
    R(g, 6, 13, 8, 13, '#e8e0d0'); R(g, 6, 11, 2, 2, '#e8e0d0'); R(g, 9, 11, 2, 2, '#e8e0d0'); R(g, 12, 11, 2, 2, '#e8e0d0'); R(g, 9, 20, 2, 6, PLUMD); R(g, 8, 15, 4, 2, PLUMD);
    for (i = 0; i < 14; i++) { R(g, 4 + i, 27 - i, 1, 1, GOLDH); if (i > 2 && i < 12) R(g, 5 + i, 27 - i, 1, 1, GOLD); }
    return T.c;
  }
  function dummy(g, ix, iy, tilt) {  // straw dummy on a post with a crossbar, a sack head and a painted target
    var c = P(ix, iy, 0); shadowOn(g, ix, iy, 9, 3);
    R(g, c[0] - 4, c[1] - 2, 9, 3, WOODD); R(g, c[0] - 1, c[1] - 34, 3, 33, WOODD); R(g, c[0], c[1] - 34, 1, 33, WOOD);
    R(g, c[0] - 9, c[1] - 30, 19, 3, WOODD); R(g, c[0] - 9, c[1] - 30, 19, 1, WOODH);
    ell(g, c[0] + tilt, c[1] - 24, 6, 9, OUT); ell(g, c[0] + tilt, c[1] - 24, 5, 8, '#d8b050');
    for (var k = 0; k < 14; k++) R(g, c[0] + tilt - 4 + (k * 3) % 9, c[1] - 31 + (k * 5) % 15, 1, 2, k & 1 ? '#c09840' : '#f0d070');
    R(g, c[0] + tilt - 5, c[1] - 26, 11, 2, '#8a5a34');                                              // rope belt
    ell(g, c[0] + tilt, c[1] - 22, 3, 3, '#f4ead0'); ell(g, c[0] + tilt, c[1] - 22, 2, 2, '#c8403a'); R(g, c[0] + tilt, c[1] - 22, 1, 1, '#f4ead0');
    ell(g, c[0] + tilt, c[1] - 38, 5, 5, OUT); ell(g, c[0] + tilt, c[1] - 38, 4, 4, '#c8b890'); R(g, c[0] + tilt - 2, c[1] - 39, 1, 1, '#3a2a2a'); R(g, c[0] + tilt + 2, c[1] - 39, 1, 1, '#3a2a2a'); R(g, c[0] + tilt - 1, c[1] - 36, 3, 1, '#3a2a2a');
    R(g, c[0] + tilt - 3, c[1] - 43, 7, 1, '#a8a8b8'); R(g, c[0] + tilt - 2, c[1] - 44, 5, 1, '#c8c8d8');                       // a dented pot helmet
    return c;
  }
  function armourStand(g, ix, iy, col) {
    var c = P(ix, iy, 0); shadowOn(g, ix, iy, 9, 3);
    R(g, c[0] - 6, c[1] - 2, 13, 3, WOODD); R(g, c[0], c[1] - 30, 1, 28, WOODD);
    R(g, c[0] - 7, c[1] - 30, 15, 13, OUT); R(g, c[0] - 6, c[1] - 29, 13, 11, '#a8b0c4'); R(g, c[0] - 6, c[1] - 29, 3, 11, '#c8d0e0'); R(g, c[0] + 4, c[1] - 29, 3, 11, '#7f8ba3');   // breastplate
    R(g, c[0] - 9, c[1] - 31, 5, 4, '#8a92a8'); R(g, c[0] + 5, c[1] - 31, 5, 4, '#8a92a8');                                                                                     // pauldrons
    R(g, c[0] - 5, c[1] - 18, 11, 6, col); R(g, c[0] - 5, c[1] - 18, 11, 1, mix(col, '#ffffff', 0.3)); R(g, c[0] - 1, c[1] - 26, 3, 3, GOLD);                                    // tabard skirt, badge
    ell(g, c[0], c[1] - 35, 5, 5, OUT); ell(g, c[0], c[1] - 35, 4, 4, '#b4bfd0'); R(g, c[0] - 3, c[1] - 35, 7, 1, '#3a3a4a'); R(g, c[0] - 2, c[1] - 38, 2, 2, '#e6eef6');   // helm with a visor slit
    return c;
  }
  function footlocker(g, ix, iy) { box(g, ix - 0.25, iy - 0.3, ix + 0.25, iy + 0.3, 0, 8, '#9a6a40', '#7a4c2a', '#5e3a26'); var p = P(ix + 0.25, iy, 5); R(g, p[0] - 1, p[1] - 2, 2, 3, GOLD); var q = P(ix - 0.25, iy + 0.3, 8), r = P(ix + 0.25, iy + 0.3, 8); line(g, q[0], q[1], r[0], r[1], IRON[1]); }

  // ------------------------------------------------------------------ the room
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY;
    var FLAG = ['#8e8a90', '#9c96a0', '#827e88', '#a8a2aa'];
    var K = L.roomKit({
      seed: 3131, noWindow: true, door: { u0: DU },
      wains: { base: '#4a3a3e', panel: '#5a4a4e', hi: '#7a6a6e', lo: '#2e2428', rail: '#6e5a50', mid: '#3e3034' },
      plaster: [['#d8d0c4', '#ccc2b4', '#b8ac9c'], ['#c4baac', '#b8ac9c', '#a49888']],
      floorFn: function (ix, iy, x, y) {
        if (ix > 8.2 && iy < 4.1) {                         // the training corner: packed sand with scuffs
          var s = mix('#c8a878', '#b89868', (((x * 7 + y * 3) % 13) / 13)); if (((x * 5 + y * 11) % 17) === 0) s = '#a88858'; if (((x + y * 2) % 23) === 0) s = '#d8c090';
          if (ix < 8.4 || iy > 3.9) s = '#7a6a5a'; return s;
        }
        var row = Math.floor(iy / 0.9), off = (row & 1) ? 0.6 : 0, col = Math.floor((ix + off) / 1.2), fu = (ix + off) / 1.2 - col, fv = iy / 0.9 - row;
        var c = mix(FLAG[(row * 3 + col) & 3], '#6e6870', (((row * 31 + col * 17) % 11) / 11) * 0.25);
        if (fu < 0.04 || fv < 0.06) return '#4e4850';
        if (fv > 0.9 || fu > 0.95) c = mix(c, '#4e4850', 0.35); if (fu < 0.12 && fv < 0.45) c = mix(c, '#ffffff', 0.1);
        if (((x * 13 + y * 7) % 29) === 0) c = mix(c, '#3a3440', 0.3);
        if (iy > 6.0 && iy < 7.4 && ix > 0.4 && ix < 3.0) c = mix(c, '#6a4a3a', 0.18);          // a worn path from the door
        return c;
      },
      decor: function (WR, WL) {
        // the barred window on the right wall
        for (var k = -3; k < WIN.w + 3; k++) { var top = archTop({ w: WIN.w + 6, v0: WIN.v0 - 3, h: WIN.h + 6 }, k + 3); WR.F(WIN.u0 + k, WIN.v0 - 3, 1, Math.round(top - WIN.v0 + 3), WR.D(k % 5 === 0 ? '#b8b0a8' : '#a49c94')); }
        for (k = 0; k < WIN.w; k++) { var tp = archTop(WIN, k); WR.F(WIN.u0 + k, WIN.v0, 1, Math.round(tp - WIN.v0), '#141228'); }
        WR.F(WIN.u0 - 4, WIN.v0 - 4, WIN.w + 8, 4, WR.D('#c8c0b8')); WR.F(WIN.u0 - 4, WIN.v0 - 4, WIN.w + 8, 1, WR.D('#e4dcd4'));
        // a stone surround and iron studs for the yard door
        for (k = -3; k < 27; k++) { var t2 = archTop({ w: 30, v0: 0, h: 51 }, k + 3), inner = (k >= 0 && k < 24) ? Math.round(archTop({ w: 24, v0: 0, h: 48 }, k)) : 0; WL.F(DU + k, inner, 1, Math.max(0, Math.round(t2) - inner), WL.D(k % 6 === 0 ? '#b8b0a8' : '#a49c94')); }
        for (var sy = 6; sy < 44; sy += 8) for (var sx = DU + 4; sx < DU + 22; sx += 6) WL.F(sx, sy, 1, 1, WL.D('#2a2a34'));
        // stone pillars between the panels (heavier than the cottage posts)
        [0, 80, 112, 186].forEach(function (u) { WR.F(u, 27, 5, WH - 34, WR.D('#9a9088')); WR.F(u, 27, 1, WH - 34, WR.D('#b8b0a8')); });
        [0, 64, 124].forEach(function (u) { WL.F(u, 27, 4, WH - 34, WL.D('#9a9088')); });
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k;
    var add = function (s) { art.statics.push(s); return s; }, rs = rng(77);
    // ---- right wall: weapon rack, notice board, banner, shields over the training corner
    var wr = wallBlit(g, 'R', 1.5, 0.04, 2, weaponRack());
    add({ x: wr.x, y: wr.y, w: wr.w, h: wr.h, texts: ['The weapon rack: five spears, two swords, two shields, and a label: "IF YOU BREAK IT, YOU POLISH IT."', 'Every blade is blunt. Sergeant Ironside says recruits earn sharp things. Nobody has earned one yet.', 'A spear with a tiny dent. Wynn says it was like that already. It was not.'] });
    var nb = wallBlit(g, 'R', 4.9, 0.03, 40, noticeBoard());
    add({ x: nb.x, y: nb.y, w: nb.w, h: nb.h, kind: 'parch', texts: ['The notice board. In big red letters: "Next week: dungeon duty. Bring a torch."', 'Under it, smaller: "Also bring a spare torch. Also a sandwich. Do NOT feed what lives down there."', 'Duty roster: Wynn, mops. Tamsy, mops. Wynn again, also mops. (Somebody has drawn a crying face.)'] });
    var bn = wallBlit(g, 'L', 4.95, 0.03, 60, banner()); add({ x: bn.x, y: bn.y, w: bn.w, h: bn.h, text: 'The banner of the Griffinwood Watch: a white tower and a golden feather. "Ever watchful. Mostly awake."' });
    // shields above the training corner
    var SH = cvs(40, 18), sg2 = SH.g; [[8, 9, '#a8283a'], [20, 9, '#3f6a8a'], [32, 9, '#3f7a4a']].forEach(function (s) { ell(sg2, s[0], s[1], 7, 8, OUT); ell(sg2, s[0], s[1], 6, 7, s[2]); R(sg2, s[0] - 1, s[1] - 1, 3, 3, GOLD); R(sg2, s[0] - 5, s[1] - 5, 2, 2, mix(s[2], '#ffffff', 0.35)); });
    var shp = wallBlit(g, 'R', 10.1, 0.03, 52, SH.c); add({ x: shp.x, y: shp.y, w: shp.w, h: shp.h, text: 'Practice shields, one per recruit and one for the Sergeant, which nobody has ever seen him need.' });
    // ---- left wall: bunks (own layer), footlockers, armour stands by the door
    var BK = layer(), bq = BK.g;
    function bunk(y0, y1, blanket, upper) {
      var x0 = 0.05, x1 = BX;
      shadowOn(bq, (x0 + x1) / 2 + 0.1, (y0 + y1) / 2 + 0.1, 20, 7, 0.25);
      [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(function (p, j) { var a = P(p[0], p[1], 0), b = P(p[0], p[1], 58); R(bq, a[0] - 1, b[1], 3, a[1] - b[1], OUT); R(bq, a[0], b[1], 1, a[1] - b[1], j & 1 ? WOOD : WOODD); });
      [8, 36].forEach(function (z, lvl) {
        box(bq, x0, y0, x1, y1, z, z + 3, WOODD, WOOD, WOODD);
        box(bq, x0 + 0.04, y0 + 0.04, x1 - 0.04, y1 - 0.04, z + 3, z + 6, '#e8e0cc', '#c8c0ac', '#b8b09c');                     // mattress (ticking)
        for (var q = 0; q < 6; q++) { var a = P(x0 + 0.1 + q * 0.16, y0 + 0.05, z + 6), b = P(x0 + 0.1 + q * 0.16, y1 - 0.05, z + 6); line(bq, a[0], a[1], b[0], b[1], '#d8d0bc'); }
        var bc = lvl ? upper : blanket;
        box(bq, x0 + 0.03, y0 + 0.62, x1 - 0.03, y1 - 0.03, z + 6, z + 8, bc, mix(bc, '#000000', 0.2), mix(bc, '#000000', 0.32));      // blanket
        var stp = P(x0 + 0.5, y0 + 0.9, z + 8), stq = P(x0 + 0.5, y1 - 0.2, z + 8); line(bq, stp[0], stp[1], stq[0], stq[1], mix(bc, '#ffffff', 0.25));
        box(bq, x0 + 0.12, y0 + 0.1, x1 - 0.12, y0 + 0.5, z + 6, z + 9, '#f6f2ea', '#dcd6c8', '#c8c2b4');                          // pillow
        var r0 = P(x1, y0, z + 14), r1 = P(x1, y1, z + 14); line(bq, r0[0], r0[1], r1[0], r1[1], WOODD); line(bq, r0[0], r0[1] + 1, r1[0], r1[1] + 1, WOODH);   // side rail
      });
      // ladder at the foot
      for (k = 0; k < 5; k++) { var a2 = P(x1, y1 - 0.1, 12 + k * 7), b2 = P(x1, y1 - 0.45, 12 + k * 7); line(bq, a2[0], a2[1], b2[0], b2[1], WOODH); }
    }
    bunk(BUNKS[0][0], BUNKS[0][1], '#6a4a7a', '#7a6a5a'); bunk(BUNKS[1][0], BUNKS[1][1], '#4a6a8a', '#6a7a5a');
    footlocker(bq, 1.55, 1.85); footlocker(bq, 1.55, 4.3);
    art.bunkLayer = BK.c;
    add({ x: P(0, 4.75, 0)[0] - 4, y: P(0, 0.3, 64)[1], w: P(BX, 0.3, 0)[0] - P(0, 4.75, 0)[0] + 8, h: P(BX, 4.75, 0)[1] - P(0, 0.3, 64)[1], texts: ['Bunks, made with corners tight enough to bounce a coin. The Sergeant checks. With a coin.', 'Top bunk: "WYNN SNORES". Bottom bunk: "NO I DON\'T". Both in the same handwriting.', 'A footlocker: spare socks, a letter from home, and a very squashed cake.'] });
    // pillow points for the sleepers
    art.pillows = BUNKS.map(function (b) { return P(0.55, b[0] + 0.32, 17); });
    armourStand(g, 0.55, 5.45, '#5a2a6a');
    var ar = P(0.55, 5.45, 0); add({ x: ar[0] - 10, y: ar[1] - 42, w: 20, h: 44, texts: ['Polished armour, ready for inspection. You can see the Sergeant\'s frown in it from across the room.', 'The armour stand wears the Watch tabard better than either recruit. Tamsy has said so. Wynn has not forgiven her.'] });
    var as2 = armourStand(g, 6.85, 0.55, '#3f6a8a'); add({ x: as2[0] - 10, y: as2[1] - 42, w: 20, h: 44, text: 'Sergeant Ironside\'s own armour. The dents each have a story. He will tell you all of them. Twice.' });
    // ---- the training corner: dummies, a practice-sword barrel
    var d1 = dummy(g, 10.6, 0.65, 0), d2 = dummy(g, 11.5, 2.1, 1);
    art.dummies = [d1, d2];
    [d1, d2].forEach(function (d) { add({ x: d[0] - 10, y: d[1] - 46, w: 20, h: 48, id: 'dummy', fn: function (sc) { sc.whack(d); }, texts: ['Thwack! The dummy takes it bravely. It has been doing so for years.', 'The dummy\'s name is Sir Stuffing. He has never lost a fight he did not start.', 'Whump. A puff of straw. Somewhere, the Sergeant nods approvingly.'] }); });
    var br = P(8.75, 0.55, 0); shadowOn(g, 8.75, 0.58, 10, 4); ell(g, br[0], br[1] - 7, 8, 4, OUT); R(g, br[0] - 8, br[1] - 18, 17, 12, OUT); R(g, br[0] - 7, br[1] - 18, 15, 12, '#8a5a34'); for (k = -6; k < 8; k += 3) R(g, br[0] + k, br[1] - 18, 1, 12, '#6e4426'); R(g, br[0] - 8, br[1] - 15, 17, 2, IRON[1]); R(g, br[0] - 8, br[1] - 9, 17, 2, IRON[1]); ell(g, br[0], br[1] - 18, 7, 3, '#5e3a26');
    for (k = 0; k < 5; k++) { var sx2 = br[0] - 5 + k * 2 + (k & 1); line(g, sx2, br[1] - 19, sx2 + (k - 2), br[1] - 34 + (k & 1) * 2, k & 1 ? '#c8955f' : '#b07a48'); R(g, sx2 - 1 + Math.round((k - 2) * 0.4), br[1] - 24, 3, 1, '#5e3a26'); }
    add({ x: br[0] - 10, y: br[1] - 36, w: 20, h: 38, text: 'A barrel of wooden practice swords. They are all slightly bent from being swung at Sir Stuffing.' });
    // ---- a brazier between the rack and the bunks (warmth and night light)
    var bz = P(4.9, 1.55, 0); shadowOn(g, 4.9, 1.58, 10, 4); [[-6, 0], [6, 0], [0, 3]].forEach(function (o) { line(g, bz[0] + o[0], bz[1] + o[1], bz[0] + o[0] * 0.4, bz[1] - 14, IRON[2]); });
    ell(g, bz[0], bz[1] - 16, 9, 4, OUT); ell(g, bz[0], bz[1] - 16, 8, 3, IRON[1]); ell(g, bz[0], bz[1] - 17, 7, 2, '#3a2020'); for (k = 0; k < 6; k++) R(g, bz[0] - 5 + k * 2, bz[1] - 18 + (k & 1), 2, 1, k & 1 ? '#e8582a' : '#ffb030');
    art.brazier = [bz[0], bz[1] - 17]; halo(gg, bz[0], bz[1] - 22, 44, '#ff9a40', 0.55); halo(gg, bz[0], bz[1] - 20, 20, '#ffd070', 0.45);
    add({ x: bz[0] - 10, y: bz[1] - 30, w: 20, h: 32, fn: function (sc) { sc.burst(art.brazier[0], art.brazier[1] - 4, 'gwi-ember', 10, null, 30); }, texts: ['The brazier. Recruits warm their hands here and tell each other the Sergeant was a recruit once. Nobody believes it.', 'Snap. A chestnut someone hid in the coals goes off like a tiny cannon.'] });
    // ---- floor: the heavy trapdoor to the future dungeon
    var t0 = TRAP, tp0 = P(t0[0], t0[1], 0), tp1 = P(t0[2], t0[1], 0), tp2 = P(t0[2], t0[3], 0), tp3 = P(t0[0], t0[3], 0);
    poly(g, [[tp0[0], tp0[1] - 1], [tp1[0] + 2, tp1[1]], [tp2[0], tp2[1] + 2], [tp3[0] - 2, tp3[1]]], '#2a2228');                                   // a stone rim
    poly(g, [P(t0[0] + 0.08, t0[1] + 0.08, 0), P(t0[2] - 0.08, t0[1] + 0.08, 0), P(t0[2] - 0.08, t0[3] - 0.08, 0), P(t0[0] + 0.08, t0[3] - 0.08, 0)], '#6e4a30');
    for (k = 1; k < 6; k++) { var a3 = P(t0[0] + 0.08 + k * (t0[2] - t0[0] - 0.16) / 6, t0[1] + 0.08, 0), b3 = P(t0[0] + 0.08 + k * (t0[2] - t0[0] - 0.16) / 6, t0[3] - 0.08, 0); line(g, a3[0], a3[1], b3[0], b3[1], '#4a2e1e'); }
    [0.3, 0.7].forEach(function (f) { var yy = t0[1] + (t0[3] - t0[1]) * f, a = P(t0[0] + 0.05, yy, 0), b = P(t0[2] - 0.05, yy, 0); line(g, a[0], a[1], b[0], b[1], IRON[2]); line(g, a[0], a[1] - 1, b[0], b[1] - 1, IRON[0]); for (var q = 0; q < 4; q++) { var s = P(t0[0] + 0.2 + q * 0.33, yy, 0); R(g, s[0], s[1] - 1, 1, 1, '#c8ccd8'); } });
    var ch0 = P(t0[0] - 0.15, (t0[1] + t0[3]) / 2, 0), ch1 = P(t0[2] + 0.15, (t0[1] + t0[3]) / 2, 0);                                            // a chain across, big padlock
    for (k = 0; k <= 12; k++) { var cx = Math.round(ch0[0] + (ch1[0] - ch0[0]) * k / 12), cy = Math.round(ch0[1] + (ch1[1] - ch0[1]) * k / 12 + Math.sin(k / 12 * Math.PI) * 3); R(g, cx - 1, cy - 1, 3, 2, OUT); R(g, cx - 1 + (k & 1), cy - 1, 2, 1, k & 1 ? IRON[0] : '#a8b0c4'); }
    [ch0, ch1].forEach(function (p) { R(g, p[0] - 2, p[1] - 3, 5, 4, OUT); R(g, p[0] - 1, p[1] - 2, 3, 2, IRON[1]); });
    var lk = P((t0[0] + t0[2]) / 2, (t0[1] + t0[3]) / 2, 0); R(g, lk[0] - 4, lk[1] - 3, 9, 9, OUT); R(g, lk[0] - 3, lk[1] - 2, 7, 7, GOLDD); R(g, lk[0] - 3, lk[1] - 2, 7, 1, GOLD); R(g, lk[0], lk[1], 1, 3, '#3a2a1a');
    R(g, lk[0] - 3, lk[1] - 7, 7, 5, OUT); R(g, lk[0] - 2, lk[1] - 6, 5, 4, IRON[0]); R(g, lk[0] - 1, lk[1] - 5, 3, 3, OUT);
    art.trap = { c: lk, crack: P(t0[2] - 0.15, t0[3] - 0.25, 0) };
    // v11: the hatch thrown open (own layer, shown for a moment while the stair descent begins): a dark shaft with steps and the lid up on its hinges
    var TO = layer(), to = TO.g, hx0 = t0[0] + 0.08, hx1 = t0[2] - 0.08, hy0 = t0[1] + 0.08, hy1 = t0[3] - 0.08;
    poly(to, [[tp0[0], tp0[1] - 1], [tp1[0] + 2, tp1[1]], [tp2[0], tp2[1] + 2], [tp3[0] - 2, tp3[1]]], '#2a2228');
    poly(to, [P(hx0, hy0, 0), P(hx1, hy0, 0), P(hx1, hy1, 0), P(hx0, hy1, 0)], '#0e0912');
    for (k = 0; k < 6; k++) {
      var sx0 = hx0 + 0.08 + k * (hx1 - hx0 - 0.16) / 6, sx1 = sx0 + (hx1 - hx0 - 0.16) / 6 - 0.04;
      poly(to, [P(sx0, hy0 + 0.06, 0), P(sx1, hy0 + 0.06, 0), P(sx1, hy1 - 0.06, 0), P(sx0, hy1 - 0.06, 0)], k === 5 ? '#a8683a' : mix('#9a8a94', '#1c1424', k / 5));
      poly(to, [P(sx1 - 0.05, hy0 + 0.06, 0), P(sx1, hy0 + 0.06, 0), P(sx1, hy1 - 0.06, 0), P(sx1 - 0.05, hy1 - 0.06, 0)], mix('#3a2a3a', '#0c0810', k / 5));
    }
    var lidz = 30;
    poly(to, [P(t0[0], t0[1], 0), P(t0[2], t0[1], 0), P(t0[2], t0[1], lidz), P(t0[0], t0[1], lidz)], '#5a3a26');
    for (k = 1; k < 6; k++) { var la = P(t0[0] + k * (t0[2] - t0[0]) / 6, t0[1], 0), lb = P(t0[0] + k * (t0[2] - t0[0]) / 6, t0[1], lidz); line(to, la[0], la[1], lb[0], lb[1], '#3e2616'); }
    [8, 22].forEach(function (z) { var a = P(t0[0], t0[1], z), b = P(t0[2], t0[1], z); line(to, a[0], a[1], b[0], b[1], IRON[2]); line(to, a[0], a[1] - 1, b[0], b[1] - 1, IRON[0]); });
    var lt0 = P(t0[0], t0[1], lidz), lt1 = P(t0[2], t0[1], lidz); line(to, lt0[0], lt0[1], lt1[0], lt1[1], WOODH);
    var cl = P(t0[2] + 0.3, t0[3] + 0.15, 0); R(to, cl[0] - 3, cl[1] - 4, 7, 5, OUT); R(to, cl[0] - 2, cl[1] - 3, 5, 3, GOLDD); R(to, cl[0] - 1, cl[1] - 7, 4, 3, IRON[0]);   // the padlock, dropped open
    art.trapOpen = TO.c;
    // a plaque on a post beside it
    var pp = P(t0[2] + 0.25, t0[1] - 0.05, 0); R(g, pp[0] - 1, pp[1] - 26, 3, 26, WOODD); R(g, pp[0] - 14, pp[1] - 34, 29, 11, OUT); R(g, pp[0] - 13, pp[1] - 33, 27, 9, '#e8d8b0'); text(g, 'DUNGEON', pp[0] - 13, pp[1] - 32, '#a8283a');
    R(g, pp[0] - 12, pp[1] - 26, 25, 1, '#8a6a4a');
    art.statics.unshift({ id: 'trapdoor', x: Math.min(tp3[0], tp0[0]) - 4, y: pp[1] - 36, w: tp1[0] - tp3[0] + 14, h: tp2[1] - pp[1] + 38, stop: true, fn: function (sc) { sc.descend(); } });
    // ---- the mess table (own layer) with benches, bowls and mugs
    var MT = layer(), q = MT.g, T = TABLE;
    shadowOn(q, (T[0] + T[2]) / 2, T[3] + 0.4, 50, 9);
    [[T[1] - 0.48, T[1] - 0.22], [T[3] + 0.25, T[3] + 0.5]].forEach(function (b) { [T[0] + 0.25, T[2] - 0.25].forEach(function (lx) { box(q, lx - 0.06, b[0] + 0.04, lx + 0.06, b[1] - 0.04, 0, 8, WOODD, WOODD, WOODX); }); box(q, T[0] + 0.1, b[0], T[2] - 0.1, b[1], 8, 10, '#a8744a', '#7a4c2a', '#5e3a26'); });
    [[T[0] + 0.15, T[1] + 0.15], [T[2] - 0.15, T[1] + 0.15], [T[0] + 0.15, T[3] - 0.15], [T[2] - 0.15, T[3] - 0.15]].forEach(function (l) { box(q, l[0] - 0.08, l[1] - 0.08, l[0] + 0.08, l[1] + 0.08, 0, TH, WOOD, WOOD, WOODD); });
    box(q, T[0], T[1], T[2], T[3], TH - 3, TH, '#b88250', '#8a5a34', '#6e4426');
    for (var x = T[0] + 0.3; x < T[2]; x += 0.55) { var pl = P(x, T[1], TH), pm = P(x, T[3], TH); line(q, pl[0], pl[1], pm[0], pm[1], '#a06e40'); }
    [[3.7, 4.75], [4.7, 4.65], [5.6, 4.8], [6.3, 4.7]].forEach(function (b, j) { var p = P(b[0], b[1], TH); ell(q, p[0], p[1] - 1, 4, 2, OUT); ell(q, p[0], p[1] - 1, 3, 1, '#c8c0b0'); ell(q, p[0], p[1] - 2, 2, 1, j & 1 ? '#a86a30' : '#c8a050'); });
    [[4.2, 4.95], [5.15, 4.95], [6.0, 4.6]].forEach(function (m) { var p = P(m[0], m[1], TH); R(q, p[0] - 2, p[1] - 6, 5, 6, OUT); R(q, p[0] - 1, p[1] - 5, 3, 5, '#a8b0c4'); R(q, p[0] - 1, p[1] - 5, 1, 5, '#d8e0ec'); R(q, p[0] + 2, p[1] - 4, 2, 2, IRON[1]); });
    var lf = P(5.0, 4.75, TH); ell(q, lf[0], lf[1] - 2, 7, 3, OUT); ell(q, lf[0], lf[1] - 2, 6, 2, '#c8803a'); ell(q, lf[0], lf[1] - 3, 5, 1, '#e0a050');
    var cdl = P(3.55, 4.6, TH); R(q, cdl[0] - 2, cdl[1] - 1, 5, 2, GOLDD); R(q, cdl[0] - 1, cdl[1] - 7, 3, 6, '#fff1d8'); art.tableFlame = [cdl[0] + 0.5, cdl[1] - 7];
    art.tableLayer = MT.c;
    add(Object.assign(rectOf([P(T[0], T[3] + 0.5, 0), P(T[2], T[1], TH + 8), P(T[0], T[1], TH + 8), P(T[2], T[3] + 0.5, 0)]), { texts: ['The mess table. Porridge at dawn, stew at noon, stew at supper. On feast days: different stew.', 'Carved into the table: "W + T = BEST WATCH". Then, smaller: "SERGEANT SAYS NO CARVING."'] }));
    // ---- the map table (own layer): the castle grounds with wooden tokens
    var MP = layer(), m = MP.g, M = MAPT;
    shadowOn(m, (M[0] + M[2]) / 2, M[3] + 0.1, 26, 7);
    [[M[0] + 0.12, M[1] + 0.12], [M[2] - 0.12, M[1] + 0.12], [M[0] + 0.12, M[3] - 0.12], [M[2] - 0.12, M[3] - 0.12]].forEach(function (l) { box(m, l[0] - 0.07, l[1] - 0.07, l[0] + 0.07, l[1] + 0.07, 0, MH, WOODD, WOODD, WOODX); });
    box(m, M[0], M[1], M[2], M[3], MH - 3, MH, '#8a5a34', '#6e4426', '#5e3a26');
    poly(m, [P(M[0] + 0.1, M[1] + 0.1, MH), P(M[2] - 0.1, M[1] + 0.1, MH), P(M[2] - 0.1, M[3] - 0.1, MH), P(M[0] + 0.1, M[3] - 0.1, MH)], '#e8d8b0');
    poly(m, [P(M[0] + 0.25, M[1] + 0.5, MH), P(M[0] + 0.9, M[1] + 0.25, MH), P(M[2] - 0.2, M[1] + 0.6, MH), P(M[2] - 0.35, M[3] - 0.2, MH), P(M[0] + 0.5, M[3] - 0.25, MH)], '#a8c890');      // land
    poly(m, [P(M[0] + 0.8, M[1] + 0.7, MH), P(M[0] + 1.2, M[1] + 0.6, MH), P(M[0] + 1.25, M[1] + 0.95, MH), P(M[0] + 0.75, M[1] + 1.0, MH)], '#6aa0c8');                            // the lake
    var cs = P(M[0] + 0.45, M[1] + 0.45, MH); R(m, cs[0] - 3, cs[1] - 5, 7, 5, '#8a8490'); R(m, cs[0] - 3, cs[1] - 7, 2, 2, '#8a8490'); R(m, cs[0] + 2, cs[1] - 7, 2, 2, '#8a8490');                    // castle
    [[M[0] + 1.0, M[1] + 0.4, '#a8283a'], [M[0] + 0.6, M[3] - 0.35, '#3f6a8a'], [M[2] - 0.35, M[1] + 0.75, '#a8283a'], [M[0] + 1.3, M[3] - 0.3, GOLD]].forEach(function (tk) { var p = P(tk[0], tk[1], MH); R(m, p[0] - 1, p[1] - 4, 3, 4, OUT); R(m, p[0], p[1] - 4, 1, 3, tk[2]); R(m, p[0] - 1, p[1] - 5, 3, 1, mix(tk[2], '#ffffff', 0.3)); });
    var dg = P(M[2] - 0.45, M[3] - 0.35, MH); R(m, dg[0] - 3, dg[1] - 2, 7, 3, '#3a2a2a'); R(m, dg[0] - 1, dg[1] - 4, 3, 2, '#3a2a2a'); R(m, dg[0] + 1, dg[1] - 5, 1, 1, '#c8303a');              // a black X and a tiny red eye
    art.mapLayer = MP.c;
    add(Object.assign(rectOf([P(M[0], M[3], 0), P(M[2], M[1], MH + 6), P(M[0], M[1], MH + 6), P(M[2], M[3], 0)]), { texts: ['The map table: the castle, the lake, red tokens for the Watch and a blue one for "the jester, wherever he is".', 'A black token sits under the castle with a note: "HERE BE SNORING. (Dungeon. Next week.)"', 'Someone has moved the gold token onto the bakery. Again.'] }));
    // ---- candles, lamps
    [[DU / 16 + 1.85, 30], [DU / 16 - 0.4, 30]].forEach(function (s) { var p = P(0.08, s[0], s[1]); R(g, p[0] - 1, p[1] - 3, 3, 6, IRON[1]); R(g, p[0] - 3, p[1] + 1, 7, 2, IRON[2]); K.candle(p[0], p[1] + 1, 4, false); });
    var wl = P(4.45, 0.08, 52); R(g, wl[0] - 1, wl[1] - 3, 3, 6, IRON[1]); R(g, wl[0] - 3, wl[1] + 1, 7, 2, IRON[2]); K.candle(wl[0], wl[1] + 1, 4, false);
    var wl2 = P(9.85, 0.08, 52); R(g, wl2[0] - 1, wl2[1] - 3, 3, 6, IRON[1]); R(g, wl2[0] - 3, wl2[1] + 1, 7, 2, IRON[2]); K.candle(wl2[0], wl2[1] + 1, 4, false);
    // the window and the yard door
    var wa = P(WIN.u0 / 16, 0, WIN.v0), wb = P((WIN.u0 + WIN.w) / 16, 0, WIN.v0 + WIN.h);
    add({ x: wa[0], y: wb[1] - 4, w: wb[0] - wa[0], h: wa[1] - wb[1] + 6, kind: 'parch', fn: function (sc) { sc.say(viewLine(sc.curT), (wa[0] + wb[0]) / 2, wb[1], 'parch'); }, stop: true });
    var dr = P(0, DU / 16 + 0.75, 0); add({ x: dr[0] - 14, y: dr[1] - 56, w: 26, h: 52, texts: ['The barracks door, out to the castle front. A sign: "WIPE YOUR BOOTS. THIS MEANS YOU, SER BRAM."', 'The door is barred on the inside every night. The Sergeant checks the bar. Then checks it again.'] });
    L.finishKit(K);
    // ---- textures: sleepers, practice sword, zzz cloud from the trapdoor
    art.sleepers = [0xc8682a, 0x3a2418].map(function (hair, j) { var S = cvs(24, 14), sg = S.g; ell(sg, 10, 8, 9, 4, j ? '#4a6a8a' : '#6a4a7a'); ell(sg, 10, 7, 7, 3, mix(j ? '#4a6a8a' : '#6a4a7a', '#ffffff', 0.2)); ell(sg, 18, 5, 4, 3, OUT); ell(sg, 18, 5, 3, 3, '#f0c8a0'); var hc = '#' + ('000000' + hair.toString(16)).slice(-6); R(sg, 17, 2, 5, 2, hc); R(sg, 20, 3, 2, 4, hc); R(sg, 16, 5, 2, 1, '#2b1c30'); return S.c; });
    var SW = cvs(22, 10), swg = SW.g;                         // two frames: blade up / blade forward
    R(swg, 3, 0, 2, 7, '#c8955f'); R(swg, 3, 0, 1, 7, '#e0b080'); R(swg, 1, 7, 6, 1, '#5e3a26'); R(swg, 3, 8, 2, 2, '#5e3a26');
    R(swg, 11, 6, 9, 2, '#c8955f'); R(swg, 11, 6, 9, 1, '#e0b080'); R(swg, 10, 4, 1, 6, '#5e3a26'); R(swg, 8, 6, 2, 2, '#5e3a26');
    art.sword = SW.c;
    ART = art;
    return art;
  }
  function viewLine(t) {
    var n = L.nightOf(t != null ? t : 0.4).night;
    return n > 0.5 ? 'The castle front under the stars. A lantern bobs along the wall: the Sergeant, on his rounds.' : 'The castle front through the bars. Someone in the plaza is waving. It is Ser Bram. He waves at everyone.';
  }
  function overlays() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g;
      for (var k = 1; k < WIN.w - 1; k++) {
        var top = archTop(WIN, k) - 1, v;
        for (v = WIN.v0; v < top; v++) {
          var q = (v - WIN.v0) / WIN.h, c = kind === 'day' ? mix('#d8ecf8', '#7fb8e8', q) : kind === 'dusk' ? mix('#f6a070', '#6a4a9a', q) : mix('#2a2a60', '#101030', q);
          if (q < 0.34) c = kind === 'night' ? '#2a2648' : kind === 'dusk' ? '#9a6a80' : '#c8bca8';                                                // the castle wall opposite
          if (q >= 0.34 && q < 0.42 && (k % 6) < 3) c = kind === 'night' ? '#2a2648' : kind === 'dusk' ? '#9a6a80' : '#c8bca8';                     // crenellations
          if (q < 0.34 && ((v + (k >> 2)) % 5) === 0) c = mix(c, '#000000', 0.12);
          R(g, WIN.u0 + k, WH - 1 - v, 1, 1, c);
        }
      }
      if (kind === 'night') { [[6, 30], [17, 36], [22, 26], [10, 40]].forEach(function (s) { R(g, WIN.u0 + s[0], WH - 1 - WIN.v0 - s[1], 1, 1, '#fff6d8'); }); R(g, WIN.u0 + 9, WH - 1 - WIN.v0 - 12, 2, 2, '#ffd060'); }
      if (kind === 'day') { R(g, WIN.u0 + 5, WH - 1 - WIN.v0 - 30, 8, 2, '#ffffff'); R(g, WIN.u0 + 16, WH - 1 - WIN.v0 - 38, 6, 2, '#ffffff'); }
      for (k = 4; k < WIN.w - 2; k += 6) for (v = WIN.v0; v < archTop(WIN, k) - 1; v++) { R(g, WIN.u0 + k, WH - 1 - v, 2, 1, '#3a3a48'); R(g, WIN.u0 + k, WH - 1 - v, 1, 1, '#6a6a80'); }   // iron bars
      R(g, WIN.u0, WH - 1 - WIN.v0 - 22, WIN.w, 2, '#3a3a48');
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH);
    for (var u = 0; u < 20; u++) { var r = 10, dx = u + 0.5 - r, top = 2 + 44 - r + Math.sqrt(Math.max(0, r * r - dx * dx)), hh = Math.round(top - 2);
      R(dw.g, DU + 2 + u, WH - 2 - hh, 1, hh, u < 4 ? '#4a2c1c' : mix('#a8c8e8', '#d8c8a8', u / 20)); if (u > 4) R(dw.g, DU + 2 + u, WH - 2 - 10, 1, 10, '#c8bca8'); }
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(WIN.u0 / 16, 0, WIN.v0 + WIN.h - 4), P((WIN.u0 + WIN.w) / 16, 0, WIN.v0 + WIN.h - 4), P(9.2, 3.6, 0), P(7.5, 4.0, 0)], 'rgba(255,226,160,0.28)'); out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people
  var GRUFF = L.prep({ key: 'gruff-ironside', skin: 0xd8a080, hair: 0x8a8a90, dress: 0x7a2a2a, hem: 0x4a1a1a, shawl: 0x8a92a8, shoe: 0x2a2024, helmet: true, plume: 0x3a3a48, beard: 0x9a9aa4, wide: true, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var WYNN = L.prep({ key: 'wynn', skin: 0xf0c8a0, hair: 0xc8682a, dress: 0x4a5a8a, hem: 0x2a3a6a, shawl: 0x9a7a5a, shoe: 0x3a2a20, short: true, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var TAMSY = L.prep({ key: 'tamsy', skin: 0xc89a78, hair: 0x3a2418, dress: 0x3f6a4a, hem: 0x2a4a34, shawl: 0x9a7a5a, shoe: 0x3a2a20, kerchief: true, hat: 0x8a6a4a, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var H = { door: { x: 0.5, y: 6.75, face: 'left' }, A: { x: 1.9, y: 6.6 }, B: { x: 2.25, y: 3.4 }, Cn: { x: 4.8, y: 3.35 }, D: { x: 7.55, y: 3.75 }, Ef: { x: 5.0, y: 6.5 }, F: { x: 9.3, y: 3.45 }, Gb: { x: 3.4, y: 1.75 }, Tr: { x: 10.4, y: 4.75 } };
  var BASE_EDGES = { door: ['A'], A: ['door', 'B', 'Ef'], B: ['A', 'Cn', 'Gb'], Cn: ['B', 'Gb', 'D'], D: ['Cn', 'F', 'Ef', 'Tr'], Ef: ['A', 'D'], F: ['D', 'Tr'], Gb: ['B', 'Cn'], Tr: ['D', 'F'] };
  function spots(extra) { var o = {}, k; for (k in H) o[k] = H[k]; for (k in extra) o[k] = extra[k]; return o; }
  function edges(extra) { var o = {}, k; for (k in BASE_EDGES) o[k] = BASE_EDGES[k].slice(); for (k in extra) { o[k] = (o[k] || []).concat(extra[k]); extra[k].forEach(function (n) { o[n] = o[n] || []; if (o[n].indexOf(k) < 0) o[n].push(k); }); } return o; }
  function bramIn(t) {
    var ids = null;
    try { if (GW.Activities && typeof GW.Activities.inBarracks === 'function') ids = GW.Activities.inBarracks(); } catch (e) { ids = null; }
    if (ids) return ids.indexOf('knight') >= 0;
    try { if (GW.Activities && typeof GW.Activities.describe === 'function') { var d = String(GW.Activities.describe('knight') || ''); if (/barracks/i.test(d) && /inside|recruits/i.test(d)) return true; if (d) return false; } } catch (e2) { /* fall through */ }
    return t >= 0.36 && t < 0.44;
  }
  var BARK = ['Left! Right! LEFT! Your OTHER left, Wynn!', 'Shields UP! I want to see your eyebrows, not your knees!', 'You call that a lunge? I have seen herons lunge harder!', 'Again! Again! A Watch that tires is a Watch that naps!', 'Chin up, chest out, sword... the POINTY end, Tamsy!', 'Ten more! And then ten more after that!'];
  function recruit(name, look, bunk, mine, other, lines) {
    var tag = name === 'Wynn' ? 'W' : 'T', sp = {}, ed = {};
    sp.door = { x: BX + 0.35, y: (BUNKS[bunk][0] + BUNKS[bunk][1]) / 2 + 0.2, face: 'left' };
    sp['spar' + tag] = mine.spar; sp['dummy' + tag] = mine.dummy; sp['polish' + tag] = mine.polish; sp['mess' + tag] = mine.mess; sp['mop' + tag] = mine.mop;
    ed.door = ['B']; ed['spar' + tag] = ['F']; ed['dummy' + tag] = ['F']; ed['polish' + tag] = ['A']; ed['mess' + tag] = ['Cn']; ed['mop' + tag] = ['Ef', 'D'];
    var e = edges(ed); e.door = ['B']; e.A = e.A.filter(function (n) { return n !== 'door'; });
    return {
      name: name, role: 'Recruit of the Watch', look: look, leaveAct: 'Turning in for the night', awayAct: 'Asleep in a bunk (snoring)',
      present: function (t) { return awakeHours(t); }, doorFx: function () {},
      start: function () { return 'spar' + tag; },
      spots: spots(sp), edges: e,
      next: function (at, t) { var pool = ['spar' + tag, 'spar' + tag, 'spar' + tag, 'dummy' + tag, 'polish' + tag, 'mop' + tag]; if (t >= 0.47 && t < 0.56 || t >= 0.74 && t < 0.8) pool = ['mess' + tag, 'mess' + tag, 'spar' + tag]; pool = pool.filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: lines
    };
  }

  GW.Interior.addRoom({
    key: 'barracks', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Barracks', sub: 'Griffinwood Watch · Sergeant Ironside commanding', subClosed: 'Lights out. Recruits asleep.',
    paint: paint, overlays: overlays,
    closed: function (sc, t) { return !awakeHours(t); },
    windowLine: function (t) { return viewLine(t); },
    extraPeople: function (t) { return bramIn(t) ? [{ id: 'knight', name: 'Ser Bram', role: 'Knight-errant', here: true, activity: 'Training recruits in the barracks' }] : []; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-barracks-', cr = L.crisp;
      sc.bunks = A(sc.add.image(0, 0, cr(sc, T0 + 'bunks', art.bunkLayer) && T0 + 'bunks').setOrigin(0, 0).setDepth(100 + (BX + BUNKS[1][1]) * 10));
      sc.table = A(sc.add.image(0, 0, cr(sc, T0 + 'table', art.tableLayer) && T0 + 'table').setOrigin(0, 0).setDepth(100 + (TABLE[2] + TABLE[3] + 0.5) * 10));
      sc.maptable = A(sc.add.image(0, 0, cr(sc, T0 + 'map', art.mapLayer) && T0 + 'map').setOrigin(0, 0).setDepth(100 + (MAPT[2] + MAPT[3]) * 10));
      sc.boxes = [{ x0: 0, y0: BUNKS[0][0], x1: BX, y1: BUNKS[1][1], img: sc.bunks }, { x0: TABLE[0], y0: TABLE[1] - 0.5, x1: TABLE[2], y1: TABLE[3] + 0.5, img: sc.table }, { x0: MAPT[0], y0: MAPT[1], x1: MAPT[2], y1: MAPT[3], img: sc.maptable }];
      sc.extraFlames = [[art.tableFlame[0], art.tableFlame[1], sc.table.depth + 0.2]];
      sc.sleepers = art.sleepers.map(function (c, j) { var p = art.pillows[j]; return A(sc.add.image(p[0] + 1, p[1] + 4, cr(sc, T0 + 'sleep' + j, c) && T0 + 'sleep' + j).setOrigin(0.5, 1).setDepth(sc.bunks.depth + 0.1).setVisible(false)); });
      var swt = cr(sc, T0 + 'sword', art.sword); if (!swt.has('f0')) { swt.add('f0', 0, 0, 0, 8, 10); swt.add('f1', 0, 10, 0, 12, 10); }
      sc.swords = [0, 1].map(function () { return A(sc.add.image(0, 0, T0 + 'sword', 'f0').setOrigin(0.5, 1).setDepth(300).setVisible(false)); });
      sc.trapOpen = A(sc.add.image(0, 0, cr(sc, T0 + 'trapopen', art.trapOpen) && T0 + 'trapopen').setOrigin(0, 0).setDepth(60).setVisible(false)); sc.descT = 0;
      sc.descend = function () {      // v11: the hatch opens onto the dungeon stair
        if (sc.descT > 0) return;
        var c = art.trap.crack, has = GW.Interior && GW.Interior.rooms && GW.Interior.rooms().indexOf('dungeon') >= 0;
        if (!has) { sc.snore(true); sc.say('Locked. Something below is snoring.', c[0], c[1] - 20, 'parch'); return; }
        sc.descT = 1400; sc.trapOpen.setVisible(true); L.sfx('door');
        for (var j = 0; j < 4; j++) sc.puff(c[0] - 8 + j * 5, c[1] - 6, 'gwi-steam', -12 - j * 2, 1300, 5240);
        sc.say(['The chain slithers off. CREEEAK... a stair goes down into the dark.', 'The padlock was never locked. The hatch groans open. Something below snores, hugely.', 'Creeeeak. Cold air, a smell of damp stone and (faintly) biscuits. Down you go.'][(Math.random() * 3) | 0], c[0], c[1] - 24, 'parch');
      };
      sc.dumT = [0, 0]; sc.zT = 1500; sc.snoreT = 6000; sc.clangT = 0;
      // Ser Bram (the village knight's own sprite sheet) drilling the recruits
      var bp = P(8.0, 3.6); sc.bram = sc.textures.exists('gw-char-knight') ? { a: 0, img: A(sc.add.image(bp[0], bp[1], 'gw-char-knight', 'idle-right-0').setOrigin(0.5, 1).setDepth(sc.depthAt(8.0, 3.6)).setAlpha(0)), t: 4000 } : null;
      sc.dyn.push(function (ax, ay) {
        if (sc.bram && sc.bram.a > 0.5 && ax > sc.bram.img.x - 10 && ax < sc.bram.img.x + 10 && ay > sc.bram.img.y - 34 && ay < sc.bram.img.y) return { kind: 'static', s: { x: sc.bram.img.x - 9, y: sc.bram.img.y - 36, w: 18, h: 4, kind: 'velda', texts: ['Watch my feet, not my sword! Well, also the sword.', 'The Sergeant trained me too, you know. I still hear him in my sleep.', 'Good swing, Tamsy! Wynn... good... enthusiasm.'], info: function () { return { name: 'Ser Bram', role: 'Knight-errant', activity: 'Training recruits in the barracks' }; } } };
        return null;
      });
      sc.whack = function (d) { L.sfx('click'); sc.burst(d[0], d[1] - 26, 'gwi-ember', 6, [0xf0d070, 0xd8b050, 0xc09840], 30); };
      sc.snore = function (tapped) {
        var c = art.trap.crack; for (var j = 0; j < 3; j++) sc.puff(c[0] - 4 + j * 4, c[1] - 4, 'gwi-zzz', -10 - j * 2, 2600, 5260);
        if (!tapped) sc.say(['*a long, deep snore rumbles up through the floor*', 'ZZZZRRRNK... (from below)', '*something under the trapdoor turns over and mumbles*'][(Math.random() * 3) | 0], c[0], c[1] - 18, 'parch');
      };
    },
    tick: function (sc, dt, t, time) {
      sc.curT = t;
      if (sc.descT > 0) { sc.descT -= dt; if (sc.descT <= 0) { sc.descT = 0; var ok = false; try { ok = GW.Interior.go('dungeon') !== false; } catch (e) { ok = false; } if (!ok && sc.trapOpen) sc.trapOpen.setVisible(false); return; } }
      var k = Math.min(1, dt / 400), on = bramIn(t);
      // sleepers in the bunks when a recruit is away (asleep), zzz over them
      var asleep = 0;
      sc.people.forEach(function (v, i) { if (i === 0) return; var s = sc.sleepers[i - 1]; var z = v.away && !v.leaving; s.setVisible(z); if (z) asleep++; });
      if (asleep) { sc.zT -= dt; if (sc.zT <= 0) { sc.zT = 1800; sc.sleepers.forEach(function (s) { if (s.visible) sc.puff(s.x + 8, s.y - 14, 'gwi-zzz', -9, 2400, 5260); }); } }
      // the thing under the trapdoor snores now and then (a bubble only once in a while)
      sc.snoreT -= dt; if (sc.snoreT <= 0) { sc.snoreT = 14000 + Math.random() * 12000; var c = sc.art.trap.crack; sc.puff(c[0], c[1] - 4, 'gwi-zzz', -10, 2600, 5260); if (Math.random() < 0.3) sc.snore(false); }
      // practice swords for the recruits at their sparring spots; a clang when both are there
      var sparring = 0;
      sc.people.forEach(function (v, i) {
        if (i === 0) return; var sw = sc.swords[i - 1], at = !v.path.length && !v.away && v.alpha > 0.5 && /^spar/.test(v.at);
        sw.setVisible(at);
        if (at) { sparring++; var ph = Math.floor(time / 260 + i) % 2, vp = P(v.x, v.y), face = v.dir === 'left' ? -1 : 1; sw.setFrame('f' + ph).setFlipX(face < 0).setPosition(Math.round(vp[0]) + face * (ph ? 9 : 6), Math.round(vp[1]) - (ph ? 12 : 15)).setDepth(v.sp.depth + 0.1); }
      });
      if (sparring === 2) { sc.clangT -= dt; if (sc.clangT <= 0) { sc.clangT = 1300; L.sfx('click'); var a = sc.people[1], b = sc.people[2], m = P((a.x + b.x) / 2, (a.y + b.y) / 2); sc.burst(m[0], m[1] - 16, 'gwi-sparkle', 2, null, 20); } }
      // Ser Bram fades in while he is drilling the recruits here
      if (sc.bram) {
        sc.bram.a += ((on ? 1 : 0) - sc.bram.a) * k; sc.bram.img.setAlpha(sc.bram.a).setVisible(sc.bram.a > 0.02);
        var nm = 'wave-' + (Math.floor(time / 140) % 4); if (sc.textures.get('gw-char-knight').has(nm)) sc.bram.img.setFrame(nm);
        if (on && sc.bram.a > 0.9) { sc.bram.t -= dt; if (sc.bram.t <= 0) { sc.bram.t = 9000 + Math.random() * 6000; sc.say(['Like this! Step, turn, swing!', 'Feet apart! A good stance is half a fight!', 'Hup! Two! Three!'][(Math.random() * 3) | 0], sc.bram.img.x, sc.bram.img.y - 38, 'velda'); } }
      }
    },
    people: [
      {
        name: 'Sergeant Gruff Ironside', role: 'Drill Sergeant of the Watch', look: GRUFF, leaveAct: 'Off on his night rounds of the walls', awayAct: 'On night rounds of the castle walls',
        present: function (t) { return t >= 0.19 && t < 0.9; },
        start: function () { return 'drill'; },
        spots: spots({
          drill: { x: 7.3, y: 2.2, face: 'right', act: 'Barking orders at the recruits', wait: [6000, 9000] },
          mapT: { x: 8.8, y: 4.55, face: 'down', anim: 'read', act: 'Planning patrols at the map table', wait: [6000, 8000] },
          notice: { x: 5.85, y: 0.95, face: 'up', act: 'Pinning up the duty roster', wait: [3500, 4500] },
          messS: { x: 5.25, y: 4.0, face: 'down', anim: 'sit', act: 'Eating stew (inspecting it first)', wait: [6000, 8000] },
          inspect: { x: 2.9, y: 0.8, face: 'up', anim: 'reach', act: 'Inspecting the weapon rack', wait: [3200, 3200] },
          trap: { x: 10.6, y: 5.55, face: 'down', act: 'Listening at the dungeon trapdoor', wait: [4000, 5000] },
          bunks: { x: 1.85, y: 2.5, face: 'left', act: 'Inspecting the bunks (with a coin)', wait: [3500, 4500] }
        }),
        edges: edges({ drill: ['D', 'F'], mapT: ['D', 'Tr'], notice: ['Gb', 'Cn'], messS: ['Cn'], inspect: ['Gb'], trap: ['Tr'], bunks: ['B'] }),
        next: function (at, t) {
          var pool = ['drill', 'drill', 'drill', 'mapT', 'notice', 'inspect', 'trap', 'bunks'];
          if (t >= 0.47 && t < 0.56 || t >= 0.74 && t < 0.8) pool = ['messS', 'messS', 'drill'];
          pool = pool.filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0];
        },
        lines: {
          drill: BARK, read: ['Patrol one: the walls. Patrol two: the bakery. Patrol two volunteers a lot.', 'Hmm. Moving the jester token to "unknown". Again.'],
          notice: ['Dungeon duty, next week. Torches, recruits. TORCHES.'], sit: ['Stew. Again. Excellent. A soldier marches on stew.'],
          reach: ['Dent. Dent. Who dented the spear? ...WYNN!'], trap: ['Still snoring. Good. Snoring is the best thing it can be doing.', 'Hm. Louder than yesterday.'],
          idle: ['Corners like a drum. Acceptable. Barely.'],
          click: ['Sergeant Gruff Ironside, Griffinwood Watch! Stand up straight when you click at me!', 'Recruit or visitor? Either way: boots wiped, chin up, no touching the trapdoor.', 'Thirty years in the Watch. Never lost a recruit. Misplaced a few. Found them in the bakery.', 'The dungeon? Hatch is open to visitors, strictly at your own risk. Bring a torch, a quiet voice and NO biscuits.', 'That rumble from under the floor? That is the dungeon snoring. Three throats, one bad temper. Do not wake it, and do not touch the little harp.'],
          arrive: ['RISE AND SHINE! The sun is up and so are YOU!'], leave: ['Lights out in five. I will know. I always know.']
        }
      },
      recruit('Wynn', WYNN, 0, { spar: { x: 8.85, y: 2.75, face: 'right', act: 'Sparring with Tamsy', wait: [7000, 11000] }, dummy: { x: 10.6, y: 1.3, face: 'up', anim: 'weave', act: 'Whacking Sir Stuffing the dummy', wait: [5000, 7000] }, polish: { x: 1.3, y: 5.5, face: 'up', anim: 'weave', act: 'Polishing armour (and his reflection)', wait: [5000, 7000] }, mess: { x: 4.15, y: 4.0, face: 'down', anim: 'sit', act: 'Eating stew at the mess table', wait: [6000, 9000] }, mop: { x: 6.2, y: 6.3, face: 'down', anim: 'brew', act: 'Mopping the floor (duty roster)', wait: [5000, 7000] } }, null,
        { spar: ['Hah! Take that! ...Ow. You took that.', 'Best of three? Best of five? Best of eleven?'], weave: ['Shine, shine, shine. Is that a smudge? That is my face.', 'Thwack! Sir Stuffing has no answer to that.'], sit: ['Stew! My favourite. Also my only.'], brew: ['Mop, mop. Why is it always me on mops?'], idle: ['Ready, Sergeant!'], click: ['Wynn, recruit, second year. First year was mostly mops.', 'One day I will guard the Queen. Today I guard the mop.', 'Tamsy is better with a sword. I am better at... being enthusiastic.'], arrive: ['Up! I am up! I was never not up!'], leave: ['Night, Tamsy. Night, Sir Stuffing.'] }),
      recruit('Tamsy', TAMSY, 1, { spar: { x: 10.0, y: 1.6, face: 'left', act: 'Sparring with Wynn', wait: [7000, 11000] }, dummy: { x: 11.5, y: 2.75, face: 'up', anim: 'weave', act: 'Drilling on the straw dummy', wait: [5000, 7000] }, polish: { x: 2.0, y: 5.55, face: 'up', anim: 'weave', act: 'Polishing helmets', wait: [5000, 7000] }, mess: { x: 6.3, y: 4.0, face: 'down', anim: 'sit', act: 'Eating stew at the mess table', wait: [6000, 9000] }, mop: { x: 3.6, y: 6.4, face: 'down', anim: 'brew', act: 'Sweeping the flagstones', wait: [5000, 7000] } }, null,
        { spar: ['Guard up, Wynn! ...Your OTHER guard!', 'Got you! That is nine to two.'], weave: ['If the Sergeant can see his frown in it, it is clean.', 'Left, right, thrust. Sorry, Sir Stuffing.'], sit: ['Pass the bread. No, Wynn, the OTHER bread.'], brew: ['Sweep, sweep. Bring a torch, he says. I am bringing two.'], idle: ['Ready!'], click: ['Tamsy, recruit. Top marks in swordwork, bottom marks in being quiet.', 'Dungeon duty next week. I have already packed three torches.', 'Do not tell Wynn, but he is getting better. A bit. Do not tell him.'], arrive: ['Morning! Last one up mops!'], leave: ['Lights out. Goodnight, Sergeant. Goodnight, whatever is under the floor.'] })
    ]
  });
})();
