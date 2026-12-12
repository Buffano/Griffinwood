/* Griffinwood Village - js/interior-staircase.js (v14)
 * The Great Staircase: the junction of Griffinwood Academy, reached through the Wizard Hall's front-left great doors
 * (GW.Interior.go('staircase')); its own door in the left wall goes back (GW.Interior.go('hall')).
 * A tall stone hall with an L-shaped gallery. Three floating flights keep sliding along the left gallery and
 * swapping places; small stair fragments drift near the ceiling; candles hover. The four house doors on the gallery
 * (Ember Hart, Tidewing, Thornfox, Starmoth) are TEXT ONLY in v14 (the dormitories are not built yet; room ids
 * 'house-ember', 'house-tidewing', 'house-thornfox', 'house-starmoth' are reserved). Two sealed classroom arches wait
 * on the right wall for a later version. Eggs: 'stair-shuffle', 'portrait-snore', 'stairs-upside-reader' (v29).
 * v29 (restless): flights tilt, swap more often (any two lanes), sometimes flip upside down under the ceiling (a Starmoth student reads on
 * the underside), carry brass plates naming where they land right now (re-aimed every in-game two hours), and can be tapped to ride.
 * All art, names and words are original. Load after js/interior.js (and after js/interior-hall.js).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX;
  var GEOM = { nx: 9, ny: 8, wh: 156 }, GZ = 72, SLAB = 7;       // GZ = gallery floor height, SLAB = its thickness
  var LANES = [1.8, 3.3, 4.8], FL_N = 10, FL_RISE = 7.2, FL_RUN = 0.45, FL_W = 1.0, FL_T = 10;   // three flights; lane = iy of a flight's near edge
  var RC = [7.15, 5.2];                                           // compass rose centre on the floor (ix, iy)

  // the four houses (same names and colours as the banners in the Wizard Hall)
  var HOUSES = [
    { name: 'EMBER HART', key: 'ember', c: '#b8343c', d: '#7c2030', t: GOLD,
      text: 'Ember Hart dormitory. The door is warm and smells faintly of toast. A stair shrugs: "Still being furnished."',
      crest: ['...#....', '..##.#..', '..####..', '.######.', '.######.', '.##..##.', '..####..', '...##...'] },
    { name: 'TIDEWING', key: 'tidewing', c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0',
      text: 'Tidewing dormitory. The handle is damp and a gull seems to be shouting inside. A stair shrugs: "Still being furnished."',
      crest: ['......##', '....####', '..######', '.#######', '########', '........', '.##..##.', '#..##..#'] },
    { name: 'THORNFOX', key: 'thornfox', c: '#3f7a3a', d: '#28502a', t: '#d8964a',
      text: 'Thornfox dormitory. Something small is rustling in a very organised way. A stair shrugs: "Still being furnished."',
      crest: ['#......#', '##....##', '###..###', '########', '########', '.######.', '..####..', '...##...'] },
    { name: 'STARMOTH', key: 'starmoth', c: '#6a4aa8', d: '#45307a', t: '#e8e0ff',
      text: 'Starmoth dormitory. The keyhole is full of tiny stars, and one yawns. A stair shrugs: "Still being furnished."',
      crest: ['...##...', '...##...', '..####..', '########', '########', '..####..', '...##...', '...##...'] }
  ];
  var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], W: ['101', '101', '101', '111', '101'], X: ['101', '101', '010', '101', '101'] };
  FONT.U = ['101', '101', '101', '101', '111'];   // v20: for the RUNES and MUSIC plaques
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink) {            // flat brass plaque with 3x5 pixel text (drawn unsheared so it stays readable)
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, GOLDD); R(q, 1, 1, w - 2, h - 2, '#2a1830');
    lines.forEach(function (l, li) {
      var x = 2, y = 2 + li * 6; for (i = 0; i < l.length; i++) {
        if (l[i] === ' ') { x += 2; continue; }
        FONT[l[i]].forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); });
        x += 4;
      }
    });
    return c.c;
  }
  function archF(F, u0, w, v0, h, col) { var r = w / 2; for (var k = 0; k < w; k++) { var dx = k + 0.5 - r, top = v0 + h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); F(u0 + k, v0, 1, Math.round(top - v0), col); } }
  function crestF(F, D, u, v, h, rev) {          // 8x8 original crest on a round plate; v is the bottom row
    F(u - 1, v - 1, 10, 10, D(h.d)); F(u, v - 2, 8, 12, D(h.d)); F(u, v, 8, 8, D(mix(h.c, '#2b2140', 0.2)));
    h.crest.forEach(function (row, r) { for (var c = 0; c < 8; c++) if (row[c] === '#') F(u + (rev ? 7 - c : c), v + (7 - r), 1, 1, D(h.t)); });
  }
  function bannerF(F, D, u, h) {                  // hanging banner, 8 wide, from a rod at v=123 down to v=86
    F(u - 1, 122, 10, 1, D(GOLDD)); F(u, 94, 8, 28, D(h.c)); F(u, 94, 1, 28, D(mix(h.c, '#ffffff', 0.2))); F(u + 7, 94, 1, 28, D(h.d));
    F(u, 91, 3, 3, D(h.c)); F(u + 5, 91, 3, 3, D(h.c)); F(u + 3, 93, 2, 1, D(h.d));
    F(u, 117, 8, 1, D(h.t)); F(u, 98, 8, 1, D(h.t)); F(u + 2, 106, 4, 4, D(h.t)); F(u + 3, 107, 2, 2, D(h.c));
  }

  // ------------------------------------------------------------------ painting
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, i, j;
    function wp(wall, u, v) { return wall === 'R' ? [OX + u, OY + Math.floor(u / 2) - v] : [OX - 1 - u, OY + Math.floor(u / 2) - v]; }
    function wallRect(wall, u0, u1, v0, v1) {
      var q = [wp(wall, u0, v0), wp(wall, u1, v0), wp(wall, u1, v1), wp(wall, u0, v1)], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    // ---- floor: lavender flagstones with a compass rose in the four house colours
    function floorFn(ix, iy, x, y) {
      var dx = ix - RC[0], dy = iy - RC[1], rr = Math.sqrt(dx * dx + dy * dy);
      if (rr < 2.2) {
        var a = Math.atan2(dy, dx), k = Math.abs(Math.cos(2 * a)), sr = 0.34 + 1.65 * Math.pow(k, 3.8);
        var sec = Math.floor(((a + Math.PI / 4 + 4 * Math.PI) % (2 * Math.PI)) / (Math.PI / 2)) % 4, hc = [HOUSES[3], HOUSES[1], HOUSES[2], HOUSES[0]][sec];
        if (rr < 0.17) return ((x + y) & 1) ? GOLDH : GOLD;
        if (Math.abs(rr - 2.0) < 0.05) return GOLD;
        if (Math.abs(rr - 2.12) < 0.04) return '#2b2140';
        if (rr < 2.0 && rr < sr) {
          if (rr > sr - 0.06) return '#2b2140';
          var side = Math.sin(a - sec * Math.PI / 2 + Math.PI / 4 - Math.PI / 4);
          return side > 0 ? mix(hc.c, '#ffffff', 0.18) : hc.d;
        }
        if (rr < 1.9) return (((x * 5 + y * 3) % 11) === 0) ? '#5a4f7a' : '#4a4066';
      }
      var r = Math.floor(iy / 0.8), off = (r % 2) * 0.5, cIx = Math.floor((ix + off) / 1.0), fu = (ix + off) - cIx, fv = iy / 0.8 - r;
      var base = ['#a39bb8', '#9890ae', '#aaa2be', '#928aa8'][(cIx * 7 + r * 3) & 3];
      if (fu < 0.035 || fv < 0.07) return '#6e6486';
      if (((x * 13 + y * 7) % 17) === 0) base = mix(base, '#6e6486', 0.3);
      if (fu < 0.09 || fv < 0.15) base = mix(base, '#ddd6ea', 0.25);
      return base;
    }
    // ---- walls (right wall: lit = true; left wall: lit = false); everything is painted in wall space
    function wallPaint(F, D, len, lit, r2) {
      var st = ['#e4def0', '#d2cae2', '#b9afd0', '#9d93b8', '#7c7296'], u, v;
      F(0, 0, len, WH, D(st[1]));
      for (v = 0; v < WH; v += 9) { var off = (v / 9) % 2 ? 7 : 0; for (u = -off; u < len; u += 15) { var c = [st[0], st[1], st[2], st[1]][(r2() * 4) | 0]; F(Math.max(0, u + 1), v + 1, 13, 7, D(c)); F(Math.max(0, u + 1), v + 7, 13, 1, D(st[3])); } }
      for (i = 0; i < len * WH / 40; i++) F(r2() * len | 0, r2() * WH | 0, 1, 1, D(st[3]));
      F(0, 0, len, 10, D(st[3])); F(0, 10, len, 2, D(st[2])); F(0, 0, len, 1, D(st[4]));                 // plinth
      for (u = 4; u < len - 4; u += 12) { F(u, 2, 8, 6, D(st[2])); F(u, 7, 8, 1, D(st[1])); }
      F(0, GZ, len, 2, D(GOLDD)); F(0, GZ + 2, len, 1, D(GOLD));                                        // gallery floor line
      // star frieze and cornice at the top
      F(0, 136, len, 12, D('#2a2560')); F(0, 136, len, 1, D(GOLDD)); F(0, 147, len, 1, D(GOLDD));
      for (i = 0; i < len / 2; i++) F(r2() * len | 0, 138 + (r2() * 8 | 0), 1, 1, D(r2() < 0.25 ? '#ffe9a0' : '#c8c0f0'));
      for (u = 6; u < len; u += 26) { F(u, 140, 3, 1, D(GOLD)); F(u + 1, 139, 1, 3, D(GOLD)); }
      F(0, 148, len, 8, D(st[2])); F(0, 148, len, 1, D(st[4])); F(0, 155, len, 1, D(st[0]));
      for (u = 2; u < len; u += 5) F(u, 149, 2, 4, D(st[3]));
      function houseDoor(u0, h) {
        archF(F, u0 - 3, 30, GZ, 52, D(st[4])); archF(F, u0 - 2, 28, GZ, 50, D(st[2]));
        archF(F, u0, 24, GZ, 46, D(WOODX)); archF(F, u0 + 2, 20, GZ, 42, D(h.d));
        for (var k = u0 + 3; k < u0 + 21; k += 4) { F(k, GZ, 1, 30, D(mix(h.d, '#1a1222', 0.4))); F(k + 1, GZ, 1, 30, D(mix(h.c, '#ffffff', 0.12))); }
        F(u0 + 2, GZ + 14, 20, 2, D(IRON[1])); F(u0 + 2, GZ + 26, 20, 2, D(IRON[1]));
        F(u0 + 17, GZ + 19, 2, 3, D(GOLDD)); F(u0 + 17, GZ + 20, 1, 1, D(GOLD));
        crestF(F, D, u0 + 8, GZ + 30, h, !lit);
      }
      function sealedArch(u0, w) {
        archF(F, u0 - 3, w + 6, 0, 56, D(st[4])); archF(F, u0 - 2, w + 4, 0, 54, D(st[2]));
        archF(F, u0, w, 0, 50, D('#2a1830')); archF(F, u0 + 2, w - 4, 0, 46, D('#4a3a52'));
        for (var k = u0 + 3; k < u0 + w - 2; k += 3) F(k, 0, 1, 40, D('#3a2c44'));
        F(u0 + 2, 12, w - 4, 2, D(IRON[1])); F(u0 + 2, 30, w - 4, 2, D(IRON[1]));
        for (var cl = 0; cl < 2; cl++) for (k = 0; k < 40; k++) { F(u0 + 3 + cl * (w - 10) + (k & 1), 6 + k, 2, 1, D(IRON[cl ? 0 : 2])); }

      }
      function openArch(u0, w, kind) {   // v20: an open classroom doorway (Runes and Riddles on the left wall, the Music Room on the right)
        var runes = kind === 'runes', k;
        archF(F, u0 - 3, w + 6, 0, 54, D(st[4])); archF(F, u0 - 2, w + 4, 0, 52, D(st[2]));
        archF(F, u0, w, 0, 48, D('#1a1024')); archF(F, u0 + 2, w - 4, 0, 44, D(runes ? '#2e2050' : '#3a2418')); archF(F, u0 + 4, w - 8, 0, 38, D(runes ? '#3c2a6a' : '#5a3420'));
        F(u0 + 3, 0, w - 6, 3, D(runes ? '#6a5aa8' : '#c89a5a')); F(u0 + 5, 3, w - 10, 1, D(runes ? '#8a7ad0' : '#e8c070'));          // light spilling over the threshold
        if (runes) {
          [[u0 + 6, 30], [u0 + 13, 36], [u0 + 9, 20], [u0 + 15, 24], [u0 + 7, 11]].forEach(function (q, n) { F(q[0], q[1], 3, 1, D('#c8b8ff')); F(q[0] + 1, q[1] - 2, 1, 5, D('#c8b8ff')); if (n & 1) F(q[0], q[1] + 2, 3, 1, D('#a090f0')); });
          for (k = 0; k < w + 4; k += 4) F(u0 - 2 + k, 51, 2, 1, D('#b8a8f8'));
        } else {
          F(u0 + 2, 6, 3, 36, D('#8a2a3a')); F(u0 + w - 5, 6, 3, 36, D('#8a2a3a')); F(u0 + 2, 6, 1, 36, D('#b84a5a')); F(u0 + w - 5, 6, 1, 36, D('#6a1a2a'));
          [[u0 + 8, 26], [u0 + 13, 33], [u0 + 10, 16]].forEach(function (q) { F(q[0], q[1], 2, 2, D('#f2c44e')); F(q[0] + 2, q[1], 1, 6, D('#f2c44e')); F(q[0] + 2, q[1] + 5, 2, 1, D('#f2c44e')); });
          for (k = 0; k < w + 4; k += 5) { F(u0 - 2 + k, 51, 1, 2, D(GOLD)); F(u0 - 1 + k, 52, 1, 1, D(GOLDD)); }
        }
      }
      if (lit) {
        houseDoor(9, HOUSES[0]); bannerF(F, D, 39, HOUSES[0]);
        houseDoor(107, HOUSES[1]); bannerF(F, D, 94, HOUSES[1]); bannerF(F, D, 136, HOUSES[1]);
        // tall window (glass is in the overlays)
        archF(F, 61, 32, GZ + 6, 56, D(st[4])); archF(F, 62, 30, GZ + 6, 54, D(st[2])); archF(F, 64, 26, GZ + 8, 50, D('#2a2560'));
        sealedArch(14, 26); sealedArch(104, 26);
        // v20: the Music Room arch in the clear bay between the columns; the notice board, narrower, just beyond it
        openArch(56, 22, 'music');
        F(86, 14, 16, 32, D(WOODD)); F(87, 15, 14, 30, D('#7a4c30')); F(87, 15, 14, 1, D(WOODH)); F(87, 44, 14, 1, D(WOODH));
        var pn = [[88, 28, 6, 12, '#f3ead6'], [95, 26, 5, 15, '#efe2c0'], [88, 17, 11, 8, '#e8e0ff']];
        pn.forEach(function (p) { F(p[0], p[1], p[2], p[3], D(p[4])); F(p[0] + 3, p[1] + p[3] - 2, 2, 2, D('#a8433f')); for (var tl = 0; tl < p[3] - 4; tl += 3) F(p[0] + 1, p[1] + 1 + tl, p[2] - 3, 1, D('#8a7a6a')); });
      } else {
        houseDoor(11, HOUSES[2]); bannerF(F, D, 41, HOUSES[2]);
        houseDoor(65, HOUSES[3]); bannerF(F, D, 52, HOUSES[3]); bannerF(F, D, 96, HOUSES[3]);
        // return door to the Wizard Hall (ground level), a brass plate on the door
        archF(F, 88, 26, 0, 54, D(st[4])); archF(F, 89, 24, 0, 52, D(st[2])); archF(F, 90, 22, 0, 48, D(WOODX)); archF(F, 91, 20, 0, 46, D('#7a4a2e'));
        for (var kk = 93; kk < 109; kk += 4) { F(kk, 0, 1, 38, D('#5a3420')); F(kk + 1, 0, 1, 38, D('#8a5a3a')); }
        F(91, 12, 20, 2, D(IRON[1])); F(91, 32, 20, 2, D(IRON[1])); F(105, 20, 2, 3, D(GOLDD)); F(105, 21, 1, 1, D(GOLD));
        // v18: the garden gate to the Academy Courtyard (ground level, left wall): stone arch, iron bars, green and a patch of sky behind
        archF(F, 21, 30, 0, 56, D(st[4])); archF(F, 22, 28, 0, 54, D(st[2])); archF(F, 24, 24, 0, 50, D('#2a4a30'));
        archF(F, 25, 22, 0, 47, D('#8fc4ea')); archF(F, 25, 22, 0, 30, D('#4f8f48')); archF(F, 25, 22, 0, 17, D('#3a7a3a'));
        for (var gk = 0; gk < 22; gk += 3) { F(25 + gk, 3, 1, 14, D('#6a9a50')); F(26 + gk, 6, 1, 7, D('#a8d870')); }
        F(29, 30, 7, 2, D('#ffffff')); F(31, 32, 5, 1, D('#ffffff')); F(38, 26, 6, 1, D('#eef6ff'));
        F(30, 20, 3, 5, D('#e4c878')); F(31, 25, 1, 1, D('#fff0b0'));
        for (var bk = 28; bk < 45; bk += 4) { F(bk, 0, 1, 46, D(IRON[2])); }
        F(25, 14, 22, 2, D(IRON[1])); F(25, 34, 22, 2, D(IRON[1])); F(35, 22, 2, 3, D(GOLDD));
        openArch(59, 22, 'runes');     // v20: Runes and Riddles, between the garden gate and the Hall door
        // the snoring portrait above the gallery, past the last banner (egg)
        var pu0 = 106, pb = 84, sk = '#f0c8a8';
        F(pu0, pb, 17, 25, D(GOLDD)); F(pu0 + 1, pb + 1, 15, 23, D(GOLD)); F(pu0 + 2, pb + 2, 13, 21, D('#2f4f3f')); F(pu0 + 2, pb + 22, 13, 1, D('#4a6f5f'));
        F(pu0 + 3, pb + 2, 11, 6, D('#6a2a3a')); F(pu0 + 4, pb + 5, 9, 8, D('#e8e8f0')); F(pu0 + 5, pb + 8, 7, 6, D(sk));
        F(pu0 + 5, pb + 17, 7, 3, D('#e8e8f0')); F(pu0 + 3, pb + 18, 11, 3, D('#4a3a8a')); F(pu0 + 6, pb + 21, 5, 2, D('#4a3a8a'));
        F(pu0 + 6, pb + 11, 2, 1, D('#2a2030')); F(pu0 + 10, pb + 11, 2, 1, D('#2a2030')); F(pu0 + 8, pb + 9, 1, 1, D('#c88a6a')); F(pu0 + 7, pb + 7, 3, 1, D('#f0a0a0'));
        F(pu0 + 10, pb + 15, 4, 2, D('#8a5a3a')); F(pu0 + 11, pb + 17, 2, 1, D('#f2c44e'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 77, noWindow: true, door: { none: true, u0: 400 }, floorFn: floorFn, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    art.portraitAt = null;
    function wallShade(wall, u0, u1, v0, v1, a) {   // soft darkening on a wall patch (for gallery overhang shadows)
      var q = [wp(wall, u0, v0), wp(wall, u1, v0), wp(wall, u1, v1), wp(wall, u0, v1)]; poly(g, q, 'rgba(34,18,52,' + a + ')');
    }
    function plaqueAt(wall, u, v, lines, ink) { var cv = plaqueCanvas(lines, ink), p = wp(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    [['R', 9, 0], ['R', 107, 1], ['L', 11, 2], ['L', 65, 3]].forEach(function (d) { plaqueAt(d[0], d[1] + 12, 130, [HOUSES[d[2]].name], HOUSES[d[2]].t); });
    plaqueAt('R', 27, 24, ['CHARMS'], '#e8e0ff'); plaqueAt('R', 112, 24, ['BEASTS'], '#e8e0ff'); plaqueAt('R', 67, 26, ['MUSIC'], '#ffe8a8'); plaqueAt('L', 70, 26, ['RUNES'], '#d8d0ff');   // v20: each arch named plaqueAt('L', 101, 28, ['HALL'], GOLDH); plaqueAt('L', 36, 40, ['GARDEN'], '#d8f4c8');
    wallShade('R', 0, NX * 16, 52, GZ - 1, 0.28); wallShade('L', 0, NY * 16, 52, GZ - 1, 0.28);
    // ---- floor shadows under the gallery
    poly(g, [P(0, 0.0, 0), P(NX, 0.0, 0), P(NX, 1.5, 0), P(0, 1.5, 0)], 'rgba(34,18,52,0.30)');
    poly(g, [P(0, 1.5, 0), P(1.5, 1.5, 0), P(1.5, NY, 0), P(0, NY, 0)], 'rgba(34,18,52,0.30)');
    // ---- columns under the gallery (drawn before the slab so the slab sits on top)
    function column(cx, cy, hw) {
      K.isoBox(cx - hw, cy - hw, cx + hw, cy + hw, 0, 7, '#b9afd0', '#9d93b8', '#7c7296');
      K.isoBox(cx - hw + 0.03, cy - hw + 0.03, cx + hw - 0.03, cy + hw - 0.03, 7, GZ - SLAB - 6, '#cdc5de', '#b9afd0', '#9d93b8');
      K.isoBox(cx - hw - 0.03, cy - hw - 0.03, cx + hw + 0.03, cy + hw + 0.03, GZ - SLAB - 6, GZ - SLAB, '#d8d0e6', '#b9afd0', '#8e84a4');
    }
    [4.0, 6.1, 8.75].forEach(function (c) { column(c, 0.88, 0.12); });
    [2.7, 4.3, 7.8].forEach(function (c) { column(0.88, c, 0.12); });
    column(0.88, 0.88, 0.12);
    // ---- the L-shaped gallery slab
    var T = SLAB;
    function slabFaces(x0, y0, x1, y1, faces) {
      // top
      poly(g, [P(x0, y0, GZ), P(x1, y0, GZ), P(x1, y1, GZ), P(x0, y1, GZ)], '#cbc3dc');
      // flagstone seams on the top
      for (var s = Math.ceil(x0); s < x1; s++) line(g, P(s, y0, GZ)[0], P(s, y0, GZ)[1], P(s, y1, GZ)[0], P(s, y1, GZ)[1], '#b4abc8');
      for (var s2 = Math.ceil(y0); s2 < y1; s2 += 1) line(g, P(x0, s2, GZ)[0], P(x0, s2, GZ)[1], P(x1, s2, GZ)[0], P(x1, s2, GZ)[1], '#b4abc8');
      if (faces.iy) { poly(g, [P(x0, y1, GZ), P(x1, y1, GZ), P(x1, y1, GZ - T), P(x0, y1, GZ - T)], '#a99fbd'); line(g, P(x0, y1, GZ)[0], P(x0, y1, GZ)[1], P(x1, y1, GZ)[0], P(x1, y1, GZ)[1], '#e4def0'); line(g, P(x0, y1, GZ - T + 1)[0], P(x0, y1, GZ - T + 1)[1], P(x1, y1, GZ - T + 1)[0], P(x1, y1, GZ - T + 1)[1], '#7c7296'); }
      if (faces.ix) { poly(g, [P(x1, y0, GZ), P(x1, y1, GZ), P(x1, y1, GZ - T), P(x1, y0, GZ - T)], '#8e84a4'); line(g, P(x1, y0, GZ)[0], P(x1, y0, GZ)[1], P(x1, y1, GZ)[0], P(x1, y1, GZ)[1], '#cdc5de'); line(g, P(x1, y0, GZ - T + 1)[0], P(x1, y0, GZ - T + 1)[1], P(x1, y1, GZ - T + 1)[0], P(x1, y1, GZ - T + 1)[1], '#6a6082'); }
    }
    slabFaces(1.0, 0, NX, 1.0, { iy: true, ix: true });
    slabFaces(0, 1.0, 1.0, NY, { iy: true, ix: true });
    // the L corner: the left slab's +ix face continues along the right slab's lower front edge (redraw the inner corner top)
    poly(g, [P(0, 0, GZ), P(1.0, 0, GZ), P(1.0, 1.0, GZ), P(0, 1.0, GZ)], '#cbc3dc');
    // gold runner on the gallery floors
    function runner(x0, y0, x1, y1) { poly(g, [P(x0, y0, GZ), P(x1, y0, GZ), P(x1, y1, GZ), P(x0, y1, GZ)], GOLDD); var e = 0.05; poly(g, [P(x0 + e, y0 + e, GZ), P(x1 - e, y0 + e, GZ), P(x1 - e, y1 - e, GZ), P(x0 + e, y1 - e, GZ)], '#5a2f8a'); poly(g, [P(x0 + 0.13, y0 + 0.13, GZ), P(x1 - 0.13, y0 + 0.13, GZ), P(x1 - 0.13, y1 - 0.13, GZ), P(x0 + 0.13, y1 - 0.13, GZ)], '#6c40b4'); }
    runner(0.25, 0.3, NX - 0.2, 0.7); runner(0.3, 1.1, 0.7, NY - 0.2);
    // ---- railings (open edges): iron posts, a gold top rail, balusters; gaps where the three flights meet the gallery
    function post(x, y, z0, h) { var a = P(x, y, z0), b = P(x, y, z0 + h); line(g, a[0], a[1], b[0], b[1], IRON[1]); line(g, a[0] + 1, a[1], b[0] + 1, b[1], IRON[2]); R(g, b[0] - 1, b[1] - 1, 4, 2, GOLDD); R(g, b[0], b[1] - 1, 2, 1, GOLD); }
    function rail(x0, y0, x1, y1, z) {
      var a = P(x0, y0, z + 13), b = P(x1, y1, z + 13); line(g, a[0], a[1], b[0], b[1], GOLDD); line(g, a[0], a[1] - 1, b[0], b[1] - 1, GOLD);
      var c = P(x0, y0, z + 5), d = P(x1, y1, z + 5); line(g, c[0], c[1], d[0], d[1], IRON[2]);
    }
    function railing(x0, y0, x1, y1, z) {
      var n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.3)), k;
      for (k = 0; k <= n; k++) { var x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, p = P(x, y, z), q = P(x, y, z + 13); if (k > 0 && k < n) line(g, p[0], p[1], q[0], q[1], IRON[2]); }
      rail(x0, y0, x1, y1, z);
      for (k = 0; k <= n; k += 3) post(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, z, 13);
      post(x1, y1, z, 13);
    }
    railing(1.0, 1.0, NX - 0.1, 1.0, GZ);                              // right gallery front
    railing(NX - 0.05, 0.1, NX - 0.05, 1.0, GZ);                       // right gallery end
    railing(0.1, NY - 0.05, 1.0, NY - 0.05, GZ);                       // left gallery end
    var yy = 1.0, segs = [];                                           // left gallery front, with a gap at each lane
    LANES.forEach(function (ln) { segs.push([yy, ln]); yy = ln + FL_W; }); segs.push([yy, NY - 0.05]);
    segs.forEach(function (s) { if (s[1] - s[0] > 0.05) railing(1.0, s[0], 1.0, s[1], GZ); });
    // ---- wall sconces (candles with glow) and lanterns
    function sconce(wall, u, v) {
      var p = wp(wall, u, v); R(g, p[0] - 1, p[1] - 3, 3, 6, IRON[1]); R(g, p[0] - 3, p[1] + 1, 7, 2, IRON[2]); K.candle(p[0], p[1] + 1, 4, false);
    }
    sconce('R', 52, 100); sconce('R', 50, 40); sconce('R', 96, 40);
    sconce('L', 60, 40); sconce('L', 122, 40); sconce('L', 82, 40);
    // ---- eggs and statics -----------------------------------------------------------------------------
    // return door to the Wizard Hall
    var hd = wallRect('L', 88, 114, 0, 54);
    art.statics.unshift({ id: 'hall-door', x: hd.x, y: hd.y, w: hd.w, h: hd.h, stop: true, fn: function (sc) {
      var ok = false; try { ok = GW.Interior.go && GW.Interior.rooms().indexOf('hall') >= 0; } catch (e) { ok = false; }
      if (ok) GW.Interior.go('hall'); else if (sc && sc.say) sc.say('The door back to the Wizard Hall.'); } });
    // the four house doors: open each house's common room (v18.1; the common room's DORM door leads on to the bedroom; text fallback if a room is missing)
    [['R', 9, 0], ['R', 107, 1], ['L', 11, 2], ['L', 65, 3]].forEach(function (d) {
      var r = wallRect(d[0], d[1] - 2, d[1] + 26, GZ, GZ + 54), h = HOUSES[d[2]];
      add({ id: 'door-' + h.key, x: r.x, y: r.y, w: r.w, h: r.h, stop: true, fn: function (sc) {      // v18.1: opens the house common room when it is registered
        var room = 'common-' + h.key, ok = false; try { ok = GW.Interior.go && GW.Interior.rooms().indexOf(room) >= 0; } catch (e) { ok = false; }
        if (ok) GW.Interior.go(room); else if (sc && sc.say) sc.say(h.text); } });
    });
    // sealed classroom arches
    [14, 104].forEach(function (u, k) {
      var r = wallRect('R', u, u + 26, 0, 52), room = ['class-charms', 'class-beasts'][k];
      add({ id: 'classroom-' + k, x: r.x, y: r.y, w: r.w, h: r.h, stop: true, fn: function (sc) {      // v16: opens the classroom when it is registered (text fallback if a room is missing)
        var ok = false; try { ok = GW.Interior.go && GW.Interior.rooms().indexOf(room) >= 0; } catch (e) { ok = false; }
        if (ok) GW.Interior.go(room); else if (sc && sc.say) sc.say(['The classroom doors are chained. A note says: "Opening when the stairs agree on a floor plan."', 'Sealed classroom. Faint chalk-scratching from within: someone is already late for a lesson that does not exist yet.'][k]); } });
    });
    var cdr = wallRect('L', 21, 51, 0, 56);          // v18: the garden gate to the Academy Courtyard
    add({ id: 'courtyard-door', x: cdr.x, y: cdr.y, w: cdr.w, h: cdr.h, stop: true, fn: function (sc) {
      var ok = false; try { ok = GW.Interior.go && GW.Interior.rooms().indexOf('courtyard') >= 0; } catch (e) { ok = false; }
      if (ok) GW.Interior.go('courtyard'); else if (sc && sc.say) sc.say('An iron garden gate, ajar. Beyond it: grass, a fountain, and the sound of someone eating lunch loudly.'); } });
    // v20: the two new classroom arches (text fallback when a room is missing)
    [['L', 59, 'class-runes', 'A doorway full of drifting violet glyphs. One of them asks you a riddle, then refuses to say whether you got it right.'], ['R', 56, 'class-music', 'A curtained arch. From inside: a tuba, very shyly, then nothing at all, as if it heard you.']].forEach(function (a) {
      var r = wallRect(a[0], a[1] - 2, a[1] + 24, 0, 52);
      add({ id: a[2] + '-arch', x: r.x, y: r.y, w: r.w, h: r.h, stop: true, fn: function (sc) {
        var ok = false; try { ok = GW.Interior.go && GW.Interior.rooms().indexOf(a[2]) >= 0; } catch (e) { ok = false; }
        if (ok) GW.Interior.go(a[2]); else if (sc && sc.say) sc.say(a[3]); } });
    });
    var nb = wallRect('R', 86, 102, 14, 46);
    add({ id: 'notice', x: nb.x, y: nb.y, w: nb.w, h: nb.h, texts: ['NOTICE: The staircase timetable is available on request, but it moves.', 'NOTICE: Please do not feed the third step. It bites.', 'NOTICE: Lost: one left shoe. Found: the left shoe, going up. It is not lost; it is climbing.', 'NOTICE: Moving stairs yield to moving students. Moving students yield to moving pudding.'] });
    var wn = wallRect('R', 61, 93, GZ + 6, GZ + 62);
    add({ id: 'big-window', x: wn.x, y: wn.y, w: wn.w, h: wn.h, texts: ['The window shows today\'s sky. The stairs like to check it before choosing a direction.', 'Four colours in the roundel for four houses. The sky is just a guest.'] });
    // the compass rose on the floor
    var cp = P(RC[0], RC[1], 0);
    add({ id: 'compass', x: cp[0] - 36, y: cp[1] - 19, w: 72, h: 38, texts: ['A compass rose inlaid in four house colours. Every point insists it is North.', 'Stand on the middle and the stairs briefly pretend to stand still.'] });
    // snoring portrait (egg): the middle portrait on the left ground wall
    var sr = wallRect('L', 106, 123, 84, 109);
    art.statics.unshift({ id: 'portrait-snore', egg: 'portrait-snore', x: sr.x, y: sr.y, w: sr.w, h: sr.h,
      text: 'The old wizard in the frame is snoring so hard the frame rattles. A small bird has nested in his beard. The bird is snoring too.',
      fn: function (sc) { if (sc.snore) sc.snore(true); } });
    var sp = wp('L', 123, 108); art.eggs['portrait-snore'] = { sx: sp[0] + 1, sy: sp[1] - 2 };
    art.snoreAt = wp('L', 118, 104);
    // the loose step (egg, a wanderer)
    var lp = P(7.4, 3.2, 0); art.eggs['stair-shuffle'] = { sx: lp[0] + 6, sy: lp[1] - 16 };
    var rp = P(3.0, 3.3, 120); art.eggs['stairs-upside-reader'] = { sx: rp[0], sy: rp[1] };   // v29: moved onto the reader in tick
    // ---- moving pieces (canvases; sprites are made in build) ---------------------------------------------
    function flightTex(pal, N, rise, run, width, thick) {
      var zmax = N * rise, ox = Math.ceil(width * 16) + 3, oy = Math.ceil(zmax) + 3, Wd = ox + Math.ceil(N * run * 16) + 4, Hd = oy + Math.ceil((N * run + width) * 8) + 6, c = mk(Wd, Hd), q = c.g;
      function p(ix, iy, z) { return [ox + (ix - iy) * 16, oy + (ix + iy) * 8 - z]; }
      function pl(pts, col) { poly(q, pts.map(function (a) { return p(a[0], a[1], a[2]); }), col); }
      function ln(a, b, col) { var A = p(a[0], a[1], a[2]), B = p(b[0], b[1], b[2]); line(q, A[0], A[1], B[0], B[1], col); }
      var j, x0, x1, zt, zb;
      for (j = 0; j < N; j++) {                                           // far-side rail posts first
        x0 = j * run; zt = Math.round((N - j) * rise); if (j % 2 === 0) ln([x0 + run / 2, 0.05, zt], [x0 + run / 2, 0.05, zt + 12], IRON[2]);
      }
      for (j = 0; j < N; j++) {
        x0 = j * run; x1 = x0 + run; zt = Math.round((N - j) * rise); zb = zt - thick;
        pl([[x0, 0, zt], [x1, 0, zt], [x1, width, zt], [x0, width, zt]], pal.top);
        pl([[x0, width, zt], [x1, width, zt], [x1, width, zb], [x0, width, zb]], pal.side);
        pl([[x1, 0, zt], [x1, width, zt], [x1, width, zb], [x1, 0, zb]], pal.riser);
        ln([x1, 0, zt], [x1, width, zt], pal.hi); ln([x0, width, zt], [x1, width, zt], pal.hi);
        ln([x1, 0, zb], [x1, width, zb], pal.glow); ln([x0, width, zb], [x1, width, zb], pal.glowD);
      }
      var prev = null;                                                     // near-side handrail
      for (j = 0; j < N; j++) {
        x0 = j * run + run / 2; zt = Math.round((N - j) * rise);
        if (j % 2 === 0) { ln([x0, width - 0.04, zt], [x0, width - 0.04, zt + 12], IRON[1]); var tp = p(x0, width - 0.04, zt + 12); R(q, tp[0] - 1, tp[1] - 1, 3, 2, GOLDD); }
        var pt = [x0, width - 0.04, zt + 12]; if (prev) { var A = p(prev[0], prev[1], prev[2]), B = p(pt[0], pt[1], pt[2]); line(q, A[0], A[1] - 1, B[0], B[1] - 1, GOLD); line(q, A[0], A[1], B[0], B[1], GOLDD); } prev = pt;
      }
      return { c: c.c, g: q, w: Wd, h: Hd, ox: ox, oy: oy, mask: null };
    }
    var PALS = [
      { top: '#e0d8ee', side: '#a99fbd', riser: '#8e84a4', hi: '#ffffff', glow: '#c8a0ff', glowD: '#8a60d8' },
      { top: '#d8e6ee', side: '#9fb4c0', riser: '#7f98a8', hi: '#ffffff', glow: '#8ae6e0', glowD: '#4aa8b0' },
      { top: '#eee0d0', side: '#bda78e', riser: '#a38a72', hi: '#ffffff', glow: '#ffd070', glowD: '#c89030' }
    ];
    art.flights = PALS.map(function (pal) { return flightTex(pal, FL_N, FL_RISE, FL_RUN, FL_W, FL_T); });
    art.flights.forEach(function (f) { var d = f.g.getImageData(0, 0, f.w, f.h).data, m = new Uint8Array(f.w * f.h); for (var n = 0; n < m.length; n++) m[n] = d[n * 4 + 3] > 40 ? 1 : 0; f.mask = m; });
    art.drift = [flightTex(PALS[0], 5, 6, 0.45, 0.8, 8), flightTex(PALS[1], 4, 6, 0.45, 0.8, 8)];
    // v29: a brass destination plate per possible landing, and the upside-down reader (a Starmoth student) with his book
    art.plates = DESTS.map(function (d) { return plaqueCanvas([d.label], GOLD); });
    var RD = mk(12, 22), rq = RD.g;                                        // drawn right way up; shown flipped (feet on the underside of a flight)
    R(rq, 3, 0, 6, 1, OUT); R(rq, 2, 1, 8, 4, OUT); R(rq, 3, 1, 6, 3, '#6a4aa8'); R(rq, 5, 0, 2, 1, '#45307a'); R(rq, 1, 4, 10, 1, '#45307a');   // pointed house cap
    R(rq, 3, 5, 6, 5, OUT); R(rq, 4, 5, 4, 4, '#f0c8a0'); R(rq, 4, 7, 1, 1, '#3a2a30'); R(rq, 7, 7, 1, 1, '#3a2a30');                          // face, eyes down at the book
    R(rq, 2, 10, 8, 10, OUT); R(rq, 3, 10, 6, 9, '#6a4aa8'); R(rq, 3, 10, 6, 1, '#e8e0ff'); R(rq, 5, 11, 2, 1, '#f2c44e');                     // robe, collar, house pin
    R(rq, 1, 12, 10, 4, OUT); R(rq, 2, 12, 8, 3, '#c8503a'); R(rq, 6, 12, 1, 3, '#f2e8d0');                                                  // the open book held up
    R(rq, 3, 20, 2, 2, '#2a1a20'); R(rq, 7, 20, 2, 2, '#2a1a20');                                                                             // shoes
    art.readerTex = RD.c;
    var BK = mk(8, 6); R(BK.g, 0, 0, 8, 6, OUT); R(BK.g, 1, 1, 6, 4, '#c8503a'); R(BK.g, 4, 1, 1, 4, '#f2e8d0'); art.bookTex = BK.c;
    var CT = mk(3, 9); R(CT.g, 0, 0, 3, 9, '#fff1d8'); R(CT.g, 2, 0, 1, 9, '#e6cfa8'); R(CT.g, 0, 0, 1, 2, '#ffffff'); R(CT.g, 0, 8, 3, 1, GOLDD); art.candleTex = CT.c;
    var HT = mk(41, 41); halo(HT.g, 20, 20, 20, '#ffb860', 0.55); art.haloTex = HT.c;
    var ST = mk(30, 15);                                                   // the loose step: two walking frames
    for (var f = 0; f < 2; f++) {
      var bx = f * 15;
      R(ST.g, bx + 2, 12 - f, 3, 3, '#6a4aa8'); R(ST.g, bx + 10, 13 - (1 - f), 3, 2, '#6a4aa8');       // stubby feet
      R(ST.g, bx + 1, 5, 13, 8, OUT); R(ST.g, bx + 2, 6, 11, 6, '#9a8fc4'); R(ST.g, bx + 2, 6, 11, 1, '#d8d0ee'); R(ST.g, bx + 2, 11, 11, 1, '#6e6486');
      R(ST.g, bx + 5, 2, 9, 4, OUT); R(ST.g, bx + 6, 3, 7, 2, '#d8d0ee');
      R(ST.g, bx + 4, 8, 2, 2, '#ffffff'); R(ST.g, bx + 9, 8, 2, 2, '#ffffff'); R(ST.g, bx + 5, 9, 1, 1, '#2b2140'); R(ST.g, bx + 10, 9, 1, 1, '#2b2140');
    }
    art.stepTex = ST.c;
    L.finishKit(K);
    ART = art;
    return art;
  }

  // ------------------------------------------------------------------ overlays (window glass by day / dusk / night, sun shaft)
  function overlays() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function hv(v) { return WH - 1 - v; }          // wall-space row for a height above the floor
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), q = w.g, r = rng(kind === 'night' ? 3 : kind === 'dusk' ? 2 : 1), y, u;
      var sky = kind === 'day' ? ['#7fb8e8', '#cfe6f8'] : kind === 'dusk' ? ['#5a3a8a', '#f0a080'] : ['#0e0c2e', '#2a2468'], u0 = 64, uw = 26, v0 = GZ + 8, vh = 50, rd = uw / 2;
      for (u = 0; u < uw; u++) {
        var dx = u + 0.5 - rd, top = v0 + vh - rd + Math.sqrt(Math.max(0, rd * rd - dx * dx)), hh = Math.round(top - v0);
        for (y = 0; y < hh; y++) {
          var col = mix(sky[0], sky[1], 1 - y / Math.max(1, hh)), mull = (u === 12 || u === 13) || (y === 20) || (y === 36);
          if (y > hh - 14) {                                                // roundel: four house colours
            var q4 = (u < 13 ? 0 : 1) + ((y - (hh - 14)) < 7 ? 2 : 0); col = [HOUSES[0].c, HOUSES[1].c, HOUSES[2].c, HOUSES[3].c][q4];
            if (kind === 'night') col = mix(col, '#101030', 0.6); else if (kind === 'dusk') col = mix(col, '#f0a080', 0.2);
          }
          if (mull) col = '#2b2840';
          R(q, u0 + u, hv(v0 + y), 1, 1, col);
        }
      }
      if (kind === 'night') { for (u = 0; u < uw; u += 2) if (r() < 0.4) R(q, u0 + u, hv(v0 + 2 + (r() * 24 | 0)), 1, 1, r() < 0.25 ? '#ffe9a0' : '#e8eefc'); R(q, u0 + 18, hv(v0 + 28), 4, 4, '#fff2c0'); R(q, u0 + 19, hv(v0 + 29), 4, 4, '#0e0c2e'); }
      if (kind === 'day') { R(q, u0 + 3, hv(v0 + 24), 7, 2, '#ffffff'); R(q, u0 + 5, hv(v0 + 26), 4, 2, '#ffffff'); R(q, u0 + 15, hv(v0 + 32), 7, 2, '#eef6ff'); }
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    out.door = mk(G.RW, G.RH).c;
    var S = mk(G.RW, G.RH);
    poly(S.g, [P(4.0, 0, 128), P(5.6, 0, 128), P(7.4, 3.8, 0), P(5.9, 4.0, 0)], 'rgba(255,226,160,0.30)');
    out.shaft = S.c;
    return out;
  }

  // ------------------------------------------------------------------ the room
  function smooth(a, b, x) { var k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }
  function alphaAt(obj, x, y) { x = Math.floor(x); y = Math.floor(y); if (!obj.mask || x < 0 || y < 0 || x >= obj.w || y >= obj.h) return false; return obj.mask[y * obj.w + x] === 1; }
  var FLIGHT_LINES = ['A moving stair, mid-shuffle. It pretends it was always here.', 'This flight leads up. Or sideways. Mostly up.', 'The stair hums a tiny marching song and keeps in step with itself.', 'Do not trust the third step. It trusts nobody.', 'It swapped places with its neighbour and neither of them mentions it.'];
  var T0P = 'gwi-staircase-', WH_ROOM = GEOM.wh;
  function creak() { try { if (GW.Audio && GW.Audio.roomCue) GW.Audio.roomCue('creak'); } catch (e) { /* audio is optional */ } }
  function has(room) { try { return !!(GW.Interior.go && GW.Interior.rooms().indexOf(room) >= 0); } catch (e) { return false; } }
  // v29: tap a flight to ride it to wherever it lands right now (an upside-down one politely refuses)
  function rideFlight(sc, f) {
    var st = sc.stair; if (!st || st.ride) return;
    if (f.flip || (f.flipAmt || 0) > 0.2) { if (sc.say) sc.say(FLIP_LINES[(Math.random() * FLIP_LINES.length) | 0]); return; }
    var d = f.dest || destFor(f.k, L.timeNow ? L.timeNow() : 0.5);
    st.ride = { f: f, t: 0, dest: d, done: false }; creak();
    if (sc.say) sc.say('Riding the stairs to ' + d.label.charAt(0) + d.label.slice(1).toLowerCase() + '... ' + RIDE_LINES[(Math.random() * RIDE_LINES.length) | 0]);
  }
  function arrive(sc, d) {
    if (has(d.room)) { try { GW.Interior.go(d.room); return; } catch (e) { /* fall through to the line */ } }
    if (sc.say) sc.say(d.say + ' (The door is shut. The stairs shrug and bring you back.)');
  }
  function dropBookUp(sc) {
    var st = sc.stair, rd = st && st.reader; if (!rd || !rd.img.visible || rd.book.t > 0) return;
    var b = rd.book; b.x = rd.img.x; b.y = rd.img.y + 14; b.v = 0.02; b.t = 2600; b.img.setPosition(b.x, b.y).setVisible(true);
  }
  // v29: where each flight lands right now (changes through the day); room keys open when registered, otherwise the fallback line
  var DESTS = [
    { label: 'EMBER', room: 'common-ember', say: 'The stairs drop you at Ember Hart. The door is warm and smells faintly of toast.' },
    { label: 'RUNES', room: 'class-runes', say: 'The stairs drop you at Runes and Riddles. A glyph asks you a riddle on the way in.' },
    { label: 'TIDEWING', room: 'common-tidewing', say: 'The stairs drop you at Tidewing. A gull is shouting inside, in a friendly way.' },
    { label: 'HALL', room: 'hall', say: 'The stairs, feeling lazy, take you back to the Wizard Hall.' },
    { label: 'THORNFOX', room: 'common-thornfox', say: 'The stairs drop you at Thornfox. Something small is rustling in a very organised way.' },
    { label: 'MUSIC', room: 'class-music', say: 'The stairs drop you at the Music Room. A tuba says hello, shyly.' },
    { label: 'STARMOTH', room: 'common-starmoth', say: 'The stairs drop you at Starmoth. The keyhole is full of tiny stars.' },
    { label: 'CHARMS', room: 'class-charms', say: 'The stairs drop you at the Charms classroom, slightly late.' },
    { label: 'GARDEN', room: 'courtyard', say: 'The stairs, against all architecture, open onto the Academy Courtyard.' },
    { label: 'BEASTS', room: 'class-beasts', say: 'The stairs drop you at the Beasts classroom. Something in a crate says hello back.' }
  ];
  function destFor(k, t) { var h = Math.floor((((t % 1) + 1) % 1) * 12); return DESTS[(k * 3 + h * 7 + (h >> 1)) % DESTS.length]; }   // every in-game two hours, each flight re-aims
  var RIDE_LINES = ['Hold the rail. The stairs do not do refunds.', 'The flight shudders, swings, and thinks about it.', 'Please keep your feet inside the stair at all times.'];
  var FLIP_LINES = ['Whoops. That flight is upside down right now. It tips you gently back onto the gallery.', 'You step onto the upside-down flight. The flight politely declines. You are back on the gallery.'];
  var CANDLE_LINES = ['The candle drifts politely out of reach.', 'A floating candle. It insists it is "just resting".', 'This candle has never once dripped. It is very proud.'];

  GW.Interior.addRoom({
    key: 'staircase', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Great Staircase', sub: 'Griffinwood Academy', subClosed: 'The stairs are dozing',
    paint: paint, overlays: overlays,
    closed: function () { return false; },
    windowLine: function () { return 'The window shows today\'s sky.'; },
    build: function (sc, art) {
      // v14: ambience bed (airy hush, a slow creak, a faint chime); cleared when the room closes or we leave it
      (function () {
        function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
        sc.ambOn = true; amb('staircase');
        var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
        sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
      })();
      var A = sc.A, T0 = 'gwi-staircase-', cr = L.crisp, G = L.G(), r = rng(21), i;
      art.flights.forEach(function (f, k) { cr(sc, T0 + 'fl' + k, f.c); });
      art.drift.forEach(function (f, k) { cr(sc, T0 + 'dr' + k, f.c); });
      cr(sc, T0 + 'candle', art.candleTex); cr(sc, T0 + 'halo', art.haloTex); sc.frames(cr(sc, T0 + 'step', art.stepTex), 2, 15, 15);
      var st = sc.stair = { t: 0, swapT: 4000, swap: null, lane: [0, 1, 2], drift: [], candles: [], step: null, snoreT: 2500, hop: 0 };
      var ADDB = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
      art.plates.forEach(function (c, n) { cr(sc, T0 + 'pl' + n, c); });
      cr(sc, T0 + 'reader', art.readerTex); cr(sc, T0 + 'book', art.bookTex);
      // v29: flights pivot about their middle (so they can tilt and flip); each carries a brass plate naming where it lands right now
      st.fl = art.flights.map(function (f, k) {
        var im = A(sc.add.image(0, 0, T0 + 'fl' + k).setOrigin(0.5, 0.5).setDepth(120 + k));
        var pl = A(sc.add.image(0, 0, T0 + 'pl0').setOrigin(0.5, 1).setDepth(121 + k));
        return { img: im, plate: pl, tex: f, k: k, y: LANES[k], ph: k * 2.1, flip: 0, dest: null };
      });
      st.flipT = 9000 + Math.random() * 8000; st.flipping = null; st.ride = null;
      st.reader = { img: A(sc.add.image(0, 0, T0 + 'reader').setOrigin(0.5, 0).setFlipY(true).setDepth(160).setVisible(false)), j: 3, dir: 1, book: null };
      st.reader.book = { img: A(sc.add.image(0, 0, T0 + 'book').setOrigin(0.5, 0.5).setDepth(161).setVisible(false)), t: 0, y: 0, v: 0 };
      st.dr = art.drift.map(function (f, k) {
        var im = A(sc.add.image(0, 0, T0 + 'dr' + k).setOrigin(0, 0).setDepth(119).setAlpha(0.92)); return { img: im, tex: f, ph: k * 3.3, k: k };
      });
      // floating candles in the open air
      var spots = [[3.2, 2.2, 112], [6.0, 3.3, 124], [8.0, 6.4, 104], [4.4, 7.2, 98], [2.2, 6.6, 118], [7.4, 2.0, 96], [5.2, 5.6, 132], [3.6, 4.4, 138]];
      spots.forEach(function (s, n) {
        var p = P(s[0], s[1], s[2]), c = { x: p[0], y: p[1], ph: r() * 6.28, n: n };
        c.halo = A(sc.add.image(p[0], p[1], T0 + 'halo').setDepth(5205).setBlendMode(ADDB));
        c.img = A(sc.add.image(p[0], p[1], T0 + 'candle').setOrigin(0.5, 1).setDepth(300));
        c.fl = A(sc.add.image(p[0], p[1] - 9, 'gwi-flame', 'f' + (n % 3)).setOrigin(0.5, 1).setDepth(301));
        st.candles.push(c);
      });
      // the loose step wanders the floor
      var p0 = P(7.4, 3.2, 0);
      st.step = { x: 7.4, y: 3.2, tx: 7.4, ty: 3.2, wait: 1500, f: 0, ft: 0, hopT: 0, img: A(sc.add.image(p0[0], p0[1], T0 + 'step', 'f0').setOrigin(0.5, 1).setDepth(130)) };
      sc.snore = function (force) {
        var a = art.snoreAt; for (var z = 0; z < (force ? 3 : 1); z++) { var im = sc.puff(a[0] + 6 + z * 3, a[1] - 4 - z * 5, 'gwi-zzz', -12, 2600, 5240); if (im) im.setScale(1); }
      };
      sc.dyn.push(function (ax, ay) {
        var s = st.step, sp = s.img, hit, k;
        if (ax > sp.x - 9 && ax < sp.x + 9 && ay > sp.y - 15 && ay < sp.y + 1) {
          return { kind: 'static', s: { x: sp.x - 9, y: sp.y - 15, w: 18, h: 15, egg: 'stair-shuffle', fn: function () { s.hopT = 600; s.tx = s.x; s.ty = s.y; s.wait = 1800; }, text: 'A single loose stair trots about the floor like a lost puppy. Whenever you look straight at it, it pretends to be furniture.' } };
        }
        var rr = st.reader, ri = rr.img;
        if (ri.visible && ax > ri.x - 8 && ax < ri.x + 8 && ay > ri.y - 2 && ay < ri.y + 24) {
          return { kind: 'static', s: { x: ri.x - 8, y: ri.y - 2, w: 16, h: 26, egg: 'stairs-upside-reader', fn: function () { dropBookUp(sc); },
            text: 'A Starmoth student reading on the upside-down flight, perfectly calm. He drops his book. It falls UP. He sighs and goes to fetch it from the ceiling, which is his floor.' } };
        }
        for (k = st.fl.length - 1; k >= 0; k--) {
          var f = st.fl[k], lx = ax - (f.img.x - f.tex.w / 2), ly = ay - (f.img.y - f.tex.h / 2);
          if (f.flip > 0.5) ly = f.tex.h - 1 - ly;
          if (alphaAt(f.tex, lx, ly)) { var ff = f; return { kind: 'static', s: { x: ax - 6, y: ay - 8, w: 12, h: 8, fn: function () { rideFlight(sc, ff); } } }; }
        }
        for (k = 0; k < st.candles.length; k++) { var c = st.candles[k]; if (Math.abs(ax - c.img.x) < 6 && ay > c.img.y - 18 && ay < c.img.y + 1) return { kind: 'static', s: { x: c.img.x - 6, y: c.img.y - 18, w: 12, h: 18, texts: CANDLE_LINES } }; }
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.stair, art = sc.art; if (!st) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      var nt = L.nightOf(t), k;
      st.t += dt;
      // ---- flights (v29, restless): bigger bob and slide, a little tilt, swaps every 4-7 s between ANY two lanes (one lifts over the other);
      //      now and then one flight flips upside down and docks under the ceiling with a calm reader on it; each flight's plate names its landing
      st.swapT -= dt;
      if (!st.swap && !st.ride && st.swapT <= 0) {
        var la = (Math.random() * 3) | 0, lb = (la + 1 + ((Math.random() * 2) | 0)) % 3, fa = -1, fb = -1;
        st.fl.forEach(function (f) { if (st.lane[f.k] === la) fa = f.k; if (st.lane[f.k] === lb) fb = f.k; });
        if (fa >= 0 && fb >= 0 && !st.fl[fa].flip && !st.fl[fb].flip) { st.swap = { a: fa, b: fb, la: la, lb: lb, t: 0, dur: 2400 }; creak(); }
        st.swapT = 4000 + Math.random() * 3000;
      }
      st.flipT -= dt;
      if (!st.flipping && st.flipT <= 0) {
        var cand = st.fl.filter(function (f) { return !(st.swap && (f.k === st.swap.a || f.k === st.swap.b)) && !(st.ride && st.ride.f === f); });
        var up = st.fl.filter(function (f) { return f.flip; })[0];
        if (up) { st.flipping = { f: up, t: 0, dur: 1800, to: 0 }; creak(); }
        else if (cand.length) { st.flipping = { f: cand[(Math.random() * cand.length) | 0], t: 0, dur: 1800, to: 1 }; creak(); }
        st.flipT = up ? 14000 + Math.random() * 10000 : 14000 + Math.random() * 6000;   // stays flipped ~15-20 s, then upright for a while
      }
      var fp = st.flipping;
      if (fp) { fp.t += dt; var fs = Math.min(1, fp.t / fp.dur); fp.f.flipAmt = fp.to ? fs : 1 - fs; if (fs >= 1) { fp.f.flip = fp.to; fp.f.flipAmt = fp.to; st.flipping = null; } }
      var sw = st.swap, s = 0;
      if (sw) { sw.t += dt; s = Math.min(1, sw.t / sw.dur); }
      st.fl.forEach(function (f) {
        var lane = st.lane[f.k], iy = LANES[lane], lift = 0, z = Math.sin(st.t / 800 + f.ph) * 3, tilt = Math.sin(st.t / 1700 + f.ph) * 2.2;
        iy += Math.sin(st.t / 2100 + f.ph) * 0.16;
        if (sw && (f.k === sw.a || f.k === sw.b)) {
          var e = s * s * (3 - 2 * s), from = LANES[f.k === sw.a ? sw.la : sw.lb], to = LANES[f.k === sw.a ? sw.lb : sw.la]; iy = from + (to - from) * e + Math.sin(st.t / 2100 + f.ph) * 0.05;
          if (f.k === sw.a) lift = Math.sin(s * Math.PI) * 14;
          tilt += Math.sin(s * Math.PI) * (f.k === sw.a ? 5 : -3);
        }
        if (st.ride && st.ride.f === f) { var rk = Math.min(1, st.ride.t / 1100); tilt += Math.sin(rk * Math.PI * 3) * 4; z += Math.sin(rk * Math.PI) * 6; }
        var fa2 = f.flipAmt || 0, fe = fa2 * fa2 * (3 - 2 * fa2), up2 = fe * 88;                 // flips: rises to just under the ceiling, turning over at the midpoint
        var p = P(1.0, iy, 0), x = Math.round(p[0] - f.tex.ox + f.tex.w / 2), y = Math.round(p[1] - f.tex.oy + f.tex.h / 2 - z - lift - up2);
        f.img.setPosition(x, y).setAngle(tilt * (1 - Math.sin(fa2 * Math.PI) * 0.5) + Math.sin(fa2 * Math.PI) * 14).setFlipY(fa2 > 0.5);
        f.img.setDepth(120 + (lift > 0.5 ? 5 : f.k) + (fe > 0.5 ? 20 : 0));
        // the plate rides at the top landing (the gallery end); hidden while flipped
        f.dest = destFor(f.k, t);
        var pi = DESTS.indexOf(f.dest), top = P(1.25, iy + 0.5, 0);
        f.plate.setTexture(T0P + 'pl' + pi).setPosition(Math.round(top[0]), Math.round(top[1] - FL_N * FL_RISE - 14 - z - lift - up2)).setVisible(fa2 < 0.2).setDepth(f.img.depth + 0.5);
      });
      if (sw && s >= 1) { st.lane[sw.a] = sw.lb; st.lane[sw.b] = sw.la; st.swap = null; }
      // ---- the upside-down reader: walks the underside of whichever flight is flipped (feet on the treads), turning the pages
      var rd = st.reader, uf = st.fl.filter(function (f) { return f.flip && !st.flipping; })[0];
      if (uf) {
        rd.j += rd.dir * dt / 2600; if (rd.j > 7) { rd.j = 7; rd.dir = -1; } if (rd.j < 2) { rd.j = 2; rd.dir = 1; }
        var jj = Math.floor(rd.j), tx = (jj + 0.5) * FL_RUN, tz = Math.round((FL_N - jj) * FL_RISE);
        var tp = [uf.tex.ox + (tx - 0.5) * 16, uf.tex.oy + (tx + 0.5) * 8 - tz];                  // the tread top in the flight's own pixels
        var fx = uf.img.x - uf.tex.w / 2 + tp[0], fy = uf.img.y - uf.tex.h / 2 + (uf.tex.h - 1 - tp[1]);
        rd.img.setPosition(Math.round(fx), Math.round(fy) + 1).setVisible(true).setFlipX(rd.dir < 0).setDepth(uf.img.depth + 1);
      } else rd.img.setVisible(false);
      var bk = rd.book;
      if (bk.t > 0) {
        bk.t -= dt; bk.v += dt * 0.0006; bk.y -= bk.v * dt;
        var ceil = P(1.0, 1.0, WH_ROOM)[1] + 20;
        if (bk.y < ceil) { bk.y = ceil; bk.v = -bk.v * 0.3; }
        bk.img.setPosition(bk.x, Math.round(bk.y)).setVisible(bk.t > 0).setAngle(bk.t / 6);
      } else bk.img.setVisible(false);
      if (sc.sparks && sc.sparks['stairs-upside-reader']) sc.sparks['stairs-upside-reader'].setPosition(rd.img.x + 8, rd.img.y + 12).setVisible(rd.img.visible);
      // ---- a ride in progress: after the sway, off you go
      if (st.ride) { st.ride.t += dt; if (st.ride.t >= 1100 && !st.ride.done) { st.ride.done = true; arrive(sc, st.ride.dest); } if (st.ride.t > 2600) st.ride = null; }
      // ---- drifting stair fragments near the ceiling
      st.dr.forEach(function (d) {
        var ix = 4.6 + d.k * 2.4 + Math.sin(st.t / 5200 + d.ph) * 0.9, iy = 3.4 + d.k * 2.2 + Math.cos(st.t / 4300 + d.ph) * 1.0, z = 112 + d.k * 14 + Math.sin(st.t / 1500 + d.ph) * 3;
        var p = P(ix, iy, z); d.img.setPosition(Math.round(p[0] - d.tex.ox), Math.round(p[1] - d.tex.oy));
      });
      // ---- candles
      st.candles.forEach(function (c, n) {
        var by = Math.sin(st.t / 1100 + c.ph) * 2.2, bx = Math.sin(st.t / 2600 + c.ph * 2) * 1.2;
        c.img.setPosition(Math.round(c.x + bx), Math.round(c.y + by)); c.fl.setPosition(Math.round(c.x + bx), Math.round(c.y + by) - 8).setFrame('f' + ((Math.floor(time / 150) + n) % 3));
        c.halo.setPosition(Math.round(c.x + bx), Math.round(c.y + by) - 10).setAlpha(0.22 + 0.55 * nt.k);
      });
      // ---- the loose step
      var sp = st.step; sp.wait -= dt; sp.ft += dt; if (sp.ft > 200) { sp.ft = 0; sp.f = 1 - sp.f; }
      var dx = sp.tx - sp.x, dy = sp.ty - sp.y, d = Math.hypot(dx, dy);
      if (d > 0.04) { var stp = 0.7 * dt / 1000; sp.x += dx / d * Math.min(stp, d); sp.y += dy / d * Math.min(stp, d); }
      else if (sp.wait <= 0) { sp.tx = 6.4 + Math.random() * 2.2; sp.ty = 2.0 + Math.random() * 5.4; sp.wait = 2500 + Math.random() * 4500; }
      sp.hopT = Math.max(0, sp.hopT - dt);
      var hop = sp.hopT > 0 ? Math.abs(Math.sin(sp.hopT / 600 * Math.PI * 2)) * 8 : 0, pp = P(sp.x, sp.y, 0);
      sp.img.setPosition(Math.round(pp[0]), Math.round(pp[1] - hop)).setFrame('f' + (d > 0.04 ? sp.f : 0)).setFlipX(dx - dy < 0);
      if (sc.sparks && sc.sparks['stair-shuffle']) sc.sparks['stair-shuffle'].setPosition(Math.round(pp[0] + 7), Math.round(pp[1] - 17 - hop));
      // ---- the snoring portrait
      st.snoreT -= dt; if (st.snoreT <= 0) { st.snoreT = 4200 + Math.random() * 2000; if (sc.snore) sc.snore(false); }
      void art;
    }
  });
  GW.Interior.EGGS.push(
    { id: 'stairs-upside-reader', room: 'staircase', label: 'A Starmoth student reading calmly on the underside of an upside-down flight. He drops his book, and it falls up.' },
    { id: 'portrait-snore', room: 'staircase', label: 'An old wizard in a gilded frame, snoring so hard the frame rattles. A small bird has nested in his beard. The bird is snoring too.' },
    { id: 'stair-shuffle', room: 'staircase', label: 'A single loose stair trotting about the floor like a lost puppy. Whenever you look straight at it, it pretends to be furniture.' }
  );
})();
