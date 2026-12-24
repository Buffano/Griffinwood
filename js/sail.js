/* Griffinwood Village - js/sail.js  (v48, v49)  Your own little sailboat
 * A gold feather lies on the east dock; pick it up (egg gold-feather) and it points east. Beside the dock is a small boat with no name:
 * choose one from the list (egg boat-named; tap the stern on Emberdown to change it) and sail into the sunrise.
 *   GW.Sail.name() / NAMES / nameCard(then)
 *   GW.Sail.out(map)   from the village to an eastern map;  GW.Sail.back()  home to the east dock
 *   GW.Sail.choose()   where to? the travel card, once there are two eastern places (you have looked east from the highest nest)
 *   GW.Sail.at(x, y) / hit() / tap() / info / label()   for js/buildings.js (the feather and the boat on the village map)
 * The name is kept in localStorage 'griffinwood-boat-v1' and is not cleared by resetting the eggs. Fail soft throughout.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Sail:', e && e.message); return null; } }
  var KEY = 'griffinwood-boat-v1', MEMN = '';
  var SL = GW.Sail = { MAPS: ['Emberdown', 'Windsteps', 'HighSteps', 'Aerie'], FEATHER: [39.3, 13.95, 7], BOAT: [40.5, 9.6], DOCK: [39.0, 13.0] };
  SL.NAMES = ['The Marginally Seaworthy', 'The Floating Excuse', 'Plan B', 'Definitely a Boat', 'The Mostly Dry', 'Wind Permitting', 'The Second Opinion', 'Probably Fine'];
  SL.name = function () { var n = ''; try { n = localStorage.getItem(KEY) || ''; } catch (e) { n = MEMN; } n = n || MEMN; return SL.NAMES.indexOf(n) >= 0 ? n : ''; };
  function setName(n) { MEMN = n; try { localStorage.setItem(KEY, n); } catch (e) { /* private mode */ } }
  function egg(id) { safe(function () { var sc = root.__gwScene; if (sc && sc.collectEgg) sc.collectEgg(id); }); }
  function sfx(n) { safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx(n); }); }
  function has(k) { return !!(GW.East && GW.East.has(k)); }

  // ------------------------------------------------------------------ the naming card
  var el = null;
  function close() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }
  SL.close = close;
  SL.nameCard = function (then) {
    if (typeof document === 'undefined' || !document.body) return false; close();
    el = document.createElement('div'); el.id = 'gw-boatname';
    el.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:center;justify-content:center;background:rgba(40,20,40,.5);font-family:Georgia,serif';
    var b = document.createElement('div'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Name your boat');
    b.style.cssText = 'width:min(340px,88vw);max-height:88vh;overflow-y:auto;background:linear-gradient(#fbe3c4,#f3c3a8);border:2px solid #b8583a;border-radius:12px;box-shadow:0 0 0 2px #2b2140,0 8px 24px rgba(0,0,0,.5);padding:14px;color:#4a2430';
    var h = document.createElement('div'); h.textContent = 'What is she called?'; h.style.cssText = 'font-size:20px;text-align:center;color:#8a3040'; b.appendChild(h);
    var p = document.createElement('div'); p.textContent = 'There is a pot of paint, and a very small brush.'; p.style.cssText = 'font-size:14px;font-style:italic;text-align:center;margin:4px 0 10px'; b.appendChild(p);
    SL.NAMES.forEach(function (n, i) {
      var k = document.createElement('button'); k.type = 'button'; k.textContent = n; k.setAttribute('data-boat', i); var cur = n === SL.name();
      k.style.cssText = 'display:block;width:100%;min-height:44px;margin:6px 0;padding:8px 12px;border-radius:8px;border:' + (cur ? '2px solid #8a3040' : '1px solid #c8805a') + ';background:#fff6e6;color:#4a2430;font:16px Georgia,serif;cursor:pointer';
      k.addEventListener('click', function (e) { e.stopPropagation(); setName(n); close(); sfx('pop'); egg('boat-named'); if (then) safe(then); }); b.appendChild(k);
    });
    el.appendChild(b); el.addEventListener('click', function (e) { if (e.target === el) close(); });
    ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(el); return true;
  };

  // ------------------------------------------------------------------ the crossing: a sunrise, a sea, and your boat going over it
  SL.crossing = function (title, line, east, ms) {
    if (typeof document === 'undefined' || !document.body) return;
    var d = document.createElement('div'); d.id = 'gw-crossing';
    d.style.cssText = 'position:fixed;inset:0;z-index:9100;opacity:0;transition:opacity .4s;overflow:hidden;font-family:Georgia,serif;text-align:center;background:' + (east ? 'linear-gradient(#5a5a9a 0%,#c8789a 34%,#f8b888 52%,#ffe0a0 60%,#3a78a8 60.2%,#1e4a78 100%)' : 'linear-gradient(#6aa8d8 0%,#a8d4ec 45%,#fbe8c8 60%,#3a88b0 60.2%,#1e4a78 100%)');
    var sun = document.createElement('div'); sun.style.cssText = 'position:absolute;left:' + (east ? 74 : 20) + '%;top:60%;width:120px;height:60px;margin:-60px 0 0 -60px;border-radius:120px 120px 0 0;background:#fff2c0;box-shadow:0 0 60px 30px rgba(255,236,170,.7)'; d.appendChild(sun);
    var calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    safe(function () {
      var A = GW.EastArt.boat(0), c = document.createElement('canvas'); c.width = A.c.width; c.height = A.c.height; c.getContext('2d').drawImage(A.c, 0, 0);
      c.style.cssText = 'position:absolute;top:60%;left:' + (east ? '18%' : '76%') + ';width:174px;height:228px;margin:-150px 0 0 -87px;image-rendering:pixelated;transition:left ' + (ms / 1000) + 's linear' + (east ? '' : ';transform:scaleX(-1)'); d.appendChild(c);
      if (calm) c.style.transition = 'none'; else setTimeout(function () { c.style.left = east ? '62%' : '34%'; }, 40);
    });
    var t = document.createElement('div'); t.style.cssText = 'position:absolute;left:0;right:0;top:15%;padding:0 24px;color:#fff6e0;text-shadow:0 2px 6px rgba(40,20,50,.7)';
    var a = document.createElement('div'); a.textContent = title; a.style.cssText = 'font-size:26px'; var q = document.createElement('div'); q.textContent = line; q.style.cssText = 'font-size:17px;font-style:italic;margin-top:8px'; t.appendChild(a); t.appendChild(q); d.appendChild(t);
    document.body.appendChild(d); setTimeout(function () { d.style.opacity = '1'; }, 20);
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 500); }, ms);
  };
  var LINE = { Emberdown: ['Emberdown', 'The feather leans east, and so do you.'], Windsteps: ['The Windsteps', 'Flat calm. You help by leaning.'], HighSteps: ['The High Steps', 'By sea to Highstring, and then straight up.'], Aerie: ['The Aerie', 'He was already waiting. He says he was not.'] };
  SL.busy = false;
  SL.out = function (map) {
    if (GW.Aerie && ((SL.current() === 'HighSteps' && map === 'Aerie') || SL.current() === 'Aerie')) return GW.Aerie.ride(map === 'Aerie', map);   // v51: Old Thane takes you
    if (GW.GreatKite && ((SL.current() === 'HighSteps' && map === 'Windsteps') || (SL.current() === 'Windsteps' && map === 'HighSteps'))) return GW.GreatKite.fly(map === 'HighSteps');   // v50
    var M = GW[map]; if (SL.busy || !M || !M.enter) return false; SL.busy = true; sfx('door');
    SL.crossing(LINE[map][0], 'Aboard ' + SL.name() + '. ' + LINE[map][1], true, 3600);
    setTimeout(function () { safe(function () { if (GW.LazyIsles && GW.LazyIsles.ensure) GW.LazyIsles.ensure('road'); }); safe(function () { var c = SL.current(); if (c) GW[c].leave({ fade: false }); }); safe(function () { M.enter({ from: 'sea', fade: false }); }); if (GW.East) GW.East.set('sailed'); }, 700);
    setTimeout(function () { SL.busy = false; }, 3700); return true;
  };
  // where you can sail. The Windsteps open once you have looked east from Emberdown's highest nest (or found its egg before v49)
  SL.windsOpen = function () { return !!GW.Windsteps && (has('view') || !!safe(function () { return JSON.parse(localStorage.getItem('griffinwood-eggs-v1') || '[]').indexOf('highest-nest') >= 0; })); };
  SL.STOPS = [
    { id: 'home', name: 'Griffinwood', sub: 'Home, by the east dock' },
    { id: 'Emberdown', name: 'Emberdown', sub: 'The island of empty nests' },
    { id: 'Windsteps', name: 'The Windsteps', sub: 'Green mountains, and the kite-makers of Highstring' },
    { id: 'HighSteps', name: 'The High Steps', sub: 'Above the clouds, on the great kite' },
    { id: 'Aerie', name: 'The Aerie', sub: 'Home of the griffins. Ask for Thane' }
  ];
  SL.choose = function () {
    if (typeof document === 'undefined' || !document.body || SL.busy) return false; close();
    var cur = SL.current() || 'home';
    el = document.createElement('div'); el.id = 'gw-sailto'; el.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:center;justify-content:center;background:rgba(40,20,40,.5);font-family:Georgia,serif';
    var b = document.createElement('div'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Where to?'); b.style.cssText = 'width:min(340px,88vw);max-height:88vh;overflow-y:auto;background:linear-gradient(#fbe3c4,#f3c3a8);border:2px solid #b8583a;border-radius:12px;box-shadow:0 0 0 2px #2b2140,0 8px 24px rgba(0,0,0,.5);padding:14px;color:#4a2430';
    var h = document.createElement('div'); h.textContent = 'Where to?'; h.style.cssText = 'font-size:20px;text-align:center;color:#8a3040'; b.appendChild(h);
    var p = document.createElement('div'); p.textContent = cur === 'Aerie' ? 'On Old Thane, if you ask nicely' : cur === 'HighSteps' ? 'On the great kite' : 'Aboard ' + (SL.name() || 'your boat'); p.style.cssText = 'font-size:14px;font-style:italic;text-align:center;margin:4px 0 10px'; b.appendChild(p);
    SL.STOPS.forEach(function (s) {
      var open = s.id === 'Aerie' ? has('aerie') : s.id === 'HighSteps' ? has('flown') : s.id !== 'Windsteps' || SL.windsOpen(), here = s.id === cur, k = document.createElement('button'); k.type = 'button'; k.setAttribute('data-stop', s.id); k.disabled = !open || here;
      k.style.cssText = 'display:block;width:100%;min-height:52px;margin:6px 0;padding:8px 12px;border-radius:8px;text-align:left;border:' + (here ? '2px solid #8a3040' : '1px solid #c8805a') + ';background:' + (open ? '#fff6e6' : '#e8d0b8') + ';color:#4a2430;font:16px Georgia,serif;cursor:' + (k.disabled ? 'default' : 'pointer');
      k.textContent = open ? s.name : s.id === 'Aerie' ? 'The highest place of all' : s.id === 'HighSteps' ? 'Somewhere further up' : 'Somewhere further east'; var m = document.createElement('div'); m.style.cssText = 'font-size:13px;font-style:italic'; m.textContent = here ? 'You are here' : open ? s.sub : s.id === 'Aerie' ? 'You have to be fetched' : s.id === 'HighSteps' ? 'The old stairs in the Windsteps go into the cloud' : 'Look for it from the highest nest on Emberdown'; k.appendChild(m);
      k.addEventListener('click', function (e) { e.stopPropagation(); if (k.disabled) return; close(); sfx('pop'); if (s.id === 'home' && cur === 'Aerie') GW.Aerie.ride(false, 'home'); else if (s.id === 'home') SL.back(); else SL.out(s.id); }); b.appendChild(k);
    });
    el.appendChild(b); el.addEventListener('click', function (e) { if (e.target === el) close(); });
    ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(el); return true;
  };
  SL.current = function () { return SL.MAPS.filter(function (m) { return GW[m] && GW[m].active && GW[m].active(); })[0] || null; };
  SL.back = function () {
    var cur = SL.current(); if (SL.busy || !cur) return false; SL.busy = true; sfx('door');
    SL.crossing('Home to Griffinwood', 'The wind turns round, specially.', false, 3200);
    setTimeout(function () { safe(function () { GW[cur].leave({ fade: false }); }); safe(function () { var sc = root.__gwScene, cam = sc && sc.cameras && sc.cameras.main, p = iso(SL.DOCK[0], SL.DOCK[1]); if (cam) cam.centerOn(p.x, p.y); }); }, 700);
    setTimeout(function () { SL.busy = false; }, 3300); return true;
  };

  // ------------------------------------------------------------------ on the village map
  var S = {};
  function iso(gx, gy) { return { x: (gx - gy) * 32, y: (gx + gy) * 16 }; }
  function put(sc, key, A, x, y, d) { if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, A.c); safe(function () { sc.textures.get(key).setFilter(root.Phaser.Textures.FilterMode.NEAREST); }); } return sc.add.image(x, y, key).setOrigin(A.ax / A.c.width, A.ay / A.c.height).setScale(2).setDepth(d); }
  function away() { return !!SL.current(); }
  SL.refresh = function () {
    safe(function () {
      var sc = root.__gwScene; if (!sc || !sc.add || !GW.EastArt || !GW.IslandArt || !GW.Emberdown) return;
      if (!S.boat) { var f = iso(SL.FEATHER[0], SL.FEATHER[1]), b = iso(SL.BOAT[0], SL.BOAT[1]), D = (SL.BOAT[0] + SL.BOAT[1]) * 10; S.fy = f.y - SL.FEATHER[2] * 2; S.by = b.y; S.boat = put(sc, 'gwe-boat', GW.EastArt.boat(0), b.x, b.y, D); S.feather = put(sc, 'gwe-feather', GW.EastArt.feather(), f.x, S.fy, (SL.FEATHER[0] + SL.FEATHER[1]) * 10 + 12); }
      var t = Date.now(); S.boat.setVisible(!away()).setPosition(S.boat.x, S.by + Math.round(Math.sin(t / 900) * 2)); S.feather.setVisible(!has('feather')).setPosition(S.feather.x, S.fy - Math.abs(Math.round(Math.sin(t / 500) * 3)));
    });
  };
  function inB(x, y, b) { return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; }
  function fBox() { var f = iso(SL.FEATHER[0], SL.FEATHER[1]); return { x0: f.x - 40, x1: f.x + 40, y0: f.y - 60, y1: f.y + 12 }; }
  function bBox() { var b = iso(SL.BOAT[0], SL.BOAT[1]); return { x0: b.x - 54, x1: b.x + 54, y0: b.y - 118, y1: b.y + 18 }; }
  function what(x, y) { if (!GW.Emberdown || !GW.East) return null; if (!has('feather') && inB(x, y, fBox())) return 'feather'; return inB(x, y, bBox()) ? 'boat' : null; }
  SL.at = function (x, y) { var w = what(x, y); if (w) SL._what = w; return !!w; };
  SL.hit = function () { var b = SL._what === 'feather' ? fBox() : bBox(); return { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 }; };
  SL.label = function () { return SL._what === 'feather' ? 'Something gold on the dock' : SL.name() ? SL.name() + ' \u00b7 sail east' : 'A small boat with no name'; };
  SL.info = { id: 'boat', name: 'A small boat', role: 'At the east dock', activity: 'Bobbing hopefully', text: '' };
  SL.tap = function () {
    if (SL._what === 'feather') {
      GW.East.set('feather'); egg('gold-feather'); SL.refresh(); safe(function () { if (GW.Journal && GW.Journal.rumour) GW.Journal.rumour('east-griffin'); });
      SL.info.name = 'A gold feather'; SL.info.activity = 'Pointing east, all by itself'; SL.info.text = 'A griffin\'s feather, as long as your arm. You hold it up, and it swings round in your fingers, all by itself, and points straight out to sea. East. There is a small boat tied up behind you, looking hopeful.'; return false;
    }
    SL.info.name = SL.name() || 'A small boat'; SL.info.activity = 'Bobbing hopefully';
    if (!has('feather')) { SL.info.text = 'A small sailboat with a striped sail and nothing painted on the back. She would go anywhere, if she knew which way. There is something gold lying on the dock.'; return false; }
    if (!SL.name() || !has('named')) { SL.info.text = 'She will need a name, if you are going to sea.'; SL.nameCard(function () { GW.East.set('named'); SL.refresh(); SL.out('Emberdown'); }); return true; }
    if (SL.windsOpen()) return SL.choose();
    return SL.out('Emberdown');
  };
  if (typeof setInterval === 'function') setInterval(function () { if (!away()) SL.refresh(); else if (S.boat) { S.boat.setVisible(false); } }, 180);
})();
