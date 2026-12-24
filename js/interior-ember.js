/* Griffinwood Village - js/interior-ember.js (v48)  Three rooms on Emberdown (js/emberdown.js)
 *   'ember-hoard'   The dragons' hoard: heaps of gold nobody sorted, the great sleeping hollow (egg dragon-pillow, 2nd tap: lie down), and
 *                   the wall where somebody counted (clue two-marks).
 *   'ember-hollow'  The cave where the chicks hatched: painted shells on a shelf like teacups (egg shell-teacups, the one marked T).
 *   'ember-high'    The highest nest, walls of open sky: the view east (egg highest-nest) and the island below (clue all-face-east).
 * Furniture painted with poly(), like the Underneath rooms.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function foot(g, x0, y0, x1, y1, z) { var n = 'rgba(0,0,0,0)'; box(g, x0, y0, x1, y1, 0, z, n, n, n); }   // maps round things (heaps, nests) as furniture without drawing a box
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function ambOn(sc, name) {
    sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(name || 'cottage'); } catch (e) { /* optional */ }
    var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function doorStatic(add, id, key, line, DU) { var d = W('L', DU / 16 + 0.75, 0, 0); add({ id: id, x: d[0] - 14, y: d[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) { sc.say(line, d[0] + 10, d[1] - 58, 'parch'); L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === key) GW.Interior.close(); } catch (e) { /* stays */ } }, 650); } }); }
  function clue(id) { try { if (GW.EastMystery) GW.EastMystery.clue(id); } catch (e) { /* optional */ } }
  function room(o) { GW.Interior.addRoom(Object.assign({ building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; }, overlays: overlays, closed: function () { return false; } }, o)); }
  function tex(sc, key, draw) { if (!sc.textures.exists(key)) sc.textures.addCanvas(key, draw()); return key; }
  function rock(seams) {
    return function (Fn, D, len, lit, r2) {
      var H = 170, i, k; Fn(0, 0, len, H, D('#3e3846')); for (i = 0; i < len * 1.6; i++) { var x = r2() * len | 0, y = r2() * H | 0; Fn(x, y, 4 + (r2() * 9 | 0), 2, D(['#2e2934', '#4a4452', '#524b5a'][i % 3])); }
      for (k = 0; k < seams; k++) { var sx = r2() * len, sy = 0, dx = r2() - 0.5; for (i = 0; i < 90; i++) { sx += dx + (r2() - 0.5) * 1.6; sy += 1.6; if (sx > 0 && sx < len && r2() > 0.12) Fn(sx | 0, sy | 0, 2, 2, D(r2() < 0.35 ? '#ffe08a' : '#d8983a')); } }
    };
  }
  var FLOOR = ['#4a4450', '#443e4a', '#3a3440', '#26222c', '#56505e'], GOLDS = ['#9a6a1c', '#c8932a', '#e8bc48', '#fbe08a'];
  function heap(g, x, y, w, h, n) {
    var c = P(x, y, 0), i; for (i = 0; i < h; i++) ell(g, c[0], c[1] - i, w * (1 - i / h * 0.86), w * 0.46 * (1 - i / h * 0.86), GOLDS[i < 2 ? 0 : 1]);
    for (i = 0; i < n; i++) { var a = rnd(i, x) * 6.283, t = rnd(i, y), q = (1 - t * 0.86) * Math.sqrt(rnd(i, 9)); R(g, c[0] + Math.cos(a) * w * q - 1, c[1] - t * h + Math.sin(a) * w * 0.42 * q, 3, 2, GOLDS[1 + (i % 3)]); if (i % 11 === 0) R(g, c[0] + Math.cos(a) * w * q, c[1] - t * h + Math.sin(a) * w * 0.42 * q, 1, 1, '#ffffff'); }
    return [c[0], c[1] - h];
  }

  // =================================================================== The Old Hoard
  (function () {
    var GEOM = { nx: 11, ny: 8, wh: 140 }, DU = 84, ART = null, bed = 0;
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4801, door: { u0: DU }, noWindow: true, planks: FLOOR, wallPaint: rock(5) }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the counting wall: slow claw marks above, neat talon marks below
      for (i = 0; i < 13; i++) { var a = W('R', 3.4 + i * 0.42, 0, 76), b = W('R', 3.4 + i * 0.42, 0, 50); for (var k = 0; k < 16; k++) R(g, a[0] + k * 0.25, a[1] - 8 + k, 3, 1, '#a89aa8'); if (i % 5 === 4) for (k = 0; k < 28; k++) R(g, a[0] - 26 + k, a[1] - 8 + k * 0.05, 1, 2, '#a89aa8'); for (k = 0; k < 9; k++) R(g, b[0] + k * 0.2, b[1] - 4 + k, 1, 1, '#f0d890'); if (i % 5 === 4) for (k = 0; k < 24; k++) R(g, b[0] - 22 + k, b[1] - 8 + k * 0.42, 1, 1, '#f0d890'); }
      var cw = W('R', 6.0, 0, 64); add({ x: cw[0] - 48, y: cw[1] - 44, w: 96, h: 74, fn: function (sc) { clue('two-marks'); sc.say(['Somebody was counting, on the wall. Two rows. The top marks are slow and deep, each as long as your arm. The bottom ones are quick and neat, in fives. Two hands, or two sorts of hands. They count the very same winters, side by side.', 'Halfway along, one of the neat marks has been added to the big row by mistake. The next big mark has gone round it, carefully, so as not to spoil it.'][(sc.cwN = (sc.cwN == null ? -1 : sc.cwN) + 1) % 2], cw[0], cw[1] - 46, 'parch'); } });
      // the sleeping hollow
      var c = P(6.4, 4.9, 0); ell(g, c[0], c[1] + 2, 66, 32, '#6c6474'); ell(g, c[0], c[1], 63, 30, '#524b5a'); ell(g, c[0], c[1] + 1, 58, 27, '#2a2530'); ell(g, c[0], c[1] + 4, 50, 21, '#352e38'); ell(g, c[0] + 4, c[1] + 8, 36, 13, '#4a3a3e');
      for (i = 0; i < 40; i++) { var q = rnd(i, 3) * 6.283, rr = Math.sqrt(rnd(i, 4)); R(g, c[0] + Math.cos(q) * 50 * rr, c[1] + 3 + Math.sin(q) * 20 * rr, 3, 1, i % 4 ? '#5a4a4c' : '#e0a040'); } halo(gg, c[0], c[1], 74, '#ffb060', 0.35); art.bedP = c;
      add({ x: c[0] - 60, y: c[1] - 26, w: 120, h: 56, fn: function (sc) {
        bed++; if (bed === 2) { sc.say('You lie down in the very middle, just to see. It is still warm. It is warm like a stone step at the end of summer. You feel extremely safe, and about as big as a button. You stay for longer than you meant to.', c[0], c[1] - 34, 'parch'); sc.cosy = 5200; sc.findEgg('dragon-pillow'); return; }
        sc.say(bed === 1 ? 'A hollow in the floor, worn by something enormous, turning round three times before it lay down, every night, for hundreds of years. It is still warm. (There is room to lie down.)' : 'Still warm. It would be a waste not to.', c[0], c[1] - 34, 'parch'); } });
      // the gold
      foot(g, 0.7, 0.7, 2.9, 2.9, 16); foot(g, 8.3, 0.7, 10.6, 2.8, 14); foot(g, 9.1, 5.7, 10.6, 7.2, 10); foot(g, 2.3, 6.2, 3.8, 7.6, 10);
      var h1 = heap(g, 1.7, 1.8, 40, 34, 260), h2 = heap(g, 9.4, 1.7, 34, 28, 210), h3 = heap(g, 9.8, 6.4, 22, 15, 100), h4 = heap(g, 3.0, 6.9, 20, 13, 90); void h4;
      R(g, h2[0] - 6, h2[1] - 4, 12, 8, '#7a5232'); R(g, h2[0] - 6, h2[1] - 4, 12, 2, '#9a6c44'); R(g, h2[0] - 1, h2[1] - 1, 3, 3, '#fbe08a');
      R(g, h1[0] - 8, h1[1] + 4, 3, 14, '#e8e4f0'); R(g, h1[0] - 11, h1[1] + 6, 9, 2, '#c8932a'); ell(g, h1[0] + 12, h1[1] + 10, 5, 4, '#c84a5a'); R(g, h1[0] + 9, h1[1] + 7, 2, 2, '#ffd0d8');
      art.sparks = [h1, h2, h3]; halo(gg, h1[0], h1[1] + 14, 60, '#ffd060', 0.35); halo(gg, h2[0], h2[1] + 12, 50, '#ffd060', 0.3);
      add({ x: h1[0] - 38, y: h1[1] - 4, w: 76, h: 46, texts: ['Dragon gold, heaped up to the wall. Nobody sorted this. It was all just pushed into the corner, the way you do before visitors.', 'You pick up a coin. It is so old that the king on it has been worn into a smile. You put it back. It is not that sort of treasure. It is the sort you sleep next to.'] });
      add({ x: h2[0] - 30, y: h2[1] - 8, w: 60, h: 44, texts: ['A small wooden chest sits on top of the heap. It is not locked. Inside is a neat griffin feather, a boiled sweet, and a note in very large writing: "FOR YOU. FROM DOWNSTAIRS."', 'More gold. Somebody has begun sorting this heap by size, in the neat quick way of somebody with talons, and then given up, and drawn a little face in it.'] });
      add({ x: h3[0] - 20, y: h3[1] - 4, w: 40, h: 26, texts: ['A smaller heap. A starter heap. For somebody just beginning.'] });
      doorStatic(add, 'hoard-door', 'ember-hoard', 'Back out into the sea air. Your pockets are warm.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    room({ key: 'ember-hoard', geom: GEOM, title: 'The Old Hoard', sub: 'Emberdown', subClosed: 'Everything in its place first.', paint: paint, windowLine: function () { return 'No window. It glows by itself.'; },
      build: function (sc, art) { ambOn(sc, 'hulk-cellar'); sc.sp = [0, 1, 2, 3, 4, 5, 6, 7].map(function (j) { var p = art.sparks[j % 3]; return { x: p[0] - 24 + rnd(j, 1) * 48, y: p[1] + 6 + rnd(j, 2) * 20, im: sc.A(sc.add.image(0, 0, tex(sc, 'gwi-ember-spark', function () { var o = mk(5, 5); R(o.g, 2, 0, 1, 5, '#fff8d8'); R(o.g, 0, 2, 5, 1, '#fff8d8'); return o.c; })).setDepth(5420).setAlpha(0)) }; });
        sc.warm = sc.A(sc.add.image(art.bedP[0], art.bedP[1], tex(sc, 'gwi-ember-warm', function () { var o = mk(150, 80), gr = o.g.createRadialGradient(75, 40, 4, 75, 40, 74); gr.addColorStop(0, 'rgba(255,190,100,0.75)'); gr.addColorStop(1, 'rgba(255,190,100,0)'); o.g.fillStyle = gr; o.g.fillRect(0, 0, 150, 80); return o.c; })).setOrigin(0.5, 0.5).setDepth(5410).setAlpha(0)); },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); if (!sc.sp) return; sc.sp.forEach(function (s, j) { s.im.setPosition(s.x, s.y).setAlpha(Math.max(0, Math.sin(time * 0.002 + j * 1.9)) * 0.9); }); if (sc.cosy > 0) sc.cosy -= dt; sc.warm.setAlpha(sc.cosy > 0 ? Math.min(1, sc.cosy / 1200) * 0.8 : 0.18 + 0.06 * Math.sin(time * 0.0014)); } });
  })();

  // =================================================================== The Eggshell Hollow
  (function () {
    var GEOM = { nx: 7, ny: 6, wh: 100 }, DU = 50, ART = null, cupN = 0;
    var SH = { x0: 1.6, y0: 0.15, x1: 6.4, y1: 0.75 };
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4802, door: { u0: DU }, noWindow: true, planks: FLOOR, wallPaint: rock(2) }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i, j;
      box(g, SH.x0, SH.y0, SH.x1, SH.y1, 24, 28, '#b88a5a', '#7a5232', '#5a3a20'); box(g, SH.x0, SH.y0, SH.x1, SH.y1, 50, 54, '#b88a5a', '#7a5232', '#5a3a20');
      var C = ['#f4c8c0', '#c8e0f0', '#f0e0a8', '#cfe8c0', '#e0c8ec', '#f8f0e0']; art.cups = [];
      for (j = 0; j < 2; j++) for (i = 0; i < 8; i++) { var p = P(SH.x0 + 0.35 + i * 0.58, 0.5, 28 + j * 26), col = C[(i * 5 + j * 2) % 6]; ell(g, p[0], p[1] - 3, 5, 3, '#8a7a8a'); ell(g, p[0], p[1] - 5, 5, 4, col); for (var k = -4; k <= 4; k += 2) R(g, p[0] + k, p[1] - 10 + Math.abs(k % 4), 2, 3, col); R(g, p[0] - 3, p[1] - 6, 1, 3, '#ffffff'); if (i === 5 && j === 0) { R(g, p[0] - 1, p[1] - 6, 4, 1, '#8a3040'); R(g, p[0], p[1] - 6, 1, 4, '#8a3040'); art.tP = [p[0], p[1] - 5]; } else R(g, p[0], p[1] - 5, 2, 2, ['#5a7ab0', '#c07040', '#5a9a5a'][(i + j) % 3]); }
      var mid = P(4.0, 0.5, 44); add({ x: mid[0] - 52, y: mid[1] - 44, w: 104, h: 74, fn: function (sc) { cupN++; sc.say(['Eggshells: the bottom halves, washed, and set along two shelves like the best teacups. Each one is painted with a small mark: a leaf, a wave, a star. One for everybody who ever hatched here.', 'You count sixteen shells. Not one of them is chipped. Whoever kept these was very proud.'][(cupN - 1) % 2], mid[0], mid[1] - 48, 'parch'); } });
      add({ x: art.tP[0] - 9, y: art.tP[1] - 10, w: 18, h: 18, fn: function (sc) { sc.say('This one has a tiny wobbly "T" on it. T for Thane. He was once small enough to fit in a teacup. You must never, ever mention it to him.', art.tP[0], art.tP[1] - 18, 'parch'); sc.findEgg('shell-teacups'); } });
      foot(g, 2.5, 2.3, 5.1, 4.9, 10); var n = P(3.8, 3.6, 0); ell(g, n[0], n[1] + 2, 44, 21, '#2b2140'); ell(g, n[0], n[1], 43, 20, '#7a5a32'); for (i = 0; i < 260; i++) { var a = rnd(i, 1) * 6.283, q = 0.74 + rnd(i, 2) * 0.28; R(g, n[0] + Math.cos(a) * 42 * q - 3, n[1] - 5 + Math.sin(a) * 19 * q, 6, 1, ['#5a3e22', '#9a7a48', '#b89a62', '#d4b880'][i % 4]); }
      ell(g, n[0], n[1] - 5, 30, 13, '#e8dcc4'); for (i = 0; i < 60; i++) { a = rnd(i, 6) * 6.283; q = Math.sqrt(rnd(i, 7)); R(g, n[0] + Math.cos(a) * 27 * q, n[1] - 5 + Math.sin(a) * 11 * q, 4, 1, i % 3 ? '#fbf4e4' : '#d0c0a0'); }
      add({ x: n[0] - 42, y: n[1] - 24, w: 84, h: 44, texts: ['The hatching nest, low and wide and very soft. All round the edge the twigs have been nibbled, at about the height of somebody\'s first day.', 'Under the down there is a toy: a small wooden dragon, with the paint loved off it.'] }); halo(gg, n[0], n[1] - 4, 50, '#ffc080', 0.35);
      for (i = 0; i < 7; i++) { var mP = W('L', 1.0, 0, 18 + i * 9); R(g, mP[0] - 5, mP[1], 9 - (i % 3), 1, '#f0d890'); } var mk0 = W('L', 1.0, 0, 46); add({ x: mk0[0] - 14, y: mk0[1] - 36, w: 28, h: 72, texts: ['Scratches on the wall, one above another: how tall everybody was. They stop at the height where you would start having to fly out of the door.'] });
      doorStatic(add, 'hollow-door', 'ember-hollow', 'Out into the bright air. You duck. They must have ducked, by the end.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    room({ key: 'ember-hollow', geom: GEOM, title: 'The Eggshell Hollow', sub: 'Emberdown', subClosed: 'Low ceiling. Mind your wings.', paint: paint, windowLine: function () { return 'Only the way in, and the sea beyond it.'; }, build: function (sc) { ambOn(sc, 'cottage'); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); } });
  })();

  // =================================================================== The Highest Nest: walls of sky
  (function () {
    var GEOM = { nx: 8, ny: 8, wh: 150 }, DU = 92, ART = null;
    function sky(right) {
      return function (Fn, D, len, lit, r2) {
        var H = 180, z, i, x, S = [[0x9a, 0xd8, 0xd8], [0xf8, 0xd8, 0xb0], [0xf4, 0xb8, 0xa8], [0xb8, 0xa8, 0xd8], [0x7a, 0xa0, 0xdc]];
        for (z = 0; z < H; z += 2) { var c; if (z < 34) c = z < 30 ? (z % 8 < 2 ? '#5aa0c4' : '#3f86b4') : '#8ac4d8'; else { var k = Math.min(3.99, (z - 34) / 30), q = Math.floor(k), t = k - q; c = 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(S[q][j] * (1 - t) + S[q + 1][j] * t); }).join(',') + ')'; } Fn(0, z, len, 2, c); }
        if (right) [[26, 56, 16], [52, 84, 20], [82, 62, 17], [106, 44, 13]].forEach(function (m) { for (x = -m[2]; x <= m[2]; x++) { var h = m[1] * (1 - Math.pow(Math.abs(x) / m[2], 1.7)); if (m[0] + x < 0 || m[0] + x >= len) continue; Fn(m[0] + x, 32, 1, h, x < 0 ? '#a4d0ae' : '#7cb4a4'); if (h > m[1] * 0.4) Fn(m[0] + x, 32 + m[1] * 0.4, 1, 4, '#fbeee4'); } });
        for (i = 0; i < 6; i++) { x = r2() * (len - 34) | 0; z = 96 + (r2() * 60 | 0); Fn(x, z, 30, 3, '#fff2e6'); Fn(x + 5, z + 3, 18, 3, '#ffffff'); Fn(x + 9, z + 6, 8, 2, '#ffffff'); }
      };
    }
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var side = 0, K = L.roomKit({ seed: 4803, door: { u0: DU }, noWindow: true, planks: ['#b89a62', '#a88850', '#8a6a3c', '#5a3e22', '#d4b880'], wallPaint: function (Fn, D, len, lit, r2) { sky(side++ % 2 === 0)(Fn, D, len, lit, r2); } }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      for (i = 0; i < 520; i++) { var e = rnd(i, 1) * 32, s = Math.floor(e / 8), f = (e % 8), w = rnd(i, 2) * 0.7, u = s === 0 ? f : s === 1 ? 8 - w : s === 2 ? f : w, v = s === 0 ? w : s === 1 ? f : s === 2 ? 8 - w : f, p = P(u, v, rnd(i, 3) * 9); R(g, p[0] - 5, p[1], 11, 1, ['#5a3e22', '#7a5a32', '#9a7a48', '#d4b880'][i % 4]); }
      foot(g, 2.4, 2.4, 6.0, 6.0, 8); var c = P(4.2, 4.2, 0); ell(g, c[0], c[1], 58, 28, '#e8dcc4'); for (i = 0; i < 180; i++) { var a = rnd(i, 6) * 6.283, q = Math.sqrt(rnd(i, 7)); R(g, c[0] + Math.cos(a) * 60 * q, c[1] + Math.sin(a) * 29 * q, 5, 1, i % 3 ? '#fbf4e4' : '#d0c0a0'); } halo(gg, c[0], c[1], 70, '#fff0c0', 0.3);
      add({ x: c[0] - 56, y: c[1] - 26, w: 112, h: 52, texts: ['The highest nest: the biggest, the softest, and the tidiest. There is one dent in the down, in the middle, still the right size for somebody. The dent faces east.', 'You sit in it for a while with your chin on the edge. It is a very good nest for thinking in.'] });
      var vw = W('R', 3.9, 0, 66); add({ x: vw[0] - 54, y: vw[1] - 52, w: 108, h: 88, fn: function (sc) { sc.say(['East. Green mountains, standing up out of the morning, with the clouds going round them like scarves. The feather pulls so hard toward them that you have to hold on to it with both hands. That is where they went.', GW.East && GW.East.has('wind') ? 'The clouds are racing over the green mountains, and between them, dozens of tiny bright specks are dancing. Kites. And one more speck, higher than all of them, gold. Then the cloud closes.' : 'You watch for a long time. The clouds round the mountains have not moved at all. There is no wind over there. None. A small boat could cross that. It is odd, though, for mountains that tall to be so quiet.'][(sc.vwN = (sc.vwN == null ? -1 : sc.vwN) + 1) % 2], vw[0], vw[1] - 40, 'parch'); sc.findEgg('highest-nest'); try { if (GW.East) GW.East.set('view'); } catch (e) { /* optional */ } } });
      var dn = P(6.9, 6.6, 6); R(g, dn[0] - 3, dn[1] - 18, 4, 18, '#5a3a20'); R(g, dn[0] - 9, dn[1] - 25, 17, 8, '#7a5232'); R(g, dn[0] - 8, dn[1] - 24, 15, 6, '#f3e6c4'); R(g, dn[0] - 5, dn[1] - 21, 8, 1, '#7a4a2a'); R(g, dn[0] + 2, dn[1] - 22, 2, 3, '#7a4a2a');
      add({ x: dn[0] - 20, y: dn[1] - 30, w: 42, h: 36, fn: function (sc) { clue('all-face-east'); sc.say(['A scratched arrow on a post, at the edge, pointing down. You lean over and look. All the nests are laid out below like a map, and every one of them has been turned, just so, to face the green mountains. All of them. You can see the marks where they were pushed.', 'All the nests, all facing one way. As if everybody had wanted to be able to see it from bed.'][(sc.dnN = (sc.dnN == null ? -1 : sc.dnN) + 1) % 2], dn[0] - 20, dn[1] - 34, 'parch'); } });
      doorStatic(add, 'high-door', 'ember-high', 'Down the vine steps, holding on to your hat.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    room({ key: 'ember-high', geom: GEOM, title: 'The Highest Nest', sub: 'The top of the crag, Emberdown', subClosed: 'It always looks like morning up here.', paint: paint, windowLine: function () { return 'It is all window.'; },
      build: function (sc) { ambOn(sc, 'cottage'); sc.gl = [0, 1].map(function (j) { return sc.A(sc.add.image(0, 0, tex(sc, 'gwi-ember-gull', function () { var o = mk(13, 5); [0, 1, 2, 3, 4, 5].forEach(function (i) { R(o.g, 6 - i, 3 - i * 0.5, 1, 1, '#ffffff'); R(o.g, 6 + i, 3 - i * 0.5, 1, 1, '#ffffff'); }); return o.c; })).setDepth(4)); }); },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); if (!sc.gl) return; var o = W('R', 0, 0, 100); sc.gl.forEach(function (g, j) { var k = (time * 0.00004 + j * 0.45) % 1; g.setPosition(o[0] + 10 + k * 100, o[1] + 18 + k * 30 + Math.sin(time * 0.002 + j) * 3); }); } });
  })();
})();
