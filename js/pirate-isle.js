/* Griffinwood Village - js/pirate-isle.js  (v19)  Saltfang Key, the pirate isle
 * A fourth small map drawn far off in the same Phaser scene (world x offset +18000; village 0, Brinehaven +6000, Rimeveil +12000),
 * reached by the ferry from the village south pier (js/ferry.js, destination 'saltfang').
 * Plain browser script; attaches GW.Pirate. Needs js/island-art.js (GW.IslandArt) and js/world-art.js (GW.WorldArt) at install time;
 * uses GW.World (egg glints, daylight grade), GW.Interior ('pirate-deck', 'pirate-tavern', 'pirate-cave', 'pirate-lighthouse'),
 * GW.Ferry (sailBack), GW.Audio when they exist. Fails soft. All art is original, painted in code; nods to other games are words only.
 *
 * Shared API (mirror of GW.Island; js/pirate-life.js codes against it):
 *   GW.Pirate.world   { cols, rows, iso(gx,gy)->{x,y} (with the offset), depth(gx,gy), blocked:Set<'gx,gy'>, spots:{id:{gx,gy,facing}},
 *                       bounds:{x,y,w,h}, center, offset, land(gx,gy), ferryBerth:{gx,gy}, cellAt(x,y)->{gx,gy}, wrecks:[{id,gx,gy,perch:{x,y}}] }
 *   GW.Pirate.install(scene, opts)   opts: { getTime, onEgg(id), onInfo(info), onSight(id), eggs:[{id,label,found?}], isFound(id) }
 *   GW.Pirate.update(time, delta)    every frame; cheap when the isle is not on screen
 *   GW.Pirate.enter(o) / leave(o)    camera jump + fade (o.fade=false to skip); leave() returns the camera to the village south pier
 *   GW.Pirate.active() / ready() / on(fn)   fn('enter'|'leave')
 *   GW.Pirate.markFound(id) / eggSprites / say(gx,gy,text) / nightK() / duskK()
 *   GW.Pirate.beamAngle()            current plan-angle of the false lighthouse beam (radians, a/b plane), null by day
 * Spots: ferry-landing, dock-end, arrival, ship-gangplank, jetty-end, tavern-door, tavern-front, cave-door, cave-front, lies-door, lies-front,
 *   fire-n, fire-e, fire-s, fire-w, wanted-front, hammock, lookout, beach-1..4, palm-shade, rowboat-side, barrels, spit-end, headland.
 * Eggs (room 'pirate'): pir-wreck-bell, pir-wreck-figurehead, pir-bottle-letter, pir-plank-sign, pir-x-marks-wrong, pir-nest-gull.
 * v21: the rival ship (js/pirate-rival.js, GW.PirateRival) is built into the isle through a small kit (buildRival) and adds the eggs
 *   rival-duck-figurehead, rival-sock-cannonball, rival-scoreboard. Clicking the bow or stern wreck dives it ('dive-bow' / 'dive-stern',
 *   js/interior-pirate2.js); the Duchess opens 'duchess-deck'. During a duel the Purring Tempest cannot be boarded (everyone is at the guns).
 *   New spots: scoreboard-front, shore-cheer.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Pirate = (GW.Pirate = GW.Pirate || {});
  var COLS = 30, ROWS = 22, OX = 18000, OY = 0;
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
  function hexs(c) { return '#' + ('000000' + (c >>> 0).toString(16)).slice(-6); }

  // ---------- layout (cells) ----------
  var BLOBS = [[14, 10.5, 9.2, 6.4], [23.6, 4.4, 4.3, 3.5], [5.0, 13.6, 3.7, 2.4], [21, 14, 3.4, 2.6]];
  function field(u, v) {
    var d = 9, i;
    for (i = 0; i < BLOBS.length; i++) { var b = BLOBS[i]; d = Math.min(d, Math.hypot((u - b[0]) / b[2], (v - b[1]) / b[3])); }
    var n = (fbm(u * 0.55 + 31, v * 0.55 + 4) - 0.5) * 0.32 + (fbm(u * 1.7 + 8, v * 1.7 + 3) - 0.5) * 0.1;
    return (d + n - 1) * 4.6;
  }
  Pirate.field = field;
  var L = {
    tavern: { x0: 10, y0: 6, nx: 4, ny: 3 },
    cave: { x: 23.5, y: 3.4 },
    lies: { x: 3.5, y: 13.5 },
    jetty: { a: 16, b0: 16, b1: 20 },
    ship: { a: 14.35, b: 19.5 },
    pier: { x0: 23, y0: 10, nx: 5, ny: 2 },
    fire: { x: 16, y: 11 },
    wanted: { x: 18, y: 8 },
    hammock: { x: 12, y: 13 },
    rowboat: { x: 20, y: 15.2 },
    paths: [
      [[26, 10.5], [21, 10.6], [16, 11], [14.3, 7.3]],
      [[16, 11], [16, 15.8]],
      [[16, 11], [19, 8.4], [22.2, 6.3]],
      [[14.3, 7.3], [9, 10], [5.6, 13.3]],
      [[16, 11], [12, 13.3], [9, 15]]
    ],
    wrecks: [
      { id: 'bow', gx: -4.6, gy: 8.4, flip: false },
      { id: 'reef', gx: -2.2, gy: 13.8, flip: false },
      { id: 'mast', gx: 0.2, gy: 18.0, flip: false },
      { id: 'stern', gx: 5.6, gy: 20.2, flip: false },
      { id: 'skiff', gx: 28.6, gy: 1.6, flip: true }
    ]
  };
  Pirate.layout = L;

  // ---------- planning (pure, no DOM) ----------
  var PLAN = null;
  function propList() {
    return [
      { k: 'palm', gx: 8, gy: 8, block: true, s: 1 }, { k: 'palm', gx: 7, gy: 11, block: true, s: 2 }, { k: 'palm', gx: 11, gy: 13, block: true, s: 3 },
      { k: 'palm', gx: 13, gy: 13, block: true, s: 4, n: 1 }, { k: 'palm', gx: 19, gy: 6, block: true, s: 5 }, { k: 'palm', gx: 20, gy: 12, block: true, s: 6 },
      { k: 'palm', gx: 17, gy: 14, block: true, s: 7 }, { k: 'palm', gx: 9, gy: 5, block: true, s: 8 }, { k: 'palm', gx: 22, gy: 14, block: true, s: 9 },
      { k: 'palm', gx: 15, gy: 5, block: true, s: 10 }, { k: 'palm', gx: 6, gy: 15, block: true, s: 11 },
      { k: 'barrel', gx: 14, gy: 9, block: true, say: 'barrel' }, { k: 'barrel', gx: 15, gy: 9, block: true, say: 'barrel' }, { k: 'crates', gx: 10, gy: 9, block: true, say: 'crates' },
      { k: 'barrel', gx: 17, gy: 16, block: true, say: 'barrel' }, { k: 'crate', gx: 15, gy: 16, block: true, say: 'crates' },
      { k: 'barrel', gx: 22, gy: 11, block: true, say: 'barrel' }, { k: 'crates', gx: 22, gy: 9, block: true, say: 'crates' },
      { k: 'rocks', gx: 26, gy: 6, block: true }, { k: 'rocks', gx: 21, gy: 2, block: true }, { k: 'rocks', gx: 2, gy: 12, block: true }, { k: 'rocks', gx: 3, gy: 16, block: true },
      { k: 'rocks', gx: 25, gy: 7, block: true }
    ];
  }
  function plan() {
    if (PLAN) return PLAN;
    var blocked = {}, spots = {}, land = {}, x, y;
    function key(a, b) { return a + ',' + b; }
    function inb(a, b) { return a >= 0 && b >= 0 && a < COLS && b < ROWS; }
    function block(a, b) { a = Math.round(a); b = Math.round(b); if (inb(a, b)) blocked[key(a, b)] = true; }
    function unblock(a, b) { delete blocked[key(a, b)]; }
    function rectBlock(x0, y0, nx, ny) { for (var b = y0; b < y0 + ny; b++) for (var a = x0; a < x0 + nx; a++) block(a, b); }
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) { if (field(x, y) < -0.6) land[key(x, y)] = true; else block(x, y); }
    var T = L.tavern; rectBlock(T.x0, T.y0, T.nx, T.ny);
    [[T.x0 + T.nx - 0.15, T.y0 - 0.1], [T.x0 + T.nx - 0.15, T.y0 + T.ny - 0.6], [T.x0 + 0.2, T.y0 + T.ny - 0.12], [T.x0 + 2.4, T.y0 + T.ny - 0.12]].forEach(function (q) { block(q[0], q[1]); });   // v21.1: the barrel buttresses are solid (walkers went through them)
    rectBlock(22, 2, 4, 3);                                            // the cave headland rocks
    rectBlock(3, 13, 2, 2);                                            // the Lighthouse of Lies
    block(L.fire.x, L.fire.y); block(L.wanted.x, L.wanted.y); block(19, 13);          // v21: (19,13) the duel scoreboard
    block(L.rowboat.x, L.rowboat.y); block(L.rowboat.x - 1, L.rowboat.y);   // v21.1: the beached rowboat (the v21 comment had swallowed this line)
    var props = propList();
    props.forEach(function (p) { if (p.block) block(p.gx, p.gy); });
    for (y = L.jetty.b0; y <= L.jetty.b1; y++) unblock(L.jetty.a, y);
    for (y = L.pier.y0; y < L.pier.y0 + L.pier.ny; y++) for (x = L.pier.x0; x < L.pier.x0 + L.pier.nx; x++) unblock(x, y);
    unblock(14, 7); unblock(23, 5); unblock(24, 5); unblock(5, 13); unblock(5, 14);
    function fixed(name, gx, gy, facing) { spots[name] = { gx: gx, gy: gy, facing: facing || 'down' }; }
    fixed('ferry-landing', 26, 10, 'right'); fixed('dock-end', 27, 11, 'right');
    fixed('ship-gangplank', 16, 18, 'left'); fixed('jetty-end', 16, 20, 'down');
    fixed('tavern-door', 14, 7, 'left'); fixed('tavern-front', 16, 7, 'left');
    fixed('cave-door', 23, 5, 'up'); fixed('cave-front', 22, 7, 'up');
    fixed('lies-door', 5, 13, 'left'); fixed('lies-front', 7, 13, 'left');
    fixed('fire-n', 16, 10, 'down'); fixed('fire-e', 17, 11, 'left'); fixed('fire-s', 16, 12, 'up'); fixed('fire-w', 15, 11, 'right');
    fixed('wanted-front', 19, 9, 'left'); fixed('hammock', 12, 13, 'down'); fixed('lookout', 21, 9, 'right');
    fixed('beach-1', 7, 15, 'down'); fixed('beach-2', 19, 16, 'down'); fixed('beach-3', 23, 13, 'right'); fixed('beach-4', 7, 9, 'left');   // v21.1: beach-3 was out at sea (24,12); beach-1 (was 9,15) sat behind the Tempest's sails, palm-shade (18,13) behind the scoreboard, wanted-front (18,9) under a palm's leaves
    fixed('palm-shade', 17, 13, 'down'); fixed('rowboat-side', 20, 16, 'up'); fixed('barrels', 13, 10, 'up');
    fixed('spit-end', 2, 14, 'left'); fixed('headland', 26, 4, 'right');
    fixed('scoreboard-front', 19, 14, 'up'); fixed('shore-cheer', 17, 15, 'down');   // v21: the duel
    spots.arrival = { gx: spots['ferry-landing'].gx, gy: spots['ferry-landing'].gy, facing: 'left' };
    Object.keys(spots).forEach(function (k) { unblock(spots[k].gx, spots[k].gy); });
    var bounds = { x: OX - 1000, y: -380, w: 2200, h: 1360 };
    PLAN = { blocked: blocked, spots: spots, land: land, props: props, bounds: bounds };
    return PLAN;
  }
  Pirate._plan = plan;

  var world = {
    cols: COLS, rows: ROWS, iso: iso, depth: depth, offset: { x: OX, y: OY },
    bounds: { x: OX - 1000, y: -380, w: 2200, h: 1360 },
    center: iso(14, 10.5),
    blocked: new Set(), spots: {}, props: [],
    ferryBerth: { gx: 28.4, gy: 11.4 },
    land: function (gx, gy) { return field(gx, gy) < 0; },
    cellAt: function (x, y) { var X = x - OX, Y = y - OY, gx = Y / 32 + X / 64, gy = Y / 32 - X / 64; return { gx: Math.round(gx), gy: Math.round(gy) }; },
    wrecks: []
  };
  (function () { var P = plan(); world.blocked = new Set(Object.keys(P.blocked)); world.spots = P.spots; world.bounds = P.bounds; })();
  Pirate.world = world;
  Pirate.eggSprites = {};

  var S = { active: false, ready: false, listeners: [], scene: null, opts: {}, night: 0, dusk: 0 };
  Pirate.active = function () { return !!S.active; };
  Pirate.ready = function () { return !!S.ready; };
  Pirate.on = function (fn) { if (typeof fn === 'function' && S.listeners.indexOf(fn) < 0) S.listeners.push(fn); };
  function fire(ev) { S.listeners.slice().forEach(function (f) { try { f(ev); } catch (e) { warn('listener', e && e.message); } }); }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Pirate]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); return null; } }
  Pirate.nightK = function () { return S.night; };
  Pirate.duskK = function () { return S.dusk; };
  Pirate._state = function () { return S; };

  var DEPTH = { ground: -1100, waterfx: -1050, decal: -880, shadow: -450, drift: 500000, egg: 800000, grade: 900000, win: 900050, pool: 900100, beam: 900160, tag: 950015 };
  var SAND = [0xc4a46e, 0xd8bc84, 0xe6cd98, 0xf0dcae, 0xf8ecc8];
  var PACK = [0xa8885a, 0xb89868, 0xc8aa78];
  var GR = [0x2a7a3c, 0x3a9444, 0x58ae4c, 0x7cc65a];
  var WAT = [0x163e5a, 0x1c4e6c, 0x22627c, 0x2c7a8c, 0x3a94a0, 0x58b6b4, 0x84d6c8];
  var CLIFF = [0x3a3442, 0x524a58, 0x6c6270, 0x887e88, 0xa49aa0];
  var REEF = [0x4a6a5a, 0x6a8a6a, 0x8aa47a];
  var R5 = null;  // ramps, filled at install (needs IA)
  function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function pickc(arr, i) { return arr[clamp(Math.round(i), 0, arr.length - 1)]; }
  function bay(x, y) { return [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][((y & 3) << 2) | (x & 3)] / 16; }
  function rocky(u, v) {
    var a = sstep(5.0, 1.6, Math.hypot(u - 23.6, v - 3.6)), c = sstep(3.6, 1.0, Math.hypot(u - 3.0, v - 14.0)) * 0.95;
    return Math.max(a, c) + (fbm(u * 0.9 + 5, v * 0.9) - 0.5) * 0.5;
  }
  function bankH(u, v) {
    var r = rocky(u, v);
    if (r < 0.34) return 1;
    if (r < 0.46) return 3;
    return clamp(Math.round(4 + (r - 0.46) * 16 + (fbm(u * 3, v * 3) - 0.5) * 3), 4, 12);
  }
  function segD(px, py, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0; return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
  function pathDist(u, v) {
    var d = 99;
    L.paths.forEach(function (p) { for (var i = 0; i < p.length - 1; i++) d = Math.min(d, segD(u, v, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1])); });
    return d;
  }
  function reefK(u, v) { var k = 0; L.wrecks.forEach(function (w) { if (w.id === 'skiff') return; k = Math.max(k, sstep(2.6, 0.4, Math.hypot(u - w.gx, v - w.gy))); }); return k; }

  // =====================================================================================================
  // ground
  // =====================================================================================================
  var GROUND = null;
  function paintGround() {
    if (GROUND) return GROUND;
    var b = plan().bounds, TW = b.w / 2, TH = b.h / 2, o = IA.cnv(TW, TH), id = o.g.createImageData(TW, TH), d = id.data;
    var mat = new Uint8Array(TW * TH), fa = new Float32Array(TW * TH).fill(99);
    var X0 = (b.x - OX) / 2, Y0 = (b.y - OY) / 2, px, py, col, M, k;
    // M: 1 grass, 2 sand, 3 packed path, 4 deep water, 5 cliff, 8 shallow water, 9 rock, 10 reef
    for (py = 0; py < TH; py++) for (px = 0; px < TW; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, f = field(u, v);
      col = -1; M = 0;
      var hp = h2(px, py);
      if (f < 0) {
        var rk = rocky(u, v), pd = pathDist(u, v) + (fbm(u * 2.6, v * 2.6 + 5) - 0.5) * 0.35;
        var wet = f > -0.35;
        if (rk > 0.56 && f < -0.2) {
          M = 9;
          var rn = fbm(u * 3.1 + 2, v * 3.1) + (hp - 0.5) * 0.3 + (1 - rk) * 0.5;
          col = pickc(CLIFF, 2.4 + (rn - 0.5) * 3.4 + (u - v) * 0.02);
          if (fbm(u * 4 + 9, v * 4) > 0.72) col = 0x5a7a4a;
        } else if (pd < 0.42 && f < -0.5) {
          M = 3; col = pickc(PACK, 1 + (hp - 0.5) * 1.6 + (fbm(u * 5, v * 5) - 0.5) * 1.4);
          if (h2(px >> 1, py) < 0.04) col = SAND[3];
        } else {
          var gf = fbm(u * 0.42 + 11, v * 0.42 + 2) * 0.7 + fbm(u * 1.6, v * 1.6 + 9) * 0.3;
          if (gf > 0.6 && f < -2.6 && pd > 0.9) {
            M = 1; var gi = gf > 0.7 ? 2 : 1; var hb = h2(px, py >> 1); if (hb < 0.08) gi++; else if (hb < 0.17) gi--;
            if (gf < 0.63) gi = (bay(px, py) > 0.5) ? 0 : 1;
            col = GR[clamp(gi, 0, 3)];
          } else {
            M = 2;
            var sg = (fbm(u * 3.4 + 1, v * 1.2) - 0.5);
            col = pickc(SAND, 2.6 + sg * 2.6 + (hp - 0.5) * 0.8 - (wet ? 1.6 : 0) - (f > -0.12 ? 0.8 : 0));
            if (!wet && fbm(u * 6 + 3, v * 2.5) > 0.74 && (py & 1)) col = SAND[1];      // wind ripples
          }
        }
      } else {
        fa[py * TW + px] = f;
        var t = 0, uu = u, vv = v, bk = 0;
        if (f < 1.6) for (k = 1; k <= 13; k++) { if (field(u - k / 16, v - k / 16) < 0) { uu = u - k / 16; vv = v - k / 16; bk = bankH(uu, vv); if (bk >= k) t = k; break; } }
        if (t) {
          M = 5;
          var gnx = field(uu + 0.12, vv) - field(uu - 0.12, vv), gny = field(uu, vv + 0.12) - field(uu, vv - 0.12), lit = gny > gnx;
          var tt = bk - t, si = Math.floor(tt / 3), tone = lit ? 2.6 : 1.3;
          tone += (h2(si, Math.floor((u + v) * 5)) - 0.5) * 0.9 + (tt % 3 === 0 ? -0.8 : 0.1) + (hp - 0.5) * 0.5;
          if (bk <= 1) tone = lit ? 2.4 : 1.6;
          col = bk <= 1 ? pickc(SAND, tone - 0.6) : pickc(CLIFF, tone);
          if (t <= 1) col = mixc(col, 0x1f4e62, 0.45);
        } else {
          var rf = reefK(u, v);
          M = f < 2.3 ? 8 : 4;
          var wn = fbm(px * 0.035 + 3, py * 0.14) * 0.7 + fbm(px * 0.1, py * 0.33 + 7) * 0.3;
          var dT = sstep(0.0, 3.4, f), band = wn * 0.5 + (1 - dT) * 0.66 + (bay(px, py) - 0.5) * 0.08 - Math.min(1, f / 10) * 0.14;
          if (rf > 0) band += rf * 0.35;
          col = WAT[clamp(Math.floor(band * 7.2), 0, 6)];
          if (f < 0.12) col = 0xa8eedc;
          if (rf > 0.25) {                                                       // the reef: sandy shoals and dark rock heads under the water
            var rn2 = fbm(u * 2.6 + 40, v * 2.6);
            if (rn2 > 0.62 - rf * 0.12) { M = 10; col = mixc(REEF[clamp(Math.floor((rn2 - 0.5) * 8), 0, 2)], col, 0.42); }
            if (rn2 > 0.76 && hp < 0.5) col = mixc(0x2a3a3a, col, 0.35);
          }
        }
      }
      if (col < 0) continue;
      k = (py * TW + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255;
      mat[py * TW + px] = M;
    }
    o.g.putImageData(id, 0, 0);
    // shells, pebbles and footprints on the sand
    var r = IA.rng(1717), i;
    for (i = 0; i < 1400; i++) {
      var sx = (r() * TW) | 0, sy = (r() * TH) | 0, mm = mat[sy * TW + sx];
      if (mm !== 2) continue;
      var q = r();
      if (q < 0.4) IA.P(o.g, sx, sy, SAND[4]);
      else if (q < 0.6) IA.P(o.g, sx, sy, 0xf4c8c0);
      else if (q < 0.7) { IA.P(o.g, sx, sy, 0xffffff); IA.P(o.g, sx + 1, sy, 0xf0d8d0); }
      else IA.P(o.g, sx, sy, SAND[1]);
    }
    GROUND = { c: o.c, mat: mat, fa: fa, w: TW, h: TH, X0: X0, Y0: Y0 };
    return GROUND;
  }
  Pirate._paintGround = paintGround;

  // =====================================================================================================
  // art (voxel models from GW.IslandArt.vox, plus small 2D paintings)
  // =====================================================================================================
  function ramps() {
    if (R5) return R5;
    R5 = {
      tar: [0x1e1618, 0x34252a, 0x4e3836, 0x6c5046, 0x8e6e5a],
      wreck: [0x2a201c, 0x45362c, 0x64503e, 0x866e54, 0xaa9272],
      algae: [0x1e3a2c, 0x2c5a3a, 0x3e7a48, 0x5a9a58, 0x7cba6c],
      hull: [0x3a1a1a, 0x5a2422, 0x7e3428, 0x9e4a34, 0xbe6a4a],
      gold: [0x6a4a14, 0x9a6e20, 0xc89a34, 0xe8c050, 0xfae08a],
      sail: [0x6a1e1e, 0x942c26, 0xbc3c30, 0xd85a42, 0xf08060],
      rag: [0x6a6458, 0x8e8676, 0xb0a894, 0xd0c8b2, 0xece4ce],
      rock: [0x3a3442, 0x524a58, 0x6c6270, 0x887e88, 0xa49aa0],
      brass: [0x6a4a1a, 0x9a7028, 0xc89838, 0xe8c058, 0xfae69a],
      board: [0x3a2c22, 0x5a4232, 0x7a5c44, 0x9a7a5a, 0xbaa078]
    };
    return R5;
  }
  function sh(ramp, face, d, hx, hy) { return IA.shade(ramp, face, d, hx, hy); }

  // (1) a bow rearing out of the water, figurehead still smiling. Modelled as a hull section in its own (s along, t across, h up)
  //     frame, tilted up by TH and cut at the waterline.
  function artBow() {
    var R = ramps(), TH = 0.92, Ls = 2.0, W = 0.5, D = 0.8, CZ = 24, ct = Math.cos(TH), st = Math.sin(TH);
    function loc(a, b, z) { var zc = z / CZ; return { s: a * ct + zc * st, h: -a * st + zc * ct, t: b }; }
    function wAt(s, h) { var q = clamp(s / Ls, 0, 1); var w = W * Math.sqrt(Math.max(0, 1 - Math.pow(q, 2.4))); return w * (0.45 + 0.55 * clamp(h / D, 0, 1)); }
    function solid(a, b, z) {
      if (z < 0) return 0;
      var p = loc(a, b, z), s = p.s, h = p.h, t = p.t;
      if (Math.hypot((s - Ls - 0.1) / 0.13, t / 0.1, (h - D * 0.95) / 0.16) < 1) return 5;          // figurehead
      if (s > Ls - 0.06 && s < Ls + 0.06 && Math.abs(t) < 0.05 && h > D * 0.6 && h < D + 0.42) return 2;   // stem post
      if (s > Ls && s < Ls + 0.9 && Math.abs(t) < 0.04 && Math.abs(h - (D + 0.2 + (s - Ls) * 0.35)) < 0.05) return 2;   // bowsprit stub
      var q = clamp(s / Ls, 0, 1), hb = D * 0.88 * Math.pow(q, 2.6), ht = D + 0.16 * q * q;
      if (s < 0 || s > Ls || h < hb || h > ht + 0.04) return 0;
      var w = wAt(s, (h - hb) / (ht - hb) * D);
      if (Math.abs(t) > w) return 0;
      if (s < 0.35 && fbm(t * 9 + 3, h * 9 + s * 4) > 0.5 + s) return 0;                              // splintered break
      if (Math.abs(t) < w - 0.07 && h > hb + 0.12) return h > ht - 0.03 ? 0 : 3;                       // the dark hold, open on top
      if (h > ht - 0.07) return 2;                                                                      // gunwale
      return 1;
    }
    function color(a, b, z, face, m) {
      var p = loc(a, b, z), hx = Math.floor(p.s * 20), hy = Math.floor(p.h * 30);
      if (m === 5) return p.h > D * 0.8 ? sh(R.gold, face, 0.5, hx, hy) : sh(R.rag, face, 0.6, hx, hy);
      if (m === 2) return sh(R.gold, face, -0.5, hx, hy);
      if (m === 3) return sh(R.tar, face, -1.2, hx, hy);
      if (z < 3 + h2(hx, 3) * 3) return sh(R.algae, face, 0.2, hx, hy);
      var pl = Math.floor(p.h / D * 6), fr = (p.h / D * 6) % 1, d = (fr < 0.18 ? -1 : 0.15) + (h2(pl, Math.floor(p.s * 3)) - 0.5) * 0.7;
      if (pl === 4) return sh(R.hull, face, d + 0.2, hx, hy);                                         // a faded red stripe
      if (h2(hx, hy * 7) < 0.02) return 0xd8d4c4;                                                       // barnacles
      return sh(R.wreck, face, d + 0.2, hx, hy);
    }
    var o = IA.vox({ a0: -1.2, a1: 2.0, b0: -0.7, b1: 0.7, zmax: 96, solid: solid, color: color });
    // figurehead centre back to model coords: s=Ls+0.12, h=0.75D -> a = s cos - h sin, z = (s sin + h cos)*CZ
    var fs = Ls + 0.1, fh = D * 0.95, fa = fs * ct - fh * st, fz = (fs * st + fh * ct) * CZ;
    o.egg = { x: o.ax + Math.round(fa * 16), y: o.ay + Math.round(fa * 8 - fz) - 6 };
    o.perch = { x: o.ax + Math.round(fa * 16) - 6, y: o.ay + Math.round(fa * 8 - fz) - 10 };
    return o;
  }
  // (2) a sunken ship with only her deck rail and a snapped mast showing; a tattered sail and a crow's nest (with a gull in an eyepatch)
  function artMast() {
    var R = ramps(), H = 70;
    function mc(z) { return { a: -z * 0.006, b: z * 0.0055 }; }
    function solid(a, b, z) {
      if (z < 0) return 0;
      var m = mc(z), dm = Math.hypot(a - m.a, b - m.b);
      if (z < H && dm < 0.11) return 1;
      if (z >= H && z < H + 5 && dm < 0.11 && h2(Math.floor(a * 40 + 9), z) < 0.55) return 1;                  // snapped top
      if (z >= 56 && z < 62 && Math.abs(dm - 0.26) < 0.05) return 3;                                         // crow's nest
      if (z === 56 && dm < 0.26) return 3;
      if (z >= 46 && z < 49 && Math.abs(b - m.b) < 0.05 && a - m.a > -1.0 && a - m.a < 0.7) return 1;      // yard (snapped on one side)
      var sb = m.b + 0.07 + 0.12 * (1 - Math.pow((a - m.a) / 0.85, 2)) * sstep(46, 30, z);
      if (z >= 16 && z < 46 && a - m.a > -0.85 && a - m.a < 0.62 && Math.abs(b - sb) < 0.035) {
        var rag = 16 + fbm((a - m.a) * 5 + 2, 1) * 16;
        if (z < rag) return 0;
        if (fbm((a - m.a) * 4 + 7, z * 0.18) > 0.7) return 0;
        return 4;
      }
      // the drowned deck rail: an oval of posts and a cap rail just above the waves, tilted
      var ra = a + 0.1, rb = b - 0.15, ov = Math.hypot(ra / 1.35, rb / 0.62), tilt = 2 + ra * 2.4;
      if (Math.abs(ov - 1) < 0.06 && z < tilt + 4 && z >= 0) {
        var ang = Math.atan2(rb, ra);
        if (fbm(ang * 2 + 3, 1) > 0.62) return 0;                                                             // broken gaps
        if (z > tilt + 2) return fbm(ang * 5, 2) > 0.55 ? 2 : 6;
        if (Math.floor((ang + 4) * 7) % 2 === 0) return 6;
      }
      if (ov < 1 && z < tilt - 1 && z >= 0 && fbm(ra * 3, rb * 3) > 0.45) return 6;                         // deck planks awash
      return 0;
    }
    function color(a, b, z, face, m) {
      var hx = Math.floor(a * 30), hy = Math.floor(z);
      if (m === 4) { var seam = (Math.floor((a + 1) * 6) % 2) ? 0.2 : -0.3; return sh(R.rag, face, seam + (fbm(a * 6, z * 0.3) - 0.5) * 1.2, hx, hy); }
      if (m === 3) return sh(R.wreck, face, z === 61 ? 0.8 : 0.1, hx, hy);
      if (m === 2) return sh(R.gold, face, -0.6, hx, hy);
      if (m === 6) return z < 2 ? sh(R.algae, face, 0, hx, hy) : sh(R.wreck, face, (Math.floor(b * 9) % 2) ? -0.3 : 0.3, hx, hy);
      if (z < 4) return sh(R.algae, face, 0, hx, hy);
      return sh(R.wreck, face, 0.2 + (h2(hx, hy) - 0.5) * 0.5, hx, hy);
    }
    var o = IA.vox({ a0: -1.6, a1: 1.5, b0: -0.9, b1: 0.9, zmax: 80, solid: solid, color: color });
    var g = o.c.getContext('2d'), m = mc(62), nx = o.ax + Math.round((m.a - m.b) * 16), ny = o.ay + Math.round((m.a + m.b) * 8 - 62);
    function p(x, y, c) { g.fillStyle = hexs(c); g.fillRect(nx + x, ny + y, 1, 1); }
    [[-2, -5], [-1, -5], [0, -5], [-2, -4], [-1, -4], [0, -4], [1, -4], [-2, -3], [-1, -3], [0, -3], [1, -3], [-1, -2], [0, -2], [-3, -3], [-3, -2], [-2, -2], [-1, -6], [0, -6]].forEach(function (q) { p(q[0], q[1], 0xf4f4f8); });
    [[-3, -2], [-2, -2], [-4, -2], [-3, -1], [-2, -1]].forEach(function (q) { p(q[0], q[1], 0x9aa0b0); });
    p(2, -5, 0xf0c040); p(3, -5, 0xe0a030); p(0, -5, 0x1a1420); p(1, -6, 0x1a1420); p(-1, -7, 0x1a1420); p(-2, -6, 0x1a1420); p(1, -4, 0x1a1420);
    IA.outlinePx({ c: o.c, g: g, w: o.c.width, h: o.c.height });
    o.egg = { x: nx, y: ny - 6 };
    o.perch = { x: nx, y: ny - 8 };
    return o;
  }
  // (3) a half-sunk stern castle, tipped back: four cabin windows on the transom, a gold rail, a lantern and a ship's bell
  function artStern() {
    var R = ramps(), TH = 0.26, ct = Math.cos(TH), st = Math.sin(TH), CZ = 24, HH = 1.5;
    function loc(a, b, z) { var zc = z / CZ; return { x: a * ct + zc * st, y: b, h: -a * st + zc * ct }; }   // tipped back toward -a
    function half(h) { var q = clamp(h / HH, 0, 1); return 0.2 + 0.42 * Math.sqrt(Math.min(1, q * 1.8)) + 0.04 * q; }                                         // a little flare toward the top
    function solid(a, b, z) {
      if (z < 0) return 0;
      var p = loc(a, b, z), x = p.x, y = p.y, h = p.h, w = half(h);
      if (h < 0 || h > HH + 0.32) return 0;
      if (h <= HH) {
        if (x < -0.7 || x > 0.62 || Math.abs(y) > w) return 0;
        if (x < -0.45 && fbm(y * 6 + 1, h * 6) > 0.55) return 0;                                         // broken toward the bow
        if (x < 0.55 && Math.abs(y) < w - 0.06 && h > HH - 0.5) return h < HH - 0.44 ? 4 : 0;          // open top deck, planks below
        if (h > HH - 0.06) return 2;
        return 1;
      }
      // above the deck: rail, lantern post, bell frame, bell
      if (Math.abs(x - 0.58) < 0.04 && Math.abs(y) < w && h < HH + 0.18 && (Math.floor((y + 1) * 7) % 2 === 0 || h > HH + 0.14)) return 2;
      if (Math.abs(x + 0.05) < 0.04 && (Math.abs(y - 0.3) < 0.04 || Math.abs(y + 0.3) < 0.04) && h < HH + 0.3) return 3;
      if (Math.abs(x + 0.05) < 0.04 && Math.abs(y) < 0.34 && h >= HH + 0.26) return 3;
      var br = 0.05 + (HH + 0.24 - h) * 0.5;
      if (h > HH + 0.04 && h < HH + 0.24 && Math.hypot(x + 0.05, y) < br) return 6;
      return 0;
    }
    function color(a, b, z, face, m) {
      var p = loc(a, b, z), hx = Math.floor(p.y * 20), hy = Math.floor(p.h * 24);
      if (m === 6) return sh(R.brass, face, (Math.abs(p.y) < 0.025 ? 0.8 : 0) + (hy % 3 === 0 ? -0.4 : 0.2), hx, hy);
      if (m === 3) return sh(R.tar, face, 0.6, hx, hy);
      if (m === 2) return sh(R.gold, face, -0.2, hx, hy);
      if (m === 4) return sh(R.board, face, (Math.floor(p.y * 10) % 2) ? -0.5 : 0, hx, hy);
      if (z < 3 + h2(hx, 9) * 3) return sh(R.algae, face, 0, hx, hy);
      if (face === 'R' && p.x > 0.5) {                                                                     // the transom
        for (var wi = 0; wi < 4; wi++) {
          var wc = -0.45 + wi * 0.3;
          if (Math.abs(p.y - wc) < 0.11 && p.h > 0.72 && p.h < 1.14) {
            if (Math.abs(p.y - wc) > 0.085 || p.h < 0.76 || p.h > 1.1) return sh(R.gold, face, 0.1, hx, hy);
            if (wi === 2 && h2(hx, hy) < 0.35) return 0x141c26;                                              // a broken pane
            return [sh(IA.RAMP.glass, face, -0.3 + (p.h > 1.0 ? 0.6 : 0), hx, hy), 0x6fd8c0];
          }
        }
        if (p.h > 1.2 && p.h < 1.32) return sh(R.gold, face, -0.4 + ((hx % 4) === 0 ? 0.6 : 0), hx, hy);    // carved band
        if (p.h > 0.45 && p.h < 0.55) return sh(R.hull, face, 0.4, hx, hy);
      }
      var pl = Math.floor(p.h * 8), d = ((p.h * 8) % 1 < 0.18 ? -1 : 0.15) + (h2(pl, Math.floor(p.y * 4)) - 0.5) * 0.6;
      return sh(R.wreck, face, d + 0.25, hx, hy);
    }
    var o = IA.vox({ a0: -1.0, a1: 1.0, b0: -0.8, b1: 0.8, zmax: 58, solid: solid, color: color });
    function proj(x, y, h) { var a = x * ct - h * st, z = (x * st + h * ct) * CZ; return { x: o.ax + Math.round((a - y) * 16), y: o.ay + Math.round((a + y) * 8 - z) }; }
    var bell = proj(-0.05, 0, HH + 0.2); o.egg = { x: bell.x, y: bell.y - 6 };
    var pr = proj(0.58, -0.4, HH + 0.2); o.perch = { x: pr.x, y: pr.y - 2 };
    var ln = proj(0.58, 0.55, HH + 0.32); o.lantern = ln;
    var g = o.c.getContext('2d'); IA.R(g, ln.x - 2, ln.y - 6, 5, 6, 0x2b2140); IA.R(g, ln.x - 1, ln.y - 5, 3, 4, 0x9fe8d0); IA.P(g, ln.x, ln.y - 7, 0x2b2140);
    return o;
  }
  // (4) bare ribs of a hull on the reef
  function artRibs() {
    var R = ramps(), ribs = [-1.0, -0.6, -0.2, 0.2, 0.6, 1.0], hts = [16, 24, 28, 26, 18, 12], side = [0, 0, 1, 0, -1, 0];
    function solid(a, b, z) {
      if (z < 0) return 0;
      var keelZ = 2 + a * 1.5;
      if (z < keelZ + 3 && z >= keelZ && Math.abs(b) < 0.07 && a > -1.25 && a < 1.15) return 1;           // keel
      for (var i = 0; i < ribs.length; i++) {
        if (Math.abs(a - ribs[i]) > 0.055) continue;
        var h = hts[i], zz = z + 8;                                                                         // the ribs start below the water
        if (zz >= h + 8) continue;
        if (side[i] === 1 && b < 0) continue; if (side[i] === -1 && b > 0) continue;
        var q = clamp(zz / (h + 8), 0, 1), target = 0.78 * Math.sqrt(1 - Math.pow(1 - q, 2));
        if (Math.abs(Math.abs(b) - target) < 0.07) return 1;
      }
      var rr = Math.hypot(a * 0.7, b * 1.1) + (fbm(a * 3 + 9, b * 3) - 0.5) * 0.6;
      if (z < 5 - rr * 7 && rr < 0.9 && fbm(a * 2.5, b * 2.5 + 4) > 0.5) return 7;                          // reef rock heads
      return 0;
    }
    function color(a, b, z, face, m) {
      var hx = Math.floor(a * 20), hy = Math.floor(z);
      if (m === 7) return fbm(a * 6, b * 6) > 0.6 ? sh(R.algae, face, 0.2, hx, hy) : sh(R.rock, face, 0, hx, hy);
      if (z < 3) return sh(R.algae, face, -0.2, hx, hy);
      return sh(R.wreck, face, 0.3 + (z % 6 === 0 ? -0.6 : 0) + (h2(hx, hy) - 0.5) * 0.4, hx, hy);
    }
    var o = IA.vox({ a0: -1.4, a1: 1.3, b0: -1.0, b1: 1.0, zmax: 32, solid: solid, color: color });
    o.perch = { x: o.ax + Math.round((-0.2 - 0.78) * 16), y: o.ay + Math.round((-0.2 + 0.78) * 8 - 28) };
    return o;
  }
  // (5) the Purring Tempest: red-sailed, gold-trimmed, a lion paw on the mainsail; hull along +b, gunports on the +a side
  function artShip(alongA) {
    var R = ramps(), HL = 3.1, HW = 0.95;
    var masts = [{ s: -1.45, h: 118, sails: [[54, 84], [88, 110]] }, { s: 0.55, h: 140, sails: [[58, 94], [98, 128]], paw: 0 }, { s: 2.25, h: 92, sails: [[46, 74]] }];
    function prof(s) { var q = clamp((s + HL) / (2 * HL), 0, 1); var bow = q < 0.3 ? Math.pow(q / 0.3, 0.55) : 1; var st = q > 0.88 ? 1 - (q - 0.88) * 1.2 : 1; return bow * st; }
    function topZ(s) { return 22 + (s > 1.7 ? 12 : 0) + (s < -2.3 ? (-2.3 - s) * 8 : 0); }
    function solid(a, b, z) {
      var s = alongA ? -a : b, t = alongA ? b : a, i;
      if (z < 0) return 0;
      // bowsprit
      if (s < -HL + 0.4 && s > -HL - 1.2 && Math.abs(t) < 0.05) { var zz = 26 + (-HL + 0.4 - s) * 9; if (Math.abs(z - zz) < 2) return 3; }
      for (i = 0; i < masts.length; i++) {
        var M = masts[i];
        if (Math.abs(s - M.s) < 0.07 && Math.abs(t) < 0.07 && z < M.h) return 3;
        if (z >= M.h - 22 && z < M.h - 18 && i === 1 && Math.abs(Math.hypot(t, s - M.s) - 0.2) < 0.05) return 3;    // crow's nest
        for (var k = 0; k < M.sails.length; k++) {
          var sz = M.sails[k], wid = 0.88 - k * 0.12;
          if (z >= sz[1] && z < sz[1] + 2 && Math.abs(s - M.s + 0.04) < 0.04 && Math.abs(t) < wid + 0.08) return 3;    // yard
          if (z >= sz[0] && z < sz[1] && Math.abs(t) < wid) {
            var bil = -0.16 * (1 - Math.pow(t / wid, 2)) * Math.sin(Math.PI * (z - sz[0]) / (sz[1] - sz[0]));
            if (Math.abs(s - (M.s - 0.08 + bil)) < 0.035) return k === 0 && i === 1 ? 9 : 8;
          }
        }
      }
      if (z >= 138 && z < 146 && Math.abs(t) < 0.03 && s < 0.55 && s > 0.55 - 0.5 + (z - 138) * 0.03) return 10;   // pennant
      if (Math.abs(s) > HL) return 0;
      var w = HW * prof(s) * (z < 4 ? 0.82 + z * 0.045 : 1), tz = topZ(s);
      if (Math.abs(t) > w || z > tz + 3) return 0;
      if (z > tz) { if (Math.abs(t) > w - 0.06 && (Math.floor((s + 4) * 5) % 2 === 0 || z === tz + 3)) return 2; return 0; }   // rail
      if (Math.abs(t) > w - 0.07) return 1;
      if (s > HL - 0.1) return 1;                                                          // v35.1: the transom (the stern was open below the cabin)
      if (s > 1.7 && z > 20 && s < HL - 0.08) return 1;                                   // stern cabin bulk
      if (z === tz || z === tz - 1) return 4;                                              // deck
      return 0;
    }
    function color(a, b, z, face, m) {
      var s = alongA ? -a : b, t = alongA ? b : a, hx = Math.floor(s * 20), hy = Math.floor(z), side = alongA ? 'L' : 'R', back = alongA ? 'R' : 'L';
      if (m === 8 || m === 9) {
        var seam = (Math.floor((t + 1) * 7) % 2) ? 0.25 : -0.15;
        if (m === 9) {                                                                        // the gold lion paw
          var pz = (z - 58) / 36, pc = Math.hypot(t / 0.3, (pz - 0.42) / 0.2);
          var toe = [[-0.32, 0.72], [-0.11, 0.8], [0.11, 0.8], [0.32, 0.72]].some(function (q) { return Math.hypot((t - q[0]) / 0.1, (pz - q[1]) / 0.075) < 1; });
          if (pc < 1 || toe) return sh(R.gold, face, 0.6, hx, hy);
          if (pc < 1.2) return sh(R.gold, face, -0.8, hx, hy);
        }
        return sh(R.sail, face, seam + 0.4 + (z % 9 === 0 ? -0.6 : 0), hx, hy);
      }
      if (m === 10) return sh(R.gold, face, 0.5, hx, hy);
      if (m === 3) return sh(R.tar, face, 0.6, hx, hy);
      if (m === 2) return sh(R.gold, face, 0, hx, hy);
      if (m === 4) return sh(R.board, face, (Math.floor(t * 12) % 2) ? -0.3 : 0.3, hx, hy);
      if (z < 3) return sh(R.algae, face, -0.4, hx, hy);
      if (z >= 14 && z < 16) return sh(R.gold, face, 0.2, hx, hy);                          // gold stripe
      if (face === side && z >= 7 && z < 12 && s > -2.4 && s < 1.6) {                         // gunports
        var gp = ((s + 2.4) % 0.7 + 0.7) % 0.7;
        if (gp > 0.2 && gp < 0.42) return (gp < 0.24 || gp > 0.38 || z === 7 || z === 11) ? sh(R.gold, face, -0.4, hx, hy) : 0x140c10;
      }
      if (s > HL - 0.1 && face === back && z >= 17 && z < 21 && Math.abs(t) < 0.55) return ((Math.floor((t + 0.55) * 22) % 3) && z !== 17 && z !== 20) ? sh(R.gold, face, 0.5, hx, hy) : sh(R.hull, face, -0.4, hx, hy);   // v35.1: the name on the transom
      if (s > 1.7 && z > 22 && face === back) {                                               // stern cabin windows (glow at night)
        var wq = ((t + 1) % 0.45 + 0.45) % 0.45;
        if (z > 25 && z < 32 && wq > 0.1 && wq < 0.33) return [sh(IA.RAMP.glass, face, 0, hx, hy), 0xffcf6a];
        return sh(R.hull, face, 0.4, hx, hy);
      }
      var pl = Math.floor(z / 3), d = (z % 3 === 0 ? -0.8 : 0.1) + (h2(pl, Math.floor(s * 3)) - 0.5) * 0.5;
      return sh(z > 16 ? R.hull : R.tar, face, d + (z > 16 ? 0.3 : 0.4), hx, hy);
    }
    var o = alongA ? IA.vox({ a0: -HL - 0.2, a1: HL + 1.4, b0: -1.3, b1: 1.3, zmax: 148, solid: solid, color: color })
      : IA.vox({ a0: -1.3, a1: 1.3, b0: -HL - 1.4, b1: HL + 0.2, zmax: 148, solid: solid, color: color });
    // rigging lines (shrouds and stays), drawn on top (t across, s along, in the model's own frame)
    var g = o.c.getContext('2d'), P = function (t, s, z) { var a = alongA ? -s : t, b = alongA ? t : s; return [o.ax + (a - b) * 16, o.ay + (a + b) * 8 - z]; };
    g.globalAlpha = 0.85;
    function ln(p, q) { IA.line(g, Math.round(p[0]), Math.round(p[1]), Math.round(q[0]), Math.round(q[1]), 0x3a2a26); }
    masts.forEach(function (M) {
      ln(P(0, M.s, M.h - 4), P(0.9, M.s + 0.5, 24)); ln(P(0, M.s, M.h - 4), P(-0.9, M.s + 0.5, 24));
      ln(P(0, M.s, M.h - 10), P(0.85, M.s - 0.4, 24));
    });
    ln(P(0, masts[0].s, masts[0].h - 2), P(0, -HL - 1.2, 36)); ln(P(0, masts[1].s, masts[1].h - 2), P(0, masts[0].s, masts[0].h - 8));
    ln(P(0, masts[2].s, masts[2].h - 2), P(0, masts[1].s, masts[1].h - 30));
    g.globalAlpha = 1;
    o.lamps = [P(0.6, HL - 0.05, 40), P(-0.6, HL - 0.05, 40)];
    o.nest = P(0, masts[1].s, masts[1].h - 18);
    o.sails = masts.map(function (M) { return P(0, M.s - 0.08, (M.sails[0][0] + M.sails[0][1]) / 2); });     // v21: where the duel patches go
    return o;
  }
  // (6) the Lighthouse of Lies: a crooked plank tower, a painted moon where the lamp should be
  function artLies() {
    var R = ramps(), H = 84;
    function off(z) { return Math.sin(z / 16) * 0.07 + z * 0.0012; }
    function hw(z) { return 0.44 - z * 0.0016; }
    function solid(a, b, z) {
      if (z < 0) return 0;
      var o = off(z), A = a - o, B = b + o * 0.4;
      var rr = Math.hypot(a * 0.9, b) + (fbm(a * 3 + 1, b * 3) - 0.5) * 0.3;
      if (z < 8 - rr * 5 && rr < 1.2) return 7;                                           // rock base
      if (z < H && Math.abs(A) < hw(z) && Math.abs(B) < hw(z)) return 1;
      if (z >= H && z < H + 3 && Math.abs(A) < 0.62 && Math.abs(B) < 0.62) return 2;      // gallery
      if (z >= H + 3 && z < H + 7 && (Math.abs(Math.abs(A) - 0.58) < 0.04 || Math.abs(Math.abs(B) - 0.58) < 0.04) && Math.max(Math.abs(A), Math.abs(B)) < 0.62 && (Math.floor((A + B + 2) * 6) % 2 === 0 || z === H + 6)) return 2;
      if (z >= H + 3 && z < H + 19 && Math.abs(A) < 0.36 && Math.abs(B) < 0.36) return (Math.abs(A) > 0.3 && Math.abs(B) > 0.3) || z === H + 3 || z > H + 16 ? 3 : 4;
      if (z >= H + 19 && z < H + 32) { var k = (z - H - 19) / 13; if (Math.abs(A) < 0.44 * (1 - k) + 0.02 && Math.abs(B) < 0.44 * (1 - k) + 0.02) return 5; }
      if (z >= H + 32 && z < H + 40 && Math.abs(A) < 0.03 && Math.abs(B) < 0.03) return 3;  // vane rod
      if (z >= H + 37 && z < H + 39 && Math.abs(B) < 0.03 && A > -0.05 && A < 0.22) return 3;
      return 0;
    }
    function color(a, b, z, face, m) {
      var o = off(z), A = a - o, B = b + o * 0.4, hx = Math.floor((A + B) * 24), hy = Math.floor(z);
      if (m === 7) return fbm(a * 5, b * 5) > 0.6 ? sh(R.algae, face, 0.3, hx, hy) : sh(R.rock, face, 0.2, hx, hy);
      if (m === 2 || m === 3) return sh(R.tar, face, 0.6, hx, hy);
      if (m === 5) return sh(IA.RAMP.red, face, (z % 3 === 0 ? -0.5 : 0) - 0.4, hx, hy);
      if (m === 4) {                                                                       // the 'lamp': a painted moon on a board behind the glass
        var u = (face === 'R' ? B : A), v = (z - H - 3) / 16, moon = Math.hypot(u / 0.2, (v - 0.5) / 0.32);
        if (moon < 1 && Math.hypot((u + 0.07) / 0.2, (v - 0.55) / 0.3) > 0.85) return [0xf4ecc8, 0xfff0b0];
        if (moon < 1) return [0xd8ccb0, 0xfff0b0];
        return [sh(IA.RAMP.slate, face, -0.6, hx, hy), 0x8090c0];
      }
      // walls: vertical planks, a few patches, a door on the +a face, little windows
      if (face === 'R' && A > hw(z) - 0.04 && z < 22 && Math.abs(B) < 0.17) {
        if (z > 20 || Math.abs(B) > 0.15) return sh(R.tar, face, 0.4, hx, hy);
        if (Math.abs(z - 10) < 0.6) return sh(IA.RAMP.iron, face, 0.4, hx, hy);
        return sh(IA.RAMP.red, face, (Math.floor((B + 0.2) * 20) % 2) ? -0.6 : -0.2, hx, hy);
      }
      for (var wz = 34; wz < H - 6; wz += 24) {
        var onR = face === 'R' && Math.abs(B - 0.05) < 0.08, onL = face === 'L' && Math.abs(A + 0.05) < 0.08;
        if ((onR || onL) && z >= wz && z < wz + 8) return [sh(IA.RAMP.glass, face, -0.4, hx, hy), 0xffcf6a];
      }
      var cu = face === 'R' ? B : A, pk = Math.floor((cu + 1) * 9), dd = ((((cu + 1) * 9) % 1) < 0.15 ? -1 : 0.1) + (h2(pk, Math.floor(z / 20)) - 0.5) * 0.8;
      if (fbm(cu * 4 + 3, z * 0.06) > 0.7) return sh(R.board, face, dd + 0.6, hx, hy);        // patches
      if (z % 28 < 2) return sh(R.tar, face, 0.2, hx, hy);
      return sh(R.wreck, face, dd + 0.3, hx, hy);
    }
    var o = IA.vox({ a0: -1.3, a1: 1.3, b0: -1.3, b1: 1.3, zmax: H + 42, solid: solid, color: color });
    o.lamp = { x: o.ax + Math.round((off(H + 10) - off(H + 10) * -0.4) * 16), y: o.ay - (H + 11) };
    o.door = { x: o.ax + Math.round(0.46 * 16), y: o.ay + Math.round(0.46 * 8) - 10 };
    return o;
  }
  // (7) the cave headland: tumbled boulders, a dark mouth on the +b side, two puddles that look like eyes if you squint
  function artCave() {
    var R = ramps(), blobs = [[0, 0, 0, 1.5, 1.35, 40], [-1.1, 0.4, 0, 0.9, 0.9, 26], [1.2, 0.2, 0, 0.9, 1.0, 30], [0.4, -0.9, 0, 1.0, 0.8, 34], [-0.6, -0.7, 20, 0.8, 0.7, 26]];
    function solid(a, b, z) {
      if (z < 0) return 0;
      var hit = 0;
      for (var i = 0; i < blobs.length; i++) {
        var q = blobs[i], dz = (z - q[2]) / q[5]; if (dz < 0) dz = dz * 3;
        var d = Math.hypot((a - q[0]) / q[3], (b - q[1]) / q[4], dz) + (fbm(a * 2.4 + i, b * 2.4 + z * 0.05) - 0.5) * 0.28;
        if (d < 1) { hit = 1; break; }
      }
      if (!hit) return 0;
      // the mouth: carve a tunnel into the +b face
      if (Math.abs(a - 0.05) < 0.42 * Math.sqrt(Math.max(0, 1 - Math.pow(z / 22, 2))) && b > 0.35 && z < 22) return 0;
      return 1;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor((a + b) * 20), hy = Math.floor(z);
      var inMouth = Math.abs(a - 0.05) < 0.5 && b > 0.2 && z < 26 && face !== 'T';
      if (inMouth) return mixc(0x120c14, sh(R.rock, face, -1.2, hx, hy), clamp((b - 0.2) * 0.8, 0, 0.4));
      if (top && (Math.hypot(a + 0.42, b - 0.62) < 0.12 || Math.hypot(a - 0.52, b - 0.62) < 0.12) && z > 24) return [0x1c4a5a, 0x2a6a7a];   // the 'eyes'
      if (top && fbm(a * 3 + 4, b * 3) > 0.62) return sh(R.algae, face, 0.6, hx, hy);
      var st = Math.floor(z / 5), d = (z % 5 === 0 ? -0.6 : 0) + (h2(st, Math.floor(a * 5 + b * 3)) - 0.5) * 0.8;
      if (z < 3) return sh(R.algae, face, -0.4, hx, hy);
      return sh(R.rock, face, d + 0.2, hx, hy);
    }
    var o = IA.vox({ a0: -2.2, a1: 2.3, b0: -1.8, b1: 1.6, zmax: 62, solid: solid, color: color });
    o.mouth = { x: o.ax + Math.round((0.05 - 1.2) * 16), y: o.ay + Math.round((0.05 + 1.2) * 8) - 12 };
    return o;
  }
  // (8) a palm: trunk and fronds as separate pictures so the fronds can sway
  function artPalm(seed, tall) {
    var r = IA.rng(seed * 31 + 7), H = (tall ? 58 : 46) + Math.floor(r() * 10), lean = (r() - 0.5) * 18, W = 80, Ht = H + 30;
    var tr = IA.cnv(W, Ht), ax = W / 2, ay = Ht - 4, i;
    for (i = 0; i <= H; i++) {
      var k = i / H, x = ax + lean * k * k, w = 4.2 - k * 1.6, ring = (i % 4 === 0);
      for (var j = -Math.ceil(w); j <= Math.ceil(w); j++) {
        if (Math.abs(j) > w) continue;
        var lit = j < -w * 0.2, c = ring ? 0x6a4a30 : lit ? 0xb88a58 : (j > w * 0.5 ? 0x7a5636 : 0x9a7044);
        IA.P(tr.g, Math.round(x + j), ay - i, c);
      }
    }
    IA.R(tr.g, ax - 6, ay - 1, 12, 2, 0x8a6a44);
    IA.outlinePx(tr);
    var top = { x: Math.round(ax + lean), y: ay - H };
    var fr = IA.cnv(W, 60), fx = W / 2, fy = 26, n = 7, G = [0x1e5a2a, 0x2e7a34, 0x46a040, 0x6cc252, 0x9ae070];
    for (i = 0; i < n; i++) {
      var ang = (i / n) * Math.PI * 2 + r() * 0.4, len = 20 + r() * 10, dx = Math.cos(ang), dy = Math.sin(ang) * 0.5;
      for (var t = 0; t <= len; t++) {
        var q = t / len, px = fx + dx * t, py = fy + dy * t + q * q * 14 - Math.sin(q * Math.PI) * 4;
        IA.P(fr.g, Math.round(px), Math.round(py), dy < 0 ? G[1] : G[2]);
        var lw = Math.sin(q * Math.PI) * 4.5;
        for (var s = 1; s <= lw; s++) {
          var nx = -dy, ny = dx * 0.6, c2 = (s + t) % 3 === 0 ? G[0] : (s < 2 ? G[3] : G[2]);
          if (dy < -0.1) c2 = (s + t) % 3 === 0 ? G[0] : G[1];
          IA.P(fr.g, Math.round(px + nx * s * 0.8), Math.round(py + ny * s * 0.8 + s * 0.6), c2);
          IA.P(fr.g, Math.round(px - nx * s * 0.8), Math.round(py - ny * s * 0.8 + s * 0.6), (s + t) % 4 === 0 ? G[0] : G[2]);
        }
      }
    }
    [[-2, 2], [2, 2], [0, 3]].forEach(function (c) { IA.R(fr.g, fx + c[0] - 1, fy + c[1] - 1, 3, 3, 0x6a4a28); IA.P(fr.g, fx + c[0] - 1, fy + c[1] - 1, 0x9a7a48); });
    IA.R(fr.g, fx - 1, fy - 2, 3, 2, G[4]);
    IA.outlinePx(fr);
    return { trunk: { c: tr.c, ax: ax, ay: ay }, fronds: { c: fr.c, ax: fx - (top.x - ax), ay: fy + (ay - top.y) }, h: H };
  }
  // (9) small 2D props
  function artCampfire() {
    var o = IA.cnv(34, 20), g = o.g, cx = 17, cy = 12, i;
    for (i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2, x = cx + Math.cos(a) * 12, y = cy + Math.sin(a) * 6; IA.R(g, Math.round(x) - 2, Math.round(y) - 1, 4, 3, i % 2 ? 0x8a8290 : 0x6e6676); IA.P(g, Math.round(x) - 1, Math.round(y) - 1, 0xb0a8b4); }
    IA.line(g, cx - 8, cy + 2, cx + 7, cy - 2, 0x5a3a22); IA.line(g, cx - 8, cy + 1, cx + 7, cy - 3, 0x8a5a34);
    IA.line(g, cx - 7, cy - 2, cx + 8, cy + 2, 0x5a3a22); IA.line(g, cx - 7, cy - 3, cx + 8, cy + 1, 0x8a5a34);
    IA.R(g, cx - 3, cy - 1, 6, 2, 0x2a1a14);
    IA.outlinePx(o);
    return { c: o.c, ax: cx, ay: cy + 2 };
  }
  function artFlames() {
    var W = 14, Hh = 18, n = 4, o = IA.cnv(W * n, Hh), g = o.g, f;
    for (f = 0; f < n; f++) {
      var ox = f * W;
      for (var y = 0; y < Hh; y++) {
        var k = y / Hh, w = (1 - Math.pow(1 - k, 1.6)) * 5.5 * (0.85 + 0.15 * Math.sin(f * 1.7 + y * 0.6));
        var sx = Math.sin(y * 0.5 + f * 1.3) * (1 - k) * 2;
        for (var x = -w; x <= w; x++) {
          var e = Math.abs(x) / (w + 0.01), c = e > 0.7 ? 0xc83a18 : e > 0.35 || k < 0.45 ? 0xf08a24 : 0xffe07a;
          if (k < 0.2 && e > 0.3) continue;
          IA.P(g, Math.round(ox + W / 2 + x + sx), Hh - 1 - (Hh - 1 - y), c);
        }
      }
      IA.P(g, ox + 4 + f, 2 + (f % 2), 0xffb040); IA.P(g, ox + 9 - f, 1 + ((f + 1) % 2), 0xffd070);
    }
    // flip vertically so the tip points up
    var o2 = IA.cnv(W * n, Hh); o2.g.translate(0, Hh); o2.g.scale(1, -1); o2.g.drawImage(o.c, 0, 0);
    return { c: o2.c, w: W, h: Hh, n: n };
  }
  function artWanted() {
    var o = IA.cnv(40, 52), g = o.g, i;
    IA.R(g, 6, 14, 3, 38, 0x5a3a22); IA.R(g, 31, 14, 3, 38, 0x5a3a22); IA.R(g, 7, 14, 1, 38, 0x8a5a34); IA.R(g, 32, 14, 1, 38, 0x8a5a34);
    IA.R(g, 3, 8, 34, 24, 0x6a4a30); IA.R(g, 4, 9, 32, 22, 0x8a6440);
    for (i = 0; i < 4; i++) IA.R(g, 4, 11 + i * 5, 32, 1, 0x7a5636);
    // poster 1: a lion-ish face doodle
    IA.R(g, 6, 10, 13, 17, 0xf0e2c0); IA.R(g, 7, 11, 11, 2, 0x3a2a20);
    IA.R(g, 9, 15, 7, 6, 0xd8a050); IA.R(g, 8, 14, 9, 1, 0xa4501c); IA.R(g, 8, 15, 1, 6, 0xa4501c); IA.R(g, 16, 15, 1, 6, 0xa4501c); IA.R(g, 8, 21, 9, 1, 0xa4501c);
    IA.P(g, 10, 17, 0x2b2140); IA.P(g, 14, 17, 0x2b2140); IA.R(g, 11, 19, 3, 1, 0x5a2a22);
    IA.R(g, 8, 23, 9, 1, 0x3a2a20); IA.R(g, 9, 25, 7, 1, 0x7a6a5a);
    // poster 2: a parrot with spectacles
    IA.R(g, 21, 12, 13, 15, 0xece0c0); IA.R(g, 22, 13, 11, 2, 0x3a2a20);
    IA.R(g, 25, 17, 5, 6, 0xd8382e); IA.R(g, 26, 16, 4, 2, 0xd8382e); IA.P(g, 29, 17, 0xc8e8ff); IA.P(g, 30, 18, 0xf4e8c8); IA.R(g, 26, 20, 2, 3, 0x2f6ac0);
    IA.R(g, 23, 24, 9, 1, 0x7a6a5a);
    IA.P(g, 12, 10, 0xc0c0c8); IA.P(g, 27, 12, 0xc0c0c8);
    IA.outlinePx(o);
    return { c: o.c, ax: 20, ay: 51 };
  }
  function artPlankSign() {
    var o = IA.cnv(48, 44), g = o.g;
    IA.R(g, 2, 30, 40, 4, 0x8a6440); IA.R(g, 2, 30, 40, 1, 0xb48a58); IA.R(g, 2, 33, 40, 1, 0x5a3a22);   // the plank, jutting out
    IA.R(g, 34, 8, 3, 34, 0x5a3a22); IA.R(g, 35, 8, 1, 34, 0x8a5a34);
    IA.R(g, 22, 6, 24, 14, 0xe0c898); IA.R(g, 22, 6, 24, 1, 0xf0dcb0); IA.R(g, 22, 19, 24, 1, 0xa88a60);
    // "WALK THE PLANK" as tiny marks + a little stick figure diving (no real lettering needed at this size)
    [[24, 9, 5], [30, 9, 4], [35, 9, 3], [39, 9, 5], [24, 13, 6], [31, 13, 8]].forEach(function (l) { IA.R(g, l[0], l[1], l[2], 2, 0x3a2a20); });
    [[24, 16, 18]].forEach(function (l) { IA.R(g, l[0], l[1], l[2], 1, 0x9a6a40); });
    IA.outlinePx(o);
    return { c: o.c, ax: 35, ay: 41 };
  }
  function artBottle() {
    var o = IA.cnv(16, 10), g = o.g;
    IA.R(g, 2, 3, 9, 4, 0x3a8a6a); IA.R(g, 3, 3, 7, 1, 0x7ad0a8); IA.R(g, 11, 4, 3, 2, 0x3a8a6a); IA.R(g, 14, 4, 1, 2, 0x8a6440);
    IA.R(g, 4, 4, 5, 2, 0xf0e2c0); IA.P(g, 5, 4, 0xd8c8a0);
    IA.R(g, 0, 7, 16, 2, SAND[1]);
    IA.outlinePx(o);
    return { c: o.c, ax: 8, ay: 8 };
  }
  function artXMark() {
    var o = IA.cnv(40, 30), g = o.g, i;
    for (i = 0; i < 30; i++) { var a = i / 30 * Math.PI * 2; IA.P(g, Math.round(20 + Math.cos(a) * 13), Math.round(18 + Math.sin(a) * 6.5), SAND[0]); }
    for (var y = -5; y <= 5; y++) for (var x = -11; x <= 11; x++) if ((x * x) / 121 + (y * y) / 30 < 1) IA.P(g, 20 + x, 18 + y, y < 0 ? 0x8a6a44 : 0xa8885a);
    for (i = -6; i <= 6; i++) { IA.R(g, 20 + i * 1.2, 18 + i * 0.6, 2, 1, 0xc83a2a); IA.R(g, 20 + i * 1.2, 18 - i * 0.6, 2, 1, 0xc83a2a); }
    IA.R(g, 33, 4, 1, 16, 0x6a4a30); IA.R(g, 30, 3, 8, 6, 0xf0e2c0); IA.R(g, 31, 5, 5, 1, 0x6a5a4a); IA.R(g, 31, 7, 4, 1, 0x6a5a4a);   // the note on a stick
    IA.R(g, 4, 20, 6, 3, SAND[1]); IA.R(g, 5, 19, 3, 1, SAND[2]);                                             // a spade's worth of sand
    IA.line(g, 6, 8, 10, 20, 0x8a6440); IA.R(g, 4, 6, 4, 3, 0x9aa0b0);
    return { c: o.c, ax: 20, ay: 18 };
  }
  function artHammock() {
    var o = IA.cnv(70, 30), g = o.g, i;
    for (i = 0; i <= 60; i++) { var x = 5 + i, sag = Math.sin(i / 60 * Math.PI) * 10, y = 6 + i * 0.33 + sag; IA.R(g, x, Math.round(y), 1, 4, (i % 4 < 2) ? 0xd8b070 : 0xc8443a); IA.P(g, x, Math.round(y) + 4, 0x8a6a40); }
    IA.line(g, 2, 2, 5, 7, 0x8a7048); IA.line(g, 68, 22, 65, 26, 0x8a7048);
    IA.outlinePx(o);
    return { c: o.c, ax: 35, ay: 22 };
  }
  function artFerrySign() {
    var o = IA.cnv(30, 52), g = o.g;
    IA.R(g, 13, 10, 4, 42, 0x5a3a22); IA.R(g, 14, 10, 1, 42, 0x8a5a34);
    IA.R(g, 3, 14, 24, 10, 0xd8c08a); IA.R(g, 3, 14, 24, 1, 0xf0dcb0);
    IA.R(g, 7, 19, 12, 2, 0x3a5a8a); IA.R(g, 10, 16, 1, 3, 0x6a4a30); IA.R(g, 11, 16, 4, 3, 0xf4ecd8);   // a tiny boat icon
    IA.R(g, 20, 17, 4, 4, 0xe8b84a); IA.P(g, 21, 18, 0xfff0a0);                                         // the bell
    IA.R(g, 10, 6, 10, 4, 0x3a2a26); IA.R(g, 12, 2, 6, 4, 0x3a2a26); IA.R(g, 13, 3, 4, 2, 0xffd880);   // lantern on top
    IA.outlinePx(o);
    return { c: o.c, ax: 15, ay: 51, lx: 0, ly: -46 };
  }
  function artTavernSign() {
    var o = IA.cnv(36, 46), g = o.g;
    IA.R(g, 3, 4, 3, 42, 0x5a3a22); IA.R(g, 4, 4, 1, 42, 0x8a5a34); IA.R(g, 3, 4, 30, 3, 0x5a3a22);
    IA.line(g, 12, 7, 12, 11, 0x8a8a8a); IA.line(g, 28, 7, 28, 11, 0x8a8a8a);
    IA.R(g, 8, 11, 24, 18, 0x2a1a24); IA.R(g, 9, 12, 22, 16, 0x5a2a2a);
    // a crooked cutlass (a curved blade drawn wrong on purpose) and a tankard
    for (var i = 0; i < 14; i++) IA.P(g, 11 + i, 25 - Math.round(i * 0.7 + Math.sin(i * 0.9) * 1.5), 0xd8dce8);
    IA.R(g, 10, 24, 3, 3, 0xe8b84a);
    IA.R(g, 22, 15, 6, 7, 0xc89838); IA.R(g, 28, 16, 2, 4, 0xc89838); IA.R(g, 22, 14, 6, 2, 0xfaf4e4);
    IA.outlinePx(o);
    return { c: o.c, ax: 4, ay: 45 };
  }
  function artFoamRing(w) {
    var o = IA.cnv(w, Math.round(w * 0.5)), cx = w / 2, cy = w * 0.25, i;
    for (i = 0; i < w * 3; i++) { var a = i / (w * 3) * Math.PI * 2, r = 0.84 + fbm(i * 0.3, 2) * 0.3, x = cx + Math.cos(a) * cx * r, y = cy + Math.sin(a) * cy * r; if (fbm(i * 0.5, 4) > 0.44) IA.P(o.g, Math.round(x), Math.round(y), 0xf4fbff, 0.9); }
    return { c: o.c, ax: cx, ay: cy };
  }

  // =====================================================================================================
  // scene helpers (as js/island.js)
  // =====================================================================================================
  var ART = {};
  function art(name, make) { return ART[name] || (ART[name] = make()); }
  function reg(o) { S.objs.push(o); return o; }
  function tex(key, canvas) {
    var sc = S.scene;
    if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, canvas); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
    return key;
  }
  function put(name, Pp, gx, gy, dd, dy, dx) {
    var pos = iso(gx, gy), key = tex('pir-' + name, Pp.c);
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
    var key = radialTex('pir-shadow', 96, [[0, 'rgba(34,20,58,0.6)'], [0.55, 'rgba(34,20,58,0.32)'], [1, 'rgba(34,20,58,0)']]);
    var p = iso(gx, gy), img = reg(S.scene.add.image(p.x, p.y, key).setDepth(DEPTH.shadow));
    var s = { img: img, x: p.x, y: p.y, w: w, h: w * 0.42, len: hgt || w * 0.5 };
    img.setDisplaySize(s.w, s.h); S.shadows.push(s);
  }
  function light(x, y, poolY, size, ph, o) {
    o = o || {};
    var bk = radialTex('pir-bulb', 64, [[0, 'rgba(255,244,210,1)'], [0.3, 'rgba(255,208,130,0.55)'], [1, 'rgba(255,180,90,0)']]);
    var pk = radialTex('pir-pool', 256, [[0, 'rgba(255,196,120,0.62)'], [0.45, 'rgba(255,170,96,0.24)'], [1, 'rgba(255,150,80,0)']]);
    var sc = S.scene;
    var bulb = reg(sc.add.image(x, y, bk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool + 1).setDisplaySize(size * 0.3, size * 0.3));
    var pool = reg(sc.add.image(x, poolY, pk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setDisplaySize(size, size * 0.56));
    var L1 = { img: bulb, base: 0.5, ph: ph, pool: false, k: o.k || 1, fire: !!o.fire }, L2 = { img: pool, base: 0.3, ph: ph + 0.5, pool: true, k: o.k || 1, fire: !!o.fire };
    S.lights.push(L1, L2);
    return [L1, L2];
  }
  function glowOf(name, Pp, im, amp, kind) {
    if (!Pp.glow) return null;
    var gi = reg(S.scene.add.image(im.x, im.y, tex('pir-' + name + '-g', Pp.glow)).setOrigin(Pp.ax / Pp.glow.width, Pp.ay / Pp.glow.height).setScale(2).setDepth(DEPTH.win).setBlendMode(BM('ADD')).setAlpha(0));
    var gl = { imgs: [gi], kind: kind || 'win', amp: amp || 0.9 }; S.glows.push(gl); return gl;
  }

  // ---------- zones (world-pixel rectangles) ----------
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
      if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 3400, duration: 700, onComplete: function () { try { t.destroy(); } catch (e2) { /* gone */ } if (S.tip === t) S.tip = null; } });
      else if (sc.time) sc.time.delayedCall(4000, function () { try { t.destroy(); } catch (e3) { /* gone */ } });
      return t;
    } catch (e4) { return null; }
  }
  Pirate.say = function (gx, gy, text) { var p = iso(gx, gy); return say(p.x, p.y - 40, text); };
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

  // ---------- words (nods stay in the words) ----------
  var LINES = {
    tavern: ['The Crooked Cutlass. Grog, chowder, and arm-wrestling (octopus division).', 'Driftwood walls, barrel buttresses, and a roof that has been a sail twice.'],
    tavernSign: ['"THE CROOKED CUTLASS." The cutlass on the sign is, in fairness, very crooked.', 'Someone has added "No mutinies before noon" in chalk.'],
    ship: ['The Purring Tempest. Terror of seven seas and one rather large pond.', 'Red sails, gold trim, and a lion paw on the mainsail. Subtle, it is not.', 'The figurehead is a lion. It has a knitted scarf. Of course it does.'],
    gangplank: ['The gangplank to the Purring Tempest. "Wipe your paws."'],
    cave: ['A cave mouth in the headland. The rock above it looks a bit like a skull. It is just a rock with two puddles.', 'A cold breath of air from the cave. It smells of salt and secrets and slightly of cheese.'],
    lies: ['A crooked wooden tower. A sign: "LIGHTHOUSE (REAL)."', 'The "lamp" up there is a painted moon behind a pane of glass. Ships keep falling for it.', 'Someone has written "sorry" on the door. Several times. In different handwriting.'],
    liesNight: ['At night the beam swings toward the rocks, not away from them. On purpose. Mostly.', 'The keeper is cranking the beam the wrong way again. He looks very sorry about it.'],
    wreckBow: ['A ship\'s bow, rearing out of the waves. She trusted the wrong lighthouse.', 'The figurehead still smiles. It has the look of someone who was told "it\'s fine, I know these waters."'],
    wreckMast: ['A snapped mast and a sail in tatters. Something with an eyepatch is sitting in the crow\'s nest.', 'The sail still has a patch that says "Brinehaven Sailmakers: Guaranteed for Life." It did not say whose.'],
    wreckStern: ['The stern of a merchant ship, half sunk. Her cabin windows glint green at dusk.', 'You can make out a name: "The Unsinkable II." There is no sign of the first one either.'],
    wreckRibs: ['Bare ribs of a hull on the reef. The crabs have turned it into flats.', 'The reef here is busy. Everything that sank, sank right about there.'],
    wreckSkiff: ['An upturned skiff off the headland. Painted on the bottom: "THIS WAY UP."'],
    reef: ['The reef. It is very, very shallow, and very, very sharp.', 'A buoy would help here. Someone stole it. They are a pirate isle.'],
    palm: ['A palm tree. It has seen things. Mostly coconuts.', 'A palm, leaning like it is listening to gossip.', 'Three coconuts. One of them is a parrot\'s idea of a joke.'],
    fire: ['The campfire. Every story told here grows a foot taller.', 'Cookie\'s stew pot hangs here at night. It has been simmering since the last full moon.'],
    wanted: ['WANTED: "Captain Roarick Goldmane, for excessive purring." The reward is a ball of yarn.', 'WANTED: "Squawkins, for cooking the books." Underneath, in smaller letters: "He says they were raw."'],
    hammock: ['The captain\'s hammock. "A captain never naps. He rests his eyes. Loudly."', 'A hammock strung between two palms. It still holds the shape of a large, contented lion.'],
    rowboat: ['A beached rowboat, upside down. Painted on the hull: "Maybe Later II."'],
    barrel: ['A barrel of grog. Mostly lime juice, the bosun insists.', 'A barrel marked "NOT RUM." It is rum.', 'A barrel of hardtack. Now 10% less hard.'],
    crates: ['Crates stamped "DEFINITELY NOT SMUGGLED."', 'A crate of spare eyepatches, sorted by which eye.'],
    rocks: ['A rock. Pirates sell maps to this one. It is a very nice rock.'],
    jetty: ['The long jetty. The planks creak in a sea-shanty rhythm.', 'Old planks, new rope, salt on everything.'],
    pier: ['The ferry pier. A bell, a board, and Barnaby\'s boat, if he is feeling brave.'],
    ferry: ['Ring the bell for the ferry home. Barnaby will keep his eyes off the lighthouse.']
  };
  function lineOf0(z) { z.n = (z.n || 0) + 1; return z.lines[(z.n - 1) % z.lines.length]; }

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
    reg(sc.add.image(b.x, b.y, tex('pir-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    S.glints = [];
    for (k = 0; k < 3; k++) {
      o = IA.cnv(TW, TH);
      for (i = 0; i < 900; i++) {
        x = (r() * TW) | 0; y = (r() * TH) | 0;
        var mt = G.mat[y * TW + x];
        if ((mt !== 4 && mt !== 8) || G.mat[y * TW + x + 3] === 0 || G.mat[y * TW + x + 3] === 5) continue;
        var q = r();
        if (q < 0.5) IA.R(o.g, x, y, 2 + (r() * 3 | 0), 1, 0xcdeef8, 0.75);
        else if (q < 0.85) IA.P(o.g, x, y, 0xffffff);
        else { IA.R(o.g, x - 1, y, 3, 1, 0xffffff); IA.R(o.g, x, y - 1, 1, 3, 0xffffff); }
      }
      S.glints.push(reg(sc.add.image(b.x, b.y, tex('pir-glint-' + k, o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + k)));
    }
    o = IA.cnv(TW, TH);
    for (y = 0; y < TH; y++) for (x = 4; x < TW - 4; x++) {
      if (G.mat[y * TW + x] !== 4 || G.mat[y * TW + x - 4] !== 4 || G.mat[y * TW + x + 4] !== 4) continue;
      if (fbm(x * 0.07 + 40, y * 0.42) > 0.7 && (y & 1)) IA.P(o.g, x, y, 0x8fc4d6, 0.5);
    }
    S.wave = reg(sc.add.image(b.x, b.y, tex('pir-wave', o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + 4));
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
      var ft = IA.trim(o.c); S.foam.push(reg(sc.add.image(b.x + ft.x * 2, b.y + ft.y * 2, tex('pir-foam-' + k, ft.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + 5 + k * 0.1)));
    }
  }

  function buildStructures() {
    var sc = S.scene, T = L.tavern, A_ = GW.WorldArt, Rm = IA.RAMP, i;
    // --- the Crooked Cutlass (driftwood + thatch) ---
    var def = { nx: T.nx, ny: T.ny, wallH: 32, roofH: 24, ridge: 'a', seed: 9, wall: { ramp: Rm.drift, style: 'clap', trim: Rm.wood, base: Rm.stone, baseH: 8 }, roof: { ramp: Rm.straw, style: 'thatch' },
      door: { face: 'R', at: 1.47, w: 0.8, h: 21, ramp: Rm.red },
      wins: [{ face: 'R', at: 0.47, z: 10, w: 0.5, h: 9, shutter: Rm.red }, { face: 'R', at: 2.47, z: 10, w: 0.5, h: 9, shutter: Rm.red },
        { face: 'L', at: 0.47, z: 10, w: 0.55, h: 9 }, { face: 'L', at: 1.47, z: 10, w: 0.55, h: 9 }, { face: 'L', at: 2.47, z: 10, w: 0.55, h: 9 }, { face: 'L', at: 3.47, z: 10, w: 0.55, h: 9 }],
      chim: { a: 0.9, b: 0.55, h: 26 } };
    var P = art('tavern', function () { return IA.house(def); });
    var Rr = { x0: T.x0, y0: T.y0, x1: T.x0 + T.nx - 1, y1: T.y0 + T.ny - 1 };
    stripsOf('pir-tavern', P.c, P, T.x0, T.y0, Rr, 1);
    if (P.glow) S.glows.push({ imgs: stripsOf('pir-tavern-g', P.glow, P, T.x0, T.y0, Rr, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'win', amp: 1 });
    shadow(T.x0 + 2, T.y0 + 1.6, 300, 80);
    var cp = iso(T.x0 + def.chim.a, T.y0 + def.chim.b); S.smoke = [{ x: cp.x, y: cp.y - (def.wallH + def.chim.h + 2) * 2 }];
    // barrels stacked against the front walls (the "barrel buttresses")
    if (A_ && A_.barrel) {
      var br = art('barrel', A_.barrel);
      [[T.x0 + T.nx - 0.15, T.y0 - 0.1], [T.x0 + T.nx - 0.15, T.y0 + T.ny - 0.6], [T.x0 + 0.2, T.y0 + T.ny - 0.12], [T.x0 + 2.4, T.y0 + T.ny - 0.12]].forEach(function (q) { put('barrel', br, q[0], q[1], 4); });
    }
    var ts = art('tavsign', artTavernSign), tsImg = put('tavsign', ts, T.x0 + T.nx + 0.25, T.y0 + T.ny + 0.25, 6);
    S.sign = { img: tsImg, bx: tsImg.x };
    S.tavSign = { x: tsImg.x + 18 * 2, y: tsImg.y - 26 * 2 };
    S.doors = {};
    var dp = iso(T.x0 + T.nx - 0.5, T.y0 + 1); S.doors.tavern = { x: dp.x + 2, y: dp.y - 22 };
    // --- the Lighthouse of Lies ---
    var lp = L.lies, lh = art('lies', artLies), lhImg = put('lies', lh, lp.x, lp.y, 0);
    lhImg.setDepth(depth(lp.x + 1.0, lp.y + 1.0));
    glowOf('lies', lh, lhImg, 0.85);
    shadow(lp.x + 1.2, lp.y + 0.9, 200, 160);
    var lpp = iso(lp.x, lp.y);
    S.lamp = { x: lpp.x + (lh.lamp.x - lh.ax) * 2, y: lpp.y + (lh.lamp.y - lh.ay) * 2 };
    S.doors.lies = { x: lpp.x + (lh.door.x - lh.ax) * 2, y: lpp.y + (lh.door.y - lh.ay) * 2 };
    // --- the cave headland ---
    var cv = art('cave', artCave), cpos = L.cave;
    stripsOf('pir-cave', cv.c, cv, cpos.x, cpos.y, { x0: cpos.x - 2, y0: cpos.y - 1.6, x1: cpos.x + 2, y1: cpos.y + 1.3 }, 1);
    glowOf('cave', { c: cv.c, glow: cv.glow, ax: cv.ax, ay: cv.ay }, { x: iso(cpos.x, cpos.y).x, y: iso(cpos.x, cpos.y).y }, 0.5, 'rune');
    var cpp = iso(cpos.x, cpos.y); S.doors.cave = { x: cpp.x + (cv.mouth.x - cv.ax) * 2, y: cpp.y + (cv.mouth.y - cv.ay) * 2 };
    // --- the jetty and the ferry pier (flat decks under everyone) ---
    var J = L.jetty, jd = art('jetty', function () { return IA.pier({ nx: J.b1 - J.b0 + 1, ny: 1, deckOnly: true, seed: 3 }); });
    // IA.pier lays the deck along +a; the jetty runs along +b, so the deck is painted with swapped axes via a flipped image + offset
    var jt = art('jettyB', function () { return jettyB(J.b1 - J.b0 + 1); });
    put('jettyB', jt, J.a, J.b0, 0).setDepth(DEPTH.decal);
    void jd;
    var pil = art('piling-a', function () { return IA.piling(9, 1); }), pil2 = art('piling-b', function () { return IA.piling(6, 2); });
    for (i = J.b0; i <= J.b1 + 1; i++) [J.a - 0.46, J.a + 0.46].forEach(function (aa, j) { put((i + j) % 2 ? 'piling-a' : 'piling-b', (i + j) % 2 ? pil : pil2, aa, i - 0.5, 2); });
    var PR = L.pier, pd = art('pier', function () { return IA.pier({ nx: PR.nx, ny: PR.ny, deckOnly: true, seed: 11 }); });
    put('pier', pd, PR.x0, PR.y0, 0).setDepth(DEPTH.decal);
    for (i = 0; i <= PR.nx; i++) [PR.y0 - 0.46, PR.y0 + PR.ny - 0.54].forEach(function (yy, j) { var xx = PR.x0 - 0.5 + i; put((i + j) % 2 ? 'piling-a' : 'piling-b', (i + j) % 2 ? pil : pil2, xx, yy, 2); });
    var fs = art('ferrysign', artFerrySign), fsImg = put('ferrysign', fs, 26.6, 9.55, 3);
    S.ferryZone = { x: fsImg.x, y: fsImg.y - 50 };
    light(fsImg.x, fsImg.y - 94, fsImg.y + 6, 200, 3.3);
    // --- the Purring Tempest, moored west of the jetty ---
    var shp = art('ship', artShip), SH = L.ship;
    var srect = { x0: SH.a - 1, y0: SH.b - 3.1, x1: SH.a + 0.9, y1: SH.b + 3.1 };
    S.ship = stripsOf('pir-ship', shp.c, shp, SH.a, SH.b, srect, 1);
    if (shp.glow) S.glows.push({ imgs: stripsOf('pir-ship-g', shp.glow, shp, SH.a, SH.b, srect, 0, { blend: true, fixedDepth: DEPTH.win }), kind: 'win', amp: 0.9 });
    S.shipBase = S.ship.map(function (im) { return im.y; });
    var spp = iso(SH.a, SH.b);
    shp.lamps.forEach(function (q, j) { light(spp.x + (q[0] - shp.ax) * 2, spp.y + (q[1] - shp.ay) * 2, spp.y + (q[1] - shp.ay) * 2 + 60, 160, 9 + j, { k: 0.8 }); });
    var fr = art('ship-foam', function () { return artFoamRing(140); });
    S.bobFoam = [reg(sc.add.image(spp.x - 20, spp.y + 10, tex('pir-ship-foam', fr.c)).setOrigin(0.5, 0.5).setScale(2).setDepth(DEPTH.waterfx + 8).setRotation(-0.46).setAlpha(0.6))];
    S.shipAt = { x: spp.x, y: spp.y - 120 };
    S.shipSails = (shp.sails || []).map(function (q) { return { x: spp.x + (q[0] - shp.ax) * 2, y: spp.y + (q[1] - shp.ay) * 2, d: depth(SH.a + 1, SH.b + 3.2) + 2 }; });
    // gangplank: a narrow ramp from the jetty to the ship's rail
    var gk = IA.cnv(28, 18); for (i = 0; i < 22; i++) { IA.R(gk.g, 3 + i, 4 + Math.round(i * 0.45), 1, 4, i % 3 ? 0x9a7048 : 0x6a4a30); } IA.outlinePx(gk);
    var gp = iso(J.a - 0.8, 18.3); reg(sc.add.image(gp.x, gp.y - 22, tex('pir-gangplank', gk.c)).setOrigin(0.5, 0.5).setScale(2).setDepth(depth(J.a - 0.3, 18.3) + 2));
    S.doors.gangplank = { x: gp.x, y: gp.y - 28 };
    // --- the wrecks: where the false beam points ---
    var mk = { bow: artBow, mast: artMast, stern: artStern, reef: artRibs };
    world.wrecks = [];
    L.wrecks.forEach(function (w, j) {
      var Pp, im;
      if (w.id === 'skiff') {
        Pp = art('wreck-skiff', function () { return IA.boat({ len: 2.2, wid: 0.8, ramp: ramps().wreck, upturned: true, seed: 5 }); });
        im = put('wreck-skiff', Pp, w.gx, w.gy, 0, 6); im.setFlipX(!!w.flip);
      } else {
        Pp = art('wreck-' + w.id, mk[w.id]); im = put('wreck-' + w.id, Pp, w.gx, w.gy, 0, 4);
        glowOf('wreck-' + w.id, Pp, im, 0.6, 'ghost');
      }
      var fo = art('foam-w' + j, function () { return artFoamRing(w.id === 'reef' ? 110 : w.id === 'skiff' ? 80 : 70); });
      var fi = reg(sc.add.image(im.x, im.y + 2, tex('pir-foam-w' + j, fo.c)).setOrigin(0.5, 0.5).setScale(2).setDepth(DEPTH.waterfx + 8).setAlpha(0.7));
      S.wreckFoam.push(fi);
      S.bob.push({ img: im, by: im.y, ph: j * 1.9, amp: w.id === 'reef' ? 0 : 0.6 });
      var rec = { id: w.id, gx: w.gx, gy: w.gy, x: im.x, y: im.y, img: im, P: Pp };
      if (Pp.perch) rec.perch = { x: im.x + (Pp.perch.x - Pp.ax) * 2, y: im.y + (Pp.perch.y - Pp.ay) * 2 };
      if (Pp.egg) rec.egg = { x: im.x + (Pp.egg.x - Pp.ax) * 2, y: im.y + (Pp.egg.y - Pp.ay) * 2 };
      world.wrecks.push(rec);
    });
    // floating debris: barrels and crates bobbing on the reef
    if (A_ && A_.barrel) {
      var bb = art('barrel', A_.barrel), cr = art('crate', function () { return A_.crate(false); });
      [[2.6, 21.2, 'b'], [-1.4, 6.6, 'b'], [1.8, 11.4, 'c'], [-3.0, 17.0, 'c'], [3.8, 18.6, 'b']].forEach(function (d, j) {
        var im = put(d[2] === 'b' ? 'barrel' : 'crate', d[2] === 'b' ? bb : cr, d[0], d[1], 0, 10); im.setAngle ? im.setAngle(j % 2 ? 12 : -10) : 0;
        S.bob.push({ img: im, by: im.y, ph: j * 1.3 + 0.5, amp: 1.2 });
      });
    }
    // reef rocks poking out
    [[-0.6, 12.2, 0], [1.4, 16.4, 1], [4.0, 21.8, 2], [-2.6, 10.8, 1], [2.4, 19.4, 0], [27.6, 3.0, 2]].forEach(function (q, j) {
      var Pp = art('reefrock' + q[2], function () { return IA.smallRock(q[2] + 7, q[2] === 1); }); put('reefrock' + q[2], Pp, q[0], q[1], 0, 6);
    });
  }
  // a plank deck running along +b (the IA.pier deck runs along +a)
  function jettyB(n) {
    function solid(a, b, z) {
      if (z < -9) return 0;
      var inD = a >= -0.42 && a <= 0.42 && b >= -0.5 && b <= n - 0.5;
      if (inD && z >= -3 && z < 1) return 1;
      if (inD && z >= -6 && z < -3 && Math.abs(((b + 0.5) % 1) - 0.5) < 0.05) return 3;
      return 0;
    }
    function color(a, b, z, face, m, top) {
      var hx = Math.floor(a * 16), hy = Math.floor(b * 16);
      if (m === 3) return IA.shade(IA.RAMP.wood, face, -1.5, hx, hy);
      if (top) { var pl = Math.floor((a + 0.5) * 6.4), d = ((((a + 0.5) * 6.4) % 1) < 0.14 ? -1.1 : 0.2) + (h2(pl + 5, Math.floor(b * 2 + (pl % 2) * 0.7)) - 0.5) * 0.9; return IA.shade(IA.RAMP.wood, 'T', d + 0.3, hx, hy); }
      return IA.shade(IA.RAMP.wood, face, z < -1 ? -0.9 : -0.2, hx, z);
    }
    return IA.vox({ a0: -0.6, a1: 0.6, b0: -0.6, b1: n - 0.4, zmin: -9, zmax: 2, solid: solid, color: color });
  }

  function buildProps() {
    var sc = S.scene, A_ = GW.WorldArt, props = plan().props, r = IA.rng(31);
    props.forEach(function (p, idx) {
      safe('prop-' + p.k, function () {
        var pos = iso(p.gx, p.gy), Pp;
        if (p.k === 'palm') {
          var pm = art('palm' + p.s, function () { return artPalm(p.s, p.s % 3 === 0); });
          put('palm' + p.s + '-t', pm.trunk, p.gx, p.gy, 1);
          var fr = put('palm' + p.s + '-f', pm.fronds, p.gx, p.gy, 2);
          S.sway.push({ img: fr, bx: fr.x, amp: 2, ph: r() * 6.283, sp: 0.0011 + r() * 0.0004 });
          shadow(p.gx + 0.8, p.gy + 0.3, 110, 40);
          zone('palm' + idx, pos.x, pos.y - 60, 46, 100, { label: '', lines: LINES.palm, pri: 0 });
        } else if (p.k === 'barrel' && A_) { Pp = art('barrel', A_.barrel); put('barrel', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 34, 24); }
        else if (p.k === 'crates' && A_) { Pp = art('crates', function () { return A_.crate(true); }); put('crates', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 50, 24); }
        else if (p.k === 'crate' && A_) { Pp = art('crate', function () { return A_.crate(false); }); put('crate', Pp, p.gx, p.gy, 2); shadow(p.gx + 0.1, p.gy + 0.05, 44, 24); }
        else if (p.k === 'rocks') { Pp = art('rock' + (idx % 3), function () { return IA.smallRock(idx, idx % 2 === 0); }); put('rock' + (idx % 3), Pp, p.gx + 0.1, p.gy + 0.1, 1); shadow(p.gx + 0.2, p.gy + 0.1, 50, 24); }
        if (p.say) zone('prop-' + idx, pos.x, pos.y - 14, 50, 46, { label: '', lines: LINES[p.say], pri: 1 });
      });
    });
    // campfire + flames
    var F = L.fire, cf = art('campfire', artCampfire); put('campfire', cf, F.x, F.y, 0);
    var fl = art('flames', artFlames), fk = tex('pir-flames', fl.c), ft = sc.textures.get(fk);
    for (var i = 0; i < fl.n; i++) if (!ft.has('f' + i)) ft.add('f' + i, 0, i * fl.w, 0, fl.w, fl.h);
    var fp = iso(F.x, F.y);
    S.flames = reg(sc.add.image(fp.x, fp.y + 2, fk, 'f0').setOrigin(0.5, 1).setScale(2).setDepth(depth(F.x, F.y) + 3));
    S.fireLights = light(fp.x, fp.y - 18, fp.y + 4, 300, 1.1, { fire: true });
    S.embers = [];
    var ek = radialTex('pir-ember', 8, [[0, 'rgba(255,220,120,1)'], [1, 'rgba(255,140,40,0)']]);
    for (i = 0; i < 6; i++) S.embers.push({ img: reg(sc.add.image(fp.x, fp.y, ek).setBlendMode(BM('ADD')).setDepth(DEPTH.drift).setAlpha(0)), off: i / 6, x: fp.x, y: fp.y - 20 });
    zone('fire', fp.x, fp.y - 16, 70, 50, { label: 'Campfire', lines: LINES.fire, pri: 2 });
    // wanted board
    var wb = art('wanted', artWanted), wp = iso(L.wanted.x, L.wanted.y); put('wanted', wb, L.wanted.x, L.wanted.y, 2); shadow(L.wanted.x + 0.2, L.wanted.y + 0.1, 60, 30);
    zone('wanted', wp.x, wp.y - 60, 80, 70, { label: 'Wanted board', lines: LINES.wanted, pri: 2 });
    // hammock between two palms
    var hm = art('hammock', artHammock), hp = iso(L.hammock.x, L.hammock.y); put('hammock', hm, L.hammock.x, L.hammock.y, -2, -10);
    zone('hammock', hp.x, hp.y - 30, 120, 50, { label: 'Hammock', lines: LINES.hammock, pri: 1 });
    // beached rowboat
    var rb = art('rowboat', function () { return IA.boat({ len: 2.2, wid: 0.82, ramp: IA.RAMP.red, upturned: true, seed: 8 }); });
    var rp = iso(L.rowboat.x - 0.5, L.rowboat.y); put('rowboat', rb, L.rowboat.x - 0.5, L.rowboat.y, 1); shadow(L.rowboat.x, L.rowboat.y + 0.2, 120, 30);
    zone('rowboat', rp.x, rp.y - 14, 110, 50, { label: 'Upturned boat', lines: LINES.rowboat, pri: 1 });
    // the Belle, moored at the ferry pier
    var belle = art('belle', function () { return IA.boat({ len: 2.1, wid: 0.78, ramp: IA.RAMP.teal, oars: true, seed: 2 }); });
    var bim = put('belle', belle, 28.2, 11.5, 1, 4); S.bob.push({ img: bim, by: bim.y, ph: 0.7, amp: 1 });
    // driftwood
    var dw = art('driftwood', function () { return IA.driftwood(2); });
    [[8.4, 16.1], [25.2, 12.8], [12.4, 4.4], [4.0, 11.2]].forEach(function (d, j) { var im = put('driftwood', dw, d[0], d[1], 0); if (j % 2) im.setFlipX(true); });
    // sea grass on the sand edges
    var G = paintGround(), tries = 0, placed = 0;
    while (placed < 30 && tries < 900) {
      tries++;
      var gx = 2 + r() * 25, gy = 2 + r() * 17, px = Math.floor((iso(gx, gy).x - plan().bounds.x) / 2), py = Math.floor((iso(gx, gy).y - plan().bounds.y) / 2);
      var mm = G.mat[py * G.w + px];
      if (mm !== 2 && mm !== 1) continue;
      if (plan().blocked[Math.round(gx) + ',' + Math.round(gy)] && mm !== 1) continue;
      if (Math.abs(field(gx, gy)) > 3.2 && mm !== 1) continue;
      var sg = art('seagrass' + (placed % 3), function () { return IA.seaGrass(placed % 3 + 1); }), im2 = put('seagrass' + (placed % 3), sg, gx, gy, 0.5);
      S.sway.push({ img: im2, bx: im2.x, amp: 1, ph: r() * 6.283, sp: 0.0016 });
      placed++;
    }
    // tavern lights
    var dp = S.doors.tavern;
    light(dp.x + 10, dp.y - 34, dp.y + 34, 240, 2.1);
    light(S.tavSign.x, S.tavSign.y + 20, S.tavSign.y + 90, 140, 5.5, { k: 0.6 });
  }

  function buildFx() {
    var sc = S.scene, i, r = IA.rng(404);
    // the false beam: a wedge that sweeps back and forth across the reef (the wrong way)
    var bk = 'pir-beam';
    if (!sc.textures.exists(bk)) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 64; var g = c.getContext('2d');
      for (i = 0; i < 6; i++) {
        var hw = 3 + i * 4, gr = g.createLinearGradient(0, 0, 256, 0);
        gr.addColorStop(0, 'rgba(255,240,200,0.30)'); gr.addColorStop(0.5, 'rgba(255,230,170,0.12)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 31); g.lineTo(256, 32 - hw * 1.6); g.lineTo(256, 32 + hw * 1.6); g.lineTo(0, 33); g.closePath(); g.fill();
      }
      sc.textures.addCanvas(bk, c);
    }
    S.beam = reg(sc.add.image(S.lamp.x, S.lamp.y, bk).setOrigin(0, 0.5).setBlendMode(BM('ADD')).setDepth(DEPTH.beam).setAlpha(0));
    var fl = radialTex('pir-flare', 128, [[0, 'rgba(255,248,214,1)'], [0.25, 'rgba(255,226,150,0.6)'], [1, 'rgba(255,200,110,0)']]);
    S.flare = reg(sc.add.image(S.lamp.x, S.lamp.y, fl).setBlendMode(BM('ADD')).setDepth(DEPTH.beam + 1).setAlpha(0));
    light(S.lamp.x, S.lamp.y, S.lamp.y + 140, 180, 0.4, { k: 0.7 });
    // warm glow in the doorways that lead inside
    var dgk = radialTex('pir-doorglow', 64, [[0, 'rgba(255,236,170,0.95)'], [0.4, 'rgba(255,196,110,0.5)'], [1, 'rgba(255,170,80,0)']]);
    [[S.doors.tavern, 0.9, 46, 58], [S.doors.lies, 0.7, 30, 44]].forEach(function (d) {
      S.glows.push({ imgs: [reg(sc.add.image(d[0].x, d[0].y, dgk).setBlendMode(BM('ADD')).setDepth(DEPTH.win).setDisplaySize(d[2], d[3]).setAlpha(0))], kind: 'win', amp: d[1] });
    });
    // a cold teal shimmer in the cave mouth
    var cg = radialTex('pir-caveglow', 64, [[0, 'rgba(140,240,220,0.8)'], [0.5, 'rgba(90,200,190,0.3)'], [1, 'rgba(60,160,170,0)']]);
    S.glows.push({ imgs: [reg(sc.add.image(S.doors.cave.x, S.doors.cave.y + 6, cg).setBlendMode(BM('ADD')).setDepth(DEPTH.win).setDisplaySize(70, 50).setAlpha(0))], kind: 'ghost', amp: 0.8 });
    // chimney smoke
    var sk = radialTex('pir-smoke', 32, [[0, 'rgba(235,235,240,0.9)'], [0.6, 'rgba(210,210,222,0.4)'], [1, 'rgba(200,200,215,0)']]);
    S.puffs = [];
    S.smoke.forEach(function (sp) { for (i = 0; i < 4; i++) S.puffs.push({ img: reg(sc.add.image(sp.x, sp.y, sk).setDepth(DEPTH.drift).setAlpha(0)), x: sp.x, y: sp.y, off: i / 4, big: 1.2 }); });
    // sea spray motes
    var mk = 'pir-mote'; if (!sc.textures.exists(mk)) { var o = IA.cnv(2, 2); IA.R(o.g, 0, 0, 2, 2, 0xfff6c8); tex(mk, o.c); }
    S.motes = [];
    for (i = 0; i < 40; i++) { var bx = plan().bounds.x + 200 + r() * 1800, by = 20 + r() * 700; S.motes.push({ img: reg(sc.add.image(bx, by, mk).setScale(2).setDepth(DEPTH.drift).setAlpha(0.6)), bx: bx, by: by, ph: r() * 6.28, sp: 0.004 + r() * 0.008, amp: 8 + r() * 10 }); }
  }

  // ---------- eggs ----------
  var EGG_DEFS = {
    'pir-wreck-bell': 'A sunken ship\'s bell that still rings the hour. Wrongly. It is very confident about it.',
    'pir-wreck-figurehead': 'The figurehead points the way: "Turn left at the lighthouse. No, the OTHER left."',
    'pir-bottle-letter': 'A message in a bottle: "Stranded on lovely island. Weather perfect. Do not rescue until Thursday."',
    'pir-plank-sign': '"WALK THE PLANK." Underneath, smaller: "(optional, mind the step)."',
    'pir-x-marks-wrong': 'X marks the spot. The spot has been dug up. A note: "Not here. —Management."',
    'pir-nest-gull': 'A gull in an eyepatch, keeping lookout from the crow\'s nest of a wreck. It has seen everything. Twice, with the other eye.'
  };
  if (GW.PirateRival && GW.PirateRival.EGGS) Object.keys(GW.PirateRival.EGGS).forEach(function (id) { EGG_DEFS[id] = GW.PirateRival.EGGS[id]; });   // v21
  function eggLabel(id) { var es = S.opts.eggs || []; for (var i = 0; i < es.length; i++) if (es[i] && es[i].id === id && es[i].label) return es[i].label; return EGG_DEFS[id] || ''; }
  function eggIsFound(id) {
    if (typeof S.opts.isFound === 'function') { try { if (S.opts.isFound(id)) return true; } catch (e) { /* ignore */ } }
    var es = S.opts.eggs || []; for (var i = 0; i < es.length; i++) if (es[i] && es[i].id === id && es[i].found) return true;
    return !!S.foundSet[id];
  }
  function wreckRec(id) { for (var i = 0; i < world.wrecks.length; i++) if (world.wrecks[i].id === id) return world.wrecks[i]; return null; }
  function buildEggs() {
    var sc = S.scene, J = L.jetty, i;
    // static egg pictures (bottle, sign, X) live on the map; the wreck eggs are part of the wreck art
    var bt = art('bottle', artBottle), btp = iso(10.4, 15.6); put('bottle', bt, 10.4, 15.6, 1);
    var ps = art('planksign', artPlankSign), psImg = put('planksign', ps, J.a + 0.3, J.b1 + 0.6, 6, 0, 14);
    var xm = art('xmark', artXMark), xmp = iso(7.6, 10.4); put('xmark', xm, 7.6, 10.4, 0).setDepth(DEPTH.decal + 2);
    var bow = wreckRec('bow'), mast = wreckRec('mast'), stern = wreckRec('stern');
    var pos = {
      'pir-wreck-figurehead': bow && bow.egg ? { x: bow.egg.x, y: bow.egg.y } : iso(0, 9),
      'pir-nest-gull': mast && mast.egg ? { x: mast.egg.x, y: mast.egg.y } : iso(0, 18),
      'pir-wreck-bell': stern && stern.egg ? { x: stern.egg.x, y: stern.egg.y } : iso(5.6, 20),
      'pir-bottle-letter': { x: btp.x, y: btp.y - 10 },
      'pir-plank-sign': { x: psImg.x + 4, y: psImg.y - 46 },
      'pir-x-marks-wrong': { x: xmp.x, y: xmp.y - 6 }
    };
    var RV = GW.PirateRival, rpos = RV && RV.eggPos ? safe('rival-eggs', function () { return RV.eggPos(); }) : null;   // v21: the Duchess's three
    if (rpos) Object.keys(rpos).forEach(function (id) { pos[id] = rpos[id]; if (!EGG_DEFS[id] && RV.EGGS) EGG_DEFS[id] = RV.EGGS[id] || ''; });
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
        st = sc.add.image(pos[id].x, pos[id].y, tex('pir-star', o.c)).setScale(2).setDepth(DEPTH.egg + j * 3 + 2);
        st.gwId = id; st.gwScene = sc;
        if (sc.tweens) sc.tweens.add({ targets: st, alpha: { from: 0.55, to: 1 }, yoyo: true, repeat: -1, duration: 900 });
        if (eggIsFound(id)) st.setAlpha(0.15);
      }
      Pirate.eggSprites[id] = st; reg(st);
      if (st.gwGlow) reg(st.gwGlow);
      if (st.gwRing) reg(st.gwRing);
      var ez = zone('egg-' + id, pos[id].x, pos[id].y, 50, 50, { egg: id, pri: 10, label: '' });
      if (RV && RV.bindEgg && rpos && rpos[id]) safe('rival-bind', function () { RV.bindEgg(id, st, ez); });
    });
    void i;
  }
  Pirate.markFound = function (id) {
    S.foundSet[id] = true;
    var st = Pirate.eggSprites[id];
    if (st && GW.World && GW.World.setEggFound) safe('eggFound', function () { GW.World.setEggFound(st, true); });
    else if (st && st.setAlpha) st.setAlpha(0.15);
  };
  function clickEgg(id) {
    if (id === 'pir-wreck-bell') S.bellT = S.scene.time ? S.scene.time.now : 0;
    if (typeof S.opts.onEgg === 'function') safe('onEgg', function () { S.opts.onEgg(id); });
    else { var p = S.eggPos[id]; say(p.x, p.y - 30, eggLabel(id)); }
    Pirate.markFound(id);
  }

  function enterRoom(key, wx, wy, fallback) {
    var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf(key) >= 0);
    if (can) { try { GW.Interior.go(key); return; } catch (e) { warn(key, e && e.message); } }
    say(wx, wy - 50, fallback);
  }
  // v21: no boarding the Tempest mid-duel; diving a wreck (a line first, then under you go)
  function duelBlock(wx, wy) {
    var RV = GW.PirateRival, ph = RV && RV.phase ? RV.phase(S.t) : null; if (!ph || ph.mode === 'moored') return false;
    var ls = ph.duel === 0 ? ['Bosun Marla, from the rail: "Not now! We are in a BATTLE! A polite one, but still!"', 'Pip, from the crow\'s nest: "Sorry! Can\'t talk! Cannonballs!"']
      : ['A deckhand waves you off the gangplank: "Evening rematch! The Captain is shouting orders from the campfire!"', 'From the deck: "Mind your head! Cannon practice! The Captain says it counts!"'];
    say(wx, wy - 50, ls[(S.blockN = (S.blockN || 0) + 1) % 2]);
    return true;
  }
  function diveWreck(key, w, z) {
    var has = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf(key) >= 0);
    if (!has) { if (z.lines && z.lines.length) say((z.x0 + z.x1) / 2, z.y0, lineOf0(z)); return; }
    say(w.x, w.y - 90, 'You take a deep breath and dive...');
    if (root.setTimeout) root.setTimeout(function () { if (S.active) enterRoom(key, w.x, w.y, ''); }, 420); else enterRoom(key, w.x, w.y, '');
  }
  // v21: the rival ship gets the isle's drawing helpers
  function buildRival() {
    var RV = GW.PirateRival; if (!RV || typeof RV.build !== 'function') return;
    dayState();
    RV.build({
      scene: S.scene, IA: IA, iso: iso, depth: depth, DEPTH: DEPTH, BM: BM, reg: reg, tex: tex, zone: zone, radialTex: radialTex, light: light, shadow: shadow,
      say: say, enterRoom: enterRoom, getT: function () { return S.t; }, night: function () { return S.night; }, dusk: function () { return S.dusk; },
      foamTex: function (w) { var fo = art('foam-rv', function () { return artFoamRing(w); }); return tex('pir-foam-rv', fo.c); },
      shipSails: function () { var sb = S.ship && S.ship.length ? S.ship[0].y - S.shipBase[0] : 0; return (S.shipSails || []).map(function (q) { return { x: q.x, y: q.y + sb, d: q.d }; }); }
    });
  }
  function buildZones() {
    var D = S.doors, T = L.tavern, tp = iso(T.x0 + T.nx / 2 - 0.5, T.y0 + T.ny / 2 - 0.5);
    zone('tavern-door', D.tavern.x, D.tavern.y, 90, 80, { label: 'The Crooked Cutlass', pri: 3, act: function () { enterRoom('pirate-tavern', D.tavern.x, D.tavern.y, 'The door is barred. A shout from inside: "We\'re closed! Unless you\'ve got gold! Or a good story!"'); } });
    zone('tavern-sign', S.tavSign.x, S.tavSign.y, 60, 56, { label: 'The Crooked Cutlass', lines: LINES.tavernSign, pri: 2 });
    zone('tavern', tp.x, tp.y - 40, T.nx * 56, 140, { label: 'Tavern', lines: LINES.tavern, pri: 0 });
    zone('lies-door', D.lies.x, D.lies.y - 20, 90, 110, { label: 'Lighthouse of Lies', pri: 3, act: function () { enterRoom('pirate-lighthouse', D.lies.x, D.lies.y, 'Locked. A note: "Back soon. Do not trust the light. —W."'); } });
    var lp = iso(L.lies.x, L.lies.y);
    zone('lies', lp.x, lp.y - 120, 110, 240, { label: 'Lighthouse of Lies', pri: 0, act: function (z) { if (GW.Interior && GW.Interior.rooms && GW.Interior.rooms().indexOf('pirate-lighthouse') >= 0) { enterRoom('pirate-lighthouse', lp.x, lp.y); return; } var ls = S.night > 0.4 ? LINES.liesNight : LINES.lies; z.n = (z.n || 0) + 1; say(lp.x, lp.y - 230, ls[(z.n - 1) % ls.length]); } });   // v19: the whole tower is the way in
    zone('cave-door', D.cave.x, D.cave.y, 70, 60, { label: 'Saltfang Grotto', pri: 3, act: function () { enterRoom('pirate-cave', D.cave.x, D.cave.y, 'The cave breathes out a cold, salty sigh. The tide is in. Come back later.'); } });
    var cp = iso(L.cave.x, L.cave.y);
    zone('cave', cp.x, cp.y - 40, 240, 120, { label: 'The headland', lines: LINES.cave, pri: 0 });
    zone('gangplank', D.gangplank.x, D.gangplank.y, 90, 70, { label: 'The Purring Tempest', pri: 3, act: function () { if (duelBlock(D.gangplank.x, D.gangplank.y)) return; enterRoom('pirate-deck', D.gangplank.x, D.gangplank.y, 'Bosun Marla blocks the gangplank: "Captain\'s napping. Resting his eyes. Come back later."'); } });
    if (S.shipAt) zone('ship', S.shipAt.x - 20, S.shipAt.y, 220, 260, { label: 'The Purring Tempest', pri: 0, act: function () { if (duelBlock(D.gangplank.x, D.gangplank.y)) return; enterRoom('pirate-deck', D.gangplank.x, D.gangplank.y, 'Bosun Marla blocks the gangplank: "Captain\'s napping. Come back later."'); } });   // v19: the whole ship boards you
    var wl = { bow: LINES.wreckBow, mast: LINES.wreckMast, stern: LINES.wreckStern, reef: LINES.wreckRibs, skiff: LINES.wreckSkiff };
    world.wrecks.forEach(function (w) {
      var dive = w.id === 'bow' ? 'dive-bow' : w.id === 'stern' ? 'dive-stern' : null;                       // v21: two wrecks can be dived
      zone('wreck-' + w.id, w.x, w.y - 40, w.id === 'mast' ? 90 : 110, w.id === 'mast' ? 150 : 100, { label: dive ? 'Shipwreck (dive)' : 'Shipwreck', lines: wl[w.id], pri: 1, act: dive ? function (z) { diveWreck(dive, w, z); } : null });
    });
    zone('ferry', S.ferryZone.x, S.ferryZone.y, 110, 120, { label: 'Ferry to Griffinwood', pri: 4, act: function () {
      if (GW.Ferry && typeof GW.Ferry.sailBack === 'function') { try { GW.Ferry.sailBack(); return; } catch (e) { warn('sailBack', e && e.message); } }
      say(S.ferryZone.x, S.ferryZone.y - 40, 'Ferry resting.');
    } });
    var pp = iso(L.pier.x0 + 2, L.pier.y0 + 0.5); zone('pier', pp.x, pp.y - 6, 220, 70, { label: 'Pier', lines: LINES.pier, pri: -1 });
    var jp = iso(L.jetty.a, 18); zone('jetty', jp.x, jp.y, 80, 160, { label: 'Jetty', lines: LINES.jetty, pri: -1 });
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
  Pirate._zones = function () { return S.zones; };
  Pirate._zoneAt = zoneAtPoint;
  Pirate._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; if (z.egg) clickEgg(z.egg); else if (z.act) z.act(z); else if (z.lines.length) say((z.x0 + z.x1) / 2, z.y0, lineOf0(z)); return z.id; };
  Pirate._eggPos = function () { return S.eggPos; };

  // =====================================================================================================
  // install / camera / update
  // =====================================================================================================
  function resetState() {
    S.objs = []; S.zones = []; S.shadows = []; S.lights = []; S.glows = []; S.sway = []; S.bob = []; S.glints = []; S.foam = []; S.wreckFoam = []; S.foundSet = S.foundSet || {};
    S.puffs = []; S.motes = []; S.tip = null; S.hov = null; S.hovTag = null; S.embers = [];
  }
  function setVisibleAll(v) { for (var i = 0; i < S.objs.length; i++) { try { S.objs[i].setVisible(v); } catch (e) { /* destroyed */ } } }

  Pirate.install = function (scene, opts) {
    if (S.installed) return Pirate;
    IA = GW.IslandArt;
    if (!scene || !scene.add || !IA) { warn('install skipped: scene or js/island-art.js missing'); return Pirate; }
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
    safe('rival', buildRival);
    safe('eggs', buildEggs);
    safe('zones', buildZones);
    safe('input', installInput);
    S.buildMs = Date.now() - t0;
    setVisibleAll(false);
    S.ready = true;
    return Pirate;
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
      cam.centerOn(p.x - 260, p.y - 20);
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
    setVisibleAll(false);
    moveGrade(false);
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
  Pirate.enter = function (o) { if (!S.ready || S.active || S.moving) return false; S.moving = true; transition(swapIn, o); if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 700); else S.moving = false; return true; };
  Pirate.leave = function (o) { if (!S.ready || !S.active || S.moving) return false; S.moving = true; transition(swapOut, o); if (root.setTimeout) root.setTimeout(function () { S.moving = false; }, 700); else S.moving = false; return true; };

  function applyLight(time) {
    var n = S.night, d = S.dusk, i, l, k;
    for (i = 0; i < S.lights.length; i++) {
      l = S.lights[i];
      l.base = (l.pool ? (0.9 * n + 0.22 * d * (1 - n)) : (0.16 + 0.74 * n + 0.25 * d)) * (l.k || 1);
      if (l.fire) l.base = (l.pool ? 0.25 + 0.75 * n + 0.3 * d : 0.5 + 0.5 * n) * (l.k || 1);
      var fl = l.fire ? (0.82 + 0.18 * Math.sin(time * 0.023 + l.ph) * Math.sin(time * 0.0071 + 1.3)) : (0.93 + 0.07 * Math.sin(time * 0.009 + l.ph));
      l.img.setAlpha(clamp(l.base * fl, 0, 1));
    }
    var win = clamp(n * 1.0 + d * 0.8, 0, 1), ghost = clamp(n * 0.9 + d * 0.5, 0, 1);
    for (i = 0; i < S.glows.length; i++) {
      var g = S.glows[i], a = (g.kind === 'win' ? win : ghost) * (g.amp || 1);
      if (g.kind === 'ghost') a *= 0.7 + 0.3 * Math.sin(time * 0.0013 + i);
      for (k = 0; k < g.imgs.length; k++) g.imgs[k].setAlpha(a);
    }
    var sa = (0.5 + 0.2 * d) * (1 - 0.75 * n);
    for (i = 0; i < S.shadows.length; i++) {
      var s = S.shadows[i], len = 1 + 1.5 * d, add = s.len * (len - 1);
      s.img.setDisplaySize(s.w + add, s.h + add * 0.12);
      s.img.x = s.x + s.w * 0.16 + add * 0.5; s.img.y = s.y + s.h * 0.1 + add * 0.1;
      s.img.setAlpha(sa);
    }
  }
  // the false beam: by night it swings across the reef, the wrong way (plan angles from about 70 to 225 degrees)
  function beamPlan(time) { var mid = (70 + 225) / 2 * Math.PI / 180, amp = (225 - 70) / 2 * Math.PI / 180; return mid + amp * Math.sin(time * 0.00032); }
  Pirate.beamAngle = function () { return (S.night > 0.3 || S.dusk > 0.5) ? S.beamA : null; };

  Pirate.update = function (time, delta) {
    if (!S.ready || !S.active) return;
    safe('pirate-update', function () {
      var i, s;
      dayState();
      var n = S.night, d = S.dusk, gk = 1 - 0.55 * n;
      S.lastLight = S.lastLight || 0;
      if (time - S.lastLight > 70) { S.lastLight = time; applyLight(time); }
      for (i = 0; i < S.glints.length; i++) { var ga = 0.5 + 0.5 * Math.sin(time * 0.0021 + i * 2.094); S.glints[i].setAlpha(ga * ga * gk); }
      if (S.wave) { S.wave.x = plan().bounds.x + Math.round(Math.sin(time * 0.0006) * 4) * 2; S.wave.setAlpha((0.55 + 0.3 * Math.sin(time * 0.0013)) * gk); }
      for (i = 0; i < S.foam.length; i++) { var fa = Math.sin(time * 0.0011 + i * 2.094); S.foam[i].setAlpha(Math.max(0, fa) * 0.85 * (1 - 0.3 * n)); }
      for (i = 0; i < S.wreckFoam.length; i++) S.wreckFoam[i].setAlpha((0.45 + 0.3 * Math.sin(time * 0.0017 + i * 1.7)) * (1 - 0.35 * n));
      for (i = 0; i < S.sway.length; i++) { s = S.sway[i]; s.img.x = s.bx + Math.round(Math.sin(time * s.sp + s.ph) * s.amp); }
      for (i = 0; i < S.bob.length; i++) { s = S.bob[i]; s.img.y = s.by + Math.round(Math.sin(time * 0.0016 + s.ph) * (s.amp == null ? 1.2 : s.amp)) * 2; }
      if (S.ship) { var sb = Math.round(Math.sin(time * 0.0011) * 1) * 2; for (i = 0; i < S.ship.length; i++) S.ship[i].y = S.shipBase[i] + sb; }
      if (S.sign && S.sign.img) S.sign.img.x = S.sign.bx + Math.round(Math.sin(time * 0.0014) * 1);
      if (S.flames) { S.flames.setFrame('f' + (Math.floor(time / 110) % 4)); S.flames.setAlpha(0.75 + 0.25 * n); }
      for (i = 0; i < S.embers.length; i++) { s = S.embers[i]; var pe = ((time * 0.0007 + s.off) % 1 + 1) % 1; s.img.setPosition(s.x + Math.sin(pe * 9 + i) * 8, s.y - pe * 70); s.img.setAlpha(Math.sin(pe * Math.PI) * (0.3 + 0.7 * n)).setScale(1.2); }
      // the false beam
      if (S.beam) {
        var ba = clamp(n * 0.95 + d * 0.35, 0, 1), th = beamPlan(time); S.beamA = th;
        var ca = Math.cos(th), sn = Math.sin(th), dx = (ca - sn) * 32, dy = (ca + sn) * 16, len = Math.hypot(dx, dy) * 8;
        S.beam.setPosition(S.lamp.x, S.lamp.y); S.beam.setRotation(Math.atan2(dy, dx)); S.beam.setDisplaySize(len, 70 + 30 * (dy > 0 ? 1 : 0));
        S.beam.setAlpha(ba * 0.85);
        if (S.flare) { S.flare.setPosition(S.lamp.x, S.lamp.y); S.flare.setDisplaySize(110, 110); S.flare.setAlpha(ba * 0.7); }
      }
      for (i = 0; i < S.puffs.length; i++) {
        s = S.puffs[i];
        var p = ((time * 0.00028 + s.off) % 1 + 1) % 1;
        s.img.setPosition(s.x + Math.sin(p * 5 + s.off * 9) * 5 + p * 16, s.y - p * 52);
        s.img.setScale((0.45 + p * 1.0) * s.big).setAlpha(Math.sin(p * Math.PI) * 0.4 * (1 - 0.35 * n));
      }
      for (i = 0; i < S.motes.length; i++) { s = S.motes[i]; s.img.x = s.bx + Math.sin(time * 0.0007 + s.ph) * s.amp; s.img.y = 20 + (((s.by - 20) + time * s.sp) % 700); }
    });
    if (GW.PirateRival && GW.PirateRival.update) safe('rival-update', function () { GW.PirateRival.update(time, delta); });
  };

  Pirate._debug = function () { return { objs: S.objs.length, zones: S.zones.length, lights: S.lights.length, glows: S.glows.length, ms: S.buildMs, active: S.active, ready: S.ready, wrecks: world.wrecks.length }; };
  Pirate._art = { bow: function () { IA = GW.IslandArt; return artBow(); }, mast: function () { IA = GW.IslandArt; return artMast(); }, stern: function () { IA = GW.IslandArt; return artStern(); },
    ribs: function () { IA = GW.IslandArt; return artRibs(); }, ship: function () { IA = GW.IslandArt; return artShip(); }, shipA: function () { IA = GW.IslandArt; return artShip(true); }, lies: function () { IA = GW.IslandArt; return artLies(); },
    cave: function () { IA = GW.IslandArt; return artCave(); }, palm: function (s) { IA = GW.IslandArt; return artPalm(s || 3, true); } };
})();
