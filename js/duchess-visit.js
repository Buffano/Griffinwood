/* Griffinwood Village - js/duchess-visit.js  (v22, agent C)  The Slightly Damp Duchess pays the village a morning call
 * Every morning (time of day inside GW.PirateRival.VISIT, about t 0.215-0.385, before the 0.400 duel on Saltfang) the Duchess sails in
 * from the west along the bottom of the harbour, anchors off the south pier, and her dinghy rows the crew to the pier's T-head.
 * Duchess Marisol Drenchwell, Gully Brack and Puddle Splash come ashore: Puddle runs up to read the ferry sign; the Duchess and Gully stroll to
 * the head of the pier and take in the village (Gully holds a very small umbrella over Her Grace; under it, her own very small rain cloud
 * keeps raining). Then back to the dinghy, and the Duchess reverses out of the harbour (with dignity) in time for the duel.
 * Everything is a function of the time of day, so it lines up with js/pirate-rival.js (GW.PirateRival.away(t)): she is never in both places.
 *
 * Plain browser script; attaches GW.DuchessVisit. Load AFTER js/pirate-rival.js and js/pirate-crew.js (looks + ship picture), and after
 * js/visitors.js / js/harbor.js if present. Fails soft: no rival module or no ship picture = no visit; no crew looks = plain stand-ins.
 *
 *   GW.DuchessVisit.install(scene, { getTime, onInfo, onEgg, isFound })   once, in the village scene's create()
 *   GW.DuchessVisit.update(time, delta)     every frame (hidden while an isle, the Rimeveil or an interior is on screen)
 *   GW.DuchessVisit.list()                  crew ashore now, for the villager list: [{ id, name, role, activity }]
 *   GW.DuchessVisit.state()                 { phase, ship: {gx, gy}, ashore, visible }   phase: 'off'|'arrive'|'row-in'|'ashore'|'row-out'|'depart'
 *   GW.DuchessVisit.EGG                     'duchess-umbrella' (a map egg: index.html's onEgg/collectEgg)
 *   GW.DuchessVisit._debug()                internals for tests
 * All art, names and jokes are original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var DV = (GW.DuchessVisit = GW.DuchessVisit || {});
  var EGG = 'duchess-umbrella';
  DV.EGG = EGG;

  var WATER_DROP = 28, SCALE = 2, SHIP_SCALE = 1.6, UI_DEPTH = 950030;
  // the ship sails along a line of constant gx + gy (straight across the screen), bow first from the west; reverses out the same way
  var ANCHOR = { gx: 31.6, gy: 38.4 }, FROM = { gx: 18.6, gy: 51.4 };
  // the dinghy: from the ship's side to the east face of the south pier's T-head; crew step onto the head at STEP
  var BOAT_FROM = { gx: 32.8, gy: 37.3 }, BOAT_AT = { gx: 35.6, gy: 32.95 }, STEP = { gx: 35.25, gy: 31.95 };   // the dinghy ties up off the T-head's south face
  var PIER = [[STEP.gx, STEP.gy], [34.3, 31.9], [34.0, 31.6], [34.0, 29.9]];
  var ROUTES = {
    'duchess-marisol': PIER.concat([[34.3, 29.2], [34.6, 28.6]]),       // to the end of the main deck, looking up at the village
    'gully-brack': PIER.concat([[34.3, 29.2], [34.6, 28.6]]),           // walks beside her (offset), holding the umbrella
    'wren-splash': PIER.concat([[34, 29], [34, 28], [35, 28], [35, 27], [36, 27], [36.35, 27.45]])   // runs ahead to read the ferry sign
  };
  var SPEED = { 'duchess-marisol': 1.5, 'gully-brack': 1.5, 'wren-splash': 3.0 };   // cells per second (a game day is 120 s)
  var LAG = { 'wren-splash': 0, 'duchess-marisol': 0.004, 'gully-brack': 0.0075 };   // Gully walks a step behind her on the narrow pier
  var GULLY_OFF = { gx: 0.33, gy: -0.33 };                                         // beside her, to her right on screen
  var SEATS = { 'wren-splash': -11, 'duchess-marisol': 0, 'gully-brack': 11 };     // seat offsets along the dinghy (art px)
  var NAMES = {
    'duchess-marisol': { name: 'Duchess Marisol Drenchwell', role: 'Captain of the Slightly Damp Duchess (visiting)' },
    'gully-brack': { name: 'Gully Brack', role: 'First mate of the Duchess (visiting; holding the umbrella)' },
    'wren-splash': { name: 'Puddle Splash', role: 'Cabin kid of the Duchess (visiting)' }
  };
  var CREW_IDS = ['wren-splash', 'duchess-marisol', 'gully-brack'];
  var LINES = {
    'duchess-marisol': ['"Griffinwood! Charming. Quaint. Worryingly DRY."', '"Do not mind the cloud. It follows me. We have an understanding."', '"I am here for a towel and to be admired. In that order."', '"Goldmane says this village is cosy. Goldmane says a lot of things."', '"In VELMARROW, my city, it rains only on important people. Here it rains on everybody. How common."', '"Velmarrow has a grand canal, nine bridges and a palace. Your castle is... sweet."', '"Your harbour water goes up and down. Ours does not. Do not ask why. I do not answer that."', '"I keep my crown at home. It has a job to do."'],
    'gully-brack': ['Gully Brack adjusts the umbrella by a careful inch. "Better, Your Grace?" From under it: "No."', '"Lovely fountain you have. Very dry. Her Grace finds that upsetting."', '"I am holding the umbrella. It is my most important job. After the cannons. And the biscuits."'],
    'wren-splash': ['"BRINEHAVEN! SALTFANG! MOURNWHISTLE! I can read ALL of these!"', '"Is that a ferry? Can we race it? Can we? Can we?"', '"I am the lookout. I am looking out. There is a lot of village."']
  };
  var SHIP_LINES = ['From the Slightly Damp Duchess: "Make way! Make WAY! ...There is nobody in the way. Make way anyway!"',
    'The Duchess rides at anchor, dripping gently. Her duck figurehead looks at the village with damp suspicion.',
    'Someone aboard the Duchess is wringing out a flag. It is the third flag today.'];
  var TOWN_LINES = ['From the pier: "Is it raining on just her?"', 'A fisher on the pier, very quietly: "Is that cloud... hers?"', 'From the ferry sign: "Ma\'am, the umbrella is on the wrong side of the cloud."'];
  var EGG_REPLY = ['"It is a VERY small umbrella, Gully." "It is a very small cloud, Your Grace."', '"Gully. It is raining UNDER the umbrella." "Yes, Your Grace. The umbrella is keeping the cloud dry."'];

  var S = null;
  function warn() { if (root.console) console.warn.apply(console, ['[GW.DuchessVisit]'].concat([].slice.call(arguments))); }
  function safe(tag, fn, d) { try { return fn(); } catch (e) { warn(tag, e && e.message ? e.message : e); return d; } }
  function frac(t) { t = Number(t) || 0; return ((t % 1) + 1) % 1; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function iso(gx, gy) { return GW.iso ? GW.iso(gx, gy) : { x: (gx - gy) * 32, y: (gx + gy) * 16 }; }
  function depth(gx, gy) { return GW.depth ? GW.depth(gx, gy) : (gx + gy) * 10; }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function RV() { return GW.PirateRival; }
  function away() {
    return !!((GW.Island && GW.Island.active && GW.Island.active()) || (GW.Rim && GW.Rim.active && GW.Rim.active()) || (GW.Pirate && GW.Pirate.active && GW.Pirate.active()) ||
      (GW.Cay && GW.Cay.active && GW.Cay.active()) || (GW.Forest && GW.Forest.active && GW.Forest.active()) || (GW.Garden && GW.Garden.active && GW.Garden.active()) || (GW.Orchard && GW.Orchard.active && GW.Orchard.active()) || (GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()));
  }

  // ---------------------------------------------------------------- the timeline (all from the time of day)
  function windowOf() { var r = RV(), V = r && r.VISIT; return V ? { a: V.a, b: V.b } : { a: 0.215, b: 0.385 }; }
  function timeline() {
    var W = windowOf(), a = W.a, b = W.b;
    return { a: a, b: b, arr: [a, a + 0.022], rowIn: [a + 0.022, a + 0.036], ashore: [a + 0.036, b - 0.036], rowOut: [b - 0.036, b - 0.022], dep: [b - 0.022, b] };
  }
  function phaseAt(t) {
    var T = timeline(); t = frac(t);
    if (t < T.a || t >= T.b) return { mode: 'off', k: 0 };
    var order = ['arr', 'rowIn', 'ashore', 'rowOut', 'dep'], names = ['arrive', 'row-in', 'ashore', 'row-out', 'depart'];
    for (var i = 0; i < order.length; i++) { var w = T[order[i]]; if (t >= w[0] && t < w[1]) return { mode: names[i], k: (t - w[0]) / (w[1] - w[0]) }; }
    return { mode: 'off', k: 0 };
  }
  function shipAt(ph) {
    var k = ph.mode === 'arrive' ? 1 - (1 - ph.k) * (1 - ph.k) : ph.mode === 'depart' ? 1 - ph.k * ph.k : 1;        // ease out on the way in, ease in reversing out
    return { gx: FROM.gx + (ANCHOR.gx - FROM.gx) * k, gy: FROM.gy + (ANCHOR.gy - FROM.gy) * k, moving: ph.mode === 'arrive' || ph.mode === 'depart' };
  }
  function boatAt(ph) {
    if (ph.mode === 'row-in') { var k = ease(ph.k); return { gx: BOAT_FROM.gx + (BOAT_AT.gx - BOAT_FROM.gx) * k, gy: BOAT_FROM.gy + (BOAT_AT.gy - BOAT_FROM.gy) * k, dir: 1, rowing: true }; }
    if (ph.mode === 'row-out') { var k2 = ease(ph.k); return { gx: BOAT_AT.gx + (BOAT_FROM.gx - BOAT_AT.gx) * k2, gy: BOAT_AT.gy + (BOAT_FROM.gy - BOAT_AT.gy) * k2, dir: -1, rowing: true }; }
    if (ph.mode === 'ashore') return { gx: BOAT_AT.gx, gy: BOAT_AT.gy, dir: 1, rowing: false };
    return null;
  }
  function pathLen(P) { var d = 0; for (var i = 1; i < P.length; i++) d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return d; }
  function alongPath(P, s) {               // the point s cells along P, and the facing there
    for (var i = 1; i < P.length; i++) {
      var dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], L = Math.hypot(dx, dy);
      if (s <= L || i === P.length - 1) { var u = L > 0 ? clamp(s / L, 0, 1) : 1; return { gx: P[i - 1][0] + dx * u, gy: P[i - 1][1] + dy * u, dx: dx, dy: dy }; }
      s -= L;
    }
    return { gx: P[0][0], gy: P[0][1], dx: 0, dy: 1 };
  }
  function facingOf(dx, dy) { return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up'); }   // as js/visitors.js
  // where a crew member is while ashore: walk out, linger, walk back (back in time for the dinghy)
  function crewAshore(id, t) {
    var T = timeline(), w = T.ashore, P = ROUTES[id], Lp = pathLen(P), dur = Lp / (SPEED[id] * 120), lag = LAG[id] || 0;
    var o0 = w[0] + lag, o1 = o0 + dur, b1 = w[1] - lag * 0.5, b0 = b1 - dur;
    if (t < o0) return { gx: P[0][0], gy: P[0][1], face: 'left', anim: 'idle', act: 'Stepping onto the pier', on: false };
    if (t < o1) { var q = alongPath(P, Lp * (t - o0) / dur); return { gx: q.gx, gy: q.gy, face: facingOf(q.dx, q.dy), anim: 'walk', act: 'Walking up the south pier', on: true }; }
    if (t < b0) { var e = P[P.length - 1]; return { gx: e[0], gy: e[1], face: id === 'wren-splash' ? 'up' : 'down', anim: 'idle', act: id === 'wren-splash' ? 'Reading the ferry sign out loud' : id === 'gully-brack' ? 'Holding a tiny umbrella over Her Grace' : 'Taking in the village (it is too dry)', on: true, dwell: true };
    }
    if (t < b1) { var q2 = alongPath(P, Lp * (1 - (t - b0) / dur)); return { gx: q2.gx, gy: q2.gy, face: facingOf(-q2.dx, -q2.dy), anim: 'walk', act: 'Heading back to the dinghy', on: true }; }
    return { gx: P[0][0], gy: P[0][1], face: 'right', anim: 'idle', act: 'Climbing into the dinghy', on: false };
  }

  // ---------------------------------------------------------------- art (original, painted here)
  function cnv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function outline(o, col) {
    var w = o.c.width, h = o.c.height, d = o.g.getImageData(0, 0, w, h).data, hit = [], x, y;
    function op(xx, yy) { return xx >= 0 && yy >= 0 && xx < w && yy < h && d[(yy * w + xx) * 4 + 3] > 100; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { if (d[(y * w + x) * 4 + 3] > 40) continue; if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) hit.push([x, y]); }
    o.g.fillStyle = col || '#2b2140'; hit.forEach(function (q) { o.g.fillRect(q[0], q[1], 1, 1); }); return o;
  }
  var BW = 40, BH = 14;
  // the dinghy, side on, bow to the right: 'back' = the far gunwale and the inside (drawn behind the crew); 'front' = the near hull side
  // and the oars, three frames (oars forward, mid, back) and a fourth with the oars shipped (resting)
  function artDinghy() {
    var back = cnv(BW, BH), fr = cnv(BW * 4, BH), g = back.g, i;
    rect(g, 4, 5, 32, 2, '#5a3a24'); rect(g, 3, 4, 34, 1, '#e8d8b0'); rect(g, 36, 3, 2, 2, '#e8d8b0');          // far gunwale (cream rail)
    rect(g, 5, 7, 30, 2, '#7a5434'); for (i = 8; i < 34; i += 6) rect(g, i, 7, 1, 2, '#5a3a24');             // the inside planks
    outline(back);
    for (var f = 0; f < 4; f++) {
      var q = fr.g, ox = f * BW;
      // near hull side: teal, a purple stripe, cream rail, a raised bow on the right and a little transom on the left
      for (var x = 0; x < 36; x++) {
        var sag = Math.round(Math.pow((x - 18) / 18, 2) * 2), top = 8 - sag, bot = 13 - Math.round(Math.pow((x - 20) / 20, 2) * 3);
        if (x > 31) { top -= (x - 31); }
        rect(q, ox + 2 + x, top, 1, Math.max(1, bot - top), '#2f7a7a');
        rect(q, ox + 2 + x, top, 1, 1, '#e8d8b0'); rect(q, ox + 2 + x, top + 2, 1, 1, '#6a3a8a');
        if (x % 7 === 3) rect(q, ox + 2 + x, top + 3, 1, Math.max(1, bot - top - 3), '#287070');
      }
      rect(q, ox + 2, 7, 2, 5, '#286a6a');
      rect(q, ox + 15, 10, 1, 1, '#f0e0a0'); rect(q, ox + 17, 10, 1, 1, '#f0e0a0'); rect(q, ox + 19, 10, 1, 1, '#f0e0a0');   // "D II", near enough
      // oars from the rowlock (x 22, y 8) down into the water
      if (f < 3) {
        var tip = [[29, 13], [24, 13], [17, 13]][f];
        for (var s = 0; s <= 10; s++) { var u = s / 10, px = Math.round(22 + (tip[0] - 22) * u), py = Math.round(7 + (tip[1] - 7) * u); rect(q, ox + px, py, 1, 1, '#c8a070'); }
        rect(q, ox + tip[0] - 1, tip[1] - 1, 3, 1, '#c8a070');
      } else { rect(q, ox + 8, 7, 22, 1, '#c8a070'); }
      outline({ c: fr.c, g: q });
    }
    return { back: back.c, front: fr.c };
  }
  // the umbrella (held from below right by Gully), a small grey rain cloud under it and the rain under that: f0, f1 (the drops move)
  var UW = 24, UH = 36, U_AX = 8, U_AY = 3;          // anchor: the canopy's centre
  function artUmbrella() {
    var o = cnv(UW * 4, UH), g = o.g;
    for (var f = 0; f < 4; f++) {
      var ox = f * UW, held = f < 2;                    // f0-f1: Gully holds it from beside her; f2-f3: she holds it herself (short handle)
      // the canopy: purple scallops with a teal trim and a little gold tip
      rect(g, ox + 2, 3, 13, 2, '#7a46b0'); rect(g, ox + 4, 2, 9, 1, '#8a5ac8'); rect(g, ox + 6, 1, 5, 1, '#9a6ad0'); rect(g, ox + 8, 0, 1, 1, '#e8c860');
      for (var x = 2; x < 15; x += 3) rect(g, ox + x, 5, 2, 1, '#2f7a7a');
      // the handle: down and to the right, to Gully's hand
      if (held) { for (var s = 0; s <= 24; s++) { var px = Math.round(8 + (18 - 8) * s / 24), py = 5 + s; rect(g, ox + px, py, 1, 1, '#5a3a2a'); } rect(g, ox + 18, 29, 2, 1, '#5a3a2a'); rect(g, ox + 19, 30, 1, 2, '#5a3a2a'); }
      else { rect(g, ox + 14, 5, 1, 21, '#5a3a2a'); rect(g, ox + 13, 26, 2, 1, '#5a3a2a'); rect(g, ox + 8, 5, 6, 1, '#5a3a2a'); }   // a crook to one side, down to her hand
      // the cloud under the canopy
      rect(g, ox + 4, 8, 9, 3, '#b8bcc8'); rect(g, ox + 5, 7, 4, 1, '#c8ccd8'); rect(g, ox + 9, 7, 3, 1, '#c8ccd8'); rect(g, ox + 5, 11, 7, 1, '#9a9eaa');
      rect(g, ox + 5, 8, 2, 1, '#e0e4ee');
      // the rain (two frames)
      [[5, 0], [8, 2], [11, 1], [7, 4], [10, 5]].forEach(function (d, j) { var yy = 13 + ((d[1] + (f % 2) * 3 + j) % 6); rect(g, ox + d[0], yy, 1, 2, '#8ac8f0'); });
    }
    outline(o);
    return o.c;
  }
  function artSpark() { var o = cnv(14, 7), g = o.g; [[3, 0], [3, 6], [0, 3], [6, 3]].forEach(function (p) { rect(g, p[0], p[1], 1, 1, '#fff0a0'); }); rect(g, 2, 2, 3, 3, '#e9bb4c'); rect(g, 3, 1, 1, 5, '#fff0a0'); rect(g, 1, 3, 5, 1, '#fff0a0');
    rect(g, 9, 2, 3, 3, '#e9bb4c'); rect(g, 10, 3, 1, 1, '#fff6d0'); return o.c; }

  // ---------------------------------------------------------------- build
  function tex(key, c) { var sc = S.scene; if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, c); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); } return sc.textures.get(key); }
  function build() {
    var sc = S.scene, R = RV(); if (!R || !R._art || typeof R._art.duchess !== 'function') return false;
    var A = safe('ship', function () { return R._art.duchess(); }, null); if (!A || !A.c) return false;
    S.A = A;
    tex('dv-ship', A.c); if (A.glow) tex('dv-ship-g', A.glow);
    S.ship = sc.add.image(0, 0, 'dv-ship').setOrigin(1 - A.ax / A.c.width, A.ay / A.c.height).setScale(SHIP_SCALE).setFlipX(true).setVisible(false);   // flipped: bow to the east
    // the wake: a fan of foam behind her (to the left while she comes in, to the right while she reverses out)
    var wc = cnv(70, 12); for (var i = 0; i < 70; i++) { var k = i / 70; if ((i * 7) % 3) { wc.g.fillStyle = 'rgba(244,251,255,' + (0.85 * (1 - k)).toFixed(2) + ')'; wc.g.fillRect(i, 6 - Math.round(k * 4 * ((i % 2) ? 1 : -1)), 1, 1); } }
    tex('dv-wake', wc.c);
    S.wake = sc.add.image(0, 0, 'dv-wake').setOrigin(1, 0.5).setScale(2).setVisible(false);
    var d = artDinghy();
    tex('dv-boat-back', d.back);
    var ft = tex('dv-boat-front', d.front); for (i = 0; i < 4; i++) if (!ft.has('f' + i)) ft.add('f' + i, 0, i * BW, 0, BW, BH);
    S.boatBack = sc.add.image(0, 0, 'dv-boat-back').setOrigin(0.5, 1).setScale(SCALE).setVisible(false);
    S.boatFront = sc.add.image(0, 0, 'dv-boat-front', 'f3').setOrigin(0.5, 1).setScale(SCALE).setVisible(false);
    var ut = tex('dv-umbrella', artUmbrella()); for (i = 0; i < 4; i++) if (!ut.has('f' + i)) ut.add('f' + i, 0, i * UW, 0, UW, UH);
    S.umb = sc.add.image(0, 0, 'dv-umbrella', 'f0').setOrigin(U_AX / UW, U_AY / UH).setScale(SCALE).setVisible(false);
    var st = tex('dv-spark', artSpark()); if (!st.has('a')) { st.add('a', 0, 0, 0, 7, 7); st.add('b', 0, 7, 0, 7, 7); }
    S.spark = sc.add.image(0, 0, 'dv-spark', 'a').setScale(2).setVisible(false).setDepth(800999);
    // the crew (looks from js/pirate-crew.js: 'gw-char-<id>' with walk/idle/sit frames); a plain stand-in if missing
    if (GW.PirateCrew && GW.PirateCrew.ensure) safe('crew', function () { GW.PirateCrew.ensure(sc); });
    S.crew = {};
    CREW_IDS.forEach(function (id) {
      var key = 'gw-char-' + id, ok = sc.textures.exists(key);
      if (!ok) { var o = cnv(26, 36); rect(o.g, 9, 12, 8, 22, id === 'duchess-marisol' ? '#2f7a7a' : id === 'gully-brack' ? '#6a3a8a' : '#e8d8b0'); rect(o.g, 10, 4, 6, 8, '#eec4ac'); tex('dv-stand-' + id, o.c); key = 'dv-stand-' + id; }
      var spr = sc.add.sprite(0, 0, key, ok ? 'idle-down-0' : undefined).setOrigin(0.5, 1).setScale(SCALE).setVisible(false);
      S.crew[id] = { id: id, key: key, ok: ok, spr: spr, anim: '', act: '', on: false, gx: 0, gy: 0 };
    });
    // clicks
    function tap(obj, fn) {
      safe('hit', function () {
        obj.setInteractive({ useHandCursor: true });
        obj.on('pointerup', function (p) { if (!S.visible || away()) return; if (p && S.down && Math.hypot(p.x - S.down.x, p.y - S.down.y) > 10) return; fn(); });
      });
    }
    tap(S.ship, function () { say(S.ship.x, S.ship.y - 150, SHIP_LINES[(S.shipN = (S.shipN || 0) + 1) % SHIP_LINES.length], true); info('the-duchess', 'The Slightly Damp Duchess', 'Duchess Marisol\'s ship (visiting)', S.phase === 'arrive' ? 'Sailing in to Griffinwood' : S.phase === 'depart' ? 'Reversing out of the harbour, with dignity' : 'Riding at anchor off the south pier'); });
    CREW_IDS.forEach(function (id) { var c = S.crew[id]; tap(c.spr, function () { var n = (c.n = (c.n || 0) + 1); say(c.spr.x, c.spr.y - 78, LINES[id][(n - 1) % LINES[id].length], true); info(id, NAMES[id].name, NAMES[id].role, c.act); }); });
    tap(S.umb, function () { umbrellaEgg(); });
    tap(S.spark, function () { umbrellaEgg(); });
    if (sc.input && sc.input.on) sc.input.on('pointerdown', function (p) { S.down = { x: p.x, y: p.y }; });
    return true;
  }
  function info(id, name, role, act) { if (S.opts.onInfo) safe('info', function () { S.opts.onInfo({ id: id, name: name, role: role, activity: act || '' }); }); }
  function umbrellaEgg() {
    var d = S.crew['duchess-marisol'];
    say(d.spr.x, d.spr.y - 96, EGG_REPLY[(S.eggN = (S.eggN || 0) + 1) % EGG_REPLY.length], true);
    if (S.opts.onEgg) safe('egg', function () { S.opts.onEgg(EGG); });
    S.found = true;
  }
  function isFound() { if (S.found) return true; var f = S.opts.isFound; return !!(f && safe('found', function () { return f(EGG); }, false)); }
  // one bubble at a time (the village's own cap is 3; this module never adds more than one)
  function say(x, y, text, force) {
    var sc = S.scene; if (!sc.add || !sc.add.text) return;
    if (S.tip && !force) return;
    if (S.tip) safe('tip', function () { S.tip.destroy(); });
    var t = sc.add.text(x, y, text, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f7f1e3', backgroundColor: '#2b2140', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 240 } }).setOrigin(0.5, 1).setDepth(UI_DEPTH);
    S.tip = t; S.tipT = 4200;
  }

  // ---------------------------------------------------------------- per frame
  function place(time) {
    var t = frac(S.getTime()), ph = phaseAt(t), vis = ph.mode !== 'off' && !away();
    S.phase = ph.mode; S.visible = vis;
    // the ship
    var sp = shipAt(ph), p = iso(sp.gx, sp.gy), bob = Math.round(Math.sin(time * 0.0013) * 1.5), d = depth(sp.gx, sp.gy) + 5;
    S.shipGrid = sp;
    S.ship.setPosition(p.x, p.y + WATER_DROP + bob).setDepth(d).setVisible(vis);
    var fade = ph.mode === 'arrive' ? clamp(ph.k * 4, 0, 1) : ph.mode === 'depart' ? clamp((1 - ph.k) * 4, 0, 1) : 1;
    S.ship.setAlpha(fade);
    S.wake.setVisible(vis && sp.moving).setPosition(p.x + (ph.mode === 'depart' ? 80 : -60), p.y + WATER_DROP - 6 + bob).setDepth(d - 1).setFlipX(ph.mode === 'depart').setOrigin(ph.mode === 'depart' ? 0 : 1, 0.5).setAlpha((0.5 + 0.3 * Math.sin(time * 0.004)) * fade);
    // the dinghy and whoever is in it
    var b = boatAt(ph), boatIn = !!b && vis, bp = b ? iso(b.gx, b.gy) : null, bd = b ? depth(b.gx, b.gy) : 0, bbob = Math.round(Math.sin(time * 0.003) * 1);
    S.boatBack.setVisible(boatIn); S.boatFront.setVisible(boatIn);
    if (b) {
      var by = bp.y + WATER_DROP + 4 + bbob;
      S.boatBack.setPosition(bp.x, by - 4).setDepth(bd + 1).setFlipX(b.dir < 0);
      S.boatFront.setPosition(bp.x, by).setDepth(bd + 3).setFlipX(b.dir < 0).setFrame(b.rowing ? 'f' + (Math.floor(time / 260) % 3) : 'f3');
    }
    // the crew: in the dinghy (sitting), ashore (walking the pier), or aboard the ship (hidden)
    var inBoat = ph.mode === 'row-in' || ph.mode === 'row-out', ashore = ph.mode === 'ashore';
    CREW_IDS.forEach(function (id) {
      var c = S.crew[id], st = null;
      if (inBoat && b) st = { boat: true };
      else if (ashore) { st = crewAshore(id, t); if (!st.on) st = { boat: true, waiting: true }; }
      c.on = !!(vis && st && !st.boat);
      if (!vis || !st) { c.spr.setVisible(false); return; }
      if (st.boat) {
        var bp2 = iso((b || { gx: BOAT_AT.gx }).gx, (b || { gy: BOAT_AT.gy }).gy), seat = SEATS[id] * (b && b.dir < 0 ? -1 : 1) * SCALE;
        c.spr.setVisible(true).setPosition(bp2.x + seat, bp2.y + WATER_DROP + 2 + bbob).setDepth(bd + 2).setFlipX(b && b.dir < 0);
        setFrame(c, id === 'gully-brack' && b && b.rowing ? 'sit' : 'sit', 0, time);
        c.act = ph.mode === 'row-in' ? 'Being rowed to the south pier' : ph.mode === 'row-out' ? 'Being rowed back to the Duchess' : 'Waiting in the dinghy';
        c.gx = b ? b.gx : BOAT_AT.gx; c.gy = b ? b.gy : BOAT_AT.gy;
        return;
      }
      var gx = st.gx, gy = st.gy;
      if (id === 'gully-brack') { var kf = sideK(st); gx += GULLY_OFF.gx * kf; gy += GULLY_OFF.gy * kf; c.side = kf; }
      var q = iso(gx, gy);
      c.gx = gx; c.gy = gy; c.act = st.act;
      c.spr.setVisible(true).setFlipX(false).setPosition(q.x, q.y).setDepth(depth(gx, gy) + 4);
      setFrame(c, st.anim, st.face, time);
    });
    // the umbrella and its cloud ride above Her Grace (in the boat too: Gully holds it from the next seat)
    var dm = S.crew['duchess-marisol'], ushow = vis && dm.spr.visible;
    S.umb.setVisible(ushow);
    if (ushow) {
      var seated = !dm.on, ux = dm.spr.x, uy = dm.spr.y - (seated ? 76 : 98), gb = S.crew['gully-brack'], byGully = seated || (gb.on && (gb.side || 0) > 0.7);
      var fl = !!dm.spr.flipX; S.umb.setPosition(ux, uy).setDepth(Math.max(dm.spr.depth, gb.spr.depth) + 2).setFrame('f' + ((byGully ? 0 : 2) + Math.floor(time / 180) % 2)).setFlipX(fl).setOrigin(fl ? 1 - U_AX / UW : U_AX / UW, U_AY / UH);
      var sh = ushow && !isFound();
      S.spark.setVisible(sh).setPosition(ux + 19, uy + 3).setFrame(Math.floor(time / 300) % 2 ? 'a' : 'b').setAlpha(0.6 + 0.4 * Math.abs(Math.sin(time * 0.004)));
    } else S.spark.setVisible(false);
  }
  // Gully steps up beside her once they are off the narrow boardwalk (0 = single file, 1 = beside her)
  var NARROW = pathLen(PIER);
  function sideK(st) { if (st.dwell) return 1; var P = ROUTES['gully-brack'], best = 0, bd = 1e9, s = 0; for (var i = 1; i < P.length; i++) { var L = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); for (var k = 0; k <= 10; k++) { var u = k / 10, d = Math.hypot(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u - st.gx, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u - st.gy); if (d < bd) { bd = d; best = s + L * u; } } s += L; } return clamp((best - NARROW) / (s - NARROW), 0, 1); }
  function setFrame(c, anim, face, time) {
    var spr = c.spr; if (!c.ok) return;
    if (anim === 'sit') { if (c.anim !== 'sit') { safe('stop', function () { spr.anims && spr.anims.stop && spr.anims.stop(); }); spr.setFrame('sit-0'); c.anim = 'sit'; } return; }
    var key = c.id + '-' + anim + '-' + face;
    if (c.anim !== key) { c.anim = key; var sc = S.scene; if (sc.anims && sc.anims.exists && sc.anims.exists(key)) safe('play', function () { spr.play(key, true); }); else spr.setFrame(anim + '-' + face + '-0'); }
  }
  function chatter(dt, t) {
    if (S.tip) { S.tipT -= dt; S.tip.setVisible(S.visible); if (S.tipT < 700) S.tip.setAlpha(Math.max(0, S.tipT / 700)); if (S.tipT <= 0) { safe('tip', function () { S.tip.destroy(); }); S.tip = null; } }
    if (!S.visible) return;
    var T = timeline(), key = Math.floor(frac(t) * 1000);
    // a few lines per visit, at fixed moments: on arrival, while lingering, and from a villager
    var cues = [{ at: T.arr[0] + 0.016, who: 'ship', text: SHIP_LINES[0] }, { at: T.ashore[0] + 0.03, who: 'wren-splash' }, { at: T.ashore[0] + 0.042, who: 'duchess-marisol' }, { at: T.ashore[0] + 0.056, who: 'town' }, { at: T.ashore[1] - 0.02, who: 'gully-brack' }];
    cues.forEach(function (c, i) {
      var tt = frac(t); if (tt < c.at || tt > c.at + 0.008 || S.cued[i] === S.day) return;
      S.cued[i] = S.day;
      if (c.who === 'ship') say(S.ship.x, S.ship.y - 150, c.text);
      else if (c.who === 'town') { var tp = iso(33.2, 29.2); say(tp.x, tp.y - 60, pick(TOWN_LINES)); }
      else { var cr = S.crew[c.who]; if (cr && cr.on) say(cr.spr.x, cr.spr.y - (c.who === 'duchess-marisol' ? 104 : 78), pick(LINES[c.who])); }
    });
    void key;
  }
  function guardDeck(t) {
    // if someone is aboard the Duchess (the 'duchess-deck' room on Saltfang) when she sets off, Gully sets them back on the beach
    var R = RV(); if (!R || !R.away || !GW.Interior || !GW.Interior.isOpen || !GW.Interior.isOpen()) { S.deckWarned = false; return; }
    var cur = safe('cur', function () { return GW.Interior.current(); }, null);
    if (cur === 'duchess-deck' && R.away(t)) {
      if (!S.deckWarned) { S.deckWarned = true; info('gully-brack', 'Gully Brack', 'First mate of the Duchess', 'Gully politely lifts you back onto the beach: "Off to Griffinwood for a towel. Back for the duel!"'); safe('close', function () { GW.Interior.close(); }); }
    } else S.deckWarned = false;
  }

  // ---------------------------------------------------------------- API
  DV.install = function (scene, opts) {
    if (S || !scene) return DV;
    S = { scene: scene, opts: opts || {}, built: false, dead: false, phase: 'off', visible: false, cued: {}, day: 0, lastT: null };
    S.getTime = typeof S.opts.getTime === 'function' ? S.opts.getTime : function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    return DV;
  };
  DV.update = function (time, delta) {
    if (!S || S.dead) return;
    if (!S.built) { S.built = true; if (!safe('build', build, false)) { S.dead = true; return; } }
    var t = frac(S.getTime()), dt = Math.min(250, delta || 16);
    if (S.lastT != null && t < S.lastT - 0.5) S.day++;                 // a new day: the cues may play again
    S.lastT = t;
    safe('place', function () { place(time || 0); });
    safe('chatter', function () { chatter(dt, t); });
    safe('deck', function () { guardDeck(t); });
  };
  DV.list = function () {
    if (!S || !S.crew || !S.visible) return [];
    return CREW_IDS.filter(function (id) { return S.crew[id].on || S.crew[id].spr.visible; }).map(function (id) { return { id: id, name: NAMES[id].name, role: NAMES[id].role, activity: S.crew[id].act }; });
  };
  DV.state = function () { if (!S) return null; return { phase: S.phase, ship: S.shipGrid ? { gx: +S.shipGrid.gx.toFixed(2), gy: +S.shipGrid.gy.toFixed(2) } : null, ashore: CREW_IDS.filter(function (id) { return S.crew && S.crew[id].on; }), visible: S.visible }; };
  DV.phaseAt = phaseAt; DV.timeline = timeline; DV.ROUTES = ROUTES; DV.crewAt = crewAshore;
  DV._debug = function () { return S; };
})();
