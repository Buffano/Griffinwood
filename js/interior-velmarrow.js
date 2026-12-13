/* Griffinwood Village - js/interior-velmarrow.js (v32)
 * Three rooms on the Grand Canal in Velmarrow (js/canal.js opens them):
 *   'velmarrow-post'  The Velmarrow Post Office: the sorting wall, the stamp press, a mountain of damp letters, a drying line,
 *                     Tibbs's peg, and a portrait of the Duchess whose crown's blue stone is painted like a keyhole (Mystery clue
 *                     crown-keyhole). Egg letter-for-you. Postmistress Ondine Weir, except when she meets Tibbs at the door (0.50-0.58).
 *   'velmarrow-cake'  The Dry Slice: cakes under glass domes, the only dry things in Velmarrow. Egg driest-cake (third tap on the dome).
 *                     Bettony Fairweather, except when she takes a tray out to the quay (0.40-0.46), and at night.
 *   'velmarrow-guild' The Gondoliers' Guild: oars, a map of the canals, striped shirts drying, Fennimore's hammock (he sleeps there at
 *                     night, shared sleeper). Egg gondolier-song (the song sheet, three taps: the whole song, badly).
 * Registers with GW.Interior.addRoom(); load after js/interior.js. All art, names and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
  var OUT = C.OUT;
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return a <= b ? t >= a && t < b : t >= a || t < b; }
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(30,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function canal() { return GW.Canal || {}; }
  // walls: lavender plaster over a dark wainscot, with a pale waterline band at the doorstep height (the water never comes in)
  function velWalls(base, wains) {
    return function (Fn, D, len, lit, r2) {
      var WHt = 100, i;
      Fn(0, 0, len, WHt, D(base[0]));
      for (i = 0; i < len * 4; i++) Fn(r2() * len | 0, 30 + (r2() * 70 | 0), 1, 1, D(base[1]));
      Fn(0, 0, len, 26, D(wains[0])); for (i = 0; i < len; i += 8) Fn(i, 2, 1, 22, D(wains[1]));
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

  // =================================================================== the Velmarrow Post Office
  (function () {
    var GEOM = { nx: 6, ny: 4, wh: 100 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null;
    var F = { COUNTER: { x0: 1.6, y0: 2.0, x1: 4.6, y1: 2.5 }, SORT: { x0: 0.2, y0: 0.05, x1: 4.2, y1: 0.4 }, PILE: { x: 5.2, y: 1.0 }, PRESS: { x0: 4.8, y0: 2.6, x1: 5.5, y1: 3.2 } };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3201, door: { u0: DU }, noWindow: true, planks: ['#6a5a6a', '#5a4a5a', '#4a3a4a', '#3a2a3a', '#7a6a7a'],
        wallPaint: velWalls(['#7a7090', '#6a6080'], ['#3a2a3a', '#2a1a2a']),
        decor: function (WR, WL) {
          // the sorting wall: pigeonholes full of letters (right wall)
          for (var r = 0; r < 4; r++) for (var c = 0; c < 10; c++) { var u = 6 + c * 6, z = 34 + r * 10; WR.F(u, z, 5, 8, WR.D('#3a2418')); if ((r * 7 + c * 3) % 4) WR.F(u + 1, z + 1, 3, 5, WR.D((r + c) % 3 ? '#e8e0d0' : '#d8e4f0')); }
          WR.F(4, 32, 64, 2, WR.D('#5a3a22')); WR.F(4, 74, 64, 2, WR.D('#5a3a22'));
          // the portrait of the Duchess (left wall): crowned, the blue stone painted like a keyhole
          WL.F(14, 46, 22, 28, WL.D('#c8a040')); WL.F(16, 48, 18, 24, WL.D('#3a3060')); WL.F(21, 52, 8, 8, WL.D('#eec4ac')); WL.F(20, 60, 10, 10, WL.D('#5a2a7a'));
          WL.F(20, 60, 10, 1, WL.D('#c8a040')); WL.F(21, 61, 1, 3, WL.D('#3a2440'));
          WL.F(20, 49, 10, 3, WL.D('#e0bc54')); WL.F(21, 47, 1, 2, WL.D('#e0bc54')); WL.F(24, 46, 2, 3, WL.D('#e0bc54')); WL.F(28, 47, 1, 2, WL.D('#e0bc54'));
          WL.F(24, 50, 2, 1, WL.D('#3a8ad8')); WL.F(24, 49, 2, 1, WL.D('#3a8ad8')); WL.F(24, 51, 1, 1, WL.D('#1a2a5a'));   // the keyhole stone
          // Tibbs's peg (left wall, by the door): a cap and an empty mail bag
          WL.F(46, 50, 2, 2, WL.D('#3a2a1a')); WL.F(44, 52, 7, 3, WL.D('#6a3a1a')); WL.F(45, 40, 6, 10, WL.D('#c8a060'));
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the counter, with a brass bell
      var CO = F.COUNTER; shadowOn(g, 3.1, 2.3, 50, 6, 0.2);
      box(g, CO.x0, CO.y0, CO.x1, CO.y1, 0, 22, '#8a5a3a', '#6a4028', '#4a2a18'); box(g, CO.x0 - 0.05, CO.y0 - 0.05, CO.x1 + 0.05, CO.y1 + 0.05, 22, 25, '#a87048', '#8a5a3a', '#6a4028');
      var bell = P(4.2, 2.25, 25); ell(g, bell[0], bell[1] - 3, 3, 3, OUT); ell(g, bell[0], bell[1] - 3, 2, 2, '#e0bc54');
      var cz = boxRect(CO.x0, CO.y0, CO.x1, CO.y1, 0, 25, 2); add({ x: cz.x, y: cz.y, w: cz.w, h: cz.h, texts: ['The counter, polished by a thousand damp elbows. A brass bell: "RING TWICE (TO BE SURE)."', 'A notice on the counter: "ALL POST STAMPED TWICE. RAIN NOT INCLUDED."'] });
      // the mountain of damp letters, and the drying line
      var pl = F.PILE; shadowOn(g, pl.x, pl.y, 20, 8);
      for (i = 0; i < 46; i++) { var ra = Math.sqrt(i / 46), an = i * 2.4, lp = P(pl.x + Math.cos(an) * ra * 0.42, pl.y + Math.sin(an) * ra * 0.36, (1 - ra) * 16 + (i % 3)); R(g, lp[0] - 3, lp[1] - 2, 6, 4, OUT); R(g, lp[0] - 2, lp[1] - 1, 4, 2, i % 3 ? '#e8e0d0' : '#d0dcec'); }
      var pz = boxRect(pl.x - 0.5, pl.y - 0.5, pl.x + 0.5, pl.y + 0.5, 0, 36, 2); add({ x: pz.x, y: pz.y, w: pz.w, h: pz.h, texts: ['A mountain of letters waiting to dry. The ones at the bottom are from last spring. They are still damp. They will always be damp.'] });
      var la = P(0.3, 1.6, 84), lb = P(5.6, 1.6, 84); L.line(g, la[0], la[1], lb[0], lb[1], '#c8b8a0');
      for (i = 0; i < 9; i++) { var lq = P(0.8 + i * 0.55, 1.6, 82); R(g, lq[0] - 3, lq[1], 6, 7, OUT); R(g, lq[0] - 2, lq[1] + 1, 4, 5, i % 2 ? '#e8e0d0' : '#d8e4f0'); R(g, lq[0], lq[1] - 1, 1, 2, '#8a6a3a'); }
      add({ x: Math.min(la[0], lb[0]), y: la[1] - 6, w: Math.abs(lb[0] - la[0]), h: 20, texts: ['A washing line of letters pegged up to dry. One of them has been pegged up so long it has started to sprout.'] });
      // the stamp press
      var PR = F.PRESS; box(g, PR.x0, PR.y0, PR.x1, PR.y1, 0, 18, '#3a3a48', '#2a2a38', '#1a1a28'); var sp = P(5.15, 2.9, 18); R(g, sp[0] - 1, sp[1] - 16, 3, 16, '#5a5a6a'); R(g, sp[0] - 6, sp[1] - 18, 13, 3, '#e0bc54');
      var prz = boxRect(PR.x0, PR.y0, PR.x1, PR.y1, 0, 36, 2); add({ x: prz.x, y: prz.y, w: prz.w, h: prz.h, texts: ['The stamp press: VELMARROW, with a heron under a cloud. Ondine stamps every letter twice. Some letters have been through so often they are mostly stamp.'] });
      // the egg: a letter for you, in the sorting wall
      var ep = W('R', 2.6, 0, 52);
      art.statics.unshift({ x: ep[0] - 7, y: ep[1] - 8, w: 14, h: 14, egg: 'letter-for-you', text: 'In one pigeonhole, a letter with your name on it. It has been redirected nine times: Griffinwood, the Quay, Brinehaven, Saltfang, the Cay, Thistledown, the Flats, Kettle Rock, here. Inside: "Wish you were here. - You." It is your own handwriting. You do not remember writing it. Yet.' });
      art.eggs['letter-for-you'] = { sx: ep[0], sy: ep[1] - 10 };
      // the Mystery clue: the keyhole crown in the portrait
      var cp = W('L', 25 / 16, 0, 60);
      add({ x: cp[0] - 12, y: cp[1] - 16, w: 24, h: 30, fn: function (sc) {
        sc.say('A portrait of the Duchess, crowned, very grand, very damp around the frame. The blue stone in her crown is painted exactly like a keyhole. The painter was very particular about that. A small plaque: "HER GRACE. KEEPER OF THE LEVEL."', cp[0], cp[1] - 30, 'parch');
        try { if (GW.Mystery && GW.Mystery.clue) GW.Mystery.clue('crown-keyhole'); } catch (e) { /* optional */ }
      } });
      var tp = W('L', 47 / 16, 0, 48); add({ x: tp[0] - 8, y: tp[1] - 12, w: 16, h: 22, texts: ['Tibbs\'s peg: a spare cap and an empty mail bag. Tibbs comes in every day at half past the middle of the day, rain or rain.'] });
      var lamp = P(3.0, 1.2, 88); R(g, lamp[0], lamp[1] - 12, 1, 12, '#3a2a1a'); R(g, lamp[0] - 3, lamp[1], 7, 8, '#3a3a40'); R(g, lamp[0] - 2, lamp[1] + 1, 5, 6, '#ffd890'); halo(gg, lamp[0], lamp[1] + 4, 60, '#ffc070', 0.45); art.flames.push([lamp[0], lamp[1] + 4, 6300]);
      add({ id: 'post-door', x: W('L', DU / 16 + 0.75, 0, 0)[0] - 14, y: W('L', DU / 16 + 0.75, 0, 0)[1] - 56, w: 26, h: 52, stop: true, fn: exitTo('velmarrow-post', 'Back out into the rain. It has not stopped. It never does.', DU) });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var ONDINE = L.prep({ key: 'vel-ondine', skin: 0xe8c0a0, hair: 0x6a3a2a, dress: 0x3a5a9a, hem: 0x2a3a6a, shawl: 0x2a3a6a, shoe: 0x1a1a24, hat: 0x2a3a6a, beard: null, short: false, apron: null, glasses: true, pin: 0xc89a34, sprig: 0xc89a34, eye: 0x2b1c30 });
    function present(t) { var c = canal(); var out = c.ondineOut ? c.ondineOut(t) : win(t, 0.50, 0.58); return win(t, 0.25, 0.85) && !out; }
    GW.Interior.addRoom({
      key: 'velmarrow-post', geom: GEOM, solids: [[4.75, 0.55, 5.65, 1.45, 36]], /* v33.1: the letter mountain, drawn by hand */ building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Velmarrow Post Office', sub: 'On the Grand Canal', subClosed: 'Closed for the night. The letters are drying.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the glass. Always rain on the glass.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc, dt, t) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Postmistress Ondine Weir', role: 'Postmistress of Velmarrow', look: ONDINE, leaveAct: 'Going to the door to meet Tibbs', awayAct: 'At the door, meeting Tibbs (or gone home)',
        present: present, start: function () { return 'counter'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.4, y: 2.9, face: 'down', act: 'Crossing the office', wait: [600, 900] },
          counter: { x: 3.0, y: 1.65, face: 'down', act: 'Behind the counter, stamping everything twice', wait: [6000, 9000] },
          sort: { x: 2.2, y: 0.85, face: 'up', anim: 'reach', act: 'Sorting letters into the pigeonholes', wait: [5000, 8000] },
          press: { x: 4.6, y: 3.3, face: 'right', anim: 'reach', act: 'At the stamp press (twice)', wait: [4000, 6000] } },
        edges: { door: ['mid'], mid: ['door', 'press', 'counter'], counter: ['mid', 'sort'], sort: ['counter'], press: ['mid'] },
        next: function (at) { var pool = ['counter', 'counter', 'sort', 'press'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { counter: ['"Stamped. Stamped again. There."'], sort: ['"G for Griffinwood, G for Gondoliers, G for Gully, who never writes."'], press: ['"Ka-chunk. Ka-chunk. To be sure."'], mid: ['"Mind the puddle. It is indoors. It is allowed."'],
          click: ['"Postmistress Ondine Weir. Everything is stamped twice in Velmarrow: once to send it, once to be sure."', '"Tibbs comes at half past the middle of the day. I meet him at the door. He never gets off the pony. The pony does not trust floors."'],
          arrive: ['"Back from the door. Tibbs sends his regards. Damply."'], leave: ['"Half past the middle of the day! Tibbs!"'] } }]
    });
  })();

  // =================================================================== the Dry Slice (cake house)
  (function () {
    var GEOM = { nx: 5, ny: 4, wh: 96 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null;
    var F = { COUNTER: { x0: 1.2, y0: 0.6, x1: 4.4, y1: 1.1 }, OVEN: { x0: 4.5, y0: 0.1, x1: 4.95, y1: 1.0 }, T1: { x: 2.0, y: 2.8 }, T2: { x: 3.6, y: 2.9 } };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3202, door: { u0: DU }, noWindow: true, planks: ['#a87a5a', '#986a4a', '#7a5238', '#6a4228', '#c49a78'],
        wallPaint: velWalls(['#c89aaa', '#b88a9a'], ['#6a3a4a', '#5a2a3a']),
        decor: function (WR, WL) {
          WR.F(10, 66, 50, 10, WR.D('#3a2a2a')); WR.F(11, 67, 48, 8, WR.D('#f4ead0')); for (var k = 0; k < 9; k++) WR.F(14 + k * 5, 69, 3, 4, WR.D('#c85a7a'));   // the sign: THE DRY SLICE
          WL.F(40, 46, 14, 14, WL.D('#3a2a1c')); WL.F(41, 47, 12, 12, WL.D('#8aa4c8')); WL.F(46, 47, 2, 12, WL.D('#3a2a1c'));   // a window: rain
          for (var r = 0; r < 3; r++) WL.F(8, 40 + r * 10, 22, 2, WL.D('#7a5232'));                                          // shelves of cake tins
          for (r = 0; r < 3; r++) for (var c = 0; c < 4; c++) WL.F(10 + c * 5, 42 + r * 10, 4, 4, WL.D(['#c85a7a', '#e0bc54', '#8a5aa8', '#5a9a8a'][(r + c) % 4]));
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      var CO = F.COUNTER; shadowOn(g, 2.8, 0.9, 50, 6, 0.2);
      box(g, CO.x0, CO.y0, CO.x1, CO.y1, 0, 22, '#f4ead0', '#d8c8a8', '#b8a888'); box(g, CO.x0 - 0.05, CO.y0 - 0.05, CO.x1 + 0.05, CO.y1 + 0.05, 22, 24, '#c85a7a', '#a84a6a', '#883a5a');
      // cakes under glass domes
      var domes = [];
      [1.6, 2.4, 3.2, 4.0].forEach(function (x, j) {
        var p = P(x, 0.85, 24); R(g, p[0] - 6, p[1] - 2, 12, 2, '#d8d0c0'); ell(g, p[0], p[1] - 6, 5, 3, ['#f4e8d8', '#6a3a2a', '#e8c060', '#d88aa8'][j]); R(g, p[0] - 5, p[1] - 6, 10, 4, ['#f4e8d8', '#6a3a2a', '#e8c060', '#d88aa8'][j]); P(g, p[0], p[1] - 10, '#d8303a');
        g.globalAlpha = 0.35; ell(g, p[0], p[1] - 9, 7, 9, '#e8f4ff'); g.globalAlpha = 1; R(g, p[0] - 1, p[1] - 19, 2, 2, '#d8d8e0'); P(g, p[0] - 4, p[1] - 14, '#ffffff');
        domes.push(p);
      });
      var cz = boxRect(CO.x0, CO.y0, CO.x1, CO.y1, 0, 24, 2); add({ x: cz.x, y: cz.y + 20, w: cz.w, h: cz.h - 20, texts: ['The counter of the Dry Slice: four cakes under four glass domes. Sponge, chocolate, lemon, and something pink called "Tuesday".'] });
      // the egg: the dome, third tap
      var dp = domes[1], dn = 0;
      add({ x: dp[0] - 8, y: dp[1] - 22, w: 16, h: 22, fn: function (sc) {
        dn++;
        if (dn % 3 === 0) { sc.say('Bettony lifts the dome, just for a second, and lets you touch the cake. It is DRY. Perfectly, completely dry, in Velmarrow. You did not know how much you had missed the feeling. She puts the dome back. "Do not tell anyone. They will queue."', dp[0], dp[1] - 30, 'parch'); sc.findEgg('driest-cake'); }
        else sc.say(['A chocolate cake under a glass dome. The glass is fogged on the outside and perfectly clear on the inside. The cake is the driest thing you have seen in days.', 'You tap the glass. The cake looks back at you, smug and dry.'][(dn - 1) % 2], dp[0], dp[1] - 30, 'parch');
      } });
      // the oven
      var OV = F.OVEN; box(g, OV.x0, OV.y0, OV.x1, OV.y1, 0, 40, '#6a5a5a', '#4a3a3a', '#3a2a2a'); var op = P(4.95, 0.55, 14); R(g, op[0] - 1, op[1] - 8, 2, 10, '#1a1010'); halo(gg, op[0] + 4, op[1] - 4, 30, '#ff9a40', 0.4);
      var oz = boxRect(OV.x0, OV.y0, OV.x1, OV.y1, 0, 40, 2); add({ x: oz.x, y: oz.y, w: oz.w, h: oz.h, texts: ['The oven, warm as a hug. The steam from it rises, finds the ceiling, gives up, and becomes the only cloud in Velmarrow that is warm.'] });
      // two little tables
      [F.T1, F.T2].forEach(function (T, j) {
        shadowOn(g, T.x, T.y, 14, 6); ell(g, P(T.x, T.y, 18)[0], P(T.x, T.y, 18)[1], 11, 5, '#8a5a3a'); ell(g, P(T.x, T.y, 18)[0], P(T.x, T.y, 18)[1] - 1, 10, 4, '#f4ead0');
        R(g, P(T.x, T.y, 0)[0] - 1, P(T.x, T.y, 18)[1], 2, 18, '#5a3a22');
        var cu = P(T.x + 0.1, T.y, 19); ell(g, cu[0], cu[1] - 2, 3, 2, j ? '#e0bc54' : '#8ac0d8');
        var tz = boxRect(T.x - 0.4, T.y - 0.4, T.x + 0.4, T.y + 0.4, 0, 20, 2); add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: [j ? 'A little table by the window. Someone has left half a slice of "Tuesday" and a note: "BACK LATER. DO NOT EAT. (YOU MAY LOOK.)"' : 'A little table with a gold cup. Sabra at Kettle Rock has one just like it. "Whoever comes next," says a tiny label.'] });
      });
      add({ id: 'cake-door', x: W('L', DU / 16 + 0.75, 0, 0)[0] - 14, y: W('L', DU / 16 + 0.75, 0, 0)[1] - 56, w: 26, h: 52, stop: true, fn: exitTo('velmarrow-cake', 'Out into the rain again. The cake was very good. Sabra was right.', DU) });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var BETTONY = L.prep({ key: 'vel-bettony', skin: 0xf0c8a8, hair: 0xd8a040, dress: 0xc85a7a, hem: 0xa84a6a, shawl: 0xf4f0e8, shoe: 0x3a2a2a, hat: 0xf4f0e8, beard: null, short: true, apron: 0xf4f0e8, glasses: false, pin: 0xe0bc54, sprig: 0xd8303a, eye: 0x2b1c30 });
    function present(t) { var c = canal(); var out = c.bettonyOut ? c.bettonyOut(t) : win(t, 0.40, 0.46); return win(t, 0.22, 0.88) && !out; }
    GW.Interior.addRoom({
      key: 'velmarrow-cake', geom: GEOM, solids: [[1.62, 2.45, 2.38, 3.15, 20], [3.22, 2.55, 3.98, 3.25, 20]], /* v33.1: the round tables */ building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Dry Slice', sub: 'Cakes, on the Grand Canal', subClosed: 'Closed. The cakes are asleep under their domes.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the window. Cake on the counter. A fair trade.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc, dt, t) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: 'Bettony Fairweather', role: 'Baker, the Dry Slice', look: BETTONY, leaveAct: 'Taking a tray out to the quay', awayAct: 'Out on the quay with a tray (or asleep upstairs)',
        present: present, start: function () { return 'counter'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 2.0, face: 'down', act: 'Bustling', wait: [600, 900] },
          counter: { x: 2.8, y: 1.55, face: 'down', act: 'At the counter, guarding the domes', wait: [6000, 9000] },
          oven: { x: 4.1, y: 1.5, face: 'right', anim: 'brew', act: 'At the oven, checking on "Tuesday"', wait: [5000, 7000] } },
        edges: { door: ['mid'], mid: ['door', 'counter', 'oven'], counter: ['mid', 'oven'], oven: ['mid', 'counter'] },
        next: function (at) { var pool = ['counter', 'counter', 'oven'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { counter: ['"No touching the domes. Well. Ask nicely, three times."'], oven: ['"Tuesday is nearly ready. It is always nearly ready."'], mid: ['"Wipe your eyebrows, dear."'],
          click: ['"Bettony Fairweather. Welcome to the Dry Slice: the only dry things in Velmarrow are under my domes."', '"Sabra at Kettle Rock says my cake is very good. I say her tea is very good. Twenty years, we have been saying it."'],
          arrive: ['"Back in! Nobody touched the domes? Good."'], leave: ['"Tray time! The quay needs cake!"'] } }]
    });
  })();

  // =================================================================== the Gondoliers' Guild
  (function () {
    var GEOM = { nx: 6, ny: 4, wh: 100 }, DU = 34, DOORY = DU / 16 + 0.75, ART = null;
    var F = { HAM: { x0: 3.8, y0: 2.2, x1: 5.7, y1: 3.4 }, TABLE: { x: 2.6, y: 2.6 } };
    function paint() {
      L.setGeom(GEOM);
      if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 3203, door: { u0: DU }, noWindow: true, planks: ['#7a6a5a', '#6a5a4a', '#5a4a3a', '#4a3a2a', '#9a8a6a'],
        wallPaint: velWalls(['#8a8a6a', '#7a7a5a'], ['#2a3a3a', '#1a2a2a']),
        decor: function (WR, WL) {
          // the map of the canals (right wall): blue lines, closed districts crossed out
          WR.F(8, 44, 40, 30, WR.D('#3a2a1c')); WR.F(9, 45, 38, 28, WR.D('#e8dcc0'));
          WR.F(26, 45, 4, 28, WR.D('#5a7ab8')); WR.F(9, 58, 17, 3, WR.D('#5a7ab8')); WR.F(12, 64, 6, 1, WR.D('#c8403a')); WR.F(36, 50, 6, 1, WR.D('#c8403a')); WR.F(14, 49, 6, 1, WR.D('#c8403a'));
          // oars crossed on the wall (right wall)
          for (var k = 0; k < 3; k++) { WR.F(56 + k * 7, 34, 2, 50, WR.D('#9a6c42')); WR.F(55 + k * 7, 34, 4, 8, WR.D('#7a5232')); }
          // striped shirts on a line (left wall)
          for (k = 0; k < 4; k++) { WL.F(8 + k * 11, 58, 9, 12, WL.D('#f4f0e8')); for (var s2 = 0; s2 < 4; s2++) WL.F(8 + k * 11, 59 + s2 * 3, 9, 1, WL.D(k % 2 ? '#2a3a7a' : '#c8303a')); }
          WL.F(4, 70, 50, 1, WL.D('#c8b8a0'));
          // the song sheet pinned by the door
          WL.F(48, 44, 10, 14, WL.D('#f4ead0')); for (k = 0; k < 5; k++) WL.F(49, 46 + k * 2, 8, 1, WL.D('#5a4a3a'));
        } });
      var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // Fennimore's hammock (a bed for the shared sleeper; the head at the y0 end)
      var B = F.HAM; shadowOn(g, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, 22, 8);
      var pa = P(B.x0 + 0.1, B.y0, 0), pb = P(B.x0 + 0.1, B.y0, 40), pc = P(B.x1 - 0.1, B.y1, 0), pd = P(B.x1 - 0.1, B.y1, 40); box(g, B.x0 - 0.02, B.y0 - 0.12, B.x0 + 0.12, B.y0 + 0.02, 0, 40, '#7a5a3a', '#5a3a22', '#4a2a1a'); box(g, B.x1 - 0.12, B.y1 - 0.02, B.x1 + 0.02, B.y1 + 0.12, 0, 40, '#7a5a3a', '#5a3a22', '#4a2a1a');
      box(g, B.x0, B.y0, B.x1, B.y0 + 0.08, 14, 26, '#6a4a2a', '#5a3a22', '#4a2a1a');
      box(g, B.x0 + 0.1, B.y0, B.x1 - 0.1, B.y1, 12, 14, '#c8b890', '#b8a880', '#98886a');
      var QC = ['#2a3a7a', '#c8303a', '#f4f0e8'];
      for (i = 0; i < 4; i++) poly(g, [P(B.x0 + 0.12, B.y0 + 0.75 + i * 0.12, 15), P(B.x1 - 0.12, B.y0 + 0.75 + i * 0.12, 15), P(B.x1 - 0.12, B.y0 + 0.87 + i * 0.12, 15), P(B.x0 + 0.12, B.y0 + 0.87 + i * 0.12, 15)], i % 2 ? QC[1] : QC[0]);
      var pl = P((B.x0 + B.x1) / 2, B.y0 + 0.4, 15); ell(g, pl[0], pl[1], 8, 3, OUT); ell(g, pl[0], pl[1], 7, 2, '#f4f0e8');
      art.sleepBed = { B: { x0: B.x0, y0: B.y0, x1: B.x1, y1: B.y1 }, quilt: QC, key: 'velmarrow-guild', ok: function (t) { return !win(t, 0.24, 0.84); } };
      var bz = boxRect(B.x0, B.y0, B.x1, B.y1, 0, 40, 2); add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['Fennimore\'s hammock, slung low between two mooring posts that were brought indoors "for company". A striped blanket. A pillow shaped vaguely like a fish.'] });
      // the table with a lantern and a pot of something
      var T = F.TABLE; shadowOn(g, T.x, T.y, 16, 7); box(g, T.x - 0.45, T.y - 0.35, T.x + 0.45, T.y + 0.35, 0, 18, '#8a6a4a', '#6a4a2a', '#4a2a1a');
      var lt = P(T.x, T.y, 18); R(g, lt[0] - 3, lt[1] - 10, 7, 9, '#3a3a40'); R(g, lt[0] - 2, lt[1] - 9, 5, 7, '#ffd890'); halo(gg, lt[0], lt[1] - 6, 50, '#ffc070', 0.5); art.flames.push([lt[0], lt[1] - 6, 6400]);
      var tz = boxRect(T.x - 0.45, T.y - 0.35, T.x + 0.45, T.y + 0.35, 0, 18, 2); add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['The guild table: a lantern, a pot of oar wax, and a book titled RULES OF THE GUILD. Rule one: sing. Rule two: see rule one.'] });
      var mz = W('R', 28 / 16, 0, 58); add({ x: mz[0] - 24, y: mz[1] - 16, w: 48, h: 34, kind: 'parch', texts: ['A map of every canal in Velmarrow. The Grand Canal down the middle; the side canals like branches. Four districts have little red crosses: "NOT YET." One small canal in the Sunken Ward is drawn, then rubbed out, then drawn again.'] });
      // the egg: the song sheet, three taps
      var sp = W('L', 53 / 16, 0, 50), sn = 0;
      add({ x: sp[0] - 8, y: sp[1] - 12, w: 16, h: 20, fn: function (sc) {
        sn++;
        if (sn % 3 === 0) { sc.say('Fennimore\'s song, all the way through: "Oh the rain it falls on Velmarrow, on the bridges and the bells, / and the water never rises, and the water never tells, / so I pole my little gondola and sing it, flat and loud, / for the Duchess and the heron and the rain and the cloud." Sung badly. Proudly. All nine verses. You hum it for the rest of the day.', sp[0], sp[1] - 30, 'parch'); sc.findEgg('gondolier-song'); }
        else sc.say(['The Gondoliers\' song, pinned by the door. Verse one of nine. The tune is written above in a code of dots and arrows that only gondoliers can read, and they cannot read it either.', 'Verse two: "...and the water never rises, and the water never tells..." Someone has underlined "never tells" three times.'][(sn - 1) % 2], sp[0], sp[1] - 30, 'parch');
      } });
      add({ id: 'guild-door', x: W('L', DU / 16 + 0.75, 0, 0)[0] - 14, y: W('L', DU / 16 + 0.75, 0, 0)[1] - 56, w: 26, h: 52, stop: true, fn: exitTo('velmarrow-guild', 'Back out onto the quay. A gondolier passes, singing. Badly. Proudly.', DU) });
      L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    var FENN = L.prep({ key: 'vel-fenn', skin: 0x8a5a36, hair: 0x5a3a20, dress: 0xf0ece4, hem: 0x1a1a2a, shawl: 0xc8303a, shoe: 0x2a1a14, hat: 0xe0c070, beard: null, short: true, apron: null, glasses: false, pin: 0xc8303a, sprig: 0xe0c070, eye: 0x1a1210 });
    function present(t) { var c = canal(); var out = c.fennOut ? c.fennOut(t) : win(t, 0.26, 0.82); return !out; }
    GW.Interior.addRoom({
      key: 'velmarrow-guild', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
      title: 'The Gondoliers\' Guild', sub: 'On the Grand Canal', subClosed: 'Empty: everyone is out on the water, singing.',
      paint: paint, overlays: overlays, closed: function () { return false; }, windowLine: function () { return 'Rain on the window, and a gondola going by.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc, dt, t) { if (sc.closing && sc.ambOff) sc.ambOff(); L.sleepTick(sc, dt, t); },
      people: [{ name: 'Fennimore Slipp', role: 'Gondolier (otter)', look: FENN, leaveAct: 'Off to his gondola', awayAct: 'Out on the Grand Canal, poling and singing',
        present: present, start: function (t) { return win(t, 0.86, 0.22) ? 'bed' : 'table'; },
        spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.0, y: 1.8, face: 'down', act: 'Pottering', wait: [600, 900] },
          table: { x: 2.0, y: 2.7, face: 'right', anim: 'sit', act: 'Waxing an oar, humming', wait: [6000, 9000] },
          map: { x: 1.8, y: 0.8, face: 'up', anim: 'reach', act: 'Looking at the canal map, at the bit that keeps being rubbed out', wait: [4000, 6000] },
          bed: { x: 3.5, y: 2.9, face: 'right', anim: 'sit', act: 'Asleep in his hammock, singing in his sleep', wait: [12000, 18000] } },
        edges: { door: ['mid'], mid: ['door', 'table', 'map', 'bed'], table: ['mid', 'bed'], map: ['mid'], bed: ['mid', 'table'] },
        next: function (at, t) { if (win(t, 0.86, 0.22)) return 'bed'; var pool = ['table', 'map', 'table'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
        lines: { table: ['"Oar wax. Smells like a pine tree that went to sea."'], map: ['"That little canal in the Sunken Ward. We draw it, it goes. We draw it again. Funny, that."'], bed: ['Zzz... and the water never tells... zzz.'], mid: ['"Mind the oars."'],
          click: ['"Fennimore Slipp, gondolier, otter, singer. Two of those I am good at."', '"Some afternoons the canal runs backwards for a minute. We stand still. You do not argue with water."'],
          arrive: ['"Home from the water! Nobody fell in! Today."'], leave: ['"To the gondola! The canal is waiting! It is very patient!"'] } }]
    });
  })();
})();
