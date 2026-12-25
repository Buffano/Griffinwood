/* Griffinwood Village - js/christmas.js  (v52.1)  Christmas
 * From 1 December to 6 January, whenever the season is set to Winter, the village and Griffinwood Quay are dressed for Christmas: a big tree in
 * each, lights between the lamp posts and along every eave on the Quay, wreaths, bows, presents, snowmen, hats (the statue, Smudge, one
 * snowman) and, at night, a sleigh going over. Any other season or date and all of it is put away; nothing else in the game changes.
 *   GW.Christmas.install(scene, { getTime, onInfo })   update(time, delta)   on()   dates(d) -> true in the season
 *   GW.Christmas.always = true   for tests and the preview: any date will do (it still has to be winter)
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), X = (GW.Christmas = {}), S = null, NX = 30000;
  var RED = '#c8303c', REDD = '#8e1f30', REDL = '#ee6a64', GOLD = '#f6c84a', WHITE = '#fbfdff', SHADE = '#c4d4ea', OUT = '#22163a';
  var BULB = ['#ff5a4a', '#ffd24a', '#5ad06a', '#5ab4ff', '#ff8ad0'];
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Christmas:', e && e.message); return null; } }
  X.dates = function (d) { d = d || new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); };
  X.on = function () { return (X.always || X.dates()) && !!safe(function () { return GW.Season.get() === 'winter'; }); };

  // ------------------------------------------------------------------ painting (one art pixel = 2 on the map)
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); return { c: c, g: g, w: w, h: h }; }
  function R(o, x, y, w, h, c) { o.g.fillStyle = c; o.g.fillRect(Math.round(x), Math.round(y), w, h); }
  function disc(o, cx, cy, rx, ry, c) { for (var y = Math.ceil(-ry); y <= ry; y++) { var w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry)))); R(o, cx - w, cy + y, w * 2 + 1, 1, c); } }
  function line(o, c) {                                // a dark edge round whatever has been drawn
    var d = o.g.getImageData(0, 0, o.w, o.h).data, x, y, hit = []; function a(i, j) { return i >= 0 && j >= 0 && i < o.w && j < o.h && d[(j * o.w + i) * 4 + 3] > 60; }
    for (y = 0; y < o.h; y++) for (x = 0; x < o.w; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) hit.push([x, y]);
    hit.forEach(function (p) { R(o, p[0], p[1], 1, 1, c || OUT); }); return o;
  }
  function rng(s) { return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
  function present(o, x, y, w, h, a, b, r) { R(o, x, y, w, h, a); R(o, x + Math.floor(w * 0.62), y, w - Math.floor(w * 0.62), h, b); R(o, x + Math.floor(w / 2) - 1, y, 2, h, r); R(o, x, y, w, 1, WHITE); R(o, x + w / 2 - 3, y - 2, 2, 2, r); R(o, x + w / 2 + 1, y - 2, 2, 2, r); }
  // the tree. big: how many tiers
  function tree(tiers, seed) {
    var H = tiers * 15 + 34, W = tiers * 11 + 40, o = cv(W, H), cx = W >> 1, r = rng(seed), bulbs = [], y0 = 14, t, y;
    var G = ['#1f5a44', '#2c7452', '#3f9462', '#6cba7c'];
    R(o, cx - 4, H - 18, 8, 13, '#7a4a30'); R(o, cx + 1, H - 18, 3, 13, '#5a3424');
    R(o, cx - 9, H - 11, 18, 9, RED); R(o, cx + 3, H - 11, 6, 9, REDD); R(o, cx - 10, H - 12, 20, 2, GOLD);
    for (t = tiers - 1; t >= 0; t--) {                 // bottom tier first, so each one sits over the next
      var top = y0 + t * 15 - (t ? 7 : 0), len = 23, half = 8 + t * 5.4;
      for (y = 0; y < len; y++) {
        var w = Math.round(half * Math.pow((y + 1) / len, 0.8)), yy = top + y;
        for (var x = -w; x <= w; x++) {
          var edge = y > len - 4 && ((x + 60 + t) % 5 < (y - (len - 4))); if (edge) continue;
          var k = 0.55 - x / (w + 1) * 0.42 - y / len * 0.35 + (r() - 0.5) * 0.35;
          R(o, cx + x, yy, 1, 1, k > 0.82 ? G[3] : k > 0.5 ? G[2] : k > 0.2 ? G[1] : G[0]);
          if (y >= len - 6 && r() < 0.42 - x / (w + 1) * 0.3) R(o, cx + x, yy, 1, 1, r() < 0.7 ? WHITE : SHADE);
        }
      }
      for (var q = -half + 3; q < half - 2; q++) {      // a gold garland and its lights, hanging across the tier
        var gy = top + len - 9 + Math.round(3.5 * Math.sin((q / half + 1) * Math.PI / 2)); R(o, cx + q, gy, 1, 1, (Math.round(q) & 1) ? GOLD : '#c8922e');
        if (Math.round(q + 40) % 6 === 0) { R(o, cx + q, gy + 1, 2, 2, BULB[(Math.round(q + 40) / 6 + t) % 5 | 0]); bulbs.push([cx + q + 1, gy + 2]); }
      }
      for (var b = 0; b < t + 1; b++) { var bx = cx + Math.round((b - t / 2) * 9 + (r() - 0.5) * 3), by = top + len - 14 + (b & 1) * 3; disc(o, bx, by, 2, 2, [RED, GOLD, '#5a86d8', '#b06ad8'][(b + t) % 4]); R(o, bx - 1, by - 1, 1, 1, WHITE); }
    }
    line(o);
    var s = [[0, -6, 1, 4], [-1, -3, 3, 2], [-5, -2, 11, 2], [-3, 0, 7, 2], [-3, 2, 2, 2], [2, 2, 2, 2]]; s.forEach(function (p) { R(o, cx + p[0], 9 + p[1], p[2], p[3], GOLD); }); R(o, cx - 1, 7, 3, 2, '#fff2b0');
    return { c: o.c, ax: cx, ay: H - 3, bulbs: bulbs, star: [cx, 8] };
  }
  function presents() {
    var o = cv(74, 26); present(o, 4, 10, 15, 12, '#5a86d8', '#3a5aa8', WHITE); present(o, 21, 14, 12, 9, RED, REDD, GOLD); present(o, 36, 8, 13, 16, '#5ab06a', '#37804c', RED); present(o, 52, 13, 17, 10, '#b06ad8', '#7a44a4', GOLD);
    return { c: line(o).c, ax: 37, ay: 23 };
  }
  function hat(flip) {
    var o = cv(16, 14); R(o, 3, 10, 11, 3, WHITE); R(o, 3, 12, 11, 1, SHADE); R(o, 4, 7, 9, 3, RED); R(o, 5, 5, 8, 2, RED); R(o, 7, 3, 7, 2, RED); R(o, 10, 4, 3, 6, REDD); R(o, 5, 7, 2, 2, REDL); R(o, 12, 4, 2, 3, REDD); disc(o, 13, 8, 1, 1, WHITE);
    line(o); if (!flip) return { c: o.c, ax: 8, ay: 13 };
    var p = cv(16, 14); p.g.translate(16, 0); p.g.scale(-1, 1); p.g.drawImage(o.c, 0, 0); return { c: p.c, ax: 8, ay: 13 };
  }
  function snowman(size, withHat, scarf) {
    var k = size, o = cv(40, 56), cx = 20, b = 52;
    disc(o, cx, b - 9 * k, 11 * k, 9 * k, SHADE); disc(o, cx - 1, b - 10 * k, 10 * k, 8 * k, WHITE); disc(o, cx, b - 23 * k, 7.5 * k, 7 * k, SHADE); disc(o, cx - 1, b - 23.5 * k, 6.5 * k, 6 * k, WHITE);
    R(o, cx - 8 * k, b - 18 * k, 16 * k, 3, scarf); R(o, cx + 3 * k, b - 17 * k, 3, 8 * k, scarf);
    R(o, cx - 4 * k, b - 26 * k, 2, 2, OUT); R(o, cx + 2 * k, b - 26 * k, 2, 2, OUT); R(o, cx - 1, b - 23 * k, 5, 2, '#f08a3a'); R(o, cx - 1, b - 12 * k, 2, 2, OUT); R(o, cx - 1, b - 7 * k, 2, 2, OUT);
    R(o, cx - 17 * k, b - 17 * k, 8 * k, 1, '#6a4630'); R(o, cx - 17 * k, b - 20 * k, 1, 3, '#6a4630'); R(o, cx + 9 * k, b - 16 * k, 8 * k, 1, '#6a4630'); R(o, cx + 16 * k, b - 19 * k, 1, 3, '#6a4630');
    line(o); if (withHat) { var h = hat(); o.g.drawImage(h.c, cx - 9, Math.round(b - 30 * k) - 11); }
    return { c: o.c, ax: cx, ay: b };
  }
  function wreath() {
    var o = cv(15, 16), i; for (i = 0; i < 40; i++) { var a = i / 40 * 6.283; R(o, 7 + Math.cos(a) * 4.6 - 1, 7 + Math.sin(a) * 4.6 - 1, 2, 2, i % 3 ? '#2c7452' : '#4ea468'); }
    [0.4, 1.9, 3.6, 5.2].forEach(function (a, j) { R(o, 7 + Math.cos(a) * 4.6, 7 + Math.sin(a) * 4.6, 1, 1, j & 1 ? GOLD : REDL); }); line(o);
    R(o, 4, 11, 3, 2, RED); R(o, 8, 11, 3, 2, RED); R(o, 7, 11, 1, 2, REDL); R(o, 5, 13, 2, 2, REDD); R(o, 8, 13, 2, 2, REDD); return { c: o.c, ax: 7, ay: 7 };
  }
  function bow() { var o = cv(13, 13); R(o, 1, 2, 4, 4, RED); R(o, 8, 2, 4, 4, RED); R(o, 2, 3, 2, 2, REDD); R(o, 9, 3, 2, 2, REDD); R(o, 5, 3, 3, 3, REDL); R(o, 3, 6, 3, 5, RED); R(o, 7, 6, 3, 5, RED); line(o); return { c: o.c, ax: 6, ay: 5 }; }
  function sleigh() {                                  // two reindeer and a sleigh, very small and a long way up
    var o = cv(92, 30), B = '#7a4a30', D = '#5a3424';
    [6, 28].forEach(function (x, i) { R(o, x + 4, 13, 12, 5, B); R(o, x, 8, 5, 4, B); R(o, x + 3, 10, 4, 5, B); R(o, x + 1, 3, 1, 5, D); R(o, x + 4, 3, 1, 5, D); R(o, x - 1, 4, 2, 1, D); R(o, x + 5, 4, 2, 1, D); R(o, x + 2, 17, 2, 5, D); R(o, x + 6, 17, 2, 6, D); R(o, x + 12, 17, 2, 6, D); R(o, x + 16, 17, 3, 4, D); R(o, x + 16, 12, 2, 2, WHITE); R(o, x + 7, 13, 2, 5, RED); R(o, x - 1, 10, 1, 1, i ? OUT : RED); });
    R(o, 48, 14, 14, 1, GOLD); R(o, 62, 13, 24, 8, RED); R(o, 62, 18, 24, 3, REDD); R(o, 82, 8, 5, 7, RED); R(o, 60, 11, 4, 4, RED); R(o, 60, 23, 28, 1, GOLD); R(o, 65, 21, 1, 2, GOLD); R(o, 81, 21, 1, 2, GOLD); R(o, 58, 21, 2, 2, GOLD);
    disc(o, 77, 9, 5, 5, '#8a6a48'); R(o, 74, 4, 5, 2, '#a8865e'); R(o, 66, 7, 6, 7, RED); R(o, 66, 3, 5, 3, '#f0c8a0'); R(o, 65, 6, 5, 3, WHITE); R(o, 66, 0, 6, 3, RED); R(o, 65, 2, 7, 1, WHITE); line(o);
    return { c: o.c, ax: 46, ay: 15 };
  }
  function bulbTex(i) { var o = cv(5, 6); R(o, 2, 0, 1, 1, OUT); R(o, 1, 1, 3, 4, BULB[i]); R(o, 1, 1, 1, 2, WHITE); return { c: line(o).c, ax: 2, ay: 1 }; }
  function wire(w, h, sag) {                           // one drooping cable, drawn at map size
    var o = cv(Math.abs(w) + 4, Math.abs(h) + sag + 6), n = Math.abs(w), i; for (i = 0; i <= n; i += 2) { var u = i / n, y = (h >= 0 ? u * h : (1 - u) * -h) + sag * 4 * u * (1 - u); R(o, i, y + 1, 2, 2, '#2a4a3a'); } return o.c;
  }

  // ------------------------------------------------------------------ hanging it all up
  function tex(k, c) { var T = S.sc.textures; if (!T.exists(k)) { T.addCanvas(k, c); safe(function () { T.get(k).setFilter(root.Phaser.Textures.FilterMode.NEAREST); }); } S.keys[k] = 1; return k; }
  function put(k, A, x, y, d, sc) { var i = S.sc.add.image(x, y, tex('xm-' + k, A.c)).setOrigin(A.ax / A.c.width, A.ay / A.c.height).setScale(sc || 2).setDepth(d); S.all.push(i); return i; }
  function tap(i, name, lines) {
    var n = 0; safe(function () { i.setInteractive({ useHandCursor: true }); i.on('pointerup', function (p) { if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || S.sc.wasDragged) return; S.o.onInfo('<b>' + name + '</b><br>' + lines[n++ % lines.length]); }); }); return i;
  }
  function glow(x, y, size, c, ph) {
    var k = 'xm-glow-' + c; if (!S.sc.textures.exists(k)) { var o = cv(32, 32), q = o.g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, c); q.addColorStop(0.3, c + '88'); q.addColorStop(1, c + '00'); o.g.fillStyle = q; o.g.fillRect(0, 0, 32, 32); S.sc.textures.addCanvas(k, o.c); } S.keys[k] = 1;
    var i = S.sc.add.image(x, y, k).setDepth(620000).setDisplaySize(size, size).setAlpha(0); safe(function () { i.setBlendMode(root.Phaser.BlendModes.ADD); }); S.all.push(i); S.gl.push({ i: i, ph: ph }); return i;
  }
  function lights(k, a, b, sag, d, step) {             // a string of coloured lights from a to b (map pixels)
    var l = a[0] <= b[0] ? a : b, r = l === a ? b : a, w = r[0] - l[0], h = r[1] - l[1];
    var im = S.sc.add.image(l[0], Math.min(l[1], r[1]), tex('xm-wire-' + k, wire(w, h, sag))).setOrigin(0, 0).setDepth(d); S.all.push(im);
    var n = Math.max(3, Math.round(w / (step || 22)));
    for (var j = 1; j < n; j++) { var u = j / n, x = l[0] + w * u, y = l[1] + h * u + sag * 4 * u * (1 - u), c = (j + k.length + k.charCodeAt(k.length - 1)) % 5; put('bulb' + c, S.bulb[c], x, y, d + 1); glow(x, y + 5, 30, BULB[c], j * 1.7 + c); }
  }
  function bigTree(k, A, x, y, d) {
    var i = put(k, A, x, y, d); A.bulbs.forEach(function (b, j) { if (j % 2 === 0) glow(x + (b[0] - A.ax) * 2, y + (b[1] - A.ay) * 2, 26, BULB[j % 5], j * 1.3); }); glow(x, y + (A.star[1] - A.ay) * 2, 90, '#ffe08a', 0.4); return i;
  }
  function P(gx, gy) { return GW.iso(gx, gy); }
  function block(gx, gy) { safe(function () { var b = S.o.world && S.o.world.blocked, k = gx + ',' + gy; if (b && b.add && !b.has(k)) { b.add(k); S.blocked.push(k); } }); }
  function village() {
    var p = P(21, 10), D = GW.depth;
    tap(bigTree('tree', tree(8, 7), p.x, p.y + 8, D(21, 10) + 6), 'The Griffinwood tree', ['Eight tiers, two hundred lights, and one star that Piet insists on lighting himself.', 'Someone has hung a teaspoon on it. It looks very pleased to be there.', 'It smells of oranges, pine, and somebody\'s wet mittens.']); block(21, 10); block(20, 10); block(21, 9);
    tap(put('gifts', presents(), p.x - 40, p.y + 30, D(21, 10) + 9), 'Presents', ['The blue one says "NELL". So does the red one, in different handwriting. Nell\'s handwriting.', 'You give the green one a gentle shake. It says "Mew".', 'One of them has your name on it. The tag says "NOT YET", and under that, "ALL RIGHT, GO ON THEN". It\'s a very warm pair of socks.']); block(20, 11);
    var L = [[17, 9], [23, 9], [23, 21], [17, 21]].map(function (c) { var q = P(c[0], c[1]); return [q.x, q.y - 92]; });
    [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(function (e, i) { lights('v' + i, L[e[0]], L[e[1]], 26, 610000, 24); });
    (S.o.lamps || []).forEach(function (l) { var q = P(l.gx, l.gy); put('bow', S.bow, q.x, q.y - 62, D(l.gx, l.gy) + 6); });
    [[521, 214], [649, 222], [-615, 252], [-457, 176]].forEach(function (w) { put('wreath', S.wreath, w[0], w[1], 340 + (w[1] > 230 ? 1 : 0)).setScale(w[0] === 649 || w[0] === -457 ? 3 : 2); });
    S.sh = put('hat', S.hat, -280, 672, D(17, 25.5) + 260);
    S.sm = put('hatf', S.hatf, 0, 0, D(36.5, 20.5) + 14);
    var s = P(24, 25); tap(put('snowman', snowman(1, true, '#5a86d8'), s.x, s.y, D(24, 25) + 6), 'A snowman', ['Nell built him. Ser Bram says he is standing guard. He is certainly better at it than Ser Bram.', 'He has a carrot nose, two coal eyes, and a look of quiet confidence.']); block(24, 25);
  }
  function quay() {
    var x = NX - 400, y = 800, d = 500;
    tap(bigTree('qtree', tree(11, 23), x, y, d), 'The Quay tree', ['It came in by boat, lying down. It took nine fishers, one cow, and a great deal of advice from the ducks.', 'The top star is an old ship\'s lantern. You could see it from Brinehaven.', 'All the baubles are net floats, painted by hand. One of them still smells of herring.']);
    tap(put('gifts', S.gifts || presents(), x - 74, y + 14, d + 3), 'Presents', ['Everything on this side is wrapped in old sailcloth. It is the thought that counts, and the knots.', 'One is unmistakably a fish.']);
    tap(put('snowman', snowman(1, true, '#5a86d8'), x + 190, y - 40, d - 30), 'A snowman', ['He is facing the sea. Somebody has given him a little rope to hold.', 'He looks as if he is about to say something about the weather.']);
    tap(put('snowkid', snowman(0.7, false, RED), x + 246, y - 26, d - 29), 'A smaller snowman', ['Half the size and twice the scarf.', 'This one has a turnip nose, because the carrots were for the horse.']);
    // along the front of every roof: left end, corner, right end (map pixels)
    [[[29544, 312], [29615, 346], [29691, 312]], [[29674, 243], [29744, 285], [29821, 246]], [[29802, 180], [29872, 220], [29949, 183]], [[29927, 117], [29997, 156], [30076, 123]],
     [[29702, 394], [29809, 446], [29884, 409]], [[29864, 312], [29967, 364], [30045, 326]], [[30024, 225], [30130, 285], [30205, 246]], [[30450, 305], [30580, 397], [30684, 349]]].forEach(function (h, i) { lights('q' + i + 'a', h[0], h[1], 4, 400 + i, 16); lights('q' + i + 'b', h[1], h[2], 4, 400 + i, 16); });
    [[29647, 357], [29776, 299], [29904, 233], [30032, 171], [29761, 454], [29921, 374], [30080, 292], [30513, 398]].forEach(function (w) { put('wreath', S.wreath, w[0], w[1], 412).setScale(w[0] === 30513 ? 3 : 2); });
    [[29552, 306], [29685, 252], [29938, 104], [29776, 352], [30132, 160], [30325, 226]].forEach(function (w) { put('bow', S.bow, w[0], w[1], 414); });
  }
  function build() {
    S.all = []; S.gl = []; S.keys = {}; S.blocked = []; S.bow = bow(); S.wreath = wreath(); S.hat = hat(); S.hatf = hat(true); S.bulb = [0, 1, 2, 3, 4].map(bulbTex);
    safe(village); safe(quay);
    S.sl = put('sleigh', sleigh(), 0, 0, 640000).setAlpha(0); tap(S.sl, 'Something crossing the sky', ['Very high, very quick, and in a tremendous hurry. You are almost sure somebody waved.']); S.slT = 9000;
    S.snow = 75000; safe(function () { GW.Weather.force('rain'); });       // rain is snow in winter: a good fall of it to begin with, then whatever the weather likes
    S.up = true;
  }
  function down() {
    if (S.snow > 0) { S.snow = 0; safe(function () { if (GW.Weather.state().forced === 'rain') GW.Weather.force(null); }); }
    S.all.forEach(function (i) { safe(function () { i.destroy(); }); }); Object.keys(S.keys).forEach(function (k) { safe(function () { S.sc.textures.remove(k); }); });
    safe(function () { S.blocked.forEach(function (k) { S.o.world.blocked.delete(k); }); }); S.up = false; S.all = S.gl = [];
  }
  X.install = function (scene, o) { S = { sc: scene, o: o || {}, up: false, all: [], gl: [] }; };
  X.up = function () { return !!(S && S.up); };
  X.update = function (time, delta) {
    if (!S) return; var on = X.on(); if (on !== S.up) { if (on) build(); else { down(); return; } } if (!on) return;
    if (S.snow > 0) { S.snow -= delta; if (S.snow <= 0) safe(function () { if (GW.Weather.state().forced === 'rain') GW.Weather.force(null); }); }
    var t = +S.o.getTime() || 0, n = t < 0.18 || t > 0.86 ? 1 : t < 0.26 ? (0.26 - t) / 0.08 : t > 0.72 ? (t - 0.72) / 0.14 : 0, b = 0.28 + 0.72 * Math.min(1, n);
    S.gl.forEach(function (g) { g.i.setAlpha(b * (0.55 + 0.45 * Math.sin(time * 0.003 + g.ph))); });
    if (S.sh) S.sh.setVisible(!safe(function () { return GW.Creatures.griffinNow(); }));      // the statue lends its perch, hat and all
    var r = safe(function () { return GW.Creatures.smudgeHead(); }); if (S.sm) { S.sm.setVisible(!!r); if (r) S.sm.setPosition(r.x, r.y); }
    if (n > 0.4 && S.slT <= 0) { S.slT = 60000; S.slk = 0; } S.slT -= delta;
    if (S.slk != null) {
      S.slk += delta / 14000; var u = S.slk, north = !!safe(function () { return GW.North.active(); }), x0 = (north ? NX : 0) + 900 - u * 1900, y0 = 190 + Math.sin(u * 9) * 18 - u * 60;
      S.sl.setPosition(x0, y0).setAlpha(Math.min(1, u * 8, (1 - u) * 8)); if (u >= 1) { S.slk = null; S.sl.setAlpha(0); }
    }
  };
  // the button shows a tree instead of a snowflake while it lasts
  safe(function () { var ic = GW.Season.icon; GW.Season.icon = function (s) { return (s || GW.Season.get()) === 'winter' && (X.always || X.dates()) ? '\uD83C\uDF84' : ic.apply(GW.Season, arguments); }; });
})();
