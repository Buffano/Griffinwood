/* Griffinwood Village - js/highpools.js  (v54)  The High Pools, on the terraces above Lanternfall
 * Three hot springs, one above the other, that have stopped. Free all three and the water runs down to the town (flag springs). Any order.
 *   1  the plug: Bobbin, a snow monkey, is wearing it. Offer him a better hat (bucket, leaf, or the tea cosy) (flag plug, egg better-hat)
 *   2  the boulders: three teenage dragons piled them in the pool to look tough. Take them off from the top (flag rocks, egg un-pile)
 *   3  the sponge: it has drunk the whole pool. Fetch the four small dragons, then heave (flag sponge, egg sponge-pop)
 * The water is cold until Smudge lights the boiler (flag flame, js/interior-lantern.js); then it steams, and the monkeys get back in (egg good-long-soak).
 * GW.March.water(n) says if pool n has water. Creatures: soap-otter, towel-heron. The way in and out is down the steps to Lanternfall.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit || !GW.LanternArt) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm, A = GW.LanternArt, OX = 206000, HOR = -330;
  var CLIFFS = [[-20, 70], [250, 70]], POOL = [[-250, -150, 75, 30], [150, 152, 86, 34], [-160, 484, 112, 44]];
  function at(X, Y) { return [(Y / 16 + X / 32) / 2, (Y / 16 - X / 32) / 2]; }
  var ROAD = [at(430, 700), at(330, 640), at(60, 640), at(-380, 400), at(-380, 200), at(500, 90), at(500, -60)];
  function has(k) { return !!(GW.March && GW.March.has(k)); }
  function set(k) { return !!(GW.March && GW.March.set(k)); }
  function water(n) { return GW.March.water(n); }
  var HP = GW.HighPools = RT.kit({
    name: 'HighPools', OX: OX, COLS: 26, ROWS: 26, ROAD: ROAD, prefix: 'hp', amb: 'north', snow: 0.8, rumour: 'march-monkeys', BOUNDS: { x: OX - 820, y: -560, w: 1640, h: 1440 },
    title: 'The High Pools', role: 'Hot springs, usually', blurb: 'Three stone pools, one above the other, and a great many monkeys who will not get out.',
    start: { south: at(330, 600), east: at(330, 600), west: at(330, 600) }, tints: { winter: 0xffffff, autumn: 0xffffff }, lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { }, onEnter: function () { }, onLeave: function (K) { K.S.hat = null; }
  });
  HP.at = at; HP.POOL = POOL; HP.CLIFFS = CLIFFS;
  var SKY = [0x6a9ad0, 0x9abce0, 0xd8d0dc, 0xf8d0b0, 0xffd8a8];
  function ground(K, u, v, px, py) {
    var X = (u - v) * 32, Y = (u + v) * 16, IA = K.IA; if (Y < HOR) { var q = Math.max(0, Math.min(3.99, (Y + 560) / (HOR + 560) * 4)), n = Math.floor(q), c = IA.mix(SKY[n], SKY[n + 1], q - n), f = IA.fbm(X * 0.006 + 14, Y * 0.024); if (f > 0.6) c = IA.mix(c, 0xffffff, Math.min(0.7, (f - 0.6) * 7)); return [c, 2]; }
    return A.floor(K, X, Y, px, py, CLIFFS);
  }
  HP.warm = function () { return has('flame'); };
  function where(id, t) {
    t = tm(t); var day = t > 0.24 && t < 0.66; if (id === 'yuzu') return !has('flame') || day ? 'map' : 'lantern-bath'; if (id === 'clove' || id === 'rumble' || id === 'sorrel') return has('rocks') ? 'lanternfall' : 'map'; return 'map';
  }
  HP.where = where;
  function list() { var S = HP._state(), o = []; if (where('yuzu', S.t) === 'map') o.push({ id: 'yuzu', name: 'Granny Yuzu', role: 'In charge of the pools', activity: has('flame') ? 'Exactly as warm as she likes to be' : water(3) ? 'Appalled' : 'Sitting in a pool with nothing in it' }); o.push({ id: 'bobbin', name: 'Bobbin', role: 'Snow monkey', activity: has('plug') ? 'Wearing a tea cosy' : 'Wearing something heavy' }); if (!has('rocks')) ['clove', 'rumble', 'sorrel'].forEach(function (k) { o.push({ id: k, name: A.TEENS[k].name, role: A.TEENS[k].role, activity: 'Leaning on something' }); }); return o; }

  function build(K) {
    var S = K.S, sc = S.scene, i, D = GW.DragonArt, C = GW.Creatures; S.hat = null;
    function pp(key, Art, X, Y, d) { return K.putAt(key, Art, OX + X, Y, d == null ? Y * 0.625 + 1 : d); }
    function zn(id, X, Y, w, h, o) { return K.zone(id, OX + X, Y, w, h, o); }
    var MT = D.mountains(), mw = MT.c.width * 2; [0, -1, 1].forEach(function (k) { pp('mount', MT, 200 + k * mw, HOR + 6, -1050).setFlipX(k !== 0); });
    zn('mountains', 0, HOR - 60, 1500, 110, { label: 'The red mountains', pri: 1, lines: ['More of them, going back and back. On the furthest one there is a gate, and it is so tall there is a cloud caught on it.', 'Below you is Lanternfall. Below that is all that gold. Somewhere in it is a green speck, knitting.'] });
    // the pools, their water (dry, cold, warm) and what runs between them
    S.w = []; function water1(key, fn, X, Y, n, d) { var im = [0, 1, 2, 3].map(function (q) { return K.tex('hp-' + key + q, fn(q > 1, q % 2).c); }), P = fn(false, 0), o = K.reg(sc.add.image(OX + X, Y, im[0]).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(d)); S.w.push({ o: o, k: im, n: n }); }
    POOL.forEach(function (q, k) { pp('rim' + k, A.rim(q[2], q[3]), q[0], q[1], -900 + k); water1('wat' + k, function (w, f) { return A.water(q[2], q[3], w, f); }, q[0], q[1] + 6, k + 1, -890 + k); });
    var hole = K.IA.cnv(26, 12); for (i = 0; i < 12; i++) { var w = 13 * Math.sqrt(1 - Math.pow((i - 5.5) / 6, 2)); K.IA.R(hole.g, Math.round(13 - w), i, Math.round(w * 2), 1, i < 3 ? 0x4a2028 : 0x24141c); } S.hole = pp('hole', { c: hole.c, ax: 13, ay: 6 }, -250, -140, -889);
    [[-230, 58, 100, 36, 1], [150, 326, -48, 60, 2], [-160, 580, 50, 90, 3]].forEach(function (q, k) { pp('bed' + k, A.stream(q[2], q[3], 0, 0), q[0], q[1], -899); water1('str' + k, function (wm, f) { return A.stream(q[2], q[3], wm ? 2 : 1, f); }, q[0], q[1], q[4], -898); });
    [[-230, -92, 13, 76, 1], [150, 220, 15, 54, 2]].forEach(function (q, k) { water1('fall' + k, function (wm, f) { return A.fall(q[2], q[3], wm, f); }, q[0], q[1], q[4], -880); });
    pp('pipe', A.pipe(false), -470, -166); water1('fallp', function (wm, f) { return A.fall(5, 16, wm, f); }, -444, -186, 0, 80); S.w[S.w.length - 1].always = true;
    zn('pipe', -470, -190, 110, 60, { label: 'The spring', pri: 5, lines: ['Water comes out of the mountain here, as it always has. Then it goes straight across the pool, and straight out of a round hole in the bottom.', 'Somebody has painted on the pipe: "HOT (WHEN THE BOILER IS ON)".'] });
    // steps, the way down
    pp('st1', A.stairs(48, 42), 500, 60, -870); pp('st2', A.stairs(48, 42), -380, 330, -870); pp('arch', A.arch(), 430, 660);
    zn('down', 430, 610, 170, 160, { label: 'Down to Lanternfall', pri: 5, act: function (z) { K.zsay(z, 'Down the steps, sideways, holding the rail.'); RT.hopTo('HighPools', 'Lanternfall', 'HighPools>Lanternfall', 'pools'); } });
    // pool one: the plug that is a hat, and three better ones
    S.mk = [1, 0, 2, 3, 4, 5].map(function (k) {
      var fr = {}; ['sit', 'out', 'soak'].forEach(function (q) { fr[q] = [A.monkey(k, q, 0), A.monkey(k, q, 1)]; }); if (k === 1) { fr.plug = [A.monkey(1, 'sit', 0, 'plug'), A.monkey(1, 'sit', 1, 'plug')]; ['sit', 'out', 'soak'].forEach(function (q) { fr['c' + q] = [A.monkey(1, q, 0, 'cosy'), A.monkey(1, q, 1, 'cosy')]; }); }
      var o = K.creature('mk' + k, { frames: fr }, 0, 0); o.k = k; o.zone = zn('monkey' + k, 0, 0, 58, 74, { label: k === 0 ? 'Granny Yuzu' : k === 1 ? 'Bobbin' : 'A snow monkey', pri: 7, act: function (z) { monkey(K, z, k); } }); return o;
    });
    S.items = [['bucket', A.bucket(), -430, -56, 'A bucket'], ['leaf', A.leaf(), 70, -190, 'A large leaf'], ['cosy', A.cosy(), 240, -150, 'A tea cosy']].map(function (q) {
      var o = { id: q[0], im: pp('it-' + q[0], q[1], q[2], q[3]) }; o.z = zn('hat-' + q[0], q[2], q[3] - 18, 64, 56, { label: q[4], pri: 6, act: function (z) { S.hat = q[0]; K.sfx('pop'); K.zsay(z, { bucket: 'A bucket. It could be a hat. A lot of things could be a hat, if you were a monkey.', leaf: 'A big green leaf. Light, breathable, and slightly damp.', cosy: 'A knitted tea cosy, pink and cream, with a bobble. Whoever left it has long since finished their tea.' }[q[0]]); } }); return o;
    });
    S.held = {}; ['bucket', 'leaf', 'cosy'].forEach(function (k) { S.held[k] = K.reg(sc.add.image(0, 0, K.tex('hp-held-' + k, A[k]().c)).setScale(2).setDepth(K.DEPTH.tag - 8).setVisible(false)); });
    // pool two: a pile, and the three who piled it
    S.rocks = [[96, 178, 0], [196, 182, 1], [122, 144, 2], [176, 142, 3], [150, 108, 4]].map(function (q, k) { var o = { k: k, gone: has('rocks'), X: q[0], Y: q[1], to: [[-30, 226], [330, 228], [26, 236], [388, 214], [272, 236]][k], u: 1 }; o.im = pp('rock' + k, A.rock(k), q[0], q[1], (k < 2 ? 116 : k < 4 ? 117 : 118) + k * 0.1); o.z = zn('rock' + k, q[0], q[1] - 24, [90, 78, 60, 52, 44][k], [54, 48, 40, 36, 34][k], { label: 'A boulder', pri: 6 + (k > 1 ? 1 : 0) + (k > 3 ? 1 : 0), act: function (z) { rock(K, z, o); } }); if (o.gone) settle(o); return o; });
    S.teens = [['clove', 20, 92], ['rumble', 292, 96], ['sorrel', 398, 150]].map(function (q) { var o = K.creature('t-' + q[0], { frames: { idle: [A.teen(q[0], 'lean')], fall: [A.teen(q[0], 'fall')], wow: [A.teen(q[0], 'wow')] } }, at(q[1], q[2])[0], at(q[1], q[2])[1]); o.id = q[0]; o.fall = 0; o.zone = zn('t-' + q[0], q[1], q[2] - 74, 92, 150, { label: A.TEENS[q[0]].name, pri: 5, act: function (z) { o.fall = 1200; K.zsay(z, K.cyc({ clove: ['"We put those there," says Clove. "On purpose. It\'s a statement." She will not say what of.', '"We could move them. We just don\'t feel like it."'], rumble: ['"Heavy, those," says Rumble. "You probably couldn\'t." He leans on one. It moves. He pretends it didn\'t.', '"It goes biggest at the bottom. That\'s physics."'], sorrel: ['"We\'ve sort of forgotten how it comes apart," says Sorrel, very quietly. "Don\'t tell the others I said."', '"Try the top," whispers Sorrel, looking the other way.'] }[q[0]], z)); } }); return o; });
    // pool three: a very large sponge
    S.sponge = pp('sponge', A.sponge(), POOL[2][0], POOL[2][1] + 34, 330); S.spZ = zn('sponge', POOL[2][0], POOL[2][1] - 24, 190, 110, { label: 'A sponge. Yes, all of it', pri: 5, act: function (z) { sponge(K, z); } }); S.spU = has('sponge') ? 1 : 0; S.heave = 0;
    pp('towels', A.towels(), 110, 590); zn('towels', 110, 556, 92, 84, { label: 'Towels', pri: 6, act: function (z) { if (has('flame')) { K.egg('good-long-soak'); K.zsay(z, 'A small paw hands you a towel, warm from the rail. You get in. It is exactly the right temperature. Nobody says a word for a very long time. A leaf goes by. You let it.'); } else K.zsay(z, 'Six towels, folded, waiting. They have the look of towels who have been let down.'); } });
    S.young = {}; [['smudge', 20, 540], ['cinder', 260, 470], ['pudding', 190, 612], ['tumble', -420, 560]].forEach(function (q) {
      var F = {}; [['sleep', [0, 1]], ['idle', [2]], ['stretch', [3]], ['puff', [4]], ['walk', [2, 5]], ['laugh', [6]]].forEach(function (s) { F[s[0]] = s[1].map(function (f) { return C.dragonling(q[0], f); }); }); var o = K.creature('y-' + q[0], { frames: F }, 0, 0); o.id = q[0]; o.X = q[1]; o.Y = q[2]; o.here = has('sponge'); o.zone = zn('y-' + q[0], 0, 0, 84, 62, { label: q[0].charAt(0).toUpperCase() + q[0].slice(1), pri: 8, act: function (z) { small(K, z, o); } }); S.young[q[0]] = o;
    });
    // creatures
    S.heron = pp('heron', A.heron(0), 330, 520); S.hk = [K.tex('hp-her0', A.heron(0).c), K.tex('hp-her1', A.heron(1).c)]; zn('heron', 330, 470, 62, 100, { label: 'A heron, with a towel', pri: 7, act: function (z) { K.sight('towel-heron'); K.zsay(z, 'A towel heron. It stands beside pools, holding one towel, for whoever gets out next. It does not mind how long that takes. It has a spare.'); } });
    S.otter = pp('otter', A.otter(0), -90, 214); S.ok = [K.tex('hp-ot0', A.otter(0).c), K.tex('hp-ot1', A.otter(1).c)]; zn('otter', -90, 196, 80, 50, { label: 'Something foamy', pri: 7, act: function (z) { K.sight('soap-otter'); K.zsay(z, 'A soap otter. Nobody has ever seen one without the bubbles. Nobody has ever found out where it gets the soap.'); } });
    S.stm = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (j) { return { im: K.reg(sc.add.image(0, 0, K.tex('hp-steam', D.steam().c)).setScale(2).setDepth(500000)), p: POOL[j % 3], u: j / 9, x: ((j * 53) % 100) / 50 - 1 }; });
    [[-640, -90, 1], [640, -200, 0], [-660, 180, 2], [620, 190, 1], [-600, 420, 3], [640, 460, 2], [-560, 720, 0], [90, 760, 3]].forEach(function (q, k) { pp('dec' + q[2], A.rock(q[2]), q[0], q[1]); });
    for (i = 0; i < 26; i++) { var X = -760 + K.IA.h2(i, 31) * 1520, Y = -290 + K.IA.h2(i, 33) * 1140, bad = POOL.some(function (q) { return Math.hypot((X - q[0]) / (q[2] * 2 + 60), (Y - q[1]) / (q[3] * 2 + 50)) < 1; }) || CLIFFS.some(function (q) { return Y > q[0] - 20 && Y < q[0] + q[1] + 34; }) || K.segDist(at(X, Y)[0], at(X, Y)[1], ROAD) < 1.6 || [[20, 92], [292, 96], [398, 150], [-470, -166], [110, 590], [330, 520]].some(function (q) { return Math.hypot(X - q[0], Y - q[1]) < 80; }); if (!bad) pp('tk' + (i % 3), D.tuft(i % 3), X, Y); }
  }
  function settle(o) { o.im.setPosition(OX + o.to[0], o.to[1]).setDepth(o.to[1] * 0.625); o.z.off = true; }
  function flow(K) {      // something came free: is the water all the way down yet?
    if (water(3) && set('springs')) { root.setTimeout(function () { if (!HP.active()) return; RT.card('The springs are running!', 'Down they come, pool to pool to pool. They are absolutely freezing.'); }, 1500); }
    K.sfx('egg');
  }
  function monkey(K, z, k) {
    var S = K.S, cold = water(3) && !has('flame');
    if (k === 1 && !has('plug')) {
      if (!S.hat) { K.zsay(z, K.cyc(['A snow monkey, wearing the plug. It is a big iron plug with a ring on top. He is very proud of it. He is leaning slightly.', '"Mine," says Bobbin. "Unless you\'ve got a <better> one."'.replace(/[<>]/g, ''), 'He is looking past you, at the things people have left lying about, in a shopping sort of way.'], z)); return; }
      if (S.hat === 'cosy') { S.hat = null; set('plug'); K.egg('better-hat'); K.zsay(z, 'He puts it on. He looks at himself in a puddle. He looks at himself from the side. A single tear rolls down. He hands you the plug without even looking at it, and you drop it into its hole. PLUNK.'); flow(K); return; }
      K.zsay(z, S.hat === 'bucket' ? 'He tries it. It goes down over his face. "Dark," says the bucket. He gives it back.' : 'He tries it. It looks wonderful. Then there is a very small breeze, and it is somebody else\'s hat.'); S.hat = null; return;
    }
    if (k === 0) { K.info('yuzu', 'Granny Yuzu', 'In charge of the pools', ''); K.zsay(z, K.cyc(has('flame') ? ['"Now THAT," says Granny Yuzu, and closes her eyes, and does not finish the sentence until Thursday.', '"I had my doubts about that small green one," she says. "I was quite wrong. I shall knit him a flannel."'] : cold ? ['"COLD," says Granny Yuzu. She is out of the pool. Nobody living has ever seen her out of the pool. She has knees.', '"Sixty years," she says. "Sixty years I\'ve been in there. Somebody see to the BOILER."'] : ['"We are not getting out," says Granny Yuzu. There is no water in the pool. She has her eyes shut, and is not going to be told.', '"It is a little drier than usual," she admits.'], z)); return; }
    K.zsay(z, K.cyc(has('flame') ? ['Bliss. There is no other word for that face.', 'He opens one eye, sees that it is only you, and shuts it again, kindly.'] : cold ? ['It is standing next to the water, hugging itself, giving the water a look.', 'It puts one toe in. It takes one toe out. It tells the others about it.'] : ['It is sitting in a dry pool with a flannel on its head, pretending as hard as it can.', '"Lovely and warm," it says, through its teeth.'], z));
  }
  function rock(K, z, o) {
    var S = K.S, free = o.k === 4 || (o.k >= 2 ? S.rocks[4].gone : S.rocks[2].gone && S.rocks[3].gone);
    if (!free) { o.shake = 500; K.sfx('click'); K.zsay(z, K.cyc(['You pull. Everything above it leans, thoughtfully. You stop pulling.', 'Not with those on top of it.'], z)); return; }
    o.gone = true; o.u = 0; o.z.off = true; K.sfx('pop'); var n = S.rocks.filter(function (q) { return q.gone; }).length;
    if (n === 5) { set('rocks'); K.egg('un-pile'); K.zsay(z, 'The last one rolls away. The three teenagers look at the empty pool, and at you. "We were GOING to do that," says Clove. They wander off down the steps, walking into each other.'); flow(K); }
    else K.zsay(z, ['', 'The little one on top comes off easily. "Oh," says Rumble.', 'Off it rolls. "That\'s not how WE\'D have done it," says Clove, taking notes.', 'Another one. Sorrel gives you a tiny thumbs up, behind her back.', 'One to go. "We loosened those," says Rumble.'][n]);
  }
  function small(K, z, o) {
    var S = K.S, id = o.id; if (has('sponge')) { o.hold = 1200; K.zsay(z, K.cyc({ smudge: ['Smudge looks at his own face in the water. He waves. It waves.'], cinder: ['Cinder has timed herself round the pool. Twice round is once more than anyone else.'], pudding: ['Pudding has found the warm stone. There was only one. It was his destiny.'], tumble: ['Tumble dropped his seed in, to see if it would float. It floats! He is beside himself.'] }[id], z)); return; }
    if (o.here) { K.zsay(z, 'Holding on tight, and waiting for somebody to say "heave".'); return; }
    o.n = (o.n || 0) + 1; if (id === 'cinder' && o.n < 2) { o.X = -330; o.Y = 402; K.zsay(z, '"Is it a RACE?" Cinder is gone.'); return; } if (id === 'pudding' && o.n < 2) { o.hold = 1500; K.zsay(z, 'Pudding opens one eye. You point at the sponge. He thinks it over. He shuts the eye, to think better.'); return; }
    o.here = true; K.sfx('pop'); K.zsay(z, { smudge: 'Smudge takes hold of the sponge at once. He is helping! He has always wanted to be helping.', cinder: 'Cinder has got hold of a corner before you have finished the word "please".', pudding: 'Pudding gets up. He walks all the way over. It is about four steps. He leans on the sponge. That is a kind of pulling.', tumble: 'Tumble rolls over, bounces off, and holds on to where he bounced.' }[id]);
  }
  function sponge(K, z) {
    var S = K.S, n = ['smudge', 'cinder', 'pudding', 'tumble'].filter(function (q) { return S.young[q].here; }).length;
    if (n < 4) { S.heave = 400; K.zsay(z, n ? 'You all pull. It goes "squelch", and settles down again. ' + ['', 'Three more', 'Two more', 'One more'][n] + ' would do it.' : K.cyc(['A bath sponge, as big as a hay cart. It has drunk the entire pool, and is quite content.', 'You pull. It squelches. It is going to need some small dragons.'], z)); return; }
    S.hvN = (S.hvN || 0) + 1; S.heave = 600; K.sfx('door'); if (S.hvN % 3) { K.zsay(z, S.hvN % 3 === 1 ? '"HEAVE!" It moves! About as far as a snail would, on a Sunday.' : '"HEEEAVE!" Something underneath goes "glup".'); return; }
    set('sponge'); S.spGo = true; K.egg('sponge-pop'); K.zsay(z, 'POP! It comes out like a cork, goes up quite a long way, thinks about it, and lands beside the pool with a noise like a wet hug. Four small dragons are sitting in a row, soaked, and shrieking with joy.'); flow(K);
  }

  function tick(K, dt, time) {
    var S = K.S, warm = has('flame'), f = Math.floor(time / 260) % 2, cold = water(3) && !warm, cam = S.scene.cameras && S.scene.cameras.main, v = cam && cam.worldView;
    S.w.forEach(function (w) { w.o.setVisible(!!(w.always || water(w.n))).setTexture(w.k[(warm ? 2 : 0) + f]); }); S.hole.setVisible(!has('plug'));
    S.stm.forEach(function (s) { s.u = (s.u + dt * 0.00016) % 1; s.im.setVisible(warm).setPosition(OX + s.p[0] + s.x * s.p[2] * 1.5 + Math.sin(s.u * 6 + s.x * 9) * 10, s.p[1] - 10 - s.u * 120).setScale(2 + s.u * 2.4).setAlpha(0.55 * Math.sin(s.u * Math.PI)); });
    var SP = { 1: [[-90, -110], [-60, -106], [-300, -140]], 0: [[-322, 498], [-370, 402], [-240, 476]], 2: [[-20, 470], [30, 404], [-80, 512]], 3: [[-392, 452], [-440, 480], [-310, 508]], 4: [[-250, 402], [-260, 392], [-160, 452]], 5: [[-350, -150], [-420, -110], [-200, -148]] };
    S.mk.forEach(function (o, j) {
      var k = o.k, pose = warm ? 'soak' : (k === 1 || k === 5 ? water(1) : cold) ? 'out' : 'sit', q = SP[k][warm ? 2 : pose === 'out' ? 1 : 0], here = k ? true : where('yuzu', S.t) === 'map'; if (k === 1) { pose = has('plug') ? 'c' + pose : 'plug'; if (!has('plug')) q = SP[1][0]; }
      var g = at(q[0], q[1]); K.place(o, g[0], g[1]); o.img.setTexture(o.keys[pose][Math.floor(time / (pose.indexOf('out') >= 0 ? 130 : 900) + j) % 2]).setVisible(here); if (pose === 'soak' || pose === 'csoak') o.img.setDepth(-600 + q[1] * 0.1); o.zone.off = !here;
    });
    S.items.forEach(function (o) { var on = !has('plug') && S.hat !== o.id; o.im.setVisible(on); o.z.off = !on; }); ['bucket', 'leaf', 'cosy'].forEach(function (k) { var on = S.hat === k; S.held[k].setVisible(on); if (on) S.held[k].setPosition(v && v.width ? v.x + v.width / 2 : OX, (v && v.height ? v.y + v.height - 90 / (cam.zoom || 1) : 200) + Math.round(Math.sin(time * 0.004) * 4)); });
    S.rocks.forEach(function (o) { if (o.shake > 0) { o.shake -= dt; o.im.setPosition(OX + o.X + Math.round(Math.sin(time * 0.05) * 3), o.Y); } if (o.gone && o.u < 1) { o.u = Math.min(1, o.u + dt / 900); o.im.setPosition(OX + o.X + (o.to[0] - o.X) * o.u, o.Y + (o.to[1] - o.Y) * o.u - Math.sin(o.u * Math.PI) * 70).setAngle(o.u * 360); if (o.u >= 1) { o.im.setAngle(0); settle(o); } } });
    S.teens.forEach(function (o, j) { var here = where(o.id, S.t) === 'map'; if (o.fall > 0) o.fall -= dt; o.img.setVisible(here).setTexture(o.keys[o.fall > 0 ? 'fall' : 'idle'][0]); if (j) o.img.setFlipX(true); o.zone.off = !here; });
    if (S.heave > 0) S.heave -= dt; if (S.spGo || S.spU >= 1) { S.spU = Math.min(1, S.spU + (S.spGo ? dt / 1300 : 1)); var q = S.spU; S.sponge.setPosition(OX + POOL[2][0] + (-300) * q, POOL[2][1] + 34 + 186 * q - Math.sin(q * Math.PI) * 260).setDepth(q > 0.6 ? 460 : 500000).setScale(2, q > 0.9 && q < 1 ? 1.6 : 2); if (q >= 1) S.spGo = false; S.spZ.off = true; } else { S.sponge.setScale(2 + (S.heave > 0 ? 0.14 : 0), 2 - (S.heave > 0 ? 0.12 * Math.sin(time * 0.02) : 0)); S.spZ.off = false; }
    var H = { smudge: [-20, 520], cinder: [-40, 560], pudding: [30, 540], tumble: [10, 500] }, W = { smudge: [40, 470], cinder: [230, 540], pudding: [190, 612], tumble: [-10, 610] };
    ['smudge', 'cinder', 'pudding', 'tumble'].forEach(function (id, j) { var o = S.young[id], q = has('sponge') ? W[id] : o.here ? H[id] : [o.X, o.Y], x = o.cx == null ? q[0] : o.cx, y = o.cy == null ? q[1] : o.cy, dx = q[0] - x, dy = q[1] - y, d = Math.hypot(dx, dy), mv = d > 3; if (o.hold > 0) o.hold -= dt; if (mv) { var st = Math.min(d, dt * (id === 'cinder' ? 0.3 : 0.12)); x += dx / d * st; y += dy / d * st; if (Math.abs(dx) > 2) o.img.setFlipX(dx > 0); } o.cx = x; o.cy = y; var g = at(x, y); K.place(o, g[0], g[1]); if (!mv && o.here && !has('sponge')) o.img.setFlipX(false); var sl = id === 'pudding' && !o.here && !(o.hold > 0) && !has('sponge'); o.img.setTexture(mv ? o.keys.walk[Math.floor(time / 130) % 2] : sl ? o.keys.sleep[Math.floor(time / 1100) % 2] : S.heave > 0 && o.here ? o.keys.puff[0] : (Math.floor(time / 900) + j) % 6 === 3 ? o.keys.laugh[0] : o.keys.idle[0]); });
    S.heron.setTexture(S.hk[Math.floor(time / 2600) % 2]); S.otter.setTexture(S.ok[Math.floor(time / 600) % 2]);
  }
  function ambient(K) { var S = K.S, t = tm(S.t); if (S.night > 0.35) S.wash.setTint(0x1c1c50).setAlpha(0.46 * S.night).setBlendMode(0); else if (win(t, 0.20, 0.36)) S.wash.setTint(0xffc8a8).setAlpha(0.14).setBlendMode(0); else if (win(t, 0.66, 0.80)) S.wash.setTint(0xf07060).setAlpha(0.18).setBlendMode(0); else S.wash.setTint(0xfff4e8).setAlpha(0.02).setBlendMode(0); }
})();
