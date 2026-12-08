/* Griffinwood Village - js/northvillage-life.js  (v24)  the people of Griffinwood Quay
 * Five villagers who live only on the Quay (js/northvillage.js, GW.North). Plain browser script; attaches GW.North.life.
 * Looks come from GW.Sprites._drawChar (same build as every villager). Fails soft.
 *   GW.North.life.install(scene, opts)   after GW.North.install; opts: { getTime, onInfo(info) }
 *   GW.North.life.update(time, dt)      called by GW.North.update while the Quay is on screen
 *   GW.North.life.list()                [{ id, name, role, activity, here }]
 *   GW.North.life.homeLit(houseId)      true when someone is home (their windows glow brighter)
 * Rules kept: walkers follow A* round houses, lamps, boats and water; nobody stops within 0.9 cell of a door, the pier steps or the
 * rowboat home; one place at a time (Corwin is either on the Quay, in his boat, or indoors); at most 3 chatter bubbles.
 * Canon touched: Maudie Marl, Corwin Tupper, Elsie Bilberry, Dunstan Kettering, Ottilie Nettle (new, v24). No dates.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var North = (GW.North = GW.North || {});
  var Life = (North.life = North.life || {});
  var K = null, S = { actors: [], bubbles: [], installed: false, t: 0.3 };
  function tmod(t) { return ((t % 1) + 1) % 1; }
  function inWin(t, a, b) { return a <= b ? (t >= a && t < b) : (t >= a || t < b); }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.North.life]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }

  // ---------- who ----------
  var PEOPLE = [
    { id: 'maudie', name: 'Maudie Marl', role: 'Net-mender of Griffinwood Quay', home: 'maudie', speed: 0.85,
      look: { id: 'maudie', style: 'sun', hat: 0x8a6a4a, coat: 0x6a7a9a, skin: 0xe8b890, hair: 0xd8d4d0, accent: 0xd9483f, glove: 0xc8a070, shoe: 0x5a4030 },
      inside: function (t) { return inWin(t, 0.8, 0.27); },
      lines: ['"Every knot in this net has a name. That one is Gerald. Gerald is loose."', '"Gulls! Off my nets! You are not the catch, you are the problem!"', '"Ser Bram came by for a net once. For a dragon, he said. It was a goose."', '"I have mended nets for forty summers. Ask me how many fish I have caught. Go on. None. I mend."'],
      chatter: ['"Over, under, through..."', '"Gerald!"', '"Shoo, gull."'],
      routes: { day: [
        { x: 5, y: 12, anim: 'sit', face: 'left', dwell: [9000, 14000], act: 'Mending nets on the quay' },
        { x: 3, y: 11, face: 'left', dwell: [4000, 6000], act: 'Scolding a gull for sitting in the nets' },
        { x: 5, y: 11, face: 'down', dwell: [4000, 6000], act: 'Counting knots. Losing count. Starting again' },
        { x: 8, y: 15, face: 'right', dwell: [5000, 8000], act: 'Chatting across the lane' }] } },
    { id: 'corwin', name: 'Corwin Tupper', role: 'Fisherman', home: 'corwin', speed: 1.0,
      look: { id: 'corwin', style: 'souwester', hat: 0x2f6f78, coat: 0xc8643c, skin: 0xcb8e62, hair: 0x5a3a24, accent: 0xf2c232, sleeve: 0xece0c4, pants: 0x3f4b60, shoe: 0x2a3a30 },
      inside: function (t) { return inWin(t, 0.82, 0.215); },
      boat: function (t) { return inWin(t, 0.235, 0.475); },
      lines: ['"Caught one THIS big today. Well. This big. Fine: it was a boot. A lovely boot."', '"Up at dawn, out on the river, back by noon. The fish keep bankers\' hours."', '"Captain Barnaby says the sea is bigger than the river. I say the river is closer."', '"My boat is called GOOD ENOUGH. She is. Mostly."'],
      chatter: ['"Mind the bucket."', '"Lovely morning for it."', '"That one got away. They all do."'],
      routes: {
        dawn: [{ x: 2, y: 7, face: 'down', dwell: [60000, 60000], act: 'Getting the boat ready' }],
        day: [
          { x: 2, y: 7, face: 'down', dwell: [8000, 12000], act: 'Sorting the catch on the pier' },
          { x: 5, y: 8, face: 'left', dwell: [5000, 8000], act: 'Mending an oar' },
          { x: 8, y: 9, face: 'right', dwell: [5000, 8000], act: 'Telling a fish story. The fish gets bigger every time.' },
          { x: 4, y: 7, face: 'up', dwell: [4000, 6000], act: 'Hanging up his oilskins' }] } },
    { id: 'elsie', name: 'Elsie Bilberry', role: 'Laundress', home: 'elsie', speed: 0.95,
      look: { id: 'elsie', style: 'toque', hat: 0xf6adc8, coat: 0x7fbfe0, skin: 0xf7cba6, hair: 0xb4581e, accent: 0xfaf6ec, shoe: 0x7a4a3a },
      inside: function (t) { return inWin(t, 0.78, 0.25); },
      lines: ['"That tub? HMS Not Sinking. The little ones sail her on Sundays. I sail her on Mondays, when nobody is looking."', '"Mistress Velda sends her aprons here. Saffron insists, she says. I have never met this Saffron."', '"Wash, rinse, gossip, repeat."', '"If you see a sock, it is mine. If you see two socks, it is a miracle."'],
      chatter: ['"Peg, peg, peg."', '"Lovely drying weather!"', '"Where IS that sock?"'],
      routes: { day: [
        { x: 8, y: 12, anim: 'wave', face: 'right', dwell: [8000, 12000], act: 'Hanging out the washing' },
        { x: 4, y: 8, face: 'left', dwell: [5000, 8000], act: 'Guarding HMS Not Sinking from pirates (ducks)' },
        { x: 8, y: 11, face: 'right', dwell: [5000, 8000], act: 'Pegging socks. One is missing. It is always one.' },
        { x: 7, y: 7, face: 'up', dwell: [4000, 6000], act: 'Gossiping with the gulls' }] } },
    { id: 'dunstan', name: 'Dunstan Kettering', role: 'Lamplighter and drawbridge keeper', home: 'dunstan', speed: 0.8,
      look: { id: 'dunstan', style: 'knit', hat: 0x3a4a6a, coat: 0x6a4a7a, skin: 0xe4b68e, hair: 0xa9a9b6, accent: 0xf2b83c, pants: 0x3a3a4a, shoe: 0x3a2a24 },
      inside: function (t) { return inWin(t, 0.04, 0.3); },
      lines: ['"Six lamps, same order, every night. If I miss one, the moths file a complaint."', '"The drawbridge goes up at night. Not because of danger. Because of geese."', '"Ser Bram waves at me from the wall at night. I wave back. It is our arrangement."', '"I sleep in the mornings. The lamps do not need me then. The sun covers for us."'],
      chatter: ['"Lamp the first..."', '"Mind the chains."', '"Evening, all."'],
      routes: {
        day: [
          { x: 10, y: 4, anim: 'sweep', face: 'right', dwell: [8000, 12000], act: 'Sweeping the road' },
          { x: 12, y: 5, face: 'left', dwell: [5000, 8000], act: 'Chatting at the signpost' },
          { x: 8, y: 4, anim: 'sweep', face: 'left', dwell: [6000, 9000], act: 'Sweeping the road (again)' },
          { x: 12, y: 6, face: 'up', dwell: [4000, 6000], act: 'Checking the drawbridge chains' }],
        dusk: [
          { x: 8, y: 5, anim: 'wave', face: 'right', dwell: [3000, 4000], act: 'Lighting the lamps' },
          { x: 4, y: 7, anim: 'wave', face: 'up', dwell: [3000, 4000], act: 'Lighting the lamps' },
          { x: 4, y: 15, anim: 'wave', face: 'up', dwell: [3000, 4000], act: 'Lighting the lamps' },
          { x: 4, y: 19, anim: 'wave', face: 'up', dwell: [3000, 4000], act: 'Lighting the lamps' },
          { x: 8, y: 16, anim: 'wave', face: 'right', dwell: [3000, 4000], act: 'Lighting the lamps' },
          { x: 13, y: 4, anim: 'wave', face: 'up', dwell: [3000, 4000], act: 'Lighting the last lamp, by the drawbridge' }],
        bridge: [{ x: 12, y: 4, face: 'up', dwell: [20000, 20000], act: 'Raising the drawbridge for the night' }],
        night: [
          { x: 13, y: 4, face: 'up', dwell: [6000, 9000], act: 'Making his slow lamp round' },
          { x: 8, y: 5, face: 'right', dwell: [6000, 9000], act: 'Making his slow lamp round' },
          { x: 4, y: 7, face: 'up', dwell: [6000, 9000], act: 'Making his slow lamp round' },
          { x: 4, y: 15, face: 'up', dwell: [6000, 9000], act: 'Making his slow lamp round' },
          { x: 4, y: 19, face: 'up', dwell: [6000, 9000], act: 'Making his slow lamp round' },
          { x: 8, y: 16, face: 'right', dwell: [6000, 9000], act: 'Making his slow lamp round' }] } },
    { id: 'ottilie', name: 'Ottilie Nettle', role: 'A child of the Quay', home: 'nettle', speed: 1.25,
      look: { id: 'ottilie', style: 'cap', hat: 0xd9483f, coat: 0xecd078, skin: 0xe2ac7e, hair: 0x5a3a24, accent: 0x3aa69c, pants: 0x3f6cc0, shoe: 0x8a5a38 },
      inside: function (t) { return inWin(t, 0.72, 0.28); },
      lines: ['"I am fishing! With string! No hook. The fish come and say hello and then they go."', '"I raced the ducks. They won. They always win. They cheat (they can swim)."', '"When I grow up I want to be a knight like Ser Bram. Or a duck."', '"Do you want to sail HMS Not Sinking? You have to be very brave. And small."'],
      chatter: ['"Quack!"', '"Hello, fish!"', '"Ducks! Wait for me!"'],
      routes: { day: [
        { x: 1, y: 19, anim: 'sit', face: 'left', dwell: [10000, 16000], act: 'Fishing with a bit of string' },
        { x: 4, y: 20, anim: 'wave', face: 'left', dwell: [4000, 6000], act: 'Racing the ducks (losing)' },
        { x: 8, y: 20, face: 'down', dwell: [3000, 5000], act: 'Skipping along the lane' },
        { x: 4, y: 16, face: 'left', dwell: [5000, 7000], act: 'Looking for frogs under the pier' }] } }
  ];
  function routeKey(p, t) {
    if (p.id === 'dunstan') return inWin(t, 0.7, 0.84) ? 'dusk' : inWin(t, 0.84, 0.9) ? 'bridge' : inWin(t, 0.9, 0.04) ? 'night' : 'day';
    if (p.id === 'corwin') return inWin(t, 0.215, 0.235) ? 'dawn' : 'day';
    return 'day';
  }
  Life.PEOPLE = PEOPLE;
  Life._routeKey = routeKey;

  // ---------- sprites ----------
  var FW = 26, FH = 36, DIRS = ['down', 'up', 'left', 'right'];
  function sheet(look) {
    if (!(GW.Sprites && typeof GW.Sprites._drawChar === 'function')) return null;
    var list = [], f, IA = K.IA;
    function draw(o) { return GW.Sprites._drawChar(look, o); }
    try {
      DIRS.forEach(function (d) { for (f = 0; f < 3; f++) list.push({ n: 'idle-' + d + '-' + f, b: draw({ anim: 'idle', dir: d, f: f }) }); });
      DIRS.forEach(function (d) { for (f = 0; f < 6; f++) list.push({ n: 'walk-' + d + '-' + f, b: draw({ anim: 'walk', dir: d, f: f }) }); });
      for (f = 0; f < 2; f++) list.push({ n: 'sit-' + f, b: draw({ anim: 'sit', dir: 'down', f: f }) });
      for (f = 0; f < 4; f++) list.push({ n: 'wave-' + f, b: draw({ anim: 'wave', dir: 'down', f: f }) });
      for (f = 0; f < 4; f++) list.push({ n: 'sweep-' + f, b: draw({ anim: 'sweep', dir: 'down', f: f }) });
    } catch (e) { if (!list.length) return null; }
    var o = IA.cnv(FW * list.length, FH), img = o.g.createImageData(FW * list.length, FH), d = img.data;
    list.forEach(function (it, i) { var b = it.b; if (!b) return; for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * FW * list.length + i * FW + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; } });
    o.g.putImageData(img, 0, 0);
    list.forEach(function (it, i) { it.x = i * FW; });
    return { c: o.c, frames: list };
  }
  function personKey(p) {
    var sc = K.scene, key = 'gwc-nv-' + p.id;
    if (!sc.textures.exists(key)) {
      var shs = sheet(p.look);
      if (!shs) { var bo = K.IA.cnv(FW, FH); K.IA.R(bo.g, 8, 14, 10, 20, p.look.coat); K.IA.R(bo.g, 9, 4, 8, 10, p.look.skin); shs = { c: bo.c, frames: [{ n: 'idle-down-0', x: 0 }] }; }
      K.tex(key, shs.c); var T = sc.textures.get(key);
      shs.frames.forEach(function (fr) { if (!T.has(fr.n)) T.add(fr.n, 0, fr.x, 0, FW, FH); });
    }
    return key;
  }
  function hasFrame(key, n) { var t = K.scene.textures.get(key); return !!(t && (!t.has || t.has(n))); }
  var ANIM = { idle: { seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], fps: 3 }, walk: { n: 6, fps: 10 }, sit: { seq: [0, 0, 0, 1, 1, 1], fps: 2 }, wave: { n: 4, fps: 6 }, sweep: { n: 4, fps: 6 } };
  function frameName(a, time) {
    var an = ANIM[a.anim] || ANIM.idle, seq = an.seq, n = seq ? seq.length : an.n, k = Math.floor(time / (1000 / an.fps)) % n, f = seq ? seq[k] : k;
    var nm = (a.anim === 'idle' || a.anim === 'walk') ? a.anim + '-' + a.face + '-' + f : a.anim + '-' + f;
    if (hasFrame(a.key, nm)) return nm;
    nm = 'idle-' + a.face + '-0'; return hasFrame(a.key, nm) ? nm : 'idle-down-0';
  }
  function faceOf(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }

  // ---------- walking ----------
  function pathTo(x, y, tx, ty) {
    var p = K.findPath(x, y, tx, ty);
    if (!p) return [{ x: tx, y: ty }];
    if (p.length && Math.hypot(p[p.length - 1].x - tx, p[p.length - 1].y - ty) > 0.01) p.push({ x: tx, y: ty }); else if (!p.length) p.push({ x: tx, y: ty });
    if (Math.hypot(Math.round(x) - x, Math.round(y) - y) > 0.05) p.unshift({ x: Math.round(x), y: Math.round(y) });
    return p;
  }
  function walkPath(a, dt) {
    while (a.path && a.path.length) {
      var n = a.path[0], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy), st = a.speed * dt / 1000;
      if (d <= st) { a.x = n.x; a.y = n.y; a.path.shift(); dt -= d / a.speed * 1000; if (dt <= 0) break; continue; }
      a.x += dx / d * st; a.y += dy / d * st; a.face = faceOf(dx, dy); a.anim = 'walk'; return false;
    }
    return !a.path || !a.path.length;
  }
  function settle(a, s) { a.anim = s.anim || 'idle'; a.face = s.face || 'down'; a.dwell = s.dwell ? s.dwell[0] + Math.random() * (s.dwell[1] - s.dwell[0]) : 1500; if (s.act) a.act = s.act; a.walking = false; }
  function goStop(a, i) { var r = a.p.routes[a.rk], s = r[i % r.length]; a.i = i % r.length; a.path = pathTo(a.x, a.y, s.x, s.y); a.walking = true; }

  function makeActor(p) {
    var key = personKey(p), door = K.doorOf(p.home), r0 = p.routes.day[0];
    var a = { p: p, id: p.id, key: key, x: r0.x, y: r0.y, i: 0, rk: 'day', act: r0.act, anim: 'idle', face: 'down', alpha: 1, talk: 0, chat: 8000 + Math.random() * 12000,
      speed: p.speed || 1, door: door, mode: null, phase: Math.random() * 900, path: null, walking: false, dwell: 1000 };
    a.img = K.reg(K.scene.add.image(0, 0, key, 'idle-down-0').setOrigin(0.5, 1).setScale(2));
    a.zone = K.zone('who-' + p.id, 0, 0, 40, 76, { label: p.name, pri: 6, act: function () { clickPerson(a); } });
    S.actors.push(a);
    return a;
  }
  function clickPerson(a) {
    a.talk = 2800; a.nline = (a.nline || 0) + 1;
    K.say(a.img.x, a.img.y - 80, a.p.lines[(a.nline - 1) % a.p.lines.length]);
    if (S.opts && typeof S.opts.onInfo === 'function') safe('info', function () { S.opts.onInfo({ id: a.id, name: a.p.name, role: a.p.role, activity: activityOf(a) }); });
  }
  function activityOf(a) {
    if (a.mode === 'gone' || a.mode === 'in') return a.id === 'dunstan' ? 'Asleep at home (lamplighters sleep in the mornings)' : 'At home';
    if (a.mode === 'boat') { var st = K.boatState(S.t); return st.phase === 'out' ? 'Rowing out to fish' : st.phase === 'in' ? 'Rowing home with the catch' : 'Out fishing on the river'; }
    return a.act || '';
  }
  // the person to show in Corwin's boat while it is out
  var BOATMAN = null;
  function tickActor(a, dt, time) {
    var t = S.t, ins = a.p.inside(t), inBoat = !!(a.p.boat && a.p.boat(t)), dp = a.door.plane;
    a.talk = Math.max(0, a.talk - dt);
    if (a.mode == null) {                                       // first frame: place them where they would be now, no walking in from nowhere
      if (inBoat) a.mode = 'boat';
      else if (ins) { a.mode = 'gone'; a.alpha = 0; a.x = dp.gx; a.y = dp.gy; }
      else { a.mode = 'route'; a.rk = routeKey(a.p, t); var s0 = a.p.routes[a.rk][0]; a.x = s0.x; a.y = s0.y; a.i = 0; settle(a, s0); a.dwell *= Math.random(); }
    }
    if (inBoat) { if (a.mode !== 'boat') { a.mode = 'boat'; a.alpha = 0; a.path = null; } }
    else if (a.mode === 'boat') { a.mode = 'route'; a.alpha = 1; a.x = 2; a.y = 7; a.rk = routeKey(a.p, t); goStop(a, 0); }
    if (a.mode !== 'boat') {
      if (ins && (a.mode === 'route' || a.mode === 'out')) { a.mode = 'in'; a.path = pathTo(a.x, a.y, a.door.gx, a.door.gy).concat([{ x: dp.gx, y: dp.gy }]); }
      if (!ins && (a.mode === 'gone' || a.mode === 'in')) {
        a.mode = 'out'; if (a.alpha <= 0.01) { a.x = dp.gx; a.y = dp.gy; }
        a.rk = routeKey(a.p, t); var f0 = a.p.routes[a.rk][0]; a.path = [{ x: a.door.gx, y: a.door.gy }].concat(pathTo(a.door.gx, a.door.gy, f0.x, f0.y)); a.i = 0;
      }
    }
    if (a.mode === 'in') { if (walkPath(a, dt)) { a.alpha = Math.max(0, a.alpha - dt / 450); a.anim = 'idle'; a.face = a.door.face; if (a.alpha === 0) a.mode = 'gone'; } }
    else if (a.mode === 'out') { a.alpha = Math.min(1, a.alpha + dt / 450); if (walkPath(a, dt) && a.alpha >= 1) { a.mode = 'route'; settle(a, a.p.routes[a.rk][0]); } }
    else if (a.mode === 'route' && a.talk <= 0) {
      var rk = routeKey(a.p, t);
      if (rk !== a.rk) { a.rk = rk; goStop(a, 0); a.act = a.p.routes[rk][0].act || a.act; }
      if (a.walking) { if (walkPath(a, dt)) settle(a, a.p.routes[a.rk][a.i]); }
      else { a.dwell -= dt; if (a.dwell <= 0) goStop(a, a.i + 1); }
    } else if (a.talk > 0 && a.anim === 'walk') a.anim = 'idle';
    var p = K.iso(a.x, a.y), show = a.mode !== 'boat' && a.mode !== 'gone';
    a.img.setVisible(K.S.active && show).setPosition(Math.round(p.x), Math.round(p.y + 2)).setDepth(K.depth(a.x, a.y) + 5).setAlpha(a.alpha);
    if (show) a.img.setFrame(frameName(a, time + a.phase));
    K.moveZone(a.zone, p.x, p.y - 36); a.zone.off = !show || a.alpha < 0.5;
    // Corwin in his boat
    if (a.id === 'corwin' && BOATMAN) {
      var bs = K.S.boats && K.S.boats.corwin && K.S.boats.corwin.cur, on = a.mode === 'boat' && bs && bs.phase !== 'away' && bs.phase !== 'home';
      BOATMAN.setVisible(K.S.active && !!on);
      if (on) { BOATMAN.setPosition(bs.x + 2, bs.y - 6).setDepth(K.depth(bs.gx, bs.gy) + 3).setFrame(hasFrame(a.key, 'sit-' + (Math.floor(time / 500) % 2)) ? 'sit-' + (Math.floor(time / 500) % 2) : 'idle-down-0').setAlpha(K.S.boats.corwin.img.alpha); }
    }
    if (show && a.alpha > 0.9 && K.S.active && a.mode === 'route') {
      a.chat -= dt;
      if (a.chat <= 0) { a.chat = 16000 + Math.random() * 16000; if (Math.random() < 0.5) bubble(p.x, p.y - 82, a.p.chatter[(Math.random() * a.p.chatter.length) | 0]); }
    }
  }
  // chatter bubbles: small, short, at most 3 at a time
  function bubble(x, y, text) {
    var sc = K.scene;
    S.bubbles = S.bubbles.filter(function (b) { return b.active !== false && !b._gone; });
    if (S.bubbles.length >= 3 || !sc.add || !sc.add.text) return;
    try {
      var t = sc.add.text(x, y, text, { fontFamily: 'Georgia, serif', fontSize: '12px', color: '#3a2a1c', backgroundColor: '#fbf3da', padding: { x: 6, y: 3 } }).setOrigin(0.5, 1).setDepth(K.DEPTH.tag + 2);
      S.bubbles.push(t);
      if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 2200, duration: 500, onComplete: function () { t._gone = true; try { t.destroy(); } catch (e) { /* gone */ } } });
      else if (sc.time) sc.time.delayedCall(2700, function () { t._gone = true; try { t.destroy(); } catch (e) { /* gone */ } });
    } catch (e) { /* fail soft */ }
  }

  Life.install = function (scene, opts) {
    if (S.installed) return Life;
    if (!North.kit || !North.ready || !North.ready()) { warn('install skipped: GW.North is not ready'); return Life; }
    K = North.kit(); S.opts = opts || {}; S.getTime = typeof S.opts.getTime === 'function' ? S.opts.getTime : function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    if (!K.IA || !K.scene) return Life;
    S.installed = true;
    PEOPLE.forEach(function (p) { safe('person-' + p.id, function () { var a = makeActor(p); a.img.setVisible(false); }); });
    safe('boatman', function () { var c = S.actors.filter(function (a) { return a.id === 'corwin'; })[0]; if (c) BOATMAN = K.reg(K.scene.add.image(0, 0, c.key, 'idle-down-0').setOrigin(0.5, 1).setScale(2).setVisible(false)); });
    return Life;
  };
  Life.onEnter = function () { S.t = tmod(S.getTime ? S.getTime() : 0.3); S.actors.forEach(function (a) { a.mode = null; }); };
  Life.update = function (time, dt) {
    if (!S.installed) return;
    S.t = tmod(S.getTime ? S.getTime() : 0.3);
    for (var i = 0; i < S.actors.length; i++) { var a = S.actors[i]; safe('tick-' + a.id, function () { tickActor(a, dt, time); }); }
  };
  Life.list = function () {
    var t = S.t = tmod(S.getTime ? S.getTime() : S.t);
    return S.actors.map(function (a) {
      var home = a.p.inside(t), boat = !!(a.p.boat && a.p.boat(t));
      var act = boat ? activityOf({ mode: 'boat', id: a.id }) : home ? activityOf({ mode: 'gone', id: a.id }) : (a.act || '');
      return { id: a.id, name: a.p.name, role: a.p.role, activity: act, here: !home && !boat };
    });
  };
  Life.homeLit = function (house) { var t = S.t; for (var i = 0; i < PEOPLE.length; i++) if (PEOPLE[i].home === house) return PEOPLE[i].inside(t); return false; };
  Life.focus = function (id) {
    var a = S.actors.filter(function (q) { return q.id === id; })[0]; if (!a || !K) return false;
    var cam = K.scene.cameras && K.scene.cameras.main, p = K.iso(a.x, a.y); if (cam && K.S.active) cam.pan ? cam.pan(p.x, p.y - 40, 500) : cam.centerOn(p.x, p.y - 40);
    return true;
  };
  Life._actors = function () { return S.actors; };
})();
