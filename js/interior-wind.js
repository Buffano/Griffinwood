/* Griffinwood Village - js/interior-wind.js (v49)  Three rooms on the Windsteps (js/windsteps.js)
 *   'wind-loft'      Bristle's kite loft: the long table where you build your kite (js/kite.js; eggs kite-maker, sock-tail).
 *   'wind-teahouse'  Granny Persimmon's teahouse: the oldest kite and its knot (clue claw-knot), and three steamer baskets with Ginkgo
 *                    under one of them (egg ginkgo-tail).
 *   'wind-door'      The cave the wind comes out of. A cloud yak is asleep in the doorway: fly your kite on its snores, three taps, until
 *                    the tail tickles its nose (egg yak-sneeze, flag 'wind').
 * EVERYBODY LOOKS THE SAME INDOORS AND OUT: people are drawn with RT.roomPerson from GW.WindArt.LOOKS, the very looks the map's walkers use,
 * and the yak is GW.WindArt.yak in both places. Who is in: GW.Windsteps.where(id, t).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib || !GW.WindArt || !GW.Windsteps) return;
  var L = GW.Interior._lib, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo, WA = GW.WindArt, WS = GW.Windsteps;
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function foot(g, x0, y0, x1, y1, z) { var n = 'rgba(0,0,0,0)'; box(g, x0, y0, x1, y1, 0, z, n, n, n); }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function ambOn(sc) {
    sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('cottage'); } catch (e) { /* optional */ }
    var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function leaveSoon(key, ms) { setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === key) GW.Interior.close(); } catch (e) { /* stays */ } }, ms); }
  function doorStatic(add, id, key, line, DU) { var d = W('L', DU / 16 + 0.75, 0, 0); add({ id: id, x: d[0] - 14, y: d[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) { sc.say(line, d[0] + 10, d[1] - 58, 'parch'); L.sfx('door'); leaveSoon(key, 650); } }); }
  function has(k) { return !!(GW.East && GW.East.has(k)); }
  function flag(k) { if (GW.East) GW.East.set(k); }
  function clue(id) { try { if (GW.EastMystery) GW.EastMystery.clue(id); } catch (e) { /* optional */ } }
  function room(o) { GW.Interior.addRoom(Object.assign({ building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; }, overlays: overlays, closed: function () { return false; } }, o)); }
  function tex(sc, key, draw) { if (!sc.textures.exists(key)) sc.textures.addCanvas(key, draw()); return key; }
  function person(id) { var k = WA.LOOKS[id]; return L.prep({ key: 'w-' + id, custom: GW.RoadTrip.roomPerson(function () { return WA.LOOKS[id]; }), skin: k.skin, hair: k.hair, dress: k.coat, hem: k.accent, shawl: k.accent, shoe: k.shoe, hat: k.hat, short: true, apron: null, glasses: false, pin: k.accent, sprig: k.accent, eye: 0x1a1420 }); }
  // tapping somebody: their two lines, with their griffin story in between. A getter that only the tap reads, so nothing else 'hears' a story.
  function talker(id, o) { var n = 0, r = {}; Object.keys(o).forEach(function (k) { r[k] = o[k]; }); Object.defineProperty(r, 'click', { enumerable: false, get: function () { n++; return [n % 3 === 2 ? WS.story(id, Math.floor(n / 3)) : WS.talk(id, n % 3 === 1 ? 0 : 1)]; } }); return r; }
  // panelled walls: warm plaster, dark timber, a paper window or two
  function timber(plas, wins) {
    var side = 0;
    return function (Fn, D, len, lit, r2) {
      var H = 150, i, s = side++ % 2; Fn(0, 0, len, H, D(plas[0])); for (i = 0; i < len * 3; i++) Fn(r2() * len | 0, r2() * H | 0, 2, 1, D(plas[1 + (i % 2)]));
      Fn(0, 0, len, 5, D('#5a3a20')); Fn(0, 5, len, 1, D('#b88a5a')); Fn(0, 92, len, 4, D('#5a3a20')); Fn(0, 96, len, 1, D('#b88a5a')); for (i = 0; i < len; i += 32) { Fn(i, 0, 3, H, D('#5a3a20')); Fn(i, 0, 1, H, D('#8a6040')); }
      (wins[s] || []).forEach(function (x) { Fn(x - 1, 47, 26, 34, D('#5a3a20')); Fn(x + 1, 49, 22, 30, '#ffe8b8'); for (i = 0; i < 4; i++) Fn(x + 1 + i * 6, 49, 1, 30, D('#8a6040')); for (i = 0; i < 4; i++) Fn(x + 1, 49 + i * 8, 22, 1, D('#8a6040')); });
    };
  }
  function hang(g, A, x, y) { g.drawImage(A.c, Math.round(x - A.ax), Math.round(y - A.ay)); }

  // =================================================================== The Kite Loft
  (function () {
    var GEOM = { nx: 9, ny: 7, wh: 140 }, DU = 66, DOORY = DU / 16 + 0.75, ART = null;
    var TABLE = { x0: 3.4, y0: 2.7, x1: 6.8, y1: 4.0 }, POTS = { x0: 7.4, y0: 0.4, x1: 8.7, y1: 1.6 }, ROLLS = { x0: 0.4, y0: 0.4, x1: 1.6, y1: 1.4 };
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4901, door: { u0: DU }, noWindow: true, planks: ['#c49468', '#b08458', '#8a6040', '#6a4628', '#dcb084'], wallPaint: timber(['#e8d4ac', '#dcc498', '#f4e4c4'], [[52], [20]]) }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i, KA = GW.Kite;
      // kites all over the walls
      [['fish', 1, 4, 'bows', 'R', 1.9, 118], ['moon', 2, 6, 'streamers', 'R', 6.6, 122], ['diamond', 4, 7, 'bells', 'R', 8.2, 110], ['teapot', 0, 7, 'bows', 'L', 1.5, 120], ['diamond', 5, 2, 'streamers', 'L', 3.0, 112]].forEach(function (k) { var p = W(k[4], k[5], 0.05, k[6]); hang(g, KA.art({ shape: k[0], a: k[1], b: k[2], tail: k[3] }, 0, true), p[0], p[1]); });
      var kw = W('R', 6.9, 0, 100); add({ x: kw[0] - 34, y: kw[1] - 26, w: 76, h: 60, texts: ['Forty kites. Bristle has given them all names. That one is Gerald.', 'A row of kites on the wall, each with a small label: "TOO KEEN." "SHY." "GOES LEFT." "GERALD."'] });
      var kl = W('L', 2.2, 0, 100); add({ x: kl[0] - 34, y: kl[1] - 28, w: 64, h: 60, texts: ['A kite shaped like a teapot. "I was hungry," says the label.', 'Last year\'s champion. It once went up on a Monday and came down on the Thursday, smelling of snow.'] });
      // the long table: paper, paint, a half-made kite
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 18, '#dcb084', '#a87850', '#8a6040');
      var t0 = P(4.4, 3.35, 18), t1 = P(5.7, 3.3, 18); poly(g, [P(3.7, 2.9, 18), P(5.0, 2.9, 18), P(5.0, 3.8, 18), P(3.7, 3.8, 18)], '#fbf4e0'); poly(g, [P(4.35, 2.95, 18), P(4.9, 3.35, 18), P(4.35, 3.75, 18), P(3.8, 3.35, 18)], '#d85a4a'); poly(g, [P(4.35, 2.95, 18), P(4.9, 3.35, 18), P(4.35, 3.35, 18)], '#f4c838');
      ['#d84a4a', '#f4c838', '#3a9a98', '#8a5ab8'].forEach(function (c, j) { var p = P(5.4 + j * 0.33, 3.0 + (j % 2) * 0.5, 18); R(g, p[0] - 3, p[1] - 6, 7, 6, '#e8e0d0'); ell(g, p[0], p[1] - 6, 3, 1.5, c); }); R(g, t1[0] - 10, t1[1] + 5, 16, 1, '#5a3a20'); R(g, t1[0] + 6, t1[1] + 4, 4, 3, '#f8ecd0');
      art.tableP = [t0[0], t0[1]]; halo(gg, t0[0] + 8, t0[1], 60, '#ffe8b0', 0.3);
      add({ x: t0[0] - 28, y: t0[1] - 22, w: 84, h: 44, first: true, fn: function (sc) {
        if (sc.hush && sc.hush()) return; var first = !has('kite');
        KA.card(function (s) { flag('kite'); sc.say(first ? 'Paper, two sticks, a pot of glue, and a certain amount of holding your breath. And there it is. Bristle looks at it for a long time. "It wants to go up," he says. "You can tell. Look at its face."' : 'You take it apart, and put it together differently. It does not seem to mind. Bristle says kites like a change.', t0[0] + 10, t0[1] - 26, 'parch'); sc.findEgg('kite-maker'); if (s.tail === 'socks') { sc.findEgg('sock-tail'); } if (first) setTimeout(function () { try { if (GW.Interior.isOpen()) sc.say('"No wind, of course," says Bristle. "It comes out of the Wind\'s Door, up over the last bridge. Somebody ought to go and look."', t0[0] + 10, t0[1] - 26, 'parch'); } catch (e) { /* closed */ } }, 6500); });
      } });
      // rolls of paper, and paint pots
      box(g, ROLLS.x0, ROLLS.y0, ROLLS.x1, ROLLS.y1, 0, 16, '#8a6040', '#7a5232', '#5a3a20'); for (i = 0; i < 7; i++) { var rp = P(0.6 + (i % 4) * 0.27, 0.6 + (i >> 2) * 0.4, 16), rc = ['#d84a4a', '#f8ecd0', '#4a78d0', '#5aa85a', '#f08a3a', '#8a5ab8', '#f4c838'][i]; R(g, rp[0] - 2, rp[1] - 26 + (i % 3) * 3, 5, 26 - (i % 3) * 3, rc); R(g, rp[0] - 2, rp[1] - 27 + (i % 3) * 3, 5, 2, '#fff8e8'); }
      var rr = P(1.0, 0.9, 16); add({ x: rr[0] - 20, y: rr[1] - 32, w: 40, h: 46, texts: ['Rolls of kite paper in every colour, and one roll labelled "INVISIBLE". It has been left out for weeks and nobody can find it.', 'Best kite paper. It rustles when you walk past, hopefully.'] });
      box(g, POTS.x0, POTS.y0, POTS.x1, POTS.y1, 0, 22, '#c49468', '#8a6040', '#6a4628'); for (i = 0; i < 6; i++) { var pp = P(7.7 + (i % 3) * 0.4, 0.7 + (i >> 1 & 1) * 0.5, 22); R(g, pp[0] - 3, pp[1] - 7, 7, 7, '#d8d0c0'); ell(g, pp[0], pp[1] - 7, 3, 1.5, ['#d84a4a', '#3a9a98', '#f4c838', '#4a78d0', '#f08a3a', '#5aa85a'][i]); }
      var pt = P(8.0, 1.0, 22); add({ x: pt[0] - 24, y: pt[1] - 16, w: 48, h: 36, texts: ['A shelf of paints and a jar of glue. The glue jar is glued to the shelf. The shelf is glued to the wall. "It was a long afternoon," says a note.', 'Odd socks, in a basket marked "TAILS". One of them has a name sewn in: PAPRIKA.'] });
      doorStatic(add, 'loft-door', 'wind-loft', 'Out onto the steps, with glue on your elbow.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    room({ key: 'wind-loft', geom: GEOM, title: 'The Kite Loft', sub: 'Highstring, the Windsteps', subClosed: 'Made, mended, and apologised for.', paint: paint, windowLine: function () { return has('wind') ? 'Through the paper window: the shadows of kites, going past, and past, and past.' : 'Through the paper window: the shadows of kites, hanging very still.'; },
      build: function (sc, art) { ambOn(sc); sc.mine = null; sc.mineKey = ''; void art; },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); if (sc.closing && GW.Kite) GW.Kite.close(); var s = has('kite') && GW.Kite.get(); if (!s) return; var k = 'gwi-kite-' + GW.Kite.key(s, 0, true); if (k !== sc.mineKey) { sc.mineKey = k; tex(sc, k, function () { return GW.Kite.art(s, 0, true).c; }); var p = P(5.1, 1.4, 104); if (!sc.mine) sc.mine = sc.A(sc.add.image(p[0], p[1], k).setOrigin(27 / 54, 20 / 96).setDepth(5300)); else sc.mine.setTexture(k); sc.uiCam && sc.uiCam.ignore && sc.uiCam.ignore(sc.mine); } if (sc.mine) sc.mine.setAngle(Math.sin(time * 0.0012) * 3); },
      people: [{ name: WA.NAMES.bristle, role: WA.ROLES.bristle, look: person('bristle'), leaveAct: 'Out to test the air', awayAct: 'At the kite pole, holding up a wet finger',
        present: function (t) { return WS.where('bristle', t) === 'wind-loft'; }, start: function () { return 'table'; },
        spots: { door: { x: 0.75, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 4.9, face: 'down', act: 'Looking for the scissors (in his hat)', wait: [700, 1100] }, table: { x: 5.2, y: 4.6, face: 'up', act: 'At the long table, gluing', wait: [9000, 14000] }, shelf: { x: 6.7, y: 1.9, face: 'up', anim: 'reach', act: 'Choosing a red', wait: [5000, 8000] } },
        edges: { door: ['mid'], mid: ['door', 'table'], table: ['mid', 'shelf'], shelf: ['table'] }, next: function (at) { return at === 'table' ? (Math.random() < 0.5 ? 'shelf' : 'mid') : 'table'; },
        lines: talker('bristle', { table: ['"Hold still," says Bristle, to a kite.', '"The trick is to think light thoughts."'], shelf: ['"Red. Or the OTHER red."'], mid: ['"Scissors, scissors..."'], arrive: ['"Not a breath. Right. Forty-one."'], leave: ['"I\'ll just check. It might have started."'] }) }]
    });
  })();

  // =================================================================== Persimmon's Teahouse
  (function () {
    var GEOM = { nx: 9, ny: 7, wh: 120 }, DU = 66, DOORY = DU / 16 + 0.75, ART = null, wrong = 0;
    var STOVE = { x0: 6.9, y0: 0.4, x1: 8.6, y1: 1.6 }, T1 = { x0: 3.2, y0: 2.4, x1: 4.6, y1: 3.6 }, T2 = { x0: 6.2, y0: 4.2, x1: 7.6, y1: 5.4 }, SHELF = { x0: 0.4, y0: 0.4, x1: 2.9, y1: 1.2 };
    function basket(g, x, y, lid) { ell(g, x, y, 9, 4, '#8a6034'); R(g, x - 9, y - 8, 19, 8, '#c89a5a'); for (var i = -8; i < 9; i += 3) R(g, x + i, y - 8, 1, 9, '#a87c44'); R(g, x - 9, y - 3, 19, 1, '#8a6034'); if (lid) { ell(g, x, y - 8, 9, 4, '#dcb47a'); ell(g, x, y - 10, 7, 3, '#e8c890'); R(g, x - 1, y - 14, 3, 2, '#8a6034'); } else ell(g, x, y - 8, 8, 3, '#5a3a20'); }
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4902, door: { u0: DU }, noWindow: true, planks: ['#a8784c', '#96683e', '#7a5232', '#5a3a20', '#c49468'], wallPaint: timber(['#f0dcb4', '#e4cca0', '#f8ecd0'], [[], [18]]), rug: function (x, y) { var d = Math.max(Math.abs(x - 5) / 3.4, Math.abs(y - 4) / 2.3); return d < 1 ? (d > 0.92 ? '#e0b050' : d > 0.84 ? '#7a2e3a' : ((Math.floor(x * 2) + Math.floor(y * 2)) % 2 ? '#9a3e46' : '#8f3840')) : null; } }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the oldest kite, on the wall
      var ok = W('R', 4.9, 0.03, 92), S2 = 26; poly(g, [[ok[0], ok[1] - S2], [ok[0] + S2 * 0.8, ok[1] - 4 + S2 * 0.4], [ok[0], ok[1] + S2 * 1.1], [ok[0] - S2 * 0.8, ok[1] - 4 - S2 * 0.4]], '#5a4028'); poly(g, [[ok[0], ok[1] - S2 + 2], [ok[0] + S2 * 0.8 - 2, ok[1] - 4 + S2 * 0.4], [ok[0], ok[1] + S2 * 1.1 - 2], [ok[0] - S2 * 0.8 + 2, ok[1] - 4 - S2 * 0.4]], '#c8a878');
      R(g, ok[0], ok[1] - S2 + 2, 1, S2 * 2, '#7a5a38'); for (i = 0; i < 9; i++) { R(g, ok[0] - 3 - i, ok[1] - 4 - i * 0.9, 3, 2, '#e8bc48'); R(g, ok[0] + 1 + i, ok[1] - 3 - i * 0.2, 3, 2, '#e8bc48'); } R(g, ok[0] - 1, ok[1] - 4, 4, 7, '#c8932a'); for (i = 0; i < 26; i++) R(g, ok[0] + Math.sin(i * 0.3) * 3, ok[1] + S2 * 1.1 + i * 0.8, 1, 1, '#f4ead0'); ell(g, ok[0] + 1, ok[1] + S2 * 1.1 + 13, 3, 2.4, '#f0c050'); R(g, ok[0], ok[1] + S2 * 1.1 + 12, 2, 2, '#8a5a24');
      add({ x: ok[0] - 24, y: ok[1] - 28, w: 48, h: 76, first: true, fn: function (sc) { clue('claw-knot'); if (has('end')) { sc.say('The oldest kite in Highstring. The claw knot has gone. There is only a little kink in the string, where it used to be. "One of them came by for tea," says Persimmon, "and undid it. FINISHED, dear." She is polishing a cup that is already clean.', ok[0], ok[1] - 32, 'parch'); return; } sc.say(['The oldest kite in Highstring, gone the colour of toast. There is a griffin painted on it. Halfway down the string is a knot like no knot in the village. "No paw did that, dear," says Persimmon. "That\'s a claw knot. We tie one like it when we mean to come back to a thing. It means NOT FINISHED YET."', 'Nobody has ever untied the knot. Nobody has even dusted it. "It isn\'t ours to finish," says a small card, underneath.'][(sc.okN = (sc.okN == null ? -1 : sc.okN) + 1) % 2], ok[0], ok[1] - 32, 'parch'); } });
      // stove, with a tower of steamers
      box(g, STOVE.x0, STOVE.y0, STOVE.x1, STOVE.y1, 0, 20, '#9a8a7a', '#6a5c50', '#54483e'); var sv = P(7.7, 1.0, 20); for (i = 0; i < 6; i++) { R(g, sv[0] - 11, sv[1] - 8 - i * 7, 23, 7, i % 2 ? '#c89a5a' : '#d8ac6c'); R(g, sv[0] - 11, sv[1] - 8 - i * 7, 23, 1, '#8a6034'); } ell(g, sv[0], sv[1] - 43, 11, 4, '#e8c890'); art.steamP = [sv[0], sv[1] - 46]; var fr = P(7.7, 1.6, 6); R(g, fr[0] - 5, fr[1] - 6, 10, 7, '#2a1a14'); art.flames.push([fr[0], fr[1], 5000]); halo(gg, fr[0], fr[1], 44, '#ff9a40', 0.4);
      add({ x: sv[0] - 14, y: sv[1] - 50, w: 28, h: 66, texts: ['Six steamer baskets, one on top of another, leaning like somebody listening. Dumplings. There are always dumplings.', '"The bottom ones are ready, dear," says Persimmon. "It is getting to them that is the art."'] });
      // low tables with cushions and cups
      [T1, T2].forEach(function (T, j) { box(g, T.x0, T.y0, T.x1, T.y1, 0, 10, '#c49468', '#8a6040', '#6a4628'); var c = P((T.x0 + T.x1) / 2, (T.y0 + T.y1) / 2, 10); ell(g, c[0], c[1] - 3, 6, 5, ['#3a7a78', '#7a4a8a'][j]); R(g, c[0] + 5, c[1] - 6, 5, 2, ['#3a7a78', '#7a4a8a'][j]); ell(g, c[0], c[1] - 8, 3, 1.5, '#f0e0c0'); [[-13, 1], [12, 3]].forEach(function (q) { ell(g, c[0] + q[0], c[1] + q[1], 3, 2, '#f8f0e0'); ell(g, c[0] + q[0], c[1] + q[1] - 1, 2, 1, '#b8743a'); }); add({ x: c[0] - 20, y: c[1] - 14, w: 40, h: 24, texts: [['Tea in a round pot. It tastes of smoke and pine, and a little of being told you have grown.', 'You lift the lid. Steam goes straight up, in one thin line, and stops. No draught at all.'], ['Two cups, still warm. One has a very large bite out of the saucer.', 'A pot of tea, in a knitted cosy shaped like a mountain.']][j] }); });
      [[2.6, 3.0], [5.2, 3.1], [5.6, 4.9], [8.1, 5.0]].forEach(function (c, j) { var p = P(c[0], c[1], 0); ell(g, p[0], p[1], 9, 4.5, ['#4a6a9a', '#c8743a', '#5a8a5a', '#a84a5a'][j]); ell(g, p[0], p[1] - 2, 8, 4, ['#6a8aba', '#e0904a', '#7aaa74', '#c86a74'][j]); });
      // the three spare baskets
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 12, '#a87850', '#7a5232', '#5a3a20'); art.bask = [0.85, 1.65, 2.45].map(function (x, j) { var p = P(x, 0.8, 12); basket(g, p[0], p[1], j !== 2); return p; });
      art.bask.forEach(function (p, j) { add({ x: p[0] - 10, y: p[1] - 18, w: 20, h: 22, fn: function (sc) {
        if (j !== 2) { wrong++; sc.say(j === 0 ? 'You lift the lid. Dumplings. "Those are for LATER," says a small voice from two baskets along. There is a silence. "Nobody said that," it adds.' : 'You lift the lid. Napkins, folded into griffins. Something nearby is trying very hard not to giggle.', p[0], p[1] - 22, 'parch'); return; }
        if (WS.where('ginkgo', sc.gt == null ? 0.5 : sc.gt) !== 'wind-teahouse') { sc.say('The last basket is empty, and still warm. There is one orange hair in it. He must be out helping. He will be back when it gets dark.', p[0], p[1] - 22, 'parch'); return; }
        sc.found = 6000; sc.say(['"You didn\'t FIND me," says Ginkgo, standing up in the basket. "I LET you." He is holding his own tail, very firmly, by the end. "I found this, too," he says.', '"I\'m a dumpling," says Ginkgo. You agree that he is.'][(sc.gkN = (sc.gkN == null ? -1 : sc.gkN) + 1) % 2], p[0] + 6, p[1] - 38, 'parch'); sc.findEgg('ginkgo-tail');
      } }); });
      var lm = W('L', 5.7, 0.05, 82); R(g, lm[0] - 3, lm[1] - 6, 7, 10, '#e85a3a'); R(g, lm[0] - 1, lm[1] - 5, 3, 8, '#ffd080'); halo(gg, lm[0], lm[1], 30, '#ffb060', 0.4);
      doorStatic(add, 'tea-door', 'wind-teahouse', 'Out into the still air, full of dumplings.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function basketFront() { var o = mk(19, 9), g = o.g; R(g, 0, 0, 19, 8, '#c89a5a'); for (var i = 1; i < 19; i += 3) R(g, i, 0, 1, 8, '#a87c44'); R(g, 0, 5, 19, 1, '#8a6034'); R(g, 0, 0, 19, 1, '#dcb47a'); return o.c; }
    room({ key: 'wind-teahouse', geom: GEOM, title: 'Persimmon\'s Teahouse', sub: 'Highstring, the Windsteps', subClosed: 'There is always tea.', paint: paint, windowLine: function () { return has('wind') ? 'Through the paper window: washing, going like flags.' : 'Through the paper window: washing, hanging like washing.'; },
      build: function (sc, art) {
        ambOn(sc); sc.found = 0; sc.stm = [0, 1, 2].map(function () { return sc.A(sc.add.image(0, 0, tex(sc, 'gwi-wind-steam', function () { var o = mk(9, 7); ell(o.g, 4, 3, 4, 3, '#ffffff'); return o.c; })).setDepth(5300).setAlpha(0)); });
        // Ginkgo in his basket: the same drawing as outside, standing behind the basket's rim. Only his ears show until you find him.
        var b = art.bask[2], F = GW.RoadTrip.roomPerson(function () { return WA.LOOKS.ginkgo; })('idle', 'down', 0); if (F) { sc.gk = sc.A(sc.add.image(b[0], b[1], tex(sc, 'gwi-wind-ginkgo', function () { var o = mk(F.c.width, F.c.height); o.g.drawImage(F.c, 0, 0); return o.c; })).setOrigin(F.ax / F.c.width, F.ay / F.c.height).setDepth(60)); sc.gkF = sc.A(sc.add.image(b[0], b[1] + 1, tex(sc, 'gwi-wind-basket', basketFront)).setOrigin(0.5, 1).setDepth(61)); }
      },
      tick: function (sc, dt, t, time) {
        if (sc.closing && sc.ambOff) sc.ambOff(); sc.gt = t; if (!sc.stm) return; var p = sc.art.steamP; sc.stm.forEach(function (s, j) { var k = (time * 0.0003 + j / 3) % 1; s.setPosition(p[0] + Math.sin(k * 5 + j) * (has('wind') ? 7 : 1), p[1] - k * 30).setAlpha(0.55 * (1 - k)); });
        if (sc.gk) { var inn = WS.where('ginkgo', t) === 'wind-teahouse', b = sc.art.bask[2]; if (sc.found > 0) sc.found -= dt; var up = sc.found > 0 ? 6 : 0, H = sc.gk.height || 36, cut = sc.found > 0 ? 27 : 0; sc.gk.setVisible(inn && sc.found > 0).setPosition(b[0], b[1] + 6 - up); if (sc.gk.setCrop && cut) sc.gk.setCrop(0, 0, 40, Math.min(H, cut)); sc.gkF.setVisible(inn && sc.found > 0); if (inn && sc.found <= 0 && Math.floor(time / 1400) % 4 === 0) { sc.gkF.setVisible(true).setPosition(b[0] + Math.round(Math.sin(time * 0.05)), b[1] + 1); } else sc.gkF.setPosition(b[0], b[1] + 1); }
      },
      people: [{ name: WA.NAMES.persimmon, role: WA.ROLES.persimmon, look: person('persimmon'), leaveAct: 'Out to sit on the steps', awayAct: 'On the teahouse steps, being right about things',
        present: function (t) { return WS.where('persimmon', t) === 'wind-teahouse'; }, start: function () { return 'stove'; },
        spots: { door: { x: 0.75, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 4.6, face: 'down', act: 'Fetching something, and forgetting what', wait: [700, 1100] }, stove: { x: 7.0, y: 2.3, face: 'up', anim: 'reach', act: 'Seeing to the dumplings', wait: [8000, 12000] }, seat: { x: 5.2, y: 3.0, face: 'down', anim: 'sit', act: 'Resting her eyes', wait: [9000, 14000] } },
        edges: { door: ['mid'], mid: ['door', 'seat'], seat: ['mid', 'stove'], stove: ['seat'] }, next: function (at) { return at === 'stove' ? 'seat' : 'stove'; },
        lines: talker('persimmon', { stove: ['"Nearly done. I have been saying so since Tuesday."'], seat: ['"I\'m not asleep, dear. I\'m resting my eyes."'], mid: ['"Now, what did I come over here for?"'], arrive: ['"Right again. Now, tea."'], leave: ['"I shall be on the steps, if anybody wants to be told anything."'] }) },
      { name: WA.NAMES.paprika, role: WA.ROLES.paprika, look: person('paprika'), leaveAct: 'Off to see to the washing', awayAct: 'At the washing line',
        present: function (t) { return WS.where('paprika', t) === 'wind-teahouse'; }, start: function () { return 'seat'; },
        spots: { door: { x: 0.75, y: DOORY, face: 'left' }, mid: { x: 2.2, y: 5.2, face: 'down', act: 'Counting pegs', wait: [700, 1100] }, seat: { x: 5.6, y: 4.8, face: 'down', anim: 'sit', act: 'Having her tea, and an opinion', wait: [12000, 18000] }, look: { x: 4.4, y: 5.9, face: 'down', act: 'Refolding the napkins', wait: [4000, 6000] } },
        edges: { door: ['mid'], mid: ['door', 'look'], look: ['mid', 'seat'], seat: ['look'] }, next: function (at) { return at === 'seat' ? 'look' : 'seat'; },
        lines: talker('paprika', { seat: ['"More pegs. That is all I am saying."'], look: ['"Who folded these? A GOOSE?"'], mid: ['"Nineteen, twenty, twenty-one..."'], arrive: ['"Don\'t get up. Well, a bit."'], leave: ['"It won\'t dry itself. It won\'t dry at ALL."'] }) }]
    });
  })();

  // =================================================================== The Wind's Door
  (function () {
    var GEOM = { nx: 11, ny: 8, wh: 150 }, DU = 84, ART = null;
    var C = ['#3a4c54', '#4c626a', '#627c82', '#82a0a0'];
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4903, door: { u0: DU }, noWindow: true, planks: ['#5c747a', '#526a70', '#465a62', '#34444c', '#7a9698'],
        wallPaint: function (Fn, D, len, lit, r2) { var H = 180, i, k; Fn(0, 0, len, H, D(C[1])); for (k = 0; k < 11; k++) { var z = 12 + k * 15, w = 0; for (i = 0; i < len; i++) { w += (r2() - 0.5) * 0.7; var zz = z + Math.sin(i * 0.05 + k) * 5 + w; Fn(i, zz | 0, 1, 5, D(C[2])); Fn(i, (zz | 0) + 5, 1, 1, D(C[3])); Fn(i, (zz | 0) - 1, 1, 1, D(C[0])); } } for (i = 0; i < len / 5; i++) Fn(r2() * len | 0, r2() * 20 | 0, 5, 3, D('#468e62')); } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the tunnel the wind comes out of, in the far corner, with the light of the open sky at the other end
      var t = P(2.3, 2.3, 0); art.mouth = [t[0], t[1] - 44]; ell(g, t[0], t[1] - 44, 58, 56, '#26343c'); ell(g, t[0], t[1] - 44, 54, 52, C[3]); for (i = 0; i < 22; i++) { var an = i * Math.PI / 11; R(g, t[0] + Math.cos(an) * 49, t[1] - 44 + Math.sin(an) * 47, 3, 3, C[1]); } ell(g, t[0], t[1] - 43, 45, 43, '#1a2830'); ell(g, t[0], t[1] - 43, 34, 33, '#2c4854'); ell(g, t[0], t[1] - 43, 22, 21, '#5a8a9a'); ell(g, t[0], t[1] - 43, 12, 11, '#c8ecf4'); halo(gg, t[0], t[1] - 43, 60, '#c0f0ff', 0.35);
      add({ x: t[0] - 50, y: t[1] - 92, w: 100, h: 42, fn: function (sc) { sc.say(has('wind') ? ['The wind comes pouring out of the mountain, cold and clean, smelling of somewhere else. It goes round you, politely, and off to work.', 'You shout your name into the tunnel. The wind takes it away. Much later, from the sea side, you hear it arrive.'][(sc.wdN = (sc.wdN == null ? -1 : sc.wdN) + 1) % 2] : 'The tunnel the wind comes out of. You can see a round spot of sky at the far end, and most of a yak in between.', t[0], t[1] - 96, 'parch'); } });
      foot(g, 2.6, 2.6, 6.0, 5.4, 24); art.yakP = P(4.3, 4.1, 0);
      add({ id: 'yak', x: art.yakP[0] - 56, y: art.yakP[1] - 66, w: 116, h: 72, fn: function (sc) { yak(sc); } });
      // the stone with the names of the winds
      box(g, 8.6, 0.5, 10.2, 1.3, 0, 30, C[3], C[1], C[0]); var st = P(9.4, 1.3, 15); for (i = 0; i < 4; i++) R(g, st[0] - 12, st[1] - 8 + i * 5 + 0, 18 - (i % 2) * 5, 1, C[0]); add({ x: st[0] - 20, y: st[1] - 36, w: 44, h: 52, texts: ['A stone with the names of the winds carved on it: "MORNING. WASHING DAY. THE COLD ONE. KITES. THE ONE THAT TAKES HATS." Underneath, newer: "PLEASE KNOCK."', 'A stone table for leaving things on. Somebody has left a bun, for the wind. The wind has had a bite.'] });
      foot(g, 8.7, 5.9, 10.1, 7.1, 8); var nb = P(9.4, 6.5, 0); ell(g, nb[0], nb[1], 20, 9, '#7a5a32'); ell(g, nb[0], nb[1] - 2, 18, 8, '#9a7a48'); ell(g, nb[0], nb[1] - 3, 13, 5, '#e8dcc4'); add({ x: nb[0] - 20, y: nb[1] - 12, w: 40, h: 22, texts: ['Everything the wind has brought back by mistake: nine hats, a love letter, a kite called Gerald (the first one), and a scarf that is still trying to leave.', 'Lost hats. The wind puts them here, and feels bad about it.'] });
      doorStatic(add, 'wind-out', 'wind-door', 'Back out onto the mountain.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function yak(sc) {
      var p = sc.art.yakP, x = p[0] + 10, y = p[1] - 72; if (has('wind')) { sc.say('A yak-shaped patch of warm floor. The wind goes round it, out of habit.', p[0], p[1] - 24, 'parch'); return; } if (sc.busy) return;
      try { if (GW.Journal && GW.Journal.sighted) GW.Journal.sighted('cloud-yak'); } catch (e) { /* optional */ }
      if (!has('kite') || !GW.Kite.get()) { sc.say(['There is a cloud yak in the doorway. It is wedged in all the way round, like a cork, and it is fast asleep. It breathes in. The whole cave leans. It breathes out: the only wind for miles. You could nearly fly something on that.', 'You push. Your arms go in up to the shoulder. The yak smiles, and gets comfier.', 'You say "excuse me". You say it again, louder. A chime rings, out of sympathy. It will need tickling, by something with a long tail.'][(sc.ykN = (sc.ykN == null ? -1 : sc.ykN) + 1) % 3], x, y, 'parch'); return; }
      sc.fly = (sc.fly || 0) + 1;
      if (sc.fly === 1) { sc.say('You hold up your kite, and wait. The yak breathes in. The yak breathes OUT, and your kite goes up, on a snore, as if it had been doing it all its life. (Again!)', x, y, 'parch'); return; }
      if (sc.fly === 2) { sc.say('You let out a little string. The kite drifts over the enormous white face, and its tail trails, very gently, across the enormous pink nose. The nose twitches. Ah, says the yak. Ahh.', x, y, 'parch'); return; }
      sc.busy = true; sc.sneeze = 2600; L.sfx('door'); sc.say('AAAH-CHOOOO!', x, y, 'parch'); sc.findEgg('yak-sneeze'); flag('wind');
      setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'wind-door') sc.say('The yak shoots backwards out of the doorway like a cork from a bottle, still asleep. And behind it, all at once, comes a whole week of wind.', x, y, 'parch'); } catch (e) { /* closed */ } }, 2400);
      setTimeout(function () { sc.busy = false; try { if (GW.Interior.isOpen() && GW.Interior.current() === 'wind-door') GW.Interior.close(); } catch (e) { /* stays */ } }, 7600);
      setTimeout(function () { try { if (WS.active()) GW.RoadTrip.card('The wind is back', 'Forty-one kites, and every hat in Highstring, go up at once.'); } catch (e) { /* optional */ } }, 8600);
    }
    function streak() { var o = mk(34, 2); R(o.g, 0, 0, 34, 1, '#ffffff'); R(o.g, 6, 1, 20, 1, '#d8f4fa'); return o.c; }
    room({ key: 'wind-door', geom: GEOM, title: 'The Wind\'s Door', sub: 'The Windsteps', subClosed: 'Please knock.', paint: paint, windowLine: function () { return 'It is a door, not a window. The wind is very firm about this.'; },
      build: function (sc, art) {
        ambOn(sc); sc.fly = 0; sc.busy = false; sc.sneeze = 0; sc.gone = has('wind') ? 1 : 0; var p = art.yakP;
        ['0sleep', '1sleep', '0twitch', '0sneeze'].forEach(function (k) { tex(sc, 'gwi-yak-' + k, function () { var A = WA.yak(+k[0], k.slice(1)), o = mk(A.c.width, A.c.height); o.g.drawImage(A.c, 0, 0); return o.c; }); }); var Y = WA.yak(0);
        sc.yk = sc.A(sc.add.image(p[0], p[1] + 8, 'gwi-yak-0sleep').setOrigin(Y.ax / Y.c.width, Y.ay / Y.c.height).setDepth(70));
        sc.wn = [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return sc.A(sc.add.image(0, 0, tex(sc, 'gwi-wind-streak', streak)).setDepth(5350).setAlpha(0)); });
        sc.ch = [0, 1, 2, 3, 4].map(function (j) { return sc.A(sc.add.image(art.mouth[0] - 32 + j * 16, art.mouth[1] - 52 + Math.abs(j - 2) * 3, tex(sc, 'gwi-wind-chime' + (j % 2), function () { var o = mk(5, 24); R(o.g, 2, 0, 1, 14, '#d8c890'); R(o.g, 0, 14, 5, 8, j % 2 ? '#e8bc48' : '#8ad0c0'); R(o.g, 0, 14, 1, 8, '#ffffff'); return o.c; })).setOrigin(0.5, 0).setDepth(80)); });
        var s = GW.Kite && GW.Kite.get(); sc.kt = null; if (s && has('kite')) { [0, 1, 2].forEach(function (f) { tex(sc, 'gwi-kitef-' + GW.Kite.key(s, f, false), function () { return GW.Kite.art(s, f, false).c; }); }); sc.kk = GW.Kite.key.bind(null, s); sc.kt = sc.A(sc.add.image(p[0], p[1], 'gwi-kitef-' + sc.kk(0, false)).setOrigin(27 / 54, 20 / 96).setDepth(5360).setAlpha(0)); }
      },
      tick: function (sc, dt, t, time) {
        if (sc.closing && sc.ambOff) sc.ambOff(); if (!sc.yk) return; var p = sc.art.yakP, wind = has('wind'), br = Math.sin(time * 0.0016), f = sc.fly || 0;
        if (sc.sneeze > 0) { sc.sneeze -= dt; var k = sc.sneeze < 1500 ? 1 - Math.max(0, sc.sneeze) / 1500 : 0; sc.yk.setTexture('gwi-yak-0sneeze').setPosition(p[0] + k * k * 330 + (k ? 0 : Math.sin(time * 0.05) * 2), p[1] + 8 - Math.sin(k * 3.14) * 60).setAlpha(k > 0.85 ? (1 - k) / 0.15 : 1).setAngle(k * 40); if (sc.sneeze <= 0) sc.gone = 1; }
        else sc.yk.setVisible(!sc.gone).setTexture('gwi-yak-' + (f >= 2 ? '0twitch' : br > 0 ? '1sleep' : '0sleep')).setPosition(p[0] + (f >= 2 && Math.floor(time / 120) % 8 === 0 ? 1 : 0), p[1] + 8);
        sc.wn.forEach(function (w, j) { var q = ((time * (wind ? 0.0007 : 0.0003) + j * 0.137) % 1); w.setPosition(sc.art.mouth[0] + 20 + q * 140, sc.art.mouth[1] + 16 + (j % 5) * 13 + q * 44 + Math.sin(q * 7 + j) * 5).setAngle(14).setAlpha(wind ? 0.7 * Math.sin(q * 3.14) : br < -0.2 && j < 3 ? 0.4 * Math.sin(q * 3.14) : 0); });
        sc.ch.forEach(function (c, j) { c.setAngle(wind ? Math.sin(time * 0.006 + j) * 16 : 0); });
        if (sc.kt) { var up = f >= 2 ? [38, -96] : f === 1 ? [64, -92] : [70, -30]; sc.kx = (sc.kx == null ? 70 : sc.kx) + (up[0] - (sc.kx == null ? 70 : sc.kx)) * Math.min(1, dt / 500); sc.ky = (sc.ky == null ? -30 : sc.ky) + (up[1] - (sc.ky == null ? -30 : sc.ky)) * Math.min(1, dt / 500); sc.kt.setTexture('gwi-kitef-' + sc.kk(Math.floor(time / 260) % 3, false)).setPosition(p[0] + sc.kx + Math.sin(time * 0.002) * 4, p[1] + sc.ky + br * 5).setAlpha(f > 0 && !(sc.gone && !sc.busy) ? 1 : 0); }
      } });
  })();
})();
