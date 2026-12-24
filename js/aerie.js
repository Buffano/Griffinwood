/* Griffinwood Village - js/aerie.js  (v51)  The Sunrise Isles, 4: the Aerie, where the griffins live (finale)
 * "You have to be fetched": hold up the gold feather on the fourth perch of the High Steps (js/highsteps.js) and Old Thane comes for you
 * (GW.Aerie.ride(up); flag 'aerie'; egg fetched). A terrace on the highest peak: the Hall of the Rota, Crumpet's kitchen, the nursery, and
 * Brisk's beans. Everything is griffin-sized, with a small one beside it for you.
 * The rota says THANE because he has been hiding the other name tiles. Find four: t-aurelia (under Thane; tap him three times, egg
 * under-thane), t-brisk (in the beans), t-maud (a cushion in the hall), t-crumpet (in the pie; egg pie-tile). Hang them in the hall (flag
 * 'rota', egg the-rota). Clues: spring-morning, aurelias-list (egg safe-safe-safe), kept-chair. With all twelve clues and the rota mended,
 * sit in the small chair: the ending (js/interior-aerie.js; flag 'end', egg small-chair). What changes after it is in js/aerie-home.js.
 * Who is where: GW.AerieHome.where(id, t). Creatures (Bestiary 'east'): sun-finch, bean-snail, pie-magpie.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm, clamp = U.clamp;
  var COLS = 30, ROWS = 22, OX = 188000, CLIFF = 3.0;
  var ISL = [{ c: [12.6, 12.0], r: [9.4, 7.6], p: 2.8 }, { c: [25.8, 5.4], r: [3.4, 3.0], p: 2.2 }, { c: [22.3, 8.3], r: [0.95, 0.85], p: 2 }];
  var ROAD = [[7.0, 17.0], [12.0, 14.6], [17.0, 14.0], [20.6, 9.6], [22.3, 8.3], [24.6, 6.4]];
  var PATHS = [ROAD, [[12.0, 14.6], [11.4, 11.6]], [[17.0, 14.0], [19.4, 13.6]], [[7.0, 15.4], [6.2, 14.0]]];
  var L = { hall: [7.8, 5.8], kitchen: [17.8, 10.6], nursery: [3.8, 10.4], fire: [13.4, 12.6], thane: [14.8, 17.2], maud: [9.7, 10.5], aurelia: [11.3, 14.8], crumpet: [18.4, 16.2], brisk: [25.3, 7.1], small: [[8.0, 15.4], [10.2, 17.5], [9.2, 16.2]], beans: [25.4, 4.0], arch: [5.6, 17.4], lamps: [[9.0, 13.2], [12.4, 18.6], [20.6, 15.2], [15.2, 9.9]], pots: [[7.2, 9.6, 0], [16.2, 9.6, 1], [13.4, 19.2, 2], [3.4, 14.8, 1], [27.8, 4.0, 0]], finch: [9.0, 18.6], snail: [24.4, 6.8], magpie: [17.0, 14.0] };
  function E() { return GW.East || { has: function () { return false; }, set: function () { return false; } }; }
  function has(k) { return E().has(k); }
  function clue(id) { try { if (GW.EastMystery) GW.EastMystery.clue(id); } catch (e) { /* optional */ } }
  function H() { return GW.AerieHome; }
  function dist(o, u, v) { var a = Math.abs(u - o.c[0]) / o.r[0], b = Math.abs(v - o.c[1]) / o.r[1], t = Math.atan2(v - o.c[1], u - o.c[0]); return Math.pow(Math.pow(a, o.p) + Math.pow(b, o.p), 1 / o.p) * (1 + 0.025 * Math.sin(t * 5 + o.c[0]) + 0.015 * Math.sin(t * 11)); }
  function onTop(u, v) { for (var i = 0; i < 3; i++) if (dist(ISL[i], u, v) < 1) return i; return -1; }
  function inHouse(gx, gy, p) { p = p || 0; return ['hall', 'kitchen', 'nursery'].some(function (k) { var h = L[k], s = GW.AerieArt.HOUSES[k]; return gx > h[0] - 0.2 - p && gx < h[0] + s.w + 0.2 + p && gy > h[1] - 0.2 - p && gy < h[1] + s.d + 0.2 + p; }); }
  var GR = null, GS = 16, G0 = -6, GN = 42 * GS;
  function grid() { GR = { d: new Float32Array(GN * GN).fill(9), i: new Int8Array(GN * GN) }; for (var b = 0; b < GN; b++) for (var a = 0; a < GN; a++) { var u = G0 + (a + 0.5) / GS, v = G0 + (b + 0.5) / GS; for (var i = 0; i < 3; i++) { var o = ISL[i]; if (Math.abs(u - o.c[0]) > o.r[0] * 1.5 || Math.abs(v - o.c[1]) > o.r[1] * 1.5) continue; var d = dist(o, u, v); if (d < GR.d[b * GN + a]) { GR.d[b * GN + a] = d; GR.i[b * GN + a] = i; } } } }
  function gd(u, v) { var a = Math.floor((u - G0) * GS), b = Math.floor((v - G0) * GS); return a < 0 || b < 0 || a >= GN || b >= GN ? 9 : GR.d[b * GN + a]; }

  var AE = GW.Aerie = RT.kit({
    name: 'Aerie', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'ae', amb: 'north', snow: 1.0, rumour: 'east-feather',
    BOUNDS: { x: OX - 760, y: -380, w: 1840, h: 1340 },
    title: 'The Aerie', role: 'The Sunrise Isles', blurb: 'The highest place there is. Gold roofs, warm lamps, and griffins, pretending they were not all at the window.',
    start: { sky: [12.0, 15.4], sea: [12.0, 15.4], east: [12.0, 15.4], west: [12.0, 15.4] }, tints: { winter: 0xeceaf6, autumn: 0xffe0a8 },
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { },
    onEnter: function () { try { if (GW.Creatures.griffinHome) GW.Creatures.griffinHome(); } catch (e) { /* optional */ } E().set('aerie'); root.setTimeout(function () { var sc = root.__gwScene; if (AE.active() && sc && sc.collectEgg) sc.collectEgg('fetched'); }, 1600); }, onLeave: function () { }
  });
  AE.layout = L; AE.inHouse = inHouse; AE.inWater = function (u, v) { return onTop(u, v) < 0; };
  AE.TILES = ['maud', 'aurelia', 'crumpet', 'brisk'];
  AE.tiles = function () { return AE.TILES.filter(function (k) { return has('t-' + k); }).length; };

  // ------------------------------------------------------------------ the ride: you, on Old Thane, going up (or down)
  AE.busy = false;
  AE.ride = function (up, to) {
    to = to || (up ? 'Aerie' : 'HighSteps'); if (AE.busy || typeof document === 'undefined' || !document.body) return false; AE.busy = true; try { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('door'); } catch (e) { /* quiet */ }
    var ms = 4600, d = document.createElement('div'); d.id = 'gw-ride'; d.style.cssText = 'position:fixed;inset:0;z-index:9100;opacity:0;transition:opacity .4s;overflow:hidden;font-family:Georgia,serif;text-align:center;background:linear-gradient(' + (up ? '#4a6ac0,#f0b890 70%,#fff0d0' : '#8a5a9a,#f09a70 62%,#ffe0a8') + ')';
    var c = document.createElement('canvas'); c.width = 130; c.height = 100; c.style.cssText = 'position:absolute;left:50%;top:' + (up ? '78%' : '22%') + ';width:325px;height:250px;margin:-125px 0 0 -162px;image-rendering:pixelated;transition:top ' + ms / 1000 + 's cubic-bezier(.3,.6,.5,1);transform:scaleX(1)'; d.appendChild(c);
    var frame = 0, F = []; try { F = [0, 1, 2, 3].map(function (f) { return GW.AerieArt.griffin('thane', 'fly', f); }); } catch (e) { /* no picture, still a ride */ }
    var puffs = []; for (var i = 0; i < 9; i++) puffs.push([(i * 47) % 130, (i * 31) % 100, 8 + (i * 5) % 9]);
    function draw() { var g = c.getContext('2d'); g.clearRect(0, 0, 130, 100); g.fillStyle = 'rgba(255,255,255,.75)'; puffs.forEach(function (p) { p[0] -= 5; p[1] += up ? 3 : -2; if (p[0] < -20) p[0] = 140; if (p[1] > 104) p[1] = -4; if (p[1] < -4) p[1] = 104; g.fillRect(Math.round(p[0]), Math.round(p[1]), p[2] * 2, 3); g.fillRect(Math.round(p[0]) + 3, Math.round(p[1]) - 2, p[2], 2); }); if (F.length) g.drawImage(F[frame % 4].c, 15, 18); function R(x, y, w, h, k) { g.fillStyle = k; g.fillRect(x, y, w, h); } var y = 37; R(62, y - 14, 13, 13, '#2b2140'); R(63, y - 13, 11, 11, '#f6d0a8'); R(63, y - 14, 11, 4, '#8a5a30'); R(68, y - 8, 2, 2, '#2b2140'); R(72, y - 8, 2, 2, '#2b2140'); R(70, y - 5, 3, 1, '#a83a44'); R(61, y - 2, 14, 12, '#2b2140'); R(62, y - 1, 12, 10, '#d8503a'); R(74, y + 1, 7, 3, '#d8503a'); R(63, y + 9, 5, 7, '#4a5a9a'); frame++; }
    draw(); var iv = setInterval(draw, 130), t = document.createElement('div'); t.style.cssText = 'position:absolute;left:0;right:0;top:' + (up ? '10%' : '72%') + ';padding:0 24px;color:#fff;text-shadow:0 2px 6px rgba(60,20,60,.9)'; var a = document.createElement('div'); a.style.cssText = 'font-size:26px'; a.textContent = up ? 'Fetched' : to === 'home' ? 'Home, at sunset' : 'Down again'; var q = document.createElement('div'); q.style.cssText = 'font-size:17px;font-style:italic;margin-top:8px'; q.textContent = up ? '"It is no trouble," says Old Thane. "I was passing." He was not passing. Nobody has ever passed here.' : to === 'home' ? 'He knows the way with his eyes shut. He has done it every day for longer than there has been a statue.' : '"Mind the draught," says Old Thane.'; t.appendChild(a); t.appendChild(q); d.appendChild(t);
    document.body.appendChild(d); setTimeout(function () { d.style.opacity = '1'; c.style.top = up ? '46%' : '40%'; }, 20);
    setTimeout(function () { try { if (GW.Interior.isOpen()) GW.Interior.close(); } catch (e) { /* closed */ } try { if (GW.LazyIsles) GW.LazyIsles.ensure('road'); } catch (e) { /* built */ } try { var cur = GW.Sail.current(); if (cur) GW[cur].leave({ fade: false }); if (to !== 'home') GW[to].enter({ from: 'sky', fade: false }); } catch (e) { if (root.console) console.warn('Aerie:', e.message); } }, 1000);
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { clearInterval(iv); if (d.parentNode) d.parentNode.removeChild(d); AE.busy = false; }, 450); }, ms); return true;
  };

  // ------------------------------------------------------------------ what they say (on the map and in the rooms: the same words, the same count)
  var N = {};
  var LIST = ['Aurelia has a long roll of paper, soft with age. "The founders, dear. Every family that came up into the light that spring. I ticked them off, one by one, once they were settled. Bakers: safe. Millers: safe."', '"The ones with the goats: safe. The goats: also safe." Her claw goes slowly down the page. It is a very long list. Every single name on it has a tick.', 'The last line. "And the little girl who waved," says Aurelia. "Safe. Safe. Safe." She rolls it up. "I ticked her three times. I liked her."', '"I still read it to myself, some nights. It is a very good story. Nothing happens to anybody."'];
  AE.say = function (id) {
    var n = N[id] = (N[id] == null ? -1 : N[id]) + 1, sc = root.__gwScene, end = has('end'), T;
    if (id === 'aurelia') { if (n >= 2) { clue('aurelias-list'); if (sc && sc.collectEgg) sc.collectEgg('safe-safe-safe'); } return LIST[n < 3 ? n : 3 - (n % 2 ? 0 : 1)]; }
    T = {
      maud: end ? ['"Everybody gets a turn. EVERYBODY. I have made a chart, and a spare chart."', '"He turned up on a Thursday. I said, Thane, it is Thursday. He said, is it? He knows perfectly well it is Thursday."'] : has('rota') ? ['"Four tiles. FOUR. After all these years." She has to sit down. "I have been blaming the wind."', '"Go and sit down, dear. By the fire. The small chair. It has been waiting longer than I have."'] : ['"I am Maud. I keep the rota. It says who watches over Griffinwood. It says Thane. It has said Thane for as long as I can remember, and I have an EXCELLENT memory."', '"There used to be other names. Little gold tiles. They have... gone missing. Four of them. Mine as well! It is very odd that nobody ever sees it happen, except Thane."'],
      crumpet: ['"You\'re from GRIFFINWOOD? Where the BAKERY is?" He has to hold on to something. "I smelled it once. On a west wind. Cinnamon. I have never been the same."', end ? '"My turn is Wednesday. I am going to land on that statue, and I am going to breathe IN."' : '"I made a pie. It\'s in the kitchen. It is for sharing. Mind the middle, there was a clonk."'],
      brisk: ['"Stay off the beans." He looks at you a bit longer. "You can look at the beans."', has('t-brisk') ? '"In my BEANS. He hid it in my BEANS."' : '"Something shiny in the third row. I thought it was a new kind of bean. I have been watering it."'],
      small: ['"Are you a PERSON? Have you got a HOUSE? Has it got STAIRS?" He is bouncing. "I\'m called Small Thane, after Thane. He says he doesn\'t mind. He went a funny colour."', '"I\'ve packed! I\'ve been packed for AGES! I\'m going to live in a castle. I haven\'t asked yet. Don\'t say."', '"Watch this. Watch. Watch this. Are you watching?" He jumps, flaps very hard, and lands exactly where he started. "Did you SEE?"']
    }[id]; return T[n % T.length];
  };
  AE.thane = function () {                                       // three goes at getting him to stand up
    var n = N.thane = (N.thane == null ? -1 : N.thane) + 1, sc = root.__gwScene;
    if (!has('t-aurelia')) { if (n < 2) return ['Old Thane looks at the horizon. "I happened to be going that way," he says. "I did not DROP a feather. Feathers fall. It is a thing they do." You ask if he would mind standing up a moment. He would.', 'You ask again. "I am comfortable," says Old Thane. There is a small clink. "That was my knee," he says.'][n]; E().set('t-aurelia'); if (sc && sc.collectEgg) sc.collectEgg('under-thane'); return '"Oh, very WELL." He stands up. Under him, quite warm, is a small gold tile: AURELIA. He looks at it as if it had followed him home. "I like it there," he says, at last, very quietly. "They wave."'; }
    return has('end') ? ['"Tuesdays," says Old Thane. "I have Tuesdays." He thinks about it. "What if it FEELS like a Tuesday?"', '"I told them you would come. I said, give it a day or two. It was a little longer. I was not worried."'][n % 2] : ['"They wave," says Old Thane. "Every day. Even the baker, with both hands full. You would not have shared it either."', '"The others will only LAND on it," he says. "The statue. They won\'t do it properly. There is a way of looking noble. It takes years."'][n % 2];
  };

  function ground(K, u, v, px, py) {
    var IA = K.IA, M = GW.AerieArt.MARB, G = GW.AerieArt.GOLD, h = IA.h2(px, py), f, c, k; if (!GR) { grid(); root.setTimeout(function () { GR = null; }, 0); } var d = gd(u, v);
    if (d < 1) {
      if (d > 0.975) return [G[h < 0.5 ? 2 : 3], 1]; if (d > 0.93) return [M[h < 0.1 ? 2 : 4], 1]; var garden = u > 22.9 && v < 9, pd = 9; PATHS.forEach(function (p) { pd = Math.min(pd, K.segDist(u, v, p)); }); f = IA.fbm(u * 0.7 + 4, v * 0.7);
      var lawn = garden ? pd > 0.6 : (Math.pow((u - 12.6) / 9.4, 2) + Math.pow((v - 12) / 7.6, 2) > 0.5 && pd > 0.8 && f > 0.42);
      if (lawn) { c = f > 0.6 ? 0x9cd488 : f > 0.5 ? 0x88c47c : 0x78b672; if (h < 0.02) c = 0xfff0c0; else if (h > 0.985) c = 0xf4a0b8; return [c, 0]; }
      var su = u * 0.9, sv = v * 0.9, ed = ((su % 1) + 1) % 1 < 0.05 || ((sv % 1) + 1) % 1 < 0.05, r = Math.hypot(u - L.fire[0], v - L.fire[1]); if (Math.abs(r - 2.3) < 0.1 || Math.abs(r - 1.9) < 0.05) return [G[2], 1];
      return [ed ? M[1] : h < 0.05 ? M[2] : [M[3], 0xeedfc6, 0xfaf2e2][Math.abs(Math.floor(su) * 3 + Math.floor(sv) * 5) % 3], 1];
    }
    for (k = 0.05; k < CLIFF; k += 0.09) { if (gd(u - k, v - k) >= 1) continue; var q = u - v, lit = gd(u - k + 0.25, v - k - 0.25) < gd(u - k - 0.25, v - k + 0.25) ? -1 : 0; if (k < 0.2) return [G[lit ? 1 : 2], 2]; if (k < 1.0) { var ar = ((q * 1.4) % 1 + 1) % 1; if (ar > 0.24 && ar < 0.76 && k > 0.42 - Math.sin((ar - 0.24) / 0.52 * 3.14) * 0.14) return [M[lit ? 0 : 1], 2]; return [M[clamp(3 + lit, 0, 4)], 2]; } var st = IA.fbm(q * 3, k * 0.9), RC = GW.HighArt.ROCK; c = IA.mix(RC[clamp(Math.round(2.6 + lit + (st - 0.5) * 3), 0, 4)], 0xf0c8b0, 0.22); return [IA.mix(c, 0xf6e4e4, clamp((k - 1.5 + (IA.fbm(q * 2, k) - 0.5) * 0.9) / 1.4, 0, 1)), 2]; }
    f = IA.fbm(u * 0.34 + 9, v * 0.34 + 4); var f2 = IA.fbm(u * 0.34 + 9 - 0.16, v * 0.34 + 4 - 0.16), s = (f - f2) * 9 + (IA.fbm(u * 1.4, v * 1.4) - 0.5) * 0.7; c = s > 0.55 ? 0xf6e4e4 : s > 0.15 ? 0xecd6de : s > -0.25 ? 0xdfc8d8 : s > -0.6 ? 0xd0b9d2 : 0xc0aacc; if (f < 0.38) c = IA.mix(c, 0x8a9ad4, clamp((0.38 - f) * 6, 0, 0.75)); return [c, 2];      // the cloud sea, at sunrise colours
  }

  function build(K) {
    var S = K.S, AA = GW.AerieArt, WA = GW.WindArt, sc = S.scene, i;
    function house(id, pri, out) { var at = L[id], A = AA.house(id), s = AA.HOUSES[id], p = K.iso(at[0], at[1]); K.put('house-' + id, A, at[0], at[1], K.depth(at[0] + s.w / 2, at[1] + s.d / 2)); if (A.glow) { var gl = K.putAt('hglow-' + id, { c: A.glow, ax: A.ax, ay: A.ay }, p.x, p.y, K.DEPTH.glow); gl.setBlendMode(K.BM('ADD')); (S.hglow = S.hglow || []).push(gl); } var dx = p.x + A.door.dx * 2, dy = p.y + A.door.dy * 2, sx = p.x + A.door.sx * 2, sy = p.y + A.door.sy * 2; K.zone('door-' + id, sx, sy - 22, 46, 56, { label: out.small, pri: 8, act: function (z) { K.goIn('aerie-' + id, z, out.go); } }); K.zone('big-' + id, dx, dy - s.dh, s.dw * 60, s.dh * 1.9, { label: out.big, pri: 5, act: function (z) { K.goIn('aerie-' + id, z, out.go2); } }); return { p: p, A: A, s: s }; }
    var ha = house('hall', 0, { small: 'A small red door, beside the big one', big: 'The Hall of the Rota', go: 'A door exactly your size. The handle has been polished.', go2: 'You walk in under an arch as high as a tree.' }); K.zone('hall', ha.p.x + 90, ha.p.y - 70, 260, 90, { label: 'The hall', pri: 1, lines: ['A gold roof, so high up that it still has yesterday\'s sunset on it.', 'Somebody has carved a small village along the top of the wall. You know that bakery.'] });
    var ki = house('kitchen', 0, { small: 'A small red door', big: 'Crumpet\'s kitchen', go: 'It smells of pie.', go2: 'It smells of an enormous pie.' }); K.zone('nurs', K.iso(L.nursery[0] + 1.5, L.nursery[1] + 1.5).x, K.iso(L.nursery[0], L.nursery[1]).y - 90, 130, 90, { label: 'A round blue roof', pri: 1, lines: ['A round blue roof, like half a sky.', 'From inside: a thump, a giggle, and "I\'m ASLEEP!"'] }); house('nursery', 0, { small: 'A small red door', big: 'The nursery', go: 'You go in on tiptoe.', go2: 'You go in on tiptoe.' });
    S.smokeAt = [ki.p.x + ki.A.smoke.dx * 2, ki.p.y + ki.A.smoke.dy * 2]; var pf = K.IA.cnv(9, 7); K.IA.R(pf.g, 1, 2, 7, 3, 0xffffff); K.IA.R(pf.g, 2, 1, 5, 5, 0xffffff); S.smoke = [0, 1, 2, 3].map(function () { return K.reg(sc.add.image(0, 0, K.tex('ae-puff', pf.c)).setScale(2).setDepth(K.depth(20, 13) + 50)); });
    // the fire
    var fq = K.iso(L.fire[0], L.fire[1]); S.fire = K.put('fire-0', AA.fire(0), L.fire[0], L.fire[1]); S.fireKeys = [0, 1, 2].map(function (f) { return K.tex('ae-fire' + f, AA.fire(f).c); }); S.fireGlow = K.glow(fq.x, fq.y - 24, 260, 180, '255,190,100'); K.zone('fire', fq.x, fq.y - 26, 110, 76, { label: 'A round fire', pri: 4, lines: ['A round fire, always lit, so that anybody on their way home can see it. You did, from the High Steps. You just didn\'t know what it was.', 'There are cushions all round it, each with a dent. One cushion is very small, and has no dent at all.'] });
    // the beans, the arch, the lamps, the pots
    var bq = K.iso(L.beans[0], L.beans[1]); S.beans = K.put('beans-1', AA.beans(true), L.beans[0], L.beans[1]); S.beanKeys = [K.tex('ae-beans0', AA.beans(false).c), K.tex('ae-beans1', AA.beans(true).c)];
    K.zone('beans', bq.x + 4, bq.y - 60, 170, 120, { label: 'A bean row', pri: 5, act: function (z) { if (!has('t-brisk')) { E().set('t-brisk'); K.sfx('pop'); K.zsay(z, 'In the third row, tied on with a bit of string and very well watered, is a small gold tile: BRISK.'); return; } K.zsay(z, ['Beans. Straight, tall, and slightly frightened of Brisk.', 'You look at the beans. You do not touch the beans. The beans would tell.'][(S.beN = ((S.beN == null ? -1 : S.beN) + 1)) % 2]); } });
    var aq = K.iso(L.arch[0], L.arch[1]); K.put('arch', AA.arch(), L.arch[0], L.arch[1]); K.zone('arch', aq.x, aq.y - 76, 130, 160, { label: 'The landing \u00b7 fly on', pri: 6, act: function (z) { K.zsay(z, 'The landing. A small sign, at your height: "GOING? COME BACK." Where to?'); if (!GW.Sail || !GW.Sail.choose()) K.home(); } });
    S.lampGlows = L.lamps.map(function (p) { K.put('lamp', AA.lamp(), p[0], p[1]); var q = K.iso(p[0], p[1]); return K.glow(q.x, q.y - 96, 90, 90, '255,220,140'); }); L.pots.forEach(function (p) { S.leafy.push(K.put('pot' + p[2], AA.pot(p[2]), p[0], p[1])); });
    S.clouds = [0, 1, 2, 3, 4, 5].map(function (j) { return { im: K.putAt('cloud' + j % 3, WA.cloud(j % 3), OX, 0, -420).setTint(0xffe8e4), y: [-60, 60, 640, 760, 820, 250][j], sp: 0.010 + 0.004 * (j % 3), j: j }; });
    // the griffins
    S.g = {}; function gr(id, at) { var sm = id === 'small', A = function (p, f) { return sm ? AA.small(p, f) : AA.griffin(id, p, f); }, c = K.creature('g-' + id, { frames: { idle: [A('perch', 0), A('perch', 1), A('perch', 2)] } }, at[0], at[1]); c.zh = sm ? 40 : 76; K.place(c, at[0], at[1]); S.g[id] = c; if (!sm && id !== 'brisk') { K.put('cush' + id, AA.cushion({ thane: 0x3a5a9a, maud: 0x8a3a6a, aurelia: 0xd8a83a, crumpet: 0xb84a34 }[id]), at[0] - 0.1, at[1] - 0.05, K.depth(at[0], at[1]) - 6); } var q = K.iso(at[0], at[1]);
      c.zone = K.zone('g-' + id, q.x + (sm ? 0 : -6), q.y - (sm ? 36 : 70), sm ? 64 : 128, sm ? 70 : 136, { label: AA.NAMES[id], pri: sm ? 9 : 7, act: function (z) { c.ruffle = 900; K.zsay(z, id === 'thane' ? AE.thane() : AE.say(id)); K.info(id, AA.NAMES[id], AA.ROLES[id], act(id)); } }); }
    ['thane', 'maud', 'aurelia', 'crumpet', 'brisk'].forEach(function (id) { gr(id, L[id]); }); gr('small', L.small[0]); S.g.small.walkI = 0;
    // creatures
    var iq = K.iso(L.finch[0], L.finch[1]); S.finch = K.creature('finch', { frames: { idle: [AA.finch(0), AA.finch(1)] } }, L.finch[0], L.finch[1]); K.zone('finch', iq.x, iq.y - 16, 48, 44, { label: 'A small gold bird', pri: 9, act: function (z) { K.sight('sun-finch'); K.zsay(z, 'A sun finch. It faces east, sings four notes, and stops. You ask for the rest. It turns its back. That IS the rest.'); } });
    S.snail = K.creature('snail', { frames: { idle: [AA.snail(0), AA.snail(1)] } }, L.snail[0], L.snail[1]); var nq = K.iso(L.beans[0], L.beans[1]); S.snAt = nq; S.snail.zone = K.zone('snail', nq.x + 74, nq.y - 76, 48, 70, { label: 'Something on a beanpole', pri: 9, act: function (z) { K.sight('bean-snail'); K.zsay(z, 'A beanstalk snail. It has been climbing since breakfast. It gets to the top, looks round at the finest view in the world, and forgets what it came up for.'); } });
    var gq = K.iso(L.magpie[0], L.magpie[1]); S.magpie = K.creature('magpie', { frames: { idle: [AA.magpie(0), AA.magpie(1)] } }, L.magpie[0], L.magpie[1]); K.zone('magpie', gq.x, gq.y - 18, 58, 46, { label: 'A magpie with crumbs', pri: 9, act: function (z) { K.sight('pie-magpie'); K.zsay(z, 'A pie magpie. It has never stolen a pie. It says so before you ask. There is pastry on its beak, which it describes as "a coincidence".'); } });
  }
  function act(id) { return { thane: 'Looking noble', maud: 'Counting tiles', aurelia: 'Reading her list', crumpet: 'Having a breather from the oven', brisk: 'Watching the beans', small: 'Bouncing' }[id]; }

  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), B = K.BOUNDS, id;
    S.fire.setTexture(S.fireKeys[Math.floor(time / 140) % 3]); S.fireGlow.setAlpha(0.22 + Math.max(S.night, S.dusk) * 0.5 + 0.05 * Math.sin(time * 0.01)); S.lampGlows.forEach(function (g, j) { g.setAlpha(Math.max(S.night, S.dusk) * (0.75 + 0.06 * Math.sin(time * 0.004 + j))); }); (S.hglow || []).forEach(function (g) { g.setAlpha(Math.max(S.night, S.dusk) * 0.6); });
    S.beans.setTexture(S.beanKeys[has('t-brisk') ? 0 : 1]); S.clouds.forEach(function (c) { c.im.setPosition(B.x - 200 + (time * c.sp * 2 + c.j * 330) % (B.w + 400), c.y).setAlpha(0.85); });
    S.smoke.forEach(function (s, j) { var k = (time * 0.0002 + j / 4) % 1; s.setPosition(S.smokeAt[0] + Math.sin(k * 5 + j) * 10, S.smokeAt[1] - k * 90).setScale(2 + k * 2).setAlpha(0.6 * (1 - k)); });
    for (id in S.g) { var c = S.g[id], on = H().where(id, t) === 'out'; if (c.ruffle > 0) c.ruffle -= dt; c.img.setVisible(on); c.zone.off = !on; c.img.setTexture(c.keys.idle[c.ruffle > 0 ? 2 : Math.floor(time / 2300 + id.length) % 4 === 2 ? 1 : 0]); }
    var sm = S.g.small; if (!(sm.ruffle > 0)) K.walkBetween(sm, L.small, dt, 0.0026, 900); K.place(sm, sm.gx, sm.gy, -Math.abs(Math.sin(time * 0.007)) * 22); sm.img.setVisible(H().where('small', t) === 'out');
    S.finch.img.setTexture(S.finch.keys.idle[Math.floor(time / 260) % 9 < 4 ? Math.floor(time / 130) % 2 : 0]); S.magpie.img.setTexture(S.magpie.keys.idle[Math.floor(time / 500) % 5 === 0 ? 1 : 0]);
    var sk = (time * 0.00004) % 1, up = sk < 0.8 ? sk / 0.8 : 1 - (sk - 0.8) / 0.2; S.snail.img.setPosition(S.snAt.x + 74, S.snAt.y - 32 - up * 84).setAngle(sk < 0.8 ? -90 : 90).setTexture(S.snail.keys.idle[Math.floor(time / 700) % 2]).setDepth(K.depth(L.beans[0], L.beans[1]) + 4);
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t); if (S.night > 0.35) S.wash.setTint(0x2a1c50).setAlpha(0.42 * S.night).setBlendMode(0); else if (win(t, 0.20, 0.36)) S.wash.setTint(0xffb890).setAlpha(0.16).setBlendMode(0); else if (win(t, 0.64, 0.80)) S.wash.setTint(0xf08860).setAlpha(0.2).setBlendMode(0); else S.wash.setTint(0xffe8b0).setAlpha(0.07).setBlendMode(0);
  }
  function list(K) { var S = K.S, t = tm(S.t), AA = GW.AerieArt; return Object.keys(S.g || {}).filter(function (id) { return H().where(id, t) === 'out'; }).map(function (id) { return { id: id, name: AA.NAMES[id], role: AA.ROLES[id], activity: act(id) }; }); }
})();
