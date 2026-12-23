/* Griffinwood Village - js/crossways.js  (v43)  Underneath, part 1: the Crossways
 * Under Griffinwood, three secret ways down meet in one lamp-lit junction: the village well (a ladder down a brick shaft; the bucket
 * ride), the castle vault (stone steps up to a loose flagstone) and the Academy library (wooden steps up behind a swinging bookcase).
 * The walls are old brick at the foot (somebody built these), timber-propped, with the village's tree roots hanging from the ceiling.
 * The mole folk live here: polite, very short-sighted, and tidy. Their railway runs one line, east, toward the Glowcap Caverns
 * (closed in v43: MUSHROOMS ON THE LINE; v44 opens it once you have found all three ways down).
 * Rooms (js/interior-under.js): the station office, Tuppence Delve's tea burrow, the old toolroom.
 * People (moles, drawn by GW.UnderArt.mole): Mr Burrowby Velvet, the stationmaster (on the platform 0.25-0.85, in his office
 *   otherwise); Nutmeg (about the tunnels 0.30-0.80, home in the tea burrow otherwise); the tidy crew, two moles (0.22-0.82).
 * Mystery "Who Dug the Tunnels?" (js/under-ui.js): clues house-names, sideways-rope here; small-pick in the toolroom.
 * Eggs: all-three-ways, organised-worms, tunnel-theories (+ bucket-ride, loose-flagstone, swinging-bookcase at the three ways in,
 *   and lost-property, extra-cup, toolroom-tally in the rooms). Creatures (Bestiary 'under'): glow-worm, bookworm, well-frog.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var COLS = 24, ROWS = 20, OX = 140000;
  var CROSS = [10.6, 10.0];
  var PATHS = [
    [[1.6, 5.8], [4.2, 6.6], [8.0, 8.6], CROSS],                       // from the well
    [[1.2, 13.2], [5.0, 12.4], CROSS],                                 // from the vault
    [[6.2, 0.6], [7.0, 4.2], CROSS],                                   // from the library
    [CROSS, [13.4, 7.2], [14.4, 4.6], [16.8, 4.8]],                    // to the station and the platform
    [CROSS, [7.4, 14.0], [4.6, 17.6]],                                 // to the tea burrow
    [CROSS, [15.0, 12.6], [20.6, 14.6]]                                // to the old toolroom
  ];
  var ROAD = PATHS[0];
  var RAIL = { gx: 19.0, y0: -0.4, y1: 7.6 };
  var L = {
    station: { gx: 13.4, gy: 2.2 }, tea: { gx: 3.6, gy: 15.6 }, tool: { gx: 19.6, gy: 12.6 },
    sign: [11.4, 9.2], board: [13.0, 11.2], worms: [7.6, 13.6], pool: [2.2, 5.0], frog: [3.4, 4.6], rope: [0.9, 8.0], platform: [17.4, 4.4],
    cart: [19.0, 3.4], closed: [19.0, 1.4], bookworm: [6.8, 1.0], burrowby: [17.0, 5.6],
    pip: [[9.4, 11.4], [12.6, 8.2], [5.8, 9.4], [12.2, 14.0]],
    crew: [[[3.6, 10.6], [7.0, 8.2], [5.2, 6.6]], [[14.6, 15.8], [16.8, 11.0], [12.4, 16.8]]],
    lamps: [[3.4, 8.8], [8.6, 6.2], [9.0, 12.4], [14.0, 9.4], [16.4, 8.2], [6.0, 15.0], [17.4, 12.8], [4.8, 11.8], [21.6, 6.0]]
  };
  function railD(u, v) { return (v >= RAIL.y0 && v <= RAIL.y1) ? Math.abs(u - RAIL.gx) : 9; }
  function pathD(K, u, v) { var d = 9; PATHS.forEach(function (p) { d = Math.min(d, K.segDist(u, v, p)); }); return d; }
  function inHouse(gx, gy, pad) { pad = pad || 0; return [L.station, L.tea, L.tool].some(function (b) { return gx > b.gx - pad && gx < b.gx + 1.9 + pad && gy > b.gy - pad && gy < b.gy + 1.7 + pad; }); }
  function platformOn(t) { return win(t, 0.25, 0.85); }
  function pipOut(t) { return win(t, 0.30, 0.80) && !(GW.Under && GW.Under.pipUp && GW.Under.pipUp(t)); }
  function crewOn(t) { return win(t, 0.22, 0.82); }
  function UN() { return GW.Under || {}; }
  function dig(id) { try { if (GW.DigMystery) GW.DigMystery.clue(id); } catch (e) { /* optional */ } }

  RT.CARDS['Under>Crossways'] = ['Underneath \u00b7 The Crossways', 'Down into the warm dark. It smells of earth, and lamp oil, and toast.'];
  RT.CARDS['Glowcap>Crossways'] = ['Back to the Crossways', 'The cart rattles home, past the mushrooms, into the lamplight.'];

  var CX = GW.Crossways = RT.kit({
    name: 'Crossways', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'cw', amb: 'north', snow: 0, rumour: 'under-crossways',
    BOUNDS: { x: OX - 700, y: -560, w: 1560, h: 1340 },
    title: 'The Crossways', role: 'Underneath Griffinwood', blurb: 'Three ways down, one junction, and a great many very polite moles.',
    start: { well: [2.8, 6.4], vault: [1.6, 13.4], library: [6.4, 1.6], rail: [18.0, 6.2], east: [2.8, 6.4], west: [2.8, 6.4], south: [2.8, 6.4] },
    tints: {}, indoors: true,
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function (K, o) {
      if (GW.UnderUI) GW.UnderUI.show('Crossways');
      var way = o && o.from; K.S.cameFrom = way;
      if ((way === 'well' || way === 'vault' || way === 'library') && !(GW.Under && GW.Under._curtainAt && Date.now() - GW.Under._curtainAt < 5000)) { var Wy = UN().WAYS && UN().WAYS[way]; RT.card('Underneath \u00b7 The Crossways', { well: 'Down and down in the bucket, into the warm dark.', vault: 'Under the flagstone, down the cold steps, into the warm.', library: 'Behind the bookcase, down the wooden steps. Shh.' }[way]); void Wy; }
      if (UN().foundCount && UN().foundCount() >= 3) K.egg('all-three-ways');
    },
    onLeave: function () { if (GW.UnderUI) GW.UnderUI.hide('Crossways'); }
  });
  CX.layout = L; CX.inHouse = inHouse; CX.inWater = function () { return false; };
  function st() { var s = CX._state(); return s && s.t != null ? s.t : 0.4; }
  CX.platformOn = function (t) { return platformOn(t == null ? st() : t); };
  CX.pipOut = function (t) { return pipOut(t == null ? st() : t); };

  function ground(K, u, v, px, py) {
    var IA = K.IA, UA = GW.UnderArt;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x140e0a, 0x18120e, 0x120c08][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x140e0a, 2];
    // the rails: two iron rails on sleepers, running into the east tunnel
    var rd = railD(u, v);
    if (rd < 0.42) { if (Math.abs(rd - 0.26) < 0.05) return [0x8a8a96, 2]; if (Math.floor(v * 3) % 2 === 0) return [0x5a3a20, 2]; return [0x2e221a, 2]; }
    // the wet patch at the bottom of the well
    var wd = Math.hypot(u - L.pool[0], (v - L.pool[1]) * 1.2); if (wd < 1.9 && IA.h2(px >> 1, py >> 1) < 0.5) return [0x2a2420, 2];
    // old brick paths, herringbone, laid by somebody very tidy, a long time ago
    var pd = pathD(K, u, v);
    if (pd < 0.5) {
      if (pd > 0.42) return [UA.BRICK[0], 2];
      var hu = Math.floor(u * 4), hv = Math.floor(v * 4), her = ((hu + hv) % 4 < 2);
      var c = UA.BRICK[2 + ((hu * 7 + hv * 3) % 3 === 0 ? 1 : 0)]; if ((her ? (u * 4) % 1 : (v * 4) % 1) < 0.12) c = UA.BRICK[0];
      return [c, 2];
    }
    // packed earth, warm brown, with pebbles and the odd root
    var f = IA.fbm(u * 0.5 + 4, v * 0.5 + 9), e = UA.EARTH[2 + (f > 0.58 ? 1 : 0)];
    if (IA.h2(px >> 1, py >> 1) < 0.06) e = UA.EARTH[1];
    var h = IA.h2(px, py); if (h < 0.004) e = 0x8a7a5a;
    return [e, 2];
  }

  var CW = 724, CH = 452, COX = 330, COY = 260;
  function wallL(b, up) { return [COX - b * 16, COY + b * 8 - (up || 0)]; }     // a point on the left back wall (the gx = 0 edge), half-res
  function wallR(a, up) { return [COX + a * 16, COY + a * 8 - (up || 0)]; }     // a point on the right back wall (the gy = 0 edge)
  var PLAQ = [{ w: 'L', at: 7.6, name: 'THE BAKERY' }, { w: 'L', at: 10.6, name: 'THE SMITHY' }, { w: 'R', at: 3.0, name: 'THE MILL' }, { w: 'R', at: 10.4, name: 'THE INN' }, { w: 'R', at: 14.6, name: 'THE GREEN' }];
  function build(K) {
    var S = K.S, UA = GW.UnderArt, HA = GW.HoldArt, sc = S.scene, i;
    S.L = L;
    var mw = wallL(4.2), mv = wallL(13.2), ml = wallR(6.2), mr = wallR(19.0);
    var plaq = PLAQ.map(function (p) { return p.w === 'L' ? wallL(p.at, 64) : wallR(p.at, 64); });
    var CV = UA.tunnel({ key: 'cross', W: CW, H: CH, ox: COX, oy: COY - 1, mouths: [[mw[0], mw[1], 'well'], [mv[0], mv[1], 'vault'], [ml[0], ml[1], 'library'], [mr[0], mr[1], 'rail']], plaques: plaq });
    K.putAt('cavern', CV, K.OX, -2, -1050);
    function wp(p) { return { x: K.OX + (p[0] - COX) * 2, y: -2 + (p[1] - COY + 1) * 2 }; }   // half-res wall point -> world
    // daylight down the well shaft; lamps; glow-worms on the ceiling
    var wl = wp(mw); S.wellLight = K.glow(wl.x, wl.y - 110, 40, 120, '255,248,220'); S.wellFloor = K.glow(wl.x + 20, wl.y + 30, 90, 40, '255,248,220');
    S.lampGlows = L.lamps.map(function (lp) { K.put('lamp', UA.lamp(), lp[0], lp[1]); var g = K.iso(lp[0], lp[1]); return K.glow(g.x + 4, g.y - 62, 60, 60, '200,240,170'); });
    S.worms = []; for (i = 0; i < 40; i++) { var gx = K.OX + (IA_h(i, 3) - 0.5) * 1300, gy = -420 + IA_h(3, i) * 260 + Math.abs(gx - K.OX) * 0.25; S.worms.push(K.reg(sc.add.image(gx, gy, K.tex('cw-gw', UA.glowworm().c)).setScale(2).setDepth(-1040))); }
    function IA_h(a, b) { return K.IA.h2(a, b); }
    K.zone('glowworms', K.OX + 60, -330, 320, 120, { label: 'Lights on the ceiling', pri: 1, act: function (z) { K.sight('glow-worm'); K.zsay(z, 'The ceiling is full of tiny green lights: glow-worms, hundreds of them, hanging on silk threads among the roots. The moles call them the night sky. None of the moles has ever seen the other one.'); } });
    // the three ways up
    function wayZone(id, p, w, h, way, label) {
      var q = wp(p);
      K.zone(id, q.x, q.y - h / 2, w, h, { label: label, pri: 4, act: function (z) {
        var found = UN().found && UN().found(way);
        K.zsay(z, found ? { well: 'Up the ladder, rung after rung, toward the round bright sky, and out over the rim of the well.', vault: 'Up the cold stone steps, a shove, and the loose flagstone lifts into the castle vault.', library: 'Up the wooden steps. A click, a creak, and the bookcase swings you back into the library. Shh.' }[way]
          : { well: 'A ladder up a round brick shaft, to a little disc of sky. You climb and climb, and pop out over the rim of the village well. So that\'s where that goes.', vault: 'Cold stone steps going up to a flat stone ceiling. You push. It lifts: a loose flagstone, and you climb out into the castle\'s treasure vault. So that\'s where that goes.', library: 'Wooden steps going up behind the backs of a lot of books. A latch. You lift it, and a whole bookcase swings open into the Academy library. So that\'s where that goes.' }[way]);
        if (UN().find) UN().find(way);
        setTimeout(function () { if (UN().up) UN().up(way); }, 1200);
      } });
    }
    wayZone('up-well', mw, 70, 150, 'well', 'Up the ladder \u00b7 the village well');
    wayZone('up-vault', mv, 64, 110, 'vault', 'Up the stone steps \u00b7 the castle vault');
    wayZone('up-library', ml, 64, 110, 'library', 'Up the wooden steps \u00b7 the Academy library');
    // the bottom of the well: the pool, the frog, the old sideways rope
    K.put('pool', UA.pool(), L.pool[0], L.pool[1], K.depth(L.pool[0] - 1, L.pool[1] - 1));
    var pp = K.iso(L.pool[0], L.pool[1]);
    K.put('bucket', UA.bucket(), L.pool[0] + 0.6, L.pool[1] + 0.9);
    S.frog = K.creature('frog', { frames: { idle: [UA.frog(0), UA.frog(1)] } }, L.frog[0], L.frog[1]); S.frog.zh = 20;
    K.zone('pool', pp.x, pp.y - 10, 130, 40, { label: 'The bottom of the well', pri: 3, act: function (z) {
      K.sight('well-frog');
      K.zsay(z, ['The bottom of the well: a round pool, very clear, with a little round sky floating in it. A well-frog sits on the rim. It has heard every wish ever dropped down this well, and it is far too polite to say which ones came true.', 'A coin glints in the pool. Then another. Then about a thousand. The moles never take them. "Not ours," says a sign, in mole handwriting, which is very big. "WISHES. DO NOT TOUCH."', 'The well-frog blinks at you, slowly. Then it says "ribbit," very quietly, the way you might say "well, hello."'][(S.poolN = ((S.poolN || 0) + 1)) % 3]);
    } });
    K.put('rope', UA.rope(), L.rope[0], L.rope[1]);
    var rp = K.iso(L.rope[0], L.rope[1]);
    K.zone('rope', rp.x, rp.y - 12, 110, 34, { label: 'An old rope', pri: 5, act: function (z) {
      K.zsay(z, 'A second rope comes down the well beside the bucket rope: far older, grey, knotted, and it does not go up. At the bottom it runs sideways, along the wall, through iron rings, into the tunnels. Long ago, somebody down here pulled water from the well. From underneath.'); dig('sideways-rope');
    } });
    // the painted house names on the walls
    PLAQ.forEach(function (p, j) {
      var q = wp(plaq[j]);
      K.zone('plaque' + j, q.x, q.y - 4, 56, 30, { label: 'A painted sign', pri: 6, act: function (z) {
        K.zsay(z, 'An old painted sign on the wall, faded almost away: "' + p.name + ' \u2191". ' + ['Right above it, far overhead, is the real one. The moles checked. They knocked.', 'The arrow points straight up. Whoever painted it knew exactly where the ' + p.name.slice(4).toLowerCase() + ' was. Or where it was going to be.', 'Under the name, very small: a little griffin, wings up.'][j % 3]);
        S.plaqN = (S.plaqN || 0) + 1; if (S.plaqN >= 2) dig('house-names');
      } });
    });
    // the railway: rails, the platform, a parked cart, the sign, the east tunnel
    K.put('platform', HA.platform(), L.platform[0], L.platform[1]);
    S.cart = K.creature('cart', HA.cart(), L.cart[0], L.cart[1]); S.cart.zh = 30;
    S.closed = K.put('closed', UA.closedSign(), L.closed[0], L.closed[1]);
    var cpz = K.iso(L.cart[0], L.cart[1]);
    S.cart.zone = K.zone('cart', cpz.x, cpz.y - 24, 70, 44, { label: 'The Underneath Railway', pri: 5, act: function (z) { ride(K, z); } });
    var mrw = wp(mr);
    K.zone('tunnel-east', mrw.x, mrw.y - 40, 70, 80, { label: 'The east tunnel', pri: 3, act: function (z) { ride(K, z); } });
    // the burrows
    [[L.station, 'red', 'under-station', 'The station office', 'A round red door with a brass plate: "STATION. KNOCK. (LOUDLY. WE ARE MOLES.)"'],
     [L.tea, 'green', 'under-teaburrow', 'The tea burrow', 'A round green door, a smell of toast, and a sign: "TEA. ALWAYS."'],
     [L.tool, 'old', 'under-toolroom', 'The old toolroom', 'An old timber door in a brick arch, older than anything else down here. A sign, in mole writing: "TOOLROOM. VERY OLD. NOT OURS. KEPT TIDY ANYWAY."']].forEach(function (b) {
      var BW = UA.burrow(b[1]); K.put('burrow-' + b[2], BW, b[0].gx, b[0].gy, K.depth(b[0].gx + BW.A / 2, b[0].gy + BW.B / 2));
      var d = K.iso(b[0].gx + BW.door.a, b[0].gy + BW.door.b);
      K.zone('door-' + b[2], d.x, d.y - 22, 40, 44, { label: b[3] + ' \u00b7 tap to go in', pri: 5, act: function (z) { K.goIn(b[2], z, b[4]); } });
      var ch = K.iso(b[0].gx + BW.chim.a, b[0].gy + BW.chim.b); S.smoke = S.smoke || []; S.smoke.push({ x: ch.x, y: ch.y - BW.chim.z * 2 });
    });
    S.puffs2 = []; for (i = 0; i < 6; i++) S.puffs2.push(K.reg(sc.add.image(0, 0, K.tex('cw-steam', HA.steam().c)).setScale(2).setDepth(K.depth(30, 30))));
    // the signpost at the crossing, the theory board, the worm crossing
    K.put('sign', UA.signpost(4), L.sign[0], L.sign[1]);
    var sp = K.iso(L.sign[0], L.sign[1]);
    K.zone('sign', sp.x, sp.y - 70, 70, 100, { label: 'The signpost', pri: 6, act: function (z) {
      var n = UN().foundCount ? UN().foundCount() : 0;
      K.zsay(z, 'THE CROSSWAYS. Four arms: "UP: THE WELL." "UP: THE CASTLE (MIND THE LOOT)." "UP: THE ACADEMY (SHH)." "EAST: THE LINE." Somebody has pinned a card under it: "WAYS DOWN FOUND: ' + n + ' OF 3." ' + (n >= 3 ? 'Under that, a gold star, stuck on very carefully by a mole.' : 'A mole has added: "THERE ARE THREE. KEEP LOOKING. UP THERE."'));
      if (n >= 3) K.egg('all-three-ways');
    } });
    K.put('board', UA.board(), L.board[0], L.board[1]);
    var THEORIES = ['A chalkboard: "WHO DUG THESE TUNNELS? THEORIES WELCOME." First theory, in huge mole letters: "WORMS. BUT ORGANISED." - the tidy crew.', 'Second: "VERY TIDY GIANTS." - Tuppence Delve. Under it: "GIANTS ARE NOT TIDY." Under that: "THESE ONES WERE."', 'Third: "THE RAILWAY. IT DUG ITSELF, TO GET TO WORK ON TIME." - B. Velvet, Stationmaster. Under it, in another hand: "the railway is not alive, Burrowby."', 'Fourth, very small and neat, low down where a small mole could reach: "people. from up there. i think they were scared, and then they weren\'t. - Nutmeg"', 'At the very bottom, so faint it might have been here before the moles: a little chalk griffin, and the word "SOON."'];
    var bp = K.iso(L.board[0], L.board[1]);
    K.zone('board', bp.x, bp.y - 50, 60, 70, { label: 'The theory board', pri: 6, act: function (z) { S.boardN = (S.boardN || 0) + 1; K.zsay(z, THEORIES[(S.boardN - 1) % THEORIES.length]); if (S.boardN === THEORIES.length) K.egg('tunnel-theories'); } });
    S.wormImg = K.put('worms', UA.worms(0), L.worms[0], L.worms[1]); S.wormKeys = [K.tex('cw-worms0', UA.worms(0).c), K.tex('cw-worms1', UA.worms(1).c)];
    var wmp = K.iso(L.worms[0], L.worms[1]);
    K.zone('worms', wmp.x, wmp.y - 10, 90, 30, { label: 'Earthworms, crossing', pri: 7, act: function (z) {
      S.wormN = (S.wormN || 0) + 1;
      if (S.wormN === 3) { K.zsay(z, 'You wait for the worms to cross. They wait for you to cross. Nobody moves. Then the last worm waves its tiny flag, the whole queue stops, and lets you through, in perfect order. The moles were right: worms, but organised.'); K.egg('organised-worms'); return; }
      K.zsay(z, ['Five earthworms crossing the brick path in a perfectly straight line, nose to tail. The last one is carrying a tiny flag.', 'A sign at the side of the path, mole-sized: "WORM CROSSING. GIVE WAY." The worms are definitely giving way to each other. Very politely. Slowly.'][(S.wormN - 1) % 2]);
    } });
    // a bookworm at the foot of the library steps
    S.bw = K.creature('bookworm', { frames: { idle: [UA.bookworm(0), UA.bookworm(1)] } }, L.bookworm[0], L.bookworm[1]); S.bw.zh = 20;
    var bwp = K.iso(L.bookworm[0], L.bookworm[1]);
    K.zone('bookworm', bwp.x, bwp.y - 10, 40, 26, { label: 'Something reading', pri: 7, act: function (z) { K.sight('bookworm'); K.zsay(z, 'A bookworm, in tiny spectacles, at the foot of the library steps, reading a fallen page. Bookworms only eat footnotes, and only the boring ones. The Academy library is the best-kept library in the world, and nobody upstairs knows why.'); } });
    // the moles
    var PAL = { burrowby: { coat: 0x2a3a6a, cap: 0x2a3a6a }, pip: { coat: 0xd8a040, small: true }, crew0: { cap: 0xd88a30, apron: 0x8a7a5a }, crew1: { cap: 0xd88a30, apron: 0x6a8a5a } };
    S.bur = K.creature('burrowby', UA.mole(PAL.burrowby), L.burrowby[0], L.burrowby[1]); S.bur.zh = 40;
    S.bur.zone = K.zone('burrowby', 0, 0, 40, 46, { label: 'Mr Burrowby Velvet, stationmaster', pri: 8, act: function (z) {
      if (GW.Rail && GW.Rail.open()) { K.zsay(z, ['"Four stops! FOUR! Crossways, Glowcaps, Mill Lane and the TOP. I have had to buy a longer timetable."', '"The Griffinwood service departs about now. It has never once been late. Nor early. Nor has it ever been possible to tell."', '"A station by the fountain. In the actual air. I went up for the opening. I thanked the sky. It seemed only polite."'][(S.burN = ((S.burN || 0) + 1)) % 3]); K.info('burrowby', 'Mr Burrowby Velvet', 'Stationmaster of the Underneath Railway (mole)', 'On the platform, very proud indeed'); return; }   // v47
      var open = UN().lineOpen && UN().lineOpen() && GW.Glowcap;
      K.zsay(z, open ? ['"Line\'s open! East to the Glowcaps, one cart, one stop. Mind the mushrooms. They mind you back."', '"Three ways down, all found. You\'re a proper Underneather now. Ride whenever you like. On time, mostly."'][(S.burN = ((S.burN || 0) + 1)) % 2]
        : ['"Burrowby Velvet. Stationmaster." He peers at a spot slightly to your left. "Welcome to the Underneath Railway. One line, one cart, one stationmaster. On time, mostly."', '"Can\'t run the line, I\'m afraid. Mushrooms on it. Lovely folk, the mushrooms. Very slow to move. Very slow to do anything."', '"Found all three ways down yet? The well, the castle, the books? A proper Underneather knows all three. Then perhaps the mushrooms will shift for you."', '"Who dug the tunnels? The railway. Obviously. It dug itself, to get to work." He polishes his spectacles. "...I may be wrong."'][(S.burN = ((S.burN || 0) + 1)) % 4]);
      K.info('burrowby', 'Mr Burrowby Velvet', 'Stationmaster of the Underneath Railway (mole)', 'On the platform, checking a watch he cannot quite see');
    } });
    S.pip = K.creature('pip', UA.mole(PAL.pip), L.pip[0][0], L.pip[0][1]); S.pip.zh = 34; S.pip.wait = 2000;
    S.pip.zone = K.zone('pip', 0, 0, 34, 40, { label: 'Nutmeg Delve', pri: 8, act: function (z) {
      K.zsay(z, ['"Hello! I\'m Nutmeg. Is it true? Up there, the ceiling goes on forever, and it\'s blue, and there\'s a lamp in it too bright to look at?"', '"Gran says the sky is just a story for young moles. But you came down from it. So it\'s real. I KNEW it."', '"When I\'m bigger I\'m going to dig straight up, and up, and up, until I bump the sky. Then I\'ll say hello to it."', '"I don\'t think worms dug the tunnels. Worms don\'t paint signs. I think it was people. People like you."'][(S.pipN = ((S.pipN || 0) + 1)) % 4]);
      K.info('pip', 'Nutmeg Delve', 'A young mole who wants to see the sky', 'Exploring the tunnels');
    } });
    S.crew = [0, 1].map(function (j) { var c = K.creature('crew' + j, UA.mole(PAL['crew' + j]), L.crew[j][0][0], L.crew[j][0][1]); c.wait = 2500 + j * 1700; c.zh = 38;
      c.zone = K.zone('crew' + j, 0, 0, 36, 42, { label: 'The tidy crew', pri: 7, lines: [['"Dig, sweep, dig, sweep. Somebody left these tunnels tidy. We keep them tidy. It\'s only polite."', '"Mind the bricks. Very old, very good bricks. Not ours. We dust them."'], ['"Sweep, sweep. Oh! Sorry. Thought you were a very tall root."', '"My theory? Worms. But organised. Have you SEEN the worm crossing?"']][j] });
      K.place(c, L.crew[j][0][0], L.crew[j][0][1]); return c; });
  }
  // the railway: v44 opens the line (all three ways down found); before that, mushrooms on it
  function ride(K, z) {
    var S = K.S;
    if (GW.Rail && GW.Rail.open()) { K.zsay(z, 'Mr Burrowby blows his whistle, first time, the right way round. Where to?'); GW.Rail.choose('Crossways'); return; }   // v47
    if (UN().lineOpen && UN().lineOpen() && GW.Glowcap && GW.Glowcap.enter) {
      K.zsay(z, 'You climb into the cart. Mr Burrowby blows a whistle, peers at it, and blows it again. Off you go, east, into the dark, faster and faster, and then a soft green glow ahead.');
      RT.hopTo('Crossways', 'Glowcap', 'Crossways>Glowcap', 'rail'); return;
    }
    K.zsay(z, ['The Underneath Railway: one cart, two rails, and a striped sawhorse across the line. A sign: "MUSHROOMS ON THE LINE. SORRY FOR ANY INCONVENIENCE. (THE MUSHROOMS ARE NOT SORRY.)"', 'Far down the east tunnel, a faint green glow, and a smell like the inside of a cupboard after rain. Something, a long way off, is growing.', 'You give the cart a push. It rolls a little way, bumps into the sawhorse, and rolls back. The cart looks at you as if to say: not yet.'][(S.rideN = ((S.rideN || 0) + 1)) % 3]);
  }
  CX._ride = ride;

  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), i;
    S.lampGlows.forEach(function (gl, j) { gl.setAlpha(0.45 + 0.08 * Math.sin(time * 0.003 + j)); });
    var day = win(t, 0.26, 0.74);
    S.wellLight.setAlpha(day ? 0.32 + 0.04 * Math.sin(time * 0.001) : 0.06); S.wellFloor.setAlpha(day ? 0.28 : 0.04);
    S.worms.forEach(function (w, j) { w.setAlpha((day ? 0.45 : 0.9) * (0.6 + 0.4 * Math.sin(time * 0.002 + j * 1.7))); });
    S.wormImg.setTexture(S.wormKeys[Math.floor(time / 500) % 2]);
    S.frog.img.setTexture(S.frog.keys.idle[Math.floor(time / 2600) % 4 === 0 ? 1 : 0]); K.place(S.frog, L.frog[0], L.frog[1]);
    S.bw.img.setTexture(S.bw.keys.idle[Math.floor(time / 700) % 2]); K.place(S.bw, L.bookworm[0], L.bookworm[1]);
    // chimney smoke from the burrows
    S.puffs2.forEach(function (p, j) { var s2 = S.smoke[j % S.smoke.length], k = ((time * 0.0003 + j * 0.37) % 1); p.setPosition(s2.x + Math.sin(k * 5 + j) * 6, s2.y - k * 70).setAlpha(0.4 * (1 - k)).setScale(1.5 + k * 1.5); });
    // the line: cart parked, the sawhorse until the line opens
    var open = !!(UN().lineOpen && UN().lineOpen() && GW.Glowcap);
    S.closed.setVisible(!open);
    S.cart.img.setTexture(S.cart.keys.empty[0]); K.place(S.cart, L.cart[0], L.cart[1]);
    // Burrowby on the platform; Nutmeg about the tunnels; the tidy crew sweeping
    var B = S.bur, on = platformOn(t); K.place(B, L.burrowby[0], L.burrowby[1]); B.img.setTexture(B.keys.idle[Math.floor(time / 1500) % 2]).setVisible(on); B.zone.off = !on;
    var po = pipOut(t), pp = S.pip; K.walkBetween(pp, L.pip, dt, 0.0009, 2600); pp.img.setTexture(pp.moving ? pp.keys.walk[Math.floor(time / 180) % 2] : pp.keys.idle[Math.floor(time / 900) % 2]).setVisible(po); pp.zone.off = !po;
    var co = crewOn(t);
    S.crew.forEach(function (c, j) { K.walkBetween(c, L.crew[j], dt, 0.0006, 3200 + j * 800); c.img.setTexture(c.moving ? c.keys.walk[Math.floor(time / 240) % 2] : c.keys.idle[Math.floor(time / 1100 + j) % 2]).setVisible(co); c.zone.off = !co; });
    void i; void clamp;
  }
  function ambient(K) { var S = K.S, t = tm(S.t), night = !win(t, 0.24, 0.78); S.wash.setTint(night ? 0x1a1420 : 0x2a1a10).setAlpha(night ? 0.2 : 0.1).setBlendMode(0); }
  function list(K) {
    var S = K.S, t = tm(S.t), out = [];
    if (platformOn(t)) out.push({ id: 'burrowby', name: 'Mr Burrowby Velvet', role: 'Stationmaster of the Underneath Railway (mole)', activity: 'On the platform, checking a watch he cannot quite see' });
    if (pipOut(t)) out.push({ id: 'pip', name: 'Nutmeg Delve', role: 'A young mole who wants to see the sky', activity: 'Exploring the tunnels' });
    if (crewOn(t)) out.push({ id: '', name: 'The tidy crew', role: 'Tunnel sweepers (moles)', activity: 'Dig, sweep, dig, sweep' });
    void S; return out;
  }
})();
