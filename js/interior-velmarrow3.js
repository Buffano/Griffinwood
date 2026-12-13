/* Griffinwood Village - js/interior-velmarrow3.js (v34)
 * Three rooms on Cathedral Heights (js/heights.js opens them):
 *   'velmarrow-nave'       The Cathedral: long pews, the rose window throwing coloured light on the aisle, the choir stalls, buckets
 *                          under the leaks, and a brass plaque high on a pillar (Mystery clue great-rising). Listen to the Damp Choir
 *                          three times and, for once, they reach the end of a song (egg choir-finish). The choir, except at noon.
 *   'velmarrow-belltower'  The Bell Tower: five bells on a frame, ropes with fluffy grips (the bell puzzle: ring as the water rings,
 *                          1-4-3-5 -> Mystery clue bells-answer), Bartholomew's chair, kettle and bed, a ladder, a slatted window, and
 *                          a very small bell that only rings for cats (egg smallest-bell). Bartholomew Toll, except on the square.
 *   'velmarrow-archives'   The Archives: tall shelves of ledgers, map drawers, a reading desk with the Keepers' ledger (Mystery clue
 *                          keepers-ledger), jars of letters, Folio's armchair, and a book 300 years overdue (egg overdue-book).
 * Registers with GW.Interior.addRoom(); load after js/interior-velmarrow2.js. Every piece of furniture is painted with poly(), so the
 * engine's furniture map (v33.1) picks it up and people route round it. All art, names and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
  var OUT = C.OUT;
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return a <= b ? t >= a && t < b : t >= a || t < b; }
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(30,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry)))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function hts() { return GW.Heights || {}; }
  function clue(id) { try { if (GW.Mystery && GW.Mystery.clue) GW.Mystery.clue(id); } catch (e) { /* optional */ } }
  // stone walls: pale ashlar courses over a dark plinth, with the same pale waterline band as the rest of Velmarrow
  function stoneWalls(base, plinth) {
    return function (Fn, D, len, lit, r2) {
      var WHt = 160, i, row;
      Fn(0, 0, len, WHt, D(base[0]));
      for (row = 0; row * 8 < WHt; row++) { Fn(0, 26 + row * 8, len, 1, D(base[1])); for (i = (row % 2) * 9; i < len; i += 18) Fn(i, 26 + row * 8, 1, 8, D(base[1])); }
      for (i = 0; i < len * 3; i++) Fn(r2() * len | 0, 30 + (r2() * 120 | 0), 1, 1, D(base[2]));
      Fn(0, 0, len, 26, D(plinth[0])); for (i = 0; i < len; i += 12) Fn(i, 2, 1, 22, D(plinth[1]));
      Fn(0, 26, len, 2, D('#c8a040')); Fn(0, 4, len, 1, D('#8aa4c8'));
    };
  }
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
  function rose(F, cu, cz, r) {           // a round rose window painted in wall space
    var cols = ['#7a4aa8', '#e0bc54', '#5a8ac8', '#c85a7a', '#5aa87a'];
    for (var dz = -r; dz <= r; dz++) for (var du = -r; du <= r; du++) {
      var d = Math.sqrt(du * du + dz * dz); if (d > r) continue;
      var a = Math.atan2(dz, du), sec = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 10), c;
      if (d > r - 1.5) c = '#3a2a3a'; else if (d < 3) c = '#e0bc54'; else if (Math.abs(d - r * 0.55) < 0.8) c = '#3a2a3a';
      else if (((a + Math.PI) * 10 / (Math.PI * 2)) % 1 < 0.12) c = '#3a2a3a'; else c = cols[(sec + (d > r * 0.55 ? 2 : 0)) % 5];
      F(cu + du, cz + dz, 1, 1, c);
    }
  }

  // =================================================================== The Nave
  (function () {
    var GEOM = { nx: 9, ny: 6, wh: 150 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, listenN = 0;
    var PEWS = [], STALLS = { x0: 2.2, y0: 0.25, x1: 7.2, y1: 0.8 }, STAND = { x: 4.7, y: 1.55 }, PILLAR = { x0: 8.1, y0: 0.2, x1: 8.7, y1: 0.8 };
    [2.6, 3.4, 4.2, 5.0].forEach(function (y) { PEWS.push([1.7, y, 4.1, y + 0.35]); PEWS.push([5.3, y, 8.4, y + 0.35]); });
    var BUCKETS = [[4.7, 3.9], [6.9, 1.6]];
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3401, door: { u0: DU }, noWindow: true, planks: ['#8a8098', '#7a7088', '#6a6078', '#4a4458', '#a49ab4'],
        floorFn: function (ix, iy) { var c = ((Math.floor(ix * 2) + Math.floor(iy * 2)) & 1) ? '#8a8098' : '#a49ab4'; if (ix > 4.15 && ix < 5.25 && iy > 1.0) c = '#7a3a5a'; return c; },
        wallPaint: stoneWalls(['#b4aac0', '#9a90a8', '#c4bad0'], ['#5a5068', '#4a4058']),
        decor: function (WR, WL) {
          rose(WR.F, 74, 112, 22);
          // tall lancet windows either side of the rose (rain-blue)
          [30, 118].forEach(function (u) { for (var z = 50; z < 120; z++) { var w = z > 112 ? Math.max(0, 6 - (z - 112)) : 6; WR.F(u - w, z, w * 2, 1, z % 8 ? '#8aa4c8' : '#3a2a3a'); } });
          // the choir's hymn board on the left wall: numbers, all of them "1" (they have never finished hymn 1)
          WL.F(56, 60, 22, 30, WL.D('#4a2a18')); for (var r = 0; r < 4; r++) { WL.F(58, 64 + r * 6, 18, 4, WL.D('#f0e8d8')); WL.F(66, 65 + r * 6, 1, 2, WL.D('#2a1a10')); }
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the rose window's coloured light on the aisle
      ['rgba(122,74,168,0.16)', 'rgba(224,188,84,0.16)', 'rgba(90,138,200,0.16)'].forEach(function (c, j) { gg.fillStyle = c; var p = P(4.3 + j * 0.3, 1.4 + j * 0.6, 0); ell(gg, p[0], p[1], 22, 8, c); });
      // choir stalls along the back wall, and the music stand
      box(g, STALLS.x0, STALLS.y0, STALLS.x1, STALLS.y1, 0, 16, '#6a4a3a', '#5a3a2a', '#4a2a1a');
      box(g, STALLS.x0, STALLS.y0, STALLS.x1, STALLS.y0 + 0.15, 16, 34, '#7a5a42', '#5a3a2a', '#4a2a1a');
      for (i = 0; i < 6; i++) { var sp = P(STALLS.x0 + 0.4 + i * 0.8, STALLS.y1, 16); R(g, sp[0] - 4, sp[1] - 2, 8, 2, '#5a2a7a'); }
      var st = P(STAND.x, STAND.y, 0); L.line(g, st[0], st[1], st[0], st[1] - 26, '#3a2a1a'); R(g, st[0] - 7, st[1] - 32, 14, 7, '#f0e8d8'); R(g, st[0] - 7, st[1] - 32, 14, 1, '#2a1a10');
      // pews
      PEWS.forEach(function (pw) { box(g, pw[0], pw[1], pw[2], pw[3], 0, 10, '#7a5a3a', '#5a3a22', '#4a2a1a'); box(g, pw[0], pw[3] - 0.08, pw[2], pw[3], 10, 20, '#8a6a4a', '#5a3a22', '#4a2a1a'); });
      // the pillar with the plaque high up
      box(g, PILLAR.x0, PILLAR.y0, PILLAR.x1, PILLAR.y1, 0, 140, '#c4bad0', '#a49ab4', '#8a8098');
      var pq = P(PILLAR.x0, PILLAR.y1, 104); R(g, pq[0] - 1, pq[1] - 8, 12, 6, '#c8a040'); R(g, pq[0], pq[1] - 7, 10, 1, '#8a6a20'); L.line(g, pq[0] - 6, pq[1] - 4, pq[0] + 22, pq[1] + 10, 'rgba(90,120,170,0.6)');
      var pz = boxRect(PILLAR.x0, PILLAR.y0, PILLAR.x1, PILLAR.y1, 80, 130, 4);
      add({ x: pz.x, y: pz.y, w: pz.w, h: pz.h, fn: function (sc) {
        sc.say('High on the pillar, far above the pews, a brass plaque and a faint blue line: "THE WATER CAME TO HERE. THE YEAR THE RAIN AGREED." Three hundred years ago, the whole nave was under the canal.', pq[0], pq[1] - 20, 'parch');
        clue('great-rising');
      } });
      // buckets under the leaks, with puddles
      BUCKETS.forEach(function (b) { var bp = P(b[0], b[1], 0); ell(g, bp[0], bp[1] + 2, 14, 5, 'rgba(120,150,200,0.45)'); box(g, b[0] - 0.12, b[1] - 0.12, b[0] + 0.12, b[1] + 0.12, 0, 9, '#8a9aaa', '#6a7a8a', '#5a6a7a'); });
      var bz = P(BUCKETS[0][0], BUCKETS[0][1], 0);
      add({ x: bz[0] - 14, y: bz[1] - 16, w: 28, h: 22, texts: ['A bucket in the aisle, catching the drips from the roof. Plink. Plonk. Plink. It is keeping better time than the choir.', 'Plink. The bucket is nearly full. Somebody will empty it into the canal, and the rain will bring it back.'] });
      // the stalls: listening to the choir
      var cz = boxRect(STALLS.x0, STALLS.y0, STALLS.x1, STALLS.y1, 0, 34, 2);
      add({ x: cz.x, y: cz.y, w: cz.w, h: cz.h, fn: function (sc) {
        var on = !(hts().choirOut ? hts().choirOut() : false) && win(GW.Interior.time(), 0.26, 0.86), sp2 = P(STAND.x, STAND.y, 40);
        if (!on) { sc.say('The choir stalls, empty. A hymn book lies open at hymn one, page one, line one. It has been open there for a very long time.', sp2[0], sp2[1] - 20, 'parch'); return; }
        listenN++;
        if (listenN % 3 === 0) { sc.say('You sit and listen. The Damp Choir starts the song again... and keeps going... past the bit where they always stop... and on, and on, to the very last note. Silence. Viola Peal lowers her finger. Mrs Plume honks in astonishment. Hetty bursts into tears. They have finished a song.', sp2[0], sp2[1] - 20, 'parch'); sc.findEgg('choir-finish'); return; }
        sc.say(['The Damp Choir sings. It is beautiful, right up until it stops, halfway, because somebody has lost their place. "From the top!" says Viola Peal.', 'They try again. They get a little further. A drip lands on Mrs Plume. They stop. "From the top!"'][(listenN - 1) % 2], sp2[0], sp2[1] - 20, 'parch');
      } });
      art.eggs['choir-finish'] = { sx: st[0], sy: st[1] - 36 };
      doorStatic(add, 'nave-door', 'velmarrow-nave', 'Out through the great doors, onto the wet square. Behind you, the choir starts again from the top.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function look(o) { return L.prep(o); }
    var VIOLA = look({ key: 'vel-viola', skin: 0xe8c0a0, hair: 0x3a2a2a, dress: 0x6a3a8a, hem: 0xe0bc54, shawl: 0x5a2a7a, shoe: 0x2a2020, hat: 0x5a2a7a, beard: null, short: false, apron: null, glasses: false, pin: 0xe0bc54, sprig: 0x3a2a4a, eye: 0x1a1420 });
    var HETTY = look({ key: 'vel-hetty', skin: 0x9a9a9a, hair: 0x1a1a1a, dress: 0xf4f0e8, hem: 0x5a2a7a, shawl: 0xe8e4dc, shoe: 0x2a2020, hat: 0xf4f4f4, beard: null, short: true, apron: null, glasses: false, pin: 0x5a2a7a, sprig: 0x3a2a4a, eye: 0x1a1420 });
    var PLUME = look({ key: 'vel-plume', skin: 0xf4f4f0, hair: 0xe8e8e0, dress: 0xf4f0e8, hem: 0x5a2a7a, shawl: 0xe8e4dc, shoe: 0xe0a030, hat: 0xe8e8e0, beard: null, short: false, apron: null, glasses: false, pin: 0xe0a030, sprig: 0x3a2a4a, eye: 0x1a1420 });
    function present(t) { return win(t, 0.26, 0.86) && !(hts().choirOut ? hts().choirOut(t) : win(t, 0.48, 0.54)); }
    function choir(name, role, lk, home, homeSpot, lines) {
      var spots = { door: { x: 0.55, y: DOORY, face: 'left' }, side: { x: 1.1, y: 3.6, face: 'up', act: 'Walking up the side aisle', wait: [500, 800] },
        front: { x: 1.2, y: 1.6, face: 'right', act: 'Crossing in front of the stalls', wait: [500, 800] } };
      spots[home] = homeSpot;
      return { name: name, role: role, look: lk, leaveAct: 'Out to the square for the noon procession', awayAct: 'Processing across the square (or gone home to dry off)',
        present: present, start: function () { return home; }, spots: spots,
        edges: (function () { var e = { door: ['side'], side: ['door', 'front'], front: ['side', home] }; e[home] = ['front']; return e; })(),
        next: function (at) { return at === home ? 'front' : home; }, lines: lines };
    }
    GW.Interior.addRoom({
      key: 'velmarrow-nave', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Cathedral', sub: 'Cathedral Heights, Velmarrow', subClosed: 'Quiet. The rose window, the drips, and a hymn book open at page one.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the rose window. Inside, it falls in colours.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [
        choir('Choirmistress Viola Peal', 'The Damp Choir', VIOLA, 'stand', { x: STAND.x - 0.1, y: STAND.y + 0.45, face: 'up', anim: 'reach', act: 'Conducting the Damp Choir with one finger ("From the top!")', wait: [7000, 10000] },
          { stand: ['"From the top! No, the OTHER top."'], front: ['"Places, everyone. Places. Has anyone seen my place?"'],
            click: ['"Viola Peal, choirmistress. We are the Damp Choir. We have been rehearsing the same song for eleven years. It is a very good song. We think. We have not heard the end."', '"Listen, if you like. Sit in the stalls. Every third time, we get further. Maths."'],
            arrive: ['"Back in, everyone, and shake off your robes. Not on the hymn books."'], leave: ['"Procession! Out we go, and sing as we walk. Mind the frogs."'] }),
        choir('Hetty', 'The Damp Choir (alto, badger)', HETTY, 'stallL', { x: 3.2, y: 1.15, face: 'up', act: 'Singing alto in the choir stalls (a very low note, very long)', wait: [8000, 12000] },
          { stallL: ['"Mmmmmmmm." (Hetty is holding the low note. She has been holding it since you came in.)'], front: ['"Excuse me, dear, just stretching my note."'],
            click: ['"Hetty. Alto. Badger. I do the low bits. The low bits are the best bits. Don\'t tell the sopranos."'], arrive: ['"Ooh, my feet are wet."'], leave: ['"Procession! My favourite. More room for the low notes outside."'] }),
        choir('Mrs Plume', 'The Damp Choir (soprano, goose)', PLUME, 'stallR', { x: 6.2, y: 1.15, face: 'up', act: 'Singing soprano in the choir stalls (and honking, a bit)', wait: [8000, 12000] },
          { stallR: ['"LAAAAA!" The windows rattle politely.'], front: ['"Honk. I mean, la."'],
            click: ['"Mrs Plume. Soprano. Goose. I can hit the high notes. I can hit them very hard."'], arrive: ['"Honk! Rehearsal!"'], leave: ['"Out we go! I lead the honking section."'] })
      ]
    });
  })();

  // =================================================================== The Bell Tower
  (function () {
    var GEOM = { nx: 5, ny: 5, wh: 160 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null;
    var TUNE = [1, 4, 3, 5], seq = [], misses = 0, catN = 0;
    var BELLS = [[1.0, 1.2, 15], [1.8, 1.2, 13], [2.6, 1.2, 11], [3.4, 1.2, 9], [4.1, 1.2, 7]];   // x, y, radius (low to high)
    var NOTE = ['', 'BONG (the deepest)', 'bong', 'dong (the middle)', 'ding', 'DING (the highest)'];
    var CHAIR = { x0: 0.5, y0: 3.4, x1: 1.2, y1: 4.1 }, BED = { x0: 3.4, y0: 3.3, x1: 4.6, y1: 4.7 }, STOVE = { x0: 2.0, y0: 4.2, x1: 2.6, y1: 4.8 }, LADDER = { x: 4.6, y: 0.3 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3402, door: { u0: DU }, noWindow: true, planks: ['#7a5a3a', '#6a4a2a', '#5a3a22', '#4a2a1a', '#9a7a52'],
        wallPaint: stoneWalls(['#a49ab4', '#8a8098', '#b4aac0'], ['#4a4058', '#3a3048']),
        decor: function (WR, WL) {
          // the slatted window over the city (right wall), and the board by the ropes (left wall)
          WR.F(52, 96, 24, 40, '#2a2a48'); for (var z = 98; z < 134; z += 5) WR.F(52, z, 24, 2, '#5a4a3a');
          WL.F(46, 56, 34, 20, WL.D('#3a2a1a')); WL.F(48, 58, 30, 16, WL.D('#e8dcc0'));
          for (var k = 0; k < 4; k++) WL.F(51 + k * 7, 68, 5, 1, WL.D('#3a2a2a'));
          WL.F(50, 63, 26, 1, WL.D('#7a3a3a'));
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the bell frame: a beam high up, the five bells hanging from it, ropes down to fluffy grips
      var b0 = P(0.5, 1.2, 128), b1 = P(4.6, 1.2, 128); L.line(g, b0[0], b0[1], b1[0], b1[1], '#4a2a18'); L.line(g, b0[0], b0[1] + 1, b1[0], b1[1] + 1, '#3a1a10'); L.line(g, b0[0], b0[1] + 2, b1[0], b1[1] + 2, '#2a1008');
      [0.5, 4.6].forEach(function (x) { var p0 = P(x, 1.2, 0), p1 = P(x, 1.2, 128); R(g, p0[0] - 2, p1[1], 4, p0[1] - p1[1], '#4a2a18'); });
      BELLS.forEach(function (b, j) {
        var top = P(b[0], b[1], 124), r = b[2];
        for (var yy = 0; yy < r * 1.4; yy++) { var w = Math.round(r * 0.45 + (r * 0.55) * Math.pow(yy / (r * 1.4), 1.6)); R(g, top[0] - w, top[1] + yy, w * 2, 1, yy < 2 ? '#e8c860' : (yy % 6 === 0 ? '#a07a2a' : '#c8a040')); }
        R(g, top[0] - Math.round(r * 1.0), top[1] + Math.round(r * 1.4), Math.round(r * 2.0), 2, '#8a6a20');
        var rp = P(b[0], b[1] + 0.15, 30), rt = P(b[0], b[1] + 0.15, 118); L.line(g, rt[0], rt[1], rp[0], rp[1], '#c8b48a');
        var sal = ['#c85a5a', '#5a8ac8', '#e0bc54', '#5aa87a', '#9a5ac8'][j];
        ell(g, rp[0], rp[1] + 6, 3, 6, OUT); ell(g, rp[0], rp[1] + 6, 2, 5, sal);
        add({ x: rp[0] - 10, y: rp[1] - 8, w: 20, h: 26, fn: function (sc) { ring(sc, j + 1, rp[0], rp[1]); } });
      });
      // the ladder up to the belfry hatch
      var l0 = P(LADDER.x, LADDER.y, 0), l1 = P(LADDER.x, LADDER.y, 150); L.line(g, l0[0] - 4, l0[1], l1[0] - 4, l1[1], '#7a5a3a'); L.line(g, l0[0] + 4, l0[1], l1[0] + 4, l1[1], '#7a5a3a');
      for (i = 8; i < 150; i += 10) { var lr = P(LADDER.x, LADDER.y, i); R(g, lr[0] - 4, lr[1], 9, 1, '#6a4a2a'); }
      add({ x: l0[0] - 10, y: l1[1], w: 20, h: l0[1] - l1[1] - 30, texts: ['The ladder up to the belfry, where the big bells live. A sign: "BARTHOLOMEW ONLY. AND MOTHS."'] });
      // Bartholomew's corner: armchair, kettle on a little stove, a bed
      shadowOn(g, (CHAIR.x0 + CHAIR.x1) / 2, (CHAIR.y0 + CHAIR.y1) / 2, 18, 7, 0.25);
      box(g, CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y1, 0, 12, '#6a3a5a', '#5a2a4a', '#4a1a3a'); box(g, CHAIR.x0, CHAIR.y0, CHAIR.x0 + 0.15, CHAIR.y1, 12, 28, '#7a4a6a', '#5a2a4a', '#4a1a3a');
      box(g, STOVE.x0, STOVE.y0, STOVE.x1, STOVE.y1, 0, 16, '#3a3a3a', '#2a2a2a', '#1a1a1a');
      var kt = P((STOVE.x0 + STOVE.x1) / 2, (STOVE.y0 + STOVE.y1) / 2, 16); ell(g, kt[0], kt[1] - 4, 5, 4, '#c8a040'); R(g, kt[0] + 4, kt[1] - 6, 3, 1, '#c8a040'); halo(gg, kt[0], kt[1] + 6, 30, '#ff8040', 0.35); art.flames.push([kt[0], kt[1] + 4, 5000]);
      add({ x: kt[0] - 12, y: kt[1] - 14, w: 24, h: 24, texts: ['A brass kettle on a little iron stove. Bartholomew makes his tea "about four bells strong".'] });
      box(g, BED.x0, BED.y0, BED.x1, BED.y1, 0, 8, '#8a7a9a', '#5a4a3a', '#4a3a2a'); box(g, BED.x0, BED.y0 + 0.1, BED.x1, BED.y0 + 0.45, 8, 11, '#f0e8d8', '#c8c0b0', '#b8b0a0');
      var bz = boxRect(BED.x0, BED.y0, BED.x1, BED.y1, 0, 12, 2); add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['Bartholomew\'s bed, right under the bells. "Best sleep in Velmarrow," he says. "Can\'t hear a thing." He is a little deaf.'] });
      art.sleepBed = { x0: BED.x0, y0: BED.y0, x1: BED.x1, y1: BED.y1 };
      // the board: RING AS THE WATER RINGS
      var bd = W('L', 63 / 16, 0, 66); add({ x: bd[0] - 22, y: bd[1] - 14, w: 36, h: 26, texts: ['A board by the ropes, in careful old letters: "RING AS THE WATER RINGS." Underneath, newer: "LOW TO HIGH, LEFT TO RIGHT. ONE, TWO, THREE, FOUR, FIVE."'] });
      // the smallest bell, by the window (egg)
      var sb = P(3.2, 0.1, 104); L.line(g, sb[0], sb[1] - 10, sb[0], sb[1], '#8a6a20'); ell(g, sb[0], sb[1] + 2, 3, 2, '#e8c860');
      art.eggs['smallest-bell'] = { sx: sb[0], sy: sb[1] };
      add({ x: sb[0] - 10, y: sb[1] - 12, w: 20, h: 20, fn: function (sc) {
        catN++; var pk = false;
        try { pk = GW.RoadTrip.catMap(GW.Heights._K.dayIndex()) === 'Heights'; } catch (e) { /* stays */ }
        sc.say(pk ? 'A very small bell by the window. You ring it. You hear nothing at all. But a moment later, a black cat appears on the window ledge, looking at you as if you called. It is Pocket. He sits, washes one paw, and leaves. The smallest bell only rings for cats.'
          : 'A very small bell by the window. You ring it. You hear nothing at all. Bartholomew smiles: "That one only rings for cats. There\'s none about today. Pocket\'s elsewhere."', sb[0], sb[1] - 16, 'parch');
        sc.findEgg('smallest-bell');
      } });
      doorStatic(add, 'tower-door', 'velmarrow-belltower', 'Out onto the square. Above you, the bells hum to themselves.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function tollHere() { try { return GW.Interior.current() === 'velmarrow-belltower' && !(hts().bellOut ? hts().bellOut() : false); } catch (e) { return false; } }
    function ring(sc, n, x, y) {
      L.sfx('bell' + n); seq.push(n);
      var ok = seq.every(function (v, k) { return TUNE[k] === v; }), keeper = tollHere();
      if (!ok && n === TUNE[0]) { seq = [n]; ok = true; }        // starting again from the first note is not a mistake
      if (!ok) {
        seq = []; misses++; setTimeout(function () { L.sfx('bell0'); }, 260);
        sc.say(misses >= 3 && keeper ? 'CLANG. Wrong. Bartholomew hums, helpfully: "Bong... ding... and then, hmm. I always forget the rest. Ask the water."'
          : keeper ? NOTE[n].toUpperCase() + '... and then CLANG, the bells disagree. "Close!" says Bartholomew. "I think."' : NOTE[n].toUpperCase() + '... CLANG. The bells disagree.', x, y - 20, 'parch');
        return;
      }
      if (seq.length < TUNE.length) { sc.say(NOTE[n] + '...', x, y - 20, 'parch'); return; }
      seq = []; misses = 0; GW.bellsAnswered = Date.now();
      sc.say('Bong, ding, dong, DING. The tower holds its breath. Then, from far below the city, under the Grand Canal, the same four notes ring back, soft as rain. Down on the water, every gondola stops for a moment to listen. "Well, I never," says Bartholomew. "It answered."', x, y - 20, 'parch');
      clue('bells-answer');
    }
    var TOLL = L.prep({ key: 'vel-toll', skin: 0xe0b898, hair: 0xe8e8f0, dress: 0x5a3a2a, hem: 0x3a2a1a, shawl: 0x3a2a4a, shoe: 0x2a1a14, hat: 0x3a2a4a, beard: 0xe8e8f0, short: true, apron: null, glasses: true, pin: 0xe0bc54, sprig: 0x3a2a1a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'velmarrow-belltower', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Bell Tower', sub: 'Cathedral Heights, Velmarrow', subClosed: 'The bells, the ropes, and the rain on the slats.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the slats: the whole of Velmarrow in the rain, and the canal shining like a ribbon.'; },
      build: function (sc) { ambOn(sc); seq = []; }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Bartholomew Toll', role: 'The bell-keeper', look: TOLL, leaveAct: 'Down to the square to ring the handbell', awayAct: 'On the cathedral square with his handbell',
        present: function (t) { return !(hts().bellOut ? hts().bellOut(t) : (win(t, 0.34, 0.38) || win(t, 0.72, 0.76))); },
        start: function () { return win(GW.Interior.time ? GW.Interior.time() : 0.5, 0.88, 0.22) ? 'chair' : 'ropes'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.2, y: 2.6, face: 'down', act: 'Pottering about the tower', wait: [600, 900] },
          ropes: { x: 2.6, y: 1.9, face: 'up', anim: 'reach', act: 'Checking the bell ropes, one by one, counting in bells', wait: [6000, 9000] },
          chair: { x: 1.5, y: 3.7, face: 'left', anim: 'sit', act: 'In his armchair (asleep, if it is night, and snoring in B flat)', wait: [9000, 14000] },
          kettle: { x: 2.3, y: 3.8, face: 'down', anim: 'reach', act: 'Making tea, "about four bells strong"', wait: [4000, 6000] },
          window: { x: 3.4, y: 0.9, face: 'up', act: 'Looking out through the slats over the city', wait: [5000, 7000] } },
        edges: { door: ['mid'], mid: ['door', 'ropes', 'chair', 'kettle', 'window'], ropes: ['mid', 'window'], chair: ['mid'], kettle: ['mid'], window: ['mid', 'ropes'] },
        next: function (at) { var night = win(GW.Interior.time ? GW.Interior.time() : 0.5, 0.88, 0.22); if (night) return 'chair'; var pool = ['ropes', 'chair', 'kettle', 'window'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { ropes: ['"One, two, three, four, five. All present. Good bells."'], chair: ['"Zzz... bong... zzz."'], kettle: ['"Four bells strong. Just how I like it."'], window: ['"There\'s the canal. There\'s the rain. All in order."'], mid: ['"Mind the ropes, they bite. Not really. They tickle."'],
          click: ['"Eh? Bartholomew Toll, bell-keeper. Ring one if you like! Low on the left, high on the right."', '"The board says ring as the water rings. My old master said the water has a tune. Never heard it myself. Never heard much, lately."', '"You are about three bells tall. That is a compliment."'],
          arrive: ['"Back up, and the bells are all still here. Good bells."'], leave: ['"Down to the square for the hour. Handbell. Don\'t touch the big ones while I\'m gone. Well. Gently."'] } }]
    });
  })();

  // =================================================================== The Archives
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 120 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, ledN = 0, bookN = 0;
    var DRAWERS = { x0: 3.8, y0: 0.25, x1: 5.4, y1: 0.85 }, DESK = { x0: 2.2, y0: 2.4, x1: 3.6, y1: 3.1 }, CHAIR = { x0: 4.4, y0: 3.4, x1: 5.2, y1: 4.2 }, STACK = { x0: 1.4, y0: 0.9, x1: 1.7, y1: 1.9 }, JARS = { x0: 0.25, y0: 3.8, x1: 0.7, y1: 4.7 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3403, door: { u0: DU }, noWindow: true, planks: ['#5a4a3a', '#4a3a2a', '#3a2a1a', '#2a1a10', '#7a6a4a'],
        wallPaint: stoneWalls(['#8a7a8a', '#7a6a7a', '#9a8a9a'], ['#3a2a2a', '#2a1a1a']),
        decor: function (WR, WL) {
          var Bk = ['#5a2a3a', '#2a4a5a', '#5a4a2a', '#3a5a3a', '#4a3a6a', '#6a3a2a'];
          // ledgers floor to ceiling on both walls (tall, thin spines, numbered)
          for (var r = 0; r < 7; r++) {
            for (var c = 0; c < 96; c++) { var z = 30 + r * 12; WR.F(c, z, 1, 1, WR.D('#3a2214')); if (c % 3 === 0 && (c * 7 + r * 3) % 13 > 1) { WR.F(c, z + 1, 2, 10, WR.D(Bk[(c + r) % 6])); WR.F(c, z + 6, 2, 1, WR.D('#c8a040')); } }
            for (c = 0; c < 80; c++) { if (c > 30 && c < 62 && r < 4) continue; var z2 = 30 + r * 12; WL.F(c, z2, 1, 1, WL.D('#3a2214')); if (c % 3 === 0 && (c * 5 + r) % 11 > 1) { WL.F(c, z2 + 1, 2, 10, WL.D(Bk[(c * 2 + r) % 6])); WL.F(c, z2 + 6, 2, 1, WL.D('#c8a040')); } }
          }
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the map drawers
      box(g, DRAWERS.x0, DRAWERS.y0, DRAWERS.x1, DRAWERS.y1, 0, 30, '#6a4a2a', '#5a3a22', '#4a2a1a');
      for (i = 0; i < 4; i++) { var dz = 4 + i * 7, dl = P(DRAWERS.x0 + 0.1, DRAWERS.y1, dz), dr = P(DRAWERS.x1 - 0.1, DRAWERS.y1, dz); L.line(g, dl[0], dl[1], dr[0], dr[1], '#3a2214'); var hd = P((DRAWERS.x0 + DRAWERS.x1) / 2, DRAWERS.y1, dz + 3); R(g, hd[0] - 2, hd[1], 4, 1, '#c8a040'); }
      var mz = boxRect(DRAWERS.x0, DRAWERS.y0, DRAWERS.x1, DRAWERS.y1, 0, 30, 2);
      add({ x: mz.x, y: mz.y, w: mz.w, h: mz.h, texts: ['Map drawers: every street of Velmarrow, every year for three hundred years. In each map the water is drawn a tiny bit lower than the one before. Somebody has been keeping it down.', 'The oldest map is in the bottom drawer. The canal is drawn right up to the cathedral steps.'] });
      // a freestanding stack of ledgers
      box(g, STACK.x0, STACK.y0, STACK.x1, STACK.y1, 0, 78, '#4a2a18', '#3a2214', '#2a1a10');
      for (i = 0; i < 6; i++) { var sz = 6 + i * 12; for (var k = 0; k < 8; k++) { var lp = P(STACK.x1, STACK.y0 + 0.08 + k * 0.12, sz); R(g, lp[0], lp[1] - 9, 2, 9, ['#5a2a3a', '#2a4a5a', '#5a4a2a', '#3a5a3a'][(i + k) % 4]); } }
      // the reading desk, the magnifier, and the Keepers' ledger (clue)
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 22, '#7a5a3a', '#5a3a22', '#4a2a1a');
      var bk = P(2.8, 2.75, 22); R(g, bk[0] - 10, bk[1] - 4, 20, 6, '#f0e8d8'); R(g, bk[0], bk[1] - 4, 1, 6, '#8a7a6a'); for (i = 0; i < 4; i++) { R(g, bk[0] - 8, bk[1] - 3 + i, 6, 1, '#6a5a4a'); R(g, bk[0] + 2, bk[1] - 3 + i, 6, 1, '#6a5a4a'); }
      var mg = P(3.3, 2.6, 22); ell(g, mg[0], mg[1] - 4, 4, 3, '#c8a040'); ell(g, mg[0], mg[1] - 4, 3, 2, '#a8c8e8'); L.line(g, mg[0] + 3, mg[1] - 2, mg[0] + 7, mg[1] + 1, '#3a2a1a');
      var lamp = P(2.4, 2.5, 22); R(g, lamp[0], lamp[1] - 16, 1, 16, '#3a2a1a'); R(g, lamp[0] - 3, lamp[1] - 20, 7, 5, '#ffd890'); halo(gg, lamp[0], lamp[1] - 16, 70, '#ffc070', 0.5); art.flames.push([lamp[0], lamp[1] - 16, 6800]);
      var dk = boxRect(DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 26, 2);
      add({ x: dk.x, y: dk.y, w: dk.w, h: dk.h, fn: function (sc) {
        ledN++;
        sc.say(ledN % 2 ? 'A great ledger lies open under the magnifier: "THE KEEPERS OF THE LEVEL." A list of every Duchess of Velmarrow for three hundred years. Each one has signed in the same place, in the same words: "Key: kept." The latest signature is very small, and very purple.'
          : 'You turn the pages. Duchess after Duchess, "Keeper of the Level". Key: kept. Key: kept. Key: kept. Folio sniffs. "Nobody knows what key. The ledger does not say. Ledgers are like that."', bk[0], bk[1] - 20, 'parch');
        clue('keepers-ledger');
      } });
      // damp-proof jars of letters
      box(g, JARS.x0, JARS.y0, JARS.x1, JARS.y1, 0, 30, '#5a3a22', '#4a2a18', '#3a1a10');
      for (i = 0; i < 3; i++) { var jp = P((JARS.x0 + JARS.x1) / 2, JARS.y0 + 0.15 + i * 0.3, 30); ell(g, jp[0], jp[1] - 6, 4, 6, 'rgba(200,230,240,0.55)'); R(g, jp[0] - 2, jp[1] - 9, 4, 5, '#f0e8d8'); R(g, jp[0] - 3, jp[1] - 13, 6, 2, '#8a6a20'); }
      var jz = boxRect(JARS.x0, JARS.y0, JARS.x1, JARS.y1, 0, 46, 2);
      add({ x: jz.x, y: jz.y, w: jz.w, h: jz.h, texts: ['Damp-proof jars, each holding one letter, sealed with wax. The labels say things like "To whoever finds this when the water goes down." The water has not gone down. The letters wait.'] });
      // Folio's armchair
      shadowOn(g, (CHAIR.x0 + CHAIR.x1) / 2, (CHAIR.y0 + CHAIR.y1) / 2, 18, 7, 0.25);
      box(g, CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y1, 0, 12, '#4a6a4a', '#3a5a3a', '#2a4a2a'); box(g, CHAIR.x1 - 0.15, CHAIR.y0, CHAIR.x1, CHAIR.y1, 12, 28, '#5a7a5a', '#3a5a3a', '#2a4a2a');
      // the returns trolley, with one very overdue book (egg)
      var rt = P(1.2, 3.4, 0); box(g, 1.0, 3.2, 1.6, 3.6, 0, 16, '#6a4a2a', '#4a2a18', '#3a1a10');
      var ob = P(1.3, 3.4, 16); R(g, ob[0] - 5, ob[1] - 4, 10, 4, '#5a2a3a'); R(g, ob[0] - 5, ob[1] - 4, 10, 1, '#c8a040');
      art.eggs['overdue-book'] = { sx: ob[0], sy: ob[1] - 6 };
      add({ x: rt[0] - 16, y: rt[1] - 30, w: 32, h: 32, fn: function (sc) {
        bookN++;
        if (bookN === 1 || bookN % 3 === 0) { sc.say('On the returns trolley: "A HISTORY OF UMBRELLAS", borrowed from the Archives three hundred years ago and returned this morning by somebody\'s great-great-great-(many greats)-grandchild. The fine is one rupee. You have no rupees. Nobody in Velmarrow has ever had a rupee. Folio sniffs, and writes you an IOU instead.', ob[0], ob[1] - 16, 'parch'); sc.findEgg('overdue-book'); return; }
        sc.say(['The returns trolley. The book on it smells, Folio says, "of three hundred years and somebody\'s attic".', 'A slip in the overdue book: "Sorry. It was raining."'][bookN % 2], ob[0], ob[1] - 16, 'parch');
      } });
      doorStatic(add, 'archive-door', 'velmarrow-archives', 'Out into the cloister. The roses nod at you. They like the rain.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var FOLIO = L.prep({ key: 'vel-folio', skin: 0x5a4a4a, hair: 0x3a3030, dress: 0x6a5a4a, hem: 0x3a3a2a, shawl: 0x7a6a3a, shoe: 0x2a1a14, hat: 0x3a3030, beard: null, short: true, apron: null, glasses: true, pin: 0xe0bc54, sprig: 0x3a3a2a, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'velmarrow-archives', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Archives', sub: 'Cathedral Heights, Velmarrow', subClosed: 'Closed. The ledgers are resting. A note: "BACK AT DUSK, WITH THE ROSES."',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No windows in the Archives. Windows let in damp. Damp is the enemy. Damp is also everywhere.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Folio Ashgrove', role: 'Archivist (mole)', look: FOLIO, leaveAct: 'Out to tend the cloister roses', awayAct: 'Tending the cloister roses, or at home asleep',
        present: function (t) { return hts().folioIn ? hts().folioIn(t) : win(t, 0.26, 0.72); }, start: function () { return 'desk'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.0, y: 1.8, face: 'down', act: 'Shuffling between the shelves, nose first', wait: [600, 900] },
          desk: { x: 2.9, y: 3.6, face: 'up', anim: 'reach', act: 'At the reading desk, with the magnifier (he doesn\'t need it; he reads by smell)', wait: [7000, 10000] },
          drawers: { x: 4.6, y: 1.4, face: 'up', anim: 'reach', act: 'Sniffing through the map drawers', wait: [5000, 7000] },
          shelf: { x: 2.6, y: 0.9, face: 'up', anim: 'reach', act: 'Reshelving ledgers by smell', wait: [5000, 7000] },
          chair: { x: 4.2, y: 3.8, face: 'right', anim: 'sit', act: 'In his armchair, with a ledger and a cup of something warm', wait: [8000, 12000] } },
        edges: { door: ['mid'], mid: ['door', 'desk', 'drawers', 'shelf', 'chair'], desk: ['mid', 'chair'], drawers: ['mid', 'shelf'], shelf: ['mid', 'drawers'], chair: ['mid', 'desk'] },
        next: function (at) { var pool = ['desk', 'drawers', 'shelf', 'chair'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { desk: ['"Ahh. Ink, vellum, and Duchess."'], drawers: ['"This one smells of the year the bridges went up. Lovely."'], shelf: ['"Ledger nine hundred and four. Smells of turnips. Correct."'], chair: ['"A sit-down, a ledger, a warm cup. Archiving."'], mid: ['"Mind the ledgers. They bite. No, that is damp. Damp bites."'],
          click: ['"Folio Ashgrove, archivist. I know where everything is by smell. You smell like the Old Quarter. Ink and umbrellas. Welcome."', '"The Keepers\' ledger is on the desk. Every Duchess signs it. \'Key: kept.\' I have always wanted to know what key. The ledger smells of brass, if that helps."'],
          arrive: ['"Back to the ledgers. They missed me. I can tell."'], leave: ['"Out to the roses. They like the rain. I like them. It is a simple arrangement."'] } }]
    });
  })();
})();
