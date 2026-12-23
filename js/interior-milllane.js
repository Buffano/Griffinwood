/* Griffinwood Village - js/interior-milllane.js (v47)
 * Three rooms for Mill Lane and what it feeds:
 *   'old-mill'       The founders' watermill (js/milllane.js opens it): the millstones (egg first-flour, 3rd tap once the wheel turns), the
 *                    great gear, sacks, and a recipe in a hand very like Mabel Hopkirk's.
 *   'old-miller'     The miller's house in the Old Streets (js/oldstreets.js, once every lamp is lit): the paper windmill (egg
 *                    paper-windmill), the drawing of a mill with sails, and a very small jam jar labelled MINNOW.
 *   'garden-cellar'  The cellar under the Sunken Garden: down the garden stair (js/garden.js) or along the water tunnel from Mill Lane,
 *                    once the wheel turns. Shelves of jars (egg pickled-moonlight; the jar shrimp), floating lanterns, a deep round pool,
 *                    and Minnow, who has been humming (egg work-song, 3rd tap). She is a cellar whale. She likes it here: the acoustics.
 * Furniture painted with poly(), like the other Underneath rooms.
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
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function ambOn(sc, name) {
    sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(name || 'cottage'); } catch (e) { /* optional */ }
    var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function closeSoon(key) { setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === key) GW.Interior.close(); } catch (e) { /* stays */ } }, 650); }
  function doorStatic(add, id, key, line, DU) { var d = W('L', DU / 16 + 0.75, 0, 0); add({ id: id, x: d[0] - 14, y: d[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) { sc.say(line, d[0], d[1] - 58, 'parch'); L.sfx('door'); closeSoon(key); } }); }
  function running() { return !!(GW.MillLane && GW.MillLane.running && GW.MillLane.running()); }
  function room(o) {
    GW.Interior.addRoom(Object.assign({ building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; }, overlays: overlays, closed: function () { return false; } }, o));
  }
  function tex(sc, key, draw) { if (!sc.textures.exists(key)) sc.textures.addCanvas(key, draw()); return key; }
  function rockWalls(band, dots) {
    return function (Fn, D, len, lit, r2) {
      var H = 160, row, i; Fn(0, 0, len, H, D('#6a625c'));
      for (row = 0; row * 14 < H; row++) { Fn(0, row * 14, len, 1, D('#4a4240')); for (i = (row % 2) * 12 + (r2() * 6 | 0); i < len; i += 24) Fn(i, row * 14, 1, 14, D('#4a4240')); }
      for (i = 0; i < len * 2; i++) Fn(r2() * len | 0, r2() * H | 0, 1, 1, D('#7a726c'));
      if (band) { Fn(0, 60, len, 4, D(band)); for (i = 0; i < len; i += 8) Fn(i + 2, 61, 3, 2, D(dots || '#e8dcc0')); }
    };
  }
  var STONE = ['#7a726c', '#6e665e', '#5a524c', '#3a3430', '#8a827a'];

  // =================================================================== The old mill
  (function () {
    var GEOM = { nx: 8, ny: 6, wh: 120 }, DU = 44, ART = null, stoneN = 0;
    var BED = { x0: 4.5, y0: 2.4, x1: 6.5, y1: 4.2 }, SACK = { x0: 2.3, y0: 4.5, x1: 3.9, y1: 5.6 }, BENCH = { x0: 0.5, y0: 0.3, x1: 2.3, y1: 1.0 };
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4701, door: { u0: DU }, noWindow: true, planks: ['#8a6a44', '#7a5c3a', '#6a4e30', '#4a3420', '#9a7a50'], wallPaint: rockWalls('#c8a040', '#7a4a2a') });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the axle through the wall, where the great gear hangs (the gear itself is drawn in build, so it can turn)
      art.gearP = W('R', 4.9, 0.12, 74);
      add({ x: art.gearP[0] - 34, y: art.gearP[1] - 34, w: 68, h: 66, fn: function (sc) { sc.say(running() ? 'The great gear, turning. Thud, thud, thud, like a slow and very contented heart. Its axle goes out through the wall to the wheel, and up through the roof to the windmill.' : 'A great wooden gear, taller than you. You push. It moves one tooth, and creaks, and waits for you to do something about the water.', art.gearP[0], art.gearP[1] - 40, 'parch'); } });
      // the recipe, pinned up over the workbench
      box(g, BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 18, '#9a6c44', '#6e4828', '#5a3a20');
      var bn = P(1.4, 0.65, 18); ell(g, bn[0] - 6, bn[1] - 3, 6, 3, '#e8dcc0'); R(g, bn[0] + 5, bn[1] - 9, 5, 8, '#a8642e'); R(g, bn[0] + 6, bn[1] - 11, 3, 2, '#7a4420');
      var rp = W('R', 1.4, 0, 60); R(g, rp[0] - 8, rp[1] - 14, 17, 21, '#5a3a20'); R(g, rp[0] - 7, rp[1] - 13, 15, 19, '#f3e6c4'); for (i = 0; i < 6; i++) R(g, rp[0] - 5, rp[1] - 10 + i * 3, i % 3 === 2 ? 7 : 11, 1, '#9a7a50');
      add({ x: rp[0] - 14, y: rp[1] - 20, w: 28, h: 32, texts: ['A recipe, pinned up: "APPLE CAKE. Apples (when we have apples). Flour (plenty). Patience (more than that)." The writing leans to the left and dots its i\'s with little hearts. Mabel Hopkirk, up on the hill, does exactly the same.', 'At the bottom of the recipe: "Pass this on." Somebody did. Three hundred years of somebodies.'] });
      add({ x: bn[0] - 26, y: bn[1] - 12, w: 52, h: 22, texts: ['A floury workbench, a scoop, and a jar labelled "SPARE HEARTS (FOR THE i\'S)". It is empty. It was well used.'] });
      // the millstones on their round bed, and the hopper on its frame
      box(g, BED.x0, BED.y0, BED.x1, BED.y1, 0, 12, '#8a6a44', '#6e4828', '#5a3a20');
      var c = P(5.5, 3.3, 12); ell(g, c[0], c[1] + 2, 27, 13, '#4a4240'); ell(g, c[0], c[1] - 3, 27, 13, '#8a827a'); ell(g, c[0], c[1] - 4, 25, 12, '#a89e94'); ell(g, c[0], c[1] - 9, 24, 11, '#5a5250'); ell(g, c[0], c[1] - 14, 24, 11, '#b8aea4');
      for (i = 0; i < 10; i++) { var an = i * Math.PI / 5; for (var r = 6; r < 22; r++) R(g, c[0] + Math.cos(an) * r, c[1] - 14 + Math.sin(an) * r * 0.46, 1, 1, '#8a827a'); }
      ell(g, c[0], c[1] - 14, 5, 2.4, '#3a3430'); art.stoneP = [c[0], c[1] - 14];
      R(g, c[0] - 24, c[1] - 46, 2, 44, '#5a3a20'); R(g, c[0] + 22, c[1] - 46, 2, 44, '#5a3a20'); R(g, c[0] - 24, c[1] - 47, 48, 3, '#7a5232');
      poly(g, [[c[0] - 14, c[1] - 58], [c[0] + 14, c[1] - 58], [c[0] + 4, c[1] - 34], [c[0] - 4, c[1] - 34]], '#7a5232'); poly(g, [[c[0], c[1] - 58], [c[0] + 14, c[1] - 58], [c[0] + 4, c[1] - 34], [c[0], c[1] - 34]], '#5a3a20'); ell(g, c[0], c[1] - 58, 14, 4, '#9a6c44'); ell(g, c[0], c[1] - 58, 11, 3, '#e0c070');
      add({ x: c[0] - 28, y: c[1] - 60, w: 56, h: 62, fn: function (sc) {
        if (!running()) { sc.say('Two great millstones, one on the other, and a hopper still full of golden grain. All they want is a push. A big one. From a river, ideally.', c[0], c[1] - 64, 'parch'); return; }
        stoneN++;
        if (stoneN === 3) { sc.say('The stones rumble round, and out of the spout, soft and white and warm, comes the first flour in three hundred years. You catch a handful. It smells of bread that has not happened yet.', c[0], c[1] - 64, 'parch'); sc.findEgg('first-flour'); return; }
        sc.say(['The millstones turn, slow and heavy and pleased. Grain trickles down out of the hopper. Nothing out of the spout yet.', 'Rumble, rumble. There is a puff of dust at the spout. Any moment now.', 'Flour, steadily, into the sack. The mill is humming to itself.'][stoneN > 3 ? 2 : (stoneN - 1) % 2], c[0], c[1] - 64, 'parch');
      } });
      box(g, SACK.x0, SACK.y0, SACK.x1, SACK.y1, 0, 6, '#7a5232', '#5a3a20', '#4a2e18');
      [[2.7, 4.9], [3.4, 4.85], [3.05, 5.25]].forEach(function (s) { var p = P(s[0], s[1], 6); ell(g, p[0], p[1] - 7, 9, 8, '#c8b48a'); ell(g, p[0] - 1, p[1] - 8, 7, 6, '#e0d0a8'); R(g, p[0] - 3, p[1] - 19, 6, 5, '#c8b48a'); R(g, p[0] - 3, p[1] - 15, 6, 1, '#8a4a20'); ell(g, p[0], p[1] - 7, 3, 2, '#a8743a'); });
      var sk = P(3.1, 5.0, 6); add({ x: sk[0] - 22, y: sk[1] - 28, w: 44, h: 36, texts: ['Sacks, each stamped with a griffin in a circle. The bottom one says "SAVE FOR THE VERY FIRST LOAF UP THERE." They forgot it. Or they left it on purpose, for whoever came down.'] });
      var lm = W('L', 1.2, 0.05, 74); R(g, lm[0] - 3, lm[1] - 8, 7, 10, '#3a3a42'); R(g, lm[0] - 2, lm[1] - 6, 5, 6, '#ffe08a'); halo(gg, lm[0], lm[1] - 2, 26, '#ffd070', 0.4);
      doorStatic(add, 'mill-door', 'old-mill', 'Out into Mill Lane, slightly floury.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function gearC() {
      var o = mk(72, 72), g = o.g, i, r, T = 16; for (i = 0; i < T; i++) { var a = i * Math.PI * 2 / T; g.save(); g.translate(36, 36); g.rotate(a); g.fillStyle = '#4a2e18'; g.fillRect(27, -4, 8, 8); g.fillStyle = '#9a6c44'; g.fillRect(27, -3, 7, 5); g.restore(); }
      ell(g, 36, 36, 29, 29, '#4a2e18'); ell(g, 36, 36, 27, 27, '#7a5232'); ell(g, 36, 36, 20, 20, '#4a2e18'); g.save(); g.globalCompositeOperation = 'destination-out'; ell(g, 36, 36, 18, 18, '#000'); g.restore();
      for (r = 0; r < 3; r++) { g.save(); g.translate(36, 36); g.rotate(r * Math.PI / 3); g.fillStyle = '#4a2e18'; g.fillRect(-22, -4, 44, 8); g.fillStyle = '#8a6040'; g.fillRect(-22, -3, 44, 5); g.restore(); } ell(g, 36, 36, 6, 6, '#3a3a42'); ell(g, 36, 36, 3, 3, '#8a8a96'); return o.c;
    }
    room({ key: 'old-mill', geom: GEOM, title: 'The Old Mill', sub: 'Mill Lane, Underneath', subClosed: 'Three hundred years quiet.', paint: paint,
      windowLine: function () { return 'Through the little window: the wheel, the channel, and a mole apologising to a rock.'; },
      build: function (sc, art) { ambOn(sc, 'cottage'); var p = art.gearP; sc.gear = sc.A(sc.add.image(p[0], p[1], tex(sc, 'gwi-oldmill-gear', gearC)).setOrigin(0.5, 0.5).setDepth(3)); sc.gearA = 0;
        sc.flour = [0, 1, 2, 3].map(function () { return sc.A(sc.add.image(0, 0, tex(sc, 'gwi-oldmill-puff', function () { var o = mk(3, 3); R(o.g, 0, 0, 3, 3, '#fff8e8'); return o.c; })).setDepth(5400).setAlpha(0)); }); },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); var on = running(); if (on && sc.gear) { sc.gearA += dt * 0.018; sc.gear.setAngle(Math.floor(sc.gearA / 3) * 3); } var c = sc.art && sc.art.stoneP; if (c && sc.flour) sc.flour.forEach(function (f, j) { var k = (time * 0.0008 + j / 4) % 1; f.setPosition(c[0] - 26 + Math.sin(j * 3) * 4, c[1] + 6 + k * 12).setAlpha(on ? 0.9 * (1 - k) : 0); }); } });
  })();

  // =================================================================== The miller's house
  (function () {
    var GEOM = { nx: 7, ny: 5, wh: 110 }, DU = 34, ART = null, blow = 0, found = false;
    var TABLE = { x0: 2.8, y0: 2.2, x1: 4.8, y1: 3.4 }, SHELF = { x0: 5.2, y0: 0.2, x1: 6.7, y1: 0.8 }, BED = { x0: 5.3, y0: 3.2, x1: 6.8, y1: 4.7 };
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4702, door: { u0: DU }, noWindow: true, planks: STONE, wallPaint: rockWalls('#7a9ab8', '#f0e4c4') });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the drawing: a mill, but with sails
      var dp = W('R', 2.6, 0, 62); R(g, dp[0] - 20, dp[1] - 20, 40, 32, '#5a3a20'); R(g, dp[0] - 18, dp[1] - 18, 36, 28, '#f3e6c4'); R(g, dp[0] - 18, dp[1] + 5, 36, 5, '#8ab86a');
      poly(g, [[dp[0] - 6, dp[1] + 6], [dp[0] + 6, dp[1] + 6], [dp[0] + 4, dp[1] - 6], [dp[0] - 4, dp[1] - 6]], '#a8743a'); for (i = -9; i <= 9; i++) { R(g, dp[0] + i, dp[1] - 7 + i, 2, 1, '#c8402e'); R(g, dp[0] + i, dp[1] - 7 - i, 2, 1, '#c8402e'); } ell(g, dp[0] + 13, dp[1] - 13, 3, 3, '#f0b83a');
      add({ x: dp[0] - 22, y: dp[1] - 22, w: 44, h: 36, texts: ['A child\'s drawing in red and brown chalk: a mill, but on a hill, with four great SAILS, and a big round yellow thing in the corner. Underneath: "FOR WHEN THERE IS WIND. papa says wind is like when you blow on soup but EVERYWHERE."', 'In a grown-up hand at the bottom of the drawing: "Then that is how we shall build it."'] });
      // breakfast for three
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 16, '#9a6c44', '#6e4828', '#5a3a20');
      [[3.2, 2.6], [4.3, 2.55], [3.8, 3.05]].forEach(function (b, j) { var p = P(b[0], b[1], 16); ell(g, p[0], p[1], 6 - j, 3 - j * 0.4, '#5a7a9a'); ell(g, p[0], p[1] - 1, 4 - j, 1.6, '#e8dcc0'); R(g, p[0] + 7, p[1] - 1, 4, 1, '#b8b8c4'); });
      var tb = P(3.8, 2.8, 16); add({ x: tb[0] - 30, y: tb[1] - 14, w: 60, h: 26, texts: ['A table laid for breakfast: a big bowl, a middle bowl and a small bowl, washed and put back out. A note: "Laid for next time. - the Miller". You straighten a spoon.', 'The small bowl has a griffin painted at the bottom, so that you have to finish your porridge to see it.'] });
      // a shelf, with a very small jam jar on it
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 34, '#7a5232', '#5a3a20', '#4a2e18');
      var sh = P(5.95, 0.5, 34); R(g, sh[0] - 22, sh[1] - 13, 6, 12, '#a83a2a'); R(g, sh[0] - 15, sh[1] - 15, 5, 14, '#3a6a8a'); R(g, sh[0] - 9, sh[1] - 12, 5, 11, '#c8a040');
      R(g, sh[0] + 4, sh[1] - 11, 10, 11, '#a8d0dc'); R(g, sh[0] + 5, sh[1] - 13, 8, 2, '#8a5a30'); R(g, sh[0] + 5, sh[1] - 10, 2, 8, '#e0f4f8'); R(g, sh[0] + 5, sh[1] - 6, 8, 4, '#f3e6c4'); R(g, sh[0] + 6, sh[1] - 4, 6, 1, '#7a4a2a');
      add({ x: sh[0] + 0, y: sh[1] - 18, w: 20, h: 22, texts: ['A jam jar, rinsed out, no bigger than your fist. The label, in a child\'s big letters: "MINNOW. (she is very small.) (she likes it when I sing.)"', 'There is another line on the back of the jar: "moved to the BIG jar today." And under that: "moved to the BATH today." And under that: "papa says the cellar."'] });
      add({ x: sh[0] - 25, y: sh[1] - 18, w: 24, h: 20, texts: ['Three books: "Wheels", "More Wheels", and "What to Feed Something If You Don\'t Know What It Is".'] });
      box(g, BED.x0, BED.y0, BED.x1, BED.y1, 0, 12, '#c8402e', '#8a2a20', '#6a2018'); var bd = P(6.0, 3.6, 12); ell(g, bd[0], bd[1] - 2, 11, 5, '#f3e6c4'); var b2 = P(6.05, 4.1, 12); for (i = 0; i < 3; i++) R(g, b2[0] - 14 + i * 10, b2[1] - 2 + (i % 2) * 3, 6, 3, ['#e0bc54', '#7a9ab8', '#8ab86a'][i]);
      add({ x: bd[0] - 26, y: bd[1] - 12, w: 52, h: 30, texts: ['A small bed with a patchwork quilt, tucked in very tightly, the way you do when somebody has asked for "one more tuck".'] });
      art.pinP = W('L', 0.9, 0.25, 40);
      var pp = art.pinP; poly(g, [P(0.02, 0.5, 20), P(0.55, 0.5, 20), P(0.55, 1.35, 20), P(0.02, 1.35, 20)], '#9a6c44'); poly(g, [P(0.02, 1.35, 17), P(0.55, 1.35, 17), P(0.55, 1.35, 20), P(0.02, 1.35, 20)], '#6e4828'); poly(g, [P(0.55, 0.5, 17), P(0.55, 1.35, 17), P(0.55, 1.35, 20), P(0.55, 0.5, 20)], '#5a3a20'); R(g, pp[0] - 6, pp[1] + 12, 12, 9, '#a8543a'); R(g, pp[0] - 7, pp[1] + 11, 14, 2, '#c87048'); R(g, pp[0] - 1, pp[1], 2, 12, '#7a5232');
      add({ x: pp[0] - 16, y: pp[1] - 16, w: 32, h: 38, fn: function (sc) {
        blow = 5200;
        if (!found) { found = true; sc.say('A little paper windmill in a flowerpot, red and cream, made by somebody who had never felt the wind. You lean down and blow. It whirrs round, faster and faster, as if it had been waiting all this time for exactly that.', pp[0] + 20, pp[1] - 22, 'parch'); sc.findEgg('paper-windmill'); return; }
        sc.say('You blow. Whirrrr. It is impossible not to.', pp[0] + 20, pp[1] - 22, 'parch');
      } });
      var lm = W('L', 4.2, 0.05, 70); R(g, lm[0] - 3, lm[1] - 8, 7, 10, '#3a3a42'); R(g, lm[0] - 2, lm[1] - 6, 5, 6, '#ffe08a'); halo(gg, lm[0], lm[1] - 2, 24, '#ffd070', 0.4);
      doorStatic(add, 'miller-door', 'old-miller', 'Out into the lamplit street.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function pinC() { var o = mk(22, 22), g = o.g; for (var i = 0; i < 4; i++) { g.save(); g.translate(11, 11); g.rotate(i * Math.PI / 2); g.fillStyle = i % 2 ? '#f3e6c4' : '#c8402e'; g.beginPath(); g.moveTo(0, 0); g.lineTo(10, -1); g.lineTo(6, -9); g.closePath(); g.fill(); g.restore(); } R(g, 10, 10, 2, 2, '#e0bc54'); return o.c; }
    room({ key: 'old-miller', geom: GEOM, title: 'The Miller\'s House', sub: 'The Old Streets, Underneath', subClosed: 'Laid for next time.', paint: paint,
      windowLine: function () { return 'The window looks up the mill lane.'; },
      build: function (sc, art) { ambOn(sc, 'cottage'); sc.pin = sc.A(sc.add.image(art.pinP[0], art.pinP[1], tex(sc, 'gwi-miller-pin', pinC)).setOrigin(0.5, 0.5).setDepth(5400)); sc.pinA = 0; },
      tick: function (sc, dt) { if (sc.closing && sc.ambOff) sc.ambOff(); if (blow > 0) blow -= dt; if (sc.pin && blow > 0) { sc.pinA += dt * 0.5 * Math.min(1, blow / 3000); sc.pin.setAngle(sc.pinA % 360); } } });
  })();

  // =================================================================== The cellar under the Sunken Garden
  (function () {
    var GEOM = { nx: 10, ny: 8, wh: 130 }, DU = 86, ART = null, songN = 0, jarN = 0, sing = 0;
    var SH1 = { x0: 0.6, y0: 0.2, x1: 4.6, y1: 0.8 }, POOL = [5.4, 4.3], PRX = 69, PRY = 34, TUN = 7.6;
    function fromLane() { return !!(GW.MillLane && GW.MillLane.active && GW.MillLane.active()); }
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4703, door: { u0: DU }, noWindow: true, planks: ['#5e6a68', '#546060', '#485454', '#2e3a3c', '#6e7a78'], wallPaint: rockWalls('#3e6a5a', '#8ac0a0'),
        decor: function (WR) { var i, k; for (i = 0; i < 16; i++) { k = Math.abs(i - 7.5) / 7.5; var h = Math.round(46 * Math.sqrt(1 - k * k * 0.75)); WR.F(TUN * 16 - 8 + i, 0, 1, h + 4, '#8e847c'); if (i > 1 && i < 14) { WR.F(TUN * 16 - 8 + i, 0, 1, h, '#14100e'); WR.F(TUN * 16 - 8 + i, 0, 1, 6, '#2e6c9c'); } } } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i, j;
      // ankle-deep clear water over the flagstones, a dry kerb round the walls, and the deep round pool
      poly(g, [P(1.1, 1.3, 0), P(9.6, 1.3, 0), P(9.6, 7.7, 0), P(1.1, 7.7, 0)], 'rgba(70,150,180,0.38)');
      for (i = 0; i < 70; i++) { var u = 1.3 + ((i * 7.31) % 8), v = 1.5 + ((i * 3.77) % 6), w = P(u, v, 0); R(g, w[0], w[1], 3 + i % 4, 1, i % 3 ? 'rgba(170,225,235,0.5)' : 'rgba(240,252,255,0.7)'); }
      var c = P(POOL[0], POOL[1], 0); ell(g, c[0], c[1] + 3, PRX + 7, PRY + 5, '#4a4a48'); ell(g, c[0], c[1], PRX + 7, PRY + 5, '#8e8a80'); ell(g, c[0], c[1], PRX + 5, PRY + 3, '#a8a498');
      for (i = 0; i < 40; i++) { var a = i * Math.PI / 20; for (j = 0; j < 7; j++) R(g, c[0] + Math.cos(a) * (PRX + j), c[1] + Math.sin(a) * (PRY + j * 0.8), 1, 1, '#6e6a62'); }
      ell(g, c[0], c[1], PRX, PRY, '#1e4a6a'); ell(g, c[0], c[1] + 2, PRX - 4, PRY - 4, '#235a80'); ell(g, c[0], c[1] + 4, PRX - 15, PRY - 10, '#1a4060'); art.poolP = c; halo(gg, c[0], c[1], 70, '#7ad0e8', 0.22);
      // shelves of jars, glowing softly
      box(g, SH1.x0, SH1.y0, SH1.x1, SH1.y1, 0, 46, '#7a5232', '#5a3a20', '#4a2e18');
      for (j = 0; j < 2; j++) { poly(g, [P(SH1.x0, SH1.y1 + 0.01, 22 * j + 4), P(SH1.x1, SH1.y1 + 0.01, 22 * j + 4), P(SH1.x1, SH1.y1 + 0.01, 22 * j + 21), P(SH1.x0, SH1.y1 + 0.01, 22 * j + 21)], '#2e1e12'); for (i = 0; i < 8; i++) { var q = P(SH1.x0 + 0.3 + i * 0.47, SH1.y1 + 0.02, 22 * j + 4), col = ['#d8504a', '#e0a040', '#8ab84a', '#b86ac0', '#e8d060', '#5aa8c8'][(i * 5 + j * 2) % 6]; R(g, q[0] - 3, q[1] - 10, 7, 10, col); R(g, q[0] - 3, q[1] - 12, 7, 2, '#c8b48a'); R(g, q[0] - 2, q[1] - 9, 1, 7, 'rgba(255,255,255,0.55)'); R(g, q[0] - 1, q[1] - 6, 4, 3, '#f3e6c4'); } }
      var top = [0, 1, 2, 3].map(function (k) { return P(SH1.x0 + 0.6 + k * 0.95, 0.5, 46); });
      top.forEach(function (q2, k) { R(g, q2[0] - 5, q2[1] - 13, 10, 13, k === 2 ? '#e8f0ff' : k === 0 ? '#8ac8d0' : ['#e0a040', '#c86a8a'][k % 2]); R(g, q2[0] - 5, q2[1] - 15, 10, 2, '#8a5a30'); R(g, q2[0] - 4, q2[1] - 12, 1, 9, 'rgba(255,255,255,0.7)'); });
      var mj = top[2], sj = top[0]; halo(gg, mj[0], mj[1] - 7, 26, '#e0ecff', 0.6); art.shrimpP = [sj[0], sj[1] - 4]; art.eggs['pickled-moonlight'] = { sx: mj[0], sy: mj[1] - 22 };
      var mid = P(2.6, 0.8, 22); add({ x: mid[0] - 40, y: mid[1] - 26, w: 80, h: 46, texts: ['Shelves of jars, every one still sealed, every one labelled: "PLUMS." "PEAS." "PLUMS (LOUD)." "BEANS WHO KNOW WHAT THEY DID."', '"RHUBARB. RHUBARB. RHUBARB." The gardener of the garden above had clearly had a very good year for rhubarb.'] });
      add({ x: mj[0] - 9, y: mj[1] - 19, w: 18, h: 21, fn: function (sc) {
        jarN++; if (jarN === 1) { sc.say('One jar has no label at all. It is full of something pale and silvery, and it is very slightly lighting up the shelf. The lid is loose.', mj[0], mj[1] - 26, 'parch'); return; }
        if (jarN === 2) { sc.say('You lift the lid. Out comes moonlight: one jarful, cool and quiet, picked ripe about three hundred years ago. It spills across the water, silvers every ripple in the room, and pours itself neatly back in. You put the lid on. Some things are for saving.', mj[0], mj[1] - 26, 'parch'); sc.moon = 3600; sc.findEgg('pickled-moonlight'); return; }
        sc.moon = 2600; sc.say('Just a peep. The whole cellar goes silver for a moment.', mj[0], mj[1] - 26, 'parch');
      } });
      add({ x: sj[0] - 9, y: sj[1] - 19, w: 18, h: 21, fn: function (sc) { L.sight('jar-shrimp'); sc.say(['A jar shrimp. It has a pebble, a bit of weed, and a tiny doormat. It sees you looking, and quickly plumps up the weed.', 'The jar shrimp is sweeping. It is always sweeping. It lives in water, so this is a big job.'][(sc.shrN = (sc.shrN || 0) + 1) % 2], sj[0], sj[1] - 26, 'parch'); } });
      // Minnow, in the deep pool
      add({ id: 'minnow', x: c[0] - 62, y: c[1] - 44, w: 124, h: 70, fn: function (sc) {
        songN++; sing = 5200; try { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('bubble'); } catch (e) { /* optional */ }
        if (songN === 3) { sc.say('You hum it back to her: up, up, down, and a long low one. She stops. Her eyes go very round. Then she joins in, so deep that the jars all ring, and far away along the tunnel the mill wheel keeps the time. It was the miller\'s work song. Nobody has known the other half of it for three hundred years.', c[0], c[1] - 60, 'parch'); sc.findEgg('work-song'); return; }
        sc.say(['The hum stops. A great round head comes up out of the pool, shining, and looks at you with enormous interest. She is a whale. A small one, for a whale. A very large one, for a cellar. There is an old tin tag on a ribbon round her fin: "MINNOW".', 'She hums at you: up, up, down, and a long low one. Then she waits, politely. It is your turn.', 'Minnow could leave whenever she likes. The tunnel is quite wide enough, and she goes out for a swim on Sundays. She always comes back. It is the echo, you see. You do not get an echo like this at sea.', 'She blows a very small spout, on purpose, so that it lands exactly on your boots. Then she looks at the ceiling.'][songN < 3 ? songN - 1 : 2 + (songN % 2)], c[0], c[1] - 60, 'parch');
      } });
      // ways out: the garden stair (the door), and the water tunnel to Mill Lane
      var d = W('L', DU / 16 + 0.75, 0, 0), tu = W('R', TUN, 0, 0);
      add({ id: 'cellar-stair', x: d[0] - 14, y: d[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) { if (fromLane()) { sc.say('Wet stone steps, going up to the Sunken Garden. You can smell the moss from here. (You came by the water tunnel. Your lantern is still at the other end of it.)', d[0] + 20, d[1] - 58, 'parch'); return; } sc.say('Up the wet steps, into the garden. Behind you, the hum starts again.', d[0] + 20, d[1] - 58, 'parch'); L.sfx('door'); closeSoon('garden-cellar'); } });
      add({ id: 'cellar-tunnel', x: tu[0] - 14, y: tu[1] - 52, w: 28, h: 54, stop: true, fn: function (sc) { if (!fromLane()) { sc.say('The water tunnel. A stream runs in along it, with a dry ledge beside, and far down there is lamplight, and the thud of a mill wheel. That way lies Mill Lane.', tu[0], tu[1] - 56, 'parch'); return; } sc.say('Back along the ledge, toward the thud of the wheel.', tu[0], tu[1] - 56, 'parch'); L.sfx('door'); closeSoon('garden-cellar'); } });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    // Minnow: a round blue-grey back, a big kind face, one fin with a ribbon and tag. f 0..1 bob, s: singing
    function whale(f, s) {
      return function () {
        var o = mk(132, 84), g = o.g, B = ['#2e4a66', '#4a6e90', '#6a94b4', '#8ab4cc'], y = f, i; g.save(); g.beginPath(); g.rect(0, 0, 132, 66); g.clip();
        ell(g, 58, 48 + y, 48, 27, B[0]); ell(g, 58, 46 + y, 46, 26, B[1]); ell(g, 54, 38 + y, 36, 16, B[2]); ell(g, 48, 32 + y, 20, 7, B[3]);
        ell(g, 82, 58 + y, 27, 13, '#dce8ec'); for (i = 0; i < 5; i++) R(g, 66 + i * 8, 57 + y + (i % 2), 1, 9, '#a8c0cc');
        ell(g, 82, 41 + y, 5, s ? 2 : 6, '#12202c'); if (s) { R(g, 77, 40 + y, 10, 2, B[1]); } else { R(g, 80, 37 + y, 3, 3, '#ffffff'); R(g, 84, 43 + y, 1, 1, '#ffffff'); }
        ell(g, 90, 49 + y, 4, 2, '#e8a0a8'); if (s) { ell(g, 98, 53 + y, 4, 4, '#4a2030'); } else { R(g, 92, 54 + y, 9, 1, B[0]); R(g, 101, 52 + y, 1, 2, B[0]); }
        ell(g, 44, 60 + y, 11, 7, B[0]); ell(g, 43, 59 + y, 9, 5, B[1]); R(g, 48, 53 + y, 5, 9, '#c8402e'); R(g, 49, 61 + y, 6, 5, '#c8ccd4'); R(g, 50, 63 + y, 4, 1, '#6a6a76'); g.restore();
        ell(g, 60, 66, 56, 2, 'rgba(190,232,242,0.85)'); R(g, 8, 68, 30, 1, 'rgba(190,232,242,0.6)'); R(g, 74, 69, 34, 1, 'rgba(190,232,242,0.6)'); return o.c;
      };
    }
    function tail(f) { return function () { var o = mk(44, 30), g = o.g, i; for (i = 0; i < 16; i++) { var w = 7 - i * 0.2, y = 24 - i - f; R(g, 22 - i * 1.15 - 1, y - i * 0.12, 3, 3 + (i > 9 ? 1 : 0), '#4a6e90'); R(g, 20 + i * 1.15, y - i * 0.12, 3, 3 + (i > 9 ? 1 : 0), '#4a6e90'); void w; } R(g, 19, 20 - f, 6, 8 + f, '#4a6e90'); R(g, 19, 20 - f, 2, 8 + f, '#6a94b4'); ell(g, 22, 27, 14, 2, 'rgba(190,232,242,0.85)'); return o.c; }; }
    function noteC() { var o = mk(8, 10), g = o.g; R(g, 5, 0, 1, 8, '#fff0c0'); R(g, 5, 0, 3, 2, '#fff0c0'); ell(g, 3, 7, 2, 1.6, '#fff0c0'); return o.c; }
    function dropC() { var o = mk(3, 4); R(o.g, 0, 0, 3, 4, '#c8ecf6'); return o.c; }
    function lampC() { var o = mk(14, 14), g = o.g; ell(g, 7, 11, 6, 2, '#7a5232'); R(g, 4, 3, 6, 8, '#3a3a42'); R(g, 5, 4, 4, 6, '#ffe08a'); R(g, 6, 5, 2, 4, '#fff8d8'); R(g, 6, 1, 2, 2, '#3a3a42'); return o.c; }
    function shrimpC(f) { return function () { var o = mk(9, 8), g = o.g; R(g, 2, 2 + f, 5, 3, '#f08a6a'); R(g, 1, 4 + f, 2, 2, '#d86a4a'); R(g, 7, 1 + f, 1, 2, '#f08a6a'); R(g, 6, 2 + f, 1, 1, '#1a1210'); R(g, 3, 5 + f, 1, 2, '#d86a4a'); R(g, 5, 5 + f, 1, 2, '#d86a4a'); return o.c; }; }
    room({ key: 'garden-cellar', geom: GEOM, title: 'The Cellar Under the Garden', sub: 'Drained to the ankles', subClosed: 'Very wet. Very in tune.', paint: paint,
      windowLine: function () { return 'No window. Just the hum.'; },
      extraPeople: function () { return [{ id: 'minnow', name: 'Minnow', role: 'A cellar whale', here: true, activity: 'Humming the first half of the miller\'s work song' }]; },
      build: function (sc, art) {
        ambOn(sc, 'hulk-cellar'); var c = art.poolP, I = function (key, draw, x, y, d) { return sc.A(sc.add.image(x, y, tex(sc, key, draw)).setOrigin(0.5, 0.5).setDepth(d)); };
        sc.tailK = [tex(sc, 'gwi-minnow-t0', tail(0)), tex(sc, 'gwi-minnow-t1', tail(4))]; sc.tail = I('gwi-minnow-t0', tail(0), c[0] - 52, c[1] - 22, 5398);
        sc.whaleK = [tex(sc, 'gwi-minnow-0', whale(0, 0)), tex(sc, 'gwi-minnow-1', whale(1, 0)), tex(sc, 'gwi-minnow-2', whale(0, 1)), tex(sc, 'gwi-minnow-3', whale(1, 1))]; sc.whale = I('gwi-minnow-0', whale(0, 0), c[0] + 6, c[1] - 14, 5400); sc.poolC = c;
        sc.notes = [0, 1, 2].map(function () { return I('gwi-minnow-note', noteC, c[0], c[1], 5420).setAlpha(0); }); sc.drops = [0, 1, 2, 3, 4, 5, 6].map(function () { return I('gwi-minnow-drop', dropC, c[0], c[1], 5410).setAlpha(0); });
        sc.lamps = [[2.0, 2.4], [8.6, 2.6], [2.2, 6.8], [8.8, 6.9]].map(function (p) { var q = P(p[0], p[1], 0); return { im: I('gwi-cellar-lamp', lampC, q[0], q[1] - 6, 5000 + q[1]), x: q[0], y: q[1] - 6 }; });
        sc.shrK = [tex(sc, 'gwi-jarshrimp0', shrimpC(0)), tex(sc, 'gwi-jarshrimp1', shrimpC(1))]; sc.shr = I('gwi-jarshrimp0', shrimpC(0), art.shrimpP[0], art.shrimpP[1] - 3, 5402);
        sc.silver = sc.A(sc.add.image(c[0], c[1], tex(sc, 'gwi-cellar-moon', function () { var o = mk(320, 160), g = o.g, i; for (i = 0; i < 160; i++) { var a = i * 2.4, r = Math.sqrt(i / 160); R(g, 160 + Math.cos(a) * 150 * r, 80 + Math.sin(a) * 74 * r, 5 + i % 6, 1, 'rgba(235,242,255,0.9)'); } return o.c; })).setOrigin(0.5, 0.5).setDepth(5430).setAlpha(0));
      },
      tick: function (sc, dt, t, time) {
        if (sc.closing && sc.ambOff) sc.ambOff(); if (!sc.whale) return; if (sing > 0) sing -= dt; var s = sing > 0, f = Math.floor(time / 900) % 2, c = sc.poolC;
        sc.whale.setTexture(sc.whaleK[(s ? 2 : 0) + f]); sc.tail.setTexture(sc.tailK[Math.floor(time / 700) % 2]);
        sc.notes.forEach(function (n, j) { var k = (time * 0.0003 + j / 3) % 1; n.setPosition(c[0] + 46 + j * 8 + Math.sin(k * 6 + j) * 6, c[1] - 26 - k * 46).setAlpha((s ? 1 : 0.45) * Math.sin(k * 3.14)); });
        sc.drops.forEach(function (d, j) { var k = (time * 0.0011 + j / 7) % 1, x = (j - 3) * 4.5 * k; d.setPosition(c[0] - 6 + x, c[1] - 42 - Math.sin(k * 3.14) * 22).setAlpha(s ? 0.9 * (1 - k * 0.5) : 0); });
        sc.lamps.forEach(function (l, j) { l.im.setPosition(l.x + Math.sin(time * 0.0005 + j) * 3, l.y + Math.round(Math.sin(time * 0.0016 + j * 1.7))); });
        sc.shr.setTexture(sc.shrK[Math.floor(time / 450) % 2]); if (sc.moon > 0) sc.moon -= dt; sc.silver.setAlpha(sc.moon > 0 ? Math.min(1, sc.moon / 900) * (0.7 + 0.2 * Math.sin(time * 0.006)) : 0);
      } });
  })();
})();
