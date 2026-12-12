/* Griffinwood Village - js/island.js  (v12; v15 adds the Hollow Ring gate)  Brinehaven Isle
 * A second small map, drawn far off to the side of the village in the same Phaser scene (world x offset +6000).
 * Plain browser script; attaches GW.Island. Needs js/world-art.js (GW.WorldArt) and js/island-art.js (GW.IslandArt) loaded first;
 * uses GW.World (daylight grade, egg glints) and GW.Interior ('tavern'), GW.Ferry (sailBack), GW.Audio when they exist. Fails soft.
 *
 * Shared API (the LIFE and FERRY agents code against this; it is stable):
 *   GW.Island.world   (available as soon as the script loads, before install)
 *     { cols, rows, iso(gx,gy)->{x,y} (with the isle offset), depth(gx,gy), blocked:Set<'gx,gy'>, spots:{id:{gx,gy,facing}},
 *       bounds:{x,y,w,h}, center:{x,y}, offset:{x,y}, land(gx,gy)->bool, ferryBerth:{gx,gy} (open water beyond the pier end),
 *       cellAt(x,y)->{gx,gy} (world px to grid), blockedRect hints in world.props }
 *   GW.Island.install(scene, opts)   opts: { getTime, onEgg(id), onInfo(info), onSight(id), eggs:[{id,label,found?}], isFound(id) }
 *   GW.Island.update(time, delta)    call every frame; cheap when the isle is not active
 *   GW.Island.enter(o) / leave(o)    camera jump + fade (o.fade=false to skip the fade; if the screen is already black from a
 *                                    crossing, enter() just swaps and fades in). leave() returns the camera to the village south pier.
 *   GW.Island.active(), GW.Island.ready()
 *   GW.Island.on(fn)                 fn('enter'|'leave') for the other modules (life, ferry)
 *   GW.Island.markFound(id)          dims an isle egg glint (also called from the isle itself after a click)
 *   GW.Island.eggSprites             { id: star sprite }
 *   GW.Island.nightK()               current 0..1 night factor (the isle reads getTime() itself for its lamps, windows, runes and beam)
 *   GW.Island.say(gx, gy, text)      floating line at a cell (used by the isle for details; life may reuse it)
 *   v15: the Hollow Ring gate. By night (runes awake) the sealed door takes a spoken word (multiple-choice picker); the right word opens it
 *     onto a placeholder portal. GW.Gate.has() / open() / clear() / lit(); state in localStorage 'griffinwood-gate-v1'. The lead's
 *     "Reset Easter eggs" must call GW.Gate.clear(). New egg: gate-portal-swirl (isle egg, only findable once the portal is open).
 * Spots (walkable unless noted): ferry-landing, dock-end, lighthouse-door, tavern-door, tavern-sign, net-rack, fish-rack, bench-1, bench-2,
 *   lamp-1..3, ruin-gate (BLOCKED, the sealed door), ruin-gate-front, ruin-circle, ruin-altar, shore-1..3, rock-seal (BLOCKED water cell with a rock),
 *   firefly-ruin, cottage-1..3-door, boat-shed-door, ruin-sign, dock-bucket, arrival.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var COLS = 28, ROWS = 20, OX = 6000, OY = 0;
  var Island = (GW.Island = GW.Island || {});
  var IA = null, A = null;

  function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
  function depth(gx, gy) { return (gx + gy) * 10; }

  // ---------- noise ----------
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

  // ---------- the layout (cell coordinates) ----------
  var BLOBS = [[12.6, 10.8, 10.6, 7.8], [20.8, 4.0, 3.7, 3.4], [5.0, 10.6, 4.6, 5.0], [19.6, 14.6, 5.0, 4.2]];
  var COVE = { x: 12.6, y: 19.6, rx: 3.0, ry: 2.4 };
  // signed distance-ish field in cells: < 0 land, > 0 water
  function field(u, v) {
    var d = 9, i;
    for (i = 0; i < BLOBS.length; i++) { var b = BLOBS[i]; d = Math.min(d, Math.hypot((u - b[0]) / b[2], (v - b[1]) / b[3])); }
    var dc = Math.hypot((u - COVE.x) / COVE.rx, (v - COVE.y) / COVE.ry);
    d = Math.max(d, 1.9 - dc * 0.9);
    var n = (fbm(u * 0.55 + 7, v * 0.55) - 0.5) * 0.34 + (fbm(u * 1.7, v * 1.7 + 3) - 0.5) * 0.1;
    var pen = Math.max(0, 1.6 - u) * 0.5 + Math.max(0, 1.4 - v) * 0.5 + Math.max(0, u - 23.6) * 0.5 + Math.max(0, v - 17.8) * 0.5;
    return (d + n + pen - 1) * 4.6;
  }
  Island.field = field;

  var L = {
    ruin: { x: 6.5, y: 10.5, r: 2.55 },
    gate: { gx: 3.55, gy: 10.5 },                                  // wall plane a = gx (faces +gx)
    altar: { x: 6.5, y: 10.5 },
    tavern: { x0: 14, y0: 8, nx: 4, ny: 3 },
    lighthouse: { x: 20.5, y: 2.5 },
    cottages: [{ x0: 8, y0: 6, nx: 3, ny: 2 }, { x0: 12, y0: 12, nx: 3, ny: 2 }],
    shed: { x0: 11, y0: 15, nx: 3, ny: 2 },
    pier: { x0: 22, y0: 12, nx: 5, ny: 2 },
    plaza: { x: 19.5, y: 12.8, rx: 2.9, ry: 2.5 },
    netRack: { x0: 11, y0: 10, n: 3 },
    fishRack: { x0: 19, y0: 15, n: 3 },
    paths: [
      [[22.6, 12.6], [19.5, 12.8], [17.4, 12.4]],
      [[19.5, 12.8], [18.6, 10.2], [18.2, 9]],
      [[17.4, 12.4], [15.4, 12.2], [11.4, 11.6], [8.9, 10.5]],
      [[11.4, 11.6], [9.8, 9.4], [9, 8.2]],
      [[18.6, 8.6], [19.4, 6.2], [20.4, 4.6]],
      [[15.4, 12.2], [14.4, 14.6], [12.8, 16.4], [12.2, 17.2]],
      [[16.4, 12.4], [17.4, 14.2], [17.4, 15.2]],
      [[19.6, 14.6], [19.5, 12.8]],
      [[8.9, 10.5], [4.6, 10.5]]
    ]
  };
  Island.layout = L;

  // ---------- planning (pure: no DOM; used by the Node tests) ----------
  var PLAN = null;
  function plan() {
    if (PLAN) return PLAN;
    var blocked = {}, spots = {}, land = {}, x, y, i;
    function key(a, b) { return a + ',' + b; }
    function inb(a, b) { return a >= 0 && b >= 0 && a < COLS && b < ROWS; }
    function isLand(a, b) { return inb(a, b) && field(a, b) < 0; }
    function block(a, b) { a = Math.round(a); b = Math.round(b); if (inb(a, b)) blocked[key(a, b)] = true; }
    function unblock(a, b) { delete blocked[key(a, b)]; }
    function rectBlock(x0, y0, nx, ny) { for (var b = y0; b < y0 + ny; b++) for (var a = x0; a < x0 + nx; a++) block(a, b); }
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) { if (field(x, y) < 0) land[key(x, y)] = true; else block(x, y); }
    rectBlock(L.tavern.x0, L.tavern.y0, L.tavern.nx, L.tavern.ny);
    L.cottages.forEach(function (c) { rectBlock(c.x0, c.y0, c.nx, c.ny); });
    rectBlock(L.shed.x0, L.shed.y0, L.shed.nx, L.shed.ny);
    rectBlock(20, 2, 2, 2);                                          // lighthouse
    // netRack, fishRack: thin, walk-around props: block their cells
    for (i = 0; i < L.netRack.n; i++) block(L.netRack.x0 + i, L.netRack.y0);
    for (i = 0; i < L.fishRack.n; i++) block(L.fishRack.x0 + i, L.fishRack.y0);
    // pier: walkable water cells
    for (y = L.pier.y0; y < L.pier.y0 + L.pier.ny; y++) for (x = L.pier.x0; x < L.pier.x0 + L.pier.nx; x++) unblock(x, y);
    // ruin: altar (2x2), gate wall (x=3, y 8..12 -> block y 9..12 and the door), standing stones, pillars
    rectBlock(6, 10, 2, 2);
    for (y = 8; y <= 12; y++) block(3, y);
    var stones = ruinStones();
    stones.forEach(function (s) { block(s.gx, s.gy); });
    [[4, 8], [4, 13]].forEach(function (p) { block(p[0], p[1]); });             // broken pillars
    // lamps (posts), signs, barrels, crates, buoys etc.
    var props = propList();
    props.forEach(function (p) { if (p.block) block(p.gx, p.gy); });
    function free(a, b) { return inb(a, b) && !blocked[key(a, b)]; }
    function near(a, b) {
      a = Math.round(a); b = Math.round(b);
      for (var r = 0; r <= 14; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (free(a + dx, b + dy)) return { gx: a + dx, gy: b + dy };
      }
      return { gx: a, gy: b };
    }
    function facingTo(dx, dy) {
      var sx = (dx - dy) * 32, sy = (dx + dy) * 16;
      if (Math.abs(sx) >= Math.abs(sy)) return sx >= 0 ? 'right' : 'left';
      return sy >= 0 ? 'down' : 'up';
    }
    function spot(name, c, target, facing) {
      var p = free(Math.round(c.gx), Math.round(c.gy)) ? { gx: Math.round(c.gx), gy: Math.round(c.gy) } : near(c.gx, c.gy);
      spots[name] = { gx: p.gx, gy: p.gy, facing: facing || facingTo(target.gx - p.gx, target.gy - p.gy) };
    }
    function fixed(name, c, facing) { spots[name] = { gx: c.gx, gy: c.gy, facing: facing || 'down' }; }
    var T = L.tavern;
    spot('tavern-door', { gx: T.x0 + T.nx, gy: T.y0 + 1 }, { gx: T.x0 + T.nx - 1, gy: T.y0 + 1 }, 'left');
    spot('tavern-sign', { gx: T.x0 + T.nx, gy: T.y0 + T.ny }, { gx: T.x0 + T.nx - 1, gy: T.y0 + T.ny - 1 }, 'up');
    spot('lighthouse-door', { gx: 21, gy: 4 }, { gx: 21, gy: 3 }, 'up');
    spot('net-rack', { gx: L.netRack.x0 + 1, gy: L.netRack.y0 + 1 }, { gx: L.netRack.x0 + 1, gy: L.netRack.y0 }, 'up');
    spot('fish-rack', { gx: L.fishRack.x0 + 1, gy: L.fishRack.y0 + 1 }, { gx: L.fishRack.x0 + 1, gy: L.fishRack.y0 }, 'up');
    fixed('bench-1', { gx: 20, gy: 10 }, 'right'); fixed('bench-2', { gx: 22, gy: 10 }, 'right');
    props.filter(function (p) { return p.k === 'lamp'; }).forEach(function (p, j) { spot('lamp-' + (j + 1), { gx: p.gx + 1, gy: p.gy }, p); });
    fixed('ferry-landing', { gx: 25, gy: 12 }, 'right'); fixed('dock-end', { gx: 26, gy: 13 }, 'right');
    spot('dock-bucket', { gx: 24, gy: 13 }, { gx: 24, gy: 14 }, 'down');
    spot('ruin-gate-front', { gx: 4, gy: 10 }, { gx: 3, gy: 10 }, 'left');
    fixed('ruin-gate', { gx: 3, gy: 10 }, 'right'); fixed('ruin-circle', { gx: 8, gy: 10 }, 'left'); spot('ruin-altar', { gx: 6, gy: 12 }, { gx: 6.5, gy: 10.5 }, 'up');
    fixed('rock-seal', { gx: 5, gy: 16 }, 'down');
    spot('firefly-ruin', { gx: 5, gy: 12 }, L.ruin);
    spot('shore-1', { gx: 6, gy: 16 }, { gx: 5, gy: 17 }, 'down');
    spot('shore-2', { gx: 12, gy: 17 }, { gx: 12, gy: 18 }, 'down');
    spot('shore-3', { gx: 22, gy: 15 }, { gx: 23, gy: 15 }, 'right');
    spot('cottage-1-door', { gx: 9, gy: 8 }, { gx: 9, gy: 7 }, 'up');
    spot('cottage-2-door', { gx: 15, gy: 12 }, { gx: 14, gy: 12 }, 'left');
    spot('boat-shed-door', { gx: 12, gy: 17 }, { gx: 12, gy: 16 }, 'up');
    spot('ruin-sign', { gx: 9, gy: 13 }, { gx: 9, gy: 12 }, 'up');
    spots.arrival = { gx: spots['ferry-landing'].gx, gy: spots['ferry-landing'].gy, facing: 'left' };
    var bounds = { x: OX - 1000, y: -340, w: 2200, h: 1400 };
    PLAN = { blocked: blocked, spots: spots, land: land, stones: stones, props: props, bounds: bounds };
    return PLAN;
  }

  // standing stones of the Hollow Ring (nine, one gap toward the gate)
  function ruinStones() {
    var out = [], n = 9, R0 = L.ruin, i;
    for (i = 0; i < n; i++) {
      var ang = Math.PI + (i + 1) * (2 * Math.PI / (n + 1)) + 0.1;          // the gap is toward the gate (angle pi)
      var gx = R0.x + Math.cos(ang) * R0.r, gy = R0.y + Math.sin(ang) * R0.r;
      out.push({ i: i, x: gx, y: gy, gx: Math.round(gx), gy: Math.round(gy), h: 24 + (h2(i, 3) * 9) | 0, lean: (h2(i, 9) - 0.5) * 0.18, hum: false, broken: (i === 2 || i === 6) ? (i === 2 ? 1 : -1) : 0 });
    }
    out[7].hum = true; out[7].h = 30; out[7].broken = 0;
    return out;
  }
  // loose props (cells are logic cells). block: occupies its cell. k selects the art in buildProps().
  function propList() {
    return [
      { k: 'lamp', gx: 20, gy: 12, block: true }, { k: 'lamp', gx: 23, gy: 11, block: true }, { k: 'lamp', gx: 20, gy: 5, block: true },
      { k: 'barrel', gx: 18, gy: 8, block: true, say: 'barrel' }, { k: 'barrel', gx: 19, gy: 8, block: true, say: 'barrel' }, { k: 'crates', gx: 13, gy: 10, block: true, say: 'crates' },
      { k: 'barrel', gx: 22, gy: 14, block: true, say: 'barrel' }, { k: 'crate', gx: 23, gy: 14, block: false, say: 'crates' },
      { k: 'pots', gx: 21, gy: 17, block: false, say: 'pots' },
      { k: 'ferrysign', gx: 26, gy: 12, block: true },
      { k: 'rocksign', gx: 9, gy: 12, block: false },
      { k: 'sacks', gx: 12, gy: 9, block: true, say: 'sacks' },
      { k: 'well', gx: 21, gy: 13, block: true, say: 'well' },
      { k: 'tree', t: 'linden', gx: 12, gy: 7, block: true }, { k: 'tree', t: 'blossom', gx: 15, gy: 6, block: true }, { k: 'tree', t: 'violet', gx: 22, gy: 9, block: true },
      { k: 'cone', gx: 11, gy: 5, block: true }, { k: 'cone', gx: 13, gy: 5, block: true }, { k: 'cone', gx: 17, gy: 6, block: true },
      { k: 'cone', gx: 5, gy: 5, block: true }, { k: 'cone', gx: 3, gy: 6, block: true }, { k: 'cone', gx: 22, gy: 7, block: true }, { k: 'cone', gx: 20, gy: 15, block: false }, { k: 'cone', gx: 18, gy: 16, block: true },
      { k: 'bush', t: 'green', gx: 13, gy: 8, block: true }, { k: 'bush', t: 'hydrangea', gx: 7, gy: 7, block: true },
      { k: 'bush', t: 'lime', gx: 17, gy: 13, block: true }, { k: 'bush', t: 'hydrangea', gx: 14, gy: 16, block: true }, { k: 'bush', t: 'green', gx: 22, gy: 12, block: true },
      { k: 'bush', t: 'dark', gx: 16, gy: 13, block: true }, { k: 'bush', t: 'rose', gx: 8, gy: 5, block: true },
      { k: 'bush', t: 'green', gx: 10, gy: 11, block: true }, { k: 'bush', t: 'hydrangea', gx: 9, gy: 14, block: true }, { k: 'bush', t: 'rose', gx: 11, gy: 9, block: true },
      { k: 'boat', gx: 14, gy: 16, block: true, say: 'boat' }, { k: 'boatup', gx: 19, gy: 17, block: true, say: 'boatup' },
      { k: 'rocks', gx: 22, gy: 3, block: true }, { k: 'rocks', gx: 19, gy: 4, block: true }, { k: 'rocks', gx: 22, gy: 5, block: true },
      { k: 'rocks', gx: 3, gy: 14, block: true }, { k: 'rocks', gx: 3, gy: 7, block: true }, { k: 'rocks', gx: 7, gy: 17, block: true }
    ];
  }

  // ---------- public world ----------
  var world = {
    cols: COLS, rows: ROWS, iso: iso, depth: depth, offset: { x: OX, y: OY },
    bounds: { x: OX - 1000, y: -340, w: 2200, h: 1400 },
    center: iso(14, 10.5),
    blocked: new Set(), spots: {}, props: [],
    ferryBerth: { gx: 28.3, gy: 12.5 },
    land: function (gx, gy) { return field(gx, gy) < 0; },
    cellAt: function (x, y) { var X = x - OX, Y = y - OY, gx = Y / 32 + X / 64, gy = Y / 32 - X / 64; return { gx: Math.round(gx), gy: Math.round(gy) }; }
  };
  (function () {
    var P = plan();
    world.blocked = new Set(Object.keys(P.blocked));
    world.spots = P.spots;
    world.bounds = P.bounds;
  })();
  Island.world = world;
  Island.eggSprites = {};
  var S = { active: false, ready: false, listeners: [], scene: null, opts: {}, night: 0, dusk: 0, tiles: null };
  Island.active = function () { return !!S.active; };
  Island.ready = function () { return !!S.ready; };
  Island.on = function (fn) { if (typeof fn === 'function' && S.listeners.indexOf(fn) < 0) S.listeners.push(fn); };
  function fire(ev) { S.listeners.slice().forEach(function (f) { try { f(ev); } catch (e) { warn('listener', e && e.message); } }); }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Island]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); return null; } }
  Island.nightK = function () { return S.night; };
  Island._plan = plan;
  Island._state = function () { return S; };

  // =====================================================================================================
  // v15: the ruin gate (state). The sealed door in the Hollow Ring wall (cell 3,10) takes a spoken word at night.
  // =====================================================================================================
  var GATE_KEY = 'griffinwood-gate-v1', GATE_CELL = '3,10', GATE_WORD = 'gloaming', GATE_NIGHT = 0.5;
  var GATE_WORDS = [
    ['gloaming', ''],
    ['melon', 'You said "melon." The door considers it politely. Nothing happens.'],
    ['please', 'Very polite. The door appreciates manners, but not enough to move.'],
    ['sesame', 'A classic. The door has heard it before. It rolls its runes at you.'],
    ['moonlight', 'The runes flicker, as if you were close. You were not that close.']
  ];
  function gateRead() { try { var v = root.localStorage && root.localStorage.getItem(GATE_KEY); return !!(v && JSON.parse(v).open); } catch (e) { return false; } }
  function gateWrite(on) {
    try { if (!root.localStorage) return; if (on) root.localStorage.setItem(GATE_KEY, JSON.stringify({ open: true })); else root.localStorage.removeItem(GATE_KEY); } catch (e) { /* storage is optional */ }
  }
  function gateCell(open) {                                       // the doorway cell is blocked (a wall) until the door is open
    var P = plan();
    if (open) { delete P.blocked[GATE_CELL]; world.blocked.delete(GATE_CELL); } else { P.blocked[GATE_CELL] = true; world.blocked.add(GATE_CELL); }
  }
  var Gate = (GW.Gate = GW.Gate || {});
  Gate.has = function () { return gateRead(); };
  Gate.open = function () { if (gateRead()) return false; gateWrite(true); gateCell(true); S.gateOpen = true; if (S.ready) gateVisual(true); return true; };
  Gate.clear = function () { var was = gateRead() || !!S.gateOpen; gateWrite(false); gateCell(false); S.gateOpen = false; if (S.ready) gateVisual(false); return was; };
  Gate.lit = function () { dayState(); return S.night >= GATE_NIGHT; };
  Gate._pick = function (word) { return gatePick(word); };
  Gate._words = function () { return GATE_WORDS.map(function (w) { return w[0]; }); };
  if (gateRead()) { gateCell(true); S.gateOpen = true; }          // already open from an earlier visit: the doorway is walkable from the start

  // =====================================================================================================
  // part 2: art, lights, interaction, camera
  // =====================================================================================================
  var DEPTH = { ground: -1100, waterfx: -1050, decal: -880, shadow: -450, drift: 500000, egg: 800000, grade: 900000, win: 900050, pool: 900100, bloom: 900200, beam: 900160, vignette: 900300, tag: 950015 };
  var GR = [0x2c7a3b, 0x3c9342, 0x52aa49, 0x70c055, 0x98d568];
  var SAND = [0xb89f72, 0xcdb584, 0xdcc696, 0xe9d8a9, 0xf5e9c0];
  var GRAVEL = [0xa58b68, 0xb9a07a, 0xc9b38c, 0xd8c4a0, 0xe6d6b4];
  var WAT = [0x25507f, 0x316898, 0x3a7fae, 0x45a0b6, 0x5bb8bc, 0x7acdc6, 0xa2dfd0];
  var CLIFF = [0x3e3a4c, 0x544f62, 0x6e687c, 0x8a8497, 0xa6a0b0];
  var COB = { t: [0xb5a596, 0xc6b8a6, 0xa39382, 0xd2c6b3], hi: 0xe2d8c6, lo: 0x8c7d6e, gr: 0x6f6458 };
  var RUINF = [0x4a5a54, 0x65766d, 0x819286, 0x9fb0a0, 0xbccbb8];
  var MOSSC = [0x2a5c33, 0x3a7a41, 0x56a04e, 0x7cc45c];
  function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function pickc(arr, i) { return arr[clamp(Math.round(i), 0, arr.length - 1)]; }
  function bay(x, y) { return [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][((y & 3) << 2) | (x & 3)] / 16; }

  function rocky(u, v) {
    var a = sstep(5.4, 1.8, Math.hypot(u - 20.8, v - 3.8)), c = sstep(5.0, 1.6, Math.hypot(u - 2.8, v - 10.6)) * 0.9;
    return Math.max(a, c) + (fbm(u * 0.9 + 5, v * 0.9) - 0.5) * 0.5;
  }
  function bankH(u, v) {
    var r = rocky(u, v);
    if (r < 0.34) return 0;
    if (r < 0.46) return 2;
    return clamp(Math.round(3 + (r - 0.46) * 15 + (fbm(u * 3, v * 3) - 0.5) * 3), 3, 11);
  }
  // the carved rune ring on the ruin floor: returns 0 / 1 (ring or glyph) for offsets (du,dv) from the circle centre
  function runeAt(du, dv) {
    var r = Math.hypot(du, dv), IAa = IA;
    if (r > 2.45 || r < 1.4) return 0;
    if (Math.abs(r - 1.55) < 0.04 || Math.abs(r - 2.34) < 0.03) return 1;
    if (r > 1.74 && r < 2.2) {
      var ang = (Math.atan2(dv, du) / 6.2832 + 1) % 1, n = 14, a = ang * n, k = Math.floor(a), f = a - k;
      var gx = Math.floor(f * 8) - 1, gy = Math.floor((2.2 - r) / 0.46 * 7);
      if (gx >= 0 && gx < 5 && gy >= 0 && gy < 7 && IAa.glyphAt(k * 5 + 2, gx, gy)) return 1;
    }
    return 0;
  }
  Island._runeAt = runeAt;

  // path distance
  var SEGS = null;
  function pathDist(u, v) {
    if (!SEGS) {
      SEGS = [];
      L.paths.forEach(function (pl) { for (var i = 0; i + 1 < pl.length; i++) SEGS.push([pl[i][0], pl[i][1], pl[i + 1][0], pl[i + 1][1]]); });
    }
    var best = 9;
    for (var i = 0; i < SEGS.length; i++) {
      var s = SEGS[i], dx = s[2] - s[0], dy = s[3] - s[1], l2 = dx * dx + dy * dy;
      var t = clamp(((u - s[0]) * dx + (v - s[1]) * dy) / l2, 0, 1), d = Math.hypot(u - (s[0] + dx * t), v - (s[1] + dy * t));
      if (d < best) best = d;
    }
    return best;
  }
  function rectD(r, u, v) {                                                     // signed distance to a cell rectangle x0..x1,y0..y1 (cell indices)
    var dx = Math.max(r.x0 - 0.5 - u, u - r.x1 - 0.5), dy = Math.max(r.y0 - 0.5 - v, v - r.y1 - 0.5);
    return (dx < 0 && dy < 0) ? Math.max(dx, dy) : Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  }
  var PADS = null;
  function buildPads() {
    var T = L.tavern;
    PADS = [{ r: { x0: T.x0, y0: T.y0, x1: T.x0 + T.nx - 1, y1: T.y0 + T.ny - 1 }, m: 0.7, k: 'cob' }];
    L.cottages.forEach(function (c) { PADS.push({ r: { x0: c.x0, y0: c.y0, x1: c.x0 + c.nx - 1, y1: c.y0 + c.ny - 1 }, m: 0.35, k: 'dirt' }); });
    PADS.push({ r: { x0: L.shed.x0, y0: L.shed.y0, x1: L.shed.x0 + L.shed.nx - 1, y1: L.shed.y0 + L.shed.ny - 1 }, m: 0.6, k: 'dirt' });
    PADS.push({ r: { x0: 20, y0: 2, x1: 21, y1: 3 }, m: 0.9, k: 'cob' });
  }
  function cobCell(u, v, S) {
    var x = u / S, y = v / S, xi = Math.floor(x), yi = Math.floor(y), f1 = 9, f2 = 9, id = 0, sg = 0;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var cx = xi + i + 0.2 + 0.6 * h2(xi + i, yi + j), cy = yi + j + 0.2 + 0.6 * h2(xi + i + 57, yi + j + 13);
      var dx = x - cx, dy = y - cy, d = dx * dx + dy * dy;
      if (d < f1) { f2 = f1; f1 = d; id = h2(xi + i + 5, yi + j + 9); sg = dx + dy; } else if (d < f2) f2 = d;
    }
    return [Math.sqrt(f2) - Math.sqrt(f1), id, sg];
  }

  // ---------- ground texture (land, beach, shallows, deep water, cliffs, ruin floor) ----------
  var GROUND = null;
  function paintGround() {
    if (GROUND) return GROUND;
    if (!PADS) buildPads();
    var b = plan().bounds, TW = b.w / 2, TH = b.h / 2, o = IA.cnv(TW, TH), id = o.g.createImageData(TW, TH), d = id.data;
    var mat = new Uint8Array(TW * TH), fa = new Float32Array(TW * TH).fill(99);
    var X0 = (b.x - OX) / 2, Y0 = (b.y - OY) / 2, R0 = L.ruin, px, py, col, M, k;
    // M: 1 grass, 2 sand, 3 gravel, 4 deep water, 5 cliff, 6 cobbles, 7 ruin floor, 8 shallow water, 9 rock top
    function land(u, v) { return field(u, v) < 0; }
    for (py = 0; py < TH; py++) for (px = 0; px < TW; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, f = field(u, v);
      col = -1; M = 0;
      if (f < 0) {
        var hp = h2(px, py), rk = rocky(u, v), dr = Math.hypot(u - R0.x, v - R0.y);
        var sandEdge = -(0.95 + (fbm(u * 1.3 + 4, v * 1.3) - 0.5) * 1.0);
        var pd = pathDist(u, v) + (fbm(u * 2.6, v * 2.6 + 5) - 0.5) * 0.3 + (fbm(u * 0.8 + 3, v * 0.8) - 0.5) * 0.3;
        var plq = Math.hypot((u - L.plaza.x) / L.plaza.rx, (v - L.plaza.y) / L.plaza.ry) + (fbm(u * 1.6 + 9, v * 1.6) - 0.5) * 0.22;
        var pad = null, pk, pi;
        for (pi = 0; pi < PADS.length; pi++) { var q = rectD(PADS[pi].r, u, v) + (fbm(u * 3, v * 3) - 0.5) * 0.18; if (q < PADS[pi].m) { pad = PADS[pi]; break; } }
        if (dr < 2.95 + (fbm(u * 1.8, v * 1.8 + 2) - 0.5) * 0.3) {                                // the Hollow Ring floor: cracked mossy flagstones
          M = 7;
          var cc = cobCell(u + 5, v + 3, 0.55), mo = fbm(u * 2.1 + 3, v * 2.1) + (dr > 2.35 ? 0.22 : 0) + (dr < 1.1 ? -0.1 : 0);
          if (runeAt(u - R0.x, v - R0.y)) col = 0x2e3c3a;
          else if (cc[0] < 0.1) col = mo > 0.55 ? MOSSC[(hp * 2) | 0] : 0x303a36;
          else if (mo > 0.7) col = MOSSC[1 + ((hp * 3) | 0) % 3];
          else col = pickc(RUINF, 1.5 + cc[1] * 2.2 + (cc[2] < -0.1 ? 0.9 : cc[2] > 0.14 ? -0.9 : 0) + (hp - 0.5) * 0.6);
        } else if (f > sandEdge || (pad === null && f > -1.3 && rk < 0.4 && fbm(u * 2.2, v * 2.2) > 0.78)) {   // beach
          M = 2;
          var wet = f > -0.28 ? 1 : 0, sg = (fbm(u * 3.4 + 1, v * 1.2) - 0.5);
          col = pickc(SAND, 2.2 + sg * 3.2 + (hp - 0.5) * 0.8 - wet * 1.5 - (f > -0.1 ? 0.7 : 0));
          if (pd < 0.5 && f < -0.4) { M = 3; col = pickc(GRAVEL, 2 + (hp - 0.5) * 1.8); }
        } else if (plq < 1.0) {                                                              // harbour square cobbles
          M = 6;
          var cb = cobCell(u, v, 0.38);
          if (plq > 0.86) { col = (cb[1] > 0.45 && cb[0] > 0.12) ? COB.t[(cb[1] * 4) | 0] : GR[(hp * 2) | 0]; if (cb[0] < 0.12) col = COB.gr; }
          else if (cb[0] < 0.13) col = COB.gr; else if (cb[2] < -0.22) col = COB.hi; else if (cb[2] > 0.26) col = COB.lo; else col = COB.t[(cb[1] * COB.t.length) | 0];
        } else if (pad !== null) {
          if (pad.k === 'cob') { M = 6; var c3 = cobCell(u + 2, v, 0.4); col = c3[0] < 0.13 ? COB.gr : c3[2] < -0.22 ? COB.hi : c3[2] > 0.26 ? COB.lo : COB.t[(c3[1] * COB.t.length) | 0]; }
          else { M = 3; col = pickc(GRAVEL, 1.2 + (hp - 0.5) * 1.6 + (fbm(u * 5, v * 5) - 0.5) * 1.4); }
        } else if (pd < 0.5) {                                                               // gravel lanes
          M = 3;
          var pc = cobCell(u, v, 0.3);
          col = pd > 0.4 ? pickc(GRAVEL, 0.8 + (hp - 0.5) * 1.5) : (pc[0] < 0.12 ? GRAVEL[1] : pickc(GRAVEL, 2.2 + (pc[1] - 0.5) * 2 + (pc[2] < -0.1 ? 0.8 : pc[2] > 0.14 ? -0.7 : 0)));
        } else if (rk > 0.58 && f > -2.6) {                                                  // rocky ground near cliffs
          M = 9;
          var rn = fbm(u * 3.1 + 2, v * 3.1) + (hp - 0.5) * 0.3 + (1 - rk) * 0.5;
          col = rn > 0.92 ? GR[1 + ((hp * 2) | 0)] : pickc(CLIFF, 2.4 + (rn - 0.5) * 3.2 + (u - v) * 0.02);
        } else {                                                                             // grass
          M = 1;
          var gf = fbm(u * 0.35 + 3, v * 0.35) * 0.62 + fbm(u * 1.4 + 9, v * 1.4) * 0.38 + (bay(px, py) - 0.5) * 0.09;
          var gi = gf < 0.36 ? 1 : gf < 0.6 ? 2 : 3;
          if (f > -2.0) gi -= (f > -1.5 ? 0 : 0);
          var hb = h2(px, py >> 1);
          if (hb < 0.07) gi++; else if (hb < 0.15) gi--;
          if (pd < 0.7 || (pad && pad.k)) gi--;
          col = GR[clamp(gi, 0, 4)];
        }
      } else {
        fa[py * TW + px] = f;
        var t = 0, uu = u, vv = v, bk = 0;
        if (f < 1.6) {
          for (k = 1; k <= 12; k++) {
            if (field(u - k / 16, v - k / 16) < 0) { uu = u - k / 16; vv = v - k / 16; bk = bankH(uu, vv); if (bk >= k) t = k; break; }
          }
        }
        if (t) {                                                                              // cliff face
          M = 5;
          var gnx = field(uu + 0.12, vv) - field(uu - 0.12, vv), gny = field(uu, vv + 0.12) - field(uu, vv - 0.12), lit = gny > gnx;
          var hq = h2(px, py), tt = bk - t, si = Math.floor(tt / 3), tone = lit ? 2.6 : 1.3;
          tone += (h2(si, Math.floor((u + v) * 5)) - 0.5) * 0.9 + (tt % 3 === 0 ? -0.8 : 0.1) + (hq - 0.5) * 0.5;
          if (t >= bk - 1) tone += 1;
          if (t <= 2) tone -= 0.9;
          col = pickc(CLIFF, tone);
          var iv = fbm(u * 2.4 + 5, v * 0.9 + (lit ? 0 : 9));
          if (iv > 0.62 && t > bk - 3 - (iv - 0.62) * 24 && tt < 4 + (iv - 0.62) * 40) col = MOSSC[(hq * 3) | 0];
          if (t <= 1) col = mixc(col, 0x2f5a6a, 0.45);
        } else {
          M = f < 2.3 ? 8 : 4;
          var wn = fbm(px * 0.035 + 3, py * 0.14) * 0.7 + fbm(px * 0.1, py * 0.33 + 7) * 0.3;
          var dT = sstep(0.0, 3.2, f), band = wn * 0.55 + (1 - dT) * 0.62 + (bay(px, py) - 0.5) * 0.08 - Math.min(1, f / 10) * 0.12 + 0.04;
          if (f < 2.4 && fbm(px * 0.12 + 40, py * 0.55) > 0.64) band += 0.06;                     // sand ripples under the shallows
          col = WAT[clamp(Math.floor(band * 7.2), 0, 6)];
          if (f < 0.12) col = 0x9fe0d6;
        }
      }
      if (col < 0) continue;
      k = (py * TW + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255;
      mat[py * TW + px] = M;
    }
    o.g.putImageData(id, 0, 0);
    decorateGround(o, mat, TW, TH, X0, Y0);
    GROUND = { c: o.c, mat: mat, fa: fa, w: TW, h: TH, X0: X0, Y0: Y0 };
    return GROUND;
  }
  function decorateGround(o, mat, w, h, X0, Y0) {
    var g = o.g, r = IA.rng(777), i, x, y, k;
    function m(xx, yy) { return (xx < 0 || yy < 0 || xx >= w || yy >= h) ? 0 : mat[(yy | 0) * w + (xx | 0)]; }
    for (i = 0; i < 36000; i++) {                                    // tufts on grass
      x = (r() * w) | 0; y = (r() * h) | 0;
      if (m(x, y) !== 1 || m(x, y + 2) !== 1 || m(x - 2, y) !== 1) continue;
      k = r();
      if (k < 0.5) { IA.P(g, x, y, GR[0]); IA.P(g, x - 1, y - 1, GR[4]); IA.P(g, x + 1, y - 1, GR[3]); IA.P(g, x, y - 2, GR[4]); }
      else if (k < 0.8) { IA.R(g, x - 2, y, 5, 1, GR[0]); IA.P(g, x - 2, y - 1, GR[3]); IA.P(g, x, y - 1, GR[4]); IA.P(g, x, y - 2, GR[4]); IA.P(g, x + 2, y - 1, GR[3]); }
      else { IA.R(g, x, y, 2, 1, GR[0]); IA.R(g, x + 2, y + 1, 2, 1, GR[0]); IA.P(g, x + 1, y - 1, GR[0]); IA.P(g, x, y - 1, GR[2]); }
    }
    var FL = [0xffffff, 0xffe27a, 0xf6adc8, 0xb694ee, 0x7f9cf0, 0xf08a3c];
    for (i = 0; i < 360; i++) {                                      // wildflower drifts
      x = (r() * w) | 0; y = (r() * h) | 0;
      if (m(x, y) !== 1 || fbm(x * 0.02 + 30, y * 0.04) < 0.56) continue;
      var c0 = FL[(r() * FL.length) | 0];
      for (k = 0; k < 4; k++) {
        var fx = x + ((r() - 0.5) * 16 | 0), fy = y + ((r() - 0.5) * 9 | 0);
        if (m(fx, fy) !== 1) continue;
        IA.P(g, fx, fy + 1, GR[0]); IA.R(g, fx, fy, 2, 1, c0); IA.P(g, fx, fy - 1, IA.mix(c0, 0xffffff, 0.4));
      }
    }
    for (i = 0; i < 4200; i++) {                                     // shells, pebbles and wrack on the beaches
      x = (r() * w) | 0; y = (r() * h) | 0;
      if (m(x, y) !== 2) continue;
      k = r();
      if (k < 0.45) IA.R(g, x, y, 2, 1, [0xf6eeda, 0xe9b6a4, 0xdcd0b8, 0xb8a888][(r() * 4) | 0]);
      else if (k < 0.75) { IA.R(g, x, y, 2, 2, 0x9a9088); IA.P(g, x, y, 0xcfc6bc); }
      else if (k < 0.85 && m(x + 4, y + 2) === 4) IA.R(g, x, y, 3, 1, 0x4e5a3a);
      else IA.P(g, x, y, 0xa28c64);
    }
    for (i = 0; i < 700; i++) {                                      // stray beach grass and thrift
      x = (r() * w) | 0; y = (r() * h) | 0;
      if (m(x, y) !== 2 || m(x + 3, y - 3) === 0) continue;
      IA.P(g, x, y, 0x7aa04a); IA.P(g, x, y - 1, 0xa6b858); IA.P(g, x + 1, y - 2, 0xd8c070);
      if (r() < 0.2) { IA.P(g, x - 1, y - 2, 0xf6adc8); IA.P(g, x - 1, y - 3, 0xffd0dc); }
    }
    for (i = 0; i < 900; i++) {                                      // moss and fern around the ruin
      x = (r() * w) | 0; y = (r() * h) | 0;
      var gu = (Y0 + y) / 16 + (X0 + x) / 32, gv = (Y0 + y) / 16 - (X0 + x) / 32;
      if (m(x, y) < 1 || m(x, y) === 4 || Math.hypot(gu - L.ruin.x, gv - L.ruin.y) > 4.4) continue;
      k = r();
      if (k < 0.6) { IA.P(g, x, y, MOSSC[2]); IA.P(g, x + 1, y, MOSSC[1]); IA.P(g, x, y - 1, MOSSC[3]); }
      else { IA.line(g, x, y, x - 2, y - 3, 0x3a7a41); IA.line(g, x, y, x + 2, y - 3, 0x56a04e); IA.line(g, x, y, x, y - 4, 0x7cc45c); }
    }
  }
  Island._paintGround = paintGround;

  // ---------- tiny 3x5 pixel font for the signs ----------
  var FONT = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
    H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101',
    Y: '101101010010010', ' ': '000000000000000'
  };
  function drawText(g, x, y, str, col) {
    for (var i = 0; i < str.length; i++) {
      var gl = FONT[str[i]] || FONT[' '];
      for (var j = 0; j < 15; j++) if (gl[j] === '1') IA.P(g, x + i * 4 + (j % 3), y + Math.floor(j / 3), col);
    }
  }
  function ferrySign() {
    var o = IA.cnv(58, 64), g = o.g, i;
    IA.R(g, 4, 10, 4, 52, 0x4a2c1c); IA.R(g, 4, 10, 1, 52, 0x6b4126); IA.R(g, 4, 58, 8, 4, 0x2e1a12);                // post
    IA.R(g, 2, 8, 8, 3, 0x383254); IA.R(g, 2, 8, 8, 1, 0x58507c);
    var bx = 10, by = 14, bw = 40, bh = 20;
    IA.R(g, bx - 1, by - 1, bw + 2, bh + 2, 0x2e2238); IA.R(g, bx, by, bw, bh, 0x2a5f8a);
    IA.R(g, bx, by, bw, 2, 0x5d96c4); IA.R(g, bx, by, 2, bh, 0x4a80ac); IA.R(g, bx + bw - 2, by, 2, bh, 0x1c405f); IA.R(g, bx, by + bh - 2, bw, 2, 0x1c405f);
    drawText(g, bx + 4, by + 3, 'FERRY', 0xf6eeda);
    for (i = 0; i < 6; i++) IA.P(g, bx + 4 + i * 3, by + 11, 0x78a8d8);
    IA.R(g, bx + 5, by + 13, 12, 1, 0xf6eeda); IA.R(g, bx + 17, by + 12, 1, 3, 0xf6eeda); IA.R(g, bx + 18, by + 13, 1, 1, 0xf6eeda);   // arrow
    IA.R(g, bx + 26, by + 12, 8, 3, 0x8f5d36); IA.R(g, bx + 25, by + 11, 2, 1, 0x8f5d36); IA.R(g, bx + 34, by + 11, 2, 1, 0x8f5d36); IA.P(g, bx + 30, by + 10, 0xf6eeda);   // tiny boat emblem
    IA.R(g, bx + 8, by + bh + 1, 2, 5, 0x383254); IA.R(g, bx + bw - 10, by + bh + 1, 2, 5, 0x383254);                  // hangers
    IA.R(g, bx + bw - 12, by + bh + 5, 8, 8, 0xe9bb4c); IA.R(g, bx + bw - 12, by + bh + 5, 8, 2, 0xfff0a0); IA.R(g, bx + bw - 10, by + bh + 13, 4, 2, 0x5e3a10); IA.P(g, bx + bw - 8, by + bh + 14, 0x2e2238);   // brass bell
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 6, ay: 60, bx: bx + 20, by: by + 10 };
  }
  function ruinSign() {
    var o = IA.cnv(40, 52), g = o.g;
    IA.R(g, 6, 12, 3, 36, 0x4a2c1c); IA.R(g, 6, 12, 1, 36, 0x6b4126); IA.R(g, 4, 46, 7, 3, 0x2e1a12);
    IA.R(g, 4, 4, 30, 18, 0x6b4126); IA.R(g, 5, 5, 28, 16, 0x8f5d36); IA.R(g, 5, 5, 28, 1, 0xb48049);
    for (var i = 0; i < 6; i++) IA.P(g, 7 + i * 5, 20, 0x45281a);
    drawText(g, 8, 7, 'HOLLOW', 0xf2e6c4); drawText(g, 14, 14, 'RING', 0xf2e6c4);
    IA.R(g, 28, 18, 5, 4, 0x4f9a4c); IA.P(g, 30, 17, 0x7cc45c); IA.P(g, 5, 14, 0x4f9a4c); IA.P(g, 5, 15, 0x346f3d);                // creeping moss
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 7, ay: 48 };
  }
  function glowShroom(seed) {
    var o = IA.cnv(20, 14), g = o.g, r = IA.rng(seed), glow = IA.cnv(20, 14), i;
    for (i = 0; i < 3; i++) {
      var x = 4 + i * 6 + ((r() * 2) | 0), h = 3 + ((r() * 4) | 0), w = 2 + (r() < 0.5 ? 1 : 0);
      IA.R(g, x, 12 - h, 1, h, 0xdcd0b8);
      IA.R(g, x - w, 11 - h, w * 2 + 1, 2, i % 2 ? 0x6a5acd : 0x2f9a9a); IA.R(g, x - w + 1, 10 - h, w * 2 - 1, 1, i % 2 ? 0xa690ff : 0x6ee0d0);
      IA.R(glow.g, x - w, 11 - h, w * 2 + 1, 2, i % 2 ? 0xb8a8ff : 0x8ff4e4);
    }
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 10, ay: 12, glow: glow.c };
  }

  // ---------- scene helpers ----------
  var ART = {};
  function art(name, make) { return ART[name] || (ART[name] = make()); }
  function reg(o) { S.objs.push(o); return o; }
  function tex(key, canvas) {
    var sc = S.scene;
    if (!sc.textures.exists(key)) {
      sc.textures.addCanvas(key, canvas);
      safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); });
    }
    return key;
  }
  function put(name, Pp, gx, gy, dd, dy, dx) {
    var pos = iso(gx, gy), key = tex('isl-' + name, Pp.c);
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
  function shadow(gx, gy, w, hgt, op) {
    var key = radialTex('isl-shadow', 96, [[0, 'rgba(34,20,58,0.62)'], [0.55, 'rgba(34,20,58,0.34)'], [1, 'rgba(34,20,58,0)']]);
    var p = iso(gx, gy), img = reg(S.scene.add.image(p.x, p.y, key).setDepth(DEPTH.shadow));
    var s = { img: img, x: p.x, y: p.y, w: w, h: w * 0.42, len: hgt || w * 0.5 };
    img.setDisplaySize(s.w, s.h); S.shadows.push(s);
  }
  function light(x, y, poolY, size, ph, o) {
    o = o || {};
    var bk = radialTex('isl-bulb', 64, [[0, 'rgba(255,244,210,1)'], [0.3, 'rgba(255,208,130,0.55)'], [1, 'rgba(255,180,90,0)']]);
    var pk = radialTex('isl-pool', 256, [[0, 'rgba(255,196,120,0.62)'], [0.45, 'rgba(255,170,96,0.24)'], [1, 'rgba(255,150,80,0)']]);
    var sc = S.scene;
    var bulb = reg(sc.add.image(x, y, bk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool + 1).setDisplaySize(size * 0.3, size * 0.3));
    var pool = reg(sc.add.image(x, poolY, pk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setDisplaySize(size, size * 0.56));
    S.lights.push({ img: bulb, base: 0.5, ph: ph, pool: false, k: o.k || 1 }, { img: pool, base: 0.3, ph: ph + 0.5, pool: true, k: o.k || 1 });
  }

  // ---------- zones: hover labels, click lines, actions (world-pixel rectangles) ----------
  function zone(id, cx, cy, w, h, o) {
    var z = { id: id, x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2, area: w * h, label: o.label || '', lines: o.lines || [], act: o.act || null, egg: o.egg || null, pri: o.pri || 0, n: 0 };
    S.zones.push(z); return z;
  }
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
      var t = sc.add.text(wx, wy, text, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f7f1e3', backgroundColor: '#2b2140', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 250 } });
      t.setOrigin(0.5, 1).setDepth(DEPTH.tag + 5);
      S.tip = t;
      if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 3200, duration: 700, onComplete: function () { try { t.destroy(); } catch (e2) { /* gone */ } if (S.tip === t) S.tip = null; } });
      else if (sc.time) sc.time.delayedCall(3800, function () { try { t.destroy(); } catch (e3) { /* gone */ } });
      return t;
    } catch (e4) { return null; }
  }
  Island.say = function (gx, gy, text) { var p = iso(gx, gy); return say(p.x, p.y - 40, text); };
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

  // ---------- the hum stone's four-note tune (own tiny synth; only when the sound toggle is on) ----------
  function hum() {
    try {
      if (!(GW.Audio && GW.Audio.isOn && GW.Audio.isOn())) return;
      var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
      var ctx = S.ac || (S.ac = new AC()); if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      var notes = [329.63, 392.0, 440.0, 293.66], t0 = ctx.currentTime + 0.02;
      notes.forEach(function (f, i) {
        [[1, 'sine', 0.07], [2.003, 'triangle', 0.02], [0.5, 'sine', 0.03]].forEach(function (v) {
          var o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * 0.42;
          o.type = v[1]; o.frequency.value = f * v[0];
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v[2], t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
          o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.7);
        });
      });
    } catch (e) { /* sound is optional */ }
  }

  // ---------- lines of lore (words only; nods stay in the words) ----------
  var LINES = {
    ruinDoor: ['The door is sealed. The runes are warm to the touch.', 'Something hums behind the stone. It stops when you listen.', 'No handle, no keyhole, no manners. Very closed.', 'The moss has had centuries to try this door. Even the moss gave up.', 'Faint letters under the runes: "Speak the word when the runes are awake." They are asleep right now.'],
    altar: ['A dry basin. Whatever filled it left long ago. The moss remembers.', 'A stone bowl with a rim worn smooth by patient hands.', 'Dry leaves, a pebble, and a single coin from a country that no longer exists.'],
    stones: ['The stones lean in, as if gossiping.', 'Nine stones and one gap. The gap is the loudest part.', 'Old stones, new moss. They have been standing so long they forgot why.'],
    pillar: ['A broken pillar. It used to hold up something important.', 'A pillar that outlived its roof.'],
    ruinSign: ['"THE HOLLOW RING. Mind the moss. Mind the runes. Mind your manners."', 'Someone has added "(and your head)" in smaller letters.'],
    tavern: ['The Salted Anchor. Hot chowder, cold ale, warm welcome.', 'Smoke, laughter, and a smell of fried fish that could pull a boat off course.'],
    tavernSign: ['The Salted Anchor. Hot chowder, cold ale, warm welcome.', 'The sign has been repainted so many times the anchor has layers.'],
    lighthouse: ['Odo\'s lighthouse. The door is stout and the stairs are many.', 'A tower of stone and teal stripes. It has been guiding boats since before the harbour had a name.'],
    cottage: ['A snug fisher\'s cottage. The kettle is always on.', 'Smoke from the chimney, boots by the door, a cat on the sill.', 'Shutters painted the colour of a calm sea.'],
    shed: ['The boat shed. It smells of tar, rope, and good intentions.', 'Nets, oars and one very patient spider.'],
    netRack: ['Nan\'s nets, drying. Mended three times, and proud of it.', 'A net hung out to dry. It has caught more gossip than fish.'],
    fishRack: ['Silver fish drying in the sea breeze. The gulls are watching. They are always watching.', 'The fish are drying. The gulls are plotting.'],
    boat: ['A little rowboat, hauled up for the day. Someone has painted "Maybe Later" on the bow.', 'A clinker-built rowboat. It has seen more sunrises than most of us.'],
    boatup: ['An upturned boat. It is not leaking, because it is not in the water.', 'A boat having a lie-down.'],
    moored: ['A rowboat tied up at the pier, nodding gently to the waves.', 'The boat is moored with great care and a questionable knot.'],
    barrel: ['Barrels of salted herring. Mostly salt.', 'A barrel. It is full of something that definitely smelled better yesterday.'],
    crates: ['A crate of fish hooks, floats, and one boot.', 'Crates stamped with a little anchor.'],
    sacks: ['Sacks of salt and meal. Heavy, honest, and slightly damp.'],
    well: ['The harbour well. Deep, cold, and full of echoes.', 'You drop a pebble. The well thinks about it for a very long time.'],
    pots: ['Lobster pots. The lobsters have formed a union.', 'Wicker pots, stacked and waiting for the tide.'],
    buoy: ['A red buoy. It bobs with quiet dignity.'],
    lamp: ['A harbour lantern, lit at dusk so the boats find their way home.', 'A post lantern. The moths consider it a holy site.'],
    bench: ['A bench with a view and a gull\'s undivided attention.', 'A sea-weathered bench. It has heard every fishing story twice.'],
    ferry: ['The ferry landing. A bell, a board, and a boat that comes when it comes.', 'Ring the bell and the ferryman will pretend he did not hear it.'],
    rock: ['A flat grey rock, warm from the sun. It looks like a very good place to nap.'],
    dock: ['The pier. The boards creak politely.', 'Old planks, new rope, salt on everything.']
  };
  function lineOf(key, z) { var a = LINES[key] || ['...']; z.n = (z.n || 0) + 1; return a[(z.n - 1) % a.length]; }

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
    var sc = S.scene, G = paintGround(), b = plan().bounds, TW = G.w, TH = G.h, r = IA.rng(99), i, k, x, y, o;
    reg(sc.add.image(b.x, b.y, tex('isl-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    S.glints = [];
    for (k = 0; k < 3; k++) {
      o = IA.cnv(TW, TH);
      for (i = 0; i < 800; i++) {
        x = (r() * TW) | 0; y = (r() * TH) | 0;
        var mt = G.mat[y * TW + x];
        if ((mt !== 4 && mt !== 8) || G.mat[y * TW + x + 3] === 0 || G.mat[y * TW + x + 3] === 5) continue;
        var q = r();
        if (q < 0.5) IA.R(o.g, x, y, 2 + (r() * 3 | 0), 1, 0xcdeef8, 0.75);
        else if (q < 0.85) IA.P(o.g, x, y, 0xffffff);
        else { IA.R(o.g, x - 1, y, 3, 1, 0xffffff); IA.R(o.g, x, y - 1, 1, 3, 0xffffff); }
      }
      S.glints.push(reg(sc.add.image(b.x, b.y, tex('isl-glint-' + k, o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + k)));
    }
    o = IA.cnv(TW, TH);
    for (y = 0; y < TH; y++) for (x = 4; x < TW - 4; x++) {
      if (G.mat[y * TW + x] !== 4 || G.mat[y * TW + x - 4] !== 4 || G.mat[y * TW + x + 4] !== 4) continue;
      if (fbm(x * 0.07 + 40, y * 0.42) > 0.7 && (y & 1)) IA.P(o.g, x, y, 0x9fd4e6, 0.5);
    }
    S.wave = reg(sc.add.image(b.x, b.y, tex('isl-wave', o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + 4));
    // shoreline foam: three bands that drift outward and cross-fade
    S.foam = [];
    for (k = 0; k < 3; k++) {
      o = IA.cnv(TW, TH);
      for (y = 0; y < TH; y++) for (x = 0; x < TW; x++) {
        var f = G.fa[y * TW + x];
        if (f > 0.7 || G.mat[y * TW + x] === 5) continue;
        var u = (G.Y0 + y + 0.5) / 16 + (G.X0 + x + 0.5) / 32, v = (G.Y0 + y + 0.5) / 16 - (G.X0 + x + 0.5) / 32;
        var lo = 0.1 + k * 0.16, hi = lo + 0.2;
        if (f > lo && f < hi && fbm(u * 3.4 + k * 5.1, v * 3.4 - k * 1.7) > 0.52) IA.P(o.g, x, y, 0xf4fbff, 0.9);
        else if (f > 0.02 && f < 0.1 && fbm(u * 5 + k, v * 5) > 0.4) IA.P(o.g, x, y, 0xffffff, 0.85);
      }
      var ft = IA.trim(o.c); S.foam.push(reg(sc.add.image(b.x + ft.x * 2, b.y + ft.y * 2, tex('isl-foam-' + k, ft.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + 5 + k * 0.1)));
    }
    // the carved rune ring: a glowing decal on the ruin floor
    var rc = IA.cnv(190, 100), id = rc.g.createImageData(190, 100), rd = id.data, R0 = L.ruin, p0 = iso(R0.x, R0.y);
    for (y = 0; y < 100; y++) for (x = 0; x < 190; x++) {
      var du = (y - 50) / 16 + (x - 95) / 32, dv = (y - 50) / 16 - (x - 95) / 32;
      if (runeAt(du, dv)) { var q2 = (y * 190 + x) * 4; rd[q2] = 0x9f; rd[q2 + 1] = 0xf0; rd[q2 + 2] = 0xe0; rd[q2 + 3] = 255; }
    }
    rc.g.putImageData(id, 0, 0);
    S.runeRing = reg(sc.add.image(p0.x, p0.y, tex('isl-runering', rc.c)).setOrigin(0.5, 0.5).setScale(2).setDepth(DEPTH.win).setBlendMode(BM('ADD')).setAlpha(0));
  }

  var HOUSES = null;
  function houseDefs() {
    if (HOUSES) return HOUSES;
    var Rm = IA.RAMP, T = L.tavern, B0 = -0.47;
    function at(i) { return i - B0; }
    HOUSES = {
      tavern: { nx: T.nx, ny: T.ny, wallH: 40, roofH: 26, ridge: 'a', seed: 4, wall: { ramp: Rm.plaster, style: 'timber', trim: Rm.wood, base: Rm.stone, baseH: 17 }, roof: { ramp: Rm.slate, style: 'shingle' },
        door: { face: 'R', at: at(1), w: 0.8, h: 21, ramp: Rm.wood },
        wins: [{ face: 'R', at: at(0), z: 9, w: 0.5, h: 9 }, { face: 'R', at: at(2), z: 9, w: 0.5, h: 9 }, { face: 'R', at: at(0.4), z: 27, w: 0.46, h: 9 }, { face: 'R', at: at(1.6), z: 27, w: 0.46, h: 9 },
          { face: 'L', at: at(0), z: 9, w: 0.6, h: 9 }, { face: 'L', at: at(1), z: 9, w: 0.6, h: 9 }, { face: 'L', at: at(2), z: 9, w: 0.6, h: 9 }, { face: 'L', at: at(3), z: 9, w: 0.6, h: 9 },
          { face: 'L', at: at(0), z: 27, w: 0.5, h: 9 }, { face: 'L', at: at(1), z: 27, w: 0.5, h: 9 }, { face: 'L', at: at(2), z: 27, w: 0.5, h: 9 }, { face: 'L', at: at(3), z: 27, w: 0.5, h: 9 }],
        chim: { a: 1.1, b: 0.55, h: 28 } },
      c1: { nx: 3, ny: 2, wallH: 26, roofH: 20, ridge: 'a', seed: 2, wall: { ramp: Rm.plaster, style: 'plaster', trim: Rm.wood }, roof: { ramp: Rm.slate, style: 'shingle' }, flowerboxes: true,
        door: { face: 'L', at: at(1), w: 0.6, h: 19 },
        wins: [{ face: 'L', at: at(0), z: 9, w: 0.46, h: 10, shutter: Rm.teal, box: 1 }, { face: 'L', at: at(2), z: 9, w: 0.46, h: 10, shutter: Rm.teal, box: 1 }, { face: 'R', at: at(0.5), z: 9, w: 0.5, h: 10, shutter: Rm.teal }],
        chim: { a: 0.3, b: 0.4, h: 20 } },
      c2: { nx: 3, ny: 2, wallH: 24, roofH: 18, ridge: 'b', seed: 7, wall: { ramp: Rm.blue, style: 'clap', trim: Rm.plaster }, roof: { ramp: Rm.red, style: 'tile' },
        door: { face: 'R', at: at(0), w: 0.6, h: 19, ramp: Rm.red },
        wins: [{ face: 'R', at: at(1), z: 8, w: 0.5, h: 10, shutter: Rm.plaster }, { face: 'L', at: at(0), z: 8, w: 0.5, h: 10, shutter: Rm.plaster }, { face: 'L', at: at(1), z: 8, w: 0.5, h: 10, shutter: Rm.plaster }, { face: 'L', at: at(2), z: 8, w: 0.5, h: 10, shutter: Rm.plaster }],
        chim: { a: 1.3, b: 0.5, h: 22 } },
      c3: { nx: 2, ny: 2, wallH: 22, roofH: 22, ridge: 'a', seed: 11, wall: { ramp: Rm.ochre, style: 'plaster', trim: Rm.wood }, roof: { ramp: Rm.straw, style: 'thatch' }, flowerboxes: true,
        door: { face: 'R', at: at(1), w: 0.58, h: 18, ramp: Rm.teal },
        wins: [{ face: 'R', at: at(0), z: 8, w: 0.46, h: 9, shutter: Rm.teal, box: 1 }, { face: 'L', at: at(0), z: 8, w: 0.46, h: 9, shutter: Rm.teal, box: 1 }, { face: 'L', at: at(1), z: 8, w: 0.46, h: 9, shutter: Rm.teal, box: 1 }],
        chim: { a: 0.2, b: 0.4, h: 18 } },
      shed: { nx: 3, ny: 2, wallH: 24, roofH: 16, ridge: 'a', seed: 5, wall: { ramp: Rm.drift, style: 'clap', trim: Rm.wood }, roof: { ramp: Rm.red, style: 'tile' },
        door: { face: 'L', at: at(1), w: 1.3, h: 21, ramp: Rm.wood },
        wins: [{ face: 'R', at: at(0.5), z: 12, w: 0.4, h: 7 }] }
    };
    return HOUSES;
  }
  function buildHouse(name, def, x0, y0, glowAlso) {
    var P = art('house-' + name, function () { return IA.house(def); });
    var Rr = { x0: x0, y0: y0, x1: x0 + def.nx - 1, y1: y0 + def.ny - 1 };
    stripsOf('isl-house-' + name, P.c, P, x0, y0, Rr, 1);
    if (P.glow) S.glows.push({ imgs: stripsOf('isl-house-' + name + '-g', P.glow, P, x0, y0, Rr, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'win', amp: 0.95 });
    var cx = x0 + (def.nx - 1) / 2 + 0.55, cy = y0 + (def.ny - 1) / 2 + 0.55;
    shadow(cx, cy, (def.nx + def.ny) * 44, (def.wallH + def.roofH) * 1.4);
    return P;
  }

  function buildStructures() {
    var sc = S.scene, defs = houseDefs(), T = L.tavern, i;
    // ground-level slab shadows go first so everything sorts above them
    buildHouse('tavern', defs.tavern, T.x0, T.y0);
    buildHouse('c1', defs.c1, L.cottages[0].x0, L.cottages[0].y0);
    buildHouse('c2', defs.c2, L.cottages[1].x0, L.cottages[1].y0);
    buildHouse('shed', defs.shed, L.shed.x0, L.shed.y0);
    // chimney smoke anchors
    function chimPos(x0, y0, def) { var p = iso(x0 + def.chim.a, y0 + def.chim.b); return { x: p.x, y: p.y - (def.wallH + def.chim.h + 2) * 2 }; }
    S.smoke = [chimPos(T.x0, T.y0, defs.tavern), chimPos(L.cottages[0].x0, L.cottages[0].y0, defs.c1), chimPos(L.cottages[1].x0, L.cottages[1].y0, defs.c2)];
    // lighthouse
    var lh = art('lighthouse', function () { return IA.lighthouse(5); }), lp = iso(L.lighthouse.x, L.lighthouse.y);
    var lhImg = put('lighthouse', lh, L.lighthouse.x, L.lighthouse.y, 14);
    lhImg.setDepth(depth(L.lighthouse.x + 1.1, L.lighthouse.y + 1.1));
    if (lh.glow) { var lg = tex('isl-lighthouse-g', lh.glow); S.glows.push({ imgs: [reg(sc.add.image(lp.x, lp.y, lg).setOrigin(lh.ax / lh.glow.width, lh.ay / lh.glow.height).setScale(2).setDepth(DEPTH.win).setBlendMode(BM('ADD')).setAlpha(0))], kind: 'win', amp: 0.9 }); }
    shadow(L.lighthouse.x + 1.5, L.lighthouse.y + 1.2, 260, 200);
    S.lamp = { x: lp.x, y: lp.y + lh.lampY * 2 };
    // the ruin: gate wall, standing stones, pillars, drums, altar
    var G0 = L.gate, gt = art('gate', IA.gate), gp = iso(G0.gx, G0.gy);
    var gRect = { x0: G0.gx - 0.6, y0: G0.gy - 2.6, x1: G0.gx, y1: G0.gy + 2.6 };
    S.gateStrips = stripsOf('isl-gate', gt.c, gt, G0.gx, G0.gy, gRect, 1);
    if (gt.glow) { S.gateGlow = { imgs: stripsOf('isl-gate-g', gt.glow, gt, G0.gx, G0.gy, gRect, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'rune', amp: 1 }; S.glows.push(S.gateGlow); }
    shadow(G0.gx + 0.2, G0.gy, 340, 120);
    S.gateDoor = { x: gp.x, y: gp.y - 22 * 2 + 4 };
    safe('gate-portal', function () { buildGatePortal(gt, G0, gp, gRect); });
    plan().stones.forEach(function (st) {
      var Pp = IA.stone({ h: st.h, seed: st.i + 2, lean: st.lean, broken: st.broken, rune: st.hum ? 'spiral' : (st.i % 3 === 0 ? 'glyph' : 0), glyph: st.i * 2 });
      var im = put('stone' + st.i, Pp, st.x, st.y, 1);
      if (Pp.glow) { var gi = reg(sc.add.image(im.x, im.y, tex('isl-stone' + st.i + '-g', Pp.glow)).setOrigin(Pp.ax / Pp.glow.width, Pp.ay / Pp.glow.height).setScale(2).setDepth(DEPTH.win).setBlendMode(BM('ADD')).setAlpha(0)); S.glows.push({ imgs: [gi], kind: st.hum ? 'hum' : 'rune', amp: st.hum ? 1 : 0.7, ph: st.i }); }
      shadow(st.x + 0.1, st.y + 0.05, 70, 70);
      if (st.hum) S.humStone = { x: im.x, y: im.y - st.h, gx: st.x, gy: st.y };
    });
    [[4.3, 8.1, 44, 1, false], [4.3, 12.9, 38, 2, true]].forEach(function (pl, j) {
      var Pp = art('pillar' + j, function () { return IA.pillar({ h: pl[2], seed: pl[3], broken: pl[4] }); });
      put('pillar' + j, Pp, pl[0], pl[1], 1); shadow(pl[0] + 0.1, pl[1], 70, pl[2]);
    });
    [[5.2, 7.8, 0], [8.1, 13.3, 1], [3.9, 14.3, 2], [9.3, 9.2, 3]].forEach(function (dr, j) {
      var Pp = art('drum' + j, function () { return IA.drum(j + 1); }); var im = put('drum' + j, Pp, dr[0], dr[1], 0);
      if (j === 1 || j === 3) im.setFlipX(true);
    });
    var al = art('altar', IA.altar), ap = L.altar;
    var alImg = put('altar', al, ap.x, ap.y, 2);
    if (al.glow) S.glows.push({ imgs: [reg(sc.add.image(alImg.x, alImg.y, tex('isl-altar-g', al.glow)).setOrigin(al.ax / al.glow.width, al.ay / al.glow.height).setScale(2).setDepth(DEPTH.win).setBlendMode(BM('ADD')).setAlpha(0))], kind: 'rune', amp: 0.8 });
    shadow(ap.x + 0.2, ap.y + 0.15, 190, 60);
    // dock: deck (flat, under everyone), moorings, ferry sign
    var PR = L.pier, pd = art('pier', function () { return IA.pier({ nx: PR.nx, ny: PR.ny, deckOnly: true }); });
    var deck = put('pier', pd, PR.x0, PR.y0, 0); deck.setDepth(DEPTH.decal);
    var pil = art('piling-a', function () { return IA.piling(9, 1); }), pil2 = art('piling-b', function () { return IA.piling(6, 2); });
    for (i = 0; i <= PR.nx; i++) [PR.y0 - 0.5 + 0.04, PR.y0 + PR.ny - 0.5 - 0.04].forEach(function (yy, j) {
      var xx = PR.x0 - 0.5 + i;
      put((i + j) % 2 ? 'piling-a' : 'piling-b', (i + j) % 2 ? pil : pil2, xx, yy, 2);
    });
    var fs = art('ferrysign', ferrySign), fp = iso(26, 12);
    put('ferrysign', fs, 26, 12, 3, 0, 6);
    S.ferryZone = { x: fp.x + 6 + (fs.bx - fs.ax) * 2, y: fp.y + (fs.by - fs.ay) * 2 };
    light(fp.x + 6 + (fs.bx + 16 - fs.ax) * 2, fp.y + (fs.by + 20 - fs.ay) * 2, fp.y + 6, 220, 3.3);
    // tavern sign at the front corner
    var ts = art('tavernsign', IA.tavernSign), tp = iso(T.x0 + T.nx - 0.5 + 0.15, T.y0 + T.ny - 0.5 + 0.15);
    var tsImg = put('tavernsign', ts, T.x0 + T.nx - 0.1, T.y0 + T.ny + 0.45, 6);
    S.sign = { img: tsImg, bx: tsImg.x, by: tsImg.y };
    S.tavSign = { x: tsImg.x + (24 - 5) * 2, y: tsImg.y + (25 - 54) * 2 };
    var rs = art('ruinsign', ruinSign); var rsImg = put('ruinsign', rs, 9.2, 12.3, 2);
    S.ruinSignPos = { x: rsImg.x + (19 - 7) * 2, y: rsImg.y + (13 - 48) * 2 };
  }

  function buildProps() {
    var sc = S.scene, A_ = GW.WorldArt, props = plan().props, r = IA.rng(31), lampN = 0, i;
    var lampA = art('lamp', IA.postLamp);
    props.forEach(function (p, idx) {
      safe('prop-' + p.k, function () {
        var pos = iso(p.gx, p.gy), Pp, im, key;
        if (p.k === 'lamp') {
          put('lamp', lampA, p.gx, p.gy, 3); lampN++;
          light(pos.x + lampA.lx, pos.y + lampA.ly, pos.y, 300, lampN * 1.7);
          shadow(p.gx + 0.1, p.gy, 30, 70);
          zone('lamp' + lampN, pos.x, pos.y - 56, 40, 80, { label: 'Harbour lantern', lines: LINES.lamp, pri: 1 });
        } else if (p.k === 'barrel' && A_) { Pp = art('barrel', A_.barrel); put('barrel', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 34, 24); }
        else if (p.k === 'crates' && A_) { Pp = art('crates', function () { return A_.crate(true); }); put('crates', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 50, 24); }
        else if (p.k === 'crate' && A_) { Pp = art('crate', function () { return A_.crate(false); }); put('crate', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 44, 24); }
        else if (p.k === 'well' && A_) { Pp = art('well', function () { return A_.well(3); }); put('well', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 80, 40); zone('well', pos.x, pos.y - 26, 70, 70, { label: 'Well', lines: LINES.well, pri: 1 }); }
        else if (p.k === 'sacks' && A_) { Pp = art('sacks', A_.sacks); put('sacks', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 44, 24); }
        else if (p.k === 'pots') { Pp = art('pots', IA.pots); put('pots', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 56, 30); }
        else if (p.k === 'tree' && A_) {
          var T = art('tree-' + p.t + (idx % 2), function () { return A_.tree(p.t, 11 + (idx % 2) * 5 + p.t.length); });
          put('tree-' + p.t + (idx % 2) + '-t', T.trunk, p.gx, p.gy, 1);
          var c = put('tree-' + p.t + (idx % 2) + '-c', T.canopy, p.gx, p.gy, 2);
          S.sway.push({ img: c, bx: c.x, amp: 2, ph: r() * 6.283, sp: 0.0009 + r() * 0.0004 });
          shadow(p.gx + 0.5, p.gy + 0.2, T.sw * 1.9, T.sw * 0.9);
        } else if (p.k === 'cone' && A_) {
          Pp = art('cone-' + (idx % 2), function () { return A_.cone(7 + idx % 2); }); put('cone-' + (idx % 2), Pp, p.gx, p.gy, 1); shadow(p.gx + 0.2, p.gy + 0.05, 60, 70);
        } else if (p.k === 'bush' && A_) {
          var nm = 'bush-' + p.t + (idx % 3); im = put(nm, art(nm, function () { return A_.bush(p.t, 120 + idx * 3); }), p.gx, p.gy, 1);
          S.sway.push({ img: im, bx: im.x, amp: 0.8, ph: r() * 6.283, sp: 0.0013 }); shadow(p.gx + 0.2, p.gy + 0.05, 84, 30);
        } else if (p.k === 'rocks') {
          Pp = art('rock' + (idx % 3), function () { return IA.smallRock(idx, idx % 2 === 0); }); put('rock' + (idx % 3), Pp, p.gx + 0.1, p.gy + 0.1, 1); shadow(p.gx + 0.2, p.gy + 0.1, 50, 24);
        } else if (p.k === 'boat' || p.k === 'boatup') {
          var up = p.k === 'boatup', nmb = 'boat-' + p.k;
          Pp = art(nmb, function () { return IA.boat({ len: 2.3, wid: 0.85, ramp: up ? IA.RAMP.red : IA.RAMP.teal, upturned: up, oars: !up, seed: idx }); });
          put(nmb, Pp, p.gx, p.gy + 0.1, 1); shadow(p.gx + 0.2, p.gy + 0.25, 130, 40);
          zone(nmb, pos.x, pos.y - 16, 110, 56, { label: up ? 'Upturned boat' : 'Rowboat', lines: LINES[p.k], pri: 1 });
        }
        if (p.say && !zoneExists('prop-' + idx) && p.k !== 'boat' && p.k !== 'boatup') zone('prop-' + idx, pos.x, pos.y - 14, 50, 46, { label: '', lines: LINES[p.say], pri: 1 });
      });
    });
    // moored rowboats beside the pier and in the cove (bob gently)
    [[24.2, 14.55, 'ochre', 'a', 1], [25.6, 10.75, 'blue', 'a', 2], [13.4, 18.1, 'red', 'b', 3]].forEach(function (mb, j) {
      var nmb = 'moored-' + j, Pp = art(nmb, function () { return IA.boat({ len: 2.1, wid: 0.78, ramp: IA.RAMP[mb[2]], axis: mb[3], seed: mb[4], oars: j !== 2 }); });
      var im = put(nmb, Pp, mb[0], mb[1], 1, 4);
      S.bob.push({ img: im, by: im.y, ph: j * 2.1 });
      var p = iso(mb[0], mb[1]); zone(nmb, p.x, p.y - 8, 110, 50, { label: 'Moored boat', lines: LINES.moored, pri: 1 });
    });
    // buoys out in the harbour
    var bu = art('buoy', IA.buoy);
    [[27.4, 15.4], [26.4, 9.2], [16.2, 19.1]].forEach(function (b, j) { var im = put('buoy', bu, b[0], b[1], 0, 6); S.bob.push({ img: im, by: im.y, ph: j * 1.7 }); });
    // benches (spots are walkable cells)
    var bn = art('bench', GW.WorldArt ? GW.WorldArt.bench : function () { return IA.piling(6); });
    ['bench-1', 'bench-2'].forEach(function (id) {
      var sp = world.spots[id], im = put('bench', bn, sp.gx, sp.gy, -1), p = iso(sp.gx, sp.gy);
      shadow(sp.gx + 0.1, sp.gy + 0.1, 84, 20);
      zone(id, p.x, p.y - 14, 70, 40, { label: 'Bench', lines: LINES.bench, pri: 1 });
    });
    // the bucket with the splashy carp on the pier
    var bk = art('bucket', IA.bucket), bs = world.spots['dock-bucket'], bp = iso(24.2, 13.2);
    var bkImg = put('bucket', bk, 24.2, 13.2, 3); S.bucket = { x: bp.x, y: bp.y - 22, img: bkImg, by: bkImg.y };
    // racks and nets
    var fr = art('fishrack', function () { return IA.fishRack(L.fishRack.n, 3); }), FR = L.fishRack;
    stripsOf('isl-fishrack', fr.c, fr, FR.x0, FR.y0, { x0: FR.x0, y0: FR.y0, x1: FR.x0 + FR.n - 1, y1: FR.y0 }, 1);
    var fp = iso(FR.x0 + 1, FR.y0); zone('fishrack', fp.x, fp.y - 30, 170, 70, { label: 'Fish rack', lines: LINES.fishRack, pri: 1 });
    shadow(FR.x0 + 1.2, FR.y0 + 0.2, 160, 40);
    var nr = art('netrack', function () { return IA.netRack(L.netRack.n, 'a', 5); }), NR = L.netRack;
    stripsOf('isl-netrack', nr.c, nr, NR.x0, NR.y0, { x0: NR.x0, y0: NR.y0, x1: NR.x0 + NR.n - 1, y1: NR.y0 }, 1);
    var np = iso(NR.x0 + 1, NR.y0); zone('netrack', np.x, np.y - 34, 170, 80, { label: 'Drying nets', lines: LINES.netRack, pri: 1 });
    shadow(NR.x0 + 1.2, NR.y0 + 0.2, 160, 40);
    // glowing mushrooms in the ruin (they come alive at night)
    [[4.6, 11.7], [7.4, 8.1], [8.8, 11.9], [5.6, 8.0], [4.2, 9.4]].forEach(function (m, j) {
      var gs = art('shroom' + j, function () { return glowShroom(j + 3); }), im = put('shroom' + j, gs, m[0], m[1], 0);
      S.glows.push({ imgs: [reg(sc.add.image(im.x, im.y, tex('isl-shroom' + j + '-g', gs.glow)).setOrigin(gs.ax / gs.glow.width, gs.ay / gs.glow.height).setScale(2).setDepth(DEPTH.win).setBlendMode(BM('ADD')).setAlpha(0))], kind: 'rune', amp: 0.9, ph: j });
      light(im.x, im.y - 6, im.y, 90, 7 + j, { k: 0.6 });
    });
    // sea grass tufts, driftwood and a few stranded rocks, scattered deterministically on sand and shore grass
    var G = paintGround(), tries = 0, placed = 0;
    while (placed < 46 && tries < 900) {
      tries++;
      var gx = 1.5 + r() * 24, gy = 1.5 + r() * 17, px = Math.floor(((iso(gx, gy).x - plan().bounds.x) / 2)), py = Math.floor((iso(gx, gy).y - plan().bounds.y) / 2);
      var mm = G.mat[py * G.w + px];
      if (mm !== 2 && !(mm === 1 && Math.abs(Island.field(gx, gy)) < 2.4)) continue;
      if (plan().blocked[Math.round(gx) + ',' + Math.round(gy)] || Math.hypot(gx - L.ruin.x, gy - L.ruin.y) < 3.2) continue;
      var sg = art('seagrass' + (placed % 3), function () { return IA.seaGrass(placed % 3 + 1); }), im2 = put('seagrass' + (placed % 3), sg, gx, gy, 0.5);
      S.sway.push({ img: im2, bx: im2.x, amp: 1, ph: r() * 6.283, sp: 0.0016 });
      placed++;
    }
    var dw = art('driftwood', function () { return IA.driftwood(1); });
    [[13.5, 16.2], [23.6, 8.2], [8.2, 4.8], [5.4, 15.4]].forEach(function (d, j) { var im3 = put('driftwood', dw, d[0], d[1], 0); if (j % 2) im3.setFlipX(true); });
  }
  function zoneExists(id) { return S.zones.some(function (z) { return z.id === id; }); }

  function buildFx() {
    var sc = S.scene, i, r = IA.rng(404);
    // lighthouse beam + lamp flare
    var bk = 'isl-beam';
    if (!sc.textures.exists(bk)) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 64; var g = c.getContext('2d');
      for (i = 0; i < 6; i++) {
        var hw = 3 + i * 4, gr = g.createLinearGradient(0, 0, 256, 0);
        gr.addColorStop(0, 'rgba(255,238,180,0.30)'); gr.addColorStop(0.5, 'rgba(255,226,150,0.12)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 32 - 1); g.lineTo(256, 32 - hw * 1.6); g.lineTo(256, 32 + hw * 1.6); g.lineTo(0, 32 + 1); g.closePath(); g.fill();
      }
      sc.textures.addCanvas(bk, c);
    }
    S.beams = [0, 1].map(function () { return reg(sc.add.image(S.lamp.x, S.lamp.y, bk).setOrigin(0, 0.5).setBlendMode(BM('ADD')).setDepth(DEPTH.beam).setAlpha(0)); });
    var fl = radialTex('isl-flare', 128, [[0, 'rgba(255,248,214,1)'], [0.25, 'rgba(255,226,150,0.6)'], [1, 'rgba(255,200,110,0)']]);
    S.flare = reg(sc.add.image(S.lamp.x, S.lamp.y, fl).setBlendMode(BM('ADD')).setDepth(DEPTH.beam + 1).setAlpha(0));
    light(S.lamp.x, S.lamp.y, S.lamp.y + 120, 200, 0.4, { k: 0.8 });
    // tavern: door lanterns and the pool of light in front of the door
    var T = L.tavern, dp = iso(T.x0 + T.nx - 0.5, T.y0 + 1);
    light(dp.x + 4, dp.y - 54, dp.y + 14, 260, 2.1);
    light(dp.x - 58, dp.y - 50, dp.y - 16, 130, 3.1, { k: 0.7 });
    light(dp.x + 58, dp.y - 50, dp.y + 30, 130, 4.2, { k: 0.7 });
    var tsLight = S.tavSign; light(tsLight.x, tsLight.y + 30, tsLight.y + 70, 150, 5.5, { k: 0.6 });
    // cottage door lanterns
    [[L.cottages[0], 'L', 1], [L.cottages[1], 'R', 0]].forEach(function (cd, j) {
      var c0 = cd[0], pp = cd[1] === 'L' ? iso(c0.x0 + cd[2], c0.y0 + c0.ny - 0.4) : iso(c0.x0 + c0.nx - 0.4, c0.y0 + cd[2]);
      light(pp.x + 14, pp.y - 38, pp.y + 6, 150, 6 + j, { k: 0.8 });
    });
    // v13: a warm glow in the doorways that lead inside (cottages, lighthouse); brightens with the window glow at dusk and night
    var dgk = radialTex('isl-doorglow', 64, [[0, 'rgba(255,236,170,0.95)'], [0.4, 'rgba(255,196,110,0.5)'], [1, 'rgba(255,170,80,0)']]), lpd = iso(L.lighthouse.x, L.lighthouse.y);
    [[iso(9, 8).x + 15, iso(9, 8).y - 33, 0.9], [iso(15, 12).x - 16, iso(15, 12).y - 34, 0.9], [lpd.x - 31, lpd.y - 13, 0.8]].forEach(function (d) {
      S.glows.push({ imgs: [reg(sc.add.image(d[0], d[1], dgk).setBlendMode(BM('ADD')).setDepth(DEPTH.win).setDisplaySize(46, 58).setAlpha(0))], kind: 'win', amp: d[2] });
    });
    light(world.iso(10, 16.4).x, world.iso(10, 16.4).y - 40, world.iso(10, 17.2).y, 170, 8.2, { k: 0.8 });
    // smoke puffs
    var sk = radialTex('isl-smoke', 32, [[0, 'rgba(235,235,240,0.9)'], [0.6, 'rgba(210,210,222,0.4)'], [1, 'rgba(200,200,215,0)']]);
    S.puffs = [];
    S.smoke.forEach(function (sp, j) {
      for (i = 0; i < 4; i++) S.puffs.push({ img: reg(sc.add.image(sp.x, sp.y, sk).setDepth(DEPTH.drift).setAlpha(0)), x: sp.x, y: sp.y, off: i / 4 + j * 0.13, big: j === 0 ? 1.25 : 1 });
    });
    // fireflies around the ruin and a few by the cottages
    var ff = radialTex('isl-fly', 24, [[0, 'rgba(235,255,170,1)'], [0.35, 'rgba(190,255,140,0.55)'], [1, 'rgba(150,255,120,0)']]);
    S.flies = [];
    for (i = 0; i < 22; i++) {
      var near = i < 17, gx = near ? L.ruin.x + (r() - 0.5) * 8.5 : 9 + r() * 6, gy = near ? L.ruin.y + (r() - 0.5) * 7.5 : 8 + r() * 6, p = iso(gx, gy);
      if (!world.land(gx, gy)) { gx = L.ruin.x + (r() - 0.5) * 4; gy = L.ruin.y + (r() - 0.5) * 4; p = iso(gx, gy); }
      S.flies.push({ img: reg(sc.add.image(p.x, p.y - 20 - r() * 26, ff).setBlendMode(BM('ADD')).setDepth(DEPTH.beam - 5).setScale(0.55 + r() * 0.4).setAlpha(0)), bx: p.x, by: p.y - 20 - r() * 26, ph: r() * 6.283, sp: 0.0004 + r() * 0.0006, amp: 10 + r() * 16 });
    }
    // sun shafts are part of the village world; the isle gets a few soft ones of its own
    var shk = 'isl-shaft';
    if (!sc.textures.exists(shk)) {
      var c2 = document.createElement('canvas'); c2.width = 64; c2.height = 256; var g2 = c2.getContext('2d'), gr2 = g2.createLinearGradient(0, 0, 64, 0);
      gr2.addColorStop(0, 'rgba(255,232,170,0)'); gr2.addColorStop(0.5, 'rgba(255,232,170,0.55)'); gr2.addColorStop(1, 'rgba(255,232,170,0)');
      g2.fillStyle = gr2; g2.fillRect(0, 0, 64, 256); g2.globalCompositeOperation = 'destination-in';
      var gv = g2.createLinearGradient(0, 0, 0, 256); gv.addColorStop(0, 'rgba(0,0,0,0.9)'); gv.addColorStop(0.7, 'rgba(0,0,0,0.5)'); gv.addColorStop(1, 'rgba(0,0,0,0)');
      g2.fillStyle = gv; g2.fillRect(0, 0, 64, 256); sc.textures.addCanvas(shk, c2);
    }
    S.shafts = [[-380, 120, 170], [-120, 40, 240], [260, 60, 180], [560, 150, 210]].map(function (s, j) {
      return { img: reg(sc.add.image(OX + s[0], s[1], shk).setOrigin(0.5, 0).setBlendMode(BM('ADD')).setDepth(890000).setRotation(-0.62).setDisplaySize(s[2], 1000).setAlpha(0.15)), ph: j * 1.3 };
    });
    // drifting sea-spray motes
    var pol = (function () { var k = 'isl-mote'; if (!sc.textures.exists(k)) { var o = IA.cnv(2, 2); IA.R(o.g, 0, 0, 2, 2, 0xfff6c8); tex(k, o.c); } return k; })();
    S.motes = [];
    for (i = 0; i < 44; i++) {
      var bx = plan().bounds.x + 200 + r() * 1800, by = 20 + r() * 700;
      S.motes.push({ img: reg(sc.add.image(bx, by, pol).setScale(2).setDepth(DEPTH.drift).setAlpha(0.7)), bx: bx, by: by, ph: r() * 6.28, sp: 0.004 + r() * 0.008, amp: 8 + r() * 10 });
    }
  }

  // =====================================================================================================
  // v15: the gate portal (painted into the door slab plane) and the word picker
  // =====================================================================================================
  var PORTAL_FRAMES = 8, PORTAL_A = -0.3;                          // the door slab sits at a = -0.3 in the gate's own voxel space (IA.gate)
  var PORTAL_COLS = [0x0b2231, 0x12485c, 0x1f8a92, 0x4ccdc4, 0x9fefe0, 0xe6fff8];
  var PORTAL_LINES = ['The portal swirls. It is not ready to take visitors. Come back soon.', 'A tiny sign beside the swirl: "Out of service. Please hold your destination."', 'The light inside leans toward you, then thinks better of it.', 'Somewhere far off, a very faint voice says, "Mind the step." There is no step.'];
  function paintPortalFrames(gt) {
    var W = gt.w, H = gt.h, ax = gt.ax, ay = gt.ay, aw = 0.95, ah = 44, A = PORTAL_A, x, y, f, k;
    function inside(b, z, inset) {
      var w = aw - inset;
      if (Math.abs(b) >= w || z < 1.5 + inset * 5) return false;
      if (z < ah - aw * 20) return true;
      var dz = (z - (ah - aw * 20)) / 20; return b * b + dz * dz < w * w;
    }
    var map = new Uint8Array(W * H), bz = new Float32Array(W * H * 2), yMin = H, yMax = 0;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {          // inverse of the voxel projection: x=(a-b)*16, y=(a+b)*8-z (half-res px)
      var dx = x + 0.5 - ax, dy = y + 0.5 - ay, b = A - dx / 16, z = (A + b) * 8 - dy;
      k = y * W + x; bz[k * 2] = b; bz[k * 2 + 1] = z;
      if (inside(b, z, 0.05)) map[k] = 2; else if (inside(b, z, 0)) map[k] = 1;
      if (map[k]) { if (y < yMin) yMin = y; if (y > yMax) yMax = y; }
    }
    var frames = [];
    for (f = 0; f < PORTAL_FRAMES; f++) {
      var o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data, t = f / PORTAL_FRAMES * Math.PI * 2;
      for (k = 0; k < W * H; k++) {
        if (!map[k]) continue;
        var col;
        if (map[k] === 1) col = 0x0a1624;
        else {
          var u = bz[k * 2] / aw, v = (bz[k * 2 + 1] - 22) / 22, r = Math.hypot(u, v * 0.85), th = Math.atan2(v, u);
          var lobe = Math.sin(th * 3 + r * 7.5 - t) * 0.5 + 0.5;
          var val = 0.22 + 0.55 * lobe + 0.42 * (1 - Math.min(1, r)) - 0.7 * Math.max(0, r - 0.8);   // brighter toward the heart, dark at the rim
          var idx = Math.max(0, Math.min(5, Math.floor(val * 4.6)));
          col = PORTAL_COLS[idx];
          if (lobe > 0.72 && r > 0.4 && r < 0.92) col = idx > 2 ? 0x8a6ad0 : 0x4a3a8e;                // violet arms
          if (r < 0.1) col = (f % 2) ? 0xe6fff8 : 0xbaf6ec;                                            // the bright eye
        }
        d[k * 4] = col >> 16 & 255; d[k * 4 + 1] = col >> 8 & 255; d[k * 4 + 2] = col & 255; d[k * 4 + 3] = 255;
      }
      o.g.putImageData(id, 0, 0);
      frames.push(o.c);
    }
    return { frames: frames, yMin: yMin, yMax: yMax, W: W, H: H, map: map };
  }
  function buildGatePortal(gt, G0, gp, gRect) {
    var sc = S.scene, fr = paintPortalFrames(gt), i, x, SW = 8;
    var imgs = stripsOf('isl-gate-p0', fr.frames[0], gt, G0.gx, G0.gy, gRect, 2), keys = ['isl-gate-p0'];
    for (i = 1; i < fr.frames.length; i++) {
      var key = tex('isl-gate-p' + i, fr.frames[i]), T = sc.textures.get(key);
      for (x = 0; x < fr.W; x += SW) { var fn = 's' + x; if (!T.has(fn)) T.add(fn, 0, x, 0, Math.min(SW, fr.W - x), fr.H); }
      keys.push(key);
    }
    var openC = IA.cnv(fr.W, fr.H), slabC = IA.cnv(fr.W, fr.H);       // v16: the gate art without the door slab (arch cleared) and the slab alone, so the slab can melt away under the opening portal
    safe('gate-slab', function () {
      var src = gt.c.getContext('2d').getImageData(0, 0, fr.W, fr.H), a = openC.g.createImageData(fr.W, fr.H), b = slabC.g.createImageData(fr.W, fr.H), k, q;
      for (k = 0; k < fr.W * fr.H; k++) for (q = 0; q < 4; q++) { if (fr.map[k]) b.data[k * 4 + q] = src.data[k * 4 + q]; else a.data[k * 4 + q] = src.data[k * 4 + q]; }
      openC.g.putImageData(a, 0, 0); slabC.g.putImageData(b, 0, 0);
      S.gateOpenStrips = stripsOf('isl-gate-open', openC.c, gt, G0.gx, G0.gy, gRect, 1);
      S.gateSlabStrips = stripsOf('isl-gate-slab', slabC.c, gt, G0.gx, G0.gy, gRect, 1.5);
      S.gateOpenStrips.concat(S.gateSlabStrips).forEach(function (im) { im.setVisible(false); });
    });
    var c = { x: gp.x + 2 * (PORTAL_A * 16), y: gp.y + 2 * (PORTAL_A * 8 - 22) };           // the heart of the arch on screen
    var hk = radialTex('isl-gate-halo', 128, [[0, 'rgba(190,255,244,0.95)'], [0.35, 'rgba(90,205,200,0.55)'], [0.7, 'rgba(138,106,208,0.22)'], [1, 'rgba(138,106,208,0)']]);
    var halo = reg(sc.add.image(c.x, c.y, hk).setBlendMode(BM('ADD')).setDepth(DEPTH.win + 3).setDisplaySize(190, 230).setAlpha(0));
    var mk = (function () { var k2 = 'isl-gate-mote'; if (!sc.textures.exists(k2)) { var o = IA.cnv(3, 3); IA.R(o.g, 0, 0, 3, 3, 0x9fefe0); IA.R(o.g, 1, 1, 1, 1, 0xffffff); tex(k2, o.c); } return k2; })();
    var motes = [];
    for (i = 0; i < 12; i++) motes.push({ img: reg(sc.add.image(c.x, c.y, mk).setScale(2).setBlendMode(BM('ADD')).setDepth(DEPTH.win + 4).setAlpha(0)), ph: i * 0.52, sp: 0.0011 + (i % 4) * 0.0003, rx: 18 + (i % 3) * 9, off: i * 19 });
    S.gate = { imgs: imgs, keys: keys, frames: fr.frames.length, W: fr.W, H: fr.H, SW: SW, yMin: fr.yMin, yMax: fr.yMax, c: c, halo: halo, motes: motes, p: S.gateOpen ? 1 : 0, t0: null, fi: -1, anim: false, cropped: false };
    imgs.forEach(function (im) { im.setVisible(false); });
  }
  function gateVisual(open) {                                      // called by GW.Gate.open()/clear() once the isle is built
    var g = S.gate; if (!g) return;
    if (open) { g.anim = true; g.t0 = null; g.p = 0; } else { g.anim = false; g.t0 = null; g.p = 0; }
    gateSync(S.scene && S.scene.time && S.scene.time.now || 0);
  }
  function gateSync(time) {                                        // per frame (and on enter): the portal, halo, motes, zones and the egg glint follow S.gateOpen
    var g = S.gate; if (!g) return;
    var open = !!S.gateOpen, i, im, e, n = clamp(S.night || 0, 0, 1);
    if (S.gateGlow) S.gateGlow.amp = open ? 0.4 : 1;
    if (open && g.p < 1) { if (g.t0 == null) g.t0 = time; g.p = g.anim ? clamp((time - g.t0) / 1900, 0, 1) : 1; }
    if (!open) { g.p = 0; g.t0 = null; }
    e = g.p * g.p * (3 - 2 * g.p);
    var rimSeen = !!(GW.Rim && GW.Rim.visited && GW.Rim.visited());
    var vis = open && g.p > 0, crop = g.p < 1, fi = Math.floor(time / 115) % g.frames, rows = Math.round(g.yMin + (g.yMax - g.yMin + 2) * e);
    for (i = 0; i < g.imgs.length; i++) {
      im = g.imgs[i];
      im.setVisible(vis);
      if (!vis) continue;
      if (fi !== g.fi) im.setTexture(g.keys[fi], 's' + (i * g.SW));
      if (crop) im.setCrop(0, 0, g.SW, rows); else if (g.cropped) im.setCrop();
      if (rimSeen) im.setTint(0x9fd8ff); else im.clearTint();          // v16: icy blue once the Rimeveil has been visited
    }
    if (vis) { g.fi = fi; g.cropped = crop; }
    if (S.active && S.gateStrips && S.gateOpenStrips) {            // v16: closed gate until the portal starts, then the gate-without-slab, with the slab only below the opening edge
      var swapped = open && g.p > 0, sl = swapped && g.p < 1;
      S.gateStrips.forEach(function (im) { im.setVisible(!swapped); });
      S.gateOpenStrips.forEach(function (im) { im.setVisible(swapped); });
      S.gateSlabStrips.forEach(function (im) { im.setVisible(sl); if (sl) im.setCrop(0, rows, g.SW, Math.max(1, g.H - rows)); });
    }
    var hv = open ? e : 0;
    g.halo.setVisible(hv > 0);
    if (rimSeen) g.halo.setTint(0x9fd8ff); else g.halo.clearTint();
    if (hv > 0) g.halo.setAlpha(hv * (0.4 + 0.1 * Math.sin(time * 0.003)) * (0.55 + 0.45 * n));
    for (i = 0; i < g.motes.length; i++) {
      var m = g.motes[i];
      m.img.setVisible(hv > 0);
      if (hv > 0) {
        var rise = ((time * 0.022 + m.off * 3) % 96);
        m.img.setPosition(g.c.x + Math.sin(time * m.sp + m.ph * 5) * m.rx, g.c.y + 44 - rise);
        m.img.setAlpha(hv * (0.3 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(time * 0.004 + m.ph * 7), 2)) * (0.4 + 0.6 * n) * Math.sin(Math.PI * rise / 96));
      }
    }
    if (S.gateDoorZone) { S.gateDoorZone.off = open; S.gateDoorZone.label = (!open && S.night >= GATE_NIGHT) ? 'Speak to the door' : 'Sealed door'; }
    if (S.gatePortalZone) S.gatePortalZone.off = !open;
    if (S.gateEgg) {
      S.gateEgg.zone.off = !open;
      [S.gateEgg.st, S.gateEgg.st && S.gateEgg.st.gwGlow, S.gateEgg.st && S.gateEgg.st.gwRing].forEach(function (o) { if (o && o.setVisible) o.setVisible(open && !!S.active); });
    }
  }
  function gateDoorClick(z) {
    if (S.gateOpen) return;
    var wx = (z.x0 + z.x1) / 2, wy = z.y0;
    dayState();
    if (S.night >= GATE_NIGHT) { say(wx, wy, 'The runes glow teal. The door is listening.'); openPicker(); } else say(wx, wy, lineOf0(z));
  }
  function portalClick() {
    var c = S.gate && S.gate.c; if (!c || !S.gateOpen) return;
    if (!eggIsFound('gate-portal-swirl')) { clickEgg('gate-portal-swirl'); say(c.x, c.y - 90, 'The little sign flips over: "Open. Mind the ice."'); return; }
    if (GW.Rim && GW.Rim.ready && GW.Rim.ready() && GW.Rim.enter) { GW.Rim.enter(); return; }     // v16: the way through to the Rimeveil
    S.portalN = (S.portalN || 0) + 1;
    say(c.x, c.y - 70, PORTAL_LINES[(S.portalN - 1) % PORTAL_LINES.length]);
  }
  function gatePick(word) {                                        // the picker (and the tests) answer through here
    var w = String(word || '').toLowerCase(), i, line = '';
    for (i = 0; i < GATE_WORDS.length; i++) if (GATE_WORDS[i][0] === w) line = GATE_WORDS[i][1];
    if (S.gateOpen) return { ok: true, line: 'The door is already open.' };
    if (!Gate.lit()) return { ok: false, line: 'The runes are asleep. The door does not hear you.' };
    if (w === GATE_WORD) {
      closePicker(); Gate.open();
      var d = S.gateDoor || { x: 0, y: 0 };
      say(d.x, d.y - 30, 'The runes flare. The door sinks into the floor and a swirl of light takes its place.');
      safe('gate-hum', hum); safe('gate-shake', function () { S.scene.cameras.main.shake(520, 0.0025); });
      return { ok: true, line: '' };
    }
    return { ok: false, line: line || 'The door ignores you.' };
  }
  var PICK = { el: null, kd: null };
  function closePicker() {
    var el = PICK.el; PICK.el = null;
    if (el && el.parentNode) { try { el.parentNode.removeChild(el); } catch (e) { /* gone */ } }
    if (PICK.kd && root.document) { try { root.document.removeEventListener('keydown', PICK.kd, true); } catch (e2) { /* ignore */ } }
    PICK.kd = null;
  }
  Gate._closePicker = closePicker;
  Gate._picker = function () { return PICK.el; };
  function pickerCss(doc) {
    if (doc.getElementById('gw-gate-css')) return;
    var st = doc.createElement('style'); st.id = 'gw-gate-css';
    st.textContent = [
      '#gw-gate-picker{position:fixed;inset:0;z-index:1900;display:flex;align-items:center;justify-content:center;background:rgba(18,10,32,.58);font-family:Georgia,serif}',
      '#gw-gate-picker .gwg-card{position:relative;box-sizing:border-box;width:min(340px,calc(100vw - 32px));padding:18px 18px 14px;background:#2b2140;color:#f7f1e3;border:3px solid #e8b84a;border-radius:12px;box-shadow:0 10px 36px rgba(0,0,0,.55),inset 0 0 0 2px #3d2a63;text-align:center}',
      '#gw-gate-picker h3{margin:0 0 6px;font-size:19px;color:#e8b84a;letter-spacing:.3px}',
      '#gw-gate-picker p{margin:0 0 12px;font-size:14px;line-height:1.4}',
      '#gw-gate-picker .gwg-opts{display:flex;flex-direction:column;gap:8px}',
      '#gw-gate-picker button.gwg-opt{min-height:44px;font:inherit;font-size:16px;color:#2b2140;background:#f2e6c9;border:2px solid #e8b84a;border-radius:8px;cursor:pointer;text-transform:capitalize}',
      '#gw-gate-picker button.gwg-opt:hover:not(:disabled),#gw-gate-picker button.gwg-opt:focus-visible{background:#f7d98a;outline:none}',
      '#gw-gate-picker button.gwg-opt:disabled{opacity:.45;cursor:default;text-decoration:line-through}',
      '#gw-gate-picker .gwg-msg{min-height:38px;margin:12px 0 0;font-size:13.5px;font-style:italic;color:#f0c860}',
      '#gw-gate-picker button.gwg-x{position:absolute;top:-14px;right:-14px;width:34px;height:34px;border-radius:50%;background:#2b2140;color:#e8b84a;border:3px solid #e8b84a;font-size:15px;line-height:1;cursor:pointer}'
    ].join('\n');
    (doc.head || doc.body).appendChild(st);
  }
  function openPicker() {
    var doc = root.document; if (!doc || !doc.body || PICK.el) return false;
    pickerCss(doc);
    var ov = doc.createElement('div'); ov.id = 'gw-gate-picker'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Speak to the door');
    var card = doc.createElement('div'); card.className = 'gwg-card';
    var x = doc.createElement('button'); x.type = 'button'; x.className = 'gwg-x'; x.setAttribute('aria-label', 'Close'); x.textContent = '✕';
    var h = doc.createElement('h3'); h.textContent = 'The runes are awake';
    var p = doc.createElement('p'); p.textContent = 'Carved beneath the arch: “Speak, friend, and enter.” What do you say?';
    var opts = doc.createElement('div'); opts.className = 'gwg-opts';
    var msg = doc.createElement('p'); msg.className = 'gwg-msg'; msg.setAttribute('aria-live', 'polite');
    var words = GATE_WORDS.map(function (w) { return w[0]; }), j, t;
    for (j = words.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); t = words[j]; words[j] = words[r]; words[r] = t; }
    words.forEach(function (w) {
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'gwg-opt'; b.textContent = w;
      b.addEventListener('click', function () {
        var res = gatePick(w);
        if (res.ok) return;                                        // the right word closes the picker itself
        b.disabled = true; msg.textContent = res.line;
      });
      opts.appendChild(b);
    });
    x.addEventListener('click', closePicker);
    ov.addEventListener('click', function (ev) { if (ev.target === ov) closePicker(); });
    PICK.kd = function (ev) { if (ev.key === 'Escape' || ev.key === 'Esc') { ev.stopPropagation(); ev.preventDefault(); closePicker(); } };
    doc.addEventListener('keydown', PICK.kd, true);
    card.appendChild(x); card.appendChild(h); card.appendChild(p); card.appendChild(opts); card.appendChild(msg); ov.appendChild(card);
    doc.body.appendChild(ov); PICK.el = ov;
    try { opts.firstChild.focus(); } catch (e) { /* focus is a nicety */ }
    return true;
  }

  // ---------- eggs and zones ----------
  var EGG_DEFS = {
    'watchful-lamp': { label: 'A great fiery eye glows at the top of the tower. It is only the lamp. It is also, somehow, looking at you.' },
    'speak-friend-door': { label: 'Carved above the arch: "Speak, friend, and enter." You said "melon." Nothing happened.' },
    'splashy-carp': { label: 'A fish that flops with great enthusiasm and accomplishes absolutely nothing. Mighty on the inside.' },
    'ruin-hum-stone': { label: 'It hums a tune you almost remember. The moss seems to nod along.' },
    'gate-portal-swirl': { label: 'A swirling portal where the sealed door was. A tiny sign: "Out of service. Please hold your destination."' }
  };
  function eggLabel(id) {
    var es = S.opts.eggs || [];
    for (var i = 0; i < es.length; i++) if (es[i] && es[i].id === id && es[i].label) return es[i].label;
    return EGG_DEFS[id] ? EGG_DEFS[id].label : '';
  }
  function eggIsFound(id) {
    if (typeof S.opts.isFound === 'function') { try { if (S.opts.isFound(id)) return true; } catch (e) { /* ignore */ } }
    var es = S.opts.eggs || [];
    for (var i = 0; i < es.length; i++) if (es[i] && es[i].id === id && es[i].found) return true;
    return !!S.foundSet[id];
  }
  function buildEggs() {
    var sc = S.scene, pos = {
      'watchful-lamp': { x: S.lamp.x + 26, y: S.lamp.y - 34 },
      'speak-friend-door': { x: S.gateDoor.x + 6, y: S.gateDoor.y - 22 },
      'splashy-carp': { x: S.bucket.x + 8, y: S.bucket.y - 22 },
      'ruin-hum-stone': { x: S.humStone.x, y: S.humStone.y + 14 }
    };
    if (S.gate && S.gate.c) pos['gate-portal-swirl'] = { x: S.gate.c.x + 30, y: S.gate.c.y + 44 };      // v15: a glint at the foot of the portal (hidden until the door is open)
    var list = Object.keys(pos).map(function (id) { return { id: id, gx: 0, gy: 0, dx: pos[id].x, dy: pos[id].y + 10, found: eggIsFound(id) }; });
    var stars = null;
    if (GW.World && GW.World.placeEggs) stars = safe('placeEggs', function () { return GW.World.placeEggs(sc, list); });
    stars = stars || {};
    Object.keys(pos).forEach(function (id, i) {
      var st = stars[id];
      if (!st) {                                                          // fallback glint if GW.World cannot place it
        var o = IA.cnv(9, 9);
        IA.R(o.g, 3, 0, 3, 9, 0x8a5a1c); IA.R(o.g, 0, 3, 9, 3, 0x8a5a1c); IA.R(o.g, 4, 1, 1, 7, 0xf0c24a); IA.R(o.g, 1, 4, 7, 1, 0xf0c24a); IA.R(o.g, 3, 3, 3, 3, 0xfff3c0);
        st = sc.add.image(pos[id].x, pos[id].y, tex('isl-star', o.c)).setScale(2).setDepth(DEPTH.egg + i * 3 + 2);
        st.gwId = id; st.gwScene = sc;
        if (sc.tweens) sc.tweens.add({ targets: st, alpha: { from: 0.55, to: 1 }, yoyo: true, repeat: -1, duration: 900 });
      }
      Island.eggSprites[id] = st; reg(st);
      if (st.gwGlow) reg(st.gwGlow);
      if (st.gwRing) reg(st.gwRing);
      var ez = zone('egg-' + id, pos[id].x, pos[id].y, 46, 46, { egg: id, pri: 10, label: '' });
      if (id === 'gate-portal-swirl') { S.gateEgg = { st: st, zone: ez }; ez.off = !S.gateOpen; }
    });
  }
  Island.markFound = function (id) {
    S.foundSet[id] = true;
    var st = Island.eggSprites[id];
    if (st && GW.World && GW.World.setEggFound) safe('eggFound', function () { GW.World.setEggFound(st, true); });
    else if (st && st.setAlpha) st.setAlpha(0.15);
  };
  function clickEgg(id) {
    if (id === 'ruin-hum-stone') { S.humT = S.scene.time ? S.scene.time.now : 0; hum(); }
    if (id === 'splashy-carp') S.carpT = S.scene.time ? S.scene.time.now : 0;
    if (typeof S.opts.onEgg === 'function') safe('onEgg', function () { S.opts.onEgg(id); }); else say(Island.eggSprites[id].x, Island.eggSprites[id].y - 30, eggLabel(id));
    Island.markFound(id);
  }

  function buildZones() {
    var T = L.tavern, tdp = iso(T.x0 + T.nx - 0.5, T.y0 + 1), tp = iso(T.x0 + T.nx / 2 - 0.5, T.y0 + T.ny / 2 - 0.5), lp = iso(L.lighthouse.x, L.lighthouse.y);
    zone('tavern-door', tdp.x, tdp.y - 22, 62, 60, { label: 'The Salted Anchor', pri: 3, act: function (z) {
      var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf('tavern') >= 0);
      if (can) { try { GW.Interior.go('tavern'); return; } catch (e) { warn('tavern', e && e.message); } }
      say(tdp.x, tdp.y - 60, 'The door is stuck fast. Marta says the tavern opens soon.');
    } });
    zone('tavern-sign', S.tavSign.x, S.tavSign.y, 56, 52, { label: 'The Salted Anchor', lines: LINES.tavernSign, pri: 2 });
    zone('tavern', tp.x, tp.y - 40, T.nx * 56, 140, { label: 'Tavern', lines: LINES.tavern, pri: 0 });
    // v13: the lighthouse door and the two cottage doors lead inside (rooms from js/interior-isle.js; soft fallback line when absent)
    var DR = S.doors = {
      lighthouse: { x: lp.x - 31, y: lp.y - 15 },
      cottage1: { x: iso(9, 8).x + 15, y: iso(9, 8).y - 35 },
      cottage2: { x: iso(15, 12).x - 16, y: iso(15, 12).y - 36 }
    };
    function enterRoom(key, wx, wy, fallback) {
      var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf(key) >= 0);
      if (can) { try { GW.Interior.go(key); return; } catch (e) { warn(key, e && e.message); } }
      say(wx, wy - 50, fallback);
    }
    zone('lighthouse-door', DR.lighthouse.x, DR.lighthouse.y, 54, 70, { label: 'Lighthouse door', pri: 3, act: function () { enterRoom('lighthouse', DR.lighthouse.x, DR.lighthouse.y, 'The lamp-room stairs are shut for now. Odo says: seven hundred twelve steps, come back later.'); } });
    zone('lighthouse', lp.x, lp.y - 120, 120, 280, { label: 'Lighthouse', lines: LINES.lighthouse, pri: 0 });
    L.cottages.forEach(function (c, j) { var p = iso(c.x0 + c.nx / 2 - 0.5, c.y0 + c.ny / 2 - 0.5); zone('cottage' + j, p.x, p.y - 26, c.nx * 50, 90, { label: 'Cottage', lines: LINES.cottage, pri: 0 }); });
    zone('cottage-1-door', DR.cottage1.x, DR.cottage1.y, 46, 62, { label: 'Nan\'s cottage', pri: 3, act: function () { enterRoom('cottage-nan', DR.cottage1.x, DR.cottage1.y, 'Nan\'s door is latched. A note: "Mending. Knock louder."'); } });
    zone('cottage-2-door', DR.cottage2.x, DR.cottage2.y, 46, 62, { label: 'Boat-builder\'s cottage', pri: 3, act: function () { enterRoom('cottage-boat', DR.cottage2.x, DR.cottage2.y, 'The boat-builder\'s door sticks. Something smells of pine shavings and tar.'); } });
    var sp = iso(L.shed.x0 + 1, L.shed.y0 + 0.5); zone('shed', sp.x, sp.y - 26, 170, 90, { label: 'Boat shed', pri: 0, act: function () { enterRoom('isle-boatshed', sp.x, sp.y, LINES.shed[0]); } });   // v29: the shed has a room
    var gp = iso(L.gate.gx, L.gate.gy);
    S.gateDoorZone = zone('ruin-door', S.gateDoor.x, S.gateDoor.y + 10, 68, 112, { label: 'Sealed door', lines: LINES.ruinDoor, pri: 3, act: function (z) { gateDoorClick(z); } });
    if (S.gate && S.gate.c) { S.gatePortalZone = zone('ruin-portal', S.gate.c.x, S.gate.c.y + 4, 74, 104, { label: 'Portal', pri: 4, act: function () { portalClick(); } }); S.gatePortalZone.off = !S.gateOpen; }
    S.gateDoorZone.off = !!S.gateOpen;
    zone('ruin-wall', gp.x, gp.y - 46, 280, 130, { label: 'The Hollow Ring', lines: LINES.ruinDoor, pri: 0 });
    var ap = iso(L.altar.x, L.altar.y); zone('altar', ap.x, ap.y - 24, 90, 66, { label: 'Dry altar', lines: LINES.altar, pri: 3 });
    plan().stones.forEach(function (st) { if (st.hum) return; var p = iso(st.x, st.y); zone('stone' + st.i, p.x, p.y - st.h, 44, st.h * 2 + 20, { label: 'Standing stone', lines: LINES.stones, pri: 2 }); });
    [[4.3, 8.1, 44], [4.3, 12.9, 38]].forEach(function (pl, j) { var p = iso(pl[0], pl[1]); zone('pillar' + j, p.x, p.y - pl[2], 40, pl[2] * 2 + 10, { label: 'Broken pillar', lines: LINES.pillar, pri: 2 }); });
    zone('ruin-sign', S.ruinSignPos.x, S.ruinSignPos.y, 60, 56, { label: 'Sign', lines: LINES.ruinSign, pri: 2 });
    zone('ferry', S.ferryZone.x, S.ferryZone.y + 20, 120, 120, { label: 'Ferry to Griffinwood', pri: 4, act: function () {
      if (GW.Ferry && typeof GW.Ferry.sailBack === 'function') { try { GW.Ferry.sailBack(); return; } catch (e) { warn('sailBack', e && e.message); } }
      say(S.ferryZone.x, S.ferryZone.y - 40, 'Ferry resting.');
    } });
    var pp = iso(L.pier.x0 + L.pier.nx / 2 - 0.5, L.pier.y0 + 0.5); zone('pier', pp.x, pp.y - 6, 220, 70, { label: 'Pier', lines: LINES.dock, pri: -1 });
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
      if (over && over.length) return;                                // a villager or critter in front of the zone took the tap
      var w = wp(p), z = w && zoneAtPoint(w.x, w.y);
      if (!z) return;
      setHover(null);
      safe('zone-' + z.id, function () {
        if (z.egg) clickEgg(z.egg);
        else if (z.act) z.act(z);
        else if (z.lines && z.lines.length) say((z.x0 + z.x1) / 2, z.y0, lineOf0(z));
      });
    });
    sc.input.on('pointermove', function (p) {
      if (!S.active) return;
      if (p.isDown || inRoom()) { setHover(null); return; }
      var w = wp(p); setHover(w ? zoneAtPoint(w.x, w.y) : null);
    });
  }
  function lineOf0(z) { z.n = (z.n || 0) + 1; return z.lines[(z.n - 1) % z.lines.length]; }
  Island._zones = function () { return S.zones; };
  Island._zoneAt = zoneAtPoint;
  Island._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; if (z.egg) clickEgg(z.egg); else if (z.act) z.act(z); else if (z.lines.length) say((z.x0 + z.x1) / 2, z.y0, lineOf0(z)); return z.id; };

  // =====================================================================================================
  // install / update / camera
  // =====================================================================================================
  function resetState() {
    S.objs = []; S.zones = []; S.shadows = []; S.lights = []; S.glows = []; S.sway = []; S.bob = []; S.glints = []; S.foam = []; S.foundSet = S.foundSet || {};
    S.beams = []; S.puffs = []; S.flies = []; S.shafts = []; S.motes = []; S.tip = null; S.hov = null; S.hovTag = null;
  }
  function setVisibleAll(v) { for (var i = 0; i < S.objs.length; i++) { try { S.objs[i].setVisible(v); } catch (e) { /* destroyed */ } } }

  Island.install = function (scene, opts) {
    if (S.installed) return Island;
    IA = GW.IslandArt; A = GW.WorldArt;
    if (!scene || !scene.add || !IA) { warn('install skipped: scene or js/island-art.js missing'); return Island; }
    S.installed = true; S.scene = scene; S.opts = opts || {};
    S.getTime = typeof S.opts.getTime === 'function' ? S.opts.getTime : function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    resetState(); ART = {};
    (S.opts.eggs || []).forEach(function (e) { if (e && e.found) S.foundSet[e.id] = true; });
    world.props = plan().props.map(function (p) { return { k: p.k, gx: p.gx, gy: p.gy, block: !!p.block }; });
    var t0 = Date.now();
    safe('ground', buildGround);
    safe('structures', buildStructures);
    safe('props', buildProps);
    safe('fx', buildFx);
    safe('eggs', buildEggs);
    safe('zones', buildZones);
    safe('input', installInput);
    S.buildMs = Date.now() - t0;
    setVisibleAll(false);
    S.ready = true;
    return Island;
  };

  // the village grade/bloom/vignette are world-placed rectangles; carry them over to the isle while it is on screen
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

  function camOf() { return S.scene && S.scene.cameras && S.scene.cameras.main; }
  function swapIn() {
    var cam = camOf(), b = plan().bounds, a = world.spots['ferry-landing'], p = iso(a.gx, a.gy);
    if (S.active) return;
    S.active = true;
    safe('vb', function () {
      if (cam && typeof cam.getBounds === 'function') { var vb = cam.getBounds(); if (vb && vb.width) S.vb = { x: vb.x, y: vb.y, w: vb.width, h: vb.height }; }
    });
    safe('unfocus', function () { if (GW.Activities && GW.Activities.unfocus) GW.Activities.unfocus(); });
    setVisibleAll(true);
    safe('gateSync', function () { gateSync(S.scene && S.scene.time && S.scene.time.now || 0); });
    moveGrade(true);
    if (cam) {
      safe('stopFollow', function () { if (cam.stopFollow) cam.stopFollow(); });
      cam.setBounds(b.x, b.y, b.w, b.h);
      cam.centerOn(p.x - 120, p.y - 40);
    }
    dayState(); applyLight(0);
    fire('enter');
  }
  function swapOut() {
    var cam = camOf();
    if (!S.active) return;
    S.active = false;
    setHover(null);
    if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } S.tip = null; }
    closePicker();
    setVisibleAll(false);
    moveGrade(false);
    if (cam) {
      var vb = S.vb || (S.scene.world && S.scene.world.bounds) || { x: -1056, y: -480, w: 2432, h: 1680 };
      cam.setBounds(vb.x, vb.y, vb.w, vb.h);
      var sp = iso(34.5, 29.5), px = (34.5 - 29.5) * 32, py = (34.5 + 29.5) * 16;      // the village south pier (plain village projection)
      cam.centerOn(px, py - 40);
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
    if (root.setTimeout) root.setTimeout(go, (o.fadeOut || 260) + 220);                        // time-out safe: never leave the camera stuck
    return true;
  }
  Island.enter = function (o) { if (!S.ready || S.active || S.moving) return false; S.moving = true; transition(swapIn, o); if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 700); else S.moving = false; return true; };
  Island.leave = function (o) { if (!S.ready || !S.active || S.moving) return false; S.moving = true; transition(swapOut, o); if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 700); else S.moving = false; return true; };

  // ---------- per-frame ----------
  function applyLight(time) {
    var n = S.night, d = S.dusk, i, l, k;
    for (i = 0; i < S.lights.length; i++) {
      l = S.lights[i];
      l.base = (l.pool ? (0.9 * n + 0.22 * d * (1 - n)) : (0.16 + 0.74 * n + 0.25 * d)) * (l.k || 1);
      l.img.setAlpha(l.base * (0.93 + 0.07 * Math.sin(time * 0.009 + l.ph)));
    }
    var win = clamp(n * 1.0 + d * 0.8, 0, 1), rune = clamp(n * 0.95 + d * 0.28, 0, 1);
    for (i = 0; i < S.glows.length; i++) {
      var g = S.glows[i], a = (g.kind === 'win' ? win : rune) * (g.amp || 1);
      if (g.kind === 'rune' || g.kind === 'hum') a *= 0.78 + 0.22 * Math.sin(time * 0.0017 + (g.ph || 0) * 1.3);
      if (g.kind === 'hum') { var ht = S.humT != null ? (time - S.humT) : 99999; a = clamp(a + 0.18 + (ht < 2200 ? 0.7 * (1 - ht / 2200) : 0), 0, 1); }
      for (k = 0; k < g.imgs.length; k++) g.imgs[k].setAlpha(a);
    }
    if (S.runeRing) S.runeRing.setAlpha(rune * (0.5 + 0.2 * Math.sin(time * 0.0013)));
    var sa = (0.5 + 0.2 * d) * (1 - 0.75 * n);
    for (i = 0; i < S.shadows.length; i++) {
      var s = S.shadows[i], len = 1 + 1.5 * d, add = s.len * (len - 1);
      s.img.setDisplaySize(s.w + add, s.h + add * 0.12);
      s.img.x = s.x + s.w * 0.16 + add * 0.5; s.img.y = s.y + s.h * 0.1 + add * 0.1;
      s.img.setAlpha(sa);
    }
    var gk = 1 - 0.55 * n;
    for (i = 0; i < S.glints.length; i++) S.glints[i].setAlpha(0.6 * gk);
    for (i = 0; i < S.shafts.length; i++) S.shafts[i].img.setAlpha((1 - n) * (0.12 + 0.14 * d));
  }

  Island.update = function (time, delta) {
    if (!S.ready || !S.active) return;
    safe('island-update', function () {
      var i, s;
      dayState();
      var n = S.night, d = S.dusk, gk = 1 - 0.55 * n;
      S.lastLight = S.lastLight || 0;
      if (time - S.lastLight > 90) { S.lastLight = time; applyLight(time); }
      for (i = 0; i < S.glints.length; i++) { var ga = 0.5 + 0.5 * Math.sin(time * 0.0021 + i * 2.094); S.glints[i].setAlpha(ga * ga * gk); }
      if (S.wave) { S.wave.x = plan().bounds.x + Math.round(Math.sin(time * 0.0006) * 4) * 2; S.wave.setAlpha((0.55 + 0.3 * Math.sin(time * 0.0013)) * gk); }
      for (i = 0; i < S.foam.length; i++) { var fa = Math.sin(time * 0.0011 + i * 2.094); S.foam[i].setAlpha(Math.max(0, fa) * 0.85 * (1 - 0.3 * n)); }
      for (i = 0; i < S.sway.length; i++) { s = S.sway[i]; s.img.x = s.bx + Math.round(Math.sin(time * s.sp + s.ph) * s.amp); }
      for (i = 0; i < S.bob.length; i++) { s = S.bob[i]; s.img.y = s.by + Math.round(Math.sin(time * 0.0016 + s.ph) * 1.2) * 2; }
      if (S.sign && S.sign.img) { S.sign.img.x = S.sign.bx + Math.round(Math.sin(time * 0.0012) * 1); }
      if (S.bucket && S.bucket.img) { var ct = S.carpT != null ? time - S.carpT : 99999; S.bucket.img.y = S.bucket.by + (ct < 900 ? -Math.abs(Math.sin(ct * 0.016)) * 8 * (1 - ct / 900) : 0); }
      // lighthouse beam: two opposite arms swept around the lamp, projected onto the iso ground plane
      if (S.beams.length) {
        var th = time * 0.00045, k, ba = clamp(n * 0.95 + d * 0.4, 0, 1), flare = 0;
        for (k = 0; k < 2; k++) {
          var a = th + k * Math.PI, ca = Math.cos(a), sa = Math.sin(a), dx = (ca - sa) * 32, dy = (ca + sa) * 16, len = Math.hypot(dx, dy) * 9;
          S.beams[k].setPosition(S.lamp.x, S.lamp.y); S.beams[k].setRotation(Math.atan2(dy, dx)); S.beams[k].setDisplaySize(len, 70 + 30 * (dy > 0 ? 1 : 0));
          var face = clamp(dy / (Math.hypot(dx, dy) + 0.001), -1, 1);
          S.beams[k].setAlpha(ba * (0.55 + 0.45 * Math.max(0, face)));
          flare = Math.max(flare, Math.max(0, face));
        }
        if (S.flare) { S.flare.setPosition(S.lamp.x, S.lamp.y); S.flare.setDisplaySize(90 + 80 * flare, 90 + 80 * flare); S.flare.setAlpha(clamp(ba * (0.55 + 0.45 * flare), 0, 1)); }
      }
      // chimney smoke
      for (i = 0; i < S.puffs.length; i++) {
        s = S.puffs[i];
        var p = ((time * 0.00028 + s.off) % 1 + 1) % 1;
        s.img.setPosition(s.x + Math.sin(p * 5 + s.off * 9) * 5 + p * 16, s.y - p * 52);
        s.img.setScale((0.45 + p * 1.0) * s.big).setAlpha(Math.sin(p * Math.PI) * 0.4 * (1 - 0.35 * n));
      }
      // fireflies
      var fa2 = clamp(n * 1.1 + d * 0.5, 0, 1);
      for (i = 0; i < S.flies.length; i++) {
        s = S.flies[i];
        s.img.setPosition(s.bx + Math.sin(time * s.sp + s.ph) * s.amp, s.by + Math.cos(time * s.sp * 1.3 + s.ph) * s.amp * 0.5);
        s.img.setAlpha(fa2 * clamp(0.25 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin(time * 0.0031 + s.ph * 3), 2), 0, 1));
      }
      for (i = 0; i < S.motes.length; i++) { s = S.motes[i]; s.img.x = s.bx + Math.sin(time * 0.0007 + s.ph) * s.amp; s.img.y = 20 + (((s.by - 20) + time * s.sp) % 700); }
      gateSync(time);
    });
  };

  // =====================================================================================================
  // test helpers (never needed by the game)
  // =====================================================================================================
  Island._debug = function () { return { objs: S.objs.length, zones: S.zones.length, lights: S.lights.length, glows: S.glows.length, ms: S.buildMs, active: S.active, ready: S.ready }; };
})();
