/* Griffinwood Village - js/oldstreets.js  (v45)  Underneath, part 3: the Old Streets (the lost town, part 1)
 * East past Old Bigcap, down a long brick tunnel: a whole buried town, carved from the rock, laid out exactly like Griffinwood
 * above: a square with a dry fountain, a well in the same crooked corner, a mill lane, a bakery lane, a market. It is dark and
 * cold when you arrive. The lantern sprites live here: tiny bossy flames who guide you, and who light the old lamps if you ask.
 * Light every lamp (egg every-lamp) and the town glows again (flag 'lit', kept).
 * At the end of the street, the great doors of the Founders' Hall (v46): with the three town clues found and the lamps lit, the
 * sprites open them (egg hall-doors, flag 'hall').
 * Rooms (js/interior-old.js): the founders' bakery, the old schoolroom, the lamplighter's house (where the sprites sleep).
 * People (lantern sprites, GW.UnderArt.sprite): Flick (bossy, always about), Wick (sleepy: out 0.30-0.70, in the lamplighter's
 *   house otherwise), Glim (fussy, with a list: out 0.20-0.80, in the schoolroom otherwise).
 * Mystery: same-streets (the carved signpost here); bread-stamp (bakery), slate-promise (schoolroom).
 * Eggs: every-lamp, hopscotch, market-echo, hall-doors (+ oven-warm, chalk-griffin, sprite-beds in the rooms).
 * v47: with every lamp lit, the mill lane arch is clear (js/milllane.js) and the miller's house opens; once the old mill turns, the
 *   fountain runs (egg fountain-below).
 * Creatures (Bestiary 'under'): echo-bat, street-bunny, soot-cat.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm;

  var COLS = 24, ROWS = 20, OX = 152000;
  var SQ = { cx: 12.0, cy: 10.0, r: 3.2 };
  var PATHS = [[[0.2, 6.6], [5.0, 7.6], [9.2, 9.2]], [[12.0, 6.8], [12.0, 0.2]], [[14.8, 9.0], [16.0, 3.0], [16.0, 0.2]], [[12.0, 13.2], [11.4, 17.0], [7.0, 17.4]], [[15.0, 11.2], [17.4, 15.2], [17.4, 17.6]], [[9.0, 11.0], [6.8, 14.6]]];
  var ROAD = [[0.2, 6.6], [5.0, 7.6], [9.2, 9.2], [12.0, 10.0]];
  var L = {
    bakery: { gx: 5.8, gy: 13.0 }, school: { gx: 16.4, gy: 15.4 }, lamps: { gx: 6.8, gy: 1.8 },
    deco: [[2.6, 9.6], [18.2, 5.2], [20.2, 12.0], [2.4, 16.4], [9.8, 1.6], [20.6, 16.8], [13.6, 15.6]],
    basin: [12.0, 10.0], well: [8.6, 10.6], sign: [9.6, 7.6], stall: [15.6, 7.6], hop: [13.4, 13.0], cat: [10.6, 14.6], bunny: [4.4, 11.6],
    posts: [[5.4, 6.4], [7.6, 6.4], [14.6, 7.0], [14.8, 12.6], [9.2, 12.8], [12.0, 4.2], [16.8, 2.8], [11.2, 16.0]],
    flick: [[10.2, 8.4], [13.8, 8.6], [14.0, 11.8], [10.0, 11.6]], wick: [[6.4, 5.8], [8.4, 4.2]], glim: [[16.2, 10.4], [17.8, 13.2], [15.0, 14.6]]
  };
  function sqD(u, v) { return Math.hypot(u - SQ.cx, (v - SQ.cy)); }
  function pathD(K, u, v) { var d = 9; PATHS.forEach(function (p) { d = Math.min(d, K.segDist(u, v, p)); }); return d; }
  var HOUSES = function () { return [L.bakery, L.school, L.lamps].concat(L.deco.map(function (d) { return { gx: d[0], gy: d[1] }; })); };
  function inHouse(gx, gy, pad) { pad = pad || 0; return HOUSES().some(function (b) { return gx > b.gx - pad && gx < b.gx + 1.9 + pad && gy > b.gy - pad && gy < b.gy + 1.6 + pad; }); }
  function wickOut(t) { return win(t, 0.30, 0.70); }
  function glimOut(t) { return win(t, 0.20, 0.80); }
  function UN() { return GW.Under || {}; }
  function DM() { return GW.DigMystery || {}; }
  function dig(id) { try { if (GW.DigMystery) GW.DigMystery.clue(id); } catch (e) { /* optional */ } }
  function cluesHere() { return ['same-streets', 'bread-stamp', 'slate-promise'].every(function (c) { return DM().has && DM().has(c); }); }

  RT.CARDS['Glowcap>OldStreets'] = ['Underneath \u00b7 The Old Streets', 'East, down a long brick tunnel, and out into a town nobody up there remembers.'];
  RT.CARDS['Founders>OldStreets'] = ['Back to the Old Streets', 'Out through the great doors, into the lamplit square.'];

  var OS = GW.OldStreets = RT.kit({
    name: 'OldStreets', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'os', amb: 'north', snow: 0, rumour: 'under-streets',
    BOUNDS: { x: OX - 700, y: -560, w: 1560, h: 1340 },
    title: 'The Old Streets', role: 'Underneath Griffinwood', blurb: 'A whole town, under the town. The same square, the same well, the same crooked corner. Very quiet. Very tidy. Waiting.',
    start: { east: [1.6, 6.8], west: [1.6, 6.8], south: [16.0, 2.0], hall: [16.0, 2.0], mill: [12.0, 2.0] },
    tints: {}, indoors: true,
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function () { if (GW.UnderUI) GW.UnderUI.show('OldStreets'); }, onLeave: function () { if (GW.UnderUI) GW.UnderUI.hide('OldStreets'); }
  });
  OS.layout = L; OS.inHouse = inHouse; OS.inWater = function () { return false; };
  function st() { var s = OS._state(); return s && s.t != null ? s.t : 0.4; }
  OS.wickOut = function (t) { return wickOut(t == null ? st() : t); };
  OS.glimOut = function (t) { return glimOut(t == null ? st() : t); };
  OS.lit = function () { return !!(UN().flag && UN().flag('lit')); };
  OS.millOpen = function () { return !!(GW.MillLane && OS.lit()); };                       // v47: the mill lane arch
  OS.fountainRuns = function () { return !!(UN().flag && UN().flag('wheel')); };
  OS.hallOpen = function () { return !!(UN().flag && UN().flag('hall')); };

  function ground(K, u, v, px, py) {
    var IA = K.IA;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x14100e, 0x18140f, 0x120e0c][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x14100e, 2];
    // the hopscotch, chalked on the square
    var hu = u - L.hop[0], hv = v - L.hop[1];
    if (hu > -0.3 && hu < 0.3 && hv > -1.6 && hv < 1.6) { var fr = ((hv + 1.6) * 2.2) % 1; if (fr < 0.08 || Math.abs(Math.abs(hu) - 0.28) < 0.03) return [0xe8e4dc, 2]; }
    var sd = sqD(u, v);
    if (sd < SQ.r) {                                                           // the square: cobbles in rings
      var rg = Math.floor(sd * 3), an = Math.floor((Math.atan2(v - SQ.cy, u - SQ.cx) + Math.PI) * (4 + rg * 2));
      if (((sd * 3) % 1) < 0.12) return [0x3a3430, 2];
      return [[0x7a726c, 0x8a827a, 0x6a625c][(rg + an) % 3], 2];
    }
    var pd = pathD(K, u, v);
    if (pd < 0.55) { var cu = Math.floor(u * 2.6 + (Math.floor(v * 2.6) % 2) * 0.5), cv = Math.floor(v * 2.6); if (((u * 2.6 + (Math.floor(v * 2.6) % 2) * 0.5) % 1) < 0.1 || ((v * 2.6) % 1) < 0.1) return [0x3a3430, 2]; return [[0x7a726c, 0x847c74, 0x6e665e][(cu * 3 + cv) % 3], 2]; }
    var f = IA.fbm(u * 0.4 + 1, v * 0.4 + 5), c = f > 0.55 ? 0x4a4240 : 0x3e3634;
    if (IA.h2(px >> 1, py >> 1) < 0.05) c = 0x2e2826;
    return [c, 2];
  }

  var CW = 724, CH = 452, COX = 330, COY = 260;
  function wallL(b, up) { return [COX - b * 16, COY + b * 8 - (up || 0)]; }
  function wallR(a, up) { return [COX + a * 16, COY + a * 8 - (up || 0)]; }
  function build(K) {
    var S = K.S, UA = GW.UnderArt, NA = GW.NorthArt, HA = GW.HoldArt, sc = S.scene, i;
    S.L = L;
    var mw = wallL(6.6), md = wallR(16.0), mm = wallR(12.0);
    var tun = { key: 'streets', W: CW, H: CH, ox: COX, oy: COY - 1, roots: 30, mouths: [[mw[0], mw[1], 'arch'], [md[0], md[1], 'doors'], [mm[0], mm[1], 'arch']] };
    S.cav = K.putAt('cavern', UA.tunnel(tun), K.OX, -2, -1050);
    S.cavOpenKey = K.tex('os-cav-open', UA.tunnel(Object.assign({}, tun, { open: true })).c);
    function wp(p) { return { x: K.OX + (p[0] - COX) * 2, y: -2 + (p[1] - COY + 1) * 2 }; }
    // the houses: carved stone, the same as the houses above. Three you can go into.
    var BT = NA.bothy();
    [[L.bakery, 'old-bakery', 'The founders\' bakery', 'A stone house with a stone loaf carved over the door. A cold chimney.'],
     [L.school, 'old-school', 'The old schoolroom', 'A stone house with a little bell in a little arch, and a sign: "SCHOOL. WALK, DON\'T RUN. (RUN IF LATE.)"'],
     [L.lamps, 'old-lamps', 'The lamplighter\'s house', 'A stone house with a lantern carved over the door, and tiny warm lights moving behind the window.']].forEach(function (b) {
      K.put('house-' + b[1], BT, b[0].gx, b[0].gy, K.depth(b[0].gx + BT.A / 2, b[0].gy + BT.B / 2));
      var d = K.iso(b[0].gx + BT.door.a, b[0].gy + BT.door.b);
      K.zone('door-' + b[1], d.x, d.y - 26, 40, 48, { label: b[2] + ' \u00b7 tap to go in', pri: 5, act: function (z) { K.goIn(b[1], z, b[3]); } });
    });
    var DECO = ['A carved stone house, its door shut, its step swept. Over the door, faint: "THE SMITHY". Up in Griffinwood, the smithy is in exactly the same spot.', 'A stone house. Over the door: "MILLER". The mill lane runs past it, just like up there.', 'Over this door, a carved fish: the ferryman\'s house, exactly where the ferryman lives now, far above.', 'A little stone house with a carved flower over the door. Inside, a tiny garden of stone flowers, every one painted.', 'A stone house with a carved book over the door: "LETTERS. ASK."', 'A stone house with a carved bed over the door: the inn. The inn up there has a carved bed too. Nobody up there ever knew why.', 'A stone house, its shutters closed. On the step, a stone cat, curled up. Very lifelike. Very still.'];
    L.deco.forEach(function (d, j) { K.put('deco' + j, BT, d[0], d[1], K.depth(d[0] + BT.A / 2, d[1] + BT.B / 2)); var dp = K.iso(d[0] + BT.door.a, d[1] + BT.door.b); if (j === 1) { K.zone('door-old-miller', dp.x, dp.y - 26, 40, 48, { label: 'The miller\'s house', pri: 5, act: function (z) { if (OS.millOpen()) K.goIn('old-miller', z, DECO[1]); else K.zsay(z, DECO[1] + ' The door is stiff. Perhaps when the town is lit.'); } }); return; }   // v47
      K.zone('deco' + j, dp.x, dp.y - 26, 40, 48, { label: 'A carved house', pri: 4, lines: [DECO[j]] }); });
    // the square: the dry fountain, the well, the signpost (clue same-streets), the market stall, the hopscotch
    S.basin = K.put('basin', UA.basin(), L.basin[0], L.basin[1], K.depth(L.basin[0] + 0.6, L.basin[1] + 0.6));
    if (GW.MillArt) S.basinKeys = [K.tex('os-basin', UA.basin().c), 0, 1, 2].map(function (f) { return typeof f === 'string' ? f : K.tex('os-basinF' + f, GW.MillArt.basinFull(f).c); });   // v47: it runs once the old mill turns
    var bp = K.iso(L.basin[0], L.basin[1]);
    K.zone('basin', bp.x, bp.y - 40, 110, 70, { label: 'The old fountain', pri: 4, act: function (z) {
      if (OS.fountainRuns()) { K.egg('fountain-below'); K.zsay(z, ['The dry fountain is not dry. Clear water leaps up round the little stone griffin and rattles down into the basin, for the first time in three hundred years. Flick has flown through it twice, by accident, and gone out twice. She says it was on purpose.', 'You look in. Your face looks back, wobbling, with a lamplit town behind it, right way up in the water. The coin says "FOR LUCK". It seems to have worked.'][(S.runN = ((S.runN == null ? -1 : S.runN) + 1)) % 2]); return; }
      K.zsay(z, ['A round stone fountain in the middle of the square, dry as a bone. On the plinth, a small carved griffin. It is the same shape as the fountain in Griffinwood\'s square, the same size, in the same place. Only older.', 'Somebody has left something in the dry basin: a small stone coin, worn smooth. On one side, a griffin. On the other: "FOR LUCK, WHEN WE GO UP."'][(S.basN = ((S.basN || 0) + 1)) % 2]); } });
    if (GW.WorldArt && GW.WorldArt.well) { K.put('well', GW.WorldArt.well(3), L.well[0], L.well[1]); var wl = K.iso(L.well[0], L.well[1]); K.zone('well', wl.x, wl.y - 50, 70, 80, { label: 'An old well', pri: 4, lines: ['An old stone well, in the crooked corner of the square. Up in Griffinwood the well is in the crooked corner too. This one is dry. Far, far above, if you shout, you can almost hear the village well answer.'] }); }
    K.put('sign', UA.signpost(3), L.sign[0], L.sign[1]);
    var sp = K.iso(L.sign[0], L.sign[1]);
    K.zone('sign', sp.x, sp.y - 70, 70, 100, { label: 'A carved signpost', pri: 6, act: function (z) {
      K.zsay(z, 'A signpost of carved stone, three arms: "THE SQUARE." "THE MILL." "THE BAKERY." Exactly the lanes of Griffinwood, pointing exactly the way they point up there. Under the arms, in small letters: "WHEN WE GO UP, WE WILL BUILD IT ALL AGAIN, THE SAME, SO WE FEEL AT HOME."'); dig('same-streets');
    } });
    K.put('stall', HA.stall(1), L.stall[0], L.stall[1]);
    var stp = K.iso(L.stall[0], L.stall[1]);
    S.bat = K.reg(sc.add.image(stp.x, stp.y - 70, K.tex('os-bat0', UA.bat(0).c)).setScale(2).setDepth(K.depth(L.stall[0], L.stall[1]) + 4)); S.batKeys = [K.tex('os-bat0', UA.bat(0).c), K.tex('os-bat1', UA.bat(1).c)];
    K.zone('stall', stp.x, stp.y - 44, 90, 70, { label: 'An old market stall', pri: 5, act: function (z) {
      S.echoN = (S.echoN || 0) + 1; K.sight('echo-bat');
      if (S.echoN === 3) { K.zsay(z, 'You call out "Hello?" across the empty market. From under the stall roof a small bat calls back, very politely: "Hello?" Then, "Fresh bread!" Then, "Apples, four a penny!" It is repeating, perfectly, the market calls it heard long ago. It has been keeping them safe. You thank it. "You\'re welcome," it says, in somebody\'s grandmother\'s voice.'); K.egg('market-echo'); return; }
      K.zsay(z, ['An old market stall, its awning carved in stone. Upside down under the awning hangs a small bat, asleep.', 'The bat opens one eye. "...Hello?" it says. Then it closes the eye again. Echo bats say back what they hear. Try saying something.'][(S.echoN - 1) % 2]);
    } });
    var hp = K.iso(L.hop[0], L.hop[1]);
    K.zone('hop', hp.x, hp.y - 6, 50, 70, { label: 'Chalk on the cobbles', pri: 6, act: function (z) {
      S.hopN = (S.hopN || 0) + 1;
      if (S.hopN === 3) { K.zsay(z, 'One, two, three-four, five, six-seven, eight, and turn! You hop the whole old hopscotch without a wobble. Somewhere, a lantern sprite cheers. The chalk has been here three hundred years. Nobody had the heart to wash it off.'); K.egg('hopscotch'); return; }
      K.zsay(z, ['A hopscotch, chalked on the cobbles, faded but still clear. Eight squares, and at the top, a little sun.', 'You hop. One, two... you wobble. Try again.'][(S.hopN - 1) % 2]);
    } });
    // the lamp posts: tap to have a sprite light them; all eight (egg every-lamp) and the town stays lit
    var LP0 = UA.oldLamp(false), LP1 = UA.oldLamp(true);
    S.litN = {}; S.lampKeys = [K.tex('os-lamp0', LP0.c), K.tex('os-lamp1', LP1.c)];
    S.posts = L.posts.map(function (p, j) {
      var im = K.put('lamp' + j, LP0, p[0], p[1]), g = K.iso(p[0], p[1]), gl = K.glow(g.x, g.y - 94, 70, 60, '255,210,130');
      K.zone('lamp' + j, g.x, g.y - 70, 34, 90, { label: 'An old lamp post', pri: 5, act: function (z) {
        if (OS.lit() || S.litN[j]) { K.zsay(z, 'An old lamp, lit, warm and gold. A tiny sprite inside waves at you.'); return; }
        S.litN[j] = true; S.flickTo = [p[0], p[1]]; var n = Object.keys(S.litN).length;
        K.zsay(z, n < L.posts.length ? ['"A LAMP? Oh, a LAMP. Leave it to me," says Flick, and zips inside it. Pop: it glows gold.', '"Another? FINE. I LOVE lamps." Pop.', '"These haven\'t been lit in three hundred years," says Flick, lighting it. "Lazy lamps."', '"Is this a lamp? It is. Pop."', '"Nearly all of them. Keep up."', '"Two more. TWO. I\'m counting."', '"One more! Where is it? Oh. Behind you. Obviously."'][(n - 1) % 7] : 'Flick lights the last lamp, and the whole old town comes up gold: every window, every street, the dry fountain, the market. It looks exactly like Griffinwood on a winter evening. The sprites do a little dance in the air. "THERE," says Flick. "Now it looks like home."');
        if (n >= L.posts.length) { if (UN().setFlag) UN().setFlag('lit'); K.egg('every-lamp'); }
      } });
      return { im: im, gl: gl };
    });
    // the dust bunny, the soot cat
    S.bun = K.creature('bunny', { frames: { idle: [UA.dustBunny(0), UA.dustBunny(1)] } }, L.bunny[0], L.bunny[1]); S.bun.zh = 20;
    S.bun.zone = K.zone('bunny', 0, 0, 36, 26, { label: 'A grey fluff', pri: 7, act: function (z) { K.sight('street-bunny'); K.zsay(z, 'A dust bunny: a real one, round and grey and soft, with two ears and a twitchy nose, made of three hundred years of very clean dust. It hops away to tidy something.'); } });
    var ct = K.iso(L.cat[0], L.cat[1]); S.cat = K.reg(sc.add.image(ct.x, ct.y, K.tex('os-cat0', UA.sootCat(0).c)).setOrigin(0.5, 1).setScale(2).setDepth(K.depth(L.cat[0], L.cat[1]) + 2)); S.catKeys = [K.tex('os-cat0', UA.sootCat(0).c), K.tex('os-cat1', UA.sootCat(1).c)];
    K.zone('cat', ct.x, ct.y - 12, 44, 28, { label: 'A stone cat?', pri: 7, act: function (z) { K.sight('soot-cat'); S.catT = 3000; K.zsay(z, 'You thought it was a carving. Then it opens two gold eyes, yawns, and stretches. A soot cat: black as a cold chimney, warm as a full one. It lives on the warm stones by the old ovens. It purrs at you, then goes back to being a carving.'); } });
    // the lantern sprites
    S.spr = [['flick', 0, L.flick], ['wick', 1, L.wick], ['glim', 2, L.glim]].map(function (d) {
      var c = K.creature('spr-' + d[0], { frames: { idle: [UA.sprite(d[1], 0), UA.sprite(d[1], 1), UA.sprite(d[1], 2)] } }, d[2][0][0], d[2][0][1]); c.zh = 40; c.wait = 1500; c.spots = d[2]; c.hue = d[1]; c.name = d[0];
      c.glowIm = K.glow(0, 0, 40, 40, ['255,200,120', '255,170,180', '150,200,255'][d[1]]);
      return c;
    });
    var SL = {
      flick: ['"I\'m Flick. I\'m in charge. Of what? Of THIS. Follow me. No, the other way. Keep up."', '"The Tall Ones lit us. Every night. Then they went up, and they said, keep the town tidy, we\'ll be back. So we did. Three hundred years. Very tidy. Where WERE you?"', '"Want lamps lit? Tap a lamp. I\'ll do it. I\'m very good at it. The BEST, actually."'],
      wick: ['"Mm? Oh. Hello. I\'m Wick. I was asleep. I\'m usually asleep. It\'s very restful being a small fire."', '"The schoolroom... the bakery... the Hall at the end. All the doors are shut. Flick has the... yawn... list."'],
      glim: ['"Glim. Record-keeper. I have a list." She holds up a tiny list. "Things the Tall Ones left: one town, tidy. Lamps, eight. Doors, all shut. Visitors: one. That\'s you." She ticks it.', '"The Founders\' Hall? Shut till the town is lit, and the visitor knows the three true things: the streets, the bread, the slate. It\'s on the list."']
    };
    S.spr.forEach(function (c) {
      c.zone = K.zone('spr-' + c.name, 0, 0, 30, 34, { label: { flick: 'Flick', wick: 'Wick', glim: 'Glim' }[c.name], pri: 8, act: function (z) {
        S['sn' + c.name] = (S['sn' + c.name] || 0) + 1; var LL = SL[c.name]; K.zsay(z, LL[(S['sn' + c.name] - 1) % LL.length]);
        K.info(c.name, { flick: 'Flick', wick: 'Wick', glim: 'Glim' }[c.name], 'A lantern sprite', { flick: 'Bossing everybody about', wick: 'Floating about, half asleep', glim: 'Ticking things off her list' }[c.name]);
      } });
    });
    // exits: back west to the caverns; the north arch (closed: rockfall, mended by moles "SOON"); the great doors of the Founders' Hall
    var wq = wp(mw); K.zone('west', wq.x, wq.y - 40, 70, 80, { label: 'The tunnel back to the Glowcap Caverns', pri: 4, act: function (z) { K.zsay(z, 'Back west, down the long brick tunnel, toward the green glow.'); RT.hopTo('OldStreets', 'Glowcap', 'OldStreets>Glowcap', 'east'); } });
    var mq = wp(mm); K.zone('north', mq.x, mq.y - 40, 70, 80, { label: 'The mill lane arch', pri: 4, act: function (z) {
      if (OS.millOpen()) { K.zsay(z, 'The rubble is gone, every last pebble, and somebody has swept. Up the mill lane you go.'); RT.hopTo('OldStreets', 'MillLane', 'OldStreets>MillLane', 'streets'); return; }
      K.zsay(z, 'The mill lane runs up to a dark arch, filled with rubble. A small mole-made sign: "ROCKFALL. BEING TIDIED. SOON." Behind it, the sound of very small, very polite digging, and a small voice: "Can\'t see a thing, sorry! Be done in no time with a few lamps on!"');
    } });
    if (GW.MillArt) S.rubble = K.put('rubble', GW.MillArt.rubble(), 12.0, 0.7);
    var dq = wp(md); K.zone('doors', dq.x, dq.y - 70, 120, 150, { label: 'The great doors', pri: 4, act: function (z) { doors(K, z); } });
  }
  function doors(K, z) {
    var S = K.S;
    if (OS.hallOpen()) {
      if (GW.Founders && GW.Founders.enter) { K.zsay(z, 'Through the great doors, into the warm gold light of the Founders\' Hall.'); RT.hopTo('OldStreets', 'Founders', 'OldStreets>Founders', 'south'); return; }
      K.zsay(z, 'The great doors stand open. Beyond them: a long hall, and warm gold light, and the smell of very old paper.'); return;
    }
    if (OS.lit() && cluesHere() && GW.Founders) {
      K.zsay(z, 'The three sprites gather at the great doors. Glim checks her list. "Town: lit. Streets: the same. Bread: the same. Slate: \'we will go up.\' Visitor: knows." She ticks the last tick. Flick puffs up very big and very bright. "RIGHT," she says. And all three of them pour into the great keyhole, gold and rose and blue, and with a long, slow, three-hundred-year-old creak, the doors of the Founders\' Hall swing open.');
      if (UN().setFlag) UN().setFlag('hall'); K.egg('hall-doors'); S.cav.setTexture(S.cavOpenKey); return;
    }
    K.zsay(z, OS.lit() ? 'The great doors of the Founders\' Hall: two leaves of black oak, banded in iron, a carved griffin over the keyhole. Shut fast. Glim looks at her list. "Lit: yes. Streets, bread, slate... not all ticked. Off you go."' : 'The great doors of the Founders\' Hall: two leaves of black oak, banded in iron, a carved griffin over the keyhole. Shut fast. "Not in the DARK," says Flick, appalled. "Light the town first. Honestly."');
  }
  OS._doors = doors;

  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), lit = OS.lit();
    if (S.rubble) S.rubble.setVisible(!OS.millOpen()); if (S.basinKeys) S.basin.setTexture(S.basinKeys[OS.fountainRuns() ? 1 + Math.floor(time / 170) % 3 : 0]);   // v47
    if (OS.hallOpen()) S.cav.setTexture(S.cavOpenKey);
    S.posts.forEach(function (p, j) { var on = lit || !!S.litN[j]; p.im.setTexture(S.lampKeys[on ? 1 : 0]); p.gl.setAlpha(on ? 0.5 + 0.08 * Math.sin(time * 0.004 + j) : 0); });
    S.bat.setTexture(S.batKeys[Math.floor(time / 2400) % 5 === 0 ? 1 : 0]);
    K.place(S.bun, L.bunny[0] + Math.sin(time * 0.0003) * 1.2, L.bunny[1] + Math.cos(time * 0.0002) * 0.6); S.bun.img.setTexture(S.bun.keys.idle[Math.floor(time / 400) % 2]);
    if (S.catT > 0) S.catT -= dt; S.cat.setTexture(S.catKeys[S.catT > 0 ? 1 : 0]);
    var on = { flick: true, wick: wickOut(t), glim: glimOut(t) };
    S.spr.forEach(function (c, j) {
      if (c.name === 'flick' && S.flickTo) { c.gx = S.flickTo[0]; c.gy = S.flickTo[1]; S.flickT = (S.flickT || 0) + dt; if (S.flickT > 1500) { S.flickTo = null; S.flickT = 0; } }
      else K.walkBetween(c, c.spots, dt, 0.0012, 1800 + j * 700);
      var bob = Math.sin(time * 0.004 + j * 2) * 6; K.place(c, c.gx, c.gy, -(26 + bob)); c.img.setTexture(c.keys.idle[Math.floor(time / 160 + j) % 3]).setVisible(on[c.name]); c.zone.off = !on[c.name];
      c.glowIm.setPosition(c.img.x, c.img.y - 14).setAlpha(on[c.name] ? 0.5 : 0);
    });
  }
  function ambient(K) { var S = K.S, lit = OS.lit(); S.wash.setTint(lit ? 0x2a1a10 : 0x0e0c18).setAlpha(lit ? 0.1 : 0.32).setBlendMode(0); }
  function list(K) {
    var S = K.S, t = tm(S.t), out = [{ id: 'flick', name: 'Flick', role: 'A lantern sprite (in charge)', activity: 'Bossing everybody about' }];
    if (wickOut(t)) out.push({ id: 'wick', name: 'Wick', role: 'A lantern sprite (sleepy)', activity: 'Floating about, half asleep' });
    if (glimOut(t)) out.push({ id: 'glim', name: 'Glim', role: 'A lantern sprite (record-keeper)', activity: 'Ticking things off her list' });
    void S; return out;
  }
})();
