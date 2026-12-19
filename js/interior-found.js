/* Griffinwood Village - js/interior-found.js (v46)
 * Three rooms off the Founders' Hall, Underneath (js/founders.js opens them):
 *   'found-archive'  The archive: shelves of ledgers, the map of the two towns, one above the other (egg old-map), the archive mouse,
 *                    and the box marked FOR WHOEVER COMES DOWN (clue last-letter).
 *   'found-feast'    The feast kitchen: the menu of the going-up feast (egg going-up-feast), the crumb beetles.
 *   'found-gate'     The top of the great stair: a round stone ceiling with a carved griffin, the measuring rope (clue gate-up), and
 *                    the old lock. With all twelve clues: the finale (GW.Founders.finale; egg up-into-the-light). After it, the
 *                    stair is the fourth way up and down.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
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
  function dig(id) { try { if (GW.DigMystery) GW.DigMystery.clue(id); } catch (e) { /* optional */ } }
  function seen(id) { try { if (GW.Journal && GW.Journal.sighted) GW.Journal.sighted(id); } catch (e) { /* optional */ } }
  function sandWalls(Fn, D, len, lit, r2) {
    var WHt = 160, row, i; Fn(0, 0, len, WHt, D('#a8865e'));
    for (row = 0; row * 12 < WHt; row++) { Fn(0, row * 12, len, 1, D('#6a5038')); for (i = (row % 2) * 10 + (r2() * 4 | 0); i < len; i += 20) Fn(i, row * 12, 1, 12, D('#6a5038')); }
    for (i = 0; i < len * 2; i++) Fn(r2() * len | 0, r2() * WHt | 0, 1, 1, D('#c8a478'));
    Fn(0, 70, len, 4, D('#8a2a2a')); for (i = 0; i < len; i += 6) Fn(i + 1, 71, 2, 2, D('#e0bc54'));
  }
  var SAND = ['#b8946a', '#a8865e', '#9a7a56', '#6a5038', '#c8a478'];

  // =================================================================== The archive
  (function () {
    var GEOM = { nx: 7, ny: 5, wh: 120 }, DU = 34, ART = null, mapN = 0, boxN = 0;
    var SH1 = { x0: 2.2, y0: 0.2, x1: 6.8, y1: 0.8 }, SH2 = { x0: 6.2, y0: 1.6, x1: 6.8, y1: 4.6 }, DESK = { x0: 2.6, y0: 2.8, x1: 4.4, y1: 3.8 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4601, door: { u0: DU }, noWindow: true, planks: SAND, wallPaint: sandWalls,
        decor: function (WR, WL) {
          // the map of the two towns, one above the other (left wall)
          WL.F(52, 34, 40, 48, '#e8dcc0'); WL.F(52, 34, 40, 2, '#7a5232'); WL.F(54, 58, 36, 1, '#7a5232');
          for (var k = 0; k < 6; k++) { WL.F(56 + k * 5, 64 + (k % 2) * 4, 3, 3, '#8a6a3a'); WL.F(56 + k * 5, 42 + (k % 2) * 4, 3, 3, '#a83a2a'); }
          WL.F(70, 48, 2, 14, '#e0bc54');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      halo(gg, P(3.5, 2.5, 0)[0], P(3.5, 2.5, 0)[1] - 60, 160, '#ffd070', 0.25);
      box(g, SH1.x0, SH1.y0, SH1.x1, SH1.y1, 0, 50, '#6e4828', '#4a2e18', '#3a2010');
      box(g, SH2.x0, SH2.y0, SH2.x1, SH2.y1, 0, 40, '#6e4828', '#4a2e18', '#3a2010');
      for (var k = 0; k < 14; k++) { var p = P(2.4 + k * 0.32, 0.5, 14 + (k % 3) * 12); R(g, p[0], p[1] - 9, 3, 9, ['#7a2e33', '#2f5a4a', '#8a6a30', '#4c2a88'][k % 4]); }
      add({ x: P(4.5, 0.5, 30)[0] - 60, y: P(4.5, 0.5, 30)[1] - 40, w: 120, h: 60, texts: ['Shelves of ledgers: "SEEDS PLANTED." "LAMPS LIT." "BABIES BORN (HOORAY)." "DAYS UNTIL THE SKY IS KIND." Everything, written down, neatly, by people who meant to be remembered.'] });
      var mp = W('L', 72 / 16, 0, 58);
      art.eggs['old-map'] = { sx: mp[0], sy: mp[1] - 26 };
      add({ x: mp[0] - 30, y: mp[1] - 40, w: 60, h: 56, fn: function (sc) {
        mapN++;
        if (mapN === 2) { sc.say('Look closer: the top town has every house the bottom town has, and a few more, squeezed in later. And in the margin, a note in the founders\' hand: "When we build up there, put the fountain right over the stair. So we can always find our way home." The fountain of Griffinwood is a door. It always was.', mp[0], mp[1] - 46, 'parch'); sc.findEgg('old-map'); return; }
        sc.say('A big old map, two towns drawn on it, one above the other: the lower one labelled "HERE (FOR NOW)," the upper one labelled "THERE (SOON)." They are the same town. A gold line joins them, straight up, from a stair to a fountain.', mp[0], mp[1] - 46, 'parch');
      } });
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 16, '#7a5232', '#5a3a20', '#4a2e18');
      var bx = P(3.5, 3.3, 16); R(g, bx[0] - 9, bx[1] - 8, 18, 8, '#8a6a3a'); R(g, bx[0] - 9, bx[1] - 8, 18, 2, '#a8865e'); R(g, bx[0] - 5, bx[1] - 5, 10, 2, '#e8dcc0');
      add({ x: bx[0] - 22, y: bx[1] - 18, w: 44, h: 22, fn: function (sc) {
        boxN++; dig('last-letter');
        sc.say(boxN === 1 ? 'A wooden box on the desk, labelled in big careful letters: "FOR WHOEVER COMES DOWN." Inside, one letter. "If you are reading this, you came down from Griffinwood. Then it worked. We dug down to be safe, and we grew lamps, and we waited for a kind sky, and when it came we climbed up and built it all again in the light."' : '"...Thank you for remembering us. Mind the moles. They are very polite." And then the signatures: dozens of them, big and small. At the very bottom, very big and very wobbly: "E.B. (AGED 6) (I DUG A LOT OF IT)."', bx[0], bx[1] - 24, 'parch');
      } });
      // the archive mouse
      var ms = P(6.0, 4.4, 0); ell(g, ms[0], ms[1] - 2, 3, 2, '#8a7a6a'); R(g, ms[0] + 2, ms[1] - 4, 2, 2, '#8a7a6a'); R(g, ms[0] - 6, ms[1] - 1, 3, 1, '#c8a8a0');
      add({ x: ms[0] - 10, y: ms[1] - 10, w: 20, h: 14, fn: function (sc) { seen('archive-mouse'); sc.say('An archive mouse, in a tiny pair of cotton gloves, filing a single crumb under C. It has kept the archive in order for three hundred years. It looks at you as if you might be about to put something back in the wrong place.', ms[0], ms[1] - 16, 'parch'); } });
      doorStatic(add, 'archive-door', 'found-archive', 'Back out into the gold light of the hall.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'found-archive', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Archive', sub: 'The Founders\' Hall, Underneath', subClosed: 'Very old paper, kept very tidy.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No window: paper prefers the dark.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); }
    });
  })();

  // =================================================================== The feast kitchen
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 110 }, DU = 34, ART = null, menuN = 0;
    var HEARTH = { x0: 2.6, y0: 0.2, x1: 4.6, y1: 0.9 }, TABLE = { x0: 2.4, y0: 2.6, x1: 4.4, y1: 3.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4602, door: { u0: DU }, noWindow: true, planks: SAND, wallPaint: sandWalls,
        decor: function (WR, WL) { WR.F(60, 50, 26, 34, '#e8dcc0'); for (var k = 0; k < 7; k++) WR.F(63, 78 - k * 4, 14 + (k % 3) * 3, 1, '#5a3a20'); for (k = 0; k < 6; k++) WL.F(56 + k * 7, 70, 5, 5, '#9a9aa6'); } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, HEARTH.x0, HEARTH.y0, HEARTH.x1, HEARTH.y1, 0, 22, '#8e5238', '#7a4430', '#5a3020');
      var hp = P(3.6, 0.55, 22); ell(g, hp[0], hp[1] + 6, 8, 5, '#2a1a10');
      add({ x: hp[0] - 22, y: hp[1] - 10, w: 44, h: 30, texts: ['The great hearth, cold and swept. A spit across it, and a great iron pot. On the pot, chalked: "LAST ONE. MAKE IT A GOOD ONE."'] });
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 16, '#7a5232', '#5a3a20', '#4a2e18');
      var tb = P(3.4, 3.1, 16); for (var k = 0; k < 4; k++) ell(g, tb[0] - 12 + k * 8, tb[1] - 2 + (k % 2) * 2, 3, 2, '#9a9aa6');
      // crumb beetles on the table
      add({ x: tb[0] - 26, y: tb[1] - 14, w: 52, h: 20, fn: function (sc) { seen('crumb-beetle'); sc.say('Three tiny beetles, marching up and down the old table in a very thorough line. Crumb beetles. There have been no crumbs here for three hundred years. They are still checking. You never know.', tb[0], tb[1] - 20, 'parch'); } });
      var mn = W('R', 72 / 16, 0, 66);
      art.eggs['going-up-feast'] = { sx: mn[0], sy: mn[1] - 20 };
      add({ x: mn[0] - 20, y: mn[1] - 26, w: 40, h: 40, fn: function (sc) {
        menuN++;
        if (menuN === 2) { sc.say('At the very bottom of the menu, in a child\'s hand: "AND THEN WE GO UP AND HAVE BREAKFAST IN THE SUN." Somebody has drawn a fried egg, as a sun. Or a sun, as a fried egg. Either way: it happened.', mn[0], mn[1] - 32, 'parch'); sc.findEgg('going-up-feast'); return; }
        sc.say('The menu of the Going-Up Feast, chalked on a board: "STEW (ALL OF IT). BREAD (STAMPED). ROAST APPLES (FROM THE LAST TREE). GLOWCAP TEA. SPEECHES (SHORT)." The last word is underlined three times.', mn[0], mn[1] - 32, 'parch');
      } });
      doorStatic(add, 'feast-door', 'found-feast', 'Back into the hall. You are suddenly very hungry for roast apples.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'found-feast', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Feast Kitchen', sub: 'The Founders\' Hall, Underneath', subClosed: 'The ghost of a smell of roast apples.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No window. There is a painted sun on the wall, the size of a dinner plate, with a face.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); }
    });
  })();

  // =================================================================== The top of the great stair
  (function () {
    var GEOM = { nx: 5, ny: 5, wh: 150 }, DU = 30, ART = null, ropeN = 0;
    var LOCK = { x0: 2.0, y0: 2.0, x1: 3.0, y1: 3.0 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4603, door: { u0: DU }, noWindow: true, planks: SAND, wallPaint: sandWalls,
        decor: function (WR, WL) {
          // the measuring rope down the right wall, knotted every so often, with a brass tag at the top
          for (var z = 10; z < 150; z++) WR.F(40 + Math.round(Math.sin(z * 0.08)), z, 2, 1, z % 12 === 0 ? '#5a4024' : '#9a7a4a');
          WR.F(37, 140, 8, 5, '#e0bc54');
          for (var k = 0; k < 8; k++) WL.F(20 + k * 8, 10 + k * 15, 10, 3, '#8a7a5a');                                // the last steps, climbing the left wall
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      halo(gg, P(2.5, 2.5, 0)[0], P(2.5, 2.5, 0)[1] - 150, 120, '#fff0c0', 0.35);
      // the capstone overhead (seen as a ring of light far above), and the old lock on its pedestal
      var cs = P(2.5, 2.5, 140); ell(g, cs[0], cs[1], 34, 17, '#6a5038'); ell(g, cs[0], cs[1], 30, 15, '#c8a478'); ell(g, cs[0], cs[1], 8, 4, '#8a6a2a'); R(g, cs[0] - 3, cs[1] - 6, 6, 8, '#8a6a2a');
      box(g, LOCK.x0, LOCK.y0, LOCK.x1, LOCK.y1, 0, 22, '#c8a478', '#a8865e', '#8a6a4a');
      var lk = P(2.5, 2.5, 22); ell(g, lk[0], lk[1] - 2, 7, 4, '#3a3a42'); R(g, lk[0] - 1, lk[1] - 4, 2, 4, '#e0bc54');
      art.eggs['up-into-the-light'] = { sx: lk[0], sy: lk[1] - 14 };
      add({ x: cs[0] - 40, y: cs[1] - 22, w: 80, h: 40, fn: function (sc) { dig('gate-up'); sc.say('High above, the stair ends at a round stone ceiling, a great carved capstone with a griffin on it. A brass tag on the measuring rope reads: "TO THE SQUARE. THE FOUNTAIN IS ON TOP." You are standing right under the middle of Griffinwood.', cs[0], cs[1] - 26, 'parch'); } });
      var rp = W('R', 41 / 16, 0, 90);
      add({ x: rp[0] - 10, y: rp[1] - 40, w: 20, h: 80, fn: function (sc) { ropeN++; dig('gate-up'); sc.say(ropeN === 1 ? 'A measuring rope, knotted every arm\'s length, running all the way up to the capstone. A tag at the top: "UP TO THE SQUARE. (MIND THE FISH.)" Fish? Oh: the fountain.' : 'You give the rope a gentle tug. Far, far above, faint and wobbly, comes a sound you know: the splash of the Griffinwood fountain.', rp[0], rp[1] - 44, 'parch'); } });
      add({ x: lk[0] - 18, y: lk[1] - 20, w: 36, h: 30, fn: function (sc) {
        var F = GW.Founders || {};
        if (F.done && F.done()) { sc.say('The capstone stands open now, and light comes down the stair from the square. Up you go, into Griffinwood, past the fish.', lk[0], lk[1] - 26, 'parch'); sc.findEgg('up-into-the-light'); setTimeout(function () { try { if (GW.Interior.isOpen()) GW.Interior.close(); } catch (e) { /* closed */ } setTimeout(function () { if (GW.Under && GW.Under.up) GW.Under.up('fountain'); }, 700); }, 900); return; }
        if (F.canFinish && F.canFinish()) { sc.say('You put your hand on the old lock. Behind you, footsteps: lots of them, small and polite. Everyone has come.', lk[0], lk[1] - 26, 'parch'); sc.findEgg('up-into-the-light'); setTimeout(function () { if (F.finale) F.finale(); }, 1200); return; }
        var n = 0; try { n = GW.DigMystery.count(); } catch (e) { n = 0; }
        sc.say('An old lock on a stone pedestal, shaped like a griffin\'s eye. It turns the capstone. Glim\'s voice, from somewhere: "Not yet. Everything has to be remembered first. ' + n + ' of 12. It\'s on the list."', lk[0], lk[1] - 26, 'parch');
      } });
      doorStatic(add, 'gate-door', 'found-gate', 'Back down the great stair, into the hall.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'found-gate', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Top of the Great Stair', sub: 'The Founders\' Hall, Underneath', subClosed: 'Up, and up, and up.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No window. Just, far above, a thin ring of light around a great round stone.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); }
    });
  })();
})();
