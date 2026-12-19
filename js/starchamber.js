/* Griffinwood Village - js/starchamber.js  (v41)  The Road North, Day 6: the Star Chamber (the finale)
 * The hollow top of the mountain, up the Old Flue from the Forge Deeps (Ingrid lets you, after clues 8-10). A round chamber under a dome
 * of rock with a great hatch at the top (the dwarves' "sky door"), windows over the whole world, and in the middle, on a nest of
 * blankets, warm coals and star rocks, the Falling Star: small, round and gold, asleep, its light breathing in and out.
 * The watch rota, the tiny gold bowl, Ingrid's bucket, the winch, a dwarf on watch (GW.StarHome.watcher), and three doors: the
 * observatory, the high hall and the watch room (js/interior-star.js). The goat-cart home (the Hat Goats; once you have been here).
 * The finale: with all 12 clues, on a clear night (0.85-0.20), tap the star: it wakes, the hatch opens, it circles you once, bumps
 * your lantern, and flies up out of the summit into the empty place among the stars (GW.StarHome.finish()).
 * Eggs: star-home, watch-rota, warm-bowl (+ oldest-chart and watch-log in the rooms; flue-permission in the Deeps).
 * Creatures (Bestiary 'north'): sleep-sparks, summit-finch, glass-wing-moth.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 22, ROWS = 18, OX = 132000;
  var ROAD = [[1.2, 12.0], [5.0, 12.0], [8.6, 10.6], [11.0, 9.0], [14.0, 6.0], [14.0, 1.2]];
  var L = {
    nest: [11.0, 9.0], winch: [7.2, 6.0], rota: [15.6, 5.6], chair: [9.0, 11.4], bowl: [12.7, 9.9], bucket: [9.5, 8.2],
    cart: [4.6, 15.4], way: [2.4, 16.8], flue: [1.0, 12.0], finches: [[2.2, 0.4], [10.2, 0.4], [0.4, 8.8]]
  };
  function hs() { return GW.StarHome || {}; }
  function hold() { return GW.Hold || {}; }
  function inHouse() { return false; }

  var SC = GW.Star = RT.kit({
    name: 'Star', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'sc', amb: 'north', snow: 0, rumour: 'star-chamber',
    BOUNDS: { x: OX - 640, y: -600, w: 1400, h: 1260 },
    title: 'The Star Chamber', role: 'The Road North, Day 6: the top of the mountain', blurb: 'The hollow summit. Warm, gold, and very, very quiet. Something here is asleep.',
    start: { flue: [1.8, 12.0], south: [1.8, 12.0], east: [1.8, 12.0], north: [14.0, 2.0], cart: [5.6, 14.6] },
    tints: {}, indoors: true,
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function (K) { if (hold().visit) hold().visit();  if (GW.NorthUI) GW.NorthUI.show('Star'); }, onLeave: function () { if (GW.NorthUI) GW.NorthUI.hide('Star'); }
  });
  SC.layout = L; SC.inHouse = inHouse; SC.inWater = function () { return false; };
  function st() { var s = SC._state(); return s && s.t != null ? s.t : 0.4; }

  function ground(K, u, v, px, py) {
    var IA = K.IA, HA = GW.HoldArt;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x14161c, 0x181a22, 0x12141a][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x14161c, 2];
    // a great round floor: rings of gold-veined stone round the nest, the star map inlaid
    var d = Math.hypot((u - L.nest[0]) * 0.9, v - L.nest[1]);
    if (Math.abs(d - 3.0) < 0.07 || Math.abs(d - 6.0) < 0.07) return [0xe0bc54, 2];
    if (d < 3.0) return [IA.h2(px >> 1, py >> 1) < 0.08 ? 0x8a6a2a : HA.CUT[3], 2];
    var an = Math.atan2(v - L.nest[1], (u - L.nest[0]) * 0.9), ring = Math.floor(d / 1.5), seg = Math.floor((an + Math.PI) / (Math.PI / (4 + ring * 2)));
    if (Math.abs(((an + Math.PI) % (Math.PI / (4 + ring * 2))) * d) < 0.05) return [0x2a2c34, 2];
    var c = HA.CUT[1 + ((seg + ring) % 3)];
    if (IA.h2(px, py) < 0.006) c = 0xe0bc54;
    return [c, 2];
  }

  var CW = 660, CH = 446, COX = 298, COY = 270;
  function build(K) {
    var S = K.S, HA = GW.HoldArt, NA = GW.NorthArt, sc = S.scene, i;
    S.L = L;
    var wins = [[COX + 40, COY + 19, 12, 44], [COX + 160, COY + 79, 12, 44], [COX + 296, COY + 147, 12, 44], [COX - 136, COY + 67, 12, 44], [COX - 248, COY + 123, 12, 44]];
    var arches = [[COX + 96, COY + 47], [COX + 224, COY + 111], [COX - 80, COY + 39]];
    var base = { W: CW, H: CH, ox: COX, oy: COY - 1, door: [-999, -999], stair: [COX - 192, COY + 94], windows: wins, arches: arches, veins: 20 };
    S.wallDay = K.putAt('wallday', HA.cavern(Object.assign({ key: 'summitday' }, base)), K.OX, -2, -1050);
    S.wallNight = K.putAt('wallnight', HA.cavern(Object.assign({ key: 'summitnight', night: true }, base)), K.OX, -2, -1050);
    function cp(hx, by) { return { x: K.OX + (hx - COX) * 2, y: (by - COY) * 2 }; }
    // the windows (lines), the room doors in the walls, the flue down
    var VIEWS = ['Out of the window: the whole world, very small. The Corkscrew, zig-zagging down. Bellmeadow, a green handkerchief. Larch Lake, a coin. And somewhere past the orchard, the tiny towers of Griffinwood.', 'Out of the window: clouds, below you. A swift, below you. Everything, below you.', 'Out of the window: the next mountain along, and the next, and the next, all the way to the edge of the sky.'];
    wins.forEach(function (w, j) { var p = cp(w[0], w[1]); K.zone('window' + j, p.x, p.y - 50, 40, 80, { label: 'A window', pri: 3, lines: [VIEWS[j % 3]] }); });
    [['star-observatory', 'The observatory', 'A round door with a brass star on it.'], ['star-highhall', 'The high hall', 'Tall doors, carved with a tapestry of stars.'], ['star-watch', 'The watch room', 'A small door with a sign: "WATCH. QUIETLY."']].forEach(function (r, j) {
      var p = cp(arches[j][0], arches[j][1]);
      K.zone('door-' + r[0], p.x, p.y - 40, 40, 80, { label: r[1] + ' · tap to go in', pri: 5, act: function (z) { K.goIn(r[0], z, r[2]); } });
    });
    var fp = cp(COX - 192, COY + 94);
    K.zone('flue-down', fp.x, fp.y - 46, 50, 90, { label: 'The Old Flue · back down to the Deeps', pri: 4, act: function (z) { K.zsay(z, 'Back down the Old Flue, a thousand steps, into the warmth and the ring of hammers.'); RT.hopTo('Star', 'Deeps', 'Star>Deeps', 'north'); } });
    // the hatch in the dome (shut; open during the finale), and the sky light it lets in
    var np = K.iso(L.nest[0], L.nest[1]); S.np = np;
    S.hatchY = np.y - 640; S.hatchKeys = [K.tex('sc-hatch', HA.hatch(false).c), K.tex('sc-hatcho', HA.hatch(true).c)];
    S.hatch = K.reg(sc.add.image(np.x, S.hatchY, S.hatchKeys[0]).setScale(2).setDepth(-1040));
    S.skyBeam = K.glow(np.x, np.y - 320, 120, 640, '170,190,255'); S.skyBeam.setAlpha(0);
    K.zone('hatch', np.x, S.hatchY, 280, 110, { label: 'The hatch in the dome', pri: 2, lines: ['High above, in the very top of the dome, a great round hatch of stone, ringed with gold. The dwarves\' sky door. It was made, long ago, for exactly one reason. Nobody has opened it in a very long time.'] });
    // the winch, the rota, the chair, the bowl, the bucket
    K.put('winch', HA.winch(), L.winch[0], L.winch[1]);
    var wp = K.iso(L.winch[0], L.winch[1]);
    K.zone('winch', wp.x, wp.y - 60, 50, 80, { label: 'The winch for the sky door', pri: 5, lines: ['A great winch wheel, with a chain going up and up into the dark, to the hatch at the top of the dome. A sign: "SKY DOOR. OPEN ONLY FOR GOING HOME."'] });
    K.put('rota', HA.board(), L.rota[0], L.rota[1]);
    var rp = K.iso(L.rota[0], L.rota[1]);
    var ROTA = ['THE WATCH ROTA. "Monday: Brannoc. Tuesday: Ingrid. Wednesday: Maven. Thursday: Brannoc..." It goes on for weeks. Every night is taken.', 'Further down: "Friday: Dorrit AND Hamm." Underneath, in both their hands: "(WE DID NOT ARGUE.)" Underneath that, in one hand: "(MUCH.)"', 'Ingrid\'s name is pencilled in on every single night, very small, in the corner, as well as her own nights. At the bottom: "Bodil: stew." "Tamsa: more stew." And a last line, in big careful letters: "TUMBLE (IF ALLOWED)." Someone has written next to it: "ALLOWED."'];
    K.zone('rota', rp.x, rp.y - 50, 60, 70, { label: 'The watch rota', pri: 6, act: function (z) { S.rotaN = (S.rotaN || 0) + 1; K.zsay(z, ROTA[(S.rotaN - 1) % ROTA.length]); if (S.rotaN === ROTA.length) K.egg('watch-rota'); } });
    K.put('chair', HA.chair(), L.chair[0], L.chair[1]);
    S.bowl = K.put('bowl', HA.bowl(), L.bowl[0], L.bowl[1]);
    var bp = K.iso(L.bowl[0], L.bowl[1]);
    K.zone('bowl', bp.x, bp.y - 8, 30, 20, { label: 'A tiny gold bowl', pri: 7, act: function (z) { S.bowlN = (S.bowlN || 0) + 1; K.zsay(z, S.bowlN === 1 ? 'Beside the nest, the tiny golden bowl from the miners\' kitchen, licked perfectly clean. Next to it, a note in Tamsa\'s hand: "STEW. (A VERY SMALL AMOUNT.)"' : 'The tiny gold bowl. Somebody has filled it again, just in case.'); if (S.bowlN === 1) K.egg('warm-bowl'); } });
    S.bucketImg = K.put('bucket', HA.bucket(), L.bucket[0], L.bucket[1]);
    // the nest and the star
    K.put('nest', HA.nest(), L.nest[0], L.nest[1], K.depth(L.nest[0], L.nest[1]));
    var STR = HA.star(); S.star = K.creature('thestar', STR, L.nest[0], L.nest[1]);
    S.starGlow = K.glow(np.x, np.y - 30, 160, 110, '255,210,120');
    S.sparks = []; for (i = 0; i < 6; i++) S.sparks.push(K.reg(sc.add.image(0, 0, K.tex('sc-spark', HA.sleepSpark().c)).setScale(2).setDepth(K.depth(L.nest[0] + 2, L.nest[1] + 2) + 10)));
    S.starZone = K.zone('star', np.x, np.y - 40, 70, 60, { label: 'The star', pri: 8, act: function (z) { starTap(K, z); } });
    // the goat-cart home (the Hat Goats)
    var gc = HA.goatCart(); S.cart = K.creature('goatcart', gc, L.cart[0], L.cart[1]);
    var cpp = K.iso(L.cart[0], L.cart[1]);
    K.zone('cart', cpp.x, cpp.y - 26, 140, 50, { label: 'The goat-cart · down the mountain', pri: 5, act: function (z) {
      K.zsay(z, (hs().done && hs().done()) ? 'The three Hat Goats, in their hats, harnessed to a little cart. They look very pleased with themselves. You climb in, and down the mountain you go, all the way to Applecross Hill, very fast, with a great deal of bleating.' : 'A little cart, harnessed to three goats in hats: "On loan from Mossback," says a label, "for anyone who has been up." You climb in. Down the mountain you go, all the way to Applecross Hill, very fast.');
      RT.hopTo('Star', 'Orchard', 'Hold>Orchard', 'north');
    } });
    // the waystone home
    K.put('waystone', HA.waystone(), L.way[0], L.way[1]);
    var wsp = K.iso(L.way[0], L.way[1]);
    K.zone('waystone', wsp.x, wsp.y - 36, 50, 60, { label: 'The waystone · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, 'The waystone at the top of the world: "GRIFFINWOOD: DOWN. ALL OF IT." You set off home.'); K.home(); } });
    // the watcher
    var PAL = { brannoc: { coat: 0x5a6a8a, beard: 0xb05a2a, helm: 0x8a8a96, crest: 0xe0bc54, trim: 0x4a5a7a, skin: 0xd8a070 }, ingrid: { coat: 0x5a3a2a, beard: 0xc86a2a, helm: 0x3a3a42, crest: 0xff9a40, trim: 0xe0bc54, skin: 0xd8a070 },
      maven: { coat: 0x5a4a6a, beard: 0xa8a8b0, helm: 0x5a4a6a, crest: 0xe0bc54, trim: 0x8a6a2a, skin: 0xc89070 }, oskar: { coat: 0x6a6a4a, beard: 0xc8c8c0, helm: 0x6a4a2a, crest: 0x8a6a2a, skin: 0xd8a888 } };
    S.watch = {}; ['brannoc', 'ingrid', 'maven', 'oskar'].forEach(function (id) { var c = K.creature('w-' + id, HA.dwarf(PAL[id]), L.chair[0], L.chair[1]); c.zh = 44; c.img.setVisible(false); S.watch[id] = c; });
    var WL = { brannoc: ['"Shh." Brannoc Flintbeard, on watch, in the chair by the nest, very still. "...It snores," he whispers. "Did you know? Very small snores." He looks as if this is the best thing he has ever heard.', '"Hm. My night. I like my night." He tucks the blanket a little closer round the nest, without looking at you.'],
      ingrid: ['"Shh!" Ingrid Coalbright, on watch, with a fresh bucket of coals. "It\'s not stealing my heat," she whispers. "I\'m lending it. Different thing."', '"Don\'t you tell anyone I said goodnight to it. I didn\'t. It was a cough."'],
      maven: ['Maven Brightwick, on watch, with both pairs of spectacles on, just looking. "Older than all of us," she whispers. "And it fell asleep on the way home. Like a child in a cart."', '"Your lantern\'s glowing brighter up here," she whispers. "It knows. It was made for this one, I think. A very long time ago."'],
      oskar: ['A dwarf on the day watch, dozing in the chair, snoring very slightly in time with the star. You decide not to wake him.', 'Old Oskar, the day watch, opens one eye. "Night watch is the important one," he mutters. "Day watch is for napping. Professional napping." He closes the eye.'] };
    S.watchZone = K.zone('watcher', 0, 0, 40, 50, { label: 'The watch', pri: 8, act: function (z) { var id = S.watchId; if (!id) return; S.wn = (S.wn || 0) + 1; K.zsay(z, WL[id][S.wn % 2]); } });
    // finches on the windowsills, glass-wing moths round the star
    S.finches = L.finches.map(function (f, j) { var p = cp(wins[j][0], wins[j][1] - 4); return K.reg(sc.add.image(p.x, p.y, K.tex('sc-finch', HA.finch(false).c)).setOrigin(0.5, 1).setScale(2).setDepth(-1039)); });
    S.finchKeys = [K.tex('sc-finch', HA.finch(false).c), K.tex('sc-finchp', HA.finch(true).c)];
    var fz = cp(wins[0][0], wins[0][1] - 4); K.zone('finches', fz.x, fz.y - 10, 40, 30, { label: 'A finch on the sill', pri: 6, act: function (z) { K.sight('summit-finch'); K.zsay(z, 'A summit finch on the windowsill, puffed up against the cold into a perfect round ball, with a beak. It is looking in at the star, the way you would look in at a fire.'); } });
    S.moths = []; for (i = 0; i < 4; i++) S.moths.push(K.reg(sc.add.image(0, 0, K.tex('sc-moth0', HA.glassMoth(0).c)).setScale(2).setDepth(K.depth(L.nest[0] + 2, L.nest[1] + 2) + 11)));
    S.mothKeys = [K.tex('sc-moth0', HA.glassMoth(0).c), K.tex('sc-moth1', HA.glassMoth(1).c)];
    S.mothZone = K.zone('moths', np.x, np.y - 110, 130, 50, { label: 'Glass-wing moths', pri: 4, act: function (z) { K.sight('glass-wing-moth'); K.zsay(z, 'Glass-wing moths, with wings like little panes of window, circling the star very slowly. They like lanterns. They like this much, much more.'); } });
  }
  function clueTry(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }
  function starTap(K, z) {
    var S = K.S;
    if (S.fin) return;
    if (hs().done && hs().done()) { K.zsay(z, 'The nest, empty now, but still warm. A few star rocks, a blanket, the tiny bowl. If you look up through the window, any clear night, you can see where it went.'); return; }
    K.sight('sleep-sparks');
    if (!(hs().allClues && hs().allClues())) {
      var n = 0; try { n = GW.StarMystery.count(); } catch (e) { n = 0; }
      K.zsay(z, 'The Falling Star, asleep in its nest: small, round, gold, about the size of a cat, its light breathing slowly in and out. A tiny sleep-spark drifts up from it with every breath. It is not time yet. (You have ' + n + ' of 12 clues: the observatory and the high hall may know more.)'); return;
    }
    if (!hs().night(S.t)) { K.zsay(z, 'The star, asleep in the warm. It stirs, a little, and settles. Stars do their travelling at night. Come back on a clear night, when the sky is dark.'); return; }
    S.fin = 1; S.finT = 0; S.finStep = 0;
    K.zsay(z, 'You kneel by the nest, and very gently, you say hello.');
  }
  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), night = hs().night ? hs().night(t) : !win(t, 0.24, 0.78), done = hs().done && hs().done(), day = hs().dayIndex ? hs().dayIndex() : 0;
    S.wallDay.setVisible(!night); S.wallNight.setVisible(night);
    var np = S.np, ST = S.star;
    // the watcher
    var wid = done ? (win(t, 0.30, 0.80) ? 'oskar' : null) : (hs().watcher ? hs().watcher(day, t) : 'oskar');
    if (wid === 'ingrid' && win(t, 0.88, 0.92)) wid = null;                         // she is still on the stair with her bucket
    if (S.fin) wid = S.watchId || wid;
    S.watchId = wid;
    Object.keys(S.watch).forEach(function (id) {
      var c = S.watch[id], on = id === wid;
      if (on) { if (!(S.fin && S.finT > 2000 && S.finT < 11500)) K.place(c, L.chair[0], L.chair[1]); c.img.setTexture(c.keys.idle[Math.floor(time / 1600) % 2]); K.moveZone(S.watchZone, c.img.x, c.img.y - 30); }
      c.img.setVisible(on);
    });
    S.watchZone.off = !wid;
    S.bucketImg.setVisible(!done || S.fin);
    // the finale
    if (S.fin) { finale(K, dt, time); }
    else if (!done) {
      K.place(ST, L.nest[0], L.nest[1], -14); ST.img.setVisible(true).setScale(2).setAlpha(1).setTexture(ST.keys.sleep[Math.floor(time / 1800) % 2]);
      S.starGlow.setPosition(np.x, np.y - 40).setAlpha(0.5 + 0.2 * Math.sin(time * 0.0017));
    } else { ST.img.setVisible(false); S.starGlow.setAlpha(0.12); }
    S.starZone.off = false;
    // sleep-sparks drift up from the star while it sleeps; moths circle
    S.sparks.forEach(function (s, j) { var k = ((time * 0.00025 + j / 6) % 1); s.setPosition(ST.img.x + Math.sin(k * 9 + j) * 10, ST.img.y - 30 - k * 90).setAlpha((1 - k) * 0.9).setVisible(!done && !S.fin && ST.img.visible); });
    S.moths.forEach(function (m, j) { var k = time * 0.0012 + j * 1.57, r = done ? 30 : 60; m.setPosition(np.x + Math.cos(k) * r, np.y - 70 + Math.sin(k) * 18).setTexture(S.mothKeys[Math.floor(time / 110 + j) % 2]).setVisible(!S.fin); });
    S.finches.forEach(function (f, j) { f.setTexture(S.finchKeys[night ? 1 : Math.floor(time / 4000 + j) % 2]); });
    S.cart.img.setTexture(S.cart.keys.wait[0]).setVisible(true);
  }
  // the finale, step by step (about 12.5 s)
  function finale(K, dt, time) {
    var S = K.S, ST = S.star, np = S.np, T = (S.finT += dt), cam = S.scene && S.scene.cameras && S.scene.cameras.main, sayAt = function (txt, y) { K.zsay({ x0: np.x - 10, x1: np.x + 10, y0: y, y1: y + 10 }, txt); };
    function step(n, f) { if (S.finStep < n) { S.finStep = n; try { f(); } catch (e) { /* fail soft */ } } }
    var hy = S.hatchY;
    if (T < 2000) {
      ST.img.setTexture(T < 900 ? ST.keys.yawn[0] : ST.keys.wake[0]); K.place(ST, L.nest[0], L.nest[1], -14);
      step(1, function () { sayAt('The star stirs. It opens two small, sleepy eyes, looks at you, and yawns: a little puff of gold sparks.', np.y - 90); });
    } else if (T < 4500) {
      step(2, function () { var w = S.watch[S.watchId]; if (w) K.place(w, L.winch[0] + 0.6, L.winch[1] + 0.6); sayAt('The dwarf on watch is already at the winch. The chain rattles. High above, with a long, low grinding, the great hatch in the dome begins to open...', np.y - 90); });
      if (T > 3400) { S.hatch.setTexture(S.hatchKeys[1]); S.skyBeam.setAlpha(Math.min(0.35, (T - 3400) / 3000)); }
    } else if (T < 7000) {
      var k = (T - 4500) / 2500, a = k * Math.PI * 2;
      ST.img.setTexture(ST.keys.wake[0]).setPosition(np.x + Math.cos(a) * 60, np.y - 50 - k * 30 + Math.sin(a) * 26).setDepth(K.depth(30, 30) + 120);
      step(3, function () { sayAt('...and the night pours in. The star floats up out of its nest, circles you once, warmly, and bumps your lantern with its nose. Your lantern blazes gold.', np.y - 120); });
      if (T > 6200) S.starGlow.setPosition(np.x, np.y - 20).setAlpha(1);
    } else if (T < 11500) {
      var k2 = (T - 7000) / 4500, ease = k2 * k2;
      step(4, function () { if (cam && cam.pan) cam.pan(np.x, hy + 120, 2600, 'Sine.easeInOut'); sayAt('Up it goes. Up and up, through the open summit, out into the sky.', np.y - 140); });
      ST.img.setPosition(np.x, np.y - 80 + (hy - (np.y - 80)) * ease).setScale(2 * (1 - 0.6 * k2)).setAlpha(k2 > 0.9 ? (1 - k2) * 10 : 1);
      S.starGlow.setPosition(ST.img.x, ST.img.y - 10).setAlpha(0.9 * (1 - k2));
    } else if (T < 12500) {
      step(5, function () { S.hatch.setTexture(S.hatchKeys[0]); S.skyBeam.setAlpha(0); ST.img.setVisible(false); });
    } else {
      step(6, function () {
        S.fin = 0; if (cam && cam.pan) cam.pan(np.x, np.y - 40, 1600, 'Sine.easeInOut');
        sayAt('The hatch closes. The nest is empty, and still warm. Far above, in a gap among the stars that has been waiting a very long time, a new star shines.', np.y - 90);
        K.egg('star-home'); if (hs().finish) hs().finish();
      });
    }
  }
  function ambient(K) { var S = K.S, night = hs().night ? hs().night(tm(S.t)) : false; S.wash.setTint(night ? 0x1a2040 : 0x3a2a14).setAlpha(night ? 0.18 : 0.08).setBlendMode(0); }
  function list(K) {
    var S = K.S, out = [], N = { brannoc: ['Brannoc Flintbeard', 'Doorwarden of the hold (dwarf)', 'On watch by the star, very still'], ingrid: ['Ingrid Coalbright', 'Forge-master of the Deeps (dwarf)', 'On watch by the star, with a bucket of coals'], maven: ['Maven Brightwick', 'Master lantern-maker (dwarf)', 'On watch by the star, both spectacles on'], oskar: ['Old Oskar', 'The day watch (dwarf)', 'Dozing in the watch chair, professionally'] };
    if (S.watchId && N[S.watchId]) out.push({ id: S.watchId, name: N[S.watchId][0], role: N[S.watchId][1], activity: N[S.watchId][2] });
    return out;
  }
})();
