/* Griffinwood Village - js/corkscrew.js  (v38)  The Road North, Day 3: the Corkscrew
 * The foot of the great cliff under the peak. The cliff face stands behind the map's back edges (GW.NorthArt.cliff): a switchback
 * path zig-zags up it to a ledge and the hold's carved great door (shut). A waterfall falls into a spray pool, and a river runs off
 * across the map. A rope-and-pulley lift rides up beside the falls to the winch house at the top (js/interior-north2.js 'cork-winch').
 * A stone shelter at the cliff foot ('cork-shelter'). Now and then a few round rocks tumble down onto the road, say sorry, and roll
 * politely aside. Brannoc Flintbeard, the doorwarden, stands on the ledge by the door at set times, arms folded.
 * Ways in and out: south, back down to Bellmeadow; the signpost home. The door is shut (v39 opens it).
 * Eggs: sorry-rocks, otter-slide, dwarf-nod (+ lift-bell and winch-log in the winch house). Clue: scorch-mark.
 * Creatures (Bestiary 'north'): ledge-swift, falls-otter, crag-lizard.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 26, ROWS = 20, OX = 114000;
  var ROAD = [[13.6, 19.9], [12.6, 16.4], [9.6, 13.2], [8.8, 9.6], [6.0, 6.6], [4.6, 3.6], [2.9, 1.5], [1.85, 0.0]];
  var TRAIL = [[12.4, 16.2], [15.2, 15.6], [18.0, 14.9], [20.6, 14.3], [23.2, 14.3], [24.4, 13.4], [24.6, 11.6]];     // v46.2: a footpath over the bridge to a bench with a view of the falls
  var POOL = { cx: 15.6, cy: 1.9, rx: 1.9, ry: 1.3 };
  var RIVER = [[15.8, 2.6], [18.0, 7.0], [21.4, 13.0], [24.6, 20.6]];
  var BR = { gx: 20.85, gy: 13.8, L: 2.2, W: 1.0 };                 // the footbridge: across the river, along gx
  var L = {
    shelter: { gx: 8.2, gy: 2.4 }, post: [14.1, 0.8], bench: [24.1, 10.7], south: [13.4, 19.2], sign: [11.4, 18.6],
    rocksRoad: [[4.4, 3.2], [5.0, 4.0], [4.0, 4.2]], rocksAside: [[6.8, 2.6], [7.4, 3.4], [6.6, 4.4]],
    lizards: [[18.6, 16.4, 0x8a8a96], [5.6, 13.8, 0xa8946e], [12.0, 8.0, 0x6c6c78]],
    boulders: [[18.6, 16.4, 2], [5.6, 13.8, 0], [12.0, 8.0, 3], [2.4, 9.0, 1], [23.0, 4.0, 4], [16.4, 11.2, 1]]
  };
  function poolD(u, v) { var a = (u - POOL.cx) / POOL.rx, b = (v - POOL.cy) / POOL.ry; return a * a + b * b; }
  function segD(px, py, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? clamp(((px - a[0]) * dx + (py - a[1]) * dy) / l2, 0, 1) : 0; return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); }
  function riverD(u, v) { var d = 9; for (var i = 1; i < RIVER.length; i++) d = Math.min(d, segD(u, v, RIVER[i - 1], RIVER[i])); return d; }
  function inWater(u, v) { return poolD(u, v) < 1 || riverD(u, v) < 0.5; }
  function inHouse(gx, gy, pad) { pad = pad || 0; return gx > L.shelter.gx - pad && gx < L.shelter.gx + 2.2 + pad && gy > L.shelter.gy - pad && gy < L.shelter.gy + 1.5 + pad; }
  function brannocOut(t) { return win(t, 0.30, 0.42) || win(t, 0.60, 0.74); }
  function keeperOn(t) { return win(t, 0.22, 0.90); }

  var CK = GW.Corkscrew = RT.kit({
    name: 'Corkscrew', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'ck', amb: 'north', snow: 0.9, rumour: 'corkscrew-door',
    BOUNDS: { x: OX - 760, y: -820, w: 1700, h: 1620 },
    title: 'The Corkscrew', role: 'The Road North, Day 3', blurb: 'The road runs out at a wall of rock. Up there, very high, a carved door. It is shut.',
    start: { south: [13.4, 18.8], east: [13.4, 18.8], north: [3.4, 1.8], lift: [13.0, 2.2] },
    tints: { winter: 0xdce6f2, autumn: 0xffe0a8 },
    lift: function (K, gx, gy) { return inWater(gx, gy) ? -6 : 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: seasonSwap, clear: function () { },
    onEnter: function (K) { K.S.brThis = false;  if (GW.NorthUI) GW.NorthUI.show('Corkscrew'); }, onLeave: function () { if (GW.NorthUI) GW.NorthUI.hide('Corkscrew'); }
  });
  CK.layout = L; CK.inHouse = inHouse; CK.inWater = inWater;
  function st() { var s = CK._state(); return s && s.t != null ? s.t : 0.4; }
  CK.keeperOn = function (t) { return keeperOn(t == null ? st() : t); };
  CK.brannocOut = function (t) { return brannocOut(t == null ? st() : t); };
  // the lift: rides counted for the winch house (egg lift-bell); the room calls CK.arrived() when you step out at the top
  CK.rides = 0; CK.arrived = function () { return ++CK.rides; };

  function ground(K, u, v, px, py) {
    var IA = K.IA, f = IA.fbm(u * 0.5 + 3, v * 0.5 + 29), c, R = GW.NorthArt.RAMP;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x3e5a30, 0x46623a, 0x3a542c][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x3e5a30, 0];
    var pd = poolD(u, v);
    if (pd < 1) return [pd > 0.82 ? 0x7a8a8a : pd < 0.25 && IA.h2(px, py) < 0.3 ? 0xdce8f0 : R.lake[2 + (IA.h2(px >> 1, py >> 1) < 0.25 ? 1 : 0)], 2];
    var rv = riverD(u, v);
    if (rv < 0.5) return [rv > 0.42 ? 0x7a8a7a : R.lake[2 + (IA.h2(px >> 1, py >> 1) < 0.2 ? 1 : 0)], 2];
    if (rv < 0.62 || pd < 1.25) return [R.granite[2 + ((px + py) & 1)], 1];
    var rd = K.segDist(u, v, ROAD);
    if (rd < 0.45) return [[0xa8946e, 0x9a8862, 0xb4a07a][(Math.floor(u * 4) * 3 + Math.floor(v * 4)) % 3], 1];
    if (rd < 0.58) return [0x6a7048, 1];
    var td = K.segDist(u, v, TRAIL);
    if (td < 0.27) return [[0xa8946e, 0x9a8862, 0xb4a07a][(Math.floor(u * 4) * 3 + Math.floor(v * 4)) % 3], 1];
    if (td < 0.36) return [0x6a7048, 1];
    if (Math.min(u, v) < 0.25 + f * 1.1 && IA.h2(px >> 1, py >> 1) < 1.25 - Math.min(u, v)) return [[0x6c6c66, 0x5c5c58, 0x7a7a72][Math.floor(IA.h2(px >> 2, py >> 1) * 3)], 1];   // rubble all along the cliff foot
    c = f > 0.6 ? [0x5a7a3a, 0x628240][(px + py) & 1] : f < 0.36 ? [0x6c6c66, 0x7a7a72][(px >> 1) & 1] : [0x4e6e34, 0x56763a, 0x4a6830][(Math.floor(u * 3) * 5 + Math.floor(v * 3) * 3) % 3];
    if (IA.h2(px, py) < 0.008) c = 0xf2f6fa;
    return [c, 0];
  }

  // half-res cliff canvas: covers screen x OX-660..OX+852 and y -760..416; (ox, oy) is the map's north corner
  var CW = 756, CH = 588, COX = 330, COY = 380;
  function cpx(K, x, y) { return { x: K.OX + (x - COX) * 2, y: (y - COY) * 2 }; }

  function build(K) {
    var S = K.S, NA = GW.NorthArt, sc = S.scene, i;
    S.L = L;
    // the cliff face (and its winter copy), the glow at the summit
    var CL = NA.cliff({ W: CW, H: CH, ox: COX, oy: COY - 1 }), CLs = NA.cliff({ W: CW, H: CH, ox: COX, oy: COY - 1, snow: true });
    S.cliff = K.putAt('cliff', CL, K.OX, -2, -1050); S.cliffS = K.putAt('cliffS', CLs, K.OX, -2, -1050); S.CL = CL;
    var dp = cpx(K, CL.door.x, CL.door.y), sg = { x: dp.x + 40, y: -780 };
    S.glow = K.glow(sg.x, sg.y + 30, 140, 90, '255,200,110');
    // the waterfall (animated), spray at the foot
    var fl = CL.falls;
    var fx = (fl.x0 + fl.x1) / 2, flen = Math.round(Math.abs(fx - COX) / 2 + COY - fl.y0) + 9, ft = cpx(K, fx, fl.y0);
    S.fallKeys = [0, 1, 2].map(function (f) { return K.tex('ck-falls' + f, NA.falls(f, false, flen).c); }); S.iceKey = K.tex('ck-fallsice', NA.falls(0, true, flen).c);
    S.falls = K.reg(sc.add.image(ft.x, ft.y, S.fallKeys[0]).setOrigin(0.5, 0).setScale(2).setDepth(-1049));
    S.fallFoot = { x: ft.x, y: ft.y + flen * 2 };
    S.sprayKeys = [0, 1, 2].map(function (f) { return K.tex('ck-spray' + f, NA.spray(f).c); });
    S.spray = K.reg(sc.add.image(S.fallFoot.x, S.fallFoot.y + 8, S.sprayKeys[0]).setScale(2).setDepth(K.depth(POOL.cx, POOL.cy) + 2));
    S.rainbow = K.glow(S.fallFoot.x - 10, S.fallFoot.y - 30, 80, 40, '255,180,220');
    // the lift: a rope beside the falls, the basket, the base post with its bell, the winch house at the top
    var rx = fx - 20, rBot = K.iso(L.post[0], L.post[1]), rTop = { x: K.OX + (rx - COX) * 2, y: (CL.deck.y + 6 - COY) * 2 }, armY = rTop.y;
    var dkp = cpx(K, CL.deck.x, CL.deck.y);                                                            // v46.2: the winch house stands on its own deck, beside the falls
    K.putAt('winchdeck', NA.winchDeck(), dkp.x, dkp.y, -1047.5); S.winchHut = K.putAt('winchhut', NA.hut(), dkp.x, dkp.y - 6, -1047);
    var rope = K.IA.cnv(1, Math.max(2, Math.round((rBot.y - 66 - armY) / 2))); rope.g.fillStyle = '#3a2a1a'; rope.g.fillRect(0, 0, 1, rope.c.height);
    S.rope = K.reg(sc.add.image(rTop.x, armY, K.tex('ck-rope', rope.c)).setOrigin(0.5, 0).setScale(2).setDepth(-1048));
    S.rTop = rTop; S.rBot = { x: rTop.x, y: rBot.y - 66 };
    S.basket = K.reg(sc.add.image(rTop.x, S.rBot.y, K.tex('ck-basket', NA.basket().c)).setOrigin(0.5, 0).setScale(2).setDepth(-1046)); S.bY = S.rBot.y;
    K.put('liftpost', NA.liftPost(), L.post[0], L.post[1]);
    var pp = K.iso(L.post[0], L.post[1]);
    K.zone('lift', pp.x, pp.y - 60, 70, 110, { label: 'The lift · ring the bell to ride up', pri: 5, act: function (z) {
      if (S.ride) return;
      if (!keeperOn(S.t)) { K.zsay(z, 'The lift basket is tied off at the bottom for the night. A sign on the post: "WINCH CLOSED. BACK AT DAWN. STAIRS ARE THAT WAY (DWARVES ONLY)." The stairs are the cliff.'); return; }
      K.zsay(z, 'You ring the bell. Far, far above, someone rings one back. You climb into the basket, and with a creak and a jolt, up you go, past the waterfall, with the spray on your face and the whole meadow falling away below.');
      S.ride = 1; S.rideT = 0;
    } });
    // the stone shelter
    var SH = NA.bothy('shelter'); K.put('shelter', SH, L.shelter.gx, L.shelter.gy, K.depth(L.shelter.gx + SH.A / 2, L.shelter.gy + SH.B / 2));
    var sd = K.iso(L.shelter.gx + SH.door.a, L.shelter.gy + SH.door.b);
    K.zone('door-shelter', sd.x, sd.y - 26, 60, 46, { label: 'The cliff shelter · tap to go in', pri: 5, act: function (z) { K.goIn('cork-shelter', z, 'A stone shelter under the overhang. Out of the wind. Out of the rocks.'); } });
    // the scorch streak, the great door, Brannoc on his ledge
    var s0 = cpx(K, CL.scorch[0][0], CL.scorch[0][1]), s1 = cpx(K, CL.scorch[1][0], CL.scorch[1][1]);
    K.zone('scorch', (s0.x + s1.x) / 2, (s0.y + s1.y) / 2 + 60, 140, 260, { label: 'A black streak on the cliff', pri: 2, act: function (z) {
      K.zsay(z, 'A long black streak burned into the cliff, dead straight, as if someone ruled a line with a hot poker from the bottom of the cliff to the very top. The rock along it is glassy. Something came this way, fast and very hot, and it was going home.'); clueTry('scorch-mark');
    } });
    K.zone('door', dp.x, dp.y - 20, 90, 80, { label: 'The great door of the hold', pri: 4, act: function (z) {
      if (hold().admitted && hold().admitted()) { K.zsay(z, 'Up the Corkscrew, all of it, to the great door. It opens for you now, just a crack, just enough.'); RT.hopTo('Corkscrew', 'GateHall', 'Corkscrew>GateHall', 'door'); return; }
      if (brannocOut(S.t)) {
        if (hold().hasLantern && hold().hasLantern()) { hearing(K, z); return; }
        K.zsay(z, 'From the ledge by the great door, a gruff voice: "NOT TODAY." A pause. "...Come back when you\'ve something that\'s ours." The door stays shut. It is very, very shut.'); return;
      }
      K.zsay(z, ['The great door of the hold, carved into the living rock, high above. Runes around the arch, picked out in gold. Shut. Very shut.', 'The door is so big that the little door cut into it (for ordinary days) is itself bigger than a house. Both are shut.'][(S.doorN = ((S.doorN || 0) + 1)) % 2]);
    } });
    var lp = cpx(K, CL.ledge.x, CL.ledge.y);
    var DF = GW.HoldArt.dwarf(GW.HoldArt.FOLK.brannoc).frames.idle; S.dwKeys = [0, 1].map(function (f) { return K.tex('ck-dwarf' + f, DF[f].c); });       // v46.2: the same Brannoc as in the Gate Hall
    S.dwarf = K.reg(sc.add.image(lp.x, lp.y, S.dwKeys[0]).setOrigin(0.5, 1).setScale(2).setDepth(-1045));
    S.brZone = K.zone('brannoc', lp.x, lp.y - 24, 50, 50, { label: 'A dwarf on the ledge', pri: 8, act: function (z) { brannocTap(K, z); } });
    // the way back, the signpost home
    K.put('signpost', NA.signpost(2), L.sign[0], L.sign[1]);
    var sgp = K.iso(L.sign[0], L.sign[1]);
    K.zone('signpost', sgp.x, sgp.y - 50, 60, 80, { label: 'Signpost · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, 'The signpost: "THE HOLD, up there. (Look up.)" "BELLMEADOW, down." "GRIFFINWOOD, home. (Mind the rocks.)" You take the home road.'); K.home(); } });
    var spp = K.iso(L.south[0], L.south[1]);
    K.zone('south', spp.x, spp.y - 30, 80, 60, { label: 'Down the road to Bellmeadow', pri: 5, act: function (z) { K.zsay(z, 'Back down the road to the meadows and the goat bells.'); RT.hopTo('Corkscrew', 'Bellmeadow', 'Corkscrew>Bellmeadow', 'north'); } });
    // the footbridge over the river, on the trail to the bench (v46.2: it spans bank to bank)
    K.put('bridge', GW.VelArt.bridge('stone', BR.L, 'a', BR.W), BR.gx, BR.gy, K.depth(BR.gx + BR.L, BR.gy + BR.W) + 2);
    K.put('bench', NA.viewBench(), L.bench[0], L.bench[1]);
    var bnp = K.iso(L.bench[0] + 0.5, L.bench[1] + 0.2);
    K.zone('bench', bnp.x, bnp.y - 14, 60, 40, { label: 'A bench with a view', pri: 5, lines: ['A log bench across the river, facing the falls. Carved into it, very neatly: "RAISED: 1 BENCH. SITTING DOWN IS ALSO TRAVEL."', 'From here you can follow the whole Corkscrew with one finger: stairs, shelf, stairs, shelf, stairs, and the great door at the top. It looks further every time.'] });
    // scenery: boulders, a few pines
    L.boulders.forEach(function (bp) { K.put('boulder' + bp[2], NA.boulder(bp[2]), bp[0], bp[1]); });
    S.trees = [];
    for (i = 0; i < 30; i++) {
      var tx = K.IA.h2(i, 911) * (COLS + 2) - 1, ty = K.IA.h2(i, 913) * (ROWS + 2) - 1;
      if (tx + ty < 4 || K.segDist(tx, ty, ROAD) < 1.3 || K.segDist(tx, ty, TRAIL) < 1.1 || (ty < 2.2 && tx < 16) || poolD(tx, ty) < 1.8 || riverD(tx, ty) < 1.0 || inHouse(tx, ty, 1.0) || Math.hypot(tx - L.post[0], ty - L.post[1]) < 1.5 || Math.hypot(tx - L.sign[0], ty - L.sign[1]) < 1.4) continue;
      if (L.rocksAside.concat(L.rocksRoad).some(function (r) { return Math.hypot(tx - r[0], ty - r[1]) < 1.2; })) continue;
      var size = i % 3, kind = i % 4 === 0 ? 'larch' : '';
      S.trees.push({ img: K.put('cpine' + (i % 6) + size + kind, NA.pine(i, size, kind || undefined), tx, ty), seed: i, size: size, kind: kind });
    }
    // the apologetic rockfall
    S.rocks = [0, 1, 2].map(function (j) { return K.reg(sc.add.image(0, 0, K.tex('ck-rock' + j, NA.sorryRock(j).c)).setOrigin(0.5, 1).setScale(2)); });
    S.sorry = [0, 1, 2].map(function (j) { return K.reg(sc.add.image(0, 0, K.tex('ck-sorry', NA.sorry().c)).setOrigin(0.2, 1).setScale(2)); });
    S.rockZone = K.zone('rocks', 0, 0, 110, 60, { label: 'Some rocks', pri: 7, act: function (z) {
      var ph = S.rockPh;
      if (ph === 'sorry') { K.zsay(z, 'The rocks stop rolling. "Sorry," says the first one. "Sorry," says the second. "So sorry," says the third, "we slipped." "We\'ll get out of your way." "So sorry." And they roll, very carefully, off the road, apologising all the way. A full apology. From rocks.'); K.egg('sorry-rocks'); S.rockT = Math.max(S.rockT, 9000); return; }
      K.zsay(z, ['Three round rocks by the road, mossy, resting. They seem a little embarrassed about something.', 'The rocks. One of them looks up at the cliff, nervously, as if it has family up there.'][(S.rockN = ((S.rockN || 0) + 1)) % 2]);
    } });
    S.rockT = 14000; S.rockPh = 'gone';
    // creatures: the otter, the swifts, the lizards
    S.otter = K.creature('otter', NA.otter(), POOL.cx, POOL.cy); S.otterT = 0;
    K.zone('pool', K.iso(POOL.cx, POOL.cy).x, K.iso(POOL.cx, POOL.cy).y - 10, 120, 50, { label: 'The spray pool', pri: 3, act: function (z) {
      var o = S.otterT % 16000;
      if (o < 4500) { K.sight('falls-otter'); K.zsay(z, 'An otter comes down the waterfall. Not falls: comes down. On its back, paws folded, the whole height of the cliff, and lands in the pool with a SPLOSH and a squeak. Then it swims straight back to the bottom of the cliff to start the climb up again.'); K.egg('otter-slide'); return; }
      K.zsay(z, 'The spray pool at the foot of the falls. Cold, clear and very loud. In the morning there is a rainbow in the spray.' + (o < 9000 ? ' An otter is floating on its back in the middle, very pleased with itself.' : ''));
      if (o < 9000) K.sight('falls-otter');
    } });
    S.swifts = [0, 1, 2, 3].map(function (j) { return K.reg(sc.add.image(0, 0, K.tex('ck-swift0', NA.swift(0).c)).setScale(2).setDepth(-1044)); });
    S.swKeys = [K.tex('ck-swift0', NA.swift(0).c), K.tex('ck-swift1', NA.swift(1).c)];
    S.swiftZone = K.zone('swifts', 0, 0, 140, 90, { label: 'Swifts', pri: 3, act: function (z) { K.sight('ledge-swift'); K.zsay(z, 'Ledge swifts: they nest in the cracks of the cliff and never seem to land. They scream round the falls in little gangs, very fast, very pleased about it.'); } });
    S.lizards = L.lizards.map(function (lz, j) { var p = K.iso(lz[0], lz[1]); var im = K.reg(sc.add.image(p.x, p.y - 22, K.tex('ck-liz' + j, NA.lizard(lz[2]).c)).setOrigin(0.5, 1).setScale(2).setDepth(K.depth(lz[0], lz[1]) + 3)); K.zone('lizard' + j, p.x, p.y - 26, 40, 24, { label: 'A lizard on a rock', pri: 6, act: function (z) { K.sight('crag-lizard'); K.zsay(z, 'A crag lizard, sunning itself on the rock, exactly the colour of the rock. When you look away and back, it is a slightly different colour. It is keeping up.'); } }); return im; });
    seasonSwap(K, K.season());
  }
  function clueTry(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }
  // Brannoc: gruff, and a little less gruff every time you come back (counted across visits); the third visit gets a nod
  var BR_LINES = ['"Hold\'s shut. Come back when you\'ve a reason." He does not move. He has been not-moving for a long time. He is very good at it.',
    '"You again." He looks at you for a long moment. "Hold\'s still shut." A pause. "...Mind the rocks on the way down. They mean well."',
    '"Hm. You again." Brannoc Flintbeard looks you up and down, and then, very slightly, so slightly you might have imagined it, he nods. "...Hold\'s still shut. But. Hm. Not a bad sort, for a walker."',
    '"Still shut." He nods. You are almost sure. "The star? Never heard of it." He looks, very quickly, up at the summit, and back. "Never. Heard. Of it."'];
  function visits() { try { return +(root.localStorage && root.localStorage.getItem('griffinwood-brannoc')) || 0; } catch (e) { return 0; } }
  function setVisits(n) { try { if (root.localStorage) root.localStorage.setItem('griffinwood-brannoc', String(n)); } catch (e) { /* fine */ } }
  CK.visits = visits; CK.resetVisits = function () { setVisits(0); };
  function brannocTap(K, z) {
    var S = K.S;
    if (!brannocOut(S.t)) { K.zsay(z, 'The ledge by the great door. Empty now, but there is a little stool there, very worn, and a tin mug.'); return; }
    if (!S.brThis) { S.brThis = true; setVisits(visits() + 1); }
    var v = visits(); S.nod = 2400;
    if (hold().admitted && hold().admitted()) { K.zsay(z, '"You again. Hm. Well. You\'ve paid. Up you go, then." He nods at the door. (Tap the great door.)'); if (v >= 3) K.egg('dwarf-nod'); return; }
    if (hold().hasLantern && hold().hasLantern()) { hearing(K, z); if (v >= 3) K.egg('dwarf-nod'); return; }
    K.zsay(z, BR_LINES[Math.min(v - 1, BR_LINES.length - 1)]); K.info('brannoc', 'Brannoc Flintbeard', 'Doorwarden of the hold (dwarf)', 'On the ledge by the great door, arms folded');
    if (v >= 3) K.egg('dwarf-nod');
  }
  function hold() { return GW.Hold || {}; }
  // the hearing: Brannoc sees the warm lantern, and asks the toll (js/hold-ui.js); once paid, up you go
  function hearing(K, z) {
    var S = K.S; if (S.tollOpen) return; S.tollOpen = true;
    K.zsay(z, 'Brannoc Flintbeard sees the brass lantern in your hand and stops mid-grumble. "...Where did you get that." He looks at it for a long time. "That\'s ours. That\'s from the hold." Another long look. "Hm. You\'d better come up. But there\'s the toll."');
    setTimeout(function () {
      if (!hold().toll) { S.tollOpen = false; return; }
      hold().toll(function (kind, line) {
        S.tollOpen = false; K.zsay(z, line); if (kind === 'compliment') K.egg('beard-compliment');
        setTimeout(function () { RT.hopTo('Corkscrew', 'GateHall', 'Corkscrew>GateHall', 'door'); }, 4200);
      });
      setTimeout(function () { S.tollOpen = false; }, 600);
    }, 1800);
  }
  CK._hearing = hearing;
  function seasonSwap(K, s) {
    var S = K.S, NA = GW.NorthArt; if (!S.trees) return; var w = s === 'winter';
    S.trees.forEach(function (t) { var kind = w ? 'snow' : (t.kind === 'larch' && s === 'autumn') ? 'larchgold' : (t.kind || undefined); t.img.setTexture(K.tex('ck-pv' + (t.seed % 6) + t.size + (kind || ''), NA.pine(t.seed, t.size, kind).c)); });
  }
  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), nk = K.sstep(0.35, 0.8, S.night), dk = Math.max(nk, S.dusk), w = K.season() === 'winter', on = S.active;
    if (!on) return;
    S.cliff.setVisible(!w); S.cliffS.setVisible(w);
    S.glow.setAlpha(0.1 + 0.7 * dk);
    S.falls.setTexture(w ? S.iceKey : S.fallKeys[Math.floor(time / 140) % 3]);
    S.spray.setTexture(S.sprayKeys[Math.floor(time / 160) % 3]).setVisible(!w);
    S.rainbow.setAlpha(!w && win(t, 0.24, 0.40) ? 0.35 : 0);
    // the lift ride: up beside the falls, then into the winch house
    if (S.ride) {
      S.rideT += dt; var k = clamp(S.rideT / 2600, 0, 1); S.basket.y = S.bY + (S.rTop.y - 30 - S.bY) * (k * k * (3 - 2 * k));
      if (k >= 1) { S.ride = 0; K.goIn('cork-winch', null, null); S.basketDown = 1; }
    } else if (S.basketDown) { S.basket.y = Math.min(S.bY, S.basket.y + dt * 0.25); if (S.basket.y >= S.bY) S.basketDown = 0; }
    // Brannoc
    var bo = brannocOut(t); if (S.nod > 0) S.nod -= dt;
    S.dwarf.setVisible(bo).setTexture(S.dwKeys[S.nod > 0 && Math.floor(S.nod / 300) % 2 ? 1 : 0]); S.brZone.off = !bo;
    // the rockfall: every 40 s, three rocks tumble down the scree onto the road, say sorry, and roll aside into the trees
    S.rockT += dt; var c = S.rockT % 40000, foot = K.iso(1.2, 0.6);
    S.rocks.forEach(function (r, j) {
      var a = L.rocksRoad[j], b = L.rocksAside[j], pa = K.iso(a[0], a[1]), pb = K.iso(b[0], b[1]), x, y, vis = true, ph;
      if (c < 2600) { var k1 = clamp((c - j * 300) / 2000, 0, 1); x = foot.x + (pa.x - foot.x) * k1; y = foot.y - 60 + (pa.y + 60 - foot.y) * k1 - Math.abs(Math.sin(k1 * Math.PI * 3)) * 18 * (1 - k1); ph = 'fall'; vis = c > j * 300; }
      else if (c < 9000) { x = pa.x; y = pa.y; ph = 'sorry'; }
      else if (c < 11500) { var k2 = (c - 9000) / 2500; x = pa.x + (pb.x - pa.x) * k2; y = pa.y + (pb.y - pa.y) * k2; ph = 'aside'; }
      else if (c < 30000) { x = pb.x; y = pb.y; ph = 'rest'; }
      else { x = pb.x; y = pb.y; ph = 'gone'; vis = false; }
      r.setPosition(x, y).setDepth(K.depth(a[0], a[1]) + 4).setVisible(vis).setRotation(ph === 'fall' || ph === 'aside' ? (time * 0.006 + j) : 0);
      S.sorry[j].setPosition(x + 6, y - 40 - j * 4).setDepth(K.depth(a[0], a[1]) + 30).setVisible(ph === 'sorry' && Math.floor((c - 2600 + j * 700) / 1400) % 3 !== 2);
      if (j === 0) { S.rockPh = ph; K.moveZone(S.rockZone, x + 10, y - 26); S.rockZone.off = !vis; }
    });
    // the otter: slides down the falls, swims a lap, and (off screen) climbs back up
    S.otterT += dt; var o = S.otterT % 16000, O = S.otter, ff = S.fallFoot;
    if (o < 2400) { var k3 = o / 2400; O.img.setPosition(ff.x, S.rTop.y + 30 + (ff.y - S.rTop.y - 30) * k3 * k3).setTexture(O.keys.slide[Math.floor(o / 150) % 2]).setDepth(-1040).setVisible(true).setFlipX(false); }
    else if (o < 9000) { var k4 = (o - 2400) / 6600, pq = K.iso(POOL.cx + Math.cos(k4 * Math.PI * 2) * 0.9, POOL.cy + 0.2 + Math.sin(k4 * Math.PI * 2) * 0.5); O.img.setPosition(pq.x, pq.y + 6).setTexture(O.keys.swim[0]).setDepth(K.depth(POOL.cx, POOL.cy) + 3).setVisible(!w).setFlipX(Math.sin(k4 * Math.PI * 2) > 0); }
    else O.img.setVisible(false);
    // swifts round the falls (by day)
    var sw = nk < 0.6, cx0 = ff.x - 60, cy0 = S.rTop.y + 220;
    S.swifts.forEach(function (b, j) { var k = time * 0.0016 + j * 1.6; b.setPosition(cx0 + Math.sin(k) * 140 + Math.sin(k * 3.1) * 20, cy0 + Math.cos(k * 1.3) * 90).setTexture(S.swKeys[Math.floor(time / 120 + j) % 2]).setVisible(sw); if (j === 0) K.moveZone(S.swiftZone, cx0, cy0); });
    S.swiftZone.off = !sw;
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), tint, a;
    if (t >= 0.20 && t < 0.34) { tint = 0xffd8b0; a = 0.12; } else if (t >= 0.34 && t < 0.64) { tint = 0xffffff; a = 0; } else if (t >= 0.64 && t < 0.80) { tint = 0xd07a4a; a = 0.16; } else { tint = 0x1a2a5a; a = 0.28; }
    S.wash.setTint(tint).setAlpha(a).setBlendMode(0);
  }
  function list(K) {
    var S = K.S, out = [];
    if (brannocOut(S.t)) out.push({ id: 'brannoc', name: 'Brannoc Flintbeard', role: 'Doorwarden of the hold (dwarf)', activity: 'On the ledge by the great door, arms folded' });
    return out;
  }
})();
