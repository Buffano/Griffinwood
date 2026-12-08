/* Griffinwood Village - js/rimeveil.js  (v16)  The Rimeveil
 * The ice realm behind the Hollow Ring portal on Brinehaven Isle. A third small map drawn far off in the same Phaser scene
 * (world x offset +12000; the village is at 0, Brinehaven at +6000). Plain browser script; attaches GW.Rim.
 * Needs js/world-art.js, js/island-art.js and js/island.js loaded first. Uses GW.World (egg glints, daylight grade), GW.Island
 * (the crossing), GW.Interior ('rim-inn', 'rim-observatory'), GW.Audio when they exist. Fails soft.
 *
 * API
 *   GW.Rim.install(scene, opts)  opts: { getTime, eggs:[{id,label,found?}], isFound(id), onEgg(id), onInfo(info), onSight(id) }
 *   GW.Rim.update(time, delta)   every frame; cheap when the realm is not on screen
 *   GW.Rim.enter(o) / leave(o)   crossing from / back to Brinehaven (fade; o.fade=false to skip). enter() needs the Isle to be on screen.
 *   GW.Rim.active() / ready() / on(fn)       fn('enter'|'leave')
 *   GW.Rim.visited() (=has())    true after the first crossing (the portal swirl on the Isle turns icy blue)
 *   GW.Rim.lit() -> [ids] | litCount() | total() | thawed() | light(id) | clear()   hearthfire state, key 'griffinwood-rim-v1'
 *   GW.Rim.list() / focus(id) / unfocus()    the four residents (for the Villagers list)
 *   GW.Rim.markFound(id) / eggSprites / say(gx,gy,text) / nightK() / IDS (Bestiary ids reported through opts.onSight)
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Rim = (GW.Rim = GW.Rim || {});
  var IA = null;
  var COLS = 34, ROWS = 22, PCOLS = 26, PROWS = 22, OX = 12000, OY = 0, KEY = 'griffinwood-rim-v1';
  var IDS = ['rime-hart', 'glacier-whale', 'ice-moth', 'snow-wisp', 'skate-hare'];
  var BRAZ = [
    { id: 'gate', gx: 4, gy: 11, name: 'the gate brazier' },
    { id: 'inn', gx: 11, gy: 8, name: 'the inn brazier' },
    { id: 'ridge', gx: 21, gy: 10, name: 'the ridge brazier' },
    { id: 'shore', gx: 10, gy: 19, name: 'the shore brazier' },
    { id: 'glass', gx: 22, gy: 19, name: 'the glass-isle brazier' }
  ];

  function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
  function depth(gx, gy) { return (gx + gy) * 10; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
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
  function mixc(a, b, t) {
    var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255;
    return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
  }
  function bay(x, y) { return [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][((y & 3) << 2) | (x & 3)] / 16; }
  function pickc(arr, i) { return arr[clamp(Math.round(i), 0, arr.length - 1)]; }
  function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Rim]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); return null; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rng(seed) {
    var s = ((seed * 2654435761) | 0) || 88675123;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
  }

  // ---------- persistent state: { visited, lit:[ids], thawed } ----------
  var ST = null;
  function stRead() {
    var d = { visited: false, lit: [], thawed: false };
    try {
      var v = root.localStorage && root.localStorage.getItem(KEY);
      if (v) { var o = JSON.parse(v); d.visited = !!o.visited; d.thawed = !!o.thawed; d.lit = (o.lit || []).filter(function (id) { return BRAZ.some(function (b) { return b.id === id; }); }); }
    } catch (e) { /* storage is optional */ }
    return d;
  }
  function stWrite() {
    try {
      if (!root.localStorage) return;
      if (!ST.visited && !ST.lit.length && !ST.thawed) root.localStorage.removeItem(KEY);
      else root.localStorage.setItem(KEY, JSON.stringify({ visited: ST.visited, lit: ST.lit, thawed: ST.thawed }));
    } catch (e) { /* ignore */ }
  }
  function st() { return ST || (ST = stRead()); }
  Rim.visited = Rim.has = function () { return !!st().visited; };
  Rim.lit = function () { return st().lit.slice(); };
  Rim.litCount = function () { return st().lit.length; };
  Rim.total = function () { return BRAZ.length; };
  Rim.thawed = function () { return !!st().thawed; };
  Rim.IDS = IDS;
  Rim.BRAZIERS = BRAZ.map(function (b) { return { id: b.id, gx: b.gx, gy: b.gy, name: b.name }; });

  // =====================================================================================================
  // terrain: four floating ice shelves joined by three frozen bridges (cell coordinates; cell i covers i-0.5..i+0.5)
  // =====================================================================================================
  // v19: a fifth shelf (E) east of the ridge holds the frozen lake, joined to the ridge by a short fourth bridge
  var BLOBS = [[7.6, 9.4, 6.0, 5.2], [19.4, 8.6, 4.0, 3.9], [8.2, 18.8, 4.6, 2.7], [20.6, 17.6, 4.0, 3.0], [28.6, 12.0, 4.8, 4.4]];
  var BRIDGES = [{ u0: 10.6, u1: 16.4, v0: 8.45, v1: 9.55 }, { u0: 6.45, u1: 7.55, v0: 13, v1: 17.2 }, { u0: 18.45, u1: 19.55, v0: 11.8, v1: 15.8 }, { u0: 22.3, u1: 25.2, v0: 9.45, v1: 10.55 }];
  var OLD_BLOBS = 4, OLD_BRIDGES = 3;
  var LAKE = { cx: 29.2, cy: 12.6, rx: 2.9, ry: 2.2 };              // the frozen lake on shelf E (cell coordinates)
  function lakeD(u, v) { return Math.hypot((u - LAKE.cx) / LAKE.rx, (v - LAKE.cy) / LAKE.ry) - 1 + (fbm(u * 1.1 + 61, v * 1.1 + 13) - 0.5) * 0.16; }
  function lakeAt(u, v) { return lakeD(u, v) < 0; }
  function bridgeOf(u, v) { for (var i = 0; i < BRIDGES.length; i++) { var r = BRIDGES[i]; if (Math.max(Math.max(r.u0 - u, u - r.u1), Math.max(r.v0 - v, v - r.v1)) < 0) return r; } return null; }
  function blobD(u, v, nb) {                                      // negative inside, roughly in cells (nb: only the first nb shelves)
    var d = 99, i, n = nb || BLOBS.length;
    for (i = 0; i < n; i++) { var b = BLOBS[i]; d = Math.min(d, (Math.hypot((u - b[0]) / b[2], (v - b[1]) / b[3]) - 1) * (b[2] + b[3]) / 2); }
    return d + (fbm(u * 0.62 + 7, v * 0.62) - 0.5) * 0.9 + (fbm(u * 1.9, v * 1.9 + 3) - 0.5) * 0.28;
  }
  function bridgeD(u, v, nb) {
    var d = 99, i, n = nb || BRIDGES.length;
    for (i = 0; i < n; i++) { var r = BRIDGES[i]; d = Math.min(d, Math.max(Math.max(r.u0 - u, u - r.u1), Math.max(r.v0 - v, v - r.v1))); }
    return d;
  }
  function field(u, v) { return Math.min(blobD(u, v), bridgeD(u, v)); }
  function glassAt(u, v) {                                        // the glass isle (D) and a pond on the ridge (B)
    var b = BLOBS[3], dD = Math.hypot((u - b[0]) / b[2], (v - b[1]) / b[3]), p = BLOBS[1], dB = Math.hypot((u - (p[0] + 1.2)) / 1.5, (v - (p[1] + 1.8)) / 1.1);
    return dD < 0.86 || dB < 1;
  }
  function oldLand(u, v) { return Math.min(blobD(u, v, OLD_BLOBS), bridgeD(u, v, OLD_BRIDGES)) < -0.12; }   // the v16-v18 land (keeps the seeded props where they were)
  Rim.field = field;
  Rim.lakeAt = lakeAt;

  var L = {
    gate: { gx: 3.55, gy: 9 },
    inn: { x0: 5, y0: 5, nx: 6, ny: 3 },                                   // v17: the Hollow Hearth Inn at hall scale (two storeys)
    wing: { x0: 8, y0: 8, nx: 3, ny: 1 },                                  // the guest-wing annex on the south side (its own door)
    obs: { x: 18.5, y: 7.5 },
    rime: { x: 7.5, y: 10.5 },
    arrival: { gx: 4, gy: 9 },
    shrine: { gx: 28, gy: 9 }, fishHole: { gx: 31.35, gy: 13.45 }, snag: { gx: 32, gy: 10 }
  };
  var SKATE = { gx: 29, gy: 13 };                                   // the figure-eight centre (Granny Floe's spot)

  var PLAN = null;
  function plan() {
    if (PLAN) return PLAN;
    var blocked = {}, land = {}, x, y, i;
    function key(a, b) { return a + ',' + b; }
    function inb(a, b) { return a >= 0 && b >= 0 && a < COLS && b < ROWS; }
    function block(a, b) { a = Math.round(a); b = Math.round(b); if (inb(a, b)) blocked[key(a, b)] = true; }
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) { if (field(x, y) < -0.12) land[key(x, y)] = true; else block(x, y); }
    var I = L.inn; for (y = I.y0; y < I.y0 + I.ny; y++) for (x = I.x0; x < I.x0 + I.nx; x++) block(x, y);
    var Wg = L.wing; for (y = Wg.y0; y < Wg.y0 + Wg.ny; y++) for (x = Wg.x0; x < Wg.x0 + Wg.nx; x++) block(x, y);
    block(18, 7); block(19, 7); block(18, 8); block(19, 8);                      // observatory tower
    block(7, 10); block(8, 10); block(7, 11); block(8, 11);                      // the Great Rime
    block(3, 8); block(3, 9); block(3, 10);                                      // the mirror gate (the middle cell is the glass itself)
    BRAZ.forEach(function (b) { block(b.gx, b.gy); });
    // decorations (seeded): crystals, rime trees; solid, sit off the paths
    var rg = rng(77), props = [], tries = 0, want = { crystal: 26, tree: 9, lump: 14 };
    var reserve = [[4, 9], [4, 10], [4, 11], [5, 9], [11, 7], [11, 8], [12, 8], [19, 9], [18, 9], [20, 9], [4.5, 10.5], [11, 6], [12, 6], [12, 7], [9, 9], [10, 9], [8, 9], [7, 9], [6, 9], [12, 10], [5, 10], [19, 10]];
    function free(a, b) {
      if (!inb(a, b) || blocked[key(a, b)] || !land[key(a, b)] || !oldLand(a, b)) return false;
      if (b === 9 && a >= 10 && a <= 17) return false;                           // the bridge lanes and their landings
      if (a === 7 && b >= 12 && b <= 17) return false;
      if (a === 19 && b >= 11 && b <= 16) return false;
      for (var i2 = 0; i2 < reserve.length; i2++) if (Math.abs(reserve[i2][0] - a) < 1.1 && Math.abs(reserve[i2][1] - b) < 1.1) return false;
      for (var j = 0; j < props.length; j++) if (props[j].block && Math.abs(props[j].gx - a) < 2 && Math.abs(props[j].gy - b) < 2 && Math.abs(props[j].gx - a) + Math.abs(props[j].gy - b) < 2.5) return false;
      for (var sk in SPOTS) if (SPOTS.hasOwnProperty(sk) && Math.abs(SPOTS[sk][0] - a) < 1.1 && Math.abs(SPOTS[sk][1] - b) < 1.1) return false;
      for (var q = 0; q < SPOTS_FIXED.length; q++) if (Math.abs(SPOTS_FIXED[q][0] - a) < 1.2 && Math.abs(SPOTS_FIXED[q][1] - b) < 1.2) return false;
      return true;
    }
    ['crystal', 'tree', 'lump'].forEach(function (k) {
      var n = 0; tries = 0;
      while (n < want[k] && tries < 900) {
        tries++;
        var a = Math.floor(rg() * PCOLS), b = Math.floor(rg() * PROWS);
        if (!free(a, b)) continue;
        var edge = field(a, b) > -1.4; if (k === 'crystal' && !edge && rg() < 0.7) continue; if (k === 'tree' && edge) continue;
        props.push({ k: k, gx: a, gy: b, block: k !== 'lump', seed: Math.floor(rg() * 99) }); n++;
        if (k !== 'lump') block(a, b);
      }
    });
    // a few fixed props (positions chosen by hand)
    FIXED.forEach(function (p) { if (p.block) block(p.gx, p.gy); });
    PLAN = { blocked: blocked, land: land, props: props };
    return PLAN;
  }
  // hand-placed props: [kind, gx, gy, block]
  var FIXED = [
    { k: 'frostlamp', gx: 4, gy: 8, block: true }, { k: 'frostlamp', gx: 11, gy: 10, block: true }, { k: 'frostlamp', gx: 16, gy: 8, block: true },
    { k: 'frostlamp', gx: 6, gy: 13, block: true }, { k: 'frostlamp', gx: 20, gy: 12, block: true },
    { k: 'sculpt', gx: 4, gy: 6, block: true }, { k: 'lickpole', gx: 10.8, gy: 11.8, block: true }, { k: 'mittens', gx: 5.2, gy: 13, block: true },
    { k: 'mailbox', gx: 16.6, gy: 7.6, block: false }, { k: 'bench', gx: 17, gy: 10.6, block: false },
    { k: 'frostlamp', gx: 25, gy: 12, block: true }, { k: 'frostlamp', gx: 31, gy: 15, block: true }, { k: 'shrine', gx: 28, gy: 9, block: true }, { k: 'snagtree', gx: 32, gy: 10, block: true }   // v19: shelf E
  ];
  var SPOTS_FIXED = FIXED.map(function (p) { return [p.gx, p.gy]; }).concat([[7, 13], [7, 14], [14.5, 16], [21.5, 17], [19, 12]]);
  Rim._plan = plan;
  Rim.layout = L;

  function bounds() { return { x: OX - ROWS * 32 - 120 - 360, y: -120 - 300, w: (COLS + ROWS) * 32 + 240 + 720, h: (COLS + ROWS) * 16 + 260 + 600 }; }   // v16: padded so the backdrop fills a wide viewport and the camera can centre the realm
  function cellLand(a, b) { return !!plan().land[a + ',' + b]; }
  function walkable(a, b) { var P = plan(); return a >= 0 && b >= 0 && a < COLS && b < ROWS && !!P.land[a + ',' + b] && !P.blocked[a + ',' + b]; }
  Rim.walkable = walkable;
  Rim.world = { iso: iso, depth: depth, cols: COLS, rows: ROWS, offset: { x: OX, y: OY }, land: function (a, b) { return cellLand(Math.round(a), Math.round(b)); }, walkable: walkable };

  // =====================================================================================================
  // the ground: ice shelves, glass floors with glowing veins, frozen bridges, cliffs and black frozen water (one canvas, half-res)
  // =====================================================================================================
  var ICE = [0x2b4a6e, 0x3f6a92, 0x5f93b8, 0x8cc2dc, 0xbfe3f0, 0xe6f6fc];
  var GLASS = [0x0c1c36, 0x143055, 0x1d4a78, 0x2a6a9a, 0x3c8cb8];
  var CLIFF = [0xe8f8ff, 0xb8dcee, 0x86b8d4, 0x5f8fb0, 0x3e6a92, 0x2a4a72, 0x1c3050];
  var WATER = [0x070b18, 0x0a1224, 0x0f1a30, 0x16264a];
  var LAKEC = [0x3f7aa4, 0x5c98c0, 0x7fb6d6, 0x9fcde6, 0xbfe2f2, 0xdcf1fa];
  function paintGround() {
    var b = bounds(), W = (b.w / 2) | 0, H = (b.h / 2) | 0, x, y, k;
    var o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data;
    var gl = IA.cnv(W, H), gid = gl.g.createImageData(W, H), gd = gid.data;
    var LK = new Uint8Array(W * H), LKD = new Float32Array(W * H), LM = new Uint8Array(W * H), FD = new Float32Array(W * H), GS = new Uint8Array(W * H), BR = new Uint8Array(W * H), UV = new Float32Array(W * H * 2);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      k = y * W + x;
      var wx = b.x + 2 * x + 1, wy = b.y + 2 * y + 1, su = (wx - OX) / 32, sv = (wy - OY) / 16, u = (su + sv) / 2, v = (sv - su) / 2;
      UV[k * 2] = u; UV[k * 2 + 1] = v;
      var bd = blobD(u, v), rd = bridgeD(u, v), f = Math.min(bd, rd);
      FD[k] = f;
      if (f < 0) { LM[k] = 1; if (rd < 0 && bd > 0.05) BR[k] = 1; else if (glassAt(u, v)) GS[k] = 1; else if (u > 24) { var ld = lakeD(u, v); if (ld < 0) { LK[k] = 1; LKD[k] = ld; } } }
    }
    // v19: skate tracks on the lake: a few figure eights (the skater's own path and some older, wobblier ones) + a scribbled list
    var TR = [], q, th;
    [[1.8, 1.4, 0, 0, 0], [1.95, 1.55, 0.06, -0.05, 0.08], [1.65, 1.25, -0.08, 0.06, -0.06], [0.8, 0.7, -1.2, -0.5, 0.3]].forEach(function (e) {
      for (q = 0; q < 260; q++) { th = q / 260 * Math.PI * 2; var lu = Math.sin(th) * e[0], lv = Math.sin(th) * Math.cos(th) * e[1]; TR.push([SKATE.gx + e[2] + lu * Math.cos(e[4]) - lv * Math.sin(e[4]), SKATE.gy + e[3] + lu * Math.sin(e[4]) + lv * Math.cos(e[4])]); }
    });
    for (q = 0; q < 60; q++) { th = q / 60; TR.push([SKATE.gx - 0.2 + th * 1.4, SKATE.gy - 1.05 + Math.sin(th * 26) * 0.09]); }       // the grocery list, in loops
    function trackNear(u, v) { for (var j = 0; j < TR.length; j++) { var du = TR[j][0] - u, dv = TR[j][1] - v; if (du * du + dv * dv < 0.0007) return true; } return false; }
    function put(k, c, a) { var i = k * 4; d[i] = c >> 16 & 255; d[i + 1] = c >> 8 & 255; d[i + 2] = c & 255; d[i + 3] = a == null ? 255 : a; }
    function gput(k, c, a) { var i = k * 4; gd[i] = c >> 16 & 255; gd[i + 1] = c >> 8 & 255; gd[i + 2] = c & 255; gd[i + 3] = a == null ? 255 : a; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      k = y * W + x;
      var u2 = UV[k * 2], v2 = UV[k * 2 + 1], dz = bay(x, y);
      if (LM[k]) {
        var f2 = FD[k], col;
        var fu = Math.abs(((u2 + 0.5) % 1 + 1) % 1 - 0.5), fv = Math.abs(((v2 + 0.5) % 1 + 1) % 1 - 0.5), seam = fu > 0.475 || fv > 0.475;
        if (BR[k]) {                                                  // frozen bridge: frost planks across the span
          var brg = bridgeOf(u2, v2) || BRIDGES[0], alongU = (brg.u1 - brg.u0) > (brg.v1 - brg.v0), t = alongU ? u2 : v2;
          var pl = Math.floor(t * 4), edgeD = alongU ? Math.abs(v2 - (brg.v0 + brg.v1) / 2) : Math.abs(u2 - (brg.u0 + brg.u1) / 2);
          var tt = 3.2 + (h2(pl, 3) - 0.5) * 0.9 + (((t * 4) % 1) < 0.12 ? -1.3 : 0.1);
          if (edgeD > 0.47) tt = 1.2;                                 // rail edge, darker
          col = pickc(ICE, tt + dz * 0.9 - 0.45);
          if (edgeD > 0.5) col = ICE[0];
        } else if (LK[k]) {                                           // v19: the frozen lake: smooth, glossy, pale ice with skate tracks and a snowy rim
          var ldd = LKD[k], deep = fbm(u2 * 0.9 + 140, v2 * 0.9 + 7), gloss = Math.abs(((u2 - v2) * 0.55 + fbm(u2 * 0.4, v2 * 0.4) * 1.4) % 1 - 0.5);
          var tL = 2.3 + (deep - 0.5) * 2.2 + (gloss < 0.07 ? 1.1 : 0) - (ldd > -0.12 ? 0 : 0.2);
          col = pickc(LAKEC, tL + dz * 0.8 - 0.4);
          if (ldd > -0.07) col = ldd > -0.035 ? 0xf2fbff : 0xd2eef8;        // the snow rim
          else if (trackNear(u2, v2)) col = mixc(col, 0xf4fbff, 0.5);
          var crk = Math.abs(fbm(u2 * 2.2 + 30, v2 * 2.2 - 8) - 0.5); if (crk < 0.008 && deep > 0.45) col = LAKEC[1];
          if (h2(x * 7, y * 5) > 0.9982) { col = 0xffffff; gput(k, 0xffffff, 200); }
          if (gloss < 0.04 && ldd < -0.15) gput(k, 0xcff4ff, 70);
        } else if (GS[k]) {                                           // glass floor: deep blue with glowing veins
          var depthT = 0.9 + fbm(u2 * 0.8 + 41, v2 * 0.8) * 2.2 + (f2 > -0.4 ? 0.8 : 0) - (seam ? 0.7 : 0);
          col = pickc(GLASS, depthT + dz * 0.8 - 0.3);
          var vein = Math.abs(fbm(u2 * 0.95 + 50, v2 * 0.95 + 8) - 0.5), vein2 = Math.abs(fbm(u2 * 1.7 + 12, v2 * 1.7 + 60) - 0.5);
          if (vein < 0.03 || (vein2 < 0.016 && fbm(u2 * 0.5, v2 * 0.5) > 0.5)) { col = vein < 0.012 ? 0xbff6ff : 0x6fdcf4; gput(k, col, 255); }
          else if (vein < 0.06 && dz < 0.35) { gput(k, 0x4ab8d8, 150); }
          if (seam && fu < 0.5 && fv < 0.5) col = pickc(GLASS, 0.6);
          if (h2(x * 3, y * 7) > 0.9985) { col = 0xffffff; gput(k, 0xffffff, 255); }
        } else {                                                      // ice shelf
          var snow = fbm(u2 * 0.7 + 20, v2 * 0.7 + 4), n1 = fbm(u2 * 1.3 + 3, v2 * 1.3);
          var tI = 2.0 + n1 * 1.6 + (f2 > -0.45 ? 1.1 + (f2 > -0.2 ? 0.5 : 0) : 0) - (seam ? 0.9 : 0);
          if (snow > 0.6) tI += 1.4 + (snow - 0.6) * 2;
          col = pickc(ICE, tI + dz * 0.9 - 0.45);
          var crack = Math.abs(fbm(u2 * 1.4 + 9, v2 * 1.4 - 5) - 0.5);
          if (crack < 0.011 && snow < 0.62) col = ICE[1];
          if (h2(x * 5, y * 11) > 0.9975) col = 0xffffff;
        }
        put(k, col);
      } else {
        // cliff under the shelf: icicles hang a variable depth below the lip
        var up = 0, cd = 0, cw = 6 + Math.round(6 * Math.pow(h2((x >> 1) + 7, 3), 1.7)), found = false;
        for (up = 1; up <= cw && !found; up++) { if (y - up >= 0 && LM[(y - up) * W + x]) { found = true; cd = up; } }
        if (found) {
          var bridgeCliff = BR[(y - cd) * W + x];
          var shade = cd / cw, ci = bridgeCliff ? 2 + shade * 3.5 : 0.6 + shade * 4.6;
          var streak = (h2(x, 5) - 0.5) * 0.9;
          col = pickc(CLIFF, ci + streak + (dz - 0.5) * 0.7);
          if (cd === 1) col = CLIFF[0];
          put(k, col);
        } else {
          var wv = fbm(UV[k * 2] * 0.9 + 4, UV[k * 2 + 1] * 0.9 + 30), tW = 0.4 + wv * 2.0;
          var shadowed = (y - 13 >= 0 && LM[(y - 13) * W + x]) || (y - 19 >= 0 && LM[(y - 19) * W + x]);
          if (shadowed) tW -= 0.9;
          var rip = Math.abs(fbm(UV[k * 2] * 1.5 + 70, UV[k * 2 + 1] * 1.5 - 3) - 0.5);
          col = pickc(WATER, tW + dz * 0.7 - 0.2);
          if (rip < 0.011) col = 0x1d3a5e;
          if (h2(x * 13, y * 3) > 0.9972) col = 0xcfe8f4;
          var tintA = fbm(UV[k * 2] * 0.35 + 90, UV[k * 2 + 1] * 0.35 + 20);
          if (!shadowed && tintA > 0.57 && dz < 0.42) col = mixc(col, tintA > 0.66 ? 0x3a2a7a : 0x1a5a5a, 0.55);   // aurora reflected in the black ice
          put(k, col);
        }
      }
    }
    o.g.putImageData(id, 0, 0); gl.g.putImageData(gid, 0, 0);
    return { c: o.c, glow: gl.c, w: W, h: H, b: b, LM: LM };
  }
  Rim._paintGround = paintGround;

  // =====================================================================================================
  // art: structures (voxel models via GW.IslandArt.vox) and small pixel sprites (all original)
  // =====================================================================================================
  var OUTL = 0x1b2a44;
  var RM = {                                                        // 5-step ramps, dark to light
    brick: [0x3a5478, 0x5a82a8, 0x86b0d0, 0xb4d8ea, 0xe4f4fb],
    slate: [0x1c2840, 0x2c3e60, 0x44587c, 0x64789c, 0x8aa0c0],
    ice: [0x3c5a80, 0x5f86ae, 0x8db8d8, 0xc4e4f2, 0xf2fbff],
    mirror: [0x07101f, 0x0f2a44, 0x1f5a7a, 0x4fa6b8, 0xcff6ff]
  };
  var GLOW_WIN = 0xffcf6a, GLOW_COLD = 0x9ff0ff, GLOW_WHITE = 0xe8f8ff;
  function spr(w, h, ax, ay, fn, outline) {
    var o = IA.cnv(w, h); fn(o.g, o);
    if (outline !== false) IA.outlinePx(o, outline == null ? OUTL : outline);
    return { c: o.c, ax: ax, ay: ay, w: w, h: h };
  }
  function ell(g, cx, cy, rx, ry, col, a) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      var q = 1 - Math.pow((y + 0.5 - cy) / ry, 2); if (q <= 0) continue;
      var hw = rx * Math.sqrt(q); IA.R(g, Math.round(cx - hw), y, Math.max(1, Math.round(hw * 2)), 1, col, a);
    }
  }
  function disc(g, cx, cy, r, col, a) { ell(g, cx, cy, r, r, col, a); }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }

  // ---------- the mirror gate: a freestanding arch of ice stone with a shimmering pane (the way back) ----------
  function artMirrorGate() {
    var aw = 1.0, ah = 46, T = 0.55, ow = 1.5;
    function inner(b, z) { if (Math.abs(b) >= aw) return false; if (z < ah - aw * 20) return true; var dz = (z - (ah - aw * 20)) / 20; return b * b + dz * dz < aw * aw; }
    function outer(b, z) { if (Math.abs(b) >= ow) return false; if (z < ah - aw * 20) return true; var dz = (z - (ah - aw * 20)) / 20; return b * b + dz * dz < ow * ow; }
    function solid(a, b, z) {
      if (z < 0) return 0;
      if (a >= -0.34 && a <= -0.2 && inner(b, z) && z > 1) return 2;                                  // the pane
      if (a < -T || a > 0) return 0;
      if (z < 2 && Math.abs(b) < ow + 0.25) return 1;                                                  // plinth
      if (!outer(b, z) || inner(b, z)) return 0;
      return 1;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor(b * 16), hy = Math.floor(z);
      if (m === 2) {                                                                                  // mirror: dark glass with a soft diagonal sheen and a ghost of the Hollow Ring's gate
        var u = (b + 1) / 2, v = z / ah, sheen = Math.sin((u * 9 + v * 5) * 1.4) * 0.5 + 0.5, edge = Math.min(1 - Math.abs(b), 1) < 0.18;
        var idx = 1 + sheen * 1.6 + (v > 0.6 ? 0.7 : 0) + (edge ? 0.8 : 0);
        if (Math.abs(b) < 0.5 && z > 5 && z < 30 && Math.abs(b) > 0.35 - (z - 5) * 0.004 && z % 5 < 2) idx += 0.6;        // faint ghost stonework
        return [IA.tone(RM.mirror, idx), GLOW_COLD];
      }
      var rr = Math.abs(b), row = Math.floor(z / 6), off = (row % 2) * 0.25, bx = ((b + off) * 3.4) % 1;
      var d = (z % 6 === 0 ? -1.1 : 0) + (Math.abs(bx) < 0.07 ? -0.9 : 0) + (h2(Math.floor((b + off) * 3.4) + 5, row) - 0.5) * 0.9;
      if (face !== 'T' && rr > 1.1 && rr < 1.4 && z > 8 && z < 40) {                                   // white runes down each pillar
        var gx = Math.floor((rr - 1.12) * 16), gy = Math.floor((z - 8) % 11);
        if (gx >= 0 && gx < 5 && gy < 7 && IA.glyphAt(Math.floor((z - 8) / 11) + (b > 0 ? 4 : 0) + 2, gx, 6 - gy)) return [sh(RM.ice, face, -1.5, hx, hy), GLOW_WHITE];
      }
      var rim = (Math.hypot(b, (z - (ah - aw * 20)) / 20) > ow - 0.12 || rr > ow - 0.1) ? 0.5 : 0;
      return sh(RM.ice, face, d + rim + (top ? 0.5 : 0), hx, hy);
    }
    var o = IA.vox({ a0: -T - 0.4, a1: 0.1, b0: -ow - 0.5, b1: ow + 0.5, zmax: ah + 34, solid: solid, color: color });
    return o;
  }

  // ---------- the observatory: a round ice-brick tower with a glass dome and a spyglass ----------
  function artObservatory() {
    var R = 1.0, wallH = 40, domeH = 24;
    function solid(a, b, z) {
      if (z < 0) return 0;
      var rr = Math.hypot(a, b);
      if (z < 5 && rr < R + 0.16) return 1;
      if (z < wallH) { if (z > 33 && z < 36 && rr < R + 0.14) return 1; return rr < R ? 1 : 0; }          // a little balcony band
      if (z < wallH + domeH) { var t = (z - wallH) / domeH, rad = (R + 0.04) * Math.sqrt(Math.max(0, 1 - t * t)); return rr < rad ? 2 : 0; }
      if (z < wallH + domeH + 6 && rr < 0.05) return 3;                                                    // finial
      var tt = (b - 0.5) / 0.8; if (tt >= 0 && tt <= 1 && Math.abs(a) < 0.1 && Math.abs(z - (wallH + 8 + 13 * tt)) < 2.6) return 3;     // spyglass out of the dome slit
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var th = Math.atan2(b, a), hx = Math.floor(th * 40), hy = Math.floor(z);
      if (m === 3) return sh(IA.RAMP.iron, face, 0.6, hx, hy);
      if (m === 2) {
        var t = (z - wallH) / domeH, ang = Math.floor((th + 3.2) / 0.5), seam = Math.abs(((th + 3.2) / 0.5) % 1) < 0.08 || (z - wallH) % 8 === 0;
        if (b > 0.2 && Math.abs(a) < 0.13 && z > wallH + 3 && z < wallH + 20) return [0x061226, GLOW_COLD];                // the dome slit
        var c = sh(IA.RAMP.glass, top ? 'T' : face, 0.2 + t * 1.3 + (seam ? -0.9 : 0), hx, hy);
        return c;
      }
      var ro = Math.floor(z / 5), col = sh(RM.brick, face, (z % 5 === 0 ? -1.2 : 0) + (h2(Math.floor(th * 7) + 3, ro) - 0.5) * 1.0, hx, hy);
      if (z > 33 && z < 36 && Math.hypot(a, b) > R + 0.02) return sh(RM.ice, face, 0.4, hx, hy);
      if (z < 5) return sh(RM.slate, face, 0.5, hx, hy);
      if (b > 0.8 && Math.abs(a) < 0.3 && z < 19) {                                                         // the door, facing +gy
        var u2 = a / 0.3, door = z < 15 || u2 * u2 + ((z - 15) / 4) * ((z - 15) / 4) < 1;
        if (door) return Math.abs(a) > 0.25 || z > 17 ? sh(IA.RAMP.wood, face, 0.6, hx, hy) : (z % 6 === 1 ? sh(IA.RAMP.wood, face, -0.8, hx, hy) : sh(IA.RAMP.wood, face, 0.1, hx, hy));
      }
      var wins = [0.18, 0.78, 1.38];
      for (var i = 0; i < wins.length; i++) if (Math.abs(th - wins[i]) < 0.1 && z > 22 && z < 31) {
        if (Math.abs(th - wins[i]) > 0.07 || z === 22 || z === 30) return sh(IA.RAMP.wood, face, 0.4, hx, hy);
        return [sh(IA.RAMP.glass, face, z > 27 ? 0.5 : -0.1, hx, hy), GLOW_WIN];
      }
      return col;
    }
    return IA.vox({ a0: -R - 0.5, a1: R + 0.5, b0: -R - 0.9, b1: R + 0.9, zmax: wallH + domeH + 8, solid: solid, color: color });
  }

  function innDef() {                                         // v17: the main hall, two storeys; the door on the +gx face (east), upper windows, a chimney at each gable end
    var Rm = IA.RAMP, I = L.inn, B0 = -0.47;
    function at(i) { return i - B0; }
    var w = [], i;
    for (i = 0; i < 3; i++) { w.push({ face: 'R', at: at(i), z: 12, w: 0.5, h: 9 }); w.push({ face: 'R', at: at(i), z: 42, w: 0.46, h: 9 }); }
    for (i = 0; i < 6; i++) { if (i < 3) w.push({ face: 'L', at: at(i), z: 12, w: 0.6, h: 9 }); w.push({ face: 'L', at: at(i), z: 42, w: 0.46, h: 9 }); }
    w[0] = { face: 'R', at: at(0), z: 12, w: 0.5, h: 9 };
    w = w.filter(function (q) { return !(q.face === 'R' && q.z === 12 && Math.abs(q.at - at(1)) < 0.01); });            // the door takes the middle ground-floor slot
    return { nx: I.nx, ny: I.ny, wallH: 62, roofH: 30, ridge: 'a', seed: 9,
      wall: { ramp: RM.brick, style: 'stone', trim: Rm.wood, base: RM.slate, baseH: 9 }, roof: { ramp: Rm.white, style: 'shingle' },
      door: { face: 'R', at: at(1), w: 0.8, h: 21, ramp: Rm.red }, wins: w,
      chim: { a: 1.0, b: 0.5, h: 26 } };
  }
  function innWingDef() {                                     // the guest-wing annex: a low single-storey lean-to with its own door and chimney
    var Rm = IA.RAMP, Wg = L.wing, B0 = -0.47;
    function at(i) { return i - B0; }
    return { nx: Wg.nx, ny: Wg.ny, wallH: 26, roofH: 9, ridge: 'a', seed: 4,
      wall: { ramp: RM.brick, style: 'stone', trim: Rm.wood, base: RM.slate, baseH: 9 }, roof: { ramp: Rm.white, style: 'shingle' },
      door: { face: 'L', at: at(1), w: 0.7, h: 19, ramp: Rm.red },
      wins: [{ face: 'L', at: at(0), z: 10, w: 0.5, h: 8 }, { face: 'L', at: at(2), z: 10, w: 0.5, h: 8 }, { face: 'R', at: at(0), z: 10, w: 0.5, h: 8 }],
      chim: { a: 2.05, b: 0, h: 20 } };
  }

  // ---------- the Great Rime: a block of ice around something warm ----------
  function artRime() {
    var hw = 0.92, hgt = 36, cham = 5;
    function solid(a, b, z) {
      if (z < 0 || Math.abs(a) > hw || Math.abs(b) > hw) return 0;
      var m = Math.max(Math.abs(a), Math.abs(b)), top = hgt - Math.max(0, (m - (hw - 0.3)) / 0.3) * cham;
      return z < top ? 1 : 0;
    }
    function inPot(u, z) {                                                       // teapot silhouette in the block (u across, z up)
      var cx = 0, zc = 15;
      if (Math.hypot((u - cx) / 0.42, (z - zc) / 8) < 1) return 1;                // body
      if (u > 0.3 && u < 0.62 && z > zc - 2 && z < zc + 4 && Math.abs(z - (zc + 1)) < 4 - (u - 0.3) * 9) return 1;     // spout
      if (u < -0.36 && u > -0.62 && Math.abs(Math.hypot((u + 0.5) / 0.14, (z - zc) / 6) - 1) < 0.35) return 1;          // handle
      if (Math.abs(u) < 0.2 && z > zc + 7 && z < zc + 10) return 1;               // lid
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((face === 'R' ? b : a) * 16), hy = Math.floor(z), u = face === 'R' ? b : a;
      if (face !== 'T' && inPot(u, z)) return [sh(IA.RAMP.ochre, face, 0.9 + (z > 17 ? 0.5 : 0), hx, hy), 0xffa850];
      var streak = Math.abs(((u * 7 + z * 0.08) % 1)) < 0.12;
      var base = (top ? 3.6 : face === 'L' ? 2.4 : 1.7) + (streak ? 0.7 : 0) + (z < 4 ? -0.7 : 0) + (z > hgt - 7 ? 0.6 : 0);
      return IA.tone(RM.ice, base + (h2(hx, hy) - 0.5) * 0.5);
    }
    return IA.vox({ a0: -hw - 0.3, a1: hw + 0.3, b0: -hw - 0.3, b1: hw + 0.3, zmax: hgt + 2, solid: solid, color: color });
  }

  // ---------- small sprites ----------
  function artBrazier(frame) {                                                  // 'cold' | 0..3
    return spr(14, 22, 7, 20, function (g) {
      var R = IA.R, i;
      R(g, 4, 19, 6, 1, 0x1c2840); R(g, 3, 18, 1, 2, 0x44587c); R(g, 10, 18, 1, 2, 0x44587c); R(g, 6, 14, 2, 5, 0x44587c);          // tripod and stem
      R(g, 2, 11, 10, 3, 0x64789c); R(g, 3, 14, 8, 1, 0x2c3e60); R(g, 2, 11, 10, 1, 0x8aa0c0); R(g, 1, 10, 12, 1, 0xb4d0e4);          // bowl
      R(g, 3, 10, 8, 1, 0x1c2840);
      if (frame === 'cold') { R(g, 4, 9, 6, 1, 0x2a4260); R(g, 5, 8, 1, 1, 0x9ff0ff); R(g, 8, 9, 1, 1, 0x6fdcf4); R(g, 7, 7, 1, 1, 0xe8f8ff); return; }
      var f = frame | 0, hgt = [9, 11, 8, 10][f], sway = [0, 1, 0, -1][f];
      R(g, 3, 9, 8, 1, 0xd8501a);
      for (i = 0; i < hgt; i++) { var w = Math.max(1, Math.round(7 - i * 0.62)), cx = 7 + (i > 4 ? sway : 0); R(g, cx - Math.floor(w / 2), 9 - i, w, 1, i < 3 ? 0xff7a1a : i < 6 ? 0xffa22a : 0xffd04a); }
      R(g, 6, 7, 2, 3, 0xfff0a0); R(g, 6, 8, 2, 1, 0xffffff);
    }, false);
  }
  function artFrostLamp() {
    return spr(10, 30, 5, 29, function (g) {
      var R = IA.R;
      R(g, 4, 10, 2, 19, 0x44587c); R(g, 3, 27, 4, 2, 0x2c3e60); R(g, 3, 9, 4, 1, 0x1c2840);
      R(g, 2, 3, 6, 6, 0x2c3e60); R(g, 3, 4, 4, 4, 0x6fdcf4); R(g, 4, 5, 2, 2, 0xe8f8ff); R(g, 3, 2, 4, 1, 0x64789c); R(g, 4, 1, 2, 1, 0x8aa0c0);
    });
  }
  function artCrystal(seed) {
    var r = rng(seed * 13 + 5), n = 2 + ((r() * 3) | 0);
    return spr(22, 26, 11, 25, function (g) {
      var R = IA.R, i;
      for (i = 0; i < n; i++) {
        var x0 = 3 + ((r() * 12) | 0), h = 9 + ((r() * 13) | 0), w = 4 + ((r() * 3) | 0), top = 25 - h;
        for (var y = 0; y < h; y++) {
          var tw = y < 3 ? Math.max(1, w - 3 + y) : w; var xx = x0 + Math.floor((w - tw) / 2);
          R(g, xx, top + y, tw, 1, 0x5f93b8); R(g, xx, top + y, Math.max(1, Math.floor(tw / 2)), 1, 0x8cc2dc);
          R(g, xx + tw - 1, top + y, 1, 1, 0x3f6a92);
        }
        R(g, x0 + 1, top + 3, 1, Math.max(2, h - 6), 0xe6f6fc); R(g, x0 + Math.floor(w / 2), top, 1, 2, 0xffffff);
      }
      R(g, 2, 24, 18, 1, 0xbfe3f0, 0.55);
    });
  }
  function artTree(seed) {
    var r = rng(seed * 7 + 3);
    return spr(30, 44, 15, 42, function (g) {
      var R = IA.R, L2 = IA.line;
      R(g, 14, 22, 3, 20, 0x3e4a6a); R(g, 14, 22, 1, 20, 0x56668a); R(g, 12, 40, 7, 2, 0x2c3e60);
      var tips = [[5, 8], [10, 2], [20, 3], [26, 10], [8, 15], [24, 17], [15, 0]];
      tips.forEach(function (t) { var x1 = t[0] + Math.round((r() - 0.5) * 3), y1 = t[1]; L2(g, 15, 26 - Math.round(r() * 4), x1, y1, 0x56668a); L2(g, 16, 27, x1 + 1, y1 + 1, 0x3e4a6a); R(g, x1 - 1, y1 - 1, 3, 2, 0xe6f6fc); R(g, x1, y1 - 2, 1, 1, 0xffffff); });
      for (var i = 0; i < 9; i++) { var px = 6 + ((r() * 18) | 0), py = 4 + ((r() * 18) | 0); R(g, px, py, 2, 1, 0xcfeaf6); R(g, px, py + 1, 1, 2 + ((r() * 3) | 0), 0x8cc2dc); }
    });
  }
  function artLump(seed) { var r = rng(seed + 1); return spr(14, 7, 7, 6, function (g) { ell(g, 7, 4, 5.5 + r() * 1.2, 2.4, 0xe6f6fc); ell(g, 6, 3, 3.5, 1.4, 0xffffff); R_(g, 2, 5, 10, 1, 0x8cc2dc); }, false); }
  function R_(g, x, y, w, h, c, a) { IA.R(g, x, y, w, h, c, a); }
  function artSculpt() {                                                        // a cube of ice holding a perfect tiny Griffinwood
    return spr(20, 24, 10, 22, function (g) {
      var R = IA.R;
      R(g, 2, 8, 16, 14, 0x8cc2dc); R(g, 2, 8, 16, 2, 0xe6f6fc); R(g, 2, 8, 2, 14, 0xbfe3f0); R(g, 16, 8, 2, 14, 0x5f93b8); R(g, 3, 20, 14, 2, 0x5f93b8);
      R(g, 6, 14, 8, 6, 0x3f6a92); R(g, 7, 12, 2, 2, 0x3f6a92); R(g, 11, 11, 2, 3, 0x3f6a92); R(g, 8, 11, 1, 1, 0xffe08a); R(g, 12, 10, 1, 1, 0xffe08a);   // tiny keep and fountain
      R(g, 9, 16, 1, 1, 0xffffff); R(g, 13, 17, 1, 1, 0xffe08a); R(g, 4, 11, 1, 2, 0xffffff); R(g, 15, 13, 1, 1, 0xffffff);
      R(g, 3, 8, 10, 1, 0xffffff, 0.7);
    });
  }
  function artLickPole() {
    return spr(22, 34, 11, 33, function (g) {
      var R = IA.R;
      R(g, 10, 6, 2, 27, 0x64789c); R(g, 10, 6, 1, 27, 0x8aa0c0); R(g, 8, 31, 6, 2, 0x2c3e60);
      R(g, 3, 2, 16, 11, 0xe4f4fb); R(g, 3, 2, 16, 1, 0xffffff); R(g, 3, 12, 16, 1, 0x86b0d0); R(g, 3, 2, 1, 11, 0xbfe3f0);
      R(g, 6, 4, 10, 7, 0xd8402a); R(g, 7, 5, 8, 5, 0xe4f4fb);                                  // a red ring...
      R(g, 9, 5, 4, 3, 0xe8808a); R(g, 10, 8, 2, 2, 0xe8808a); R(g, 7, 9, 8, 1, 0xd8402a);       // ...around a very guilty tongue
      for (var i = 0; i < 4; i++) R(g, 5 + i * 3, 13, 1, 2 + (i % 2), 0xcfeaf6);                 // icicles under the sign
    });
  }
  function artMittens(f) {
    return spr(18, 12, 9, 11, function (g) {
      var R = IA.R, cols = [0xd8402a, 0x3a7ad0, 0xf0c040, 0x8a5ad0, 0x40b070, 0xe880b0, 0xe8e8f4];
      ell(g, 9, 8, 8, 3.2, 0xbfe3f0);
      var spots = [[3, 5], [7, 3], [11, 4], [14, 6], [5, 7], [9, 6], [12, 8], [2, 8]];
      spots.forEach(function (s, i) {
        var c = cols[i % cols.length], dy = f === 1 && i % 3 === 0 ? -1 : 0;
        R(g, s[0], s[1] + dy, 3, 3, c); R(g, s[0] + 3, s[1] + 1 + dy, 1, 2, c); R(g, s[0], s[1] + 3 + dy, 3, 1, 0x1c2840, 0.4); R(g, s[0], s[1] + dy, 3, 1, 0xffffff, 0.35);
      });
    });
  }
  function artMailbox() {
    return spr(16, 32, 8, 31, function (g) {
      var R = IA.R;
      R(g, 7, 12, 2, 19, 0x6b4126); R(g, 7, 12, 1, 19, 0x8f5d36); R(g, 5, 29, 6, 2, 0x45281a);
      R(g, 2, 5, 12, 8, 0x2a6a70); R(g, 3, 4, 10, 1, 0x438f8c); R(g, 2, 5, 12, 1, 0x6ebcb2); R(g, 12, 7, 1, 4, 0x1b4448);
      R(g, 4, 8, 6, 3, 0x1b4448); R(g, 5, 9, 4, 1, 0x9ff0e0);                                    // the green slot
      R(g, 13, 1, 1, 6, 0xd8402a); R(g, 11, 1, 3, 2, 0xd8402a);                                  // flag, up
      R(g, 3, 3, 10, 1, 0xe6f6fc);                                                               // a snow cap
    });
  }
  function artBench() {
    return spr(26, 14, 13, 12, function (g) {
      var R = IA.R;
      R(g, 2, 6, 22, 3, 0x8db8d8); R(g, 2, 6, 22, 1, 0xe6f6fc); R(g, 2, 9, 22, 1, 0x3c5a80);
      R(g, 4, 9, 3, 4, 0x5f86ae); R(g, 19, 9, 3, 4, 0x5f86ae); R(g, 3, 2, 20, 2, 0x8db8d8); R(g, 3, 2, 20, 1, 0xf2fbff); R(g, 4, 4, 2, 2, 0x5f86ae); R(g, 20, 4, 2, 2, 0x5f86ae);
    });
  }
  function artPrint() { return spr(5, 3, 2, 1, function (g) { var R = IA.R; R(g, 0, 0, 2, 2, 0xe8f8ff); R(g, 3, 1, 2, 2, 0xe8f8ff); R(g, 0, 0, 1, 1, 0xffffff); }, false); }
  function artTeapot() {
    return spr(18, 18, 9, 17, function (g) {
      var R = IA.R;
      ell(g, 9, 11, 6, 5, 0x3a8a8a); ell(g, 8, 10, 4, 3, 0x56b4a8); R(g, 5, 9, 2, 1, 0xe8fff8);                  // body, a warm teal teapot
      R(g, 14, 8, 3, 2, 0x3a8a8a); R(g, 16, 6, 1, 3, 0x3a8a8a); R(g, 2, 8, 2, 5, 0x2a6a70); R(g, 2, 8, 3, 1, 0x2a6a70); R(g, 2, 12, 3, 1, 0x2a6a70);
      R(g, 7, 5, 4, 2, 0x2a6a70); R(g, 8, 4, 2, 1, 0xf0c040); R(g, 6, 16, 6, 1, 0x1c2840, 0.6);
      R(g, 5, 13, 1, 1, 0xffe08a); R(g, 9, 14, 3, 1, 0xf0c040, 0.9);
    });
  }
  function artPuddle() { return spr(40, 16, 20, 8, function (g) { ell(g, 20, 8, 19, 6, 0x3a7a9a, 0.9); ell(g, 18, 7, 13, 4, 0x7acdd8, 0.9); ell(g, 15, 6, 6, 2, 0xe8fbff, 0.8); }, false); }

  // =====================================================================================================
  // v16 restyle: residents and creatures in the village's own sprite style.
  // Residents: bodies from GW.Sprites._drawChar (as js/island-life.js), cold-weather colours, small finishing passes.
  // Creatures: the part-and-finish pixel buffer of js/creatures.js (auto shading by part order + soft dark outline).
  // =====================================================================================================
  var PDARK = 0x2b1c30;
  function punpack(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function pmix(a, b, t) { var A = punpack(a), B = punpack(b); return (Math.round(A[0] + (B[0] - A[0]) * t) << 16) | (Math.round(A[1] + (B[1] - A[1]) * t) << 8) | Math.round(A[2] + (B[2] - A[2]) * t); }
  function pshade(c, k) { var a = punpack(c); return pmix((Math.round(a[0] * k) << 16) | (Math.round(a[1] * k) << 8) | Math.round(a[2] * k), 0x2a3458, (1 - k) * 0.45); }
  function plight(c, t) { return pmix(c, 0xf4fbff, t); }
  function Pix(w, h) { this.w = w; this.h = h; this.id = 1; this.p = new Array(w * h).fill(null); this.k = new Int16Array(w * h); this.f = new Uint8Array(w * h); }
  Pix.prototype.part = function () { this.id++; return this; };
  Pix.prototype.set = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; this.p[i] = c; this.k[i] = this.id; this.f[i] = 0; };
  Pix.prototype.px = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; if (this.p[i] === null) this.k[i] = this.id; this.p[i] = c; this.f[i] = 1; };
  Pix.prototype.rect = function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c); };
  Pix.prototype.ell = function (cx, cy, rx, ry, c) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.set(x, y, c);
    }
  };
  Pix.prototype.line = function (x0, y0, x1, y1, c, fixed) {
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (fixed) this.px(x, y, c); else this.set(x, y, c); }
  };
  Pix.prototype.poly = function (pts, c) {
    var y0 = Infinity, y1 = -Infinity, i;
    pts.forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (var y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      var xs = [], Y = y + 0.5;
      for (i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= Y && b[1] > Y) || (b[1] <= Y && a[1] > Y)) xs.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) for (var x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.set(x, y, c);
    }
  };
  Pix.prototype.finish = function (noOutline) {
    var W = this.w, H = this.h, src = this.p, K = this.k, F = this.f, out = src.slice(), x, y, i, c, k;
    function kid(a, b) { return (a < 0 || b < 0 || a >= W || b >= H || src[b * W + a] === null) ? 0 : K[b * W + a]; }
    function col(a, b) { return (a < 0 || b < 0 || a >= W || b >= H) ? null : src[b * W + a]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; c = src[i]; if (c === null || F[i]) continue; k = K[i];
      var u = kid(x, y - 1), l = kid(x - 1, y), r = kid(x + 1, y), d = kid(x, y + 1), lit = u < k || l < k, dark = r < k || d < k;
      if (u > k) c = pshade(c, dark ? 0.72 : 0.84); else if (lit && !dark) c = plight(c, 0.24); else if (dark && !lit) c = pshade(c, 0.74);
      out[i] = c;
    }
    if (!noOutline) for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (src[y * W + x] !== null) continue;
      var nb = col(x, y + 1); if (nb === null) nb = col(x + 1, y); if (nb === null) nb = col(x - 1, y); if (nb === null) nb = col(x, y - 1);
      if (nb !== null) out[y * W + x] = pmix(pshade(nb, 0.42), PDARK, 0.55);
    }
    this.p = out; return this;
  };
  function pixToCanvas(bufs, w, h, mirror) {           // frames side by side; mirror = flip each frame horizontally
    var o = IA.cnv(w * bufs.length, h), img = o.g.createImageData(w * bufs.length, h), d = img.data;
    bufs.forEach(function (b, f) {
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue;
        var dx = mirror ? w - 1 - x : x, q = (y * w * bufs.length + f * w + dx) * 4;
        d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255;
      }
    });
    o.g.putImageData(img, 0, 0); return o;
  }

  // ---------- residents: village bodies (GW.Sprites._drawChar), Rimeveil clothes ----------
  var CFW = 26, CFH = 36, CDIRS = ['down', 'up', 'left', 'right'];
  var CHARS = {
    // a lantern-keeper in a teal knit cap and thick coat with a gold scarf; carries her lantern (the knit build's own lantern)
    'orla-wick': { id: 'rim-orla', style: 'knit', hat: 0x2a7f8c, coat: 0x1f6a78, skin: 0xecd2bc, hair: 0xe8eef6, accent: 0xf0c040, pants: 0x2c3a5a, shoe: 0x3a2a3a, noStache: true },
    // a scout in a fox-fur capelet and hood (the wide hat is swapped for the hood + ears below), satchel, fox tail
    'sable-fox': { id: 'rim-sable', style: 'witch', hat: 0xd8743a, coat: 0x6a4a5a, skin: 0xf0cdb0, hair: 0x6a2e22, accent: 0xf6ead6, pants: 0x3a2e44, shoe: 0x2a1e28, fox: true },
    // the glacier elder: an ice-pale hooded robe, a long frost-white beard
    'elder-hoarwen': { id: 'rim-hoarwen', style: 'hood', hat: 0xbcdcee, coat: 0x6aa2cc, skin: 0xe6c8b4, hair: 0xf4faff, accent: 0x9ff0ff, shoe: 0x4e5a7a },
    // the innkeeper: a cook's cap, an ember-red dress, warm gold trim
    'mabry-cinder': { id: 'rim-mabry', style: 'toque', hat: 0xf6f2ea, coat: 0xb4503a, skin: 0xe2b896, hair: 0x6b4126, accent: 0xe8b84a, shoe: 0x45281a },
    // v19: the lake folk. A skating grandmother in a lilac bonnet and white skating boots
    'granny-floe': { id: 'rim-floe', style: 'sun', hat: 0xb07ac8, coat: 0x3f8aa6, skin: 0xf0d0bc, hair: 0xf2f4fa, accent: 0xe86a8a, pants: 0x2c3a5a, shoe: 0xe8eef6 },
    // an ice-fisher in a mustard sou'wester and a navy oilskin
    'sten-holloway': { id: 'rim-sten', style: 'souwester', hat: 0xe0a83a, coat: 0x2c4a6e, skin: 0xd8a888, hair: 0x8a5a3a, accent: 0xd04a3a, pants: 0x3a3044, shoe: 0x2a1e28 },
    // a child who waits up for the aurora: a mint cap, a violet coat, a gold scarf
    'lumi': { id: 'rim-lumi', style: 'cap', hat: 0x4ac0a0, coat: 0x8a6ad0, skin: 0xf2d4bc, hair: 0x2a2030, accent: 0xf0c040, pants: 0x3a4a7a, shoe: 0x4a3830 }
  };
  function charBuf(ch, anim, dir, f) { return GW.Sprites._drawChar(ch, { anim: anim, dir: dir, f: f }); }
  function diffMask(a, b) { var m = []; for (var i = 0; i < a.p.length; i++) m.push(a.p[i] !== b.p[i]); return m; }
  function outlineAdd(b, added, base) {        // soft dark outline around newly painted pixels (only into empty pixels)
    var W = b.w, H = b.h, nu = [];
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = y * W + x; if (b.p[i] !== null) continue;
      var nb = null;
      [[0, 1], [1, 0], [-1, 0], [0, -1]].some(function (o) { var xx = x + o[0], yy = y + o[1]; if (xx < 0 || yy < 0 || xx >= W || yy >= H) return false; var j = yy * W + xx; if (added[j]) { nb = b.p[j]; return true; } return false; });
      if (nb !== null) nu.push([i, pmix(pshade(nb, 0.42), PDARK, 0.55)]);
    }
    nu.forEach(function (q) { b.p[q[0]] = q[1]; });
  }
  function charFrame(ch, anim, dir, f) {
    var b = charBuf(ch, anim, dir, f), W = b.w, H = b.h, x, y, i;
    if (ch.noStache && dir !== 'up') {                // the knit build wears a moustache: paint it back to skin for Orla
      var hairAlt = {}; for (var k1 in ch) hairAlt[k1] = ch[k1]; hairAlt.hair = ch.skin;
      var hatAlt = {}; for (var k2 in ch) hatAlt[k2] = ch[k2]; hatAlt.hat = 0x00ff00;
      var nb2 = charBuf(hairAlt, anim, dir, f), hb = charBuf(hatAlt, anim, dir, f), hm = diffMask(b, hb), am = diffMask(b, nb2), bottom = -1;
      for (i = 0; i < hm.length; i++) if (hm[i]) bottom = Math.max(bottom, Math.floor(i / W));
      if (bottom >= 0) for (i = 0; i < am.length; i++) if (am[i] && Math.floor(i / W) >= bottom + 5) b.p[i] = nb2.p[i];
    }
    if (ch.fox) {                                     // swap the wide hat for a fox-fur hood with ears; add a tail
      var alt = {}; for (var k3 in ch) alt[k3] = ch[k3]; alt.hat = 0x00ff00; alt.accent = 0xff00ff;
      var vb = charBuf(alt, anim, dir, f), dm = diffMask(b, vb), cnt = {}, best = -1, bestN = 0, Hh;
      for (i = 0; i < dm.length; i++) if (dm[i]) { y = Math.floor(i / W); cnt[y] = (cnt[y] || 0) + 1; }
      for (var yy in cnt) if (+yy < 22 && cnt[yy] > bestN) { bestN = cnt[yy]; best = +yy; }
      Hh = best - 2;
      var FUR = 0xd8743a, FURD = 0xa8502a, FURL = 0xf0a060, TIP = 0x3a2a3a, IN = 0xf2c8a8, CREAM = 0xf6ead6;
      var added = new Array(W * H).fill(false), erased = new Array(W * H).fill(false), mir = dir === 'left';
      function X(x) { return mir ? W - 1 - x : x; }
      if (best > 0) {
        for (i = 0; i < W * H; i++) { y = Math.floor(i / W); if (y <= Hh + 4 && (dm[i] || y <= Hh)) { if (b.p[i] !== null) erased[i] = true; b.p[i] = null; } }
      }
      function fput(px, py, c) { if (px < 0 || py < 0 || px >= W || py >= H) return; var j = py * W + px; b.p[j] = c; added[j] = true; }
      function putBehind(px, py, c) { if (px < 0 || py < 0 || px >= W || py >= H) return; var j = py * W + px; if (b.p[j] !== null && !added[j]) return; b.p[j] = c; added[j] = true; }
      function spanH(yv, a0, a1, c) { for (var xx = a0; xx <= a1; xx++) fput(X(xx), yv, c); }
      function symH(yv, halves, c) { for (var q = 0; q < halves.length; q++) if (halves[q]) spanH(yv + q, 13 - halves[q], 13 + halves[q] - 1, c); }
      function rowsH(yv, spans, c) { for (var q = 0; q < spans.length; q++) if (spans[q]) spanH(yv + q, spans[q][0], spans[q][1], c); }
      if (best > 0) {
        var hood = new Array(W * H).fill(false), pre = added.slice();
        var H2 = Hh;
        if (dir === 'up') symH(H2 - 2, [3, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5, 4, 3, 2, 1], FUR);
        else if (dir === 'down') { symH(H2 - 2, [3, 5, 6, 7, 7], FUR); rowsH(H2 + 3, [[6, 7], [6, 7], [6, 6], [6, 6], [6, 7], [6, 8]], FUR); rowsH(H2 + 3, [[18, 19], [18, 19], [19, 19], [19, 19], [18, 19], [17, 19]], FUR); }
        else rowsH(H2 - 2, [[9, 15], [7, 17], [6, 18], [6, 19], [6, 19], [6, 13], [6, 12], [5, 12], [5, 12], [5, 12], [4, 13], [4, 14], [5, 12], [6, 10]], FUR);
        for (i = 0; i < W * H; i++) if (added[i] && !pre[i]) hood[i] = true;
        for (i = 0; i < W * H; i++) if (hood[i]) {                      // simple fur shading: lit top-left, dark right
          x = i % W; y = Math.floor(i / W);
          var rN = x + (mir ? -1 : 1), up2 = y - 1;
          if (rN < 0 || rN >= W || !hood[y * W + rN]) b.p[i] = FURD; else if (up2 < 0 || !hood[up2 * W + x]) b.p[i] = FURL;
        }
        if (dir === 'down') { spanH(H2 + 2, 8, 17, CREAM); spanH(H2 + 3, 9, 16, ch.hair); }
        else if (dir !== 'up') spanH(H2 + 2, 14, 19, CREAM);
        function ear(ex, inner) { fput(X(ex + 1), H2 - 6, TIP); fput(X(ex), H2 - 5, FUR); fput(X(ex + 1), H2 - 5, TIP); fput(X(ex + 2), H2 - 5, FURD); fput(X(ex), H2 - 4, FUR); fput(X(ex + 1), H2 - 4, inner ? IN : FUR); fput(X(ex + 2), H2 - 4, FURD); fput(X(ex), H2 - 3, FUR); fput(X(ex + 1), H2 - 3, inner ? IN : FUR); fput(X(ex + 2), H2 - 3, FURD); }
        if (dir === 'left' || dir === 'right') { ear(8, false); ear(11, true); } else { ear(8, dir === 'down'); ear(15, dir === 'down'); }
      }
      // the tail: behind the body (sides, front) or over the back
      var sway = anim === 'walk' ? [0, 1, 1, 0, -1, -1][f % 6] : (anim === 'idle' && f === 1 ? 1 : 0), ty;
      if (dir === 'up') {
        for (ty = 0; ty < 9; ty++) { var wdt = ty < 2 ? 2 : ty < 6 ? 4 : 3, cx = 13 + (ty > 3 ? sway : 0); for (x = 0; x < wdt; x++) fput(cx - (wdt >> 1) + x, 22 + ty, ty > 6 ? CREAM : x === wdt - 1 ? FURD : FUR); }
      } else if (dir === 'down') {
        for (ty = 0; ty < 8; ty++) { var wd = ty < 2 ? 2 : 3; for (x = 0; x < wd; x++) putBehind(19 + Math.floor(ty / 3) + x + sway, 21 + ty, ty > 5 ? CREAM : x === wd - 1 ? FURD : FUR); }
      } else {
        var dirX = dir === 'right' ? -1 : 1, bx = dir === 'right' ? 8 : 17;
        for (ty = 0; ty < 8; ty++) { var off = Math.round(ty * 0.7) + (ty > 3 ? sway : 0), wd2 = ty < 2 ? 2 : 3; for (x = 0; x < wd2; x++) putBehind(bx + dirX * (off + x), 20 + ty - Math.floor(ty / 4), ty > 5 ? CREAM : x === wd2 - 1 ? FURD : FUR); }
      }
      // re-outline: around the new fur, and where the old hat was cleared away
      var nu = [];
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        i = y * W + x; if (b.p[i] !== null) continue;
        var src2 = null, near = erased[i];
        [[0, 1], [1, 0], [-1, 0], [0, -1]].forEach(function (o) { var xx = x + o[0], y3 = y + o[1]; if (xx < 0 || y3 < 0 || xx >= W || y3 >= H) return; var j = y3 * W + xx; if (b.p[j] === null) return; if (added[j] || erased[j] || near) { if (src2 === null) src2 = b.p[j]; } });
        if (src2 !== null) nu.push([i, pmix(pshade(src2, 0.42), PDARK, 0.55)]);
      }
      nu.forEach(function (q) { b.p[q[0]] = q[1]; });
    }
    return b;
  }
  var CSPECS = [{ key: 'idle', n: 3, seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], ms: 333 }, { key: 'walk', n: 6, ms: 100 }];
  function charSheet(id) {
    var ch = CHARS[id], names = [], bufs = [];
    CSPECS.forEach(function (sp) { CDIRS.forEach(function (dir) { for (var f = 0; f < sp.n; f++) { bufs.push(charFrame(ch, sp.key, dir, f)); names.push(sp.key + '-' + dir + '-' + f); } }); });
    var o = pixToCanvas(bufs, CFW, CFH, false);
    return { c: o.c, names: names, fw: CFW, fh: CFH };
  }
  function charOK() { return !!(GW.Sprites && typeof GW.Sprites._drawChar === 'function'); }
  function dirOfMove(dx, dy) { var sx = dx - dy, sy = dx + dy; if (Math.abs(sx) >= Math.abs(sy)) return sx >= 0 ? 'right' : 'left'; return sy >= 0 ? 'down' : 'up'; }

  // ---------- the Rime Hart: a frost cousin of the Moon Stag (stockier, ice-crystal antlers, frosted fringe) ----------
  // drawn facing right in creatures.js style, mirrored into the realm's facing-left sheet. 40x34, ground row 32.
  var HART = 0xd8ecf6, HARTD = 0x9cc0da, HARTL = 0xffffff, HANT = 0xc4f4ff, HANTD = 0x7cc6e6, HHOOF = 0x4e5f86, HMANE = 0xeaf8ff;
  function drawHart(b, pose, f) {
    var walk = pose === 'walk', graze = pose === 'graze', wi = f % 4, step = walk ? [2, 0, -2, 0][wi] : 0, lift = walk ? [0, 2, 0, 2][wi] : 0, bob = walk && (wi & 1) ? 1 : 0, GY = 32;
    var Hd = graze ? { x: 32, y: 24 + (f === 1 ? 1 : 0) } : { x: 30, y: 9 + (pose === 'stand' && f === 1 ? 1 : 0) }, i;
    function leg(x, top, dx, up, c) { for (var y = top; y < GY - up; y++) { var k = (y - top) / (GY - top), xx = x + Math.round(dx * k); b.set(xx, y, c); if (y < GY - 5) b.set(xx + 1, y, c); } b.rect(x + Math.round(dx), GY - up - 1, 2, 2, HHOOF); }
    b.part(); leg(10 + step * 0.5, 22, -step * 0.4, lift && wi === 1 ? 2 : 0, HARTD); leg(23 - step * 0.5, 22, step * 0.4, lift && wi === 3 ? 2 : 0, HARTD);
    b.part(); b.ell(5, 16 + bob, 2.4, 2.8, HARTL);                                                                      // tail tuft
    b.part(); b.ell(16.5, 18 + bob, 10, 5, HART); b.ell(17, 20.5 + bob, 7, 1.8, 0xeef8fc);
    [[10, 16], [14, 15], [18, 17], [22, 15], [12, 19]].forEach(function (p) { b.px(p[0], p[1] + bob, 0xbfe6ff); b.px(p[0] + 1, p[1] + bob, HARTL); });   // frost spots
    for (i = 0; i < 6; i++) b.px(10 + i * 2, 23 + bob + (i % 2), HMANE);                                               // frosted belly fringe
    b.part(); leg(8 - step * 0.5, 22, step * 0.4, lift && wi === 3 ? 2 : 0, HART); leg(21 + step * 0.5, 22, -step * 0.4, lift && wi === 1 ? 2 : 0, HART);
    b.part(); b.poly([[20, 17 + bob], [25, 14 + bob], [Hd.x + 2, Hd.y + 4], [Hd.x - 3, Hd.y + 6]], HART);
    b.part(); for (i = 0; i < 5; i++) b.ell(22 + (Hd.x - 25) * i / 5, 15 + bob + (Hd.y - 13) * i / 5, 1.5, 2, i % 2 ? HMANE : 0xd4eefc);   // frosty mane
    b.part(); b.ell(Hd.x + 1, Hd.y + 2, 3.8, 3, HART);
    b.part(); b.ell(Hd.x + 5, Hd.y + 3.5, 2.8, 1.9, 0xf0f8fc); b.px(Hd.x + 7, Hd.y + 3, 0x2e3a5a);
    b.px(Hd.x + 2, Hd.y + 1, 0x2b2140); b.px(Hd.x + 2, Hd.y + 2, 0x2b2140); b.px(Hd.x + 2, Hd.y + 1, 0xffffff);
    b.part(); b.poly([[Hd.x - 2, Hd.y], [Hd.x - 6, Hd.y - 2], [Hd.x - 1, Hd.y + 2]], HARTD); b.px(Hd.x - 4, Hd.y - 1, 0xbfe0f4);
    function ant(x0, y0, c, sc) {                                                                                       // crystal antler: a beam with faceted points
      b.part();
      b.line(x0, y0, x0 - 1, y0 - 4 * sc, c); b.line(x0 - 1, y0 - 4 * sc, x0 - 1, y0 - 8 * sc, c);
      b.line(x0 - 1, y0 - 3 * sc, x0 + 3, y0 - 6 * sc, c); b.line(x0 - 1, y0 - 6 * sc, x0 - 5, y0 - 8 * sc, c);
      [[x0 + 3, y0 - 6 * sc], [x0 - 5, y0 - 8 * sc], [x0 - 1, y0 - 8 * sc]].forEach(function (p) { b.px(p[0], p[1], HARTL); b.px(p[0], p[1] - 1, 0x9ff0ff); });
    }
    ant(Hd.x - 2, Hd.y - 1, HANTD, 0.9); ant(Hd.x + 1, Hd.y - 1, HANT, 1);
  }
  function hartSheetPix() {
    var spec = [['stand', 0], ['stand', 1], ['walk', 0], ['walk', 1], ['walk', 2], ['walk', 3], ['graze', 0], ['graze', 1]], bufs = spec.map(function (s) { var b = new Pix(40, 34); drawHart(b, s[0], s[1]); return b.finish(); });
    var o = pixToCanvas(bufs, 40, 34, true);
    return { c: o.c, names: ['s0', 's1', 'w0', 'w1', 'w2', 'w3', 'g0', 'g1'], fw: 40, fh: 34 };
  }

  // ---------- the Glacier Whale: frozen mid-leap on a floe (116x76), creatures.js shading ----------
  function paintWhalePix(awake) {
    var b = new Pix(116, 76), i, n = 90, pts = [];
    function curve(t) { return [(1 - t) * (1 - t) * 18 + 2 * (1 - t) * t * 30 + t * t * 92, (1 - t) * (1 - t) * 58 + 2 * (1 - t) * t * 4 + t * t * 20]; }
    function rad(t) { return t < 0.12 ? 1.4 + t * 18 : t < 0.7 ? 3.6 + Math.sin((t - 0.12) / 0.58 * Math.PI) * 7.6 : 3.6 + (1 - (t - 0.7) / 0.3) * 6.5 + 2 * Math.sin((t - 0.7) * 6); }
    for (i = 0; i <= n; i++) pts.push(curve(i / n));
    b.part(); b.ell(56, 66, 49, 8.5, 0x8cc2dc);                                                                         // the floe
    b.part(); b.ell(55, 64, 46, 7, 0xd4eef8); b.ell(52, 62, 28, 2.6, 0xf0fbff);
    b.part(); var tail = pts[0];
    b.ell(tail[0] - 5, tail[1] - 6, 7, 2.4, 0x3a6a9c); b.ell(tail[0] + 5, tail[1] - 9, 7, 2.4, 0x3a6a9c);                  // flukes
    b.part(); for (i = 0; i <= n; i++) { var p = pts[i], r = rad(i / n); b.ell(p[0], p[1], r, r, 0x4a7eb2); }              // body
    b.part(); for (i = 8; i <= n; i++) { var q = pts[i], r2 = rad(i / n); if (r2 > 3) b.ell(q[0] + 1.8, q[1] + 2.6, r2 * 0.52, r2 * 0.52, 0xe2eef8); }   // pale belly
    for (i = 10; i < 80; i += 5) { var q3 = pts[i], r4 = rad(i / n); b.px(q3[0] + r4 * 0.45, q3[1] + r4 * 0.6, 0xb4c8dc); b.px(q3[0] + r4 * 0.45 + 1, q3[1] + r4 * 0.6, 0xb4c8dc); }   // throat grooves
    b.part(); b.ell(64, 32, 6, 2.2, 0x3a6a9c);                                                                           // flipper
    var hd = pts[n];
    b.line(hd[0] - 9, hd[1] + 3, hd[0], hd[1] + 3, 0x22304e, true);                                                      // mouth line
    if (awake) { b.px(hd[0] - 3, hd[1] - 1, 0xffffff); b.px(hd[0] - 2, hd[1] - 1, 0xffffff); b.px(hd[0] - 2, hd[1], 0x22304e); b.px(hd[0] - 3, hd[1], 0x22304e); b.px(hd[0] - 6, hd[1] + 5, 0xf2a0b8); b.px(hd[0] - 5, hd[1] + 5, 0xf2a0b8); }
    else { b.px(hd[0] - 4, hd[1], 0x22304e); b.px(hd[0] - 3, hd[1], 0x22304e); b.px(hd[0] - 2, hd[1] + 1, 0x22304e); }
    for (i = 0; i < 16; i++) b.px(12 + i * 6, 72 + (i % 3), 0x9ccfe4);                                                   // floe icicles
    b.finish();
    var rr = rng(5);
    if (!awake) {                                                                                                         // the frost that holds it: a glassy glaze and icicles
      for (i = 0; i < b.p.length; i++) { var c = b.p[i]; if (c === null) continue; var y = Math.floor(i / 116); if (y < 58 && h2(i, 3) > 0.6) b.p[i] = pmix(c, 0xe8f8ff, 0.35); }
      for (i = 0; i < 12; i++) { var pp = pts[(rr() * n) | 0], ix = Math.round(pp[0] + (rr() - 0.5) * 8), iy = Math.round(pp[1] + 5 + rr() * 3), L = 2 + ((rr() * 4) | 0); for (var k = 0; k < L; k++) { var j = (iy + k) * 116 + ix; if (iy + k < 76 && ix >= 0 && ix < 116) b.p[j] = k === L - 1 ? 0xffffff : 0xcfeaf6; } }
    }
    for (i = 0; i < 16; i++) { var sp = pts[(rr() * n) | 0], sx = Math.round(sp[0] + (rr() - 0.5) * 9), sy = Math.round(sp[1] + (rr() - 0.5) * 9); if (sx >= 0 && sx < 116 && sy >= 0 && sy < 76 && b.p[sy * 116 + sx] !== null) b.p[sy * 116 + sx] = 0xffffff; }
    return pixToCanvas([b], 116, 76, false).c;
  }

  // ---------- ice moths (11x9, two wing frames) and snow-wisps (14x16, three drift frames) ----------
  function mothPix(f) {
    var b = new Pix(11, 9);
    b.part(); if (f === 0) { b.ell(3, 4, 2.6, 2.6, 0xcfeaf6); b.ell(8, 4, 2.6, 2.6, 0xcfeaf6); } else { b.ell(3.5, 3.5, 1.6, 2.8, 0xcfeaf6); b.ell(7.5, 3.5, 1.6, 2.8, 0xcfeaf6); }
    b.px(3, 4, 0x86b8d4); b.px(8, 4, 0x86b8d4); b.px(2, 3, 0xffffff); b.px(9, 3, 0xffffff);
    b.part(); b.rect(5, 2, 1, 5, 0x5a7aa0); b.px(4, 1, 0x5a7aa0); b.px(6, 1, 0x5a7aa0);
    b.finish();
    return pixToCanvas([b], 11, 9, false).c;
  }
  function wispPix(f) {
    var b = new Pix(14, 16), sw = [0, 1, -1][f], up = [0, -1, 0][f];
    b.part(); b.ell(7, 9 + up, 5.2, 4.6, 0xcfe6f6); b.ell(4 + sw, 12 + up, 2.6, 2.2, 0xcfe6f6); b.ell(10 - sw, 12.5 + up, 2.4, 2, 0xcfe6f6); b.ell(7 + sw, 4.5 + up, 2.4, 2.2, 0xcfe6f6);
    b.part(); b.ell(6.6, 8.4 + up, 3.6, 3.2, 0xf6fcff);
    b.px(5, 9 + up, 0x2e3a64); b.px(9, 9 + up, 0x2e3a64); b.px(7, 11 + up, 0x6a80b8); b.px(4, 10 + up, 0xf2c0d0); b.px(10, 10 + up, 0xf2c0d0);
    b.px(1, 6 - up, 0xe8f8ff); b.px(12, 4 + up, 0xe8f8ff);
    b.finish();
    return b;
  }
  function wispSheet() { var o = pixToCanvas([wispPix(0), wispPix(1), wispPix(2)], 14, 16, false); return { c: o.c, names: ['f0', 'f1', 'f2'], fw: 14, fh: 16 }; }

  // ---------- folk: 16x28 art px, facing left, feet on the bottom row. frames: idle 0/1, walk 0..3 ----------
  function paintFolk(c, anim, f) {
    var o = IA.cnv(16, 28), g = o.g, R = IA.R, walk = anim === 'walk', st = walk ? f % 4 : 0, bob = !walk && f === 1 ? 1 : 0;
    var swing = walk ? [0, 2, 0, -2][st] : 0, lift = walk ? [0, 1, 0, 1][st] : 0;
    if (c.kind === 'fox') {
      R(g, 6 - swing, 22 - lift, 2, 6 + lift, c.sock); R(g, 9 + swing, 22, 2, 6, c.sock);                                      // legs
      var tw = walk ? [0, 1, 0, -1][st] : (bob ? 1 : 0);
      R(g, 11, 15 + tw, 4, 8, c.fur); R(g, 13, 14 + tw, 3, 5, c.fur); R(g, 14, 13 + tw, 2, 2, 0xfff4e6);                          // bushy tail
      R(g, 5, 13 + bob, 7, 9, c.fur); R(g, 5, 17 + bob, 3, 5, 0xfff4e6);                                                         // body, pale chest
      R(g, 4, 12 + bob, 9, 2, c.scarf); R(g, 11, 13 + bob, 2, 5, c.scarf); R(g, 11, 17 + bob, 2, 1, 0xf0c040);                    // scarf and its tail
      R(g, 4, 5 + bob, 7, 7, c.fur); R(g, 2, 8 + bob, 4, 4, 0xfff4e6); R(g, 2, 8 + bob, 1, 2, 0x2a1a22);                        // head, muzzle, nose
      R(g, 5, 2 + bob, 3, 4, c.fur); R(g, 9, 2 + bob, 3, 4, c.fur); R(g, 5, 2 + bob, 3, 2, 0x3a2a3a); R(g, 9, 2 + bob, 3, 2, 0x3a2a3a);  // ears
      R(g, 5, 8 + bob, 1, 1, 0x1b2a44);
      R(g, 8, 14 + bob, 2, 6, c.fur); R(g, 8 + (walk ? swing : 0), 19 + bob, 2, 2, 0xfff4e6);                                      // arm
    } else if (c.kind === 'elder') {
      R(g, 3, 13 + bob, 10, 15 - bob, c.coat); R(g, 3, 13 + bob, 2, 15 - bob, c.coat2); R(g, 3, 26, 10, 2, c.hem);                  // long robe to the ground
      R(g, 7, 15, 3, 10, c.trim, 0.55); R(g, 4, 19 + bob, 8, 1, c.trim);
      R(g, 4, 4 + bob, 8, 9, c.hood); R(g, 5, 6 + bob, 5, 5, c.skin); R(g, 5, 7 + bob, 1, 1, 0x1b2a44); R(g, 4, 11 + bob, 5, 7, 0xf2fbff); R(g, 5, 17 + bob, 3, 2, 0xcfeaf6);   // hood, face, long frost beard
      R(g, 4, 3 + bob, 7, 2, c.hood);
      R(g, 13, 4, 1, 23, 0x8f5d36); R(g, 12, 1, 3, 4, 0x9ff0ff); R(g, 13, 0, 1, 1, 0xffffff); R(g, 12, 13 + bob, 2, 2, c.skin);        // staff with a crystal, hand
    } else {
      var lc = walk ? (st % 2) : 0;
      R(g, 6 - swing, 22 - lift, 2, 5 + lift, c.pants); R(g, 9 + swing, 22, 2, 5, c.pants); R(g, 5 - swing, 27, 3, 1, c.boot); R(g, 8 + swing, 27, 3, 1, c.boot);
      R(g, 4, 11 + bob, 8, c.coatLen, c.coat); R(g, 4, 11 + bob, 2, c.coatLen, c.coat2); R(g, 4, 17 + bob, 8, 1, c.trim);
      if (c.apron) { R(g, 4, 14 + bob, 4, 10, c.apron); R(g, 5, 15 + bob, 2, 1, 0xffffff); }
      R(g, 3 + (walk ? -swing : 0), 12 + bob, 2, 7, c.coat2); R(g, 11 - (walk ? -swing : 0), 12 + bob, 2, 7, c.coat);
      R(g, 3 + (walk ? -swing : 0), 18 + bob, 2, 2, c.skin); R(g, 11 - (walk ? -swing : 0), 18 + bob, 2, 2, c.skin);
      R(g, 5, 4 + bob, 6, 7, c.skin); R(g, 5, 7 + bob, 1, 1, 0x1b2a44); R(g, 4, 8 + bob, 1, 1, c.skin);
      if (c.hat === 'hood') { R(g, 4, 3 + bob, 8, 5, c.coat); R(g, 4, 3 + bob, 2, 9, c.coat); R(g, 5, 6 + bob, 5, 5, c.skin); R(g, 5, 7 + bob, 1, 1, 0x1b2a44); R(g, 3, 8 + bob, 2, 4, c.coat); }
      else if (c.hat === 'cap') { R(g, 4, 3 + bob, 8, 3, 0xf4f4fa); R(g, 5, 2 + bob, 6, 1, 0xf4f4fa); R(g, 3, 5 + bob, 1, 1, 0xf4f4fa); }
      R(g, 4, 2 + bob, 8, 2, c.hair); R(g, 10, 4 + bob, 2, 5, c.hair); if (c.bun) { R(g, 10, 0 + bob, 3, 3, c.hair); }
      if (c.lantern) {
        var lx = 2 - (walk ? Math.round(swing / 2) : 0);
        R(g, lx + 1, 16 + bob, 1, 3, 0x2c3e60); R(g, lx - 1, 19 + bob, 5, 5, 0x2c3e60); R(g, lx, 20 + bob, 3, 3, 0xffd86a); R(g, lx + 1, 21 + bob, 1, 1, 0xffffff);
      }
      if (c.broom) { R(g, 1, 8, 1, 19, 0x8f5d36); R(g, 0, 23, 3, 4, 0xd0b060); }
    }
    IA.outlinePx(o, OUTL);
    return o.c;
  }
  var LOOKS = {
    'orla-wick': { kind: 'folk', name: 'Orla Wick', role: 'Lantern-keeper', coat: 0x1f6a78, coat2: 0x2f8e96, trim: 0xf0c040, pants: 0x1c2840, boot: 0x3a2a3a, skin: 0xecd2bc, hair: 0xe8eef6, hat: 'hood', coatLen: 11, lantern: true },
    'sable-fox': { kind: 'fox', name: 'Sable', role: 'Frost-fox scout', fur: 0xe88a3a, sock: 0x2a1a22, scarf: 0x8a6ad0 },
    'elder-hoarwen': { kind: 'elder', name: 'Elder Hoarwen', role: 'Glacier elder', coat: 0x7ab0d8, coat2: 0x9cc8e6, hem: 0x4e82ac, trim: 0xf2fbff, hood: 0xcfeaf6, skin: 0xe6c8b4 },
    'mabry-cinder': { kind: 'folk', name: 'Mabry Cinder', role: 'Innkeeper', coat: 0xb4503a, coat2: 0xd0705a, trim: 0x6b4126, pants: 0x44587c, boot: 0x45281a, skin: 0xe2b896, hair: 0x6b4126, hat: 'cap', bun: true, apron: 0xf4f0e6, coatLen: 11 },
    'granny-floe': { kind: 'folk', name: 'Granny Floe', role: 'Figure-skating grandmother', coat: 0x3f8aa6, coat2: 0x5fa6c0, trim: 0xf2c8e0, pants: 0x2c3a5a, boot: 0xe8eef6, skin: 0xf0d0bc, hair: 0xf2f4fa, hat: 'cap', coatLen: 9 },
    'sten-holloway': { kind: 'folk', name: 'Sten Holloway', role: 'Ice-fisher', coat: 0x2c4a6e, coat2: 0x3c6088, trim: 0xd04a3a, pants: 0x3a3044, boot: 0x2a1e28, skin: 0xd8a888, hair: 0x8a5a3a, hat: 'hood', coatLen: 11 },
    'lumi': { kind: 'folk', name: 'Lumi', role: 'Aurora-watcher (age seven and a half)', coat: 0x8a6ad0, coat2: 0xa88ae0, trim: 0xf0c040, pants: 0x3a4a7a, boot: 0x4a3830, skin: 0xf2d4bc, hair: 0x2a2030, hat: 'cap', coatLen: 8 }
  };
  function folkSheet(id) {
    var c = LOOKS[id], names = ['i0', 'i1', 'w0', 'w1', 'w2', 'w3'], o = IA.cnv(16 * names.length, 28);
    names.forEach(function (n, i) { o.g.drawImage(paintFolk(c, n[0] === 'w' ? 'walk' : 'idle', +n[1]), i * 16, 0); });
    return { c: o.c, names: names, fw: 16, fh: 28 };
  }

  // ---------- creatures ----------
  function paintHart(pose, f) {                                                 // 40x34, facing left. poses: stand, walk (f 0..3), graze (f 0..1)
    var o = IA.cnv(40, 34), g = o.g, R = IA.R, walk = pose === 'walk', graze = pose === 'graze', st = f % 4, bob = pose === 'stand' && f === 1 ? 1 : 0;
    var body = 0xcfe8f4, shade2 = 0x8cb8d8, dark = 0x3e5a80, hi = 0xffffff;
    var lg = walk ? [[-2, 0], [2, 1], [2, 0], [-2, 1]][st] : [0, 0];
    function leg(x, off, lift) { R(g, x + off, 22 - lift, 2, 11 + lift - 0, shade2); R(g, x + off, 32, 2, 2, dark); R(g, x + off, 22 - lift, 1, 10, body); }
    leg(10, walk ? lg[0] : 0, 0); leg(26, walk ? lg[0] : 0, 0); leg(14, walk ? -lg[0] : 0, walk && lg[1] ? 1 : 0); leg(22, walk ? -lg[0] : 0, walk && !lg[1] ? 1 : 0);
    ell(g, 21, 18 + bob, 13, 6.5, shade2); ell(g, 21, 17 + bob, 12, 5.6, body); ell(g, 19, 15 + bob, 7, 2, hi, 0.55);              // body
    ell(g, 33, 17 + bob, 3, 4, shade2);
    for (var i = 0; i < 6; i++) R(g, 31 - i * 3, 22 + bob, 2, 2 + (i % 2), 0xf2fbff);                                           // frosted belly fringe
    var hx = graze ? 4 : 5, hy = graze ? 22 : 8;                                                                                  // head
    if (graze) { R(g, 7, 17, 8, 7, body); R(g, 6, 22, 6, 4, shade2); R(g, 4, 25, 5, 4, body); R(g, 3, 28, 3, 2, dark); R(g, 6, 26, 1, 1, 0x1b2a44); }
    else { R(g, 9, 9 + bob, 7, 11, body); R(g, 9, 9 + bob, 2, 11, shade2); R(g, 3, 5 + bob, 9, 6, body); R(g, 3, 9 + bob, 4, 3, 0xe6f6fc); R(g, 2, 9 + bob, 2, 2, dark); R(g, 7, 6 + bob, 1, 1, 0x1b2a44); R(g, 8, 4 + bob, 2, 2, shade2); }
    var ay = graze ? 17 : 1 + bob, ax = graze ? 9 : 8, glow = 0x9ff0ff;                                                           // crystal antlers
    var br = [[0, 0, 1, -4], [1, -4, -1, -8], [1, -4, 4, -8], [3, -2, 6, -5], [-1, -1, -3, -4]];
    br.forEach(function (b) { IA.line(g, ax + b[0], ay + b[1] + 4, ax + b[2], ay + b[3] + 4, 0xe6f6fc); });
    [[ax - 1, ay - 4], [ax + 4, ay - 4], [ax + 6, ay - 1], [ax - 3, ay]].forEach(function (t) { R(g, t[0], t[1] + 4, 1, 1, glow); });
    if (!graze) { R(g, 34, 12 + bob, 3, 3, 0xf2fbff); R(g, 36, 11 + bob, 1, 2, 0xffffff); }                                       // tail tuft
    IA.outlinePx(o, OUTL);
    return o.c;
  }
  function hartSheet() {
    var spec = [['stand', 0], ['stand', 1], ['walk', 0], ['walk', 1], ['walk', 2], ['walk', 3], ['graze', 0], ['graze', 1]], names = ['s0', 's1', 'w0', 'w1', 'w2', 'w3', 'g0', 'g1'], o = IA.cnv(40 * 8, 34);
    spec.forEach(function (s, i) { o.g.drawImage(paintHart(s[0], s[1]), i * 40, 0); });
    return { c: o.c, names: names, fw: 40, fh: 34 };
  }
  function paintWhale(awake) {                                                  // 116x76: a whale frozen mid-leap on an ice floe
    var o = IA.cnv(116, 76), g = o.g, R = IA.R, i;
    ell(g, 56, 66, 50, 9, 0x5f93b8); ell(g, 56, 64, 48, 8, 0xbfe3f0); ell(g, 52, 62, 30, 3, 0xe6f6fc); ell(g, 70, 69, 36, 4, 0x3f6a92, 0.7);      // the floe
    for (i = 0; i < 16; i++) R(g, 12 + i * 6, 71 + (i % 3), 1, 2 + (i % 4), 0x8cc2dc);
    function curve(t) { var x = (1 - t) * (1 - t) * 18 + 2 * (1 - t) * t * 30 + t * t * 92, y = (1 - t) * (1 - t) * 58 + 2 * (1 - t) * t * 4 + t * t * 20; return [x, y]; }
    function rad(t) { return t < 0.12 ? 1.4 + t * 18 : t < 0.7 ? 3.6 + Math.sin((t - 0.12) / 0.58 * Math.PI) * 7.6 : 3.6 + (1 - (t - 0.7) / 0.3) * 6.5 + 2 * Math.sin((t - 0.7) * 6); }
    var pts = [], n = 90;
    for (i = 0; i <= n; i++) pts.push(curve(i / n));
    for (i = 0; i <= n; i++) { var p = pts[i], r = rad(i / n); disc(g, p[0], p[1], r, 0x2f5f8f); }
    for (i = 0; i <= n; i++) { var q = pts[i], r2 = rad(i / n); disc(g, q[0] - 1.1, q[1] - 1.5, r2 * 0.78, 0x4e86b8); }
    for (i = 0; i <= n; i++) { var q2 = pts[i], r3 = rad(i / n); disc(g, q2[0] + 1.6, q2[1] + 2.4, r3 * 0.55, 0xdceaf4); }                      // pale belly (down-right)
    for (i = 6; i < 80; i += 5) { var q3 = pts[i], r4 = rad(i / n); R(g, Math.round(q3[0] + r4 * 0.4), Math.round(q3[1] + r4 * 0.55), 2, 1, 0xb8cde0); }     // throat grooves
    var tail = pts[0];
    ell(g, tail[0] - 5, tail[1] - 6, 7, 2.2, 0x2f5f8f); ell(g, tail[0] + 5, tail[1] - 9, 7, 2.2, 0x2f5f8f); ell(g, tail[0] - 5, tail[1] - 7, 5, 1.2, 0x4e86b8); ell(g, tail[0] + 5, tail[1] - 10, 5, 1.2, 0x4e86b8);   // flukes
    ell(g, 64, 32, 6, 2, 0x2f5f8f); ell(g, 63, 31, 4, 1, 0x4e86b8);                                                                               // flipper
    var hd = pts[n];
    R(g, Math.round(hd[0] - 8), Math.round(hd[1] + 3), 9, 1, 0x1b2a44);                                                                              // the mouth line
    if (awake) { R(g, Math.round(hd[0] - 3), Math.round(hd[1] - 1), 3, 3, 0xffffff); R(g, Math.round(hd[0] - 2), Math.round(hd[1]), 2, 2, 0x1b2a44); R(g, Math.round(hd[0] - 6), Math.round(hd[1] + 4), 5, 1, 0xff9aa8); }
    else { R(g, Math.round(hd[0] - 4), Math.round(hd[1]), 3, 1, 0x1b2a44); R(g, Math.round(hd[0] - 4), Math.round(hd[1] + 1), 2, 1, 0x1b2a44, 0.4); }
    var rr = rng(5);                                                                                                                                 // the frost that holds it: glassy, icicles, sparkles
    if (!awake) {
      var id = g.getImageData(0, 0, 116, 76), d = id.data, k;
      for (k = 0; k < 116 * 76; k++) if (d[k * 4 + 3] > 200 && (h2(k, 3) > 0.62)) { d[k * 4] = Math.min(255, d[k * 4] + 70); d[k * 4 + 1] = Math.min(255, d[k * 4 + 1] + 80); d[k * 4 + 2] = Math.min(255, d[k * 4 + 2] + 70); }
      g.putImageData(id, 0, 0);
      for (i = 0; i < 14; i++) { var pp = pts[(rr() * n) | 0]; R(g, Math.round(pp[0] + (rr() - 0.5) * 8), Math.round(pp[1] + 4 + rr() * 4), 1, 2 + ((rr() * 5) | 0), 0xcfeaf6); }
    }
    for (i = 0; i < 18; i++) { var sp = pts[(rr() * n) | 0]; R(g, Math.round(sp[0] + (rr() - 0.5) * 9), Math.round(sp[1] + (rr() - 0.5) * 9), 1, 1, 0xffffff); }
    IA.outlinePx(o, OUTL);
    return o.c;
  }
  function artMoth(f) { return spr(9, 7, 4, 4, function (g) { var R = IA.R; if (f === 0) { R(g, 0, 1, 4, 4, 0xcfeaf6); R(g, 5, 1, 4, 4, 0xcfeaf6); R(g, 1, 2, 2, 2, 0x86b8d4); R(g, 6, 2, 2, 2, 0x86b8d4); R(g, 4, 1, 1, 5, 0x3e5a80); R(g, 0, 1, 1, 1, 0xffffff); R(g, 8, 1, 1, 1, 0xffffff); } else { R(g, 2, 0, 2, 5, 0xcfeaf6); R(g, 5, 0, 2, 5, 0xcfeaf6); R(g, 4, 0, 1, 6, 0x3e5a80); R(g, 2, 1, 1, 2, 0x86b8d4); R(g, 6, 1, 1, 2, 0x86b8d4); } }, false); }

  // =====================================================================================================
  // scene plumbing (one shared state object; everything the realm makes is registered so it can be hidden as a set)
  // =====================================================================================================
  var DEPTH = { ground: -1100, waterfx: -1050, decal: -880, shadow: -450, drift: 500000, egg: 800000, grade: 900000, win: 900050, pool: 900100, bloom: 900200, vignette: 900300, tag: 950015 };
  var S = { active: false, ready: false, listeners: [], scene: null, opts: {}, night: 0, dusk: 0, objs: [], zones: [], lights: [], glows: [], foundSet: {}, listeners2: [] };
  Rim.active = function () { return !!S.active; };
  Rim.ready = function () { return !!S.ready; };
  Rim.on = function (fn) { if (typeof fn === 'function' && S.listeners.indexOf(fn) < 0) S.listeners.push(fn); };
  function fire(ev) { S.listeners.slice().forEach(function (f) { try { f(ev); } catch (e) { warn('listener', e && e.message); } }); }
  Rim.nightK = function () { return S.night; };
  Rim._state = function () { return S; };
  var ART = {};
  function art(name, make) { return ART[name] || (ART[name] = make()); }
  function reg(o) { S.objs.push(o); return o; }
  function tex(key, canvas) {
    var sc = S.scene;
    if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, canvas); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
    return key;
  }
  function texSheet(key, sheet) {
    var sc = S.scene; tex(key, sheet.c);
    var T = sc.textures.get(key);
    sheet.names.forEach(function (n, i) { if (!T.has(n)) T.add(n, 0, i * sheet.fw, 0, sheet.fw, sheet.fh); });
    return key;
  }
  function put(name, Pp, gx, gy, dd, dy, dx) {
    var pos = iso(gx, gy), key = tex('rim-' + name, Pp.c);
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
      var im = sc.add.image(pos.x + (x - Pp.ax) * 2, pos.y - Pp.ay * 2, key, fn).setOrigin(0, 0).setScale(2).setDepth(d);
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
  function shadow(gx, gy, w, hgt) {
    var key = radialTex('rim-shadow', 96, [[0, 'rgba(6,12,30,0.62)'], [0.55, 'rgba(6,12,30,0.34)'], [1, 'rgba(6,12,30,0)']]);
    var p = iso(gx, gy), img = reg(S.scene.add.image(p.x + w * 0.12, p.y + w * 0.05, key).setDepth(DEPTH.shadow).setDisplaySize(w, w * 0.42).setAlpha(0.55));
    return img;
  }
  function glowImg(key, x, y, w, h, depthV, a) {
    return reg(S.scene.add.image(x, y, key).setBlendMode(BM('ADD')).setDepth(depthV).setDisplaySize(w, h).setAlpha(a == null ? 0 : a));
  }
  function dayState() {
    var t = S.getTime ? S.getTime() : 0.3; t = ((t % 1) + 1) % 1;
    var n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t), night = sstep(0.5, 0.9, n);
    var dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - night * 0.7);
    S.night = night; S.dusk = dusk; S.t = t;
  }

  // ---------- zones, tooltips ----------
  function zone(id, cx, cy, w, h, o) {
    var z = { id: id, x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2, area: w * h, label: o.label || '', lines: o.lines || [], act: o.act || null, egg: o.egg || null, pri: o.pri || 0, n: 0, dyn: !!o.dyn };
    S.zones.push(z); return z;
  }
  function moveZone(z, cx, cy, w, h) { z.x0 = cx - w / 2; z.y0 = cy - h / 2; z.x1 = cx + w / 2; z.y1 = cy + h / 2; }
  function zoneAtPoint(wx, wy) {
    var best = null;
    for (var i = 0; i < S.zones.length; i++) {
      var z = S.zones[i];
      if (z.off || wx < z.x0 || wx > z.x1 || wy < z.y0 || wy > z.y1) continue;
      if (!best || z.pri > best.pri || (z.pri === best.pri && z.area < best.area)) best = z;
    }
    return best;
  }
  function say(wx, wy, text) {
    var sc = S.scene;
    if (!sc || !sc.add || !sc.add.text) return null;
    if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } S.tip = null; }
    try {
      var t = sc.add.text(wx, wy, text, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#eefaff', backgroundColor: '#1d2f4e', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 250 } });
      t.setOrigin(0.5, 1).setDepth(DEPTH.tag + 5);
      S.tip = t;
      if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 3600, duration: 700, onComplete: function () { try { t.destroy(); } catch (e2) { /* gone */ } if (S.tip === t) S.tip = null; } });
      else if (sc.time) sc.time.delayedCall(4200, function () { try { t.destroy(); } catch (e3) { /* gone */ } });
      return t;
    } catch (e4) { return null; }
  }
  Rim.say = function (gx, gy, text) { var p = iso(gx, gy); return say(p.x, p.y - 40, text); };
  function setHover(z) {
    if (z === S.hov) return;
    S.hov = z;
    try { S.scene.game.canvas.style.cursor = z ? 'pointer' : ''; } catch (e) { /* ignore */ }
    if (S.hovTag) { try { S.hovTag.destroy(); } catch (e2) { /* gone */ } S.hovTag = null; }
    if (!z || !z.label || !S.scene.add || !S.scene.add.text) return;
    try { S.hovTag = S.scene.add.text((z.x0 + z.x1) / 2, z.y0 - 4, z.label, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#bff0ff', backgroundColor: '#1d2f4e', padding: { x: 7, y: 4 }, align: 'center' }).setOrigin(0.5, 1).setDepth(DEPTH.tag); } catch (e3) { /* fail soft */ }
  }
  function lineOf(z) { z.n = (z.n || 0) + 1; return z.lines[(z.n - 1) % z.lines.length]; }
  function sight(id) { if (S.sighted[id]) return; S.sighted[id] = true; if (S.opts.onSight) safe('onSight', function () { S.opts.onSight(id); }); }

  // =====================================================================================================
  // text
  // =====================================================================================================
  var EGG_DEFS = {
    'rim-thawed-teapot': 'Thawed out of the Great Rime: a teapot, still warm. A note on the lid says "Back in five minutes." The ice has opinions about how long ago that was.',
    'rim-ice-griffinwood': 'An ice cube holding a perfect tiny Griffinwood: fountain, keep, even a speck on the pier fishing. The speck waves at you.',
    'rim-do-not-lick': 'A frozen pole with a sign: "DO NOT LICK." Beneath it, a small, very specific, tongue-shaped lesson.',
    'rim-mitten-colony': 'A heap of lost mittens, slowly rearranging itself. The tag reads: "Population: 14. We prefer pairs."',
    'rim-hart-hoofprints': 'Frozen hoofprints that walk in a perfect circle, stop, and spell "THINKING" in the frost. Whoever made them is still at it.',
    'rim-aurora-box': 'A mailbox: "AURORA COMPLAINTS. Closed, it is the aurora\'s night off." Inside, one very polite green note.',
    'rim-gate-reflection': 'In the mirror-gate, your reflection steps through one second late, waves, and apologises to nobody in particular.',
    'rim-lake-grocery-eights': 'Figure eights on the ice that, read slowly, spell "MILK. TEA. MORE TEA. SOCKS." Granny Floe skates her shopping list so she cannot lose it.',
    'rim-lake-waving-fish': 'A fish under the ice waves a fin at you. It has been waving since the lake froze. Wave back; it has earned it.',
    'rim-aurora-snag': 'A ribbon of aurora snagged on a rime tree, flapping gently. It is waiting for someone to unhook it, and is too polite to ask.',
    'rim-shrine-offering': 'An offering bowl at the fox shrine: one biscuit, with three small bites out of it. A note: "It was like this when I got here. -F."',
    'rim-shrine-five-candles': 'Five candles burn in the fox shrine, one for every tail. The sixth niche waits with its wick neatly trimmed, like it knows something.'
  };
  var LINES = {
    gate: ['The mirror-gate hums. Your reflection is a little behind. It always is.', 'Brinehaven, backwards, one second late. The way home.'],
    inn: ['The Hollow Hearth Inn. The windows are warm and the door is warmer.', 'Smoke curls from the chimney in a shape that looks suspiciously like a toast.'],
    obs: ['The Aurora Observatory. The dome is glass, and it is very proud of itself.', 'A spyglass pokes from the dome slit, looking at the sky. Politely.'],
    rime: ['The Great Rime. Something inside is the colour of a very old kettle.', 'The ice is cold. The thing inside seems warm. Rudely warm.', 'It creaks, as if it were thinking about thawing, and decided to wait for more fire.'],
    lamp: ['A frost-lantern. The flame is cold, the glow is friendly.', 'The flame is blue-white and burns without heat. It has never once been jealous of the braziers.'],
    bench: ['A bench carved from one block of ice. A sign: "Please do not sit if you are the sort to melt."'],
    crystal: ['A crystal cluster. It hums when no one is listening.', 'Pretty, sharp, and slightly smug.'],
    tree: ['A rime tree: bare branches wearing their frost like a fine coat.', 'Every branch is tipped with a tiny, unbothered icicle.'],
    hole: ['An ice-fishing hole. The line goes down into the dark and comes back up with opinions.', 'A sign by the bucket: "CATCH OF THE DAY: patience."', 'The water in the hole is perfectly black and perfectly still. A fish looks up at you. You both pretend that did not happen.'],
    lbench: ['A bench facing the lake, for watching the aurora. The seat is warm. Nobody knows why. Nobody asks.', 'Carved into the armrest: "LUMI SAW IT FIRST."'],
    snag: ['A rime tree with a strip of green light caught in its branches, flapping like washing.', 'The aurora must have come down too low last night. Bits of it still hang about.']
  };
  var FOLK_LINES = {
    'orla-wick': ['The lanterns here burn cold, dear. The braziers burn warm. Guess which ones I am teaching to behave.', 'I trim the wick, the wick regrows. We have an understanding.', 'Light all five braziers and the Rime lets go of what it is holding. Or so the stories say.', 'Do not tap the mirror. It tells everyone.'],
    'sable-fox': ['Scouting. The floes drift when I am not looking, so I look harder.', 'There are three bridges. There were four. We do not discuss the fourth.', 'That whale pretends to sleep. I have seen it blink.', '*sniff* Toast. Mabry is making toast. Stay downwind.'],
    'elder-hoarwen': ['Riddle: I have a bed but never sleep, a mouth but never speak. What am I?', 'A river. A frozen one, here. Very rude, rivers.', 'Riddle: The more you feed me, the warmer I get; give me water and I am gone. What am I?', 'A fire. That is why we keep five.', 'Riddle: I walk on no legs, leave a trail, and am never in a hurry. What am I?', 'A glacier. Hello. That is me, mostly.'],
    'granny-floe': ['Eight, eight, eight. My knees say nine. My knees can mind their business.', 'I skate my shopping list so I cannot lose it. I can still forget to read it.', 'The fish under the ice cheer for my spins. Do not tell me they do not. I have seen them.', 'Seventy winters on these blades. The lake and I are on first-name terms.'],
    'sten-holloway': ['Caught nothing today. Caught nothing yesterday. Building up to something big.', 'You fish through ice for the quiet. The fish are a rumour.', 'One waved at me once. I waved back. Neither of us has mentioned it since.', 'Aurora fishing is best at night. Not for fish. For aurora.'],
    'lumi': ['The aurora comes out when you stop asking it to. I am VERY good at not asking.', 'The shrine has six candles. The fox has some tails. I am keeping count, out loud, all day.', 'Granny Floe says if I watch long enough the aurora will wave. It waved at Sten. Sten pretends it did not.', 'I am seven and a half. The half is the important part.'],
    'mabry-cinder': ['Soup is on. Soup is always on. Soup was on before the ice.', 'Mind the step. It is slippery. So is the second. The third is fine. Do not trust the third.', 'A copper for the toast, nothing for the company. Terrible business, wonderful life.', 'Cold outside, warm inside. That is the whole menu.']
  };
  var PLANS = {
    'orla-wick': { day: [{ s: 'gate-lamp', d: [14, 22], a: 'Trimming a wick that has never once burned down' }, { s: 'bridge-ab', d: [8, 14], a: 'Counting icicles on the bridge rail' }, { s: 'inn-front', d: [10, 16], a: 'Swapping lantern gossip at the inn' }],
      night: [{ s: 'plaza', d: [16, 26], a: 'Keeping watch over the Great Rime' }, { s: 'obs-door', d: [12, 18], a: 'Holding a lantern for the stargazers' }, { s: 'gate-lamp', d: [10, 16], a: 'Checking the mirror is behaving' }] },
    'sable-fox': { day: [{ s: 'ac-mid', d: [6, 10], a: 'Scouting the drifting floes' }, { s: 'c-west', d: [10, 16], a: 'Sniffing out the shore for news' }, { s: 'd-edge', d: [10, 16], a: 'Watching the glass isle for the Hart' }, { s: 'ridge', d: [8, 12], a: 'Counting bridges (still three)' }],
      night: [{ s: 'inn-warm', d: [20, 30], a: 'Warming paws by the inn wall, one ear on the wind' }, { s: 'plaza', d: [10, 14], a: 'Pretending not to guard the Great Rime' }] },
    'elder-hoarwen': { day: [{ s: 'bench', d: [20, 30], a: 'Telling the glacier it is rude to rush' }, { s: 'aurora-box', d: [10, 16], a: 'Reading the aurora complaints (there are none)' }],
      night: [{ s: 'obs-door', d: [24, 36], a: 'Watching the aurora; it is watching back' }, { s: 'bench', d: [14, 20], a: 'Humming a very slow song' }] },
    'mabry-cinder': { day: [{ s: 'inn-sweep', d: [12, 18], a: 'Sweeping frost off the step' }, { s: 'inn-front', d: [10, 14], a: 'Calling out the soup of the day' }, { s: 'inn-side', d: [8, 12], a: 'Airing a blanket that refuses to be aired' }],
      night: [{ k: 'in', s: 'inn-front', d: [26, 40], a: 'Banking the inn fire for the night' }] },
    'granny-floe': { day: [{ s: 'lake-skate', k: 'skate', d: [22, 32], a: 'Skating figure eights (it is her shopping list)' }, { s: 'lake-north', d: [8, 12], a: 'Catching her breath and pretending not to' }, { s: 'shrine-side', d: [6, 10], a: 'Dusting the fox shrine with her mitten' }],
      night: [{ s: 'lake-skate', k: 'skate', d: [16, 24], a: 'Skating under the aurora' }, { s: 'lake-north', d: [12, 18], a: 'Telling the aurora it is doing very well' }] },
    'sten-holloway': { day: [{ s: 'ice-hole', k: 'fish', face: 'left', d: [26, 38], a: 'Ice-fishing (the fish are not interested)' }, { s: 'lake-west', d: [6, 10], a: 'Carrying an empty bucket very proudly' }],
      night: [{ s: 'ice-hole', k: 'fish', face: 'left', d: [18, 26], a: 'Night-fishing by aurora light' }, { s: 'ridge', d: [12, 18], a: 'Telling the ridge about the one that got away' }] },
    'lumi': { day: [{ s: 'shrine-front', d: [8, 12], a: 'Counting the shrine candles, out loud' }, { s: 'aurora-watch', d: [10, 16], a: 'Waiting for the aurora (it is daytime)' }, { s: 'lake-west', d: [6, 10], a: 'Sliding on the ice, on purpose' }],
      night: [{ s: 'aurora-watch', d: [26, 38], a: 'Watching the aurora, mouth open' }, { s: 'shrine-front', d: [8, 12], a: 'Asking the fox shrine for a seventh tail' }] }
  };
  var SPOTS = {
    'arrival': [4, 9], 'gate-lamp': [5, 10], 'plaza': [9, 12], 'inn-front': [12, 8], 'inn-sweep': [7, 9], 'inn-side': [12, 10], 'inn-warm': [11, 7], 'bridge-ab': [13, 9], 'obs-door': [19, 10], 'bench': [17, 11],
    'aurora-box': [16, 7], 'ridge': [21, 9], 'ac-mid': [7, 15], 'c-west': [5, 19], 'd-edge': [21, 16], 'd-mid': [20, 18], 'd-north': [20, 16],
    'lake-west': [25, 10], 'shrine-front': [30, 10], 'shrine-side': [27, 10], 'lake-skate': [29, 13], 'lake-north': [31, 10], 'ice-hole': [32, 13], 'aurora-watch': [26, 13]   // v19: shelf E
  };
  Rim._spots = SPOTS;

  // =====================================================================================================
  // builders
  // =====================================================================================================
  function buildGround() {
    var sc = S.scene, G = paintGround(), b = G.b, i, o, r = rng(41);
    S.ground = reg(sc.add.image(b.x, b.y, tex('rim-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    var vt = IA.trim(G.glow); S.veins = reg(sc.add.image(b.x + vt.x * 2, b.y + vt.y * 2, tex('rim-veins', vt.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + 1).setBlendMode(BM('ADD')).setAlpha(0.5));
    S.LM = G.LM; S.gw = G.w; S.gh = G.h;
    // aurora: three slow ribbons laid over the black ice (additive), plus a pale veil
    var cols = [[64, 255, 170], [120, 110, 255], [60, 190, 255]];
    S.aurora = [];
    for (i = 0; i < 3; i++) {
      var key = 'rim-aur-' + i;
      if (!sc.textures.exists(key)) {
        var c = document.createElement('canvas'); c.width = 512; c.height = 96; var g = c.getContext('2d'), cc = cols[i];
        for (var s = 0; s < 36; s++) {
          var sx = s * 14, hh = 30 + 40 * (0.5 + 0.5 * Math.sin(s * 0.55 + i * 2.1)), gy = g.createLinearGradient(0, 48 - hh, 0, 48 + hh * 0.35);
          gy.addColorStop(0, 'rgba(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ',0)'); gy.addColorStop(0.55, 'rgba(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ',0.55)'); gy.addColorStop(1, 'rgba(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ',0)');
          g.fillStyle = gy; g.fillRect(sx, 48 - hh, 15, hh * 1.35);
        }
        g.globalCompositeOperation = 'destination-in';
        var gx2 = g.createLinearGradient(0, 0, 512, 0); gx2.addColorStop(0, 'rgba(0,0,0,0)'); gx2.addColorStop(0.2, 'rgba(0,0,0,1)'); gx2.addColorStop(0.8, 'rgba(0,0,0,1)'); gx2.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gx2; g.fillRect(0, 0, 512, 96);
        sc.textures.addCanvas(key, c);
      }
      var cx = OX + (i - 1) * 380, cy = 80 + i * 150;
      S.aurora.push({ img: reg(sc.add.image(cx, cy, key).setBlendMode(BM('ADD')).setDepth(DEPTH.waterfx + 2).setDisplaySize(1500, 300).setAlpha(0.2).setRotation(-0.12 + i * 0.07)), bx: cx, by: cy, ph: i * 2.1 });
    }
    // falling snow
    var flk = 'rim-flake';
    if (!sc.textures.exists(flk)) { o = IA.cnv(2, 2); IA.R(o.g, 0, 0, 2, 2, 0xffffff); tex(flk, o.c); }
    S.snow = [];
    for (i = 0; i < 46; i++) {
      var bx = b.x + 80 + r() * (b.w - 160), by = b.y + r() * b.h;
      S.snow.push({ img: reg(sc.add.image(bx, by, flk).setScale(1 + (r() > 0.7 ? 1 : 0)).setDepth(DEPTH.drift).setAlpha(0.55 + r() * 0.35)), bx: bx, by: by, ph: r() * 6.28, sp: 0.012 + r() * 0.022, amp: 6 + r() * 12 });
    }
  }

  function buildStructures() {
    var sc = S.scene, i, o;
    // the mirror gate
    var G = L.gate, gt = art('gate', artMirrorGate), gRect = { x0: G.gx - 0.6, y0: G.gy - 1.6, x1: G.gx, y1: G.gy + 1.6 };
    stripsOf('rim-gate', gt.c, gt, G.gx, G.gy, gRect, 1);
    if (gt.glow) S.glows.push({ imgs: stripsOf('rim-gate-g', gt.glow, gt, G.gx, G.gy, gRect, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'cold', amp: 0.95 });
    shadow(G.gx + 0.2, G.gy, 230, 80);
    var gp = iso(G.gx, G.gy); S.gatePos = { x: gp.x, y: gp.y - 30 };
    // the Hollow Hearth Inn
    var I = L.inn, def = innDef(), P = art('inn', function () { return IA.house(def); }), Rr = { x0: I.x0, y0: I.y0, x1: I.x0 + I.nx - 1, y1: I.y0 + I.ny - 1 };
    stripsOf('rim-inn', P.c, P, I.x0, I.y0, Rr, 1);
    if (P.glow) S.glows.push({ imgs: stripsOf('rim-inn-g', P.glow, P, I.x0, I.y0, Rr, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'win', amp: 0.95 });
    var Wg = L.wing, wdef = innWingDef(), WP = art('innwing', function () { return IA.house(wdef); }), WRr = { x0: Wg.x0, y0: Wg.y0, x1: Wg.x0 + Wg.nx - 1, y1: Wg.y0 + Wg.ny - 1 };
    stripsOf('rim-inn-wing', WP.c, WP, Wg.x0, Wg.y0, WRr, 1);
    if (WP.glow) S.glows.push({ imgs: stripsOf('rim-inn-wing-g', WP.glow, WP, Wg.x0, Wg.y0, WRr, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'win', amp: 0.95 });
    shadow(I.x0 + (I.nx - 1) / 2 + 0.55, I.y0 + (I.ny - 1) / 2 + 0.75, (I.nx + I.ny + 2) * 44, 100);
    shadow(Wg.x0 + 1.5, Wg.y0 + 0.75, 3 * 60, 60);
    var dp = iso(I.x0 + I.nx - 0.5, I.y0 + 1); S.innDoor = { x: dp.x, y: dp.y - 22 };
    var sdp = iso(Wg.x0 + 1, Wg.y0 + Wg.ny - 0.5); S.innSideDoor = { x: sdp.x, y: sdp.y - 20 };
    var ch = iso(I.x0 + def.chim.a, I.y0 + def.chim.b); S.innChim = { x: ch.x, y: ch.y - (def.wallH + def.chim.h + 2) * 2 };
    var ch2 = iso(Wg.x0 + wdef.chim.a, Wg.y0 + wdef.chim.b); S.innChim2 = { x: ch2.x, y: ch2.y - (wdef.wallH + wdef.chim.h + 2) * 2 };
    // the observatory
    var ob = L.obs, ot = art('obs', artObservatory), oRr = { x0: 18, y0: 7, x1: 19, y1: 8 };
    stripsOf('rim-obs', ot.c, ot, ob.x, ob.y, oRr, 1);
    if (ot.glow) S.glows.push({ imgs: stripsOf('rim-obs-g', ot.glow, ot, ob.x, ob.y, oRr, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'win', amp: 0.95 });
    shadow(ob.x + 0.7, ob.y + 0.7, 200, 120);
    var op = iso(ob.x, ob.y + 1.0); S.obsDoor = { x: op.x, y: op.y - 18 };
    // the Great Rime
    var R0 = L.rime, rt = art('rime', artRime), rRr = { x0: 7, y0: 10, x1: 8, y1: 11 };
    S.rimeStrips = stripsOf('rim-rime', rt.c, rt, R0.x, R0.y, rRr, 1);
    S.rimeH = rt.h; S.rimeSW = 8;
    if (rt.glow) { S.rimeGlow = { imgs: stripsOf('rim-rime-g', rt.glow, rt, R0.x, R0.y, rRr, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'rime', amp: 1 }; S.glows.push(S.rimeGlow); }
    shadow(R0.x + 0.3, R0.y + 0.3, 170, 70);
    var rp = iso(R0.x, R0.y); S.rimePos = { x: rp.x, y: rp.y };
    S.puddle = reg(sc.add.image(rp.x, rp.y + 6, tex('rim-puddle', art('puddle', artPuddle).c)).setScale(2).setDepth(DEPTH.decal).setAlpha(0).setVisible(false));
    S.teapot = reg(sc.add.image(rp.x, rp.y - 2, tex('rim-teapot', art('teapot', artTeapot).c)).setOrigin(0.5, 1).setScale(2).setDepth(depth(R0.x, R0.y) + 3).setVisible(false));
  }

  function buildProps() {
    var sc = S.scene, P = plan(), i, r = rng(5);
    // braziers
    var sheet = (function () { var names = ['cold', 'f0', 'f1', 'f2', 'f3'], o = IA.cnv(14 * 5, 22); names.forEach(function (n, k) { o.g.drawImage(artBrazier(n === 'cold' ? 'cold' : +n[1]).c, k * 14, 0); }); return { c: o.c, names: names, fw: 14, fh: 22 }; })();
    texSheet('rim-braz', sheet);
    var pk = radialTex('rim-bpool', 256, [[0, 'rgba(255,170,90,0.7)'], [0.45, 'rgba(255,130,60,0.26)'], [1, 'rgba(255,110,50,0)']]);
    var bk = radialTex('rim-bbulb', 64, [[0, 'rgba(255,240,190,1)'], [0.3, 'rgba(255,190,100,0.55)'], [1, 'rgba(255,150,70,0)']]);
    var ck = radialTex('rim-cold', 64, [[0, 'rgba(210,250,255,0.9)'], [0.35, 'rgba(120,220,255,0.4)'], [1, 'rgba(100,200,255,0)']]);
    S.braz = BRAZ.map(function (b, idx) {
      var p = iso(b.gx, b.gy), im = reg(sc.add.image(p.x, p.y + 10, 'rim-braz', 'cold').setOrigin(0.5, 20 / 22).setScale(2).setDepth(depth(b.gx, b.gy) + 2));
      shadow(b.gx + 0.1, b.gy + 0.05, 70, 40);
      var pool = glowImg(pk, p.x, p.y + 12, 300, 168, DEPTH.pool, 0), bulb = glowImg(bk, p.x, p.y - 22, 70, 70, DEPTH.pool + 1, 0), cold = glowImg(ck, p.x, p.y - 8, 54, 54, DEPTH.pool + 1, 0);
      var o = { def: b, img: im, pool: pool, bulb: bulb, cold: cold, x: p.x, y: p.y, lit: st().lit.indexOf(b.id) >= 0, ph: idx * 1.7, flash: -1 };
      o.zone = zone('brazier-' + b.id, p.x, p.y - 8, 52, 60, { label: o.lit ? 'Hearthfire' : 'Cold brazier', pri: 5, act: function () { brazierClick(o); } });
      return o;
    });
    // frost lamps (cold light; they glow at night and a little by day)
    var lampA = art('lamp', artFrostLamp), lk = radialTex('rim-lamp', 128, [[0, 'rgba(190,245,255,0.7)'], [0.4, 'rgba(120,215,255,0.26)'], [1, 'rgba(100,200,255,0)']]);
    S.lamps = [];
    FIXED.forEach(function (f) {
      if (f.k !== 'frostlamp') return;
      var im = put('lamp', lampA, f.gx, f.gy, 2), p = iso(f.gx, f.gy);
      S.lamps.push({ pool: glowImg(lk, p.x, p.y - 4, 150, 84, DEPTH.pool, 0), bulb: glowImg(lk, p.x, p.y - 44, 34, 34, DEPTH.pool + 1, 0), ph: f.gx * 0.7 + f.gy });
      zone('lamp-' + f.gx + '-' + f.gy, p.x, p.y - 28, 34, 64, { label: 'Frost lantern', lines: LINES.lamp, pri: 2 });
    });
    // scattered: crystals, rime trees, snow lumps
    P.props.forEach(function (pr) {
      var k = pr.k, p = iso(pr.gx, pr.gy), a;
      if (k === 'crystal') { a = art('crystal' + (pr.seed % 6), function () { return artCrystal(pr.seed % 6); }); var im = put('crystal' + (pr.seed % 6), a, pr.gx, pr.gy, 1); if (pr.seed % 2) im.setFlipX(true); shadow(pr.gx + 0.1, pr.gy, 50, 28); if (pr.seed % 5 === 0) zone('crystal-' + pr.gx + '-' + pr.gy, p.x, p.y - 22, 40, 50, { label: 'Crystals', lines: LINES.crystal, pri: 1 }); S.sparkles = S.sparkles || []; S.sparkles.push({ x: p.x + (pr.seed % 5) * 3 - 6, y: p.y - 26 - (pr.seed % 4) * 4, ph: pr.seed }); }
      else if (k === 'tree') { a = art('tree' + (pr.seed % 3), function () { return artTree(pr.seed % 3); }); put('tree' + (pr.seed % 3), a, pr.gx, pr.gy, 1); shadow(pr.gx + 0.2, pr.gy, 70, 50); if (pr.seed % 3 === 0) zone('tree-' + pr.gx + '-' + pr.gy, p.x, p.y - 36, 50, 82, { label: 'Rime tree', lines: LINES.tree, pri: 1 }); }
      else { a = art('lump' + (pr.seed % 3), function () { return artLump(pr.seed % 3); }); var lm = put('lump' + (pr.seed % 3), a, pr.gx, pr.gy, -2); lm.setDepth(DEPTH.decal + 1); }
    });
    // hand-placed eggs' props and the bench
    var fx = {};
    FIXED.forEach(function (f) { fx[f.k] = f; });
    var sc2 = fx.sculpt, lp = fx.lickpole, mt = fx.mittens, mb = fx.mailbox, bn = fx.bench;
    put('sculpt', art('sculpt', artSculpt), sc2.gx, sc2.gy, 2); shadow(sc2.gx + 0.1, sc2.gy, 50, 26);
    put('lickpole', art('lickpole', artLickPole), lp.gx, lp.gy, 2); shadow(lp.gx + 0.1, lp.gy, 44, 26);
    S.mitten = { img: put('mit0', art('mit0', function () { return artMittens(0); }), mt.gx, mt.gy, 2), a: art('mit0', function () { return artMittens(0); }), b: art('mit1', function () { return artMittens(1); }) };
    tex('rim-mit1', S.mitten.b.c);
    put('mailbox', art('mailbox', artMailbox), mb.gx, mb.gy, 2); shadow(mb.gx + 0.1, mb.gy, 40, 24);
    var bi = put('bench', art('bench', artBench), bn.gx, bn.gy, 1); bi.setFlipX(false);
    var bp = iso(bn.gx, bn.gy); zone('bench', bp.x, bp.y - 10, 62, 34, { label: 'Ice bench', lines: LINES.bench, pri: 2 });
    // hoofprints in a ring on the glass isle (the egg)
    var hp = art('print', artPrint), hc = iso(18.8, 18.4);
    S.hoofRing = [];
    for (i = 0; i < 9; i++) {
      var an = i / 9 * Math.PI * 2, im2 = reg(sc.add.image(hc.x + Math.cos(an) * 30, hc.y + Math.sin(an) * 15, tex('rim-print', hp.c)).setScale(2).setDepth(DEPTH.decal + 2).setAlpha(0.85));
      im2.setRotation(an + 1.5); S.hoofRing.push(im2);
    }
    S.hoofPos = hc;
    // pool of fading hoofprints behind the Hart
    S.prints = [];
    for (i = 0; i < 18; i++) S.prints.push({ img: reg(sc.add.image(0, 0, 'rim-print').setScale(2).setDepth(DEPTH.decal + 3).setAlpha(0).setVisible(false)), t: -1 });
    S.printN = 0;
  }

  function buildFx() {
    var sc = S.scene, i, r = rng(11), I = L.inn;
    var wk = radialTex('rim-doorglow', 64, [[0, 'rgba(255,236,170,0.95)'], [0.4, 'rgba(255,196,110,0.5)'], [1, 'rgba(255,170,80,0)']]);
    var pk = radialTex('rim-bpool', 256, [[0, 'rgba(255,170,90,0.7)'], [0.45, 'rgba(255,130,60,0.26)'], [1, 'rgba(255,110,50,0)']]);
    // warm doorway light at the inn and the observatory
    S.glows.push({ imgs: [glowImg(wk, S.innDoor.x, S.innDoor.y, 50, 62, DEPTH.win, 0), glowImg(pk, S.innDoor.x + 12, S.innDoor.y + 36, 240, 130, DEPTH.pool, 0)], kind: 'win', amp: 0.85 });
    S.glows.push({ imgs: [glowImg(wk, S.innSideDoor.x, S.innSideDoor.y, 40, 50, DEPTH.win, 0)], kind: 'win', amp: 0.8 });
    S.glows.push({ imgs: [glowImg(wk, S.obsDoor.x, S.obsDoor.y, 44, 56, DEPTH.win, 0)], kind: 'win', amp: 0.8 });
    // chimney smoke (warm, white) and steam from the thaw
    var sk = radialTex('rim-smoke', 32, [[0, 'rgba(240,246,255,0.9)'], [0.6, 'rgba(214,226,244,0.4)'], [1, 'rgba(200,214,236,0)']]);
    S.puffs = [];
    for (i = 0; i < 4; i++) S.puffs.push({ img: reg(sc.add.image(S.innChim2.x, S.innChim2.y, sk).setDepth(DEPTH.drift).setAlpha(0)), x: S.innChim2.x, y: S.innChim2.y, off: i / 4 + 0.1, big: 0.9, kind: 'smoke' });
    for (i = 0; i < 5; i++) S.puffs.push({ img: reg(sc.add.image(S.innChim.x, S.innChim.y, sk).setDepth(DEPTH.drift).setAlpha(0)), x: S.innChim.x, y: S.innChim.y, off: i / 5, big: 1.15, kind: 'smoke' });
    for (i = 0; i < 6; i++) S.puffs.push({ img: reg(sc.add.image(S.rimePos.x, S.rimePos.y - 20, sk).setDepth(DEPTH.drift).setAlpha(0)), x: S.rimePos.x, y: S.rimePos.y - 24, off: i / 6, big: 0.9, kind: 'steam' });
    // sparkle glints on crystals and glass
    var sp = (function () { var k = 'rim-spark'; if (!sc.textures.exists(k)) { var o = IA.cnv(5, 5); IA.R(o.g, 2, 0, 1, 5, 0xe9fbff); IA.R(o.g, 0, 2, 5, 1, 0xe9fbff); IA.R(o.g, 1, 1, 3, 3, 0x9fe8f8); IA.R(o.g, 2, 2, 1, 1, 0xffffff); tex(k, o.c); } return k; })();
    S.sparkImgs = (S.sparkles || []).map(function (s) { return { img: reg(sc.add.image(s.x, s.y, sp).setScale(1.4).setBlendMode(BM('ADD')).setDepth(DEPTH.drift - 1).setAlpha(0)), ph: s.ph }; });
    // moths: seven, each circling a lamp or a brazier
    tex('rim-moth0', art('moth0b', function () { return mothPix(0); })); tex('rim-moth1', art('moth1b', function () { return mothPix(1); }));
    var mg = radialTex('rim-mothglow', 32, [[0, 'rgba(200,245,255,0.9)'], [0.5, 'rgba(140,220,255,0.3)'], [1, 'rgba(120,200,255,0)']]);
    var centers = S.lamps.map(function (l) { return { x: l.bulb.x, y: l.bulb.y + 10 }; }).concat(S.braz.map(function (b) { return { x: b.x, y: b.y - 24 }; }));
    S.moths = [];
    for (i = 0; i < 7; i++) {
      var c = centers[(i * 3 + 1) % centers.length];
      var mo = { img: reg(sc.add.image(c.x, c.y, 'rim-moth0').setScale(2).setDepth(DEPTH.drift + 2)), glow: glowImg(mg, c.x, c.y, 34, 34, DEPTH.drift + 1, 0), cx: c.x, cy: c.y, rx: 22 + r() * 26, ry: 8 + r() * 10, sp: 0.0008 + r() * 0.0009, ph: r() * 6.28, fl: 0, seen: 0 };
      mo.zone = zone('moth-' + i, c.x, c.y, 30, 26, { label: 'Ice moth', pri: 7, dyn: true, act: function (z) { mothClick(mo); } });
      S.moths.push(mo);
    }
    // wisps: three little snow-lights that follow the pointer
    var wk2 = radialTex('rim-wisp', 64, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(210,240,255,0.8)'], [0.6, 'rgba(150,210,255,0.25)'], [1, 'rgba(130,190,255,0)']]);
    texSheet('rim-wispspr', art('wispsheet', wispSheet));
    S.wisps = [];
    for (i = 0; i < 3; i++) {
      var p = iso(7 + i * 0.8, 8 + i * 0.5), w = { img: glowImg(wk2, p.x, p.y - 20, 36, 36, DEPTH.drift + 3, 0), core: reg(sc.add.image(p.x, p.y - 20, 'rim-wispspr', 'f0').setScale(2).setDepth(DEPTH.drift + 4).setAlpha(0)), x: p.x, y: p.y - 20, ph: i * 2.3, hold: 0, seen: 0, pulse: -1 };
      w.zone = zone('wisp-' + i, w.x, w.y, 34, 34, { label: 'Snow-wisp', pri: 7, dyn: true, act: function () { wispClick(w); } });
      S.wisps.push(w);
    }
  }

  // =====================================================================================================
  // v19: the frozen lake on shelf E: aurora curtain, fish under the ice, the skate-hare, the ice-fishing hole,
  // the snagged aurora and the fox shrine (one candle per tail of Frostbrush)
  // =====================================================================================================
  function artShrine() {                                                       // 34x42: a little stone fox shrine with six candle niches
    return spr(34, 42, 17, 40, function (g) {
      var R = IA.R, ST0 = 0x3e5578, ST1 = 0x5f7ea2, ST2 = 0x86a6c6, ST3 = 0xb4cce0, SN = 0xf2fbff;
      R(g, 1, 35, 32, 5, ST1); R(g, 1, 35, 32, 1, ST3); R(g, 1, 39, 32, 1, ST0);                                   // lower step
      R(g, 3, 30, 28, 5, ST2); R(g, 3, 30, 28, 1, SN); R(g, 29, 30, 2, 5, ST1);                                    // upper step, snow lip
      R(g, 4, 18, 26, 12, ST1); R(g, 4, 18, 3, 12, ST2); R(g, 27, 18, 3, 12, ST0);                                 // the niche block
      for (var i = 0; i < 6; i++) { var nx = 6 + i * 4; R(g, nx, 22, 3, 6, 0x1c2a44); R(g, nx, 21, 3, 1, ST0); R(g, nx, 27, 3, 1, ST3); }  // six dark niches
      R(g, 6, 9, 3, 9, ST1); R(g, 25, 9, 3, 9, ST0); R(g, 6, 9, 1, 9, ST3);                                         // posts
      // the fox statue sitting between the posts (pale stone, ears up, curled tail)
      R(g, 13, 11, 8, 7, ST3); R(g, 14, 8, 6, 5, ST3); R(g, 14, 6, 2, 3, ST3); R(g, 18, 6, 2, 3, ST3); R(g, 14, 6, 1, 1, ST2); R(g, 19, 6, 1, 1, ST2);
      R(g, 15, 10, 1, 1, ST0); R(g, 18, 10, 1, 1, ST0); R(g, 16, 11, 2, 1, ST1); R(g, 20, 13, 4, 3, ST2); R(g, 22, 12, 2, 2, SN);
      R(g, 13, 17, 8, 1, ST2);
      // the roof: a low gable with a snow cap and a small rope of paper charms (original)
      for (var y = 0; y < 6; y++) R(g, 2 + Math.max(0, 5 - y) * 2 - 2 + 2, 2 + y, 30 - (Math.max(0, 5 - y) * 2 - 2 + 2) * 2 + 4, 1, y < 2 ? SN : y < 3 ? 0xdbeaf6 : 0x4e6a90);
      R(g, 1, 7, 32, 2, 0x3a4e72); R(g, 1, 7, 32, 1, 0x6a86aa);
      R(g, 8, 9, 18, 1, 0xc8a26a); [10, 15, 20, 24].forEach(function (x) { R(g, x, 10, 2, 3, 0xf6f0e4); });
    });
  }
  function artCandle(f) {                                                      // 5x10: a candle stub; lit frames carry a flame
    return spr(5, 10, 2, 9, function (g) {
      var R = IA.R; R(g, 1, 5, 3, 5, 0xf4eedc); R(g, 1, 5, 1, 5, 0xffffff); R(g, 2, 4, 1, 1, 0x3a2a3a);
      if (f >= 0) { R(g, 1 + (f ? 1 : 0), 1, 2, 3, 0xffb040); R(g, 2, 0 + f, 1, 2, 0xfff0a0); R(g, 2, 3, 1, 1, 0xffffff); }
    }, false);
  }
  function artBowl() {
    return spr(14, 8, 7, 7, function (g) {
      var R = IA.R; ell(g, 7, 4, 6, 2.2, 0x5f7ea2); ell(g, 7, 3.6, 5, 1.4, 0x2c3e60); R(g, 3, 5, 8, 2, 0x86a6c6); R(g, 5, 7, 4, 1, 0x3e5578);
      ell(g, 7, 2.6, 3, 1.4, 0xd8a050); R(g, 9, 1, 2, 2, 0x2c3e60); R(g, 5, 2, 1, 1, 0xa8702c); R(g, 7, 2, 1, 1, 0xa8702c);   // the bitten biscuit
    });
  }
  function artFish(f, wave) {                                                  // 14x7 dark silhouette, seen through the ice
    return spr(14, 7, 7, 4, function (g) {
      var R = IA.R, C = 0x1c4466, CL = 0x2e6288;
      ell(g, 6, 3.5, 5, 2.4, C); R(g, 3, 2, 4, 1, CL);
      if (f) { R(g, 11, 1, 2, 2, C); R(g, 11, 4, 2, 2, C); R(g, 12, 0, 1, 2, C); } else { R(g, 11, 2, 3, 3, C); R(g, 13, 1, 1, 5, C); }
      R(g, 2, 3, 1, 1, 0x9fd8f0);
      if (wave) { R(g, 6, wave === 1 ? -1 + 1 : 0, 2, 2, CL); R(g, 7, wave === 1 ? 0 : 1, 1, 1, C); }
    }, false);
  }
  function artHare(f) {                                                        // 20x16: a white hare in a red scarf, skating (facing left)
    return spr(20, 16, 10, 15, function (g) {
      var R = IA.R, W = 0xf4fbff, Wd = 0xc8dcea, Wl = 0xffffff;
      var lean = f === 1 ? 1 : 0;
      ell(g, 11, 9 - lean * 0.5, 6, 3.6, W); R(g, 8, 7, 7, 1, Wl); R(g, 13, 10, 4, 2, Wd);                            // body
      R(g, 4 + lean, 4, 5, 5, W); R(g, 4 + lean, 7, 1, 1, 0xf0a0b0); R(g, 5 + lean, 5, 1, 1, 0x1b2a44);               // head, nose, eye
      R(g, 6 + lean, 0, 2, 5, W); R(g, 8 + lean, 0, 2, 4, Wd); R(g, 6 + lean, 1, 1, 3, 0xf6c8d0);                     // ears
      R(g, 8, 8, 4, 2, 0xc8463a); R(g, 11, 9, 1, 4, 0xc8463a); R(g, 12, 12, 2, 1, 0xa8302a);                          // scarf, streaming back
      R(g, 16, 7, 3, 3, Wl);                                                                                         // tail puff
      R(g, 6, 13, 5, 1, 0x8a96b0); R(g, 13, 13, 5, 1, 0x8a96b0); R(g, 5, 14, 7, 1, 0xd8e2ee); R(g, 12, 14, 7, 1, 0xd8e2ee);   // two little blades
      if (f === 1) R(g, 2, 12, 2, 1, 0xe6f6fc);
    });
  }
  function artFishKit() {                                                      // 26x24: the ice-fishing hole, a rod on a crutch, a bucket
    return spr(26, 24, 9, 18, function (g) {
      var R = IA.R, L2 = IA.line;
      ell(g, 9, 18, 7, 3, 0xe6f6fc); ell(g, 9, 18, 5.5, 2.2, 0x0f2a48); ell(g, 8, 17.6, 3, 1, 0x2a5a82);           // the hole
      L2(g, 18, 18, 14, 8, 0x8f5d36); L2(g, 14, 8, 6, 2, 0x8f5d36); L2(g, 6, 2, 8, 17, 0xcfdfee);                      // rod and line
      R(g, 16, 15, 2, 4, 0x6a4a30); R(g, 18, 15, 2, 4, 0x6a4a30); R(g, 14, 14, 6, 1, 0x8f5d36);                        // crutch
      R(g, 20, 17, 5, 5, 0x5f86ae); R(g, 20, 17, 5, 1, 0xa8c8e0); R(g, 21, 18, 3, 1, 0x1c2a44); R(g, 20, 16, 5, 1, 0x3c5a80);   // bucket (empty)
    });
  }
  function artSnag() {                                                         // 34x18: a ribbon of aurora caught on a twig
    var o = IA.cnv(34, 18), g = o.g;
    for (var x = 0; x < 34; x++) {
      var yc = 8 + Math.sin(x * 0.42) * 4 * (x / 34), h = 3 + Math.round(2 * Math.sin(x * 0.3 + 1)), a = x < 3 ? 0.4 : 1;
      for (var y = 0; y < h; y++) IA.R(g, x, Math.round(yc) + y, 1, 1, y === 0 ? 0xc0ffe6 : y < h - 1 ? (x % 7 < 4 ? 0x50f0b0 : 0x8070ff) : 0x2a8a8a, a * (1 - y / (h + 1) * 0.6));
    }
    return { c: o.c, ax: 2, ay: 8, w: 34, h: 18 };
  }
  function curtainCanvas(i) {                                                  // a tall soft curtain of light (additive)
    var cols = [[70, 255, 170], [140, 110, 255], [70, 200, 255]][i], W = 420, H = 260, c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d');
    for (var x = 0; x < W; x += 3) {
      var top = 40 + 60 * (0.5 + 0.5 * Math.sin(x * 0.021 + i * 1.7)) + 20 * Math.sin(x * 0.07 + i), len = 120 + 60 * (0.5 + 0.5 * Math.sin(x * 0.013 + i * 2.3));
      var gr = g.createLinearGradient(0, top, 0, top + len), k = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(x * 0.11 + i * 3.1), 2);
      gr.addColorStop(0, 'rgba(' + cols + ',0)'); gr.addColorStop(0.25, 'rgba(' + cols + ',' + (0.55 * k).toFixed(2) + ')'); gr.addColorStop(0.7, 'rgba(' + cols + ',' + (0.3 * k).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(' + cols + ',0)');
      g.fillStyle = gr; g.fillRect(x, top, 3, len);
    }
    g.globalCompositeOperation = 'destination-in';
    var gx = g.createLinearGradient(0, 0, W, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.18, 'rgba(0,0,0,1)'); gx.addColorStop(0.82, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gx; g.fillRect(0, 0, W, H);
    return c;
  }
  function lakeReflection() {                                                  // aurora reflected in the lake: streaks masked to the lake ellipse
    var x0 = (LAKE.cx - LAKE.cy - LAKE.rx - LAKE.ry) * 32 - 8, x1 = (LAKE.cx - LAKE.cy + LAKE.rx + LAKE.ry) * 32 + 8, y0 = (LAKE.cx + LAKE.cy - LAKE.rx - LAKE.ry) * 16 - 8, y1 = (LAKE.cx + LAKE.cy + LAKE.rx + LAKE.ry) * 16 + 8;
    var W = Math.ceil((x1 - x0) / 2), H = Math.ceil((y1 - y0) / 2), o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var su = (x0 + 2 * x + 1) / 32, sv = (y0 + 2 * y + 1) / 16, u = (su + sv) / 2, v = (sv - su) / 2, ld = lakeD(u, v);
      if (ld > -0.1) continue;
      var s1 = 0.5 + 0.5 * Math.sin(x * 0.19), s2 = 0.5 + 0.5 * Math.sin(x * 0.07 + 2), k = (s1 * s1 * 0.7 + s2 * 0.3) * Math.min(1, -ld * 3), i = (y * W + x) * 4, green = s2 > 0.5;
      d[i] = green ? 80 : 150; d[i + 1] = green ? 255 : 120; d[i + 2] = green ? 190 : 255; d[i + 3] = Math.round(150 * k);
    }
    o.g.putImageData(id, 0, 0);
    return { c: o.c, x: OX + x0, y: OY + y0 };
  }
  function buildLake() {
    var sc = S.scene, i, r = rng(19), K = S.lake = { fish: [], candles: [], hare: null };
    var lc = iso(LAKE.cx, LAKE.cy);
    // aurora curtain hanging above the lake shelf (fades in at night) and its reflection on the ice
    K.curtain = [];
    for (i = 0; i < 3; i++) {
      var key = 'rim-curtain-' + i; if (!sc.textures.exists(key)) sc.textures.addCanvas(key, curtainCanvas(i));
      var cx = lc.x + 40 + (i - 1) * 120, cy = lc.y - 250 - i * 14;
      K.curtain.push({ img: reg(sc.add.image(cx, cy, key).setBlendMode(BM('ADD')).setDepth(DEPTH.waterfx + 3).setDisplaySize(520, 300).setAlpha(0)), bx: cx, by: cy, ph: i * 2.2 });
    }
    var ref = lakeReflection();
    K.ref = reg(sc.add.image(ref.x, ref.y, tex('rim-lakeref', ref.c)).setOrigin(0, 0).setScale(2).setBlendMode(BM('ADD')).setDepth(DEPTH.decal - 3).setAlpha(0));
    // fish under the ice (dark shapes on slow loops) and the one that waves
    tex('rim-fish0', art('fish0', function () { return artFish(0); }).c); tex('rim-fish1', art('fish1', function () { return artFish(1); }).c);
    for (i = 0; i < 4; i++) K.fish.push({ img: reg(sc.add.image(0, 0, 'rim-fish0').setScale(2).setDepth(DEPTH.decal - 2).setAlpha(0.5)), rx: 0.9 + r() * 1.2, ry: 0.5 + r() * 0.9, ox: (r() - 0.5) * 1.2, oy: (r() - 0.5) * 0.8, sp: (0.00018 + r() * 0.00022) * (i % 2 ? -1 : 1), ph: r() * 6.28 });
    tex('rim-fishw1', art('fishw1', function () { return artFish(0, 1); }).c); tex('rim-fishw2', art('fishw2', function () { return artFish(0, 2); }).c);
    var wf = iso(27.7, 12.9); K.waver = reg(sc.add.image(wf.x, wf.y, 'rim-fishw1').setScale(2).setDepth(DEPTH.decal - 2).setAlpha(0.6).setFlipX(true)); K.waverPos = wf;
    // the ice-fishing hole and Sten's kit (decal, not blocking)
    var fk = art('fishkit', artFishKit), fh = iso(L.fishHole.gx, L.fishHole.gy);
    reg(sc.add.image(fh.x, fh.y, tex('rim-fishkit', fk.c)).setOrigin(fk.ax / fk.w, fk.ay / fk.h).setScale(2).setDepth(depth(L.fishHole.gx, L.fishHole.gy) + 1));
    zone('fish-hole', fh.x, fh.y - 10, 60, 40, { label: 'Ice-fishing hole', lines: LINES.hole, pri: 2 });
    // a bench on the west shore for aurora-watching
    put('bench', art('bench', artBench), 25.7, 13.7, 1);
    var bp2 = iso(25.7, 13.7); zone('lake-bench', bp2.x, bp2.y - 10, 62, 34, { label: 'Aurora bench', lines: LINES.lbench, pri: 2 });
    // the snagged aurora on a rime tree
    var sn = L.snag, ta = art('tree1', function () { return artTree(1); }); put('tree1', ta, sn.gx, sn.gy, 1); shadow(sn.gx + 0.2, sn.gy, 70, 50);
    var sp = iso(sn.gx, sn.gy), sa = art('snag', artSnag);
    K.snag = reg(sc.add.image(sp.x - 6, sp.y - 66, tex('rim-snag', sa.c)).setOrigin(sa.ax / sa.w, sa.ay / sa.h).setScale(2).setBlendMode(BM('ADD')).setDepth(depth(sn.gx, sn.gy) + 2)); K.snagPos = { x: sp.x - 6, y: sp.y - 66 };
    zone('snag-tree', sp.x, sp.y - 40, 54, 86, { label: 'Rime tree (with something stuck in it)', lines: LINES.snag, pri: 2 });
    // the fox shrine
    var sh0 = L.shrine, shA = art('shrine', artShrine), spp = iso(sh0.gx, sh0.gy);
    put('shrine', shA, sh0.gx, sh0.gy, 1); shadow(sh0.gx + 0.15, sh0.gy + 0.1, 90, 46);
    texSheet('rim-candle', (function () { var o = IA.cnv(15, 10); o.g.drawImage(artCandle(-1).c, 0, 0); o.g.drawImage(artCandle(0).c, 5, 0); o.g.drawImage(artCandle(1).c, 10, 0); return { c: o.c, names: ['u', 'l0', 'l1'], fw: 5, fh: 10 }; })());
    var cg = radialTex('rim-candleglow', 48, [[0, 'rgba(255,220,140,0.95)'], [0.4, 'rgba(255,170,80,0.4)'], [1, 'rgba(255,150,60,0)']]);
    for (i = 0; i < 6; i++) {
      var px = spp.x + (-17 + 6 + i * 4 + 1.5) * 2, py = spp.y + (-40 + 27) * 2;
      K.candles.push({ img: reg(sc.add.image(px, py, 'rim-candle', 'u').setOrigin(0.5, 1).setScale(2).setDepth(depth(sh0.gx, sh0.gy) + 3)), glow: glowImg(cg, px, py - 10, 26, 26, DEPTH.pool + 2, 0), ph: i * 1.3 });
    }
    K.shrinePos = { x: spp.x, y: spp.y };
    K.shrineZone = zone('fox-shrine', spp.x, spp.y - 40, 70, 84, { label: 'Fox shrine', pri: 3, act: function () { shrineClick(); } });
    var bw = art('bowl', artBowl), bpos = iso(sh0.gx + 0.75, sh0.gy + 0.8);
    reg(sc.add.image(bpos.x, bpos.y, tex('rim-bowl', bw.c)).setOrigin(bw.ax / bw.w, bw.ay / bw.h).setScale(2).setDepth(depth(sh0.gx + 0.75, sh0.gy + 0.8) + 1)); K.bowlPos = bpos;
    var shGlow = radialTex('rim-shrineglow', 96, [[0, 'rgba(255,200,120,0.6)'], [0.5, 'rgba(255,160,80,0.2)'], [1, 'rgba(255,140,60,0)']]);
    K.shrineGlow = glowImg(shGlow, spp.x, spp.y - 20, 150, 90, DEPTH.pool, 0);
    // the skate-hare (glides across now and then)
    var hs = (function () { var o = IA.cnv(40, 16); o.g.drawImage(artHare(0).c, 0, 0); o.g.drawImage(artHare(1).c, 20, 0); return { c: o.c, names: ['g0', 'g1'], fw: 20, fh: 16 }; })();
    texSheet('rim-hare', hs);
    K.hare = { img: reg(sc.add.image(0, 0, 'rim-hare', 'g0').setOrigin(0.5, 0.95).setScale(2).setAlpha(0)), t0: -1, next: 6000, dir: 1, n: 0, x: 0, y: 0 };
    K.hare.sh = reg(sc.add.image(0, 0, 'rim-shadow').setDisplaySize(34, 12).setAlpha(0));
    K.hare.zone = zone('skate-hare', 0, 0, 44, 36, { label: 'Skate-hare', pri: 7, dyn: true, act: function () { hareClick(); } });
    K.hare.zone.off = true;
  }
  function shrineTails() { var n = 3; if (GW.RimFox && typeof GW.RimFox.tails === 'function') { var v = safe('tails', function () { return GW.RimFox.tails(); }); if (typeof v === 'number') n = v; } return clamp(n, 0, 6); }
  Rim.shrineLit = shrineTails;
  function shrineClick() {
    var K = S.lake, n = shrineTails(), p = K.shrinePos;
    var lines = n >= 6 ? ['All six candles burn. Somewhere out on the snow, a fox looks very pleased with itself and pretends not to.', 'Six niches, six flames, six tails. The shrine hums like a kettle that has decided not to boil.']
      : n >= 5 ? ['Five candles burn, one for each of Frostbrush\'s tails. The sixth wick is trimmed and waiting.', 'Five flames. The shrine-stone is warm to the touch, which stone should not be.']
      : ['A little fox shrine. ' + n + ' of its six candles burn: one for every tail the snow fox has grown.', 'The candles light themselves when Frostbrush grows a tail. Nobody lights them. Nobody has ever needed to.', 'Find the realm\'s small secrets and the fox grows; the fox grows and the shrine remembers.'];
    say(p.x, p.y - 96, lines[(K.sn = (K.sn || 0) + 1) % lines.length]);
  }
  function hareClick() {
    var h = S.lake.hare; sight('skate-hare');
    say(h.x, h.y - 40, ['The skate-hare does a perfect spin, bows, and keeps going. It does not take questions.', 'A hare on skates. It glances at you as if YOU are the strange one here.', 'It scribbles a figure eight, loses its scarf, catches its scarf, and is gone.'][h.n++ % 3]);
    if (S.opts.onInfo) safe('onInfo', function () { S.opts.onInfo({ name: 'Skate-hare', role: 'A white hare with skates and a scarf', activity: 'Gliding across the frozen lake' }); });
  }
  function lakeVisual() {                                                      // egg visibility that depends on the fox (also on swap-in)
    var K = S.lake; if (!K) return;
    var open = shrineTails() >= 5;
    if (S.shrineEgg) { S.shrineEgg.zone.off = !open; [S.shrineEgg.st, S.shrineEgg.st && S.shrineEgg.st.gwGlow, S.shrineEgg.st && S.shrineEgg.st.gwRing].forEach(function (o) { if (o && o.setVisible) o.setVisible(open && !!S.active); }); }
    K.open = open;
  }
  function lakeStep(dt, time) {
    var K = S.lake; if (!K) return;
    var n = S.night, d = S.dusk, i, s;
    for (i = 0; i < K.curtain.length; i++) { s = K.curtain[i]; s.img.x = s.bx + Math.sin(time * 0.00016 + s.ph) * 40; s.img.y = s.by + Math.sin(time * 0.00023 + s.ph * 1.3) * 10; s.img.setAlpha(clamp((n * 0.85 + d * 0.1) * (0.6 + 0.4 * Math.sin(time * 0.00037 + s.ph * 2)), 0, 1)); }
    K.ref.setAlpha(clamp(n * 0.42 * (0.7 + 0.3 * Math.sin(time * 0.0004)), 0, 1));
    for (i = 0; i < K.fish.length; i++) {
      s = K.fish[i]; var a = time * s.sp + s.ph, fu = LAKE.cx + s.ox + Math.cos(a) * s.rx, fv = LAKE.cy + s.oy + Math.sin(a) * s.ry, p = iso(fu, fv);
      var du = -Math.sin(a) * s.rx * Math.sign(s.sp), dvv = Math.cos(a) * s.ry * Math.sign(s.sp);
      s.img.setPosition(p.x, p.y).setTexture(Math.floor(time / 260 + i) % 2 ? 'rim-fish1' : 'rim-fish0').setFlipX((du - dvv) > 0).setAlpha(0.42 - 0.12 * n);
    }
    K.waver.setTexture(Math.floor(time / 380) % 2 ? 'rim-fishw2' : 'rim-fishw1');
    K.snag.setAlpha(clamp(0.45 + 0.5 * n, 0, 1) * (0.8 + 0.2 * Math.sin(time * 0.003))).setPosition(K.snagPos.x + Math.sin(time * 0.002) * 1.5, K.snagPos.y);
    // candles: one per tail
    var lit = shrineTails();
    for (i = 0; i < K.candles.length; i++) {
      var c = K.candles[i], on = i < lit, fl = 0.8 + 0.2 * Math.sin(time * 0.017 + c.ph);
      c.img.setFrame(on ? (Math.floor(time / 150 + c.ph * 3) % 2 ? 'l1' : 'l0') : 'u');
      c.glow.setAlpha(on ? clamp((0.45 + 0.45 * n) * fl, 0, 1) : 0);
    }
    K.shrineGlow.setAlpha(clamp(lit / 6 * (0.25 + 0.55 * n), 0, 1));
    K.chk = (K.chk || 0) - dt; if (K.chk <= 0) { K.chk = 700; if (K.open !== (lit >= 5)) lakeVisual(); }
    // the skate-hare
    var h = K.hare;
    if (h.t0 < 0) { h.next -= dt; if (h.next <= 0) { h.t0 = time; h.dir = -h.dir; } h.img.setAlpha(0); h.sh.setAlpha(0); h.zone.off = true; }
    if (h.t0 >= 0) {
      var k = (time - h.t0) / 9000;
      if (k >= 1) { h.t0 = -1; h.next = rnd(22000, 40000); }
      else {
        var e = h.dir > 0 ? k : 1 - k, hu = 26.9 + e * 4.4, hv = 12.0 + Math.sin(e * Math.PI * 2) * 0.55 + e * 0.6, hp = iso(hu, hv);
        var fade = Math.min(1, k * 8, (1 - k) * 8);
        h.x = hp.x; h.y = hp.y + 4;
        h.img.setPosition(h.x, h.y).setFrame(Math.floor(time / 300) % 2 ? 'g1' : 'g0').setFlipX(h.dir > 0).setDepth(depth(hu, hv) + 6).setAlpha(fade).setVisible(S.active);
        h.sh.setPosition(h.x + 2, h.y - 2).setDepth(DEPTH.shadow + 1).setAlpha(0.4 * fade).setVisible(S.active);
        moveZone(h.zone, h.x, h.y - 14, 44, 36); h.zone.off = fade < 0.4;
      }
    }
  }

  // ---------- eggs ----------
  function eggLabel(id) { var es = S.opts.eggs || []; for (var i = 0; i < es.length; i++) if (es[i] && es[i].id === id && es[i].label) return es[i].label; return EGG_DEFS[id] || ''; }
  function eggIsFound(id) {
    if (typeof S.opts.isFound === 'function') { try { if (S.opts.isFound(id)) return true; } catch (e) { /* ignore */ } }
    var es = S.opts.eggs || []; for (var i = 0; i < es.length; i++) if (es[i] && es[i].id === id && es[i].found) return true;
    return !!S.foundSet[id];
  }
  function buildEggs() {
    var sc = S.scene, F = {}; FIXED.forEach(function (f) { F[f.k] = f; });
    function at(f, dy) { var p = iso(f.gx, f.gy); return { x: p.x, y: p.y - dy }; }
    var gp = iso(4.3, 9.0), pos = {
      'rim-ice-griffinwood': at(F.sculpt, 32), 'rim-do-not-lick': at(F.lickpole, 50), 'rim-mitten-colony': at(F.mittens, 18), 'rim-aurora-box': at(F.mailbox, 44),
      'rim-gate-reflection': { x: gp.x, y: gp.y - 30 }, 'rim-hart-hoofprints': { x: S.hoofPos.x, y: S.hoofPos.y - 8 }, 'rim-thawed-teapot': { x: S.rimePos.x, y: S.rimePos.y - 26 }
    };
    var K = S.lake;
    if (K) {
      var gl = iso(SKATE.gx + 0.5, SKATE.gy - 1.05);
      pos['rim-lake-grocery-eights'] = { x: gl.x, y: gl.y - 8 };
      pos['rim-lake-waving-fish'] = { x: K.waverPos.x, y: K.waverPos.y - 20 };
      pos['rim-aurora-snag'] = { x: K.snagPos.x + 22, y: K.snagPos.y - 4 };
      pos['rim-shrine-offering'] = { x: K.bowlPos.x, y: K.bowlPos.y - 16 };
      pos['rim-shrine-five-candles'] = { x: K.shrinePos.x, y: K.shrinePos.y - 92 };
    }
    var ids = Object.keys(pos), list = ids.map(function (id) { return { id: id, gx: 0, gy: 0, dx: pos[id].x, dy: pos[id].y + 10, found: eggIsFound(id) }; });
    var stars = (GW.World && GW.World.placeEggs) ? safe('placeEggs', function () { return GW.World.placeEggs(sc, list); }) : null;
    stars = stars || {};
    S.eggSprites = Rim.eggSprites = {};
    ids.forEach(function (id, i) {
      var star = stars[id];
      if (!star) {
        var o = IA.cnv(9, 9);
        IA.R(o.g, 3, 0, 3, 9, 0x8a5a1c); IA.R(o.g, 0, 3, 9, 3, 0x8a5a1c); IA.R(o.g, 4, 1, 1, 7, 0xf0c24a); IA.R(o.g, 1, 4, 7, 1, 0xf0c24a); IA.R(o.g, 3, 3, 3, 3, 0xfff3c0);
        star = sc.add.image(pos[id].x, pos[id].y, tex('rim-star', o.c)).setScale(2).setDepth(DEPTH.egg + i * 3 + 2); star.gwId = id; star.gwScene = sc;
        if (sc.tweens) sc.tweens.add({ targets: star, alpha: { from: 0.55, to: 1 }, yoyo: true, repeat: -1, duration: 900 });
      }
      Rim.eggSprites[id] = star; reg(star); if (star.gwGlow) reg(star.gwGlow); if (star.gwRing) reg(star.gwRing);
      var ez = zone('egg-' + id, pos[id].x, pos[id].y, 46, 46, { egg: id, pri: 10, label: '' });
      if (id === 'rim-thawed-teapot') { S.teapotEgg = { st: star, zone: ez }; ez.off = true; }
      if (id === 'rim-shrine-five-candles') { S.shrineEgg = { st: star, zone: ez }; ez.off = true; }
    });
  }
  Rim.markFound = function (id) {
    S.foundSet[id] = true;
    var s = Rim.eggSprites && Rim.eggSprites[id];
    if (s && GW.World && GW.World.setEggFound) safe('eggFound', function () { GW.World.setEggFound(s, true); }); else if (s && s.setAlpha) s.setAlpha(0.15);
  };
  function clickEgg(id) {
    if (id === 'rim-mitten-colony') S.mitT = S.scene.time ? S.scene.time.now : 0;
    if (id === 'rim-gate-reflection') S.reflT = S.scene.time ? S.scene.time.now : 0;
    if (typeof S.opts.onEgg === 'function') safe('onEgg', function () { S.opts.onEgg(id); }); else { var s = Rim.eggSprites[id]; if (s) say(s.x, s.y - 30, eggLabel(id)); }
    Rim.markFound(id);
  }

  // ---------- hearthfire ----------
  function brazierClick(b) {
    var P = { x: b.x, y: b.y - 40 };
    if (b.lit) { say(P.x, P.y, ['The flame leans toward you, then back toward the Great Rime. It has a job.', 'Warm. Properly, shamelessly warm.', 'A hearthfire. It crackles a little hello.'][(b.zone.n = (b.zone.n || 0) + 1) % 3]); return; }
    Rim.light(b.def.id);
    var left = BRAZ.length - st().lit.length;
    if (left > 0) say(P.x, P.y, 'The brazier catches with a soft whump. ' + (left === 1 ? 'One more.' : left + ' still cold.'));
    else say(P.x, P.y, 'The last brazier catches. Somewhere in the middle of the ice, something goes crack.');
  }
  Rim.light = function (id) {
    var s = st(), b = null, i;
    if (s.lit.indexOf(id) >= 0) return false;
    if (!BRAZ.some(function (x) { return x.id === id; })) return false;
    s.lit.push(id); stWrite();
    if (S.braz) for (i = 0; i < S.braz.length; i++) if (S.braz[i].def.id === id) { b = S.braz[i]; b.lit = true; b.flash = S.scene && S.scene.time ? S.scene.time.now : 0; b.zone.label = 'Hearthfire'; }
    if (s.lit.length >= BRAZ.length) startThaw();
    return true;
  };
  function startThaw() {
    var s = st(); if (S.thaw) return;
    S.thaw = { t0: null, p: s.thawed ? 1 : 0 };
    if (!s.thawed) { s.thawed = true; stWrite(); }
  }
  Rim.clear = function () {
    var s = st(), was = s.visited || s.lit.length > 0 || s.thawed;
    ST = { visited: false, lit: [], thawed: false }; stWrite();
    S.thaw = null; S.foundSet = {};
    if (S.ready) { S.braz.forEach(function (b) { b.lit = false; b.zone.label = 'Cold brazier'; }); thawVisual(0); }
    return was;
  };
  function thawVisual(p) {
    var i, rows = Math.round((S.rimeH || 60) * p);
    for (i = 0; S.rimeStrips && i < S.rimeStrips.length; i++) {
      var im = S.rimeStrips[i];
      im.setVisible(S.active && p < 1);
      if (p > 0 && p < 1) im.setCrop(0, rows, S.rimeSW, Math.max(1, S.rimeH - rows)); else im.setCrop();
    }
    if (S.rimeGlow) S.rimeGlow.amp = p >= 1 ? 0 : 1;
    if (S.rimeGlow) S.rimeGlow.imgs.forEach(function (im) { im.setVisible(S.active && p < 1); });
    if (S.puddle) { S.puddle.setVisible(S.active && p > 0).setAlpha(Math.min(1, p * 1.4)); }
    if (S.teapot) S.teapot.setVisible(S.active && p >= 1);
    var open = p >= 1;
    if (S.teapotEgg) { S.teapotEgg.zone.off = !open; [S.teapotEgg.st, S.teapotEgg.st && S.teapotEgg.st.gwGlow, S.teapotEgg.st && S.teapotEgg.st.gwRing].forEach(function (o) { if (o && o.setVisible) o.setVisible(open && !!S.active); }); }
    S.rimeP = p;
  }

  // =====================================================================================================
  // zones, residents, creatures
  // =====================================================================================================
  function enterRoom(key, wx, wy, fallback) {
    var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf(key) >= 0);
    if (can) { try { GW.Interior.go(key); return; } catch (e) { warn(key, e && e.message); } }
    say(wx, wy - 50, fallback);
  }
  function buildZones() {
    var G = S.gatePos, z;
    z = zone('mirror-gate', G.x + 16, G.y + 6, 120, 150, { label: 'Mirror gate (back to Brinehaven)', pri: 4, act: function (zz) { say(G.x + 16, G.y - 90, LINES.gate[0]); safe('leave', function () { Rim.leave(); }); } });
    zone('inn-door', S.innDoor.x, S.innDoor.y - 2, 62, 62, { label: 'The Hollow Hearth Inn', pri: 3, act: function () { enterRoom('rim-inn', S.innDoor.x, S.innDoor.y, 'The Hollow Hearth Inn door is frozen shut. A sign: "Back after the toast."'); } });
    zone('inn-side-door', S.innSideDoor.x, S.innSideDoor.y - 2, 54, 56, { label: 'The Hollow Hearth Inn (guest wing)', pri: 3, act: function () { enterRoom('rim-inn', S.innSideDoor.x, S.innSideDoor.y, 'The guest-wing door is frozen shut. A card: "Rooms by the hour, the night or the thaw."'); } });
    var ip = iso(L.inn.x0 + L.inn.nx / 2 - 0.5, L.inn.y0 + L.inn.ny / 2 - 0.5); zone('inn', ip.x, ip.y - 60, L.inn.nx * 56, 190, { label: 'The Hollow Hearth Inn', lines: LINES.inn, pri: 0 });
    zone('obs-door', S.obsDoor.x, S.obsDoor.y, 50, 62, { label: 'Aurora Observatory', pri: 3, act: function () { enterRoom('rim-observatory', S.obsDoor.x, S.obsDoor.y, 'The observatory door is shut. A note: "Gone to look at something. It will take a while."'); } });
    var op = iso(L.obs.x, L.obs.y); zone('obs', op.x, op.y - 70, 120, 220, { label: 'Observatory', lines: LINES.obs, pri: 0 });
    S.rimeZone = zone('rime', S.rimePos.x, S.rimePos.y - 28, 100, 90, { label: 'The Great Rime', lines: LINES.rime, pri: 3 });
  }

  // ---------- paths ----------
  function bfs(from, to) {
    var key = function (a, b) { return a + ',' + b; }, q = [[from[0], from[1]]], prev = {}, seen = {}, i, D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    seen[key(from[0], from[1])] = true;
    if (from[0] === to[0] && from[1] === to[1]) return [];
    while (q.length) {
      var c = q.shift();
      for (i = 0; i < 4; i++) {
        var nx = c[0] + D[i][0], ny = c[1] + D[i][1], k = key(nx, ny);
        if (seen[k] || !walkable(nx, ny)) continue;
        seen[k] = true; prev[k] = c;
        if (nx === to[0] && ny === to[1]) { var path = [[nx, ny]], cur = c; while (!(cur[0] === from[0] && cur[1] === from[1])) { path.unshift(cur); cur = prev[key(cur[0], cur[1])]; } return path; }
        q.push([nx, ny]);
      }
    }
    return [];
  }
  Rim._bfs = bfs;
  function nearestWalk(c) {
    if (walkable(c[0], c[1])) return c;
    for (var r = 1; r < 5; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) if (walkable(c[0] + dx, c[1] + dy)) return [c[0] + dx, c[1] + dy];
    return [L.arrival.gx, L.arrival.gy];
  }

  // ---------- the four residents ----------
  var ACTOR_IDS = ['orla-wick', 'sable-fox', 'elder-hoarwen', 'mabry-cinder', 'granny-floe', 'sten-holloway', 'lumi'];
  function actorPlace(a) {
    var p = iso(a.px, a.py);
    a.x = p.x; a.y = p.y + 6;
    a.img.setPosition(a.x, a.y).setDepth(depth(a.px, a.py) + 6).setFlipX(!a.vs && a.face > 0);
    a.sh.setPosition(a.x + 2, a.y - 2).setDepth(DEPTH.shadow + 1);
    moveZone(a.zone, a.x, a.y - 28, 34, 62);
  }
  function buildActors() {
    var sc = S.scene, sk = radialTex('rim-shadow', 96, [[0, 'rgba(6,12,30,0.62)'], [0.55, 'rgba(6,12,30,0.34)'], [1, 'rgba(6,12,30,0)']]);
    S.actors = ACTOR_IDS.map(function (id, n) {
      var look = LOOKS[id], key = 'rim-folk-' + id, vs = charOK() && !!safe('charSheet', function () { return art('csheet-' + id, function () { return charSheet(id); }); }, null); if (vs) texSheet(key, art('csheet-' + id, function () { return charSheet(id); })); else texSheet(key, art('sheet-' + id, function () { return folkSheet(id); }));
      var start = nearestWalk(SPOTS[PLANS[id].day[0].s]);
      var a = { id: id, name: look.name, role: look.role, cx: start[0], cy: start[1], px: start[0], py: start[1], path: [], task: null, until: 0, st: 'stand', hidden: false, alpha: 1, activity: PLANS[id].day[0].a, band: null, ti: null, face: 1, lineN: 0, key: key };
      a.vs = vs; a.dir = 'down'; a.img = reg(sc.add.image(0, 0, key, vs ? 'idle-down-0' : 'i0').setOrigin(0.5, 1).setScale(id === 'lumi' ? 1.6 : 2));   // v19: Lumi is a child
      a.sh = reg(sc.add.image(0, 0, sk).setDisplaySize(vs ? 40 : 30, vs ? 15 : 12).setAlpha(0.5));
      a.zone = zone('actor-' + id, 0, 0, 34, 62, { label: look.name, pri: 6, dyn: true, act: function () { actorClick(a); } });
      actorPlace(a); return a;
    });
  }
  function actorClick(a) {
    var L2 = FOLK_LINES[a.id], line = L2[a.lineN % L2.length]; a.lineN++;
    say(a.x, a.y - 66, line);
    if (S.opts.onInfo) safe('onInfo', function () { S.opts.onInfo({ name: a.name, role: a.role, activity: a.activity }); });
  }
  function actorStep(a, dt, now) {
    var band = S.night > 0.45 ? 'night' : 'day', pl = PLANS[a.id][band];
    if (a.band !== band) { a.band = band; a.task = null; a.ti = null; if (a.hidden) { a.hidden = false; a.alpha = 0.01; } }
    if (!a.task) {
      a.ti = a.ti == null ? ((Math.random() * pl.length) | 0) : (a.ti + 1) % pl.length;
      var T = pl[a.ti], tc = nearestWalk(SPOTS[T.s]); a.task = T; a.sk0 = null; a.target = tc; a.path = bfs([a.cx, a.cy], tc); a.st = a.path.length ? 'walk' : 'stand'; a.activity = a.path.length ? 'Walking over: ' + T.a.charAt(0).toLowerCase() + T.a.slice(1) : T.a;
      if (!a.path.length) a.until = now + (T.k === 'in' ? 2500 : rnd(T.d[0], T.d[1]) * 1000);
    }
    if (a.st === 'stand' && a.task && a.task.face && a.task.k !== 'skate') a.dir = a.task.face;
    if (a.st === 'walk') {
      if (!a.path.length) { a.st = 'stand'; a.until = now + (a.task.k === 'in' ? 2500 : rnd(a.task.d[0], a.task.d[1]) * 1000); a.activity = a.task.a; }
      else {
        var nx = a.path[0], dx = nx[0] - a.px, dy = nx[1] - a.py, dist = Math.hypot(dx, dy), step = 1.05 * dt / 1000;
        if (dist <= step) { a.px = nx[0]; a.py = nx[1]; a.cx = nx[0]; a.cy = nx[1]; a.path.shift(); }
        else { a.px += dx / dist * step; a.py += dy / dist * step; }
        var sx = dx - dy; if (Math.abs(sx) > 0.01) a.face = sx > 0 ? 1 : -1;
        if (dist > 0.001) a.dir = dirOfMove(dx, dy);
      }
    } else if (a.task && a.task.k === 'skate') {                     // v19: Granny Floe skates figure eights around her spot, whole loops only
      var PER = 9000;
      if (a.sk0 == null) { a.sk0 = now; a.until = a.sk0 + Math.max(1, Math.ceil((a.until - now) / PER)) * PER; }
      if (now >= a.until) { a.px = a.cx; a.py = a.cy; a.task = null; a.sk0 = null; }
      else {
        var th = (now - a.sk0) / PER * Math.PI * 2, nu = a.cx + Math.sin(th) * 1.8, nv = a.cy + Math.sin(th) * Math.cos(th) * 1.4;
        var sdx = nu - a.px, sdy = nv - a.py; a.px = nu; a.py = nv; if (Math.hypot(sdx, sdy) > 0.0005) { a.dir = dirOfMove(sdx, sdy); var ssx = sdx - sdy; if (Math.abs(ssx) > 0.0005) a.face = ssx > 0 ? 1 : -1; }
      }
    } else if (now > a.until) {
      if (a.task.k === 'in' && !a.hidden) { a.hidden = true; a.activity = 'Inside, tending the fire'; a.until = now + rnd(a.task.d[0], a.task.d[1]) * 1000; }
      else { if (a.hidden) { a.hidden = false; } a.task = null; }
    }
    // fade in/out for 'in' tasks
    var want = a.hidden ? 0 : 1; a.alpha += (want - a.alpha) * Math.min(1, dt / 260);
    var fr = a.vs ? (a.st === 'walk' ? 'walk-' + a.dir + '-' + (Math.floor(now / CSPECS[1].ms) % 6) : 'idle-' + a.dir + '-' + CSPECS[0].seq[Math.floor(now / CSPECS[0].ms + a.id.length) % CSPECS[0].seq.length]) : (a.st === 'walk' ? 'w' + (Math.floor(now / 160) % 4) : 'i' + (Math.floor(now / 700) % 2));
    a.img.setFrame(fr).setAlpha(a.alpha); a.sh.setAlpha(0.5 * a.alpha);
    a.img.setVisible(a.alpha > 0.03 && S.active); a.sh.setVisible(a.alpha > 0.03 && S.active); a.zone.off = a.alpha < 0.3;
    actorPlace(a);
  }
  Rim.list = function () { return (S.actors || []).map(function (a) { return { id: a.id, name: a.name, role: a.role, activity: a.activity, x: a.x, y: a.y, hidden: a.hidden && a.alpha < 0.3 }; }); };
  Rim.focus = function (id) {
    var a = (S.actors || []).filter(function (q) { return q.id === id; })[0]; if (!a) return null;
    S.focus = { a: a }; return { name: a.name, role: a.role, activity: a.activity };
  };
  Rim.unfocus = function () { S.focus = null; };

  // ---------- the Rime Hart ----------
  function buildHart() {
    var sc = S.scene; texSheet('rim-hart', art('hart2', hartSheetPix));
    var s = nearestWalk(SPOTS['d-mid']);
    var h = S.hart = { cx: s[0], cy: s[1], px: s[0], py: s[1], path: [], st: 'stand', until: 3000, face: 1, lineN: 0, seen: 0, lastCell: s[0] + ',' + s[1] };
    h.img = reg(sc.add.image(0, 0, 'rim-hart', 's0').setOrigin(0.5, 0.97).setScale(2));
    h.sh = reg(sc.add.image(0, 0, 'rim-shadow').setDisplaySize(64, 22).setAlpha(0.5));
    h.zone = zone('rime-hart', 0, 0, 84, 70, { label: 'Rime Hart', pri: 6, dyn: true, act: function () { hartClick(); } });
    hartPlace();
  }
  function hartPlace() {
    var h = S.hart, p = iso(h.px, h.py); h.x = p.x; h.y = p.y + 8;
    h.img.setPosition(h.x, h.y).setDepth(depth(h.px, h.py) + 6).setFlipX(h.face > 0); h.sh.setPosition(h.x + 4, h.y - 2).setDepth(DEPTH.shadow + 1);
    moveZone(h.zone, h.x, h.y - 32, 84, 70);
  }
  function hartClick() {
    var h = S.hart, L3 = ['The Rime Hart lifts its head. Its antlers chime like a spoon on a glass.', 'It blinks, slowly. Frost blooms wherever it looks.', 'It steps aside, leaving a neat row of frozen hoofprints, and goes back to thinking.'];
    say(h.x, h.y - 80, L3[h.lineN++ % L3.length]); sight('rime-hart');
    if (S.opts.onInfo) safe('onInfo', function () { S.opts.onInfo({ name: 'Rime Hart', role: 'Frost-antlered stag', activity: h.st === 'graze' ? 'Grazing on the glass floor' : h.st === 'walk' ? 'Wandering the glass isle' : 'Standing very still' }); });
  }
  function hartStep(dt, now) {
    var h = S.hart, i;
    if (h.st === 'walk') {
      if (!h.path.length) { h.st = Math.random() < 0.7 ? 'graze' : 'stand'; h.until = now + rnd(5000, 9000); }
      else {
        var nx = h.path[0], dx = nx[0] - h.px, dy = nx[1] - h.py, dist = Math.hypot(dx, dy), step = 0.85 * dt / 1000;
        if (dist <= step) { h.px = nx[0]; h.py = nx[1]; h.cx = nx[0]; h.cy = nx[1]; h.path.shift(); dropPrint(h, now); }
        else { h.px += dx / dist * step; h.py += dy / dist * step; }
        var sx = dx - dy; if (Math.abs(sx) > 0.01) h.face = sx > 0 ? 1 : -1;
      }
    } else if (now > h.until) {
      var tries = 0, t = null;
      while (tries++ < 30) { var gx = 16 + ((Math.random() * 9) | 0), gy = 8 + ((Math.random() * 12) | 0); if (walkable(gx, gy) && (gx !== h.cx || gy !== h.cy)) { t = [gx, gy]; break; } }
      if (t) { h.path = bfs([h.cx, h.cy], t); if (h.path.length) h.st = 'walk'; }
      if (h.st !== 'walk') h.until = now + 3000;
    }
    var fr = h.st === 'walk' ? 'w' + (Math.floor(now / 170) % 4) : h.st === 'graze' ? 'g' + (Math.floor(now / 900) % 2) : 's' + (Math.floor(now / 900) % 2);
    h.img.setFrame(fr); hartPlace();
    for (i = 0; i < S.prints.length; i++) { var pr = S.prints[i]; if (pr.t < 0) continue; var age = now - pr.t; if (age > 14000) { pr.t = -1; pr.img.setVisible(false); } else pr.img.setAlpha(0.8 * (1 - age / 14000)); }
  }
  function dropPrint(h, now) {
    var pr = S.prints[S.printN++ % S.prints.length], p = iso(h.px, h.py);
    pr.t = now; pr.img.setPosition(p.x + (S.printN % 2 ? -5 : 5), p.y + 8 + (S.printN % 2 ? 3 : -2)).setVisible(S.active).setAlpha(0.8).setRotation(h.face > 0 ? 0.5 : -0.5);
  }

  // ---------- the Glacier Whale ----------
  function buildWhale() {
    var sc = S.scene, o = IA.cnv(232, 76); o.g.drawImage(paintWhalePix(false), 0, 0); o.g.drawImage(paintWhalePix(true), 116, 0);
    texSheet('rim-whale', { c: o.c, names: ['f', 'a'], fw: 116, fh: 76 });
    var p = iso(14.4, 16.2), w = S.whale = { x: p.x, y: p.y + 6, awake: false, t0: 0, lineN: 0, seen: 0 };
    w.img = reg(sc.add.image(w.x, w.y, 'rim-whale', 'f').setOrigin(58 / 116, 66 / 76).setScale(2).setDepth(depth(14.4, 16.2) + 2));
    shadow(14.6, 16.3, 260, 90);
    w.zone = zone('glacier-whale', w.x, w.y - 56, 210, 130, { label: 'Glacier whale', pri: 6, act: function () { whaleClick(); } });
    w.spout = []; for (var i = 0; i < 10; i++) w.spout.push({ img: reg(S.scene.add.image(0, 0, 'rim-flake').setScale(2).setBlendMode(BM('ADD')).setDepth(DEPTH.drift + 2).setAlpha(0).setVisible(false)), ph: i / 10 });
  }
  function whaleClick() {
    var w = S.whale, now = S.scene.time ? S.scene.time.now : 0;
    if (!w.awake) { w.awake = true; w.t0 = now; w.img.setFrame('a'); say(w.x + 60, w.y - 150, '...mmph. Five more minutes, glacier.'); sight('glacier-whale'); }
    else say(w.x + 60, w.y - 150, ['It blinks one enormous eye at you and tries, politely, to look frozen.', 'The ice around it creaks. It is not a complaint. It is a yawn.'][w.lineN++ % 2]);
    if (S.opts.onInfo) safe('onInfo', function () { S.opts.onInfo({ name: 'Glacier Whale', role: 'Frozen mid-leap', activity: 'Pretending to be asleep' }); });
  }
  function whaleStep(now) {
    var w = S.whale, i;
    if (w.awake && now - w.t0 > 7000) { w.awake = false; w.img.setFrame('f'); say(w.x + 60, w.y - 150, 'It sinks back into the ice with a long, satisfied creak.'); }
    var wob = w.awake ? Math.sin((now - w.t0) * 0.006) * 3 : 0;
    w.img.setPosition(w.x, w.y + wob);
    for (i = 0; i < w.spout.length; i++) {
      var s = w.spout[i], k = ((now * 0.0011 + s.ph) % 1), on = w.awake && now - w.t0 < 5200;
      s.img.setVisible(S.active && on);
      if (on) s.img.setPosition(w.x + 66 + Math.sin(k * 7 + i) * 6 * k, w.y - 98 - k * 56).setAlpha(Math.sin(k * Math.PI) * 0.9);
    }
  }

  // ---------- moths and wisps ----------
  function mothClick(m) {
    m.flee = S.scene.time ? S.scene.time.now : 0; sight('ice-moth');
    say(m.img.x, m.img.y - 28, ['An ice moth startles into a loop, scattering frost-light.', 'The moth flutters off, leaving a sparkle and no apology.', 'It lands on the tip of your pointer for a moment. Then it remembers it is shy.'][(m.n = (m.n || 0) + 1) % 3]);
  }
  function wispClick(w) {
    w.pulse = S.scene.time ? S.scene.time.now : 0; sight('snow-wisp');
    say(w.x, w.y - 28, ['A snow-wisp giggles in static and hides behind your pointer.', 'It spins twice, very pleased with itself.', 'Cold, soft and slightly sticky. It follows you anyway.'][(w.n = (w.n || 0) + 1) % 3]);
  }
  function inView(x, y) { var cam = camOf(), v = cam && cam.worldView; if (!v) return true; return x > v.x + 16 && x < v.x + v.width - 16 && y > v.y + 16 && y < v.y + v.height - 16; }

  // ---------- pointer ----------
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
      safe('zone-' + z.id, function () { if (z.egg) clickEgg(z.egg); else if (z.act) z.act(z); else if (z.lines && z.lines.length) say((z.x0 + z.x1) / 2, z.y0, lineOf(z)); });
    });
    sc.input.on('pointermove', function (p) {
      if (!S.active) return;
      var w = wp(p); if (w) S.ptr = { x: w.x, y: w.y, t: sc.time ? sc.time.now : 0 };
      if (p.isDown && down && Math.hypot(p.x - down.x, p.y - down.y) > 10) S.focus = null;
      if (p.isDown || inRoom()) { setHover(null); return; }
      setHover(w ? zoneAtPoint(w.x, w.y) : null);
    });
  }
  Rim._zones = function () { return S.zones; };
  Rim._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; if (z.egg) clickEgg(z.egg); else if (z.act) z.act(z); else if (z.lines.length) say((z.x0 + z.x1) / 2, z.y0, lineOf(z)); return z.id; };

  // =====================================================================================================
  // install / camera / transitions
  // =====================================================================================================
  function resetState() { S.objs = []; S.zones = []; S.glows = []; S.hov = null; S.hovTag = null; S.tip = null; S.sighted = S.sighted || {}; S.seenT = {}; }
  function setVisibleAll(v) { for (var i = 0; i < S.objs.length; i++) { try { S.objs[i].setVisible(v); } catch (e) { /* destroyed */ } } }
  Rim.install = function (scene, opts) {
    if (S.installed) return Rim;
    IA = GW.IslandArt;
    if (!scene || !scene.add || !IA) { warn('install skipped: scene or js/island-art.js missing'); return Rim; }
    S.installed = true; S.scene = scene; S.opts = opts || {};
    S.getTime = typeof S.opts.getTime === 'function' ? S.opts.getTime : function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    resetState(); ART = {}; plan();
    (S.opts.eggs || []).forEach(function (e) { if (e && e.found) S.foundSet[e.id] = true; });
    var t0 = Date.now();
    safe('ground', buildGround); safe('structures', buildStructures); safe('props', buildProps); safe('lake', buildLake); safe('fx', buildFx);
    safe('eggs', buildEggs); safe('lake-vis', lakeVisual); safe('zones', buildZones); safe('actors', buildActors); safe('hart', buildHart); safe('whale', buildWhale); safe('input', installInput);
    S.buildMs = Date.now() - t0;
    setVisibleAll(false);
    S.ready = true;
    return Rim;
  };

  function moveGrade(toRim) {
    var w = S.scene && S.scene.__gwWorld;
    if (!w || !w.grade) return;
    var b = bounds(), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (toRim) {
      if (!S.home) S.home = { gx: w.grade.x, gy: w.grade.y, bx: w.bloom && w.bloom.x, by: w.bloom && w.bloom.y, vx: w.vign && w.vign.x, vy: w.vign && w.vign.y, vw: w.vign && w.vign.displayWidth, vh: w.vign && w.vign.displayHeight };
      w.grade.setPosition(cx, cy);
      if (w.bloom) w.bloom.setPosition(cx, cy);
      if (w.vign) { w.vign.setPosition(cx, cy + 180); w.vign.setDisplaySize(b.w * 1.45, b.h * 1.3); }
    } else if (S.home) {
      w.grade.setPosition(S.home.gx, S.home.gy);
      if (w.bloom) w.bloom.setPosition(S.home.bx, S.home.by);
      if (w.vign) { w.vign.setPosition(S.home.vx, S.home.vy); w.vign.setDisplaySize(S.home.vw, S.home.vh); }
      S.home = null;
    }
  }
  function camOf() { return S.scene && S.scene.cameras && S.scene.cameras.main; }
  function swapIn() {
    var cam = camOf(), b = bounds(), a = iso(L.arrival.gx + 1, L.arrival.gy + 0.5);
    if (S.active) return;
    S.active = true;
    safe('vb', function () { if (cam && typeof cam.getBounds === 'function') { var vb = cam.getBounds(); if (vb && vb.width) S.vb = { x: vb.x, y: vb.y, w: vb.width, h: vb.height }; } });
    safe('unfocus', function () { if (GW.Activities && GW.Activities.unfocus) GW.Activities.unfocus(); });
    setVisibleAll(true); if (GW.RimFox) safe("fox", GW.RimFox.show); safe('lake-vis', lakeVisual);
    moveGrade(true);
    if (cam) { safe('stopFollow', function () { if (cam.stopFollow) cam.stopFollow(); }); cam.setBounds(b.x, b.y, b.w, b.h); var cx = a.x + 120, cy = a.y + 10; safe('centroid', function () { var land = plan().land, n = 0, sx = 0, sy = 0, k, c, q; for (k in land) { if (!land[k]) continue; c = k.split(','); q = iso(+c[0], +c[1]); sx += q.x; sy += q.y; n++; } if (n) { cx = sx / n; cy = sy / n; } }); cam.centerOn(cx, cy); }
    var s = st();
    if (s.lit.length >= BRAZ.length) { S.thaw = S.thaw || { t0: null, p: s.thawed ? 1 : 0 }; if (s.thawed && S.thaw.p < 1 && S.thaw.t0 == null) S.thaw.p = 1; }
    thawVisual(S.thaw ? S.thaw.p : 0);
    dayState(); applyLight(0);
    S.ambOn = false; ambience();
    fire('enter');
  }
  function swapOut() {
    var cam = camOf();
    if (!S.active) return;
    S.active = false;
    setHover(null); S.focus = null;
    if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } S.tip = null; }
    setVisibleAll(false); if (GW.RimFox) safe("fox", GW.RimFox.hide);
    moveGrade(false);
    if (cam) { var vb = S.vb || (S.scene.world && S.scene.world.bounds) || { x: -1056, y: -480, w: 2432, h: 1680 }; cam.setBounds(vb.x, vb.y, vb.w, vb.h); }
    if (S.ambOn) { S.ambOn = false; safe('amb', function () { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); }); }
    fire('leave');
  }
  function ambience() {
    var inR = !!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen());
    if (inR) { S.ambOn = false; return; }
    if (S.ambOn) return;
    S.ambOn = true; safe('amb', function () { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('rimeveil'); });
  }
  function alreadyBlack(cam) { var f = cam && cam.fadeEffect; return !!(f && (f.isComplete || (f.isRunning && f.direction))); }
  function transition(swap, o) {
    o = o || {};
    var cam = camOf(), done = false;
    function go() { if (done) return; done = true; swap(); if (cam && cam.fadeIn && o.fade !== false) safe('fadeIn', function () { cam.fadeIn(o.fadeIn || 800, 6, 12, 28); }); }
    if (!cam || o.fade === false || alreadyBlack(cam) || !cam.fadeOut) { go(); return true; }
    safe('fadeOut', function () { cam.fadeOut(o.fadeOut || 420, 6, 12, 28, function (c, pr) { if (pr >= 1) go(); }); });
    if (root.setTimeout) root.setTimeout(go, (o.fadeOut || 420) + 240);
    return true;
  }
  function crossIn() {                                              // runs while the screen is dark: leave the Isle (if it is on screen), then show the realm
    var I = GW.Island, is = I && I._state && I._state();
    if (I && I.active && I.active()) { if (is) is.moving = false; safe('isle-leave', function () { I.leave({ fade: false }); }); if (is) is.moving = false; }
    swapIn();
    var s = st(); if (!s.visited) { s.visited = true; stWrite(); }
  }
  function crossOut() {                                             // runs while dark: hide the realm, put the camera back, show the Isle at the portal
    swapOut();
    var I = GW.Island, is = I && I._state && I._state();
    if (I && I.enter && I.ready && I.ready()) {
      if (is) is.moving = false; safe('isle-enter', function () { I.enter({ fade: false }); }); if (is) is.moving = false;
      safe('isle-cam', function () { var cam = camOf(), g = is && is.gate; if (cam && g && g.c) cam.centerOn(g.c.x + 70, g.c.y + 70); });
    }
  }
  Rim.enter = function (o) { if (!S.ready || S.active || (S.moving && !(o && o.fade === false))) return false; S.moving = true; transition(crossIn, o); if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 1000); else S.moving = false; return true; };
  Rim.leave = function (o) { if (!S.ready || !S.active || (S.moving && !(o && o.fade === false))) return false; S.moving = true; transition(crossOut, o); if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 1000); else S.moving = false; return true; };

  // =====================================================================================================
  // per frame
  // =====================================================================================================
  function applyLight(time) {
    var n = S.night, d = S.dusk, i, k;
    var win = clamp(0.35 + n * 0.65 + d * 0.3, 0, 1), cold = clamp(0.55 + n * 0.45, 0, 1), lit = st().lit.length / BRAZ.length;
    for (i = 0; i < S.glows.length; i++) {
      var g = S.glows[i], a = (g.kind === 'win' ? win : g.kind === 'cold' ? cold * (0.7 + 0.3 * Math.sin(time * 0.0016)) : (0.3 + 0.12 * Math.sin(time * 0.0021) + lit * 0.55)) * (g.amp == null ? 1 : g.amp);
      for (k = 0; k < g.imgs.length; k++) g.imgs[k].setAlpha(clamp(a, 0, 1));
    }
    if (S.veins) S.veins.setAlpha(clamp(0.38 + 0.3 * n + 0.12 * Math.sin(time * 0.0011), 0, 1));
    if (S.rimeGlow && S.rimeP >= 1) S.rimeGlow.imgs.forEach(function (im) { im.setAlpha(0); });
  }

  Rim.update = function (time, delta) {
    if (!S.ready || !S.active) return;
    safe('rim-update', function () {
      var i, s, dt = Math.min(delta || 16, 80);
      dayState();
      var n = S.night, d = S.dusk;
      S.lastLight = S.lastLight || 0;
      if (time - S.lastLight > 90) { S.lastLight = time; applyLight(time); }
      // braziers
      for (i = 0; i < S.braz.length; i++) {
        var b = S.braz[i], fl = 0.92 + 0.08 * Math.sin(time * 0.013 + b.ph) + 0.05 * Math.sin(time * 0.031 + b.ph * 2);
        if (b.lit) {
          b.img.setFrame('f' + (Math.floor(time / 105 + b.ph * 3) % 4));
          var burst = b.flash >= 0 && time - b.flash < 900 ? 1 - (time - b.flash) / 900 : 0;
          b.pool.setAlpha(clamp((0.42 + 0.4 * n + 0.15 * d) * fl + burst * 0.4, 0, 1)); b.bulb.setAlpha(clamp((0.7 + 0.25 * n) * fl + burst * 0.3, 0, 1)).setDisplaySize(70 + burst * 40, 70 + burst * 40); b.cold.setAlpha(0);
        } else { b.img.setFrame('cold'); b.pool.setAlpha(0); b.bulb.setAlpha(0); b.cold.setAlpha(clamp((0.16 + 0.3 * n) * (0.7 + 0.3 * Math.sin(time * 0.004 + b.ph * 3)), 0, 1)); }
      }
      // frost lamps
      for (i = 0; i < S.lamps.length; i++) { s = S.lamps[i]; var la = (0.92 + 0.08 * Math.sin(time * 0.006 + s.ph)); s.pool.setAlpha((0.16 + 0.5 * n + 0.12 * d) * la); s.bulb.setAlpha((0.45 + 0.5 * n) * la); }
      // aurora, snow, veins
      for (i = 0; i < S.aurora.length; i++) { s = S.aurora[i]; s.img.x = s.bx + Math.sin(time * 0.00018 + s.ph) * 90; s.img.y = s.by + Math.sin(time * 0.00027 + s.ph * 1.7) * 18; s.img.setAlpha(clamp((0.12 + 0.2 * n) * (0.65 + 0.35 * Math.sin(time * 0.00042 + s.ph * 2.3)), 0, 1)); }
      var bnd = bounds();
      for (i = 0; i < S.snow.length; i++) { s = S.snow[i]; s.img.x = s.bx + Math.sin(time * 0.0007 + s.ph) * s.amp; s.img.y = bnd.y + ((s.by - bnd.y + time * s.sp) % bnd.h); }
      for (i = 0; i < S.sparkImgs.length; i++) { s = S.sparkImgs[i]; var sa = 0.5 + 0.5 * Math.sin(time * 0.0023 + s.ph * 1.9); s.img.setAlpha(sa * sa * sa * 0.95); }
      // chimney smoke and thaw steam
      var thawing = S.thaw && S.thaw.p < 1, afterT = S.rimeP >= 1;
      for (i = 0; i < S.puffs.length; i++) {
        s = S.puffs[i];
        var p = ((time * 0.00026 + s.off) % 1 + 1) % 1, base = s.kind === 'smoke' ? 0.42 : (thawing ? 0.5 : afterT ? 0.16 : 0);
        s.img.setPosition(s.x + Math.sin(p * 5 + s.off * 9) * 5 + p * 14, s.y - p * (s.kind === 'steam' ? 70 : 52));
        s.img.setScale((0.45 + p * 1.0) * s.big).setAlpha(Math.sin(p * Math.PI) * base * (1 - 0.3 * n));
      }
      // the Great Rime thaws
      if (S.thaw && S.thaw.p < 1) {
        if (S.thaw.t0 == null) { S.thaw.t0 = time; safe('shake', function () { camOf().shake(500, 0.002); }); }
        S.thaw.p = clamp((time - S.thaw.t0) / 4600, 0, 1); thawVisual(S.thaw.p);
        if (S.thaw.p >= 1) say(S.rimePos.x, S.rimePos.y - 70, 'The Great Rime lets go with a long, relieved sigh. There is a teapot in the puddle.');
      }
      // folk, hart, whale
      for (i = 0; i < S.actors.length; i++) actorStep(S.actors[i], dt, time);
      hartStep(dt, time); whaleStep(time); safe('lake', function () { lakeStep(dt, time); }); if (GW.RimFox) GW.RimFox.update(time, dt);
      // mittens shuffle
      if (S.mitten && S.mitten.img) { var mf = Math.floor(time / 1300) % 3 === 0 || (S.mitT != null && time - S.mitT < 1600 && Math.floor(time / 180) % 2); S.mitten.img.setTexture(mf ? 'rim-mit1' : 'rim-mit0'); }
      // the mirror: a ripple on a click of the reflection egg is only in the glow; nothing else to do
      // moths
      for (i = 0; i < S.moths.length; i++) {
        var m = S.moths[i], fl2 = m.flee != null && time - m.flee < 1400 ? (time - m.flee) / 1400 : -1, ang = time * m.sp + m.ph;
        var mx = m.cx + Math.cos(ang) * m.rx * (fl2 >= 0 ? 1 + fl2 * 1.6 : 1), my = m.cy + Math.sin(ang * 1.3) * m.ry - (fl2 >= 0 ? Math.sin(fl2 * Math.PI) * 30 : 0);
        m.img.setPosition(mx, my).setFrame && 0; m.img.setTexture(Math.floor(time / 110 + i) % 2 ? 'rim-moth0' : 'rim-moth1'); m.img.setFlipX(Math.sin(ang) > 0);
        m.glow.setPosition(mx, my).setAlpha(clamp(0.25 + 0.55 * n + 0.1 * d, 0, 1) * (0.7 + 0.3 * Math.sin(time * 0.005 + i)));
        m.img.setAlpha(0.55 + 0.45 * n); moveZone(m.zone, mx, my, 30, 26);
      }
      // wisps follow the pointer (or drift near the lantern-keeper)
      var recent = S.ptr && time - S.ptr.t < 6000;
      for (i = 0; i < S.wisps.length; i++) {
        var w = S.wisps[i], tx, ty;
        if (recent) { tx = S.ptr.x + Math.cos(time * 0.0016 + w.ph) * 34; ty = S.ptr.y - 26 + Math.sin(time * 0.0021 + w.ph) * 18; }
        else { var a0 = S.actors[0]; tx = a0.x + Math.cos(time * 0.0007 + w.ph * 2) * 70; ty = a0.y - 40 + Math.sin(time * 0.0011 + w.ph) * 24; }
        var kk = Math.min(1, dt / (recent ? 380 : 700)); w.x += (tx - w.x) * kk; w.y += (ty - w.y) * kk;
        var pu = w.pulse != null && time - w.pulse < 900 ? 1 - (time - w.pulse) / 900 : 0, wa = clamp(0.5 + 0.35 * Math.sin(time * 0.005 + w.ph * 3) + pu * 0.4, 0, 1) * (0.55 + 0.45 * n);
        w.img.setPosition(w.x, w.y).setDisplaySize(36 + pu * 30, 36 + pu * 30).setAlpha(wa); w.core.setPosition(w.x, w.y).setFrame('f' + (Math.floor(time / 180 + i) % 3)).setFlipX(w.x < (S.ptr ? S.ptr.x : w.x)).setAlpha(clamp(0.45 + wa * 0.9, 0, 1));
        moveZone(w.zone, w.x, w.y, 34, 34);
      }
      // sightings: in view for a second
      var inRm = !!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen());
      if (!inRm) {
        S.seenT = S.seenT || {};
        var watch = function (id, x, y) { if (S.sighted[id]) return; if (inView(x, y)) { S.seenT[id] = (S.seenT[id] || 0) + dt; if (S.seenT[id] >= 1000) sight(id); } else S.seenT[id] = 0; };
        watch('rime-hart', S.hart.x, S.hart.y - 30); watch('glacier-whale', S.whale.x, S.whale.y - 50);
        watch('ice-moth', S.moths[0].img.x, S.moths[0].img.y); if (S.lake && S.lake.hare.t0 >= 0) watch('skate-hare', S.lake.hare.x, S.lake.hare.y - 14); watch('snow-wisp', S.wisps[0].x, S.wisps[0].y);
      }
      // follow a resident when asked
      if (S.focus) { var cam = camOf(), fa = S.focus.a; if (cam && cam.centerOn) { var cx = cam.midPoint ? cam.midPoint.x : fa.x, cy = cam.midPoint ? cam.midPoint.y : fa.y; cam.centerOn(cx + (fa.x - cx) * 0.08, cy + (fa.y - 30 - cy) * 0.08); } }
      // the room bed comes back after a visit inside the inn or the observatory
      S.ambT = (S.ambT || 0) - dt; if (S.ambT <= 0) { S.ambT = 1500; ambience(); }
    });
  };
  Rim._debug = function () { return { objs: S.objs.length, zones: S.zones.length, ms: S.buildMs, active: S.active, ready: S.ready, lit: st().lit.length, thawed: st().thawed, sighted: Object.keys(S.sighted || {}) }; };
  Rim.sighted = function () { return Object.keys(S.sighted || {}); };
})();
