/* Griffinwood Village - js/home.js (v56)  Bag-Ending: the last house on the Quay, which nobody has lived in for years, and which is yours if you mend it
 * "The place where your bag gets put down at the end of the day."
 * This file: what the house remembers, the six jobs (in any order), the garden, the card everything is asked on, and who comes to tea.
 * Pictures: js/home-art.js. Rooms: js/interior-home.js. The Quay calls GW.Home.onQuay(kit) once and GW.Home.tick(time, dt) while it is on screen.
 * Kept in localStorage 'griffinwood-home-v1', on purpose NOT cleared when the eggs are reset: the house stays yours. (Every job's egg can be
 *   found again by tapping what you mended.) The souvenir shelves read the journal, so they empty and fill again with it.
 * The garden grows by the real date on your device. Nothing in it ever dies: it just waits for you.
 *   GW.Home.mended(k)  all()  mend(k)  job(k)  deco(slot, value)  bed(i)  sow(i, kind)  pick(i)  stage(i)  guest()  _day()  _set(state)
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), H = (GW.Home = {}), KEY = 'griffinwood-home-v1', ST = null, K = null, A = null, V = null;
  function safe(f, d) { try { var v = f(); return v == null ? d : v; } catch (e) { if (root.console) console.warn('Home:', e && e.message); return d; } }
  function sfx(n) { safe(function () { GW.Audio.sfx(n); }); }
  function st() { if (!ST) { ST = safe(function () { return JSON.parse(root.localStorage.getItem(KEY) || 'null'); }, null) || {}; ST.jobs = ST.jobs || {}; ST.deco = ST.deco || {}; ST.beds = ST.beds || []; ST.tea = ST.tea || {}; ST.met = ST.met || {}; } return ST; }
  function save() { try { root.localStorage.setItem(KEY, JSON.stringify(st())); } catch (e) { /* kept for now */ } }
  H.state = st; H.save = save; H._set = function (s) { ST = null; try { if (s) root.localStorage.setItem(KEY, JSON.stringify(s)); else root.localStorage.removeItem(KEY); } catch (e) { /* tests */ } if (!s) { ST = null; } st(); redraw(); };
  H._day = function () { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };       // changes at midnight where you are
  H.JOBS = ['door', 'roof', 'chim', 'win', 'floor', 'lamp'];
  H.mended = function (k) { return !!st().jobs[k]; };
  H.count = function () { return H.JOBS.filter(H.mended).length; };
  H.all = function () { return H.count() === 6; };
  function egg(id) {
    var I = GW.Interior, sc = I && I.isOpen && I.isOpen() && I._lib && I._lib.S && I._lib.S.scene;
    if (sc && sc.findEgg) { sc.findEgg(id); return; }
    if (K && K.S.opts && K.S.opts.onEgg && !(K.S.opts.isFound && K.S.opts.isFound(id))) { sfx('egg'); K.S.opts.onEgg(id); }
  }
  H.egg = egg;
  function sight(id) { safe(function () { GW.Journal.sighted(id); }); }
  H.sight = sight;
  function away(id, on) { safe(function () { GW.North.life.away[id] = !!on; }); }
  var FACE = {};
  H.person = function (id, anim, dir, f) { if (!FACE[id]) { var p = GW.North.life.PEOPLE.filter(function (q) { return q.id === id; })[0]; FACE[id] = GW.RoadTrip.roomPerson(function () { return p.look; }); } return FACE[id](anim || 'idle', dir || 'down', f || 0); };

  // ------------------------------------------------------------------ the card
  var C = null;
  function btn(text, fn, big, sw) { var k = document.createElement('button'); k.type = 'button'; k.style.cssText = 'min-height:48px;min-width:64px;padding:6px 14px;margin:4px;border-radius:9px;font:17px Georgia,serif;cursor:pointer;' + (big ? 'background:#3f7a78;border:2px solid #1b4448;color:#fff' : 'background:#fffaf0;border:1px solid #8a9a90;color:#3a3020'); if (sw) { var q = document.createElement('span'); q.style.cssText = 'display:inline-block;width:18px;height:18px;border-radius:5px;border:1px solid #2b2140;margin-right:8px;vertical-align:-3px;background:' + sw; k.appendChild(q); } k.appendChild(document.createTextNode(text)); k.addEventListener('click', function (e) { e.stopPropagation(); fn(k); }); return k; }
  H.cardOpen = function () { return !!C; };
  H.close = function () { if (!C) return; var c = C; C = null; clearInterval(c.iv); c.to.forEach(clearTimeout); document.removeEventListener('keydown', c.key, true); if (c.el.parentNode) c.el.parentNode.removeChild(c.el); if (c.o.who) away(c.o.who, false); if (c.o.done) c.o.done(); };
  // o: { t: title, line, pic(g, time), tap(x, y), drag(x, y), btns: [[label, fn, big, color]], who: a neighbor who is here (and so not on the Quay), shut: label, done }
  H.card = function (o) {
    H.close(); if (typeof document === 'undefined') return null;
    var d = document.createElement('div'); d.id = 'gw-home'; d.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:' + (o.low ? 'flex-end' : 'center') + ';justify-content:center;background:rgba(20,36,44,' + (o.low ? '.12' : '.55') + ');font-family:Georgia,serif';
    var b = document.createElement('div'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', o.t); b.style.cssText = 'width:min(' + (o.low ? 560 : 400) + 'px,94vw);max-height:' + (o.low ? 46 : 96) + 'vh;overflow-y:auto;box-sizing:border-box;margin-bottom:' + (o.low ? 'max(10px,env(safe-area-inset-bottom))' : '0') + ';background:linear-gradient(#f4faf4,#d8e8dc);border:3px solid #3f7a78;border-radius:14px;box-shadow:0 0 0 2px #2b2140,0 10px 30px rgba(0,0,0,.5);padding:14px;text-align:center;color:#3a3020'; d.appendChild(b);
    var h = document.createElement('div'); h.textContent = o.t; h.style.cssText = 'font-size:22px;color:#1f5a58'; b.appendChild(h);
    var c = document.createElement('canvas'); c.width = 180; c.height = 110; c.style.cssText = 'display:block;width:100%;image-rendering:pixelated;border-radius:8px;border:2px solid #3f6a68;margin:8px 0;touch-action:none;' + (o.pic ? '' : 'display:none'); b.appendChild(c);
    var m = document.createElement('div'); m.setAttribute('aria-live', 'polite'); m.style.cssText = 'font-size:16px;line-height:1.35;min-height:24px;margin:2px 4px 6px'; b.appendChild(m); var r = document.createElement('div'); r.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center'; b.appendChild(r);
    var x = btn(o.shut || 'Maybe later', H.close); x.setAttribute('data-home', 'close'); b.appendChild(x);
    C = { o: o, el: d, c: c, g: c.getContext('2d'), m: m, r: r, x: x, to: [], t0: Date.now() }; C.g.imageSmoothingEnabled = false;
    C.key = function (e) { if (e.key === 'Escape') { e.stopPropagation(); H.close(); } }; document.addEventListener('keydown', C.key, true);
    ['pointerdown', 'pointerup', 'pointermove', 'click', 'touchstart', 'touchend'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    var pos = function (e) { var q = c.getBoundingClientRect(); return [(e.clientX - q.left) / q.width * 180, (e.clientY - q.top) / q.height * 110]; }, down = false;
    c.addEventListener('pointerdown', function (e) { down = true; var p = pos(e); if (C && C.o.tap) C.o.tap(p[0], p[1]); if (C && C.o.drag) C.o.drag(p[0], p[1]); draw(); }); c.addEventListener('pointermove', function (e) { if (!down || !C || !C.o.drag) return; var p = pos(e); C.o.drag(p[0], p[1]); draw(); }); c.addEventListener('pointerup', function () { down = false; }); c.addEventListener('pointerleave', function () { down = false; });
    if (o.who) away(o.who, true); H.say(o.line || ''); H.btns(o.btns || []); document.body.appendChild(d); draw(); C.iv = setInterval(draw, 160); var f = r.querySelector('button') || x; safe(function () { f.focus({ preventScroll: true }); }); return C;
  };
  function draw() { if (!C || !C.o.pic) return; C.g.clearRect(0, 0, 180, 110); safe(function () { C.o.pic(C.g, Date.now() - C.t0); }); }
  H.say = function (t) { if (C) C.m.textContent = t; };
  H.btns = function (L) { if (!C) return; C.r.textContent = ''; L.forEach(function (q) { C.r.appendChild(btn(q[0], q[1], q[2], q[3])); }); };
  function shut(t) { if (C) C.x.textContent = t || 'Lovely'; }
  function later(f, ms) { if (C) C.to.push(setTimeout(f, ms)); }
  H._tap = function (x, y) { if (C && C.o.tap) C.o.tap(x, y); if (C && C.o.drag) C.o.drag(x, y); };

  // ------------------------------------------------------------------ pictures on the card
  function sky(g) { A.R(g, 0, 0, 180, 110, '#9fd0ea'); A.R(g, 0, 78, 180, 32, '#7ab860'); A.R(g, 0, 78, 180, 2, '#a4d880'); A.ell(g, 30, 18, 16, 5, '#ffffff'); A.ell(g, 150, 28, 14, 4, '#ffffff'); }
  function who(g, id, x, y, dir, t) { var F = H.person(id, 'idle', dir || 'down', Math.floor((t || 0) / 500) % 3); if (F) g.drawImage(F.c, x - F.ax, y - F.ay); }
  function boards(g, x, y, w, h) { for (var j = 0; j < h; j += 6) { A.R(g, x, y + j, w, 6, j % 12 ? '#b4865a' : '#c0946a'); A.R(g, x, y + j, w, 1, '#8a6240'); } }

  // ------------------------------------------------------------------ the six jobs
  var J = {};
  var NOTE = '"GONE TO SEE THE WORLD. Whoever mends it may keep it. Please be nice to the chair. Yours, Ned and Perpetua Gannet."';
  J.door = { t: 'The Front Door', todo: 'The front door is stuck. Something is leaning on it.', did: 'The front door opens. Mortimer has stopped leaning on it.', egg: 'who-is-asking', play: function () {
    var step = 0, lean = 0, Q = [
      ['You push. It does not open. From the other side of the door comes one long, slow creak. It sounds like: "Who\u2019s asking?"', [['Me', '"Hm," goes the creak. That is a good answer. It is hard to argue with.'], ['A friend', '"Hm." A shorter creak. It has heard that one before. But it liked it.'], ['Nobody much', '"Hm." The creak goes up at the end. It does not believe that for a moment.']]],
      ['A small green bit of something bulges through the gap. Creak. "What do you want?"', [['To mend the house', 'There is a silence. Then something that might have been a sniff.'], ['To come in, please', 'Creak, creak! That is two. Two might be good. It liked the please.'], ['A sit down', 'There is a very sudden silence. "...A SIT DOWN?"']]],
      ['A long pause. Then, ever so quietly, a creak you can barely hear. "Would you be... staying?"', [['I think so', 'Creak, creak.'], ['Try and stop me', 'Creak, creak! Creak!'], ['If you\u2019ll have me', 'Creak, creak. That is a yes. Two is definitely yes.']]]];
    function ask() { H.say(Q[step][0]); H.btns(Q[step][1].map(function (q) { return [q[0], function () { step++; lean++; sfx('door'); H.say(q[1]); H.btns([[step < 3 ? 'Go on...' : 'Try the door', step < 3 ? ask : function () { H.say('Something shuffles backward, on four small feet. The door swings open. There, in the hall, trying to look as if he had always been standing just there, is an armchair. The label underneath says MORTIMER.'); H.btns([]); lean = 9; shut('How do you do'); finish('door'); }, 1]]); }]; })); }
    H.card({ t: J.door.t, pic: function (g, t) {
      A.R(g, 0, 0, 180, 110, '#aca29a'); for (var i = 0; i < 110; i += 9) A.R(g, 0, i, 180, 1, '#8e8480'); A.R(g, 54, 6, 72, 100, '#e8dcc4');
      if (lean < 9) { A.R(g, 60, 12, 60, 94, '#2a2230'); var gap = 6 + lean * 5; g.drawImage(A.mortimer('mustard', Math.floor(t / 900) % 2), 78 + Math.round(Math.sin(t / 700)), 45); A.R(g, 60, 12, 60 - gap, 94, '#b0a490'); for (i = 0; i < 5; i++) A.R(g, 60 + i * 11, 12, 1, 94, '#8c8074'); A.R(g, 112 - gap, 58, 4, 4, '#f0c24c'); }
      else { A.R(g, 60, 12, 60, 94, '#6a4a3a'); boards(g, 60, 86, 60, 20); g.drawImage(A.mortimer('mustard', Math.floor(t / 900) % 2), 59, 40); }
      A.R(g, 0, 104, 180, 6, '#6a5e54'); } }); ask();
  } };
  J.roof = { t: 'The Roof', todo: function () { var n = st().tiles || 0; return n < 3 ? 'Three tiles have slid off the roof. The ducks are using them as plates.' : 'You have all three tiles. Corwin is bringing his ladder.'; }, did: 'The roof is mended. The ducks have a saucer each, and will not hear a word against you.', egg: 'duck-plates', play: function () {
    if ((st().tiles || 0) < 3) { H.card({ t: J.roof.t, line: 'Three tiles are missing, and it is a duck who has them. It is three ducks, in fact. They are sitting on the grass outside, having lunch off the roof. Perhaps they would swap?', shut: 'I\u2019ll have a word with them', pic: function (g, t) { sky(g); for (var i = 0; i < 3; i++) g.drawImage(A.duck(Math.floor(t / 400 + i) % 2, i < (st().tiles || 0) ? 1 : 'tile'), 20 + i * 52, 70 - (i % 2) * 5); } }); return; }
    var done = [0, 0, 0], AT = [[52, 44], [96, 30], [120, 62]];
    function put(i) { if (done[i] || !C) return; done[i] = 1; sfx('click'); var n = done[0] + done[1] + done[2]; H.say(['', '"Lovely," says Corwin, from the ladder. "That one went in like a fish into a bucket."', '"One more," says Corwin. He is holding the ladder with one hand, and his hat with the other.', ''][n]); btns(); if (n === 3) { H.say('"There!" says Corwin. "That\u2019ll keep the sky out." The ducks look up from their new saucers, and applaud. Well. They flap.'); shut('Watertight'); H.btns([]); finish('roof'); } }
    function btns() { H.btns(AT.map(function (q, i) { return done[i] ? null : ['Fit tile ' + (i + 1), function () { put(i); }]; }).filter(Boolean)); }
    H.card({ t: J.roof.t, who: 'corwin', line: '"I\u2019ve got the ladder," says Corwin Tupper. "You\u2019ve got the tiles. Pop one in each hole, and don\u2019t look down. I never do. It\u2019s why I\u2019ve a boat."', pic: function (g, t) {
      A.R(g, 0, 0, 180, 110, '#9fd0ea'); for (var y = 14, r = 0; y < 100; y += 9, r++) for (var x = -8 + (r % 2) * 8; x < 150; x += 16) { A.R(g, x, y, 15, 8, ['#566790', '#5e7098', '#4e5e86'][(r * 3 + (x >> 4) + 9) % 3]); A.R(g, x, y, 15, 1, '#7b8db6'); }
      AT.forEach(function (q, i) { if (done[i]) { A.R(g, q[0], q[1], 15, 8, '#6c7fae'); A.R(g, q[0], q[1], 15, 1, '#a6b6d8'); } else { A.R(g, q[0], q[1], 15, 8, '#2a2230'); if (Math.floor(t / 400) % 2) A.R(g, q[0] + 5, q[1] + 3, 5, 2, '#f0c24c'); } });
      A.R(g, 152, 20, 3, 90, '#a87444'); A.R(g, 170, 20, 3, 90, '#a87444'); for (y = 26; y < 110; y += 10) A.R(g, 152, y, 20, 2, '#d8ac6c'); who(g, 'corwin', 163, 84, 'left', t); },
      tap: function (x, y) { AT.forEach(function (q, i) { if (x > q[0] - 9 && x < q[0] + 24 && y > q[1] - 9 && y < q[1] + 17) put(i); }); } }); btns();
  } };
  J.chim = { t: 'The Chimney', todo: 'A jackdaw has built a nest on the chimney, out of sticks and teaspoons.', did: 'The chimney smokes. The jackdaw has a biscuit tin of her own, with a lid.', egg: 'too-many-teaspoons', play: function () {
    var got = 0, home = false;
    function L() { return [['A shiny button', function () { got++; sfx('click'); H.say('She takes the button. She puts it with the teaspoons. She looks at you, to see if there are any more buttons. She has not moved at all.'); H.btns(L()); }], ['A nice bit of fish', function () { got++; sfx('click'); H.say('She eats the fish. She thanks you, in Jackdaw. She sits back down on the teaspoons. "Lovely manners," says Dunstan. "Still there, though."'); H.btns(L()); }], ['A biscuit tin with a lid', function () { home = true; sfx('door'); H.say('She looks at the tin. She lifts the lid. She puts it down. She lifts it again. It goes CLINK. She moves all forty-one teaspoons in before you have got down the ladder. "Never seen her so happy," says Dunstan. "It\u2019s the lid."'); H.btns([]); shut('Clink'); finish('chim'); }]]; }
    H.card({ t: J.chim.t, who: 'dunstan', line: 'There are forty-one teaspoons up here, and a jackdaw sitting on them. "She won\u2019t shift for shouting," says Dunstan Kettering, who has brought a brush. "Would you? You\u2019d want something better." What will you offer her?', btns: L(), pic: function (g, t) {
      A.R(g, 0, 0, 180, 110, '#b8c8ea'); A.R(g, 0, 92, 180, 18, '#566790'); A.R(g, 66, 44, 46, 60, '#a8a3a8'); for (var i = 0; i < 6; i++) { A.R(g, 66, 44 + i * 10, 46, 1, '#817c86'); A.R(g, 74 + (i % 2) * 12, 44 + i * 10, 1, 10, '#817c86'); } A.R(g, 62, 40, 54, 6, '#cfc9c8');
      if (!home) { for (i = 0; i < 40; i++) A.R(g, 58 + (i * 17) % 60, 30 + (i * 7) % 11, 9, 2, i % 5 === 0 ? '#e8ecf4' : i % 2 ? '#8f5d36' : '#6b4126'); g.drawImage(A.jackdaw(Math.floor(t / 600) % 2), 78, 14); } else { for (i = 0; i < 5; i++) A.ell(g, 90 + Math.sin(t / 500 + i) * 6 + i * 3, 34 - i * 8, 5 + i, 4 + i * 0.6, '#eef2fa'); A.R(g, 124, 78, 34, 16, '#d6453d'); A.R(g, 122, 74, 38, 5, '#f0a030'); g.drawImage(A.jackdaw(Math.floor(t / 600) % 2 ? 2 : 0), 130, 56); }
      who(g, 'dunstan', 34, 96, 'right', t); } });
  } };
  J.win = { t: 'The Windows', todo: 'The windows are so salty that somebody has written HELLO on one.', did: 'The windows are clean. You can see all the way to the other side of the river.', egg: 'hello-window', play: function () {
    var W = 20, Hh = 12, grime = [], n = W * Hh, over = false, FONT = { H: ['101', '101', '111', '101', '101'], E: ['111', '100', '110', '100', '111'], L: ['100', '100', '100', '100', '111'], O: ['111', '101', '101', '101', '111'] }; for (var i = 0; i < n; i++) grime.push(1);
    'HELLO'.split('').forEach(function (ch, k) { FONT[ch].forEach(function (row, j) { for (var q = 0; q < 3; q++) if (row[q] === '1') grime[(j + 3) * W + 1 + k * 4 - (k > 9 ? 1 : 0) + q] = 0; }); });
    function wipe(x, y, r) { if (over || !C) return; var cx = (x - 10) / 8, cy = (y - 7) / 8; for (var j = 0; j < Hh; j++) for (var q = 0; q < W; q++) if (Math.hypot(q + 0.5 - cx, j + 0.5 - cy) < (r || 2)) grime[j * W + q] = 0; if (grime.filter(Boolean).length < n * 0.12) end(); }
    function end() { if (over) return; over = true; for (var i = 0; i < n; i++) grime[i] = 0; sfx('egg'); H.say('And there is the river, and the boats, and the far bank with the sun on it. Elsie steps back to look. Then she breathes on one corner, and writes, very small, "HELLO" back.'); H.btns([]); shut('What a view'); finish('win'); }
    H.card({ t: J.win.t, who: 'elsie', line: '"Eleven years of salt, that is," says Elsie Bilberry, and hands you a cloth. "Somebody\u2019s written on it, look. From the INSIDE." Rub the window clean.', btns: [['Give it a good wipe', function () { for (var k = 0; k < 5; k++) wipe(16 + ((k * 53 + grime.filter(Boolean).length * 7) % 150), 20 + (k * 31) % 80, 4); if (!over && grime.filter(Boolean).length < n * 0.4) end(); }]], drag: function (x, y) { wipe(x, y); }, pic: function (g, t) {
      A.R(g, 0, 0, 180, 110, '#ece0c4'); A.R(g, 10, 7, 160, 96, '#a8d8f0'); A.R(g, 10, 48, 160, 34, '#4c8ec4'); for (var i = 0; i < 12; i++) A.R(g, 14 + (i * 37 + Math.floor(t / 300)) % 146, 52 + (i * 11) % 28, 9, 1, '#bfe4f2'); A.R(g, 10, 82, 160, 21, '#7ab860'); A.R(g, 10, 42, 160, 6, '#5a9a58'); A.R(g, 104, 62, 26, 5, '#b94a3a'); A.R(g, 116, 38, 2, 24, '#8f5d36'); for (i = 0; i < 20; i++) A.R(g, 119, 40 + i, 14 - Math.abs(i - 12) * 0.9, 1, '#fff6e0'); A.ell(g, 40, 22, 14, 5, '#ffffff');
      for (var j = 0; j < Hh; j++) for (var q = 0; q < W; q++) if (grime[j * W + q]) A.R(g, 10 + q * 8, 7 + j * 8, 8, 8, (q * 7 + j * 5) % 3 ? '#dfe4e6' : '#d9dfe2'); if (over) { A.R(g, 88, 7, 4, 96, '#ffffff'); A.R(g, 10, 53, 160, 3, '#ffffff'); } if (over) who(g, 'elsie', 160, 102, 'left', t); } });
  } };
  J.floor = { t: 'The Floorboards', todo: 'The floorboards have come loose, right out to the front step.', did: 'The floor is solid, except for one board that sings.', egg: 'squeaky-tune', play: function () {
    var sing = 3, nail = [0, 0, 0, 0, 0, 0], hit = -1, tn = 0, NOTES = ['Squeak-a-deek!', 'Squeak-a-deek-a-dee!', 'Squeak-a-deek-a-dee, DAH!'];
    function step(i) { if (!C) return; hit = i; if (i === sing) { sfx('whistle'); H.say('"' + NOTES[tn++ % 3] + '" goes the board. Hollis stops, with the hammer in the air. "Don\u2019t you dare nail that one," he says.'); return; } if (nail[i]) { H.say('Solid as a rock.'); return; } nail[i] = 1; sfx('click'); var k = nail.reduce(function (a, b) { return a + b; }, 0); H.say(['', 'BANG. That one is not going anywhere.', 'BANG. "Good," says Hollis. "Next."', 'BANG. Hollis has a nail behind each ear.', 'BANG. One more loose one.', ''][k]);
      if (k === 5) { H.say('Five boards nailed down flat, and one left just as it was. Hollis walks across the lot of them. Tramp, tramp, tramp, squeak-a-deek-a-dee, tramp. "That," he says, "is a floor."'); H.btns([]); shut('Squeak-a-deek'); finish('floor'); } }
    H.card({ t: J.floor.t, who: 'hollis', line: '"Loose, the lot of them," says Hollis Brake, with a bag of nails. "Tap each one and listen. If it rattles, bang it down. And mind your thumb." You climb in through the window, because of whoever is leaning on the door.', btns: [0, 1, 2, 3, 4, 5].map(function (i) { return ['Board ' + (i + 1), function () { step(i); }]; }), tap: function (x, y) { if (y > 34) step(Math.max(0, Math.min(5, Math.floor((x - 6) / 28)))); }, pic: function (g, t) {
      A.R(g, 0, 0, 180, 110, '#5a4030'); A.R(g, 0, 0, 180, 30, '#dcd4c8'); A.R(g, 0, 28, 180, 4, '#946434'); for (var i = 0; i < 6; i++) { var up = nail[i] ? 0 : (hit === i ? 3 : 1 + (i % 2)); A.R(g, 6 + i * 28, 36 - up, 26, 70, i === sing ? '#d8b070' : nail[i] ? '#b4865a' : '#c0a484'); A.R(g, 6 + i * 28, 36 - up, 26, 2, '#e8cc9c'); if (nail[i]) { [40, 100].forEach(function (y) { A.R(g, 10 + i * 28, y, 2, 2, '#4a4a58'); A.R(g, 26 + i * 28, y, 2, 2, '#4a4a58'); }); } if (i === sing && hit === i) { A.R(g, 18 + i * 28, 20 - (t / 200) % 8, 2, 8, '#2b2140'); A.ell(g, 17 + i * 28, 28 - (t / 200) % 8, 2, 2, '#2b2140'); } } who(g, 'hollis', 160, 40, 'left', t); } });
  } };
  J.lamp = { t: 'The Lamp in the Top Window', todo: 'There is a lamp in the little glass room on the roof. It has not been lit for years.', did: 'There is a light in the top window. You can see it from the river.', egg: 'somebody-home', play: function () {
    var at = 0, W = ['oil', 'wick', 'match'], BAD = { match: '"There\u2019s nothing to LIGHT yet!" says Ottilie. "It\u2019s just a jar!"', wick: '"It\u2019s dry," says Ottilie. "I\u2019d be dry too. Give it a drink first."', oil: '"It\u2019s full! It\u2019s FULL!" says Ottilie, holding out her hat in case.' };
    function go(k) { if (W[at] === k) { at++; sfx(at === 3 ? 'egg' : 'click'); if (at === 3) { H.say('It pops, and it sulks, and then it opens like a flower. The whole glass room goes gold. Far out on the dark side of the river, a boat you cannot see rings its bell, twice. "They think somebody lives here!" says Ottilie. Then she looks at you. "Oh," she says. "They do."'); H.btns([]); shut('Somebody does'); finish('lamp'); } else H.say(at === 1 ? 'Glug, glug, glug. "It says THANK YOU," says Ottilie. "I can tell."' : 'The new wick goes in, nice and straight. Ottilie has stopped breathing, in case it helps.'); } else H.say(BAD[k]); }
    H.card({ t: J.lamp.t, who: 'ottilie', line: 'Ottilie Nettle has got up here first. Nobody knows how. "I\u2019ve ALWAYS wanted to see it lit," she says. "Since I was SMALL." You have oil, a wick and a match. What goes first?', btns: [['The match', function () { go('match'); }], ['The oil', function () { go('oil'); }], ['The wick', function () { go('wick'); }]], pic: function (g, t) {
      var L = at === 3; A.R(g, 0, 0, 180, 110, L ? '#6a4a5a' : '#2a3050'); for (var i = 0; i < 26; i++) A.R(g, (i * 47) % 180, (i * 29) % 58, 1, 1, '#ffffff'); A.R(g, 0, 60, 180, 20, '#1f3a5a'); if (L) { A.R(g, 30, 58, 12, 3, '#8f5d36'); A.R(g, 35, 48, 1, 10, '#c89a5a'); A.R(g, 36, 49, 6, 5, '#fff6e0'); } for (i = 0; i < 4; i++) A.R(g, 20 + i * 45, 0, 5, 86, '#ece0c4'); boards(g, 0, 84, 180, 26);
      if (L) for (i = 5; i > 0; i--) { g.globalAlpha = 0.14; A.ell(g, 90, 52, 10 + i * 13 + Math.sin(t / 300) * 2, 8 + i * 9, '#ffd87a'); g.globalAlpha = 1; } A.R(g, 76, 78, 28, 8, '#b07a2a'); A.R(g, 80, 74, 20, 4, '#e8b84a'); A.R(g, 81, 40, 18, 34, L ? '#ffe9a8' : '#8ab0c8'); if (at > 0) A.R(g, 82, 66, 16, 8, '#e0a030'); if (at > 1) A.R(g, 89, 56, 2, 12, '#fff6e0'); if (L) { A.ell(g, 90, 52, 3, 6 + Math.sin(t / 120), '#ffffff'); } A.R(g, 79, 36, 22, 4, '#b07a2a'); A.R(g, 86, 31, 8, 5, '#e8b84a'); who(g, 'ottilie', 128, 98, 'left', t); } });
  } };
  H.J = J;
  H.job = function (k) { A = GW.HomeArt; if (H.mended(k)) { egg(J[k].egg); say(k, J[k].did); return; } J[k].play(); };
  function finish(k) { var s = st(); if (s.jobs[k]) return; s.jobs[k] = 1; save(); egg(J[k].egg); redraw(); if (H.all()) later2(deed, 300); }
  var W2 = 0; function later2(f) { W2 = 1; H._deed = f; }                // the last job done: what happens when you close the card
  function deed() {
    W2 = 0; sfx('fanfare'); egg('bag-ending');
    H.card({ t: 'Bag-Ending', shut: 'Home', line: 'That is all six. While you were busy with the last of it, the whole Quay came round with paint. Somebody has put a name over the door. It says BAG-ENDING. "On account of it\u2019s where your bag gets put down," says Maudie, "at the end of the day." The note on the sign says whoever mends it may keep it. You have, so it is.', pic: function (g, t) { sky(g); var P = A.house(look()); var hw = P.c.width * 104 / P.c.height; g.drawImage(P.c, 46, 4, hw, 104); for (var i = 0; i < 4; i++) A.ell(g, 46 + hw * 0.78 + i * 4 + Math.sin(t / 600 + i) * 2, 16 - i * 5, 3 + i, 2 + i * 0.7, '#ffffff'); g.drawImage(A.duck(Math.floor(t / 400) % 2, 1), 8, 86); g.drawImage(A.mortimer(H.deco('cushion'), Math.floor(t / 1000) % 2), 112, 46); } });
  }
  H.tryDeed = function () { if (W2 && !C && H._deed) H._deed(); };

  // ------------------------------------------------------------------ the sign outside
  H.sign = function () {
    A = GW.HomeArt;
    if (H.all()) { egg('bag-ending'); H.card({ t: 'Bag-Ending', shut: 'Home', line: 'The place where your bag gets put down at the end of the day. Underneath, in chalk: "ALSO MORTIMER\u2019S."', btns: [['Go in', function () { H.close(); H.enter(); }, 1]] }); return; }
    H.card({ t: 'The Last House on the Quay', line: 'It has been empty for years. There is a note: ' + NOTE + ' ' + H.count() + ' of 6 jobs done.', btns: H.JOBS.filter(function (k) { return !H.mended(k); }).map(function (k) { return [J[k].t, function () { H.job(k); }]; }) });
  };
  H.enter = function () {
    if (H.all()) { if (!H.found(J.door.egg)) egg(J.door.egg); safe(function () { GW.Interior.go('home-parlor'); }); return true; }
    if (!H.mended('door')) { H.job('door'); return false; }
    say('door', 'Mortimer is in the doorway. One creak. One creak means no. He would like the ' + H.JOBS.filter(function (k) { return !H.mended(k); }).map(function (k) { return { roof: 'roof', chim: 'chimney', win: 'windows', floor: 'floor', lamp: 'lamp' }[k]; }).join(', ').replace(/, ([^,]*)$/, ' and the $1') + ' done first. He has only just got comfortable.'); return false;
  };

  // ------------------------------------------------------------------ decorating (the pictures are in js/interior-home.js)
  H.DECO = { 'parlor.wall': 'butter', 'parlor.floor': 'honey', 'parlor.rug': 'red', 'parlor.curtain': 'sea', 'bed.wall': 'stars', 'bed.floor': 'honey', 'bed.rug': 'blue', 'bed.curtain': 'cream', 'bed.spread': 'patch', cushion: 'mustard', door: 'sea' };
  H.deco = function (slot, v) { if (v === undefined) return st().deco[slot] || H.DECO[slot]; st().deco[slot] = v; save(); if (slot === 'door') redraw(); return v; };

  // ------------------------------------------------------------------ the garden: eight beds, and nothing ever dies
  function found(id) { return safe(function () { return JSON.parse(root.localStorage.getItem('griffinwood-eggs-v1') || '[]').indexOf(id) >= 0; }, false); }
  H.found = found;
  function march(k) { return !!(GW.March && GW.March.has(k)); }
  var met = function (id) { return safe(function () { return GW.Guests.can().indexOf(id) >= 0; }, false); };
  H.SEEDS = {
    radish: { n: 'Radishes', from: 'Hollis Brake', say: 'Four radishes, very pleased with themselves.' },
    sunflower: { n: 'A sunflower', from: 'Hattie Brake', say: 'A sunflower. It turns round to see who is picking it.' },
    seapink: { n: 'Sea pinks', from: 'Maudie Marl', say: 'Sea pinks. They smell of salt, and a little bit of Maudie.' },
    moonbell: { n: 'Moonbells', from: 'Elder Morel', ok: function () { return met('morel'); }, say: 'Moonbells. They ring, but only if you are not listening.' },
    rainlily: { n: 'A rain lily', from: 'Mabel Gamp', ok: function () { return met('mabel'); }, say: 'A rain lily. It has its own weather. It drips on your shoe.' },
    cloudpuff: { n: 'Cloud puffs', from: 'Mizzle', ok: function () { return met('mizzle'); }, say: 'Cloud puffs. You have to hold on to them, or they go home.' },
    lanternfruit: { n: 'Lantern fruit', from: 'Wick, in Lanternfall', ok: function () { return march('lanternfall') || march('flame'); }, say: 'Lantern fruit. They glow. They taste of orange, and of staying up late.' },
    shyfern: { n: 'A shy fern', from: 'the Tall Garden', ok: function () { return march('bigmorrow'); }, say: 'A shy fern. It lets you take one frond, and then hides behind the rest.' },
    dragontulip: { n: 'A dragon tulip', from: 'Mother Moss', ok: function () { return march('home'); }, say: 'A dragon tulip. It sneezes, and there is a very small flame.' }
  };
  H.seeds = function () { return Object.keys(H.SEEDS).filter(function (k) { return !H.SEEDS[k].ok || H.SEEDS[k].ok(); }); };
  H.bed = function (i) { return st().beds[i] || null; };
  H.stage = function (i) { var b = H.bed(i); return b ? Math.max(0, Math.min(3, H._day() - b.d)) : -1; };       // a day to come up, a day for leaves, a day to flower. A clock put back just waits.
  H.sow = function (i, kind) { st().beds[i] = { s: kind, d: H._day() }; save(); plants(); };
  H.pick = function (i) { var b = H.bed(i); if (!b || H.stage(i) < 3) return null; b.d = H._day() - 1; st().jar = b.s; save(); plants(); return b.s; };
  var THANKS = { maudie: ['Maudie Marl', '"For me?" says Maudie. "Well. I shall have to find a vase. I shall have to find out if I HAVE a vase."'], elsie: ['Elsie Bilberry', 'Elsie puts it in the washtub, with great ceremony. HMS Not Sinking has never looked so grand.'], corwin: ['Corwin Tupper', '"I\u2019ve never caught one of those," says Corwin. He holds his hands apart, to show how big he is going to say it was.'], dunstan: ['Dunstan Kettering', 'Dunstan pins it to his coat. That night all six lamps have a petal each.'], ottilie: ['Ottilie Nettle', '"I\u2019m going to keep it FOR EVER," says Ottilie, and then, a bit later, "Can I eat it?"'], hattie: ['Hattie Brake', 'Hattie gives it to Houdini to smell. It is not there any more. Houdini looks at the sky.'] };
  H.garden = function (i) {
    A = GW.HomeArt; var b = H.bed(i), s = H.stage(i), S = b && H.SEEDS[b.s];
    function pic(k, n) { return function (g, t) { sky(g); g.drawImage(A.bed(), 52, 62, 75, 50); if (k) g.drawImage(A.plant(k, n == null ? H.stage(i) : n), 62 + Math.round(Math.sin(t / 700)), 0, 55, 74); }; }
    if (!b) { H.card({ t: 'An Empty Bed', shut: 'Maybe later', line: 'Good dark soil, with one worm in it, who waves. What would you like to grow? It takes about three days. Real ones.', btns: H.seeds().map(function (k) { return [H.SEEDS[k].n, function () { H.sow(i, k); sfx('click'); H.card({ t: H.SEEDS[k].n, shut: 'Good night, seeds', pic: pic(k, 0), line: 'The packet says: "With love from ' + H.SEEDS[k].from + '." You pat the soil down. Nothing happens. That is how you know it is working. Come back tomorrow.' }); }]; }) }); return; }
    if (s === 0) { H.card({ t: S.n, pic: pic(b.s), shut: 'I can wait', line: 'Planted today. If you put your ear to the soil you can hear somebody very small getting ready.', btns: [] }); return; }
    if (s < 3) { egg('first-sprout'); H.card({ t: S.n, pic: pic(b.s), shut: 'Keep it up', line: s === 1 ? 'It is up! One green nose, and two green elbows. It has never seen a day before. It seems to like this one.' : 'All leaves, and very busy. One more night, by the look of it. You could go away for a year, and it would wait for you.', btns: [] }); return; }
    H.card({ t: S.n, pic: pic(b.s), line: S.say + ' Who is it for?', btns: [['For my own table', function () { H.pick(i); egg('pick-of-the-bunch'); sfx('click'); H.card({ t: S.n, shut: 'Very nice too', line: 'You put it in the jar on the parlor table. It looks round the room, and approves. There will be more in a couple of days.' }); }, 1]].concat(['maudie', 'elsie', 'corwin', 'dunstan', 'ottilie', 'hattie'].map(function (w) { return ['For ' + THANKS[w][0].split(' ')[0], function () { var jar = st().jar; H.pick(i); st().jar = jar; st().given = (st().given || 0) + 1; save(); egg('pick-of-the-bunch'); egg('for-next-door'); sfx('egg'); H.card({ t: THANKS[w][0], who: w, shut: 'You\u2019re welcome', line: THANKS[w][1], pic: function (g, t) { sky(g); who(g, w, 76, 96, 'down', t); g.drawImage(A.plant(b.s, 3), 92, 50); } }); }]; })).concat([['Plant something else', function () { st().beds[i] = null; save(); plants(); H.garden(i); }]]) });
  };

  // ------------------------------------------------------------------ who comes to tea: one a day, and only people you have met
  var BIS = H.BISCUITS = { ginger: ['Ginger snaps', '#c07a34'], short: ['Shortbread', '#f0d890'], jam: ['Jam rings', '#d6453d'], seaweed: ['Seaweed crackers', '#4a7a5a'] };
  function far(id, dir) { return function (anim, d, f) { return GW.Guests.frame(id, anim === 'walk' ? 'walk' : 'idle', dir || 'down', f); }; }
  function near(id) { return function (anim, d, f) { return H.person(id, anim, d, f); }; }
  H.TEA = [
    { id: 'maudie', n: 'Maudie Marl', at: near('maudie'), like: 'ginger', hint: '"Something with a bit of a snap to it, dear. Like a good knot."', tell: ['"I mended nets with Perpetua Gannet for twenty years," says Maudie. "She always said she\u2019d go and see the edge of the map. I said, Perpetua, the edge of the map is where they ran out of paper. She said, well then, somebody ought to take them some more."', '"This house was so quiet," says Maudie. "I used to say good night to it anyway. It seemed rude not to."'], gift: 'a very small net, for catching thoughts' },
    { id: 'corwin', n: 'Corwin Tupper', at: near('corwin'), like: 'seaweed', hint: '"I\u2019d not say no to something that tastes of the river."', tell: ['"I once had a fish come to tea," says Corwin. "Lovely fellow. Ate nothing. Left early." He looks into his cup. "I may have been in the boat at the time."', '"See your lamp from the water now, I can. I used to steer by the church. Now I steer by you."'], gift: 'a boot, "but a LOVELY boot"' },
    { id: 'elsie', n: 'Elsie Bilberry', at: near('elsie'), like: 'jam', hint: '"Anything, love. So long as there\u2019s a hole in the middle. I like to know where I am."', tell: ['"I found that sock," says Elsie. She lets it sink in. "It was IN THE OTHER SOCK."', '"You keep a nice clean window," says Elsie, who has been trying not to look at it. She has been looking at it. She is so proud.'], gift: 'one sock' },
    { id: 'dunstan', n: 'Dunstan Kettering', at: near('dunstan'), like: 'short', hint: '"Something plain and buttery. I get all the excitement I need from geese."', tell: ['"There were six lamps on this Quay," says Dunstan. "Now there are seven. I count yours last. It\u2019s like a full stop." He goes a bit pink. "A nice one."', '"The moths have asked about you," says Dunstan. "I said you were all right."'], gift: 'a candle end, "with plenty of evening left in it"' },
    { id: 'ottilie', n: 'Ottilie Nettle', at: near('ottilie'), like: 'jam', hint: '"RED ones."', tell: ['"I\u2019ve decided I\u2019m going to live here when I\u2019m big," says Ottilie. "You can stay. Mortimer said."', '"I put this house on my map," says Ottilie. "It used to say EMPTY. I crossed it out. Now it says BISCUITS."'], gift: 'a map of your own parlor, with HERE BE MORTIMER on it' },
    { id: 'paprika', n: 'Paprika', far: 1, at: far('paprika'), like: 'ginger', hint: '"Whatever\u2019s the same color as me!"', tell: ['"You\u2019ve no washing up in here!" says Paprika. "No, listen, I mean UP. You\u2019ve all this ceiling, just sitting there."', '"I came down on the evening wind," says Paprika. "I missed the first time. Your neighbor\u2019s very nice."'], gift: 'a very good peg' },
    { id: 'tuppence', n: 'Tuppence Delve', far: 1, at: far('tuppence'), like: 'short', hint: '"Something I can dunk, dear. It mustn\u2019t give up halfway."', tell: ['"Now THIS is a proper chair," says Tuppence to Mortimer. Creak, creak, goes Mortimer. Nobody has ever called him proper before.', '"I\u2019ve brought my own cup," says Tuppence. "It\u2019s not that I don\u2019t trust you, dear. It\u2019s that it likes an outing."'], gift: 'a spare cup, in case of somebody extra' },
    { id: 'hamm', n: 'Hamm Stonebuckle', far: 1, at: far('hamm'), like: 'short', hint: '"Something solid. Good corners. You could build with it."', tell: ['Hamm knocks on your wall with one knuckle. He listens. He knocks again. "Hmph," he says. "Somebody loved this house." He has another biscuit. "Then somebody else did. You can hear the join."', '"Dorrit would say it wants a gate," says Hamm. "She\u2019d be wrong. It wants a BIG gate."'], gift: 'a perfectly square stone' },
    { id: 'morel', n: 'Elder Morel', far: 1, at: far('morel'), like: 'seaweed', hint: '"...Something... damp."', tell: ['"...What... a..." says Elder Morel. You finish your tea. You make some more. You drink that. "...lovely... kettle," he says.', 'Elder Morel says nothing at all, for the whole of tea. It is one of the best talks you have ever had.'], gift: 'a small round spot of moss, "...for... later"' },
    { id: 'mabel', n: 'Mabel Gamp', far: 1, at: far('mabel'), like: 'ginger', hint: '"Something dry. I\u2019m begging you."', tell: ['"It isn\u2019t raining IN here," says Mabel. She looks up at the ceiling for some time. "And you just... live like this?"', '"I made you an umbrella stand," says Mabel. "I left it outside. It\u2019s full of rain. That\u2019s how you know it\u2019s one of mine."'], gift: 'an umbrella for an egg cup' },
    { id: 'mizzle', n: 'Mizzle', far: 1, at: far('mizzle'), like: 'jam', hint: '"The ones like a SUNSET! Do you do SUNSETS?"', tell: ['"I can see your ROOF from my STEPS!" says Mizzle. "It\u2019s the PINK one! I wave at it! Has it been waving BACK?"', '"I did you a nice evening," says Mizzle, quite quietly, for her. "It\u2019s about to start. You\u2019ll want to be upstairs."'], gift: 'one snowflake, in a matchbox. "Don\u2019t open it! Or DO!"' },
    { id: 'bracken', n: 'Bracken', big: 1, ok: function () { return march('home'); }, like: 'ginger', hint: 'A voice like a warm landslide: "WHATEVER YOU HAVE MOST OF."', tell: ['"I DID NOT LIKE TO KNOCK," says the eye at the window. "I KNOCKED ON A HOUSE ONCE." He has his tea out of the rain barrel, with one claw sticking out. "IT IS A VERY GOOD HOUSE," he says. "I HAVE LOOKED IN ALL OF IT."', '"MOSS SAYS I AM TO ASK HOW YOU ARE," says Bracken, "AND THEN LISTEN." So he does. He is very good at it.'], gift: 'a biscuit the size of a cartwheel. It is behind the house' }
  ];
  H.guests = function () { return H.TEA.filter(function (q) { return q.far ? met(q.id) : q.ok ? q.ok() : true; }); };
  H.guest = function () {                              // whoever is due today, or null if they have been
    var s = st(); if (!H.all() || s.tea.day === H._day()) return null;
    var L = H.guests(), i = -1; L.forEach(function (q, k) { if (q.id === s.tea.last) i = k; });
    var order = L.slice(i + 1).concat(L.slice(0, i + 1)); if (H._want) return H.TEA.filter(function (q) { return q.id === H._want; })[0];
    return order.filter(function (q) { return !s.met[q.id]; })[0] || order[0];
  };
  H.teaDone = function (q, liked) { var s = st(); s.tea = { day: H._day(), last: q.id }; s.met[q.id] = Math.max(s.met[q.id] || 1, liked ? 2 : 1); s.teas = (s.teas || 0) + 1; save(); };
  H.gifts = function () { return H.TEA.filter(function (q) { return st().met[q.id]; }); };

  // ------------------------------------------------------------------ souvenirs
  H.SOUV = [['quay-not-sinking', 'HMS NOT SINKING. (A model. It is sinking.)'], ['common-starmoth-star-jar', 'SHY STARLIGHT. Do not open. Do say hello.'], ['cellar-chocolate-coins', 'PIRATE GOLD. (Chocolate.) (Some of it.)'], ['rim-thawed-teapot', 'TEAPOT. Back in five minutes.'], ['pir-wreck-bell', 'SHIP\u2019S BELL. Always rings the wrong time. Always means it.'], ['clock-lost-minutes', 'FIVE MINUTES. Lost. Now found.'], ['starmoth-star-chart', 'STAR CHART. You are here. Roughly.'], ['velmarrow-rain-jar', 'RAIN, VELMARROW. One jar. Still going.'],
    ['raining-umbrella', 'UMBRELLA, HOMESICK. Rains inside.'], ['star-rock', 'A VERY NICE PEBBLE. Do not tell Tumble.'], ['lantern-mark', 'MY LANTERN\u2019S MAKER\u2019S MARK. A rubbing.'], ['bigcap-shuffles', 'MUSHROOM LAMP. Shuffles off if you stare.', 'mushroom-lamp'], ['gold-feather', 'GOLD FEATHER. Points east. Always has.'], ['shell-teacups', 'TEA SERVICE, EGGSHELL. For very small occasions.'], ['sock-tail', 'KITE TAIL. Socks: eleven. Pairs: none.'], ['great-kite', 'THE GREAT KITE. (Actual size: a house.)'],
    ['pie-tile', 'GOLD TILE. Found in pie. Has a griffin\u2019s name on it.'], ['leaning-hill', 'EMBERMARCH THIMBLE. I leaned on a hill and it leaned back.', 'thimble'], ['hook-a-duck', 'A DUCK. Won fairly.'], ['right-mask', 'DRAGON MASK. Does not fit. Fits the statue.'], ['own-lantern', 'A LANTERN. Mine. It says so.'], ['better-hat', 'TEA COSY. Has been a hat.'], ['paper-windmill', 'PAPER WINDMILL. Goes round when nobody blows.'], ['pickled-moonlight', 'MOONLIGHT, PICKLED. Picked ripe.']];
  H.shelf = function () { return H.SOUV.filter(function (q) { return found(q[0]); }); };

  // ------------------------------------------------------------------ on the Quay
  var X0 = 5, Y0 = 24, BEDS = [[10.0, 24.2], [11.6, 24.2], [13.2, 24.2], [14.8, 24.2], [10.0, 26.5], [11.6, 26.5], [13.2, 26.5], [14.8, 26.5]], DUCKS = [[3.9, 27.1], [5.1, 27.6], [6.4, 27.2]];
  H.X0 = X0; H.Y0 = Y0; H.BEDS = BEDS;
  function look() { var j = st().jobs; return { door: j.door, roof: j.roof, chim: j.chim, win: j.win, floor: j.floor, lamp: j.lamp, col: H.deco('door') }; }
  H.look = look;
  function pt(a, b, z) { var p = K.iso(X0 + a, Y0 + b); return { x: p.x, y: p.y - (z || 0) * 2 }; }
  function say(k, t) { if (!K) return; var p = k === 'door' ? pt(1.5, 0.5, 26) : k === 'lamp' ? pt(0.5, 0.5, 96) : k === 'roof' ? pt(0.5, 0.5, 74) : k === 'chim' ? pt(1.2, -0.1, 88) : k === 'win' ? pt(0, 1.5, 42) : pt(1.8, 0.5, 16); K.say(p.x, p.y, t); }
  function pic(key, c, x, y, d, o) { return K.reg(K.scene.add.image(x, y, K.tex('nv-home-' + key, c)).setOrigin(0.5, o == null ? 1 : o).setScale(2).setDepth(d)); }
  function drop(o) { if (!o) return; var i = K.S.objs.indexOf(o); if (i >= 0) K.S.objs.splice(i, 1); try { o.destroy(); } catch (e) { /* gone */ } }
  function redraw() {                                  // the house as it is now, in place of the one that was there
    if (!K || !V) return; safe(function () {
      var P = A.house(look()), key = 'nv-home-h' + A.key(look()), S = K.S, Rr = { x0: X0, y0: Y0, x1: X0 + 1, y1: Y0 + 1 }, vis = !!S.active;
      if (V.key === key) return; V.key = key; V.imgs.forEach(drop); S.glows = S.glows.filter(function (g) { return g !== V.glow; }); S.snow = S.snow.filter(function (o) { return V.imgs.indexOf(o) < 0; });
      V.imgs = K.stripsOf(key, P.c, P, X0, Y0, Rr, 1); var gl = P.glow ? K.stripsOf(key + '-g', P.glow, P, X0, Y0, Rr, 1.5, { blend: true }) : []; V.glow = { imgs: gl, kind: 'win', amp: 0.95 }; if (gl.length) S.glows.push(V.glow);
      var sn = K.snowOf(P, { roof: { ramp: GW.IslandArt.RAMP[H.all() ? 'teal' : 'slate'] } }), si = sn ? K.stripsOf(key + '-s', sn, P, X0, Y0, Rr, 2) : []; si.forEach(function (o) { S.snow.push(o); });
      V.imgs = V.imgs.concat(gl, si); V.imgs.forEach(function (o) { o.setVisible(vis); }); si.forEach(function (o) { o.setVisible(vis && S.seasonNow === 'winter'); });
      V.sign.setTexture(K.tex('nv-home-sign' + (H.all() ? 1 : 0), A.sign(H.all()))); var i = S.smoke.indexOf(V.smoke); if (H.mended('chim') && i < 0) S.smoke.push(V.smoke); if (!H.mended('chim') && i >= 0) S.smoke.splice(i, 1);
      if (H.mended('lamp') && !V.lit) { V.lit = true; var lp = pt(0.5, 0.5, 74), n0 = S.objs.length; K.light(lp.x, lp.y, pt(0.5, 0.5, 10).y + 40, 300, 1.3, { k: 1 }); S.objs.slice(n0).forEach(function (o) { o.setVisible(vis); }); }
      ducks();
    });
  }
  H.redraw = redraw;
  function ducks() { if (!V) return; V.ducks.forEach(function (q, i) { q.plate = (st().sau || {})[i] || H.mended('roof') ? 1 : 'tile'; }); }
  function plants() { if (!V) return; V.beds.forEach(function (q, i) { var b = H.bed(i), s = H.stage(i); q.k = b ? b.s + s : ''; if (b) q.im.setTexture(K.tex('nv-home-p-' + b.s + '-' + s, A.plant(b.s, s))); q.im.setVisible(!!(K.S.active && b)); }); V.day = H._day(); }
  H.plants = plants;
  H.onQuay = function (kit) {
    K = kit; A = GW.HomeArt; if (!A || !K.scene) return; var S = K.S, i, p;
    V = { imgs: [], ducks: [], beds: [], key: null };
    for (i = -1; i < 3; i++) for (var j = -1; j < 3; j++) K.world.blocked.add((X0 + i) + ',' + (Y0 + j));
    K.shadow(X0 + 1.05, Y0 + 1.05, 190, 120);
    V.smoke = { x: pt(1.2, -0.12, 80).x, y: pt(1.2, -0.12, 80).y, t: 500, id: 'home' };
    p = K.iso(8.35, 22.95); V.sign = pic('sign0', A.sign(false), p.x, p.y + 4, K.depth(8.35, 22.95) + 1); K.zone('home-sign', p.x, p.y - 34, 74, 76, { label: 'A sign', pri: 8, act: H.sign });
    BEDS.forEach(function (q, n) { var b = K.iso(q[0], q[1]); pic('bed', A.bed(), b.x, b.y + 14, K.depth(q[0], q[1]) + 1); V.beds.push({ im: pic('p0', A.plant('radish', 0), b.x, b.y - 8, K.depth(q[0], q[1]) + 2), k: '' }); K.zone('home-bed' + n, b.x, b.y - 14, 58, 56, { label: 'Your garden', pri: 7, act: function () { if (!H.all()) { K.say(b.x, b.y - 30, 'A very nice planter, with nothing in it but opinions. Somebody ought to live here first.'); return; } H.garden(n); } }); });
    DUCKS.forEach(function (q, n) { var b = K.iso(q[0], q[1]), D = { im: pic('duck0', A.duck(0, 1), b.x, b.y, K.depth(q[0], q[1]) + 1), n: n, plate: 'tile' }; V.ducks.push(D); K.zone('home-duck' + n, b.x, b.y - 20, 56, 48, { label: 'A duck', pri: 7, act: function () { duck(n, b); } }); });
    p = K.iso(9.0, 28.5); V.tin = pic('tin', (function () { var o = A.cv(22, 14); A.R(o.g, 2, 4, 18, 9, '#d6453d'); A.R(o.g, 1, 2, 20, 3, '#f0a030'); A.R(o.g, 4, 7, 14, 1, '#f7a08a'); return A.edge(o).c; })(), p.x, p.y, K.depth(9.0, 28.5) + 1); V.jack = pic('jack0', A.jackdaw(0), 0, 0, 0); V.jz = K.zone('home-jackdaw', 0, 0, 50, 46, { label: 'A jackdaw', pri: 9, act: jack });
    p = K.iso(10.5, 25.4); V.snail = pic('snail', (function () { var o = A.cv(18, 13), g = o.g; A.R(g, 1, 9, 15, 3, '#d8c090'); A.ell(g, 7, 6, 4, 4, '#c8703a'); A.R(g, 4, 1, 7, 2, '#e89a5a'); A.ell(g, 7, 6, 1, 1, '#8a4424'); A.R(g, 15, 5, 1, 4, '#d8c090'); return A.edge(o).c; })(), p.x, p.y, K.depth(10.5, 25.4) + 1); V.sz = K.zone('home-snail', p.x, p.y - 8, 44, 34, { label: 'A pot snail', pri: 8, act: function () { sight('pot-snail'); K.say(V.snail.x, V.snail.y - 26, ['A pot snail. It wears a very small flowerpot. It started across the garden this morning, and it would like you to know that it is ahead of schedule.', 'It has reached the radishes. It has asked if they are always this fast.'][(V.sn = (V.sn || 0) + 1) % 2]); } });
    p = K.iso(7.5, 25.2); pic('hedge', (function () { var o = A.cv(28, 14), g = o.g; A.ell(g, 12, 7, 10, 4.4, '#7a5a3a'); for (var n = 0; n < 26; n++) A.R(g, 3 + (n * 7) % 19, 3 + (n * 5) % 7, 1, 2, n % 2 ? '#c8a070' : '#5a3e26'); A.ell(g, 22, 8, 3, 2.6, '#e8c8a0'); A.R(g, 25, 8, 2, 1, '#2b2140'); A.R(g, 22, 6, 1, 1, '#2b2140'); A.R(g, 7, 11, 2, 2, '#e8c8a0'); A.R(g, 16, 11, 2, 2, '#e8c8a0'); return A.edge(o).c; })(), p.x, p.y + 6, K.depth(7.5, 25.2) + 1); K.zone('home-hedge', p.x, p.y - 4, 56, 32, { label: 'A doormat?', pri: 8, act: function () { sight('doormat-hedgehog'); K.say(p.x, p.y - 22, ['You wipe your feet on the doormat. "Thank you," says the doormat. "Left one again, please. That\u2019s it."', 'The doormat hedgehog has had this job for six years. Nobody asked him. Nobody has ever had cleaner boots.', '"Welcome," says the hedgehog, who takes his work seriously.'][(V.cn = (V.cn || 0) + 1) % 3]); } });
    // the house itself: the parts you can mend, and then the whole of it
    [['door', pt(1.5, 0.5, 10), 60, 62, 'The front door', H.enter], ['roof', pt(0.5, 1.1, 54), 130, 56, 'The roof'], ['chim', pt(1.2, -0.12, 70), 46, 70, 'The chimney'], ['lamp', pt(0.5, 0.5, 74), 78, 62, 'The top window'], ['win', pt(0.4, 1.5, 24), 110, 76, 'The windows'], ['floor', pt(1.68, 0.5, 1), 62, 26, 'The front step']].forEach(function (q) { K.zone('home-' + q[0], q[1].x, q[1].y, q[2], q[3], { label: q[4], pri: q[0] === 'floor' || q[0] === 'chim' ? 6 : 5, act: q[5] || function () { if (H.all() && H.found(J[q[0]].egg)) { H.enter(); return; } H.job(q[0]); } }); });
    p = pt(0.5, 0.5, 30); K.zone('home-house', p.x, p.y, 150, 180, { label: 'The last house on the Quay', pri: 2, act: function () { if (H.all()) H.enter(); else H.sign(); } });
    redraw(); plants(); ducks();
  };
  function duck(n, b) {
    sight('plate-duck'); var s = st(), t = s.tiles || 0; if (H.mended('roof') || (s.sau || {})[n]) { K.say(b.x, b.y - 44, ['The duck shows you its saucer. It is the good china. It has told all the other ducks.', 'Quack. (That is a thank you. The other one was an "is there any more".)', 'It has invited you to lunch. It is grass.'][(V.dn = (V.dn || 0) + 1) % 3]); return; }
    H.card({ t: 'A Duck, at Lunch', line: ['The duck is eating off a roof tile. It gives you a look, as if to say: this is a perfectly good plate.', 'The second duck puts one foot on its tile, just to be clear about whose it is.', 'The last duck has seen what the others got. It is already standing up.'][t], btns: [['Swap it for a saucer', function () { s.sau = s.sau || {}; s.sau[n] = 1; s.tiles = t + 1; save(); sfx('click'); ducks(); H.card({ t: s.tiles + ' of 3 Tiles', shut: s.tiles < 3 ? 'Next duck' : 'I\u2019ll fetch Corwin', line: ['Real china, with a blue rim! It would not have dreamed of asking.', 'Fair\u2019s fair. It sits on the saucer to see if it fits. It fits.', 'That is all three tiles. Corwin Tupper is coming up the path with a ladder. Tap the roof.'][t], btns: s.tiles === 3 ? [['Mend the roof', function () { H.job('roof'); }, 1]] : [], pic: function (g, tm) { sky(g); g.drawImage(A.duck(Math.floor(tm / 400) % 2, 1), 58, 46, 78, 66); } }); }, 1]], pic: function (g, tm) { sky(g); g.drawImage(A.duck(Math.floor(tm / 400) % 2, 'tile'), 58, 46, 78, 66); } });
  }
  function jack() { sight('teaspoon-jackdaw'); if (!H.mended('chim')) { H.job('chim'); return; } if (!H.found('too-many-teaspoons')) egg('too-many-teaspoons'); K.say(V.jack.x, V.jack.y - 44, ['Clink. She lifts the lid. Clink. She puts it down. Clink. She could do this all day. She is going to.', 'Forty-one teaspoons, and a button, and it all has a LID. She has never been so organized.', 'She lends you a teaspoon. She watches you the whole time you have it.'][(V.jn = (V.jn || 0) + 1) % 3]); }
  H.tick = function (time, dt) {
    if (!V || !K) return; var f, p;
    if (V.day !== H._day()) plants();
    V.beds.forEach(function (q, n) { q.im.setVisible(!!H.bed(n)); });
    V.ducks.forEach(function (q, n) { f = Math.floor(time / 460 + n * 1.7) % 5 === 0 ? 1 : 0; q.im.setTexture(K.tex('nv-home-duck' + f + q.plate, A.duck(f, q.plate))); });
    var nest = !H.mended('chim'); p = nest ? pt(1.2, -0.12, 84) : K.iso(9.0, 28.5); f = Math.floor(time / 700) % 4; f = nest ? (f === 1 ? 1 : 0) : f === 1 ? 2 : f === 3 ? 1 : 0; V.jack.setTexture(K.tex('nv-home-jack' + f, A.jackdaw(f))).setPosition(p.x, nest ? p.y : p.y - 22).setDepth(nest ? K.depth(X0 + 1, Y0 + 1) + 4 : K.depth(9.0, 28.5) + 2); K.moveZone(V.jz, V.jack.x, V.jack.y - 16); V.tin.setVisible(!nest);
    var u = (time / 90000) % 2, k = u < 1 ? u : 2 - u; p = K.iso(9.8 + k * 5, 25.4); V.snail.setPosition(Math.round(p.x), Math.round(p.y)).setDepth(K.depth(9.8 + k * 5, 25.4) + 1).setFlipX(u >= 1); K.moveZone(V.sz, p.x, p.y - 8);
    if (W2 && !C) H.tryDeed();
    if (!C && GW.North.life && !(GW.Interior && GW.Interior.isOpen())) GW.North.life.away = {};             // you are outside again, so whoever was round has gone home
  };
})();
