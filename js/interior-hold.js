/* Griffinwood Village - js/interior-hold.js (v39)
 * Three rooms in the Gate Hall of the dwarf-hold (js/gatehall.js opens them):
 *   'hold-guesthouse'  The Guest House: the stew pot, the stern housekeeping notice (egg stern-notice, read to the end), a bed.
 *                      Bodil Potsworth, the innkeeper (out for mushrooms 0.36-0.42).
 *   'hold-gatelodge'   The Gatekeepers' Lodge: two bunks, two mugs, a chalk line down the table, and the forty-year scoreboard
 *                      (egg forty-years). Dorrit and Hamm when off duty (GW.GateHall.keepersOn).
 *   'hold-lanterns'    The Lantern Shop: lanterns everywhere, the workbench, and the maker's mark on your warm lantern
 *                      (egg lantern-mark; needs the warm lantern). Maven Brightwick, the lantern-maker.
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
  function gh() { return GW.GateHall || {}; }
  function bmw() { return GW.Bellmeadow || {}; }
  function starClue(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }


  var GOLDB = function (WR, y) { for (var u = 0; u < 110; u += 4) WR.F(u, y, 2, 2, '#e0bc54'); };
  // =================================================================== The Guest House
  (function () {
    var GEOM = { nx: 7, ny: 5, wh: 110 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, noticeN = 0;
    var HEARTH = { x0: 3.0, y0: 0.15, x1: 4.6, y1: 0.7 }, TABLE = { x0: 2.6, y0: 2.6, x1: 4.4, y1: 3.6 }, BED = { x0: 5.4, y0: 3.4, x1: 6.7, y1: 4.7 }, POT = { x0: 0.4, y0: 3.8, x1: 1.2, y1: 4.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3901, door: { u0: DU }, noWindow: true, planks: ['#6c6c78', '#5c5c6a', '#4a4a56', '#2a2c34', '#7a7a86'],
        rug: function (ix, iy) { if (ix > 2.2 && ix < 4.8 && iy > 2.2 && iy < 4.0) return ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) ? '#8a2a2a' : '#6a2020'; return null; },
        wallPaint: stoneRoom(['#5c5c6a', '#70707e', '#3a3a44']),
        decor: function (WR, WL) {
          GOLDB(WR, 96); GOLDB(WL, 96);
          // the housekeeping notice (left wall), very long
          WL.F(64, 44, 26, 38, '#f0e6d0'); for (var k = 0; k < 11; k++) WL.F(66, 47 + k * 3, 20 - (k % 3) * 2, 1, '#3a2a1a');
          // a tapestry of the hold (right wall)
          WR.F(14, 40, 30, 40, '#3a5a8a'); WR.F(16, 42, 26, 36, '#4a6a9a'); for (k = 0; k < 5; k++) WR.F(22 + k * 3, 70 - Math.abs(2 - k) * 6, 2, 4 + Math.abs(2 - k) * 6, '#8a8a96'); WR.F(28, 50, 2, 2, '#e0bc54');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, HEARTH.x0, HEARTH.y0, HEARTH.x1, HEARTH.y1, 0, 18, '#70707e', '#5c5c6a', '#3a3a44');
      var hp = P(3.8, 0.45, 18); halo(gg, hp[0], hp[1] + 12, 70, '#ff9a40', 0.5); art.flames.push([hp[0], hp[1] + 10, 4200]);
      // the stew pot on the hearth
      ell(g, hp[0], hp[1] - 4, 8, 4, '#2a2a30'); ell(g, hp[0], hp[1] - 6, 6, 2, '#8a5a2a');
      add({ x: hp[0] - 18, y: hp[1] - 20, w: 36, h: 24, texts: ['A great black pot of stew on the hearth, bubbling. It smells of mushrooms, onions, something smoky, and something you cannot name and immediately want more of. "Don\'t touch," says the innkeeper, without turning round. "...Unless you want a bowl." You want a bowl.'] });
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 16, '#7a5232', '#5a3a20', '#4a2e18');
      var bw = P(3.5, 3.1, 16); ell(g, bw[0] - 6, bw[1] - 2, 4, 2, '#e8dcc0'); ell(g, bw[0] + 6, bw[1], 4, 2, '#e8dcc0'); ell(g, bw[0] - 6, bw[1] - 3, 3, 1, '#8a5a2a');
      box(g, BED.x0, BED.y0, BED.x1, BED.y1, 0, 10, '#3a5a8a', '#4a2e18', '#3a2010'); box(g, BED.x0 + 0.1, BED.y0, BED.x1 - 0.1, BED.y0 + 0.4, 10, 14, '#e8e0d0', '#c8c0b0', '#b8b0a0');
      art.sleepBed = { x0: BED.x0, y0: BED.y0, x1: BED.x1, y1: BED.y1 };
      box(g, POT.x0, POT.y0, POT.x1, POT.y1, 0, 20, '#5a5a66', '#4a4a56', '#3a3a44');
      // the stern housekeeping notice (egg stern-notice)
      var nt = W('L', 77 / 16, 0, 63);
      art.eggs['stern-notice'] = { sx: nt[0], sy: nt[1] - 10 };
      var NOTICE = ['THE GUEST HOUSE OF THE HOLD. RULES. 1. Guests will be quiet. 2. Guests will be grateful. 3. Guests will not touch the pot.', '4. Guests will not ask about the star. 5. Guests will not ask why they cannot ask about the star. 6. Guests will wipe their boots, twice.', '7. Guests will not compare the beds to beds elsewhere. 8. Breakfast is at six. 9. Breakfast is at six for a reason. 10. The reason is not your business.', '11. And finally: if guests are cold, or hungry, or lonely, or lost, they are to knock on the kitchen door at once and at any hour, and they will be fed, and nobody will mind. (Signed: the innkeeper, grudgingly.)'];
      add({ x: nt[0] - 18, y: nt[1] - 24, w: 36, h: 44, fn: function (sc) { noticeN++; sc.say(NOTICE[(noticeN - 1) % NOTICE.length], nt[0], nt[1] - 30, 'parch'); if (noticeN === NOTICE.length) sc.findEgg('stern-notice'); } });
      doorStatic(add, 'guest-door', 'hold-guesthouse', 'Out into the lantern light of the hall.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var INN = L.prep({ key: 'h-inn', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('bodil'), skin: 0xd8a070, hair: 0x6a6a6a, dress: 0x6a3a2a, hem: 0x4a3a2a, shawl: 0x8a3a3a, shoe: 0x2a1a10, hat: 0x8a8a96, beard: 0x8a8a8a, short: true, apron: 0xe8e0d0, glasses: false, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'hold-guesthouse', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Guest House', sub: 'The Gate Hall', subClosed: 'A fire, a pot of stew, and a very long list of rules.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No windows. It is inside a mountain. The innkeeper has painted one on the wall anyway.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Bodil Potsworth', role: 'Innkeeper of the guest house (dwarf)', look: INN, leaveAct: 'Out to the market for mushrooms', awayAct: 'At the market, buying mushrooms',
        present: function (t) { return !win(t, 0.36, 0.42); }, start: function () { return 'pot'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.0, y: 2.2, face: 'down', act: 'Straightening chairs that were already straight', wait: [500, 800] },
          pot: { x: 3.8, y: 1.3, face: 'up', anim: 'reach', act: 'Stirring the stew (the best in the mountain; she will not admit it)', wait: [8000, 12000] },
          table: { x: 2.2, y: 3.0, face: 'right', anim: 'reach', act: 'Setting out bowls, grudgingly, for anyone who wants one', wait: [5000, 8000] } },
        edges: { door: ['mid'], mid: ['door', 'pot', 'table'], pot: ['mid', 'table'], table: ['mid', 'pot'] },
        next: function (at) { return at === 'pot' ? 'table' : 'pot'; },
        lines: { pot: ['"Stir. Stir. Taste. Hm. More smoke."'], table: ['"Bowl. Spoon. Sit. Eat. Don\'t thank me."'], mid: ['"Boots."'],
          click: ['"Bodil Potsworth. Innkeeper. Guests are a nuisance." She puts a bowl of stew in front of you. "Eat that. All of it."', '"The star? Not my business. My business is stew." A pause. "...It came down warm, they say. Warm\'s good. Warm\'s like stew."'],
          arrive: ['"Right. Where was I. The pot."'], leave: ['"Mushrooms. Back in a tick."'] } }]
    });
  })();

  // =================================================================== The Gatekeepers' Lodge
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 100 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, scoreN = 0;
    var BUNK1 = { x0: 4.0, y0: 0.3, x1: 5.7, y1: 1.1 }, BUNK2 = { x0: 4.0, y0: 3.6, x1: 5.7, y1: 4.4 }, TABLE = { x0: 2.0, y0: 2.0, x1: 3.2, y1: 3.0 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3902, door: { u0: DU }, noWindow: true, planks: ['#6c6c78', '#5c5c6a', '#4a4a56', '#2a2c34', '#7a7a86'],
        wallPaint: stoneRoom(['#5c5c6a', '#70707e', '#3a3a44']),
        decor: function (WR, WL) {
          GOLDB(WR, 86); GOLDB(WL, 86);
          // the scoreboard (right wall): two columns of chalk tallies, forty years of them
          WR.F(14, 36, 40, 34, '#2a2c2a'); WR.F(14, 36, 40, 2, '#6e4828'); WR.F(33, 38, 1, 32, '#e8e8e0');
          for (var k = 0; k < 40; k++) { WR.F(17 + (k % 7) * 2, 42 + Math.floor(k / 7) * 4, 1, 3, '#e8e8e0'); WR.F(36 + (k % 8) * 2, 42 + Math.floor(k / 8) * 4, 1, 3, '#e8e8e0'); }
          // two mugs on two hooks (left wall), one blue, one red
          WL.F(40, 60, 6, 6, '#3a5a8a'); WL.F(56, 60, 6, 6, '#8a3a3a'); WL.F(42, 66, 1, 3, '#3a2a1a'); WL.F(58, 66, 1, 3, '#3a2a1a');
        } });
      var g = K.g, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, BUNK1.x0, BUNK1.y0, BUNK1.x1, BUNK1.y1, 0, 10, '#3a5a8a', '#4a2e18', '#3a2010'); box(g, BUNK2.x0, BUNK2.y0, BUNK2.x1, BUNK2.y1, 0, 10, '#8a3a3a', '#4a2e18', '#3a2010');
      art.sleepBed = { x0: BUNK1.x0, y0: BUNK1.y0, x1: BUNK1.x1, y1: BUNK1.y1 };
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 16, '#7a5232', '#5a3a20', '#4a2e18');
      var tb = P(2.6, 2.5, 16); R(g, tb[0] - 1, tb[1] - 9, 1, 9, '#e8e8e0');
      add({ x: tb[0] - 20, y: tb[1] - 20, w: 40, h: 26, texts: ['A small table with a chalk line drawn exactly down the middle. Each side has one chair, one candle, one plate. Neither side has ever been crossed.'] });
      var sb = W('R', 34 / 16, 0, 53);
      art.eggs['forty-years'] = { sx: sb[0], sy: sb[1] - 10 };
      add({ x: sb[0] - 26, y: sb[1] - 22, w: 52, h: 40, fn: function (sc) {
        scoreN++;
        if (scoreN % 2 === 0) { sc.say('At the very bottom of the scoreboard, small, in both their hands, the same thing twice: "BEST FRIEND: 1." Neither of them has ever rubbed it out.', sb[0], sb[1] - 30, 'parch'); sc.findEgg('forty-years'); return; }
        sc.say('The scoreboard of the Great Argument, forty years long. Two columns: DORRIT and HAMM. Topics include: who is taller (unresolved), whose turn it is to say halt (unresolved), and whether a star can fall (very unresolved). The score is exactly level. It has always been exactly level.', sb[0], sb[1] - 30, 'parch');
      } });
      doorStatic(add, 'gatelodge-door', 'hold-gatelodge', 'Out into the hall, both doormats wiped.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var DOR = L.prep({ key: 'h-dorrit', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('dorrit'), skin: 0xd8a070, hair: 0xd8d8d0, dress: 0x3a5a8a, hem: 0x2a3a5a, shawl: 0xe0bc54, shoe: 0x2a1a10, hat: 0x8a8a96, beard: 0xd8d8d0, short: true, apron: null, glasses: false, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    var HAM = L.prep({ key: 'h-hamm', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('hamm'), skin: 0xc89060, hair: 0x3a2a1a, dress: 0x8a3a3a, hem: 0x5a2a2a, shawl: 0xe0bc54, shoe: 0x2a1a10, hat: 0x8a6a2a, beard: 0x3a2a1a, short: true, apron: null, glasses: false, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    function off(t) { return !(gh().keepersOn ? gh().keepersOn(t) : win(t, 0.22, 0.90)); }
    GW.Interior.addRoom({
      key: 'hold-gatelodge', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Gatekeepers\' Lodge', sub: 'The Gate Hall', subClosed: 'Two of everything. A scoreboard. A line down the middle.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'There is no window. There are two paintings of windows, one each.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [
        { name: 'Dorrit Ironmantle', role: 'Gatekeeper of the hold (dwarf)', look: DOR, leaveAct: 'Off to the great stair for the day shift', awayAct: 'On duty at the great stair, arguing',
          present: off, start: function () { return 'bunk'; },
          spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.6, y: 1.6, face: 'down', act: 'Pacing his half of the room', wait: [500, 800] },
            bunk: { x: 3.6, y: 1.0, face: 'right', anim: 'sit', act: 'On his bunk (the blue one), polishing his helm', wait: [9000, 14000] },
            table: { x: 1.6, y: 2.4, face: 'right', anim: 'sit', act: 'At his half of the table, chalking a point to the scoreboard', wait: [6000, 9000] } },
          edges: { door: ['mid'], mid: ['door', 'bunk', 'table'], bunk: ['mid'], table: ['mid'] },
          next: function (at) { return at === 'bunk' ? 'table' : 'bunk'; },
          lines: { bunk: ['"Blue bunk. Mine. Always has been."'], table: ['"One point to me. For... being right."'], mid: ['"Hm."'],
            click: ['"Dorrit Ironmantle. Gatekeeper. Senior gatekeeper." From the other bunk: "You are NOT senior." "I\'m older." "By a DAY."', '"My theory? The star\'s down in the Deeps. Hamm says it\'s a hole. Hamm is wrong. Write that on the board."'],
            arrive: ['"Home. My half."'], leave: ['"Duty. Halt-ing."'] } },
        { name: 'Hamm Stonebuckle', role: 'Gatekeeper of the hold (dwarf)', look: HAM, leaveAct: 'Off to the great stair for the day shift', awayAct: 'On duty at the great stair, arguing',
          present: off, start: function () { return 'bunk'; },
          spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.6, y: 3.6, face: 'down', act: 'Pacing his half of the room', wait: [500, 800] },
            bunk: { x: 3.6, y: 4.0, face: 'right', anim: 'sit', act: 'On his bunk (the red one), mending a boot', wait: [9000, 14000] },
            table: { x: 3.6, y: 2.6, face: 'left', anim: 'sit', act: 'At his half of the table, chalking a point to the scoreboard', wait: [6000, 9000] } },
          edges: { door: ['mid'], mid: ['door', 'bunk', 'table'], bunk: ['mid'], table: ['mid'] },
          next: function (at) { return at === 'bunk' ? 'table' : 'bunk'; },
          lines: { bunk: ['"Red bunk. Better bunk."'], table: ['"Point to me. For... being more right."'], mid: ['"Hm."'],
            click: ['"Hamm Stonebuckle. Gatekeeper. The OTHER gatekeeper. The good one." From across the room: "I heard that." "You were meant to."', '"Stars don\'t fall. Stars are holes. So it was a hole that fell. Obviously. Dorrit thinks that\'s silly. Dorrit thinks a lot of things."'],
            arrive: ['"Home. The better half."'], leave: ['"Duty. Off to halt people."'] } }
      ]
    });
  })();

  // =================================================================== The Lantern Shop
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 110 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, markN = 0;
    var BENCH = { x0: 2.2, y0: 0.25, x1: 5.0, y1: 0.95 }, SHELF = { x0: 0.3, y0: 0.3, x1: 1.7, y1: 0.8 }, FORGE = { x0: 0.3, y0: 3.8, x1: 1.1, y1: 4.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3903, door: { u0: DU }, noWindow: true, planks: ['#6c6c78', '#5c5c6a', '#4a4a56', '#2a2c34', '#7a7a86'],
        wallPaint: stoneRoom(['#5c5c6a', '#70707e', '#3a3a44']),
        decor: function (WR, WL) {
          GOLDB(WR, 96); GOLDB(WL, 96);
          // lanterns hanging along both walls, every one lit
          for (var k = 0; k < 7; k++) { WR.F(14 + k * 12, 70, 1, 10, '#3a2a1a'); WR.F(11 + k * 12, 62, 7, 8, '#3a3a42'); WR.F(12 + k * 12, 63, 5, 6, ['#f0b850', '#ffe0a0', '#d88a30', '#6ad8e8'][k % 4]); }
          for (k = 0; k < 5; k++) { WL.F(40 + k * 12, 70, 1, 10, '#3a2a1a'); WL.F(37 + k * 12, 62, 7, 8, '#3a3a42'); WL.F(38 + k * 12, 63, 5, 6, ['#ffe0a0', '#f0b850', '#d88a30'][k % 3]); }
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      halo(gg, P(3, 2.5, 0)[0], P(3, 2.5, 0)[1] - 60, 160, '#ffd070', 0.35);
      box(g, BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 20, '#7a5232', '#5a3a20', '#4a2e18');
      var wb = P(3.6, 0.6, 20); R(g, wb[0] - 10, wb[1] - 8, 5, 7, '#c8a040'); R(g, wb[0] - 9, wb[1] - 7, 3, 4, '#ffe8a0'); R(g, wb[0] + 2, wb[1] - 4, 8, 2, '#8a8a96'); R(g, wb[0] + 5, wb[1] - 8, 1, 4, '#8a8a96');
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 30, '#6e4828', '#4a2e18', '#3a2010');
      box(g, FORGE.x0, FORGE.y0, FORGE.x1, FORGE.y1, 0, 16, '#3a3a42', '#2a2a30', '#1a1a20');
      var fg = P(0.7, 4.2, 16); halo(gg, fg[0], fg[1] + 10, 40, '#ff8a30', 0.45); art.flames.push([fg[0], fg[1] + 8, 3800]);
      add({ x: P(1.0, 0.55, 15)[0] - 24, y: P(1.0, 0.55, 15)[1] - 40, w: 48, h: 50, texts: ['Shelves of finished lanterns, each with a tag: "FOR THE STAIR (STEP 212)." "FOR THE GOATS (THEY ASKED)." "FOR NOBODY YET." That last one is the prettiest.'] });
      // the maker's mark (egg lantern-mark): needs the warm lantern
      art.eggs['lantern-mark'] = { sx: wb[0], sy: wb[1] - 20 };
      add({ x: wb[0] - 20, y: wb[1] - 24, w: 40, h: 28, fn: function (sc) {
        var has = false; try { has = !!(GW.Hold && GW.Hold.hasLantern && GW.Hold.hasLantern()); } catch (e) { has = false; }
        if (!has) { sc.say('The workbench: tiny tools, brass wire, a lantern half made. The maker\'s mark on it is a little hammer and a little star.', wb[0], wb[1] - 30, 'parch'); return; }
        markN++;
        if (markN === 1) { sc.say('You put your warm lantern on the workbench. The lantern-maker stops, puts on a second pair of spectacles over the first, and turns it to the light. On the base, very worn, is a maker\'s mark: a hammer and a star. "That\'s our mark," she says, slowly. "But that\'s the OLD mark. Nobody\'s made one like that since... since before my granny\'s granny." She looks at you. "Nobody alive made this."', wb[0], wb[1] - 30, 'parch'); sc.findEgg('lantern-mark'); return; }
        sc.say('"Warm with nothing in it," the lantern-maker murmurs, still holding your lantern up to the light. "My theory? It\'s not that the lantern\'s warm. It\'s that it\'s been near something warm. For a very, very long time."', wb[0], wb[1] - 30, 'parch');
      } });
      doorStatic(add, 'lanterns-door', 'hold-lanterns', 'Out into the hall. Every lantern in the market looks a little dimmer now.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var MAV = L.prep({ key: 'h-maven', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('maven'), skin: 0xc89070, hair: 0xa8a8b0, dress: 0x5a4a6a, hem: 0x3a3a4a, shawl: 0x8a6a2a, shoe: 0x2a1a10, hat: 0x5a4a6a, beard: null, short: true, apron: 0x6e4828, glasses: true, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'hold-lanterns', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Lantern Shop', sub: 'The Gate Hall', subClosed: 'Lanterns mended, made, and marvelled at.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No window: just lanterns, and lanterns, and lanterns.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Maven Brightwick', role: 'Master lantern-maker of the hold (dwarf)', look: MAV, leaveAct: 'Off to the market to check the competition', awayAct: 'In the market, frowning at other people\'s lanterns',
        present: function (t) { var H = GW.StarHome, watch = !!(H && H.watcher && !(H.done && H.done()) && H.watcher(H.dayIndex ? H.dayIndex() : 0, t) === 'maven'); return !win(t, 0.52, 0.58) && !watch; }, start: function () { return 'bench'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 2.4, face: 'down', act: 'Hanging up a new lantern', wait: [500, 800] },
          bench: { x: 3.4, y: 1.5, face: 'up', anim: 'reach', act: 'At her workbench, making a lantern very, very small', wait: [9000, 13000] },
          forge: { x: 1.6, y: 3.6, face: 'left', anim: 'reach', act: 'At the little forge, warming brass', wait: [5000, 8000] } },
        edges: { door: ['mid'], mid: ['door', 'bench', 'forge'], bench: ['mid', 'forge'], forge: ['mid', 'bench'] },
        next: function (at) { return at === 'bench' ? 'forge' : 'bench'; },
        lines: { bench: ['"Tiny. Tinier. There."'], forge: ['"Brass likes to be warm before it bends. Like most of us."'], mid: ['"Mind the lanterns. They\'re all lit. Always."'],
          click: ['"Maven Brightwick. Lantern-maker. Two pairs of spectacles, one for seeing and one for seeing properly."', '"Bring me that lantern of yours, if you have it. Put it on the bench. I want a look."'],
          arrive: ['"Back to the bench."'], leave: ['"Off to frown at the competition."'] } }]
    });
  })();
})();
