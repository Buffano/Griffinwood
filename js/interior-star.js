/* Griffinwood Village - js/interior-star.js (v41)
 * Three rooms off the Star Chamber at the top of the mountain (js/starchamber.js opens them):
 *   'star-observatory'  The brass telescope (egg oldest-chart: the empty place in the night sky, or the star back in it afterwards),
 *                       the oldest sky chart with its empty place, "AWAY (SLEEPING)" (Falling Star clue 'empty-place'), a globe.
 *                       Sigrun Skyhammer, keeper of the sky chart (asleep 0.30-0.62).
 *   'star-highhall'     The elders' hall and the great tapestry: five panels (read four: clue 'old-tapestry': it has happened before).
 *   'star-watch'        The watch room: the chair, Tamsa's stew, and the watchers' logbook (egg watch-log, read to the end).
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
  function dp() { return GW.Deeps || {}; }
  function bmw() { return GW.Bellmeadow || {}; }
  function starClue(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }


  var GOLDB = function (WR, y) { for (var u = 0; u < 110; u += 4) WR.F(u, y, 2, 2, '#e0bc54'); };


  function starClue2(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }
  function night() { var t = 0.4; try { t = window.__gwScene ? window.__gwScene.timeOfDay : 0.4; } catch (e) { t = 0.4; } return GW.StarHome && GW.StarHome.night ? GW.StarHome.night(t) : false; }
  function homeDone() { return !!(GW.StarHome && GW.StarHome.done && GW.StarHome.done()); }

  // =================================================================== The Observatory
  (function () {
    var GEOM = { nx: 7, ny: 6, wh: 130 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, scopeN = 0;
    var SCOPE = { x0: 3.6, y0: 1.6, x1: 4.6, y1: 2.6 }, DESK = { x0: 0.3, y0: 3.8, x1: 1.4, y1: 5.4 }, GLOBE = { x0: 5.6, y0: 4.2, x1: 6.4, y1: 5.0 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4101, door: { u0: DU }, noWindow: true, planks: ['#3a3f5a', '#343850', '#2a2e44', '#1a1c2c', '#4a5070'],
        wallPaint: stoneRoom(['#3a3f5a', '#4a5070', '#22263a']),
        decor: function (WR, WL) {
          GOLDB(WR, 126); GOLDB(WL, 126);
          // a great slot in the dome (right wall), open to the stars
          WR.F(40, 40, 30, 80, '#0e1430'); for (var k = 0; k < 14; k++) WR.F(42 + (k * 7) % 26, 46 + (k * 13) % 70, 1, 1, '#fff4d0');
          // the oldest star chart (left wall): with one empty place, circled
          WL.F(30, 50, 50, 40, '#e8dcc0'); for (k = 0; k < 22; k++) WL.F(33 + (k * 11) % 44, 53 + (k * 7) % 34, 1, 1, '#3a2a1a'); WL.F(61, 64, 6, 6, '#c83a3a'); WL.F(62, 65, 4, 4, '#e8dcc0');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      // the brass telescope on its stand (egg oldest-chart)
      box(g, SCOPE.x0 + 0.3, SCOPE.y0 + 0.3, SCOPE.x1 - 0.3, SCOPE.y1 - 0.3, 0, 18, '#5a4a2a', '#4a3a20', '#3a2a14');
      var sp = P(4.1, 2.1, 18); L.line(g, sp[0] - 14, sp[1] + 6, sp[0] + 18, sp[1] - 22, '#c8a040'); L.line(g, sp[0] - 13, sp[1] + 7, sp[0] + 19, sp[1] - 21, '#8a6a2a'); R(g, sp[0] + 16, sp[1] - 25, 5, 5, '#e0bc54');
      art.eggs['oldest-chart'] = { sx: sp[0], sy: sp[1] - 30 };
      add({ x: sp[0] - 22, y: sp[1] - 34, w: 48, h: 44, fn: function (sc) {
        scopeN++;
        if (homeDone()) { sc.say('You look through the telescope at the place that was empty. It is not empty now. A small gold star sits in it, exactly where it belongs, and as you watch, it twinkles. Twice. On purpose.', sp[0], sp[1] - 40, 'parch'); sc.findEgg('oldest-chart'); return; }
        sc.say(night() ? 'You put your eye to the telescope. Stars, stars, stars, thousands of them, and there, exactly where the old chart says, a little round gap in the sky where a star should be. Something is missing from the sky. Something small, and gold, and asleep downstairs.' : 'You look through the telescope. Blue sky. Stars are shy by day. Come back after dark.', sp[0], sp[1] - 40, 'parch');
        if (night()) sc.findEgg('oldest-chart');
      } });
      // the chart (clue empty-place)
      var cp = W('L', 55 / 16, 0, 70);
      add({ x: cp[0] - 30, y: cp[1] - 24, w: 60, h: 48, fn: function (sc) {
        sc.say('The oldest sky chart in the hold, drawn star by star, centuries ago. Every star has a name. And in the middle, one empty place, circled in red, with a note in very old runes: "AWAY (SLEEPING). IT WILL COME BACK. KEEP IT WARM." Tonight\'s sky, through the slot in the dome, has exactly the same gap.', cp[0], cp[1] - 30, 'parch');
        starClue2('empty-place');
      } });
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 18, '#5a3a20', '#4a2e18', '#3a2010');
      box(g, GLOBE.x0 + 0.2, GLOBE.y0 + 0.2, GLOBE.x1 - 0.2, GLOBE.y1 - 0.2, 0, 10, '#5a4a2a', '#4a3a20', '#3a2a14'); var gp = P(6.0, 4.6, 10); ell(g, gp[0], gp[1] - 10, 9, 9, '#1a2a5a'); for (var i = 0; i < 6; i++) R(g, gp[0] - 6 + (i * 5) % 12, gp[1] - 16 + (i * 3) % 12, 1, 1, '#fff4d0');
      add({ x: gp[0] - 14, y: gp[1] - 26, w: 28, h: 28, texts: ['A celestial globe, dark blue, dotted with gold stars. One little hole near the top, where a star should be, has been very carefully stuffed with a scrap of warm wool.'] });
      halo(gg, P(3.5, 3, 0)[0], P(3.5, 3, 0)[1] - 60, 150, '#8aa0e8', 0.2);
      doorStatic(add, 'obs-door', 'star-observatory', 'Out into the gold light of the chamber.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var SIG = L.prep({ key: 's-sigrun', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('sigrun'), skin: 0xd8a888, hair: 0xc8c8d0, dress: 0x2a3a6a, hem: 0x1a2a4a, shawl: 0xe0bc54, shoe: 0x2a1a10, hat: 0x2a3a6a, beard: null, short: true, apron: null, glasses: true, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'star-observatory', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Observatory', sub: 'The Star Chamber', subClosed: 'A brass telescope, and the oldest chart of the sky.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the slot in the dome: the sky, very close.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Sigrun Skyhammer', role: 'Keeper of the observatory (dwarf)', look: SIG, leaveAct: 'Off to sleep (she works nights)', awayAct: 'Asleep; she keeps the night watch of the sky',
        present: function (t) { return !(t > 0.30 && t < 0.62); }, start: function () { return 'scope'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 3.4, face: 'down', act: 'Pacing under the dome', wait: [500, 800] },
          scope: { x: 3.2, y: 2.8, face: 'up', anim: 'reach', act: 'At the telescope, watching the empty place in the sky', wait: [9000, 13000] },
          desk: { x: 1.8, y: 4.4, face: 'left', anim: 'reach', act: 'Updating the chart (she has not changed it in a hundred years)', wait: [6000, 9000] } },
        edges: { door: ['mid'], mid: ['door', 'scope', 'desk'], scope: ['mid', 'desk'], desk: ['mid', 'scope'] },
        next: function (at) { return at === 'scope' ? 'desk' : 'scope'; },
        lines: { scope: ['"Still a gap. Still waiting."'], desk: ['"Away. Sleeping. Same as ever."'], mid: ['"Mind the globe."'],
          click: ['"Sigrun Skyhammer. Keeper of the sky. Well. Of the chart of the sky. The sky keeps itself, mostly."', '"Every star has a name on our chart. All but one place, which says: away, sleeping. My granny\'s granny wrote that. We always wondered what it meant. Now we know."'],
          arrive: ['"Clear tonight. Good."'], leave: ['"Bed."'] } }]
    });
  })();

  // =================================================================== The High Hall
  (function () {
    var GEOM = { nx: 9, ny: 6, wh: 140 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, tapN = 0;
    var BENCH1 = { x0: 2.6, y0: 2.2, x1: 7.2, y1: 2.7 }, BENCH2 = { x0: 2.6, y0: 4.0, x1: 7.2, y1: 4.5 };
    var PANELS = ['The first panel of the great tapestry: a night sky, and a small gold star crossing it, yawning, getting slower and slower...', 'The second panel: the star, fast asleep, falling softly into the top of a mountain. Below, tiny dwarves look up in astonishment, holding their hats.', 'The third panel: the dwarves, building a nest of blankets, carrying coals up a narrow stair, sitting with the sleeping star, night after night, year after year.', 'The fourth panel: the dwarves opening a great hatch in the top of the mountain, and the star, awake, flying home into its place in the sky.', 'The last panel, small, in the corner: the same star, very small, yawning again, high above the mountain. Underneath, in old runes: "IT WILL COME BACK. IT ALWAYS DOES. KEEP IT WARM."'];
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4102, door: { u0: DU }, noWindow: true, planks: ['#6c6c78', '#5c5c6a', '#4a4a56', '#2a2c34', '#7a7a86'],
        rug: function (ix, iy) { if (iy > 2.9 && iy < 3.8 && ix > 1.4) return ((Math.floor(ix * 2)) & 1) ? '#8a2a2a' : '#7a2020'; return null; },
        wallPaint: stoneRoom(['#5c5c6a', '#70707e', '#3a3a44']),
        decor: function (WR, WL) {
          GOLDB(WR, 136); GOLDB(WL, 136);
          // the great tapestry, in panels, round both walls
          var cols = ['#1a2a5a', '#2a3a6a'];
          for (var k = 0; k < 4; k++) { WR.F(10 + k * 34, 50, 30, 60, cols[k % 2]); WR.F(10 + k * 34, 50, 30, 2, '#e0bc54'); WR.F(10 + k * 34, 108, 30, 2, '#e0bc54'); WR.F(22 + k * 34, 64 + k * 8, 5, 5, '#f0c050'); }
          WL.F(30, 50, 30, 60, '#1a2a5a'); WL.F(30, 50, 30, 2, '#e0bc54'); WL.F(30, 108, 30, 2, '#e0bc54'); WL.F(44, 60, 3, 3, '#f0c050');
          for (k = 0; k < 4; k++) WR.F(14 + k * 34, 96, 22, 6, '#6c6c78');   // tiny dwarves along the bottom
        } });
      var g = K.g, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, BENCH1.x0, BENCH1.y0, BENCH1.x1, BENCH1.y1, 0, 10, '#7a5232', '#5a3a20', '#4a2e18'); box(g, BENCH2.x0, BENCH2.y0, BENCH2.x1, BENCH2.y1, 0, 10, '#7a5232', '#5a3a20', '#4a2e18');
      var tp = W('R', 70 / 16, 0, 80);
      add({ x: tp[0] - 80, y: tp[1] - 40, w: 160, h: 70, fn: function (sc) {
        tapN++; sc.say(PANELS[(tapN - 1) % PANELS.length], tp[0], tp[1] - 46, 'parch');
        if (tapN >= 4) starClue2('old-tapestry');
      } });
      var lp = W('L', 45 / 16, 0, 80);
      add({ x: lp[0] - 24, y: lp[1] - 36, w: 48, h: 64, texts: ['A small panel by the door, newer than the rest, the wool still bright: a figure with a little lantern, climbing a zig-zag road up a mountain. The face has not been stitched yet. There is a needle and thread waiting beside it.'] });
      doorStatic(add, 'hall-door', 'star-highhall', 'Out into the chamber. The star is still asleep. Or was.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'star-highhall', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The High Hall', sub: 'The Star Chamber', subClosed: 'The elders\' hall, and the great tapestry of the star.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No windows: just the tapestry, all the way round.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: []
    });
  })();

  // =================================================================== The Watch Room
  (function () {
    var GEOM = { nx: 5, ny: 4, wh: 100 }, DU = 26, ART = null, logN = 0;
    var CHAIR = { x0: 2.8, y0: 0.4, x1: 3.6, y1: 1.2 }, TABLE = { x0: 3.8, y0: 2.4, x1: 4.6, y1: 3.4 };
    var LOG = ['The watchers\' logbook. "Night 1. Brannoc. Slept well." "Night 2. Ingrid. Slept well. Snored a bit. (It, not me.)"', '"Night 9. Dorrit and Hamm. Slept well. We agreed that it slept well. We agreed. Twice in one month. Worrying."', '"Night 17. Maven. Slept well. Glowed a bit brighter when I hummed. Will hum more."', '"Night 30. Ingrid. Slept well. So did I, a bit. Don\'t tell anyone." And, newest of all: "Tonight: a visitor came up the flue with a lantern. Star smiled in its sleep."'];
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4103, door: { u0: DU }, noWindow: true, planks: ['#7a5232', '#6a4428', '#5a3a20', '#3a2414', '#8a6038'],
        wallPaint: stoneRoom(['#5c5c6a', '#70707e', '#3a3a44']),
        decor: function (WR, WL) { GOLDB(WR, 96); WR.F(30, 50, 22, 28, '#e8dcc0'); for (var k = 0; k < 7; k++) WR.F(33, 54 + k * 3, 16 - (k % 2) * 4, 1, '#3a2a1a'); WL.F(40, 56, 10, 14, '#8a3a3a'); }
      });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y1, 0, 10, '#8a3a3a', '#6a2a2a', '#4a1a1a'); box(g, CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y0 + 0.2, 10, 26, '#8a3a3a', '#6a2a2a', '#4a1a1a');
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 16, '#7a5232', '#5a3a20', '#4a2e18');
      var fp = P(4.2, 2.8, 16); R(g, fp[0] - 2, fp[1] - 9, 4, 9, '#3a6a5a'); R(g, fp[0] + 4, fp[1] - 4, 6, 3, '#e8dcc0');
      halo(gg, fp[0], fp[1] - 6, 30, '#ffd070', 0.3);
      add({ x: fp[0] - 16, y: fp[1] - 18, w: 32, h: 22, texts: ['A flask of Tamsa\'s stew, still warm, and a note: "FOR THE WATCH. (AND A VERY SMALL AMOUNT FOR THE WATCHED.)"'] });
      var lg = W('R', 41 / 16, 0, 64);
      art.eggs['watch-log'] = { sx: lg[0], sy: lg[1] - 10 };
      add({ x: lg[0] - 18, y: lg[1] - 22, w: 36, h: 36, fn: function (sc) { logN++; sc.say(LOG[(logN - 1) % LOG.length], lg[0], lg[1] - 30, 'parch'); if (logN === LOG.length) sc.findEgg('watch-log'); } });
      doorStatic(add, 'watch-door', 'star-watch', 'Out into the chamber, very quietly.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'star-watch', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Watch Room', sub: 'The Star Chamber', subClosed: 'A chair, a blanket, a flask of stew, and the logbook.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'A peephole in the door: the nest, and the gold light.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: []
    });
  })();
})();
