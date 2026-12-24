/* Griffinwood Village - js/interior-tower.js (v15)
 * The Royal Tower Lookout: a small round-feeling stone lookout at the top of the Royal Wing's tower stair. Reached from the
 * Royal Wing hallway's tower-stair arch (GW.Interior.go('royal-tower'), see js/interior-bedroom.js); the stair down in its
 * left wall goes back with GW.Interior.go('royalhall'). No village door (noZone). Registers with GW.Interior.addRoom().
 * Two arched windows show the village from above (right wall) and the sea with the Brinehaven lighthouse and the keep's
 * pennant (left wall), each in day / dusk / night. Furniture: a brass spyglass on a tripod, a lookout stool, a chart table,
 * a village chart, a bell on an iron arm, Ser Bram's bucket. Moving pieces: a pigeon sentry on the sill (salutes when
 * clicked), a gull that crosses the village window by day, a pennant on the keep, the lighthouse winking at night, the
 * bell (swings and rings when clicked).
 * Eggs (room:'royal-tower'): 'tower-bell-ding' (the bell and its sign) and 'tower-pigeon-sentry' (Sergeant Crumb).
 * Audio: reuses the 'lighthouse' ambience bed (sea wash and creaks) through GW.Audio.setRoomAmbience (optional, fail soft).
 * All art, names and jokes are original. Load after js/interior.js (and after js/interior-bedroom.js).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX;
  var GEOM = { nx: 8, ny: 7, wh: 132 };
  var RC = [4.3, 3.8];                                              // the star rug centre (ix, iy)
  var ST = ['#ddd6c6', '#c8bfae', '#b0a692', '#928873', '#6e6656']; // warm stone ramp, light to dark
  var RWIN = { u0: 44, w: 36, v0: 34, h: 64 };                      // the village window (right wall, wall space)
  var LWIN = { u0: 34, w: 30, v0: 40, h: 54 };                      // the sea window (left wall)
  var DOOR = { u0: 82, w: 26 };                                     // the stair down (left wall)
  var BELL = { u: 98, v: 104 };                                     // where the bell's iron arm ends on the right wall
  var PIGEON = { u: 76, v: 32 };                                    // the sentry's perch on the village window's sill
  var FLAGP = { u: 40, v: 85 };                                     // the pennant's pole top on the keep in the sea window

  var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['111', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '111', '011'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'], W: ['101', '101', '101', '111', '101'], X: ['101', '101', '010', '101', '101'], Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink) {            // brass plaque with 3x5 pixel text (drawn unsheared so it stays readable)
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
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function smooth(a, b, x) { var k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }

  // ------------------------------------------------------------------ the two panoramas (top-down pictures, drawn as flat rectangles)
  function skyCols(kind) { return kind === 'day' ? ['#6fb0e6', '#d6ecfa'] : kind === 'dusk' ? ['#4a3a82', '#f6a47c'] : ['#0b0a2a', '#2a2468']; }
  function skyFill(q, w, h, kind, hz) {
    var s = skyCols(kind);
    for (var y = 0; y < hz; y++) R(q, 0, y, w, 1, mix(s[0], s[1], y / Math.max(1, hz - 1)));
  }
  function stars(q, w, hz, kind, r) {
    if (kind !== 'night') return;
    for (var i = 0; i < w * hz / 14; i++) R(q, r() * w | 0, r() * hz | 0, 1, 1, r() < 0.25 ? '#ffe9a0' : '#e8eefc');
  }
  function cloud(q, x, y, kind) {
    var c = kind === 'day' ? '#ffffff' : kind === 'dusk' ? '#f8c0a8' : '#3a3a78', d = kind === 'day' ? '#e0eefa' : kind === 'dusk' ? '#d88a98' : '#2a2a60';
    R(q, x + 2, y, 7, 2, c); R(q, x, y + 2, 12, 2, c); R(q, x + 3, y + 4, 8, 1, d); R(q, x + 5, y - 1, 3, 1, c);
  }
  function panoVillage(kind) {                   // the village from above (36 x 64)
    var w = RWIN.w, h = RWIN.h, c = cvs(w, h), q = c.g, r = rng(kind === 'night' ? 31 : kind === 'dusk' ? 21 : 11), x, y, i, hz = 33;
    skyFill(q, w, h, kind, hz); stars(q, w, 28, kind, r);
    if (kind === 'day') { R(q, 24, 7, 5, 5, '#fff6c0'); R(q, 25, 6, 3, 7, '#fff6c0'); R(q, 23, 8, 7, 3, '#fff6c0'); R(q, 25, 8, 3, 3, '#fffdf0'); cloud(q, 4, 12, kind); cloud(q, 18, 20, kind); }
    else if (kind === 'dusk') { R(q, 4, 24, 12, 9, '#ffcf8a'); R(q, 5, 23, 10, 11, '#ffcf8a'); R(q, 6, 25, 8, 7, '#fff0b8'); cloud(q, 17, 14, kind); cloud(q, 3, 8, kind); }
    else { R(q, 24, 7, 6, 6, '#fff2c0'); R(q, 25, 7, 5, 6, '#0e0c2e'); R(q, 24, 8, 1, 4, '#fff2c0'); R(q, 25, 6, 3, 1, '#fff2c0'); R(q, 25, 13, 3, 1, '#fff2c0'); cloud(q, 6, 17, kind); }
    // sea band and the far isle
    var sea = kind === 'day' ? ['#4f95c8', '#7fbcdc'] : kind === 'dusk' ? ['#6a5aa0', '#e89a98'] : ['#10143c', '#1c2260'];
    for (y = hz; y < 42; y++) R(q, 0, y, w, 1, mix(sea[1], sea[0], (y - hz) / 9));
    for (i = 0; i < 26; i++) R(q, r() * w | 0, hz + 1 + (r() * 8 | 0), 2, 1, kind === 'day' ? '#d8f0ff' : kind === 'dusk' ? '#ffd0b0' : '#2e3c8a');
    R(q, 22, hz - 1, 9, 2, kind === 'night' ? '#16183a' : '#5a7a88'); R(q, 24, hz - 2, 4, 1, kind === 'night' ? '#16183a' : '#5a7a88');
    R(q, 26, hz - 6, 1, 5, kind === 'night' ? '#6a7aa8' : '#f0f0f0'); R(q, 26, hz - 7, 1, 1, kind === 'night' ? '#ffe9a0' : '#a8433f');       // Brinehaven lighthouse
    R(q, 2, hz + 3, 1, 3, '#f4efe0'); R(q, 3, hz + 4, 2, 2, '#f4efe0'); R(q, 1, hz + 6, 5, 1, kind === 'night' ? '#2a2038' : '#6a4a2a');   // a far sailboat
    // rooftops: stepped gables, chimneys, trees; nearer ones lower and darker
    function roof(x0, yb, bw, bh, col, wall, dark) {
      var rc = dark ? mix(col, '#1a1030', 0.45) : col, wc = dark ? mix(wall, '#1a1030', 0.5) : wall;
      R(q, x0, yb - bh, bw, bh, wc); R(q, x0, yb - bh, bw, 1, mix(wc, '#000000', 0.15));
      var half = Math.ceil(bw / 2);
      for (var k = 0; k < half; k++) { R(q, x0 + k, yb - bh - k - 1, bw - 2 * k, 1, rc); if (k % 2 === 0) R(q, x0 + k, yb - bh - k - 1, bw - 2 * k, 1, mix(rc, '#ffffff', 0.12)); }
      R(q, x0 + bw - 4, yb - bh - half - 2, 2, 3, mix(wc, '#000000', 0.25));       // chimney
      if (kind !== 'day') { R(q, x0 + 2, yb - bh + 2, 1, 2, '#ffd070'); if (bw > 7) R(q, x0 + bw - 4, yb - bh + 2, 1, 2, '#ffd070'); }
      else R(q, x0 + 2, yb - bh + 2, 1, 2, '#6a8aa8');
    }
    function tree(cx, yb, rr, col) { ell(q, cx, yb - rr, rr, rr, mix(col, '#000000', kind === 'night' ? 0.55 : kind === 'dusk' ? 0.2 : 0)); R(q, cx, yb - 1, 1, 2, '#4a2e20'); R(q, cx - 1, yb - rr - 1, 2, 1, mix(col, '#ffffff', kind === 'night' ? 0.05 : 0.2)); }
    var RF = kind === 'night' ? '#4a3a6a' : '#b8433f', RB = kind === 'night' ? '#3a4a8a' : '#4a6ea8';
    roof(0, 47, 9, 5, RF, '#d8c8a8', kind === 'night'); roof(10, 46, 8, 4, RB, '#c8baa0', kind === 'night'); roof(21, 47, 9, 5, RF, '#d4c4a0', kind === 'night'); roof(31, 46, 6, 4, RB, '#c8baa0', kind === 'night');
    tree(19, 47, 3, '#4a8a3a'); tree(8, 50, 2, '#d870a8'); tree(30, 50, 3, '#6aa04a');
    roof(2, 55, 10, 6, RB, '#e0d0b0', kind === 'night'); roof(14, 55, 11, 7, RF, '#d8c8a8', kind === 'night'); roof(27, 55, 9, 6, RB, '#d0c0a0', kind === 'night');
    tree(13, 56, 3, '#d870a8'); tree(26, 57, 3, '#4a8a3a');
    // the plaza and its fountain, seen from above
    R(q, 12, 58, 12, 6, kind === 'night' ? '#4a4258' : '#d8b890'); ell(q, 18, 61, 4, 2, kind === 'night' ? '#2a3a8a' : '#6aaed8'); R(q, 17, 59, 2, 2, kind === 'night' ? '#8ab0e8' : '#f0fbff');
    for (x = 0; x < w; x += 3) R(q, x, 63, 2, 1, kind === 'night' ? '#2a2640' : '#8a8a78');
    R(q, 0, 63, w, 1, kind === 'night' ? '#16122a' : '#6e6656');
    return c.c;
  }
  function panoSea(kind) {                        // the sea, the isle and the keep's turret (30 x 54)
    var w = LWIN.w, h = LWIN.h, c = cvs(w, h), q = c.g, r = rng(kind === 'night' ? 41 : kind === 'dusk' ? 51 : 61), x, y, i, hz = 28;
    skyFill(q, w, h, kind, hz); stars(q, w, 22, kind, r);
    if (kind === 'day') { cloud(q, 14, 8, kind); cloud(q, 3, 17, kind); R(q, 22, 3, 4, 4, '#fff6c0'); }
    else if (kind === 'dusk') { R(q, 10, 22, 12, 6, '#ffcf8a'); R(q, 12, 20, 8, 8, '#ffcf8a'); R(q, 13, 22, 6, 5, '#fff0b8'); cloud(q, 3, 12, kind); }
    else { R(q, 6, 6, 5, 5, '#fff2c0'); R(q, 7, 6, 4, 5, '#0e0c2e'); cloud(q, 15, 14, kind); }
    var sea = kind === 'day' ? ['#4f95c8', '#8cc8e4'] : kind === 'dusk' ? ['#6a5aa0', '#f0a090'] : ['#10143c', '#222a70'];
    for (y = hz; y < h; y++) R(q, 0, y, w, 1, mix(sea[1], sea[0], (y - hz) / (h - hz)));
    for (i = 0; i < 52; i++) { var yy = hz + 2 + (r() * (h - hz - 4) | 0); R(q, r() * w | 0, yy, 2 + (yy - hz > 12 ? 1 : 0), 1, kind === 'day' ? '#e6f6ff' : kind === 'dusk' ? '#ffd8b8' : '#3a4c9a'); }
    if (kind === 'night') for (y = hz + 1; y < h; y += 2) R(q, 6 + (y % 4), y, 4, 1, '#cfe0ff');
    // Brinehaven Isle: a low green hump and the lighthouse
    var iso = kind === 'night' ? '#14183a' : kind === 'dusk' ? '#4a4a78' : '#5a9a6a';
    ell(q, 20, hz + 1, 8, 3, iso); R(q, 12, hz + 1, 16, 1, iso);
    R(q, 21, hz - 9, 3, 9, kind === 'night' ? '#8a9ac8' : '#f4f0e8'); R(q, 21, hz - 6, 3, 1, kind === 'night' ? '#4a5a98' : '#a8433f'); R(q, 21, hz - 3, 3, 1, kind === 'night' ? '#4a5a98' : '#a8433f');
    R(q, 20, hz - 11, 5, 2, kind === 'night' ? '#ffe9a0' : '#3a3a4a'); R(q, 21, hz - 12, 3, 1, '#a8433f');
    R(q, 27, hz - 1, 2, 3, kind === 'night' ? '#2a2a50' : '#d8c8a8'); if (kind !== 'day') R(q, 27, hz, 1, 1, '#ffd070');
    // a ship with a sail
    R(q, 3, hz + 6, 7, 2, kind === 'night' ? '#1a1830' : '#6a4a2a'); R(q, 5, hz, 1, 6, kind === 'night' ? '#2a2a50' : '#6a4a2a'); R(q, 6, hz + 1, 3, 4, kind === 'night' ? '#4a4a80' : '#f4efe0'); R(q, 3, hz + 3, 2, 3, kind === 'night' ? '#3a3a70' : '#f4efe0');
    // the keep's turret at the near left, with a pole (the pennant is a sprite)
    var tw = kind === 'night' ? ['#4a4660', '#2e2a48', '#201c38'] : kind === 'dusk' ? ['#a08898', '#7a6a82', '#52465e'] : ['#d2cab8', '#aca292', '#8a8070'];
    R(q, 0, 20, 10, h - 20, tw[1]); R(q, 0, 20, 10, 2, tw[0]); R(q, 8, 20, 2, h - 20, tw[2]);
    for (y = 24; y < h; y += 5) R(q, 0, y, 12, 1, tw[2]);
    for (x = 0; x < 10; x += 4) R(q, x, 17, 3, 3, tw[1]);                                     // crenels
    R(q, 5, 8, 1, 10, '#4a3a2a');                                                             // the pole
    R(q, 4, 7, 3, 1, GOLD);
    return c.c;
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
    // ---- floor: warm flagstones with a star-and-compass rug (deep teal, gold) in the middle
    function floorFn(ix, iy, x, y) {
      var dx = ix - RC[0], dy = iy - RC[1], rr = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
      if (rr < 2.2) {
        if (rr > 2.08) return '#2b2140';
        if (rr > 1.98) return GOLD;
        if (rr > 1.84) return ((x + y) & 3) === 0 ? '#3a6a7a' : '#2f5a6a';
        if (rr > 1.76) return GOLDD;
        var k = Math.abs(Math.cos(2 * a)), sr = 0.22 + 1.45 * Math.pow(k, 3.4);
        if (rr < 0.16) return '#fff2c0';
        if (rr < sr) return Math.sin(a) * Math.cos(a) > 0 ? '#f0c85a' : '#c8923a';
        if (rr > 1.0 && rr < 1.1) return GOLDD;
        return ((x * 3 + y * 5) % 9) === 0 ? '#2e6272' : (((x + y) & 1) ? '#244a58' : '#2a5666');
      }
      var r = Math.floor(iy / 0.8), off = (r % 2) * 0.5, cIx = Math.floor((ix + off) / 1.0), fu = (ix + off) - cIx, fv = iy / 0.8 - r;
      var base = ['#b8af9d', '#aea593', '#c0b7a5', '#a79e8c'][(cIx * 7 + r * 3) & 3];
      if (fu < 0.035 || fv < 0.07) return '#7a7261';
      if (((x * 13 + y * 7) % 17) === 0) base = mix(base, '#7a7261', 0.3);
      if (fu < 0.09 || fv < 0.15) base = mix(base, '#e6dfcd', 0.25);
      return base;
    }
    // ---- walls: stone courses, a timber beam under a stone cornice, two arched windows, a banner, a chart, the stair down
    function windowF(F, D, w) {
      archF(F, w.u0 - 4, w.w + 8, w.v0 - 3, w.h + 7, D(ST[4])); archF(F, w.u0 - 3, w.w + 6, w.v0 - 2, w.h + 5, D(ST[2])); archF(F, w.u0 - 1, w.w + 2, w.v0 - 1, w.h + 2, D(ST[3]));
      archF(F, w.u0, w.w, w.v0, w.h, D('#2a2560'));
      F(w.u0 - 6, w.v0 - 5, w.w + 12, 3, D(ST[0])); F(w.u0 - 6, w.v0 - 5, w.w + 12, 1, D(ST[4])); F(w.u0 - 6, w.v0 - 3, w.w + 12, 1, D(ST[3]));
      F(w.u0 + w.w / 2 - 2, w.v0 + w.h + 1, 5, 4, D(ST[0])); F(w.u0 + w.w / 2 - 2, w.v0 + w.h + 1, 1, 4, D(ST[2]));
    }
    function wallPaint(F, D, len, lit, r2) {
      var u, v;
      F(0, 0, len, WH, D(ST[1]));
      for (v = 0; v < WH; v += 9) { var off = (v / 9) % 2 ? 7 : 0; for (u = -off; u < len; u += 15) { var c = [ST[0], ST[1], ST[2], ST[1], ST[1]][(r2() * 5) | 0]; F(Math.max(0, u + 1), v + 1, 13, 7, D(c)); F(Math.max(0, u + 1), v + 7, 13, 1, D(ST[3])); F(Math.max(0, u + 1), v + 1, 13, 1, D(mix(c, '#ffffff', 0.25))); } }
      for (i = 0; i < len * WH / 40; i++) F(r2() * len | 0, r2() * WH | 0, 1, 1, D(ST[3]));
      F(0, 0, len, 10, D(ST[3])); F(0, 10, len, 2, D(ST[2])); F(0, 0, len, 1, D(ST[4]));                  // plinth
      for (u = 4; u < len - 4; u += 12) { F(u, 2, 8, 6, D(ST[2])); F(u, 7, 8, 1, D(ST[1])); }
      for (u = 6; u < len; u += 22) { F(u, 111, 6, 7, D(ST[3])); F(u + 1, 112, 4, 5, D(ST[2])); }          // corbels under the beam
      F(0, 118, len, 8, D(WOODD)); F(0, 125, len, 1, D(WOODH)); F(0, 118, len, 1, D(WOODX));              // timber beam
      for (u = 3; u < len; u += 11) F(u, 119, 1, 6, D(WOOD));
      F(0, 126, len, 6, D(ST[2])); F(0, 126, len, 1, D(ST[4])); F(0, 131, len, 1, D(ST[0]));              // cornice
      for (u = 2; u < len; u += 6) F(u, 127, 3, 4, D(ST[3]));
      if (lit) {
        windowF(F, D, RWIN);
        // royal banner (plum, gold crown) on the far left of this wall
        F(5, 121, 12, 1, D(GOLDD)); F(6, 80, 10, 41, D('#5a2a8a')); F(6, 80, 1, 41, D('#8a5ac0')); F(15, 80, 1, 41, D('#3a1a60'));
        F(6, 76, 3, 4, D('#5a2a8a')); F(13, 76, 3, 4, D('#5a2a8a')); F(9, 78, 4, 2, D('#3a1a60'));
        F(8, 100, 6, 4, D(GOLD)); F(8, 104, 1, 3, D(GOLD)); F(10, 104, 2, 3, D(GOLD)); F(13, 104, 1, 3, D(GOLD)); F(8, 100, 6, 1, D(GOLDH)); F(10, 105, 2, 1, D('#c83a5a'));
        F(7, 112, 8, 1, D(GOLD)); F(7, 84, 8, 1, D(GOLD));
        // the bell's iron arm and mount
        F(BELL.u - 3, BELL.v - 4, 4, 12, D(IRON[1])); F(BELL.u - 3, BELL.v - 4, 1, 12, D(IRON[2])); F(BELL.u - 2, BELL.v + 3, 14, 3, D(IRON[1])); F(BELL.u - 2, BELL.v + 5, 14, 1, D(IRON[0]));
        F(BELL.u + 10, BELL.v + 1, 2, 3, D(IRON[1]));
        // the village chart (parchment, pins, a red X)
        F(103, 34, 22, 31, D(WOODD)); F(104, 35, 20, 29, D('#e8d8a8')); F(104, 35, 20, 1, D('#f6ecc4')); F(104, 63, 20, 1, D('#c8b480'));
        F(106, 52, 8, 6, D('#8fb872')); F(108, 55, 6, 4, D('#8fb872')); F(112, 48, 9, 8, D('#8fb872')); F(116, 44, 5, 6, D('#a8c890'));
        F(115, 56, 7, 4, D('#7ab0d0')); F(105, 40, 8, 1, D('#8a7a5a')); F(105, 42, 12, 1, D('#8a7a5a')); F(105, 44, 6, 1, D('#8a7a5a'));
        F(110, 50, 2, 2, D('#c83a3a')); F(109, 51, 4, 1, D('#c83a3a')); F(118, 52, 2, 2, D('#4f86e0')); F(106, 58, 2, 2, D('#f2c44e'));
        F(104, 35, 2, 2, D('#c83a3a')); F(122, 35, 2, 2, D('#c83a3a'));
        // a sconce bracket pair for candles (the candles are drawn after the wall is sheared)
      } else {
        windowF(F, D, LWIN);
        // the stair down: stone arch, a dark stairwell with treads winding down, a rope rail
        var u0 = DOOR.u0, w = DOOR.w;
        archF(F, u0 - 3, w + 6, 0, 58, D(ST[4])); archF(F, u0 - 2, w + 4, 0, 56, D(ST[2])); archF(F, u0, w, 0, 52, D('#1a1222'));
        for (var k = 0; k < 7; k++) { var sv = 3 + k * 7, ink = mix('#9a8f7c', '#241a30', 0.1 + k * 0.1); F(u0 + 1 + k * 2, sv, w - 2 - k * 2, 3, D(ink)); F(u0 + 1 + k * 2, sv + 3, w - 2 - k * 2, 3, D(mix(ink, '#000000', 0.35))); }
        F(u0 + w - 3, 4, 1, 36, D(WOODD)); for (k = 0; k < 8; k++) F(u0 + w - 4, 10 + k * 4, 2, 1, D('#c8a868'));
        F(u0 - 1, 54, w + 2, 2, D(ST[0]));
        // a hook with a coil of rope and a hat, left wall, near the corner
        F(10, 60, 2, 2, D(IRON[1])); F(11, 50, 2, 12, D(IRON[2])); F(6, 44, 10, 8, D('#8a6a3a')); F(7, 45, 8, 1, D('#b88a4a')); F(7, 49, 8, 1, D('#6a4a2a')); F(6, 46, 10, 1, D('#6a4a2a'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 88, noWindow: true, door: { none: true, u0: 400 }, floorFn: floorFn, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    function plaqueAt(wall, u, v, lines, ink) { var cv = plaqueCanvas(lines, ink), p = wp(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('L', DOOR.u0 + DOOR.w / 2, 60, ['DOWN'], GOLDH);
    plaqueAt('R', BELL.u + 4, 82, ['RING'], GOLDH);
    plaqueAt('R', 114, 70, ['LOOKOUT'], '#e8d8a8');
    // ---- wall shade under the beam, a soft sill shadow, a soft floor shadow along the walls
    function sconce(wall, u, v) {
      var p = wp(wall, u, v); R(g, p[0] - 1, p[1] - 3, 3, 6, IRON[1]); R(g, p[0] - 3, p[1] + 1, 7, 2, IRON[2]); K.candle(p[0], p[1] + 1, 4, false);
    }
    sconce('R', 30, 70); sconce('R', 90, 56); sconce('L', 20, 70); sconce('L', 72, 62);
    // ---- the brass spyglass on a tripod, aimed at the village window
    var top = P(3.9, 1.5, 31);
    function shadowOn(cx, cy, rx, ry, a) { g.fillStyle = 'rgba(40,24,36,' + (a || 0.26) + ')'; var c = P(cx, cy, 0); for (var j2 = -ry; j2 <= ry; j2++) { var ww = Math.round(rx * Math.sqrt(1 - (j2 * j2) / (ry * ry + 0.01))); g.fillRect(c[0] - ww, c[1] + j2, ww * 2, 1); } }
    shadowOn(3.9, 1.5, 15, 5);
    [[3.5, 1.2], [4.3, 1.25], [3.9, 1.95]].forEach(function (f) { var b = P(f[0], f[1], 0); line(g, top[0], top[1], b[0], b[1], WOODD); line(g, top[0] + 1, top[1], b[0] + 1, b[1], WOOD); R(g, b[0] - 1, b[1], 3, 1, OUT); });
    var sa = P(3.7, 1.75, 33), sb = P(4.1, 0.55, 41);
    line(g, sa[0], sa[1] + 1, sb[0], sb[1] + 1, OUT); line(g, sa[0], sa[1], sb[0], sb[1], GOLDD); line(g, sa[0], sa[1] - 1, sb[0], sb[1] - 1, GOLD); line(g, sa[0] + 1, sa[1] - 2, sb[0] + 1, sb[1] - 2, GOLDH);
    [0.25, 0.6, 0.92].forEach(function (t) { var rx = Math.round(sa[0] + (sb[0] - sa[0]) * t), ry = Math.round(sa[1] + (sb[1] - sa[1]) * t); R(g, rx, ry - 2, 1, 4, OUT); R(g, rx + 1, ry - 2, 1, 3, '#7a4a2a'); });
    R(g, sa[0] - 1, sa[1] - 2, 3, 4, OUT); R(g, sa[0], sa[1] - 1, 1, 2, '#2a1a10');
    // ---- the lookout stool: a round seat with a plum cushion
    var sc0 = P(3.1, 2.7, 15); shadowOn(3.1, 2.7, 11, 4);
    [[2.85, 2.55], [3.35, 2.6], [3.1, 2.95]].forEach(function (f) { var b = P(f[0], f[1], 0); line(g, sc0[0], sc0[1] + 2, b[0], b[1], WOODD); line(g, sc0[0] + 1, sc0[1] + 2, b[0] + 1, b[1], WOOD); });
    ell(g, sc0[0], sc0[1] + 2, 10, 5, OUT); ell(g, sc0[0], sc0[1] + 1, 9, 4, WOOD); ell(g, sc0[0], sc0[1], 8, 3, '#7a3a8a'); ell(g, sc0[0] - 1, sc0[1] - 1, 4, 1, '#a868b8'); R(g, sc0[0] - 1, sc0[1], 3, 1, GOLD);
    art.stoolAt = sc0;
    // ---- the chart table: a small round table with a rolled map, a mug and a brass compass
    var tb = P(1.65, 4.45, 20); shadowOn(1.65, 4.45, 14, 5);
    [[1.3, 4.2], [2.0, 4.3], [1.7, 4.85]].forEach(function (f) { var b = P(f[0], f[1], 0); line(g, tb[0], tb[1] + 2, b[0], b[1], WOODD); line(g, tb[0] + 1, tb[1] + 2, b[0] + 1, b[1], WOOD); });
    ell(g, tb[0], tb[1] + 3, 14, 7, OUT); ell(g, tb[0], tb[1] + 2, 13, 6, WOOD); ell(g, tb[0], tb[1], 12, 5, '#d8b878'); ell(g, tb[0], tb[1] - 1, 10, 4, '#ecd9a8');
    line(g, tb[0] - 6, tb[1] - 1, tb[0] + 3, tb[1] + 1, '#8a7a5a'); line(g, tb[0] - 3, tb[1] + 1, tb[0] + 6, tb[1] - 1, '#8a7a5a'); R(g, tb[0] + 1, tb[1] - 1, 2, 2, '#c83a3a');
    R(g, tb[0] + 6, tb[1] - 6, 5, 6, OUT); R(g, tb[0] + 7, tb[1] - 5, 3, 4, '#d8d8e0'); R(g, tb[0] + 7, tb[1] - 5, 3, 1, '#fff'); R(g, tb[0] + 10, tb[1] - 4, 1, 3, OUT);   // the mug
    ell(g, tb[0] - 6, tb[1] + 2, 3, 2, GOLDD); ell(g, tb[0] - 6, tb[1] + 1, 2, 1, '#fff2c0'); R(g, tb[0] - 6, tb[1], 1, 2, '#c83a3a');                                      // compass
    art.tableAt = tb;
    // ---- Ser Bram's bucket
    K.isoBox(6.4, 0.7, 6.95, 1.25, 0, 10, '#b88250', '#9a663e', '#7a4a2a');
    var bk = P(6.675, 0.975, 10); ell(g, bk[0], bk[1], 7, 3, '#4a3a5a'); ell(g, bk[0], bk[1] - 1, 6, 2, '#6a8aa8'); line(g, bk[0] - 6, bk[1], bk[0], bk[1] - 9, IRON[1]); line(g, bk[0] + 6, bk[1], bk[0], bk[1] - 9, IRON[1]);
    art.bucketAt = P(6.675, 0.975, 5);
    // ---- statics ----------------------------------------------------------------------------------------
    var dr = wallRect('L', DOOR.u0 - 2, DOOR.u0 + DOOR.w + 2, 0, 56);
    art.statics.unshift({ id: 'stair-down', x: dr.x, y: dr.y, w: dr.w, h: dr.h, stop: true, fn: function (sc) {
      var rs = []; try { rs = GW.Interior.rooms ? GW.Interior.rooms() : []; } catch (e) { rs = []; }       // v20: down to the Tower Quarters first
      var to = rs.indexOf('tower-quarters') >= 0 ? 'tower-quarters' : rs.indexOf('royalhall') >= 0 ? 'royalhall' : null;
      if (to) GW.Interior.go(to); else if (sc && sc.say) sc.say('The stair down to the Royal Wing. A brass plate: "DOWN. Jesters, strictly."'); } });
    var bw = wallRect('R', BELL.u - 3, BELL.u + 14, BELL.v - 26, BELL.v + 8);
    art.statics.unshift({ id: 'tower-bell-ding', egg: 'tower-bell-ding', x: bw.x, y: bw.y, w: bw.w, h: bw.h,
      text: 'A brass bell on an iron arm. A sign says: "Ring once for fire. Twice for lunch. Three times for \'I have dropped the spyglass.\'" You ring it once. Somewhere far below, a cook looks up, hopeful.',
      fn: function (sc) { if (sc.ringBell) sc.ringBell(); } });
    var bp = wp('R', BELL.u + 10, BELL.v - 4); art.eggs['tower-bell-ding'] = { sx: bp[0] + 5, sy: bp[1] - 16 }; art.bellAt = wp('R', BELL.u + 5, BELL.v + 2);
    var sgr = P(3.9, 1.3, 20);
    add({ id: 'spyglass', x: sgr[0] - 14, y: sgr[1] - 22, w: 34, h: 38, texts: ['The brass spyglass points at the village. Through it: the baker waving at a loaf. The loaf is not waving back.', 'You peer through the spyglass. A very large eyelash looks back. Oh. It is your eyelash.', 'Through the spyglass: Brinehaven, its lighthouse, and a gull judging you. Everything is tiny and mostly fine.', 'A tag on the tripod says: "Property of the Royal Lookout. Do not point at the Queen. (She noticed.)"'] });
    var smp = P(2.3, 5.6, 0), smN = 0; add({ id: 'small-thane', x: smp[0] - 24, y: smp[1] - 36, w: 48, h: 44, fn: function (sc) {        // v51
      if (!sc.smallT) { sc.say('A sunny bit of floor, with nothing on it. It would suit somebody.', smp[0], smp[1] - 20, 'parch'); return; } sc.smallR = 1200;
      sc.say(['"HELLO! I live here now! I asked the King and he said yes before I\'d finished! There are ONE HUNDRED AND FOUR stairs! I\'ve been down them TWICE!"', '"Breakfast is at eight. And then there\'s ANOTHER one if you go to the kitchen and look sad. I\'ve told everybody."', '"I can see the statue from here. I\'m practising. Watch. This is noble." He holds very still for nearly two seconds.', '"The pigeon says I\'m a Junior Lookout. I have to salute. I fall over a bit when I salute."'][smN++ % 4], smp[0] + 6, smp[1] - 40, 'parch');
    } });
    add({ id: 'stool', x: art.stoolAt[0] - 11, y: art.stoolAt[1] - 6, w: 22, h: 26, text: 'The lookout stool. Three legs, one cushion, a lifetime of vigilance. The cushion has a dent shaped like a very tired lookout.' });
    add({ id: 'chart-table', x: art.tableAt[0] - 14, y: art.tableAt[1] - 9, w: 28, h: 20, texts: ['A table with a village map held down by a mug. The mug says "LOOKOUT\'S TEA. Strictly after the second bell."', 'On the table map: "X marks where the bucket went. Y marks where it came back. Z marks where we do not discuss."'] });
    var ch = wallRect('R', 103, 125, 34, 65);
    add({ id: 'chart', x: ch.x, y: ch.y, w: ch.w, h: ch.h, texts: ['A pinned chart of the village with notes: "Cat sighted here. Cat sighted there. Cat sighted everywhere. Cat."', 'The chart has a red X on the plaza. A note reads: "Where the fountain goes at night. (We do not know.)"'] });
    var bn = wallRect('R', 4, 18, 76, 122);
    add({ id: 'banner', x: bn.x, y: bn.y, w: bn.w, h: bn.h, text: 'The royal banner: a gold crown on plum. Under it, in smaller stitches: "Please admire from a safe distance."' });
    var wr = wallRect('R', RWIN.u0 - 4, RWIN.u0 + RWIN.w + 4, RWIN.v0 + 6, RWIN.v0 + RWIN.h);
    add({ id: 'window-village', x: wr.x, y: wr.y, w: wr.w, h: wr.h, texts: ['The village from above. The fountain looks like a coin someone dropped on purpose.', 'Everyone down there is thumbnail-sized. Do not wave. They will think you are a seagull.'] });
    var wl = wallRect('L', LWIN.u0 - 4, LWIN.u0 + LWIN.w + 4, LWIN.v0, LWIN.v0 + LWIN.h);
    add({ id: 'window-sea', x: wl.x, y: wl.y, w: wl.w, h: wl.h, texts: ['The sea, the far isle, and a lighthouse with a bad habit of winking.', 'A pennant on the keep snaps in the wind. It is the royal flag. It is also doing laundry impressions.'] });
    var hk = wallRect('L', 4, 18, 42, 62);
    add({ id: 'rope-hook', x: hk.x, y: hk.y, w: hk.w, h: hk.h, text: 'A coil of rope and a lookout\'s hat on a hook. The hat has a note: "Mine. If found, please return it to my head."' });
    add({ id: 'bucket', x: art.bucketAt[0] - 9, y: art.bucketAt[1] - 18, w: 18, h: 22, text: 'A bucket labelled "SER BRAM\'S. DO NOT BORROW." It has been borrowed. Twice. Both times it came back full of compliments.' });
    // ---- the sprites' paintings (canvases; the sprites are made in build) --------------------------------
    var BL = mk(48, 22);                                            // the bell: three swing frames, 16 x 22 each
    for (var f = 0; f < 3; f++) {
      var bx = f * 16, sw = f === 1 ? 1 : f === 2 ? -1 : 0;
      R(BL.g, bx + 7, 0, 2, 3, IRON[1]);
      var rows = [[3, 6], [2, 8], [2, 8], [1, 10], [1, 10], [0, 12], [0, 12], [0, 12], [0, 12], [0, 13]];
      rows.forEach(function (rw, yy) { var sh = Math.round(sw * yy / 9 * 1.5); R(BL.g, bx + 2 + rw[0] + sh, 3 + yy, rw[1], 1, OUT); R(BL.g, bx + 3 + rw[0] + sh, 3 + yy, Math.max(1, rw[1] - 2), 1, yy < 3 ? GOLDH : GOLD); R(BL.g, bx + 3 + rw[0] + sh, 3 + yy, 1, 1, GOLDH); R(BL.g, bx + 1 + rw[0] + rw[1] + sh, 3 + yy, 1, 1, GOLDD); });
      R(BL.g, bx + 2 + sh0(sw), 13, 12, 1, GOLDD); R(BL.g, bx + 6 + sw * 2, 14, 4, 3, OUT); R(BL.g, bx + 7 + sw * 2, 14, 2, 2, GOLDH);
    }
    function sh0(s) { return Math.round(s * 1.5); }
    art.bellTex = BL.c;
    var PG = mk(28, 15);                                            // the pigeon sentry: idle and salute, 14 x 15 each
    for (f = 0; f < 2; f++) {
      var px = f * 14;
      R(PG.g, px + 4, 7, 7, 6, OUT); R(PG.g, px + 5, 8, 5, 4, '#8a90a8'); R(PG.g, px + 5, 10, 5, 2, '#b4b8cc'); R(PG.g, px + 9, 8, 2, 3, '#6a6f8a');
      R(PG.g, px + 6, 5, 4, 4, OUT); R(PG.g, px + 7, 6, 3, 3, '#7ab0a8'); R(PG.g, px + 7, 6, 3, 1, '#a07ac0');
      R(PG.g, px + 7, 3, 4, 3, OUT); R(PG.g, px + 8, 3, 2, 2, '#4a6ea8'); R(PG.g, px + 7, 5, 4, 1, GOLD); R(PG.g, px + 9, 1, 1, 2, '#c83a5a');                         // cap with a plume
      R(PG.g, px + 6, 7, 1, 1, '#2a1a20'); R(PG.g, px + 4, 8, 2, 1, '#e8b050'); R(PG.g, px + 4, 7, 1, 1, '#e8b050');                                                 // eye, beak
      R(PG.g, px + 6, 13, 1, 2, '#c87a5a'); R(PG.g, px + 9, 13, 1, 2, '#c87a5a');
      if (f === 1) { R(PG.g, px + 9, 5, 1, 4, '#6a6f8a'); R(PG.g, px + 8, 4, 2, 1, '#6a6f8a'); R(PG.g, px + 8, 4, 1, 1, '#b4b8cc'); }                                   // wing at the cap: the salute
    }
    art.pigeonTex = PG.c;
    var GL = mk(36, 8);                                             // a gull: wings up, level, down (12 x 8 each)
    [[0, 1], [3, 2], [5, 4]].forEach(function (wv, n) {
      var gx = n * 12; R(GL.g, gx + 4, 3, 5, 2, '#fdfdfd'); R(GL.g, gx + 8, 3, 2, 1, '#f0f0f0'); R(GL.g, gx + 9, 4, 2, 1, '#e8b050'); R(GL.g, gx + 3, 4, 1, 1, '#d8d8e0');
      R(GL.g, gx + 2, wv[0] + 1, 3, 1, '#f4f4f8'); R(GL.g, gx + 0, wv[1] + 1, 2, 1, '#9a9aa8'); R(GL.g, gx + 5, wv[0] + 1, 3, 1, '#e8e8f0'); R(GL.g, gx + 8, wv[1] + 1, 2, 1, '#9a9aa8');
    });
    art.gullTex = GL.c;
    var FL = mk(36, 7);                                             // the pennant: three waving frames, 12 x 7 each
    for (f = 0; f < 3; f++) {
      for (var cx = 0; cx < 12; cx++) {
        var wave = Math.round(Math.sin(cx * 0.7 + f * 2.1) * 1.2), hh = Math.max(1, 5 - Math.floor(cx * 0.4));
        R(FL.g, f * 12 + cx, 1 + wave, 1, hh, cx < 3 ? '#8a5ac0' : '#5a2a8a'); if (cx > 1 && cx < 9) R(FL.g, f * 12 + cx, 2 + wave, 1, 1, GOLD);
      }
    }
    art.flagTex = FL.c;
    var LH = mk(21, 21); halo(LH.g, 10, 10, 10, '#fff2c0', 0.9); halo(LH.g, 10, 10, 4, '#ffffff', 0.9); art.lampTex = LH.c;     // the lighthouse winking
    var DU = mk(7, 5); R(DU.g, 3, 2, 1, 1, '#fff2c0'); art.dustTex = DU.c;
    L.finishKit(K);
    ART = art;
    return art;
  }

  // ------------------------------------------------------------------ overlays (window glass by day / dusk / night, sun shaft)
  function overlays() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function glass(wq, win, pan) {                 // copy a panorama into a window's arch, with mullions, onto a wall-space canvas
      var rd = win.w / 2, u, hh, dx, top;
      for (u = 0; u < win.w; u++) { dx = u + 0.5 - rd; top = win.v0 + win.h - rd + Math.sqrt(Math.max(0, rd * rd - dx * dx)); hh = Math.round(top - win.v0); wq.g.drawImage(pan, u, win.h - hh, 1, hh, win.u0 + u, WH - win.v0 - hh, 1, hh); }
      var m = '#2b2840'; R(wq.g, win.u0 + Math.floor(win.w / 2), WH - win.v0 - win.h, 1, win.h, m);
      R(wq.g, win.u0, WH - win.v0 - Math.round(win.h * 0.34), win.w, 1, m); R(wq.g, win.u0, WH - win.v0 - Math.round(win.h * 0.68), win.w, 1, m);
    }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), wR = mk(NX * 16, WH), wL = mk(NY * 16, WH);
      glass(wR, RWIN, panoVillage(kind)); glass(wL, LWIN, panoSea(kind));
      shearInto(Lc, wR.c, false); shearInto(Lc, wL.c, true); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    out.door = mk(G.RW, G.RH).c;
    var S = mk(G.RW, G.RH);
    poly(S.g, [P(2.85, 0, 96), P(4.95, 0, 96), P(6.4, 3.8, 0), P(4.3, 3.6, 0)], 'rgba(255,230,170,0.30)');
    out.shaft = S.c;
    return out;
  }

  // ------------------------------------------------------------------ the room
  var PIGEON_LINES = ['Chief Lookout Sergeant Crumb salutes with one wing. "Sky: present. Clouds: also present. Reporting for duty."', 'A tiny brass cap, a very straight back. A card pinned beside him reads: "Do not feed. He is on duty. (Crumbs accepted after the shift.)"', 'The pigeon salutes again. He has now saluted at three clouds and one gull. The gull did not salute back.'];
  var GULL_LINES = ['A gull glides past the window, and pretends it did not see you.'];

  GW.Interior.addRoom({
    key: 'royal-tower', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Royal Tower Lookout', sub: 'Above the Royal Wing', subClosed: 'The lookout is off duty',
    paint: paint, overlays: overlays,
    closed: function () { return false; },
    windowLine: function () { return 'The village is down there, being very small.'; },
    build: function (sc, art) {
      // v51: Small Thane lives here, once the griffins know you: the same drawing as at the Aerie, with a cushion and a suitcase
      try {
        if (GW.AerieHome && GW.AerieHome.done()) {
          var sp = L.P(2.3, 5.6, 0), B = mk(74, 40), bg = B.g, fk = function (f) { var k = 'gwi-tower-small' + f; if (!sc.textures.exists(k)) { var A0 = GW.AerieArt.small('perch', f); sc.textures.addCanvas(k, A0.c); } return k; }, A1 = GW.AerieArt.small('perch', 0);
          R(bg, 6, 18, 44, 10, '#2b2140'); R(bg, 8, 16, 40, 10, '#4a78c0'); R(bg, 10, 14, 36, 8, '#6a98dc'); R(bg, 14, 15, 28, 3, '#8ab4ec'); R(bg, 27, 17, 3, 2, '#f8d878'); R(bg, 54, 16, 18, 13, '#2b2140'); R(bg, 55, 17, 16, 11, '#d87848'); R(bg, 55, 21, 16, 1, '#a85a30'); R(bg, 60, 14, 6, 3, '#5a3420'); R(bg, 57, 23, 3, 3, '#f8d878'); R(bg, 65, 18, 3, 3, '#4a88d0');
          if (!sc.textures.exists('gwi-tower-bed')) sc.textures.addCanvas('gwi-tower-bed', B.c);
          sc.A(sc.add.image(sp[0], sp[1], 'gwi-tower-bed').setOrigin(28 / 74, 20 / 40).setDepth(40)); sc.smallT = sc.A(sc.add.image(sp[0], sp[1] - 2, fk(0)).setOrigin(A1.ax / A1.c.width, A1.ay / A1.c.height).setDepth(60)); sc.smallK = [fk(0), fk(1), fk(2)]; sc.smallY = sp[1] - 2;
        }
      } catch (e) { sc.smallT = null; }
      // ambience: the lighthouse bed (sea wash and creaks); cleared when the room closes or we leave it
      (function () {
        function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
        sc.ambOn = true; amb('lighthouse');
        var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
        sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
      })();
      var A = sc.A, T0 = 'gwi-tower-', cr = L.crisp, G = L.G(), OX = G.OX, OY = G.OY;
      function wp(wall, u, v) { return wall === 'R' ? [OX + u, OY + Math.floor(u / 2) - v] : [OX - 1 - u, OY + Math.floor(u / 2) - v]; }
      var ADDB = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
      sc.frames(cr(sc, T0 + 'bell', art.bellTex), 3, 16, 22); sc.frames(cr(sc, T0 + 'pigeon', art.pigeonTex), 2, 14, 15);
      sc.frames(cr(sc, T0 + 'gull', art.gullTex), 3, 12, 8); sc.frames(cr(sc, T0 + 'flag', art.flagTex), 3, 12, 7);
      cr(sc, T0 + 'lamp', art.lampTex); cr(sc, T0 + 'dust', art.dustTex);
      var tw = sc.tower = { t: 0, bellT: 0, salute: 0, headT: 3000, gullT: 5000, gull: null, flagT: 0, flagF: 0, dust: [] };
      var bp = art.bellAt, pp = wp('R', PIGEON.u, PIGEON.v), fp = wp('L', FLAGP.u, FLAGP.v), lh = wp('L', 56, 78);
      tw.bell = A(sc.add.image(bp[0], bp[1] - 4, T0 + 'bell', 'f0').setOrigin(0.5, 0).setDepth(140));
      tw.pigeon = A(sc.add.image(pp[0], pp[1], T0 + 'pigeon', 'f0').setOrigin(0.5, 1).setDepth(150));
      tw.gullImg = A(sc.add.image(0, 0, T0 + 'gull', 'f0').setOrigin(0.5, 0.5).setDepth(149).setAlpha(0).setVisible(false));
      tw.flag = A(sc.add.image(fp[0], fp[1], T0 + 'flag', 'f0').setOrigin(0, 0.5).setDepth(149));
      tw.lamp = A(sc.add.image(lh[0], lh[1], T0 + 'lamp').setOrigin(0.5, 0.5).setDepth(5210).setBlendMode(ADDB).setAlpha(0));
      tw.pp = pp; tw.fp = fp; tw.bp = bp;
      for (var i = 0; i < 7; i++) { var d = A(sc.add.image(0, 0, T0 + 'dust').setDepth(5206).setBlendMode(ADDB).setAlpha(0.0)); tw.dust.push({ img: d, ph: i * 1.7, k: i }); }
      sc.ringBell = function () { tw.bellT = 2600; try { if (GW.Audio && GW.Audio.roomCue) GW.Audio.roomCue('wink'); } catch (e) { /* audio optional */ } L.sfx('click'); };
      sc.dyn.push(function (ax, ay) {
        var pg = tw.pigeon;
        if (ax > pg.x - 8 && ax < pg.x + 8 && ay > pg.y - 16 && ay < pg.y + 1) {
          return { kind: 'static', s: { x: pg.x - 8, y: pg.y - 16, w: 16, h: 16, egg: 'tower-pigeon-sentry', fn: function () { tw.salute = 1700; }, texts: PIGEON_LINES, i: (Math.random() * PIGEON_LINES.length) | 0 } };
        }
        var gi = tw.gullImg;
        if (tw.gull && gi.alpha > 0.3 && Math.abs(ax - gi.x) < 9 && Math.abs(ay - gi.y) < 6) return { kind: 'static', s: { x: gi.x - 9, y: gi.y - 6, w: 18, h: 12, texts: GULL_LINES, i: 0 } };
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      if (sc.smallT) { if (sc.smallR > 0) sc.smallR -= dt; sc.smallT.setTexture(sc.smallK[sc.smallR > 0 ? 2 : Math.floor(time / 1900) % 4 === 2 ? 1 : 0]).setY(sc.smallY - (sc.smallR > 0 || Math.floor(time / 5200) % 2 ? Math.round(Math.abs(Math.sin(time * 0.008)) * 7) : 0)); }
      var tw = sc.tower, art = sc.art; if (!tw) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      var nt = L.nightOf(t), k;
      tw.t += dt;
      // ---- the bell: swings and settles
      if (tw.bellT > 0) { tw.bellT = Math.max(0, tw.bellT - dt); var ph = Math.floor(tw.bellT / 190) % 4; tw.bell.setFrame(tw.bellT > 300 ? ['f1', 'f0', 'f2', 'f0'][ph] : 'f0'); } else tw.bell.setFrame('f0');
      // ---- the pigeon: still, a head bob now and then, a salute when poked
      tw.salute = Math.max(0, tw.salute - dt); tw.headT -= dt; var bob = 0;
      if (tw.headT < 0) { bob = tw.headT > -260 ? -1 : 0; if (tw.headT < -520) tw.headT = 2500 + Math.random() * 3500; }
      tw.pigeon.setFrame(tw.salute > 0 ? 'f1' : 'f0').setPosition(Math.round(tw.pp[0]), Math.round(tw.pp[1] + bob));
      if (sc.sparks && sc.sparks['tower-pigeon-sentry']) sc.sparks['tower-pigeon-sentry'].setPosition(Math.round(tw.pp[0] + 6), Math.round(tw.pp[1] - 17));
      // ---- a gull crosses the village window by day
      tw.gullT -= dt;
      var gi = tw.gullImg, day = 1 - nt.night;
      if (!tw.gull && tw.gullT <= 0 && day > 0.5) { tw.gull = { p: 0, dur: 5200 + Math.random() * 1800, lane: Math.random() }; }
      if (tw.gull) {
        var gu = tw.gull; gu.p += dt / gu.dur;
        var u = 47 + gu.p * 30, v = 56 + gu.lane * 14 - gu.p * 6 + Math.sin(gu.p * 12) * 1.5, wpx = [G0().OX + u, G0().OY + Math.floor(u / 2) - v];
        gi.setPosition(Math.round(wpx[0]), Math.round(wpx[1])).setFrame('f' + [0, 1, 2, 1][Math.floor(time / 130) % 4]).setVisible(true).setAlpha(Math.min(1, gu.p * 8, (1 - gu.p) * 8) * day);
        if (gu.p >= 1) { tw.gull = null; gi.setVisible(false).setAlpha(0); tw.gullT = 9000 + Math.random() * 9000; }
      }
      // ---- the pennant on the keep waves
      tw.flagT += dt; if (tw.flagT > 210) { tw.flagT = 0; tw.flagF = (tw.flagF + 1) % 3; tw.flag.setFrame('f' + tw.flagF); }
      // ---- the lighthouse winks at night; a few dust motes drift in the sun shaft by day
      var pulse = (time % 4200) < 520 ? 1 : (time % 4200) < 860 ? 0.35 : 0.12;
      tw.lamp.setAlpha(nt.k * pulse * 0.9);
      tw.dust.forEach(function (d) {
        var ix = 3.7 + d.k * 0.35 + Math.sin(tw.t / 3400 + d.ph) * 0.4, iy = 0.9 + ((tw.t / 9000 + d.ph * 0.13) % 1) * 2.6, z = 70 - ((tw.t / 9000 + d.ph * 0.13) % 1) * 62;
        var p = P(ix, iy, z); d.img.setPosition(Math.round(p[0]), Math.round(p[1])).setAlpha(0.55 * day * (0.5 + 0.5 * Math.sin(tw.t / 700 + d.ph)));
      });
      void art; void k;
    }
  });
  function G0() { return L.G(); }
  GW.Interior.EGGS.push(
    { id: 'tower-bell-ding', room: 'royal-tower', label: 'A brass bell in the Royal Tower Lookout. A sign: "Ring once for fire. Twice for lunch. Three times for \'I have dropped the spyglass.\'"' },
    { id: 'tower-pigeon-sentry', room: 'royal-tower', label: 'Sergeant Crumb, a pigeon in a tiny brass cap, Chief Lookout of the Royal Tower. He salutes. The sky is present.' }
  );
})();
