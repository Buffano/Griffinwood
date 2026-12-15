/* Griffinwood Village - js/interior-velmarrow5.js (v36)
 * Three rooms in the Sunken Ward (js/sunken.js opens them):
 *   'sunken-mechanism'   The Mechanism Hall, behind the round door (open once clues 1-11 are found): the great wheels, the level gauges,
 *                        the centre column with the keyhole, and the carved stone of the Bargain (Mystery clue 12 'bargain' and the
 *                        one-time finale card, GW.Mystery.finale()). A spirit level (egg level-bubble). No people: she has just left.
 *   'sunken-bells'       The Bell Room in the Bell Dome: the five bells under the city (each rings its note), rain-chains, a porthole, and
 *                        a bench where they hum the tower tune back to you (egg bells-hum).
 *   'sunken-ferryhouse'  The Ferry House: the timetable (egg ferry-timetable), life rings, kettle, Hob's hammock, Wenna's chair, models.
 *                        Hob Lowtide when he is not out on the gauges; Wenna Drizzle when she is not at the ferry.
 * Registers with GW.Interior.addRoom(); load after js/interior-velmarrow4.js. All furniture is painted with poly() (furniture map).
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
  function goRoomLater(from, to, ms) { setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === from) GW.Interior.go(to); } catch (e) { /* stays */ } }, ms || 600); }
  function sun() { return GW.Sunken || {}; }
  function gear(F, cu, cz, r, col, dk) {          // a big brass wheel painted in wall space (teeth, spokes, hub)
    for (var dz = -r - 3; dz <= r + 3; dz++) for (var du = -r - 3; du <= r + 3; du++) {
      var d = Math.hypot(du, dz), a = Math.atan2(dz, du), tooth = (Math.floor((a + Math.PI) / (Math.PI * 2) * 16) % 2) === 0;
      if (d <= r + (tooth ? 3 : 0) && d > r - 3) F(cu + du, cz + dz, 1, 1, d > r ? dk : col);
      else if (d < 4) F(cu + du, cz + dz, 1, 1, dk);
      else if (d < r - 3 && [0, 1, 2, 3, 4, 5].some(function (k) { var sa = k * Math.PI / 3, px = Math.cos(sa), py = Math.sin(sa); return Math.abs(du * py - dz * px) < 1.2 && du * px + dz * py > 0; })) F(cu + du, cz + dz, 1, 1, col);
    }
  }
  function bell(g, cx, cy, r) { for (var yy = 0; yy < r * 1.4; yy++) { var w = Math.round(r * 0.45 + (r * 0.55) * Math.pow(yy / (r * 1.4), 1.6)); R(g, cx - w, cy + yy, w * 2, 1, yy < 2 ? '#e8c860' : (yy % 6 === 0 ? '#a07a2a' : '#c8a040')); } R(g, cx - r, cy + Math.round(r * 1.4), r * 2, 2, '#8a6a20'); }

  // =================================================================== The Mechanism Hall (the finale)
  (function () {
    var GEOM = { nx: 9, ny: 7, wh: 180 }, DU = 34, ART = null, stoneN = 0, lvN = 0;
    var COLUMN = { x0: 4.1, y0: 1.6, x1: 5.1, y1: 2.6 }, STONE = { x0: 3.2, y0: 3.6, x1: 6.0, y1: 4.1 }, RAIL = { x0: 1.4, y0: 5.4, x1: 7.8, y1: 5.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3601, door: { u0: DU }, noWindow: true, planks: ['#6a6478', '#5a5468', '#4a4458', '#3a3448', '#8a8498'],
        floorFn: function (ix, iy) { if (iy > 5.7 && iy < 6.6) return ((Math.floor(ix * 3) + Math.floor(iy * 6)) & 1) ? '#3e5c80' : '#4a6a90'; var c = ((Math.floor(ix * 1.5) + Math.floor(iy * 1.5)) & 1) ? '#6a6478' : '#5a5468'; if (Math.hypot(ix - 4.6, iy - 2.1) < 1.9 && Math.hypot(ix - 4.6, iy - 2.1) > 1.75) c = '#c89a34'; return c; },
        wallPaint: stoneWalls(['#7a7488', '#6a6478', '#8a8498'], ['#3a3448', '#2a2438']),
        decor: function (WR, WL) {
          // the great wheels (right wall), turning very slowly (painted; the light on them moves)
          gear(WR.F, 36, 110, 26, '#c89a34', '#7a5418'); gear(WR.F, 86, 132, 18, '#b88a2a', '#6a4810'); gear(WR.F, 118, 96, 22, '#c89a34', '#7a5418');
          // the level gauges (left wall): five brass tubes, every one showing the same blue line
          for (var i = 0; i < 5; i++) { var u = 52 + i * 12; WL.F(u, 50, 6, 70, WL.D('#c89a34')); WL.F(u + 1, 52, 4, 66, '#2a3a4a'); WL.F(u + 1, 52, 4, 30, '#3a7ae0'); WL.F(u, 81, 6, 1, '#f0e8d8'); }
          // the spirit level (left wall, by the door)
          WL.F(94, 100, 28, 6, WL.D('#7a5232')); WL.F(104, 101, 8, 4, '#c8e8a0'); WL.F(107, 102, 2, 2, '#f8fff0');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the centre column with the keyhole (the blue stone's outline glows)
      box(g, COLUMN.x0, COLUMN.y0, COLUMN.x1, COLUMN.y1, 0, 120, '#8a8498', '#7a7488', '#6a6478');
      var kh = P(4.6, COLUMN.y1, 60); ell(g, kh[0], kh[1], 6, 8, '#1a2a4a'); ell(g, kh[0], kh[1], 3, 5, '#3a7ae0'); R(g, kh[0] - 1, kh[1] + 5, 2, 6, '#1a2a4a');
      halo(gg, kh[0], kh[1], 44, '#4a90ff', 0.5); art.flames.push([kh[0], kh[1], 6000]);
      // brass pipes to the wheels
      L.line(g, kh[0] + 6, kh[1] - 50, kh[0] + 60, kh[1] - 90, '#c89a34'); L.line(g, kh[0] + 6, kh[1] - 49, kh[0] + 60, kh[1] - 89, '#7a5418');
      // the carved stone of the Bargain
      box(g, STONE.x0, STONE.y0, STONE.x1, STONE.y1, 0, 36, '#a49eb0', '#8a8498', '#6a6478');
      var sp = P(4.6, STONE.y1, 18);
      R(g, sp[0] - 30, sp[1] - 12, 14, 6, '#8a8aa8'); for (i = 0; i < 4; i++) R(g, sp[0] - 28 + i * 3, sp[1] - 5, 1, 3, '#5a8ac8');   // the rain
      R(g, sp[0] - 8, sp[1] - 10, 16, 16, '#6a6478'); for (i = 0; i < 8; i++) { var a2 = i * Math.PI / 4; R(g, Math.round(sp[0] + Math.cos(a2) * 6), Math.round(sp[1] - 2 + Math.sin(a2) * 6), 2, 2, '#c89a34'); }   // the wheel
      R(g, sp[0] + 16, sp[1] - 8, 6, 8, '#3a7ae0'); R(g, sp[0] + 15, sp[1] - 10, 8, 2, '#e0bc54');                                   // the crown-key
      R(g, sp[0] - 30, sp[1] + 6, 60, 1, '#5a5468');
      var sz = boxRect(STONE.x0, STONE.y0, STONE.x1, STONE.y1, 0, 40, 4);
      add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, fn: function (sc) {
        stoneN++;
        if (stoneN > 1 && GW.Mystery && GW.Mystery.has && GW.Mystery.has('bargain')) {
          sc.say(['The carved stone: a raincloud, a great wheel, a crown with a blue stone, and a little figure bowing. Underneath: "THANK YOU." And underneath that, smaller, in a different hand: "YOU ARE WELCOME."', 'The wheels turn a notch. The gauges all say the same thing. Somewhere far above, it is raining, exactly as much as it should.'][stoneN % 2], sp[0], sp[1] - 40, 'parch');
          return;
        }
        sc.say('The great carved stone tells it all, in pictures and in plain words. Long ago, when the water rose over Velmarrow, the rain and the city made a bargain. The rain would keep falling, always, so the city would never dry. The old wheels under the Ward would keep the water level, always, so the city would never flood. And once a year, at midnight, the Keeper would come down with the crown, turn the blue stone in the keyhole, and say thank you. And the rain would say: you are welcome. That is all. It is all very polite. As you read the last line, every gauge on the wall glows, the great wheels turn one notch, and far above, for a moment, the rain goes soft.', sp[0], sp[1] - 40, 'parch');
        GW.rainHushAt = Date.now();
        try { if (GW.Mystery) { GW.Mystery.clue('bargain'); if (GW.Mystery.finale) setTimeout(function () { GW.Mystery.finale(); }, 2600); } } catch (e) { /* optional */ }
        try { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('bell3'); } catch (e) { /* optional */ }
      } });
      var cz = boxRect(COLUMN.x0, COLUMN.y0, COLUMN.x1, COLUMN.y1, 30, 100, 2);
      add({ x: cz.x, y: cz.y, w: cz.w, h: cz.h, texts: ['The centre column, and in it a keyhole the exact shape of a small blue stone. It is empty now. Once a year, at midnight, it is not.', 'Around the keyhole, worn smooth by three hundred years of thank-yous: a ring of tiny carved herons, all bowing.'] });
      // the spirit level (egg)
      var lv = W('L', 108 / 16, 0, 103);
      art.eggs['level-bubble'] = { sx: lv[0], sy: lv[1] };
      add({ x: lv[0] - 22, y: lv[1] - 12, w: 44, h: 24, fn: function (sc) { lvN++; sc.say(lvN % 2 ? 'A spirit level, screwed to the wall. Its little bubble sits perfectly in the middle. It has sat perfectly in the middle for three hundred years. Of course it has.' : 'You tap the spirit level. The bubble wobbles, and goes straight back to the middle. It has a job to do.', lv[0], lv[1] - 20, 'parch'); sc.findEgg('level-bubble'); } });
      // the rail before the channel, and the water channel turning a little wheel
      box(g, RAIL.x0, RAIL.y0, RAIL.x1, RAIL.y1, 0, 14, '#c89a34', '#9a7024', '#7a5418');
      var wh = P(7.0, 6.2, 0); for (i = 0; i < 6; i++) { var a3 = i * Math.PI / 3; L.line(g, wh[0], wh[1] - 10, Math.round(wh[0] + Math.cos(a3) * 10), Math.round(wh[1] - 10 + Math.sin(a3) * 10), '#7a5232'); }
      add({ x: wh[0] - 16, y: wh[1] - 26, w: 32, h: 30, texts: ['A channel of canal water runs through the hall, turning a little wheel. It turns at exactly the speed of the rain.'] });
      // her footprints, leading away (she was here, and left)
      for (i = 0; i < 5; i++) { var fp = P(1.4 + i * 0.5, 3.2 + (i % 2) * 0.2, 0); R(g, fp[0], fp[1], 3, 2, 'rgba(60,80,110,0.5)'); }
      add({ x: P(2.2, 3.3, 0)[0] - 30, y: P(2.2, 3.3, 0)[1] - 10, w: 60, h: 20, texts: ['Small wet footprints on the stone, leading from the column to the door. Somebody was here not very long ago. Somebody who knew exactly where to stand.'] });
      doorStatic(add, 'mech-door', 'sunken-mechanism', 'Out through the round door. Behind you, the wheels go on turning, very quietly, keeping everything exactly as it should be.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'sunken-mechanism', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Mechanism Hall', sub: 'Under the Sunken Ward, Velmarrow', subClosed: 'The wheels, the gauges, and the stone.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'No windows down here. Only the sound of the rain, very far above, and the wheels, keeping time with it.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: []
    });
  })();

  // =================================================================== The Bell Room
  (function () {
    var GEOM = { nx: 6, ny: 6, wh: 150 }, DU = 34, ART = null, humN = 0;
    var BELLS = [[1.4, 1.0, 13], [2.2, 1.0, 11], [3.0, 1.0, 10], [3.8, 1.0, 8], [4.6, 1.0, 6]], BENCH = { x0: 2.0, y0: 3.8, x1: 4.2, y1: 4.3 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3602, door: { u0: DU }, noWindow: true, planks: ['#6a7a7a', '#5a6a6a', '#4a5a5a', '#3a4a4a', '#8a9a9a'],
        floorFn: function (ix, iy) { var r = Math.hypot(ix - 3, iy - 3); return r < 2.4 ? (((Math.floor(r * 3) & 1) ? '#6a7a7a' : '#7a8a8a')) : '#5a6a6a'; },
        wallPaint: stoneWalls(['#5a7a7a', '#4a6a6a', '#6a8a8a'], ['#2a3a3a', '#1a2a2a']),
        decor: function (WR, WL) {
          // rain-chains down both walls (cups of water, one under another)
          [20, 70].forEach(function (u) { for (var z = 10; z < 140; z += 9) { WR.F(u, z, 4, 3, '#c89a34'); WR.F(u + 1, z + 1, 2, 1, '#8aa4c8'); WR.F(u + 2, z + 3, 1, 6, '#9a7024'); } });
          [80].forEach(function (u) { for (var z = 10; z < 140; z += 9) { WL.F(u, z, 4, 3, WL.D('#c89a34')); WL.F(u + 2, z + 3, 1, 6, WL.D('#9a7024')); } });
          // a round porthole onto the water outside (fish going by)
          for (var dz = -12; dz <= 12; dz++) for (var du = -12; du <= 12; du++) { var d = Math.hypot(du, dz); if (d < 12) WR.F(48 + du, 100 + dz, 1, 1, d > 10 ? '#c89a34' : (Math.abs(du - 2) < 3 && Math.abs(dz) < 1 ? '#f0b040' : '#2a5a7a')); }
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      var b0 = P(1.0, 1.0, 120), b1 = P(5.0, 1.0, 120); L.line(g, b0[0], b0[1], b1[0], b1[1], '#4a2a18'); L.line(g, b0[0], b0[1] + 1, b1[0], b1[1] + 1, '#3a1a10');
      BELLS.forEach(function (b, j) {
        var top = P(b[0], b[1], 116); bell(g, top[0], top[1], b[2]); halo(gg, top[0], top[1] + b[2], 26, '#ffd080', 0.25);
        add({ x: top[0] - b[2] - 2, y: top[1] - 4, w: b[2] * 2 + 4, h: b[2] * 2, fn: function (sc) { L.sfx('bell' + (j + 1)); sc.say(['BONG.', 'bong.', 'dong.', 'ding.', 'DING.'][j] + ' The bell answers softly, as if it has been waiting all day for somebody to ask.', top[0], top[1] - 10, 'parch'); } });
      });
      box(g, BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 10, '#7a5232', '#5a3a22', '#4a2a18');
      var bz = boxRect(BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1, 0, 12, 4);
      art.eggs['bells-hum'] = { sx: bz.x + bz.w / 2, sy: bz.y };
      add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, fn: function (sc) {
        humN++;
        sc.say('You sit on the little bench under the bells. After a moment, very softly, all by themselves, they hum: BONG, ding, dong, DING. The tower tune, played back to you, under the city. You did not ring them. They just wanted to say they remembered.', bz.x + bz.w / 2, bz.y - 10, 'parch');
        [1, 4, 3, 5].forEach(function (n, k) { setTimeout(function () { L.sfx('bell' + n); }, 300 + k * 550); });
        sc.findEgg('bells-hum');
      } });
      doorStatic(add, 'bells-door', 'sunken-bells', 'Out of the Bell Dome, onto the islet. Behind you the bells go quiet, pleased.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'sunken-bells', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Bell Room', sub: 'The Bell Dome, the Sunken Ward', subClosed: 'Five bells, humming.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the porthole: green water, a passing fish, and a very long way up, the rain on the surface.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: []
    });
  })();

  // =================================================================== The Ferry House
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 120 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, ttN = 0;
    var HAMMOCK = { x0: 3.6, y0: 3.6, x1: 5.6, y1: 4.4 }, STOVE = { x0: 0.3, y0: 0.3, x1: 0.9, y1: 0.9 }, CHAIR = { x0: 1.6, y0: 3.6, x1: 2.3, y1: 4.3 }, SHELF = { x0: 3.4, y0: 0.25, x1: 5.4, y1: 0.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3603, door: { u0: DU }, noWindow: false, planks: ['#7a5a3a', '#6a4a2a', '#5a3a22', '#4a2a1a', '#9a7a52'],
        decor: function (WR, WL) {
          // the timetable board (right wall) and the life rings
          WR.F(30, 56, 34, 30, '#3a2a1a'); WR.F(32, 58, 30, 26, '#f0e8d8'); for (var r = 0; r < 4; r++) WR.F(35, 62 + r * 5, 24, 1, '#3a3a4a'); WR.F(35, 80, 10, 1, '#c83a3a');
          [76, 92].forEach(function (u) { for (var dz = -6; dz <= 6; dz++) for (var du = -6; du <= 6; du++) { var d = Math.hypot(du, dz); if (d < 6 && d > 3) WR.F(u + du, 74 + dz, 1, 1, (Math.floor(Math.atan2(dz, du) * 2) % 2) ? '#e8e0d0' : '#c83a3a'); } });
          WL.F(70, 60, 20, 24, WL.D('#5a8ac8')); WL.F(72, 62, 16, 20, '#2a4a6a');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      var tb = W('R', 47 / 16, 0, 72);
      art.eggs['ferry-timetable'] = { sx: tb[0], sy: tb[1] - 4 };
      add({ x: tb[0] - 22, y: tb[1] - 18, w: 44, h: 36, fn: function (sc) { ttN++; sc.say(ttN % 2 ? 'The rain ferry timetable, in careful chalk: "TO GRIFFINWOOD. DEPARTS: WHENEVER. ARRIVES: EVENTUALLY. RAIN: INCLUDED (AS FAR AS THE EDGE OF THE SKY)." Somebody has added, underneath: "VERY RELIABLE."' : 'Below the timetable, a list of lost property: "1 UMBRELLA (PURPLE). 1 UMBRELLA (ALSO PURPLE). 1 SMALL CLOUD (RETURNED ITSELF)."', tb[0], tb[1] - 24, 'parch'); sc.findEgg('ferry-timetable'); } });
      // the stove and kettle
      box(g, STOVE.x0, STOVE.y0, STOVE.x1, STOVE.y1, 0, 18, '#3a3a3a', '#2a2a2a', '#1a1a1a');
      var kt = P(0.6, 0.6, 18); ell(g, kt[0], kt[1] - 4, 5, 4, '#8a9aaa'); halo(gg, kt[0], kt[1] + 6, 30, '#ff8040', 0.35); art.flames.push([kt[0], kt[1] + 4, 5000]);
      // Hob's hammock, slung between two posts
      [HAMMOCK.x0, HAMMOCK.x1].forEach(function (x) { box(g, x - 0.08, HAMMOCK.y0, x + 0.08, HAMMOCK.y0 + 0.16, 0, 30, '#6a4a2a', '#4a2a18', '#3a1a10'); });
      box(g, HAMMOCK.x0 + 0.1, HAMMOCK.y0 + 0.02, HAMMOCK.x1 - 0.1, HAMMOCK.y0 + 0.5, 14, 18, '#c8b48a', '#a8946a', '#8a7a5a');
      var hz = boxRect(HAMMOCK.x0, HAMMOCK.y0, HAMMOCK.x1, HAMMOCK.y0 + 0.5, 0, 30, 2);
      add({ x: hz.x, y: hz.y, w: hz.w, h: hz.h, texts: ['Old Hob\'s hammock, slung between two posts, with a dent exactly the shape of an otter.'] });
      art.sleepBed = { x0: HAMMOCK.x0, y0: HAMMOCK.y0, x1: HAMMOCK.x1, y1: HAMMOCK.y0 + 0.5 };
      // Wenna's chair and the model boats
      box(g, CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y1, 0, 12, '#5a3a7a', '#4a2a6a', '#3a1a5a'); box(g, CHAIR.x0, CHAIR.y0, CHAIR.x0 + 0.15, CHAIR.y1, 12, 26, '#6a4a8a', '#4a2a6a', '#3a1a5a');
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 40, '#6a4a2a', '#4a2a18', '#3a1a10');
      for (i = 0; i < 3; i++) { var mb = P(SHELF.x0 + 0.4 + i * 0.6, 0.45, 40); R(g, mb[0] - 5, mb[1] - 3, 10, 3, ['#5a2a7a', '#c83a3a', '#2a6a7a'][i]); R(g, mb[0], mb[1] - 10, 1, 7, '#3a2a1a'); R(g, mb[0] + 1, mb[1] - 9, 4, 4, '#f0e8d8'); }
      var sz = boxRect(SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 50, 2);
      add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['Model boats on a shelf: the rain ferry, a gondola, and a little ship with a duck on the front. "Her Grace\'s," says the label. "DO NOT TELL HER WE HAVE IT."'] });
      doorStatic(add, 'ferryhouse-door', 'sunken-ferryhouse', 'Out onto the quay, where the rain ferry rocks gently, waiting.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var HOB = L.prep({ key: 'sunk-hob', skin: 0x7a5a3a, hair: 0x5a3a22, dress: 0x4a5a6a, hem: 0x3a4a5a, shawl: 0x3a4a5a, shoe: 0x2a1a14, hat: 0x3a4a5a, beard: 0xd8b890, short: true, apron: null, glasses: true, pin: 0xe0bc54, sprig: 0x3a3a3a, eye: 0x1a1420 });
    var WENNA = L.prep({ key: 'sunk-wenna', skin: 0xe8c0a0, hair: 0x8a4a2a, dress: 0xe0a83a, hem: 0x3a3048, shawl: 0xe0a83a, shoe: 0x2a2020, hat: 0xe0a83a, beard: null, short: false, apron: null, glasses: false, pin: 0x5a2a7a, sprig: 0x3a3048, eye: 0x1a1420 });
    var SP = { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.8, y: 2.2, face: 'down', act: 'Pottering about the Ferry House', wait: [600, 900] } };
    GW.Interior.addRoom({
      key: 'sunken-ferryhouse', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Ferry House', sub: 'The quay, the Sunken Ward', subClosed: 'A kettle, a hammock and the timetable.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the window: the rain ferry, bobbing, and the rain, raining.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [
        { name: 'Old Hob Lowtide', role: 'Lock-keeper (otter folk)', look: HOB, leaveAct: 'Out to check the gauges', awayAct: 'Walking the planks, checking the gauges',
          present: function (t) { return !(sun().hobOut ? sun().hobOut(t) : win(t, 0.26, 0.70)); }, start: function () { return 'hammock'; },
          spots: { door: SP.door, mid: SP.mid, hammock: { x: 4.6, y: 3.3, face: 'down', anim: 'sit', act: 'In his hammock, snoozing (he checks the gauges in his sleep)', wait: [10000, 15000] },
            kettle: { x: 1.2, y: 1.3, face: 'up', anim: 'reach', act: 'Putting the kettle on, again', wait: [4000, 6000] },
            window: { x: 2.4, y: 1.0, face: 'up', act: 'Looking out at the water level. It is fine. It is always fine.', wait: [5000, 8000] } },
          edges: { door: ['mid'], mid: ['door', 'hammock', 'kettle', 'window'], hammock: ['mid'], kettle: ['mid', 'window'], window: ['mid', 'kettle'] },
          next: function (at) { var pool = ['hammock', 'kettle', 'window'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
          lines: { hammock: ['"Zzz... still level... zzz."'], kettle: ['"Tea? Rain tea. It\'s like tea, but wetter."'], window: ['"Still level. Good water. Good water."'], mid: ['"Mind the rope. And the other rope."'],
            click: ['"Hob Lowtide. Lock-keeper. Forty years. The water\'s never moved an inch. I like to think that\'s partly me. It isn\'t. But I like to think it."'],
            arrive: ['"Home. Kettle. Hammock. In that order."'], leave: ['"Gauges won\'t check themselves. Well. They might. I\'ll check they have."'] } },
        { name: 'Captain Wenna Drizzle', role: 'Skipper of the rain ferry', look: WENNA, leaveAct: 'Out to the ferry', awayAct: 'At the rain ferry on the quay',
          present: function (t) { return !(sun().wennaOut ? sun().wennaOut(t) : win(t, 0.22, 0.90)); }, start: function () { return 'chair'; },
          spots: { door: SP.door, mid: { x: 3.0, y: 2.6, face: 'down', act: 'Crossing the Ferry House', wait: [600, 900] }, chair: { x: 2.0, y: 3.2, face: 'down', anim: 'sit', act: 'Asleep in her chair, one eye on the ferry', wait: [10000, 15000] },
            board: { x: 2.8, y: 1.0, face: 'up', anim: 'reach', act: 'Rubbing out "WHENEVER" and writing it in again, neater', wait: [4000, 6000] } },
          edges: { door: ['mid'], mid: ['door', 'chair', 'board'], chair: ['mid'], board: ['mid'] },
          next: function (at) { return at === 'chair' ? 'board' : 'chair'; },
          lines: { chair: ['"Zzz. All aboard. Zzz."'], board: ['"Departs: whenever. There. Lovely."'], mid: ['"Ferry\'s fine. Ferry\'s always fine."'],
            click: ['"Captain Drizzle. The ferry runs any time, day or night. Just tap her at the quay. She knows the way better than I do."'],
            arrive: ['"Off duty. Mostly."'], leave: ['"Ferry time!"'] } }
      ]
    });
  })();
})();
