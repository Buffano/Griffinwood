/* Griffinwood Village - js/roadtrip.js  (v31)  The road to Velmarrow, shared by every road map
 * GW.RoadTrip holds what the road maps have in common:
 *   - the order of the maps (Thistledown Way = GW.Road, the Sallow Flats = GW.Flats, the Rumbleback Mesas = GW.Mesa)
 *   - hop(from, 'west'|'east'): leave one road map and walk into the next, behind a fade with a travel card ("Day 2: ...")
 *   - the cross-map schedule, so nobody is on two maps at once: Pim Everything works one map a day (pimMap), Tibbs rides
 *     the whole road and back (tibbs(map, t)), and the wild horse herd grazes the Flats or the Mesas (herdMap)
 *   - homeVB: the village camera bounds, kept when you first step through the West Gate, restored when you go home
 *   - kit(cfg): a road map engine (ground, zones, tips, walkers, creatures, Pim and Tibbs, enter/leave) that GW.Flats and
 *     GW.Mesa are built from. Thistledown Way (js/westroad.js, v30) keeps its own engine and uses the schedule and hop().
 * Plain browser script. Needs js/island-art.js, js/wood-art.js, js/westroad-art.js. Fails soft everywhere. All original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var RT = (GW.RoadTrip = GW.RoadTrip || {});
  var ORDER = RT.ORDER = ['Road', 'Flats', 'Mesa', 'Canal'];   // v32: Velmarrow's Grand Canal at the end of the road
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return a <= b ? t >= a && t < b : t >= a || t < b; }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.RoadTrip]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }
  RT._u = { clamp: clamp, sstep: sstep, tm: tm, win: win, safe: safe };

  // ---------- the cross-map schedule ----------
  RT.pimMap = function (day) { return ['Road', 'Flats', 'Mesa', 'Mossback', 'Bellmeadow'][((day | 0) % 5 + 5) % 5]; };   // v38: five days now   // v37: Pim works one map a day: Road, Flats, Mesa, Mossback Rise...                       // Pim works one map a day: Road, Flats, Mesa, Road...
  RT.herdMap = function (day) { return ((day | 0) % 3 + 3) % 3 === 2 ? 'Mesa' : 'Flats'; };     // the herd is on the Flats, except every third day
  var TIBBS = { Road: { w: [0.26, 0.34], e: [0.74, 0.82] }, Flats: { w: [0.34, 0.42], e: [0.66, 0.74] }, Mesa: { w: [0.42, 0.50], e: [0.58, 0.66] }, Canal: { w: [0.50, 0.54], e: [0.54, 0.58] }, Mossback: { w: [0.82, 0.86], e: [0.86, 0.90] } };   // v37: the evening post, north   // v32: in the city, gate to post office and back
  RT.TIBBS = TIBBS;
  RT.tibbs = function (map, t) {                     // { dir: -1 riding west (east end to west end), +1 riding east; k: 0..1 along the map } or null
    var s = TIBBS[map]; if (!s) return null; t = tm(t);
    if (t >= s.w[0] && t < s.w[1]) return { dir: -1, k: (t - s.w[0]) / (s.w[1] - s.w[0]) };
    if (t >= s.e[0] && t < s.e[1]) return { dir: 1, k: (t - s.e[0]) / (s.e[1] - s.e[0]) };
    return null;
  };
  RT.tibbsWhere = function (t) {                     // where Tibbs is right now, for the villager lists
    for (var i = 0; i < ORDER.length; i++) if (RT.tibbs(ORDER[i], t)) return ORDER[i];
    if (RT.tibbs('Mossback', t)) return 'Mossback';
    return 'Griffinwood';
  };
  // v32: the Duchess's crew (Gully Brack, Puddle Splash) take shore leave in Velmarrow 0.76-0.86, between the dusk duel's aftermath and
  //   Gully's night watch; js/interior-pirate2.js keeps them off the deck then, so nobody is in two places at once
  RT.crewAshore = function (t) { return win(t, 0.76, 0.92); };          // v35: shore leave on the Grand Canal 0.76-0.86, then they walk Her Grace home to the Crown, 0.86-0.92
  RT.crewAtCrown = function (t) { return win(t, 0.86, 0.92); };
  RT.rainHush = function () { var h = GW.rainHushAt; return h && Date.now() - h < 20000 ? 0.35 + 0.65 * (Date.now() - h) / 20000 : 1; };   // v36: the rain softens after the Bargain is found
  RT.duchessHome = function (t) { return win(t, 0.86, 0.20); };        // v35: at the Crown whenever she is not aboard (her cabin is empty 0.86-0.20)
  RT.catMap = function (day) { return ['Canal', 'OldQ', 'Heights', null][((day | 0) % 4 + 4) % 4]; };   // v34: four days: Canal, Old Quarter, Heights, away    // Pocket, the black cat: the Grand Canal, the Old Quarter (v33), then away
  RT.dayIndex = function (sc) { try { return sc.dayCount != null ? sc.dayCount : Math.floor((sc.time && sc.time.now || 0) / 600000); } catch (e) { return 0; } };
  RT.LOOK = {
    pim: { id: 'pim', style: 'beret', hat: 0x8a2a4a, coat: 0x3a6a5a, skin: 0xd8a07a, hair: 0x9a9aa4, accent: 0xf0cc30, sleeve: 0xd8c8a8, pants: 0x5a4a3a, shoe: 0x3a2a20 },
    tibbs: { id: 'tibbs', style: 'cap', hat: 0x6a3a1a, coat: 0x2f5a8a, skin: 0xe8b890, hair: 0x8a4a20, accent: 0xc8a060, sleeve: 0x2f5a8a, pants: 0x2a3a5a, shoe: 0x2a1c14 }
  };

  // ---------- the maps and moving between them ----------
  RT.maps = RT.maps || {};
  RT.register = function (name, mod) { RT.maps[name] = mod; };
  function mod(n) { return n === 'Road' ? GW.Road : RT.maps[n] || GW[n]; }
  RT.mod = mod;
  var DISTRICTS = RT.DISTRICTS = ['OldQ', 'Heights', 'Crown', 'Sunken'];
  var RIDES = { 'Mesa>Canal': 'down', 'Canal>Mesa': 'up', 'OldQ>Mesa': 'up', 'Heights>Mesa': 'up', 'Crown>Mesa': 'up', 'Sunken>Mesa': 'up' };   // v33.2: hops that go by cable car               // v33: Velmarrow districts beyond the Grand Canal (off the road's line)
  RT.current = function () { var all = ORDER.concat(DISTRICTS); for (var i = 0; i < all.length; i++) { var m = mod(all[i]); if (m && m.active && m.active()) return all[i]; } return null; };
  RT.onRoad = function () { return !!RT.current(); };
  var CARDS = {
    'Road>Flats': ['Day 2 · The Sallow Flats', 'The sun is enormous out here.'],
    'Flats>Mesa': ['Day 3 · The Rumbleback Mesas', 'The ground starts arguing with the sky.'],
    'Mesa>Flats': ['Back across the Sallow Flats', 'The road home is shorter. It knows the way.'],
    'Flats>Road': ['Back to Thistledown Way', 'Trees again. They look pleased to see you.'],
    'Mesa>Canal': ['Velmarrow \u00b7 The Grand Canal', 'By cable car. Your stomach arrives a moment later.'],
    'Canal>Mesa': ['Back up to the Rumbleback Mesas', 'The rain waves you off, then gives up and stays.'],
    'OldQ>Mesa': ['Back up to the Rumbleback Mesas', 'The rain waves you off, then gives up and stays.'],
    'Heights>Mesa': ['Back up to the Rumbleback Mesas', 'The bells ring you out of town. Slightly wrong. Fondly.'],
    'Crown>Mesa': ['Back up to the Rumbleback Mesas', 'The guards salute. A drop of rain salutes too.'],
    'Orchard>Mossback': ['Day 1 \u00b7 Mossback Rise', 'The air smells of pine and something faintly singed.'],
    'Mossback>Orchard': ['Back down to Applecross Hill', 'The windmill waves. The goats do not.'],
    'Mossback>Bellmeadow': ['Day 2 \u00b7 Bellmeadow', 'Above the pines, the meadows. Somewhere, a great many bells.'],
    'Bellmeadow>Mossback': ['Back down to Mossback Rise', 'Into the pines, and the smell of pancakes.'],
    'Bellmeadow>Corkscrew': ['Day 3 \u00b7 The Corkscrew', 'The road runs out at a wall of rock. Look up.'],
    'Corkscrew>GateHall': ['Day 4 \u00b7 The Gate Hall', 'You climb the Corkscrew. All of it. Brannoc does not offer to help.'],
    'Deeps>Star': ['Day 6 \u00b7 The Star Chamber', 'Up the Old Flue, a thousand more steps. It gets warmer with every one.'],
    'Star>Deeps': ['Back down the Old Flue', 'Down into the warm and the ring of hammers.'],
    'Hold>Orchard': ['Down the mountain by goat-cart', 'Three goats, three hats, one very fast cart. Applecross Hill!'],
    'Orchard>GateHall': ['Up the mountain by goat-cart', 'The goats know the way. The goats always know the way.'],
    'GateHall>Deeps': ['Day 5 \u00b7 The Forge Deeps', 'A thousand steps down. Thank you, Ketil.'],
    'Deeps>GateHall': ['Back up to the Gate Hall', 'A thousand steps up. Ketil, why.'],
    'GateHall>Corkscrew': ['Back down the Corkscrew', 'Down and down. The rocks say hello. Then sorry.'],
    'Corkscrew>Bellmeadow': ['Back down to Bellmeadow', 'The bells again. The rocks wave goodbye. (Rocks cannot wave.)'],
    'Sunken>Mesa': ['Back up to the Rumbleback Mesas', 'Up out of the water, through the city, and into the sky.'],
    'Canal>Sunken': ['Velmarrow \u00b7 The Sunken Ward', 'Down the low passage, ducking under the old arch. The water comes up to meet you. Politely.'],
    'Sunken>Canal': ['Velmarrow \u00b7 The Grand Canal', 'Up the low passage, back to the wide water and the gondolas.'],
    'OldQ>Sunken': ['Velmarrow \u00b7 The Sunken Ward', 'Through the lanes, along the Canal and down the low passage.'],
    'Heights>Sunken': ['Velmarrow \u00b7 The Sunken Ward', 'Down the long steps, along the Canal and down the low passage.'],
    'Crown>Sunken': ['Velmarrow \u00b7 The Sunken Ward', 'Down the royal lane, along the Canal and down the low passage.'],
    'Sunken>OldQ': ['Velmarrow \u00b7 The Old Quarter', 'Up the low passage, along the Canal and into the crooked lanes.'],
    'Sunken>Heights': ['Velmarrow \u00b7 Cathedral Heights', 'Up the low passage, across the Canal and up the long steps.'],
    'Sunken>Crown': ['Velmarrow \u00b7 The Crown', 'Up the low passage, along the Canal and up the royal lane.'],
    'Canal>Crown': ['Velmarrow \u00b7 The Crown', 'Up the royal lane, under the banners. The rain gets heavier. Somebody important must be near.'],
    'Crown>Canal': ['Velmarrow \u00b7 The Grand Canal', 'Back down the royal lane to the wide water.'],
    'OldQ>Crown': ['Velmarrow \u00b7 The Crown', 'Through the lanes, along the Grand Canal and up the royal lane.'],
    'Heights>Crown': ['Velmarrow \u00b7 The Crown', 'Down the long steps, across the Grand Canal and up the royal lane.'],
    'Crown>OldQ': ['Velmarrow \u00b7 The Old Quarter', 'Down the royal lane, along the Canal and into the crooked lanes.'],
    'Crown>Heights': ['Velmarrow \u00b7 Cathedral Heights', 'Down the royal lane, across the Canal and up the long steps.'],
    'OldQ>Heights': ['Velmarrow \u00b7 Cathedral Heights', 'Up the long steps. The bells are practising. So is the choir.'],
    'Heights>OldQ': ['Velmarrow \u00b7 The Old Quarter', 'Down the long steps. The bells wave you off, wrongly.'],
    'Canal>Heights': ['Velmarrow \u00b7 Cathedral Heights', 'Through the lanes and up the long steps. The bells are practising.'],
    'Heights>Canal': ['Velmarrow \u00b7 The Grand Canal', 'Down the long steps and through the lanes, to the wide water.'],
    'Canal>OldQ': ['Velmarrow \u00b7 The Old Quarter', 'The lanes are crooked. So, slightly, are you.'],
    'OldQ>Canal': ['Velmarrow \u00b7 The Grand Canal', 'Straight back to the wide water. It feels almost rude.'],
    'gondola>OldQ': ['By gondola to the Old Quarter', 'Fennimore sings all the way. You arrive slightly damp, knowing all nine verses.'],
    'gondola>Canal': ['By gondola to the Grand Canal', 'Fennimore comes round for you, singing verse ten. There is no verse ten.']
  };
  RT.CARDS = CARDS;
  RT.lastCard = null;
  RT.card = function (title, line) {
    RT.lastCard = title + ' / ' + line;
    if (typeof document === 'undefined' || !document.body) return;
    safe('card', function () {
      var d = RT._cardEl;
      if (!d) {
        d = RT._cardEl = document.createElement('div');
        d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;z-index:9000;opacity:0;transition:opacity .45s;font-family:Georgia,serif;text-align:center;padding:0 24px';
        d.innerHTML = '<div style="color:#f0c860;font-size:26px;letter-spacing:1px"></div><div style="color:#f3e3bb;font-size:17px;margin-top:10px;font-style:italic"></div>';
        document.body.appendChild(d);
      }
      d.children[0].textContent = title; d.children[1].textContent = line;
      d.style.opacity = '1';
      clearTimeout(RT._cardT); RT._cardT = setTimeout(function () { d.style.opacity = '0'; }, 1500);
    });
  };
  function sceneOf() { var m = mod('Road'); try { return (m && m._state && m._state().scene) || RT.scene || null; } catch (e) { return RT.scene || null; } }
  RT.busy = false;
  RT.hop = function (from, dir) {                    // walk off one road map into the next
    var i = ORDER.indexOf(from), to = DISTRICTS.indexOf(from) >= 0 && dir === 'east' ? 'Mesa' : ORDER[i + (dir === 'west' ? 1 : -1)];
    return RT.hopTo(from, to, null, dir === 'west' ? 'east' : 'west');
  };
  // v33: hop between any two maps (the road's line, or Velmarrow's districts). card: a CARDS key (default from>to); start: the
  //   arriving map's cfg.start key ('east', 'west', or a district's own, such as 'oldq' or 'gondola')
  RT.hopTo = function (from, to, cardKey, start) {
    var A = mod(from), B = mod(to);
    if (RT.busy || !A || !B || !B.enter || from === to) return false;
    if (B.ready && !B.ready()) return false;
    // v33.2: between the Mesas and Velmarrow, ride the cable car first (GW.CableRide), then hop as usual
    var ride = RIDES[from + '>' + to];
    if (ride && !RT._noRide && GW.CableRide && GW.CableRide.play) {
      RT.busy = true;
      GW.CableRide.play(ride, function () { RT.busy = false; RT._noRide = true; try { RT.hopTo(from, to, cardKey, start); } finally { RT._noRide = false; } });
      return true;
    }
    var sc = sceneOf(), cam = sc && sc.cameras && sc.cameras.main, done = false, card = CARDS[cardKey || (from + '>' + to)];
    RT.busy = true;
    function swap() {
      if (done) return; done = true;
      if (card) RT.card(card[0], card[1]);             // v52: the card goes up first, and the map is built behind it
      RT.whenBuilt(B, to, !!card, arrive);
    }
    function arrive() {
      safe('hop-leave', function () { A.leave({ fade: false, hop: true }); });
      safe('hop-enter', function () { B.enter({ fade: false, hop: true, from: start || 'east' }); });
      root.setTimeout(function () { safe('fadeIn', function () { if (cam && cam.fadeIn) cam.fadeIn(650, 0, 0, 0); }); RT.busy = false; }, card ? 1300 : 200);
    }
    if (!cam || !cam.fadeOut) { swap(); return true; }
    safe('fadeOut', function () { cam.fadeOut(300, 0, 0, 0, function (c, pr) { if (pr >= 1) swap(); }); });
    root.setTimeout(swap, 520);
    return true;
  };
  // v52: the "on the way" sign. Building a map holds everything up for a moment; whenBuilt() lets the sign (or the travel card) be drawn first.
  var WAIT = { Road: 'Lacing up your boots&hellip;', Orchard: 'Up past the windmill&hellip;', Garden: 'Mind the moss&hellip;', Flats: 'Shaking the sand out&hellip;', Mesa: 'Mind the edge&hellip;', Canal: 'Putting up an umbrella&hellip;', OldQ: 'Asking for directions, twice&hellip;', Heights: 'Quite a lot of steps&hellip;', Crown: 'Wiping your feet&hellip;', Sunken: 'Holding your breath&hellip;',
    Mossback: 'Up through the pines&hellip;', Bellmeadow: 'Counting goats&hellip;', Corkscrew: 'Round, and round, and round&hellip;', GateHall: 'Somebody large is finding the key&hellip;', Deeps: 'Down, and warmer&hellip;', Star: 'Nearly at the top&hellip;',
    Crossways: 'The moles are nearly ready&hellip;', Glowcap: 'Letting your eyes get used to it&hellip;', OldStreets: 'Somebody is lighting the way&hellip;', Founders: 'Mind the step. It is an old one&hellip;', MillLane: 'The cart is nearly here&hellip;',
    Emberdown: 'Following the feather&hellip;', Windsteps: 'Untangling the kite string&hellip;', HighSteps: 'Do not look down&hellip;', Aerie: 'Hold on to the feathers&hellip;', Embermarch: 'Mind the long grass&hellip;', Lanternfall: 'Up the steps&hellip;', HighPools: 'Up some more steps&hellip;', LongTable: 'Laying the table&hellip;', TallGarden: 'Watering the flowers&hellip;' };
  RT.sign = function (text) {
    safe('sign', function () { var w = document.getElementById('gw-wait'); if (!w) return; if (text) w.innerHTML = text; w.style.display = text ? 'block' : 'none'; });
  };
  RT.whenBuilt = function (M, name, carded, fn) {
    if (!M || !M.built || M.built()) { fn(); return; }
    if (!carded) RT.sign(WAIT[name] || 'On the way&hellip;');
    root.setTimeout(function () { try { fn(); } finally { if (!carded) RT.sign(null); } }, carded ? 140 : 60);
  };
  // v52: maps are put away once you have been gone a while: the one you are on stays, and the last RT.KEEP you visited
  RT.KEEP = 2;
  var recent = [];
  RT.visited = function (name) { recent = recent.filter(function (n) { return n !== name; }); recent.unshift(name); RT.tidySoon(); };
  RT.tidySoon = function () { clearTimeout(RT._tidyT); RT._tidyT = root.setTimeout(RT.tidy, 2500); };
  RT.tidy = function () {
    if (RT.busy) { RT.tidySoon(); return 0; }
    var kept = 0, gone = 0;
    recent.slice().forEach(function (n) {
      var M = GW[n]; if (!M || !M.putAway || !M.built() || M.active()) return;
      if (kept < RT.KEEP) { kept++; return; }
      if (M.putAway()) { gone++; recent = recent.filter(function (q) { return q !== n; }); }
    });
    if (gone) (GW.artForget || []).forEach(function (f) { safe('forget', f); });      // the painters let go of their copies; anything still in use is kept by whoever is using it
    return gone;
  };
  RT.recent = function () { return recent.slice(); };
  // take a map's pictures out of memory, unless something still on the screen (here, in the village or in an open room) is wearing one
  RT.dropPictures = function (sc, keys) {
    var used = {}, n = 0;
    function look(list) { (list || []).forEach(function (o) { if (!o) return; if (o.texture && o.texture.key) used[o.texture.key] = true; if (o.list) look(o.list); }); }
    safe('used', function () { var all = sc.sys && sc.sys.game && sc.sys.game.scene && sc.sys.game.scene.scenes; (Array.isArray(all) ? all : [sc]).forEach(function (q) { if (q && q.children && Array.isArray(q.children.list)) look(q.children.list); }); });
    Object.keys(keys).forEach(function (k) { if (/^rt-/.test(k) || used[k]) return; safe('drop', function () { if (sc.textures.exists(k)) { sc.textures.remove(k); n++; } }); });
    return n;
  };
  RT.homeView = function (cam) {                     // back in front of the West Gate, with the village bounds
    if (!cam) return;
    var vb = RT.homeVB || { x: -1056, y: -480, w: 2432, h: 1680 };
    cam.setBounds(vb.x, vb.y, vb.w, vb.h); cam.centerOn((-0.25 - 19) * 32 + 70, (19 - 0.25) * 16 + 40);
  };

  // =====================================================================================================================
  // kit(cfg): a road map engine. cfg = { name, OX, COLS, ROWS, ROAD, prefix, title, role, blurb, amb, rumour,
  //   ground(K, u, v, px, py, hp) -> [color, mask]   (mask 1 = path/feature, 2 = no snow)
  //   build(K), tick(K, dt, time), list(K) -> [rows], lift(K, gx, gy) -> px, season(K, s), ambient(K), clear(K),
  //   snow: 0..1 (how much frost in winter), start: { east: [gx, gy], west: [gx, gy] } }
  // =====================================================================================================================
  RT.kit = function (cfg) {
    var M = {}, IA = null, WA = null, WR = null;
    var OX = cfg.OX, OY = 0, COLS = cfg.COLS || 28, ROWS = cfg.ROWS || 18, ROAD = cfg.ROAD, PF = cfg.prefix + '-';
    var BOUNDS = cfg.BOUNDS || { x: OX - 720, y: -320, w: 1760, h: 1220 };
    var DEPTH = { ground: -1100, snow: -1099, shadow: -450, pool: 900020, glow: 900100, tint: 900005, tag: 950015 };
    var S = { active: false, ready: false, opts: {}, night: 0, dusk: 0, t: 0.3, objs: [], zones: [] };
    var K = { S: S, M: M, cfg: cfg, OX: OX, COLS: COLS, ROWS: ROWS, ROAD: ROAD, BOUNDS: BOUNDS, DEPTH: DEPTH, clamp: clamp, sstep: sstep, tm: tm, win: win, safe: safe, RT: RT };
    M.active = function () { return !!S.active; };
    M.ready = function () { return !!S.ready; };
    M._state = function () { return S; };
    M._K = K;

    function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
    function depth(gx, gy) { return (gx + gy) * 10; }
    function lift(gx, gy) { return cfg.lift ? cfg.lift(K, gx, gy) || 0 : 0; }
    K.iso = iso; K.depth = depth; K.lift = lift;
    function reg(o) { S.objs.push(o); return o; }
    function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
    function tex(key, canvas) {
      var sc = S.scene;
      if (S.keys) S.keys[key] = true;                  // v52: so they can be put away with the map
      if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, canvas); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
      return key;
    }
    function putAt(key, P, x, y, d) { return reg(S.scene.add.image(x, y, tex(PF + key, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(d)); }
    function put(key, P, gx, gy, d) { var p = iso(gx, gy); return putAt(key, P, p.x, p.y, d == null ? depth(gx, gy) + 1 : d); }
    function radial(key, size, stops) {
      if (S.scene.textures.exists(key)) return key;
      var c = document.createElement('canvas'); c.width = c.height = size;
      var g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
      g.fillStyle = gr; g.fillRect(0, 0, size, size);
      S.scene.textures.addCanvas(key, c);
      return key;
    }
    function glow(x, y, w, h, rgb, d) {
      var key = radial('rt-glow-' + rgb.replace(/,/g, '-'), 64, [[0, 'rgba(' + rgb + ',0.9)'], [0.45, 'rgba(' + rgb + ',0.35)'], [1, 'rgba(' + rgb + ',0)']]);
      return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(d == null ? DEPTH.glow : d));
    }
    function pool(x, y, w, h, rgb) {
      var key = radial('rt-pool-' + rgb.replace(/,/g, '-'), 128, [[0, 'rgba(' + rgb + ',0.55)'], [0.5, 'rgba(' + rgb + ',0.2)'], [1, 'rgba(' + rgb + ',0)']]);
      return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setAlpha(0));
    }
    function shadow(gx, gy, w, h) {
      var key = radial('rt-shadow', 96, [[0, 'rgba(24,14,10,0.55)'], [0.6, 'rgba(24,14,10,0.28)'], [1, 'rgba(24,14,10,0)']]);
      var p = iso(gx, gy); return reg(S.scene.add.image(p.x, p.y, key).setDisplaySize(w, h || w * 0.45).setDepth(DEPTH.shadow));
    }
    function segDist(u, v, pts) {
      var best = 99;
      for (var i = 0; i + 1 < pts.length; i++) {
        var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        var d = Math.hypot(u - a[0] - dx * k, v - a[1] - dy * k); if (d < best) best = d;
      }
      return best;
    }
    function roadAt(s) { s = clamp(s, 0, ROAD.length - 1); var i = Math.min(ROAD.length - 2, Math.floor(s)), k = s - i, a = ROAD[i], b = ROAD[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    function nearestS(x, y) { var best = 0, bd = 99; for (var s = 0; s <= ROAD.length - 1; s += 0.1) { var p = roadAt(s), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = s; } } return best; }
    Object.assign(K, { reg: reg, BM: BM, tex: tex, put: put, putAt: putAt, radial: radial, glow: glow, pool: pool, shadow: shadow, segDist: segDist, roadAt: roadAt, nearestS: nearestS });

    // ---------- ground ----------
    function paintGround() {
      var W = BOUNDS.w / 2, H = BOUNDS.h / 2, o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data, mask = new Uint8Array(W * H);
      var X0 = (BOUNDS.x - OX) / 2, Y0 = (BOUNDS.y - OY) / 2, px, py;
      K.gw = W; K.gh = H;
      for (py = 0; py < H; py++) for (px = 0; px < W; px++) {
        var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, hp = IA.h2(px, py);
        var r = cfg.ground(K, u, v, px, py, hp), col = r[0], m = r[1] || 0;
        var k = (py * W + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255; mask[py * W + px] = m;
      }
      o.g.putImageData(id, 0, 0);
      return { c: o.c, mask: mask, w: W, h: H };
    }
    function buildGround() {
      var G = K.G = paintGround(), sc = S.scene;
      reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex(PF + 'ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
      var w = IA.cnv(G.w, G.h), id = w.g.createImageData(G.w, G.h), d = id.data, dens = cfg.snow == null ? 0.5 : cfg.snow;
      for (var y = 0; y < G.h; y++) for (var x = 0; x < G.w; x++) {
        var m = G.mask[y * G.w + x]; if (m === 2) continue;
        if (IA.h2(x * 3, y * 5) > (m ? 0.55 : 0.88) * dens) continue;
        var q = (y * G.w + x) * 4; d[q] = 232; d[q + 1] = 240; d[q + 2] = 248; d[q + 3] = 255;
      }
      w.g.putImageData(id, 0, 0);
      S.snow.push(reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex(PF + 'snow', w.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.snow)));
      // a colour wash over the whole map (cfg.ambient sets it: the Flats go white at noon and blue at night)
      var wc = IA.cnv(4, 4); IA.R(wc.g, 0, 0, 4, 4, 0xffffff);
      S.wash = reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('rt-white', wc.c)).setOrigin(0, 0).setDisplaySize(BOUNDS.w, BOUNDS.h).setDepth(DEPTH.tint).setAlpha(0));
    }

    // ---------- zones and tips ----------
    function zone(id, x, y, w, h, o) {
      o = o || {};
      var z = { id: id, x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2, area: w * h, label: o.label || '', lines: o.lines || [], act: o.act || null, pri: o.pri || 0, n: 0 };
      S.zones.push(z); return z;
    }
    function moveZone(z, x, y) { var w = z.x1 - z.x0, h = z.y1 - z.y0; z.x0 = x - w / 2; z.x1 = x + w / 2; z.y0 = y - h / 2; z.y1 = y + h / 2; }
    function zoneAtPoint(wx, wy) {
      var best = null;
      for (var i = 0; i < S.zones.length; i++) {
        var z = S.zones[i];
        if (z.off || wx < z.x0 || wx > z.x1 || wy < z.y0 || wy > z.y1) continue;
        if (!best || z.pri > best.pri || (z.pri === best.pri && z.area < best.area)) best = z;
      }
      return best;
    }
    function say(x, y, text) {
      var sc = S.scene;
      if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } S.tip = null; }
      S.lastSaid = text;
      safe('say', function () {
        var t = sc.add.text(x, y, text, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#4a2f1a', backgroundColor: '#f3e3bb', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 250 } });
        t.setOrigin(0.5, 1).setDepth(DEPTH.tag + 5); S.tip = t;
        if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 3800, duration: 700, onComplete: function () { safe('tip', function () { t.destroy(); }); if (S.tip === t) S.tip = null; } });
      });
    }
    function zsay(z, text) { say((z.x0 + z.x1) / 2, z.y0, text); }
    function setHover(z) {
      if (z === S.hov) return;
      S.hov = z;
      safe('cursor', function () { S.scene.game.canvas.style.cursor = z ? 'pointer' : ''; });
      if (S.hovTag) { safe('tag', function () { S.hovTag.destroy(); }); S.hovTag = null; }
      if (!z || !z.label) return;
      safe('tag2', function () {
        S.hovTag = S.scene.add.text((z.x0 + z.x1) / 2, z.y0 - 4, z.label, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f0c860', backgroundColor: '#3d2a63', padding: { x: 7, y: 4 }, align: 'center' }).setOrigin(0.5, 1).setDepth(DEPTH.tag);
      });
    }
    function runZone(z) { if (z.act) z.act(z); else if (z.lines.length) { zsay(z, z.lines[z.n % z.lines.length]); z.n++; } }
    M._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; runZone(z); return z.id; };
    M._zones = function () { return S.zones; };
    function cyc(arr, o) { var t = arr[o.n % arr.length]; o.n++; return t; }
    function egg(id) { safe('egg', function () { if (S.opts.onEgg) S.opts.onEgg(id); if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); }); }
    function sight(id) { safe('sight', function () { if (S.opts.onSight) S.opts.onSight(id); }); }
    function sfx(n) { safe('sfx', function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx(n); }); }
    function season() { try { return (GW.Season && GW.Season.get && GW.Season.get()) || 'spring'; } catch (e) { return 'spring'; } }
    function info(id, name, role, activity) { safe('met', function () { if (GW.Guests) GW.Guests.met(name); }); if (S.opts.onInfo) safe('info', function () { S.opts.onInfo({ id: id, name: name, role: role, activity: activity }); }); }
    function hidesPlayfield(p, tall) {
      for (var u = 0.5; u <= COLS - 0.5; u += 1) for (var v = 0.5; v <= ROWS - 0.5; v += 1) {
        var c = iso(u, v);
        if (Math.abs(c.x - p.x) < 80 && c.y < p.y + 6 && c.y > p.y - (tall || 220)) return true;
      }
      return false;
    }
    function dayIndex() { return RT.dayIndex(S.scene); }
    function puff(x, y, ch, col) { safe('zz', function () { var t = S.scene.add.text(x, y, ch || 'z', { fontFamily: 'Georgia, serif', fontSize: '14px', color: col || '#e8e0ff' }).setDepth(DEPTH.tag - 5); S.puffs.push({ t: t, life: 2400, x: x, y: y }); }); }
    Object.assign(K, { zone: zone, moveZone: moveZone, zoneAtPoint: zoneAtPoint, say: say, zsay: zsay, cyc: cyc, egg: egg, sight: sight, sfx: sfx, season: season, info: info, hidesPlayfield: hidesPlayfield, dayIndex: dayIndex, puff: puff });

    // ---------- people ----------
    var FW = 26, FH = 36, DIRS = ['down', 'up', 'left', 'right'];
    function sheet(look) {
      if (!(GW.Sprites && typeof GW.Sprites._drawChar === 'function')) return null;
      var list = [], f;
      function draw(o) { return GW.Sprites._drawChar(look, o); }
      try {
        DIRS.forEach(function (d) { for (f = 0; f < 3; f++) list.push({ n: 'idle-' + d + '-' + f, b: draw({ anim: 'idle', dir: d, f: f }) }); });
        DIRS.forEach(function (d) { for (f = 0; f < 6; f++) list.push({ n: 'walk-' + d + '-' + f, b: draw({ anim: 'walk', dir: d, f: f }) }); });
        for (f = 0; f < 2; f++) list.push({ n: 'sit-' + f, b: draw({ anim: 'sit', dir: 'down', f: f }) });
        for (f = 0; f < 4; f++) list.push({ n: 'wave-' + f, b: draw({ anim: 'wave', dir: 'down', f: f }) });
        for (f = 0; f < 4; f++) list.push({ n: 'sweep-' + f, b: draw({ anim: 'sweep', dir: 'down', f: f }) });
      } catch (e) { if (!list.length) return null; }
      if (look.animal) list.forEach(function (it) { safe('animal', function () { animalPass(look, it.b, it.n); }); });
      var o = IA.cnv(FW * list.length, FH), img = o.g.createImageData(FW * list.length, FH), d = img.data;
      list.forEach(function (it, i) { var b = it.b; if (!b) return; for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * FW * list.length + i * FW + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; } });
      o.g.putImageData(img, 0, 0);
      list.forEach(function (it, i) { it.x = i * FW; });
      return { c: o.c, frames: list };
    }
    // v46.2: the same person for a room: RT.roomPerson(function () { return look; }) is a 'custom' drawer for js/interior.js drawPerson
    if (!RT.roomPerson) RT.roomPerson = function (getLook) {
      var sh = null, cut = {};
      return function (anim, dir, f) {
        if (!IA) IA = GW.IslandArt;
        if (!sh) sh = sheet(getLook()); if (!sh) return null;
        var n = anim === 'walk' ? 'walk-' + dir + '-' + (f % 6) : anim === 'sit' ? 'sit-' + (f % 2) : (anim === 'reach' || anim === 'weave') ? 'idle-up-' + (f % 2) : 'idle-' + dir + '-' + (f % 3);
        if (!cut[n]) { var fr = sh.frames.filter(function (q) { return q.n === n; })[0]; if (!fr) return null; var o = IA.cnv(FW, FH); o.g.drawImage(sh.c, fr.x, 0, FW, FH, 0, 0, FW, FH); cut[n] = { c: o.c, ax: 13, ay: anim === 'sit' ? 36 : 34, noflip: true }; }
        return cut[n];
      };
    };
    // v32: animal folk (an otter, a badger...). look.animal = 'otter'|'badger'; look.skin is the fur. Ears on top of the head, a muzzle
    //   and nose on the face, badger stripes, an otter's tail. Front, side and back views follow the frame name.
    function animalPass(look, b, name) {
      if (!b || !b.p) return;
      var W2 = b.w, view = /-up-/.test(name) ? 'back' : /-(left|right)-/.test(name) ? 'side' : 'front', left = /-left-/.test(name);
      var x0 = 99, y0 = 99, x1 = -1, y1 = -1, x, y, c, sk = look.skin;
      function near(a, bb, tol) { return a != null && Math.abs(((a >> 16) & 255) - ((bb >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((bb >> 8) & 255)) + Math.abs((a & 255) - (bb & 255)) < tol; }
      for (y = 3; y < 20; y++) for (x = 0; x < W2; x++) { c = b.p[y * W2 + x]; if (near(c, sk, 60)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      if (x1 < 0) return;
      function set(px2, py2, col) { if (px2 >= 0 && px2 < W2 && py2 >= 0 && py2 < b.h) b.p[py2 * W2 + px2] = col; }
      var dark = look.fur2 || 0x2a1a14, cx = Math.round((x0 + x1) / 2), ey = y0 - 1;
      if (look.animal === 'heron') {                   // v33: heron folk: a long yellow beak and a crest, no ears
        var bk = 0xe0b030;
        if (view === 'front') { set(cx, y0 + 3, bk); set(cx, y0 + 4, bk); set(cx, y0 + 5, bk); set(cx, y0 + 6, 0xa87a18); }
        else if (view === 'side') { var bx = left ? x0 - 1 : x1 + 1, sd = left ? -1 : 1; for (var q = 0; q < 4; q++) set(bx + sd * q, y0 + 3, q === 3 ? 0xa87a18 : bk); }
        set(cx + (view === 'side' ? (left ? 2 : -2) : 0), ey, dark); set(cx + (view === 'side' ? (left ? 3 : -3) : 1), ey - 1, dark); set(cx + (view === 'side' ? (left ? 4 : -4) : 2), ey - 1, dark);
        return;
      }
      if (look.animal === 'hedgehog') {                // v33: hedgehog folk: spines over the head and down the back
        for (x = x0 - 1; x <= x1 + 1; x += 2) { set(x, ey, dark); set(x, ey - 1, (x & 2) ? dark : look.fur2b || 0x8a6a4a); }
        if (view === 'back') for (y = y0; y < y1 + 6; y += 2) for (x = x0; x <= x1; x += 2) set(x + (y & 2 ? 1 : 0), y, dark);
        else { set(view === 'side' ? (left ? x1 + 1 : x0 - 1) : x0 - 1, y0 + 1, dark); set(view === 'side' ? (left ? x1 + 1 : x0 - 1) : x1 + 1, y0 + 2, dark); }
      }
      if (look.animal === 'panda') {                   // v49: red panda folk: big white-edged ears, a white face, and a ringed tail
        var wt = 0xfff4e4, sd2 = left ? 1 : -1, tl = look.small ? 1 : 0, rk, ry, tx2;
        if (view === 'side') { set(cx - 1, ey, sk); set(cx, ey, sk); set(cx - 1, ey - 1, wt); set(cx, ey - 1, sk); set(cx + 1, ey - 1, wt); }
        else [[x0, -1], [x1, 1]].forEach(function (e) { set(e[0], ey, sk); set(e[0] - e[1], ey, sk); set(e[0], ey - 1, view === 'back' ? sk : dark); set(e[0] + e[1], ey - 1, wt); set(e[0] + e[1], ey, wt); set(e[0], ey - 2, wt); set(e[0] - e[1], ey - 1, sk); });
        if (view === 'front') { var pm = y0 + 4; set(cx - 1, pm, wt); set(cx, pm, wt); set(cx + 1, pm, wt); set(cx, pm - 1, 0x1a1210); set(cx, pm + 1, wt); set(x0, pm, wt); set(x1, pm, wt); set(x0, pm - 1, wt); set(x1, pm - 1, wt); }
        else if (view === 'side') { var pn = left ? x0 - 1 : x1 + 1; set(pn, y0 + 4, wt); set(pn + (left ? -1 : 1), y0 + 3, 0x1a1210); set(pn + (left ? 1 : -1), y0 + 4, wt); set(pn + (left ? 1 : -1), y0 + 3, wt); }
        for (rk = 0; rk < 9; rk++) {                   // the tail: held up beside them, or straight down the back
          var tc = rk === 8 ? dark : Math.floor(rk / 2) % 2 ? 0xe8a868 : sk; ry = 31 - rk + tl;
          if (view === 'back') { ry = 23 + rk; tx2 = cx; set(tx2 - 1, ry, tc); set(tx2, ry, tc); set(tx2 + 1, ry, tc); }
          else if (view === 'side') { tx2 = 13 + sd2 * (4 + Math.min(4, rk + 1)); set(tx2, ry, tc); set(tx2 + sd2, ry, tc); set(tx2 + 2 * sd2, ry, tc); }
          else { tx2 = 20 + Math.min(2, rk); set(tx2, ry, tc); set(tx2 + 1, ry, tc); set(tx2 + 2, ry, tc); }
        }
        return;
      }
      // ears
      if (view === 'side') { set(cx - 1, ey, sk); set(cx - 1, ey - 1, dark); set(cx, ey, sk); }
      else { set(x0, ey, sk); set(x0, ey - 1, dark); set(x1, ey, sk); set(x1, ey - 1, dark); }
      if (look.animal === 'badger' && view !== 'back') {
        for (y = y0; y <= Math.min(y1, y0 + 4); y++) { set(view === 'side' ? x1 - 1 : cx, y, 0xf4f0e8); if (view === 'front') { set(cx - 2, y, dark); set(cx + 2, y, dark); } }
      }
      if (view === 'front') { var my = y0 + 4; set(cx - 1, my, look.muzzle || 0xe8dcc8); set(cx, my, look.muzzle || 0xe8dcc8); set(cx + 1, my, look.muzzle || 0xe8dcc8); set(cx, my - 1, 0x1a1210); set(cx - 3, my, dark); set(cx + 3, my, dark); }
      else if (view === 'side') { var nx = left ? x0 - 1 : x1 + 1, ny = y0 + 4; set(nx, ny, look.muzzle || 0xe8dcc8); set(nx + (left ? -1 : 1), ny - 1, 0x1a1210); }
      if (look.animal === 'otter' && view !== 'front') {
        var tx = view === 'side' ? (left ? x1 + 2 : x0 - 2) : cx, dir = view === 'side' ? (left ? 1 : -1) : 0;
        for (var k = 0; k < 5; k++) set(tx + dir * Math.floor(k / 2), 25 + k, sk);
      }
    }
    function personTex(id, look) {
      var sc = S.scene, key = PF + 'p-' + id, sh = sheet(look);
      if (!sh) { var bo = IA.cnv(FW, FH); IA.R(bo.g, 8, 14, 10, 20, look.coat); IA.R(bo.g, 9, 4, 8, 10, look.skin); sh = { c: bo.c, frames: [{ n: 'idle-down-0', x: 0 }] }; }
      tex(key, sh.c); var T = sc.textures.get(key); sh.frames.forEach(function (fr) { if (T.add && (!T.has || !T.has(fr.n))) T.add(fr.n, 0, fr.x, 0, FW, FH); });
      return key;
    }
    function hasFrame(key, n) { var t = S.scene.textures.get(key); return !!(t && (!t.has || t.has(n))); }
    var ANIM = { idle: { seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], fps: 3 }, walk: { n: 6, fps: 10 }, sit: { seq: [0, 0, 0, 1, 1, 1], fps: 2 }, wave: { n: 4, fps: 5 }, sweep: { n: 4, fps: 6 } };
    function frameName(a, time) {
      var an = ANIM[a.anim] || ANIM.idle, seq = an.seq, n = seq ? seq.length : an.n, k = Math.floor((time + (a.ph || 0)) / (1000 / an.fps)) % n, f = seq ? seq[k] : k;
      var nm = (a.anim === 'idle' || a.anim === 'walk') ? a.anim + '-' + a.face + '-' + f : a.anim + '-' + f;
      if (hasFrame(a.key, nm)) return nm;
      nm = 'idle-' + a.face + '-0'; return hasFrame(a.key, nm) ? nm : 'idle-down-0';
    }
    function faceOf(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
    function walker(id, look, label) {
      var sc = S.scene, a = { id: id, key: personTex(id, look), x: 0, y: 0, path: [], anim: 'idle', face: 'down', alpha: 0, act: '', ln: { n: 0 }, talk: 0, ph: Math.random() * 900, spot: null };
      a.img = reg(sc.add.image(0, 0, a.key, 'idle-down-0').setOrigin(0.5, 1).setScale(2));
      a.shadow = shadow(0, 0, 34, 12);
      a.zone = zone('who-' + id, 0, 0, 40, 76, { label: label, pri: 6, act: function (z) { if (a.tap) a.tap(z); } });
      S.people.push(a);
      return a;
    }
    function routeTo(a, sp) {                        // from wherever a is: back to the road, along it, then out to the spot
      var pts = [], from = a.spot, s0 = from && from.s != null ? from.s : nearestS(a.x, a.y), s1 = sp.s, k;
      if (from && from.via) pts = pts.concat(from.via.slice().reverse());
      pts.push(roadAt(s0));
      var step = s1 > s0 ? 1 : -1;
      for (k = step > 0 ? Math.floor(s0) + 1 : Math.ceil(s0) - 1; step > 0 ? k < s1 : k > s1; k += step) pts.push(roadAt(k));
      pts.push(roadAt(s1));
      if (sp.via) pts = pts.concat(sp.via);
      pts.push(sp.at);
      a.path = pts.map(function (p) { return { x: p[0], y: p[1] }; }); a.spot = sp;
    }
    function stepWalker(a, dt, speed) {
      var walking = false;
      while (a.path.length) {
        var n = a.path[0], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy), st = speed * dt / 1000;
        if (d <= st) { a.x = n.x; a.y = n.y; a.path.shift(); continue; }
        a.x += dx / d * st; a.y += dy / d * st; a.face = faceOf(dx, dy); walking = true; break;
      }
      return walking;
    }
    function drawWalker(a, time, extraDepth) {
      var p = iso(a.x, a.y), lf = a.liftAbs != null ? a.liftAbs : lift(a.x, a.y) + (a.liftAdd || 0);     // v33.1: liftAbs: a gondolier stands on his boat, whatever is overhead
      a.lift = lf;
      a.img.setPosition(Math.round(p.x), Math.round(p.y - lf + (a.anim === 'sit' ? 2 : 0))).setDepth(depth(a.x, a.y) + 3 + (lf > 0 ? 8 : 0) + (extraDepth || 0)).setFrame(frameName(a, time)).setAlpha(a.alpha).setVisible(S.active && a.alpha > 0.01);
      a.shadow.setPosition(p.x, p.y - lf).setAlpha(a.alpha * 0.8).setVisible(S.active && a.alpha > 0.01);
      moveZone(a.zone, p.x, p.y - lf - 34); a.zone.off = a.alpha < 0.5;
    }
    Object.assign(K, { personTex: personTex, frameName: frameName, faceOf: faceOf, walker: walker, routeTo: routeTo, stepWalker: stepWalker, drawWalker: drawWalker });

    // ---- Pim Everything (on this map only on his day for it; RT.pimMap)
    K.pimHere = function () { return RT.pimMap(dayIndex()) === cfg.name; };
    K.makePim = function (o) {                       // o: { stops: [...], camp: {...}, campWin: [a, b], shop: [3], lines: [3], iou: text }
      var BP = WR.backpack(), BS = WR.backpackSide();
      S.packBack = tex('rt-pack', BP.c); S.packSide = tex('rt-pack-side', BS.c); S.packO = { back: [BP.ax / BP.c.width, BP.ay / BP.c.height], side: [BS.ax / BS.c.width, BS.ay / BS.c.height] };
      S.pack = reg(S.scene.add.image(0, 0, S.packBack).setOrigin(BP.ax / BP.c.width, BP.ay / BP.c.height).setScale(2));
      var pim = S.pim = walker('pim', RT.LOOK.pim, 'Pim Everything'); pim.shop = 0; pim.o = o;
      pim.tap = function (z) {
        pim.talk = 3200; pim.shop++;
        if (pim.shop % 3 === 0) { zsay(z, o.iou); egg('pim-jar-of-air'); }
        else zsay(z, pim.shop % 3 === 1 ? cyc(o.shop, pim.ln) : cyc(o.lines, pim.ln2 || (pim.ln2 = { n: 0 })));
        info('pim', 'Pim Everything', 'Peddler of everything', pim.act);
      };
      return pim;
    };
    K.tickPim = function (dt, time) {
      var a = S.pim; if (!a) return;
      var o = a.o, here = K.pimHere();
      if (!here) { a.img.setVisible(false); a.shadow.setVisible(false); a.zone.off = true; S.pack.setVisible(false); a.first = null; a.act = ''; return; }
      var camp = win(S.t, o.campWin[0], o.campWin[1]);
      if (a.first == null) { a.first = true; a.i = 0; var s0 = camp ? o.camp : o.stops[0]; a.spot = s0; a.x = s0.at[0]; a.y = s0.at[1]; a.alpha = 1; a.wait = 4000; a.path = []; }
      if (camp && a.spot !== o.camp && !a.path.length) routeTo(a, o.camp);
      else if (!camp && !a.path.length) {
        if (a.spot === o.camp) { a.i = 0; routeTo(a, o.stops[0]); }
        else { a.wait -= dt; if (a.wait <= 0 && a.talk <= 0) { a.i = (a.i + 1) % o.stops.length; routeTo(a, o.stops[a.i]); a.wait = 9000 + Math.random() * 5000; } }
      }
      var walking = a.talk > 0 ? false : stepWalker(a, dt, 0.8);
      if (a.talk > 0) a.talk -= dt;
      var sp = a.spot || o.stops[0];
      a.anim = walking ? 'walk' : (sp.anim || 'idle'); if (!walking && sp.face) a.face = sp.face;
      a.act = walking ? (camp ? o.campWalk : 'Walking the road, clanking gently') : sp.act;
      drawWalker(a, time);
      var p = iso(a.x, a.y), side = a.face === 'left' || a.face === 'right', up = a.face === 'up';
      var bob = walking ? (Math.floor((time + a.ph) / 100) % 3 === 1 ? -2 : 0) : 0, sx = side ? (a.face === 'right' ? -10 : 10) : 0;
      var po = side ? S.packO.side : S.packO.back;
      S.pack.setTexture(side ? S.packSide : S.packBack).setOrigin(po[0], po[1]).setFlipX(a.face === 'left')
        .setPosition(Math.round(p.x + sx), Math.round(p.y - (a.lift || 0) - 4 + bob + (a.anim === 'sit' ? 4 : 0)))
        .setDepth(depth(a.x, a.y) + 3 + (a.lift > 0 ? 8 : 0) + (up ? 0.5 : -0.5)).setVisible(S.active);
    };

    // ---- Tibbs the postal rider (pony from js/westroad-art.js, rider drawn with the character painter)
    K.makeTibbs = function (lines) {
      var set = WR.pony(), sc = S.scene, F0 = set.frames.walk[0];
      S.tibbsKeys = set.frames.walk.map(function (P, i) { return tex('rt-pony' + i, P.c); });
      S.tibbsSeat = set.frames.walk.map(function (P) { return P.seat; }); S.ponyA = [F0.ax, F0.ay];
      var rider = null;
      safe('rider', function () {
        var b = GW.Sprites._drawChar(RT.LOOK.tibbs, { anim: 'idle', dir: 'right', f: 0 }), CUT = 29, o = IA.cnv(b.w, CUT), img = o.g.createImageData(b.w, CUT), d = img.data;
        for (var y = 0; y < CUT; y++) for (var x = 0; x < b.w; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * b.w + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; }
        o.g.putImageData(img, 0, 0); rider = tex('rt-tibbs-rider', o.c);
      });
      S.rider = rider ? reg(sc.add.image(0, 0, rider).setOrigin(0.5, 1).setScale(2)) : null;
      S.tibbs = { img: reg(sc.add.image(0, 0, S.tibbsKeys[0]).setOrigin(F0.ax / F0.c.width, F0.ay / F0.c.height).setScale(2)), shadow: shadow(0, 0, 60, 20) };
      S.tibbs.zone = zone('tibbs', 0, 0, 70, 80, { label: 'Tibbs, the postal rider', pri: 6, act: function (z) {
        var tr = RT.tibbs(cfg.name, S.t), inv = null; try { inv = RT.onTibbsTap ? RT.onTibbsTap() : null; } catch (e) { inv = null; }
        if (!inv && cfg.tibbsTap) { try { inv = cfg.tibbsTap(K, z, tr); } catch (e) { inv = null; } }                // v37: a map can have its own Tibbs line (Mossback: the warm letters)
        zsay(z, inv || cyc(lines, z));   // v35: the Crown invitation
        info('tibbs', 'Tibbs', 'Postal rider of the West Road' + (cfg.tibbsRole ? ' (and ' + cfg.tibbsRole + ')' : ''), cfg.tibbsAct ? cfg.tibbsAct(tr) : tr && tr.dir > 0 ? 'Riding east with the Velmarrow post' : 'Riding west to Velmarrow with the Griffinwood post');
      } });
    };
    K.tickTibbs = function (dt, time) {
      var tb = S.tibbs; if (!tb) return;
      var tr = RT.tibbs(cfg.name, S.t);
      if (!tr) { tb.img.setVisible(false); tb.shadow.setVisible(false); tb.zone.off = true; if (S.rider) S.rider.setVisible(false); return; }
      var sp = cfg.tibbsSpan || [0, ROAD.length - 1], s = tr.dir > 0 ? sp[0] + (sp[1] - sp[0]) * (1 - tr.k) : sp[0] + (sp[1] - sp[0]) * tr.k, p = roadAt(s), q = roadAt(s + (tr.dir > 0 ? -0.1 : 0.1)), w = iso(p[0], p[1]);
      var al = clamp(Math.min(tr.k, 1 - tr.k) / 0.06, 0, 1), lf = lift(p[0], p[1]);
      var fi = Math.floor(time / 95) % S.tibbsKeys.length, left = iso(q[0], q[1]).x < w.x, dd = depth(p[0], p[1]) + (lf > 0 ? 8 : 0);
      if (S.rider) { var st = S.tibbsSeat[fi], dx = (st[0] - S.ponyA[0]) * 2 * (left ? -1 : 1), dy = (st[1] - S.ponyA[1]) * 2;
        S.rider.setPosition(Math.round(w.x + dx), Math.round(w.y - lf + dy + 6)).setFlipX(left).setDepth(dd + 4.5).setAlpha(al).setVisible(S.active); }
      tb.img.setTexture(S.tibbsKeys[fi]).setPosition(Math.round(w.x), Math.round(w.y - lf)).setDepth(dd + 4).setFlipX(left).setAlpha(al).setVisible(S.active);
      tb.shadow.setPosition(w.x, w.y - lf).setAlpha(al * 0.8).setVisible(S.active);
      moveZone(tb.zone, w.x, w.y - lf - 40); tb.zone.off = al < 0.5;
    };

    // ---------- creatures ----------
    function frames(id, set) {
      var keys = {};
      Object.keys(set.frames).forEach(function (k) { keys[k] = set.frames[k].map(function (P, i) { return tex(PF + id + '-' + k + i, P.c); }); });
      var P0 = set.frames[Object.keys(set.frames)[0]][0]; return { keys: keys, ox: P0.ax / P0.c.width, oy: P0.ay / P0.c.height };
    }
    function creature(id, set, gx, gy) {
      var F = frames(id, set), p = iso(gx, gy);
      var im = reg(S.scene.add.image(p.x, p.y, (F.keys.idle || F.keys.walk || F.keys[Object.keys(F.keys)[0]])[0]).setOrigin(F.ox, F.oy).setScale(2).setDepth(depth(gx, gy) + 1));
      return { img: im, keys: F.keys, n: 0, t: 0, fi: 0, ft: 0, gx: gx, gy: gy, leg: 0, u: 0, wait: 3000, moving: false };
    }
    function place(c, gx, gy, dy) { var p = iso(gx, gy), lf = lift(gx, gy); c.gx = gx; c.gy = gy; c.img.setPosition(p.x, p.y - lf + (dy || 0)).setDepth(depth(gx, gy) + 1 + (lf > 0 ? 8 : 0)); if (c.zone) moveZone(c.zone, p.x, p.y - lf - (c.zh || 24)); }
    function walkBetween(c, spots, dt, speed, pause) {
      if (!c.moving) { c.wait -= dt; if (c.wait <= 0) { c.moving = true; c.u = 0; c.from = spots[c.leg]; c.leg = (c.leg + 1) % spots.length; c.to = spots[c.leg]; c.img.setFlipX(iso(c.to[0], c.to[1]).x < iso(c.from[0], c.from[1]).x); } else return; }
      var len = Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]) || 1;
      c.u = Math.min(1, c.u + dt * speed / len);
      place(c, c.from[0] + (c.to[0] - c.from[0]) * c.u, c.from[1] + (c.to[1] - c.from[1]) * c.u);
      if (c.u >= 1) { c.moving = false; c.wait = pause; }
    }
    // v34: walk a creature along the map's road between stopping points (road s values), so it keeps to the streets and bridges
    function walkRoad(c, stops, dt, speed, pause) {
      if (c.s == null) { c.s = stops[0]; c.leg = 0; c.wait = pause; }
      if (!c.moving) { c.wait -= dt; if (c.wait <= 0) { c.moving = true; c.leg = (c.leg + 1) % stops.length; c.target = stops[c.leg]; } }
      if (c.moving) {
        var dir = c.target > c.s ? 1 : -1, seg = Math.max(0, Math.min(ROAD.length - 2, Math.floor(c.s - (dir < 0 ? 1e-6 : 0)))), a = ROAD[seg], b = ROAD[seg + 1];
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        c.s += dir * dt * speed / len;
        if ((dir > 0 && c.s >= c.target) || (dir < 0 && c.s <= c.target)) { c.s = c.target; c.moving = false; c.wait = pause; }
      }
      var p0 = roadAt(c.s);
      if (c.moving) { var pn = roadAt(c.s + (c.target < c.s ? -0.05 : 0.05)); c.img.setFlipX(iso(pn[0], pn[1]).x < iso(p0[0], p0[1]).x); }
      place(c, p0[0], p0[1]);
    }
    Object.assign(K, { frames: frames, creature: creature, place: place, walkBetween: walkBetween, walkRoad: walkRoad });

    // ---------- input ----------
    function installInput() {
      var sc = S.scene, down = null;
      if (!sc.input || !sc.input.on) return;
      function wp(p) { var cam = sc.cameras.main; return cam.getWorldPoint ? cam.getWorldPoint(p.x, p.y) : { x: p.worldX, y: p.worldY }; }
      function pinch() { return !!(sc.input.pointer2 && sc.input.pointer2.isDown); }
      function blocked() { try { return !!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()); } catch (e) { return false; } }
      sc.input.on('pointerdown', function (p) { down = pinch() ? null : { x: p.x, y: p.y }; });
      sc.input.on('pointerup', function (p, over) {
        var d = down; down = null;
        if (!S.active || S.moving || RT.busy || !d || pinch() || blocked() || Math.hypot(p.x - d.x, p.y - d.y) > 10 || (over && over.length)) return;
        var w = wp(p), z = zoneAtPoint(w.x, w.y);
        if (!z) return;
        setHover(null); safe('zone-' + z.id, function () { runZone(z); });
      });
      sc.input.on('pointermove', function (p) { if (!S.active) return; if (p.isDown || blocked()) { setHover(null); return; } var w = wp(p); setHover(zoneAtPoint(w.x, w.y)); });
    }

    // ---------- the way on, the way back, the way home ----------
    K.goIn = function (room, z, fallback) {
      var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf(room) >= 0);
      if (can) { safe(room, function () { GW.Interior.go(room); }); return true; }
      if (z && fallback) zsay(z, fallback); return false;
    };
    K.hop = function (dir) { return RT.hop(cfg.name, dir); };
    K.home = function () { return M.leave(); };

    // ---------- install / build / enter / leave ----------
    function setVisibleAll(v) { S.objs.forEach(function (o) { try { o.setVisible(v); } catch (e) { /* gone */ } }); }
    M.install = function (scene, opts) {
      if (S.installed) return M;
      IA = GW.IslandArt; WA = GW.WoodArt; WR = GW.WestRoadArt; K.IA = IA; K.WA = WA; K.WR = WR;
      if (!scene || !scene.add || !IA || !WA || !WR) { warn(cfg.name + ': install skipped'); return M; }
      S.installed = true; S.scene = scene; S.opts = opts || {}; RT.scene = RT.scene || scene;
      S.getTime = S.opts.getTime || function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
      S.ready = true;
      RT.register(cfg.name, M);
      return M;
    };
    function build() {
      if (S.built) return;
      base = Object.assign({}, S);
      S.built = true; S.keys = {};
      S.objs = []; S.zones = []; S.leafy = []; S.snow = []; S.puffs = []; S.people = [];
      safe(cfg.name + ' ground', buildGround);
      safe(cfg.name + ' build', function () { cfg.build(K); });
      // v41: once the Falling Star has gone home, it shines in the sky over every outdoor road map at night
      if (!cfg.indoors) safe('newstar', function () {
        var SH = GW.StarHome; if (!SH || !SH.starCanvas) return;
        var key = 'rt-newstar'; if (!S.scene.textures.exists(key)) S.scene.textures.addCanvas(key, SH.starCanvas(10));
        S.newStar = reg(S.scene.add.image(BOUNDS.x + BOUNDS.w * 0.68, BOUNDS.y + 70, key).setScale(2).setDepth(-1055).setVisible(false));
      });
      if (!S.inputOn) { S.inputOn = base.inputOn = true; safe('input', installInput); }
      setVisibleAll(false);
    }
    M._build = build;
    // v52: put the map away: its pictures and people go, S goes back to how it was before the build (counters of how often you tapped stay),
    //   and the next visit builds it again. Only ever a map you are not on (RT.tidy decides when).
    var base = {};
    M.built = function () { return !!S.built; };
    M.putAway = function () {
      if (!S.built || S.active || S.moving) return false;
      setHover(null);
      var sc = S.scene, keys = S.keys || {};
      if (S.tip) safe('tip', function () { S.tip.destroy(); });
      S.puffs.forEach(function (p) { safe('puff', function () { p.t.destroy(); }); });
      S.objs.forEach(function (o) { safe('away', function () { if (sc.tweens && sc.tweens.killTweensOf) sc.tweens.killTweensOf(o); o.destroy(); }); });
      Object.keys(S).forEach(function (k) {
        if (k in base) S[k] = base[k];
        else if (!((/N$/.test(k) && typeof S[k] === 'number') || /^(told|rockGiven)/.test(k))) delete S[k];
      });
      S.objs = []; S.zones = []; S.built = false; K.G = null;
      S.moving = S.active = false;                     // the first visit is built in the middle of a fade, so never go back to that
      RT.dropPictures(sc, keys);
      return true;
    };
    function dayState() {
      var t = tm(S.getTime()), n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t);
      S.t = t; S.night = sstep(0.5, 0.9, n);
      S.dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - S.night * 0.7);
    }
    function moveGrade(on) {
      var st = S.scene.__gwWorld;
      if (!st || !st.grade) return;
      var cx = BOUNDS.x + BOUNDS.w / 2, cy = BOUNDS.y + BOUNDS.h / 2;
      if (on) {
        if (!S.home) S.home = { gx: st.grade.x, gy: st.grade.y, bx: st.bloom && st.bloom.x, by: st.bloom && st.bloom.y, vx: st.vign && st.vign.x, vy: st.vign && st.vign.y, vw: st.vign && st.vign.displayWidth, vh: st.vign && st.vign.displayHeight };
        st.grade.setPosition(cx, cy); if (st.bloom) st.bloom.setPosition(cx, cy);
        if (st.vign) { st.vign.setPosition(cx, cy + 120); st.vign.setDisplaySize(BOUNDS.w * 1.45, BOUNDS.h * 1.3); }
      } else if (S.home) {
        st.grade.setPosition(S.home.gx, S.home.gy); if (st.bloom) st.bloom.setPosition(S.home.bx, S.home.by);
        if (st.vign) { st.vign.setPosition(S.home.vx, S.home.vy); st.vign.setDisplaySize(S.home.vw, S.home.vh); }
        S.home = null;
      }
    }
    function amb(v) { safe('amb', function () { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); }); }
    function applySeason() {
      var s = season();
      S.snow.forEach(function (o) { o.setVisible(S.active && s === 'winter'); });
      var tint = (cfg.tints || { winter: 0xd4dcea, autumn: 0xffd8a0 })[s] || 0xffffff;
      S.leafy.forEach(function (o) { if (tint === 0xffffff) o.clearTint(); else o.setTint(tint); });
      if (cfg.season) safe('season', function () { cfg.season(K, s); });
    }
    K.applySeason = applySeason;
    function camOf() { return S.scene && S.scene.cameras && S.scene.cameras.main; }
    var OTHER = ['Island', 'Rim', 'Pirate', 'Cay', 'North', 'Forest', 'Garden', 'Orchard', 'Road', 'Flats', 'Mesa', 'Canal', 'OldQ', 'Heights', 'Crown', 'Sunken', 'Mossback', 'Bellmeadow', 'Corkscrew', 'GateHall', 'Deeps', 'Star', 'Crossways', 'Glowcap', 'OldStreets', 'Founders', 'MillLane', 'Emberdown', 'Windsteps', 'HighSteps', 'Aerie', 'Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden'];
    function onOtherMap() { try { return OTHER.some(function (k) { if (k === cfg.name) return false; var M2 = GW[k]; return !!(M2 && M2.active && M2.active()); }); } catch (e) { return false; } }
    M.canEnter = function () { return !onOtherMap(); };
    function swapIn(o) {
      if (S.active) return;
      o = o || {};
      build();
      var cam = camOf(), st = (cfg.start && (cfg.start[o.from] || cfg.start[o.from === 'west' ? 'west' : 'east'])) || ROAD[0], a = iso(st[0], st[1]);
      if (!o.hop) safe('vb', function () { if (cam && typeof cam.getBounds === 'function') { var vb = cam.getBounds(); if (vb && vb.width) RT.homeVB = { x: vb.x, y: vb.y, w: vb.width, h: vb.height }; } });
      safe('unfocus', function () { if (GW.Activities && GW.Activities.unfocus) GW.Activities.unfocus(); });
      S.active = true; RT.visited(cfg.name);
      setVisibleAll(true); dayState(); moveGrade(true);
      if (cam) { safe('stopFollow', function () { if (cam.stopFollow) cam.stopFollow(); }); cam.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.w, BOUNDS.h); cam.centerOn(a.x, a.y - 40); }
      applySeason(); amb(cfg.amb || 'north');
      if (cfg.onEnter) safe('onEnter', function () { cfg.onEnter(K, o); });
      info(cfg.name.toLowerCase(), cfg.title, cfg.role, cfg.blurb);
      if (cfg.rumour) safe('rumour', function () { if (GW.Journal && GW.Journal.rumour) GW.Journal.rumour(cfg.rumour); });
    }
    function swapOut(o) {
      if (!S.active) return;
      o = o || {};
      S.active = false; setHover(null); RT.tidySoon();
      if (S.tip) { safe('tip', function () { S.tip.destroy(); }); S.tip = null; }
      setVisibleAll(false); moveGrade(false); amb(null);
      if (cfg.onLeave) safe('onLeave', function () { cfg.onLeave(K, o); });
      if (!o.hop) RT.homeView(camOf());
    }
    function transition(swap, entering) {
      var cam = camOf(), done = false;
      S.moving = true;
      function go() { if (done) return; done = true; RT.whenBuilt(entering ? M : null, cfg.name, false, land); }
      function land() { safe('swap', swap); safe('fadeIn', function () { if (cam.fadeIn) cam.fadeIn(650, 0, 0, 0); }); root.setTimeout(function () { S.moving = false; }, 500); }
      if (!cam || !cam.fadeOut) return go();
      safe('fadeOut', function () { cam.fadeOut(300, 0, 0, 0, function (c, pr) { if (pr >= 1) go(); }); });
      root.setTimeout(go, 520);
    }
    M.enter = function (o) {
      if (!S.ready || S.active || S.moving || onOtherMap()) return false;
      if (o && o.fade === false) { swapIn(o); return true; }
      transition(function () { swapIn(o); }, true); return true;
    };
    M.leave = function (o) {
      if (!S.ready || !S.active || S.moving) return false;
      if (o && o.fade === false) { swapOut(o); return true; }
      transition(function () { swapOut(o); }); return true;
    };
    M.list = function () { if (!S.built) return []; var out = []; safe('list', function () { out = cfg.list(K) || []; }); return out; };
    M.clear = function () { if (S.pim) S.pim.shop = 0; if (cfg.clear) safe('clear', function () { cfg.clear(K); }); };
    M.update = function (time, delta) {
      if (!S.ready) return;
      dayState();                                      // v52: always the right time of day, built or not (rooms ask the map who is out)
      if (!S.built) return;
      if (!S.active) return;
      safe(cfg.name + ' update', function () {
        var dt = Math.min(100, delta || 16);
        if (!S.lastSeason || time - S.lastSeason > 1000) { S.lastSeason = time; applySeason(); }
        if (cfg.ambient) cfg.ambient(K, time);
        cfg.tick(K, dt, time);
        if (S.newStar) { var SH = GW.StarHome, on = !!(SH && SH.done && SH.done() && SH.night && SH.night(S.t)); S.newStar.setVisible(on && S.active).setAlpha(0.8 + 0.2 * Math.sin(time * 0.003)); }
        for (var i = S.puffs.length - 1; i >= 0; i--) { var pf = S.puffs[i]; pf.life -= dt; pf.t.setPosition(pf.x + Math.sin(pf.life * 0.004) * 4, pf.y - (2400 - pf.life) * 0.02).setAlpha(Math.max(0, pf.life / 2400)); if (pf.life <= 0) { safe('zz', function () { pf.t.destroy(); }); S.puffs.splice(i, 1); } }
      });
    };
    return M;
  };
})();
