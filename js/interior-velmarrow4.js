/* Griffinwood Village - js/interior-velmarrow4.js (v35)
 * Three rooms in the Crown (js/crown.js opens them, once Captain Sternwater's riddle is answered):
 *   'crown-throne'   The Throne Room: purple carpet, gold pillars, the crest, the throne with a folded towel (egg throne-towel).
 *                    Chamberlain Dropwhistle, except when he is out on the steps.
 *   'crown-gallery'  The Portrait Gallery: nine Duchesses in the same crown, each under her own cloud. The oldest has the blue stone in
 *                    a keyhole under the water (Mystery clue same-crown); one little cloud has drifted frames (egg portrait-cloud).
 *   'crown-study'    The Private Study: her desk and the household accounts (egg sock-ledger), the model of the canals under glass
 *                    (Mystery clue model-glass), the purple sun hat, a crown case with a blue glow. The Duchess on her study nights.
 * Registers with GW.Interior.addRoom(); load after js/interior-velmarrow3.js. All furniture is painted with poly(), so the engine's
 * furniture map (v33.1) records it. All original.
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

  function crownWalls(base, trim) {        // palace walls: pale panelling over purple wainscot, gold rails
    return function (Fn, D, len, lit, r2) {
      var WHt = 160, i;
      Fn(0, 0, len, WHt, D(base[0]));
      for (i = 0; i < len; i += 24) { Fn(i + 3, 34, 18, 1, D(base[1])); Fn(i + 3, 34, 1, 90, D(base[1])); Fn(i + 20, 34, 1, 90, D(base[2])); Fn(i + 3, 123, 18, 1, D(base[2])); }
      Fn(0, 0, len, 30, D(trim[0])); for (i = 0; i < len; i += 10) Fn(i, 4, 1, 22, D(trim[1]));
      Fn(0, 30, len, 2, D('#e0bc54')); Fn(0, 128, len, 2, D('#e0bc54'));
    };
  }
  function portrait(F, u, z, w, h, seed, opts) {     // a gilt-framed portrait of a Duchess in the crown with the blue stone, under her own cloud
    opts = opts || {};
    F(u - 2, z - 2, w + 4, h + 4, '#c89a34'); F(u - 1, z - 1, w + 2, h + 2, '#8a6a20');
    var bg = ['#3a3a5a', '#4a3a4a', '#2a3a4a', '#3a4a3a', '#4a3a3a'][seed % 5]; F(u, z, w, h, bg);
    var cx = u + (w >> 1), dress = ['#6a3a8a', '#5a2a7a', '#7a3a6a', '#4a2a6a', '#6a2a5a'][seed % 5];
    F(cx - 6, z, 12, Math.round(h * 0.45), dress); F(cx - 3, z + Math.round(h * 0.45), 6, 6, '#e8c8a8');
    F(cx - 4, z + Math.round(h * 0.45) + 6, 8, 3, ['#2a1a1a', '#5a3a2a', '#8a5a2a', '#d8d8e0', '#2a1a2a'][(seed * 3) % 5]);
    if (!opts.noCrown) { F(cx - 4, z + Math.round(h * 0.45) + 9, 8, 2, '#e0bc54'); F(cx - 4, z + Math.round(h * 0.45) + 11, 1, 1, '#e0bc54'); F(cx, z + Math.round(h * 0.45) + 11, 1, 1, '#e0bc54'); F(cx + 3, z + Math.round(h * 0.45) + 11, 1, 1, '#e0bc54'); F(cx - 1, z + Math.round(h * 0.45) + 9, 2, 1, '#3a7ae0'); }
    if (!opts.noCloud) { F(cx - 5, z + h - 6, 10, 3, '#a8a8c4'); F(cx - 3, z + h - 4, 6, 2, '#b8b8d0'); for (var i = 0; i < 4; i++) F(cx - 4 + i * 3, z + h - 9, 1, 2, '#8aa4c8'); }
  }

  // =================================================================== The Throne Room (v35.1: 12 x 8, a door to the Gallery, stairs up)
  function archDoor(F, u0, w, h, wood) {          // an arched door painted on a wall (u0 along the wall, w wide, h tall), gold frame
    for (var z = 0; z < h + 4; z++) { var k = z > h - w / 2 ? Math.sqrt(Math.max(0, 1 - Math.pow((z - (h - w / 2)) / (w / 2 + 2), 2))) : 1, hw = Math.round((w / 2 + 2) * k); F(u0 + w / 2 - hw, z, hw * 2, 1, '#c89a34'); }
    for (z = 0; z < h; z++) { var k2 = z > h - w / 2 ? Math.sqrt(Math.max(0, 1 - Math.pow((z - (h - w / 2)) / (w / 2), 2))) : 1, hw2 = Math.round((w / 2) * k2); F(u0 + w / 2 - hw2, z, hw2 * 2, 1, z % 6 === 0 ? '#3a1a10' : wood); }
    F(u0 + w / 2, 0, 1, h - 2, '#2a1008'); F(u0 + w / 2 + 3, h * 0.45, 2, 2, '#e0bc54');
  }
  function goRoomLater(from, to, ms) { setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === from) GW.Interior.go(to); } catch (e) { /* stays */ } }, ms || 600); }
  (function () {
    var GEOM = { nx: 12, ny: 8, wh: 170 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, sitN = 0;
    var GDOOR = 92, SDOOR = 130;                   // the Gallery door (left wall, u px) and the stairs door (right wall, u px)
    var DAIS = { x0: 5.0, y0: 0.2, x1: 7.4, y1: 1.6 }, THRONE = { x0: 5.75, y0: 0.3, x1: 6.65, y1: 0.95 }, PILLARS = [[2.2, 1.4], [11.3, 1.6], [2.2, 6.0]];
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3501, door: { u0: DU }, noWindow: true, planks: ['#b8b2c2', '#a49eb0', '#8a849a', '#6a647a', '#d4d0dc'],
        floorFn: function (ix, iy) {
          var c = ((Math.floor(ix * 1.5) + Math.floor(iy * 1.5)) & 1) ? '#b8b2c2' : '#9a94a6';
          var car = (iy > 2.55 && iy < 3.25 && ix < 6.6) || (ix > 5.75 && ix < 6.65 && iy > 1.5 && iy < 3.25);
          if (car) c = (Math.abs(iy - 2.6) < 0.06 || Math.abs(iy - 3.2) < 0.06 || Math.abs(ix - 5.8) < 0.06 || Math.abs(ix - 6.6) < 0.06) ? '#e0bc54' : '#5a2a7a';
          return c;
        },
        wallPaint: crownWalls(['#d4d0dc', '#b8b2c2', '#e8e4ee'], ['#5a2a7a', '#4a1a6a']),
        decor: function (WR, WL) {
          [30, 160].forEach(function (u) { for (var z = 44; z < 146; z++) { var w = z > 138 ? Math.max(0, 8 - (z - 138)) : 8; WR.F(u - w, z, w * 2, 1, z % 10 ? '#8aa4c8' : '#c89a34'); } });
          // the great crest over the throne: the gold heron under a raincloud
          var cu = 96; WR.F(cu - 12, 120, 24, 2, '#c89a34'); WR.F(cu - 6, 124, 12, 6, '#a8a8c4'); for (var k = 0; k < 4; k++) WR.F(cu - 5 + k * 3, 116, 1, 3, '#8aa4c8');
          WR.F(cu - 6, 100, 10, 5, '#e0bc54'); WR.F(cu - 8, 102, 3, 2, '#e0bc54'); for (var q = 0; q < 8; q++) WR.F(cu + 2 + (q >> 1), 105 + q, 2, 1, '#e0bc54'); WR.F(cu + 5, 113, 5, 2, '#e0bc54'); WR.F(cu + 9, 113, 3, 1, '#c89a34'); WR.F(cu - 4, 94, 1, 6, '#c89a34'); WR.F(cu, 94, 1, 6, '#c89a34');
          // the stairs door (right wall), with three painted steps going up behind it
          archDoor(WR.F, SDOOR, 22, 52, '#6a3a2a'); WR.F(SDOOR + 4, 56, 14, 6, '#e8e4ee'); for (k = 0; k < 3; k++) WR.F(SDOOR + 5 + k, 57 + k, 3, 1, '#c89a34');
          // the Gallery door (left wall), with a little portrait over it
          archDoor(WL.F, GDOOR, 22, 52, WL.D('#6a3a2a')); WL.F(GDOOR + 6, 62, 10, 12, '#c89a34'); WL.F(GDOOR + 7, 63, 8, 10, '#3a3a5a'); WL.F(GDOOR + 9, 65, 4, 5, '#6a3a8a'); WL.F(GDOOR + 9, 70, 4, 1, '#e0bc54');
          // banners on the left wall
          [64, 124].forEach(function (u) { WL.F(u, 70, 12, 60, WL.D('#5a2a7a')); WL.F(u, 72, 12, 1, '#e0bc54'); WL.F(u, 126, 12, 1, '#e0bc54'); WL.F(u + 5, 90, 2, 20, '#e0bc54'); });
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; };
      PILLARS.forEach(function (pp) { box(g, pp[0] - 0.2, pp[1] - 0.2, pp[0] + 0.2, pp[1] + 0.2, 0, 160, '#e0bc54', '#c89a34', '#9a7024'); var b0 = P(pp[0], pp[1] + 0.2, 0); L.line(g, b0[0] - 2, b0[1] - 2, b0[0] - 2, b0[1] - 150, 'rgba(255,240,180,0.5)'); });
      box(g, DAIS.x0, DAIS.y0, DAIS.x1, DAIS.y1, 0, 6, '#5a2a7a', '#4a1a6a', '#3a1a5a');
      box(g, THRONE.x0, THRONE.y0, THRONE.x1, THRONE.y1, 6, 18, '#6a3a8a', '#c89a34', '#9a7024');
      box(g, THRONE.x0, THRONE.y0, THRONE.x1, THRONE.y0 + 0.15, 18, 58, '#e0bc54', '#c89a34', '#9a7024');
      var bk = P((THRONE.x0 + THRONE.x1) / 2, THRONE.y0 + 0.15, 40); ell(g, bk[0], bk[1], 6, 8, '#6a3a8a'); R(g, bk[0] - 1, bk[1] - 4, 2, 2, '#3a7ae0');
      var tw = P((THRONE.x0 + THRONE.x1) / 2, (THRONE.y0 + THRONE.y1) / 2 + 0.1, 18); R(g, tw[0] - 6, tw[1] - 3, 12, 3, '#f4f0f8'); R(g, tw[0] - 6, tw[1] - 1, 12, 1, '#c8c0d0');
      art.eggs['throne-towel'] = { sx: tw[0], sy: tw[1] - 6 };
      var tz = boxRect(THRONE.x0, THRONE.y0, THRONE.x1, THRONE.y1, 6, 58, 4);
      add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, fn: function (sc) {
        sitN++;
        var dw = false; try { dw = GW.Interior.current() === 'crown-throne' && !(GW.Crown && GW.Crown.dropOut && GW.Crown.dropOut()); } catch (e) { /* stays */ }
        sc.say(dw ? 'You sit on the throne, just for a second. From across the room comes a sharp intake of breath. Chamberlain Dropwhistle hurries over, very pale, and without a word presents you with a towel on a silver tray. "Protocol," he whispers. "The seat is always damp. It is HER seat."'
          : 'You sit on the throne, just for a second. It is damp. Of course it is damp. On the arm, a folded towel and a card in neat writing: "PROTOCOL."', tw[0], tw[1] - 30, 'parch');
        sc.findEgg('throne-towel');
      } });
      box(g, 7.8, 0.5, 8.2, 0.9, 0, 10, '#6a4a2a', '#4a2a18', '#3a1a10');
      var bl = P(8.0, 0.7, 10); ell(g, bl[0], bl[1] - 3, 3, 3, '#e0bc54');
      add({ x: bl[0] - 10, y: bl[1] - 14, w: 20, h: 18, texts: ['A little silver bell beside the throne, for summoning towels.'] });
      [[3.6, 4.6], [9.0, 4.0], [5.0, 6.4]].forEach(function (pd) { var pp = P(pd[0], pd[1], 0); ell(g, pp[0], pp[1], 12, 4, 'rgba(120,150,200,0.4)'); });
      // the two inner doors
      var gd = W('L', (GDOOR + 11) / 16, 0, 0);
      add({ id: 'gallery-in', x: gd[0] - 16, y: gd[1] - 58, w: 30, h: 56, fn: function (sc) { sc.say('Through the arched door into the Portrait Gallery. Nine Duchesses look up as you come in.', gd[0], gd[1] - 64, 'parch'); L.sfx('door'); goRoomLater('crown-throne', 'crown-gallery', 550); } });
      var sd = W('R', (SDOOR + 11) / 16, 0, 0);
      add({ id: 'stairs-up', x: sd[0] - 16, y: sd[1] - 58, w: 30, h: 56, fn: function (sc) { sc.say('Up the grand stairs, round and round, to the Duchess\'s sitting room. The carpet gets thicker. So does the rain on the windows.', sd[0], sd[1] - 64, 'parch'); L.sfx('door'); goRoomLater('crown-throne', 'crown-balcony', 650); } });
      doorStatic(add, 'throne-door', 'crown-throne', 'Out through the great doors and down the steps. The rain notices you again at once.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var DROP = L.prep({ key: 'crown-drop', skin: 0xe8c8b0, hair: 0xd8d8e0, dress: 0x2a2030, hem: 0xe0bc54, shawl: 0x2a2030, shoe: 0x1a1414, hat: 0xd8d8e0, beard: null, short: true, apron: null, glasses: true, pin: 0xe0bc54, sprig: 0x2a2030, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'crown-throne', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Throne Room', sub: 'The Crown, Velmarrow', subClosed: 'The throne, a folded towel, and the rain on the tall windows.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the tall windows, heaviest of all on this side. Somebody important lives here.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Chamberlain Aldous Dropwhistle', role: 'Chamberlain of the Crown', look: DROP, leaveAct: 'Out to the palace steps to greet arrivals', awayAct: 'On the palace steps with a towel on a tray, or gone to bed',
        present: function (t) { return win(t, 0.24, 0.86) && !(GW.Crown && GW.Crown.dropOut ? GW.Crown.dropOut(t) : (win(t, 0.26, 0.32) || win(t, 0.70, 0.74))); }, start: function () { return 'side'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 4.0, y: 2.0, face: 'down', act: 'Gliding across the throne room', wait: [600, 900] },
          side: { x: 4.4, y: 1.1, face: 'right', act: 'Standing beside the dais with a towel on a silver tray, in case', wait: [8000, 12000] },
          table: { x: 8.6, y: 1.3, face: 'up', anim: 'reach', act: 'Polishing the towel bell', wait: [4000, 6000] },
          window: { x: 2.0, y: 0.6, face: 'up', act: 'Watching the rain on the windows, disapprovingly', wait: [5000, 7000] },
          gallery: { x: 0.7, y: 6.6, face: 'left', act: 'Straightening a portrait by the Gallery door', wait: [4000, 6000] } },
        edges: { door: ['mid'], mid: ['door', 'side', 'table', 'window', 'gallery'], side: ['mid', 'window'], table: ['mid'], window: ['mid', 'side'], gallery: ['mid'] },
        next: function (at) { var pool = ['side', 'table', 'window', 'gallery'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { side: ['"A towel? Always have a towel, at court. Protocol."'], table: ['"The towel bell must shine. Her Grace may ring it. She never has. She may."'], window: ['"Rain. Again. How very... traditional."'], mid: ['"Do mind the carpet. It is purple for a reason. The reason is: it was on sale."'], gallery: ['"Her Grace\'s great-great-great-grandmother was crooked again. Portraits do that, in the damp."'],
          click: ['"Aldous Dropwhistle, Chamberlain. Welcome to the Crown. Her Grace is not receiving. Her Grace is never receiving. You may look at the throne. Do not sit on the throne."', '"The Gallery is through the arched door. Upstairs is Her Grace\'s sitting room. Do knock. The cloud may answer."'],
          arrive: ['"Back to my post. The throne will not guard itself. Well. It might. It is a very serious throne."'], leave: ['"To the steps! Somebody may arrive. Somebody wet."'] } }]
    });
  })();

  // =================================================================== The Balcony Sitting Room (v35.1, upstairs)
  (function () {
    var GEOM = { nx: 7, ny: 5, wh: 130 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, scopeN = 0, finchN = 0;
    var BDOOR = 54;                                                    // the tall balcony doors (right wall, u px)
    var SOFA = { x0: 1.4, y0: 3.4, x1: 3.4, y1: 4.2 }, TEA = { x0: 2.0, y0: 2.4, x1: 2.8, y1: 2.9 }, DESK = { x0: 5.9, y0: 0.3, x1: 6.8, y1: 1.0 }, SCOPE = { x: 6.2, y: 3.4 }, CAGE = { x: 0.6, y: 0.6 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3504, door: { u0: DU }, noWindow: true, planks: ['#7a5a3a', '#6a4a2a', '#5a3a22', '#4a2a1a', '#9a7a52'],
        wallPaint: crownWalls(['#c4b8d0', '#a89cb8', '#d8cce4'], ['#5a2a7a', '#4a1a6a']),
        decor: function (WR, WL) {
          // the tall balcony doors: glass panes with the rain and the city lights beyond
          WR.F(BDOOR - 2, 0, 40, 104, '#c89a34');
          for (var z = 0; z < 100; z++) for (var u = 0; u < 36; u++) { var c = z > 40 && ((u * 7 + z * 3) % 29 === 0) ? '#ffd890' : (z % 12 === 0 || u === 17 || u === 18 ? '#c89a34' : ((u + z) % 9 === 0 ? '#8aa4c8' : '#3a4a6a')); WR.F(BDOOR + u, z, 1, 1, c); }
          WR.F(BDOOR + 6, 108, 24, 3, '#5a2a7a');
          // a mirror and a portrait of a duck in a crown
          WL.F(70, 60, 20, 30, WL.D('#c89a34')); WL.F(72, 62, 16, 26, '#b8c8e0'); WL.F(74, 80, 6, 6, '#d8e4f0');
          WL.F(16, 66, 16, 18, WL.D('#c89a34')); WL.F(17, 67, 14, 16, '#3a5a4a'); WL.F(21, 70, 7, 5, '#f0c040'); WL.F(22, 76, 5, 2, '#e8a030'); WL.F(22, 66, 5, 2, '#e0bc54');
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the sofa and the tea table (the teacup's home)
      box(g, SOFA.x0, SOFA.y0, SOFA.x1, SOFA.y1, 0, 12, '#6a3a8a', '#5a2a7a', '#4a1a6a'); box(g, SOFA.x0, SOFA.y1 - 0.2, SOFA.x1, SOFA.y1, 12, 26, '#7a4a9a', '#5a2a7a', '#4a1a6a');
      box(g, TEA.x0, TEA.y0, TEA.x1, TEA.y1, 0, 14, '#c89a34', '#9a7024', '#7a5418');
      var tc = P(2.4, 2.65, 14); R(g, tc[0] - 3, tc[1] - 4, 6, 4, '#f4f0f8'); R(g, tc[0] - 3, tc[1] - 4, 6, 1, '#e0bc54'); R(g, tc[0] - 5, tc[1], 10, 1, '#f0e8f0');
      var tz = boxRect(TEA.x0, TEA.y0, TEA.x1, TEA.y1, 0, 20, 4);
      add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['The tea table, and the teacup with the little purple heron. This is where it lives when it is not out on the terrace, being warm and mysterious.'] });
      var sz = boxRect(SOFA.x0, SOFA.y0, SOFA.x1, SOFA.y1, 0, 26, 2);
      add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['A purple velvet sofa with one dent in it, exactly the size of a Duchess, and a folded rug for wet evenings.'] });
      // the writing desk
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 22, '#5a3a2a', '#4a2a1a', '#3a1a10');
      var dp = P(6.35, 0.65, 22); R(g, dp[0] - 6, dp[1] - 3, 12, 5, '#f0e8d8'); L.line(g, dp[0] + 6, dp[1] - 2, dp[0] + 9, dp[1] - 10, '#f4f0e8');
      var dz = boxRect(DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 26, 2);
      add({ x: dz.x, y: dz.y, w: dz.w, h: dz.h, texts: ['Her writing desk. A postcard, half written: "Dear Roarick, your socks are safe with me. Mostly. M." It has not been posted. It may never be.'] });
      // the telescope (egg)
      var sp = P(SCOPE.x, SCOPE.y, 0); L.line(g, sp[0], sp[1], sp[0] - 6, sp[1] - 30, '#3a2a1a'); L.line(g, sp[0], sp[1], sp[0] + 6, sp[1] - 30, '#3a2a1a'); L.line(g, sp[0], sp[1], sp[0], sp[1] - 32, '#3a2a1a');
      for (i = 0; i < 18; i++) R(g, sp[0] - 8 + i, sp[1] - 38 - Math.round(i * 0.45), 3, 3, i > 14 ? '#8aa4c8' : '#c89a34');
      art.eggs['telescope-pier'] = { sx: sp[0] + 6, sy: sp[1] - 46 };
      add({ x: sp[0] - 16, y: sp[1] - 50, w: 36, h: 52, fn: function (sc) {
        scopeN++;
        if (scopeN === 1 || scopeN % 3 === 0) { sc.say('You put your eye to the brass telescope. Past the rooftops, past the rain, across the sea... Griffinwood\'s south pier, tiny and sunny. And on one bollard, waiting patiently, a purple sun hat. Her other hat. It is not raining on it. It looks almost lonely.', sp[0], sp[1] - 60, 'parch'); sc.findEgg('telescope-pier'); return; }
        sc.say('The telescope is pointed at the sea, and has been for a very long time. Somebody likes to know where her ship is.', sp[0], sp[1] - 60, 'parch');
      } });
      // the rain-finches in a gold cage (the cage door is open; they stay because it is dry)
      var cg = P(CAGE.x, CAGE.y, 60); for (i = 0; i < 6; i++) L.line(g, cg[0] - 8 + i * 3, cg[1] - 18, cg[0] - 8 + i * 3, cg[1], '#c89a34'); ell(g, cg[0], cg[1] - 18, 9, 3, '#c89a34'); R(g, cg[0] - 9, cg[1], 18, 2, '#9a7024');
      R(g, cg[0] - 4, cg[1] - 8, 3, 2, '#8aa4c8'); R(g, cg[0] + 2, cg[1] - 11, 3, 2, '#a8c0e0'); L.line(g, cg[0], cg[1] - 21, cg[0], cg[1] - 60, '#9a7024');
      add({ x: cg[0] - 14, y: cg[1] - 26, w: 28, h: 30, fn: function (sc) { finchN++; sc.say(['Two rain-finches in a gold cage. The cage door is wide open. They stay anyway. It is the only dry room in Velmarrow.', 'The finches sing a little tune. It sounds a lot like the tower bells, if the tower bells had feathers.'][finchN % 2], cg[0], cg[1] - 30, 'parch'); } });
      // the balcony doors: step out for the view
      var bd = W('R', (BDOOR + 18) / 16, 0, 0);
      add({ id: 'balcony-out', x: bd[0] - 30, y: bd[1] - 110, w: 50, h: 108, fn: function (sc) {
        sc.say('You step out onto the balcony. The whole of Velmarrow in the rain: the Grand Canal shining like a ribbon, the bridges, the crooked roofs of the Old Quarter, the cathedral on its hill, the little cable car swinging up to the Mesa, and the grey sea beyond. Down on the square a guard looks up, sees you, and salutes. You step back in, a little wetter.', bd[0], bd[1] - 120, 'parch');
      } });
      // the stairs back down
      var sd = W('L', DOORY, 0, 0);
      add({ id: 'stairs-down', x: sd[0] - 14, y: sd[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) { sc.say('Back down the grand stairs to the throne room.', sd[0], sd[1] - 62, 'parch'); L.sfx('door'); goRoomLater('crown-balcony', 'crown-throne', 550); } });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var DUCHESS = L.prep({ key: 'crown-duchess2', skin: 0xf0d0b8, hair: 0x2a1a2a, dress: 0x6a3a8a, hem: 0xe0bc54, shawl: 0x5a2a7a, shoe: 0x2a1a2a, hat: 0xe0bc54, beard: null, short: false, apron: null, glasses: false, pin: 0x3a7ae0, sprig: 0xe0bc54, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'crown-balcony', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Balcony Sitting Room', sub: 'Upstairs at the Crown', subClosed: 'The sofa, the telescope, the finches, and the rain on the balcony doors.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Through the balcony doors: the whole city, and the rain.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Duchess Marisol Drenchwell', role: 'Duchess of Velmarrow', look: DUCHESS, leaveAct: 'Out onto the balcony', awayAct: 'On the balcony, at sea, or somewhere she will not explain',
        // she sits here just before and just after her balcony moment (the balcony itself is on the map, 0.885-0.91)
        present: function (t) { var day = 0; try { day = GW.Crown._K.dayIndex(); } catch (e) { /* 0 */ } return (win(t, 0.880, 0.885) || win(t, 0.912, 0.95)) && ((day % 2) + 2) % 2 === 0; }, start: function () { return 'sofa'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 3.6, y: 2.0, face: 'down', act: 'Crossing the sitting room', wait: [600, 900] },
          sofa: { x: 2.4, y: 3.2, face: 'down', anim: 'sit', act: 'On the velvet sofa with her tea, crown and all', wait: [8000, 12000] },
          scope: { x: 5.8, y: 3.0, face: 'right', anim: 'reach', act: 'At the telescope, looking for her ship', wait: [5000, 8000] },
          doors: { x: 4.4, y: 0.9, face: 'up', act: 'At the balcony doors, talking quietly to her cloud', wait: [5000, 8000] } },
        edges: { door: ['mid'], mid: ['door', 'sofa', 'scope', 'doors'], sofa: ['mid'], scope: ['mid', 'doors'], doors: ['mid', 'scope'] },
        next: function (at) { var pool = ['sofa', 'scope', 'doors'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { sofa: ['"Tea. In the rain. Inside. Which is to say: tea."'], scope: ['"There she is. My ship. Roarick is losing, I see. Good."'], doors: ['"Yes, yes. I am coming out. Do not rain harder."'], mid: ['"Mind the finches. They are very important finches."'],
          click: ['The Duchess, in her crown with the blue stone, raises an eyebrow. "A visitor, upstairs. How determined of you." She pours you a cup of tea. It is very good tea.', '"The view? Yes. I come up here to look at it. And so it can look at me. It is only fair."'],
          arrive: ['"Ah. My sofa."'], leave: ['"Excuse me. The balcony. The city expects it."'] } }]
    });
  })();

  // =================================================================== The Portrait Gallery
  (function () {
    var GEOM = { nx: 10, ny: 4, wh: 140 }, DU = 6, DOORY = DU / 16 + 0.75, ART = null, oldN = 0, pN = 0;
    var SEATS = [[3.0, 0.25, 4.4, 0.7], [6.6, 0.25, 8.0, 0.7]];
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3502, door: { u0: DU }, noWindow: true, planks: ['#7a5a3a', '#6a4a2a', '#5a3a22', '#4a2a1a', '#9a7a52'],
        wallPaint: crownWalls(['#c4b8d0', '#a89cb8', '#d8cce4'], ['#4a2a5a', '#3a1a4a']),
        decor: function (WR, WL) {
          archDoor(WL.F, 40, 18, 46, WL.D('#6a3a2a'));          // v35.1: the arched door back into the Throne Room
          // nine Duchesses along the long wall, oldest on the left. The oldest has no crown on: it sits in a keyhole, under the water, painted small in a corner
          for (var i = 0; i < 9; i++) {
            var u = 6 + i * 17, z = 56;
            if (i === 0) { portrait(WR.F, u, z, 13, 30, 0, { noCrown: true }); WR.F(u + 1, z + 1, 5, 5, '#2a4a7a'); WR.F(u + 2, z + 2, 3, 3, '#3a3a4a'); WR.F(u + 3, z + 3, 1, 1, '#3a7ae0'); }
            else if (i === 5) { portrait(WR.F, u, z, 13, 30, i, { noCloud: true }); }
            else if (i === 6) { portrait(WR.F, u, z, 13, 30, i); WR.F(u + 1, z + 22, 5, 2, '#a8a8c4'); }
            else portrait(WR.F, u, z, 13, 30, i);
          }
          // two big windows on the left wall, with rain
        } });
      var g = K.g, art = K.art, add = function (s) { art.statics.push(s); return s; };
      SEATS.forEach(function (s) { box(g, s[0], s[1], s[2], s[3], 0, 10, '#6a3a8a', '#5a2a7a', '#4a1a6a'); });
      // the portraits' tap zones (on the wall)
      function wallRect(u0, u1, z0, z1) { var a = W('R', u0 / 16, 0, z1), b = W('R', u1 / 16, 0, z0); return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]) - 10, w: Math.abs(b[0] - a[0]) + 4, h: Math.abs(b[1] - a[1]) + 16 }; }
      var o0 = wallRect(4, 21, 54, 88);
      add({ x: o0.x, y: o0.y, w: o0.w, h: o0.h, fn: function (sc) {
        oldN++;
        sc.say(oldN % 2 ? 'The oldest portrait, very dark with age. The first Duchess of Velmarrow, under her little cloud, and she is not wearing the crown. Down in one corner, painted very small: a stone wall under the water, a keyhole in it, and in the keyhole, the blue stone. Shining.'
          : 'You look again at the corner of the oldest portrait. The blue stone sits in the keyhole exactly as it sits in the front of the crown in every portrait after. The same stone. The same crown. Every time.', o0.x + o0.w / 2, o0.y, 'parch');
        clue('same-crown');
      } });
      var o1 = wallRect(21, 145, 54, 88);
      add({ x: o1.x, y: o1.y, w: o1.w, h: o1.h, fn: function (sc) {
        pN++;
        if (pN % 3 === 0) { sc.say('Wait. One portrait has no little cloud over its Duchess, and the one next to it has two. A tiny painted cloud has drifted out of its frame and into the next. Tomorrow, the guide says, it will be somewhere else. It likes to visit.', o1.x + o1.w / 2, o1.y, 'parch'); sc.findEgg('portrait-cloud'); return; }
        sc.say(['Three hundred years of Duchesses, each in the same crown with the same blue stone, each under her own little raincloud, each looking as if she knows something you don\'t.', 'Duchess after Duchess. The noses change. The crown does not. Neither do the clouds.'][pN % 2], o1.x + o1.w / 2, o1.y, 'parch');
      } });
      art.eggs['portrait-cloud'] = { sx: o1.x + o1.w * 0.62, sy: o1.y + 10 };
      var sz = boxRect(SEATS[0][0], SEATS[0][1], SEATS[0][2], SEATS[0][3], 0, 10, 2);
      add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['A window seat, purple velvet, for sitting and being looked at by three hundred years of Duchesses.'] });
      var td = W('L', 49 / 16, 0, 0);
      add({ id: 'throne-in', x: td[0] - 14, y: td[1] - 50, w: 26, h: 48, fn: function (sc) { sc.say('Through the arched door, back into the Throne Room.', td[0], td[1] - 56, 'parch'); L.sfx('door'); goRoomLater('crown-gallery', 'crown-throne', 550); } });
      doorStatic(add, 'gallery-door', 'crown-gallery', 'Out of the gallery. Behind you, nine Duchesses go on looking knowing.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    GW.Interior.addRoom({
      key: 'crown-gallery', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Portrait Gallery', sub: 'The Crown, Velmarrow', subClosed: 'Nine Duchesses, nine little clouds.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the gallery windows, and the moat beyond, and the koi.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: []
    });
  })();

  // =================================================================== The Private Study
  (function () {
    var GEOM = { nx: 6, ny: 5, wh: 130 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null, modN = 0, accN = 0;
    var DESK = { x0: 2.2, y0: 0.4, x1: 3.8, y1: 1.1 }, MODEL = { x0: 4.2, y0: 2.6, x1: 5.4, y1: 3.8 }, CASE = { x0: 0.25, y0: 3.6, x1: 0.75, y1: 4.6 }, STAND = { x: 5.4, y: 0.6 }, CHAIR = { x0: 2.7, y0: 1.3, x1: 3.3, y1: 1.8 };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3503, door: { u0: DU }, noWindow: true, planks: ['#6a4a3a', '#5a3a2a', '#4a2a1a', '#3a1a10', '#8a6a4a'],
        wallPaint: crownWalls(['#4a3a5a', '#3a2a4a', '#5a4a6a'], ['#2a1a3a', '#1a0a2a']),
        decor: function (WR, WL) {
          // a sea chart on the wall (a small island, a dotted course, a sea monster that is clearly a duck)
          WR.F(10, 60, 40, 30, '#e8dcc0'); WR.F(10, 60, 40, 1, '#8a6a20'); WR.F(18, 70, 8, 6, '#8a9a6a'); for (var k = 0; k < 8; k++) WR.F(26 + k * 2, 74 + (k % 3), 1, 1, '#7a3a3a'); WR.F(40, 64, 5, 3, '#c8a040');
          // the window (with the cloud outside, sometimes)
          WR.F(62, 64, 20, 40, '#2a3a5a'); WR.F(71, 64, 2, 40, '#c89a34'); WR.F(62, 82, 20, 2, '#c89a34');
          // bookshelf on the left wall
          for (var r = 0; r < 4; r++) for (var c = 50; c < 76; c += 3) { WL.F(c, 40 + r * 14, 2, 11, WL.D(['#5a2a3a', '#2a4a5a', '#5a4a2a', '#3a5a3a'][(c + r) % 4])); WL.F(c, 39 + r * 14, 3, 1, WL.D('#3a2214')); }
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the desk, with the household accounts
      box(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 22, '#5a3a2a', '#4a2a1a', '#3a1a10');
      var ac = P(3.0, 0.75, 22); R(g, ac[0] - 8, ac[1] - 4, 16, 6, '#f0e8d8'); for (i = 0; i < 4; i++) R(g, ac[0] - 6, ac[1] - 3 + i, 12, 1, '#7a6a5a'); R(g, ac[0] - 6, ac[1] - 3, 4, 1, '#7a3a3a');
      var qn = P(3.6, 0.6, 22); L.line(g, qn[0], qn[1], qn[0] + 4, qn[1] - 10, '#f4f0e8');
      art.eggs['sock-ledger'] = { sx: ac[0], sy: ac[1] - 8 };
      var dz = boxRect(DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 26, 2);
      add({ x: dz.x, y: dz.y, w: dz.w, h: dz.h, fn: function (sc) {
        accN++;
        if (accN === 1 || accN % 3 === 0) { sc.say('The household accounts, in the Duchess\'s small purple hand. "TOWELS: 212. UMBRELLAS (LOST): 61. UMBRELLAS (FOUND): 2. SOCKS (FOR CANNON): 400 PAIRS." Underneath: "Ask Roarick to return the socks."', ac[0], ac[1] - 20, 'parch'); sc.findEgg('sock-ledger'); return; }
        sc.say('Her desk: a quill, a sea chart, a half-written letter that begins "Dear Rain," and stops there, as if she could not decide how to put it.', ac[0], ac[1] - 20, 'parch');
      } });
      box(g, CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y1, 0, 12, '#6a3a8a', '#5a2a7a', '#4a1a6a');
      // the model of the canals under a glass dome (clue)
      box(g, MODEL.x0, MODEL.y0, MODEL.x1, MODEL.y1, 0, 20, '#4a2a1a', '#3a1a10', '#2a1008');
      var mc = P((MODEL.x0 + MODEL.x1) / 2, (MODEL.y0 + MODEL.y1) / 2, 20);
      R(g, mc[0] - 14, mc[1] - 3, 28, 6, '#8a829c'); L.line(g, mc[0] - 12, mc[1], mc[0] + 12, mc[1] - 1, '#3e5c80'); L.line(g, mc[0], mc[1] - 3, mc[0] - 2, mc[1] + 3, '#3e5c80'); R(g, mc[0] - 1, mc[1] + 1, 2, 2, '#3a7ae0');
      gg.fillStyle = 'rgba(200,230,255,0.22)'; ell(gg, mc[0], mc[1] - 10, 16, 12, 'rgba(200,230,255,0.22)'); halo(gg, mc[0], mc[1], 24, '#6ab0ff', 0.25);
      var mz = boxRect(MODEL.x0, MODEL.y0, MODEL.x1, MODEL.y1, 0, 46, 2);
      add({ x: mz.x, y: mz.y, w: mz.w, h: mz.h, fn: function (sc) {
        modN++;
        sc.say(modN % 2 ? 'Under a glass dome, a model of every canal in Velmarrow, perfect to the last bridge. At its very centre, under the Sunken Ward, a tiny keyhole glows blue. Beside it, a card in her hand: "Turn at midnight, once a year. Say thank you. It likes that."'
          : 'You look closer. The model\'s water is real. It is perfectly level in every canal, and it does not move at all, even when you tap the glass.', mc[0], mc[1] - 30, 'parch');
        clue('model-glass');
      } });
      // the hat stand with the purple sun hat, the locked case with a blue glow
      var hs = P(STAND.x, STAND.y, 0); L.line(g, hs[0], hs[1], hs[0], hs[1] - 46, '#3a2214'); ell(g, hs[0], hs[1] - 46, 11, 3, '#6a3a8a'); ell(g, hs[0], hs[1] - 50, 6, 4, '#7a4a9a'); R(g, hs[0] - 6, hs[1] - 48, 12, 1, '#e0bc54');
      add({ x: hs[0] - 14, y: hs[1] - 58, w: 28, h: 58, texts: ['The hat stand, and on it, her purple sun hat. The one she wears at sea, and on the pier at Griffinwood. It is still damp. Of course it is.'] });
      box(g, CASE.x0, CASE.y0, CASE.x1, CASE.y1, 0, 40, '#3a2214', '#2a1a10', '#1a1008');
      var cg = P((CASE.x0 + CASE.x1) / 2, CASE.y1, 24); R(g, cg[0] - 4, cg[1] - 14, 8, 12, '#1a2a4a'); halo(gg, cg[0], cg[1] - 8, 30, '#4a90ff', 0.4); art.flames.push([cg[0], cg[1] - 8, 7000]); R(g, cg[0] + 4, cg[1] - 8, 2, 2, '#e0bc54');
      var cz = boxRect(CASE.x0, CASE.y0, CASE.x1, CASE.y1, 0, 40, 2);
      add({ x: cz.x, y: cz.y, w: cz.w, h: cz.h, texts: ['A locked glass case with a velvet stand inside, exactly the shape of a crown. Empty, when she is wearing it. A soft blue glow lingers where the stone sat.', 'The case is locked. The lock is shaped like a little heron. You leave it alone.'] });
      doorStatic(add, 'study-door', 'crown-study', 'You leave the study quietly, the way you would leave somebody else\'s diary.', DU);
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var DUCHESS = L.prep({ key: 'crown-duchess', skin: 0xf0d0b8, hair: 0x2a1a2a, dress: 0x6a3a8a, hem: 0xe0bc54, shawl: 0x5a2a7a, shoe: 0x2a1a2a, hat: 0xe0bc54, beard: null, short: false, apron: null, glasses: false, pin: 0x3a7ae0, sprig: 0xe0bc54, eye: 0x1a1420 });
    GW.Interior.addRoom({
      key: 'crown-study', geom: GEOM,
      building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Private Study', sub: 'The Crown, Velmarrow', subClosed: 'Her desk, her hat, and the model under glass.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Outside the study window, a little raincloud is resting on the sill. Waiting for somebody.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Duchess Marisol Drenchwell', role: 'Duchess of Velmarrow', look: DUCHESS, leaveAct: 'Off to bed (or somewhere)', awayAct: 'At sea, on the pier at Griffinwood, or somewhere she will not explain',
        present: function (t) { return GW.Crown && GW.Crown.studyNight ? GW.Crown.studyNight(t) : false; }, start: function () { return 'desk'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.0, y: 2.6, face: 'down', act: 'Pacing her study', wait: [600, 900] },
          desk: { x: 3.0, y: 2.0, face: 'up', anim: 'reach', act: 'At her desk, writing a letter that begins "Dear Rain,"', wait: [8000, 12000] },
          model: { x: 3.8, y: 3.2, face: 'right', act: 'Looking at the model under glass, very thoughtfully', wait: [6000, 9000] },
          window: { x: 4.6, y: 0.9, face: 'up', act: 'At the window, talking quietly to her cloud', wait: [5000, 8000] } },
        edges: { door: ['mid'], mid: ['door', 'desk', 'model', 'window'], desk: ['mid', 'window'], model: ['mid'], window: ['mid', 'desk'] },
        next: function (at) { var pool = ['desk', 'model', 'window'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { desk: ['"Dear Rain... no. Too formal."'], model: ['"Perfectly level. Good."'], window: ['"Yes, yes. I know. Midnight. I have not forgotten."'], mid: ['"Do not touch the model. Or do. Gently."'],
          click: ['The Duchess, in her crown with the blue stone, looks up from her desk. "A visitor. In my study. How very... damp of you." She does not explain anything. She very nearly smiles.', '"The rain and I have an understanding. You would like the rain, I think. Everybody does, eventually."'],
          arrive: ['"Ah. My study. My desk. My cloud. All present."'], leave: ['"Goodnight. Or good morning. I lose track, here."'] } }]
    });
  })();
})();
