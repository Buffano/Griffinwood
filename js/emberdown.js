/* Griffinwood Village - js/emberdown.js  (v48)  The Sunrise Isles, 1: Emberdown, the island of empty nests
 * Reached by your own boat from the east dock (js/sail.js). Nobody lives here. Griffins nested here once, and dragons before them: under
 * the nests are round warm hollows, far too big for a griffin. Nobody knows why the griffins stopped coming (GW.EastMystery, js/east-ui.js).
 * The puzzle: the griffins sorted what they found into five nests (shiny, round, blue, things that ring, things nice to hold). Five
 *   treasures have rolled away. Tap one to pick it up, tap the nest it belongs in. With all five home the gold in the crag lights and the
 *   round door rolls aside (egg round-door, flag 'door'): the dragons' hoard.
 * Rooms (js/interior-ember.js): ember-hoard, ember-hollow (the hatching cave), ember-high (the highest nest).
 * Eggs: spare-crown, teaspoon-nest, round-door (+ dragon-pillow, shell-teacups, highest-nest in the rooms; gold-feather, boat-named).
 * Creatures (Bestiary 'east'): button-crab, nest-wren, ember-newt.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm;
  var COLS = 28, ROWS = 22, OX = 170000, C = [14, 11];
  var ROAD = [[4.6, 14.8], [8.0, 13.4], [11.6, 13.2], [15.4, 12.4], [19.4, 12.6]];
  var PATHS = [ROAD, [[11.6, 13.2], [11.6, 10.6]], [[15.4, 12.4], [16.4, 8.2]], [[8.0, 13.4], [6.0, 9.6]], [[11.6, 13.2], [12.6, 16.4]], [[19.4, 12.6], [20.8, 9.2]]];
  var HOLLOWS = [[14.6, 15.0, 1.7], [7.4, 11.0, 1.15], [18.4, 9.6, 1.25]];
  var L = {
    crag: [8.3, 3.9], mound: [20.2, 5.2], boat: [2.7, 16.0],
    nests: { shiny: [5.6, 13.0], round: [10.2, 16.6], blue: [18.0, 15.2], bells: [22.4, 11.0], soft: [17.0, 6.4], spoons: [21.0, 14.0], empty0: [5.4, 8.6], empty1: [13.8, 18.0], empty2: [15.2, 10.0] },
    items: { mirror: [18.8, 17.2], marble: [6.8, 6.6], boot: [4.2, 11.0], bell: [11.6, 18.6], cosy: [23.6, 9.0] },
    trees: [[7.4, 5.2], [15.6, 4.0], [19.0, 4.0], [13.6, 2.9], [24.6, 8.4]],
    rocks: [[8.0, 17.4, 0], [16.6, 19.0, 1], [24.4, 13.4, 0], [17.4, 3.6, 1], [3.4, 11.8, 0]],
    crab: [[6.0, 15.0], [7.8, 15.6]], wren: [5.4, 8.6], newt: [14.6, 15.0]
  };
  var HOME = { mirror: 'shiny', marble: 'round', boot: 'blue', bell: 'bells', cosy: 'soft' }, IDS = Object.keys(HOME);
  function E() { return GW.East || { has: function () { return false; }, set: function () { } }; }
  function clue(id) { try { if (GW.EastMystery) GW.EastMystery.clue(id); } catch (e) { /* optional */ } }
  function shore(u, v) { var a = (u - C[0]) / 11.4, b = (v - C[1]) / 8.9, t = Math.atan2(b, a); return Math.sqrt(a * a + b * b) * (1 + 0.045 * Math.sin(t * 5 + 1) + 0.03 * Math.sin(t * 9)); }
  function inHouse(gx, gy, p) { p = p || 0; return Math.hypot(gx - L.crag[0] - 2.7, gy - L.crag[1] - 2.7) < 2.8 + p || Math.hypot(gx - L.mound[0] - 1.6, gy - L.mound[1] - 1.6) < 1.6 + p; }

  var EM = GW.Emberdown = RT.kit({
    name: 'Emberdown', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'em', amb: 'north', snow: 0.8, rumour: 'east-griffin',
    BOUNDS: { x: OX - 900, y: -420, w: 2100, h: 1480 },
    title: 'Emberdown', role: 'The Sunrise Isles', blurb: 'A small warm island, covered in enormous nests. All of them are empty. All of them are tidy.',
    start: { sea: [6.4, 13.6], east: [6.4, 13.6], west: [6.4, 13.6] }, tints: { winter: 0xdce6f2, autumn: 0xffe0b0 },
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: function () { return []; }, ambient: ambient, season: function () { }, clear: function () { }, onEnter: function () { }, onLeave: function () { }
  });
  EM.layout = L; EM.inHouse = inHouse; EM.inWater = function (u, v) { return shore(u, v) > 1; }; EM.open = function () { return E().has('door'); };

  function ground(K, u, v, px, py) {
    var IA = K.IA, d = shore(u, v), h = IA.h2(px, py), c, f;
    if (d > 1) {                                             // the sea: pale turquoise over the sand, then deeper and bluer
      f = IA.fbm(u * 0.55 + 3, v * 0.55); var k = Math.min(1, (d - 1) / 0.42);
      if (d < 1.03 + (f - 0.5) * 0.03) return [0xf4fbf4, 2]; if (d > 1.09 && d < 1.105 + (f - 0.5) * 0.05 && h < 0.7) return [0xc8f0e8, 2];
      c = IA.mix(0x6ed0c8, 0x2f7ab0, Math.max(0, Math.min(1, k + (f - 0.5) * 0.4))); if (d > 1.5) c = IA.mix(c, 0x2a5f9a, Math.min(1, (d - 1.5) * 1.6));
      var w = IA.h2(px >> 3, py); if (w < (d > 1.5 ? 0.014 : 0.03)) c = IA.mix(c, 0xe8fbff, 0.45); else if (w > 0.97) c = IA.mix(c, 0x1e4a80, 0.25); return [c, 2];
    }
    f = IA.fbm(u * 0.6 + 8, v * 0.6 + 2);
    if (d > 0.93 + (f - 0.5) * 0.05) return [d > 0.985 ? 0xd8b088 : h < 0.04 ? 0xfff0dc : h > 0.95 ? 0xd89a80 : [0xf4cfae, 0xf0c6a4, 0xf6d6b8][(px + py * 2) % 3], 1];
    for (var i = 0; i < HOLLOWS.length; i++) {
      var H = HOLLOWS[i], r = Math.hypot(u - H[0], v - H[1]) / H[2]; if (r > 1.12) continue;
      var up = (u - H[0] + v - H[1]) / H[2], a = IA.fbm(u * 2.6, v * 2.6 + i); if (Math.abs(a - 0.5) < 0.014) return [h < 0.5 ? 0xf0b040 : 0xc8842a, 2];
      if (r > 0.94) return [up > 0 ? 0x6c6474 : 0x524b5a, 2]; return [IA.mix(up < -0.3 ? 0x2a2530 : 0x3e3846, 0x5a4a50, Math.max(0, up * 0.5)) - 0, 2];
    }
    var pd = 9; PATHS.forEach(function (p) { pd = Math.min(pd, K.segDist(u, v, p)); });
    if (pd < 0.4 + (f - 0.5) * 0.3) return [h < 0.06 ? 0xc89a78 : [0xe4bf98, 0xdcb48c, 0xe8c8a4][(px * 2 + py) % 3], 1];
    if (IA.fbm(u * 0.8 + 20, v * 0.8) > 0.66) return [[0x4a4450, 0x5a5260, 0x3e3846][(px + (py >> 1)) % 3], 0];
    c = f > 0.58 ? [0x7cc46a, 0x86cc72][(px + py) & 1] : f < 0.4 ? [0x4f9a5a, 0x569f5c][(px >> 1) & 1] : [0x62b062, 0x6ab868, 0x5caa5e][(Math.floor(u * 3) * 5 + Math.floor(v * 3) * 3) % 3];
    if (h < 0.014) c = 0xf4a0b8; else if (h > 0.988) c = 0xfff0c0; return [c, 0];
  }

  var NSAY = {
    shiny: ['The shiny nest: coins, buckles, a doorknob, somebody\'s medal for Best Marrow. Everything has been polished.', 'The shiny nest. You could comb your hair in any part of it.'],
    round: ['The round nest: marbles, oranges (wooden), a croquet ball, a globe. Nothing with a corner has ever been allowed in.', 'The round nest. Everything has been put very carefully in the middle, so that it does not get ideas.'],
    blue: ['The blue nest: a jug, a hat, half a door. Not greenish-blue. Not purplish-blue. Somebody was strict about it.', 'The blue nest. One blue sock. Somewhere, there is a very old argument about whether it is grey.'],
    bells: ['The nest of things that ring: handbells, a bicycle bell, a goat bell. The wind goes over it and the whole nest sighs, in tune.', 'The ringing nest. You tiptoe. It rings anyway, a little, to be friendly.'],
    soft: ['The nest of things that are nice to hold: cushions, mittens, a woolly rabbit with one ear. The best nest, probably.', 'The soft nest. You put a hand in, just to see. You leave it there for a while.'],
    empty: ['An empty nest, as wide as a cart. It has been swept. The twigs are straight and the down is plumped up, like a bed made by somebody who knew they would not be back that night, and wanted it to look nice.', 'Empty, and tidy. There is one small gold feather, tucked neatly into the edge. Not dropped. Tucked.']
  };
  var IN = { mirror: ['A hand mirror', 'A small gold hand mirror. It must have rolled out of somewhere. It is extremely shiny.'], marble: ['A glass marble', 'A glass marble the size of a melon, with a red and yellow twist in it. Very round.'], boot: ['A blue boot', 'One boot. Left. Very blue.'], bell: ['A brass handbell', 'A brass handbell, lying in the sand. You pick it up by the wrong end. DING.'], cosy: ['A knitted tea cosy', 'A knitted tea cosy, a bit damp, tremendously nice to hold.'] };
  var PUT = { mirror: 'You set the mirror down among the shiny things, and it winks.', marble: 'The marble rolls once round the nest and settles in the middle, where round things go.', boot: 'The boot goes in beside another boot. Right. Also very blue. They have been waiting.', bell: 'The bell goes in with the others. All of them ring, just once, quietly.', cosy: 'You tuck the tea cosy in beside the woolly rabbit. It looks right.' };

  function build(K) {
    var S = K.S, EA = GW.EastArt, sc = S.scene, i; S.carry = null;
    // the Windsteps, far off to the east
    var HI = EA.hills(); S.hills = K.putAt('hills', HI, OX + 740, 20, -1040);
    K.zone('hills', OX + 740, -90, 520, 240, { label: 'Green mountains, out at sea', pri: 1, act: function (z) { K.zsay(z, [
      'Far out to the east, green mountains stand straight up out of the sea, with clouds round their middles. The feather in your pocket is pointing at them so hard that it tickles.',
GW.East && GW.East.has('wind') ? 'The clouds over the green mountains are racing. Between them, very small and very bright, are kites. Dozens of them.' : 'You watch the clouds round the green mountains for a while. They do not move. Not one of them. ' + (GW.Sail && GW.Sail.windsOpen() ? 'No wind at all over there. A small boat could manage that.' : 'You would see better from the top of the crag.')][(S.hiN = ((S.hiN == null ? -1 : S.hiN) + 1)) % 2]); } });
    // the crag and its round door; the vine steps
    S.cragKeys = [0, 1, 2].map(function (m) { return K.tex('em-crag' + m, EA.crag(m).c); });
    var CR = EA.crag(0), cp = K.iso(L.crag[0], L.crag[1]); S.crag = K.put('crag-a', CR, L.crag[0], L.crag[1], K.depth(L.crag[0] + 2.7, L.crag[1] + 2.7));
    var dx = cp.x + CR.door.dx * 2, dy = cp.y + CR.door.dy * 2;
    S.doorGlow = K.glow(dx, dy + 10, 120, 90, '255,200,110');
    K.zone('door-hoard', dx, dy, 88, 84, { label: 'A round stone door', pri: 6, act: function (z) {
      if (EM.open()) { K.goIn('ember-hoard', z, 'Warm air and gold light, coming up out of the dark.'); return; }
      var n = homeCount(); K.zsay(z, n ? 'The round door. ' + ['', 'One', 'Two', 'Three', 'Four'][n] + ' of the five spots on it ' + (n === 1 ? 'is' : 'are') + ' glowing. Things in their places. That seems to be what it likes.' : 'A round door of black stone, taller than you, warm to the touch. Five spots are carved on it in a ring, like five little nests. There is no handle. It seems to be waiting for everything to be put away.');
    } });
    S.spots = IDS.map(function (id, j) { var an = j * Math.PI * 2 / 5 - 1.57; return { id: id, im: K.glow(dx + Math.cos(an) * 13, dy + Math.sin(an) * 12, 22, 22, '255,226,140') }; });
    K.zone('climb', cp.x - 66, dy - 110, 100, 130, { label: 'Vine steps, up to the highest nest', pri: 5, act: function (z) { K.goIn('ember-high', z, 'Steps of old vine, going up and up.'); } });
    K.zone('crag', cp.x, dy - 170, 170, 150, { label: 'The crag', pri: 2, act: function (z) { K.zsay(z, ['A crag of black rock, warm all the way through, with thin seams of gold running down it. The gold is not in the rock by accident. Something very hot once leaned on it.', 'The highest nest sits right on the very top. Steps of old vine go up the side: too big for you, too small for a griffin. Just right for a griffin\'s guest.'][(S.crN = ((S.crN == null ? -1 : S.crN) + 1)) % 2]); } });
    // the hatching cave
    var MO = EA.mound(), mp = K.iso(L.mound[0], L.mound[1]); K.put('mound', MO, L.mound[0], L.mound[1], K.depth(L.mound[0] + 1.6, L.mound[1] + 1.6));
    K.zone('door-hollow', mp.x, mp.y + MO.door.dy * 2, 56, 60, { label: 'A small warm cave', pri: 6, act: function (z) { K.goIn('ember-hollow', z, 'A low round cave, with a glow in it like a banked fire.'); } });
    // the hollows
    HOLLOWS.forEach(function (H, j) { var p = K.iso(H[0], H[1]); K.zone('hollow' + j, p.x, p.y, H[2] * 80, H[2] * 40, { label: 'A round hollow in the rock', pri: 1, lines: ['A hollow in the black rock, perfectly round, worn as smooth as a bowl, and warm. Something slept here every night for a very long time. It was not a griffin. A griffin would rattle.', 'You lie down in the hollow with your arms and legs stretched out. You do not touch the sides.'] }); });
    // the nests
    Object.keys(L.nests).forEach(function (n) {
      var kind = n.replace(/\d/, ''), at = L.nests[n], p = K.iso(at[0], at[1]); K.put('nest-' + kind, EA.nest(kind), at[0], at[1]);
      K.zone('nest-' + n, p.x, p.y - 20, 150, 70, { label: S.carry ? 'A nest' : { shiny: 'A nest of shiny things', round: 'A nest of round things', blue: 'A nest of blue things', bells: 'A nest of things that ring', soft: 'A nest of things nice to hold', spoons: 'A nest of teaspoons', empty: 'An empty nest' }[kind], pri: 3, act: function (z) { nest(K, z, kind); } });
    });
    // v51: afterwards, three of the empty nests are not empty, and two griffins have moved in to look after them
    if (GW.AerieArt) {
      S.full = ['empty0', 'empty1', 'empty2'].map(function (n, j) { return K.put('eggs' + j, GW.AerieArt.eggs(j), L.nests[n][0], L.nests[n][1] - 0.05, K.depth(L.nests[n][0], L.nests[n][1]) + 3).setVisible(false); }); S.full.forEach(function (e) { e.y -= 22; });
      S.keep = [['linnet', 7.4, 9.2], ['barley', 17.6, 11.4]].map(function (q) { var A = [0, 1, 2].map(function (f) { return GW.AerieArt.griffin(q[0], 'perch', f); }), c = K.creature('g-' + q[0], { frames: { idle: A } }, q[1], q[2]), p = K.iso(q[1], q[2]); K.place(c, q[1], q[2]); c.zone = K.zone('g-' + q[0], p.x - 6, p.y - 70, 110, 130, { label: GW.AerieArt.NAMES[q[0]], pri: 6, act: function (z) { K.egg('full-nests'); K.zsay(z, (q[0] === 'linnet' ? ['"Shh," says Linnet, not very quietly. "Three. THREE. That one kicked." She shows you which one. It is the one you would expect.', '"I sing to them. Barley does the voices."'] : ['Barley has swept. Barley has swept again. "The wren says I am doing it wrong," he says. "She is right, too. She is extremely good."', '"It\'s nice to have the lights on," says Barley. He means the gold in the rock. It has not stopped glowing since they came.'])[(c.n = (c.n == null ? -1 : c.n) + 1) % 2]); } }); c.nm = q[0]; return c; });
    }
    // the five that rolled away
    S.items = IDS.map(function (id) {
      var at = L.items[id], A = EA.item(id), im = K.put('item-' + id, A, at[0], at[1], K.depth(at[0], at[1]) + 2), p = K.iso(at[0], at[1]), hp = L.nests[HOME[id]], h = K.iso(hp[0], hp[1]);
      var o = { id: id, im: im, x: p.x, y: p.y, hx: h.x + 16, hy: h.y - 24, hd: K.depth(hp[0], hp[1]) + 3 };
      o.gl = K.glow(p.x, p.y - 14, 60, 44, '255,236,170');
      o.zone = K.zone('item-' + id, p.x, p.y - 18, 56, 56, { label: IN[id][0], pri: 7, act: function (z) { S.carry = id; K.sfx('pop'); K.zsay(z, IN[id][1] + ' You tuck it under your arm. It must belong somewhere.'); } }); return o;
    });
    var HB = IDS.length; S.held = K.reg(sc.add.image(0, 0, K.tex('em-held', EA.item('mirror').c)).setScale(2).setDepth(K.DEPTH.tag - 8).setVisible(false)); void HB; S.heldKeys = {}; IDS.forEach(function (id) { S.heldKeys[id] = K.tex('em-held-' + id, EA.item(id).c); });
    // the boat
    S.boat = K.put('boat', EA.boat(0), L.boat[0], L.boat[1]); S.boatY = S.boat.y; var bp = K.iso(L.boat[0], L.boat[1]);
    K.zone('boat', bp.x, bp.y - 60, 110, 120, { label: 'Your boat \u00b7 sail on', pri: 6, act: function (z) { if (GW.Sail && GW.Sail.windsOpen()) { K.zsay(z, 'All aboard ' + GW.Sail.name() + '. Where to?'); GW.Sail.choose(); return; } K.zsay(z, 'All aboard ' + ((GW.Sail && GW.Sail.name()) || 'the boat') + ', for home.'); if (!GW.Sail || !GW.Sail.back()) K.home(); } });
    K.zone('stern', bp.x - 40, bp.y + 16, 76, 34, { label: 'The name on the stern \u00b7 tap to repaint', pri: 8, act: function (z) { if (GW.Sail) GW.Sail.nameCard(function () { K.zsay(z, 'You paint it on, slightly downhill: "' + GW.Sail.name() + '". She looks pleased.'); }); } });
    // green things and rocks
    L.trees.forEach(function (t, j) { S.leafy.push(K.put('tree' + (j % 3), EA.tree(j % 3), t[0], t[1])); }); L.rocks.forEach(function (r) { K.put('rock' + r[2], EA.rock(r[2]), r[0], r[1]); });
    for (i = 0; i < 70; i++) {
      var gx = 3 + K.IA.h2(i, 71) * 22, gy = 2 + K.IA.h2(i, 73) * 18; if (shore(gx, gy) > 0.9 || inHouse(gx, gy, 0.2) || K.segDist(gx, gy, ROAD) < 0.7 || HOLLOWS.some(function (H) { return Math.hypot(gx - H[0], gy - H[1]) < H[2] + 0.3; }) || Object.keys(L.nests).some(function (n) { return Math.hypot(gx - L.nests[n][0], gy - L.nests[n][1]) < 1.6; })) continue;
      S.leafy.push(K.put('thrift' + (i % 3), EA.thrift(i % 3), gx, gy));
    }
    // creatures
    S.crab = K.creature('crab', { frames: { idle: [EA.crab(0), EA.crab(1)], salute: [EA.crab(0, true)] } }, L.crab[0][0], L.crab[0][1]); S.crab.zh = 14;
    S.crab.zone = K.zone('crab', 0, 0, 50, 40, { label: 'A crab in a hat', pri: 9, act: function (z) { K.sight('button-crab'); S.salute = 2200; K.zsay(z, 'A small crab wearing a large brass button. It salutes you, with great seriousness. You salute back. It goes on patrol.'); } });
    var wp = K.iso(L.wren[0], L.wren[1]); S.wren = K.creature('wren', { frames: { idle: [EA.wren(0), EA.wren(1)] } }, L.wren[0], L.wren[1]); S.wren.img.setDepth(K.depth(L.wren[0], L.wren[1]) + 4);
    K.zone('wren', wp.x, wp.y - 30, 44, 36, { label: 'A very small bird', pri: 9, act: function (z) { K.sight('nest-wren'); if (E().has('end')) { K.zsay(z, 'The wren has staff now. She stands on the edge of the nest and points at things with her beak, and two griffins the size of haystacks run about and tidy them. "Tik," she says. It means: at LAST.'); return; } K.zsay(z, ['A wren, the size of a plum, has moved into a nest the size of a haystack. She has done one corner. She looks at the rest of it, and sits down.', '"Tik. Tik tik tik," says the wren, which means, more or less, "It has so much potential."'][(S.wrN = ((S.wrN == null ? -1 : S.wrN) + 1)) % 2]); } }); S.wrenAt = wp;
    var np = K.iso(L.newt[0], L.newt[1]); S.newt = K.creature('newt', { frames: { idle: [EA.newt(0), EA.newt(1)] } }, L.newt[0], L.newt[1]); S.newtGlow = K.glow(np.x, np.y - 6, 90, 50, '255,170,80');
    K.zone('newt', np.x, np.y - 10, 66, 36, { label: 'Something warm, asleep', pri: 9, act: function (z) { K.sight('ember-newt'); K.zsay(z, 'An ember newt, asleep in the exact middle of a bed made for somebody eight hundred times bigger. It hisses like a kettle. That means it is happy.'); } });
    S.gulls = [0, 1, 2].map(function (j) { return K.reg(sc.add.image(0, 0, K.tex('em-gull0', EA.gull(0).c)).setScale(2).setDepth(K.DEPTH.shadow + 640000 + j)); }); S.gullKeys = [K.tex('em-gull0', EA.gull(0).c), K.tex('em-gull1', EA.gull(1).c)];
    var gk = K.IA.cnv(10, 1); K.IA.R(gk.g, 0, 0, 10, 1, 0xf0fcff); var key = K.tex('em-glint', gk.c); S.glints = [];
    for (i = 0; i < 46; i++) { var a = K.IA.h2(i, 31) * 6.283, r = 1.12 + K.IA.h2(i, 33) * 0.8, q = K.iso(C[0] + Math.cos(a) * 11.4 * r, C[1] + Math.sin(a) * 8.9 * r); S.glints.push(K.reg(sc.add.image(q.x, q.y, key).setScale(2).setDepth(-1045))); }
  }
  function homeCount() { return IDS.filter(function (id) { return E().has('home-' + id); }).length; }
  function nest(K, z, kind) {
    var S = K.S, id = S.carry;
    if (id) {
      if (HOME[id] !== kind) { K.sfx('pop'); K.zsay(z, kind === 'empty' ? 'You put it in the empty nest. The nest tips, very gently, and rolls it back out to you. No, thank you. This one is finished.' : kind === 'spoons' ? 'You put it in with the teaspoons. The teaspoons do not care for it.' : 'You put it in. It looks wrong. It knows it looks wrong. It rolls back out, and leans on your foot.'); return; }
      S.carry = null; E().set('home-' + id); K.sfx('door'); var n = homeCount();
      if (n < 5) { K.zsay(z, PUT[id] + ' Over in the crag, something goes click.'); return; }
      E().set('door'); K.zsay(z, PUT[id] + ' And over in the crag, every seam of gold lights up at once, and the great round door rolls aside, with a noise like a very big cat being comfortable.'); K.egg('round-door');
      root.setTimeout(function () { if (EM.active()) RT.card('A place for everything', 'The round door is open. It smells of warm pennies.'); }, 3600); return;
    }
    if (kind === 'spoons') { S.spN = (S.spN || 0) + 1; if (S.spN % 3 === 0) { K.egg('teaspoon-nest'); K.zsay(z, 'You count them. Four hundred and twelve teaspoons. Every household in the world is missing one, and this is where they went. You put your own one back. You had not noticed it was missing.'); } else K.zsay(z, ['A nest of teaspoons. Only teaspoons.', 'No forks. No knives. Not one dessert spoon. Teaspoons, all the way down.'][(S.spN % 3) - 1]); return; }
    if (kind === 'empty' && E().has('end')) { clue('swept-nests'); K.egg('full-nests'); K.zsay(z, ['Three eggs, warm, speckled with gold, each as big as a loaf. You hold your hand near one. Something inside taps, twice, politely.', 'The nest has been swept, turned round to face the mountains, and filled. It looks as if it had only been waiting.'][(S.fuN = ((S.fuN == null ? -1 : S.fuN) + 1)) % 2]); return; }
    if (kind === 'empty') { clue('swept-nests'); K.zsay(z, NSAY.empty[(S.emN = ((S.emN == null ? -1 : S.emN) + 1)) % 2]); return; }
    if (kind === 'shiny' && !E().has('crown')) { E().set('crown'); K.egg('spare-crown'); K.zsay(z, 'In the middle of the shiny nest is a crown, a real one. There is a laundry label inside: "PROPERTY OF GRIFFINWOOD PALACE. SPARE. IF FOUND, HE IS LOOKING FOR IT." You leave it where it is. It looks happy.'); return; }
    S.nsN = S.nsN || {}; S.nsN[kind] = (S.nsN[kind] == null ? -1 : S.nsN[kind]) + 1; K.zsay(z, NSAY[kind][S.nsN[kind] % 2]);
  }

  function tick(K, dt, time) {
    var S = K.S, open = EM.open(), n = homeCount(), cam = S.scene.cameras && S.scene.cameras.main;
    S.crag.setTexture(S.cragKeys[open ? 2 : n >= 4 ? 1 : 0]); S.doorGlow.setAlpha(open ? 0.5 + 0.08 * Math.sin(time * 0.003) : 0);
    S.spots.forEach(function (s) { s.im.setAlpha(!open && E().has('home-' + s.id) ? 0.8 + 0.2 * Math.sin(time * 0.004) : 0); });
    S.items.forEach(function (o, j) {
      var home = E().has('home-' + o.id), held = S.carry === o.id; o.zone.off = home || held; o.im.setVisible(!held); o.gl.setAlpha(home || held ? 0 : 0.35 + 0.25 * Math.sin(time * 0.004 + j));
      if (home) o.im.setPosition(o.hx, o.hy).setDepth(o.hd); else o.im.setPosition(o.x, o.y - Math.abs(Math.round(Math.sin(time * 0.003 + j) * 3)));
    });
    var v = cam && cam.worldView; S.held.setVisible(!!S.carry); if (S.carry) { S.held.setTexture(S.heldKeys[S.carry]); var hx = v && v.width ? v.x + v.width / 2 : OX, hy = v && v.height ? v.y + v.height - 90 / (cam.zoom || 1) : 200; S.held.setPosition(hx, hy + Math.round(Math.sin(time * 0.004) * 4)); }
    S.boat.setPosition(S.boat.x, S.boatY + Math.round(Math.sin(time * 0.0011) * 3));
    if (S.salute > 0) S.salute -= dt; else K.walkBetween(S.crab, L.crab, dt, 0.0009, 2600); K.place(S.crab, S.crab.gx, S.crab.gy); S.crab.img.setTexture(S.salute > 0 ? S.crab.keys.salute[0] : S.crab.keys.idle[Math.floor(time / 260) % 2]);
    var hop = (time * 0.0004) % 4; S.wren.img.setPosition(S.wrenAt.x + (hop < 2 ? -26 + hop * 26 : 26 - (hop - 2) * 26), S.wrenAt.y - 28 - Math.abs(Math.sin(time * 0.006)) * 6).setFlipX(hop >= 2).setTexture(S.wren.keys.idle[Math.floor(time / 300) % 2]);
    if (S.full) { var fl = E().has('end'); S.full.forEach(function (e) { e.setVisible(fl); }); S.keep.forEach(function (c, j) { c.img.setVisible(fl).setTexture(c.keys.idle[Math.floor(time / 2300 + j * 1.7) % 4 === 2 ? 1 : 0]); c.zone.off = !fl; }); }
    S.newt.img.setTexture(S.newt.keys.idle[Math.floor(time / 1100) % 2]); S.newtGlow.setAlpha(0.3 + 0.15 * Math.sin(time * 0.002) + S.night * 0.3);
    S.gulls.forEach(function (g, j) { var k = time * 0.00016 + j * 2.1; g.setPosition(OX + 60 + Math.cos(k) * (430 + j * 80), 40 + Math.sin(k) * (150 + j * 30) - j * 40).setTexture(S.gullKeys[Math.floor(time / 240 + j) % 2]).setFlipX(Math.sin(k) > 0).setVisible(S.night < 0.6); });
    S.glints.forEach(function (g, j) { g.setAlpha(Math.max(0, Math.sin(time * 0.0014 + j * 1.9)) * 0.7); });
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), am = win(t, 0.20, 0.36), pm = win(t, 0.66, 0.80);
    if (S.night > 0.35) S.wash.setTint(0x1c2458).setAlpha(0.42 * S.night).setBlendMode(0); else if (am) S.wash.setTint(0xffb890).setAlpha(0.16).setBlendMode(0); else if (pm) S.wash.setTint(0xf08a70).setAlpha(0.17).setBlendMode(0); else S.wash.setTint(0xfff0d8).setAlpha(0.04).setBlendMode(0);
  }
})();
