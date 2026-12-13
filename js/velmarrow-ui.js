/* Griffinwood Village - js/velmarrow-ui.js  (v32)  Velmarrow's district panel and the Velmarrow Mystery clue store
 * GW.Mystery: the twelve clue slots of the city's secret (why the water never rises). Clues are saved in localStorage
 *   ('griffinwood-mystery-v1') and shown on the journal's "The Velmarrow Mystery" page (js/journal.js reads GW.Mystery.list()).
 *   GW.Mystery.clue(id) -> true the first time; .has(id); .list() -> [{ id, t, l, h, found, open }]; .count(); .reset().
 * GW.VelUI: the purple-and-gold district panel, shown only in Velmarrow. show(district), hide(), tick(district).
 *   It lists the districts (not yet open ones greyed), Secrets... (opens the journal at the Mystery page), the road and home.
 * Plain browser script. Fails soft without a DOM. All original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(fn) { try { return fn(); } catch (e) { if (root.console) console.warn('[GW.VelUI]', e && e.message ? e.message : e); return null; } }

  // ---------------------------------------------------------------- the clues (v32 opens four; the rest come with later districts)
  var CLUES = [
    { id: 'old-waterlines', open: 32, t: 'Old Waterlines', l: 'Three lines scratched high on a wall by Fountain Square, far above your head. Once, the canals came up to here. Now they stop exactly at the top of the quay.', h: 'Look at the walls round Fountain Square.' },
    { id: 'backwards-canal', open: 32, t: 'The Canal Runs Backwards', l: 'For a minute every afternoon the Grand Canal flows the wrong way, and the gondoliers stand very still and let it. Something, somewhere, is being adjusted.', h: 'Watch the Grand Canal a little after the middle of the afternoon.' },
    { id: 'underwater-bell', open: 32, t: 'A Bell Under the Water', l: 'At midnight a soft bell rings from under the Grand Canal: four notes, the lowest, then a high one, then the middle, then the highest. Somebody down there is keeping time.', h: 'Listen to the canal at midnight.' },
    { id: 'crown-keyhole', open: 32, t: 'The Keyhole Crown', l: 'In the post office hangs a portrait of the Duchess in her crown. The blue stone is painted exactly like a keyhole. The painter was very particular about that.', h: 'Look at the portraits indoors.' },
    { id: 'clocks-canal', open: 33, t: 'The Clocks Keep Time With the Water', l: 'For one minute every afternoon the backwards clocks of the Old Quarter run forwards: the very minute the Grand Canal runs backwards. "The water and the clocks keep each other honest," says Tockwell Pell.', h: 'Watch the clock tower (or the clock shop) at the minute the canal turns round.' },
    { id: 'old-map', open: 33, t: 'The Old Map', l: 'In the Leaning Bookshop, a map of Velmarrow three hundred years old. The water is drawn far higher. Over the Sunken Ward someone has inked a small crown, with a keyhole where its stone should be.', h: 'Look at the maps in the bookshop.' }, { id: 'great-rising', open: 34, t: 'The Great Rising', l: 'A brass plaque high on a pillar of the cathedral nave marks where the water once reached, above the pews, three hundred years ago: "THE YEAR THE RAIN AGREED."', h: 'Look up, inside the cathedral.' }, { id: 'bells-answer', open: 34, t: 'The Bells Answer', l: 'Ring the five tower bells as the water rings (the lowest, the fourth, the middle, the highest) and, far below the city, the bells under the Grand Canal ring the same notes back.', h: 'In the bell tower, ring as the water rings. Listen to the canal at midnight first.' },
    { id: 'keepers-ledger', open: 34, t: 'The Keepers of the Level', l: 'In the Archives, a ledger lists every Duchess for three hundred years, each called "Keeper of the Level", each signing in the same place, in the same words: "Key: kept."', h: 'Ask the archivist what is kept in the Archives.' }, { id: 'slot-10', open: 35 }, { id: 'slot-11', open: 36 }, { id: 'slot-12', open: 36 }
  ];
  var KEY = 'griffinwood-mystery-v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(h) { try { localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) { /* private mode */ } }
  var M = GW.Mystery = GW.Mystery || {};
  M.CLUES = CLUES;
  M.has = function (id) { return !!load()[id]; };
  M.clue = function (id) {
    var c = CLUES.filter(function (x) { return x.id === id && x.t; })[0]; if (!c) return false;
    var h = load(); if (h[id]) return false; h[id] = true; save(h);
    safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); });
    safe(function () { toast('A clue for the Velmarrow Mystery: ' + c.t); });
    safe(function () { if (GW.Journal && GW.Journal.refresh) GW.Journal.refresh(); });
    return true;
  };
  M.list = function () { var h = load(); return CLUES.map(function (c) { return { id: c.id, t: c.t || '', l: c.l || '', h: c.h || '', found: !!h[c.id], open: !!c.t }; }); };
  M.count = function () { var h = load(); return CLUES.filter(function (c) { return h[c.id]; }).length; };
  M.reset = function () { save({}); };

  // ---------------------------------------------------------------- a small toast (clue found)
  function toast(text) {
    if (typeof document === 'undefined' || !document.body) return;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);background:#2e1f4f;color:#f0c860;border:2px solid #c8a040;border-radius:8px;padding:8px 14px;font:14px Georgia,serif;z-index:9100;box-shadow:0 2px 10px rgba(0,0,0,.4);transition:opacity .6s;max-width:86vw;text-align:center';
    d.textContent = text; document.body.appendChild(d);
    setTimeout(function () { d.style.opacity = '0'; }, 3000); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3800);
  }
  M._toast = toast;

  // ---------------------------------------------------------------- the district panel
  var UI = GW.VelUI = GW.VelUI || {};
  var DISTRICTS = [
    { id: 'crown', name: 'The Crown', icon: '♛', open: false, note: 'By invitation' },
    { id: 'cathedral', name: 'The Cathedral', icon: '⌂', open: true, here: 'heights' },
    { id: 'market', name: 'The Market', icon: '⚖', open: true, here: 'canal' },
    { id: 'canals', name: 'The Canals', icon: '⚓', open: true, here: 'canal' },
    { id: 'oldq', name: 'The Old Quarter', icon: '☘', open: true, here: 'oldq' }
  ];
  UI.DISTRICTS = DISTRICTS;
  var el = null, folded = false, cur = null;
  // v33: districts you have been to (the panel only travels to those)
  var VKEY = 'griffinwood-velmarrow-visited-v1';
  function visited() { try { return JSON.parse(localStorage.getItem(VKEY) || '{}') || {}; } catch (e) { return {}; } }
  function visit(d) { var v = visited(); if (v[d]) return; v[d] = true; try { localStorage.setItem(VKEY, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  var MAPOF = { canal: 'Canal', oldq: 'OldQ', heights: 'Heights' }, HOW = { 'canal>oldq': ['Canal>OldQ', 'oldq'], 'oldq>canal': ['OldQ>Canal', 'oldq'],
    'oldq>heights': ['OldQ>Heights', 'oldq'], 'heights>oldq': ['Heights>OldQ', 'heights'], 'canal>heights': ['Canal>Heights', 'oldq'], 'heights>canal': ['Heights>Canal', 'oldq'] };
  function travel(to) {
    var RT = GW.RoadTrip; if (!RT || !RT.hopTo || !cur || cur === to) return;
    var h = HOW[cur + '>' + to] || [null, 'east']; RT.hopTo(MAPOF[cur], MAPOF[to], h[0], h[1]);
  }
  UI.travel = travel; UI.visited = visited;
  function css() {
    if (document.getElementById('gw-velui-css')) return;
    var s = document.createElement('style'); s.id = 'gw-velui-css';
    s.textContent = '#gw-velui{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:8000;background:linear-gradient(#3a2a63,#2a1c4a);border:2px solid #c8a040;border-radius:10px;box-shadow:0 0 0 2px #1a1030,0 4px 14px rgba(0,0,0,.45);padding:8px 6px;font-family:Georgia,serif;color:#f3e3bb;min-width:150px}' +
      '#gw-velui h3{margin:0 6px 6px;font-size:14px;color:#f0c860;text-align:center;letter-spacing:1px;border-bottom:1px solid #8a6a2a;padding-bottom:4px}' +
      '#gw-velui button{display:flex;align-items:center;gap:8px;width:100%;background:none;border:0;color:inherit;font:13px Georgia,serif;padding:5px 8px;border-radius:6px;cursor:pointer;text-align:left}' +
      '#gw-velui button:hover{background:rgba(240,200,96,.12)}#gw-velui button.off{opacity:.45;cursor:default}#gw-velui button.here{color:#f0c860}' +
      '#gw-velui .ic{width:18px;text-align:center;color:#f0c860;font-size:15px}#gw-velui small{opacity:.7;font-size:11px;margin-left:auto}' +
      '#gw-velui .fold{position:absolute;top:-12px;right:-10px;width:24px;height:24px;border-radius:12px;background:#3a2a63;border:2px solid #c8a040;color:#f0c860;font:14px Georgia;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}' +
      '#gw-velui.folded{min-width:0;padding:6px}#gw-velui.folded .body{display:none}' +
      '@media (max-width:700px){#gw-velui{top:auto;bottom:70px;transform:none}}' + 'body.gw-in-room #gw-velui,body.gw-in-shop #gw-velui{display:none}';
    document.head.appendChild(s);
  }
  function build() {
    if (el || typeof document === 'undefined' || !document.body) return el;
    css();
    el = document.createElement('div'); el.id = 'gw-velui';
    el.innerHTML = '<button class="fold" title="Fold">–</button><div class="body"><h3>Velmarrow</h3><div class="list"></div></div>';
    document.body.appendChild(el);
    el.querySelector('.fold').addEventListener('click', function (e) { e.stopPropagation(); folded = !folded; el.classList.toggle('folded', folded); el.querySelector('.fold').textContent = folded ? '♛' : '–'; });
    ['pointerdown', 'pointerup', 'click', 'touchstart'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    return el;
  }
  function row(icon, name, note, cls, fn) {
    var b = document.createElement('button'); b.className = cls || '';
    b.innerHTML = '<span class="ic">' + icon + '</span><span>' + name + '</span>' + (note ? '<small>' + note + '</small>' : '');
    if (fn) b.addEventListener('click', function (e) { e.stopPropagation(); safe(fn); });
    return b;
  }
  function render() {
    if (!el) return;
    var list = el.querySelector('.list'); list.innerHTML = '';
    DISTRICTS.forEach(function (d) {
      var here = d.here === cur, been = d.open && visited()[d.here];
      list.appendChild(row(d.icon, d.name, here ? 'here' : !d.open ? d.note : been ? 'go' : 'not visited', here ? 'here' : been ? '' : 'off', been && !here ? function () { travel(d.here); } : null));
    });
    list.appendChild(row('?', 'Secrets…', (GW.Mystery ? GW.Mystery.count() : 0) + ' / 12', '', function () { if (GW.Journal && GW.Journal.open) GW.Journal.open('mystery'); }));
    list.appendChild(row('←', 'The Road', 'Kettle Rock', '', function () { if (GW.RoadTrip && GW.RoadTrip.hop) GW.RoadTrip.hop(MAPOF[cur] || 'Canal', 'east'); }));
    list.appendChild(row('⌂', 'Go home', 'Griffinwood', '', function () { var M = GW[MAPOF[cur] || 'Canal']; if (M && M.leave) M.leave(); }));
  }
  UI.show = function (district) { safe(function () { cur = district; visit(district); if (!build()) return; el.style.display = ''; render(); UI._n = GW.Mystery ? GW.Mystery.count() : 0; }); };
  UI.hide = function () { safe(function () { cur = null; if (el) el.style.display = 'none'; }); };
  UI.tick = function () { if (!el || el.style.display === 'none') return; var n = GW.Mystery ? GW.Mystery.count() : 0; if (n !== UI._n) { UI._n = n; safe(render); } };
  UI.visible = function () { return !!(el && el.style.display !== 'none'); };
})();
