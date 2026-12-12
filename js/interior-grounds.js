/* Griffinwood Village - js/interior-grounds.js (v21)
 * Beyond the Academy Courtyard: the Practice Grounds ('practice-grounds'), the Student Lake ('student-lake') and the Boathouse ('boathouse').
 * All noZone rooms registered with GW.Interior.addRoom().
 *  - courtyard 'grounds-door' (the wooden gate in the far right corner) -> 'practice-grounds'; its left-wall gate ('court-door') goes back to 'courtyard'.
 *  - Practice Grounds: open-air duelling lawn (chalk circle with runes), a spell range with straw targets and floating rune-targets, a rack of practice
 *    swords and wands, a spectators' bench, a drills board. Coach Barnaby Thump and five students by day; Ivy Crane practising in secret at night.
 *    The lake gate ('lake-door', back fence) -> 'student-lake'.
 *  - Student Lake: open water with two rowboats going round in circles, a dock with lanterns, reeds, a skipping-stones spot, lifeguard Nessa Reedwell
 *    in a tall chair, four students. Left-wall gate ('grounds-door') -> 'practice-grounds'; boathouse doors ('boathouse-door') -> 'boathouse'.
 *  - Boathouse: a half-built boat on trestles, a workbench, named oars on the wall, a slipway with a finished rowboat. Osric Plank and Juniper Tallow
 *    by day. Its door ('lake-door') goes back to 'student-lake'.
 *  - eggs: 'grounds-bowing-dummy', 'grounds-boomerang-spell', 'grounds-coach-whistle', 'lake-endless-skip', 'lake-rowboat-row', 'boathouse-oar-names'.
 *  - Bestiary sightings: GW.Interior._lib.sight('target-sprite'), ('lake-noodle'), ('dock-frog').
 * Audio (optional): 'staircase' ambience on the grounds, 'lighthouse' by the lake, 'boatwright' in the boathouse. Needs only interior.js.
 * All art and characters original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  var NOSH = false;   // v16: furniture pieces painted a second time for depth carry no shadow (the background already has it)
  function shadowOn(g, ix, iy, rx, ry) { if (NOSH) return; g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(ix, iy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function dk(c, t) { return mix(c, '#1c1020', t == null ? 0.45 : t); }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf, edge) {   // an iso box: top, left face (+iy side), right face (+ix side), a darker edge on the silhouette
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
    if (edge !== false) {
      var e = edge || dk(lf, 0.55), a = P(x0, y1, z0), b = P(x1, y1, z0), c = P(x1, y0, z0), d = P(x0, y1, z1), f = P(x1, y1, z1), h = P(x1, y0, z1), k = P(x0, y0, z1);
      line(g, a[0], a[1], b[0], b[1], e); line(g, b[0], b[1], c[0], c[1], e); line(g, a[0], a[1], d[0], d[1], e); line(g, b[0], b[1], f[0], f[1], dk(e, 0.2)); line(g, c[0], c[1], h[0], h[1], e);
      line(g, d[0], d[1], k[0], k[1], e); line(g, k[0], k[1], h[0], h[1], e);
      line(g, d[0], d[1], f[0], f[1], mix(top, '#ffffff', 0.35)); line(g, f[0], f[1], h[0], h[1], mix(top, '#ffffff', 0.18));
    }
  }
  function octo(x0, y0, x1, y1, z, cut) { var cx = (x1 - x0) * cut, cy = (y1 - y0) * cut; return [P(x0 + cx, y0, z), P(x1 - cx, y0, z), P(x1, y0 + cy, z), P(x1, y1 - cy, z), P(x1 - cx, y1, z), P(x0 + cx, y1, z), P(x0, y1 - cy, z), P(x0, y0 + cy, z)]; }
  function puff(g, x0, y0, x1, y1, z, h, col, cut) {            // a soft rounded cushion / pillow / quilt bump, lit from the top left
    cut = cut || 0.22; var cx = (x1 - x0) * cut, cy = (y1 - y0) * cut, lfc = mix(col, '#6a5a78', 0.2), rfc = mix(col, '#4a3a60', 0.42), mdc = mix(col, '#5a4a70', 0.3), ed = mix(col, '#2a1830', 0.55);
    function face(ax, ay, bx, by, c) { poly(g, [P(ax, ay, z), P(bx, by, z), P(bx, by, z + h), P(ax, ay, z + h)], c); }
    face(x0 + cx, y1, x1 - cx, y1, lfc); face(x0, y1 - cy, x0 + cx, y1, mix(lfc, '#ffffff', 0.12)); face(x1 - cx, y1, x1, y1 - cy, mdc); face(x1, y1 - cy, x1, y0 + cy, rfc);
    poly(g, octo(x0, y0, x1, y1, z + h, cut), mix(col, '#ffffff', 0.18));
    var o = octo(x0, y0, x1, y1, z + h, cut), i; for (i = 0; i < o.length; i++) { var q = o[(i + 1) % o.length]; if (i >= 2 && i <= 5) line(g, o[i][0], o[i][1], q[0], q[1], i >= 3 ? mix(col, '#ffffff', 0.05) : mix(col, '#ffffff', 0.32)); }
    var b0 = octo(x0, y0, x1, y1, z, cut); for (i = 3; i <= 6; i++) { var q2 = b0[(i + 1) % b0.length]; line(g, b0[i][0], b0[i][1], q2[0], q2[1], ed); }
  }
  function amb(fn, a) { try { if (GW.Audio && typeof GW.Audio[fn] === 'function') GW.Audio[fn](a); } catch (e) { /* audio is optional */ } }
  var curAmb = null;
  function ambOn(sc, key) {
    curAmb = key; amb('setRoomAmbience', key); sc.ambKey = key;
    var off = function () { if (sc.ambKey === key && curAmb === key) { curAmb = null; amb('setRoomAmbience', null); } sc.ambKey = null; };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function goRoom(sc, key, soft, ax, ay) { if (GW.Interior.go && GW.Interior.rooms().indexOf(key) >= 0) GW.Interior.go(key); else sc.say(soft, ax, ay, 'parch'); }
  function wp(side, u, v) { return side === 'R' ? P(u / 16, 0, v) : P(0, u / 16, v); }           // wall-space point -> screen
  function wallRect(side, u0, u1, v0, v1) {
    var p = [wp(side, u0, v0), wp(side, u1, v0), wp(side, u0, v1), wp(side, u1, v1)], xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys); return { x: x0, y: y0, w: Math.max.apply(null, xs) - x0, h: Math.max.apply(null, ys) - y0 };
  }
  function discF(F, cx, cy, r, col) { for (var j = -r; j <= r; j++) { var w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); F(cx - w, cy + j, w * 2 + 1, 1, col); } }
  function pix(F, ox, oy, pts, col, flip) { pts.forEach(function (p) { F(ox + (flip ? -p[0] : p[0]), oy + p[1], 1, 1, col); }); }
var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], W: ['101', '101', '101', '111', '101'], X: ['101', '101', '010', '101', '101'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink) {            // flat brass plaque with 3x5 pixel text (drawn unsheared so it stays readable)
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, GOLDD); R(q, 1, 1, w - 2, h - 2, '#2a1830');
    lines.forEach(function (l, li) {
      var x = 2, y = 2 + li * 6; for (i = 0; i < l.length; i++) {
        if (l[i] === ' ') { x += 2; continue; }
        (FONT[l[i]] || FONT.I).forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); });
        x += 4;
      }
    });
    return c.c;
  }

  // ------------------------------------------------------------------ shared bits
  FONT.P = ['110', '101', '110', '100', '100']; FONT.U = ['101', '101', '101', '101', '111']; FONT.Y = ['101', '101', '010', '010', '010']; FONT.K = ['101', '101', '110', '101', '101']; FONT.V = ['101', '101', '101', '101', '010'];
  var ADDM = function () { return (window.Phaser && Phaser.BlendModes && Phaser.BlendModes.ADD) || 1; };
  function night01(t) { return L.nightOf(t == null ? L.timeNow() : t).night; }
  function isNight(sc) { return night01(sc.curT) > 0.55; }
  function chalk(F, x, v, str, col, s, flip) {          // pixel text on a wall (wall space: x along the wall, v up from the floor); flip = left wall (drawn mirrored so it reads right)
    s = s || 1; var cx = 0, i, px = [], tw;
    for (i = 0; i < str.length; i++) {
      var ch = str[i]; if (ch === ' ') { cx += 2 * s; continue; }
      (FONT[ch] || FONT.I).forEach(function (row, r) { for (var c = 0; c < 3; c++) if (row[c] === '1') px.push([cx + c * s, (4 - r) * s]); });
      cx += 4 * s;
    }
    tw = cx - s;
    px.forEach(function (q) { F(flip ? x + tw - q[0] - s : x + q[0], v + q[1], s, s, col); });
  }
  function ring(F, cx, cv, r, col) { for (var a = 0; a < 6.283; a += 0.09) F(Math.round(cx + Math.cos(a) * r), Math.round(cv + Math.sin(a) * r), 1, 1, col); }
  function rect3(x0, y0, x1, y1, z0, z1, pad) {          // screen rect around an iso box (for click zones)
    pad = pad == null ? 3 : pad; var xa = P(x0, y1, z0)[0], xb = P(x1, y0, z0)[0], ya = P(x0, y0, z1)[1], yb = P(x1, y1, z0)[1];
    return { x: Math.min(xa, xb) - pad, y: ya - pad, w: Math.abs(xb - xa) + 2 * pad, h: yb - ya + 2 * pad };
  }
  function stool(g, ix, iy, top, side) {
    shadowOn(g, ix, iy, 8, 3); var c = P(ix, iy);
    R(g, c[0] - 5, c[1] - 9, 2, 9, OUT); R(g, c[0] + 4, c[1] - 9, 2, 9, OUT); R(g, c[0] - 4, c[1] - 8, 1, 8, side); R(g, c[0] + 4, c[1] - 8, 1, 8, dk(side, 0.3));
    disc(g, c[0] + 0.5, c[1] - 11, 8, 4, OUT); disc(g, c[0] + 0.5, c[1] - 11, 7, 3, top); disc(g, c[0], c[1] - 12, 5, 2, mix(top, '#ffffff', 0.25));
  }
  function table(g, x0, y0, x1, y1, h, top, lf, rf, leg) {        // a four-legged table or desk (top thickness 4)
    shadowOn(g, (x0 + x1) / 2, (y0 + y1) / 2 + 0.05, (x1 - x0) * 17, (y1 - y0) * 8 + 4);
    [[x0 + 0.08, y0 + 0.08], [x1 - 0.2, y0 + 0.08], [x0 + 0.08, y1 - 0.2], [x1 - 0.2, y1 - 0.2]].forEach(function (p) { box(g, p[0], p[1], p[0] + 0.12, p[1] + 0.12, 0, h - 1, leg, dk(leg, 0.2), dk(leg, 0.4), false); });
    box(g, x0, y0, x1, y1, h - 1, h + 3, top, lf, rf);
  }
  function wallRectS(side, u0, u1, v0, v1) { return wallRect(side, u0, u1, v0, v1); }
  function eggT(sc, s, id, text, dayText, onFound) {      // a night-only egg: counts only after dark; by day it is only a remark
    if (isNight(sc)) { sc.sparkBurst(s.x + s.w / 2, s.y + 4); sc.findEgg(id); sc.say(text, s.x + s.w / 2, s.y - 2, 'parch'); if (onFound) onFound(sc); }
    else sc.say(dayText, s.x + s.w / 2, s.y - 2, 'parch');
  }
  function hsh(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function lk(key, skin, hair, dress, shawl, o) {
    o = o || {};
    return L.prep({ key: key, skin: skin, hair: hair, dress: dress, shawl: shawl, apron: o.apron || null, shoe: 0x3a2a30, hat: o.hat || dress, kerchief: !!o.kerchief, short: o.short != null ? o.short : !o.kerchief, glasses: !!o.glasses, pin: 0xf2c44e, sprig: o.sprig || 0x9a7ac8, eye: 0x2b1c30 });
  }
  function inDay(t, from, to) { return t >= from && t < to && !wetNow(); }
  function wetNow() { try { var s = GW.Weather && GW.Weather.state && GW.Weather.state(); return !!(s && ((s.rain || 0) > 0.35 || /rain|storm|snow|sleet/i.test(String(s.kind || '')))); } catch (e) { return false; } }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function cloneSpots(src, acts) { var o = {}, k; for (k in src) { o[k] = { x: src[k].x, y: src[k].y, face: src[k].face, anim: src[k].anim, z: src[k].z, wait: src[k].wait, act: acts[k] }; } return o; }
  function cloneEdges(src) { var o = {}, k; for (k in src) o[k] = src[k].slice(); return o; }
  var WSTEP = 0.25, WRAD = 0.24;
  function wFree(W, x, y, m) {
    if (x < 0.3 || y < 0.3 || x > W.nx - 0.3 || y > W.ny - 0.3) return false;
    for (var i = 0; i < W.blocks.length; i++) { var b = W.blocks[i]; if (x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m) return false; }
    return true;
  }
  function wSeg(W, ax, ay, bx, by, skipA, skipB, obs) {     // is the straight line clear of furniture (and of standing people in obs)?
    var d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 0.07));
    for (var i = 0; i <= n; i++) {
      var f = i / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
      if ((skipA && d * f < skipA) || (skipB && d * (1 - f) < skipB)) continue;
      if (!wFree(W, x, y, WRAD)) return false;
      if (obs) for (var k = 0; k < obs.length; k++) if (Math.hypot(obs[k].x - x, obs[k].y - y) < 0.62) return false;
    }
    return true;
  }
  function makeWalk(SP, EDG, o) {
    var W = { blocks: o.blocks, seats: o.seats, nx: o.nx, ny: o.ny, seatRe: o.seatRe, spots: {}, edges: {}, named: {} }, k, i, j;
    for (k in SP) { W.spots[k] = SP[k]; W.named[k] = 1; W.edges[k] = []; }
    function link(a, b) { if (W.edges[a].indexOf(b) < 0) W.edges[a].push(b); if (W.edges[b].indexOf(a) < 0) W.edges[b].push(a); }
    var NX = Math.round(W.nx / WSTEP), NY = Math.round(W.ny / WSTEP), grid = [];
    for (i = 1; i < NX; i++) for (j = 1; j < NY; j++) { var gx = i * WSTEP, gy = j * WSTEP; if (!wFree(W, gx, gy, WRAD)) continue; var nm = 'g' + i + '_' + j; W.spots[nm] = { x: gx, y: gy }; W.edges[nm] = []; grid.push(nm); }
    grid.forEach(function (nm) {
      var p = W.spots[nm], ii = Math.round(p.x / WSTEP), jj = Math.round(p.y / WSTEP);
      [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(function (o) { var m = 'g' + (ii + o[0]) + '_' + (jj + o[1]), q = W.spots[m]; if (q && wSeg(W, p.x, p.y, q.x, q.y)) link(nm, m); });
    });
    function hook(name, x, y, skip) {      // connect a point to nearby grid nodes it can see
      var best = grid.map(function (g) { var q = W.spots[g]; return { g: g, d: Math.hypot(q.x - x, q.y - y) }; }).filter(function (o) { return o.d < 0.75; }).sort(function (a, b) { return a.d - b.d; });
      var n = 0; best.forEach(function (o) { if (n >= 6) return; var q = W.spots[o.g]; if (wSeg(W, x, y, q.x, q.y, skip, 0)) { link(name, o.g); n++; } });
      return n;
    }
    for (k in SP) {
      var s = SP[k], seat = W.seats[k];
      if (seat) { var an = k + '~'; W.spots[an] = { x: seat[0], y: seat[1] }; W.edges[an] = []; link(k, an); hook(an, seat[0], seat[1], 0); }
      else if (!hook(k, s.x, s.y, 0.2)) (EDG[k] || []).forEach(function (m) { link(k, m); });   // (never needed in these rooms; the old graph is the fallback)
    }
    return W;
  }
  function wPos(W, n) { return W.spots[n]; }
  function wPlan(W, from, to, obs) {        // A* over the grid, then string-pulled; obs are standing people to keep clear of
    if (from === to) return [];
    var goal = wPos(W, to), start = wPos(W, from); if (!goal || !start) return null;
    var open = [from], g = {}, f = {}, came = {}, closed = {}; g[from] = 0; f[from] = Math.hypot(goal.x - start.x, goal.y - start.y);
    function near(n) { if (!obs || n === to || n === from) return false; var q = wPos(W, n); if (Math.hypot(q.x - start.x, q.y - start.y) < 0.4) return false; for (var i = 0; i < obs.length; i++) if (Math.hypot(obs[i].x - q.x, obs[i].y - q.y) < 0.62) return true; return false; }
    var guard = 0;
    while (open.length && guard++ < 6000) {
      var bi = 0; for (var i = 1; i < open.length; i++) if (f[open[i]] < f[open[bi]]) bi = i;
      var cur = open.splice(bi, 1)[0]; if (cur === to) break; closed[cur] = 1;
      var cp = wPos(W, cur);
      (W.edges[cur] || []).forEach(function (m) {
        if (closed[m]) return; if (W.named[m] && m !== to && !W.seats[m] && m !== from) { /* named spots may be passed through */ }
        if (W.seats[m] && m !== to) return;                       // never walk through someone's seat
        if (near(m)) return;
        var q = wPos(W, m), ng = g[cur] + Math.hypot(q.x - cp.x, q.y - cp.y);
        if (g[m] == null || ng < g[m]) { g[m] = ng; f[m] = ng + Math.hypot(goal.x - q.x, goal.y - q.y); came[m] = cur; if (open.indexOf(m) < 0) open.push(m); }
      });
    }
    if (g[to] == null) return null;
    var path = [to]; while (path[0] !== from) path.unshift(came[path[0]]);
    // string-pull: skip waypoints while the straight line stays clear (never across a seat's own approach)
    var out = [], a = 0;
    while (a < path.length - 1) {
      var b = path.length - 1;
      for (; b > a + 1; b--) {
        var pa = wPos(W, path[a]), pb = wPos(W, path[b]);
        if (W.seats[path[b]] || W.seats[path[a]]) continue;
        if (wSeg(W, pa.x, pa.y, pb.x, pb.y, W.named[path[a]] ? 0.2 : 0, W.named[path[b]] ? 0.2 : 0, obs)) break;
      }
      out.push(path[b]); a = b;
    }
    return out;
  }
  function wRe(W, v, to, obs) {          // plan from where we really stand (not from the last node we passed), so a held walker never cuts across furniture
    var cur = W.spots[v.at];
    if (!cur || W.seats[v.at] || Math.hypot(v.x - cur.x, v.y - cur.y) < 0.15) return wPlan(W, v.at, to, obs);
    var bn = null, bd = 9; for (var gk in W.spots) { if (!/^g/.test(gk)) continue; var gq = W.spots[gk], gd = Math.hypot(gq.x - v.x, gq.y - v.y); if (gd < bd && gd < 1.0 && wSeg(W, v.x, v.y, gq.x, gq.y)) { bd = gd; bn = gk; } }
    if (!bn) return wPlan(W, v.at, to, obs);
    var p2 = wPlan(W, bn, to, obs); if (p2 == null) return null; return [bn].concat(p2);
  }
  function wVisible(u) { return !u.away && u.alpha > 0.3; }
  function wStill(u) { return !u.path.length || !!u._held; }
  function wBlocker(sc, v, path) {
    var n = wPos(v.pd, path[0]); if (!n) return null;
    var dx = n.x - v.x, dy = n.y - v.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, la = Math.min(0.45, d + 0.2), ax = v.x + ux * la, ay = v.y + uy * la, hit = null;
    sc.people.forEach(function (u, k) {
      if (u === v || !wVisible(u) || hit) return;
      var rx = u.x - v.x, ry = u.y - v.y, dist = Math.hypot(rx, ry);
      if (dist > 1.1 || rx * ux + ry * uy <= 0.02) return;                 // only someone ahead of us matters
      if (Math.hypot(u.x - ax, u.y - ay) < 0.62 || dist < 0.6) hit = { u: u, k: k };
    });
    return hit;
  }
  function wObs(sc, v) { var o = []; sc.people.forEach(function (u) { if (u !== v && wVisible(u) && wStill(u)) o.push({ x: u.x, y: u.y }); }); return o; }
  function wAnim(sc, v, a) { if (sc.setAnim) sc.setAnim(v, a); else v.anim = a; }
  function wGo(v, path) { v.path = path; v._mine = path; v._held = null; v._blk = null; v._holdT = 0; v.wait = 0; }
  function wSide(W, sc, v, b) {           // a short step out of the way: the free grid node near us that is furthest from whoever blocks us
    var best = null, bd = 0;
    for (var k in W.spots) { if (!/^g/.test(k)) continue; var q = W.spots[k], d0 = Math.hypot(q.x - v.x, q.y - v.y); if (d0 > 0.62 || d0 < 0.2) continue;
      if (!wSeg(W, v.x, v.y, q.x, q.y, 0, 0, null)) continue;
      var clear = sc.people.every(function (u) { return u === v || !wVisible(u) || Math.hypot(u.x - q.x, u.y - q.y) > 0.62; }); if (!clear) continue;
      var d = Math.hypot(q.x - b.x, q.y - b.y); if (d > bd) { bd = d; best = k; } }
    return best;
  }
  function walkTick(sc, W, dt, t) {
    if (!sc.people) return;
    sc.people.forEach(function (v, idx) {
      if (v.away) { v._held = null; v._target = null; return; }
      // v21.1: a door queue. Someone arriving waits, unseen, behind the door while anyone else is standing in the doorway (no popping in on top of them)
      if (v.arriving && v.at === 'door' && v.alpha < 0.5) {
        var dS = v.pd.spots.door, busy = sc.people.some(function (u, ui) { if (u === v || u.away || !(u.alpha > 0.05 || (u.arriving && u.at === 'door' && ui < idx))) return false; var dd = Math.hypot(u.x - dS.x, u.y - dS.y); return dd < 0.9 || ((u.leaving || (u.arriving && u.alpha < 0.95)) && dd < 1.8); });
        if (busy) { v.alpha = 0; v.x = dS.x; v.y = dS.y; v.z = dS.z || 0; return; }
      }
      // 0) safety net: nobody ever stands inside furniture (seats excepted) - ease them out to the nearest edge
      if (wVisible(v) && !W.seatRe.test(v.at || '') && !W.seatRe.test((v.path && v.path[0]) || '')) {
        for (var bi0 = 0; bi0 < W.blocks.length; bi0++) { var bb = W.blocks[bi0];
          if (v.x > bb.x0 - 0.02 && v.x < bb.x1 + 0.02 && v.y > bb.y0 - 0.02 && v.y < bb.y1 + 0.02) {
            var dl = v.x - bb.x0, dr = bb.x1 - v.x, du = v.y - bb.y0, dd = bb.y1 - v.y, m0 = Math.min(dl, dr, du, dd);
            var st = Math.min(0.06, m0 + 0.04);
            if (m0 === dl) v.x -= st; else if (m0 === dr) v.x += st; else if (m0 === du) v.y -= st; else v.y += st;
          } }
      }
      // 0b) personal space: if two people drift closer than ~0.5 cells, ease the walker away from the other (only onto free floor)
      if (wVisible(v) && v.alpha > 0.95) sc.people.forEach(function (u) {
        if (u === v || !wVisible(u) || u.alpha < 0.95) return;
        var ddx = v.x - u.x, ddy = v.y - u.y, dd0 = Math.hypot(ddx, ddy);
        if (dd0 >= 0.5 || (wStill(v) && !wStill(u))) return;
        if (dd0 < 0.001) { ddx = 1; ddy = 0; dd0 = 1; }
        var push = Math.min(0.05, 0.52 - dd0) * (wStill(u) || !wStill(v) ? 1 : 0.5); if (!wStill(v)) push = Math.min(push, 0.018);   // v21.1: a walker is nudged less than a step, so nobody moonwalks
        var nx = v.x + ddx / dd0 * push, ny = v.y + ddy / dd0 * push;
        if (wFree(W, nx, ny, 0.05) || !wFree(W, v.x, v.y, 0.05)) { v.x = nx; v.y = ny; }
      });
      // 1) a fresh walk from the framework: reserve the destination and re-plan it around furniture and standing people
      if (v.path.length && v.path !== v._mine) {
        v._held = null; v._holdT = 0; v._blk = null;
        var to = v.path[v.path.length - 1], tries = 0;
        var taken = function (n) {
          if (n === 'door' || !W.named[n]) return false; var q = W.spots[n];
          if (GW.Interior._doors && GW.Interior._doors.spot(sc.art, v.pd, n) && !v.leaving) return true;      // v17: never stop where you would hide the door
          return sc.people.some(function (u) { return u !== v && !u.away && ((u._target || u.at) === n || (wVisible(u) && Math.hypot(u.x - q.x, u.y - q.y) < 0.6)); });
        };
        while (taken(to) && tries++ < 6 && !v.leaving) { var alt = v.pd.next(v.at, t); if (alt && alt !== v.at) to = alt; }
        if (taken(to) && !v.leaving) { v.path = []; v._mine = null; v._target = v.at; v.wait = 1200 + Math.random() * 1500; wAnim(sc, v, (v.pd.spots[v.at] || {}).anim || 'idle'); return; }
        var plan = wPlan(W, v.at, to, wObs(sc, v)) || wPlan(W, v.at, to, null);
        var cur = W.spots[v.at], f0 = plan && plan.length ? W.spots[plan[0]] : null;
        if (cur && f0 && !W.seats[v.at] && Math.hypot(v.x - cur.x, v.y - cur.y) > 0.12 && !wSeg(W, v.x, v.y, f0.x, f0.y)) {   // we stopped between waypoints and the way on cuts furniture: rejoin the grid from where we really stand
          var bn = null, bd = 9; for (var gk in W.spots) { if (!/^g/.test(gk)) continue; var gq = W.spots[gk], gd = Math.hypot(gq.x - v.x, gq.y - v.y); if (gd < bd && gd < 1.0 && wSeg(W, v.x, v.y, gq.x, gq.y)) { bd = gd; bn = gk; } }
          if (bn) { var p2 = wPlan(W, bn, to, wObs(sc, v)) || wPlan(W, bn, to, null) || []; plan = [bn].concat(p2); }
        }
        if (plan && plan.length) v.path = plan;
        v._mine = v.path; v._target = to;
      }
      // 2) give way: someone is in front of us
      var path = v._held || v.path;
      if (!path.length || v.alpha < 0.95 || v.fading) return;
      if (v._ghostT > 0) { v._ghostT -= dt; return; }
      var b = wBlocker(sc, v, path);
      if (!v._held) {
        if (!b) return;
        if (!wStill(b.u) && b.k > idx) return;                         // they are walking and give way to us
        v._held = v.path; v.path = []; v._mine = null; v._holdT = 0; v._blk = b.u; v.wait = 1e9; wAnim(sc, v, 'idle'); return;
      }
      v._holdT += dt; v._blk = b ? b.u : null;
      if (!b) { wGo(v, v._held); return; }
      var tgt = v._target || path[path.length - 1], still = wStill(b.u) || v._holdT > 2500, mutual = b.u._held && b.u._blk === v;
      if (mutual && idx < b.k && v._holdT < 2500) return;               // the other one steps aside
      if (still && v._holdT > 350) {
        var tq = W.spots[tgt], atTarget = tq && Math.hypot(b.u.x - tq.x, b.u.y - tq.y) < 0.6;
        if (!atTarget) { var rp = wRe(W, v, tgt, wObs(sc, v)); if (rp && rp.length) { var keep = v.path; v.path = rp; var nb = wBlocker(sc, v, rp); v.path = keep; if (!nb) { wGo(v, rp); return; } } }
        if (mutual || v._holdT > 1400) {
          var side = wSide(W, sc, v, b.u);
          if (side) { var back = wPlan(W, side, tgt, null) || []; wGo(v, [side].concat(back)); v._ghostT = 0; return; }
        }
      }
      if (v._holdT > 6000) {
        if (v.leaving) { wGo(v, v._held); v._ghostT = 1200; }                              // the door: let them out
        else { v.path = []; v._held = null; v._mine = null; v._blk = null; v._target = v.at; v.wait = 600; wAnim(sc, v, 'idle'); }   // give up this errand, pick another
      }
    });
  }
  function dropTex() { var S = mk(2, 8), g = S.g; R(g, 0, 0, 1, 6, 'rgba(190,210,240,0.85)'); R(g, 1, 3, 1, 4, 'rgba(190,210,240,0.5)'); return S.c; }
  // ================================================================== v20 shared bits
  FONT.Z = ['111', '001', '010', '100', '111'];
  function archF(F, u0, w, v0, h, col) { var r = w / 2; for (var k = 0; k < w; k++) { var dx = k + 0.5 - r, top = v0 + h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); F(u0 + k, v0, 1, Math.round(top - v0), col); } }
  function cropCanvas(c) {                 // pieces are painted on a full-room layer; keep only the painted bounds (a maze has dozens of them)
    var w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { c: mk(1, 1).c, x: 0, y: 0 };
    var o = mk(x1 - x0 + 1, y1 - y0 + 1); o.g.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, x1 - x0 + 1, y1 - y0 + 1); return { c: o.c, x: x0, y: y0 };
  }
  function pieceInto(art, g, name, bx, dep, fn) { NOSH = false; fn(g); NOSH = true; var pl = layer(); fn(pl.g); NOSH = false; art.pieces[name] = cropCanvas(pl.c); art.boxes[name] = { b: bx, dep: dep }; }
  function addPieces(sc, art, T0) {
    var A = sc.A, cr = L.crisp;
    sc.boxes = Object.keys(art.pieces || {}).map(function (k) {
      var pc = art.pieces[k], bx = art.boxes[k]; cr(sc, T0 + 'pc-' + k, pc.c);
      var im = A(sc.add.image(pc.x, pc.y, T0 + 'pc-' + k).setOrigin(0, 0).setDepth(100 + (bx.dep[0] + bx.dep[1]) * 10));
      return { x0: bx.b[0], y0: bx.b[1], x1: bx.b[2], y1: bx.b[3], img: im };
    });
    smartDepth(sc, art);   // v21.1
  }
  // v21.1: a person's depth is set only by the furniture their sprite actually overlaps on screen. The framework's rule takes every piece
  // in turn, so a long hedge (or a bench, or a post) far away could lift a walker over a hedge right in front of them, or sink them behind
  // one they had already passed. Where two overlapping pieces disagree, the side that hides fewer of the person's pixels wins.
  function smartDepth(sc, art) {
    var proto = Object.getPrototypeOf(sc), base = proto && proto.depthAt, P0 = L.P;
    var M = (sc.boxes || []).map(function (bx) {
      var key = Object.keys(art.pieces || {}).filter(function (k) { return art.boxes[k] && art.boxes[k].b[0] === bx.x0 && art.boxes[k].b[1] === bx.y0 && art.boxes[k].b[2] === bx.x1 && art.boxes[k].b[3] === bx.y1; })[0];
      var pc = key != null ? art.pieces[key] : null, cv = pc && (pc.c || pc), m = null;
      if (cv && cv.getContext) { m = pc._mask; if (!m) { try { m = pc._mask = { w: cv.width, h: cv.height, d: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }; } catch (e) { m = null; } } }
      return { b: bx, m: m };
    });
    function cover(o, px, py) {
      var m = o.m, ox = o.b.img.x, oy = o.b.img.y, n = 0, xx, yy;
      if (!m) return 1;
      if (px + 6 < ox || px - 6 > ox + m.w || py < oy || py - 33 > oy + m.h) return 0;
      for (yy = py - 32; yy < py - 1; yy += 2) for (xx = px - 5; xx <= px + 5; xx += 2) { var u = xx - ox, w = yy - oy; if (u < 0 || w < 0 || u >= m.w || w >= m.h) continue; if (m.d[(w * m.w + u) * 4 + 3] > 120) n++; }
      return n;
    }
    var fn = function (x, y) {
      if (sc.art !== art) return base ? base.call(sc, x, y) : 100 + (x + y) * 10;
      var p = P0(x, y, 0), px = Math.round(p[0]), py = Math.round(p[1]), d = 100 + (x + y) * 10, lo = -1e9, hi = 1e9, hits = [];
      for (var i = 0; i < M.length; i++) {
        var b = M[i].b, bd = b.img.depth, front = x > b.x1 || y > b.y1;
        var ov = cover(M[i], px, py); if (!ov) continue;
        hits.push([bd, front, ov]);
        if (front) lo = Math.max(lo, bd + 0.6); else hi = Math.min(hi, bd - 0.6);
      }
      if (lo <= hi) return Math.max(lo, Math.min(hi, d));
      var cost = function (c) { var s = 0; hits.forEach(function (h) { if ((h[1] && c < h[0]) || (!h[1] && c > h[0])) s += h[2]; }); return s; };
      return cost(hi) <= cost(lo) ? hi : lo;
    };
    sc.depthAt = fn;
    try { sc.events.once('shutdown', function () { if (sc.depthAt === fn) delete sc.depthAt; }); } catch (e) { /* the harness has no events */ }
  }
  function depthOf(sc, x, y) { return sc.depthAt ? sc.depthAt(x, y) : (typeof window.depthAt === 'function' ? window.depthAt(sc, x, y) : 100 + (x + y) * 10); }
  function tex(w, h, fn) { var S = mk(w, h); fn(S.g); return S.c; }
  function noteSheet() { return tex(14, 7, function (g) { for (var f = 0; f < 2; f++) { var ox = f * 7; R(g, ox + 3, 0, 1, 5, '#3a2a4a'); R(g, ox + 1, 4, 3, 2, '#3a2a4a'); R(g, ox + 2, 4, 1, 1, f ? '#f2c44e' : '#c8a0f0'); R(g, ox + 4, 0, 2, 1, '#3a2a4a'); } }); }
  function personLook(key, skin, hair, dress, shawl, o) { return lk(key, skin, hair, dress, shawl, o); }


  // ================================================================== v21 shared bits
  FONT.Z = FONT.Z || ['111', '001', '010', '100', '111'];
  function mkPerson(spec, SP, EDG, mineList) {
    var spots = cloneSpots(SP, spec.acts), edges = cloneEdges(EDG);
    var pool0 = Object.keys(spots).filter(function (k2) { return ['door', 'entry'].indexOf(k2) < 0 && spec.acts[k2] && (mineList.indexOf(k2) < 0 || k2 === spec.mine); });
    return {
      name: spec.name, role: spec.role, look: spec.look, leaveAct: spec.leaveAct || 'Heading off', awayAct: spec.awayAct || 'Not here just now',
      present: function (t) { if (spec.present) return spec.present(t); if (spec.indoor) return t >= spec.from && t < spec.to; return spec.mode === 'night' ? (L.nightOf(t).night > 0.8 && !wetNow()) : inDay(t, spec.from, spec.to); },   // v28.2: indoor (the boathouse) ignores the rain
      start: function () { return spec.home; }, spots: spots, edges: edges,
      next: function (at) { if (spec.mine && at !== spec.mine && Math.random() < 0.5) return spec.mine; var pool = pool0.filter(function (s) { return s !== at; }); return pick(pool); },
      lines: spec.lines
    };
  }
  function grassC(ix, iy, a, b) { var h = hsh(Math.floor(ix * 12) + 3, Math.floor(iy * 12) + 7), c = h < 0.5 ? a : b; if (h > 0.93) c = mix(c, '#9ad07a', 0.35); if (h < 0.05) c = mix(c, '#3f6f34', 0.4); if (hsh(Math.floor(ix * 15) + 11, Math.floor(iy * 15)) < 0.012) c = ['#f2f2f2', '#f2c44e', '#f08a9a'][Math.floor(h * 3)]; return c; }
  function segDist(px, py, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
  function polyDist(px, py, pts) { var d = 9; for (var i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1])); return d; }
  function lampTex() { return tex(7, 14, function (g) { R(g, 3, 0, 1, 6, OUT); R(g, 0, 5, 7, 7, OUT); R(g, 1, 6, 5, 5, '#ffe9a0'); R(g, 2, 7, 2, 3, '#fff6d0'); R(g, 1, 12, 5, 2, OUT); }); }
  function flySetup(sc, A, n) { var G = L.G(); sc.flies = []; for (var k = 0; k < n; k++) { var fl = A(sc.add.image(0, 0, 'gwi-sparkle', 'f0').setDepth(5200).setAlpha(0)); try { fl.setBlendMode(ADDM()); } catch (er) { /* soft */ } sc.flies.push({ im: fl, a: Math.random() * 6.28, r: 14 + Math.random() * 22, cx: 80 + Math.random() * (G.RW - 160), cy: 120 + Math.random() * 160, sp: 0.0004 + Math.random() * 0.0006 }); } }
  function flyTick(sc, dt, nk, wet) { for (var k = 0; k < sc.flies.length; k++) { var o = sc.flies[k]; o.a += o.sp * dt; var ph = 0.5 + 0.5 * Math.sin(o.a * 7 + k); o.im.setPosition(o.cx + Math.cos(o.a) * o.r, o.cy + Math.sin(o.a * 1.3) * o.r * 0.5); o.im.setAlpha(nk > 0.5 && !wet ? 0.15 + 0.55 * ph : 0); } }
  function rainSetup(sc, A, T0, st) { var G = L.G(); sc.rG = G; cr0(sc, T0 + 'drop', dropTex()); st.drops = []; for (var k = 0; k < 40; k++) { var dr = A(sc.add.image(0, 0, T0 + 'drop').setOrigin(0.5, 0).setDepth(5300).setAlpha(0)); st.drops.push({ im: dr, x: Math.random() * G.RW, y: Math.random() * G.RH, v: 0.28 + Math.random() * 0.14 }); } }
  function rainTick(sc, st, dt, wet) { for (var k = 0; k < st.drops.length; k++) { var dd = st.drops[k]; if (!wet) { dd.im.setAlpha(0); continue; } dd.y += dd.v * dt; dd.x -= dd.v * dt * 0.12; if (dd.y > sc.rG.RH) { dd.y = -8; dd.x = Math.random() * sc.rG.RW; } dd.im.setPosition(dd.x, dd.y); dd.im.setAlpha(0.6); } }
  function cr0(sc, k, c) { L.crisp(sc, k, c); }
  function wallDoorStatic(art, du, dw, id, target, soft) {     // the roomKit wooden door on the left wall at u du..du+dw
    var dA = P(0.05, (du + dw) / 16, 0), dB = P(0.05, du / 16, 0), dT = P(0.05, du / 16, 55);
    art.statics.unshift({ id: id, x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, target, soft, (dA[0] + dB[0]) / 2, dT[1]); } });
  }
  function plaqueAt(g, lines, side, u, v) { var pl = plaqueCanvas(lines, GOLDH), pc = side === 'R' ? P(u / 16, 0.05, v) : P(0.05, u / 16, v); g.drawImage(pl, Math.round(pc[0] - pl.width / 2), Math.round(pc[1] - pl.height / 2)); }
  function skyCol(kind, f) { return kind === 'night' ? mix('#2a2a62', '#0e0e30', f) : kind === 'dusk' ? mix('#f6b07a', '#5a4a9a', f) : mix('#bfe2fa', '#6aa8e6', f); }
  function skyExtras(g, kind, left, len, WH, topFn) {           // clouds by day/dusk, stars and a moon by night, a low sun at dusk
    var k;
    if (kind === 'night') { for (k = 0; k < 40; k++) { var su = Math.floor(hsh(k, left ? 3 : 8) * (len - 2)), sv = topFn(su) + 14 + Math.floor(hsh(k + 50, left ? 5 : 9) * 40); if (sv < WH - 2) R(g, su, WH - 1 - sv, 1, 1, k % 4 ? '#fff6d8' : '#ffd070'); } if (!left) discF(function (x, y, w2, h2, c) { R(g, x, y, w2, h2, c); }, 124, WH - 108, 4, '#fff2c0'); }
    else for (k = 0; k < 3; k++) { var cu = (left ? 14 : 20) + k * (left ? 50 : 62), cv = 100 + (k * 7) % 14, cw = 14 + (k * 5) % 8; R(g, cu, WH - cv, cw, 3, kind === 'dusk' ? 'rgba(255,200,170,0.85)' : 'rgba(255,255,255,0.9)'); R(g, cu + 3, WH - cv - 2, cw - 6, 2, kind === 'dusk' ? 'rgba(255,214,184,0.85)' : 'rgba(255,255,255,0.9)'); }
    if (kind === 'dusk' && !left) discF(function (x, y, w2, h2, c) { R(g, x, y, w2, h2, c); }, 176, WH - (topFn(176) + 10), 6, '#ffd070');
  }
  function farTower(g, WH, kind, u0, wd, v0, hh, wall, roof) {
    function c(x) { return kind === 'night' ? mix(x, '#10102a', 0.45) : kind === 'dusk' ? mix(x, '#7a4a6a', 0.3) : x; }
    for (var i = 0; i < wd; i++) for (var j = 0; j < hh; j++) R(g, u0 + i, WH - 1 - (v0 + j), 1, 1, c(wall));
    for (j = 0; j < 12; j++) { var rw = Math.round(wd / 2 + 2 - j * (wd / 2 + 2) / 12); R(g, u0 + wd / 2 - rw, WH - 1 - (v0 + hh + j), rw * 2 + 1, 1, c(roof)); }
    R(g, u0 + wd / 2, WH - 1 - (v0 + hh + 15), 1, 4, '#d8c8b0'); R(g, u0 + wd / 2 + 1, WH - 1 - (v0 + hh + 15), 4, 2, kind === 'night' ? '#8a4a4a' : '#c8433f');
    for (var wv = v0 + 5; wv < v0 + hh - 4; wv += 8) R(g, u0 + Math.floor(wd / 2) - 1, WH - 1 - wv - 2, 2, 3, kind === 'night' ? '#ffd070' : kind === 'dusk' ? '#f2c44e' : '#4a5a7a');
  }

  // ================================================================== THE PRACTICE GROUNDS
  var PG = { nx: 13, ny: 10, wh: 124 }, PDOOR = { u: 126, w: 24 }, LG = { u0: 160, u1: 186 };
  var CIRC = { x: 4.6, y: 5.5, r: 1.55 };
  var PB = {
    rack: { x0: 1.4, y0: 0.3, x1: 3.6, y1: 0.85 }, bench: { x0: 0.3, y0: 1.7, x1: 1.0, y1: 4.7 },
    t0: { x0: 5.45, y0: 0.45, x1: 6.15, y1: 0.95 }, t1: { x0: 7.25, y0: 0.45, x1: 7.95, y1: 0.95 }, t2: { x0: 9.05, y0: 0.45, x1: 9.75, y1: 0.95 },
    dummy: { x0: 9.9, y0: 5.4, x1: 10.5, y1: 6.0 }, post: { x0: 11.7, y0: 7.4, x1: 12.2, y1: 7.9 },
    board: { x0: 11.9, y0: 2.4, x1: 12.6, y1: 3.4 }, bales: { x0: 6.6, y0: 8.95, x1: 8.6, y1: 9.65 }
  };
  var PATH_PG = [[0, 8.62], [2.4, 8.3], [5.8, 7.9], [8.9, 7.3], [10.9, 5.4], [11.3, 2.8], [10.9, 0.9], [10.9, 0]];
  function pgTop(u) { return 40 + Math.round(2 * Math.sin(u * 0.27) + 1.5 * Math.sin(u * 0.71 + 1)); }
  function pgFloor(ix, iy) {
    var stripe = Math.floor(ix * 0.9 + 0.3) & 1, c = grassC(ix, iy, stripe ? '#6aae52' : '#62a64c', stripe ? '#5fa356' : '#68aa50');
    if (iy > 1.0 && iy < 3.25 && ix > 5.0 && ix < 10.2) c = mix(c, '#b8a070', 0.22 + 0.12 * hsh(Math.floor(ix * 9), Math.floor(iy * 9)));       // the worn range lane
    if (iy > 0.3 && iy < 1.25 && ix > 5.0 && ix < 10.2 && hsh(Math.floor(ix * 20), Math.floor(iy * 20)) < 0.35) c = '#e0c070';                   // straw under the targets
    if (Math.abs(iy - 3.2) < 0.04 && ix > 5.0 && ix < 10.2 && (Math.floor(ix * 6) & 1)) c = '#f4f0e0';                                          // the chalk firing line
    var pd = polyDist(ix, iy, PATH_PG); if (pd < 0.42) { var h = hsh(Math.floor(ix * 10), Math.floor(iy * 10)); c = pd > 0.34 ? mix(c, '#a88a5a', 0.6) : (h < 0.5 ? '#c8a878' : h < 0.9 ? '#bc9c6c' : '#d8bc8c'); }
    var d = Math.hypot(ix - CIRC.x, iy - CIRC.y);
    if (d < CIRC.r - 0.06) c = mix(c, '#8ab868', 0.18);
    if (Math.abs(d - CIRC.r) < 0.055) c = '#f4f0e0';
    if (Math.abs(d - CIRC.r * 0.62) < 0.035 && (Math.floor(Math.atan2(iy - CIRC.y, ix - CIRC.x) * 6) & 1)) c = '#eae6d0';
    for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, rx = CIRC.x + Math.cos(a) * CIRC.r * 0.81, ry = CIRC.y + Math.sin(a) * CIRC.r * 0.81; var dx = Math.abs(ix - rx), dy = Math.abs(iy - ry); if ((dx < 0.12 && dy < 0.025) || (dy < 0.12 && dx < 0.025 && k % 2) || (Math.abs(dx - dy) < 0.02 && dx < 0.1 && !(k % 2))) c = '#f8f4e4'; }
    if (Math.abs(ix - CIRC.x) < 0.05 && Math.abs(iy - CIRC.y) < 0.05) c = '#f8f4e4';
    return c;
  }
  function pgWall(F, D, len, lit) {
    var u, v, left = !lit;
    for (u = 0; u < len; u++) {
      var top = pgTop(u), gate = lit && u >= LG.u0 && u < LG.u1;
      for (v = 0; v < top; v++) {
        if (gate) {           // through the lake gate: the path, the far lawn, a strip of lake, trees
          var c0 = v < 6 ? ((u + v) % 4 ? '#c8a878' : '#bc9c6c') : v < 13 ? ((u * 3 + v) % 5 ? '#6aae52' : '#5fa356') : v < 20 ? (((u + v * 2) % 7) ? '#5aa8d0' : '#a8dcf0') : v < 23 ? '#e0cc98' : (((u * 5 + v) % 6) ? '#3f7a34' : '#2f5a2a');
          F(u, v, 1, 1, D(c0)); continue;
        }
        var h = hsh(u * 3 + (left ? 7 : 0), v * 5), clump = Math.sin(u * 0.45 + Math.floor(v / 5) * 1.7) > 0.3;
        var c = clump ? '#4a8a3c' : '#3f7a34'; if (h < 0.12) c = '#2f5a2a'; else if (h > 0.9) c = '#6aae52'; else if (h > 0.84) c = '#5f9f48';
        if (v > top - 3) c = v === top - 1 ? '#7fc06a' : '#5fa356';
        if (v < 4) c = mix(c, '#1c2a1c', 0.4 * (1 - v / 4));
        F(u, v, 1, 1, D(c));
      }
      // a white paling fence in front of the hedge
      if (!gate && (u % 7) < 3) { var pt = 24 + ((u % 7) === 1 ? 2 : 0); F(u, 2, 1, pt - 2, D((u % 7) === 0 ? '#d8d0c0' : (u % 7) === 1 ? '#f4f0e8' : '#b8b0a0')); }
    }
    for (u = 0; u < len; u++) { if (lit && u >= LG.u0 - 2 && u < LG.u1 + 2) continue; F(u, 8, 1, 2, D('#e8e2d4')); F(u, 18, 1, 2, D('#e8e2d4')); F(u, 7, 1, 1, D('#9a9284')); }
    if (lit) {     // the lake gate: two posts, a crossbar, a little roof
      [LG.u0 - 3, LG.u1 - 1].forEach(function (p) { F(p, 0, 4, 52, D('#7a4a2a')); F(p, 0, 1, 52, D('#9a663e')); F(p + 3, 0, 1, 52, D('#5a3420')); });
      F(LG.u0 - 5, 50, LG.u1 - LG.u0 + 10, 4, D('#6a4026')); F(LG.u0 - 5, 53, LG.u1 - LG.u0 + 10, 1, D('#9a663e'));
      for (u = 0; u < LG.u1 - LG.u0 + 14; u++) { var rh = Math.max(0, 8 - Math.abs(u - (LG.u1 - LG.u0 + 14) / 2) * 0.55); F(LG.u0 - 7 + u, 54, 1, Math.round(rh), D(u % 3 ? '#a8433f' : '#8a3430')); }
    } else {       // the hedge arch around the gate back to the courtyard
      archF(F, PDOOR.u - 5, PDOOR.w + 10, 0, 58, D('#1f3a1c')); archF(F, PDOOR.u - 3, PDOOR.w + 6, 0, 54, D('#2a4a26'));
    }
  }
  function drawRack(g) {
    var B = PB.rack; shadowOn(g, (B.x0 + B.x1) / 2, 0.75, 36, 6);
    [B.x0 + 0.05, B.x1 - 0.18].forEach(function (x) { box(g, x, B.y0 + 0.1, x + 0.13, B.y0 + 0.25, 0, 32, '#8a5a34', '#7a4a2a', '#5a3420', false); });
    box(g, B.x0, B.y0 + 0.1, B.x1, B.y0 + 0.25, 28, 31, '#b88250', '#9a663e', '#7a4a2a'); box(g, B.x0, B.y0 + 0.1, B.x1, B.y0 + 0.25, 12, 14, '#b88250', '#9a663e', '#7a4a2a');
    box(g, B.x0, B.y0, B.x1, B.y1, 0, 3, '#9a6a3e', '#7a4a2a', '#5a3420');
    for (var k = 0; k < 7; k++) {                // practice swords and staffs leaning on the rails
      var x = B.x0 + 0.25 + k * 0.29, a = P(x, B.y0 + 0.55, 2), b = P(x - 0.05, B.y0 + 0.2, k % 3 === 2 ? 40 : 34);
      line(g, a[0], a[1], b[0], b[1], OUT); line(g, a[0] + 1, a[1], b[0] + 1, b[1], k % 3 === 2 ? '#9a6a3e' : '#c8b8a0');
      if (k % 3 !== 2) R(g, b[0] - 2, Math.round((a[1] + b[1]) / 2) + 4, 5, 1, '#6a4026'); else disc(g, b[0], b[1], 2, 2, k === 5 ? '#c8a0f0' : '#8fd0ee');
    }
    var bk = P(B.x1 - 0.35, B.y0 + 0.5, 3); R(g, bk[0] - 4, bk[1] - 8, 9, 8, OUT); R(g, bk[0] - 3, bk[1] - 7, 7, 7, '#8a7a6a'); R(g, bk[0] - 3, bk[1] - 7, 7, 1, '#b0a090');   // a bucket of wands
    [-2, 0, 2].forEach(function (o, i) { R(g, bk[0] + o, bk[1] - 14 - i, 1, 7 + i, ['#6a4026', '#2a1830', '#c8a050'][i]); });
    [[B.x0 + 0.6, '#3f5a8a'], [B.x0 + 1.5, '#a8433f']].forEach(function (s) { var c = P(s[0], B.y0 + 0.25, 20); disc(g, c[0], c[1], 6, 6, OUT); disc(g, c[0], c[1], 5, 5, s[1]); disc(g, c[0], c[1], 2, 2, GOLD); });   // two round shields
  }
  function drawBenchPG(g) {
    var B = PB.bench; shadowOn(g, 0.65, (B.y0 + B.y1) / 2, 14, 30);
    [B.y0 + 0.1, (B.y0 + B.y1) / 2, B.y1 - 0.25].forEach(function (y) { box(g, B.x0 + 0.1, y, B.x1 - 0.1, y + 0.15, 0, 8, '#8a5a34', '#7a4a2a', '#5a3420', false); });
    box(g, B.x0, B.y0, B.x1, B.y1, 8, 11, '#b88250', '#9a663e', '#7a4a2a');
    var tw = P(0.6, B.y0 + 0.4, 11); R(g, tw[0] - 5, tw[1] - 3, 10, 3, '#e8e0d0'); R(g, tw[0] - 5, tw[1] - 2, 10, 1, '#a8433f');      // a folded towel
    var fl = P(0.6, B.y1 - 0.5, 11); R(g, fl[0] - 2, fl[1] - 9, 5, 9, OUT); R(g, fl[0] - 1, fl[1] - 8, 3, 8, '#5a7a9a'); R(g, fl[0] - 1, fl[1] - 10, 3, 1, '#c8c8c8');  // a water flask
  }
  function drawTarget(g, B, seed) {
    var cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; shadowOn(g, cx, cy + 0.1, 12, 5);
    var a = P(cx - 0.25, cy + 0.2, 0), b = P(cx + 0.25, cy + 0.2, 0), c = P(cx, cy - 0.2, 0), top = P(cx, cy, 30);
    [a, b, c].forEach(function (q) { line(g, q[0], q[1], top[0], top[1] + 6, '#6a4026'); line(g, q[0] + 1, q[1], top[0] + 1, top[1] + 6, '#8a5a34'); });
    disc(g, top[0], top[1], 11, 11, OUT); disc(g, top[0], top[1], 10, 10, '#e0c070'); disc(g, top[0], top[1], 8, 8, '#f4f0e0'); disc(g, top[0], top[1], 6, 6, '#a8433f'); disc(g, top[0], top[1], 4, 4, '#3f5a8a'); disc(g, top[0], top[1], 2, 2, GOLD);
    for (var k = 0; k < 10; k++) { var an = k * 0.63; R(g, Math.round(top[0] + Math.cos(an) * 10), Math.round(top[1] + Math.sin(an) * 10), 1, 1, '#c8a050'); }
    if (seed === 1) { R(g, top[0] + 3, top[1] - 4, 1, 1, OUT); line(g, top[0] + 3, top[1] - 4, top[0] + 9, top[1] - 9, '#8a5a34'); R(g, top[0] + 8, top[1] - 10, 3, 2, '#f2f2f2'); }       // one arrow, a bit off
    if (seed === 2) { R(g, top[0] - 8, top[1] + 5, 4, 3, '#4a3a2a'); R(g, top[0] - 7, top[1] + 6, 2, 1, '#2a1a10'); }                                                                       // a scorch mark
  }
  function drawDummyBase(g) {
    var B = PB.dummy, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; shadowOn(g, cx, cy + 0.08, 12, 5);
    var a = P(cx - 0.25, cy, 0), b = P(cx + 0.25, cy, 0), c = P(cx, cy - 0.25, 0), d = P(cx, cy + 0.25, 0);
    line(g, a[0], a[1], b[0], b[1], '#6a4026'); line(g, c[0], c[1], d[0], d[1], '#6a4026'); line(g, a[0], a[1] - 1, b[0], b[1] - 1, '#8a5a34'); line(g, c[0], c[1] - 1, d[0], d[1] - 1, '#8a5a34');
    var p = P(cx, cy, 0); R(g, p[0] - 1, p[1] - 14, 3, 14, OUT); R(g, p[0], p[1] - 14, 1, 14, '#9a663e');
  }
  function dummySheet() {   // the dummy's straw body: upright, then bowing (2 frames, 22x34 each)
    return tex(44, 34, function (g) {
      for (var f = 0; f < 2; f++) {
        var ox = f * 22, lean = f ? 6 : 0, hx = ox + 11 + lean, hy = f ? 12 : 7;
        R(g, ox + 8, 20, 7, 14, OUT); R(g, ox + 9, 20, 5, 13, '#d8b860');                                         // waist and hips
        for (var y = 0; y < 12; y++) { var lx = Math.round(ox + 6 + lean * (1 - y / 12)); R(g, lx, 9 + (f ? 4 : 0) + y * (f ? 0.6 : 1), 11, 1, y === 0 ? OUT : (y % 3 ? '#e0c070' : '#c8a050')); }
        R(g, ox + 5 + lean, 13 + (f ? 3 : 0), 2, 7, '#c8a050'); R(g, ox + 16 + lean, 13 + (f ? 3 : 0), 2, 7, '#c8a050');      // arms
        disc(g, hx, hy, 4, 4, OUT); disc(g, hx, hy, 3, 3, '#e8cc7a'); R(g, hx - 2, hy - 1, 1, 1, OUT); R(g, hx + 1, hy - 1, 1, 1, OUT); R(g, hx - 1, hy + 1, 3, 1, '#a8433f');
        R(g, hx - 4, hy - 5, 9, 2, '#3f5a8a'); R(g, hx - 2, hy - 7, 5, 2, '#3f5a8a');                              // a jaunty cap
        R(g, ox + 8 + lean, 16 + (f ? 2 : 0), 6, 2, '#a8433f');                                                      // a red sash
      }
    });
  }
  function drawPost(g) {
    var B = PB.post, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; shadowOn(g, cx, cy + 0.08, 9, 4);
    box(g, cx - 0.08, cy - 0.08, cx + 0.08, cy + 0.08, 0, 30, '#9a6a3e', '#7a4a2a', '#5a3420');
    var t = P(cx, cy, 30); for (var a = 0; a < 6.283; a += 0.12) R(g, Math.round(t[0] + Math.cos(a) * 6), Math.round(t[1] - 5 + Math.sin(a) * 6), 1, 1, a < 3 ? GOLD : GOLDD);
    var s = P(cx, cy + 0.08, 14); R(g, s[0] - 8, s[1] - 6, 16, 7, OUT); R(g, s[0] - 7, s[1] - 5, 14, 5, '#e8d8b0'); for (var k = 0; k < 4; k++) R(g, s[0] - 5 + k * 3, s[1] - 3, 2, 1, '#6a4a2a');
  }
  function drawBoard(g) {
    var B = PB.board, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; shadowOn(g, cx, cy, 12, 8);
    var l = P(cx, B.y1 - 0.1, 0), r = P(cx, B.y0 + 0.1, 0), t = P(cx, cy, 40);
    line(g, l[0], l[1], t[0] - 4, t[1], '#6a4026'); line(g, r[0], r[1], t[0] + 4, t[1], '#6a4026');
    var a = P(cx, B.y1 - 0.05, 36), b = P(cx, B.y0 + 0.05, 36), c = P(cx, B.y0 + 0.05, 16), d = P(cx, B.y1 - 0.05, 16);
    poly(g, [a, b, c, d], '#5a3420'); var i0 = P(cx, B.y1 - 0.12, 34), i1 = P(cx, B.y0 + 0.12, 34), i2 = P(cx, B.y0 + 0.12, 18), i3 = P(cx, B.y1 - 0.12, 18); poly(g, [i0, i1, i2, i3], '#2f3a34');
    for (var k = 0; k < 4; k++) { var p0 = P(cx, B.y1 - 0.2, 31 - k * 3.5), p1 = P(cx, B.y0 + 0.2 + (k % 2) * 0.2, 31 - k * 3.5); line(g, p0[0], p0[1], p1[0], p1[1], k === 0 ? '#f4f0e0' : '#c8d0c8'); }
    var w = P(cx, B.y1 - 0.12, 26); R(g, w[0] - 1, w[1], 1, 5, '#a8433f'); R(g, w[0] - 3, w[1] + 5, 4, 2, OUT); R(g, w[0] - 2, w[1] + 5, 3, 1, '#c8c8d0');   // the whistle on its cord
  }
  function drawBales(g) {
    var B = PB.bales; shadowOn(g, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, 34, 8);
    [[B.x0, 0], [B.x0 + 1.0, 0], [B.x0 + 0.5, 10]].forEach(function (s) {
      box(g, s[0], B.y0, s[0] + 1.0, B.y1, s[1], s[1] + 10, '#e8cc7a', '#d0b060', '#b89848');
      for (var k = 0; k < 5; k++) { var p = P(s[0] + 0.1 + k * 0.2, B.y1, s[1] + 2 + (k % 3) * 3); R(g, p[0], p[1], 3, 1, '#f4dc90'); }
      var q = P(s[0] + 0.5, B.y1, s[1]); R(g, q[0], q[1] - 10, 1, 10, '#a8433f');
    });
  }
  function pgPaint(cfg) {
    L.setGeom(PG); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({ seed: 2121, noWindow: true, door: { none: true, u0: PDOOR.u }, postsR: [], postsL: [], floorFn: pgFloor, wallPaint: pgWall, planks: ['#6aae52', '#5fa356', '#4a8a3a', '#4a8a3a', '#7fc06a'] });
    var g = K.g, gg = K.gg, art = K.art;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    art.pieces = {}; art.boxes = {};
    function bx(o) { return [o.x0, o.y0, o.x1, o.y1]; }
    var items = [
      { k: 'rack', b: bx(PB.rack), fn: drawRack }, { k: 'bench', b: [PB.bench.x0, PB.bench.y0, 0.65, PB.bench.y1], dep: [PB.bench.x1, PB.bench.y1], fn: drawBenchPG },
      { k: 't0', b: bx(PB.t0), fn: function (q) { drawTarget(q, PB.t0, 0); } }, { k: 't1', b: bx(PB.t1), fn: function (q) { drawTarget(q, PB.t1, 1); } }, { k: 't2', b: bx(PB.t2), fn: function (q) { drawTarget(q, PB.t2, 2); } },
      { k: 'dummy', b: bx(PB.dummy), fn: drawDummyBase }, { k: 'post', b: bx(PB.post), fn: drawPost }, { k: 'board', b: bx(PB.board), fn: drawBoard }, { k: 'bales', b: bx(PB.bales), fn: drawBales }
    ];
    items.sort(function (a, b) { return (a.b[2] + a.b[3]) - (b.b[2] + b.b[3]); });
    items.forEach(function (it) { pieceInto(art, g, it.k, it.b, it.dep || [it.b[2], it.b[3]], it.fn); });
    art.lamps = [];
    [[0.25, 5.8], [11.6, 0.25]].forEach(function (p) { var q = P(p[0], p[1], 0); halo(gg, q[0], q[1] - 34, 32, '#ffc060', 0.55); R(g, q[0], q[1] - 32, 1, 32, OUT); R(g, q[0] + 1, q[1] - 32, 1, 32, '#5a3420'); art.lamps.push([q[0], q[1] - 30]); });
    var pc = P(CIRC.x, CIRC.y, 0); halo(gg, pc[0], pc[1], 44, '#c8a0f0', 0.18);
    // ---- eggs
    var dm = rect3(PB.dummy.x0, PB.dummy.y0, PB.dummy.x1, PB.dummy.y1, 0, 46, 3);
    art.eggs['grounds-bowing-dummy'] = { sx: dm.x + dm.w - 3, sy: dm.y + 2 };
    add({ x: dm.x, y: dm.y, w: dm.w, h: dm.h, egg: 'grounds-bowing-dummy', fn: function (sc) { if (sc.pg) sc.pg.bow = 1600; }, text: 'A straw training dummy in a red sash and a jaunty cap. Before you can lift a finger, it bows. Deeply. Politely. A label pinned to it: "PLEASE BOW BACK. HE HAS STANDARDS." Coach Thump says it has never lost a duel on manners.' });
    var po = rect3(PB.post.x0 - 0.1, PB.post.y0 - 0.1, PB.post.x1 + 0.1, PB.post.y1 + 0.1, 0, 40, 3);
    art.eggs['grounds-boomerang-spell'] = { sx: po.x + po.w - 2, sy: po.y + 2 };
    add({ x: po.x, y: po.y, w: po.w, h: po.h, egg: 'grounds-boomerang-spell', fn: function (sc) { if (sc.pg) sc.pg.boom = 0.001; }, text: 'A post with a brass hoop and a sign: "SPELLS RETURN HERE". A little practice spell dozes in the hoop. You nudge it. It shoots off across the lawn, loops the targets, and comes straight back, very pleased with itself. It has been thrown away four hundred times. It always comes back.' });
    var bd = rect3(PB.board.x0, PB.board.y0, PB.board.x1, PB.board.y1, 0, 40, 2), wh = P((PB.board.x0 + PB.board.x1) / 2, PB.board.y1 - 0.12, 26), whr = { x: wh[0] - 6, y: wh[1] - 2, w: 10, h: 12 };
    art.eggs['grounds-coach-whistle'] = { sx: whr.x + whr.w, sy: whr.y };
    add({ x: whr.x, y: whr.y, w: whr.w, h: whr.h, egg: 'grounds-coach-whistle', fn: function (sc) { if (sc.pg) sc.pg.pig = 0.001; }, text: 'Coach Thump\'s spare whistle, hanging from the drills board. You give it one short blast. Not one student comes running. Seven pigeons do, and stand in a neat line, ready for drills. The coach says they are the best squad he has ever had.' });
    add({ x: bd.x, y: bd.y, w: bd.w, h: bd.h, texts: ['The drills board, in chalk: "TODAY: DUCKING. TOMORROW: MORE DUCKING. FRIDAY: WHY WE DUCK."', 'Underneath, in smaller chalk: "REMEMBER - A GOOD DUELLIST BOWS FIRST AND APOLOGISES AFTER."'] });
    // ---- the rest of the clickables
    var rk = rect3(PB.rack.x0, PB.rack.y0, PB.rack.x1, PB.rack.y1, 0, 40, 2), bn = rect3(PB.bench.x0, PB.bench.y0, PB.bench.x1, PB.bench.y1, 0, 18, 2), bl = rect3(PB.bales.x0, PB.bales.y0, PB.bales.x1, PB.bales.y1, 0, 22, 2);
    add({ x: rk.x, y: rk.y + 4, w: rk.w, h: rk.h - 4, texts: ['The rack: wooden practice swords, padded staffs, two dented shields and a bucket of practice wands. Every wand is labelled "NOT A REAL WAND". One of them disagrees.', 'A sign on the rack: "RETURN WHAT YOU BORROW. THE STAFFS COUNT THEMSELVES AT NIGHT."'] });
    add({ x: bn.x, y: bn.y + 6, w: bn.w, h: bn.h - 6, texts: ['The spectators\' bench. A towel, a water flask, and a carving: "I SAT HERE FOR THREE YEARS AND NEVER ONCE GOT PICKED."', 'A long bench for students waiting their turn. The paint is worn away in two exact places: where everyone grips it during the exciting bits.'] });
    add({ x: bl.x, y: bl.y + 4, w: bl.w, h: bl.h - 4, texts: ['Straw bales for soft landings. There is a student-shaped dent in the top one.', 'The bales smell of summer and slightly of singed eyebrows.'] });
    [PB.t0, PB.t1, PB.t2].forEach(function (T, i) { var r = rect3(T.x0, T.y0, T.x1, T.y1, 0, 44, 2); add({ x: r.x, y: r.y, w: r.w, h: r.h, texts: [['A straw target. Dead centre is untouched. The outer ring looks exhausted.', 'Someone has drawn a tiny frightened face on the bullseye.'], ['One arrow in the target, well off centre. Next to it, chalked: "CLOSE ENOUGH - COACH".'], ['A scorch mark beside the target. The target has asked to be moved further away.']][i] }); });
    var cr = rect3(CIRC.x - CIRC.r, CIRC.y - CIRC.r, CIRC.x + CIRC.r, CIRC.y + CIRC.r, 0, 2, 0);
    add({ x: cr.x + cr.w * 0.2, y: cr.y + cr.h * 0.2, w: cr.w * 0.6, h: cr.h * 0.6, texts: ['The duelling circle, chalked fresh every morning, with protective runes at the eight points. Step out of the circle and you lose. Step out crying and you lose with dignity.', 'The rules, painted on a stone: "1. BOW. 2. NO HEXES BELOW THE KNEE. 3. NO HEXES ABOVE THE KNEE EITHER, REALLY."'] });
    var gr = wallRect('R', 8, 150, 4, 34), gl = wallRect('L', 4, 116, 4, 34);
    add({ x: gr.x, y: gr.y, w: gr.w, h: gr.h, texts: ['A white paling fence along a tall hedge. Practice spells have left the odd scorched picket. The hedge has forgiven nobody.', 'Beyond the fence, the Academy\'s towers. Somebody in a window is watching the duels with opera glasses.'] });
    add({ x: gl.x, y: gl.y, w: gl.w, h: gl.h, texts: ['The fence and the hedge. A paper aeroplane is stuck in it, with a note: "IF FOUND, I WAS ABSENT TODAY."', 'The hedge has a gap at knee height, exactly the size of a first-year escaping a Charms test.'] });
    // ---- doors
    wallDoorStatic(art, PDOOR.u, PDOOR.w, 'court-door', 'courtyard', 'The gate back to the Academy Courtyard.');
    plaqueAt(g, ['COURT', 'YARD'], 'L', PDOOR.u - 13, 32);
    var ld = wallRect('R', LG.u0 - 3, LG.u1 + 3, 0, 54);
    plaqueAt(g, ['LAKE'], 'R', (LG.u0 + LG.u1) / 2, 46);
    art.statics.unshift({ id: 'lake-door', x: ld.x, y: ld.y, w: ld.w, h: ld.h, stop: true, fn: function (sc) { goRoom(sc, 'student-lake', 'A wooden gate in the fence, and through it the glint of water. A sign: "LAKE. SWIM AT YOUR OWN RISK. ROW AT EVERYONE ELSE\'S."', ld.x + ld.w / 2, ld.y); } });
    // positions for the animated bits
    art.dummyAt = P((PB.dummy.x0 + PB.dummy.x1) / 2, (PB.dummy.y0 + PB.dummy.y1) / 2, 14);
    art.postTop = P((PB.post.x0 + PB.post.x1) / 2, (PB.post.y0 + PB.post.y1) / 2, 35);
    L.finishKit(K); cfg.art = art; return art;
  }
  function pgOverlays(cfg) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function sky(kind, left) {
      var len = (left ? NY : NX) * 16, w = mk(len, WH), g = w.g, night = kind === 'night', dusk = kind === 'dusk', u, v;
      for (u = 0; u < len; u++) {
        var top = pgTop(u), hill = top + 6 + Math.round(4 * Math.sin(u * 0.05 + (left ? 1 : 3)) + 2 * Math.sin(u * 0.19));
        if (!left && u >= LG.u0 - 3 && u < LG.u1 + 3) top = 54 + 8;
        for (v = top; v < WH; v++) {
          var col = skyCol(kind, (v - top) / (WH - top));
          if (v < hill) col = night ? '#16204a' : dusk ? '#6a4a7a' : '#8fb2c8';
          R(g, u, WH - 1 - v, 1, 1, col);
        }
      }
      if (left) { farTower(g, WH, kind, 40, 12, pgTop(40) + 4, 34, '#c8bca2', '#9a4a58'); farTower(g, WH, kind, 70, 9, pgTop(70) + 4, 22, '#b8ac94', '#5a7a9a'); farTower(g, WH, kind, 100, 14, pgTop(100) + 4, 26, '#c0b49a', '#6a5a9a'); }
      else farTower(g, WH, kind, 30, 8, pgTop(30) + 6, 16, '#b8ac94', '#6a5a9a');
      skyExtras(g, kind, left, len, WH, pgTop);
      var Lc = mk(G.RW, G.RH); shearInto(Lc, w.c, left); return Lc;
    }
    ['day', 'dusk', 'night'].forEach(function (kd) { var A = sky(kd, false), B = sky(kd, true), Z = mk(G.RW, G.RH); Z.g.drawImage(A.c, 0, 0); Z.g.drawImage(B.c, 0, 0); out[kd] = Z.c; });
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = PDOOR.u, ow = PDOOR.w;          // the gate ajar: the courtyard's warm stone
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#bfe2fa'); R(dw.g, hu + 2, WH - 18, ow - 4, 16, '#c9bca2'); R(dw.g, hu + 6, WH - 30, 6, 12, '#4f9fd0');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(3, 0, 70), P(6, 0, 70), P(10, 7, 0), P(6.5, 7.5, 0)], 'rgba(255,240,180,0.14)'); out.shaft = S2.c;
    return out;
  }
  var PGS = {
    door: { x: 0.7, y: 8.62, face: 'left' }, entry: { x: 1.9, y: 8.35 }, hub: { x: 3.0, y: 7.55, face: 'down', anim: 'idle', wait: [2500, 4000] },
    duelA: { x: 3.55, y: 5.5, face: 'right', anim: 'brew', wait: [6000, 9000] }, duelB: { x: 5.65, y: 5.5, face: 'left', anim: 'brew', wait: [6000, 9000] },
    circS: { x: 4.6, y: 7.35, face: 'right', anim: 'idle', wait: [4000, 6500] },
    range0: { x: 5.8, y: 3.5, face: 'right', anim: 'reach', wait: [5000, 8000] }, range1: { x: 7.6, y: 3.5, face: 'right', anim: 'reach', wait: [5000, 8000] }, range2: { x: 9.4, y: 3.5, face: 'right', anim: 'reach', wait: [5000, 8000] },
    seat0: { x: 0.66, y: 2.5, face: 'right', anim: 'sit', z: 9, wait: [9000, 14000] }, seat1: { x: 0.66, y: 3.9, face: 'right', anim: 'sit', z: 9, wait: [9000, 14000] },
    rack0: { x: 2.5, y: 1.4, face: 'right', anim: 'reach', wait: [3500, 5500] },
    coachC: { x: 6.9, y: 6.95, face: 'up', anim: 'idle', wait: [6000, 9000] }, coachR: { x: 7.6, y: 4.6, face: 'right', anim: 'idle', wait: [5000, 7000] },
    coachB: { x: 11.2, y: 3.95, face: 'right', anim: 'read', wait: [5000, 7000] }, dummy0: { x: 9.3, y: 6.45, face: 'right', anim: 'brew', wait: [5000, 8000] },
    post0: { x: 11.0, y: 8.25, face: 'right', anim: 'reach', wait: [4000, 6000] }, lawnA: { x: 8.3, y: 7.9, face: 'down', anim: 'idle', wait: [3500, 5500] },
    lawnB: { x: 2.6, y: 6.1, face: 'down', anim: 'juggle', wait: [5000, 8000] }, bales0: { x: 7.6, y: 8.55, face: 'down', anim: 'idle', wait: [3500, 5500] }
  };
  var PGS_EDGES = { door: ['entry'], entry: ['door', 'hub'], hub: ['entry'] };
  var PG_PEOPLE = [
    { name: 'Coach Barnaby Thump', role: 'Duelling and Defence coach', look: personLook('pg-thump', 0xd8a07a, 0x6a4a2a, 0xa8433f, 0xf2c44e, { short: true, hat: 0xa8433f }), mode: 'day', from: 0.26, to: 0.72, home: 'coachC', mine: 'coachC',
      acts: { coachC: 'Refereeing the duel', coachR: 'Watching the range', coachB: 'Chalking up tomorrow\'s drills', dummy0: 'Demonstrating a bow on the dummy', post0: 'Checking the spell post', lawnA: 'Pacing the touchline', hub: 'Pacing the touchline', circS: 'Giving a pep talk' },
      lines: { coachC: ['BOW FIRST! Then hex! Then APOLOGISE! In that order!', 'Lovely footwork, Ida! Tobias, your feet are having an argument!', 'Out of the circle is OUT, young man. Gravity is the referee.'], coachR: ['Eyes on the target, not on me. I am not the target. Today.', 'Breathe in, aim, breathe out. Do NOT aim at the breathing.'], coachB: ['Tomorrow: ducking. Friday: why we duck.'], dummy0: ['See? A bow. A proper bow. Even the dummy can do it, and he is mostly hay.'], post0: ['Still there, little spell? Good spell. Always come back.'], lawnA: ['Hustle! Hustle! Gently! Hustle gently!'], hub: ['A bit of mud never hurt anyone. A bit of hex, now, that is another matter.'], circS: ['Champions are not born. They are made, on wet Tuesdays, in this circle.'],
        arrive: ['RIGHT! Whistles out, wands up, chins up, socks up!'], click: ['Coach Barnaby Thump. Duelling, Defence, and Very Loud Encouragement.', 'Rule one: bow. Rule two: bow again if they did not see the first one.', 'I have whistled at three generations of students. The pigeons answer faster.'], leave: ['That is time! Cool down, hydrate, and stop hexing your shoelaces together!'] } },
    { name: 'Ida Fernsby', role: 'Third-year student (duelling)', look: personLook('pg-ida', 0xf2ceac, 0x2a1a10, 0x3f5a8a, 0xf4f0e0, { short: false }), mode: 'day', from: 0.30, to: 0.62, home: 'duelA', mine: 'duelA',
      acts: { duelA: 'Duelling Tobias', rack0: 'Choosing a practice wand', seat0: 'Catching her breath', seat1: 'Catching her breath', circS: 'Stretching', hub: 'Walking off a near miss', lawnA: 'Stretching' },
      lines: { duelA: ['Bow! ... Ha! Missed me!', 'Shield, shield, sneeze-hex... sorry! Sorry!', 'Tobias, you are standing on your own robe again.'], rack0: ['This wand is labelled "NOT A REAL WAND". It just made a real spark.'], seat0: ['Three wins, two losses, one accidental bouquet.'], circS: ['Stretch your wrists. A cramped wrist hexes sideways.'], hub: ['That one singed my eyebrow. I look very dramatic now.'],
        arrive: ['Duelling club! Best hour of the week!'], click: ['Coach says I have a natural bow. I practised it in the mirror for a month.', 'Do not tell Tobias, but he is getting better.'], leave: ['Good duel, Tobias! Same time next week, same eyebrows hopefully!'] } },
    { name: 'Tobias Quill', role: 'Third-year student (duelling)', look: personLook('pg-tobias', 0xe8b88e, 0xd8a050, 0x5a8a3a, 0xd8c898, { short: true, glasses: true }), mode: 'day', from: 0.315, to: 0.635, home: 'duelB', mine: 'duelB',
      acts: { duelB: 'Duelling Ida', rack0: 'Putting a staff back', seat1: 'Nursing his pride', seat0: 'Nursing his pride', circS: 'Retying his robe', hub: 'Pacing', lawnA: 'Pacing' },
      lines: { duelB: ['Bow! Shield! Ow! Bow again!', 'I meant to do that. All of that. Even the bouquet.', 'My glasses are fogging. That is a tactic. Probably hers.'], rack0: ['The staffs count themselves at night. I heard them. I am not making it up.'], seat1: ['I will win next week. Or the week after. Statistics are on my side eventually.'], circS: ['Note to self: tie the robe BEFORE the duel.'], hub: ['Think. Breathe. Do not trip.'],
        arrive: ['Right. Today is the day. Today I win. Or at least I stay inside the circle.'], click: ['Ida is very good. I am very determined. It evens out. It does not even out.', 'Coach says I have heart. He says it the way people say "bless you".'], leave: ['Good duel! I lasted ages! Nearly a minute!'] } },
    { name: 'Rook Ashby', role: 'Fourth-year student (spell range)', look: personLook('pg-rook', 0x8a5a3a, 0x1a1010, 0x4a4a6a, 0xc8a050, { short: true }), mode: 'day', from: 0.34, to: 0.68, home: 'range0', mine: 'range0',
      acts: { range0: 'Firing practice sparks', range1: 'Firing practice sparks', range2: 'Firing practice sparks', rack0: 'Swapping wands', post0: 'Fetching a stray spell', lawnA: 'Collecting sparks', hub: 'Walking back from the targets', bales0: 'Sitting on the bales' },
      lines: { range0: ['Bullseye! ... the target moved. Targets do not move. That one moved.', 'One more. One more. Okay, ten more.'], range1: ['Spark, spark, sparkle. That last one was decorative.'], range2: ['If I hit that one, it will apologise. It is that kind of target.'], post0: ['Come on, little spell. Come home.'], lawnA: ['Missed sparks fizz in the grass for an hour. It is basically fireworks.'], bales0: ['These bales have a dent shaped exactly like Tobias.'], hub: ['Aim small, miss small. Aim big, singe the fence.'],
        arrive: ['Range is open! Mind your eyebrows.'], click: ['I can hit a target from the far line. Usually the target next to the one I aimed at.', 'The rune-targets float. One of them giggles. Nobody believes me.'], leave: ['Range closed. Sparks out. Mostly.'] } },
    { name: 'Mina Lark', role: 'Second-year student (spell range)', look: personLook('pg-mina', 0xf2ceac, 0xa8433f, 0x7a4a8a, 0xf2c44e, { short: false }), mode: 'day', from: 0.40, to: 0.70, home: 'range1', mine: 'range1',
      acts: { range0: 'Aiming very carefully', range1: 'Aiming very carefully', range2: 'Aiming very carefully', dummy0: 'Practising on the dummy', circS: 'Watching the duel', lawnB: 'Juggling practice sparks', hub: 'Walking about', bales0: 'Sitting on the bales' },
      lines: { range1: ['Steady... steady... oh, the target ducked!', 'Coach says I aim like a professional. A professional what, he did not say.'], range0: ['Inhale. Aim. Do NOT close both eyes.'], dummy0: ['He bowed to me first. Now I feel I have to be polite about hexing him.'], circS: ['Go on, Tobias! Stay in the circle! Stay in the — oh.'], lawnB: ['Three sparks in the air. If I drop one, it will tickle the lawn.'], bales0: ['Soft landing. Very soft. I tested it. By accident.'], hub: ['Is it nearly lunch? It feels nearly lunch.'],
        arrive: ['Second years on the range! Everyone take one step back. Further.'], click: ['I am going to be a duellist. Or a juggler. Or a duellist who juggles.', 'The whistle on the board does not call students. It calls pigeons. Do not ask how I know.'], leave: ['Bye bye, targets! You were very brave.'] } },
    { name: 'Pell Hartwick', role: 'First-year student (spectating)', look: personLook('pg-pell', 0xf2ceac, 0x6a4a2a, 0x3f7a78, 0xe8e0d0, { short: true }), mode: 'day', from: 0.28, to: 0.58, home: 'seat0', mine: 'seat0',
      acts: { seat0: 'Cheering from the bench', seat1: 'Cheering from the bench', circS: 'Watching the duel, very close', lawnB: 'Copying Ida\'s bow', hub: 'Running about', rack0: 'Looking at the practice swords' },
      lines: { seat0: ['GO IDA! GO TOBIAS! GO... both of you!', 'When I am a third year I am going to bow SO well.'], seat1: ['Is it my turn yet? It is never my turn.'], circS: ['Ooh! Ooh! Did you see that? A bouquet! In a duel!'], lawnB: ['Bow... and flourish... and do not fall over.'], rack0: ['Not allowed to touch. Only allowed to look. Very hard.'], hub: ['I am warming up. For when it is my turn. Which is never.'],
        arrive: ['Front row! Best seat!'], click: ['First years are not allowed to duel yet. We are allowed to cheer. I am VERY good at cheering.'], leave: ['That was the best duel ever. Same as yesterday\'s.'] } },
    { name: 'Ivy Crane', role: 'Fifth-year student (secret practice)', look: personLook('pg-ivy', 0xe8c4a0, 0x2a2a3a, 0x2a2a4a, 0x8a7ab0, { short: false }), mode: 'night', home: 'dummy0', mine: 'dummy0',
      acts: { dummy0: 'Practising in secret', duelA: 'Practising alone in the circle', duelB: 'Practising alone in the circle', post0: 'Calling the spell back', range2: 'Practising in the dark', hub: 'Listening for the night watch' },
      lines: { dummy0: ['Shh. If Coach finds out I practise at night, he will make me teach the first years.', 'Bow. Hex. Bow. The dummy bows back. It is the only one who does at this hour.'], duelA: ['Again. From the top. Quieter.'], duelB: ['The championship is in a week. The moon does not mind me practising.'], post0: ['Come back, little spell. Good. Good.'], range2: ['I can hit it in the dark. I think. I will find out in the morning.'], hub: ['Was that the watch? No. Just an owl. A judgemental owl.'],
        arrive: ['Nobody here. Good.'], click: ['You did not see me. I was never here. I am in bed.', 'Practice by starlight. The sparks look prettier, anyway.'], leave: ['Bed. Before the watch. Before the owl tells.'] } }
  ];

  function ringTex() { return tex(16, 16, function (g) { for (var a = 0; a < 6.283; a += 0.05) { R(g, Math.round(8 + Math.cos(a) * 7), Math.round(8 + Math.sin(a) * 7), 1, 1, '#c8a0f0'); R(g, Math.round(8 + Math.cos(a) * 6), Math.round(8 + Math.sin(a) * 6), 1, 1, '#8a6ac8'); } R(g, 7, 4, 2, 8, '#f2e8ff'); R(g, 5, 6, 6, 1, '#f2e8ff'); R(g, 5, 10, 2, 1, '#f2e8ff'); R(g, 9, 10, 2, 1, '#f2e8ff'); }); }
  function spriteFace() { return tex(10, 10, function (g) { disc(g, 5, 6, 3, 3, OUT); disc(g, 5, 6, 2, 2, '#a8f0c0'); R(g, 4, 5, 1, 1, OUT); R(g, 6, 5, 1, 1, OUT); R(g, 4, 7, 3, 1, '#4a8a5a'); R(g, 3, 1, 1, 3, '#a8f0c0'); R(g, 7, 1, 1, 3, '#a8f0c0'); R(g, 2, 0, 2, 1, '#f2c44e'); R(g, 7, 0, 2, 1, '#f2c44e'); }); }
  function orbTex() { return tex(9, 9, function (g) { disc(g, 4, 4, 4, 4, 'rgba(200,160,255,0.5)'); disc(g, 4, 4, 2, 2, '#f2e8ff'); R(g, 4, 4, 1, 1, '#ffffff'); }); }
  function pigeonSheet() { return tex(36, 10, function (g) { for (var f = 0; f < 3; f++) { var ox = f * 12; disc(g, ox + 6, 6, 4, 3, OUT); disc(g, ox + 6, 6, 3, 2, '#9aa0b0'); disc(g, ox + 9, 4, 2, 2, OUT); disc(g, ox + 9, 4, 1, 1, '#7a8090'); R(g, ox + 11, 4, 1, 1, '#d8a040'); R(g, ox + 9, 3, 1, 1, '#f2f2f2'); R(g, ox + 5, 6, 3, 1, '#6a9a8a');
      if (f === 0) { R(g, ox + 4, 9, 1, 1, '#d87a6a'); R(g, ox + 7, 9, 1, 1, '#d87a6a'); } else if (f === 1) { R(g, ox + 2, 1, 6, 2, '#9aa0b0'); R(g, ox + 2, 1, 6, 1, OUT); } else { R(g, ox + 2, 7, 6, 2, '#9aa0b0'); R(g, ox + 2, 9, 6, 1, OUT); } } }); }
  var SPRITE_LINES = ['A target-sprite: a tiny green sprite who lives inside the rune-target and pops out to see who is aiming at it. It sticks out its tongue and dives back in.', 'The target-sprite peeks out, counts the sparks that missed, and holds up eleven fingers. It only has ten. It borrowed one.', 'It giggles. Rook was right. The rune-targets DO giggle. It is the sprite.'];
  function pgBuild(sc, art, T0) {
    var A = sc.A, k;
    addPieces(sc, art, T0);
    if (GW.RoomSeason) GW.RoomSeason.attach(sc, art, { T0: T0 });   // v21.1: winter and the other seasons
    cr0(sc, T0 + 'lamp', lampTex()); art.lamps.forEach(function (q) { A(sc.add.image(q[0], q[1] + 4, T0 + 'lamp').setOrigin(0.5, 1).setDepth(104)); });
    cr0(sc, T0 + 'dummy', dummySheet()); sc.frames(sc.textures.get(T0 + 'dummy'), 2, 22, 34);
    cr0(sc, T0 + 'ring', ringTex()); cr0(sc, T0 + 'sprite', spriteFace()); cr0(sc, T0 + 'orb', orbTex());
    cr0(sc, T0 + 'pigeon', pigeonSheet()); sc.frames(sc.textures.get(T0 + 'pigeon'), 3, 12, 10);
    var dd = 100 + (PB.dummy.x1 + PB.dummy.y1) * 10 + 1;
    var st = sc.pg = { bow: 0, boom: 0, pig: 0, rings: [], peek: { t: 5000, on: 0, seen: 0, sighted: false, which: 0 }, pigs: [] };
    st.dummy = A(sc.add.image(art.dummyAt[0], art.dummyAt[1] + 2, T0 + 'dummy', 'f0').setOrigin(0.5, 1).setDepth(dd));
    [[6.75, 0.7, 36], [8.55, 0.7, 30]].forEach(function (p, i) { var q = P(p[0], p[1], p[2]); var im = A(sc.add.image(q[0], q[1], T0 + 'ring').setOrigin(0.5, 0.5).setDepth(5150)); try { im.setBlendMode(ADDM()); } catch (e) { /* soft */ } st.rings.push({ im: im, x: q[0], y: q[1], ph: i * 2.1 }); });
    st.face = A(sc.add.image(0, 0, T0 + 'sprite').setOrigin(0.5, 1).setDepth(5160).setAlpha(0));
    st.orb = A(sc.add.image(art.postTop[0], art.postTop[1], T0 + 'orb').setOrigin(0.5, 0.5).setDepth(5170)); try { st.orb.setBlendMode(ADDM()); } catch (e) { /* soft */ }
    for (k = 0; k < 7; k++) st.pigs.push({ im: A(sc.add.image(0, 0, T0 + 'pigeon', 'f1').setOrigin(0.5, 1).setDepth(5180).setAlpha(0)), k: k });
    sc.dyn.push(function (ax, ay) { var f = st.face; if (f.alpha > 0.5 && Math.abs(ax - f.x) < 9 && ay > f.y - 12 && ay < f.y + 3) return { kind: 'static', s: { x: f.x - 9, y: f.y - 12, w: 18, h: 15, texts: SPRITE_LINES, fn: function () { L.sight('target-sprite'); st.peek.on = Math.max(st.peek.on, 1500); } } }; return null; });
    flySetup(sc, A, 10); rainSetup(sc, A, T0, st);
    ambOn(sc, 'staircase');
  }
  function pgTick(sc, dt, t, time) {
    if (GW.RoomSeason) GW.RoomSeason.tick(sc, dt);
    var st = sc.pg, nk = night01(t), wet = wetNow(), art = sc.classArt, k;
    // the bowing dummy
    if (st.bow > 0) { st.bow -= dt; st.dummy.setFrame('f1'); } else st.dummy.setFrame('f0');
    // floating rune-targets bob; the target-sprite peeks out of one now and then
    st.rings.forEach(function (r) { r.im.setPosition(r.x, Math.round(r.y + Math.sin(time / 700 + r.ph) * 2)); r.im.setAlpha(0.55 + 0.35 * nk + 0.1 * Math.sin(time / 300 + r.ph)); });
    var pk = st.peek; pk.t -= dt;
    if (pk.t <= 0 && pk.on <= 0) { pk.on = 2200; pk.which = (Math.random() * 2) | 0; pk.t = 6000 + Math.random() * 6000; }
    if (pk.on > 0) { pk.on -= dt; var rr = st.rings[pk.which], up = Math.min(1, Math.min(2200 - pk.on, pk.on) / 300); st.face.setPosition(rr.im.x + 1, Math.round(rr.im.y - 3 - up * 5)); st.face.setAlpha(up); pk.seen += dt; if (pk.seen > 3500 && !pk.sighted) { pk.sighted = true; L.sight('target-sprite'); } }
    else st.face.setAlpha(0);
    // the boomerang spell: dozes in its hoop, or loops the lawn when nudged
    var pt = art.postTop;
    if (st.boom > 0) {
      st.boom += dt; var f = Math.min(1, st.boom / 2800), a = f * Math.PI * 2, c = P(7.6, 4.4, 30), rx = Math.hypot(c[0] - pt[0], c[1] - pt[1]);
      var ang0 = Math.atan2(pt[1] - c[1], pt[0] - c[0]), ex = c[0] + Math.cos(ang0 + a) * rx * (0.6 + 0.4 * Math.cos(a)), ey = c[1] + Math.sin(ang0 + a) * rx * 0.55 - Math.sin(a * 0.5) * 30;
      st.orb.setPosition(Math.round(ex), Math.round(ey)); if (f >= 1) st.boom = 0;
    } else st.orb.setPosition(Math.round(pt[0] + Math.cos(time / 400) * 4), Math.round(pt[1] - 5 + Math.sin(time / 400) * 2));
    st.orb.setAlpha(0.75 + 0.25 * Math.sin(time / 150));
    // the whistle: seven pigeons fly in, line up for drills, and fly off again
    if (st.pig > 0) {
      st.pig += dt; var T = st.pig;
      st.pigs.forEach(function (p) {
        var land = P(9.6 + p.k * 0.22, 4.3 + p.k * 0.16, 0), from = [land[0] + 120 + p.k * 14, land[1] - 180 - p.k * 9], to = [land[0] - 160, land[1] - 200], d = p.k * 120, x, y, fr;
        if (T < 1400 + d) { var q = Math.max(0, (T - d) / 1400); x = from[0] + (land[0] - from[0]) * q; y = from[1] + (land[1] - from[1]) * q - Math.sin(q * Math.PI) * 20; fr = 'f' + (1 + (Math.floor(T / 90) % 2)); p.im.setAlpha(q > 0 ? 1 : 0); }
        else if (T < 5200) { x = land[0]; y = land[1] - (Math.floor((T + p.k * 300) / 400) % 5 === 0 ? 1 : 0); fr = 'f0'; p.im.setAlpha(1); }
        else { var q2 = Math.min(1, (T - 5200 - d * 0.5) / 1500); q2 = Math.max(0, q2); x = land[0] + (to[0] - land[0]) * q2; y = land[1] + (to[1] - land[1]) * q2; fr = 'f' + (1 + (Math.floor(T / 90) % 2)); p.im.setAlpha(q2 >= 1 ? 0 : 1); }
        p.im.setPosition(Math.round(x), Math.round(y)); p.im.setFrame(fr); p.im.setFlipX(T < 1400 + d || T > 5200);
      });
      if (T > 7600) { st.pig = 0; st.pigs.forEach(function (p) { p.im.setAlpha(0); }); }
    }
    flyTick(sc, dt, nk, wet); rainTick(sc, st, dt, wet);
  }

  // ================================================================== THE STUDENT LAKE
  var SL = { nx: 13, ny: 10, wh: 124 }, LDOOR = { u: 126, w: 24 }, BHD = { u0: 30, u1: 52 }, FAC = { u0: 6, u1: 78 }, BANK = 58;
  var WATER = [{ x0: 3.6, y0: 0, x1: 13, y1: 4.5 }, { x0: 8.6, y0: 4.5, x1: 13, y1: 5.5 }, { x0: 3.6, y0: 5.5, x1: 13, y1: 7.2 }];
  var DOCK = { x0: 3.3, y0: 4.55, x1: 8.6, y1: 5.45 };
  var LB = {
    chair: { x0: 4.4, y0: 7.5, x1: 5.1, y1: 8.2 }, stones: { x0: 5.6, y0: 8.15, x1: 6.2, y1: 8.55 },
    boatN: { x0: 6.6, y0: 3.95, x1: 8.2, y1: 4.45 }, boatS: { x0: 6.6, y0: 5.55, x1: 8.2, y1: 6.05 },
    postN: { x0: 8.42, y0: 4.42, x1: 8.58, y1: 4.58 }, postS: { x0: 8.42, y0: 5.42, x1: 8.58, y1: 5.58 }
  };
  var NOODLE = [12.0, 3.9], FROG = [8.38, 4.72];
  var PATH_SL = [[0, 8.62], [1.6, 8.0], [2.2, 6.0], [3.3, 5.0]], PATH_BH = [[0, 2.6], [1.4, 3.2], [2.6, 4.8], [3.3, 5.0]];
  function slTopR(u) { return u < BANK ? 40 + Math.round(3 * Math.sin(u * 0.3)) : 30 + Math.round(3 * Math.abs(Math.sin(u * 0.21)) + 2 * Math.sin(u * 0.6)); }
  function facTop(u) { var mid = (FAC.u0 + FAC.u1) / 2; return u >= FAC.u0 - 2 && u < FAC.u1 + 2 ? Math.round(58 + Math.max(0, 22 - Math.abs(u - mid) * 0.6)) : 0; }
  function slTopL(u) { return Math.max(42 + Math.round(2 * Math.sin(u * 0.27) + 1.5 * Math.sin(u * 0.71 + 1)), facTop(u)); }
  function inDock(ix, iy) { return ix >= DOCK.x0 && ix <= DOCK.x1 && iy >= DOCK.y0 && iy <= DOCK.y1; }
  function wEdgeX(iy) { return 3.78 + 0.1 * Math.sin(iy * 2.7) + 0.05 * Math.sin(iy * 7.1); }
  function wEdgeY(ix) { return 7.02 + 0.09 * Math.sin(ix * 1.9) + 0.04 * Math.sin(ix * 6.3); }
  function isWater(ix, iy) { return ix > wEdgeX(iy) && iy < wEdgeY(ix) && !inDock(ix, iy); }
  function slIce(ix, iy) {          // v21.1: -1 = not lake water; else how icy (1 at the shore, the dock and the far walls, 0 out in the middle)
    if (iy < 0 || ix > SL.nx || !isWater(ix, iy)) return -1;
    var dk = Math.max(0, Math.max(DOCK.x0 - ix, ix - DOCK.x1, 0) + Math.max(DOCK.y0 - iy, iy - DOCK.y1, 0)), d = Math.min(ix - wEdgeX(iy), wEdgeY(ix) - iy, dk, iy + 0.35, SL.nx - ix + 0.1);
    return Math.max(0, Math.min(1, (0.85 - d) / 0.7));
  }
  function slFloor(ix, iy) {
    var h = hsh(Math.floor(ix * 10), Math.floor(iy * 10)), c;
    if (inDock(ix, iy)) {
      var px = (ix - DOCK.x0) / 0.28, pf = px - Math.floor(px);
      c = (Math.floor(px) & 1) ? '#a88058' : '#9a7450'; if (h > 0.85) c = mix(c, '#c8a070', 0.3);
      if (pf < 0.1) c = '#5a3a26'; if (iy < DOCK.y0 + 0.05 || iy > DOCK.y1 - 0.05) c = '#6a4a30';
      if (pf > 0.45 && pf < 0.55 && (Math.abs(iy - DOCK.y0 - 0.15) < 0.03 || Math.abs(iy - DOCK.y1 + 0.15) < 0.03)) c = '#3a2a20';
      return c;
    }
    if (isWater(ix, iy)) {
      var dE = Math.min(ix - wEdgeX(iy), wEdgeY(ix) - iy), dD = Math.min(Math.abs(iy - DOCK.y0), Math.abs(iy - DOCK.y1)) + (ix > DOCK.x1 ? ix - DOCK.x1 : 0), depth = Math.min(1, Math.min(dE, 2.6) / 2.6 * 0.7 + (1 - iy / 7) * 0.3);
      c = mix('#7ac4e0', '#2f6a9a', depth);
      if (hsh(Math.floor(ix * 7 + iy * 3), Math.floor(iy * 18)) < 0.07) c = mix(c, '#d8f4fc', 0.45);
      if (Math.sin(ix * 5.3 + iy * 2.1) > 0.97) c = mix(c, '#c8ecf8', 0.3);
      if (dE < 0.07) c = '#e0f4f6';
      if (ix < DOCK.x1 + 0.1 && iy > DOCK.y1 && iy < DOCK.y1 + 0.16) c = mix(c, '#1a3a5a', 0.35);       // the dock's shadow on the water
      if (dD < 0.04) c = mix(c, '#e0f4f6', 0.5);
      return c;
    }
    // land: wet sand by the water, grass, the paths, the picnic rug
    var dw = 9; if (iy < 7.25) dw = Math.min(dw, wEdgeX(iy) - ix); if (ix > 3.7) dw = Math.min(dw, iy - wEdgeY(ix)); dw = Math.max(0, Math.min(dw, Math.hypot(ix - 3.8, iy - 7.0)));
    if (dw < 0.55) { c = h < 0.5 ? '#e0cc98' : h < 0.9 ? '#d6c08a' : '#ecdcac'; if (dw < 0.14) c = mix(c, '#a89a70', 0.4); if (hsh(Math.floor(ix * 23), Math.floor(iy * 23)) < 0.02) c = '#f2f2f2'; return c; }
    c = grassC(ix, iy, '#6aae52', '#5fa356');
    var pd = Math.min(polyDist(ix, iy, PATH_SL), polyDist(ix, iy, PATH_BH)); if (pd < 0.34) c = pd > 0.27 ? mix(c, '#a88a5a', 0.6) : (h < 0.5 ? '#c8a878' : '#bc9c6c');
    if (ix > 1.0 && ix < 2.3 && iy > 6.0 && iy < 6.95) { c = ((Math.floor(ix * 5) + Math.floor(iy * 5)) & 1) ? '#f4f0e0' : '#4e6394'; if (ix < 1.05 || ix > 2.25 || iy < 6.05 || iy > 6.9) c = '#c8a050'; }
    return c;
  }
  function slWall(F, D, len, lit) {
    var u, v, left = !lit;
    for (u = 0; u < len; u++) {
      if (lit) {
        var top = slTopR(u);
        for (v = 0; v < top; v++) {
          var c;
          if (u < BANK) { c = v < 10 ? (((u + v) % 5) ? '#5fa356' : '#6aae52') : (((u * 3 + v) % 7) ? '#3f7a34' : '#4a8a3c'); if (v > top - 3) c = '#5fa356'; }
          else if (v < 14) { c = mix('#2f6a9a', '#7ab0d0', v / 14); if (hsh(u, v * 3) < 0.08) c = mix(c, '#d8f4fc', 0.5); }
          else if (v < 17) c = v === 14 ? '#c8dce4' : '#d6c08a';
          else { c = (hsh(u * 3, v * 5) < 0.15) ? '#2f5a2a' : (Math.sin(u * 0.5 + v * 0.3) > 0.4 ? '#3f7a34' : '#4a8a3c'); if (v > top - 3) c = '#5a9a48'; }
          F(u, v, 1, 1, D(c));
        }
        if (u >= BANK && u % 17 === 3) { F(u, 20, 1, 12, D('#4a3020')); }
      } else {
        var tp = slTopL(u), fac = u >= FAC.u0 && u < FAC.u1;
        for (v = 0; v < tp; v++) {
          var cc;
          if (fac && v < tp) {
            var roof = v >= 58;
            if (roof) cc = (v >= tp - 2) ? '#5a3a2a' : ((Math.floor(v / 3) + Math.floor(u / 6)) & 1) ? '#8a4a3a' : '#7a3e30';
            else { cc = (u % 8) === 0 ? '#4a3020' : ((Math.floor(u / 8) & 1) ? '#8a6040' : '#7e5638'); if (hsh(u, v) < 0.04) cc = '#5a3a26'; if (v < 3) cc = '#5a6a5a'; }
          } else {
            var h2 = hsh(u * 3 + 7, v * 5), clump = Math.sin(u * 0.45 + Math.floor(v / 5) * 1.7) > 0.3; cc = clump ? '#4a8a3c' : '#3f7a34'; if (h2 < 0.12) cc = '#2f5a2a'; else if (h2 > 0.9) cc = '#6aae52'; if (v > tp - 3) cc = v === tp - 1 ? '#7fc06a' : '#5fa356';
          }
          F(u, v, 1, 1, D(cc));
        }
      }
    }
    if (left) {
      // the boathouse: double doors, a round gable window, iron straps
      F(BHD.u0 - 2, 0, BHD.u1 - BHD.u0 + 4, 42, D('#3a2418')); F(BHD.u0, 0, BHD.u1 - BHD.u0, 40, D('#6a4428'));
      for (u = BHD.u0; u < BHD.u1; u += 4) F(u, 0, 1, 40, D('#4a3020')); F((BHD.u0 + BHD.u1) / 2, 0, 1, 40, D('#2a1810'));
      [8, 30].forEach(function (sv) { F(BHD.u0 + 1, sv, BHD.u1 - BHD.u0 - 2, 2, D('#3a3a44')); });
      F((BHD.u0 + BHD.u1) / 2 - 3, 18, 2, 3, D(GOLDD)); F((BHD.u0 + BHD.u1) / 2 + 2, 18, 2, 3, D(GOLDD));
      var wc = (FAC.u0 + FAC.u1) / 2; for (var a = 0; a < 6.283; a += 0.05) { F(Math.round(wc + Math.cos(a) * 6), Math.round(68 + Math.sin(a) * 6), 1, 1, D('#3a2418')); } discF(F, wc, 68, 5, D('#ffe2a0')); F(wc, 63, 1, 11, D('#3a2418')); F(wc - 5, 68, 11, 1, D('#3a2418'));
      F(10, 26, 6, 6, D('#d84a3a')); F(11, 27, 4, 4, D('#f4f0e0')); F(12, 28, 2, 2, D('#7e5638'));                     // a life ring on the boathouse wall
      F(60, 0, 14, 10, D('#7a5a3a')); F(61, 1, 12, 8, D('#9a7450')); F(60, 10, 14, 1, D('#5a3a26'));                    // an upturned dinghy against the wall
      archF(F, LDOOR.u - 5, LDOOR.w + 10, 0, 58, D('#1f3a1c')); archF(F, LDOOR.u - 3, LDOOR.w + 6, 0, 54, D('#2a4a26'));
    }
  }
  function drawChair(g) {
    var B = LB.chair; shadowOn(g, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2 + 0.05, 14, 7);
    [[B.x0, B.y0], [B.x1 - 0.1, B.y0], [B.x0, B.y1 - 0.1], [B.x1 - 0.1, B.y1 - 0.1]].forEach(function (p) { box(g, p[0], p[1], p[0] + 0.1, p[1] + 0.1, 0, 24, '#f4f0e8', '#d8d0c0', '#b8b0a0', false); });
    for (var z = 6; z < 22; z += 7) { var a = P(B.x1 - 0.05, B.y1 - 0.05, z), b = P(B.x1 - 0.05, B.y0 + 0.05, z); line(g, a[0], a[1], b[0], b[1], '#d8d0c0'); }
    box(g, B.x0, B.y0, B.x1, B.y1, 24, 27, '#f4f0e8', '#d8d0c0', '#b8b0a0');
    box(g, B.x0, B.y0, B.x0 + 0.1, B.y1, 27, 42, '#f4f0e8', '#d8d0c0', '#b8b0a0');
    var s = P(B.x1, (B.y0 + B.y1) / 2, 14); R(g, s[0] - 8, s[1] - 4, 16, 6, OUT); R(g, s[0] - 7, s[1] - 3, 14, 4, '#d84a3a'); for (var k = 0; k < 4; k++) R(g, s[0] - 5 + k * 3, s[1] - 2, 2, 1, '#f4f0e0');
    var pl = P(B.x0 + 0.05, B.y0 + 0.05, 42), tp = P(B.x0 + 0.05, B.y0 + 0.05, 58); line(g, pl[0], pl[1], tp[0], tp[1], '#6a6a7a');
    for (var r = 0; r < 14; r++) { var w = Math.round(r * 1.25); R(g, tp[0] - w, tp[1] + Math.round(r * 0.55), w * 2 + 1, 1, (Math.floor((r + 0) / 1) % 2 === 0) ? '#d84a3a' : '#f4f0e0'); }
    for (r = 0; r < 14; r++) { var w2 = Math.round(r * 1.25); for (var x = -w2; x <= w2; x += 6) R(g, tp[0] + x, tp[1] + Math.round(r * 0.55), 3, 1, (x / 6 & 1) ? '#f4f0e0' : '#d84a3a'); }
  }
  function boatHull(g, x0, y0, x1, y1, col, faces, bowRight) {
    var ym = (y0 + y1) / 2, wy = (y1 - y0) / 2, n = 14, i, top = [], bot = [];
    for (i = 0; i <= n; i++) { var f = i / n, x = x0 + (x1 - x0) * f, w = wy * Math.pow(Math.sin(Math.PI * Math.min(1, (bowRight ? f * 0.9 + 0.1 : (1 - f) * 0.9 + 0.1))), 0.6); top.push([x, ym - w]); bot.push([x, ym + w]); }
    shadowOn(g, (x0 + x1) / 2, ym + 0.1, (x1 - x0) * 9, 5);
    var rim = top.map(function (p) { return P(p[0], p[1], 6); }).concat(bot.slice().reverse().map(function (p) { return P(p[0], p[1], 6); }));
    var side = bot.map(function (p) { return P(p[0], p[1], 6); }).concat(bot.slice().reverse().map(function (p) { return P(p[0], p[1] - 0.05, 0); }));
    poly(g, side, mix(col, '#2a1830', 0.25)); poly(g, rim, OUT);
    var inner = top.map(function (p) { return P(p[0], p[1] + 0.04, 6); }).concat(bot.slice().reverse().map(function (p) { return P(p[0], p[1] - 0.04, 6); }));
    poly(g, inner, mix(col, '#2a1830', 0.5));
    for (i = 3; i < n - 2; i += 4) { var a = P(top[i][0], top[i][1] + 0.05, 5), b = P(bot[i][0], bot[i][1] - 0.05, 5); line(g, a[0], a[1], b[0], b[1], col); }
    for (i = 0; i < n; i++) { var p0 = P(bot[i][0], bot[i][1], 6), p1 = P(bot[i + 1][0], bot[i + 1][1], 6), p2 = P(bot[i][0], bot[i][1], 3), p3 = P(bot[i + 1][0], bot[i + 1][1], 3); line(g, p0[0], p0[1], p1[0], p1[1], mix(col, '#ffffff', 0.3)); line(g, p2[0], p2[1], p3[0], p3[1], mix(col, '#ffffff', 0.12)); }
    if (faces) { var e = P(bowRight ? x1 - 0.35 : x0 + 0.35, y1 - 0.08, 4); R(g, e[0] - 3, e[1] - 2, 2, 2, '#f4f0e0'); R(g, e[0] + 1, e[1] - 2, 2, 2, '#f4f0e0'); R(g, e[0] - 3 + (bowRight ? 1 : 0), e[1] - 2, 1, 1, OUT); R(g, e[0] + 1 + (bowRight ? 1 : 0), e[1] - 2, 1, 1, OUT); R(g, e[0] - 4, e[1] - 4, 3, 1, OUT); R(g, e[0] + 1, e[1] - 4, 3, 1, OUT); R(g, e[0] - 1, e[1] + 1, 3, 1, OUT); }
  }
  function drawMoored(g, B, col, bowRight, label) { boatHull(g, B.x0, B.y0, B.x1, B.y1, col, true, bowRight); var n = P(B.x0 + 0.5, B.y1 - 0.05, 5); R(g, n[0] - 7, n[1] - 1, 14, 3, '#f4f0e0'); R(g, n[0] - 6, n[1], label === 0 ? 4 : 6, 1, OUT); R(g, n[0], n[1], label === 0 ? 5 : 3, 1, OUT); }
  function drawPostL(g, B) { var cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; box(g, B.x0, B.y0, B.x1, B.y1, -6, 22, '#7a5638', '#6a4a30', '#4a3020'); var t = P(cx, cy, 22); R(g, t[0] - 1, t[1] - 4, 3, 4, OUT); }
  function drawStones(g) {
    var B = LB.stones; shadowOn(g, 5.9, 8.4, 10, 4);
    [[5.75, 8.4, 0], [6.0, 8.3, 0], [5.9, 8.35, 2], [5.85, 8.32, 4], [5.95, 8.36, 6]].forEach(function (s, i) { var c = P(s[0], s[1], s[2]); disc(g, c[0], c[1], 5, 2, OUT); disc(g, c[0], c[1], 4, 1, ['#9a9aa8', '#b0b0bc', '#8a8a98', '#a8a8b4', '#c0c0c8'][i]); });
    var p = P(6.15, 8.2, 0), q = P(6.15, 8.2, 22); R(g, q[0], q[1], 1, 22, '#6a4026'); R(g, q[0] - 9, q[1] - 2, 18, 8, OUT); R(g, q[0] - 8, q[1] - 1, 16, 6, '#e8d8b0'); for (var k = 0; k < 3; k++) R(g, q[0] - 6 + k * 4, q[1] + 1, 3, 1, '#6a4a2a'); R(g, q[0] - 6, q[1] + 3, 11, 1, '#6a4a2a');
  }
  function drawReeds(g) {
    var spots = [];
    for (var y = 0.5; y < 7.0; y += 0.13) { if ((y > 1.7 && y < 2.5) || (y > 3.6 && y < 6.0)) continue; spots.push([wEdgeX(y) + 0.12 + hsh(Math.round(y * 100), 3) * 0.15, y]); }
    for (var x = 9.0; x < 12.8; x += 0.14) { if (x > 10.4 && x < 11.2) continue; spots.push([x, wEdgeY(x) - 0.12 - hsh(Math.round(x * 100), 5) * 0.12]); }
    spots.forEach(function (s, i) { var p = P(s[0], s[1], 0), hh = 6 + Math.floor(hsh(i, 9) * 7); R(g, p[0], p[1] - hh, 1, hh, i % 3 ? '#4a8a3a' : '#6aae52'); if (i % 4 === 0) { R(g, p[0] - 1, p[1] - hh - 3, 2, 4, '#7a4a2a'); R(g, p[0], p[1] - hh - 5, 1, 2, '#4a8a3a'); } if (i % 3 === 1) R(g, p[0] + 1, p[1] - hh + 2, 2, 1, '#5fa356'); });
  }
  function slPaint(cfg) {
    L.setGeom(SL); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({ seed: 3131, noWindow: true, door: { none: true, u0: LDOOR.u }, postsR: [], postsL: [], floorFn: slFloor, wallPaint: slWall, planks: ['#6aae52', '#5fa356', '#4a8a3a', '#4a8a3a', '#7fc06a'] });
    var g = K.g, gg = K.gg, art = K.art;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    art.pieces = {}; art.boxes = {};
    function bx(o) { return [o.x0, o.y0, o.x1, o.y1]; }
    drawReeds(g);
    var items = [
      { k: 'chair', b: [LB.chair.x0, LB.chair.y0, LB.chair.x0 + 0.25, LB.chair.y1], dep: [LB.chair.x1, LB.chair.y1], fn: drawChair },
      { k: 'stones', b: bx(LB.stones), fn: drawStones },
      { k: 'boatN', b: bx(LB.boatN), fn: function (q) { drawMoored(q, LB.boatN, '#3f7a8a', true, 0); } }, { k: 'boatS', b: bx(LB.boatS), fn: function (q) { drawMoored(q, LB.boatS, '#a8433f', true, 1); } },
      { k: 'postN', b: bx(LB.postN), fn: function (q) { drawPostL(q, LB.postN); } }, { k: 'postS', b: bx(LB.postS), fn: function (q) { drawPostL(q, LB.postS); } }
    ];
    items.sort(function (a, b) { return (a.b[2] + a.b[3]) - (b.b[2] + b.b[3]); });
    items.forEach(function (it) { pieceInto(art, g, it.k, it.b, it.dep || [it.b[2], it.b[3]], it.fn); });
    // ropes from the moored boats to the dock end posts
    [[LB.boatN.x1 - 0.1, LB.boatN.y1 - 0.1, 8.5, 4.5], [LB.boatS.x1 - 0.1, LB.boatS.y0 + 0.1, 8.5, 5.5]].forEach(function (r) { var a = P(r[0], r[1], 6), b = P(r[2], r[3], 18); line(g, a[0], a[1], b[0], b[1], '#d8c8a0'); });
    art.lamps = [];
    [[8.5, 4.5, 22], [8.5, 5.5, 22], [3.35, 4.5, 0], [3.35, 5.5, 0]].forEach(function (p, i) { var q = P(p[0], p[1], p[2]); if (i >= 2) { R(g, q[0], q[1] - 26, 1, 26, OUT); R(g, q[0] + 1, q[1] - 26, 1, 26, '#5a3420'); q = [q[0], q[1] - 22]; } halo(gg, q[0], q[1] - 6, 30, '#ffc060', 0.55); art.lamps.push([q[0], q[1] - 2]); });
    // ---- eggs
    var sr = rect3(LB.stones.x0 - 0.1, LB.stones.y0 - 0.1, LB.stones.x1 + 0.3, LB.stones.y1, 0, 28, 3);
    art.eggs['lake-endless-skip'] = { sx: sr.x + sr.w - 3, sy: sr.y + 2 };
    add({ x: sr.x, y: sr.y, w: sr.w, h: sr.h, egg: 'lake-endless-skip', text: 'A pile of flat skipping stones and a sign: "FLAT ONES ONLY. ONE EACH. GERTRUDE IS STILL GOING." Out on the water, one stone is still skipping. And skipping. And skipping. It was thrown on Tuesday. Nobody has the heart to tell it to stop.' });
    var bn = rect3(LB.boatN.x0, LB.boatN.y0, LB.boatS.x1, LB.boatS.y1, 0, 10, 2);
    art.eggs['lake-rowboat-row'] = { sx: bn.x + bn.w - 6, sy: bn.y + 2 };
    var nr = rect3(LB.boatN.x0, LB.boatN.y0, LB.boatN.x1, LB.boatN.y1, 0, 10, 3), sr2 = rect3(LB.boatS.x0, LB.boatS.y0, LB.boatS.x1, LB.boatS.y1, 0, 10, 3);
    [nr, sr2].forEach(function (r) { add({ x: r.x, y: r.y, w: r.w, h: r.h, egg: 'lake-rowboat-row', fn: function (sc) { if (sc.sl) sc.sl.argue = 3000; }, text: 'Two rowboats moored either side of the dock, painted eyes glaring across the planks. "You drifted into MY side." "There are no sides! It is a LAKE!" "Then why are you on mine?" They have been arguing since they were launched. They are brothers. They were built from the same tree.' }); });
    // ---- the rest of the clickables
    var ch = rect3(LB.chair.x0, LB.chair.y0, LB.chair.x1, LB.chair.y1, 0, 64, 2);
    add({ x: ch.x, y: ch.y, w: ch.w, h: ch.h, texts: ['A tall white lifeguard chair under a red-and-white umbrella. A sign: "LIFEGUARD ON DUTY. LIFEGUARD CAN SEE YOU. YES, YOU."', 'Painted on the chair: "NO HEXING THE FISH. NO RACING THE FISH. THE FISH ALWAYS WIN."'] });
    var dk = rect3(DOCK.x0, DOCK.y0, DOCK.x1, DOCK.y1, 0, 3, 0);
    add({ x: dk.x + dk.w * 0.15, y: dk.y + dk.h * 0.3, w: dk.w * 0.7, h: dk.h * 0.5, texts: ['The dock: weathered planks, a coil of rope, and lanterns at the end for night rowing. One plank is loose. It squeaks a little tune.', 'Carved into a plank: "HAL CAUGHT A FISH HERE." Underneath, in different writing: "IT CAUGHT HIM BACK."'] });
    var wr = wallRect('R', BANK + 6, 186, 2, 30);
    add({ x: wr.x, y: wr.y, w: wr.w, h: wr.h, texts: ['The lake runs off to the far shore, all reeds and willows. On a still day you can see the Academy upside down in it.', 'Far out on the water, something long and shy is very carefully not looking at you.'] });
    var wl = wallRect('L', 82, 120, 4, 38);
    add({ x: wl.x, y: wl.y, w: wl.w, h: wl.h, texts: ['A grassy bank and a hedge. A heron stands in the shallows and pretends to be a stick.', 'The hedge is full of lost tennis balls, two kites and one small, cross duck.'] });
    var wlake = rect3(9.0, 0.5, 12.5, 3.5, 0, 0, 0);
    add({ x: wlake.x, y: wlake.y, w: wlake.w, h: wlake.h, texts: ['Clear green water. Little fish dart about underneath, all facing the same way, like a very nervous class.', 'The water is cold enough to make you say a word Coach Thump would whistle at.'] });
    // ---- doors
    wallDoorStatic(art, LDOOR.u, LDOOR.w, 'grounds-door', 'practice-grounds', 'The gate back to the Practice Grounds.');
    plaqueAt(g, ['GROUNDS'], 'L', LDOOR.u - 17, 32);
    var bd = wallRect('L', BHD.u0, BHD.u1, 0, 42);
    plaqueAt(g, ['BOAT', 'HOUSE'], 'L', (BHD.u0 + BHD.u1) / 2, 50);
    art.statics.unshift({ id: 'boathouse-door', x: bd.x, y: bd.y, w: bd.w, h: bd.h, stop: true, fn: function (sc) { goRoom(sc, 'boathouse', 'The boathouse doors are bolted. A note: "GONE FOR VARNISH. BACK WHEN DRY. - O.P."', bd.x + bd.w / 2, bd.y); } });
    var wc = P(0.05, (FAC.u0 + FAC.u1) / 32, 68); art.gableWin = wc; halo(gg, wc[0], wc[1], 16, '#ffc060', 0.45);
    art.noodleAt = P(NOODLE[0], NOODLE[1], 0); art.frogAt = P(FROG[0], FROG[1], 0);
    art.argueAt = [P(7.4, 4.2, 18), P(7.4, 5.8, 18)];
    L.finishKit(K); cfg.art = art; return art;
  }
  function slOverlays(cfg) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function sky(kind, left) {
      var len = (left ? NY : NX) * 16, w = mk(len, WH), g = w.g, night = kind === 'night', dusk = kind === 'dusk', u, v, tf = left ? slTopL : slTopR;
      for (u = 0; u < len; u++) {
        var top = tf(u), hill = (left ? top : Math.max(top, 30)) + 4 + Math.round(5 * Math.sin(u * 0.04 + (left ? 1 : 2.5)) + 3 * Math.sin(u * 0.17));
        for (v = top; v < WH; v++) {
          var col = skyCol(kind, (v - top) / (WH - top));
          if (v < hill) col = night ? '#16204a' : dusk ? '#6a4a7a' : '#8fb2c8';
          R(g, u, WH - 1 - v, 1, 1, col);
        }
      }
      if (!left) { farTower(g, WH, kind, 110, 10, slTopR(110) + 6, 26, '#c8bca2', '#9a4a58'); farTower(g, WH, kind, 132, 7, slTopR(132) + 6, 16, '#b8ac94', '#5a7a9a'); }
      else { var mid = (FAC.u0 + FAC.u1) / 2; R(g, mid + 12, WH - 1 - (facTop(mid + 12) + 10), 4, 10, night ? '#3a2a30' : '#6a4a3a'); }      // the boathouse chimney
      skyExtras(g, kind, left, len, WH, tf);
      var Lc = mk(G.RW, G.RH); shearInto(Lc, w.c, left); return Lc;
    }
    ['day', 'dusk', 'night'].forEach(function (kd) { var A = sky(kd, false), B = sky(kd, true), Z = mk(G.RW, G.RH); Z.g.drawImage(A.c, 0, 0); Z.g.drawImage(B.c, 0, 0); out[kd] = Z.c; });
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = LDOOR.u, ow = LDOOR.w;
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#bfe2fa'); R(dw.g, hu + 2, WH - 18, ow - 4, 16, '#6aae52'); R(dw.g, hu + 8, WH - 34, 6, 16, '#e0c070');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(5, 0, 60), P(8, 0, 60), P(11, 6, 0), P(7.5, 6.5, 0)], 'rgba(255,244,210,0.13)'); out.shaft = S2.c;
    return out;
  }
  var SLS = {
    door: { x: 0.7, y: 8.62, face: 'left' }, entry: { x: 1.9, y: 8.35 }, hub: { x: 2.6, y: 7.6, face: 'down', anim: 'idle', wait: [2500, 4000] },
    chair: { x: 4.77, y: 7.85, face: 'right', anim: 'sit', z: 26, wait: [12000, 18000] },
    dockMid: { x: 5.6, y: 5.0, face: 'right', anim: 'idle', wait: [3500, 5500] }, dockEnd: { x: 8.15, y: 5.0, face: 'right', anim: 'reach', wait: [8000, 12000] },
    skip0: { x: 6.9, y: 7.85, face: 'right', anim: 'reach', wait: [4500, 7000] }, skip1: { x: 8.35, y: 7.9, face: 'right', anim: 'reach', wait: [4500, 7000] },
    rug0: { x: 1.45, y: 6.35, face: 'right', anim: 'sit', z: 1, wait: [9000, 14000] }, rug1: { x: 2.0, y: 6.65, face: 'left', anim: 'sit', z: 1, wait: [9000, 14000] },
    shoreA: { x: 3.0, y: 1.6, face: 'right', anim: 'idle', wait: [3500, 5500] }, shoreB: { x: 3.05, y: 3.25, face: 'right', anim: 'idle', wait: [3500, 5500] },
    shoreC: { x: 9.5, y: 7.75, face: 'right', anim: 'idle', wait: [3500, 5500] }, shoreD: { x: 11.8, y: 7.85, face: 'right', anim: 'idle', wait: [3500, 5500] },
    pile: { x: 5.9, y: 7.75, face: 'down', anim: 'idle', wait: [3000, 4500] }
  };
  var SLS_EDGES = { door: ['entry'], entry: ['door', 'hub'], hub: ['entry'] };
  var SL_PEOPLE = [
    { name: 'Nessa Reedwell', role: 'Lifeguard', look: personLook('sl-nessa', 0xc89068, 0xe8c060, 0xd84a3a, 0xf4f0e0, { short: true }), mode: 'day', from: 0.25, to: 0.75, home: 'chair', mine: 'chair',
      acts: { chair: 'On lifeguard duty', dockEnd: 'Checking the end of the dock', dockMid: 'Walking the dock', shoreA: 'Patrolling the shore', shoreB: 'Patrolling the shore', shoreC: 'Patrolling the shore', shoreD: 'Patrolling the shore', hub: 'Walking the bank' },
      lines: { chair: ['I can see you. I can see everyone. I can see that frog, and the frog knows it.', 'Boat two! You are rowing in a circle! On purpose? Carry on.', 'No splashing the lake creature. It is shy, not a target.'], dockEnd: ['Lanterns trimmed. Rope coiled. Boats... arguing again.'], dockMid: ['Mind the loose plank. It plays a little tune. A sad one.'], shoreA: ['Reeds, reeds, heron, reeds. All present.'], shoreB: ['Nobody in the water who should not be. Good.'], shoreC: ['Is that stone STILL skipping?'], shoreD: ['Far end clear. Willow clear. Duck very cross, but clear.'], hub: ['Sun hats on, please. Even you, Hal.'],
        arrive: ['Lifeguard on duty! Everyone wave so I can count you!'], click: ['Nessa Reedwell, lifeguard. I have pulled out three students, two oars and one very surprised teacher.', 'The lake creature? Very shy. Long neck. Lovely manners. Do not tell anyone. Everyone knows.'], leave: ['Lake closed! Out you get! Boats in, oars up, stones down!'] } },
    { name: 'Clem Dunmore', role: 'Second-year student (stone skipping)', look: personLook('sl-clem', 0xf2ceac, 0x8a5a2a, 0x5a8a3a, 0xd8c898, { short: true }), mode: 'day', from: 0.32, to: 0.66, home: 'skip0', mine: 'skip0',
      acts: { skip0: 'Skipping stones', pile: 'Choosing a flat stone', shoreC: 'Watching the endless stone', hub: 'Walking the bank', dockMid: 'Looking for fish' },
      lines: { skip0: ['Four skips! Five! ... plop.', 'The secret is the wrist. And the stone. And luck. Mostly luck.'], pile: ['Flat, flat, round, flat... this one is a biscuit. Who left a biscuit?'], shoreC: ['Gertrude has been going since Tuesday. I threw her. I am so proud.'], hub: ['One day I will skip a stone all the way across. Like Gertrude.'], dockMid: ['A fish looked at me. I looked at the fish. Stalemate.'],
        arrive: ['Stones! Lake! Best afternoon!'], click: ['See that stone out there, still skipping? That is Gertrude. I threw her on Tuesday.', 'Do not throw the round ones. They sulk at the bottom.'], leave: ['Bye, Gertrude! Keep going!'] } },
    { name: 'Saffi Brook', role: 'Third-year student', look: personLook('sl-saffi', 0x8a5a3a, 0x1a1010, 0x3f7a78, 0xf2c44e, { short: false }), mode: 'day', from: 0.36, to: 0.70, home: 'skip1', mine: 'skip1',
      acts: { skip1: 'Skipping stones', rug1: 'Sunning on the rug', shoreD: 'Paddling her feet', pile: 'Choosing a flat stone', shoreB: 'Feeding the ducks', hub: 'Strolling' },
      lines: { skip1: ['Seven skips. Clem, write it down. In ink.', 'Watch the bounce. Watch... and it hit the boat. Sorry, boat!'], rug1: ['Sun. Grass. No homework. I could stay here a term.'], shoreD: ['The water is FREEZING. I love it. I hate it.'], pile: ['This one is perfect. It has a face. I cannot throw something with a face.'], shoreB: ['The cross duck has accepted my crumbs. It is still cross.'], hub: ['Lovely day for it.'],
        arrive: ['Lake time!'], click: ['The two boats by the dock argue all day. I have started taking sides. The red one is right.', 'Something in the lake peeked at me at dusk yesterday. It looked embarrassed.'], leave: ['Back to the dorm. Smelling of lake.'] } },
    { name: 'Hal Whitlock', role: 'Fourth-year student (fishing)', look: personLook('sl-hal', 0xe8b88e, 0x6a4a2a, 0x6a5a3a, 0xc8b890, { short: true, hat: 0x8a7a5a }), mode: 'day', from: 0.30, to: 0.60, home: 'dockEnd', mine: 'dockEnd',
      acts: { dockEnd: 'Fishing off the dock', dockMid: 'Untangling his line', shoreA: 'Digging for worms', hub: 'Carrying a bucket' },
      lines: { dockEnd: ['Shh. Fish are listening.', 'I have caught nothing. But I have caught it very patiently.', 'Something big just nudged my line. Something with a LONG neck.'], dockMid: ['Knots. Knots everywhere. The line has learned knitting.'], shoreA: ['Worms. Not glamorous. Necessary.'], hub: ['The bucket is empty. Emptiness is a kind of result.'],
        arrive: ['Rod, bait, hat. Let us fail at fishing in style.'], click: ['The plank says I caught a fish here. It says the fish caught me back. Both true.', 'The frog on the dock end at dusk is my rival. He catches more than me.'], leave: ['Not a single fish. Tremendous day.'] } },
    { name: 'Posy Fairweather', role: 'First-year student (reading)', look: personLook('sl-posy', 0xf2ceac, 0xe0b060, 0xc87aa0, 0xf4f0e0, { short: false, glasses: true }), mode: 'day', from: 0.40, to: 0.72, home: 'rug0', mine: 'rug0',
      acts: { rug0: 'Reading on the picnic rug', rug1: 'Reading on the picnic rug', shoreB: 'Watching the rowers', pile: 'Admiring the stones', hub: 'Walking with a book' },
      lines: { rug0: ['Chapter three: "On Lake Creatures, and Why They Are Shy." It is mostly blushing diagrams.', 'If I read here, the words smell of grass.'], rug1: ['Do not sit on my sandwich. Or my book. Either is a tragedy.'], shoreB: ['The rowers are going in circles. On purpose, they say.'], pile: ['These stones are very flat. I could press flowers in them.'], hub: ['Walking and reading. I have only walked into one tree.'],
        arrive: ['Picnic rug, book, lake. Perfect.'], click: ['I am reading about the lake creature. The book says "do not stare". So I am staring very politely.'], leave: ['Bookmark in. Off I go.'] } }
  ];
  function rowSheet() {          // a rowboat with a rower, two frames (oars forward / back), 30x16
    return tex(60, 16, function (g) {
      for (var f = 0; f < 2; f++) {
        var ox = f * 30; disc(g, ox + 15, 11, 12, 3, OUT); disc(g, ox + 15, 11, 11, 2, '#8a5a34'); R(g, ox + 4, 10, 22, 1, '#b88250'); R(g, ox + 5, 12, 20, 1, '#5a3420');
        R(g, ox + 13, 3, 4, 6, OUT); R(g, ox + 14, 4, 2, 5, f ? '#3f5a8a' : '#3f5a8a'); disc(g, ox + 15, 2, 2, 2, OUT); disc(g, ox + 15, 2, 1, 1, '#f2ceac');
        if (f === 0) { line(g, ox + 14, 6, ox + 3, 13, '#d8c8a0'); line(g, ox + 16, 6, ox + 27, 13, '#d8c8a0'); } else { line(g, ox + 14, 7, ox + 7, 14, '#d8c8a0'); line(g, ox + 16, 7, ox + 23, 14, '#d8c8a0'); }
      }
    });
  }
  function noodleSheet() {       // the shy lake creature: 3 frames (head only, half, peeking) 18x30
    return tex(54, 30, function (g) {
      for (var f = 0; f < 3; f++) {
        var ox = f * 18, hgt = [8, 18, 27][f], i;
        for (i = 0; i < hgt - 5; i++) { var x = ox + 8 + Math.round(Math.sin(i * 0.18) * 2); R(g, x - 2, 29 - i, 5, 1, OUT); R(g, x - 1, 29 - i, 3, 1, i % 4 ? '#5aa88a' : '#4a9a7a'); R(g, x + 1, 29 - i, 1, 1, '#b8e8c8'); }
        var hx = ox + 9, hy = 29 - hgt + 4; disc(g, hx, hy, 5, 3, OUT); disc(g, hx, hy, 4, 2, '#6ab89a'); R(g, hx + 2, hy - 1, 2, 1, OUT); R(g, hx + 2, hy - 2, 1, 1, '#ffffff'); R(g, hx - 3, hy - 4, 1, 2, '#c8a0f0'); R(g, hx - 1, hy - 5, 1, 2, '#c8a0f0');
        R(g, hx + 3, hy + 1, 2, 1, '#f08a9a');            // a blush
        R(g, ox + 2, 29, 14, 1, '#d8f4fc');
      }
    });
  }
  function frogSheet() { return tex(22, 9, function (g) { for (var f = 0; f < 2; f++) { var ox = f * 11; disc(g, ox + 5, 6, 5, 3, OUT); disc(g, ox + 5, 6, 4, 2, '#5f9f48'); disc(g, ox + 3, 3, 2, 2, OUT); disc(g, ox + 7, 3, 2, 2, OUT); R(g, ox + 3, 3, 1, 1, '#f2c44e'); R(g, ox + 7, 3, 1, 1, '#f2c44e'); if (f) disc(g, ox + 5, 7, 2, 1, '#d8e8a0'); R(g, ox + 1, 8, 2, 1, OUT); R(g, ox + 8, 8, 2, 1, OUT); } }); }
  function stoneTex() { return tex(4, 2, function (g) { R(g, 0, 0, 4, 2, OUT); R(g, 1, 0, 2, 1, '#c0c0c8'); }); }
  function rippleTex() { return tex(14, 5, function (g) { for (var a = 0; a < 6.283; a += 0.1) R(g, Math.round(7 + Math.cos(a) * 6), Math.round(2 + Math.sin(a) * 2), 1, 1, '#e8f8fc'); }); }
  function argueSheet() { return tex(14, 8, function (g) { R(g, 2, 0, 2, 5, '#f4f0e0'); R(g, 2, 6, 2, 2, '#f4f0e0'); R(g, 0, 0, 1, 8, OUT); R(g, 9, 0, 3, 1, '#f4f0e0'); R(g, 11, 1, 1, 2, '#f4f0e0'); R(g, 10, 3, 1, 2, '#f4f0e0'); R(g, 10, 6, 1, 2, '#f4f0e0'); }); }
  var NOODLE_LINES = ['The lake creature: a long, shy neck and a small head, peeking out of the water. It sees you looking and goes pink.', 'It rises very slowly, blinks once, and sinks back down as if it was never there. It was there. It knows you know.', 'The students call it the Lake Noodle. It prefers not to be called anything. It prefers not to be looked at. It is very, very polite about it.'];
  var FROG_LINES = ['A frog on the end of the dock, catching flies by lantern light. Hal says it catches more than he does. Hal is right.', 'The dock-frog puffs out its throat and says "ribbit" in a tone that suggests it is the real lifeguard.', 'It sits exactly where Hal sits by day. It is keeping his spot warm. Or cold. It is a frog.'];
  function slBuild(sc, art, T0) {
    var A = sc.A, k, G = L.G();
    addPieces(sc, art, T0);
    if (GW.RoomSeason) GW.RoomSeason.attach(sc, art, { T0: T0, water: slIce });   // v21.1: winter ices the lake's edges (the middle stays open for the rowers)
    cr0(sc, T0 + 'lamp', lampTex()); art.lamps.forEach(function (q) { A(sc.add.image(q[0], q[1] + 4, T0 + 'lamp').setOrigin(0.5, 1).setDepth(150)); });
    cr0(sc, T0 + 'row', rowSheet()); sc.frames(sc.textures.get(T0 + 'row'), 2, 30, 16);
    cr0(sc, T0 + 'noodle', noodleSheet()); sc.frames(sc.textures.get(T0 + 'noodle'), 3, 18, 30);
    cr0(sc, T0 + 'frog', frogSheet()); sc.frames(sc.textures.get(T0 + 'frog'), 2, 11, 9);
    cr0(sc, T0 + 'stone', stoneTex()); cr0(sc, T0 + 'ripple', rippleTex()); cr0(sc, T0 + 'argue', argueSheet());
    var st = sc.sl = { argue: 0, boats: [], ripples: [], skip: { t: 0 }, nood: { t: 4000, on: 0, seen: 0, sighted: false }, frog: { seen: 0, sighted: false }, glints: [] };
    [{ c: [8.8, 2.1], rx: 2.8, ry: 1.0, sp: 0.00009, ph: 0 }, { c: [10.95, 6.25], rx: 1.4, ry: 0.42, sp: 0.00015, ph: 2.0 }].forEach(function (b) { b.im = A(sc.add.image(0, 0, T0 + 'row', 'f0').setOrigin(0.5, 1).setDepth(150).setAlpha(0)); st.boats.push(b); });
    st.noodle = A(sc.add.image(art.noodleAt[0], art.noodleAt[1] + 1, T0 + 'noodle', 'f0').setOrigin(0.5, 1).setDepth(depthOf(sc, NOODLE[0], NOODLE[1])).setAlpha(0));
    st.frogIm = A(sc.add.image(art.frogAt[0], art.frogAt[1] + 1, T0 + 'frog', 'f0').setOrigin(0.5, 1).setDepth(depthOf(sc, FROG[0], FROG[1]) + 0.3).setAlpha(0));
    st.stone = A(sc.add.image(0, 0, T0 + 'stone').setOrigin(0.5, 1).setDepth(5100).setAlpha(0));
    for (k = 0; k < 6; k++) st.ripples.push({ im: A(sc.add.image(0, 0, T0 + 'ripple').setOrigin(0.5, 0.5).setDepth(140).setAlpha(0)), life: 0 });
    st.arg = art.argueAt.map(function (q) { return A(sc.add.image(q[0], q[1], T0 + 'argue').setOrigin(0.5, 1).setDepth(5150).setAlpha(0)); });
    for (k = 0; k < 14; k++) { var gx = 4.6 + Math.random() * 8, gy = 0.4 + Math.random() * 6.4; if (!isWater(gx, gy)) continue; var gq = P(gx, gy, 0), gi = A(sc.add.image(gq[0], gq[1], 'gwi-sparkle', 'f0').setDepth(120).setAlpha(0)); try { gi.setBlendMode(ADDM()); } catch (e) { /* soft */ } st.glints.push({ im: gi, ph: Math.random() * 6.28 }); }
    cr0(sc, T0 + 'moon', tex(12, 30, function (g) { for (var y = 0; y < 30; y += 2) R(g, 6 - Math.round(5 - y / 7), y, Math.round(10 - y / 3.5), 1, 'rgba(255,242,192,0.7)'); }));
    var mq = P(9.6, 0.6, 0); st.moon = A(sc.add.image(mq[0], mq[1], T0 + 'moon').setOrigin(0.5, 0).setDepth(130).setAlpha(0)); try { st.moon.setBlendMode(ADDM()); } catch (e) { /* soft */ }
    sc.dyn.push(function (ax, ay) { var n = st.noodle; if (n.alpha > 0.5 && Math.abs(ax - n.x) < 10 && ay > n.y - 30 && ay < n.y + 3) return { kind: 'static', s: { x: n.x - 10, y: n.y - 30, w: 20, h: 33, texts: NOODLE_LINES, fn: function () { L.sight('lake-noodle'); st.nood.on = Math.min(st.nood.on, 600); } } }; return null; });
    sc.dyn.push(function (ax, ay) { var f = st.frogIm; if (f.alpha > 0.5 && Math.abs(ax - f.x) < 9 && ay > f.y - 11 && ay < f.y + 3) return { kind: 'static', s: { x: f.x - 9, y: f.y - 11, w: 18, h: 14, texts: FROG_LINES, fn: function () { L.sight('dock-frog'); } } }; return null; });
    sc.dyn.push(function (ax, ay) { var s = st.stone; if (s.alpha > 0.5 && Math.abs(ax - s.x) < 7 && Math.abs(ay - s.y + 2) < 6) return { kind: 'static', s: { x: s.x - 7, y: s.y - 8, w: 14, h: 12, texts: ['Gertrude, the endless skipping stone. Skip. Skip. Skip. She has a lot of momentum and no plans to stop.'] } }; return null; });
    flySetup(sc, A, 12); rainSetup(sc, A, T0, st);
    ambOn(sc, 'lighthouse');
  }
  function slRipple(st, x, y) { var r = st.ripples.filter(function (q) { return q.life <= 0; })[0]; if (r) { r.x = x; r.y = y; r.life = 900; } }
  function slTick(sc, dt, t, time) {
    if (GW.RoomSeason) GW.RoomSeason.tick(sc, dt);
    var st = sc.sl, nk = night01(t), dusk = L.nightOf(t).dusk || 0, wet = wetNow(), k, day = inDay(t, 0.3, 0.74);
    // rowboats going round in (deliberate) circles
    st.boats.forEach(function (b) {
      b.ph += b.sp * dt; var x = b.c[0] + Math.cos(b.ph) * b.rx, y = b.c[1] + Math.sin(b.ph) * b.ry, q = P(x, y, 0), dx = -Math.sin(b.ph) * b.rx, dy = Math.cos(b.ph) * b.ry;
      b.im.setPosition(Math.round(q[0]), Math.round(q[1]) + 2); b.im.setFlipX((dx - dy) < 0); b.im.setFrame('f' + (Math.floor(time / 500) % 2)); b.im.setDepth(depthOf(sc, x, y));
      b.im.setAlpha(day ? Math.min(1, b.im.alpha + dt / 800) : Math.max(0, b.im.alpha - dt / 800));
    });
    // Gertrude the endless skipping stone: from the shore out to the far water, hop after hop, forever
    var sk = st.skip; sk.t += dt; var D = 6400, f = (sk.t % (D + 700)) / D;
    if (f <= 1) {
      var hops = 9, sx = 6.0 + (11.6 - 6.0) * f, sy = 6.9 + (0.9 - 6.9) * f, hp = (f * hops) % 1, z = Math.sin(hp * Math.PI) * (14 - f * 6), p = P(sx, sy, z);
      st.stone.setPosition(Math.round(p[0]), Math.round(p[1])); st.stone.setAlpha(f > 0.96 ? (1 - f) * 25 : 1);
      var hopN = Math.floor(f * hops); if (hopN !== sk.last) { sk.last = hopN; var rp = P(sx, sy, 0); slRipple(st, rp[0], rp[1]); }
    } else st.stone.setAlpha(0);
    st.ripples.forEach(function (r) { if (r.life <= 0) { r.im.setAlpha(0); return; } r.life -= dt; r.im.setPosition(Math.round(r.x), Math.round(r.y)); r.im.setAlpha(Math.max(0, r.life / 900) * 0.9); });
    // the shy lake creature: peeks mostly at dusk
    var nd = st.nood; nd.t -= dt;
    if (nd.t <= 0 && nd.on <= 0) { nd.on = 4200; nd.t = dusk > 0.3 ? 7000 + Math.random() * 6000 : nk > 0.6 ? 18000 + Math.random() * 10000 : 32000 + Math.random() * 16000; slRipple(st, sc.classArt.noodleAt[0], sc.classArt.noodleAt[1]); }
    if (nd.on > 0) { nd.on -= dt; var e = 4200 - nd.on, fr = e < 500 || nd.on < 500 ? 'f0' : e < 1000 || nd.on < 1000 ? 'f1' : 'f2'; st.noodle.setFrame(fr); st.noodle.setAlpha(Math.min(1, Math.min(e, nd.on) / 300)); nd.seen += dt; if (nd.seen > 3000 && !nd.sighted) { nd.sighted = true; L.sight('lake-noodle'); } }
    else st.noodle.setAlpha(0);
    // the dock-frog: out at dusk and after dark, on the end of the dock
    var fo = nk > 0.35 || dusk > 0.4; st.frogIm.setAlpha(fo ? Math.min(1, st.frogIm.alpha + dt / 600) : Math.max(0, st.frogIm.alpha - dt / 600)); st.frogIm.setFrame(Math.floor(time / 700) % 3 === 0 ? 'f1' : 'f0');
    if (st.frogIm.alpha > 0.9) { st.frog.seen += dt; if (st.frog.seen > 3000 && !st.frog.sighted) { st.frog.sighted = true; L.sight('dock-frog'); } }
    // the arguing boats
    var argOn = st.argue > 0 || (day && Math.floor(time / 1500) % 4 === 0); if (st.argue > 0) st.argue -= dt;
    st.arg.forEach(function (a, i) { a.setAlpha(argOn && (Math.floor(time / 380) % 2 === i) ? 1 : 0); });
    // sun glints by day, the moon's path by night
    st.glints.forEach(function (gl) { gl.im.setAlpha(!wet && nk < 0.5 ? Math.max(0, Math.sin(time / 400 + gl.ph)) * 0.7 * (1 - nk) : 0); });
    st.moon.setAlpha(wet ? 0 : nk * 0.8);
    flyTick(sc, dt, nk, wet); rainTick(sc, st, dt, wet);
  }

  // ================================================================== THE BOATHOUSE
  var BH = { nx: 10, ny: 8, wh: 124 }, BDOOR = { u: 92, w: 24 }, LKD = { u0: 134, u1: 158 }, OARS = { u0: 10, u1: 120 }, ROTA = { u0: 50, u1: 80 };
  var BB = {
    boat: { x0: 3.4, y0: 2.4, x1: 7.2, y1: 4.2 }, bench: { x0: 0.3, y0: 0.3, x1: 3.0, y1: 0.95 }, barrel: { x0: 7.3, y0: 0.3, x1: 7.95, y1: 0.95 },
    slip: { x0: 8.2, y0: 0, x1: 10, y1: 8 }, crates: { x0: 0.3, y0: 2.5, x1: 1.0, y1: 3.3 }, skiff: { x0: 8.65, y0: 2.6, x1: 9.55, y1: 5.6 }
  };
  var OAR_NAMES = [['SPLASHY', 'still not over the regatta of last spring'], ['GERALD', 'holds a grudge against the left side of the lake'], ['OLD KNOTTY', 'refuses to row backwards on principle'], ['PRUDENCE', 'thinks SPLASHY is showing off'], ['MR WOBBLE', 'is convinced the lake moved, not him'], ['DUCKBANE', 'once lost a race to a duck and has never recovered'], ['NUMBER SEVEN', 'is the only one without a grudge, which the others find suspicious'], ['STEADY BETTY', 'resents being called steady']];
  function bhFloor(ix, iy, x, y) {
    if (ix > BB.slip.x0) {
      var c = mix('#3a7a8a', '#1f4a5a', Math.min(1, (ix - BB.slip.x0) / 1.6)); if (hsh(Math.floor(ix * 8 + iy * 4), Math.floor(iy * 16)) < 0.07) c = mix(c, '#a8dce8', 0.4); if (ix < BB.slip.x0 + 0.06) c = '#e0f4f6';
      if (iy < 0.6) c = mix(c, '#c8ecf0', 0.25 * (1 - iy / 0.6));      // light under the lake doors
      return c;
    }
    var row = Math.floor(ix / 0.32), fr = ix / 0.32 - row, off = (row * 1.7) % 2.4, seg = Math.floor((iy + off) / 2.4);
    var c2 = ((row * 7 + seg * 3) % 3 === 0) ? '#8a6440' : ((row + seg) & 1) ? '#7e5a3a' : '#946c48';
    if (fr < 0.08) c2 = '#4a3020'; if (Math.abs(((iy + off) / 2.4) % 1) < 0.02) c2 = '#4a3020';
    if (ix > BB.slip.x0 - 0.14) c2 = '#5a3a26';
    if (ix > 3.0 && ix < 7.6 && iy > 2.0 && iy < 4.8 && hsh(Math.floor(ix * 14), Math.floor(iy * 14)) < 0.12) c2 = '#e8cc90';      // shavings under the boat
    return c2;
  }
  function bhWall(F, D, len, lit) {
    var u, v;
    for (u = 0; u < len; u++) {
      var pl = Math.floor(u / 9), base = ((pl * 5) % 3 === 0) ? '#7e5638' : (pl & 1) ? '#74503a' : '#86603e';
      for (v = 0; v < 124; v++) { var c = base; if (u % 9 === 0) c = '#3a2418'; else if (hsh(u * 3 + (lit ? 0 : 5), v) < 0.025) c = '#5a3a26'; else if ((u % 9) === 1) c = mix(base, '#ffffff', 0.08); F(u, v, 1, 1, D(c)); }
    }
    F(0, 66, len, 5, D('#5a3420')); F(0, 70, len, 1, D('#9a663e')); F(0, 117, len, 7, D('#5a3420')); F(0, 0, len, 3, D('#3a2418'));
    if (lit) {
      // oars hanging on pegs, each with a name tag
      for (var k = 0; k < 8; k++) { var ou = OARS.u0 + 4 + k * 13, col = ['#d84a3a', '#3f7a8a', '#f2c44e', '#7a4a8a', '#5fa356', '#e8e0d0', '#3f5a8a', '#c87a3a'][k];
        F(ou, 30, 2, 66, D('#c8a878')); F(ou + 1, 30, 1, 66, D('#e0c898')); F(ou - 2, 8, 6, 24, D('#3a2418')); F(ou - 1, 9, 4, 22, D('#c8a878')); F(ou - 1, 12, 4, 7, D(col)); F(ou - 1, 96, 4, 3, D('#3a2418'));
        F(ou - 3, 88, 3, 2, D('#2a2a30')); F(ou + 2, 88, 3, 2, D('#2a2a30')); F(ou - 4, 56, 10, 6, D('#3a2418')); F(ou - 3, 57, 8, 4, D('#f4e8c8')); F(ou - 2, 58, 6, 1, D('#6a4a2a')); }
      // the big lake doors over the slipway, a crack of light between them
      F(LKD.u0 - 3, 0, LKD.u1 - LKD.u0 + 6, 84, D('#3a2418'));
      for (u = LKD.u0; u < LKD.u1; u++) for (v = 0; v < 82; v++) { var c3 = (u % 6 === 0) ? '#4a3020' : '#6a4428'; if (Math.abs(u - (LKD.u0 + LKD.u1) / 2) < 1.5) c3 = '#ffe9b0'; F(u, v, 1, 1, D(c3)); }
      [14, 40, 66].forEach(function (sv) { F(LKD.u0, sv, LKD.u1 - LKD.u0, 2, D('#2a2a30')); });
      F(LKD.u0 + 1, 0, LKD.u1 - LKD.u0 - 2, 3, D('#c8ecf0'));
    } else {
      // the rowing rota board, two life rings, a lantern hook
      F(ROTA.u0, 28, ROTA.u1 - ROTA.u0, 28, D('#3a2418')); F(ROTA.u0 + 1, 29, ROTA.u1 - ROTA.u0 - 2, 26, D('#b88a58'));
      [[ROTA.u0 + 3, 32, 11, 10], [ROTA.u0 + 16, 31, 11, 12], [ROTA.u0 + 4, 44, 10, 9], [ROTA.u0 + 17, 45, 10, 8]].forEach(function (p) { F(p[0], p[1], p[2], p[3], D('#f4e8c8')); for (var tl = 2; tl < p[3] - 1; tl += 2) F(p[0] + 1, p[1] + tl, p[2] - 3, 1, D('#8a7a6a')); F(p[0] + 4, p[1] + p[3] - 2, 2, 2, D('#a8433f')); });
      [[20, 50]].forEach(function (r) { for (var a = 0; a < 6.283; a += 0.04) { var rr = 8; F(Math.round(r[0] + Math.cos(a) * rr), Math.round(r[1] + Math.sin(a) * rr), 2, 2, D(Math.floor(a / 0.785) % 2 ? '#d84a3a' : '#f4f0e0')); } F(r[0] - 1, r[1] + 9, 2, 6, D('#d8c8a0')); });
    }
  }
  function drawHull(g) {
    var B = BB.boat, ym = (B.y0 + B.y1) / 2; shadowOn(g, (B.x0 + B.x1) / 2, ym + 0.1, 62, 16);
    [B.x0 + 0.4, B.x1 - 0.5].forEach(function (x) { var a = P(x, B.y0 + 0.2, 0), b = P(x, B.y1 - 0.2, 0), t = P(x, ym, 14); line(g, a[0], a[1], t[0], t[1], '#6a4026'); line(g, b[0], b[1], t[0], t[1], '#6a4026'); line(g, a[0] + 1, a[1], t[0] + 1, t[1], '#8a5a34'); box(g, x - 0.06, B.y0 + 0.3, x + 0.06, B.y1 - 0.3, 12, 15, '#9a6a3e', '#7a4a2a', '#5a3420'); });
    var k0 = P(B.x0 + 0.05, ym, 22), k1 = P(B.x1 - 0.05, ym, 22); line(g, k0[0], k0[1] + 1, k1[0], k1[1] + 1, OUT); line(g, k0[0], k0[1], k1[0], k1[1], '#b88250'); line(g, k0[0], k0[1] - 1, k1[0], k1[1] - 1, '#d8a870');
    var stem = P(B.x1 - 0.05, ym, 44); line(g, k1[0], k1[1], stem[0], stem[1], '#b88250'); line(g, k1[0] + 1, k1[1], stem[0] + 1, stem[1], OUT);
    for (var i = 0; i < 10; i++) {                          // the ribs, with the lower planks on
      var x = B.x0 + 0.3 + i * 0.34, w = (B.y1 - B.y0) / 2 * Math.sin(Math.PI * (0.15 + 0.75 * i / 9)), h = 22;
      for (var s = -1; s <= 1; s += 2) { var pts = []; for (var j = 0; j <= 6; j++) { var a = j / 6 * Math.PI / 2; pts.push(P(x, ym + s * w * Math.sin(a), h + 18 * (1 - Math.cos(a)))); } for (j = 0; j < pts.length - 1; j++) { line(g, pts[j][0] + 1, pts[j][1], pts[j + 1][0] + 1, pts[j + 1][1], OUT); line(g, pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1], s > 0 ? '#d8a070' : '#a07048'); } }
    }
    for (var pz = 0; pz < 6; pz++) { var prev = null; for (i = 0; i <= 20; i++) { var xx = B.x0 + 0.2 + i * 0.17, ww = (B.y1 - B.y0) / 2 * Math.sin(Math.PI * (0.1 + 0.8 * i / 20)), a2 = ((pz % 3) + 1) / 7 * Math.PI / 2, q = P(xx, ym + (pz < 3 ? 1 : -1) * ww * Math.sin(a2), 22 + 18 * (1 - Math.cos(a2))); if (prev) { line(g, prev[0], prev[1], q[0], q[1], pz % 2 ? '#b88250' : '#d8a870'); line(g, prev[0], prev[1] + 1, q[0], q[1] + 1, '#9a663e'); line(g, prev[0], prev[1] + 2, q[0], q[1] + 2, pz === 2 || pz === 5 ? OUT : '#8a5a34'); } prev = q; } }
    var pt = P(5.0, B.y1 - 0.1, 0); R(g, pt[0] - 5, pt[1] - 4, 10, 3, '#8a7a6a'); R(g, pt[0] - 2, pt[1] - 6, 4, 2, '#c8a050');     // a pot of varnish
  }
  function drawWorkbench(g) {
    var B = BB.bench; table(g, B.x0, B.y0, B.x1, B.y1, 13, '#a07850', '#805a3a', '#6a4a30', '#5a3a26');
    var v = P(B.x1 - 0.3, B.y1 - 0.15, 17); R(g, v[0] - 4, v[1] - 6, 8, 6, OUT); R(g, v[0] - 3, v[1] - 5, 6, 4, '#6a6a7a'); R(g, v[0] - 1, v[1] - 8, 2, 3, '#8a8a9a');
    var pln = P(1.4, 0.6, 17); R(g, pln[0] - 6, pln[1] - 3, 12, 4, OUT); R(g, pln[0] - 5, pln[1] - 3, 10, 2, '#b88250'); R(g, pln[0] - 1, pln[1] - 6, 3, 3, '#6a4a30');
    for (var k = 0; k < 6; k++) { var sh = P(0.7 + k * 0.32, 0.75, 17); R(g, sh[0], sh[1] - 2, 3, 2, '#e8cc90'); R(g, sh[0] + 1, sh[1] - 3, 1, 1, '#f4dca8'); }
    var ln = P(0.6, 0.5, 17); R(g, ln[0] - 3, ln[1] - 9, 7, 8, OUT); R(g, ln[0] - 2, ln[1] - 8, 5, 6, '#ffe9a0'); R(g, ln[0] - 1, ln[1] - 7, 2, 3, '#fff6d0'); R(g, ln[0], ln[1] - 11, 1, 2, OUT);
  }
  function drawBarrel(g) {
    var B = BB.barrel, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2, c = P(cx, cy, 0); shadowOn(g, cx, cy + 0.05, 11, 5);
    for (var z = 0; z < 18; z++) { var w = Math.round(9 + Math.sin(z / 18 * Math.PI) * 2), q = P(cx, cy, z); R(g, q[0] - w, q[1], w * 2 + 1, 1, z === 0 ? OUT : (z % 6 < 1 ? '#3a3a44' : (z & 1 ? '#8a5a34' : '#7a4a2a'))); R(g, q[0] - w - 1, q[1], 1, 1, OUT); R(g, q[0] + w + 1, q[1], 1, 1, OUT); }
    var t = P(cx, cy, 18); disc(g, t[0], t[1], 10, 4, OUT); disc(g, t[0], t[1], 9, 3, '#3a2418');
    [-5, -1, 3, 6].forEach(function (o, i) { line(g, t[0] + o, t[1], t[0] + o * 2, t[1] - 34 - i * 3, '#c8a878'); R(g, t[0] + o * 2 - 2, t[1] - 38 - i * 3, 5, 8, ['#d84a3a', '#3f7a8a', '#f2c44e', '#5fa356'][i]); });
  }
  function drawCrates(g) {
    var B = BB.crates; shadowOn(g, 0.65, 2.9, 12, 8);
    box(g, B.x0, B.y0, B.x1, B.y1, 0, 14, '#b88a58', '#9a6a3e', '#7a4a2a'); box(g, B.x0 + 0.08, B.y0 + 0.1, B.x1 - 0.08, B.y1 - 0.2, 14, 25, '#c8986a', '#a87a4a', '#8a5a34');
    var l = P(B.x1, (B.y0 + B.y1) / 2, 7); R(g, l[0] - 6, l[1] - 2, 12, 4, '#e8d8b0'); R(g, l[0] - 5, l[1] - 1, 10, 1, OUT);
  }
  function drawSkiff(g) {
    var B = BB.skiff, xm = (B.x0 + B.x1) / 2, wx = (B.x1 - B.x0) / 2, n = 14, i, L1 = [], R1 = [];
    for (i = 0; i <= n; i++) { var f = i / n, y = B.y0 + (B.y1 - B.y0) * f, w = wx * Math.pow(Math.sin(Math.PI * (f * 0.9 + 0.05)), 0.6); L1.push([xm - w, y]); R1.push([xm + w, y]); }
    shadowOn(g, xm, (B.y0 + B.y1) / 2, 18, 22);
    var side = R1.map(function (p) { return P(p[0], p[1], 6); }).concat(R1.slice().reverse().map(function (p) { return P(p[0], p[1], 0); }));
    var side2 = L1.map(function (p) { return P(p[0], p[1], 6); }).concat(L1.slice().reverse().map(function (p) { return P(p[0], p[1], 0); }));
    poly(g, side2, '#2a5a6a'); poly(g, side, '#3f7a8a');
    poly(g, L1.map(function (p) { return P(p[0], p[1], 6); }).concat(R1.slice().reverse().map(function (p) { return P(p[0], p[1], 6); })), OUT);
    poly(g, L1.map(function (p) { return P(p[0] + 0.05, p[1], 6); }).concat(R1.slice().reverse().map(function (p) { return P(p[0] - 0.05, p[1], 6); })), '#5a3a26');
    for (i = 3; i < n - 1; i += 4) { var a = P(L1[i][0] + 0.06, L1[i][1], 5), b = P(R1[i][0] - 0.06, R1[i][1], 5); line(g, a[0], a[1], b[0], b[1], '#a07850'); }
    var nm = P(B.x1, (B.y0 + B.y1) / 2, 3); R(g, nm[0] - 5, nm[1] - 1, 10, 2, '#f4f0e0');
  }
  function bhPaint(cfg) {
    L.setGeom(BH); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({ seed: 4141, noWindow: true, door: { none: true, u0: BDOOR.u }, postsR: [], postsL: [], floorFn: bhFloor, wallPaint: bhWall, planks: ['#8a6440', '#7e5a3a', '#4a3020', '#4a3020', '#946c48'] });
    var g = K.g, gg = K.gg, art = K.art;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    art.pieces = {}; art.boxes = {};
    function bx(o) { return [o.x0, o.y0, o.x1, o.y1]; }
    var items = [
      { k: 'bench', b: [BB.bench.x0, BB.bench.y0, BB.bench.x1, BB.bench.y1 - 0.3], dep: [BB.bench.x1, BB.bench.y1], fn: drawWorkbench }, { k: 'barrel', b: bx(BB.barrel), fn: drawBarrel },
      { k: 'crates', b: bx(BB.crates), fn: drawCrates }, { k: 'boat', b: bx(BB.boat), fn: drawHull }, { k: 'skiff', b: bx(BB.skiff), fn: drawSkiff }
    ];
    items.sort(function (a, b) { return (a.b[2] + a.b[3]) - (b.b[2] + b.b[3]); });
    items.forEach(function (it) { pieceInto(art, g, it.k, it.b, it.dep || [it.b[2], it.b[3]], it.fn); });
    art.lamps = [];
    [P(5.0, 0.05, 96), P(0.05, 3.2, 96)].forEach(function (q) { halo(gg, q[0], q[1], 46, '#ffc060', 0.6); art.lamps.push(q); });
    var lw = P(0.6, 0.5, 26); halo(gg, lw[0], lw[1], 20, '#ffc060', 0.5);
    var dl = P((LKD.u0 + LKD.u1) / 32, 0.05, 30); halo(gg, dl[0], dl[1], 30, '#fff0c0', 0.25);
    // ---- the egg: the named oars
    var orr = wallRect('R', OARS.u0, OARS.u1, 6, 100);
    art.eggs['boathouse-oar-names'] = { sx: orr.x + orr.w - 6, sy: orr.y + 6 };
    add({ x: orr.x, y: orr.y, w: orr.w, h: orr.h, egg: 'boathouse-oar-names', text: function (sc) { var o = OAR_NAMES[Math.floor(Math.random() * OAR_NAMES.length)]; return 'Eight oars on their pegs, each with a name tag in Osric\'s careful letters. Every oar has a name, and every oar has a grudge. This one is ' + o[0] + ', who ' + o[1] + '. Osric says you never put two grudges in the same boat.'; } });
    // ---- the rest of the clickables
    var hb = rect3(BB.boat.x0, BB.boat.y0, BB.boat.x1, BB.boat.y1, 0, 44, 2), wb = rect3(BB.bench.x0, BB.bench.y0, BB.bench.x1, BB.bench.y1, 0, 26, 2), br = rect3(BB.barrel.x0, BB.barrel.y0, BB.barrel.x1, BB.barrel.y1, 0, 56, 2), cs = rect3(BB.crates.x0, BB.crates.y0, BB.crates.x1, BB.crates.y1, 0, 26, 2), sk = rect3(BB.skiff.x0, BB.skiff.y0, BB.skiff.x1, BB.skiff.y1, 0, 8, 2);
    add({ x: hb.x, y: hb.y + 6, w: hb.w, h: hb.h - 6, texts: ['A boat half-built on trestles: the keel, the ribs, three planks a side. Chalked on the keel: "THE PATIENCE. LAUNCH DATE: WHEN SHE\'S READY."', 'Osric has been building this boat for eleven years. He says boats, like cheese and students, cannot be rushed.'] });
    add({ x: wb.x, y: wb.y + 6, w: wb.w, h: wb.h - 6, texts: ['The workbench: a vice, a plane, a lantern and a drift of curly wood shavings. A note: "SHAVINGS ARE NOT CONFETTI. (THEY ARE A BIT CONFETTI.)"', 'A tin of varnish labelled "FOR BOATS. NOT FOR EYEBROWS. AGAIN."'] });
    add({ x: br.x, y: br.y, w: br.w, h: br.h, texts: ['A barrel full of spare oars, painted blades up, like a bunch of very wooden flowers.', 'The spare oars. They have no names yet. They are hoping.'] });
    add({ x: cs.x, y: cs.y, w: cs.w, h: cs.h, texts: ['Crates stencilled "OAR PARTS - FRAGILE (EMOTIONALLY)".', 'A crate of rowlocks. They clink when you walk past, like very small applause.'] });
    add({ x: sk.x, y: sk.y, w: sk.w, h: sk.h, texts: ['A finished rowboat floating in the slip, painted teal. Her name is "DRY SOCKS". She has never once lived up to it.', 'The slipway water laps quietly. The big doors open on to the lake when the rota says so.'] });
    var ld = wallRect('R', LKD.u0, LKD.u1, 0, 82);
    add({ x: ld.x, y: ld.y, w: ld.w, h: ld.h, texts: ['The great lake doors, barred for now. Daylight squeezes through the crack between them, along with one curious duck.', 'Scratched on the door: "HIGH WATER, SPRING TERM" with a line at knee height, and "HIGHER WATER, SUMMER (DON\'T ASK)" at the ceiling.'] });
    var ro = wallRect('L', ROTA.u0, ROTA.u1, 28, 56);
    add({ x: ro.x, y: ro.y, w: ro.w, h: ro.h, texts: ['The rowing rota: "MONDAY - FOURTH YEARS. TUESDAY - FIFTH YEARS. WEDNESDAY - THE LAKE CREATURE (IT ASKED NICELY)."', 'A notice: "LOST: ONE OAR, ANSWERS TO DUCKBANE. IF FOUND, DO NOT MENTION DUCKS."'] });
    wallDoorStatic(art, BDOOR.u, BDOOR.w, 'lake-door', 'student-lake', 'The door back out to the Student Lake.');
    plaqueAt(g, ['LAKE'], 'L', BDOOR.u + BDOOR.w / 2, 56);
    art.lampSprites = art.lamps;
    L.finishKit(K); cfg.art = art; return art;
  }
  function bhOverlays(cfg) {
    var G = L.G(), NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    ['day', 'dusk', 'night'].forEach(function (kd) {              // only the crack between the lake doors changes with the time of day
      var Z = mk(G.RW, G.RH), w = mk(G.NX * 16, WH), mid = Math.round((LKD.u0 + LKD.u1) / 2);
      R(w.g, mid - 1, WH - 82, 3, 82, kd === 'night' ? '#3a4a7a' : kd === 'dusk' ? '#f6b07a' : '#fff0c0'); shearInto(Z, w.c, false); out[kd] = Z.c;
    });
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = BDOOR.u, ow = BDOOR.w;
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#bfe2fa'); R(dw.g, hu + 2, WH - 20, ow - 4, 8, '#4f9fd0'); R(dw.g, hu + 2, WH - 12, ow - 4, 10, '#d6c08a');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(8.2, 0, 80), P(8.9, 0, 80), P(8.6, 5, 0), P(8.0, 5, 0)], 'rgba(255,244,210,0.16)'); out.shaft = S2.c;
    return out;
  }
  var BHS = {
    door: { x: 0.7, y: 6.5, face: 'left' }, entry: { x: 1.9, y: 6.35 }, hub: { x: 3.6, y: 5.7, face: 'down', anim: 'idle', wait: [2500, 4000] },
    boatN: { x: 5.3, y: 1.95, face: 'right', anim: 'reach', wait: [7000, 11000] }, boatS: { x: 5.3, y: 4.7, face: 'right', anim: 'reach', wait: [7000, 11000] },
    boatE: { x: 7.65, y: 3.3, face: 'left', anim: 'reach', wait: [6000, 9000] }, boatW: { x: 2.95, y: 3.3, face: 'right', anim: 'reach', wait: [6000, 9000] },
    bench0: { x: 1.4, y: 1.45, face: 'right', anim: 'reach', wait: [6000, 9000] }, bench1: { x: 2.4, y: 1.45, face: 'right', anim: 'brew', wait: [8000, 12000] },
    barrel0: { x: 6.9, y: 1.45, face: 'right', anim: 'reach', wait: [3500, 5500] }, rota: { x: 0.75, y: 4.1, face: 'left', anim: 'read', wait: [4500, 7000] },
    slipEdge: { x: 7.7, y: 6.3, face: 'right', anim: 'idle', wait: [4000, 6000] }
  };
  var BHS_EDGES = { door: ['entry'], entry: ['door', 'hub'], hub: ['entry'] };
  var BH_PEOPLE = [
    { name: 'Osric Plank', role: 'Boatwright', look: personLook('bh-osric', 0xdcae86, 0xd8d4cc, 0x5a4a3a, 0x8a7a5a, { apron: 0xb8a070, hat: 0x4a3a30 }), mode: 'day', indoor: true, from: 0.24, to: 0.70, home: 'boatN', mine: 'boatN',
      acts: { boatN: 'Fitting a plank on the Patience', boatS: 'Fitting a plank on the Patience', boatE: 'Shaping the bow', boatW: 'Checking the keel', bench0: 'Planing an oar', barrel0: 'Sorting spare oars', rota: 'Updating the rowing rota', slipEdge: 'Checking on Dry Socks', hub: 'Pottering' },
      lines: { boatN: ['One plank a week. She will be ready when she is ready.', 'Eleven years. Some boats are built. Some are grown, slowly.'], boatS: ['Steam the plank, bend the plank, thank the plank.'], boatE: ['A good bow cuts the water. A bad bow apologises to it.'], boatW: ['Keel is true. Truer than most things.'], bench0: ['Every oar gets a name. Every name gets a grudge. That is just wood for you.'], barrel0: ['No names yet, you lot. Earn them.'], rota: ['Wednesday: the lake creature. It asked very nicely. In bubbles.'], slipEdge: ['Dry Socks. Not once. Not a single dry sock.'], hub: ['Mind the shavings. They get everywhere. I found one in my tea in 1982.'],
        arrive: ['Morning, oars. Morning, boat. Morning, duck.'], click: ['Osric Plank, boatwright. I built every boat on that lake, and I named every oar.', 'Never put SPLASHY and PRUDENCE in the same boat. Never. You will go in circles.'], leave: ['Lantern out. Goodnight, Patience. One more plank tomorrow.'] } },
    { name: 'Juniper Tallow', role: 'First-year student (helping out)', look: personLook('bh-juniper', 0xf2ceac, 0xa8433f, 0x5a7a9a, 0xe8e0d0, { short: true }), mode: 'day', indoor: true, from: 0.42, to: 0.62, home: 'bench1', mine: 'bench1',
      acts: { bench1: 'Sanding an oar', barrel0: 'Counting spare oars', boatW: 'Holding a plank very still', slipEdge: 'Looking at Dry Socks', rota: 'Reading the rota', hub: 'Sweeping shavings' },
      lines: { bench1: ['Sand with the grain. The grain is very particular.', 'This oar is called Number Seven. It has no grudge. The others find that suspicious.'], barrel0: ['Fourteen spare oars. Fifteen? One is hiding.'], boatW: ['Holding. Still. Very still. Is it nailed yet?'], slipEdge: ['Dry Socks is my favourite. She is very honest about being wet.'], rota: ['Wednesday... the lake creature? I thought that was a joke. It is not a joke.'], hub: ['Sweep, sweep. The shavings come back. They always come back.'],
        arrive: ['Reporting for sanding!'], click: ['Mr Plank lets me help if I do not touch the varnish. I touched the varnish once. Once.'], leave: ['Bye, Mr Plank! Bye, Patience! Bye, Number Seven!'] } }
  ];
  function bhBuild(sc, art, T0) {
    var A = sc.A;
    addPieces(sc, art, T0);
    cr0(sc, T0 + 'lamp', lampTex()); art.lamps.forEach(function (q) { A(sc.add.image(q[0], q[1] + 4, T0 + 'lamp').setOrigin(0.5, 1).setDepth(104)); });
    var st = sc.bh = { ripples: [] };
    cr0(sc, T0 + 'ripple', rippleTex());
    for (var k = 0; k < 4; k++) st.ripples.push({ im: A(sc.add.image(0, 0, T0 + 'ripple').setOrigin(0.5, 0.5).setDepth(108).setAlpha(0)), life: Math.random() * 2000, x: 0, y: 0 });
    ambOn(sc, 'boatwright');
  }
  function bhTick(sc, dt, t, time) {
    sc.bh.ripples.forEach(function (r) { r.life -= dt; if (r.life <= 0) { var q = P(8.5 + Math.random() * 1.3, 0.5 + Math.random() * 7, 0); r.x = q[0]; r.y = q[1]; r.life = 1800 + Math.random() * 1200; } r.im.setPosition(Math.round(r.x), Math.round(r.y)); r.im.setAlpha(Math.min(1, r.life / 900) * 0.6); });
  }

  // ================================================================== registering the rooms
  var PG_CFG = { key: 'practice-grounds', title: 'The Practice Grounds', sub: 'Bow first. Hex second. Apologise third', subClosed: 'Empty lawn, fireflies, and someone practising in secret' };
  var SL_CFG = { key: 'student-lake', title: 'The Student Lake', sub: 'Swim at your own risk. Row at everyone else\'s', subClosed: 'Dock lanterns, a frog, and something shy in the water' };
  var BH_CFG = { key: 'boathouse', title: 'The Boathouse', sub: 'Every oar has a name, and every name has a grudge', subClosed: 'The lantern is out. The oars are holding grudges in the dark' };
  var PG_WALK = makeWalk(PGS, PGS_EDGES, { nx: PG.nx, ny: PG.ny, blocks: [PB.rack, PB.bench, PB.t0, PB.t1, PB.t2, PB.dummy, PB.post, PB.board, PB.bales], seats: { seat0: [1.45, 2.5], seat1: [1.45, 3.9] }, seatRe: /^seat/ });
  var SL_WALK = makeWalk(SLS, SLS_EDGES, { nx: SL.nx, ny: SL.ny, blocks: WATER.concat([LB.chair, LB.stones, LB.boatN, LB.boatS, LB.postN, LB.postS]), seats: { chair: [4.77, 8.55] }, seatRe: /^chair/ });
  var BH_WALK = makeWalk(BHS, BHS_EDGES, { nx: BH.nx, ny: BH.ny, blocks: [BB.boat, BB.bench, BB.barrel, BB.slip, BB.crates], seats: {}, seatRe: /^$/ });
  GW.Grounds = { walks: { 'practice-grounds': PG_WALK, 'student-lake': SL_WALK, boathouse: BH_WALK }, spots: { 'practice-grounds': PGS, 'student-lake': SLS, boathouse: BHS } };   // (for the review harness)
  (function reg() {
    function room(CFG, geom, paint, ovl, build, tick, W, PEOPLE, T0, win) {
      var mine = PEOPLE.map(function (s) { return s.mine; }).filter(Boolean);
      GW.Interior.addRoom({
        key: CFG.key, geom: geom, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 }, zonePoly: function () { return null; },
        title: CFG.title, sub: CFG.sub, subClosed: CFG.subClosed,
        paint: function () { return paint(CFG); }, overlays: function () { return ovl(CFG); }, closed: function () { return false; },
        windowLine: function () { return win; },
        build: function (sc, art) { sc.classArt = art; build(sc, art, T0); },
        tick: function (sc, dt, t, time) { sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff(); walkTick(sc, W, dt, t); tick(sc, dt, t, time); },
        people: PEOPLE.map(function (s) { return mkPerson(s, W.spots, W.edges, mine); })
      });
    }
    room(PG_CFG, PG, pgPaint, pgOverlays, pgBuild, pgTick, PG_WALK, PG_PEOPLE, 'gwi-pgrounds-', 'No window. Just sky, hedge, and the occasional practice spark going the wrong way.');
    room(SL_CFG, SL, slPaint, slOverlays, slBuild, slTick, SL_WALK, SL_PEOPLE, 'gwi-slake-', 'No window. The whole lake is the view, and the lake is looking back, shyly.');
    room(BH_CFG, BH, bhPaint, bhOverlays, bhBuild, bhTick, BH_WALK, BH_PEOPLE, 'gwi-bhouse-', 'No window. Just a crack of light between the lake doors, and one nosy duck.');
  })();
  GW.Interior.EGGS.push(
    { id: 'grounds-bowing-dummy', room: 'practice-grounds', label: 'A straw training dummy on the Practice Grounds that bows politely before every duel. Please bow back. He has standards.' },
    { id: 'grounds-boomerang-spell', room: 'practice-grounds', label: 'A practice spell on the Practice Grounds that always comes back. It has been thrown away four hundred times.' },
    { id: 'grounds-coach-whistle', room: 'practice-grounds', label: 'Coach Thump\'s spare whistle. It does not summon students. It summons seven pigeons, ready for drills.' },
    { id: 'lake-endless-skip', room: 'student-lake', label: 'Gertrude, a skipping stone on the Student Lake. Thrown on Tuesday. Still skipping.' },
    { id: 'lake-rowboat-row', room: 'student-lake', label: 'Two rowboats moored either side of the dock, arguing about whose side of the lake it is.' },
    { id: 'boathouse-oar-names', room: 'boathouse', label: 'The oars in the Boathouse: every one has a name, and every name has a grudge.' }
  );

})();
