/* Griffinwood Village - js/milllane.js  (v47)  Underneath: Mill Lane, behind the old rockfall
 * North off the Old Streets (the mill lane arch opens once every lamp in the old town is lit): the founders' stone watermill, standing
 * exactly under Mabel's windmill on Applecross Hill, and a dry mill race. The water has been backing up behind it ever since the
 * founders left, all the way into the cellar under the Sunken Garden (js/garden.js).
 * The wheel: 1. clear the leaves from the grate (somebody is asleep in them), 2. open the three sluice gates in the order carved over
 *   the mill door (loaf, fish, sun; a wrong one and they all shut, politely), 3. let off the brake. Then (egg wheel-turns, flag 'wheel',
 *   kept) the race runs, the cellar drains, the old town's fountain fills, and the mole railway opens its new stops (js/rail.js).
 * Rooms (js/interior-milllane.js): the old mill; and garden-cellar, along the water tunnel, once the wheel turns.
 * People: Dibble Loam, foreman of the polite digging (mole): about the lane 0.24-0.80, asleep in the signal box otherwise.
 * Eggs: mill-lane-tidied, wheel-turns. Creatures (Bestiary 'under'): flour-vole, sluice-snail.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm;

  var COLS = 24, ROWS = 20, OX = 164000;
  var RACE = { u0: 8.0, u1: 9.2, plank: [13.0, 14.6] }, RAIL = { gu: 18.5, v1: 6.0 };
  // the lane: in from the arch, past the mill door, over the race on the plank bridge, and round to the platform
  var ROAD = [[0.2, 13.8], [5.2, 13.6], [10.6, 13.8], [14.4, 11.6], [16.2, 7.0]];
  var PATHS = [ROAD, [[5.3, 13.6], [5.3, 10.6]], [[14.4, 11.6], [13.4, 15.6]], [[10.6, 13.8], [10.6, 1.4]]];
  var L = {
    mill: { gx: 4.3, gy: 8.0 }, wheel: [8.0, 9.4], shaft: [5.8, 9.2], grate: [8.6, 1.5],
    gates: [{ m: 'fish', at: [8.6, 3.4] }, { m: 'sun', at: [8.6, 5.0] }, { m: 'loaf', at: [8.6, 6.6] }],
    brake: [10.2, 9.6], sacks: [2.9, 10.6], sign: [1.8, 12.4], box: { gx: 12.6, gy: 15.4 }, platform: [15.9, 4.6], cart: [18.5, 3.4],
    lamps: [[3.4, 15.0], [7.2, 12.2], [11.6, 12.4], [14.6, 9.2], [11.0, 1.6]], roots: [[12.4, 1.0], [15.2, 1.2], [21.6, 1.2]], beds: [[17.2, 10.6], [18.4, 13.6], [16.2, 16.8]], vole: [[2.4, 11.8], [4.0, 11.6]], snail: [9.7, 1.9]
  };
  var ORDER = ['loaf', 'fish', 'sun'];
  function UN() { return GW.Under || {}; }
  function flag(k) { return !!(UN().flag && UN().flag(k)); }
  function setFlag(k) { if (UN().setFlag) UN().setFlag(k); }
  function dibbleOut(t) { return win(t, 0.24, 0.80); }
  function inHouse(gx, gy, pad) { pad = pad || 0; return [[L.mill.gx, L.mill.gy, 3.0, 2.4], [L.box.gx, L.box.gy, 1.9, 1.7]].some(function (b) { return gx > b[0] - pad && gx < b[0] + b[2] + pad && gy > b[1] - pad && gy < b[1] + b[3] + pad; }); }

  RT.CARDS['OldStreets>MillLane'] = ['Underneath \u00b7 Mill Lane', 'Up the lane, through the arch. After you, says somebody, to a rock.'];
  RT.CARDS['MillLane>OldStreets'] = ['Back to the Old Streets', 'Down the mill lane, toward the lamplight.'];

  var ML = GW.MillLane = RT.kit({
    name: 'MillLane', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'ml', amb: 'north', snow: 0,
    BOUNDS: { x: OX - 700, y: -560, w: 1560, h: 1340 },
    title: 'Mill Lane', role: 'Underneath Griffinwood', blurb: 'The founders\' mill, right under the windmill on the hill. The wheel is stopped. Somewhere, far off, something is humming.',
    start: { east: [3.0, 13.4], west: [3.0, 13.4], streets: [3.0, 13.4], rail: [16.2, 6.4] },
    tints: {}, indoors: true, lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function () { if (GW.UnderUI) GW.UnderUI.show('MillLane'); try { if (GW.Journal && GW.Journal.rumour) GW.Journal.rumour('under-hum'); } catch (e) { /* optional */ } },
    onLeave: function () { if (GW.UnderUI) GW.UnderUI.hide('MillLane'); }
  });
  ML.layout = L; ML.inHouse = inHouse; ML.inWater = function (gx, gy) { return gx > RACE.u0 && gx < RACE.u1 && !(gy > RACE.plank[0] && gy < RACE.plank[1]); };
  ML.open = function () { return flag('lit'); };              // the arch in the Old Streets
  ML.running = function () { return flag('wheel'); };
  function st() { var s = ML._state(); return s && s.t != null ? s.t : 0.4; }
  ML.dibbleOut = function (t) { return dibbleOut(t == null ? st() : t); };

  function ground(K, u, v, px, py) {
    var IA = K.IA, UA = GW.UnderArt;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x16100c, 0x1a140e, 0x140e0a][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x16100c, 2];
    // the plank bridge over the race
    if (v > RACE.plank[0] && v < RACE.plank[1] && u > RACE.u0 - 0.35 && u < RACE.u1 + 0.35) { var pk = (v * 4) % 1; if (v < RACE.plank[0] + 0.1 || v > RACE.plank[1] - 0.1) return [0x3a2414, 2]; return [pk < 0.12 ? 0x3a2414 : [0x7a5232, 0x8a6040, 0x6e4828][Math.floor(v * 4) % 3], 2]; }
    // the race: a stone lip, and a dry stone bed (dark still water behind the grate)
    if (u > RACE.u0 - 0.18 && u < RACE.u1 + 0.18) {
      if (u < RACE.u0 || u > RACE.u1) return [((v * 2.2) % 1) < 0.08 ? 0x4a4240 : [0x8e847c, 0x9a9086, 0x847a72][Math.floor(v * 2.2) % 3], 2];
      if (v < 1.2) return [IA.h2(px >> 2, py) < 0.05 ? 0x4a88a8 : 0x1a3a54, 2];
      if (u < RACE.u0 + 0.28) return [((v * 2.2) % 1) < 0.08 ? 0x1e1816 : 0x3a322e, 2];
      var bd = IA.fbm(u * 2, v * 1.2); return [IA.h2(px, py) < 0.02 ? 0x7a6a4a : bd > 0.58 ? 0x4a403a : 0x40362f, 2];
    }
    if (v > -0.1 && v < RAIL.v1) { var rd = Math.abs(u - RAIL.gu); if (rd < 0.42) { if (Math.abs(rd - 0.26) < 0.05) return [0x8a8a96, 2]; return [Math.floor(v * 3) % 2 === 0 ? 0x5a3a20 : 0x2e221a, 2]; } }
    var d = 9; PATHS.forEach(function (p) { d = Math.min(d, K.segDist(u, v, p)); });
    if (d < 0.55) { var r2 = Math.floor(v * 2.6), sx = u * 2.6 + (r2 % 2) * 0.5; if ((sx % 1) < 0.1 || ((v * 2.6) % 1) < 0.1) return [0x3a3430, 2]; return [[0x7a726c, 0x847c74, 0x6e665e][(Math.floor(sx) * 3 + r2) % 3], 2]; }
    // packed earth, dusted with flour near the mill
    var f = IA.fbm(u * 0.5 + 7, v * 0.5 + 2), c = UA.EARTH[2 + (f > 0.56 ? 1 : 0)], fl = Math.max(0, 1 - Math.hypot(u - 3.4, (v - 11.2)) / 3.4);
    if (IA.h2(px >> 1, py >> 1) < 0.05) c = UA.EARTH[1]; if (IA.h2(px, py) < fl * 0.4) c = 0xb8a890;
    return [c, 2];
  }

  var CW = 724, CH = 452, COX = 330, COY = 260;
  function wallL(b) { return [COX - b * 16, COY + b * 8]; }
  function wallR(a) { return [COX + a * 16, COY + a * 8]; }
  function build(K) {
    var S = K.S, UA = GW.UnderArt, HA = GW.HoldArt, MA = GW.MillArt, sc = S.scene;
    S.L = L; S.seq = [];
    var ma = wallL(13.8), mt = wallR(8.6), mr = wallR(18.5);
    K.putAt('cavern', UA.tunnel({ key: 'mill', W: CW, H: CH, ox: COX, oy: COY - 1, roots: 70, mouths: [[ma[0], ma[1], 'arch'], [mt[0], mt[1], 'arch'], [mr[0], mr[1], 'rail']] }), K.OX, -2, -1050);
    function wp(p) { return { x: K.OX + (p[0] - COX) * 2, y: -2 + (p[1] - COY + 1) * 2 }; }
    // the mill, its shaft going up through the ceiling to the windmill, and the great wheel in the race
    var B = MA.mill(), mp = K.iso(L.mill.gx + 1.5, L.mill.gy + 1.2);
    var SH0 = MA.shaft(0); S.shaftKeys = [K.tex('ml-shaft0', SH0.c), K.tex('ml-shaft1', MA.shaft(1).c)];
    S.shaft = K.reg(sc.add.image(mp.x, mp.y - (B.top - 8) * 2, S.shaftKeys[0]).setOrigin(SH0.ax / SH0.c.width, SH0.ay / SH0.c.height).setScale(2).setDepth(K.depth(L.mill.gx, L.mill.gy)));
    K.put('mill', B, L.mill.gx, L.mill.gy, K.depth(L.mill.gx + 1.5, L.mill.gy + 1.2));
    var d = K.iso(L.mill.gx + B.door.a, L.mill.gy + B.door.b);
    K.zone('door-old-mill', d.x, d.y - 26, 40, 52, { label: 'The old mill \u00b7 tap to go in', pri: 6, act: function (z) { K.goIn('old-mill', z, 'A stone mill, its door on the latch.'); } });
    K.zone('carving', d.x - 2, d.y - 74, 46, 24, { label: 'Carved over the door', pri: 7, lines: ['Three little pictures carved in a row over the mill door, worn but clear: a loaf, then a fish, then a sun. Under them: "IN THAT ORDER, PLEASE."'] });
    K.zone('mill', mp.x, mp.y - 90, 150, 120, { label: 'The founders\' mill', pri: 2, act: function (z) {
      K.zsay(z, flag('wheel') ? ['The old mill, working again. The whole building hums. High above, through the ceiling, another mill is humming back.', 'A wooden shaft goes up from the roof, through the rock, all the way to the windmill on Applecross Hill. Two mills. One shaft. Mabel must have wondered.'][(S.millN = ((S.millN || 0) + 1)) % 2]
        : ['A stone mill, three hundred years quiet. A wooden shaft goes up from its roof into the ceiling, and does not stop. Right above here is Applecross Hill. Right above here is a windmill.', 'Big, plain and beautifully built. Every stone fits. Whoever made this meant it to be used again.'][(S.millN = ((S.millN || 0) + 1)) % 2]);
    } });
    S.water = [0, 1, 2].map(function (f) { return MA.water({ u0: RACE.u0, u1: RACE.u1, v0: 0, v1: ROWS, skip: [RACE.plank[0], RACE.plank[1]] }, f); });
    S.waterKeys = S.water.map(function (w, f) { return K.tex('ml-water' + f, w.c); });
    S.raceIm = K.reg(sc.add.image(K.OX, 0, S.waterKeys[0]).setOrigin(S.water[0].ax / S.water[0].c.width, S.water[0].ay / S.water[0].c.height).setScale(2).setDepth(-1040).setAlpha(0));
    var W0 = MA.wheel(0), q = K.iso(L.wheel[0] + 0.6, L.wheel[1]); S.wheelKeys = [0, 1, 2, 3].map(function (f) { return K.tex('ml-wheel' + f, MA.wheel(f).c); });
    S.wheel = K.reg(sc.add.image(q.x, q.y, S.wheelKeys[0]).setOrigin(W0.ax / W0.c.width, W0.ay / W0.c.height).setScale(2).setDepth(K.depth(L.wheel[0] + 0.6, L.wheel[1])));
    S.spray = [0, 1, 2, 3, 4, 5].map(function () { return K.reg(sc.add.image(q.x, q.y, K.tex('ml-steam', HA.steam().c)).setScale(1.5).setDepth(K.depth(L.wheel[0] + 1.4, L.wheel[1] + 1.4)).setAlpha(0)); }); S.sprayAt = q;
    K.zone('wheel', q.x, q.y - 52, 96, 116, { label: 'The great wheel', pri: 4, act: function (z) {
      K.zsay(z, flag('wheel') ? ['Round and round, dripping and creaking and extremely pleased with itself.', 'The wheel turns. Each paddle has a small griffin carved on it. They have not had a wash in three hundred years.'][(S.whN = ((S.whN || 0) + 1)) % 2]
        : !flag('grate') ? 'A great wooden wheel, standing in a bone-dry channel. No water. Follow the channel up: something is blocking the grate at the top.' : !flag('sluices') ? 'Still dry. The water is behind the three little gates now. There are pictures on them. There are pictures over the mill door, too.' : 'Water is pushing at the paddles, and the wheel is trembling. Something is holding it. There is an iron lever on the other side of the channel.');
    } });
    // 1. the grate, and the snail asleep in the leaves
    var GR = MA.grate(true); S.grateKeys = [K.tex('ml-grate1', GR.c), K.tex('ml-grate0', MA.grate(false).c)];
    S.grate = K.put('grate-a', GR, L.grate[0], L.grate[1]); var gp = K.iso(L.grate[0], L.grate[1]);
    K.zone('grate', gp.x, gp.y - 30, 90, 70, { label: 'The grate', pri: 5, act: function (z) {
      S.grN = (S.grN || 0) + 1;
      if (flag('grate')) { K.zsay(z, flag('wheel') ? 'Clear water comes pouring through the bars, out of the long tunnel, in a great hurry to be useful.' : 'The bars are clear. Behind them the water is black and deep and very still. It is waiting for the gates.'); return; }
      if (S.grN === 1) { K.zsay(z, 'An iron grate across the end of a tunnel, stuffed solid with three hundred years of leaves. Behind it: water, a great deal of it. You pull out a handful. The leaves say "Mmf."'); return; }
      setFlag('grate'); K.sight('sluice-snail'); K.sfx('pop');
      K.zsay(z, 'You lift the leaves out by the armful, and set the last armful down gently, because somebody is asleep in it: a small blue snail. It opens one eye, looks at the clear grate, looks at you, and nods. The gates next, then.');
    } });
    var SN = MA.snail(false); S.snailKeys = [K.tex('ml-snail0', SN.c), K.tex('ml-snail1', MA.snail(true).c)]; S.snail = K.put('snail-a', SN, L.snail[0], L.snail[1]); var sp = K.iso(L.snail[0], L.snail[1]);
    S.snailZone = K.zone('snail', sp.x, sp.y - 10, 40, 30, { label: 'A small blue snail', pri: 8, act: function (z) { K.sight('sluice-snail'); K.zsay(z, ['A sluice snail. It has opened these gates every morning for years and years, all by itself. It takes about a week each. You are very fast, it thinks, and possibly showing off.', 'The snail is on its way to gate one. It will be there by Thursday.'][(S.snN = ((S.snN || 0) + 1)) % 2]); } });
    // 2. the three gates
    S.gates = L.gates.map(function (g, j) {
      var G0 = MA.sluice(g.m, false), im = K.put('gate-' + g.m, G0, g.at[0], g.at[1]), keys = [K.tex('ml-gate-' + g.m + '0', G0.c), K.tex('ml-gate-' + g.m + '1', MA.sluice(g.m, true).c)], p = K.iso(g.at[0], g.at[1]);
      K.zone('gate-' + g.m, p.x, p.y - 48, 62, 56, { label: 'The ' + g.m + ' gate', pri: 6 + j * 0.1, act: function (z) { gate(K, z, g.m); } });
      return { im: im, keys: keys, m: g.m };
    });
    // 3. the brake
    var BR = MA.brake(false); S.brakeKeys = [K.tex('ml-brake0', BR.c), K.tex('ml-brake1', MA.brake(true).c)]; S.brake = K.put('brake-a', BR, L.brake[0], L.brake[1]); var bp = K.iso(L.brake[0], L.brake[1]);
    K.zone('brake', bp.x, bp.y - 26, 60, 64, { label: 'The brake', pri: 7, act: function (z) {
      if (flag('wheel')) { K.zsay(z, 'The brake is off. A label on the handle: "OFF: FOR WHEN WE ARE HOME."'); return; }
      if (!flag('sluices')) { K.zsay(z, 'An iron brake lever, holding the wheel. You could let it off, but there is no water to turn it yet. "WATER FIRST," says a label, very firmly.'); return; }
      turn(K, z);
    } });
    // the finished sign, and the smaller note
    K.put('sign', MA.sign(), L.sign[0], L.sign[1]); var gn = K.iso(L.sign[0], L.sign[1]);
    K.zone('sign', gn.x, gn.y - 44, 64, 70, { label: 'A sign with a gold star', pri: 6, act: function (z) {
      S.sgN = (S.sgN || 0) + 1;
      if (S.sgN % 2) { K.zsay(z, 'A mole-made sign, freshly painted: "ROCKFALL. TIDIED." And a gold star. There is a much smaller note pinned underneath.'); return; }
      K.zsay(z, 'The small note, in small careful writing: "To the rocks. Sorry to have moved you. You were lovely rocks. You are now a wall in the tea burrow, and everybody says so. Yours, D. Loam, Foreman."'); K.egg('mill-lane-tidied');
    } });
    // flour sacks, and the vole
    K.put('sacks', MA.sacks(), L.sacks[0], L.sacks[1]); var sk = K.iso(L.sacks[0], L.sacks[1]);
    K.zone('sacks', sk.x, sk.y - 28, 90, 60, { label: 'Flour sacks', pri: 4, lines: ['Sacks stamped with a griffin in a circle, packed so well that the flour is still good. "FOR THE FIRST LOAF UP THERE," says the label. "OR DOWN HERE. WHICHEVER."'] });
    S.vole = K.creature('vole', { frames: { idle: [MA.vole(0), MA.vole(1)], brown: [MA.vole(1, true)] } }, L.vole[0][0], L.vole[0][1]); S.vole.zh = 14;
    S.vole.zone = K.zone('vole', 0, 0, 44, 32, { label: 'Something white', pri: 8, act: function (z) { K.sight('flour-vole'); S.sneeze = 2600; K.zsay(z, 'A flour vole, white from nose to tail. It wrinkles its nose. It holds its breath. ATCHOO! There is a small cloud, and a small brown vole, looking mortified. It hurries off to put itself back on.'); } });
    // the orchard, bottom half: Applecross Hill's apple trees, seen from underneath
    var RLN = ['The roots of an apple tree, coming down through the ceiling. A mole has hung a label on it: "BRAMLEY (BOTTOM HALF)." You have picked apples off the top half.', 'An apple tree from the wrong end. The label says "PIPPIN. VERY TICKLISH." You do not check.', 'More orchard, upside down. The moles water it on Tuesdays. They have never seen an apple, and are looking forward to it.'];
    L.roots.forEach(function (p, j) { K.put('root' + j, MA.root(j), p[0], p[1], K.depth(p[0], p[1]) + 1); var rp = K.iso(p[0], p[1]); K.zone('root' + j, rp.x, rp.y - 70, 90, 150, { label: 'The orchard, bottom half', pri: 2, lines: [RLN[j]] }); });
    var BDN = ['The moles\' vegetable patch: turnips. "BEST PULLED FROM BELOW," says a small sign, "BUT WE WANTED TO TRY IT YOUR WAY."', 'Red-capped mushrooms, in very straight rows. Each one has been introduced to the ones next to it.', 'Little green shoots, all leaning the same way. The label says "WE DON\'T KNOW. THEY SEEM SHY." They are leaning away from you.'];
    L.beds.forEach(function (p, j) { K.put('bed' + j, MA.bed(j), p[0], p[1], K.depth(p[0] + 1.3, p[1] + 0.55)); var bq = K.iso(p[0] + 1.3, p[1] + 0.55); K.zone('bed' + j, bq.x, bq.y - 12, 120, 60, { label: 'The moles\' vegetables', pri: 3, lines: [BDN[j]] }); });
    // the signal box, the platform and the cart
    var BX = UA.burrow('blue'); K.put('box', BX, L.box.gx, L.box.gy, K.depth(L.box.gx + BX.A / 2, L.box.gy + BX.B / 2)); var xp = K.iso(L.box.gx + BX.A / 2, L.box.gy + BX.B / 2);
    K.zone('box', xp.x, xp.y - 34, 100, 84, { label: 'The signal box', pri: 3, act: function (z) { K.zsay(z, dibbleOut(tm(S.t)) ? 'A round blue door, and a brass plate: "SIGNAL BOX. D. LOAM. PLEASE KNOCK. (THANK YOU FOR KNOCKING.)" Nobody in: he is out tidying.' : 'From behind the round blue door, somebody is snoring, and then, still asleep, saying "excuse me".'); } });
    K.put('platform', HA.platform(), L.platform[0], L.platform[1]);
    S.cart = K.creature('cart', HA.cart(), L.cart[0], L.cart[1]); S.cart.zh = 30; var cp = K.iso(L.cart[0], L.cart[1]);
    S.cart.zone = K.zone('cart', cp.x, cp.y - 24, 74, 48, { label: 'The Underneath Railway \u00b7 Mill Lane', pri: 5, act: function (z) { ride(K, z); } });
    var rq = wp(mr); K.zone('tunnel-rail', rq.x, rq.y - 40, 76, 84, { label: 'The railway tunnel', pri: 3, act: function (z) { ride(K, z); } });
    // lamps
    S.lampGlows = L.lamps.map(function (p, j) { K.put('lamp' + j, UA.oldLamp(true), p[0], p[1]); var g = K.iso(p[0], p[1]); return K.glow(g.x, g.y - 94, 80, 70, '255,210,130'); });
    // Dibble
    S.dib = K.creature('dibble', UA.mole({ coat: 0x3a7ab8, cap: 0xe0bc54 }), ROAD[1][0], ROAD[1][1]); S.dib.zh = 38;
    S.dib.zone = K.zone('dibble', 0, 0, 40, 46, { label: 'Dibble Loam, foreman', pri: 9, act: function (z) {
      var A = flag('wheel') ? ['"It goes ROUND." He takes off his hat. "Three weeks I dug, and I never knew it went round. Oh, well done. Oh, well done, wheel."', '"Line\'s open, end to end! Crossways, Glowcaps, us, and the top. The TOP. There\'s a shed and everything. Mr Burrowby cried on the timetable."', '"The water\'s down in the long tunnel, too. You could walk it now. After you. No, no. After you."']
        : ['"Dibble Loam. Foreman of the digging." He lifts his hat to you, and then to a rock behind you. "Sorry about the wait. One doesn\'t like to rush a rock."', '"That\'s a wheel, that is. Doesn\'t go. There\'s pictures over the door, and pictures on the gates. I expect that means something. I didn\'t like to pry."', '"You hear the hum? Up the water tunnel. Goes all the way under that old garden. It\'s ever so in tune."'];
      K.zsay(z, A[(S.dbN = ((S.dbN == null ? -1 : S.dbN) + 1)) % A.length]); K.info('dibble', 'Dibble Loam', 'Foreman of the polite digging (mole)', 'Saying "after you" to a rock');
    } });
    // ways out: back to the Old Streets, and the water tunnel to the cellar
    var aq = wp(ma); K.zone('arch', aq.x, aq.y - 40, 70, 84, { label: 'Back to the Old Streets', pri: 4, act: function (z) { K.zsay(z, 'Back down the mill lane, toward the lamps.'); RT.hopTo('MillLane', 'OldStreets', 'MillLane>OldStreets', 'mill'); } });
    var tq = wp(mt); K.zone('water-tunnel', tq.x, tq.y - 46, 70, 76, { label: 'The water tunnel', pri: 4, act: function (z) {
      if (!flag('wheel')) { K.zsay(z, 'A brick tunnel, full almost to the top with dark water. From far along it comes a hum: low, slow, and, now that you listen, a tune.'); return; }
      K.goIn('garden-cellar', z, 'The water is down to a stream, with a dry ledge beside it. The hum is louder now.');
    } });
  }
  function gate(K, z, m) {
    var S = K.S;
    if (flag('sluices')) { K.zsay(z, 'The ' + m + ' gate stands open.'); return; }
    if (!flag('grate')) { K.zsay(z, 'A little wooden gate across the channel, with a ' + m + ' painted on it. There is no water at it yet. Something further up is in the way.'); return; }
    if (S.seq.indexOf(m) >= 0) { K.zsay(z, 'The ' + m + ' gate is already up. It is holding very still, so as not to spoil things.'); return; }
    if (ORDER[S.seq.length] !== m) { var had = S.seq.length; S.seq = []; K.sfx('pop'); K.zsay(z, had ? 'The ' + m + ' gate goes up, thinks about it, and comes down again. So do the others. No hard feelings. The right order must be written down somewhere.' : 'The ' + m + ' gate goes up an inch, and slides politely back down. Not first, then. The right order must be written down somewhere.'); return; }
    S.seq.push(m); K.sfx('door');
    if (S.seq.length === 3) { setFlag('sluices'); K.zsay(z, 'Loaf, fish, sun. The last gate slides up, and the water comes: a trickle, a rush, and then all of it, foaming down the channel to the wheel. The wheel shivers, and does not move. Something is still holding it.'); return; }
    K.zsay(z, ['The loaf gate slides up, and stays up. Click.', 'The fish gate slides up, and stays up. Click. One more.'][S.seq.length - 1]);
  }
  function turn(K, z) {
    var S = K.S; K.sfx('door'); setFlag('wheel'); S.spin = 0;
    K.zsay(z, 'You lean on the lever. It clanks. The great wheel groans, and drips, and thinks about it... and turns. Once. Twice. And then as if it had never stopped.');
    K.egg('wheel-turns');
    root.setTimeout(function () { if (ML.active()) RT.card('The old mill turns', 'Water in the fountain, water out of the cellar, and somewhere a stationmaster blowing his whistle.'); }, 4200);
    try { if (GW.Rail && GW.Rail.refresh) GW.Rail.refresh(); } catch (e) { /* optional */ }
  }
  ML._turn = turn;
  function ride(K, z) {
    if (flag('wheel') && GW.Rail) { K.zsay(z, 'The cart rocks gently on its rails. Where to?'); GW.Rail.choose('MillLane'); return; }
    K.zsay(z, ['A new platform, a new cart, and a very old rope running up over a pulley. A sign: "LINE OPENS WHEN THE WHEEL TURNS. (THE WHEEL PULLS THE ROPE.)"', 'You give the cart a push. It rolls to the end of its rope and stops. The rope runs to the mill. So that is what the wheel is for.'][(K.S.rdN = ((K.S.rdN || 0) + 1)) % 2]);
  }

  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), run = flag('wheel'), sl = flag('sluices');
    S.lampGlows.forEach(function (g, j) { g.setAlpha(0.45 + 0.08 * Math.sin(time * 0.004 + j)); });
    S.grate.setTexture(S.grateKeys[flag('grate') ? 1 : 0]); S.snail.setVisible(flag('grate')).setTexture(S.snailKeys[Math.floor(time / 2000) % 4 ? 1 : 0]); S.snailZone.off = !flag('grate');
    S.gates.forEach(function (g) { g.im.setTexture(g.keys[sl || S.seq.indexOf(g.m) >= 0 ? 1 : 0]); });
    S.brake.setTexture(S.brakeKeys[run ? 1 : 0]);
    S.wa = Math.min(1, (S.wa == null ? (sl ? 1 : 0) : S.wa) + (sl ? dt / 1800 : -1)); if (S.wa < 0) S.wa = 0; S.raceIm.setAlpha(S.wa).setTexture(S.waterKeys[Math.floor(time / 170) % 3]);
    S.spin = run ? Math.min(1, (S.spin == null ? 1 : S.spin) + dt / 5000) : 0; S.turnAt = (S.turnAt || 0) + dt * S.spin / 190;
    S.wheel.setTexture(S.wheelKeys[Math.floor(S.turnAt) % 4]).setAngle(!run && sl ? Math.sin(time * 0.03) * 0.4 : 0); S.shaft.setTexture(S.shaftKeys[Math.floor(S.turnAt / 3) % 2]);
    S.spray.forEach(function (p, j) { var k = (time * 0.0006 + j / 6) % 1; p.setPosition(S.sprayAt.x + 34 + Math.sin(j * 2.1) * 34 - k * 14, S.sprayAt.y + 6 - Math.sin(k * 3.1) * 22 + j * 2).setAlpha(run ? 0.4 * (1 - k) : 0); });
    S.cart.img.setTexture(S.cart.keys.empty[0]); K.place(S.cart, L.cart[0], L.cart[1]);
    if (S.sneeze > 0) S.sneeze -= dt; K.walkBetween(S.vole, L.vole, dt, 0.0009, 3400); K.place(S.vole, S.vole.gx, S.vole.gy); S.vole.img.setTexture(S.sneeze > 0 ? S.vole.keys.brown[0] : S.vole.keys.idle[Math.floor(time / 700) % 2]);
    var on = dibbleOut(t), D = S.dib; K.walkRoad(D, [1, 0.4, 2.0, 3.6], dt, 0.0007, 4200); D.img.setTexture(D.moving ? D.keys.walk[Math.floor(time / 200) % 2] : D.keys.idle[Math.floor(time / 1200) % 2]).setVisible(on); D.zone.off = !on;
  }
  function ambient(K) { var S = K.S, night = !win(tm(S.t), 0.24, 0.78); S.wash.setTint(night ? 0x1a1420 : 0x2a1a10).setAlpha(night ? 0.2 : 0.1).setBlendMode(0); }
  function list(K) { return dibbleOut(tm(K.S.t)) ? [{ id: 'dibble', name: 'Dibble Loam', role: 'Foreman of the polite digging (mole)', activity: 'Saying "after you" to a rock' }] : []; }
})();
