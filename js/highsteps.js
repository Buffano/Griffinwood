/* Griffinwood Village - js/highsteps.js  (v50)  The Sunrise Isles, 3: the High Windsteps, above the clouds
 * Reached on the great kite (js/greatkite.js) from the foot of the cloud stairs in Highstring. Mountain tops in a sea of cloud: the
 * griffins' broken tower, and four great perches joined by griffin steps (stepping stones, each a mountain top of its own).
 * Mizzle, the weather-keeper (owl folk; js/high-art.js), lives here alone. GW.HighSteps.where(t): 'out' 0.30-0.56, else the corner room.
 * The weather engine (room high-engine) has four levers. GW.HighSteps.setWeather('sun' | 'rain' | 'fog' | 'wind') changes the weather up
 *   here AND, for sun, rain and fog, the real weather over Griffinwood (GW.Weather.force) for about one game day; then the village gets
 *   its own weather back (HS.watch). Never while the lantern festival is running.
 * The puzzle: each perch shows the way to the next only in the right weather: sun, rain, fog, wind (flags p1 to p4; egg four-perches).
 *   Until then the next steps are hidden in cloud. The fourth shows a gold light on the highest peak: the Aerie (flag 'gold'; egg gold-gap).
 * Eggs: first-flight, very-big-door, four-perches, gold-gap, cloud-trout, mizzle-tales (+ rain-at-home, diary-day-one in the rooms,
 *   great-kite in Highstring). Clues (GW.EastMystery): small-steps, small-house, one-set-west. Creatures: cloud-trout, weathercock, thunder-mouse.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm, clamp = U.clamp;
  var COLS = 30, ROWS = 22, OX = 182000, CLIFF = 2.5;
  function I(x, y, rx, ry, p) { return { c: [x, y], r: [rx, ry], p: p || 2.2 }; }
  // 0 the tower's mountain, 1-4 the perches, then the griffin steps in between: [centre, radius, which perch they lead to]
  var ISL = [I(6.6, 11.6, 5.6, 5.4, 2.6), I(18.4, 17.4, 3.2, 2.8), I(26.0, 12.4, 3.1, 2.8), I(21.4, 4.8, 3.1, 2.7), I(12.4, 1.8, 3.0, 2.5)];
  var STEPS = [[13.1, 14.3, 1], [14.7, 15.5, 1], [21.9, 16.2, 2], [23.4, 14.9, 2], [25.4, 9.0, 3], [24.2, 7.3, 3], [17.8, 4.2, 4], [16.0, 3.0, 4]];
  STEPS.forEach(function (s) { ISL.push(I(s[0], s[1], 0.78, 0.7, 2)); });
  var ROAD = [[7.4, 15.2], [10.4, 14.0], [13.1, 14.3], [18.0, 17.2]];
  var L = { tower: [2.6, 6.8], perches: [[16.8, 16.0], [24.4, 11.0], [19.8, 3.4], [10.8, 0.5]], kite: [4.0, 15.6], mizzle: [8.9, 14.3], mouse: [[5.6, 16.4], [7.4, 16.6], [10.2, 15.2]], cock: [11.0, 9.4], pines: [[9.8, 7.8, 0], [20.6, 18.4, 1], [28.2, 12.2, 0], [23.2, 3.6, 1]], trout: [15.2, 20.4], small: [9.6, 13.4] };
  var WX = ['sun', 'rain', 'fog', 'wind'];
  function E() { return GW.East || { has: function () { return false; }, set: function () { return false; } }; }
  function has(k) { return E().has(k); }
  function clue(id) { try { if (GW.EastMystery) GW.EastMystery.clue(id); } catch (e) { /* optional */ } }
  function collect(id) { try { var sc = root.__gwScene; if (sc && sc.collectEgg) sc.collectEgg(id); } catch (e) { /* optional */ } }
  function dist(o, u, v) { var a = Math.abs(u - o.c[0]) / o.r[0], b = Math.abs(v - o.c[1]) / o.r[1], t = Math.atan2(v - o.c[1], u - o.c[0]); return Math.pow(Math.pow(a, o.p) + Math.pow(b, o.p), 1 / o.p) * (1 + 0.04 * Math.sin(t * 5 + o.c[0]) + 0.02 * Math.sin(t * 11)); }
  function onTop(u, v) { for (var i = 0; i < ISL.length; i++) if (dist(ISL[i], u, v) < 1) return i; return -1; }
  function open(n) { return n === 1 || has('p' + (n - 1)); }      // perch n (1-4) can be reached
  var GR = null, GS = 16, G0 = -6, GN = 42 * GS;
  function grid() { GR = { d: new Float32Array(GN * GN).fill(9), i: new Int8Array(GN * GN) }; ISL.forEach(function (o, i) { var a0 = Math.max(0, Math.floor((o.c[0] - o.r[0] * 1.8 - G0) * GS)), a1 = Math.min(GN - 1, Math.ceil((o.c[0] + o.r[0] * 1.8 - G0) * GS)), b0 = Math.max(0, Math.floor((o.c[1] - o.r[1] * 1.8 - G0) * GS)), b1 = Math.min(GN - 1, Math.ceil((o.c[1] + o.r[1] * 1.8 - G0) * GS)); for (var b = b0; b <= b1; b++) for (var a = a0; a <= a1; a++) { var d = dist(o, G0 + (a + 0.5) / GS, G0 + (b + 0.5) / GS), k = b * GN + a; if (d < GR.d[k]) { GR.d[k] = d; GR.i[k] = i; } } }); }
  function cell(u, v) { var a = Math.floor((u - G0) * GS), b = Math.floor((v - G0) * GS); return a < 0 || b < 0 || a >= GN || b >= GN ? -1 : b * GN + a; }
  function gd(u, v) { var c = cell(u, v); return c < 0 ? 9 : GR.d[c]; }

  var HS = GW.HighSteps = RT.kit({
    name: 'HighSteps', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'hs', amb: 'north', snow: 1.2, rumour: 'east-keeper',
    BOUNDS: { x: OX - 720, y: -420, w: 1760, h: 1320 },
    title: 'The High Steps', role: 'The Sunrise Isles', blurb: 'Above the clouds. Everything up here was built by somebody much bigger than you.',
    start: { sky: [9.4, 13.4], sea: [9.4, 13.4], east: [9.4, 13.4], west: [9.4, 13.4] }, tints: { winter: 0xe4ecf8, autumn: 0xffe4b8 },
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function () { root.setTimeout(function () { if (HS.active() && has('flown')) collect('first-flight'); }, 1600); }, onLeave: function () { }
  });
  HS.layout = L; HS.open = open; HS.inWater = function (u, v) { return onTop(u, v) < 0; };
  HS.inHouse = function (gx, gy, p) { return Math.hypot(gx - L.tower[0] - 2.5, gy - L.tower[1] - 2.5) < 2.6 + (p || 0); };
  HS.where = function (t) { return win(tm(t), 0.30, 0.56) ? 'out' : 'high-corner'; };

  // ------------------------------------------------------------------ the weather, up here and at home
  var W = HS.W = { kind: 'calm', sent: null, until: 0, days: 0 }, DAY = 120000;
  HS.weather = function () { return W.kind; };
  HS.festival = function () { try { return !!(GW.Festival && GW.Festival.running && GW.Festival.running()); } catch (e) { return false; } };
  HS.setWeather = function (k) {
    if (WX.indexOf(k) < 0) return 'no'; W.kind = k; var send = { sun: 'clear', rain: 'rain', fog: 'fog' }[k], F = GW.Weather; if (!send || !F || !F.force) return 'here';
    if (HS.festival()) return 'festival'; F.force(send); W.sent = send; W.until = Date.now() + DAY; if (k === 'rain') { E().set('rained'); collect('rain-at-home'); } return 'sent';
  };
  HS.release = function () { var F = GW.Weather; try { if (W.sent && F && F.state && F.state().forced === W.sent) F.force(null); } catch (e) { /* optional */ } W.sent = null; };
  HS.watch = function () { if (W.sent && Date.now() > W.until && !HS.festival()) HS.release(); };
  if (typeof setInterval === 'function') setInterval(HS.watch, 1000);

  // ------------------------------------------------------------------ Mizzle has been saving this up
  var TALES = [
    '"Oh! OH. A person! Hello! I\'m Mizzle, I keep the weather. Sorry, I\'ve not said that out loud in a while. I\'m Mizzle! I keep the WEATHER!"',
    '"Forty years up here. I send the weather down, and off it goes, and nobody ever writes. Do you get it? Is it all right? Is it too much?"',
    '"You can work the engine! Four levers. Sun, rain, fog, wind. It goes a long way down, mind. Right over that little place with the castle."',
    '"The big folk built it. I never met them. I answered an advertisement. It said MUST LIKE CLOUDS, and in very small letters, FOREVER."',
    '"They left me a note about the oiling. Beautiful talon-writing. It says to oil it on Tuesdays, and that they are very grateful, and that they will not be long."',
    '"The perches? They only talk in the right weather. It\'s all in the pictures by the door. Sun, rain, fog, wind. Nobody looks at the pictures."',
    '"I did one thunderstorm in the wrong place, in my second year. Somebody\'s hat, a cow, a wedding. I think about it every single day."',
    '"I\'ve never told anybody this. In the first week, I was so lonely that I made one small cloud in the shape of a friend. It lasted until lunch. It was a very good morning."',
    '"And that\'s... that\'s all of it. Forty years. I thought there would be more." Mizzle blinks. "No, wait. There\'s this bit. The bit where you came."'
  ];
  var AFTER = ['"You\'re still here! Good. I\'ve thought of eleven more things. They\'re all about drizzle."', '"Tell me about the rain again. Did it land on anybody nice?"', '"Tuesday tomorrow. Oiling. You could come. You don\'t have to. You could, though."'];
  HS.taleN = 0;
  HS.tale = function () {
    E().set('mizzle'); if (has('end') && !HS.toldEnd) { HS.toldEnd = true; return 'Mizzle is holding a cup of tea in each wing. "They CAME! All of them! They said sorry, they meant to be a week. They said the oiling was PERFECT. They\'re coming back on Tuesday. To HELP." The second cup has been used.'; } var n = HS.taleN++; if (n === TALES.length - 1) collect('mizzle-tales');
    if (n < TALES.length) return TALES[n]; if (has('rained') && !HS.toldRain) { HS.toldRain = true; return '"It LANDED? On washing? And somebody noticed?" Mizzle has to sit down. "Forty years," says Mizzle. "Somebody NOTICED."'; } return AFTER[(n - TALES.length) % 3];
  };

  function ground(K, u, v, px, py) {
    var IA = K.IA, HA = GW.HighArt, h = IA.h2(px, py), f, c, k; if (!GR) { grid(); root.setTimeout(function () { GR = null; }, 0); }
    var d = gd(u, v), M = HA.MARB, R = HA.ROCK;
    if (d < 1) {
      var i = GR.i[cell(u, v)]; f = IA.fbm(u * 0.7 + 4, v * 0.7);
      if (i > 4) return [d > 0.88 ? M[4] : [M[3], M[4], M[2]][Math.floor(IA.fbm(u * 3, v * 3) * 2.9)], 1];                                       // a griffin step
      if (d > 0.95) return [h < 0.5 ? 0xdcecdc : 0xc4dcc8, 0]; var pd = i === 0 ? Math.min(K.segDist(u, v, ROAD), K.segDist(u, v, [[7.4, 15.2], [7.0, 13.4]]), K.segDist(u, v, [[10.4, 14.0], [10.8, 12.6]])) : 9;
      if (pd < 0.7 + (f - 0.5) * 0.2) { var su = u * 1.1, sv = v * 1.1, ed = (su % 1) < 0.06 || (sv % 1) < 0.06; return [ed ? M[1] : [M[3], M[4], M[2]][(Math.floor(su) * 3 + Math.floor(sv)) % 3], 1]; }   // very big paving
      if (IA.fbm(u * 0.8 + 20, v * 0.8) > 0.64) return [R[clamp(Math.round(2.6 + (IA.fbm(u * 3, v * 3) - 0.5) * 4), 1, 4)], 0];
      c = f > 0.58 ? [0xa8d0b0, 0xb0d8b8][(px + py) & 1] : f < 0.4 ? [0x74ac90, 0x7cb498][(px >> 1) & 1] : [0x8cc0a0, 0x94c8a8, 0x86ba9a][(Math.floor(u * 3) * 5 + Math.floor(v * 3) * 3) % 3]; if (h < 0.014) c = 0xffffff; else if (h > 0.988) c = 0xb0a0e8; return [c, 0];
    }
    for (k = 0.05; k < CLIFF; k += 0.09) {                       // bare rock, going down into the cloud
      if (gd(u - k, v - k) >= 1) continue; var q = u - v, st = IA.fbm(q * 3, k * 0.9), lit = gd(u - k + 0.25, v - k - 0.25) < gd(u - k - 0.25, v - k + 0.25) ? -0.8 : 0.6;
      c = R[clamp(Math.round(2.2 + lit + (st - 0.5) * 3 - ((k * 2.6) % 1 < 0.14 ? 1 : 0)), 0, 4)]; if (k < 0.16) c = 0x74ac90; var fade = clamp((k - CLIFF * 0.42 + (IA.fbm(q * 2, k) - 0.5) * 0.9) / (CLIFF * 0.5), 0, 1); return [IA.mix(c, 0xd6e0f2, fade), 2];
    }
    // the sea of cloud: heaps, lit from above
    f = IA.fbm(u * 0.34 + 3, v * 0.34 + 1); var f2 = IA.fbm(u * 0.34 + 3 - 0.16, v * 0.34 + 1 - 0.16), s = (f - f2) * 9 + (IA.fbm(u * 1.4, v * 1.4) - 0.5) * 0.7; c = s > 0.55 ? 0xf2f6fd : s > 0.15 ? 0xdfe8f6 : s > -0.25 ? 0xcbd8ee : s > -0.6 ? 0xb4c6e6 : 0x9cb2da; if (f < 0.38) c = IA.mix(c, 0x4a7cc4, clamp((0.38 - f) * 7, 0, 0.9)); return [c, 2];
  }

  var SHOWS = [
    { no: ['A standing stone with a wing carved on it in gold. It looks as if it ought to be throwing a shadow. There is a long line cut in the floor in front of it, waiting for one.'], yes: 'The sun is out. The shadow of the carved wing slides across the stone, along the line, all the way to the end, and points. And over the edge, the cloud rolls politely back off two enormous steps.' },
    { no: ['A smooth stone with a wandering groove in it. Bone dry. It looks like the map of a river that has not happened yet.'], yes: 'Rain drums on the stone and runs together into the groove, and the groove fills up and turns gold, end to end, and pours off the side in a thin bright line. Where it falls, the cloud lets go of two more steps.' },
    { no: ['A stone post with a small dark lamp in it, no bigger than an apple. You would never see it lit in this. You would need it to be a great deal gloomier.'], yes: 'In the fog you can see it at last: one small steady light, inside the rock. Then another, and another, set in the floor like stitches, going off into the white. There are steps under them.' },
    { no: ['A great stone gateway with five chimes hanging in it, each as long as your arm. Nothing up here is moving. They hang straight down, and wait.'], yes: 'The wind comes. All five chimes swing round and stay there, leaning, pointing like a hand. You look along them. Far away, on the highest peak of all, the cloud opens like a curtain, and there is a light. Gold. Then a door closes somewhere, and it goes out, and comes on again. As if somebody had walked past it.' }
  ];
  function perch(K, z, n) {                                     // n: 1-4
    var S = K.S, w = WX[n - 1], T = SHOWS[n - 1];
    if (n === 4 && has('gold') && GW.Aerie) {                      // v51: hold up the feather, and be fetched
      if (S.fetch) return; S.fetch = true; K.zsay(z, has('aerie') ? 'You hold up the gold feather. There is a rush of wings, almost at once. "I was passing," says Old Thane.' : 'You stand on the fourth perch, and hold up the gold feather as high as you can. For a moment, nothing. Then a shadow goes over you, and round, and something enormous lands behind you, very softly. Old Thane. He looks at the feather. He looks at the sky. He lowers one wing.');
      try { GW.Creatures.griffinHome(); var A = GW.AerieArt.griffin('thane', 'perch', 0), q = K.iso(L.perches[3][0] + 2.6, L.perches[3][1] + 2.4); S.thane = K.putAt('thane', A, q.x, q.y, K.depth(L.perches[3][0] + 2.6, L.perches[3][1] + 2.4)); } catch (e) { /* he still comes */ }
      root.setTimeout(function () { S.fetch = false; if (S.thane) { S.thane.setVisible(false); S.thane = null; } if (HS.active()) GW.Aerie.ride(true); }, has('aerie') ? 2600 : 6200); return;
    }
    if (!open(n)) { K.zsay(z, ['There is something out there in the cloud: a shape, very big and very still. No way to get to it that you can see.', 'Cloud. You put a foot out, and there is nothing under it. Something has to show you where the steps are.'][(S.noN = ((S.noN == null ? -1 : S.noN) + 1)) % 2]); return; }
    if (W.kind !== w) { K.zsay(z, has('p' + n) ? 'You know the way on from here already. It was very well shown.' : T.no[0]); return; }
    var first = E().set('p' + n); K.zsay(z, T.yes); if (!first) return; K.sfx('door'); if (n === 4) { E().set('gold'); K.egg('four-perches'); root.setTimeout(function () { if (HS.active()) RT.card('A gold light', 'On the highest peak of all. Somebody is home.'); }, 5200); }
  }

  function build(K) {
    var S = K.S, HA = GW.HighArt, WA = GW.WindArt, sc = S.scene, i, P0 = K.iso;
    // the Aerie, far off
    S.aerieKeys = [K.tex('hs-aerie0', HA.aerie(false).c), K.tex('hs-aerie1', HA.aerie(true).c)]; S.aerie = K.putAt('aerie-a', HA.aerie(false), OX + 700, 150, -1040); S.aerieGlow = K.glow(OX + 700, 150 - 344, 90, 90, '255,214,120');
    K.zone('aerie', OX + 700, -120, 260, 420, { label: 'The highest peak', pri: 2, act: function (z) { if (!has('gold')) { K.zsay(z, ['The highest mountain there is. Its top is always in cloud. Always. "I\'ve never seen it," says Mizzle, "and I MAKE the clouds."', 'It is a long way past the last perch. Whatever is up there would rather not say.'][(S.aeN = ((S.aeN == null ? -1 : S.aeN) + 1)) % 2]); return; } K.egg('gold-gap'); K.zsay(z, ['There: a gold light, at the very top. The feather in your pocket stands straight up. Not pulling, any more. Just standing, the way you do when you hear your name.', 'The great kite will not go that high. You tried. It got shy. "Nobody goes to the Aerie," says Mizzle. "You have to be FETCHED." The feather leans toward the fourth perch, meaningfully.'][(S.agN = ((S.agN == null ? -1 : S.agN) + 1)) % 2]); } });
    // the tower
    var T = HA.tower(), tp = P0(L.tower[0], L.tower[1]), dx = tp.x + T.door.dx * 2, dy = tp.y + T.door.dy * 2; K.put('tower', T, L.tower[0], L.tower[1], K.depth(L.tower[0] + 2.5, L.tower[1] + 2.5)); if (T.glow) { S.tGlow = K.putAt('tower-glow', { c: T.glow, ax: T.ax, ay: T.ay }, tp.x, tp.y, K.DEPTH.glow); S.tGlow.setBlendMode(K.BM('ADD')); }
    K.zone('big-door', dx - 14, dy - 86, 74, 106, { label: 'A very big front door', pri: 5, act: function (z) { K.sfx('door'); K.egg('very-big-door'); K.zsay(z, ['You stand on tiptoe and knock on the griffins\' front door, politely, three times. It makes a sound like a mountain clearing its throat. Nobody comes. But a much smaller voice, behind the much smaller door, says: "IT\'S OPEN! THE LITTLE ONE! THE LITTLE ONE\'S OPEN!"', 'A bronze door, as tall as a house. The knocker is a griffin. It has the expression of somebody trying not to laugh.'][(S.bdN = ((S.bdN == null ? -1 : S.bdN) + 1)) % 2]); } });
    K.zone('door-corner', dx + 22, dy - 20, 44, 50, { label: 'A small red door, in the big door', pri: 8, act: function (z) { K.goIn('high-corner', z, 'A small red door, exactly your size.'); } });
    K.zone('pictures', dx + 82, dy - 56, 64, 56, { label: 'Small pictures by the door', pri: 6, lines: ['Four little pictures, scratched beside the door. A sun, with one dot. Rain, with two. Fog, with three. Wind, with four. First, second, third, fourth.', 'Underneath, in talon-writing, very neat: "FOR VISITORS. TAKE YOUR TIME."'] });
    K.zone('tower', dx, dy - 260, 190, 200, { label: 'The broken tower', pri: 1, lines: ['A great white tower, with its top broken off. Not knocked off. Worn off, by hundreds of years of people landing on it.', 'The windows are as big as barn doors. Swallows go in one and out of the other, just because they can.'] });
    // the small steps, beside the big ones
    var sm = P0(L.small[0], L.small[1]); for (i = 0; i < 5; i++) K.reg(sc.add.image(sm.x - 16 + i * 14, sm.y + i * 9, K.tex('hs-small', (function () { var c = K.IA.cnv(12, 7); K.IA.R(c.g, 1, 1, 10, 3, 0xfaf8f2); K.IA.R(c.g, 1, 4, 10, 2, 0x8088a0); K.IA.outlinePx(c, 0x2b2140); return c.c; })())).setScale(2).setDepth(-400 + i));
    K.zone('small-steps', sm.x + 12, sm.y + 18, 84, 56, { label: 'Some very small steps', pri: 6, act: function (z) { clue('small-steps'); K.zsay(z, ['Beside each enormous griffin step is another: narrow, neat, and exactly the right height for you. They were cut with talons. It must have been fiddly. Somebody with feet like dinner plates sat here and carved stairs for somebody with feet like yours.', 'There is even a handrail. It is slightly too low, as if they had guessed from memory.'][(S.smN = ((S.smN == null ? -1 : S.smN) + 1)) % 2]); } });
    // the perches
    S.perch = [0, 1, 2, 3].map(function (n) { var at = L.perches[n], A0 = HA.perch(n, false), A1 = HA.perch(n, true), q = P0(at[0] + 1.7, at[1] + 1.35), im = K.put('perch' + n + '-a', A0, at[0], at[1], K.depth(at[0] + 1.7, at[1] + 1.35)); K.zone('perch' + (n + 1), q.x, q.y - 40, 116, 92, { label: ['The first perch', 'The second perch', 'The third perch', 'The fourth perch'][n], pri: 5, act: function (z) { perch(K, z, n + 1); } }); return { im: im, keys: [K.tex('hs-perch' + n + '0', A0.c), K.tex('hs-perch' + n + '1', A1.c)], gl: K.glow(q.x, q.y - 40, 170, 120, ['255,220,130', '255,214,120', '255,230,160', '180,240,230'][n]) }; });
    // the cloud over the steps you have not been shown yet
    S.veils = []; STEPS.forEach(function (s, j) { if (s[2] < 2) return; var q = P0(s[0], s[1]); for (var m = 0; m < 2; m++) { var im = K.putAt('veil' + (m + j) % 3, WA.cloud((m + j) % 3), q.x + (m ? 26 : -22), q.y + 26 - m * 26, K.depth(s[0], s[1]) + 60 + m); S.veils.push({ im: im, n: s[2], x: im.x, a: 1, d: m ? 1 : -1 }); } });
    [1, 2, 3].forEach(function (n) { var o = ISL[n + 1], q = P0(o.c[0], o.c[1]); for (var m = 0; m < 5; m++) { var im = K.putAt('veil' + m % 3, WA.cloud(m % 3), q.x - 90 + m * 45, q.y + 30 - (m % 3) * 44, K.depth(o.c[0], o.c[1]) + 80 + m); S.veils.push({ im: im, n: n + 1, x: im.x, a: 1, d: m < 2 ? -1 : 1, thin: true }); } });
    // cloud going by, below and between
    S.clouds = [0, 1, 2, 3, 4, 5, 6].map(function (j) { return { im: K.putAt('cloud' + j % 3, WA.cloud(j % 3), OX, 0, j < 5 ? -420 : K.DEPTH.shadow + 700000), y: [90, 330, 620, 760, 540, 120, 700][j], sp: 0.010 + 0.004 * (j % 3), j: j }; });
    // the great kite, waiting
    S.kite = K.reg(sc.add.image(0, 0, K.tex('hs-kite-none', WA.cloud(0).c)).setScale(2)); var kq = P0(L.kite[0], L.kite[1]); S.kiteAt = kq;
    K.zone('great-kite', kq.x, kq.y - 120, 130, 170, { label: 'The great kite \u00b7 fly on', pri: 7, act: function (z) { K.zsay(z, 'The great kite leans on the air, and waits for you. Where to?'); if (!GW.Sail || !GW.Sail.choose()) K.home(); } });
    // creatures
    S.trout = K.creature('trout', { frames: { idle: [HA.trout(0), HA.trout(1)] } }, L.trout[0], L.trout[1]); var tq = P0(L.trout[0], L.trout[1]); S.trAt = tq; S.trT = 0;
    K.zone('trout', tq.x, tq.y - 30, 150, 100, { label: 'Something in the cloud', pri: 6, act: function (z) { S.trN = (S.trN || 0) + 1; K.sight('cloud-trout'); if (S.trT > 1600) S.trT = 0; if (S.trN < 3) { K.zsay(z, ['A fish jumps out of the cloud, looks at you, and goes back in. There is no splash. There is a sort of "fff".', 'You nearly had it. It was mostly cloud. Your sleeve is damp.'][S.trN - 1]); return; } K.egg('cloud-trout'); K.zsay(z, 'You hold out both hands and wait. The cloud trout jumps, and lands in them: cool, and light as breath, and mostly not there. It looks at you. You look at it. You put it back.'); } });
    var ck = P0(L.cock[0], L.cock[1]); S.cock = K.creature('cock', { frames: { idle: [HA.cock(0), HA.cock(1)] } }, L.cock[0], L.cock[1]); K.zone('cock', ck.x, ck.y - 30, 56, 66, { label: 'A weathercock', pri: 7, act: function (z) { K.sight('weathercock'); K.zsay(z, ['A weathercock. A real one, with feathers. It turns, slowly and deliberately, until it is pointing the wrong way, and then looks at you to see what you are going to do about it.', '"It has been wrong every day for forty years," says a note on the post. "Which is very useful, once you know."'][(S.ckN = ((S.ckN == null ? -1 : S.ckN) + 1)) % 2]); } });
    S.mouse = K.creature('mouse', { frames: { idle: [HA.mouse(0), HA.mouse(1)], bang: [HA.mouse(0, true)] } }, L.mouse[0][0], L.mouse[0][1]); S.mouse.zh = 14;
    S.mouse.zone = K.zone('mouse', 0, 0, 50, 40, { label: 'A very small mouse', pri: 9, act: function (z) { K.sight('thunder-mouse'); S.bang = 1500; K.sfx('door'); K.zsay(z, 'You say hello. The mouse jumps, and there is a CLAP OF THUNDER that rolls round all the mountains and comes back twice. "Sorry," whispers the mouse. "Sorry. Sorry, everyone."'); } });
    // Mizzle
    S.miz = K.creature('mizzle', HA.mizzle(), L.mizzle[0], L.mizzle[1]); S.miz.zh = 38; K.place(S.miz, L.mizzle[0], L.mizzle[1]); var mz = P0(L.mizzle[0], L.mizzle[1]);
    S.miz.zone = K.zone('mizzle', mz.x, mz.y - 38, 54, 68, { label: 'Somebody round, in a scarf', pri: 9, act: function (z) { S.talk = 3200; K.zsay(z, HS.tale()); K.info('mizzle', HA.NAME, HA.ROLE, 'Saying hello to everything'); } });
    // weather, up here: rain, wind and fog
    var rk = K.IA.cnv(1, 9); K.IA.R(rk.g, 0, 0, 1, 9, 0xbcd8f4); var wk = K.IA.cnv(40, 1); K.IA.R(wk.g, 0, 0, 40, 1, 0xffffff); S.drops = []; for (i = 0; i < 110; i++) S.drops.push(K.reg(sc.add.image(0, 0, K.tex('hs-drop', rk.c)).setScale(2).setDepth(K.DEPTH.glow - 6).setAlpha(0))); S.gusts = []; for (i = 0; i < 16; i++) S.gusts.push(K.reg(sc.add.image(0, 0, K.tex('hs-gust', wk.c)).setScale(2).setDepth(K.DEPTH.glow - 5).setAlpha(0)));
    L.pines.forEach(function (p) { S.leafy.push(K.put('pine' + p[2], WA.pine(p[2]), p[0], p[1])); });
    for (i = 0; i < 80; i++) { var gx = K.IA.h2(i, 71) * 30, gy = K.IA.h2(i, 73) * 22, on = onTop(gx, gy); if (on < 0 || on > 4 || dist(ISL[on], gx, gy) > 0.9 || HS.inHouse(gx, gy, 0.4) || K.segDist(gx, gy, ROAD) < 0.9 || (on > 0 && Math.hypot(gx - L.perches[on - 1][0] - 1.7, gy - L.perches[on - 1][1] - 1.35) < 1.9)) continue; S.leafy.push(K.put('tuft' + i % 3, WA.tuft(i % 3), gx, gy)); }
  }

  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), B = K.BOUNDS, w = W.kind, i, sp = w === 'wind' ? 5 : 1;
    S.aerie.setTexture(S.aerieKeys[has('gold') ? 1 : 0]); S.aerieGlow.setAlpha(has('gold') ? 0.7 + 0.25 * Math.sin(time * 0.002) : 0); if (S.tGlow) S.tGlow.setAlpha(Math.max(S.night, S.dusk) * 0.6);
    S.perch.forEach(function (p, n) { var on = open(n + 1) && WX[n] === w; p.im.setTexture(p.keys[on ? 1 : 0]); p.gl.setAlpha(on ? 0.35 + 0.12 * Math.sin(time * 0.003) : 0); });
    S.veils.forEach(function (v, j) { var on = !open(v.n); v.a = clamp(v.a + (on ? dt : -dt) / 1600, 0, 1); v.im.setAlpha(v.a * (v.thin ? 0.62 : 0.97)).setPosition(v.x + v.d * (1 - v.a) * 150 + Math.sin(time * 0.0004 + j) * 6, v.im.y); });
    S.cx = (S.cx || 0) + dt * sp; S.clouds.forEach(function (c) { var x = (S.cx * c.sp * 2 + c.j * 290) % (B.w + 400); c.im.setPosition(B.x - 200 + x, c.y).setAlpha(c.j < 5 ? 0.85 : 0.34); });
    var G = GW.GreatKite; if (G && GW.Kite) { var f = Math.floor(time / (w === 'wind' ? 180 : 380)) % 3, k = 'hs-gk-' + G.key(f), A = G.art(f); K.tex(k, A.c); var m = Math.sin(time * 0.001); S.kite.setTexture(k).setOrigin(A.ax / A.c.width, A.ay / A.c.height).setPosition(S.kiteAt.x + m * 6, S.kiteAt.y - 168 + Math.sin(time * 0.0014) * 6).setAngle(m * 3).setDepth(K.depth(L.kite[0], L.kite[1])); }
    S.trT += dt * (w === 'wind' ? 1.4 : 1); var jt = S.trT % 5200, j2 = clamp(jt / 1500, 0, 1), jx = S.trAt.x - 50 + j2 * 100; S.trout.img.setVisible(jt < 1500).setPosition(jx, S.trAt.y - Math.sin(j2 * 3.14) * 70).setAngle(-35 + j2 * 70).setTexture(S.trout.keys.idle[Math.floor(time / 120) % 2]).setDepth(K.depth(L.trout[0], L.trout[1])).setAlpha(0.9);
    S.cock.img.setTexture(S.cock.keys.idle[Math.floor(time / 900) % 4 === 0 ? 1 : 0]).setFlipX(Math.floor(time / 5200) % 2 === 1);
    if (S.bang > 0) S.bang -= dt; else K.walkBetween(S.mouse, L.mouse, dt, 0.0016, 2200); K.place(S.mouse, S.mouse.gx, S.mouse.gy); S.mouse.img.setTexture(S.bang > 700 ? S.mouse.keys.bang[0] : S.mouse.keys.idle[Math.floor(time / 140) % 2]);
    var on = HS.where(t) === 'out', M = S.miz; if (S.talk > 0) S.talk -= dt; M.img.setVisible(on).setTexture(S.talk > 0 ? M.keys.talk[Math.floor(time / 260) % 2] : Math.floor(time / 2300) % 4 === 3 ? M.keys.idle[2] : M.keys.idle[Math.floor(time / 900) % 2]); M.zone.off = !on;
    S.drops.forEach(function (o, j) { if (w !== 'rain') { o.setAlpha(0); return; } var y = (time * 0.75 + j * 97) % (B.h + 60); o.setPosition(B.x + (j * 163.7) % B.w - y * 0.12, B.y + y).setAlpha(0.6).setAngle(8); });
    S.gusts.forEach(function (o, j) { if (w !== 'wind') { o.setAlpha(0); return; } var q = ((time * 0.00055 + j * 0.171) % 1); o.setPosition(B.x + q * B.w, B.y + 120 + (j * 211) % (B.h - 240) + Math.sin(q * 9 + j) * 18).setAlpha(0.75 * Math.sin(q * 3.14)); });
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), w = W.kind, am = win(t, 0.20, 0.34), pm = win(t, 0.66, 0.80);
    if (w === 'fog') { S.wash.setTint(S.night > 0.35 ? 0x3a4468 : 0xe8eef6).setAlpha(0.56).setBlendMode(0); return; }
    if (S.night > 0.35) S.wash.setTint(0x141c50).setAlpha(0.46 * S.night).setBlendMode(0); else if (w === 'rain') S.wash.setTint(0x4a5a7a).setAlpha(0.26).setBlendMode(0); else if (am) S.wash.setTint(0xffc0a0).setAlpha(0.16).setBlendMode(0); else if (pm) S.wash.setTint(0xf08a80).setAlpha(0.18).setBlendMode(0); else S.wash.setTint(w === 'sun' ? 0xffe8a0 : 0x9ab8e0).setAlpha(w === 'sun' ? 0.12 : 0.07).setBlendMode(0);
  }
  function list(K) { return HS.where(tm(K.S.t)) === 'out' ? [{ id: 'mizzle', name: GW.HighArt.NAME, role: GW.HighArt.ROLE, activity: 'Saying hello to everything' }] : []; }
})();
