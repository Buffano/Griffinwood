/* Griffinwood Village - js/gatehall.js  (v39)  The Road North, Day 4: the Gate Hall of the dwarf-hold
 * Inside the great door: a vast lantern-lit cavern (GW.HoldArt.cavern behind the map's back edges), a red-and-gold runner up the
 * middle, the hall of six stern ancestor statues (the oldest holds a carved star: Falling Star clue 'oldest-statue'), the lantern
 * market, the theory board, a still underground lake whose glowfish glow gold since the star (clue 'golden-fish') with a jetty and
 * a coracle, a great hanging chandelier, a shaft of daylight from far above, and three stone houses: the guest house, the
 * gatekeepers' lodge and the lantern shop (js/interior-hold.js). The great stair down to the Forge Deeps is roped off (v40).
 * Ways in and out: the great door (back down the Corkscrew), the waystone home. You get in by paying Brannoc's toll (js/hold-ui.js).
 * People (dwarves, drawn by GW.HoldArt.dwarf): Dorrit Ironmantle and Hamm Stonebuckle (the bickering gatekeepers, 0.22-0.90, in
 *   their lodge otherwise), Brannoc Flintbeard (inside 0.44-0.58 and 0.76-0.88; on the Corkscrew ledge otherwise), three stallholders.
 * Eggs: theory-board, gatekeeper-halt, colder-lantern, coracle-spin (+ three in the rooms, and beard-compliment at the toll).
 * Creatures (Bestiary 'north'): glowfish, hall-moth, cave-cricket.  (v42: was 'lantern-moth', already the sunken garden's)
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 24, ROWS = 20, OX = 120000;
  var ROAD = [[0.8, 14.2], [5.0, 14.2], [9.0, 13.0], [11.5, 9.0], [12.2, 4.0], [12.2, 1.4]];
  var LAKE = { cx: 18.0, cy: 11.6, rx: 4.4, ry: 4.6 };
  var JETTY = [13.2, 11.6, 15.0, 12.3];
  var L = {
    shop: { gx: 1.0, gy: 1.0 }, guest: { gx: 15.6, gy: 0.8 }, lodge: { gx: 19.6, gy: 0.8 },
    statues: [[2.6, 12.4, 0], [5.2, 12.4, 1], [8.0, 11.4, 5], [2.6, 16.2, 2], [5.2, 16.2, 3], [7.8, 15.6, 4]],
    stalls: [[3.0, 4.2, 0], [6.2, 3.6, 1], [9.2, 4.6, 2], [3.6, 7.8, 3], [7.4, 8.0, 4]],
    board: [10.6, 15.6], coracle: [15.6, 13.0], rope: [12.2, 1.0], way: [3.0, 18.2], door: [0.8, 14.2],
    dorrit: [10.9, 1.8], hamm: [13.5, 1.8], brannoc: [1.8, 12.8], chand: [7.6, 9.0], shaft: [5.6, 10.2],
    lamps: [[4.4, 10.4], [10.4, 11.8], [13.2, 6.4], [9.8, 2.4], [14.4, 16.4], [6.8, 18.0], [1.4, 9.0]],
    crystals: [[0.8, 6.0, 1], [22.6, 3.2, 0], [23.0, 18.0, 1], [10.0, 19.0, 0], [13.0, 18.6, 1], [22.8, 9.4, 0]],
    cricket: [21.8, 4.4],
    sellers: [[[4.8, 5.8], [7.6, 5.6], [5.6, 9.8]], [[9.0, 7.0], [10.8, 6.2], [10.2, 3.0]], [[1.6, 5.6], [2.2, 6.6], [1.8, 9.8]]]
  };
  function lakeD(u, v) { var a = (u - LAKE.cx) / LAKE.rx, b = (v - LAKE.cy) / LAKE.ry; return a * a + b * b; }
  function onJetty(u, v) { return u > JETTY[0] && u < JETTY[2] && v > JETTY[1] && v < JETTY[3]; }
  function inLake(u, v) { return lakeD(u, v) < 1 && !onJetty(u, v); }
  function inHouse(gx, gy, pad) { pad = pad || 0; return [L.shop, L.guest, L.lodge].some(function (b) { return gx > b.gx - pad && gx < b.gx + 1.9 + pad && gy > b.gy - pad && gy < b.gy + 1.6 + pad; }); }
  function keepersOn(t) { return win(t, 0.22, 0.90); }
  function brannocIn(t) { return win(t, 0.44, 0.58) || win(t, 0.76, 0.88); }
  function sellersOn(t) { return win(t, 0.30, 0.80); }

  var GH = GW.GateHall = RT.kit({
    name: 'GateHall', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'gh', amb: 'north', snow: 0, rumour: 'gatehall-theories',
    BOUNDS: { x: OX - 700, y: -560, w: 1560, h: 1340 },
    title: 'The Gate Hall', role: 'The Road North, Day 4: the hold', blurb: 'Inside the mountain. Lanterns, statues, a lake that glows, and a great many opinions.',
    start: { door: [1.4, 14.2], south: [1.4, 14.2], east: [1.4, 14.2], north: [12.2, 2.4], deeps: [12.2, 2.6], cart: [6.2, 17.2] },
    tints: {}, indoors: true,
    lift: function (K, gx, gy) { return onJetty(gx, gy) ? 4 : inLake(gx, gy) ? -6 : 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function (K) {  if (GW.NorthUI) GW.NorthUI.show('GateHall'); }, onLeave: function () { if (GW.NorthUI) GW.NorthUI.hide('GateHall'); }
  });
  GH.layout = L; GH.inHouse = inHouse; GH.inWater = inLake;
  function st() { var s = GH._state(); return s && s.t != null ? s.t : 0.4; }
  GH.keepersOn = function (t) { return keepersOn(t == null ? st() : t); };
  GH.brannocIn = function (t) { return brannocIn(t == null ? st() : t); };

  function ground(K, u, v, px, py) {
    var IA = K.IA, HA = GW.HoldArt, c;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x14161c, 0x181a22, 0x12141a][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x14161c, 2];
    if (onJetty(u, v)) return [(Math.floor(u * 5) % 2) ? 0x6c6c78 : 0x5c5c6a, 2];
    var ld = lakeD(u, v);
    if (ld < 1) { if (ld > 0.86) return [(px + py) % 3 ? 0x3a3a44 : 0x4a4a56, 2]; var gl = IA.h2(px, py); return [gl < 0.004 ? 0xe0bc54 : gl < 0.01 ? 0x3a6a7a : [0x0e1a24, 0x122230, 0x0c1620][(px + (py >> 1)) % 3], 2]; }
    var rd = K.segDist(u, v, ROAD);
    if (rd < 0.42) return [rd > 0.34 ? 0xe0bc54 : ((Math.floor(u * 3 + v * 3) % 4 === 0) ? 0x9a3030 : 0x8a2a2a), 2];     // the runner: red with a gold edge
    // dwarf-cut flagstones, big and square, with dark joints and the odd rune
    var fu = u * 1.25, fv = v * 1.25, ju = fu - Math.floor(fu), jv = fv - Math.floor(fv), cell = Math.floor(fu) * 7 + Math.floor(fv) * 13;
    if (ju < 0.05 || jv < 0.05) return [0x2a2c34, 2];
    c = HA.CUT[1 + Math.floor(IA.h2(cell, 5) * 3)];
    if (IA.h2(cell, 9) < 0.04 && Math.abs(ju - 0.5) < 0.15 && Math.abs(jv - 0.5) < 0.15) c = 0x8a6a2a;
    if (IA.h2(px, py) < 0.03) c = HA.CUT[0];
    return [c, 2];
  }

  var CW = 724, CH = 452, COX = 330, COY = 260;
  function build(K) {
    var S = K.S, HA = GW.HoldArt, NA = GW.NorthArt, sc = S.scene, i;
    S.L = L;
    // the cavern walls and ceiling, with the great door (inside) and the great stair
    var CV = HA.cavern({ W: CW, H: CH, ox: COX, oy: COY - 1, door: [COX - 224, COY + 110], stair: [COX + 192, COY + 94] });
    K.putAt('cavern', CV, K.OX, -2, -1050);
    // the shaft of daylight from far above, the chandelier, lanterns, crystals
    var sp = K.iso(L.shaft[0], L.shaft[1]); S.shaft = K.glow(sp.x + 30, sp.y - 200, 70, 340, '255,240,200'); S.shaftFloor = K.glow(sp.x, sp.y, 90, 40, '255,240,200');
    var cp = K.iso(L.chand[0], L.chand[1]);
    var chain = K.IA.cnv(1, 120); chain.g.fillStyle = '#3a2a1a'; chain.g.fillRect(0, 0, 1, 120);
    K.reg(sc.add.image(cp.x, cp.y - 520, K.tex('gh-chain', chain.c)).setOrigin(0.5, 0).setScale(2).setDepth(K.depth(30, 30) + 100));
    S.chand = K.putAt('chandelier', HA.chandelier(), cp.x, cp.y - 280, K.depth(30, 30) + 101); S.chandGlow = K.glow(cp.x, cp.y - 240, 220, 120, '255,200,120');
    S.lampGlows = L.lamps.map(function (lp) { K.put('lantern', NA.lantern(), lp[0], lp[1]); var g = K.iso(lp[0], lp[1]); return K.glow(g.x, g.y - 82, 70, 70, '255,210,130'); });
    L.crystals.forEach(function (cr, j) { K.put('crys' + cr[2], HA.crystals(cr[2]), cr[0], cr[1]); var g = K.iso(cr[0], cr[1]); K.glow(g.x, g.y - 20, 50, 40, cr[2] ? '106,216,232' : '224,188,84'); });
    // the ancestor statues
    L.statues.forEach(function (sp2) { K.put('statue' + sp2[2], HA.statue(sp2[2]), sp2[0], sp2[1]); });
    var op = K.iso(L.statues[2][0], L.statues[2][1]);
    K.zone('oldest', op.x, op.y - 70, 60, 120, { label: 'The oldest statue', pri: 6, act: function (z) {
      K.zsay(z, 'The first ancestor of the hold: the oldest statue, worn almost smooth. Its stern stone face looks down at its own cupped hands, and in its hands, carved with great care, is a star. A small star. Nobody in the hold ever wondered why. Until a month ago. Now everybody does.'); clueTry('oldest-statue');
    } });
    var NAMES = { 0: 'Thrain Deepdelver, who dug the first hall. His beard goes down to his boots. His frown goes down further.', 1: 'Gudrun Goldvein, who found the first gold. She does not look as if she enjoyed it.', 3: 'Old Ketil, who invented the stair. Every dwarf since has said "thank you, Ketil" on the four hundredth step.', 4: 'Hilde Hammerhand, who carved the great door. With a spoon, it is said. Over a long time.', 5: 'Borri the Patient, who waited. Nobody remembers what for. The plaque just says: "HE WAITED. IT WAS WORTH IT."' };
    [0, 1, 3, 4, 5].forEach(function (j) { var p = K.iso(L.statues[j][0], L.statues[j][1]); K.zone('statue' + j, p.x, p.y - 70, 50, 110, { label: 'An ancestor statue', pri: 5, lines: [NAMES[j]] }); });
    // the lantern market
    L.stalls.forEach(function (st2) { K.put('stall' + st2[2], HA.stall(st2[2]), st2[0], st2[1]); });
    S.colderN = 0;
    L.stalls.forEach(function (st2, j) {
      var p = K.iso(st2[0], st2[1]);
      K.zone('stall' + j, p.x, p.y - 44, 80, 70, { label: 'A lantern stall', pri: 5, act: function (z) {
        if (j === 2) {
          S.colderN++;
          if (S.colderN === 2) { K.zsay(z, 'You hold up your warm brass lantern and ask for one exactly like it. The stallholder takes it, turns it over, and goes very quiet. "...Exactly like that," she says at last, "I can do. Only colder." She hands you one. It is exactly the same, and perfectly, ordinarily cold. "That\'s the best anyone can do," she says. "Nobody alive can make a warm one."'); K.egg('colder-lantern'); return; }
          K.zsay(z, '"Lanterns! Lanterns exactly like yours, only colder!" The sign on this stall really does say that. Show her yours and ask.'); return;
        }
        K.zsay(z, ['"Lanterns! Round ones, square ones, a lantern shaped like a smaller lantern!" A stallholder thrusts one at you. "No? Hm. Your loss."', '"Crystal lamps! Gold ones for reading, blue ones for sulking! Two for one! No haggling! ...Fine, a bit of haggling."', '"This lantern burns for a hundred years. That one burns for a hundred and one. That one is just very shiny."', '"Moth-proof lanterns! Not proof against moths. Proof that we have moths."'][j % 4]);
      } });
    });
    // the theory board (egg theory-board: read every theory)
    K.put('board', HA.board(), L.board[0], L.board[1]);
    var THEORIES = ['THE THEORY BOARD. A note: "IT WAS A STAR. IT FELL. IT IS IN THE DEEPS. - Dorrit." Under it: "IT WAS NOT A STAR. STARS DON\'T FALL. - Hamm."', 'Another note: "IT WAS A GOAT." Under it, in a different hand: "IT WAS NOT A GOAT." Under that, in the first hand: "HOW WOULD YOU KNOW." Under that: "I KNOW GOATS."', 'Another: "IT IS A VERY LARGE LANTERN, DROPPED BY A VERY LARGE DWARF. - the lantern-maker\'s apprentice." Someone has added: "THERE ARE NO VERY LARGE DWARVES." And: "THAT\'S WHAT THEY WANT YOU TO THINK."', 'Another: "THE STAR IS ASLEEP. LET IT SLEEP. - anon." This one nobody has argued with. Somebody has drawn a very small blanket next to it.', 'The last note, high up, in very old runes, pinned so long ago that the pin has rusted to the board: "IT WILL COME BACK." Nobody knows who wrote it. Everybody has a theory about that, too.'];
    var bp = K.iso(L.board[0], L.board[1]);
    K.zone('board', bp.x, bp.y - 50, 60, 70, { label: 'The theory board', pri: 6, act: function (z) { S.boardN = (S.boardN || 0) + 1; K.zsay(z, THEORIES[(S.boardN - 1) % THEORIES.length]); if (S.boardN === THEORIES.length) K.egg('theory-board'); } });
    // the lake: glowfish (gold since the star), the jetty, the coracle
    var lc = K.iso(LAKE.cx - 1, LAKE.cy + 1);
    S.fish = []; for (i = 0; i < 6; i++) S.fish.push(K.reg(sc.add.image(0, 0, K.tex('gh-fish', HA.glowfish(true).c)).setScale(2).setDepth(-990)));
    S.fishGlow = K.glow(lc.x, lc.y, 260, 90, '224,188,84');
    K.zone('lake', lc.x, lc.y, 240, 100, { label: 'The underground lake', pri: 2, act: function (z) {
      K.sight('glowfish'); K.zsay(z, 'The underground lake, black and perfectly still. Under the surface, glowfish drift. They have always glowed blue, the gatekeepers say; every dwarf knows that. But since the night the star came down, every one of them has glowed gold.'); clueTry('golden-fish');
    } });
    K.put('jetty-post', GW.NorthArt.lantern(), JETTY[0] + 0.2, JETTY[1] + 0.2);
    S.coracle = K.put('coracle', HA.coracle(), L.coracle[0], L.coracle[1], K.depth(L.coracle[0], L.coracle[1]));
    var cop = K.iso(L.coracle[0], L.coracle[1]);
    K.zone('coracle', cop.x, cop.y - 16, 50, 30, { label: 'A coracle', pri: 7, act: function (z) {
      S.spin = 3000; S.coracleN = (S.coracleN || 0) + 1;
      K.zsay(z, S.coracleN === 1 ? 'You give the little round boat a push. It does not go anywhere. It turns, very slowly, in a perfect circle, and comes back to exactly where it started, facing you. Coracles are like that. Dwarves love them for it.' : 'Round and round, slowly. A coracle only knows one way to go.');
      if (S.coracleN === 1) K.egg('coracle-spin');
    } });
    // the houses: lantern shop, guest house, gatekeepers' lodge
    var BT = NA.bothy();
    [[L.shop, 'hold-lanterns', 'The lantern shop', 'A workshop window full of lanterns. A sign: "LANTERNS. MENDED. MADE. MARVELLED AT."'], [L.guest, 'hold-guesthouse', 'The guest house', 'A neat stone house with a neat stone sign: "GUESTS. (GRUDGINGLY.)"'], [L.lodge, 'hold-gatelodge', 'The gatekeepers\' lodge', 'Two doorbells. Two doormats. Two of everything.']].forEach(function (b) {
      K.put('house-' + b[1], BT, b[0].gx, b[0].gy, K.depth(b[0].gx + BT.A / 2, b[0].gy + BT.B / 2));
      var d = K.iso(b[0].gx + BT.door.a, b[0].gy + BT.door.b);
      K.zone('door-' + b[1], d.x, d.y - 26, 40, 48, { label: b[2] + ' · tap to go in', pri: 5, act: function (z) { K.goIn(b[1], z, b[3]); } });
    });
    // the great stair (roped off), the great door, the waystone home
    S.ropeImg = K.put('rope', HA.rope(), L.rope[0], L.rope[1]);
    var rp = K.iso(L.rope[0], L.rope[1]);
    K.zone('stair', rp.x, rp.y - 60, 110, 100, { label: 'The great stair down', pri: 4, act: function (z) {
      if (hold().deepsOpen && hold().deepsOpen()) { K.zsay(z, 'Down the great stair, a thousand steps, into the warm orange light. "Thank you, Ketil," you say, at step four hundred. Everybody does.'); RT.hopTo('GateHall', 'Deeps', 'GateHall>Deeps', 'stair'); return; }
      if (hold().canAgree && hold().canAgree() && keepersOn(S.t)) { agree(K, z); return; }
      K.zsay(z, ['The great stair, going down and down into a warm orange glow, roped off. A sign on the rope: "THE DEEPS: SHUT FOR... REASONS." From far below comes the ring of hammers, and a smell like hot metal and toast.', 'You lean over the rope. Far below, something glows gold, and hums. "NO LEANING," say both gatekeepers at once. "Find out what the old statue\'s holding," mutters Dorrit, "and what the fish know," mutters Hamm, "and MAYBE," they say together, "we\'ll agree on something." They glare at each other for saying it together.'][(S.stairN = ((S.stairN || 0) + 1)) % 2]);
    } });
    var dp = K.iso(L.door[0], L.door[1]);
    K.zone('door-out', dp.x - 30, dp.y - 80, 90, 120, { label: 'The great door · back down the Corkscrew', pri: 4, act: function (z) { K.zsay(z, 'Out through the little door in the great door, into the wind and the light, and all the way down the Corkscrew.'); RT.hopTo('GateHall', 'Corkscrew', 'GateHall>Corkscrew', 'lift'); } });
    // v41: the goat-cart down the mountain (once you have been to the Star Chamber)
    S.cart = K.creature('goatcart', HA.goatCart(), 7.4, 18.6); S.cart.zh = 30;
    S.cart.zone = K.zone('cart', 0, 0, 140, 50, { label: 'The goat-cart · down the mountain', pri: 6, act: function (z) {
      K.zsay(z, 'The three Hat Goats, harnessed to a little cart, waiting by the door. You climb in. Out through the great door and down the mountain you go, the Corkscrew in one long rattling slide, all the way to Applecross Hill.'); RT.hopTo('GateHall', 'Orchard', 'Hold>Orchard', 'north');
    } });
    K.place(S.cart, 7.4, 18.6);
    K.put('waystone', HA.waystone(), L.way[0], L.way[1]);
    var wp = K.iso(L.way[0], L.way[1]);
    K.zone('waystone', wp.x, wp.y - 36, 50, 60, { label: 'The waystone · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, 'A carved waystone. Its runes say: "GRIFFINWOOD: DOWN. ALL THE WAY DOWN. MIND THE ROCKS." You set off home.'); K.home(); } });
    // the dwarves
    var PAL = {
      dorrit: { coat: 0x3a5a8a, beard: 0xd8d8d0, helm: 0x8a8a96, crest: 0xe0bc54, trim: 0xe0bc54, skin: 0xd8a070 },
      hamm: { coat: 0x8a3a3a, beard: 0x3a2a1a, helm: 0x8a6a2a, crest: 0xc83a3a, trim: 0xe0bc54, skin: 0xc89060 },
      brannoc: { coat: 0x5a6a8a, beard: 0xb05a2a, helm: 0x8a8a96, crest: 0xe0bc54, trim: 0x4a5a7a, skin: 0xd8a070 },
      s0: { coat: 0x5a7a3a, beard: 0xc8a040, helm: 0x6a4a2a, crest: 0x8a6a2a, skin: 0xd8a888 },
      s1: { coat: 0x7a4a8a, beard: 0x8a8a8a, helm: 0x5a5a66, crest: 0x6ad8e8, skin: 0xc89070 },
      s2: { coat: 0x8a6a2a, beard: 0x6a3a2a, helm: 0x7a3a3a, crest: 0xe0bc54, skin: 0xd8a070 }
    };
    S.dw = {};
    ['dorrit', 'hamm', 'brannoc'].forEach(function (id) { var c = K.creature('gh-' + id, HA.dwarf(PAL[id]), L[id][0], L[id][1]); S.dw[id] = c; c.id = id; });
    S.sellers = [0, 1, 2].map(function (j) { var c = K.creature('gh-s' + j, HA.dwarf(PAL['s' + j]), L.sellers[j][0][0], L.sellers[j][0][1]); c.leg = 0; c.wait = 2000 + j * 1500; return c; });
    var DUO = ['"HALT!" say both gatekeepers at once. They look at each other. "I said halt." "I said halt first." "You said it second." "We said it together." "Then it doesn\'t count." "Then HALT again." "HALT!" ...You are, by now, very halted.',
      'Dorrit: "Welcome to the hold." Hamm: "Grudgingly." Dorrit: "We don\'t say grudgingly to guests, Hamm." Hamm: "I said it grudgingly."',
      'Dorrit: "The star\'s in the Deeps. I\'ve seen the glow." Hamm: "That\'s the forges." Dorrit: "The forges don\'t HUM, Hamm." Hamm: "They do if you\'re happy." Dorrit: "Nobody\'s ever been that happy."',
      'Hamm: "Stars don\'t fall. Stars are holes in the sky, everyone knows that." Dorrit: "Then what fell?" Hamm: "...A hole." Dorrit: "A HOLE can\'t FALL." Hamm: "This one did."',
      'Dorrit: "Forty years we\'ve stood here." Hamm: "Forty-one." Dorrit: "Forty." Hamm: "You weren\'t counting the first year." Dorrit: "The first year we were sitting down."'];
    S.duoN = 0;
    ['dorrit', 'hamm'].forEach(function (id) {
      var c = S.dw[id]; c.zone = K.zone('dw-' + id, 0, 0, 40, 50, { label: id === 'dorrit' ? 'Dorrit Ironmantle' : 'Hamm Stonebuckle', pri: 8, act: function (z) {
        if (hold().canAgree && hold().canAgree() && !(hold().deepsOpen && hold().deepsOpen())) { agree(K, z); return; }
        S.duoN++; S.talkT = 2600; K.zsay(z, DUO[(S.duoN - 1) % DUO.length]); if (S.duoN === 1) K.egg('gatekeeper-halt');
        K.info(id, id === 'dorrit' ? 'Dorrit Ironmantle' : 'Hamm Stonebuckle', 'Gatekeeper of the hold (dwarf)', 'At the great stair, arguing with ' + (id === 'dorrit' ? 'Hamm' : 'Dorrit'));
      } }); c.zh = 46;
    });
    S.dw.brannoc.zone = K.zone('dw-brannoc', 0, 0, 40, 50, { label: 'Brannoc Flintbeard', pri: 8, act: function (z) {
      K.zsay(z, ['"Hm. You made it, then." Brannoc Flintbeard folds his arms. "Don\'t touch the statues. Don\'t lean on the rope. Don\'t ask Dorrit and Hamm anything. Anything at all."', '"The star? Never heard of it." He looks, very quickly, at the great stair, and back. "...My theory? It\'s lonely. That\'s my theory. Don\'t tell anyone."', '"That lantern of yours. Old work. Older than any of us. Show it to the lantern-maker. She\'ll want to see it."'][(S.brN = ((S.brN || 0) + 1)) % 3]);
      K.info('brannoc', 'Brannoc Flintbeard', 'Doorwarden of the hold (dwarf)', 'Inside the great door, arms folded');
    } }); S.dw.brannoc.zh = 46;
    S.sellers.forEach(function (c, j) { c.zone = K.zone('dw-s' + j, 0, 0, 36, 46, { label: 'A stallholder', pri: 7, lines: [['"Lanterns! Hm. Buying or looking? Looking costs extra."', '"My theory? The star wanted a lantern. They all do, sooner or later."'], ['"Crystals! Blue for sulking, gold for reading. You look like a reader. Or a sulker."', '"My theory? It came down to see the forges. Everyone wants to see the forges."'], ['"Moths, mostly. And lanterns. Mostly moths."', '"My theory? It\'s a goat. Don\'t tell Hamm I said so."']][j] }); c.zh = 44; K.place(c, L.sellers[j][0][0], L.sellers[j][0][1]); });
    // moths round the chandelier and the stalls, a cave cricket by the crystals
    S.moths = []; for (i = 0; i < 6; i++) S.moths.push(K.reg(sc.add.image(0, 0, K.tex('gh-moth0', HA.moth(0).c)).setScale(2).setDepth(K.depth(30, 30) + 102)));
    S.mothKeys = [K.tex('gh-moth0', HA.moth(0).c), K.tex('gh-moth1', HA.moth(1).c)];
    S.mothZone = K.zone('moths', cp.x, cp.y - 260, 160, 80, { label: 'Moths round the chandelier', pri: 3, act: function (z) { K.sight('hall-moth'); K.zsay(z, 'Lantern moths, dozens of them, going round and round the great chandelier. They love lanterns. A hall full of lanterns is a great deal for a moth to love. They look exhausted and delighted.'); } });
    var ck = K.iso(L.cricket[0], L.cricket[1]); S.cricket = K.reg(sc.add.image(ck.x, ck.y, K.tex('gh-cricket', HA.cricket().c)).setOrigin(0.5, 1).setScale(2).setDepth(K.depth(L.cricket[0], L.cricket[1]) + 2));
    K.zone('cricket', ck.x, ck.y - 10, 40, 30, { label: 'Chirping', pri: 6, act: function (z) { K.sight('cave-cricket'); K.zsay(z, 'A cave cricket, chirping. If you listen, it chirps exactly in time with a faint ringing from far below: the forge hammers in the Deeps. It has been keeping time for them its whole life. Nobody asked it to.'); } });
  }
  function hold() { return GW.Hold || {}; }
  // v40: Dorrit and Hamm agree, for the first time in forty years, and unhook the rope
  function agree(K, z) {
    var S = K.S; S.talkT = 4000;
    K.zsay(z, 'The gatekeepers start to argue, as usual, and then stop. Dorrit looks at you. "...You\'ve seen what the old statue\'s holding." Hamm: "And the fish." A long, long pause. Then, both at once: "...Let them down." They look at each other in horror. "We AGREED." "We agreed." "Don\'t tell ANYONE." And together, very carefully, they unhook the rope.');
    if (hold().openDeeps) hold().openDeeps(); K.egg('they-agreed'); if (S.ropeImg) S.ropeImg.setVisible(false);
  }
  GH._agree = agree;
  function clueTry(id) { try { if (GW.StarMystery) GW.StarMystery.clue(id); } catch (e) { /* optional */ } }

  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), day = win(t, 0.30, 0.70);
    S.shaft.setAlpha(day ? 0.22 + 0.05 * Math.sin(time * 0.001) : 0); S.shaftFloor.setAlpha(day ? 0.3 : 0);
    S.chandGlow.setAlpha(0.55 + 0.08 * Math.sin(time * 0.003)); S.chand.y = S.chand.y;
    S.lampGlows.forEach(function (gl, j) { gl.setAlpha(0.5 + 0.08 * Math.sin(time * 0.004 + j)); });
    // the glowfish drift in the lake, gold
    S.fish.forEach(function (f, j) { var k = time * 0.00025 + j * 1.1, p = K.iso(LAKE.cx + Math.cos(k + j) * (1.2 + j * 0.45), LAKE.cy + Math.sin(k * 1.3 + j) * (1.0 + j * 0.5)); f.setPosition(p.x, p.y).setFlipX(Math.sin(k + j) > 0).setAlpha(0.75 + 0.25 * Math.sin(time * 0.003 + j)).setVisible(S.active); });
    S.fishGlow.setAlpha(0.18 + 0.06 * Math.sin(time * 0.002));
    // the coracle turns when pushed
    if (S.spin > 0) { S.spin -= dt; S.coracle.setFlipX(Math.floor(S.spin / 400) % 2 === 1); } else S.coracle.setFlipX(false);
    // gatekeepers (with the talk frame when tapped), Brannoc (inside at his hours), stallholders
    if (S.talkT > 0) S.talkT -= dt;
    var on = keepersOn(t);
    ['dorrit', 'hamm'].forEach(function (id, j) { var c = S.dw[id]; K.place(c, L[id][0], L[id][1]); c.img.setFlipX(j === 1).setTexture(S.talkT > 0 && Math.floor(S.talkT / 500) % 2 === j ? c.keys.talk[0] : c.keys.idle[Math.floor((time + j * 900) / 1400) % 2]).setVisible(on); c.zone.off = !on; });
    var B = S.dw.brannoc, bi = brannocIn(t); K.place(B, L.brannoc[0], L.brannoc[1]); B.img.setTexture(B.keys.idle[Math.floor(time / 1800) % 2]).setVisible(bi); B.zone.off = !bi;
    var so = sellersOn(t);
    S.sellers.forEach(function (c, j) { K.walkBetween(c, L.sellers[j], dt, 0.0007, 3500 + j * 900); c.img.setTexture(c.moving ? c.keys.walk[Math.floor(time / 220) % 2] : c.keys.idle[0]).setVisible(so); c.zone.off = !so; });
    // moths
    var cp = K.iso(L.chand[0], L.chand[1]);
    S.moths.forEach(function (m, j) { var k = time * 0.0022 + j * 1.05; m.setPosition(cp.x + Math.cos(k) * 70, cp.y - 256 + Math.sin(k) * 14 + Math.sin(k * 3) * 4).setTexture(S.mothKeys[Math.floor(time / 90 + j) % 2]); });
    S.ropeImg.setVisible(!(hold().deepsOpen && hold().deepsOpen()));
    var cv = !!(hold().visited && hold().visited()); S.cart.img.setVisible(cv); S.cart.zone.off = !cv;
  }
  function ambient(K) { var S = K.S, t = tm(S.t), night = !win(t, 0.24, 0.78); S.wash.setTint(night ? 0x1a1430 : 0x2a1e18).setAlpha(night ? 0.22 : 0.12).setBlendMode(0); }
  function list(K) {
    var S = K.S, t = tm(S.t), out = [];
    if (keepersOn(t)) { out.push({ id: 'dorrit', name: 'Dorrit Ironmantle', role: 'Gatekeeper of the hold (dwarf)', activity: 'At the great stair, arguing with Hamm' }); out.push({ id: 'hamm', name: 'Hamm Stonebuckle', role: 'Gatekeeper of the hold (dwarf)', activity: 'At the great stair, arguing with Dorrit' }); }
    if (brannocIn(t)) out.push({ id: 'brannoc', name: 'Brannoc Flintbeard', role: 'Doorwarden of the hold (dwarf)', activity: 'Inside the great door, arms folded' });
    if (sellersOn(t)) out.push({ id: '', name: 'The stallholders', role: 'Lantern sellers (dwarves)', activity: 'Selling lanterns in the market, gruffly' });
    return out;
  }
})();
