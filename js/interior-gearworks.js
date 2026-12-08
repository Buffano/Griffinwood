/* Griffinwood Village - js/interior-gearworks.js (v22, agent B)  BEYOND THE MAINSPRING DOOR.
 * Two noZone rooms behind the Clockwork Vault (js/interior-dungeon3.js). Once the 3:15 dial is solved and the Mainspring Door is up, a small
 * brass hatch in the back of the alcove (beside the great spring) opens on GW.Interior.go('gearworks').
 * - 'gearworks'       The Gearworks: a tall working machine hall. Meshing wall cogs, a copper boiler with steam whistles that toot, a teacup
 *                     conveyor, a workbench with oil cans, a catwalk, a turning floor gear. COGSWORTHY PELL, a small, very polite clockwork
 *                     tinkerer, works here by day and sleeps standing up at his winding stand by night (the room is lamp-lit and slower then).
 *                     The far wall has the BELL DOOR: three bells (small, middle, great). Pull the ropes in the order from the Journal riddle
 *                     (middle, small, great); a wrong order clanks and resets. Solved state: localStorage 'griffinwood-gearworks-v1'.
 *                     The round hatch (left wall, front) goes back to the vault.
 *                     Eggs: 'gear-teacup-conveyor' (a clockwork mouse riding one teacup), 'gear-pell-windup' (tap Pell three times; he winds
 *                     down mid-bow; tap again to wind him back up). Bestiary: 'tick-beetle' (scuttles among the cogs on the floor).
 * - 'stopped-clocks'  The Hall of Stopped Clocks: a calm golden gallery of clocks, each stopped at a moment with a little label. A round
 *                     clock-window looks at the real sky (day / dusk / night). MADAME ONDINE HALT, the curator, a tall clock-spirit with a
 *                     pendulum hem, speaks in pauses; at night she rests inside the great longcase clock. Door back to the Gearworks.
 *                     Eggs: 'clocks-tuesday-twice', 'clocks-cuckoo-strike'. Bestiary: 'cog-moth' (flutters round the clock lamps).
 * API: GW.Gearworks.solved() / .clear() (Reset Easter eggs) / .solve() (debug: opens the Bell Door) / .ORDER (['middle','small','great']).
 * Audio: GW.Audio.setRoomAmbience('gearworks' | 'stopped-clocks'); fails soft when the key is unknown.
 * Load after js/interior.js and js/interior-dungeon3.js. All art, characters and jokes are original; nods to other games live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX;
  var BRASS = '#d8a23c', BRASSH = '#f6d878', BRASSD = '#a87020', BRASSX = '#6e4414', COPPER = '#c8683c', COPPERD = '#8a3c24', COPPERH = '#e8946a', IVORY = '#f4ecd2';

  // ------------------------------------------------------------------ the Bell Door puzzle state
  var KEY = 'griffinwood-gearworks-v1', ORDER = ['middle', 'small', 'great'];
  var ST = { solved: false, seq: [], wrong: 0, pulls: 0 };
  function readSolved() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function writeSolved(v) { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { /* storage is optional */ } }
  ST.solved = readSolved();
  var GWK = GW.Gearworks = {
    ORDER: ORDER.slice(),
    solved: function () { return !!ST.solved; },
    clear: function () { var was = ST.solved || readSolved(); writeSolved(false); ST.solved = false; ST.seq = []; ST.wrong = 0; ST.pulls = 0; return was; },
    solve: function () { ST.solved = true; writeSolved(true); var sc = L.S && L.S.scene; if (sc && sc.gw && sc.gw.door) sc.gw.door.openT = 1; return true; },
    _state: ST
  };

  // ------------------------------------------------------------------ small helpers
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function px(g, x, y, c) { R(g, x, y, 1, 1, c); }
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function ellO(g, cx, cy, rx, ry, col) { ell(g, cx, cy, rx + 1, ry + 1, OUT); ell(g, cx, cy, rx, ry, col); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
  function cue(n) { try { if (GW.Audio && GW.Audio.roomCue) GW.Audio.roomCue(n); } catch (e) { /* optional */ } }
  function ambOn(sc, key) {
    sc.ambOn = true; amb(key);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function goRoom(sc, keys, soft) {
    var rs = []; try { rs = GW.Interior.rooms ? GW.Interior.rooms() : []; } catch (e) { rs = []; }
    for (var i = 0; i < keys.length; i++) if (rs.indexOf(keys[i]) >= 0) { GW.Interior.go(keys[i]); return true; }
    if (sc && sc.say) sc.say(soft); return false;
  }
  function archF(F, u0, w, v0, h, col) { var r = w / 2; for (var k = 0; k < w; k++) { var dx = k + 0.5 - r, top = v0 + h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); F(u0 + k, v0, 1, Math.round(top - v0), col); } }
  function archTop(w, v0, h, k) { var r = w / 2, dx = k + 0.5 - r; return v0 + h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); }
  function box(g, x0, y0, x1, y1, z0, z1, top, l, r) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], l); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], r);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function edgeTop(g, x0, y0, x1, y1, z, col) { var a = P(x0, y1, z), b = P(x1, y1, z), c = P(x1, y0, z); line(g, a[0], a[1], b[0], b[1], col); line(g, b[0], b[1], c[0], c[1], col); }
  function shadowAt(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(30,16,36,' + (a || 0.3) + ')'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w2 = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - w2, c[1] + j, w2 * 2, 1); } }
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  // a 3x5 pixel font for plaques
  var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['111', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'], W: ['101', '101', '101', '111', '101'], X: ['101', '101', '010', '101', '101'], Y: ['101', '101', '010', '010', '010'], '!': ['010', '010', '010', '000', '010'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink, bg, rim) {
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, rim || GOLDD); R(q, 1, 1, w - 2, h - 2, bg || '#2a1830');
    lines.forEach(function (l, li) {
      var x = 2, y = 2 + li * 6; for (i = 0; i < l.length; i++) {
        if (l[i] === ' ') { x += 2; continue; }
        (FONT[l[i]] || FONT.O).forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); });
        x += 4;
      }
    });
    return c.c;
  }
  // wall space <-> screen (the room's geometry must be set first)
  function wp(wall, u, v) { var G = L.G(); return wall === 'R' ? [G.OX + u, G.OY + Math.floor(u / 2) - v] : [G.OX - 1 - u, G.OY + Math.floor(u / 2) - v]; }
  function wallRect(wall, u0, u1, v0, v1) {
    var q = [wp(wall, u0, v0), wp(wall, u1, v0), wp(wall, u1, v1), wp(wall, u0, v1)], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function wallCanvas(wall) { var G = L.G(), len = (wall === 'R' ? G.NX : G.NY) * 16, c = mk(len, G.WH); return { c: c, len: len, F: function (x0, v0, ww, hh, col) { R(c.g, x0, G.WH - v0 - hh, ww, hh, col); } }; }
  function shearOnto(g, wall, src) { var G = L.G(); for (var u = 0; u < src.width; u++) g.drawImage(src, u, 0, 1, G.WH, wall === 'L' ? G.OX - 1 - u : G.OX + u, G.OY + Math.floor(u / 2) - G.WH, 1, G.WH); }
  function plaqueAt(g, wall, u, v, lines, ink, bg, rim) { var cv = plaqueCanvas(lines, ink, bg, rim), p = wp(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); return { x: Math.round(p[0] - cv.width / 2), y: Math.round(p[1] - cv.height / 2), w: cv.width, h: cv.height }; }
  // a gear painted in wall space (F as in roomKit: F(u, v, w, h, colour), v counted up from the floor)
  function wallGear(F, D, cx, cy, r, teeth, rot, base, dark) {
    var xx, yy;
    for (yy = -r - 4; yy <= r + 4; yy++) for (xx = -r - 4; xx <= r + 4; xx++) {
      var d = Math.sqrt(xx * xx + yy * yy), a = Math.atan2(yy, xx) - (rot || 0), tooth = Math.sin(a * teeth) > 0.05 ? 3 : 0, rl = r + tooth;
      if (d > rl) continue;
      var col = base || BRASS;
      if (d > rl - 1.1) col = dark || BRASSX;
      else if (d < r * 0.2) col = '#3a2a1c';
      else if (d < r * 0.34) col = mix(base || BRASS, '#3a2410', 0.35);
      else if (d > r * 0.42 && d < r - 4 && Math.abs(Math.sin(a * 2)) > 0.34) col = '#1a1420';
      else if (d > r - 4 && d <= r - 2.4) col = mix(base || BRASS, '#3a2410', 0.3);
      else if (xx - yy < -r * 0.5) col = mix(base || BRASS, '#ffffff', 0.3);
      else if (xx - yy > r * 0.6) col = mix(base || BRASS, '#3a2410', 0.25);
      F(Math.round(cx + xx), Math.round(cy + yy), 1, 1, D(col));
    }
  }
  // n frames of a gear on the right wall, already sheared into the wall plane; x/y = top-left screen position of every frame
  function wallGearSheet(cu, cv0, r, teeth, n, base, dark) {
    var S = r + 6, u0 = Math.round(cu - S), side = S * 2 + 1, top = cv0 + S, hh = side + Math.ceil(side / 2) + 2, T = cvs(side * n, hh), f, i;
    if (u0 & 1) u0 -= 1;
    for (f = 0; f < n; f++) {
      var src = cvs(side + 1, side), F = function (u, v, w, h, c) { R(src.g, u - u0, top - v - h + 1, w, h, c); };
      wallGear(F, function (c) { return c; }, cu, cv0, r, teeth, f * (2 * Math.PI / teeth) / n, base, dark);
      for (i = 0; i <= side; i++) T.g.drawImage(src.c, i, 0, 1, side, f * side + i, Math.floor((u0 + i) / 2) - Math.floor(u0 / 2), 1, side);
    }
    var p0 = wp('R', u0, top);
    return { c: T.c, w: side, h: hh, n: n, x: p0[0], y: p0[1] };
  }
  // a flat iso gear lying on the floor: n frames
  function floorGearSheet(r, teeth, n, cols) {
    var KX = 22.63, KY = 11.31, W = Math.ceil(r * KX * 2 * 1.1) + 8, H = Math.ceil(r * KY * 2 * 1.1) + 10, T = cvs(W * n, H), i, k, a;
    var cx = W / 2, cy = H / 2 - 1, o = P(0, 0, 0);
    function at(rr, aa) { var q = P(Math.cos(aa) * rr, Math.sin(aa) * rr, 0); return [q[0] - o[0] + cx, q[1] - o[1] + cy]; }
    for (i = 0; i < n; i++) {
      var sub = cvs(W, H), g = sub.g, rot = i * (2 * Math.PI / teeth) / n, pts = [], m = teeth * 4;
      for (k = 0; k < m; k++) { a = rot + k * 2 * Math.PI / m; pts.push(at((k & 3) === 1 || (k & 3) === 2 ? r : r * 0.84, a)); }
      var lo = pts.map(function (q) { return [q[0], q[1] + 2]; });
      poly(g, lo.map(function (q) { return [q[0], q[1] + 1]; }), OUT); poly(g, lo, cols.side); poly(g, pts, cols.top);
      var ring = [], ring2 = [], hub = [];
      for (k = 0; k < 24; k++) { a = k * Math.PI / 12; ring.push(at(r * 0.62, a)); ring2.push(at(r * 0.5, a)); hub.push(at(r * 0.16, a)); }
      poly(g, ring, cols.side); poly(g, ring2, cols.hole);
      for (k = 0; k < 5; k++) { a = rot + k * 2 * Math.PI / 5; var s1 = at(r * 0.56, a), s2 = at(r * 0.56, a + 0.18); poly(g, [[cx, cy], s1, s2], cols.top); }
      poly(g, hub, cols.top); R(g, Math.round(cx - 1), Math.round(cy - 1), 2, 2, cols.hi);
      for (k = 0; k < m; k += 4) { var tq = at(r * 0.92, rot + k * 2 * Math.PI / m + 0.05); R(g, Math.round(tq[0]), Math.round(tq[1]), 1, 1, cols.hi); }
      T.g.drawImage(sub.c, i * W, 0);
    }
    return { c: T.c, n: n, w: W, h: H };
  }
  // a vertical cylinder standing on the floor (boiler, oil drum): centre (cx, cy), radius r cells, height h
  function cylinder(g, cx, cy, r, z0, h, cols) {
    var KX = 22.63 * r, KY = 11.31 * r, b = P(cx, cy, z0), t = P(cx, cy, z0 + h), x, y;
    for (x = -Math.round(KX); x <= Math.round(KX); x++) {
      var kx = x / KX, yy = KY * Math.sqrt(Math.max(0, 1 - kx * kx)), shade = (kx + 1) / 2, col = shade < 0.18 ? cols.hi : shade < 0.55 ? cols.mid : shade < 0.85 ? cols.lo : cols.dk;
      for (y = Math.round(t[1]); y <= Math.round(b[1] + yy); y++) R(g, b[0] + x, y, 1, 1, col);
      R(g, b[0] + x, Math.round(b[1] + yy), 1, 1, OUT);
    }
    ell(g, t[0], t[1], KX, KY, cols.top); R(g, Math.round(b[0] - KX) - 1, t[1], 1, b[1] - t[1], OUT); R(g, Math.round(b[0] + KX) + 1, t[1], 1, b[1] - t[1], OUT);
  }

  // ------------------------------------------------------------------ sprites
  // Cogsworthy Pell (28 x 36 frames): 0 idle, 1 idle bob, 2/3 walk, 4/5 tinker, 6 bow, 7 wound down (slumped mid-bow), 8 asleep
  var PW = 28, PH = 36, PN = 9;
  function pellSheet() {
    var T = cvs(PW * PN, PH), f;
    for (f = 0; f < PN; f++) {
      var g = cvs(PW, PH), q = g.g, ox = 0; q.translate(2, 0);
      var bob = f === 1 ? 1 : f === 3 ? 1 : 0, lean = f === 6 ? 3 : f === 7 ? 4 : 0, dip = f === 6 ? 4 : f === 7 ? 6 : f === 8 ? 1 : 0;
      var hx = 12 + lean, hy = 11 + bob + dip, bx = 12 + Math.round(lean / 2), by = 23 + bob + Math.round(dip / 3);
      // legs + feet
      var la = f === 2 ? -1 : f === 3 ? 1 : 0;
      R(q, 8 + la, 29, 3, 5, OUT); R(q, 9 + la, 29, 1, 5, BRASS); R(q, 13 - la, 29, 3, 5, OUT); R(q, 14 - la, 29, 1, 5, BRASS);
      ell(q, 9 + la, 34, 3, 1.4, OUT); ell(q, 15 - la, 34, 3, 1.4, OUT); R(q, 8 + la, 34, 3, 1, '#5a3a20'); R(q, 14 - la, 34, 3, 1, '#5a3a20');
      // the wind-up key on his back (left side), turning while he is awake
      if (f !== 7 && f !== 8) {
        var kk = f % 2;
        R(q, bx - 9, by - 2, 3, 2, OUT); R(q, bx - 9, by - 1, 2, 1, BRASSD);
        if (kk) { ellO(q, bx - 11, by - 4, 1.6, 2.6, BRASS); ellO(q, bx - 11, by + 2, 1.6, 2.6, BRASS); }
        else { ellO(q, bx - 11, by - 1, 2.6, 1.6, BRASS); }
      } else { R(q, bx - 9, by - 1, 3, 2, OUT); ellO(q, bx - 11, by - 1, 1.5, 2.6, BRASSD); }
      // body: a round copper belly with a brass band and a little window onto a ticking cog
      ellO(q, bx, by, 7, 6.2, COPPER); ell(q, bx - 2, by - 2, 4, 3, COPPERH); ell(q, bx + 2, by + 3, 4, 2, COPPERD); ell(q, bx, by, 5.5, 4.6, COPPER);
      R(q, bx - 7, by - 2, 14, 2, BRASSD); R(q, bx - 7, by - 2, 14, 1, BRASSH);
      for (var rv = -5; rv <= 5; rv += 3) px(q, bx + rv, by - 1, BRASSX);
      ellO(q, bx + 1, by + 2, 2.4, 2.4, '#e8dcb8'); px(q, bx + 1, by + 2, BRASSD); px(q, bx + 1 + (f % 2 ? 1 : 0), by + 1 + (f % 2 ? 0 : -1), BRASSX);
      // arms
      var aCol = BRASS;
      if (f === 4 || f === 5) {          // tinkering: a spanner going up and down in the right hand
        var wy = f === 4 ? -2 : 1;
        line(q, bx - 6, by - 1, bx - 8, by + 5, OUT); line(q, bx - 5, by - 1, bx - 7, by + 5, aCol); ellO(q, bx - 7, by + 6, 1.3, 1.3, BRASSH);
        line(q, bx + 6, by - 1, bx + 9, by + 2 + wy, OUT); line(q, bx + 6, by - 2, bx + 9, by + 1 + wy, aCol); ellO(q, bx + 10, by + 2 + wy, 1.3, 1.3, BRASSH);
        R(q, bx + 10, by - 5 + wy, 2, 7, OUT); R(q, bx + 10, by - 4 + wy, 1, 5, '#b8c0d0'); R(q, bx + 9, by - 6 + wy, 4, 2, OUT); R(q, bx + 10, by - 6 + wy, 2, 1, '#d8e0ec');
      } else if (f === 6) {               // the bow: right hand on the belly, left arm sweeping the hat
        line(q, bx + 6, by - 1, bx + 2, by + 3, OUT); ellO(q, bx + 2, by + 3, 1.3, 1.3, BRASSH);
        line(q, bx - 6, by - 1, bx - 10, by + 4, OUT); line(q, bx - 5, by - 1, bx - 9, by + 4, aCol);
      } else if (f === 7) {               // limp arms
        line(q, bx - 6, by, bx - 6, by + 7, OUT); line(q, bx + 6, by, bx + 7, by + 7, OUT); px(q, bx - 6, by + 7, BRASSH); px(q, bx + 7, by + 7, BRASSH);
      } else {
        var sw = f === 2 ? 1 : f === 3 ? -1 : 0;
        line(q, bx - 6, by - 1, bx - 8 - sw, by + 5, OUT); line(q, bx - 5, by - 1, bx - 7 - sw, by + 5, aCol); ellO(q, bx - 7 - sw, by + 6, 1.3, 1.3, BRASSH);
        line(q, bx + 6, by - 1, bx + 8 + sw, by + 5, OUT); line(q, bx + 5, by - 1, bx + 7 + sw, by + 5, aCol); ellO(q, bx + 7 + sw, by + 6, 1.3, 1.3, BRASSH);
      }
      // neck + bow tie
      R(q, hx - 1, hy + 5, 3, 3, OUT); R(q, hx, hy + 5, 1, 3, BRASSD);
      R(q, hx - 4, hy + 6, 9, 3, OUT); R(q, hx - 3, hy + 7, 3, 1, '#c83a3a'); R(q, hx + 1, hy + 7, 3, 1, '#c83a3a'); px(q, hx, hy + 7, '#e86060');
      // head: a brass dome with lamp eyes and a curly spring moustache
      ellO(q, hx, hy, 6, 5.2, BRASS); ell(q, hx - 2, hy - 2, 3, 2, BRASSH); ell(q, hx + 2, hy + 3, 4, 1.4, BRASSD); ell(q, hx, hy, 5, 4, BRASS); ell(q, hx - 2, hy - 2, 2, 1.4, BRASSH);
      if (f === 7) { R(q, hx - 4, hy, 3, 1, OUT); R(q, hx + 1, hy, 3, 1, OUT); }
      else if (f === 8) { R(q, hx - 4, hy + 1, 3, 1, BRASSX); R(q, hx + 1, hy + 1, 3, 1, BRASSX); }
      else { ellO(q, hx - 2.5, hy, 1.3, 1.3, '#ffc850'); ellO(q, hx + 2.5, hy, 1.3, 1.3, '#ffc850'); px(q, hx - 3, hy - 1, '#fff6c8'); px(q, hx + 2, hy - 1, '#fff6c8'); }
      line(q, hx - 4, hy + 3, hx - 1, hy + 2, BRASSX); line(q, hx + 1, hy + 2, hx + 4, hy + 3, BRASSX); px(q, hx - 4, hy + 2, BRASSX); px(q, hx + 4, hy + 2, BRASSX);
      // a small brass top hat (tipping off when bowing / wound down; held out in the bow)
      if (f === 6) { var tx = bx - 12, ty = by + 2; R(q, tx - 1, ty, 8, 2, OUT); R(q, tx, ty - 5, 6, 6, OUT); R(q, tx + 1, ty - 4, 4, 4, '#3a2a3a'); R(q, tx + 1, ty - 1, 4, 1, COPPER); }
      else {
        var tilt = f === 7 ? 2 : 0, hhx = hx - 3 + tilt, hhy = hy - 11 + (f === 7 ? 2 : 0);
        R(q, hhx - 2, hhy + 6, 10, 2, OUT); R(q, hhx - 1, hhy + 6, 8, 1, '#4a3a4a');
        R(q, hhx, hhy, 6, 7, OUT); R(q, hhx + 1, hhy + 1, 4, 5, '#3a2a3a'); R(q, hhx + 1, hhy + 4, 4, 1, COPPER); px(q, hhx + 1, hhy + 1, '#6a5a6a');
      }
      void ox;
      T.g.drawImage(g.c, f * PW, 0);
    }
    return T.c;
  }
  // teacup (10 x 10): 0 plain cup, 1 cup with the clockwork mouse, 2 mouse waving
  function cupSheet() {
    var T = cvs(30, 12), f;
    for (f = 0; f < 3; f++) {
      var ox = f * 10, q = T.g;
      ell(q, ox + 5, 10, 5, 1.6, OUT); ell(q, ox + 5, 10, 4, 1, '#e8e4f0');
      R(q, ox + 1, 4, 8, 6, OUT); R(q, ox + 2, 5, 6, 4, '#fbf8f2'); R(q, ox + 2, 7, 6, 1, '#6a8ac8'); R(q, ox + 7, 5, 1, 4, '#d8d4e4');
      R(q, ox + 9, 5, 2, 3, OUT); px(q, ox + 9, 6, '#fbf8f2');
      if (f === 0) { R(q, ox + 2, 4, 6, 1, '#8a5a34'); }
      else {
        R(q, ox + 2, 4, 6, 1, '#8a5a34');
        ell(q, ox + 5, 3, 2.6, 2, OUT); ell(q, ox + 5, 3, 1.8, 1.3, '#a8a8b8'); px(q, ox + 3, 1, '#e8a0b0'); px(q, ox + 6, 1, '#e8a0b0'); px(q, ox + 4, 3, OUT); px(q, ox + 6, 3, OUT); px(q, ox + 5, 4, '#e86080');
        px(q, ox + 2, 4, BRASS); px(q, ox + 1, 3, BRASS);                                   // the tiny wind-up key
        if (f === 2) { px(q, ox + 8, 2, '#a8a8b8'); px(q, ox + 8, 1, '#a8a8b8'); px(q, ox + 9, 0, '#a8a8b8'); }
      }
    }
    return T.c;
  }
  // bells: { c, w, h } three frames (rest, swing left, swing right) for a bell of size s
  function bellSheet(s, tone) {
    var w = s * 2 + 8, h = Math.round(s * 1.7) + 8, T = cvs(w * 3, h), f;
    for (f = 0; f < 3; f++) {
      var sub = cvs(w, h), q = sub.g, cx = w / 2, sk = f === 0 ? 0 : f === 1 ? -1 : 1;
      R(q, cx - 2, 0, 4, 3, OUT); R(q, cx - 1, 0, 2, 2, BRASSX);                // the yoke
      for (var y = 0; y < h - 6; y++) {
        var k = y / (h - 7), half = Math.round(2 + (s - 2) * Math.pow(k, 0.7) + (k > 0.85 ? 2 : 0)), xo = Math.round(sk * k * s * 0.35);
        R(q, cx - half - 1 + xo, 3 + y, half * 2 + 2, 1, OUT);
        R(q, cx - half + xo, 3 + y, half * 2, 1, k > 0.85 ? (tone || BRASSD) : y < 3 ? BRASSH : (tone || BRASS));
        R(q, cx - half + xo, 3 + y, Math.max(1, Math.round(half * 0.5)), 1, mix(tone || BRASS, '#ffffff', 0.35));
        R(q, cx + half - 2 + xo, 3 + y, 2, 1, mix(tone || BRASS, '#3a2410', 0.3));
      }
      var cl = Math.round(sk * -s * 0.4); ellO(q, cx + cl, h - 3, 1.5, 1.5, BRASSX);    // the clapper
      T.g.drawImage(sub.c, f * w, 0);
    }
    return { c: T.c, w: w, h: h };
  }
  // tick beetle (16 x 11): two frames; a beetle with a little clock face for a shell
  function beetleSheet() {
    var T = cvs(32, 11), f;
    for (f = 0; f < 2; f++) {
      var ox = f * 16, q = T.g;
      for (var l = 0; l < 3; l++) { var lx = ox + 4 + l * 3; R(q, lx + ((f + l) & 1), 9, 1, 2, OUT); }
      ellO(q, ox + 13, 6, 2, 2, '#2a2030'); px(q, ox + 14, 5, '#8a8aa0'); line(q, ox + 13, 4, ox + 15, 1, OUT); line(q, ox + 14, 4, ox + 16, 2, OUT);
      ellO(q, ox + 7, 6, 5.6, 4, BRASSD); ell(q, ox + 7, 6, 4.8, 3.3, BRASS); ell(q, ox + 7, 6, 3.8, 2.6, IVORY);
      px(q, ox + 7, 4, '#6a5a4a'); px(q, ox + 4, 6, '#6a5a4a'); px(q, ox + 10, 6, '#6a5a4a'); px(q, ox + 7, 8, '#6a5a4a');
      R(q, ox + 7, 4, 1, 3, OUT); R(q, ox + 7, 6, f ? 3 : 2, 1, '#a83a3a'); px(q, ox + 5, 4, '#ffffff');
    }
    return T.c;
  }
  // cog moth (11 x 8): two frames; brass body, little gear wings
  function mothSheet() {
    var T = cvs(22, 9), f;
    for (f = 0; f < 2; f++) {
      var ox = f * 11, q = T.g, wy = f ? 1 : -1;
      [[2, 4 + wy], [8, 4 + wy]].forEach(function (w) { ellO(q, ox + w[0], w[1], 2.2, f ? 1.4 : 2.2, COPPER); px(q, ox + w[0], w[1], '#3a2a1c'); px(q, ox + w[0] - 2, w[1], BRASSH); px(q, ox + w[0] + 2, w[1], BRASSH); });
      R(q, ox + 4, 3, 3, 5, OUT); R(q, ox + 5, 3, 1, 4, BRASS); px(q, ox + 4, 1, OUT); px(q, ox + 6, 1, OUT); px(q, ox + 5, 2, OUT);
    }
    return T.c;
  }

  // ================================================================== THE GEARWORKS
  var GEOM_G = { nx: 10, ny: 8, wh: 140 };
  var HATCH = { u0: 92, w: 26, h: 50 };                   // the round-topped hatch back to the vault (left wall, front)
  var BDOOR = { u0: 120, w: 34, h: 74 };                  // the Bell Door (right wall)
  var BELLS = [                                           // hung on a beam on the right wall, left to right (not in the answer order)
    { id: 'great', u: 82, v: 106, s: 9, tone: '#c8902c', ring: 'DONNNG.', rope: 42 },
    { id: 'small', u: 96, v: 108, s: 4, tone: '#e8c060', ring: 'Ting!', rope: 48 },
    { id: 'middle', u: 108, v: 107, s: 6, tone: '#d8a23c', ring: 'Dang.', rope: 46 }
  ];
  var WGEARS = [{ u: 30, v: 90, r: 18, t: 14, dir: 1, base: BRASS }, { u: 50, v: 69, r: 11, t: 9, dir: -1, base: COPPER, dark: COPPERD }, { u: 14, v: 62, r: 8, t: 7, dir: -1, base: '#b8902c' }];
  var OB_BOILER = { x: 0.85, y: 0.9, r: 0.62, x0: 0.15, y0: 0.2, x1: 1.5, y1: 1.6 };
  var OB_BELT = { x0: 1.75, y0: 0.7, x1: 6.15, y1: 1.55, z: 18 };
  var OB_BENCH = { x0: 0.12, y0: 2.85, x1: 1.05, y1: 4.75 };
  var OB_STAND = { x0: 8.55, y0: 4.85, x1: 9.3, y1: 5.6 };
  var OB_CRATES = { x0: 9.0, y0: 6.9, x1: 9.85, y1: 7.85 };
  var OB_OIL = { x0: 1.35, y0: 7.05, x1: 2.15, y1: 7.85 };
  var FGEAR = { x: 5.6, y: 4.35, r: 1.05 };
  var ART_G = null;
  function gearFloor(ix, iy, x, y) {
    var dx = ix - FGEAR.x, dy = iy - FGEAR.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < FGEAR.r + 0.32) { if (d > FGEAR.r + 0.22) return BRASSD; if (d > FGEAR.r + 0.12) return ((x + y) & 1) ? BRASS : BRASSH; return '#1a1420'; }   // the brass-rimmed well of the floor gear
    var pu = ix / 1.25, pv = iy / 1.25, cu = Math.floor(pu), cv = Math.floor(pv), fu = pu - cu, fv = pv - cv;
    var base = ['#5a5f6e', '#545868', '#60657a', '#4e5262'][(cu * 3 + cv * 5) & 3];
    if (fu < 0.03 || fv < 0.04) return '#2e3040';
    if (fu > 0.96 || fv > 0.95) base = mix(base, '#2e3040', 0.4);
    if ((Math.abs(fu - 0.1) < 0.03 || Math.abs(fu - 0.9) < 0.03) && (Math.abs(fv - 0.1) < 0.04 || Math.abs(fv - 0.9) < 0.04)) return '#9aa0b4';     // rivets
    if (((cu + cv) & 1) && ((Math.floor(fu * 8) + Math.floor(fv * 8)) & 1) && ((x * 3 + y) % 5 === 0)) base = mix(base, '#8a90a4', 0.25);       // tread plate
    if (((x * 7 + y * 13) % 31) === 0) base = mix(base, '#3a2a20', 0.35);                     // oil spots
    return base;
  }
  function paintGearworks() {
    L.setGeom(GEOM_G);
    if (ART_G && !ART_G._freed) return ART_G;
    var G = L.G(), WH = G.WH, i, k;
    function wallPaint(F, D, len, lit, r2) {
      // riveted iron plates, a brass band low down and a brass band under the cap
      F(0, 0, len, WH, D('#3c4a52'));
      for (var v = 0; v < WH; v += 22) for (var u = (v / 22) % 2 ? -12 : 0; u < len; u += 24) {
        var c = ['#465660', '#40505a', '#4a5a66', '#3e4c56'][(((v / 22) | 0) * 3 + ((u / 24) | 0) + 40) % 4];
        F(Math.max(0, u + 1), v + 1, 22, 20, D(c)); F(Math.max(0, u + 1), v + 20, 22, 1, D(mix(c, '#ffffff', 0.12))); F(Math.max(0, u + 1), v + 1, 22, 1, D('#2a343c'));
        F(u + 3, v + 3, 1, 1, D('#8a9aa4')); F(u + 20, v + 3, 1, 1, D('#8a9aa4')); F(u + 3, v + 18, 1, 1, D('#8a9aa4')); F(u + 20, v + 18, 1, 1, D('#8a9aa4'));
      }
      for (i = 0; i < len / 10; i++) { var sx = r2() * len | 0, sl = 8 + (r2() * 26 | 0); F(sx, 26 + (r2() * 60 | 0), 1, sl, D('#323e46')); }
      F(0, 0, len, 26, D('#2e383e')); F(0, 22, len, 4, D(BRASSD)); F(0, 25, len, 1, D(BRASSH)); F(0, 22, len, 1, D(BRASSX));
      for (i = 3; i < len; i += 12) F(i, 23, 1, 1, D(BRASSH));
      F(0, WH - 12, len, 12, D('#262e34')); F(0, WH - 12, len, 3, D(BRASSD)); F(0, WH - 10, len, 1, D(BRASSH));
      if (lit) {
        // the machine bay: a dark recess for the wall gears
        F(2, 30, 74, 92, D('#20282e')); F(2, 121, 74, 2, D(BRASSD)); F(2, 30, 2, 92, D(BRASSD)); F(74, 30, 2, 92, D(BRASSD));
        for (i = 0; i < 6; i++) F(6 + i * 12, 34, 1, 84, D('#2a343a'));
        // the bell beam (wood with brass brackets) and the bell ropes hanging to just above the belt
        F(72, 112, 44, 5, D(WOODD)); F(72, 116, 44, 1, D(WOODH)); F(72, 112, 44, 1, D(WOODX));
        [74, 113].forEach(function (u) { F(u, 104, 3, 13, D(BRASSD)); F(u, 104, 1, 13, D(BRASSH)); });
        BELLS.forEach(function (b) {
          var top = b.v - Math.round(b.s * 1.7) - 4;
          for (var vv = b.rope; vv < top; vv++) F(b.u + ((vv >> 2) & 1), vv, 1, 1, D(vv % 4 < 2 ? '#d8c8a0' : '#b8a478'));
          F(b.u - 1, b.rope - 6, 4, 6, D('#a8323a')); F(b.u - 1, b.rope - 7, 4, 1, D(BRASS)); F(b.u, b.rope - 6, 1, 5, D('#d85a5a'));
        });
        // the Bell Door's surround: a warm golden passage behind the door (seen once it opens)
        var d0 = BDOOR.u0, dw = BDOOR.w, dh = BDOOR.h;
        archF(F, d0 - 4, dw + 8, 0, dh + 6, D(BRASSX)); archF(F, d0 - 3, dw + 6, 0, dh + 4, D(BRASSD)); archF(F, d0 - 1, dw + 2, 0, dh + 1, D(BRASSH));
        for (k = 0; k < dw; k++) { var tp = Math.round(archTop(dw, 0, dh, k)); for (var v2 = 0; v2 < tp; v2++) F(d0 + k, v2, 1, 1, D(mix('#5a3a1c', '#ffd890', Math.max(0, 1 - Math.hypot(k - dw / 2, v2 - 26) / 40) * 0.95))); }
        for (k = 0; k < 4; k++) { var cu2 = d0 + 6 + k * 8, cvv = 40 + (k % 2) * 10, x3, y3; for (y3 = -3; y3 <= 3; y3++) for (x3 = -3; x3 <= 3; x3++) { var d3 = x3 * x3 + y3 * y3; if (d3 <= 10) F(cu2 + x3, cvv + y3, 1, 1, D(d3 > 6 ? '#b8862c' : '#fff4d0')); } F(cu2, cvv, 1, 2, D('#5a3a1c')); F(cu2, cvv, 2, 1, D('#5a3a1c')); }   // distant clock faces down the golden passage
        F(d0, 0, dw, 3, D('#8a6a3a'));
        // a high grating that lets the daylight in (the window overlays fill its bars)
        F(122, 118, 32, 16, D(BRASSX)); F(123, 119, 30, 14, D('#141a22'));
      } else {
        // copper steam pipes up the back of the left wall, out of the boiler, ending in three whistles
        [8, 20, 32].forEach(function (u, j) {
          F(u, 0, 6, 118 - j * 6, D(COPPERD)); F(u + 1, 0, 3, 118 - j * 6, D(COPPER)); F(u + 1, 0, 1, 118 - j * 6, D(COPPERH));
          for (var vv = 14 + j * 9; vv < 112; vv += 26) { F(u - 1, vv, 8, 3, D(BRASSD)); F(u - 1, vv + 2, 8, 1, D(BRASSH)); }
          F(u - 1, 118 - j * 6, 8, 3, D(BRASSX)); F(u, 121 - j * 6, 6, 7, D(BRASS)); F(u + 1, 121 - j * 6, 2, 7, D(BRASSH)); F(u + 2, 128 - j * 6, 2, 2, D(BRASSD));
          F(u + 6, 60 + j * 14, 4, 4, D('#a8323a')); F(u + 7, 61 + j * 14, 2, 2, D('#d85a5a'));        // valve wheels
        });
        // the pegboard over the bench, with tools
        F(46, 38, 30, 30, D(WOODD)); F(47, 39, 28, 28, D('#a8784a'));
        for (var pu = 50; pu < 74; pu += 4) for (var pv = 42; pv < 66; pv += 4) F(pu, pv, 1, 1, D('#6a4a2a'));
        F(50, 50, 2, 14, D('#b8c0d0')); F(49, 62, 4, 3, D('#b8c0d0'));                       // spanner
        F(58, 46, 2, 16, D(WOODX)); F(56, 60, 6, 3, D('#8a8a9a'));                             // hammer
        F(66, 44, 6, 6, D(BRASS)); F(68, 46, 2, 2, D('#3a2a1c'));                              // a spare cog
        F(64, 54, 8, 2, D('#c83a3a')); F(70, 52, 2, 6, D('#c83a3a'));                          // red pliers
        // the round hatch back to the vault
        var h0 = HATCH.u0, hw = HATCH.w, hh = HATCH.h;
        archF(F, h0 - 4, hw + 8, 0, hh + 5, D(BRASSX)); archF(F, h0 - 3, hw + 6, 0, hh + 4, D(BRASSD)); archF(F, h0 - 1, hw + 2, 0, hh + 1, D(BRASSH));
        archF(F, h0, hw, 0, hh, D('#7a5a2a')); archF(F, h0 + 1, hw - 2, 1, hh - 3, D('#a87a3a'));
        for (k = 0; k < 40; k++) { var aa = k * Math.PI / 20; F(Math.round(h0 + hw / 2 + Math.cos(aa) * 6), Math.round(hh - 18 + Math.sin(aa) * 6), 1, 1, D(BRASSX)); }
        for (var yy2 = -5; yy2 <= 5; yy2++) for (var xx2 = -5; xx2 <= 5; xx2++) if (xx2 * xx2 + yy2 * yy2 < 26) F(h0 + hw / 2 + xx2, hh - 18 + yy2, 1, 1, D(mix('#ffd890', '#c87a30', Math.hypot(xx2, yy2) / 6)));
        F(h0 + 3, 14, hw - 6, 2, D(BRASSX)); F(h0 + 3, 30, hw - 6, 2, D(BRASSX)); F(h0 + hw - 6, 20, 3, 4, D(BRASSH));
      }
      return null;
    }
    var K = L.roomKit({ seed: 2222, noWindow: true, door: { none: true, u0: 400 }, wallPaint: wallPaint, postsR: [], postsL: [], floorFn: gearFloor });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    // ---- plaques
    var vp = plaqueAt(g, 'L', HATCH.u0 + HATCH.w / 2, HATCH.h + 10, ['VAULT'], GOLDH);
    var bp = plaqueAt(g, 'R', BDOOR.u0 + BDOOR.w / 2, BDOOR.h + 12, ['BELL DOOR'], GOLDH);
    plaqueAt(g, 'R', 40, 133, ['GEARWORKS'], '#f4ecd2', '#2a343c', BRASSD);
    var tsp = plaqueAt(g, 'R', 26, 42, ['TEA IN'], '#f4ecd2', '#3a2418', BRASSD);
    plaqueAt(g, 'R', 98, 46, ['CUPS OUT'], '#f4ecd2', '#3a2418', BRASSD);
    // ---- the rules board on the left wall, above the pegboard
    var rb = wallRect('L', 46, 76, 72, 96); poly(g, [wp('L', 46, 72), wp('L', 76, 72), wp('L', 76, 96), wp('L', 46, 96)], WOODD);
    poly(g, [wp('L', 47, 73), wp('L', 75, 73), wp('L', 75, 95), wp('L', 47, 95)], '#e8d8a8');
    for (i = 0; i < 4; i++) { var a0 = wp('L', 49, 90 - i * 5), a1 = wp('L', 70 - (i % 2) * 6, 90 - i * 5); line(g, a0[0], a0[1], a1[0], a1[1], i ? '#8a7a5a' : '#a83a3a'); }
    add({ id: 'rules', x: rb.x, y: rb.y, w: rb.w, h: rb.h, texts: ['GEARWORKS RULES: 1. Mind the cogs. 2. The cogs will mind you back. 3. No running, unless something is running after you.', 'RULE 4: Teacups are returned to the conveyor. RULE 5: The conveyor is not a ride. (Except for Squeak. Squeak has a pass.)', 'RULE 6, added in a different hand: "Please do not wind Mr Pell without asking. He is far too polite to say no."'] });
    // ---- the catwalk along the left wall (over the hatch) with a ladder down
    var CZ = 98, cA0 = 4.8, cA1 = 8.0, cD = 0.55;
    poly(g, [P(0, cA0, CZ), P(0, cA1, CZ), P(cD, cA1, CZ), P(cD, cA0, CZ)], '#4a525e');
    for (i = 0; i < 12; i++) { var ga = P(0, cA0 + i * 0.27, CZ), gb = P(cD, cA0 + i * 0.27, CZ); line(g, ga[0], ga[1], gb[0], gb[1], '#2a3038'); }
    poly(g, [P(cD, cA0, CZ), P(cD, cA1, CZ), P(cD, cA1, CZ - 3), P(cD, cA0, CZ - 3)], '#2a3038');
    for (i = 0; i <= 6; i++) { var rp0 = P(cD, cA0 + i * (cA1 - cA0) / 6, CZ), rp1 = P(cD, cA0 + i * (cA1 - cA0) / 6, CZ + 12); line(g, rp0[0], rp0[1], rp1[0], rp1[1], BRASSD); }
    var rt0 = P(cD, cA0, CZ + 12), rt1 = P(cD, cA1, CZ + 12); line(g, rt0[0], rt0[1], rt1[0], rt1[1], BRASS); line(g, rt0[0], rt0[1] + 1, rt1[0], rt1[1] + 1, BRASSD);
    var lt = P(0.32, 4.95, CZ), lb = P(0.32, 4.95, 0); line(g, lt[0] - 3, lt[1], lb[0] - 3, lb[1], WOODD); line(g, lt[0] + 3, lt[1], lb[0] + 3, lb[1], WOODD);
    for (i = 6; i < CZ; i += 8) { var ly = lb[1] - i; line(g, lb[0] - 3, ly, lb[0] + 3, ly, WOOD); }
    var cwR = { x: Math.min(P(0, cA1, CZ)[0], P(cD, cA1, CZ)[0]) - 2, y: P(cD, cA0, CZ + 14)[1], w: P(cD, cA0, CZ)[0] - P(0, cA1, CZ)[0] + 4, h: 24 };
    add({ id: 'catwalk', x: cwR.x, y: cwR.y, w: cwR.w, h: cwR.h + 20, texts: ['The catwalk. Pell goes up there to oil the high cogs, and to think, and occasionally to sing to them. They seem to like it.', 'A sign on the catwalk railing: "MAXIMUM LOAD: ONE TINKERER AND ONE THOUGHT."'] });
    // ---- the boiler: a copper cylinder with a dome, a pressure gauge and a glowing firebox
    shadowAt(g, OB_BOILER.x + 0.05, OB_BOILER.y + 0.05, 22, 9, 0.35);
    cylinder(g, OB_BOILER.x, OB_BOILER.y, OB_BOILER.r, 0, 58, { hi: COPPERH, mid: COPPER, lo: COPPERD, dk: '#5a2818', top: COPPER });
    var bt = P(OB_BOILER.x, OB_BOILER.y, 58); ellO(g, bt[0], bt[1] - 2, 10, 5, COPPER); ell(g, bt[0] - 3, bt[1] - 4, 4, 2, COPPERH); R(g, bt[0] - 1, bt[1] - 12, 3, 6, BRASSD); R(g, bt[0] - 2, bt[1] - 13, 5, 2, BRASS);
    [14, 34, 50].forEach(function (z) { var a = P(OB_BOILER.x - 0.44, OB_BOILER.y + 0.44, z), b = P(OB_BOILER.x + 0.44, OB_BOILER.y - 0.44, z); line(g, a[0], a[1] + 4, b[0], b[1] + 4, BRASSD); });
    var fbx = P(OB_BOILER.x + 0.38, OB_BOILER.y + 0.42, 8); R(g, fbx[0] - 6, fbx[1] - 9, 12, 10, OUT); R(g, fbx[0] - 5, fbx[1] - 8, 10, 8, '#3a1a10'); R(g, fbx[0] - 4, fbx[1] - 4, 8, 4, '#f08a30'); R(g, fbx[0] - 3, fbx[1] - 6, 6, 2, '#ffd070');
    for (i = -4; i < 6; i += 3) R(g, fbx[0] + i, fbx[1] - 8, 1, 8, '#2a1410');
    halo(gg, fbx[0], fbx[1] - 4, 30, '#ff9a40', 0.5);
    var gz = P(OB_BOILER.x + 0.5, OB_BOILER.y + 0.1, 40); ellO(g, gz[0], gz[1], 5, 5, IVORY); line(g, gz[0], gz[1], gz[0] + 3, gz[1] - 2, '#a83a3a'); px(g, gz[0], gz[1], OUT);
    art.gaugeAt = gz; art.firebox = fbx;
    var bR = { x: P(0.2, 1.5, 0)[0] - 4, y: bt[1] - 14, w: 50, h: P(1.4, 1.4, 0)[1] - bt[1] + 16 };
    add({ id: 'boiler', x: bR.x, y: bR.y, w: bR.w, h: bR.h, texts: ['The boiler. It is called Margery. She runs on coal, kindness and the occasional lullaby.', 'A gauge on the boiler reads "STEAM: PLENTY". Under it, in pencil: "TEA: ALSO PLENTY".', 'The firebox crackles. A small brass plate: "THE GEARWORKS: EST. BEFORE TUESDAY".'] });
    // ---- the teacup conveyor (frame, legs, belt and rollers); the cups ride on top as sprites
    var B = OB_BELT, bz = B.z;
    [[B.x0 + 0.15, B.y1 - 0.08], [B.x1 - 0.15, B.y1 - 0.08], [(B.x0 + B.x1) / 2, B.y1 - 0.08], [B.x1 - 0.15, B.y0 + 0.1]].forEach(function (f) { var a = P(f[0], f[1], 0), b = P(f[0], f[1], bz - 2); R(g, a[0] - 1, b[1], 3, a[1] - b[1], OUT); R(g, a[0], b[1], 1, a[1] - b[1], '#6a7080'); });
    shadowAt(g, (B.x0 + B.x1) / 2, B.y1 - 0.1, 50, 7, 0.22);
    box(g, B.x0, B.y0, B.x1, B.y1, bz - 6, bz - 1, '#3a404c', '#545a68', '#3a404c');
    poly(g, [P(B.x0 + 0.05, B.y0 + 0.08, bz), P(B.x1 - 0.05, B.y0 + 0.08, bz), P(B.x1 - 0.05, B.y1 - 0.08, bz), P(B.x0 + 0.05, B.y1 - 0.08, bz)], '#2a2a30');
    for (i = 0; i < 44; i++) { var ax = B.x0 + 0.1 + i * 0.1, s0 = P(ax, B.y0 + 0.1, bz), s1 = P(ax, B.y1 - 0.1, bz); if (i % 2) line(g, s0[0], s0[1], s1[0], s1[1], '#3e3e46'); }
    edgeTop(g, B.x0, B.y0, B.x1, B.y1, bz - 1, BRASSD);
    [B.x0 + 0.08, B.x1 - 0.08].forEach(function (rx) { var c = P(rx, B.y1 - 0.02, bz - 3); ellO(g, c[0], c[1], 2.5, 3, '#8a90a0'); px(g, c[0], c[1], OUT); });
    // the hopper at the start ("TEA IN") and the little hatch at the end where the cups go round
    box(g, B.x0 - 0.05, B.y0, B.x0 + 0.45, B.y1, bz, bz + 14, COPPER, COPPERD, '#6a2a18'); edgeTop(g, B.x0 - 0.05, B.y0, B.x0 + 0.45, B.y1, bz + 14, COPPERH);
    box(g, B.x1 - 0.45, B.y0, B.x1 + 0.05, B.y1, bz, bz + 16, '#4a525e', '#3a404c', '#2a3038'); var eh = P(B.x1 - 0.2, B.y1, bz + 2); R(g, eh[0] - 5, eh[1] - 10, 8, 9, '#141018'); R(g, eh[0] - 5, eh[1] - 11, 8, 1, BRASS);
    var beltR = { x: P(B.x0, B.y1, 0)[0], y: P(B.x1, B.y0, bz + 16)[1], w: P(B.x1, B.y1, 0)[0] - P(B.x0, B.y1, 0)[0], h: P(B.x0, B.y1, 0)[1] - P(B.x1, B.y0, bz + 16)[1] };
    art.beltR = beltR;
    add({ id: 'conveyor', x: beltR.x, y: beltR.y + 6, w: beltR.w, h: beltR.h - 6, texts: ['The teacup conveyor carries cups from the tea hopper to "CUPS OUT", where they go round the back and start again. Nobody drinks them. It is about the journey.', 'Clink, clink, clink. The cups ride the belt in a neat polite row, like very small guests arriving at a very long party.', 'A label on the belt: "TEA FOR THE GEARS (MORALE)". The gears do seem cheerful.'] });
    // ---- the workbench (left wall) with a vice, oil cans, a lamp and a half-built clockwork bird
    var WB = OB_BENCH;
    shadowAt(g, (WB.x0 + WB.x1) / 2, (WB.y0 + WB.y1) / 2, 18, 10, 0.3);
    box(g, WB.x0, WB.y0, WB.x1, WB.y1, 0, 20, '#a8784a', '#8a5a36', '#6a4026'); box(g, WB.x0, WB.y0, WB.x1, WB.y1, 20, 23, '#c4945e', '#9a6a40', '#7a4a2e');
    var vz = P(0.85, 3.2, 23); R(g, vz[0] - 4, vz[1] - 6, 8, 6, OUT); R(g, vz[0] - 3, vz[1] - 5, 6, 4, '#6a7080'); R(g, vz[0] + 3, vz[1] - 4, 4, 1, '#9aa0b0');
    var bd = P(0.55, 3.85, 23); ellO(g, bd[0], bd[1] - 4, 4, 3, BRASS); R(g, bd[0] + 3, bd[1] - 7, 3, 2, '#f08a30'); px(g, bd[0] + 1, bd[1] - 5, OUT); R(g, bd[0] - 5, bd[1] - 4, 3, 2, COPPER); R(g, bd[0] - 6, bd[1] - 6, 2, 3, COPPERH);
    var oc = P(0.45, 4.4, 23); R(g, oc[0] - 2, oc[1] - 7, 5, 7, OUT); R(g, oc[0] - 1, oc[1] - 6, 3, 5, '#a8323a'); line(g, oc[0] + 2, oc[1] - 6, oc[0] + 6, oc[1] - 10, OUT); R(g, oc[0] - 1, oc[1] - 8, 3, 1, BRASS);
    var lm = P(0.35, 3.0, 23); R(g, lm[0] - 1, lm[1] - 14, 2, 14, BRASSD); ellO(g, lm[0] + 2, lm[1] - 15, 4, 2.5, '#2e5a4a'); ell(g, lm[0] + 2, lm[1] - 12, 2, 1, '#ffe08a'); halo(gg, lm[0] + 2, lm[1] - 10, 24, '#ffc060', 0.5);
    var wbR = { x: P(0, WB.y1, 0)[0] - 6, y: P(WB.x1, WB.y0, 40)[1], w: P(WB.x1, WB.y0, 0)[0] - P(0, WB.y1, 0)[0] + 10, h: 48 };
    add({ id: 'workbench', x: wbR.x, y: wbR.y, w: wbR.w, h: wbR.h, texts: ['Pell\'s workbench. A half-built clockwork robin sits in the vice, looking patient. Its label: "FOR THE OWLERY. IT WILL BE VERY CROSS ABOUT THIS."', 'An oil can, a spanner, a jeweller\'s glass and a teacup, arranged with great care, in order of importance. The teacup is first.', 'A note pinned by the vice: "Things to fix: the robin, the third whistle, Tuesday."'] });
    // ---- the winding stand (Pell's bed, in a manner of speaking) and crates of spare cogs, oil drums by the hatch
    var SD = OB_STAND; shadowAt(g, (SD.x0 + SD.x1) / 2, (SD.y0 + SD.y1) / 2, 12, 6, 0.3);
    box(g, SD.x0, SD.y0, SD.x1, SD.y1, 0, 10, '#6a7080', '#4e5464', '#3a404c'); edgeTop(g, SD.x0, SD.y0, SD.x1, SD.y1, 10, BRASS);
    var ks = P((SD.x0 + SD.x1) / 2, (SD.y0 + SD.y1) / 2, 10); R(g, ks[0] - 1, ks[1] - 22, 3, 22, OUT); R(g, ks[0], ks[1] - 22, 1, 22, BRASS);
    ellO(g, ks[0] - 5, ks[1] - 26, 4, 3, BRASS); ellO(g, ks[0] + 5, ks[1] - 26, 4, 3, BRASS); ell(g, ks[0] - 6, ks[1] - 27, 1.5, 1, BRASSH); ell(g, ks[0] + 4, ks[1] - 27, 1.5, 1, BRASSH);
    var sdR = { x: ks[0] - 14, y: ks[1] - 32, w: 28, h: 40 };
    add({ id: 'winding-stand', x: sdR.x, y: sdR.y, w: sdR.w, h: sdR.h, texts: ['Pell\'s winding stand. He sleeps here standing up, with his key in the crank, and is wound a little each hour by the floor gear. "Like a cup of tea," he says, "for the spring."', 'A brass plate on the stand: "C. PELL. PLEASE WIND GENTLY. CLOCKWISE. HE IS TICKLISH ANTI-CLOCKWISE."'] });
    var CR = OB_CRATES; shadowAt(g, (CR.x0 + CR.x1) / 2, (CR.y0 + CR.y1) / 2, 14, 7, 0.3);
    box(g, CR.x0, CR.y0, CR.x1, CR.y1, 0, 14, '#c49a62', '#a87a4a', '#7a5030'); box(g, CR.x0 + 0.15, CR.y0 + 0.15, CR.x1 - 0.2, CR.y1 - 0.2, 14, 24, '#d0a870', '#b08050', '#86583a');
    var ct = P((CR.x0 + CR.x1) / 2, CR.y1, 7); R(g, ct[0] - 6, ct[1] - 3, 12, 5, '#e8d8a8'); R(g, ct[0] - 5, ct[1] - 2, 10, 1, '#6a4a2a');
    var cg = P(CR.x0 + 0.4, CR.y0 + 0.5, 24); for (k = 0; k < 3; k++) { ellO(g, cg[0] + k * 5 - 4, cg[1] - 2 - k, 3, 1.6, k === 1 ? COPPER : BRASS); px(g, cg[0] + k * 5 - 4, cg[1] - 2 - k, OUT); }
    var crR = { x: P(CR.x0, CR.y1, 0)[0], y: P(CR.x1, CR.y0, 26)[1], w: P(CR.x1, CR.y0, 0)[0] - P(CR.x0, CR.y1, 0)[0], h: P(CR.x0, CR.y1, 0)[1] - P(CR.x1, CR.y0, 26)[1] };
    add({ id: 'crates', x: crR.x, y: crR.y, w: crR.w, h: crR.h, texts: ['Crates of SPARE COGS, SPARE SPRINGS and, on the bottom, SPARE TUESDAYS (EMPTY).', 'A crate of cogs sorted by size, then by temperament. The grumpy ones are at the bottom. They prefer it.'] });
    var OL = OB_OIL; [[OL.x0 + 0.25, OL.y0 + 0.3, 0.24, '#a8323a'], [OL.x0 + 0.6, OL.y0 + 0.55, 0.22, '#3a6a8a']].forEach(function (d) { shadowAt(g, d[0], d[1], 8, 4, 0.3); cylinder(g, d[0], d[1], d[2], 0, 18, { hi: mix(d[3], '#ffffff', 0.35), mid: d[3], lo: mix(d[3], '#000000', 0.3), dk: mix(d[3], '#000000', 0.5), top: mix(d[3], '#000000', 0.15) }); });
    var olR = { x: P(OL.x0, OL.y1, 0)[0], y: P(OL.x1, OL.y0, 24)[1], w: P(OL.x1, OL.y0, 0)[0] - P(OL.x0, OL.y1, 0)[0], h: 30 };
    add({ id: 'oil', x: olR.x, y: olR.y, w: olR.w, h: olR.h, texts: ['Oil drums. One says "FINE". One says "EXTRA FINE". One, hidden behind, says "FOR BIRTHDAYS".'] });
    // ---- wall lamps (the room is lamp-lit at night)
    function lamp(wall, u, v) {
      var p = wp(wall, u, v), x = Math.round(p[0]), y = Math.round(p[1]);
      R(g, x - 4, y + 5, 9, 3, OUT); R(g, x - 3, y + 5, 7, 2, BRASS); R(g, x - 1, y + 8, 3, 6, OUT); R(g, x, y + 8, 1, 6, BRASS);
      ellO(g, x, y, 4, 4, '#f6b850'); ell(g, x, y, 3, 3, '#ffe08a'); R(g, x - 1, y - 2, 2, 2, '#fff8d0'); R(g, x - 3, y - 5, 7, 2, OUT); R(g, x - 2, y - 5, 5, 1, BRASS);
      art.flames.push([x, y - 1]); halo(gg, x, y - 1, 40, '#ffb050', 0.42); halo(gg, x, y, 14, '#ffe090', 0.35);
      return [x, y];
    }
    art.lamps = [lamp('R', 66, 40), lamp('L', 84, 84), lamp('R', 150, 104)];
    // ---- hit regions: doors (stop + fn; they are keep-clear zones), bells, wall gears
    var hr = wallRect('L', HATCH.u0 - 3, HATCH.u0 + HATCH.w + 3, 0, HATCH.h + 4);
    art.statics.unshift({ id: 'hatch-vault', x: hr.x, y: hr.y, w: hr.w, h: hr.h, stop: true, fn: function (sc) { leaveTo(sc, 'dungeon-clock', 'The round hatch back to the Clockwork Vault. It is stuck. It is never stuck. It is sulking.'); } });
    add({ x: vp.x, y: vp.y, w: vp.w, h: vp.h, text: '"VAULT". Back through the hatch to the Clockwork Vault, where Tickwick will want to know if you wiped your feet.' });
    art.bdoorR = wallRect('R', BDOOR.u0 - 2, BDOOR.u0 + BDOOR.w + 2, 0, BDOOR.h + 4);
    art.statics.unshift({ id: 'bell-door', x: art.bdoorR.x, y: art.bdoorR.y, w: art.bdoorR.w, h: art.bdoorR.h, stop: true, fn: function (sc) { bellDoorClick(sc); } });
    add({ x: bp.x, y: bp.y, w: bp.w, h: bp.h, texts: ['"BELL DOOR. RING TO ENTER." Smaller: "IN THE RIGHT ORDER. THE JOURNAL KNOWS."'] });
    var wgR = wallRect('R', 8, 74, 32, 120);
    add({ id: 'wall-cogs', x: wgR.x, y: wgR.y, w: wgR.w, h: wgR.h, texts: ['The great wall cogs turn slowly, meshing tooth by tooth. The big one goes round once an hour. The little one goes round once a "just a minute".', 'One of the cogs has a tooth missing. It has learned to live with it, and is, if anything, more interesting for it.', 'The cogs drive nothing in particular. Pell says they drive "the general mood of the place". The mood is good.'] });
    add({ id: 'tea-in', x: tsp.x - 2, y: tsp.y - 2, w: tsp.w + 4, h: tsp.h + 4, text: '"TEA IN". A dial beside it reads TEA PRESSURE: "JUST RIGHT". It has never read anything else.' });
    var pipR = wallRect('L', 4, 42, 30, 128);
    add({ id: 'pipes', x: pipR.x, y: pipR.y, w: pipR.w, h: pipR.h, texts: ['Three copper steam pipes run up from the boiler to three whistles. They toot when the pressure is up. The third whistle is a semitone flat and knows it.', 'Toot! Toot! Tooo... The third whistle trails off apologetically.'], fn: function (sc) { if (sc.gw) sc.gw.toot = 0; } });
    var gaR = { x: P(FGEAR.x - FGEAR.r, FGEAR.y + FGEAR.r, 0)[0] - 4, y: P(FGEAR.x + FGEAR.r, FGEAR.y - FGEAR.r, 0)[1] - 4, w: 70, h: 34 };
    add({ id: 'floor-gear', x: gaR.x, y: gaR.y, w: gaR.w, h: gaR.h, texts: ['A great gear set into the floor, turning slowly. You can stand on it. You go round, very slightly. It is surprisingly relaxing.', 'The floor gear winds Pell\'s stand overnight, through a long shaft under the floor. It hums while it works.'] });
    L.finishKit(K);
    ART_G = art;
    return art;
  }
  function overlaysGearworks() {
    var G = L.G(), out = {};
    ['day', 'dusk', 'night'].forEach(function (kind) {
      var W = wallCanvas('R'), sky = kind === 'day' ? ['#9ad0f6', '#e0f2ff'] : kind === 'dusk' ? ['#7a5aa8', '#f6a47c'] : ['#141236', '#2a2560'];
      for (var v = 119; v < 133; v++) W.F(123, v, 30, 1, mix(sky[1], sky[0], (v - 119) / 14));
      for (var u = 125; u < 153; u += 4) W.F(u, 119, 1, 14, '#2a2018');
      W.F(123, 125, 30, 1, '#2a2018');
      var Lc = mk(G.RW, G.RH); shearOnto(Lc.g, 'R', W.c.c); out[kind] = Lc.c;
    });
    out.door = mk(G.RW, G.RH).c;
    var S = mk(G.RW, G.RH), a = wp('R', 124, 120), b = wp('R', 152, 120);
    poly(S.g, [a, b, P(8.6, 2.6, 0), P(6.9, 2.9, 0)], 'rgba(255,236,190,0.22)'); poly(S.g, [[a[0] + 6, a[1] + 3], [b[0] - 6, b[1] + 3], P(8.2, 2.4, 0), P(7.3, 2.6, 0)], 'rgba(255,244,210,0.12)');
    out.shaft = S.c;
    return out;
  }
  function leaveTo(sc, key, soft) {
    if (sc.gwLeaving) return; sc.gwLeaving = true;
    if (sc.ambOff) sc.ambOff();
    if (!goRoom(sc, [key], soft)) sc.gwLeaving = false;
  }

  // ---- the Bell Door puzzle
  var WRONG_LINES = ['CLANK. The bells look at each other, embarrassed, and settle back to the start.', 'Clunk-a-clank. The Bell Door rattles its brass and politely forgets the last few rings.', 'KLONG. A small sign drops from the beam: "NOT IN THAT ORDER, DEAR." It winds itself back up.'];
  var DOOR_SHUT = ['The Bell Door. Shut, with a brass bell for a handle. "RING TO ENTER. IN THE RIGHT ORDER." The Journal, apparently, knows the order.', 'The Bell Door hums a little. It is waiting to be rung for, properly, like a butler.'];
  var BELL_IDLE = { great: ['The great bell. It has a very deep voice and uses it sparingly.'], small: ['The small bell. It is very excited to be asked.'], middle: ['The middle bell. Not the biggest, not the smallest. It does a lot of the organising.'] };
  function pullBell(sc, idx) {
    var gw = sc.gw, b = BELLS[idx], bs = gw.bells[idx];
    bs.swing = 900; L.sfx('click'); cue('bell');
    var tp = bs.im; sc.say(b.ring, tp.x, tp.y - 4, 'parch');
    if (ST.solved) { if (Math.random() < 0.5) sc.say(pick(BELL_IDLE[b.id]), tp.x, tp.y + 22, 'parch'); return; }
    ST.pulls++; ST.seq.push(b.id);
    var ok = true; for (var i = 0; i < ST.seq.length; i++) if (ST.seq[i] !== ORDER[i]) ok = false;
    if (!ok) {
      ST.seq = []; ST.wrong++;
      setTimeout(function () { if (sc.gw === gw && !sc.closing) sc.say(pick(WRONG_LINES), wp('R', 96, 100)[0], wp('R', 96, 100)[1], 'parch'); }, 450);
      if (ST.wrong >= 3 && !gw.hinted && gw.pell && gw.pell.mode !== 'sleep' && gw.pell.mode !== 'down') { gw.hinted = true; gw.pell.hintT = 1400; }
      return;
    }
    if (ST.seq.length === ORDER.length) {
      ST.solved = true; writeSolved(true); ST.seq = [];
      gw.door.openT = 1; L.sfx('egg');
      var dc = wp('R', BDOOR.u0 + BDOOR.w / 2, BDOOR.h / 2);
      setTimeout(function () { if (sc.gw === gw && !sc.closing) { sc.say('Dang, ting, DONNNG. The three notes hang in the air and agree with each other. The Bell Door swings slowly open onto golden light.', dc[0], dc[1] - 30, 'parch'); sc.sparkBurst(dc[0], dc[1]); } }, 500);
    }
  }
  function bellDoorClick(sc) {
    var gw = sc.gw, r = sc.art.bdoorR;
    if (ST.solved && gw && gw.door.k > 0.85) { leaveTo(sc, 'stopped-clocks', 'Beyond the Bell Door: a golden hall, and a sound like a great many clocks holding their breath.'); return; }
    sc.say(pick(DOOR_SHUT), r.x + r.w / 2, r.y - 2, 'parch');
  }

  // ---- Pell: a small walker on a spot graph (custom sprite, like Tickwick in the vault)
  var PSPOTS = {
    hub: { x: 2.7, y: 4.2 }, mid: { x: 4.4, y: 3.0 }, east: { x: 7.0, y: 5.0 },
    bench: { x: 1.5, y: 3.8, face: 'left', act: 'Tinkering with a clockwork robin at his bench', work: true, wait: [8000, 14000] },
    boiler: { x: 2.0, y: 2.15, face: 'left', act: 'Checking Margery the boiler\'s gauge (and asking how she is)', work: true, wait: [6000, 9000] },
    belt: { x: 3.7, y: 2.2, face: 'right', act: 'Straightening the teacups on the conveyor', wait: [6000, 10000] },
    gear: { x: 4.6, y: 5.25, face: 'right', act: 'Oiling the great floor gear', work: true, wait: [6000, 9000] },
    rest: { x: 8.4, y: 6.2, face: 'right', act: 'Asleep standing up at his winding stand', wait: [9000, 14000] },
    look: { x: 6.3, y: 2.4, face: 'right', act: 'Admiring the bells. He polishes them on Sundays', wait: [5000, 8000] }
  };
  var PEDGES = (function () {
    var e = { hub: ['bench', 'boiler', 'mid', 'gear'], mid: ['belt', 'look', 'east', 'gear'], east: ['rest', 'look', 'gear'] }, o = {}, k;
    for (k in e) e[k].forEach(function (n) { (o[k] = o[k] || []).push(n); (o[n] = o[n] || []).push(k); });
    return o;
  })();
  function proute(a, b) {
    var prev = {}, q = [a], seen = {}; seen[a] = 1;
    while (q.length) { var n = q.shift(); if (n === b) break; (PEDGES[n] || []).forEach(function (m) { if (!seen[m]) { seen[m] = 1; prev[m] = n; q.push(m); } }); }
    var out = [b]; while (out[0] !== a && prev[out[0]]) out.unshift(prev[out[0]]); return out.slice(1);
  }
  function pellAwake(t) { return t >= 0.24 && t < 0.84; }
  var PELL = { id: 'cogsworthy-pell', name: 'Cogsworthy Pell', role: 'Tinkerer of the Gearworks' };
  var PELL_LINES = {
    click: ['Cogsworthy Pell, at your service. Do mind the conveyor; the cups are very trusting.', 'Good day! Or evening. Or Tuesday. Down here one rather loses track, which is ironic, given the clocks.', 'Oh! A visitor. How lovely. May I offer you a cup of tea? It is on a conveyor. You will have to be quick.', 'I keep the Gearworks ticking, and the Gearworks keeps me ticking. It is a very good arrangement.'],
    bench: ['Steady... steady... there. A robin that will never need feeding. It will, however, need oiling.', 'Now where did I put the left wing? Ah. On my head. Thank you.'],
    boiler: ['How are we today, Margery? Splendid. Splendid. Do not overdo it.', 'Plenty of steam, plenty of tea. All is well with the world.'],
    belt: ['One, two, three, four, Squeak, six. All present and correct.', 'Squeak! Hands inside the cup, please.'],
    gear: ['A drop of oil for the old girl. There. Hear that hum? That is gratitude.'],
    look: ['The bells. Beautiful, are they not? They will only ring in the right order. Terribly principled.'],
    rest: ['Mmm... five more turns...'],
    wind: ['Oh! Thank you. Thank you so much. How very kind. I was only... resting... my... ah, no, I am quite well now. Thank you!', 'Wound! Marvellous! I do apologise. I bowed rather too politely there. It happens. Thank you, thank you.'],
    bow: ['A pleasure, truly, a great ple... a pleas... a... plea...', 'Allow me to bow, as is only prop... proper... pro...'],
    hint: ['If I may: it is in your Journal, I believe. The middle one likes to go first. Then the little one. And the big one, who always has the last word.', 'May I offer a small hint? Middle, little, large. Like a good breakfast. In that order.'],
    sleepClick: ['Zzz... (He is asleep standing up, ticking very softly. Somebody has tucked a blanket over his hat.)', 'Pell murmurs: "...the cups... mind the cups..." and ticks back to sleep.']
  };
  function pellStep(sc, gw, dt, t) {
    var p = gw.pell, awake = pellAwake(t);
    p.ft += dt; if (p.ft > 260) { p.ft = 0; p.f++; }
    p.clickT = Math.max(0, p.clickT - dt);
    if (p.clickT === 0) p.clicks = 0;
    if (p.hintT > 0) { p.hintT -= dt; if (p.hintT <= 0) { var hp = P(p.x, p.y, 0); sc.say(pick(PELL_LINES.hint), hp[0], hp[1] - 40, 'velda'); } }
    if (p.mode === 'bow') { p.modeT -= dt; if (p.modeT <= 0) { p.mode = 'down'; p.modeT = 26000; } }
    else if (p.mode === 'down') { p.modeT -= dt; if (p.modeT <= 0) pellResume(p, 3000); }
    else if (p.mode === 'woken') { p.modeT -= dt; if (p.modeT <= 0) pellResume(p, 2000); }
    else if (!awake && p.mode !== 'walk' && p.at !== 'rest') { p.path = proute(p.at, 'rest'); if (p.path.length) p.mode = 'walk'; else { p.at = 'rest'; p.x = PSPOTS.rest.x; p.y = PSPOTS.rest.y; p.mode = 'sleep'; } }
    else if (!awake && p.mode !== 'walk' && p.at === 'rest') { p.mode = 'sleep'; }
    else if (awake && p.mode === 'sleep') { p.mode = 'idle'; p.wait = 1500; var wp0 = P(p.x, p.y, 0); if (!sc.hush()) sc.say('*tick* Ah! Morning already. Kettle, conveyor, boiler, in that order.', wp0[0], wp0[1] - 40, 'velda'); }
    if (p.mode === 'walk' && p.hold > 0) { p.hold -= dt; }
    else if (p.mode === 'walk') {
      var to = PSPOTS[p.path[0]], dx = to.x - p.x, dy = to.y - p.y, d = Math.hypot(dx, dy), stp = 0.85 * dt / 1000;
      if (d <= stp) { p.x = to.x; p.y = to.y; p.at = p.path.shift(); if (!p.path.length) { var sp = PSPOTS[p.at]; p.mode = awake ? 'idle' : (p.at === 'rest' ? 'sleep' : 'idle'); p.wait = sp.wait ? sp.wait[0] + Math.random() * (sp.wait[1] - sp.wait[0]) : 2500; p.face = sp.face || p.face; p.act = sp.act || p.act; if (awake && Math.random() < 0.6 && PELL_LINES[p.at] && !sc.hush()) { var lp = P(p.x, p.y, 0); sc.say(pick(PELL_LINES[p.at]), lp[0], lp[1] - 40, 'velda'); } } }
      else { p.x += dx / d * stp; p.y += dy / d * stp; var sx = dx - dy; if (Math.abs(sx) > 0.05) p.face = sx > 0 ? 'right' : 'left'; }
    } else if (p.mode === 'idle' && awake) {
      p.wait -= dt;
      if (p.wait <= 0) {
        var opts = ['bench', 'boiler', 'belt', 'gear', 'look', 'bench'].filter(function (s) { return s !== p.at; }), nx = pick(opts);
        p.path = proute(p.at, nx); if (p.path.length) p.mode = 'walk'; else p.wait = 2000;
      }
    }
    // frame
    var fr = 0, sp2 = PSPOTS[p.at] || {};
    if (p.mode === 'walk') fr = p.hold > 0 ? (p.f % 4 === 3 ? 1 : 0) : 2 + (p.f & 1);
    else if (p.mode === 'bow') fr = 6;
    else if (p.mode === 'down') fr = 7;
    else if (p.mode === 'sleep') fr = 8;
    else if (p.mode === 'woken') fr = p.f & 1;
    else fr = sp2.work ? 4 + (p.f & 1) : (p.f % 4 === 3 ? 1 : 0);
    var pp = P(p.x, p.y, 0);
    p.im.setFrame('p' + fr).setPosition(Math.round(pp[0]), Math.round(pp[1] + 1)).setDepth(100 + (p.x + p.y) * 10).setFlipX(p.face === 'left');
    if (p.mode === 'sleep' || p.mode === 'down') { p.zT -= dt; if (p.zT <= 0) { p.zT = 3400; sc.puff(pp[0] + (p.face === 'left' ? -4 : 4), pp[1] - 32, 'gwi-zzz', -9, 2200, 5260); } }
    p.act = p.mode === 'sleep' ? PSPOTS.rest.act : p.mode === 'down' ? 'Wound down mid-bow (a gentle tap would wind him back up)' : p.mode === 'walk' ? 'Bustling across the Gearworks' : ((PSPOTS[p.at] && PSPOTS[p.at].act) || 'Tinkering');
    var spk = sc.sparks && sc.sparks['gear-pell-windup']; if (spk) spk.setPosition(Math.round(pp[0] - 10), Math.round(pp[1] - 26));
  }
  function pellClick(sc) {
    var gw = sc.gw, p = gw.pell, pp = P(p.x, p.y, 0), opts = L.S && L.S.opts;
    if (opts && typeof opts.onInfo === 'function') { try { opts.onInfo({ name: PELL.name, role: PELL.role, activity: p.act }); } catch (e) { /* optional */ } }
    if (p.mode === 'down') {
      p.mode = 'woken'; p.modeT = 2600; sc.sparkBurst(pp[0] - 8, pp[1] - 20); L.sfx('egg');
      sc.say(pick(PELL_LINES.wind), pp[0], pp[1] - 40, 'velda'); sc.findEgg('gear-pell-windup');
      return;
    }
    if (p.mode === 'sleep') { sc.say(pick(PELL_LINES.sleepClick), pp[0], pp[1] - 40, 'velda'); return; }
    if (p.mode === 'bow') return;
    p.clicks++; p.clickT = 7000;
    if (p.clicks >= 3) {
      p.clicks = 0; p.resume = p.mode === 'walk' ? p.path.slice() : []; p.mode = 'bow'; p.modeT = 1500; p.hold = 0; L.sfx('click');
      sc.say(pick(PELL_LINES.bow), pp[0], pp[1] - 40, 'velda');
      return;
    }
    if (p.mode === 'walk') p.hold = 3500;
    else p.wait = Math.max(p.wait, 3000);
    sc.say(pick(PELL_LINES.click), pp[0], pp[1] - 40, 'velda');
  }
  // after a bow / being wound: carry on along the path he was on, or stand and think
  function pellResume(p, wait) { if (p.resume && p.resume.length) { p.path = p.resume; p.resume = []; p.mode = 'walk'; p.hold = 0; } else { p.mode = 'idle'; p.wait = wait; } }
  var TB_LINES = ['A tick beetle. Its shell is a little clock face, always four minutes fast. It seems smug about it.', 'The tick beetle stops, checks its own back, tuts, and hurries on. It is late for something. It is always late for something, despite being early.', 'Tick, tick, tick. The beetle marches between the cogs like it owns them. It might.'];
  var MOUSE_LINES = 'One teacup on the conveyor carries a tiny clockwork mouse with a key in its back. It waves. It goes round. It waves again. It has done this since the Third Age and has never once been bored.';

  GW.Interior.addRoom({
    key: 'gearworks', geom: GEOM_G, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Gearworks', sub: 'Beyond the Mainspring Door', subClosed: 'Lamp-lit · the cogs turn slower at night',
    paint: paintGearworks, overlays: overlaysGearworks,
    closed: function (sc, t) { return !pellAwake(t); },
    extraPeople: function (t, sc) {
      var p = sc && sc.gw && sc.gw.pell;
      return [{ id: PELL.id, name: PELL.name, role: PELL.role, here: true, activity: p ? p.act : (pellAwake(t) ? 'Tinkering with the cogs' : PSPOTS.rest.act) }];
    },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-gearworks-', cr = L.crisp, i, t = L.timeNow();
      if (Object.prototype.hasOwnProperty.call(sc, 'applyLight')) delete sc.applyLight;   // the vault (and other rooms) override applyLight on the shared scene object; use the normal day/night light here
      var gw = sc.gw = { door: { k: ST.solved ? 1 : 0, openT: 0 }, gears: [], cups: [], bells: [], moths: [], toot: 5000 + Math.random() * 4000, beltT: 0 };
      sc.gwLeaving = false;
      // wall gears (sheared into the wall plane), turning in step with each other
      WGEARS.forEach(function (wg, j) {
        var sh = wallGearSheet(wg.u, wg.v, wg.r, wg.t, 6, wg.base, wg.dark), tx = cr(sc, T0 + 'wgear' + j, sh.c);
        for (var f = 0; f < 6; f++) if (!tx.has('g' + f)) tx.add('g' + f, 0, f * sh.w, 0, sh.w, sh.h);
        gw.gears.push({ im: A(sc.add.image(sh.x, sh.y, T0 + 'wgear' + j, 'g0').setOrigin(0, 0).setDepth(3)), n: 6, dir: wg.dir, t: wg.t });
      });
      var fg = floorGearSheet(FGEAR.r, 16, 6, { top: BRASS, side: BRASSD, hole: '#141018', hi: BRASSH }), ft = cr(sc, T0 + 'fgear', fg.c);
      for (i = 0; i < 6; i++) if (!ft.has('g' + i)) ft.add('g' + i, 0, i * fg.w, 0, fg.w, fg.h);
      var fp = P(FGEAR.x, FGEAR.y, 0);
      gw.fgear = A(sc.add.image(fp[0], fp[1], T0 + 'fgear', 'g0').setOrigin(0.5, 0.5).setDepth(4));
      // the Bell Door slab (its own layer; it slides up when the bells are rung right)
      if (!sc.textures.exists(T0 + 'bdoor')) {
        var W = wallCanvas('R'), d0 = BDOOR.u0, dw = BDOOR.w, dh = BDOOR.h, k, v;
        for (k = 0; k < dw; k++) {
          var tp = Math.round(archTop(dw, 0, dh, k));
          for (v = 0; v < tp; v++) {
            var c = ((k + v) % 9 === 0) ? '#6a3e22' : mix('#8a5a36', '#6a4026', (k % 9) / 14);
            if (k === 0 || k === dw - 1 || v === tp - 1) c = '#3a2010'; else if (k === Math.floor(dw / 2) || k === Math.floor(dw / 2) - 1) c = '#4a2a16';
            W.F(d0 + k, v, 1, 1, c);
          }
        }
        [12, 40, 62].forEach(function (vv) { W.F(d0 + 1, vv, dw - 2, 3, BRASSD); W.F(d0 + 1, vv + 2, dw - 2, 1, BRASSH); });
        for (k = -5; k <= 5; k++) { var bw = Math.round(2 + Math.abs(k) * 0.2); W.F(d0 + dw / 2 - (6 - Math.abs(k)), 30 + k, (6 - Math.abs(k)) * 2, 1, k > 3 ? BRASSD : BRASS); void bw; }
        W.F(d0 + dw / 2 - 1, 24, 2, 3, BRASSX); W.F(d0 + dw / 2 - 1, 35, 2, 2, BRASSX);
        var dl = layer(); shearOnto(dl.g, 'R', W.c.c); cr(sc, T0 + 'bdoor', dl.c);
      }
      gw.door.im = A(sc.add.image(0, 0, T0 + 'bdoor').setOrigin(0, 0).setDepth(5));
      if (ST.solved) gw.door.im.setAlpha(0).setY(-60);
      // bells
      BELLS.forEach(function (b, j) {
        var bs = bellSheet(b.s, b.tone), tx = cr(sc, T0 + 'bell' + j, bs.c);
        for (var f = 0; f < 3; f++) if (!tx.has('b' + f)) tx.add('b' + f, 0, f * bs.w, 0, bs.w, bs.h);
        var p = wp('R', b.u, b.v);
        var im = A(sc.add.image(p[0] + 1, p[1], T0 + 'bell' + j, 'b0').setOrigin(0.5, 0).setDepth(30));
        gw.bells.push({ im: im, swing: 0, w: bs.w, h: bs.h });
        sc.dyn.push(function (ax, ay) {
          var rp = wp('R', b.u, b.rope - 8);
          var inBell = ax > im.x - bs.w / 2 && ax < im.x + bs.w / 2 && ay > im.y && ay < im.y + bs.h;
          var inRope = ax > rp[0] - 3 && ax < rp[0] + 4 && ay > im.y + bs.h - 2 && ay < rp[1] + 2;
          if (inBell || inRope) return { kind: 'static', s: { x: im.x - 6, y: im.y - 4, w: 12, h: 4, kind: 'parch', stop: true, fn: function () { pullBell(sc, j); } } };
          return null;
        });
      });
      // teacups on the belt (one carries Squeak, the clockwork mouse)
      var cs = cr(sc, T0 + 'cups', cupSheet()); for (i = 0; i < 3; i++) if (!cs.has('c' + i)) cs.add('c' + i, 0, i * 10, 0, 10, 12);
      for (i = 0; i < 6; i++) gw.cups.push({ s: i / 6, mouse: i === 2, im: A(sc.add.image(0, 0, T0 + 'cups', i === 2 ? 'c1' : 'c0').setOrigin(0.5, 1).setDepth(100 + (3 + 1.12) * 10)) });
      sc.dyn.push(function (ax, ay) {
        var m = gw.cups[2].im; if (!m.visible || m.alpha < 0.5) return null;
        if (ax > m.x - 7 && ax < m.x + 7 && ay > m.y - 16 && ay < m.y + 2) return { kind: 'static', s: { x: m.x - 7, y: m.y - 16, w: 14, h: 4, egg: 'gear-teacup-conveyor', kind: 'parch', text: MOUSE_LINES } };
        return null;
      });
      // Pell
      var ps = cr(sc, T0 + 'pell', pellSheet()); for (i = 0; i < PN; i++) if (!ps.has('p' + i)) ps.add('p' + i, 0, i * PW, 0, PW, PH);
      var awake = pellAwake(t), st0 = awake ? pick(['bench', 'belt', 'boiler', 'gear']) : 'rest';
      gw.pell = { x: PSPOTS[st0].x, y: PSPOTS[st0].y, at: st0, path: [], mode: awake ? 'idle' : 'sleep', wait: 4000, f: 0, ft: 0, face: PSPOTS[st0].face || 'right', clicks: 0, clickT: 0, modeT: 0, hintT: 0, zT: 1500, act: '', hold: 0, resume: [] };
      gw.pell.im = A(sc.add.image(0, 0, T0 + 'pell', 'p0').setOrigin(0.5, 1).setDepth(150));
      sc.dyn.unshift(function (ax, ay) {
        var p = gw.pell, pp = P(p.x, p.y, 0);
        if (ax > pp[0] - 10 && ax < pp[0] + 10 && ay > pp[1] - 36 && ay < pp[1] + 2) return { kind: 'static', s: { x: pp[0] - 10, y: pp[1] - 40, w: 20, h: 6, kind: 'velda', stop: true, fn: function () { pellClick(sc); } } };
        return null;
      });
      // the tick beetle among the cogs, on the floor
      var bt = cr(sc, T0 + 'beetle', beetleSheet()); for (i = 0; i < 2; i++) if (!bt.has('b' + i)) bt.add('b' + i, 0, i * 16, 0, 16, 11);
      gw.beetle = { x: 6.6, y: 6.2, tx: 6.6, ty: 6.2, t: 1500, f: 0, ft: 0, im: A(sc.add.image(0, 0, T0 + 'beetle', 'b0').setOrigin(0.5, 1).setDepth(150)) };
      sc.dyn.push(function (ax, ay) {
        var im = gw.beetle.im; if (ax > im.x - 10 && ax < im.x + 10 && ay > im.y - 12 && ay < im.y + 3) return { kind: 'static', s: { x: im.x - 8, y: im.y - 14, w: 16, h: 4, kind: 'velda', stop: true, fn: function () { L.sight('tick-beetle'); gw.beetle.t = 2600; gw.beetle.tx = gw.beetle.x; gw.beetle.ty = gw.beetle.y; sc.say(pick(TB_LINES), im.x, im.y - 14, 'velda'); } } };
        return null;
      });
      ambOn(sc, 'gearworks');
      void art;
    },
    tick: function (sc, dt, t, time) {
      var gw = sc.gw, i; if (!gw) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      var night = L.nightOf(t).night, speed = 1 - 0.6 * night;
      gw.beltT += dt * speed;
      // gears: the big one sets the pace; meshing gears turn the other way, faster in proportion to their teeth
      gw.gears.forEach(function (gr) { var turns = gw.beltT / 1000 * 0.8, fr = Math.floor(turns * gr.n) % gr.n; if (gr.dir < 0) fr = gr.n - 1 - fr; gr.im.setFrame('g' + fr); });
      gw.fgear.setFrame('g' + (Math.floor(gw.beltT / 1000 * 1.2) % 6));
      // cups ride from TEA IN to CUPS OUT, fade at the end, come round again
      var B = OB_BELT, x0 = B.x0 + 0.55, x1 = B.x1 - 0.55, yb = (B.y0 + B.y1) / 2;
      gw.cups.forEach(function (c) {
        var s = (c.s + gw.beltT / 26000) % 1, x = x0 + (x1 - x0) * s, p = P(x, yb, B.z), a = s < 0.06 ? s / 0.06 : s > 0.94 ? (1 - s) / 0.06 : 1;
        c.im.setPosition(Math.round(p[0]), Math.round(p[1] + 1)).setAlpha(a).setDepth(100 + (x + yb) * 10);
        if (c.mouse) { var lap = Math.floor((c.s + gw.beltT / 26000)); c.im.setFrame(s > 0.45 && s < 0.6 ? 'c2' : 'c1'); var spk = sc.sparks && sc.sparks['gear-teacup-conveyor']; if (spk) spk.setPosition(Math.round(p[0] + 8), Math.round(p[1] - 14)).setVisible(a > 0.5); void lap; }
      });
      // bells swing when pulled
      gw.bells.forEach(function (b) { if (b.swing > 0) { b.swing -= dt; var ph = Math.floor((900 - b.swing) / 110); b.im.setFrame(b.swing <= 0 ? 'b0' : (ph % 2 ? 'b2' : 'b1')); } });
      // the Bell Door
      if (gw.door.openT > 0) { gw.door.k = Math.min(1, gw.door.k + dt / 1800); gw.door.im.setY(-gw.door.k * 60).setAlpha(1 - Math.max(0, (gw.door.k - 0.5) / 0.5)); if (gw.door.k >= 1) gw.door.openT = 0; }
      // steam whistles
      gw.toot -= dt * speed;
      if (gw.toot <= 0) {
        gw.toot = 7000 + Math.random() * 6000;
        [8, 20, 32].forEach(function (u, j) { var wpp = wp('L', u + 3, 130 - j * 6); for (var k = 0; k < 3; k++) sc.puff(wpp[0] + (Math.random() - 0.5) * 3, wpp[1] - k * 2, 'gwi-steam', -18, 1800 + k * 300, 5240); });
        if (Math.random() < 0.35 && !sc.hush()) { var tp = wp('L', 20, 128); sc.say(pick(['Toot!', 'Toot-toot!', 'Toot! Toot! Tooo... (the third whistle, a semitone flat)']), tp[0], tp[1] - 8, 'parch'); }
        L.sfx('click');
      }
      // Pell and the beetle
      pellStep(sc, gw, dt, t);
      var be = gw.beetle; be.t -= dt; be.ft += dt;
      var bd = Math.hypot(be.tx - be.x, be.ty - be.y);
      if (bd > 0.05) { var bs = 0.9 * dt / 1000; be.x += (be.tx - be.x) / bd * bs; be.y += (be.ty - be.y) / bd * bs; if (be.ft > 100) { be.ft = 0; be.f ^= 1; } be.im.setFlipX((be.tx - be.x) - (be.ty - be.y) < 0); }
      else if (be.t <= 0) { be.t = 2000 + Math.random() * 4000; var nt = beetleTarget(be.x, be.y); be.tx = nt[0]; be.ty = nt[1]; }
      var bp = P(be.x, be.y, 0); be.im.setFrame('b' + be.f).setPosition(Math.round(bp[0]), Math.round(bp[1] + 1)).setDepth(100 + (be.x + be.y) * 10);
      void time; void i;
    }
  });
  function blocked(x, y, m) {
    var ob = OBST.gearworks; for (var i = 0; i < ob.length; i++) { var o = ob[i]; if (o.kind === 'rect' ? (x > o.x0 - m && x < o.x1 + m && y > o.y0 - m && y < o.y1 + m) : Math.hypot(x - o.x, y - o.y) < o.r + m) return true; }
    return false;
  }
  function beetleTarget(x0, y0) {
    for (var k = 0; k < 20; k++) {
      var x = 2.2 + Math.random() * 7.2, y = 1.9 + Math.random() * 5.6, ok = !blocked(x, y, 0.3);
      for (var s = 1; ok && s <= 40; s++) if (blocked(x0 + (x - x0) * s / 40, y0 + (y - y0) * s / 40, 0.2)) ok = false;
      if (ok) return [x, y];
    }
    return [x0, y0];
  }

  // ================================================================== THE HALL OF STOPPED CLOCKS
  var GEOM_H = { nx: 10, ny: 7, wh: 128 };
  var HDOOR = { u0: 72, w: 26, h: 54 };                    // door back to the Gearworks (left wall, front)
  var RWIN = { u: 82, v: 96, r: 17 };                      // the round clock-window (right wall)
  var CUCKOO = { u0: 110, w: 22, v0: 56, h: 32 };          // the cuckoo clock (right wall)
  var OB_GREAT = { x0: 0.12, y0: 0.15, x1: 0.95, y1: 1.0 };    // the great longcase clock, where Madame Halt rests at night
  var OB_LC1 = { x0: 3.2, y0: 0.12, x1: 3.9, y1: 0.75 }, OB_LC2 = { x0: 9.05, y0: 0.12, x1: 9.75, y1: 0.75 }, OB_LC3 = { x0: 0.12, y0: 2.35, x1: 0.75, y1: 3.05 };
  var OB_PLINTH = { x0: 4.6, y0: 3.0, x1: 5.4, y1: 3.8 };
  var OB_TABLE = { x0: 8.3, y0: 4.85, x1: 8.95, y1: 5.5 };
  var OB_BENCHH = { x0: 2.5, y0: 5.25, x1: 3.9, y1: 5.7 };
  var HLAMPS = [['R', 24, 60], ['R', 96, 56], ['L', 62, 100]];
  // wall clocks: [wall, u, v, radius, hour, minute, label]
  var WCLOCKS = [
    ['R', 40, 54, 7, 4, 50, 'The moment the kettle boiled over. Everyone remembers where they were.'],
    ['R', 36, 90, 5, 9, 15, 'The last time anyone was exactly on time. Preserved for future generations.'],
    ['R', 56, 96, 4, 2, 30, 'The second before the cat pushed this clock off the mantelpiece. It knew. It looked right at us.'],
    ['R', 126, 104, 5, 11, 45, 'A quarter to "just five more minutes".'],
    ['R', 140, 104, 4, 6, 0, 'Six o\'clock, the instant the toast was perfect. Kept for science.'],
    ['R', 104, 38, 5, 10, 10, 'Ten past ten. Nobody knows why it stopped here. It just looks so happy.'],
    ['L', 24, 60, 6, 3, 20, 'The pause before a very good joke. Listen closely. It never arrives. That is the joke.'],
    ['L', 28, 100, 5, 7, 35, 'The moment the first snow began, one winter nobody wrote down.'],
    ['L', 42, 92, 4, 1, 5, 'The exact moment someone remembered where they left their keys. (In the door.)'],
    ['L', 58, 74, 7, 12, 0, 'Midnight, on the night the King tried to stay up for New Year. He did not make it. The clock stopped out of loyalty.']
  ];
  var ART_H = null;
  function hallWallPaint(F, D, len, lit, r2) {
    var WH = L.G().WH, u, v, i;
    // golden damask above, walnut wainscot below, a gilt rail between
    F(0, 0, len, WH, D('#c8a868'));
    for (v = 34; v < WH - 10; v += 12) for (u = ((v / 12) % 2) ? 6 : 0; u < len; u += 12) { F(u + 4, v + 4, 4, 4, D('#d8bc7c')); F(u + 5, v + 3, 2, 6, D('#d8bc7c')); F(u + 3, v + 5, 6, 2, D('#d8bc7c')); F(u + 5, v + 5, 2, 2, D('#e8d098')); }
    for (i = 0; i < len * WH / 30; i++) F(r2() * len | 0, 34 + (r2() * (WH - 44) | 0), 1, 1, D(r2() < 0.5 ? '#bc9c5c' : '#d4b474'));
    F(0, 0, len, 30, D('#5a3a26')); for (u = 2; u < len - 4; u += 18) { F(u, 4, 15, 20, D('#6e4a32')); F(u, 23, 15, 1, D('#8a6040')); F(u, 4, 1, 20, D('#8a6040')); F(u + 14, 4, 1, 20, D('#4a2c1c')); }
    F(0, 29, len, 4, D(GOLDD)); F(0, 32, len, 1, D(GOLDH)); F(0, 29, len, 1, D('#7a5a20'));
    F(0, WH - 10, len, 10, D('#5a3a26')); F(0, WH - 10, len, 2, D(GOLDD)); F(0, WH - 9, len, 1, D(GOLDH));
    // the wall clocks
    WCLOCKS.forEach(function (wc) {
      if ((wc[0] === 'R') !== !!lit) return;
      var cu = wc[1], cv = wc[2], r = wc[3], xx, yy;
      for (yy = -r - 2; yy <= r + 2; yy++) for (xx = -r - 2; xx <= r + 2; xx++) {
        var d = Math.sqrt(xx * xx + yy * yy); if (d > r + 1.5) continue;
        F(cu + xx, cv + yy, 1, 1, D(d > r + 0.5 ? '#5a3a1c' : d > r - 0.8 ? (xx - yy < 0 ? GOLDH : GOLDD) : IVORY));
      }
      for (i = 0; i < 12; i++) { var a = i * Math.PI / 6; if (r >= 5 || i % 3 === 0) F(Math.round(cu + Math.sin(a) * (r - 1.6)), Math.round(cv + Math.cos(a) * (r - 1.6)), 1, 1, D('#6a5a4a')); }
      var ha = (wc[4] % 12 + wc[5] / 60) * Math.PI / 6, ma = wc[5] * Math.PI / 30;
      for (i = 0; i <= r * 0.55; i += 0.5) F(Math.round(cu + Math.sin(ha) * i), Math.round(cv + Math.cos(ha) * i), 1, 1, D(OUT));
      for (i = 0; i <= r * 0.85; i += 0.5) F(Math.round(cu + Math.sin(ma) * i), Math.round(cv + Math.cos(ma) * i), 1, 1, D('#3a2a4a'));
      F(cu, cv, 1, 1, D(GOLDD));
      F(cu - 3, cv - r - 6, 7, 3, D(GOLDD)); F(cu - 2, cv - r - 5, 5, 1, D(IVORY));   // the little label
    });
    if (lit) {
      // the round clock-window: a gilt frame with twelve lead spokes (the glass is in the window overlays)
      var w = RWIN, xx2, yy2;
      for (yy2 = -w.r - 4; yy2 <= w.r + 4; yy2++) for (xx2 = -w.r - 4; xx2 <= w.r + 4; xx2++) { var d2 = Math.sqrt(xx2 * xx2 + yy2 * yy2); if (d2 > w.r + 3.5 || d2 <= w.r) continue; F(w.u + xx2, w.v + yy2, 1, 1, D(d2 > w.r + 2.5 ? '#5a3a1c' : (xx2 - yy2 < 0 ? GOLDH : GOLD))); }
      for (yy2 = -w.r; yy2 <= w.r; yy2++) for (xx2 = -w.r; xx2 <= w.r; xx2++) if (xx2 * xx2 + yy2 * yy2 <= w.r * w.r) F(w.u + xx2, w.v + yy2, 1, 1, D('#2a2560'));
      // the cuckoo clock: a carved house with a little door, a balcony and pine-cone weights
      var c0 = CUCKOO.u0, cw = CUCKOO.w, cv0 = CUCKOO.v0, ch = CUCKOO.h;
      F(c0, cv0, cw, ch - 6, D('#6a4026')); F(c0 + 1, cv0 + 1, cw - 2, ch - 8, D('#8a5a36'));
      for (i = 0; i < cw / 2 + 2; i++) { F(c0 - 2 + i, cv0 + ch - 6 + i, cw + 4 - i * 2, 1, D(i < 2 ? '#4a2a16' : '#5a3a20')); }
      for (yy2 = -5; yy2 <= 5; yy2++) for (xx2 = -5; xx2 <= 5; xx2++) if (xx2 * xx2 + yy2 * yy2 <= 26) F(c0 + cw / 2 + xx2, cv0 + 9 + yy2, 1, 1, D(xx2 * xx2 + yy2 * yy2 > 20 ? GOLDD : IVORY));
      F(c0 + cw / 2, cv0 + 9, 1, 4, D(OUT)); F(c0 + cw / 2, cv0 + 9, 3, 1, D(OUT));
      F(c0 + cw / 2 - 3, cv0 + 17, 6, 7, D('#2a1810')); F(c0 + cw / 2 + 2, cv0 + 17, 2, 7, D('#a87a4a'));    // the little door, open
      F(c0 + 2, cv0 + 15, cw - 4, 2, D('#5a3a20'));                                                     // the balcony
      [c0 + 5, c0 + cw - 6].forEach(function (pu) { F(pu, cv0 - 14, 1, 14, D('#8a8a8a')); F(pu - 1, cv0 - 20, 3, 6, D('#6a4a2a')); F(pu - 1, cv0 - 19, 1, 4, D('#8a6a3a')); });
      // the cuckoo, standing on the balcony with its picket sign
      var bu = c0 + cw / 2 + 6, bv = cv0 + 17;
      F(bu - 2, bv, 5, 5, D('#8a5a2a')); F(bu - 1, bv + 5, 3, 3, D('#8a5a2a')); F(bu + 1, bv + 6, 1, 1, D(OUT)); F(bu + 2, bv + 5, 2, 1, D('#f0a040'));
      F(bu - 6, bv + 2, 1, 12, D('#a87a4a')); F(bu - 11, bv + 9, 11, 7, D('#f4ecd2')); F(bu - 11, bv + 15, 11, 1, D('#a83a3a'));
      for (i = 0; i < 3; i++) F(bu - 10, bv + 13 - i * 2, 8 - i * 2, 1, D('#3a2a4a'));
    } else {
      // the door back to the Gearworks
      var h0 = HDOOR.u0, hw = HDOOR.w, hh = HDOOR.h;
      archF(F, h0 - 4, hw + 8, 0, hh + 5, D('#5a3a1c')); archF(F, h0 - 3, hw + 6, 0, hh + 4, D(GOLDD)); archF(F, h0 - 1, hw + 2, 0, hh + 1, D(GOLDH));
      archF(F, h0, hw, 0, hh, D('#6a4026'));
      for (i = h0 + 2; i < h0 + hw - 2; i += 4) F(i, 1, 1, hh - 6, D('#5a3420'));
      F(h0 + 2, 14, hw - 4, 2, D(GOLDD)); F(h0 + 2, 36, hw - 4, 2, D(GOLDD)); F(h0 + hw - 6, 24, 3, 4, D(GOLDH));
    }
    return null;
  }
  function paintHall() {
    L.setGeom(GEOM_H);
    if (ART_H && !ART_H._freed) return ART_H;
    var G = L.G(), i, k;
    var K = L.roomKit({ seed: 3131, noWindow: true, door: { none: true, u0: 400 }, wallPaint: hallWallPaint, postsR: [], postsL: [],
      planks: ['#b88a58', '#a47a4c', '#7e5636', '#5e3e28', '#d4a46e'],
      rug: function (ix, iy) {      // a round rug patterned like a clock face
        var dx = (ix - 5.0) / 2.3, dy = (iy - 4.4) / 2.3, d = Math.sqrt(dx * dx + dy * dy); if (d > 1) return null;
        if (d > 0.95) return '#3a2440'; if (d > 0.9) return GOLD;
        var a = Math.atan2(dy, dx), sec = (a / (Math.PI / 6) + 12.5) % 1;
        if (d > 0.74 && d < 0.86 && (sec < 0.12 || sec > 0.88)) return GOLDH;
        if (d > 0.7) return '#5a2a5a';
        return ((Math.floor(d * 6)) & 1) ? '#6a3466' : '#723a6e';
      } });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    // plaques
    var dp = plaqueAt(g, 'L', HDOOR.u0 + HDOOR.w / 2, HDOOR.h + 10, ['GEARWORKS'], GOLDH);
    plaqueAt(g, 'R', RWIN.u, RWIN.v + RWIN.r + 9, ['STOPPED CLOCKS'], '#f4ecd2', '#3a2440', GOLDD);
    // ---- longcase clocks: a tall cabinet, a face up top, a glass door with a still pendulum
    function longcase(o, h, faceH, wood, label) {
      shadowAt(g, (o.x0 + o.x1) / 2 + 0.1, (o.y0 + o.y1) / 2 + 0.1, 16, 7, 0.3);
      box(g, o.x0, o.y0, o.x1, o.y1, 0, h, wood[0], wood[1], wood[2]);
      box(g, o.x0 - 0.04, o.y0 - 0.04, o.x1 + 0.04, o.y1 + 0.04, h, h + 4, mix(wood[0], '#ffffff', 0.15), wood[1], wood[2]);
      // on the face that looks into the room (the +y side for right-wall clocks, +x for left-wall ones)
      var alongX = (o.y1 - o.y0) < (o.x1 - o.x0) || o.x0 > 0.5, f0 = alongX ? [o.x0 + 0.08, o.y1] : [o.x1, o.y1 - 0.08], f1 = alongX ? [o.x1 - 0.08, o.y1] : [o.x1, o.y0 + 0.08];
      var mid = [(f0[0] + f1[0]) / 2, (f0[1] + f1[1]) / 2], fc = P(mid[0], mid[1], h - faceH);
      ellO(g, fc[0], fc[1], 7, 7, IVORY); for (k = 0; k < 12; k++) { var a = k * Math.PI / 6; px(g, Math.round(fc[0] + Math.sin(a) * 5), Math.round(fc[1] - Math.cos(a) * 5), '#6a5a4a'); }
      var hh2 = (label.length * 7) % 12, ha = hh2 * Math.PI / 6; line(g, fc[0], fc[1], fc[0] + Math.round(Math.sin(ha) * 3), fc[1] - Math.round(Math.cos(ha) * 3), OUT); line(g, fc[0], fc[1], fc[0] + Math.round(Math.sin(ha * 2.3) * 5), fc[1] - Math.round(Math.cos(ha * 2.3) * 5), '#3a2a4a');
      var gl0 = P(f0[0], f0[1], 12), gl1 = P(f1[0], f1[1], 12), gl2 = P(f1[0], f1[1], h - faceH - 12), gl3 = P(f0[0], f0[1], h - faceH - 12);
      poly(g, [gl0, gl1, gl2, gl3], '#2a2236'); var pm = P(mid[0], mid[1], (h - faceH) / 2); line(g, pm[0], gl3[1] + 3, pm[0], pm[1] + 4, GOLDD); ellO(g, pm[0], pm[1] + 6, 3, 3, GOLD);
      line(g, gl0[0], gl0[1], gl3[0], gl3[1], GOLDD); line(g, gl1[0], gl1[1], gl2[0], gl2[1], GOLDD);
      var rr = { x: Math.min(P(o.x0, o.y1, 0)[0], P(o.x1, o.y1, 0)[0]) - 2, y: P(o.x1, o.y0, h + 6)[1], w: Math.abs(P(o.x1, o.y0, 0)[0] - P(o.x0, o.y1, 0)[0]) + 4, h: P(o.x0, o.y1, 0)[1] - P(o.x1, o.y0, h + 6)[1] };
      return rr;
    }
    var gR = longcase(OB_GREAT, 104, 16, ['#6a3a4a', '#5a2a3a', '#4a1e2e'], 'great');
    var gtop = P(0.55, 0.55, 110); R(g, gtop[0] - 3, gtop[1] - 6, 7, 6, GOLDD); R(g, gtop[0] - 1, gtop[1] - 9, 3, 3, GOLD); halo(gg, gtop[0], gtop[1] + 40, 26, '#c8b0ff', 0.3);
    add({ id: 'great-clock', x: gR.x, y: gR.y, w: gR.w, h: gR.h, texts: ['The great longcase clock. Madame Halt rests inside it at night. She says it is "like a hammock, but vertical, and with more ticking".', 'The tallest clock in the hall, stopped at "the very beginning". A note on the door: "PLEASE KNOCK. THEN WAIT. A MOMENT IS A LONG TIME, IN HERE."'] });
    var l1 = longcase(OB_LC1, 82, 12, ['#8a5a36', '#6a4026', '#5a3420'], 'lc1');
    add({ id: 'longcase-1', x: l1.x, y: l1.y, w: l1.w, h: l1.h, text: 'A walnut longcase clock, stopped at the moment its owner said "I will fix it later". Label: "LATER".' });
    var l2 = longcase(OB_LC2, 88, 12, ['#4a5a7a', '#3a4a6a', '#2a3a5a'], 'longcase two');
    add({ id: 'longcase-2', x: l2.x, y: l2.y, w: l2.w, h: l2.h, text: 'A blue longcase clock, stopped at the exact moment of the best nap ever taken. It looks very rested.' });
    var l3 = longcase(OB_LC3, 78, 12, ['#a87a4a', '#8a5a36', '#6a4026'], 'third one');
    add({ id: 'longcase-3', x: l3.x, y: l3.y, w: l3.w, h: l3.h, text: 'A pale oak clock, stopped at "almost there". Its label adds: "It was not, in fact, almost there."' });
    // ---- the wall clocks, each with its label
    WCLOCKS.forEach(function (wc) { var r = wallRect(wc[0], wc[1] - wc[3] - 2, wc[1] + wc[3] + 3, wc[2] - wc[3] - 7, wc[2] + wc[3] + 2); add({ id: 'wallclock', x: r.x, y: r.y, w: r.w, h: r.h, text: 'A brass label under the clock: "' + wc[6] + '"' }); });
    // ---- lamps (the cog moths flutter round them)
    art.lamps = HLAMPS.map(function (hl) {
      var p = wp(hl[0], hl[1], hl[2]), x = Math.round(p[0]), y = Math.round(p[1]);
      R(g, x - 4, y + 5, 9, 3, OUT); R(g, x - 3, y + 5, 7, 2, GOLD); R(g, x - 1, y + 8, 3, 6, OUT); R(g, x, y + 8, 1, 6, GOLD);
      ellO(g, x, y, 4, 4, '#f6c870'); ell(g, x, y, 3, 3, '#fff0b0'); R(g, x - 3, y - 5, 7, 2, OUT); R(g, x - 2, y - 5, 5, 1, GOLD);
      art.flames.push([x, y - 1]); halo(gg, x, y - 1, 44, '#ffc870', 0.42); halo(gg, x, y, 14, '#fff0b0', 0.35);
      return [x, y];
    });
    // a warm golden wash across the hall
    halo(gg, P(5, 3.5, 40)[0], P(5, 3.5, 40)[1], 90, '#ffd890', 0.12);
    // ---- the window, the cuckoo clock (an egg), the calendar clock (an egg)
    var wr = wallRect('R', RWIN.u - RWIN.r - 3, RWIN.u + RWIN.r + 3, RWIN.v - RWIN.r - 3, RWIN.v + RWIN.r + 3);
    add({ id: 'clock-window', x: wr.x, y: wr.y, w: wr.w, h: wr.h, texts: ['A round window shaped like a clock face. It looks out on the real sky, somehow, from very far underground. The hands are lead. They have never moved.', 'Through the clock-window, the sky goes on without the clocks. Madame Halt says that is "rather the point".'] });
    var cr0 = wallRect('R', CUCKOO.u0 - 6, CUCKOO.u0 + CUCKOO.w + 4, CUCKOO.v0 - 2, CUCKOO.v0 + CUCKOO.h + 2);
    art.statics.unshift({ id: 'cuckoo', egg: 'clocks-cuckoo-strike', x: cr0.x, y: cr0.y, w: cr0.w, h: cr0.h, kind: 'parch', text: 'A cuckoo clock. The cuckoo is standing outside its little door with a tiny picket sign: "FAIR HOURS FOR FAIR BIRDS." It refuses to cuckoo until negotiations are concluded.' });
    var cp = wp('R', CUCKOO.u0 + CUCKOO.w / 2 + 2, CUCKOO.v0 + 36); art.eggs['clocks-cuckoo-strike'] = { sx: cp[0] + 8, sy: cp[1] - 4 };
    // the calendar clock on a little round table, as a separate sprite (people pass behind and in front of it)
    var TB = layer(), tg = TB.g, T = OB_TABLE, tc = [(T.x0 + T.x1) / 2, (T.y0 + T.y1) / 2];
    shadowAt(tg, tc[0] + 0.05, tc[1] + 0.05, 12, 5, 0.3);
    var leg0 = P(tc[0], tc[1], 0), leg1 = P(tc[0], tc[1], 16); R(tg, leg0[0] - 1, leg1[1], 3, leg0[1] - leg1[1], WOODD); R(tg, leg0[0], leg1[1], 1, leg0[1] - leg1[1], WOOD); ell(tg, leg0[0], leg0[1], 6, 2, WOODD);
    ellO(tg, leg1[0], leg1[1], 11, 5.5, '#8a5a36'); ell(tg, leg1[0], leg1[1] - 1, 10, 4.5, '#a8784a'); ell(tg, leg1[0] - 3, leg1[1] - 2, 4, 1.5, '#c4945e');
    var cc = [leg1[0], leg1[1] - 2];
    // a brass carriage clock: a dial on top, two little calendar windows below that both say TUE
    R(tg, cc[0] - 9, cc[1] - 35, 19, 34, OUT); R(tg, cc[0] - 8, cc[1] - 34, 17, 32, GOLDD); R(tg, cc[0] - 8, cc[1] - 34, 17, 1, GOLDH); R(tg, cc[0] - 8, cc[1] - 34, 1, 32, GOLD);
    R(tg, cc[0] - 3, cc[1] - 38, 7, 3, OUT); R(tg, cc[0] - 2, cc[1] - 38, 5, 2, GOLD);
    ellO(tg, cc[0], cc[1] - 27, 5, 5, IVORY); line(tg, cc[0], cc[1] - 27, cc[0], cc[1] - 31, OUT); line(tg, cc[0], cc[1] - 27, cc[0] + 3, cc[1] - 26, OUT);
    var tue = plaqueCanvas(['TUE'], '#3a2a4a', IVORY, OUT); tg.drawImage(tue, cc[0] - 7, cc[1] - 20); tg.drawImage(tue, cc[0] - 7, cc[1] - 11);
    art.tableTex = TB.c;
    var tR = { x: cc[0] - 12, y: cc[1] - 40, w: 24, h: 44 };
    art.statics.unshift({ id: 'calendar-clock', egg: 'clocks-tuesday-twice', x: tR.x, y: tR.y, w: tR.w, h: tR.h, kind: 'parch', text: 'A calendar clock showing TUE ... TUE. The same Tuesday, twice. Its label: "The Tuesday that happened twice. Nobody noticed. That is the problem."' });
    art.eggs['clocks-tuesday-twice'] = { sx: cc[0] + 13, sy: cc[1] - 34 };
    // the pocket watch under a glass dome on a plinth (sprite)
    var PL = layer(), pg = PL.g, O = OB_PLINTH;
    shadowAt(pg, (O.x0 + O.x1) / 2 + 0.05, (O.y0 + O.y1) / 2 + 0.05, 16, 7, 0.3);
    box(pg, O.x0, O.y0, O.x1, O.y1, 0, 20, '#e8dcc0', '#c8b898', '#a89878'); box(pg, O.x0 - 0.05, O.y0 - 0.05, O.x1 + 0.05, O.y1 + 0.05, 20, 23, GOLD, GOLDD, '#8a6a20');
    var pc = P((O.x0 + O.x1) / 2, (O.y0 + O.y1) / 2, 23);
    ell(pg, pc[0], pc[1], 9, 4, '#5a2a5a'); ellO(pg, pc[0], pc[1] - 3, 4, 4, GOLD); ell(pg, pc[0], pc[1] - 3, 3, 3, IVORY); R(pg, pc[0], pc[1] - 8, 1, 2, GOLD); line(pg, pc[0], pc[1] - 3, pc[0] + 1, pc[1] - 5, OUT);
    pg.fillStyle = 'rgba(200,230,255,0.22)'; for (var dy = 0; dy < 16; dy++) { var hw2 = Math.round(10 * Math.sqrt(1 - Math.pow(Math.max(0, dy - 6) / 10, 2))); pg.fillRect(pc[0] - hw2, pc[1] - 2 - dy, hw2 * 2, 1); }
    R(pg, pc[0] - 6, pc[1] - 14, 2, 6, 'rgba(255,255,255,0.6)'); ell(pg, pc[0], pc[1] - 1, 10, 2, 'rgba(255,255,255,0.25)');
    art.plinthTex = PL.c;
    var plR = { x: P(O.x0, O.y1, 0)[0], y: pc[1] - 20, w: P(O.x1, O.y0, 0)[0] - P(O.x0, O.y1, 0)[0], h: P(O.x0, O.y1, 0)[1] - pc[1] + 20 };
    add({ id: 'pocket-watch', x: plR.x, y: plR.y, w: plR.w, h: plR.h, texts: ['Under the glass dome: a pocket watch, stopped at the exact moment it was finally on time. Once. The hall keeps it as a curiosity.', 'A plaque on the plinth: "THE PUNCTUAL WATCH. RIGHT TWICE A DAY, LIKE ALL OF US, BUT IT MEANT IT."'] });
    // a velvet bench (sprite)
    var BN = layer(), bgc = BN.g, BQ = OB_BENCHH;
    shadowAt(bgc, (BQ.x0 + BQ.x1) / 2, (BQ.y0 + BQ.y1) / 2 + 0.05, 22, 5, 0.28);
    [[BQ.x0 + 0.08, BQ.y1 - 0.05], [BQ.x1 - 0.08, BQ.y1 - 0.05], [BQ.x1 - 0.08, BQ.y0 + 0.05]].forEach(function (f) { var a = P(f[0], f[1], 0), b = P(f[0], f[1], 9); R(bgc, a[0] - 1, b[1], 2, a[1] - b[1], GOLDD); });
    box(bgc, BQ.x0, BQ.y0, BQ.x1, BQ.y1, 8, 13, '#8a3a6a', '#6a2a5a', '#5a1e4a'); edgeTop(bgc, BQ.x0, BQ.y0, BQ.x1, BQ.y1, 13, '#a85a8a');
    art.benchTex = BN.c;
    var bnR = { x: P(BQ.x0, BQ.y1, 0)[0], y: P(BQ.x1, BQ.y0, 14)[1], w: P(BQ.x1, BQ.y0, 0)[0] - P(BQ.x0, BQ.y1, 0)[0], h: 18 };
    add({ id: 'bench', x: bnR.x, y: bnR.y, w: bnR.w, h: bnR.h, text: 'A velvet bench for sitting and listening to the clocks not ticking. It is the quietest seat in Griffinwood. Sit as long as you like. Nobody here is counting.' });
    // ---- the door back
    var hdr = wallRect('L', HDOOR.u0 - 3, HDOOR.u0 + HDOOR.w + 3, 0, HDOOR.h + 4);
    art.statics.unshift({ id: 'door-gearworks', x: hdr.x, y: hdr.y, w: hdr.w, h: hdr.h, stop: true, fn: function (sc) { leaveTo(sc, 'gearworks', 'The door back to the Gearworks. Through it, faintly: clinking teacups and somebody humming.'); } });
    add({ x: dp.x, y: dp.y, w: dp.w, h: dp.h, text: '"GEARWORKS". Back to the cogs, the cups and Mr Pell.' });
    L.finishKit(K);
    void G; void i;
    ART_H = art;
    return art;
  }
  function overlaysHall() {
    var G = L.G(), out = {}, w = RWIN;
    ['day', 'dusk', 'night'].forEach(function (kind) {
      var W = wallCanvas('R'), r = rng(kind === 'night' ? 41 : kind === 'dusk' ? 42 : 43), xx, yy;
      var sky = kind === 'day' ? ['#7ab8ee', '#d8eefc'] : kind === 'dusk' ? ['#5a4a92', '#f6a47c'] : ['#0e0c2e', '#2a2468'];
      for (yy = -w.r; yy <= w.r; yy++) for (xx = -w.r; xx <= w.r; xx++) {
        if (xx * xx + yy * yy > w.r * w.r) continue;
        var c = mix(sky[0], sky[1], (w.r - yy) / (2 * w.r));
        if (kind === 'night' && r() < 0.05) c = r() < 0.3 ? '#ffe9a0' : '#e8eefc';
        if (kind === 'day' && yy > 5 && yy < 8 && xx > -10 && xx < 2) c = '#ffffff';
        if (kind === 'dusk' && yy < -9 && Math.abs(xx + 4) < 5) c = '#ffcf8a';
        W.F(w.u + xx, w.v + yy, 1, 1, c);
      }
      if (kind === 'night') { for (yy = -3; yy <= 3; yy++) for (xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= 9) W.F(w.u + 7 + xx, w.v + 6 + yy, 1, 1, '#fff2c0'); }
      for (var k = 0; k < 12; k++) { var a = k * Math.PI / 6; for (var s = 2; s < w.r; s++) W.F(Math.round(w.u + Math.sin(a) * s), Math.round(w.v + Math.cos(a) * s), 1, 1, s > w.r - 3 ? GOLDD : '#3a2a40'); }
      for (s = 0; s < w.r - 5; s += 0.5) W.F(Math.round(w.u + Math.sin(0.6) * s), Math.round(w.v + Math.cos(0.6) * s), 1, 1, '#1a1222');
      for (s = 0; s < w.r - 8; s += 0.5) W.F(Math.round(w.u + Math.sin(3.4) * s), Math.round(w.v + Math.cos(3.4) * s), 1, 1, '#1a1222');
      var Lc = mk(G.RW, G.RH); shearOnto(Lc.g, 'R', W.c.c); out[kind] = Lc.c;
    });
    out.door = mk(G.RW, G.RH).c;
    var S = mk(G.RW, G.RH), a0 = wp('R', w.u - 12, w.v + 10), a1 = wp('R', w.u + 12, w.v - 10);
    poly(S.g, [a0, a1, P(6.6, 4.4, 0), P(4.6, 5.0, 0)], 'rgba(255,226,160,0.2)'); poly(S.g, [[a0[0] + 5, a0[1] + 4], [a1[0] - 5, a1[1] + 2], P(6.1, 4.3, 0), P(5.0, 4.6, 0)], 'rgba(255,240,200,0.12)');
    out.shaft = S.c;
    return out;
  }
  var ONDINE = L.prep({ key: 'ondine-halt', skin: 0xe6ecf6, hair: 0xe8d090, dress: 0x2e3c60, hem: 0xd8a23c, shawl: 0xd8a23c, apron: null, shoe: 0x2a2030, hennin: true, hat: 0xd8a23c, hat2: 0xf4ecd2, glasses: false, pin: 0xf6d878, sprig: 0x9ab8f0, eye: 0x2b1c30 });
  function hallPresent(t) { return t >= 0.23 && t < 0.86; }
  var HSPOTS = {
    door: { x: 1.4, y: 1.55, face: 'down' },
    h1: { x: 2.6, y: 2.6 }, h2: { x: 6.4, y: 2.5 }, h3: { x: 6.3, y: 4.65 },
    g1: { x: 3.55, y: 1.25, face: 'up', act: 'Dusting a clock that stopped at teatime... very... gently', wait: [8000, 13000] },
    win: { x: 5.2, y: 1.3, face: 'up', act: 'Gazing up at the clock-window, watching the sky move on without her', wait: [9000, 14000] },
    cuckoo: { x: 7.6, y: 1.35, face: 'up', act: 'Negotiating with the cuckoo. Talks are... ongoing', wait: [8000, 12000] },
    plinth: { x: 5.0, y: 4.55, face: 'up', act: 'Admiring the pocket watch that was on time, once', wait: [7000, 11000] },
    table: { x: 8.65, y: 6.15, face: 'up', act: 'Frowning, kindly, at the calendar clock that says Tuesday twice', wait: [6000, 9000] },
    lwall: { x: 1.35, y: 3.55, face: 'left', act: 'Reading the labels... one... by... one', wait: [8000, 12000] }
  };
  var HEDGES = (function () { var e = { door: ['h1'], h1: ['g1', 'lwall', 'h2', 'plinth'], h2: ['win', 'cuckoo', 'h3'], h3: ['plinth', 'table'] }, o = {}, k; for (k in e) e[k].forEach(function (n) { (o[k] = o[k] || []).push(n); (o[n] = o[n] || []).push(k); }); return o; })();
  var MOTH_LINES = ['A cog moth, ticking round the lamp. Its wings are tiny brass gears. It does not flap. It ticks.', 'The cog moth lands on the lamp, warms its little gears, and ticks off again, very pleased with itself.', 'Tick-tick-tick. A cog moth. It is drawn to the light, and also to the sound of anything being wound.'];

  GW.Interior.addRoom({
    key: 'stopped-clocks', geom: GEOM_H, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Hall of Stopped Clocks', sub: 'Every clock here kept one moment', subClosed: 'Moonlight on the clocks · Madame Halt is resting',
    paint: paintHall, overlays: overlaysHall,
    closed: function (sc, t) { return !hallPresent(t); },
    windowLine: function () { return 'The clock-window. The sky goes on.'; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-stopped-clocks-', cr = L.crisp, i;
      if (Object.prototype.hasOwnProperty.call(sc, 'applyLight')) delete sc.applyLight;
      sc.gwLeaving = false;
      cr(sc, T0 + 'table', art.tableTex); cr(sc, T0 + 'plinth', art.plinthTex); cr(sc, T0 + 'bench', art.benchTex);
      var tb = A(sc.add.image(0, 0, T0 + 'table').setOrigin(0, 0).setDepth(100 + (OB_TABLE.x0 + OB_TABLE.y0) * 10));
      var pl = A(sc.add.image(0, 0, T0 + 'plinth').setOrigin(0, 0).setDepth(100 + (OB_PLINTH.x0 + OB_PLINTH.y0) * 10));
      var bn = A(sc.add.image(0, 0, T0 + 'bench').setOrigin(0, 0).setDepth(100 + (OB_BENCHH.x0 + OB_BENCHH.y0) * 10));
      // (order matters to depthAt: the last box that applies wins, so the plinth, which Madame Halt walks behind, goes last)
      sc.boxes = [{ x0: OB_BENCHH.x0, y0: OB_BENCHH.y0, x1: OB_BENCHH.x1, y1: OB_BENCHH.y1, img: bn }, { x0: OB_TABLE.x0, y0: OB_TABLE.y0, x1: OB_TABLE.x1, y1: OB_TABLE.y1, img: tb }, { x0: OB_PLINTH.x0, y0: OB_PLINTH.y0, x1: OB_PLINTH.x1, y1: OB_PLINTH.y1, img: pl }];
      // cog moths round the lamps
      var ms = cr(sc, T0 + 'moth', mothSheet()); for (i = 0; i < 2; i++) if (!ms.has('m' + i)) ms.add('m' + i, 0, i * 11, 0, 11, 9);
      sc.gw = { moths: [], motes: 0 };
      if (!sc.textures.exists(T0 + 'mote')) { var mt = mk(2, 2); R(mt.g, 0, 0, 2, 2, '#fff0c0'); cr(sc, T0 + 'mote', mt.c); }
      art.lamps.forEach(function (lp, j) {
        if (j === 2) return;
        var m = { lp: lp, ph: Math.random() * 6, sp: 0.0016 + j * 0.0004, im: A(sc.add.image(lp[0], lp[1], T0 + 'moth', 'm0').setOrigin(0.5, 0.5).setDepth(5250)) };
        sc.gw.moths.push(m);
      });
      sc.dyn.push(function (ax, ay) {
        for (var k = 0; k < sc.gw.moths.length; k++) { var im = sc.gw.moths[k].im; if (ax > im.x - 8 && ax < im.x + 8 && ay > im.y - 7 && ay < im.y + 7) return { kind: 'static', s: { x: im.x - 6, y: im.y - 8, w: 12, h: 4, kind: 'velda', stop: true, fn: function () { L.sight('cog-moth'); sc.say(pick(MOTH_LINES), im.x, im.y - 8, 'velda'); } } }; }
        return null;
      });
      ambOn(sc, 'stopped-clocks');
    },
    after: function (sc) { sc.people.forEach(function (v) { if (v.away) v.act = v.pd.awayAct; }); },
    tick: function (sc, dt, t, time) {
      var gw = sc.gw; if (!gw) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      gw.moths.forEach(function (m) {
        m.ph += dt * m.sp; var x = m.lp[0] + Math.cos(m.ph) * 12 + Math.sin(m.ph * 2.3) * 3, y = m.lp[1] - 4 + Math.sin(m.ph * 1.7) * 6;
        m.im.setPosition(Math.round(x), Math.round(y)).setFrame('m' + (Math.floor(time / 90) & 1)).setFlipX(Math.sin(m.ph) > 0);
      });
      // dust motes drifting in the window light
      gw.motes -= dt; var night = L.nightOf(t).night;
      if (gw.motes <= 0) { gw.motes = 700; if (night < 0.5) { var mp = P(4.8 + Math.random() * 2, 3.6 + Math.random() * 1.2, 20 + Math.random() * 50); sc.puff(mp[0], mp[1], 'gwi-stopped-clocks-mote', -3, 3600, 5230); } }
    },
    people: [{
      name: 'Madame Ondine Halt', role: 'Curator of the Hall of Stopped Clocks', look: ONDINE, leaveAct: 'Gliding back to the great longcase clock', awayAct: 'Resting inside the great longcase clock, "between seconds"',
      present: hallPresent,
      start: function () { return pick(['win', 'g1', 'plinth', 'lwall']); },
      spots: HSPOTS, edges: HEDGES,
      next: function (at) { var o = [['win', 3], ['g1', 2], ['plinth', 2], ['cuckoo', 2], ['table', 2], ['lwall', 2]].filter(function (e) { return e[0] !== at; }), tot = 0; o.forEach(function (e) { tot += e[1]; }); var r = Math.random() * tot; for (var i = 0; i < o.length; i++) { r -= o[i][1]; if (r <= 0) return o[i][0]; } return o[0][0]; },
      doorFx: function (sc, v, dir) { var p = P(v.x, v.y, 0); sc.sparkBurst(p[0], p[1] - 20); void dir; },
      lines: {
        click: ['Welcome... to the Hall... of Stopped Clocks. Do take... your time. We have... rather a lot of it.', 'I am Ondine Halt. Curator. Each clock here... kept one moment... so the moment would not have to... keep itself.', 'Shh... listen. That is the sound... of every clock in this room... not ticking. Lovely, is it not?', 'You came through the Bell Door. Middle, small, great. Very good. Most people... try great first. Everyone... always tries great first.'],
        g1: ['This one stopped... at teatime. It has never... regretted it.', 'A little dust... is how a clock... remembers.'],
        win: ['The sky... goes on. That is its job. Ours... is to remember.', 'Look. A cloud. It will not... come back. That is why... we keep the clocks.'],
        cuckoo: ['We have offered... more seeds. The cuckoo... wants fewer hours. We are... at an impasse.', 'Please... madam cuckoo. One cuckoo. For the visitors... No? ...Very well.'],
        plinth: ['On time. Just once. We are... so proud of it.'],
        table: ['Tuesday... twice. Somebody... wound the Mainspring. Nobody... will admit it.'],
        lwall: ['"The pause before... a very good joke." ...I am still... waiting for it.'],
        arrive: ['*a soft chime* ...Good morning... or whichever moment... this is.'],
        leave: ['If you will excuse me... it is time... to stop. For a little while.']
      }
    }]
  });

  // ------------------------------------------------------------------ obstacles and door cells (for the headless lane checks)
  var OBST = {
    gearworks: [{ kind: 'circle', x: OB_BOILER.x, y: OB_BOILER.y, r: OB_BOILER.r }, { kind: 'rect', x0: OB_BELT.x0, y0: OB_BELT.y0, x1: OB_BELT.x1, y1: OB_BELT.y1 }, { kind: 'rect', x0: OB_BENCH.x0, y0: OB_BENCH.y0, x1: OB_BENCH.x1, y1: OB_BENCH.y1 },
      { kind: 'rect', x0: OB_STAND.x0, y0: OB_STAND.y0, x1: OB_STAND.x1, y1: OB_STAND.y1 }, { kind: 'rect', x0: OB_CRATES.x0, y0: OB_CRATES.y0, x1: OB_CRATES.x1, y1: OB_CRATES.y1 }, { kind: 'rect', x0: OB_OIL.x0, y0: OB_OIL.y0, x1: OB_OIL.x1, y1: OB_OIL.y1 }],
    'stopped-clocks': [OB_GREAT, OB_LC1, OB_LC2, OB_LC3, OB_PLINTH, OB_TABLE, OB_BENCHH].map(function (o) { return { kind: 'rect', x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1 }; })
  };
  var DOORS = { gearworks: [[0.1, (HATCH.u0 + HATCH.w / 2) / 16, 'L'], [(BDOOR.u0 + BDOOR.w / 2) / 16, 0.1, 'R']], 'stopped-clocks': [[0.1, (HDOOR.u0 + HDOOR.w / 2) / 16, 'L']] };
  GW.GearworksRooms = { KEYS: ['gearworks', 'stopped-clocks'], _obst: OBST, _doors: DOORS, _pell: { spots: PSPOTS, edges: PEDGES }, _hall: { spots: HSPOTS, edges: HEDGES } };

  // ------------------------------------------------------------------ eggs (labels are also in index.html's EGGS list)
  GW.Interior.EGGS.push(
    { id: 'gear-teacup-conveyor', room: 'gearworks', label: 'On the Gearworks teacup conveyor, one cup carries a tiny clockwork mouse, riding round and round. It waves every lap.' },
    { id: 'gear-pell-windup', room: 'gearworks', label: 'Cogsworthy Pell bowed so politely he wound right down mid-bow. You wound him back up. He thanked you. Twice. Then wound down again.' },
    { id: 'clocks-tuesday-twice', room: 'stopped-clocks', label: 'In the Hall of Stopped Clocks: a clock showing the same Tuesday twice. Its label: "The Tuesday that happened twice. Nobody noticed. That is the problem."' },
    { id: 'clocks-cuckoo-strike', room: 'stopped-clocks', label: 'A cuckoo clock whose cuckoo is on strike, holding a tiny picket sign: "FAIR HOURS FOR FAIR BIRDS."' }
  );
})();
