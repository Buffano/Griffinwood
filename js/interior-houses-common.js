/* Griffinwood Village - js/interior-houses-common.js (v18)
 * Four house common rooms, one per house, each reached from the Great Staircase (v18.1) and leading up to that house's dormitory (house-ember / -tidewing / -thornfox / -starmoth
 * call GW.Interior.go('common-ember') etc.) and each with a DORM door back to the matching bedroom. All are noZone rooms (GW.Interior.addRoom), 11 x 9 cells.
 *  - 'common-ember'    Ember Hart: a stone hearth with a roaring fire, red pouffes, a big study table, a Snap table. Eggs: 'common-ember-toast-plate', 'common-ember-toast-clock'.
 *  - 'common-tidewing' Tidewing: a blue-green hearth, wave cushions, tide charts, knots-and-crosses. Eggs: 'common-tidewing-conch', 'common-tidewing-tide-chart'.
 *  - 'common-thornfox' Thornfox: a hearth in a hollow tree, moss cushions, puzzles, riddle-draughts. Eggs: 'common-thornfox-acorn-jar', 'common-thornfox-wanted-biscuit'.
 *  - 'common-starmoth' Starmoth: a violet starfire, star cushions, charts, constellation-draughts, an always-night window. Eggs: 'common-starmoth-star-jar', 'common-starmoth-orrery'.
 * Four students per house are always about (the two who sleep in the dormitory plus two more), walking with the v16/v17 collision-aware grid
 * (A* around the furniture, give-way, reservation of spots) and the v17 door keep-clear zones. Day / dusk / night window variants.
 * Eggs register themselves into GW.Interior.EGGS. Audio (optional): the 'bedroom' ambience. All art, characters and jokes are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 11, ny: 9, wh: 112 }, DOOR = { u: 104, w: 24 }, DDOOR = { u: 5, w: 20 };   // v18.1: DOOR = the way out to the Great Staircase (left wall); DDOOR = the door up to the dormitory (right wall)
  var CREAM = '#f6ecd8', CREAMD = '#d8ccb0';

  // ------------------------------------------------------------------ small helpers (same shapes as interior-bedroom.js, kept local so this file stands alone)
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

  // ------------------------------------------------------------------ little sprites (frames side by side, drawn flat)
  function cv(w, h) { return mk(w, h); }
  function cloneSpots(src, acts) { var o = {}, k; for (k in src) { o[k] = { x: src[k].x, y: src[k].y, face: src[k].face, anim: src[k].anim, z: src[k].z, wait: src[k].wait, act: acts[k] }; } return o; }
  function cloneEdges(src) { var o = {}, k; for (k in src) o[k] = src[k].slice(); return o; }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function wFree(W, x, y, m) {
    if (x < 0.3 || y < 0.3 || x > GEOM.nx - 0.3 || y > GEOM.ny - 0.3) return false;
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
  function makeWalk(short, SP, EDG) {
    var W = { blocks: WALK_DEF[short].blocks, seats: WALK_DEF[short].seats, spots: {}, edges: {}, named: {} }, k, i, j;
    for (k in SP) { W.spots[k] = SP[k]; W.named[k] = 1; W.edges[k] = []; }
    function link(a, b) { if (W.edges[a].indexOf(b) < 0) W.edges[a].push(b); if (W.edges[b].indexOf(a) < 0) W.edges[b].push(a); }
    var NX = Math.round(GEOM.nx / WSTEP), NY = Math.round(GEOM.ny / WSTEP), grid = [];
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
  function wReplan(W, sc, v, tgt) {        // a fresh plan to tgt from where the walker REALLY is (v.at may be a stale node behind them)
    var cur = W.spots[v.at], obs = wObs(sc, v);
    if (cur && Math.hypot(v.x - cur.x, v.y - cur.y) <= 0.12) return wPlan(W, v.at, tgt, obs) || wPlan(W, v.at, tgt, null);
    var bn = null, bd = 9, gk;
    for (gk in W.spots) { if (!/^g/.test(gk)) continue; var gq = W.spots[gk], gd = Math.hypot(gq.x - v.x, gq.y - v.y); if (gd < bd && gd < 1.0 && wSeg(W, v.x, v.y, gq.x, gq.y)) { bd = gd; bn = gk; } }
    if (!bn) return null;
    return [bn].concat(wPlan(W, bn, tgt, obs) || wPlan(W, bn, tgt, null) || []);
  }
  function walkTick(sc, W, dt, t) {
    if (!sc.people) return;
    sc.people.forEach(function (v, idx) {
      if (v.away) { v._held = null; v._target = null; return; }
      // 0) safety net: nobody ever stands inside furniture (seats excepted) - ease them out to the nearest edge
      if (wVisible(v) && !/^stool/.test(v.at || '') && !/^stool/.test((v.path && v.path[0]) || '')) {
        for (var bi0 = 0; bi0 < W.blocks.length; bi0++) { var bb = W.blocks[bi0];
          if (v.x > bb.x0 - 0.02 && v.x < bb.x1 + 0.02 && v.y > bb.y0 - 0.02 && v.y < bb.y1 + 0.02) {
            var dl = v.x - bb.x0, dr = bb.x1 - v.x, du = v.y - bb.y0, dd = bb.y1 - v.y, m0 = Math.min(dl, dr, du, dd);
            var st = Math.min(0.06, m0 + 0.04);
            if (m0 === dl) v.x -= st; else if (m0 === dr) v.x += st; else if (m0 === du) v.y -= st; else v.y += st;
          } }
      }
      // 0a) v18: standing at a seat's approach node but not on it (an errand was given up half-way out of the seat): ease them onto the node
      if (wVisible(v) && /~$/.test(v.at || '') && !v.path.length && !v._held && W.spots[v.at]) {
        var an0 = W.spots[v.at], ad = Math.hypot(an0.x - v.x, an0.y - v.y);
        if (ad > 0.02) { var as = Math.min(0.05, ad); v.x += (an0.x - v.x) / ad * as; v.y += (an0.y - v.y) / ad * as; }
      }
      // 0b) personal space: if two people drift closer than ~0.5 cells, ease the walker away from the other (only onto free floor)
      if (wVisible(v) && v.alpha > 0.95) sc.people.forEach(function (u) {
        if (u === v || !wVisible(u) || u.alpha < 0.95) return;
        var ddx = v.x - u.x, ddy = v.y - u.y, dd0 = Math.hypot(ddx, ddy);
        if (dd0 >= 0.5 || (wStill(v) && !wStill(u))) return;
        if (dd0 < 0.001) { ddx = 1; ddy = 0; dd0 = 1; }
        var push = Math.min(0.05, 0.52 - dd0) * (wStill(u) || !wStill(v) ? 1 : 0.5), nx = v.x + ddx / dd0 * push, ny = v.y + ddy / dd0 * push;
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
        if (!atTarget) { var rp = wReplan(W, sc, v, tgt); if (rp && rp.length) { var keep = v.path; v.path = rp; var nb = wBlocker(sc, v, rp); v.path = keep; if (!nb) { wGo(v, rp); return; } } }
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

  // ------------------------------------------------------------------ the four houses' common rooms: config
  var CREST = {
    ember: ['...#....', '..##.#..', '..####..', '.######.', '.######.', '.##..##.', '..####..', '...##...'],
    tidewing: ['......##', '....####', '..######', '.#######', '########', '........', '.##..##.', '#..##..#'],
    thornfox: ['#......#', '##....##', '###..###', '########', '.######.', '..####..', '...##...', '........'],
    starmoth: ['#......#', '##....##', '###..###', '.######.', '..####..', '.######.', '##.##.##', '#..##..#']
  };
  function hx(c) { return parseInt(c.slice(1), 16); }
  function lk(key, skin, hair, h, kerchief, glasses) {
    return L.prep({ key: key, skin: skin, hair: hair, dress: hx(h.c), shawl: hx(h.t), apron: null, shoe: 0x3a2a30, hat: hx(h.d), kerchief: !!kerchief, short: !kerchief, glasses: !!glasses, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  }
  function ovalRug(c1, c2, c3, c4) {
    return function (ix, iy) {
      var d = Math.pow((ix - 5.6) / 2.7, 2) + Math.pow((iy - 5.5) / 1.7, 2); if (d > 1) return null; if (d > 0.88) return c1; if (d > 0.78) return c2;
      return ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) ? c3 : c4;
    };
  }
  var HOUSES = [
    {
      short: 'ember', key: 'common-ember', home: 'house-ember', name: 'EMBER HART', c: '#b8343c', d: '#7c2030', t: GOLD, seed: 6101, frame: '#8a7a6a',
      title: 'Ember Hart Common Room', sub: 'Pouffes, toast and a fire that never asks to be fed', subClosed: 'Quiet. The fire ticks',
      planks: ['#c88a5a', '#a8683c', '#7a4a2a', '#5a321e', '#dca472'], plaster: [['#f8e6c8', '#efd4ae', '#dcba90'], ['#dcc29c', '#ccaa80', '#b49068']],
      wains: { base: '#3e1a22', panel: '#7c2030', hi: '#b8343c', lo: '#2a1018', rail: '#d8b060', mid: '#5a1828' },
      rug: ovalRug('#e8c060', '#5a1018', '#9a2430', '#8a1c2a'),
      stone: ['#9a8a78', '#b0a08a', '#7a6a58'], trim: GOLD, flame: ['#e8582a', '#ffb030', '#fff0a0'], glowCol: '#ff9a40', table: ['#c89a64', '#9a6a3a', '#7a4a2a'], cush: '#b8343c',
      scene: 'lawn', sky: { day: ['#e8f4ff', '#7ab8ec'], dusk: ['#f0a070', '#6a4a9a'], night: ['#1a1a40', '#2a2a60'] }, shaft: 'rgba(255,226,160,0.30)',
      win: ['The academy lawn and the fountain beyond, sleepy in the light. A first-year is walking backwards across it for a reason she would like to keep private.', 'The lawn under the moon, one lantern lit at the far gate. Somebody is out there carrying a cake they were not given.'],
      students: [
        { name: 'Rowan Ash', look: lk('stu2', 0xf2ceac, 0xc25a2c, { c: '#b8343c', d: '#7c2030', t: GOLD }, false), home: 'stoolA0', click: ['Common room rules: no wet socks on the pouffes. Wet socks on the fire are a separate rule.'], arrive: ['Is the toast ready? Is the toast ever not ready?'] },
        { name: 'Cobb Harrow', look: lk('stu5', 0xf9d8b6, 0x7a3e22, { c: '#b8343c', d: '#7c2030', t: GOLD }, false), home: 'stoolF0', click: ['I live by the fire. Not literally. The fire has asked me to stop saying that.'], arrive: ['Pouffe. Fire. Perfect.'] },
        { name: 'Juniper Tuck', look: lk('cm-em-2', 0xdcae86, 0x2a1810, { c: '#b8343c', d: '#7c2030', t: GOLD }, true), home: 'stoolB0', click: ['I am a first-year. The pouffe by the fire is for fifth-years. I am sitting on it anyway. Shh.'], arrive: ['Hello! Please do not tell anyone about the pouffe.'] },
        { name: 'Ottoline Brand', look: lk('cm-em-3', 0xc8946a, 0x1c1018, { c: '#b8343c', d: '#7c2030', t: GOLD }, false, true), home: 'shelf', click: ['This shelf is organised by how warm the book feels. It is the only system that works.'], arrive: ['I am looking for a very specific book. It is warm.'] }
      ],
      acts: { fire: 'Toasting something at the hearth', stoolF0: 'Sprawled on a pouffe by the fire', stoolF1: 'Sprawled on a pouffe by the fire', stoolA0: 'Doing homework at the big table', stoolA1: 'Doing homework at the big table', stoolAN: 'Doing homework at the big table', stoolB0: 'Playing Snap', stoolB1: 'Playing Snap', shelf: 'Browsing the bookshelf', win: 'Watching the lawn', chat: 'Chatting by the rug', rug: 'Reading on the rug' },
      lines: {
        fire: ['The fire is precisely as warm as it was this morning. I checked.', 'Four slices of toast, all gold. Do not ask how.'],
        pouf: ['Best seat in the school. Do not tell Thornfox.', 'I have been sitting here since breakfast. The pouffe has learned my shape.'],
        desk: ['Homework. In a house this warm it mostly does itself, by melting.', '"Describe the dragon." I have described it as warm. Is that enough?'],
        cards: ['Snap! No, I said it first. The cards agree with me.', 'This deck is missing the Knave of Embers. He is probably toasting something.'],
        shelf: ['A book on dragons. The dragon on the cover is yawning.', 'Someone has shelved a sock under Biography. It fits.'],
        win: ['The courtyard looks so calm. It is not. A goose is losing an argument.'],
        chat: ['They say the fire is older than the Hall. They say a lot of things by the fire.'], rug: ['Reading on the rug. It is warm. It has seen things.']
      }
    },
    {
      short: 'tidewing', key: 'common-tidewing', home: 'house-tidewing', name: 'TIDEWING', c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0', seed: 6202, frame: '#b8a890',
      title: 'Tidewing Common Room', sub: 'Driftwood, rope and a hearth that smells faintly of the sea', subClosed: 'Quiet. Something drips, rhythmically',
      planks: ['#a0b4b8', '#86a0a8', '#68808a', '#4a6068', '#b8ccd0'], plaster: [['#e0eef0', '#cfe2e4', '#b4cdd0'], ['#a8c0c4', '#98b2b6', '#7e9aa0']],
      wains: { base: '#14284a', panel: '#2f6fa8', hi: '#5a9ad0', lo: '#0e1c36', rail: '#a8e0e0', mid: '#244e80' },
      rug: ovalRug('#a8e0e0', '#1e4878', '#3a86c0', '#2a70a8'),
      stone: ['#8aa6b0', '#a8c2ca', '#68828c'], trim: '#a8e0e0', flame: ['#2a9ab0', '#5ae0d0', '#d8fff4'], glowCol: '#5ad8d0', table: ['#c8b898', '#9a8868', '#7a6a4a'], cush: '#2f6fa8',
      scene: 'sea', sky: { day: ['#e8f4ff', '#8ac4ee'], dusk: ['#f6b080', '#6a5aa0'], night: ['#142040', '#243a68'] }, shaft: 'rgba(170,236,240,0.30)',
      win: ['The harbour glitters past the academy roofs. A sail is making slow, confident progress in a direction nobody asked it to.', 'A silver path across the water and one lantern boat that has lost its way. A gull is awake, and cross about it.'],
      students: [
        { name: 'Pip Marrow', look: lk('stu0', 0xf6d2b0, 0x3a2a24, { c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0' }, false), home: 'stoolA0', click: ['Welcome to the common room. Mind the gull. Do not mind the damp.'], arrive: ['Home. Swing. Snack.'] },
        { name: 'Mira Fenn', look: lk('stu4', 0xb97c52, 0x2a2030, { c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0' }, true), home: 'stoolF1', click: ['The hearth burns blue here. Nobody knows why. We have stopped asking and started toasting.'], arrive: ['Is that a tide in the corner? It is. Hello, tide.'] },
        { name: 'Dov Salt', look: lk('cm-tw-2', 0xe8c4a0, 0x8a6a3a, { c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0' }, false), home: 'stoolB1', click: ['I am on my forty-first game of knots-and-crosses. The knots are winning.'], arrive: ['Ahoy. Habit. Sorry.'] },
        { name: 'Hettie Brine', look: lk('cm-tw-3', 0xf2ceac, 0xb8502a, { c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0' }, true), home: 'rug', click: ['I read on the rug because the rug is the only dry sea we have.'], arrive: ['Is it high tide or low tide? ...Either. Good.'] }
      ],
      acts: { fire: 'Warming up at the blue hearth', stoolF0: 'Lounging on a floor cushion', stoolF1: 'Lounging on a floor cushion', stoolA0: 'Charting tides at the big table', stoolA1: 'Charting tides at the big table', stoolAN: 'Charting tides at the big table', stoolB0: 'Playing knots-and-crosses', stoolB1: 'Playing knots-and-crosses', shelf: 'Browsing the bookshelf', win: 'Watching the harbour', chat: 'Chatting by the rug', rug: 'Reading on the rug' },
      lines: {
        fire: ['The fire is blue. It also sounds, very faintly, like a shell.', 'Warm as a bath, calm as a harbour. Do not tell Ember Hart.'],
        pouf: ['This cushion is a very patient wave.', 'I am lying on a cushion that looks like the sea. It does not make me seasick. Yet.'],
        desk: ['Tide tables. Nobody can tell me which tide.', 'I am charting the room. It is also moving, gently.'],
        cards: ['Three knots in a row! ...Oh. That was a tangle.', 'The game board is a net. It has opinions about being pinned.'],
        shelf: ['A book called "Wet Books and How to Love Them". Ironic.', 'There is a shell in the bookshelf. It has been checked out four times by itself.'],
        win: ['A gull is staring at me through the glass. It has been staring for a week.'],
        chat: ['Ember Hart have a hearth. We have a gull. I think we won.'], rug: ['Reading on the rug. The waves have waves.']
      }
    },
    {
      short: 'thornfox', key: 'common-thornfox', home: 'house-thornfox', name: 'THORNFOX', c: '#3f7a3a', d: '#28502a', t: '#d8964a', seed: 6303, frame: '#8a7a42',
      title: 'Thornfox Common Room', sub: 'A hearth in a hollow tree, and a table of unfinished puzzles', subClosed: 'Quiet. Something rustles in the bramble',
      planks: ['#8a7a42', '#74663a', '#564a28', '#463c20', '#9c8c52'], plaster: [['#dfe6c0', '#cfd9aa', '#b2c08c'], ['#aab88c', '#9aa87c', '#7e9068']],
      wains: { base: '#2c3e22', panel: '#46602e', hi: '#6a8a48', lo: '#1e2c18', rail: '#d8964a', mid: '#3a5028' },
      rug: ovalRug('#d8964a', '#28502a', '#3f7a3a', '#4a8a42'),
      stone: ['#6a4a2a', '#8a6238', '#4a3018'], bark: true, trim: '#d8964a', flame: ['#e07a2a', '#f2b040', '#fff0b0'], glowCol: '#ffb050', table: ['#b88a58', '#8a6238', '#6a4a2a'], cush: '#3f7a3a',
      scene: 'wood', sky: { day: ['#eef6ff', '#9ad0a8'], dusk: ['#f0a878', '#6a5a8a'], night: ['#162038', '#26385a'] }, shaft: 'rgba(255,230,160,0.28)',
      win: ['A green hill and a hedge, and a fox sitting very still on top. It is probably the house mascot. It is looking this way. It knows.', 'Moonlit hedges and fireflies, one of them wearing what looks like a tiny scarf. The fox has gone to bed. Probably.'],
      students: [
        { name: 'Tibbs Underhay', look: lk('dorm-thornfox0', 0xe4b68e, 0xf2c452, { c: '#3f7a3a', d: '#28502a', t: '#d8964a' }, false, false), home: 'stoolA0', click: ['Every puzzle on this table has been solved once and then un-solved by someone clever.'], arrive: ['Back. Did anyone finish the puzzle? Please say no.'] },
        { name: 'Bea Thistle', look: lk('dorm-thornfox1', 0xdba474, 0xd8d8e4, { c: '#3f7a3a', d: '#28502a', t: '#d8964a' }, true, false), home: 'stoolF0', click: ['The hearth is a hollow tree. It does not mind. It says it was going to be firewood anyway.'], arrive: ['I vote we do not tell the Headmistress about the carrot.'] },
        { name: 'Moss Pennywhistle', look: lk('cm-tf-2', 0xf9d8b6, 0x7a3e22, { c: '#3f7a3a', d: '#28502a', t: '#d8964a' }, false, true), home: 'stoolB1', click: ['I am winning at riddle-draughts. I have no idea why. The pieces keep going in the wrong direction on purpose.'], arrive: ['Riddle: what has four legs and cannot sit? ...A table. Hello.'] },
        { name: 'Fenny Rook', look: lk('cm-tf-3', 0xc8946a, 0x1c1018, { c: '#3f7a3a', d: '#28502a', t: '#d8964a' }, true, false), home: 'win', click: ['I watch the hedge for the fox. It watches me back. We are friends in a very quiet way.'], arrive: ['The hedge looked at me again. I looked back. I think I won.'] }
      ],
      acts: { fire: 'Warming up at the hollow-tree hearth', stoolF0: 'Curled up on a moss cushion', stoolF1: 'Curled up on a moss cushion', stoolA0: 'Working a puzzle at the big table', stoolA1: 'Working a puzzle at the big table', stoolAN: 'Working a puzzle at the big table', stoolB0: 'Playing riddle-draughts', stoolB1: 'Playing riddle-draughts', shelf: 'Browsing the bookshelf', win: 'Watching the hedge', chat: 'Chatting by the rug', rug: 'Reading on the rug' },
      lines: {
        fire: ['The fire lives in a tree. The tree lives in a wall. I try not to think about it.', 'A very polite flame. It asks before it spits.'],
        pouf: ['This cushion is stuffed with moss. It is the best moss.', 'I am a fox in a burrow. A burrow with excellent furniture.'],
        desk: ['This puzzle has a piece shaped like a smaller puzzle. Bold.', 'Nine hundred pieces and one of them is a carrot. Why is one of them a carrot?'],
        cards: ['Riddle-draughts: when you take a piece you must ask it a question. Mine said "no".', 'I jumped three. They were all riddles. I lost anyway.'],
        shelf: ['A book with no title and a hand-drawn fox. Recommended by the fox.', 'Shelf three is mostly puzzle books with the answers torn out. By the answers.'],
        win: ['The hedge is very still. The hedge is up to something.'],
        chat: ['Clever paws, sharp wits. Mostly paws. Mostly sharp.'], rug: ['Reading on the rug. It is mossy. I do not ask.']
      }
    },
    {
      short: 'starmoth', key: 'common-starmoth', home: 'house-starmoth', name: 'STARMOTH', c: '#6a4aa8', d: '#45307a', t: '#e8e0ff', seed: 6404, frame: '#52427a',
      title: 'Starmoth Common Room', sub: 'Violet firelight, a brass orrery and a window that is always at night', subClosed: 'Quiet. A moth taps the glass',
      planks: ['#52427a', '#46386a', '#322852', '#281f44', '#64528c'], plaster: [['#cbc3ea', '#bdb4de', '#9d94c6'], ['#9d94c6', '#8d84b8', '#74699e']],
      wains: { base: '#241c3e', panel: '#3e3068', hi: '#6a58a8', lo: '#18122c', rail: '#d8d4f0', mid: '#2e2650' },
      rug: ovalRug('#cfc4ff', '#2e2252', '#4a3a8a', '#3e2e78'),
      stone: ['#4a3e72', '#6a5a98', '#322a52'], trim: '#e8e0ff', stars: true, flame: ['#8a4ae0', '#c89aff', '#f4eaff'], glowCol: '#b090ff', table: ['#8a74b8', '#6a5498', '#4a3a78'], cush: '#6a4aa8',
      scene: 'stars', sky: { day: ['#2a2058', '#4a3a88'], dusk: ['#3a2a68', '#6a4a9a'], night: ['#0e0c2c', '#241e58'] }, shaft: 'rgba(210,196,255,0.26)',
      win: ['The window shows a night sky, even at noon. Nobody knows why. A moth drifts across the glass and appears to be taking notes.', 'The night sky, the way it is supposed to look. A moth is silhouetted on the glass. The stars are very polite about it.'],
      students: [
        { name: 'Ada Quill', look: lk('dorm-starmoth0', 0x8f5e3c, 0x2a2030, { c: '#6a4aa8', d: '#45307a', t: '#e8e0ff' }, true, true), home: 'stoolA1', click: ['I am cataloguing stars. I have run out of names and started using sandwiches.'], arrive: ['The orrery is three minutes late again. Moon, hurry up.'] },
        { name: 'Lark Wynn', look: lk('dorm-starmoth1', 0xf4d2b2, 0x5cc8b4, { c: '#6a4aa8', d: '#45307a', t: '#e8e0ff' }, false, false), home: 'stoolF1', click: ['The fire is violet because it is trying to look like a nebula. It is nearly there.'], arrive: ['Do not wake the fire. It is thinking.'] },
        { name: 'Orrin Dusk', look: lk('cm-sm-2', 0xdcae86, 0xd8d8e4, { c: '#6a4aa8', d: '#45307a', t: '#e8e0ff' }, false, false), home: 'stoolB0', click: ['Constellation-draughts. When you win, a new constellation is named after you. I have eleven. All of them are "the Smug Kettle".'], arrive: ['Is it night? It is always night. Good.'] },
        { name: 'Sable Hollin', look: lk('cm-sm-3', 0xe8c4a0, 0x3a2a24, { c: '#6a4aa8', d: '#45307a', t: '#e8e0ff' }, true, false), home: 'shelf', click: ['I am looking for a book about the moon. All the ones I find are about the moon looking for a book.'], arrive: ['I came for one book. I will leave with nine. Standard.'] }
      ],
      acts: { fire: 'Warming up at the violet hearth', stoolF0: 'Lounging on a star cushion', stoolF1: 'Lounging on a star cushion', stoolA0: 'Charting stars at the big table', stoolA1: 'Charting stars at the big table', stoolAN: 'Charting stars at the big table', stoolB0: 'Playing constellation-draughts', stoolB1: 'Playing constellation-draughts', shelf: 'Hunting for a star book', win: 'Stargazing out of the window', chat: 'Chatting by the rug', rug: 'Reading on the rug' },
      lines: {
        fire: ['The fire is cold-warm. It is the temperature of a moonlit bath.', 'If you look at it sideways, the flames make constellations. Rude ones, mostly.'],
        pouf: ['This cushion has stars on it. I am lying under real ones. I am doubly lucky.', 'Nobody sleeps on the star cushions. It is a deeply sleep-adjacent activity.'],
        desk: ['Charting the sky tonight. If it would hold still I would be done.', 'I have drawn the Kettle seven times. Seven different kettles.'],
        cards: ['King of Moths takes the Queen of Lamps. It is a legal move and a scandal.', 'The pieces are little silver stars. One of them is a real star. I cannot say which.'],
        shelf: ['A book about birds. I am reading it for the moths. They are in the margins.', 'Star atlas, volume nine. Volume eight is on the moon, apparently.'],
        win: ['The window says it is night. I believe it. It has never lied.'],
        chat: ['We find our way by night. By day we find our way to snacks.'], rug: ['Reading on the rug. It has constellations woven in. I am on Orion.']
      }
    }
  ];
  var BYSHORT = {}; HOUSES.forEach(function (h) { BYSHORT[h.short] = h; });

  // ------------------------------------------------------------------ the shared layout (everything in cells: ix along the right wall, iy along the left wall)
  var TA = { x0: 3.4, y0: 3.2, x1: 5.4, y1: 4.1 }, TB = { x0: 6.3, y0: 4.9, x1: 8.0, y1: 5.7 };
  var HEARTH = { x0: 7.35, y0: 0, x1: 10.5, y1: 0.85 }, SHELFB = { x0: 0, y0: 1.15, x1: 0.6, y1: 4.25 };
  var STOOLS = { stoolA0: [3.9, 4.85], stoolA1: [4.9, 4.85], stoolAN: [4.4, 2.55], stoolB0: [6.8, 6.4], stoolB1: [7.5, 6.4], stoolF0: [8.0, 1.95], stoolF1: [9.8, 1.95] };
  var SPOTS = {
    door: { x: 0.7, y: 7.25, face: 'left' }, entry: { x: 1.9, y: 7.05 }, hub: { x: 5.2, y: 6.5 }, chat: { x: 6.0, y: 3.4, face: 'right', wait: [6000, 10000] },
    fire: { x: 8.9, y: 1.45, face: 'up', anim: 'idle', wait: [6000, 10000] }, shelf: { x: 1.3, y: 2.75, face: 'left', anim: 'reach', wait: [4000, 6000] },
    win: { x: 3.5, y: 1.2, face: 'up', anim: 'idle', wait: [5000, 8000] }, rug: { x: 3.6, y: 6.2, face: 'down', anim: 'read', wait: [6000, 9000] },
    stoolA0: { x: 3.9, y: 4.8, face: 'up', anim: 'sit', z: 4, wait: [8000, 13000] }, stoolA1: { x: 4.9, y: 4.8, face: 'up', anim: 'sit', z: 4, wait: [8000, 13000] }, stoolAN: { x: 4.4, y: 2.6, face: 'down', anim: 'sit', z: 4, wait: [8000, 13000] },
    stoolB0: { x: 6.8, y: 6.35, face: 'up', anim: 'sit', z: 4, wait: [8000, 13000] }, stoolB1: { x: 7.5, y: 6.35, face: 'up', anim: 'sit', z: 4, wait: [8000, 13000] },
    stoolF0: { x: 8.0, y: 1.9, face: 'up', anim: 'sit', z: 4, wait: [8000, 13000] }, stoolF1: { x: 9.8, y: 1.9, face: 'up', anim: 'sit', z: 4, wait: [8000, 13000] }
  };
  var EDGES = {
    door: ['entry'], entry: ['door', 'hub', 'rug'], hub: ['entry', 'rug', 'stoolA0', 'stoolA1', 'chat', 'stoolB0', 'stoolB1'], rug: ['entry', 'hub', 'shelf'], shelf: ['rug', 'win'], win: ['shelf', 'stoolAN', 'chat'], stoolAN: ['win'],
    stoolA0: ['hub'], stoolA1: ['hub'], chat: ['hub', 'win', 'fire', 'stoolF0', 'stoolF1'], fire: ['chat', 'stoolF0', 'stoolF1'], stoolF0: ['chat', 'fire'], stoolF1: ['chat', 'fire'], stoolB0: ['hub'], stoolB1: ['hub']
  };
  function sBlock(n, rx, ry) { var s = STOOLS[n]; return { x0: s[0] - (rx || 0.28), y0: s[1] - (ry || 0.22), x1: s[0] + (rx || 0.28), y1: s[1] + (ry || 0.22) }; }
  var WALK_BLOCKS = [TA, TB, HEARTH, SHELFB, sBlock('stoolA0'), sBlock('stoolA1'), sBlock('stoolAN'), sBlock('stoolB0'), sBlock('stoolB1'), sBlock('stoolF0', 0.36, 0.3), sBlock('stoolF1', 0.36, 0.3), { x0: 9.2, y0: 6.1, x1: 10.6, y1: 7.0 }, { x0: 9.62, y0: 7.62, x1: 10.38, y1: 8.38 }];
  var WALK_SEATS = { stoolA0: [3.9, 5.4], stoolA1: [4.9, 5.4], stoolAN: [4.4, 2.0], stoolB0: [6.8, 6.95], stoolB1: [7.5, 6.95], stoolF0: [8.0, 2.6], stoolF1: [9.8, 2.6] };
  var WSTEP = 0.25, WRAD = 0.24, WALK = {};
  var WALK_DEF = { ember: { blocks: WALK_BLOCKS, seats: WALK_SEATS }, tidewing: { blocks: WALK_BLOCKS, seats: WALK_SEATS }, thornfox: { blocks: WALK_BLOCKS, seats: WALK_SEATS }, starmoth: { blocks: WALK_BLOCKS, seats: WALK_SEATS } };

  // ------------------------------------------------------------------ painting
  function banner(F, D, u, h) {                   // a hanging banner with the house crest (rod near the top of the wall)
    F(u - 1, 106, 10, 1, D(GOLDD)); F(u - 1, 105, 1, 2, D(GOLD)); F(u + 8, 105, 1, 2, D(GOLD));
    F(u, 74, 8, 31, D(h.c)); F(u, 74, 1, 31, D(mix(h.c, '#ffffff', 0.2))); F(u + 7, 74, 1, 31, D(h.d));
    F(u, 72, 3, 2, D(h.c)); F(u + 5, 72, 3, 2, D(h.c)); F(u + 3, 73, 2, 1, D(h.d));
    F(u, 100, 8, 1, D(h.t)); F(u, 77, 8, 1, D(h.t));
    CREST[h.short].forEach(function (row, r) { for (var c = 0; c < 8; c++) if (row[c] === '#') F(u + c, 88 + (7 - r), 1, 1, D(h.t)); });
  }
  function hearthWall(h, WR) {            // right wall u 118..166: a chimney breast with the fire opening, a mantel and (per house) its own character
    var F = WR.F, D = WR.D, r, k, S = h.stone;
    F(118, 0, 48, 112, D(S[0])); F(118, 0, 2, 112, D(S[1])); F(164, 0, 2, 112, D(S[2]));
    if (h.bark) {
      for (k = 120; k < 164; k++) { var tone = ((k * 7) % 5); F(k, 0, 1, 112, D(tone < 2 ? S[0] : tone < 4 ? S[1] : S[2])); if (tone === 0) F(k, 0, 1, 112, D(mix(S[0], '#000000', 0.12))); }
      [[128, 64, 4], [152, 90, 3], [136, 22, 3], [156, 48, 4]].forEach(function (kn) { discF(F, kn[0], kn[1], kn[2], D('#2a1808')); discF(F, kn[0], kn[1], kn[2] - 1, D('#4a3018')); });
      for (k = 0; k < 6; k++) { F(120 + k * 8, 110 - (k % 3) * 5, 1, 4 + (k % 3) * 5, D('#4f8f48')); F(121 + k * 8, 108 - (k % 3) * 5, 2, 1, D('#7fbf6a')); F(119 + k * 8, 108 - (k % 3) * 5, 1, 1, D('#3b8246')); }
    } else {
      for (r = 0; r < 112; r += 6) for (k = 118 + ((r / 6) & 1) * 4; k < 166; k += 8) { F(k, r, 1, 6, D(S[2])); F(k, r + 5, 8, 1, D(S[2])); F(k + 1, r + 1, 5, 1, D(mix(S[1], '#ffffff', 0.05))); }
      if (h.short === 'tidewing') for (k = 0; k < 16; k++) { var sx = 122 + ((k * 37) % 40), sy = 4 + ((k * 53) % 100); F(sx, sy, 2, 1, D('#f0e4c8')); F(sx, sy + 1, 1, 1, D('#e8a090')); }
      if (h.stars) for (k = 0; k < 14; k++) { var tx = 122 + ((k * 29) % 40), ty = 4 + ((k * 47) % 100); F(tx, ty, 1, 3, D('#e8e0ff')); F(tx - 1, ty + 1, 3, 1, D('#e8e0ff')); }
    }
    for (k = 0; k < 24; k++) { var dx = k + 0.5 - 12, top = 36 - 12 + Math.sqrt(Math.max(0, 144 - dx * dx)); F(130 + k, 0, 1, Math.round(top), D('#2a1a14')); F(130 + k, 0, 1, Math.round(top) - 4, D('#150c08')); }
    for (k = 0; k < 24; k++) F(129 + k, 35 - ((Math.abs(k - 12) > 9) ? 2 : 0), 1, 1, D(mix(h.trim, '#000000', 0.15)));
    F(114, 50, 56, 4, D(WOODD)); F(114, 53, 56, 1, D(h.trim)); F(114, 50, 56, 1, D('#2a1a14')); F(114, 54, 56, 1, D(mix(WOODD, '#000000', 0.3)));
    if (h.short === 'ember') { discF(F, 142, 64, 3, D('#d8c8a8')); F(139, 62, 7, 1, D('#f2e6c8')); }
    else if (h.short === 'tidewing') { F(136, 55, 12, 1, D('#f0e4c8')); discF(F, 142, 60, 3, D('#a8e0e0')); F(141, 62, 2, 1, D('#f0e4c8')); }
    else if (h.short === 'thornfox') { F(136, 55, 12, 2, D('#4f8f48')); discF(F, 142, 62, 3, D('#d8964a')); F(141, 64, 2, 1, D('#6a4a2a')); }
    else { discF(F, 142, 64, 4, D('#e8e0ff')); discF(F, 144, 64, 3, D('#6a5a98')); }
  }
  function windowWall(h, WR, arch) {
    arch(WR.F, 38, 38, 31, 51, WR.D(h.frame)); arch(WR.F, 41, 32, 34, 45, WR.D('#2a2840'));
    WR.F(35, 29, 44, 3, WR.D(mix(h.frame, '#ffffff', 0.2))); WR.F(35, 29, 44, 1, WR.D(mix(h.frame, '#000000', 0.2)));
    [[30, 1], [74, -1]].forEach(function (cu) { var u = cu[0]; WR.F(u, 30, 8, 54, WR.D(h.d)); WR.F(u, 30, 1, 54, WR.D(h.c)); WR.F(u + 7, 30, 1, 54, WR.D(mix(h.d, '#000000', 0.3))); WR.F(u + 3, 34, 1, 46, WR.D(mix(h.d, h.c, 0.4))); WR.F(u - 1, 54, 10, 2, WR.D(h.t)); });
    WR.F(28, 84, 54, 3, WR.D(GOLDD)); WR.F(28, 86, 54, 1, WR.D(GOLD));
  }
  function wallDecorC(h, WR, WL, arch) {
    windowWall(h, WR, arch); hearthWall(h, WR); banner(WR.F, WR.D, 96, h);
    var u0 = DOOR.u, ow = DOOR.w;                // the way back to the dormitory (left wall)
    WL.F(u0 - 3, 0, ow + 6, 56, WL.D('#8e7464')); WL.F(u0 - 3, 0, 3, 56, WL.D('#a8987c')); WL.F(u0 + ow, 0, 3, 56, WL.D('#6e5a48'));
    WL.F(u0, 0, ow, 46, WL.D('#2a1a14')); WL.F(u0 + 1, 32, ow - 2, 13, WL.D(h.d));
    [u0, u0 + ow / 2].forEach(function (lu) { var lw = ow / 2 - 1; WL.F(lu, 3, lw, 29, WL.D('#7a5a3a')); WL.F(lu, 3, lw, 1, WL.D('#4a2c1c')); for (var pq = 3; pq < lw; pq += 4) WL.F(lu + pq, 4, 1, 27, WL.D('#5a3e28')); WL.F(lu + 1, 4, 1, 27, WL.D('#c8955f')); WL.F(lu, 30, lw, 2, WL.D(IRON[1])); });
    WL.F(u0 + ow / 2 - 3, 13, 6, 8, GOLDD); WL.F(u0 + ow / 2 - 2, 14, 4, 6, GOLD); WL.F(u0 + ow / 2 - 2, 19, 4, 1, GOLDH);
    WL.F(u0 - 3, 46, ow + 6, 9, WL.D(WOODD)); WL.F(u0 - 3, 54, ow + 6, 1, WL.D(GOLDD)); WL.F(u0 - 3, 46, ow + 6, 1, WL.D(GOLD));
    // v18.1: the way up to the dormitory: a second door on the right wall, near the back corner
    var du0 = DDOOR.u, dw0 = DDOOR.w, F3 = WR.F, D3 = WR.D;
    F3(du0 - 3, 0, dw0 + 6, 56, D3('#8e7464')); F3(du0 - 3, 0, 3, 56, D3('#a8987c')); F3(du0 + dw0, 0, 3, 56, D3('#6e5a48'));
    F3(du0, 0, dw0, 46, D3('#2a1a14')); F3(du0 + 1, 32, dw0 - 2, 13, D3(h.d));
    [du0, du0 + dw0 / 2].forEach(function (lu) { var lw = dw0 / 2 - 1; F3(lu, 3, lw, 29, D3('#7a5a3a')); F3(lu, 3, lw, 1, D3('#4a2c1c')); for (var pq = 3; pq < lw; pq += 4) F3(lu + pq, 4, 1, 27, D3('#5a3e28')); F3(lu + 1, 4, 1, 27, D3('#c8955f')); F3(lu, 30, lw, 2, D3(IRON[1])); });
    F3(du0 + dw0 / 2 - 3, 13, 6, 8, GOLDD); F3(du0 + dw0 / 2 - 2, 14, 4, 6, GOLD); F3(du0 + dw0 / 2 - 2, 19, 4, 1, GOLDH);
    F3(du0 - 3, 46, dw0 + 6, 9, D3(WOODD)); F3(du0 - 3, 54, dw0 + 6, 1, D3(GOLDD)); F3(du0 - 3, 46, dw0 + 6, 1, D3(GOLD));
    banner(WL.F, WL.D, 76, h);
    // the egg on the left wall (u 75..97 is covered by the banner above v 72; the piece itself hangs below it at v 36..68)
    var F = WL.F, D = WL.D;
    F(74, 34, 24, 38, D(WOODD)); F(75, 35, 22, 36, D(WOOD)); F(76, 36, 20, 34, D(mix(h.d, '#1c1020', 0.35)));
    if (h.short === 'ember') {             // a round mantel clock: the hands both point at TOAST
      discF(F, 86, 53, 9, D(GOLDD)); discF(F, 86, 53, 8, D('#f6ecd8')); for (var a = 0; a < 12; a++) F(86 + Math.round(Math.cos(a * 0.5236) * 7), 53 + Math.round(Math.sin(a * 0.5236) * 7), 1, 1, D('#7c2030'));
      F(86, 53, 1, 6, D('#2a1a14')); F(86, 53, 4, 1, D('#2a1a14')); F(85, 52, 3, 3, D(GOLD)); F(82, 64, 8, 2, D('#e8b030')); F(83, 65, 6, 1, D('#fff0a0'));
    } else if (h.short === 'tidewing') {   // a tide chart: a board with a wavy line and a moon dial
      F(78, 38, 16, 20, D('#bfe0e8')); for (var w = 0; w < 16; w++) F(78 + w, 46 + Math.round(Math.sin(w * 0.8) * 3), 1, 2, D('#2f6fa8')); F(78, 41, 16, 1, D('#8ab0b6')); F(78, 56, 16, 1, D('#8ab0b6'));
      discF(F, 86, 64, 4, D('#f0e4c8')); discF(F, 88, 64, 3, D('#1e4878'));
    } else if (h.short === 'thornfox') {   // a parchment poster with a pawprint and a lot of small, serious lines
      F(78, 38, 16, 28, D('#e8d8a8')); F(78, 38, 16, 1, D('#c8b888')); for (var q = 0; q < 5; q++) F(80, 54 + q * 2, 12 - (q % 3) * 3, 1, D('#6a5a38'));
      discF(F, 86, 47, 3, D('#6a4a2a')); [[82, 52], [85, 54], [88, 54], [91, 52]].forEach(function (p) { F(p[0] - 1, p[1] - 5, 2, 2, D('#6a4a2a')); });
      F(85, 66, 2, 2, D(GOLD));
    } else {                                // a little brass orrery (rings, a sun, three late moons)
      ring(F, 86, 54, 14, D('#d8d4f0')); ring(F, 86, 54, 9, D('#b8aee0')); discF(F, 86, 54, 3, D(GOLD)); F(85, 53, 2, 2, D(GOLDH));
      discF(F, 86 + 14, 54, 2, D('#cfc4ff')); discF(F, 86 - 9, 54 + 1, 1, D('#8a74d8')); discF(F, 86 + 3, 54 + 9, 1, D('#e8e0ff'));
    }
  }
  function floorSlab(g, h) {
    var S = h.stone; box(g, 7.35, 0, 10.5, 0.85, 0, 3, mix(S[1], '#ffffff', 0.05), mix(S[0], '#000000', 0.1), mix(S[2], '#000000', 0.05));
    var a = P(7.75, 0.3, 3), b = P(10.1, 0.3, 3); line(g, a[0], a[1], b[0], b[1], dk(S[2], 0.2));
  }
  function pouffe(g, ix, iy, col, accent, stars) {
    shadowOn(g, ix, iy, 11, 4); var c = P(ix, iy, 0);
    disc(g, c[0], c[1] - 3, 11, 5, OUT); disc(g, c[0], c[1] - 4, 10, 4, mix(col, '#2a1830', 0.25)); disc(g, c[0], c[1] - 8, 11, 5, OUT); disc(g, c[0], c[1] - 8, 10, 4, col); disc(g, c[0] - 1, c[1] - 9, 7, 3, mix(col, '#ffffff', 0.22));
    R(g, c[0] - 9, c[1] - 6, 18, 1, accent); if (stars) { R(g, c[0] - 4, c[1] - 9, 1, 1, '#ffffff'); R(g, c[0] + 3, c[1] - 8, 1, 1, '#ffffff'); }
  }
  function paintCommon(h) {
    L.setGeom(GEOM); if (h.art && !h.art._freed) return h.art;
    var K = L.roomKit({ seed: h.seed, noWindow: true, door: { none: true, u0: DOOR.u }, postsR: [], postsL: [], planks: h.planks, plaster: h.plaster, wains: h.wains, rug: h.rug, decor: function (WR, WL, arch) { wallDecorC(h, WR, WL, arch); } });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, k;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    var T = h.table;
    // ---- the hearth: a stone slab on the floor, a warm pool of light, the fire itself is a sprite
    floorSlab(g, h); var fa = P(9.06, 0.2, 4); art.fireAt = fa; art.flame = h.flame;
    halo(gg, fa[0], fa[1] - 8, 54, h.glowCol, 0.5); halo(gg, fa[0], fa[1] + 6, 30, h.glowCol, 0.32);
    add({ x: P(7.4, 0, 0)[0] - 4, y: fa[1] - 52, w: 74, h: 58, fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 10, 'gwi-ember', 12, null, 40); }, texts: HEARTHTXT[h.short] });
    // ---- the bookshelf on the left wall
    function fill(p, r3) {
      var q = r3(), x = p[0], y = p[1];
      if (q < 0.2) {
        if (h.short === 'ember') { R(g, x - 2, y - 6, 5, 6, OUT); R(g, x - 1, y - 5, 3, 4, '#e8b030'); R(g, x, y - 8, 1, 2, '#ffd890'); }
        else if (h.short === 'tidewing') { R(g, x - 3, y - 4, 7, 4, OUT); R(g, x - 2, y - 3, 5, 2, '#a8e0e0'); R(g, x - 1, y - 6, 3, 2, OUT); R(g, x, y - 5, 1, 1, '#f0e4c8'); }
        else if (h.short === 'thornfox') { disc(g, x, y - 3, 3, 3, OUT); disc(g, x, y - 3, 2, 2, '#b88a58'); R(g, x - 1, y - 7, 3, 2, '#6a4a2a'); }
        else { disc(g, x, y - 4, 4, 4, OUT); disc(g, x, y - 4, 3, 3, '#6a5a98'); R(g, x - 1, y - 6, 1, 1, '#ffffff'); R(g, x + 1, y - 3, 1, 1, '#e8e0ff'); }
        return 0.36;
      }
      K.books(x, y, 3 + (r3() * 2 | 0), r3); return 0.42;
    }
    var topL = K.shelf('L', 1.2, 4.2, [14, 34, 54, 74], h.seed + 7, false, fill), sl = wallRect('L', 19, 67, 0, topL);
    add({ x: sl.x, y: sl.y, w: sl.w, h: sl.h, texts: SHELFTXT[h.short] });
    // ---- the big study table (A) and the game table (B): painted in the room and again as depth pieces so people walk behind and in front
    function tableDraw(q, t, n) {
      table(q, t.x0, t.y0, t.x1, t.y1, 19, T[0], T[1], T[2], T[2]);
      var c = P((t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, 23);
      if (n === 0) { R(q, c[0] - 24, c[1] - 1, 7, 3, OUT); R(q, c[0] - 23, c[1] - 1, 5, 2, h.c); R(q, c[0] - 23, c[1] - 2, 5, 1, mix(h.c, '#ffffff', 0.3)); R(q, c[0] - 11, c[1] - 4, 8, 4, OUT); R(q, c[0] - 10, c[1] - 3, 6, 2, '#f2e8cc'); R(q, c[0] - 7, c[1] - 3, 1, 2, '#c8b890'); R(q, c[0] + 12, c[1] - 3, 3, 4, OUT); R(q, c[0] + 13, c[1] - 4, 1, 3, '#2a2a5a'); eggItem(q); var cb = P(3.85, 3.6, 24); R(q, cb[0] - 3, cb[1], 7, 2, GOLDD); R(q, cb[0] - 1, cb[1] - 5, 3, 5, '#fff1d8'); R(q, cb[0] - 1, cb[1] - 5, 1, 2, '#ffffff'); }
      else { var bc = P(t.x0 + 0.85, t.y0 + 0.4, 23); R(q, bc[0] - 12, bc[1] - 5, 24, 11, OUT); R(q, bc[0] - 11, bc[1] - 4, 22, 9, mix(h.d, '#ffffff', 0.12)); for (var gx = 0; gx < 8; gx++) for (var gy = 0; gy < 4; gy++) if ((gx + gy) & 1) R(q, bc[0] - 11 + gx * 3, bc[1] - 4 + gy * 2 + (gy > 1 ? 1 : 0), 3, 2, mix(h.d, '#000000', 0.25)); [[-6, -2], [3, 0], [8, 2], [-2, 2]].forEach(function (pp, pi) { R(q, bc[0] + pp[0], bc[1] + pp[1] - 2, 2, 3, pi & 1 ? h.t : '#f6ecd8'); }); }
      return c;
    }
    var ei = P(4.85, 3.55, 23);
    function eggItem(q) {
      var k;
    if (h.short === 'ember') { disc(q, ei[0], ei[1] - 1, 7, 3, OUT); disc(q, ei[0], ei[1] - 1, 6, 2, '#f6ecd8'); for (k = 0; k < 4; k++) { R(q, ei[0] - 5 + k, ei[1] - 4 - k, 8, 3, OUT); R(q, ei[0] - 4 + k, ei[1] - 4 - k, 6, 2, k & 1 ? '#e8b040' : '#f0c868'); } R(q, ei[0] - 2, ei[1] - 8, 1, 1, '#fff6c0'); }
    else if (h.short === 'tidewing') { disc(q, ei[0], ei[1] - 1, 7, 3, OUT); disc(q, ei[0], ei[1] - 1, 6, 2, '#e0eef0'); disc(q, ei[0], ei[1] - 5, 5, 4, OUT); disc(q, ei[0], ei[1] - 5, 4, 3, '#f0e4c8'); R(q, ei[0] - 2, ei[1] - 6, 4, 1, '#e8a090'); R(q, ei[0], ei[1] - 4, 2, 1, '#e8a090'); R(q, ei[0] + 3, ei[1] - 7, 2, 2, '#a8e0e0');  }
    else if (h.short === 'thornfox') { R(q, ei[0] - 4, ei[1] - 11, 9, 11, OUT); R(q, ei[0] - 3, ei[1] - 10, 7, 9, 'rgba(210,235,200,0.9)'); R(q, ei[0] - 3, ei[1] - 10, 1, 8, '#ffffff'); R(q, ei[0] - 4, ei[1] - 12, 9, 2, '#6a4a2a'); [[-2, -3], [0, -2], [2, -3], [-1, -5], [1, -6], [0, -8]].forEach(function (p) { disc(q, ei[0] + p[0], ei[1] + p[1], 1, 1, '#b8782a'); }); R(q, ei[0] - 2, ei[1] - 7, 5, 1, '#e8d8a8'); }
    else { R(q, ei[0] - 4, ei[1] - 11, 9, 11, OUT); R(q, ei[0] - 3, ei[1] - 10, 7, 9, 'rgba(200,190,255,0.8)'); R(q, ei[0] - 3, ei[1] - 10, 1, 8, '#ffffff'); R(q, ei[0] - 4, ei[1] - 12, 9, 2, '#cfc4ff'); for (k = 0; k < 5; k++) R(q, ei[0] - 2 + (k * 3) % 5, ei[1] - 9 + (k * 5) % 7, 1, 1, '#ffffff');   }
    }
    halo(mg, ei[0], ei[1] - 6, 9, '#7ae8e0', 0.3);
    halo(mg, ei[0], ei[1] - 6, 12, '#c8b8ff', 0.55);
    halo(gg, ei[0], ei[1] - 6, 22, '#c8b8ff', 0.3);
    art.pieces = {}; art.boxes = {};
    [TA, TB].forEach(function (t, n) {
      tableDraw(g, t, n);
      NOSH = true; var pl = layer(); tableDraw(pl.g, t, n); NOSH = false;
      art.pieces['tbl' + n] = pl.c; art.boxes['tbl' + n] = { b: [t.x0, t.y0, t.x1, t.y1], dep: [t.x1, t.y1] };
    });
    ['stoolA0', 'stoolA1', 'stoolAN', 'stoolB0', 'stoolB1'].forEach(function (n) { stool(g, STOOLS[n][0], STOOLS[n][1], T[0], T[2]); });
    var ra = rect3(TA.x0, TA.y0, TA.x1, TA.y1, 0, 34, 2), rb = rect3(TB.x0, TB.y0, TB.x1, TB.y1, 0, 34, 2);
    add({ x: ra.x, y: ra.y + 8, w: ra.w, h: ra.h - 8, texts: TABLETXT[h.short] });
    add({ x: rb.x, y: rb.y + 8, w: rb.w, h: rb.h - 8, texts: GAMETXT[h.short] });
    var cp = P(3.85, 3.6, 24); art.flames.push([cp[0], cp[1] - 5]); halo(gg, cp[0] + 0.5, cp[1] - 7, 22, '#ffb860', 0.55);
    // ---- the cushions by the fire
    pouffe(g, 8.0, 1.95, h.cush, h.t, h.stars); pouffe(g, 9.8, 1.95, h.cush, h.t, h.stars);
    var pr = rect3(7.65, 1.65, 10.15, 2.25, 0, 14, 4); add({ x: pr.x, y: pr.y, w: pr.w, h: pr.h, texts: POUFTXT[h.short] });
    // ---- a toy chest and a potted plant in the front corner (so the room is not all at the back)
    box(g, 9.2, 6.1, 10.6, 7.0, 0, 13, mix(T[0], '#ffffff', 0.05), T[1], T[2]); box(g, 9.2, 6.1, 10.6, 7.0, 13, 16, T[0], mix(T[1], '#ffffff', 0.1), mix(T[2], '#ffffff', 0.1));
    var cl = P(10.4, 6.55, 8); R(g, cl[0] - 1, cl[1] - 3, 3, 4, GOLDD); R(g, cl[0], cl[1] - 2, 1, 2, GOLD);
    shadowOn(g, 10.0, 7.85, 10, 4); var pp = P(10.0, 7.95, 0); disc(g, pp[0], pp[1] - 3, 8, 4, OUT); disc(g, pp[0], pp[1] - 4, 7, 3, '#a86a3a'); R(g, pp[0] - 7, pp[1] - 12, 14, 8, OUT); R(g, pp[0] - 6, pp[1] - 11, 12, 7, '#b87a42'); R(g, pp[0] - 6, pp[1] - 11, 2, 7, '#d49a62');
    for (k = 0; k < 9; k++) { var lx = pp[0] + Math.round(Math.cos(k * 0.9) * (6 + (k % 3) * 3)), ly = pp[1] - 12 - (k % 4) * 4 - (k > 5 ? 3 : 0); disc(g, lx, ly, 4, 3, OUT); disc(g, lx, ly, 3, 2, k & 1 ? '#4f8f48' : '#6aa850'); R(g, lx - 1, ly - 1, 2, 1, '#9acc7a'); }
    var cr0 = rect3(9.2, 6.1, 10.6, 7.0, 0, 16, 2); add({ x: cr0.x, y: cr0.y + 4, w: cr0.w, h: cr0.h - 4, texts: CHESTTXT[h.short] });
    add({ x: pp[0] - 16, y: pp[1] - 42, w: 32, h: 42, texts: ['A leafy plant in a pot, doing very well. It is the only thing in the common room that has never lost a point.', 'The plant leans slightly toward the fire. It denies this.'] });
    // ---- the table egg (item on the big table) and the wall egg (left wall piece)
    var E = h.eggs;
    art.eggs[E[0].id] = { sx: ei[0] + 7, sy: ei[1] - 20 };
    add({ x: ei[0] - 9, y: ei[1] - 16, w: 19, h: 20, egg: E[0].id, text: E[0].text });
    var wr = wallRect('L', 74, 98, 34, 72);
    art.eggs[E[1].id] = { sx: wr.x + wr.w - 2, sy: wr.y + 3 };
    add({ x: wr.x, y: wr.y, w: wr.w, h: wr.h, egg: E[1].id, text: E[1].text });
    // ---- banners, window, the door and its plaque
    var br = wallRect('R', 95, 105, 72, 107), bl = wallRect('L', 75, 85, 72, 107);
    add({ x: br.x - 2, y: br.y, w: br.w + 4, h: br.h, texts: [h.name + '. The house banner, hung in a place where everyone can see it and be quietly smug.', 'A banner with a crest. A moth has been put on notice.'] });
    add({ x: bl.x - 2, y: bl.y, w: bl.w + 4, h: bl.h, texts: [h.name + '. The crest looks a lot better over the fire than it ever did on the lawn.', 'Another banner. The common room has three. They were bought in a sale.'] });
    var wq = wallRect('R', 38, 76, 32, 80);
    add({ x: wq.x, y: wq.y, w: wq.w, h: wq.h, stop: true, fn: function (sc) { sc.say(h.windowLine(sc.curT || 0.4), wq.x + wq.w / 2, wq.y, 'parch'); } });
    var dA = P(0.05, (DOOR.u + DOOR.w) / 16, 0), dB = P(0.05, DOOR.u / 16, 0), dT = P(0.05, DOOR.u / 16, 55);
    var pl2 = plaqueCanvas(['STAIRS'], GOLDH), pc = P(0.05, (DOOR.u + DOOR.w / 2) / 16, 62); g.drawImage(pl2, Math.round(pc[0] - pl2.width / 2), Math.round(pc[1] - pl2.height / 2));
    art.statics.unshift({ id: 'stair-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'staircase', 'The door back to the Great Staircase.', (dA[0] + dB[0]) / 2, dT[1]); } });
    var eA = P(DDOOR.u / 16, 0.05, 0), eB = P((DDOOR.u + DDOOR.w) / 16, 0.05, 0), eT = P(DDOOR.u / 16, 0.05, 55);
    var pl3 = plaqueCanvas(['DORM'], GOLDH), pc3 = P((DDOOR.u + DDOOR.w / 2) / 16, 0.05, 62); g.drawImage(pl3, Math.round(pc3[0] - pl3.width / 2), Math.round(pc3[1] - pl3.height / 2));
    art.statics.unshift({ id: 'dorm-door', x: eA[0] - 3, y: eT[1] - 3, w: eB[0] - eA[0] + 6, h: eB[1] - eT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, h.home, 'The door up to the dormitory.', (eA[0] + eB[0]) / 2, eT[1]); } });
    L.finishKit(K); h.art = art; return art;
  }
  var HEARTHTXT = {
    ember: ['The Ember Hart hearth, bigger than anyone is comfortable with. The fire has never been lit by anyone, and it has never gone out.', 'Embers pop. A very small one goes "ta-da". Nobody claps. It is fine.'],
    tidewing: ['The Tidewing hearth burns blue-green and smells of rockpools. Somebody has toasted a very confused crab-cake on it and been forgiven.', 'The fire sounds like a shell held to the ear. If you listen, a seagull asks it to turn down.'],
    thornfox: ['A fire in a hollow tree, which is part of the wall, which is part of the Hall. The tree has stopped asking questions.', 'The flames are amber and a little sly. They do not spit. They give you a look.'],
    starmoth: ['A hearth of violet starfire. It gives off a cool light and a very warm feeling. Nobody can explain either.', 'The flames flicker into shapes if you look sideways. This time: a kettle, a moth, and what might be a very small bishop.']
  };
  var SHELFTXT = {
    ember: ['The common-room bookshelf. Books on dragons, toast and long-winded heroes. Some of them are warm to the touch.', 'A sock has been shelved under Biography. It fits the genre.'],
    tidewing: ['Books, shells and a jar of sea glass. A card says: "PLEASE RETURN BOOKS TO THE SHELF. THE TIDE WILL NOT."', 'Every spine on this shelf is a little damp. This is considered a feature.'],
    thornfox: ['Puzzle books, riddle collections and one volume called "The Answers, Probably". Several pages have a fox pawprint.', 'A shelf of books about clever things. The books are not clever. They are just good at hiding it.'],
    starmoth: ['Star atlases, moon almanacs and books about birds that are actually about moths. Everything is filed by how far away it is.', 'A shelf of night-sky books. Volume eight is missing. A note says: "ON THE MOON. BACK SOON."']
  };
  var TABLETXT = {
    ember: ['The big study table. Homework everywhere. Most of it is slightly warm.', 'A candle, a stack of essays and a plate of toast that has not been eaten since the Founding.'],
    tidewing: ['The big study table: tide charts, a ruler and a gull feather someone uses as a pen. It leaks, a little, onto the essays.', 'A shared inkwell shaped like a boat. It has been rowing since term one.'],
    thornfox: ['The big study table. A half-done puzzle, a pile of riddle books and a candle in a hollowed turnip.', 'Sixteen puzzle pieces are in a tin marked "MISSING". The tin is also missing.'],
    starmoth: ['The big study table, covered in star charts. One of them has been annotated "(NOT A STAR. A BISCUIT.)"', 'Pencils, a lens and a candle that burns very slowly. Somebody has timed it. It is not a candle that likes to be timed.']
  };
  var GAMETXT = {
    ember: ['The game table. A deck of Snap cards, worn soft. Three of them are just the Knave of Embers.', 'A card game is in progress. Somebody has already called "Snap" and the cards are still arguing.'],
    tidewing: ['The game table: a knots-and-crosses board made of real rope. Whoever wins has to untie it, so everyone loses on purpose.', 'A net game board, a handful of shells for pieces.'],
    thornfox: ['The game table: a riddle-draughts board. When you take a piece you have to ask it a question. The pieces are not good at answering.', 'A draughts board with the squares labelled with riddles. Everybody is stuck on the middle one.'],
    starmoth: ['The game table: a board of constellations. Win and a new one is named after you. Lose and a new one is named after your mistake.', 'Little silver star pieces. One of them is, by all accounts, an actual star.']
  };
  var CHESTTXT = {
    ember: ['A chest of spare toasting forks, odd gloves and one very large oven mitt labelled "FOR DRAGONS".'],
    tidewing: ['A sea chest of spare ropes, driftwood and a single wet sock. The sock has been here since the flood.'],
    thornfox: ['A chest full of unfinished puzzles. The lid says "DO NOT SOLVE ME YET". Everyone does.'],
    starmoth: ['A chest of spare lenses, a folded telescope and a lot of jars, each labelled with a different kind of dark.']
  };
  var POUFTXT = {
    ember: ['Two fat red pouffes in front of the fire, in the exact spot the fire can see you from.', 'The pouffes are slightly warm. The Ember Hart refuse to say why.'],
    tidewing: ['Two blue floor cushions with a wave pattern. When you sit, the wave pattern very slightly ripples.', 'Cushions stuffed with something soft and faintly salty. Nobody asks.'],
    thornfox: ['Two moss-green cushions, as soft as an acre. A tiny snail lives on one. He pays no rent and writes no notes.', 'Round and mossy, as if the burrow had grown them.'],
    starmoth: ['Two plum cushions with silver stars stitched on. Lying on them makes the ceiling feel suspiciously far away.', 'Round cushions, quiet as a night. One of them has a moth sleeping on it. Shh.']
  };
  HOUSES[0].eggs = [
    { id: 'common-ember-toast-plate', text: 'A plate of four slices of toast, all perfect gold, on the big table. A card beside it: "TOAST OF THE DAY." It says that every day. It is the same toast. It is always today.', label: 'The Ember Hart common room toast plate. It has a card that says TOAST OF THE DAY. It always says that.' },
    { id: 'common-ember-toast-clock', text: 'The mantel clock has a face with numerals, a gold rim and, in place of twelve, a tiny slice of toast. The hands point at TOAST. They have never been wrong.', label: 'An Ember Hart wall clock that tells you when it is toast o\'clock. It is.' }
  ];
  HOUSES[1].eggs = [
    { id: 'common-tidewing-conch', text: 'A conch shell on a saucer. You hold it to your ear. It plays the faint sound of someone else\'s holiday, a very good one, with seagulls and a distant clink of cups. Then it says: "Please return to the saucer."', label: 'A conch on a Tidewing common room table that plays the sound of someone else\'s holiday.' },
    { id: 'common-tidewing-tide-chart', text: 'A tide chart pinned to the wall. It reads: HIGH TIDE: AFTER LUNCH. LOW TIDE: BEFORE LUNCH. EVERYTHING ELSE: GUESSWORK. A pencil note adds: "(still correct.)"', label: 'A Tidewing common room tide chart. High tide is after lunch. Low tide is before lunch. The rest is guesswork.' }
  ];
  HOUSES[2].eggs = [
    { id: 'common-thornfox-acorn-jar', text: 'A jar of acorns, labelled SAVINGS. A second label: "WITHDRAWALS ALLOWED IN AUTUMN, BY SQUIRRELS ONLY." A third: "WE ARE AWARE THE SQUIRRELS HAVE A KEY."', label: 'A jar of acorns marked SAVINGS in the Thornfox common room. Squirrels have a key.' },
    { id: 'common-thornfox-wanted-biscuit', text: 'A parchment notice: WANTED: THE LAST BISCUIT. LAST SEEN: IN THIS ROOM. REWARD: THE OTHER HALF. Underneath, a pawprint has signed for it.', label: 'A Thornfox common room poster seeking the last biscuit. A pawprint has already signed for it.' }
  ];
  HOUSES[3].eggs = [
    { id: 'common-starmoth-star-jar', text: 'A jar of caught starlight, swirling gently. The label says: "DO NOT OPEN. THEY ARE SHY." You hold it up to the lamp. A star glances out, sees you, and goes back to being a smudge.', label: 'A jar of shy starlight on the Starmoth common room table. Do not open.' },
    { id: 'common-starmoth-orrery', text: 'A little brass orrery on the wall, three moons circling. One of them is three minutes late. A tag reads: "IT IS ALWAYS THREE MINUTES LATE. THAT IS HOW YOU KNOW IT IS WORKING."', label: 'A Starmoth common room orrery with a moon that is always three minutes late.' }
  ];

  // ------------------------------------------------------------------ overlays: window glass by time of day, the door ajar, the light shaft
  function overlays(h) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = 16, u0 = 41, v0 = 34, k, v, night = kind === 'night', dusk = kind === 'dusk', sk = h.sky[kind];
      for (k = 0; k < 32; k++) {
        var dx = k + 0.5 - r, topv = v0 + 45 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
        for (v = v0; v < topv; v++) {
          var f = (v - v0) / 45, vv = v - v0, col = mix(sk[0], sk[1], f);
          if (h.scene === 'lawn') { if (vv < 9) col = night ? (((k + vv) & 1) ? '#244a30' : '#1c3e28') : dusk ? (((k + vv) & 1) ? '#6a8a4a' : '#5a7a3a') : (((k + vv) & 1) ? '#6aa850' : '#58963e'); else if (vv < 14 && k > 18 && k < 25) col = night ? '#2a2650' : dusk ? '#7a5a8a' : '#a8a0d8'; else if (vv < 12 && k > 3 && k < 10) col = night ? '#2a3a4a' : '#9ac4e8'; }
          else if (h.scene === 'sea') { if (vv < 14) col = night ? (((k * 3 + vv) % 5 === 0) ? '#6a8ad0' : '#1a2e5a') : dusk ? (((k * 3 + vv) % 5 === 0) ? '#f6c080' : '#5a4a90') : (((k * 3 + vv) % 5 === 0) ? '#b8e8f0' : '#3a86c0'); else if (vv < 26 && k > 18 && k < 21 && vv > 14) col = night ? '#2a2a50' : '#f6f2e6'; }
          else if (h.scene === 'wood') { if (vv < 10) col = night ? '#1a3a28' : dusk ? '#5a7a3a' : '#4a9a3a'; else if (vv < 20 && ((k * 5 + vv) % 9 < 4) && vv < 12 + (k % 7)) col = night ? '#16301e' : dusk ? '#4a6a30' : '#3a8a3a'; }
          else if (h.scene === 'stars') { if (((k * 7 + vv * 13) % 23) === 0) col = '#f4eaff'; }
          var lead = (v === v0 + 22 && k > 0) || k === 15 || k === 16 || ((k + v) % 16 === 0 && v > v0 + 23) || ((k - v + 96) % 16 === 0 && v > v0 + 23);
          R(g, u0 + k, WH - v, 1, 1, lead ? (night ? '#2a2038' : '#6a5a50') : col);
        }
      }
      if (night) { disc(g, u0 + 8, WH - (v0 + 38), 3, 3, '#fff2c0'); for (k = 0; k < 8; k++) R(g, u0 + 3 + k * 4, WH - (v0 + 30 + (k * 5) % 9), 1, 1, '#fff6d8'); }
      else if (dusk) disc(g, u0 + 22, WH - (v0 + 30), 4, 3, '#ffd070'); else if (h.scene !== 'stars') for (k = 0; k < 3; k++) R(g, u0 + 4 + k * 10, WH - (v0 + 36 + (k * 3) % 5), 8, 1, 'rgba(255,255,255,0.85)');
      else { disc(g, u0 + 22, WH - (v0 + 34), 3, 3, '#d8d0ff'); }
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = DOOR.u, ow = DOOR.w;                // the door ajar: a glimpse of the dormitory lamplight
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#4a3a4a'); R(dw.g, hu + 4, WH - 40, ow - 8, 38, '#8a7a8a'); R(dw.g, hu + 7, WH - 34, ow - 14, 30, '#f2c44e'); R(dw.g, hu + 9, WH - 28, 4, 4, '#fff0b0');
    R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + ow - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, ow, 2, '#4a2c1c');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(2.6, 0, 79), P(4.5, 0, 79), P(6.4, 3.4, 0), P(4.2, 3.6, 0)], h.shaft); out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ the fire sprite (3 frames of 22x16, in the house's flame colours)
  var FW = 22, FH = 16;
  function fireTex(cols) {
    var FI = mk(FW * 3, FH), k, x, y;
    for (k = 0; k < 3; k++) for (x = 0; x < FW - 2; x++) { var fh = 3 + Math.round(5 * Math.abs(Math.sin(x * 0.75 + k * 1.9))) + (x > 5 && x < FW - 8 ? 5 : 0); for (y = 0; y < fh; y++) R(FI.g, k * FW + 1 + x, FH - 1 - y, 1, 1, y > fh - 2 ? cols[2] : y > fh - 5 ? cols[1] : cols[0]); }
    return FI.c;
  }

  // ------------------------------------------------------------------ people: four students per house, always about (reading, playing, toasting by the fire)
  function personFor(h, spec, idx, SP, EDG) {
    var spots = cloneSpots(SP, h.acts), edges = cloneEdges(EDG), seatsKey = { stoolF0: 'pouf', stoolF1: 'pouf', stoolA0: 'desk', stoolA1: 'desk', stoolAN: 'desk', stoolB0: 'cards', stoolB1: 'cards' }, k, lines = { click: spec.click, arrive: spec.arrive, leave: ['Off for supper!'] };
    for (k in spots) { var nm = k, ln = h.lines[seatsKey[k] || (k === 'hub' ? 'chat' : k)]; if (ln) lines[nm] = ln; }
    lines.read = h.lines.rug; lines.sit = h.lines.desk;
    var pool = ['fire', 'stoolF0', 'stoolF1', 'stoolA0', 'stoolA1', 'stoolAN', 'stoolB0', 'stoolB1', 'shelf', 'win', 'chat', 'rug'];
    return {
      name: spec.name, role: h.name.charAt(0) + h.name.slice(1).toLowerCase() + ' student', look: spec.look, leaveAct: 'Heading off to supper', awayAct: 'Out of the common room',
      present: function () { return true; },
      start: function () { return spec.home; },
      spots: spots, edges: edges,
      next: function (at) { var o = pool.filter(function (s) { return s !== at; }); return pick(o); },
      lines: lines
    };
  }

  // ------------------------------------------------------------------ registering the four rooms
  function addPieces(sc, art, T0) {     // furniture with its own depth, so a person behind a table is drawn behind it
    var A = sc.A, cr = L.crisp;
    sc.boxes = Object.keys(art.pieces || {}).map(function (k) {
      cr(sc, T0 + 'pc-' + k, art.pieces[k]); var bx = art.boxes[k];
      var im = A(sc.add.image(0, 0, T0 + 'pc-' + k).setOrigin(0, 0).setDepth(100 + (bx.dep[0] + bx.dep[1]) * 10));
      return { x0: bx.b[0], y0: bx.b[1], x1: bx.b[2], y1: bx.b[3], img: im };
    });
  }
  function regHouse(h) {
    var T0 = 'gwi-' + h.key + '-', W = WALK[h.short] = makeWalk(h.short, SPOTS, EDGES);
    h.windowLine = function (t) { return L.nightOf(t != null ? t : 0.4).night > 0.5 ? h.win[1] : h.win[0]; };
    GW.Interior.addRoom({
      key: h.key, geom: GEOM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
      zonePoly: function () { return null; },
      title: h.title, sub: h.sub, subClosed: h.subClosed,
      paint: function () { return paintCommon(h); }, overlays: function () { return overlays(h); },
      closed: function () { return false; },
      windowLine: h.windowLine,
      build: function (sc, art) {
        var A = sc.A, cr = L.crisp;
        addPieces(sc, art, T0);
        sc.frames(cr(sc, T0 + 'fire', fireTex(art.flame)), 3, FW, FH); sc.fireAt = art.fireAt; sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
        sc.commonArt = art; ambOn(sc, 'bedroom');
      },
      tick: function (sc, dt, t, time) {
        sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff();
        if (sc.fire) sc.fire.setFrame('f' + (Math.floor(time / 110) % 3));
        if (sc.glow) sc.glow.setAlpha(0.88 + 0.12 * Math.sin(time / 230) + 0.04 * Math.sin(time / 97));
        walkTick(sc, W, dt, t);
      },
      people: h.students.map(function (s, i) { return personFor(h, s, i, W.spots, W.edges); })
    });
    HOUSES_REG.push(h.key);
  }
  var HOUSES_REG = [];
  HOUSES.forEach(regHouse);
  HOUSES.forEach(function (h) { h.eggs.forEach(function (e) { if (GW.Interior.EGGS) GW.Interior.EGGS.push({ id: e.id, room: h.key, label: e.label }); }); });
  GW.Interior._common = { rooms: HOUSES_REG, walk: WALK, defs: BYSHORT, spots: SPOTS };
})();
