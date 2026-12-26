/* Griffinwood Village - js/interior.js (v4; v10: in-room bubble cap + time-jump hush, owlery/barracks via interior-owlery.js / interior-barracks.js)
 * Building interiors (v5). Framework + the potion shop "The Gilded Flask" (Mistress Velda, Potioner).
 * Other rooms register with GW.Interior.addRoom(def) (see js/interior-cottage.js, loaded after this file).
 *   GW.Interior.install(villageScene, { getTime, onEgg, onInfo, eggs, onSight })  (v11: onSight(id) reports 'fluffikins' / 'cellar-mimic' from the dungeon)  click/tap zones on every room's building
 *   GW.Interior.open('shop' | 'cottage') / GW.Interior.close() / GW.Interior.isOpen() / GW.Interior.current()
 * The room is a Phaser scene added at runtime over the village. All art is original and painted on
 * canvases at art resolution (1 AP = 2 village world px), shown with NEAREST filtering. A main camera
 * zooms the room to fit the viewport; a second camera draws crisp UI (bubbles, close button, title).
 * Input inside the room is hit-tested by hand (no Phaser interactive objects), so a drag never clicks.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  var KEY = 'gw-interior', EGG_KEY = 'griffinwood-eggs-v1';
  var MAX_BUBBLES = 3, QUIET_MS = 2000;          // v10: in-room bubble cap and the hush after a time jump

  // ------------------------------------------------------------------ small helpers
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g, w: w, h: h }; }
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function hx(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(a, b, t) { var A = hx(a), B = hx(b), o = '#', i, v; for (i = 0; i < 3; i++) { v = Math.round(A[i] + (B[i] - A[i]) * t); o += (v < 16 ? '0' : '') + v.toString(16); } return o; }
  function poly(g, pts, col) {
    if (REC) recFace(pts);
    var y0 = 1e9, y1 = -1e9, i, n = pts.length; g.fillStyle = col;
    for (i = 0; i < n; i++) { y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
    for (var y = Math.floor(y0); y < y1; y++) {
      var xs = [], yc = y + 0.5;
      for (i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) { var xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); if (xb > xa) g.fillRect(xa, y, xb - xa, 1); }
    }
  }
  function line(g, x0, y0, x1, y1, col) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; g.fillStyle = col; for (var i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); }
  function inPoly(pts, x, y) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function smooth(a, b, x) { var k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }
  function safe(fn) { try { return fn(); } catch (e) { if (window.console) console.warn('[GW.Interior]', e); return null; } }
  function halo(g, x, y, r, col, a0) {           // banded radial glow, for an ADD layer
    var C = hx(col);
    for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) {
      var d = Math.sqrt(i * i + j * j) / r; if (d >= 1) continue;
      var a = Math.round(Math.pow(1 - d, 1.7) * 5) / 5 * (a0 || 0.6); if (a <= 0) continue;
      g.fillStyle = 'rgba(' + C[0] + ',' + C[1] + ',' + C[2] + ',' + a.toFixed(2) + ')'; g.fillRect(Math.round(x + i), Math.round(y + j), 1, 1);
    }
  }

  // ------------------------------------------------------------------ palette (shared with js/buildings.js)
  var WOOD = '#8a5a3a', WOODH = '#a9744a', WOODD = '#5e3a26', WOODX = '#3a2218';
  var PLA = ['#fff5dc', '#f3e4c2', '#e2cfa8'], PLAS = ['#e2cdab', '#d2bb98', '#bba383'];
  var GOLD = '#f2c44e', GOLDH = '#fde79a', GOLDD = '#b98628', PUR = '#6c40b4', PURD = '#4c2a88', PURH = '#8a5fd0';
  var STONE = ['#e9e2d2', '#c2b8a6', '#978b7d', '#6a5f58'], OUT = '#3a2a3a', IRON = ['#7a8198', '#4d5266', '#2f3344', '#1e2030'];
  var POTS = ['#b46ae0', '#5fd0a0', '#f07a9a', '#6fa0f0', '#f5c040', '#7fe0e8', '#ff9a4a', '#9be06a', '#e8607a'];

  // ------------------------------------------------------------------ room geometry (AP)
  // Room geometry is per room (the hall is bigger); setGeom() switches it before a room is painted or shown.
  var NX, NY, OX, OY, WH, RW, RH, OUTLINE, CB, GEOM_KEY = '';
  function setGeom(gm) {
    gm = gm || {}; var nx = gm.nx || 8, ny = gm.ny || 7, wh = gm.wh || 92, key = nx + 'x' + ny + 'x' + wh;
    if (key === GEOM_KEY) return; GEOM_KEY = key;
    NX = nx; NY = ny; WH = wh; OX = NY * 16 + 12; OY = WH + 14; RW = (NX + NY) * 16 + 24; RH = OY + (NX + NY) * 8 + 18;
    OUTLINE = [[OX - NY * 16 - 4, OY + NY * 8 - WH - 2], [OX, OY - WH - 4], [OX + NX * 16 + 4, OY + NX * 8 - WH - 2], [OX + NX * 16 + 4, OY + NX * 8 + 10], [OX + (NX - NY) * 16, OY + (NX + NY) * 8 + 12], [OX - NY * 16 - 4, OY + NY * 8 + 12]];
    CB = { x: 4, y: 6, w: RW - 8, h: RH - 10 };
  }
  setGeom();
  function P(ix, iy, z) { var r = [OX + (ix - iy) * 16, OY + (ix + iy) * 8 - (z || 0)]; if (REC) REC.tag.set(r, [ix, iy, z || 0]); return r; }
  // v33.1: the furniture map. While a room paints, every vertical face that stands on the floor (some corners at z 0, some above)
  //   leaves its floor edge behind; paired edges become footprints (art.solids, grid rects [x0, y0, x1, y1]), and people detour round them.
  var REC = null;
  function recFace(pts) {
    var lo = [], hi = 0, hz = 0, i, t;
    for (i = 0; i < pts.length; i++) { t = REC.tag.get(pts[i]); if (!t) return; if (t[2] <= 1) lo.push(t); else { hi++; hz = Math.max(hz, t[2]); } }
    if (lo.length < 2 || !hi) return;
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; lo.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    if (x1 - x0 < 0.02 && y1 - y0 < 0.02) return;
    REC.segs.push([x0, y0, x1, y1, hz]);
  }
  // furniture taller than this many px is lifted out of the background so people can pass behind it (art.solids[i][4] = its height)
  function solidsFrom(segs, gm) {
    var nx = (gm && gm.nx) || NX, ny = (gm && gm.ny) || NY, out = [], used = [], i, j, e = 0.03;
    for (i = 0; i < segs.length; i++) {               // pair an x-running edge (front) with a y-running edge (side) sharing a corner
      var a = segs[i]; if (used[i] || a[3] - a[1] > e) continue;
      for (j = 0; j < segs.length; j++) {
        var b = segs[j]; if (used[j] || j === i || b[2] - b[0] > e) continue;
        if (Math.abs(b[0] - a[2]) < e && Math.abs(b[3] - a[1]) < e) { out.push([a[0], b[1], a[2], a[1], Math.max(a[4] || 0, b[4] || 0)]); used[i] = used[j] = 1; break; }
      }
    }
    for (i = 0; i < segs.length; i++) if (!used[i]) {  // a lone face: assume a shallow piece behind it (away from the viewer)
      var c = segs[i]; if (c[3] - c[1] < e) out.push([c[0], c[1] - 0.25, c[2], c[1], c[4] || 0]); else out.push([c[0] - 0.25, c[1], c[0], c[3], c[4] || 0]);
    }
    return out.filter(function (r) {
      var w = r[2] - r[0], h = r[3] - r[1];
      if (w < 0.04 || h < 0.04) return false;                       // slivers
      if (r[2] <= 0.2 || r[3] <= 0.2) return false;                 // the walls themselves
      if (w * h > nx * ny * 0.6) return false;                      // the room's own floor or foundation
      return r[0] < nx && r[1] < ny;
    });
  }
  function foundation(g, T) {         // a board edge over two courses of stone, hard bottom edge: no posts or stilts
    var r = rng(55), faces = [[P(-T, NY), P(NX, NY), '#cdbb98', '#a8987c', '#5e3a26'], [P(NX, NY), P(NX, -T), '#9c8a74', '#7c6c5c', '#4a2c1c']];
    faces.forEach(function (f) {
      var a = f[0], b = f[1], n = Math.abs(b[0] - a[0]), x = 3, k = 0;
      poly(g, [a, b, [b[0], b[1] + 3], [a[0], a[1] + 3]], f[4]);
      poly(g, [[a[0], a[1] + 3], [b[0], b[1] + 3], [b[0], b[1] + 9], [a[0], a[1] + 9]], f[2]);
      line(g, a[0], a[1] + 6, b[0], b[1] + 6, f[3]); line(g, a[0], a[1] + 9, b[0], b[1] + 9, mix(f[3], '#2a1830', 0.45));
      while (x < n - 3) { var t = x / n, px = Math.round(a[0] + (b[0] - a[0]) * t), py = Math.round(a[1] + (b[1] - a[1]) * t), dy = (b[1] - a[1]) / (b[0] - a[0]);
        if (k & 1) R(g, px, py + 7, 1, 2, f[3]); else R(g, px, py + 4, 1, 2, f[3]); x += 4 + (r() * 3 | 0); k++; void dy; }
    });
  }
  /* roomKit(o): floor, walls, window, door, caps and foundation, plus drawing helpers bound to the canvases.
   * o: { seed, planks:[light, dark, knot, seam, edge], rug(ix,iy)->colour|null, plaster:[lit pal, shade pal], wains:{base,panel,hi,lo,rail},
   *      postsR, postsL:[[u,w]], door:{u0}, decor(WR, WL, arch) } */
  function roomKit(o) {
    o = o || {};
    var rnd = rng(o.seed || 4242), bg = mk(RW, RH), g = bg.g, glow = mk(RW, RH), gg = glow.g, magic = mk(RW, RH), mg = magic.g;
    var art = { bg: bg, glow: glow, magic: magic, statics: [], bottles: [], flames: [], eggs: {} };
    var PL = o.planks || ['#b88250', '#9a663e', '#7a4a2a', '#6a4026', '#d49a62'], WN = o.wains || { base: WOODD, panel: WOOD, hi: WOODH, lo: '#4a2c1c', rail: WOODH, mid: '#7a4c30' };
    // ---- floor planks + rug, per pixel
    var x, y, i;
    for (y = 0; y < RH; y++) for (x = 0; x < RW; x++) {
      var u = (x + 0.5 - OX) / 16, v = (y + 0.5 - OY) / 8, ix = (u + v) / 2, iy = (v - u) / 2;
      if (ix < 0 || iy < 0 || ix > NX || iy > NY) continue;
      var row = Math.floor(iy / 0.3), fv = iy / 0.3 - row, off = (row * 1.37) % 2.2, seg = Math.floor((ix + off) / 2.2), fu = (ix + off) / 2.2 - seg;
      var t = ((row * 7 + seg * 13) % 5) / 5, c = mix(PL[0], PL[1], t);
      if (Math.sin(ix * 9 + row * 3) > 0.86) c = mix(c, PL[2], 0.45);
      if (fv < 0.17) c = PL[3]; else if (fv < 0.3) c = mix(c, PL[4], 0.35);
      if (fu < 0.012) c = PL[3];
      if (((x * 7 + y * 13) % 11) === 0) c = mix(c, '#5e3a26', 0.25);
      if (o.floorFn) c = o.floorFn(ix, iy, x, y);
      var ao = Math.max(0, 1 - Math.min(ix, iy) / 0.9); if (ao > 0) c = mix(c, '#3a2430', 0.42 * ao);
      var band = o.rug ? o.rug(ix, iy) : null;
      if (band) { if (((x + y) & 3) === 0) band = mix(band, '#000000', 0.12); c = band; }
      R(g, x, y, 1, 1, c);
    }
    // ---- walls (painted in wall space, then sheared onto the iso walls)
    function wallSpace(len, lit) {
      var w = mk(len, WH), wg = w.g, pal = (o.plaster || [PLA, PLAS])[lit ? 0 : 1], dk = lit ? 0 : 0.18, r2 = rng(lit ? 11 : 12);
      function D(c) { return dk ? mix(c, '#3a2430', dk) : c; }
      var F = function (x0, v0, ww, hh, c) { R(wg, x0, WH - v0 - hh, ww, hh, c); };
      if (o.wallPaint) { o.wallPaint(F, D, len, lit, r2); return { c: w, F: F, D: D }; }
      F(0, 27, len, WH - 27, pal[1]);
      for (i = 0; i < len * WH / 11; i++) F(r2() * len | 0, 27 + (r2() * (WH - 27) | 0), 1, 1, pal[r2() < 0.5 ? 0 : 2]);
      for (i = 0; i < len / 6; i++) F(r2() * len | 0, 30 + (r2() * (WH - 40) | 0), 3, 1, pal[2]);
      F(0, 0, len, 27, D(WN.base));
      for (var px0 = 2; px0 < len - 4; px0 += 21) { F(px0, 3, 18, 19, D(WN.panel)); F(px0, 21, 18, 1, D(WN.hi)); F(px0, 3, 1, 19, D(WN.hi)); F(px0 + 17, 3, 1, 19, D(WN.lo)); F(px0, 3, 18, 1, D(WN.lo)); F(px0 + 4, 10, 10, 1, D(WN.mid)); }
      F(0, 24, len, 3, D(WN.rail)); F(0, 24, len, 1, D(WN.lo)); F(0, 0, len, 2, D(WOODX));
      F(0, WH - 7, len, 7, D(WOOD)); F(0, WH - 2, len, 1, D(WOODH)); F(0, WH - 7, len, 1, D(WOODD));
      return { c: w, F: F, D: D };
    }
    function shear(src, left) {   // left wall runs from the corner to the lower left, right wall to the lower right
      for (var u2 = 0; u2 < src.c.w; u2++) g.drawImage(src.c.c, u2, 0, 1, WH, left ? OX - 1 - u2 : OX + u2, OY + Math.floor(u2 / 2) - WH, 1, WH);
    }
    var WR = wallSpace(NX * 16, true), WL = wallSpace(NY * 16, false);
    (o.postsR || (o.wallPaint ? [] : [[0, 3], [40, 3], [96, 3], [125, 3]])).forEach(function (p) { WR.F(p[0], 27, p[1], WH - 34, WOOD); WR.F(p[0], 27, 1, WH - 34, WOODH); });
    (o.postsL || (o.wallPaint ? [] : [[0, 3], [52, 3], [84, 3], [109, 3]])).forEach(function (p) { WL.F(p[0], 27, p[1], WH - 34, WL.D(WOOD)); WL.F(p[0] + p[1] - 1, 27, 1, WH - 34, WL.D(WOODD)); });
    // window on the right wall (u 56..84) and a door on the left wall (u0..u0+24)
    function arch(F, u0, w, v0, h, col) { var r = w / 2; for (var k = 0; k < w; k++) { var dx = k + 0.5 - r, top = v0 + h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); F(u0 + k, v0, 1, Math.round(top - v0), col); } }
    if (!o.noWindow) { arch(WR.F, 54, 32, 33, 47, WOODX); arch(WR.F, 56, 28, 35, 43, WOODD); }
    var du = (o.door && o.door.u0) || 57;
    if (!o.door || !o.door.none) arch(WL.F, du, 24, 0, 48, WL.D(WOODX)); arch(WL.F, du + 2, 20, 2, 44, WL.D('#7a4a2e'));
    for (i = du + 4; i < du + 22; i += 4) WL.F(i, 2, 1, 40, WL.D('#5a3420'));
    WL.F(du + 2, 12, 20, 2, WL.D(IRON[1])); WL.F(du + 2, 32, 20, 2, WL.D(IRON[1])); WL.F(du + 17, 20, 2, 3, GOLDD); WL.F(du + 16, 19, 1, 1, GOLD);
    if (o.decor) o.decor(WR, WL, arch);
    shear(WR, false); shear(WL, true);
    // wall caps (thickness) and front cross-sections
    var T = 0.28;
    poly(g, [P(0, 0, WH), P(NX, 0, WH), P(NX, -T, WH), P(-T, -T, WH), P(-T, NY, WH), P(0, NY, WH)], '#6e4630');
    line(g, P(0, 0, WH)[0], P(0, 0, WH)[1], P(NX, 0, WH)[0], P(NX, 0, WH)[1], WOODH); line(g, P(0, 0, WH)[0] - 1, P(0, 0, WH)[1], P(0, NY, WH)[0], P(0, NY, WH)[1], WOODH);
    poly(g, [P(NX, 0, 0), P(NX, -T, 0), P(NX, -T, WH), P(NX, 0, WH)], '#b59a7c'); poly(g, [P(NX, 0, 0), P(NX, -T, 0), P(NX, -T, 26), P(NX, 0, 26)], WOODX);
    poly(g, [P(0, NY, 0), P(-T, NY, 0), P(-T, NY, WH), P(0, NY, WH)], '#cdb593'); poly(g, [P(0, NY, 0), P(-T, NY, 0), P(-T, NY, 26), P(0, NY, 26)], '#4a2c1c');
    // floor edge: a solid board and a low stone plinth (staggered courses, no posts), fading into the drop shadow
    foundation(g, T);

    // ---- helpers bound to this room's canvases
    function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
    var BKIND = 0;
    function bottle(cx, yb, kind, col, glowy) {
      var dark = mix(col, '#2a1838', 0.45), lite = mix(col, '#ffffff', 0.45), w, h, x0;
      var shapes = [
        [[1, 2], [2, 1], [2, 1], [0, 5], [0, 5], [0, 5], [1, 3]],          // round flask   [x, width] rows top->bottom
        [[1, 1], [0, 3], [0, 3], [0, 3], [0, 3], [0, 3], [0, 3], [0, 3]],  // tall vial
        [[0, 5], [1, 3], [0, 5], [0, 5], [0, 5], [0, 5]],                  // square jar
        [[2, 1], [2, 1], [1, 3], [1, 3], [0, 5], [0, 5]],                  // conical
        [[1, 1], [0, 3], [0, 3], [0, 3]]                                   // little round
      ];
      var s = shapes[kind % shapes.length]; h = s.length; w = 5; x0 = Math.round(cx - 2);
      if (kind % 5 === 1 || kind % 5 === 4) { w = 3; x0 = Math.round(cx - 1); }
      var top = yb - h;
      s.forEach(function (r, j) { R(g, x0 - 1 + r[0], top + j, r[1] + 2, 1, OUT); });
      R(g, x0 + s[0][0], top - 1, s[0][1], 1, OUT); R(g, x0 + s[h - 1][0], yb, s[h - 1][1], 1, OUT);
      s.forEach(function (r, j) {
        var yy = top + j, c2 = j < 1 ? (kind % 5 === 2 ? '#b0703a' : '#c79460') : (j < 2 && kind % 5 !== 1 ? mix(lite, '#e8f4ff', 0.5) : (j === h - 1 ? dark : col));
        R(g, x0 + r[0], yy, r[1], 1, c2);
        if (glowy && j > 1) { mg.fillStyle = col; mg.fillRect(x0 + r[0], yy, r[1], 1); }
      });
      R(g, x0 + s[h - 2][0], yb - 3, 1, 1, '#ffffff'); if (w > 3) R(g, x0 + s[h - 2][0] + 1, yb - 2, 1, 1, lite);
      if (glowy) halo(mg, x0 + w / 2, yb - h / 2, 7, col, 0.35);
      return { x: x0 - 1, y: top - 1, w: w + 2, h: h + 2 };
    }
    function books(cx, yb, n, r3) {
      var bx = Math.round(cx - n * 1.5);
      for (var k = 0; k < n; k++) { var hh = 6 + (r3() * 4 | 0), col = [PUR, '#3f7a78', '#a8433f', GOLDD, '#4e6394'][(r3() * 5) | 0]; R(g, bx + k * 2, yb - hh, 2, hh, OUT); R(g, bx + k * 2, yb - hh + 1, 1, hh - 1, col); R(g, bx + k * 2, yb - hh + 3, 1, 1, GOLDH); }
    }
    function shelf(wall, a0, a1, zs, seed, lit, fill) {
      var r3 = rng(seed), d = 0.42, ztop = zs[zs.length - 1] + 14, pw = lit ? WOOD : mix(WOOD, '#2a1830', 0.2), pd = lit ? WOODD : mix(WOODD, '#2a1830', 0.25);
      poly(g, [W(wall, a0, 0, 0), W(wall, a1, 0, 0), W(wall, a1, 0, ztop), W(wall, a0, 0, ztop)], mix(pd, '#2a1830', 0.25));
      for (var zz = 4; zz < ztop; zz += 5) { var p0 = W(wall, a0, 0, zz), p1 = W(wall, a1, 0, zz); line(g, p0[0], p0[1], p1[0], p1[1], mix(pd, '#2a1830', 0.4)); }
      [a0, a1].forEach(function (a) { poly(g, [W(wall, a, 0, 0), W(wall, a, d, 0), W(wall, a, d, ztop), W(wall, a, 0, ztop)], pw); var e0 = W(wall, a, d, 0), e1 = W(wall, a, d, ztop); line(g, e0[0], e0[1], e1[0], e1[1], WOODH); });
      // cupboard below the first board
      poly(g, [W(wall, a0, d, 0), W(wall, a1, d, 0), W(wall, a1, d, zs[0]), W(wall, a0, d, zs[0])], pw);
      var nDoors = Math.max(1, Math.round((a1 - a0) / 1.1));
      for (var k = 0; k < nDoors; k++) {
        var da = a0 + 0.1 + k * (a1 - a0 - 0.2) / nDoors, db = da + (a1 - a0 - 0.2) / nDoors - 0.08;
        poly(g, [W(wall, da, d, 2), W(wall, db, d, 2), W(wall, db, d, zs[0] - 2), W(wall, da, d, zs[0] - 2)], pd);
        poly(g, [W(wall, da + 0.06, d, 3), W(wall, db - 0.06, d, 3), W(wall, db - 0.06, d, zs[0] - 3), W(wall, da + 0.06, d, zs[0] - 3)], lit ? WOODH : WOOD);
        var kn = W(wall, (da + db) / 2 + (k % 2 ? -0.18 : 0.18), d, zs[0] / 2); R(g, kn[0], kn[1], 1, 2, GOLD);
      }
      zs.concat([ztop]).forEach(function (z, zi) {
        poly(g, [W(wall, a0, 0, z), W(wall, a1, 0, z), W(wall, a1, d + 0.04, z), W(wall, a0, d + 0.04, z)], lit ? WOODH : WOOD);
        poly(g, [W(wall, a0, d + 0.04, z), W(wall, a1, d + 0.04, z), W(wall, a1, d + 0.04, z - 2), W(wall, a0, d + 0.04, z - 2)], pd);
        if (zi >= zs.length) return;
        var a = a0 + 0.14;
        while (a < a1 - 0.14) {
          var p = W(wall, a, d * 0.55, z), q = r3();
          if (fill) { a += fill(p, r3, zi) || 0.3; continue; }
          if (q < 0.1) { books(p[0], p[1], 3 + (r3() * 2 | 0), r3); a += 0.42; continue; }
          var kind = BKIND++ % 5, col = POTS[(r3() * POTS.length) | 0], glowy = r3() < 0.5;
          var rect = bottle(p[0], p[1], kind, col, glowy);
          art.bottles.push(rect);
          a += (kind % 5 === 1 || kind % 5 === 4) ? 0.2 + r3() * 0.08 : 0.3 + r3() * 0.1;
        }
      });
      return ztop;
    }
    function candle(x0, y0, h, holder) {
      if (holder) { R(g, x0 - 3, y0, 7, 2, GOLDD); R(g, x0 - 2, y0, 5, 1, GOLD); }
      R(g, x0 - 1, y0 - h, 3, h, '#fff1d8'); R(g, x0 + 1, y0 - h, 1, h, '#e6cfa8'); R(g, x0 - 1, y0 - h, 1, 2, '#ffffff');
      art.flames.push([x0, y0 - h]); halo(gg, x0 + 0.5, y0 - h - 2, 22, '#ffb860', 0.55);
    }
    var HERB = [['#5aa852', '#3b8246'], ['#9a7ac8', '#6a4a98'], ['#c8a050', '#8a6a30'], ['#7fbf6a', '#4f8f48'], ['#e6dcc4', '#b8aa8a']];
    function herb(p, k, len) {
      line(g, p[0], p[1], p[0], p[1] + len, '#6e5346'); var hb = HERB[k % HERB.length], yy = p[1] + len, r4 = rng(900 + k * 17);
      if (k % 5 === 4) { for (var j = 0; j < 4; j++) { R(g, p[0] - 2 + (j & 1), yy + j * 3, 5, 3, OUT); R(g, p[0] - 1 + (j & 1), yy + j * 3 + 1, 3, 2, j & 1 ? '#f3ead6' : '#e6dcc4'); R(g, p[0] + (j & 1), yy + j * 3 + 1, 1, 1, '#ffffff'); } return; }
      for (var st = -2; st <= 2; st++) line(g, p[0], yy + 1, p[0] + st * 1.5, yy + 6, mix(hb[1], '#4a3020', 0.4));
      for (var l = 0; l < 26; l++) {
        var ly = 3 + (r4() * 10 | 0), spread = ly < 4 ? 1.5 : ly < 8 ? 3.5 : 4.5 - (ly - 8) * 0.6, lx = Math.round((r4() * 2 - 1) * spread);
        R(g, p[0] + lx, yy + ly, 1 + (r4() < 0.4 ? 1 : 0), 1 + (r4() < 0.5 ? 1 : 0), r4() < 0.3 ? hb[1] : hb[0]);
      }
      if (k % 5 === 1) for (l = 0; l < 6; l++) R(g, p[0] - 3 + (l * 5) % 7, yy + 10 + (l & 1), 1, 2, '#d8b4ff');
      R(g, p[0] - 1, yy, 3, 2, '#a8433f'); R(g, p[0] - 1, yy, 1, 1, '#d86a5a'); R(g, p[0] - 1 + (k % 3), yy + 6, 1, 1, '#ffffff');
    }
    function isoBox(x0, y0, x1, y1, z0, z1, top, l, r) {
      poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], l); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], r);
      poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
    }
    function shadow(cx, cy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w2 = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w2, c[1] + j, w2 * 2, 1); } }
    return { art: art, g: g, gg: gg, mg: mg, rnd: rnd, W: W, bottle: bottle, books: books, shelf: shelf, candle: candle, herb: herb, isoBox: isoBox, shadow: shadow, HERB: HERB };
  }
  function finishKit(K) {
    var g = K.g, gg = K.gg, mg = K.mg;
    // ceiling shadow on the upper walls, then keep every glow inside the room
    var gr = g.createLinearGradient(0, OY - WH, 0, OY - WH + 46); gr.addColorStop(0, 'rgba(46,24,44,0.42)'); gr.addColorStop(1, 'rgba(46,24,44,0)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, RW, OY); 
    var gl2 = g.createLinearGradient(OX - 116, 0, OX, 0); gl2.addColorStop(0, 'rgba(46,24,44,0.18)'); gl2.addColorStop(1, 'rgba(46,24,44,0)'); g.fillStyle = gl2; g.fillRect(0, 0, OX, RH);
    g.globalCompositeOperation = 'source-over';
    [gg, mg].forEach(function (c) { c.globalCompositeOperation = 'destination-in'; c.fillStyle = '#fff'; c.beginPath(); OUTLINE.forEach(function (q, j) { if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; });
  }

  // ------------------------------------------------------------------ the potion shop
  var SHOP_ART = null;
  function paintShopRoom() {
    if (SHOP_ART && !SHOP_ART._freed) return SHOP_ART;
    var K = roomKit({ seed: 4242, rug: function (ix, iy) {
      var rx = (ix - 2.9) / 1.35, ry = (iy - 5.25) / 1.0, rd = Math.sqrt(rx * rx + ry * ry); if (rd >= 1) return null;
      var band = rd > 0.88 ? PURD : rd > 0.8 ? GOLD : rd > 0.62 ? '#8a3a5a' : rd > 0.55 ? GOLDD : rd > 0.3 ? '#3f7a78' : rd > 0.2 ? GOLD : '#a84a6a';
      if (rd > 0.62 && rd < 0.8 && ((Math.round(Math.atan2(ry, rx) * 6) & 1) === 0)) band = '#a8506e';
      return band;
    } });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, W = K.W, shelf = K.shelf, candle = K.candle, herb = K.herb, isoBox = K.isoBox, shadow = K.shadow, i, y;
    var topL = shelf('L', 0.35, 2.95, [16, 36, 54, 72], 31, false);
    shelf('R', 0.45, 2.95, [16, 38, 58], 32, true);
    shelf('R', 5.55, 7.75, [16, 36, 56], 33, true);
    // window sill + pot of herbs, sill candle
    poly(g, [P(3.4, 0, 34), P(5.3, 0, 34), P(5.3, 0.3, 34), P(3.4, 0.3, 34)], WOODH); poly(g, [P(3.4, 0.3, 34), P(5.3, 0.3, 34), P(5.3, 0.3, 31), P(3.4, 0.3, 31)], WOODD);
    var sp = P(3.75, 0.18, 34); R(g, sp[0] - 4, sp[1] - 5, 8, 5, '#b8603a'); R(g, sp[0] - 4, sp[1] - 5, 8, 1, '#d8804a'); [[-3, -9], [-1, -11], [1, -10], [3, -8], [0, -8], [-2, -7], [2, -6]].forEach(function (o) { R(g, sp[0] + o[0], sp[1] + o[1], 1, 4, o[0] & 1 ? '#5aa852' : '#3b8246'); });
    var sc = P(5.15, 0.16, 34); candle(sc[0], sc[1], 5, true);
    // red potion on the top-left shelf (Easter egg) and a wall sconce pair by the window
    var rp = W('L', 0.75, 0.25, topL); R(g, rp[0] - 3, rp[1] - 1, 7, 1, OUT);
    [[-1, -10, 3], [-2, -9, 5], [-3, -8, 7], [-3, -7, 7], [-3, -6, 7], [-3, -5, 7], [-3, -4, 7], [-2, -3, 5]].forEach(function (r) { R(g, rp[0] + r[0] - 1, rp[1] + r[1], r[2] + 2, 1, OUT); });
    [[0, -11, 1, '#c79460'], [-1, -10, 3, '#f4d0d0'], [-2, -9, 5, '#ff5a5a'], [-2, -8, 5, '#e8323a'], [-2, -7, 5, '#e8323a'], [-2, -6, 5, '#d02030'], [-2, -5, 5, '#b8182a'], [-1, -4, 3, '#901428']].forEach(function (r) { R(g, rp[0] + r[0], rp[1] + r[1], r[2], 1, r[3]); });
    R(g, rp[0] - 1, rp[1] - 8, 1, 2, '#ffffff'); R(g, rp[0] + 1, rp[1] - 7, 1, 1, '#ffb0b0');
    // tiny heart on the label
    R(g, rp[0] - 1, rp[1] - 7, 1, 1, '#ffffff');
    halo(mg, rp[0], rp[1] - 6, 9, '#ff3a3a', 0.5);
    art.eggs['red-potion'] = { x: rp[0] - 5, y: rp[1] - 14, w: 11, h: 15, sx: rp[0] + 3, sy: rp[1] - 12 };
    var tc = W('L', 2.6, 0.22, topL); candle(tc[0], tc[1], 6, true);
    var rc = W('R', 7.45, 0.22, 70); candle(rc[0], rc[1], 6, true);
    [[3.1, 52], [5.65, 52]].forEach(function (s) { var p = P(s[0], 0.08, s[1]); R(g, p[0] - 1, p[1] - 3, 3, 6, IRON[1]); R(g, p[0] - 3, p[1] + 1, 7, 2, IRON[2]); candle(p[0], p[1] + 1, 4, false); });
    // hanging herbs, garlic and a dried-flower garland under the wall beams
    for (i = 0; i < 9; i++) herb(P(0.5 + i * 0.85, 0.12, WH - 6), i, 3 + (i * 5) % 7);
    for (i = 0; i < 7; i++) herb(P(0.12, 0.6 + i * 0.85, WH - 6), i + 2, 3 + (i * 3) % 6);
    // corner lantern on a bracket
    var lp = P(0.12, 0.12, WH - 10); line(g, lp[0], lp[1], lp[0], lp[1] + 8, IRON[2]);
    R(g, lp[0] - 3, lp[1] + 8, 7, 2, IRON[1]); R(g, lp[0] - 3, lp[1] + 10, 7, 8, IRON[2]); R(g, lp[0] - 2, lp[1] + 11, 5, 6, '#ffd98a'); R(g, lp[0], lp[1] + 11, 1, 6, IRON[1]); R(g, lp[0] - 2, lp[1] + 18, 5, 1, IRON[1]);
    halo(gg, lp[0], lp[1] + 14, 30, '#ffb860', 0.5);
    // chalk price board on the left wall + a framed griffin sketch on the right wall
    var cb = [W('L', 5.4, 0.03, 66), W('L', 6.6, 0.03, 66), W('L', 6.6, 0.03, 40), W('L', 5.4, 0.03, 40)];
    poly(g, cb, WOODD); poly(g, [W('L', 5.48, 0.04, 64), W('L', 6.52, 0.04, 64), W('L', 6.52, 0.04, 42), W('L', 5.48, 0.04, 42)], '#2f3a34');
    for (i = 0; i < 4; i++) { var c0 = W('L', 5.6, 0.05, 59 - i * 5), c1 = W('L', 6.2 - (i % 2) * 0.2, 0.05, 59 - i * 5); line(g, c0[0], c0[1], c1[0], c1[1], i ? '#c8d0c8' : GOLDH); var cc = W('L', 6.4, 0.05, 59 - i * 5); R(g, cc[0], cc[1], 1, 1, '#e8e8e0'); }
    poly(g, [P(1.0, 0.03, 84), P(2.3, 0.03, 84), P(2.3, 0.03, 66), P(1.0, 0.03, 66)], GOLDD); poly(g, [P(1.1, 0.04, 82), P(2.2, 0.04, 82), P(2.2, 0.04, 68), P(1.1, 0.04, 68)], '#f3e4c2');
    var gp = P(1.65, 0.05, 78); [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [-3, 1], [-4, 0], [2, 2], [3, 3], [-1, 3], [1, 3], [-1, 4], [1, 4]].forEach(function (o) { R(g, gp[0] + o[0], gp[1] + o[1], 1, 1, '#8a5a3a'); });
    // ---- floor props: barrel with brooms, crates, cat basket, fern, stool with books
    shadow(0.75, 6.0, 22, 8);
    isoBox(0.25, 5.3, 1.05, 6.0, 0, 13, '#c79a62', '#a9744a', '#7a5030'); line(g, P(0.25, 6.0, 7)[0], P(0.25, 6.0, 7)[1], P(1.05, 6.0, 7)[0], P(1.05, 6.0, 7)[1], WOODD);
    isoBox(0.35, 5.45, 0.95, 5.95, 13, 22, '#d8aa70', '#b98450', '#86583a'); var lb = P(0.55, 5.95, 17); R(g, lb[0] - 2, lb[1] - 1, 5, 3, '#f3e4c2'); R(g, lb[0] - 1, lb[1], 3, 1, '#a8433f');
    var bp = P(0.55, 6.55, 0); for (y = 0; y < 20; y++) { var bw2 = 8 + (y > 3 && y < 16 ? 1 : 0); R(g, bp[0] - bw2, bp[1] - y - 1, bw2 * 2, 1, y % 7 === 2 ? IRON[1] : (y & 1 ? '#9a6a3e' : '#8a5a34')); R(g, bp[0] - bw2, bp[1] - y - 1, 2, 1, '#b98450'); R(g, bp[0] + bw2 - 2, bp[1] - y - 1, 2, 1, '#6e4526'); }
    R(g, bp[0] - 7, bp[1] - 22, 14, 2, '#c79a62');
    line(g, bp[0] - 3, bp[1] - 21, bp[0] - 8, bp[1] - 44, WOODH); line(g, bp[0] + 2, bp[1] - 21, bp[0] + 5, bp[1] - 46, WOOD);
    poly(g, [[bp[0] - 11, bp[1] - 52], [bp[0] - 6, bp[1] - 52], [bp[0] - 7, bp[1] - 43], [bp[0] - 10, bp[1] - 43]], '#ecd078'); R(g, bp[0] - 10, bp[1] - 45, 4, 1, '#a8433f');
    shadow(1.95, 6.4, 13, 5); var kb = P(1.95, 6.4); for (y = 0; y < 7; y++) { var kw = 11 - Math.abs(y - 4); R(g, kb[0] - kw, kb[1] - y, kw * 2, 1, (y & 1) ? '#c49a5a' : '#8f6a36'); } R(g, kb[0] - 8, kb[1] - 7, 16, 3, '#a8506e'); R(g, kb[0] - 7, kb[1] - 7, 14, 1, '#c8708e');
    shadow(2.95, 0.55, 10, 4); var fp = P(2.95, 0.55); R(g, fp[0] - 5, fp[1] - 9, 10, 9, '#b8603a'); R(g, fp[0] - 5, fp[1] - 9, 10, 2, '#d8804a'); R(g, fp[0] + 2, fp[1] - 7, 3, 7, '#94482c');
    for (i = 0; i < 14; i++) { var ang = -Math.PI * (0.1 + 0.8 * (i / 13)), ln = 10 + (i * 7) % 9; for (var s2 = 0; s2 < ln; s2++) { var fx = fp[0] + Math.cos(ang) * s2 * 1.1, fy = fp[1] - 10 + Math.sin(ang) * s2 * 0.9 + s2 * s2 * 0.035; R(g, fx, fy, 1, 1, s2 > ln - 3 ? '#8bcf68' : (i & 1 ? '#3b8246' : '#5aa852')); if ((s2 & 1) && s2 > 2) R(g, fx + (i & 1 ? 1 : -1), fy + 1, 1, 1, '#2a5f3a'); } }
    shadow(7.25, 2.25, 11, 5); var stp = P(7.25, 2.25); [[-6, 0], [5, 0], [-1, 3], [0, -3]].forEach(function (o) { R(g, stp[0] + o[0], stp[1] + o[1] - 14, 2, 14, WOODD); });
    for (y = 0; y < 6; y++) { var sw2 = 9 - Math.abs(y - 3) * 2; R(g, stp[0] - sw2, stp[1] - 17 + y, sw2 * 2, 1, y < 3 ? '#b98450' : '#8a5a34'); }
    R(g, stp[0] - 5, stp[1] - 21, 10, 3, '#3f7a78'); R(g, stp[0] - 4, stp[1] - 24, 9, 3, '#a8433f'); R(g, stp[0] - 4, stp[1] - 21, 10, 1, '#f3ead6'); R(g, stp[0] - 3, stp[1] - 24, 8, 1, '#f3ead6');
    candle(stp[0] + 1, stp[1] - 24, 5, false);
    finishKit(K);
    SHOP_ART = art;
    return art;
  }
  // window panes (day / dusk / night) and the open back door, each a full-size overlay
  function paintOverlays(view, du) {
    var out = {}; du = du || 57;
    function pane(kind) {
      var w = mk(28, 43), wg = w.g, sky = kind === 'day' ? ['#7fb8e8', '#bfe0f6'] : kind === 'dusk' ? ['#8a5aa8', '#f6a070'] : ['#141236', '#2a2560'], y, x;
      for (y = 0; y < 43; y++) R(wg, 0, y, 28, 1, mix(sky[0], sky[1], y / 42));
      if (kind === 'night') { [[4, 6], [19, 4], [11, 13], [23, 17], [6, 20], [15, 3]].forEach(function (s) { R(wg, s[0], s[1], 1, 1, '#fff6d8'); }); R(wg, 18, 8, 5, 5, '#fff2c0'); R(wg, 20, 7, 4, 4, sky[0]); }
      else if (kind === 'day') { R(wg, 3, 8, 10, 3, '#ffffff'); R(wg, 5, 6, 6, 2, '#ffffff'); R(wg, 15, 14, 9, 2, '#eef6ff'); }
      else { R(wg, 4, 26, 6, 6, '#ffd890'); }
      if (view === 'water') {
        var wy0 = 25; for (y = wy0; y < 43; y++) R(wg, 0, y, 28, 1, kind === 'night' ? (y & 1 ? '#1a2a50' : '#203466') : kind === 'dusk' ? (y & 1 ? '#c07a8a' : '#a86a90') : (y & 1 ? '#6fa3d2' : '#5f90cc'));
        for (x = 0; x < 28; x += 5) R(wg, x + (x % 3), wy0 + 4 + (x % 4) * 3, 3, 1, kind === 'night' ? '#4a5a90' : '#c6e4f8');
        R(wg, 0, wy0 - 3, 28, 3, kind === 'night' ? '#1e3a30' : '#4f8f48');
        R(wg, 16, wy0 + 3, 7, 2, '#8a5a3a'); R(wg, 19, wy0 - 6, 1, 9, '#5e3a26'); poly(wg, [[20, wy0 - 6], [24, wy0 + 1], [20, wy0 + 1]], kind === 'night' ? '#c8c0d8' : '#fff6e0');
        if (kind === 'night') R(wg, 22, wy0 + 1, 1, 1, '#ffd060');
        R(wg, 13, 0, 2, 43, WOODD); R(wg, 0, 21, 28, 2, WOODD); R(wg, 0, 0, 28, 1, 'rgba(255,255,255,0.25)');
      } else {
      var tw = kind === 'night' ? '#3a3560' : kind === 'dusk' ? '#c08a90' : '#ecd9b0', td = kind === 'night' ? '#2a2648' : kind === 'dusk' ? '#9a6a80' : '#c8a98a';
      R(wg, 14, 18, 9, 25, tw); R(wg, 20, 18, 3, 25, td); poly(wg, [[13, 18], [24, 18], [18.5, 9]], kind === 'night' ? '#2a2a50' : '#657db0');
      R(wg, 16, 24, 2, 4, kind === 'day' ? '#6f8ee8' : '#ffd060'); R(wg, 16, 32, 2, 4, kind === 'day' ? '#b77ae8' : '#ffd060');
      for (x = 0; x < 28; x++) { var th = 6 + Math.round(3 * Math.sin(x * 0.9) + 2 * Math.sin(x * 2.3)); R(wg, x, 43 - th, 1, th, kind === 'night' ? '#1e3a30' : kind === 'dusk' ? '#4a6a48' : (x % 3 ? '#5aa852' : '#3b8246')); }
      R(wg, 13, 0, 2, 43, WOODD); R(wg, 0, 21, 28, 2, WOODD); R(wg, 0, 0, 28, 1, 'rgba(255,255,255,0.25)');
      }
      if (kind === 'day') for (y = 0; y < 43; y++) for (x = 0; x < 28; x++) if ((x + y) % 9 === 0 && x !== 13 && x !== 14) R(wg, x, y, 1, 1, 'rgba(255,255,255,0.35)');
      var L = mk(RW, RH);
      for (var u = 0; u < 28; u++) { var r = 14, dx = u + 0.5 - r, top = 35 + 43 - r + Math.sqrt(Math.max(0, r * r - dx * dx)), hh = Math.round(top - 35); L.g.drawImage(w.c, u, 43 - hh, 1, hh, OX + 56 + u, OY + Math.floor((56 + u) / 2) - 35 - hh, 1, hh); }
      return L.c;
    }
    out.day = pane('day'); out.dusk = pane('dusk'); out.night = pane('night');
    var D = mk(RW, RH);
    for (var u = 0; u < 20; u++) { var r = 10, dx = u + 0.5 - r, top = 2 + 44 - r + Math.sqrt(Math.max(0, r * r - dx * dx)), hh = Math.round(top - 2), X = OX - 1 - (du + 2 + u), Y = OY + Math.floor((du + 2 + u) / 2) - 2;
      R(D.g, X, Y - hh, 1, hh, u < 5 ? '#4a2c1c' : mix('#1a1222', '#3a2a40', u / 20)); if (u > 14) R(D.g, X, Y - hh, 1, hh, '#6a4026'); }
    out.door = D.c;
    var S = mk(RW, RH);          // sun shaft from the window onto the floor
    S.g.fillStyle = 'rgba(255,226,160,0.55)'; poly(S.g, [P(3.5, 0, 74), P(5.1, 0, 74), P(5.6, 2.9, 0), P(4.0, 3.4, 0)], 'rgba(255,226,160,0.5)');
    poly(S.g, [P(3.7, 1.6), P(5.3, 1.2), P(5.6, 2.9), P(4.0, 3.4)], 'rgba(255,236,190,0.8)');
    out.shaft = S.c;
    return out;
  }

  // cauldron (pot + hearth), liquid frames, fire frames; counter with its wares
  function paintFurniture() {
    var o = {};
    var C = mk(48, 44), g = C.g, cx = 24, cy = 36;      // floor centre of the cauldron at (cx, cy)
    for (var a = 0; a < 14; a++) { var t = a / 14 * Math.PI * 2, sx = cx + Math.cos(t) * 19, sy = cy + Math.sin(t) * 7; R(g, sx - 3, sy - 3, 6, 4, OUT); R(g, sx - 2, sy - 3, 4, 3, STONE[(a % 3)]); R(g, sx - 2, sy - 3, 4, 1, STONE[0]); }
    R(g, cx - 9, cy - 4, 18, 4, '#3a2218'); line(g, cx - 10, cy - 1, cx + 9, cy - 5, '#6e4630'); line(g, cx - 9, cy - 5, cx + 10, cy - 1, '#5e3a26');
    [[-10, 0], [9, 0], [0, 3]].forEach(function (l) { R(g, cx + l[0] - 1, cy - 9 + l[1], 3, 9, IRON[2]); });
    for (var y = 0; y < 18; y++) {
      var w = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((y - 7) / 11, 2))) * 14) + (y < 2 ? 1 : 0);
      R(g, cx - w - 1, cy - 26 + y, w * 2 + 2, 1, OUT); R(g, cx - w, cy - 26 + y, w * 2, 1, IRON[2]);
      R(g, cx - w + 1, cy - 26 + y, Math.max(1, w - 4), 1, IRON[1]); R(g, cx - w + 3, cy - 26 + y, 2, 1, y > 2 && y < 12 ? IRON[0] : IRON[1]);
    }
    for (var x = -15; x <= 15; x++) { var ry = Math.round(Math.sqrt(Math.max(0, 1 - (x * x) / 225)) * 4); R(g, cx + x, cy - 27 - ry, 1, 1, IRON[0]); R(g, cx + x, cy - 26 + ry, 1, 1, IRON[1]); }
    R(g, cx - 16, cy - 28, 2, 3, IRON[0]); R(g, cx + 14, cy - 28, 2, 3, IRON[1]);
    o.cauldron = { c: C.c, ox: cx, oy: cy };
    var Lq = mk(26 * 4, 8), FIRE = mk(20 * 3, 10), k;
    for (k = 0; k < 4; k++) {
      for (x = -12; x <= 12; x++) { var hh = Math.round(Math.sqrt(Math.max(0, 1 - (x * x) / 160)) * 3); for (y = -hh; y <= hh; y++) { var c = (y < -hh + 1) ? '#7fe0b0' : ((x + y + k * 3) % 7 === 0 ? '#c0ffd8' : '#3fbf88'); R(Lq.g, k * 26 + 13 + x, 4 + y, 1, 1, c); } }
      [[(k * 5) % 18 - 8, 0], [((k * 7) + 6) % 18 - 9, 1], [((k * 3) + 11) % 16 - 7, -1]].forEach(function (b, j) { R(Lq.g, k * 26 + 13 + b[0], 3 + b[1], 2, 2, j === k % 3 ? '#ffffff' : '#a0f0c8'); });
    }
    for (k = 0; k < 3; k++) for (x = 0; x < 16; x++) { var fh = 3 + Math.round(3 * Math.abs(Math.sin(x * 0.9 + k * 1.7))) + (x > 4 && x < 12 ? 2 : 0); for (y = 0; y < fh; y++) R(FIRE.g, k * 20 + 2 + x, 9 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 4 ? '#ffb030' : '#e8582a'); }
    o.liquid = Lq.c; o.fire = FIRE.c;
    // counter: box ix 4.3..7.7, iy 4.45..5.25, height 21
    var x0 = 4.3, x1 = 7.7, y0 = 4.45, y1 = 5.25, H = 21, ox = P(x0, y1)[0] - 2, oy = P(x0, y0, H + 16)[1];
    var K = mk(P(x1, y0)[0] - ox + 4, P(x1, y1)[1] - oy + 3), q = K.g;
    function Q(ix, iy, z) { var p = P(ix, iy, z); return [p[0] - ox, p[1] - oy]; }
    poly(q, [Q(x0, y1, 0), Q(x1, y1, 0), Q(x1, y1, H), Q(x0, y1, H)], '#9a6a40'); poly(q, [Q(x1, y1, 0), Q(x1, y0, 0), Q(x1, y0, H), Q(x1, y1, H)], '#6e4630');
    for (k = 0; k < 4; k++) { var a0 = x0 + 0.2 + k * 0.82, a1 = a0 + 0.66; poly(q, [Q(a0, y1, 3), Q(a1, y1, 3), Q(a1, y1, H - 4), Q(a0, y1, H - 4)], '#5e3a26'); poly(q, [Q(a0 + 0.06, y1, 4), Q(a1 - 0.06, y1, 4), Q(a1 - 0.06, y1, H - 5), Q(a0 + 0.06, y1, H - 5)], k % 2 ? '#3a2a40' : '#2e2440');
      for (var b = 0; b < 3; b++) { var bp = Q(a0 + 0.14 + b * 0.2, y1, 6); var bc = POTS[(k * 3 + b) % POTS.length]; R(q, bp[0] - 1, bp[1] - 5, 3, 5, bc); R(q, bp[0] - 1, bp[1] - 5, 1, 1, '#ffffff'); R(q, bp[0], bp[1] - 6, 1, 1, '#c79460'); } }
    poly(q, [Q(x0, y1, 0), Q(x1, y1, 0), Q(x1, y1, 2), Q(x0, y1, 2)], '#4a2c1c');
    poly(q, [Q(x0 - 0.06, y0 - 0.06, H), Q(x1 + 0.06, y0 - 0.06, H), Q(x1 + 0.06, y1 + 0.06, H), Q(x0 - 0.06, y1 + 0.06, H)], '#c08a58');
    poly(q, [Q(x0 - 0.06, y1 + 0.06, H), Q(x1 + 0.06, y1 + 0.06, H), Q(x1 + 0.06, y1 + 0.06, H - 2), Q(x0 - 0.06, y1 + 0.06, H - 2)], '#7a4c30');
    poly(q, [Q(x1 + 0.06, y1 + 0.06, H), Q(x1 + 0.06, y0 - 0.06, H), Q(x1 + 0.06, y0 - 0.06, H - 2), Q(x1 + 0.06, y1 + 0.06, H - 2)], '#5e3a26');
    for (k = 1; k < 4; k++) { var s0 = Q(x0, y0 + k * 0.2, H), s1 = Q(x1, y0 + k * 0.2, H); line(q, s0[0], s0[1], s1[0], s1[1], '#b07a4c'); }
    var hits = {}, p;
    // brass scales
    p = Q(4.75, 4.8, H); R(q, p[0] - 1, p[1] - 12, 2, 12, GOLDD); R(q, p[0] - 7, p[1] - 12, 14, 1, GOLD); R(q, p[0] - 3, p[1] - 1, 7, 2, GOLDD);
    [[-7, 0], [6, 1]].forEach(function (s) { line(q, p[0] + s[0], p[1] - 12, p[0] + s[0] - 2, p[1] - 7 + s[1], GOLDD); line(q, p[0] + s[0], p[1] - 12, p[0] + s[0] + 2, p[1] - 7 + s[1], GOLDD); R(q, p[0] + s[0] - 3, p[1] - 7 + s[1], 7, 2, GOLD); R(q, p[0] + s[0] - 2, p[1] - 6 + s[1], 5, 1, GOLDD); });
    R(q, p[0] - 8, p[1] - 9, 2, 2, '#9be06a'); hits.scales = { x: p[0] - 10, y: p[1] - 14, w: 20, h: 15 };
    // open ledger with quill and ink
    p = Q(5.75, 4.85, H); poly(q, [[p[0] - 9, p[1] - 1], [p[0], p[1] - 4], [p[0] + 9, p[1] - 1], [p[0], p[1] + 2]], '#7a2e33');
    poly(q, [[p[0] - 8, p[1] - 2], [p[0], p[1] - 5], [p[0], p[1] + 0], [p[0] - 7, p[1]]], '#fbf3da'); poly(q, [[p[0], p[1] - 5], [p[0] + 8, p[1] - 2], [p[0] + 7, p[1]], [p[0], p[1]]], '#efe2c0');
    for (k = 0; k < 3; k++) { R(q, p[0] - 6 + k, p[1] - 2 - k, 4, 1, '#a89a84'); R(q, p[0] + 2 + k, p[1] - 3 + k, 3, 1, '#a89a84'); }
    R(q, p[0] + 9, p[1] - 4, 3, 3, '#20203a'); line(q, p[0] + 10, p[1] - 4, p[0] + 14, p[1] - 12, '#ffffff'); line(q, p[0] + 11, p[1] - 5, p[0] + 15, p[1] - 11, '#d8d0e0');
    hits.ledger = { x: p[0] - 10, y: p[1] - 8, w: 22, h: 11 };
    // every-flavour beans box (Easter egg)
    p = Q(6.75, 4.82, H); R(q, p[0] - 6, p[1] - 9, 12, 9, OUT);
    for (k = 0; k < 10; k++) R(q, p[0] - 5 + k, p[1] - 8, 1, 7, k % 2 ? '#f6ecd8' : '#d9483f');
    R(q, p[0] - 5, p[1] - 5, 10, 3, '#4c2a88'); R(q, p[0] - 3, p[1] - 4, 6, 1, GOLD);
    [['#ff9a4a', -4], ['#9be06a', -2], ['#f5c040', 1], ['#b46ae0', 3], ['#ffffff', 0]].forEach(function (bb) { R(q, p[0] + bb[1], p[1] - 10, 2, 1, bb[0]); });
    R(q, p[0] + 7, p[1] - 1, 2, 1, '#e8607a'); R(q, p[0] - 9, p[1] - 1, 2, 1, '#7fe0e8');
    hits.beans = { x: p[0] - 8, y: p[1] - 12, w: 17, h: 13 };
    // service bell, candle
    p = Q(5.2, 4.62, H); R(q, p[0] - 3, p[1] - 1, 7, 1, GOLDD); R(q, p[0] - 2, p[1] - 4, 5, 3, GOLD); R(q, p[0] - 1, p[1] - 5, 3, 1, GOLD); R(q, p[0], p[1] - 6, 1, 1, GOLDH); R(q, p[0] - 1, p[1] - 4, 1, 1, GOLDH);
    hits.bell = { x: p[0] - 5, y: p[1] - 8, w: 11, h: 9 };
    p = Q(7.4, 4.62, H); R(q, p[0] - 3, p[1], 7, 2, GOLDD); R(q, p[0] - 1, p[1] - 8, 3, 8, '#fff1d8'); R(q, p[0] + 1, p[1] - 8, 1, 8, '#e6cfa8');
    o.counterFlame = [p[0] + ox, p[1] - 8 + oy];
    o.counter = { c: K.c, x: ox, y: oy, hits: hits, poly: [Q(x0, y1, 0), Q(x1, y1, 0), Q(x1, y0, 0), Q(x1, y0, H + 12), Q(x0, y0, H + 12), Q(x0, y1, H)] };
    // props on the floor in front of the counter (own layer, drawn over the counter)
    var FR = mk(RW, RH), f = FR.g, r5 = rng(77);
    function sh(cx2, cy2, rx, ry2) { f.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(cx2, cy2); for (var j = -ry2; j <= ry2; j++) { var w3 = Math.round(rx * Math.sqrt(1 - (j * j) / (ry2 * ry2 + 0.01))); f.fillRect(c[0] - w3, c[1] + j, w3 * 2, 1); } }
    sh(7.45, 6.5, 12, 5); var sk = P(7.45, 6.5);
    for (y = 0; y < 17; y++) { var sw = Math.round(9 * Math.sin(Math.min(1, (y + 3) / 14) * Math.PI * 0.62)); R(f, sk[0] - sw - 1, sk[1] - y - 1, sw * 2 + 2, 1, OUT); R(f, sk[0] - sw, sk[1] - y - 1, sw * 2, 1, (y + (y >> 2)) % 3 ? '#c8a878' : '#b09060'); R(f, sk[0] - sw, sk[1] - y - 1, 2, 1, '#dcc090'); }
    R(f, sk[0] - 4, sk[1] - 19, 8, 3, '#8a6a40'); R(f, sk[0] - 3, sk[1] - 18, 6, 1, '#a8433f');
    for (k = 0; k < 9; k++) R(f, sk[0] - 5 + k + (k & 1), sk[1] - 22 - (k % 3), 1, 3 + (k % 2), k % 3 ? '#5aa852' : '#e8c050');
    R(f, sk[0] - 3, sk[1] - 10, 6, 4, '#e6dcc4'); R(f, sk[0] - 2, sk[1] - 9, 4, 1, '#6c40b4');
    sh(4.75, 6.75, 9, 4); var pk = P(4.75, 6.75);
    [[-6, 4], [0, 5], [6, 4]].forEach(function (q2, j) { for (y = 0; y < 9; y++) { var pw = Math.round(q2[1] * Math.sin((y + 0.5) / 9 * Math.PI)); R(f, pk[0] + q2[0] - pw, pk[1] - y - 1, pw * 2 + 1, 1, j === 1 ? '#f08a3a' : '#d86a2a'); } });
    R(f, pk[0] - 1, pk[1] - 12, 2, 3, '#3b8246'); R(f, pk[0] + 1, pk[1] - 12, 3, 1, '#5aa852'); R(f, pk[0] - 3, pk[1] - 7, 1, 3, '#ffc070');
    o.front = FR.c;
    return o;
  }

  // ------------------------------------------------------------------ Mistress Velda (26x36 frames, the style of js/sprites.js)
  var FW = 26, FH = 36, CX = 13;
  function hexN(c) { return parseInt(c.slice(1), 16); }
  function unpack(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function packc(r, g, b) { function q(v) { return v < 0 ? 0 : v > 255 ? 255 : Math.round(v); } return (q(r) << 16) | (q(g) << 8) | q(b); }
  function mixN(a, b, t) { var A = unpack(a), B = unpack(b); return packc(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  function shadeN(c, k) { var a = unpack(c); return mixN(packc(a[0] * k, a[1] * k, a[2] * k), 0x3a2452, (1 - k) * 0.45); }
  function lightN(c, t) { return mixN(c, 0xfff6dc, t); }
  function Buf() { this.p = new Array(FW * FH).fill(null); this.k = new Array(FW * FH).fill(0); this.f = new Array(FW * FH).fill(0); this.id = 1; }
  Buf.prototype.part = function () { this.id++; return this; };
  Buf.prototype.set = function (x, y, c) { if (x < 0 || y < 0 || x >= FW || y >= FH) return; var i = y * FW + x; this.p[i] = c; this.k[i] = this.id; this.f[i] = 0; };
  Buf.prototype.px = function (x, y, c) { if (x < 0 || y < 0 || x >= FW || y >= FH) return; var i = y * FW + x; if (this.p[i] === null) this.k[i] = this.id; this.p[i] = c; this.f[i] = 1; };
  Buf.prototype.span = function (y, x0, x1, c) { for (var x = x0; x <= x1; x++) this.set(x, y, c); };
  Buf.prototype.rect = function (x, y, w, h, c) { for (var j = 0; j < h; j++) this.span(y + j, x, x + w - 1, c); };
  Buf.prototype.sym = function (y, halves, c) { for (var i = 0; i < halves.length; i++) if (halves[i]) this.span(y + i, CX - halves[i], CX + halves[i] - 1, c); };
  Buf.prototype.rows = function (y, spans, c) { for (var i = 0; i < spans.length; i++) if (spans[i]) this.span(y + i, spans[i][0], spans[i][1], c); };
  Buf.prototype.mirror = function () { [this.p, this.k, this.f].forEach(function (A) { for (var y = 0; y < FH; y++) for (var x = 0; x < FW >> 1; x++) { var a = y * FW + x, b = y * FW + FW - 1 - x, t = A[a]; A[a] = A[b]; A[b] = t; } }); return this; };
  function finish(b) {         // same lighting/outline pass as js/sprites.js
    var src = b.p, K = b.k, F = b.f, out = src.slice(), x, y, i, c, k, nb, DARK = 0x2b1c30;
    function kid(px, py) { return (px < 0 || py < 0 || px >= FW || py >= FH || src[py * FW + px] === null) ? 0 : K[py * FW + px]; }
    function col(px, py) { return (px < 0 || py < 0 || px >= FW || py >= FH) ? null : src[py * FW + px]; }
    for (y = 0; y < FH; y++) for (x = 0; x < FW; x++) {
      i = y * FW + x; c = src[i]; if (c === null || F[i]) continue; k = K[i];
      var u = kid(x, y - 1), l = kid(x - 1, y), r = kid(x + 1, y), d = kid(x, y + 1), lit = u < k || l < k, dark = r < k || d < k;
      if (u > k) c = shadeN(c, dark ? 0.72 : 0.84); else if (lit && !dark) c = lightN(c, 0.24); else if (dark && !lit) c = shadeN(c, 0.74);
      else if (!lit && !dark && (kid(x + 2, y) < k || kid(x, y + 2) < k)) c = shadeN(c, 0.9);
      out[i] = c;
    }
    for (y = 0; y < FH; y++) for (x = 0; x < FW; x++) {
      if (src[y * FW + x] !== null) continue;
      nb = col(x, y + 1); if (nb === null) nb = col(x + 1, y); if (nb === null) nb = col(x - 1, y); if (nb === null) nb = col(x, y - 1);
      if (nb !== null) out[y * FW + x] = mixN(shadeN(nb, 0.42), DARK, 0.55);
    }
    b.p = out; return b;
  }
  var VELDA = { skin: 0xf3c9a4, hair: 0x8e3a6e, dress: 0x2f6f78, shawl: 0xe0a640, apron: 0xf6ecd8, shoe: 0x4a2c40, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 };
  function prep(V) {
  V.hairD = shadeN(V.hair, 0.7); V.hairL = lightN(V.hair, 0.3); V.skinD = shadeN(V.skin, 0.82); V.blush = mixN(V.skin, 0xf2606e, 0.42); V.mouth = mixN(shadeN(V.skin, 0.6), 0xa83a44, 0.5);
  V.dressD = shadeN(V.dress, 0.74); V.shawlD = shadeN(V.shawl, 0.74); V.apronD = V.apronD || 0xd8ccac; V.hatD = shadeN(V.hat || V.hair, 0.72); V.band = V.band || 0xb8c0d8; V.hat2 = V.hat2 || V.hatD; return V;
  }
  prep(VELDA);
  function drawPerson(V, anim, dir, f) {
    if (typeof V.custom === 'function') {           // v46.1: folk who are not people-shaped (moles, mushroom folk) bring their own map sprite frames
      var cb = new Buf(), fr = null; try { fr = V.custom(anim, dir, f); } catch (e) { fr = null; }
      if (fr && fr.c) {
        var cw = fr.c.width, ch = fr.c.height, dd = fr.c.getContext('2d').getImageData(0, 0, cw, ch).data, ox = CX - fr.ax, oy = 34 - fr.ay, flip = dir === 'left' && !fr.noflip;
        for (var yy = 0; yy < ch; yy++) for (var xx = 0; xx < cw; xx++) { var q = (yy * cw + xx) * 4; if (dd[q + 3] < 128) continue; var tx = flip ? ox + (cw - 1 - xx) - (cw - 1 - 2 * fr.ax) : ox + xx; cb.px(tx, oy + yy + (anim === 'sit' ? 2 : 0), (dd[q] << 16) | (dd[q + 1] << 8) | dd[q + 2]); }
        return cb;
      }
    }
    var b = new Buf(), view = dir === 'up' ? 'back' : dir === 'down' ? 'front' : 'side', x, y, i;
    if (anim === 'brew' || anim === 'read' || anim === 'sit' || anim === 'juggle') view = 'front'; if (anim === 'reach' || anim === 'weave') view = 'back';
    var bob = anim === 'sit' ? 3 : anim === 'juggle' ? [0, 1, 0, 1][f] : anim === 'idle' ? (f === 1 ? 1 : 0) : anim === 'walk' ? [1, 0, 0, 1, 0, 0][f] : anim === 'brew' ? [0, 1, 0, 0][f] : (f >= 2 ? -1 : 0);
    var H = 9 + bob, T = 18 + bob, L = 26 + bob, hw = V.wide ? 6 : 5;
    var liftL = anim === 'walk' && view !== 'side' ? [0, 0, 0, 0, 2, 3][f] : 0, liftR = anim === 'walk' && view !== 'side' ? [0, 2, 3, 0, 0, 0][f] : 0;
    var armSw = anim === 'walk' ? [0, 1, 1, 0, -1, -1][f] : 0, sN = anim === 'walk' && view === 'side' ? [3, 1, -2, -3, -1, 2][f] : 0;
    if (view !== 'side') {
      // shoes (or tiptoes while reaching)
      b.part(); if (liftL < 3) b.rect(9, 33 - liftL + (bob < 0 ? 1 : 0), 3, 2 - (liftL ? 1 : 0) - (bob < 0 ? 1 : 0), V.shoe);
      b.part(); if (liftR < 3) b.rect(14, 33 - liftR + (bob < 0 ? 1 : 0), 3, 2 - (liftR ? 1 : 0) - (bob < 0 ? 1 : 0), V.shoe);
      // dress: bodice and a bell skirt
      b.part(); b.span(T, CX - hw + 1, CX + hw - 2, V.dress); b.rect(CX - hw, T + 1, hw * 2, L - T - 1, V.dress);
      var sway = liftR ? 1 : liftL ? -1 : 0;
      for (y = L - 2, i = 0; y <= 32 + (bob < 0 ? bob : 0); y++, i++) { var w = hw + (i < 2 ? 0 : i < 5 ? 1 : 2); var sx = y >= 31 ? sway : 0; b.span(y, CX - w + sx, CX + w - 1 + sx, V.dress); }
      for (x = 5; x <= 20; x++) if (b.p[32 * FW + x] !== null) b.px(x, 32 + (bob < 0 ? bob : 0), (x & 1) ? V.dressD : (V.hem || 0x4a9aa0));
      // arms
      var mode = anim === 'brew' || anim === 'read' || anim === 'juggle' ? 'stir' : anim === 'reach' ? 'reach' : 'down';
      [-1, 1].forEach(function (side) {
        var xo = side < 0 ? CX - hw - 2 : CX + hw, dy = side < 0 ? armSw : -armSw;
        b.part(); b.set(side < 0 ? xo + 1 : xo, T, V.dress);
        if (mode === 'stir') { var st = anim === 'read' ? [0, 0] : anim === 'juggle' ? [[-2, -2], [0, -3], [2, -2], [0, -3]][f] : [[-2, 0], [0, 1], [2, 0], [0, -1]][f]; for (y = 1; y <= 4; y++) b.span(T + y, xo, xo + 1, V.dress); b.part(); b.rect((side < 0 ? 10 : 15) + st[0] - (side < 0 ? 0 : 1), T + 5 + st[1] + (side < 0 ? 0 : 2), 2, 2, V.skin); return; }
        if (anim === 'weave') { var hi = (f & 1) ? side > 0 : side < 0; for (y = 1; y <= 3; y++) b.span(T + y, xo + (side < 0 ? 1 : -1), xo + (side < 0 ? 2 : 0), V.dress); b.part(); b.rect(side < 0 ? 9 : 15, T + (hi ? 1 : 3), 2, 2, V.skin); return; }
        var up = mode === 'reach' && side > 0 && f > 0;
        if (up) { var top = f === 1 ? T - 3 : H - 1 + (f === 3 ? 1 : 0); for (y = top; y <= T; y++) b.span(y, xo + (f === 1 ? 0 : 1), xo + (f === 1 ? 1 : 2), V.dress); b.part(); b.rect(xo + (f === 1 ? 0 : 1), top - 2, 2, 2, V.skin); return; }
        for (y = 1; y <= 5 + dy; y++) b.span(T + y, xo, xo + 1, V.dress);
        b.rect(side < 0 ? xo - 1 : xo, T + 4 + dy, 3, 2, V.dress);
        b.part(); b.rect(xo, T + 6 + dy, 2, 2, V.skin);
      });
      if (view === 'front') {
        // apron with bib, pocket and potion stains
        if (V.apron != null) { b.part(); b.rect(10, T + 3, 6, L - T - 2, V.apron); for (y = L - 1, i = 0; y <= 31; y++, i++) b.span(y, 9 - (i > 2 ? 1 : 0), 16 + (i > 2 ? 1 : 0), V.apron);
        b.px(10, T + 2, V.apronD); b.px(15, T + 2, V.apronD); for (x = 8; x <= 17; x++) if (b.p[31 * FW + x] === V.apron) b.px(x, 31, V.apronD);
        for (x = 9; x <= 16; x++) b.px(x, L - 1, 0x8e5cc8);
        b.px(11, 28, V.apronD); b.px(12, 28, V.apronD); b.px(13, 28, V.apronD); b.px(14, 28, V.apronD); b.px(11, 29, V.apronD); b.px(14, 29, V.apronD);
        b.px(15, 30, 0x9be06a); b.px(10, 26, 0xb46ae0); b.px(14, T + 5, 0x7fe0e8); }
        // shawl over the shoulders, knotted in front
        b.part(); b.rows(T - 1, [[8, 17], [6, 19], [6, 19], [7, 9], [7, 8]], V.shawl); b.rows(T + 2, [[16, 18], [17, 18]], V.shawl);
        b.px(12, T + 1, V.shawlD); b.px(13, T + 1, V.shawlD); b.px(12, T + 2, V.shawl); b.px(13, T + 2, V.shawlD); b.px(12, T + 3, V.shawlD);
        for (x = 6; x <= 19; x += 2) b.px(x, T + 1, 0xc8402a);
      } else {
        b.part(); b.rows(T - 1, [[8, 17], [6, 19], [6, 19], [7, 18], [8, 17], [9, 16], [10, 15], [11, 14], [12, 13]], V.shawl);
        for (x = 7; x <= 18; x += 2) b.px(x, T + 1, 0xc8402a); b.px(12, T + 6, V.shawlD); b.px(13, T + 7, V.shawlD);
        if (V.apron != null) { b.part(); b.rows(L - 2, [[9, 11], [10, 12], [9, 11]], V.apron); b.rows(L - 2, [[14, 16], [13, 15], [14, 16]], V.apron); b.px(12, L - 1, V.apronD); b.px(13, L - 1, V.apronD);
        b.px(10, L + 1, V.apron); b.px(15, L + 1, V.apron); b.px(10, L + 2, V.apron); b.px(15, L + 2, V.apron); }
      }
      // head
      b.part(); b.sym(H + 1, [5, 6, 6, 6, 6, 6, 5, 4], V.skin);
      if (view === 'front') {
        var ey = H + 4, blink = anim === 'idle' && f === 2, down = anim === 'brew';
        [9, 15].forEach(function (ex) {
          if (!V.glasses) { if (blink || down) { b.px(ex, ey + 1, V.eye); b.px(ex + 1, ey + 1, V.eye); } else { b.px(ex, ey, V.eye); b.px(ex + 1, ey, V.eye); b.px(ex, ey + 1, V.eye); b.px(ex + 1, ey + 1, V.eye); b.px(ex, ey, 0xfdfaf2); } return; }
          b.px(ex, ey, 0xdff2ff); b.px(ex + 1, ey, 0xdff2ff); b.px(ex, ey + 1, 0xc6e4fa); b.px(ex + 1, ey + 1, 0xc6e4fa);
          b.px(ex - 1, ey, 0xb98628); b.px(ex + 2, ey, 0xb98628); b.px(ex - 1, ey + 1, 0xb98628); b.px(ex + 2, ey + 1, 0xb98628); b.px(ex, ey - 1, 0xb98628); b.px(ex + 1, ey - 1, 0xb98628); b.px(ex, ey + 2, 0xb98628); b.px(ex + 1, ey + 2, 0xb98628);
          if (blink || down) { b.px(ex, ey + 1, V.eye); b.px(ex + 1, ey + 1, V.eye); } else { b.px(ex === 9 ? 10 : 15, ey, V.eye); b.px(ex === 9 ? 10 : 15, ey + 1, V.eye); }
        });
        if (V.glasses) { b.px(12, ey, 0xb98628); b.px(13, ey, 0xb98628); } b.px(8, ey + 3, V.blush); b.px(17, ey + 3, V.blush);
        if (anim === 'brew' && f === 2) { b.px(12, ey + 3, 0x8a2a3a); b.px(13, ey + 3, 0x8a2a3a); } else { b.px(11, ey + 3, V.mouth); b.px(12, ey + 4, V.mouth); b.px(13, ey + 4, V.mouth); b.px(14, ey + 3, V.mouth); }
        b.px(12, ey + 2, V.skinD);
        b.part(); b.sym(H - 1, [4, 5, 6, 6], V.hair); if (!V.kerchief) b.span(H + 3, 7, 10, V.hair); else b.span(H + 3, 7, 8, V.hair); b.span(H + 3, 15, 18, V.hair); b.span(H + 4, 7, 7, V.hair); b.span(H + 4, 18, 18, V.hair);
        b.rows(H + 5, [[6, 7], [6, 7], [6, 7], [7, 7]], V.hair); b.rows(H + 5, [[18, 19], [18, 19], [18, 19], [18, 18]], V.hair); b.px(11, H + 2, V.hairL); b.px(9, H, V.hairL);
      } else {
        b.part(); b.sym(H - 1, [4, 5, 6, 6, 6, 6, 6, 6, 5], V.hair); [[9, H + 3], [9, H + 4], [13, H + 5], [13, H + 6], [16, H + 3], [16, H + 4]].forEach(function (q) { b.px(q[0], q[1], V.hairD); });
      }
      if (V.tallHat) {
        b.part(); b.rows(H + 1, [[4, 21], [3, 22]], V.hat); b.px(3, H + 2, V.hatD); b.px(22, H + 2, V.hatD);
        b.part(); b.rows(H - 12, [[16, 18], [15, 17], [14, 17], [13, 16], [12, 16], [12, 15], [11, 15], [10, 15], [10, 16], [9, 16], [9, 16], [8, 17], [8, 17]], V.hat);
        for (x = 8; x <= 17; x++) { b.px(x, H, V.band); b.px(x, H - 1, x & 1 ? V.band : V.hatD); }
        if (view === 'front') { b.px(13, H - 5, 0xe8eefc); b.px(14, H - 6, 0xe8eefc); b.px(14, H - 4, 0xe8eefc); b.px(12, H - 6, 0xb8c0d8); }
        b.px(11, H - 7, lightN(V.hat, 0.25)); b.px(12, H - 9, lightN(V.hat, 0.25));
      } else if (V.crown) {
        b.part(); b.rows(H - 1, [[8, 17], [8, 17]], 0xf2c44e); b.px(8, H - 2, 0xf2c44e); b.px(10, H - 3, 0xf2c44e); b.px(10, H - 2, 0xf2c44e); b.px(12, H - 4, 0xfde79a); b.px(13, H - 4, 0xfde79a); b.px(12, H - 3, 0xf2c44e); b.px(13, H - 3, 0xf2c44e); b.px(12, H - 2, 0xf2c44e); b.px(13, H - 2, 0xf2c44e); b.px(15, H - 3, 0xf2c44e); b.px(15, H - 2, 0xf2c44e); b.px(17, H - 2, 0xf2c44e);
        b.px(12, H - 1, 0xc83a5a); b.px(13, H - 1, 0xc83a5a); b.px(9, H, 0x6fa0f0); b.px(16, H, 0x6fa0f0);
      } else if (V.jester) {
        b.part(); b.rows(H - 1, [[7, 18], [7, 18]], V.hat); for (var jx = 7; jx <= 12; jx++) b.px(jx, H - 1, V.hat2);
        b.part(); b.rows(H - 6, [[4, 6], [4, 8], [5, 9], [6, 10], [7, 11]], V.hat2); b.rows(H - 6, [[19, 21], [17, 21], [16, 20], [15, 19], [14, 18]], V.hat);
        b.px(3, H - 6, 0xf2c44e); b.px(3, H - 5, 0xfde79a); b.px(22, H - 6, 0xf2c44e); b.px(22, H - 5, 0xfde79a); b.px(12, H - 2, 0xf2c44e);
      } else if (V.helmet) {
        b.part(); b.sym(H - 2, [4, 5, 6, 6], 0xb4bfd0); b.rows(H + 2, [[7, 8], [7, 8], [7, 8]], 0xb4bfd0); b.rows(H + 2, [[17, 18], [17, 18], [17, 18]], 0xb4bfd0);
        for (var hx = 7; hx <= 18; hx++) b.px(hx, H + 1, 0x7f8ba3); b.px(12, H + 2, 0x7f8ba3); b.px(13, H + 2, 0x7f8ba3); b.px(12, H + 3, 0x7f8ba3); b.px(10, H - 1, 0xe6eef6);
        b.part(); b.rows(H - 5, [[12, 13], [11, 14], [12, 13]], V.plume || 0xc83a5a);
      } else if (V.kcrown) {          // a short gold crown (v9: King Tobiah)
        b.part(); b.rows(H - 1, [[8, 17], [8, 17]], 0xf2c44e); b.px(8, H - 2, 0xf2c44e); b.px(12, H - 2, 0xf2c44e); b.px(13, H - 2, 0xf2c44e); b.px(17, H - 2, 0xf2c44e); b.px(12, H - 3, 0xfde79a); b.px(12, H - 1, 0xc83a5a); b.px(13, H - 1, 0xc83a5a); b.px(9, H, 0xfde79a); b.px(16, H, 0xfde79a);
      } else if (V.toque) {           // a tall puffy cook's hat
        b.part(); b.rows(H - 10, [[10, 15], [8, 17], [7, 18], [7, 18], [7, 18], [8, 17], [8, 17], [8, 17], [8, 17], [8, 17], [8, 17]], 0xf6f2ea); b.rows(H, [[8, 17]], 0xdcd2c0); b.px(10, H - 8, 0xdcd2c0); b.px(15, H - 7, 0xdcd2c0); b.px(12, H - 5, 0xdcd2c0); b.px(9, H - 4, 0xffffff);
      } else if (V.cap) {             // a floppy scullery cap
        b.part(); b.rows(H - 3, [[10, 15], [8, 17], [7, 18], [7, 18], [7, 18]], V.cap); b.px(12, H - 4, V.cap); b.px(13, H - 4, V.cap); b.px(8, H, shadeN(V.cap, 0.8)); b.px(17, H, shadeN(V.cap, 0.8)); b.px(11, H - 2, lightN(V.cap, 0.3));
      } else if (V.hennin) {          // a tall veiled cone (noble lady)
        b.part(); b.rows(H - 14, [[12, 13], [12, 13], [11, 14], [11, 14], [11, 14], [10, 15], [10, 15], [10, 15], [9, 16], [9, 16], [9, 16], [8, 17], [8, 17], [7, 18]], V.hat); b.px(12, H - 15, V.pin); b.px(13, H - 15, V.pin);
        b.rows(H, [[7, 18]], V.pin); b.part(); b.rect(5, H - 2, 2, 12, V.hat2); b.rect(19, H - 2, 2, 12, V.hat2); b.px(12, H - 9, lightN(V.hat, 0.3)); b.px(11, H - 7, lightN(V.hat, 0.3));
      } else if (V.feathercap) {      // a velvet beret with a long feather
        b.part(); b.rows(H - 3, [[9, 16], [7, 18], [6, 19], [6, 19]], V.hat); b.px(7, H, V.hatD); b.px(18, H, V.hatD); b.px(10, H - 2, lightN(V.hat, 0.25));
        b.part(); b.px(18, H - 4, V.feather); b.px(19, H - 5, V.feather); b.px(20, H - 6, V.feather); b.px(21, H - 7, V.feather); b.px(19, H - 4, shadeN(V.feather, 0.75)); b.px(20, H - 5, shadeN(V.feather, 0.75));
      } else if (V.short) { b.px(10, H - 1, V.hairL); b.px(15, H, V.hairD);
      } else if (V.kerchief) { b.part(); b.sym(H - 2, [4, 6, 7, 7], V.hat); [[9, H - 1], [13, H - 2], [16, H], [11, H + 1], [15, H - 1]].forEach(function (q) { b.px(q[0], q[1], 0xfff2e8); }); if (view === 'front') { b.part(); b.rect(5, H + 5, 2, 9, V.hair); b.px(5, H + 8, V.hairD); b.px(6, H + 11, V.hairD); b.rect(5, H + 14, 2, 1, V.hat); } else { b.part(); b.rows(H + 1, [[12, 14], [11, 15], [12, 14]], V.hat); b.part(); b.rect(12, H + 8, 2, 8, V.hair); b.px(12, H + 10, V.hairD); b.px(13, H + 13, V.hairD); } }
      else {
      // the big bun with a gold pin and a lavender sprig
      b.part(); b.sym(H - 7, [2, 3, 3, 3, 2], V.hair); b.px(11, H - 6, V.hairL); b.px(12, H - 7, V.hairL); b.px(11, H - 5, V.hairL); b.px(14, H - 4, V.hairD); b.px(13, H - 3, V.hairD);
      b.part(); b.sym(H - 2, [2], 0xb98628); b.px(12, H - 2, V.pin);
      for (i = 0; i < 6; i++) b.px(9 + i, H - 3 - (i >> 1), V.pin); b.px(15, H - 6, 0xfde79a);
      b.px(15, H - 8, 0x5aa852); b.px(16, H - 9, 0x5aa852); b.px(17, H - 10, V.sprig); b.px(16, H - 10, V.sprig); b.px(17, H - 9, V.sprig);
      }
      if (V.beard) {                  // a trimmed beard and moustache (v9)
        b.part();
        if (view === 'front') { b.rows(H + 6, [[10, 15]], V.beard); b.rows(H + 5, [[7, 8], [7, 8], [7, 8], [8, 8]], V.beard); b.rows(H + 5, [[17, 18], [17, 18], [17, 18], [17, 17]], V.beard); b.rows(H + 9, [[8, 17], [9, 16], [10, 15], [11, 14], [12, 13]], V.beard); b.px(9, H + 8, V.beard); b.px(16, H + 8, V.beard); b.px(10, H + 9, lightN(V.beard, 0.3)); }
        else if (view === 'side') { b.rows(H + 6, [[16, 18]], V.beard); b.rows(H + 7, [[13, 17]], V.beard); b.rows(H + 8, [[12, 17], [13, 16], [14, 15]], V.beard); }
      }
      if (anim === 'juggle') { [[0xd8483f, [[6, T - 6], [12, T - 10], [19, T - 6], [12, T - 10]]], [0xf2c44e, [[19, T - 6], [6, T - 6], [12, T - 10], [19, T - 3]]], [0x4f86e0, [[12, T - 10], [19, T - 3], [6, T - 3], [6, T - 6]]]].forEach(function (bl) { var q = bl[1][f]; b.part(); b.rect(q[0], q[1], 2, 2, bl[0]); }); }
      if (anim === 'read') { b.part(); b.rect(8, T + 5, 10, 5, 0x6a2a3a); b.part(); b.rect(9, T + 4, 4, 4, 0xfbf3da); b.rect(13, T + 4, 4, 4, 0xfbf3da); b.px(13, T + 4, 0xd8ccac); b.px(10, T + 5, 0xa89a84); b.px(11, T + 6, 0xa89a84); b.px(14, T + 5, 0xa89a84); b.px(15, T + 6, 0xa89a84); if (f) { b.px(13, T + 3, 0xfbf3da); b.px(14, T + 2, 0xfbf3da); } }
      if (anim === 'brew') {         // long stirring paddle
        var st2 = [[-2, 0], [0, 1], [2, 0], [0, -1]][f];
        for (y = T + 2; y <= 35; y++) { x = Math.round(CX + st2[0] - (y - T - 2) * st2[0] / 10); b.px(x, y, y < T + 5 ? 0xc79460 : 0x9a6638); }
      }
      if (anim === 'reach' && f >= 2) { b.part(); b.rect(19, H - 6 + (f === 3 ? 1 : 0), 3, 4, f === 2 ? 0x5fd0a0 : 0xb46ae0); b.px(19, H - 6 + (f === 3 ? 1 : 0), 0xffffff); b.px(20, H - 7 + (f === 3 ? 1 : 0), 0xc79460); }
    } else {
      // side view, facing right (mirrored for left)
      var x0 = CX - hw + 2, x1 = CX + hw - 3, aN = anim === 'walk' ? [-2, -1, 1, 2, 1, -1][f] : 0;
      b.part(); b.rect(12 - sN, 33, 4, 2, shadeN(V.shoe, 0.8)); b.part(); b.rect(12 + sN, 33, 4, 2, V.shoe);
      b.part(); for (i = 1; i <= 5; i++) { x = 12 + Math.round(-aN * i / 5); b.span(T + i, x, x + 1, shadeN(V.dress, 0.78)); }
      b.part(); b.span(T, x0 + 1, x1 - 1, V.dress); b.rect(x0, T + 1, x1 - x0 + 1, L - T - 1, V.dress);
      for (y = L - 2, i = 0; y <= 32; y++, i++) { var w2 = i < 2 ? 0 : i < 5 ? 1 : 2; b.span(y, x0 - w2 - (y >= 31 && sN < 0 ? 1 : 0), x1 + w2 + (y >= 31 && sN > 0 ? 1 : 0), V.dress); }
      if (V.apron != null) { b.part(); for (y = T + 3; y <= 31; y++) b.span(y, x1 - 1 + (y > L ? 1 : 0), x1 + (y > L ? 2 : 0), V.apron); b.px(x1 + 2, 30, 0x9be06a); }
      b.part(); b.rows(T - 1, [[x0, x1 + 1], [x0 - 1, x1 + 2], [x0 - 1, x1 + 2], [x0 - 1, x0 + 2], [x0 - 1, x0 + 1]], V.shawl); b.px(x1 + 2, T + 2, V.shawl); b.px(x1 + 2, T + 3, V.shawlD);
      b.part(); b.span(T, 12, 13, V.dress); for (i = 1; i <= 5; i++) { x = 12 + Math.round(aN * i / 5); b.span(T + i, x, x + 1, V.dress); }
      x = 12 + Math.round(aN * 6 / 5); b.part(); b.rect(x, T + 6, 2, 2, V.skin);
      b.part(); b.rows(H + 1, [[9, 17], [8, 18], [8, 18], [8, 18], [8, 18], [8, 18], [9, 17], [11, 16]], V.skin); b.set(19, H + 5, V.skin);
      var ey2 = H + 4;
      if (V.glasses) { b.px(16, ey2, 0xdff2ff); b.px(17, ey2, V.eye); b.px(17, ey2 + 1, V.eye); b.px(16, ey2 + 1, 0xc6e4fa); b.px(15, ey2, 0xb98628); b.px(18, ey2, 0xb98628); b.px(16, ey2 - 1, 0xb98628); b.px(17, ey2 + 2, 0xb98628); b.px(16, ey2 + 2, 0xb98628);
      b.px(13, ey2, 0xb98628); b.px(14, ey2, 0xb98628); } else { b.px(17, ey2, V.eye); b.px(17, ey2 + 1, V.eye); b.px(16, ey2 + 1, V.eye); b.px(16, ey2, 0xfdfaf2); } b.px(15, ey2 + 3, V.blush); b.px(18, ey2 + 3, V.mouth);
      b.part(); b.rows(H - 1, [[10, 16], [9, 17], [8, 18], [8, 18], [8, 15], [8, 13], [8, 12], [8, 12], [9, 12], [9, 11]], V.hair); b.span(H + 3, 17, 18, V.hair);
      if (V.tallHat) { b.part(); b.rows(H + 1, [[3, 22], [5, 20]], V.hat); b.part(); b.rows(H - 12, [[7, 9], [8, 10], [8, 11], [9, 12], [9, 13], [10, 14], [10, 14], [10, 15], [9, 15], [9, 16], [9, 16], [8, 17], [8, 17]], V.hat); for (x = 8; x <= 17; x++) b.px(x, H, V.band); b.px(15, H - 4, 0xe8eefc); }
      else if (V.kerchief) { b.part(); b.rows(H - 2, [[9, 16], [7, 18], [6, 18], [6, 13], [5, 9], [4, 7]], V.hat); b.px(10, H - 1, 0xfff2e8); b.px(14, H, 0xfff2e8); b.part(); b.rect(7, H + 6, 2, 9, V.hair); b.px(7, H + 9, V.hairD); }
      else if (V.crown) { b.part(); b.rows(H - 1, [[8, 16], [8, 16]], 0xf2c44e); b.px(9, H - 2, 0xf2c44e); b.px(12, H - 3, 0xfde79a); b.px(12, H - 2, 0xf2c44e); b.px(15, H - 2, 0xf2c44e); b.px(14, H, 0xc83a5a); }
      else if (V.jester) { b.part(); b.rows(H - 1, [[8, 18], [8, 18]], V.hat); b.part(); b.rows(H - 6, [[3, 5], [3, 7], [4, 8], [5, 9], [6, 10]], V.hat2); b.px(2, H - 6, 0xf2c44e); }
      else if (V.helmet) { b.part(); b.rows(H - 2, [[10, 16], [9, 17], [8, 18], [8, 18], [8, 14], [8, 13], [8, 13]], 0xb4bfd0); for (var hx2 = 8; hx2 <= 18; hx2++) b.px(hx2, H + 1, 0x7f8ba3); b.part(); b.rows(H - 5, [[10, 13], [9, 12], [10, 11]], V.plume || 0xc83a5a); }
      else if (V.kcrown) { b.part(); b.rows(H - 1, [[8, 16], [8, 16]], 0xf2c44e); b.px(9, H - 2, 0xf2c44e); b.px(12, H - 3, 0xfde79a); b.px(12, H - 2, 0xf2c44e); b.px(15, H - 2, 0xf2c44e); b.px(14, H, 0xc83a5a); }
      else if (V.toque) { b.part(); b.rows(H - 10, [[10, 15], [8, 17], [7, 18], [7, 18], [7, 18], [8, 17], [8, 17], [8, 17], [8, 17], [8, 17], [8, 17]], 0xf6f2ea); b.rows(H, [[8, 17]], 0xdcd2c0); b.px(10, H - 7, 0xdcd2c0); b.px(14, H - 5, 0xdcd2c0); }
      else if (V.cap) { b.part(); b.rows(H - 3, [[10, 15], [8, 17], [7, 18], [7, 18], [7, 18]], V.cap); b.px(12, H - 4, V.cap); b.px(19, H, shadeN(V.cap, 0.8)); b.px(20, H, shadeN(V.cap, 0.8)); }
      else if (V.hennin) { b.part(); b.rows(H - 14, [[6, 7], [6, 8], [7, 9], [7, 10], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14], [9, 15], [9, 16], [9, 17], [9, 17], [8, 18]], V.hat); b.px(6, H - 15, V.pin); b.rows(H, [[8, 18]], V.pin); b.part(); b.rect(4, H - 2, 2, 12, V.hat2); }
      else if (V.feathercap) { b.part(); b.rows(H - 3, [[9, 16], [7, 18], [6, 18], [6, 18]], V.hat); b.px(10, H - 2, lightN(V.hat, 0.25)); b.part(); b.px(6, H - 4, V.feather); b.px(5, H - 5, V.feather); b.px(4, H - 6, V.feather); b.px(3, H - 7, V.feather); }
      else if (V.short) { b.px(9, H, V.hairL); }
      else { b.part(); b.rows(H - 6, [[7, 10], [6, 11], [5, 11], [5, 11], [6, 10]], V.hair); b.px(7, H - 5, V.hairL);
      for (i = 0; i < 7; i++) b.px(4 + i, H - 2 - (i >> 1), V.pin); b.px(4, H - 7, V.sprig); b.px(5, H - 8, V.sprig); b.px(5, H - 7, 0x5aa852); }
    }
    if (V.noShawl) { /* handled by colour: shawl equals dress */ }
    if (dir === 'left') b.mirror();
    return finish(b);
  }
  var VSHEET = [
    { k: 'idle', dirs: true, n: 3, fps: 3, seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1] }, { k: 'walk', dirs: true, n: 6, fps: 10 },
    { k: 'brew', n: 4, fps: 6 }, { k: 'reach', n: 4, fps: 4, seq: [0, 1, 2, 2, 3, 3, 2, 1, 0, 0] }, { k: 'weave', n: 2, fps: 3 }, { k: 'read', n: 2, fps: 1, seq: [0, 0, 0, 0, 0, 1, 0, 0] }, { k: 'sit', n: 2, fps: 2, seq: [0, 0, 0, 1, 0, 0] }, { k: 'juggle', n: 4, fps: 6 }
  ];
  var SHEETS = {};
  function paintPerson(V) {
    if (V.key && SHEETS[V.key]) return SHEETS[V.key];
    var rows = [], cv;
    VSHEET.forEach(function (s) { (s.dirs ? ['down', 'up', 'left', 'right'] : ['down']).forEach(function (d) { rows.push({ s: s, d: d }); }); });
    cv = mk(FW * 6, FH * rows.length);
    var frames = {};
    rows.forEach(function (r, ri) {
      var names = [];
      for (var f = 0; f < r.s.n; f++) {
        var b = drawPerson(V, r.s.k, r.d, f);
        for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var c = b.p[y * FW + x]; if (c !== null) { cv.g.fillStyle = '#' + ('000000' + c.toString(16)).slice(-6); cv.g.fillRect(f * FW + x, ri * FH + y, 1, 1); } }
        names.push({ n: r.s.k + '-' + r.d + '-' + f, x: f * FW, y: ri * FH });
      }
      frames[r.s.k + (r.s.dirs ? '-' + r.d : '')] = { list: names, fps: r.s.fps, seq: r.s.seq || names.map(function (_, i) { return i; }) };
    });
    var out = { c: cv.c, frames: frames }; if (V.key) SHEETS[V.key] = out; return out;
  }
  VELDA.key = 'velda';

  // ------------------------------------------------------------------ words
  var LINES = {
    counter: ['Welcome to the Gilded Flask, dearie!', 'No refunds on transformations.', 'Love potions? Sold out. Every spring.', 'Browsing is free. Sniffing is a copper.', 'Mind the purple one. It bites.'],
    brew: ['Stir widdershins, never sunwise...', 'A pinch of moonwort, a dash of thyme...', 'Smells like success. Or toast.', 'Bubble, bubble... no, not that verse.'],
    reach: ['Now where are my newt-free newts?', 'Third shelf, second row, faintly glowing...', 'Ah! There you are, little tincture.'],
    window: ['Busy day on the water.', 'Rain by supper. My knee says so.', 'Hobb is fishing again. Bless him.'],
    click: ['Can I help you find something?', 'Careful, that shelf is older than me.', 'Saffron runs the shop. I just work here.', 'Everything here is perfectly safe. Mostly.'],
    leave: ['Closing up! Mind the candles, Saffron.'], arrive: ['Morning, Saffron. Kettle first, then cauldron.']
  };
  var BOTTLES = [
    'Draught of Mild Courage: for asking for directions.', 'Essence of Monday. Do not open.', 'Liquid Luck (Lite): finds one sock per dose.',
    'Tonic of Tremendous Hair. Side effects: more hair.', 'Bottled thunderstorm. Shake gently. Very gently.', 'Distilled moonlight. Glows when it misses you.',
    'Elixir of Remembering Where You Left It.', 'Sleeping Draught No. 9: works on toddlers and dragons.', 'Philtre of Perfect Toast: never burnt, never soggy.',
    'Dew of Seven Meadows. Smells like a picnic.', 'Fizzy Featherfall, for stairs, trees and bad decisions.', 'Unlabelled. Velda says you will know it when it happens.',
    'The antidote to the antidote. Keep both handy.', 'Dragon-breath mints. Fresh, faintly smoky.', 'A bottle of echoes... echoes... echoes.', 'Polite Goblin, in liquid form. Say please.'
  ];
  var CAT_LINES = ['Mrrrp?', 'Meow.', '*purrs like a small cauldron*', '*ignores you magnificently*', 'Mew! (Saffron wants the ledger.)'];

  // ------------------------------------------------------------------ shared small textures: flame, steam, bubble, sparkle, ember, zzz
  var FX = null;
  function paintFX() {
    if (FX && !FX._freed) return FX;
    var o = {}, k;
    var FL = mk(15, 6);
    for (k = 0; k < 3; k++) { var fx = k * 5 + 2; R(FL.g, fx - 1, 3, 3, 3, '#ffb030'); R(FL.g, fx, 1 + (k === 1 ? 1 : 0), 1, 4, '#fff0a0'); R(FL.g, fx + (k === 2 ? 1 : 0), 0 + (k === 1 ? 1 : 0), 1, 1, '#ffd060'); }
    o.flame = FL.c;
    var ST = mk(7, 7); [[2, 0, 3, 1], [1, 1, 5, 5], [0, 2, 7, 3], [2, 6, 3, 1]].forEach(function (r) { R(ST.g, r[0], r[1], r[2], r[3], 'rgba(240,246,255,0.85)'); }); R(ST.g, 2, 2, 2, 2, '#ffffff'); o.steam = ST.c;
    var BU = mk(5, 5); R(BU.g, 1, 0, 3, 1, '#c0ffd8'); R(BU.g, 0, 1, 1, 3, '#c0ffd8'); R(BU.g, 4, 1, 1, 3, '#7fe0b0'); R(BU.g, 1, 4, 3, 1, '#7fe0b0'); R(BU.g, 1, 1, 1, 1, '#ffffff'); o.bubble = BU.c;
    var SP = mk(14, 7);
    [[3, 0, 1, 7], [0, 3, 7, 1], [2, 2, 3, 3]].forEach(function (r) { R(SP.g, r[0], r[1], r[2], r[3], '#fff6cf'); }); R(SP.g, 3, 3, 1, 1, '#ffffff');
    [[10, 1, 1, 5], [8, 3, 5, 1]].forEach(function (r) { R(SP.g, r[0], r[1], r[2], r[3], '#ffe9a0'); });
    o.sparkle = SP.c;
    var EM = mk(3, 3); R(EM.g, 1, 0, 1, 3, '#ffb030'); R(EM.g, 0, 1, 3, 1, '#ffb030'); R(EM.g, 1, 1, 1, 1, '#fff0a0'); o.ember = EM.c;
    var Z = mk(5, 5); R(Z.g, 0, 0, 5, 1, '#e8eefc'); R(Z.g, 3, 1, 1, 1, '#e8eefc'); R(Z.g, 2, 2, 1, 1, '#e8eefc'); R(Z.g, 1, 3, 1, 1, '#e8eefc'); R(Z.g, 0, 4, 5, 1, '#e8eefc'); o.zzz = Z.c;
    FX = o; return o;
  }
  function paintDrop() {        // soft drop shadow under the floating room (hides the village right below it)
    var D = mk(RW, RH + 40), dg = D.g, i;
    for (i = 6; i >= 0; i--) { dg.fillStyle = 'rgba(8,4,16,' + (0.12 + (6 - i) * 0.05).toFixed(2) + ')'; dg.beginPath(); var e = i * 3; [[OX - NY * 16 - 4 - e, OY + NY * 8 + 4], [OX, OY + 4 - e], [OX + NX * 16 + 4 + e, OY + NX * 8 + 4], [OX + (NX - NY) * 16, OY + (NX + NY) * 8 + 16 + e]].forEach(function (q, j) { if (j) dg.lineTo(q[0], q[1] + 8); else dg.moveTo(q[0], q[1] + 8); }); dg.closePath(); dg.fill(); }
    return D.c;
  }

  // ------------------------------------------------------------------ registry, state, helpers
  var ROOMS = {}, ORDER = [];
  // v33.1: a room's paint records its furniture map the first time it really paints (art.solids, plus any def.solids written by hand).
  //   REQUIRED for every room: see the Project doc claude/griffinwood-harness-roomcheck.md (rules, and the two checks to run before a push).
  function wrapPaint(def) {
    if (!def || def._wrapped || typeof def.paint !== 'function') return; var orig = def.paint; def._wrapped = true;
    def.paint = function () {
      var outer = REC, rec = { tag: new WeakMap(), segs: [] }; REC = rec; var art;
      try { art = orig.apply(this, arguments); } finally { REC = outer; }
      if (art && !art.solids) art.solids = (rec.segs.length ? solidsFrom(rec.segs, def.geom) : []).concat(def.solids || []);
      return art;
    };
  }
  function addRoom(def) { if (!def || !def.key) return; wrapPaint(def); if (!ROOMS[def.key]) ORDER.push(def.key); ROOMS[def.key] = def; if (S.village && S.installed) safe(function () { addZone(def); }); }
  var S = { village: null, opts: {}, open: false, room: null, scene: null, eggDone: {}, eggSeen: {}, sighted: {}, zones: [], hover: null, installed: false };
  function nightOf(t) { t = ((t % 1) + 1) % 1; var n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t), night = smooth(0.5, 0.9, n), dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - night * 0.7); return { night: night, dusk: dusk, k: Math.min(1, night + 0.35 * dusk) }; }
  function timeNow() { var f = S.opts && S.opts.getTime; var t = 0.4; if (typeof f === 'function') { var v = safe(function () { return f(); }); if (typeof v === 'number' && isFinite(v)) t = v; } return ((t % 1) + 1) % 1; }
  function ADD() { return (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1; }
  function crisp(scene, key, canvas) {
    if (scene.textures.exists(key)) return scene.textures.get(key);
    var t = scene.textures.addCanvas(key, canvas); safe(function () { t.setFilter(Phaser.Textures.FilterMode.NEAREST); }); return t;
  }
  function sfx(name) { try { if (GW.Audio && typeof GW.Audio.sfx === 'function') GW.Audio.sfx(name); } catch (e) { /* audio is optional */ } }
  function sight(id) {           // v11: report a creature sighting (Bestiary) once per page load through install options onSight(id)
    if (!id || S.sighted[id]) return; S.sighted[id] = 1;
    var f = S.opts && S.opts.onSight; if (typeof f === 'function') safe(function () { f(id); });
  }
  function eggLabel(id, fallback) { var l = (S.opts.eggs || []).filter(function (e) { return e && e.id === id; })[0]; return (l && l.label) || fallback; }

  // ------------------------------------------------------------------ village side: one click zone per room's building
  function zoneFor(def) {
    var z = { key: def.key, def: def, mask: null };
    if (def.building) safe(function () {
      var list = GW.Buildings && GW.Buildings.paint ? GW.Buildings.paint() : [], p = null;
      for (var i = 0; i < list.length; i++) if (list[i] && list[i].key === def.building) p = list[i];
      if (!p) return;
      var w = p.A.w, h = p.A.h, d = p.A.g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
      for (var j = 0; j < w * h; j++) m[j] = d[j * 4 + 3] > 140 ? 1 : 0;
      z.mask = m; z.w = w; z.h = h; z.wx = p.wx; z.wy = p.wy; z.strips = p.strips;
    });
    var iso = GW.iso || function (x, y) { return { x: (x - y) * 32, y: (x + y) * 16 }; }, f = def.foot;
    var a = iso(f.x0 - 0.5, f.y0 - 0.5), b = iso(f.x1 + 0.5, f.y0 - 0.5), c = iso(f.x1 + 0.5, f.y1 + 0.5), d2 = iso(f.x0 - 0.5, f.y1 + 0.5), H = f.h || 230;
    z.poly = def.zonePoly ? def.zonePoly(iso) : [[d2.x, d2.y], [c.x, c.y], [b.x, b.y], [b.x, b.y - H], [a.x, a.y - H - 70], [d2.x, d2.y - H]];
    z.door = def.signAt(iso);
    return z;
  }
  function hitZone(z, wx, wy) {
    if (z.mask) { var x = Math.floor((wx - z.wx) / 2), y = Math.floor((wy - z.wy) / 2); return x >= 0 && y >= 0 && x < z.w && y < z.h && z.mask[y * z.w + x] === 1; }
    return inPoly(z.poly, wx, wy);
  }
  function enterSign() {
    var c = mk(30, 15), g = c.g, FONT = { E: ['111', '100', '110', '100', '111'], N: ['101', '111', '111', '111', '101'], T: ['111', '010', '010', '010', '010'], R: ['110', '101', '110', '101', '101'] };
    R(g, 0, 2, 30, 13, OUT); R(g, 1, 3, 28, 11, '#e9d3a2'); R(g, 1, 3, 28, 1, GOLD); R(g, 1, 13, 28, 1, GOLDD); R(g, 7, 0, 1, 3, '#3a3350'); R(g, 22, 0, 1, 3, '#3a3350');
    'ENTER'.split('').forEach(function (ch, i) { FONT[ch].forEach(function (row, y) { for (var x = 0; x < 3; x++) if (row[x] === '1') R(g, 4 + i * 5 + x, 6 + y, 1, 1, '#4c2a88'); }); });
    return c.c;
  }
  function addZone(def) {
    if (def.noZone) return;            // v9: rooms reached only from another room (the kitchen) have no door in the village
    var scene = S.village, z = zoneFor(def);
    crisp(scene, 'gwi-enter', enterSign());
    z.sign = scene.add.image(z.door.x, z.door.y, 'gwi-enter').setOrigin(0.5, 1).setScale(2).setDepth(950010).setAlpha(0);
    z.glows = [];
    if (z.mask && z.strips) z.strips.forEach(function (s, i) {
      var tex = scene.textures.get(def.building); if (!tex || !tex.has || !tex.has('s' + i)) return;
      z.glows.push(scene.add.image(z.wx + s.x * 2, z.wy, def.building, 's' + i).setOrigin(0, 0).setScale(2).setDepth(s.depth + 0.55).setBlendMode(ADD()).setAlpha(0));
    });
    S.zones = S.zones.filter(function (q) { return q.key !== def.key; }); S.zones.push(z);
  }
  function zoneAt(wx, wy) { for (var i = 0; i < S.zones.length; i++) if (hitZone(S.zones[i], wx, wy)) return S.zones[i]; return null; }
  function install(scene, opts) {
    if (!scene || !scene.input) return false;
    S.village = scene; S.opts = opts || {}; S.installed = true;
    try { JSON.parse(localStorage.getItem(EGG_KEY) || '[]').forEach(function (id) { S.eggSeen[id] = 1; }); } catch (e) { /* no storage */ }
    ORDER.forEach(function (k) { safe(function () { addZone(ROOMS[k]); }); });
    var down = null;
    function world(p) { var cam = scene.cameras.main; return cam.getWorldPoint ? cam.getWorldPoint(p.x, p.y) : { x: p.x + cam.scrollX, y: p.y + cam.scrollY }; }
    function setHover(z) { if (z === S.hover) return; S.hover = z; safe(function () { scene.game.canvas.style.cursor = z ? 'pointer' : ''; }); }
    scene.input.on('pointerdown', function (p) { var p2 = scene.input.pointer2; down = (p2 && p2.isDown) ? null : { x: p.x, y: p.y, t: Date.now() }; });
    scene.input.on('pointermove', function (p) {
      if (S.open) return;
      if (p.isDown) { if (down && Math.hypot(p.x - down.x, p.y - down.y) > 10) down = null; setHover(null); return; }
      var w = world(p); setHover(zoneAt(w.x, w.y));
    });
    scene.input.on('pointerup', function (p, over) {
      var d = down; down = null;
      if (S.open || !d || Date.now() - d.t > 700 || Math.hypot(p.x - d.x, p.y - d.y) > 10) return;
      var p2 = scene.input.pointer2; if (p2 && p2.isDown) return;
      if (over && over.length) return;                 // a villager, egg or prop in front of the building got the tap
      var w = world(p), z = zoneAt(w.x, w.y); if (z) open(z.key);
    });
    scene.events.on('update', function (time) {
      S.zones.forEach(function (z) {
        if (!z.sign) return;
        var target = S.hover === z && !S.open ? 1 : 0, a = z.sign.alpha + (target - z.sign.alpha) * 0.2;
        z.sign.setAlpha(a < 0.01 ? 0 : a); z.sign.y = z.door.y - 4 * Math.abs(Math.sin(time / 260));
        for (var i = 0; i < z.glows.length; i++) z.glows[i].setAlpha(a * (0.12 + 0.05 * Math.sin(time / 200)));
      });
    });
    return true;
  }

  // v23: give a room's pictures back when you leave it. Its textures go (GPU memory) and its big painted layers are emptied (canvas
  // memory, which iPad Safari caps); the room module sees art._freed and paints afresh next time. Shared sprites (flame, sparkle...) stay.
  var KEEP_TEX = { 'gwi-enter': 1, 'gwi-flame': 1, 'gwi-sparkle': 1, 'gwi-steam': 1, 'gwi-bubble': 1, 'gwi-ember': 1, 'gwi-zzz': 1, 'gwi-ui-close': 1 };
  function zeroCanvas(c) { if (c && c.getContext && c.width) { c.width = 0; c.height = 0; } }
  function freeRoom(sc) {
    var tm = sc.textures, keys = tm && tm.list ? Object.keys(tm.list) : [];
    keys.forEach(function (k) { if (k.indexOf('gwi-') === 0 && !KEEP_TEX[k]) safe(function () { tm.remove(k); }); });
    var def = sc.def, art = sc.art;
    if (art && !art._freed) { ['bg', 'glow', 'magic'].forEach(function (k) { if (art[k]) zeroCanvas(art[k].c); }); art._freed = true; }
    if (def && def._ov) { var ov = def._ov; def._ov = null; Object.keys(ov).forEach(function (k) { zeroCanvas(ov[k]); }); }
    S.freed = (S.freed || 0) + 1;
  }
  function open(room) {
    room = room || 'shop';
    if (S.open || !S.village || !S.village.game || !ROOMS[room]) return false;
    var mgr = S.village.game.scene;
    return !!safe(function () {
      S.open = true; S.room = room; S.hover = null;
      safe(function () { S.village.game.canvas.style.cursor = ''; });
      S.village.input.enabled = false;
      safe(function () { document.body.classList.add('gw-in-shop'); document.body.classList.add('gw-in-room'); });
      if (!mgr.keys || !mgr.keys[KEY]) mgr.add(KEY, makeScene(), true, { room: room });
      else mgr.start(KEY, { room: room });
      safe(function () { mgr.bringToTop(KEY); });
      sfx('door');
      return true;
    });
  }
  function go(room) {             // switch rooms without returning to the village (e.g. hall -> library)
    if (!S.open || !ROOMS[room] || room === S.room) return open(room);
    var mgr = S.village.game.scene;
    return !!safe(function () { if (S.modalClose) safe(S.modalClose); S.room = room; mgr.stop(KEY); mgr.start(KEY, { room: room }); safe(function () { mgr.bringToTop(KEY); }); sfx('door'); return true; });
  }
  function redo() {               // v56: paint the room you are standing in again, as it is now (you have changed the wallpaper: js/interior-home.js)
    if (!S.open || !S.room) return false; var mgr = S.village.game.scene, room = S.room;
    return !!safe(function () { mgr.stop(KEY); mgr.start(KEY, { room: room }); safe(function () { mgr.bringToTop(KEY); }); return true; });
  }
  function close() {
    if (!S.open) return false;
    if (S.modalOpen && S.modalOpen()) { safe(S.modalClose); return true; }   // Esc closes an overlay first
    if (S.scene && S.scene.beginClose) { if (!S.scene.closing) sfx('close'); S.scene.beginClose(); } else finishClose();
    return true;
  }
  function finishClose() {
    if (S.modalClose) safe(S.modalClose);
    S.open = false; S.room = null;
    safe(function () { S.village.game.scene.stop(KEY); });
    safe(function () { S.village.input.enabled = true; });
    safe(function () { document.body.classList.remove('gw-in-shop'); document.body.classList.remove('gw-in-room'); });
    safe(function () { S.village.game.canvas.style.cursor = ''; });
  }

  // ------------------------------------------------------------------ people (a walker on a small spot graph)
  // v33.1: a detour from (x0,y0) to (x1,y1) round art.solids: [] if the straight line is clear, else a few corner points (A* on a
  //   0.2-tile grid, then pulled tight). Furniture that holds either end (a chair you sit in, the bed you sleep in) is ignored.
  var PAD = 0.16;
  // v33.1: rooms whose props are painted in a way lifting would cut into (found by the before/after room diff); they still detour
  var NOLIFT = { owlery: 1, barracks: 1, 'class-beasts': 1, 'student-lake': 1, 'hedge-maze': 1, 'owlery-home': 1 };
  function solidHit(r, x, y, pad) { return x > r[0] - pad && x < r[2] + pad && y > r[1] - pad && y < r[3] + pad; }
  // pieces that touch make one piece of furniture (an armchair is a back, two arms and a seat): if either end is in it, ignore it all
  function solidGroups(sol) {                          // v52: worked out once for a room's furniture, not at every step anybody takes
    if (sol._grp && sol._grp.length === sol.length) return sol._grp;
    var grp = sol.map(function (r, i) { return i; }), touch = function (a, b) { return a[0] <= b[2] + 0.06 && b[0] <= a[2] + 0.06 && a[1] <= b[3] + 0.06 && b[1] <= a[3] + 0.06; };
    for (var i = 0; i < sol.length; i++) for (var j = i + 1; j < sol.length; j++) if (touch(sol[i], sol[j])) { var from = grp[j], to = grp[i]; grp = grp.map(function (v) { return v === from ? to : v; }); }
    try { Object.defineProperty(sol, '_grp', { value: grp, enumerable: false, configurable: true, writable: true }); } catch (e) { /* worked out again next time */ }
    return grp;
  }
  function liveSolids(sol, x0, y0, x1, y1) {
    var grp = solidGroups(sol);
    var skip = {}; sol.forEach(function (r, i) { if (solidHit(r, x0, y0, PAD) || solidHit(r, x1, y1, PAD)) skip[grp[i]] = 1; });
    return sol.filter(function (r, i) { return !skip[grp[i]]; });
  }
  function detour(art, gm, x0, y0, x1, y1) {
    var sol = art && art.solids; if (!sol || !sol.length) return [];
    var live = liveSolids(sol, x0, y0, x1, y1);
    if (!live.length) return [];
    function clear(ax, ay, bx, by) { var d = Math.hypot(bx - ax, by - ay), k = Math.max(1, Math.ceil(d / 0.06)), i, j; for (i = 0; i <= k; i++) { var x = ax + (bx - ax) * i / k, y = ay + (by - ay) * i / k; for (j = 0; j < live.length; j++) if (solidHit(live[j], x, y, PAD)) return false; } return true; }
    if (clear(x0, y0, x1, y1)) return [];
    var nx = (gm && gm.nx) || NX, ny = (gm && gm.ny) || NY, C = 0.2, W = Math.ceil(nx / C), H = Math.ceil(ny / C);
    function free(i, j) { var x = (i + 0.5) * C, y = (j + 0.5) * C; if (x < 0.15 || y < 0.15 || x > nx - 0.05 || y > ny - 0.05) return false; for (var k = 0; k < live.length; k++) if (solidHit(live[k], x, y, PAD)) return false; return true; }
    var si = clampI(Math.floor(x0 / C), W), sj = clampI(Math.floor(y0 / C), H), gi = clampI(Math.floor(x1 / C), W), gj = clampI(Math.floor(y1 / C), H);
    function clampI(v, m) { return Math.max(0, Math.min(m - 1, v)); }
    var open = [[si, sj]], g = {}, prev = {}, key = function (i, j) { return i + ',' + j; }, done = {}, found = false, guard = 0;
    g[key(si, sj)] = 0;
    while (open.length && guard++ < 4000) {
      var bi = 0; for (var q = 1; q < open.length; q++) { var A = open[q], B = open[bi]; if (g[key(A[0], A[1])] + Math.hypot(A[0] - gi, A[1] - gj) < g[key(B[0], B[1])] + Math.hypot(B[0] - gi, B[1] - gj)) bi = q; }
      var cur = open.splice(bi, 1)[0], ck = key(cur[0], cur[1]); if (done[ck]) continue; done[ck] = 1;
      if (cur[0] === gi && cur[1] === gj) { found = true; break; }
      for (var di = -1; di <= 1; di++) for (var dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue; var ni = cur[0] + di, nj = cur[1] + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
        var nk = key(ni, nj), endCell = (ni === gi && nj === gj); if (done[nk] || (!endCell && !free(ni, nj))) continue;
        if (di && dj && (!free(cur[0] + di, cur[1]) || !free(cur[0], cur[1] + dj)) && !endCell) continue;   // no squeezing past corners
        var ng = g[ck] + (di && dj ? 1.414 : 1); if (g[nk] == null || ng < g[nk]) { g[nk] = ng; prev[nk] = ck; open.push([ni, nj]); }
      }
    }
    if (!found) return [];
    var cells = [], k2 = key(gi, gj); while (k2 && k2 !== key(si, sj)) { var ij = k2.split(','); cells.unshift({ x: (+ij[0] + 0.5) * C, y: (+ij[1] + 0.5) * C }); k2 = prev[k2]; }
    cells.pop();                                            // the last cell is the goal's own; walk the last bit straight to the spot
    var out = [], ax = x0, ay = y0, i2 = 0;                 // pull the path tight: keep only the corners we cannot see past
    while (i2 < cells.length) {
      var far = i2; for (var m = cells.length - 1; m > i2; m--) if (clear(ax, ay, cells[m].x, cells[m].y)) { far = m; break; }
      if (far === cells.length - 1 && clear(cells[far].x, cells[far].y, x1, y1)) { out.push(cells[far]); break; }
      out.push(cells[far]); ax = cells[far].x; ay = cells[far].y; i2 = far + 1;
    }
    while (out.length && clear(x0, y0, out[0].x, out[0].y) && out.length > 1 && clear(x0, y0, out[1].x, out[1].y)) out.shift();
    if (out.length === 1 && clear(x0, y0, x1, y1)) return [];
    return out;
  }
  function route(pd, a, b) {
    var prev = {}, q = [a], seen = {}; seen[a] = 1;
    while (q.length) { var n = q.shift(); if (n === b) break; (pd.edges[n] || []).forEach(function (m) { if (!seen[m]) { seen[m] = 1; prev[m] = n; q.push(m); } }); }
    var out = [b]; while (out[0] !== a && prev[out[0]]) out.unshift(prev[out[0]]); return out;
  }
  // ---- v17: door keep-clear zones. Nobody may stop (idle / wait / reserve a spot) where they would hide a door: within KC_R cells of the
  // room's entrance spot, or with their click box over any door-like static (an exit with a handler). They may still walk through.
  var KC_R = 0.9, KC_ID = /door|arch|stair|hatch|trap|vault|classroom|exit/i;
  function kcRects(art) {
    if (!art) return [];
    if (art._kcRects) return art._kcRects;
    var out = [];
    (art.statics || []).forEach(function (s) { if (s && s.fn && s.stop && s.id && KC_ID.test(String(s.id)) && !/window|porthole/i.test(String(s.id))) out.push({ id: String(s.id), x0: s.x + s.w * 0.2, y0: s.y + s.h * 0.2, x1: s.x + s.w * 0.8, y1: s.y + s.h * 0.85 }); });      // the heart of the door: a person covering this blocks the tap
    art._kcRects = out; return out;
  }
  function kcBlockedAt(art, pd, x, y, z) {
    var d = pd.spots && pd.spots.door, i;
    if (d && Math.hypot(x - d.x, y - d.y) < KC_R) return true;
    var p = P(x, y, z || 0), rs = kcRects(art);
    for (i = 0; i < rs.length; i++) { var r = rs[i]; if (p[0] + 9 > r.x0 && p[0] - 9 < r.x1 && p[1] > r.y0 && p[1] - 35 < r.y1) return true; }
    return false;
  }
  function kcSpot(art, pd, name) {          // is standing at this named spot a door-blocker? (the entrance spot itself is only for passing through)
    var sp = pd.spots && pd.spots[name]; if (!sp || name === 'door' || pd.dest === name || (pd.kcOK && pd.kcOK.indexOf(name) >= 0)) return false;   // dest / kcOK: spots whose whole point is the door (passers who go through it)
    var c = pd._kc || (pd._kc = {}); if (c[name] === undefined) c[name] = kcBlockedAt(art, pd, sp.x, sp.y, sp.z);
    return c[name];
  }
  function kcEscape(art, pd, at) {          // the nearest reachable spot that does not block a door
    var here = pd.spots[at], best = null, bd = 1e9, k;
    for (k in pd.spots) { if (k === 'door' || k === at || kcSpot(art, pd, k)) continue; var q = pd.spots[k], d = Math.hypot(q.x - here.x, q.y - here.y); if (route(pd, at, k).length > 1 && route(pd, at, k)[0] === at && d < bd) { bd = d; best = k; } }
    return best;
  }
  function kcChoose(art, pd, at, t, leaving) {      // pd.next(), never to a door-blocking spot; a person already standing in a door zone is moved out
    var to = pd.next(at, t);
    if (leaving || !art || pd.dest) return to;      // (passers with a `dest` just walk through; they stop at the door on purpose)
    for (var i = 0; i < 10 && to && kcSpot(art, pd, to); i++) to = pd.next(at, t);
    if (to && kcSpot(art, pd, to)) to = null;
    if ((!to || to === at) && at !== 'door' && kcSpot(art, pd, at)) to = kcEscape(art, pd, at);
    if (to && to === at) to = null;
    return to;
  }
  function pickLine(pool) { return pool && pool.length ? pool[(Math.random() * pool.length) | 0] : null; }

  // ------------------------------------------------------------------ the interior scene (one scene, any registered room)
  function makeScene() {
    return class InteriorScene extends Phaser.Scene {
      constructor() { super({ key: KEY }); }
      create(data) {
        if (Object.prototype.hasOwnProperty.call(this, 'applyLight')) delete this.applyLight;   // v22: a room's own light override must not leak into the next room
        var sc = this, key = (data && data.room) || S.room || 'shop', def = ROOMS[key] || ROOMS[ORDER[0]], T0 = 'gwi-' + def.key + '-';
        setGeom(def.geom);
        S.scene = this; this.def = def; this.fade = 0; this.closing = false; this.age = 0; this.room = []; this.ui = []; this.fx = []; this.bubbles = []; this.dyn = []; this.T0 = T0;
        wrapPaint(def); var art = def.paint();
        if (art && art._freed) { if (GW.Interior) GW.Interior._stale = (GW.Interior._stale || []).concat(def.key); console.warn('room ' + def.key + ' kept freed art'); }
        var ov = def._ov || (def._ov = def.overlays ? def.overlays(art) : paintOverlays(def.view, def.doorU)), fx = paintFX();
        this.art = art;
        ['bg', 'glow', 'magic'].forEach(function (k) { crisp(sc, T0 + k, art[k].c); });
        ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { crisp(sc, T0 + k, ov[k]); });
        var fl = crisp(sc, 'gwi-flame', fx.flame), sp = crisp(sc, 'gwi-sparkle', fx.sparkle);
        crisp(sc, 'gwi-steam', fx.steam); crisp(sc, 'gwi-bubble', fx.bubble); crisp(sc, 'gwi-ember', fx.ember); crisp(sc, 'gwi-zzz', fx.zzz); crisp(sc, T0 + 'drop', paintDrop());
        this.frames(fl, 3, 5, 6); this.frames(sp, 2, 7, 7);
        var A = this.A = function (o) { sc.room.push(o); return o; };
        this.backdrop = A(this.add.rectangle(-4000, -4000, 9000, 9000, 0x120c22, 1).setOrigin(0, 0).setDepth(-10).setAlpha(0.84));
        A(this.add.image(0, 0, T0 + 'drop').setOrigin(0, 0).setDepth(-5));
        A(this.add.image(0, 0, T0 + 'bg').setOrigin(0, 0).setDepth(0));
        this.pDay = A(this.add.image(0, 0, T0 + 'day').setOrigin(0, 0).setDepth(1));
        this.pDusk = A(this.add.image(0, 0, T0 + 'dusk').setOrigin(0, 0).setDepth(1.1));
        this.pNight = A(this.add.image(0, 0, T0 + 'night').setOrigin(0, 0).setDepth(1.2));
        this.doorOpen = A(this.add.image(0, 0, T0 + 'door').setOrigin(0, 0).setDepth(2).setAlpha(0)); this.doorT = 0;
        this.boxes = null; this.extraFlames = null; this.owls = null; this.quiet = 0; this.lastT = null;   // v10: nothing carries over from the previous room (same scene object)
        if (def.build) safe(function () { def.build(sc, art); });
        safe(function () { var X = GW.RoomExtras && GW.RoomExtras[def.key]; if (X) X(sc, art); });      // v53: something of somebody else's that is in here for now (js/smudge.js)
        safe(function () { sc.liftFurniture(art, ov); });    // v33.1
        if (!this.textures.exists(T0 + 'shade')) { var sh = mk(RW, RH); sh.g.drawImage(art.bg.c, 0, 0); sh.g.globalCompositeOperation = 'source-in'; sh.g.fillStyle = '#1b1438'; sh.g.fillRect(0, 0, RW, RH); crisp(sc, T0 + 'shade', sh.c); }
        this.roomShade = A(this.add.image(0, 0, T0 + 'shade').setOrigin(0, 0).setDepth(5001).setAlpha(0));
        this.shaft = A(this.add.image(0, 0, T0 + 'shaft').setOrigin(0, 0).setDepth(5100).setBlendMode(ADD()));
        this.glow = A(this.add.image(0, 0, T0 + 'glow').setOrigin(0, 0).setDepth(5200).setBlendMode(ADD()));
        this.magic = A(this.add.image(0, 0, T0 + 'magic').setOrigin(0, 0).setDepth(5210).setBlendMode(ADD()));
        this.flames = (art.flames || []).concat(this.extraFlames || []).map(function (p, i) { return A(sc.add.image(p[0] + 0.5, p[1] + 1, 'gwi-flame', 'f' + (i % 3)).setOrigin(0.5, 1).setDepth(p[2] || 5300)); });
        this.sparks = {};
        Object.keys(art.eggs || {}).forEach(function (id) {
          var e = art.eggs[id];
          sc.sparks[id] = A(sc.add.image(e.sx, e.sy, 'gwi-sparkle', 'f0').setOrigin(0.5, 0.5).setDepth(5400).setAlpha((S.eggDone[id] || S.eggSeen[id]) ? 0.15 : 1));
        });
        // people and the cat
        var t = timeNow();
        this.people = (def.people || []).map(function (pd) {
          var sheet = paintPerson(pd.look), tex = crisp(sc, 'gwi-p-' + pd.look.key, sheet.c);
          Object.keys(sheet.frames).forEach(function (k) { sheet.frames[k].list.forEach(function (fr) { if (!tex.has(fr.n)) tex.add(fr.n, 0, fr.x, fr.y, FW, FH); }); });
          var here = pd.present(t), st = pd.start ? pd.start(t) : 'counter', s0 = pd.spots[st];
          var v = { pd: pd, frames: sheet.frames, x: s0.x, y: s0.y, z: s0.z || 0, at: st, path: [], anim: s0.anim || 'idle', dir: s0.face || 'down', fi: 0, ft: 0, wait: 2500, act: s0.act || '', away: !here, alpha: here ? 1 : 0, talkT: 6000 + Math.random() * 5000 };
          v.sp = A(sc.add.image(0, 0, 'gwi-p-' + pd.look.key, 'idle-down-0').setOrigin(0.5, 1).setDepth(100));
          var shk = GW.Sprites && GW.Sprites.SHADOW_KEY; v.sh = (shk && sc.textures.exists(shk)) ? A(sc.add.image(0, 0, shk).setDepth(99).setAlpha(0.8)) : null;
          return v;
        });
        this.cs = null; this.cat = null;
        if (def.cat && this.textures.exists('gw-prop-cat')) {
          var night = !def.cat.awake(t), c0 = def.cat.spots[night ? def.cat.bed : def.cat.start];
          this.cat = { x: c0.x, y: c0.y, path: [], wait: 3000, flip: false, fi: 0, ft: 0 };
          this.cs = A(this.add.image(0, 0, 'gw-prop-cat', 'f4').setOrigin(0.5, 1).setDepth(100));
        }
        if (def.after) safe(function () { def.after(sc, art); });
        // cameras: main shows the room (zoomed), ui draws bubbles/buttons at screen scale
        this.uiCam = this.cameras.add(0, 0, this.scale.width, this.scale.height);
        this.cameras.main.setAlpha(0); this.uiCam.setAlpha(0);
        this.room.forEach(function (o) { sc.uiCam.ignore(o); });
        this.buildUI(); this.layout();
        this.onResize = function () { safe(function () { sc.layout(); }); };
        this.scale.on('resize', this.onResize);
        var dn = null;
        this.input.on('pointerdown', function (p) { dn = { x: p.x, y: p.y }; });
        this.input.on('pointermove', function (p) { if (!p.isDown) safe(function () { sc.game.canvas.style.cursor = sc.pick(p.x, p.y) ? 'pointer' : ''; }); });
        this.input.on('pointerup', function (p) { var d = dn; dn = null; if (!d || Math.hypot(p.x - d.x, p.y - d.y) > 12 || sc.age < 250 || sc.closing) return; safe(function () { sc.tap(p.x, p.y); }); });
        if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', function () { close(); });
        this.events.once('shutdown', function () { safe(function () { freeRoom(sc); }); safe(function () { sc.scale.off('resize', sc.onResize); }); (sc.bubbles || []).forEach(function (b) { safe(function () { sc.textures.remove(b.key); }); }); sc.bubbles = []; S.scene = null; });
        this.applyLight(t);
      }
      // v33.1: every recorded footprint (art.solids) taller than a step becomes a depth-sorted box: its silhouette is cut out of the
      //   background into its own image, so people behind a counter go behind it and people in front stay in front (depthAt below).
      liftFurniture(art, ov) {
        if (!art || !art.solids || !art.bg || this.def.noLift || NOLIFT[this.def.key]) return;
        var sc = this, src = art.bg.c, own = (this.boxes || []).slice(), list = [], sb = art.sleepBed && art.sleepBed.B;
        // where people actually walk: every route edge (with its detour), sampled
        var walk = [];
        (this.def.people || []).forEach(function (pd) { Object.keys(pd.edges || {}).forEach(function (a) { (pd.edges[a] || []).forEach(function (b) {
          var A = pd.spots[a], B = pd.spots[b]; if (!A || !B) return; var pts = [A].concat(detour(art, sc.def.geom, A.x, A.y, B.x, B.y), [B]);
          for (var i = 0; i + 1 < pts.length; i++) { var p = pts[i], q = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 0.1)); for (var j = 0; j <= n; j++) walk.push([p.x + (q.x - p.x) * j / n, p.y + (q.y - p.y) * j / n]); }
        }); }); });
        art.solids.forEach(function (r, i) {
          var H = r[4] || 0; if (H < 10) return;                               // rugs, steps and hearth stones stay painted
          // only lift a piece someone can actually walk behind (their sprite would overlap it); pieces against the walls stay painted
          var top = P(r[0], r[1], H)[1], behind = walk.some(function (w) {
            if (!(w[0] < r[2] && w[1] < r[3]) || (w[0] > r[0] && w[1] > r[1])) return false;    // behind its front corner, and not on it
            var f = P(w[0], w[1], 0), lft = P(r[0], r[3], 0)[0], rgt = P(r[2], r[1], 0)[0], bot = P(r[2], r[3], 0)[1];
            return f[0] + 8 > lft && f[0] - 8 < rgt && f[1] > top - 4 && f[1] - 34 < bot;              // a person's sprite overlaps its silhouette
          });
          if (!behind) return;
          if (own.some(function (b) { return r[0] < b.x1 && r[2] > b.x0 && r[1] < b.y1 && r[3] > b.y0; })) return;   // the room already lifts it
          if (sb && r[0] < sb.x1 && r[2] > sb.x0 && r[1] < sb.y1 && r[3] > sb.y0) return;                              // the bed someone sleeps in
          var x0 = r[0] - 0.04, y0 = r[1] - 0.04, x1 = r[2] + 0.04, y1 = r[3] + 0.04, h = H + 3;
          var pts = [P(x0, y1, 0), P(x1, y1, 0), P(x1, y0, 0), P(x1, y0, h), P(x0, y0, h), P(x0, y1, h)];
          var bx = 1e9, by = 1e9, ex = -1e9, ey = -1e9; pts.forEach(function (q) { bx = Math.min(bx, q[0]); by = Math.min(by, q[1]); ex = Math.max(ex, q[0]); ey = Math.max(ey, q[1]); });
          bx = Math.floor(bx) - 1; by = Math.floor(by) - 1; ex = Math.ceil(ex) + 2; ey = Math.ceil(ey) + 2;
          function cut(key, from) {                                            // the silhouette of this piece, cut from one layer
            if (sc.textures.exists(key)) return true; if (!from || from.width < 2) return false;
            var c = mk(ex - bx, ey - by), g = c.g;
            g.save(); g.beginPath(); g.moveTo(pts[0][0] - bx - 1, pts[0][1] - by + 1); for (var k = 1; k < pts.length; k++) g.lineTo(pts[k][0] - bx + (k === 1 || k === 2 ? 1 : 0), pts[k][1] - by + (k <= 2 ? 1 : 0)); g.closePath(); g.clip();
            g.drawImage(from, -bx, -by); g.restore(); crisp(sc, key, c.c); return true;
          }
          var key = sc.T0 + 'lift' + i, dep = 100 + (r[2] + r[3]) * 10; cut(key, src);
          var im = sc.A(sc.add.image(bx, by, key).setOrigin(0, 0).setDepth(dep)), lit = {};
          ['day', 'dusk', 'night'].forEach(function (k, j) { if (ov && cut(key + k, ov[k])) lit[k] = sc.A(sc.add.image(bx, by, key + k).setOrigin(0, 0).setDepth(dep + 0.01 * (j + 1)).setAlpha(0)); });
          list.push({ x0: r[0], y0: r[1], x1: r[2], y1: r[3], img: im, lit: lit });
        });
        if (!list.length) return;
        this.boxes = own.concat(list);
        // props the room drew straight onto the background (depth 2.5-99) that overlap a lifted piece go just above it, as they were before
        var lifted = list.map(function (b) { return b.img; }).concat(list.reduce(function (a, b) { return a.concat(Object.keys(b.lit).map(function (k) { return b.lit[k]; })); }, []));
        (this.room || []).forEach(function (o) {
          if (!o || lifted.indexOf(o) >= 0 || typeof o.depth !== 'number' || o.depth <= 2.5 || o.depth >= 99.5 || !o.getBounds) return;
          var ob; try { ob = o.getBounds(); } catch (e) { return; }
          list.forEach(function (b) { var ib = b.img.getBounds(); if (ob.x < ib.x + ib.width && ob.x + ob.width > ib.x && ob.y < ib.y + ib.height && ob.y + ob.height > ib.y) o.setDepth(Math.max(o.depth, b.img.depth + 0.05)); });
        });
      }
      depthAt(x, y) {            // a point is in front of a box if it is past the box's +ix or +iy side, else behind it
        var d = 100 + (x + y) * 10, bx = this.boxes || [];
        for (var i = 0; i < bx.length; i++) { var b = bx[i], bd = b.img.depth, inside = x > b.x0 && y > b.y0 && x < b.x1 && y < b.y1;
          if (x > b.x1 || y > b.y1 || (inside && b.lit)) d = Math.max(d, bd + 0.6); else d = Math.min(d, bd - 0.6); }   // v33.1: sitting on a lifted piece is in front of it
        return d;
      }
      frames(t, n, w, h, y) { for (var i = 0; i < n; i++) if (!t.has('f' + i)) t.add('f' + i, 0, i * w, y || 0, w, h); return t; }
      buildUI() {
        var sc = this, d = this.def;
        this.closeBtn = this.uiImage('gwi-ui-close', function (c) {
          c.width = 44; c.height = 44; var g = c.getContext('2d'); g.fillStyle = 'rgba(30,20,55,0.92)'; g.beginPath(); g.arc(22, 22, 20, 0, 7); g.fill();
          g.strokeStyle = '#e8b84a'; g.lineWidth = 3; g.stroke(); g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(15, 15); g.lineTo(29, 29); g.moveTo(29, 15); g.lineTo(15, 29); g.stroke();
        });
        this.title = this.uiImage('gwi-ui-' + d.key + '-t', function (c) { sc.cardCanvas(c, d.title, d.sub + ' · Esc or ✕ to leave'); });
        this.titleNight = this.uiImage('gwi-ui-' + d.key + '-tn', function (c) { sc.cardCanvas(c, d.title, d.subClosed + ' · Esc or ✕ to leave'); });
      }
      cardCanvas(c, a, b) {
        var g = c.getContext('2d'); g.font = 'bold 17px Georgia, serif'; var w1 = g.measureText(a).width; g.font = '12px Georgia, serif'; var w2 = g.measureText(b).width;
        c.width = Math.ceil(Math.max(w1, w2) + 28); c.height = 48; g = c.getContext('2d');
        g.fillStyle = 'rgba(30,20,55,0.88)'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#4a3a6e'; g.lineWidth = 2; g.strokeRect(1, 1, c.width - 2, c.height - 2);
        g.fillStyle = '#e8b84a'; g.font = 'bold 17px Georgia, serif'; g.textBaseline = 'top'; g.fillText(a, 14, 7); g.fillStyle = '#f7f1e3'; g.font = '12px Georgia, serif'; g.fillText(b, 14, 28);
      }
      uiImage(key, draw) {
        if (!this.textures.exists(key)) { var c = document.createElement('canvas'); draw(c); this.textures.addCanvas(key, c); }
        var im = this.add.image(0, 0, key).setOrigin(0.5, 0.5).setDepth(10); this.cameras.main.ignore(im); this.ui.push(im); return im;
      }
      layout() {
        var w = this.scale.width, h = this.scale.height, m = 8;
        var s = Math.min((w - 2 * m) / CB.w, (h - 2 * m) / CB.h); if (s >= 2) s = Math.floor(s); s = Math.max(0.5, s);
        this.s = s; this.ox = w / 2 - (CB.x + CB.w / 2) * s; this.oy = h / 2 - (CB.y + CB.h / 2) * s;
        var cam = this.cameras.main; cam.setSize(w, h); cam.setZoom(s); cam.centerOn((w / 2 - this.ox) / s, (h / 2 - this.oy) / s);
        this.uiCam.setSize(w, h);
        var L = this.ox + CB.x * s, Rr = this.ox + (CB.x + CB.w) * s, Tp = this.oy + CB.y * s, B = this.oy + (CB.y + CB.h) * s, sc = this;
        var cx = Math.min(w - 28, Rr - 28), cy = Tp + 28; if (cx > w - 190 || w < 700) cy = Math.max(cy, 76);
        this.closeBtn.setPosition(cx, cy); this.closeR = { x: cx, y: cy, r: 28 };
        var tw = this.title.width, tm = 'none', tx = 0, ty = 0;
        if (h - B >= 58) { tm = 'below'; tx = w / 2; ty = B + 30; }
        else if (s >= 2 && L >= 240 && tw < 50 * s * 2.2) { tm = 'corner'; tx = L + tw / 2 + 6; ty = Tp + 30; }
        else if (Tp >= 112) { tm = 'above'; tx = w / 2; ty = Tp - 30; }
        this.titleMode = tm;
        [this.title, this.titleNight].forEach(function (t) { t.setScale(w < 520 ? 0.85 : 1); t.setPosition(tx, ty); });
        void sc;
      }
      toAP(x, y) { return [(x - this.ox) / this.s, (y - this.oy) / this.s]; }
      toScreen(ax, ay) { return [this.ox + ax * this.s, this.oy + ay * this.s]; }
      pick(x, y) {
        if (Math.hypot(x - this.closeR.x, y - this.closeR.y) < this.closeR.r) return { kind: 'close' };
        var a = this.toAP(x, y), ax = a[0], ay = a[1], i, sc = this;
        if (this.cs && this.cs.visible) { var cp = P(this.cat.x, this.cat.y); if (ax > cp[0] - 13 && ax < cp[0] + 13 && ay > cp[1] - 17 && ay < cp[1] + 2) return { kind: 'cat' }; }
        var st0 = this.art.statics || [];  // Easter eggs win over people standing in front of them
        for (i = 0; i < st0.length; i++) { var r0 = st0[i]; if ((r0.egg || r0.first) && ax >= r0.x && ay >= r0.y && ax < r0.x + r0.w && ay < r0.y + r0.h) return { kind: 'static', s: r0 }; }
        for (i = 0; i < this.people.length; i++) {
          var v = this.people[i]; if (v.away || v.alpha < 0.5) continue;
          var vp = P(v.x, v.y, v.z || 0); if (ax > vp[0] - 9 && ax < vp[0] + 9 && ay > vp[1] - 35 && ay < vp[1] && !(this.def.occludes && this.def.occludes(sc, ax, ay, vp))) return { kind: 'person', v: v };
        }
        for (i = 0; i < this.dyn.length; i++) { var dh = this.dyn[i](ax, ay); if (dh) return dh; }
        var st = this.art.statics || [];
        for (i = 0; i < st.length; i++) { var r = st[i]; if (ax >= r.x && ay >= r.y && ax < r.x + r.w && ay < r.y + r.h) return { kind: 'static', s: r }; }
        if (this.def.view && ax > OX + 52 && ax < OX + 88 && ay > OY - 50 && ay < OY + 6 && ay < OY - 35 + (ax - OX) / 2) return { kind: 'window' };
        return inPoly(OUTLINE, ax, ay) ? null : { kind: 'outside' };
      }
      tap(x, y) { this.tapping = true; try { this.tap0(x, y); } finally { this.tapping = false; } }
      tap0(x, y) {
        var hit = this.pick(x, y), sc = this, opts = S.opts || {}, def = this.def;
        if (!hit) return;
        if (hit.kind === 'close' || hit.kind === 'outside') return close();
        sfx('click');
        if (hit.kind === 'cat') { var cp = P(this.cat.x, this.cat.y); this.say(pickLine(def.cat.lines), cp[0], cp[1] - 16, 'cat'); this.cat.wait = Math.max(this.cat.wait, 2500); this.cat.path = []; return; }
        if (hit.kind === 'person') { var v = hit.v, pd = v.pd; safe(function () { if (GW.Guests) GW.Guests.met(pd.name); }); this.sayP(v, pickLine(pd.lines.click)); if (typeof opts.onInfo === 'function') safe(function () { opts.onInfo({ name: pd.name, role: pd.role, activity: v.act }); }); return; }
        if (hit.kind === 'window') { var t = timeNow(); this.say(def.windowLine ? def.windowLine(t) : 'A lovely view.', OX + 70, OY - 46, 'parch'); return; }
        var s = hit.s;
        if (s.info && typeof opts.onInfo === 'function') safe(function () { opts.onInfo(s.info(sc)); });
        if (s.fn) safe(function () { s.fn(sc, s); });
        if (s.stop) return;
        var txt = s.text || (s.texts ? s.texts[(s.i != null ? s.i : (Math.random() * s.texts.length | 0)) % s.texts.length] : null);
        if (typeof txt === 'function') txt = txt(sc);
        if (s.egg) { txt = eggLabel(s.egg, s.text || txt); this.sparkBurst(s.x + s.w / 2, s.y + 4); this.findEgg(s.egg); }
        if (txt) this.say(txt, s.x + s.w / 2, s.y - 2, s.kind || 'parch');
      }
      findEgg(id) {
        if (S.eggDone[id]) return; S.eggDone[id] = true; sfx('egg');
        if (this.sparks[id]) this.sparks[id].setAlpha(0.15);
        var opts = S.opts || {}; if (typeof opts.onEgg === 'function') safe(function () { opts.onEgg(id); });
      }
      // ---- bubbles, drawn on a canvas at screen resolution so text stays crisp
      say(text, ax, ay, kind, follow) {
        if (!text || this.hush()) return;
        var key = 'gwi-bub-' + (S.bubN = (S.bubN || 0) + 1), c = document.createElement('canvas'), g = c.getContext('2d'), maxW = 190, fs = 13;
        g.font = fs + 'px Georgia, serif';
        var words = String(text).split(' '), lines = [], cur = '';
        words.forEach(function (wd) { var nx = cur ? cur + ' ' + wd : wd; if (cur && g.measureText(nx).width > maxW) { lines.push(cur); cur = wd; } else cur = nx; }); lines.push(cur);
        var tw = Math.ceil(Math.max.apply(null, lines.map(function (l) { return g.measureText(l).width; }))), W2 = tw + 18, Hh = lines.length * 16 + 12;
        c.width = W2 + 4; c.height = Hh + 10; g = c.getContext('2d');
        var bgc = kind === 'parch' ? '#f6e7c4' : '#fbf6ea', edge = kind === 'parch' ? '#8a5a3a' : '#4a3a6e';
        g.fillStyle = edge; g.fillRect(2, 0, W2, Hh + 2); g.fillRect(0, 2, W2 + 4, Hh - 2); g.fillStyle = bgc; g.fillRect(2, 2, W2, Hh - 2); g.fillRect(4, 1, W2 - 4, Hh);
        g.fillStyle = edge; g.fillRect(W2 / 2 - 4, Hh + 1, 9, 3); g.fillRect(W2 / 2 - 2, Hh + 4, 5, 3); g.fillRect(W2 / 2, Hh + 7, 1, 2);
        g.fillStyle = bgc; g.fillRect(W2 / 2 - 3, Hh, 7, 3); g.fillRect(W2 / 2 - 1, Hh + 3, 3, 3);
        g.fillStyle = kind === 'parch' ? '#4a2c1c' : '#2b2140'; g.font = (kind === 'cat' ? 'italic ' : '') + fs + 'px Georgia, serif'; g.textBaseline = 'top';
        lines.forEach(function (l, i) { g.fillText(l, 11, 8 + i * 16); });
        this.textures.addCanvas(key, c);
        var im = this.add.image(0, 0, key).setOrigin(0.5, 1).setDepth(20); this.cameras.main.ignore(im);
        var tag = follow ? 'p' + this.people.indexOf(follow) : kind;
        this.bubbles.forEach(function (b) { if (b.tag === tag) b.life = Math.min(b.life, 150); });
        // v10 bubble cap: at most MAX_BUBBLES live bubbles in a room; the oldest make way for the new one
        var live = this.bubbles.filter(function (b) { return b.life > 150; });
        while (live.length >= MAX_BUBBLES) live.shift().life = 150;
        var bb = { im: im, key: key, ax: ax, ay: ay, life: 2600 + String(text).length * 45, tag: tag, follow: follow, n: S.bubN };
        this.bubbles.push(bb); this.placeBubble(bb); this.stackBubbles();
      }
      hush() { return this.quiet > 0 && !this.tapping; }        // v10: chatter is muted for a moment after a time jump (taps still answer)
      stackBubbles() {          // v10: older bubbles keep their place; a newer one that would overlap is lifted above it, or dropped if no room
        var placed = [], i, j, k;
        for (i = 0; i < this.bubbles.length; i++) {
          var b = this.bubbles[i], im = b.im, w = im.width, h = im.height;
          for (k = 0; k < 6; k++) {
            var moved = false, x0 = im.x - w / 2, y0 = im.y - h;
            for (j = 0; j < placed.length; j++) { var r = placed[j]; if (x0 < r.x + r.w && x0 + w > r.x && y0 < r.y + r.h && y0 + h > r.y) { im.y = r.y - 2; moved = true; break; } }
            if (!moved) break;
          }
          if (im.y - h < 2 && b.life > 150) b.life = 150;
          placed.push({ x: im.x - w / 2, y: im.y - h, w: w, h: h });
        }
      }
      sayP(v, text) { var vp = P(v.x, v.y, v.z || 0); this.say(text, vp[0], vp[1] - 37, 'velda', v); }
      placeBubble(b) {
        if (b.follow) { var vp = P(b.follow.x, b.follow.y, b.follow.z || 0); b.ax = vp[0]; b.ay = vp[1] - 37; }
        var p = this.toScreen(b.ax, b.ay), w = this.scale.width, hw = b.im.width / 2;
        b.im.setPosition(Math.max(hw + 4, Math.min(w - hw - 4, p[0])), Math.max(b.im.height + 4, p[1]));
      }
      burst(ax, ay, tex, n, tints, spread) {
        for (var i = 0; i < n; i++) { var im = this.add.image(ax, ay, tex).setDepth(5250); if (tints) im.setTint(tints[i % tints.length]); this.uiCam.ignore(im); this.fx.push({ im: im, vx: (Math.random() - 0.5) * (spread || 40), vy: -30 - Math.random() * 40, life: 900 + Math.random() * 500, t: 0 }); }
      }
      sparkBurst(ax, ay) { for (var i = 0; i < 10; i++) { var im = this.add.image(ax, ay, 'gwi-sparkle', 'f' + (i % 2)).setDepth(5450); this.uiCam.ignore(im); var a = i / 10 * Math.PI * 2; this.fx.push({ im: im, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30 - 10, life: 700, t: 0 }); } }
      puff(ax, ay, tex, vy, life, depth) { var im = this.add.image(ax, ay, tex).setDepth(depth || 5240).setAlpha(0); this.uiCam.ignore(im); this.fx.push({ im: im, vx: (Math.random() - 0.5) * 6, vy: vy || -16, life: life || 2400, t: 0, steam: true }); return im; }
      beginClose() { this.closing = true; }
      applyLight(t) {
        var L = nightOf(t), k = L.k;
        this.pDay.setAlpha(1 - L.night); this.pDusk.setAlpha(Math.min(1, L.dusk * 1.3) * (1 - L.night)); this.pNight.setAlpha(L.night);
        var pd0 = this.pDay.alpha, pk0 = this.pDusk.alpha, pn0 = this.pNight.alpha;
        (this.boxes || []).forEach(function (b) { if (!b.lit) return; if (b.lit.day) b.lit.day.setAlpha(pd0); if (b.lit.dusk) b.lit.dusk.setAlpha(pk0); if (b.lit.night) b.lit.night.setAlpha(pn0); });
        this.roomShade.setAlpha(0.5 * L.night + 0.1 * L.dusk); this.shaft.setAlpha((1 - L.night) * (0.18 + 0.1 * L.dusk));
        this.glow.setAlpha(0.22 + 0.78 * k); this.magic.setAlpha(0.45 + 0.55 * k);
        var p0 = this.people[0], closed = this.def.closed ? this.def.closed(this, t) : (p0 && p0.away && !p0.leaving), tv = this.titleMode !== 'none';
        this.title.setVisible(tv && !closed); this.titleNight.setVisible(tv && !!closed);
      }
      setAnim(v, name) { if (v.anim !== name) { v.anim = name; v.fi = 0; v.ft = 0; } }
      tickPerson(v, dt, t) {
        var pd = v.pd, here = pd.present(t), sc = this, ex = (pd.exitAt && pd.exitAt(t)) || 'door';   // v33.1: exitAt: leave/arrive by another way (a ladder upstairs)
        if (v.away && here && !v.arriving) { v.away = false; v.arriving = true; v.x = pd.spots[ex].x; v.y = pd.spots[ex].y; v.alpha = 0; v.at = ex; var to0 = kcChoose(this.art, pd, ex, t, false) || kcEscape(this.art, pd, ex) || pd.next(ex, t); v.path = route(pd, ex, to0).slice(1); v.wait = 0; if (pd.doorFx) pd.doorFx(sc, v, 'in'); else this.doorT = 1600; this.sayP(v, pickLine(pd.lines.arrive)); }
        if (!v.away && !here && !v.leaving) { v.leaving = true; v.arriving = false; v.path = route(pd, v.at, ex).slice(1); v.wait = 0; v.act = pd.leaveAct || 'Going home'; this.sayP(v, pickLine(pd.lines.leave)); }
        // v28.2: never get stuck half-way out (Osric froze in the boathouse doorway). Leaving cancels arriving (the two fades used to cancel each other
        // out and leave someone at 20% in the doorway); due back before they are gone (e.g. a shower passed): stay and get back to work;
        // told to leave while already in the doorway: the walk out is empty, so fade now; lost the walk out elsewhere: head for the door again
        if (!v.away && v.leaving) {
          if (here) { v.leaving = false; v.fading = false; v.arriving = v.alpha < 1; v.path = []; v._mine = null; v._held = null; v.wait = 0; v.act = (pd.spots[v.at] && pd.spots[v.at].act) || v.act; }
          else if (!v.fading && !v.path.length && v.at === ex) { if (pd.doorFx) pd.doorFx(sc, v, 'out'); else this.doorT = 1600; v.fading = true; }
          else if (!v.fading && !v.path.length) { v.path = route(pd, v.at, ex).slice(1); if (!v.path.length) v.fading = true; }
        }
        if (v.away) { v.alpha = 0; return; }
        if (!v.fading && v.alpha < 1) v.alpha = Math.min(1, v.alpha + dt / 500);   // v28.2: anyone in the room and not fading out heals to full (no half-ghosts)
        if (v.path.length) leg: {
          var n = pd.spots[v.path[0]];
          if (v._legFor !== v.path[0]) { v._legFor = v.path[0]; v.via = detour(sc.art, sc.def && sc.def.geom, v.x, v.y, n.x, n.y); }   // v33.1: round the furniture, not through it
          if (v.via && v.via.length) {
            var w = v.via[0], wx = w.x - v.x, wy = w.y - v.y, wd = Math.hypot(wx, wy), ws = 1.7 * dt / 1000;
            if (wd <= ws) { v.x = w.x; v.y = w.y; v.via.shift(); }
            else { v.x += wx / wd * ws; v.y += wy / wd * ws; var wsx = wx - wy, wsy = (wx + wy) / 2; v.dir = Math.abs(wsx) > Math.abs(wsy) * 1.6 ? (wsx > 0 ? 'right' : 'left') : (wsy > 0 ? 'down' : 'up'); this.setAnim(v, 'walk'); }
            break leg;
          }
          var dx = n.x - v.x, dy = n.y - v.y, d = Math.hypot(dx, dy), step = 1.7 * dt / 1000;
          v.z = (v.z || 0) + ((n.z || 0) - (v.z || 0)) * Math.min(1, d > 0 ? step / d : 1);
          if (d <= step) { v.x = n.x; v.y = n.y; v.z = n.z || 0; v.at = v.path.shift(); v._legFor = null; v.via = null; }
          else { v.x += dx / d * step; v.y += dy / d * step; var sx = dx - dy, sy = (dx + dy) / 2; v.dir = Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); this.setAnim(v, 'walk'); }
          if (!v.path.length) {
            var sp = pd.spots[v.at]; v.dir = sp.face || 'down'; this.setAnim(v, sp.anim || 'idle'); v.act = sp.act || v.act;
            v.wait = sp.wait ? sp.wait[0] + Math.random() * (sp.wait[1] - sp.wait[0]) : 4500;
            if (v.at === ex && v.leaving) { if (pd.doorFx) pd.doorFx(sc, v, 'out'); else this.doorT = 1600; v.fading = true; }
            if (v.arriving && v.at !== ex) v.arriving = false;
            if (Math.random() < 0.75) this.sayP(v, pickLine(pd.lines[v.at] || pd.lines[sp.anim]));
          }
        } else if (v.fading) {
          v.alpha = Math.max(0, v.alpha - dt / 500); if (v.alpha === 0) { v.away = true; v.leaving = false; v.fading = false; v.act = pd.awayAct || 'Gone home'; }
        } else if (!v.leaving) {
          v.wait -= dt;
          if (v.wait <= 0 || (v.at !== ex && !v.arriving && v._kcFail !== v.at && kcSpot(sc.art, pd, v.at))) { if (v.wait > 0) v.wait = 0; var to = kcChoose(sc.art, pd, v.at, t, false); if (to && to !== v.at) { v.path = route(pd, v.at, to).slice(1); v._kcFail = null; } else { v.wait = 3000; v._kcFail = v.at; } }
          v.talkT -= dt;
          if (v.talkT <= 0) { v.talkT = 9000 + Math.random() * 6000; if (Math.random() < 0.6) { var sp2 = pd.spots[v.at] || {}; sc.sayP(v, pickLine(pd.lines[v.at] || pd.lines[sp2.anim])); } }
        }
        var fr = v.frames[v.anim + (v.anim === 'idle' || v.anim === 'walk' ? '-' + v.dir : '')] || v.frames['idle-down'];
        v.ft += dt; var per = 1000 / fr.fps; while (v.ft >= per) { v.ft -= per; v.fi = (v.fi + 1) % fr.seq.length; }
        v.sp.setFrame(fr.list[fr.seq[v.fi % fr.seq.length]].n);
      }
      tickCat(dt, t) {
        var c = this.cat, cd = this.def && this.def.cat; if (!this.cs || !cd || !c) return;
        if (c.path.length) {
          var n = c.path[0], dx = n.x - c.x, dy = n.y - c.y, d = Math.hypot(dx, dy), step = 1.1 * dt / 1000;
          if (d <= step) { c.x = n.x; c.y = n.y; c.path.shift(); } else { c.x += dx / d * step; c.y += dy / d * step; c.flip = (dx - dy) < 0; }
          c.ft += dt; if (c.ft > 125) { c.ft = 0; c.fi = (c.fi + 1) % 4; } this.cs.setFrame('f' + c.fi);
        } else {
          c.ft += dt; if (c.ft > 333) { c.ft = 0; c.fi = (c.fi + 1) % 8; } this.cs.setFrame(c.fi === 4 ? 'f5' : 'f4');
          c.wait -= dt;
          if (c.wait <= 0) {
            var night = !cd.awake(t), keys = night ? [cd.bed] : Object.keys(cd.spots), to = cd.spots[keys[(Math.random() * keys.length) | 0]], hub = cd.spots[cd.hub];
            c.path = (hub && Math.hypot(to.x - c.x, to.y - c.y) > 2.2) ? [hub, to] : [to]; c.wait = night ? 20000 : 5000 + Math.random() * 7000;
          }
        }
        this.cs.setFlipX(c.flip);
        var cp = P(c.x, c.y); this.cs.setPosition(Math.round(cp[0]), Math.round(cp[1])).setDepth(this.depthAt(c.x, c.y) + 0.5);
      }
      update(time, delta) {
        var dt = Math.min(60, delta || 16), sc = this, t = timeNow(); this.age += dt;
        if (this.lastT != null) { var dT = Math.abs(t - this.lastT); if (Math.min(dT, 1 - dT) > 0.004) this.quiet = QUIET_MS; }   // v10: Skip ahead -> hush for ~2 s
        this.lastT = t; this.quiet = Math.max(0, (this.quiet || 0) - dt);
        this.fade = Math.max(0, Math.min(1, this.fade + (this.closing ? -dt / 180 : dt / 220)));
        this.cameras.main.setAlpha(this.fade); this.uiCam.setAlpha(this.fade);
        if (this.closing && this.fade <= 0) { finishClose(); return; }
        this.people.forEach(function (v) {
          safe(function () { sc.tickPerson(v, dt, t); });
          var vp = P(v.x, v.y, v.z || 0);
          v.sp.setPosition(Math.round(vp[0]), Math.round(vp[1])).setDepth(sc.depthAt(v.x, v.y)).setAlpha(v.alpha).setVisible(v.alpha > 0);
          if (v.sh) v.sh.setPosition(vp[0], vp[1] - 1).setDepth(v.sp.depth - 0.2).setAlpha(0.8 * v.alpha);
        });
        safe(function () { sc.tickCat(dt, t); });
        if (this.doorT > 0) { this.doorT -= dt; this.doorOpen.setAlpha(this.doorT > 0 ? 1 : 0); }
        for (var i = 0; i < this.flames.length; i++) this.flames[i].setFrame('f' + ((Math.floor(time / 150) + i) % 3));
        Object.keys(this.sparks).forEach(function (id, j) { var s = sc.sparks[id]; s.setFrame('f' + (Math.floor(time / 400 + j) % 2)); if (!S.eggDone[id] && !S.eggSeen[id]) s.setAlpha(0.55 + 0.45 * Math.sin(time / 300 + j)); });
        if (this.def.tick) safe(function () { sc.def.tick(sc, dt, t, time); });
        this.fx = this.fx.filter(function (f) {
          f.t += dt; var k = f.t / f.life; if (k >= 1) { f.im.destroy(); return false; }
          f.im.x += f.vx * dt / 1000; f.im.y += f.vy * dt / 1000;
          if (f.steam) { f.im.x += Math.sin((f.t + f.im.y) / 300) * 0.08; f.im.setAlpha(Math.sin(k * Math.PI) * 0.45).setScale(1 + k * 0.9); } else { f.vy += 40 * dt / 1000; f.im.setAlpha(1 - k); }
          return true;
        });
        this.bubbles = this.bubbles.filter(function (b) {
          b.life -= dt; if (b.life <= 0) { b.im.destroy(); safe(function () { sc.textures.remove(b.key); }); return false; }
          sc.placeBubble(b); b.im.setAlpha(Math.min(1, b.life / 250)); return true;
        });
        if (this.bubbles.length > 1) this.stackBubbles();
        this.applyLight(t);
      }
    };
  }

  // ------------------------------------------------------------------ the shop as a room definition
  function shopRoom() {
    var LN = LINES;
    return {
      key: 'shop', building: 'gwb-shop', foot: { x0: 3, y0: 3, x1: 7, y1: 5, h: 230 }, signAt: function (iso) { var d = iso(3.35, 5.5); return { x: d.x - 6, y: d.y - 96 }; },
      title: 'The Gilded Flask', sub: 'Potions & Tinctures', subClosed: 'Closed for the night', view: 'castle', doorU: 57,
      paint: function () {
        var art = paintShopRoom();
        if (!art._wired) {
          art._wired = true;
          var fu = paintFurniture(), c = fu.counter, h = c.hits; art.fu = fu;
          var add = function (r, o) { var s = { x: c.x + r.x, y: c.y + r.y, w: r.w, h: r.h }; for (var k in o) s[k] = o[k]; art.statics.push(s); return s; };
          var beans = add(h.beans, { egg: 'everyflavour-beans', text: 'Every-flavour beans! You got... earwax. Of course.' });
          add(h.scales, { text: 'Brass scales. Accurate to one fairy wing.' });
          add(h.ledger, { text: 'The ledger: "Tuesday. Sold one (1) courage. Customer fled anyway."' });
          add(h.bell, { text: function (sc) { return 'Ding! ' + (sc.people[0] && sc.people[0].away ? '...nobody comes. She has gone home.' : '"Coming, dearie!"'); } });
          art.eggs['everyflavour-beans'] = { sx: beans.x + 14, sy: beans.y + 1 };
          var cp = P(2.4, 3.25);
          art.statics.push({ x: cp[0] - 18, y: cp[1] - 34, w: 36, h: 36, fn: function (sc) { sc.def.stir(sc); } });
          var e = art.eggs['red-potion']; art.statics.push({ x: e.x, y: e.y, w: e.w, h: e.h, egg: 'red-potion', text: 'A red potion. Restores exactly one heart.' });
          art.bottles.forEach(function (r, i) { art.statics.push({ x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2, texts: BOTTLES, i: i }); });
        }
        return art;
      },
      build: function (sc, art) {
        var fu = art.fu, A = sc.A;
        crisp(sc, 'gwi-cauldron', fu.cauldron.c); crisp(sc, 'gwi-counter', fu.counter.c); crisp(sc, 'gwi-front', fu.front);
        sc.frames(crisp(sc, 'gwi-liquid', fu.liquid), 4, 26, 8); sc.frames(crisp(sc, 'gwi-fire', fu.fire), 3, 20, 10);
        var cp = P(2.4, 3.25);
        sc.cauldron = A(sc.add.image(cp[0] - fu.cauldron.ox, cp[1] - fu.cauldron.oy, 'gwi-cauldron').setOrigin(0, 0).setDepth(100 + (2.4 + 3.25 + 0.5) * 10));
        sc.fire = A(sc.add.image(cp[0], cp[1] - 1, 'gwi-fire', 'f0').setOrigin(0.5, 1).setDepth(sc.cauldron.depth - 0.5));
        sc.liquid = A(sc.add.image(cp[0], cp[1] - 26, 'gwi-liquid', 'f0').setOrigin(0.5, 0.5).setDepth(sc.cauldron.depth + 0.1));
        sc.potTop = [cp[0], cp[1] - 28]; sc.steamT = 0;
        sc.counter = A(sc.add.image(fu.counter.x, fu.counter.y, 'gwi-counter').setOrigin(0, 0).setDepth(100 + (7.7 + 5.25) * 10));
        A(sc.add.image(0, 0, 'gwi-front').setOrigin(0, 0).setDepth(300));
        sc.extraFlames = [[fu.counterFlame[0], fu.counterFlame[1], sc.counter.depth + 0.2]];
        sc.boxes = [{ x0: 4.3, y0: 4.45, x1: 7.7, y1: 5.25, img: sc.counter }, { x0: 1.9, y0: 2.75, x1: 2.9, y1: 3.75, img: sc.cauldron }];
      },
      tick: function (sc, dt, t, time) {
        sc.liquid.setFrame('f' + (Math.floor(time / 180) % 4)); sc.fire.setFrame('f' + (Math.floor(time / 120) % 3));
        sc.steamT -= dt; if (sc.steamT <= 0) { sc.steamT = 380; sc.puff(sc.potTop[0] + (Math.random() - 0.5) * 16, sc.potTop[1], 'gwi-steam'); }
      },
      stir: function (sc) {
        sfx('bubble');
        sc.burst(sc.potTop[0], sc.potTop[1], 'gwi-bubble', 12, [0xffffff, 0xd8b0ff, 0xffc0d8]);
        sc.liqTint = (sc.liqTint || 0) + 1; sc.liquid.setTint([0xffffff, 0xd8a0ff, 0xffa0c8, 0xa0d8ff][sc.liqTint % 4]);
        sc.say(['Blorp!', 'Bloop. (It approves.)', 'Fizzz... pop!'][sc.liqTint % 3], sc.potTop[0], sc.potTop[1] - 10, 'parch');
      },
      occludes: function (sc, ax, ay, vp) { var c = sc.art.fu.counter; return inPoly(c.poly, ax - c.x, ay - c.y) && ay > vp[1] - 18; },
      windowLine: function (t) { return t >= 0.22 && t < 0.79 ? (t < 0.6 ? 'Sunlight on the castle stones. Lovely.' : 'The plaza is getting cosy.') : 'Stars over Griffinwood. Somewhere a cat is plotting.'; },
      people: [{
        name: 'Mistress Velda', role: 'Potioner', look: VELDA, leaveAct: 'Closing up for the night', awayAct: 'Gone home for the night',
        present: function (t) { return t >= 0.22 && t < 0.79; }, start: function () { return 'counter'; },
        spots: {
          door: { x: 0.75, y: 4.3, face: 'left' }, front: { x: 3.1, y: 4.35 }, hub: { x: 3.7, y: 2.2 },
          counter: { x: 5.9, y: 3.8, face: 'down', act: 'Minding the counter', wait: [8000, 13000] },
          brew: { x: 1.62, y: 2.42, face: 'down', act: 'Stirring the cauldron', anim: 'brew', wait: [7000, 11000] },
          shelfL: { x: 0.9, y: 1.2, face: 'up', act: 'Fetching ingredients', anim: 'reach', wait: [3200, 3200] },
          shelfR: { x: 6.5, y: 0.95, face: 'up', act: 'Restocking the shelves', anim: 'reach', wait: [3200, 3200] },
          window: { x: 4.3, y: 0.95, face: 'up', act: 'Looking out of the window', wait: [4500, 4500] }
        },
        edges: { door: ['front'], front: ['door', 'hub'], hub: ['front', 'counter', 'brew', 'shelfL', 'shelfR', 'window'], counter: ['hub', 'shelfR'], brew: ['hub', 'shelfL'], shelfL: ['hub', 'brew'], shelfR: ['hub', 'counter'], window: ['hub'] },
        next: function (at) { var o = ['counter', 'brew', 'brew', 'shelfL', 'shelfR', 'window', 'counter'].filter(function (s) { return s !== at; }); return o[(Math.random() * o.length) | 0]; },
        lines: { counter: LN.counter, brew: LN.brew, reach: LN.reach, window: LN.window, click: LN.click, leave: LN.leave, arrive: LN.arrive }
      }],
      cat: { spots: { basket: { x: 1.95, y: 6.35 }, rug: { x: 3.0, y: 5.3 }, warm: { x: 2.0, y: 4.25 }, sill: { x: 4.6, y: 1.05 } }, hub: 'rug', bed: 'basket', start: 'rug', awake: function (t) { return t >= 0.22 && t < 0.79; }, lines: CAT_LINES }
    };
  }
  addRoom(shopRoom());

  // ------------------------------------------------------------------ v29: sleepers (moved here from interior-quay.js so any room can use them)
  // A room that wants people shown lying in bed sets art.sleepBed = { B: {x0,y0,x1,y1}, quilt: [colour] or [c1,c2,...] for patchwork, key, ok: function (t) }
  // and calls GW.Interior._lib.sleepTick(sc, dt, t) from its tick, after the people are placed. Whoever stands at their 'bed' spot (and ok(t), if given)
  // is drawn as a head on the pillow under the quilt, with zzz.
  function sleepEll(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function sleepHex(c) { return typeof c === 'number' ? '#' + ('000000' + c.toString(16)).slice(-6) : c; }
  function sleeperKey(sc, look, info) {
    var key = 'gwi-sleep-' + (look.key || 'x') + '-' + info.key;
    if (sc.textures.exists(key)) return key;
    var B = info.B, mid = (B.x0 + B.x1) / 2, o = P(mid, B.y0 + 0.35, 17), ox = 34, oy = 10, c = mk(56, 40), g = c.g, t, OUTC = '#2a1a2a';
    var Q = (info.quilt || ['#8a6aa8']).map(sleepHex);
    var len = (B.y1 - B.y0) - 0.3, t0 = 0.78, xy = function (tt) { var p2 = P(mid, B.y0 + tt, 17); return [ox + p2[0] - o[0], oy + p2[1] - o[1]]; };
    for (t = t0; t <= len; t += 0.07) { var a = xy(t), k = (t - t0) / (len - t0), rx = 7 - k * 2, ry = 3.4 - k * 1.2; sleepEll(g, a[0], a[1] - 1 + k, rx + 1, ry + 1, OUTC); }
    for (t = t0; t <= len; t += 0.07) {
      var a2 = xy(t), k2 = (t - t0) / (len - t0), rx2 = 7 - k2 * 2, ry2 = 3.4 - k2 * 1.2, q = Q[Q.length > 1 ? Math.floor((t - t0) / 0.3) % Q.length : 0];
      sleepEll(g, a2[0], a2[1] - 1 + k2, rx2, ry2, mix(q, '#000000', 0.3)); sleepEll(g, a2[0], a2[1] - 2 + k2, rx2 - 1, ry2 - 1, q); sleepEll(g, a2[0] - 2, a2[1] - 3 + k2, rx2 * 0.4, ry2 * 0.35, mix(q, '#ffffff', 0.25));
    }
    var f0 = xy(t0 - 0.06); R(g, f0[0] - 7, f0[1] - 3, 14, 2, '#fbf6e8'); R(g, f0[0] - 7, f0[1] - 1, 14, 1, mix(Q[0], '#000000', 0.15));   // the turned-down sheet
    var hx = ox, hy = oy - 3;                                                                                                       // the head, drawn last
    sleepEll(g, hx, hy, 5, 4, OUTC); sleepEll(g, hx, hy, 4, 3, sleepHex(look.skin)); sleepEll(g, hx + 1, hy - 2, 4, 2, sleepHex(look.hair)); R(g, hx + 3, hy - 2, 2, 3, sleepHex(look.hair));
    R(g, hx - 3, hy, 2, 1, '#3a2a30'); R(g, hx, hy, 2, 1, '#3a2a30'); R(g, hx - 1, hy + 2, 1, 1, '#d07a7a');
    sc.textures.addCanvas(key, c.c);
    return key;
  }
  function sleepTick(sc, dt, t) {
    var art = sc.art, info = art && art.sleepBed;
    if (!info || !sc.people) return;
    sc.sleepers = sc.sleepers || {};
    var okT = typeof info.ok !== 'function' || info.ok(t == null ? timeNow() : t);
    sc.people.forEach(function (v, j) {
      var asleep = okT && v.at === 'bed' && !v.path.length && v.alpha > 0.5 && !v.leaving, im = sc.sleepers[j];
      if (asleep && !im) { try { var key = sleeperKey(sc, v.pd.look, info), o = P((info.B.x0 + info.B.x1) / 2, info.B.y0 + 0.35, 17); im = sc.sleepers[j] = sc.A(sc.add.image(o[0] - 34, o[1] - 10, key).setOrigin(0, 0).setDepth(info.depth || 3)); } catch (e) { im = null; } }
      if (im) im.setVisible(asleep);
      if (asleep) { v.sp.setAlpha(0).setVisible(false); if (v.sh) v.sh.setAlpha(0); }
      if (asleep) { v.zzT = (v.zzT || 0) - dt; if (v.zzT <= 0) { v.zzT = 2300; var q = P((info.B.x0 + info.B.x1) / 2, info.B.y0 + 0.35, 17); sc.puff(q[0] + 6, q[1] - 12, 'gwi-zzz', -9, 2400, 5260); } }
    });
  }

  GW.Interior = {
    install: install, open: open, close: close, go: go, redo: redo, addRoom: addRoom, sight: sight,
    isOpen: function () { return !!S.open; },
    time: function () { return timeNow(); },          // v33: the time of day, for room fixtures that change with it
    current: function () { return S.open ? S.room : null; },
    rooms: function () { return ORDER.slice(); },
    // v9: who is in a room right now (names + activity strings) for villager cards. Live data when the room is open, else the schedule.
    people: function (room, t) {
      var key = room || S.room || 'royal', def = ROOMS[key], out = [], sc = (S.open && S.room === key) ? S.scene : null;
      if (!def) return out;
      if (t == null) t = timeNow();
      (def.people || []).forEach(function (pd, i) {
        var v = sc && sc.people && sc.people[i], here = pd.present(t), st = pd.start ? pd.spots[pd.start(t)] : null;
        out.push({ id: pd.look && pd.look.key, name: pd.name, role: pd.role, room: key, here: v ? !v.away : here, activity: v ? v.act : (here ? ((st && st.act) || 'Busy') : (pd.awayAct || 'Away')) });
      });
      if (def.extraPeople) safe(function () { def.extraPeople(t, sc).forEach(function (e) { e.room = key; out.push(e); }); });
      return out;
    },

    describe: function (room) { var sc = S.scene; if (sc && sc.people && sc.people[0] && (!room || room === S.room)) return sc.people[0].act; return null; },
    EGGS: [
      { id: 'red-potion', room: 'shop', label: 'A red potion on the top shelf. It restores exactly one heart.' },
      { id: 'everyflavour-beans', room: 'shop', label: 'A box of every-flavour beans on the counter. You got earwax. Of course you did.' }
    ],
    _lib: { detour: detour, liveSolids: liveSolids, solidsFrom: solidsFrom, sleeperKey: sleeperKey, sleepTick: sleepTick, sight: sight, setGeom: setGeom, G: function () { return { NX: NX, NY: NY, OX: OX, OY: OY, WH: WH, RW: RW, RH: RH, OUTLINE: OUTLINE }; }, P: P, mk: mk, rng: rng, R: R, hx: hx, mix: mix, poly: poly, line: line, halo: halo, inPoly: inPoly, roomKit: roomKit, finishKit: finishKit, prep: prep, paintPerson: paintPerson, sfx: sfx, nightOf: nightOf, crisp: crisp, timeNow: timeNow, S: S,
      C: { NX: NX, NY: NY, OX: OX, OY: OY, WH: WH, RW: RW, RH: RH, OUT: OUT, WOOD: WOOD, WOODH: WOODH, WOODD: WOODD, WOODX: WOODX, GOLD: GOLD, GOLDH: GOLDH, GOLDD: GOLDD, PUR: PUR, PURD: PURD, PURH: PURH, IRON: IRON, STONE: STONE, POTS: POTS, PLA: PLA, PLAS: PLAS } },
    _doors: { R: KC_R, rects: kcRects, blockedAt: kcBlockedAt, spot: kcSpot, choose: kcChoose, escape: kcEscape },
    _paint: function () { return { room: paintShopRoom(), furniture: paintFurniture(), velda: paintPerson(VELDA), P: P, RW: RW, RH: RH, OUTLINE: OUTLINE, rooms: ROOMS }; }
  };
})();
