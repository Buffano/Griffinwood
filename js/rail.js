/* Griffinwood Village - js/rail.js  (v47)  The Underneath Railway, end to end
 * Once the old mill's wheel turns (GW.Under.flag('wheel'), js/milllane.js) the moles' railway has four stops: the Crossways, the Glowcap
 * Caverns, Mill Lane, and Griffinwood Fountain, a little green-roofed shed on the grass by the village fountain.
 *   GW.Rail.open()        is the whole line running?
 *   GW.Rail.choose(from)  the "Where to?" card (from: a map name, or 'village')
 *   GW.Rail.ride(from, to)
 *   GW.Rail.STATION       where the shed stands; hit / tap / info for js/buildings.js (tap 1 rings the bell: egg about-now)
 * Fail soft: no DOM means no card.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Rail:', e && e.message); return null; } }
  var RL = GW.Rail = { STATION: [25.0, 21.85], CELLS: ['25,22', '26,22'] };
  var STOPS = RL.STOPS = [
    { id: 'Crossways', name: 'The Crossways', line: 'West, to the lamplight and the smell of toast.' },
    { id: 'Glowcap', name: 'The Glowcap Caverns', line: 'Into the soft green glow. Mind the mushrooms.' },
    { id: 'MillLane', name: 'Mill Lane', line: 'Next stop, the wheel. You can hear it from here.' },
    { id: 'village', name: 'Griffinwood Fountain', line: 'Up, and up, and out into the light. Mind the pigeons.' }
  ];
  function U() { return GW.Under || {}; }
  RL.open = function () { return !!(U().flag && U().flag('wheel') && GW.MillLane); };
  function stop(id) { return STOPS.filter(function (s) { return s.id === id; })[0]; }
  // you can ride to a stop once you have been there on foot (the village, always)
  RL.known = function (id) { return id === 'village' || id === 'Crossways' || !!(U().visited && U().visited(id)) || (id === 'Glowcap' && !!(U().lineOpen && U().lineOpen())); };
  STOPS.forEach(function (s) { if (GW.RoadTrip && GW.RoadTrip.CARDS && s.id !== 'village') GW.RoadTrip.CARDS['rail>' + s.id] = ['By rail \u00b7 ' + s.name, s.line]; });
  RL.ride = function (from, to) {
    close(); if (!RL.open() || from === to || !stop(to) || !RL.known(to)) return false;
    safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('whistle'); });
    if (to === 'village') return U().up ? U().up('station') : false;
    if (from === 'village') return U().byRail ? U().byRail(to) : false;
    return GW.RoadTrip.hopTo(from, to, 'rail>' + to, 'rail');
  };
  var el = null;
  function close() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }
  RL.close = close;
  RL.choose = function (from) {
    if (typeof document === 'undefined' || !document.body || !RL.open()) return false;
    close();
    el = document.createElement('div'); el.id = 'gw-rail';
    el.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:center;justify-content:center;background:rgba(16,10,6,.55);font-family:Georgia,serif';
    var b = document.createElement('div'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'The Underneath Railway');
    b.style.cssText = 'width:min(320px,86vw);background:linear-gradient(#4a3828,#2a2018);border:2px solid #d8a848;border-radius:12px;box-shadow:0 0 0 2px #140e0a,0 8px 24px rgba(0,0,0,.5);padding:14px 14px 12px;color:#f6ead2';
    var h = document.createElement('div'); h.textContent = 'The Underneath Railway'; h.style.cssText = 'color:#f0c860;font-size:18px;text-align:center'; b.appendChild(h);
    var p = document.createElement('div'); p.textContent = 'Where to? Departing about now.'; p.style.cssText = 'font-size:14px;font-style:italic;text-align:center;margin:4px 0 10px'; b.appendChild(p);
    STOPS.forEach(function (s) {
      var here = s.id === from, ok = !here && RL.known(s.id), k = document.createElement('button'); k.type = 'button'; k.disabled = !ok; k.setAttribute('data-stop', s.id);
      k.style.cssText = 'display:flex;justify-content:space-between;align-items:center;width:100%;min-height:44px;margin:6px 0;padding:8px 12px;border-radius:8px;border:1px solid #8a6a2a;font:16px Georgia,serif;text-align:left;' + (ok ? 'background:#6a4a2e;color:#fff3d8;cursor:pointer' : 'background:rgba(0,0,0,.2);color:' + (here ? '#f0c860' : '#a89878'));
      var n = document.createElement('span'); n.textContent = s.name; k.appendChild(n); if (!ok) { var m = document.createElement('small'); m.textContent = here ? 'you are here' : 'not visited yet'; m.style.fontSize = '13px'; k.appendChild(m); }
      if (ok) k.addEventListener('click', function (e) { e.stopPropagation(); RL.ride(from, s.id); });
      b.appendChild(k);
    });
    var c = document.createElement('button'); c.type = 'button'; c.textContent = 'Not just now'; c.setAttribute('data-stop', 'close'); c.style.cssText = 'display:block;width:100%;min-height:44px;margin-top:8px;background:none;border:0;color:#e8d8b0;font:15px Georgia,serif;cursor:pointer;text-decoration:underline';
    c.addEventListener('click', function (e) { e.stopPropagation(); close(); }); b.appendChild(c);
    el.appendChild(b); el.addEventListener('click', function (e) { if (e.target === el) close(); });
    ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(el); return true;
  };

  // ------------------------------------------------------------------ the village stop: drawn on the village scene once the line is open
  var S = { shed: null, bell: null, ring: 0 };
  function iso(gx, gy) { return (GW.iso || function (x, y) { return { x: (x - y) * 32, y: (x + y) * 16 }; })(gx, gy); }
  function dep(gx, gy) { return GW.depth ? GW.depth(gx, gy) : (gx + gy) * 10; }
  function put(sc, key, A, gx, gy, d) { if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, A.c); safe(function () { sc.textures.get(key).setFilter(root.Phaser.Textures.FilterMode.NEAREST); }); } var p = iso(gx, gy); return sc.add.image(p.x, p.y, key).setOrigin(A.ax / A.c.width, A.ay / A.c.height).setScale(2).setDepth(d).setVisible(false); }
  RL.refresh = function () {
    safe(function () {
      var sc = root.__gwScene, on = RL.open(); if (!on && !S.shed) return;
      if (!S.shed) { if (!sc || !sc.add || !GW.MillArt || !GW.IslandArt) return; var G = RL.STATION; S.shed = put(sc, 'gwr-shed', GW.MillArt.station(), G[0], G[1], dep(G[0] + 0.95, G[1] + 0.55)); S.bell = put(sc, 'gwr-bell', GW.MillArt.bell(), G[0] + 2.1, G[1] + 1.2, dep(G[0] + 2.1, G[1] + 1.2)); }
      S.shed.setVisible(on); S.bell.setVisible(on).setAngle(S.ring > Date.now() ? Math.sin(Date.now() / 60) * 5 : 0);
    });
  };
  RL.hit = function () { var G = RL.STATION, c = iso(G[0] + 0.95, G[1] + 0.55); return { x0: c.x - 60, x1: c.x + 62, y0: c.y - 100, y1: c.y + 26, cx: c.x, cy: c.y - 20 }; };
  RL.at = function (x, y) { if (!RL.open()) return false; var h = RL.hit(); return x >= h.x0 && x <= h.x1 && y >= h.y0 && y <= h.y1; };
  RL.info = { id: 'station', name: 'Griffinwood Fountain', role: 'A station of the Underneath Railway', activity: 'Departing about now', text: '' };
  RL.tap = function () {
    if (!S.rung) {
      S.rung = true; S.ring = Date.now() + 1600; safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('bell1'); });
      RL.info.text = 'You ring the bell. The clock on the wall has no numbers, only the words ABOUT NOW. There is a rumble, a squeak, and a small cart pops up out of the floor of the shed. Exactly about now. (Tap again to ride.)';
      safe(function () { var sc = root.__gwScene; if (sc && sc.collectEgg) sc.collectEgg('about-now'); }); return false;
    }
    return RL.choose('village');
  };
  if (typeof setInterval === 'function') setInterval(RL.refresh, 500);
})();
