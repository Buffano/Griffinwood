/* Griffinwood Village - js/north-ui.js  (v42)  The Road North travel panel
 * GW.NorthUI: a small parchment panel (like js/velmarrow-ui.js) shown while you are on any Road North map. One row per place: you can
 * jump straight to any place you have already been (localStorage 'griffinwood-north-visited-v1'), as long as its way is open
 * (the Gate Hall: the toll paid; the Forge Deeps: the stair open; the Star Chamber: the summit open). Plus the Falling Star page,
 * Applecross Hill (by goat-cart once you have been to the summit) and Go home.
 *   NorthUI.show(map) / hide()   the maps call these from onEnter / onLeave (map = 'Mossback' | 'Bellmeadow' | ... | 'Star')
 *   NorthUI.travel(map)          one fade and that place's travel card
 *   NorthUI.visited() / tick()
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { return null; } }
  var UI = GW.NorthUI = GW.NorthUI || {};
  function hold() { return GW.Hold || {}; }
  var PLACES = [
    { map: 'Mossback', name: 'Mossback Rise', icon: '\u2663', card: 'Orchard>Mossback', start: 'orchard' },
    { map: 'Bellmeadow', name: 'Bellmeadow', icon: '\u273F', card: 'Mossback>Bellmeadow', start: 'south' },
    { map: 'Corkscrew', name: 'The Corkscrew', icon: '\u2240', card: 'Bellmeadow>Corkscrew', start: 'south' },
    { map: 'GateHall', name: 'The Gate Hall', icon: '\u2692', card: 'Corkscrew>GateHall', start: 'door', open: function () { return hold().admitted && hold().admitted(); }, note: 'pay the toll' },
    { map: 'Deeps', name: 'The Forge Deeps', icon: '\u2668', card: 'GateHall>Deeps', start: 'stair', open: function () { return hold().deepsOpen && hold().deepsOpen(); }, note: 'stair roped' },
    { map: 'Star', name: 'The Star Chamber', icon: '\u2605', card: 'Deeps>Star', start: 'flue', open: function () { return hold().summitOpen && hold().summitOpen(); }, note: 'disused' }
  ];
  UI.PLACES = PLACES;
  var VKEY = 'griffinwood-north-visited-v1', el = null, folded = false, cur = null;
  function visited() { try { return JSON.parse(root.localStorage.getItem(VKEY) || '{}') || {}; } catch (e) { return {}; } }
  function visit(m) { var v = visited(); if (v[m]) return; v[m] = true; try { root.localStorage.setItem(VKEY, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function travel(to) {
    var RT = GW.RoadTrip; if (!RT || !RT.hopTo || !cur || cur === to) return false;
    var P = null; PLACES.forEach(function (p) { if (p.map === to) P = p; }); if (!P) return false;
    return RT.hopTo(cur, to, P.card, P.start);
  }
  UI.travel = travel; UI.visited = visited;
  function css() {
    if (document.getElementById('gw-northui-css')) return;
    var s = document.createElement('style'); s.id = 'gw-northui-css';
    s.textContent = '#gw-northui{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:8000;background:linear-gradient(#3a3f4a,#22262e);border:2px solid #c8a040;border-radius:10px;box-shadow:0 0 0 2px #14161a,0 4px 14px rgba(0,0,0,.45);padding:8px 6px;color:#f4ecd8;font:13px Georgia,serif;min-width:178px;max-width:220px}' +
      '#gw-northui h3{margin:0 6px 6px;font-size:14px;color:#f0c860;text-align:center;letter-spacing:1px;border-bottom:1px solid #8a6a2a;padding-bottom:4px}' +
      '#gw-northui button{display:flex;align-items:center;gap:8px;width:100%;min-height:32px;background:none;border:0;color:inherit;font:13px Georgia,serif;padding:4px 8px;border-radius:6px;cursor:pointer;text-align:left}' +
      '#gw-northui button:hover{background:rgba(240,200,96,.12)}#gw-northui button.off{opacity:.45;cursor:default}#gw-northui button.here{color:#f0c860}' +
      '#gw-northui .ic{width:18px;text-align:center;color:#f0c860;font-size:15px}#gw-northui small{opacity:.7;font-size:11px;margin-left:auto}' +
      '#gw-northui .fold{position:absolute;top:-12px;right:-10px;width:26px;height:26px;min-height:0;border-radius:13px;background:#3a3f4a;border:2px solid #c8a040;color:#f0c860;font:14px Georgia;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}' +
      '#gw-northui.folded{min-width:0;padding:6px}#gw-northui.folded .body{display:none}' +
      '@media (max-width:700px){#gw-northui{top:auto;bottom:70px;transform:none}}' + 'body.gw-in-room #gw-northui,body.gw-in-shop #gw-northui,body.gw-journal-open #gw-northui{display:none}';
    document.head.appendChild(s);
  }
  function build() {
    if (el || typeof document === 'undefined' || !document.body) return el;
    css();
    el = document.createElement('div'); el.id = 'gw-northui';
    el.innerHTML = '<button class="fold" title="Fold">\u2013</button><div class="body"><h3>The Road North</h3><div class="list"></div></div>';
    document.body.appendChild(el);
    el.querySelector('.fold').addEventListener('click', function (e) { e.stopPropagation(); folded = !folded; el.classList.toggle('folded', folded); el.querySelector('.fold').textContent = folded ? '\u2605' : '\u2013'; });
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
    var list = el.querySelector('.list'), v = visited(); list.innerHTML = '';
    PLACES.forEach(function (p) {
      var open = p.open ? !!safe(p.open) : true, here = p.map === cur, been = open && v[p.map];
      list.appendChild(row(p.icon, p.name, here ? 'here' : !open ? p.note : been ? 'go' : 'not visited', here ? 'here' : been ? '' : 'off', been && !here ? function () { travel(p.map); } : null));
    });
    var n = safe(function () { return GW.StarMystery.count(); }) || 0, done = !!safe(function () { return GW.StarHome.done(); });
    list.appendChild(row('?', 'The Falling Star', done ? 'solved' : n + ' / 12', '', function () { if (GW.Journal && GW.Journal.openBook) GW.Journal.openBook('north', 'star'); else if (GW.Journal) GW.Journal.open('star'); }));
    var cart = !!safe(function () { return hold().visited(); });
    list.appendChild(row('\u2193', 'Applecross Hill', cart ? 'by goat-cart' : 'the orchard', '', function () { if (GW.RoadTrip && cur) GW.RoadTrip.hopTo(cur, 'Orchard', cart ? 'Hold>Orchard' : 'Mossback>Orchard', 'north'); }));
    list.appendChild(row('\u2302', 'Go home', 'Griffinwood', '', function () { var M = GW[cur]; if (M && M.leave) M.leave(); }));
  }
  UI.show = function (map) { safe(function () { cur = map; visit(map); if (!build()) return; el.style.display = ''; render(); UI._k = key(); }); };
  UI.hide = function (map) { safe(function () { if (map && map !== cur) return; cur = null; if (el) el.style.display = 'none'; }); };
  function key() { return [safe(function () { return GW.StarMystery.count(); }), safe(function () { return hold().admitted(); }), safe(function () { return hold().deepsOpen(); }), safe(function () { return hold().summitOpen(); }), safe(function () { return GW.StarHome.done(); })].join(','); }
  UI.tick = function () { if (!el || el.style.display === 'none') return; var k = key(); if (k !== UI._k) { UI._k = k; safe(render); } };
  UI.current = function () { return cur; };
})();
