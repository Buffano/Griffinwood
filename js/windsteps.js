/* Griffinwood Village - js/windsteps.js  (v49)  The Sunrise Isles, 2: the lower Windsteps, and Highstring, the kite-makers' village
 * Reached by your own boat (js/sail.js) once you have looked east from Emberdown's highest nest. Four green peaks standing in the sea,
 * joined by rope bridges. The people are red panda folk; their looks are in js/wind-art.js (GW.WindArt.LOOKS) and the rooms use the same ones.
 * The trouble: the wind has stopped, and Highstring makes kites.
 *   1. Three broken bridges (flags br1, br2, br3; egg bridge-mender): a card with three gaps and five planks; choose the one that fits.
 *      Landing -> village -> the Old Perch -> the Wind's Door, in that order.
 *   2. Build a kite with Bristle (room wind-loft, js/kite.js; flag 'kite').
 *   3. In the Wind's Door (room wind-door) a cloud yak is asleep in the doorway. Fly the kite on its snores until the tail tickles its
 *      nose (flag 'wind'; egg yak-sneeze). It naps on the grass by the village afterwards.
 * People: Skein (beside whichever bridge is next), Bristle (at the kite pole 0.34-0.44, else in the loft), Granny Persimmon (on the teahouse
 *   steps 0.66-0.78, else inside), Paprika (at the washing 0.26-0.66, else in the teahouse), Ginkgo (out 0.62-0.78, else under a basket).
 *   GW.Windsteps.where(id, t) -> 'out' | a room key: the one place that decides, so nobody is ever in two places.
 * Eggs: bridge-mender, not-a-kite, old-perch (+ kite-maker, sock-tail, three-stories, ginkgo-tail, yak-sneeze in the rooms, home-kite).
 * Clues (GW.EastMystery): going-up (all three stories), claw-knot, looking-back. Creatures (Bestiary 'east'): cloud-yak, paper-moth, step-hare.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, win = U.win, tm = U.tm, clamp = U.clamp;
  var COLS = 32, ROWS = 22, OX = 176000, CLIFF = 3.3;
  // the four peaks: centre, radii, and how square they are
  var ISL = [{ id: 'landing', c: [3.6, 17.6], r: [3.7, 3.3], p: 2.2 }, { id: 'village', c: [16.4, 14.8], r: [6.0, 5.6], p: 3 }, { id: 'perch', c: [28.0, 9.2], r: [3.1, 2.9], p: 2.2 }, { id: 'door', c: [12.0, 3.8], r: [4.7, 3.2], p: 2.6 }];
  var ROAD = [[1.6, 17.9], [4.4, 17.9], [6.9, 17.0], [10.9, 14.6], [15.6, 14.5], [21.9, 13.6], [25.6, 10.6], [27.8, 9.6]];
  var PATHS = [[[1.6, 17.9], [4.4, 17.9], [6.9, 17.0]], [[10.9, 14.6], [15.6, 14.5], [21.9, 13.6]], [[15.6, 14.5], [15.2, 11.0], [14.6, 9.7]], [[13.0, 13.2], [13.3, 14.5]], [[19.4, 13.2], [19.6, 14.1]], [[25.6, 10.6], [27.8, 9.8]], [[11.5, 6.5], [10.6, 5.9]], [[16, 14.5], [15.0, 17.2]]];
  var BR = [{ k: 'br1', a: [6.9, 17.0], b: [10.9, 14.6], gaps: [4, 2, 6], name: 'The first bridge' }, { k: 'br2', a: [21.9, 13.6], b: [25.6, 10.6], gaps: [5, 3, 6], name: 'The second bridge' }, { k: 'br3', a: [14.6, 9.7], b: [11.5, 6.6], gaps: [3, 6, 4], name: 'The third bridge' }];
  var L = {
    peaks: { landing: [0.9, 14.6], perch: [27.4, 6.6], door: [8.0, 0.8] }, tea: [11.6, 10.7], loft: [17.9, 10.7], home: [11.2, 15.2], hut: [3.0, 14.9],
    washing: [21.4, 17.0], pole: [17.0, 14.0], yak: [17.4, 18.9], perch: [28.2, 9.0], boat: [8.1, 28.5], jetty: [4.4, 20.9],
    skein: [[5.6, 17.9], [21.0, 14.6], [15.7, 10.6], [21.4, 18.6]], bristle: [17.8, 14.4], persimmon: [14.4, 13.5], paprika: [21.9, 17.0],
    ginkgo: [[17.0, 19.9], [18.9, 19.7], [20.1, 19.0], [18.2, 20.0]], pines: [[5.8, 15.6, 0], [1.2, 19.4, 1], [10.9, 12.6, 0], [26.2, 8.3, 1], [26.6, 11.2, 0], [8.6, 5.6, 1]],
    lamps: [[7.0, 18.2], [13.9, 15.7], [21.4, 12.9], [15.9, 9.8], [12.4, 6.7]], hare: [[4.6, 19.4], [12.4, 17.6], [27.0, 10.9], [14.4, 4.9]], stool: [15.0, 12.6]
  };
  var HOMES = { tea: [3.0, 2.4], loft: [3.0, 2.4], home: [2.0, 1.8], hut: [1.7, 1.5] };
  var NONE = { has: function () { return false; }, set: function () { return false; } };
  function E() { return GW.East || NONE; }
  function has(k) { return E().has(k); }
  function clue(id) { try { if (GW.EastMystery) GW.EastMystery.clue(id); } catch (e) { /* optional */ } }
  function dist(I, u, v) { var a = Math.abs(u - I.c[0]) / I.r[0], b = Math.abs(v - I.c[1]) / I.r[1], t = Math.atan2(v - I.c[1], u - I.c[0]); return Math.pow(Math.pow(a, I.p) + Math.pow(b, I.p), 1 / I.p) * (1 + 0.03 * Math.sin(t * 5 + I.c[0]) + 0.02 * Math.sin(t * 11)); }
  function onTop(u, v) { for (var i = 0; i < 4; i++) if (dist(ISL[i], u, v) < 1) return i; return -1; }
  // the ground asks "which peak, and how near its edge?" millions of times: worked out once on a fine grid, dropped again after painting
  var GR = null, GS = 16, G0 = -8, GN = 50 * GS;
  function grid() { GR = { d: new Float32Array(GN * GN), i: new Int8Array(GN * GN) }; for (var b = 0; b < GN; b++) for (var a = 0; a < GN; a++) { var u = G0 + (a + 0.5) / GS, v = G0 + (b + 0.5) / GS, best = 9, bi = 0; for (var i = 0; i < 4; i++) { var I = ISL[i]; if (Math.abs(u - I.c[0]) > I.r[0] * 1.8 || Math.abs(v - I.c[1]) > I.r[1] * 1.8) continue; var d = dist(I, u, v); if (d < best) { best = d; bi = i; } } GR.d[b * GN + a] = best; GR.i[b * GN + a] = bi; } }
  function cell(u, v) { var a = Math.floor((u - G0) * GS), b = Math.floor((v - G0) * GS); return a < 0 || b < 0 || a >= GN || b >= GN ? -1 : b * GN + a; }
  function gd(u, v) { var c = cell(u, v); return c < 0 ? 9 : GR.d[c]; }
  function gt(u, v) { var c = cell(u, v); return c >= 0 && GR.d[c] < 1 ? GR.i[c] : -1; }
  function inHouse(gx, gy, p) { p = p || 0; return ['tea', 'loft', 'home', 'hut'].some(function (k) { var h = L[k], s = HOMES[k]; return gx > h[0] - p && gx < h[0] + s[0] + p && gy > h[1] - p && gy < h[1] + s[1] + p; }); }
  function reach(i) { return i === 0 || (has('br1') && (i === 1 || (has('br2') && (i === 2 || has('br3'))))); }

  // who is where: 'out' on the map, or the room they are in
  function where(id, t) {
    t = tm(t);
    if (id === 'skein') return 'out';
    if (id === 'bristle') return win(t, 0.34, 0.44) ? 'out' : 'wind-loft';
    if (id === 'persimmon') return win(t, 0.66, 0.78) ? 'out' : 'wind-teahouse';
    if (id === 'paprika') return win(t, 0.26, 0.66) ? 'out' : 'wind-teahouse';
    return win(t, 0.62, 0.78) ? 'out' : 'wind-teahouse';
  }

  var WS = GW.Windsteps = RT.kit({
    name: 'Windsteps', OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, prefix: 'ws', amb: 'north', snow: 0.8, rumour: 'east-wind',
    BOUNDS: { x: OX - 960, y: -400, w: 1920, h: 1380 },
    title: 'The Windsteps', role: 'The Sunrise Isles', blurb: 'Green mountains standing in the sea, a village full of kites, and not one breath of wind.',
    start: { sky: [14.4, 6.0], sea: [5.0, 18.4], east: [5.0, 18.4], west: [5.0, 18.4], village: [15.6, 14.5] }, tints: { winter: 0xdce6f2, autumn: 0xffdca8 },
    lift: function () { return 0; }, ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: function () { }, clear: function () { }, onEnter: function () { }, onLeave: function () { }
  });
  WS.layout = L; WS.inHouse = inHouse; WS.where = where; WS.reach = reach; WS.BR = BR; WS.inWater = function (u, v) { return onTop(u, v) < 0; };

  function ground(K, u, v, px, py) {
    var IA = K.IA, WA = GW.WindArt, h = IA.h2(px, py), i, f, c, k; if (!GR) { grid(); root.setTimeout(function () { GR = null; }, 0); } i = gt(u, v);
    if (i >= 0) {
      f = IA.fbm(u * 0.7 + 4, v * 0.7); var d = gd(u, v), pd = 9; PATHS.forEach(function (p) { pd = Math.min(pd, K.segDist(u, v, p)); });
      if (d > 0.965) return [h < 0.4 ? 0x8cc884 : 0xa8dc98, 0];
      if (pd < 0.36 + (f - 0.5) * 0.12) { var su = Math.floor(u * 2.6 + Math.floor(v * 2.6) * 0.5), ed = ((u * 2.6 + Math.floor(v * 2.6) * 0.5) % 1) < 0.1 || ((v * 2.6) % 1) < 0.1; return [ed ? 0x6a8a72 : [0xc8ccb8, 0xd6d8c4, 0xbabfae][Math.abs(su * 3 + Math.floor(v * 2.6)) % 3], 1]; }
      c = f > 0.58 ? [0x86c878, 0x8ed080][(px + py) & 1] : f < 0.4 ? [0x4c9a62, 0x54a268][(px >> 1) & 1] : [0x62b06c, 0x6ab874, 0x5caa68][(Math.floor(u * 3) * 5 + Math.floor(v * 3) * 3) % 3];
      if (h < 0.012) c = 0xfff0c0; else if (h > 0.99) c = 0xf4b8c8; return [c, 0];
    }
    // below the edge: a cliff, going down to the sea
    for (k = 0.05; k < CLIFF; k += 0.09) {
      i = gt(u - k, v - k); if (i < 0) continue;
      var q = (u - v), n = IA.fbm(q * 1.3 + i * 7, k * 1.2), st = IA.fbm(q * 4 + i, k * 0.5), lit = gd(u - k + 0.25, v - k - 0.25) < gd(u - k - 0.25, v - k + 0.25) ? -0.7 : 0.5;
      if (k > CLIFF - 0.13) return [h < 0.6 ? 0xf4fbf4 : 0xc8ece8, 2]; if (k > CLIFF - 0.5) return [WA.STONE[h < 0.5 ? 0 : 1], 2];
      if (n + (0.5 - k / CLIFF) * 0.3 > 0.5 || k < 0.16) return [WA.MOSS[clamp(Math.round(1.8 + lit + (st - 0.5) * 3 - k * 0.25), 0, 4)], 2];
      return [WA.STONE[clamp(Math.round(2.1 + lit + (st - 0.5) * 3 - ((k * 3.2) % 1 < 0.16 ? 1 : 0)), 0, 4)], 2];
    }
    f = IA.fbm(u * 0.5 + 3, v * 0.5); var near = gd(u - CLIFF, v - CLIFF); near = Math.min(1, Math.max(0, near - 1) / 0.7);
    if (near < 0.09 && f < 0.52 && h < 0.7) return [0xd0f0ec, 2];
    c = IA.mix(0x5ec0c0, 0x3276ac, clamp(near + (f - 0.5) * 0.4, 0, 1)); var w = IA.h2(px >> 3, py); if (w < 0.016) c = IA.mix(c, 0xe8fbff, 0.4); else if (w > 0.975) c = IA.mix(c, 0x1e4a80, 0.25); return [c, 2];
  }

  // ------------------------------------------------------------------ the bridge card: three gaps, five planks
  var el = null;
  function closeCard() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }
  WS.closeCard = closeCard;
  WS.bridgeCard = function (n, then) {
    if (typeof document === 'undefined' || !document.body) return false; closeCard();
    var B = BR[n], at = 0, UW = 24;
    el = document.createElement('div'); el.id = 'gw-bridge'; el.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:center;justify-content:center;background:rgba(20,40,50,.5);font-family:Georgia,serif';
    var b = document.createElement('div'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', B.name); b.style.cssText = 'width:min(340px,90vw);max-height:90vh;overflow-y:auto;background:linear-gradient(#eaf4e4,#c8e0d0);border:2px solid #2a666a;border-radius:12px;box-shadow:0 0 0 2px #2b2140,0 8px 24px rgba(0,0,0,.5);padding:12px;color:#1c3a40'; el.appendChild(b);
    function div(css, t) { var d = document.createElement('div'); d.style.cssText = css; if (t) d.textContent = t; b.appendChild(d); return d; }
    div('font-size:20px;text-align:center;color:#2a666a', B.name); div('font-size:14px;font-style:italic;text-align:center;margin:2px 0 8px', 'Which plank fits the gap?');
    var see = div('background:linear-gradient(#8ac8e8,#3a86b4);border:1px solid #2a666a;border-radius:8px;padding:12px 0;display:flex;flex-direction:column;gap:9px'), rows = B.gaps.map(function (g, i) { var r = document.createElement('div'); r.style.cssText = 'height:22px;display:flex;align-items:stretch;justify-content:center'; var l = document.createElement('div'), m = document.createElement('div'), e = document.createElement('div'); [l, e].forEach(function (q) { q.style.cssText = 'flex:1;background:#9a6c44;border-top:3px solid #b88a5a;border-bottom:3px solid #5a3a20'; }); m.style.cssText = 'box-sizing:border-box;width:' + g * UW + 'px;'; m.setAttribute('data-gap', g); r.appendChild(l); r.appendChild(m); r.appendChild(e); see.appendChild(r); return m; });
    var msg = div('min-height:40px;font-size:15px;margin:8px 0;text-align:center'); msg.setAttribute('aria-live', 'polite'); msg.textContent = ['Skein ties the knots. "You do the looking. I shall do the not looking."', '"Same again," says Skein, with her eyes shut. "Tell me when it is over."', '"Last one. I can do one more. I have decided to be a person who can do one more."'][n];
    var box = div('display:flex;flex-direction:column;gap:6px;align-items:center');
    function show() { rows.forEach(function (m, i) { m.style.background = i < at ? '#e0b880' : 'transparent'; m.style.borderTop = i < at ? '3px solid #f4d8a8' : i === at ? '3px dashed #fff4c0' : '0'; m.style.borderBottom = i < at ? '3px solid #a87a4c' : i === at ? '3px dashed #fff4c0' : '0'; }); }
    var used = {}; [3, 6, 2, 5, 4].forEach(function (len) {
      var k = document.createElement('button'); k.type = 'button'; k.setAttribute('data-plank', len); k.setAttribute('aria-label', 'Plank, ' + len + ' hands long'); k.style.cssText = 'min-height:44px;width:100%;border:0;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0'; var w = document.createElement('div'); w.style.cssText = 'width:' + len * UW + 'px;height:22px;background:#e0b880;border-top:3px solid #f4d8a8;border-bottom:3px solid #a87a4c;box-sizing:border-box;border-radius:2px'; k.appendChild(w); box.appendChild(k);
      k.addEventListener('click', function () {
        if (used[len] || at >= 3) return; var g = B.gaps[at];
        if (len !== g) { WS._K.sfx('pop'); msg.textContent = len < g ? ['Too short. It goes straight through, and is gone for some time. Somewhere below: plip. Ginkgo fetches you another.', 'Not long enough. "I felt that," says Skein.'][len % 2] : ['Too long. It lies across the top and wobbles.', 'Too long. A good plank, for a different hole.'][len % 2]; return; }
        used[len] = true; k.style.visibility = 'hidden'; at++; WS._K.sfx('door'); show();
        if (at < 3) { msg.textContent = ['That fits. Skein ties it on without opening her eyes.', 'Snug as anything. One more.'][at - 1]; return; }
        msg.textContent = 'The last one clicks in. Skein ties the knot, and lets out a breath she has been holding since breakfast.'; root.setTimeout(function () { closeCard(); try { then(); } catch (e) { /* stays mended */ } }, 1500);
      });
    });
    show(); el.addEventListener('click', function (e) { if (e.target === el) closeCard(); }); ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(el); return true;
  };

  var STORY = {
    bristle: ['"The griffins? My great-grandmother saw them. A hundred of them! They came in singing, sang all night, and went up the cloud stairs at dawn, still singing. Terrible singers. Lovely tune."', '"A hundred. Singing. Up the stairs. I have it on very good authority: my great-grandmother, who was eleven, and asleep."'],
    persimmon: ['"I remember it perfectly, dear. There were nine, and they never made a sound. They wiped their feet. They went up the cloud stairs one by one, like people trying not to wake a baby. It was a Tuesday."', '"Nine, dear. Not a sound. Or was that the time with the geese? No. Geese don\'t wipe their feet."'],
    paprika: ['"I do the washing, so I\'d know. Three griffins, last week, in the fog. They looked at my line, said it wanted more pegs, and went up the cloud stairs. And they were RIGHT about the pegs."', '"Three. Last week. Everybody says it was a hundred years ago. Everybody has not seen my pegs."']
  };
  WS.story = function (id, i) {                              // told on the map or in a room; the third one is an egg and a clue
    var L2 = STORY[id], t = L2[(i || 0) % L2.length]; E().set('story-' + id);
    if (['bristle', 'persimmon', 'paprika'].every(function (k) { return has('story-' + k); })) { var sc = root.__gwScene; clue('going-up'); if (sc && sc.collectEgg) sc.collectEgg('three-stories'); }
    return t;
  };
  var TALK = {
    skein: function () { var n = has('br3') ? 3 : has('br2') ? 2 : has('br1') ? 1 : 0; return has('wind') ? ['"Oh, good, the wind is back. Now they SWING." She has tied herself to a tree, with a very good knot.', '"I mend them. I don\'t have to like them. That is what being brave is, my gran says. I think it is just what having a job is."'] : n === 3 ? ['"All three. ALL three. I am going to lie down on the flattest thing I can find."', '"The Wind\'s Door is up there, over the last one. The wind comes out of it. It always has. I don\'t know what it is waiting for."'] : ['"Skein. I mend the bridges." She does not look down. "I\'m afraid of heights. It hasn\'t come up as often as you would think. Tap the bridge, and pick me a plank?"', '"The ropes went slack when the wind stopped, and all the planks dropped out. The wind holds them up, you see. Nobody tells you that until you are in the middle."']; },
    bristle: function () { return has('wind') ? ['"LOOK at them! Look at them all! Forty-one kites!" He is crying, a bit. "It\'s the wind. It gets in your eyes. It\'s BACK in my eyes!"', '"Yours flies a little to the left. Never let anybody fix that."'] : ['"Bristle. Kites." He licks a finger and holds it up. Nothing. "Forty kites I\'ve made this week. Flown: none. It\'s like being a baker in a town with no mouths."', '"Come to the loft and build one. I know there\'s no wind. You build it anyway. That\'s the entire trick of kites."']; },
    persimmon: function () { return ['"Sit down, dear, you\'re making the steps look untidy. There\'s tea. There is always tea."', has('wind') ? '"I told them it would come back. I said so every day. One has to be right eventually."' : '"The wind has only gone to have a rest, dear. I did the same in the spring. I came back with a better hat."']; },
    paprika: function () { return [has('wind') ? '"DRY! It is DRY! Smell that sheet. Go on. Smell it!" It smells of mountains.' : '"One week. The same washing, for one week. That sock and I have run out of things to say."', '"Somebody has been using my socks for kite tails. I name no names. BRISTLE."']; },
    ginkgo: function () { return ['"I\'m helping," says Ginkgo. He is holding on to his own tail with both hands, very tightly, so that it does not get lost.', '"I can hide so nobody finds me. I hide in the steamer baskets. Don\'t tell. Third shelf. DON\'T TELL."']; }
  };
  WS.talk = function (id, i) { var T = TALK[id](); return T[i % T.length]; };

  function build(K) {
    var S = K.S, WA = GW.WindArt, EA = GW.EastArt, sc = S.scene, i;
    // a zone on a peak you may not have reached yet
    function far(isl, id, x, y, w, h, o) { var act = o.act, ln = o.lines, n = 0; o.act = function (z) { if (!reach(isl)) { K.zsay(z, ['You can see it from here, but there is a great deal of air in between, and the bridge has holes in it.', 'Too far to jump. The step hare does it. The step hare is showing off.'][(S.farN = ((S.farN == null ? -1 : S.farN) + 1)) % 2]); return; } if (act) act(z); else K.zsay(z, ln[n++ % ln.length]); }; o.lines = null; return K.zone(id, x, y, w, h, o); }
    // the mountains
    var P0 = WA.peak('door'), pp = K.iso(L.peaks.door[0], L.peaks.door[1]);
    K.put('peak-door', P0, L.peaks.door[0], L.peaks.door[1], K.depth(9.6, 3.6)); K.put('peak-landing', WA.peak('landing'), L.peaks.landing[0], L.peaks.landing[1], K.depth(2.0, 15.6)); K.put('peak-perch', WA.peak('perch'), L.peaks.perch[0], L.peaks.perch[1], K.depth(28.4, 7.6));
    var dx = pp.x + P0.door.dx * 2, dy = pp.y + P0.door.dy * 2; S.doorAt = [dx, dy]; S.doorGlow = K.glow(dx, dy, 120, 120, '170,230,255');
    far(3, 'door-wind', dx, dy, 90, 96, { label: 'The Wind\'s Door', pri: 6, act: function (z) { K.goIn('wind-door', z, 'A round stone mouth in the mountain, hung with chimes.'); } });
    far(3, 'stairs', pp.x + 116, pp.y + 10, 80, 250, { label: 'The cloud stairs', pri: 4, act: function (z) {
      if (!has('wind')) { K.zsay(z, 'Stone steps, very old and very steep, each one as high as your knee. They go up into the cloud and do not come out. The cloud is not moving. Nothing is. It does not feel like a good day to climb into something that has stopped.'); return; }
      if (has('gk')) { K.zsay(z, 'The old stairs, going up into the racing cloud. You will not be needing them. You have a KITE.'); return; }
      E().set('gk-ask'); var need = [['gk-sail', 'A SAIL (try Paprika\'s washing)'], ['gk-rope', 'A ROPE THAT WON\'T BREAK (Skein has one)'], ['gk-frame', 'BAMBOO (by the Old Perch)']].filter(function (q) { return !has(q[0]); });
      if (need.length) { K.zsay(z, 'You get four steps up, and the wind blows you politely back down. Bristle has pinned up a note: "TOO WINDY FOR FEET. SO: A KITE BIG ENOUGH FOR A PERSON. ' + (need.length === 3 ? 'NEEDED: ' : 'STILL NEEDED: ') + need.map(function (q) { return q[1]; }).join('. ') + '."'); return; }
      E().set('gk'); K.sfx('door'); K.egg('great-kite'); K.zsay(z, 'One best bedsheet, one safety rope, six canes of bamboo, and Bristle, running round it with a pot of glue, making small happy noises. It is your kite. It is exactly your kite, only it is the size of a house. "Well?" says Bristle. "Don\'t look at ME. It only likes YOU."'); root.setTimeout(function () { if (WS.active()) RT.card('The great kite', 'Paper, bamboo, a bedsheet, and a very great deal of hope.'); }, 4200);
    } });
    // the great kite, once it is built (js/greatkite.js)
    var gq = K.iso(16.0, 3.6); S.gkAt = gq; S.gk = K.reg(sc.add.image(gq.x, gq.y, K.tex('ws-gk-none', WA.cloud(0).c)).setScale(2).setVisible(false)); S.gkZone = far(3, 'great-kite', gq.x, gq.y - 110, 120, 160, { label: 'The great kite \u00b7 hold on', pri: 7, act: function (z) { K.zsay(z, 'You sit on the little wooden seat, and hold on with everything you have. "Think light thoughts!" shouts Bristle, from a long way down already.'); if (GW.GreatKite) GW.GreatKite.fly(true); } });
    var bb = K.iso(29.4, 8.0); K.put('bamboo', GW.HighArt.bamboo(), 29.4, 8.0); far(2, 'bamboo', bb.x, bb.y - 60, 80, 120, { label: 'Bamboo', pri: 5, act: function (z) { if (has('gk-ask') && !has('gk-frame')) { E().set('gk-frame'); K.sfx('pop'); K.zsay(z, 'You choose six long canes. They bend, and spring back, and say "whup". Bristle will like these.'); return; } K.zsay(z, ['A clump of bamboo, taller than it was yesterday. It is growing as you watch. It would prefer you didn\'t.', 'Tock, tock, says the bamboo, in the wind.'][(S.baN = ((S.baN == null ? -1 : S.baN) + 1)) % 2]); } });
    K.zone('peak', pp.x - 20, pp.y - 190, 240, 220, { label: 'The high steps', pri: 1, lines: ['The mountain goes up and up, and then goes behind a cloud to do the rest in private.', 'There is something on the very highest ledge you can see. A twig, sticking out. It must be an extremely large twig.'] });
    var lp = K.iso(2.3, 15.9); K.zone('peak0', lp.x, lp.y - 120, 100, 150, { label: 'A small mountain', pri: 1, lines: ['A mountain the size of a church, standing in the sea on its own, like somebody waiting for a bus.'] });
    // drifting clouds round the high places
    S.clouds = [[L.peaks.door, 40, -210, 0], [L.peaks.door, -90, -80, 1], [L.peaks.perch, 40, -110, 2], [L.peaks.door, 170, -120, 2]].map(function (c, j) { var q = K.iso(c[0][0], c[0][1]), im = K.putAt('cloud' + c[3], WA.cloud(c[3]), q.x + c[1], q.y + c[2], K.depth(10, 4) + 5 + j); return { im: im, x: q.x + c[1], y: q.y + c[2], j: j }; });
    // waterfalls off the edges
    S.falls = [[15.4, 20.35], [6.1, 19.7], [27.0, 11.95]].map(function (p, j) { var q = K.iso(p[0], p[1]), A = WA.fall(0); return K.putAt('fall0', A, q.x, q.y - 8, -900 + j); }); S.fallKeys = [0, 1, 2].map(function (f) { return K.tex('ws-fall' + f, WA.fall(f).c); });
    // houses
    function house(id, kind, isl, zone) { var at = L[id], H = WA.house(kind), s = HOMES[id], d = K.depth(at[0] + s[0] / 2, at[1] + s[1] / 2); K.put('house-' + id, H, at[0], at[1], d); var q = K.iso(at[0] + H.door.a, at[1] + H.door.b), c = K.iso(at[0] + s[0] / 2, at[1] + s[1] / 2); if (H.glow) { var gl = K.putAt('hglow-' + id, { c: H.glow, ax: H.ax, ay: H.ay }, K.iso(at[0], at[1]).x, K.iso(at[0], at[1]).y, K.DEPTH.glow); gl.setBlendMode(K.BM('ADD')); (S.hglow = S.hglow || []).push(gl); } zone(q, c, H, isl); }
    house('tea', 'tea', 1, function (q, c) { far(1, 'door-tea', q.x, q.y - 44, 54, 66, { label: 'Persimmon\'s Teahouse', pri: 6, act: function (z) { K.goIn('wind-teahouse', z, 'Warm steam, and somebody humming.'); } }); far(1, 'tea', c.x, c.y - 90, 180, 110, { label: 'Persimmon\'s Teahouse', pri: 2, lines: ['A red roof with its corners turned up, as if it had just been told something nice.', 'Steam leaks out from under the roof and hangs there, not knowing where to go.'] }); });
    house('loft', 'loft', 1, function (q, c) { far(1, 'door-loft', q.x, q.y - 48, 54, 72, { label: 'The Kite Loft', pri: 6, act: function (z) { K.goIn('wind-loft', z, 'It smells of paper and glue.'); } }); far(1, 'loft', c.x, c.y - 100, 180, 110, { label: 'The Kite Loft', pri: 2, lines: ['Tall, with a teal roof, and so full of kites that the walls bulge slightly.', 'A sign on the door: "KITES. MADE, MENDED, AND APOLOGISED FOR."'] }); });
    house('home', 'home', 1, function (q, c) { far(1, 'home', c.x, c.y - 50, 130, 120, { label: 'Paprika\'s house', pri: 3, lines: ['Paprika\'s house. A card in the window says "OUT. DOING THE WASHING. STILL."', 'Every single thing in Paprika\'s window is folded.'] }); });
    house('hut', 'hut', 0, function (q, c) { K.zone('hut', c.x, c.y - 46, 116, 110, { label: 'Skein\'s hut', pri: 3, lines: ['The bridge-mender\'s hut. It is built exactly in the middle of the island, as far from every edge as possible. Somebody measured.', 'A doormat: "WELCOME TO THE GROUND."'] }); });
    // the bridges
    S.br = BR.map(function (B, n) {
      var a = K.iso(B.a[0], B.a[1]), b = K.iso(B.b[0], B.b[1]), dx2 = (b.x - a.x) / 2, dy2 = (b.y - a.y) / 2, A0 = WA.bridge(B.k, dx2, dy2, false), A1 = WA.bridge(B.k, dx2, dy2, true), im = K.put(B.k + '-b', A0, B.a[0], B.a[1], K.depth(Math.min(B.a[0], B.b[0]), Math.min(B.a[1], B.b[1])) + (n === 2 ? 20 : 30));
      var cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; far(n === 2 ? 1 : n, B.k, cx, cy - 4, Math.max(80, Math.abs(b.x - a.x)), Math.max(80, Math.abs(b.y - a.y) + 40), { label: B.name, pri: 5, act: function (z) {
        if (has(B.k)) { K.zsay(z, has('wind') ? 'The bridge swings gently in the wind, and creaks, like something enjoying itself.' : ['Every plank fits. You bounce on it a little. From somewhere behind you: "PLEASE don\'t bounce on it."', 'Red rope, good knots, and three nice new planks.'][(S.boN = ((S.boN == null ? -1 : S.boN) + 1)) % 2]); return; }
        if (n === 2 && !has('br2')) { K.zsay(z, 'This one has holes in it too. "One at a time," calls Skein, faintly, from the other bridge. "In ORDER. I have a list."'); return; }
        K.zsay(z, 'Three planks are missing. You can see right through to the sea, which waves.'); WS.bridgeCard(n, function () { E().set(B.k); K.sfx('door'); if (BR.every(function (q) { return has(q.k); })) K.egg('bridge-mender'); var T = [['Across to Highstring', 'A village full of kites, all hanging straight down.'], ['Across to the Old Perch', 'A flat stone, a bent pine, and a very long way to look.'], ['Across to the Wind\'s Door', 'The chimes are not moving. Something in there is snoring.']][n]; root.setTimeout(function () { if (WS.active()) RT.card(T[0], T[1]); }, 500); });
      } });
      return { im: im, keys: [K.tex('ws-' + B.k + '0', A0.c), K.tex('ws-' + B.k + '1', A1.c)], k: B.k, y: im.y };
    });
    // the Old Perch
    var pq = K.iso(L.perch[0] + 1.3, L.perch[1] + 1.0); K.put('perch', WA.perch(), L.perch[0], L.perch[1], K.depth(L.perch[0] + 1.3, L.perch[1] + 1.0));
    far(2, 'perch', pq.x, pq.y - 36, 90, 70, { label: 'The Old Perch', pri: 6, act: function (z) { S.peN = (S.peN || 0) + 1; if (S.peN === 1 && !has('perch')) { K.zsay(z, 'A big flat stone, worn as smooth as a spoon by very large feet. They all seem to have stood facing up, toward the cloud. (There is room to sit.)'); return; } E().set('perch'); clue('looking-back'); K.egg('old-perch'); K.zsay(z, ['You sit down in the deepest dent, and it turns you round by itself. Not up at the clouds. West. Out over the sea, tiny and gold on the edge of the world, is Griffinwood. Somebody sat here a great deal, looking back at it.', 'The one deep dent, facing home. Your home. You can see the castle. If you squint, you can see the statue.'][S.peN > 2 ? 1 : 0]); } });
    // kites on their poles: limp until the wind is back
    var KA = GW.Kite, SPEC = [['fish', 4, 1, 'streamers', 12.1, 14.0], ['diamond', 0, 2, 'bows', 22.0, 12.6], ['moon', 2, 5, 'bells', 13.2, 19.6], ['diamond', 6, 7, 'streamers', 10.9, 15.2], ['fish', 0, 7, 'bows', 5.2, 16.6]];
    S.kites = KA ? SPEC.map(function (s, j) {
      var sp = { shape: s[0], a: s[1], b: s[2], tail: s[3] }, q = K.iso(s[4], s[5]); K.put('pole', WA.pole(), s[4], s[5]); var im = K.putAt('kite-l' + j, KA.art(sp, 0, true), q.x + 10, q.y - 130, K.depth(s[4], s[5]) + 3);
      if (j !== 2) { var kz = (j === 4 ? K.zone : function (a, b, c, d, e, o) { return far(1, a, b, c, d, e, o); })('kite' + j, q.x, q.y - 90, 44, 130, { label: 'A kite', pri: 3, lines: null, act: function (z) { K.zsay(z, has('wind') ? ['It pulls so hard that the pole is standing on tiptoe.', 'It dives, thinks better of it, and climbs. Below, somebody small shouts "AGAIN!"'][j % 2] : ['A kite, hanging straight down. It looks like somebody waiting to be asked to dance.', 'You blow on it. It lifts one corner, out of politeness.'][j % 2]); } }); void kz; }
      return { im: im, x: q.x + 10, y: q.y - 130, limp: K.tex('ws-kl' + j, KA.art(sp, 0, true).c), up: [0, 1, 2].map(function (f) { return K.tex('ws-ku' + j + f, KA.art(sp, f, false).c); }), j: j };
    }) : [];
    // the third pole: one of these is not a kite
    var mq = K.iso(13.2, 19.6); S.moth = K.creature('moth', { frames: { idle: [WA.moth(0), WA.moth(1)] } }, 13.2, 19.6); S.mothAt = { x: mq.x - 14, y: mq.y - 96 };
    far(1, 'moth', S.mothAt.x + 4, S.mothAt.y, 54, 56, { label: 'Two kites', pri: 8, act: function (z) { K.sight('paper-moth'); S.flit = 2600; K.zsay(z, 'The smaller kite blinks. It is not a kite. It is a paper moth, hanging among the kites because nobody ever bothers a kite. You say it is a very good likeness. It goes slightly pink.'); K.egg('not-a-kite'); } });
    // your own kite, on the pole outside the loft
    var yq = K.iso(L.pole[0], L.pole[1]); K.put('pole', WA.pole(), L.pole[0], L.pole[1]); S.mineAt = yq; S.mine = K.reg(sc.add.image(yq.x, yq.y, K.tex('ws-kite-none', KA ? KA.art({ shape: 'diamond', a: 7, b: 7, tail: 'bows' }, 0, true).c : WA.tuft(0).c)).setOrigin(27 / 54, 20 / 96).setScale(2).setDepth(K.depth(L.pole[0], L.pole[1]) + 4));
    S.str = [0, 1, 2, 3, 4, 5].map(function (j) { var c = K.IA.cnv(2, 100); K.IA.R(c.g, 0, 0, 1, 100, 0xf4ead0); return K.reg(sc.add.image(0, 0, K.tex('ws-string', c.c)).setOrigin(0.5, 1).setDepth(K.depth(20, 14) + j)); });
    far(1, 'mypole', yq.x, yq.y - 90, 44, 140, { label: 'The kite pole', pri: 4, act: function (z) { K.zsay(z, !has('kite') ? 'The best pole in Highstring, right outside the loft. It is empty. A label: "RESERVED."' : has('wind') ? 'Your kite. It is flying. You made that, out of paper, and it is FLYING.' : 'Your kite, on the best pole in the village, hanging straight down with everybody else\'s. It looks very smart. It looks ready.'); } });
    // washing, stool, lanterns, pines and grass
    S.washKeys = [0, 1, 2].map(function (f) { return K.tex('ws-wash' + f, WA.washing(f).c); }); S.wash2 = K.put('washing', WA.washing(0), L.washing[0], L.washing[1]); var wq = K.iso(L.washing[0], L.washing[1]);
    far(1, 'washing', wq.x + 10, wq.y - 80, 180, 80, { label: 'The washing', pri: 3, act: function (z) { if (has('gk-ask') && !has('gk-sail')) { E().set('gk-sail'); K.sfx('pop'); K.zsay(z, 'Paprika\'s best bedsheet, enormous and very clean. A note is pegged to it: "FOR THE KITE. I KNOW. EVERYBODY KNOWS. BRING IT BACK FOLDED." You take it down, and peg the pegs back up, neatly, in a row.'); return; } K.zsay(z, has('wind') ? ['Flapping, snapping, and bone dry. A pillowcase makes a run for it.', 'There is an empty peg where a sock should be. There is always one.'][(S.waN = ((S.waN == null ? -1 : S.waN) + 1)) % 2] : 'A week\'s washing, all of it wet. It is the same week\'s washing as last week. Drip, it says.'); } });
    K.put('stool', WA.stool(), L.stool[0], L.stool[1]);
    S.lampGlows = L.lamps.map(function (p) { K.put('lantern', WA.lantern(), p[0], p[1]); var q = K.iso(p[0], p[1]); return K.glow(q.x, q.y - 42, 70, 60, '255,210,130'); });
    L.pines.forEach(function (p) { S.leafy.push(K.put('pine' + p[2], WA.pine(p[2]), p[0], p[1])); });
    for (i = 0; i < 90; i++) { var gx = K.IA.h2(i, 71) * 32, gy = K.IA.h2(i, 73) * 22, on = onTop(gx, gy); if (on < 0 || dist(ISL[on], gx, gy) > 0.92 || inHouse(gx, gy, 0.3) || PATHS.some(function (p) { return K.segDist(gx, gy, p) < 0.55; }) || Math.hypot(gx - L.yak[0], gy - L.yak[1]) < 1.8 || Math.hypot(gx - 11.2, gy - 5.3) < 1.8) continue; S.leafy.push(K.put('tuft' + (i % 3), WA.tuft(i % 3), gx, gy)); }
    // the yak, afterwards
    var YK = { frames: { sleep: [WA.yak(0), WA.yak(1)] } }; S.yak = K.creature('yak', YK, L.yak[0], L.yak[1]); var kq = K.iso(L.yak[0], L.yak[1]);
    S.yakZone = K.zone('yak', kq.x, kq.y - 60, 200, 120, { label: 'A cloud yak, asleep', pri: 7, act: function (z) { K.sight('cloud-yak'); S.pet = 1500; K.zsay(z, ['You pat the cloud yak. Your arm goes in up to the elbow. It is warm, and smells of rain. It does not wake up. It does lean.', 'The cloud yak snores. A small breeze goes round the village and comes back. Everybody\'s hat lifts, and settles.', 'Ginkgo has been using it as a hill. It has not noticed. It once slept through an avalanche. It was the avalanche.'][(S.ykN = ((S.ykN == null ? -1 : S.ykN) + 1)) % 3]); } });
    // the step hare
    S.hare = K.creature('hare', { frames: { idle: [WA.hare(0)], jump: [WA.hare(1)] } }, L.hare[0][0], L.hare[0][1]); S.hareLeg = 0; S.hareT = 0;
    S.hare.zone = K.zone('hare', 0, 0, 50, 44, { label: 'A hare in a scarf', pri: 9, act: function (z) { K.sight('step-hare'); K.zsay(z, ['A step hare. It looks at the bridge. It looks at you. It jumps to the next mountain, turns round, and waits, with its eyebrows up.', 'The hare has never used a bridge in its life. It would like that known.'][(S.haN = ((S.haN == null ? -1 : S.haN) + 1)) % 2]); } });
    // the boat, moored at the foot of the steps
    K.put('jetty', WA.jetty(), L.jetty[0], L.jetty[1], K.depth(L.jetty[0], L.jetty[1])); S.boat = K.put('boat', EA.boat(0), L.boat[0], L.boat[1]); S.boatY = S.boat.y; var bp = K.iso(L.boat[0], L.boat[1]);
    K.zone('boat', bp.x, bp.y - 60, 110, 120, { label: 'Your boat', pri: 6, act: function (z) { K.zsay(z, 'All aboard ' + ((GW.Sail && GW.Sail.name()) || 'the boat') + '. Where to?'); if (!GW.Sail || !GW.Sail.choose()) K.home(); } });
    // the folk
    S.who = {}; Object.keys(WA.LOOKS).forEach(function (id) {
      var a = K.walker(id, WA.LOOKS[id], WA.NAMES[id]); a.alpha = 0; a.n = -1; S.who[id] = a;
      a.tap = function (z) { a.talk = 3000; a.n++; if (id === 'skein' && has('gk-ask') && !has('gk-rope')) { E().set('gk-rope'); K.sfx('pop'); K.zsay(z, 'Skein looks at her safety rope. She has not let go of it since she was six. She undoes the knot, one loop at a time, and holds it out. "It\'s a good rope," she says. "It never once had to do anything. That\'s how good it is."'); K.info(id, WA.NAMES[id], WA.ROLES[id], a.act); return; } var st = STORY[id] && a.n % 3 === 1; K.zsay(z, st ? WS.story(id, Math.floor(a.n / 3)) : WS.talk(id, STORY[id] ? (a.n % 3 ? 1 : 0) : a.n)); K.info(id, WA.NAMES[id], WA.ROLES[id], a.act); };
    });
  }

  function skeinAt() { return has('wind') || has('br3') ? 3 : has('br2') ? 2 : has('br1') ? 1 : 0; }
  function tick(K, dt, time) {
    var S = K.S, t = tm(S.t), wind = has('wind'), W = S.who, id;
    S.br.forEach(function (b, j) { b.im.setTexture(b.keys[has(b.k) ? 1 : 0]); b.im.y = b.y + (wind ? Math.round(Math.sin(time * 0.0016 + j * 2) * 2) : 0); });
    S.doorGlow.setAlpha(wind ? 0.35 + 0.15 * Math.sin(time * 0.003) : 0); (S.hglow || []).forEach(function (g) { g.setAlpha(Math.max(S.night, S.dusk) * 0.6); });
    S.clouds.forEach(function (c) { var k = wind ? ((time * 0.00005 * (1 + c.j * 0.2) + c.j * 0.27) % 1) : 0.5; c.im.setPosition(c.x + (wind ? (k - 0.5) * 420 : 0), c.y).setAlpha(wind ? Math.sin(k * Math.PI) : 0.95); });
    S.falls.forEach(function (f, j) { f.setTexture(S.fallKeys[(Math.floor(time / 110) + j) % 3]); });
    S.kites.forEach(function (k) { if (!wind) { k.im.setTexture(k.limp).setPosition(k.x, k.y).setAngle(0); return; } var s = Math.sin(time * 0.0013 + k.j * 1.7); k.im.setTexture(k.up[Math.floor(time / 260 + k.j) % 3]).setPosition(k.x + 56 + s * 9, k.y - 90 + Math.sin(time * 0.0019 + k.j) * 9).setAngle(9 + s * 6); });
    var KA = GW.Kite, sp = KA && has('kite') ? KA.get() : null; S.mine.setVisible(!!sp);
    if (sp) { var f = wind ? Math.floor(time / 260) % 3 : 0, m = Math.sin(time * 0.0011), key = 'ws-my-' + KA.key(sp, f, !wind); K.tex(key, KA.art(sp, f, !wind).c); S.mine.setTexture(key); if (wind) S.mine.setPosition(S.mineAt.x + 74 + m * 10, S.mineAt.y - 300 + Math.sin(time * 0.0017) * 9).setAngle(8 + m * 5); else S.mine.setPosition(S.mineAt.x + 10, S.mineAt.y - 130).setAngle(0); }
    S.str.forEach(function (s, j) { var k = j < 5 ? S.kites[j] : { im: S.mine, x: S.mineAt.x + 10, y: S.mineAt.y - 130 }; if (!k || !wind || (j === 5 && !sp)) { s.setVisible(false); return; } var x0 = k.x - 10, y0 = k.y - 20, x1 = k.im.x, y1 = k.im.y, len = Math.hypot(x1 - x0, y1 - y0); s.setVisible(true).setPosition(x0, y0).setDisplaySize(2, len).setAngle(Math.atan2(x1 - x0, y0 - y1) * 57.3); });
    if (S.flit > 0) S.flit -= dt; var mv = S.flit > 0 ? 1 : 0; S.moth.img.setPosition(S.mothAt.x + mv * Math.sin(time * 0.006) * 18, S.mothAt.y - mv * Math.abs(Math.sin(time * 0.004)) * 20).setTexture(S.moth.keys.idle[S.flit > 0 ? Math.floor(time / 90) % 2 : Math.floor(time / 1700) % 5 === 0 ? 1 : 0]).setDepth(K.depth(13.2, 19.6) + 5);
    S.wash2.setTexture(S.washKeys[wind ? 1 + Math.floor(time / 240) % 2 : 0]);
    S.lampGlows.forEach(function (g, j) { g.setAlpha(Math.max(S.night, S.dusk) * (0.6 + 0.08 * Math.sin(time * 0.004 + j))); });
    if (S.pet > 0) S.pet -= dt; S.yak.img.setVisible(wind).setTexture(S.yak.keys.sleep[Math.floor(time / 1700) % 2]).setAngle(S.pet > 0 ? Math.sin(time * 0.006) * 1.2 : 0); S.yakZone.off = !wind;
    // the hare: sits, then one enormous jump to the next peak
    S.hareT += dt; var H = L.hare, a = H[S.hareLeg], b = H[(S.hareLeg + 1) % 4], hk = clamp((S.hareT - 5200) / 1100, 0, 1), hx = a[0] + (b[0] - a[0]) * hk, hy = a[1] + (b[1] - a[1]) * hk; K.place(S.hare, hx, hy, -Math.sin(hk * Math.PI) * 170); if (hk > 0 && hk < 1) S.hare.img.setDepth(K.depth(30, 20)); S.hare.img.setTexture(hk > 0 && hk < 1 ? S.hare.keys.jump[0] : S.hare.keys.idle[0]).setFlipX(b[0] - b[1] < a[0] - a[1]); S.hare.zone.off = hk > 0; if (hk >= 1) { S.hareT = 0; S.hareLeg = (S.hareLeg + 1) % 4; }
    S.boat.setPosition(S.boat.x, S.boatY + Math.round(Math.sin(time * 0.0011) * (wind ? 3 : 1)));
    S.gk.setVisible(has('gk')); S.gkZone.off = !has('gk'); if (has('gk') && GW.GreatKite) { var gf = Math.floor(time / 300) % 3, gkk = 'ws-gk-' + GW.GreatKite.key(gf), GA = GW.GreatKite.art(gf); K.tex(gkk, GA.c); S.gk.setTexture(gkk).setOrigin(GA.ax / GA.c.width, GA.ay / GA.c.height).setPosition(S.gkAt.x + Math.sin(time * 0.0012) * 5, S.gkAt.y - 164 + Math.sin(time * 0.0017) * 6).setAngle(Math.sin(time * 0.0012) * 3).setDepth(K.depth(16.0, 3.6) + 40); }
    // the folk
    for (id in W) { var p = W[id], on = where(id, t) === 'out'; p.alpha = clamp(p.alpha + (on ? dt : -dt) / 600, 0, 1); if (p.talk > 0) p.talk -= dt; }
    function stand(q, at, face, anim, act) { q.x = at[0]; q.y = at[1]; q.face = face; q.anim = q.talk > 0 ? 'wave' : anim; q.act = act; K.drawWalker(q, time); }
    var sk = skeinAt(); if (S.skWas != null && S.skWas !== sk) W.skein.alpha = 0; S.skWas = sk; stand(W.skein, L.skein[sk], sk === 0 ? 'right' : 'down', sk === 3 ? 'sit' : 'idle', sk === 3 ? 'Sitting on the flattest bit of the island' : 'Not looking at the bridge');
    stand(W.bristle, L.bristle, 'down', 'idle', wind ? 'Looking up, with his mouth open' : 'Holding up a wet finger, hopefully');
    stand(W.persimmon, L.persimmon, 'down', 'idle', 'On the teahouse steps, being right about things');
    stand(W.paprika, L.paprika, 'up', Math.floor(time / 2600) % 3 ? 'idle' : 'sweep', wind ? 'Smelling the clean washing' : 'Glaring at the washing');
    var G = L.ginkgo, gk = (time * 0.00022) % 4, gi = Math.floor(gk), gf = clamp((gk - gi) * 1.6, 0, 1), g0 = G[gi], g1 = G[(gi + 1) % 4], gp = W.ginkgo; gp.x = g0[0] + (g1[0] - g0[0]) * gf; gp.y = g0[1] + (g1[1] - g0[1]) * gf; gp.face = gf < 1 ? K.faceOf(g1[0] - g0[0], g1[1] - g0[1]) : 'down'; gp.anim = gp.talk > 0 ? 'wave' : gf < 1 ? 'walk' : 'idle'; gp.act = 'Helping'; K.drawWalker(gp, time);
  }
  function ambient(K) {
    var S = K.S, t = tm(S.t), am = win(t, 0.20, 0.36), pm = win(t, 0.66, 0.80);
    if (S.night > 0.35) S.wash.setTint(0x1c2458).setAlpha(0.42 * S.night).setBlendMode(0); else if (am) S.wash.setTint(0xffb890).setAlpha(0.14).setBlendMode(0); else if (pm) S.wash.setTint(0xf08a70).setAlpha(0.16).setBlendMode(0); else S.wash.setTint(0xfff0d8).setAlpha(0.04).setBlendMode(0);
  }
  function list(K) { var S = K.S, WA = GW.WindArt; return Object.keys(S.who || {}).filter(function (id) { return S.who[id].alpha > 0.5; }).map(function (id) { return { id: id, name: WA.NAMES[id], role: WA.ROLES[id], activity: S.who[id].act }; }); }
})();
