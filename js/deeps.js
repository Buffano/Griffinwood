/* Griffinwood Village - js/deeps.js  (v40)  The Road North, Day 5: the Forge Deeps of the dwarf-hold
 * Down the great stair from the Gate Hall (opened when Dorrit and Hamm agree): a long cavern lit orange by the forges, with crystal
 * veins in the walls that hum (slow, like breathing; loudest by the Old Flue: Falling Star clue 'humming-veins'), a rail loop with
 * mine carts you can ride from the platform, the great forge (fires burn blue at night 0.86-0.22), the miners' kitchen and the
 * cart depot (rooms in js/interior-deeps.js), and the Old Flue, a narrow stair going UP, marked DISUSED, and very clean (v41).
 * People (dwarves): Ingrid Coalbright, the forge-master (at the forge 0.24-0.84; at night 0.88-0.96 she carries a bucket of warm coals
 *   up the Old Flue and back: clue 'coal-bucket'), four miners (0.24-0.84). Tamsa (kitchen) and Pell (depot) are in their rooms.
 * Eggs: cart-loop, blue-fire, crystal-echo (+ anvil-song, salamander-nap, cart-names, hundred-bowls in the rooms; they-agreed in
 *   the Gate Hall). Creatures (Bestiary 'north'): forge-salamander (in the forge room), ember-beetle, crystal-snail.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 26, ROWS = 18, OX = 126000;
  var LOOP = { cx: 12.0, cy: 9.0, rx: 7.0, ry: 4.5 };
  var ROAD = [[1.2, 12.0], [4.6, 12.4], [8.0, 14.6], [12.0, 14.8], [16.6, 14.2], [20.6, 9.0], [20.4, 1.2]];
  var L = {
    forge: { gx: 2.0, gy: 1.4 }, kitchen: { gx: 21.4, gy: 12.4 }, depot: { gx: 15.2, gy: 15.4 },
    platform: [12.0, 14.9], flue: [20.4, 0.9], flueSign: [19.0, 1.6], arrive: [1.0, 12.0], way: [2.6, 15.6],
    ingrid: [4.4, 5.0], night: [[4.4, 5.0], [8.6, 3.6], [15.0, 3.2], [20.2, 1.2]],
    miners: [[[6.0, 6.4], [9.0, 2.8], [12.6, 3.0]], [[17.4, 5.0], [21.4, 5.6], [22.6, 9.0]], [[3.6, 9.4], [3.0, 14.0], [6.2, 16.0]], [[18.6, 14.8], [20.4, 16.6], [23.4, 16.8]]],
    crystals: [[23.4, 2.0, 1], [24.4, 6.4, 0], [0.8, 4.6, 1], [9.0, 17.2, 0], [24.0, 16.8, 1], [18.2, 0.8, 0]],
    lamps: [[7.0, 4.6], [16.8, 3.8], [6.4, 12.8], [18.6, 13.2], [12.0, 7.2], [23.4, 10.6]], snail: [24.4, 6.4]
  };
  function loopD(u, v) { var a = (u - LOOP.cx) / LOOP.rx, b = (v - LOOP.cy) / LOOP.ry; return Math.sqrt(a * a + b * b); }
  function loopPt(k) { var an = k * Math.PI * 2; return [LOOP.cx + Math.cos(an) * LOOP.rx, LOOP.cy + Math.sin(an) * LOOP.ry, -Math.sin(an), Math.cos(an)]; }
  function inHouse(gx, gy, pad) { pad = pad || 0; return [[L.forge, 3.4, 2.6], [L.kitchen, 1.9, 1.6], [L.depot, 1.9, 1.6]].some(function (b) { return gx > b[0].gx - pad && gx < b[0].gx + b[1] + pad && gy > b[0].gy - pad && gy < b[0].gy + b[2] + pad; }); }
  function shiftOn(t) { return win(t, 0.24, 0.84); }
  function blueFire(t) { return !win(t, 0.22, 0.86); }
  function ingridNight(t) { var H = GW.StarHome; if (H && H.done && H.done()) return false; return win(t, 0.88, 0.96); }        // v41: no coal trips once the star has gone home
  function ingridWatch(t) { var H = GW.StarHome; return !!(H && H.watcher && !(H.done && H.done()) && H.watcher(H.dayIndex ? H.dayIndex() : 0, 0.9) === 'ingrid'); }   // her watch night: up the flue, and she stays

  var DP = GW.Deeps = RT.kit({
    name: 'Deeps', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'dp', amb: 'north', snow: 0, rumour: 'deeps-forge',
    BOUNDS: { x: OX - 640, y: -560, w: 1520, h: 1340 },
    title: 'The Forge Deeps', role: 'The Road North, Day 5: the hold', blurb: 'Forges, rail carts and humming crystal. Everything here is warmer than it should be.',
    start: { stair: [1.6, 12.0], south: [1.6, 12.0], east: [1.6, 12.0], north: [19.6, 2.2] },
    tints: {}, indoors: true,
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function (K) {  if (GW.NorthUI) GW.NorthUI.show('Deeps'); }, onLeave: function () { if (GW.NorthUI) GW.NorthUI.hide('Deeps'); }
  });
  DP.layout = L; DP.inHouse = inHouse; DP.inWater = function () { return false; };
  function st() { var s = DP._state(); return s && s.t != null ? s.t : 0.4; }
  DP.shiftOn = function (t) { return shiftOn(t == null ? st() : t); };
  DP.blueFire = function (t) { return blueFire(t == null ? st() : t); };
  DP.rides = 0;

  function ground(K, u, v, px, py) {
    var IA = K.IA, HA = GW.HoldArt;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x14161c, 0x181a22, 0x12141a][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x14161c, 2];
    // the rail loop: two iron rails on wooden sleepers
    var ld = loopD(u, v), off = (ld - 1) * Math.min(LOOP.rx, LOOP.ry);
    if (Math.abs(off) < 0.42) {
      if (Math.abs(Math.abs(off) - 0.26) < 0.05) return [0x8a8a96, 2];
      var an = Math.atan2((v - LOOP.cy) / LOOP.ry, (u - LOOP.cx) / LOOP.rx); if (Math.floor((an + Math.PI) * 30) % 2 === 0) return [0x5a3a20, 2];
      return [0x3a3236, 2];
    }
    var rd = K.segDist(u, v, ROAD);
    if (rd < 0.36) return [[0x6a5a4a, 0x625244][(px + py) & 1], 2];
    // rough-cut stone floor, darker, with soot and the odd glowing chip of crystal
    var f = IA.fbm(u * 0.6 + 9, v * 0.6 + 3), c = HA.ROCK[2 + (f > 0.55 ? 1 : 0)];
    if (IA.h2(px >> 1, py >> 1) < 0.08) c = HA.ROCK[1];
    var h = IA.h2(px, py); if (h < 0.003) c = h < 0.0015 ? 0x6ad8e8 : 0xe0bc54;
    return [c, 2];
  }

  var CW = 724, CH = 468, COX = 298, COY = 260;
  function build(K) {
    var S = K.S, HA = GW.HoldArt, NA = GW.NorthArt, sc = S.scene, i;
    S.L = L;
    var CV = HA.cavern({ key: 'deeps', W: CW, H: CH, ox: COX, oy: COY - 1, door: [COX - 192, COY + 94], stair: [COX + 320, COY + 158], doorUp: true, flue: true, veins: 34 });
    K.putAt('cavern', CV, K.OX, -2, -1050);
    // the great forge (orange by day, blue by night), its mouth glow, sparks and smoke
    var FG = HA.forge(false), FB = HA.forge(true);
    S.forge = K.put('forge', FG, L.forge.gx, L.forge.gy, K.depth(L.forge.gx + FG.A / 2, L.forge.gy + FG.B / 2)); S.forgeKeys = [K.tex('dp-forge', FG.c), K.tex('dp-forgeb', FB.c)];
    var mp = K.iso(L.forge.gx + FG.mouth.a, L.forge.gy + FG.mouth.b); S.mouth = { x: mp.x, y: mp.y - FG.mouth.z * 2 };
    S.forgeGlow = K.glow(S.mouth.x, S.mouth.y, 160, 90, '255,150,60'); S.forgeGlowB = K.glow(S.mouth.x, S.mouth.y, 160, 90, '90,160,240');
    S.sparks = []; for (i = 0; i < 8; i++) S.sparks.push(K.reg(sc.add.image(0, 0, K.tex('dp-spark' + (i % 2), HA.spark(i % 2).c)).setScale(2).setDepth(K.depth(L.forge.gx + 4, L.forge.gy + 3) + 5)));
    var cp = K.iso(L.forge.gx + FG.chim.a, L.forge.gy + FG.chim.b); S.chim = { x: cp.x, y: cp.y - FG.chim.z * 2 };
    S.steam = []; for (i = 0; i < 4; i++) S.steam.push(K.reg(sc.add.image(0, 0, K.tex('dp-steam', HA.steam().c)).setScale(2).setDepth(K.depth(L.forge.gx + 4, L.forge.gy + 3) + 6)));
    K.zone('forge', S.mouth.x, S.mouth.y - 20, 120, 80, { label: 'The great forge', pri: 4, act: function (z) {
      if (blueFire(S.t)) { K.zsay(z, 'The great forge at night: every fire in it burning blue, soft and quiet, like a lake with the sun under it. Nobody works the night shift. Nobody needs to. The fires just... keep going, warmer than they should, as if something nearby is sharing.'); K.egg('blue-fire'); return; }
      K.zsay(z, ['The great forge: a furnace the size of a house, roaring orange. Hammers ring from inside, in perfect time.', 'Heat rolls out of the forge mouth like a hug from a very large, very warm aunt. "SHUT THAT DOOR," shouts somebody. It does not have a door.'][(S.forgeN = ((S.forgeN || 0) + 1)) % 2]);
    } });
    var fd = K.iso(L.forge.gx + FG.door.a, L.forge.gy + FG.door.b);
    K.zone('door-forge', fd.x, fd.y - 22, 34, 44, { label: 'The forge hall · tap to go in', pri: 5, act: function (z) { K.goIn('deeps-forge', z, 'The forge hall door. Very hot. Very loud.'); } });
    // the kitchen and the depot
    var BT = NA.bothy();
    [[L.kitchen, 'deeps-kitchen', 'The miners\' kitchen', 'A smell of stew and new bread. A sign: "LUNCH FOR A HUNDRED. (OR NINETY-NINE AND YOU.)"'], [L.depot, 'deeps-depot', 'The cart depot', 'A sign: "CART DEPOT. DEPARTURES: WHEN PUSHED."']].forEach(function (b) {
      K.put('house-' + b[1], BT, b[0].gx, b[0].gy, K.depth(b[0].gx + BT.A / 2, b[0].gy + BT.B / 2));
      var d = K.iso(b[0].gx + BT.door.a, b[0].gy + BT.door.b);
      K.zone('door-' + b[1], d.x, d.y - 26, 40, 48, { label: b[2] + ' · tap to go in', pri: 5, act: function (z) { K.goIn(b[1], z, b[3]); } });
    });
    // the rail loop: two carts going round, and the platform where you ride
    var CT = HA.cart(); S.carts = [0, 1].map(function (j) { var c = K.creature('cart' + j, CT, LOOP.cx, LOOP.cy); c.k = j * 0.5; return c; });
    K.put('platform', HA.platform(), L.platform[0], L.platform[1]);
    var pp = K.iso(L.platform[0], L.platform[1]);
    S.rideCart = K.creature('ridecart', CT, LOOP.cx, LOOP.cy + LOOP.ry); S.rideCart.img.setVisible(false);
    K.zone('ride', pp.x, pp.y - 30, 110, 50, { label: 'The cart platform · ride the loop', pri: 5, act: function (z) {
      if (S.ride) return;
      S.ride = 1; S.rideT = 0; DP.rides++;
      K.zsay(z, ['You climb into the empty cart. Somebody gives it a push. Round the whole cavern you go, clattering, past the forge, past the humming crystals, past a miner who waves without looking up.', 'Round again! Faster this time. You lean on the bends. The cart leans with you. It knows what it is doing.', 'Round a third time, and as you pass the platform the whole depot crew holds up a sign: "REGULAR." Pell rings the platform bell three times.'][Math.min(2, DP.rides - 1)]);
      if (DP.rides === 3) K.egg('cart-loop');
    } });
    // the Old Flue: a narrow stair going up, DISUSED, very clean
    K.put('fluesign', HA.flueSign(), L.flueSign[0], L.flueSign[1]);
    var flp = K.iso(L.flue[0], L.flue[1]);
    K.zone('flue', flp.x, flp.y - 90, 70, 120, { label: 'The Old Flue', pri: 4, act: function (z) {
      var H = GW.Hold || {};
      if (H.summitOpen && H.summitOpen()) { K.zsay(z, 'Up the Old Flue, a thousand more steps, and it gets warmer with every one.'); RT.hopTo('Deeps', 'Star', 'Deeps>Star', 'flue'); return; }
      if (H.canClimb && H.canClimb()) {
        K.zsay(z, 'You put your foot on the first step of the Old Flue, and a voice behind you says, "...You\'ve worked it out, haven\'t you." Ingrid Coalbright, with her bucket. A long sigh. "The veins. The bucket. The song." Another sigh. "Fine. Up you go. Quietly." She looks up the stair, and her eyebrows go soft. "It\'s sleeping."');
        if (H.openSummit) H.openSummit(); K.egg('flue-permission'); return;
      }
      K.zsay(z, ['A narrow stair, cut into the rock, going UP into the dark. A sign: "OLD FLUE. DISUSED. DO NOT USE. NOTHING UP HERE." The steps are swept. The handrail is polished. There is a very faint warm light, far above, and a smell of coal.', 'The Old Flue. Disused. So disused that someone has left a doormat at the bottom, and wiped their feet on it, recently. The steps go up, and up, toward the top of the mountain.'][(S.flueN = ((S.flueN || 0) + 1)) % 2]);
    } });
    // the crystal veins: they hum (clue humming-veins; tap three times and they hum a tune back: egg crystal-echo)
    L.crystals.forEach(function (cr) { K.put('crys' + cr[2], HA.crystals(cr[2]), cr[0], cr[1]); var g = K.iso(cr[0], cr[1]); K.glow(g.x, g.y - 20, 50, 40, cr[2] ? '106,216,232' : '224,188,84'); });
    var vp = K.iso(23.6, 3.6);
    S.veinGlow = K.glow(vp.x, vp.y - 160, 200, 160, '160,220,240');
    K.zone('veins', vp.x, vp.y - 120, 150, 110, { label: 'The crystal veins', pri: 3, act: function (z) {
      S.veinN = (S.veinN || 0) + 1; clueTry('humming-veins');
      if (S.veinN === 3) { K.zsay(z, 'You tap the crystal three times, gently, like knocking. A pause. Then the whole vein hums back: three soft notes, then three more, lower, like the end of a lullaby. Somewhere far above, something sighs in its sleep.'); K.egg('crystal-echo'); return; }
      K.zsay(z, 'The crystal veins in the wall hum, very softly. Not a buzz: a slow, even hum, in and out, in and out, like something breathing in its sleep. Put your ear to the rock and it is loudest here, by the Old Flue.');
    } });
    // lamps
    S.lampGlows = L.lamps.map(function (lp) { K.put('lantern', NA.lantern(), lp[0], lp[1]); var g = K.iso(lp[0], lp[1]); return K.glow(g.x, g.y - 82, 70, 70, '255,210,130'); });
    // exits: the great stair back up, the waystone home
    var ap = K.iso(L.arrive[0], L.arrive[1]);
    K.zone('stair-up', ap.x - 30, ap.y - 80, 90, 120, { label: 'The great stair · back up to the Gate Hall', pri: 4, act: function (z) { K.zsay(z, 'Back up the great stair, a thousand steps, into the cool lantern-light of the Gate Hall.'); RT.hopTo('Deeps', 'GateHall', 'Deeps>GateHall', 'deeps'); } });
    K.put('waystone', HA.waystone(), L.way[0], L.way[1]);
    var wp = K.iso(L.way[0], L.way[1]);
    K.zone('waystone', wp.x, wp.y - 36, 50, 60, { label: 'The waystone · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, 'The waystone: "GRIFFINWOOD: UP. THEN DOWN. A LOT OF DOWN." You set off home.'); K.home(); } });
    // Ingrid Coalbright and her bucket, the miners
    var PAL = {
      ingrid: { coat: 0x5a3a2a, beard: 0xc86a2a, helm: 0x3a3a42, crest: 0xff9a40, trim: 0xe0bc54, skin: 0xd8a070 },
      m0: { coat: 0x4a5a6a, beard: 0x8a6a4a, helm: 0xe0bc54, crest: 0xffe08a, skin: 0xd8a888 }, m1: { coat: 0x6a4a3a, beard: 0x2a2a2a, helm: 0xe0bc54, crest: 0xffe08a, skin: 0xb88060 },
      m2: { coat: 0x3a5a4a, beard: 0xd8d8d0, helm: 0xe0bc54, crest: 0xffe08a, skin: 0xd8a070 }, m3: { coat: 0x5a4a6a, beard: 0xa83a2a, helm: 0xe0bc54, crest: 0xffe08a, skin: 0xc89070 }
    };
    S.ing = K.creature('ingrid', HA.dwarf(PAL.ingrid), L.ingrid[0], L.ingrid[1]); S.ing.zh = 44;
    S.bucket = K.reg(sc.add.image(0, 0, K.tex('dp-bucket', HA.bucket().c)).setOrigin(0.5, 1).setScale(2));
    S.ing.zone = K.zone('ingrid', 0, 0, 40, 50, { label: 'Ingrid Coalbright, the forge-master', pri: 8, act: function (z) {
      var t = S.t;
      if (ingridNight(t)) { K.zsay(z, 'Ingrid Coalbright, the forge-master, crossing the cavern in the blue light with a bucket of glowing coals. She sees you and whips the bucket behind her back, very badly. "Bucket? What bucket." A pause. "It\'s my... hat." She puts it on her head. It is still full of coals. "Goodnight." And off she goes, up the Old Flue, wincing slightly.'); clueTry('coal-bucket'); return; }
      K.zsay(z, ['"Ingrid Coalbright. Forge-master. That star\'s been stealing my heat, I\'ll have you know. Every fire in the Deeps is warmer since it came. SUSPICIOUS." She hits the anvil, hard, and the forge roars.', '"Don\'t you go up that flue. Disused. Nothing up there." She looks at the Old Flue, very quickly, and back. Her eyebrows do something soft. "...Nothing at all."', '"My theory? It\'s a thief. Steals heat. Gives it back warmer. Ruins a good fire." She sounds, for a moment, almost fond.'][(S.ingN = ((S.ingN || 0) + 1)) % 3]);
      K.info('ingrid', 'Ingrid Coalbright', 'Forge-master of the Deeps (dwarf)', S.ing.act || 'At the great forge');
    } });
    S.miners = [0, 1, 2, 3].map(function (j) { var c = K.creature('miner' + j, HA.dwarf(PAL['m' + j]), L.miners[j][0][0], L.miners[j][0][1]); c.wait = 1500 + j * 1300; c.zh = 44; return c; });
    var MLINES = [['"Shift\'s nearly done. Then stew. Then sleep. Then shift."', '"My theory? It\'s tired. That\'s all. Came a long way. Needs a lie-down."'], ['"Mind the tracks. The carts don\'t stop. Well. They stop for Ingrid."', '"My theory? It\'s small. Bigger things don\'t hum like that."'], ['"Crystals hum louder since the star. Helps me sleep, that does."', '"My theory? It\'s ours. Always was. Just came home."'], ['"Pick, pick, pick. Lovely seam today."', '"My theory? Leave it be. Let it sleep. That\'s my theory."']];
    S.miners.forEach(function (c, j) { c.zone = K.zone('miner' + j, 0, 0, 36, 46, { label: 'A miner', pri: 7, lines: MLINES[j] }); K.place(c, L.miners[j][0][0], L.miners[j][0][1]); });
    // ember beetles near the forge, a crystal snail on the veins
    S.beetles = [0, 1, 2].map(function (j) { return K.reg(sc.add.image(0, 0, K.tex('dp-beetle0', HA.beetle(0).c)).setOrigin(0.5, 1).setScale(2)); });
    S.beetleKeys = [K.tex('dp-beetle0', HA.beetle(0).c), K.tex('dp-beetle1', HA.beetle(1).c)];
    var bz = K.iso(6.4, 5.2); K.zone('beetles', bz.x, bz.y - 10, 60, 30, { label: 'Glowing specks', pri: 6, act: function (z) { K.sight('ember-beetle'); K.zsay(z, 'Ember beetles: little beetles that glow exactly like coals, and land on anything warm. Three of them are sitting on the forge step in a row, glowing, like a very small fire that has learned to walk.'); } });
    var sp = K.iso(L.snail[0], L.snail[1]); S.snail = K.reg(sc.add.image(sp.x, sp.y - 30, K.tex('dp-snail', HA.snail().c)).setOrigin(0.5, 1).setScale(2).setDepth(K.depth(L.snail[0], L.snail[1]) + 3)); S.snailY = sp.y - 30;
    K.zone('snail', sp.x, sp.y - 34, 36, 26, { label: 'A crystal snail', pri: 7, act: function (z) { K.sight('crystal-snail'); K.zsay(z, 'A crystal snail, its shell a little chip of blue crystal, sliding up the vein and leaving a faint glowing trail behind it. At this speed it will reach the top of the cavern in about a hundred years. It seems content with that.'); } });
  }
  function clueTry(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }
  function pathPos(pts, k) { return GW.Mossback && GW.Mossback._pathPos ? GW.Mossback._pathPos(pts, k) : [pts[0][0], pts[0][1], 0, 0]; }

  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), blue = blueFire(t), on = shiftOn(t);
    S.forge.setTexture(S.forgeKeys[blue ? 1 : 0]); S.forgeGlow.setAlpha(blue ? 0 : 0.55 + 0.1 * Math.sin(time * 0.006)); S.forgeGlowB.setAlpha(blue ? 0.45 + 0.08 * Math.sin(time * 0.002) : 0);
    S.sparks.forEach(function (s, j) { var k = ((time * 0.0012 + j * 0.13) % 1); s.setPosition(S.mouth.x + Math.sin(j * 7 + k * 6) * 30 * k, S.mouth.y - 10 - k * 60).setAlpha(1 - k).setVisible(!blue); });
    S.steam.forEach(function (s, j) { var k = ((time * 0.0003 + j * 0.25) % 1); s.setPosition(S.chim.x + Math.sin(k * 5 + j) * 8, S.chim.y - k * 90).setAlpha(0.5 * (1 - k)).setScale(2 + k * 2); });
    S.veinGlow.setAlpha(0.18 + 0.12 * Math.sin(time * 0.0012));                       // the veins breathe
    S.lampGlows.forEach(function (gl, j) { gl.setAlpha(0.5 + 0.08 * Math.sin(time * 0.004 + j)); });
    // carts go round the loop (coal and crystal by day, empty at night)
    S.carts.forEach(function (c, j) {
      c.k = (c.k + dt * (on ? 0.00004 : 0.00002)) % 1; var p = loopPt(c.k); K.place(c, p[0], p[1]);
      c.img.setTexture(on ? c.keys[j ? 'crystal' : 'coal'][0] : c.keys.empty[0]).setFlipX(K.iso(p[0] + p[2], p[1] + p[3]).x < K.iso(p[0], p[1]).x);
    });
    // your ride: one lap from the platform
    if (S.ride) {
      S.rideT += dt; var k = clamp(S.rideT / 7000, 0, 1), p2 = loopPt(0.25 + k); K.place(S.rideCart, p2[0], p2[1]); S.rideCart.img.setTexture(S.rideCart.keys.you[0]).setVisible(true).setFlipX(K.iso(p2[0] + p2[2], p2[1] + p2[3]).x < K.iso(p2[0], p2[1]).x);
      if (k >= 1) { S.ride = 0; S.rideCart.img.setVisible(false); }
    }
    // Ingrid: at the forge by day; at night, the coal bucket up the Old Flue and back
    var I = S.ing, ni = ingridNight(t), bk = false;
    if (on) { K.place(I, L.ingrid[0], L.ingrid[1]); I.img.setVisible(true).setTexture(I.keys.idle[Math.floor(time / 900) % 2]); I.act = 'At the great forge, hammering (and grumbling about the star)'; }
    else if (ni) {
      var k3 = (t - 0.88) / 0.08, leg = k3 < 0.4 ? k3 / 0.4 : k3 < 0.6 ? 1 : 1 - (k3 - 0.6) / 0.4, pp = pathPos(L.night, leg);
      K.place(I, pp[0], pp[1]); var up = (k3 >= 0.4 && k3 < 0.6) || (k3 >= 0.4 && ingridWatch(t)); I.img.setVisible(!up).setTexture(I.keys.walk[Math.floor(time / 220) % 2]).setFlipX(k3 >= 0.6);
      bk = !up && k3 < 0.4; I.act = k3 < 0.4 ? 'Crossing the cavern with a bucket of warm coals, toward the Old Flue' : up ? 'Up the Old Flue (it is disused)' : 'Coming back from the Old Flue with an empty bucket, smiling';
      S.bucket.setTexture(K.tex('dp-bucket', GW.HoldArt.bucket().c));
    } else { I.img.setVisible(false); I.act = 'Asleep'; }
    I.zone.off = !(on || (ni && I.img.visible));
    S.bucket.setVisible(ni && I.img.visible).setPosition(I.img.x + (I.img.flipX ? -12 : 12), I.img.y - 8).setDepth(I.img.depth + 1).setAlpha(bk ? 1 : 0.6);
    S.miners.forEach(function (c, j) { K.walkBetween(c, L.miners[j], dt, 0.0006, 3000 + j * 700); c.img.setTexture(c.moving ? c.keys.walk[Math.floor(time / 220) % 2] : c.keys.idle[Math.floor(time / 1200 + j) % 2]).setVisible(on); c.zone.off = !on; });
    // ember beetles hop about the forge step; the crystal snail creeps
    S.beetles.forEach(function (b, j) { var p = K.iso(6.0 + j * 0.4 + Math.sin(time * 0.0007 + j) * 0.3, 5.0 + Math.cos(time * 0.0005 + j * 2) * 0.3); b.setPosition(p.x, p.y).setTexture(S.beetleKeys[Math.floor(time / 300 + j) % 2]).setDepth(K.depth(6.4, 5.4) + 2); });
    S.snail.y = S.snailY - ((time * 0.0008) % 20);
  }
  function ambient(K) { var S = K.S, blue = blueFire(tm(S.t)); S.wash.setTint(blue ? 0x14203a : 0x3a1e10).setAlpha(blue ? 0.24 : 0.14).setBlendMode(0); }
  function list(K) {
    var S = K.S, t = tm(S.t), out = [];
    if (shiftOn(t)) { out.push({ id: 'ingrid', name: 'Ingrid Coalbright', role: 'Forge-master of the Deeps (dwarf)', activity: 'At the great forge, hammering (and grumbling about the star)' }); out.push({ id: '', name: 'The miners', role: 'Miners of the Deeps (dwarves)', activity: 'On shift: picks, carts and theories' }); }
    else if (ingridNight(t) && S.ing && S.ing.img.visible) out.push({ id: 'ingrid', name: 'Ingrid Coalbright', role: 'Forge-master of the Deeps (dwarf)', activity: S.ing.act });
    return out;
  }
})();
