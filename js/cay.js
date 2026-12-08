/* Griffinwood Village - js/cay.js  (v21)  Mournwhistle Cay, the haunted sandbar (spooky, but mostly silly)
 * A fifth small map drawn far off in the same Phaser scene (world x offset +24000; village 0, Brinehaven +6000, Rimeveil +12000,
 * Saltfang +18000), reached by the ferry from the village south pier (js/ferry.js, destination 'cay': Captain Roarick sails you there).
 * Plain browser script; attaches GW.Cay. Needs js/island-art.js (GW.IslandArt) at install time; uses GW.Sprites (people), GW.PirateCrew
 * (Roarick's look), GW.Pirate._art (his ship at the jetty), GW.World (egg glints), GW.Interior ('cay-hulk'), GW.Ferry (sailBack),
 * GW.Audio when they exist. Fails soft. All art is original, painted in code; nods to other games are words only.
 *
 * API (mirrors GW.Pirate, so js/ferry.js can treat it the same way):
 *   GW.Cay.install(scene, opts)   opts: { getTime, onEgg(id), onInfo(info), onSight(id), eggs:[{id,label,found?}], isFound(id) }
 *   GW.Cay.update(time, delta)    every frame; cheap when the Cay is not on screen
 *   GW.Cay.enter(o) / leave(o)    camera jump + fade (o.fade=false to skip); leave() returns the camera to the village south pier
 *   GW.Cay.active() / ready() / on(fn)   fn('enter'|'leave')
 *   GW.Cay.markFound(id) / eggSprites / say(gx,gy,text) / nightK() / duskK()
 *   GW.Cay.list()                 the people here now [{id,name,role,activity,here}] for the villager list
 *   GW.Cay.ninefogInside(t) / grizeldaInside(t)   when they are in the Hollow Hulk instead (js/interior-cay.js reads these)
 *   GW.Cay.world                  { cols, rows, iso, depth, blocked:Set, spots, bounds, center, offset, cellAt }
 * Eggs (room 'cay'): cay-headstone-pun (v22: now a signpost; id kept for saved progress), cay-hat-seeks-head, cay-roarick-hides.     Bestiary: onSight('wisp-crab').
 * People: Captain Wispwell Ninefog (a ghost captain, very bad at haunting), Grizelda Gloam (a cheerful skeleton landlady who keeps
 *   losing her jaw), Captain Roarick Goldmane (pacing the jetty, jumping at shadows; he hides behind the barrels at night, "on purpose").
 * Audio: GW.Audio.setRoomAmbience('cay') while here (the lead maps that key to a fog / ghost bed), null on leaving.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Cay = (GW.Cay = GW.Cay || {});
  var COLS = 24, ROWS = 18, OX = 24000, OY = 0;
  var IA = null;

  function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
  function depth(gx, gy) { return (gx + gy) * 10; }
  function h2(i, j) {
    var n = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  }
  function vn(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    var a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  function fbm(x, y) { return (vn(x, y) + 0.5 * vn(x * 2.03 + 17.3, y * 2.03 + 9.1)) / 1.5; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function mixc(a, b, t) {
    var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255;
    return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
  }
  function pickc(arr, i) { return arr[clamp(Math.round(i), 0, arr.length - 1)]; }

  // ---------- schedules (shared with js/interior-cay.js) ----------
  // t: 0 = midnight, 0.25 = dawn, 0.5 = noon, 0.75 = dusk
  Cay.ninefogInside = function (t) { t = ((t % 1) + 1) % 1; return (t >= 0.42 && t < 0.58) || (t >= 0.04 && t < 0.2); };   // practising "boo" at his mirror
  Cay.grizeldaInside = function (t) { t = ((t % 1) + 1) % 1; return (t >= 0.6 && t < 0.68) || t >= 0.92 || t < 0.2; };    // dusting portraits; asleep in her hammock

  // ---------- layout (cells) ----------
  var BLOBS = [[11.6, 8.4, 8.6, 4.7], [5.4, 6.2, 3.8, 3.4], [18.6, 9.3, 3.2, 1.7], [12.4, 12.2, 3.6, 2.0]];
  function field(u, v) {
    var d = 9, i;
    for (i = 0; i < BLOBS.length; i++) { var b = BLOBS[i]; d = Math.min(d, Math.hypot((u - b[0]) / b[2], (v - b[1]) / b[3])); }
    var n = (fbm(u * 0.6 + 7, v * 0.6 + 21) - 0.5) * 0.3 + (fbm(u * 1.8 + 2, v * 1.8 + 13) - 0.5) * 0.1;
    return (d + n - 1) * 4.4;
  }
  Cay.field = field;
  var L = {
    galleon: { a: 5.4, b0: 2.4, b1: 9.4 },          // the beached ghost galleon, hull along +b, its door in the side that faces us (+a)
    door: { gx: 7.15, gy: 6.9 },
    signs: [[11.2, 5.2, 0], [12.4, 4.9, 1], [13.6, 5.3, 2], [14.8, 5.8, 3], [11.6, 6.4, 4], [16.0, 6.6, 5], [13.0, 6.4, 6]],   // v22: driftwood signposts (were headstones)
    tea: { x: 12.3, y: 10.0 },
    lamps: [[10.4, 10.4], [13.9, 9.0]],
    jetty: { x0: 21, nx: 4, y: 9 },
    barrels: [[19.6, 10.3], [20.1, 10.7], [19.2, 10.8]],
    sign: { x: 19.7, y: 8.3 },
    trees: [[9.6, 4.9, 1], [16.4, 7.2, 2], [8.9, 11.4, 3]],
    hat: { x: 9.8, y: 10.6 },
    ship: { a: 27.6, b: 8.5 },
    crab: [[7.4, 11.7], [9.2, 12.4], [11.0, 13.5], [13.2, 13.6], [15.2, 12.7], [16.6, 11.5]]
  };
  Cay.layout = L;

  var PLAN = null;
  function propList() {
    return [
      { k: 'rocks', gx: 3.0, gy: 4.0, block: true }, { k: 'rocks', gx: 16.8, gy: 11.2, block: true }, { k: 'rocks', gx: 4.2, gy: 9.0, block: true },
      { k: 'driftwood', gx: 10.4, gy: 12.4 }, { k: 'driftwood', gx: 16.0, gy: 8.4 }, { k: 'driftwood', gx: 8.6, gy: 4.7 },
      { k: 'wardrobe', gx: 16.6, gy: 5.6, block: true, say: 'wardrobe' }, { k: 'shovel', gx: 10.2, gy: 6.0, block: true, say: 'shovel' }
    ];
  }
  function plan() {
    if (PLAN) return PLAN;
    var blocked = {}, spots = {}, land = {}, x, y;
    function key(a, b) { return a + ',' + b; }
    function inb(a, b) { return a >= 0 && b >= 0 && a < COLS + 4 && b < ROWS; }
    function block(a, b) { a = Math.round(a); b = Math.round(b); if (inb(a, b)) blocked[key(a, b)] = true; }
    function unblock(a, b) { delete blocked[key(a, b)]; }
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS + 4; x++) { if (field(x, y) < -0.6) land[key(x, y)] = true; else block(x, y); }
    for (y = Math.ceil(L.galleon.b0); y <= Math.floor(L.galleon.b1); y++) for (x = 4; x <= 6; x++) block(x, y);      // the hull
    L.signs.forEach(function (g) { block(g[0], g[1]); });
    block(L.tea.x, L.tea.y);
    L.lamps.forEach(function (q) { block(q[0], q[1]); });
    L.barrels.forEach(function (q) { block(q[0], q[1]); });
    L.trees.forEach(function (q) { block(q[0], q[1]); });
    block(L.sign.x, L.sign.y);
    var props = propList();
    props.forEach(function (p) { if (p.block) block(p.gx, p.gy); });
    for (x = L.jetty.x0; x < L.jetty.x0 + L.jetty.nx; x++) unblock(x, L.jetty.y);
    function fixed(name, gx, gy, facing) { spots[name] = { gx: gx, gy: gy, facing: facing || 'down' }; }
    fixed('ferry-landing', 23, 9, 'left'); fixed('jetty-end', 24, 9, 'right'); fixed('jetty-base', 21, 9, 'left');
    fixed('hulk-door', 8, 7, 'left'); fixed('hulk-front', 9, 8, 'left');
    fixed('signposts', 13, 6, 'up'); fixed('tea-n', 12, 9, 'down'); fixed('tea-s', 13, 11, 'up');
    fixed('barrels', 19, 9, 'right'); fixed('beach-1', 10, 11, 'down'); fixed('beach-2', 15, 10, 'down'); fixed('spit', 3, 7, 'left');
    spots.arrival = { gx: spots['ferry-landing'].gx, gy: spots['ferry-landing'].gy, facing: 'left' };
    Object.keys(spots).forEach(function (k) { unblock(spots[k].gx, spots[k].gy); });
    var bounds = { x: OX - 900, y: -300, w: 2200, h: 1240 };
    PLAN = { blocked: blocked, spots: spots, land: land, props: props, bounds: bounds };
    return PLAN;
  }
  Cay._plan = plan;

  var world = {
    cols: COLS, rows: ROWS, iso: iso, depth: depth, offset: { x: OX, y: OY },
    bounds: { x: OX - 900, y: -300, w: 2200, h: 1240 }, center: iso(12, 8.5),
    blocked: new Set(), spots: {}, props: [],
    ferryBerth: { gx: 25.2, gy: 9.6 },
    land: function (gx, gy) { return field(gx, gy) < 0; },
    cellAt: function (x, y) { var X = x - OX, Y = y - OY, gx = Y / 32 + X / 64, gy = Y / 32 - X / 64; return { gx: Math.round(gx), gy: Math.round(gy) }; }
  };
  (function () { var P = plan(); world.blocked = new Set(Object.keys(P.blocked)); world.spots = P.spots; world.bounds = P.bounds; })();
  Cay.world = world;
  Cay.eggSprites = {};

  var S = { active: false, ready: false, listeners: [], scene: null, opts: {}, night: 0, dusk: 0, t: 0.3 };
  Cay.active = function () { return !!S.active; };
  Cay.ready = function () { return !!S.ready; };
  Cay.on = function (fn) { if (typeof fn === 'function' && S.listeners.indexOf(fn) < 0) S.listeners.push(fn); };
  function fire(ev) { S.listeners.slice().forEach(function (f) { try { f(ev); } catch (e) { warn('listener', e && e.message); } }); }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Cay]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); return null; } }
  Cay.nightK = function () { return S.night; };
  Cay.duskK = function () { return S.dusk; };
  Cay._state = function () { return S; };

  var DEPTH = { ground: -1100, waterfx: -1050, decal: -880, shadow: -450, fog: 600000, drift: 500000, egg: 800000, win: 900050, pool: 900100, tag: 950015 };
  var SAND = [0x7c776a, 0x8e8978, 0xa09a86, 0xb2ac96, 0xc4bea8];
  var SHINGLE = [0x4e4c4c, 0x625e5a, 0x78726a, 0x8e887c];
  var DEAD = [0x4e5640, 0x5e6648, 0x707854, 0x848a62];
  var WAT = [0x1a2c2c, 0x203634, 0x28403e, 0x304c48, 0x3c5a54, 0x4e6c64, 0x6a887c];
  var BANK = [0x4a4638, 0x5a5646, 0x6a6654];
  var ART = {}, GROUND = null;
  function art(name, make) { return ART[name] || (ART[name] = make()); }
  function reg(o) { S.objs.push(o); return o; }
  function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function tex(key, canvas) {
    var sc = S.scene;
    if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, canvas); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
    return key;
  }
  function put(name, Pp, gx, gy, dd, dy, dx) {
    var pos = iso(gx, gy), key = tex('cay-' + name, Pp.c);
    return reg(S.scene.add.image(pos.x + (dx || 0), pos.y + (dy || 0), key).setOrigin(Pp.ax / Pp.c.width, Pp.ay / Pp.c.height).setScale(2).setDepth(depth(gx, gy) + (dd == null ? 1 : dd)));
  }
  function stripsOf(name, canvas, Pp, gx0, gy0, Rr, bias, opt) {
    opt = opt || {};
    var sc = S.scene, key = tex(name, canvas), T = sc.textures.get(key), pos = iso(gx0, gy0), w = canvas.width, h = canvas.height, SW = 8, out = [];
    var xf = ((Rr.x1 - gx0) - (Rr.y1 - gy0)) * 16, front = (Rr.x1 + Rr.y1) * 10, back = (Rr.x0 + Rr.y0) * 10;
    for (var x = 0; x < w; x += SW) {
      var sw = Math.min(SW, w - x), fn = 's' + x;
      if (!T.has(fn)) T.add(fn, 0, x, 0, sw, h);
      var d = opt.fixedDepth != null ? opt.fixedDepth : Math.max(back, front - 10 * Math.abs(x + sw / 2 - Pp.ax - xf) / 16) + (bias || 1);
      var im = sc.add.image(pos.x + (x - Pp.ax) * 2, pos.y - Pp.ay * 2 + (opt.dy || 0), key, fn).setOrigin(0, 0).setScale(2).setDepth(d);
      if (opt.blend) im.setBlendMode(BM('ADD'));
      if (opt.alpha != null) im.setAlpha(opt.alpha);
      reg(im); out.push(im);
    }
    return out;
  }
  function radialTex(key, size, stops) {
    var sc = S.scene;
    if (sc.textures.exists(key)) return key;
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    sc.textures.addCanvas(key, c);
    return key;
  }
  function shadow(gx, gy, w, hgt) {
    var key = radialTex('cay-shadow', 96, [[0, 'rgba(20,26,30,0.55)'], [0.55, 'rgba(20,26,30,0.28)'], [1, 'rgba(20,26,30,0)']]);
    var p = iso(gx, gy), img = reg(S.scene.add.image(p.x, p.y, key).setDepth(DEPTH.shadow));
    img.setDisplaySize(w, hgt || w * 0.42); img.setAlpha(0.6);
    return img;
  }
  function light(x, y, poolY, size, ph, o) {
    o = o || {};
    var tint = o.green ? ['rgba(200,255,220,1)', 'rgba(120,240,170,0.55)', 'rgba(80,220,140,0)'] : ['rgba(255,244,210,1)', 'rgba(255,208,130,0.55)', 'rgba(255,180,90,0)'];
    var bk = radialTex(o.green ? 'cay-bulb-g' : 'cay-bulb', 64, [[0, tint[0]], [0.3, tint[1]], [1, tint[2]]]);
    var pk = radialTex(o.green ? 'cay-pool-g' : 'cay-pool', 256, o.green ? [[0, 'rgba(120,240,170,0.5)'], [0.45, 'rgba(90,220,150,0.2)'], [1, 'rgba(60,200,130,0)']] : [[0, 'rgba(255,196,120,0.62)'], [0.45, 'rgba(255,170,96,0.24)'], [1, 'rgba(255,150,80,0)']]);
    var sc = S.scene;
    var bulb = reg(sc.add.image(x, y, bk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool + 1).setDisplaySize(size * 0.3, size * 0.3));
    var pool = reg(sc.add.image(x, poolY, pk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setDisplaySize(size, size * 0.56));
    S.lights.push({ img: bulb, ph: ph, pool: false, k: o.k || 1 }, { img: pool, ph: ph + 0.5, pool: true, k: o.k || 1 });
  }

  // ---------- zones (world-pixel rectangles) ----------
  function zone(id, cx, cy, w, h, o) {
    var z = { id: id, x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2, area: w * h, label: o.label || '', lines: o.lines || [], act: o.act || null, egg: o.egg || null, pri: o.pri || 0, n: 0 };
    S.zones.push(z); return z;
  }
  function moveZone(z, cx, cy) { var w = z.x1 - z.x0, h = z.y1 - z.y0; z.x0 = cx - w / 2; z.x1 = cx + w / 2; z.y0 = cy - h / 2; z.y1 = cy + h / 2; }
  function zoneAtPoint(wx, wy) {
    var best = null;
    for (var i = 0; i < S.zones.length; i++) {
      var z = S.zones[i];
      if (z.off) continue;
      if (wx < z.x0 || wx > z.x1 || wy < z.y0 || wy > z.y1) continue;
      if (!best || z.pri > best.pri || (z.pri === best.pri && z.area < best.area)) best = z;
    }
    return best;
  }
  function say(wx, wy, text) {
    var sc = S.scene;
    if (!sc || !sc.add || !sc.add.text) return null;
    if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } S.tip = null; }
    try {
      var t = sc.add.text(wx, wy, text, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#eef6ee', backgroundColor: '#22323a', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 250 } });
      t.setOrigin(0.5, 1).setDepth(DEPTH.tag + 5);
      S.tip = t;
      if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 3400, duration: 700, onComplete: function () { try { t.destroy(); } catch (e2) { /* gone */ } if (S.tip === t) S.tip = null; } });
      else if (sc.time) sc.time.delayedCall(4000, function () { try { t.destroy(); } catch (e3) { /* gone */ } });
      return t;
    } catch (e4) { return null; }
  }
  Cay.say = function (gx, gy, text) { var p = iso(gx, gy); return say(p.x, p.y - 40, text); };
  function setHover(z) {
    if (z === S.hov) return;
    S.hov = z;
    try { S.scene.game.canvas.style.cursor = z ? 'pointer' : ''; } catch (e) { /* ignore */ }
    if (S.hovTag) { try { S.hovTag.destroy(); } catch (e2) { /* gone */ } S.hovTag = null; }
    if (!z || !z.label || !S.scene.add || !S.scene.add.text) return;
    try {
      S.hovTag = S.scene.add.text((z.x0 + z.x1) / 2, z.y0 - 4, z.label, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#b8ffd0', backgroundColor: '#22323a', padding: { x: 7, y: 4 }, align: 'center' })
        .setOrigin(0.5, 1).setDepth(DEPTH.tag);
    } catch (e3) { /* fail soft */ }
  }
  function lineOf0(z) { z.n = (z.n || 0) + 1; return z.lines[(z.n - 1) % z.lines.length]; }

  // ---------- words (nods stay in the words) ----------
  var LINES = {
    galleon: ['The Hollow Hulk: a galleon that ran aground so long ago the sand has grown a tide-line on her. Her door is a hole. It is open.', 'A ghost ship, beached on her side. She creaks in a minor key.', 'Painted on the stern, very faded: "THE EVERLASTING." She did, technically.'],
    signposts: [
      'A driftwood signpost. One arrow says "THIS WAY". The other says "ALSO THIS WAY". The gull on top is pointing a third way.',
      'A signpost: "MOURNWHISTLE BEACH. NO SWIMMING. NO RUNNING. NO BOO-ING BEFORE NOON."',
      'A signpost: "NOWHERE, 3 MILES." Below it: "SOMEWHERE ELSE, CLOSER THAN YOU THINK."',
      'A signpost: "AL B. BACK." A note is tied on with string: "gone for milk."',
      'A signpost: "LOST: ONE BOAT. LAST SEEN BEING TOLD IT WAS FINE."',
      'A signpost: "DIG HERE FOR TREASURE." Below, in another hand: "Please do not. —Management (Grizelda)."',
      'A signpost: "WATCH THIS SPACE." It is mostly space.'],
    tea: ['A tea table set for three: one cup for a skeleton (it goes straight through), one for a ghost (it goes straight through), and one for you.', 'Lace doily, black candles, a teapot shaped like a skull. It has a crack where its smile is.', 'A little card: "Tea at four. Biscuits at five. Haunting at half past, if Wispwell remembers."'],
    tree: ['A dead tree, twisted like it is trying to remember something.', 'The branches creak. It sounds a lot like "booo." It is the wind. Mostly.', 'A crow on the branch looks at you, says nothing, and looks away, embarrassed for both of you.'],
    barrel: ['Barrels of lamp oil, stacked by the jetty. There are paw prints all round them.', 'A barrel marked "NOT A HIDING PLACE." In a different hand: "Correct."'],
    wardrobe: ['A tall driftwood wardrobe standing in the sand. A sign on it: "SPARE ROOM. ASK GRIZELDA."', 'Knock knock. From inside, very faint: "...occupied." Then: "Sorry, just trying on hats."'],
    shovel: ['A shovel stuck in the sand. Someone has tied a ribbon on it. It is the gardening shovel. There is no garden.'],
    jetty: ['A crooked jetty. It creaks, then creaks again a second later, as if repeating you.', 'Planks, rope, fog. Captain Roarick has walked this jetty so many times the planks have a groove.'],
    sea: ['Grey water, grey fog, and somewhere in it, a single green light that blinks when you blink.'],
    sign: ['A wonky sign: "MOURNWHISTLE CAY. POP. 2 (AND A HALF). PLEASE DO NOT FEED THE GHOST."', 'Painted underneath: "Visiting hours: dusk till dawn. Daytime by appointment (he gets nervous)."'],
    rocks: ['A rock. Grizelda has painted a little face on it so it does not get lonely.'],
    driftwood: ['Driftwood, bleached white as a bone. Grizelda says it is rude to say that.'],
    ship: ['The Purring Tempest, riding at anchor. Captain Roarick keeps one eye on her at all times. "In case we need to leave. Bravely."'],
    wisps: ['A will-o\'-the-wisp drifts by, sees you, and does a little loop. It is trying its best.']
  };
  var EGG_DEFS = {
    'cay-headstone-pun': 'A truly terrible signpost. One board: "THIS WAY TO THE BEACH." The next: "ALSO THAT WAY." The last: "IT IS AN ISLAND." Underneath, smaller: "Wispwell painted this. He is very proud."',
    'cay-hat-seeks-head': 'A ghostly tricorne drifts about the beach on its own, peering under rocks. It is looking for its head. It has been looking since Tuesday, 1714.',
    'cay-roarick-hides': 'Captain Roarick is crouched behind the barrels. "Tactical position," he whispers. "Not hiding. A captain never hides. He... waits. Small."'
  };
  var NINEFOG = { id: 'ninefog', name: 'Captain Wispwell Ninefog', role: 'Ghost captain of the Everlasting (very bad at haunting)',
    lines: ['"BOO!" ...a pause. "Sorry. Was that too much? I can do a smaller one."', '"I have haunted this cay for three hundred years. Most of that was practice."', '"Grizelda says I need to commit to the boo. I do commit. Then I apologise. It undoes it."', '"Lovely to have visitors! Please scream if you like. It would mean a great deal."', '"Do I look see-through to you? Be honest. I have been feeling a bit see-through."'],
    chatter: ['"Boo!" ...', '"...sorry."', '"Wooo. Woo? Hm."', '"Rattle, rattle. Chains are so heavy."'] };
  var GRIZ = { id: 'grizelda', name: 'Grizelda Gloam', role: 'Landlady of Mournwhistle Cay (a cheerful skeleton)',
    lines: ['"Welcome, dearie! Tea? Biscuit? Mind my jaw, it pops off when I laugh. Ha! ...Oh, there it goes."', '"I keep the lanterns lit so Wispwell does not bump into things. He floats through them, but it is the principle."', '"Bones? These old things? I have had them for ever."', '"The Captain with the mane is welcome any time. He is very brave. He told me. Eleven times."'],
    chatter: ['"More tea, anyone?"', '"Now where did I put my jaw?"', '"Lovely weather for fog."'] };
  var ROARICK = { id: 'roarick', name: 'Captain Roarick Goldmane', role: 'Captain of the Purring Tempest (not scared)',
    lines: ['"Ghosts? Pfft. I have walked between planes. Mostly gangplanes. I fear nothing. What was that."', '"I am guarding the ship. From here. Next to the ship. In case it needs me. Urgently."', '"The ghost said sorry after he booed me. That was decent of him. I said sorry too. I do not know why."', '"Are we leaving? We should leave. Not because I am scared. The tide. The tide is scared."'],
    chatter: ['"I am not scared."', '"What was THAT."', '"Purring is a battle cry. Officially."'] };

  // =====================================================================================================
  // ground
  // =====================================================================================================
  function bankH(u, v) { return 4 + Math.round(fbm(u * 1.3 + 5, v * 1.3) * 3); }
  function paintGround() {
    if (GROUND) return GROUND;
    var b = plan().bounds, TW = b.w / 2, TH = b.h / 2, o = IA.cnv(TW, TH), id = o.g.createImageData(TW, TH), d = id.data;
    var mat = new Uint8Array(TW * TH), fa = new Float32Array(TW * TH).fill(99);
    var X0 = (b.x - OX) / 2, Y0 = (b.y - OY) / 2, px, py, col, M, k;
    // M: 1 dead grass, 2 sand, 3 shingle, 4 deep water, 5 bank, 8 shallow water
    for (py = 0; py < TH; py++) for (px = 0; px < TW; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, f = field(u, v), hp = h2(px, py);
      col = -1; M = 0;
      if (f < 0) {
        var wet = f > -0.45, sh = fbm(u * 1.6 + 30, v * 1.6 + 3), gf = fbm(u * 0.5 + 11, v * 0.5 + 2) * 0.7 + fbm(u * 1.7, v * 1.7 + 9) * 0.3;
        if (gf > 0.6 && f < -2.4) {
          M = 1; var gi = gf > 0.68 ? 2 : 1, hb = h2(px, py >> 1); if (hb < 0.1) gi++; else if (hb < 0.2) gi--;
          col = DEAD[clamp(gi, 0, 3)];
          if (h2(px >> 1, py) < 0.05) col = SAND[2];
        } else if (sh > 0.64 && f < -0.8) {
          M = 3; col = pickc(SHINGLE, 1.6 + (hp - 0.5) * 2.4 + (fbm(u * 6, v * 6) - 0.5) * 2);
          if (hp < 0.06) col = 0xa8a294;
        } else {
          M = 2;
          var sg = (fbm(u * 3.4 + 1, v * 1.2) - 0.5);
          col = pickc(SAND, 2.4 + sg * 2.2 + (hp - 0.5) * 0.8 - (wet ? 1.7 : 0) - (f > -0.15 ? 0.7 : 0));
          if (!wet && fbm(u * 6 + 3, v * 2.5) > 0.74 && (py & 1)) col = SAND[1];          // wind ripples
        }
      } else {
        fa[py * TW + px] = f;
        var t = 0, bk = 0;
        if (f < 1.4) for (k = 1; k <= 8; k++) { if (field(u - k / 16, v - k / 16) < 0) { bk = bankH(u - k / 16, v - k / 16); if (bk >= k) t = k; break; } }
        if (t) {
          M = 5; col = pickc(BANK, 2 - t * 0.45 + (hp - 0.5) * 0.8);
          if (t <= 1) col = mixc(col, 0x1c3430, 0.4);
        } else {
          M = f < 2.2 ? 8 : 4;
          var wn = fbm(px * 0.035 + 3, py * 0.14) * 0.7 + fbm(px * 0.1, py * 0.33 + 7) * 0.3;
          var band = wn * 0.5 + (1 - sstep(0, 3.6, f)) * 0.7 - Math.min(1, f / 10) * 0.12;
          col = WAT[clamp(Math.floor(band * 7.2), 0, 6)];
          if (f < 0.12) col = 0x8aa898;
        }
      }
      if (col < 0) continue;
      k = (py * TW + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255;
      mat[py * TW + px] = M;
    }
    o.g.putImageData(id, 0, 0);
    var r = IA.rng(4242), i;
    for (i = 0; i < 1200; i++) {                       // shells, pebbles, little bones (fish, probably) and footprints
      var sx = (r() * TW) | 0, sy = (r() * TH) | 0, mm = mat[sy * TW + sx];
      if (mm !== 2) continue;
      var q = r();
      if (q < 0.4) IA.P(o.g, sx, sy, SAND[4]);
      else if (q < 0.55) { IA.P(o.g, sx, sy, 0xe8e2d0); IA.P(o.g, sx + 1, sy, 0xe8e2d0); IA.P(o.g, sx + 2, sy, 0xd0c8b4); }
      else if (q < 0.7) IA.P(o.g, sx, sy, 0x5a5650);
      else IA.P(o.g, sx, sy, SAND[1]);
    }
    GROUND = { c: o.c, mat: mat, fa: fa, w: TW, h: TH, X0: X0, Y0: Y0 };
    return GROUND;
  }
  Cay._paintGround = function () { IA = IA || GW.IslandArt; return paintGround(); };

  // =====================================================================================================
  // art
  // =====================================================================================================
  var RW = null;
  function ramps() {
    if (RW) return RW;
    RW = {
      hull: [0x221e1e, 0x36302c, 0x4c443c, 0x645a4e, 0x7e7262],
      deck: [0x2e2a26, 0x463e36, 0x5e5448, 0x786c5c, 0x948670],
      moss: [0x1a2e26, 0x264236, 0x34584a, 0x4a7460, 0x6a9478],
      sail: [0x5a6460, 0x707a74, 0x88928a, 0xa2aaa0, 0xbcc2b8],
      iron: [0x1e1c22, 0x2e2c34, 0x44424a, 0x5c5a62, 0x78767e],
      brass: [0x4a3a1a, 0x6a5426, 0x8a7034, 0xa88c48, 0xc8ac64]
    };
    return RW;
  }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  // The Everlasting: a galleon beached on the sand, heeled over away from us, broken masts, rags of sail, a hole for a door.
  function artGalleon() {
    var R = ramps(), B0 = L.galleon.b0 - L.galleon.a, len = L.galleon.b1 - L.galleon.b0;   // the model frame: a across (0 = keel line), b along
    var HW = 1.15, DOOR = { s0: 0.62, s1: 0.74, z0: 3, z1: 21 };
    function prof(q) { var bow = q < 0.26 ? Math.pow(q / 0.26, 0.6) : 1, st = q > 0.9 ? 1 - (q - 0.9) * 1.4 : 1; return bow * st; }
    function topZ(q) { return 28 + (q > 0.78 ? 12 : 0) + (q < 0.12 ? (0.12 - q) * 70 : 0); }
    function heel(z) { return z * 0.018; }                                      // the hull leans away from us (-a) as it rises
    var masts = [{ q: 0.34, h: 92, lean: 0.006, snap: 70 }, { q: 0.6, h: 110, lean: -0.004, snap: 52 }];
    function solid(a, b, z) {
      var q = (b - 0) / len, i;
      if (z < 0) return 0;
      for (i = 0; i < masts.length; i++) {
        var M = masts[i], ma = -heel(z) - z * M.lean, mb = M.q * len;
        if (z < M.snap && Math.abs(a - ma) < 0.08 && Math.abs(b - mb) < 0.08) return 3;
        if (i === 0 && z >= 52 && z < 54 && Math.abs(b - mb) < 0.05 && Math.abs(a - ma) < 0.78) return 3;           // a cockeyed yard
        if (i === 0 && z >= 26 + 14 && z < 52 && Math.abs(a - ma) < 0.7 && Math.abs(b - (mb - 0.06 - 0.12 * Math.sin(Math.PI * (z - 40) / 12))) < 0.035) {
          var holeK = fbm(a * 4 + 3, z * 0.25);                                   // rags of sail, full of holes
          if (holeK < 0.62 && !(z > 48 && Math.abs(a - ma) > 0.4)) return 8;
        }
      }
      if (q < -0.02 || q > 1.02) return 0;
      var w = HW * prof(clamp(q, 0, 1)) * (z < 6 ? 0.72 + z * 0.047 : 1), tz = topZ(q), at = a + heel(z);
      if (Math.abs(at) > w || z > tz + 3) return 0;
      if (z > tz) { if (Math.abs(at) > w - 0.07 && (Math.floor((b + 4) * 4) % 3 !== 0)) return 2; return 0; }    // a broken rail
      if (q > DOOR.s0 && q < DOOR.s1 && z >= DOOR.z0 && z < DOOR.z1 && at > 0) return Math.abs(at) > w - 0.07 ? 0 : (at > w - 0.6 ? 0 : 6);   // the hole, and the dark inside
      if (Math.abs(at) > w - 0.08) return 1;
      if (z === tz || z === tz - 1) return 4;
      return 0;
    }
    function color(a, b, z, face, m) {
      var hx = Math.floor(b * 20), hy = Math.floor(z), q = b / len;
      if (m === 8) return sh(R.sail, face, 0.3 + (z % 7 === 0 ? -0.6 : 0) + (h2(hx, hy) - 0.5) * 0.6, hx, hy);
      if (m === 3) return sh(R.hull, face, -0.2, hx, hy);
      if (m === 2) return sh(R.hull, face, 0.6, hx, hy);
      if (m === 4) return sh(R.deck, face, (Math.floor(a * 12) % 2) ? -0.3 : 0.3, hx, hy);
      if (m === 6) return [0x0e1410, 0x123a24];                                  // the dark inside (a faint green glow at night)
      if (z < 4) return sh(R.moss, face, 0.2 + (h2(hx, hy) - 0.5), hx, hy);          // sand-line moss and barnacles
      if (z < 7 && h2(hx * 3, hy) < 0.3) return sh(R.moss, face, 0.6, hx, hy);
      if (face === 'R' && z >= 12 && z < 17 && q > 0.18 && q < 0.86 && !(q > DOOR.s0 - 0.04 && q < DOOR.s1 + 0.04)) {   // portholes: green at night
        var pq = ((q - 0.18) % 0.11 + 0.11) % 0.11;
        if (pq > 0.03 && pq < 0.075) return (z === 12 || z === 16 || pq < 0.036 || pq > 0.069) ? sh(R.brass, face, -0.2, hx, hy) : [0x16201c, 0x7cf0a8];
      }
      if (face === 'R' && q > DOOR.s0 - 0.03 && q < DOOR.s1 + 0.03 && z < DOOR.z1 + 3) return sh(R.deck, face, 0.8, hx, hy);   // the splintered edge of the hole
      if (q > 0.9 && z > 28 && face === 'L') {                                    // stern windows
        var wq = ((a + 1) % 0.42 + 0.42) % 0.42;
        if (z > 31 && z < 37 && wq > 0.1 && wq < 0.3) return [0x16201c, 0x9cffc0];
      }
      var pl = Math.floor(z / 3), dd = (z % 3 === 0 ? -0.8 : 0.1) + (h2(pl, Math.floor(b * 3)) - 0.5) * 0.6;
      if (h2(pl * 5, Math.floor(b * 9)) < 0.06) return sh(R.moss, face, 0.3, hx, hy);   // patches of ghost-green moss
      return sh(R.hull, face, dd + 0.4, hx, hy);
    }
    var o = IA.vox({ a0: -1.6, a1: 1.5, b0: -0.4, b1: len + 0.4, zmax: 116, solid: solid, color: color });
    o.door = { x: o.ax + (1.0 - (DOOR.s0 + DOOR.s1) / 2 * len) * 16, y: o.ay + (1.0 + (DOOR.s0 + DOOR.s1) / 2 * len) * 8 - 12 };
    void B0;
    return o;
  }
  // v22: the driftwood headstones are gone (too spooky): leaning driftwood signposts with painted boards, rope, a gull or a lantern.
  function artSignpost(k) {
    var V = [                                      // [post height, boards [[y, w, dir(-1 left / 1 right / 0 square), paint]], extra, lean]
      [26, [[4, 15, -1, 0], [11, 13, 1, 1]], 'gull', -0.06],
      [20, [[4, 18, 0, 2]], 'rope', 0.08],
      [32, [[5, 15, 1, 2], [12, 14, -1, 0], [19, 12, 1, 1]], 'lantern', 0],
      [18, [[4, 13, 1, 1]], 'none', 0.14],
      [24, [[5, 15, -1, 2]], 'bucket', -0.1],
      [22, [[5, 16, 1, 0], [12, 11, -1, 2]], 'lantern', 0.05],
      [17, [[4, 12, -1, 1]], 'rope', -0.12]
    ], v = V[k % V.length], PH = v[0], W = 36, H = PH + 12, o = IA.cnv(W, H), g = o.g, i, y, x;
    var PAINT = [[0x6aa094, 0x4a7a72], [0xc0705e, 0x8e4a40], [0xe0d098, 0xb0a070]], WOOD = [0xe4dac0, 0xc8bc9c, 0x9a8c70];
    var px = 17, foot = H - 4;
    function at(yy) { return px + Math.round(v[3] * (foot - yy)); }
    for (y = foot - PH; y <= foot; y++) { var xx = at(y); IA.R(g, xx, y, 3, 1, WOOD[1]); IA.P(g, xx, y, WOOD[0]); IA.P(g, xx + 2, y, WOOD[2]); }   // the post
    IA.R(g, at(foot - PH) , foot - PH - 1, 3, 1, WOOD[0]);
    v[1].forEach(function (b, bi) {                // the painted boards, with dark painted letters
      var by = foot - PH + b[0], bw = b[1], cx = at(by), x0 = b[2] < 0 ? cx - bw + 4 : b[2] > 0 ? cx - 1 : cx + 1 - Math.round(bw / 2), col = PAINT[b[3]];
      for (y = 0; y < 5; y++) for (x = 0; x < bw; x++) {
        var tip = b[2] > 0 ? x - (bw - 3) : b[2] < 0 ? 2 - x : -9;                // arrow point: 3 px taper
        if (tip > 0 && Math.abs(y - 2) > 2 - tip) continue;
        var c = y === 0 ? WOOD[0] : y === 4 ? col[1] : (h2(x + bi * 7, y + k * 3) < 0.18 ? WOOD[1] : col[0]);   // paint flaking to bare wood
        IA.P(g, x0 + x, by + y, c);
      }
      for (x = 3; x < bw - 3; x += 3) IA.R(g, x0 + x, by + 2, 2 - (x % 2), 1, 0x3a3028);   // the words
      IA.P(g, cx + 1, by + 2, 0x5a5048);                                              // a nail
    });
    if (v[2] === 'gull') {                         // a gull on top, looking the third way
      var gy = foot - PH - 5, gx = at(foot - PH) - 1;
      IA.R(g, gx, gy + 1, 6, 3, 0xf2f0ea); IA.R(g, gx + 1, gy + 2, 4, 1, 0x9aa0a6); IA.R(g, gx + 4, gy - 1, 3, 3, 0xf8f6f0); IA.P(g, gx + 7, gy, 0xe0a040); IA.P(g, gx + 5, gy, 0x202020);
      IA.P(g, gx + 1, gy + 4, 0xe0a040); IA.P(g, gx + 3, gy + 4, 0xe0a040);
    } else if (v[2] === 'rope') {
      var ry = foot - Math.round(PH * 0.45); IA.R(g, at(ry) - 1, ry, 5, 1, 0xb09868); IA.R(g, at(ry + 2) - 1, ry + 2, 5, 1, 0xb09868); IA.P(g, at(ry + 3) + 3, ry + 4, 0xb09868); IA.P(g, at(ry + 3) + 3, ry + 5, 0x8a7448);
    } else if (v[2] === 'lantern') {               // a little green-glass lantern on a hook
      var side = v[1][0][2] >= 0 ? -1 : 1, lx = side > 0 ? at(foot - PH) + 3 : at(foot - PH) - 6, ly = foot - PH - 1; IA.R(g, side > 0 ? lx : lx + 3, ly, 3, 1, 0x3a3430); IA.P(g, lx + 3, ly + 1, 0x3a3430);
      IA.R(g, lx + 2, ly + 2, 4, 1, 0x2a2624); IA.R(g, lx + 2, ly + 3, 4, 4, 0x2a2624); IA.R(g, lx + 3, ly + 3, 2, 3, 0x9ae8b0); IA.P(g, lx + 3, ly + 3, 0xe0fff0); IA.R(g, lx + 2, ly + 7, 4, 1, 0x2a2624);
    } else if (v[2] === 'bucket') {
      var bx2 = at(foot - 6) + 4; IA.R(g, bx2, foot - 6, 6, 5, 0x6a7a86); IA.R(g, bx2, foot - 6, 6, 1, 0x9aaab4); IA.R(g, bx2 + 1, foot - 5, 1, 3, 0x8a9aa4); IA.P(g, bx2 + 2, foot - 8, 0x4a4a4a); IA.P(g, bx2 + 3, foot - 9, 0x4a4a4a); IA.P(g, bx2 + 4, foot - 8, 0x4a4a4a);
    }
    for (i = -3; i <= 5; i++) IA.P(g, px + i, foot + 1 - (Math.abs(i) > 2 ? 0 : 1), 0x8a8670);   // a little sand heaped at the foot
    IA.R(g, px - 2, foot + 1, 7, 1, 0x7a7660);
    IA.outlinePx(o, 0x1e2226);
    return { c: o.c, ax: px + 1, ay: foot + 1 };
  }
  function artDeadTree(seed) {
    var o = IA.cnv(70, 96), g = o.g, r = IA.rng(seed * 17 + 3);
    function branch(x, y, ang, len, w, dep) {
      var i, nx = x, ny = y;
      for (i = 0; i < len; i++) {
        ang += (r() - 0.5) * 0.35;
        nx += Math.cos(ang); ny += Math.sin(ang);
        IA.R(g, Math.round(nx - w / 2), Math.round(ny), Math.max(1, Math.round(w)), 1, w > 2 ? 0x3a3430 : 0x2e2a28);
        if (w > 2) IA.P(g, Math.round(nx - w / 2), Math.round(ny), 0x5a524a);
        w = Math.max(1, w - 0.08);
      }
      if (dep < 3) { branch(nx, ny, ang - 0.6 - r() * 0.3, len * 0.62, w * 0.8, dep + 1); branch(nx, ny, ang + 0.5 + r() * 0.3, len * 0.55, w * 0.75, dep + 1); }
      else if (r() < 0.6) { IA.P(g, Math.round(nx) + 1, Math.round(ny) + 1, 0x2e2a28); }
    }
    branch(35, 92, -Math.PI / 2 + (r() - 0.5) * 0.2, 30, 6, 0);
    IA.R(g, 27, 90, 16, 3, 0x3a3430); IA.R(g, 24, 92, 6, 2, 0x2e2a28); IA.R(g, 40, 92, 7, 2, 0x2e2a28);   // roots
    IA.outlinePx(o, 0x161818);
    return { c: o.c, ax: 35, ay: 92 };
  }
  function artTeaTable() {                         // a round table with a lace cloth, a skull teapot, cups, black candles; three chairs
    var o = IA.cnv(70, 46), g = o.g, x, y, cx = 35, cy = 22;
    function ell(ex, ey, rx, ry, c) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); IA.R(g, ex - w, ey + j, w * 2 + 1, 1, c); } }
    // chairs (behind and to the sides): high-backed, black, one of them floating a little (for the ghost)
    [[cx - 22, cy - 2, 0], [cx + 21, cy - 4, -5], [cx - 1, cy - 9, 0]].forEach(function (c, i) {    // high-backed chairs; the ghost's floats
      var X = c[0], Y = c[1] + c[2], seat = i === 1 ? 0x3a6a5a : 0x5a2a44, wood = 0x241e24;
      IA.R(g, X - 4, Y - 16, 8, 1, wood); IA.R(g, X - 3, Y - 17, 6, 1, wood); IA.R(g, X - 4, Y - 15, 1, 12, wood); IA.R(g, X + 3, Y - 15, 1, 12, wood);   // back frame with a pointed top
      IA.R(g, X - 3, Y - 15, 6, 10, seat); IA.R(g, X - 1, Y - 13, 2, 6, i === 1 ? 0x5a9a84 : 0x7a3a5e);                          // padded back
      IA.R(g, X - 5, Y - 4, 10, 2, wood); IA.R(g, X - 4, Y - 5, 8, 1, seat);                                                       // seat
      IA.R(g, X - 5, Y - 2, 1, 5, wood); IA.R(g, X + 4, Y - 2, 1, 5, wood);                                                        // legs
      if (c[2]) { for (x = -4; x < 5; x += 2) IA.P(g, X + x, c[1] + 4, 0x7cf0a8); }                                                 // the float sparkle
    });
    IA.R(g, cx - 2, cy + 2, 4, 16, 0x2a2224); IA.R(g, cx - 8, cy + 17, 16, 3, 0x2a2224);       // the leg and foot
    ell(cx, cy, 22, 8, 0x1e1a22); ell(cx, cy, 21, 7, 0xe8e2d4);                               // the cloth
    for (x = -20; x <= 20; x += 3) IA.P(g, cx + x, cy + 7 - Math.round(Math.abs(x) * 0.12), 0xf8f4ea);   // lace edge
    for (y = 8; y < 12; y++) for (x = -18; x <= 18; x += 4) IA.P(g, cx + x + (y & 1), cy + y, y < 10 ? 0xd8d2c4 : 0xb8b2a4);  // drape
    // the skull teapot
    ell(cx, cy - 5, 5, 4, 0x1e1a22); ell(cx, cy - 5, 4, 3, 0xe8e4d4); IA.R(g, cx - 2, cy - 6, 1, 2, 0x2a2224); IA.R(g, cx + 1, cy - 6, 1, 2, 0x2a2224); IA.R(g, cx - 1, cy - 3, 3, 1, 0x8a8474);
    IA.R(g, cx + 5, cy - 6, 3, 1, 0xd8d4c4); IA.R(g, cx + 7, cy - 8, 1, 2, 0xd8d4c4); IA.R(g, cx - 7, cy - 6, 2, 3, 0xc8c4b4);
    // cups
    [[-12, 0], [11, -1], [-2, 3]].forEach(function (c) { IA.R(g, cx + c[0] - 2, cy + c[1] - 2, 4, 3, 0x6a4a6a); IA.R(g, cx + c[0] - 2, cy + c[1] - 2, 4, 1, 0x9a7a9a); IA.P(g, cx + c[0] + 2, cy + c[1] - 1, 0x6a4a6a); });
    // black candles
    [[-15, -3], [15, -4]].forEach(function (c) { IA.R(g, cx + c[0], cy + c[1] - 7, 2, 7, 0x1e1a22); IA.P(g, cx + c[0], cy + c[1] - 8, 0xfff0b0); IA.P(g, cx + c[0], cy + c[1] - 9, 0xffd070); });
    IA.outlinePx(o, 0x161616);
    return { c: o.c, ax: cx, ay: cy + 19, candles: [[cx - 15, cy - 12], [cx + 15, cy - 13]] };
  }
  function artLampPost() {                          // a crooked post with a little cage lantern (Grizelda's candle inside)
    var o = IA.cnv(20, 56), g = o.g, y;
    for (y = 14; y < 54; y++) IA.R(g, 8 + Math.round(Math.sin(y / 9) * 1.2), y, 3, 1, y % 7 === 0 ? 0x2e2a28 : 0x4a4038);
    IA.R(g, 8, 12, 9, 2, 0x2e2c34); IA.R(g, 15, 13, 1, 4, 0x2e2c34);
    IA.R(g, 12, 17, 8, 10, 0x1e1c22); IA.R(g, 13, 18, 6, 8, 0xffe2a0); IA.R(g, 15, 19, 2, 5, 0xfffbe0); IA.R(g, 12, 16, 8, 1, 0x44424a); IA.R(g, 14, 15, 4, 1, 0x44424a);
    IA.R(g, 6, 52, 9, 3, 0x3a3430);
    IA.outlinePx(o, 0x141414);
    return { c: o.c, ax: 9, ay: 53, lamp: { x: 16, y: 22 } };
  }
  function artSign() {
    var o = IA.cnv(46, 50), g = o.g, i;
    IA.R(g, 21, 18, 3, 30, 0x4a4038); IA.R(g, 21, 18, 1, 30, 0x5e544a);
    for (i = 0; i < 14; i++) IA.R(g, 4, 8 + i, 38 - (i % 3 === 0 ? 1 : 0), 1, i % 4 === 0 ? 0x6a6252 : 0x8a826c);
    IA.R(g, 4, 8, 38, 1, 0xa8a088);
    for (i = 0; i < 4; i++) IA.R(g, 8 + i * 8, 12, 5, 2, 0x2a2622); for (i = 0; i < 3; i++) IA.R(g, 10 + i * 9, 17, 6, 1, 0x2a2622);
    IA.R(g, 33, 4, 2, 4, 0x2e2c34); IA.R(g, 31, 0, 6, 5, 0x1e1c22); IA.R(g, 32, 1, 4, 3, 0x7cf0a8);   // a green lamp on the sign
    IA.R(g, 15, 46, 15, 3, 0x3a3430);
    IA.outlinePx(o, 0x141414);
    return { c: o.c, ax: 22, ay: 47, lamp: { x: 34, y: 2 } };
  }
  function artHat() {                               // the ghostly tricorne (two frames: tilt left / right)
    var W = 22, o = IA.cnv(W * 2, 14), g = o.g;
    for (var f = 0; f < 2; f++) {
      var ox = f * W, t = f ? 1 : -1;
      for (var x = 0; x < 18; x++) { var lift = Math.round(Math.abs(x - 9) * 0.35 + (x < 4 || x > 14 ? 1 : 0)) + Math.round((x - 9) * 0.1 * t); IA.R(g, ox + 2 + x, 8 - lift, 1, 3 + (x > 5 && x < 13 ? 1 : 0), x % 5 === 0 ? 0x7ab8a0 : 0x9ad8c0); }
      IA.R(g, ox + 7, 3 + t, 8, 5, 0xa8e8d0); IA.R(g, ox + 8, 2 + t, 6, 1, 0xc8fff0); IA.R(g, ox + 7, 7 + t, 8, 1, 0x5a9a84);
      IA.R(g, ox + 10, 6 + t, 2, 1, 0xe8f0a0);
    }
    return { c: o.c, w: W, h: 14 };
  }
  function artCrab() {                              // the wisp-crab: a little crab carrying its own lantern on a stick (4 frames)
    var W = 16, H = 14, o = IA.cnv(W * 4, H), g = o.g;
    for (var f = 0; f < 4; f++) {
      var ox = f * W, st = f % 2;
      IA.R(g, ox + 4, 8, 8, 4, 0x8a4a3a); IA.R(g, ox + 5, 7, 6, 1, 0xa85a46); IA.R(g, ox + 5, 9, 2, 1, 0xc87058);
      IA.P(g, ox + 6, 6, 0x1a1414); IA.P(g, ox + 9, 6, 0x1a1414); IA.P(g, ox + 6, 7, 0xe8e0d0); IA.P(g, ox + 9, 7, 0xe8e0d0);
      for (var l = 0; l < 3; l++) { IA.P(g, ox + 3 - (l + st) % 2, 10 + l, 0x6a3a2e); IA.P(g, ox + 12 + (l + st) % 2, 10 + l, 0x6a3a2e); }
      IA.R(g, ox + 2, 7, 2, 2, 0xa85a46); IA.R(g, ox + 12, 7, 2, 2, 0xa85a46);
      IA.R(g, ox + 13, 2 + st, 1, 6, 0x4a4038); IA.R(g, ox + 12, 0 + st, 3, 3, 0x7cf0a8); IA.P(g, ox + 13, 1 + st, 0xe8fff0);   // the lantern
    }
    return { c: o.c, w: W, h: H };
  }

  // ---------- people (bodies from the village generator, GW.Sprites._drawChar, with our own finishing passes) ----------
  var FW = 26, FH = 36, DIRS = ['down', 'up', 'left', 'right'];
  var LOOK_NINEFOG = { id: 'ninefog', style: 'tall', hat: 0x2a2a3a, coat: 0x2a3a6a, skin: 0xd8e8e0, hair: 0xe8eef0, accent: 0xe8c050, sleeve: 0x2a3a6a, pants: 0x2a2a3a, shoe: 0x1e1e26 };
  var LOOK_GRIZ = { id: 'grizelda', style: 'hood', hat: 0x6a3a5a, coat: 0x4a2a4a, skin: 0xe8e2cc, hair: 0x3a3438, accent: 0xf0e8d8, sleeve: 0x4a2a4a, pants: 0x3a2a3a, shoe: 0x2a2024 };
  var LOOK_ROAR = { id: 'roarick', style: 'knit', hat: 0x2a1a2c, coat: 0xa8302a, skin: 0xe2ac5e, hair: 0xb4581e, accent: 0xe8b84a, sleeve: 0xa8302a, pants: 0x3a2836, shoe: 0x2a1c18 };
  function ghostPass(b) {                          // a translucent teal-white captain who fades into a wisp below the waist
    var W = b.w, x, y, minx = W, maxx = 0;
    for (y = 0; y < b.h; y++) for (x = 0; x < W; x++) { var c = b.p[y * W + x]; if (c === null || c === undefined) continue; if (y > 16 && y < 26) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); } }
    var cx = (minx + maxx) / 2;
    for (y = 0; y < b.h; y++) for (x = 0; x < W; x++) {
      var i = y * W + x, c2 = b.p[i];
      if (c2 === null || c2 === undefined) continue;
      if (y >= 25) { var hw = Math.max(0, 6.5 - (y - 25) * 1.0), sway = Math.sin(y * 0.8) * 1.2; if (Math.abs(x - cx - sway) > hw) { b.p[i] = null; continue; } }
      var r = c2 >> 16 & 255, gg = c2 >> 8 & 255, bb = c2 & 255, l = (r * 0.3 + gg * 0.55 + bb * 0.15) / 255;
      b.p[i] = l < 0.16 ? 0x1e4a44 : mixc(0x3a8478, 0xe0fff4, clamp((l - 0.12) * 1.35, 0, 1));
    }
    for (y = 30; y < 35; y++) { var tx = Math.round(cx + 2 + (y - 30) * 0.8); if (tx >= 0 && tx < W) b.p[y * W + tx] = 0x9ad8c0; }   // the curl of the wisp
  }
  function skullPass(b, dir, skin) {                 // Grizelda's face: eye sockets, a nose hole and a toothy grin
    if (dir === 'up') return;
    var W = b.w, x, y, x0 = W, x1 = -1, y0 = 99, y1 = -1;
    for (y = 0; y < 18; y++) for (x = 0; x < W; x++) { var c = b.p[y * W + x]; if (c === skin) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (x1 < 0) return;
    function set(px, py, col) { if (px >= 0 && py >= 0 && px < W && py < b.h) b.p[py * W + px] = col; }
    var ey = y0 + 2, sock = 0x241c24;
    if (dir === 'down' || x1 - x0 >= 5) {
      var mid = Math.round((x0 + x1) / 2);
      set(mid - 2, ey, sock); set(mid - 1, ey, sock); set(mid - 2, ey + 1, sock); set(mid + 1, ey, sock); set(mid + 2, ey, sock); set(mid + 2, ey + 1, sock);
      set(mid, ey + 2, 0x5a5048);
      for (x = mid - 2; x <= mid + 2; x++) set(x, ey + 4, (x & 1) ? 0x8a8070 : 0xf8f4e8);
    } else {
      var fx = dir === 'right' ? x1 - 1 : x0 + 1;
      set(fx, ey, sock); set(fx, ey + 1, sock); set(dir === 'right' ? x1 : x0, ey + 2, 0x5a5048);
      set(fx, ey + 4, 0xf8f4e8); set(fx + (dir === 'right' ? -1 : 1), ey + 4, 0x8a8070);
    }
    for (y = 20; y < 30; y += 3) for (x = 0; x < W; x++) { var c3 = b.p[y * W + x]; if (c3 === LOOK_GRIZ.coat && ((x + y) % 4 === 0)) b.p[y * W + x] = 0x6a4a6a; }   // a little lace on the dress
  }
  function sheet(look, pass) {
    if (!(GW.Sprites && typeof GW.Sprites._drawChar === 'function')) return null;
    var list = [], f;
    function draw(o) { var b = GW.Sprites._drawChar(look, o); if (pass) pass(b, o.dir); return b; }
    try {
      DIRS.forEach(function (d) { for (f = 0; f < 3; f++) list.push({ n: 'idle-' + d + '-' + f, b: draw({ anim: 'idle', dir: d, f: f }) }); });
      DIRS.forEach(function (d) { for (f = 0; f < 6; f++) list.push({ n: 'walk-' + d + '-' + f, b: draw({ anim: 'walk', dir: d, f: f }) }); });
      for (f = 0; f < 2; f++) list.push({ n: 'sit-' + f, b: draw({ anim: 'sit', dir: 'down', f: f }) });
      for (f = 0; f < 4; f++) list.push({ n: 'wave-' + f, b: draw({ anim: 'wave', dir: 'down', f: f }) });
    } catch (e) { if (!list.length) return null; }
    var o = IA.cnv(FW * list.length, FH), img = o.g.createImageData(FW * list.length, FH), d = img.data;
    list.forEach(function (it, i) { var b = it.b; for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * FW * list.length + i * FW + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; } });
    o.g.putImageData(img, 0, 0);
    list.forEach(function (it, i) { it.x = i * FW; });
    return { c: o.c, frames: list };
  }
  Cay._sheet = function (who) { IA = IA || GW.IslandArt; return who === 'ninefog' ? sheet(LOOK_NINEFOG, function (b) { ghostPass(b); }) : who === 'grizelda' ? sheet(LOOK_GRIZ, function (b, d) { skullPass(b, d, LOOK_GRIZ.skin); }) : sheet(LOOK_ROAR); };
  Cay._ghostPass = ghostPass; Cay._skullPass = skullPass; Cay.LOOKS = { ninefog: LOOK_NINEFOG, grizelda: LOOK_GRIZ };
  function personKey(id) {
    var sc = S.scene;
    if (id === 'roarick') {
      safe('crew', function () { if (GW.PirateCrew && GW.PirateCrew.ensure) GW.PirateCrew.ensure(sc); });
      var t = sc.textures.exists('gw-char-roarick') && sc.textures.get('gw-char-roarick');
      if (t && (!t.has || t.has('idle-down-0'))) return 'gw-char-roarick';
    }
    var key = 'gwc-' + id;
    if (!sc.textures.exists(key)) {
      var shs = Cay._sheet(id);
      if (!shs) { var bo = IA.cnv(FW, FH); IA.R(bo.g, 8, 14, 10, 20, 0x2a2a3a); IA.R(bo.g, 9, 4, 8, 10, 0xd8e8e0); shs = { c: bo.c, frames: [{ n: 'idle-down-0', x: 0 }] }; }
      tex(key, shs.c); var T = sc.textures.get(key);
      shs.frames.forEach(function (fr) { if (!T.has(fr.n)) T.add(fr.n, 0, fr.x, 0, FW, FH); });
    }
    return key;
  }
  function hasFrame(key, n) { var t = S.scene.textures.get(key); return !!(t && (!t.has || t.has(n))); }
  var ANIM = { idle: { seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], fps: 3 }, walk: { n: 6, fps: 10 }, sit: { seq: [0, 0, 0, 1, 1, 1], fps: 2 }, wave: { n: 4, fps: 7 } };
  function frameName(a, time) {
    var anim = a.float && a.anim === 'walk' ? 'idle' : a.anim, an = ANIM[anim] || ANIM.idle, seq = an.seq, n = seq ? seq.length : an.n, k = Math.floor(time / (1000 / an.fps)) % n, f = seq ? seq[k] : k;
    var nm = (anim === 'idle' || anim === 'walk') ? anim + '-' + a.face + '-' + f : anim + '-' + f;
    if (hasFrame(a.key, nm)) return nm;
    nm = 'idle-' + a.face + '-0'; return hasFrame(a.key, nm) ? nm : 'idle-down-0';
  }
  /* routes: stops { x, y (cells), anim, face, dwell:[a,b], act }; no dwell = a waypoint. Every route is checked headless (review/v21-a). */
  var ROUTES = {
    ninefog: [{ x: 8.6, y: 8.2, face: 'down', dwell: [4000, 7000], act: 'Floating outside the Everlasting' }, { x: 10.2, y: 7.4 },
      { x: 12.2, y: 7.3, face: 'up', dwell: [6000, 9000], act: 'Practising "boo" on a signpost' }, { x: 14.3, y: 7.6 },
      { x: 15.2, y: 8.6 }, { x: 15.0, y: 9.8 }, { x: 13.4, y: 9.7, face: 'left', dwell: [5000, 8000], act: 'Taking tea (it goes straight through)' },
      { x: 13.8, y: 11.0 }, { x: 12.8, y: 12.6, face: 'down', dwell: [4000, 7000], act: 'Haunting the tide line. The tide is unbothered.' }, { x: 11.4, y: 11.8 }, { x: 10.2, y: 11.2 }, { x: 9.4, y: 10.4 }, { x: 9.0, y: 9.9 }],   // v21.1: round the lamps, not through them
    grizelda: [{ x: 13.1, y: 10.9, face: 'up', dwell: [6000, 10000], act: 'Pouring tea for everyone, seen and unseen' }, { x: 14.5, y: 10.4 },
      { x: 13.7, y: 9.6, face: 'up', dwell: [3000, 5000], act: 'Trimming the lantern wicks' }, { x: 15.0, y: 9.6 }, { x: 14.6, y: 7.5 },
      { x: 13.2, y: 7.2, face: 'up', dwell: [5000, 8000], act: 'Straightening the signposts' }, { x: 11.0, y: 7.4 }, { x: 10.6, y: 9.4 },
      { x: 11.6, y: 10.9, face: 'right', dwell: [4000, 6000], act: 'Looking for her jaw (it is in the teapot)' }],
    roarick: [{ x: 23.8, y: 9.0, face: 'right', dwell: [5000, 8000], act: 'Guarding the ship. From the jetty. Bravely.' }, { x: 21.3, y: 9.0, face: 'left', dwell: [2500, 4500], act: 'Pacing the jetty' },
      { x: 19.4, y: 9.2 }, { x: 19.0, y: 10.0, anim: 'sit', face: 'down', dwell: [5000, 7000], act: 'Crouched behind the barrels. "Tactically."' }, { x: 19.4, y: 9.2 }, { x: 22.4, y: 9.0, face: 'right', dwell: [3000, 5000], act: 'Pacing the jetty, jumping at shadows' }]
  };
  Cay._routes = ROUTES;
  // v21.1: walkers go round things. A* on the Cay grid (no corner cutting), used for going in and out of the Hollow Hulk and for
  // Roarick's dash to the barrels; before this they faded out where they stood and cut straight lines through the barrels and signposts.
  var ROUND = [[L.tea.x, L.tea.y, 0.95]];               // the tea table and its chairs are wider than their one cell
  function freeCell(a, b) { return a >= 0 && b >= 0 && a < COLS + 4 && b < ROWS && !world.blocked.has(a + ',' + b) && !ROUND.some(function (r) { return Math.hypot(a - r[0], b - r[1]) < r[2]; }); }
  function findPath(fx, fy, tx, ty) {
    var sx = Math.round(fx), sy = Math.round(fy), ex = Math.round(tx), ey = Math.round(ty), k0 = sx + ',' + sy;
    if (sx === ex && sy === ey) return [];
    var open = [[sx, sy]], came = {}, g = {}, f = {}, it = 0, D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    g[k0] = 0; f[k0] = Math.hypot(ex - sx, ey - sy);
    while (open.length && it++ < 4000) {
      var bi = 0; for (var i = 1; i < open.length; i++) if (f[open[i][0] + ',' + open[i][1]] < f[open[bi][0] + ',' + open[bi][1]]) bi = i;
      var cur = open.splice(bi, 1)[0], ck = cur[0] + ',' + cur[1];
      if (cur[0] === ex && cur[1] === ey) { var out = [], kk = ck; while (came[kk]) { var pp = kk.split(','); out.unshift({ x: +pp[0], y: +pp[1] }); kk = came[kk]; } return out; }
      for (var d = 0; d < 8; d++) {
        var nx = cur[0] + D[d][0], ny = cur[1] + D[d][1], isT = nx === ex && ny === ey;
        if (!freeCell(nx, ny) && !isT) continue;
        if (d >= 4 && (!freeCell(cur[0] + D[d][0], cur[1]) || !freeCell(cur[0], cur[1] + D[d][1]))) continue;
        var nk = nx + ',' + ny, ng = g[ck] + (d >= 4 ? 1.414 : 1);
        if (g[nk] == null || ng < g[nk]) { came[nk] = ck; g[nk] = ng; f[nk] = ng + Math.hypot(ex - nx, ey - ny); if (!open.some(function (q) { return q[0] === nx && q[1] === ny; })) open.push([nx, ny]); }
      }
    }
    return null;
  }
  Cay._findPath = findPath;
  // a path from (x,y) to the stop (tx,ty): step to the nearest free cell centre first, then A*, then the exact stop
  function pathTo(x, y, tx, ty) {
    var p = findPath(x, y, tx, ty);
    if (!p) return [{ x: tx, y: ty }];
    if (p.length && Math.hypot(p[p.length - 1].x - tx, p[p.length - 1].y - ty) > 0.01) p.push({ x: tx, y: ty }); else if (!p.length) p.push({ x: tx, y: ty });
    if (Math.hypot(Math.round(x) - x, Math.round(y) - y) > 0.05) p.unshift({ x: Math.round(x), y: Math.round(y) });
    return p;
  }
  function walkPath(a, dt) {                           // true when the path is done
    while (a.path && a.path.length) {
      var n = a.path[0], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy), st = a.speed * dt / 1000;
      if (d <= st) { a.x = n.x; a.y = n.y; a.path.shift(); dt -= d / a.speed * 1000; if (dt <= 0) break; continue; }
      a.x += dx / d * st; a.y += dy / d * st; a.face = faceOf(dx, dy); a.anim = 'walk'; a.moving = true; return false;
    }
    return !a.path || !a.path.length;
  }
  var HULK_DOOR = { x: 7.45, y: 6.95 };
  function makeActor(info, route, o) {
    var key = personKey(info.id), s0 = route[0];
    var a = { info: info, id: info.id, key: key, route: route, x: s0.x, y: s0.y, i: 0, moving: false, dwell: 1000 + Math.random() * 2000, anim: s0.anim || 'idle', face: s0.face || 'down',
      act: s0.act || '', alpha: 1, talk: 0, chat: 9000 + Math.random() * 9000, float: !!(o && o.float), speed: (o && o.speed) || 1.0, inside: o && o.inside, phase: Math.random() * 900 };
    a.img = reg(S.scene.add.image(0, 0, key, 'idle-down-0').setOrigin(0.5, 1).setScale(2).setDepth(depth(a.x, a.y) + 5));
    if (a.float) { a.img.setAlpha(0.82); a.halo = reg(S.scene.add.image(0, 0, radialTex('cay-ghostglow', 64, [[0, 'rgba(160,255,220,0.7)'], [0.5, 'rgba(110,230,190,0.25)'], [1, 'rgba(80,200,170,0)']])).setBlendMode(BM('ADD')).setDepth(DEPTH.pool - 2).setDisplaySize(90, 110)); }
    a.zone = zone('who-' + info.id, 0, 0, 40, 76, { label: info.name.replace('Captain ', 'Capt. '), pri: 6, act: function () { clickPerson(a); } });
    S.actors.push(a);
    return a;
  }
  function clickPerson(a) {
    a.talk = 2800; a.nline = (a.nline || 0) + 1;
    var ls = a.info.lines, p = a.img;
    say(p.x, p.y - 80, ls[(a.nline - 1) % ls.length]);
    if (a.id === 'grizelda' && S.jaw && !S.jaw.t) S.jaw.t = 1;
    if (typeof S.opts.onInfo === 'function') safe('info', function () { S.opts.onInfo({ id: a.id, name: a.info.name, role: a.info.role, activity: a.act }); });
  }
  function tickActor(a, dt, time) {
    var t = S.t, inside = !!(a.inside && a.inside(t)), here;
    a.talk = Math.max(0, a.talk - dt);
    // v21.1: in and out of the Hollow Hulk by its door (walk there, fade at the door; come out at the door, walk to the first stop)
    if (a.inside) {
      if (a.mode == null) { a.mode = inside ? 'gone' : 'route'; if (inside) a.alpha = 0; }
      if (inside && (a.mode === 'route' || a.mode === 'out')) { a.mode = 'in'; a.path = pathTo(a.x, a.y, 8, 7).concat([{ x: HULK_DOOR.x, y: HULK_DOOR.y }]); a.held = false; }
      if (!inside && (a.mode === 'gone' || a.mode === 'in')) { a.mode = 'out'; if (a.alpha <= 0.01) { a.x = HULK_DOOR.x; a.y = HULK_DOOR.y; } a.path = pathTo(a.x, a.y, a.route[0].x, a.route[0].y); a.i = 0; }
      if (a.mode === 'in') { if (walkPath(a, dt)) { a.alpha = Math.max(0, a.alpha - dt / 500); a.anim = 'idle'; a.face = 'up'; a.moving = false; if (a.alpha === 0) a.mode = 'gone'; } }
      else if (a.mode === 'out') { a.alpha = Math.min(1, a.alpha + dt / 500); if (walkPath(a, dt) && a.alpha >= 1) { a.mode = 'route'; a.moving = false; var s0 = a.route[0]; a.anim = s0.anim || 'idle'; a.face = s0.face || 'down'; a.dwell = s0.dwell ? s0.dwell[0] : 1500; if (s0.act) a.act = s0.act; } }
      here = a.mode === 'route';
    } else { here = true; a.alpha = Math.min(1, a.alpha + dt / 700); }
    var hold = a.hold && a.hold(t);
    if (hold && !a.holding) { a.holding = true; var h0 = a.route[hold.i]; a.path = pathTo(a.x, a.y, h0.x, h0.y); }      // v21.1: round the barrels, not through them
    if (!hold && a.holding) { a.holding = false; a.path = null; }
    if (a.mode === 'in' || a.mode === 'out' || a.mode === 'gone') { /* handled above */ }
    else if (hold) {                                         // pinned to a stop (Roarick behind the barrels at night)
      var hs = a.route[hold.i];
      if (walkPath(a, dt)) { a.x = hs.x; a.y = hs.y; a.anim = hs.anim || 'idle'; a.face = hs.face || 'down'; a.act = hold.act || hs.act || a.act; a.moving = false; a.i = hold.i; a.dwell = 1500; a.held = true; }
    } else if (here && a.alpha > 0.3 && a.talk <= 0) {
      if (a.held) { a.held = false; a.act = a.route[a.i].act || 'Pacing the jetty'; }
      var tg = a.route[a.i];
      if (a.moving) {
        var dx = tg.x - a.x, dy = tg.y - a.y, d = Math.hypot(dx, dy), step = a.speed * dt / 1000;
        if (d <= step) {
          a.x = tg.x; a.y = tg.y;
          if (tg.dwell) { a.moving = false; a.anim = tg.anim || 'idle'; a.face = tg.face || 'down'; a.dwell = tg.dwell[0] + Math.random() * (tg.dwell[1] - tg.dwell[0]); if (tg.act) a.act = tg.act; }
          else a.i = (a.i + 1) % a.route.length;
        } else { a.x += dx / d * step; a.y += dy / d * step; a.face = faceOf(dx, dy); a.anim = 'walk'; }
      } else { a.dwell -= dt; if (a.dwell <= 0) { a.i = (a.i + 1) % a.route.length; a.moving = true; } }
    } else if (a.talk > 0 && a.anim === 'walk') a.anim = 'idle';
    var p = iso(a.x, a.y), bob = a.float ? Math.sin(time * 0.0024 + a.phase) * 5 - 8 : 0;
    a.img.setPosition(Math.round(p.x), Math.round(p.y + 2 + bob)).setDepth(depth(a.x, a.y) + 5).setAlpha(a.alpha * (a.float ? 0.74 + 0.12 * Math.sin(time * 0.0017 + a.phase) + 0.1 * S.night : 1));
    a.img.setFrame(frameName(a, time + a.phase));
    if (a.halo) a.halo.setPosition(p.x, p.y - 34 + bob).setAlpha(a.alpha * (0.12 + 0.45 * S.night + 0.12 * S.dusk));
    moveZone(a.zone, p.x, p.y - 36 + bob); a.zone.off = a.alpha < 0.5;
    if (here && a.alpha > 0.9 && a.info.chatter && S.active) {
      a.chat -= dt;
      if (a.chat <= 0) {
        a.chat = 15000 + Math.random() * 15000;
        if (Math.random() < 0.55) { say(p.x, p.y - 82, a.info.chatter[(Math.random() * a.info.chatter.length) | 0]); if (a.id === 'ninefog') S.booT = time; }
      }
    }
  }
  function faceOf(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
  Cay.list = function () {
    var t = S.t;
    return (S.actors || []).map(function (a) { var h = !(a.inside && a.inside(t)); return { id: a.id, name: a.info.name, role: a.info.role, activity: h ? a.act : (a.id === 'ninefog' ? 'Inside the Hollow Hulk, practising "boo" at his mirror' : 'Inside the Hollow Hulk'), here: h }; });
  };

  // =====================================================================================================
  // builders
  // =====================================================================================================
  function dayState() {
    var t = S.getTime ? S.getTime() : 0.3;
    t = ((t % 1) + 1) % 1;
    var n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t), night = sstep(0.5, 0.9, n);
    var dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - night * 0.7);
    S.night = night; S.dusk = dusk; S.t = t;
  }
  function buildGround() {
    var sc = S.scene, G = paintGround(), b = plan().bounds, TW = G.w, TH = G.h, r = IA.rng(77), i, k, x, y, o;
    reg(sc.add.image(b.x, b.y, tex('cay-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    S.glints = [];
    for (k = 0; k < 2; k++) {
      o = IA.cnv(TW, TH);
      for (i = 0; i < 700; i++) {
        x = (r() * TW) | 0; y = (r() * TH) | 0;
        var mt = G.mat[y * TW + x];
        if (mt !== 4 && mt !== 8) continue;
        if (r() < 0.6) IA.R(o.g, x, y, 2 + (r() * 3 | 0), 1, 0xa8c8b8, 0.6); else IA.P(o.g, x, y, 0xd8f0e0);
      }
      S.glints.push(reg(sc.add.image(b.x, b.y, tex('cay-glint-' + k, o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + k)));
    }
    S.foam = [];
    for (k = 0; k < 3; k++) {
      o = IA.cnv(TW, TH);
      for (y = 0; y < TH; y++) for (x = 0; x < TW; x++) {
        var f = G.fa[y * TW + x];
        if (f > 0.7 || G.mat[y * TW + x] === 5) continue;
        var u = (G.Y0 + y + 0.5) / 16 + (G.X0 + x + 0.5) / 32, v = (G.Y0 + y + 0.5) / 16 - (G.X0 + x + 0.5) / 32;
        var lo = 0.1 + k * 0.16, hi = lo + 0.2;
        if (f > lo && f < hi && fbm(u * 3.4 + k * 5.1, v * 3.4 - k * 1.7) > 0.54) IA.P(o.g, x, y, 0xdce8e0, 0.85);
      }
      var ft = IA.trim(o.c); S.foam.push(reg(sc.add.image(b.x + ft.x * 2, b.y + ft.y * 2, tex('cay-foam-' + k, ft.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + 5 + k * 0.1)));
    }
  }
  function buildStructures() {
    var sc = S.scene, i;
    S.doors = {};
    // --- the Everlasting (the Hollow Hulk) ---
    var gl = art('galleon', artGalleon), Gp = L.galleon;
    var grect = { x0: Gp.a - 1.4, y0: Gp.b0, x1: Gp.a + 1.3, y1: Gp.b1 };
    stripsOf('cay-galleon', gl.c, gl, Gp.a, Gp.b0, grect, 1);
    if (gl.glow) S.glows.push({ imgs: stripsOf('cay-galleon-g', gl.glow, gl, Gp.a, Gp.b0, grect, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'ghost', amp: 1 });
    shadow(Gp.a + 1.2, (Gp.b0 + Gp.b1) / 2 + 0.6, 420, 120);
    var gp0 = iso(Gp.a, Gp.b0);
    S.doors.hulk = { x: gp0.x + (gl.door.x - gl.ax) * 2, y: gp0.y + (gl.door.y - gl.ay) * 2 };
    S.galleonAt = iso(Gp.a, (Gp.b0 + Gp.b1) / 2);
    var dgk = radialTex('cay-doorglow', 64, [[0, 'rgba(150,255,190,0.9)'], [0.4, 'rgba(100,230,160,0.4)'], [1, 'rgba(60,200,130,0)']]);
    S.glows.push({ imgs: [reg(sc.add.image(S.doors.hulk.x, S.doors.hulk.y + 6, dgk).setBlendMode(BM('ADD')).setDepth(DEPTH.win).setDisplaySize(70, 80).setAlpha(0))], kind: 'ghost', amp: 0.9 });
    light(S.doors.hulk.x + 30, S.doors.hulk.y - 40, S.doors.hulk.y + 30, 160, 7.7, { green: true, k: 0.9 });     // a green lantern by the hole
    var hl = IA.cnv(10, 18); IA.R(hl.g, 4, 0, 1, 5, 0x2e2c34); IA.R(hl.g, 1, 5, 8, 10, 0x1e1c22); IA.R(hl.g, 2, 6, 6, 8, 0x9cffc0); IA.R(hl.g, 4, 7, 2, 5, 0xe8fff0); IA.R(hl.g, 1, 15, 8, 1, 0x44424a); IA.outlinePx(hl, 0x101010);
    reg(sc.add.image(S.doors.hulk.x + 30, S.doors.hulk.y - 44, tex('cay-hulklamp', hl.c)).setScale(2).setDepth(depth(L.door.gx + 0.6, L.door.gy) + 3));
    // a plank ramp up to the hole in the hull
    var rk = IA.cnv(30, 20); for (i = 0; i < 24; i++) IA.R(rk.g, 3 + i, 12 - Math.round(i * 0.4), 1, 4, i % 4 ? 0x6a5e4e : 0x4a4036); IA.outlinePx(rk, 0x161616);
    var rpp = iso(L.door.gx + 0.35, L.door.gy + 0.1); reg(sc.add.image(rpp.x, rpp.y - 8, tex('cay-ramp', rk.c)).setOrigin(0.5, 0.5).setScale(2).setDepth(depth(L.door.gx + 0.4, L.door.gy) + 2));
    // --- the jetty (deck along +a) and its pilings ---
    var J = L.jetty, pd = art('jetty', function () { return IA.pier({ nx: J.nx, ny: 1, deckOnly: true, seed: 21 }); });
    put('jetty', pd, J.x0, J.y, 0).setDepth(DEPTH.decal);
    var pil = art('piling-a', function () { return IA.piling(8, 3); }), pil2 = art('piling-b', function () { return IA.piling(5, 4); });
    for (i = 0; i <= J.nx; i++) [J.y - 0.46, J.y + 0.46].forEach(function (yy, j) { var xx = J.x0 - 0.5 + i; put((i + j) % 2 ? 'piling-a' : 'piling-b', (i + j) % 2 ? pil : pil2, xx + (i === 2 ? 0.08 : 0), yy, 2); });
    // the sign at the foot of the jetty (tapping it, or the jetty end, sails home)
    var sg = art('sign', artSign), sgi = put('sign', sg, L.sign.x, L.sign.y, 3);
    S.signAt = { x: sgi.x, y: sgi.y - 50 };
    light(sgi.x + (sg.lamp.x - sg.ax) * 2, sgi.y + (sg.lamp.y - sg.ay) * 2, sgi.y + 8, 140, 2.2, { green: true, k: 0.9 });
    // --- the Purring Tempest at anchor off the jetty (Roarick's ship; skipped if js/pirate-isle.js is missing) ---
    var shp = Cay._shipArt || (GW.Pirate && GW.Pirate._art && GW.Pirate._art.shipA ? safe('ship', function () { return GW.Pirate._art.shipA(); }) : null);
    if (shp && shp.c) {
      Cay._shipArt = shp;
      var SH = L.ship, srect = { x0: SH.a - 3.1, y0: SH.b - 1, x1: SH.a + 3.1, y1: SH.b + 0.9 };
      S.ship = stripsOf('cay-ship', shp.c, shp, SH.a, SH.b, srect, 1);
      if (shp.glow) S.glows.push({ imgs: stripsOf('cay-ship-g', shp.glow, shp, SH.a, SH.b, srect, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'win', amp: 0.9 });
      S.shipBase = S.ship.map(function (im) { return im.y; });
      S.shipAt = iso(SH.a, SH.b);
    }
    // --- Signpost Corner: leaning driftwood signposts (v22; these were headstones) ---
    S.signImgs = [];
    L.signs.forEach(function (gv) { var hs = art('signpost' + gv[2], function () { return artSignpost(gv[2]); }); S.signImgs.push(put('signpost' + gv[2], hs, gv[0], gv[1], 2)); shadow(gv[0] + 0.3, gv[1] + 0.15, 30, 12); });
    // --- the tea table and Grizelda's lanterns ---
    var tt = art('tea', artTeaTable), ti = put('tea', tt, L.tea.x, L.tea.y, 3);
    shadow(L.tea.x + 0.2, L.tea.y + 0.2, 110, 40);
    S.teaAt = { x: ti.x, y: ti.y - 30 };
    tt.candles.forEach(function (c, j) { light(ti.x + (c[0] - tt.ax) * 2, ti.y + (c[1] - tt.ay) * 2, ti.y + 10, 120, 4 + j, { k: 0.7 }); });
    var lp = art('lamppost', artLampPost);
    L.lamps.forEach(function (q, j) { var im = put('lamppost', lp, q[0], q[1], 2); if (j) im.setFlipX(true); var lx = im.x + (j ? -1 : 1) * (lp.lamp.x - lp.ax) * 2; light(lx, im.y + (lp.lamp.y - lp.ay) * 2, im.y + 6, 220, 6 + j); });
    // --- barrels by the jetty (Roarick's "tactical position") ---
    var A_ = GW.WorldArt;
    S.barrelImgs = [];
    if (A_ && A_.barrel) { var br = art('barrel', A_.barrel); L.barrels.forEach(function (q) { S.barrelImgs.push(put('barrel', br, q[0], q[1], 3)); shadow(q[0] + 0.1, q[1] + 0.05, 34, 20); }); }
    else { var bo = IA.cnv(16, 20); IA.R(bo.g, 2, 2, 12, 16, 0x6a4a30); IA.R(bo.g, 2, 6, 12, 1, 0x2e2c34); IA.R(bo.g, 2, 13, 12, 1, 0x2e2c34); IA.outlinePx(bo); L.barrels.forEach(function (q) { S.barrelImgs.push(put('barrelx', { c: bo.c, ax: 8, ay: 18 }, q[0], q[1], 3)); }); }
    // --- dead trees ---
    L.trees.forEach(function (q) { var tr = art('tree' + q[2], function () { return artDeadTree(q[2]); }); put('tree' + q[2], tr, q[0], q[1], 2); shadow(q[0] + 0.5, q[1] + 0.2, 80, 26); });
  }
  function buildProps() {
    var sc = S.scene, r = IA.rng(55), props = plan().props;
    props.forEach(function (p, idx) {
      safe('prop-' + p.k, function () {
        var pos = iso(p.gx, p.gy), Pp, im;
        if (p.k === 'rocks') { Pp = art('rock' + (idx % 2), function () { return IA.smallRock(idx + 3, idx % 2 === 0); }); put('rock' + (idx % 2), Pp, p.gx, p.gy, 1); shadow(p.gx + 0.2, p.gy + 0.1, 46, 20); zone('prop-' + idx, pos.x, pos.y - 12, 46, 34, { lines: LINES.rocks, pri: 1 }); }
        else if (p.k === 'driftwood') { Pp = art('driftwood', function () { return IA.driftwood(4); }); im = put('driftwood', Pp, p.gx, p.gy, 0); if (idx % 2) im.setFlipX(true); zone('prop-' + idx, pos.x, pos.y - 6, 60, 26, { lines: LINES.driftwood, pri: 1 }); }
        else if (p.k === 'wardrobe') {                // v22: was a coffin on its end (too spooky); now a cheerful driftwood wardrobe
          Pp = art('wardrobe', function () { var o = IA.cnv(20, 36), g = o.g, y; for (y = 0; y < 30; y++) { IA.R(g, 2, 4 + y, 16, 1, y % 5 === 0 ? 0xb8aa8c : 0xd8ccb0); IA.P(g, 2, 4 + y, 0xe8e0c8); IA.P(g, 17, 4 + y, 0x9a8c70); }
            IA.R(g, 1, 2, 18, 3, 0x6aa094); IA.R(g, 1, 2, 18, 1, 0x8ac0b4); IA.R(g, 9, 6, 1, 26, 0x8a7c64); IA.P(g, 7, 18, 0xe8c050); IA.P(g, 11, 18, 0xe8c050);
            IA.R(g, 4, 8, 4, 3, 0x9ae8b0); IA.R(g, 12, 8, 4, 3, 0x9ae8b0); IA.R(g, 13, 22, 5, 4, 0xe0d098); IA.R(g, 14, 23, 3, 1, 0x3a3028); IA.R(g, 14, 25, 2, 1, 0x3a3028);
            IA.R(g, 3, 34, 3, 2, 0x8a7c64); IA.R(g, 14, 34, 3, 2, 0x8a7c64); IA.outlinePx(o, 0x1e2226); return { c: o.c, ax: 10, ay: 35 }; });
          put('wardrobe', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.2, p.gy + 0.1, 36, 14);
        } else if (p.k === 'shovel') {
          Pp = art('shovel', function () { var o = IA.cnv(12, 34), g = o.g; IA.R(g, 5, 2, 2, 22, 0x6a5a44); IA.R(g, 3, 1, 6, 2, 0x6a5a44); IA.R(g, 3, 24, 6, 8, 0x5a5a62); IA.R(g, 4, 24, 2, 7, 0x7a7a82); IA.R(g, 6, 8, 3, 2, 0xc84a6a); IA.outlinePx(o, 0x121212); return { c: o.c, ax: 6, ay: 30 }; });
          put('shovel', Pp, p.gx, p.gy, 2);
        }
        if (p.say) zone('prop-' + idx, pos.x, pos.y - 26, 40, 60, { label: '', lines: LINES[p.say], pri: 2 });
      });
    });
    // dead grass tufts at the edges (grey and dry)
    var G = paintGround(), tries = 0, placed = 0;
    while (placed < 18 && tries < 700) {
      tries++;
      var gx = 2 + r() * 19, gy = 2 + r() * 13, ip = iso(gx, gy), px = Math.floor((ip.x - plan().bounds.x) / 2), py = Math.floor((ip.y - plan().bounds.y) / 2);
      var mm = G.mat[py * G.w + px];
      if (mm !== 1 && mm !== 2) continue;
      if (plan().blocked[Math.round(gx) + ',' + Math.round(gy)]) continue;
      var tg = art('tuft' + (placed % 3), function () { var o = IA.seaGrass(placed % 3 + 5), id = o.c.getContext('2d').getImageData(0, 0, o.c.width, o.c.height), d = id.data; for (var q = 0; q < d.length; q += 4) { if (!d[q + 3]) continue; var l = (d[q] + d[q + 1] + d[q + 2]) / 3; d[q] = l * 0.8 + 20; d[q + 1] = l * 0.82 + 18; d[q + 2] = l * 0.66 + 12; } o.c.getContext('2d').putImageData(id, 0, 0); return o; });
      var im2 = put('tuft' + (placed % 3), tg, gx, gy, 0.5);
      S.sway.push({ img: im2, bx: im2.x, amp: 1, ph: r() * 6.283, sp: 0.0016 });
      placed++;
    }
    void sc;
  }
  function buildFx() {
    var sc = S.scene, i, r = IA.rng(909), b = plan().bounds;
    // will-o'-the-wisps: little green lights drifting over the sand and the water
    var wk = radialTex('cay-wisp', 32, [[0, 'rgba(230,255,235,1)'], [0.25, 'rgba(140,255,180,0.8)'], [1, 'rgba(60,220,130,0)']]);
    S.wisps = [];
    for (i = 0; i < 9; i++) {
      var gx = 3 + r() * 18, gy = 3 + r() * 11, p = iso(gx, gy);
      S.wisps.push({ img: reg(sc.add.image(p.x, p.y, wk).setBlendMode(BM('ADD')).setDepth(DEPTH.drift + 2).setDisplaySize(22, 22).setAlpha(0)), x: p.x, y: p.y - 30 - r() * 40, ph: r() * 6.28, sp: 0.0005 + r() * 0.0006, rx: 30 + r() * 50, ry: 10 + r() * 16 });
    }
    // fog banks: soft wide strips that drift slowly across (grey by day, green-lit at night)
    var fk = 'cay-fogband';
    if (!sc.textures.exists(fk)) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 64; var g = c.getContext('2d');
      for (var y = 0; y < 64; y++) for (var x = 0; x < 256; x += 2) {
        var n = fbm(x * 0.03, y * 0.12) * 0.8 + fbm(x * 0.09 + 5, y * 0.3) * 0.2, ey = 1 - Math.abs(y - 32) / 32, ex = Math.min(1, Math.min(x, 256 - x) / 60);
        var a = clamp((n - 0.35) * 1.6, 0, 1) * ey * ex;
        if (a <= 0.02) continue;
        g.fillStyle = 'rgba(255,255,255,' + (a * 0.9).toFixed(3) + ')'; g.fillRect(x, y, 2, 1);
      }
      sc.textures.addCanvas(fk, c);
    }
    // a grey veil over the whole cay by day (the drizzle-mist); it thins at dusk and becomes a faint green haze at night
    var vk = 'cay-veil'; if (!sc.textures.exists(vk)) { var vc = IA.cnv(8, 8); IA.R(vc.g, 0, 0, 8, 8, 0xffffff); tex(vk, vc.c); }
    S.veil = reg(sc.add.image(b.x + b.w / 2, b.y + b.h / 2, vk).setDepth(DEPTH.fog - 1).setDisplaySize(b.w + 400, b.h + 400));
    S.fog = [];
    for (i = 0; i < 9; i++) {
      var fy = b.y + 120 + i * (b.h - 200) / 9, fx = b.x + r() * b.w;
      S.fog.push({ img: reg(sc.add.image(fx, fy, fk).setDepth(DEPTH.fog + i).setDisplaySize(700 + r() * 500, 110 + r() * 60)), x: fx, y: fy, sp: (0.008 + r() * 0.012) * (i % 2 ? 1 : -1), ph: r() * 6.28 });
    }
    // drizzle: thin grey streaks by day
    var dk = 'cay-drizzle';
    if (!sc.textures.exists(dk)) { var dc = IA.cnv(3, 8); IA.R(dc.g, 2, 0, 1, 2, 0xd8e4e0, 0.7); IA.R(dc.g, 1, 2, 1, 3, 0xd8e4e0, 0.6); IA.R(dc.g, 0, 5, 1, 3, 0xd8e4e0, 0.5); tex(dk, dc.c); }
    S.drops = [];
    for (i = 0; i < 70; i++) S.drops.push({ img: reg(sc.add.image(0, 0, dk).setScale(2).setDepth(DEPTH.fog + 20).setAlpha(0)), x: b.x + r() * b.w, y: b.y + r() * b.h, sp: 0.25 + r() * 0.15 });
    // the drifting tricorne (an egg) and the wisp-crab
    var ha = art('hat', artHat), hk = tex('cay-hat', ha.c), hT = sc.textures.get(hk);
    for (i = 0; i < 2; i++) if (!hT.has('f' + i)) hT.add('f' + i, 0, i * ha.w, 0, ha.w, ha.h);
    var hp = iso(L.hat.x, L.hat.y);
    S.hat = { img: reg(sc.add.image(hp.x, hp.y - 20, hk, 'f0').setScale(2).setDepth(depth(L.hat.x, L.hat.y) + 6).setAlpha(0.85)), x: hp.x, y: hp.y - 22 };
    S.hat.glow = reg(sc.add.image(hp.x, hp.y - 20, radialTex('cay-ghostglow', 64, [[0, 'rgba(160,255,220,0.7)'], [0.5, 'rgba(110,230,190,0.25)'], [1, 'rgba(80,200,170,0)']])).setBlendMode(BM('ADD')).setDepth(DEPTH.pool - 2).setDisplaySize(60, 40));
    var cb = art('crab', artCrab), ck = tex('cay-crab', cb.c), cT = sc.textures.get(ck);
    for (i = 0; i < 4; i++) if (!cT.has('f' + i)) cT.add('f' + i, 0, i * cb.w, 0, cb.w, cb.h);
    S.crab = { img: reg(sc.add.image(0, 0, ck, 'f0').setOrigin(0.5, 1).setScale(2)), u: 0, dir: 1, pause: 0 };
    S.crab.glow = reg(sc.add.image(0, 0, radialTex('cay-wisp', 32, [])).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setDisplaySize(40, 40));
    S.crab.zone = zone('crab', 0, 0, 44, 36, { label: 'Wisp-crab', pri: 7, act: function () {
      say(S.crab.img.x, S.crab.img.y - 34, ['A little crab with its own lantern on a stick. It is out looking for something. It will not say what. It is a crab.', 'The wisp-crab holds up its lantern at you, very seriously, then scuttles on. You have been inspected.'][(S.crab.n = (S.crab.n || 0) + 1) % 2]);
      S.crab.pause = 2500;
      if (typeof S.opts.onSight === 'function') safe('sight', function () { S.opts.onSight('wisp-crab'); });
    } });
    // Grizelda's jaw (it pops off when she laughs, rolls a little way, and she fetches it)
    var jw = IA.cnv(8, 5); IA.R(jw.g, 1, 0, 6, 3, 0xe8e2cc); IA.R(jw.g, 2, 0, 1, 1, 0xf8f4e8); IA.R(jw.g, 4, 0, 1, 1, 0xf8f4e8); IA.R(jw.g, 0, 1, 1, 1, 0xe8e2cc); IA.R(jw.g, 7, 1, 1, 1, 0xe8e2cc); IA.outlinePx(jw, 0x1a1418);
    S.jaw = { img: reg(sc.add.image(0, 0, tex('cay-jaw', jw.c)).setScale(2).setAlpha(0)), t: 0 };
  }

  // ---------- eggs ----------
  function eggLabel(id) { var es = S.opts.eggs || []; for (var i = 0; i < es.length; i++) if (es[i] && es[i].id === id && es[i].label) return es[i].label; return EGG_DEFS[id] || ''; }
  function eggIsFound(id) {
    if (typeof S.opts.isFound === 'function') { try { if (S.opts.isFound(id)) return true; } catch (e) { /* ignore */ } }
    var es = S.opts.eggs || []; for (var i = 0; i < es.length; i++) if (es[i] && es[i].id === id && es[i].found) return true;
    return !!S.foundSet[id];
  }
  function buildEggs() {
    var sc = S.scene, g3 = L.signs[2], gp = iso(g3[0], g3[1]), bp = iso(L.barrels[0][0], L.barrels[0][1]);
    var pos = {
      'cay-headstone-pun': { x: gp.x, y: gp.y - 50 },
      'cay-hat-seeks-head': { x: S.hat.x, y: S.hat.y - 34 },
      'cay-roarick-hides': { x: bp.x + 6, y: bp.y - 62 }
    };
    S.eggPos = pos;
    var list = Object.keys(pos).map(function (id) { return { id: id, gx: 0, gy: 0, dx: pos[id].x, dy: pos[id].y + 10, found: eggIsFound(id) }; });
    var stars = null;
    if (GW.World && GW.World.placeEggs) stars = safe('placeEggs', function () { return GW.World.placeEggs(sc, list); });
    stars = stars || {};
    Object.keys(pos).forEach(function (id, j) {
      var st = stars[id];
      if (!st) {
        var o = IA.cnv(9, 9);
        IA.R(o.g, 3, 0, 3, 9, 0x8a5a1c); IA.R(o.g, 0, 3, 9, 3, 0x8a5a1c); IA.R(o.g, 4, 1, 1, 7, 0xf0c24a); IA.R(o.g, 1, 4, 7, 1, 0xf0c24a); IA.R(o.g, 3, 3, 3, 3, 0xfff3c0);
        st = sc.add.image(pos[id].x, pos[id].y, tex('cay-star', o.c)).setScale(2).setDepth(DEPTH.egg + j * 3 + 2);
        st.gwId = id; st.gwScene = sc;
        if (sc.tweens) sc.tweens.add({ targets: st, alpha: { from: 0.55, to: 1 }, yoyo: true, repeat: -1, duration: 900 });
        if (eggIsFound(id)) st.setAlpha(0.15);
      }
      Cay.eggSprites[id] = st; reg(st);
      if (st.gwGlow) reg(st.gwGlow);
      if (st.gwRing) reg(st.gwRing);
      zone('egg-' + id, pos[id].x, pos[id].y + (id === 'cay-roarick-hides' ? 30 : id === 'cay-headstone-pun' ? 22 : 18), id === 'cay-hat-seeks-head' ? 80 : 56, id === 'cay-hat-seeks-head' ? 70 : 76, { egg: id, pri: 10, label: '' });
    });
  }
  Cay.markFound = function (id) {
    S.foundSet[id] = true;
    var st = Cay.eggSprites[id];
    if (st && GW.World && GW.World.setEggFound) safe('eggFound', function () { GW.World.setEggFound(st, true); });
    else if (st && st.setAlpha) st.setAlpha(0.15);
  };
  function clickEgg(id) {
    if (id === 'cay-roarick-hides' && S.roarick) { S.roarick.talk = 0; S.hideT = 9000; }         // he dives behind the barrels at once
    if (id === 'cay-hat-seeks-head') S.hatSpin = 1600;
    if (typeof S.opts.onEgg === 'function') safe('onEgg', function () { S.opts.onEgg(id); });
    else { var p = S.eggPos[id]; say(p.x, p.y - 30, eggLabel(id)); }
    Cay.markFound(id);
  }

  function enterRoom(key, wx, wy, fallback) {
    var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf(key) >= 0);
    if (can) { try { GW.Interior.go(key); return; } catch (e) { warn(key, e && e.message); } }
    say(wx, wy - 50, fallback);
  }
  function sailHome(z) {
    if (GW.Ferry && typeof GW.Ferry.sailBack === 'function') { try { GW.Ferry.sailBack(); return; } catch (e) { warn('sailBack', e && e.message); } }
    say((z.x0 + z.x1) / 2, z.y0, 'Ferry resting.');
  }
  function buildZones() {
    var D = S.doors;
    var hulkMsg = 'A voice from inside: "One moment! I am not decent! I am a ghost, I am never decent, but still!"';
    zone('hulk-door', D.hulk.x, D.hulk.y - 6, 90, 100, { label: 'The Hollow Hulk', pri: 4, act: function () { enterRoom('cay-hulk', D.hulk.x, D.hulk.y, hulkMsg); } });
    zone('galleon', S.galleonAt.x - 20, S.galleonAt.y - 70, 330, 230, { label: 'The Hollow Hulk', pri: 0, act: function () { enterRoom('cay-hulk', D.hulk.x, D.hulk.y, hulkMsg); } });   // the whole ship is the way in
    var gv = L.signs.map(function (g) { return iso(g[0], g[1]); });
    gv.forEach(function (p, j) { if (j === 2) return; zone('signpost-' + j, p.x, p.y - 22, 40, 50, { label: '', lines: [LINES.signposts[j]], pri: 3 }); });
    var gc = iso(13.2, 5.2); zone('signposts', gc.x, gc.y - 20, 240, 120, { label: 'Signpost Corner', lines: LINES.signposts.slice(3), pri: 0 });
    zone('tea', S.teaAt.x, S.teaAt.y, 110, 70, { label: 'Tea table', lines: LINES.tea, pri: 2 });
    L.trees.forEach(function (q, j) { var p = iso(q[0], q[1]); zone('tree-' + j, p.x, p.y - 80, 70, 150, { label: '', lines: LINES.tree, pri: 1 }); });
    L.barrels.forEach(function (q, j) { var p = iso(q[0], q[1]); zone('barrel-' + j, p.x, p.y - 16, 34, 40, { label: '', lines: LINES.barrel, pri: 2 }); });
    zone('sign', S.signAt.x, S.signAt.y, 100, 90, { label: 'Sail home with Roarick', pri: 4, act: sailHome });
    var je = iso(L.jetty.x0 + L.jetty.nx - 0.6, L.jetty.y); zone('jetty-end', je.x, je.y - 10, 90, 60, { label: 'Sail home with Roarick', pri: 3, act: sailHome });
    var jm = iso(L.jetty.x0 + 1.5, L.jetty.y); zone('jetty', jm.x, jm.y, 150, 60, { label: 'Jetty', lines: LINES.jetty, pri: -1 });
    if (S.shipAt) zone('ship', S.shipAt.x, S.shipAt.y - 120, 240, 240, { label: 'The Purring Tempest', pri: 1, act: function (z) {
      if (GW.Ferry && typeof GW.Ferry.sailBack === 'function') { say((z.x0 + z.x1) / 2, z.y0 + 40, LINES.ship[0] + ' Tap the jetty to sail home.'); return; }
      say((z.x0 + z.x1) / 2, z.y0 + 40, LINES.ship[0]);
    } });
  }

  // ---------- pointer handling ----------
  function installInput() {
    var sc = S.scene, down = null;
    if (!sc.input || typeof sc.input.on !== 'function') return;
    function wp(p) { var cam = sc.cameras && sc.cameras.main; return cam && cam.getWorldPoint ? cam.getWorldPoint(p.x, p.y) : { x: p.worldX, y: p.worldY }; }
    function inRoom() { return !!(GW.Interior && typeof GW.Interior.isOpen === 'function' && GW.Interior.isOpen()); }
    function pinch() { var p2 = sc.input.pointer2; return !!(p2 && p2.isDown); }
    sc.input.on('pointerdown', function (p) { down = pinch() ? null : { x: p.x, y: p.y }; });
    sc.input.on('pointerup', function (p, over) {
      var d = down; down = null;
      if (!S.active || !d || inRoom() || pinch() || Math.hypot(p.x - d.x, p.y - d.y) > 10) return;
      if (over && over.length) return;
      var w = wp(p), z = w && zoneAtPoint(w.x, w.y);
      if (!z) return;
      setHover(null);
      safe('zone-' + z.id, function () { runZone(z); });
    });
    sc.input.on('pointermove', function (p) {
      if (!S.active) return;
      if (p.isDown || inRoom()) { setHover(null); return; }
      var w = wp(p); setHover(w ? zoneAtPoint(w.x, w.y) : null);
    });
  }
  function runZone(z) { if (z.egg) clickEgg(z.egg); else if (z.act) z.act(z); else if (z.lines && z.lines.length) say((z.x0 + z.x1) / 2, z.y0, lineOf0(z)); }
  Cay._zones = function () { return S.zones; };
  Cay._zoneAt = zoneAtPoint;
  Cay._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; runZone(z); return z.id; };
  Cay._eggPos = function () { return S.eggPos; };
  Cay._actors = function () { return S.actors; };

  // =====================================================================================================
  // install / camera / update
  // =====================================================================================================
  function resetState() {
    S.objs = []; S.zones = []; S.lights = []; S.glows = []; S.sway = []; S.glints = []; S.foam = []; S.actors = []; S.foundSet = S.foundSet || {};
    S.wisps = []; S.fog = []; S.drops = []; S.tip = null; S.hov = null; S.hovTag = null;
  }
  function setVisibleAll(v) { for (var i = 0; i < S.objs.length; i++) { try { S.objs[i].setVisible(v); } catch (e) { /* destroyed */ } } }
  function buildPeople() {
    var nf = makeActor(NINEFOG, ROUTES.ninefog, { float: true, speed: 0.75, inside: Cay.ninefogInside });
    var gz = makeActor(GRIZ, ROUTES.grizelda, { speed: 0.85, inside: Cay.grizeldaInside });
    var ro = makeActor(ROARICK, ROUTES.roarick, { speed: 1.25 });
    ro.hold = function (t) { if (S.hideT > 0 || t > 0.8 || t < 0.22) return { i: 3, act: S.hideT > 0 ? 'Diving behind the barrels. "TACTICALLY."' : 'Hiding behind the barrels. On purpose. All night.' }; return null; };
    S.roarick = ro; S.ninefog = nf; S.griz = gz;
  }

  Cay.install = function (scene, opts) {
    if (S.installed) return Cay;
    IA = GW.IslandArt;
    if (!scene || !scene.add || !IA) { warn('install skipped: scene or js/island-art.js missing'); return Cay; }
    S.installed = true; S.scene = scene; S.opts = opts || {};
    S.getTime = typeof S.opts.getTime === 'function' ? S.opts.getTime : function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    resetState(); ART = {};
    (S.opts.eggs || []).forEach(function (e) { if (e && e.found) S.foundSet[e.id] = true; });
    world.props = plan().props.map(function (p) { return { k: p.k, gx: p.gx, gy: p.gy, block: !!p.block }; });
    var t0 = Date.now();
    dayState();
    safe('ground', buildGround);
    safe('structures', buildStructures);
    safe('props', buildProps);
    safe('fx', buildFx);
    safe('people', buildPeople);
    safe('eggs', buildEggs);
    safe('zones', buildZones);
    safe('input', installInput);
    S.buildMs = Date.now() - t0;
    setVisibleAll(false);
    S.ready = true;
    return Cay;
  };

  function moveGrade(toIsle) {
    var st = S.scene && S.scene.__gwWorld;
    if (!st || !st.grade) return;
    var b = plan().bounds, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (toIsle) {
      if (!S.home) S.home = { gx: st.grade.x, gy: st.grade.y, bx: st.bloom && st.bloom.x, by: st.bloom && st.bloom.y, vx: st.vign && st.vign.x, vy: st.vign && st.vign.y, vw: st.vign && st.vign.displayWidth, vh: st.vign && st.vign.displayHeight };
      st.grade.setPosition(cx, cy);
      if (st.bloom) st.bloom.setPosition(cx, cy);
      if (st.vign) { st.vign.setPosition(cx, cy + 180); st.vign.setDisplaySize(b.w * 1.45, b.h * 1.3); }
    } else if (S.home) {
      st.grade.setPosition(S.home.gx, S.home.gy);
      if (st.bloom) st.bloom.setPosition(S.home.bx, S.home.by);
      if (st.vign) { st.vign.setPosition(S.home.vx, S.home.vy); st.vign.setDisplaySize(S.home.vw, S.home.vh); }
      S.home = null;
    }
  }
  function amb(v) { safe('amb', function () { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); }); }
  function camOf() { return S.scene && S.scene.cameras && S.scene.cameras.main; }
  function swapIn() {
    var cam = camOf(), b = plan().bounds, a = world.spots['ferry-landing'], p = iso(a.gx, a.gy);
    if (S.active) return;
    S.active = true;
    safe('vb', function () { if (cam && typeof cam.getBounds === 'function') { var vb = cam.getBounds(); if (vb && vb.width) S.vb = { x: vb.x, y: vb.y, w: vb.width, h: vb.height }; } });
    safe('unfocus', function () { if (GW.Activities && GW.Activities.unfocus) GW.Activities.unfocus(); });
    setVisibleAll(true);
    moveGrade(true);
    if (cam) {
      safe('stopFollow', function () { if (cam.stopFollow) cam.stopFollow(); });
      cam.setBounds(b.x, b.y, b.w, b.h);
      cam.centerOn(p.x - 300, p.y - 30);
    }
    dayState(); applyLight(0);
    if (!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen())) amb('cay');
    S.ambOn = true;
    fire('enter');
  }
  function swapOut() {
    var cam = camOf();
    if (!S.active) return;
    S.active = false;
    setHover(null);
    if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } S.tip = null; }
    setVisibleAll(false);
    moveGrade(false);
    if (S.ambOn) { S.ambOn = false; amb(null); }
    if (cam) {
      var vb = S.vb || (S.scene.world && S.scene.world.bounds) || { x: -1056, y: -480, w: 2432, h: 1680 };
      cam.setBounds(vb.x, vb.y, vb.w, vb.h);
      cam.centerOn((34.5 - 29.5) * 32, (34.5 + 29.5) * 16 - 40);
    }
    fire('leave');
  }
  function alreadyBlack(cam) { var f = cam && cam.fadeEffect; return !!(f && (f.isComplete || (f.isRunning && f.direction))); }
  function transition(swap, o) {
    o = o || {};
    var cam = camOf(), done = false;
    function go() { if (done) return; done = true; swap(); if (cam && cam.fadeIn && o.fade !== false) safe('fadeIn', function () { cam.fadeIn(o.fadeIn || 650, 0, 0, 0); }); }
    if (!cam || o.fade === false || alreadyBlack(cam) || !cam.fadeOut) { go(); return true; }
    safe('fadeOut', function () { cam.fadeOut(o.fadeOut || 260, 0, 0, 0, function (c, pr) { if (pr >= 1) go(); }); });
    if (root.setTimeout) root.setTimeout(go, (o.fadeOut || 260) + 220);
    return true;
  }
  Cay.enter = function (o) { if (!S.ready || S.active || S.moving) return false; S.moving = true; transition(swapIn, o); if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 700); else S.moving = false; return true; };
  Cay.leave = function (o) { if (!S.ready || !S.active || S.moving) return false; S.moving = true; transition(swapOut, o); if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 700); else S.moving = false; return true; };

  function applyLight(time) {
    var n = S.night, d = S.dusk, i, l, k;
    for (i = 0; i < S.lights.length; i++) {
      l = S.lights[i];
      var base = (l.pool ? (0.85 * n + 0.3 * d + 0.08) : (0.25 + 0.7 * n + 0.25 * d)) * (l.k || 1);
      l.img.setAlpha(clamp(base * (0.88 + 0.12 * Math.sin(time * 0.011 + l.ph) * Math.sin(time * 0.0047 + 1.3)), 0, 1));
    }
    var win = clamp(n + d * 0.8, 0, 1), ghost = clamp(0.25 + n * 0.85 + d * 0.5, 0, 1);
    for (i = 0; i < S.glows.length; i++) {
      var g = S.glows[i], a = (g.kind === 'win' ? win : ghost) * (g.amp || 1);
      if (g.kind === 'ghost') a *= 0.65 + 0.35 * Math.sin(time * 0.0013 + i);
      for (k = 0; k < g.imgs.length; k++) g.imgs[k].setAlpha(a);
    }
  }

  Cay.update = function (time, delta) {
    if (!S.ready || !S.active) return;
    safe('cay-update', function () {
      var i, s, dt = Math.min(100, delta || 16);
      dayState();
      var n = S.night, d = S.dusk, b = plan().bounds;
      if (S.ambOn && GW.Interior && GW.Interior.isOpen && !GW.Interior.isOpen() && S.ambWasRoom) { amb('cay'); }
      S.ambWasRoom = !!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen());
      S.lastLight = S.lastLight || 0;
      if (time - S.lastLight > 70) { S.lastLight = time; applyLight(time); }
      for (i = 0; i < S.glints.length; i++) { var ga = 0.5 + 0.5 * Math.sin(time * 0.0017 + i * 3.1); S.glints[i].setAlpha(ga * ga * (0.7 - 0.4 * n)); }
      for (i = 0; i < S.foam.length; i++) { var fa = Math.sin(time * 0.001 + i * 2.094); S.foam[i].setAlpha(Math.max(0, fa) * 0.75 * (1 - 0.35 * n)); }
      for (i = 0; i < S.sway.length; i++) { s = S.sway[i]; s.img.x = s.bx + Math.round(Math.sin(time * s.sp + s.ph) * s.amp); }
      if (S.ship) { var sb = Math.round(Math.sin(time * 0.0011) * 1) * 2; for (i = 0; i < S.ship.length; i++) S.ship[i].y = S.shipBase[i] + sb; }
      // fog: thick grey drizzle by day, thinner with a green glow at night
      var fogA = 0.22 + 0.3 * (1 - n) + 0.08 * d, fogTint = mixc(mixc(0xd8dcd6, 0xe8c8b0, d * 0.6), 0x6ae8a8, n * 0.8);
      for (i = 0; i < S.fog.length; i++) {
        s = S.fog[i]; s.x += s.sp * dt; if (s.x > b.x + b.w + 400) s.x = b.x - 400; if (s.x < b.x - 400) s.x = b.x + b.w + 400;
        s.img.setPosition(s.x, s.y + Math.sin(time * 0.0004 + s.ph) * 10).setAlpha(fogA * (0.7 + 0.3 * Math.sin(time * 0.0003 + s.ph)));
        if (s.img.setTint) s.img.setTint(fogTint);
        if (n > 0.5 && s.img.blendMode !== BM('ADD') && s.img.setBlendMode) s.img.setBlendMode(BM('ADD')); else if (n <= 0.5 && s.img.blendMode && s.img.setBlendMode) s.img.setBlendMode(0);
      }
      if (S.veil) { S.veil.setAlpha(0.16 * (1 - n) + 0.05 * n); if (S.veil.setTint) S.veil.setTint(n > 0.5 ? 0x3a7a5a : 0xb8c0bc); }
      var rainK = clamp(1 - n * 1.6 - d * 0.4, 0, 1);
      for (i = 0; i < S.drops.length; i++) { s = S.drops[i]; s.y += s.sp * dt; s.x -= s.sp * dt * 0.35; if (s.y > b.y + b.h) { s.y = b.y; s.x = b.x + ((s.x - b.x + 997) % b.w); } if (s.x < b.x) s.x += b.w; s.img.setPosition(s.x, s.y).setAlpha(rainK * 0.55); }
      for (i = 0; i < S.wisps.length; i++) { s = S.wisps[i]; var wa = time * s.sp + s.ph; s.img.setPosition(s.x + Math.cos(wa) * s.rx, s.y + Math.sin(wa * 1.7) * s.ry).setAlpha((0.25 + 0.75 * n + 0.3 * d) * (0.6 + 0.4 * Math.sin(time * 0.003 + s.ph * 3))); }
      // people
      if (S.hideT > 0) S.hideT -= dt;
      for (i = 0; i < S.actors.length; i++) tickActor(S.actors[i], dt, time);
      if (S.booT && S.roarick && time - S.booT < 2600 && time - S.booT > 900 && !S.jumped) { S.jumped = true; var rp = S.roarick.img; if (S.roarick.alpha > 0.9 && Math.random() < 0.7) say(rp.x, rp.y - 80, ['"EEP!" ...a pause. "I mean: ARRR."', '"I was not scared. My mane just did that on its own."', '"Who said that? Show yourself! Gently!"'][(time / 1000 | 0) % 3]); }
      if (S.booT && time - S.booT > 2600) { S.booT = 0; S.jumped = false; }
      // the drifting tricorne
      if (S.hat) {
        S.hatSpin = Math.max(0, (S.hatSpin || 0) - dt);
        var ha = time * 0.0006, hx = S.hat.x + Math.cos(ha) * 26, hy = S.hat.y + Math.sin(ha * 1.3) * 10 + Math.sin(time * 0.003) * 3;
        S.hat.img.setPosition(hx, hy).setFrame(S.hatSpin > 0 ? 'f' + (Math.floor(time / 120) % 2) : (Math.sin(ha) > 0 ? 'f1' : 'f0')).setAlpha(0.85 + 0.12 * Math.sin(time * 0.002));
        S.hat.glow.setPosition(hx, hy).setAlpha(0.1 + 0.45 * n + 0.1 * d);
      }
      // the wisp-crab shuffles along the tide line
      if (S.crab) {
        var C = S.crab, pts = L.crab;
        if (C.pause > 0) C.pause -= dt; else { C.u += C.dir * dt * 0.00012; if (C.u > 1) { C.u = 1; C.dir = -1; C.pause = 2500; } if (C.u < 0) { C.u = 0; C.dir = 1; C.pause = 3500; } }
        var seg = Math.min(pts.length - 2, Math.floor(C.u * (pts.length - 1))), fu = C.u * (pts.length - 1) - seg, cgx = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * fu, cgy = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * fu, cp = iso(cgx, cgy);
        C.img.setPosition(cp.x, cp.y).setDepth(depth(cgx, cgy) + 4).setFrame(C.pause > 0 ? 'f0' : 'f' + (Math.floor(time / 110) % 4)).setFlipX(C.dir < 0);
        C.glow.setPosition(cp.x + (C.dir < 0 ? -10 : 10), cp.y - 22).setAlpha(0.3 + 0.7 * n + 0.3 * d);
        moveZone(C.zone, cp.x, cp.y - 14);
      }
      // Grizelda's jaw
      if (S.jaw && S.jaw.t) {
        var J = S.jaw, gz = S.griz && S.griz.img; J.t += dt;
        if (gz) { var u2 = Math.min(1, J.t / 700), jx = gz.x + 6 + u2 * 26, jy = gz.y - 52 + u2 * 50 - Math.sin(u2 * Math.PI) * 18; if (J.t > 2200) { var back = Math.min(1, (J.t - 2200) / 600); jx = gz.x + 32 - back * 26; jy = gz.y - 2 - back * 50; } J.img.setPosition(jx, jy).setDepth(gz.depth + 1).setAlpha(J.t > 2800 ? 0 : 1).setRotation(J.t < 700 ? J.t * 0.02 : 0); }
        if (J.t > 2900) { J.t = 0; J.img.setAlpha(0); }
      }
    });
  };

  Cay._debug = function () { return { objs: S.objs.length, zones: S.zones.length, lights: S.lights.length, glows: S.glows.length, ms: S.buildMs, active: S.active, ready: S.ready, actors: (S.actors || []).length }; };
  Cay._art = { galleon: function () { IA = GW.IslandArt; return artGalleon(); }, tea: function () { IA = GW.IslandArt; return artTeaTable(); }, tree: function (s) { IA = GW.IslandArt; return artDeadTree(s || 1); }, signpost: function (k) { IA = GW.IslandArt; return artSignpost(k || 0); } };
})();
