/* Griffinwood Village - js/interior-pantry.js (v13)
 * The Great Pantry: the little ordinary door in the west wall of the Royal Kitchen (GW.Interior.go('pantry')) opens onto a cathedral of food.
 * Bigger on the inside: a 14x10 floor under 190 px walls (the kitchen is 10x7 and 104), shelves in seven tiers to a stone vault with
 * pointed arches, rolling ladders, hanging hams and cheese wheels, giant jars, a rose window that lights the floor and a frosty cold-store
 * door at the back. Noone owns a door in the village (noZone): the kitchen opens it, and the tiny door in the south-west wall goes back
 * with GW.Interior.go('kitchen').
 * Keeper: Brindle Nibblewick, a very serious pantry-wizard-mouse (own sprite, small on purpose: he climbs the ladder, keeps the ledger,
 * visits the cold store, and sleeps in a hollowed loaf by the mouse-hole at night). Egg: 'bottomless-pantry-jar' (a jar that rattles).
 * Audio (optional, fail soft): asks GW.Audio.setRoomAmbience('pantry') while open (null on leaving) and GW.Audio.roomCue('jar' | 'cold' | 'ladder').
 * All art, characters and jokes are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 14, ny: 10, wh: 190 };
  var STN = ['#d2c6ae', '#bdb09a', '#a09483', '#7e7262'];           // pale stone: lit, base, joint, deep
  var SPRING = 140, TIERS = [10, 30, 50, 70, 90, 110, 130];        // vault spring height and the shelf planks
  function amb(fn, a) { try { if (GW.Audio && typeof GW.Audio[fn] === 'function') GW.Audio[fn](a); } catch (e) { /* audio is optional */ } }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  function blob(g, rows, col, ol) {           // rows [[y, x0, x1]...] top to bottom: an outlined filled shape
    rows.forEach(function (r, i) { R(g, r[1] - 1, r[0], r[2] - r[1] + 3, 1, ol); if (i === 0) R(g, r[1], r[0] - 1, r[2] - r[1] + 1, 1, ol); if (i === rows.length - 1) R(g, r[1], r[0] + 1, r[2] - r[1] + 1, 1, ol); });
    rows.forEach(function (r) { R(g, r[1], r[0], r[2] - r[1] + 1, 1, col); });
  }
  function route(edges, a, b) {
    var prev = {}, q = [a], seen = {}; seen[a] = 1;
    while (q.length) { var n = q.shift(); if (n === b) break; (edges[n] || []).forEach(function (m) { if (!seen[m]) { seen[m] = 1; prev[m] = n; q.push(m); } }); }
    var out = [b]; while (out[0] !== a && prev[out[0]]) out.unshift(prev[out[0]]); return out;
  }

  // ------------------------------------------------------------------ wall-space item painters (front view; v is the height of the item's base)
  var JARC = ['#c8403a', '#e8a040', '#7a3a8a', '#6aa84a', '#4f86a8', '#d86a8a', '#f2d46a'], CROCK = ['#a8683a', '#7a8a98', '#c8a060', '#8a6a4a', '#9a5a4a'];
  function items(f) {
    var I = {};
    I.jar = function (x, v, w, h, col) {
      f(x - w / 2 - 1, v, w + 2, h, OUT); f(x - w / 2, v + 1, w, h - 2, mix(col, '#2a1838', 0.15)); f(x - w / 2, v + 1, 1, h - 2, mix(col, '#ffffff', 0.5)); f(x + w / 2 - 1, v + 1, 1, h - 2, mix(col, '#000000', 0.3));
      f(x - w / 2 + 1, v + 3, w - 2, Math.max(2, h - 7), col); f(x - w / 2 - 1, v + h - 1, w + 2, 2, '#d8c8a8'); f(x - w / 2, v + h, w, 1, '#f3ead6');
      if (w > 7) f(x - 2, v + 4, 4, 3, '#f6ecd8'); f(x - w / 2 + 1, v + h - 4, 1, 2, '#ffffff');
    };
    I.crock = function (x, v, w, h, col) {
      f(x - w / 2 - 1, v, w + 2, h, OUT); f(x - w / 2, v + 1, w, h - 2, col); f(x - w / 2, v + 1, 2, h - 2, mix(col, '#ffffff', 0.25)); f(x + w / 2 - 2, v + 1, 2, h - 2, mix(col, '#000000', 0.22));
      f(x - w / 2 - 1, v + h - 3, w + 2, 2, mix(col, '#000000', 0.12)); f(x - w / 2, v + h - 1, w, 2, '#e6dcc4'); f(x - w / 2, v + h, w, 1, '#fbf6ea'); f(x - w / 2, v + h - 5, w, 1, '#a8433f');
    };
    I.cheese = function (x, v, w, n, cut) {
      for (var k = 0; k < n; k++) {
        var vv = v + k * 6; f(x - w / 2 - 1, vv, w + 2, 7, OUT); f(x - w / 2, vv + 1, w, 5, k & 1 ? '#e8b84a' : '#f0c45a'); f(x - w / 2, vv + 5, w, 1, '#f8d880'); f(x - w / 2, vv + 1, w, 1, '#c8902a');
        f(x - w / 2 + 3, vv + 3, 2, 1, '#c8902a'); f(x + w / 2 - 6, vv + 2, 2, 2, '#c8902a'); f(x + 1, vv + 3, 1, 1, '#c8902a');
      }
    };
    I.sack = function (x, v, w, h, col) {
      f(x - w / 2 - 1, v, w + 2, h - 2, OUT); f(x - w / 2, v + 1, w, h - 4, col); f(x - w / 2 + 1, v + 3, 3, h - 8, mix(col, '#ffffff', 0.25)); f(x + w / 2 - 3, v + 1, 3, h - 6, mix(col, '#000000', 0.18));
      f(x - 3, v + h - 3, 7, 3, OUT); f(x - 2, v + h - 3, 5, 2, mix(col, '#000000', 0.1)); f(x - 3, v + h - 5, 7, 1, '#a8433f'); f(x - 3, v + h - 8, 6, 1, '#8a6a4a');
    };
    I.barrel = function (x, v, w, h, band) {
      f(x - w / 2 - 1, v, w + 2, h, OUT); for (var k = 0; k < w; k++) f(x - w / 2 + k, v + 1, 1, h - 2, ['#8a5a34', '#7a4c2a', '#9a6a40'][k % 3]);
      f(x - w / 2 + 1, v + 1, 1, h - 2, '#b88250'); f(x + w / 2 - 2, v + 1, 2, h - 2, '#5e3a26');
      f(x - w / 2 - 1, v + 2, w + 2, 2, band || IRON[1]); f(x - w / 2 - 1, v + h - 4, w + 2, 2, band || IRON[1]); f(x - w / 2 - 1, v + 3, w + 2, 1, IRON[2]);
    };
    I.bottle = function (x, v, h, col) { f(x - 2, v, 5, h - 3, OUT); f(x - 1, v + 1, 3, h - 5, col); f(x - 1, v + 2, 1, h - 6, mix(col, '#ffffff', 0.5)); f(x - 1, v + h - 4, 3, 5, OUT); f(x, v + h - 3, 1, 3, mix(col, '#2a1838', 0.3)); f(x, v + h - 2, 1, 1, '#c79460'); };
    I.loaf = function (x, v, w) { f(x - w / 2 - 1, v, w + 2, 8, OUT); f(x - w / 2, v + 1, w, 6, '#c8803a'); f(x - w / 2 + 1, v + 4, w - 2, 3, '#e0a050'); f(x - w / 2 + 2, v + 6, 2, 1, '#f6d8a0'); f(x, v + 5, 2, 1, '#f6d8a0'); f(x + 3, v + 6, 2, 1, '#f6d8a0'); };
    I.ham = function (x, vTop, big) {      // hangs from a rope (vTop is where the rope ends); a rounded joint with a bone knuckle
      var ry = big ? 9 : 7, rx = big ? 6 : 5, cv = vTop - ry - 3;
      f(x, vTop - 1, 1, 6, '#6e5346'); f(x - 2, vTop - 4, 5, 4, OUT); f(x - 1, vTop - 3, 3, 3, '#e8c8a8'); f(x - 1, vTop - 3, 1, 2, '#fff4e0');
      ell(f, x, cv, rx + 1, ry + 1, OUT); ell(f, x, cv, rx, ry, '#b8584a'); ell(f, x - 1, cv + 1, rx - 2, ry - 2, '#d8806a'); f(x + rx - 2, cv - 3, 2, 5, '#8a3a34'); f(x - 2, cv + ry - 3, 4, 1, '#7a3a34'); f(x - rx + 1, cv + 1, 1, 2, '#f0b8a0');
    };
    I.sausage = function (x, vTop) { f(x, vTop, 1, 3, '#6e5346'); for (var j = 0; j < 4; j++) { f(x - 3, vTop - 4 - j * 4, 7, 5, OUT); f(x - 2, vTop - 3 - j * 4, 5, 3, j & 1 ? '#a8433f' : '#c8584a'); f(x - 2, vTop - 2 - j * 4, 1, 1, '#e8908a'); } };
    I.garlic = function (x, vTop) { f(x, vTop, 1, 3, '#6e5346'); for (var q = 0; q < 5; q++) { var xx = x + (q & 1 ? 2 : -2); f(xx - 2, vTop - 5 - q * 3, 5, 4, OUT); f(xx - 1, vTop - 4 - q * 3, 3, 2, '#f3ead6'); f(xx, vTop - 4 - q * 3, 1, 1, '#c8a8d0'); } };
    I.apples = function (x, v, w) { f(x - w / 2 - 1, v, w + 2, 6, OUT); f(x - w / 2, v + 1, w, 4, '#8a5a34'); for (var k = 0; k < w - 3; k += 4) { disc2(f, x - w / 2 + 3 + k, v + 8, 3, '#c8403a'); } };
    I.basket = function (x, v, w) { f(x - w / 2 - 1, v, w + 2, 8, OUT); for (var k = 0; k < w; k++) f(x - w / 2 + k, v + 1, 1, 6, (k + 1) & 1 ? '#c49a5a' : '#8f6a36'); f(x - w / 2, v + 4, w, 1, '#6a4a22'); for (var e = 0; e < w - 2; e += 4) disc2(f, x - w / 2 + 3 + e, v + 9, 2, '#fbf3da'); };
    return I;
  }
  function ell(f, cx, cv, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); f(cx - w, cv + j, w * 2 + 1, 1, col); } }
  function disc2(f, cx, cv, r, col) { for (var j = -r; j <= r; j++) { var w = Math.round(Math.sqrt(r * r - j * j)); f(cx - w, cv + j, w * 2 + 1, 1, col); } }

  // ------------------------------------------------------------------ the mouse-wizard (Brindle Nibblewick) and other sprites
  var MFW = 24, MFH = 32;
  var M = { fur: '#b4a59a', furL: '#d8cdc2', furD: '#85776e', ear: '#eaa6a6', nose: '#e07f8a', robe: '#4a4f9e', robeL: '#6a70c0', robeD: '#33377a', trim: '#f0cd5a', ol: '#241c36', wh: '#f4eee6', wood: '#8a5a34', tail: '#e8a8a8' };
  function mouseFrame(g, ox, p) {
    var view = p.view, bob = p.bob || 0, x, y;
    function r(x0, y0, w, h, c) { R(g, ox + x0, y0 + bob, w, h, c); }
    function bl(rows, col) { blob(g, rows.map(function (q) { return [q[0] + bob, q[1] + ox, q[2] + ox]; }), col, M.ol); }
    // the staff with a jar of firefly light (right hand, right side of the sprite; flipped for the left side by mirroring in the sheet)
    var sx = p.staffX != null ? p.staffX : 19, sTop = p.staffTop != null ? p.staffTop : 8;
    if (view !== 'back' || p.staff) {
      r(sx, sTop, 2, 31 - sTop - (p.staffUp || 0), M.ol); r(sx, sTop, 1, 31 - sTop, M.wood);
      r(sx - 2, sTop - 5, 6, 6, M.ol); r(sx - 1, sTop - 4, 4, 4, p.glow ? '#fff2a0' : '#bfe8f0'); r(sx, sTop - 3, 2, 2, '#ffe27a'); r(sx - 1, sTop - 4, 1, 1, '#ffffff'); r(sx - 1, sTop - 6, 4, 1, M.wood);
    }
    if (view === 'front' || view === 'back') {
      var back = view === 'back';
      // tail first (behind the robe)
      if (back) { r(15, 30, 7, 1, M.tail); r(21, 29, 1, 1, M.tail); r(22, 28, 1, 2, M.tail); r(16, 31, 6, 1, M.ol); }
      // robe
      bl([[20, 8, 15], [21, 8, 15], [22, 7, 16], [23, 7, 16], [24, 6, 17], [25, 6, 17], [26, 5, 18], [27, 5, 18], [28, 4, 19], [29, 4, 19]], M.robe);
      r(5, 29, 15, 1, M.trim); r(9, 21, 1, 8, M.robeD); r(14, 21, 1, 8, M.robeD); r(7, 25, 1, 4, M.robeL); r(8, 21, 1, 3, M.robeL);
      if (!back) { r(8, 24, 1, 1, M.trim); r(14, 22, 1, 1, M.trim); r(12, 26, 1, 1, M.trim); r(16, 27, 1, 1, M.trim); r(6, 28, 1, 1, M.trim); r(11, 20, 3, 1, M.trim); } else { r(10, 23, 5, 5, M.robeD); r(12, 24, 1, 3, M.trim); r(11, 25, 3, 1, M.trim); }
      // feet
      var fl = p.step === 1 ? 1 : 0, fr = p.step === 2 ? 1 : 0;
      r(6, 30 - fl, 4, 2, M.ol); r(7, 30 - fl, 2, 1, M.furD); r(14, 30 - fr, 4, 2, M.ol); r(15, 30 - fr, 2, 1, M.furD);
      // ears + head
      disc(g, ox + 6, 14 + bob, 3, 3, M.ol); disc(g, ox + 17, 14 + bob, 3, 3, M.ol); disc(g, ox + 6, 14 + bob, 2, 2, M.fur); disc(g, ox + 17, 14 + bob, 2, 2, M.fur);
      if (!back) { r(5, 13, 2, 2, M.ear); r(16, 13, 2, 2, M.ear); } else { r(5, 14, 2, 1, M.furD); r(16, 14, 2, 1, M.furD); }
      bl([[12, 8, 15], [13, 7, 16], [14, 7, 16], [15, 7, 16], [16, 7, 16], [17, 8, 15], [18, 9, 14], [19, 10, 13]], M.fur);
      if (!back) {
        r(9, 17, 6, 3, M.furL); r(11, 19, 2, 1, M.nose); r(11, 18, 2, 1, M.nose);
        var bl2 = p.blink;
        [[8, 1], [13, 0]].forEach(function (e) { r(e[0] - 1 + (e[1] ? 1 : 0), 14, 4, 3, '#f0cd5a'); r(e[0] + (e[1] ? 1 : 0), 15, 2, 1, bl2 ? M.fur : '#ffffff'); if (!bl2) r(e[0] + (e[1] ? 1 : 0) + (p.look || 0), 15, 1, 1, M.ol); });
        r(7, 13, 3, 1, M.ol); r(14, 13, 3, 1, M.ol); r(10, 14, 1, 1, M.ol); r(13, 14, 1, 1, M.ol);          // a stern frown of brows
        r(12, 15, 1, 1, '#f0cd5a'); r(11, 15, 2, 1, '#f0cd5a');
        r(3, 18, 5, 1, M.wh); r(16, 18, 5, 1, M.wh); r(4, 20, 4, 1, M.wh); r(16, 20, 4, 1, M.wh);
        if (p.mouth) r(11, 20, 2, 1, M.ol);
      } else { r(8, 14, 8, 3, M.furD); r(9, 12, 6, 1, M.furD); }
      // hat
      bl([[0, 13, 14], [1, 12, 14], [2, 11, 13], [3, 11, 13], [4, 10, 13], [5, 10, 13], [6, 9, 14], [7, 9, 14], [8, 8, 15], [9, 8, 15]], M.robe);
      bl([[10, 5, 18], [11, 4, 19]], M.robeD); r(5, 10, 14, 1, M.robeL); r(8, 9, 8, 1, M.trim); r(11, 8, 2, 1, '#fff3a0'); r(10, 4, 1, 1, M.trim); r(12, 6, 1, 1, M.trim);
      // arms
      var A = p.arms || 'down';
      if (A === 'down') { r(4, 21, 3, 5, M.robeL); r(4, 21, 1, 5, M.ol); r(5, 26, 2, 2, M.furD); r(17, 21, 3, 5, M.robeL); r(19, 21, 1, 5, M.ol); r(18, 26, 2, 2, M.furD); }
      else if (A === 'up' || A === 'both') { var lu = A === 'both' || p.left; r(4, 14 + (lu ? 0 : 5), 3, 11 - (lu ? 0 : 5), M.robeL); r(4, 13 + (lu ? 0 : 5), 3, 2, M.furD); r(17, 14 + (A === 'both' || !p.left ? 0 : 5), 3, 11 - (A === 'both' || !p.left ? 0 : 5), M.robeL); r(17, 13 + (A === 'both' || !p.left ? 0 : 5), 3, 2, M.furD); }
      else if (A === 'write') { r(4, 21, 3, 5, M.robeL); r(5, 26, 2, 2, M.furD); r(15, 22, 5, 3, M.robeL); r(14, 24, 3, 2, M.furD); r(13, 25, 1, 3, '#f6f2ea'); r(12, 27, 2, 1, '#f6f2ea'); }
      else if (A === 'cross') { r(6, 23, 11, 3, M.robeL); r(6, 23, 11, 1, M.ol); r(5, 24, 2, 2, M.furD); r(16, 24, 2, 2, M.furD); }
    } else {                                                           // side view, facing left
      r(14, 28, 7, 1, M.tail); r(20, 27, 1, 1, M.tail); r(21, 25, 1, 3, M.tail); r(22, 24, 1, 2, M.tail);                 // the tail trails behind
      bl([[20, 8, 15], [21, 8, 15], [22, 8, 16], [23, 7, 16], [24, 7, 17], [25, 7, 17], [26, 6, 18], [27, 6, 18], [28, 6, 19], [29, 6, 19]], M.robe);
      r(6, 29, 14, 1, M.trim); r(9, 22, 1, 6, M.robeD); r(13, 21, 1, 8, M.robeD); r(15, 24, 1, 1, M.trim); r(11, 26, 1, 1, M.trim);
      var s0 = p.step === 1 ? -2 : p.step === 2 ? 2 : 0; r(8 + s0, 30, 5, 2, M.ol); r(9 + s0, 30, 3, 1, M.furD); r(12 - s0, 30, 5, 2, M.ol); r(13 - s0, 30, 3, 1, M.furD);
      disc(g, ox + 13, 13 + bob, 3, 3, M.ol); disc(g, ox + 13, 13 + bob, 2, 2, M.fur); r(12, 12, 2, 2, M.ear);
      bl([[12, 7, 14], [13, 5, 15], [14, 4, 15], [15, 3, 15], [16, 3, 15], [17, 3, 14], [18, 5, 13], [19, 8, 12]], M.fur);
      r(2, 15, 2, 2, M.nose); r(3, 16, 1, 1, M.nose); r(4, 17, 4, 2, M.furL); r(0, 17, 4, 1, M.wh); r(0, 19, 4, 1, M.wh); r(6, 14, 4, 3, '#f0cd5a'); r(7, 15, 2, 1, p.blink ? M.fur : '#ffffff'); if (!p.blink) r(7, 15, 1, 1, M.ol); r(5, 13, 4, 1, M.ol); r(9, 14, 3, 1, '#f0cd5a');
      bl([[0, 11, 12], [1, 10, 12], [2, 9, 12], [3, 9, 12], [4, 8, 12], [5, 8, 12], [6, 7, 13], [7, 7, 13], [8, 6, 14], [9, 6, 14]], M.robe);
      bl([[10, 3, 16], [11, 2, 17]], M.robeD); r(3, 10, 14, 1, M.robeL); r(6, 9, 8, 1, M.trim); r(8, 8, 2, 1, '#fff3a0');
      r(9, 21, 4, 5, M.robeL); r(9, 21, 1, 5, M.ol); r(8 + (p.step === 1 ? -1 : 0), 26, 2, 2, M.furD);
    }
  }
  function mouseSheet() {
    var names = ['d0', 'd1', 'dw1', 'dw2', 'u0', 'uw1', 'uw2', 's0', 'sw1', 'sw2', 'climb0', 'climb1', 'reach', 'write', 'cast', 'cast2', 'shiver0', 'shiver1', 'blink'];
    var S = cvs(MFW * names.length, MFH), g = S.g, k = {};
    var defs = {
      d0: { view: 'front' }, d1: { view: 'front', bob: 1, mouth: true }, dw1: { view: 'front', step: 1, bob: 1 }, dw2: { view: 'front', step: 2, bob: 0 },
      u0: { view: 'back', staff: true }, uw1: { view: 'back', step: 1, bob: 1, staff: true }, uw2: { view: 'back', step: 2, staff: true },
      s0: { view: 'side' }, sw1: { view: 'side', step: 1, bob: 1 }, sw2: { view: 'side', step: 2 },
      climb0: { view: 'back', arms: 'up', left: true, staffX: 22, staffTop: 14, staff: true }, climb1: { view: 'back', arms: 'up', left: false, staffX: 22, staffTop: 14, staff: true },
      reach: { view: 'back', arms: 'both', staff: true, staffX: 22, staffTop: 16 }, write: { view: 'front', arms: 'write', mouth: true },
      cast: { view: 'front', arms: 'up', left: false, staffX: 20, staffTop: 2, glow: true, mouth: true }, cast2: { view: 'front', arms: 'up', left: true, staffX: 20, staffTop: 1, glow: true },
      shiver0: { view: 'front', arms: 'cross', staffX: 21, bob: 1 }, shiver1: { view: 'front', arms: 'cross', staffX: 21 }, blink: { view: 'front', blink: true }
    };
    names.forEach(function (n, i) { mouseFrame(g, i * MFW, defs[n]); k[n] = i; });
    return { c: S.c, idx: k, names: names };
  }
  function jarSprite() {          // the egg jar: rest, leaning left, leaning right, lid popped. Sheared like the wall it stands on.
    var W = 20, H = 24, F = 4, S = cvs((W + 2) * F, H + 14), g = S.g;
    function flat(lidDy, pop) {
      var t = cvs(W, H + 12), q = t.g, y0 = 11;
      R(q, 2, y0 + 3, 16, 17, OUT); R(q, 3, y0 + 4, 14, 15, '#d8a8e0'); R(q, 3, y0 + 4, 3, 15, '#f0d4f4'); R(q, 14, y0 + 4, 3, 15, '#9a6aa8'); R(q, 4, y0 + 15, 12, 3, '#b8484a'); R(q, 4, y0 + 15, 12, 1, '#d8706a');
      R(q, 4, y0 + 17, 12, 1, '#8a2a3a');
      R(q, 4, y0 + 7, 12, 8, '#fbf3da'); R(q, 4, y0 + 7, 12, 1, '#c8b88a'); R(q, 4, y0 + 14, 12, 1, '#c8b88a');
      var J = { J: ['111', '001', '001', '101', '010'], A: ['010', '101', '111', '101', '101'], M: ['101', '111', '111', '101', '101'], Q: ['111', '001', '010', '000', '010'] };
      'JAM?'.split('').forEach(function (ch, n) { var gl = ch === 'J' ? ['001', '001', '001', '101', '010'] : ch === '?' ? J.Q : J[ch]; gl.forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') R(q, 5 + n * 3 - (n > 0 ? 0 : 0) + xx - (n > 1 ? 0 : 0), y0 + 8 + yy, 1, 1, '#a8283a'); }); });
      R(q, 3, y0 + 3, 14, 1, '#f0d4f4');
      var ly = y0 + lidDy;
      R(q, 1, ly, 18, 4, OUT); R(q, 2, ly + 1, 16, 2, '#c8a050'); R(q, 2, ly + 1, 16, 1, '#e8c878'); R(q, 4, ly - 2, 12, 3, OUT); R(q, 5, ly - 1, 10, 2, '#a8793c');
      if (pop) { R(q, 8, y0 - 1, 4, 5, '#ff7a9a'); R(q, 9, y0 - 3, 2, 2, '#ff9ab0'); R(q, 8, y0, 1, 1, OUT); R(q, 11, y0, 1, 1, OUT); }
      return t.c;
    }
    [[0, 0, 0], [0, -1, 0], [0, 1, 0], [-8, 0, 1]].forEach(function (d, i) {
      var fc = flat(d[0] === 0 ? 3 : d[0] + 3, d[2] === 1);
      var jit = d[1];
      for (var k = 0; k < W; k++) g.drawImage(fc, k, 0, 1, H + 12, i * (W + 2) + k + jit, Math.floor(k / 2) + (d[0] ? 0 : 0), 1, H + 12);
    });
    return S.c;
  }
  function bedSprite() {          // a hollowed loaf with a folded doily: empty, and with the keeper asleep in it
    var S = cvs(64, 24), g = S.g;
    [0, 1].forEach(function (i) {
      var ox = i * 32, cx = ox + 16;
      disc(g, cx, 18, 15, 5, OUT); R(g, cx - 15, 10, 31, 8, OUT); disc(g, cx, 10, 15, 5, OUT);
      disc(g, cx, 18, 14, 4, '#a8682a'); R(g, cx - 14, 11, 29, 7, '#c8803a'); R(g, cx - 14, 11, 3, 7, '#e0a050'); R(g, cx + 11, 11, 4, 7, '#8a5020');
      disc(g, cx, 10, 14, 4, '#e0a050'); disc(g, cx, 10, 11, 3, '#6a4020'); disc(g, cx, 10, 10, 2, '#f0e2c8');
      [[-8, 14], [-2, 15], [6, 14], [10, 13]].forEach(function (s) { R(g, cx + s[0], s[1], 2, 1, '#f6d8a0'); });
      if (i === 0) { R(g, cx - 7, 8, 14, 3, '#f4ecd8'); R(g, cx - 5, 8, 10, 1, '#fffaf0'); for (var d = -6; d < 7; d += 2) R(g, cx + d, 10, 1, 1, '#d8c8a8'); }
      else {
        disc(g, cx - 3, 8, 5, 3, M.ol); disc(g, cx - 3, 8, 4, 2, M.robe); R(g, cx - 8, 6, 5, 4, M.ol); R(g, cx - 7, 6, 4, 3, M.fur); R(g, cx - 9, 7, 2, 2, M.nose); R(g, cx - 5, 5, 3, 2, M.ear);
        R(g, cx - 6, 7, 2, 1, M.ol); R(g, cx - 12, 7, 3, 1, M.wh);
        R(g, cx - 8, 2, 8, 3, M.ol); R(g, cx - 7, 3, 6, 2, M.robe); R(g, cx - 5, 1, 3, 2, M.ol); R(g, cx - 4, 2, 2, 1, M.robe);          // the hat tipped over his eyes
        R(g, cx + 3, 7, 10, 4, M.ol); R(g, cx + 4, 8, 8, 2, '#d8c8a8'); R(g, cx + 4, 8, 8, 1, '#f4ecd8');
      }
    });
    return S.c;
  }

  // ------------------------------------------------------------------ the walls (painted in wall space, sheared by the framework)
  function bayLayout(len) { var nb = Math.max(3, Math.round(len / 42)), bw = len / nb, out = []; for (var i = 0; i < nb; i++) out.push({ i: i, x0: Math.round(i * bw) + 3, x1: Math.round((i + 1) * bw) - 3, cx: Math.round((i + 0.5) * bw) }); return { nb: nb, bw: bw, bays: out }; }
  var SPEC = { R: {}, L: {} };            // bay boxes in wall space, remembered for hit zones and overlays
  function paintWall(F, D, len, lit, r2) {
    var G = L.G(), WH = G.WH, side = lit ? 'R' : 'L', LAY = bayLayout(len), I, v, x, i, k;
    var f = function (x0, v0, w, h, c) { F(Math.round(x0), Math.round(v0), Math.round(w), Math.round(h), D(c)); };
    I = items(f);
    SPEC[side] = { len: len, lay: LAY, things: [] };
    // ---- stone: ashlar courses, plinth
    f(0, 0, len, WH, STN[1]);
    for (v = 0; v < WH; v += 10) { f(0, v, len, 1, STN[2]); var off = ((v / 10) & 1) ? 11 : 0; for (x = off; x < len; x += 22) f(x, v, 1, 10, STN[2]); }
    for (i = 0; i < len * WH / 8; i++) f(r2() * len, r2() * WH, 1, 1, r2() < 0.55 ? STN[0] : STN[3]);
    f(0, 0, len, 9, '#6e6254'); f(0, 8, len, 1, STN[0]); f(0, 0, len, 1, '#4a4038');
    // ---- the vault zone above the shelves: pointed arches over each bay, a cornice at the top
    LAY.bays.forEach(function (b) {
      var hw = (b.x1 - b.x0) / 2, cx = (b.x0 + b.x1) / 2, rise = 38;
      for (x = b.x0; x < b.x1; x++) {
        var t = Math.abs(x + 0.5 - cx) / hw, h = rise * Math.pow(Math.max(0, 1 - t), 0.58), top = SPRING + 2 + h;
        for (v = SPRING + 2; v < top; v++) { var dk = (v - SPRING) / rise; f(x, v, 1, 1, mix('#2c2c4c', '#15152c', Math.min(1, dk))); }
        f(x, top, 1, 2, STN[0]); f(x, top - 1, 1, 1, STN[3]);
      }
      // a few cobwebs and dust in the vault, a pennant or a hanging cheese
      for (k = 0; k < 10; k++) f(b.x0 + 2 + (r2() * (b.x1 - b.x0 - 4)), SPRING + 6 + r2() * 24, 1, 1, '#5a5a8a');
    });
    for (x = 0; x < len; x += 1) { f(x, WH - 8, 1, 8, STN[((x >> 2) + 1) & 1 ? 1 : 2]); }
    f(0, WH - 8, len, 2, STN[0]); f(0, WH - 2, len, 2, '#6e4630'); f(0, SPRING - 1, len, 3, '#8a5a34'); f(0, SPRING + 1, len, 1, '#4a2c1c'); f(0, SPRING - 1, len, 1, '#b88250');
    // ---- shelving per bay (back panel, posts, tiers of goods)
    var themes = ['jars', 'crocks', 'cheese', 'mixed', 'bottles', 'sacks', 'bread', 'hams'];
    LAY.bays.forEach(function (b) {
      var bx = b.x0, bw = b.x1 - b.x0, rr = rng(300 + b.i * 17 + (lit ? 0 : 91)), skipLow = false;
      f(bx, 9, bw, SPRING - 9, '#3a281e'); for (x = bx + 2; x < b.x1; x += 5) f(x, 9, 1, SPRING - 9, '#4a3424');
      f(bx, 9, 2, SPRING - 9, '#8a5a34'); f(bx, 9, 1, SPRING - 9, '#b88250'); f(b.x1 - 2, 9, 2, SPRING - 9, '#5e3a26');
      SPEC[side].things.push({ kind: 'bay', b: b });
      for (var t = 0; t < TIERS.length; t++) {
        var pv = TIERS[t], th = themes[(b.i * 3 + t * 5 + (lit ? 0 : 2)) % themes.length], x0 = bx + 4, x1 = b.x1 - 4;
        if (t === 0 && SPEC[side].noLow && SPEC[side].noLow.indexOf(b.i) >= 0) continue;
        if (t < TIERS.length - 1) fillTier(I, f, rr, x0, x1, pv + 3, th, t);
        f(bx, pv, bw, 3, '#a9744a'); f(bx, pv + 2, bw, 1, '#d49a62'); f(bx, pv - 1, bw, 1, '#2a1810');
      }
      f(bx, SPRING - 4, bw, 3, '#a9744a');
    });
    // pilasters (stone columns between bays) up to the vault
    for (i = 0; i <= LAY.nb; i++) {
      var px = Math.round(i * LAY.bw) - 3, pw = 6; if (i === 0) { px = 0; pw = 3; } if (i === LAY.nb) { px = len - 3; pw = 3; }
      f(px, 0, pw, SPRING + 2, STN[0]); f(px + pw - 1, 0, 1, SPRING + 2, STN[3]); f(px, 0, 1, SPRING + 2, '#ece2cc');
      f(px - 1, SPRING - 6, pw + 2, 8, STN[0]); f(px - 1, SPRING - 6, pw + 2, 1, '#ece2cc'); f(px - 1, SPRING, pw + 2, 2, STN[3]);
      f(px - 1, 0, pw + 2, 7, STN[2]); f(px - 1, 6, pw + 2, 1, STN[0]);
      for (v = 14; v < SPRING - 8; v += 12) f(px + 1, v, pw - 2, 1, STN[2]);
      for (v = SPRING + 2; v < WH - 8; v += 6) { f(px + 1, v, 1, 1, STN[2]); }
    }
    extras(side, f, I, LAY, len, WH);
    return I;
  }
  function fillTier(I, f, rr, x0, x1, vb, theme, t) {
    var x = x0 + 1, k;
    if (theme === 'hams') {                           // goods stand on the plank, hams hang from the one above
      while (x < x1 - 8) { var q = rr(); if (q < 0.4) { I.ham(x + 5, vb + 17, rr() < 0.4); x += 12; } else if (q < 0.55) { I.sausage(x + 3, vb + 17); x += 9; } else if (q < 0.7) { I.garlic(x + 3, vb + 17); x += 9; } else { I.jar(x + 4, vb, 8, 11, JARC[(rr() * JARC.length) | 0]); x += 11; } }
      return;
    }
    while (x < x1 - 6) {
      var r = rr();
      if (theme === 'jars') { var w = 7 + ((rr() * 4) | 0), h = 10 + ((rr() * 6) | 0); I.jar(x + w / 2, vb, w, h, JARC[(rr() * JARC.length) | 0]); x += w + 3; }
      else if (theme === 'crocks') { var w2 = 9 + ((rr() * 4) | 0), h2 = 11 + ((rr() * 5) | 0); I.crock(x + w2 / 2, vb, w2, h2, CROCK[(rr() * CROCK.length) | 0]); x += w2 + 3; }
      else if (theme === 'cheese') { var w3 = 18 + ((rr() * 6) | 0); I.cheese(x + w3 / 2, vb, w3, 2 + (rr() < 0.4 ? 1 : 0)); x += w3 + 3; }
      else if (theme === 'sacks') { var w4 = 12 + ((rr() * 4) | 0); I.sack(x + w4 / 2, vb, w4, 13 + ((rr() * 4) | 0), ['#c8b890', '#d8c8a0', '#b8a880'][(rr() * 3) | 0]); x += w4 + 3; }
      else if (theme === 'bottles') { I.bottle(x + 3, vb, 14 + ((rr() * 3) | 0), ['#3f7a5a', '#7a3a8a', '#a8433f', '#c8a050', '#4f86a8'][(rr() * 5) | 0]); x += 7; }
      else if (theme === 'bread') { if (r < 0.5) { I.loaf(x + 8, vb, 14 + ((rr() * 3) | 0)); x += 19; } else if (r < 0.75) { I.basket(x + 8, vb, 14); x += 18; } else { I.apples(x + 8, vb, 14); x += 18; } }
      else {
        if (r < 0.3) { I.jar(x + 4, vb, 8, 12, JARC[(rr() * JARC.length) | 0]); x += 11; } else if (r < 0.5) { I.crock(x + 5, vb, 10, 12, CROCK[(rr() * CROCK.length) | 0]); x += 13; }
        else if (r < 0.65) { I.cheese(x + 9, vb, 18, 2); x += 21; } else if (r < 0.8) { I.loaf(x + 8, vb, 14); x += 18; } else { I.barrel(x + 6, vb, 12, 14, null); x += 15; }
      }
    }
  }
  function ladder(f, xb, xt, top, lit) {                // a rolling ladder on a rail: slanted rails, rungs, two rollers on the brass rail
    var v;
    f(0, top + 2, 400, 3, '#b8903a'); f(0, top + 4, 400, 1, '#6e5220'); f(0, top + 4, 400, 0, '#000000');
    for (v = 0; v <= top; v++) { var x = xb + (xt - xb) * v / top; f(x, v, 3, 1, '#a9744a'); f(x, v, 1, 1, '#d49a62'); f(x + 12, v, 3, 1, '#8a5a34'); f(x + 14, v, 1, 1, '#4a2c1c'); }
    for (v = 6; v < top; v += 9) { var xr = xb + (xt - xb) * v / top; f(xr + 2, v, 11, 2, '#c8955f'); f(xr + 2, v + 1, 11, 1, '#7a4c2a'); }
    f(xt - 1, top, 4, 5, '#4d5266'); f(xt + 11, top, 4, 5, '#4d5266'); f(xt, top + 1, 2, 2, '#7a8198'); f(xt + 12, top + 1, 2, 2, '#7a8198');
    void lit;
  }
  // ladders: wall-space x of the left rail at the bottom / top, rail height. The mouse climbs both.
  var LADS = { R: { xb: 98, xt: 112, top: 128 }, L: { xb: 46, xt: 60, top: 128 } };
  var ROSE = { cv: 161, r: 18 };

  function giantJar(f, cx, v, w, h, col, kind) {
    var hb = w / 2, hn = (w - 16) / 2, js = h - 22, jn = h - 9, j, x, glass = '#cfe0e4', hw;
    function hwAt(r) { if (r <= 0) return hb - 3; if (r === 1) return hb - 1; if (r < js) return hb; if (r < jn) { var k = (r - js) / (jn - js); return Math.round(hb - (hb - hn) * Math.pow(k, 0.65)); } return hn; }
    for (j = 0; j < h; j++) { hw = hwAt(j); f(cx - hw - 1, v + j, 2 * hw + 2, 1, OUT); }
    f(cx - hwAt(0), v - 1, 2 * hwAt(0), 1, OUT);
    for (j = 0; j < h; j++) {
      hw = hwAt(j); var liquid = j < h - 13; f(cx - hw, v + j, 2 * hw, 1, liquid ? mix(col, '#2a1838', 0.12) : glass);
      f(cx - hw, v + j, 2, 1, liquid ? mix(col, '#ffffff', 0.45) : '#f0fafa'); f(cx + hw - 3, v + j, 3, 1, liquid ? mix(col, '#000000', 0.3) : '#9ab0b8');
    }
    f(cx - hwAt(h - 14), v + h - 14, 2 * hwAt(h - 14), 1, mix(col, '#ffffff', 0.5));
    if (kind === 'honey') { for (j = 0; j < 9; j++) f(cx - hb + 5 + ((j * 7) % (w - 10)), v + 4 + ((j * 13) % (h - 30)), 2, 2, '#f8d880'); f(cx + 2, v + h - 24, 3, 7, col); }
    else { [[-9, 4, 6], [-1, 18, 5], [7, 8, 6], [-5, 30, 5]].forEach(function (p) { f(cx + p[0], v + p[1], 5, 13, '#2f6a32'); f(cx + p[0] + 1, v + p[1] + 1, 3, 11, '#4f8f48'); f(cx + p[0] + 1, v + p[1] + 2, 1, 8, '#9bd878'); }); }
    f(cx - hn - 1, v + h, 2 * hn + 2, 6, OUT); f(cx - hn, v + h + 1, 2 * hn, 4, '#d8c8a8'); f(cx - hn, v + h + 4, 2 * hn, 1, '#a8987a'); f(cx - hn, v + h + 2, 2 * hn, 1, '#a8433f'); f(cx - hn + 2, v + h + 5, 2 * hn - 4, 1, '#f3ead6');
    var lw = w - 14, lx = cx - lw / 2, lv = v + 9; f(lx - 1, lv - 1, lw + 2, 24, OUT); f(lx, lv, lw, 22, '#f2e6c4'); f(lx, lv + 21, lw, 1, '#c8b88a'); f(lx, lv, lw, 1, '#fff8e0'); f(lx, lv + 17, lw, 3, kind === 'honey' ? '#c8802a' : '#4f8f48');
    for (var q = 0; q < 3; q++) f(lx + 3, lv + 3 + q * 4, lw - 6 - (q & 1) * 5, 1, '#8a6a4a');
    f(cx - 3, lv + 5 + 12 - 2, 1, 1, '#8a6a4a');
  }
  function cheeseTower(f, cx, v, w, n) {
    for (var k = 0; k < n; k++) {
      var vv = v + k * 9, ww = w - (k & 1) * 4, x0 = cx - ww / 2;
      f(x0 - 1, vv, ww + 2, 10, OUT); f(x0, vv + 1, ww, 8, k & 1 ? '#e8b84a' : '#f0c45a'); f(x0, vv + 8, ww, 1, '#c8902a'); f(x0, vv + 1, ww, 1, '#f8d880'); f(x0, vv + 1, 2, 8, '#f8d880'); f(x0 + ww - 3, vv + 1, 3, 8, '#c8902a');
      f(x0 + 6, vv + 4, 3, 3, '#c8902a'); f(x0 + 16, vv + 3, 4, 3, '#c8902a'); f(x0 + ww - 10, vv + 5, 2, 2, '#c8902a'); f(x0 + 12, vv + 6, 2, 2, '#b8802a');
    }
    f(cx + 4, v + (n - 1) * 9 + 4, 9, 6, '#3a281e'); f(cx + 8, v + (n - 1) * 9 + 4, 5, 6, '#e8b84a');          // a wedge has been taken
  }
  function bigSack(f, cx, v, w, h, col) {
    f(cx - w / 2 - 1, v, w + 2, h - 3, OUT); f(cx - w / 2, v + 1, w, h - 6, col); f(cx - w / 2 + 2, v + 4, 5, h - 14, mix(col, '#ffffff', 0.25)); f(cx + w / 2 - 5, v + 1, 5, h - 10, mix(col, '#000000', 0.18));
    f(cx - 5, v + h - 5, 11, 5, OUT); f(cx - 4, v + h - 5, 9, 4, mix(col, '#000000', 0.08)); f(cx - 4, v + h - 8, 9, 2, '#a8433f'); f(cx - 6, v + 6, 12, 10, '#f3e8d0'); f(cx - 4, v + 8, 8, 1, '#8a6a4a'); f(cx - 4, v + 11, 6, 1, '#8a6a4a');
  }
  function coldStore(f, cx) {
    var x0 = cx - 18, v, x, i, rr = rng(4242);
    f(x0, 0, 36, 98, '#86949e'); f(x0, 0, 3, 98, '#b4c4ce'); f(x0 + 33, 0, 3, 98, '#5e6c76'); for (v = 8; v < 98; v += 8) f(x0, v, 36, 1, '#6a7882');
    for (v = 0; v < 98; v += 8) for (x = ((v / 8) & 1) ? 10 : 20; x < 36; x += 20) f(x0 + x, v, 1, 8, '#6a7882');
    f(x0 - 2, 84, 40, 6, '#a4b4be'); f(x0 - 2, 89, 40, 1, '#d8e8f0'); f(x0 - 2, 84, 40, 1, '#5e6c76'); f(x0 + 2, 90, 32, 8, '#6e7e88');
    for (x = -12; x <= 12; x++) { var top = 66 + Math.round(Math.sqrt(Math.max(0, 144 - x * x))); f(cx + x - 1, 0, 1, 1, '#000000'); f(cx + x, 0, 1, top, '#2a323c'); }
    for (x = -11; x <= 11; x++) { var top2 = 66 + Math.round(Math.sqrt(Math.max(0, 121 - x * x))); f(cx + x, 0, 1, top2, ((x + 12) % 6 === 0) ? '#3a5160' : (x < -7 ? '#6a8a9a' : x > 7 ? '#3e5666' : '#4f6b7c')); }
    [14, 44, 70].forEach(function (sv) { f(cx - 12, sv, 24, 5, '#2a323c'); f(cx - 12, sv + 3, 24, 2, '#1a2028'); f(cx - 12, sv + 4, 24, 1, '#4d5a66'); for (i = -10; i <= 10; i += 5) f(cx + i, sv + 2, 2, 2, '#8a98a4'); });
    f(cx - 12, 0, 2, 80, '#2a323c'); f(cx + 10, 0, 2, 76, '#1a2028');
    f(cx + 3, 30, 9, 12, '#1a2028'); f(cx + 4, 31, 7, 10, '#566674'); f(cx + 5, 32, 5, 8, '#2a323c'); f(cx + 6, 35, 3, 3, '#8a98a4');          // the iron lock plate
    f(cx - 3, 54, 1, 7, '#e8f8ff'); f(cx - 6, 57, 7, 1, '#e8f8ff'); f(cx - 5, 55, 1, 1, '#e8f8ff'); f(cx - 1, 59, 1, 1, '#e8f8ff'); f(cx - 5, 59, 1, 1, '#e8f8ff'); f(cx - 1, 55, 1, 1, '#e8f8ff');      // a snowflake carved on the leaf
    for (i = 0; i < 90; i++) { var fx = cx - 13 + ((rr() * 27) | 0), fv = (rr() * rr() * 70) | 0; f(fx, fv, 1 + (rr() < 0.4 ? 1 : 0), 1, rr() < 0.5 ? '#e8f8ff' : '#bfe4f4'); }
    for (i = -17; i <= 17; i += 2) { var il = 4 + ((Math.abs(i * 7) % 9)); if (Math.abs(i) < 13) il += 4; for (var q = 0; q < il; q++) f(cx + i, 83 - q, 1 + (q < il / 3 ? 1 : 0), 1, q > il - 3 ? '#ffffff' : '#cfeaf6'); }
    f(x0 - 1, 0, 38, 2, '#e8f8ff'); for (i = 0; i < 12; i++) f(x0 - 4 + ((rr() * 44) | 0), (rr() * 6) | 0, 2, 1, '#d8f0ff');
    f(cx - 3, 97, 6, 2, '#b4c4ce');
  }
  function roseFrame(f, cx) {
    var x, v, r = ROSE.r, cv = ROSE.cv;
    for (v = -r - 3; v <= r + 3; v++) for (x = -r - 3; x <= r + 3; x++) {
      var d = Math.sqrt(x * x + v * v);
      if (d <= r) f(cx + x, cv + v, 1, 1, '#10102a'); else if (d <= r + 3) f(cx + x, cv + v, 1, 1, (x + v) < 0 ? '#ece2cc' : (x + v) > r ? STN[3] : STN[0]);
    }
    for (x = 0; x < 8; x++) f(cx - 1 + Math.round(Math.cos(x * Math.PI / 4) * (r + 5)), cv - 1 + Math.round(Math.sin(x * Math.PI / 4) * (r + 5)), 3, 3, STN[2]);
  }
  function exitDoor(f, bx, bw) {
    var cx = bx + bw / 2, x, v;
    f(bx, 0, bw, 30, STN[2]); for (v = 6; v < 30; v += 6) f(bx, v, bw, 1, STN[3]); f(bx, 29, bw, 2, '#7a5a3a'); f(bx, 30, bw, 1, '#c8955f');
    f(cx - 10, 0, 20, 27, STN[3]); for (x = -9; x <= 9; x++) { var top = 17 + Math.round(Math.sqrt(Math.max(0, 81 - x * x))); f(cx + x, 0, 1, top, '#3a2218'); }
    for (x = -8; x <= 8; x++) { var t2 = 17 + Math.round(Math.sqrt(Math.max(0, 64 - x * x))); f(cx + x, 0, 1, t2, (x + 8) % 5 === 0 ? '#5a3420' : x < -4 ? '#8a5a34' : '#7a4a2e'); }
    f(cx - 8, 5, 16, 2, '#4d5266'); f(cx - 8, 17, 16, 2, '#4d5266'); f(cx + 4, 11, 3, 3, GOLD); f(cx + 4, 12, 3, 1, GOLDH); f(cx + 5, 9, 1, 2, GOLDD);
    f(cx - 5, 31, 10, 4, '#a07a2a'); f(cx - 4, 32, 8, 2, GOLD); f(cx - 3, 33, 6, 1, GOLDD);
  }
  function banner(f, cx, vTop, h, col, emb) {
    f(cx - 9, vTop, 18, 2, '#8a5a34'); f(cx - 10, vTop, 2, 2, GOLD); f(cx + 8, vTop, 2, 2, GOLD);
    for (var j = 0; j < h; j++) { var w = j < h - 7 ? 14 : 14 - (j - (h - 8)) * 2; if (w < 2) break; f(cx - w / 2, vTop - 1 - j, w, 1, j % 4 === 0 ? mix(col, '#000000', 0.15) : col); f(cx - w / 2, vTop - 1 - j, 1, 1, GOLD); f(cx + w / 2 - 1, vTop - 1 - j, 1, 1, GOLD); }
    if (emb === 'cheese') { for (var k = 0; k < 6; k++) f(cx - 5 + k, vTop - 10 - k, 10 - k, 1, k === 5 ? '#c8902a' : '#f0c45a'); f(cx - 2, vTop - 12, 2, 2, '#c8902a'); }
    else if (emb === 'jar') { f(cx - 3, vTop - 14, 6, 8, '#f0c45a'); f(cx - 2, vTop - 16, 4, 2, '#f0c45a'); f(cx - 2, vTop - 12, 4, 3, col); }
    else { f(cx - 1, vTop - 16, 2, 11, '#f0c45a'); disc2(f, cx, vTop - 18, 3, '#f0c45a'); }
  }
  function extras(side, f, I, LAY, len, WH) {
    var B = LAY.bays, S = SPEC[side], i, x, v, rr = rng(900 + (side === 'R' ? 0 : 7)), Z = S.zones = [], BZ = S.bayZones = [];
    function zone(u0, u1, v0, v1, o) { o.u0 = u0; o.u1 = u1; o.v0 = v0; o.v1 = v1; Z.push(o); return o; }
    function vaultHang(b, kind) {
      var cx = b.cx;
      if (kind === 'hams') { [[-11, 176, 1], [1, 168, 0], [12, 177, 0]].forEach(function (h) { f(cx + h[0], h[1] + 4, 1, 182 - h[1] - 4, '#8a7a66'); I.ham(cx + h[0], h[1], h[2] === 1); }); zone(cx - 18, cx + 18, 148, 184, { texts: ['Hams, hung from the vault on cords as old as the pantry. Nobody has ever seen them being hung. They are simply always there, ripening, in the dark.', 'A ham swings. There is no draught. There is never a draught. That is what worries the Keeper.'] }); }
      else if (kind === 'cheese') { [[-9, 169], [9, 160]].forEach(function (h) { f(cx + h[0], h[1] + 9, 1, 182 - h[1] - 9, '#8a7a66'); disc2(f, cx + h[0], h[1], 9, OUT); disc2(f, cx + h[0], h[1], 8, '#e8b84a'); disc2(f, cx + h[0] - 2, h[1] + 2, 4, '#f6d06a'); f(cx + h[0] + 2, h[1] - 3, 2, 2, '#c8902a'); f(cx + h[0] - 3, h[1] - 2, 2, 1, '#c8902a'); for (var n = -6; n <= 6; n += 6) { f(cx + h[0] + n, h[1] - 7, 1, 15, '#9a7a3a'); f(cx + h[0] - 7, h[1] + n, 15, 1, '#9a7a3a'); } }); zone(cx - 20, cx + 20, 148, 184, { texts: ['Cheese wheels in rope nets, swinging gently over the nave. The big one is called Gerald. The Keeper says nothing about this and neither does Gerald.', 'A net of cheeses twirls in the dark. Under it, a very small sign: "DO NOT WALK UNDER THE BRIE."'] }); }
      else { banner(f, cx, 181, 27, ['#a8283a', '#3a4a78', '#3f7a3a'][b.i % 3], ['cheese', 'jar', 'ladle'][b.i % 3]); zone(cx - 10, cx + 10, 152, 184, { texts: ['A banner of the Pantry: a cheese rampant on a field of jam. Motto, in small letters: "WE KEEP IT FRESH(ISH)".', 'A long pennant. Someone has embroidered the corner with "Property of the Larder. Do not eat the flag."'] }); }
    }
    if (side === 'R') {
      giantJar(f, B[0].cx, 11, 32, 62, '#e8a040', 'honey');
      zone(B[0].cx - 17, B[0].cx + 17, 9, 76, { texts: ['A jar of honey the size of a wardrobe. The label is in the Keeper\'s hand: "Honey. Do not ask the bees. The bees know."', 'It hums very softly. Honey does not hum. Honey, here, hums.'] });
      cheeseTower(f, B[1].cx, 11, 38, 4);
      zone(B[1].cx - 20, B[1].cx + 20, 9, 50, { texts: ['A tower of cheeses. Someone has taken a wedge out of the top one. The edges are suspiciously tiny, and tooth-shaped.', 'Four wheels, each older than the last. The bottom one is not cheese any more. It is geology.'] });
      ladder(f, LADS.R.xb, LADS.R.xt, LADS.R.top, true);
      zone(LADS.R.xb - 2, LADS.R.xt + 18, 0, 132, { texts: ['A rolling ladder on a brass rail, to reach the upper tiers. The sixth rung is labelled "Dragon sneeze zone. Mind your hat."', 'The ladder rattles along the rail by itself when nobody is looking. The Keeper blames the draught. There is no draught.'], fn: function () { amb('roomCue', 'ladder'); } });
      roseFrame(f, B[2].cx); S.rose = { cx: B[2].cx };
      zone(B[2].cx - 22, B[2].cx + 22, ROSE.cv - 22, ROSE.cv + 22, { texts: ['A rose window, but the rose is a cabbage. Stained-glass vegetables, in fine reds and greens, throw coloured light onto the floor like a sermon on soup.', 'The window shows the Founding of the Larder: a small mouse, a very large wheel of cheese, and a great deal of kneeling.'] });
      coldStore(f, B[3].cx); S.cold = { cx: B[3].cx };
      zone(B[3].cx - 18, B[3].cx + 18, 0, 98, { id: 'cold', fn: function (sc) { sc.coldPuff(); }, texts: ['The cold store. A frosted iron-bound door that breathes mist. Something inside whispers "butter" and, rather rudely, "shut the door".', 'Knock twice, then apologise to the butter. The Keeper insists. The butter does not forgive, but it does appreciate the effort.', 'Frost creeps across the flags before the door. A thin icicle drops from the lintel and says "plink". It is the only sound the cold store makes.'] });
      // the mouse-hole in the plinth, with a doormat
      f(7, 0, 11, 8, STN[3]); f(8, 0, 9, 7, '#120c18'); f(9, 7, 7, 1, '#120c18'); f(6, 0, 13, 1, '#8a5a34'); f(10, 0, 5, 1, '#c8403a'); f(11, 0, 3, 1, '#f3ead6');
      zone(5, 19, 0, 9, { texts: ['A mouse-hole in the skirting, with a tiny doormat that says WELCOME in letters no bigger than a crumb. The Keeper lives here. He says it is only a hole in the sense that a cathedral is only a roof.', 'A tiny brass bell hangs beside the hole. Ring it and you will receive a very stern look from nowhere in particular.'] });
      [0, 1, 3, 4].forEach(function (n) { vaultHang(B[n], ['banner', 'hams', 'cheese', 'banner'][[0, 1, 3, 4].indexOf(n)]); });
      S.egg = { u: B[4].cx, v: TIERS[2] + 3 };
    } else {
      giantJar(f, B[0].cx, 11, 32, 62, '#6aa84a', 'pickle');
      zone(B[0].cx - 17, B[0].cx + 17, 9, 76, { texts: ['Pickled Things, in a jar large enough to sail in. The label reads "Things." Nobody remembers which things. They are green and they are watching.', 'A pickle the size of a canoe floats gently inside. It looks up at you. It does not say anything. It is better that way.'] });
      ladder(f, LADS.L.xb, LADS.L.xt, LADS.L.top, false);
      zone(LADS.L.xb - 2, LADS.L.xt + 18, 0, 132, { texts: ['The Keeper\'s ladder. Eleven rungs and a rail of brass. The top rung is where he goes to think. The bottom rung is where he goes to wait for you to leave.', 'Nobody has ever seen the ladder reach the ceiling. People have seen the ceiling reach the ladder, which is worse.'], fn: function () { amb('roomCue', 'ladder'); } });
      exitDoor(f, B[2].x0, B[2].x1 - B[2].x0); S.door = { cx: (B[2].x0 + B[2].x1) / 2 };
      zone(B[2].x0 - 2, B[2].x1 + 2, 0, 36, { id: 'door', stop: true, fn: function (sc) { var ok = false; try { ok = GW.Interior.rooms().indexOf('kitchen') >= 0; } catch (e) { ok = false; } if (ok) GW.Interior.go('kitchen'); else sc.say('The little door back to the kitchen. It looks even smaller from this side.', sc.doorAt[0], sc.doorAt[1] - 40, 'parch'); } });
      bigSack(f, B[3].cx, 11, 30, 58, '#d8c8a0');
      zone(B[3].cx - 17, B[3].cx + 17, 9, 70, { texts: ['A sack of flour so large it has its own gravity. Small things orbit it. Mostly flour.', 'On the sack, in huge letters: "FLOUR". Beneath it, in tiny ones: "(probably)". The Keeper added the second line himself.'] });
      [0, 1, 2, 3].forEach(function (n) { vaultHang(B[n], ['hams', 'banner', 'cheese', 'banner'][n]); });
    }
    // generic bay zones: low goods, high tiers, the vault above
    B.forEach(function (b) {
      BZ.push({ u0: b.x0, u1: b.x1, v0: 9, v1: 72, texts: BAYTXT.low });
      BZ.push({ u0: b.x0, u1: b.x1, v0: 72, v1: 140, texts: BAYTXT.high });
      BZ.push({ u0: b.x0, u1: b.x1, v0: 140, v1: 190, texts: BAYTXT.vault });
    });
  }
  var BAYTXT = {
    low: ['Low shelves: sacks, barrels, jars of things that glow faintly. The Keeper says the glowing ones are fine. He says it very fast.', 'Crocks, wheels, loaves the size of pillows. Nothing here is small. The Keeper is small. He has made peace with it.', 'A shelf of crocks, every one labelled "Jam" in a different hand. None of them is jam.', 'Down here the cheeses are older than some countries. One of them has a ledger. It is not a good sign.'],
    high: ['Tier after tier of goods, climbing out of reach. Up there the labels are too small to read. The Keeper says that is by design.', 'High shelves, carefully dusted by a wizard who must climb a ladder to do it. He takes this very seriously.', 'Jars, tins, and bottles in colours not found in nature. One of them is gently rattling. Ignore it.', 'A bottle on a high shelf tinkles. A very small mouse voice says "I\'m fine." It is not the Keeper.'],
    vault: ['Above the last shelf, the vault: pointed arches, pale stone and a drift of floating flour dust. The ceiling is somewhere up there, doing its best.', 'The vault is so high that it has weather. A small, polite drizzle of flour falls from the arches every Thursday.', 'Dark arches, hung with hams and wheels of cheese on cords. It is nothing like a cathedral, apart from every part of it.']
  };

  function wallPoly(side, z) {
    if (side === 'R') return [P(z.u0 / 16, 0, z.v0), P(z.u1 / 16, 0, z.v0), P(z.u1 / 16, 0, z.v1), P(z.u0 / 16, 0, z.v1)];
    return [P(0, z.u0 / 16, z.v0), P(0, z.u1 / 16, z.v0), P(0, z.u1 / 16, z.v1), P(0, z.u0 / 16, z.v1)];
  }

  // ------------------------------------------------------------------ the room
  var ART = null;
  function lantern(g, gg, art, x, y, glowR) {
    R(g, x, y - 6, 1, 6, IRON[2]); R(g, x - 3, y, 7, 2, IRON[1]); R(g, x - 3, y + 2, 7, 9, OUT); R(g, x - 2, y + 3, 5, 7, '#ffd98a'); R(g, x, y + 3, 1, 7, IRON[1]); R(g, x - 3, y + 11, 7, 2, IRON[1]); R(g, x - 4, y - 1, 9, 1, IRON[2]);
    art.flames.push([x, y + 5]); halo(gg, x, y + 6, glowR || 40, '#ffb860', 0.55);
  }
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY;
    SPEC = { R: {}, L: {} };
    SPEC.R.noLow = []; SPEC.L.noLow = [2];
    var K = L.roomKit({
      seed: 1313, noWindow: true, door: { none: true, u0: 400 }, wallPaint: paintWall,
      floorFn: function (ix, iy, x, y) {
        var cw = 1.75, ch = 1.15, row = Math.floor(iy / ch), off = (row & 1) ? cw / 2 : 0, col = Math.floor((ix + off) / cw), fu = (ix + off) / cw - col, fv = iy / ch - row;
        var hsh = ((row * 31 + col * 17) % 11) / 11, base = ['#b4aeb2', '#a8a2a8', '#bcb6b8', '#a29ea6'][(row * 3 + col) & 3], c = mix(base, '#6e6270', hsh * 0.28);
        if (fu < 0.03 || fv < 0.06) c = '#56505a'; else { if (fv > 0.9 || fu > 0.95) c = mix(c, '#56505a', 0.35); if (fu < 0.12 && fv < 0.45) c = mix(c, '#ffffff', 0.1); }
        if (((x * 13 + y * 7) % 23) === 0) c = mix(c, '#ffffff', 0.16); if (((x * 5 + y * 11) % 29) === 0) c = mix(c, '#3a3040', 0.3);
        var dx = ix - 7.0, dy = iy - 5.0, d = Math.sqrt(dx * dx + dy * dy);          // the inlaid cheese-wheel mosaic in the middle of the nave
        if (d < 2.5) {
          var ang = Math.atan2(dy, dx), wedge = Math.floor((ang + Math.PI) / (Math.PI / 4)) & 1, m;
          if (d > 2.32) m = '#7a5a2a'; else if (d > 2.18) m = '#cfae52'; else if (d > 2.02) m = '#3a4a78'; else if (d > 0.3) m = wedge ? '#d6c486' : '#c9b06a'; else m = '#3a4a78';
          if (d > 0.3 && d <= 2.02) { if (((Math.floor(ix * 3.1) * 7 + Math.floor(iy * 2.7) * 13) % 17) === 0 && ((x + y) % 2)) m = '#a8832a'; if (((x * 3 + y * 5) % 17) === 0) m = mix(m, '#ffffff', 0.3); }
          c = mix(c, m, 0.82);
        }
        if (ix > 8.4 && iy < 3.2) { var fr = (1 - iy / 3.2) * Math.min(1, (ix - 8.4) / 1.2) * (ix > 12.0 ? Math.max(0, 1 - (ix - 12.0) / 1.6) : 1); c = mix(c, '#d8f0ff', 0.55 * fr); }
        if (ix < 2.2 && iy > 5.4 && iy < 7.3) c = mix(c, '#c8b898', 0.18);
        return c;
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k;
    var LAYR = SPEC.R.lay, LAYL = SPEC.L.lay, BR = LAYR.bays, BL = LAYL.bays;
    // ---- lanterns on brackets at the pilasters
    [[1, 'R'], [2, 'R'], [4, 'R'], [1, 'L'], [3, 'L']].forEach(function (d) {
      var lay = d[1] === 'R' ? LAYR : LAYL, u = Math.round(d[0] * lay.bw), p0 = d[1] === 'R' ? P(u / 16, 0, 118) : P(0, u / 16, 118), p1 = d[1] === 'R' ? P(u / 16 - 0.1, 0.65, 112) : P(0.65, u / 16 - 0.1, 112);
      line(g, p0[0], p0[1], p1[0], p1[1] - 6, IRON[2]); lantern(g, gg, art, p1[0], p1[1] - 6, 46);
    });
    // ---- the lectern with the Keeper's great ledger, a stack of ledgers, and a stool
    K.shadow(4.2, 8.6, 18, 6);
    K.isoBox(3.7, 8.1, 4.7, 9.1, 0, 15, '#a9744a', '#8a5a34', '#5e3a26'); K.isoBox(3.6, 8.0, 4.8, 9.2, 15, 18, '#c8955f', '#9a6a40', '#7a4c2a');
    var lb = [P(3.7, 8.15, 24), P(4.65, 8.15, 24), P(4.65, 9.05, 21), P(3.7, 9.05, 21)]; poly(g, lb, '#f6efdc'); line(g, P(4.2, 8.15, 24)[0], P(4.2, 8.15, 24)[1], P(4.2, 9.05, 21)[0], P(4.2, 9.05, 21)[1], '#a89a84');
    for (i = 0; i < 4; i++) { var l0 = P(3.8, 8.3 + i * 0.2, 23.6 - i * 0.7), l1 = P(4.15, 8.3 + i * 0.2, 23.6 - i * 0.7); line(g, l0[0], l0[1], l1[0], l1[1], '#8a6a4a'); }
    var ip = P(4.6, 9.0, 22); R(g, ip[0] - 1, ip[1] - 3, 4, 4, OUT); R(g, ip[0], ip[1] - 2, 2, 2, '#2a1a40'); line(g, ip[0] + 1, ip[1] - 3, ip[0] + 6, ip[1] - 16, '#f6f2ea'); line(g, ip[0] + 2, ip[1] - 3, ip[0] + 7, ip[1] - 16, '#d8cdbc');
    art.lectern = P(4.7, 8.6, 0);
    // ---- the cart of cheeses and sacks, front right
    K.shadow(11.9, 6.6, 30, 9);
    [[11.3, 5.9], [12.6, 5.9], [11.3, 7.3], [12.6, 7.3]].forEach(function (c) { var q = P(c[0], c[1], 0); R(g, q[0] - 1, q[1] - 8, 3, 8, WOODD); });
    K.isoBox(10.9, 5.6, 12.9, 7.4, 7, 11, '#c8955f', '#9a6a40', '#7a4c2a');
    var wp = P(11.9, 7.4, 6); disc(g, wp[0], wp[1], 7, 7, OUT); disc(g, wp[0], wp[1], 6, 6, '#a9744a'); disc(g, wp[0], wp[1], 5, 5, '#8a5a34'); disc(g, wp[0], wp[1], 1, 1, IRON[1]); line(g, wp[0] - 5, wp[1], wp[0] + 5, wp[1], '#5e3a26'); line(g, wp[0], wp[1] - 5, wp[0], wp[1] + 5, '#5e3a26');
    [[17, 11], [13, 19]].forEach(function (c, n) { var q = P(11.9 + (n ? 0.1 : -0.1), 6.5, c[1]), rx = c[0], ry = Math.round(rx / 2.4); R(g, q[0] - rx - 1, q[1] - 1, 2 * rx + 3, 8, OUT); disc(g, q[0], q[1] + 7, rx + 1, ry + 1, OUT); disc(g, q[0], q[1] - 1, rx + 1, ry + 1, OUT);
      R(g, q[0] - rx, q[1] - 1, 2 * rx + 1, 8, n ? '#e8b84a' : '#f0c45a'); disc(g, q[0], q[1] + 7, rx, ry, n ? '#d8a43a' : '#e0b040'); R(g, q[0] - rx, q[1] - 1, 2 * rx + 1, 7, n ? '#e8b84a' : '#f0c45a'); R(g, q[0] + rx - 3, q[1] - 1, 4, 7, '#c8902a'); disc(g, q[0], q[1] - 1, rx, ry, '#f8d880'); disc(g, q[0] - 1, q[1] - 1, rx - 4, ry - 2, '#f0c45a'); R(g, q[0] - 6, q[1] - 3, 3, 2, '#c8902a'); R(g, q[0] + 3, q[1] - 1, 4, 2, '#c8902a'); R(g, q[0] - rx + 4, q[1] + 3, 3, 2, '#c8902a'); });
    art.cartAt = P(11.9, 6.6, 0);
    // ---- mat inside the little door and a puddle of warm light from the kitchen side
    var dm = P(0.95, 6.3); disc(g, dm[0], dm[1], 11, 5, '#4a2c1c'); disc(g, dm[0], dm[1], 10, 4, '#a8433f'); disc(g, dm[0], dm[1], 7, 3, '#d8a050'); disc(g, dm[0], dm[1], 4, 2, '#a8433f');
    art.doorAt = P(0.2, 6.3, 12); halo(gg, art.doorAt[0] + 6, art.doorAt[1] + 8, 26, '#ffd890', 0.35);
    art.bedAt = P(2.0, 1.0); art.mouseHoleAt = P(0.6, 0.0, 0);
    // ---- the cold-store glow and the frosty floor
    var cc = P(SPEC.R.cold.cx / 16, 0.3, 36); halo(gg, cc[0], cc[1], 60, '#9fd8ff', 0.45); halo(mg, cc[0], cc[1] + 20, 34, '#bfe8ff', 0.3);
    art.coldAt = P(SPEC.R.cold.cx / 16, 0.9, 0);
    // ---- the egg jar: its sprite shows on the lowest-but-one shelf of the last right-hand bay
    var eu = SPEC.R.egg.u - 10, ev = SPEC.R.egg.v;
    art.jarPos = { x: OX + eu, y: OY + Math.floor(eu / 2) - ev - 30 };
    art.eggs['bottomless-pantry-jar'] = { sx: art.jarPos.x + 12, sy: art.jarPos.y + 12 };
    art.statics.unshift({ x: art.jarPos.x, y: art.jarPos.y + 8, w: 22, h: 30, egg: 'bottomless-pantry-jar', stop: false, kind: 'parch', fn: function (sc) { sc.jarPop(); }, text: 'The jar labelled "Do not open: jam, probably." rattles. Its lid pops off all by itself, and a tiny voice from inside asks, "Is it Tuesday?"' });
    // ---- zones in priority order: specifics on both walls first, then the generic bays
    art.zones = [];
    ['R', 'L'].forEach(function (sd) { SPEC[sd].zones.forEach(function (z) { z.poly = wallPoly(sd, z); art.zones.push(z); }); });
    ['R', 'L'].forEach(function (sd) { SPEC[sd].bayZones.forEach(function (z) { z.poly = wallPoly(sd, z); art.zones.push(z); }); });
    art.lad = LADS;
    L.finishKit(K);
    ART = art;
    return art;
  }

  // ------------------------------------------------------------------ overlays: rose window by day/dusk/night, the cold-store door ajar, the sun-shaft
  function overlays() {
    var G = L.G(), WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearR(Lc, src) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    var cx = SPEC.R.rose.cx, cv = ROSE.cv, r = ROSE.r;
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(G.NX * 16, WH), g = w.g, x, v;
      var pal = kind === 'day' ? ['#e0506a', '#f2c44e', '#4f86e0', '#5aa852', '#f08a3a', '#9a5ad0', '#e0506a', '#7fd0d8'] : kind === 'dusk' ? ['#c04a6a', '#f0985a', '#6a5aa8', '#6a8a5a', '#e07a4a', '#7a4a98', '#c04a6a', '#6a8aa8'] : ['#2a2a58', '#3a3560', '#222a5a', '#1e3a48', '#32305a', '#2a2050', '#2a2a58', '#1e3a52'];
      for (v = -r; v <= r; v++) for (x = -r; x <= r; x++) {
        var d = Math.sqrt(x * x + v * v); if (d > r - 0.2) continue;
        var ang = Math.atan2(v, x), sec = Math.floor((ang + Math.PI) / (Math.PI / 4)) % 8, fr = ((ang + Math.PI) / (Math.PI / 4)) % 1, c = pal[sec];
        if (d < 4) c = kind === 'day' ? '#fff0b0' : kind === 'dusk' ? '#ffd890' : '#3a3a70'; else if (d < 5.4) c = '#2a2438'; else if (d > r - 4) c = pal[(sec + 4) % 8]; else if (d > 10.5 && d < 11.7) c = '#2a2438';
        if (fr < 0.08 || fr > 0.92) c = '#2a2438';
        if (kind === 'day' && d > 6 && d < 10.5 && fr > 0.3 && fr < 0.5) c = mix(c, '#ffffff', 0.4); if (kind === 'night' && ((x * 3 + v * 7) % 41) === 0) c = '#8a90d8';
        R(g, cx + x, WH - (cv + v), 1, 1, c);
      }
      shearR(Lc, w.c); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(G.NX * 16, WH), cc = SPEC.R.cold.cx;           // the cold-store door swung open
    for (var xx = -11; xx <= 11; xx++) { var top = 66 + Math.round(Math.sqrt(Math.max(0, 121 - xx * xx))); for (var vv = 0; vv < top; vv++) R(dw.g, cc + xx, WH - 1 - vv, 1, 1, mix('#e8fbff', '#7fb0d0', vv / 78)); }
    [[16, '#b4d8ec'], [34, '#b4d8ec'], [52, '#b4d8ec']].forEach(function (sh) { R(dw.g, cc - 11, WH - sh[0] - 2, 22, 2, '#5e8aa8'); R(dw.g, cc - 11, WH - sh[0] - 1, 22, 1, '#e8fbff'); });
    R(dw.g, cc - 9, WH - 30, 8, 12, '#f2e6a0'); R(dw.g, cc - 9, WH - 30, 8, 2, '#fff8c8'); R(dw.g, cc + 2, WH - 14, 8, 6, '#f2e6a0'); R(dw.g, cc - 6, WH - 48, 6, 9, '#e8f8ff'); R(dw.g, cc + 3, WH - 48, 5, 7, '#d8e8f4');
    R(dw.g, cc - 13, WH - 76, 5, 76, '#2a323c'); R(dw.g, cc - 12, WH - 76, 3, 76, '#4f6b7c'); R(dw.g, cc - 12, WH - 40, 4, 5, '#2a323c');
    shearR(D, dw.c); out.door = D.c;
    var S2 = mk(G.RW, G.RH), q = S2.g, wx = cx / 16, dxs = 1.2, dys = 4.6, pc = P(wx + dxs, dys, 0);
    poly(q, [P(wx - 0.95, 0, cv + 13), P(wx + 0.95, 0, cv + 13), P(wx + 0.95 + dxs + 0.3, dys, 0), P(wx - 0.95 + dxs - 0.3, dys, 0)], '#ffe6b0');          // the beam
    poly(q, [P(wx - 0.95, 0, cv - 13), P(wx + 0.95, 0, cv - 13), P(wx + 0.95 + dxs + 0.3, dys, 0), P(wx - 0.95 + dxs - 0.3, dys, 0)], '#c8a0a0');
    var pal2 = ['#e0506a', '#f2c44e', '#4f86e0', '#5aa852', '#f08a3a', '#9a5ad0', '#e0506a', '#7fd0d8'], pcx = wx + dxs + 0.2, pcy = dys + 0.2;
    for (var sct = 0; sct < 8; sct++) { var a0 = sct * Math.PI / 4, a1 = (sct + 1) * Math.PI / 4, pts = [P(pcx, pcy, 0)]; for (var aq = 0; aq <= 4; aq++) { var aa = a0 + (a1 - a0) * aq / 4; pts.push(P(pcx + Math.cos(aa) * 1.25, pcy + Math.sin(aa) * 1.25, 0)); } poly(q, pts, pal2[sct]); }
    out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ the Keeper
  var NODES = {
    exit: { x: 1.9, y: 6.3, face: 'left', act: 'Guarding the little door', wait: [3000, 5000] },
    hub: { x: 6.3, y: 5.3 },
    lect: { x: 5.2, y: 8.6, face: 'left', anim: 'write', act: 'Updating the great ledger', wait: [7000, 11000] },
    insL: { x: 0.9, y: 5.0, face: 'left', anim: 'reach', act: 'Inspecting the shelves', wait: [3500, 3500] },
    insR: { x: 3.4, y: 0.8, face: 'up', anim: 'reach', act: 'Inspecting the shelves', wait: [3500, 3500] },
    jar: { x: 12.7, y: 0.9, face: 'up', anim: 'reach', act: 'Keeping an eye on a suspicious jar', wait: [4500, 4500] },
    cold: { x: 10.9, y: 1.1, face: 'up', anim: 'shiver', act: 'Checking on the butter', wait: [5000, 7000] },
    cast: { x: 8.4, y: 3.4, face: 'down', anim: 'cast', act: 'Casting a stern inventory spell', wait: [4200, 4200] },
    ladL: { x: 0.65, y: 3.3, face: 'up', anim: 'reach', act: 'Climbing the ladder', wait: [300, 300], ladder: 'L' },
    ladR: { x: 6.75, y: 0.65, face: 'up', anim: 'reach', act: 'Climbing the ladder', wait: [300, 300], ladder: 'R' },
    bed: { x: 2.0, y: 1.3, face: 'down', act: 'Asleep in a loaf' }
  };
  var EDGES = { exit: ['hub', 'lect'], hub: ['exit', 'lect', 'insL', 'insR', 'jar', 'cold', 'cast', 'ladL', 'ladR'], lect: ['hub', 'exit', 'insL'], insL: ['hub', 'lect', 'ladL'], insR: ['hub', 'ladR', 'bed'], jar: ['hub', 'cold'], cold: ['hub', 'jar'], cast: ['hub'], ladL: ['hub', 'insL'], ladR: ['hub', 'insR'], bed: ['insR'] };
  var LINES = {
    write: ['Forty-one thousand and one cheeses. Forty-one thousand and ONE. I did not order the one.', 'Entry: one jar of honey, moved. Moved by whom? By me. Yesterday. I forgot. Entry struck out.', 'Inventory is not tedium. It is the quiet magic that keeps the soup honest.', 'The ledger says there are no mice in this pantry. I have initialled it myself.'],
    reach: ['Third tier, left of the plums. Hold the ladder. ...Nobody is holding the ladder.', 'Do not look down. Do not look up either. Look at the jar.', 'Last week it was on the sixth shelf. Shelves do not move. I have checked. They move.', 'This jar is older than the kingdom and twice as sour.'],
    shiver: ['Brr. The butter is in a mood. It is always in a mood.', 'If you hear knocking from the cold store, it is only the ice. Probably.', 'Cold, cold, cold. Three cold things and one slightly colder thing. I shall not ask which.'],
    cast: ['Pickletum! Cheesorum! ...Stay, jar. Stay.', 'By the Seven Seasonings, tally yourselves! ...Forty-one thousand and one. Again.', 'A small spell of order. Nothing alarming. Do not mind the sparks.'],
    jar: ['Quiet, you. Not now. Not in front of the guests.', 'That jar has been rattling since a Tuesday. Nobody knows which Tuesday.', 'It is not jam. I have tried to find out what it is. It looked back.'],
    exit: ['All who enter the Pantry must wipe their feet, their paws and their intentions.', 'Mistress Crumb sends a boy for a jar and I send back a jar. The boy never asks how far. Wise boy.'],
    click: ['Please touch nothing. I will know. I always know.', 'I am the Keeper of the Great Larder. It is a serious post. Please do not smile at the hat.', 'Yes, the room is larger than the door. No, I will not explain. A very good surveyor. And magic.', 'Be careful on the flags: the mosaic is a cheese wheel and the cheese is, in spirit, still in charge.', 'I have been here a hundred years or four. The mouse-hole is cosy. The ledger is endless.'],
    sleep: ['Zzz... forty-one thousand and two... zzz...']
  };
  function sleepTime(t) { return t >= 0.86 || t < 0.2; }
  function keeperAct(sc) { var m = sc.mouse; return !m ? 'Keeping the larder' : m.sleeping ? 'Asleep in a hollowed loaf' : m.act; }

  GW.Interior.addRoom({
    key: 'pantry', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    title: 'The Great Pantry', sub: 'Bigger on the inside', subClosed: 'The Pantry, after hours', paint: paint, overlays: overlays,
    windowLine: function () { return 'A stained-glass window of vegetables, glowing like a sermon on soup.'; },
    closed: function (sc, t) { return sleepTime(t); },
    extraPeople: function (t, sc) { var asleep = sleepTime(t); return [{ id: 'pantry-keeper', name: 'Brindle Nibblewick', role: 'Pantry-Wizard, Keeper of the Great Larder', here: true, activity: sc && sc.mouse ? keeperAct(sc) : (asleep ? 'Asleep in a hollowed loaf' : 'Keeping the great ledger') }]; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-pantry-', cr = L.crisp, G = L.G(), sh = mouseSheet();
      var tx = cr(sc, T0 + 'mouse', sh.c); sh.names.forEach(function (n, i) { if (!tx.has(n)) tx.add(n, 0, i * MFW, 0, MFW, MFH); });
      var jt = cr(sc, T0 + 'jar', jarSprite()); for (var q = 0; q < 4; q++) if (!jt.has('j' + q)) jt.add('j' + q, 0, q * 22, 0, 22, 48);
      var bt = cr(sc, T0 + 'bed', bedSprite()); if (!bt.has('b0')) { bt.add('b0', 0, 0, 0, 32, 24); bt.add('b1', 0, 32, 0, 32, 24); }
      sc.doorAt = art.doorAt;
      sc.jar = A(sc.add.image(art.jarPos.x, art.jarPos.y, T0 + 'jar', 'j0').setOrigin(0, 0).setDepth(6)); sc.jarT = 4000; sc.jarPopT = 0; sc.voiceT = 0;
      sc.bed = A(sc.add.image(art.bedAt[0], art.bedAt[1] + 2, T0 + 'bed', 'b0').setOrigin(0.5, 1).setDepth(100 + (2.0 + 1.0) * 10 - 5));
      var t = L.timeNow(), asleep = sleepTime(t), n0 = NODES[asleep ? 'bed' : 'hub'];
      var shk = GW.Sprites && GW.Sprites.SHADOW_KEY;
      var m = sc.mouse = { x: n0.x, y: n0.y, z: 0, at: asleep ? 'bed' : 'hub', path: [], dir: n0.face || 'down', anim: 'idle', fi: 0, ft: 0, wait: 1500, act: 'Keeping the larder', talkT: 5000, sleeping: asleep, lad: null, blinkT: 2500, zzT: 0 };
      m.sp = A(sc.add.image(0, 0, T0 + 'mouse', 'd0').setOrigin(0.5, 1).setDepth(100).setVisible(!asleep));
      m.sh = (shk && sc.textures.exists(shk)) ? A(sc.add.image(0, 0, shk).setDepth(99).setAlpha(0.8)) : null;
      sc.bed.setFrame(asleep ? 'b1' : 'b0');
      sc.beam = A(sc.add.image(0, 0, T0 + 'shaft').setOrigin(0, 0).setDepth(5106).setBlendMode((window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1).setAlpha(0));
      sc.mist = 0; sc.motes = [];
      sc.coldPuff = function () {
        sc.doorT = 2600; amb('roomCue', 'cold');
        for (var j = 0; j < 6; j++) { var im = sc.puff(art.coldAt[0] - 10 + j * 4, art.coldAt[1] - 8 - (j % 3) * 6, 'gwi-steam', -14 - Math.random() * 8, 2600, 5240); if (im && im.setTint) im.setTint(0xcfeaff); }
      };
      sc.jarPop = function () { sc.jarPopT = 2200; sc.voiceT = 650; amb('roomCue', 'jar'); };
      sc.mouseSay = function (txt) { if (!txt || m.sleeping) return; var p = P(m.x, m.y, m.z); sc.say(txt, p[0], p[1] - 36, 'velda'); };
      sc.dyn.push(function (ax, ay) {
        if (m.sleeping || !m.sp.visible) return null; var p = P(m.x, m.y, m.z);
        if (ax > p[0] - 10 && ax < p[0] + 10 && ay > p[1] - 33 && ay < p[1] + 2) return { kind: 'static', s: { x: p[0] - 1, y: p[1] - 36, w: 2, h: 4, kind: 'velda', stop: false, texts: LINES.click, info: function () { return { name: 'Brindle Nibblewick', role: 'Pantry-Wizard, Keeper of the Great Larder', activity: m.act }; }, fn: function () { m.wait = Math.max(m.wait, 2500); } } };
        return null;
      });
      sc.dyn.push(function (ax, ay) {
        if (sc.bed && m.sleeping && ax > art.bedAt[0] - 16 && ax < art.bedAt[0] + 16 && ay > art.bedAt[1] - 22 && ay < art.bedAt[1] + 2) return { kind: 'static', s: { x: art.bedAt[0] - 1, y: art.bedAt[1] - 24, w: 2, h: 4, kind: 'velda', texts: LINES.sleep, info: function () { return { name: 'Brindle Nibblewick', role: 'Pantry-Wizard, Keeper of the Great Larder', activity: 'Asleep in a hollowed loaf' }; } } };
        for (var i = 0; i < art.zones.length; i++) { var z = art.zones[i]; if (L.inPoly(z.poly, ax, ay)) return { kind: 'static', s: { x: ax - 1, y: ay - 4, w: 2, h: 4, kind: 'parch', texts: z.texts, fn: z.fn, stop: z.stop } }; }
        return null;
      });
      sc.ambOn = true; amb('setRoomAmbience', 'pantry');
      var ambOff = function () { if (sc.ambOn) { sc.ambOn = false; amb('setRoomAmbience', null); } };
      sc.ambOff = ambOff; try { sc.events.once('shutdown', ambOff); sc.events.once('destroy', ambOff); } catch (e) { /* tick covers it */ }
    },
    tick: function (sc, dt, t, time) {
      var m = sc.mouse, art = sc.art, T0 = 'gwi-pantry-'; if (!m) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      // the jar rattles now and then; a click pops its lid
      sc.jarT -= dt; if (sc.jarPopT > 0) { sc.jarPopT -= dt; sc.jar.setFrame('j3'); if (sc.jarPopT <= 0) { sc.jarT = 5000 + Math.random() * 4000; sc.jar.setFrame('j0'); } }
      else if (sc.jarT <= 0) { var ph = Math.floor((-sc.jarT) / 70); sc.jar.setFrame('j' + [1, 2, 1, 2, 0][Math.min(4, ph)]); if (-sc.jarT > 560) sc.jarT = 5500 + Math.random() * 5500; }
      else sc.jar.setFrame('j0');
      if (sc.voiceT > 0) { sc.voiceT -= dt; if (sc.voiceT <= 0) { var jp = art.jarPos; sc.say('"Is it Tuesday?"', jp.x + 11, jp.y - 2, 'velda'); } }
      var dayK = 1 - L.nightOf(t).night; sc.beam.setAlpha(0.2 * dayK);
      // the cold store breathes
      sc.mist -= dt; if (sc.mist <= 0) { sc.mist = 1300 + Math.random() * 1500; var im = sc.puff(art.coldAt[0] - 8 + Math.random() * 16, art.coldAt[1] - 2, 'gwi-steam', -9, 2800, 5240); if (im && im.setTint) im.setTint(0xcfeaff); }
      // the Keeper
      var asleep = sleepTime(t), here = !m.sleeping;
      if (asleep && !m.sleeping && !m.goingBed) { m.goingBed = true; m.path = route(EDGES, m.at, 'bed').slice(1); m.lad = null; m.wait = 0; m.act = 'Heading to bed (a hollowed loaf)'; }
      if (!asleep && m.sleeping) { m.sleeping = false; m.goingBed = false; m.x = NODES.bed.x; m.y = NODES.bed.y; m.at = 'bed'; m.path = ['insR']; m.wait = 600; sc.bed.setFrame('b0'); m.sp.setVisible(true); m.act = 'Up with the lark. (A very small lark.)'; }
      if (!m.sleeping) {
        var nodeOf = function (id) { return NODES[id]; }, step = 1.35 * dt / 1000;
        if (m.lad) {                      // on a ladder: up, reach, down
          var Ld = LADS[m.lad.w], k = m.lad;
          if (k.phase === 'up') { k.z += 24 * dt / 1000; if (k.z >= k.target) { k.z = k.target; k.phase = 'reach'; k.t = 2600; m.act = 'Reaching for a jar on the ' + ['third', 'fourth', 'fifth', 'sixth'][k.tier] + ' tier'; sc.mouseSay(pick(LINES.reach)); amb('roomCue', 'ladder'); } }
          else if (k.phase === 'reach') { k.t -= dt; if (k.t <= 0) k.phase = 'down'; }
          else { k.z -= 28 * dt / 1000; if (k.z <= 0) { k.z = 0; m.lad = null; m.wait = 600; m.act = 'Back on solid floor, clutching a jar'; } }
          if (m.lad) {
            var uu = Ld.xb + 7 + (Ld.xt - Ld.xb) * k.z / Ld.top; m.z = k.z + 2; m.anim = k.phase === 'reach' ? 'reach' : (Math.floor(time / 220) & 1 ? 'climb1' : 'climb0');
            if (k.w === 'R') { m.x = uu / 16; m.y = 0.2; } else { m.x = 0.2; m.y = uu / 16; }
            m.dir = 'up';
          }
        } else if (m.path.length) {
          var n = nodeOf(m.path[0]), dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy);
          if (d <= step) { m.x = n.x; m.y = n.y; m.at = m.path.shift(); }
          else { m.x += dx / d * step; m.y += dy / d * step; var sx = dx - dy, sy = (dx + dy) / 2; m.dir = Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); m.anim = 'walk'; }
          if (!m.path.length) {
            var sp = NODES[m.at]; m.dir = sp.face || 'down'; m.anim = sp.anim || 'idle'; m.act = sp.act || m.act; m.wait = sp.wait ? sp.wait[0] + Math.random() * (sp.wait[1] - sp.wait[0]) : 2500;
            if (m.goingBed && m.at === 'bed') { m.sleeping = true; m.sp.setVisible(false); sc.bed.setFrame('b1'); }
            else if (sp.ladder) { var tier = (Math.random() * 4) | 0; m.lad = { w: sp.ladder, phase: 'up', z: 0, target: [52, 72, 92, 112][tier], tier: tier, t: 0 }; m.act = 'Climbing the ladder'; }
            else { if (sp.anim === 'cast') { sc.burst(P(m.x, m.y, 20)[0] + 6, P(m.x, m.y, 24)[1] - 12, 'gwi-sparkle', 8, null, 36); } if (Math.random() < 0.8) sc.mouseSay(pick(LINES[sp.anim] || LINES[m.at] || LINES.exit)); }
          }
        } else {
          m.wait -= dt;
          if (m.wait <= 0) {
            var pool = ['lect', 'insL', 'insR', 'jar', 'cold', 'cast', 'ladL', 'ladR', 'lect', 'exit'].filter(function (s) { return s !== m.at; }), to = pick(pool);
            m.path = route(EDGES, m.at, to).slice(1);
          }
          m.talkT -= dt; if (m.talkT <= 0) { m.talkT = 12000 + Math.random() * 7000; if (Math.random() < 0.5) sc.mouseSay(pick(LINES[m.anim] || LINES[m.at] || LINES.exit)); }
        }
        // animation frame from state
        var fr = 'd0'; m.ft += dt; m.blinkT -= dt;
        var flip = false, view = m.dir, a = m.anim;
        if (a === 'walk') { var wp = (Math.floor(time / 170) % 4); if (view === 'down') fr = ['dw1', 'd0', 'dw2', 'd0'][wp]; else if (view === 'up') fr = ['uw1', 'u0', 'uw2', 'u0'][wp]; else { fr = ['sw1', 's0', 'sw2', 's0'][wp]; flip = view === 'right'; } }
        else if (a === 'climb0' || a === 'climb1') fr = a;
        else if (a === 'reach') fr = view === 'down' ? 'd0' : 'reach';
        else if (a === 'write') { fr = 'write'; flip = false; }
        else if (a === 'cast') fr = (Math.floor(time / 260) & 1) ? 'cast' : 'cast2';
        else if (a === 'shiver') fr = (Math.floor(time / 90) & 1) ? 'shiver0' : 'shiver1';
        else { if (view === 'up') fr = 'u0'; else if (view === 'left' || view === 'right') { fr = 's0'; flip = view === 'right'; } else fr = m.blinkT < 0 ? 'blink' : 'd0'; if (m.blinkT < -140) m.blinkT = 2200 + Math.random() * 3000; }
        if (a === 'write') { m.dir = 'left'; }
        m.sp.setFrame(fr).setFlipX(flip);
        var pp = P(m.x, m.y, m.z || 0), ladder = !!m.lad;
        m.sp.setPosition(Math.round(pp[0]), Math.round(pp[1])).setDepth(ladder ? 400 : sc.depthAt(m.x, m.y));
        if (m.sh) m.sh.setPosition(pp[0], pp[1] - 1).setDepth(m.sp.depth - 0.2).setAlpha(ladder ? 0 : 0.8);
        if (a === 'shiver' && (Math.floor(time / 700) % 3 === 0) && Math.random() < 0.02) { var fi = sc.puff(pp[0] + 4, pp[1] - 28, 'gwi-steam', -10, 1200, 5245); if (fi && fi.setTint) fi.setTint(0xcfeaff); }
      } else {
        m.sp.setVisible(false); if (m.sh) m.sh.setAlpha(0);
        m.zzT -= dt; if (m.zzT <= 0) { m.zzT = 3200 + Math.random() * 1600; sc.puff(art.bedAt[0] + 8, art.bedAt[1] - 18, 'gwi-zzz', -10, 2400, 5245); }
      }
      void T0;
    }
  });
  GW.Interior.EGGS.push(
    { id: 'bottomless-pantry-jar', room: 'pantry', label: 'A jar on a high pantry shelf, labelled "Do not open: jam, probably." It rattles on its own. Its lid pops, and a tiny voice asks, "Is it Tuesday?"' }
  );
})();
