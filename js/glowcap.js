/* Griffinwood Village - js/glowcap.js  (v44)  Underneath, part 2: the Glowcap Caverns
 * East down the mole railway from the Crossways (open once all three ways down are found): a great cavern lit by giant glowing
 * mushrooms, green, blue, gold and violet. The mushroom folk live here, in mushroom houses, and speak with very long pauses.
 * A hot spring steams by the bathhouse. In the far archway sleeps Old Bigcap, the biggest mushroom of all, in the way of a passage
 * east (to the Old Streets, v45): with all three cavern clues found, Elder Morel asks him to move (egg bigcap-shuffles).
 * Rooms (js/interior-glow.js): Elder Morel's house, the bathhouse, the spore garden.
 * People (GW.UnderArt.shroom): Elder Morel (outside his door 0.22-0.88, home asleep otherwise); the Puffball twins, Puff and Ball
 *   (about 0.30-0.80, in the spore garden otherwise). Mistress Chanterelle keeps the bathhouse (room).
 * Mystery: griffin-carving (the oldest pillar), height-marks (the pillar by the spring), planted-lamps (Morel, at the end of his sentence).
 * Eggs: first-train, bouncy-cap, puffball-sneeze, bigcap-shuffles (+ slow-clock, bath-snails, moonless-bloom in the rooms).
 * Creatures (Bestiary 'under'): spore-moth, cave-axolotl, cap-crab.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm;

  var COLS = 24, ROWS = 20, OX = 146000;
  var CEN = [12.0, 9.6];
  var PATHS = [[[0.2, 5.2], [4.4, 5.4], [8.2, 7.8], CEN], [CEN, [7.6, 11.0], [5.2, 11.6]], [CEN, [11.4, 5.6], [11.0, 3.8]], [CEN, [15.6, 12.6], [18.6, 15.0]], [CEN, [15.4, 6.0], [17.0, 1.4]]];
  var ROAD = PATHS[0];
  var RAIL = { gv: 4.0, u0: -0.4, u1: 7.0 };
  var L = {
    morelH: { gx: 4.2, gy: 9.6 }, garden: { gx: 10.0, gy: 1.8 }, bath: { gx: 17.6, gy: 13.2 },
    spring: [14.2, 15.8], hpillar: [12.4, 13.4], opillar: [7.6, 6.4], bouncy: [14.2, 8.6], cart: [3.0, 4.0], bigcap: [17.0, 0.7], crab: [17.2, 17.6],
    morel: [7.6, 12.8], twins: [[[9.4, 9.0], [13.6, 11.4], [10.6, 12.8]], [[13.4, 6.6], [9.8, 7.4], [15.6, 9.4]]],
    caps: [[2.4, 13.6, 0], [6.6, 16.8, 1], [20.6, 6.4, 3], [21.6, 17.0, 0], [15.0, 4.4, 1], [1.8, 8.8, 3], [9.4, 15.0, 1], [19.6, 9.6, 2], [22.2, 12.6, 1], [4.6, 1.8, 0]]
  };
  function railD(u, v) { return (u >= RAIL.u0 && u <= RAIL.u1) ? Math.abs(v - RAIL.gv) : 9; }
  function pathD(K, u, v) { var d = 9; PATHS.forEach(function (p) { d = Math.min(d, K.segDist(u, v, p)); }); return d; }
  function inHouse(gx, gy, pad) { pad = pad || 0; return [L.morelH, L.garden, L.bath].some(function (b) { return gx > b.gx - pad && gx < b.gx + 2 + pad && gy > b.gy - pad && gy < b.gy + 2 + pad; }); }
  function morelOut(t) { return win(t, 0.22, 0.88); }
  function twinsOut(t) { return win(t, 0.30, 0.80); }
  function UN() { return GW.Under || {}; }
  function DM() { return GW.DigMystery || {}; }
  function dig(id) { try { if (GW.DigMystery) GW.DigMystery.clue(id); } catch (e) { /* optional */ } }
  function cluesHere() { return ['griffin-carving', 'height-marks', 'planted-lamps'].every(function (c) { return DM().has && DM().has(c); }); }

  RT.CARDS['Crossways>Glowcap'] = ['Underneath \u00b7 The Glowcap Caverns', 'East down the line, through the dark, into a green glow.'];
  RT.CARDS['OldStreets>Glowcap'] = ['Back to the Glowcap Caverns', 'Past Old Bigcap (still a little sleepy), into the glow.'];

  var GC = GW.Glowcap = RT.kit({
    name: 'Glowcap', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'gc', amb: 'north', snow: 0, rumour: 'under-glowcaps',
    BOUNDS: { x: OX - 700, y: -560, w: 1560, h: 1340 },
    title: 'The Glowcap Caverns', role: 'Underneath Griffinwood', blurb: 'Mushrooms the size of houses, glowing. Some of them are houses. Some of them are talking. Slowly.',
    start: { rail: [4.4, 5.6], east: [17.0, 2.4], streets: [17.0, 2.4], west: [4.4, 5.6], south: [4.4, 5.6] },
    tints: {}, indoors: true,
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function (K, o) { if (GW.UnderUI) GW.UnderUI.show('Glowcap'); if (o && o.from === 'rail') K.egg('first-train'); },
    onLeave: function () { if (GW.UnderUI) GW.UnderUI.hide('Glowcap'); }
  });
  GC.layout = L; GC.inHouse = inHouse; GC.inWater = function (gx, gy) { return Math.hypot(gx - L.spring[0], (gy - L.spring[1]) * 1.1) < 1.4; };
  function st() { var s = GC._state(); return s && s.t != null ? s.t : 0.4; }
  GC.morelOut = function (t) { return morelOut(t == null ? st() : t); };
  GC.twinsOut = function (t) { return twinsOut(t == null ? st() : t); };
  GC.passOpen = function () { return !!(UN().flag && UN().flag('streets')); };

  function ground(K, u, v, px, py) {
    var IA = K.IA, UA = GW.UnderArt;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x120e16, 0x16121a, 0x100c14][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x120e16, 2];
    var rd = railD(u, v);
    if (rd < 0.42) { if (Math.abs(rd - 0.26) < 0.05) return [0x8a8a96, 2]; if (Math.floor(u * 3) % 2 === 0) return [0x5a3a20, 2]; return [0x2a2030, 2]; }
    var pd = pathD(K, u, v);
    if (pd < 0.46) return [pd > 0.38 ? UA.MOSS[1] : [0xb8b098, 0xa8a088, 0xc8c0a8][(Math.floor(u * 3) + Math.floor(v * 3) * 2) % 3], 2];   // soft pale paths of trodden spore-moss
    var f = IA.fbm(u * 0.5 + 2, v * 0.5 + 7), c = f > 0.56 ? UA.MOSS[1] : f > 0.44 ? 0x3a2c40 : 0x4a3a4e;
    if (IA.h2(px >> 1, py >> 1) < 0.05) c = UA.MOSS[0];
    var h = IA.h2(px, py); if (h < 0.006) c = [0x9af0c8, 0xa8d8f0, 0xf0e0a0][Math.floor(h * 500) % 3];                    // glowing lichen
    return [c, 2];
  }

  var CW = 724, CH = 452, COX = 330, COY = 260;
  function wallL(b, up) { return [COX - b * 16, COY + b * 8 - (up || 0)]; }
  function wallR(a, up) { return [COX + a * 16, COY + a * 8 - (up || 0)]; }
  function build(K) {
    var S = K.S, UA = GW.UnderArt, HA = GW.HoldArt, sc = S.scene, i;
    S.L = L;
    var mr = wallL(4.0), ma = wallR(17.0);
    var CV = UA.tunnel({ key: 'glow', W: CW, H: CH, ox: COX, oy: COY - 1, mush: true, roots: 20, mouths: [[mr[0], mr[1], 'rail'], [ma[0], ma[1], 'arch']] });
    K.putAt('cavern', CV, K.OX, -2, -1050);
    function wp(p) { return { x: K.OX + (p[0] - COX) * 2, y: -2 + (p[1] - COY + 1) * 2 }; }
    // the giant glowcaps, each with its glow; spores drifting up
    S.capGlows = L.caps.map(function (c) { var G = UA.glowcap(c[2]); K.put('cap' + c[2], G, c[0], c[1]); var p = K.iso(c[0], c[1]), col = G.col; return K.glow(p.x, p.y - (G.c.height - 14) * 2 + 20, 110, 70, ((col >> 16) & 255) + ',' + ((col >> 8) & 255) + ',' + (col & 255)); });
    S.spores = []; for (i = 0; i < 26; i++) S.spores.push({ im: K.reg(sc.add.image(0, 0, K.tex('gc-spore', UA.spore().c)).setScale(2).setDepth(K.depth(30, 30))), x: K.OX + (K.IA.h2(i, 9) - 0.5) * 1300, y0: 200 + K.IA.h2(9, i) * 500, sp: 0.02 + K.IA.h2(i, i) * 0.03, ph: i });
    K.zone('caps', K.iso(20.6, 6.4).x, K.iso(20.6, 6.4).y - 80, 70, 70, { label: 'A giant glowcap', pri: 2, act: function (z) { K.zsay(z, ['A glowcap taller than a house, glowing violet. It is warm to the touch, and hums very faintly, like a kettle thinking about it.', 'Spores drift up from the glowcaps all the time, slow as snow falling the wrong way. The moles call it "the up-snow."'][(S.capN = ((S.capN || 0) + 1)) % 2]); } });
    // the bouncy cap (egg bouncy-cap, third bounce)
    var BG = UA.glowcap(2); S.bouncy = K.put('bouncy', BG, L.bouncy[0], L.bouncy[1]); S.bouncyY = S.bouncy.y;
    var bp = K.iso(L.bouncy[0], L.bouncy[1]);
    K.zone('bouncy', bp.x, bp.y - 100, 80, 50, { label: 'A wobbly gold glowcap', pri: 5, act: function (z) {
      S.bounceN = (S.bounceN || 0) + 1; S.boing = 900;
      if (S.bounceN === 3) { K.zsay(z, 'You climb up and bounce on the gold glowcap. Boing. BOING. On the third bounce you go so high you touch the roots of the ceiling, and a mushroom somewhere says "...wheee," about ten seconds late.'); K.egg('bouncy-cap'); return; }
      K.zsay(z, ['A gold glowcap with a very springy top. It wobbles when you poke it. It wobbles for quite a long time.', 'Boing. It is definitely for bouncing. Somebody has worn a little dip in the middle.'][(S.bounceN - 1) % 2]);
    } });
    // the oldest pillar (clue griffin-carving: clear the moss, then look)
    S.oPillar = K.put('opillar', UA.pillar(0), L.opillar[0], L.opillar[1]); S.pKeys = [K.tex('gc-pil0', UA.pillar(0).c), K.tex('gc-pil1', UA.pillar(1).c)];
    if (GW.DigMystery && GW.DigMystery.has('griffin-carving')) S.oPillar.setTexture(S.pKeys[1]);
    var op = K.iso(L.opillar[0], L.opillar[1]);
    K.zone('opillar', op.x, op.y - 100, 50, 150, { label: 'The oldest pillar', pri: 5, act: function (z) {
      S.oN = (S.oN || 0) + 1;
      if (S.oN === 1 && !(GW.DigMystery && GW.DigMystery.has('griffin-carving'))) { K.zsay(z, 'The oldest pillar in the cavern, furred all over in thick green moss. Under the moss, your fingers find a carving. You start, very gently, to peel the moss away.'); return; }
      S.oPillar.setTexture(S.pKeys[1]);
      K.zsay(z, 'Under the moss: a carved griffin, wings up, one claw raised. It is exactly the griffin on the banners of Griffinwood, far above. Carved here first, long ago, by somebody who meant to remember it.'); dig('griffin-carving');
    } });
    // the hot spring, the axolotls, the height-mark pillar (clue height-marks), the cap crab
    K.put('spring', UA.spring(), L.spring[0], L.spring[1], K.depth(L.spring[0] - 1.5, L.spring[1] - 1.5));
    var sp = K.iso(L.spring[0], L.spring[1]);
    S.steam = []; for (i = 0; i < 6; i++) S.steam.push(K.reg(sc.add.image(0, 0, K.tex('gc-steam', HA.steam().c)).setScale(2).setDepth(K.depth(L.spring[0] + 2, L.spring[1] + 2))));
    S.axo = [0, 1, 2].map(function (j) { return K.reg(sc.add.image(0, 0, K.tex('gc-axo0', UA.axolotl(0).c)).setScale(2).setDepth(K.depth(L.spring[0] - 1, L.spring[1] - 1))); }); S.axoKeys = [K.tex('gc-axo0', UA.axolotl(0).c), K.tex('gc-axo1', UA.axolotl(1).c)];
    K.zone('spring', sp.x, sp.y - 30, 200, 70, { label: 'The hot spring', pri: 3, act: function (z) { K.sight('cave-axolotl'); K.zsay(z, ['The hot spring: round, steaming, very blue, and just exactly warm enough. Little pink axolotls drift in it, smiling, the way axolotls always seem to.', 'A cave axolotl paddles up and looks at you. It has frilly pink gills and the expression of somebody who has never once been in a hurry.'][(S.sprN = ((S.sprN || 0) + 1)) % 2]); } });
    K.put('hpillar', UA.pillar(2), L.hpillar[0], L.hpillar[1]);
    var hp = K.iso(L.hpillar[0], L.hpillar[1]);
    K.zone('hpillar', hp.x, hp.y - 100, 50, 150, { label: 'A pillar by the spring', pri: 5, act: function (z) {
      K.zsay(z, 'On the pillar by the spring, a ladder of little scratched lines, each with a name and a number: "TAM, 4." "TAM, 5." "BESS, 3." "E.B., 6." The heights of children, measured year by year. The lines go up, and up, and then stop, all on the same year.'); dig('height-marks');
    } });
    S.crab = K.creature('crab', { frames: { idle: [UA.capCrab(0), UA.capCrab(1)] } }, L.crab[0], L.crab[1]); S.crab.zh = 20;
    var cr = K.iso(L.crab[0], L.crab[1]);
    S.crab.zone = K.zone('crab', cr.x, cr.y - 12, 36, 26, { label: 'A walking mushroom?', pri: 7, act: function (z) { K.sight('cap-crab'); K.zsay(z, 'A small red mushroom, walking sideways. On closer look: a crab, wearing a mushroom cap as a shell. When it grows, it will find a bigger mushroom. The mushrooms are fine with this. They find it flattering.'); } });
    // spore moths round the big caps
    S.moths = []; for (i = 0; i < 6; i++) S.moths.push(K.reg(sc.add.image(0, 0, K.tex('gc-moth0', UA.sporeMoth(0).c)).setScale(2).setDepth(K.depth(30, 30))));
    S.mothKeys = [K.tex('gc-moth0', UA.sporeMoth(0).c), K.tex('gc-moth1', UA.sporeMoth(1).c)];
    var mc = K.iso(15.0, 4.4);
    K.zone('moths', mc.x, mc.y - 120, 100, 70, { label: 'Pale green moths', pri: 3, act: function (z) { K.sight('spore-moth'); K.zsay(z, 'Spore moths: pale green, dusted with glow, fluttering round the tops of the glowcaps. They carry spores from cap to cap. Without them there would be no new glowcaps. They take this very seriously.'); } });
    // the houses
    [[L.morelH, 'red', 'glow-morel', 'Elder Morel\'s house', 'A round door in a red mushroom. A sign: "MOREL. ...KNOCK. ...WAIT."'],
     [L.garden, 'green', 'glow-garden', 'The spore garden', 'A green mushroom with a sign: "SPORE GARDEN. LAMPS GROWN TO ORDER. (ORDERS TAKE ABOUT A YEAR.)"'],
     [L.bath, 'blue', 'glow-bath', 'The bathhouse', 'A blue mushroom, steaming gently from the window. A sign: "BATHS. HOT. VERY. TOWELS PROVIDED. SNAILS NOT INCLUDED (BUT PRESENT)."']].forEach(function (b) {
      var H = UA.capHouse(b[1]); K.put('house-' + b[2], H, b[0].gx, b[0].gy, K.depth(b[0].gx + 1, b[0].gy + 1));
      var d = K.iso(b[0].gx + H.door.a, b[0].gy + H.door.b);
      K.zone('door-' + b[2], d.x, d.y - 22, 40, 44, { label: b[3] + ' \u00b7 tap to go in', pri: 5, act: function (z) { K.goIn(b[2], z, b[4]); } });
      var hg = K.iso(b[0].gx + 1, b[0].gy + 1); K.glow(hg.x, hg.y - 90, 120, 60, b[1] === 'red' ? '240,140,110' : b[1] === 'blue' ? '140,200,240' : '160,240,150');
    });
    // the railway back to the Crossways
    S.cart = K.creature('cart', HA.cart(), L.cart[0], L.cart[1]); S.cart.zh = 30;
    var cp = K.iso(L.cart[0], L.cart[1]);
    K.zone('cart', cp.x, cp.y - 24, 70, 44, { label: 'The Underneath Railway', pri: 5, act: function (z) { if (GW.Rail && GW.Rail.open()) { K.zsay(z, 'The cart hums on its rails. Where to?'); GW.Rail.choose('Glowcap'); return; } K.zsay(z, 'Into the cart, a push, and off you rattle, west, out of the green glow and home to the lamplight.'); RT.hopTo('Glowcap', 'Crossways', 'Glowcap>Crossways', 'rail'); } });
    // Old Bigcap in the east archway
    S.big = K.put('bigcap', UA.bigcap(false), L.bigcap[0], L.bigcap[1]); S.bigKeys = [K.tex('gc-big0', UA.bigcap(false).c), K.tex('gc-big1', UA.bigcap(true).c)];
    var aw = wp(ma);
    K.zone('arch', aw.x, aw.y - 60, 110, 130, { label: 'The east archway', pri: 4, act: function (z) { arch(K, z); } });
    // the folk
    S.morel = K.creature('morel', UA.shroom({ cap: 'red', old: true }), L.morel[0], L.morel[1]); S.morel.zh = 46;
    var ML = ['"Ah." A very long pause. "...Visitor." Another. "...Welcome." Elder Morel has said three words. He looks pleased, and a little tired.', '"The tunnels..." He thinks for a while. A spore drifts all the way up to the ceiling. "...were here... before... us."', '"The Tall Ones... ...planted us." You wait. You wait some more. "...For light. ...They had no sun." A very, very long pause. "...So they grew one. ...Out of us."', '"...And then... ...one spring... ...they went... ...UP." He looks at the ceiling, for a long time. "...We missed them. ...We still... ...glow for them. ...Just in case."'];
    S.morel.zone = K.zone('morel', 0, 0, 40, 52, { label: 'Elder Morel', pri: 8, act: function (z) {
      if (cluesHere() && !GC.passOpen() && GW.OldStreets) { arch(K, z); return; }
      S.morN = (S.morN || 0) + 1; K.zsay(z, ML[(S.morN - 1) % ML.length]); if (S.morN >= 3) dig('planted-lamps');
      K.info('morel', 'Elder Morel', 'Eldest of the mushroom folk', 'Outside his door, saying something (it may take a while)');
    } });
    S.twins = [0, 1].map(function (j) {
      var c = K.creature('twin' + j, UA.shroom({ cap: j ? 'gold' : 'blue', small: true }), L.twins[j][0][0], L.twins[j][0][1]); c.wait = 2000 + j * 1400; c.zh = 34;
      c.zone = K.zone('twin' + j, 0, 0, 34, 40, { label: j ? 'Ball' : 'Puff', pri: 8, act: function (z) {
        S.sneeze = (S.sneeze || 0) + 1; S.puffT = 1400; S.puffAt = { x: c.img.x, y: c.img.y - 40 };
        K.zsay(z, S.sneeze >= 2 ? '"Ah... AH... ACHOO!" A great golden cloud of spores bursts out of ' + (j ? 'Ball' : 'Puff') + '\'s cap and drifts up, glittering, all the way to the roots. "Sorry," says ' + (j ? 'Ball' : 'Puff') + ', very fast, which for a mushroom is very fast indeed. "Happens when we\'re excited." "We\'re excited," says the other one.' : (j ? '"I\'m Ball. That\'s Puff. We\'re the Puffball twins. We\'re only young, so we talk quite fast. For mushrooms."' : '"Puff! Hello! Are you a Tall One? You ARE! Morel said they went UP. Did you come back DOWN?"'));
        if (S.sneeze === 2) K.egg('puffball-sneeze');
      } });
      K.place(c, L.twins[j][0][0], L.twins[j][0][1]); return c;
    });
    S.cloud = []; for (i = 0; i < 10; i++) S.cloud.push(K.reg(sc.add.image(0, 0, K.tex('gc-spore', UA.spore().c)).setScale(3).setDepth(K.depth(30, 30)).setVisible(false)));
  }
  // the east archway: Old Bigcap asleep in it. With the three cavern clues, Morel asks him to shuffle aside (v45: the way to the Old Streets)
  function arch(K, z) {
    var S = K.S;
    if (GC.passOpen()) {
      if (GW.OldStreets && GW.OldStreets.enter) { K.zsay(z, 'Past Old Bigcap (he nods, slowly), through the archway and on, east, down a long tunnel lined with old brick.'); RT.hopTo('Glowcap', 'OldStreets', 'Glowcap>OldStreets', 'east'); return; }
      K.zsay(z, 'The archway is clear. Beyond it, a long tunnel of old brick runs east into the dark, and the faint smell of a cold oven.'); return;
    }
    if (cluesHere() && GW.OldStreets) {
      K.zsay(z, 'Elder Morel shuffles over, very slowly, and looks at you for a long time. "...You found... the carving. ...The marks. ...The lamps." He turns to the huge sleeping mushroom in the archway. "...Bigcap." Nothing. "...BIGCAP." One enormous eye opens. "...They are... looking for... the Tall Ones\' town." A very, very long pause. And then, with a sound like a sofa being moved, Old Bigcap shuffles over, one step, and the way east is open.');
      if (UN().setFlag) UN().setFlag('streets'); K.egg('bigcap-shuffles'); S.bigT = 4000; return;
    }
    K.zsay(z, ['A great archway in the east wall, and filling it completely, Old Bigcap: the biggest mushroom in the caverns, fast asleep. He snores, very slowly. One snore takes about a minute.', 'You knock on Old Bigcap. Nothing. You knock again. Far, far inside, something says "...mm." Behind him, a draught comes through the archway, smelling of old brick and a cold oven. Elder Morel might know how to wake him. Or what you would need to know first.'][(S.archN = ((S.archN || 0) + 1)) % 2]);
  }
  GC._arch = arch;

  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), i;
    var night = !win(t, 0.24, 0.78);
    S.capGlows.forEach(function (gl, j) { gl.setAlpha((night ? 0.6 : 0.42) + 0.1 * Math.sin(time * 0.0012 + j * 1.3)); });
    S.spores.forEach(function (p) { var y = p.y0 - ((time * p.sp + p.ph * 70) % 700); p.im.setPosition(p.x + Math.sin(time * 0.0007 + p.ph) * 14, y).setAlpha(0.6 * Math.min(1, (y + 400) / 200)); });
    if (S.boing > 0) { S.boing -= dt; S.bouncy.y = S.bouncyY + Math.sin(S.boing * 0.03) * (S.boing / 900) * 5; } else S.bouncy.y = S.bouncyY;
    var sp = K.iso(L.spring[0], L.spring[1]);
    S.steam.forEach(function (s, j) { var k = ((time * 0.00025 + j * 0.17) % 1); s.setPosition(sp.x - 60 + j * 24 + Math.sin(k * 6 + j) * 8, sp.y - 30 - k * 80).setAlpha(0.45 * (1 - k)).setScale(2 + k * 2); });
    S.axo.forEach(function (a, j) { var k = time * 0.0003 + j * 2.1; a.setPosition(sp.x + Math.cos(k) * (30 + j * 18), sp.y - 26 + Math.sin(k * 1.3) * (8 + j * 3)).setFlipX(Math.sin(k) > 0).setTexture(S.axoKeys[Math.floor(time / 600 + j) % 2]); });
    var cx0 = L.crab[0] + Math.sin(time * 0.0004) * 0.8; K.place(S.crab, cx0, L.crab[1]); S.crab.img.setTexture(S.crab.keys.idle[Math.floor(time / 300) % 2]);
    var mc = K.iso(15.0, 4.4); S.moths.forEach(function (m, j) { var k = time * 0.0016 + j * 1.05, c = j < 3 ? mc : K.iso(20.6, 6.4); m.setPosition(c.x + Math.cos(k) * 50, c.y - 110 + Math.sin(k) * 12 + Math.sin(k * 3) * 4).setTexture(S.mothKeys[Math.floor(time / 110 + j) % 2]); });
    // Old Bigcap: asleep in the arch; shuffles aside once the way is open
    var open = GC.passOpen(); if (S.bigT > 0) S.bigT -= dt;
    S.big.setTexture(S.bigKeys[S.bigT > 0 ? 1 : 0]); var bpos = open ? K.iso(L.bigcap[0] + 1.6, L.bigcap[1] + 0.6) : K.iso(L.bigcap[0], L.bigcap[1]); S.big.setPosition(bpos.x, bpos.y);
    // Morel (barely moves), the twins, the sneeze cloud
    var mo = morelOut(t); K.place(S.morel, L.morel[0], L.morel[1]); S.morel.img.setTexture(S.morel.keys.idle[Math.floor(time / 4000) % 2]).setVisible(mo); S.morel.zone.off = !mo;
    var to = twinsOut(t);
    S.twins.forEach(function (c, j) { K.walkBetween(c, L.twins[j], dt, 0.0008, 2600 + j * 700); c.img.setTexture(c.moving ? c.keys.walk[Math.floor(time / 200) % 2] : c.keys.idle[Math.floor(time / 800 + j) % 2]).setVisible(to); c.zone.off = !to; });
    if (S.puffT > 0) { S.puffT -= dt; var k2 = 1 - S.puffT / 1400; S.cloud.forEach(function (c, j) { var an = j * 0.63; c.setVisible(true).setPosition(S.puffAt.x + Math.cos(an) * 40 * k2, S.puffAt.y - Math.sin(an) * 20 * k2 - 50 * k2).setAlpha(1 - k2).setTint(0xf0d880); }); }
    else S.cloud.forEach(function (c) { c.setVisible(false); });
    void i;
  }
  function ambient(K) { var S = K.S, t = tm(S.t), night = !win(t, 0.24, 0.78); S.wash.setTint(night ? 0x14102a : 0x1a1a2a).setAlpha(night ? 0.22 : 0.12).setBlendMode(0); }
  function list(K) {
    var S = K.S, t = tm(S.t), out = [];
    if (morelOut(t)) out.push({ id: 'morel', name: 'Elder Morel', role: 'Eldest of the mushroom folk', activity: 'Outside his door, saying something (it may take a while)' });
    if (twinsOut(t)) out.push({ id: '', name: 'Puff and Ball', role: 'The Puffball twins (young mushrooms)', activity: 'Exploring the caverns, quickly (for mushrooms)' });
    void S; return out;
  }
})();
