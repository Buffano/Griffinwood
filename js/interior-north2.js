/* Griffinwood Village - js/interior-north2.js (v38)
 * Three rooms on the Road North (js/bellmeadow.js and js/corkscrew.js open them):
 *   'bell-bothy'    Ambrose Hale's stone bothy at Bellmeadow: the goat-shaped kettle (egg goat-kettle), the counting song sheet
 *                   (egg song-sheet), and on the shelf the warm brass lantern (Falling Star clue warm-lantern). Ambrose, when not out.
 *   'cork-winch'    The Winch House at the top of the Corkscrew lift: the great wheel, the winch log (egg winch-log); the third ride
 *                   up gets a wave and the bell (egg lift-bell). Gussie Pell, the winch-keeper, 0.22-0.90.
 *   'cork-shelter'  The Cliff Shelter at the cliff foot: a bench, a trail map carved in stone, and travellers' messages.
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


  function stoneRoom(base) {                       // rough stone walls: irregular courses, pale mortar
    return function (Fn, D, len, lit, r2) {
      var WHt = 160, row, i; Fn(0, 0, len, WHt, D(base[0]));
      for (row = 0; row * 9 < WHt; row++) { Fn(0, row * 9, len, 1, D(base[2])); for (i = (row % 2) * 7 + (r2() * 4 | 0); i < len; i += 10 + (r2() * 8 | 0)) Fn(i, row * 9, 1, 9, D(base[2])); }
      for (i = 0; i < len * 3; i++) Fn(r2() * len | 0, r2() * WHt | 0, 2, 1, D(base[1]));
    };
  }
  function ck() { return GW.Corkscrew || {}; }
  function bmw() { return GW.Bellmeadow || {}; }
  function starClue(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }

  // =================================================================== Ambrose's Bothy (Bellmeadow)
  (function () {
    var GEOM = { nx: 5, ny: 4, wh: 100 }, DU = 26, DOORY = DU / 16 + 0.75, ART = null, sheetN = 0, kettleN = 0;
    var COT = { x0: 2.8, y0: 2.6, x1: 4.6, y1: 3.4 }, HEARTH = { x0: 2.0, y0: 0.15, x1: 3.2, y1: 0.7 }, SHELF = { x0: 3.8, y0: 0.2, x1: 4.7, y1: 0.7 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3801, door: { u0: DU }, noWindow: false, planks: ['#8a8072', '#7a7062', '#6a6054', '#4a4238', '#9a9082'],
        wallPaint: stoneRoom(['#8a8a86', '#9e9e98', '#5a5a56']),
        decor: function (WR, WL) {
          // the crook rack (left wall): three crooks and a spare bell
          for (var k = 0; k < 3; k++) { WL.F(30 + k * 8, 20, 2, 62, '#7a5232'); WL.F(30 + k * 8, 80, 6, 2, '#7a5232'); WL.F(34 + k * 8, 76, 2, 4, '#7a5232'); }
          WL.F(60, 60, 5, 5, '#e0bc54'); WL.F(62, 58, 1, 2, '#5a3a1a');
          // the song sheet (right wall): forty verses, many crossings-out
          WR.F(14, 50, 26, 34, '#f0e6d0'); for (k = 0; k < 9; k++) { WR.F(17, 53 + k * 3, 18 - (k % 3) * 3, 1, '#5a4a3a'); if (k % 2) WR.F(16, 53 + k * 3, 20, 1, '#a83a2a'); }
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, HEARTH.x0, HEARTH.y0, HEARTH.x1, HEARTH.y1, 0, 16, '#6c6c78', '#52525c', '#3a3a42');
      var hp = P(2.6, 0.45, 16); halo(gg, hp[0], hp[1] + 12, 50, '#ff9a40', 0.4); art.flames.push([hp[0], hp[1] + 10, 4800]);
      // the goat-shaped kettle on the hearth (egg goat-kettle)
      ell(g, hp[0], hp[1] - 4, 6, 4, '#8a8a96'); R(g, hp[0] + 5, hp[1] - 7, 4, 2, '#8a8a96'); R(g, hp[0] - 3, hp[1] - 10, 1, 3, '#5a5a66'); R(g, hp[0] + 1, hp[1] - 10, 1, 3, '#5a5a66'); R(g, hp[0] - 7, hp[1] - 4, 2, 1, '#5a5a66');
      art.eggs['goat-kettle'] = { sx: hp[0], sy: hp[1] - 14 };
      add({ x: hp[0] - 16, y: hp[1] - 20, w: 32, h: 24, fn: function (sc) {
        kettleN++;
        if (kettleN % 2 === 0) { sc.say('The kettle comes to the boil and, instead of whistling, goes "MEEEEH." Outside, forty bells answer it. Ambrose, without looking up: "Tea\'s ready."', hp[0], hp[1] - 24, 'parch'); sc.findEgg('goat-kettle'); return; }
        sc.say('A kettle shaped like a goat, on the hearth, beginning to hum. Its spout is a goat\'s nose. It looks at you.', hp[0], hp[1] - 24, 'parch');
      } });
      // the song sheet (egg song-sheet)
      var ss = W('R', 27 / 16, 0, 66);
      art.eggs['song-sheet'] = { sx: ss[0], sy: ss[1] - 10 };
      add({ x: ss[0] - 18, y: ss[1] - 22, w: 36, h: 40, fn: function (sc) {
        sheetN++;
        if (sheetN % 2 === 0) { sc.say('At the very bottom of the song sheet, in fresh ink, a new verse: "Forty-one, the one that got away, in a hat, by the lake, on a sunny day." It is the only verse with no crossings-out.', ss[0], ss[1] - 30, 'parch'); sc.findEgg('song-sheet'); return; }
        sc.say('Ambrose\'s counting song. Verse one: "One for the brown one, two for the white..." Verse forty: "...and forty for the one at the back, who is always at the back." Most of the verses have been crossed out and rewritten. Several times.', ss[0], ss[1] - 30, 'parch');
      } });
      // the shelf, and on it the warm brass lantern (clue warm-lantern)
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 26, '#7a5232', '#5a3a20', '#4a2e18');
      var lt = P(4.25, 0.45, 26); R(g, lt[0] - 3, lt[1] - 10, 6, 9, '#c8a040'); R(g, lt[0] - 2, lt[1] - 9, 4, 6, '#ffe8a0'); R(g, lt[0] - 4, lt[1] - 11, 8, 1, '#8a6020'); R(g, lt[0] - 1, lt[1] - 13, 2, 2, '#8a6020');
      halo(gg, lt[0], lt[1] - 6, 30, '#ffd070', 0.45);
      add({ x: lt[0] - 14, y: lt[1] - 24, w: 28, h: 28, fn: function (sc) {
        sc.say('On the shelf, a small brass lantern, very finely made, with tiny runes round the top. There is no wick in it and no oil, but it glows, faintly gold, and when you hold your hand near it, it is warm. "Found it in the grass, the morning after the star," says the note beside it, in Ambrose\'s hand. "Not mine. Too fancy."', lt[0], lt[1] - 28, 'parch');
        starClue('warm-lantern');
      } });
      // the cot
      box(g, COT.x0, COT.y0, COT.x1, COT.y1, 0, 9, '#6a7a4a', '#4a4238', '#3a3228'); box(g, COT.x0, COT.y0 + 0.1, COT.x0 + 0.5, COT.y1 - 0.1, 9, 12, '#e8e0d0', '#c8c0b0', '#b8b0a0');
      art.sleepBed = { x0: COT.x0, y0: COT.y0, x1: COT.x1, y1: COT.y1 };
      doorStatic(add, 'bothy-door', 'bell-bothy', 'Out into the meadow. Somewhere, forty bells.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var AMB = L.prep({ key: 'n-ambrose', custom: GW.RoadTrip && GW.RoadTrip.roomPerson && GW.RoadTrip.roomPerson(function () { return bmw().LOOK; }), skin: 0xd8a888, hair: 0xc8c0b0, dress: 0x8a6a4a, hem: 0x4a4a3a, shawl: 0x6a7a4a, shoe: 0x3a2414, hat: 0x6a7a4a, beard: 0xc8c0b0, short: false, apron: null, glasses: false, pin: 0xe0bc54, sprig: 0x4a4a3a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'bell-bothy', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Shepherd\'s Bothy', sub: 'Bellmeadow', subClosed: 'A stone hut, a goat-shaped kettle, and forty verses.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the little window: the meadow, the goats, and the peak, very close.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Ambrose Hale', role: 'Shepherd of Bellmeadow (counts by song)', look: AMB, leaveAct: 'Out to the pasture to count', awayAct: 'Out in the pasture, counting his goats by song',
        present: function (t) { return !(bmw().ambroseOut ? bmw().ambroseOut(t) : win(t, 0.26, 0.76)); }, start: function () { return 'hearth'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.8, y: 2.0, face: 'down', act: 'Pottering about the bothy, humming verse nine', wait: [500, 800] },
          hearth: { x: 2.6, y: 1.4, face: 'up', anim: 'sit', act: 'By the hearth, waiting for the goat kettle', wait: [8000, 12000] },
          cot: { x: 3.6, y: 2.2, face: 'down', anim: 'sit', act: 'On his cot, rewriting verse twenty-two', wait: [8000, 12000] } },
        edges: { door: ['mid'], mid: ['door', 'hearth', 'cot'], hearth: ['mid', 'cot'], cot: ['mid', 'hearth'] },
        next: function (at) { return at === 'hearth' ? 'cot' : 'hearth'; },
        lines: { hearth: ['"Kettle\'ll bleat in a minute."'], cot: ['"Twenty-two. The one with the spot. Or was that twenty-three."'], mid: ['"Mind the crooks."'],
          click: ['"Ambrose Hale. Shepherd. Forty goats. Thirty-seven, at the moment. Three went down the mountain with hats on. I don\'t ask."', '"That lantern? Found it in the grass after the star came down. It\'s warm. It\'s been warm a month. I don\'t ask about that either."'],
          arrive: ['"Home. Kettle."'], leave: ['"Right. One for the brown one..."'] } }]
    });
  })();

  // =================================================================== The Winch House (top of the Corkscrew lift)
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 110 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null;
    var WHEEL = { x0: 3.6, y0: 0.2, x1: 5.6, y1: 1.0 }, DESK = { x0: 0.3, y0: 3.7, x1: 1.2, y1: 4.75 }, BENCH = { x0: 2.4, y0: 3.8, x1: 4.6, y1: 4.5 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3802, door: { u0: DU }, noWindow: true, planks: ['#8a6038', '#7a5232', '#6a4428', '#4a2e18', '#a07848'],
        wallPaint: logWalls,
        decor: function (WR, WL) {
          // the great winch wheel (right wall), with its rope going out through a hole in the floor
          for (var a = 0; a < 24; a++) { var an = a / 24 * Math.PI * 2; WR.F(56 + Math.round(Math.cos(an) * 22), 60 + Math.round(Math.sin(an) * 22), 4, 4, '#c8a070'); WR.F(57 + Math.round(Math.cos(an) * 22), 61 + Math.round(Math.sin(an) * 22), 2, 2, '#3a2414'); }
          for (a = 0; a < 6; a++) { var an2 = a / 6 * Math.PI; for (var r = -20; r <= 20; r += 2) WR.F(57 + Math.round(Math.cos(an2) * r), 61 + Math.round(Math.sin(an2) * r), 2, 2, '#e0c08a'); }
          WR.F(54, 57, 8, 8, '#8a8a96'); WR.F(56, 59, 4, 4, '#c8c8d0'); WR.F(57, 26, 1, 34, '#3a2414');
          // a big window (left wall) straight down the cliff
          WL.F(40, 36, 40, 36, WL.D('#4a2e18')); WL.F(42, 38, 36, 32, '#8ab4d0'); WL.F(42, 60, 36, 10, '#6a9844'); WL.F(60, 38, 2, 32, WL.D('#4a2e18'));
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, WHEEL.x0, WHEEL.y0, WHEEL.x1, WHEEL.y1, 0, 14, '#6a4428', '#4a2e18', '#3a2010');
      var wp = W('R', 57 / 16, 0, 61);
      add({ x: wp[0] - 30, y: wp[1] - 30, w: 60, h: 60, texts: ['The great winch wheel, taller than a door, with a crank handle worn smooth. The rope runs down through a hole in the floor and all the way down the cliff. "Don\'t lean on it," says a sign. Someone has drawn a small sad face on the sign.'] });
      // the logbook on the desk (egg winch-log), the tea flask
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 18, '#7a5232', '#5a3a20', '#4a2e18');
      var lg = P(0.75, 4.05, 18); R(g, lg[0] - 6, lg[1] - 3, 12, 5, '#f0e6d0'); R(g, lg[0] - 4, lg[1] - 2, 8, 1, '#3a2a1a');
      var fk = P(0.7, 4.5, 18); R(g, fk[0] - 2, fk[1] - 9, 4, 9, '#3a6a5a'); R(g, fk[0] - 2, fk[1] - 10, 4, 1, '#c8c8d0');
      art.eggs['winch-log'] = { sx: lg[0], sy: lg[1] - 8 };
      var logN = 0;
      add({ x: lg[0] - 16, y: lg[1] - 16, w: 32, h: 22, fn: function (sc) {
        logN++;
        if (logN % 2 === 0) { sc.say('The last line in the winch log, in a much rounder hand than the rest: "Raised: 1 walker. Seemed nice. Rang the bell properly." Gussie has drawn a little star next to it.', lg[0], lg[1] - 24, 'parch'); sc.findEgg('winch-log'); return; }
        sc.say('The winch log. "Raised this month: 3 goats (in hats), 1 cheese (enormous), 1 peddler (twice, wanted to try it again), 0 dwarves. Dwarves use the stairs. Dwarves ALWAYS use the stairs."', lg[0], lg[1] - 24, 'parch');
      } });
      art.eggs['lift-bell'] = { sx: P(3.6, 1.2, 0)[0], sy: P(3.6, 1.2, 0)[1] - 40 };
      box(g, BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 10, '#8a6038', '#6a4428', '#4a2e18');
      // the way down: the basket again
      var d = W('L', DOORY, 0, 0);
      add({ id: 'winch-down', x: d[0] - 14, y: d[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) {
        sc.say('Back into the basket, and down you go, slowly, past the swifts and the waterfall and the long black streak on the rock, all the way to the bottom.', d[0], d[1] - 58, 'parch'); L.sfx('door');
        setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'cork-winch') GW.Interior.close(); } catch (e) { /* stays */ } }, 900);
      } });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var GUS = L.prep({ key: 'n-gussie', skin: 0xc89070, hair: 0x6a3a2a, dress: 0x4a6a8a, hem: 0x3a3a4a, shawl: 0xc8a040, shoe: 0x3a2414, hat: 0xc83a3a, beard: null, short: false, apron: 0x8a7a5a, glasses: false, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'cork-winch', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Winch House', sub: 'Top of the Corkscrew', subClosed: 'A great wheel, a rope, and a very long way down.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the window: straight down. The meadows, tiny. The road, a thread. A goat, a dot.'; },
      build: function (sc) {
        ambOn(sc);
        var n = ck().arrived ? ck().arrived() : 1;
        if (n === 3) setTimeout(function () { try { var e = sc.art.eggs['lift-bell']; sc.say('Third time up! Gussie Pell rings the top bell three times, waves her cap, and writes you in the log. "Regular!" she says. "Next one\'s on the house." (They are all on the house.)', e.sx, e.sy, 'parch'); sc.findEgg('lift-bell'); } catch (e2) { /* fine */ } }, 900);
      },
      tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Gussie Pell', role: 'Winch-keeper of the Corkscrew lift', look: GUS, leaveAct: 'Off down the stairs for the night', awayAct: 'Gone home for the night (the winch is tied off)',
        present: function (t) { return ck().keeperOn ? ck().keeperOn(t) : win(t, 0.22, 0.90); }, start: function () { return 'wheel'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 2.4, face: 'down', act: 'Checking the rope', wait: [500, 800] },
          wheel: { x: 3.4, y: 1.6, face: 'up', anim: 'reach', act: 'At the winch wheel, cranking', wait: [8000, 12000] },
          bench: { x: 3.4, y: 3.4, face: 'down', anim: 'sit', act: 'On the bench with her tea flask, watching the swifts', wait: [7000, 10000] } },
        edges: { door: ['mid'], mid: ['door', 'wheel', 'bench'], wheel: ['mid', 'bench'], bench: ['mid', 'wheel'] },
        next: function (at) { return at === 'wheel' ? 'bench' : 'wheel'; },
        lines: { wheel: ['"Heave. And heave. And tea."'], bench: ['"Best view in the mountains, this. Don\'t tell the dwarves."'], mid: ['"Rope\'s good. Rope\'s always good. I check."'],
          click: ['"Gussie Pell, winch-keeper! Up and down, all day. Mostly goats. Once a cheese. Never a dwarf. Dwarves take the stairs, out of pride."', '"The streak on the cliff? Happened the night of the star. I was cranking the basket up and the whole cliff went BRIGHT. I nearly let go. I didn\'t. I never let go."'],
          arrive: ['"Morning! Rope\'s good."'], leave: ['"Night, wheel."'] } }]
    });
  })();

  // =================================================================== The Cliff Shelter (foot of the Corkscrew)
  (function () {
    var GEOM = { nx: 5, ny: 4, wh: 90 }, DU = 26, ART = null;
    var BENCH = { x0: 2.0, y0: 0.2, x1: 4.6, y1: 0.8 }, MAP = { x0: 0.3, y0: 2.4, x1: 1.1, y1: 3.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3803, door: { u0: DU }, noWindow: true, planks: ['#7a7a72', '#6c6c66', '#5a5a56', '#3a3a36', '#8a8a82'],
        wallPaint: stoneRoom(['#7a7a80', '#8e8e94', '#4a4a50']),
        decor: function (WR, WL) {
          // messages scratched into the wall by travellers waiting out the rockfall
          for (var k = 0; k < 7; k++) WR.F(16 + (k % 3) * 22, 40 + Math.floor(k / 3) * 12, 14 + (k % 2) * 4, 1, '#c8c8cc');
          WR.F(70, 70, 3, 3, '#e0bc54');
        } });
      var g = K.g, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 12, '#8a6038', '#6a4428', '#4a2e18');
      var wm = W('R', 40 / 16, 0, 48);
      add({ x: wm[0] - 40, y: wm[1] - 20, w: 80, h: 40, texts: ['Messages scratched into the wall by travellers waiting out the rocks. "PIM WAS HERE (AND WILL BE AGAIN)." "The rocks said sorry. I said it\'s fine. We had a nice chat." "THREE GOATS, ONE HAT EACH, PASSED THIS WAY, GOING DOWN." And very small, in runes, by the floor: "Hm."'] });
      // the carved trail map on a stone (the whole road north, with the hold at the top)
      box(g, MAP.x0, MAP.y0, MAP.x1, MAP.y1, 0, 20, '#8a8a96', '#6c6c78', '#52525c');
      var mp = P(0.7, 3.0, 20); for (var i = 0; i < 5; i++) R(g, mp[0] - 5 + (i % 2) * 6, mp[1] - 2 - i * 2, 6, 1, '#3a3a42'); R(g, mp[0], mp[1] - 13, 2, 2, '#e0bc54');
      add({ x: mp[0] - 16, y: mp[1] - 22, w: 32, h: 28, texts: ['A trail map carved into a flat stone: the orchard at the bottom, then the lake, then the meadows, then a zig-zag line up the cliff, and at the very top, a door, and above the door, a small star someone has scratched in recently. The star has been scratched out. Then scratched back in.'] });
      add({ x: P(3.3, 0.5, 12)[0] - 30, y: P(3.3, 0.5, 12)[1] - 20, w: 60, h: 26, texts: ['A stone bench, worn smooth by a great many people sitting and waiting for the rocks to finish apologising.'] });
      doorStatic(add, 'shelter-door', 'cork-shelter', 'Out from under the overhang. You look up, just in case.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'cork-shelter', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Cliff Shelter', sub: 'Foot of the Corkscrew', subClosed: 'A bench, a map in stone, and a wall full of messages.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Out from under the overhang: the cliff, going up and up.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: []
    });
  })();
})();
