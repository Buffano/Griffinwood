/* Griffinwood Village - js/interior-old.js (v45)
 * Three rooms in the Old Streets, Underneath (js/oldstreets.js opens them), carved from the rock, three hundred years quiet:
 *   'old-bakery'  The founders' bakery: the great cold oven and the bread stamp inside it (clue bread-stamp); ask the sprites and they
 *                 light the oven for the first time in three hundred years (egg oven-warm). The soot cat, asleep on the warm stones.
 *   'old-school'  The old schoolroom: little stone desks, one slate never wiped (clue slate-promise), and the blackboard with a chalk
 *                 griffin on it (egg chalk-griffin, add your own line). Glim, when she is not out (GW.OldStreets.glimOut).
 *   'old-lamps'   The lamplighter's house, where the sprites sleep: tiny beds in old lanterns (egg sprite-beds), the lamp log.
 *                 Wick, when she is not out (GW.OldStreets.wickOut).
 * The sprites in rooms are little floating flames (images added in build), listed by extraPeople. Furniture painted with poly().
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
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
  function os() { return GW.OldStreets || {}; }
  function dig(id) { try { if (GW.DigMystery) GW.DigMystery.clue(id); } catch (e) { /* optional */ } }
  function now() { try { return window.__gwScene ? window.__gwScene.timeOfDay : 0.4; } catch (e) { return 0.4; } }
  // carved rock walls: warm grey, cut in big smooth courses, with a painted band
  function rockWalls(band) {
    return function (Fn, D, len, lit, r2) {
      var WHt = 160, row, i; Fn(0, 0, len, WHt, D('#6a625c'));
      for (row = 0; row * 14 < WHt; row++) { Fn(0, row * 14, len, 1, D('#4a4240')); for (i = (row % 2) * 12 + (r2() * 6 | 0); i < len; i += 24) Fn(i, row * 14, 1, 14, D('#4a4240')); }
      for (i = 0; i < len * 2; i++) Fn(r2() * len | 0, r2() * WHt | 0, 1, 1, D('#7a726c'));
      Fn(0, 60, len, 4, D(band)); for (i = 0; i < len; i += 8) Fn(i + 2, 61, 3, 2, D('#e8dcc0'));
    };
  }
  var STONE = ['#7a726c', '#6e665e', '#5a524c', '#3a3430', '#8a827a'];
  // a lantern sprite floating in a room (added in build, so it can follow the clock)
  function spriteIn(sc, hue, x, y, key) {
    var UA = GW.UnderArt; if (!UA || !UA.sprite) return null;
    var ims = [0, 1, 2].map(function (f) { var k = 'gwi-sprite-' + hue + '-' + f; if (!sc.textures.exists(k)) sc.textures.addCanvas(k, UA.sprite(hue, f).c); return k; });
    var im = sc.A(sc.add.image(x, y, ims[0]).setOrigin(0.5, 1).setDepth(5400));
    var gl = null; try { gl = sc.A(sc.add.image(x, y - 8, 'gwi-sparkle', 'f0').setDepth(5399).setScale(3).setTint([0xffc070, 0xffa0b0, 0xa0c8ff][hue]).setAlpha(0.6)); } catch (e) { gl = null; }
    return { im: im, gl: gl, keys: ims, x: x, y: y, key: key };
  }
  function tickSprite(s, time, on) { if (!s) return; var b = Math.sin(time * 0.004) * 4; s.im.setTexture(s.keys[Math.floor(time / 160) % 3]).setPosition(s.x, s.y + b).setVisible(on); if (s.gl) s.gl.setPosition(s.x, s.y - 10 + b).setVisible(on); }

  // =================================================================== The founders' bakery
  (function () {
    var GEOM = { nx: 7, ny: 5, wh: 110 }, DU = 34, ART = null, ovenN = 0, warm = false;
    var OVEN = { x0: 3.2, y0: 0.2, x1: 5.6, y1: 1.4 }, TABLE = { x0: 2.6, y0: 2.8, x1: 4.8, y1: 3.8 }, SHELF = { x0: 6.0, y0: 2.2, x1: 6.7, y1: 4.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4501, door: { u0: DU }, noWindow: true, planks: STONE, wallPaint: rockWalls('#a8743a'),
        decor: function (WR, WL) { WL.F(60, 40, 22, 14, '#5a3a20'); for (var k = 0; k < 4; k++) WL.F(62 + k * 5, 42, 4, 3, '#c8a060'); } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      // the great oven: a brick dome with a dark mouth
      box(g, OVEN.x0, OVEN.y0, OVEN.x1, OVEN.y1, 0, 34, '#8e5238', '#7a4430', '#5a3020');
      var om = P(4.4, 1.4, 12); ell(g, om[0], om[1] - 4, 12, 9, '#1a1210'); art.ovenP = om; art.flames = art.flames || [];
      add({ x: om[0] - 22, y: om[1] - 22, w: 44, h: 30, fn: function (sc) {
        ovenN++; dig('bread-stamp');
        if (ovenN === 1) { sc.say('The great oven, cold for three hundred years. Inside, on the oven floor, a wooden bread stamp: a griffin in a circle. The bakery in Griffinwood stamps every single loaf with this very griffin. Nobody up there ever knew where it came from.', om[0], om[1] - 30, 'parch'); return; }
        if (!warm) { warm = true; sc.ovenOn = true; sc.say('Flick zooms in through the door, looks at the oven, looks at you. "COLD? In a BAKERY?" She dives into the oven mouth. A pause. Then a soft WHUMP, and orange light, and warmth rolling out across the room for the first time in three hundred years. From somewhere comes a tiny, delighted purr: the soot cat, waking up.', om[0], om[1] - 30, 'parch'); sc.findEgg('oven-warm'); return; }
        sc.say('The old oven, warm again, glowing orange. It smells, faintly, impossibly, of bread.', om[0], om[1] - 30, 'parch');
      } });
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 16, '#7a726c', '#5a524c', '#4a4240');
      var tb = P(3.7, 3.3, 16); ell(g, tb[0] - 6, tb[1] - 2, 5, 3, '#a8743a'); ell(g, tb[0] + 6, tb[1], 4, 3, '#a8743a');
      add({ x: tb[0] - 26, y: tb[1] - 16, w: 52, h: 22, texts: ['A stone kneading table, worn into a soft dip in the middle by a hundred years of kneading. Two stone loaves sit on it, carved, perfect. Somebody missed bread so much they carved it.'] });
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 30, '#6e4828', '#4a2e18', '#3a2010');
      var sh = P(6.35, 3.4, 30); add({ x: sh[0] - 14, y: sh[1] - 20, w: 28, h: 30, texts: ['A shelf of bread tins, each with a name scratched on: "TAM." "BESS." "E.B." "THE BIG ONE." Children\'s tins, for children\'s loaves.'] });
      doorStatic(add, 'bakery-door', 'old-bakery', 'Out into the old street, smelling of bread that is not there.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'old-bakery', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Founders\' Bakery', sub: 'The Old Streets, Underneath', subClosed: 'A cold chimney, three hundred years cold.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'The window looks out on the dark street, and a lamp, and a soot cat on the step.'; },
      build: function (sc, art) { ambOn(sc); sc.ovenGlow = null; try { var om = art.ovenP; sc.ovenGlow = sc.A(sc.add.image(om[0], om[1] - 6, 'gwi-sparkle', 'f0').setDepth(5390).setScale(8).setTint(0xff9040).setAlpha(0)); } catch (e) { /* no glow */ } },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); if (sc.ovenGlow) sc.ovenGlow.setAlpha(warm ? 0.55 + 0.1 * Math.sin(time / 300) : 0); }
    });
  })();

  // =================================================================== The old schoolroom
  (function () {
    var GEOM = { nx: 7, ny: 6, wh: 110 }, DU = 40, ART = null, boardN = 0;
    var DESKS = [[2.4, 2.2], [4.0, 2.2], [5.6, 2.2], [2.4, 3.8], [4.0, 3.8], [5.6, 3.8]], TEACH = { x0: 2.8, y0: 0.4, x1: 4.6, y1: 1.0 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4502, door: { u0: DU }, noWindow: true, planks: STONE, wallPaint: rockWalls('#3a6a8a'),
        decor: function (WR, WL) {
          WR.F(20, 56, 70, 40, '#26302a'); WR.F(20, 56, 70, 2, '#6e4828');                                                       // the blackboard
          var c = '#e8e8e0'; WR.F(44, 70, 10, 6, c); WR.F(40, 76, 4, 10, c); WR.F(56, 76, 4, 10, c); WR.F(46, 66, 6, 4, c); WR.F(48, 62, 2, 4, c);   // a chalk griffin, wings up
          WR.F(26, 88, 30, 1, c); WR.F(64, 88, 20, 1, c);
          for (var k = 0; k < 6; k++) WL.F(56 + k * 6, 80, 4, 6, ['#a83a2a', '#3a8a4a', '#e0bc54'][k % 3]);                         // little coat pegs
        } });
      var g = K.g, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, TEACH.x0, TEACH.y0, TEACH.x1, TEACH.y1, 0, 18, '#7a5232', '#5a3a20', '#4a2e18');
      DESKS.forEach(function (d, j) {
        box(g, d[0] - 0.4, d[1] - 0.3, d[0] + 0.4, d[1] + 0.3, 0, 12, '#8a827a', '#6a625c', '#5a524c');
        var sp = P(d[0], d[1], 12); R(g, sp[0] - 5, sp[1] - 3, 10, 5, '#3a3a3a'); R(g, sp[0] - 5, sp[1] - 3, 10, 1, '#7a5232');
        if (j === 4) { R(g, sp[0] - 3, sp[1] - 2, 6, 1, '#e8e8e0'); R(g, sp[0] - 3, sp[1], 4, 1, '#e8e8e0'); art.slateP = sp; }
      });
      var sl = art.slateP;
      add({ x: sl[0] - 14, y: sl[1] - 12, w: 28, h: 18, fn: function (sc) { dig('slate-promise'); sc.say('One slate was never wiped. In a child\'s big careful letters: "WE WILL GO UP WHEN THE SKY IS KIND." Underneath, in a teacher\'s neat hand: "Yes. We will. Very good." And a little chalk star.', sl[0], sl[1] - 20, 'parch'); } });
      var dk = P(4.0, 2.2, 12); add({ x: dk[0] - 50, y: dk[1] - 14, w: 60, h: 20, texts: ['Little stone desks, child-sized, each with a slate, all wiped clean but one.'] });
      var bb = W('R', 55 / 16, 0, 76);
      art.eggs['chalk-griffin'] = { sx: bb[0], sy: bb[1] - 12 };
      add({ x: bb[0] - 36, y: bb[1] - 26, w: 72, h: 44, fn: function (sc) {
        boardN++;
        if (boardN === 3) { sc.say('You pick up the chalk (still there, in its little tray) and, under the old griffin, you draw a small sun, and write: "IT WAS KIND. YOU DID." The chalk squeaks. Somewhere a sprite sniffs, very loudly, and says it has something in its eye. Sprites do not have eyes like that.', bb[0], bb[1] - 32, 'parch'); sc.findEgg('chalk-griffin'); return; }
        sc.say(['The blackboard. A chalk griffin, wings up, drawn by a child who had never seen one, only heard. Under it, three lines in a row: the last lesson.', 'The last lesson on the board: "THINGS UP THERE. 1. The sky (blue). 2. The sun (do not look at it). 3. Rain (it is just water, do not be frightened)." There is space for more.'][(boardN - 1) % 2], bb[0], bb[1] - 32, 'parch');
      } });
      doorStatic(add, 'school-door', 'old-school', 'Out into the old street. Walking, not running. (You are not late.)', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function glimIn(t) { return !(os().glimOut ? os().glimOut(t) : win(t, 0.20, 0.80)); }
    GW.Interior.addRoom({
      key: 'old-school', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Old Schoolroom', sub: 'The Old Streets, Underneath', subClosed: 'Walk, don\'t run. (Run if late.)',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'A window onto the dark square. Somebody has painted a sun on the glass.'; },
      extraPeople: function (t) { return glimIn(t) ? [{ id: 'glim', name: 'Glim', role: 'A lantern sprite (record-keeper)', here: true, activity: 'Checking her list against the old register' }] : []; },
      build: function (sc) { ambOn(sc); var p = P(3.7, 1.6, 30); sc.glim = spriteIn(sc, 2, p[0], p[1], 'glim'); },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); tickSprite(sc.glim, time, glimIn(now())); }
    });
  })();

  // =================================================================== The lamplighter's house
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 110 }, DU = 34, ART = null, bedN = 0;
    var SHELF = { x0: 2.4, y0: 0.2, x1: 5.4, y1: 0.8 }, DESK = { x0: 3.6, y0: 3.2, x1: 5.2, y1: 4.2 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4503, door: { u0: DU }, noWindow: true, planks: STONE, wallPaint: rockWalls('#c8a040'),
        decor: function (WR) { WR.F(70, 20, 2, 80, '#7a5232'); WR.F(78, 20, 2, 80, '#7a5232'); for (var k = 0; k < 9; k++) WR.F(70, 26 + k * 9, 10, 2, '#7a5232'); } });   // the lamplighter's ladder
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 30, '#6e4828', '#4a2e18', '#3a2010');
      var lp = []; for (var k = 0; k < 5; k++) { var p = P(2.7 + k * 0.6, 0.5, 30); R(g, p[0] - 4, p[1] - 12, 8, 11, '#3a3a42'); R(g, p[0] - 3, p[1] - 10, 6, 8, '#5a5a66'); R(g, p[0] - 3, p[1] - 4, 6, 2, ['#e8a0a0', '#a0c8e8', '#f0d080', '#c8e8a0', '#e0c0f0'][k]); lp.push(p); halo(gg, p[0], p[1] - 6, 10, '#ffd070', 0.25); }
      var mid = lp[2]; art.eggs['sprite-beds'] = { sx: mid[0], sy: mid[1] - 20 };
      add({ x: lp[0][0] - 8, y: lp[0][1] - 18, w: lp[4][0] - lp[0][0] + 16, h: 22, fn: function (sc) {
        bedN++;
        if (bedN === 2) { sc.say('Five old lanterns on the shelf, each with a tiny quilt inside, and a tiny pillow, and a name stitched on: FLICK. WICK. GLIM. And two more: "SPARE," and "FOR WHOEVER WE MEET." The last little bed has been made up fresh. Today.', mid[0], mid[1] - 26, 'parch'); sc.findEgg('sprite-beds'); return; }
        sc.say('A shelf of old lanterns. Inside each one, something small and soft. You look closer.', mid[0], mid[1] - 26, 'parch');
      } });
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 16, '#7a5232', '#5a3a20', '#4a2e18');
      var bk = P(4.4, 3.7, 16); R(g, bk[0] - 8, bk[1] - 5, 16, 6, '#e8dcc0'); R(g, bk[0], bk[1] - 5, 1, 6, '#8a6a3a');
      add({ x: bk[0] - 20, y: bk[1] - 14, w: 40, h: 20, texts: ['The lamp log, in a big round hand. Every night for years: "Lit all eight." Then, the very last page: "Lit all eight. Going up tomorrow, all of us, at last. Keep them burning, little ones, until somebody comes. They will. - the Lamplighter."', 'Under the last entry, in tiny, tiny writing that wobbles like a flame: "kept them burning. somebody came. - F, W, G."'] });
      doorStatic(add, 'lamps-door', 'old-lamps', 'Out into the lamplit street.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function wickIn(t) { return !(os().wickOut ? os().wickOut(t) : win(t, 0.30, 0.70)); }
    GW.Interior.addRoom({
      key: 'old-lamps', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Lamplighter\'s House', sub: 'The Old Streets, Underneath', subClosed: 'Tiny warm lights behind the window.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'The window glows from inside. From outside, it looks like the cosiest window in the world. From inside, it is.'; },
      extraPeople: function (t) { return wickIn(t) ? [{ id: 'wick', name: 'Wick', role: 'A lantern sprite (sleepy)', here: true, activity: 'Asleep in her lantern bed (mostly)' }] : []; },
      build: function (sc) { ambOn(sc); var p = P(3.9, 0.5, 44); sc.wick = spriteIn(sc, 1, p[0], p[1], 'wick'); },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); tickSprite(sc.wick, time, wickIn(now())); }
    });
  })();
})();
