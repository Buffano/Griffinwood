/* Griffinwood Village - js/tallgarden.js  (v55)  Bigmorrow, 2: the Tall Garden
 * Down the tablecloth from the Long Table. Flowers as tall as trees. Mother Moss's row of leeks is still here, with a label as big as a door
 * (k-row), and so is the toy box (room big-toybox, k-toy), and a purple door in the skirting stones: her old room (room big-mossroom).
 * Bracken gardens here in the middle of the day, and Grandfather Cairn sits in the sun (GW.LongTable.where).
 * Eggs here: dew-upside-down, rain-on-request, birds-in-him. Creatures: bumblebus, dew-keeper.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.LongTable || !GW.BigArt) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm, B = GW.BigArt, LT = GW.LongTable, at = LT.at, OX = 218000, HOR = -150;
  var ROAD = [at(-700, 700), at(-420, 560), at(0, 560), at(300, 470), at(620, 520)], PATHS = [ROAD, [at(0, 560), at(20, 200), at(60, -60)], [at(-420, 560), at(-520, 430)]];
  function has(k) { return !!(GW.March && GW.March.has(k)); }
  var TG = GW.TallGarden = RT.kit({
    name: 'TallGarden', OX: OX, COLS: 26, ROWS: 26, ROAD: ROAD, prefix: 'tg', amb: 'north', snow: 0.6, rumour: 'march-leeks', BOUNDS: { x: OX - 900, y: -660, w: 1800, h: 1540 },
    title: 'Bigmorrow', role: 'The Tall Garden', blurb: 'Flowers as tall as trees, and grass over your head. Somewhere, somebody very large is humming.',
    start: { south: at(-560, 660), east: at(-560, 660), west: at(-560, 660) }, tints: { winter: 0xdce4f0, autumn: 0xffd8a0 }, lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { }, onEnter: function () { }, onLeave: function () { }
  });
  var SKY = [0x6aace0, 0x9accf0, 0xc8e4f4, 0xe8f0e4], G = [0x3f6e34, 0x4f8640, 0x66a04c, 0x80b85c, 0xa0d074], E = [0x8a6244, 0xa87c58, 0xc49a72, 0xdcb890];
  function ground(K, u, v, px, py) {
    var X = (u - v) * 32, Y = (u + v) * 16, IA = K.IA, h = IA.h2(px, py); if (Y < HOR) { var q = Math.max(0, Math.min(2.99, (Y + 660) / (HOR + 660) * 3)), n = Math.floor(q), c = IA.mix(SKY[n], SKY[n + 1], q - n), f0 = IA.fbm(X * 0.006 + 44, Y * 0.022); if (f0 > 0.57) c = IA.mix(c, 0xffffff, Math.min(0.85, (f0 - 0.57) * 8)); return [c, 2]; }
    var f = IA.fbm(X * 0.011 + 5, Y * 0.024 + 1), pd = 9; for (var i = 0; i < PATHS.length; i++) pd = Math.min(pd, K.segDist(u, v, PATHS[i])); var row = X > 60 && X < 640 && Y > 236 && Y < 352;
    if (pd < 1.0 + (f - 0.5) * 0.9 || row) { var k = 1.6 + (f - 0.5) * 3 + (h < 0.1 ? 1 : h > 0.92 ? -1 : 0) + (row && Math.floor((Y - 236) / 13) % 2 ? -0.8 : 0); return [E[Math.max(0, Math.min(3, Math.round(k)))], 1]; }
    var s = 2 + (f - 0.5) * 4 + (h < 0.08 ? 1 : h > 0.93 ? -1.2 : 0); if ((px * 2 + py) % 7 === 0) s += 0.5; if (Y < HOR + 40) s -= (HOR + 40 - Y) / 26; var cx = ((X + 9000) % 70) - 35, cy = ((Y + 9000 + (Math.floor((X + 9000) / 70) % 2) * 22) % 46) - 23; if (f > 0.55 && Math.hypot(cx, cy * 1.7) < 13 + Math.abs(Math.sin(Math.atan2(cy, cx) * 1.5)) * 9) s = Math.hypot(cx, cy * 1.7) > 9 && Math.hypot(cx, cy * 1.7) < 12 ? 4 : s + 0.8; return [G[Math.max(0, Math.min(4, Math.round(s)))], 0];
  }
  function list() { var S = TG._state(), o = []; ['bracken', 'cairn'].forEach(function (id) { if (LT.where(id, S.t) === 'garden') o.push({ id: id, name: B.WHO[id].name, role: B.WHO[id].role, activity: id === 'cairn' ? 'Sitting in the sun, like a hill with opinions' : 'Not weeding one particular row' }); }); return o; }
  var N = {}, SAY = {
    bracken: [['She is weeding. She does every row but one. She goes round that one on tiptoe, which, at her size, is quite something to see.', '"Not that one," says Bracken, when a robin looks at it. "That\u2019s Moss\u2019s."', 'She tells the leeks what everybody had for breakfast. She leaves gaps, in case they want to say something.'], ['"You\u2019ll catch your death," says Bracken, and puts a leaf over you.', '"She\u2019s pulled up HALF of them already," says Bracken, about the leeks, beaming. "Soup tonight. Three hundred years of soup."']],
    cairn: [['One eye opens. "Small one," he rumbles, very softly, so that nobody else hears. "She\u2019s in the teacup, isn\u2019t she. She always did like that cup. Take your time. We have."', '"They all think they\u2019re hiding it from each other," says Grandfather Cairn. "The chair. The leeks. That book. I just let them. It\u2019s nice to be good at something."'], ['"I was going to tell you how it ends," says Grandfather Cairn. "But it seems to have started again."', 'He has gone to sleep in the middle of a sentence. The birds have finished it for him.']]
  };
  function say(id) { var k = id + has('home'), L = SAY[id][has('home') ? 1 : 0]; N[k] = (N[k] == null ? -1 : N[k]) + 1; return L[N[k] % L.length]; }

  function build(K) {
    var S = K.S, sc = S.scene, i;
    function pp(key, Art, X, Y, d) { return K.putAt(key, Art, OX + X, Y, d == null ? Y * 0.625 + 1 : d); }
    function zn(id, X, Y, w, h, o) { return K.zone(id, OX + X, Y, w, h, o); }
    pp('wall', B.wall(), 0, HOR + 8, -1050); zn('wall', -560, -300, 640, 280, { label: 'The house', pri: 1, lines: ['It is the bottom of a wall. You can see about four stones of it, and then it goes up into the weather.', 'Far, far up, somebody has opened a window, and is shaking out a tablecloth. A biscuit goes by.'] });
    pp('mousehole', B.mousehole(), 60, HOR + 10, -400); zn('door-moss', 60, HOR - 28, 86, 92, { label: 'A small purple door', pri: 7, act: function (z) { K.goIn('big-mossroom', z, 'It is not locked. It has never been locked.'); } });
    // the two who come out here
    var BR = {}, CA = {}; ['idle', 'blink', 'happy'].forEach(function (p) { BR[p] = K.tex('tg-br' + p, B.dragon('bracken', 2, p).c); CA[p] = K.tex('tg-ca' + p, B.dragon('cairn', 2, p).c); });
    S.br = pp('bridle', B.dragon('bracken', 2, 'idle'), -330, 60); S.ca = pp('caidle', B.dragon('cairn', 2, 'idle'), 690, 130); S.brk = BR; S.cak = CA; S.ca.setFlipX(true).setOrigin(1 - B.dragon('cairn', 2, 'idle').ax / B.dragon('cairn', 2, 'idle').c.width, B.dragon('cairn', 2, 'idle').ay / B.dragon('cairn', 2, 'idle').c.height);
    S.brZ = zn('g-bracken', -330, -180, 330, 420, { label: 'Bracken', pri: 2, act: function (z) { S.brT = 1700; K.info('bracken', B.WHO.bracken.name, B.WHO.bracken.role, ''); K.zsay(z, say('bracken')); } });
    S.caZ = zn('g-cairn', 690, -120, 330, 440, { label: 'Grandfather Cairn', pri: 2, act: function (z) { S.caT = 1700; S.caN = (S.caN || 0) + 1; K.info('cairn', B.WHO.cairn.name, B.WHO.cairn.role, ''); if (S.caN === 3) { K.egg('birds-in-him'); K.zsay(z, 'You climb up as far as his elbow. There are trees up here, with birds in, and a bench. Somebody has carved on the bench: "MOSS WAS HERE. ALSO BRACKEN. BRACKEN PUSHED."'); return; } K.zsay(z, say('cairn')); } });
    // her row
    pp('label', B.label(), 40, 316); for (i = 0; i < 6; i++) pp('leek', B.leek(), 180 + i * 82, 322 + (i % 2) * 14);
    zn('row', 360, 230, 600, 230, { label: 'Somebody\u2019s row of leeks', pri: 4, act: function (z) { if (has('k-row')) { K.zsay(z, K.cyc([has('home') ? 'Half of them have gone. There is a very small pair of boots by the end of the row, next to a very large pair.' : 'Six leeks, as tall as houses. Every other row in the garden has been dug over a hundred times. Not this one.', 'One of the leeks has grown right round a small green trowel, and is holding it up, like a hand in class.'], z)); return; } LT.keep(K, 'k-row', z, 'The label is as big as a door. MOSS\u2019S. DO NOT WEED. The paint is fresh. You look closer. It has been painted over, and over, and over, every spring, in the same letters.'); } });
    pp('can', B.can(), 330, 90); zn('can', 330, -60, 330, 300, { label: 'A watering can, like a lighthouse', pri: 3, act: function (z) { S.rain = 5200; K.egg('rain-on-request'); K.sfx('splash'); K.zsay(z, K.cyc(['There is a door in it, and a staircase, and at the top a lever marked RAIN. You pull it. It rains, on exactly one flowerbed, for exactly one minute. There is a very small rainbow.', 'You pull the lever again. A daisy says thank you. It might have been the wind.'], z)); } });
    pp('toybox', B.toybox(), -560, 430); zn('door-toybox', -562, 390, 70, 90, { label: 'A door in the toy box', pri: 6, act: function (z) { K.goIn('big-toybox', z, 'In through the little green door. It smells of paint, and rainy afternoons.'); } }); zn('toybox', -560, 290, 380, 250, { label: 'A toy box', pri: 3, lines: ['A toy box under the hedge. The paint has worn off the lid, in the shape of somebody small who used to sit on it.', 'There is a label: "BRACKEN\u2019S AND MOSS\u2019S". The "AND MOSS\u2019S" is in different writing, and very firm.'] });
    pp('dew', B.dew(0), -150, 330); S.dk = [K.tex('tg-dew0', B.dew(0).c), K.tex('tg-dew1', B.dew(1).c)]; S.dew = pp('dew', B.dew(0), -190, 300); zn('dew', -170, 280, 150, 130, { label: 'A dewdrop', pri: 5, act: function (z) { K.egg('dew-upside-down'); K.zsay(z, K.cyc(['You are in there, upside down, with the whole garden, and the sky at your feet. You lean in until your nose touches. It is cold. It wobbles. So do you.', 'Everything in the world is in it. You check. Yes, even that.'], z)); } });
    // flowers, grass and stones
    S.flo = [[-780, 70, 2], [-690, -30, 0], [-120, 60, 1], [800, -90, 3], [500, -40, 0], [860, 210, 1], [-840, 400, 1], [-300, 780, 0], [240, 700, 3], [560, 760, 2], [840, 660, 0], [-60, 720, 2], [660, 620, 1], [-600, 840, 3]].map(function (q, k) { var o = pp('flower' + q[2], B.flower(q[2]), q[0], q[1]); o.ph = k * 1.7; S.leafy.push(o); return o; });
    for (i = 0; i < 46; i++) { var X = -880 + K.IA.h2(i, 41) * 1760, Y = -110 + K.IA.h2(i, 43) * 960, g = at(X, Y); if (PATHS.some(function (p) { return K.segDist(g[0], g[1], p) < 1.8; }) || (X > 0 && X < 680 && Y > 200 && Y < 380) || [[-560, 400, 230], [330, 40, 190], [-170, 300, 90], [60, -130, 90], [-330, 60, 170], [690, 120, 190]].some(function (q) { return Math.hypot(X - q[0], (Y - q[1]) * 1.6) < q[2]; })) continue; var b = pp('blade' + (i % 3), B.blade(i % 3), X, Y); b.ph = i; S.leafy.push(b); }
    S.sway = S.leafy.slice(); [[-240, 470, 0], [180, 520, 1], [520, 430, 2], [-640, 560, 1], [90, 160, 0], [-60, 620, 2]].forEach(function (q) { pp('peb' + q[2], B.pebble(q[2]), q[0], q[1]); });
    pp('napkin', B.napkin(), -760, 740); zn('up', -760, 670, 220, 190, { label: 'Up to the Long Table', pri: 5, act: function (z) { K.zsay(z, 'Up the hem, hand over hand.'); RT.hopTo('TallGarden', 'LongTable', 'TallGarden>LongTable', 'south'); } });
    // creatures
    function creature(id, fr, x, y) { var q = at(x, y), o = K.creature(id, { frames: fr }, q[0], q[1]); K.place(o, q[0], q[1]); return o; }
    S.bee = creature('bee', { idle: [B.bee(0), B.bee(1)] }, 0, 0); S.bee.zone = zn('bee', 0, 0, 120, 90, { label: 'The number nine', pri: 9, act: function (z) { K.sight('bumblebus'); K.zsay(z, 'A bumblebus. It calls at the daisy, the foxglove, and the daisy again. You wait for ages, and then three come at once.'); } });
    S.bug = creature('bug', { idle: [B.dewbug(0), B.dewbug(1)] }, -40, 450); S.bug.zh = 36; S.bug.zone = zn('bug', -40, 414, 80, 84, { label: 'Somebody with a dewdrop', pri: 9, act: function (z) { K.sight('dew-keeper'); K.zsay(z, 'A dew keeper. Every evening it takes in all the dew. Every morning it puts it out again. It has never dropped one. It would rather you did not say that out loud.'); } }); K.place(S.bug, S.bug.gx, S.bug.gy);
    var dc = K.IA.cnv(2, 7); K.IA.R(dc.g, 0, 0, 2, 7, 0xd8f0ff); S.drops = []; for (i = 0; i < 36; i++) S.drops.push({ im: K.reg(sc.add.image(0, 0, K.tex('tg-drop', dc.c)).setScale(2).setDepth(500000).setAlpha(0)), u: K.IA.h2(i, 3), x: K.IA.h2(i, 4) });
  }
  function tick(K, dt, time) {
    var S = K.S, b = LT.where('bracken', S.t) === 'garden', c = LT.where('cairn', S.t) === 'garden', h = has('home'); if (S.brT > 0) S.brT -= dt; if (S.caT > 0) S.caT -= dt; S.brZ.off = !b; S.caZ.off = !c;
    S.br.setVisible(b).setTexture(S.brk[S.brT > 0 ? 'happy' : Math.floor(time / 260) % 18 === 0 ? 'blink' : h && Math.floor(time / 2600) % 3 === 1 ? 'happy' : 'idle']); S.ca.setVisible(c).setTexture(S.cak[S.caT > 0 ? 'idle' : Math.floor(time / 3000) % 4 ? 'blink' : 'idle']);
    S.sway.forEach(function (o) { o.setAngle(Math.sin(time * 0.001 + o.ph) * 1.6); }); S.dew.setTexture(S.dk[Math.floor(time / 900) % 2]);
    if (S.rain > 0) S.rain -= dt; S.drops.forEach(function (d) { d.u = (d.u + dt * 0.0011) % 1; d.im.setAlpha(S.rain > 0 ? 0.8 : 0).setPosition(OX + 150 - 60 + d.x * 130 - d.u * 40, -110 + d.u * 170); });
    S.beA = (S.beA || 0) + dt * 0.00022; var x = Math.cos(S.beA) * 560, y = 120 + Math.sin(S.beA * 2) * 130; S.bee.img.setPosition(OX + x, y + Math.sin(time * 0.004) * 6).setTexture(S.bee.keys.idle[Math.floor(time / 90) % 2]).setFlipX(Math.sin(S.beA) > 0).setDepth(500100); K.moveZone(S.bee.zone, OX + x, y - 46);
    K.walkBetween(S.bug, [at(-40, 450), at(120, 440), at(220, 420)], dt, 0.0005, 2200); S.bug.img.setTexture(S.bug.keys.idle[S.bug.moving ? Math.floor(time / 170) % 2 : 0]); S.bug.img.setFlipX(S.bug.leg === 0);
  }
  function ambient(K) { var S = K.S, t = tm(S.t); if (S.night > 0.35) S.wash.setTint(0x14204a).setAlpha(0.46 * S.night).setBlendMode(0); else if (win(t, 0.20, 0.36)) S.wash.setTint(0xffd8a8).setAlpha(0.14).setBlendMode(0); else if (win(t, 0.66, 0.80)) S.wash.setTint(0xf08850).setAlpha(0.18).setBlendMode(0); else S.wash.setTint(0xfff8dc).setAlpha(0.02).setBlendMode(0); }
})();
