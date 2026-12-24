/* Griffinwood Village - js/interior-under.js (v43)
 * Three rooms in the Crossways, Underneath (js/crossways.js opens them):
 *   'under-station'    The station office: the ticket window, the map of the line (mostly question marks), the clock that says ABOUT
 *                      NOW, and the lost property shelf (egg lost-property: read it to the end). Mr Burrowby Velvet, when he is not
 *                      on the platform (GW.Crossways.platformOn).
 *   'under-teaburrow'  Tuppence Delve's tea burrow: the kettle, the toast, the table laid with one cup too many (egg extra-cup).
 *                      Tuppence always; Nutmeg at home when she is not out exploring (GW.Crossways.pipOut).
 *   'under-toolroom'   The old toolroom: older than the moles. Big picks and shovels on hooks, and one tiny one (clue small-pick);
 *                      the tally wall (egg toolroom-tally, read to the end). Old Grubb dusts it 0.36-0.62.
 * Registers with GW.Interior.addRoom(); all furniture is painted with poly() (furniture map, v33.1).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
  var OUT = C.OUT;
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return a <= b ? t >= a && t < b : t >= a || t < b; }
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function exitTo(key, line, DU) {
    return function (sc) {
      var door = W('L', DU / 16 + 0.75, 0, 0);
      sc.say(line, door[0], door[1] - 58, 'parch'); L.sfx('door');
      setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === key) GW.Interior.close(); } catch (e) { /* stays */ } }, 550);
    };
  }
  function ambOn(sc) {
    sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('cottage'); } catch (e) { /* optional */ }
    var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function doorStatic(add, id, key, line, DU) { var d = W('L', DU / 16 + 0.75, 0, 0); add({ id: id, x: d[0] - 14, y: d[1] - 56, w: 26, h: 52, stop: true, fn: exitTo(key, line, DU) }); }
  function cx() { return GW.Crossways || {}; }
  function dig(id) { try { if (GW.DigMystery) GW.DigMystery.clue(id); } catch (e) { /* optional */ } }
  // earth walls: packed earth with roots, and old brick to waist height (somebody built these)
  function earthWalls(Fn, D, len, lit, r2) {
    var WHt = 160, i, row; Fn(0, 0, len, WHt, D('#4a3828'));
    for (i = 0; i < len * 4; i++) Fn(r2() * len | 0, 40 + (r2() * 120 | 0), 1 + (r2() * 2 | 0), 1, D(r2() < 0.5 ? '#3a2a1e' : '#5a4632'));
    for (i = 0; i < len / 9; i++) { var rx = r2() * len | 0, rl = 8 + (r2() * 24 | 0); Fn(rx, WHt - rl, 1, rl, D('#6a4a2a')); }
    for (row = 0; row * 6 < 36; row++) { Fn(0, row * 6, len, 6, D(row % 2 ? '#8e5238' : '#7a4430')); Fn(0, row * 6 + 5, len, 1, D('#4a2a1e')); for (i = (row % 2) * 6; i < len; i += 12) Fn(i, row * 6, 1, 6, D('#4a2a1e')); }
    Fn(0, 36, len, 3, D('#5a3a20'));
  }
  var EARTHP = ['#6a5440', '#5a4632', '#4a3828', '#2e221a', '#7a6248'];
  function customOf(set) {                         // v46.1: rooms draw the moles with their own map sprites
    return function (anim, dir, f) { var F = set().frames, arr = anim === 'walk' ? F.walk : F.idle; return arr[f % arr.length]; };
  }
  function mole(key, coat, hat, extra) {
    var pal = { coat: coat, cap: extra && extra.cap !== undefined ? extra.cap : (hat !== 0x2a2428 && hat !== 0xe8dcc0 && hat !== 0x8a8a8a ? hat : null), apron: extra && extra.apron, small: !!(extra && extra.small), specs: !(extra && extra.glasses === false) };
    (GW.UnderFolk = GW.UnderFolk || {})[key] = pal;      // v52: so she looks the same when she visits (js/guests.js)
    var o = { key: key, custom: customOf(function () { return GW.UnderArt.mole(pal); }), skin: 0x5c4e52, hair: 0x2a2428, dress: coat, hem: 0x2a2428, shawl: coat, shoe: 0xd890a0, hat: hat || 0x2a2428, short: true, wide: true, apron: null, glasses: true, pin: 0xe0bc54, sprig: 0x2a2428, eye: 0x1a1420 };
    for (var k in (extra || {})) o[k] = extra[k];
    return L.prep(o);
  }

  // =================================================================== The station office
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 100 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, lostN = 0;
    var COUNTER = { x0: 2.4, y0: 0.2, x1: 5.2, y1: 0.9 }, SHELF = { x0: 4.6, y0: 3.4, x1: 5.7, y1: 4.7 }, DESK = { x0: 2.2, y0: 3.2, x1: 3.4, y1: 4.2 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4301, door: { u0: DU }, noWindow: true, planks: EARTHP,
        wallPaint: earthWalls,
        decor: function (WR, WL) {
          // the map of the line (right wall): CROSSWAYS, a long dotted line, a mushroom, and a lot of question marks
          WR.F(46, 50, 44, 30, '#e8dcc0'); WR.F(46, 50, 44, 2, '#7a5232');
          WR.F(50, 62, 36, 1, '#3a2a1a'); WR.F(50, 60, 4, 5, '#a83a2a'); WR.F(68, 60, 4, 5, '#c84a7a'); for (var k = 0; k < 3; k++) WR.F(78 + k * 4, 58 + (k % 2) * 4, 2, 4, '#3a2a1a');
          // the clock that says ABOUT NOW (left wall)
          WL.F(60, 66, 14, 14, '#5a3a20'); WL.F(62, 68, 10, 10, '#f0e6d0'); WL.F(66, 72, 1, 4, '#2a1a10'); WL.F(66, 72, 3, 1, '#2a1a10');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      halo(gg, P(3, 2.5, 0)[0], P(3, 2.5, 0)[1] - 50, 140, '#c8f0a8', 0.22);
      box(g, COUNTER.x0, COUNTER.y0, COUNTER.x1, COUNTER.y1, 0, 22, '#7a5232', '#5a3a20', '#4a2e18');
      var tw = P(3.8, 0.55, 22); R(g, tw[0] - 12, tw[1] - 26, 24, 18, '#3a2414'); R(g, tw[0] - 10, tw[1] - 24, 20, 14, '#8a9aa0'); R(g, tw[0] - 6, tw[1] - 8, 12, 2, '#e8dcc0');
      add({ x: tw[0] - 20, y: tw[1] - 30, w: 40, h: 34, texts: ['The ticket window. A sign: "TICKETS: FREE. PUNCHING: ALSO FREE. ENJOY THE PUNCHING." Mr Burrowby punches every ticket with enormous care, usually in the middle.', 'A roll of tickets, each printed "CROSSWAYS TO: ____." The blank has never been filled in. "One day," says the sign, "the line will go somewhere."'] });
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 16, '#7a5232', '#5a3a20', '#4a2e18');
      var dk = P(2.8, 3.7, 16); R(g, dk[0] - 6, dk[1] - 6, 10, 4, '#e8dcc0'); R(g, dk[0] + 4, dk[1] - 9, 3, 6, '#c8a040');
      add({ x: dk[0] - 18, y: dk[1] - 16, w: 36, h: 20, texts: ['The stationmaster\'s desk: a timetable with every time crossed out and "ABOUT NOW" written in, a magnifying glass the size of a dinner plate, and a whistle.'] });
      // the lost property shelf (egg lost-property): everything ever dropped down the well
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 34, '#6e4828', '#4a2e18', '#3a2010');
      var lp = P(5.1, 4.0, 34); R(g, lp[0] - 8, lp[1] - 6, 5, 5, '#c8a040'); R(g, lp[0] - 1, lp[1] - 8, 6, 7, '#7a2e33'); R(g, lp[0] + 6, lp[1] - 5, 4, 4, '#e8e0d0');
      art.eggs['lost-property'] = { sx: lp[0], sy: lp[1] - 14 };
      var LOST = ['LOST PROPERTY. A shelf of things that came down the well over the years, each labelled in big mole writing. "ONE SHOE (DOLL\'S)." "ONE SHOE (BABY\'S)." "ONE SHOE (VERY LARGE. WHO?)."', '"A LIBRARY BOOK, VERY OVERDUE." It is from the Academy library. It is two hundred years overdue. The fine, says a note, would now be one castle.', '"A LETTER." Folded small, never opened. On the front, in a careful hand: "For Bess, if she ever looks in the well." The moles have kept it dry for a hundred years, in case Bess ever comes.', '"ONE SOCK." Just the one. The moles have searched for the other one for sixty years. They have not given up. "It is down here somewhere," says the label. "We can feel it."'];
      add({ x: lp[0] - 22, y: lp[1] - 30, w: 44, h: 40, fn: function (sc) { lostN++; sc.say(LOST[(lostN - 1) % LOST.length], lp[0], lp[1] - 36, 'parch'); if (lostN === LOST.length) sc.findEgg('lost-property'); } });
      var mp = W('R', 68 / 16, 0, 66); add({ x: mp[0] - 30, y: mp[1] - 20, w: 60, h: 36, texts: ['The map of the line: CROSSWAYS, a long dotted line east, a little drawing of a mushroom, and then a great many question marks. "TERMINUS: UNKNOWN," it says. "PROBABLY FINE."'] });
      var ck = W('L', 67 / 16, 0, 73); add({ x: ck[0] - 12, y: ck[1] - 12, w: 24, h: 24, texts: ['A clock with one hand, and instead of numbers it just says ABOUT NOW all the way round. It is always right.'] });
      doorStatic(add, 'station-door', 'under-station', 'Out to the platform. Mind the gap. (There is no gap. It is a polite thing to say.)', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var BUR = mole('u-burrowby', 0x2a3a6a, 0x2a3a6a, { pin: 0xe0bc54 });
    function off(t) { return !(cx().platformOn ? cx().platformOn(t) : win(t, 0.25, 0.85)); }
    GW.Interior.addRoom({
      key: 'under-station', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Station Office', sub: 'The Crossways, Underneath', subClosed: 'Tickets free. Punching also free.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No window. Mr Burrowby has drawn one on the wall, with a train going past it.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Mr Burrowby Velvet', role: 'Stationmaster of the Underneath Railway (mole)', look: BUR, leaveAct: 'Off to the platform, whistle ready', awayAct: 'On the platform, checking a watch he cannot quite see',
        present: off, start: function () { return 'desk'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.8, y: 2.2, face: 'down', act: 'Looking for his spectacles (on his head)', wait: [600, 900] },
          desk: { x: 2.8, y: 2.6, face: 'up', anim: 'sit', act: 'At his desk, writing ABOUT NOW in the timetable', wait: [8000, 12000] },
          window: { x: 3.8, y: 1.6, face: 'up', anim: 'reach', act: 'At the ticket window, punching a ticket very carefully', wait: [6000, 9000] } },
        edges: { door: ['mid'], mid: ['door', 'desk', 'window'], desk: ['mid', 'window'], window: ['mid', 'desk'] },
        next: function (at) { return at === 'desk' ? 'window' : 'desk'; },
        lines: { desk: ['"About... now. There."'], window: ['"Punch. Lovely."'], mid: ['"Spectacles, spectacles..."'],
          click: ['"Burrowby Velvet, Stationmaster. Off duty, technically. A stationmaster is never really off duty. Ticket?"', '"The lost property? Everything that ever fell down the well. We keep it all. Somebody always comes back for things. Eventually. Usually."'],
          arrive: ['"Home. Kettle. Timetable."'], leave: ['"Platform. Whistle. Duty."'] } }]
    });
  })();

  // =================================================================== Tuppence Delve's tea burrow
  (function () {
    var GEOM = { nx: 6, ny: 6, wh: 100 }, DU = 40, DOORY = DU / 16 + 0.75, ART = null, cupN = 0;
    var STOVE = { x0: 2.6, y0: 0.2, x1: 3.8, y1: 0.9 }, TABLE = { x0: 2.4, y0: 2.6, x1: 4.0, y1: 3.8 }, BED = { x0: 4.6, y0: 4.3, x1: 5.7, y1: 5.7 }, DRESSER = { x0: 4.8, y0: 0.2, x1: 5.8, y1: 0.8 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4302, door: { u0: DU }, noWindow: true, planks: EARTHP,
        rug: function (ix, iy) { var d = Math.hypot(ix - 3.2, (iy - 3.2) * 1.1); if (d < 1.8) return (Math.floor(d * 3) % 2) ? '#3a7a4a' : '#d8a040'; return null; },
        wallPaint: earthWalls,
        decor: function (WR, WL) {
          // jars of root tea on a high shelf (right wall), and a sampler: "HOME IS WHERE THE KETTLE IS"
          WR.F(12, 66, 30, 2, '#5a3a20'); for (var k = 0; k < 6; k++) { WR.F(14 + k * 5, 68, 4, 7, ['#c8a040', '#8a6a3a', '#a85a3a'][k % 3]); WR.F(14 + k * 5, 68, 4, 1, '#e8dcc0'); }
          WL.F(62, 56, 20, 16, '#e8dcc0'); WL.F(64, 60, 16, 1, '#3a7a4a'); WL.F(66, 64, 12, 1, '#a83a2a'); WL.F(64, 68, 16, 1, '#3a7a4a');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, STOVE.x0, STOVE.y0, STOVE.x1, STOVE.y1, 0, 18, '#3a3a42', '#2a2a30', '#1a1a20');
      var sv = P(3.2, 0.55, 18); halo(gg, sv[0], sv[1] + 10, 60, '#ff9a40', 0.4); art.flames.push([sv[0], sv[1] + 10, 3600]);
      ell(g, sv[0] + 2, sv[1] - 6, 6, 4, '#8a8a96'); R(g, sv[0] + 7, sv[1] - 9, 4, 2, '#8a8a96');
      add({ x: sv[0] - 18, y: sv[1] - 22, w: 36, h: 28, texts: ['A big copper kettle, always just about to boil. Root tea: earthy, sweet, and very good with toast. There is always toast.', 'Toast, on a long fork, by the stove. Moles like it very dark. "Well done," says Tuppence, "and then a bit more done."'] });
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 16, '#7a5232', '#5a3a20', '#4a2e18');
      var tb = P(3.2, 3.2, 16);
      [[-12, -2], [-4, -5], [4, -2], [12, -5], [0, 2]].forEach(function (c, j) { ell(g, tb[0] + c[0], tb[1] + c[1], 3, 2, j === 4 ? '#e0bc54' : '#e8dcc0'); R(g, tb[0] + c[0] - 1, tb[1] + c[1] - 1, 2, 1, '#8a5a2a'); });
      art.eggs['extra-cup'] = { sx: tb[0], sy: tb[1] - 12 };
      add({ x: tb[0] - 24, y: tb[1] - 18, w: 48, h: 24, fn: function (sc) {
        cupN++;
        if (cupN === 2) { sc.say('You count the cups again. One for Tuppence, one for Nutmeg, one for Burrowby, one for Old Grubb, and one more, the gold one. "Oh, that one\'s for whoever comes down next," says Tuppence. "There\'s always someone, sooner or later." She fills it. "Today, that\'s you."', tb[0], tb[1] - 24, 'parch'); sc.findEgg('extra-cup'); return; }
        sc.say('The table, laid for tea: five cups, five saucers, five slices of very dark toast. There are only four moles who live round here.', tb[0], tb[1] - 24, 'parch');
      } });
      box(g, BED.x0, BED.y0, BED.x1, BED.y1, 0, 10, '#d8a040', '#5a3a20', '#4a2e18'); box(g, BED.x0 + 0.1, BED.y0, BED.x1 - 0.1, BED.y0 + 0.4, 10, 14, '#e8e0d0', '#c8c0b0', '#b8b0a0');
      art.sleepBed = { x0: BED.x0, y0: BED.y0, x1: BED.x1, y1: BED.y1 };
      var bd = P(5.1, 4.6, 14); add({ x: bd[0] - 20, y: bd[1] - 14, w: 40, h: 24, texts: ['Nutmeg\'s little bed, with a quilt of yellow and blue squares. Pinned above it: a drawing, in crayon, of a big blue ceiling with a yellow lamp in it. It is labelled "THE SKY (I THINK)."'] });
      box(g, DRESSER.x0, DRESSER.y0, DRESSER.x1, DRESSER.y1, 0, 28, '#6e4828', '#4a2e18', '#3a2010');
      doorStatic(add, 'tea-door', 'under-teaburrow', 'Out into the Crossways, full of toast.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var TUP = mole('u-tuppence', 0x3a7a4a, 0xe8dcc0, { apron: 0xe8e0d0, hat: 0xe8dcc0 });
    var PIP = mole('u-pip', 0xd8a040, 0x2a2428, { small: true });
    function pipHome(t) { return !(cx().pipOut ? cx().pipOut(t) : win(t, 0.30, 0.80)) && !(GW.Under && GW.Under.pipUp && GW.Under.pipUp(t)); }
    GW.Interior.addRoom({
      key: 'under-teaburrow', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Tea Burrow', sub: 'The Crossways, Underneath', subClosed: 'Tea. Always.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No window: a burrow has no need of one. There is a painting of toast instead.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [
        { name: 'Tuppence Delve', role: 'Keeper of the tea burrow (mole)', look: TUP, leaveAct: 'Never leaves', awayAct: 'At home',
          present: function () { return true; }, start: function () { return 'stove'; },
          spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.8, y: 2.0, face: 'down', act: 'Fetching another slice of bread', wait: [600, 900] },
            stove: { x: 3.2, y: 1.5, face: 'up', anim: 'reach', act: 'At the stove, making toast (very dark)', wait: [8000, 12000] },
            table: { x: 2.0, y: 3.2, face: 'right', anim: 'sit', act: 'At the table, pouring tea for whoever comes next', wait: [6000, 9000] } },
          edges: { door: ['mid'], mid: ['door', 'stove', 'table'], stove: ['mid', 'table'], table: ['mid', 'stove'] },
          next: function (at) { return at === 'stove' ? 'table' : 'stove'; },
          lines: { stove: ['"A bit more done. A bit more."'], table: ['"Sugar? Root? Both?"'], mid: ['"Bread, bread."'],
            click: ['"Tuppence Delve. Sit down, dear, you look tall. Tea?"', '"Who dug the tunnels? Very tidy giants, I always say. Look how straight they are! No mole digs that straight. We wobble."', '"Nutmeg thinks there\'s a sky. Bless her. ...You came from up there, didn\'t you. Is there?" A long pause. "...Don\'t tell her I asked."'],
            arrive: ['"Kettle\'s on."'], leave: ['"Back in a tick."'] } },
        { name: 'Nutmeg Delve', role: 'A young mole who wants to see the sky', look: PIP, leaveAct: 'Off to explore the tunnels', awayAct: 'Exploring the tunnels',
          present: pipHome, start: function () { return 'bed'; },
          spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.8, y: 4.2, face: 'down', act: 'Hopping about', wait: [600, 900] },
            bed: { x: 4.2, y: 4.8, face: 'down', anim: 'sit', act: 'On her bed, drawing the sky (again)', wait: [9000, 14000] },
            table: { x: 4.4, y: 3.2, face: 'left', anim: 'sit', act: 'At the table, eating toast and asking questions', wait: [6000, 9000] } },
          edges: { door: ['mid'], mid: ['door', 'bed', 'table'], bed: ['mid'], table: ['mid'] },
          next: function (at) { return at === 'bed' ? 'table' : 'bed'; },
          lines: { bed: ['"Blue. Bluer. There."'], table: ['"Can I have the dark toast? All of it?"'], mid: ['"Hop."'],
            click: ['"Is the sky warm? Is it wet? Does it go all the way round? Can you touch it? Have you touched it?"', '"Gran says not to bother you with questions. That was a question. Sorry. Is THAT a question?"'],
            arrive: ['"Home! Toast!"'], leave: ['"Exploring! Back for tea!"'] } }
      ]
    });
  })();

  // =================================================================== The old toolroom
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 100 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, tallyN = 0, pickN = 0;
    var BENCH = { x0: 2.6, y0: 3.4, x1: 4.6, y1: 4.4 }, CHEST = { x0: 4.8, y0: 0.3, x1: 5.7, y1: 1.0 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4303, door: { u0: DU }, noWindow: true, planks: ['#7a4430', '#8e5238', '#6a3a28', '#4a2a1e', '#a4644a'],
        wallPaint: function (Fn, D, len, lit, r2) {                               // all brick: the oldest room down here
          var WHt = 160, row, i; Fn(0, 0, len, WHt, D('#7a4430'));
          for (row = 0; row * 6 < WHt; row++) { Fn(0, row * 6 + 5, len, 1, D('#4a2a1e')); for (i = (row % 2) * 6; i < len; i += 12) { Fn(i, row * 6, 1, 6, D('#4a2a1e')); if (r2() < 0.3) Fn(i + 1, row * 6, 11, 5, D(r2() < 0.5 ? '#8e5238' : '#6a3a28')); } }
        },
        decor: function (WR, WL) {
          // tools on hooks along the right wall: big picks, big shovels, and one tiny pick
          WR.F(6, 36, 90, 56, '#3a2414'); WR.F(6, 90, 90, 2, '#5a3a20');                                  // a dark pegboard behind the tools
          for (var k = 0; k < 6; k++) {
            var u = 12 + k * 14, small = k === 4, top = small ? 80 : 86, len = small ? 16 : 40;
            WR.F(u + 4, top, 2, 3, '#c8c8d0'); WR.F(u + 4, top - len, 2, len, '#b08050'); WR.F(u + 5, top - len, 1, len, '#d0a070');
            if (k % 2 || small) { WR.F(u - (small ? 0 : 3), top - 3, small ? 10 : 16, 3, '#c8c8d0'); WR.F(u - (small ? 0 : 3), top - 1, small ? 10 : 16, 1, '#e8e8f0'); }
            else { WR.F(u, top - len - 8, 10, 9, '#a8a8b4'); WR.F(u + 1, top - len - 7, 3, 7, '#d8d8e0'); }
          }
          // the tally wall (left wall): rows and rows of tally marks, and a little sun at the very end
          for (k = 0; k < 7; k++) for (var j = 0; j < 9; j++) { WL.F(44 + j * 4, 50 + k * 6, 1, 4, '#e8dcc0'); if (j % 5 === 4) WL.F(43 + j * 4 - 12, 52 + k * 6, 13, 1, '#e8dcc0'); }
          WL.F(86, 88, 5, 5, '#f0c860');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      halo(gg, P(3, 2.5, 0)[0], P(3, 2.5, 0)[1] - 50, 120, '#ffd070', 0.25);
      box(g, BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 18, '#7a5232', '#5a3a20', '#4a2e18');
      var bn = P(3.6, 3.9, 18); R(g, bn[0] - 8, bn[1] - 4, 6, 3, '#8a8a96'); R(g, bn[0] + 2, bn[1] - 6, 4, 5, '#c8a040'); R(g, bn[0] + 3, bn[1] - 5, 2, 3, '#ffe8a0');
      add({ x: bn[0] - 26, y: bn[1] - 18, w: 52, h: 24, texts: ['A workbench, polished smooth by very old elbows. An old lamp on it, which the moles keep lit, "in case they come back for it."', 'Carved in the bench edge, small: lots of initials. Two of them are inside a little heart. The moles do not know what a heart means. They dust it extra carefully anyway.'] });
      box(g, CHEST.x0, CHEST.y0, CHEST.x1, CHEST.y1, 0, 16, '#6e4828', '#4a2e18', '#3a2010');
      var ch = P(5.2, 0.6, 16); add({ x: ch[0] - 18, y: ch[1] - 16, w: 36, h: 22, texts: ['An old chest of seeds, every packet labelled in faded ink: "GLOWCAP (WARM). GLOWCAP (BRIGHT). GLOWCAP (FOR READING)." Seeds for lamps? The moles have never opened it. "Not ours," says the lid.'] });
      // the tools on the wall, and the tiny pick (clue small-pick)
      var tp = W('R', 70 / 16, 0, 74);
      add({ x: tp[0] - 10, y: tp[1] - 14, w: 20, h: 26, fn: function (sc) {
        pickN++; dig('small-pick');
        sc.say(pickN === 1 ? 'Among the big picks hangs one tiny one: child-sized, the handle worn smooth by small hands. Carved into the handle: two letters, "E.B.", and a little griffin, wings up. Moles dig with their paws. Somebody small dug here with a pick.' : 'The tiny pick, child-sized. "E.B.," and a griffin. Old Grubb dusts it first, every morning, before anything else.', tp[0], tp[1] - 20, 'parch');
      } });
      var bt = W('R', 34 / 16, 0, 64); add({ x: bt[0] - 34, y: bt[1] - 30, w: 50, h: 50, texts: ['Big picks and shovels on iron hooks, far too big for any mole. Every one is clean, oiled, and labelled in mole writing: "NOT OURS. KEPT NICE."'] });
      // the tally wall (egg toolroom-tally)
      var tl = W('L', 62 / 16, 0, 68);
      art.eggs['toolroom-tally'] = { sx: tl[0], sy: tl[1] - 12 };
      var TALLY = ['A wall of tally marks: rows and rows, in fives, scratched into the brick, one for every day. At the top, in old letters: "DAYS UNTIL THE SKY IS KIND."', 'You count. Seven rows. Then a gap. Then seven more rows, in a different, smaller hand, as if somebody else took over the counting.', 'At the very end of the last row, instead of a mark, somebody drew a little sun, and next to it, in big happy letters: "UP!" And then no more marks at all.'];
      add({ x: tl[0] - 30, y: tl[1] - 26, w: 60, h: 44, fn: function (sc) { tallyN++; sc.say(TALLY[(tallyN - 1) % TALLY.length], tl[0], tl[1] - 30, 'parch'); if (tallyN === TALLY.length) sc.findEgg('toolroom-tally'); } });
      doorStatic(add, 'tool-door', 'under-toolroom', 'Out into the Crossways. Old Grubb closes the door behind you, softly, the way you close a book.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var GRU = mole('u-grubb', 0x6a5a4a, 0x8a8a8a, { hat: 0x8a8a8a, beard: 0xb8b0a8 });
    GW.Interior.addRoom({
      key: 'under-toolroom', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Old Toolroom', sub: 'The Crossways, Underneath', subClosed: 'Very old. Not ours. Kept tidy anyway.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No window. Just brick, and brick, laid by somebody who cared about brick.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Old Grubb', role: 'Keeper of the toolroom (mole)', look: GRU, leaveAct: 'Off for tea at Tuppence\'s', awayAct: 'At the tea burrow, or asleep',
        present: function (t) { return win(t, 0.36, 0.62); }, start: function () { return 'tools'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.8, y: 2.2, face: 'down', act: 'Looking about, very slowly', wait: [600, 900] },
          tools: { x: 4.2, y: 1.4, face: 'up', anim: 'reach', act: 'Dusting the tools on the wall, the tiny pick first', wait: [9000, 13000] },
          bench: { x: 2.0, y: 3.8, face: 'right', anim: 'reach', act: 'Polishing the old workbench', wait: [6000, 9000] } },
        edges: { door: ['mid'], mid: ['door', 'tools', 'bench'], tools: ['mid', 'bench'], bench: ['mid', 'tools'] },
        next: function (at) { return at === 'tools' ? 'bench' : 'tools'; },
        lines: { tools: ['"Dust. Dust. Tiny one first."'], bench: ['"Polish. Polish."'], mid: ['"Hm."'],
          click: ['"Old Grubb. I keep the toolroom. It isn\'t ours. We found it like this, tidy, waiting. So we keep it tidy, and waiting."', '"Whoever they were, they meant to come back for their lamp. You don\'t leave a lamp lit unless you mean to come back."'],
          arrive: ['"Morning, tools."'], leave: ['"Tea time."'] } }]
    });
  })();
})();
