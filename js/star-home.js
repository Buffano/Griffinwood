/* Griffinwood Village - js/star-home.js  (v41)  After the Falling Star goes home
 * GW.StarHome:
 *   done() / finish()      whether the star has gone home (localStorage 'griffinwood-star-home-v1'); finish() also shows the one-time
 *                          card "The Falling Star went home"
 *   allClues()             all 12 Falling Star clues found (GW.StarMystery)
 *   watcher(day, t)        who sits with the star tonight: by night (0.88-0.24) 'brannoc' | 'ingrid' | 'maven' by day % 3; by day 'oskar'
 *                          (Brannoc's watch falls outside his Gate Hall and Corkscrew hours; Ingrid's replaces her coal-bucket climb;
 *                          on Maven's night her lantern shop is shut after dark)
 *   install(scene, o)      the village sky: the new star (tap: egg new-star) and, one night in seven, its visit (tap: egg star-visit).
 *                          o: { getTime, onEgg, onInfo }
 *   update(time, delta)    call every frame from the village scene
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var KEY = 'griffinwood-star-home-v1';
  function safe(f) { try { return f(); } catch (e) { return null; } }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return a <= b ? t >= a && t < b : t >= a || t < b; }
  var H = GW.StarHome = {};
  H.done = function () { return !!safe(function () { return root.localStorage.getItem(KEY) === '1'; }); };
  H.reset = function () { safe(function () { root.localStorage.removeItem(KEY); }); };
  H.allClues = function () { return !!safe(function () { var M = GW.StarMystery; return M && M.count && M.list && M.count() >= M.list().length; }); };
  H.night = function (t) { return win(t, 0.85, 0.20); };
  H.watcher = function (day, t) { if (!win(t, 0.88, 0.24)) return 'oskar'; var d = win(t, 0.88, 1) ? day : day - 1; return ['brannoc', 'ingrid', 'maven'][((d | 0) % 3 + 3) % 3]; };
  H.dayIndex = function () { return safe(function () { var sc = root.__gwScene || (GW.RoadTrip && GW.RoadTrip._scene); return sc ? sc.dayCount | 0 : 0; }) || 0; };
  H.finish = function () {
    if (H.done()) return false;
    safe(function () { root.localStorage.setItem(KEY, '1'); });
    safe(function () {
      if (typeof document === 'undefined' || !document.body) return;
      var d = document.createElement('div'); d.id = 'gw-star-finale';
      d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9060;background:linear-gradient(#1e2a4a,#121a30);border:2px solid #e0bc54;border-radius:14px;box-shadow:0 0 0 2px #0a0e1a,0 0 40px rgba(240,200,96,.35);padding:18px 20px;color:#f4ecd8;font:15px Georgia,serif;max-width:min(360px,88vw);text-align:center';
      d.innerHTML = '<div style="font-size:30px;line-height:1;margin-bottom:6px;color:#f0c860">\u2605</div><div style="color:#f0c860;font-size:14px;letter-spacing:2px;margin-bottom:8px">THE FALLING STAR WENT HOME</div>' +
        '<div style="margin-bottom:12px">It fell asleep on its way across the sky, long ago and again a month ago, and the mountain kept it warm, and the dwarves sat with it, every night, and pretended they hadn\'t. Now it is back in its place. Look up, any clear night. It knows you.</div>';
      var b = document.createElement('button'); b.textContent = 'Goodnight, little light';
      b.style.cssText = 'padding:10px 14px;border-radius:8px;border:1px solid #e0bc54;background:rgba(240,200,96,.12);color:#f4ecd8;font:15px Georgia,serif;cursor:pointer';
      b.addEventListener('click', function (e) { e.stopPropagation(); if (d.parentNode) d.parentNode.removeChild(d); });
      d.appendChild(b);
      ['pointerdown', 'pointerup', 'click', 'touchstart'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      document.body.appendChild(d);
    });
    return true;
  };
  // a soft warm star, painted once (shared by the village and the road maps)
  H.starCanvas = function (r) {
    var c = document.createElement('canvas'), n = r * 2 + 1; c.width = n; c.height = n; var g = c.getContext('2d');
    var gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, 'rgba(255,248,220,1)'); gr.addColorStop(0.25, 'rgba(255,220,130,0.95)'); gr.addColorStop(0.6, 'rgba(255,190,90,0.3)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, n, n); g.fillStyle = '#fffbe8'; g.fillRect(r, r - 3, 1, 7); g.fillRect(r - 3, r, 7, 1);
    return c;
  };
  function isDrag(p) { return safe(function () { return Math.hypot(p.upX - p.downX, p.upY - p.downY) > 10; }) || false; }
  var V = { sc: null, o: null, star: null, visit: null, tw: 0 };
  H._v = V;
  H.install = function (scene, o) {
    V.sc = scene; V.o = o || {};
    safe(function () {
      if (!scene.textures.exists('star-home')) scene.textures.addCanvas('star-home', H.starCanvas(10));
      if (!scene.textures.exists('star-visit')) scene.textures.addCanvas('star-visit', H.starCanvas(14));
      V.star = scene.add.image(420, -440, 'star-home').setScale(2).setDepth(-50).setVisible(false);
      V.star.setInteractive(new Phaser.Geom.Rectangle(-4, -4, 29, 29), Phaser.Geom.Rectangle.Contains);
      V.star.on('pointerup', function (p) { if (isDrag(p)) return; info('<b>The new star</b> · over Griffinwood<br>One star shines a little warmer than the rest now. That one is yours. Well. It is its own. But it knows you.'); egg('new-star'); });
      V.visit = scene.add.image(-900, -300, 'star-visit').setScale(2).setDepth(4000).setVisible(false);
      V.visit.setInteractive(new Phaser.Geom.Rectangle(-6, -6, 41, 41), Phaser.Geom.Rectangle.Contains);
      V.visit.on('pointerup', function (p) { if (isDrag(p)) return; V.circle = 2400; info('<b>A visitor</b> · drifting over the village<br>A small warm light, drifting slowly over the rooftops. It stops when you look at it, circles you once, and goes on its way, very pleased with itself.'); egg('star-visit'); });
    });
  };
  function info(html) { safe(function () { if (V.o.onInfo) V.o.onInfo(html); }); }
  function egg(id) { safe(function () { if (V.o.onEgg) V.o.onEgg(id); }); }
  H.visiting = function (day, t) { return H.done() && ((day | 0) % 7 + 7) % 7 === 3 && win(t, 0.90, 0.94); };
  H.update = function (time, delta) {
    if (!V.sc || !V.star) return;
    safe(function () {
      var t = V.o.getTime ? V.o.getTime() : 0.4, day = V.sc.dayCount | 0, on = H.done() && H.night(t), away = inMap();
      V.star.setVisible(on && !away).setAlpha(0.8 + 0.2 * Math.sin(time * 0.003)); if (V.star.input) V.star.input.enabled = on && !away;
      var vis = H.visiting(day, t) && !away;
      V.visit.setVisible(vis); if (V.visit.input) V.visit.input.enabled = vis;
      if (vis) {
        var k = (tm(t) - 0.90) / 0.04, x = -900 + k * 2300, y = -300 + Math.sin(k * Math.PI * 3) * 40 + (Math.abs(k - 0.45) < 0.08 ? -30 : 0);
        if (V.circle > 0) { V.circle -= delta || 16; var a = (2400 - V.circle) / 2400 * Math.PI * 2; x += Math.cos(a) * 40; y += Math.sin(a) * 24; }
        V.visit.setPosition(x, y).setAlpha(0.85 + 0.15 * Math.sin(time * 0.005));
      }
    });
  };
  H.inMap = inMap;
  // on another map (an island, the Quay, the road...), the village sky sprites hide
  function inMap() {
    return !!safe(function () { return ['Island', 'Rim', 'Pirate', 'Cay', 'North', 'Forest', 'Garden', 'Orchard', 'Road', 'Flats', 'Mesa', 'Canal', 'OldQ', 'Heights', 'Crown', 'Sunken', 'Mossback', 'Bellmeadow', 'Corkscrew', 'GateHall', 'Deeps', 'Star', 'Crossways', 'Glowcap', 'OldStreets', 'Founders', 'MillLane', 'Emberdown', 'Windsteps', 'HighSteps', 'Aerie', 'Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden'].some(function (k) { var M = GW[k]; return M && M.active && M.active(); }) || (GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()); });
  }
})();
