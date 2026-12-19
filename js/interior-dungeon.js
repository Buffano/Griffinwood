/* Griffinwood Village - js/interior-dungeon.js (v11)
 * The Dungeon, level 1: a torch-lit stone hall under the Barracks. Reached by the barracks trapdoor (GW.Interior.go('dungeon') from
 * js/interior-barracks.js); the stair door in the left wall goes back up (GW.Interior.go('barracks')). No village zone (noZone).
 * Registers with GW.Interior.addRoom(); load after js/interior.js (and after interior-barracks.js).
 * Things: a row of three cells (one is the retired adventurer's tidy, empty cell), chains, a rack, barrels, a murky channel crossed by a stone
 *   bridge to the boss nook, a sealed iron door ("Vault, level 2"), the hooded statue holding out a sword, and the boss nook itself.
 * Creatures (v12 rework): FLUFFIKINS, a normal-sized, shaggy, cosy three-headed hound curled up asleep on a round dog bed, each head on its own
 *   little pillow (left: awake and nervous, in spectacles; middle: nightcap and a snore bubble; right: drooling), ribbons and collars with
 *   name tags, a few chew toys, a bone, a water bowl labelled FLUFFIKINS, and a small harp-shaped music box on a plinth with a DO NOT TOUCH
 *   sign. NO giant body and NO gold. And the CELLAR MIMIC (a treasure chest that blinks, hops, sticks its tongue out and snaps when tapped).
 * Sightings: GW.Interior.sight('fluffikins') on the first tap in the boss nook, GW.Interior.sight('cellar-mimic') the first time the
 *   mimic blinks/hops/is tapped; both go to install option onSight(id).
 * Eggs (room:'dungeon'): 'retired-adventurer' (a tidy empty cell: bedroll, "Gone fishing. Back never." sign, lantern, a knee brace with an
 *   arrow through it; replaces v11's 'knee-skeleton') and 'dangerous-turnip' (a hooded stone old man holding out a sword, a turnip at his feet).
 * Audio (v12): while this room is open it asks GW.Audio.setRoomAmbience('dungeon') (water drips with echo, torch crackle, a distant slow snore);
 *   tapping Fluffikins or the harp calls GW.Audio.roomCue('snore') to swell the snore. Both are optional (fail soft) and stop when the room closes.
 * v14: the sealed vault door now opens with the Moon Stag's key (GW.Key, js/creatures.js): tap it with the key and the moon-shaped lock glows and
 *   the door opens onto DUNGEON LEVEL 2, the room 'dungeon-vault' (below). Without the key it only teases. GW.Interior.go('dungeon-vault') / go('dungeon').
 * v18: a brass-gear hatch in the vault floor (click: GW.Interior.go('dungeon-clock')) leads down to LEVEL 3, the Clockwork Vault (js/interior-dungeon3.js).
 * All art, characters and jokes are original; nods to other games live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 14, ny: 9, wh: 104 };
  var STN = ['#6c6c88', '#63637f', '#5b5b77', '#74748f', '#545471'], MORT = '#2c2c42';
  var FLAG = ['#77778f', '#6e6e87', '#666680', '#7f7f98'], FLAGF = ['#756a80', '#6c6278', '#7c6e84', '#665c72'];
  var CH = [8.2, 9.8];                       // the water channel runs along iy between these ix values
  var BR = { x0: 7.4, x1: 10.6, y0: 5.0, y1: 6.4, z: 9 };   // the stone bridge over it
  var CELLX = [0.5, 4.0, 7.5];               // cell openings on the right wall (ix of their left edge, 3 units wide)
  var DU = 110;                              // the stair door on the left wall (wall space u)
  var BED = [12.1, 2.9], BOXP = null, BOWLP = null, HSGNP = null, STAT = [1.0, 5.1], MIM = [4.4, 5.5];
  function ixy(dx, dy) { return [BED[0] + (dx / 16 + dy / 8) / 2, BED[1] + (dy / 8 - dx / 16) / 2]; }     // floor position from a screen offset (px) relative to the middle of the dog bed
  BOXP = ixy(-72, 42); BOWLP = ixy(-24, 31); HSGNP = ixy(-98, 40);
  var FUR = '#f4dcb4', FURH = '#fff2da', FURM = '#e6c08c', FURD = '#c89a66', FURX = '#9c7048';

  // ------------------------------------------------------------------ small helpers
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g, w: w, h: h }; }
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function ellO(g, cx, cy, rx, ry, col) { ell(g, cx, cy, rx + 1, ry + 1, OUT); ell(g, cx, cy, rx, ry, col); }
  function outlinePoly(g, pts, col) { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { poly(g, pts.map(function (p) { return [p[0] + o[0], p[1] + o[1]]; }), OUT); }); poly(g, pts, col); }
  // v18: a gear lying flat on the floor, drawn in the iso projection (centre ix,iy, radius in cells, teeth, rotation in radians, height z)
  function flatGear(g, cx, cy, r, teeth, rot, z, cols) {
    cols = cols || {}; var top = cols.top || '#e0a83c', hi = cols.hi || '#fff0a0', side = cols.side || '#9a6a24', hole = cols.hole || '#2a1e2a', n = teeth * 4, pts = [], i, a, rad;
    for (i = 0; i < n; i++) { a = rot + i * 2 * Math.PI / n; rad = (i & 3) === 1 || (i & 3) === 2 ? r : r * 0.82; pts.push(P(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, z || 0)); }
    var low = pts.map(function (q) { return [q[0], q[1] + 2]; });
    outlinePoly(g, low, side); poly(g, low, side);
    outlinePoly(g, pts, top); poly(g, pts, top);
    var ring = [], k; for (k = 0; k < 20; k++) { a = k * Math.PI / 10; ring.push(P(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, z || 0)); }
    poly(g, ring, side);
    var ring2 = []; for (k = 0; k < 20; k++) { a = k * Math.PI / 10; ring2.push(P(cx + Math.cos(a) * r * 0.46, cy + Math.sin(a) * r * 0.46, z || 0)); }
    poly(g, ring2, top);
    for (k = 0; k < 4; k++) { a = rot + k * Math.PI / 2; var p0 = P(cx, cy, z || 0), p1 = P(cx + Math.cos(a) * r * 0.46, cy + Math.sin(a) * r * 0.46, z || 0); line(g, p0[0], p0[1], p1[0], p1[1], hole); }
    var hb = []; for (k = 0; k < 12; k++) { a = k * Math.PI / 6; hb.push(P(cx + Math.cos(a) * r * 0.18, cy + Math.sin(a) * r * 0.18, z || 0)); }
    poly(g, hb, hole);
    var h0 = P(cx - r * 0.5, cy - r * 0.5, z || 0); R(g, h0[0], h0[1], 1, 1, hi);
  }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(10,6,20,' + (a || 0.34) + ')'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function wallBlit(g, wall, a0, out, z0, cv) {
    var w = cv.width, h = cv.height, p0 = wall === 'R' ? P(a0, out, z0) : P(out, a0, z0), k;
    for (k = 0; k < w; k++) {
      if (wall === 'R') g.drawImage(cv, k, 0, 1, h, p0[0] + k, p0[1] + Math.floor(k / 2) - h, 1, h);
      else g.drawImage(cv, k, 0, 1, h, p0[0] - (w - 1) + k, p0[1] + Math.floor((w - 1 - k) / 2) - h, 1, h);
    }
    return { x: wall === 'R' ? p0[0] : p0[0] - (w - 1), y: Math.min(p0[1], p0[1] + Math.floor((w - 1) / 2)) - h, w: w, h: h + Math.floor(w / 2) };
  }
  function darken(cv, a) { var T = cvs(cv.width, cv.height); T.g.drawImage(cv, 0, 0); T.g.globalCompositeOperation = 'source-atop'; T.g.fillStyle = 'rgba(24,16,40,' + a + ')'; T.g.fillRect(0, 0, cv.width, cv.height); return T.c; }
  function archTop(win, k) { var r = win.w / 2, dx = k + 0.5 - r; return win.v0 + win.h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); }
  function rectOf(pts) { var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }
  function glow(g, x, y, r, col, a0) {        // a smooth radial glow for the ADD layers (many fine bands, no visible rings)
    var C0 = L.hx(col), j, i, d, a;
    for (j = -r; j <= r; j++) for (i = -r; i <= r; i++) {
      d = Math.sqrt(i * i + j * j) / r; if (d >= 1) continue;
      a = Math.round(Math.pow(1 - d, 2.2) * 14) / 14 * (a0 || 0.5); if (a <= 0.004) continue;
      g.fillStyle = 'rgba(' + C0[0] + ',' + C0[1] + ',' + C0[2] + ',' + a.toFixed(3) + ')'; g.fillRect(Math.round(x + i), Math.round(y + j), 1, 1);
    }
  }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  // a 3x5 pixel font for signs and plaques (upper case, digits, a little punctuation)
  var F3 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101110100110101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110', '!': '010010010000010', '?': '110001010000010', '.': '000000000000010', '-': '000000111000000' };
  function text(g, s, x, y, col) { for (var i = 0; i < s.length; i++) { var f = F3[s.charAt(i)]; if (!f) continue; for (var k = 0; k < 15; k++) if (f.charAt(k) === '1') R(g, x + i * 4 + (k % 3), y + ((k / 3) | 0), 1, 1, col); } }
  function plank(w, h, lines, col, bg, edge) {      // a small wooden sign with pixel text
    var T = cvs(w, h), g = T.g; R(g, 0, 0, w, h, OUT); R(g, 1, 1, w - 2, h - 2, edge || WOODD); R(g, 2, 2, w - 4, h - 4, bg || '#c8a070'); R(g, 2, 2, w - 4, 1, '#e0c090');
    lines.forEach(function (s, i) { text(g, s, Math.floor((w - s.length * 4 + 1) / 2), 3 + i * 6, col || '#4a2c1c'); });
    return T.c;
  }

  // ------------------------------------------------------------------ the floor (flagstones, a channel, the nook's darker stone)
  function channelPx(ix, iy, x, y) {
    if (ix < CH[0]) return '#9c9cb4';                                           // near coping
    var d = ix - CH[0];
    if (d < 0.38) { var bl = Math.floor(iy / 0.3); return mix(mix('#55556f', '#1c2236', d / 0.38), '#000000', ((bl * 7) % 5) / 30 + (((iy / 0.3 - bl) < 0.08) ? 0.25 : 0)); }   // the bank, in shadow
    if (ix > CH[1]) return '#aaaac0';                                           // far coping
    var w = (ix - CH[0] - 0.38) / (CH[1] - CH[0] - 0.38), c = mix('#274a5c', '#16283a', Math.abs(w - 0.45) * 1.4);
    if (Math.sin(iy * 5.2 + ix * 7.4) > 0.93) c = mix(c, '#4a7a8e', 0.6);
    if (((x * 7 + y * 13) % 29) === 0) c = mix(c, '#5a8a9a', 0.4);
    return c;
  }
  function floorFn(ix, iy, x, y) {
    if (ix >= CH[0] - 0.08 && ix < CH[1] + 0.07) return channelPx(ix, iy, x, y);
    var far = ix >= CH[1] + 0.07, sw = far ? 1.3 : 1.55, sh = far ? 1.0 : 1.15;
    var row = Math.floor(iy / sh), off = (row & 1) ? sw * 0.5 : 0, col = Math.floor((ix + off) / sw), fu = (ix + off) / sw - col, fv = iy / sh - row;
    var pal = far ? FLAGF : FLAG, c = mix(pal[(row * 3 + col * 5) & 3], '#2a2a3c', (((row * 31 + col * 17) % 11) / 11) * 0.24);
    if (fu < 0.045 || fv < 0.06) return '#30304a';
    if (fv > 0.9 || fu > 0.94) c = mix(c, '#30304a', 0.3);
    if (fu < 0.14 && fv < 0.4) c = mix(c, '#ffffff', 0.07);
    if (((x * 13 + y * 7) % 31) === 0) c = mix(c, '#20202e', 0.35);
    if (((x * 5 + y * 11) % 97) < 2 && fu > 0.3 && fu < 0.7) c = mix(c, '#20202e', 0.4);                  // hairline cracks
    if (Math.min(ix, iy) < 0.9 && ((x * 7 + y * 11) % 9) < 2) c = mix(c, '#4f6a46', 0.38);               // moss along the walls
    var pdx = ix - 3.6, pdy = iy - 3.3; if (pdx * pdx * 1.4 + pdy * pdy * 2.2 < 0.8) c = mix(c, '#2e4e68', 0.6);   // a puddle
    if (!far && iy < 1.5 && ((x * 3 + y * 5) % 13) < 2 && ((x + y) % 5) < 2) c = mix(c, '#c8a850', 0.45);   // old straw in front of the cells
    return c;
  }

  // ------------------------------------------------------------------ wall pieces (wall space canvases, top-down)
  function barRow(g, x0, x1, top, bot, step, thin) {
    for (var x = x0; x < x1; x += step) { var tp = top(x); if (thin) { R(g, x, tp, 1, bot - tp, '#5a6078'); } else { R(g, x, tp, 2, bot - tp, IRON[1]); R(g, x, tp, 1, bot - tp, '#8890a8'); R(g, x, tp, 2, 1, IRON[3]); } }
  }
  function cellArt(kind) {
    var W = 48, H = 72, T = cvs(W, H), g = T.g, x, y, i;
    function otop(xx) { var dx = xx + 0.5 - 24; return Math.round(28 - Math.sqrt(Math.max(0, 576 - dx * dx))); }
    function itop(xx) { var dx = xx + 0.5 - 24; return Math.round(28 - Math.sqrt(Math.max(0, 400 - dx * dx))); }
    for (x = 0; x < W; x++) for (y = otop(x); y < H; y++) R(g, x, y, 1, 1, ((x * 3 + y * 5) % 11 === 0) ? '#7a7a92' : (y === otop(x) ? '#a8a8be' : '#8c8ca2'));
    for (i = 0; i <= 8; i++) { var an = Math.PI * i / 8; line(g, 24 - Math.cos(an) * 20, 28 - Math.sin(an) * 20, 24 - Math.cos(an) * 24, 28 - Math.sin(an) * 24, '#4a4a64'); }
    for (x = 4; x < 44; x++) for (y = itop(x); y < 64; y++) R(g, x, y, 1, 1, mix('#0c0c1a', '#262638', Math.max(0, (y - 10) / 54)));
    for (y = 12; y < 56; y += 9) for (x = 4 + (y % 18 ? 5 : 0); x < 44; x += 10) if (y > itop(x) + 2) R(g, x, y, 8, 1, '#1a1a2e');
    R(g, 4, 56, 40, 8, '#2c2c42'); R(g, 4, 56, 40, 1, '#3c3c56');                                          // the cell floor
    R(g, 0, 64, W, 8, '#8c8ca2'); R(g, 0, 64, W, 1, '#b4b4c8'); R(g, 0, 71, W, 1, '#5a5a74'); R(g, 3, 64, 1, 8, '#6a6a84');
    if (kind === 'A') {                       // vacant: a swung-open door, straw, a stool, a bucket, tally marks
      for (i = 0; i < 4; i++) R(g, 16 + i * 3, 20, 1, 5, '#7a7a90'); R(g, 16, 20, 1, 5, '#7a7a90'); R(g, 15, 25, 12, 1, '#5a5a70');
      for (i = 0; i < 28; i++) R(g, 6 + ((i * 7) % 22), 54 + ((i * 3) % 7), 2 + (i % 2), 1, i % 3 ? '#c8a850' : '#a88838');
      R(g, 27, 46, 10, 2, WOODD); R(g, 28, 46, 8, 1, WOODH); R(g, 28, 48, 2, 8, WOODD); R(g, 34, 48, 2, 8, WOODD);
      R(g, 36, 51, 7, 6, OUT); R(g, 37, 51, 5, 5, '#8a90a8'); R(g, 37, 51, 5, 1, '#c8ccd8'); R(g, 38, 52, 3, 2, '#2a3a4a');
    }
    if (kind === 'B') tidyCell(g);
    if (kind === 'C') {                       // something with eyes, and a heap of chewed bones
      for (i = 0; i < 9; i++) { var bx = 8 + ((i * 11) % 28), by = 58 + (i % 3); R(g, bx, by, 5, 1, '#d8d2bc'); R(g, bx - 1, by - 1, 1, 3, '#d8d2bc'); R(g, bx + 5, by - 1, 1, 3, '#d8d2bc'); }
      R(g, 12, 24, 5, 4, '#f2dc60'); R(g, 13, 25, 3, 2, '#1a1620'); R(g, 14, 25, 1, 2, '#f2dc60'); R(g, 24, 24, 5, 4, '#f2dc60'); R(g, 25, 25, 3, 2, '#1a1620'); R(g, 26, 25, 1, 2, '#f2dc60');
    }
    // bars (the open door in A is only a thin panel on the hinge side)
    var xs = 4, xe = kind === 'A' ? 13 : 44;
    barRow(g, xs + 2, xe, function (xx) { return itop(xx) + 1; }, 64, kind === 'B' ? 7 : 5, kind === 'B');
    [30, 54].forEach(function (yy) { R(g, xs, yy, xe - xs, kind === 'B' ? 1 : 2, kind === 'B' ? '#5a6078' : IRON[2]); if (kind !== 'B') R(g, xs, yy, xe - xs, 1, '#6a7088'); });
    for (x = xs; x < xe; x++) R(g, x, itop(x), 1, 2, IRON[1]);
    if (kind === 'C') { R(g, 20, 40, 8, 7, OUT); R(g, 21, 41, 6, 5, GOLDD); R(g, 21, 41, 6, 1, GOLD); R(g, 23, 43, 2, 3, '#2a1a10'); }     // a padlock on the door
    return T.c;
  }
  function tidyCell(g) {                      // v12: the retired adventurer's cell: swept floor, a made-up bedroll, a lantern, a note, a knee brace with an arrow through it
    var i, BL = '#4a6aa8', BLH = '#7a9ae0', BLD = '#34508a', LE = '#8a5a34', LEH = '#b88250', LED = '#5e3a26', lx, ly, dd, aa;
    for (lx = 4; lx < 44; lx++) for (ly = 10; ly < 64; ly++) { dd = Math.hypot(lx - 11, (ly - 33) * 0.8) / 34; if (dd >= 1) continue; aa = Math.pow(1 - dd, 1.6) * 0.42; g.fillStyle = 'rgba(255,176,84,' + aa.toFixed(3) + ')'; g.fillRect(lx, ly, 1, 1); }   // lantern light on the back wall
    for (i = 0; i < 5; i++) R(g, 6 + i * 8, 62, 6, 1, '#34344c');                                       // a neat row of swept flagstone lines
    // the bedroll: pillow at the head, a squared-off blanket, a strap round the rolled end
    R(g, 7, 52, 10, 7, OUT); R(g, 8, 53, 8, 5, '#f0ece0'); R(g, 8, 53, 8, 1, '#ffffff'); R(g, 8, 57, 8, 1, '#c8c0a8'); R(g, 11, 55, 2, 1, '#d8d0b8');
    R(g, 16, 51, 21, 10, OUT); R(g, 17, 52, 19, 8, BL); R(g, 17, 52, 19, 1, BLH); R(g, 17, 59, 19, 1, BLD);
    for (i = 0; i < 3; i++) R(g, 21 + i * 5, 52, 2, 8, '#e8d8a0'); R(g, 17, 55, 19, 1, BLD); R(g, 17, 56, 19, 1, '#5a7ab8');   // folded edge and stripes
    ell(g, 38, 56, 4.4, 5.2, OUT); ell(g, 38, 56, 3.4, 4.2, '#5a7ab8'); ell(g, 38, 56, 1.8, 2.4, BLD); R(g, 33, 51, 2, 10, LED); R(g, 33, 51, 1, 10, LEH);   // the roll and its strap
    // a hook, a hanging lantern
    R(g, 10, 18, 1, 5, '#6a7088'); R(g, 9, 17, 3, 2, IRON[2]); R(g, 10, 22, 1, 5, '#6a7088');
    R(g, 7, 26, 7, 2, OUT); R(g, 8, 26, 5, 1, '#9098b0'); R(g, 6, 28, 9, 11, OUT); R(g, 7, 29, 7, 9, '#7a5a20'); R(g, 8, 29, 5, 9, '#ffcf60'); R(g, 9, 31, 3, 5, '#fff0b0'); R(g, 10, 32, 1, 3, '#ffffff');
    R(g, 10, 29, 1, 9, '#7a5a20'); R(g, 6, 38, 9, 2, OUT); R(g, 7, 38, 7, 1, '#9098b0');
    // a pinned note, covered in small neat writing
    R(g, 17, 38, 9, 11, OUT); R(g, 18, 39, 7, 9, '#efe4c0'); R(g, 18, 39, 7, 1, '#fff6d8'); R(g, 21, 38, 1, 2, '#c03a3a');
    for (i = 0; i < 4; i++) R(g, 19, 41 + i * 2, 5 - (i === 3 ? 2 : 0), 1, '#6a5a48');
    // the knee brace on a nail, with an arrow clean through it
    R(g, 34, 15, 1, 4, '#6a7088'); R(g, 33, 14, 3, 2, IRON[2]);
    R(g, 21, 26, 12, 4, OUT); R(g, 22, 27, 11, 2, '#f0c888'); R(g, 22, 29, 11, 1, '#a07848'); R(g, 17, 24, 6, 3, OUT); R(g, 18, 24, 4, 2, '#e0443a'); R(g, 17, 30, 6, 3, OUT); R(g, 18, 30, 4, 2, '#f4eee6'); R(g, 20, 27, 3, 3, '#f0c888');   // the shaft and its fletching, on this side
    R(g, 28, 18, 13, 4, OUT); R(g, 29, 19, 11, 2, LE); R(g, 29, 19, 11, 1, LEH); R(g, 33, 19, 3, 2, '#d8b040');     // upper strap, buckle
    R(g, 29, 21, 11, 14, OUT); R(g, 30, 22, 9, 12, '#c8a070'); R(g, 30, 22, 9, 1, '#e8c898'); R(g, 31, 24, 2, 8, '#dcb888'); R(g, 37, 23, 1, 10, '#a07848');
    R(g, 28, 32, 13, 4, OUT); R(g, 29, 33, 11, 2, LE); R(g, 29, 33, 11, 1, LEH); R(g, 33, 33, 3, 2, '#d8b040');     // lower strap, buckle
    R(g, 28, 24, 2, 8, '#9aa0b4'); R(g, 38, 24, 2, 8, '#6a7088'); R(g, 28, 27, 12, 1, '#b8c0d4');                // hinge plates and the middle pivot
    R(g, 38, 26, 7, 4, OUT); R(g, 38, 27, 7, 2, '#f0c888'); R(g, 38, 29, 7, 1, '#a07848'); R(g, 44, 24, 5, 8, OUT); R(g, 45, 25, 3, 6, '#dce2f0'); R(g, 45, 25, 1, 6, '#ffffff'); R(g, 48, 27, 1, 2, '#c8ccd8');    // the shaft comes out the other side, with its head
  }
  function fishSign() {                      // the hand-written sign nailed over cell 2's number (blue ink, a tiny fish)
    var W = 58, H = 21, T = cvs(W, H), g = T.g;
    R(g, 0, 2, W, H - 2, OUT); R(g, 1, 3, W - 2, H - 4, '#e8dcb8'); R(g, 1, 3, W - 2, 1, '#fbf2d4'); R(g, 1, H - 2, W - 2, 1, '#c8b88a');
    R(g, 3, 0, 2, 4, '#6a7088'); R(g, W - 5, 0, 2, 4, '#6a7088');
    text(g, 'GONE FISHING.', 3, 5, '#2a3a7a'); text(g, 'BACK NEVER.', 5, 12, '#2a3a7a');
    R(g, W - 11, 13, 6, 3, '#2a3a7a'); R(g, W - 5, 12, 2, 5, '#2a3a7a'); R(g, W - 9, 14, 1, 1, '#e8dcb8');          // a doodled fish
    return T.c;
  }
  function ironDoor() {                       // the sealed vault door, level 2
    var W = 40, H = 66, T = cvs(W, H), g = T.g, x, y;
    function top(xx) { var dx = xx + 0.5 - 20; return Math.round(20 - Math.sqrt(Math.max(0, 400 - dx * dx))); }
    for (x = 0; x < W; x++) for (y = top(x); y < H; y++) R(g, x, y, 1, 1, (y === top(x)) ? '#b8b8d0' : ((x * 3 + y) % 9 === 0 ? '#7a7a94' : '#8a8aa4'));
    for (x = 3; x < W - 3; x++) for (y = top(x) + 3; y < H; y++) R(g, x, y, 1, 1, mix('#4a5068', '#5e6684', ((x * 5 + y * 3) % 7) / 14));
    for (y = 22; y < H; y += 14) { R(g, 3, y, W - 6, 2, '#262a3c'); R(g, 3, y + 2, W - 6, 1, '#8890ac'); }
    R(g, 3, 4, 1, 1, OUT);
    for (var rx = 6; rx < W - 4; rx += 7) for (y = 25; y < H - 3; y += 14) { R(g, rx, y, 2, 2, '#a8b0c8'); R(g, rx, y, 1, 1, '#e8ecf8'); }
    R(g, 16, 28, 9, 13, OUT); R(g, 17, 29, 7, 11, '#d8b040'); R(g, 17, 29, 7, 1, GOLDH); R(g, 20, 32, 1, 5, '#1a1008'); R(g, 19, 31, 3, 2, '#1a1008');
    line(g, 4, 30, 36, 58, '#aab0c8'); line(g, 4, 31, 36, 59, '#262a3c'); line(g, 36, 30, 4, 58, '#aab0c8'); line(g, 36, 31, 4, 59, '#262a3c');
    for (var lk = 0; lk < 8; lk++) { R(g, 4 + lk * 4, 30 + lk * 3.5, 2, 2, '#d0d6ea'); R(g, 34 - lk * 4, 30 + lk * 3.5, 2, 2, '#d0d6ea'); }
    R(g, 3, 5, 34, 9, OUT); R(g, 4, 6, 32, 7, '#d8c8a0'); text(g, 'VAULT 2', 6, 7, '#4a2c1c');
    return T.c;
  }
  function runeArt() {                        // the faint violet seal on the vault door (magic layer)
    var T = cvs(40, 66), g = T.g;
    g.fillStyle = 'rgba(190,130,255,0.6)'; [[8, 44, 1, 5], [8, 44, 4, 1], [30, 44, 1, 6], [28, 47, 5, 1], [10, 24, 4, 1], [12, 22, 1, 4], [28, 24, 1, 5], [26, 24, 5, 1], [19, 20, 1, 3]].forEach(function (r) { g.fillRect(r[0], r[1], r[2], r[3]); });
    return T.c;
  }
  function stairArch(WL, du) {                // the way back up: stone steps climbing into warm light (painted in left wall space)
    var u0 = du != null ? du : DU, w = 24, F = WL.F, k, s;
    for (k = -3; k < w + 3; k++) { var top = archTop({ w: w + 6, v0: 0, h: 50 }, k + 3), inner = (k >= 0 && k < w) ? Math.round(archTop({ w: w, v0: 0, h: 47 }, k)) : 0; F(u0 + k, inner, 1, Math.max(0, Math.round(top) - inner), WL.D(k % 6 === 0 ? '#a8a8c0' : '#8c8ca4')); }
    for (k = 0; k < w; k++) { var tp = Math.round(archTop({ w: w, v0: 0, h: 47 }, k)); for (var v = 0; v < tp; v++) F(u0 + k, v, 1, 1, mix('#1c121e', '#f0c070', Math.pow(v / 47, 1.5))); }
    for (s = 0; s < 6; s++) { var sv = 1 + s * 5, sw = w - 4 - s * 2, sx = u0 + 2 + s; F(sx, sv, sw, 4, mix('#8a7a86', '#fff0c8', s / 6)); F(sx, sv + 3, sw, 1, mix('#b8a8b0', '#ffffff', s / 6)); F(sx, sv - 1, sw, 1, mix('#2a1a28', '#a8784a', s / 6)); }
  }
  // ---- floor objects
  function torchArt(g, gg, art, x, y, r) {    // wall torch: handle, ring, pitch head; its flame sprite and a warm glow
    R(g, x - 1, y + 1, 3, 11, WOODD); R(g, x, y + 1, 1, 11, WOOD);
    R(g, x - 3, y + 6, 7, 2, IRON[2]); R(g, x - 3, y + 6, 7, 1, '#9098b0'); R(g, x - 4, y + 11, 9, 2, IRON[2]); R(g, x - 4, y + 11, 9, 1, IRON[0]);
    R(g, x - 3, y - 4, 7, 6, '#2a1c14'); R(g, x - 3, y - 4, 1, 6, '#4a3020'); R(g, x - 2, y - 5, 5, 1, '#ff8a30'); R(g, x - 3, y - 1, 7, 1, '#4a3020');
    art.flames.push([x, y - 5]); glow(gg, x, y - 12, r || 46, '#ff9a40', 0.42); glow(gg, x, y - 10, Math.round((r || 46) * 0.4), '#ffd070', 0.32);
  }
  function brazier(g, gg, art, ix, iy) {
    var b = P(ix, iy, 0); shadowOn(g, ix, iy + 0.05, 11, 4);
    [[-7, 0], [7, 0], [0, 4]].forEach(function (o) { line(g, b[0] + o[0], b[1] + o[1], b[0] + o[0] * 0.5, b[1] - 12, IRON[2]); });
    ellO(g, b[0], b[1] - 14, 10, 4, IRON[1]); ell(g, b[0], b[1] - 15, 8, 3, '#2a1818');
    for (var k = 0; k < 7; k++) R(g, b[0] - 6 + k * 2, b[1] - 16 + (k & 1), 2, 1, k & 1 ? '#e8582a' : '#ffb030');
    art.flames.push([b[0] - 2, b[1] - 15], [b[0] + 2, b[1] - 16]); glow(gg, b[0], b[1] - 22, 50, '#ff9a40', 0.42); glow(gg, b[0], b[1] - 20, 22, '#ffd070', 0.34);
  }
  function barrel(g, p, h, band, mark) {
    var x = p[0], y = p[1];
    ell(g, x + 2, y + 1, 11, 4, 'rgba(10,6,20,0.3)');
    R(g, x - 9, y - h, 19, h, OUT); R(g, x - 8, y - h, 17, h, '#7a5030'); for (var k = -7; k < 9; k += 3) R(g, x + k, y - h, 1, h, '#5e3a26'); R(g, x - 8, y - h, 2, h, '#9a6a40');
    R(g, x - 9, y - h + 3, 19, 2, band); R(g, x - 9, y - 4, 19, 2, band); R(g, x - 9, y - h + 3, 19, 1, mix(band, '#ffffff', 0.3));
    ell(g, x, y - h, 9, 3.4, OUT); ell(g, x, y - h, 8, 2.8, '#5e3a26'); ell(g, x, y - h, 6, 1.8, mark === 'open' ? '#2a3a3a' : '#7a5030');
    if (mark === 'open') ell(g, x, y - h, 5, 1.4, '#6f9a58');
    ell(g, x, y + 1, 9, 2, '#5e3a26'); R(g, x - 9, y - 1, 19, 2, '#5e3a26');
  }
  function drawBone(g, x, y, big) {           // a chewed bone, lying flat
    var w = big ? 18 : 12, h = big ? 4 : 3, BN = '#f0ead6';
    R(g, x - w / 2, y - h / 2 - 1, w, h + 2, OUT); R(g, x - w / 2 + 1, y - h / 2, w - 2, h, BN);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (o) { ell(g, x + o[0] * (w / 2 - 1), y + o[1] * (h / 2 + 1), 3, 2.6, OUT); });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (o) { ell(g, x + o[0] * (w / 2 - 1), y + o[1] * (h / 2 + 1), 2.2, 1.8, BN); });
    R(g, x - w / 2 + 3, y - 1, 2, 1, '#c8c0a8');
  }
  function bedArt(g, gg, art) {               // v12: a round dog bed on a small rug, a few chew toys (duck, balls) and bones (no hoard)
    var c = P(BED[0], BED[1], 0), cx = c[0], cy = c[1], i;
    shadowOn(g, BED[0] + 0.1, BED[1] + 0.15, 56, 22, 0.3);
    ell(g, cx, cy + 3, 54, 21, '#3a2a4e'); ell(g, cx, cy + 2, 52, 19.5, '#6a4a78'); ell(g, cx, cy + 2, 49, 18, '#4a3860'); ell(g, cx, cy + 2, 47.5, 17, '#7a5a82');      // a braided rug
    for (i = 0; i < 40; i++) { var a = i / 40 * Math.PI * 2; R(g, cx + Math.cos(a) * 50.5, cy + 2 + Math.sin(a) * 18.5, 2, 1, i & 1 ? '#a88ab0' : '#4a3860'); }
    ell(g, cx, cy + 1, 47, 19, OUT); ell(g, cx, cy, 46, 18, '#5a2440'); ell(g, cx, cy - 4, 46, 17.5, '#a04e70');                                                        // the cushion wall and its rim
    ell(g, cx, cy - 5, 44, 16.5, '#b8607e'); for (i = 0; i < 44; i++) { var b = i / 44 * Math.PI * 2; if (Math.sin(b) > -0.1) R(g, cx + Math.cos(b) * 41, cy - 5 + Math.sin(b) * 15, 2, 1, i & 1 ? '#d88aa4' : '#8a3a5c'); }
    ell(g, cx, cy - 4, 37, 13.5, '#7a3a58'); ell(g, cx, cy - 5, 37, 13, '#e4c8b0'); ell(g, cx - 1, cy - 6, 33, 10.5, '#f0dcc4'); ell(g, cx - 6, cy - 9, 18, 4, '#fff0e0');   // the plush middle
    for (i = 0; i < 6; i++) { var tx = cx - 27 + i * 11 + (i & 1) * 2, ty = cy - 4 + ((i % 3) - 1) * 4 + (i & 1 ? 3 : -2); R(g, tx, ty, 2, 1, '#c8a890'); R(g, tx, ty + 1, 1, 1, '#b89880'); }      // tufting
    art.bedC = [cx, cy];
    function duck(x, y) { ell(g, x + 1, y + 1, 7, 3, 'rgba(10,6,20,0.3)'); ellO(g, x, y - 3, 5.4, 4, '#ffd23a'); ellO(g, x - 4, y - 7, 3.4, 3.4, '#ffd23a'); ell(g, x, y - 2, 4, 2.4, '#ffe680'); R(g, x - 8, y - 7, 3, 2, OUT); R(g, x - 8, y - 7, 2, 1, '#f08a30'); R(g, x - 5, y - 8, 1, 1, '#2a2230'); R(g, x + 2, y - 5, 3, 2, '#e8a820'); }
    function ball(x, y, col) { ell(g, x + 1, y + 1, 6, 2.4, 'rgba(10,6,20,0.3)'); ellO(g, x, y - 3, 4.6, 4.6, col); ell(g, x - 1, y - 4, 2.4, 2.4, mix(col, '#ffffff', 0.4)); R(g, x - 4, y - 3, 9, 1, mix(col, '#ffffff', 0.55)); R(g, x - 1, y - 7, 1, 3, mix(col, '#ffffff', 0.55)); }
    duck(cx + 48, cy - 1); ball(cx - 54, cy + 38, '#d8405a'); ball(cx - 45, cy + 43, '#4a9ae8');
    drawBone(g, cx - 40, cy + 51, true);
    glow(gg, cx, cy - 12, 62, '#ffb878', 0.2);
    art.bedR = { x: cx - 56, y: cy - 8, w: 112, h: 40 };
  }
  function pillow(g, px, py, kind) {          // a small pillow for one head
    var P0 = [['#f2e08a', '#fff2b8', '#d8c060', '#c8a038'], ['#6a7ac8', '#9aaae8', '#4a5aa8', '#f6e060'], ['#f08aa8', '#ffc0d4', '#d0607e', '#fff0f4']][kind], i;
    ell(g, px, py + 1, 22, 8.4, 'rgba(10,6,20,0.3)'); ellO(g, px, py, 20.5, 8, P0[0]); ell(g, px, py + 2.6, 19.5, 5.2, P0[2]); ell(g, px, py - 0.4, 19, 6.4, P0[0]); ell(g, px - 3, py - 3, 12, 2.6, P0[1]);
    [[-20, 1], [20, 1]].forEach(function (o) { R(g, px + o[0] - 1, py + o[1], 3, 4, OUT); R(g, px + o[0], py + o[1], 1, 3, '#e8c040'); R(g, px + o[0] - 1, py + o[1] + 3, 3, 1, '#e8c040'); });
    for (i = 0; i < 5; i++) { var sx = px - 14 + i * 7, sy = py + 2 + (i & 1); if (kind === 0) R(g, sx, sy, 3, 1, P0[3]); else if (kind === 1) { R(g, sx, sy, 2, 1, P0[3]); R(g, sx, sy - 1, 1, 3, P0[3]); } else { R(g, sx, sy, 1, 1, P0[3]); R(g, sx + 2, sy, 1, 1, P0[3]); R(g, sx, sy + 1, 3, 1, P0[3]); R(g, sx + 1, sy + 2, 1, 1, P0[3]); } }
  }
  function bowl(g, art) {                     // a water bowl, with the name on it
    var bp = P(BOWLP[0], BOWLP[1], 0), x = bp[0], y = bp[1];
    shadowOn(g, BOWLP[0] + 0.05, BOWLP[1] + 0.05, 24, 7, 0.32);
    ellO(g, x, y - 3, 23, 8, '#b8303a'); ell(g, x, y - 5, 20, 6, '#7a1c28'); ell(g, x, y - 6, 18, 4.6, '#4a7a9a'); ell(g, x, y - 7, 14, 2.6, '#6fa0c0'); R(g, x - 7, y - 8, 4, 1, '#d8ecf8'); drawBone(g, x + 5, y - 7, false);
    R(g, x - 22, y - 1, 45, 7, OUT); R(g, x - 21, y - 1, 43, 6, '#b8303a'); R(g, x - 21, y - 1, 43, 1, '#d8505a'); R(g, x - 21, y + 4, 43, 1, '#8a2030'); text(g, 'FLUFFIKINS', x - 19, y, '#fff2d8');
    art.bowlR = { x: x - 24, y: y - 13, w: 49, h: 21 };
  }
  function harpBox(g, gg, mg, art) {          // a small harp-shaped music box on a stone plinth, with a tag
    var p = P(BOXP[0], BOXP[1], 0), x = p[0], y = p[1], i;
    shadowOn(g, BOXP[0] + 0.05, BOXP[1] + 0.05, 14, 5, 0.32);
    box(g, BOXP[0] - 0.4, BOXP[1] - 0.4, BOXP[0] + 0.4, BOXP[1] + 0.4, 0, 10, '#8c8ca4', '#6a6a86', '#575774');
    var by = y - 10;
    R(g, x - 8, by - 6, 17, 7, OUT); R(g, x - 7, by - 5, 15, 5, '#d8a030'); R(g, x - 7, by - 5, 15, 1, GOLDH); R(g, x - 7, by - 1, 15, 1, GOLDD);
    R(g, x + 9, by - 4, 4, 1, OUT); R(g, x + 13, by - 6, 1, 4, OUT); R(g, x + 12, by - 7, 3, 2, GOLD);
    var pts = []; for (i = 0; i <= 16; i++) { var t = i / 16; pts.push([x - 6 + t * 12 + Math.sin(t * Math.PI) * 3, by - 7 - Math.sin(t * Math.PI * 0.95) * 15 * (1 - t * 0.25)]); }
    for (i = 0; i < pts.length - 1; i++) { line(g, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], OUT); line(g, pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, GOLD); }
    line(g, x - 6, by - 7, x - 6, by - 14, GOLDD); R(g, x - 7, by - 7, 3, 1, GOLDD);
    for (i = 0; i < 5; i++) { var sx = x - 4 + i * 2, top = pts[Math.min(pts.length - 1, 4 + i * 2)][1] + 1; line(g, sx, by - 7, sx, Math.max(top, by - 20), i & 1 ? '#fff6cf' : '#e8d8a0'); }
    R(g, x - 4, by + 1, 1, 3, WOODD); R(g, x - 5, by + 4, 5, 4, OUT); R(g, x - 4, by + 5, 3, 2, '#e8d8b0');
    glow(mg, x, by - 12, 20, '#ffe49a', 0.3);
    art.boxR = { x: x - 10, y: by - 24, w: 26, h: 36 };
    art.boxC = [x, by - 14];
  }
  function rack(g, art) {                     // a wooden stretching rack, "out of order"
    var x0 = 3.3, x1 = 6.0, y0 = 7.15, y1 = 8.15, h = 11, i;
    shadowOn(g, (x0 + x1) / 2 + 0.1, (y0 + y1) / 2 + 0.1, 44, 11, 0.32);
    [[x0 + 0.1, y0 + 0.05], [x1 - 0.2, y0 + 0.05], [x0 + 0.1, y1 - 0.15], [x1 - 0.2, y1 - 0.15]].forEach(function (l) { box(g, l[0], l[1], l[0] + 0.1, l[1] + 0.1, 0, h, WOOD, WOODD, WOODX); });
    box(g, x0, y0, x1, y1, h, h + 3, '#8a5a34', '#6e4426', '#4a2c1c');
    for (i = 1; i < 12; i++) { var a = P(x0 + i * (x1 - x0) / 12, y0, h + 3), b = P(x0 + i * (x1 - x0) / 12, y1, h + 3); line(g, a[0], a[1], b[0], b[1], '#6e4426'); }
    [x0 - 0.18, x1].forEach(function (rx, j) { box(g, rx, y0 - 0.1, rx + 0.18, y1 + 0.1, h - 2, h + 9, '#a8744a', '#7a4c2a', '#5e3a26'); var wp = P(rx + (j ? 0.18 : 0), (y0 + y1) / 2, h + 15); ellO(g, wp[0], wp[1], 7, 7, '#7a4c2a'); ell(g, wp[0], wp[1], 5, 5, '#3a2218'); R(g, wp[0] - 6, wp[1], 13, 1, WOODH); R(g, wp[0], wp[1] - 6, 1, 13, WOODH); ell(g, wp[0], wp[1], 2, 2, IRON[1]); });
    [y0 + 0.25, y1 - 0.25].forEach(function (ry) { var a = P(x0 - 0.1, ry, h + 3), b = P(x1 + 0.1, ry, h + 3); line(g, a[0], a[1] - 1, b[0], b[1] - 1, '#d8c8a0'); line(g, a[0], a[1], b[0], b[1], '#a8987a'); });
    var sg = P(2.75, 8.35, 0), sc = plank(30, 17, ['OUT OF', 'ORDER'], '#a8283a', '#e8d8b0');
    R(g, sg[0] - 1, sg[1] - 14, 3, 14, WOODD); g.drawImage(sc, sg[0] - 15, sg[1] - 30);
    var tl = P(x0 - 0.18, y1 + 0.1, 0), br = P(x1 + 0.18, y0 - 0.1, 0);
    art.rackR = { x: tl[0] - 8, y: P(x0, y0, h + 24)[1] - 8, w: br[0] - tl[0] + 16, h: sg[1] - P(x0, y0, h + 24)[1] + 14 };
  }
  function hermit(g, gg, mg, art) {            // a hooded old stone hermit on a plinth, holding out a real sword (original figure and blade); a turnip sits at his feet
    shadowOn(g, STAT[0] + 0.1, STAT[1] + 0.1, 20, 7, 0.34);
    box(g, STAT[0] - 0.5, STAT[1] - 0.5, STAT[0] + 0.5, STAT[1] + 0.5, 0, 10, '#9a9ab2', '#7a7a94', '#62627c');
    var q = P(STAT[0], STAT[1], 10), x = q[0], y = q[1], ST = ['#a8a8be', '#8a8aa2', '#6a6a84', '#4c4c66'], i;
    poly(g, [[x - 6, y - 28], [x + 6, y - 28], [x + 12, y + 1], [x - 12, y + 1]], OUT);
    poly(g, [[x - 5, y - 27], [x + 5, y - 27], [x + 11, y], [x - 11, y]], ST[1]);
    poly(g, [[x - 5, y - 27], [x - 1, y - 27], [x - 4, y], [x - 11, y]], ST[0]); poly(g, [[x + 3, y - 27], [x + 5, y - 27], [x + 11, y], [x + 6, y]], ST[2]);
    for (i = 0; i < 4; i++) line(g, x - 6 + i * 4, y - 22 + i, x - 8 + i * 5, y - 2, ST[2]);
    for (i = 0; i < 7; i++) R(g, x - 10 + i * 3, y - 3 + (i & 1), 2, 2, i & 1 ? '#5f7f4e' : '#7a9a62');
    ellO(g, x, y - 32, 7, 8, ST[0]); poly(g, [[x - 6, y - 36], [x, y - 48], [x + 6, y - 36]], OUT); poly(g, [[x - 5, y - 36], [x, y - 46], [x + 5, y - 36]], ST[0]); R(g, x + 1, y - 44, 2, 8, ST[1]);
    ell(g, x, y - 31, 4.4, 5, '#2a2a40'); R(g, x - 3, y - 33, 2, 2, '#c8d0e8'); R(g, x + 1, y - 33, 2, 2, '#c8d0e8'); R(g, x - 3, y - 33, 1, 1, '#ffffff'); R(g, x, y - 31, 1, 2, ST[2]);
    poly(g, [[x - 5, y - 29], [x + 5, y - 29], [x + 4, y - 15], [x, y - 10], [x - 4, y - 15]], OUT); poly(g, [[x - 4, y - 29], [x + 4, y - 29], [x + 3, y - 15], [x, y - 11], [x - 3, y - 15]], '#d4d4e2');
    for (i = 0; i < 4; i++) R(g, x - 2 + i, y - 26 + i * 3, 1, 4, '#a0a0b8');
    // the far arm (his left) comes across the chest to cradle the blade; the near arm is held out, hand on the grip
    var gx = x + 12, gy = y - 19;
    outlinePoly(g, [[x - 3, y - 27], [x - 8, y - 22], [x - 10, y - 14], [x - 7, y - 14], [x - 5, y - 21], [x - 2, y - 23]], ST[1]); R(g, x - 11, y - 14, 4, 3, OUT); R(g, x - 10, y - 14, 3, 2, ST[0]);     // the hanging hand
    outlinePoly(g, [[x + 3, y - 27], [x + 9, y - 24], [x + 14, y - 21], [x + 12, y - 17], [x + 6, y - 20], [x + 2, y - 22]], ST[1]); poly(g, [[x + 3, y - 27], [x + 9, y - 24], [x + 8, y - 23], [x + 3, y - 25]], ST[0]);
    // the sword: plain double-edged blade, straight crossguard, wrapped grip, round pommel; angled up and out. s along the sword, t across it.
    var an = -0.42, ca = Math.cos(an), sa = Math.sin(an);
    function sw(s, t) { return [gx + s * ca - t * sa, gy + s * sa + t * ca]; }
    function swp(pts, col) { outlinePoly(g, pts.map(function (p) { return sw(p[0], p[1]); }), col); }
    swp([[8, -2], [34, -2.2], [39, 0], [34, 2.2], [8, 2]], '#e4ecf8');                                         // blade
    poly(g, [[9, -0.8], [34, -1], [37, 0], [34, 0.4], [9, 0.6]].map(function (p) { return sw(p[0], p[1]); }), '#ffffff');   // bright fuller
    poly(g, [[9, 1.1], [34, 1.1], [34, 2], [9, 2]].map(function (p) { return sw(p[0], p[1]); }), '#9aa8c4');            // shadowed edge
    swp([[6, -5.5], [8.4, -5.5], [8.4, 5.5], [6, 5.5]], '#8a7a58'); poly(g, [[6.3, -5], [8.1, -5], [8.1, 5], [6.3, 5]].map(function (p) { return sw(p[0], p[1]); }), '#c8b078');   // crossguard
    swp([[0, -1.3], [6, -1.3], [6, 1.3], [0, 1.3]], '#7a4c2a');                                                    // grip
    for (i = 1; i < 6; i += 2) { var wa = sw(i, -1.3), wb = sw(i, 1.3); line(g, wa[0], wa[1], wb[0], wb[1], '#c8905a'); }
    var pm = sw(-1.5, 0); ellO(g, pm[0], pm[1], 2.2, 2.2, '#c8b078');
    ellO(g, gx + 1, gy + 0.5, 2.8, 2.6, ST[0]); // the hand on the grip
    var tp = sw(36, 0); glow(mg, tp[0], tp[1], 12, '#e8f0ff', 0.3); var mid = sw(22, 0); glow(mg, mid[0], mid[1], 16, '#d8e4ff', 0.18);
    // the turnip, at his feet (on the floor in front of the plinth)
    var tq = P(STAT[0] + 0.78, STAT[1] + 0.72, 0), tx = tq[0], ty = tq[1] - 5;
    ell(g, tx + 1, ty + 5, 7, 2.6, 'rgba(10,6,20,0.34)'); ellO(g, tx, ty, 5.2, 4.6, '#f4f0f8'); ell(g, tx, ty - 2, 5.2, 2.6, '#a050c8'); ell(g, tx, ty - 3, 3.4, 1.4, '#c078e8'); R(g, tx - 2, ty - 2, 1, 1, '#ffffff'); R(g, tx, ty + 4, 1, 2, '#e8e0f0'); R(g, tx - 1, ty + 5, 3, 1, '#d8d0e4');
    for (i = -1; i <= 1; i++) { line(g, tx + i, ty - 5, tx + i * 3, ty - 10 - (i === 0 ? 2 : 0), '#5ab050'); R(g, tx + i * 3, ty - 11 - (i === 0 ? 2 : 0), 2, 2, '#7ad068'); }
    art.hermit = { turnip: [tx, ty], sword: [mid[0], mid[1]], R: { x: x - 14, y: y - 52, w: 58, h: 64 }, T: { x: tx - 11, y: ty - 16, w: 22, h: 26 } };
  }
  function web(g, x, y, sx, n) {             // a cobweb in a corner: spokes and arcs (sx 1 opens to the right, -1 to the left)
    var c = 'rgba(232,232,252,0.45)', i, j;
    function ang(t) { return sx > 0 ? t * Math.PI / 2 : Math.PI - t * Math.PI / 2; }
    for (i = 0; i <= 4; i++) { var a = ang(i / 4); line(g, x, y, x + Math.cos(a) * n, y + Math.sin(a) * n, c); }
    for (j = 1; j <= 3; j++) for (i = 0; i < 4; i++) { var a0 = ang(i / 4), a1 = ang((i + 1) / 4), r2 = n * j / 3 - (i & 1 ? 1 : 0); line(g, x + Math.cos(a0) * r2, y + Math.sin(a0) * r2, x + Math.cos(a1) * r2, y + Math.sin(a1) * r2, c); }
  }
  function chain(g, x0, y0, x1, y1, n, col) {
    for (var k = 0; k <= n; k++) { var cx = Math.round(x0 + (x1 - x0) * k / n), cy = Math.round(y0 + (y1 - y0) * k / n + Math.sin(k / n * Math.PI) * 1.2); R(g, cx - 1, cy - 1, 3, 3, OUT); R(g, cx, cy - (k & 1 ? 0 : 1), 2, k & 1 ? 2 : 1, col || '#8a90a8'); }
  }
  function manacles() {                       // a chain and an open shackle hung from a pillar (wall space canvas)
    var T = cvs(14, 40), g = T.g;
    R(g, 4, 0, 6, 4, OUT); R(g, 5, 0, 4, 3, '#9aa0b8'); chain(g, 7, 3, 7, 24, 8);
    ellO(g, 4, 29, 3.4, 4, '#6a7088'); ell(g, 4, 29, 1.6, 2.4, '#14141f'); ellO(g, 10, 29, 3.4, 4, '#6a7088'); ell(g, 10, 29, 1.6, 2.4, '#14141f'); R(g, 6, 27, 3, 3, '#6a7088');
    return T.c;
  }
  var ART = null;

  // ------------------------------------------------------------------ FLUFFIKINS: a normal-sized, shaggy, cosy hound curled up asleep (original design)
  var BW = 120, BH = 66;
  function drawBody(g, ox, oy, inf) {         // the curled body behind the three heads: a shaggy mound, a patchwork blanket over the back, a hind paw, a curly tail with a bow
    var cx = ox, cy = oy - 14 - inf, rx = 37, ry = 14 + inf, i, r = rng(515), tu = [], x, y, tail = [[cx + 34, cy + 1, 6], [cx + 41, cy - 5, 5.6], [cx + 42, cy - 12, 5.2], [cx + 37, cy - 16, 4.6]];
    tail.forEach(function (t) { ell(g, t[0], t[1], t[2] + 1, t[2] + 1, OUT); });
    tail.forEach(function (t, j) { ell(g, t[0], t[1], t[2], t[2], j & 1 ? FUR : FURM); ell(g, t[0] - 1, t[1] - 2, t[2] - 3, t[2] - 3, FURH); });
    for (i = 0; i < 54; i++) {                // shaggy locks round the edge: pointed tufts, longer and droopier at the bottom
      var a = i / 54 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), len = 4 + Math.floor(r() * 4), bx = cx + c * rx * 0.97, by = cy + s * ry * 0.97;
      tu.push({ p: [[bx - s * 3, by + c * 3], [bx + s * 3, by - c * 3], [bx + c * len * 0.7, by + s * len + (s > 0.2 ? len * 0.8 : 0)]], s: s });
    }
    tu.forEach(function (t) { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { poly(g, t.p.map(function (p) { return [p[0] + o[0], p[1] + o[1]]; }), OUT); }); });
    ell(g, cx, cy, rx + 1, ry + 1, OUT);
    tu.forEach(function (t) { poly(g, t.p, t.s < -0.4 ? FURH : t.s < 0.2 ? FUR : FURM); });
    ell(g, cx, cy, rx, ry, FURD); ell(g, cx, cy - 1.5, rx - 2, ry - 3, FURM); ell(g, cx - 1, cy - 4, rx - 5, ry - 7, FUR); ell(g, cx - 8, cy - 9, rx * 0.5, ry * 0.36, FURH);
    for (i = 0; i < 70; i++) {                // long fur strokes: short slanting lines of two tones
      var fr = Math.floor(i / 10), fx = cx - rx + 6 + (i % 10) * ((rx * 2 - 12) / 10) + (fr & 1) * 4, fy = cy - ry + 3 + fr * 4.6, ex = (fx - cx) / rx, ey = (fy - cy) / ry;
      if (ex * ex + ey * ey > 0.8) continue;
      R(g, fx, fy, 1, 1, FURD); R(g, fx + 1, fy + 1, 1, 1, FURD); R(g, fx + 1, fy + 2, 1, 1, FURD); R(g, fx, fy - 1, 1, 1, FURH);
    }
    // a patchwork blanket tucked over the back (soft, dusty colours)
    var QC = ['#7a9ac0', '#e8d8a8', '#c88a98', '#8ab8a0'], qx0 = cx - 31, qw = 20;
    for (x = qx0; x < qx0 + qw; x++) for (y = cy - ry - 2; y < cy + ry * 0.25; y++) {
      var qx = (x - cx) / (rx + 1.5), qy = (y - cy) / (ry + 1.5); if (qx * qx + qy * qy > 1) continue;
      var u = Math.floor((x - qx0) / 4), v = Math.floor((y - (cy - ry - 2)) / 4), edge = ((x - qx0) % 4 === 0) && ((y + x) & 1);
      R(g, x, y, 1, 1, edge ? '#4a4a6a' : mix(QC[(u + v * 2) & 3], '#ffffff', (y < cy - ry + 3 ? 0.14 : 0)));
    }
    for (x = qx0; x < qx0 + qw; x++) { var yy = Math.round(cy + ry * 0.25 - 1); if (Math.abs((x - cx) / (rx + 1.5)) < 0.9) R(g, x, yy, 1, 1, (x & 1) ? '#f0e8d0' : '#4a4a6a'); }
    ell(g, cx - 25, cy + 7, 11, 7, OUT); ell(g, cx - 25, cy + 7, 10, 6, FURM); ell(g, cx - 27, cy + 4, 6, 2.6, FURH);                          // hind haunch
    ellO(g, cx - 35, oy - 3, 8, 4.4, FUR); ell(g, cx - 37, oy - 5, 4, 1.8, FURH); for (i = -1; i <= 1; i++) R(g, cx - 35 + i * 3, oy - 1, 1, 3, FURD);   // hind paw
  }
  function bodySheet() { var T = cvs(BW * 2, BH), g = T.g; drawBody(g, BW / 2, BH - 3, 0); drawBody(g, BW * 1.5, BH - 3, 1); return T.c; }
  var HW = 48, HH = 62, HX = 24, HY = 30;
  var HEADS = [
    { key: 'nerv', ear: '#d49a68', earI: '#f4b8a8', ribbon: '#f0c030', ribbonH: '#fff0a0', patch: '#d8a070' },       // left: awake, nervous, spectacles, yellow ribbon
    { key: 'cap', ear: '#c88a5a', earI: '#f4b8a8', ribbon: '#58b878', ribbonH: '#b8f0c8', patch: null },              // middle: nightcap, green collar
    { key: 'drool', ear: '#dca878', earI: '#f4b8a8', ribbon: '#4a8ae0', ribbonH: '#a8d0ff', patch: '#e8c490' }       // right: drooling, blue ribbon
  ];
  function eyeShut(g, x, y) { R(g, x - 2, y, 1, 1, '#2a2236'); R(g, x - 1, y + 1, 3, 1, '#2a2236'); R(g, x + 2, y, 1, 1, '#2a2236'); R(g, x - 3, y - 1, 1, 1, '#2a2236'); R(g, x + 3, y - 1, 1, 1, '#2a2236'); }
  function eyeOpen(g, x, y, r, px, py, pr) { ellO(g, x, y, r, r, '#ffffff'); R(g, x + px - Math.floor(pr / 2), y + py - Math.floor(pr / 2), pr, pr, '#2a2236'); R(g, x + px - Math.floor(pr / 2), y + py - Math.floor(pr / 2), 1, 1, '#ffffff'); }
  function bow(g, bx, by, col, hi, dot) {
    poly(g, [[bx, by], [bx - 7, by - 5], [bx - 7, by + 4]], OUT); poly(g, [[bx, by], [bx + 7, by - 5], [bx + 7, by + 4]], OUT);
    poly(g, [[bx, by], [bx - 6, by - 4], [bx - 6, by + 3]], col); poly(g, [[bx, by], [bx + 6, by - 4], [bx + 6, by + 3]], col); R(g, bx - 1, by - 1, 3, 3, mix(col, '#000000', 0.3)); R(g, bx - 5, by - 3, 2, 1, hi); R(g, bx + 3, by - 3, 2, 1, hi);
    if (dot) { R(g, bx - 4, by, 1, 1, '#ffffff'); R(g, bx + 4, by - 1, 1, 1, '#ffffff'); R(g, bx + 3, by + 2, 1, 1, '#ffffff'); }
  }
  function drawHead(g, ox, oy, H, f) {
    var i, k = H.key;
    // collar (a ribbon under the chin) with a little name tag that rests on the pillow
    var cc = H.ribbon, ccH = H.ribbonH;
    R(g, ox - 9, oy + 10, 19, 4, OUT); R(g, ox - 8, oy + 11, 17, 2, cc); R(g, ox - 8, oy + 11, 17, 1, ccH); R(g, ox - 9, oy + 9, 3, 2, cc); R(g, ox + 7, oy + 9, 3, 2, cc);
    R(g, ox - 7, oy + 14, 7, 6, OUT); R(g, ox - 6, oy + 15, 5, 4, '#f0c840'); R(g, ox - 6, oy + 15, 5, 1, '#fff0a0'); R(g, ox - 5, oy + 17, 3, 1, '#a07818'); R(g, ox - 4, oy + 13, 1, 2, '#a07818');
    // floppy ears (alert and pinned back on the nervous one)
    var alert = k === 'nerv', lift = (k === 'cap' && f === 1) ? -1 : 0;
    [-1, 1].forEach(function (sx) {
      var pts = alert ? [[ox + sx * 8, oy - 8], [ox + sx * 13, oy - 16], [ox + sx * 18, oy - 9], [ox + sx * 17, oy - 1], [ox + sx * 11, oy - 1]]
        : [[ox + sx * 8, oy - 9], [ox + sx * 15, oy - 7 + lift], [ox + sx * 19, oy + 3], [ox + sx * 17, oy + 11], [ox + sx * 12, oy + 10], [ox + sx * 9, oy + 1]];
      outlinePoly(g, pts, H.ear); var ip = alert ? [[ox + sx * 11, oy - 7], [ox + sx * 14, oy - 12], [ox + sx * 16, oy - 8], [ox + sx * 14, oy - 3]] : [[ox + sx * 11, oy - 4], [ox + sx * 15, oy - 2], [ox + sx * 16, oy + 5], [ox + sx * 13, oy + 7]];
      poly(g, ip, H.earI);
    });
    // head, cheek fluff, muzzle, nose
    ellO(g, ox, oy, 12, 11, FUR); ell(g, ox, oy + 2, 11, 8, FUR); ell(g, ox - 3, oy - 6, 5, 3, FURH);
    ellO(g, ox - 11, oy + 5, 3.4, 3.4, FUR); ellO(g, ox + 11, oy + 5, 3.4, 3.4, FUR); ell(g, ox - 11, oy + 5, 2.6, 2.6, FURM); ell(g, ox + 11, oy + 5, 2.6, 2.6, FURM);
    ell(g, ox, oy, 12, 11, FUR); ell(g, ox, oy + 2, 11, 8, FUR); ell(g, ox - 3, oy - 6, 5, 3, FURH);
    if (H.patch) ell(g, ox + (k === 'nerv' ? -5 : 6), oy - 3, 4, 4, H.patch);
    ellO(g, ox, oy + 6, 7, 5, FURH); ellO(g, ox, oy + 3, 3.4, 2.4, '#2a2236'); R(g, ox - 2, oy + 2, 1, 1, '#8a7aa0'); R(g, ox - 1, oy + 2, 1, 1, '#6a5a80');
    for (i = -1; i <= 1; i += 2) { R(g, ox + i * 4, oy + 7, 1, 1, '#c8a878'); R(g, ox + i * 5, oy + 6, 1, 1, '#c8a878'); }
    var ey = oy - 2, lx = ox - 5, rx = ox + 5;
    if (k !== 'cap') { poly(g, [[ox - 3, oy - 10], [ox + 1, oy - 10], [ox - 1, oy - 5]], FURD); poly(g, [[ox + 1, oy - 10], [ox + 5, oy - 10], [ox + 3, oy - 6]], FURM); poly(g, [[ox - 7, oy - 9], [ox - 3, oy - 10], [ox - 5, oy - 6]], FURM); }   // shaggy fringe
    ell(g, ox - 11, oy + 9, 2.4, 2, FURM); ell(g, ox + 11, oy + 9, 2.4, 2, FURM);
    if (k === 'nerv') {                      // awake and anxious: big eyes, tiny pupils, raised worried brows, sweat
      var pxo = f === 1 ? 1 : f === 0 ? -1 : 0;
      if (f === 2) { eyeShut(g, lx, ey); eyeShut(g, rx, ey); ell(g, ox - 7, oy + 7, 3, 2, '#f4b8a8'); ell(g, ox + 7, oy + 7, 3, 2, '#f4b8a8'); }
      else { eyeOpen(g, lx, ey, 3.6, pxo, f === 3 ? -1 : 0, 2); eyeOpen(g, rx, ey, 3.6, pxo, f === 3 ? -1 : 0, 2); }
      R(g, lx - 4, ey - 6, 3, 1, '#7a4a2a'); R(g, lx - 2, ey - 7, 3, 1, '#7a4a2a'); R(g, rx + 2, ey - 6, 3, 1, '#7a4a2a'); R(g, rx, ey - 7, 3, 1, '#7a4a2a');
      var my = oy + 9; for (i = 0; i < 6; i++) R(g, ox - 4 + i, my + (i & 1), 1, 1, '#2a2236');
      if (f === 3) { R(g, ox - 2, my - 1, 5, 3, '#2a2236'); R(g, ox - 1, my, 3, 1, '#f4b8a8'); }
      R(g, ox + 12, oy - 9, 1, 1, '#d8f0ff'); R(g, ox + 11, oy - 8, 3, 3, '#9ad8f0'); R(g, ox + 12, oy - 6, 1, 2, '#9ad8f0'); R(g, ox + 12, oy - 8, 1, 1, '#ffffff');
      if (f === 3) { R(g, ox - 13, oy - 4, 1, 1, '#d8f0ff'); R(g, ox - 14, oy - 3, 3, 3, '#9ad8f0'); R(g, ox - 13, oy - 1, 1, 2, '#9ad8f0'); }
      [lx, rx].forEach(function (sx) { var q; g.fillStyle = 'rgba(190,230,255,0.3)'; g.fillRect(sx - 4, ey - 4, 9, 9); for (q = 0; q < 32; q++) { var an = q / 32 * Math.PI * 2, px2 = Math.round(sx + Math.cos(an) * 5.3), py2 = Math.round(ey + Math.sin(an) * 5.3); R(g, px2, py2, 1, 1, '#3a2208'); R(g, px2 + (Math.cos(an) > 0 ? -1 : 1), py2, 1, 1, '#7a5420'); } R(g, sx - 4, ey - 5, 3, 1, '#fff0c0'); });
      R(g, ox - 1, ey - 1, 3, 2, '#3a2208'); R(g, lx - 7, ey - 1, 2, 2, '#3a2208'); R(g, rx + 6, ey - 1, 2, 2, '#3a2208');                                  // round spectacles on the awake, nervous head
      bow(g, ox - 9, oy - 12, H.ribbon, H.ribbonH, false);
    } else if (k === 'cap') {                // sound asleep in a star-spotted nightcap
      if (f === 2) { eyeOpen(g, lx, ey, 3, 1, 0, 2); eyeShut(g, rx, ey); R(g, lx - 3, ey - 5, 5, 1, '#7a4a2a'); }
      else { eyeShut(g, lx, ey); eyeShut(g, rx, ey); }
      if (f === 1) { ell(g, ox, oy + 10, 3.6, 2.8, '#2a2236'); ell(g, ox, oy + 11, 2.2, 1.4, '#f07a9a'); }
      else if (f === 3) { ell(g, ox, oy + 10, 4.6, 4, '#2a2236'); ell(g, ox, oy + 12, 3, 1.8, '#f07a9a'); }
      else { R(g, ox - 3, oy + 10, 7, 1, '#2a2236'); R(g, ox - 4, oy + 9, 1, 1, '#2a2236'); R(g, ox + 4, oy + 9, 1, 1, '#2a2236'); }
      ellO(g, ox, oy - 10, 11, 7, '#4a5aa8'); ell(g, ox, oy - 10, 11, 7, '#4a5aa8'); ell(g, ox - 3, oy - 13, 6, 2.6, '#6a7ac8');
      [[ox + 8, oy - 15, 6], [ox + 14, oy - 13, 5], [ox + 18, oy - 8, 4]].forEach(function (c) { ell(g, c[0], c[1], c[2] + 1, c[2] + 1, OUT); }); [[ox + 8, oy - 15, 6], [ox + 14, oy - 13, 5], [ox + 18, oy - 8, 4]].forEach(function (c, j) { ell(g, c[0], c[1], c[2], c[2], j & 1 ? '#3a4a98' : '#4a5aa8'); });
      ellO(g, ox + 20, oy - 3, 3.6, 3.6, '#f6f2ff'); R(g, ox + 19, oy - 5, 1, 1, '#ffffff');
      R(g, ox - 11, oy - 5, 23, 4, OUT); R(g, ox - 10, oy - 4, 21, 2, '#f0ecf8'); R(g, ox - 10, oy - 4, 21, 1, '#ffffff');
      [[ox - 5, oy - 11], [ox + 2, oy - 13], [ox + 7, oy - 16], [ox + 13, oy - 14], [ox - 1, oy - 9]].forEach(function (s) { R(g, s[0], s[1], 2, 1, '#f6e060'); R(g, s[0] + 0, s[1] - 1, 1, 3, '#f6e060'); });
    } else {                                 // drooling, blue ribbon, tongue out
      if (f === 3) { eyeOpen(g, lx, ey, 3.4, 0, -1, 2); eyeShut(g, rx, ey); R(g, lx - 3, ey - 5, 6, 1, '#7a4a2a'); }
      else { eyeShut(g, lx, ey); eyeShut(g, rx, ey); }
      var wide = f === 2;
      ell(g, ox + 1, oy + 10, wide ? 4.4 : 3.4, wide ? 3.4 : 2.4, '#4a1c2c');
      ellO(g, ox + 3, oy + 13, 2.6, 4, '#f07a9a'); R(g, ox + 3, oy + 11, 1, 4, '#d85a7a');
      var dl = f === 1 ? 10 : f === 2 ? 6 : 4, sw = f === 2 ? 1 : 0; R(g, ox + 3 + sw, oy + 17, 1, dl, '#cfe8f4'); R(g, ox + 2 + sw, oy + 17 + dl, 3, 2, '#cfe8f4'); R(g, ox + 3 + sw, oy + 17 + dl + 2, 1, 1, '#ffffff');
      bow(g, ox + 9, oy - 12, H.ribbon, H.ribbonH, true);
    }
  }
  function headSheet(H) { var T = cvs(HW * 4, HH), g = T.g; for (var f = 0; f < 4; f++) drawHead(g, f * HW + HX, HY, H, f); return T.c; }

  // ------------------------------------------------------------------ the Cellar Mimic (original): a treasure chest with ideas
  var MW = 48, MH = 46;
  function drawMimic(g, ox, oy, f) {
    var lift = f === 2 ? 7 : 0, by = oy - lift, i;
    if (f === 2) { [-13, 10].forEach(function (dx) { R(g, ox + dx, oy - 6, 5, 6, OUT); R(g, ox + dx + 1, oy - 6, 3, 5, '#8a5a34'); R(g, ox + dx, oy - 1, 6, 2, OUT); R(g, ox + dx, oy - 1, 5, 1, '#6a4026'); }); }
    var lidUp = f === 3 ? 3 : f === 4 ? 12 : 0;
    // base
    R(g, ox - 18, by - 14, 37, 14, OUT); R(g, ox - 17, by - 13, 35, 12, '#9a6a40'); for (i = 0; i < 6; i++) R(g, ox - 14 + i * 6, by - 13, 1, 12, '#7a4c2a'); R(g, ox - 17, by - 2, 35, 1, '#5e3a26'); R(g, ox - 17, by - 13, 35, 1, '#b88250');
    [-13, 10].forEach(function (dx) { R(g, ox + dx, by - 14, 4, 14, OUT); R(g, ox + dx + 1, by - 13, 2, 12, '#6a7088'); R(g, ox + dx + 1, by - 13, 1, 12, '#9aa0b8'); R(g, ox + dx + 1, by - 11, 2, 1, '#d0d4e4'); R(g, ox + dx + 1, by - 4, 2, 1, '#d0d4e4'); });
    if (f >= 3) {                              // the mouth: dark inside, tiny sharp teeth, a long pink tongue
      var gy = by - 14 - lidUp;
      R(g, ox - 16, gy, 33, lidUp + 3, '#3a0c1c'); R(g, ox - 16, by - 15, 33, 2, '#5a1a2a');
      for (i = 0; i < 8; i++) { R(g, ox - 15 + i * 4, by - 14, 2, 2, '#fffbe8'); R(g, ox - 14 + i * 4, by - 12, 1, 1, '#fffbe8'); }
      if (f === 4) for (i = 0; i < 8; i++) { R(g, ox - 14 + i * 4, gy + 1, 2, 3, '#fffbe8'); R(g, ox - 13 + i * 4, gy + 4, 1, 1, '#fffbe8'); }
      var tx = f === 4 ? ox + 1 : ox + 6;
      R(g, tx, by - 15, 8, 4, OUT); R(g, tx + 1, by - 14, 6, 3, '#f07a9a'); R(g, tx + 1, by - 11, 6, 8, OUT); R(g, tx + 2, by - 11, 4, 8, '#f07a9a'); R(g, tx + 3, by - 11, 1, 7, '#d85a7a'); R(g, tx + 2, by - 3, 5, 3, OUT); R(g, tx + 3, by - 3, 3, 2, '#f07a9a'); R(g, tx + 2, by - 10, 1, 4, '#ffb0c8');
    }
    // the lid (hinged at the back, it lifts when the mimic grins)
    var ly = by - 14 - lidUp;
    if (f === 4) {                             // wide open: the lid stands behind, underside facing us
      poly(g, [[ox - 17, ly + 4], [ox + 18, ly + 4], [ox + 14, ly - 12], [ox - 13, ly - 12]], OUT); poly(g, [[ox - 16, ly + 3], [ox + 17, ly + 3], [ox + 13, ly - 11], [ox - 12, ly - 11]], '#6a2438');
      R(g, ox - 11, ly - 11, 24, 2, '#a8744a'); eyeM(g, ox - 8, ly - 4, 3, 1, 0); eyeM(g, ox + 8, ly - 4, 3, 1, 0);
    } else {
      R(g, ox - 18, ly - 10, 37, 11, OUT); R(g, ox - 17, ly - 9, 35, 9, '#a8744a'); R(g, ox - 17, ly - 9, 35, 1, '#d09860'); for (i = 0; i < 6; i++) R(g, ox - 14 + i * 6, ly - 9, 1, 9, '#8a5a34');
      ell(g, ox, ly - 10, 17, 3.4, OUT); ell(g, ox, ly - 10, 16, 2.6, '#b88250'); ell(g, ox - 4, ly - 11, 8, 1.4, '#d8a870');
      [-13, 10].forEach(function (dx) { R(g, ox + dx, ly - 11, 4, 12, OUT); R(g, ox + dx + 1, ly - 10, 2, 10, '#6a7088'); R(g, ox + dx + 1, ly - 10, 1, 10, '#9aa0b8'); });
      if (f === 0 || f === 2) { eyeShutM(g, ox - 7, ly - 5); eyeShutM(g, ox + 8, ly - 5); }     // eyes shut, a tiny smile of woodgrain
      else { eyeM(g, ox - 7, ly - 5, 3, f === 3 ? 1 : -1, 0); eyeM(g, ox + 8, ly - 5, 3, f === 3 ? -1 : -1, 0); }
    }
    R(g, ox - 3, by - 15, 8, 7, OUT); R(g, ox - 2, by - 14, 6, 5, GOLDD); R(g, ox - 2, by - 14, 6, 1, GOLD); R(g, ox, by - 12, 2, 3, '#2a1a10');   // the lock, like a little nose
  }
  function eyeShutM(g, x, y) { R(g, x - 2, y, 1, 1, '#3a2218'); R(g, x - 1, y + 1, 3, 1, '#3a2218'); R(g, x + 2, y, 1, 1, '#3a2218'); }
  function eyeM(g, x, y, r, px, py) { ellO(g, x, y, r, r, '#fff8d8'); R(g, x + px - 1, y + py - 1, 2, 3, '#c89a10'); R(g, x + px, y + py - 1, 1, 3, '#1a1008'); R(g, x - 2, y - 2, 1, 1, '#ffffff'); }
  function mimicSheet() { var T = cvs(MW * 5, MH), g = T.g; for (var f = 0; f < 5; f++) drawMimic(g, f * MW + 24, MH - 2, f); return T.c; }
  function fxSheet() {                         // 3 snore-bubble sizes (14x14 each) and a droplet
    var T = cvs(14 * 3 + 4, 14), g = T.g, sz = [4, 5.6, 6.6];
    sz.forEach(function (r, i) { var cx = i * 14 + 7, cy = 8; ell(g, cx, cy, r + 1, r + 1, '#6a98d0'); ell(g, cx, cy, r, r, 'rgba(214,236,255,0.92)'); ell(g, cx, cy, r - 1.5, r - 1.5, 'rgba(236,248,255,0.95)'); R(g, cx - Math.round(r * 0.5), cy - Math.round(r * 0.5), 2, 2, '#ffffff'); });
    R(g, 14 * 3 + 1, 4, 2, 5, '#9ad8f0'); R(g, 14 * 3, 6, 4, 3, '#9ad8f0'); R(g, 14 * 3 + 1, 5, 1, 1, '#ffffff');
    return T.c;
  }

  // ------------------------------------------------------------------ walls
  function wallPaint(F, D, len, lit, r2) {
    var WH = L.G().WH, v, u, course, i;
    for (v = 0; v < WH; v += 10) {
      course = v / 10; u = -((course * 9) % 17);
      while (u < len) {
        var bw = 16 + ((course * 7 + Math.round(u) + 40) % 9), x0 = Math.max(0, u), ww = Math.min(bw, len - x0) - 1;
        var base = STN[(course * 3 + Math.round(u / 4) + 50) % 5], shade = v > WH - 26 ? (v - (WH - 26)) / 80 : 0, col = mix(base, '#1a1a2c', Math.min(0.55, shade + 0.05 * (course % 3)));
        if (ww > 0) {
          F(x0, v, ww, 9, D(col)); F(x0, v + 8, ww, 1, D(mix(col, '#12121e', 0.35))); F(x0, v, ww, 1, D(mix(col, '#ffffff', 0.1)));
          if (r2() < 0.35) F(x0 + 2 + (r2() * Math.max(1, ww - 6) | 0), v + 2 + (r2() * 4 | 0), 2, 1, D(mix(col, '#1a1a2c', 0.25)));
          if (r2() < 0.07) F(x0 + 1, v + 6, 4, 3, D('#4c6a46'));
        }
        F(u + bw - 1, v, 1, 9, D(MORT)); u += bw;
      }
      F(0, v + 9, len, 1, D(MORT));
    }
    for (i = 0; i < len / 16; i++) { var sx = r2() * len | 0, sl = 14 + (r2() * 36 | 0); F(sx, WH - 10 - sl, 1, sl, D('#3a3a52')); if (r2() < 0.5) F(sx + 1, WH - 10 - sl + 8, 1, sl - 8, D('#44445c')); }
    F(0, 0, len, 5, D('#2a2a3e')); F(0, 5, len, 1, D('#4a4a62'));
    F(0, WH - 9, len, 9, D('#34344c')); F(0, WH - 10, len, 1, D('#5a5a76')); F(0, WH - 1, len, 1, D('#1e1e30'));
  }
  function decor(WR, WL) {
    var WH = L.G().WH, k;
    function pillar(Wd, u, w) {
      Wd.F(u, 5, w, WH - 14, Wd.D('#80809a')); Wd.F(u, 5, 1, WH - 14, Wd.D('#a4a4bc')); Wd.F(u + w - 1, 5, 1, WH - 14, Wd.D('#56566e'));
      Wd.F(u - 2, WH - 16, w + 4, 4, Wd.D('#9494ae')); Wd.F(u - 2, WH - 16, w + 4, 1, Wd.D('#b4b4c8')); Wd.F(u - 2, 4, w + 4, 5, Wd.D('#767690'));
    }
    [0, 56, 112, 168, 216].forEach(function (u) { pillar(WR, u, 8); });
    [0, 49, 94, 138].forEach(function (u) { pillar(WL, u, 5); });
    var nu = 178, nw = 36;                    // the boss nook: a deep dark arch in the right wall
    for (k = -3; k < nw + 3; k++) { var tp = archTop({ w: nw + 6, v0: 4, h: 80 }, k + 3), inn = (k >= 0 && k < nw) ? Math.round(archTop({ w: nw, v0: 4, h: 76 }, k)) : 4; WR.F(nu + k, inn, 1, Math.max(0, Math.round(tp) - inn), WR.D(k % 6 === 0 ? '#a8a8c0' : '#8c8ca4')); }
    for (k = 0; k < nw; k++) { var tq = Math.round(archTop({ w: nw, v0: 4, h: 76 }, k)); WR.F(nu + k, 4, 1, tq - 4, mix('#0a0814', '#2a2040', Math.abs(k - nw / 2) / (nw / 2) * 0.5)); }
    stairArch(WL);
  }
  function stoneCaps(g, NX, NY, WH, T) {      // repaint the kit's timber caps and plinth in stone
    poly(g, [P(0, 0, WH), P(NX, 0, WH), P(NX, -T, WH), P(-T, -T, WH), P(-T, NY, WH), P(0, NY, WH)], '#4c4c66');
    line(g, P(0, 0, WH)[0], P(0, 0, WH)[1], P(NX, 0, WH)[0], P(NX, 0, WH)[1], '#8a8aa4'); line(g, P(0, 0, WH)[0] - 1, P(0, 0, WH)[1], P(0, NY, WH)[0], P(0, NY, WH)[1], '#8a8aa4');
    poly(g, [P(NX, 0, 0), P(NX, -T, 0), P(NX, -T, WH), P(NX, 0, WH)], '#6a6a84'); poly(g, [P(0, NY, 0), P(-T, NY, 0), P(-T, NY, WH), P(0, NY, WH)], '#7a7a94');
    for (var z = 10; z < WH; z += 10) { line(g, P(NX, 0, z)[0], P(NX, 0, z)[1], P(NX, -T, z)[0], P(NX, -T, z)[1], '#3a3a52'); line(g, P(0, NY, z)[0], P(0, NY, z)[1], P(-T, NY, z)[0], P(-T, NY, z)[1], '#4a4a62'); }
    var r = rng(77); [[P(-T, NY), P(NX, NY)], [P(NX, NY), P(NX, -T)]].forEach(function (f, j) {
      var a = f[0], b = f[1], n = Math.abs(b[0] - a[0]), x = 3;
      poly(g, [a, b, [b[0], b[1] + 10], [a[0], a[1] + 10]], j ? '#50506a' : '#5e5e78'); line(g, a[0], a[1], b[0], b[1], '#8a8aa6'); line(g, a[0], a[1] + 5, b[0], b[1] + 5, '#34344c'); line(g, a[0], a[1] + 10, b[0], b[1] + 10, '#22222f');
      while (x < n - 3) { var t = x / n, px = Math.round(a[0] + (b[0] - a[0]) * t), py = Math.round(a[1] + (b[1] - a[1]) * t); R(g, px, py + ((x >> 2) & 1 ? 1 : 6), 1, 4, '#34344c'); x += 9 + (r() * 6 | 0); }
    });
  }
  function bridge(g) {
    var b = BR, z = b.z, rl = 1.0, pts = [[b.x0, 0], [b.x0 + rl, z], [b.x1 - rl, z], [b.x1, 0]], i, k;
    function zAt(xa) { return xa < pts[1][0] ? (xa - pts[0][0]) / rl * z : xa > pts[2][0] ? (b.x1 - xa) / rl * z : z; }
    function rail(y, face, cap) { for (i = 0; i < 3; i++) { var a = pts[i], c = pts[i + 1]; poly(g, [P(a[0], y, a[1]), P(c[0], y, c[1]), P(c[0], y, c[1] + 8), P(a[0], y, a[1] + 8)], face); line(g, P(a[0], y, a[1] + 8)[0], P(a[0], y, a[1] + 8)[1], P(c[0], y, c[1] + 8)[0], P(c[0], y, c[1] + 8)[1], cap); line(g, P(a[0], y, a[1])[0], P(a[0], y, a[1])[1], P(c[0], y, c[1])[0], P(c[0], y, c[1])[1], '#2a2a40'); } }
    rail(b.y0, '#62627e', '#a8a8c4');
    poly(g, [P(b.x0, b.y0, 0), P(b.x0 + rl, b.y0, z), P(b.x1 - rl, b.y0, z), P(b.x1, b.y0, 0), P(b.x1, b.y1, 0), P(b.x1 - rl, b.y1, z), P(b.x0 + rl, b.y1, z), P(b.x0, b.y1, 0)], '#a2a2bc');
    for (k = 1; k < 16; k++) { var xa = b.x0 + k * (b.x1 - b.x0) / 16, pa = P(xa, b.y0, zAt(xa)), pb = P(xa, b.y1, zAt(xa)); line(g, pa[0], pa[1], pb[0], pb[1], k & 1 ? '#8a8aa6' : '#7a7a96'); }
    poly(g, [P(b.x0, b.y1, 0), P(b.x0 + rl, b.y1, z), P(b.x1 - rl, b.y1, z), P(b.x1, b.y1, 0)], '#5e5e7a');
    var mx = (b.x0 + b.x1) / 2, arc = []; for (i = 0; i <= 14; i++) { var t = Math.PI * i / 14; arc.push(P(mx + Math.cos(t) * 1.05, b.y1, Math.sin(t) * 5.5)); }
    poly(g, arc, '#0c1822');
    for (i = 0; i < arc.length - 1; i++) { line(g, arc[i][0], arc[i][1] - 1, arc[i + 1][0], arc[i + 1][1] - 1, '#c0c0d8'); line(g, arc[i][0], arc[i][1] - 2, arc[i + 1][0], arc[i + 1][1] - 2, '#8a8aa6'); }
    for (k = 1; k < 9; k++) { var xb = b.x0 + k * (b.x1 - b.x0) / 9, pp = P(xb, b.y1, zAt(xb)); if (xb < mx - 1.1 || xb > mx + 1.1) R(g, pp[0], pp[1] + 1, 1, Math.max(2, 6 - 0), '#46465e'); }
    line(g, P(b.x0, b.y1, 0)[0], P(b.x0, b.y1, 0)[1], P(b.x0 + rl, b.y1, z)[0], P(b.x0 + rl, b.y1, z)[1], '#2a2a40'); line(g, P(b.x1, b.y1, 0)[0], P(b.x1, b.y1, 0)[1], P(b.x1 - rl, b.y1, z)[0], P(b.x1 - rl, b.y1, z)[1], '#2a2a40');
    line(g, P(b.x0 + rl, b.y1, z)[0], P(b.x0 + rl, b.y1, z)[1], P(b.x1 - rl, b.y1, z)[0], P(b.x1 - rl, b.y1, z)[1], '#c0c0d8');
    rail(b.y1, '#7a7a98', '#c8c8e0');
  }
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY;
    var K = L.roomKit({ seed: 8844, noWindow: true, door: { u0: DU }, floorFn: floorFn, wallPaint: wallPaint, decor: decor });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k, r3 = rng(404);
    var add = function (s) { art.statics.push(s); return s; };
    stoneCaps(g, NX, NY, WH, 0.28);
    // ---- right wall: three cells (vacant, the retired adventurer's, something with eyes), their tags, chains on the pillars
    var cellP = [], cellR = [];
    ['A', 'B', 'C'].forEach(function (kind, j) {
      cellP.push(P(CELLX[j], 0.02, 2)); cellR.push(wallBlit(g, 'R', CELLX[j], 0.02, 2, cellArt(kind)));
      if (j === 1) { var fs = wallBlit(g, 'R', CELLX[j] - 0.28, 0.03, 75, fishSign()); art.fishR = fs; }
      else wallBlit(g, 'R', CELLX[j] + 0.625, 0.03, 77, plank(28, 11, ['CELL ' + (j + 1)], '#e8d8b0', '#4a4a64', '#2a2a3e'));
    });
    glow(mg, cellP[2][0] + 14, cellP[2][1] - 72 + 7 + 24, 8, '#f2dc60', 0.3); glow(mg, cellP[2][0] + 26, cellP[2][1] - 72 + 13 + 24, 8, '#f2dc60', 0.3);
    [3.75, 7.25].forEach(function (ix) { wallBlit(g, 'R', ix - 0.4375, 0.03, 34, manacles()); });
    [3.75, 7.25, 10.75, 13.75].forEach(function (ix) { var p = P(ix, 0.05, 58); torchArt(g, gg, art, p[0], p[1], 52); add({ x: p[0] - 5, y: p[1] - 10, w: 10, h: 28, texts: ['A wall torch. Warm, smoky, and hung exactly where it can scorch a sleeve.', 'The torch crackles. Somewhere below it a spider moves house.'] }); });
    var cbx = function (j, cx, cy) { return [cellP[j][0] + cx, cellP[j][1] + Math.floor(cx / 2) - 72 + cy]; };
    // ---- left wall: the vault door, the plaque, the stair
    var vd = wallBlit(g, 'L', 0.35, 0.02, 2, darken(ironDoor(), 0.2)); wallBlit(mg, 'L', 0.35, 0.02, 2, runeArt());
    var pq = wallBlit(g, 'L', 3.4, 0.03, 48, darken(plank(40, 25, ['DANGEROUS', 'TO GO', 'ALONE!'], '#3a2418', '#d8c8a0'), 0.18));
    [3.2, 6.05, 8.9].forEach(function (iy) { var p = P(0.05, iy, 58); torchArt(g, gg, art, p[0], p[1], 52); add({ x: p[0] - 5, y: p[1] - 10, w: 10, h: 28, texts: ['A wall torch. Warm, smoky, and hung exactly where it can scorch a sleeve.', 'The torch crackles. Somewhere below it a spider moves house.'] }); });
    web(g, OX, OY - WH + 3, 1, 15); web(g, OX, OY - WH + 3, -1, 15);
    // ---- floor: the hermit statue, rack, barrels
    hermit(g, gg, mg, art);
    var coinR = rng(9); for (i = 0; i < 6; i++) { var cp = P(1.3 + i * 0.75, 7.25 - i * 0.2 + coinR() * 0.1, 0); R(g, cp[0], cp[1], 3, 2, OUT); R(g, cp[0], cp[1], 2, 1, '#f2c44e'); R(g, cp[0], cp[1], 1, 1, '#fff0a0'); }    // a trail of coins from the stair
    rack(g, art);
    barrel(g, P(1.15, 1.05, 0), 17, IRON[1]); barrel(g, P(1.95, 0.8, 0), 15, '#a8741c', 'open'); barrel(g, P(1.55, 1.75, 0), 17, IRON[1]);
    brazier(g, gg, art, 6.4, 2.5);
    // ---- the mimic's spot gets a shadow (the sprite itself is dynamic)
    shadowOn(g, MIM[0], MIM[1] + 0.1, 17, 6, 0.4);
    // ---- the channel, the bridge, the boss nook
    bridge(g);
    bedArt(g, gg, art);
    harpBox(g, gg, mg, art); bowl(g, art);
    var hp = P(HSGNP[0], HSGNP[1], 0), hsg = plank(31, 17, ['DO NOT', 'TOUCH'], '#a8283a', '#e8d8b0'); shadowOn(g, HSGNP[0] + 0.02, HSGNP[1] + 0.03, 8, 3, 0.3); R(g, hp[0] - 1, hp[1] - 13, 3, 13, WOODD); R(g, hp[0], hp[1] - 13, 1, 13, WOOD); g.drawImage(hsg, hp[0] - 15, hp[1] - 29);
    art.harpSignR = { x: hp[0] - 16, y: hp[1] - 30, w: 33, h: 19 };
    var sp = P(6.3, 4.1, 0), sign = plank(40, 19, ['BEWARE OF', 'GOOD BOY'], '#4a2c1c', '#e8d8b0'); shadowOn(g, 6.32, 4.13, 10, 3, 0.3); R(g, sp[0] - 1, sp[1] - 16, 3, 16, WOODD); R(g, sp[0], sp[1] - 16, 1, 16, WOOD); g.drawImage(sign, sp[0] - 20, sp[1] - 34);
    art.signR = { x: sp[0] - 21, y: sp[1] - 35, w: 42, h: 22 };
    // ---- the boss: where the body and heads sit (sprites are made in build); the pillows are painted here
    var bc = art.bedC, hxs = [bc[0] - 29, bc[0], bc[0] + 29], hys = [bc[1] - 9, bc[1] - 12, bc[1] - 9];
    art.boss = { x: bc[0], y: bc[1] - 7 };
    art.heads = [[hxs[0], hys[0]], [hxs[1], hys[1]], [hxs[2], hys[2]]];
    art.heads.forEach(function (h, j) { pillow(g, h[0], h[1] + 11, j); });
    art.bodySheet = bodySheet(); art.headSheets = HEADS.map(headSheet); art.mimicSheet = mimicSheet(); art.fxSheet = fxSheet();
    art.mimicAt = P(MIM[0], MIM[1], 0);
    art.water = [P(8.58, 0, 0), P(9.72, 0, 0), P(9.72, 9, 0), P(8.58, 9, 0)];
    // ---- eggs
    var kn = cbx(1, 34, 27);
    art.eggs['retired-adventurer'] = { sx: kn[0] + 1, sy: kn[1] - 1 };
    art.eggs['dangerous-turnip'] = { sx: art.hermit.sword[0] + 1, sy: art.hermit.sword[1] - 10 };
    var lan = cbx(1, 10, 33); glow(gg, lan[0], lan[1], 26, '#ffb860', 0.42); glow(mg, lan[0], lan[1], 10, '#ffe090', 0.3);
    var k1 = cbx(1, 6, 12), k2 = cbx(1, 44, 62), kt = Math.min(k1[1], cbx(1, 44, 12)[1]);
    art.statics.unshift({ x: k1[0] - 1, y: kt, w: k2[0] - k1[0] + 2, h: cbx(1, 6, 62)[1] - kt + 2, egg: 'retired-adventurer', kind: 'parch', text: 'Retired adventurer\'s cell. A knee brace hangs on the wall, an arrow through it. A note: "I used to be an adventurer like you... then I took an arrow to the knee."' });
    art.statics.unshift({ x: art.fishR.x, y: art.fishR.y, w: art.fishR.w, h: art.fishR.h, egg: 'retired-adventurer', kind: 'parch', text: 'A hand-written sign nailed over the cell number: "Gone fishing. Back never." Inside, a made-up bedroll, a lantern, and a knee brace with an arrow through it.' });
    art.statics.unshift({ x: art.hermit.R.x, y: art.hermit.R.y, w: art.hermit.R.w, h: art.hermit.R.h, egg: 'dangerous-turnip', kind: 'parch', text: 'A hooded old statue by the torch, holding out a sword. A turnip sits at his feet. The plaque says: "It\'s dangerous to go alone! Take this."' });
    art.statics.unshift({ x: art.hermit.T.x, y: art.hermit.T.y, w: art.hermit.T.w, h: art.hermit.T.h, egg: 'dangerous-turnip', kind: 'parch', text: 'A small turnip at the old statue\'s feet. Nobody knows whether it is a backup weapon or lunch. The plaque says: "It\'s dangerous to go alone! Take this."' });
    art.statics.unshift({ x: pq.x, y: pq.y, w: pq.w, h: pq.h, egg: 'dangerous-turnip', kind: 'parch', text: 'A plaque: "It\'s dangerous to go alone! Take this." The statue below is holding out a sword. Nobody has taken it. Yet.' });
    // ---- the nook (the boss itself is clicked through def.boss)
    var HR = art.heads.map(function (h, j) { return { x: h[0] - 19, y: h[1] - 20, w: 38, h: 42, id: 'boss' + j, nook: true, stop: true, fn: function (sc) { sc.def.boss(sc, j); } }; });
    HR[1].y -= 8; HR[1].h += 8;
    HR.forEach(function (s) { art.statics.unshift(s); });
    art.statics.push({ x: art.boss.x - 46, y: art.boss.y - 60, w: 98, h: 56, id: 'bossbody', nook: true, stop: true, fn: function (sc) { sc.def.boss(sc, 3); } });
    art.statics.push({ x: art.boxR.x, y: art.boxR.y, w: art.boxR.w, h: art.boxR.h, id: 'harp', nook: true, stop: true, fn: function (sc) { sc.def.harp(sc); } });
    art.statics.push({ x: art.harpSignR.x, y: art.harpSignR.y, w: art.harpSignR.w, h: art.harpSignR.h, nook: true, kind: 'parch', texts: ['A little sign: "DO NOT TOUCH THE HARP." Underneath, smaller: "We mean it. Love, Management."', 'The sign has been underlined three times, once per head.'] });
    art.statics.push({ x: art.bedR.x, y: art.bedR.y + 8, w: art.bedR.w, h: art.bedR.h - 8, nook: true, texts: ['A round dog bed, three small pillows and one very tired hound. The pillows have been argued over. The one in the middle has won.', 'Chew toys everywhere: a squeaky duck (silenced, mercifully), two balls and a very, very chewed bone.', 'A tag on the bed: "PROPERTY OF FLUFFIKINS (all three)". Someone has added: "Please do not borrow the duck."', 'A big, chewed bone lies by the bed. It has been loved. It has also been loved a bit too hard.'] });
    art.statics.push({ x: art.bowlR.x, y: art.bowlR.y, w: art.bowlR.w, h: art.bowlR.h, nook: true, texts: ['A water bowl, marked FLUFFIKINS. Three tongues, one bowl. It is a rota, apparently.', 'The water in the bowl has a bone in it. It has had that bone for a very long time.'] });
    art.statics.push({ x: art.signR.x, y: art.signR.y, w: art.signR.w, h: art.signR.h, nook: true, text: 'A sign: "BEWARE OF GOOD BOY." Someone has underlined GOOD. Someone else has underlined BOY. Both have been bitten.' });
    var br = BR, bridgeRect = rectOf([P(br.x0, br.y1, 0), P(br.x1, br.y0, 0), P(br.x0 + 0.9, br.y0, br.z + 8), P(br.x1 - 0.9, br.y1, br.z + 8)]);
    art.statics.push({ x: bridgeRect.x, y: bridgeRect.y, w: bridgeRect.w, h: bridgeRect.h, id: 'bridge', nook: true, stop: true, fn: function (sc) { sc.def.cross(sc); } });
    // ---- the cells, vault, stair, rack, barrels, pillars
    art.statics.push({ x: cellR[0].x, y: cellR[0].y, w: cellR[0].w, h: cellR[0].h, texts: ['Cell 1: vacant. The door is open and there is a note: "Gone to lunch. Back never."', 'Tally marks on the wall: nine days, then a drawing of a sandwich, then more tally marks.', 'A bucket, a stool, a candle stub. It is the nicest cell. It has a view of another cell.'] });
    art.statics.push({ x: cellR[1].x, y: cellR[1].y, w: cellR[1].w, h: cellR[1].h, texts: ['Cell 2: empty, swept and spotless. Not a cobweb in sight.', 'The bedroll is made, the lantern is trimmed. Whoever left it left it tidy.'] });
    art.statics.push({ x: cellR[2].x, y: cellR[2].y, w: cellR[2].w, h: cellR[2].h, kind: 'velda', texts: ['Two yellow eyes blink at you from the dark. "Is it dinner?" "No." "...Oh."', 'Cell 3: a pile of chewed bones and two yellow eyes that never quite say what they are.', 'Something in the dark clears its throat. "Hello. Do you have any biscuits?" (Nobody has biscuits.)'] });
    art.statics.push({ x: vd.x, y: vd.y, w: vd.w, h: vd.h, id: 'vault', kind: 'parch', stop: true, fn: function (sc) { sc.def.vault(sc, vd); } });     // v14: opens with the Moon Stag's key
    art.lockAt = [vd.x + 20, vd.y + 43];                                                                                     // the moon-shaped lock plate (for the key glow)
    var sa = rectOf([P(0, 6.7, 0), P(0, 8.6, 0), P(0, 6.7, 54), P(0, 8.6, 54)]);
    art.statics.push({ x: sa.x, y: sa.y, w: sa.w, h: sa.h, id: 'stair', stop: true, fn: function (sc) { sc.def.up(sc, sa); } });
    art.statics.push(Object.assign({}, art.rackR, { texts: ['The rack. A sign says OUT OF ORDER. It is mostly used for drying socks now.', 'A stretching rack. The Sergeant swears nobody has been stretched on it. The socks, however, are very long.', 'Sorry. Ask the Sergeant, says the tag. The Sergeant says ask the tag.'] }));
    [[1.15, 1.05, 17, ['A barrel marked PICKLES?. The question mark is worrying.', 'Pickles. Probably. It is hard to tell after all these years.']], [1.95, 0.8, 17, ['An open barrel of something green and thoughtful. Do not stir it.', 'It bubbles once, politely, as you look.']], [1.55, 1.75, 17, ['A barrel marked DO NOT SNIFF. You sniffed. Never again.', 'Empty. It smells of old gravy and ambition.']]].forEach(function (b) { var p = P(b[0], b[1], 0); add({ x: p[0] - 10, y: p[1] - b[2] - 5, w: 21, h: b[2] + 7, texts: b[3] }); });
    [3.75, 7.25].forEach(function (ix) { var p = P(ix, 0.03, 34); add({ x: p[0] - 7, y: p[1] - 40, w: 14, h: 42, texts: ['A chain and an open shackle on the pillar. Someone left in a hurry. Or politely.', 'Rusty chains. They clink in a draught that is not there.'] }); });
    finishRoom(K);
    ART = art;
    return art;
  }
  function finishRoom(K) { L.finishKit(K); }
  function overlays() { var G = L.G(), out = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { out[k] = mk(G.RW, G.RH).c; }); return out; }

  // ------------------------------------------------------------------ boss and mimic behaviour
  var NERV = ['Shhh! SHHH! Please. They are finally asleep.', 'Do not touch the harp. I am begging you. I have not blinked since Tuesday.', 'He is not dangerous! He is just... extremely enthusiastic. When awake.', 'I am the one on duty. The other two are on a long, loud nap.', 'Good boy. Do not wake him. Do not touch the harp.'];
  var CAPPED = ['Snnnrrrk... *a snore bubble swells, and swells, and... pop.*', 'Mmm... biscuit... five more minutes...', '*one eye opens, sees you, closes again. "Later."*', 'Zzzzz... *his nightcap bobs gently*'];
  var DROOLY = ['Mrrrf. *a long strand of drool reaches the floor.*', 'Hrrrph... walkies...? *drool*', 'Gnnf. *licks the air, misses the air*', 'Blub. (He is dreaming of a very large bone.)'];
  var BODY = ['Good boy. Do not wake him. Do not touch the harp.', 'Good boy. Do not wake him. Do not touch the harp.', 'Fluffikins: three heads, one tail, nobody dares count the paws. Sound asleep, curled up on his bed.', 'A three-headed guard dog and a harp that keeps him asleep? Sounds like a book you may have read. (Fluffikins has not. He cannot hold a book.)', 'His fur is softer than it looks. You do not test this.'];
  var MIMIC = ['SNAP! ...Gently. He is only playing.', 'The chest blows a raspberry at you. Treasure? No. Rude? Yes.', 'Chomp-chomp. (He is gumming your sleeve, with love.)', 'Hee-hee-CHOMP! A wooden giggle.', 'The lid claps shut, then pops open again: "BOO!" (It is the same every time. He loves it.)'];
  function amb(fn, a) { try { if (GW.Audio && typeof GW.Audio[fn] === 'function') GW.Audio[fn](a); } catch (e) { /* audio is optional */ } }
  function bossPoke(sc, which) {
    amb('roomCue', 'snore');
    var B = sc.boss, art = sc.art, n = which, hp = n < 3 ? art.heads[n] : [art.boss.x, art.boss.y - 46];
    L.sight('fluffikins');
    var pool = n === 0 ? NERV : n === 1 ? CAPPED : n === 2 ? DROOLY : BODY;
    sc.say(pick(pool), hp[0], hp[1] - (n < 3 ? 26 : 12), 'velda');
    if (n === 1 || n === 3) { B.over[1] = { f: 2, t: 1300 }; if (B.bub.st === 'none') B.bub.st = 'grow', B.bub.t = 0; }
    if (n === 0 || n === 3) B.over[0] = { f: 3, t: 1100 };
    if (n === 2) B.over[2] = { f: 3, t: 1300 };
    sc.puff(art.heads[1][0] + 6, art.heads[1][1] - 18, 'gwi-zzz', -10, 2600, 5260);
  }
  function harpPoke(sc) {
    var B = sc.boss, art = sc.art; L.sight('fluffikins'); amb('roomCue', 'snore');
    sc.say(pick(['A little harp-shaped music box. The tag reads: "DO NOT PLAY. (He sleeps while it plays. He WAKES when it STOPS. Nobody has the stamina.)"', 'You reach for the tiny crank. Three heads inhale at once. You step back. Everyone relaxes. Phew.', 'It plays one gentle tune, once, and then it must be wound again. Do not touch the harp.']), art.boxC[0], art.boxC[1] - 20, 'parch');
    B.over[0] = { f: 3, t: 1500 }; B.over[1] = { f: 2, t: 1000 };
    sc.puff(art.boxC[0], art.boxC[1] - 20, 'gwi-sparkle', -8, 800, 5260);
  }
  function mimicPoke(sc) {
    var M = sc.mimic; L.sight('cellar-mimic');
    M.mode = 'snap'; M.t = 700; M.hopT = 0; sc.say(pick(MIMIC), M.img.x, M.img.y - 48, 'velda');
    sc.burst(M.img.x, M.img.y - 18, 'gwi-sparkle', 3, null, 24);
  }
  function crossBridge(sc) {
    var art = sc.art; L.sight('fluffikins');
    sc.say(pick(['You tiptoe over the little bridge. The snoring gets louder. And wetter.', 'Your footsteps echo. Three heads breathe in, three heads breathe out. Nobody wakes.', 'The bridge creaks. Fluffikins sighs. A coin rolls off the heap and tinkles. You hold your breath.']), art.boss.x - 74, art.boss.y + 12, 'parch');
    sc.boss.over[0] = { f: 1, t: 1500 };
  }
  function goUp(sc, rect) {
    if (sc.upT > 0) return; sc.upT = 900;
    sc.say(pick(['The stairs creak, one by one, all the way up. Warm air and the smell of stew drift down.', 'Up you go. Every step has its own opinion about it.', 'Back up the creaky stair. Behind you, three snores keep perfect time.']), rect.x + rect.w / 2, rect.y - 2, 'parch');
  }

  // v14: the sealed door ("Vault, level 2"). Without the Moon Stag's key it only teases; with it, the moon-shaped lock turns itself.
  var NOKEY = [
    'Sealed. The lock is shaped like a crescent moon. Nothing in the village has ever fitted it.',
    'A great iron door marked VAULT 2. Taped to it: "Key lost. Please do not shout at the door."',
    'The keyhole is shaped like a moon. You try a spoon. The door does not find that funny.',
    'Locked. Faint violet runes pulse once, politely: "Come back with something antlered. At night."',
    'You knock. Somewhere far below, a very small voice says: "Closed for stocktaking."'
  ];
  var WITHKEY = [
    'The crescent lock glows, hums, and turns itself. The great door swings inward without a squeak.',
    'Your key sings a single clear note. The vault door sighs open, and cold, glittering air rolls up the steps.'
  ];
  function vaultTap(sc, rect) {
    if (sc.vaultT > 0 || sc.upT > 0) return;
    var cx = rect.x + rect.w / 2, cy = rect.y - 2;
    if (!(GW.Key && GW.Key.has())) { sc.say(pick(NOKEY), cx, cy, 'parch'); return; }
    sc.vaultT = 1500; sc.say(pick(WITHKEY), cx, cy, 'parch');
    try { sc.burst(cx, rect.y + rect.h * 0.45, 'gwi-sparkle', 10, [0xbfe4ff, 0xffffff, 0xf2c44e], 46); } catch (e) { /* fx optional */ }
    try { L.sfx('egg'); } catch (e) { /* audio optional */ }
  }

  GW.Interior.addRoom({
    key: 'dungeon', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Dungeon', sub: 'Level 1 · something is snoring', subClosed: 'Level 1 · something is snoring',
    paint: paint, overlays: overlays,
    closed: function () { return false; },
    boss: bossPoke, harp: harpPoke, cross: crossBridge, up: goUp, vault: vaultTap,
    extraPeople: function (t, sc) {
      return [
        { id: 'fluffikins', name: 'Fluffikins', role: 'Three-headed guardian of the dungeon', here: true, activity: 'Asleep on his dog bed (one head is awake, nervously)' },
        { id: 'cellar-mimic', name: 'The Cellar Mimic', role: 'Treasure chest (allegedly)', here: true, activity: sc && sc.mimic ? (sc.mimic.mode === 'idle' ? 'Pretending to be a chest' : 'Showing off its tongue') : 'Pretending to be a chest' }
      ];
    },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-dungeon-', cr = L.crisp, i;
      sc.applyLight = function () {            // a windowless dungeon: always torch-lit, never day or night
        var k = 0.9 + 0.05 * Math.sin(sc.age / 170) + 0.03 * Math.sin(sc.age / 71 + 1.3);
        sc.pDay.setAlpha(0); sc.pDusk.setAlpha(0); sc.pNight.setAlpha(0); sc.roomShade.setAlpha(0.2); sc.shaft.setAlpha(0);
        sc.glow.setAlpha(k); sc.magic.setAlpha(0.8 + 0.2 * Math.sin(sc.age / 520));
        sc.title.setVisible(sc.titleMode !== 'none'); sc.titleNight.setVisible(false);
      };
      // -- boss
      var bt = cr(sc, T0 + 'body', art.bodySheet); if (!bt.has('f0')) { bt.add('f0', 0, 0, 0, BW, BH); bt.add('f1', 0, BW, 0, BW, BH); }
      var bodyImg = A(sc.add.image(art.boss.x, art.boss.y + 3, T0 + 'body', 'f0').setOrigin(0.5, 1).setDepth(250));
      var heads = art.heads.map(function (h, j) {
        var tx = cr(sc, T0 + 'head' + j, art.headSheets[j]); for (var f = 0; f < 4; f++) if (!tx.has('f' + f)) tx.add('f' + f, 0, f * HW, 0, HW, HH);
        return A(sc.add.image(h[0], h[1], T0 + 'head' + j, 'f0').setOrigin(HX / HW, HY / HH).setDepth(251 + (j === 1 ? 0.4 : j === 0 ? 0 : 0.2)));
      });
      var fx = cr(sc, T0 + 'fx', art.fxSheet); if (!fx.has('b0')) { fx.add('b0', 0, 0, 0, 14, 14); fx.add('b1', 0, 14, 0, 14, 14); fx.add('b2', 0, 28, 0, 14, 14); }
      var bubImg = A(sc.add.image(0, 0, T0 + 'fx', 'b0').setOrigin(0.5, 1).setDepth(252).setVisible(false));
      sc.boss = { body: bodyImg, heads: heads, clock: 0, over: [null, null, null], base: [0, 0, 0], nt: 1800, zt: 2500, bt: 3500, bub: { img: bubImg, st: 'none', t: 0 } };
      // -- the mimic
      var mt = cr(sc, T0 + 'mimic', art.mimicSheet); for (i = 0; i < 5; i++) if (!mt.has('m' + i)) mt.add('m' + i, 0, i * MW, 0, MW, MH);
      sc.mimic = { img: A(sc.add.image(art.mimicAt[0], art.mimicAt[1] + 1, T0 + 'mimic', 'm0').setOrigin(0.5, 1).setDepth(100 + (MIM[0] + MIM[1]) * 10)), mode: 'idle', t: 2600, hopT: 0, n: 0, x0: art.mimicAt[0], y0: art.mimicAt[1] + 1 };
      sc.dyn.push(function (ax, ay) {
        var m = sc.mimic, im = m.img;
        if (ax > im.x - 19 && ax < im.x + 19 && ay > im.y - 36 && ay < im.y + 1) return { kind: 'static', s: { x: im.x - 19, y: im.y - 40, w: 38, h: 4, kind: 'velda', stop: true, fn: function () { mimicPoke(sc); }, info: function () { return { name: 'The Cellar Mimic', role: 'Treasure chest (allegedly)', activity: 'Pretending to be a chest' }; } } };
        return null;
      });
      sc.dyn.push(function (ax, ay) {            // the channel water, unless something else is on top of it
        var st = sc.art.statics, j;
        for (j = 0; j < st.length; j++) { var s = st[j]; if (ax >= s.x && ay >= s.y && ax < s.x + s.w && ay < s.y + s.h) return null; }
        if (L.inPoly(art.water, ax, ay)) return { kind: 'static', s: { x: ax - 6, y: ay - 6, w: 12, h: 8, texts: ['Dark water. It smells of old coins and wet dog. Something bubbles. Probably the plumbing.', 'A murky channel. A rubber duck floats past, looking guilty.', 'The water is cold, slow and very, very green. Do not drink it. Do not ask what is in it.'] } };
        return null;
      });
      // -- (no hoard any more: nothing glitters but the harp)
      sc.glints = [];
      sc.vaultT = 0; sc.keyGlow = null;
      if (GW.Key && GW.Key.has() && art.lockAt) {                  // v14: carrying the Moon Stag's key: the moon-shaped lock on the vault door glows
        var kg = cvs(44, 44); halo(kg.g, 22, 22, 21, '#bfe4ff', 0.95); halo(kg.g, 22, 22, 9, '#ffffff', 0.7);
        cr(sc, T0 + 'keyglow', kg.c); sc.keyGlow = A(sc.add.image(art.lockAt[0], art.lockAt[1], T0 + 'keyglow').setOrigin(0.5, 0.5).setDepth(5300).setAlpha(0.7));
        try { sc.keyGlow.setBlendMode(Phaser.BlendModes.ADD); } catch (e) { /* plain blend */ }
      }
      sc.rip = 0; sc.ripT = 0; sc.upT = 0; sc.ambOn = true; amb('setRoomAmbience', 'dungeon');
      var ambOff = function () { if (sc.ambOn) { sc.ambOn = false; amb('setRoomAmbience', null); } };      // stop with the room (closing, going up to the barracks, or the scene shutting down)
      sc.ambOff = ambOff; try { sc.events.once('shutdown', ambOff); sc.events.once('destroy', ambOff); } catch (e) { /* tick covers it */ }
    },
    tick: function (sc, dt, t, time) {
      var B = sc.boss, art = sc.art, M = sc.mimic, i;
      if ((sc.closing || sc.upT > 0 || sc.vaultT > 0) && sc.ambOff) sc.ambOff();
      if (sc.keyGlow) sc.keyGlow.setAlpha(0.55 + 0.3 * Math.sin(time / 380));
      if (sc.vaultT > 0) { sc.vaultT -= dt; if (sc.vaultT <= 0) { sc.vaultT = 0; try { GW.Interior.go('dungeon-vault'); } catch (e) { /* stays here */ } return; } }
      if (sc.upT > 0) { sc.upT -= dt; if (sc.upT <= 0) { sc.upT = 0; try { GW.Interior.go('barracks'); } catch (e) { /* stays here */ } return; } }
      B.clock += dt;
      var ph = (B.clock % 2800) / 2800, inhale = ph < 0.45, bob = inhale ? -1 : 0;
      B.body.setFrame(inhale ? 'f1' : 'f0');
      // head poses: the nervous one glances about, the nightcap snores, the drooler drools
      B.nt -= dt; if (B.nt <= 0) { B.nt = 700 + Math.random() * 1700; var r = Math.random(); B.base[0] = r < 0.42 ? 0 : r < 0.8 ? 1 : r < 0.92 ? 2 : 3; }
      B.base[1] = inhale ? 0 : 1; B.base[2] = inhale ? 0 : (Math.floor(B.clock / 2800) % 3 === 1 ? 2 : 1);
      B.zt -= dt; if (B.zt <= 0) { B.zt = 2800 + Math.random() * 2200; var hh = art.heads[Math.random() < 0.6 ? 1 : 2]; sc.puff(hh[0] + 10, hh[1] - 20, 'gwi-zzz', -9, 2400, 5260); }
      B.bt -= dt; if (B.bt <= 0 && B.bub.st === 'none') { B.bt = 6500 + Math.random() * 5000; B.bub.st = 'grow'; B.bub.t = 0; }
      for (i = 0; i < 3; i++) {
        var o = B.over[i]; if (o) { o.t -= dt; if (o.t <= 0) B.over[i] = o = null; }
        var f = o ? o.f : B.base[i], h = art.heads[i];
        B.heads[i].setFrame('f' + f).setPosition(h[0] + (i === 0 && f === 3 ? Math.floor(time / 70) % 2 : 0), h[1] + (i === 1 ? bob : 0));   // the nervous head trembles when startled; the nightcap head rises with each breath
      }
      // snore bubble from the middle head's nose
      var bu = B.bub, hb = art.heads[1];
      if (bu.st === 'grow') { bu.t += dt; var sz = bu.t < 700 ? 0 : bu.t < 1500 ? 1 : 2; bu.img.setVisible(true).setFrame('b' + sz).setPosition(hb[0] - 2, hb[1] + 14 - sz).setDepth(252); if (bu.t > 2300) { bu.st = 'none'; bu.img.setVisible(false); sc.burst(hb[0] - 2, hb[1] + 8, 'gwi-sparkle', 3, null, 26); } }
      // the mimic
      M.t -= dt;
      if (M.mode === 'idle') {
        M.img.setFrame('m0').setPosition(M.x0, M.y0);
        if (M.t <= 0) { var rr = Math.random(); M.n++; L.sight('cellar-mimic'); M.mode = M.n === 1 ? 'blink' : rr < 0.4 ? 'blink' : rr < 0.75 ? 'hop' : 'tongue'; M.t = M.mode === 'blink' ? 420 : M.mode === 'hop' ? 1000 : 1300; M.hopT = 0; }
      } else {
        if (M.mode === 'blink') M.img.setFrame('m1').setPosition(M.x0, M.y0);
        else if (M.mode === 'hop') { M.hopT += dt; var hp = (M.hopT % 500) / 500, up = Math.sin(hp * Math.PI) * 6; M.img.setFrame(hp > 0.08 && hp < 0.92 ? 'm2' : 'm0').setPosition(M.x0 + (M.hopT < 500 ? -1 : 1) * hp * 2, M.y0 - up); }
        else if (M.mode === 'tongue') M.img.setFrame('m3').setPosition(M.x0, M.y0);
        else if (M.mode === 'snap') M.img.setFrame('m4').setPosition(M.x0, M.y0);
        if (M.t <= 0) { M.mode = 'idle'; M.t = 5000 + Math.random() * 7000; M.img.setFrame('m0').setPosition(M.x0, M.y0); }
      }
    }
  });
  // ================================================================== v14: DUNGEON LEVEL 2, THE VAULT
  // A small, cold, glittering treasury under the dungeon, reached through the sealed iron door on level 1 once the Moon Stag's key is carried
  // (GW.Key.has()). Windowless, torch-lit by day; at night a stripe of moonlight slips through a slit in the wall onto the moon seal in the floor,
  // the seal and the chest's crescent lock glow, and the room cools (two lighting states: torch / moon). The way back up is the stair door in the
  // left wall (GW.Interior.go('dungeon')). Treasures are silly: a chest in a chest, a Crown of Moderate Authority, a small hoard, chocolate coins.
  // Eggs (room 'dungeon-vault'): 'vault-moon-lock' (the chest's crescent lock) and 'vault-spare-key' (a tagged spare key on a nail).
  var GEOM_V = { nx: 10, ny: 8, wh: 100 }, DUV = 92;      // the stair door on the left wall (wall space u)
  var SEAL = [5.3, 4.3];                                    // the moon seal in the floor, and the chest on it
  var HATCH = [9.0, 4.35];                                  // v18: the brass-gear hatch down to level 3
  var VFLAG = ['#6a6a86', '#62627e', '#5a5a76', '#717190'];
  var ART_V = null;
  function sealPx(ix, iy) {                                  // 0 none, 1 ring, 2 crescent
    var dx = ix - SEAL[0], dy = iy - SEAL[1], d = Math.sqrt(dx * dx + dy * dy);
    if (d > 2.05 && d < 2.2) return 1;
    if (d > 1.78 && d < 1.84) return 1;
    if (d < 1.66 && Math.sqrt((dx - 0.55) * (dx - 0.55) + (dy + 0.35) * (dy + 0.35)) > 1.3) return 2;
    return 0;
  }
  function vaultFloor(ix, iy, x, y) {
    var sw = 1.4, sh = 1.05, row = Math.floor(iy / sh), off = (row & 1) ? sw * 0.5 : 0, col = Math.floor((ix + off) / sw), fu = (ix + off) / sw - col, fv = iy / sh - row;
    var c = mix(VFLAG[(row * 3 + col * 5) & 3], '#2a2a3c', (((row * 31 + col * 17) % 11) / 11) * 0.26), seam = fu < 0.045 || fv < 0.06;
    if (seam) c = '#30304a';
    else { if (fv > 0.9 || fu > 0.94) c = mix(c, '#30304a', 0.3); if (fu < 0.14 && fv < 0.4) c = mix(c, '#ffffff', 0.07); }
    if (((x * 13 + y * 7) % 31) === 0) c = mix(c, '#20202e', 0.35);
    if (Math.min(ix, iy) < 0.7 && ((x * 7 + y * 11) % 9) < 2) c = mix(c, '#4f6a46', 0.3);                      // moss along the walls
    var sp = sealPx(ix, iy);
    if (sp === 1) c = seam ? '#6f86a8' : mix('#a9c4e4', '#6f86a8', ((x * 5 + y * 3) % 7) / 14);
    else if (sp === 2) c = seam ? '#5a7298' : mix('#8fb0d8', '#5f80ac', ((x * 3 + y * 7) % 9) / 18);
    return c;
  }
  function vaultDecor(WR, WL) {
    var WH = L.G().WH, k;
    function pillar(Wd, u, w) {
      Wd.F(u, 5, w, WH - 14, Wd.D('#80809a')); Wd.F(u, 5, 1, WH - 14, Wd.D('#a4a4bc')); Wd.F(u + w - 1, 5, 1, WH - 14, Wd.D('#56566e'));
      Wd.F(u - 2, WH - 16, w + 4, 4, Wd.D('#9494ae')); Wd.F(u - 2, WH - 16, w + 4, 1, Wd.D('#b4b4c8')); Wd.F(u - 2, 4, w + 4, 5, Wd.D('#767690'));
    }
    [0, 107, 156].forEach(function (u) { pillar(WR, u, 4); });
    [0, 52, 122].forEach(function (u) { pillar(WL, u, 5); });
    // a thin slit high in the right wall, between the first two niches (the moon peeks through it at night)
    WR.F(53, 36, 7, 60, WR.D('#9a9ab4')); WR.F(54, 38, 5, 58, WR.D('#0a0a16')); WR.F(55, 96, 3, 2, WR.D('#9a9ab4'));
    stairArch(WL, DUV);
    void k;
  }
  function nicheArt(kind) {                                  // a lit stone niche 48 x 72 (wall space canvas), with one treasure in it
    var W = 48, H = 72, T = cvs(W, H), g = T.g, x, y, i;
    function otop(xx) { var dx = xx + 0.5 - 24; return Math.round(30 - Math.sqrt(Math.max(0, 576 - dx * dx))); }
    function itop(xx) { var dx = xx + 0.5 - 24; return Math.round(30 - Math.sqrt(Math.max(0, 400 - dx * dx))); }
    for (x = 0; x < W; x++) for (y = otop(x); y < H; y++) R(g, x, y, 1, 1, ((x * 3 + y * 5) % 11 === 0) ? '#7a7a92' : (y === otop(x) ? '#a8a8be' : '#8c8ca2'));
    for (i = 0; i <= 8; i++) { var an = Math.PI * i / 8; line(g, 24 - Math.cos(an) * 20, 30 - Math.sin(an) * 20, 24 - Math.cos(an) * 24, 30 - Math.sin(an) * 24, '#4a4a64'); }
    for (x = 4; x < 44; x++) for (y = itop(x); y < 60; y++) {          // the recess, lit warmly from below
      var warm = Math.max(0, 1 - Math.hypot(x - 24, (y - 54) * 1.4) / 26);
      R(g, x, y, 1, 1, mix(mix('#0c0c1a', '#2a2438', Math.max(0, (y - 10) / 50)), '#7a5a3a', warm * 0.55));
    }
    R(g, 3, 58, 42, 5, '#a2a2ba'); R(g, 3, 58, 42, 1, '#c8c8dc'); R(g, 3, 62, 42, 1, '#5a5a74'); R(g, 0, 63, W, 9, '#8c8ca2'); R(g, 0, 63, W, 1, '#b4b4c8'); R(g, 0, 71, W, 1, '#5a5a74'); R(g, 3, 63, 1, 8, '#6a6a84');
    if (kind === 'crown') {                  // the Crown of Moderate Authority on a red cushion
      ellO(g, 24, 56, 13, 3.4, '#9a2c38'); ell(g, 24, 55, 11, 2.2, '#c8404c'); R(g, 11, 56, 26, 1, '#7a1e2c'); R(g, 10, 58, 2, 3, GOLD); R(g, 36, 58, 2, 3, GOLD);
      R(g, 16, 44, 17, 9, OUT); R(g, 17, 45, 15, 7, '#e8b83c'); R(g, 17, 45, 15, 1, GOLDH); R(g, 17, 51, 15, 1, GOLDD);
      [[17, 39], [21, 36], [24, 34], [27, 36], [31, 39]].forEach(function (pt) { R(g, pt[0] - 1, pt[1] - 1, 4, 7, OUT); R(g, pt[0], pt[1], 2, 6, '#e8b83c'); R(g, pt[0], pt[1], 2, 1, GOLDH); });
      R(g, 22, 40, 5, 5, OUT); R(g, 23, 41, 3, 3, '#e8483c'); R(g, 23, 41, 1, 1, '#ffb0a0'); R(g, 18, 47, 2, 2, '#5fd0a0'); R(g, 29, 47, 2, 2, '#5fb0f0');
    } else if (kind === 'hoard') {           // HOARD (SMALL): three coins and a very good button
      [[15, 56], [22, 57], [29, 56]].forEach(function (c, j) { ellO(g, c[0], c[1], 5.5, 2.4, '#d8a030'); ell(g, c[0], c[1] - 0.6, 4.2, 1.5, GOLDH); R(g, c[0] - 2, c[1] - 1, 4, 1, GOLDD); if (j === 1) R(g, c[0] + 1, c[1] - 2, 2, 1, '#ffffff'); });
      ellO(g, 38, 56, 4.4, 2.2, '#4a78c8'); ell(g, 38, 55.4, 3.2, 1.3, '#7aa0e8'); R(g, 37, 55, 1, 1, '#2b2140'); R(g, 39, 55, 1, 1, '#2b2140'); R(g, 36, 54, 1, 1, '#cfe4ff');
      R(g, 22, 46, 5, 1, '#3a3a52'); R(g, 23, 47, 3, 1, '#3a3a52');                 // a thread-thin cobweb
    } else if (kind === 'key') {             // a spare key on a nail, with a paper tag
      R(g, 23, 14, 3, 3, IRON[2]); R(g, 24, 14, 1, 1, '#9098b0'); line(g, 24, 17, 24, 25, '#6e5346');
      ellO(g, 24, 29, 5, 5, '#e8b83c'); ell(g, 24, 29, 3, 3, '#1a1426'); R(g, 20, 26, 2, 1, GOLDH); R(g, 24, 33, 1, 1, GOLDD);
      R(g, 23, 34, 3, 17, OUT); R(g, 24, 34, 1, 17, '#e8b83c'); R(g, 25, 34, 1, 17, GOLDD); R(g, 26, 44, 4, 3, OUT); R(g, 26, 45, 3, 1, '#e8b83c'); R(g, 26, 49, 3, 3, OUT); R(g, 26, 50, 2, 1, '#e8b83c');
      var tg = plank(21, 10, ['SPARE'], '#4a2c1c', '#e8d8b0', '#8a5a3a'); g.drawImage(tg, 5, 40);
    }
    return T.c;
  }
  function mapArt() {                        // a treasure map pinned to the left wall (wall space canvas 40 x 30)
    var T = cvs(40, 30), g = T.g, i;
    R(g, 0, 0, 40, 30, OUT); R(g, 1, 1, 38, 28, '#d8bf86'); R(g, 1, 1, 38, 1, '#ead2a0'); R(g, 1, 28, 38, 1, '#b89a5c');
    for (i = 0; i < 12; i++) R(g, 3 + (i * 7) % 33, 3 + (i * 5) % 22, 1, 1, '#c8aa6a');
    for (i = 0; i < 9; i++) R(g, 5 + i * 2, 20 - Math.round(Math.sin(i * 0.7) * 4), 1, 1, '#7a5a3a');          // a dotted trail
    R(g, 28, 11, 2, 2, '#a8283a'); R(g, 32, 11, 2, 2, '#a8283a'); R(g, 30, 13, 2, 2, '#a8283a'); R(g, 28, 15, 2, 2, '#a8283a'); R(g, 32, 15, 2, 2, '#a8283a');     // the X
    text(g, 'YOU ARE', 4, 5, '#4a2c1c'); text(g, 'HERE', 4, 11, '#4a2c1c');
    line(g, 21, 14, 25, 14, '#4a2c1c'); R(g, 24, 13, 2, 3, '#4a2c1c');
    R(g, 19, 0, 3, 3, '#a8283a'); R(g, 20, 0, 1, 1, '#ffb0a0');                                                   // a pin
    return T.c;
  }
  function staffArt() {                      // the Staff of Mild Inconvenience, leaning on the left wall (wall space canvas 18 x 64)
    var T = cvs(18, 64), g = T.g, i;
    for (i = 0; i < 58; i++) { var x = 11 - Math.round(i * 0.06); R(g, x - 1, 63 - i, 4, 1, OUT); R(g, x, 63 - i, 2, 1, i & 4 ? WOODH : WOOD); }
    ellO(g, 8, 8, 6, 6, '#2a2a44'); ell(g, 8, 8, 4.5, 4.5, '#5a78d8'); ell(g, 7, 6.5, 2, 2, '#bcd0ff'); R(g, 6, 5, 1, 1, '#ffffff');
    R(g, 4, 13, 9, 2, GOLDD); R(g, 4, 13, 9, 1, GOLD);
    var tg = plank(15, 9, ['OOPS'], '#a8283a', '#e8d8b0', '#8a5a3a'); g.drawImage(tg, 2, 26);
    return T.c;
  }
  function chestProp(g, mg, gg, art) {
    var cx = SEAL[0], cy = SEAL[1], x0 = cx - 1.05, x1 = cx + 1.05, y0 = cy - 0.78, y1 = cy + 0.78, zb = 11, zm = 16, zt = 19, k;
    shadowOn(g, cx + 0.06, cy + 0.06, 44, 15, 0.44);
    var sil = [P(x0, y1, 0), P(x1, y1, 0), P(x1, y0, 0), P(x1, y0, zm), P(x1 - 0.1, y0 + 0.1, zt), P(x0 + 0.1, y0 + 0.1, zt), P(x0, y1 - 0.0, zm)];
    outlinePoly(g, sil, OUT);
    box(g, x0, y0, x1, y1, 0, zb, '#8a5a3a', '#6a4430', '#54362a');                          // the body
    box(g, x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, zb, zm, '#b07a4c', '#8a5a3a', '#6e4630');   // the lid, lower step
    box(g, x0 + 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1, zm, zt, '#c8905a', '#a06c44', '#84583a');       // the lid, domed top
    for (k = 0; k < 9; k++) {                                                                   // plank lines on the left face
      var fx = x0 + (x1 - x0) * (k + 0.5) / 9; line(g, P(fx, y1, 1)[0], P(fx, y1, 1)[1], P(fx, y1, zb - 1)[0], P(fx, y1, zb - 1)[1], '#58382a');
    }
    [x0 + 0.16, cx, x1 - 0.16].forEach(function (bx) {                                         // gold bands, left face
      poly(g, [P(bx - 0.08, y1 + 0.01, 0), P(bx + 0.08, y1 + 0.01, 0), P(bx + 0.08, y1 + 0.01, zm), P(bx - 0.08, y1 + 0.01, zm)], '#e8b83c');
      var tp = P(bx, y1 + 0.01, zm); R(g, tp[0] - 1, tp[1], 2, 1, GOLDH);
    });
    [y0 + 0.16, cy, y1 - 0.16].forEach(function (by) {                                         // gold bands, right face
      poly(g, [P(x1 + 0.01, by - 0.08, 0), P(x1 + 0.01, by + 0.08, 0), P(x1 + 0.01, by + 0.08, zm), P(x1 + 0.01, by - 0.08, zm)], '#c8962c');
    });
    [[P(x0, y1 + 0.01, zb), P(x1, y1 + 0.01, zb), '#e8b83c'], [P(x1 + 0.01, y1, zb), P(x1 + 0.01, y0, zb), '#c8962c'], [P(x0, y1, zm), P(x1, y1, zm), GOLDH], [P(x1, y1, zm), P(x1, y0, zm), GOLD], [P(x0 + 0.1, y1 - 0.1, zt), P(x1 - 0.1, y1 - 0.1, zt), GOLDH], [P(x1 - 0.1, y1 - 0.1, zt), P(x1 - 0.1, y0 + 0.1, zt), GOLD]].forEach(function (l) { line(g, l[0][0], l[0][1], l[1][0], l[1][1], l[2]); line(g, l[0][0], l[0][1] + 1, l[1][0], l[1][1] + 1, mix(l[2], '#3a2a3a', 0.45)); });
    [[x0, y1], [x1, y1], [x1, y0]].forEach(function (c) { var cp = P(c[0], c[1], zm - 1); R(g, cp[0] - 1, cp[1] - 2, 3, 4, OUT); R(g, cp[0] - 1, cp[1] - 2, 2, 3, '#e8b83c'); R(g, cp[0] - 1, cp[1] - 2, 1, 1, '#fff6cf'); });   // gold corner caps
    for (k = 0; k < 5; k++) { var cp2 = P(x0 + 0.1 + k * 0.5, y1, zm - 2); R(g, cp2[0], cp2[1], 1, 1, '#fff6cf'); }       // rivets
    [[0.5, '#e8483c'], [1.5, '#5fd0a0']].forEach(function (gm) { var gp = P(x0 + 0.1 + gm[0] * 0.8, y1, 5); R(g, gp[0] - 1, gp[1] - 1, 3, 3, OUT); R(g, gp[0], gp[1], 1, 1, gm[1]); });        // a pair of gems on the left face
    var lp = P(cx, y1 + 0.02, 7);                                                              // the crescent lock plate
    R(g, lp[0] - 6, lp[1] - 7, 13, 14, OUT); R(g, lp[0] - 5, lp[1] - 6, 11, 12, '#d8a030'); R(g, lp[0] - 5, lp[1] - 6, 11, 1, GOLDH); R(g, lp[0] - 5, lp[1] + 5, 11, 1, GOLDD);
    R(g, lp[0] - 4, lp[1] - 5, 9, 10, '#2a2438');
    [[-1, -3, 3], [-2, -2, 2], [-3, -1, 2], [-3, 0, 2], [-3, 1, 2], [-2, 2, 2], [-1, 3, 3]].forEach(function (r) { R(g, lp[0] + r[0], lp[1] + r[1], r[2], 1, '#cfe4ff'); });
    R(g, lp[0] + 1, lp[1] - 2, 3, 5, '#2a2438'); R(g, lp[0] + 2, lp[1] - 3, 2, 1, '#2a2438');
    art.lockR = { x: lp[0] - 7, y: lp[1] - 8, w: 15, h: 16 };
    halo(mg, lp[0], lp[1], 13, '#bfe4ff', 0.55); halo(mg, lp[0], lp[1], 6, '#ffffff', 0.5);
    art.eggs['vault-moon-lock'] = { sx: lp[0] + 7, sy: lp[1] - 9 };
    art.chestR = rectOf([P(x0, y1, 0), P(x1, y1, 0), P(x1, y0, zt), P(x0, y0, zt)]);
    art.glintPts = [[P(cx - 0.35, cy, zt)[0], P(cx - 0.35, cy, zt)[1] - 1], [P(cx + 0.35, cy, zt)[0], P(cx + 0.35, cy, zt)[1] - 1]];
    glow(gg, lp[0], lp[1] - 8, 30, '#ffcf70', 0.18);
  }
  function chocoMound(g, gg, mg, art, ix, iy) {                // a heap of foil-wrapped chocolate "coins" with a sign
    var p = P(ix, iy, 0), r4 = rng(77), j, i, FOIL = ['#f2c44e', '#d8d8e8', '#e8483c', '#5fa0e0', '#f0a030'];
    shadowOn(g, ix + 0.04, iy + 0.04, 24, 8, 0.36);
    for (j = 0; j < 9; j++) {
      var rx = 22 - j * 2.3, yy = p[1] - j * 1.9;
      ell(g, p[0], yy, rx + 1, 4 + (j < 2 ? 1 : 0), OUT); ell(g, p[0], yy, rx, 3.4, mix('#c88a1c', '#f6d870', j / 9));
    }
    for (i = 0; i < 70; i++) {
      var an = r4() * Math.PI * 2, rr = Math.sqrt(r4()) * 17, cx2 = p[0] + Math.cos(an) * rr, cy2 = p[1] - 4 - (1 - rr / 17) * 12 + Math.sin(an) * rr * 0.3;
      R(g, cx2, cy2, 3, 2, OUT); R(g, cx2, cy2, 2, 1, FOIL[(r4() * FOIL.length) | 0]); R(g, cx2, cy2, 1, 1, '#ffffff');
    }
    var sg = plank(37, 17, ['TAKE', 'ONE 1'], '#4a2c1c', '#e8d8b0'); var sx = p[0] + 17, sy = p[1] - 14;
    R(g, sx + 15, sy + 14, 3, 14, WOODD); R(g, sx + 16, sy + 14, 1, 14, WOOD); g.drawImage(sg, sx, sy - 6);
    art.moundR = { x: p[0] - 24, y: p[1] - 32, w: 48, h: 36 }; art.moundSignR = { x: sx, y: sy - 6, w: 37, h: 17 };
    glow(gg, p[0], p[1] - 14, 28, '#ffcf70', 0.2);
    art.glintPts = (art.glintPts || []).concat([[p[0] - 8, p[1] - 15], [p[0] + 6, p[1] - 19], [p[0] + 12, p[1] - 11], [p[0] - 14, p[1] - 8]]);
  }
  function suggestionBox(g, art, ix, iy) {                    // a tall wooden box with a slot and a name plate
    var p = P(ix, iy, 0);
    shadowOn(g, ix + 0.03, iy + 0.03, 12, 4, 0.34);
    box(g, ix - 0.35, iy - 0.3, ix + 0.35, iy + 0.3, 0, 22, '#a9744a', '#8a5a3a', '#6e4630');
    var s0 = P(ix - 0.12, iy + 0.3, 22), s1 = P(ix + 0.12, iy + 0.3, 22); line(g, s0[0], s0[1], s1[0], s1[1], OUT); line(g, s0[0], s0[1] + 1, s1[0], s1[1] + 1, '#2a1c20');
    var pl = plank(21, 10, ['IDEAS'], '#4a2c1c', '#e8d8b0'), pp = P(ix, iy + 0.3, 10); g.drawImage(pl, pp[0] - 8, pp[1] - 8);
    art.sboxR = { x: p[0] - 13, y: p[1] - 30, w: 26, h: 32 };
  }
  function paintVault() {
    L.setGeom(GEOM_V);
    if (ART_V && !ART_V._freed) return ART_V;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, i, k;
    var K = L.roomKit({ seed: 9911, noWindow: true, door: { u0: DUV }, floorFn: vaultFloor, wallPaint: wallPaint, decor: vaultDecor });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art;
    var add = function (s) { art.statics.push(s); return s; };
    stoneCaps(g, NX, NY, WH, 0.28);
    art.glintPts = [];
    // ---- right wall: three niches (crown / small hoard / spare key), their signs, and the moon slit
    var NIX = [0.4, 3.7, 6.9], KINDS = ['crown', 'hoard', 'key'], nr = [], np = [];
    KINDS.forEach(function (kind, j) { np.push(P(NIX[j], 0.02, 2)); nr.push(wallBlit(g, 'R', NIX[j], 0.02, 2, nicheArt(kind))); });
    wallBlit(g, 'R', NIX[0] + 0.5, 0.03, 77, plank(28, 11, ['CROWN'], '#e8d8b0', '#4a4a64', '#2a2a3e'));
    wallBlit(g, 'R', NIX[1] + 0.5, 0.03, 73, plank(28, 17, ['HOARD', 'SMALL'], '#e8d8b0', '#4a4a64', '#2a2a3e'));
    wallBlit(g, 'R', NIX[2] + 0.2, 0.03, 77, plank(40, 11, ['SPARE KEY'], '#e8d8b0', '#4a4a64', '#2a2a3e'));
    glow(gg, np[0][0] + 24, np[0][1] - 24, 26, '#ffb860', 0.3); glow(gg, np[1][0] + 24, np[1][1] - 20, 22, '#ffb860', 0.26); glow(gg, np[2][0] + 24, np[2][1] - 22, 26, '#ffb860', 0.3);
    var slit = cvs(5, 56); R(slit.g, 0, 0, 5, 56, '#cfe4ff'); wallBlit(mg, 'R', 54 / 16, 0.03, 38, slit.c);
    art.slitP = P(3.45, 0.05, 94);
    // ---- left wall: the stair plaque, the treasure map, the staff, torches
    var sa = rectOf([P(0, 5.6, 0), P(0, 7.4, 0), P(0, 5.6, 54), P(0, 7.4, 54)]);
    var pq = wallBlit(g, 'L', 5.5, 0.03, 60, plank(40, 17, ['WATCH', 'YOUR LOOT'], '#3a2418', '#d8c8a0'));
    var mp = wallBlit(g, 'L', 0.45, 0.03, 40, mapArt());
    var sf = wallBlit(g, 'L', 4.35, 0.03, 0, staffArt());
    var TORCH = [P(0.05, 3.0, 58), P(6.75, 0.05, 58)];
    var TXT = ['A wall torch. Warm, smoky, and slightly smug about being the only light down here that works.', 'The torch crackles. Something small scurries off with a coin, and a button.'];
    TORCH.forEach(function (p) { torchArt(g, gg, art, p[0], p[1], 50); add({ x: p[0] - 5, y: p[1] - 10, w: 10, h: 28, texts: TXT }); });
    // ---- floor: the chest on the moon seal, chocolate coins, the suggestion box, braziers
    chestProp(g, mg, gg, art);
    chocoMound(g, gg, mg, art, 7.9, 2.5);
    suggestionBox(g, art, 1.7, 3.3);
    brazier(g, gg, art, 8.5, 6.4); brazier(g, gg, art, 3.0, 6.9);
    var coinR = rng(19); for (i = 0; i < 6; i++) { var cpp = P(1.0 + i * 0.52, 6.45 - i * 0.28 + coinR() * 0.1, 0); R(g, cpp[0], cpp[1], 3, 2, OUT); R(g, cpp[0], cpp[1], 2, 1, '#f2c44e'); R(g, cpp[0], cpp[1], 1, 1, '#fff0a0'); }    // a trail of coins from the stair
    // the moon seal glows on the magic layer (pixel by pixel, same shape as the floor inlay)
    var G2 = L.G();
    for (var yy = 0; yy < G2.RH; yy++) for (var xx = 0; xx < G2.RW; xx++) {
      var u = (xx + 0.5 - G2.OX) / 16, v = (yy + 0.5 - G2.OY) / 8, ix = (u + v) / 2, iy = (v - u) / 2;
      if (ix < 0 || iy < 0 || ix > NX || iy > NY) continue;
      var sp = sealPx(ix, iy); if (!sp) continue;
      mg.fillStyle = sp === 1 ? 'rgba(170,205,255,0.5)' : 'rgba(150,190,255,0.38)'; mg.fillRect(xx, yy, 1, 1);
    }
    // ---- the spare key's egg and the sparkles
    art.eggs['vault-spare-key'] = { sx: np[2][0] + 24, sy: np[2][1] - 52 };
    glow(mg, np[2][0] + 24, np[2][1] - 38, 14, '#ffe49a', 0.32);
    art.glintPts.push([np[0][0] + 24, np[0][1] - 32], [np[1][0] + 17, np[1][1] - 12], [np[1][0] + 24, np[1][1] - 12]);
    // ---- v43: a loose flagstone (front of the room): a warm draught, a smell of toast, and the way down to Underneath (js/under-ui.js)
    var FS = [6.0, 7.25], fsq = function (dx, dy, z) { return P(FS[0] + dx, FS[1] + dy, z); };
    poly(g, [fsq(-0.48, -0.42, 0), fsq(0.46, -0.46, 0), fsq(0.5, 0.44, 0), fsq(-0.44, 0.48, 0)], '#26232e');
    poly(g, [fsq(-0.44, -0.36, 2), fsq(0.44, -0.42, 1), fsq(0.46, 0.4, 1), fsq(-0.4, 0.44, 2)], '#6e6a80');
    poly(g, [fsq(-0.36, -0.28, 2), fsq(0.36, -0.34, 2), fsq(0.38, 0.3, 2), fsq(-0.32, 0.36, 2)], '#7c788e');
    var fc = fsq(0.0, 0.0, 2); line(g, fc[0] - 9, fc[1] - 1, fc[0] + 6, fc[1] + 2, '#3a364a'); line(g, fc[0] + 1, fc[1] - 4, fc[0] - 2, fc[1] + 3, '#3a364a');
    var fe = fsq(0.5, 0.44, 0); R(g, fe[0] - 6, fe[1] - 2, 5, 1, '#e8a050'); glow(gg, fe[0] - 4, fe[1] - 2, 10, '#ffb860', 0.22);
    art.flagR = rectOf([fsq(-0.5, -0.5, 0), fsq(0.5, -0.5, 0), fsq(0.5, 0.5, 0), fsq(-0.5, 0.5, 0)]);
    art.flagN = 0;
    // ---- statics (eggs first so they win clicks)
    var keyR = { x: nr[2].x + 12, y: nr[2].y + 18, w: 24, h: 44 };
    art.statics.unshift({ x: keyR.x, y: keyR.y, w: keyR.w, h: keyR.h, egg: 'vault-spare-key', kind: 'parch', text: 'A spare key hangs on a nail, tagged SPARE. Under it, a note: "The real key lives with the stag. This one opens nothing. Sorry."' });
    art.statics.unshift({ x: art.lockR.x, y: art.lockR.y, w: art.lockR.w, h: art.lockR.h, egg: 'vault-moon-lock', kind: 'parch', text: 'The chest has a crescent-moon lock, with a small stag-shaped dent beside it. It was plainly waiting for something antlered.' });
    add({ x: art.chestR.x, y: art.chestR.y, w: art.chestR.w, h: art.chestR.h, texts: ['A gold-trim chest the size of a bathtub. It does not blink, hop, or stick its tongue out. After the mimic upstairs, you check anyway.', 'Inside the chest: a smaller chest. Inside that: a note. The note says "ha." Inside the note: nothing, sincerely.', 'The lid lifts a thumb-width. A cheerful voice from inside: "Closed for stocktaking!" It shuts again.', 'Gold trim, iron bands, one very smug lock. It looks expensive and has opinions about it.'] });
    add({ x: nr[0].x + 6, y: nr[0].y + 14, w: 36, h: 54, texts: ['The Crown of Moderate Authority. It makes you feel mildly in charge of small things.', 'A crown on a red cushion. The card says: "Wearer may delegate one (1) chore."'] });
    add({ x: nr[1].x + 6, y: nr[1].y + 14, w: 36, h: 54, texts: ['HOARD (SMALL): three coins and a button. The button is the most valuable item. It is a very good button.', 'A hoard, technically. The dragon who owned it retired and took up gardening.'] });
    add({ x: art.moundSignR.x, y: art.moundSignR.y, w: art.moundSignR.w, h: art.moundSignR.h, text: 'A sign: "TAKE ONE (1)." Underneath, in smaller writing: "We are counting."' });
    add({ x: art.moundR.x, y: art.moundR.y, w: art.moundR.w, h: art.moundR.h, texts: ['A heap of foil-wrapped chocolate coins. You take one. The sign takes it back. (It is a polite sign.)', 'Chocolate coins, all of them gold-coloured and none of them legal tender. The vault rats are very rich, and very sticky.'] });
    add({ x: art.sboxR.x, y: art.sboxR.y, w: art.sboxR.w, h: art.sboxR.h, texts: ['SUGGESTIONS: "More treasure." "Less treasure." "Why is it all in a basement?" "Please fix the lock." (Unsigned: M.)', 'A suggestion box. The slot is full. The box is, bafflingly, also full.'] });
    add({ x: mp.x, y: mp.y, w: mp.w, h: mp.h, texts: ['A treasure map. A big red X and an arrow saying YOU ARE HERE. The arrow points at the X. The X is this room. Well done.', 'The map is very thorough and entirely about this one room. Someone has drawn a tiny stag on it, with a question mark.'] });
    add({ x: sf.x, y: sf.y + 4, w: 14, h: 62, texts: ['The Staff of Mild Inconvenience. Wave it and someone, somewhere, mislays their keys. Briefly.', 'A staff with a glowing blue orb and a tag that says OOPS. Several things have been written under the tag, and crossed out.'] });
    add({ x: pq.x, y: pq.y, w: pq.w, h: pq.h, text: 'A plaque: "WATCH YOUR LOOT." Someone has crossed out "HEAD" and written "LOOT". Both are good advice.' });
    add({ x: sa.x, y: sa.y, w: sa.w, h: sa.h, id: 'stair', stop: true, fn: function (sc) { sc.def.up(sc, sa); } });
    art.statics.unshift({ x: art.flagR.x - 4, y: art.flagR.y - 8, w: art.flagR.w + 8, h: art.flagR.h + 10, id: 'flagstone', stop: true, fn: function (sc) {
      var r = art.flagR, x = r.x + r.w / 2, y = r.y - 4, U = GW.Under, found = !!(U && U.found && U.found('vault'));
      art.flagN++;
      if (!found && art.flagN === 1) { sc.say('One flagstone near the front rocks under your foot, tock, tock. A warm draught comes up round its edge, smelling of earth, lamp oil and, unmistakably, toast.', x, y, 'parch'); return; }
      sc.say(found ? 'You lift the loose flagstone and go down the cold steps into the warm.' : 'You get your fingers under the edge and lift. The flagstone comes up like a lid. Underneath: stone steps going down, and down, into a warm brown dark, and lamplight, and a very faint smell of toast.', x, y, 'parch');
      sc.findEgg('loose-flagstone');
      if (U && U.down) U.down('vault', 1300);
    } });
    var slr = rectOf([P(3.3, 0.05, 40), P(3.7, 0.05, 40), P(3.3, 0.05, 96), P(3.7, 0.05, 96)]);
    add({ x: slr.x, y: slr.y, w: slr.w, h: slr.h, texts: ['A thin slit high in the wall. At night a stripe of moonlight slips through and lands exactly on the chest, as if rehearsed.', 'The slit lets in a draught and, after dark, a thin white line of moon.'] });
    var seal = rectOf([P(SEAL[0] - 2.2, SEAL[1], 0), P(SEAL[0] + 2.2, SEAL[1], 0), P(SEAL[0], SEAL[1] - 2.2, 0), P(SEAL[0], SEAL[1] + 2.2, 0)]);
    add({ x: seal.x, y: seal.y, w: seal.w, h: seal.h, texts: ['A silver moon inlaid in the floor. It glows brightest at night, and looks pleased to see you.', 'The inlaid crescent is warm, which no floor tile should be. It hums very slightly, in key.'] });
    // ---- v18: the brass-gear hatch in the floor: the way down to LEVEL 3, the Clockwork Vault
    var HX = HATCH[0], HY = HATCH[1], HW = 0.72;
    shadowOn(g, HX + 0.05, HY + 0.05, 30, 11, 0.4);
    box(g, HX - HW, HY - HW, HX + HW, HY + HW, 0, 3, '#6e6a80', '#4a465c', '#3a364a');
    box(g, HX - HW + 0.1, HY - HW + 0.1, HX + HW - 0.1, HY + HW - 0.1, 3, 4, '#85809a', '#5a566c', '#484458');
    flatGear(g, HX, HY, 0.5, 10, 0.2, 4, { top: '#e0a83c', side: '#8a5a1c', hole: '#3a2a22' });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var rp = P(HX + c[0] * (HW - 0.17), HY + c[1] * (HW - 0.17), 4); R(g, rp[0], rp[1], 1, 1, '#c8c4d8'); });
    var hrp = P(HX, HY + HW - 0.05, 4); R(g, hrp[0] - 4, hrp[1] - 1, 9, 2, OUT); R(g, hrp[0] - 3, hrp[1] - 1, 7, 1, '#d8a030');
    var hsg = plank(31, 11, ['DOWN?'], '#e8d8b0', '#4a2c1c', '#2a1810'), hsp = P(HX - 0.2, HY + HW + 0.45, 0); g.drawImage(hsg, hsp[0] - 14, hsp[1] - 4);
    art.hatchR = rectOf([P(HX - HW, HY + HW, 0), P(HX + HW, HY - HW, 0), P(HX - HW, HY - HW, 5), P(HX + HW, HY + HW, 5)]);
    glow(gg, P(HX, HY, 3)[0], P(HX, HY, 3)[1], 18, '#ffb860', 0.16);
    art.statics.push({ x: art.hatchR.x, y: art.hatchR.y, w: art.hatchR.w, h: art.hatchR.h, id: 'clock-hatch', stop: true, fn: function (sc) { sc.def.down(sc, art.hatchR); } });
    finishRoom(K);
    ART_V = art;
    void k; void i;
    return art;
  }
  function vaultOverlays() {
    var G = L.G(), out = {}, OX = G.OX, OY = G.OY;
    ['day', 'dusk', 'night', 'door'].forEach(function (k) { out[k] = mk(G.RW, G.RH).c; });
    var sh = mk(G.RW, G.RH), g = sh.g;
    var TL = P(3.36, 0.06, 94), TR = P(3.62, 0.06, 94), E = P(SEAL[0], SEAL[1] - 0.1, 19);       // the moonbeam: from the slit down to the chest lid
    var BL = [E[0] - 18, E[1] + 6], BR = [E[0] + 18, E[1] - 2];
    var gr = g.createLinearGradient(0, TL[1], 0, E[1]); gr.addColorStop(0, 'rgba(200,225,255,0.58)'); gr.addColorStop(0.7, 'rgba(190,220,255,0.3)'); gr.addColorStop(1, 'rgba(190,220,255,0.18)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(TL[0], TL[1]); g.lineTo(TR[0], TR[1]); g.lineTo(BR[0], BR[1]); g.lineTo(BL[0], BL[1]); g.closePath(); g.fill();
    var gr2 = g.createLinearGradient(0, TL[1], 0, E[1]); gr2.addColorStop(0, 'rgba(255,255,255,0.25)'); gr2.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr2; g.beginPath(); g.moveTo(TL[0] + 1, TL[1]); g.lineTo(TR[0] - 2, TR[1]); g.lineTo(E[0] + 6, E[1]); g.lineTo(E[0] - 8, E[1] + 3); g.closePath(); g.fill();
    g.save(); g.translate(P(SEAL[0], SEAL[1], 0)[0], P(SEAL[0], SEAL[1], 0)[1]); g.scale(1, 0.5); halo(g, 0, 0, 56, '#cfe4ff', 0.5); halo(g, 0, 0, 30, '#ffffff', 0.3); g.restore();
    out.shaft = sh.c; void OX; void OY;
    return out;
  }
  var VUP = ['Back up the cold steps, away from all that glitter.', 'Up you go. Behind you, something small drags a coin across the floor.', 'The steps climb toward warm torchlight and a distant snore.'];
  function vaultUp(sc, rect) {
    if (sc.upT > 0) return; sc.upT = 800;
    sc.say(pick(VUP), rect.x + rect.w / 2, rect.y - 2, 'parch');
  }
  var VDOWN = ['The iron hatch swings up on its own. Warm brass light, a steady tick-tock and a smell of clean machine oil climb out of it. Down you go.', 'The gear on the hatch turns a quarter, politely. Below: ticking, whirring, and a very large clock.', 'Click, clack, hatch. A brass stair spirals down into the sound of a thousand tiny appointments.'];
  function vaultDown(sc, rect) {
    if (sc.downT > 0 || sc.upT > 0) return; sc.downT = 1300;
    sc.say(pick(VDOWN), rect.x + rect.w / 2, rect.y - 2, 'parch');
  }
  GW.Interior.addRoom({
    key: 'dungeon-vault', geom: GEOM_V, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Vault', sub: 'Dungeon level 2 · very shiny, mostly', subClosed: 'Dungeon level 2 · very shiny, mostly',
    paint: paintVault, overlays: vaultOverlays,
    closed: function () { return false; },
    up: vaultUp, down: vaultDown,
    build: function (sc, art) {
      var A = sc.A, i, ADDM = null; try { ADDM = Phaser.BlendModes.ADD; } catch (e) { ADDM = 1; }
      sc.applyLight = function (t) {          // two lighting states: warm torchlight by day, cool moonlight (a beam, a glowing seal and lock) at night
        var Lt = L.nightOf(t), moon = Lt.night, k = 0.9 + 0.05 * Math.sin(sc.age / 170) + 0.03 * Math.sin(sc.age / 71 + 1.3);
        sc.pDay.setAlpha(0); sc.pDusk.setAlpha(0); sc.pNight.setAlpha(0);
        sc.roomShade.setAlpha(0.14 + 0.28 * moon); sc.shaft.setAlpha(0.95 * moon);
        sc.glow.setAlpha(k * (1 - 0.32 * moon)); sc.magic.setAlpha(0.4 + 0.6 * moon + 0.08 * Math.sin(sc.age / 520));
        sc.title.setVisible(sc.titleMode !== 'none'); sc.titleNight.setVisible(false);
        sc.moonK = moon;
      };
      sc.moonK = 0;
      sc.glints = (art.glintPts || []).map(function (p, j) { return { j: j, im: A(sc.add.image(p[0], p[1], 'gwi-sparkle', 'f0').setOrigin(0.5, 0.5).setDepth(5390).setAlpha(0)) }; });
      sc.motes = []; var sp = art.slitP, ep = P(SEAL[0], SEAL[1] - 0.1, 19);       // dust in the moonbeam
      for (i = 0; i < 9; i++) sc.motes.push({ u: Math.random(), sp: 0.00006 + Math.random() * 0.00005, ph: Math.random() * 6.28, im: A(sc.add.image(sp[0], sp[1], 'gwi-sparkle', 'f1').setOrigin(0.5, 0.5).setDepth(5395).setAlpha(0).setScale(0.8)) });
      sc.slitP = sp; sc.endP = ep; void ADDM;
      sc.upT = 0; sc.downT = 0; sc.ambOn = true; amb('setRoomAmbience', 'dungeon');
      var ambOff = function () { if (sc.ambOn) { sc.ambOn = false; amb('setRoomAmbience', null); } };
      sc.ambOff = ambOff; try { sc.events.once('shutdown', ambOff); sc.events.once('destroy', ambOff); } catch (e) { /* tick covers it */ }
    },
    tick: function (sc, dt, t, time) {
      if ((sc.closing || sc.upT > 0 || sc.downT > 0) && sc.ambOff) sc.ambOff();
      if (sc.downT > 0) { sc.downT -= dt; if (sc.downT <= 0) { sc.downT = 0; try { GW.Interior.go('dungeon-clock'); } catch (e) { /* stays here */ } return; } }
      if (sc.upT > 0) { sc.upT -= dt; if (sc.upT <= 0) { sc.upT = 0; try { GW.Interior.go('dungeon'); } catch (e) { /* stays here */ } return; } }
      var mk0 = sc.moonK || 0, i;
      sc.glints.forEach(function (gl) { var a = Math.pow(Math.max(0, Math.sin(time / 520 + gl.j * 1.9)), 7); gl.im.setFrame('f' + ((Math.floor(time / 260) + gl.j) % 2)).setAlpha(a * 0.9).setTint(mk0 > 0.5 ? 0xcfe4ff : 0xffe49a); });
      for (i = 0; i < sc.motes.length; i++) {
        var m = sc.motes[i]; m.u += m.sp * dt; if (m.u > 1) m.u -= 1;
        var x = sc.slitP[0] + (sc.endP[0] - sc.slitP[0]) * m.u + Math.sin(time / 900 + m.ph) * 5, y = sc.slitP[1] + (sc.endP[1] - sc.slitP[1]) * m.u + Math.cos(time / 1100 + m.ph) * 2;
        m.im.setPosition(x, y).setAlpha(mk0 * 0.75 * Math.sin(m.u * Math.PI));
      }
    }
  });

  // v18: shared drawing helpers for the Clockwork Vault (js/interior-dungeon3.js, loaded after this file)
  GW.Interior._dgn = { cvs: cvs, ell: ell, ellO: ellO, outlinePoly: outlinePoly, box: box, shadowOn: shadowOn, wallBlit: wallBlit, rectOf: rectOf, glow: glow, pick: pick, text: text, plank: plank,
    stairArch: stairArch, stoneCaps: stoneCaps, finishRoom: finishRoom, amb: amb, archTop: archTop, flatGear: flatGear, darken: darken };
  GW.Interior.EGGS.push(
    { id: 'retired-adventurer', room: 'dungeon', label: 'A retired adventurer\'s dungeon cell. A knee brace hangs on the wall, an arrow through it. A note: "I used to be an adventurer like you... then I took an arrow to the knee."' },
    { id: 'dangerous-turnip', room: 'dungeon', label: 'A hooded old statue by a dungeon torch, holding out a sword. A turnip sits at his feet. Plaque: "It\'s dangerous to go alone! Take this."' },
    { id: 'vault-moon-lock', room: 'dungeon-vault', label: 'The vault chest has a crescent-moon lock with a small stag-shaped dent beside it. It was plainly waiting for something antlered.' },
    { id: 'vault-spare-key', room: 'dungeon-vault', label: 'A spare key hangs on a nail in the vault, tagged SPARE. A note: "The real key lives with the stag. This one opens nothing. Sorry."' }
  );
})();
