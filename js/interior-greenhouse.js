/* Griffinwood Village - js/interior-greenhouse.js (v20)
 * Beyond the Academy Courtyard: the Glasshouse ('greenhouse') and the Hedge Maze ('hedge-maze'). Both noZone rooms registered with GW.Interior.addRoom().
 *  - courtyard far gate -> 'greenhouse' (left-wall door back to 'courtyard', green right-wall door on to 'hedge-maze'); the maze's left-wall gate goes back to 'greenhouse'.
 *  - Glasshouse: iron-and-glass walls (sky and weather through the panes, rain runs down the glass), potting benches, a grumpy fern, a confessing tomato,
 *    singing bulbs, a weather jar, a homesick palm. Head Gardener Mistress Hollyhock Fenn and Bram Thistle (garden duty) by day.
 *  - Hedge Maze: open-air, a seeded 8x7 maze of tall clipped hedges with a hidden 2x2 centre (sundial + bench) reached by one opening, a lying signpost,
 *    a topiary griffin in the farthest dead end. Hugo Bramble (lost first-year) and Alder Pruett (groundskeeper) by day; the maze-keeper hedgehog at night.
 *  - eggs: 'green-grumpy-fern', 'green-tomato-confession', 'green-weather-dome', 'maze-centre-sundial', 'maze-signpost-lies', 'maze-topiary-wink'.
 *  - Bestiary sightings: GW.Interior._lib.sight('glass-snail') (on the glass by day), ('maze-hedgehog') (in the maze at night).
 * Audio (optional): 'cottage' ambience in the Glasshouse, 'staircase' in the maze. Needs only interior.js. All art and characters original.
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

  // ================================================================== THE GLASSHOUSE
  var GH = { nx: 12, ny: 9, wh: 124 }, GDOOR = { u: 104, w: 24 }, MD = { u0: 150, u1: 176 }, PLINTH = 18, TOPB = 6;
  function ghPane(u, v, left, len) {           // is this wall pixel glass? (iron frame every 24px, two transoms, the doors sit in brick piers)
    if (v < PLINTH || v >= GH.wh - TOPB) return false;
    if ((u % 24) < 2 || u >= len - 1) return false;
    if ((v >= 56 && v < 59) || (v >= 94 && v < 97)) return false;
    if (left && u >= GDOOR.u - 4 && u < GDOOR.u + GDOOR.w + 4 && v < 58) return false;
    if (!left && u >= MD.u0 - 4 && u < MD.u1 + 4 && v < 62) return false;
    return true;
  }
  function ghFloor(ix, iy) {
    var cx = Math.floor(ix * 2), cy = Math.floor(iy * 2), fx = ix * 2 - cx, fy = iy * 2 - cy;
    if (fx < 0.07 || fy < 0.07) return '#8e7462';
    var h = hsh(cx + 40, cy + 9), c = ((cx + cy) & 1) ? '#c8704a' : '#b9633f';
    if (h > 0.82) c = mix(c, '#e8a070', 0.22); if (h < 0.1) c = mix(c, '#6a3a2a', 0.22); if (h > 0.95) c = mix(c, '#7a9a5a', 0.35);     // the odd mossy tile
    if (fy < 0.2 && fx > 0.12) c = mix(c, '#ffffff', 0.1);
    var pd = Math.hypot((ix - 9.1) * 1.2, iy - 7.4); if (pd < 0.55) c = mix(c, '#5a7a9a', 0.35 * (1 - pd / 0.55));   // a puddle by the tomato
    return c;
  }
  function ghWall(F, D, len, lit) {
    var left = !lit, u, v;
    // brick plinth with a stone cap
    F(0, 0, len, PLINTH, D('#9a4a32'));
    for (v = 0; v < PLINTH - 3; v += 4) { F(0, v, len, 1, D('#6e3424')); for (u = ((v / 4) & 1) * 5; u < len; u += 10) F(u, v, 1, 4, D('#6e3424')); for (u = 2; u < len; u += 10) if (hsh(u, v) < 0.25) F(u, v + 1, 6, 2, D('#b85c3e')); }
    F(0, PLINTH - 3, len, 3, D('#c9bca2')); F(0, PLINTH - 1, len, 1, D('#e2d6bc')); F(0, PLINTH - 3, len, 1, D('#8e8268'));
    // the default (day) glass, which the sky overlays repaint per time of day
    for (u = 0; u < len; u++) for (v = PLINTH; v < GH.wh; v++) if (ghPane(u, v, left, len)) F(u, v, 1, 1, mix('#a8dcea', '#d8f2f0', (v - PLINTH) / (GH.wh - PLINTH)));
    // iron glazing bars, painted a garden green
    var IR = '#2f4a40', IRH = '#5a8070';
    for (u = 0; u < len; u += 24) { F(u, PLINTH, 2, GH.wh - PLINTH, D(IR)); F(u + 1, PLINTH, 1, GH.wh - PLINTH, D(IRH)); }
    F(len - 1, PLINTH, 1, GH.wh - PLINTH, D(IR));
    [56, 94].forEach(function (tv) { F(0, tv, len, 3, D(IR)); F(0, tv + 2, len, 1, D(IRH)); });
    F(0, GH.wh - TOPB, len, TOPB, D(IR)); F(0, GH.wh - TOPB + 1, len, 1, D(IRH)); for (u = 6; u < len; u += 12) F(u, GH.wh - TOPB + 2, 3, 2, D('#c8a050'));
    for (u = 0; u < len; u += 24) { F(u + 4, 98, 1, 1, D(IR)); F(u + 20, 98, 1, 1, D(IR)); }
    // the door piers
    function pier(u0, u1, top) { F(u0, 0, u1 - u0, top, D('#9a4a32')); for (v = 0; v < top; v += 4) { F(u0, v, u1 - u0, 1, D('#6e3424')); for (u = u0 + ((v / 4) & 1) * 5; u < u1; u += 10) F(u, v, 1, 4, D('#6e3424')); } F(u0, top - 2, u1 - u0, 2, D('#c9bca2')); F(u0, top - 1, u1 - u0, 1, D('#e2d6bc')); }
    if (left) {
      pier(GDOOR.u - 4, GDOOR.u + GDOOR.w + 4, 58);
    } else {
      pier(MD.u0 - 4, MD.u1 + 4, 62);
      archF(F, MD.u0 - 2, MD.u1 - MD.u0 + 4, 0, 54, D('#c9bca2')); archF(F, MD.u0, MD.u1 - MD.u0, 0, 50, D('#2a3a2a'));
      archF(F, MD.u0 + 2, MD.u1 - MD.u0 - 4, 0, 47, D('#3f6a3a'));
      for (u = MD.u0 + 5; u < MD.u1 - 3; u += 4) F(u, 1, 1, 40, D('#2e5a2c'));
      F(MD.u0 + 2, 12, MD.u1 - MD.u0 - 4, 2, D('#2a2438')); F(MD.u0 + 2, 32, MD.u1 - MD.u0 - 4, 2, D('#2a2438'));
      F(MD.u0 + 6, 20, 2, 3, D(GOLDD)); F(MD.u0 + 6, 21, 1, 1, D(GOLD));
      F(MD.u0 + 8, 36, MD.u1 - MD.u0 - 16, 6, D('#5fa356')); F(MD.u0 + 9, 37, MD.u1 - MD.u0 - 18, 4, D('#7fc06a'));       // a little hedge-glimpse window in the door
    }
  }
  var GB = {            // furniture footprints (cells)
    potR: { x0: 1.9, y0: 0.3, x1: 8.2, y1: 1.1 }, benchL: { x0: 0.3, y0: 1.6, x1: 1.1, y1: 5.6 }, table: { x0: 4.2, y0: 3.4, x1: 7.6, y1: 5.4 },
    fern: { x0: 2.45, y0: 2.35, x1: 3.35, y1: 3.25 }, tomato: { x0: 9.5, y0: 5.7, x1: 10.3, y1: 6.5 }, palm: { x0: 10.6, y0: 2.8, x1: 11.4, y1: 3.6 },
    barrel: { x0: 0.35, y0: 0.35, x1: 1.15, y1: 1.15 }
  };
  var JAR = [6.9, 0.7], FERN = [2.9, 2.8], TOM = [9.9, 6.1], PALM = [11.0, 3.2], BULBS = { y0: 2.4, y1: 4.6 };
  function pot(g, cx, cy, rx, h, col, z0) {
    z0 = z0 || 0; var c0 = P(cx, cy, z0), c1 = P(cx, cy, z0 + h), rr = Math.round(rx * 16), ry = Math.round(rx * 8);
    shadowOn(g, cx, cy + 0.05, rr + 2, ry + 2);
    for (var z = 0; z <= h; z++) { var t = z / h, w = Math.round(rr * (0.78 + 0.22 * t)), q = P(cx, cy, z0 + z); disc(g, q[0], q[1], w, Math.max(1, Math.round(w / 2)), z === 0 ? OUT : mix(col, '#3a1a10', 0.35 * (1 - t))); R(g, q[0] - w, q[1], 1, 1, OUT); R(g, q[0] + w, q[1], 1, 1, OUT); }
    disc(g, c1[0], c1[1], rr + 1, ry + 1, OUT); disc(g, c1[0], c1[1], rr, ry, mix(col, '#ffffff', 0.15)); disc(g, c1[0], c1[1], rr - 2, Math.max(1, ry - 1), '#4a3022');
    R(g, c1[0] - rr + 2, c1[1] + 3, 2, h - 4, mix(col, '#ffffff', 0.3));
    return c1;
  }
  function frond(g, x, y, len, ang, col, col2) {
    for (var i = 0; i < len; i++) { var t = i / len, px = x + Math.cos(ang) * i, py = y + Math.sin(ang) * i + t * t * len * 0.35; R(g, Math.round(px), Math.round(py), 2, 1, i % 3 ? col : col2); if (i % 2 === 0 && i > 2) { R(g, Math.round(px - Math.sin(ang) * 3), Math.round(py + Math.cos(ang) * 1), 1, 2, col2); R(g, Math.round(px + Math.sin(ang) * 3), Math.round(py - 1), 1, 2, col); } }
  }
  function drawPotBench(g) {
    var B = GB.potR; shadowOn(g, (B.x0 + B.x1) / 2, 0.8, 100, 10);
    [B.x0 + 0.1, 4.0, 6.1, B.x1 - 0.25].forEach(function (x) { box(g, x, B.y0 + 0.1, x + 0.15, B.y1 - 0.1, 0, 13, '#8a5a34', '#7a4a2a', '#5a3420', false); });
    box(g, B.x0, B.y0, B.x1, B.y1, 4, 6, '#9a6a3e', '#7a4a2a', '#5a3420');            // a low shelf with sacks
    [[2.4, '#d8c090'], [5.2, '#c8b080'], [7.4, '#d0b888']].forEach(function (s) { puff(g, s[0], 0.4, s[0] + 0.7, 1.0, 6, 7, s[1], 0.3); });
    box(g, B.x0, B.y0, B.x1, B.y1, 13, 16, '#b88250', '#9a663e', '#7a4a2a');
    for (var k = 0; k < 7; k++) { var x = 2.25 + k * 0.62; if (Math.abs(x - JAR[0]) < 0.45) continue; var c = pot(g, x, 0.7, 0.2, 6, '#c8704a', 16); var col = ['#5fa356', '#6aae52', '#4a8a3a'][k % 3]; R(g, c[0], c[1] - 6, 1, 6, '#3f7a34'); R(g, c[0] - 3, c[1] - 7, 3, 2, col); R(g, c[0] + 1, c[1] - 9, 3, 2, col); if (k % 3 === 1) R(g, c[0] - 1, c[1] - 11, 3, 3, '#f08a9a'); }
    // the weather jar: a glass dome with a tiny cloud raining on one seedling
    var j = P(JAR[0], JAR[1], 16); disc(g, j[0], j[1] + 1, 7, 3, OUT); disc(g, j[0], j[1] + 1, 6, 2, '#6a4a32');
    for (var yy = 0; yy < 16; yy++) { var w = Math.round(6 * Math.sqrt(Math.max(0, 1 - Math.pow(yy / 16, 2)))); R(g, j[0] - w - 1, j[1] - yy, 1, 1, 'rgba(40,60,70,0.9)'); R(g, j[0] + w, j[1] - yy, 1, 1, 'rgba(40,60,70,0.9)'); R(g, j[0] - w, j[1] - yy, w * 2, 1, 'rgba(200,236,244,0.35)'); }
    R(g, j[0] - 2, j[1] - 17, 4, 1, OUT); R(g, j[0] - 1, j[1] - 18, 2, 1, GOLDD); R(g, j[0] - 4, j[1] - 13, 1, 6, 'rgba(255,255,255,0.8)');
    R(g, j[0], j[1] - 4, 1, 4, '#3f7a34'); R(g, j[0] - 2, j[1] - 5, 2, 1, '#6aae52'); R(g, j[0] + 1, j[1] - 6, 2, 1, '#6aae52');
    R(g, j[0] - 3, j[1] - 13, 7, 3, '#e8eef4'); R(g, j[0] - 2, j[1] - 14, 4, 1, '#ffffff'); R(g, j[0] - 3, j[1] - 10, 7, 1, '#a8b4c4');
  }
  function drawBenchL(g) {
    var B = GB.benchL; shadowOn(g, 0.8, 3.6, 16, 34);
    [B.y0 + 0.1, 3.5, B.y1 - 0.25].forEach(function (y) { box(g, B.x0 + 0.1, y, B.x1 - 0.1, y + 0.15, 0, 13, '#8a5a34', '#7a4a2a', '#5a3420', false); });
    box(g, B.x0, B.y0, B.x1, B.y1, 13, 16, '#b88250', '#9a663e', '#7a4a2a');
    // the tray of singing bulbs (their mouths are animated on top)
    box(g, 0.4, BULBS.y0, 1.0, BULBS.y1, 16, 18, '#6a4a32', '#5a3a26', '#4a2c1c');
    for (var k = 0; k < 6; k++) { var c = P(0.7, BULBS.y0 + 0.2 + k * 0.36, 18); disc(g, c[0], c[1] - 3, 3, 3, OUT); disc(g, c[0], c[1] - 3, 2, 2, ['#e8d8c0', '#d8b8d8', '#f0e0b0'][k % 3]); R(g, c[0], c[1] - 9, 1, 4, '#4a8a3a'); R(g, c[0] - 1, c[1] - 10, 3, 1, '#6aae52'); }
    pot(g, 0.7, 5.15, 0.25, 7, '#b9633f', 16); var q = P(0.7, 5.15, 23); for (var f = 0; f < 5; f++) frond(g, q[0], q[1], 8, -2.6 + f * 0.55, '#5f9f48', '#3f7a34');
    pot(g, 0.7, 1.95, 0.22, 6, '#c8704a', 16); var q2 = P(0.7, 1.95, 22); R(g, q2[0] - 4, q2[1] - 5, 9, 4, '#4a8a3a'); R(g, q2[0] - 2, q2[1] - 7, 2, 2, '#f2c44e'); R(g, q2[0] + 1, q2[1] - 6, 2, 2, '#f2c44e');
  }
  function drawTable(g) {
    var B = GB.table; table(g, B.x0, B.y0, B.x1, B.y1, 13, '#c8a070', '#a07850', '#805a3a', '#7a4a2a');
    [[4.6, 3.8], [5.2, 3.8], [4.6, 4.4], [5.2, 4.4]].forEach(function (p, k) { var c = P(p[0], p[1], 17); R(g, c[0] - 6, c[1] - 3, 12, 4, '#5a3a26'); R(g, c[0] - 5, c[1] - 3, 10, 2, '#4a3022'); for (var s = 0; s < 3; s++) { R(g, c[0] - 4 + s * 3, c[1] - 6, 1, 3, '#4a8a3a'); R(g, c[0] - 5 + s * 3, c[1] - 7, 2, 1, '#7fc06a'); } });
    var t = P(6.0, 4.2, 17); pot(g, 6.0, 4.2, 0.25, 7, '#c8704a', 17); R(g, t[0] - 1, t[1] - 18, 2, 10, '#3f7a34'); disc(g, t[0], t[1] - 20, 4, 3, '#c8a0f0'); disc(g, t[0], t[1] - 21, 2, 1, '#e8d0ff');
    var b = P(6.9, 3.9, 17); R(g, b[0] - 6, b[1] - 3, 12, 4, OUT); R(g, b[0] - 5, b[1] - 3, 10, 3, '#3f5a8a'); R(g, b[0] - 5, b[1] - 3, 10, 1, '#f4e8c8');          // the planting ledger
    var tr = P(7.1, 4.9, 17); line(g, tr[0] - 5, tr[1], tr[0] + 3, tr[1] - 3, '#9aa6b4'); R(g, tr[0] + 3, tr[1] - 4, 3, 2, '#8a5a34');                          // a trowel
    var w = P(6.6, 5.0, 17); R(g, w[0] - 4, w[1] - 6, 8, 6, OUT); R(g, w[0] - 3, w[1] - 5, 6, 4, '#7a9aaa'); line(g, w[0] + 3, w[1] - 5, w[0] + 7, w[1] - 8, '#5a7a8a'); R(g, w[0] - 2, w[1] - 8, 4, 2, '#5a7a8a');   // a watering can
  }
  function drawFern(g) {
    var c = pot(g, FERN[0], FERN[1], 0.42, 14, '#b9633f');
    for (var f = 0; f < 11; f++) { var a = -Math.PI + 0.15 + f * 0.28; frond(g, c[0], c[1] - 1, 16 + (f % 3) * 3, a, f % 2 ? '#4a8a3a' : '#5fa356', '#2f5a2a'); }
    // the grumpy face, low in the fronds: two cross eyebrows and a frown
    R(g, c[0] - 6, c[1] - 9, 4, 1, OUT); R(g, c[0] + 3, c[1] - 9, 4, 1, OUT); R(g, c[0] - 5, c[1] - 7, 2, 2, OUT); R(g, c[0] + 4, c[1] - 7, 2, 2, OUT);
    R(g, c[0] - 2, c[1] - 3, 5, 1, OUT); R(g, c[0] - 3, c[1] - 2, 1, 1, OUT); R(g, c[0] + 3, c[1] - 2, 1, 1, OUT);
  }
  function drawTomato(g) {
    var c = pot(g, TOM[0], TOM[1], 0.38, 12, '#a85a3a');
    [-6, 0, 6].forEach(function (dx) { R(g, c[0] + dx, c[1] - 40, 1, 40, '#b8a070'); }); R(g, c[0] - 7, c[1] - 30, 15, 1, '#9a8060'); R(g, c[0] - 7, c[1] - 16, 15, 1, '#9a8060');
    for (var k = 0; k < 18; k++) { var lx = c[0] - 8 + (k * 7) % 17, ly = c[1] - 8 - (k * 5) % 32; R(g, lx, ly, 3, 2, k % 2 ? '#4a8a3a' : '#5f9f48'); R(g, lx + 1, ly - 1, 1, 1, '#2f5a2a'); }
    [[-5, -20, 2], [5, -28, 2], [4, -12, 2]].forEach(function (t) { disc(g, c[0] + t[0], c[1] + t[1], t[2] + 1, t[2] + 1, OUT); disc(g, c[0] + t[0], c[1] + t[1], t[2], t[2], '#d84a3a'); });
    // the big one, with a face
    var bx = c[0] - 1, by = c[1] - 33; disc(g, bx, by, 6, 5, OUT); disc(g, bx, by, 5, 4, '#e8503c'); R(g, bx - 3, by - 3, 2, 1, '#ff9a80'); R(g, bx - 1, by - 7, 3, 2, '#3f7a34');
    R(g, bx - 2, by - 1, 1, 1, OUT); R(g, bx + 2, by - 1, 1, 1, OUT); R(g, bx - 1, by + 2, 3, 1, OUT); R(g, bx - 4, by + 1, 2, 1, '#ff7a70'); R(g, bx + 3, by + 1, 2, 1, '#ff7a70');
  }
  function drawPalm(g) {
    var c = pot(g, PALM[0], PALM[1], 0.42, 13, '#8a5a34');
    R(g, c[0] - 4, c[1] + 2, 9, 1, '#5a3420'); R(g, c[0] - 4, c[1] + 7, 9, 1, '#5a3420');
    for (var z = 0; z < 40; z++) R(g, c[0] - 2 + Math.round(Math.sin(z * 0.08) * 2), c[1] - z, 4, 1, z % 4 ? '#9a7a50' : '#7a5a3a');
    var top = [c[0] - 2 + Math.round(Math.sin(3.2) * 2) + 2, c[1] - 40];
    for (var f = 0; f < 8; f++) frond(g, top[0], top[1], 22, -Math.PI + 0.1 + f * 0.42, f % 2 ? '#3f7a34' : '#5f9f48', '#2f5a2a');
  }
  function drawBarrel(g) {
    var B = GB.barrel, c = P(0.75, 0.75); shadowOn(g, 0.75, 0.8, 14, 7);
    for (var z = 0; z < 20; z++) { var w = 12 + (z > 3 && z < 17 ? 1 : 0), q = P(0.75, 0.75, z); disc(g, q[0], q[1], w, 6, z === 0 ? OUT : (z % 7 === 2 ? '#3a3a42' : '#8a5a34')); R(g, q[0] - w, q[1], 1, 1, OUT); R(g, q[0] + w, q[1], 1, 1, OUT); }
    var t = P(0.75, 0.75, 20); disc(g, t[0], t[1], 13, 7, OUT); disc(g, t[0], t[1], 12, 6, '#7a4a2a'); disc(g, t[0], t[1], 10, 5, '#4a7aa0'); R(g, t[0] - 4, t[1] - 2, 5, 1, '#8ab8d8');
  }
  function ghPaint(cfg) {
    L.setGeom(GH); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({ seed: 8820, noWindow: true, door: { none: true, u0: GDOOR.u }, postsR: [], postsL: [], floorFn: ghFloor, wallPaint: ghWall,
      planks: ['#c8704a', '#b9633f', '#8e7462', '#8e7462', '#e8a070'] });
    var g = K.g, gg = K.gg, art = K.art;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    art.pieces = {}; art.boxes = {};
    function bx(o) { return [o.x0, o.y0, o.x1, o.y1]; }
    pieceInto(art, g, 'barrel', bx(GB.barrel), [GB.barrel.x1, GB.barrel.y1], drawBarrel);
    pieceInto(art, g, 'potR', [GB.potR.x0, GB.potR.y0, GB.potR.x1, 0.7], [GB.potR.x0 + 0.4, 0.7], drawPotBench);   // v21.1: against the back wall, everyone is in front of it (a low key keeps the fern and the walkers in order)
    pieceInto(art, g, 'benchL', [GB.benchL.x0, GB.benchL.y0, 0.7, GB.benchL.y1], [0.7, GB.benchL.y0 + 0.4], drawBenchL);   // v21.1: same, against the left wall
    pieceInto(art, g, 'fern', bx(GB.fern), [GB.fern.x1, GB.fern.y1], drawFern);
    pieceInto(art, g, 'palm', bx(GB.palm), [GB.palm.x1, GB.palm.y1], drawPalm);
    pieceInto(art, g, 'table', [GB.table.x0, GB.table.y0, GB.table.x1, GB.table.y1 - 0.5], [GB.table.x1, GB.table.y1], drawTable);
    pieceInto(art, g, 'tomato', bx(GB.tomato), [GB.tomato.x1, GB.tomato.y1], drawTomato);
    // glows: the singing bulbs' tray and the lamps hung on the glazing bars
    var bq = P(0.7, 3.5, 22); halo(gg, bq[0], bq[1], 26, '#f2d8ff', 0.4);
    art.lamps = [];          // lanterns hung on the glazing bars (drawn as sprites, so they sit in front of the painted glass)
    [P(3.0, 0.05, 92), P(6.6, 0.05, 92), P(0.05, 3.4, 92)].forEach(function (q) { halo(gg, q[0], q[1], 40, '#ffc060', 0.5); art.lamps.push(q); });
    // ---- eggs
    var fr = rect3(GB.fern.x0, GB.fern.y0, GB.fern.x1, GB.fern.y1, 0, 34, 2);
    art.eggs['green-grumpy-fern'] = { sx: fr.x + fr.w - 4, sy: fr.y + 2 };
    add({ x: fr.x, y: fr.y, w: fr.w, h: fr.h, egg: 'green-grumpy-fern', kind: 'parch', text: 'The fern in the big pot glares at you from under two very bushy fronds. "Yes, I am a fern. No, I will not be repotted. Yes, I saw what you did to the cactus." It harrumphs, which a fern should not be able to do.' });
    var tr = rect3(GB.tomato.x0, GB.tomato.y0, GB.tomato.x1, GB.tomato.y1, 0, 50, 2);
    art.eggs['green-tomato-confession'] = { sx: tr.x + tr.w - 3, sy: tr.y + 4 };
    add({ x: tr.x, y: tr.y, w: tr.w, h: tr.h, egg: 'green-tomato-confession', text: 'The biggest tomato blushes even redder and whispers: "I have something to confess. I am... a fruit. I have been a fruit this whole time. Please do not put me in the fruit salad. I would not survive the shame."' });
    var j = P(JAR[0], JAR[1], 16), jr = { x: j[0] - 9, y: j[1] - 21, w: 18, h: 23 };
    art.eggs['green-weather-dome'] = { sx: j[0] + 7, sy: j[1] - 20 };
    add({ x: jr.x, y: jr.y, w: jr.w, h: jr.h, egg: 'green-weather-dome', text: 'A glass dome with its own weather inside: one small cloud, raining steadily on one small seedling. The label says "PRIVATE FORECAST: DRIZZLE, WITH A CHANCE OF GROWING." The seedling looks smug.' });
    // ---- the rest of the clickables
    var pr = rect3(GB.potR.x0, GB.potR.y0, GB.potR.x1, GB.potR.y1, 0, 30, 2), bl = rect3(GB.benchL.x0, GB.benchL.y0, GB.benchL.x1, GB.benchL.y1, 0, 30, 2), tb = rect3(GB.table.x0, GB.table.y0, GB.table.x1, GB.table.y1, 0, 30, 2);
    add({ x: pr.x, y: pr.y + 10, w: pr.w, h: pr.h - 10, texts: ['The potting bench: a row of seedlings in clay pots, each with a tiny name-label. "GERALD". "ALSO GERALD". "NOT GERALD".', 'Sacks of compost under the bench. One is labelled "SPECIAL MIX - DO NOT ASK". Something in it is humming.'] });
    add({ x: bl.x, y: bl.y + 8, w: bl.w, h: bl.h - 8, texts: ['A tray of singing bulbs. They are working on a round. Two of them have not noticed it is a round and keep finishing early.', 'The singing bulbs hum a low note together. A sign: "PLEASE DO NOT CLAP. THEY GET OVER-EXCITED AND SPROUT."'] });
    add({ x: tb.x, y: tb.y + 6, w: tb.w, h: tb.h - 6, texts: ['The planting table: seed trays, a ledger, a trowel and a watering can with a small dent shaped like a forehead.', 'The ledger reads: "MONDAY - WATERED EVERYTHING. TUESDAY - FERN COMPLAINED. WEDNESDAY - FERN STILL COMPLAINING."'] });
    var pa = rect3(GB.palm.x0, GB.palm.y0, GB.palm.x1, GB.palm.y1, 0, 70, 2);
    add({ x: pa.x, y: pa.y, w: pa.w, h: pa.h, texts: ['A potted palm, far from home and very brave about it. Its label says "TROPICAL. HOMESICK. PLEASE SAY SOMETHING ABOUT BEACHES."', 'The palm leans towards the warmest pane of glass like a cat towards a hearth.'] });
    var ba = rect3(GB.barrel.x0, GB.barrel.y0, GB.barrel.x1, GB.barrel.y1, 0, 22, 2);
    add({ x: ba.x, y: ba.y, w: ba.w, h: ba.h, texts: ['A rain barrel fed by a pipe from the glass roof. Rain is collected here, thanked, and given to the plants.', 'The rain barrel. A frog lives in it and considers itself the head of maintenance.'] });
    // ---- the glass walls themselves
    var gr = wallRect('R', 26, 140, 62, 110), gl = wallRect('L', 4, 96, 62, 110);
    add({ x: gr.x, y: gr.y, w: gr.w, h: gr.h, texts: ['Through the glass: the hedge maze, neat as a crossword and twice as cross.', 'The panes are fogged at the bottom where the plants breathe. Somebody has written "HELP, I AM A FERN" in the mist, in very grumpy handwriting.'] });
    add({ x: gl.x, y: gl.y, w: gl.w, h: gl.h, texts: ['Through the glass: the courtyard, and a sparrow on the study table staring back at you.', 'Glass from floor to roof. On sunny days the glasshouse is as warm as a teapot, and about as patient.'] });
    // ---- the two doors and their plaques
    var dA = P(0.05, (GDOOR.u + GDOOR.w) / 16, 0), dB = P(0.05, GDOOR.u / 16, 0), dT = P(0.05, GDOOR.u / 16, 55);
    var pl = plaqueCanvas(['COURT', 'YARD'], GOLDH), pc = P(0.05, (GDOOR.u + GDOOR.w / 2) / 16, 50); g.drawImage(pl, Math.round(pc[0] - pl.width / 2), Math.round(pc[1] - pl.height / 2));
    art.statics.unshift({ id: 'court-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'courtyard', 'The door back to the Academy Courtyard.', (dA[0] + dB[0]) / 2, dT[1]); } });
    var md = wallRect('R', MD.u0, MD.u1, 0, 52), mp = plaqueCanvas(['MAZE'], GOLDH), mc = P((MD.u0 + MD.u1) / 32, 0.05, 57); g.drawImage(mp, Math.round(mc[0] - mp.width / 2), Math.round(mc[1] - mp.height / 2));
    art.statics.unshift({ id: 'maze-door', x: md.x, y: md.y, w: md.w, h: md.h, stop: true, fn: function (sc) { goRoom(sc, 'hedge-maze', 'A green door into the hedges. A sign: "MAZE CLOSED FOR TRIMMING. ALSO FOR FINDING THE LAST GROUP."', md.x + md.w / 2, md.y); } });
    art.mazeDoor = md;
    // positions for the animated bits
    art.jarAt = P(JAR[0], JAR[1], 16); art.bulbs = []; for (var k = 0; k < 6; k++) art.bulbs.push(P(0.7, BULBS.y0 + 0.2 + k * 0.36, 18));
    L.finishKit(K); cfg.art = art; return art;
  }
  function ghOverlays(cfg) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function wall(kind, left) {
      var len = (left ? NY : NX) * 16, w = mk(len, WH), g = w.g, night = kind === 'night', dusk = kind === 'dusk', u, v;
      for (u = 0; u < len; u++) {
        var hedge = 26 + Math.round(3 * Math.sin(u * 0.13) + 2 * Math.sin(u * 0.41 + 1)), hill = 34 + Math.round(5 * Math.sin(u * 0.05 + (left ? 2 : 0)));
        for (v = PLINTH; v < WH; v++) {
          if (!ghPane(u, v, left, len)) continue;
          var f = (v - PLINTH) / (WH - PLINTH), col = night ? mix('#2a3466', '#101438', f) : dusk ? mix('#f6b07a', '#6a5aa0', f) : mix('#c8eaf6', '#7ab8e6', f);
          if (!left && v < hedge) col = night ? ((u + v) % 5 ? '#1a3a2a' : '#224a32') : dusk ? ((u + v) % 5 ? '#4a6a3a' : '#5a7a44') : ((u * 3 + v) % 7 ? '#4f8f48' : '#6aae52');      // the maze beyond the back glass
          else if (left && v < hill) col = night ? '#1c2a40' : dusk ? '#7a6a7a' : ((u + v * 2) % 9 ? '#a8a090' : '#bfb298');                                                         // the courtyard wall beyond the side glass
          if (left && v >= hill && v < hill + 22 && u > 50 && u < 62) col = night ? '#2a2a50' : dusk ? '#9a7a8a' : '#c8bca2';                                                      // a far academy tower
          if (night && hsh(u, v + (left ? 9 : 0)) < 0.006 && v > (left ? hill + 22 : hedge + 6)) col = '#fff6d8';
          col = mix(col, night ? '#30405a' : '#e8fbf6', 0.14);                                       // the glass tint
          if (((u * 2 + v * 3) % 41) < 2 && v > 30) col = mix(col, '#ffffff', night ? 0.12 : 0.4);   // reflections
          if (v < PLINTH + 7 && hsh(u * 3, v) < 0.35) col = mix(col, '#ffffff', 0.25);              // condensation along the bottom
          R(g, u, WH - 1 - v, 1, 1, col);
        }
      }
      if (!left && night) { discF(function (x, y, w2, h2, c) { R(g, x, y, w2, h2, c); }, 84, WH - 104, 4, '#fff2c0'); }
      if (!left && dusk) { discF(function (x, y, w2, h2, c) { R(g, x, y, w2, h2, c); }, 118, WH - 46, 5, '#ffd070'); }
      var Lc = mk(G.RW, G.RH); shearInto(Lc, w.c, left); return Lc;
    }
    ['day', 'dusk', 'night'].forEach(function (kd) { var A = wall(kd, false), B = wall(kd, true), Z = mk(G.RW, G.RH); Z.g.drawImage(A.c, 0, 0); Z.g.drawImage(B.c, 0, 0); out[kd] = Z.c; });
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = GDOOR.u, ow = GDOOR.w;          // the door ajar: a glimpse of the sunny courtyard
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#8fc4ea'); R(dw.g, hu + 2, WH - 16, ow - 4, 14, '#5f9f48'); R(dw.g, hu + 6, WH - 22, 8, 8, '#c9bca2');
    R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + ow - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, ow, 2, '#4a2c1c');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH);       // sunlight through the glass: two broad slanted beams
    poly(S2.g, [P(2.0, 0, 110), P(4.4, 0, 110), P(6.8, 6.0, 0), P(4.0, 6.2, 0)], 'rgba(255,244,200,0.22)');
    poly(S2.g, [P(0, 2.0, 110), P(0, 4.2, 110), P(6.0, 7.0, 0), P(4.4, 5.4, 0)], 'rgba(255,244,200,0.16)');
    out.shaft = S2.c; return out;
  }
  var GS = {
    door: { x: 0.7, y: 7.25, face: 'left' }, entry: { x: 1.9, y: 7.05 }, hub: { x: 4.0, y: 6.6 },
    potR0: { x: 2.6, y: 1.6, face: 'right', anim: 'reach', wait: [4500, 7000] }, potR1: { x: 4.6, y: 1.6, face: 'right', anim: 'reach', wait: [4500, 7000] }, potR2: { x: 6.4, y: 1.6, face: 'right', anim: 'reach', wait: [4500, 7000] },
    benchL0: { x: 1.65, y: 2.6, face: 'left', anim: 'reach', wait: [4500, 7000] }, benchL1: { x: 1.65, y: 4.4, face: 'left', anim: 'reach', wait: [4500, 7000] },
    table0: { x: 5.9, y: 2.85, face: 'down', anim: 'read', wait: [7000, 11000] }, table1: { x: 5.9, y: 6.0, face: 'up', anim: 'reach', wait: [4500, 7000] }, table2: { x: 8.2, y: 4.4, face: 'left', anim: 'reach', wait: [4500, 7000] },
    fern: { x: 2.9, y: 3.85, face: 'up', anim: 'idle', wait: [3500, 5500] }, tomato: { x: 9.9, y: 7.15, face: 'up', anim: 'reach', wait: [4500, 7000] },
    palm: { x: 10.0, y: 4.3, face: 'right', anim: 'idle', wait: [3500, 5500] }, front: { x: 8.0, y: 7.8, face: 'down', anim: 'idle', wait: [3500, 5500] }
  };
  var GS_EDGES = { door: ['entry'], entry: ['door', 'hub'], hub: ['entry'] };
  var GH_PEOPLE = [
    { name: 'Mistress Hollyhock Fenn', role: 'Head Gardener', look: personLook('gh-holly', 0xe8c4a0, 0xd8d4cc, 0x4a7a3a, 0xc8a060, { apron: 0xd8ccac, kerchief: true }), mode: 'day', from: 0.24, to: 0.78, home: 'table0', mine: 'table0',
      acts: { table0: 'Writing up the planting ledger', table1: 'Pricking out seedlings', table2: 'Pricking out seedlings', potR0: 'Potting on', potR1: 'Potting on', potR2: 'Checking the weather jar', benchL0: 'Conducting the singing bulbs', benchL1: 'Conducting the singing bulbs', fern: 'Negotiating with the fern', tomato: 'Inspecting the tomatoes', palm: 'Telling the palm about beaches', front: 'Admiring the glass', hub: 'Pottering' },
      lines: { table0: ['Monday, watered. Tuesday, the fern complained. I am noticing a pattern.', 'Ledger, ink, trowel. A gardener\'s three swords.'], table1: ['Gently, gently. Seedlings bruise like poets.'], fern: ['I am not repotting you. I am only LOOKING at the pot. Stop sulking.', 'The fern and I have an understanding. The understanding is that it is wrong.'], tomato: ['That one is blushing again. It thinks I do not know. Everybody knows.'], benchL0: ['And a-one, a-two... no, the tall bulb comes in on THREE.'], benchL1: ['Lovely. A little flat in the middle. The middle bulb has a cold.'], potR2: ['The jar is drizzling. Splendid. That seedling is spoilt rotten.'], palm: ['Sand. Waves. Coconuts. There. Feel better?'], front: ['Every pane cleaned by hand. By MY hand. Mind your fingerprints.'], hub: ['Mind the puddle. It is a feature.'],
        arrive: ['Good morning, my darlings! Who is thirsty? Not you, fern. You are always thirsty.'], click: ['Wipe your boots and do not tickle the bulbs.', 'This glasshouse is older than the Academy\'s oldest teacher, and much better tempered.'], leave: ['Lights down, my darlings. Sleep tight. No growing without supervision.'] } },
    { name: 'Bram Thistle', role: 'Second-year student (garden duty)', look: personLook('gh-bram', 0xf2ceac, 0x8a5a2a, 0x3f7a8a, 0xd8c898, { short: true }), mode: 'day', from: 0.30, to: 0.70, home: 'potR1', mine: 'potR1',
      acts: { potR0: 'Watering the seedlings', potR1: 'Watering the seedlings', potR2: 'Watering the seedlings', benchL0: 'Watering the bulbs (carefully)', benchL1: 'Watering the bulbs (carefully)', table1: 'Labelling seed trays', table2: 'Labelling seed trays', fern: 'Being glared at by the fern', tomato: 'Watering the tomatoes', palm: 'Watering the palm', front: 'Refilling the watering can', hub: 'Carrying the watering can' },
      lines: { potR1: ['Gerald, Also Gerald, Not Gerald. I named them. I regret nothing.'], potR0: ['A little drink for you. And you. And... you are a stone. Sorry.'], fern: ['It is looking at me. Why is it looking at me.'], tomato: ['The big tomato keeps trying to tell me something. I keep watering it instead.'], benchL0: ['If I water them while they sing, they gargle. It is horrible. It is wonderful.'], palm: ['Do palms like rain? This one likes being told it is brave.'], front: ['The can leaks. Or my aim is bad. One of those.'], hub: ['Slosh, slosh.'],
        arrive: ['Garden duty! Better than Charms. Plants do not set homework.'], click: ['Mistress Fenn says plants grow faster if you talk to them. I have run out of things to say.', 'The maze is through that green door. I went in once. I came out on Thursday.'], leave: ['Duty done! Wet socks, happy plants.'] } }
  ];

  // ================================================================== THE HEDGE MAZE
  var HM = { nx: 13, ny: 11, wh: 124 }, MCOLS = 8, MROWS = 7, PX = HM.nx / MCOLS, PY = HM.ny / MROWS, HT = 0.4, HH = 22, FH = 12, MDOOR = { u: 126, w: 24 }, ENTRY_ROW = 5;
  var PLAZA = { c0: 3, c1: 4, r0: 2, r1: 3 };
  function inPlaza(c, r) { return c >= PLAZA.c0 && c <= PLAZA.c1 && r >= PLAZA.r0 && r <= PLAZA.r1; }
  function cellC(c, r) { return { x: (c + 0.5) * PX, y: (r + 0.5) * PY }; }
  var MAZE = (function build() {          // a seeded perfect maze around a hidden 2x2 centre with one way in, the farthest corner from the gate
    var rnd = L.rng(20251), open = {}, seen = {}, c, r;
    function key(a, b, c2, d) { return a < c2 || (a === c2 && b < d) ? a + ',' + b + '|' + c2 + ',' + d : c2 + ',' + d + '|' + a + ',' + b; }
    function nb(c1, r1) { return [[c1 + 1, r1], [c1 - 1, r1], [c1, r1 + 1], [c1, r1 - 1]].filter(function (p) { return p[0] >= 0 && p[1] >= 0 && p[0] < MCOLS && p[1] < MROWS && !inPlaza(p[0], p[1]); }); }
    var stack = [[0, ENTRY_ROW]]; seen['0,' + ENTRY_ROW] = 1;
    while (stack.length) {
      var cur = stack[stack.length - 1], cand = nb(cur[0], cur[1]).filter(function (p) { return !seen[p[0] + ',' + p[1]]; });
      if (!cand.length) { stack.pop(); continue; }
      var nx = cand[Math.floor(rnd() * cand.length)]; open[key(cur[0], cur[1], nx[0], nx[1])] = 1; seen[nx[0] + ',' + nx[1]] = 1; stack.push(nx);
    }
    for (c = PLAZA.c0; c <= PLAZA.c1; c++) for (r = PLAZA.r0; r <= PLAZA.r1; r++) { if (c < PLAZA.c1) open[key(c, r, c + 1, r)] = 1; if (r < PLAZA.r1) open[key(c, r, c, r + 1)] = 1; }
    // distances from the entrance, then a single opening into the centre from the farthest neighbouring cell
    var dist = {}, q = [[0, ENTRY_ROW]]; dist['0,' + ENTRY_ROW] = 0;
    while (q.length) { var p = q.shift(); nb(p[0], p[1]).forEach(function (n) { var k = n[0] + ',' + n[1]; if (dist[k] == null && open[key(p[0], p[1], n[0], n[1])]) { dist[k] = dist[p[0] + ',' + p[1]] + 1; q.push(n); } }); }
    var best = null, bd = -1;
    for (c = PLAZA.c0; c <= PLAZA.c1; c++) for (r = PLAZA.r0; r <= PLAZA.r1; r++) [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].forEach(function (n) { if (inPlaza(n[0], n[1]) || n[0] < 0 || n[1] < 0 || n[0] >= MCOLS || n[1] >= MROWS) return; var d = dist[n[0] + ',' + n[1]]; if (d > bd) { bd = d; best = [c, r, n[0], n[1]]; } });
    open[key(best[0], best[1], best[2], best[3])] = 1;
    // the hedges: one segment per closed cell edge (the back sides are the room's own hedge walls; the front sides get a low border)
    var segs = [];
    for (c = 0; c < MCOLS; c++) for (r = 0; r < MROWS; r++) {
      if (c < MCOLS - 1 && !open[key(c, r, c + 1, r)]) segs.push({ x0: (c + 1) * PX - HT / 2, x1: (c + 1) * PX + HT / 2, y0: Math.max(0, r * PY - HT / 2), y1: Math.min(HM.ny, (r + 1) * PY + HT / 2), h: HH });
      if (r < MROWS - 1 && !open[key(c, r, c, r + 1)]) segs.push({ x0: Math.max(0, c * PX - HT / 2), x1: Math.min(HM.nx, (c + 1) * PX + HT / 2), y0: (r + 1) * PY - HT / 2, y1: (r + 1) * PY + HT / 2, h: HH });
    }
    for (c = 0; c < MCOLS; c++) segs.push({ x0: c * PX, x1: (c + 1) * PX, y0: HM.ny - 0.22, y1: HM.ny, h: FH, front: 1 });
    for (r = 0; r < MROWS; r++) segs.push({ x0: HM.nx - 0.22, x1: HM.nx, y0: r * PY, y1: (r + 1) * PY, h: FH, front: 1 });
    // dead ends (one opening) away from the entrance and the centre: the farthest one gets the topiary griffin
    var dead = [];
    for (c = 0; c < MCOLS; c++) for (r = 0; r < MROWS; r++) {
      if (inPlaza(c, r) || (c === 0 && r === ENTRY_ROW)) continue;
      var outs = [[c + 1, r, 1, 0], [c - 1, r, -1, 0], [c, r + 1, 0, 1], [c, r - 1, 0, -1]].filter(function (n) { return n[0] >= 0 && n[1] >= 0 && n[0] < MCOLS && n[1] < MROWS && open[key(c, r, n[0], n[1])]; });
      if (outs.length === 1) dead.push({ c: c, r: r, dx: outs[0][2], dy: outs[0][3], d: dist[c + ',' + r] || 0 });
    }
    dead.sort(function (a, b) { return b.d - a.d; });
    var topi = dead.filter(function (dd) { return !(best[2] === dd.c && best[3] === dd.r); })[0];
    return { open: open, key: key, segs: segs, dist: dist, door: best, dead: dead, topi: topi };
  })();
  var PLZ = { x: (PLAZA.c0 + PLAZA.c1 + 1) / 2 * PX, y: (PLAZA.r0 + PLAZA.r1 + 1) / 2 * PY };
  var SUNDIAL = { x0: PLZ.x - 0.35, y0: PLZ.y - 0.35, x1: PLZ.x + 0.35, y1: PLZ.y + 0.35 };
  var TOPI = (function () { var t = MAZE.topi, cc = cellC(t.c, t.r), x = cc.x - t.dx * 0.18, y = cc.y - t.dy * 0.18; return { x: x, y: y, b: { x0: x - 0.3, y0: y - 0.3, x1: x + 0.3, y1: y + 0.3 }, view: { x: cc.x + t.dx * 0.42, y: cc.y + t.dy * 0.42 }, dx: t.dx, dy: t.dy }; })();
  var SIGN = (function () {         // the signpost stands at the first junction past the gate
    var c = 0, r = ENTRY_ROW, prev = null, k;
    for (k = 0; k < 20; k++) {
      var outs = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(function (n) { return n[0] >= 0 && n[1] >= 0 && n[0] < MCOLS && n[1] < MROWS && MAZE.open[MAZE.key(c, r, n[0], n[1])] && !(prev && prev[0] === n[0] && prev[1] === n[1]); });
      if (outs.length !== 1) break;
      prev = [c, r]; c = outs[0][0]; r = outs[0][1];
    }
    var cc = cellC(c, r), x = cc.x + PX / 2 - HT / 2 - 0.28, y = cc.y - PY / 2 + HT / 2 + 0.28;      // tucked into the cell's far corner
    return { c: c, r: r, x: x, y: y, b: { x0: x - 0.12, y0: y - 0.12, x1: x + 0.12, y1: y + 0.12 } };
  })();
  var BENCH = (function () {         // a stone bench in the centre, against a closed side
    return { x0: PLAZA.c0 * PX + HT / 2 + 0.1, y0: PLAZA.r0 * PY + HT / 2 + 0.05, x1: PLAZA.c0 * PX + HT / 2 + 1.5, y1: PLAZA.r0 * PY + HT / 2 + 0.5 };
  })();
  function nearHedge(ix, iy, m) { for (var i = 0; i < MAZE.segs.length; i++) { var s = MAZE.segs[i]; if (ix > s.x0 - m && ix < s.x1 + m && iy > s.y0 - m && iy < s.y1 + m) return true; } return ix < m * 0.8 || iy < m * 0.8; }
  function hmFloor(ix, iy) {
    var h = hsh(Math.floor(ix * 11), Math.floor(iy * 11)), d = Math.hypot(ix - PLZ.x, iy - PLZ.y), plaza = ix > PLAZA.c0 * PX && ix < (PLAZA.c1 + 1) * PX && iy > PLAZA.r0 * PY && iy < (PLAZA.r1 + 1) * PY;
    if (plaza) {
      if (d < 1.15) { var a = Math.atan2(iy - PLZ.y, ix - PLZ.x), ring = Math.floor(d / 0.38), seg = Math.floor((a + Math.PI) / (Math.PI * 2) * (6 + ring * 6)), fr = d / 0.38 - ring; if (fr < 0.12) return '#8e8268'; var cc = ['#d6cab0', '#c9bca2', '#bfb298'][(ring + seg) % 3]; return h > 0.8 ? mix(cc, '#ffffff', 0.12) : cc; }
      var g0 = (Math.floor(ix * 1.6 + iy * 1.6) & 1) ? '#6aae52' : '#5f9f48'; if (hsh(Math.floor(ix * 13) + 5, Math.floor(iy * 13)) < 0.03) return ['#f2c44e', '#f2f2f2', '#f08a9a'][Math.floor(h * 3)]; return h < 0.5 ? g0 : mix(g0, '#4a8a3a', 0.3);
    }
    if (nearHedge(ix, iy, 0.32)) return h < 0.5 ? '#4a7a3a' : (h < 0.85 ? '#3f6f34' : '#5a8a44');
    var c = h < 0.33 ? '#d8c8a0' : h < 0.66 ? '#ccbc94' : '#e0d2ac'; if (h > 0.96) c = '#a89a80'; if (h < 0.02) c = '#f2e8cc';
    return c;
  }
  function hedgeTop(u) { return 74 + Math.round(2 * Math.sin(u * 0.31) + 1.5 * Math.sin(u * 0.83 + 1)); }
  function hmWall(F, D, len, lit) {
    var u, v, left = !lit;
    for (u = 0; u < len; u++) {
      var top = hedgeTop(u);
      for (v = 0; v < top; v++) {
        var h = hsh(u * 3 + (left ? 7 : 0), v * 5), clump = Math.sin(u * 0.45 + Math.floor(v / 5) * 1.7) > 0.3;
        var c = clump ? '#4a8a3c' : '#3f7a34'; if (h < 0.12) c = '#2f5a2a'; else if (h > 0.9) c = '#6aae52'; else if (h > 0.84) c = '#5f9f48';
        if (v > top - 3) c = v === top - 1 ? '#7fc06a' : '#5fa356';
        if (v < 4) c = mix(c, '#1c2a1c', 0.4 * (1 - v / 4));
        F(u, v, 1, 1, D(c));
      }
    }
    for (var k = 0; k < (left ? 16 : 22); k++) { var fu = (hsh(k, left ? 3 : 4) * len) | 0, fv = 8 + ((hsh(k + 9, 2) * 58) | 0); F(fu, fv, 2, 2, D(['#f2f2f2', '#f08a9a', '#f2c44e'][k % 3])); }
    if (left) {     // the arch cut in the hedge around the gate back to the glasshouse
      archF(F, MDOOR.u - 5, MDOOR.w + 10, 0, 58, D('#1f3a1c')); archF(F, MDOOR.u - 3, MDOOR.w + 6, 0, 54, D('#2a4a26'));
    }
  }
  function drawHedgeSeg(g, s) {
    var base = s.front ? '#4a8a3c' : '#47853a';
    shadowOn(g, (s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2 + 0.12, Math.max(8, (s.x1 - s.x0) * 15), Math.max(5, (s.y1 - s.y0) * 7));
    puff(g, s.x0, s.y0, s.x1, s.y1, 0, s.h, base, 0.12);
    var n = Math.round(((s.x1 - s.x0) + (s.y1 - s.y0)) * 9), k;
    for (k = 0; k < n; k++) {
      var t = (k + 0.5) / n, h = hsh(Math.round(s.x0 * 10) + k, Math.round(s.y0 * 10));
      var x = s.x0 + (s.x1 - s.x0) * (s.x1 - s.x0 > s.y1 - s.y0 ? t : h), y = s.y0 + (s.y1 - s.y0) * (s.x1 - s.x0 > s.y1 - s.y0 ? h : t);
      var p = P(x, y, s.h + 0.5); R(g, p[0] - 1, p[1], 3, 1, h < 0.5 ? '#6aae52' : '#7fc06a');
      var fx = s.x1 - s.x0 > s.y1 - s.y0 ? x : s.x0 + 0.02, fy = s.x1 - s.x0 > s.y1 - s.y0 ? s.y1 - 0.02 : y, q = P(fx, fy, 3 + h * (s.h - 6));
      if (s.x1 - s.x0 > s.y1 - s.y0) R(g, q[0], q[1], 2, 2, h < 0.3 ? '#2f5a2a' : h < 0.7 ? '#5f9f48' : '#3f7a34');
      var q2 = P(s.x1 - 0.02, s.y0 + (s.y1 - s.y0) * t, 3 + hsh(k, 7) * (s.h - 6)); if (s.y1 - s.y0 >= s.x1 - s.x0) R(g, q2[0], q2[1], 2, 2, hsh(k, 8) < 0.4 ? '#2f5a2a' : '#5f9f48');
    }
  }
  function drawSundial(g) {
    var c = PLZ; shadowOn(g, c.x, c.y + 0.1, 16, 8);
    puff(g, SUNDIAL.x0, SUNDIAL.y0, SUNDIAL.x1, SUNDIAL.y1, 0, 5, '#c9bca2', 0.3);
    puff(g, c.x - 0.15, c.y - 0.15, c.x + 0.15, c.y + 0.15, 5, 14, '#bfb298', 0.3);
    puff(g, c.x - 0.3, c.y - 0.3, c.x + 0.3, c.y + 0.3, 19, 3, '#d6cab0', 0.25);
    var t = P(c.x, c.y, 22); disc(g, t[0], t[1], 8, 4, '#c8a050'); disc(g, t[0], t[1], 7, 3, '#e8c878');
    for (var k = 0; k < 12; k++) { var a = k / 12 * Math.PI * 2; R(g, Math.round(t[0] + Math.cos(a) * 6), Math.round(t[1] + Math.sin(a) * 2.6), 1, 1, '#7a5a2a'); }
    poly(g, [[t[0] - 1, t[1]], [t[0] + 1, t[1]], [t[0] + 1, t[1] - 7]], '#6a4a2a');
  }
  function drawBench2(g) {
    var B = BENCH; shadowOn(g, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2 + 0.05, 26, 8);
    box(g, B.x0 + 0.05, B.y0 + 0.1, B.x0 + 0.3, B.y1 - 0.05, 0, 8, '#bfb298', '#a89c84', '#8e8270', false); box(g, B.x1 - 0.3, B.y0 + 0.1, B.x1 - 0.05, B.y1 - 0.05, 0, 8, '#bfb298', '#a89c84', '#8e8270', false);
    box(g, B.x0, B.y0 + 0.12, B.x1, B.y1, 8, 11, '#d8ccb4', '#a89c84', '#8e8270'); box(g, B.x0, B.y0, B.x1, B.y0 + 0.14, 11, 20, '#cbbfa6', '#b0a48a', '#8e8270');
  }
  function drawTopiary(g) {
    var x = TOPI.x, y = TOPI.y; shadowOn(g, x, y + 0.1, 12, 6);
    puff(g, x - 0.28, y - 0.28, x + 0.28, y + 0.28, 0, 6, '#8a5a34', 0.3);                     // the planter box
    puff(g, x - 0.2, y - 0.2, x + 0.2, y + 0.2, 6, 12, '#c9bca2', 0.3);                     // a stone pedestal, so it peeps over the hedges
    var b = P(x, y, 18), G1 = '#7fc06a', G2 = '#a8dc84', G3 = '#3f7a34';
    disc(g, b[0], b[1] - 8, 9, 7, G3); disc(g, b[0], b[1] - 8, 8, 6, G1); disc(g, b[0] - 2, b[1] - 10, 4, 3, G2);      // body
    disc(g, b[0] + 6, b[1] - 18, 5, 5, G3); disc(g, b[0] + 6, b[1] - 18, 4, 4, G1); R(g, b[0] + 10, b[1] - 18, 4, 2, G3); R(g, b[0] + 10, b[1] - 17, 3, 1, '#c8a050');   // head + beak (a brass beak tip)
    R(g, b[0] + 4, b[1] - 25, 2, 4, G1); R(g, b[0] + 7, b[1] - 25, 2, 4, G1);                                                                                    // ear tufts
    for (var k = 0; k < 7; k++) { R(g, b[0] - 9 - k, b[1] - 16 - k * 2, 6, 2, k % 2 ? G1 : G2); }                                                             // the raised wing
    R(g, b[0] - 7, b[1] - 2, 2, 4, G1); R(g, b[0] + 3, b[1] - 2, 2, 4, G1); R(g, b[0] - 12, b[1] - 8, 4, 2, G1); R(g, b[0] - 14, b[1] - 10, 2, 2, G2);          // legs, tail tuft
    R(g, b[0] + 7, b[1] - 19, 1, 1, OUT);                                                                                                                      // the eye (it winks on top)
  }
  function drawSign(g) {
    var p = P(SIGN.x, SIGN.y, 0); shadowOn(g, SIGN.x, SIGN.y + 0.05, 6, 3);
    R(g, p[0] - 1, p[1] - 34, 3, 34, OUT); R(g, p[0], p[1] - 33, 1, 33, '#8a5a34');
    [[-14, -32, 1], [2, -27, 0], [-12, -22, 1], [1, -17, 0]].forEach(function (a) { R(g, p[0] + a[0], p[1] + a[1], 13, 5, OUT); R(g, p[0] + a[0] + 1, p[1] + a[1] + 1, 11, 3, '#e0c890'); R(g, p[0] + a[0] + (a[2] ? 0 : 12), p[1] + a[1] + 2, 1, 1, OUT); R(g, p[0] + a[0] + 3, p[1] + a[1] + 2, 6, 1, '#6a4a2a'); });
  }
  function hmPaint(cfg) {
    L.setGeom(HM); if (cfg.art && !cfg.art._freed) return cfg.art;
    var K = L.roomKit({ seed: 9931, noWindow: true, door: { none: true, u0: MDOOR.u }, postsR: [], postsL: [], floorFn: hmFloor, wallPaint: hmWall, planks: ['#d8c8a0', '#ccbc94', '#a89a80', '#a89a80', '#e0d2ac'] });
    var g = K.g, gg = K.gg, art = K.art;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    art.pieces = {}; art.boxes = {};
    var items = MAZE.segs.map(function (s, i) { return { k: 'h' + i, b: [s.x0, s.y0, s.x1, s.y1], fn: function (q) { drawHedgeSeg(q, s); } }; });
    items.push({ k: 'sundial', b: [SUNDIAL.x0, SUNDIAL.y0, SUNDIAL.x1, SUNDIAL.y1], fn: drawSundial });
    items.push({ k: 'bench', b: [BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y0 + 0.2], dep: [BENCH.x1, BENCH.y1], fn: drawBench2 });
    items.push({ k: 'topiary', b: [TOPI.b.x0, TOPI.b.y0, TOPI.b.x1, TOPI.b.y1], fn: drawTopiary });
    items.push({ k: 'sign', b: [SIGN.b.x0, SIGN.b.y0, SIGN.b.x1, SIGN.b.y1], fn: drawSign });
    items.sort(function (a, b) { return (a.b[2] + a.b[3]) - (b.b[2] + b.b[3]); });
    items.forEach(function (it) { pieceInto(art, g, it.k, it.b, it.dep || [it.b[2], it.b[3]], it.fn); });
    // lanterns on posts at the four corners of the centre
    art.lamps = [];
    [[PLAZA.c0 * PX + 0.45, (PLAZA.r1 + 1) * PY - 0.45], [(PLAZA.c1 + 1) * PX - 0.45, PLAZA.r0 * PY + 0.45]].forEach(function (p) { var q = P(p[0], p[1], 0); halo(gg, q[0], q[1] - 30, 30, '#ffc060', 0.55); R(g, q[0], q[1] - 28, 1, 28, OUT); R(g, q[0] - 3, q[1] - 34, 7, 7, OUT); R(g, q[0] - 2, q[1] - 33, 5, 5, '#ffe9a0'); art.lamps.push(p); });
    // ---- eggs
    var sd = rect3(SUNDIAL.x0, SUNDIAL.y0, SUNDIAL.x1, SUNDIAL.y1, 0, 26, 3);
    art.eggs['maze-centre-sundial'] = { sx: sd.x + sd.w - 4, sy: sd.y + 2 };
    add({ x: sd.x, y: sd.y, w: sd.w, h: sd.h, egg: 'maze-centre-sundial', text: function (sc) { return 'You found the centre! The sundial here tells the time in excuses. Its shadow points to: "' + ['NEARLY LUNCH', 'TOO EARLY TO SAY', 'FIVE MORE MINUTES', 'THE BUS WAS LATE', 'A CLOUD DID IT'][Math.floor((sc.curT || 0) * 5) % 5] + '". A plaque: "TIME IS A HEDGE. YOU ARE IN IT."'; } });
    var sg = rect3(SIGN.b.x0 - 0.3, SIGN.b.y0 - 0.3, SIGN.b.x1 + 0.3, SIGN.b.y1 + 0.3, 0, 36, 2);
    art.eggs['maze-signpost-lies'] = { sx: sg.x + sg.w - 3, sy: sg.y + 2 };
    add({ x: sg.x, y: sg.y, w: sg.w, h: sg.h, egg: 'maze-signpost-lies', text: 'A signpost with four arms, all pointing different ways. They read "CENTRE", "CENTRE", "DEFINITELY CENTRE" and "NOT THIS WAY (IT IS THIS WAY)". Underneath: "SIGNS MAINTAINED BY THE GROUNDSKEEPER\'S SENSE OF HUMOUR."' });
    var tp = rect3(TOPI.b.x0, TOPI.b.y0, TOPI.b.x1, TOPI.b.y1, 0, 46, 3);
    art.eggs['maze-topiary-wink'] = { sx: tp.x + tp.w - 3, sy: tp.y + 2 };
    add({ x: tp.x, y: tp.y, w: tp.w, h: tp.h, egg: 'maze-topiary-wink', fn: function (sc) { if (sc.hm) sc.hm.wink = 900; }, text: 'A topiary griffin, clipped to perfection, rearing up at the end of a dead end. As you look at it, one leafy eye closes in a slow, unmistakable wink. You look again. It is a hedge. A hedge that looks very pleased with itself.' });
    art.topiEye = P(TOPI.x, TOPI.y, 18); art.topiEye = [art.topiEye[0] + 7, art.topiEye[1] - 19];
    var bn = rect3(BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 22, 2);
    add({ x: bn.x, y: bn.y + 6, w: bn.w, h: bn.h - 6, texts: ['A stone bench at the heart of the maze. Carved on it: "WELL DONE. NOW FIND THE WAY OUT." Below, in another hand: "TRY LEFT." Below that: "DON\'T TRY LEFT."', 'The bench is warm. Somebody has left a sandwich with a note: "FOR WHOEVER GETS HERE NEXT. YOU HAVE EARNED IT. IT IS CHEESE."'] });
    MAZE.segs.forEach(function (s) { if (s.front) return; var r = rect3(s.x0, s.y0, s.x1, s.y1, 0, s.h, 0); add({ x: r.x, y: r.y + 2, w: r.w, h: Math.max(6, r.h * 0.55), texts: ['A tall clipped hedge. It rustles. It is definitely not moving when you are not looking.', 'The hedge is trimmed as flat as a tabletop. A tiny sign in it: "PLEASE DO NOT CUT THROUGH. WE WILL KNOW."', 'Yew. Very old, very neat and very good at hiding the centre.', 'A sparrow pops out of the hedge, looks at you, and goes back in. It knows the way. It is not telling.'] }); });
    // ---- the gate back to the glasshouse
    var dA = P(0.05, (MDOOR.u + MDOOR.w) / 16, 0), dB = P(0.05, MDOOR.u / 16, 0), dT = P(0.05, MDOOR.u / 16, 55);
    var pl = plaqueCanvas(['GLASS', 'HOUSE'], GOLDH), pc = P(0.05, (MDOOR.u + MDOOR.w / 2) / 16, 62); g.drawImage(pl, Math.round(pc[0] - pl.width / 2), Math.round(pc[1] - pl.height / 2));
    art.statics.unshift({ id: 'glass-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'greenhouse', 'The gate back to the Glasshouse.', (dA[0] + dB[0]) / 2, dT[1]); } });
    L.finishKit(K); cfg.art = art; return art;
  }
  function hmOverlays(cfg) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function sky(kind, left) {
      var len = (left ? NY : NX) * 16, w = mk(len, WH), g = w.g, night = kind === 'night', dusk = kind === 'dusk', u, v, k;
      for (u = 0; u < len; u++) {
        var top = hedgeTop(u), hill = top + 5 + Math.round(3 * Math.sin(u * 0.06 + (left ? 1 : 3)));
        for (v = top; v < WH; v++) {
          var f = (v - top) / (WH - top), col = night ? mix('#2a2a62', '#0e0e30', f) : dusk ? mix('#f6b07a', '#5a4a9a', f) : mix('#bfe2fa', '#6aa8e6', f);
          if (v < hill) col = night ? '#16204a' : dusk ? '#6a4a7a' : '#8fb2c8';
          var rt = top + 24 - Math.abs(u - 142) * 0.5;
          if (left && u > 112 && u < 172 && v < rt) {          // the glasshouse roof peeping over the hedge: green iron bars, glass panes, a ridge
            var bar = (u % 8) === 0 || v >= rt - 1.5 || ((v - top) % 9) === 0, lit = hsh(Math.floor(u / 8), Math.floor((v - top) / 9)) < 0.3;
            col = bar ? (night ? '#1a2a24' : '#2f4a40') : night ? (lit ? '#b89a58' : '#2a3a4a') : dusk ? '#e8c0a8' : mix('#cfeee8', '#9ad0d8', (v - top) / 24);
          }
          R(g, u, WH - 1 - v, 1, 1, col);
        }
      }
      if (!left) { for (var t2 = 0; t2 < 2; t2++) { var u0 = [36, 140][t2], wd = [10, 14][t2], hh = [22, 32][t2]; for (u = 0; u < wd; u++) for (v = 0; v < hh; v++) R(g, u0 + u, WH - 1 - (hedgeTop(u0) + 4 + v), 1, 1, night ? '#2a2a50' : dusk ? '#9a7a8a' : '#c8bca2'); for (k = 0; k < 10; k++) { var rw = Math.round(wd / 2 + 1 - k * (wd / 2 + 1) / 10); R(g, u0 + wd / 2 - rw, WH - 1 - (hedgeTop(u0) + 4 + hh + k), rw * 2, 1, night ? '#3a2a50' : dusk ? '#7a4a6a' : '#6a5a9a'); } } }
      if (night) { for (k = 0; k < 40; k++) { var su = Math.floor(hsh(k, left ? 3 : 8) * (len - 2)), sv = hedgeTop(su) + 16 + Math.floor(hsh(k + 50, left ? 5 : 9) * 30); R(g, su, WH - 1 - sv, 1, 1, k % 4 ? '#fff6d8' : '#ffd070'); } if (!left) discF(function (x, y, w2, h2, c) { R(g, x, y, w2, h2, c); }, 104, WH - 112, 4, '#fff2c0'); }
      else for (k = 0; k < 3; k++) { var cu = (left ? 14 : 20) + k * (left ? 50 : 62), cv = 106 + (k * 5) % 10, cw = 14 + (k * 5) % 8; R(g, cu, WH - cv, cw, 3, dusk ? 'rgba(255,200,170,0.85)' : 'rgba(255,255,255,0.9)'); R(g, cu + 3, WH - cv - 2, cw - 6, 2, dusk ? 'rgba(255,214,184,0.85)' : 'rgba(255,255,255,0.9)'); }
      var Lc = mk(G.RW, G.RH); shearInto(Lc, w.c, left); return Lc;
    }
    ['day', 'dusk', 'night'].forEach(function (kd) { var A = sky(kd, false), B = sky(kd, true), Z = mk(G.RW, G.RH); Z.g.drawImage(A.c, 0, 0); Z.g.drawImage(B.c, 0, 0); out[kd] = Z.c; });
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = MDOOR.u, ow = MDOOR.w;          // the gate ajar: warm glasshouse light
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#c8e8e0'); R(dw.g, hu + 2, WH - 14, ow - 4, 12, '#b9633f'); R(dw.g, hu + 5, WH - 30, 6, 16, '#5f9f48');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(3, 0, 80), P(6, 0, 80), P(10, 7, 0), P(6.5, 7.5, 0)], 'rgba(255,240,180,0.16)'); out.shaft = S2.c;
    return out;
  }
  // spots: every cell centre (the walkers' wander points), a few hedge-clipping places, the centre, the topiary's admirer spot
  var HS = (function () {
    var o = { door: { x: 0.45, y: (ENTRY_ROW + 0.5) * PY, face: 'left' }, entry: { x: 0.95, y: (ENTRY_ROW + 0.5) * PY } }, c, r;
    for (c = 0; c < MCOLS; c++) for (r = 0; r < MROWS; r++) { if (inPlaza(c, r) || (c === 0 && r === ENTRY_ROW)) continue; var cc = cellC(c, r); o['c' + c + '_' + r] = { x: cc.x, y: cc.y, face: 'down', anim: 'idle', wait: [2500, 4500] }; }
    o.centre = { x: PLZ.x + 0.55, y: PLZ.y + 0.7, face: 'up', anim: 'idle', wait: [5000, 8000] };
    o.benchSit = { x: (BENCH.x0 + BENCH.x1) / 2, y: BENCH.y0 + 0.32, face: 'down', anim: 'sit', z: 9, wait: [8000, 12000] };
    o.topiary = { x: TOPI.view.x, y: TOPI.view.y, face: TOPI.dx > 0 || TOPI.dy < 0 ? 'left' : 'right', anim: 'idle', wait: [3500, 5000] };
    // clipping spots: a cell centre nudged towards one of its closed sides
    var n = 0;
    for (c = 0; c < MCOLS && n < 9; c++) for (r = 0; r < MROWS && n < 9; r++) {
      if (inPlaza(c, r) || (c + r) % 3 !== 1 || (c === 0 && r === ENTRY_ROW)) continue;
      var cc2 = cellC(c, r), sides = [[1, 0, 'right'], [0, 1, 'left'], [-1, 0, 'left'], [0, -1, 'right']].filter(function (s) { var n2 = [c + s[0], r + s[1]]; return n2[0] >= 0 && n2[1] >= 0 && n2[0] < MCOLS && n2[1] < MROWS && !MAZE.open[MAZE.key(c, r, n2[0], n2[1])] && !(s[0] < 0 && c === 0) && !(s[1] < 0 && r === 0); });
      if (!sides.length) continue; var sd = sides[0];
      o['clip' + n] = { x: cc2.x + sd[0] * 0.18, y: cc2.y + sd[1] * 0.18, face: sd[2], anim: 'reach', wait: [5000, 8000] }; n++;
    }
    return o;
  })();
  var HS_EDGES = { door: ['entry'], entry: ['door'] };
  function hmActs(base, extra) { var o = {}, k; for (k in HS) { if (/^c\d/.test(k)) o[k] = base; } for (k in extra) o[k] = extra[k]; return o; }
  var HM_PEOPLE = [
    { name: 'Hugo Bramble', role: 'First-year student (lost)', look: personLook('hm-hugo', 0xf2ceac, 0xe0b060, 0x7a4a8a, 0xd8c898, { short: true, glasses: true }), mode: 'day', from: 0.28, to: 0.74, home: 'c1_4', mine: null, wander: true,
      acts: hmActs('Lost in the maze (again)', { centre: 'Accidentally at the centre', benchSit: 'Resting at the centre, very surprised', topiary: 'Staring at the topiary griffin', entry: 'Back at the start. Again.' }),
      lines: { centre: ['The centre! I found it! I have no idea how! I am never leaving!', 'Wait, is this the centre? Has anyone seen the way out?'], benchSit: ['A bench. A sandwich. A note saying "TRY LEFT". I do not trust it.'], topiary: ['Did that hedge just wink at me? Hedges do not wink. Do hedges wink?'], entry: ['I am back at the gate. I have walked in a perfect circle. Twice.'],
        arrive: ['Right. This time I am keeping my left hand on the hedge. It is a famous trick. Probably.'], click: ['Which way is the centre? Do not tell me. Actually, do tell me.', 'I have been in here since the second bell. My shadow has gone home without me.', 'The signpost lied to me. All four arms of it.'], leave: ['A bell! Somewhere! I will follow it! Through the hedge if I have to!'], idle: ['Left. No, right. No... hedge.', 'I have seen this corner before. I have named it Kevin.', 'If I shout, will someone come? HELLO? ... the hedge said hello back. Unsettling.'] } },
    { name: 'Alder Pruett', role: 'Groundskeeper', look: personLook('hm-alder', 0xdcae86, 0x8a8a80, 0x5a6a3a, 0x8a5a34, { hat: 0x6a5a3a, apron: 0x8a7a5a }), mode: 'day', from: 0.24, to: 0.66, home: 'clip0', mine: null, clipper: true,
      acts: hmActs('Walking the paths', { centre: 'Sweeping the centre', benchSit: 'Taking a well-earned sit', topiary: 'Touching up the topiary griffin' }),
      lines: { centre: ['Every day I sweep the centre. Every day there is one sandwich crust. Nobody ever admits to it.'], benchSit: ['Forty years of hedges. The hedges are winning.'], topiary: ['Mind the griffin. He bites, if you count rustling as biting.'], clip: ['Snip. Snip. There. Now it is crooked the other way.', 'A hedge must be clipped flat. Flat as a fact.', 'If you see a first-year in here, point him at the gate. Gently.'],
        arrive: ['Morning. Shears sharp, hedges sharper.'], click: ['The maze has a good many dead ends, one centre, and one first-year who lives here now.', 'The signpost? My little joke. I have been laughing for twelve years.'], leave: ['Shears away. The hedges can grow in peace till morning.'] } }
  ];
  (function () { HM_PEOPLE[1].acts = (function (a) { for (var k in HS) if (/^clip/.test(k)) a[k] = 'Clipping the hedges'; return a; })(HM_PEOPLE[1].acts); var ln = HM_PEOPLE[1].lines; for (var k in HS) if (/^clip/.test(k)) ln[k] = ln.clip; ln.hub = ln.clip; })();
  (function () { var ln = HM_PEOPLE[0].lines; for (var k in HS) if (/^c\d/.test(k)) ln[k] = ln.idle; })();

  // ================================================================== people (shared spec -> person)
  function mkPerson(spec, SP, EDG, mineList) {
    var spots = cloneSpots(SP, spec.acts), edges = cloneEdges(EDG);
    var pool0 = Object.keys(spots).filter(function (k2) { return ['door', 'entry'].indexOf(k2) < 0 && spec.acts[k2] && (mineList.indexOf(k2) < 0 || k2 === spec.mine); });
    if (spec.clipper) pool0 = pool0.filter(function (k2) { return !/^c\d/.test(k2) || hsh(k2.length, k2.charCodeAt(1)) < 0.3; });
    return {
      name: spec.name, role: spec.role, look: spec.look, leaveAct: spec.leaveAct || 'Heading off', awayAct: spec.awayAct || 'Not here just now',
      present: function (t) { return spec.mode === 'night' ? (L.nightOf(t).night > 0.8) : inDay(t, spec.from, spec.to); },
      start: function () { return spec.home; }, spots: spots, edges: edges,
      next: function (at) { if (spec.mine && at !== spec.mine && Math.random() < 0.5) return spec.mine; var pool = pool0.filter(function (s) { return s !== at; }); return pick(pool); },
      lines: spec.lines
    };
  }

  // ================================================================== animated bits
  function snailSheet() { return tex(26, 8, function (g) { for (var f = 0; f < 2; f++) { var ox = f * 13; R(g, ox + 1, 6, 10 + f, 2, OUT); R(g, ox + 2, 6, 8 + f, 1, '#d8e0c8'); R(g, ox + 9 + f, 4, 2, 2, '#d8e0c8'); R(g, ox + 10 + f, 3, 1, 1, OUT); R(g, ox + 11 + f, 2, 1, 2, '#c8d0b8'); disc(g, ox + 5, 3, 4, 3, 'rgba(60,90,110,0.9)'); disc(g, ox + 5, 3, 3, 2, 'rgba(190,236,250,0.55)'); R(g, ox + 4, 2, 2, 1, '#ffffff'); R(g, ox + 5, 3, 1, 1, 'rgba(120,180,200,0.9)'); } }); }
  function hogSheet() { return tex(28, 10, function (g) { for (var f = 0; f < 2; f++) { var ox = f * 14; disc(g, ox + 6, 6, 6, 4, OUT); disc(g, ox + 6, 6, 5, 3, '#7a5a3a'); for (var k = 0; k < 7; k++) R(g, ox + 2 + k, 2 + (k % 2), 1, 2, '#4a3020'); disc(g, ox + 11, 7, 2, 2, OUT); disc(g, ox + 11, 7, 1, 1, '#d8b890'); R(g, ox + 13, 7, 1, 1, OUT); R(g, ox + 11, 6, 1, 1, OUT); R(g, ox + 3 + f, 9, 2, 1, OUT); R(g, ox + 8 - f, 9, 2, 1, OUT); } }); }
  function rainSheet() { return tex(16, 8, function (g) { for (var f = 0; f < 2; f++) { var ox = f * 8; for (var k = 0; k < 3; k++) R(g, ox + 1 + k * 3, (k + f * 2) % 5, 1, 2, 'rgba(120,170,230,0.95)'); } }); }
  function mouthSheet() { return tex(8, 3, function (g) { R(g, 1, 1, 2, 1, OUT); R(g, 4, 0, 3, 3, OUT); R(g, 5, 1, 1, 1, '#a8433f'); }); }
  var SNAIL_LINES = ['A glass snail on the inside of a pane. Its shell is perfectly see-through. Inside the shell: a very tidy little room. It has a rug.', 'The glass snail is cleaning the glass, slowly, one wet stripe at a time. Mistress Fenn calls it "the window service".', 'You can see right through its shell. It can see right through you. It is not impressed.'];
  var HOG_LINES = ['The maze-keeper: a hedgehog in a tiny night patrol. It knows every turning, and it is not saying.', 'The hedgehog snuffles past, nose down, trundling the whole maze in the dark like a very small night watchman.', 'It stops, looks at you, and points its nose firmly towards the exit. Then the other exit. Then it sneezes.'];
  function ghBuild(sc, art, T0) {
    var A = sc.A, cr = L.crisp, k;
    addPieces(sc, art, T0);
    if (GW.RoomSeason) GW.RoomSeason.attach(sc, art, { T0: T0, bg: false, pieces: false });   // v21.1: only the view through the glass changes with the season (inside it is always summer)
    cr(sc, T0 + 'snail', snailSheet()); sc.frames(sc.textures.get(T0 + 'snail'), 2, 13, 8);
    cr(sc, T0 + 'rain', rainSheet()); sc.frames(sc.textures.get(T0 + 'rain'), 2, 8, 8);
    cr(sc, T0 + 'mouth', mouthSheet()); sc.frames(sc.textures.get(T0 + 'mouth'), 2, 4, 3);
    cr(sc, T0 + 'note', noteSheet()); sc.frames(sc.textures.get(T0 + 'note'), 2, 7, 7);
    cr(sc, T0 + 'drop', dropTex());
    var st = sc.gh = { u: 40, v: 74, dir: 1, seen: 0, sighted: false, noteT: 1500, notes: [], drops: [] };
    st.snail = A(sc.add.image(0, 0, T0 + 'snail', 'f0').setOrigin(0.5, 1).setDepth(103));
    cr(sc, T0 + 'lamp', tex(7, 14, function (g) { R(g, 3, 0, 1, 6, OUT); R(g, 0, 5, 7, 7, OUT); R(g, 1, 6, 5, 5, '#ffe9a0'); R(g, 2, 7, 2, 3, '#fff6d0'); R(g, 1, 12, 5, 2, OUT); }));
    art.lamps.forEach(function (q) { A(sc.add.image(q[0], q[1] + 4, T0 + 'lamp').setOrigin(0.5, 1).setDepth(104)); });
    st.rain = A(sc.add.image(art.jarAt[0], art.jarAt[1] - 9, T0 + 'rain', 'f0').setOrigin(0.5, 0).setDepth(100 + (GB.potR.x0 + 0.4 + 0.7) * 10 + 2));   // v21.1: just above the bench piece
    st.mouths = art.bulbs.map(function (b) { return A(sc.add.image(b[0], b[1] - 3, T0 + 'mouth', 'f0').setOrigin(0.5, 0.5).setDepth(100 + (0.7 + GB.benchL.y0 + 0.4) * 10 + 2)); });   // v21.1
    for (k = 0; k < 4; k++) st.notes.push({ im: A(sc.add.image(0, 0, T0 + 'note', 'f' + (k % 2)).setOrigin(0.5, 1).setDepth(5200).setAlpha(0)), life: 0 });
    for (k = 0; k < 30; k++) { var lft = k % 3 === 0, wu = lft ? 4 + Math.random() * 90 : 26 + Math.random() * 110; st.drops.push({ left: lft, u: wu, v: 30 + Math.random() * 80, sp: 0.008 + Math.random() * 0.01, im: A(sc.add.image(0, 0, T0 + 'drop').setOrigin(0.5, 0).setDepth(104).setAlpha(0)) }); }
    sc.dyn.push(function (ax, ay) { var s = st.snail; if (s.alpha > 0.5 && Math.abs(ax - s.x) < 10 && ay > s.y - 12 && ay < s.y + 3) return { kind: 'static', s: { x: s.x - 10, y: s.y - 12, w: 20, h: 14, texts: SNAIL_LINES, fn: function () { L.sight('glass-snail'); } } }; return null; });
    ambOn(sc, 'cottage');
  }
  function ghTick(sc, dt, t, time) {
    if (GW.RoomSeason) GW.RoomSeason.tick(sc, dt);
    var st = sc.gh, nk = night01(t), wet = wetNow(), k;
    // the glass snail crawls slowly along the back glass, and back again
    st.u += st.dir * dt * 0.004; if (st.u > 140) st.dir = -1; if (st.u < 28) st.dir = 1;
    var sp = wp('R', st.u, st.v + Math.sin(st.u * 0.05) * 6); st.snail.setPosition(Math.round(sp[0]), Math.round(sp[1])); st.snail.setFlipX(st.dir < 0); st.snail.setFrame('f' + (Math.floor(time / 600) % 2)); st.snail.setAlpha(nk > 0.7 ? 0.6 : 1);
    if (nk < 0.6) { st.seen += dt; if (st.seen > 4000 && !st.sighted) { st.sighted = true; L.sight('glass-snail'); } }
    st.rain.setFrame('f' + (Math.floor(time / 180) % 2));
    // the singing bulbs: mouths open in turn, the odd note floats up (louder by day)
    st.mouths.forEach(function (m, i) { m.setFrame(Math.floor(time / 420 + i * 0.7) % 3 === 0 ? 'f1' : 'f0'); });
    st.noteT -= dt; if (st.noteT <= 0) { st.noteT = (nk > 0.6 ? 2600 : 1200) + Math.random() * 1500; var free = st.notes.filter(function (n) { return n.life <= 0; })[0]; if (free) { var b = sc.classArt.bulbs[(Math.random() * 6) | 0]; free.x = b[0]; free.y = b[1] - 6; free.life = 1800; } }
    st.notes.forEach(function (n) { if (n.life <= 0) { n.im.setAlpha(0); return; } n.life -= dt; n.y -= dt * 0.012; n.im.setPosition(Math.round(n.x + Math.sin(n.life / 200) * 2), Math.round(n.y)); n.im.setAlpha(Math.min(1, n.life / 600)); });
    // rain running down the glass
    st.drops.forEach(function (d) { if (!wet) { d.im.setAlpha(0); return; } d.v -= d.sp * dt; if (d.v < PLINTH + 2) { d.v = 100 + Math.random() * 16; } if (!ghPane(Math.round(d.u), Math.round(d.v), d.left, d.left ? 144 : 192)) { d.im.setAlpha(0); return; } var p = wp(d.left ? 'L' : 'R', d.u, d.v); d.im.setPosition(p[0], p[1]); d.im.setAlpha(0.7); });
  }
  function hmBuild(sc, art, T0, W) {
    var A = sc.A, cr = L.crisp, k;
    addPieces(sc, art, T0);
    if (GW.RoomSeason) GW.RoomSeason.attach(sc, art, { T0: T0, greenPieces: /^(h\d|topiary)/ });   // v21.1: winter and the other seasons
    cr(sc, T0 + 'hog', hogSheet()); sc.frames(sc.textures.get(T0 + 'hog'), 2, 14, 10);
    cr(sc, T0 + 'drop', dropTex());
    var st = sc.hm = { wink: 0, hog: { x: PLZ.x - 0.6, y: PLZ.y + 0.9, path: [], wait: 2000, seen: 0, sighted: false }, drops: [] };
    st.hog.im = A(sc.add.image(0, 0, T0 + 'hog', 'f0').setOrigin(0.5, 1).setDepth(150).setAlpha(0));
    var e = art.topiEye; cr(sc, T0 + 'lid', tex(3, 2, function (g) { R(g, 0, 0, 3, 2, '#7fc06a'); R(g, 0, 1, 3, 1, OUT); }));
    st.lidG = A(sc.add.image(e[0] + 0.5, e[1], T0 + 'lid').setOrigin(0.5, 0.5).setDepth(100 + (TOPI.b.x1 + TOPI.b.y1) * 10 + 1).setAlpha(0));
    var G = L.G(); sc.hmG = G;
    sc.flies = []; for (k = 0; k < 10; k++) { var fl = A(sc.add.image(0, 0, 'gwi-sparkle', 'f0').setDepth(5200).setAlpha(0)); try { fl.setBlendMode(ADDM()); } catch (er) { /* soft */ } sc.flies.push({ im: fl, a: Math.random() * 6.28, r: 14 + Math.random() * 22, cx: 80 + Math.random() * (G.RW - 160), cy: 120 + Math.random() * 160, sp: 0.0004 + Math.random() * 0.0006 }); }
    for (k = 0; k < 40; k++) { var dr = A(sc.add.image(0, 0, T0 + 'drop').setOrigin(0.5, 0).setDepth(5300).setAlpha(0)); st.drops.push({ im: dr, x: Math.random() * G.RW, y: Math.random() * G.RH, v: 0.28 + Math.random() * 0.14 }); }
    sc.dyn.push(function (ax, ay) { var h = st.hog.im; if (h.alpha > 0.5 && Math.abs(ax - h.x) < 12 && ay > h.y - 14 && ay < h.y + 3) return { kind: 'static', s: { x: h.x - 12, y: h.y - 14, w: 24, h: 16, texts: HOG_LINES, fn: function () { L.sight('maze-hedgehog'); st.hog.wait = Math.max(st.hog.wait, 1800); st.hog.path = []; } } }; return null; });
    st.W = W; ambOn(sc, 'staircase');
  }
  function hmTick(sc, dt, t, time) {
    if (GW.RoomSeason) GW.RoomSeason.tick(sc, dt);
    var st = sc.hm, nk = night01(t), wet = wetNow(), h = st.hog, k;
    // the winking topiary
    if (st.wink > 0) { st.wink -= dt; st.lidG.setAlpha(1); } else st.lidG.setAlpha(0);
    // the maze-keeper hedgehog: out after dark, trundling from cell to cell
    var out = nk > 0.6;
    h.im.setAlpha(out ? Math.min(1, h.im.alpha + dt / 600) : Math.max(0, h.im.alpha - dt / 600));
    if (h.im.alpha > 0) {
      if (h.path.length) {
        var n = st.W.spots[h.path[0]], dx = n.x - h.x, dy = n.y - h.y, d = Math.hypot(dx, dy), stp = 0.55 * dt / 1000;
        if (d <= stp) { h.x = n.x; h.y = n.y; h.path.shift(); if (!h.path.length) h.wait = 1500 + Math.random() * 3000; } else { h.x += dx / d * stp; h.y += dy / d * stp; h.im.setFlipX(dx - dy < 0); }
        h.im.setFrame('f' + (Math.floor(time / 160) % 2));
      } else {
        h.wait -= dt;
        if (h.wait <= 0) {
          var keys = Object.keys(st.W.spots).filter(function (q) { return /^c\d/.test(q); }), to = keys[(Math.random() * keys.length) | 0];
          var bn = null, bd = 9; for (var gk in st.W.spots) { if (!/^g/.test(gk)) continue; var gq = st.W.spots[gk], gd = Math.hypot(gq.x - h.x, gq.y - h.y); if (gd < bd) { bd = gd; bn = gk; } }
          var pl = bn ? wPlan(st.W, bn, to, null) : null; h.path = pl ? [bn].concat(pl) : []; h.wait = 800;
        }
      }
      var hp = P(h.x, h.y, 0); h.im.setPosition(Math.round(hp[0]), Math.round(hp[1])); h.im.setDepth(depthOf(sc, h.x, h.y) + 0.2);
      if (out) { h.seen += dt; if (h.seen > 3000 && !h.sighted) { h.sighted = true; L.sight('maze-hedgehog'); } }
    }
    for (k = 0; k < sc.flies.length; k++) { var o = sc.flies[k]; o.a += o.sp * dt; var ph = 0.5 + 0.5 * Math.sin(o.a * 7 + k); o.im.setPosition(o.cx + Math.cos(o.a) * o.r, o.cy + Math.sin(o.a * 1.3) * o.r * 0.5); o.im.setAlpha(nk > 0.5 && !wet ? 0.15 + 0.55 * ph : 0); }
    for (k = 0; k < st.drops.length; k++) { var dd = st.drops[k]; if (!wet) { dd.im.setAlpha(0); continue; } dd.y += dd.v * dt; dd.x -= dd.v * dt * 0.12; if (dd.y > sc.hmG.RH) { dd.y = -8; dd.x = Math.random() * sc.hmG.RW; } dd.im.setPosition(dd.x, dd.y); dd.im.setAlpha(0.6); }
  }

  // ================================================================== registering the rooms
  var GH_CFG = { key: 'greenhouse', title: 'The Glasshouse', sub: 'Mind the fern. Do not clap near the bulbs', subClosed: 'Moonlight through the glass. The bulbs hum in their sleep' };
  var HM_CFG = { key: 'hedge-maze', title: 'The Hedge Maze', sub: 'Several dead ends, one centre, no refunds', subClosed: 'Dark paths, fireflies, and something small snuffling' };
  var GH_WALK = makeWalk(GS, GS_EDGES, { nx: GH.nx, ny: GH.ny, blocks: [GB.potR, GB.benchL, GB.table, GB.fern, GB.tomato, GB.palm, GB.barrel], seats: {}, seatRe: /^$/ });
  var HM_WALK = makeWalk(HS, HS_EDGES, { nx: HM.nx, ny: HM.ny, blocks: MAZE.segs.map(function (s) { return { x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 }; }).concat([SUNDIAL, BENCH, TOPI.b, SIGN.b]), seats: { benchSit: [(BENCH.x0 + BENCH.x1) / 2, BENCH.y1 + 0.32] }, seatRe: /^benchSit/ });
  GW.Greenhouse = { walks: { greenhouse: GH_WALK, 'hedge-maze': HM_WALK }, maze: MAZE, bench: BENCH, spots: { greenhouse: GS, 'hedge-maze': HS } };   // (for the review harness)
  (function reg() {
    var mineG = GH_PEOPLE.map(function (s) { return s.mine; }).filter(Boolean);
    GW.Interior.addRoom({
      key: GH_CFG.key, geom: GH, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 }, zonePoly: function () { return null; },
      title: GH_CFG.title, sub: GH_CFG.sub, subClosed: GH_CFG.subClosed,
      paint: function () { return ghPaint(GH_CFG); }, overlays: function () { return ghOverlays(GH_CFG); }, closed: function () { return false; },
      windowLine: function () { return 'Every wall is a window. The view is mostly plants, looking back.'; },
      build: function (sc, art) { sc.classArt = art; ghBuild(sc, art, 'gwi-greenhouse-'); },
      tick: function (sc, dt, t, time) { sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff(); walkTick(sc, GH_WALK, dt, t); ghTick(sc, dt, t, time); },
      people: GH_PEOPLE.map(function (s) { return mkPerson(s, GH_WALK.spots, GH_WALK.edges, mineG); })
    });
    GW.Interior.addRoom({
      key: HM_CFG.key, geom: HM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 }, zonePoly: function () { return null; },
      title: HM_CFG.title, sub: HM_CFG.sub, subClosed: HM_CFG.subClosed,
      paint: function () { return hmPaint(HM_CFG); }, overlays: function () { return hmOverlays(HM_CFG); }, closed: function () { return false; },
      windowLine: function () { return 'No window. Just hedge, sky, and the faint sound of someone saying "left... no, right".'; },
      build: function (sc, art) { sc.classArt = art; hmBuild(sc, art, 'gwi-hedge-maze-', HM_WALK); },
      tick: function (sc, dt, t, time) { sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff(); walkTick(sc, HM_WALK, dt, t); hmTick(sc, dt, t, time); },
      people: HM_PEOPLE.map(function (s) { return mkPerson(s, HM_WALK.spots, HM_WALK.edges, []); })
    });
  })();
  GW.Interior.EGGS.push(
    { id: 'green-grumpy-fern', room: 'greenhouse', label: 'A grumpy fern in the Glasshouse. It will not be repotted, and it saw what you did to the cactus.' },
    { id: 'green-tomato-confession', room: 'greenhouse', label: 'The biggest tomato in the Glasshouse confesses, blushing: it is a fruit. Please keep it out of the fruit salad.' },
    { id: 'green-weather-dome', room: 'greenhouse', label: 'A glass dome on the potting bench with its own private weather: one cloud, drizzling on one smug seedling.' },
    { id: 'maze-centre-sundial', room: 'hedge-maze', label: 'The sundial at the centre of the Hedge Maze. It tells the time in excuses.' },
    { id: 'maze-signpost-lies', room: 'hedge-maze', label: 'A signpost in the Hedge Maze with four arms pointing four ways, all of them labelled "CENTRE".' },
    { id: 'maze-topiary-wink', room: 'hedge-maze', label: 'A topiary griffin at the end of a dead end in the Hedge Maze. It winked. Hedges do not wink. This one did.' }
  );

})();
