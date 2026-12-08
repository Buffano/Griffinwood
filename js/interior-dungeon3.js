/* Griffinwood Village - js/interior-dungeon3.js (v18)
 * DUNGEON LEVEL 3: THE CLOCKWORK VAULT, room 'dungeon-clock'. Reached through the brass-gear hatch in the floor of the level-2 vault
 * (js/interior-dungeon.js: GW.Interior.go('dungeon-clock')); the brass lift in the left wall goes back up (GW.Interior.go('dungeon-vault')).
 * Load after js/interior-dungeon.js (it borrows that file's drawing helpers through GW.Interior._dgn). No village zone (noZone).
 * What is here: a pit of slowly turning gears crossed by a brass bridge, a great pendulum in a wall alcove, a floor dial whose two hands you set by
 *   tapping them, a tall brass door (the Mainspring Door) that opens when the dial shows the right hour, TICKWICK the clockwork warden (a gentle
 *   automaton who dusts, waters a cog-fern and winds down every so often), and three clockwork creatures (Cog Beetle, Chime Wren, Sprocket Snail).
 * The puzzle: the hour is a Journal riddle (the riddle of 'clock-mainspring'): "lettuce at three ... a quarter past" = hour hand on III, minute hand
 *   on III (3:15). Solved state is saved in localStorage 'griffinwood-clock-v1'; GW.Clock.clear() (called from "Reset Easter eggs") relocks it.
 * Eggs (room 'dungeon-clock'): clock-lost-minutes, clock-pendulum-thought, clock-spare-hours, clock-cog-fern, clock-guardian-key (wind Tickwick),
 *   clock-mainspring (behind the Mainspring Door once the dial is right).
 * Sightings: GW.Interior.sight('cog-beetle' | 'chime-wren' | 'sprocket-snail').
 * Audio: asks GW.Audio.setRoomAmbience('clockwork') (ticking, whirring); fails soft when the key is unknown.
 * All art, characters and jokes are original; nods to other games live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib || !GW.Interior._dgn) return;
  var L = GW.Interior._lib, D = GW.Interior._dgn, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, IRON = C.IRON, cvs = D.cvs, ell = D.ell, ellO = D.ellO, outlinePoly = D.outlinePoly, box = D.box, shadowOn = D.shadowOn, wallBlit = D.wallBlit;
  var rectOf = D.rectOf, glow = D.glow, pick = D.pick, text = D.text, plank = D.plank, finishRoom = D.finishRoom, amb = D.amb, archTop = D.archTop, flatGear = D.flatGear;

  var GEOM = { nx: 12, ny: 9, wh: 112 };
  var CLK = [7.1, 5.0], DR = 2.15;                              // the floor dial: centre and radius (cells)
  var PIT = { x0: 0.9, x1: 3.3, y0: 2.5, y1: 8.5 };            // the gear pit along the left wall
  var BR = { x0: 0.25, x1: 4.15, y0: 6.05, y1: 7.95, z: 3 };   // the brass bridge from the lift to the floor
  var PEND = { ix: 4.6, iy: 0.3, zTop: 96 };                    // pendulum pivot (right wall alcove)
  var DOORU = 118, DOORW = 48, DOORH = 82;                      // the Mainspring Door (right wall, wall space)
  var LIFTU = 100;                                              // the lift door on the left wall (u0)
  var HATCHV = 64;                                              // v22: the Gearworks hatch, above the spring in the Mainspring alcove (v of its centre)
  var KX = 22.6, KY = 11.3;                                     // a floor radius r maps to an ellipse KX*r x KY*r on screen
  var BRASS = '#d8a23c', BRASSH = '#f6d878', BRASSD = '#a87020', BRASSX = '#6e4414', COPPER = '#c8683c', COPPERD = '#8a3c24', IVORY = '#f4ecd2';
  var KEY = 'griffinwood-clock-v1';

  // ------------------------------------------------------------------ the puzzle state (survives leaving the room)
  var ST = { hi: 9, mi: 6, solved: false, clicks: 0 };           // hour position 0..11 (0 = XII), minute position 0..11 (x5 minutes); starts at 9:30
  function readSolved() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function writeSolved(v) { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) { /* storage is optional */ } }
  ST.solved = readSolved(); if (ST.solved) { ST.hi = 3; ST.mi = 3; }
  var Clock = GW.Clock = {
    solved: function () { return !!ST.solved; },
    clear: function () { var was = ST.solved || readSolved(); writeSolved(false); ST.solved = false; ST.hi = 9; ST.mi = 6; ST.clicks = 0; return was; },
    _state: ST
  };

  // ------------------------------------------------------------------ small helpers
  function px(g, x, y, c) { R(g, x, y, 1, 1, c); }
  function ringPoly(cx, cy, r, z, n, rot) { var pts = [], k, a; for (k = 0; k < (n || 24); k++) { a = (rot || 0) + k * 2 * Math.PI / (n || 24); pts.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z || 0)); } return pts; }
  function dialPt(r, th, z) { var p = P(CLK[0], CLK[1], z || 0); return [p[0] + KX * r * Math.sin(th), p[1] - KY * r * Math.cos(th)]; }   // a point on the dial: radius r (cells), clock angle th
  function wallGear(Wd, cx, cy, r, teeth, rot, base) {         // a brass gear painted into wall space
    var xx, yy;
    for (yy = -r - 4; yy <= r + 4; yy++) for (xx = -r - 4; xx <= r + 4; xx++) {
      var d = Math.sqrt(xx * xx + yy * yy), a = Math.atan2(yy, xx) - (rot || 0), tooth = Math.sin(a * teeth) > 0.05 ? 3 : 0, rl = r + tooth;
      if (d > rl) continue;
      var col = base || BRASS;
      if (d > rl - 1.1) col = BRASSX;
      else if (d < r * 0.2) col = '#3a2a1c';
      else if (d < r * 0.34) col = BRASSD;
      else if (d > r * 0.42 && d < r - 4 && Math.abs(Math.sin(a * 2)) > 0.34) col = '#120e1a';
      else if (d > r - 4 && d <= r - 2.4) col = BRASSD;
      else if (xx + yy < -r * 0.5) col = BRASSH;
      else if (xx + yy > r * 0.6) col = BRASSD;
      Wd.F(Math.round(cx + xx), Math.round(cy + yy), 1, 1, Wd.D(col));
    }
  }

  // ------------------------------------------------------------------ floor: bronze-tinted flagstones, the gear pit, the dial
  function flagPx(ix, iy, x, y) {
    var sw = 1.5, sh = 1.1, row = Math.floor(iy / sh), off = (row & 1) ? sw * 0.5 : 0, col = Math.floor((ix + off) / sw), fu = (ix + off) / sw - col, fv = iy / sh - row;
    var pal = ['#6d6479', '#655c72', '#766c82', '#5d546a'], c = mix(pal[(row * 3 + col * 5) & 3], '#2c2438', (((row * 31 + col * 17) % 11) / 11) * 0.22);
    if (fu < 0.045 || fv < 0.06) return '#3a3046';
    if (fv > 0.9 || fu > 0.94) c = mix(c, '#3a3046', 0.3);
    if (fu < 0.14 && fv < 0.4) c = mix(c, '#fff0d0', 0.06);
    if (((x * 13 + y * 7) % 29) === 0) c = mix(c, '#241c30', 0.4);
    if (Math.min(ix, iy) < 0.6 && ((x * 7 + y * 11) % 9) < 2) c = mix(c, '#5a5a48', 0.25);
    return c;
  }
  function floorFn(ix, iy, x, y) {
    if (ix > PIT.x0 && ix < PIT.x1 && iy > PIT.y0 && iy < PIT.y1) return '#150f1c';
    var cop = 0.2;
    if (ix > PIT.x0 - cop && ix < PIT.x1 + cop && iy > PIT.y0 - cop && iy < PIT.y1 + cop) {      // the brass-capped lip of the pit
      var edge = Math.min(ix - (PIT.x0 - cop), PIT.x1 + cop - ix, iy - (PIT.y0 - cop), PIT.y1 + cop - iy);
      return edge < 0.05 ? '#5a3c18' : edge < 0.17 ? mix(BRASS, BRASSD, ((x + y) & 3) / 6) : '#7a6430';
    }
    var dx = ix - CLK[0], dy = iy - CLK[1], d = Math.sqrt(dx * dx + dy * dy);
    if (d < DR + 0.3) {
      var a = Math.atan2(dx - dy, -(dx + dy));                              // clock angle seen from above (0 = 12 o'clock, clockwise)
      if (d > DR + 0.14) return mix(BRASSD, BRASSX, ((x + y) & 3) / 8);       // outer brass step
      if (d > DR) return ((x + y) & 1) ? BRASS : BRASSH;                       // brass rim
      if (d > DR - 0.09) return '#4a3220';                                    // groove
      var ring = Math.floor(d / 0.52), c2 = (ring & 1) ? '#2e3c60' : '#34456c';
      if (Math.abs(((a / (Math.PI / 6)) % 1 + 1) % 1 - 0.5) > 0.47 && d > 0.45) c2 = mix(c2, '#8a9ac0', 0.5);      // the faint hour spokes
      if (((x * 7 + y * 11) % 23) === 0) c2 = mix(c2, '#c8d4f0', 0.6);                                              // a few stars in the enamel
      if (d < 0.34) c2 = '#d8a23c';
      return c2;
    }
    return flagPx(ix, iy, x, y);
  }

  // ------------------------------------------------------------------ walls: slate-violet bricks, brass bands and rivets
  function wallPaint(F, Dk, len, lit, r2) {
    var WH = L.G().WH, v, u, course, i, STN = ['#5e5874', '#565068', '#665f7e', '#4e4862', '#5b5571'];
    for (v = 0; v < WH; v += 10) {
      course = v / 10; u = -((course * 9) % 17);
      while (u < len) {
        var bw = 16 + ((course * 7 + Math.round(u) + 40) % 9), x0 = Math.max(0, u), ww = Math.min(bw, len - x0) - 1;
        var base = STN[(course * 3 + Math.round(u / 4) + 50) % 5], shade = v > WH - 26 ? (v - (WH - 26)) / 80 : 0, col = mix(base, '#1a1426', Math.min(0.55, shade + 0.05 * (course % 3)));
        if (ww > 0) {
          F(x0, v, ww, 9, Dk(col)); F(x0, v + 8, ww, 1, Dk(mix(col, '#12101e', 0.35))); F(x0, v, ww, 1, Dk(mix(col, '#ffffff', 0.1)));
          if (r2() < 0.3) F(x0 + 2 + (r2() * Math.max(1, ww - 6) | 0), v + 2 + (r2() * 4 | 0), 2, 1, Dk(mix(col, '#1a1426', 0.25)));
        }
        F(u + bw - 1, v, 1, 9, Dk('#2c2438')); u += bw;
      }
      F(0, v + 9, len, 1, Dk('#2c2438'));
    }
    for (i = 0; i < len / 16; i++) { var sx = r2() * len | 0, sl = 14 + (r2() * 30 | 0); F(sx, WH - 10 - sl, 1, sl, Dk('#3a3250')); }
    // brass bands: a broad one under the cap, a fine one low down, with rivets
    F(0, WH - 14, len, 6, Dk('#2a2036')); F(0, WH - 13, len, 4, Dk(BRASSD)); F(0, WH - 13, len, 1, Dk(BRASSH)); F(0, WH - 10, len, 1, Dk(BRASSX));
    for (i = 4; i < len; i += 12) F(i, WH - 12, 1, 1, Dk(BRASSH));
    F(0, 24, len, 3, Dk('#3a2e20')); F(0, 25, len, 1, Dk(BRASS)); F(0, 24, len, 1, Dk(BRASSX));
    F(0, 0, len, 5, Dk('#2a2238')); F(0, 5, len, 1, Dk('#4a4262'));
    F(0, WH - 9, len, 9, Dk('#322a44')); F(0, WH - 10, len, 1, Dk('#5a5274')); F(0, WH - 1, len, 1, Dk('#1e1a2c'));
  }
  function pillar(Wd, u, w) {
    var WH = L.G().WH;
    Wd.F(u, 5, w, WH - 14, Wd.D('#807896')); Wd.F(u, 5, 1, WH - 14, Wd.D('#a49cbc')); Wd.F(u + w - 1, 5, 1, WH - 14, Wd.D('#56506e'));
    Wd.F(u - 2, WH - 16, w + 4, 4, Wd.D(BRASS)); Wd.F(u - 2, WH - 16, w + 4, 1, Wd.D(BRASSH)); Wd.F(u - 2, 4, w + 4, 5, Wd.D(BRASSD)); Wd.F(u - 2, 8, w + 4, 1, Wd.D(BRASSX));
  }
  function liftDoor(WL, u0) {                                  // the brass lift (back up): a gated arch with a glowing shaft behind it
    var w = 24, F = WL.F, k, Dk = WL.D;
    for (k = -3; k < w + 3; k++) {
      var top = archTop({ w: w + 6, v0: 0, h: 52 }, k + 3), inner = (k >= 0 && k < w) ? Math.round(archTop({ w: w, v0: 0, h: 49 }, k)) : 0;
      F(u0 + k, inner, 1, Math.max(0, Math.round(top) - inner), Dk(k % 6 === 0 ? '#c8a050' : BRASS));
    }
    for (k = 0; k < w; k++) { var tp = Math.round(archTop({ w: w, v0: 0, h: 49 }, k)); for (var v = 0; v < tp; v++) F(u0 + k, v, 1, 1, Dk(mix('#1a1020', '#ffcf80', Math.pow(v / 49, 1.7) * 0.8))); }
    for (k = 2; k < w - 1; k += 4) F(u0 + k, 0, 1, Math.round(archTop({ w: w, v0: 0, h: 49 }, k)) - 1, Dk(BRASS));       // the gate's brass bars
    F(u0, 18, w, 2, Dk(BRASSD)); F(u0, 19, w, 1, Dk(BRASSH)); F(u0, 34, w, 2, Dk(BRASSD));
    F(u0 + 8, 54, 8, 5, Dk('#2a2036')); text(WL.cv || { fillRect: function () { } }, '', 0, 0, '#000');
  }

  function decor(WR, WL, arch) {
    var WH = L.G().WH, k;
    [0, 40, 108, 172].forEach(function (u) { pillar(WR, u, 4); });
    [0, 51, 92, 138].forEach(function (u) { pillar(WL, u, 4); });
    // ---- the pendulum alcove (right wall, u 46..102)
    arch(WR.F, 45, 58, 6, 98, WR.D('#8a7a60')); arch(WR.F, 48, 52, 8, 94, WR.D('#171220'));
    for (k = 0; k < 7; k++) WR.F(50 + k * 7, 10, 1, 80, WR.D('#241c30'));
    WR.F(51, 9, 46, 2, WR.D(BRASSD)); WR.F(72, 76, 3, 20, WR.D(BRASSX));
    wallGear(WR, 56, 28, 8, 9, 0.3, '#7a5a28'); wallGear(WR, 91, 52, 10, 11, 0.1, '#7a5a28');
    // ---- the Mainspring Door's alcove (right wall, u 118..166): an arch, a warm dark inside and the great spring
    arch(WR.F, DOORU - 3, DOORW + 6, 0, DOORH + 4, WR.D(BRASSD)); arch(WR.F, DOORU - 1, DOORW + 2, 0, DOORH + 2, WR.D('#2a1a12'));
    for (k = 0; k < DOORW; k++) { var tq = Math.round(archTop({ w: DOORW, v0: 0, h: DOORH }, k)); for (var vv = 0; vv < tq; vv++) WR.F(DOORU + k, vv, 1, 1, WR.D(mix('#120a10', '#7a4a1c', Math.max(0, 1 - Math.hypot(k - DOORW / 2, vv - 30) / 34) * 0.8))); }
    var scx = DOORU + DOORW / 2, scy = 30, sr;
    for (sr = 20; sr > 2; sr -= 1.5) for (k = 0; k < 90; k++) { var sa = k * Math.PI / 45, sx = scx + Math.cos(sa) * sr, sy = scy + Math.sin(sa) * sr; WR.F(Math.round(sx), Math.round(sy), 1, 1, WR.D(Math.round(sr / 1.5) & 1 ? '#f2c24a' : '#b0801e')); }
    for (k = 0; k < 40; k++) { var a2 = k * Math.PI / 20; WR.F(Math.round(scx + Math.cos(a2) * 21), Math.round(scy + Math.sin(a2) * 21), 1, 1, WR.D('#5a3a10')); }
    WR.F(scx - 2, scy - 2, 5, 5, WR.D('#3a2410')); WR.F(scx - 1, scy - 1, 3, 3, WR.D('#f6d878'));
    // v22: a small round brass hatch in the back of the alcove, above the spring (hidden by the door until the dial is right); it opens
    // on the Gearworks (js/interior-gearworks.js)
    var hcx = scx, hcy = HATCHV, hx2, hy2;
    for (hy2 = -11; hy2 <= 11; hy2++) for (hx2 = -11; hx2 <= 11; hx2++) {
      var hd = Math.sqrt(hx2 * hx2 + hy2 * hy2); if (hd > 10.5) continue;
      WR.F(hcx + hx2, hcy + hy2, 1, 1, WR.D(hd > 9.5 ? '#3a2410' : hd > 7.5 ? ((hx2 - hy2) < 0 ? BRASSH : BRASS) : hd > 6.6 ? BRASSX : mix('#ffd890', '#a8641c', hd / 7)));
    }
    for (k = 0; k < 8; k++) { var ha = k * Math.PI / 4; WR.F(Math.round(hcx + Math.cos(ha) * 8.5), Math.round(hcy + Math.sin(ha) * 8.5), 1, 1, WR.D(BRASSX)); }
    for (k = 0; k < 24; k++) { var ga = k * Math.PI / 12, gr = (k & 1) ? 3 : 4; WR.F(Math.round(hcx + Math.cos(ga) * gr), Math.round(hcy + Math.sin(ga) * gr), 1, 1, WR.D('#6a3c14')); }
    WR.F(hcx - 1, hcy - 1, 2, 2, WR.D('#6a3c14')); WR.F(hcx + 8, hcy - 2, 2, 4, WR.D(BRASSH));
    // ---- left wall: a great gear (not turning, deciding) and the brass lift
    wallGear(WL, 72, 56, 15, 12, 0.2, BRASS); wallGear(WL, 41, 80, 7, 8, 0.4, '#8a6428');
    liftDoor(WL, LIFTU);
  }

  // ------------------------------------------------------------------ sprites: gears, hands, pendulum, creatures, Tickwick
  function gearSheet(r, teeth, n, cols) {                       // n frames of a flat iso gear, turning through one tooth pitch
    var W = Math.ceil(r * KX * 2 * 1.08) + 8, H = Math.ceil(r * KY * 2 * 1.08) + 10, T = cvs(W * n, H), i;
    var cx = W / 2, cy = H / 2 - 1;
    for (i = 0; i < n; i++) {
      var sub = cvs(W, H), g = sub.g, rot = i * (2 * Math.PI / teeth) / n;
      var save = P; void save;
      // draw with the room's P (origin OX,OY) then re-centre: measure the offset of the origin
      var o = P(0, 0, 0), pts = [], m = teeth * 4, k, a, rad, lo;
      for (k = 0; k < m; k++) { a = rot + k * 2 * Math.PI / m; rad = (k & 3) === 1 || (k & 3) === 2 ? r : r * 0.82; var q = P(Math.cos(a) * rad, Math.sin(a) * rad, 0); pts.push([q[0] - o[0] + cx, q[1] - o[1] + cy]); }
      lo = pts.map(function (q) { return [q[0], q[1] + 3]; });
      outlinePoly(g, lo, cols.side); poly(g, lo, cols.side);
      outlinePoly(g, pts, cols.top); poly(g, pts, cols.top);
      var ring = [], ring2 = [], hb = [];
      for (k = 0; k < 20; k++) { a = k * Math.PI / 10; var q1 = P(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, 0), q2 = P(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46, 0); ring.push([q1[0] - o[0] + cx, q1[1] - o[1] + cy]); ring2.push([q2[0] - o[0] + cx, q2[1] - o[1] + cy]); }
      poly(g, ring, cols.side); poly(g, ring2, cols.hole);
      for (k = 0; k < 4; k++) { a = rot + k * Math.PI / 2; var s0 = P(0, 0, 0), s1 = P(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, 0); line(g, cx, cy, s1[0] - s0[0] + cx, s1[1] - s0[1] + cy, cols.top); line(g, cx, cy + 1, s1[0] - s0[0] + cx, s1[1] - s0[1] + cy + 1, cols.side); }
      for (k = 0; k < 12; k++) { a = k * Math.PI / 6; var q3 = P(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, 0); hb.push([q3[0] - o[0] + cx, q3[1] - o[1] + cy]); }
      poly(g, hb, cols.top); px(g, Math.round(cx - 3), Math.round(cy - 3), cols.hi);
      T.g.drawImage(sub.c, i * W, 0);
    }
    return { c: T.c, n: n, w: W, h: H };
  }
  var HW = 100, HH = 58;                                        // dial hand frames (one canvas per hand, 12 frames side by side)
  function handSheet(len, wid, minute) {
    var T = cvs(HW * 12, HH), i;
    for (i = 0; i < 12; i++) {
      var g = T.g, th = i * Math.PI / 6, cx = i * HW + HW / 2, cy = HH / 2, sn = Math.sin(th), cs = Math.cos(th);
      function pt(al, pe) { var rt = sn * al + cs * pe, up = cs * al - sn * pe; return [cx + KX * rt, cy - KY * up]; }
      var body = [pt(-0.34, wid), pt(0, wid * 1.5), pt(len * 0.78, wid * 0.7), pt(len, 0), pt(len * 0.78, -wid * 0.7), pt(0, -wid * 1.5), pt(-0.34, -wid)];
      var sh = body.map(function (q) { return [q[0] + 1, q[1] + 3]; });
      poly(g, sh, 'rgba(8,4,16,0.5)');
      outlinePoly(g, body, BRASS); poly(g, body, BRASS);
      var mid = [pt(0.05, 0), pt(len * 0.7, 0)]; line(g, mid[0][0], mid[0][1], mid[1][0], mid[1][1], BRASSH);
      var orn = pt(len * (minute ? 0.9 : 0.82), 0), r0 = minute ? 3 : 4; ellO(g, orn[0], orn[1], r0 + 1, r0 * 0.55 + 1, BRASS); ell(g, orn[0], orn[1], r0 - 1, (r0 - 1) * 0.55, minute ? '#2e3c60' : BRASSD);
      var tl = pt(-0.34, 0); ellO(g, tl[0], tl[1], 3, 1.8, BRASSD);
    }
    return T.c;
  }
  function pendSprite() {
    var T = cvs(34, 100), g = T.g;
    R(g, 14, 0, 6, 5, OUT); R(g, 15, 0, 4, 4, BRASSD); R(g, 16, 1, 2, 2, BRASSH);                // the pivot
    R(g, 16, 4, 3, 64, OUT); R(g, 17, 4, 1, 64, '#d8d0e8'); R(g, 18, 4, 1, 64, '#9890b0');        // the rod
    R(g, 13, 22, 9, 3, OUT); R(g, 14, 22, 7, 2, BRASS); R(g, 14, 22, 7, 1, BRASSH);               // a collar
    ellO(g, 17, 80, 13, 13, BRASS); ell(g, 17, 80, 11, 11, '#e8b848'); ell(g, 14, 77, 6, 5, BRASSH);
    ell(g, 17, 81, 7, 7, '#c08a2c'); ell(g, 17, 81, 5, 5, '#2e3c60'); ell(g, 17, 81, 1.6, 1.6, BRASSH);
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; px(g, Math.round(17 + Math.cos(a) * 9), Math.round(80 + Math.sin(a) * 9), BRASSX); }
    return T.c;
  }
  function doorSlab() {                                         // the Mainspring Door, in wall space (the closed brass door that slides up)
    var W = DOORW, H = DOORH, T = cvs(W, H), g = T.g, x, y;
    for (x = 0; x < W; x++) {
      var top = Math.round(archTop({ w: W, v0: 0, h: H }, x));
      for (y = 0; y < top; y++) {
        var yy = H - 1 - y, c = ((x + y) % 11 === 0) ? '#b98a2c' : mix('#c89a38', '#8a6420', (x % 16) / 40);
        if (x === 0 || x === W - 1 || y === top - 1) c = '#3a2410';
        else if (x === 1 || y === top - 2) c = BRASSH;
        else if (y < 3) c = BRASSX;
        R(g, x, yy, 1, 1, c);
      }
    }
    for (y = 16; y < H - 6; y += 18) R(g, 1, H - 1 - y, W - 2, 2, '#7a5418');                  // two horizontal straps
    var gx = W / 2, gy = H - 40;
    wallGear({ F: function (a, b, w, h, c) { R(g, a, H - b - h, w, h, c); }, D: function (c) { return c; } }, gx, 40, 12, 10, 0.25, '#e8b848');
    R(g, gx - 3, H - 41, 7, 8, '#2a1a12'); R(g, gx - 1, H - 39, 3, 5, '#f6d878'); void gy;
    for (x = 4; x < W - 4; x += 10) R(g, x, H - 6, 1, 1, BRASSH);
    return T.c;
  }
  function lampArt(g, gg, art, p) {                              // a brass wall lamp with an amber globe
    var x = Math.round(p[0]), y = Math.round(p[1]);
    R(g, x - 4, y + 5, 9, 3, OUT); R(g, x - 3, y + 5, 7, 2, BRASS); R(g, x - 3, y + 5, 7, 1, BRASSH);
    R(g, x - 1, y + 8, 3, 7, OUT); R(g, x, y + 8, 1, 7, BRASS);
    ellO(g, x, y, 5, 5, '#f6b850'); ell(g, x, y, 3.6, 3.6, '#ffe08a'); R(g, x - 2, y - 3, 2, 2, '#fff8d0');
    R(g, x - 3, y - 6, 7, 2, OUT); R(g, x - 2, y - 6, 5, 1, BRASS);
    art.flames.push([x, y - 1]); glow(gg, x, y - 2, 46, '#ffb050', 0.38); glow(gg, x, y - 1, 18, '#ffe090', 0.34);
  }

  // ---- Tickwick, the clockwork warden (24 x 40 frames): 0 idle, 1 idle bob, 2/3 walk, 4/5 dust, 6 wound down
  function tickFrame(o) {
    var T = cvs(24, 40), g = T.g, yb = o.down ? 4 : (o.bob || 0), hx = o.down ? 11 : 12, hy = (o.down ? 14 : 10) + (o.bob || 0), i;
    // feet and legs
    var lf = o.walk === 1 ? -1 : 0, rf = o.walk === 2 ? -1 : 0;
    if (o.down) { R(g, 5, 35, 6, 4, OUT); R(g, 6, 35, 4, 3, BRASSD); R(g, 14, 35, 6, 4, OUT); R(g, 15, 35, 4, 3, BRASSD); R(g, 7, 31, 2, 5, COPPERD); R(g, 15, 31, 2, 5, COPPERD); }
    else {
      R(g, 7, 30, 2, 6 + lf, OUT); R(g, 7, 30, 1, 6 + lf, COPPER); R(g, 15, 30, 2, 6 + rf, OUT); R(g, 15, 30, 1, 6 + rf, COPPER);
      R(g, 5, 35 + lf, 7, 4, OUT); R(g, 6, 35 + lf, 5, 3, BRASS); R(g, 6, 35 + lf, 5, 1, BRASSH); R(g, 13, 35 + rf, 7, 4, OUT); R(g, 14, 35 + rf, 5, 3, BRASS); R(g, 14, 35 + rf, 5, 1, BRASSH);
    }
    // the wind-up key, on his left (viewer's left) side
    var kw = o.key || 0;
    R(g, 2, 25 + yb, 3, 2, OUT); R(g, 3, 25 + yb, 2, 1, BRASSD);
    if (kw) { R(g, 0, 21 + yb, 3, 5, OUT); R(g, 1, 22 + yb, 1, 3, BRASS); R(g, 0, 27 + yb, 3, 5, OUT); R(g, 1, 28 + yb, 1, 3, BRASS); }
    else { R(g, 0, 22 + yb, 4, 3, OUT); R(g, 1, 23 + yb, 2, 1, BRASS); R(g, 0, 27 + yb, 4, 3, OUT); R(g, 1, 28 + yb, 2, 1, BRASS); }
    // body: a riveted brass barrel with a porthole
    ellO(g, 12, 25 + yb, 7, 7.5, BRASS); R(g, 6, 21 + yb, 2, 8, BRASSH); R(g, 17, 22 + yb, 2, 7, BRASSD); R(g, 7, 20 + yb, 9, 1, BRASSH);
    R(g, 5, 27 + yb, 14, 2, COPPER); R(g, 5, 27 + yb, 14, 1, '#e08850'); for (i = 6; i < 19; i += 3) px(g, i, 28 + yb, BRASSH);
    ellO(g, 12, 23 + yb, 3, 3, '#1c1830'); ell(g, 12, 23 + yb, 2, 2, '#78c8c0'); var gp = (o.gear || 0) ? [[11, 22], [13, 24]] : [[13, 22], [11, 24]]; gp.forEach(function (q) { px(g, q[0], q[1] + yb, '#1c1830'); }); px(g, 12, 23 + yb, '#fff');
    // collar and the clock-face head
    R(g, 9, 15 + yb - (o.down ? 2 : 0), 6, 3, OUT); R(g, 10, 16 + yb - (o.down ? 2 : 0), 4, 2, BRASSD);
    R(g, hx - 1, hy - 10, 3, 3, OUT); R(g, hx, hy - 9, 1, 1, BRASSH);
    ellO(g, hx, hy, 7, 7, BRASS); ell(g, hx, hy, 5.6, 5.6, IVORY); R(g, hx - 6, hy - 3, 1, 4, BRASSH);
    for (i = 0; i < 12; i++) { var a = i * Math.PI / 6; px(g, Math.round(hx + Math.sin(a) * 4.6), Math.round(hy - Math.cos(a) * 4.6), '#8a7a60'); }
    var eye = o.eyes || 'open';
    if (eye === 'open') { R(g, hx - 3, hy - 3, 1, 2, OUT); R(g, hx + 2, hy - 3, 1, 2, OUT); }
    else { R(g, hx - 3, hy - 2, 2, 1, OUT); R(g, hx + 1, hy - 2, 2, 1, OUT); }
    var mood = o.mood || 'smile', pin = [hx, hy + 1];
    if (mood === 'smile') { line(g, pin[0], pin[1], hx - 3, hy - 1 + 1, '#3a2a20'); line(g, pin[0], pin[1], hx + 3, hy, '#3a2a20'); line(g, hx - 3, hy + 1, hx - 2, hy + 3, '#3a2a20'); line(g, hx + 3, hy + 1, hx + 2, hy + 3, '#3a2a20'); }
    else if (mood === 'frown') { line(g, hx - 3, hy + 3, hx, hy + 1, '#3a2a20'); line(g, hx + 3, hy + 3, hx, hy + 1, '#3a2a20'); }
    else { line(g, hx - 2, hy + 2, hx + 2, hy + 2, '#3a2a20'); }
    px(g, hx, hy + 1, '#a8283a');
    // arms
    var arm = o.arm || 'rest';
    R(g, 4, 21 + yb, 2, 9, OUT); R(g, 4, 21 + yb, 1, 8, COPPER); R(g, 3, 29 + yb, 4, 2, OUT); R(g, 4, 29 + yb, 2, 1, BRASSH);                   // left arm hangs
    if (arm === 'rest') { R(g, 18, 21 + yb, 2, 9, OUT); R(g, 18, 21 + yb, 1, 8, COPPER); R(g, 17, 29 + yb, 4, 2, OUT); R(g, 18, 29 + yb, 2, 1, BRASSH); }
    else if (arm === 'down') { R(g, 18, 23 + yb, 2, 9, OUT); R(g, 18, 23 + yb, 1, 8, COPPERD); R(g, 17, 31 + yb, 4, 2, OUT); }
    else {                                                                                                                                         // dusting: the right arm up, a feather duster
      var up = arm === 'dustA';
      line(g, 19, 22 + yb, up ? 21 : 22, up ? 15 : 18, OUT); line(g, 18, 22 + yb, up ? 20 : 21, up ? 15 : 18, COPPER);
      var dx = up ? 20 : 22, dy = up ? 13 : 16;
      R(g, dx, dy, 1, 4, '#6e4a2a'); ellO(g, dx + 0.5, dy - 2, 2.5, 3, '#f0c4d4'); R(g, dx - 1, dy - 4, 3, 1, '#ffffff'); R(g, dx - 1, dy - 1, 1, 2, '#d890a8');
    }
    return T.c;
  }
  function tickSheet() {
    var defs = [{}, { bob: 1, key: 1 }, { walk: 1, key: 0, gear: 1 }, { walk: 2, key: 1 }, { arm: 'dustA', key: 1, mood: 'smile' }, { arm: 'dustB', key: 0, mood: 'smile', gear: 1 },
      { down: true, arm: 'down', eyes: 'closed', mood: 'frown' }];
    var T = cvs(24 * defs.length, 40);
    defs.forEach(function (o, i) { if (i === 6) o.mood = 'frown'; T.g.drawImage(tickFrame(o), i * 24, 0); });
    return { c: T.c, n: defs.length };
  }

  // ---- the creatures
  function beetleSheet() {
    var T = cvs(16 * 2, 10), f;
    for (f = 0; f < 2; f++) {
      var g = T.g, o = f * 16;
      [3, 7, 11].forEach(function (lx, j) { var d = (j + f) & 1; R(g, o + lx, 7 + d, 1, 2, OUT); R(g, o + lx + 1, 6, 1, 2, OUT); px(g, o + lx, 8 + d, BRASSX); });
      ellO(g, o + 7, 5, 6, 3.8, BRASS); ell(g, o + 7, 4.2, 4.8, 2.4, BRASSH); R(g, o + 3, 6, 9, 1, BRASSD);
      for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; px(g, o + Math.round(7 + Math.cos(a) * 3), Math.round(5 + Math.sin(a) * 2), BRASSX); }
      px(g, o + 7, 5, COPPERD); px(g, o + 7, 4, '#2a1a12');
      R(g, o + 12, 3, 4, 4, OUT); R(g, o + 12, 4, 3, 2, COPPERD); px(g, o + 14, 4, '#fff'); px(g, o + 15, 2, OUT); px(g, o + 15, 1, OUT);
      px(g, o + 12, 1 + f, OUT); px(g, o + 13, 2, OUT);
    }
    return { c: T.c, w: 16, h: 10, n: 2 };
  }
  function wrenSheet() {
    var T = cvs(14 * 3, 14), f;
    for (f = 0; f < 3; f++) {
      var g = T.g, o = f * 14;
      R(g, o + 5, 12, 1, 2, OUT); R(g, o + 8, 12, 1, 2, OUT);
      line(g, o + 2, 7, o + 0, 4, OUT); line(g, o + 3, 7, o + 1, 4, OUT); R(g, o + 0, 3, 3, 2, BRASSD);                                           // tail
      ellO(g, o + 7, 8, 4.4, 3.8, BRASS); ell(g, o + 7, 7, 3.4, 2.6, BRASSH);
      ellO(g, o + 10, 5, 3, 3, BRASS); px(g, o + 11, 4, OUT); px(g, o + 11, 4, '#2b2140'); px(g, o + 10, 4, '#fff');
      R(g, o + 12, 5, 2, 1, OUT); R(g, o + 12, 5, 2, 1, '#e8803c'); if (f === 2) { R(g, o + 12, 6, 2, 1, '#e8803c'); }
      if (f === 0) { R(g, o + 4, 8, 4, 3, OUT); R(g, o + 5, 8, 3, 2, BRASSD); }
      else if (f === 1) { R(g, o + 4, 3, 3, 4, OUT); R(g, o + 5, 3, 2, 3, BRASSD); R(g, o + 3, 4, 2, 2, BRASSD); }
      else { R(g, o + 5, 8, 3, 2, BRASSD); }
      ellO(g, o + 7, 11, 2, 1.6, '#f6d878'); px(g, o + 7, 12, BRASSX);                                                                             // the bell for a chest
    }
    return { c: T.c, w: 14, h: 14, n: 3 };
  }
  function snailSheet() {
    var T = cvs(18 * 3, 14), f;
    for (f = 0; f < 3; f++) {
      var g = T.g, o = f * 18;
      if (f < 2) {
        R(g, o + 1, 9 + f, 14, 4, OUT); R(g, o + 2, 10 + f, 12, 2, COPPER); R(g, o + 2, 10 + f, 12, 1, '#e08850');
        R(g, o + 13, 6 - f, 3, 5, OUT); R(g, o + 14, 7 - f, 1, 4, COPPER); px(g, o + 14, 5 - f, OUT); px(g, o + 16, 5 - f, OUT); px(g, o + 14, 4 - f, '#fff');
        px(g, o + 16, 6 - f, OUT);
      } else { R(g, o + 2, 11, 12, 2, OUT); R(g, o + 3, 11, 10, 1, COPPERD); }
      var cx = o + 7, cy = 6, k;
      for (k = 0; k < 10; k++) { var a = k * Math.PI / 5; px(g, Math.round(cx + Math.cos(a + f * 0.3) * 6.2), Math.round(cy + Math.sin(a + f * 0.3) * 4.4), OUT); }
      ellO(g, cx, cy, 5, 4.2, BRASS); ell(g, cx, cy - 0.6, 3.6, 2.6, BRASSH); ell(g, cx, cy, 2, 1.6, '#2e3c60'); px(g, cx, cy, BRASSH); px(g, cx - 4, cy, BRASSX); px(g, cx + 4, cy, BRASSX);
    }
    return { c: T.c, w: 18, h: 14, n: 3 };
  }

  // ------------------------------------------------------------------ the painted room
  var ART = null;
  function paintClock() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, i;
    var K = L.roomKit({ seed: 7733, noWindow: true, door: { none: true, u0: 4 }, floorFn: floorFn, wallPaint: wallPaint, decor: decor });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    D.stoneCaps(g, NX, NY, WH, 0.28);
    // retint the caps' stone to violet slate with a brass lip
    // ---- the gear pit (dark hole, far walls lit warm from below)
    var X0 = PIT.x0, X1 = PIT.x1, Y0 = PIT.y0, Y1 = PIT.y1, DEEP = 16;
    g.save(); g.beginPath(); [P(X0, Y0, 0), P(X1, Y0, 0), P(X1, Y1, 0), P(X0, Y1, 0)].forEach(function (q, j) { if (j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.clip();
    poly(g, [P(X0, Y0, -DEEP), P(X1, Y0, -DEEP), P(X1, Y1, -DEEP), P(X0, Y1, -DEEP)], '#1c1424');
    poly(g, [P(X0, Y0, 0), P(X0, Y1, 0), P(X0, Y1, -DEEP), P(X0, Y0, -DEEP)], '#4a3a52');                // the far wall facing +ix
    poly(g, [P(X0, Y0, 0), P(X1, Y0, 0), P(X1, Y0, -DEEP), P(X0, Y0, -DEEP)], '#3a2c44');                // the far wall facing +iy
    for (var k = 1; k < 5; k++) { var zz = -k * 3.2; line(g, P(X0, Y0, zz)[0], P(X0, Y0, zz)[1], P(X0, Y1, zz)[0], P(X0, Y1, zz)[1], '#2a2034'); line(g, P(X0, Y0, zz)[0], P(X0, Y0, zz)[1], P(X1, Y0, zz)[0], P(X1, Y0, zz)[1], '#241c2c'); }
    var gl = g.createLinearGradient(0, P(X0, Y0, 0)[1], 0, P(X1, Y1, -DEEP)[1]); gl.addColorStop(0, 'rgba(255,150,60,0)'); gl.addColorStop(1, 'rgba(255,150,60,0.16)'); g.fillStyle = gl; g.fillRect(0, 0, G.RW, G.RH);
    g.restore();
    glow(gg, P((X0 + X1) / 2, (Y0 + Y1) / 2, -DEEP)[0], P((X0 + X1) / 2, (Y0 + Y1) / 2, -DEEP)[1], 52, '#ff9a40', 0.26);
    // ---- the dial: brass hub, numerals, studs, and a plaque on the front edge
    var hub = ringPoly(CLK[0], CLK[1], 0.34, 0, 18); poly(g, hub, '#d8a23c');
    for (i = 1; i <= 12; i++) {
      var th = i * Math.PI / 6, s = String(i), q = dialPt(1.62, th, 0);
      text(g, s, Math.round(q[0] - s.length * 2 + 0.5), Math.round(q[1] - 2), '#f6d878');
      var st = dialPt(1.95, th, 0); R(g, Math.round(st[0]) - 1, Math.round(st[1]) - 1, 3, 2, OUT); R(g, Math.round(st[0]) - 1, Math.round(st[1]) - 1, 2, 1, i % 3 === 0 ? '#ffffff' : BRASSH);
    }
    for (i = 0; i < 60; i++) if (i % 5) { var tk = dialPt(1.78, i * Math.PI / 30, 0); px(g, Math.round(tk[0]), Math.round(tk[1]), '#7a8cb8'); }
    var plq = plank(56, 11, ['SET THE HOUR'], '#e8d8b0', '#4a2c1c', '#2a1810'), pp = dialPt(2.2, Math.PI * 1.0, 0);
    // (the plaque sits at the dial's front edge, flat on the floor)
    g.drawImage(plq, Math.round(pp[0]) - 28, Math.round(pp[1]) - 2); art.plaqueR = { x: Math.round(pp[0]) - 28, y: Math.round(pp[1]) - 2, w: 56, h: 11 };
    glow(mg, P(CLK[0], CLK[1], 0)[0], P(CLK[0], CLK[1], 0)[1], 46, '#9ab8ff', 0.1);
    // ---- the lamps (right wall, left wall)
    var LAMPS = [P(2.8, 0.06, 66), P(6.9, 0.06, 66), P(11.0, 0.06, 66), P(0.06, 2.2, 66), P(0.06, 5.3, 66), P(0.06, 8.4, 66)];
    var LTXT = ['A brass wall lamp with an amber globe. It ticks as it flickers. Somebody wound it up ages ago and nobody has had the heart to stop it.', 'The lamp hums a little marching tune. It is slightly flat on the off beat.'];
    LAMPS.forEach(function (p) { lampArt(g, gg, art, p); add({ x: p[0] - 7, y: p[1] - 8, w: 14, h: 26, texts: LTXT }); });
    // ---- the shelf of lost minutes (right wall)
    var shelf = cvs(40, 40), sg = shelf.g;
    R(sg, 0, 30, 40, 4, OUT); R(sg, 1, 30, 38, 2, '#7a5a30'); R(sg, 1, 30, 38, 1, BRASSH); R(sg, 0, 15, 40, 2, OUT); R(sg, 1, 15, 38, 1, '#7a5a30');
    [[3, 20, '#a8dcf4'], [14, 20, '#f2a0bf'], [25, 20, '#c9f3e2']].forEach(function (j) { R(sg, j[0] - 1, 17, 11, 14, OUT); R(sg, j[0], 18, 9, 12, mix(j[2], '#ffffff', 0.15)); R(sg, j[0] + 1, 16, 7, 2, OUT); R(sg, j[0] + 2, 16, 5, 1, BRASS); R(sg, j[0], 18, 2, 10, '#ffffff'); for (var m = 0; m < 5; m++) px(sg, j[0] + 3 + (m * 3) % 5, 22 + m, '#2b2140'); });
    R(sg, 2, 0, 36, 15, OUT); R(sg, 3, 1, 34, 13, '#e8d8b0'); text(sg, 'MINUTES', 6, 2, '#4a2c1c'); text(sg, 'LOST', 12, 8, '#a8283a');
    var shR = wallBlit(g, 'R', 0.3, 0.03, 40, shelf.c);
    art.shelfR = shR;
    // ---- the spare-hours cabinet (left wall)
    var cab = cvs(46, 38), cg = cab.g, r4 = rng(5);
    R(cg, 0, 0, 46, 38, OUT); R(cg, 1, 1, 44, 36, '#7a5a30'); R(cg, 1, 1, 44, 1, BRASSH);
    for (var cr = 0; cr < 2; cr++) for (var cc = 0; cc < 4; cc++) { var bx = 3 + cc * 11, by = 3 + cr * 17; R(cg, bx, by, 10, 15, OUT); R(cg, bx + 1, by + 1, 8, 13, '#946c3c'); R(cg, bx + 1, by + 1, 8, 1, '#b48c54'); R(cg, bx + 3, by + 9, 4, 2, BRASS); R(cg, bx + 2, by + 3, 6, 4, '#e8d8b0'); text(cg, ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU', ' '][cr * 4 + cc], bx + 2, by + 4, '#4a2c1c'); }
    R(cg, 14, 22, 10, 3, '#2a1c14'); R(cg, 14, 20, 9, 1, '#2a1c14'); void r4;
    var cabR = wallBlit(g, 'L', 1.2, 0.03, 8, cab.c);
    art.cabR = cabR;
    // ---- the brass bridge (its own layer, so the turning gears stay below it)
    var bl = mk(G.RW, G.RH), bg = bl.g, bx0 = BR.x0, bx1 = BR.x1, by0 = BR.y0, by1 = BR.y1, bz = BR.z;
    shadowOn(bg, (bx0 + bx1) / 2 + 0.05, (by0 + by1) / 2 + 0.05, 74, 20, 0.34);
    box(bg, bx0, by0, bx1, by1, 0, bz, '#caa044', '#8a6422', '#6a4c18');
    for (k = 1; k < 16; k++) { var xa = bx0 + k * (bx1 - bx0) / 16, pa = P(xa, by0, bz), pb = P(xa, by1, bz); line(bg, pa[0], pa[1], pb[0], pb[1], k & 1 ? '#b88c34' : '#a87c28'); }
    for (k = 0; k < 8; k++) { var rv = P(bx0 + 0.25 + k * 0.5, by1 - 0.06, bz); px(bg, rv[0], rv[1], '#fff0b0'); }
    [by0, by1].forEach(function (yy, j) {                                                 // railings: brass posts and a rail on both long sides
      var xs = [bx0 + 0.3, bx0 + 1.4, bx0 + 2.5, bx1 - 0.3];
      if (j === 0) { var r0 = P(bx0 + 0.3, yy, bz + 12), r1 = P(bx1 - 0.3, yy, bz + 12); line(bg, r0[0], r0[1], r1[0], r1[1], OUT); line(bg, r0[0], r0[1] - 1, r1[0], r1[1] - 1, BRASSH); }
      xs.forEach(function (xx) { var a0 = P(xx, yy, bz), a1 = P(xx, yy, bz + 12); R(bg, a0[0], a1[1], 2, a0[1] - a1[1], OUT); R(bg, a0[0], a1[1], 1, a0[1] - a1[1], BRASS); ellO(bg, a0[0] + 0.5, a1[1], 2, 2, BRASSH); });
      if (j === 1) { var s0 = P(bx0 + 0.3, yy, bz + 12), s1 = P(bx1 - 0.3, yy, bz + 12); line(bg, s0[0], s0[1], s1[0], s1[1], OUT); line(bg, s0[0], s0[1] - 1, s1[0], s1[1] - 1, BRASSH); line(bg, s0[0], s0[1] + 5, s1[0], s1[1] + 5, BRASSD); }
    });
    art.bridgeLayer = bl.c;
    art.bridgeR = rectOf([P(bx0, by1, 0), P(bx1, by1, 0), P(bx1, by0, bz + 12), P(bx0, by0, bz + 12)]);
    // ---- the cog-fern in its pot
    var FX = 2.9, FY = 1.55, fp = P(FX, FY, 0);
    shadowOn(g, FX + 0.03, FY + 0.03, 15, 5, 0.36);
    box(g, FX - 0.3, FY - 0.3, FX + 0.3, FY + 0.3, 0, 12, '#c87a4a', '#a8603a', '#8a4a2c');
    box(g, FX - 0.34, FY - 0.34, FX + 0.34, FY + 0.34, 11, 14, '#d8905a', '#b87044', '#9a583a');
    var tp = P(FX, FY, 14);
    for (k = 0; k < 7; k++) {
      var fa = -0.35 - k * 0.38 + (k > 3 ? 0.5 : 0), fl = 10 + (k % 3) * 3, fx = tp[0] + Math.cos(fa) * fl * (k % 2 ? 1 : -1) * 0.9, fy = tp[1] - Math.abs(Math.sin(fa)) * fl - 4;
      line(g, tp[0], tp[1], fx, fy, '#3a6a4a');
      var gc = ['#4f9a6a', '#d8a23c', '#6cc4bc'][k % 3]; ellO(g, fx, fy, 3, 3, gc); px(g, fx, fy, '#1c1830'); px(g, fx - 3, fy, OUT); px(g, fx + 3, fy, OUT); px(g, fx, fy - 3, OUT); px(g, fx, fy + 3, OUT);
    }
    var ftag = plank(21, 10, ['OIL'], '#4a2c1c', '#e8d8b0'); R(g, fp[0] + 8, fp[1] - 9, 1, 8, '#6e4a2a'); g.drawImage(ftag, fp[0] + 1, fp[1] - 15);
    art.fernR = { x: fp[0] - 14, y: fp[1] - 36, w: 28, h: 38 };
    // ---- statics: eggs first (so they win clicks), then the jokes
    var EGG = function (id, r, text0, sx, sy) { art.eggs[id] = { sx: sx, sy: sy }; art.statics.unshift({ x: r.x, y: r.y, w: r.w, h: r.h, egg: id, kind: 'parch', text: text0 }); };
    EGG('clock-lost-minutes', { x: shR.x + 3, y: shR.y + 14, w: 36, h: 24 }, 'Jars labelled "MINUTES (LOST)". One holds eleven. They are very small and very late.', shR.x + 28, shR.y + 12);
    EGG('clock-spare-hours', { x: cabR.x + 2, y: cabR.y + 2, w: cabR.w - 4, h: cabR.h - 2 }, 'A cabinet of drawers marked SPARE HOURS, Monday to Sunday. Tuesday is empty. A note: "BORROWED. BACK BY THREE."', cabR.x + cabR.w - 4, cabR.y + 4);
    EGG('clock-cog-fern', art.fernR, 'A cog-fern. Its leaves are tiny gears that click when you pat them. A tag: "Water weekly. Oil monthly. Wind never."', fp[0] + 8, fp[1] - 38);
    var pb0 = P(PEND.ix, PEND.iy, 20);
    EGG('clock-pendulum-thought', { x: pb0[0] - 22, y: pb0[1] - 20, w: 44, h: 36 }, 'The great pendulum pauses, just for a beat, at the top of every swing, to ask itself "Is this it?" Then it carries on.', pb0[0] + 14, pb0[1] - 22);
    art.eggs['clock-guardian-key'] = { sx: 200, sy: 100 }; art.eggs['clock-mainspring'] = { sx: P(DOORU / 16 + DOORW / 32, 0.1, 40)[0] + 10, sy: P(DOORU / 16 + DOORW / 32, 0.1, 62)[1] };
    var pitR = rectOf([P(X0, Y1, 0), P(X1, Y1, 0), P(X1, Y0, -4), P(X0, Y0, -4)]);
    add({ x: art.plaqueR.x, y: art.plaqueR.y, w: art.plaqueR.w, h: art.plaqueR.h, texts: ['A brass plaque: "SET THE HOUR." Underneath, in smaller letters: "Tap the short hand for hours and the long hand for minutes. The Journal knows which."', '"SET THE HOUR." The hour is not written here. It is written in the Journal, in a riddle, by someone who enjoys riddles.'] });
    add({ x: art.bridgeR.x, y: art.bridgeR.y, w: art.bridgeR.w, h: art.bridgeR.h, texts: ['A brass bridge over the gear pit. A plate on the rail reads: "ONE (1) ADVENTURER AT A TIME. NOT TWO. WE HAVE DONE THE MATHS."', 'The bridge ticks when you think about crossing it. It has opinions about your weight and is too polite to share them.'] });
    add({ x: pitR.x, y: pitR.y, w: pitR.w, h: pitR.h, texts: ['A pit of enormous gears, turning politely, never quite touching. A sign: "DO NOT FEED THE GEARS (THEY HAVE BEEN WARNED)."', 'The gears below turn slowly, with great dignity. One of them has a little name tag: "Gary".'] });
    var wg1 = rectOf([P(0, 3.7, 40), P(0, 5.6, 40), P(0, 3.7, 76), P(0, 5.6, 76)]);
    add({ x: wg1.x, y: wg1.y, w: wg1.w, h: wg1.h, texts: ['A great brass gear set into the wall. It is not turning. It is deciding.', 'The wall gear is not connected to anything. It has chosen to be decorative, and is very good at it.'] });
    // the lift back up
    var lift = rectOf([P(0, 6.25, 0), P(0, 7.75, 0), P(0, 6.25, 54), P(0, 7.75, 54)]);
    add({ x: lift.x, y: lift.y, w: lift.w, h: lift.h, id: 'lift', stop: true, fn: function (sc) { sc.def.up(sc, lift); } });
    // the Mainspring Door's plaque
    var dpl = wallBlit(g, 'R', DOORU / 16 + 0.35, 0.03, 88, plank(48, 11, ['MAINSPRING'], '#e8d8b0', '#4a2c1c', '#2a1810'));
    art.doorPlaqueR = dpl; art.doorR = rectOf([P(DOORU / 16, 0, 0), P(DOORU / 16 + DOORW / 16, 0, 0), P(DOORU / 16, 0, DOORH), P(DOORU / 16 + DOORW / 16, 0, DOORH)]);
    add({ x: dpl.x, y: dpl.y, w: dpl.w, h: dpl.h, texts: ['"THE MAINSPRING. DO NOT WIND." In smaller letters: "(WE MEAN IT. TUESDAY.)"'] });
    // the door slab on its own layer
    var dl = mk(G.RW, G.RH); art.doorRect = wallBlit(dl.g, 'R', DOORU / 16, 0.04, 0, doorSlab()); art.doorLayer = dl.c;
    // the alcove glow
    glow(gg, art.doorR.x + art.doorR.w / 2, art.doorR.y + art.doorR.h * 0.55, 36, '#ffb040', 0.3);
    // ---- the great pendulum's pivot position
    art.pivot = P(PEND.ix, PEND.iy + 0.05, PEND.zTop);
    finishRoom(K);
    ART = art; void WH;
    return art;
  }
  function overlays() { var G = L.G(), out = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { out[k] = mk(G.RW, G.RH).c; }); return out; }

  // ------------------------------------------------------------------ the room itself
  var HINTS_TICK = ['Tick.', 'Tock.', 'Ka-chunk.', 'Click-clack.', 'Cling.', 'Whirr.'];
  var TICK_LINES = ['Welcome. Please wipe your feet. I will be checking. Tick.', 'I have guarded this vault for nine hundred years. Nobody has tried to rob it. I am extremely punctual and slightly bored.', 'Do not touch the pendulum. It is thinking. It will tell you when it has finished. It will not.', 'I dust the gears each day. They do not get dusty. I dust them anyway. It is the principle of the thing.', 'Visitors are permitted. Early visitors are tolerated. Late visitors are, I regret to say, adored.', 'I am a warden, a duster and, on Thursdays, a waterer of ferns. I contain multitudes. Mostly springs.'];
  var TICK_DOWN = ['Tick... tock... ti...', 'Running... a little... slow...', 'Oh dear. I appear to be... winding... down...'];
  var TICK_UP = ['Ah! Thank you. I was only resting my eyes. Tick!', 'Wound! Splendid. Where was I? Oh yes: dusting.', 'Much better. I could not have gone on for another nine hundred years without that.'];
  var TICK_HINT = ['Between us: the lettuce hour is three. And the wyrm will wait a quarter past. The Journal knows the words.', 'A hint, if I may: three o\'clock for lettuce, then a quarter more. The Journal has the riddle; I only have the manners.'];
  var DIAL_LINES = ['Ka-chunk. The hands move with a satisfying brass click.', 'Click-clack. Somewhere a very small cog says "again?"', 'Tick. The dial considers this hour and finds it unconvincing.', 'Ka-chink. Nothing happens, but it feels like something nearly did.'];
  var BEETLE = ['The Cog Beetle winds its own shell, by turning in a tight circle. It looks rather proud.', 'It carries a very small cog across the floor and puts it down exactly where it was.', 'The beetle ticks, once, in the manner of a tiny and unimpressed clock.'];
  var WREN = ['Cheep-ding! The wren\'s chest-bell rings a half-note, a little early, to be safe.', 'The Chime Wren sings the hour. It is not the hour. It is the thought that counts.', 'A very small brass wren, ringing very slightly, in case somebody needed telling the time.'];
  var SNAIL = ['The Sprocket Snail tucks into its shell with a soft ratchet. Click. It will be out again in about an hour.', 'It leaves a trail of oil and mild regret. It has been on its way somewhere since the Second Age.', 'The snail is, by every measure, the fastest thing in the vault. It has simply not started.'];
  var UPS = ['The brass lift rattles, hums and carries you gently up, past the sound of a thousand tiny appointments.', 'Click, clack, up. The lift sighs like a clock that has been wound, politely, for ages.'];

  function setDial(sc) { if (sc.ck) { sc.ck.hour.setFrame('h' + ST.hi); sc.ck.min.setFrame('m' + ST.mi); } }
  function toFloor(sc, ax, ay, z) { var G = L.G(), u = (ax - G.OX) / 16, v = (ay + (z || 0) - G.OY) / 8; return [(u + v) / 2, (v - u) / 2]; }
  function segDist(px0, py0, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px0 - ax) * dx + (py0 - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px0 - (ax + t * dx), py0 - (ay + t * dy)); }
  function advance(sc, which, ax, ay) {
    if (ST.solved) { sc.say('The dial is set. The cogs hum contentedly. Please do not touch it, the cogs say, it took them ages.', ax, ay - 6, 'parch'); return; }
    if (which === 'h') ST.hi = (ST.hi + 1) % 12; else ST.mi = (ST.mi + 1) % 12;
    ST.clicks++; setDial(sc); L.sfx('click');
    if (ST.hi === 3 && ST.mi === 3) {
      ST.solved = true; writeSolved(true); sc.ck.openT = 1; L.sfx('egg');
      sc.say('DONG. The dial reads a quarter past three. Every gear in the vault stops, thinks, and then whirrs in agreement. The Mainspring Door begins to slide up.', ax, ay - 6, 'parch');
      sc.sparkBurst(ax, ay);
    } else if (ST.clicks === 1) sc.say('Tap the middle of the dial to move the short hand (hours), and the outer ring to move the long hand (minutes). Each tap clicks one step round. The vault wants a particular time. The Journal knows which.', ax, ay - 6, 'parch');
    else if (ST.clicks % 3 === 0) sc.say(pick(DIAL_LINES), ax, ay - 6, 'parch');
  }
  function dialHit(sc, ax, ay) {
    var f = toFloor(sc, ax, ay, 3), dx = f[0] - CLK[0], dy = f[1] - CLK[1], rt = (dx - dy) / Math.SQRT2, up = (-dx - dy) / Math.SQRT2, r = Math.hypot(rt, up);
    if (r > DR + 0.15) return null;
    function tip(idx, len) { var th = idx * Math.PI / 6; return [Math.sin(th) * len, Math.cos(th) * len]; }
    var ht = tip(ST.hi, 1.15), mt = tip(ST.mi, 1.78), dh = segDist(rt, up, 0, 0, ht[0], ht[1]), dm = segDist(rt, up, 0, 0, mt[0], mt[1]), which;
    if (dm < 0.34 && (dm <= dh || r > 1.28)) which = 'm'; else if (dh < 0.34) which = 'h'; else which = r < 1.1 ? 'h' : 'm';
    var cp = P(CLK[0], CLK[1], 3);
    return { kind: 'static', s: { x: ax - 8, y: ay - 8, w: 16, h: 10, kind: 'parch', stop: true, fn: function () { advance(sc, which, ax, ay); } } };
  }
  function down(sc, rect) { if (sc.upT > 0) return; sc.upT = 800; sc.say(pick(UPS), rect.x + rect.w / 2, rect.y - 2, 'parch'); }

  GW.Interior.addRoom({
    key: 'dungeon-clock', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Clockwork Vault', sub: 'Dungeon level 3 · punctual, mostly', subClosed: 'Dungeon level 3 · punctual, mostly',
    paint: paintClock, overlays: overlays,
    closed: function () { return false; },
    up: down,
    extraPeople: function (t, sc) {
      var ck = sc && sc.ck, tk = ck && ck.tick;
      return [{ id: 'tickwick', name: 'Tickwick', role: 'Clockwork warden of the vault', here: true, activity: tk ? (tk.mode === 'down' ? 'Winding down (a gentle tap on the key would help)' : tk.mode === 'dust' ? 'Dusting the gears' : 'Pacing the vault, on the minute') : 'Pacing the vault, on the minute' }];
    },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-dungeon-clock-', cr = L.crisp, G = L.G(), i;
      sc.applyLight = function () {
        var k = 0.9 + 0.05 * Math.sin(sc.age / 170) + 0.03 * Math.sin(sc.age / 71 + 1.3);
        sc.pDay.setAlpha(0); sc.pDusk.setAlpha(0); sc.pNight.setAlpha(0); sc.roomShade.setAlpha(0.14); sc.shaft.setAlpha(0);
        sc.glow.setAlpha(k); sc.magic.setAlpha(0.8 + 0.2 * Math.sin(sc.age / 520));
        sc.title.setVisible(sc.titleMode !== 'none'); sc.titleNight.setVisible(false);
      };
      var ck = sc.ck = { t: 0, openT: 0, door: 0, gears: [], rot: 0 };
      // gear pit, bridge layer, door slab
      var gsheets = [{ r: 0.95, teeth: 14, n: 6, x: 2.1, y: 3.65, dir: 1, sp: 1 }, { r: 0.62, teeth: 9, n: 6, x: 2.1, y: 5.15, dir: -1, sp: 1.55 }, { r: 0.78, teeth: 11, n: 6, x: 2.1, y: 7.25, dir: 1, sp: 1.2 }];
      gsheets.forEach(function (gs, j) {
        var sh = gearSheet(gs.r, gs.teeth, gs.n, { top: j === 1 ? '#c8683c' : BRASS, hi: BRASSH, side: j === 1 ? '#7a3820' : BRASSD, hole: '#1c1424' }), tx = cr(sc, T0 + 'gear' + j, sh.c);
        for (var f = 0; f < sh.n; f++) if (!tx.has('g' + f)) tx.add('g' + f, 0, f * sh.w, 0, sh.w, sh.h);
        var p = P(gs.x, gs.y, -9);
        ck.gears.push({ im: A(sc.add.image(p[0], p[1], T0 + 'gear' + j, 'g0').setOrigin(0.5, 0.5).setDepth(6 + j * 0.1)), n: sh.n, dir: gs.dir, sp: gs.sp, ph: j * 1.7 });
      });
      cr(sc, T0 + 'bridge', art.bridgeLayer); A(sc.add.image(0, 0, T0 + 'bridge').setOrigin(0, 0).setDepth(20));
      cr(sc, T0 + 'doorlayer', art.doorLayer); ck.doorImg = A(sc.add.image(0, 0, T0 + 'doorlayer').setOrigin(0, 0).setDepth(22));
      // the dial hands
      var hs = cr(sc, T0 + 'hhand', handSheet(1.15, 0.13, false)), ms = cr(sc, T0 + 'mhand', handSheet(1.78, 0.085, true));
      for (i = 0; i < 12; i++) { if (!hs.has('h' + i)) hs.add('h' + i, 0, i * HW, 0, HW, HH); if (!ms.has('m' + i)) ms.add('m' + i, 0, i * HW, 0, HW, HH); }
      var cp = P(CLK[0], CLK[1], 3);
      ck.min = A(sc.add.image(cp[0], cp[1], T0 + 'mhand', 'm' + ST.mi).setOrigin(0.5, 0.5).setDepth(12));
      ck.hour = A(sc.add.image(cp[0], cp[1] - 1, T0 + 'hhand', 'h' + ST.hi).setOrigin(0.5, 0.5).setDepth(12.5));
      var dg = mk(G.RW, G.RH); dg.g.save(); dg.g.translate(P(CLK[0], CLK[1], 0)[0], P(CLK[0], CLK[1], 0)[1]); dg.g.scale(1, 0.5); halo(dg.g, 0, 0, 66, '#bfe4ff', 0.6); halo(dg.g, 0, 0, 36, '#ffffff', 0.35); dg.g.restore();
      cr(sc, T0 + 'dialglow', dg.c); ck.dialGlow = A(sc.add.image(0, 0, T0 + 'dialglow').setOrigin(0, 0).setDepth(13).setAlpha(ST.solved ? 0.55 : 0));
      try { ck.dialGlow.setBlendMode(Phaser.BlendModes.ADD); } catch (e) { /* plain */ }
      // pendulum
      var pt = cr(sc, T0 + 'pend', pendSprite());
      ck.pend = A(sc.add.image(art.pivot[0], art.pivot[1] - 1, T0 + 'pend').setOrigin(0.5, 0.03).setDepth(15)); ck.pendT = 0;
      // Tickwick
      var ts = tickSheet(), tt = cr(sc, T0 + 'tick', ts.c); for (i = 0; i < ts.n; i++) if (!tt.has('t' + i)) tt.add('t' + i, 0, i * 24, 0, 24, 40);
      var STOPS = [[9.3, 2.7], [10.1, 6.8], [7.2, 7.9], [5.2, 3.5], [3.6, 2.0], [9.2, 7.4]];
      var tk = ck.tick = { x: 9.3, y: 2.7, mode: 'dust', t: 3000, stop: 0, path: [], active: 0, f: 0, ft: 0, lineT: 9000, downT: 0, key: 0, fed: false };
      tk.im = A(sc.add.image(0, 0, T0 + 'tick', 't4').setOrigin(0.5, 1).setDepth(150));
      tk.sh = A(sc.add.image(0, 0, T0 + 'tick', 't0').setVisible(false));
      ck.STOPS = STOPS;
      sc.dyn.push(function (ax, ay) {
        var p = P(tk.x, tk.y, 0);
        if (ax > p[0] - 11 && ax < p[0] + 11 && ay > p[1] - 40 && ay < p[1] + 2) {
          var s = { x: p[0] - 12, y: p[1] - 40, w: 24, h: 6, kind: 'velda', stop: true, fn: function () { tickClick(sc); } };
          return { kind: 'static', s: s };
        }
        return null;
      });
      // creatures
      var bs = beetleSheet(), bt = cr(sc, T0 + 'beetle', bs.c); for (i = 0; i < bs.n; i++) if (!bt.has('b' + i)) bt.add('b' + i, 0, i * bs.w, 0, bs.w, bs.h);
      var ws = wrenSheet(), wt = cr(sc, T0 + 'wren', ws.c); for (i = 0; i < ws.n; i++) if (!wt.has('w' + i)) wt.add('w' + i, 0, i * ws.w, 0, ws.w, ws.h);
      var ss = snailSheet(), st = cr(sc, T0 + 'snail', ss.c); for (i = 0; i < ss.n; i++) if (!st.has('s' + i)) st.add('s' + i, 0, i * ss.w, 0, ss.w, ss.h);
      var be = ck.beetle = { x: 9.5, y: 7.4, tx: 9.5, ty: 7.4, t: 2000, f: 0, ft: 0, im: A(sc.add.image(0, 0, T0 + 'beetle', 'b0').setOrigin(0.5, 1).setDepth(150)), flip: false };
      var sn = ck.snail = { x: 4.0, y: 4.2, tx: 4.0, ty: 4.2, t: 1500, mode: 'crawl', im: A(sc.add.image(0, 0, T0 + 'snail', 's0').setOrigin(0.5, 1).setDepth(150)), tuck: 0 };
      var PER = [P(6.9, 0.45, 76), P(PEND.ix, 0.45, 106), P(8.9, 0.45, 92), P(2.8, 0.45, 72)];
      var wr = ck.wren = { at: 1, from: 1, to: 1, fly: 0, t: 4000, im: A(sc.add.image(PER[1][0], PER[1][1], T0 + 'wren', 'w2').setOrigin(0.5, 1).setDepth(40)), per: PER, f: 0, ft: 0, sing: 0, chime: 20000 };
      [[be, 'beetle', 'cog-beetle', BEETLE, 10, 8], [sn, 'snail', 'sprocket-snail', SNAIL, 12, 12], [wr, 'wren', 'chime-wren', WREN, 8, 12]].forEach(function (c) {
        sc.dyn.push(function (ax, ay) {
          var im = c[0].im, w = c[4] + 4, h = c[5] + 4;
          if (ax > im.x - w && ax < im.x + w && ay > im.y - h * 1.6 && ay < im.y + 3) {
            return { kind: 'static', s: { x: im.x - w, y: im.y - h * 1.6 - 6, w: w * 2, h: 6, kind: 'velda', stop: true, fn: function () { L.sight(c[2]); sc.say(pick(c[3]), im.x, im.y - h * 1.6 - 6, 'velda'); if (c[1] === 'snail') { c[0].mode = 'tuck'; c[0].tuck = 2600; } if (c[1] === 'beetle') { c[0].t = 2400; c[0].tx = c[0].x; c[0].ty = c[0].y; } } } };
          }
          return null;
        });
      });
      // v22.1: the floor dial itself (dialHit existed since v18 but was never registered, so the hands could not be tapped on any device)
      sc.dyn.push(function (ax, ay) { return dialHit(sc, ax, ay); });
      // the Mainspring egg lives behind the door: a hit only once the dial is right
      sc.dyn.push(function (ax, ay) {
        if (!ST.solved || ck.door < 0.85) return null;
        var r = art.doorR; if (ax >= r.x && ax < r.x + r.w && ay >= r.y + 10 && ay < r.y + r.h - 6) return { kind: 'static', s: { x: r.x + 6, y: r.y + 14, w: r.w - 12, h: r.h - 24, egg: 'clock-mainspring', kind: 'parch', text: 'The Mainspring: a gleaming gold spring the size of a wardrobe. A sign: "DO NOT WIND. LAST TIME, TUESDAY HAPPENED TWICE. NOBODY NOTICED. THAT IS THE PROBLEM."' } };
        if (!ST.solved && ax >= r.x && ax < r.x + r.w && ay >= r.y && ay < r.y + r.h) return { kind: 'static', s: { x: r.x, y: r.y, w: r.w, h: 8, kind: 'parch', stop: true, fn: function () { sc.say('A tall brass door, shut, with a gear for a lock. The gear is turning patiently, waiting for the right hour.', r.x + r.w / 2, r.y - 2, 'parch'); } } };
        return null;
      });
      sc.dyn.push(function (ax, ay) {          // the shut door
        if (ST.solved) return null; var r = art.doorR;
        if (ax >= r.x && ax < r.x + r.w && ay >= r.y && ay < r.y + r.h) return { kind: 'static', s: { x: r.x, y: r.y, w: r.w, h: 8, kind: 'parch', stop: true, fn: function () { sc.say(pick(['A tall brass door with a gear for a lock. The gear turns patiently, waiting for the right hour.', 'The Mainspring Door. Shut. Behind it, something large and golden hums to itself, in a time signature of its own.']), r.x + r.w / 2, r.y - 2, 'parch'); } } };
        return null;
      });
      // v22: the hatch to the Gearworks (above the spring), live once the Mainspring Door is up
      var hcu = (DOORU + DOORW / 2) / 16, hr = rectOf([P(hcu - 0.7, 0, HATCHV - 11), P(hcu + 0.7, 0, HATCHV - 11), P(hcu - 0.7, 0, HATCHV + 11), P(hcu + 0.7, 0, HATCHV + 11)]);
      art.hatchR = hr;
      sc.dyn.unshift(function (ax, ay) {
        if (!ST.solved || ck.door < 0.85) return null;
        if (ax >= hr.x && ax < hr.x + hr.w && ay >= hr.y && ay < hr.y + hr.h) return { kind: 'static', s: { x: hr.x, y: hr.y, w: hr.w, h: 6, kind: 'parch', stop: true, fn: function () {
          var rs = []; try { rs = GW.Interior.rooms(); } catch (e) { rs = []; }
          if (rs.indexOf('gearworks') >= 0) { if (sc.ambOff) sc.ambOff(); sc.say('The little round hatch squeaks open. A draught smelling of oil and old Tuesdays, and somewhere beyond it, a great deal of cheerful ticking.', hr.x + hr.w / 2, hr.y - 2, 'parch'); sc.gearT = 700; }
          else sc.say('A small round hatch behind the spring. A draught smelling of oil and old Tuesdays. It will not budge. Yet.', hr.x + hr.w / 2, hr.y - 2, 'parch');
        } } };
        return null;
      });
      if (ST.solved) { ck.door = 1; ck.doorImg.setAlpha(0).setY(-50); }
      if (!ST.solved && sc.sparks && sc.sparks['clock-mainspring']) sc.sparks['clock-mainspring'].setVisible(false);
      setDial(sc);
      sc.upT = 0; sc.gearT = 0; sc.ambOn = true; amb('setRoomAmbience', 'clockwork');
      var ambOff = function () { if (sc.ambOn) { sc.ambOn = false; amb('setRoomAmbience', null); } };
      sc.ambOff = ambOff; try { sc.events.once('shutdown', ambOff); sc.events.once('destroy', ambOff); } catch (e) { /* tick covers it */ }
      sc.stopsFn = function () { return STOPS; };
    },
    tick: function (sc, dt, t, time) {
      var ck = sc.ck, art = sc.art, i; if (!ck) return;
      if ((sc.closing || sc.upT > 0) && sc.ambOff) sc.ambOff();
      if (sc.upT > 0) { sc.upT -= dt; if (sc.upT <= 0) { sc.upT = 0; try { GW.Interior.go('dungeon-vault'); } catch (e) { /* stays here */ } return; } }
      if (sc.gearT > 0) { sc.gearT -= dt; if (sc.gearT <= 0) { sc.gearT = 0; try { GW.Interior.go('gearworks'); } catch (e) { /* stays here */ } return; } }   // v22
      ck.t += dt;
      // gears turn
      for (i = 0; i < ck.gears.length; i++) { var gr = ck.gears[i], fr = Math.floor(time / 90 * gr.sp * 0.5 + gr.ph * 3) % gr.n; if (gr.dir < 0) fr = (gr.n - 1 - fr); gr.im.setFrame('g' + ((fr % gr.n + gr.n) % gr.n)); }
      // the pendulum: a slow swing, a tiny pause at each end
      var ph = (time % 2400) / 2400 * Math.PI * 2, sw = Math.sin(ph); sw = Math.sign(sw) * Math.pow(Math.abs(sw), 0.8);
      ck.pend.setRotation(sw * 0.2);
      // the dial glow and the door
      if (ST.solved) { ck.dialGlow.setAlpha(0.45 + 0.12 * Math.sin(time / 300)); if (ck.openT > 0) { ck.door = Math.min(1, ck.door + dt / 1800); if (ck.door >= 1) ck.openT = 0; ck.doorImg.setY(-ck.door * 54).setAlpha(1 - Math.max(0, (ck.door - 0.55) / 0.45)); } else if (ck.door >= 1) ck.doorImg.setAlpha(0); if (ck.openT === 0 && ck.door < 1 && !ck.opening) { ck.door = 1; } }
      var sp = sc.sparks && sc.sparks['clock-mainspring']; if (sp) sp.setVisible(ST.solved && ck.door > 0.8);
      tickWarden(sc, ck, dt, time);
      critters(sc, ck, dt, time);
    }
  });

  // ---- Tickwick's day: pace, dust, water the fern, run down, be wound
  function tickClick(sc) {
    var ck = sc.ck, tk = ck.tick, p = P(tk.x, tk.y, 0);
    if (tk.mode === 'down') {
      tk.mode = 'dust'; tk.t = 3500; tk.downT = 0; tk.active = 0; tk.winding = 1200; sc.sparkBurst(p[0] + 2, p[1] - 26);
      sc.say(pick(TICK_UP), p[0], p[1] - 44, 'velda'); L.sfx('egg');
      sc.findEgg('clock-guardian-key');
      return;
    }
    if (ST.clicks >= 6 && !ST.solved && !tk.hinted) { tk.hinted = true; sc.say(pick(TICK_HINT), p[0], p[1] - 44, 'velda'); return; }
    sc.say(pick(TICK_LINES), p[0], p[1] - 44, 'velda');
    tk.t = Math.max(tk.t, 1800);
  }
  function tickWarden(sc, ck, dt, time) {
    var tk = ck.tick, im = tk.im, STOPS = ck.STOPS, p;
    tk.ft += dt; if (tk.ft > 240) { tk.ft = 0; tk.f++; }
    if (tk.winding > 0) tk.winding -= dt;
    if (tk.mode === 'down') {
      tk.downT += dt; im.setFrame('t6');
      if (tk.downT > 16000) { tk.mode = 'dust'; tk.t = 3000; tk.active = 0; p = P(tk.x, tk.y, 0); sc.say(pick(TICK_UP), p[0], p[1] - 44, 'velda'); }
      else if (Math.floor(tk.downT / 4200) !== Math.floor((tk.downT - dt) / 4200)) { p = P(tk.x, tk.y, 0); sc.puff(p[0] - 2, p[1] - 30, 'gwi-zzz', -9, 2200, 5260); }
    } else if (tk.mode === 'walk') {
      var to = STOPS[tk.stop], dx = to[0] - tk.x, dy = to[1] - tk.y, d = Math.hypot(dx, dy), stp = 0.8 * dt / 1000;
      if (d <= stp) { tk.x = to[0]; tk.y = to[1]; tk.mode = 'dust'; tk.t = 4500 + Math.random() * 3500; }
      else { tk.x += dx / d * stp; tk.y += dy / d * stp; var cx = tk.x - CLK[0], cy = tk.y - CLK[1], cr = Math.hypot(cx, cy), KR = DR + 0.45; if (cr < KR && cr > 0.001) { tk.x = CLK[0] + cx / cr * KR; tk.y = CLK[1] + cy / cr * KR; } }   // v18.1: walk round the floor dial, never over its hands
      im.setFrame('t' + (2 + (tk.f & 1)));
      tk.active += dt;
    } else {
      im.setFrame(tk.winding > 0 ? 't0' : 't' + (4 + (tk.f & 1)));
      tk.t -= dt; tk.active += dt; tk.lineT -= dt;
      if (tk.t <= 0) { tk.stop = (tk.stop + 1 + Math.floor(Math.random() * 3)) % STOPS.length; tk.mode = 'walk'; }
      if (tk.lineT <= 0 && !sc.hush()) { tk.lineT = 16000 + Math.random() * 12000; p = P(tk.x, tk.y, 0); if (Math.random() < 0.5) sc.say(pick(HINTS_TICK), p[0], p[1] - 44, 'velda'); }
      if (tk.active > 42000) { tk.mode = 'down'; tk.downT = 0; p = P(tk.x, tk.y, 0); sc.say(pick(TICK_DOWN), p[0], p[1] - 44, 'velda'); }
    }
    p = P(tk.x, tk.y, 0);
    im.setPosition(Math.round(p[0]), Math.round(p[1] + 1)).setDepth(100 + (tk.x + tk.y) * 10);
    var sp = sc.sparks && sc.sparks['clock-guardian-key']; if (sp) sp.setPosition(p[0] - 8, p[1] - 22 + (tk.mode === 'down' ? 6 : 0));
  }
  function critters(sc, ck, dt, time) {
    var be = ck.beetle, sn = ck.snail, wr = ck.wren, p;
    // the beetle: short scuttles between random floor spots
    be.t -= dt; be.ft += dt;
    if (Math.hypot(be.tx - be.x, be.ty - be.y) > 0.06) {
      var bd = Math.hypot(be.tx - be.x, be.ty - be.y), bs = 1.15 * dt / 1000; be.x += (be.tx - be.x) / bd * bs; be.y += (be.ty - be.y) / bd * bs; var bcx = be.x - CLK[0], bcy = be.y - CLK[1], bcr = Math.hypot(bcx, bcy); if (bcr < DR + 0.4 && bcr > 0.001) { be.x = CLK[0] + bcx / bcr * (DR + 0.4); be.y = CLK[1] + bcy / bcr * (DR + 0.4); } if (be.ft > 90) { be.ft = 0; be.f ^= 1; } be.flip = (be.tx - be.x) - (be.ty - be.y) < 0;
    } else if (be.t <= 0) { be.t = 1800 + Math.random() * 3600; be.tx = 4.4 + Math.random() * 6.4; be.ty = 2.4 + Math.random() * 6; if (Math.hypot(be.tx - CLK[0], be.ty - CLK[1]) < DR + 0.5) { be.tx = 10.2; be.ty = 7.6; } }
    p = P(be.x, be.y, 0); be.im.setFrame('b' + be.f).setPosition(Math.round(p[0]), Math.round(p[1] + 1)).setDepth(100 + (be.x + be.y) * 10).setFlipX(be.flip);
    // the snail: very slowly along the lip of the pit; tucks into its shell when tapped
    sn.t -= dt;
    if (sn.mode === 'tuck') { sn.tuck -= dt; sn.im.setFrame('s2'); if (sn.tuck <= 0) sn.mode = 'crawl'; }
    else {
      var sd = Math.hypot(sn.tx - sn.x, sn.ty - sn.y);
      if (sd > 0.04) { sn.x += (sn.tx - sn.x) / sd * 0.1 * dt / 1000; sn.y += (sn.ty - sn.y) / sd * 0.1 * dt / 1000; sn.im.setFrame('s' + (Math.floor(time / 700) & 1)); }
      else if (sn.t <= 0) { sn.t = 4000; sn.tx = 3.9 + Math.random() * 0.4; sn.ty = 2.0 + Math.random() * 6.4; }
      else sn.im.setFrame('s0');
    }
    p = P(sn.x, sn.y, 0); sn.im.setPosition(Math.round(p[0]), Math.round(p[1] + 1)).setDepth(100 + (sn.x + sn.y) * 10);
    // the wren: perches on the wall brackets, flits between them, chimes now and then
    wr.t -= dt; wr.chime -= dt;
    if (wr.fly > 0) {
      wr.fly -= dt; var u = 1 - Math.max(0, wr.fly) / 900, a = wr.per[wr.from], b = wr.per[wr.to];
      wr.im.setPosition(Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 14)).setFrame('w' + (Math.floor(time / 70) & 1)).setFlipX(b[0] < a[0]);
      if (wr.fly <= 0) { wr.fly = 0; wr.at = wr.to; wr.t = 5000 + Math.random() * 7000; }
    } else {
      var pp = wr.per[wr.at]; wr.im.setPosition(Math.round(pp[0]), Math.round(pp[1])).setFrame(wr.sing > 0 ? 'w2' : 'w0');
      if (wr.sing > 0) wr.sing -= dt;
      if (wr.chime <= 0) { wr.chime = 24000 + Math.random() * 20000; wr.sing = 900; L.sfx('click'); sc.burst(pp[0], pp[1] - 12, 'gwi-sparkle', 4, [0xf6d878, 0xffffff], 22); }
      else if (wr.t <= 0) { wr.from = wr.at; wr.to = (wr.at + 1 + Math.floor(Math.random() * 3)) % wr.per.length; wr.fly = 900; }
    }
  }

  // ------------------------------------------------------------------ eggs (labels are also in index.html's EGGS list)
  GW.Interior.EGGS.push(
    { id: 'clock-lost-minutes', room: 'dungeon-clock', label: 'A shelf of jars labelled "MINUTES (LOST)". One jar holds eleven. They are all very small and very late.' },
    { id: 'clock-pendulum-thought', room: 'dungeon-clock', label: 'The great pendulum pauses, just for a beat, at the top of every swing, to ask itself "Is this it?" Then it carries on.' },
    { id: 'clock-spare-hours', room: 'dungeon-clock', label: 'A cabinet of drawers marked SPARE HOURS, Monday to Sunday. Tuesday is empty. A note: "BORROWED. BACK BY THREE."' },
    { id: 'clock-cog-fern', room: 'dungeon-clock', label: 'A potted cog-fern whose leaves are tiny gears that click when you pat them. Tag: "Water weekly. Oil monthly. Wind never."' },
    { id: 'clock-guardian-key', room: 'dungeon-clock', label: 'Tickwick, the clockwork warden, has a wind-up key in his side, tagged: "PROPERTY OF TICKWICK. IF FOUND, PLEASE WIND."' },
    { id: 'clock-mainspring', room: 'dungeon-clock', label: 'The Mainspring: a gold spring the size of a wardrobe. Sign: "DO NOT WIND. LAST TIME, TUESDAY HAPPENED TWICE. NOBODY NOTICED. THAT IS THE PROBLEM."' }
  );
})();
