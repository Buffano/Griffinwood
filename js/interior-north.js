/* Griffinwood Village - js/interior-north.js (v37)
 * Three rooms at Mossback Rise (js/mossback.js opens them):
 *   'north-lodge'    The Bramblecoat Lodge common room: the stone hearth, the long table and its pancake stack, a moose coat stand,
 *                    the guest book signed by goats (egg guest-book), and a door to the kitchen. Orvald by the fire in the evening,
 *                    Tumble on the rug.
 *   'north-kitchen'  The Lodge Kitchen: the stove, honey jars, hanging pans, and the pancakes (the seventh gets an eighth: egg
 *                    seventh-pancake). Hazel, except on the porch at dusk.
 *   'north-fishhut'  Ferris's Fishing Hut: rods, nets, his logbook, a cot, and the prize catch, a boot with a fish in it (egg boot-catch).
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
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(30,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function hts() { return GW.Heights || {}; }
  function clue(id) { try { if (GW.Mystery && GW.Mystery.clue) GW.Mystery.clue(id); } catch (e) { /* optional */ } }
  // stone walls: pale ashlar courses over a dark plinth, with the same pale waterline band as the rest of Velmarrow
  function stoneWalls(base, plinth) {
    return function (Fn, D, len, lit, r2) {
      var WHt = 160, i, row;
      Fn(0, 0, len, WHt, D(base[0]));
      for (row = 0; row * 8 < WHt; row++) { Fn(0, 26 + row * 8, len, 1, D(base[1])); for (i = (row % 2) * 9; i < len; i += 18) Fn(i, 26 + row * 8, 1, 8, D(base[1])); }
      for (i = 0; i < len * 3; i++) Fn(r2() * len | 0, 30 + (r2() * 120 | 0), 1, 1, D(base[2]));
      Fn(0, 0, len, 26, D(plinth[0])); for (i = 0; i < len; i += 12) Fn(i, 2, 1, 22, D(plinth[1]));
      Fn(0, 26, len, 2, D('#c8a040')); Fn(0, 4, len, 1, D('#8aa4c8'));
    };
  }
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
  function goRoomLater(from, to, ms) { setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === from) GW.Interior.go(to); } catch (e) { /* stays */ } }, ms || 600); }
  function mb() { return GW.Mossback || {}; }
  function logWalls(Fn, D, len, lit, r2) {          // log walls: round logs stacked, chinked, with knots
    var WHt = 160, row, i;
    for (row = 0; row * 7 < WHt; row++) { Fn(0, row * 7, len, 7, D(row % 2 ? '#7a5232' : '#8a6038')); Fn(0, row * 7 + 6, len, 1, D('#4a2e18')); Fn(0, row * 7 + 1, len, 1, D('#a07848')); }
    for (i = 0; i < len * 2; i++) Fn(r2() * len | 0, (r2() * 22 | 0) * 7 + 3, 2, 2, D('#5a3a20'));
  }
  function archDoor(F, u0, w, h, wood) {
    for (var z = 0; z < h + 3; z++) F(u0 - 2, z, w + 4, 1, '#4a2e18');
    for (z = 0; z < h; z++) F(u0, z, w, 1, z % 6 === 0 ? '#3a2010' : wood);
    F(u0 + w - 4, h * 0.45, 2, 2, '#c8a040');
  }

  // =================================================================== The Lodge Common Room
  (function () {
    var GEOM = { nx: 9, ny: 7, wh: 120 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, bookN = 0;
    var KDOOR = 100, HEARTH = { x0: 3.6, y0: 0.1, x1: 5.6, y1: 0.7 }, TABLE = { x0: 2.4, y0: 3.4, x1: 6.4, y1: 4.4 }, BOOK = { x0: 7.2, y0: 5.4, x1: 8.2, y1: 6.0 }, RUG = { x0: 3.2, y0: 1.2, x1: 6.0, y1: 2.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3701, door: { u0: DU }, noWindow: false, planks: ['#8a6038', '#7a5232', '#6a4428', '#4a2e18', '#a07848'],
        rug: function (ix, iy) { if (ix > RUG.x0 && ix < RUG.x1 && iy > RUG.y0 && iy < RUG.y1) return ((Math.floor(ix * 4) + Math.floor(iy * 4)) & 1) ? '#a83a2a' : '#c8a040'; return null; },
        wallPaint: logWalls,
        decor: function (WR, WL) {
          // the stone hearth and chimney breast (right wall), with the knitted antlers above
          WR.F(56, 0, 36, 120, '#6c6c78'); for (var z = 0; z < 120; z += 6) WR.F(56 + ((z / 6) % 2) * 6, z, 36, 1, '#52525c');
          WR.F(64, 4, 20, 22, '#1a1008'); WR.F(66, 6, 16, 8, '#ff9a40'); WR.F(68, 8, 12, 5, '#ffd060');
          WR.F(62, 72, 24, 3, '#e0c8a0'); WR.F(60, 75, 4, 10, '#e0c8a0'); WR.F(84, 75, 4, 10, '#e0c8a0'); WR.F(66, 80, 2, 6, '#c83a3a'); WR.F(80, 80, 2, 6, '#c83a3a');
          // the kitchen door (right wall)
          archDoor(WR.F, KDOOR, 18, 46, '#6a4428');
          // a big window on the left wall onto the lake, and a map of the mountain
          WL.F(60, 40, 30, 32, WL.D('#4a2e18')); WL.F(62, 42, 26, 28, '#8ab4d0'); WL.F(62, 60, 26, 10, '#5a7a6a'); WL.F(74, 42, 2, 28, WL.D('#4a2e18'));
          WL.F(16, 50, 26, 20, WL.D('#e8dcc0')); for (var k = 0; k < 6; k++) WL.F(20 + k * 3, 54 + Math.abs(3 - k) * 2, 3, 1, '#5a5a6a'); WL.F(28, 54, 2, 2, '#ffd060');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      halo(gg, P(4.6, 0.6, 0)[0], P(4.6, 0.6, 0)[1] - 20, 120, '#ff9a40', 0.55); art.flames.push([P(4.6, 0.5, 0)[0], P(4.6, 0.5, 0)[1] - 24, 4200]);
      box(g, HEARTH.x0, HEARTH.y0, HEARTH.x1, HEARTH.y1, 0, 6, '#8a8a96', '#6c6c78', '#52525c');
      // the long table with the pancake stack, benches either side
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 20, '#a07848', '#7a5232', '#5a3a20');
      box(g, TABLE.x0, TABLE.y0 - 0.5, TABLE.x1, TABLE.y0 - 0.2, 0, 10, '#8a6038', '#6a4428', '#4a2e18');
      box(g, TABLE.x0, TABLE.y1 + 0.2, TABLE.x1, TABLE.y1 + 0.5, 0, 10, '#8a6038', '#6a4428', '#4a2e18');
      var pc = P(4.4, 3.9, 20); for (i = 0; i < 6; i++) ell(g, pc[0], pc[1] - i * 2, 8, 3, i % 2 ? '#d8a050' : '#e8b868'); ell(g, pc[0], pc[1] - 12, 4, 2, '#f0d060');
      add({ x: pc[0] - 14, y: pc[1] - 22, w: 28, h: 26, texts: ['A stack of pancakes the height of a small bear cub, dripping honey. Nobody ever finishes it. Hazel just keeps adding.'] });
      // a coat stand shaped like a moose, an armchair by the fire
      var ms = P(1.0, 1.2, 0); L.line(g, ms[0], ms[1], ms[0], ms[1] - 48, '#5a3a20'); for (i = -1; i <= 1; i += 2) { L.line(g, ms[0], ms[1] - 44, ms[0] + i * 10, ms[1] - 54, '#5a3a20'); L.line(g, ms[0] + i * 6, ms[1] - 48, ms[0] + i * 8, ms[1] - 56, '#5a3a20'); } ell(g, ms[0] + 6, ms[1] - 36, 5, 3, '#c83a3a');
      add({ x: ms[0] - 14, y: ms[1] - 58, w: 28, h: 58, texts: ['A coat stand carved like a moose. Somebody has hung a scarf on its antlers. It looks very pleased with itself.'] });
      box(g, 6.6, 1.0, 7.4, 1.8, 0, 12, '#a83a2a', '#883020', '#682418'); box(g, 7.2, 1.0, 7.4, 1.8, 12, 28, '#b84a3a', '#883020', '#682418');
      // the guest book on its lectern (egg)
      box(g, BOOK.x0, BOOK.y0, BOOK.x1, BOOK.y1, 0, 22, '#7a5232', '#5a3a20', '#4a2e18');
      var bk = P(7.7, 5.7, 22); R(g, bk[0] - 8, bk[1] - 4, 16, 6, '#f0e6d0'); R(g, bk[0], bk[1] - 4, 1, 6, '#8a7a6a'); for (i = 0; i < 3; i++) { R(g, bk[0] - 6 + i * 2, bk[1] - 2, 1, 1, '#3a2a1a'); R(g, bk[0] + 3 + i * 2, bk[1] - 1, 1, 1, '#3a2a1a'); }
      art.eggs['guest-book'] = { sx: bk[0], sy: bk[1] - 8 };
      var bz = (function () { var a = P(BOOK.x0, BOOK.y1, 26), b = P(BOOK.x1, BOOK.y0, 0); return { x: Math.min(a[0], b[0]) - 6, y: a[1] - 20, w: Math.abs(b[0] - a[0]) + 12, h: 44 }; })();
      add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, fn: function (sc) {
        bookN++;
        if (bookN === 1 || bookN % 3 === 0) { sc.say('The lodge guest book. "Lovely stay! - Tibbs." "Pancakes 10/10 - Pim (owes for 3)." And then a whole page of small muddy hoofprints, very neatly in a row, each with a little chewed corner. The Hat Goats have signed in. Every one of them. Several times.', bk[0], bk[1] - 20, 'parch'); sc.findEgg('guest-book'); return; }
        sc.say('The guest book. The oldest entry, in tiny careful runes: "Passing through. Nice fire. - a dwarf, going home." The ink is very, very old.', bk[0], bk[1] - 20, 'parch');
      } });
      var kd = W('R', (KDOOR + 9) / 16, 0, 0);
      add({ id: 'kitchen-in', x: kd[0] - 14, y: kd[1] - 52, w: 28, h: 50, fn: function (sc) { sc.say('Through to the kitchen. The smell of pancakes doubles.', kd[0], kd[1] - 58, 'parch'); L.sfx('door'); goRoomLater('north-lodge', 'north-kitchen', 550); } });
      doorStatic(add, 'lodge-door', 'north-lodge', 'Out onto the porch, into the cool pine air.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var ORV = L.prep({ key: 'n-orvald', custom: GW.RoadTrip && GW.RoadTrip.roomPerson && GW.RoadTrip.roomPerson(function () { return mb().LOOKS.orvald; }), skin: 0x7a4e2a, hair: 0x5a3a20, dress: 0xc83a3a, hem: 0x3a3a4a, shawl: 0x5a3a2a, shoe: 0x2a1a10, hat: 0x3a5a3a, beard: 0x5a3a20, short: true, apron: null, glasses: false, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    var TUM = L.prep({ key: 'n-tumble', custom: GW.RoadTrip && GW.RoadTrip.roomPerson && GW.RoadTrip.roomPerson(function () { return mb().LOOKS.tumble; }), skin: 0x9a6a3a, hair: 0x7a5030, dress: 0x4a6a9a, hem: 0x3a3a4a, shawl: 0x4a6a9a, shoe: 0x3a2414, hat: 0xe0bc54, beard: null, short: true, apron: null, glasses: false, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'north-lodge', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Bramblecoat Lodge', sub: 'Mossback Rise', subClosed: 'The fire, the pancakes, and the guest book.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the big window: Larch Lake, perfectly still, with the mountains standing upside down in it.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [
        { name: 'Orvald Bramblecoat', role: 'Woodcutter of the Lodge (bear folk)', look: ORV, leaveAct: 'Out to the woodpile', awayAct: 'At the woodpile, or asleep',
          present: function (t) { return win(t, 0.66, 0.95) && !(mb().orvaldOut ? mb().orvaldOut(t) : false); }, start: function () { return 'fire'; },
          spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 2.4, face: 'down', act: 'Crossing the room, slowly', wait: [600, 900] },
            fire: { x: 6.2, y: 2.0, face: 'left', anim: 'sit', act: 'By the fire in his armchair, humming, very low', wait: [10000, 15000] },
            table: { x: 4.6, y: 2.9, face: 'down', anim: 'reach', act: 'At the long table, eating a pancake, very carefully', wait: [6000, 9000] } },
          edges: { door: ['mid'], mid: ['door', 'fire', 'table'], fire: ['mid', 'table'], table: ['mid', 'fire'] },
          next: function (at) { return at === 'fire' ? 'table' : 'fire'; },
          lines: { fire: ['"Hm." (Orvald is enjoying the fire. Very much.)'], table: ['"Hm. Good pancake."'], mid: ['"Hm."'],
            click: ['"Orvald. Hm. You saw the star? Hm. I saw it. Warm night. Very warm. Then it went into the mountain, and the mountain went... hm... glowy."'],
            arrive: ['"Hm. Home."'], leave: ['"Wood."'] } },
        { name: 'Tumble Bramblecoat', role: 'Bear cub, collector of star rocks', look: TUM, leaveAct: 'Out to chase the goats', awayAct: 'Chasing the Hat Goats',
          present: function (t) { return win(t, 0.70, 0.90); }, start: function () { return 'rug'; },
          spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.0, y: 5.4, face: 'down', act: 'Running round the table', wait: [400, 700] },
            rug: { x: 4.6, y: 1.9, face: 'down', anim: 'sit', act: 'On the rug by the fire, sorting his star rocks', wait: [7000, 10000] },
            window: { x: 1.0, y: 4.6, face: 'left', act: 'At the window, looking for goats', wait: [4000, 6000] } },
          edges: { door: ['mid'], mid: ['door', 'rug', 'window'], rug: ['mid'], window: ['mid'] },
          next: function (at) { return at === 'rug' ? 'window' : 'rug'; },
          lines: { rug: ['"This one\'s a star rock. And this one. And this one."'], window: ['"I can see a goat! It has my HAT."'], mid: ['"Wheee!"'],
            click: ['"When I grow up I\'m going to climb the mountain and find the star and bring it home and keep it in a jar. A big jar. With holes in."'],
            arrive: ['"Is it pancakes?"'], leave: ['"GOATS!"'] } }
      ]
    });
  })();

  // =================================================================== The Lodge Kitchen
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 110 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, pancN = 0;
    var STOVE = { x0: 0.3, y0: 0.3, x1: 1.8, y1: 1.0 }, BENCH = { x0: 2.4, y0: 0.25, x1: 5.4, y1: 0.85 }, TABLE = { x0: 2.0, y0: 2.6, x1: 4.0, y1: 3.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3702, door: { u0: DU }, noWindow: false, planks: ['#8a6038', '#7a5232', '#6a4428', '#4a2e18', '#a07848'],
        wallPaint: logWalls,
        decor: function (WR, WL) {
          for (var k = 0; k < 6; k++) { WR.F(40 + k * 8, 70, 6, 8, k % 2 ? '#c8a040' : '#e0b050'); WR.F(40 + k * 8, 69, 6, 1, '#6a4428'); }            // honey jars
          WR.F(38, 68, 52, 1, '#4a2e18');
          for (k = 0; k < 4; k++) { WL.F(56 + k * 9, 62, 6, 6, '#8a8a96'); WL.F(58 + k * 9, 68, 2, 4, '#5a3a20'); }                                    // hanging pans
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      box(g, STOVE.x0, STOVE.y0, STOVE.x1, STOVE.y1, 0, 22, '#3a3a42', '#2a2a30', '#1a1a20');
      var sv = P(1.0, 0.65, 22); ell(g, sv[0] - 8, sv[1] - 2, 7, 3, '#5a5a62'); ell(g, sv[0] + 8, sv[1] - 4, 7, 3, '#5a5a62'); ell(g, sv[0] - 8, sv[1] - 3, 5, 2, '#e8b868');
      halo(gg, sv[0], sv[1] + 10, 50, '#ff9a40', 0.4); art.flames.push([sv[0], sv[1] + 8, 5000]);
      box(g, BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 22, '#a07848', '#7a5232', '#5a3a20');
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 18, '#a07848', '#7a5232', '#5a3a20');
      var pc = P(3.0, 3.1, 18); for (i = 0; i < 7; i++) ell(g, pc[0], pc[1] - i * 2, 7, 3, i % 2 ? '#d8a050' : '#e8b868');
      art.eggs['seventh-pancake'] = { sx: pc[0], sy: pc[1] - 18 };
      add({ x: pc[0] - 16, y: pc[1] - 26, w: 32, h: 30, fn: function (sc) {
        pancN++;
        if (pancN >= 7 && pancN % 7 === 0) { sc.say('You take another pancake. Hazel, without even turning round from the stove: "That\'s your seventh." A pause. "Have an eighth." An eighth pancake lands on your plate. It is the best one yet.', pc[0], pc[1] - 30, 'parch'); sc.findEgg('seventh-pancake'); return; }
        sc.say(['You take a pancake. It is warm and golden and dripping honey.', '"Go on, have another," says Hazel. You do.', 'Another pancake. You are not sure how many that is now. Hazel is counting.'][pancN % 3] + ' (' + (pancN % 7) + ')', pc[0], pc[1] - 30, 'parch');
      } });
      var dd = W('L', DOORY, 0, 0);
      add({ id: 'lodge-back', x: dd[0] - 14, y: dd[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) { sc.say('Back through to the common room and the fire.', dd[0], dd[1] - 62, 'parch'); L.sfx('door'); goRoomLater('north-kitchen', 'north-lodge', 550); } });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var HAZ = L.prep({ key: 'n-hazel', custom: GW.RoadTrip && GW.RoadTrip.roomPerson && GW.RoadTrip.roomPerson(function () { return mb().LOOKS.hazel; }), skin: 0x8a5a32, hair: 0x6a4226, dress: 0xa85a3a, hem: 0xf0e0b0, shawl: 0xc85a3a, shoe: 0x3a2414, hat: 0xc85a3a, beard: null, short: false, apron: 0xf0e8d8, glasses: false, pin: 0xe0bc54, sprig: 0x5a3a2a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'north-kitchen', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Lodge Kitchen', sub: 'The Bramblecoat Lodge', subClosed: 'Pans, honey, and a stack of pancakes.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Steam on the window, and through it, pines.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Hazel Bramblecoat', role: 'Keeper of the Bramblecoat Lodge (bear folk)', look: HAZ, leaveAct: 'Out to the porch to call everyone in', awayAct: 'On the porch, calling everyone in for supper',
        present: function (t) { return win(t, 0.20, 0.95) && !(mb().hazelOut ? mb().hazelOut(t) : win(t, 0.70, 0.80)); }, start: function () { return 'stove'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.2, y: 1.8, face: 'down', act: 'Bustling about the kitchen', wait: [500, 800] },
          stove: { x: 1.2, y: 1.5, face: 'up', anim: 'reach', act: 'At the stove, flipping pancakes (she never stops)', wait: [8000, 12000] },
          bench: { x: 3.8, y: 1.3, face: 'up', anim: 'reach', act: 'At the bench, mixing more batter', wait: [5000, 8000] } },
        edges: { door: ['mid'], mid: ['door', 'stove', 'bench'], stove: ['mid', 'bench'], bench: ['mid', 'stove'] },
        next: function (at) { return at === 'stove' ? 'bench' : 'stove'; },
        lines: { stove: ['"Flip! There. Perfect."'], bench: ['"More batter. Always more batter."'], mid: ['"Sit, sit! Eat!"'],
          click: ['"Hazel Bramblecoat! Sit down, you\'re making the place look untidy. Pancake? Of course pancake."', '"The star? Lit up the kitchen like midday. I burnt a whole batch looking at it. First time in thirty years."'],
          arrive: ['"Right! Where was I. Pancakes."'], leave: ['"SUPPER!" (You can hear it from the lake.)'] } }]
    });
  })();

  // =================================================================== Ferris's Fishing Hut
  (function () {
    var GEOM = { nx: 5, ny: 4, wh: 100 }, DU = 26, DOORY = DU / 16 + 0.75, ART = null, bootN = 0;
    var COT = { x0: 2.8, y0: 2.6, x1: 4.6, y1: 3.4 }, STOVE = { x0: 0.3, y0: 0.3, x1: 0.9, y1: 0.9 }, DESK = { x0: 2.0, y0: 0.25, x1: 3.4, y1: 0.8 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3703, door: { u0: DU }, noWindow: true, planks: ['#7a6a52', '#6a5a44', '#5a4a36', '#3a3024', '#9a8a6a'],
        wallPaint: function (Fn, D, len) { Fn(0, 0, len, 160, D('#7a6a52')); for (var u = 0; u < len; u += 8) Fn(u, 0, 1, 160, D('#4a3e2e')); },
        decor: function (WR, WL) {
          // the prize catch: a boot, mounted on a plaque, with a small fish in it
          WR.F(20, 56, 22, 18, '#6a4428'); WR.F(24, 60, 8, 10, '#3a2a1a'); WR.F(24, 60, 14, 4, '#3a2a1a'); WR.F(28, 66, 6, 3, '#a8c8e8'); WR.F(33, 67, 2, 2, '#1a1a1e');
          // rods and nets
          for (var k = 0; k < 3; k++) WR.F(54 + k * 5, 20, 1, 60, '#8a6036'); for (k = 0; k < 10; k++) WL.F(30 + (k % 5) * 4, 50 + Math.floor(k / 5) * 6, 3, 1, '#c8b48a');
          WL.F(50, 40, 16, 18, WL.D('#3a3024')); WL.F(52, 42, 12, 14, '#8ab4d0');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      var bt = W('R', 31 / 16, 0, 65);
      art.eggs['boot-catch'] = { sx: bt[0], sy: bt[1] };
      add({ x: bt[0] - 18, y: bt[1] - 16, w: 36, h: 30, fn: function (sc) { bootN++; sc.say(bootN % 2 ? 'Ferris\'s prize catch, mounted on a plaque: a boot. Caught in Larch Lake, twelve years ago. If you look closely, a small fish is living in the boot. It looks out at you. It seems happy there.' : 'The plaque says "THE ONE THAT DIDN\'T GET AWAY." The fish in the boot blows a bubble.', bt[0], bt[1] - 24, 'parch'); sc.findEgg('boot-catch'); } });
      box(g, STOVE.x0, STOVE.y0, STOVE.x1, STOVE.y1, 0, 18, '#3a3a42', '#2a2a30', '#1a1a20');
      var sv = P(0.6, 0.6, 18); halo(gg, sv[0], sv[1] + 10, 40, '#ff9a40', 0.35); art.flames.push([sv[0], sv[1] + 8, 4500]);
      box(g, COT.x0, COT.y0, COT.x1, COT.y1, 0, 9, '#5a6a5a', '#4a3e2e', '#3a3024'); box(g, COT.x0, COT.y0 + 0.1, COT.x0 + 0.5, COT.y1 - 0.1, 9, 12, '#e8e0d0', '#c8c0b0', '#b8b0a0');
      art.sleepBed = { x0: COT.x0, y0: COT.y0, x1: COT.x1, y1: COT.y1 };
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 18, '#7a5232', '#5a3a20', '#4a2e18');
      var lg = P(2.7, 0.55, 18); R(g, lg[0] - 6, lg[1] - 3, 12, 5, '#f0e6d0'); R(g, lg[0] - 4, lg[1] - 2, 8, 1, '#3a2a1a');
      add({ x: lg[0] - 16, y: lg[1] - 16, w: 32, h: 22, texts: ['Ferris\'s logbook. "Fish caught: 0. Boots caught: 1 (historic). Stars seen: 1. Seen in the lake FIRST, then the sky. Backwards. Must tell someone." He has underlined "backwards" four times.'] });
      doorStatic(add, 'fishhut-door', 'north-fishhut', 'Out onto the shore. The lake is very still.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var FER = L.prep({ key: 'n-ferris', custom: GW.RoadTrip && GW.RoadTrip.roomPerson && GW.RoadTrip.roomPerson(function () { return mb().LOOKS.ferris; }), skin: 0xd8a888, hair: 0x9a9aa0, dress: 0x4a6a5a, hem: 0x3a3a3a, shawl: 0x3a5a6a, shoe: 0x2a2a2a, hat: 0x3a5a6a, beard: 0x9a9aa0, short: true, apron: null, glasses: false, pin: 0xc8a040, sprig: 0x3a3a3a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'north-fishhut', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'Ferris\'s Fishing Hut', sub: 'Larch Lake', subClosed: 'Rods, nets, a boot on the wall.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the little window: the jetty, the rowing boat, and the lake.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Ferris Pike', role: 'The fisher of Larch Lake', look: FER, leaveAct: 'Out to the jetty', awayAct: 'Fishing off the jetty',
        present: function (t) { return !(mb().ferrisOut ? mb().ferrisOut(t) : (win(t, 0.22, 0.32) || win(t, 0.66, 0.78))); }, start: function () { return 'desk'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.8, y: 2.0, face: 'down', act: 'Pottering about the hut', wait: [500, 800] },
          desk: { x: 2.6, y: 1.4, face: 'up', anim: 'reach', act: 'Writing in his logbook ("backwards", underlined)', wait: [8000, 12000] },
          cot: { x: 3.6, y: 2.2, face: 'down', anim: 'sit', act: 'On his cot, mending a net', wait: [8000, 12000] } },
        edges: { door: ['mid'], mid: ['door', 'desk', 'cot'], desk: ['mid', 'cot'], cot: ['mid', 'desk'] },
        next: function (at) { return at === 'desk' ? 'cot' : 'desk'; },
        lines: { desk: ['"Backwards. Water first, then sky. Write it down, Ferris."'], cot: ['"Mending nets. For the fish I don\'t catch."'], mid: ['"Mind the bait. It bites. Well. It wriggles."'],
          click: ['"Ferris Pike. I saw that star in the lake before I saw it in the sky. Write that down. I did."', '"See the boot? Twelve years. Best day of my life. The fish moved in later."'],
          arrive: ['"Home. Kettle."'], leave: ['"Off to not catch fish."'] } }]
    });
  })();
})();
