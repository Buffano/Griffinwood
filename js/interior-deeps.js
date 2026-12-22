/* Griffinwood Village - js/interior-deeps.js (v40)
 * Three rooms in the Forge Deeps of the dwarf-hold (js/deeps.js opens them):
 *   'deeps-forge'    The Forge Hall: the great grate, the anvil that plays the old tune (egg anvil-song), the great bellows, and a
 *                    forge-salamander asleep in the coals (egg salamander-nap; Bestiary forge-salamander). Ingrid and a smith.
 *   'deeps-depot'    The Cart Depot: carts in their bays, all named after goats; three are "GONE IN HATS" (egg cart-names); the
 *                    timetable. Pell Railwright.
 *   'deeps-kitchen'  The Miners' Kitchen: ninety-nine bowls and a tiny golden one (egg hundred-bowls), the oldest recipe book with the
 *                    lullaby "for the little light" (Falling Star clue 'lullaby'). Tamsa, the cook (always in).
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

  // =================================================================== The Forge Hall
  (function () {
    var GEOM = { nx: 8, ny: 6, wh: 130 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, anvilN = 0, salN = 0;
    var GRATE = { x0: 3.0, y0: 0.15, x1: 5.4, y1: 0.9 }, ANVIL = { x0: 3.6, y0: 2.6, x1: 4.6, y1: 3.2 }, BELLOWS = { x0: 6.0, y0: 0.3, x1: 7.6, y1: 1.2 }, COALS = { x0: 6.2, y0: 4.2, x1: 7.6, y1: 5.6 };
    function blue() { var t = 0.4; try { t = window.__gwScene ? window.__gwScene.timeOfDay : 0.4; } catch (e) { t = 0.4; } return dp().blueFire ? dp().blueFire(t) : false; }
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4001, door: { u0: DU }, noWindow: true, planks: ['#4a4a56', '#3a3a44', '#34343e', '#22222a', '#5c5c6a'],
        wallPaint: stoneRoom(['#4a4a56', '#5c5c6a', '#2a2a32']),
        decor: function (WR, WL) {
          GOLDB(WR, 116); GOLDB(WL, 116);
          // tools on the wall: tongs, hammers, a huge pair of bellows-handles
          for (var k = 0; k < 6; k++) { WL.F(30 + k * 10, 50, 2, 30, '#5a3a20'); WL.F(28 + k * 10, 46, 6, 5, '#6c6c78'); }
          for (k = 0; k < 4; k++) { WR.F(90 + k * 8, 60, 1, 26, '#3a3a42'); WR.F(88 + k * 8, 58, 5, 3, '#8a8a96'); }
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the great grate (back wall), roaring (blue at night: the overlay glow takes the colour from the map)
      box(g, GRATE.x0, GRATE.y0, GRATE.x1, GRATE.y1, 0, 30, '#5c5c6a', '#4a4a56', '#34343e');
      var gp = P(4.2, 0.55, 14); R(g, gp[0] - 22, gp[1] - 10, 44, 16, '#1a1008'); for (i = 0; i < 10; i++) R(g, gp[0] - 20 + i * 4, gp[1] - 6 + (i % 3), 3, 8 - (i % 3) * 2, ['#ff9a40', '#ffe08a', '#d86a20'][i % 3]);
      halo(gg, gp[0], gp[1] + 10, 130, '#ff8a30', 0.55); art.flames.push([gp[0], gp[1] + 6, 3600]);
      add({ x: gp[0] - 30, y: gp[1] - 30, w: 60, h: 40, texts: ['The great grate of the forge, roaring. At night, the miners say, it burns blue, soft and quiet, and nobody has to feed it. Ingrid says that is nonsense. Ingrid feeds it at night. Nobody has ever seen her do it.'] });
      // the anvil (egg anvil-song): five notes, then a little tune
      box(g, ANVIL.x0 + 0.2, ANVIL.y0 + 0.1, ANVIL.x1 - 0.2, ANVIL.y1 - 0.1, 0, 12, '#3a3a42', '#2a2a30', '#1a1a20');
      box(g, ANVIL.x0, ANVIL.y0, ANVIL.x1, ANVIL.y1, 12, 20, '#6c6c78', '#52525c', '#3a3a44');
      var ap = P(4.1, 2.9, 20);
      var NOTES = ['TING.', 'TONG.', 'TANG.', 'TING-TING.', 'TONGGG.'];
      art.eggs['anvil-song'] = { sx: ap[0], sy: ap[1] - 20 };
      add({ x: ap[0] - 24, y: ap[1] - 22, w: 48, h: 30, fn: function (sc) {
        anvilN++;
        if (anvilN === 6) { sc.say('You strike the anvil one more time, and the five notes ring together into a tune: the same slow tune the crystal veins hum. Every hammer in the hall stops. Then, one by one, the smiths pick it up, and hammer it, very softly, for a whole verse. "...Lullaby," says somebody. "The old one."', ap[0], ap[1] - 30, 'parch'); sc.findEgg('anvil-song'); return; }
        sc.say('You strike the great anvil. ' + NOTES[(anvilN - 1) % NOTES.length] + ' The note hangs in the hot air for a long time.', ap[0], ap[1] - 30, 'parch');
      } });
      // the bellows
      box(g, BELLOWS.x0, BELLOWS.y0, BELLOWS.x1, BELLOWS.y1, 0, 16, '#6e4828', '#4a2e18', '#3a2010');
      add({ x: P(6.8, 0.75, 16)[0] - 26, y: P(6.8, 0.75, 16)[1] - 20, w: 52, h: 28, texts: ['The great bellows, the size of a cow. Two dwarves work them by jumping on them, in turn, all day. They say it is the best job in the hold.'] });
      // the coal bed and the sleeping forge-salamander (egg salamander-nap)
      box(g, COALS.x0, COALS.y0, COALS.x1, COALS.y1, 0, 6, '#2a2420', '#1a1410', '#141010');
      var cp = P(6.9, 4.9, 6); for (i = 0; i < 14; i++) R(g, cp[0] - 14 + (i % 7) * 4, cp[1] - 4 + Math.floor(i / 7) * 3, 3, 2, i % 3 ? '#3a2a24' : '#d86a20');
      R(g, cp[0] - 6, cp[1] - 4, 12, 3, '#c84a20'); R(g, cp[0] + 6, cp[1] - 5, 3, 2, '#c84a20'); R(g, cp[0] - 9, cp[1] - 3, 3, 1, '#c84a20'); R(g, cp[0] + 7, cp[1] - 5, 1, 1, '#1a1a1e');
      halo(gg, cp[0], cp[1], 40, '#ff7a30', 0.35);
      art.eggs['salamander-nap'] = { sx: cp[0], sy: cp[1] - 12 };
      add({ x: cp[0] - 22, y: cp[1] - 18, w: 44, h: 24, fn: function (sc) {
        salN++; try { if (GW.Journal && GW.Journal.sighted) GW.Journal.sighted('forge-salamander'); } catch (e) { /* optional */ }
        sc.say(salN === 1 ? 'In the bed of warm coals, curled up nose to tail, a forge-salamander is fast asleep. It is the colour of a coal, and just as warm. As you watch, it sighs, very small, and a tiny puff of smoke comes out. "Don\'t wake him," whispers a smith. "He\'s been sleeping better since the star came."' : 'The forge-salamander, still asleep in the coals. It has rolled over. It has a very small smile.', cp[0], cp[1] - 24, 'parch');
        if (salN === 1) sc.findEgg('salamander-nap');
      } });
      doorStatic(add, 'forge-door', 'deeps-forge', 'Out into the cavern. The air feels cool, which it is not.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var ING = L.prep({ key: 'd-ingrid', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('ingrid'), skin: 0xd8a070, hair: 0xc86a2a, dress: 0x5a3a2a, hem: 0x3a2a1a, shawl: 0x8a3a1a, shoe: 0x2a1a10, hat: 0x3a3a42, beard: 0xc86a2a, short: true, apron: 0x6e4828, glasses: false, pin: 0xff9a40, sprig: 0x3a3a4a, eye: 0x1a1420 });
    var SMI = L.prep({ key: 'd-smith', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('smith'), skin: 0xc89070, hair: 0x3a2a1a, dress: 0x4a4a56, hem: 0x2a2a30, shawl: 0x6e4828, shoe: 0x2a1a10, hat: 0xe0bc54, beard: 0x3a2a1a, short: true, apron: 0x6e4828, glasses: false, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'deeps-forge', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Forge Hall', sub: 'The Forge Deeps', subClosed: 'The great grate, the anvil, and a very small sleeper.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No windows down here. Just the fire.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [
        { name: 'Ingrid Coalbright', role: 'Forge-master of the Deeps (dwarf)', look: ING, leaveAct: 'Out to the forge mouth', awayAct: 'Out at the forge mouth, or asleep',
          present: function (t) { return win(t, 0.30, 0.36) || win(t, 0.60, 0.66); }, start: function () { return 'anvil'; },
          spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 3.0, face: 'down', act: 'Striding across the forge hall', wait: [500, 800] },
            anvil: { x: 3.0, y: 3.6, face: 'right', anim: 'reach', act: 'At the anvil, hammering, grumbling about the star between blows', wait: [8000, 12000] },
            grate: { x: 4.2, y: 1.6, face: 'up', anim: 'reach', act: 'Checking the great grate (it is warmer than it should be. Suspicious.)', wait: [5000, 8000] } },
          edges: { door: ['mid'], mid: ['door', 'anvil', 'grate'], anvil: ['mid', 'grate'], grate: ['mid', 'anvil'] },
          next: function (at) { return at === 'anvil' ? 'grate' : 'anvil'; },
          lines: { anvil: ['"Hah! Hm. HAH."'], grate: ['"Warmer again. That star. Thief."'], mid: ['"Mind the sparks."'],
            click: ['"Ingrid Coalbright. Forge-master. That star\'s stealing my heat. Every fire down here burns warmer and longer since it came. It\'s showing off."', '"The salamander? Leave him. He\'s sleeping. Sleeps better since... well. Since. Don\'t wake him."'],
            arrive: ['"Right."'], leave: ['"Back to it."'] } },
        { name: 'A smith', role: 'Smith of the forge hall (dwarf)', look: SMI, leaveAct: 'Off shift', awayAct: 'Off shift, at the kitchen',
          present: function (t) { return dp().shiftOn ? dp().shiftOn(t) : win(t, 0.24, 0.84); }, start: function () { return 'bellows'; },
          spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 3.0, y: 4.4, face: 'down', act: 'Carrying a hot bar in tongs', wait: [500, 800] },
            bellows: { x: 6.6, y: 2.0, face: 'up', anim: 'reach', act: 'Working the great bellows (best job in the hold)', wait: [9000, 12000] },
            anvil2: { x: 5.2, y: 3.4, face: 'left', anim: 'reach', act: 'Hammering at the second anvil', wait: [6000, 9000] } },
          edges: { door: ['mid'], mid: ['door', 'bellows', 'anvil2'], bellows: ['mid', 'anvil2'], anvil2: ['mid', 'bellows'] },
          next: function (at) { return at === 'bellows' ? 'anvil2' : 'bellows'; },
          lines: { bellows: ['"Hup! Hup!"'], anvil2: ['"Ting. Ting."'], mid: ['"Hot! Hot! Coming through!"'],
            click: ['"My theory? It\'s asleep, up there. The fires know. They burn soft when it\'s dreaming."'], arrive: ['"Back on."'], leave: ['"Stew time."'] } }
      ]
    });
  })();

  // =================================================================== The Cart Depot
  (function () {
    var GEOM = { nx: 7, ny: 5, wh: 110 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, namesN = 0;
    var BAYS = [{ x0: 2.6, y0: 0.3, x1: 3.6, y1: 1.4 }, { x0: 4.0, y0: 0.3, x1: 5.0, y1: 1.4 }, { x0: 5.4, y0: 0.3, x1: 6.4, y1: 1.4 }], DESK = { x0: 5.4, y0: 3.6, x1: 6.6, y1: 4.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4002, door: { u0: DU }, noWindow: true, planks: ['#5c5c6a', '#4a4a56', '#3a3a44', '#22222a', '#6c6c78'],
        wallPaint: stoneRoom(['#5c5c6a', '#70707e', '#3a3a44']),
        decor: function (WR, WL) {
          GOLDB(WR, 96); GOLDB(WL, 96);
          // the timetable (left wall)
          WL.F(60, 46, 28, 30, '#2a2c2a'); for (var k = 0; k < 6; k++) WL.F(63, 50 + k * 4, 20 - (k % 2) * 6, 1, '#e8e8e0');
          // name plates over each bay (right wall)
          for (k = 0; k < 6; k++) WR.F(14 + k * 14, 70, 10, 5, '#e0bc54');
        } });
      var g = K.g, art = K.art, add = function (s) { art.statics.push(s); return s; };
      BAYS.forEach(function (b, j) { box(g, b.x0, b.y0, b.x1, b.y1, 0, 10, j === 2 ? '#3a3a44' : '#5a5a66', '#4a4a56', '#3a3a44'); if (j < 2) { var cp = P((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 10); ell(g, cp[0], cp[1] - 2, 6, 3, j ? '#6ad8e8' : '#2a2420'); } });
      var np = W('R', 50 / 16, 0, 72);
      art.eggs['cart-names'] = { sx: np[0], sy: np[1] - 10 };
      add({ x: np[0] - 44, y: np[1] - 16, w: 88, h: 30, fn: function (sc) {
        namesN++;
        if (namesN % 2 === 0) { sc.say('The last three name plates are newer, and painted over: "HELMET (GONE IN HATS)." "POT (GONE IN HATS)." "SUN HAT (GONE IN HATS)." Under them, in Pell\'s hand: "COME HOME WHEN YOU LIKE. NO QUESTIONS. (SOME QUESTIONS.)"', np[0], np[1] - 24, 'parch'); sc.findEgg('cart-names'); return; }
        sc.say('The carts all have name plates, and every cart is named after a goat: "BUTTERCUP." "THUNDER." "MRS NIBBLES." "SIR CHEWS-A-LOT." Pell says the goats from Bellmeadow used to ride them, years ago, and the names stuck.', np[0], np[1] - 24, 'parch');
      } });
      var tt = W('L', 74 / 16, 0, 60);
      add({ x: tt[0] - 22, y: tt[1] - 20, w: 44, h: 36, texts: ['The timetable. "DEPARTURES: WHEN PUSHED. ARRIVALS: WHEN STOPPED. DELAYS: GOATS." At the bottom, small: "NO CARTS UP THE OLD FLUE. (IT IS A STAIR.) (IT IS DISUSED.) (STOP ASKING.)"'] });
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 18, '#7a5232', '#5a3a20', '#4a2e18');
      doorStatic(add, 'depot-door', 'deeps-depot', 'Out onto the platform. A cart rattles past.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var PEL = L.prep({ key: 'd-pell', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('pell'), skin: 0xd8a888, hair: 0x6a4a2a, dress: 0x3a5a4a, hem: 0x2a3a2a, shawl: 0xe0bc54, shoe: 0x2a1a10, hat: 0x3a5a4a, beard: 0x6a4a2a, short: true, apron: null, glasses: true, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'deeps-depot', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Cart Depot', sub: 'The Forge Deeps', subClosed: 'Carts in their bays, each one named after a goat.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the hatch: the platform, and the rails curving away round the cavern.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Pell Railwright', role: 'Keeper of the cart depot (dwarf)', look: PEL, leaveAct: 'Out to the platform', awayAct: 'On the platform, pushing carts',
        present: function (t) { return !win(t, 0.46, 0.52); }, start: function () { return 'desk'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 2.6, face: 'down', act: 'Oiling a wheel', wait: [500, 800] },
          desk: { x: 5.0, y: 3.2, face: 'right', anim: 'reach', act: 'At the desk, writing up departures (all of them: when pushed)', wait: [8000, 12000] },
          bays: { x: 4.4, y: 2.0, face: 'up', anim: 'reach', act: 'Polishing a cart called Mrs Nibbles', wait: [6000, 9000] } },
        edges: { door: ['mid'], mid: ['door', 'desk', 'bays'], desk: ['mid', 'bays'], bays: ['mid', 'desk'] },
        next: function (at) { return at === 'desk' ? 'bays' : 'desk'; },
        lines: { desk: ['"Departures: when pushed. Write it down, Pell."'], bays: ['"There. Shiny. Lovely Mrs Nibbles."'], mid: ['"Oil. Always more oil."'],
          click: ['"Pell Railwright. Depot. You want a ride? Platform\'s outside. Somebody\'ll push."', '"Up the Old Flue? Ha. No carts up there. It\'s disused." He polishes his spectacles very hard. "...Ingrid uses the stairs."'],
          arrive: ['"Back to the desk."'], leave: ['"Pushing time!"'] } }]
    });
  })();

  // =================================================================== The Miners' Kitchen
  (function () {
    var GEOM = { nx: 8, ny: 6, wh: 110 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, bowlN = 0, bookN = 0;
    var RANGE = { x0: 0.3, y0: 0.2, x1: 2.4, y1: 0.9 }, TABLE = { x0: 2.6, y0: 2.6, x1: 6.8, y1: 3.4 }, BOOK = { x0: 6.6, y0: 0.3, x1: 7.6, y1: 0.9 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4003, door: { u0: DU }, noWindow: true, planks: ['#7a5232', '#6a4428', '#5a3a20', '#3a2414', '#8a6038'],
        wallPaint: stoneRoom(['#5c5c6a', '#70707e', '#3a3a44']),
        decor: function (WR, WL) {
          GOLDB(WR, 96); GOLDB(WL, 96);
          // a hundred bowls on hooks (right wall): ninety-nine, and one tiny one
          for (var k = 0; k < 99; k++) WR.F(6 + (k % 20) * 5, 40 + Math.floor(k / 20) * 7, 4, 3, k % 2 ? '#e8dcc0' : '#d8ccb0');
          WR.F(106, 76, 2, 2, '#e0bc54');
          WL.F(40, 60, 40, 3, '#6e4828'); for (k = 0; k < 6; k++) WL.F(42 + k * 6, 52, 4, 8, '#c8a040');   // bread on a shelf
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      box(g, RANGE.x0, RANGE.y0, RANGE.x1, RANGE.y1, 0, 20, '#3a3a42', '#2a2a30', '#1a1a20');
      var rp = P(1.3, 0.55, 20); halo(gg, rp[0], rp[1] + 10, 60, '#ff9a40', 0.4); art.flames.push([rp[0], rp[1] + 8, 4400]);
      ell(g, rp[0] - 10, rp[1] - 4, 8, 4, '#2a2a30'); ell(g, rp[0] + 10, rp[1] - 3, 7, 3, '#2a2a30'); ell(g, rp[0] - 10, rp[1] - 6, 6, 2, '#8a5a2a');
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 16, '#8a6038', '#6a4428', '#4a2e18');
      box(g, TABLE.x0, TABLE.y0 - 0.5, TABLE.x1, TABLE.y0 - 0.2, 0, 9, '#7a5232', '#5a3a20', '#4a2e18'); box(g, TABLE.x0, TABLE.y1 + 0.2, TABLE.x1, TABLE.y1 + 0.5, 0, 9, '#7a5232', '#5a3a20', '#4a2e18');
      for (i = 0; i < 6; i++) { var bp = P(3.0 + i * 0.65, 3.0, 16); ell(g, bp[0], bp[1] - 2, 4, 2, '#e8dcc0'); ell(g, bp[0], bp[1] - 3, 3, 1, '#8a5a2a'); }
      var bw = W('R', 56 / 16, 0, 56);
      art.eggs['hundred-bowls'] = { sx: bw[0], sy: bw[1] - 10 };
      add({ x: bw[0] - 54, y: bw[1] - 22, w: 108, h: 44, fn: function (sc) {
        bowlN++;
        if (bowlN === 1) { sc.say('Bowls on hooks, row after row: lunch for a hundred. You count them. Ninety-nine. And at the very end, on its own little hook, a bowl no bigger than a thimble, painted gold. "That one\'s not for a miner," says Tamsa, without looking round. "Don\'t ask who it\'s for." You don\'t. You don\'t need to.', bw[0], bw[1] - 30, 'parch'); sc.findEgg('hundred-bowls'); return; }
        sc.say('Ninety-nine bowls, and one tiny golden one. The tiny one is the only bowl that has been washed today.', bw[0], bw[1] - 30, 'parch');
      } });
      // the oldest recipe book (the lullaby: clue)
      box(g, BOOK.x0, BOOK.y0, BOOK.x1, BOOK.y1, 0, 22, '#6e4828', '#4a2e18', '#3a2010');
      var kp = P(7.1, 0.6, 22); R(g, kp[0] - 7, kp[1] - 4, 14, 5, '#e8dcc0'); R(g, kp[0], kp[1] - 4, 1, 5, '#8a7a6a');
      add({ x: kp[0] - 18, y: kp[1] - 20, w: 36, h: 26, fn: function (sc) {
        bookN++;
        sc.say(bookN === 1 ? 'The oldest recipe book in the hold, older than anyone. Between "BREAD (FOR A HUNDRED)" and "STEW (FOR A HUNDRED)" is a page with no recipe on it: only music, and words in very old runes. Tamsa reads it out for you: "Hush now, little light, the mountain holds you tight..." She stops. "That\'s the one I hum."' : 'The recipe book, open at the lullaby. "Hush now, little light, the mountain holds you tight, sleep till you\'re bright, then fly home in the night."', kp[0], kp[1] - 28, 'parch');
        try { if (GW.StarMystery) GW.StarMystery.clue('lullaby'); } catch (e) { /* optional */ }
      } });
      doorStatic(add, 'kitchen-door', 'deeps-kitchen', 'Out into the cavern, full of stew.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var TAM = L.prep({ key: 'd-tamsa', custom: GW.HoldArt && GW.HoldArt.roomDwarf && GW.HoldArt.roomDwarf('tamsa'), skin: 0xc89070, hair: 0xd8d8d0, dress: 0x8a4a3a, hem: 0x5a2a2a, shawl: 0xe0bc54, shoe: 0x2a1a10, hat: 0xe8e0d0, beard: null, short: true, apron: 0xe8e0d0, glasses: true, pin: 0xe0bc54, sprig: 0x3a3a4a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'deeps-kitchen', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Miners\' Kitchen', sub: 'The Forge Deeps', subClosed: 'Lunch for a hundred, and a very old lullaby.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No windows: just steam, and bread, and a great many bowls.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Tamsa', role: 'Cook of the miners\' kitchen (dwarf)', look: TAM, leaveAct: 'Never leaves', awayAct: 'In the kitchen (always)',
        present: function () { return true; }, start: function () { return 'range'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 1.8, face: 'down', act: 'Bustling with a ladle', wait: [500, 800] },
          range: { x: 1.4, y: 1.5, face: 'up', anim: 'reach', act: 'Stirring stew for a hundred, humming the old lullaby', wait: [9000, 13000] },
          table: { x: 4.6, y: 4.2, face: 'up', anim: 'reach', act: 'Setting out bowls for the end of the shift', wait: [6000, 9000] } },
        edges: { door: ['mid'], mid: ['door', 'range', 'table'], range: ['mid', 'table'], table: ['mid', 'range'] },
        next: function (at) { return at === 'range' ? 'table' : 'range'; },
        lines: { range: ['(Tamsa hums: "Hush now, little light...")'], table: ['"Bowl. Bowl. Bowl. Ninety-nine bowls."'], mid: ['"Sit! Sit! Eat!"'],
          click: ['"Tamsa. Cook. Stew for a hundred, twice a day, for sixty years. Sit down, you look hungry."', '"That song? The old one. For the little light. My granny sang it to me, and her granny to her, and nobody ever knew why. Until a month ago." She smiles, and stirs. "Now we know why."'],
          arrive: ['"Back to the pot."'], leave: ['"Never."'] } }]
    });
  })();
})();
