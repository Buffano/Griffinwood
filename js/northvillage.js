/* Griffinwood Village - js/northvillage.js  (v24)  Griffinwood Quay, the village north of the castle
 * A sixth small map drawn far off in the same Phaser scene (world x offset +30000; village 0, Brinehaven +6000, Rimeveil +12000,
 * Saltfang +18000, the Cay +24000). Reached on foot through the new side gate in the courtyard's north wall (js/buildings.js
 * GW.Buildings.SIDEGATE) or by rowboat from the courtyard's east dock (js/harbor.js). Built lazily by index.html (LAZY.north).
 * Plain browser script; attaches GW.North. Needs js/island-art.js (GW.IslandArt) and js/world-art.js (GW.WorldArt) at install time.
 * Uses GW.World (daylight grade), GW.Season, GW.Audio when they exist. Fails soft. All art is original, painted in code.
 *
 * View: looking toward the castle. The castle's north wall, its round towers, the back of the Royal Hall gate and the open side gate
 * stand along the back (top) edge behind a moat and a drawbridge (raised at night). The river runs down the left side; along it a
 * stone quay with five short piers and moored fishing boats. Seven cottages (outside only), a lane, a road to the drawbridge.
 *
 * API (mirrors GW.Cay):
 *   GW.North.install(scene, opts)   opts: { getTime, onInfo(info) }
 *   GW.North.update(time, delta)    every frame; cheap when the Quay is not on screen (also runs GW.North.life.update)
 *   GW.North.enter({ via: 'gate' | 'boat', fade }) / leave({ via })   camera jump + fade; leave() returns to the courtyard
 *     (via 'gate' → the side gate, via 'boat' → the east dock)
 *   GW.North.active() / ready() / on(fn)   fn('enter'|'leave')
 *   GW.North.list()                 villagers here now (from GW.North.life) [{id,name,role,activity,here}]
 *   GW.North.nightK() / duskK() / say(gx,gy,text) / bridgeUp() / boatState(t) / world
 *   GW.North.kit()                  internals for js/northvillage-life.js (scene, iso, depth, reg, zone, moveZone, say, findPath, ...)
 * No Easter eggs this round (v24). Audio ambience key 'north'.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var North = (GW.North = GW.North || {});
  var COLS = 28, ROWS = 22, OX = 30000, OY = 0;
  var IA = null, WA = null;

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
  function tmod(t) { return ((t % 1) + 1) % 1; }

  // ---------- layout (cells; +gx runs toward the viewer's right, +gy toward the viewer's left; the castle is at gy 0) ----------
  var QUAY = 3.5, MOAT0 = 0.6, MOAT1 = 2.6;
  var L = {
    wall: { a0: 4.4, a1: 29.2 },
    towers: [{ a: 4.7, b: -0.2, r: 1.08, h: 116 }, { a: 25.6, b: -0.25, r: 0.95, h: 104 }],
    hall: { a: 18.5 },                                  // the back of the Royal Hall gate (closed)
    gate: { a: 12 },                                    // the side gate (open)
    bridge: { a: 12, b0: 0.55, b1: 2.65 },
    houses: [                                           // w: water side (2x2, door on the lane side); i: inland (3x2, door toward the viewer)
      { id: 'corwin', side: 'w', x0: 5, y0: 5 }, { id: 'elsie', side: 'w', x0: 5, y0: 9 }, { id: 'maudie', side: 'w', x0: 5, y0: 13 }, { id: 'nettle', side: 'w', x0: 5, y0: 17 },
      { id: 'dunstan', side: 'i', x0: 10, y0: 7 }, { id: 'shut', side: 'i', x0: 10, y0: 12 }, { id: 'new', side: 'i', x0: 10, y0: 17 }
    ],
    piers: [4, 7, 11, 15, 19],                          // rows; each pier is cells gx 1..3
    lamps: [[4, 6], [4, 14], [4, 18], [9, 5], [9, 16], [13, 3]],
    sign: { gx: 10.6, gy: 5.2 },
    tub: { gx: 2.35, gy: 9.7 },
    line: { gx: 9.35, gy0: 10.6, gy1: 12.6 },
    heron: { gx: 1.0, gy: 13.4 },
    nets: { gx: 4, gy: 10 }, pots: { gx: 4, gy: 17 }, crates: { gx: 4, gy: 21 }, barrels: [[8.6, 21.2]],
    garden: { x0: 14, y0: 8, x1: 17, y1: 11 },
    // trees stand off to the right and toward the front, never between the viewer and the gate, the bridge or the cottages
    trees: [[29.6, 3.6, 'linden']],             // beyond the pens, at the right-hand edge (v28.2: the oak at 29.8, 8.2 hid the cow paddock, so it is gone)
    bushes: [[13.5, 7, 'hydrangea'], [13.6, 14.5, 'rose'], [9.2, 8, 'green'], [13.5, 19.5, 'green'], [17, 6, 'rose']],
    // v25: the farm on the open green to the right. Pens and fields are inclusive cell rectangles; animals stay inside their pen.
    farm: {
      barn: { x0: 20, y0: 3, nx: 4, ny: 3 },
      cow: { x0: 25, y0: 3, x1: 27, y1: 6, gate: [25, 6] },
      run: { x0: 25, y0: 8, x1: 27, y1: 11, gate: [25, 8], coop: [26.7, 8.3] },
      sheep: { x0: 22, y0: 13, x1: 26, y1: 16, gate: [22, 13] },
      fields: [{ id: 'f1', x0: 19, y0: 8, x1: 23, y1: 11, crop: 'wheat' }, { id: 'f2', x0: 15, y0: 13, x1: 19, y1: 16, crop: 'cabbage' }, { id: 'f3', x0: 15, y0: 18, x1: 20, y1: 21, crop: 'pumpkin' }, { id: 'f4', x0: 22, y0: 18, x1: 26, y1: 21, crop: 'wheat' }],
      trough: [25.6, 5.4], cart: [24.2, 7], hay: [[19.2, 4.4], [19.4, 5.4]], scarecrow: [17, 14.5]
    },
    well: { gx: 19, gy: 6 }, bench: { gx: 9, gy: 14.6 },
    boats: [
      { id: 'home', pier: 4, kind: 'row', ramp: 'teal', side: 1 },       // v28.2: an ordinary moored boat (it used to row you back to the castle dock)
      { id: 'corwin', pier: 7, kind: 'row', ramp: 'red', side: 1 },
      { id: 'b3', pier: 11, kind: 'sail', ramp: 'blue', side: 1 },
      { id: 'b4', pier: 15, kind: 'row', ramp: 'ochre', side: 1 },
      { id: 'b5', pier: 19, kind: 'sail', ramp: 'plaster', side: -1 }
    ]
  };
  North.layout = L;
  function houseCells(h) { return h.side === 'w' ? { x0: h.x0, y0: h.y0, nx: 2, ny: 2 } : { x0: h.x0, y0: h.y0, nx: 3, ny: 2 }; }
  // the door of each house in cells (the spot just outside it, and the door plane itself)
  function doorOf(h) { return h.side === 'w' ? { gx: h.x0 + 2.05, gy: h.y0 + 0.5, face: 'left', plane: { gx: h.x0 + 1.5, gy: h.y0 + 0.5 } } : { gx: h.x0 + 1, gy: h.y0 + 2.05, face: 'up', plane: { gx: h.x0 + 1, gy: h.y0 + 1.5 } }; }
  North.doorOf = function (id) { for (var i = 0; i < L.houses.length; i++) if (L.houses[i].id === id) return doorOf(L.houses[i]); return null; };

  // ground classes: 0 grass, 1 quay cobbles, 2 road dirt, 3 water (river), 4 moat water, 5 castle-side grass, 6 garden soil, 7 coping
  function landAt(u, v) { return u >= QUAY && (v >= MOAT1 || v < MOAT0); }
  function waterDepth(u, v) { if (landAt(u, v)) return -1; var dr = QUAY - u, dm = Math.min(v - MOAT0, MOAT1 - v); return u < QUAY ? (v > MOAT0 && v < MOAT1 && u > QUAY - 1 ? Math.min(dr, dm) : dr) : dm; }
  function groundAt(u, v) {
    if (!landAt(u, v)) return u < QUAY ? 3 : 4;
    if (v < MOAT0) return 5;
    if (u < QUAY + 0.32) return 7;
    if (v > 22.4 && v < 26.4 && Math.abs(u - 7.45 - Math.sin(v * 1.7) * 0.07) < (v > 25 ? 0.4 : 0.5)) return 2;                                          // v56: the path to the last house (js/home.js)
    if (v > 23.5 && v < 27.2 && u > 9.2 && u < 15.6) return Math.abs(v - 25.4) < 0.34 ? 2 : 6;                                                      // and its garden
    if (v > 22.4) return u < 8.6 && v < 22.9 ? 7 : 0;
    if (u < 8.6) return 1;
    if (v < 4.6 && u < 13.7) return 2;
    if (trailAt(u, v)) return 2;
    if (Math.abs(u - 21 - Math.sin(v * 1.3) * 0.08) < 0.34 && v > 16.7 && v <= 22.4) return 2;                       // v28: the cart track to Applecross Hill                                                                               // v27.1: the lane and trail to the Old Wood
    if (u >= 11.4 && u < 12.6 && v < 5.4) return 2;
    for (var i = 4; i < 7; i++) { var hh = L.houses[i], py = hh.y0 + 2; if (v >= py - 0.45 && v < py + 0.5 && u < hh.x0 + 1.5) return 2; }
    var G = L.garden; if (u >= G.x0 - 0.5 && u < G.x1 + 0.5 && v >= G.y0 - 0.5 && v < G.y1 + 0.5) return 6;
    var F = L.farm, i2;
    for (i2 = 0; i2 < F.fields.length; i2++) { var f = F.fields[i2]; if (u >= f.x0 - 0.5 && u < f.x1 + 0.5 && v >= f.y0 - 0.5 && v < f.y1 + 0.5) return 9; }
    if (u >= F.run.x0 - 0.5 && u < F.run.x1 + 0.5 && v >= F.run.y0 - 0.5 && v < F.run.y1 + 0.5) return 2;
    if (u >= F.barn.x0 - 0.3 && u < F.barn.x0 + F.barn.nx + 0.3 && v >= F.barn.y0 + F.barn.ny - 0.5 && v < F.barn.y0 + F.barn.ny + 1.2 && Math.abs(u - (F.barn.x0 + 1.5)) < 1.4) return 2;   // the trodden yard in front of the barn doors
    if (Math.hypot(u - F.trough[0], v - F.trough[1]) < 0.9) return 10;                                                                                          // mud by the trough
    return 0;
  }
  North.groundAt = groundAt;
  // v27.1: a farm lane between the sheep pen and the wheat field, bending off to the trailhead in the corner of the wood
  var TRAIL = [[20.6, 17], [26.9, 17.05], [27.7, 18.3], [28.3, 19.9], [29.1, 20.9], [31, 21.3]];
  function trailAt(u, v) {
    var best = 9;
    for (var i = 0; i + 1 < TRAIL.length; i++) {
      var A = TRAIL[i], B = TRAIL[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], k = clamp(((u - A[0]) * dx + (v - A[1]) * dy) / (dx * dx + dy * dy), 0, 1);
      var d = Math.hypot(u - A[0] - dx * k, v - A[1] - dy * k); if (d < best) best = d;
    }
    return best < 0.36 + (fbm(u * 3, v * 3) - 0.5) * 0.18;
  }

  var PLAN = null;
  function plan() {
    if (PLAN) return PLAN;
    var blocked = {}, spots = {}, x, y;
    function key(a, b) { return a + ',' + b; }
    function block(a, b) { a = Math.round(a); b = Math.round(b); blocked[key(a, b)] = true; }
    function unblock(a, b) { delete blocked[key(a, b)]; }
    for (y = -2; y < ROWS + 2; y++) for (x = -2; x < COLS + 3; x++) if (!landAt(x, y) || y < 3 || x >= COLS + 1 || y >= ROWS) block(x, y);
    L.houses.forEach(function (h) { var c = houseCells(h); for (y = c.y0; y < c.y0 + c.ny; y++) for (x = c.x0; x < c.x0 + c.nx; x++) block(x, y); });
    L.piers.forEach(function (r) { for (x = 1; x <= 3; x++) unblock(x, r); });
    for (y = 1; y <= 2; y++) unblock(L.bridge.a, y);
    L.lamps.forEach(function (q) { block(q[0], q[1]); });
    L.trees.forEach(function (q) { block(q[0], q[1]); });
    L.bushes.forEach(function (q) { block(q[0], q[1]); });
    block(L.sign.gx, L.sign.gy); block(L.nets.gx, L.nets.gy); block(L.pots.gx, L.pots.gy); block(L.crates.gx, L.crates.gy);
    L.barrels.forEach(function (q) { block(q[0], q[1]); });
    block(L.line.gx, L.line.gy0); block(L.line.gx, L.line.gy1); block(L.well.gx, L.well.gy); block(L.bench.gx, L.bench.gy);
    var G = L.garden; for (y = G.y0; y <= G.y1; y++) for (x = G.x0; x <= G.x1; x++) block(x, y);
    var FM = L.farm;
    function blockRect(r) { for (y = r.y0; y <= r.y1; y++) for (x = r.x0; x <= r.x1; x++) block(x, y); }
    blockRect({ x0: FM.barn.x0, y0: FM.barn.y0, x1: FM.barn.x0 + FM.barn.nx - 1, y1: FM.barn.y0 + FM.barn.ny - 1 });
    blockRect(FM.cow); blockRect(FM.run); blockRect(FM.sheep); FM.fields.forEach(blockRect);
    block(FM.cart[0], FM.cart[1]); FM.hay.forEach(function (q) { block(q[0], q[1]); });
    function fixed(name, gx, gy, facing) { spots[name] = { gx: gx, gy: gy, facing: facing || 'down' }; }
    fixed('arrival-gate', 12, 4, 'down'); fixed('arrival-dock', 4, 4, 'right'); fixed('bridge-foot', 12, 3, 'up');
    fixed('signpost', 12, 5, 'left'); fixed('quay-north', 4, 20, 'left'); fixed('garden', 13, 9, 'right');
    L.piers.forEach(function (r, i) { fixed('pier-' + i + '-end', 1, r, 'left'); fixed('pier-' + i + '-base', 4, r, 'left'); });
    L.houses.forEach(function (h) { var d = doorOf(h); fixed('door-' + h.id, d.gx, d.gy, d.face); });
    var bounds = { x: OX - 960, y: -460, w: 2240, h: 1620 };
    // keep-clear: nobody stops within 0.9 cell of a door, the pier steps or the rowboat home (people may pass through)
    var clear = L.houses.map(function (h) { var d = doorOf(h); return { gx: d.plane.gx, gy: d.plane.gy }; }).concat([{ gx: 2, gy: 4 }, { gx: 4, gy: 4 }, { gx: 12, gy: 2.6 }, { gx: FM.barn.x0 + 1.5, gy: FM.barn.y0 + FM.barn.ny - 0.4 }]);
    PLAN = { blocked: blocked, spots: spots, bounds: bounds, clear: clear };
    return PLAN;
  }
  North._plan = plan;

  var world = {
    cols: COLS, rows: ROWS, iso: iso, depth: depth, offset: { x: OX, y: OY },
    bounds: null, center: iso(10, 11), blocked: new Set(), spots: {},
    land: landAt,
    cellAt: function (x, y) { var X = x - OX, Y = y - OY, gx = Y / 32 + X / 64, gy = Y / 32 - X / 64; return { gx: Math.round(gx), gy: Math.round(gy) }; }
  };
  (function () { var P = plan(); world.blocked = new Set(Object.keys(P.blocked)); world.spots = P.spots; world.bounds = P.bounds; world.keepClear = P.clear; })();
  North.world = world;

  var S = { active: false, ready: false, listeners: [], scene: null, opts: {}, night: 0, dusk: 0, t: 0.3 };
  North.active = function () { return !!S.active; };
  North.ready = function () { return !!S.ready; };
  North.on = function (fn) { if (typeof fn === 'function' && S.listeners.indexOf(fn) < 0) S.listeners.push(fn); };
  function fire(ev) { S.listeners.slice().forEach(function (f) { try { f(ev); } catch (e) { warn('listener', e && e.message); } }); }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.North]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); return null; } }
  North.nightK = function () { return S.night; };
  North.duskK = function () { return S.dusk; };
  North._state = function () { return S; };

  var DEPTH = { ground: -1100, waterfx: -1050, decal: -880, shadow: -450, wall: -400, drift: 500000, win: 900050, pool: 900100, tag: 950015 };
  var GR = [0x2c7a3b, 0x3c9342, 0x52aa49, 0x70c055, 0x98d568];
  var COB = [0x8c7d6e, 0xa39382, 0xb5a596, 0xc6b8a6, 0xd2c6b3];
  var WALK = [0xb39f80, 0xcbb898, 0xd5c4a5, 0xe0d1b4, 0xe8dcc2];
  var WAT = [0x1e4170, 0x25507f, 0x2c5e8e, 0x316898, 0x3a77a6, 0x4083b0, 0x5a9fc6];
  var SOIL = [0x5a3a22, 0x6e4a2c, 0x845a36];
  var BANK = [0x5e5a64, 0x6e6a74, 0x817c86];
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
    var pos = iso(gx, gy), key = tex('nv-' + name, Pp.c);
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
    var key = radialTex('nv-shadow', 96, [[0, 'rgba(20,30,40,0.5)'], [0.55, 'rgba(20,30,40,0.25)'], [1, 'rgba(20,30,40,0)']]);
    var p = iso(gx, gy), img = reg(S.scene.add.image(p.x, p.y, key).setDepth(DEPTH.shadow));
    img.setDisplaySize(w, hgt || w * 0.42); img.setAlpha(0.55);
    return img;
  }
  function light(x, y, poolY, size, ph, o) {
    o = o || {};
    var bk = radialTex('nv-bulb', 64, [[0, 'rgba(255,244,210,1)'], [0.3, 'rgba(255,208,130,0.55)'], [1, 'rgba(255,180,90,0)']]);
    var pk = radialTex('nv-pool', 256, [[0, 'rgba(255,196,120,0.62)'], [0.45, 'rgba(255,170,96,0.24)'], [1, 'rgba(255,150,80,0)']]);
    var sc = S.scene;
    var bulb = reg(sc.add.image(x, y, bk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool + 1).setDisplaySize(size * 0.3, size * 0.3));
    var pool = reg(sc.add.image(x, poolY, pk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setDisplaySize(size, size * 0.56));
    S.lights.push({ img: bulb, ph: ph, pool: false, k: o.k || 1 }, { img: pool, ph: ph + 0.5, pool: true, k: o.k || 1 });
  }

  // ---------- zones (world-pixel rectangles) ----------
  function zone(id, cx, cy, w, h, o) {
    o = o || {};
    var z = { id: id, x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2, area: w * h, label: o.label || '', lines: o.lines || [], act: o.act || null, pri: o.pri || 0, n: 0 };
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
      var t = sc.add.text(wx, wy, text, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#4a2f1a', backgroundColor: '#f3e3bb', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 250 } });
      t.setOrigin(0.5, 1).setDepth(DEPTH.tag + 5);
      S.tip = t;
      if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 3400, duration: 700, onComplete: function () { try { t.destroy(); } catch (e2) { /* gone */ } if (S.tip === t) S.tip = null; } });
      else if (sc.time) sc.time.delayedCall(4000, function () { try { t.destroy(); } catch (e3) { /* gone */ } });
      return t;
    } catch (e4) { return null; }
  }
  North.say = function (gx, gy, text) { var p = iso(gx, gy); return say(p.x, p.y - 40, text); };
  function setHover(z) {
    if (z === S.hov) return;
    S.hov = z;
    try { S.scene.game.canvas.style.cursor = z ? 'pointer' : ''; } catch (e) { /* ignore */ }
    if (S.hovTag) { try { S.hovTag.destroy(); } catch (e2) { /* gone */ } S.hovTag = null; }
    if (!z || !z.label || !S.scene.add || !S.scene.add.text) return;
    try {
      S.hovTag = S.scene.add.text((z.x0 + z.x1) / 2, z.y0 - 4, z.label, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f0c860', backgroundColor: '#3d2a63', padding: { x: 7, y: 4 }, align: 'center' })
        .setOrigin(0.5, 1).setDepth(DEPTH.tag);
    } catch (e3) { /* fail soft */ }
  }
  function lineOf0(z) { z.n = (z.n || 0) + 1; return z.lines[(z.n - 1) % z.lines.length]; }

  // ---------- words ----------
  var LINES = {
    corwin: ['Corwin Tupper\'s cottage. The doormat says WIPE YOUR FEET. The fish painted on it says nothing, which is fair.', 'A pair of very large boots by the door, still dripping. They have been dripping since Tuesday.'],
    elsie: ['Elsie Bilberry\'s cottage. It smells of soap and sunshine. The door is shut because the laundry is "resting".', 'A sign in the window: "WASHING TAKEN IN. GOSSIP TAKEN OUT."'],
    maudie: ['Maudie Marl\'s cottage. Nets hang from every window like curtains. They catch more breeze than fish.', 'A knot of string on the doorstep. It is either a net or a very ambitious knot. Maudie says both.'],
    nettle: ['The Nettle house. A small boot by the door is full of river water and one very confused tadpole.', 'Chalked on the step: "OTTILIE WAS HERE. ALSO THE DUCKS."'],
    dunstan: ['The lamplighter\'s house. Every window has a candle in it. "Professional pride," says Dunstan.', 'A row of spare wicks drying on the sill, lined up neatly, like small soldiers.'],
    shut: ['A shut-up cottage. A note on the door: "Gone to see my sister. The cat is in charge. Do not argue with the cat."', 'Two green eyes in the window. The cat is in charge. You do not argue.'],
    'new': ['The Brakes\' farmhouse, newest on the Quay. A pair of muddy boots, a pair of smaller muddy boots, and a hen on the step who thinks she lives here.', 'A brand-new door knocker shaped like a fish. Hollis wanted a cow. Hattie won the vote.'],
    barn: ['The red barn. It smells of hay and something the cow did. The hay loft door is open, and a cat is asleep in it, judging everyone.', 'Painted over the barn doors: "SHUT THE GATE. YES, YOU. YES, THE GOAT TOO." There is no goat. Yet.'],
    cow: ['Buttercup the cow. She chews thoughtfully and looks at you as if you owe her an apple.', 'Buttercup moos once, politely, the way a cow says good morning.'],
    sheep: ['Three sheep: Wool, Woollier and Mr. Fleece. They spend the day agreeing with each other.', 'One sheep looks at you, then at the others, and they all decide you are probably fine.'],
    hens: ['Four hens. One of them is planning something. It is always the speckled one.', 'The hens squabble over a worm. The worm takes the chance to leave.'],
    field: ['A ploughed field in neat rows. Hollis says the rows are straight. Hattie says they are "farm straight".', 'The furrows run off toward the castle wall, as if the field would like to go and see it.'],
    trough: ['A water trough. A frog has found it. It is a third, different frog.'],
    cart: ['A hay cart with one wobbly wheel. It wobbles even when it is standing still.'],
    holiday: ['A little sign on a post where the scarecrow should be: "GONE ON HOLIDAY. BACK IN THE AUTUMN. MIND THE CROWS."', 'The scarecrow\'s post, empty. A crow sits on it, enjoying the peace.'],
    scarecrow: ['The scarecrow is back from holiday, wearing a souvenir hat with a seashell on it. The crows are thrilled to see him.'],
    gate: ['The side gate. Warm light, a smell of bread from the castle kitchens, and the courtyard just beyond.', 'Carved over the arch: "MIND YOUR HEAD. MIND YOUR MANNERS. MIND THE GEESE."'],
    hall: ['The back of the Royal Hall gate. Shut tight. The front is far grander; the back has a doorbell nobody rings.', 'Someone has chalked a very small crown on the gate. It is quite good, actually.'],
    wall: ['The castle\'s north wall. Swallows nest in the arrow slits. The guards have stopped arguing with them.'],
    moat: ['The moat. Three ducks, one lily pad, and a boot that has been here longer than anyone can remember.'],
    river: ['The river runs past the Quay toward the sea. It hums to itself on calm days.', 'A leaf drifts by, going somewhere important.'],
    tub: ['A laundry tub with a broom-handle mast and a patched bedsheet sail. A pretend warship, tied up with great ceremony.', 'Painted on the side, in a child\'s careful letters: "HMS NOT SINKING". It has not, so far.'],
    laundry: ['A washing line: shirts, socks, and one enormous pair of knitted long johns waving like a flag.', 'The sheets flap. One of them has a patch in the shape of a fish. Elsie says it was like that when she got it.'],
    heron: ['A heron on a post, perfectly still. It has been pretending to be part of the post since breakfast.', 'The heron looks at you, decides you are not a fish, and goes back to being a post.'],
    nets: ['Fishing nets drying on a rack. A gull is sitting in one and refuses to be counted as the catch.'],
    pots: ['Lobster pots, stacked. One has a crab in it that looks like it is waiting for a bus.'],
    crates: ['Crates of the day\'s catch, packed in ice and seaweed. One crate is labelled "MOSTLY FISH".'],
    barrel: ['A rain barrel. A frog lives in it and pays no rent.'],
    boat: ['A fishing boat tied up at the pier, rocking gently, nets folded in the stern.', 'A little boat with a name painted on the bow: "GOOD ENOUGH". It is.', 'A rowboat with a cushion on the seat. Luxury.'],
    sail: ['A small sailing boat, sail furled for the night or the day or whenever the wind feels like it.'],
    garden: ['Vegetable beds: cabbages, carrots, and one pumpkin that clearly thinks it is the lead role.', 'A scarecrow would be here, but he is on holiday.'],
    lamp: ['A harbour lantern on a post. Dunstan lights every one of them at dusk, in the same order, every night.'],
    sign: ['A signpost. One arm says CASTLE. The other says QUAY. A third, smaller one says "YOU ARE HERE (PROBABLY)".'],
    tree: ['A tree full of birds who all seem to know each other.'],
    pier: ['A short pier, worn smooth by boots and bait buckets.']
  };

  // =====================================================================================================
  // ground
  // =====================================================================================================
  function paintGround() {
    if (GROUND) return GROUND;
    var b = plan().bounds, TW = b.w / 2, TH = b.h / 2, o = IA.cnv(TW, TH), id = o.g.createImageData(TW, TH), d = id.data;
    var mat = new Uint8Array(TW * TH), X0 = (b.x - OX) / 2, Y0 = (b.y - OY) / 2, px, py, col, k;
    for (py = 0; py < TH; py++) for (px = 0; px < TW; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, hp = h2(px, py), m = groundAt(u, v);
      if (m === 3 || m === 4) {
        var t = 0;
        for (k = 1; k <= 7; k++) if (landAt(u - k / 16, v - k / 16)) { t = k; break; }      // the stone face of the bank below the land edge
        if (t && t <= 6) { col = pickc(BANK, 2 - t * 0.35 + (hp - 0.5) * 0.8); if (((py + (px >> 2)) % 3) === 0) col = BANK[0]; if (t === 6) col = mixc(col, 0x1e3a5a, 0.5); m = 8; }
        else {
          var wd = waterDepth(u, v), wn = fbm(u * 1.4 + 3, v * 0.6) * 0.6 + fbm(px * 0.08, py * 0.3 + 7) * 0.4;
          var band = wn * 0.55 + sstep(0, 1.6, wd) * 0.25 + (m === 4 ? -0.08 : 0);
          col = WAT[clamp(Math.floor(band * 7.2), 0, 6)];
          if (wd < 0.1) col = mixc(col, 0x8cc6dd, 0.5);
        }
      } else if (m === 1) {                                               // cobbles: a 4x3 px stone pattern, worn paths lighter
        var cx = (px + ((py >> 2) % 2) * 2) >> 2, cy = py >> 2, edge = ((px + ((py >> 2) % 2) * 2) % 4 === 0) || (py % 4 === 0);
        col = edge ? COB[0] : pickc(COB, 1.8 + (h2(cx, cy) - 0.5) * 2.2 + (u > 6.5 && u < 8.6 ? 0.6 : 0));
      } else if (m === 7) col = (py % 3 === 0) ? COB[1] : COB[4];
      else if (m === 2) { col = pickc(WALK, 2.2 + (fbm(u * 3, v * 3) - 0.5) * 2.4 + (hp - 0.5) * 0.9); if (hp < 0.04) col = WALK[0]; }
      else if (m === 9) { var fr = (v * 3.0) % 1; col = fr < 0.32 ? SOIL[0] : fr < 0.5 ? SOIL[2] : SOIL[1]; if (hp < 0.05) col = SOIL[2]; }   // v25: ploughed furrows
      else if (m === 10) { col = hp < 0.5 ? 0x6a4a30 : 0x7a5838; if (hp < 0.06) col = 0x9aa0a8; }
      else if (m === 6) { col = ((Math.floor(v * 3.2) % 2) ? SOIL[1] : SOIL[0]); if (hp < 0.1) col = SOIL[2]; var gq = fbm(u * 5, v * 5); if ((Math.floor(v * 3.2) % 2) && gq > 0.58) col = GR[2 + (hp > 0.5 ? 1 : 0)]; }
      else {
        var gf = fbm(u * 0.6 + 11, v * 0.6 + 2) * 0.7 + fbm(u * 1.9, v * 1.9 + 9) * 0.3, gi = 1.4 + (gf - 0.5) * 3.2;
        var hb = h2(px, py >> 1); if (hb < 0.1) gi += 1; else if (hb < 0.2) gi -= 1;
        if (m === 5) gi -= 0.6;
        col = GR[clamp(Math.round(gi), 0, 4)];
        if (h2(px >> 1, py) < 0.012) col = [0xffffff, 0xffe27a, 0xf6adc8, 0xb694ee][(hp * 4) | 0];   // a few flowers
      }
      k = (py * TW + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255;
      mat[py * TW + px] = m;
    }
    o.g.putImageData(id, 0, 0);
    GROUND = { c: o.c, mat: mat, w: TW, h: TH, X0: X0, Y0: Y0 };
    return GROUND;
  }
  North._paintGround = function () { IA = IA || GW.IslandArt; return paintGround(); };

  // =====================================================================================================
  // art
  // =====================================================================================================
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }
  var WH = 64, HALL_H = 92;
  // the castle's north wall (world coordinates; anchor cell 0,0): battlements, banners, arrow slits, the open side gate with warm light
  // behind it, and the back of the Royal Hall gatehouse with its great doors shut
  function artWall() {
    var R = IA.RAMP, A0 = L.wall.a0, A1 = L.wall.a1, B0 = -0.5, B1 = 0.25, GA = L.gate.a, HA = L.hall.a;
    function inHall(a, b) { return Math.abs(a - HA) < 1.7 && b > -0.6 && b < B1 + 0.14; }
    function merlon(a) { return (Math.floor((a + 8) * 16 / 6) % 2) === 0; }
    function gateArch(a) { var q = (a - GA) / 0.6; return Math.abs(q) < 1 ? 24 + 9 * Math.sqrt(1 - q * q) : -1; }
    function solid(a, b, z) {
      if (z < 0) return 0;
      if (inHall(a, b)) {
        if (z < HALL_H) return 1;
        if (z < HALL_H + 8 && b > B1 + 0.02 - 0.12 && merlon(a)) return 1;
        return 0;
      }
      if (a < A0 || a > A1 || b < B0 || b > B1) return 0;
      var ga = gateArch(a);
      if (ga > 0 && z < ga && b > -0.36) return 0;                            // the gate passage
      if (ga > 0 && z < ga && b <= -0.36) return 6;                           // the lit courtyard seen through it
      if (z < WH) return 1;
      if (z < WH + 8 && b > B1 - 0.14 && merlon(a)) return 1;
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor(a * 16), hy = Math.floor(z);
      if (m === 6) return [0x3a2a1a, z < 4 ? 0xe8b060 : 0xffc870];
      if (top) return sh(R.stone, 'T', 0.3 + (h2(hx, Math.floor(b * 16)) - 0.5), hx, hy);
      var front = face === 'L';
      if (front && Math.abs(a - HA) < 0.82) {                                 // the Royal Hall gate's great doors (shut)
        var q = (a - HA) / 0.82, top2 = 40 + 12 * Math.sqrt(Math.max(0, 1 - q * q));
        if (z < top2) {
          if (Math.abs(q) < 0.04) return 0x2a1a12;
          if (z % 12 === 5 || z % 12 === 6) return sh(R.iron, face, 0.5, hx, hy);
          if ((hx + 1) % 4 === 0) return sh(R.wood, face, -0.8, hx, hy);
          return sh(R.wood, face, (h2(hx >> 2, 3) - 0.5) * 0.8, hx, hy);
        }
        if (z < top2 + 3) return sh(R.stone, face, 1, hx, hy);
      }
      if (front && Math.abs(a - HA) < 1.68 && z > 60 && z < 72 && Math.abs(a - HA) > 0.25) {   // a row of narrow windows high on the gatehouse
        var wq = ((a - HA + 2) * 3) % 1; if (wq > 0.35 && wq < 0.65) return [0x2a2238, 0xffcf6a];
      }
      if (front && Math.abs(a - GA) < 0.78 && gateArch(a) < 0 && z < 36) return sh(R.stone, face, 0.9, hx, hy);   // the gate's dressed jambs
      if (front) {
        var ga = gateArch(a);
        if (ga > 0 && z >= ga && z < ga + 3) return sh(R.stone, face, 1.1, hx, hy);   // voussoirs
        [7.5, 15.4, 22.2, 27.8].forEach(function () {});
        var BAN = [[8, R.red], [15.2, R.blue], [21.8, R.blue], [27.6, R.red]];
        for (var i = 0; i < BAN.length; i++) {
          var bx = BAN[i][0], dx = Math.abs(a - bx);
          if (dx < 0.24 && z < 58 && z > 26 - (0.24 - dx) * 30) {
            if (z > 54) return sh(R.ochre, face, 1, hx, hy);
            if (dx < 0.05 && z > 34 && z < 48) return sh(R.ochre, face, 0.8, hx, hy);
            return sh(BAN[i][1], face, (dx > 0.18 ? -0.6 : 0.2), hx, hy);
          }
        }
        var slit = ((Math.floor(a * 1.25) % 3) === 1) && Math.abs(((a * 1.25) % 1) - 0.5) < 0.05 && z > 38 && z < 50 && Math.abs(a - GA) > 1.4 && Math.abs(a - HA) > 2;
        if (slit) return 0x1c1828;
      }
      var row = Math.floor(z / 5), off = (row % 2) * 0.5, s = front ? a : b, bi = Math.floor(s * 3.2 + off), bxx = (s * 3.2 + off) % 1;
      var dd = (z % 5 === 0 ? -1.1 : 0) + (bxx < 0.08 ? -0.9 : 0) + (h2(bi, row) - 0.5) * 0.9;
      if (z < 6 && h2(hx, hy) < 0.5) return sh(R.moss, face, -0.4, hx, hy);
      if (z > WH - 2 && z < WH + 1) dd += 0.8;                                 // the walkway coping
      return sh(R.stone, face, dd + 0.15, hx, hy);
    }
    return IA.vox({ a0: A0 - 0.1, a1: A1 + 0.1, b0: B0 - 0.2, b1: B1 + 0.2, zmax: HALL_H + 10, solid: solid, color: color, step: 1 / 24 });
  }
  function artTower(r, H) {
    var R = IA.RAMP, RH = 34;
    function solid(a, b, z) {
      var d = Math.hypot(a, b);
      if (z < 0) return 0;
      if (z < H) return d < r ? 1 : 0;
      if (z < H + 6) return d < r + 0.12 && (d > r - 0.05 || z < H + 1) && (z < H + 2 || (Math.floor((Math.atan2(b, a) + 4) * 5) % 2 === 0)) ? 1 : 0;
      if (z >= H + 2 && z < H + 2 + RH) { var k = (z - H - 2) / RH; return d < (r - 0.06) * (1 - k) + 0.03 ? 2 : 0; }
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var ang = Math.atan2(b, a), hx = Math.floor(ang * 40), hy = Math.floor(z);
      if (m === 2) return sh(R.slate, top ? 'T' : face, (Math.floor(z / 3) % 2 ? 0.2 : -0.3) + (h2(hx, hy) - 0.5) * 0.6, hx, hy);
      if (top) return sh(R.stone, 'T', 0.4, hx, hy);
      for (var wz = 40; wz < H - 10; wz += 30) {                               // small lit windows
        var wa = Math.PI * 0.75 + ((wz / 30) % 2 ? 0.35 : -0.35);
        if (Math.abs(ang - wa) < 0.12 && z >= wz && z < wz + 10) return Math.abs(ang - wa) < 0.02 ? sh(R.stone, face, 0.6, hx, hy) : [0x2a2238, 0xffcf6a];
      }
      var row = Math.floor(z / 5), off = (row % 2) * 0.5, bi = Math.floor(ang * 9 + off), bxx = (ang * 9 + off) % 1;
      var dd = (z % 5 === 0 ? -1.1 : 0) + (Math.abs(bxx) < 0.08 ? -0.8 : 0) + (h2(bi, row) - 0.5) * 0.8;
      if (z < 6 && h2(hx, hy) < 0.5) return sh(R.moss, face, -0.4, hx, hy);
      return sh(R.stone, face, dd + 0.1, hx, hy);
    }
    var o = IA.vox({ a0: -r - 0.3, a1: r + 0.3, b0: -r - 0.3, b1: r + 0.3, zmax: H + RH + 4, solid: solid, color: color });
    // a pennant on the roof tip
    var g = o.c.getContext('2d'), tx = o.ax, ty = o.ay - (H + RH + 2);
    IA.R(g, tx, ty - 14, 1, 14, 0x3a3350); IA.R(g, tx + 1, ty - 14, 8, 2, 0xd9483f); IA.R(g, tx + 1, ty - 12, 5, 2, 0xb93a32); IA.P(g, tx + 9, ty - 14, 0xd9483f);
    return o;
  }
  // the drawbridge: down (a plank deck over the moat) and up (standing against the gate)
  function artBridge(up) {
    var R = IA.RAMP, hw = 0.62, UPR = 1.3;
    function solid(a, b, z) {
      if (z < 0) return 0;
      if (up) return a > -hw && a < UPR && b > -0.05 && b < 0.14 && z < 40 ? 1 : 0;   // v46.1: raised, it covers the whole gate arch (it used to leave the right half open)
      if (Math.abs(a) < hw && b > 0.22 && b < L.bridge.b1 - L.bridge.b0 + 0.3 && z < 3) return 1;
      if (Math.abs(Math.abs(a) - hw + 0.04) < 0.05 && b > 0.22 && b < 2.4 && z >= 3 && z < 7 && (Math.floor(b * 4) % 3 === 0 || z === 6)) return 2;   // a little rail
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor(a * 16), hy = Math.floor((up ? z : b * 16));
      if (m === 2) return sh(R.wood, face, 0.3, hx, hy);
      var plank = up ? Math.floor(z / 3.2) : Math.floor(b * 16 / 3.2), dd = ((up ? z : b * 16) % 3.2 < 0.6 ? -1 : 0.2) + (h2(plank, 4) - 0.5) * 0.6;
      if (up ? (z % 13 > 10) : (Math.floor(b * 16) % 13 > 10)) return sh(R.iron, face, 0.4, hx, hy);
      return sh(R.wood, top ? 'T' : face, dd, hx, hy);
    }
    return IA.vox({ a0: -0.8, a1: up ? 1.5 : 0.8, b0: -0.2, b1: 2.6, zmax: up ? 44 : 10, solid: solid, color: color });
  }
  var HOUSES = null;
  function houseDefs() {
    if (HOUSES) return HOUSES;
    var Rm = IA.RAMP, B0 = -0.47;
    function at(i) { return i - B0; }
    function water(seed, wall, wstyle, roof, rstyle, shut, door, flower) {
      return { nx: 2, ny: 2, wallH: 26, roofH: 20, ridge: 'b', seed: seed, flowerboxes: !!flower, wall: { ramp: wall, style: wstyle, trim: Rm.plaster }, roof: { ramp: roof, style: rstyle },
        door: { face: 'R', at: at(0.5), w: 0.58, h: 19, ramp: door },
        wins: [{ face: 'R', at: at(0.5), z: 31, w: 0.46, h: 9, shutter: shut, box: 1 }, { face: 'L', at: at(0), z: 9, w: 0.44, h: 10, shutter: shut, box: 1 }, { face: 'L', at: at(1), z: 9, w: 0.44, h: 10, shutter: shut, box: 1 }],
        chim: { a: 0.15, b: 0.25, h: 34 } };
    }
    function inland(seed, wall, wstyle, roof, rstyle, shut, door, flower) {
      return { nx: 3, ny: 2, wallH: 26, roofH: 22, ridge: 'a', seed: seed, flowerboxes: !!flower, wall: { ramp: wall, style: wstyle, trim: Rm.wood }, roof: { ramp: roof, style: rstyle },
        door: { face: 'L', at: at(1), w: 0.6, h: 19, ramp: door },
        wins: [{ face: 'L', at: at(0), z: 9, w: 0.46, h: 10, shutter: shut, box: 1 }, { face: 'L', at: at(2), z: 9, w: 0.46, h: 10, shutter: shut, box: 1 }, { face: 'R', at: at(0.5), z: 9, w: 0.5, h: 10, shutter: shut }],
        chim: { a: 2.15, b: 0.35, h: 36 } };
    }
    HOUSES = {
      corwin: water(3, Rm.blue, 'clap', Rm.red, 'tile', Rm.plaster, Rm.red, false),
      elsie: water(8, Rm.plaster, 'plaster', Rm.teal, 'shingle', Rm.teal, Rm.teal, true),
      maudie: water(12, Rm.ochre, 'plaster', Rm.slate, 'shingle', Rm.teal, Rm.wood, true),
      nettle: water(17, Rm.teal, 'clap', Rm.straw, 'thatch', Rm.plaster, Rm.ochre, false),
      dunstan: inland(5, Rm.plaster, 'timber', Rm.red, 'tile', Rm.red, Rm.wood, true),
      shut: inland(9, Rm.white, 'plaster', Rm.slate, 'shingle', Rm.blue, Rm.blue, false),
      'new': inland(14, Rm.red, 'clap', Rm.straw, 'thatch', Rm.plaster, Rm.teal, true)
    };
    return HOUSES;
  }
  function roofSet(def) { var s = {}; def.roof.ramp.forEach(function (c) { s[c] = 1; }); return s; }
  // snow version of a house: roof pixels turn white (a little blue in shade); kept hidden unless it is winter
  function snowOf(P, def) {
    var c = P.c, w = c.width, hh = c.height, o = IA.cnv(w, hh), src = c.getContext('2d').getImageData(0, 0, w, hh).data, id = o.g.createImageData(w, hh), d = id.data, rs = roofSet(def), x, y;
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) {
      var k = (y * w + x) * 4; if (!src[k + 3]) continue;
      var col = (src[k] << 16) | (src[k + 1] << 8) | src[k + 2];
      if (!rs[col]) continue;
      var dark = def.roof.ramp.indexOf(col) <= 1, s = dark ? 0xc8d4e8 : (h2(x, y) < 0.08 ? 0xdde6f4 : 0xf4f8ff);
      d[k] = s >> 16 & 255; d[k + 1] = s >> 8 & 255; d[k + 2] = s & 255; d[k + 3] = 255;
    }
    o.g.putImageData(id, 0, 0);
    return o.c;
  }
  // a laundry washtub dressed up as a warship: round, low, metal-banded, broom-handle mast, a patched bedsheet sail
  function artTub() {
    var o = IA.cnv(44, 54), g = o.g, cx = 22, cy = 44, x, y;
    for (y = -6; y <= 6; y++) { var w = Math.round(17 * Math.sqrt(Math.max(0, 1 - (y * y) / 49))); IA.R(g, cx - w, cy + y - 7, w * 2 + 1, 1, y < -3 ? 0x5a3a22 : 0x8f5d36); }
    for (y = -3; y <= 8; y++) { var w2 = Math.round(17 - Math.max(0, y - 4) * 1.4); IA.R(g, cx - w2, cy + y - 4, w2 * 2 + 1, 1, (Math.floor((y + 9) / 3.4) % 3 === 0) ? 0x8a92a8 : (y % 2 ? 0xb48049 : 0x8f5d36)); }
    for (x = -16; x <= 16; x += 4) IA.R(g, cx + x, cy - 4, 1, 12 - Math.round(Math.abs(x) * 0.15), 0x6b4126);
    IA.R(g, cx - 1, cy - 44, 2, 40, 0xc79460); IA.R(g, cx - 1, cy - 44, 1, 40, 0xe0b07a); IA.R(g, cx - 3, cy - 46, 6, 3, 0xecd078);   // broom handle with its straw tuft on top
    for (y = 0; y < 26; y++) { var sw = 12 + Math.round(Math.sin(y / 26 * Math.PI) * 4); for (x = 0; x < sw; x++) IA.P(g, cx + 1 + x, cy - 42 + y, (x === sw - 1 || y === 0) ? 0xd8ccac : 0xfaf6ec); }   // the bedsheet sail
    IA.R(g, cx + 5, cy - 34, 5, 5, 0x7fbfe0); IA.R(g, cx + 6, cy - 33, 3, 3, 0xa6cdee); IA.R(g, cx + 9, cy - 24, 4, 3, 0xf6adc8);    // patches
    for (x = 0; x < 5; x++) IA.P(g, cx + 5 + x, cy - 35 + (x % 2) * 6, 0x8a7448);
    IA.R(g, cx + 12, cy - 20, 4, 1, 0x8a7448);
    IA.R(g, cx - 10, cy - 9, 6, 2, 0xc79460); IA.R(g, cx - 16, cy - 11, 7, 1, 0x9a6638);                                         // the wooden-spoon oar
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: cx, ay: cy };
  }
  function artLine() {                                  // washing line between two posts (drawn along gy, so it runs down-left on screen)
    var len = (L.line.gy1 - L.line.gy0), dxp = -len * 16, dyp = len * 8, W = Math.ceil(-dxp) + 12, H = 60, o = IA.cnv(W, H), g = o.g, x0 = W - 6, y0 = 40, i;
    function postAt(x, y) { IA.R(g, x - 1, y - 30, 2, 31, 0x8f5d36); IA.R(g, x - 1, y - 30, 1, 31, 0xb48049); IA.R(g, x - 3, y - 31, 6, 2, 0x6b4126); }
    postAt(x0, y0); postAt(x0 + dxp, y0 + dyp);
    var N = 40, cols = [0xfaf6ec, 0x7fbfe0, 0xf6adc8, 0xecd078, 0xfaf6ec, 0x8fd4a0, 0xd9483f];
    for (i = 0; i <= N; i++) { var u = i / N, lx = x0 + dxp * u, ly = y0 - 29 + dyp * u + Math.sin(u * Math.PI) * 4; IA.P(g, lx, ly, 0x4a4038); }
    for (i = 0; i < 7; i++) {
      var u2 = (i + 0.7) / 7.6, cx = Math.round(x0 + dxp * u2), cy = Math.round(y0 - 28 + dyp * u2 + Math.sin(u2 * Math.PI) * 4), c = cols[i];
      if (i === 3) { IA.R(g, cx - 3, cy, 7, 4, c); IA.R(g, cx - 3, cy + 4, 2, 9, c); IA.R(g, cx + 2, cy + 4, 2, 9, c); IA.R(g, cx - 3, cy + 12, 2, 1, 0xd8b062); }   // the long johns
      else if (i % 2) { IA.R(g, cx - 4, cy, 9, 3, c); IA.R(g, cx - 3, cy + 3, 7, 6, c); IA.R(g, cx - 5, cy + 1, 1, 4, c); IA.R(g, cx + 5, cy + 1, 1, 4, c); }   // a shirt
      else { IA.R(g, cx - 5, cy, 10, 11, c); IA.R(g, cx - 5, cy, 10, 1, mixc(c, 0xffffff, 0.4)); if (i === 4) IA.R(g, cx - 1, cy + 4, 4, 3, 0x7fbfe0); }   // a sheet (one with a fish patch)
      IA.P(g, cx - 2, cy - 1, 0x8f5d36); IA.P(g, cx + 2, cy - 1, 0x8f5d36);
    }
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: x0, ay: y0 };
  }
  function artHeron() {
    var o = IA.cnv(22, 50), g = o.g;
    IA.R(g, 9, 28, 4, 22, 0x6b4126); IA.R(g, 9, 28, 1, 22, 0x8f5d36); IA.R(g, 8, 27, 6, 2, 0x45281a);   // the post
    IA.R(g, 10, 20, 1, 8, 0xd8b062); IA.R(g, 12, 20, 1, 8, 0xd8b062);                                    // legs
    IA.R(g, 7, 12, 9, 9, 0x8a92a8); IA.R(g, 7, 12, 9, 2, 0xb4bccf); IA.R(g, 6, 18, 3, 4, 0x6a7290);       // body and tail
    IA.R(g, 13, 4, 2, 9, 0xd6dce8); IA.R(g, 12, 2, 4, 3, 0xeceff6); IA.R(g, 16, 3, 5, 1, 0xe0a040); IA.P(g, 14, 3, 0x202020); IA.R(g, 11, 2, 2, 1, 0x2a2238);
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 11, ay: 49 };
  }
  function artSign() {
    var o = IA.cnv(48, 52), g = o.g, i;
    IA.R(g, 21, 10, 3, 40, 0x8f5d36); IA.R(g, 21, 10, 1, 40, 0xb48049); IA.R(g, 18, 48, 9, 3, 0x6b4126);
    function arm(y, w, dir, c) { var x0 = dir > 0 ? 23 : 22 - w; for (var yy = 0; yy < 6; yy++) for (var xx = 0; xx < w; xx++) { var tip = dir > 0 ? xx - (w - 4) : 3 - xx; if (tip > 0 && Math.abs(yy - 2.5) > 3 - tip) continue; IA.P(g, x0 + xx, y + yy, yy === 0 ? 0xf4e6bf : c); } for (xx = 3; xx < w - 4; xx += 3) IA.R(g, x0 + xx, y + 2, 2, 1, 0x3a2a1c); }
    arm(10, 20, 1, 0xd5a566); arm(18, 18, -1, 0xc8a070); arm(27, 12, 1, 0xb48049);
    for (i = 0; i < 4; i++) IA.P(g, 20 + i, 50, 0x5a3a22);
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 22, ay: 50 };
  }
  function artBoat(b) {
    var Rm = IA.RAMP, Pp = IA.boat({ len: b.kind === 'sail' ? 2.3 : 1.9, wid: 0.78, axis: 'a', ramp: Rm[b.ramp] || Rm.teal, trim: Rm.wood, oars: b.kind === 'row', seed: b.pier });
    if (b.kind !== 'sail') return Pp;
    // a mast with a furled sail and a little pennant, painted over the hull
    var g = Pp.c.getContext('2d'), mx = Pp.ax + 2, my = Pp.ay - 4, W = Pp.c.width, H = Pp.c.height;
    if (my - 40 < 0) {                                   // grow the canvas upward so the mast fits
      var o = IA.cnv(W, H + 40); o.g.drawImage(Pp.c, 0, 40); Pp = { c: o.c, ax: Pp.ax, ay: Pp.ay + 40, w: W, h: H + 40, glow: null }; g = o.g; my += 40;
    }
    IA.R(g, mx, my - 38, 2, 38, 0x6b4126); IA.R(g, mx, my - 38, 1, 38, 0x8f5d36);
    IA.R(g, mx - 9, my - 30, 20, 2, 0x8f5d36); for (var i = 0; i < 18; i++) IA.R(g, mx - 8 + i, my - 32 - (i % 3 === 0 ? 1 : 0), 1, 3, i % 4 ? 0xece0c4 : 0xd8c9ac);
    IA.R(g, mx + 2, my - 38, 6, 2, 0xd9483f);
    IA.outlinePx({ c: Pp.c, g: g, w: Pp.c.width, h: Pp.c.height }, 0x2e2238);
    return Pp;
  }

  // =====================================================================================================
  // builders
  // =====================================================================================================
  function dayState() {
    var t = S.getTime ? S.getTime() : 0.3;
    t = tmod(t);
    var n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t), night = sstep(0.5, 0.9, n);
    var dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - night * 0.7);
    S.night = night; S.dusk = dusk; S.t = t;
  }
  function buildGround() {
    var sc = S.scene, G = paintGround(), b = plan().bounds, TW = G.w, TH = G.h, r = IA.rng(31), i, k, x, y, o;
    reg(sc.add.image(b.x, b.y, tex('nv-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    S.glints = [];
    for (k = 0; k < 2; k++) {
      o = IA.cnv(TW, TH);
      for (i = 0; i < 900; i++) {
        x = (r() * TW) | 0; y = (r() * TH) | 0;
        var mt = G.mat[y * TW + x];
        if (mt !== 3 && mt !== 4) continue;
        if (r() < 0.65) IA.R(o.g, x, y, 2 + (r() * 4 | 0), 1, 0xbfe4f2, 0.7); else IA.P(o.g, x, y, 0xffffff);
      }
      var gt = IA.trim(o.c);
      S.glints.push(reg(sc.add.image(b.x + gt.x * 2, b.y + gt.y * 2, tex('nv-glint-' + k, gt.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + k)));
    }
    // winter: a snow cover on the land (hidden unless it is winter)
    o = IA.cnv(TW, TH);
    var sid = o.g.createImageData(TW, TH), sd = sid.data;
    for (y = 0; y < TH; y++) for (x = 0; x < TW; x++) {
      var m = G.mat[y * TW + x]; if (m === 3 || m === 4 || m === 8) continue;
      var hp = h2(x * 3, y * 5), keep = m === 1 || m === 2 || m === 7 || m === 10 ? hp < 0.55 : m === 9 ? (hp < 0.8 && ((y + x) % 3)) : hp < 0.93;
      if (!keep) continue;
      var c = hp < 0.08 ? 0xdde6f4 : 0xf4f8ff, q = (y * TW + x) * 4; sd[q] = c >> 16 & 255; sd[q + 1] = c >> 8 & 255; sd[q + 2] = c & 255; sd[q + 3] = 235;
    }
    o.g.putImageData(sid, 0, 0);
    S.snow.push(reg(sc.add.image(b.x, b.y, tex('nv-snow', o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground + 1)));
  }
  function buildCastle() {
    var sc = S.scene;
    var W = art('wall', artWall);
    reg(sc.add.image(iso(0, 0).x, iso(0, 0).y, tex('nv-wall', W.c)).setOrigin(W.ax / W.c.width, W.ay / W.c.height).setScale(2).setDepth(DEPTH.wall));
    if (W.glow) S.glows.push({ imgs: [reg(sc.add.image(iso(0, 0).x, iso(0, 0).y, tex('nv-wall-g', W.glow)).setOrigin(W.ax / W.glow.width, W.ay / W.glow.height).setScale(2).setDepth(DEPTH.win).setBlendMode(BM('ADD')))], kind: 'gate', amp: 1 });
    L.towers.forEach(function (T, j) {
      var P = art('tower' + j, function () { return artTower(T.r, T.h); }), p = iso(T.a, T.b);
      reg(sc.add.image(p.x, p.y, tex('nv-tower' + j, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(DEPTH.wall + 5 + j));
      if (P.glow) S.glows.push({ imgs: [reg(sc.add.image(p.x, p.y, tex('nv-tower' + j + '-g', P.glow)).setOrigin(P.ax / P.glow.width, P.ay / P.glow.height).setScale(2).setDepth(DEPTH.win).setBlendMode(BM('ADD')))], kind: 'win', amp: 0.9 });
    });
    // the gate's lantern and its warm spill
    var gp = iso(L.gate.a + 0.9, 0.3);
    var gl = art('gatelamp', function () { var o = IA.cnv(10, 16); IA.R(o.g, 4, 0, 2, 3, 0x3a3350); IA.R(o.g, 1, 3, 8, 10, 0x4a4266); IA.R(o.g, 2, 4, 6, 8, 0xffe6a0); IA.R(o.g, 4, 6, 2, 4, 0xfff8dc); IA.R(o.g, 1, 13, 8, 2, 0x3a3350); IA.outlinePx(o, 0x2e2238); return { c: o.c, ax: 5, ay: 15 }; });
    reg(sc.add.image(gp.x + 6, gp.y - 56, tex('nv-gatelamp', gl.c)).setScale(2).setDepth(DEPTH.wall + 20));
    light(gp.x + 6, gp.y - 64, iso(L.gate.a, 2).y, 220, 1.3);
    S.gateAt = iso(L.gate.a, 0.2); S.hallAt = iso(L.hall.a, 0.2);
    // the drawbridge (down and up) and its chains
    var Bd = art('bridge-d', function () { return artBridge(false); }), Bu = art('bridge-u', function () { return artBridge(true); }), bp = iso(L.bridge.a, 0.3);
    S.bridgeDown = reg(sc.add.image(bp.x, bp.y, tex('nv-bridge-d', Bd.c)).setOrigin(Bd.ax / Bd.c.width, Bd.ay / Bd.c.height).setScale(2).setDepth(DEPTH.decal + 5));
    S.bridgeUp = reg(sc.add.image(bp.x, bp.y, tex('nv-bridge-u', Bu.c)).setOrigin(Bu.ax / Bu.c.width, Bu.ay / Bu.c.height).setScale(2).setDepth(Math.max(DEPTH.wall + 30, DEPTH.win + 1)));   // v46.1: above the wall's lit-gate glow
    S.chains = reg(sc.add.graphics().setDepth(Math.max(DEPTH.wall + 31, DEPTH.win + 2)));
    S.bridgeK = bridgeWanted() ? 1 : 0;                                          // 1 = up
    S.bridgeAt = iso(L.bridge.a, 1.6);
  }
  function buildHouses() {
    var defs = houseDefs();
    S.smoke = []; S.houseAt = {};
    L.houses.forEach(function (h) {
      var def = defs[h.id], c = houseCells(h), P = art('house-' + h.id, function () { return IA.house(def); }), Rr = { x0: c.x0, y0: c.y0, x1: c.x0 + c.nx - 1, y1: c.y0 + c.ny - 1 };
      stripsOf('nv-house-' + h.id, P.c, P, c.x0, c.y0, Rr, 1);
      if (P.glow) S.glows.push({ imgs: stripsOf('nv-house-' + h.id + '-g', P.glow, P, c.x0, c.y0, Rr, 1.5, { blend: true }), kind: 'win', amp: 0.95, house: h.id });   // v25: same depth as the house, so people in front cover the window light
      var snow = safe('snow-' + h.id, function () { return snowOf(P, def); });
      if (snow) stripsOf('nv-house-' + h.id + '-s', snow, P, c.x0, c.y0, Rr, 2).forEach(function (im) { S.snow.push(im); });
      shadow(c.x0 + (c.nx - 1) / 2 + 0.55, c.y0 + (c.ny - 1) / 2 + 0.55, (c.nx + c.ny) * 44, (def.wallH + def.roofH) * 1.4);
      var cp = iso(c.x0 + def.chim.a, c.y0 + def.chim.b); S.smoke.push({ x: cp.x, y: cp.y - (def.wallH + def.chim.h + 2) * 2, t: Math.random() * 3000, id: h.id });
      var mid = iso(c.x0 + (c.nx - 1) / 2, c.y0 + (c.ny - 1) / 2); S.houseAt[h.id] = { x: mid.x, y: mid.y - 50 };
    });
  }
  function buildQuay() {
    var sc = S.scene, Rm = IA.RAMP, i;
    var pd = art('pier', function () { return IA.pier({ nx: 3, ny: 1, deckOnly: true, seed: 13 }); });
    var pil = art('piling-a', function () { return IA.piling(8, 3); }), pil2 = art('piling-b', function () { return IA.piling(6, 4); });
    L.piers.forEach(function (r, j) {
      put('pier', pd, 1, r, 0).setDepth(DEPTH.decal + 2);
      [r - 0.46, r + 0.46].forEach(function (yy, k) { put(k ? 'piling-a' : 'piling-b', k ? pil : pil2, 0.5, yy, 2); });
    });
    // boats moored beside the piers (they bob); Corwin's goes fishing at dawn (see boatState)
    S.boats = {};
    L.boats.forEach(function (bd) {
      var P = art('boat-' + bd.id, function () { return artBoat(bd); }), gy = bd.pier + 0.82 * bd.side, gx = 1.9, p = iso(gx, gy);
      var im = reg(sc.add.image(p.x, p.y + 10, tex('nv-boat-' + bd.id, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(depth(gx, gy) + 1));
      S.boats[bd.id] = { img: im, gx: gx, gy: gy, x: p.x, y: p.y + 10, ph: bd.pier * 0.7, def: bd };
    });
    // the sign on the rowboat-home pier
    // v28.2: the 'row back' sign on the pier is gone; the way back to the courtyard is the side gate (or the drawbridge road)
    // lamps
    var lp = art('postlamp', IA.postLamp);
    L.lamps.forEach(function (q, j) { var im = put('postlamp', lp, q[0], q[1], 2); if (j % 2) im.setFlipX(true); light(im.x + (j % 2 ? -lp.lx : lp.lx), im.y + lp.ly, im.y + 6, 240, 1.7 * j); shadow(q[0] + 0.1, q[1], 26, 12); });
    // nets, pots, crates, a barrel
    safe('nets', function () { var nr = art('nets', function () { return IA.netRack(2, 'b', 3); }); put('nets', nr, L.nets.gx, L.nets.gy, 2); });
    safe('pots', function () { var pp = art('pots', function () { return IA.pots(5); }); put('pots', pp, L.pots.gx, L.pots.gy, 2); });
    if (WA && WA.crate) safe('crates', function () { var cr = art('crates', function () { return WA.crate(true); }); put('crates', cr, L.crates.gx, L.crates.gy, 2); shadow(L.crates.gx + 0.1, L.crates.gy, 40, 18); });
    if (WA && WA.barrel) safe('barrel', function () { var br = art('barrel', WA.barrel); L.barrels.forEach(function (q) { put('barrel', br, q[0], q[1], 2); shadow(q[0] + 0.1, q[1], 30, 14); }); });
    // the washtub warship, the washing line, the heron, the signpost
    var tb = art('tub', artTub), tp = iso(L.tub.gx, L.tub.gy);
    S.tub = { img: reg(sc.add.image(tp.x, tp.y + 6, tex('nv-tub', tb.c)).setOrigin(tb.ax / tb.c.width, tb.ay / tb.c.height).setScale(2).setDepth(depth(L.tub.gx, L.tub.gy) + 1)), y: tp.y + 6 };
    var ln = art('line', artLine), lnp = iso(L.line.gx, L.line.gy0);
    S.lineImg = reg(sc.add.image(lnp.x, lnp.y, tex('nv-line', ln.c)).setOrigin(ln.ax / ln.c.width, ln.ay / ln.c.height).setScale(2).setDepth(depth(L.line.gx, L.line.gy1) + 2));
    S.sway.push({ img: S.lineImg, bx: S.lineImg.x, amp: 1, ph: 0.4, sp: 0.0021 });
    var hr = art('heron', artHeron); S.heron = put('heron', hr, L.heron.gx, L.heron.gy, 2);
    var sg = art('sign', artSign); S.signImg = put('sign', sg, L.sign.gx, L.sign.gy, 2); shadow(L.sign.gx + 0.1, L.sign.gy, 26, 12);
    void Rm; void i;
  }
  // v26: the forest's edge along the right-hand side. v27.1: the way in is a trailhead in the near corner, past the wheat field,
  // where nothing on the farm stands behind it (it used to be a root arch that hid the chicken run)
  var ARCH = { gx: 29.1, gy: 20.9 };
  L.forestArch = ARCH;
  function buildForestEdge() {
    var F = GW.Forest;
    if (!F || !F.treeArt) return;
    var r = IA.rng(261), x, y, i;
    // a thick band of undergrowth right at the edge, then tall trees set far enough back that they never hide the farm
    if (WA && WA.bush) for (i = 0; i < 70; i++) {
      var bx = 28.9 + r() * 2.2, by = 1 + r() * 25;
      if (Math.abs(by - ARCH.gy) < 1.7) continue;
      var B = art('forest-bush', function () { return WA.bush('green', 5); });
      S.leafy.push(put('forest-bush', B, bx, by, 2));
    }
    for (x = 30.4; x <= 50; x += 1.15) for (y = -4; y <= 36; y += 1.35) {
      var gx = x + (r() - 0.5) * 0.7, gy = y + (r() - 0.5) * 0.7, p0 = iso(gx, gy);
      var bd = plan().bounds;
      if (p0.x > bd.x + bd.w + 90 || p0.y - 190 > bd.y + bd.h || p0.y < 200 || hidesQuay(p0)) continue;
      var n = (r() * 3) | 0, T = art('forest-tree' + n, function () { return F.treeArt(31 + n * 17); });
      var im = put('forest-tree' + n, T, gx, gy, 3).setScale(1.7);
      if (r() < 0.5) im.setFlipX(true);
      S.leafy.push(im);
    }
    function hidesQuay(p) {
      var u, v, c;
      for (u = 4; u <= 28; u += 1) for (v = 1; v <= 22; v += 1) { c = iso(u, v); if (Math.abs(c.x - p.x) < 60 && c.y < p.y && c.y > p.y - 185) return true; }
      c = iso(ARCH.gx, ARCH.gy);
      return Math.abs(c.x - p.x) < 100 && p.y > c.y - 20 && p.y - 185 < c.y;
    }
    var WD = GW.WoodArt, p = iso(ARCH.gx, ARCH.gy);
    if (WD && WD.trailGate) {
      var a = art('trail-gate', WD.trailGate); put('trail-gate', a, ARCH.gx, ARCH.gy, 4); shadow(ARCH.gx + 0.2, ARCH.gy, 110, 40);
      light(p.x + a.lamp.x * 2, p.y + a.lamp.y * 2, p.y + 6, 150, 2.3);
      var sg = art('trail-sign', WD.signpost); put('trail-sign', sg, 27.6, 16.25, 2);
      var sp = iso(27.6, 16.25);
      zone('trail-sign', sp.x, sp.y - 50, 50, 84, { label: 'Signpost', pri: 3, lines: ['The signpost has four arms. "THE OLD WOOD". "APPLECROSS HILL". "MIND THE ROOTS". And one that just says "OOH".', 'Someone has carved a tiny snail under the arms. It is wearing a tower.'] });
    } else { var a0 = art('forest-arch', F.archArt); put('forest-arch', a0, ARCH.gx, ARCH.gy, 4); }
    zone('forest-arch', p.x, p.y - 46, 110, 112, { label: 'Woodland trail · into the Old Wood', pri: 6, act: function () { goForest(); } });
    // v28: the way to Applecross Hill at the end of the cart track (only flat fields stand behind it). v28.1: an apple cart, not a field gate
    var OAr = GW.OrchardArt;
    if (OAr && OAr.appleCart) {
      var ac = art('apple-cart', function () { return OAr.appleCart(false, false); }), acw = art('apple-cart-w', function () { return OAr.appleCart(false, true); });
      tex('nv-apple-cart-w', acw.c); S.appleCart = put('apple-cart', ac, ORCH.gx, ORCH.gy, 4); shadow(ORCH.gx + 0.1, ORCH.gy + 0.3, 90, 34);
    }
    var og = iso(ORCH.gx, ORCH.gy);
    zone('orchard-gate', og.x, og.y - 30, 100, 72, { label: 'Apple cart · to Applecross Hill', pri: 6, act: function () { goOrchard(); } });
  }
  var ORCH = { gx: 21, gy: 22.1 };
  L.orchardGate = ORCH;
  function goOrchard() {
    var on = function () { if (GW.Orchard && GW.Orchard.enter) GW.Orchard.enter(); };
    if (GW.LazyIsles && GW.LazyIsles.soon) GW.LazyIsles.soon('orchard', 'Up past the windmill&hellip;', on); else on();      // v52: a sign first, then the building
  }
  North._goOrchard = goOrchard;
  function goForest() {
    var on = function () { if (GW.Forest && GW.Forest.enter) GW.Forest.enter(); };
    if (GW.LazyIsles && GW.LazyIsles.soon) GW.LazyIsles.soon('forest', 'Ducking under the root&hellip;', on); else on();
  }
  North._goForest = goForest;

  function buildNature() {
    if (!WA) return;
    var r = IA.rng(88);
    L.trees.forEach(function (t, j) {
      safe('tree', function () {
        var T = art('tree-' + t[2] + (j % 2), function () { return WA.tree(t[2], 11 + (j % 2) * 5 + t[2].length); });
        put('tree-' + t[2] + (j % 2) + '-t', T.trunk, t[0], t[1], 1);
        var c = put('tree-' + t[2] + (j % 2) + '-c', T.canopy, t[0], t[1], 2);
        S.sway.push({ img: c, bx: c.x, amp: 2, ph: r() * 6.283, sp: 0.0009 + r() * 0.0004 });
        S.leafy.push(c);
        shadow(t[0] + 0.5, t[1] + 0.2, T.sw * 1.9, T.sw * 0.9);
      });
    });
    L.bushes.forEach(function (bq, j) { safe('bush', function () { var B = art('bush-' + bq[2], function () { return WA.bush(bq[2], 7 + j); }); S.leafy.push(put('bush-' + bq[2], B, bq[0], bq[1], 1)); shadow(bq[0] + 0.1, bq[1], 46, 18); }); });
    if (WA.well) safe('well', function () { var W = art('well', WA.well); put('well', W, L.well.gx, L.well.gy, 2); shadow(L.well.gx + 0.2, L.well.gy, 60, 24); });
    if (WA.bench) safe('bench', function () { var B = art('bench', WA.bench); put('bench', B, L.bench.gx, L.bench.gy, 1); });
    // a pumpkin, cabbages and a watering can in the garden
    safe('garden', function () {
      var G = L.garden, gc = art('cabbage', function () { var o = IA.cnv(12, 9); IA.R(o.g, 2, 2, 8, 6, 0x4f9a4c); IA.R(o.g, 3, 1, 6, 3, 0x7cc45c); IA.R(o.g, 5, 3, 2, 3, 0xa8e07c); IA.outlinePx(o, 0x24502f); return { c: o.c, ax: 6, ay: 7 }; });
      for (var y = G.y0; y <= G.y1; y++) for (var x = G.x0; x <= G.x1; x += 1) if ((x + y) % 2 === 0) put('cabbage', gc, x + 0.1, y + 0.2, 0);
      if (WA.pumpkins) { var pk = art('pumpkins', WA.pumpkins); put('pumpkins', pk, G.x1, G.y1, 1); }
    });
  }
  function buildFx() {
    var sc = S.scene, i;
    var pk = radialTex('nv-puff', 32, [[0, 'rgba(240,240,244,0.85)'], [0.6, 'rgba(220,222,230,0.4)'], [1, 'rgba(210,212,220,0)']]);
    S.puffs = [];
    for (i = 0; i < 28; i++) S.puffs.push({ img: reg(sc.add.image(0, 0, pk).setDepth(DEPTH.drift).setAlpha(0)), t: -1, s: null });
    // ducks on the moat (three little ones and a mother), paddling back and forth
    var dk = art('duck', function () { var o = IA.cnv(24, 10); for (var f = 0; f < 2; f++) { var x = f * 12; IA.R(o.g, x + 1, 4, 8, 4, 0xece0c4); IA.R(o.g, x + 6, 1, 4, 4, f ? 0x346f3d : 0xece0c4); IA.P(o.g, x + 10, 3, 0xe0a040); IA.P(o.g, x + 8, 2, 0x202020); IA.R(o.g, x + 2, 8, 6, 1, 0x4083b0); } return { c: o.c, w: 12, h: 10 }; });
    var dkey = tex('nv-duck', dk.c), DT = sc.textures.get(dkey); for (i = 0; i < 2; i++) if (!DT.has('f' + i)) DT.add('f' + i, 0, i * 12, 0, 12, 10);
    S.ducks = [];
    for (i = 0; i < 4; i++) S.ducks.push({ img: reg(sc.add.image(0, 0, dkey, i ? 'f0' : 'f1').setScale(i ? 1.6 : 2)), u: 6 + i * 0.7, dir: 1, sp: 0.00045 });
  }
  function buildZones() {
    function leaveGate() { North.leave({ via: 'gate' }); }
    zone('gate', S.gateAt.x, S.gateAt.y - 50, 70, 90, { label: 'Side gate · back to the courtyard', pri: 4, act: function () { bridgeThen(leaveGate); } });
    zone('bridge', S.bridgeAt.x, S.bridgeAt.y - 6, 70, 60, { label: 'Drawbridge · back to the courtyard', pri: 4, act: function () { bridgeThen(leaveGate); } });
    zone('hall', S.hallAt.x, S.hallAt.y - 80, 110, 150, { label: 'Royal Hall gate (back)', lines: LINES.hall, pri: 2 });
    var sp = S.signImg; zone('sign', sp.x, sp.y - 50, 50, 80, { label: 'Signpost · to the castle', pri: 3, act: function (z) { say((z.x0 + z.x1) / 2, z.y0, LINES.sign[0]); setTimeout(function () { bridgeThen(leaveGate); }, 900); } });
    var hb = S.boats.home; if (hb) zone('rowboat', hb.x, hb.y - 14, 90, 46, { lines: LINES.boat, pri: 1 });   // v28.2: just a moored boat now (it used to row you back)
    L.houses.forEach(function (h) {
      var at = S.houseAt[h.id];
      zone('house-' + h.id, at.x, at.y, h.side === 'w' ? 110 : 150, 110, { label: '', lines: LINES[h.id], pri: 1, act: h.id === 'shut' ? catTap : null });
      if (ROOM_OF[h.id]) { var d = doorOf(h).plane, dp = iso(d.gx, d.gy), nm = { corwin: 'Corwin\'s cottage', elsie: 'Elsie\'s cottage', dunstan: 'The lamplighter\'s house', maudie: 'Maudie\'s cottage', nettle: 'The Nettles\' house', 'new': 'The Brakes\' farmhouse', shut: 'The cat\'s house' }[h.id];
        zone('door-' + h.id, dp.x + (h.side === 'w' ? 8 : -6), dp.y - 22, 34, 50, { label: nm + ' · go in', pri: 5, act: function (z) { goRoom(h.id, (z.x0 + z.x1) / 2, z.y0); } }); }
    });
    zone('tub', S.tub.img.x, S.tub.img.y - 40, 70, 90, { label: 'HMS Not Sinking', lines: LINES.tub, pri: 3, act: tubTap });
    zone('line', S.lineImg.x - 16, S.lineImg.y - 50, 70, 50, { label: 'Washing line', lines: LINES.laundry, pri: 3 });
    zone('heron', S.heron.x, S.heron.y - 60, 34, 60, { label: 'Heron', lines: LINES.heron, pri: 3, act: heronTap });
    safe('farm-zones', buildFarmZones);
    [['nets', L.nets], ['pots', L.pots], ['crates', L.crates]].forEach(function (q) { var p = iso(q[1].gx, q[1].gy); zone(q[0], p.x, p.y - 18, 50, 44, { lines: LINES[q[0]], pri: 2 }); });
    L.barrels.forEach(function (q, j) { var p = iso(q[0], q[1]); zone('barrel-' + j, p.x, p.y - 16, 34, 40, { lines: LINES.barrel, pri: 2 }); });
    Object.keys(S.boats).forEach(function (k) { if (k === 'home') return; var b = S.boats[k]; b.zone = zone('boat-' + k, b.x, b.y - 14, 90, 46, { lines: b.def.kind === 'sail' ? LINES.sail : LINES.boat, pri: 1 }); });
    L.lamps.forEach(function (q, j) { var p = iso(q[0], q[1]); zone('lamp-' + j, p.x, p.y - 50, 26, 90, { lines: LINES.lamp, pri: 4.5 }); });
    L.trees.forEach(function (q, j) { var p = iso(q[0], q[1]); zone('tree-' + j, p.x, p.y - 80, 70, 130, { lines: LINES.tree, pri: 0 }); });
    var wl = iso(L.well.gx, L.well.gy); zone('well', wl.x, wl.y - 30, 60, 70, { label: 'Well', lines: ['The Quay\'s well. Drop a pebble and count: Ottilie says it is eleven. It is four. She counts slowly, on purpose.', 'A bucket, a rope, and a frog who is very much not the frog from the rain barrel. Different frog.'], pri: 2 });
    var gm = iso((L.garden.x0 + L.garden.x1) / 2, (L.garden.y0 + L.garden.y1) / 2); zone('garden', gm.x, gm.y, 150, 80, { label: 'Vegetable beds', lines: LINES.garden, pri: 0 });
    var mo = iso(20, 1.6); zone('moat', mo.x, mo.y, 400, 50, { lines: LINES.moat, pri: -2 });
    var rv = iso(1.2, 13); zone('river', rv.x, rv.y, 200, 300, { lines: LINES.river, pri: -3 });
    L.piers.forEach(function (r, j) { if (j === 0) return; var p = iso(2, r); zone('pier-' + j, p.x, p.y, 90, 40, { lines: LINES.pier, pri: -1 }); });
    var wa = iso(8, -0.2); zone('wall-1', wa.x, wa.y - 70, 200, 120, { lines: LINES.wall, pri: -1 });
    var wb = iso(23, -0.2); zone('wall-2', wb.x, wb.y - 70, 200, 120, { lines: LINES.wall, pri: -1 });
  }


  // =====================================================================================================
  // v25: the farm, the fog beyond the wall, the Quay's Easter eggs, and doors into three cottages
  // =====================================================================================================
  function artBarn() {
    var Rm = IA.RAMP, B = L.farm.barn, B0 = -0.47;
    return IA.house({ nx: B.nx, ny: B.ny, wallH: 34, roofH: 30, ridge: 'a', seed: 21, wall: { ramp: Rm.red, style: 'clap', trim: Rm.plaster }, roof: { ramp: Rm.slate, style: 'shingle' },
      door: { face: 'L', at: 1.5 - B0, w: 1.25, h: 27, ramp: Rm.wood },
      wins: [{ face: 'L', at: 1.5 - B0, z: 37, w: 0.5, h: 9 }, { face: 'R', at: 1 - B0, z: 14, w: 0.4, h: 8 }] });
  }
  // a fence along a run of cells. dir 'a' runs along gx (constant gy), 'b' along gy. wire: chicken wire instead of rails.
  function fenceArt(len, dir, wire) {
    var dxp = dir === 'a' ? 16 : -16, W = Math.abs(dxp) * len + 8, H = len * 8 + 22, o = IA.cnv(W, H), g = o.g, x0 = dir === 'a' ? 4 : W - 4, y0 = 16, i;
    function at(k) { return [Math.round(x0 + dxp * k), Math.round(y0 + 8 * k)]; }
    for (i = 0; i <= len * 2; i++) { var p = at(i / 2); if (i % 2 === 0 || !wire) { IA.R(g, p[0] - 1, p[1] - 12, 2, 13, 0x7a4e2c); IA.R(g, p[0] - 1, p[1] - 12, 1, 13, 0xa8743e); IA.R(g, p[0] - 1, p[1] - 13, 2, 1, 0x5a3a22); } }
    var steps = len * 16;
    for (i = 0; i <= steps; i++) {
      var k = i / 16, q = at(k);
      if (wire) { for (var z = 2; z <= 10; z += 2) IA.P(g, q[0], q[1] - z, ((i + z) % 4 === 0) ? 0xc8ccd4 : 0x9aa0aa); }
      else { IA.P(g, q[0], q[1] - 9, 0xb48049); IA.P(g, q[0], q[1] - 8, 0x8a5a34); IA.P(g, q[0], q[1] - 4, 0xb48049); IA.P(g, q[0], q[1] - 3, 0x8a5a34); }
    }
    return { c: o.c, ax: x0, ay: y0 };
  }
  function penFence(name, r, wire, gateAt) {
    var sc = S.scene, nxs = r.x1 - r.x0 + 1, nys = r.y1 - r.y0 + 1, A = art('fence-a' + nxs + (wire ? 'w' : ''), function () { return fenceArt(nxs, 'a', wire); }), B = art('fence-b' + nys + (wire ? 'w' : ''), function () { return fenceArt(nys, 'b', wire); });
    function place(P, key, gx, gy, d) { var p = iso(gx, gy); return reg(sc.add.image(p.x, p.y, tex('nv-' + key, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(d)); }
    var k1 = 'fence-a' + nxs + (wire ? 'w' : ''), k2 = 'fence-b' + nys + (wire ? 'w' : '');
    place(A, k1, r.x0 - 0.5, r.y0 - 0.5, depth(r.x0, r.y0 - 0.5));                    // back edges
    place(B, k2, r.x0 - 0.5, r.y0 - 0.5, depth(r.x0 - 0.5, r.y0));
    place(A, k1, r.x0 - 0.5, r.y1 + 0.5, depth(r.x1 + 0.5, r.y1 + 0.5) + 2);            // front edges, drawn over the animals inside
    place(B, k2, r.x1 + 0.5, r.y0 - 0.5, depth(r.x1 + 0.5, r.y1 + 0.5) + 2);
    void gateAt; void name;
  }
  function artCoop() {
    var o = IA.cnv(30, 30), g = o.g;
    IA.R(g, 5, 14, 20, 12, 0xd8a860); IA.R(g, 5, 14, 20, 2, 0xecc47e); for (var x = 7; x < 25; x += 3) IA.R(g, x, 16, 1, 10, 0xb88848);
    for (var y = 0; y < 10; y++) IA.R(g, 3 + y, 14 - y, 24 - y * 2, 1, y % 3 ? 0xa0442c : 0xc85a3a);
    IA.R(g, 13, 19, 5, 7, 0x3a2418); IA.R(g, 11, 26, 9, 1, 0x8a5a34); IA.R(g, 9, 27, 4, 1, 0x8a5a34); IA.R(g, 20, 20, 3, 3, 0xffe6a0);
    IA.R(g, 6, 26, 2, 4, 0x6b4126); IA.R(g, 22, 26, 2, 4, 0x6b4126);
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 15, ay: 29 };
  }
  function artTrough() { var o = IA.cnv(26, 12), g = o.g; IA.R(g, 2, 3, 22, 6, 0x7a4e2c); IA.R(g, 3, 3, 20, 2, 0x5a9fc6); IA.R(g, 3, 3, 20, 1, 0x8cc6dd); IA.R(g, 2, 8, 22, 1, 0x5a3a22); IA.R(g, 3, 9, 2, 3, 0x5a3a22); IA.R(g, 21, 9, 2, 3, 0x5a3a22); IA.outlinePx(o, 0x2e2238); return { c: o.c, ax: 13, ay: 11 }; }
  function artCart() {
    var o = IA.cnv(36, 26), g = o.g;
    IA.R(g, 6, 10, 22, 7, 0x8f5d36); IA.R(g, 6, 10, 22, 1, 0xb48049); for (var x = 8; x < 28; x += 4) IA.R(g, x, 11, 1, 6, 0x6b4126);
    for (var i = 0; i < 9; i++) IA.R(g, 7 + (i * 7) % 19, 4 + (i % 3), 6, 7 - (i % 3), i % 2 ? 0xe8cc6a : 0xd8b450);                                 // a heap of hay
    IA.R(g, 28, 14, 8, 1, 0x6b4126);
    [[10, 19], [24, 20]].forEach(function (w, j) { for (var y = -4; y <= 4; y++) for (var x2 = -4; x2 <= 4; x2++) { var d = Math.hypot(x2, y); if (d <= 4.4 && d > 3.2) IA.P(g, w[0] + x2, w[1] + y, 0x5a3a22); } IA.P(g, w[0], w[1], 0x3a2418); if (j) IA.R(g, w[0] - 3, w[1] - 1, 7, 1, 0x7a4e2c); });
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 18, ay: 24 };
  }
  function artHay() { var o = IA.cnv(22, 16), g = o.g; IA.R(g, 2, 3, 18, 11, 0xd8b450); IA.R(g, 2, 3, 18, 2, 0xecd078); for (var x = 3; x < 20; x += 3) IA.R(g, x, 5, 1, 8, 0xb8943a); IA.R(g, 2, 7, 18, 1, 0x8a5a34); IA.R(g, 2, 11, 18, 1, 0x8a5a34); IA.outlinePx(o, 0x2e2238); return { c: o.c, ax: 11, ay: 14 }; }
  function artScarecrow() {
    var o = IA.cnv(30, 46), g = o.g;
    IA.R(g, 14, 14, 2, 32, 0x7a4e2c); IA.R(g, 3, 18, 24, 2, 0x8f5d36);                                                             // the post and cross-bar
    IA.R(g, 8, 17, 14, 13, 0x5a7a9a); IA.R(g, 8, 17, 14, 2, 0x7a9aba); IA.R(g, 13, 21, 4, 3, 0xd9483f);                          // a patched coat
    IA.R(g, 2, 18, 6, 4, 0x5a7a9a); IA.R(g, 22, 18, 6, 4, 0x5a7a9a); IA.R(g, 1, 20, 2, 3, 0xe8cc6a); IA.R(g, 27, 20, 2, 3, 0xe8cc6a);   // sleeves with straw hands
    IA.R(g, 10, 6, 10, 10, 0xe8d8a8); IA.R(g, 12, 9, 2, 2, 0x2a2238); IA.R(g, 16, 9, 2, 2, 0x2a2238); IA.R(g, 12, 13, 6, 1, 0x8a5a34);  // a sack face
    IA.R(g, 7, 4, 16, 3, 0xd8b450); IA.R(g, 10, 0, 10, 5, 0xe0c060); IA.R(g, 10, 3, 10, 1, 0x4f86e0);                             // the souvenir hat
    IA.R(g, 18, 1, 3, 3, 0xf6d8e0); IA.P(g, 19, 2, 0xf0a8b8);                                                                    // with a seashell on it
    IA.R(g, 9, 30, 4, 4, 0xe8cc6a); IA.R(g, 17, 30, 4, 4, 0xe8cc6a);
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 15, ay: 45 };
  }
  function artHolidaySign() { var o = IA.cnv(20, 30), g = o.g; IA.R(g, 9, 10, 2, 20, 0x7a4e2c); IA.R(g, 1, 2, 18, 10, 0xd5a566); IA.R(g, 1, 2, 18, 1, 0xf0d28a); for (var x = 3; x < 17; x += 3) { IA.R(g, x, 5, 2, 1, 0x3a2a1c); IA.R(g, x + 1, 8, 1, 1, 0x3a2a1c); } IA.outlinePx(o, 0x2e2238); return { c: o.c, ax: 10, ay: 29 }; }
  // the crops, one overlay per season, laid over the ploughed fields (winter shows the bare furrows under snow)
  function cropArt(season) {
    var F = L.farm.fields, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    F.forEach(function (f) { [[f.x0 - 0.5, f.y0 - 0.5], [f.x1 + 0.5, f.y0 - 0.5], [f.x0 - 0.5, f.y1 + 0.5], [f.x1 + 0.5, f.y1 + 0.5]].forEach(function (c) { var p = iso(c[0], c[1]); x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }); });
    x0 -= 8; y0 -= 30; x1 += 8; y1 += 6;
    var W = Math.ceil((x1 - x0) / 2), H = Math.ceil((y1 - y0) / 2), o = IA.cnv(W, H), g = o.g, r = IA.rng(season.length * 7 + 3);
    F.forEach(function (f) {
      for (var v = f.y0 - 0.4; v <= f.y1 + 0.4; v += 1 / 3) for (var u = f.x0 - 0.38; u <= f.x1 + 0.38; u += 0.25) {
        var p = iso(u, v + 0.05), px = Math.round((p.x - x0) / 2), py = Math.round((p.y - y0) / 2), j = r();
        if (season === 'spring') { if (j < 0.7) { IA.P(g, px, py - 1, 0x7cc45c); if (j < 0.35) IA.P(g, px + 1, py - 2, 0x98d568); } continue; }
        if (f.crop === 'wheat') {
          var hh = season === 'summer' ? 6 : 8, c1 = season === 'summer' ? 0x6fb04a : 0xe8c058, c2 = season === 'summer' ? 0x98d568 : 0xf6dc88, c3 = season === 'summer' ? 0x4f8a3a : 0xc8963a;
          IA.R(g, px, py - hh, 1, hh, c1); IA.R(g, px + 1, py - hh + 1, 1, hh - 1, c3); IA.P(g, px, py - hh, c2); IA.P(g, px - 1, py - hh + 1, c2);
        } else if (f.crop === 'cabbage') {
          if (j < 0.5) continue;
          var cb = season === 'summer' ? [0x4f9a4c, 0x7cc45c, 0xa8e07c] : [0x5a8a4c, 0x8ab86a, 0xc0dc98];
          IA.R(g, px - 2, py - 3, 5, 3, cb[0]); IA.R(g, px - 1, py - 4, 3, 2, cb[1]); IA.P(g, px, py - 3, cb[2]);
        } else {
          if (season === 'summer') { IA.R(g, px - 1, py - 2, 3, 2, 0x4f9a4c); if (j < 0.2) IA.P(g, px, py - 3, 0xf6d84a); }
          else { IA.R(g, px - 1, py - 1, 3, 1, 0x4f7a3c); if (j < 0.33) { IA.R(g, px - 2, py - 4, 5, 4, 0xe07a2a); IA.R(g, px - 1, py - 5, 3, 1, 0xf09a4a); IA.P(g, px, py - 6, 0x5a7a3a); IA.P(g, px - 1, py - 3, 0xb85a1a); } }
        }
      }
    });
    return { c: o.c, x: x0, y: y0 };
  }
  function buildFarm() {
    var sc = S.scene, F = L.farm, Bn = F.barn;
    S.crops = {};
    ['spring', 'summer', 'autumn'].forEach(function (sn) { var C = art('crops-' + sn, function () { return cropArt(sn); }); S.crops[sn] = reg(sc.add.image(C.x, C.y, tex('nv-crops-' + sn, C.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.decal + 3).setVisible(false)); });
    var P = art('barn', artBarn), Rr = { x0: Bn.x0, y0: Bn.y0, x1: Bn.x0 + Bn.nx - 1, y1: Bn.y0 + Bn.ny - 1 };
    stripsOf('nv-barn', P.c, P, Bn.x0, Bn.y0, Rr, 1);
    if (P.glow) S.glows.push({ imgs: stripsOf('nv-barn-g', P.glow, P, Bn.x0, Bn.y0, Rr, 1.5, { blend: true }), kind: 'win', amp: 0.6 });
    var snow = safe('snow-barn', function () { return snowOf(P, { roof: { ramp: IA.RAMP.slate } }); });
    if (snow) stripsOf('nv-barn-s', snow, P, Bn.x0, Bn.y0, Rr, 2).forEach(function (im) { S.snow.push(im); });
    shadow(Bn.x0 + 2, Bn.y0 + 1.5, 260, 110);
    S.barnAt = iso(Bn.x0 + 1.5, Bn.y0 + 1); S.barnDoor = iso(Bn.x0 + 1.5, Bn.y0 + Bn.ny - 0.5);
    penFence('cow', F.cow, false); penFence('sheep', F.sheep, false); penFence('run', F.run, true);
    var co = art('coop', artCoop); S.coop = put('coop', co, F.run.coop[0], F.run.coop[1], 1);
    var tr = art('trough', artTrough); put('trough', tr, F.trough[0], F.trough[1], 1);
    var ca = art('cart', artCart); S.cart = put('cart', ca, F.cart[0], F.cart[1], 2); shadow(F.cart[0] + 0.1, F.cart[1], 60, 20);
    var hy = art('hay', artHay); F.hay.forEach(function (q) { put('hay', hy, q[0], q[1], 2); });
    var scc = art('scarecrow', artScarecrow), hs = art('holiday', artHolidaySign);
    S.scarecrow = put('scarecrow', scc, F.scarecrow[0], F.scarecrow[1], 3); S.holiday = put('holiday', hs, F.scarecrow[0], F.scarecrow[1], 3);
    S.farmSeasonal = true;
  }
  // a soft fog over the bare land beyond the castle wall (the top of the Quay screen). Two layers drift slowly against each other.
  function buildFog() {
    var sc = S.scene, b = plan().bounds, TW = Math.ceil(b.w / 2), TH = Math.ceil(b.h / 2), X0 = (b.x - OX) / 2, Y0 = (b.y - OY) / 2;
    S.fog = [];
    for (var k = 0; k < 2; k++) {
      var o = IA.cnv(TW, TH), id = o.g.createImageData(TW, TH), d = id.data;
      for (var py = 0; py < TH; py++) for (var px = 0; px < TW; px++) {
        var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, beyond = -0.35 - v;
        if (beyond <= 0) continue;
        var n = k ? fbm(u * 0.35 + 40, v * 0.9 + 3) : fbm(u * 0.22 + 9, v * 0.5 + 17), a = k ? sstep(0.2, 1.6, beyond) * clamp((n - 0.35) * 1.8, 0, 1) * 0.75 : sstep(0, 2.6, beyond) * (0.62 + n * 0.5);
        if (a <= 0.01) continue;
        var q = (py * TW + px) * 4, c = k ? 250 : 238 + Math.round(n * 12); d[q] = c; d[q + 1] = c; d[q + 2] = Math.min(255, c + 4); d[q + 3] = Math.round(clamp(a, 0, 1) * 255);
      }
      o.g.putImageData(id, 0, 0);
      var t = IA.trim(o.c), im = reg(sc.add.image(b.x + t.x * 2, b.y + t.y * 2, tex('nv-fog-' + k, t.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.wall - 3 + k));
      S.fog.push({ img: im, bx: im.x, by: im.y, k: k });
    }
  }
  function tickFog(time) {
    if (!S.fog) return;
    var n = S.night, d = S.dusk, w = S.seasonNow === 'winter';
    var tint = n > 0.5 ? 0x9aa6c8 : d > 0.4 ? 0xecd6c4 : w ? 0xffffff : 0xf4f2ee, a = clamp(0.95 - 0.3 * n, 0, 1);
    for (var i = 0; i < S.fog.length; i++) { var f = S.fog[i]; f.img.x = f.bx + (f.k ? Math.sin(time * 0.00011) * 46 : Math.sin(time * 0.00006 + 1) * 14); f.img.setAlpha(f.k ? a * 0.8 : a).setTint(tint); }
  }
  // ---- Easter eggs on the Quay (v25): the tub sets sail, the heron blinks at dusk, the cat holds up a sign at night, the scarecrow is back in autumn
  var EGG_DEF = {
    'quay-not-sinking': 'HMS Not Sinking, the laundry-tub warship on Griffinwood Quay, setting sail at last. Three taps and she goes. She comes back, too. Mostly.',
    'quay-heron-blink': 'The heron on Griffinwood Quay, caught blinking at dusk. It then pretended it was a post all along.',
    'quay-cat-in-charge': 'The cat in charge of the shut-up house on Griffinwood Quay, holding up a sign at night: "NO VISITORS".',
    'quay-scarecrow-back': 'The Quay\'s scarecrow, back from his holiday in the autumn, wearing a souvenir hat with a seashell on it.'
  };
  North.EGGS = Object.keys(EGG_DEF).map(function (id) { return { id: id, room: 'north', label: EGG_DEF[id] }; });
  function eggIsFound(id) { if (S.opts && typeof S.opts.isFound === 'function') { try { if (S.opts.isFound(id)) return true; } catch (e) { /* ignore */ } } return !!(S.foundSet && S.foundSet[id]); }
  function eggPos(id) {
    if (id === 'quay-not-sinking') return { x: S.tub.img.x, y: S.tub.y - 100 };
    if (id === 'quay-heron-blink') return { x: S.heron.x, y: S.heron.y - 110 };
    if (id === 'quay-cat-in-charge') { var a = S.houseAt.shut; return { x: a.x - 30, y: a.y - 40 }; }
    return { x: S.scarecrow.x, y: S.scarecrow.y - 104 };
  }
  function eggReady(id) {
    if (id === 'quay-not-sinking') return true;
    if (id === 'quay-heron-blink') return S.t > 0.66 && S.t < 0.82;                      // evening dusk only
    if (id === 'quay-cat-in-charge') return S.night > 0.5;
    return S.seasonNow === 'autumn';
  }
  function buildEggs() {
    var sc = S.scene, list = Object.keys(EGG_DEF).map(function (id) { var p = eggPos(id); return { id: id, gx: 0, gy: 0, dx: p.x, dy: p.y + 10, found: eggIsFound(id) }; });
    var stars = null; S.foundSet = S.foundSet || {}; S.eggSpr = {};
    if (GW.World && GW.World.placeEggs) stars = safe('placeEggs', function () { return GW.World.placeEggs(sc, list); });
    stars = stars || {};
    list.forEach(function (e) {
      var st = stars[e.id];
      if (!st) { var o = IA.cnv(9, 9); IA.R(o.g, 3, 0, 3, 9, 0x8a5a1c); IA.R(o.g, 0, 3, 9, 3, 0x8a5a1c); IA.R(o.g, 4, 1, 1, 7, 0xf0c24a); IA.R(o.g, 1, 4, 7, 1, 0xf0c24a); IA.R(o.g, 3, 3, 3, 3, 0xfff3c0); st = sc.add.image(e.dx, e.dy - 10, tex('nv-star', o.c)).setScale(2).setDepth(DEPTH.tag - 20); if (e.found) st.setAlpha(0.15); }
      reg(st); if (st.gwGlow) reg(st.gwGlow); if (st.gwRing) reg(st.gwRing);
      S.eggSpr[e.id] = st;
    });
    // the "NO VISITORS" sign the cat holds up, and the heron's closed eye
    var cs = art('catsign', function () { var o = IA.cnv(30, 22), g = o.g; IA.R(g, 2, 2, 26, 11, 0xf4e6bf); IA.R(g, 2, 2, 26, 1, 0xffffff); for (var x = 4; x < 26; x += 3) IA.R(g, x, 6, 2, 3, 0x8a2a2a); IA.R(g, 13, 13, 2, 4, 0x8f5d36); IA.R(g, 10, 15, 3, 3, 0x3a3a40); IA.R(g, 15, 15, 3, 3, 0x3a3a40); IA.P(g, 11, 15, 0x7cd85a); IA.P(g, 16, 15, 0x7cd85a); IA.R(g, 9, 17, 10, 4, 0x3a3a40); IA.outlinePx(o, 0x2e2238); return { c: o.c, ax: 15, ay: 21 }; });
    var ca = iso(10.05, 13.55); S.catBase = ca.y - 18; S.catSign = reg(sc.add.image(ca.x, S.catBase, tex('nv-catsign', cs.c)).setOrigin(0.5, 1).setScale(2).setDepth(depth(10.05, 13.9) + 3).setVisible(false));
    var ey = art('heronlid', function () { var o = IA.cnv(3, 2); IA.R(o.g, 0, 0, 3, 2, 0xeceff6); IA.R(o.g, 0, 1, 3, 1, 0x8a92a8); return { c: o.c, ax: 1, ay: 1 }; });
    S.heronLid = reg(sc.add.image(S.heron.x + 6, S.heron.y - 93, tex('nv-heronlid', ey.c)).setScale(2).setDepth(S.heron.depth + 1).setVisible(false));
    S.tubN = 0; S.sail = 0; S.blink = 0; S.catT = 0;
  }
  function gotEgg(id) {
    var p = eggPos(id);
    if (S.opts && typeof S.opts.onEgg === 'function') safe('onEgg', function () { S.opts.onEgg(id); });
    else say(p.x, p.y - 20, EGG_DEF[id]);
    S.foundSet[id] = true;
    var st = S.eggSpr && S.eggSpr[id];
    if (st && GW.World && GW.World.setEggFound) safe('eggFound', function () { GW.World.setEggFound(st, true); }); else if (st && st.setAlpha) st.setAlpha(0.15);
  }
  North.markFound = function (id) { if (S.foundSet) S.foundSet[id] = true; };
  North.resetEggs = function () { S.foundSet = {}; if (S.eggSpr) Object.keys(S.eggSpr).forEach(function (id) { var st = S.eggSpr[id]; if (st && GW.World && GW.World.setEggFound) safe('eggReset', function () { GW.World.setEggFound(st, false); }); else if (st && st.setAlpha) st.setAlpha(1); }); };
  function tickEggs(time, dt) {
    if (!S.eggSpr) return;
    Object.keys(S.eggSpr).forEach(function (id) { var st = S.eggSpr[id], on = S.active && eggReady(id); st.setVisible(on); if (st.gwGlow) st.gwGlow.setVisible(on); if (st.gwRing) st.gwRing.setVisible(on); });
    // the tub's little voyage: out into the river and home again
    if (S.sail > 0) {
      // v28.2: she sails straight out between the piers, past their ends, does a lap of honour in open water, and comes home
      // (the old loop swung over the next pier's planks)
      S.sail = Math.max(0, S.sail - dt); var u = 1 - S.sail / 5200, tx, ty, fl;
      var OUTX = -1.0, MIDY = 9.0, CX = -1.65, RX = 0.65, RY = 0.42;
      if (u < 0.3) { var k1 = u / 0.3; k1 = k1 * k1 * (3 - 2 * k1); tx = L.tub.gx + (OUTX - L.tub.gx) * k1; ty = L.tub.gy + (MIDY - L.tub.gy) * k1; fl = false; }
      else if (u < 0.7) { var a = (u - 0.3) / 0.4 * Math.PI * 2; tx = CX + Math.cos(a) * RX; ty = MIDY - Math.sin(a) * RY; fl = Math.sin(a) < 0; }
      else { var k3 = (u - 0.7) / 0.3; k3 = k3 * k3 * (3 - 2 * k3); tx = OUTX + (L.tub.gx - OUTX) * k3; ty = MIDY + (L.tub.gy - MIDY) * k3; fl = true; }
      var p = iso(tx, ty);
      S.tub.img.setPosition(p.x, p.y + 6 + Math.round(Math.sin(time * 0.006)) * 2).setFlipX(fl).setDepth(depth(tx, ty) + 1);
      u = fl ? 1 : 0;
      if (S.tubFlag) S.tubFlag.setVisible(true).setPosition(S.tub.img.x + (u > 0.5 ? -3 : 3), S.tub.img.y - 92).setFlipX(u > 0.5).setDepth(S.tub.img.depth + 1);
      if (S.sail === 0) { var h = iso(L.tub.gx, L.tub.gy); S.tub.img.setPosition(h.x, h.y + 6).setFlipX(false).setDepth(depth(L.tub.gx, L.tub.gy) + 1); if (S.tubFlag) S.tubFlag.setVisible(false); }
    }
    if (S.blink > 0) { S.blink -= dt; S.heronLid.setVisible(S.active && S.blink > 600 && S.blink < 1100); }
    if (S.catT > 0) { S.catT -= dt; S.catSign.setVisible(S.active); S.catSign.y = S.catBase - Math.min(12, (4000 - S.catT) / 30); if (S.catT <= 0) S.catSign.setVisible(false); }
  }
  function tubTap(z) {
    S.tubN = (S.tubN || 0) + 1;
    if (S.sail > 0) return;
    if (S.tubN < 3) { say((z.x0 + z.x1) / 2, z.y0, S.tubN === 1 ? LINES.tub[0] : 'The bedsheet sail twitches. HMS Not Sinking strains at her rope, like a dog that has heard the word "walk".'); return; }
    S.tubN = 0; S.sail = 5200;
    if (!S.tubFlag) { var fl = art('tubflag', function () { var o = IA.cnv(10, 7); IA.R(o.g, 0, 0, 1, 7, 0x5a3a22); IA.R(o.g, 1, 0, 8, 4, 0xd9483f); IA.R(o.g, 3, 1, 3, 2, 0xf6d84a); return { c: o.c, ax: 0, ay: 6 }; }); S.tubFlag = reg(S.scene.add.image(0, 0, tex('nv-tubflag', fl.c)).setOrigin(0, 1).setScale(2)); }
    say((z.x0 + z.x1) / 2, z.y0, 'HMS Not Sinking slips her rope! Out she goes, flag flying, straight into the river, and straight back again. Not sinking. As advertised.');
    if (!eggIsFound('quay-not-sinking')) gotEgg('quay-not-sinking');
  }
  function heronTap(z) {
    if (eggReady('quay-heron-blink')) { S.blink = 1700; say((z.x0 + z.x1) / 2, z.y0, 'Blink. The heron blinked. It stares straight ahead as if nothing happened. You both know what you saw.'); if (!eggIsFound('quay-heron-blink')) gotEgg('quay-heron-blink'); return; }
    S.heronN = (S.heronN || 0) + 1; say((z.x0 + z.x1) / 2, z.y0, LINES.heron[(S.heronN - 1) % LINES.heron.length] + (S.heronN % 3 === 0 ? ' (Herons are said to get sleepy at dusk.)' : ''));
  }
  function catTap(z) {
    if (eggReady('quay-cat-in-charge')) { S.catT = 4000; say((z.x0 + z.x1) / 2, z.y0 - 30, 'A paw appears at the window, holding a little sign: "NO VISITORS". Then the curtain closes. Firmly.'); if (!eggIsFound('quay-cat-in-charge')) gotEgg('quay-cat-in-charge'); return; }
    say((z.x0 + z.x1) / 2, z.y0, lineOf0(z));
  }
  function scareTap(z) {
    if (S.seasonNow === 'autumn') { say((z.x0 + z.x1) / 2, z.y0, LINES.scarecrow[0]); if (!eggIsFound('quay-scarecrow-back')) gotEgg('quay-scarecrow-back'); return; }
    S.holN = (S.holN || 0) + 1; say((z.x0 + z.x1) / 2, z.y0, LINES.holiday[(S.holN - 1) % 2]);
  }
  function applyFarmSeason(s) {
    if (!S.crops) return;
    Object.keys(S.crops).forEach(function (k) { S.crops[k].setVisible(S.active && k === s); });
    var aut = s === 'autumn'; S.scarecrow.setVisible(S.active && aut); S.holiday.setVisible(S.active && !aut);
  }
  // doors into the cottages that have rooms (js/interior-quay.js); the cat's house opens only once its night egg has been found
  var ROOM_OF = { corwin: 'quay-corwin', elsie: 'quay-elsie', dunstan: 'quay-dunstan', maudie: 'quay-maudie', nettle: 'quay-nettle', 'new': 'quay-brake', shut: 'quay-cat' };   // v27: all seven houses
  function goRoom(id, wx, wy) {
    if (id === 'shut' && !eggIsFound('quay-cat-in-charge')) { say(wx, wy - 30, 'The door will not budge. A paw-printed note: "NO VISITORS. (The cat sits up late. Ask at the window, after dark.)"'); return false; }
    var key = ROOM_OF[id], can = key && GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf(key) >= 0);
    if (can) { try { GW.Interior.go(key); return true; } catch (e) { warn(key, e && e.message); } }
    say(wx, wy - 30, 'The door is locked. A note says: "Back soon. Probably."'); return false;
  }
  North.goRoom = function (id) { return goRoom(id, 0, 0); };
  function buildFarmZones() {
    var F = L.farm, b = S.barnAt;
    zone('barn', b.x, b.y - 70, 220, 160, { label: 'The red barn', pri: 1, act: function (z) {      // v29: the barn doors open the barn room (js/interior-quay.js)
      var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf('quay-barn') >= 0);
      if (can) { try { GW.Interior.go('quay-barn'); return; } catch (e) { warn('quay-barn', e && e.message); } }
      S.barnN = (S.barnN || 0) + 1; say((z.x0 + z.x1) / 2, z.y0, LINES.barn[(S.barnN - 1) % LINES.barn.length]);
    } });
    function pz(id, r, label, lines) { var c = iso((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); zone(id, c.x, c.y, (r.x1 - r.x0 + r.y1 - r.y0 + 2) * 30, (r.x1 - r.x0 + r.y1 - r.y0 + 2) * 15, { label: label, lines: lines, pri: 0 }); }
    pz('pen-cow', F.cow, 'Cow paddock', LINES.cow); pz('pen-sheep', F.sheep, 'Sheep pen', LINES.sheep); pz('pen-run', F.run, 'Chicken run', LINES.hens);
    F.fields.forEach(function (f) { pz('field-' + f.id, f, 'Field', LINES.field); });
    var tp = iso(F.trough[0], F.trough[1]); zone('trough', tp.x, tp.y - 10, 50, 30, { lines: LINES.trough, pri: 2 });
    zone('cart', S.cart.x, S.cart.y - 22, 70, 50, { label: 'Hay cart', lines: LINES.cart, pri: 2 });
    zone('scarecrow', S.scarecrow.x, S.scarecrow.y - 46, 50, 90, { label: 'Scarecrow', pri: 4, act: scareTap });
  }

  // ---------- the drawbridge: up at night (t 0.85 to 0.20), down by day; it lowers for you if you want to cross ----------
  function bridgeWanted() { var t = S.t; return (t >= 0.85 || t < 0.2) && !(S.holdDown > 0); }
  North.bridgeUp = function () { return (S.bridgeK || 0) > 0.5; };
  function bridgeThen(fn) {
    if ((S.bridgeK || 0) > 0.05) {
      S.holdDown = 9000; say(S.bridgeAt.x, S.bridgeAt.y - 40, 'Creeeak... clank. "Mind the chains."');
      setTimeout(fn, 1500);
    } else fn();
  }
  function drawBridge(time) {
    var k = S.bridgeK, up = k > 0.5, gfx = S.chains;
    S.bridgeDown.setVisible(S.active && k < 0.98).setAlpha(clamp(1 - k * 1.6, 0, 1));
    S.bridgeUp.setVisible(S.active && k > 0.02).setAlpha(clamp(k * 1.6 - 0.6, 0, 1));
    var tn = S.t >= 0.8 || S.t < 0.24; if (S.bridgeUp.setTint) S.bridgeUp.setTint(tn ? 0x5a6090 : 0xc8c0d0);   // v46.1: it sits above the night shade now, so shade it itself
    if (!gfx || !gfx.clear) return;
    gfx.clear();
    var p0 = iso(L.bridge.a - 0.55, 0.1), p1 = iso(L.bridge.a + 0.55, 0.1), tipY = up ? -74 : -6, reach = up ? 0.25 : 2.5;
    var e0 = iso(L.bridge.a - 0.55, 0.3 + reach * (1 - k)), e1 = iso(L.bridge.a + 0.55, 0.3 + reach * (1 - k));
    gfx.lineStyle(2, 0x2e2c34, 0.9);
    gfx.lineBetween(p0.x, p0.y - 66, e0.x, e0.y + tipY * k - 4);
    gfx.lineBetween(p1.x, p1.y - 66, e1.x, e1.y + tipY * k - 4);
    void time;
  }
  // Corwin's boat: home at its pier, rows out at dawn (0.235-0.255), away fishing, back before noon (0.455-0.475)
  var OUT_T = [0.235, 0.255], BACK_T = [0.455, 0.475];
  // v25: the boat backs out west into the open channel (clear of every pier and moored boat), rows down the channel past the
  // pier ends, and fades out at the far end. Coming home is the same in reverse. dir: +1 = moving right on screen, -1 = left.
  var CH = -1.5, FAR = 25.5, HX = 1.9, HY = 7.82;
  function legs(u) {                                    // u 0..1 along the outward trip
    var a = 0.18;
    if (u < a) { var k = u / a, e = k * k * (3 - 2 * k); return { gx: HX + (CH - HX) * e, gy: HY + 0.25 * Math.sin(k * Math.PI) }; }
    var w = (u - a) / (1 - a); return { gx: CH, gy: HY + (FAR - HY) * w };
  }
  function boatState(t) {
    t = tmod(t);
    var q;
    if (t >= OUT_T[0] && t < OUT_T[1]) { var u = (t - OUT_T[0]) / (OUT_T[1] - OUT_T[0]); q = legs(u); return { phase: 'out', gx: q.gx, gy: q.gy, u: u, dir: -1 }; }
    if (t >= OUT_T[1] && t < BACK_T[0]) return { phase: 'away', gx: CH, gy: FAR, dir: -1 };
    if (t >= BACK_T[0] && t < BACK_T[1]) { var v = (t - BACK_T[0]) / (BACK_T[1] - BACK_T[0]); q = legs(1 - v); return { phase: 'in', gx: q.gx, gy: q.gy, u: v, dir: 1 }; }
    return { phase: 'home', gx: HX, gy: HY, dir: 1 };
  }
  North.boatState = function (t) { return boatState(t == null ? S.t : t); };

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
  function runZone(z) { if (z.act) z.act(z); else if (z.lines && z.lines.length) say((z.x0 + z.x1) / 2, z.y0, lineOf0(z)); }
  North._zones = function () { return S.zones; };
  North._zoneAt = zoneAtPoint;
  North._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; runZone(z); return z.id; };

  // ---------- path finding on the Quay grid (for js/northvillage-life.js) ----------
  function freeCell(a, b) { return !world.blocked.has(a + ',' + b); }
  function findPath(fx, fy, tx, ty) {
    var sx = Math.round(fx), sy = Math.round(fy), ex = Math.round(tx), ey = Math.round(ty), k0 = sx + ',' + sy;
    if (sx === ex && sy === ey) return [];
    var open = [[sx, sy]], came = {}, g = {}, f = {}, it = 0, D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    g[k0] = 0; f[k0] = Math.hypot(ex - sx, ey - sy);
    while (open.length && it++ < 6000) {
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
  North._findPath = findPath;
  North.kit = function () {
    return { S: S, scene: S.scene, IA: IA, iso: iso, depth: depth, reg: reg, tex: tex, radialTex: radialTex, zone: zone, moveZone: moveZone, say: say, findPath: findPath,
      light: light, stripsOf: stripsOf, snowOf: snowOf, shadow: shadow, world: world, layout: L, doorOf: North.doorOf, boatState: boatState, safe: safe, BM: BM, DEPTH: DEPTH };
  };

  // =====================================================================================================
  // install / camera / update
  // =====================================================================================================
  function resetState() {
    S.objs = []; S.zones = []; S.lights = []; S.glows = []; S.sway = []; S.glints = []; S.snow = []; S.puffs = []; S.ducks = []; S.leafy = [];
    S.tip = null; S.hov = null; S.hovTag = null; S.holdDown = 0;
  }
  function setVisibleAll(v) { for (var i = 0; i < S.objs.length; i++) { try { S.objs[i].setVisible(v); } catch (e) { /* destroyed */ } } }
  North.install = function (scene, opts) {
    if (S.installed) return North;
    IA = GW.IslandArt; WA = GW.WorldArt;
    if (!scene || !scene.add || !IA) { warn('install skipped: scene or js/island-art.js missing'); return North; }
    S.installed = true; S.scene = scene; S.opts = opts || {};
    S.getTime = typeof S.opts.getTime === 'function' ? S.opts.getTime : function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    resetState(); ART = {};
    var t0 = Date.now();
    dayState();
    safe('ground', buildGround);
    safe('castle', buildCastle);
    safe('houses', buildHouses);
    safe('quay', buildQuay);
    safe('nature', buildNature);
    safe('farm', buildFarm);
    safe('forest-edge', buildForestEdge);
    safe('fog', buildFog);
    safe('fx', buildFx);
    safe('zones', buildZones);
    safe('eggs', buildEggs);
    safe('home', function () { if (GW.Home) GW.Home.onQuay(North.kit()); });     // v56: Bag-Ending, the last house (js/home.js)
    safe('input', installInput);
    S.buildMs = Date.now() - t0;
    setVisibleAll(false);
    S.ready = true;
    return North;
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
  function onOtherMap() {
    try { return ['Island', 'Rim', 'Pirate', 'Cay', 'Forest', 'Garden', 'Orchard', 'Road', 'Flats', 'Mesa', 'Canal', 'OldQ', 'Heights', 'Crown', 'Sunken', 'Mossback', 'Bellmeadow', 'Corkscrew', 'GateHall', 'Deeps', 'Star', 'Crossways', 'Glowcap', 'OldStreets', 'Founders', 'MillLane', 'Emberdown', 'Windsteps', 'HighSteps', 'Aerie', 'Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden'].some(function (k) { var M = GW[k]; return !!(M && M.active && M.active()); }); } catch (e) { return false; }
  }
  function swapIn(via) {
    var cam = camOf(), b = plan().bounds, a = via === 'forest' ? { gx: 26.6, gy: 18.6 } : via === 'orchard' ? { gx: 21, gy: 19.6 } : world.spots[via === 'boat' ? 'arrival-dock' : 'arrival-gate'], p = iso(a.gx, a.gy);
    if (S.active) return;
    S.active = true; S.via = via;
    safe('vb', function () { if (cam && typeof cam.getBounds === 'function') { var vb = cam.getBounds(); if (vb && vb.width) S.vb = { x: vb.x, y: vb.y, w: vb.width, h: vb.height }; } });
    safe('unfocus', function () { if (GW.Activities && GW.Activities.unfocus) GW.Activities.unfocus(); });
    setVisibleAll(true);
    dayState(); S.bridgeK = bridgeWanted() ? 1 : 0;
    if (via === 'gate' && S.bridgeK > 0) { S.holdDown = 8000; S.bridgeK = 0; }
    moveGrade(true);
    if (cam) {
      safe('stopFollow', function () { if (cam.stopFollow) cam.stopFollow(); });
      cam.setBounds(b.x, b.y, b.w, b.h);
      if (SIDE[via]) cam.centerOn(p.x, p.y - 30); else if (via === 'boat') cam.centerOn(p.x + 180, p.y + 90); else { var c0 = iso(9.5, 5.5); cam.centerOn(c0.x, c0.y); }
    }
    applyLight(0); applySeason(true); drawBridge(0);
    [S.catSign, S.heronLid, S.tubFlag].forEach(function (o) { if (o && !(o === S.tubFlag && S.sail > 0)) o.setVisible(false); });
    if (S.catT > 0) S.catSign.setVisible(true);
    if (North.life && North.life.onEnter) safe('life-enter', function () { North.life.onEnter(via); });
    if (!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen())) amb('north');
    S.ambOn = true;
    if (typeof S.opts.onInfo === 'function' && via && !SIDE[via]) safe('info', function () { S.opts.onInfo({ id: 'north', name: 'Griffinwood Quay', role: 'The village north of the castle', activity: via === 'boat' ? 'You row up to the village dock.' : 'You cross the drawbridge.' }); });
    fire('enter');
  }
  function swapOut(via) {
    var cam = camOf();
    if (!S.active) return;
    S.active = false;
    setHover(null);
    if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } S.tip = null; }
    setVisibleAll(false);
    moveGrade(false);
    if (S.ambOn) { S.ambOn = false; amb(null); }
    if (cam) {
      var vb = S.vb || { x: -1056, y: -480, w: 2432, h: 1680 };
      cam.setBounds(vb.x, vb.y, vb.w, vb.h);
      if (via === 'boat') cam.centerOn((41 - 14) * 32, (41 + 14) * 16 - 20);
      else cam.centerOn(16 * 32, 16 * 16 + 80);
    }
    fire('leave');
  }
  function alreadyBlack(cam) { var f = cam && cam.fadeEffect; return !!(f && (f.isComplete || (f.isRunning && f.direction))); }
  function transition(swap, o) {
    o = o || {};
    var cam = camOf(), done = false;
    function go() { if (done) return; done = true; swap(o.via); if (cam && cam.fadeIn && o.fade !== false) safe('fadeIn', function () { cam.fadeIn(o.fadeIn || 650, 0, 0, 0); }); }
    if (!cam || o.fade === false || alreadyBlack(cam) || !cam.fadeOut) { go(); return true; }
    safe('fadeOut', function () { cam.fadeOut(o.fadeOut || 300, 0, 0, 0, function (c, pr) { if (pr >= 1) go(); }); });
    if (root.setTimeout) root.setTimeout(go, (o.fadeOut || 300) + 220);
    return true;
  }
  var SIDE = { forest: 1, orchard: 1 };                 // v28: ways off the Quay on foot through the farm (the Old Wood, Applecross Hill)
  North.enter = function (o) {
    o = o || {};
    if (!S.ready || S.active || (S.moving && !SIDE[o.via]) || onOtherMap()) return false;
    if (o.via !== 'boat' && !SIDE[o.via]) o.via = 'gate';
    S.moving = true; transition(swapIn, o);
    if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 800); else S.moving = false;
    return true;
  };
  North.leave = function (o) {
    o = o || {};
    if (!S.ready || !S.active || (S.moving && !SIDE[o.via])) return false;
    if (o.via !== 'boat' && !SIDE[o.via]) o.via = 'gate';
    S.moving = true; transition(swapOut, o);
    if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 800); else S.moving = false;
    return true;
  };
  North.canEnter = function () { return !S.active && !S.moving && !onOtherMap(); };
  North.list = function () { return North.life && North.life.list ? North.life.list() : []; };

  function applyLight(time) {
    var n = S.night, d = S.dusk, i, l, k;
    for (i = 0; i < S.lights.length; i++) {
      l = S.lights[i];
      var base = (l.pool ? (0.85 * n + 0.3 * d + 0.04) : (0.2 + 0.75 * n + 0.25 * d)) * (l.k || 1);
      l.img.setAlpha(clamp(base * (0.9 + 0.1 * Math.sin(time * 0.011 + l.ph) * Math.sin(time * 0.0047 + 1.3)), 0, 1));
    }
    var win = clamp(n + d * 0.8, 0, 1), gate = clamp(0.3 + n * 0.7 + d * 0.4, 0, 1), home = North.life && North.life.homeLit ? North.life.homeLit : null;
    for (i = 0; i < S.glows.length; i++) {
      var g = S.glows[i], a = (g.kind === 'gate' ? gate : win) * (g.amp || 1);
      if (g.house && home && g.house !== 'dunstan' && g.house !== 'shut' && !home(g.house)) a *= 0.35;   // a dim lamp when nobody is home
      if (g.house === 'dunstan') a = Math.max(a, 0.25 + 0.3 * d);                                                             // candles in every window
      for (k = 0; k < g.imgs.length; k++) g.imgs[k].setAlpha(a);
    }
  }
  function season() { try { return (GW.Season && GW.Season.get && GW.Season.get()) || 'spring'; } catch (e) { return 'spring'; } }
  function applySeason(force) {
    var s = season();
    if (!force && s === S.seasonNow) return;
    S.seasonNow = s;
    var w = s === 'winter';
    for (var i = 0; i < S.snow.length; i++) S.snow[i].setVisible(S.active && w);
    applyFarmSeason(s);
    if (S.appleCart) S.appleCart.setTexture(w ? 'nv-apple-cart-w' : 'nv-apple-cart');
    var tint = { winter: 0xdde6f2, autumn: 0xffc890, summer: 0xf4ffe0 }[s] || 0xffffff;            // frosted in winter, golden in autumn
    for (i = 0; i < S.leafy.length; i++) { try { if (tint === 0xffffff) S.leafy[i].clearTint(); else S.leafy[i].setTint(tint); } catch (e) { /* gone */ } }
  }

  North.update = function (time, delta) {
    if (!S.ready || !S.active) return;
    safe('north-update', function () {
      var i, s, dt = Math.min(100, delta || 16);
      dayState();
      var n = S.night;
      if (S.ambOn && GW.Interior && GW.Interior.isOpen && !GW.Interior.isOpen() && S.ambWasRoom) amb('north');
      S.ambWasRoom = !!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen());
      S.lastLight = S.lastLight || 0;
      if (time - S.lastLight > 70) { S.lastLight = time; applyLight(time); }
      if (!S.lastSeason || time - S.lastSeason > 1000) { S.lastSeason = time; applySeason(false); }
      for (i = 0; i < S.glints.length; i++) { var ga = 0.5 + 0.5 * Math.sin(time * 0.0017 + i * 3.1); S.glints[i].setAlpha(ga * ga * (0.75 - 0.45 * n)); }
      for (i = 0; i < S.sway.length; i++) { s = S.sway[i]; s.img.x = s.bx + Math.round(Math.sin(time * s.sp + s.ph) * s.amp); }
      // the drawbridge eases up at night and down by day (about two seconds), and lowers for a visitor
      if (S.holdDown > 0) S.holdDown -= dt;
      var want = bridgeWanted() ? 1 : 0, was = S.bridgeK;
      S.bridgeK = want > S.bridgeK ? Math.min(1, S.bridgeK + dt / 2200) : Math.max(0, S.bridgeK - dt / 2200);
      if (was !== S.bridgeK && (was === 0 || was === 1) && S.active && Math.random() < 0.9) say(S.bridgeAt.x, S.bridgeAt.y - 46, want ? 'Creeeak... the drawbridge goes up for the night.' : 'Clank, creak: the drawbridge comes down.');
      drawBridge(time);
      // boats bob; Corwin's rows out at dawn and back before noon
      Object.keys(S.boats).forEach(function (k) {
        var b = S.boats[k], bob = Math.round(Math.sin(time * 0.0016 + b.ph)) * 2;
        if (k === 'corwin') {
          var st = boatState(S.t), p = iso(st.gx, st.gy), vis = st.phase !== 'away' && st.gy < 24.5;
          b.img.setVisible(vis).setFlipX(st.dir < 0).setPosition(p.x, p.y + 10 + bob).setDepth(depth(st.gx, st.gy) + 1).setAlpha(st.gy > 22 ? clamp((24.5 - st.gy) / 2.5, 0, 1) : 1);
          b.cur = { x: p.x, y: p.y + 10 + bob, gx: st.gx, gy: st.gy, phase: st.phase };
          if (b.zone) { moveZone(b.zone, p.x, p.y - 4); b.zone.off = !vis; }
        } else b.img.y = b.y + bob;
      });
      if (S.tub && !(S.sail > 0)) S.tub.img.y = S.tub.y + Math.round(Math.sin(time * 0.0019 + 1)) * 2;
      tickFog(time); tickEggs(time, dt);
      // chimney smoke (more at dusk and in the morning)
      var rate = 0.25 + 0.5 * S.dusk + 0.2 * n;
      for (i = 0; i < S.smoke.length; i++) {
        var c = S.smoke[i]; c.t -= dt;
        if (c.t <= 0) {
          c.t = 520 / rate + Math.random() * 400;
          for (var j = 0; j < S.puffs.length; j++) if (S.puffs[j].t < 0) { var pf = S.puffs[j]; pf.t = 0; pf.s = c; pf.dx = (Math.random() - 0.5) * 6; pf.img.setPosition(c.x, c.y); break; }
        }
      }
      for (i = 0; i < S.puffs.length; i++) {
        var P = S.puffs[i]; if (P.t < 0) continue;
        P.t += dt; var u = P.t / 3600;
        if (u >= 1) { P.t = -1; P.img.setAlpha(0); continue; }
        P.img.setPosition(P.s.x + P.dx + u * 26 + Math.sin(u * 6 + i) * 4, P.s.y - u * 70).setDisplaySize(12 + u * 34, 12 + u * 34).setAlpha((1 - u) * 0.55 * (1 - 0.5 * n));
      }
      // ducks paddle along the moat, turning at the ends
      for (i = 0; i < S.ducks.length; i++) {
        var dk = S.ducks[i], lead = S.ducks[0];
        if (i === 0) { dk.u += dk.dir * dt * dk.sp; if (dk.u > 26) { dk.u = 26; dk.dir = -1; } if (dk.u < 5.5) { dk.u = 5.5; dk.dir = 1; } }
        else { dk.dir = lead.dir; dk.u = lead.u - lead.dir * i * 0.55; }
        var bq = Math.abs(dk.u - L.bridge.a) < 0.75 ? 2.35 : 1.55 + 0.12 * Math.sin(dk.u * 2 + i), dp = iso(dk.u, bq);
        dk.img.setPosition(dp.x, dp.y + 4 + Math.round(Math.sin(time * 0.004 + i)) ).setDepth(depth(dk.u, bq) + 1).setFlipX(dk.dir < 0).setFrame(Math.floor(time / 400 + i) % 6 === 0 ? 'f1' : (i ? 'f0' : 'f1'));
      }
      if (GW.Home) safe('home', function () { GW.Home.tick(time, dt); });
      if (North.life && North.life.update) North.life.update(time, dt);
    });
  };

  North._debug = function () { return { objs: S.objs.length, zones: S.zones.length, lights: S.lights.length, glows: S.glows.length, ms: S.buildMs, active: S.active, ready: S.ready, bridge: S.bridgeK, snow: S.snow.length }; };
  North._art = { wall: function () { IA = GW.IslandArt; return artWall(); } };
})();
