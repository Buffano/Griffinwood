/* Griffinwood Village - js/interior-velmarrow2.js (v33)
 * Three rooms in Velmarrow's Old Quarter (js/oldquarter.js opens them):
 *   'velmarrow-clocks'    Pell & Pell, Clocks: walls of clocks all running backwards, a workbench, a cuckoo clock whose cuckoo goes
 *                         back in, Cogsworthy's letter and Tockwell's reply (egg cousin-letter), the master clock (Mystery clue
 *                         clocks-canal at 0.60-0.63, when it runs forwards). Tockwell Pell, except when he winds the tower (0.74-0.80).
 *   'velmarrow-umbrellas' Gamp's Umbrellas: umbrellas open on the ceiling, a stand of odd ones, a repair bench; the umbrella in the
 *                         window rains indoors on the third tap (egg raining-umbrella). Mabel Gamp, except when she is out with the rack.
 *   'velmarrow-books'     The Leaning Bookshop: leaning shelves, books pegged on a drying line (egg drying-book), a ladder leaning the
 *                         other way, Quillon's perch, and an old map of the city (Mystery clue old-map). Quillon Crane, except at noon.
 * Registers with GW.Interior.addRoom(); load after js/interior.js. All art, names and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
  var OUT = C.OUT;
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return a <= b ? t >= a && t < b : t >= a || t < b; }
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(30,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function canal() { return GW.Canal || {}; }
  // walls: lavender plaster over a dark wainscot, with a pale waterline band at the doorstep height (the water never comes in)
  function velWalls(base, wains) {
    return function (Fn, D, len, lit, r2) {
      var WHt = 100, i;
      Fn(0, 0, len, WHt, D(base[0]));
      for (i = 0; i < len * 4; i++) Fn(r2() * len | 0, 30 + (r2() * 70 | 0), 1, 1, D(base[1]));
      Fn(0, 0, len, 26, D(wains[0])); for (i = 0; i < len; i += 8) Fn(i, 2, 1, 22, D(wains[1]));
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

  function oq() { return GW.OldQ || {}; }
  function clue(id) { try { if (GW.Mystery && GW.Mystery.clue) GW.Mystery.clue(id); } catch (e) { /* optional */ } }
  function roomPerson(o) { return o; }
  function clockFace(g, cx, cy, r, ang, rim) {           // a small clock face drawn on a wall, hands set to ang (backwards clocks)
    ell(g, cx, cy, r + 1, r + 1, OUT); ell(g, cx, cy, r, r, rim || '#c8a040'); ell(g, cx, cy, r - 1, r - 1, '#f4e8c4');
    var hx = Math.round(Math.sin(ang) * (r - 2)), hy = Math.round(-Math.cos(ang) * (r - 2)); L.line(g, cx, cy, cx + hx, cy + hy, '#1a1420');
    var mx = Math.round(Math.sin(ang * 12) * (r - 1)), my = Math.round(-Math.cos(ang * 12) * (r - 1)); L.line(g, cx, cy, cx + mx, cy + my, '#3a2a30');
  }

  // =================================================================== Pell & Pell, Clocks
  (function () {
    var GEOM = { nx: 6, ny: 4, wh: 100 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null;
    var F = { BENCH: { x0: 2.0, y0: 0.2, x1: 4.6, y1: 0.75 }, CHAIR: { x: 4.9, y: 2.8 }, MASTER: { x0: 5.3, y0: 0.15, x1: 5.85, y1: 0.7 } };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3301, door: { u0: DU }, noWindow: true, planks: ['#7a5a3a', '#6a4a2a', '#5a3a22', '#4a2a1a', '#9a7a52'],
        wallPaint: velWalls(['#8a7a5a', '#7a6a4a'], ['#3a2a1a', '#2a1a10']),
        decor: function (WR, WL) {
          // clocks everywhere (both walls), every one a different size and colour, all running backwards
          for (var r = 0; r < 3; r++) for (var c = 0; c < 9; c++) { var u = 6 + c * 7 + (r % 2) * 3, z = 38 + r * 16; WR.F(u, z, 5, 5, WR.D(['#c8a040', '#8a5a3a', '#5a7a8a', '#a8a090'][(r + c) % 4])); WR.F(u + 1, z + 1, 3, 3, WR.D('#f4e8c4')); WR.F(u + 2, z + 2, 1, 2, WR.D('#1a1420')); }
          for (r = 0; r < 2; r++) for (c = 0; c < 4; c++) { WL.F(6 + c * 8, 44 + r * 18, 6, 6, WL.D(['#c8a040', '#6a4a2a', '#5a7a8a'][(r + c) % 3])); WL.F(7 + c * 8, 45 + r * 18, 4, 4, WL.D('#f4e8c4')); }
          // the cuckoo clock (left wall, by the door): a little house with a shut door and a pendulum
          WL.F(44, 52, 10, 10, WL.D('#6a3a1a')); WL.F(43, 62, 12, 3, WL.D('#3a2a1a')); WL.F(48, 55, 2, 3, WL.D('#1a1010')); WL.F(48, 44, 1, 8, WL.D('#c8a040'));
          // the letters, pinned up (left wall)
          WL.F(16, 78, 8, 10, WL.D('#f4ead0')); WL.F(26, 78, 8, 10, WL.D('#f4ead0')); for (var k = 0; k < 4; k++) { WL.F(17, 80 + k * 2, 6, 1, WL.D('#5a4a3a')); WL.F(27, 80 + k * 2, 6, 1, WL.D('#5a4a3a')); }
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the workbench, covered in cogs, springs and one very small screwdriver
      var BE = F.BENCH; shadowOn(g, 3.3, 0.6, 46, 6, 0.2);
      box(g, BE.x0, BE.y0, BE.x1, BE.y1, 0, 20, '#8a6a42', '#6a4a2a', '#4a2a1a');
      for (i = 0; i < 12; i++) { var cp = P(BE.x0 + 0.2 + i * 0.2, BE.y0 + 0.25 + (i % 3) * 0.1, 21); ell(g, cp[0], cp[1], 2, 1, i % 4 ? '#c8a040' : '#a8a8b0'); }
      var lamp = P(3.2, 0.4, 44); R(g, lamp[0], lamp[1] - 20, 1, 20, '#3a2a1a'); R(g, lamp[0] - 4, lamp[1], 9, 5, '#3a3a40'); halo(gg, lamp[0], lamp[1] + 6, 60, '#ffc070', 0.5); art.flames.push([lamp[0], lamp[1] + 4, 6100]);
      var bz = boxRect(BE.x0, BE.y0, BE.x1, BE.y1, 0, 24, 2); add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['The workbench: cogs, springs, a magnifying glass, and the smallest screwdriver you have ever seen. A label on a jar: "SPARE TICKS". Another: "SPARE TOCKS (DO NOT MIX)".'] });
      // the master clock: a tall case clock in the corner (the clue at 0.60-0.63)
      var MC = F.MASTER; box(g, MC.x0, MC.y0, MC.x1, MC.y1, 0, 70, '#5a3a22', '#4a2a18', '#3a1a10');
      var mf = P(5.85, 0.42, 58); clockFace(g, mf[0] - 2, mf[1] - 2, 6, -1.1, '#e0bc54');
      var mz = boxRect(MC.x0, MC.y0, MC.x1, MC.y1, 0, 70, 2);
      add({ x: mz.x, y: mz.y, w: mz.w, h: mz.h, fn: function (sc) {
        var t = GW.Interior.time ? GW.Interior.time() : 0.5, fw = oq().forwards ? oq().forwards(t) : false;
        if (fw) { sc.say('The master clock is going FORWARDS. So is every clock in the shop, all at once, tick, tick, tick, the right way, for the first time all day. Tockwell stands very still. "Ah. The canal is turning round. They do it together, you see. The water and the clocks keep each other honest."', mf[0], mf[1] - 30, 'parch'); clue('clocks-canal'); }
        else sc.say('The master clock, taller than you, ticking backwards with great dignity. A brass plate: "PELL & PELL. WOUND BY THE SAME HAND." Underneath, scratched very small: "IT GOES THE RIGHT WAY ONCE A DAY. WATCH FOR IT."', mf[0], mf[1] - 30, 'parch');
      } });
      // the cuckoo clock
      var ck = W('L', 49 / 16, 0, 58); add({ x: ck[0] - 8, y: ck[1] - 12, w: 16, h: 22, texts: ['A cuckoo clock. On the hour, the little door opens, and the cuckoo goes back IN. "Ooc-cuc," it says, from inside. Tockwell says it is the politest clock he owns.'] });
      // the letters (egg)
      var lp = W('L', 25 / 16, 0, 84);
      art.statics.unshift({ x: lp[0] - 12, y: lp[1] - 10, w: 24, h: 18, egg: 'cousin-letter', text: 'Two letters pinned side by side. The first, in neat brass-coloured ink: "Dear Tockwell, all well under Griffinwood. The bells are in the right order at last. Regards to Tuesday. - Cogsworthy." The second, Tockwell\'s reply, written entirely backwards: ".yadseuT ot sdrageR .tsal ta redro thgir eht ni era slleb ehT .worramleV ni llew llA" It says the same thing. They both know.' });
      art.eggs['cousin-letter'] = { sx: lp[0], sy: lp[1] - 12 };
      // the winding chair
      var CH = F.CHAIR; shadowOn(g, CH.x, CH.y, 14, 6); box(g, CH.x - 0.3, CH.y - 0.3, CH.x + 0.3, CH.y + 0.3, 0, 12, '#8a3a3a', '#6a2a2a', '#4a1a1a'); box(g, CH.x + 0.18, CH.y - 0.3, CH.x + 0.3, CH.y + 0.3, 12, 34, '#8a3a3a', '#6a2a2a', '#4a1a1a');
      var chz = boxRect(CH.x - 0.3, CH.y - 0.3, CH.x + 0.3, CH.y + 0.3, 0, 34, 2); add({ x: chz.x, y: chz.y, w: chz.w, h: chz.h, texts: ['Tockwell\'s winding chair, where he sits at night to "unwind", slowly, all the way down, so that in the morning he can be wound up again. There is a key-shaped dent in the cushion.'] });
      add({ id: 'clocks-door', x: W('L', DU / 16 + 0.75, 0, 0)[0] - 14, y: W('L', DU / 16 + 0.75, 0, 0)[1] - 56, w: 26, h: 52, stop: true, fn: exitTo('velmarrow-clocks', 'Out into the lane. Behind you, every clock in the shop says goodbye, in reverse.', DU) });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var TOCK = L.prep({ key: 'vel-tock', skin: 0xd8a858, hair: 0x8a5a2a, dress: 0xa87838, hem: 0x6a4a28, shawl: 0xb88848, shoe: 0x3a2818, hat: 0x3a2a1a, beard: null, short: false, apron: 0x5a3a22, glasses: true, pin: 0xe0bc54, sprig: 0xe0bc54, eye: 0x1a1420 });
    function present(t) { var o = oq(); return !(o.tockOut ? o.tockOut(t) : win(t, 0.74, 0.80)); }
    GW.Interior.addRoom({
      key: 'velmarrow-clocks', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'Pell & Pell, Clocks', sub: 'The Old Quarter', subClosed: 'Closed. The clocks are still going (backwards).',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the window, ticking backwards.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Tockwell Pell', role: 'Clockmaker (Cogsworthy Pell\'s cousin)', look: TOCK, leaveAct: 'Off to wind the tower clock', awayAct: 'Winding the tower clock in Crooked Square',
        present: present, start: function (t) { return win(t, 0.84, 0.24) ? 'chair' : 'bench'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 2.0, face: 'down', act: 'Ticking across the shop', wait: [600, 900] },
          bench: { x: 3.2, y: 1.15, face: 'up', anim: 'reach', act: 'At the workbench, mending a clock so that it goes backwards properly', wait: [6000, 9000] },
          master: { x: 4.9, y: 1.0, face: 'right', anim: 'reach', act: 'Listening to the master clock with his head on one side', wait: [4000, 6000] },
          chair: { x: 4.4, y: 2.8, face: 'right', anim: 'sit', act: 'Unwinding in his winding chair for the night, very slowly', wait: [12000, 18000] } },
        edges: { door: ['mid'], mid: ['door', 'bench', 'master', 'chair'], bench: ['mid', 'master'], master: ['mid', 'bench'], chair: ['mid'] },
        next: function (at, t) { if (win(t, 0.84, 0.24)) return 'chair'; var pool = ['bench', 'bench', 'master'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { bench: ['"Tick. No. Tock. There."'], master: ['"Hm. Running beautifully. Backwards."'], chair: ['Tick... tock... tick... (he is unwinding)'], mid: ['"Mind the pendulums."'],
          click: ['"Goodbye, and welcome! Tockwell Pell. My cousin Cogsworthy says hello first. I say it last. Between us, we cover everything."', '"Once a day my clocks go the right way, for a minute. The same minute the canal goes the wrong way. I do not know why. I have my suspicions. They are mostly about the Duchess."'],
          arrive: ['"Wound! The tower is wound. Anticlockwise, as is proper."'], leave: ['"The tower needs winding! Goodbye. I mean, I will be back. I mean, goodbye."'] } }]
    });
  })();

  // =================================================================== Gamp's Umbrellas
  (function () {
    var GEOM = { nx: 5, ny: 4, wh: 96 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null;
    var F = { BENCH: { x0: 3.4, y0: 0.2, x1: 4.8, y1: 0.8 }, STAND: { x: 1.8, y: 0.8 } };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3302, door: { u0: DU }, noWindow: true, planks: ['#5a6a7a', '#4a5a6a', '#3a4a5a', '#2a3a4a', '#7a8a9a'],
        wallPaint: velWalls(['#6a8aa8', '#5a7a98'], ['#2a3a5a', '#1a2a4a']),
        decor: function (WR, WL) {
          WL.F(40, 44, 16, 16, WL.D('#3a2a1c')); WL.F(41, 45, 14, 14, WL.D('#8aa4c8'));                     // the shop window (left wall)
          WR.F(12, 70, 46, 9, WR.D('#2a2a3a')); WR.F(13, 71, 44, 7, WR.D('#f4ead0')); for (var k = 0; k < 9; k++) WR.F(16 + k * 4, 73, 2, 3, WR.D('#3a6a9a'));   // the sign: GAMP'S
          for (k = 0; k < 6; k++) WR.F(8 + k * 10, 34, 6, 26, WR.D(['#5a2a7a', '#d8483f', '#2a6a4a', '#e0bc54', '#3a6a9a', '#c85a7a'][k]));   // furled umbrellas hung on the wall
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // umbrellas open on the ceiling
      var UC = ['#5a2a7a', '#d8483f', '#2a6a4a', '#e0bc54', '#3a6a9a', '#c85a7a', '#8a5aa8'];
      for (i = 0; i < 7; i++) { var up = P(0.8 + (i % 4) * 1.1, 1.2 + Math.floor(i / 4) * 1.4, 84 - (i % 2) * 6); ell(g, up[0], up[1], 11, 5, OUT); ell(g, up[0], up[1] - 1, 10, 4, UC[i]); for (var s2 = -8; s2 <= 8; s2 += 4) R(g, up[0] + s2, up[1] - 1, 1, 4, '#1a1420'); R(g, up[0], up[1], 1, 8, '#3a2a1a'); }
      add({ x: P(0.6, 1.0, 90)[0] - 20, y: P(0.6, 1.0, 90)[1] - 10, w: 120, h: 40, texts: ['Umbrellas hung open from the ceiling like a flock of bright, patient birds. The shop is the driest room in the Old Quarter, which Mabel says is the umbrellas\' doing, and not the roof\'s.'] });
      // the stand of odd umbrellas
      var ST = F.STAND; shadowOn(g, ST.x, ST.y, 14, 6); box(g, ST.x - 0.3, ST.y - 0.3, ST.x + 0.3, ST.y + 0.3, 0, 16, '#3a3a48', '#2a2a38', '#1a1a28');
      ['#e0bc54', '#2a6a4a', '#d8483f'].forEach(function (c, j) { var sp = P(ST.x - 0.15 + j * 0.15, ST.y, 16); R(g, sp[0], sp[1] - 26, 1, 26, '#2a2a2a'); ell(g, sp[0], sp[1] - 27, 3, 2, c); });
      var sz = boxRect(ST.x - 0.3, ST.y - 0.3, ST.x + 0.3, ST.y + 0.3, 0, 44, 2); add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['The stand of special umbrellas. "FOR SUN (UNTESTED)." "FOR INDOORS (IN CASE)." "FOR A FISH (THE FISH CHOSE IT)." Each has a price tag in rupees. Nobody has ever had any rupees. Mabel accepts compliments.'] });
      // the repair bench
      var BE = F.BENCH; box(g, BE.x0, BE.y0, BE.x1, BE.y1, 0, 20, '#8a6a42', '#6a4a2a', '#4a2a1a');
      var bp = P(4.1, 0.5, 21); R(g, bp[0] - 10, bp[1] - 2, 20, 2, '#2a2a2a'); ell(g, bp[0] + 4, bp[1] - 4, 6, 2, '#5a2a7a');
      var bz = boxRect(BE.x0, BE.y0, BE.x1, BE.y1, 0, 22, 2); add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['The repair bench: spokes, silk, thread, and an umbrella turned inside out by a wind that, Mabel says, "had opinions".'] });
      // the egg: the umbrella in the window (third tap: it rains under it, indoors)
      var wp = W('L', 48 / 16, 0, 46), wn = 0;
      add({ x: wp[0] - 12, y: wp[1] - 22, w: 24, h: 28, fn: function (sc) {
        wn++;
        if (wn % 3 === 0) { sc.say('You open the umbrella in the window. It rains. Under the umbrella. Indoors. A small, personal, perfectly steady drizzle, just on you. Mabel claps. "The Homesick! For visitors who miss Velmarrow before they have even left. My best seller."', wp[0], wp[1] - 30, 'parch'); sc.findEgg('raining-umbrella'); }
        else sc.say(['An umbrella in the window, deep blue, with a little silver cloud stitched on top. The label says: "DO NOT OPEN INDOORS. (DO, THOUGH.)"', 'You give the umbrella a little shake. Something inside it goes "drip".'][(wn - 1) % 2], wp[0], wp[1] - 30, 'parch');
      } });
      add({ id: 'umb-door', x: W('L', DU / 16 + 0.75, 0, 0)[0] - 14, y: W('L', DU / 16 + 0.75, 0, 0)[1] - 56, w: 26, h: 52, stop: true, fn: exitTo('velmarrow-umbrellas', 'Back out into the rain, with no umbrella. Mabel waves you off. "Nobody here opens one anyway, dear."', DU) });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var MABEL = L.prep({ key: 'vel-mabel', skin: 0xe8b890, hair: 0x8a3a2a, dress: 0x3a6a9a, hem: 0x2a4a6a, shawl: 0x5a2a7a, shoe: 0x2a2020, hat: 0x5a2a7a, beard: null, short: true, apron: null, glasses: false, pin: 0xe0bc54, sprig: 0xd8483f, eye: 0x2b1c30 });
    function present(t) { var o = oq(); var out = o.mabelOut ? o.mabelOut(t) : (win(t, 0.30, 0.36) || win(t, 0.78, 0.82)); return win(t, 0.22, 0.88) && !out; }
    GW.Interior.addRoom({
      key: 'velmarrow-umbrellas', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'Gamp\'s Umbrellas', sub: 'The Old Quarter', subClosed: 'Closed. The umbrellas are folded and asleep.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the window. Mabel looks at it professionally.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Mabel Gamp', role: 'Umbrella maker', look: MABEL, leaveAct: 'Out on the lane with the umbrella rack', awayAct: 'Out on the lane with the rack (or home asleep)',
        present: present, start: function () { return 'bench'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 2.2, face: 'down', act: 'Fussing over the umbrellas', wait: [600, 900] },
          bench: { x: 4.1, y: 1.3, face: 'up', anim: 'reach', act: 'At the repair bench, talking an umbrella round', wait: [6000, 9000] },
          stand: { x: 2.4, y: 1.3, face: 'left', anim: 'reach', act: 'Straightening the special umbrellas', wait: [4000, 6000] } },
        edges: { door: ['mid'], mid: ['door', 'bench', 'stand'], bench: ['mid', 'stand'], stand: ['mid', 'bench'] },
        next: function (at) { var pool = ['bench', 'bench', 'stand'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { bench: ['"There, there. You are an umbrella. You can do this."'], stand: ['"The fish one is reserved. For the fish."'], mid: ['"Mind the drips. They are mine."'],
          click: ['"Mabel Gamp. Umbrellas for every weather, including some we have not had yet."', '"An ordinary umbrella? Oh, sold out, dear. Always sold out. Have you tried the one for sun?"'],
          arrive: ['"Rack sorted! In you come, out of the rain. Well. Out of most of it."'], leave: ['"The rack! The lane is waiting!"'] } }]
    });
  })();

  // =================================================================== The Leaning Bookshop
  (function () {
    var GEOM = { nx: 6, ny: 4, wh: 100 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null;
    var F = { PERCH: { x: 4.6, y: 2.8 }, TABLE: { x: 2.6, y: 2.8 } };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3303, door: { u0: DU }, noWindow: true, planks: ['#6a5a4a', '#5a4a3a', '#4a3a2a', '#3a2a1a', '#8a7a5a'],
        wallPaint: velWalls(['#7a6a7a', '#6a5a6a'], ['#3a2a2a', '#2a1a1a']),
        decor: function (WR, WL) {
          // shelves that lean (right wall): each row a little more slanted than the last
          for (var r = 0; r < 5; r++) for (var c = 0; c < 64; c++) { var z = 30 + r * 13 + Math.round(c * (0.04 + r * 0.02)); WR.F(4 + c, z, 1, 1, WR.D('#5a3a22')); if (c % 2 === 0 && (c * 7 + r * 3) % 9 > 1) WR.F(4 + c, z + 1, 2, 7 + ((c * 3 + r) % 3), WR.D(['#5a2a3a', '#2a4a5a', '#5a4a2a', '#3a5a3a', '#6a3a6a'][(c + r) % 5])); }
          // the old map (left wall): the water drawn high, a crown with a keyhole over the Sunken Ward
          WL.F(10, 50, 30, 22, WL.D('#3a2a1c')); WL.F(11, 51, 28, 20, WL.D('#e0d0a8'));
          WL.F(11, 51, 28, 9, WL.D('#8aa4c8')); WL.F(24, 51, 3, 20, WL.D('#8aa4c8'));
          WL.F(15, 56, 5, 3, WL.D('#c8a040')); WL.F(15, 59, 1, 1, WL.D('#c8a040')); WL.F(17, 59, 1, 1, WL.D('#c8a040')); WL.F(19, 59, 1, 1, WL.D('#c8a040')); WL.F(17, 57, 1, 1, WL.D('#1a2a5a'));
          WL.F(44, 40, 1, 46, WL.D('#7a5a3a')); WL.F(50, 40, 1, 46, WL.D('#7a5a3a')); for (r = 0; r < 7; r++) WL.F(44, 44 + r * 6 + Math.round(r * 0.3), 7, 1, WL.D('#7a5a3a'));   // a ladder leaning the other way
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the drying line of books (egg)
      var la = P(0.6, 1.9, 80), lb = P(5.4, 1.9, 80); L.line(g, la[0], la[1], lb[0], lb[1], '#c8b8a0');
      var BC = ['#5a2a3a', '#2a4a5a', '#5a4a2a', '#3a5a3a', '#6a3a6a', '#8a5a2a'];
      for (i = 0; i < 7; i++) { var bq = P(1.0 + i * 0.6, 1.9, 78); R(g, bq[0] - 4, bq[1], 8, 7, OUT); R(g, bq[0] - 3, bq[1] + 1, 3, 5, BC[i % 6]); R(g, bq[0], bq[1] + 1, 3, 5, BC[(i + 2) % 6]); R(g, bq[0], bq[1] - 1, 1, 2, '#8a6a3a'); }
      var dq = P(3.4, 1.9, 78), dn = 0;
      add({ x: Math.min(la[0], lb[0]), y: la[1] - 6, w: Math.abs(lb[0] - la[0]), h: 22, fn: function (sc) {
        dn++;
        if (dn === 1) sc.say('Books pegged open on a line to dry, like washing. Quillon turns them every hour so they dry evenly. One has dried into a different book entirely. He sells it anyway.', dq[0], dq[1] - 26, 'parch');
        else { sc.say('You unpeg the wettest book on the line. It is dripping. The title, in gold: "HOW TO STAY DRY: A COMPLETE GUIDE." Chapter One: "Do not live in Velmarrow." You peg it back up, gently. It drips on your shoe, smugly.', dq[0], dq[1] - 26, 'parch'); sc.findEgg('drying-book'); dn = 0; }
      } });
      // the old map (clue)
      var mp = W('L', 25 / 16, 0, 62);
      add({ x: mp[0] - 18, y: mp[1] - 14, w: 36, h: 28, fn: function (sc) {
        sc.say('A map of Velmarrow three hundred years old, in a frame that has been carefully kept dry. The water is drawn far higher than it is now; half the streets are canals. Over the Sunken Ward, someone has inked a small crown, and where its blue stone should be, a keyhole. Quillon, behind you: "Not for sale. Not even for compliments."', mp[0], mp[1] - 26, 'parch');
        clue('old-map');
      } });
      // Quillon's perch, the reading table, a lamp
      var PE = F.PERCH; shadowOn(g, PE.x, PE.y, 10, 5); var pp = P(PE.x, PE.y, 0); R(g, pp[0] - 1, pp[1] - 30, 2, 30, '#5a3a22'); R(g, pp[0] - 8, pp[1] - 32, 16, 3, '#7a5a3a');
      var pz = boxRect(PE.x - 0.3, PE.y - 0.3, PE.x + 0.3, PE.y + 0.3, 0, 34, 2); add({ x: pz.x, y: pz.y, w: pz.w, h: pz.h, texts: ['Quillon\'s reading perch: a tall stool with a bar to stand on. He reads on one leg, for hours, turning pages with his beak.'] });
      var T = F.TABLE; shadowOn(g, T.x, T.y, 16, 7); box(g, T.x - 0.45, T.y - 0.35, T.x + 0.45, T.y + 0.35, 0, 18, '#8a6a4a', '#6a4a2a', '#4a2a1a');
      var bk = P(T.x, T.y, 18); R(g, bk[0] - 6, bk[1] - 3, 12, 3, '#5a2a3a'); R(g, bk[0] - 5, bk[1] - 4, 10, 1, '#f4ead0');
      var lm = P(T.x + 0.3, T.y - 0.2, 18); R(g, lm[0] - 2, lm[1] - 10, 5, 8, '#ffd890'); halo(gg, lm[0], lm[1] - 6, 56, '#ffc070', 0.5); art.flames.push([lm[0], lm[1] - 6, 6200]);
      var tz = boxRect(T.x - 0.45, T.y - 0.35, T.x + 0.45, T.y + 0.35, 0, 18, 2); add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['A reading table with a lamp and an open book: "A HISTORY OF VELMARROW, VOLUME ONE: THE RAIN." Volume Two is also called "The Rain". So are Three to Eleven.'] });
      add({ id: 'books-door', x: W('L', DU / 16 + 0.75, 0, 0)[0] - 14, y: W('L', DU / 16 + 0.75, 0, 0)[1] - 56, w: 26, h: 52, stop: true, fn: exitTo('velmarrow-books', 'Back out across the Ink Canal. The bookshop leans after you, a little, to see you off.', DU) });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var QUILLON = L.prep({ key: 'vel-quillon', skin: 0xe8ecf0, hair: 0x9aa4b0, dress: 0x8a9aaa, hem: 0x4a5462, shawl: 0x3a4a5a, shoe: 0xc8a040, hat: 0x3a4a5a, beard: null, short: false, apron: null, glasses: true, pin: 0xe0b030, sprig: 0x3a4450, eye: 0x1a1420 });
    function present(t) { var o = oq(); var out = o.quillonOut ? o.quillonOut(t) : win(t, 0.48, 0.54); return win(t, 0.22, 0.88) && !out; }
    GW.Interior.addRoom({
      key: 'velmarrow-books', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Leaning Bookshop', sub: 'The Old Quarter, by the Ink Canal', subClosed: 'Closed. The books are drying.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the window. The books on the line drip in time.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Quillon Crane', role: 'Bookseller (heron)', look: QUILLON, leaveAct: 'Off to look for a book that fell in', awayAct: 'Out in the lanes, looking into puddles (or asleep)',
        present: present, start: function () { return 'perch'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 1.6, face: 'down', act: 'Stalking slowly between the shelves', wait: [600, 900] },
          perch: { x: 4.2, y: 2.6, face: 'right', anim: 'reach', act: 'Reading on one leg at his perch', wait: [7000, 10000] },
          line: { x: 3.0, y: 1.3, face: 'up', anim: 'reach', act: 'Turning the books on the drying line', wait: [4000, 6000] },
          table: { x: 2.1, y: 2.5, face: 'right', anim: 'reach', act: 'At the reading table, with Volume Seven ("The Rain")', wait: [5000, 7000] } },
        edges: { door: ['mid'], mid: ['door', 'perch', 'line', 'table'], perch: ['mid', 'line'], line: ['mid', 'perch'], table: ['mid'] },
        next: function (at) { var pool = ['perch', 'perch', 'line', 'table'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { perch: ['"Hmm. Hmm. Ah. Hmm."'], line: ['"Nearly dry. Nearly. Velmarrow nearly."'], table: ['"Volume Seven is my favourite. It is about the rain."'], mid: ['"Mind the lean."'],
          click: ['"Quillon Crane, bookseller. Mind the shelves. They lean one way, the shop leans the other. It evens out."', '"That map? Not for sale. Nobody knows who drew the crown on it. I have a theory. My theory has a keyhole in it."'],
          arrive: ['"No luck with the book. It is still out there somewhere, staying dry."'], leave: ['"Noon! The puddles are at their clearest. I shall look again."'] } }]
    });
  })();
})();
