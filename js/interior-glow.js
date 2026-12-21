/* Griffinwood Village - js/interior-glow.js (v44)
 * Three rooms in the Glowcap Caverns, Underneath (js/glowcap.js opens them), inside giant mushrooms (pale stem walls, gills overhead):
 *   'glow-morel'   Elder Morel's house: the very slow clock (egg slow-clock), a shelf of very short books, his bed of moss.
 *                  Elder Morel when he is not outside (GW.Glowcap.morelOut): asleep, mostly.
 *   'glow-bath'    The bathhouse: the hot pool, towels, the snail race on the rim (egg bath-snails). Mistress Chanterelle.
 *   'glow-garden'  The spore garden: beds of young glowcaps, labelled "FOR READING", "FOR WARM", "FOR BAD DREAMS"; one bed blooms
 *                  only at night (egg moonless-bloom). The Puffball twins when they are not out (GW.Glowcap.twinsOut).
 * Registers with GW.Interior.addRoom(); all furniture is painted with poly() (furniture map, v33.1).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return a <= b ? t >= a && t < b : t >= a || t < b; }
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function exitTo(key, line, DU) {
    return function (sc) {
      var door = W('L', DU / 16 + 0.75, 0, 0);
      sc.say(line, door[0], door[1] - 58, 'parch'); L.sfx('door');
      setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === key) GW.Interior.close(); } catch (e) { /* stays */ } }, 550);
    };
  }
  function ambOn(sc) {
    sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('cottage'); } catch (e) { /* optional */ }
    var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function doorStatic(add, id, key, line, DU) { var d = W('L', DU / 16 + 0.75, 0, 0); add({ id: id, x: d[0] - 14, y: d[1] - 56, w: 26, h: 52, stop: true, fn: exitTo(key, line, DU) }); }
  function gc() { return GW.Glowcap || {}; }
  function now() { try { return window.__gwScene ? window.__gwScene.timeOfDay : 0.4; } catch (e) { return 0.4; } }
  // stem walls: pale cream, with fine vertical fibres; up top, the gills of the cap fanning out
  function stemWalls(tint) {
    return function (Fn, D, len, lit, r2) {
      var WHt = 160, i; Fn(0, 0, len, WHt, D('#e0d4b4'));
      for (i = 0; i < len; i += 3) Fn(i, 0, 1, 84, D(r2() < 0.5 ? '#d0c4a4' : '#e8dcc0'));
      Fn(0, 84, len, WHt - 84, D(tint[0])); for (i = 0; i < len; i += 4) Fn(i, 84, 1, WHt - 84, D(tint[1]));
      for (i = 0; i < len; i += 9) Fn(i + 3, 92 + (i % 3) * 4, 3, 3, D('#f6f0e0'));
      Fn(0, 82, len, 3, D('#c8b898'));
      for (i = 0; i < len * 2; i++) Fn(r2() * len | 0, (r2() * 76 | 0) + 4, 1, 2, D('#c8b898'));
    };
  }
  var FLOOR = ['#7a8a5a', '#6a7a4a', '#5a6a3e', '#3e4a2a', '#8a9a6a'];
  var CAPN = { 0xa83a2a: 'red', 0xe0a030: 'gold', 0x2a5aa8: 'blue', 0xb88a20: 'gold', 0x3a8a4a: 'green' };
  function shroom(key, cap, dress, extra) {
    var pal = { cap: CAPN[cap] || 'red', old: !!(extra && extra.beard), small: key === 'g-puff' || key === 'g-ball' };
    var o = { key: key, custom: function (anim, dir, f) { var F = GW.UnderArt.shroom(pal).frames, arr = anim === 'walk' ? F.walk : F.idle; return arr[f % arr.length]; }, skin: 0xe8dcc0, hair: cap, dress: dress, hem: 0xc8b898, shawl: dress, shoe: 0xc8b898, hat: cap, short: true, wide: true, apron: null, glasses: false, pin: 0xf6f0e0, sprig: 0xf6f0e0, eye: 0x2a1a10 };
    for (var k in (extra || {})) o[k] = extra[k];
    return L.prep(o);
  }

  // =================================================================== Elder Morel's house
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 110 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, clockN = 0;
    var BED = { x0: 3.8, y0: 3.4, x1: 5.6, y1: 4.7 }, CLOCK = { x0: 4.8, y0: 0.2, x1: 5.6, y1: 0.8 }, SHELF = { x0: 1.6, y0: 0.2, x1: 3.4, y1: 0.7 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4401, door: { u0: DU }, noWindow: true, planks: FLOOR, wallPaint: stemWalls(['#a83a2a', '#c84a3a']),
        decor: function (WR, WL) { WL.F(60, 50, 24, 18, '#5a7a3a'); WL.F(62, 52, 20, 14, '#8ab86a'); WL.F(70, 56, 4, 6, '#d85a3a'); } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      halo(gg, P(3, 2.5, 0)[0], P(3, 2.5, 0)[1] - 50, 140, '#f0a080', 0.22);
      box(g, BED.x0, BED.y0, BED.x1, BED.y1, 0, 8, '#5a8a3a', '#3e6a2a', '#2e4a24'); art.sleepBed = { x0: BED.x0, y0: BED.y0, x1: BED.x1, y1: BED.y1 };
      var bd = P(4.7, 4.0, 8); add({ x: bd[0] - 24, y: bd[1] - 12, w: 48, h: 20, texts: ['A bed of deep soft moss. Elder Morel sleeps a great deal. "...Sleep is... ...thinking... ...with the lamp off."'] });
      box(g, CLOCK.x0, CLOCK.y0, CLOCK.x1, CLOCK.y1, 0, 44, '#7a5232', '#5a3a20', '#4a2e18');
      var ck = P(5.2, 0.5, 34); ell(g, ck[0], ck[1] - 4, 6, 6, '#f0e6d0'); R(g, ck[0], ck[1] - 8, 1, 4, '#2a1a10');
      art.eggs['slow-clock'] = { sx: ck[0], sy: ck[1] - 16 };
      add({ x: ck[0] - 14, y: ck[1] - 26, w: 28, h: 50, fn: function (sc) {
        clockN++;
        if (clockN === 3) { sc.say('You wait by the clock. And wait. The pendulum swings out... very, very slowly... and comes back. TICK. That was it: the one tick of the day. Elder Morel, in his sleep, murmurs, "...told you... it was... working."', ck[0], ck[1] - 30, 'parch'); sc.findEgg('slow-clock'); return; }
        sc.say(['A tall clock with one hand. The pendulum is swinging, very, very slowly. A note: "TICKS ONCE A DAY. ...ON TIME."', 'You stand and watch the pendulum. It has moved. Probably. You keep watching.'][(clockN - 1) % 2], ck[0], ck[1] - 30, 'parch');
      } });
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 30, '#7a5232', '#5a3a20', '#4a2e18');
      var sh = P(2.5, 0.45, 30); for (var k = 0; k < 6; k++) R(g, sh[0] - 12 + k * 4, sh[1] - 6, 3, 5, ['#a83a2a', '#3a8a4a', '#e0bc54'][k % 3]);
      add({ x: sh[0] - 22, y: sh[1] - 16, w: 44, h: 22, texts: ['A shelf of very short books. Each one is a single sentence, written over many years. One is titled "MY LIFE". It says: "...Mostly... ...glowing."', 'One book is called "THE TALL ONES". Inside, one line: "...They had... warm hands... ...and they sang... when they planted us."'] });
      doorStatic(add, 'morel-door', 'glow-morel', '...You are leaving. ...Goodbye. (Morel will still be saying it tomorrow.)', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var MOR = shroom('g-morel', 0xa83a2a, 0xe8dcc0, { beard: 0xd8d0c0 });
    GW.Interior.addRoom({
      key: 'glow-morel', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'Elder Morel\'s House', sub: 'The Glowcap Caverns, Underneath', subClosed: '...Knock. ...Wait.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'A round window, fogged with spores. Outside, the caverns glow.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Elder Morel', role: 'Eldest of the mushroom folk', look: MOR, leaveAct: 'Going outside (slowly)', awayAct: 'Outside his door, saying something',
        present: function (t) { return !(gc().morelOut ? gc().morelOut(t) : win(t, 0.22, 0.88)); }, start: function () { return 'bed'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.0, y: 2.4, face: 'down', act: 'Standing very still, thinking', wait: [3000, 5000] },
          bed: { x: 3.4, y: 4.0, face: 'right', anim: 'sit', act: 'Asleep on his moss bed (thinking with the lamp off)', wait: [20000, 30000] } },
        edges: { door: ['mid'], mid: ['door', 'bed'], bed: ['mid'] }, next: function () { return 'bed'; },
        lines: { bed: ['"...Zzz... ...zz."'], mid: ['"...Hm."'], click: ['"...Ah. ...You."', '"...The clock... ...is fine. ...It is... ...thinking."'], arrive: ['"...Home."'], leave: ['"...Out."'] } }]
    });
  })();

  // =================================================================== The bathhouse
  (function () {
    var GEOM = { nx: 7, ny: 6, wh: 110 }, DU = 40, DOORY = DU / 16 + 0.75, ART = null, snailN = 0;
    var POOL = { x0: 2.6, y0: 1.6, x1: 6.0, y1: 4.6 }, BENCH = { x0: 0.3, y0: 0.3, x1: 2.2, y1: 0.9 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4402, door: { u0: DU }, noWindow: true, planks: ['#6a5a6e', '#5c4a5e', '#7a6a7e', '#3a2c40', '#8a7a8e'], wallPaint: stemWalls(['#2a5aa8', '#4a8ad8']),
        decor: function (WR) { for (var k = 0; k < 5; k++) { WR.F(14 + k * 16, 56, 2, 2, '#8a8a96'); WR.F(10 + k * 16, 36, 10, 20, ['#f0e0c0', '#e8a0a0', '#a0c8e8'][k % 3]); } } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      // the pool: a stone rim, hot blue water
      box(g, POOL.x0, POOL.y0, POOL.x1, POOL.y1, 0, 6, '#8a7a8e', '#6a5a6e', '#5c4a5e');
      poly(g, [P(POOL.x0 + 0.2, POOL.y0 + 0.2, 6), P(POOL.x1 - 0.2, POOL.y0 + 0.2, 6), P(POOL.x1 - 0.2, POOL.y1 - 0.2, 6), P(POOL.x0 + 0.2, POOL.y1 - 0.2, 6)], '#2a8ab0');
      var pc = P(4.3, 3.1, 6); ell(g, pc[0], pc[1], 30, 10, '#4ab0d0'); ell(g, pc[0] - 10, pc[1] - 3, 10, 3, '#8ad8ec'); halo(gg, pc[0], pc[1] - 10, 80, '#a8e0f8', 0.3);
      add({ x: pc[0] - 50, y: pc[1] - 22, w: 100, h: 40, texts: ['The hot pool: deep, blue, steaming, and exactly the right temperature, which is a little too hot, which is right.', 'A sign: "NO SPLASHING. NO DIVING. NO MUSHROOMS IN THE POOL WITHOUT A TOWEL ON YOUR CAP."'] });
      // the snail race on the rim (egg bath-snails)
      var sn = P(POOL.x0 + 0.1, 2.6, 7); for (var k = 0; k < 3; k++) { ell(g, sn[0] + k * 6, sn[1] - k * 3, 2, 2, ['#e8a040', '#a8d040', '#d860a0'][k]); R(g, sn[0] + k * 6 - 3, sn[1] - k * 3 + 1, 4, 1, '#d8c8a8'); }
      art.eggs['bath-snails'] = { sx: sn[0] + 6, sy: sn[1] - 12 };
      add({ x: sn[0] - 12, y: sn[1] - 20, w: 36, h: 26, fn: function (sc) {
        snailN++;
        if (snailN === 3) { sc.say('The snail race reaches its thrilling finish: the orange snail wins, by a length of about a whisker, after nineteen days. Mistress Chanterelle rings a tiny bell. The other two snails congratulate it. Everybody goes for a bath.', sn[0], sn[1] - 26, 'parch'); sc.findEgg('bath-snails'); return; }
        sc.say(['Three snails on the rim of the pool, each with a painted number on its shell. A sign: "THE GREAT BATH RACE. DAY 19."', 'The orange snail is ahead. The green snail is catching up. The pink snail has stopped for a bath.'][(snailN - 1) % 2], sn[0], sn[1] - 26, 'parch');
      } });
      box(g, BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 12, '#7a5232', '#5a3a20', '#4a2e18');
      var tw = P(1.2, 0.6, 12); R(g, tw[0] - 8, tw[1] - 4, 7, 3, '#f0e0c0'); R(g, tw[0] + 1, tw[1] - 4, 7, 3, '#a0c8e8');
      add({ x: tw[0] - 18, y: tw[1] - 12, w: 36, h: 18, texts: ['A bench of warm towels, folded into the shape of little mushroom caps. You get a towel for your head even if you have no cap.'] });
      doorStatic(add, 'bath-door', 'glow-bath', 'Out into the cool green caverns, pink and steaming gently.', DU);
      L.finishKit(K); art.keepOut = [POOL]; ART = art; return art;
    }
    var CHA = shroom('g-chanterelle', 0xe0a030, 0xa0c8e8, { apron: 0xf0e0c0 });
    GW.Interior.addRoom({
      key: 'glow-bath', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Bathhouse', sub: 'The Glowcap Caverns, Underneath', subClosed: 'Hot. Very. Snails not included (but present).',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'The round window is completely steamed up. Somebody has drawn a smiley face in it.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Mistress Chanterelle', role: 'Keeper of the bathhouse (mushroom folk)', look: CHA, leaveAct: 'Never leaves', awayAct: 'At the bathhouse',
        present: function () { return true; }, start: function () { return 'towels'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.6, y: 2.8, face: 'down', act: 'Testing the water with one toe', wait: [3000, 5000] },
          towels: { x: 1.2, y: 1.5, face: 'up', anim: 'reach', act: 'Folding towels into little caps', wait: [9000, 13000] },
          rim: { x: 2.0, y: 5.2, face: 'right', anim: 'reach', act: 'Cheering on the snail race', wait: [6000, 9000] } },
        edges: { door: ['mid'], mid: ['door', 'towels', 'rim'], towels: ['mid'], rim: ['mid'] }, next: function (at) { return at === 'towels' ? 'rim' : 'towels'; },
        lines: { towels: ['"Fold... and... cap."'], rim: ['"Go on... orange..."'], mid: ['"...Mm. ...Hot."'],
          click: ['"Mistress Chanterelle. ...Baths. ...Towels. ...You look... ...like you need both."', '"The Tall Ones... ...built this pool. ...Before us. ...We just... ...keep it warm."'], arrive: ['"...Towels."'], leave: ['"...Back soon."'] } }]
    });
  })();

  // =================================================================== The spore garden
  (function () {
    var GEOM = { nx: 7, ny: 6, wh: 110 }, DU = 40, DOORY = DU / 16 + 0.75, ART = null, bedN = 0;
    var BEDS = [{ x0: 2.4, y0: 0.4, x1: 4.2, y1: 1.4, l: 'FOR READING', c: '#e0bc54' }, { x0: 4.8, y0: 0.4, x1: 6.6, y1: 1.4, l: 'FOR WARM', c: '#d85a3a' }, { x0: 4.8, y0: 2.8, x1: 6.6, y1: 3.8, l: 'FOR BAD DREAMS', c: '#9a6ad8' }, { x0: 2.4, y0: 4.4, x1: 4.2, y1: 5.4, l: 'MOONLESS', c: '#c8f0f8' }];
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 4403, door: { u0: DU }, noWindow: true, planks: FLOOR, wallPaint: stemWalls(['#3a8a4a', '#5ab86a']) });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      BEDS.forEach(function (b, j) {
        box(g, b.x0, b.y0, b.x1, b.y1, 0, 6, '#4a3a2a', '#5a3a20', '#3a2414');
        var night = false;
        for (var k = 0; k < 6; k++) { var p = P(b.x0 + 0.3 + (k % 3) * 0.6, b.y0 + 0.3 + Math.floor(k / 3) * 0.45, 6); R(g, p[0], p[1] - 6, 2, 6, '#e8dcc0'); if (j < 3) { ell(g, p[0] + 1, p[1] - 7, 4, 2, b.c); halo(gg, p[0] + 1, p[1] - 8, 10, b.c, 0.3); } else ell(g, p[0] + 1, p[1] - 7, 3, 2, '#5a6a6e'); }
        void night;
        var cp = P((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 6);
        if (j === 3) { art.moonP = cp; art.eggs['moonless-bloom'] = { sx: cp[0], sy: cp[1] - 18 }; }
        add({ x: cp[0] - 28, y: cp[1] - 20, w: 56, h: 26, fn: function (sc) {
          var t = now(), nightNow = !win(t, 0.20, 0.80);
          if (j === 3) {
            if (nightNow) { sc.say('The bed labelled MOONLESS: at night, here, the little grey caps open, every one, and glow a soft silver, like a moon nobody down here has ever seen. "...The Tall Ones... ...missed the moon," says a label. "...So they grew one."', cp[0], cp[1] - 26, 'parch'); sc.findEgg('moonless-bloom'); return; }
            sc.say('A bed labelled MOONLESS: little grey caps, shut tight, not glowing at all. A note: "BLOOMS AT NIGHT. ONLY AT NIGHT. DO NOT WAIT UP. (DO WAIT UP.)"', cp[0], cp[1] - 26, 'parch'); return;
          }
          bedN++;
          sc.say('A bed of young glowcaps, labelled "' + b.l + '". ' + ['They glow a clear steady gold: just right for reading in bed.', 'They glow a deep red-orange, and the air above them is toasty.', 'They glow a soft violet. A label: "PUT ONE BY YOUR BED. BAD DREAMS DON\'T LIKE IT."'][j], cp[0], cp[1] - 26, 'parch');
        } });
      });
      doorStatic(add, 'garden-door', 'glow-garden', 'Out into the caverns. Everything glows a little brighter, now that you know someone grew it.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var PUF = shroom('g-puff', 0x2a5aa8, 0xe8dcc0, {}), BAL = shroom('g-ball', 0xb88a20, 0xe8dcc0, {});
    function home(t) { return !(gc().twinsOut ? gc().twinsOut(t) : win(t, 0.30, 0.80)); }
    function twin(name, look, sp) {
      return { name: name, role: 'A Puffball twin (young mushroom)', look: look, leaveAct: 'Off to explore the caverns', awayAct: 'Exploring the caverns, quickly (for mushrooms)',
        present: home, start: function () { return 'beds'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 1.6, y: sp, face: 'down', act: 'Bouncing a little', wait: [1000, 2000] },
          beds: { x: 4.5, y: sp + 0.2, face: 'up', anim: 'reach', act: 'Watering the young glowcaps', wait: [6000, 9000] } },
        edges: { door: ['mid'], mid: ['door', 'beds'], beds: ['mid'] }, next: function () { return 'beds'; },
        lines: { beds: ['"Grow! ...Please!"'], mid: ['"Hop!"'], click: ['"We help in the garden! We\'re growing a lamp for Nutmeg! For her to see the sky with! Well. When she sees it."', '"Morel says the Tall Ones grew the very first glowcaps right here, singing. We sing to them too. We\'re not very good."'], arrive: ['"Home!"'], leave: ['"Exploring!"'] } };
    }
    GW.Interior.addRoom({
      key: 'glow-garden', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Spore Garden', sub: 'The Glowcap Caverns, Underneath', subClosed: 'Lamps grown to order.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No window: the garden makes its own light.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [twin('Puff', PUF, 2.2), twin('Ball', BAL, 3.4)]
    });
  })();
})();
