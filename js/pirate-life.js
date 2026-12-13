/* Griffinwood Village - js/pirate-life.js  (v19, Saltfang Key: the crew and the creatures)
 * Plain browser script; attaches GW.Pirate.life (alias GW.PirateLife). Load AFTER js/pirate-isle.js, js/sprites.js and js/pirate-crew.js.
 * ORIGINALITY: people are the GW.PirateCrew looks (painted in code); the creatures are drawn here from scratch. Nods are words only.
 *
 * API
 *   GW.Pirate.life.install(scene, { getTime, onInfo(info), onSight(id) })   builds itself once GW.Pirate.ready()
 *   GW.Pirate.life.update(time, delta)     every frame (cheap while the isle is not shown)
 *   GW.Pirate.life.list()                  [{ id, name, role, activity, x, y, hidden }]  the captain and four pirates
 *   GW.Pirate.life.focus(id) / unfocus()   camera follows that pirate (drag to let go); focus returns the info object or null
 *   GW.Pirate.life.inside(door)            ids currently indoors behind 'tavern-door' | 'ship-gangplank' | 'cave-door' | 'lies-door'
 *   GW.Pirate.life.creatures()             [{ id, name, x, y, visible }]  eyepatch-gull, wreck-octopus, lantern-crab
 *   GW.Pirate.life.IDS                     ['eyepatch-gull', 'wreck-octopus', 'lantern-crab']  Bestiary ids reported through opts.onSight
 *   GW.Pirate.life.sighted()               ids reported so far
 * v21: during the cannon duel with the Slightly Damp Duchess (GW.PirateRival.isDuel) the captain, Marla and Pip are aboard at the guns
 *   (plan 'duel'), Cookie and Tarbeard watch from the shore; in the aftermath until t 0.56 (plan 'after') they gloat on the beach.
 *   Only characters with a routine here walk the isle (the Duchess's crew are added to GW.PirateCrew but stay on their own deck).
 *   GW.Pirate.life.bubbleCount(withRival)  bubbles showing (the duel shouts count against the same cap of 3).
 * Routines are by time of day (morning / day / tea / dusk / night). Idle spots never sit on a door (door keep-clear): doors are only
 * used to step inside (the walker fades out there). At most 3 bubbles at once.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var P = (GW.Pirate = GW.Pirate || {});
  var Life = (P.life = GW.PirateLife = P.life || {});
  var SCALE = 2, SPEED = 2.0, SIGHT_MS = 1000, SIGHT_FRAC = 0.6, BUBBLE_MAX = 3, DRAG_PX = 10;
  var IDS = ['eyepatch-gull', 'wreck-octopus', 'lantern-crab'];
  var DOORS = { 'tavern-door': 1, 'ship-gangplank': 1, 'cave-door': 1, 'lies-door': 1 };
  var S = null, OPTS = null;

  function warn() { if (root.console) console.warn.apply(console, ['[GW.Pirate.life]'].concat([].slice.call(arguments))); }
  function safe(tag, fn, dflt) { try { return fn(); } catch (e) { warn(tag, e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e); return dflt; } }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function W() { return P.world; }
  function iso(gx, gy) { return W().iso(gx, gy); }
  function depthAt(gx, gy) { return (gx + gy) * 10; }
  function active() { return !!(P.active && P.active()); }
  function interiorOpen() { return !!(GW.Interior && typeof GW.Interior.isOpen === 'function' && GW.Interior.isOpen()); }
  function band(t) { t = (t >= 0 && t < 1 ? t : ((t % 1) + 1) % 1); if (t >= 0.22 && t < 0.4) return 'morning'; if (t >= 0.4 && t < 0.56) return 'day'; if (t >= 0.56 && t < 0.68) return 'tea'; if (t >= 0.68 && t < 0.82) return 'dusk'; return 'night'; }

  // ---------------------------------------------------------------- routines: each band is a list of tasks the pirate cycles through
  // task: { spot, anim, act, dur:[s0,s1] }  or  { inside: '<door spot>', act }
  var PLANS = {
    roarick: {
      morning: [{ inside: 'ship-gangplank', act: 'At the helm, declaiming at the horizon' }],
      day: [{ spot: 'wanted-front', anim: 'idle', act: 'Admiring his own wanted poster', dur: [10, 16] }, { spot: 'hammock', anim: 'sit', act: 'Resting his eyes (loudly)', dur: [16, 24] }, { spot: 'lookout', anim: 'idle', act: 'Scanning the seas for adventure, or snacks', dur: [8, 12] }],
      tea: [{ inside: 'ship-gangplank', act: 'Taking afternoon tea in the captain\'s cabin' }],
      dusk: [{ spot: 'fire-n', anim: 'wave', act: 'Telling the crew a tale that gets taller by the minute', dur: [14, 20] }, { spot: 'fire-n', anim: 'sit', act: 'Knitting by the fire (fearsomely)', dur: [12, 18] }],
      night: [{ inside: 'ship-gangplank', act: 'Asleep in his cabin, knitting in his lap' }],
      duel: [{ inside: 'ship-gangplank', act: 'At the guns, roaring "BROADSIDE!" (the Duchess is back)' }],
      after: [{ spot: 'scoreboard-front', anim: 'wave', act: 'Correcting the duel scoreboard. In his favour.', dur: [8, 12] }, { spot: 'shore-cheer', anim: 'wave', act: 'Roaring "VICTORY!" at the Duchess. She roars back.', dur: [8, 12] }]
    },
    'bosun-marla': {
      morning: [{ inside: 'ship-gangplank', act: 'Inspecting the cannons on deck' }],
      day: [{ spot: 'rowboat-side', anim: 'sweep', act: 'Tarring the rowboat', dur: [12, 18] }, { spot: 'jetty-end', anim: 'read', act: 'Checking the tide tables (again)', dur: [10, 14] }, { spot: 'beach-3', anim: 'idle', act: 'Keeping one eye on the ferry', dur: [8, 12] }],
      tea: [{ spot: 'barrels', anim: 'read', act: 'Counting barrels. Then recounting them.', dur: [12, 18] }],
      dusk: [{ spot: 'fire-e', anim: 'sit', act: 'Telling everyone what the tide will do tomorrow', dur: [16, 24] }],
      night: [{ inside: 'tavern-door', act: 'Arm-wrestling at the Crooked Cutlass' }],
      duel: [{ inside: 'ship-gangplank', act: 'Loading the cannons (and checking none is full of tea)' }],
      after: [{ spot: 'rowboat-side', anim: 'sweep', act: 'Stitching a knitted patch into the sail. "It is FINE."', dur: [12, 18] }]
    },
    'cookie-flint': {
      morning: [{ inside: 'tavern-door', act: 'Baking hardtack (10% less hard)' }],
      day: [{ spot: 'tavern-front', anim: 'sweep', act: 'Sweeping sand out of the tavern. The sand returns.', dur: [10, 14], win: [0.4, 0.53] }, { inside: 'tavern-door', act: 'Stirring soup behind the bar', win: [0.53, 0.56] }],
      tea: [{ inside: 'tavern-door', act: 'Stirring soup behind the bar' }],
      dusk: [{ spot: 'fire-w', anim: 'sweep', act: 'Stirring the stew pot over the campfire', dur: [16, 24] }],
      night: [{ inside: 'tavern-door', act: 'Serving grog and very old soup' }],
      duel: [{ spot: 'tavern-front', anim: 'wave', act: 'Waving a ladle at the duel: "Mind my chowder!"', dur: [20, 30] }]
    },
    'pip-scuttle': {
      morning: [{ inside: 'ship-gangplank', act: 'Up in the crow\'s nest (looking the wrong way)' }],
      day: [{ spot: 'beach-2', anim: 'water', act: 'Paddling and calling it "swabbing"', dur: [10, 14] }, { spot: 'spit-end', anim: 'idle', act: 'Waving at the lighthouse. It does not wave back.', dur: [8, 12] }, { spot: 'lookout', anim: 'idle', act: 'On lookout (still the wrong way)', face: 'left', dur: [8, 12] }],
      tea: [{ spot: 'beach-4', anim: 'idle', act: 'Practising a scary pirate face', dur: [10, 14] }, { spot: 'headland', anim: 'wave', act: 'Shouting "land ho!" at the land', dur: [8, 10] }],
      dusk: [{ spot: 'fire-s', anim: 'sit', act: 'Listening to the captain\'s tale, wide-eyed', dur: [16, 24] }, { spot: 'palm-shade', anim: 'idle', act: 'Pretending not to be scared of the dark', dur: [8, 12] }],
      night: [{ inside: 'tavern-door', act: 'At the Crooked Cutlass, insisting he is not tired' }],   // v21.1: the tavern shows him at night, so that is where he is
      duel: [{ inside: 'ship-gangplank', act: 'In the crow\'s nest, shouting where every shot lands (mostly the sea)' }],
      after: [{ spot: 'beach-2', anim: 'wave', act: 'Doing a victory dance in the shallows', dur: [8, 12] }, { spot: 'beach-3', anim: 'wave', act: 'Waving rudely at Puddle on the Duchess. Puddle waves back, ruder.', dur: [8, 12] }]
    },
    'old-tarbeard': {
      morning: [{ spot: 'beach-1', anim: 'read', act: 'Drawing a treasure map of a very nice rock', dur: [12, 18] }],
      day: [{ spot: 'wanted-front', anim: 'idle', act: 'Selling maps. Every one leads to the same rock.', dur: [12, 16] }, { spot: 'beach-4', anim: 'read', act: 'Studying a map upside down', dur: [10, 14] }, { spot: 'beach-1', anim: 'sit', act: 'Telling the sea how it used to be', dur: [12, 16] }],
      tea: [{ spot: 'beach-1', anim: 'sit', act: 'Napping with one eye open', dur: [14, 20] }],
      dusk: [{ spot: 'barrels', anim: 'idle', act: 'Muttering about how the plank used to be longer', dur: [14, 20], win: [0.68, 0.76] }, { inside: 'tavern-door', act: 'Nursing a grog at the Crooked Cutlass', win: [0.76, 0.82] }],
      night: [{ inside: 'tavern-door', act: 'Nursing a grog at the Crooked Cutlass' }],
      duel: [{ spot: 'shore-cheer', anim: 'idle', act: 'Taking bets on the duel. Everyone bets on both ships.', dur: [20, 30] }]
    }
  };
  var AFTER_MUTTER = {
    roarick: ['VICTORY!', 'Did you SEE that broadside?', 'A draw is a win, if you roar it.'],
    'bosun-marla': ['It is a patch, not a hole.', 'Knitted. Waterproof. Mostly.'],
    'pip-scuttle': ['We won! I think!', 'Puddle owes me a biscuit!']
  };
  function RVal() { return GW.PirateRival; }
  // v21: the duel and its aftermath come before the time-of-day band, for those who have such a plan
  function modeOf(id, t) {
    var RV = RVal(), pl = PLANS[id] || {}, tt = (t >= 0 && t < 1 ? t : ((t % 1) + 1) % 1);
    try {
      if (RV && RV.phase && pl.duel && RV.phase(tt).mode !== 'moored' && RV.phase(tt).duel === 0) return 'duel';   // the short dusk rematch is watched from the fire
      if (RV && RV.isAfter && pl.after && RV.isAfter(tt) && tt < 0.56) return 'after';
    } catch (e) { /* no rival */ }
    return band(tt);
  }
  Life.modeOf = modeOf;
  var MUTTER = {
    'bosun-marla': ['Low tide at four.', 'Coil it properly.', 'Hmph. Barnacles.'],
    'cookie-flint': ['More salt.', 'Stir, stir, stir.', 'Who ate the ladle?'],
    'pip-scuttle': ['Land ho! ...oh.', 'Is that a whale?', 'Aye aye!'],
    'old-tarbeard': ['In my day...', 'Maps! Maps here!', 'Nice rock, that.'],
    roarick: ['Magnificent.', '*purrs thoughtfully*', 'Where did I leave my scarf?']
  };
  var CREATURE_LINES = {
    'eyepatch-gull': ['A gull with an eyepatch. It gives you a long, one-eyed look.', 'The eyepatch gull. Nobody knows what happened to the other eye. The gull is not telling.'],
    'wreck-octopus': ['An octopus waves from the wreck with three arms. The other five are busy.', 'The wreck octopus. It has moved into the captain\'s cabin and redecorated.'],
    'lantern-crab': ['A crab carrying a tiny lantern. It is trying to help. It is not helping.', 'The lantern crab lights the way along the rocks. The wrong way, mostly. It learned from the lighthouse.']
  };

  // ---------------------------------------------------------------- A* on the isle grid
  function key(a, b) { return a + ',' + b; }
  function free(a, b) { var w = W(); return a >= 0 && b >= 0 && a < w.cols && b < w.rows && !w.blocked.has(key(a, b)); }
  function findPath(a, b) {
    var sx = Math.round(a.gx), sy = Math.round(a.gy), tx = Math.round(b.gx), ty = Math.round(b.gy);
    if (sx === tx && sy === ty) return [];
    var open = [[sx, sy]], came = {}, g = {}, f = {}, k0 = key(sx, sy), it = 0;
    g[k0] = 0; f[k0] = Math.hypot(tx - sx, ty - sy);
    var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (open.length && it++ < 3000) {
      var bi = 0; for (var i = 1; i < open.length; i++) if (f[key(open[i][0], open[i][1])] < f[key(open[bi][0], open[bi][1])]) bi = i;
      var cur = open.splice(bi, 1)[0], ck = key(cur[0], cur[1]);
      if (cur[0] === tx && cur[1] === ty) { var out = []; var kk = ck; while (came[kk]) { var pp = kk.split(','); out.unshift({ gx: +pp[0], gy: +pp[1] }); kk = came[kk]; } return out; }
      for (var d = 0; d < 8; d++) {
        var nx = cur[0] + DIRS[d][0], ny = cur[1] + DIRS[d][1];
        var isT = nx === tx && ny === ty;
        if (!free(nx, ny) && !isT) continue;
        if (d >= 4 && (!free(cur[0] + DIRS[d][0], cur[1]) || !free(cur[0], cur[1] + DIRS[d][1]))) continue;
        var nk = key(nx, ny), ng = g[ck] + (d >= 4 ? 1.414 : 1);
        if (g[nk] == null || ng < g[nk]) { came[nk] = ck; g[nk] = ng; f[nk] = ng + Math.hypot(tx - nx, ty - ny); if (!open.some(function (q) { return q[0] === nx && q[1] === ny; })) open.push([nx, ny]); }
      }
    }
    return null;
  }
  Life.findPath = findPath;

  // ---------------------------------------------------------------- creature art (painted from scratch)
  function cnv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function px(g, x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
  function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function outline(o, col) {
    var w = o.c.width, h = o.c.height, id = o.g.getImageData(0, 0, w, h), d = id.data, hit = [];
    function op(x, y) { return x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 100; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { if (d[(y * w + x) * 4 + 3] > 40) continue; if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) hit.push([x, y]); }
    o.g.fillStyle = col || '#2b2140'; hit.forEach(function (q) { o.g.fillRect(q[0], q[1], 1, 1); });
  }
  // gull: 4 frames 18x14 (0,1 perched, 2,3 flying)
  function paintGull() {
    var FWd = 18, FHd = 14, o = cnv(FWd * 4, FHd);
    for (var f = 0; f < 4; f++) {
      var ox = f * FWd, fly = f >= 2, up = f === 2;
      var g = o.g;
      if (!fly) {
        rect(g, ox + 5, 6 + (f & 1), 8, 4, '#f4f4f8'); rect(g, ox + 11, 3 + (f & 1), 4, 4, '#f4f4f8'); rect(g, ox + 4, 7 + (f & 1), 6, 2, '#9aa0b0');
        rect(g, ox + 2, 7 + (f & 1), 3, 2, '#2a2a34'); px(g, ox + 15, 5 + (f & 1), '#f0c040'); px(g, ox + 16, 5 + (f & 1), '#e0a030');
        rect(g, ox + 12, 4 + (f & 1), 2, 1, '#1a1420'); px(g, ox + 11, 3 + (f & 1), '#1a1420'); px(g, ox + 14, 3 + (f & 1), '#1a1420');      // the eyepatch + strap
        px(g, ox + 8, 11, '#e0a030'); px(g, ox + 10, 11, '#e0a030'); px(g, ox + 8, 12, '#e0a030'); px(g, ox + 10, 12, '#e0a030');
      } else {
        rect(g, ox + 6, 7, 7, 3, '#f4f4f8'); rect(g, ox + 12, 6, 3, 3, '#f4f4f8'); px(g, ox + 15, 7, '#f0c040'); rect(g, ox + 12, 6, 2, 1, '#1a1420');
        if (up) { rect(g, ox + 3, 3, 6, 2, '#9aa0b0'); rect(g, ox + 1, 2, 3, 2, '#2a2a34'); rect(g, ox + 9, 2, 3, 2, '#9aa0b0'); }
        else { rect(g, ox + 3, 10, 6, 2, '#9aa0b0'); rect(g, ox + 1, 11, 3, 2, '#2a2a34'); }
        rect(g, ox + 3, 8, 3, 1, '#2a2a34');
      }
    }
    outline(o);
    return { c: o.c, w: FWd, h: FHd, n: 4 };
  }
  // octopus: 4 frames 22x20 (peek low, peek high, wave a, wave b)
  function paintOcto() {
    var FWd = 22, FHd = 20, o = cnv(FWd * 4, FHd), PK = '#c8586a', PKL = '#e8889a', PKD = '#8a3048';
    for (var f = 0; f < 4; f++) {
      var ox = f * FWd, lift = f === 0 ? 6 : 0, g = o.g;
      rect(g, ox + 7, 4 + lift, 8, 7, PK); rect(g, ox + 6, 6 + lift, 10, 6, PK); rect(g, ox + 8, 3 + lift, 6, 1, PK); rect(g, ox + 8, 4 + lift, 2, 2, PKL);
      rect(g, ox + 8, 8 + lift, 2, 2, '#ffffff'); rect(g, ox + 12, 8 + lift, 2, 2, '#ffffff'); px(g, ox + 9, 9 + lift, '#1a1420'); px(g, ox + 13, 9 + lift, '#1a1420');
      if (f >= 2) {                                                         // an arm waving
        var wy = f === 2 ? 0 : 2;
        rect(g, ox + 16, 9 - wy, 2, 3, PK); rect(g, ox + 17, 6 - wy, 2, 3, PK); rect(g, ox + 18, 4 - wy, 2, 2, PKL); px(g, ox + 17, 8 - wy, PKD);
        rect(g, ox + 3, 9, 3, 2, PK); rect(g, ox + 2, 7, 2, 2, PK);
      }
      rect(g, ox + 5, 12 + lift, 12, 2, PKD);
      for (var i = 0; i < 4; i++) rect(g, ox + 5 + i * 3, 14 + lift, 2, 2 + ((i + f) % 2), PK);
      rect(g, ox + 3, 16, 16, 4, 'rgba(0,0,0,0)');
    }
    outline(o);
    // a ring of foam at the waterline (drawn after the outline so it stays soft)
    for (f = 0; f < 4; f++) for (var x = 3; x < 19; x++) if ((x + f) % 3) px(o.g, f * FWd + x, 17, 'rgba(240,250,255,0.9)');
    return { c: o.c, w: FWd, h: FHd, n: 4 };
  }
  // lantern crab: 4 frames 16x14 (walk a/b, rest, shell) + a lantern dot
  function paintCrab() {
    var FWd = 16, FHd = 14, o = cnv(FWd * 4, FHd), R = '#d8603a', RD = '#9a3a24', RL = '#f08a5a';
    for (var f = 0; f < 4; f++) {
      var ox = f * FWd, g = o.g, step = f === 1 ? 1 : 0;
      rect(g, ox + 4, 7, 8, 4, R); rect(g, ox + 5, 6, 6, 1, RL); rect(g, ox + 5, 10, 6, 1, RD);
      if (f < 3) { px(g, ox + 6, 5, '#1a1420'); px(g, ox + 9, 5, '#1a1420'); px(g, ox + 6, 6, R); px(g, ox + 9, 6, R); }
      for (var i = 0; i < 3; i++) { px(g, ox + 3 - (i === 1 ? step : 0), 9 + i, RD); px(g, ox + 12 + (i === 1 ? step : 0), 9 + i, RD); }
      rect(g, ox + 1, 6, 3, 2, R); rect(g, ox + 12, 6, 3, 2, R);
      if (f < 3) { rect(g, ox + 13, 2, 1, 4, '#3a2a26'); rect(g, ox + 12, 0, 3, 3, '#2b2140'); px(g, ox + 13, 1, '#ffe080'); }   // the lantern on a stick
    }
    outline(o);
    return { c: o.c, w: FWd, h: FHd, n: 4 };
  }
  Life.paint = function () { return { gull: paintGull(), octo: paintOcto(), crab: paintCrab() }; };

  // ---------------------------------------------------------------- build
  function texSheet(sc, keyName, sh) {
    if (!sc.textures.exists(keyName)) {
      sc.textures.addCanvas(keyName, sh.c);
      var t = sc.textures.get(keyName);
      safe('filter', function () { t.setFilter(Phaser.Textures.FilterMode.NEAREST); });
      for (var i = 0; i < sh.n; i++) t.add('f' + i, 0, i * sh.w, 0, sh.w, sh.h);
    }
    return keyName;
  }
  function radial(sc, k, size, stops) {
    if (sc.textures.exists(k)) return k;
    var c = document.createElement('canvas'); c.width = c.height = size; var g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); g.fillStyle = gr; g.fillRect(0, 0, size, size); sc.textures.addCanvas(k, c); return k;
  }
  function makeActor(ch) {
    var sc = S.scene, Wd = 26 * SCALE, H = 36 * SCALE, k = 'gw-char-' + ch.id;
    var a = { id: ch.id, name: ch.name, role: ch.role, ch: ch, px: 0, py: 0, x: 0, y: 0, dir: 'down', path: [], hidden: true, alpha: 0, activity: 'Arriving', task: null, wait: 0, ti: 0, anim: '', headH: H, chatT: 8000 + Math.random() * 12000 };
    var c = sc.add.container(0, 0);
    var shk = radial(sc, 'pir-life-shadow', 32, [[0, 'rgba(34,20,58,0.55)'], [1, 'rgba(34,20,58,0)']]);
    c.add(sc.add.image(0, -2, shk).setDisplaySize(Wd * 0.8, Wd * 0.3));
    if (sc.textures.exists(k)) { a.sprite = sc.add.sprite(0, 0, k, 'idle-down-0').setOrigin(0.5, 1).setScale(SCALE); c.add(a.sprite); }
    else c.add(sc.add.rectangle(0, -H / 2, Wd * 0.5, H, ch.coat || 0x884422));
    safe('hit', function () {
      c.setInteractive(new Phaser.Geom.Rectangle(-Wd / 2, -H, Wd, H), Phaser.Geom.Rectangle.Contains);
      if (c.input) c.input.cursor = 'pointer';
      c.on('pointerup', function (p) { onClick(a, p); });
    });
    c.setVisible(false);
    a.c = c;
    return a;
  }
  function setAnim(a, name) {
    if (!a.sprite || !S.scene.anims) return;
    var k = a.id + '-' + name + (name === 'idle' || name === 'walk' ? '-' + a.dir : '');
    if (!S.scene.anims.exists(k)) k = a.id + '-idle-' + a.dir;
    if (k === a.anim || !S.scene.anims.exists(k)) return;
    a.anim = k; safe('play', function () { a.sprite.play(k, true); });
  }
  function place(a) {
    var q = iso(a.px, a.py); a.x = q.x; a.y = q.y;
    a.c.setPosition(a.x, a.y).setDepth(depthAt(a.px, a.py) + 4).setAlpha(a.alpha);
    a.c.setVisible(active() && !a.hidden && a.alpha > 0.01);
  }
  function spot(id) { return W().spots[id]; }
  function claimedBy(a, sid) { return S.actors.some(function (o) { return o !== a && !o.hidden && o.task && o.task.spot === sid; }); }
  // v21.1: a task with win:[t0,t1] only runs in that part of the band (so the indoor rooms can know exactly who is inside)
  function winTask(plan, t) { var tt = (t >= 0 && t < 1 ? t : ((t % 1) + 1) % 1); for (var i = 0; i < plan.length; i++) { var w = plan[i].win; if (w && tt >= w[0] && tt < w[1]) return i; } return -1; }
  function slotOf(id, t) { var m = modeOf(id, t), pl = (PLANS[id] || {})[m] || []; return m + ':' + winTask(pl, t); }
  // is this pirate behind that door at time t? Exact, from the plans: the rooms (js/interior-pirate.js) ask this
  function presence(id, door, t) {
    var pl = PLANS[id]; if (!pl) return null;
    var plan = pl[modeOf(id, t)] || [], wi = winTask(plan, t);
    if (wi >= 0) return plan[wi].inside === door;
    if (!plan.length) return false;
    return plan.every(function (k) { return k.inside === door; });
  }
  Life.presence = presence;
  function startTask(a, t) {
    var plan = PLANS[a.id][modeOf(a.id, t)], i, task = null, wi = winTask(plan, t);
    if (wi >= 0) { task = plan[wi]; a.ti = wi; }
    else for (i = 0; i < plan.length; i++) { var c = plan[(a.ti + i) % plan.length]; if (c.inside || !claimedBy(a, c.spot)) { task = c; a.ti = (a.ti + i + 1) % plan.length; break; } }
    if (!task) {                                                          // everything taken: any free outdoor spot will do
      var spare = ['beach-1', 'beach-2', 'beach-3', 'beach-4', 'palm-shade', 'headland', 'spit-end', 'lookout'].filter(function (sid) { return !claimedBy(a, sid); });
      task = { spot: spare[0] || plan[0].spot, anim: 'idle', act: plan[0].act, dur: [8, 12] };
    }
    a.task = task; a.activity = task.act;
    if (a.fadeOut && !task.inside) { a.fadeOut = false; a.fadeIn = true; }     // v21: called back out while stepping inside (a plan change mid-walk)
    var target = task.inside ? spot(task.inside) : spot(task.spot);
    if (!target) return;
    if (a.hidden) {                                                       // coming out of a door (or arriving): appear at the nearest door spot
      var door = a.lastDoor || (a.id === 'roarick' || a.id === 'pip-scuttle' ? 'ship-gangplank' : 'tavern-door');
      if (task.inside === door) { a.wait = 1e9; return; }                // already in there
      var ds = spot(door);
      // v21.1: one at a time through a door (three pirates used to step off the gangplank stacked on top of each other)
      var busy = S.actors.some(function (o) { return o !== a && !o.hidden && Math.hypot(o.px - ds.gx, o.py - ds.gy) < 1.2; });
      if (busy || (S.doorT[door] != null && S.clock - S.doorT[door] < 1400)) { a.retry = 350 + Math.random() * 450; return; }
      S.doorT[door] = S.clock;
      a.px = ds.gx; a.py = ds.gy; a.hidden = false; a.alpha = 0; a.fadeIn = true;
    }
    var path = findPath({ gx: a.px, gy: a.py }, target);
    a.path = path || [{ gx: target.gx, gy: target.gy }];
    a.goingIn = task.inside || null;
    a.wait = 0;
  }
  function tickActor(a, dt, t) {
    var b = modeOf(a.id, t), sl = slotOf(a.id, t);
    if (a.band !== b || a.slot !== sl) { a.band = b; a.slot = sl; a.ti = 0; if (!a.path.length || a.wait > 1e8) a.wait = 0; else a.wait = Math.min(a.wait, 0); a.forceNew = true; }
    if (a.fadeIn) { a.alpha = Math.min(1, a.alpha + dt / 450); if (a.alpha >= 1) a.fadeIn = false; }
    if (a.fadeOut) { a.alpha = Math.max(0, a.alpha - dt / 450); if (a.alpha <= 0) { a.fadeOut = false; a.hidden = true; } }
    if (a.path.length) {
      var n = a.path[0], dx = n.gx - a.px, dy = n.gy - a.py, d = Math.hypot(dx, dy), st = SPEED * dt / 1000;
      if (d <= st) { a.px = n.gx; a.py = n.gy; a.path.shift(); }
      else { a.px += dx / d * st; a.py += dy / d * st; var sx = dx - dy, sy = (dx + dy) / 2; a.dir = Math.abs(sx) > Math.abs(sy) * 1.2 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
      setAnim(a, 'walk');
      if (!a.path.length) {
        if (a.goingIn) { a.lastDoor = a.goingIn; a.fadeOut = true; a.wait = 1e9; a.activity = a.task.act; }
        else { var sp = spot(a.task.spot); a.dir = a.task.face || (sp && sp.facing) || 'down'; a.wait = 1000 * (a.task.dur[0] + Math.random() * (a.task.dur[1] - a.task.dur[0])); }
      }
    } else if (!a.hidden && !a.fadeOut && a.task && !a.task.inside) {
      setAnim(a, a.task.anim || 'idle');
      a.wait -= dt;
      if (a.wait <= 0 || a.forceNew) { a.forceNew = false; startTask(a, t); }
      a.chatT -= dt;
      if (a.chatT <= 0) { a.chatT = (a.band === 'after' ? 6000 : 14000) + Math.random() * 16000; if (onScreen(a.x, a.y - 40)) bubble(a, pick((a.band === 'after' && AFTER_MUTTER[a.id]) || MUTTER[a.id] || ['...']), 2600); }
    } else if (a.hidden || a.wait > 1e8) {
      if (a.retry > 0) { a.retry -= dt; if (a.retry <= 0) { a.retry = 0; startTask(a, t); } }
      else if (a.forceNew || !a.task) { a.forceNew = false; startTask(a, t); }
    } else if (!a.task) startTask(a, t);
    place(a);
    if (a.bub) { a.bub.life -= dt; if (a.bub.life <= 0 || a.hidden) { safe('bub', function () { a.bub.t.destroy(); }); a.bub = null; } else a.bub.t.setPosition(a.x, a.y - a.headH - 6).setAlpha(Math.min(1, a.bub.life / 400)).setVisible(active() && !interiorOpen()); }
  }

  // ---------------------------------------------------------------- bubbles, sighting, focus, input
  function bubbleCount(noRival) { var n = S.actors.filter(function (a) { return a.bub; }).length; S.critters.forEach(function (c) { if (c.bub) n++; }); if (!noRival) { try { var RV = RVal(); if (RV && RV.bubbles) n += RV.bubbles(); } catch (e) { /* none */ } } return n; }
  function bubble(o, text, ms) {
    if (!S.scene.add || !S.scene.add.text) return;
    if (!o.bub && bubbleCount() >= BUBBLE_MAX) return;
    if (o.bub) safe('bub', function () { o.bub.t.destroy(); });
    var t = S.scene.add.text(o.x, o.y - (o.headH || 40) - 6, text, { fontFamily: 'Georgia, serif', fontSize: '12px', color: '#2b2140', backgroundColor: '#fbf4e2', padding: { x: 6, y: 3 }, align: 'center', wordWrap: { width: 200 } });
    t.setOrigin(0.5, 1).setDepth(950020);
    o.bub = { t: t, life: ms || 3200 };
  }
  function onScreen(x, y) { var cam = S.scene.cameras && S.scene.cameras.main, wv = cam && cam.worldView; return !wv || (x > wv.x && x < wv.x + wv.width && y > wv.y && y < wv.y + wv.height); }
  function viewFrac(r, wv) { var ix = Math.max(0, Math.min(r.x + r.w, wv.x + wv.width) - Math.max(r.x, wv.x)), iy = Math.max(0, Math.min(r.y + r.h, wv.y + wv.height) - Math.max(r.y, wv.y)); return (ix * iy) / Math.max(1, r.w * r.h); }
  function sight(id) {
    if (S.sighted[id]) return; S.sighted[id] = true;
    if (OPTS && typeof OPTS.onSight === 'function') safe('onSight', function () { OPTS.onSight(id); });
  }
  function infoOf(a) { return { id: a.id, name: a.name, role: a.role, activity: a.activity, x: a.x, y: a.y, gx: a.px, gy: a.py, hidden: a.hidden }; }
  function isDrag(p) { if (S.drag) return true; return !!(p && S.down && typeof p.x === 'number' && Math.hypot(p.x - S.down.x, p.y - S.down.y) > DRAG_PX); }
  function onClick(a, p) {
    if (isDrag(p) || !active() || interiorOpen() || a.hidden) return;
    bubble(a, pick(a.ch.lines || ['Arr.']), 3600);
    focus(a.id);
    if (OPTS && OPTS.onInfo) safe('onInfo', function () { OPTS.onInfo(infoOf(a)); });
  }
  function focus(id) {
    if (!S || !S.ready) return null;
    var k = String(id == null ? '' : id).toLowerCase(), a = S.actors.filter(function (o) { return o.id === k || o.name.toLowerCase() === k; })[0];
    if (!a) return null;
    S.focus = { a: a, zooming: true };
    return infoOf(a);
  }
  function tickFocus(dt) {
    var f = S.focus, cam = S.scene.cameras && S.scene.cameras.main;
    if (!f || !cam) return;
    var a = f.a;
    if (a.hidden) { var ds = spot(a.lastDoor || 'tavern-door'); if (ds) { var q = iso(ds.gx, ds.gy); a = { x: q.x, y: q.y, headH: 60 }; } }
    var k = 1 - Math.exp(-dt / 260), hw = num(cam.width, 0) / 2, hh = num(cam.height, 0) / 2, zz = num(cam.zoom, 1);
    var tx = a.x - hw, ty = a.y - a.headH * 0.5 - hh;
    if (cam.worldView && cam.worldView.width) { tx = a.x - cam.worldView.width / 2 - (cam.width - cam.worldView.width) / 2; ty = a.y - a.headH * 0.5 - cam.worldView.height / 2 - (cam.height - cam.worldView.height) / 2; }
    cam.scrollX = num(cam.scrollX, 0) + (tx - num(cam.scrollX, 0)) * k;
    cam.scrollY = num(cam.scrollY, 0) + (ty - num(cam.scrollY, 0)) * k;
    if (f.zooming && typeof cam.setZoom === 'function') { var z = zz + (2.4 - zz) * k; if (Math.abs(2.4 - z) < 0.01) { cam.setZoom(2.4); f.zooming = false; } else cam.setZoom(z); }
  }
  function wireInput() {
    var inp = S.scene.input; if (!inp || typeof inp.on !== 'function') return;
    inp.on('pointerdown', function (p) { S.drag = false; S.down = { x: num(p && p.x, 0), y: num(p && p.y, 0) }; });
    inp.on('pointermove', function (p) { if (!p || !p.isDown || S.drag || !S.down) return; if (Math.hypot(p.x - S.down.x, p.y - S.down.y) > DRAG_PX) { S.drag = true; S.focus = null; } });
    inp.on('wheel', function () { if (S.focus) S.focus.zooming = false; });
  }

  // ---------------------------------------------------------------- creatures
  function critterHit(r, w, h) {
    safe('hit', function () {
      r.spr.setInteractive();
      r.spr.on('pointerup', function (p) {
        if (isDrag(p) || !active() || interiorOpen() || !r.visible) return;
        sight(r.id);
        r.n = (r.n || 0) + 1; var ls = CREATURE_LINES[r.id];
        bubble(r, ls[(r.n - 1) % ls.length], 3800);
        if (OPTS && OPTS.onInfo) safe('onInfo', function () { OPTS.onInfo({ id: r.id, name: r.name, role: 'Creature of Saltfang Key', activity: r.activity || 'Being itself' }); });
      });
    });
    void w; void h;
  }
  function buildCritters() {
    var sc = S.scene, PT = Life.paint(), wr = W().wrecks || [];
    var gk = texSheet(sc, 'pir-gull', PT.gull), ok = texSheet(sc, 'pir-octo', PT.octo), ck = texSheet(sc, 'pir-crab', PT.crab);
    // the eyepatch gull hops between perches on the wrecks and the palm tops
    var perches = wr.filter(function (w) { return w.perch; }).map(function (w) { return { x: w.perch.x, y: w.perch.y, d: 600000 }; });
    [[13, 13], [19, 6]].forEach(function (q) { var p = iso(q[0], q[1]); perches.push({ x: p.x + 4, y: p.y - 120, d: (q[0] + q[1]) * 10 + 6 }); });
    var gull = { id: 'eyepatch-gull', name: 'Eyepatch gull', perches: perches, at: 0, x: perches[0] ? perches[0].x : 0, y: perches[0] ? perches[0].y : 0, wait: 6000, fly: null, headH: 26, visible: true, activity: 'Keeping one eye on things' };
    gull.spr = sc.add.sprite(gull.x, gull.y, gk, 'f0').setOrigin(0.5, 1).setScale(SCALE).setDepth(600000).setVisible(false);
    critterHit(gull);
    // the wreck octopus peeks out beside the sunken stern
    var stern = wr.filter(function (w) { return w.id === 'stern'; })[0], op = stern ? { x: stern.x - 70, y: stern.y + 26 } : iso(4, 20);
    var octo = { id: 'wreck-octopus', name: 'Wreck octopus', x: op.x, y: op.y, t: 0, phase: 'down', wait: 5000, headH: 30, visible: false, activity: 'Peeking out of the wreck' };
    octo.spr = sc.add.sprite(op.x, op.y, ok, 'f0').setOrigin(0.5, 1).setScale(SCALE).setDepth(stern ? stern.img.depth + 1 : 500).setVisible(false);
    critterHit(octo);
    // the lantern crab walks the spit by night
    var crab = { id: 'lantern-crab', name: 'Lantern crab', route: [[6.6, 15.0], [5.4, 15.6], [3.6, 15.8], [2.2, 15.0], [1.8, 13.6], [2.4, 12.4]], seg: 0, u: 0, dirn: 1, x: 0, y: 0, headH: 24, visible: false, activity: 'Lighting the way (the wrong way)' };
    crab.spr = sc.add.sprite(0, 0, ck, 'f0').setOrigin(0.5, 1).setScale(SCALE).setVisible(false);
    var lk = radial(sc, 'pir-crab-glow', 32, [[0, 'rgba(255,236,160,1)'], [0.4, 'rgba(255,200,110,0.45)'], [1, 'rgba(255,180,90,0)']]);
    crab.glow = sc.add.image(0, 0, lk).setBlendMode((root.Phaser && Phaser.BlendModes && Phaser.BlendModes.ADD) || 1).setDepth(900110).setDisplaySize(60, 40).setVisible(false);
    critterHit(crab);
    S.critters = [gull, octo, crab];
  }
  function tickCritters(time, dt) {
    var n = P.nightK ? P.nightK() : 0, on = active(), i;
    var gull = S.critters[0], octo = S.critters[1], crab = S.critters[2];
    // gull
    if (gull && gull.perches.length) {
      if (gull.fly) {
        var f = gull.fly; f.u += dt / f.ms; var u = Math.min(1, f.u);
        gull.x = f.a.x + (f.b.x - f.a.x) * u; gull.y = f.a.y + (f.b.y - f.a.y) * u - Math.sin(u * Math.PI) * 60;
        gull.spr.setFrame('f' + (2 + (Math.floor(time / 120) % 2))).setFlipX(f.b.x < f.a.x).setDepth(700000);
        if (u >= 1) { gull.fly = null; gull.wait = 9000 + Math.random() * 9000; gull.spr.setDepth(f.b.d); }
      } else {
        gull.spr.setFrame('f' + (Math.floor(time / 700) % 2));
        gull.wait -= dt;
        if (gull.wait <= 0 && gull.perches.length > 1) { var nx = (gull.at + 1 + Math.floor(Math.random() * (gull.perches.length - 1))) % gull.perches.length; gull.fly = { a: gull.perches[gull.at], b: gull.perches[nx], u: 0, ms: 2600 }; gull.at = nx; }
      }
      gull.spr.setPosition(gull.x, gull.y).setVisible(on);
      gull.visible = on;
    }
    // octopus: hidden, rises, waves, sinks
    if (octo) {
      octo.wait -= dt;
      if (octo.wait <= 0) {
        if (octo.phase === 'down') { octo.phase = 'peek'; octo.wait = 1400; }
        else if (octo.phase === 'peek') { octo.phase = 'wave'; octo.wait = 2600; }
        else if (octo.phase === 'wave') { octo.phase = 'sink'; octo.wait = 900; }
        else { octo.phase = 'down'; octo.wait = 9000 + Math.random() * 9000; }
      }
      var fr = octo.phase === 'peek' || octo.phase === 'sink' ? 0 : octo.phase === 'wave' ? 2 + (Math.floor(time / 260) % 2) : 0;
      octo.visible = on && octo.phase !== 'down';
      octo.spr.setFrame('f' + fr).setPosition(octo.x, octo.y + (octo.phase === 'sink' ? 6 : 0)).setVisible(octo.visible).setAlpha(octo.phase === 'sink' ? 0.6 : 1);
    }
    // lantern crab: by night only
    if (crab) {
      var night = n > 0.45;
      crab.visible = on && night;
      if (night) {
        var r = crab.route, a = r[crab.seg], b = r[crab.seg + crab.dirn] || r[crab.seg];
        var L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; crab.u += dt / 1000 * 0.45 / L;
        if (crab.u >= 1) { crab.u = 0; crab.seg += crab.dirn; if (crab.seg <= 0 || crab.seg >= r.length - 1) { crab.dirn = -crab.dirn; crab.seg = Math.max(0, Math.min(r.length - 1, crab.seg)); } a = r[crab.seg]; b = r[crab.seg + crab.dirn] || a; }
        var gx = a[0] + (b[0] - a[0]) * crab.u, gy = a[1] + (b[1] - a[1]) * crab.u, q = iso(gx, gy);
        crab.x = q.x; crab.y = q.y;
        crab.spr.setPosition(q.x, q.y).setDepth(depthAt(gx, gy) + 3).setFrame('f' + (Math.floor(time / 180) % 2)).setFlipX(b[0] - b[1] < a[0] - a[1]);
        crab.glow.setPosition(q.x + 6, q.y - 22).setAlpha(0.7 + 0.3 * Math.sin(time * 0.01));
      }
      crab.spr.setVisible(crab.visible); crab.glow.setVisible(crab.visible);
    }
    // sighting
    var cam = S.scene.cameras && S.scene.cameras.main, wv = cam && cam.worldView;
    for (i = 0; i < S.critters.length; i++) {
      var c = S.critters[i];
      if (S.sighted[c.id] || interiorOpen()) { c.seen = 0; continue; }
      var okv = !!(wv && wv.width > 0 && c.visible && viewFrac({ x: c.x - 16, y: c.y - 28, w: 32, h: 28 }, wv) >= SIGHT_FRAC);
      c.seen = okv ? (c.seen || 0) + dt : 0;
      if (c.seen >= SIGHT_MS) sight(c.id);
      if (c.bub) { c.bub.life -= dt; if (c.bub.life <= 0 || !c.visible) { safe('bub', function () { c.bub.t.destroy(); }); c.bub = null; } else c.bub.t.setPosition(c.x, c.y - c.headH - 4).setAlpha(Math.min(1, c.bub.life / 400)); }
    }
  }

  function build() {
    var sc = S.scene;
    safe('crew', function () { if (GW.PirateCrew && GW.PirateCrew.ensure) GW.PirateCrew.ensure(sc); });
    var chars = ((GW.PirateCrew && GW.PirateCrew.CHARACTERS) || []).filter(function (ch) { return !!PLANS[ch.id]; });   // v21: the Duchess's crew stay aboard
    S.actors = chars.map(function (ch) { return makeActor(ch); });
    S.actors.forEach(function (a) { a.hidden = true; a.lastDoor = (a.id === 'roarick' || a.id === 'pip-scuttle') ? 'ship-gangplank' : 'tavern-door'; });
    safe('critters', buildCritters);
    safe('input', wireInput);
    if (P.on) P.on(function (ev) { if (ev === 'leave') S.focus = null; S.actors.forEach(place); });
    S.ready = true;
  }

  // ---------------------------------------------------------------- public
  Life.IDS = IDS.slice();
  Life.install = function (scene, opts) {
    if (S) return Life;
    S = { scene: scene, actors: [], critters: [], sighted: {}, ready: false, focus: null, doorT: {}, clock: 0 };
    OPTS = opts || {};
    S.getTime = typeof OPTS.getTime === 'function' ? OPTS.getTime : function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    if (P.ready && P.ready()) safe('build', build);
    return Life;
  };
  Life.update = function (time, delta) {
    if (!S) return;
    if (!S.ready) { if (P.ready && P.ready()) safe('build', build); if (!S.ready) return; }
    var dt = Math.min(200, num(delta, 16)), t = S.getTime();
    // the routines keep running while the isle is off screen (cheaply), so the crew are where they should be on arrival
    S.slow = (S.slow || 0) + dt;
    if (!active()) { if (S.slow < 500) return; dt = S.slow; S.slow = 0; }
    else S.slow = 0;
    S.clock = (S.clock || 0) + dt;
    safe('actors', function () { S.actors.forEach(function (a) { tickActor(a, dt, t); }); });
    if (active()) { safe('critters', function () { tickCritters(time, dt); }); safe('focus', function () { tickFocus(dt); }); }
    else S.critters.forEach(function (c) { if (c.spr) c.spr.setVisible(false); if (c.glow) c.glow.setVisible(false); });
  };
  Life.bubbleCount = function (withRival) { return S && S.ready ? bubbleCount(!withRival) : 0; };
  Life.list = function () { if (!S || !S.ready) return []; return S.actors.map(infoOf); };
  Life.focus = function (id) { return focus(id); };
  Life.unfocus = function () { if (S) S.focus = null; };
  Life.inside = function (door) { if (!S || !S.ready) return []; return S.actors.filter(function (a) { return a.hidden && a.task && a.task.inside === door; }).map(function (a) { return a.id; }); };
  Life.creatures = function () { if (!S || !S.ready) return []; return S.critters.map(function (c) { return { id: c.id, name: c.name, x: c.x, y: c.y, visible: !!c.visible }; }); };
  Life.sighted = function () { return S ? Object.keys(S.sighted) : []; };
  Life._state = function () { return S; };
})();
