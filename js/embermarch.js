/* Griffinwood Village - js/embermarch.js  (v53)  Embermarch, 1: the golden grasslands
 * The dragons' country. You only get here on Mother Moss (js/smudge.js). Grass to every horizon; the hills are dragons, asleep, with grass
 * grown over them. The Thimblings, who are about as tall as Smudge's knee, look after them: they comb the grass and keep breakfast warm.
 * The puzzle: Smudge is too shy to say hello to the three other baby dragons, so you go first.
 *   Cinder will only be friends with somebody who can catch her: tap her four times (flag cinder)
 *   Pudding is asleep: blow the dandelion clock beside him, and the fluff tickles him awake (flag pudding)
 *   Tumble has lost his big round seed: find it, and give it back (flag tumble)
 * With all three (egg his-own-size, flag friends) they play, and show you the way in under Old Hummock's wing (room march-hill).
 * Eggs here: leaning-hill, hill-turns-over, a-comb-over, his-own-size. Rooms (js/interior-march.js): march-scale, march-kitchen, march-hill.
 * Creatures (Bestiary 'march'): brass-cricket, hay-vole, kettle-lark.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm;
  var COLS = 30, ROWS = 22, OX = 194000, HORIZON = -190;
  var ROAD = [[8.6, 14.8], [10.8, 14.2], [13.6, 14.2], [18.0, 14.6], [22.6, 12.4], [26.4, 8.6]];
  var PATHS = [ROAD, [[13.6, 14.2], [15.0, 9.4], [15.6, 6.2]], [[13.6, 14.2], [14.6, 17.6], [15.3, 19.6]], [[18.0, 14.6], [20.8, 18.0]], [[10.8, 14.2], [8.8, 10.8]]];
  var L = {
    moss: [8.4, 14.0], bag: [10.0, 13.6], hills: [[6.6, 8.4], [22.6, 3.2], [26.0, 15.6]], scale: [15.8, 5.2], kitchen: [15.6, 20.4], cake: [22.0, 19.2], dand: [8.0, 20.2], pudding: [9.4, 21.0], post: [27.6, 5.4], sign: [27.6, 9.4],
    cinder: [[17.4, 10.6], [21.6, 9.6], [14.6, 11.4], [19.4, 12.2]], tumble: [24.4, 20.4], seed: [11.4, 5.4], ring: [17.0, 13.8], comb: [27.4, 17.6],
    walk: [[[13.0, 9.0], [16.4, 8.4]], [[19.4, 21.8], [22.0, 21.6]], [[11.6, 12.4], [13.0, 10.8]]], cricket: [12.0, 17.0], vole: [[18.6, 7.2], [21.6, 7.8]], lark: [18.4, 17.6], shy: [[7.0, 14.0], [7.6, 15.4], [9.8, 15.4], [12.0, 15.0]]
  };
  function has(k) { return !!(GW.March && GW.March.has(k)); }
  function set(k) { return !!(GW.March && GW.March.set(k)); }
  function inHouse(gx, gy, p) { p = p || 0; return [[L.scale, 1.3], [L.kitchen, 1.6], [L.cake, 1.3]].some(function (q) { return Math.hypot(gx - q[0][0], gy - q[0][1]) < q[1] + p; }) || L.hills.some(function (h) { return Math.abs((gx - gy) - (h[0] - h[1])) < 6.6 + p && (gx + gy) < h[0] + h[1] + 0.3 + p && (gx + gy) > h[0] + h[1] - 3 - p; }); }

  var EB = GW.Embermarch = RT.kit({
    name: 'Embermarch', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'mg', amb: 'north', snow: 0.5, rumour: 'march-hills',
    BOUNDS: { x: OX - 860, y: -460, w: 2000, h: 1420 },
    title: 'Embermarch', role: 'The golden grasslands', blurb: 'Grass as far as you can see, and wind going through it. The hills are breathing.',
    start: { hills: [24.6, 9.6], sky: [11.0, 14.4], sea: [11.0, 14.4], east: [11.0, 14.4], west: [11.0, 14.4] }, tints: { winter: 0xf0eef6, autumn: 0xffe0a8 },
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function () { try { GW.Creatures.mossHome(); } catch (e) { /* optional */ } set('awake'); set('flown'); }, onLeave: function () { }
  });
  EB.layout = L; EB.inHouse = inHouse; EB.inWater = function () { return false; };

  var SKY = [0x7ab4e4, 0x9ac8ec, 0xbcdcf0, 0xe0e8e4, 0xfbe4c0, 0xffdca0], G = [0xa87e2c, 0xc0942f, 0xd4a83c, 0xe2ba50, 0xeecb68, 0xf8de8c];
  function ground(K, u, v, px, py) {
    var IA = K.IA, X = (u - v) * 32, Y = (u + v) * 16, h = IA.h2(px, py), f, c;
    if (Y < HORIZON) { var q = Math.max(0, Math.min(4.99, (Y + 470) / (HORIZON + 470) * 5)), n = Math.floor(q); c = IA.mix(SKY[n], SKY[n + 1], q - n); f = IA.fbm(X * 0.006 + 4, Y * 0.024); if (f > 0.6) c = IA.mix(c, 0xffffff, Math.min(0.75, (f - 0.6) * 7)); return [c, 2]; }
    var far = Math.max(0, Math.min(1, (Y - HORIZON) / 240)); f = IA.fbm(u * 0.42 + 6, v * 0.42 + 2);
    var wave = Math.sin((X * 0.018 + Y * 0.05) / (0.35 + far * 0.65) + f * 7), k = 2.4 + (f - 0.5) * 3.4 + wave * 0.9; if (h < 0.07) k += 1.2; else if (h > 0.93) k -= 1.1; if ((px + py * 2) % 5 === 0) k += 0.35;
    if (far < 1) k = k * far + 4.2 * (1 - far);
    if (far >= 1) { var pd = 9; for (var i = 0; i < PATHS.length; i++) pd = Math.min(pd, K.segDist(u, v, PATHS[i])); var rr = Math.hypot(u - L.ring[0], v - L.ring[1]); if (pd < 0.34 + (f - 0.5) * 0.3 || rr < 2.0 + (f - 0.5) * 0.5) return [[0xf6e2a4, 0xf0d890, 0xfaeab8][(px * 2 + py) % 3], 1]; }
    c = G[Math.max(0, Math.min(5, Math.round(k)))]; if (IA.fbm(u * 0.7 + 30, v * 0.7) > 0.68) c = IA.mix(c, 0x8a9a48, 0.45); if (far > 0.6 && h < 0.012) c = [0xe85a5a, 0xfff6e0, 0x7ab0e8][px % 3]; return [c, 0];
  }

  // ------------------------------------------------------------------ what they say
  var N = {};
  EB.say = function (id) {
    var n = N[id] = (N[id] == null ? -1 : N[id]) + 1, T = {
      nib: ['"Combing! It has to be done, or it knots. That one\'s Duvet. I\'ve been doing Duvet since I was a lad. I\'ve nearly got to the shoulder."', '"We start at the tail and work up. By the time you\'ve finished, the tail wants doing."', '"They only lay down for a minute. That\'s what they said. My gran was there. \'Just a minute,\' they said. So we\'re keeping it all nice."'],
      tansy: ['"One pancake, fresh every morning, just in case one of them wakes up peckish. Forty years I\'ve been at it, and my mum before me."', '"Nobody\'s woken up yet. But you\'d feel dreadful, wouldn\'t you? If they did, and there was nothing in."', '"We eat it ourselves, by teatime. It takes all of us."'],
      fenn: ['"I keep the lookout. I look out for dragons. It\'s easy work, I can see three from here."', '"See the steam? That\'s the red mountains. It\'s where they were all going, when they lay down. The rest got there. The road\'s shut till the kettles boil."', '"You came on MOTHER MOSS? THE Mother Moss? She\'s in a song. I didn\'t know she was allowed out of it."'],
      button: ['"Come in, come in, mind your knees. I\'ve made tea. It\'s in the thimble."', '"They didn\'t leave because anything was wrong, dear. They just kept growing. You can\'t swish a tail that size in a small country without somebody losing a church."', '"All but one. She could tuck herself in small. She said somebody ought to stay behind and mind the garden."']
    }[id];
    return T ? T[n % T.length] : '';
  };
  function where(id, t) { t = tm(t); if (GW.DragonArt && ['smudge', 'cinder', 'pudding', 'tumble'].indexOf(id) >= 0) return has('friends') && (t < 0.24 || t > 0.76) ? 'march-hill' : 'map'; return id === 'tansy' ? (win(t, 0.30, 0.62) ? 'map' : 'march-kitchen') : id === 'button' ? 'march-scale' : 'map'; }
  EB.where = where;
  function list() { var S = EB._state(), out = [{ id: 'moss', name: 'Mother Moss', role: 'Smudge\u2019s mother', activity: 'Having a sit down, with her knitting' }], T = GW.DragonArt.THIM; ['nib', 'tansy', 'fenn'].forEach(function (id) { if (where(id, S.t) === 'map') out.push({ id: id, name: T[id].name, role: T[id].role, activity: { nib: 'Combing a hill', tansy: 'Keeping breakfast warm', fenn: 'Looking out' }[id] }); }); return out; }

  function build(K) {
    var S = K.S, D = GW.DragonArt, C = GW.Creatures, sc = S.scene, i, p;
    var MT = D.mountains(), mw = MT.c.width * 2; K.putAt('mount', MT, OX + 140, HORIZON + 6, -1050); K.putAt('mount', MT, OX + 140 - mw, HORIZON + 6, -1050).setFlipX(true); K.putAt('mount', MT, OX + 140 + mw, HORIZON + 6, -1050).setFlipX(true); S.steam = [0, 1, 2, 3, 4, 5].map(function (j) { return { im: K.reg(sc.add.image(0, 0, K.tex('mg-steam', D.steam().c)).setScale(2).setDepth(-1049)), x: OX - 520 + j * 260, u: j / 6 }; });
    K.zone('mountains', OX + 140, HORIZON - 60, 1500, 120, { label: 'The red mountains', pri: 1, lines: ['Red mountains, a long way off, with steam going up from them as if somebody had left a great many kettles on.', 'It is where they were all going. You can feel the warm on your face from here, if you shut your eyes.'] });
    // the hills
    S.hills = L.hills.map(function (h, j) {
      var A = D.hill(j), q = K.iso(h[0], h[1]), im = K.put('hill' + j, A, h[0], h[1]), o = { im: im, j: j, x: q.x, y: q.y, nose: A.nose, flip: false, turn: 0, wait: 16000 + j * 9000, zz: 0 };
      o.zone = K.zone('hill' + j, q.x, q.y - A.top * 1.1, A.c.width * 1.7, A.top * 2.0, { label: j === 0 ? 'A warm hill' : 'A hill, breathing', pri: 2, act: function (z) { hill(K, z, o); } }); return o;
    });
    p = K.iso(L.hills[0][0], L.hills[0][1]); S.door = K.putAt('hollow', D.hollow(), p.x + 12, p.y + 8, K.depth(L.hills[0][0], L.hills[0][1]) + 3); S.doorGlow = K.glow(p.x + 12, p.y - 14, 110, 80, '255,190,110');
    S.doorZ = K.zone('door-hill', p.x + 12, p.y - 26, 80, 76, { label: 'The way in, under a wing', pri: 6, act: function (z) { K.goIn('march-hill', z, 'You duck under the edge of an enormous wing. It is like going into a tent that loves you.'); } });
    // the two houses, breakfast, the lookout
    var H = D.scale(), hp = K.iso(L.scale[0], L.scale[1]); K.put('scale', H, L.scale[0], L.scale[1]); S.gl = [K.glow(hp.x, hp.y - 80, 170, 120, '255,220,130')]; S.smk = [[hp.x + H.smoke.dx * 2, hp.y + H.smoke.dy * 2]];
    K.zone('door-scale', hp.x, hp.y - 26, 56, 62, { label: 'A very small front door', pri: 6, act: function (z) { K.goIn('march-scale', z, 'You knock with one finger. "It\'s open! Mind your everything!"'); } });
    K.zone('scale', hp.x, hp.y - 100, 170, 150, { label: 'A dragon\u2019s scale, with windows', pri: 3, lines: ['One dropped dragon scale, stood on its edge, with a door in it. It keeps the rain off, and glows a bit in the evenings.', 'There is a doormat. It says WIPE YOUR FOOT. They have assumed you will only fit one in.'] });
    var T = D.kitchen(), tp = K.iso(L.kitchen[0], L.kitchen[1]); K.put('kitchen', T, L.kitchen[0], L.kitchen[1]); S.gl.push(K.glow(tp.x, tp.y - 80, 190, 120, '255,200,120')); S.smk.push([tp.x + T.spout.dx * 2, tp.y + T.spout.dy * 2]);
    K.zone('door-kitchen', tp.x, tp.y - 26, 60, 64, { label: 'The breakfast kitchen', pri: 6, act: function (z) { K.goIn('march-kitchen', z, 'The door is in the side of a teapot. Inside, something enormous is being flipped.'); } });
    K.zone('kitchen', tp.x, tp.y - 96, 180, 140, { label: 'Somebody\u2019s teapot', pri: 3, lines: ['A copper teapot, dragon size, lying where it was put down. The Thimblings have moved in. When the kettle\'s on, the whole house whistles.'] });
    var cp = K.iso(L.cake[0], L.cake[1]); K.put('cake', D.pancake(), L.cake[0], L.cake[1]); K.zone('cake', cp.x, cp.y - 34, 220, 80, { label: 'Breakfast, just in case', pri: 4, act: function (z) { K.zsay(z, K.cyc(['A pancake as big as a pond, with a pat of butter the size of a mattress. There is a ladder up the side, for the syrup.', 'A little flag in the butter says GOOD MORNING. It looks as if it has been said every day for a very long time.'], z)); } });
    var pp = K.iso(L.post[0], L.post[1]); K.put('post', D.post(), L.post[0], L.post[1]); K.zone('post', pp.x, pp.y - 70, 90, 90, { label: 'The lookout', pri: 3, act: function (z) { K.zsay(z, K.cyc(['You put your eye to the spyglass. Red mountains. Steam. And on the very highest terrace, something the size of a cathedral stretches, turns round three times, and lies down again.', 'A notice: "DRAGONS SEEN TODAY: 3. DRAGONS SEEN YESTERDAY: 3."'], z)); } });
    var sp = K.iso(L.sign[0], L.sign[1]); K.put('sign', D.sign(), L.sign[0], L.sign[1]); K.zone('sign', sp.x, sp.y - 46, 110, 80, { label: 'The road to the red mountains', pri: 5, act: function (z) { if (has('road')) { K.zsay(z, 'Up you go, into the red. Four small dragons go with you, and one of them is carrying a seed.'); RT.hopTo('Embermarch', 'Lanternfall', 'Embermarch>Lanternfall', 'south'); return; } K.zsay(z, 'THE RED MOUNTAINS. ROAD SHUT UNTIL THE KETTLES BOIL. Underneath, in smaller writing: "NOT LONG NOW." There is a small kettle next to it, on the end of a pipe. It is not boiling.'); } });
    // v54: the pipe that brings the hot water down, and forty years of what Nib combs out
    var LA = GW.LanternArt; if (LA) {
      S.pipeK = [K.tex('mg-pipe1', LA.pipe(true).c), K.tex('mg-pipe0', LA.pipe(false).c)]; S.pipe = K.putAt('pipe1', LA.pipe(true), sp.x - 190, sp.y + 42, K.depth(L.sign[0], L.sign[1]) + 30); S.kettle = K.putAt('kettle', LA.kettle(), sp.x - 110, sp.y + 46, K.depth(L.sign[0], L.sign[1]) + 32);
      K.zone('pipe', sp.x - 160, sp.y + 24, 150, 70, { label: 'A pipe, with something in it', pri: 6, act: function (z) {
        if (has('road')) { K.zsay(z, K.cyc(['A trickle comes out, and the little kettle goes "pheeep". Every time. It is very pleased with itself.', 'Cold water, all the way from the mountains. It is supposed to be hot.'], z)); return; }
        if (!has('friends')) { K.zsay(z, 'A copper pipe, coming down from the mountains. Something is stuck in the end of it. It would take more than one of you. It would take about six, and some of them small enough to get behind.'); return; }
        S.puN = (S.puN || 0) + 1; K.sfx('door'); if (S.puN < 3) { K.zsay(z, ['You pull. It is grass. It is a great DEAL of grass. Nib has gone very quiet. "Ah," says Nib. "I did wonder where all the combings went."', 'Everybody pulls. Another yard of it comes out, and another. "Forty years," says Nib. "I just popped it down the hole."'][S.puN - 1]); return; }
        set('road'); K.egg('combed-grass'); K.zsay(z, 'It comes out all at once, like a very long yellow cat, and everybody sits down. There is a gurgle. There is a trickle. And the little kettle on the signpost gives one small, brave whistle. The road is open.');
      } }); }
    // the great comb and its crew
    var bp = K.iso(L.comb[0], L.comb[1]); S.comb = K.put('comb', D.comb(), L.comb[0], L.comb[1], K.depth(L.comb[0], L.comb[1]) + 4); S.combAt = bp;
    K.zone('comb', bp.x, bp.y - 34, 150, 60, { label: 'A comb. A big one', pri: 5, act: function (z) { S.coN = (S.coN || 0) + 1; if (S.coN % 3 === 0) { K.egg('a-comb-over'); K.zsay(z, 'You take one end, Nib takes the other, and together you do one long stroke, right along the hill. Every blade of grass lies down, smooth and gold. Far underneath you, something purrs. "He LIKES you," says Nib. "He\'s never done that for me."'); } else K.zsay(z, ['A comb as long as a cart. It takes four of them to lift it, and they sing while they do it.', '"Want a go?" says Nib. "Everybody wants a go."'][(S.coN % 3) - 1]); } });
    function thim(id, at, extra) { var o = K.creature('th-' + id, { frames: { idle: [D.thim(id, 'idle', 0), D.thim(id, 'idle', 1)], walk: [D.thim(id, 'walk', 0), D.thim(id, 'walk', 1)], wave: [D.thim(id, 'wave', 0), D.thim(id, 'wave', 1)] } }, at[0], at[1]); o.id = id; o.zh = 24; K.place(o, at[0], at[1]); o.zone = K.zone('th-' + id, 0, 0, 52, 60, Object.assign({ pri: 7 }, extra)); K.place(o, at[0], at[1]); return o; }
    S.thims = [['nib', [28.8, 17.4]], ['tansy', [18.4, 21.4]], ['fenn', [26.4, 7.2]]].map(function (q) { var t = D.THIM[q[0]]; return thim(q[0], q[1], { label: t.name, act: function (z) { S.wv = S.wv || {}; S.wv[q[0]] = 1500; K.info(q[0], t.name, t.role, ''); K.zsay(z, EB.say(q[0])); } }); });
    S.crew = ['h1', 'h2', 'h3'].map(function (id, j) { var o = thim(id, L.walk[j][0], { label: 'A Thimbling, busy', act: function (z) { K.zsay(z, K.cyc([['"Can\'t stop! Pillow to plump!" It is a haystack. She plumps it.', '"Left a bit," he says, to a hill.', '"Are you a dragon? No? Oh. You\'re ever so big, though. Well done."'][j], ['"Shh," she says, and points at a hill, and beams.', '"I\'m off to turn the page," he says. "One of them fell asleep reading."', '"We\'re about as tall as a knee. It\'s a good height. You meet a lot of knees."'][j]], z)); } }); o.wait = 1200 + j * 1500; return o; });
    // Mother Moss, sitting this one out, and her bag
    S.moss = K.creature('moss', { frames: { idle: [0, 1].map(C.mossFrame), wave: [6, 7].map(C.mossFrame) } }, L.moss[0], L.moss[1]); K.place(S.moss, L.moss[0], L.moss[1]); p = K.iso(L.moss[0], L.moss[1]);
    K.zone('moss', p.x, p.y - 44, 74, 92, { label: 'Mother Moss \u00b7 home, when you like', pri: 8, act: function () { S.mw = 1600; GW.SmudgeDay.ask('Home for supper?', has('friends') ? '"Look at him," says Mother Moss. "He hasn\'t stopped laughing. We can come back whenever you like."' : ['"He\'s hiding behind me, isn\'t he," says Mother Moss. "He\'s never met anyone his own size. You go first, dear. Show him how it\'s done."', '"I don\'t mind waiting. I\'ve brought my knitting."'][(S.moN = (S.moN == null ? -1 : S.moN) + 1) % 2], 'Fly home', function () { GW.SmudgeDay.home(); }); } });
    p = K.iso(L.bag[0], L.bag[1]); K.put('bag', D.bag(), L.bag[0], L.bag[1]); K.zone('bag', p.x, p.y - 24, 66, 54, { label: 'Her traveling bag', pri: 6, lines: ['Sandwiches. Wool. A trowel, on top. More sandwiches. A small wooden dragon with the paint loved off it, wrapped in a hanky.', 'Right at the bottom is a very old map. It shows this place, and one small arrow, and in careful young handwriting: "HOME (THE OTHER ONE)."'] });
    // the four small dragons
    function young(id, at, act) { var o = K.creature('y-' + id, { frames: { idle: [2], sleep: [0, 1], stretch: [3], puff: [4], walk: [2, 5], laugh: [6] } }, at[0], at[1]); return o; }
    void young; S.young = {};
    [['smudge', L.shy[0]], ['cinder', L.cinder[0]], ['pudding', L.pudding], ['tumble', L.tumble]].forEach(function (q) {
      var F = {}; [['sleep', [0, 1]], ['idle', [2]], ['stretch', [3]], ['puff', [4]], ['walk', [2, 5]], ['laugh', [6]]].forEach(function (s) { F[s[0]] = s[1].map(function (f) { return C.dragonling(q[0], f); }); });
      var at = has('friends') ? ringAt(['smudge', 'cinder', 'pudding', 'tumble'].indexOf(q[0]) / 4) : has(q[0]) ? friendAt(q[0]) : q[1], o = K.creature('y-' + q[0], { frames: F }, at[0], at[1]); o.id = q[0]; o.pose = 'idle'; o.hold = 0; o.to = null; o.zh = 24; o.zone = K.zone('y-' + q[0], 0, 0, 84, 62, { label: { smudge: 'Smudge', cinder: 'A small red dragon', pudding: 'A small yellow dragon, asleep', tumble: 'A small blue dragon' }[q[0]], pri: 8, act: function (z) { small(K, z, o); } }); K.place(o, at[0], at[1]); S.young[q[0]] = o;
    });
    S.caught = 0; S.play = has('friends') ? 1 : 0; S.ang = 0;
    p = K.iso(L.dand[0], L.dand[1]); S.dandKeys = [K.tex('mg-dand0', D.dandelion(false).c), K.tex('mg-dand1', D.dandelion(true).c)]; S.dand = K.put('dand-a', D.dandelion(false), L.dand[0], L.dand[1]); S.fluff = []; for (i = 0; i < 16; i++) S.fluff.push({ im: K.reg(sc.add.image(p.x, p.y, K.tex('mg-fluff', D.fluff().c)).setScale(2).setDepth(640000).setAlpha(0)), u: 2 }); S.dandAt = p;
    K.zone('dand', p.x + 6, p.y - 176, 110, 120, { label: 'A dandelion clock', pri: 5, act: function (z) { blow(K, z); } });
    p = K.iso(L.seed[0], L.seed[1]); S.seed = K.put('seed', D.seed(), L.seed[0], L.seed[1]); S.seedGl = K.glow(p.x, p.y - 20, 66, 50, '255,236,170'); S.seedZ = K.zone('seed', p.x, p.y - 20, 62, 62, { label: 'Something big and round', pri: 6, act: function (z) { S.carry = true; K.sfx('pop'); K.zsay(z, 'A poppy seed, as big as a football, very round, slightly chewed. Somebody must be missing this. You tuck it under your arm.'); } }); S.seedAt = p;
    // creatures
    S.cricket = K.creature('cricket', { frames: { idle: [D.cricket(0), D.cricket(1)] } }, L.cricket[0], L.cricket[1]); K.place(S.cricket, L.cricket[0], L.cricket[1]); p = K.iso(L.cricket[0], L.cricket[1]); K.zone('cricket', p.x, p.y - 12, 54, 46, { label: 'A brass-coloured cricket', pri: 9, act: function (z) { K.sight('brass-cricket'); K.zsay(z, 'A brass cricket. It chirps exactly once a second. The Thimblings set their clocks by it. It has never been told, in case it gets nervous.'); } });
    S.vole = K.creature('vole', { frames: { idle: [D.vole(0), D.vole(1)] } }, L.vole[0][0], L.vole[0][1]); S.vole.zh = 20; S.vole.zone = K.zone('vole', 0, 0, 62, 54, { label: 'A very small house, walking', pri: 9, act: function (z) { K.sight('hay-vole'); K.zsay(z, 'A hay vole, moving house. The house comes too. It has a chimney. It stops, thinks about the view, and goes on a bit further.'); } }); K.place(S.vole, L.vole[0][0], L.vole[0][1]);
    S.lark = K.creature('lark', { frames: { idle: [D.lark(0), D.lark(1)] } }, L.lark[0], L.lark[1]); K.place(S.lark, L.lark[0], L.lark[1]); p = K.iso(L.lark[0], L.lark[1]); K.zone('lark', p.x, p.y - 14, 50, 46, { label: 'A bird, whistling', pri: 9, act: function (z) { K.sight('kettle-lark'); K.zsay(z, 'A kettle lark. It starts low, and gets higher, and higher, and just when somebody shouts "ALL RIGHT, I\'M COMING," it stops, delighted.'); } });
    // long grass, and the wind
    for (i = 0; i < 190; i++) { var gx = -2 + K.IA.h2(i, 71) * 34, gy = -2 + K.IA.h2(i, 73) * 27; if (inHouse(gx, gy, 0.5) || PATHS.some(function (q) { return K.segDist(gx, gy, q) < 0.9; }) || Math.hypot(gx - L.ring[0], gy - L.ring[1]) < 2.8 || [L.moss, L.bag, L.pudding, L.tumble, L.seed, L.dand, L.sign, L.cricket, L.lark, L.comb].concat(L.cinder, L.shy).some(function (q) { return Math.hypot(gx - q[0], gy - q[1]) < 1.3; })) continue; var tk = K.put('tuft' + (i % 3), D.tuft(i % 3), gx, gy); tk.ph = gx * 0.5 + gy * 0.3; S.leafy.push(tk); }
    L.hills.forEach(function (h, j) { for (var b = -4; b <= 4; b++) { if (!j && (b === 0 || b === 1)) continue; var tb = K.put('tuft' + ((b + 9) % 3), D.tuft((b + 9) % 3), h[0] + 0.35 + b * 0.68, h[1] + 0.35 - b * 0.68); tb.ph = b; S.leafy.push(tb); } });
    S.tufts = S.leafy.slice(); var gk = K.IA.cnv(26, 1); K.IA.R(gk.g, 0, 0, 26, 1, 0xfff6cc); K.IA.R(gk.g, 6, 0, 12, 1, 0xffffff); var key = K.tex('mg-gust', gk.c); S.gusts = []; for (i = 0; i < 26; i++) S.gusts.push({ im: K.reg(sc.add.image(0, 0, key).setScale(2).setDepth(-1040)), x: K.IA.h2(i, 5) * 2000, y: -120 + K.IA.h2(i, 6) * 1040, v: 0.09 + K.IA.h2(i, 7) * 0.09 });
    S.held = K.reg(sc.add.image(0, 0, K.tex('mg-held', D.seed().c)).setScale(2).setDepth(K.DEPTH.tag - 8).setVisible(false));
  }

  function hill(K, z, o) {
    var S = K.S;
    if (o.turn > 0) { K.egg('hill-turns-over'); K.zsay(z, 'The whole hill lifts, sighs, and turns over, pulling a field up round its ears. Eleven Thimblings run round to the other side with a pillow. They have obviously practiced.'); return; }
    S.hlN = (S.hlN || 0) + 1; o.n = (o.n || 0) + 1;
    if (o.n === 3) { K.egg('leaning-hill'); K.zsay(z, 'You lean on the hill, just to rest. It is warm all the way through, and going very slowly up and down. After a while, so are you. The hill leans back a little.'); return; }
    K.zsay(z, [['A hill. It\'s breathing.', 'This one is ' + GW.DragonArt.HILLS[o.j].name + '. It goes up. You wait. It goes down. There are poppies on it, and birds, and it is snoring.'][(o.n - 1) % 2], 'If you look at it one way, it is a hill with some stones along the top. If you look at it the other way, it has a face, and it is smiling.'][o.n % 3 === 0 ? 1 : 0]);
  }
  function friendAt(id) { var i = ['cinder', 'pudding', 'tumble'].indexOf(id), a = [3.7, 0.6, 5.3][i]; return [L.ring[0] + Math.cos(a) * 1.7, L.ring[1] + Math.sin(a) * 1.7]; }
  function ringAt(u) { var a = u * 6.283; return [L.ring[0] + Math.cos(a) * 1.75, L.ring[1] + Math.sin(a) * 1.75]; }
  function befriend(K, id) {
    var S = K.S, o = S.young[id]; if (!set(id)) return; o.to = friendAt(id); K.sfx('egg'); var n = GW.March.friends(), sm = S.young.smudge; sm.to = L.shy[n];
    if (n === 3) root.setTimeout(function () { if (!EB.active() || !set('friends')) return; S.play = 1; S.young.smudge.to = null; K.egg('his-own-size'); RT.card('Somebody his own size', 'Smudge says hello. It comes out as a smoke ring. Three more come back.'); }, 4200);
  }
  function blow(K, z) {
    var S = K.S; if (S.blown > 0) { K.zsay(z, 'It is growing back already. It is that sort of place.'); return; } S.blown = 14000; S.fluff.forEach(function (f, i) { f.u = -i * 0.05; }); K.sfx('pop');
    if (!has('pudding')) { K.zsay(z, 'You take the deepest breath you can, and blow. Hundreds of bits of fluff go sailing off over the grass, and one of them lands, very gently, on the end of a small yellow nose.'); root.setTimeout(function () { if (!EB.active()) return; var o = S.young.pudding; o.pose = 'stretch'; o.hold = 1500; root.setTimeout(function () { if (EB.active()) { o.pose = 'puff'; o.hold = 1400; var p = K.iso(o.gx, o.gy); K.say(p.x, p.y - 60, '"AAAAH-TCHOO." A smoke ring the size of a cartwheel. Pudding looks round to see who did that. Then he sees you, and is delighted.'); befriend(K, 'pudding'); } }, 1500); }, 2600); return; }
    K.zsay(z, 'You blow. It takes four goes. That makes it four o\'clock, or possibly Thursday.');
  }
  function small(K, z, o) {
    var S = K.S, id = o.id; o.hold = 1300;
    if (S.play) { o.pose = 'laugh'; K.zsay(z, K.cyc({ smudge: ['Smudge goes past, being chased.', 'Smudge goes past again, chasing.'], cinder: ['"Can\'t catch me!" says Cinder. It is mostly true.', 'Cinder has invented a game. The rules are: Cinder wins.'], pudding: ['Pudding is playing too. He has chosen to be the finishing post.', 'Pudding jogs by. He waves. He has to stop to do it.'], tumble: ['Tumble has rolled the whole way round. He would like you to know it was on purpose.', 'Tumble is upside down. He seems fine with it.'] }[id], z)); return; }
    if (id === 'smudge') { K.zsay(z, [['Smudge is behind his mother. He would like it known that he is not hiding. He is standing here.', 'One eye comes round the edge of an apron. It looks at the other small dragons. It goes back again.'], ['Smudge has come out as far as the end of his own tail.', 'He is practicing. "Hello," he breathes, to a poppy. It goes quite well.'], ['He is nearly there. He has sat down in the open, where anybody could see him, and is pretending it was an accident.', '"What if they do not like smoke rings," says Smudge\'s whole face.'], ['He takes a big breath.']][Math.min(3, GW.March.friends())][(S.syN = (S.syN == null ? -1 : S.syN) + 1) % (GW.March.friends() > 2 ? 1 : 2)]); return; }
    if (has(id)) { o.pose = 'laugh'; K.zsay(z, { cinder: 'Cinder is waiting for the others, at great speed, in a small circle.', pudding: 'Pudding is sitting next to you. That is what he does. He is very good at it.', tumble: 'Tumble shows you his seed. He shows you the other side of it, too.' }[id]); return; }
    if (id === 'cinder') {
      if (o.to) { K.zsay(z, '"HA!" says a red blur.'); return; } S.caught++; if (S.caught >= 4) { o.pose = 'laugh'; K.zsay(z, 'Got her! Cinder is so surprised that she sits down. Nobody has ever caught her before. She looks at you with enormous respect. "AGAIN," she says.'); befriend(K, 'cinder'); return; }
      o.to = L.cinder[S.caught % 4]; o.fast = true; K.sfx('pop'); K.zsay(z, ['"Can\'t catch me!" She is gone before you have finished reaching.', 'Nearly! There is a singed place in the grass where she was.', 'So close. She is laughing too much to run straight.'][S.caught - 1]); return;
    }
    if (id === 'pudding') { K.zsay(z, K.cyc(['A small yellow dragon, fast asleep. You say hello. You say it louder. He smiles, and goes on sleeping. It would take something ticklish.', 'His nose twitches whenever the wind goes past the big dandelion.'], z)); return; }
    if (S.carry) { S.carry = false; o.pose = 'laugh'; o.hold = 2600; K.zsay(z, 'You hold out the seed. Tumble goes completely round. When he comes the right way up, he is hugging it. He offers you a go. You have a go. It really is very round.'); befriend(K, 'tumble'); return; }
    K.zsay(z, K.cyc(['A small blue dragon is looking under a leaf. He looks under it again. He has lost something. He shows you with his arms: big. And then again: ROUND.', 'Tumble points up past the first hill, and makes a rolling motion, and looks at you with his whole face.'], z));
  }

  function tick(K, dt, time) {
    if (K.S.pipe) K.S.pipe.setTexture(K.S.pipeK[has('road') ? 1 : 0]);
    var S = K.S, D = GW.DragonArt, cam = sc0(K), v = cam && cam.worldView, fr = has('friends');
    // the hills breathe, and now and then one of them turns over
    S.hills.forEach(function (o, j) {
      var b = Math.sin(time * 0.0009 + j * 1.9); if (j && o.turn <= 0) { o.wait -= dt; if (o.wait <= 0) { o.turn = 5200; o.wait = 34000 + j * 7000; K.sfx('door'); } }
      if (o.turn > 0) { o.turn -= dt; var q = o.turn / 5200; if (q < 0.5 && !o.half) { o.half = true; o.flip = !o.flip; o.im.setFlipX(o.flip); } if (o.turn <= 0) o.half = false; o.im.setScale(2, 2 * (1 + Math.sin(q * Math.PI) * 0.13)).setPosition(o.x + Math.round(Math.sin(time * 0.02) * 2), o.y); } else o.im.setScale(2, 2 * (1 + 0.014 * b)).setPosition(o.x, o.y);
      o.zz -= dt; if (o.zz <= 0) { o.zz = 3300 + j * 600; K.puff(o.x + (o.flip ? -1 : 1) * o.nose[0] * 2, o.y + o.nose[1] * 2 - 14, 'z', '#fff6dc'); }
    });
    S.door.setVisible(fr); S.doorZ.off = !fr; S.doorGlow.setAlpha(fr ? 0.4 + 0.1 * Math.sin(time * 0.002) : 0);
    S.steam.forEach(function (s, j) { s.u = (s.u + dt * 0.00005) % 1; s.im.setPosition(s.x + Math.sin(s.u * 5 + j) * 12, HORIZON - 40 - (j * 37) % 60 - s.u * 130).setScale(2 + s.u * 3).setAlpha(0.6 * Math.sin(s.u * Math.PI)); });
    S.gusts.forEach(function (g) { g.x = (g.x + dt * g.v) % 2060; g.im.setPosition(OX - 890 + g.x, g.y + Math.sin(g.x * 0.01) * 8).setAlpha(0.42 * Math.max(0, Math.sin(g.x * 0.006 + g.y))); });
    var wt = time * 0.0014; S.tufts.forEach(function (o) { o.setAngle(Math.sin(wt + o.ph) * 5 + 2); });
    // the Thimblings
    S.thims.forEach(function (o, j) { var here = where(o.id, S.t) === 'map', w = S.wv && S.wv[o.id] > 0; if (w) S.wv[o.id] -= dt; o.img.setVisible(here).setTexture(w ? o.keys.wave[Math.floor(time / 180) % 2] : o.keys.idle[Math.floor(time / 700 + j) % 2]); o.zone.off = !here; });
    S.crew.forEach(function (o, j) { K.walkBetween(o, L.walk[j], dt, 0.0010, 3000 + j * 900); K.place(o, o.gx, o.gy); o.img.setTexture(o.moving ? o.keys.walk[Math.floor(time / 160) % 2] : o.keys.idle[Math.floor(time / 800 + j) % 2]); });
    S.comb.setPosition(S.combAt.x + Math.round(Math.sin(time * 0.0011) * 14), S.combAt.y - Math.round(Math.max(0, Math.cos(time * 0.0011)) * 5));
    if (S.mw > 0) S.mw -= dt; S.moss.img.setTexture(S.mw > 0 ? S.moss.keys.wave[Math.floor(time / 260) % 2] : S.moss.keys.idle[Math.floor(time / 900) % 6 === 4 ? 1 : 0]);
    // the small dragons
    if (S.play) S.ang = (S.ang + dt * 0.00013) % 1;
    ['smudge', 'cinder', 'pudding', 'tumble'].forEach(function (id, j) {
      var o = S.young[id], f, moving = false, to = S.play ? ringAt((S.ang * (Math.floor(time / 21000) % 2 ? 1 : 1) + j / 4) % 1) : o.to; if (o.hold > 0) o.hold -= dt;
      if (to && (S.play || o.hold <= 0)) { var dx = to[0] - o.gx, dy = to[1] - o.gy, d = Math.hypot(dx, dy), st = dt * (S.play ? 0.0026 : o.fast ? 0.0075 : 0.0022); if (d > 0.04) { moving = true; if (Math.abs(dx - dy) > 0.02) o.img.setFlipX(dx - dy > 0); st = Math.min(st, d); K.place(o, o.gx + dx / d * st, o.gy + dy / d * st); } else if (!S.play) { o.to = null; o.fast = false; } }
      if (id === 'pudding' && !has('pudding') && !(o.hold > 0 && (o.pose === 'stretch' || o.pose === 'puff'))) f = o.keys.sleep[Math.floor(time / 1100) % 2]; else if (o.hold > 0 && o.pose !== 'idle') f = o.keys[o.pose][0]; else { o.pose = 'idle'; f = moving ? o.keys.walk[Math.floor(time / 130 + j) % 2] : (Math.floor(time / 900) + j) % 9 === 4 ? o.keys.laugh[0] : o.keys.idle[0]; }
      var inb = where(id, S.t) !== 'map'; o.img.setVisible(!inb); o.zone.off = inb; o.img.setTexture(f); if (moving) o.img.y -= Math.floor(time / 130 + j) % 2 * 3; if (id === 'cinder' && !has('cinder') && !moving) o.img.y -= Math.abs(Math.sin(time * 0.007)) * 7; if (id === 'smudge' && !S.play && GW.March.friends() === 0) o.img.setDepth(K.depth(L.moss[0], L.moss[1]) - 1);
      o.zone.label = { smudge: 'Smudge', cinder: has('cinder') ? 'Cinder' : 'A small red dragon', pudding: has('pudding') ? 'Pudding' : 'A small yellow dragon, asleep', tumble: has('tumble') ? 'Tumble' : 'A small blue dragon' }[id];
    });
    if (S.blown > 0) S.blown -= dt; S.dand.setTexture(S.dandKeys[S.blown > 0 ? 1 : 0]); S.fluff.forEach(function (f, i) { if (f.u > 1) { f.im.setAlpha(0); return; } f.u += dt * 0.00028; var u = Math.max(0, f.u); f.im.setPosition(S.dandAt.x + 6 + u * (110 + (i * 37) % 160), S.dandAt.y - 176 + Math.sin(u * 5 + i) * 26 + u * (130 - (i * 23) % 120)).setAlpha(f.u < 0 ? 0 : Math.min(1, (1 - u) * 3)); });
    var gone = has('tumble') || S.carry; S.seed.setVisible(!gone); S.seedZ.off = !!gone; S.seedGl.setAlpha(gone ? 0 : 0.35 + 0.25 * Math.sin(time * 0.004)); S.held.setVisible(!!S.carry); if (S.carry) S.held.setPosition(v && v.width ? v.x + v.width / 2 : OX, (v && v.height ? v.y + v.height - 90 / (cam.zoom || 1) : 200) + Math.round(Math.sin(time * 0.004) * 4));
    K.walkBetween(S.vole, L.vole, dt, 0.0005, 4200); K.place(S.vole, S.vole.gx, S.vole.gy); S.vole.img.setTexture(S.vole.keys.idle[S.vole.moving ? Math.floor(time / 180) % 2 : 0]); S.cricket.img.setTexture(S.cricket.keys.idle[time % 1000 < 160 ? 1 : 0]); S.lark.img.setTexture(S.lark.keys.idle[Math.floor(time / 420) % 6 > 2 ? 1 : 0]);
    S.sk = (S.sk || 0) - dt; if (S.sk <= 0) { S.sk = 1500; S.smk.forEach(function (q) { K.puff(q[0], q[1], '\u25CF', '#f4f0f0'); }); }
    var lit = Math.max(S.night, S.dusk); S.gl.forEach(function (g, j) { g.setAlpha(lit * (0.6 + 0.08 * Math.sin(time * 0.003 + j))); });
  }
  function sc0(K) { return K.S.scene.cameras && K.S.scene.cameras.main; }
  function ambient(K) {
    var S = K.S, t = tm(S.t), am = win(t, 0.20, 0.36), pm = win(t, 0.66, 0.80);
    if (S.night > 0.35) S.wash.setTint(0x1c2458).setAlpha(0.44 * S.night).setBlendMode(0); else if (am) S.wash.setTint(0xffc898).setAlpha(0.14).setBlendMode(0); else if (pm) S.wash.setTint(0xf08050).setAlpha(0.18).setBlendMode(0); else S.wash.setTint(0xfff4d8).setAlpha(0.03).setBlendMode(0);
  }
})();
