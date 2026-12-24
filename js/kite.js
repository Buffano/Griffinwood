/* Griffinwood Village - js/kite.js  (v49)  Your own kite
 * Built at Bristle's loft in Highstring (js/interior-wind.js): a shape, two colours and a tail. Kept in localStorage 'griffinwood-kite-v1'
 * (not cleared by resetting the eggs, like the boat's name). Once the wind is back (GW.East 'wind') it flies over the Windsteps, and from
 * a post on Griffinwood's east dock (egg home-kite).
 *   GW.Kite.get() -> { shape, a, b, tail } | null    GW.Kite.art(spec, f, limp) -> { c, ax, ay } (ay: where the string ties on)
 *   GW.Kite.card(then)  the builder;  GW.Kite.at / hit / tap / info / label  the dock post, for js/buildings.js
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Kite:', e && e.message); return null; } }
  var KEY = 'griffinwood-kite-v1', MEM = null, OUT = 0x2b2140;
  var KT = GW.Kite = { POST: [37.6, 15.17, 9] };
  KT.SHAPES = [['diamond', 'Diamond'], ['fish', 'Fish'], ['moon', 'Moon'], ['teapot', 'Teapot']];
  KT.COLOURS = [['Red', 0xd84a4a], ['Orange', 0xf08a3a], ['Yellow', 0xf4c838], ['Green', 0x5aa85a], ['Teal', 0x3a9a98], ['Blue', 0x4a78d0], ['Purple', 0x8a5ab8], ['Cream', 0xf8ecd0]];
  KT.TAILS = [['bows', 'Bows'], ['streamers', 'Streamers'], ['bells', 'Bells'], ['socks', 'Socks']];
  function good(s) { return s && KT.SHAPES.some(function (q) { return q[0] === s.shape; }) && KT.TAILS.some(function (q) { return q[0] === s.tail; }) && KT.COLOURS[s.a] && KT.COLOURS[s.b]; }
  KT.get = function () { var s = MEM; try { s = JSON.parse(localStorage.getItem(KEY) || 'null') || MEM; } catch (e) { /* private mode */ } return good(s) ? s : null; };
  function save(s) { MEM = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* kept for now */ } }
  function sfx(n) { safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx(n); }); }

  // ------------------------------------------------------------------ drawing it
  var ARTS = {};
  KT.key = function (s, f, limp) { return [s.shape, s.a, s.b, s.tail, f || 0, limp ? 'l' : 'u'].join('-'); };
  KT.art = function (s, f, limp) {
    var k = KT.key(s, f, limp); if (ARTS[k]) return ARTS[k];
    var IA = GW.IslandArt, o = IA.cnv(54, 96), g = o.g, A = KT.COLOURS[s.a][1], B = KT.COLOURS[s.b][1], i, x, y; f = f || 0;
    function R(x0, y0, w, h, c) { IA.R(g, Math.round(x0), Math.round(y0), Math.round(w), Math.round(h), c); }
    function disc(cx, cy, rx, ry, c) { for (var q = -Math.ceil(ry); q <= ry; q++) { var kk = 1 - (q * q) / ((ry + 0.4) * (ry + 0.4)); if (kk <= 0) continue; var w = Math.round(rx * Math.sqrt(kk)); R(cx - w, cy + q, w * 2 + 1, 1, c); } }
    function dk(c) { return IA.mix(c, 0x201838, 0.28); }
    var CX = 27, CY = 20, by = 38;
    if (s.shape === 'diamond') {
      for (y = 3; y <= 38; y++) { var w = y < 16 ? (y - 3) * 1.15 : (38 - y) * 0.68; R(CX - w, y, w, 1, y < 16 ? A : B); R(CX, y, w + 1, 1, y < 16 ? B : A); } R(CX, 3, 1, 36, dk(A)); R(CX - 14, 16, 29, 1, dk(B)); disc(CX - 5, 13, 1, 1, OUT); disc(CX + 5, 13, 1, 1, OUT); R(CX - 3, 20, 7, 1, OUT); R(CX - 4, 19, 1, 1, OUT); R(CX + 4, 19, 1, 1, OUT);
    } else if (s.shape === 'fish') {
      disc(CX, 18, 13, 14, A); for (y = 0; y < 5; y++) for (x = -2; x <= 2; x++) if (Math.abs(x) + y < 5) { disc(CX + x * 5 + (y % 2) * 2, 15 + y * 4, 2, 1, B); } disc(CX, 7, 9, 5, B); disc(CX - 5, 8, 2, 2, 0xffffff); disc(CX + 5, 8, 2, 2, 0xffffff); R(CX - 5, 8, 2, 2, OUT); R(CX + 5, 8, 2, 2, OUT); disc(CX, 13, 2, 1, dk(A));
      [-1, 1].forEach(function (d) { for (i = 0; i < 8; i++) R(CX + d * (13 + i) - (d < 0 ? 0 : 0), 14 + i * 0.4, 1, 8 - i * 0.6, i % 3 ? B : dk(B)); }); for (i = 0; i < 8; i++) R(CX - 3 - i, 31 + i, 7 + i * 2, 1, i % 3 ? B : dk(B));
    } else if (s.shape === 'moon') {
      disc(CX, 20, 16, 17, A); for (y = 3; y < 38; y++) { var q = 1 - Math.pow((y - 16) / 13, 2); if (q > 0) { var w2 = Math.round(12 * Math.sqrt(q)); g.clearRect(CX + 7 - w2 + 4, y, 40, 1); } } for (i = 0; i < 6; i++) disc(CX - 9 + (i % 2) * 3, 12 + i * 4, 1, 1, B); R(CX - 8, 18, 3, 1, OUT); disc(CX + 10, 13, 2, 2, B); R(CX + 10, 9, 1, 9, B); R(CX + 6, 13, 9, 1, B); R(CX - 3, 6, 14, 1, dk(A)); R(CX + 10, 6, 1, 26, dk(B));
    } else {
      disc(CX, 23, 13, 11, A); R(CX - 9, 11, 19, 3, B); disc(CX, 10, 8, 3, B); disc(CX, 6, 2, 2, dk(B)); for (i = 0; i < 9; i++) R(CX - 13 - i, 24 - i * 1.2, 3, 5 - i * 0.3, i > 6 ? B : A); for (i = 0; i < 16; i++) { var an = -1.3 + i * 0.17; R(CX + 13 + Math.cos(an) * 7, 22 + Math.sin(an) * 7, 2, 2, B); } R(CX - 10, 21, 21, 3, B); disc(CX - 4, 28, 1, 1, dk(A)); disc(CX + 4, 28, 1, 1, dk(A)); R(CX - 6, 33, 13, 2, dk(A)); by = 35;
    }
    var T = []; for (i = 0; i < 50; i++) T.push([CX + (limp ? Math.sin(i * 0.12) * 1.5 : Math.sin(i * 0.17 + f * 1.6) * (2 + i * 0.13)), by + i]);
    T.forEach(function (p) { R(p[0], p[1], 1, 1, 0xf4ead0); });
    if (s.tail === 'bows') [8, 19, 30, 41].forEach(function (j, n) { var p = T[j], c = n % 2 ? B : A; for (i = 1; i < 5; i++) { R(p[0] - i, p[1] - i * 0.6, 1, i * 1.3 + 1, c); R(p[0] + i, p[1] - i * 0.6, 1, i * 1.3 + 1, c); } R(p[0], p[1], 1, 2, 0xffffff); });
    if (s.tail === 'streamers') [-3, 0, 3].forEach(function (d, n) { T.forEach(function (p, j) { if (j < 46 - Math.abs(d) * 3) R(p[0] + d * Math.min(1, j / 8) + (limp ? 0 : Math.sin(j * 0.2 + n + f) * 1.5), p[1], 2, 1, [A, B, 0xf8ecd0][(n + (j >> 3)) % 3]); }); });
    if (s.tail === 'bells') [9, 20, 31, 42].forEach(function (j) { var p = T[j]; disc(p[0], p[1], 2, 2, 0xe8bc48); R(p[0] - 3, p[1] + 2, 7, 1, 0xc8932a); R(p[0] - 1, p[1] - 1, 1, 1, 0xfff0b0); R(p[0], p[1] + 3, 1, 1, OUT); });
    if (s.tail === 'socks') [7, 20, 33].forEach(function (j, n) { var p = T[j], c = [0xd84a4a, 0x3a9a98, 0xf4c838][n]; R(p[0] - 1, p[1], 4, 8, c); R(p[0] - 1, p[1] + 6, 7, 3, c); R(p[0] - 1, p[1], 4, 2, 0xffffff); R(p[0] - 1, p[1] + 4, 4, 1, 0xffffff); R(p[0] + 4, p[1] + 6, 2, 3, 0xf8ecd0); });
    IA.outlinePx(o, OUT); return (ARTS[k] = { c: o.c, ax: CX, ay: CY });
  };

  // ------------------------------------------------------------------ the builder
  var el = null;
  function close() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }
  KT.close = close;
  KT.card = function (then) {
    if (typeof document === 'undefined' || !document.body) return false; close();
    var s = Object.assign({ shape: 'diamond', a: 0, b: 2, tail: 'bows' }, KT.get() || {}), btns = [];
    el = document.createElement('div'); el.id = 'gw-kite'; el.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:center;justify-content:center;background:rgba(20,40,50,.5);font-family:Georgia,serif';
    var b = document.createElement('div'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Build a kite');
    b.style.cssText = 'width:min(350px,92vw);max-height:92vh;overflow-y:auto;background:linear-gradient(#eaf4e4,#c8e0d0);border:2px solid #2a666a;border-radius:12px;box-shadow:0 0 0 2px #2b2140,0 8px 24px rgba(0,0,0,.5);padding:10px 12px;color:#1c3a40';
    function txt(t, css) { var d = document.createElement('div'); d.textContent = t; d.style.cssText = css; b.appendChild(d); return d; }
    txt('Your kite', 'font-size:20px;text-align:center;color:#2a666a');
    var c = document.createElement('canvas'); c.width = 54; c.height = 96; c.style.cssText = 'display:block;margin:4px auto;width:108px;height:192px;image-rendering:pixelated;background:linear-gradient(#8ac8e8,#e4f2ea);border-radius:8px;border:1px solid #2a666a'; b.appendChild(c);
    function paint() { var g = c.getContext('2d'); g.clearRect(0, 0, 54, 96); safe(function () { g.drawImage(KT.art(s, 0, false).c, 0, 0); }); btns.forEach(function (q) { var on = s[q.k] === q.v; q.el.setAttribute('aria-pressed', on ? 'true' : 'false'); q.el.style.outline = on ? '3px solid #b8502a' : 'none'; q.el.style.outlineOffset = '-1px'; }); }
    function row(title, k, list, colour) {
      txt(title, 'font-size:14px;font-style:italic;margin:6px 0 3px'); var r = document.createElement('div'); r.style.cssText = 'display:grid;gap:6px;grid-template-columns:repeat(4,1fr)'; b.appendChild(r);
      list.forEach(function (q, i) { var v = colour ? i : q[0], e = document.createElement('button'); e.type = 'button'; e.setAttribute('data-' + k, v); if (colour) { e.setAttribute('aria-label', title + ': ' + q[0]); e.style.background = '#' + ('000000' + q[1].toString(16)).slice(-6); } else { e.textContent = q[1]; e.style.background = '#f8f4e4'; } e.style.minHeight = '44px'; e.style.border = '1px solid #2a666a'; e.style.borderRadius = '8px'; e.style.font = '14px Georgia,serif'; e.style.color = '#1c3a40'; e.style.padding = '2px'; e.style.cursor = 'pointer'; e.addEventListener('click', function () { s[k] = v; sfx('pop'); paint(); }); btns.push({ el: e, k: k, v: v }); r.appendChild(e); });
    }
    row('Shape', 'shape', KT.SHAPES); row('First colour', 'a', KT.COLOURS, true); row('Second colour', 'b', KT.COLOURS, true); row('Tail', 'tail', KT.TAILS);
    var d = document.createElement('button'); d.type = 'button'; d.id = 'gw-kite-done'; d.textContent = 'That one. That is my kite.'; d.style.cssText = 'position:sticky;bottom:0;display:block;width:100%;min-height:46px;margin-top:10px;border-radius:8px;border:2px solid #1c4a50;background:#2a7a78;color:#fff8e4;font:16px Georgia,serif;cursor:pointer';
    d.addEventListener('click', function () { save(s); close(); sfx('door'); if (then) safe(function () { then(s); }); }); b.appendChild(d);
    el.appendChild(b); el.addEventListener('click', function (e) { if (e.target === el) close(); });
    ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(el); paint(); return true;
  };

  // ------------------------------------------------------------------ the post on Griffinwood's east dock
  var S = {};
  KT.flying = function () { return !!(GW.East && GW.East.has('wind') && KT.get()); };
  function base() { var p = KT.POST; return { x: (p[0] - p[1]) * 32, y: (p[0] + p[1]) * 16 - p[2] * 2 }; }
  function away() { return !!(GW.Sail && GW.Sail.current && GW.Sail.current()); }
  KT.refresh = function () {
    safe(function () {
      var sc = root.__gwScene; if (!sc || !sc.add || !GW.IslandArt) return; var on = KT.flying() && !away();
      if (!on) { ['post', 'kite', 'str'].forEach(function (k) { if (S[k]) S[k].setVisible(false); }); return; }
      var IA = GW.IslandArt, p = base(), sp = KT.get(), t = Date.now(), f = Math.floor(t / 320) % 3, key = 'gwk-' + KT.key(sp, f, false), D = (KT.POST[0] + KT.POST[1]) * 10 + 14;
      function crispAdd(k, cv) { if (!sc.textures.exists(k)) { sc.textures.addCanvas(k, cv); safe(function () { sc.textures.get(k).setFilter(root.Phaser.Textures.FilterMode.NEAREST); }); } return k; }
      if (!S.post) {
        var o = IA.cnv(10, 34), i; IA.R(o.g, 3, 2, 4, 30, 0x5a3a20); IA.R(o.g, 3, 2, 1, 30, 0x9a6c44); IA.R(o.g, 2, 6, 6, 3, 0xd84a3a); IA.R(o.g, 2, 0, 6, 3, 0xf4d470); IA.outlinePx(o, OUT); S.post = sc.add.image(p.x, p.y, crispAdd('gwk-post', o.c)).setOrigin(0.5, 32 / 34).setScale(2).setDepth(D);
        var q = IA.cnv(48, 84); for (i = 0; i < 84; i++) { var k = i / 83; IA.R(q.g, Math.round(2 + k * 44 - Math.sin(k * 3.1) * 5), 83 - i, 1, 1, 0xf4ead0); } S.str = sc.add.image(p.x, p.y - 56, crispAdd('gwk-string', q.c)).setOrigin(2 / 48, 1).setScale(2).setDepth(D + 1);
        S.kite = sc.add.image(p.x, p.y, crispAdd(key, KT.art(sp, f, false).c)).setOrigin(27 / 54, 20 / 96).setScale(2).setDepth(D + 900);
      }
      crispAdd(key, KT.art(sp, f, false).c); S.kite.setTexture(key); var sw = Math.sin(t / 1500);
      S.post.setVisible(true); S.str.setVisible(true).setAngle(sw * 2); S.kite.setVisible(true).setPosition(p.x + 90 + sw * 7, p.y - 56 - 148 + Math.round(sw * 4)).setAngle(8 + sw * 5);
    });
  };
  function box() { var p = base(); return { x0: p.x - 24, x1: p.x + 24, y0: p.y - 70, y1: p.y + 8 }; }
  function kbox() { var p = base(); return { x0: p.x + 44, x1: p.x + 136, y0: p.y - 238, y1: p.y - 120 }; }
  function inB(x, y, b) { return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; }
  KT.at = function (x, y) { if (!KT.flying()) return false; KT._k = inB(x, y, kbox()); return KT._k || inB(x, y, box()); };
  KT.hit = function () { var b = KT._k ? kbox() : box(); return { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 }; };
  KT.label = function () { return 'Your kite'; };
  KT.info = { id: 'kite', name: 'Your kite', role: 'Tied to the east dock', activity: 'Pulling gently, toward the east', text: '' };
  KT.tap = function () {
    safe(function () { var sc = root.__gwScene; if (sc && sc.collectEgg) sc.collectEgg('home-kite'); });
    KT.info.text = ['Your very own kite, over your very own village. Everybody on the dock has stopped to look up. A label on the post, in Bristle\'s writing, says: "IT WANTED TO SEE WHERE YOU LIVE."', 'The string hums. The kite leans on the wind, looks down at Griffinwood, and is plainly pleased with the view.'][(S.n = (S.n == null ? -1 : S.n) + 1) % 2]; return false;
  };
  if (typeof setInterval === 'function') setInterval(function () { KT.refresh(); }, 90);
})();
