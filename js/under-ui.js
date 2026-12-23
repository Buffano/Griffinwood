/* Griffinwood Village - js/under-ui.js  (v43)  Underneath: the tunnels under Griffinwood
 * GW.Under       the arc's state (localStorage 'griffinwood-under-v1'): which ways down you have found (well, vault, library), the line
 *                open, places visited, the finale. Also the trip down from the village (Under.down(way)) and back up (Under.up(way)).
 * GW.DigMystery  the mystery "Who Dug the Tunnels?" (localStorage 'griffinwood-dig-v1'): twelve clues, each opening with its version,
 *                with a small earth-and-lantern toast. The journal draws its page (the book 'Underneath', js/journal.js).
 * GW.UnderUI     the travel panel on every Underneath map (like js/north-ui.js): the places, the ways up, the mystery, Go home.
 * Fail soft: no storage or no DOM just means no saving, no toast or no panel.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Under:', e && e.message); return null; } }
  function load(k) { try { return JSON.parse(root.localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function save(k, h) { try { root.localStorage.setItem(k, JSON.stringify(h)); } catch (e) { /* private mode */ } }

  // ------------------------------------------------------------------ the mystery: Who Dug the Tunnels?
  var DKEY = 'griffinwood-dig-v1';
  var CLUES = [
    { id: 'house-names', open: 43, t: 'The House Names', l: 'Painted on the tunnel walls, in old faded letters, are the names of the houses of Griffinwood: THE BAKERY, THE SMITHY, THE MILL, each sign exactly underneath the house it names. Whoever dug the tunnels knew the village. Or knew where it was going to be.', h: 'Read the old painted signs on the walls of the Crossways.' },
    { id: 'sideways-rope', open: 43, t: 'The Sideways Rope', l: 'At the bottom of the village well hangs a second rope, far older than the first, and it does not go up. It goes sideways, into the tunnels. Long ago, somebody down here was pulling up water from the well. From underneath.', h: 'Look around the bottom of the well, where you came down in the bucket.' },
    { id: 'small-pick', open: 43, t: 'The Small Pick', l: 'In the old toolroom, among the big picks and shovels, hangs one tiny pick, child-sized, its handle worn smooth by small hands. Carved on it: two letters and a little griffin. Moles dig with their paws. Somebody small dug here with a pick.', h: 'The moles keep an old toolroom in the Crossways. Look at what hangs on its wall.' },
    { id: 'griffin-carving', open: 44, t: 'The Griffin Carving', l: 'On the oldest pillar in the Glowcap Caverns, under centuries of moss, is a carved griffin: wings up, one claw raised. It is exactly the griffin on the Griffinwood banners. Carved here first.', h: 'Clear the moss from the oldest pillar in the Glowcap Caverns.' },
    { id: 'height-marks', open: 44, t: 'The Height Marks', l: 'On a pillar by the hot spring, a ladder of little scratched lines, each with a name and a number: the heights of children, measured year by year, as children are. The lines go up, and up, and then stop, all on the same year.', h: 'Look closely at the pillar by the bathhouse spring.' },
    { id: 'planted-lamps', open: 44, t: 'The Planted Lamps', l: 'Elder Morel, very slowly, remembers: "The Tall Ones... ...planted us. ...For light. ...They had no sun. ...So they grew one. ...Out of us." The glowcaps were somebody\'s lamps.', h: 'Elder Morel remembers. Listen to the end of what he is saying. It takes a while.' },
    { id: 'same-streets', open: 45, t: 'The Same Streets', l: 'The buried town past the caverns has a square, a market, a mill lane and a bakery lane, laid out exactly like Griffinwood above, the same size, the same shape, the same crooked corner by the well. Somebody built Griffinwood twice: once down here, and once up there.', h: 'Read the carved signpost in the square of the Old Streets.' },
    { id: 'bread-stamp', open: 45, t: 'The Bread Stamp', l: 'In the cold oven of the founders\' bakery is a wooden bread stamp: a griffin in a circle. The bakery in Griffinwood still stamps every loaf with the very same griffin. Nobody there ever knew where it came from.', h: 'Look inside the old oven in the founders\' bakery.' },
    { id: 'slate-promise', open: 45, t: 'The Slate', l: 'In the old schoolroom, one slate is still on its desk, chalk and all, in a child\'s big careful letters: "WE WILL GO UP WHEN THE SKY IS KIND." Underneath, in a teacher\'s hand: "Yes. We will. Very good."', h: 'One slate in the old schoolroom was never wiped.' },
    { id: 'founders-roll', open: 46, t: 'The Founders\' Roll', l: 'On the wall of the great hall, carved in a long list, are the founding families of the old town. The names are the names of Griffinwood today: the baker\'s family, the smith\'s, the miller\'s, the ferryman\'s. Every one.', h: 'Read the long carved list in the Founders\' Hall.' },
    { id: 'gate-up', open: 46, t: 'The Gate Up', l: 'Behind the Founders\' Hall a great stair climbs and climbs, and stops at a round stone ceiling with a griffin carved on it. Above that stone, by the measuring-rope, is the middle of Griffinwood\'s square. It is the underside of the fountain.', h: 'Find where the great stair behind the Founders\' Hall comes out.' },
    { id: 'last-letter', open: 46, t: 'The Last Letter', l: 'In the archive, in a box marked FOR WHOEVER COMES DOWN, a letter: "If you are reading this, you came down from Griffinwood. Then it worked. We dug down to be safe, and we grew lamps, and we waited for a kind sky, and when it came we climbed up and built it all again in the light. Thank you for remembering us. Mind the moles. They are very polite." Signed by everybody.', h: 'There is a box in the archive of the Founders\' Hall with your name on it, more or less.' }
  ];
  var D = GW.DigMystery = { CLUES: CLUES, KEY: DKEY };
  D.has = function (id) { return !!load(DKEY)[id]; };
  D.clue = function (id) {
    var c = CLUES.filter(function (x) { return x.id === id; })[0]; if (!c) return false;
    var h = load(DKEY); if (h[id]) return false; h[id] = true; save(DKEY, h);
    safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); });
    safe(function () { toast('A clue for Who Dug the Tunnels?: ' + c.t); });
    safe(function () { if (GW.Journal && GW.Journal.refresh) GW.Journal.refresh(); });
    return true;
  };
  D.list = function () { var h = load(DKEY); return CLUES.map(function (c) { return { id: c.id, t: c.t, l: c.l, h: c.h, found: !!h[c.id], open: true }; }); };
  D.count = function () { var h = load(DKEY); return CLUES.filter(function (c) { return h[c.id]; }).length; };
  D.all = function (upTo) { var h = load(DKEY); return CLUES.every(function (c) { return (upTo && c.open > upTo) || h[c.id]; }); };
  D.reset = function () { save(DKEY, {}); };
  function toast(text) {
    if (typeof document === 'undefined' || !document.body) return;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:9060;padding:10px 16px;border-radius:10px;background:linear-gradient(#4a3626,#2e2018);border:2px solid #e0b85a;color:#f6ead2;font:15px Georgia,serif;box-shadow:0 4px 16px rgba(0,0,0,.45);opacity:0;transition:opacity .4s;pointer-events:none;max-width:86vw;text-align:center';
    d.textContent = '\u26cf ' + text; document.body.appendChild(d);
    setTimeout(function () { d.style.opacity = '1'; }, 20);
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 500); }, 3400);
  }
  D._toast = toast;

  // ------------------------------------------------------------------ the arc's state, and the ways down and up
  var UKEY = 'griffinwood-under-v1';
  var U = GW.Under = GW.Under || {};
  var WAYS = U.WAYS = {
    well: { name: 'The village well', start: 'well', icon: '\u25ef' },
    vault: { name: 'The castle vault', start: 'vault', icon: '\u2302' },
    library: { name: 'The Academy library', start: 'library', icon: '\u2261' }
  };
  function st() { return load(UKEY); }
  function set(k, v) { var h = st(); h[k] = v; save(UKEY, h); safe(function () { if (GW.UnderUI && GW.UnderUI.refresh) GW.UnderUI.refresh(); }); }
  U.found = function (way) { return !!(st().ways || {})[way]; };
  U.foundCount = function () { var w = st().ways || {}; return ['well', 'vault', 'library'].filter(function (k) { return w[k]; }).length; };
  U.find = function (way) { var h = st(), w = h.ways || {}; if (w[way]) return false; w[way] = true; h.ways = w; save(UKEY, h); return true; };
  U.flag = function (k) { return !!st()[k]; };
  U.setFlag = function (k) { set(k, true); };
  U.visited = function (m) { return !!(st().visited || {})[m]; };
  U.visit = function (m) { var h = st(), v = h.visited || {}; if (v[m]) return; v[m] = true; h.visited = v; save(UKEY, h); };
  U.lineOpen = function () { return U.foundCount() >= 3 || U.flag('line'); };          // v44: three ways found, and the moles clear the line
  U.reset = function () { save(UKEY, {}); };
  function tmod(t) { return ((t % 1) + 1) % 1; }
  U.pipUp = function (t) { t = tmod(t); return U.flag('finale') && t >= 0.40 && t < 0.60; };   // v46: after the finale, Nutmeg spends the middle of the day up at the fountain, looking at the sky
  U.resetFinale = function () { var h = st(); delete h.finale; save(UKEY, h); };
  function egg(id) { safe(function () { var sc = root.__gwScene || (GW.RoadTrip && GW.RoadTrip.scene); if (sc && sc.collectEgg) sc.collectEgg(id); }); }
  U.egg = egg;
  // v46.1: the transition screen on the way down: a dark brick shaft rushing upward, then the title, then the map fades in behind it
  var DOWNLINE = { well: 'Down the well, in the bucket\u2026', vault: 'Under the flagstone, down the cold steps\u2026', library: 'Behind the bookcase, down the wooden steps\u2026', fountain: 'Down the founders\' stair, under the fountain\u2026' };
  U.curtain = function (line, title, sub, ms) {
    if (typeof document === 'undefined' || !document.body) return;
    ms = ms || 3000;
    if (!document.getElementById('gw-under-curtain-css')) {
      var cs = document.createElement('style'); cs.id = 'gw-under-curtain-css';
      cs.textContent = '#gw-under-curtain{position:fixed;inset:0;z-index:9500;opacity:0;transition:opacity .35s;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f6ead2;font-family:Georgia,serif;text-align:center;overflow:hidden;' +
        'background:radial-gradient(ellipse at 50% 50%,rgba(40,26,18,.55) 0%,rgba(10,6,4,.97) 62%),repeating-linear-gradient(0deg,#4a2a1e 0 2px,#7a4430 2px 22px,#4a2a1e 22px 24px,#8e5238 24px 44px);background-size:100% 100%,100% 88px;animation:gwuFall 1.1s linear infinite}' +
        '#gw-under-curtain.on{opacity:1}@keyframes gwuFall{from{background-position:0 0,0 0}to{background-position:0 0,0 -88px}}' +
        '#gw-under-curtain .ln{font-size:15px;font-style:italic;opacity:.85;margin-bottom:14px}#gw-under-curtain .tt{font-size:34px;letter-spacing:6px;color:#f0c860;text-shadow:0 2px 0 #2a1a10}' +
        '#gw-under-curtain .sb{font-size:15px;letter-spacing:2px;margin-top:8px;opacity:0;transition:opacity .6s .5s}#gw-under-curtain.on .sb{opacity:.9}' +
        '#gw-under-curtain .lamp{width:10px;height:10px;border-radius:50%;background:#ffe8a0;box-shadow:0 0 24px 10px rgba(255,200,110,.55);margin:22px auto 0;animation:gwuLamp 1.6s ease-in-out infinite}@keyframes gwuLamp{50%{opacity:.55}}' +
        '@media (prefers-reduced-motion:reduce){#gw-under-curtain{animation:none}}';
      document.head.appendChild(cs);
    }
    var old = document.getElementById('gw-under-curtain'); if (old && old.parentNode) old.parentNode.removeChild(old);
    var d = document.createElement('div'); d.id = 'gw-under-curtain';
    d.innerHTML = '<div class="ln"></div><div class="tt"></div><div class="sb"></div><div class="lamp"></div>';
    d.querySelector('.ln').textContent = line || ''; d.querySelector('.tt').textContent = title || ''; d.querySelector('.sb').textContent = sub || '';
    document.body.appendChild(d);
    setTimeout(function () { d.classList.add('on'); }, 20);
    setTimeout(function () { d.classList.remove('on'); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 450); }, ms);
  };
  // down from the village (or from a room) into the Crossways: the way you came is remembered (start key = way)
  U.down = function (way, delay) {
    if (way !== 'fountain') U.find(way);
    safe(function () { U.curtain(DOWNLINE[way] || 'Down\u2026', 'UNDERNEATH', way === 'fountain' ? 'The Founders\' Hall' : 'The Crossways', 3000); });
    U._curtainAt = Date.now();
    var go = function () {
      safe(function () { if (GW.LazyIsles && GW.LazyIsles.ensure) GW.LazyIsles.ensure('road'); });
      var M = way === 'fountain' ? GW.Founders : GW.Crossways; if (!M || !M.enter) return;
      safe(function () { M.enter({ from: way === 'fountain' ? 'gate' : way }); });
    };
    if (GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()) { safe(function () { GW.Interior.close(); }); setTimeout(go, Math.max(delay || 900, 700)); }
    else setTimeout(go, Math.max(delay || 0, 600));   // behind the curtain
    return true;
  };
  // v47: down from the village station, by rail, to any stop you have visited (js/rail.js)
  U.byRail = function (map) {
    var N = { Crossways: 'The Crossways', Glowcap: 'The Glowcap Caverns', MillLane: 'Mill Lane' };
    safe(function () { U.curtain('A whistle, a wobble, and the cart sinks gently through the floor\u2026', 'UNDERNEATH', N[map] || '', 3000); });
    U._curtainAt = Date.now();
    setTimeout(function () {
      safe(function () { if (GW.LazyIsles && GW.LazyIsles.ensure) GW.LazyIsles.ensure('road'); });
      safe(function () { var M = GW[map]; if (M && M.enter) M.enter({ from: 'rail' }); });
    }, 700);
    return true;
  };
  // back up: leave whichever Underneath map you are on, then (for the vault and the library) open that room in the castle
  U.MAPS = ['Crossways', 'Glowcap', 'OldStreets', 'Founders', 'MillLane'];
  U.current = function () { var c = null; U.MAPS.forEach(function (m) { var M = GW[m]; if (!c && M && M.active && M.active()) c = m; }); return c; };
  U.up = function (way) {
    var cur = U.current(), M = cur && GW[cur]; if (!M || !M.leave) return false;
    if (!M.leave()) return false;
    setTimeout(function () {
      if (way === 'vault' || way === 'library') safe(function () { GW.Interior.go(way === 'vault' ? 'dungeon-vault' : 'library'); });
      else if (way === 'well' || way === 'fountain' || way === 'station') safe(function () {
        var sc = GW.RoadTrip && GW.RoadTrip.scene, cam = sc && sc.cameras && sc.cameras.main, p = way === 'well' ? [10, 11] : way === 'station' ? [25.4, 21.4] : [20, 16];
        if (cam) cam.centerOn((p[0] - p[1]) * 32, (p[0] + p[1]) * 16 - 30);
      });
    }, 950);
    return true;
  };

  // ------------------------------------------------------------------ the travel panel
  var UI = GW.UnderUI = GW.UnderUI || {};
  var PLACES = [
    { map: 'Crossways', name: 'The Crossways', icon: '\u271A', card: 'Under>Crossways', start: 'rail' },
    { map: 'Glowcap', name: 'The Glowcap Caverns', icon: '\u2618', card: 'Crossways>Glowcap', start: 'rail', open: function () { return U.lineOpen(); }, note: 'line closed' },
    { map: 'OldStreets', name: 'The Old Streets', icon: '\u2302', card: 'Glowcap>OldStreets', start: 'east', open: function () { return U.flag('streets'); }, note: 'not found' },
    { map: 'Founders', name: 'The Founders\' Hall', icon: '\u2605', card: 'OldStreets>Founders', start: 'south', open: function () { return U.flag('hall'); }, note: 'doors shut' },
    { map: 'MillLane', name: 'Mill Lane', icon: '\u2699', card: 'OldStreets>MillLane', start: 'streets', open: function () { return U.flag('lit'); }, note: 'rockfall' }
  ];
  UI.PLACES = PLACES;
  var el = null, folded = false, cur = null;
  function travel(to) {
    var RT = GW.RoadTrip; if (!RT || !RT.hopTo || !cur || cur === to) return false;
    var P = null; PLACES.forEach(function (p) { if (p.map === to) P = p; }); if (!P) return false;
    return RT.hopTo(cur, to, P.card, P.start);
  }
  UI.travel = travel;
  function css() {
    if (document.getElementById('gw-underui-css')) return;
    var s = document.createElement('style'); s.id = 'gw-underui-css';
    s.textContent = '#gw-underui{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:8000;background:linear-gradient(#4a3828,#2a2018);border:2px solid #d8a848;border-radius:10px;box-shadow:0 0 0 2px #140e0a,0 4px 14px rgba(0,0,0,.45);padding:8px 6px;color:#f6ead2;font:13px Georgia,serif;min-width:178px;max-width:220px}' +
      '#gw-underui h3{margin:0 6px 6px;font-size:14px;color:#f0c860;text-align:center;letter-spacing:1px;border-bottom:1px solid #8a6a2a;padding-bottom:4px}' +
      '#gw-underui h4{margin:6px 8px 2px;font-size:11px;color:#c8a878;font-weight:normal;letter-spacing:1px;text-transform:uppercase}' +
      '#gw-underui button{display:flex;align-items:center;gap:8px;width:100%;min-height:32px;background:none;border:0;color:inherit;font:13px Georgia,serif;padding:4px 8px;border-radius:6px;cursor:pointer;text-align:left}' +
      '#gw-underui button:hover{background:rgba(240,200,96,.12)}#gw-underui button.off{opacity:.45;cursor:default}#gw-underui button.here{color:#f0c860}' +
      '#gw-underui .ic{width:18px;text-align:center;color:#f0c860;font-size:15px}#gw-underui small{opacity:.7;font-size:11px;margin-left:auto}' +
      '#gw-underui .fold{position:absolute;top:-12px;right:-10px;width:26px;height:26px;min-height:0;border-radius:13px;background:#4a3828;border:2px solid #d8a848;color:#f0c860;font:14px Georgia;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}' +
      '#gw-underui.folded{min-width:0;padding:6px}#gw-underui.folded .body{display:none}' +
      '@media (max-width:700px){#gw-underui{top:auto;bottom:70px;transform:none}#gw-underui h4{display:none}}' + 'body.gw-in-room #gw-underui,body.gw-in-shop #gw-underui,body.gw-journal-open #gw-underui{display:none}';
    document.head.appendChild(s);
  }
  function build() {
    if (el || typeof document === 'undefined' || !document.body) return el;
    css();
    el = document.createElement('div'); el.id = 'gw-underui';
    el.innerHTML = '<button class="fold" title="Fold">\u2013</button><div class="body"><h3>Underneath</h3><div class="list"></div></div>';
    document.body.appendChild(el);
    el.querySelector('.fold').addEventListener('click', function (e) { e.stopPropagation(); folded = !folded; el.classList.toggle('folded', folded); el.querySelector('.fold').textContent = folded ? '\u26cf' : '\u2013'; });
    ['pointerdown', 'pointerup', 'click', 'touchstart'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    return el;
  }
  function row(icon, name, note, cls, fn) {
    var b = document.createElement('button'); b.className = cls || '';
    b.innerHTML = '<span class="ic">' + icon + '</span><span>' + name + '</span>' + (note ? '<small>' + note + '</small>' : '');
    if (fn) b.addEventListener('click', function (e) { e.stopPropagation(); safe(fn); });
    return b;
  }
  function h4(t) { var h = document.createElement('h4'); h.textContent = t; return h; }
  function render() {
    if (!el) return;
    var list = el.querySelector('.list'); list.innerHTML = '';
    PLACES.forEach(function (p) {
      var open = p.open ? !!safe(p.open) : true, here = p.map === cur, been = open && U.visited(p.map) && !!GW[p.map];
      if (!GW[p.map]) return;                                                                    // not built yet (a later version)
      list.appendChild(row(p.icon, p.name, here ? 'here' : !open ? p.note : been ? 'go' : 'not visited', here ? 'here' : been ? '' : 'off', been && !here ? function () { travel(p.map); } : null));
    });
    var n = D.count(), done = U.flag('finale');
    list.appendChild(row('?', 'Who Dug the Tunnels?', done ? 'solved' : n + ' / 12', '', function () { if (GW.Journal && GW.Journal.openBook) GW.Journal.openBook('under', 'dig'); }));
    list.appendChild(h4('Back up'));
    ['well', 'vault', 'library'].forEach(function (w) {
      var f = U.found(w); list.appendChild(row(WAYS[w].icon, WAYS[w].name, f ? 'up' : 'not found', f ? '' : 'off', f ? function () { U.up(w); } : null));
    });
    if (U.flag('finale')) list.appendChild(row('\u2735', 'The fountain stair', 'up', '', function () { U.up('fountain'); }));
    if (GW.Rail && GW.Rail.open()) list.appendChild(row('\u2699', 'Griffinwood Fountain', 'by rail', '', function () { U.up('station'); }));
  }
  UI.refresh = function () { safe(render); };
  UI.show = function (map) { safe(function () { cur = map; U.visit(map); if (!build()) return; el.style.display = ''; render(); UI._k = key(); }); };
  UI.hide = function (map) { safe(function () { if (map && map !== cur) return; cur = null; if (el) el.style.display = 'none'; }); };
  function key() { return [D.count(), U.foundCount(), U.lineOpen(), U.flag('streets'), U.flag('hall'), U.flag('finale'), U.flag('lit'), U.flag('wheel')].join(','); }
  UI.tick = function () { if (!el || el.style.display === 'none') return; var k = key(); if (k !== UI._k) { UI._k = k; safe(render); } };
  UI.current = function () { return cur; };
})();
