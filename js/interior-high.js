/* Griffinwood Village - js/interior-high.js (v50)  Three rooms in the griffins' broken tower (js/highsteps.js)
 *   'high-corner'  Mizzle's corner: a tiny neat home at the foot of an enormous room, with forty years of weather diaries (egg
 *                  diary-day-one). Up the ladder to the engine.
 *   'high-engine'  The weather engine: levers for sun, rain, fog and wind (GW.HighSteps.setWeather; egg rain-at-home), the worn dial (clue
 *                  small-house), and a window that looks down on Griffinwood. The levers have a pin in them until you have met Mizzle.
 *   'high-top'     The broken top, open to the sky: the worn floor, and the marks in the dust (clue one-set-west).
 * Mizzle is GW.HighArt.mizzle() here and on the map: the same frames, so the same owl. Who is in: GW.HighSteps.where(t).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib || !GW.HighArt || !GW.HighSteps) return;
  var L = GW.Interior._lib, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo, HA = GW.HighArt, HS = GW.HighSteps;
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function foot(g, x0, y0, x1, y1, z) { var n = 'rgba(0,0,0,0)'; box(g, x0, y0, x1, y1, 0, z, n, n, n); }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function ambOn(sc) {
    sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('cottage'); } catch (e) { /* optional */ }
    var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  // a way out of a room: to = another room, or null for back outside
  function way(id, key, to, x, y, w, h, line) { return { id: id, x: x, y: y, w: w, h: h, stop: true, fn: function (sc) { sc.say(line, x + w / 2 + (to ? 0 : 10), y - 4, 'parch'); L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === key) { if (to) GW.Interior.go(to); else GW.Interior.close(); } } catch (e) { /* stays */ } }, 650); } }; }
  function doorAt(DU) { return W('L', DU / 16 + 0.75, 0, 0); }
  function has(k) { return !!(GW.East && GW.East.has(k)); }
  function clue(id) { try { if (GW.EastMystery) GW.EastMystery.clue(id); } catch (e) { /* optional */ } }
  function room(o) { GW.Interior.addRoom(Object.assign({ building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; }, overlays: overlays, closed: function () { return false; } }, o)); }
  function tex(sc, key, draw) { if (!sc.textures.exists(key)) sc.textures.addCanvas(key, draw()); return key; }
  var MIZ = L.prep({ key: 'h-mizzle', custom: function (anim, dir, f) { var F = HA.mizzle().frames, a = anim === 'walk' ? F.walk : F.idle; return a[f % a.length]; }, skin: 0xf8f8fc, hair: 0xdfe4ee, dress: 0xf8f8fc, hem: 0xd8503a, shawl: 0xd8503a, shoe: 0xe8a040, hat: 0x4a5a9a, short: true, apron: null, glasses: false, pin: 0xf4d470, sprig: 0x4a5a9a, eye: 0x1a1420 });
  function talk(o) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = o[k]; }); Object.defineProperty(r, 'click', { enumerable: false, get: function () { return [HS.tale()]; } }); return r; }   // only a tap reads it
  // white griffin stone: blocks far too big, gold in the cracks
  function marble(H, gold) {
    return function (Fn, D, len, lit, r2) { var row, i; Fn(0, 0, len, H, D('#d4d8e2')); for (row = 0; row * 26 < H; row++) { Fn(0, row * 26, len, 2, D('#a4aabc')); Fn(0, row * 26 + 2, len, 1, D('#f4f4f2')); for (i = (row % 2) * 26 + 10; i < len; i += 52) Fn(i, row * 26, 2, 26, D('#a4aabc')); } for (i = 0; i < len * 2; i++) Fn(r2() * len | 0, r2() * H | 0, 3, 1, D(i % 2 ? '#c4cad6' : '#e6e8ec'));
      for (var k = 0; k < gold; k++) { var x = r2() * len, y = H; while (y > H * 0.35) { x += (r2() - 0.5) * 3; y -= 2; if (x > 0 && x < len) Fn(x | 0, y | 0, 2, 2, D(r2() < 0.3 ? '#fbe08a' : '#d8a83a')); } } };
  }
  var FLOOR = ['#c8ccd6', '#bcc2ce', '#a4aabc', '#8088a0', '#e6e6e8'];

  // =================================================================== The Keeper's Corner
  (function () {
    var GEOM = { nx: 11, ny: 8, wh: 170 }, DU = 84, DOORY = DU / 16 + 0.75, ART = null, dn = 0;
    var BED = { x0: 0.4, y0: 0.4, x1: 2.2, y1: 1.5 }, SHELF = { x0: 3.0, y0: 0.3, x1: 5.4, y1: 0.9 }, STOVE = { x0: 6.0, y0: 0.4, x1: 7.0, y1: 1.3 }, TABLE = { x0: 3.6, y0: 2.7, x1: 5.0, y1: 3.7 };
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 5001, door: { u0: DU }, noWindow: true, planks: FLOOR, wallPaint: marble(190, 2), rug: function (x, y) { var d = Math.max(Math.abs(x - 4.2) / 2.9, Math.abs(y - 3.0) / 1.9); return d < 1 ? (d > 0.9 ? '#f4d8a0' : ((Math.floor(x * 3)) % 2 ? '#d8503a' : '#c84432')) : null; } }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i, j;
      // a claw-footed chair, for somebody else's size, going up out of sight
      foot(g, 8.0, 3.6, 10.6, 6.2, 60); [[8.3, 6.0], [10.4, 6.0], [10.4, 3.9], [8.3, 3.9]].forEach(function (c) { var p = P(c[0], c[1], 0); R(g, p[0] - 5, p[1] - 58, 10, 58, '#8088a0'); R(g, p[0] - 5, p[1] - 58, 4, 58, '#c8ccd6'); ell(g, p[0], p[1], 9, 4, '#a4aabc'); [-6, 0, 6].forEach(function (d) { R(g, p[0] + d - 1, p[1] + 1, 3, 4, '#e8bc48'); }); }); box(g, 8.0, 3.6, 10.6, 6.2, 56, 66, '#e6e6e8', '#a4aabc', '#8088a0'); var ch = P(9.3, 4.9, 66); for (i = 0; i < 14; i++) ell(g, ch[0], ch[1] - i * 0.7, 30 - i * 0.6, 13 - i * 0.3, i % 4 < 2 ? '#4a5a9a' : '#5a6ab0');
      add({ x: ch[0] - 40, y: ch[1] - 22, w: 80, h: 84, texts: ['A footstool. You are fairly sure it is a footstool. The cushion is above your head.', 'Mizzle hangs the washing on it. "I did try sitting on it, once. I had to wait for a windy day to get down."'] });
      // bed, a snug box with a quilt
      box(g, BED.x0, BED.y0, BED.x1, BED.y1, 0, 10, '#4a5a9a', '#7a5232', '#5a3a20'); var bd = P(1.3, 0.95, 10); poly(g, [P(0.5, 0.5, 11), P(2.1, 0.5, 11), P(2.1, 1.4, 11), P(0.5, 1.4, 11)], '#5a6ab0'); for (i = 0; i < 4; i++) poly(g, [P(0.9 + i * 0.3, 0.5, 11), P(1.0 + i * 0.3, 0.5, 11), P(1.0 + i * 0.3, 1.4, 11), P(0.9 + i * 0.3, 1.4, 11)], '#f4d8a0'); ell(g, P(0.75, 0.95, 12)[0], P(0.75, 0.95, 12)[1], 8, 4, '#f8f8fc');
      add({ x: bd[0] - 28, y: bd[1] - 14, w: 56, h: 26, texts: ['A very small bed, in the corner of a very large room. The quilt has clouds on it. "To feel at home," says a label.', 'Under the pillow is a postcard with no message on it. The address says "ANYBODY".'] });
      // the diaries: forty years, one shelf to a decade
      box(g, SHELF.x0, SHELF.y0, SHELF.x1, SHELF.y1, 0, 64, '#9a6c44', '#5a3a20', '#4a2e18'); for (j = 0; j < 4; j++) { var a = P(SHELF.x0 + 0.1, SHELF.y1, 3 + j * 15), b = P(SHELF.x1 - 0.1, SHELF.y1, 3 + j * 15), n = 16; for (i = 0; i < n; i++) { var x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n, h = 10 + (i * 7 + j * 3) % 3; R(g, x, y - h, 2, h, ['#7a8ac8', '#5a6ab0', '#d8503a', '#c8ccd6', '#4a8a8a'][(i * 3 + j) % 5]); R(g, x, y - h + 2, 2, 1, '#f4d8a0'); } R(g, a[0], a[1], 1, 1, '#9a6c44'); }
      var sm = P(4.2, 0.9, 34); add({ x: sm[0] - 24, y: sm[1] - 38, w: 48, h: 72, fn: function (sc) { dn++; if (dn % 3 === 0) { sc.say('Right at the end of the bottom shelf is the very first one, thin and dog-eared. "DAY ONE. CLOUDY. (THAT WAS ME!)" And underneath, in smaller writing: "I hope somebody saw."', sm[0], sm[1] - 42, 'parch'); sc.findEgg('diary-day-one'); return; } sc.say(['Forty years of weather diaries, all in the same round writing. "Drizzle. Sent it down at four. No reply." "Sun. No reply." "Rainbow, a double, one of my best. No reply." (There are a lot of these.)', '"Snow, for the children, if there are any children." You think of the snowmen on the green, every winter. You will have to tell Mizzle about the snowmen.'][dn % 3 - 1], sm[0], sm[1] - 42, 'parch'); } });
      // stove and table for one, laid for two
      box(g, STOVE.x0, STOVE.y0, STOVE.x1, STOVE.y1, 0, 20, '#4a4a5a', '#34343e', '#26262e'); var sv = P(6.5, 0.85, 20); R(g, sv[0] - 2, sv[1] - 70, 5, 68, '#34343e'); ell(g, sv[0] + 6, sv[1] - 3, 5, 4, '#d8503a'); R(g, sv[0] + 4, sv[1] - 9, 4, 2, '#8a3024'); var fr = P(6.5, 1.3, 6); R(g, fr[0] - 4, fr[1] - 6, 8, 6, '#1a1210'); art.flames.push([fr[0], fr[1], 5000]); halo(gg, fr[0], fr[1], 50, '#ff9a40', 0.45);
      add({ x: sv[0] - 14, y: sv[1] - 16, w: 30, h: 36, texts: ['A small iron stove, and a kettle that has just boiled. It has always just boiled. Mizzle keeps it ready, in case.'] });
      box(g, TABLE.x0, TABLE.y0, TABLE.x1, TABLE.y1, 0, 14, '#b88a5a', '#7a5232', '#5a3a20'); var tb = P(4.3, 3.2, 14); [[-9, -1], [9, 1]].forEach(function (d) { ell(g, tb[0] + d[0], tb[1] + d[1], 5, 2.4, '#f8f0e0'); ell(g, tb[0] + d[0], tb[1] + d[1] - 3, 3, 1.6, '#7a8ac8'); }); R(g, tb[0] - 2, tb[1] - 9, 5, 7, '#4a8a8a'); add({ x: tb[0] - 20, y: tb[1] - 14, w: 40, h: 26, texts: ['The table is laid for two. There is dust on the second cup, and then, quite recently, there isn\'t.', '"Milk? Sugar? Both? I\'ve got both. I\'ve had both for AGES."'] });
      // the ladder up to the engine
      var ld = W('R', 9.2, 0, 0); poly(g, [W('R', 8.4, 0, 112), W('R', 10.0, 0, 112), W('R', 10.0, 0, 158), W('R', 8.4, 0, 158)], '#8088a0'); poly(g, [W('R', 8.5, 0, 114), W('R', 9.9, 0, 114), W('R', 9.9, 0, 156), W('R', 8.5, 0, 156)], '#2a2438'); R(g, ld[0] - 10, ld[1] - 120, 3, 122, '#7a5232'); R(g, ld[0] + 8, ld[1] - 112, 3, 122, '#7a5232'); for (i = 0; i < 13; i++) poly(g, [[ld[0] - 8, ld[1] - 4 - i * 9], [ld[0] + 9, ld[1] + 4 - i * 9], [ld[0] + 9, ld[1] + 6 - i * 9], [ld[0] - 8, ld[1] - 2 - i * 9]], '#b88a5a'); 
      add(way('ladder-up', 'high-corner', 'high-engine', ld[0] - 15, ld[1] - 116, 30, 116, 'Up the ladder. Somebody has tied a ribbon on every rung.'));
      var d = doorAt(DU); add(way('corner-door', 'high-corner', null, d[0] - 14, d[1] - 56, 26, 52, 'Out into the bright, cold air.')); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    room({ key: 'high-corner', geom: GEOM, title: 'The Keeper\'s Corner', sub: 'The broken tower, the High Steps', subClosed: 'The kettle is on.', paint: paint, windowLine: function () { return 'The window is forty feet up. Mizzle has drawn a smaller one, underneath.'; },
      build: function (sc) { ambOn(sc); }, tick: function (sc) { if (sc.closing && sc.ambOff) sc.ambOff(); },
      people: [{ name: HA.NAME, role: HA.ROLE, look: MIZ, leaveAct: 'Out to look at the weather', awayAct: 'Outside, saying hello to everything', present: function (t) { return HS.where(t) === 'high-corner'; }, start: function () { return 'table'; },
        spots: { door: { x: 0.75, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 4.6, face: 'down', act: 'Tidying, for company', wait: [900, 1500] }, table: { x: 4.3, y: 4.3, face: 'down', act: 'Pouring you a cup of tea', wait: [9000, 14000] }, stove: { x: 6.5, y: 2.0, face: 'down', act: 'Seeing to the kettle', wait: [5000, 8000] } },
        edges: { door: ['mid'], mid: ['door', 'table'], table: ['mid', 'stove'], stove: ['table'] }, next: function (at) { return at === 'table' ? (Math.random() < 0.6 ? 'stove' : 'mid') : 'table'; },
        lines: talk({ table: ['"Two cups! I\'ve been wanting to say that."'], stove: ['"It\'s just boiled. It\'s always just boiled."'], mid: ['"Excuse the mess. It\'s one sock."'], arrive: ['"Brr! Lovely. That\'s one of mine."'], leave: ['"I\'ll just check on the sky."'] }) }] });
  })();

  // =================================================================== The Weather Engine
  (function () {
    var GEOM = { nx: 11, ny: 8, wh: 160 }, DU = 84, ART = null;
    var KINDS = ['sun', 'rain', 'fog', 'wind'], COL = { sun: '#f4b838', rain: '#4a88d0', fog: '#c8d0dc', wind: '#3a9a98' }, NM = { sun: 'SUN', rain: 'RAIN', fog: 'FOG', wind: 'WIND' };
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 5002, door: { u0: DU }, noWindow: true, planks: FLOOR, wallPaint: marble(180, 5) }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // pipes up the wall, and the engine itself
      [[2.2, 26], [3.4, 40], [7.6, 34], [8.8, 22]].forEach(function (p, j) { var a = W('R', p[0], 0.1, 0); R(g, a[0] - 4, a[1] - 150, 8, 140, '#9a6a1c'); R(g, a[0] - 4, a[1] - 150, 3, 140, '#e8bc48'); for (i = 0; i < 5; i++) R(g, a[0] - 6, a[1] - 40 - i * 24 - j * 3, 12, 4, '#c8932a'); });
      box(g, 2.0, 0.5, 9.2, 2.2, 0, 44, '#e8bc48', '#b07c24', '#8a5e18'); box(g, 3.0, 0.7, 8.2, 1.9, 44, 66, '#f4d070', '#c8932a', '#9a6a1c'); for (i = 0; i < 24; i++) { var rv = P(2.15 + i * 0.3, 2.2, 40); R(g, rv[0], rv[1], 2, 2, '#fbe08a'); rv = P(2.15 + i * 0.3, 2.2, 4); R(g, rv[0], rv[1], 2, 2, '#fbe08a'); }
      var gl = P(5.6, 1.3, 66); ell(g, gl[0], gl[1], 24, 10, '#8a5e18'); for (i = 0; i < 34; i++) { var q = Math.sqrt(Math.max(0, 1 - Math.pow((i - 16) / 18, 2))); ell(g, gl[0], gl[1] - 2 - i, 22 * q, 5 * q, i % 7 === 0 ? '#e0f0fa' : '#b8dcf0'); } art.globe = [gl[0], gl[1] - 18]; halo(gg, gl[0], gl[1] - 18, 60, '#c0e8ff', 0.4);
      add({ x: gl[0] - 24, y: gl[1] - 38, w: 48, h: 40, texts: ['A great glass globe on top of the engine, with a small piece of weather going round in it. It looks at you. Weather can.', 'Brass, bronze and a great deal of polish. Every handle is shaped for talons, and every handle has a smaller handle fixed to it, in a different brass, for hands.'] });
      // the four levers (the arms are drawn in build, so they can move)
      art.lev = KINDS.map(function (k, j) { var p = P(3.0 + j * 1.35, 2.2, 22); R(g, p[0] - 11, p[1] - 12, 22, 26, '#5a3a14'); R(g, p[0] - 10, p[1] - 11, 20, 24, '#f4e4c0'); R(g, p[0] - 1, p[1] - 8, 3, 18, '#3a2a1c'); ell(g, p[0] - 6, p[1] - 6, 2.5, 2.5, COL[k]); return { k: k, p: p }; });
      art.lev.forEach(function (l) { add({ id: 'lever-' + l.k, x: l.p[0] - 13, y: l.p[1] - 22, w: 26, h: 42, fn: function (sc) { pull(sc, l); } }); });
      // the worn dial
      var dl = P(8.6, 2.2, 24); ell(g, dl[0], dl[1], 11, 12, '#5a3a14'); ell(g, dl[0], dl[1], 9, 10, '#f4e4c0'); for (i = 0; i < 8; i++) { var an = i * 0.785; R(g, dl[0] + Math.cos(an) * 7, dl[1] + Math.sin(an) * 8, 1, 1, '#5a3a14'); } R(g, dl[0] - 2, dl[1] - 9, 5, 3, '#d8503a'); R(g, dl[0] - 1, dl[1] - 6, 3, 2, '#5a3a14'); R(g, dl[0], dl[1] - 4, 1, 5, '#8a5e18'); art.dial = dl;
      add({ x: dl[0] - 13, y: dl[1] - 14, w: 26, h: 30, fn: function (sc) { clue('small-house'); sc.say(['A brass dial with a hundred settings. Ninety-nine of them are crisp and new. One is worn as smooth as a pebble. Beside it is a very small house, with a castle behind it. "GENTLE RAIN. NIGHT-TIME. OVER BY BREAKFAST." You know that rain. It is the best kind. You have been going to sleep to it your whole life.', 'Mizzle says it was already worn when Mizzle got here. "Somebody was very fond of somewhere."'][(sc.dlN = (sc.dlN == null ? -1 : sc.dlN) + 1) % 2], dl[0] - 20, dl[1] - 20, 'parch'); } });
      // the window: Griffinwood, far below
      var wn = W('L', 3.0, 0, 80); art.win = wn; R(g, wn[0] - 26, wn[1] - 36, 52, 70, '#8088a0'); R(g, wn[0] - 24, wn[1] - 34, 48, 66, '#f4f4f2');
      add({ x: wn[0] - 26, y: wn[1] - 36, w: 52, h: 70, fn: function (sc) { var k = HS.weather(), s = HS.W.sent; sc.say(s === 'rain' ? 'A long way down, through a hole in the cloud: Griffinwood, no bigger than a biscuit, with rain on it. YOUR rain. Tiny umbrellas are going up, one after another, like flowers.' : s === 'clear' ? 'Griffinwood, no bigger than a biscuit, all lit up. You can see the lake winking. Somebody down there has just taken off a cardigan.' : s === 'fog' ? 'Griffinwood has gone. There is a small, soft, white patch, with a castle tower sticking out of it. Somewhere in there, somebody is saying "Hello? Who\'s that?"' : k === 'wind' ? 'Griffinwood, no bigger than a biscuit. A very small something is flying over the east dock. You know that kite.' : 'A round window with a hole in the cloud beneath it. Far, far down, no bigger than a biscuit, is Griffinwood: the lake, the castle, a thread of smoke from the bakery. It has been right here the whole time.', wn[0] + 10, wn[1] - 40, 'parch'); } });
      // oil cans, and the note
      box(g, 0.5, 5.9, 1.9, 7.0, 0, 14, '#b88a5a', '#7a5232', '#5a3a20'); var oc = P(1.2, 6.4, 14); [[-6, '#d8503a'], [2, '#4a8a8a']].forEach(function (c) { R(g, oc[0] + c[0], oc[1] - 8, 7, 8, c[1]); R(g, oc[0] + c[0] + 6, oc[1] - 12, 5, 1, '#8a8a96'); }); add({ x: oc[0] - 14, y: oc[1] - 16, w: 30, h: 26, texts: ['Oil cans, a rag, and a very old note in beautiful talon-writing: "TUESDAYS, IF YOU WOULD BE SO KIND. WE SHALL NOT BE LONG." Mizzle has framed it.'] });
      // the stair up to the broken top
      foot(g, 8.6, 5.2, 10.8, 7.8, 40); for (i = 0; i < 5; i++) box(g, 8.8 + i * 0.4, 5.6, 9.2 + i * 0.4, 7.4, 0, 8 + i * 8, '#f4f4f2', '#c8ccd6', '#a4aabc'); var sp = P(9.8, 6.5, 24); add(way('stair-up', 'high-engine', 'high-top', sp[0] - 34, sp[1] - 34, 68, 62, 'Up five enormous steps, on your hands and knees.'));
      var d = doorAt(DU); add(way('engine-door', 'high-engine', 'high-corner', d[0] - 14, d[1] - 56, 26, 52, 'Back down the ladder, mind your scarf.')); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function pull(sc, l) {
      var x = l.p[0], y = l.p[1] - 30;
      if (!has('mizzle')) { sc.say('There is a pin through the lever, and a label on the pin: "PLEASE ASK MIZZLE. (I WOULD LOVE TO BE ASKED.)"', x, y, 'parch'); return; }
      var r = HS.setWeather(l.k), first = !(sc.pulled = sc.pulled || {})[l.k]; sc.pulled[l.k] = 1; L.sfx('door');
      var T = { sun: 'CLUNK. The globe fills up with gold. Outside, the cloud thins, and the sun walks in through the window and sits down.', rain: 'CLUNK. The pipes gargle. There is a pause, and then, from outside, a soft steady rushing. A very long way below, on Griffinwood, it has begun to rain. That was YOU.', fog: 'CLUNK. The engine breathes out. Everything goes white and quiet, and the edges of things go away for a rest.', wind: 'CLUNK. Something spins up inside, faster and faster, and every pipe starts to sing. Outside, the clouds pick up their skirts and run.' };
      sc.say(r === 'festival' ? 'CLUNK. The weather changes, but only up here. The engine will not touch Griffinwood tonight. It is lantern night, and the engine knows.' : first ? T[l.k] : { sun: 'More sun. Why not.', rain: 'More rain. Marjorie will have words.', fog: 'Fog again. Shh.', wind: 'Whoosh.' }[l.k], x, y, 'parch');
    }
    function lever(c) { return function () { var o = mk(9, 30), g = o.g; R(g, 3, 6, 3, 22, '#2b2140'); R(g, 4, 6, 1, 22, '#c8ccd6'); ell(g, 4, 5, 4.4, 4.4, '#2b2140'); ell(g, 4, 5, 3.4, 3.4, c); R(g, 2, 3, 2, 1, '#ffffff'); return o.c; }; }
    function view(k) {                                          // the window: the village from above, in whatever weather it has
      return function () {
        var o = mk(44, 62), g = o.g, i; R(g, 0, 0, 44, 62, k === 'rain' ? '#7a8aa8' : k === 'fog' ? '#d4dce8' : '#9ac8ec'); for (i = 0; i < 9; i++) ell(g, (i * 17) % 44, i < 5 ? 5 + i * 2 : 56 - (i - 5) * 2, 13, 5, k === 'rain' ? '#a8b4cc' : '#f4f8ff'); ell(g, 22, 32, 17, 13, k === 'rain' ? '#4a6a90' : '#5aa0c8'); ell(g, 22, 32, 13, 9, k === 'rain' ? '#5a8a6a' : '#7cc46a'); ell(g, 27, 35, 5, 2.4, '#4a88c0');
        [[15, 30, '#d8503a'], [18, 34, '#4a78d0'], [13, 34, '#e8bc48'], [22, 37, '#d8503a']].forEach(function (h) { R(g, h[0], h[1], 3, 2, '#f4e4c0'); R(g, h[0], h[1] - 1, 3, 1, h[2]); }); R(g, 21, 24, 8, 5, '#e8dcc0'); R(g, 20, 22, 2, 7, '#f4ead0'); R(g, 28, 21, 2, 8, '#f4ead0'); R(g, 24, 20, 2, 9, '#f4ead0'); R(g, 20, 21, 2, 1, '#4a5a9a'); R(g, 28, 20, 2, 1, '#4a5a9a'); R(g, 24, 19, 2, 1, '#4a5a9a');
        if (k === 'rain') for (i = 0; i < 26; i++) R(g, (i * 13) % 43, 14 + (i * 19) % 36, 1, 3, '#d4e6fa'); if (k === 'fog') { ell(g, 22, 34, 17, 8, '#eef2f8'); ell(g, 14, 30, 9, 4, '#ffffff'); R(g, 24, 19, 2, 6, '#f4ead0'); } if (k === 'sun') { ell(g, 38, 6, 5, 5, '#ffe08a'); ell(g, 27, 35, 3, 1.4, '#ffffff'); } return o.c;
      };
    }
    room({ key: 'high-engine', geom: GEOM, title: 'The Weather Engine', sub: 'The broken tower, the High Steps', subClosed: 'Please ask Mizzle.', paint: paint, windowLine: function () { return 'Griffinwood, no bigger than a biscuit.'; },
      build: function (sc, art) {
        ambOn(sc); sc.lv = art.lev.map(function (l) { return { k: l.k, a: 0, im: sc.A(sc.add.image(l.p[0] + 0.5, l.p[1] + 6, tex(sc, 'gwi-high-lever-' + l.k, lever(COL[l.k]))).setOrigin(0.5, 28 / 30).setDepth(40)) }; });
        ['calm', 'sun', 'rain', 'fog'].forEach(function (k) { tex(sc, 'gwi-high-view-' + k, view(k)); }); sc.vw = sc.A(sc.add.image(art.win[0], art.win[1] - 1, 'gwi-high-view-calm').setOrigin(0.5, 0.5).setDepth(3));
        sc.pf = [0, 1, 2, 3, 4, 5].map(function () { return sc.A(sc.add.image(0, 0, tex(sc, 'gwi-high-puff', function () { var o = mk(7, 5); ell(o.g, 3, 2, 3, 2, '#ffffff'); return o.c; })).setDepth(5300).setAlpha(0)); });
      },
      tick: function (sc, dt, t, time) {
        if (sc.closing && sc.ambOff) sc.ambOff(); if (!sc.lv) return; var w = HS.weather(), s = HS.W.sent, G = sc.art.globe; sc.lv.forEach(function (l) { l.a += ((l.k === w ? 42 : -34) - l.a) * Math.min(1, dt / 160); l.im.setAngle(l.a); });
        sc.vw.setTexture('gwi-high-view-' + (s === 'rain' ? 'rain' : s === 'fog' ? 'fog' : s === 'clear' ? 'sun' : 'calm')); var sp = w === 'wind' ? 0.006 : 0.0015; sc.pf.forEach(function (p, j) { var k = time * sp + j * 1.05; p.setPosition(G[0] + Math.cos(k) * 13, G[1] + Math.sin(k) * 4 + (j % 3) * 6 - 6).setAlpha(0.8).setTint && p.setTint({ sun: 0xffd860, rain: 0x7ab0f0, fog: 0xffffff, wind: 0x9af0e0, calm: 0xffffff }[w]); });
      } });
  })();

  // =================================================================== The Broken Top
  (function () {
    var GEOM = { nx: 12, ny: 10, wh: 96 }, DU = 110, ART = null;
    function sky(Fn, D, len, lit, r2) {                         // a broken wall, with the whole sky over it
      var H = 110, i, x, top = 40; for (i = 0; i < H; i += 2) { var k = i / H; Fn(0, i, len, 2, k < 0.3 ? '#dfe8f6' : k < 0.5 ? '#b8d0f0' : k < 0.75 ? '#7aa4e0' : '#4a78c8'); } for (i = 0; i < 6; i++) { x = r2() * len | 0; var y = 34 + r2() * 50 | 0; Fn(x, y, 26, 3, '#f4f8ff'); Fn(x + 5, y + 3, 14, 3, '#ffffff'); }
      for (x = 0; x < len; x++) { if (x % 3 === 0) top += (r2() - 0.5) * 9; top = Math.max(16, Math.min(66, top)); Fn(x, 0, 1, top | 0, D(((x + 4) % 44) < 2 ? '#a4aabc' : '#d4d8e2')); for (i = 0; i < top; i += 22) Fn(x, i, 1, 2, D('#a4aabc')); Fn(x, top - 2 | 0, 1, 2, '#fafaf4'); }
    }
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 5003, door: { u0: DU }, noWindow: true, planks: ['#d8d8d8', '#ccced4', '#b4b8c4', '#949ab0', '#eeeeea'], wallPaint: sky }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i, j;
      // rows of worn places where they used to sit
      for (j = 0; j < 3; j++) for (i = 0; i < 4; i++) { var c = P(2.4 + i * 2.2, 2.2 + j * 2.1, 0); ell(g, c[0], c[1], 15, 7, '#b4b8c4'); ell(g, c[0], c[1] + 1, 13, 6, '#c4c8d2'); ell(g, c[0] + 1, c[1] + 2, 9, 4, '#d4d6dc'); } var rw = P(4.6, 2.2, 0); add({ x: rw[0] - 62, y: rw[1] - 26, w: 124, h: 62, texts: ['Twelve worn places in the floor, in three neat rows, each as wide as a cart. They used to sit here, all together, looking out. It is like the inside of a theatre, if the show was the sky.', 'You sit in one. You look out. The clouds go by underneath, very slowly, being extremely good. You see why they would.'] });
      // the dust, and the marks in it
      var A = P(7.4, 7.6, 0); for (i = 0; i < 150; i++) { var q = rnd(i, 1) * 6.283, r = Math.sqrt(rnd(i, 2)); R(g, A[0] + Math.cos(q) * 66 * r, A[1] + Math.sin(q) * 25 * r, 4, 1, i % 3 ? '#c0b8ac' : '#e4dccc'); }
      function print(x, y, dx) { ell(g, x, y, 3, 1.6, '#8a8478'); [-3, 0, 3].forEach(function (d) { R(g, x + dx * 4, y + d * 0.7, 2, 1, '#8a8478'); }); } for (i = 0; i < 22; i++) print(A[0] + 4 + (i % 8) * 6 + rnd(i, 4) * 5, A[1] - 16 + Math.floor(i / 8) * 9 + rnd(i, 5) * 5, 1); for (i = 0; i < 7; i++) print(A[0] - 8 - i * 9, A[1] + 8 - i * 3 + (i % 2) * 5, -1);
      add({ x: A[0] - 74, y: A[1] - 26, w: 144, h: 48, fn: function (sc) { clue('one-set-west'); sc.say(['Dust, as thick as a blanket, and FRESH marks in it. Big ones. A whole crowd of them go to the east side, toward the highest peak, there and back, there and back. And one set, all by itself, goes the other way. West. To the very edge, and off.', 'You put your foot in one of the marks that go west. It would hold both your feet, and your lunch. Whoever it was stopped here first, right at the edge, for quite a long time. Then they jumped.'][(sc.duN = (sc.duN == null ? -1 : sc.duN) + 1) % 2], A[0], A[1] - 30, 'parch'); } });
      // a stone lectern, and a telescope Mizzle put here
      box(g, 9.6, 1.0, 10.8, 2.0, 0, 34, '#f4f4f2', '#c8ccd6', '#a4aabc'); var le = P(10.2, 1.5, 34); R(g, le[0] - 9, le[1] - 5, 18, 7, '#f4e4c0'); R(g, le[0], le[1] - 5, 1, 7, '#c8b48a'); add({ x: le[0] - 16, y: le[1] - 12, w: 32, h: 46, get texts() { return has('end') ? ['The stone book. At the very bottom, next to the little drawing of a boat, there is a new tick. The dust from the chisel is still there.', 'THANE, with a tick, and next to it: "LATE AGAIN." Somebody has added: "IT WAS NOT EVEN TUESDAY."'] : ['A stone book, carved open for ever at one page. It is a list of names, in talon-writing, with a small tick beside each. At the very bottom is one with no tick yet, only a little drawing of a boat.', 'You find THANE, with a tick, and next to it: "LATE AGAIN."']; } });
      var d = doorAt(DU); add(way('top-door', 'high-top', 'high-engine', d[0] - 14, d[1] - 56, 26, 52, 'Back down, out of the wind.')); halo(gg, P(6, 5, 0)[0], P(6, 5, 0)[1] - 20, 150, '#fff4d8', 0.25); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    room({ key: 'high-top', geom: GEOM, title: 'The Broken Top', sub: 'The broken tower, the High Steps', subClosed: 'Open to the sky.', paint: paint, windowLine: function () { return 'It is all window.'; },
      build: function (sc) { ambOn(sc); sc.sw = [0, 1, 2].map(function (j) { return sc.A(sc.add.image(0, 0, tex(sc, 'gwi-high-swallow', function () { var o = mk(9, 5); [0, 1, 2, 3].forEach(function (i) { R(o.g, 4 - i, 3 - i * 0.7, 1, 1, '#34407a'); R(o.g, 4 + i, 3 - i * 0.7, 1, 1, '#34407a'); }); return o.c; })).setDepth(4 + j)); }); sc.mt = [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return sc.A(sc.add.image(0, 0, tex(sc, 'gwi-high-mote', function () { var o = mk(2, 2); R(o.g, 0, 0, 2, 2, '#fff4d8'); return o.c; })).setDepth(5300).setAlpha(0)); }); },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); if (!sc.sw) return; var o = W('R', 0, 0, 84); sc.sw.forEach(function (s, j) { var k = (time * 0.00009 + j * 0.31) % 1; s.setPosition(o[0] + 8 + k * 160, o[1] + 8 + k * 74 + Math.sin(time * 0.004 + j) * 5); }); var c = P(6, 5, 0); sc.mt.forEach(function (m, j) { var k = (time * 0.0001 + j / 8) % 1; m.setPosition(c[0] - 90 + j * 25 + Math.sin(k * 6) * 8, c[1] - k * 60).setAlpha(0.7 * Math.sin(k * 3.14)); }); } });
  })();
})();
