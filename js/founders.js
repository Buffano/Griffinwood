/* Griffinwood Village - js/founders.js  (v46)  Underneath, part 4: the Founders' Hall (the finale)
 * Through the great doors at the end of the Old Streets (opened by the lantern sprites): the great hall where the first families of
 * Griffinwood met, ate and waited, three hundred years ago. Long tables still laid. Griffin banners. The founders' roll, carved on the
 * wall: the names are the names of Griffinwood today (clue founders-roll). Doors to the archive and the feast kitchen, and at the
 * back the great stair, climbing up and up to a round stone ceiling: the underside of the village fountain (js/interior-found.js).
 * With all twelve clues, the finale happens at the top of that stair (GW.Founders.finale): the sprites, the moles and the mushroom
 * folk gather, the capstone turns, and the fountain in Griffinwood's square slides aside for the first time in three hundred years.
 * Nutmeg sees the sky. Afterwards (js/under-village.js): a plaque by the fountain, the fountain stair as a fourth way down, and
 * Nutmeg up at the fountain in the middle of the day (GW.Under.pipUp).
 * Eggs: founders-toast, owl-hour (+ old-map, going-up-feast, up-into-the-light in the rooms; founders-plaque in the village).
 * Creatures (Bestiary 'under'): founders-owl (here), archive-mouse, crumb-beetle (rooms).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm;

  var COLS = 24, ROWS = 20, OX = 158000;
  var ROAD = [[0.4, 14.0], [6.0, 13.4], [10.6, 9.4], [12.0, 3.0], [12.0, 0.2]];
  var L = {
    tables: [[4.2, 8.0], [14.6, 8.4], [14.6, 13.2]], roll: 5.0, owl: [20.4, 3.4], chand: [9.6, 8.4],
    lamps: [[3.0, 11.6], [8.0, 15.6], [16.6, 5.6], [8.4, 4.4], [19.4, 11.2], [20.6, 16.6], [3.6, 4.6]], way: [2.6, 17.4]
  };
  function inHouse() { return false; }
  function UN() { return GW.Under || {}; }
  function dig(id) { try { if (GW.DigMystery) GW.DigMystery.clue(id); } catch (e) { /* optional */ } }

  RT.CARDS['OldStreets>Founders'] = ['Underneath \u00b7 The Founders\' Hall', 'Through the great doors, into gold light and the smell of very old paper.'];

  var FD = GW.Founders = RT.kit({
    name: 'Founders', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'fd', amb: 'north', snow: 0, rumour: 'under-founders',
    BOUNDS: { x: OX - 700, y: -560, w: 1560, h: 1340 },
    title: 'The Founders\' Hall', role: 'Underneath Griffinwood', blurb: 'Where the first families of Griffinwood waited for a kind sky. The tables are still laid.',
    start: { south: [1.8, 14.0], east: [1.8, 14.0], west: [1.8, 14.0], gate: [12.0, 2.4] },
    tints: {}, indoors: true,
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function () { if (GW.UnderUI) GW.UnderUI.show('Founders'); }, onLeave: function () { if (GW.UnderUI) GW.UnderUI.hide('Founders'); }
  });
  FD.layout = L; FD.inHouse = inHouse; FD.inWater = function () { return false; };

  function ground(K, u, v, px, py) {
    var IA = K.IA;
    if (u < -0.4 || v < -0.4 || u > COLS + 0.4 || v > ROWS + 0.4) return [[0x16120e, 0x1a1510, 0x14100c][(Math.floor(u * 2) + Math.floor(v * 2)) % 3 & 3] || 0x16120e, 2];
    var rd = K.segDist(u, v, ROAD);
    if (rd < 0.5) return [rd > 0.42 ? 0xe0bc54 : ((Math.floor(u * 3 + v * 3) % 4 === 0) ? 0x9a3030 : 0x8a2a2a), 2];
    var fu = u * 1.1, fv = v * 1.1, ju = fu - Math.floor(fu), jv = fv - Math.floor(fv), cell = Math.floor(fu) * 7 + Math.floor(fv) * 13;
    if (ju < 0.05 || jv < 0.05) return [0x6a5038, 2];
    var c = [0xb8946a, 0xa8865e, 0xc8a478][Math.floor(IA.h2(cell, 5) * 3)];
    if (IA.h2(cell, 9) < 0.05 && Math.abs(ju - 0.5) < 0.18 && Math.abs(jv - 0.5) < 0.18) c = 0x8a6a2a;          // an inlaid griffin tile, here and there
    if (IA.h2(px, py) < 0.04) c = 0x9a7a56;
    return [c, 2];
  }

  var CW = 724, CH = 452, COX = 330, COY = 260;
  function wallL(b, up) { return [COX - b * 16, COY + b * 8 - (up || 0)]; }
  function wallR(a, up) { return [COX + a * 16, COY + a * 8 - (up || 0)]; }
  function build(K) {
    var S = K.S, UA = GW.UnderArt, HA = GW.HoldArt, NA = GW.NorthArt, sc = S.scene, i;
    S.L = L;
    var md = wallL(14.0), ma = wallL(5.0), ms = wallR(12.0), mf = wallR(20.0), rl = wallR(L.roll, 66);
    var CV = UA.tunnel({ key: 'founders', W: CW, H: CH, ox: COX, oy: COY - 1, roots: 16, open: true,
      mouths: [[md[0], md[1], 'doors'], [ma[0], ma[1], 'arch'], [ms[0], ms[1], 'vault'], [mf[0], mf[1], 'arch']],
      panels: [[rl[0], rl[1], 34, 44, 0.5]], banners: [[wallL(9)[0], wallL(9, 104)[1], -0.5], [wallR(9.6)[0], wallR(9.6, 104)[1], 0.5], [wallR(16)[0], wallR(16, 104)[1], 0.5], [wallL(2)[0], wallL(2, 104)[1], -0.5]] });
    K.putAt('cavern', CV, K.OX, -2, -1050);
    function wp(p) { return { x: K.OX + (p[0] - COX) * 2, y: -2 + (p[1] - COY + 1) * 2 }; }
    // the long tables (egg founders-toast: raise a cup three times)
    var LT = UA.longTable();
    L.tables.forEach(function (tb, j) { K.put('table' + j, LT, tb[0], tb[1], K.depth(tb[0] + LT.A / 2, tb[1] + LT.B / 2)); });
    var tp = K.iso(L.tables[0][0] + 1.8, L.tables[0][1] + 0.7);
    K.zone('table', tp.x, tp.y - 30, 130, 50, { label: 'The long tables', pri: 5, act: function (z) {
      S.toastN = (S.toastN || 0) + 1;
      if (S.toastN === 3) { K.zsay(z, 'You pick up an old pewter cup, and raise it, the way they must have, on the last night before going up. "To the founders," you say, out loud, to the empty hall. And the hall, being very old and very echoey, says it back: "...the founders... the founders..." Every lamp flickers, once, all together. It feels like a yes.'); K.egg('founders-toast'); return; }
      K.zsay(z, ['Long oak tables, still laid: pewter plates, pewter cups, a place for everyone, all wiped clean and set straight. Somebody laid them for the last feast before going up, and nobody ever cleared them.', 'Every place has a name scratched into the table edge. TAM. BESS. E.B., at the very end, on a cushion, to be tall enough.'][(S.toastN - 1) % 2]);
    } });
    // the founders' roll (clue founders-roll)
    var rp = wp(rl);
    K.zone('roll', rp.x, rp.y - 50, 150, 120, { label: 'The founders\' roll', pri: 6, act: function (z) {
      K.zsay(z, 'The founders\' roll, carved on the wall: the first families of the old town, in a long list. TAMSIN. MARJORIE. PIET. NELL. CORIN. ODETTE. WREN. And under each, the next generation, and the next. They are the names of Griffinwood today, every one. The village has been naming its children after the founders for three hundred years, without ever knowing why.'); dig('founders-roll');
    } });
    // the chandelier, lamps
    var cp = K.iso(L.chand[0], L.chand[1]);
    var chain = K.IA.cnv(1, 120); chain.g.fillStyle = '#3a2a1a'; chain.g.fillRect(0, 0, 1, 120);
    K.reg(sc.add.image(cp.x, cp.y - 520, K.tex('fd-chain', chain.c)).setOrigin(0.5, 0).setScale(2).setDepth(K.depth(30, 30) + 100));
    K.putAt('chandelier', HA.chandelier(), cp.x, cp.y - 280, K.depth(30, 30) + 101); S.chandGlow = K.glow(cp.x, cp.y - 240, 220, 120, '255,200,120');
    S.lampGlows = L.lamps.map(function (lp) { K.put('lamp', UA.oldLamp(true), lp[0], lp[1]); var g = K.iso(lp[0], lp[1]); return K.glow(g.x, g.y - 94, 70, 60, '255,210,130'); });
    // the owl in the banner (egg owl-hour; Bestiary founders-owl)
    var ob = wp(wallR(16, 96)), ow = { x: ob.x, y: ob.y + 150 };
    S.owl = K.reg(sc.add.image(ow.x, ow.y - 150, K.tex('fd-owl', owl().c)).setScale(2).setDepth(K.depth(L.owl[0], L.owl[1]) + 5));
    K.zone('owl', ow.x, ow.y - 150, 40, 40, { label: 'Something grey in the banner', pri: 7, act: function (z) {
      K.sight('founders-owl'); S.owlN = (S.owlN || 0) + 1; S.hootT = 1800;
      if (S.owlN === 2) { K.zsay(z, 'The owl looks at you, and then at the old clock face carved over the archive door, and, exactly on the hour, it hoots: once, twice, three times, as it has every hour for three hundred years, in case anybody was keeping time. Somebody is now.'); K.egg('owl-hour'); return; }
      K.zsay(z, 'A small grey owl, nesting in the fold of an old griffin banner. A founders\' owl: it hoots on the hour, every hour, and has never once been late.');
    } });
    // exits and rooms: the doors back to the Old Streets, the archive, the feast kitchen, the great stair up
    var dq = wp(md); K.zone('doors', dq.x, dq.y - 70, 120, 150, { label: 'The great doors \u00b7 back to the Old Streets', pri: 4, act: function (z) { K.zsay(z, 'Out through the great doors, into the lamplit old town.'); RT.hopTo('Founders', 'OldStreets', 'Founders>OldStreets', 'hall'); } });
    var aq = wp(ma); K.zone('door-found-archive', aq.x, aq.y - 40, 70, 80, { label: 'The archive \u00b7 tap to go in', pri: 5, act: function (z) { K.goIn('found-archive', z, 'A low door, and the smell of old paper.'); } });
    var fq = wp(mf); K.zone('door-found-feast', fq.x, fq.y - 40, 70, 80, { label: 'The feast kitchen \u00b7 tap to go in', pri: 5, act: function (z) { K.goIn('found-feast', z, 'A door, and the ghost of a smell of roast apples.'); } });
    var sq = wp(ms); K.zone('gate', sq.x, sq.y - 50, 70, 110, { label: 'The great stair \u00b7 up', pri: 5, act: function (z) { K.goIn('found-gate', z, 'A great stair, going up, and up, and up.'); } });
    K.put('waystone', HA.waystone(), L.way[0], L.way[1]);
    var wy = K.iso(L.way[0], L.way[1]); K.zone('waystone', wy.x, wy.y - 36, 50, 60, { label: 'A waystone \u00b7 home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, 'An old waystone: "GRIFFINWOOD: UP." Just that. You set off home, the long way round.'); K.home(); } });
    void NA; void i;
  }
  function owl() {
    var IA = GW.IslandArt; if (owl.c) return owl.c;
    var o = IA.cnv(14, 14), g = o.g; function R(x, y, w, h, c) { IA.R(g, x, y, w, h, c); }
    R(3, 3, 8, 10, 0x8a8a8a); R(4, 4, 6, 4, 0xb8b8b0); R(5, 5, 1, 1, 0x1a1a1a); R(8, 5, 1, 1, 0x1a1a1a); R(6, 7, 2, 1, 0xd8a040); R(3, 2, 2, 2, 0x8a8a8a); R(9, 2, 2, 2, 0x8a8a8a); R(4, 9, 6, 3, 0xa8a8a0);
    IA.outlinePx(o, 0x1a120e); owl.c = { c: o.c }; return owl.c;
  }

  // ------------------------------------------------------------------ the finale (called from the top of the great stair, js/interior-found.js)
  FD.canFinish = function () { var D = GW.DigMystery; return !!(D && D.count && D.count() >= D.CLUES.length); };
  FD.done = function () { return !!(UN().flag && UN().flag('finale')); };
  FD.finale = function () {
    if (FD._playing) return false; FD._playing = true;
    try { if (UN().setFlag) UN().setFlag('finale'); } catch (e) { /* stays */ }
    var lines = [
      ['Everybody comes', 'The sprites, Mr Burrowby, Tuppence and Old Grubb, Elder Morel (very slowly), the Puffball twins, and Nutmeg, holding your hand.'],
      ['The capstone turns', 'Flick, Wick and Glim pour into the old lock. Gold, rose, blue. Something heavy, far above, begins to turn.'],
      ['Up, for the first time in three hundred years', 'The fountain in Griffinwood\'s square slides aside, and morning light comes pouring down the stair.'],
      ['Nutmeg sees the sky', '"Oh," says Nutmeg. "Oh. It IS blue." And then she does not say anything at all for a very long time.']
    ];
    var k = 0;
    function next() {
      if (k < lines.length) { try { RT.card(lines[k][0], lines[k][1]); } catch (e) { /* no card */ } k++; root.setTimeout(next, 2600); return; }
      FD._playing = false;
      try { if (GW.Interior && GW.Interior.isOpen()) GW.Interior.close(); } catch (e) { /* closed */ }
      root.setTimeout(function () { try { if (UN().up) UN().up('fountain'); } catch (e) { /* stays */ } try { if (GW.UnderVillage) GW.UnderVillage.refresh(); } catch (e2) { /* later */ } }, 700);
    }
    next();
    return true;
  };

  function tick(K, dt, time) {
    var S = K.S;
    S.chandGlow.setAlpha(0.55 + 0.08 * Math.sin(time * 0.003));
    S.lampGlows.forEach(function (gl, j) { gl.setAlpha(0.5 + 0.08 * Math.sin(time * 0.004 + j)); });
    if (S.hootT > 0) { S.hootT -= dt; S.owl.setScale(2 + (Math.floor(S.hootT / 300) % 2) * 0.15); } else S.owl.setScale(2);
  }
  function ambient(K) { var S = K.S, t = tm(S.t), night = !win(t, 0.24, 0.78); S.wash.setTint(night ? 0x1a1420 : 0x2a1a10).setAlpha(night ? 0.16 : 0.08).setBlendMode(0); }
  function list() { return []; }
})();
