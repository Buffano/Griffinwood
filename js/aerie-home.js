/* Griffinwood Village - js/aerie-home.js  (v51)  What changes once the griffins know you (flag 'end' in GW.East)
 * GW.AerieHome:
 *   done()          the story is finished            busy()  you are at the Aerie or on Emberdown, so nobody flies to the village
 *   statue(day)     who lands on the griffin statue: Old Thane until the end; afterwards the rota (js/creatures.js startGriffin asks)
 *   where(id, t)    'out' on the Aerie map, or a room key: the one place that decides (Small Thane: the castle tower, afterwards)
 *   install(scene, o) / update(time, dt)   the sunset flypast over Griffinwood: the evening of the finale, then every third (egg flypast)
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { return null; } }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return t >= a && t < b; }
  var H = GW.AerieHome = {}, V = { sc: null, o: {}, next: false, im: [] };
  function has(k) { return !!(GW.East && GW.East.has(k)); }
  H.done = function () { return has('end'); };
  H.busy = function () { return !!safe(function () { return (GW.Aerie && GW.Aerie.active()) || (GW.Emberdown && GW.Emberdown.active()) || (GW.HighSteps && GW.HighSteps.active()); }); };
  H.ROTA = ['maud', 'thane', 'aurelia', 'crumpet', 'thane', 'brisk', 'maud'];           // Thane has Tuesdays. He also has the wrong day, sometimes.
  H.statue = function (day) { return H.done() ? H.ROTA[((day | 0) % 7 + 7) % 7] : 'thane'; };
  H.where = function (id, t) {
    if (id === 'thane') return 'out'; if (id === 'maud') return win(t, 0.28, 0.50) ? 'out' : 'aerie-hall'; if (id === 'aurelia') return win(t, 0.30, 0.72) ? 'out' : 'aerie-hall';
    if (id === 'crumpet') return win(t, 0.54, 0.64) ? 'out' : 'aerie-kitchen'; if (id === 'brisk') return win(t, 0.24, 0.78) ? 'out' : 'aerie-hall';
    if (id === 'small') return H.done() ? 'royal-tower' : win(t, 0.30, 0.62) ? 'out' : 'aerie-nursery'; return 'emberdown';
  };
  H.flyNext = function () { V.next = true; };
  H.reset = function () { V.next = false; };
  H.flying = function (day, t) { return H.done() && (V.next || ((day | 0) % 3 + 3) % 3 === 0) && win(t, 0.725, 0.775); };
  var FLOCK = [['thane', 0, 0], ['maud', -1, -1], ['aurelia', -1, 1], ['crumpet', -2, -2], ['brisk', -2, 2]];
  H.install = function (scene, o) {
    V.sc = scene; V.o = o || {}; V.im = [];
    safe(function () { FLOCK.forEach(function (g) { for (var f = 0; f < 4; f++) { var k = 'gwfly-' + g[0] + f, A = GW.Creatures.griffin(g[0], 'fly', f); if (!scene.textures.exists(k)) { scene.textures.addCanvas(k, A.c); safe(function () { scene.textures.get(k).setFilter(root.Phaser.Textures.FilterMode.NEAREST); }); } } V.im.push(scene.add.image(0, 0, 'gwfly-' + g[0] + '0').setScale(2).setDepth(4200).setVisible(false)); }); });
  };
  H.update = function (time) {
    if (!V.sc || !V.im.length) return;
    safe(function () {
      var t = V.o.getTime ? V.o.getTime() : 0.4, day = V.sc.dayCount | 0, away = (V.o.away && V.o.away()) || safe(function () { return GW.Interior.isOpen(); }), on = H.flying(day, t) && !away;
      if (!on) { V.im.forEach(function (m) { m.setVisible(false); }); if (V.next && tm(t) > 0.78 && tm(t) < 0.9) V.next = false; V.A = null; return; }
      var wv = V.sc.cameras.main.worldView, k = (tm(t) - 0.725) / 0.05; if (!V.A) V.A = { x: wv.x + wv.width / 2, y: wv.y + wv.height * 0.34 };        // right across whatever you are looking at
      V.im.forEach(function (m, i) { var g = FLOCK[i], x = V.A.x - 900 + k * 1800 + g[1] * 74, y = V.A.y - k * 120 + 60 + g[2] * 44 + Math.sin(time * 0.002 + i) * 6; m.setTexture('gwfly-' + g[0] + (Math.floor(time / 130 + i * 1.3) % 4)).setPosition(Math.round(x), Math.round(y)).setVisible(true).setAlpha(Math.min(1, k * 8, (1 - k) * 8)); });
      if (k > 0.45 && !V.told) { V.told = true; if (V.o.onEgg) V.o.onEgg('flypast'); if (V.o.onInfo) V.o.onInfo('<b>The flypast</b> · over Griffinwood<br>Five griffins, wing to wing, with the sunset behind them. Old Thane is in front. It is not his turn to be in front. All over the village, people have stopped to wave.'); }
      if (k < 0.1) V.told = false;
    });
  };
})();
