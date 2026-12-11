/* Griffinwood Village - js/forest.js  (v26)  The Old Wood, the forest beyond Griffinwood Quay
 * A small map drawn far off in the same Phaser scene (world x offset +36000). Reached through the root arch in the Quay's eastern
 * tree line (js/northvillage.js) and left the same way. Built lazily on the first visit.
 * Plain browser script; attaches GW.Forest. Needs js/island-art.js at install time. All art is original, painted in code.
 *
 * API: install(scene, { getTime, isFound(id), onEgg(id), onSight(id), onInfo(info) }), update(time, delta),
 *      enter() (from the Quay) / leave() (back to the Quay) / active() / ready()
 * The hidden glade: after dark, wake the firefly lantern and tap the swarm where it gathers, three times. The roots part and the
 * glade stays open (localStorage 'griffinwood-forest-v1' = 'open'; "Reset Easter eggs" closes it).
 * v27: the sealed door at the back of the glade opens with a firefly key. After dark, tap the door: three fireflies slip out and settle at
 * the stream, the lantern and the pool. Tap them in the order the carvings show (wave, lamp, ring). The door slides aside (storage value
 * 'door') and leads on to the Sunken Garden (js/garden.js, GW.Garden). Forest.pass() goes in, Forest.resume() comes back.
 * v27.1: polish. Stonework drawn with the voxel caster like the Quay (js/wood-art.js, GW.WoodArt); a second clearing in the south with a
 * fallen log over the stream, a toadstool ring and a looping path; mixed trees (oak, beech, birch, pine) and undergrowth; creatures redrawn
 * with idle animations (the Hushling hops about, the Sentinel paces); night glows sit above the night grade; creatures talk for themselves.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Forest = (GW.Forest = GW.Forest || {});
  var COLS = 22, ROWS = 22, OX = 36000, OY = 0, KEY = 'griffinwood-forest-v1';
  var IA = null;
  var BOUNDS = { x: OX - 900, y: -320, w: 1800, h: 1090 };     // v27.1: no empty band below the wood
  var DEPTH = { ground: -1100, waterfx: -1050, decal: -880, shadow: -450, fx: 600000, shaft: 700000, glow: 900100, tag: 950015 };

  function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
  function depth(gx, gy) { return (gx + gy) * 10; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Forest]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }

  var L = {
    keyOrder: ['stream', 'lantern', 'pool'],               // v27: the carvings: a wave, a lamp, a ring
    arch: { gx: 2, gy: 17 },
    // winding dirt path (cell points): arch -> lantern -> stepping stones -> stone head
    path: [[2, 17], [5, 15.5], [7, 13], [8.5, 11.5], [11, 11.5], [14, 12], [16.5, 12.5]],
    pathUp: [[8.5, 11.5], [8, 9.5], [7.8, 7.8]],
    lantern: { gx: 8.6, gy: 12.6 },
    head: { gx: 17.5, gy: 11.5 },
    pillars: [[9.8, 15.2, 62, 0], [12, 7.5, 40, 1], [17.5, 16, 54, 0], [16, 5.5, 70, 1]],
    glade: { gx: 5, gy: 5, r: 3.4 },
    pool: { gx: 5.3, gy: 5.3 },
    door: { gx: 2.4, gy: 2.4 },
    gate: { gx: 7.6, gy: 7.6 },
    spots: [[13.2, 12], [17.2, 8.6], [8.2, 8.4]],          // where the fireflies gather, in order
    sentinel: { gx: 5.4, gy: 13 },
    hushling: { gx: 18.4, gy: 6.6 },
    snail: { a: [6.6, 16.4], b: [10.2, 16.9] },
    // v27.1: the southern clearing, and where the creatures wander
    path2: [[14, 12], [15.6, 14.4], [16.4, 16.8], [15.2, 19.4], [12, 19.6], [8.5, 18.6], [5, 17.4]],
    clearing: { gx: 16.6, gy: 17.2, r: 2.7 },
    ring: { gx: 17.8, gy: 16.3, r: 1.2 },
    logV: 19.55,
    stumps: [[19.2, 18.9], [11.4, 16.0], [7.4, 19.4]],
    rocks: [[19.6, 15.0, 1], [14.6, 16.9, 0], [10.2, 20.4, 1], [20.0, 12.6, 0], [3.6, 15.2, 0]],
    brambles: [[20.4, 17.6], [9.4, 13.6], [17.2, 20.6]],
    hushSpots: [[18.4, 6.6], [16.9, 8.5], [19.4, 9.3]],
    sentPace: [[5.4, 13], [6.9, 13.9]]
  };
  Forest.layout = L;
  function streamU(v) { return 13.4 + 1.3 * Math.sin(v / 3.1); }

  var S = { active: false, ready: false, opts: {}, night: 0, dusk: 0, t: 0.3 };
  Forest.active = function () { return !!S.active; };
  Forest.ready = function () { return !!S.ready; };

  function openSaved() { try { var v = localStorage.getItem(KEY); return v === 'open' || v === 'door'; } catch (e) { return false; } }
  function doorSaved() { try { return localStorage.getItem(KEY) === 'door'; } catch (e) { return false; } }
  function saveOpen() { try { if (localStorage.getItem(KEY) !== 'door') localStorage.setItem(KEY, 'open'); } catch (e) { /* private mode */ } }
  function saveDoor() { try { localStorage.setItem(KEY, 'door'); } catch (e) { /* private mode */ } }
  Forest.clear = function () { try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ } S.open = false; S.doorOpen = false; };
  Forest.isOpen = function () { return !!S.open; };
  Forest.doorOpen = function () { return !!S.doorOpen; };

  // ---------- drawing helpers ----------
  function reg(o) { S.objs.push(o); return o; }
  function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function tex(key, canvas) {
    var sc = S.scene;
    if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, canvas); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
    return key;
  }
  var ART = {};
  function art(name, make) { return ART[name] || (ART[name] = make()); }
  function put(key, P, gx, gy, d) {
    var p = iso(gx, gy);
    return reg(S.scene.add.image(p.x, p.y, tex('fo-' + key, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(d == null ? depth(gx, gy) + 1 : d));
  }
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
    var key = radial('fo-glow-' + rgb.replace(/,/g, '-'), 64, [[0, 'rgba(' + rgb + ',0.9)'], [0.45, 'rgba(' + rgb + ',0.35)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(d == null ? DEPTH.glow : d));
  }
  function shadow(gx, gy, w, h) {
    var key = radial('fo-shadow', 96, [[0, 'rgba(10,24,24,0.6)'], [0.6, 'rgba(10,24,24,0.3)'], [1, 'rgba(10,24,24,0)']]);
    var p = iso(gx, gy); return reg(S.scene.add.image(p.x, p.y, key).setDisplaySize(w, h || w * 0.45).setDepth(DEPTH.shadow));
  }
  function ell(g, cx, cy, rx, ry, c) {
    for (var y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
      var k = 1 - (y * y) / (ry * ry); if (k < 0) continue;
      var w = Math.round(rx * Math.sqrt(k)); IA.R(g, Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1, c);
    }
  }
  var LEAF = [0x14382c, 0x1e5036, 0x2c6c3e, 0x438a46, 0x66a852];

  // a very old tree: thick buttressed trunk and a layered canopy
  function artTree(seed) {
    var o = IA.cnv(74, 118), g = o.g, r = IA.rng(seed), i, y;
    for (y = 52; y < 112; y++) {
      var k = (y - 52) / 60, w = Math.round(7 + k * k * 9);
      IA.R(g, 37 - w, y, w * 2, 1, 0x4a3226); IA.R(g, 37 - w, y, Math.round(w * 0.7), 1, 0x6a4a32);
      if (y % 5 === 0) IA.R(g, 37 - w + 3, y, 3, 1, 0x8a6440);
    }
    for (i = 0; i < 14; i++) IA.R(g, 28 + (r() * 18 | 0), 60 + (r() * 44 | 0), 1, 4 + (r() * 8 | 0), 0x38241c);
    IA.R(g, 20, 108, 12, 4, 0x4a3226); IA.R(g, 42, 109, 13, 3, 0x4a3226); IA.R(g, 30, 111, 12, 4, 0x38241c);
    ell(g, 37, 84 + (r() * 8 | 0), 3, 4, 0x24160f);
    var blobs = [[37, 40, 33, 22], [20, 48, 18, 14], [55, 49, 18, 14], [37, 24, 26, 18], [25, 28, 17, 13], [51, 30, 17, 13], [37, 13, 16, 11]];
    blobs.forEach(function (b, j) {
      ell(g, b[0], b[1] + 3, b[2], b[3], LEAF[0]); ell(g, b[0], b[1], b[2] - 1, b[3] - 1, LEAF[1 + (j % 2)]);
      ell(g, b[0] - b[2] * 0.22, b[1] - b[3] * 0.28, b[2] * 0.6, b[3] * 0.55, LEAF[2 + (j % 2)]);
    });
    for (i = 0; i < 230; i++) {
      var b2 = blobs[(r() * blobs.length) | 0], a = r() * 6.283, d = Math.sqrt(r()) * 0.92;
      var x2 = b2[0] + Math.cos(a) * b2[2] * d, y2 = b2[1] + Math.sin(a) * b2[3] * d;
      IA.R(g, x2, y2, 2, 1, Math.sin(a) < -0.2 ? LEAF[4] : Math.sin(a) > 0.4 ? LEAF[0] : LEAF[3]);
    }
    IA.outlinePx(o, 0x102420);
    return { c: o.c, ax: 37, ay: 112 };
  }
  Forest.treeArt = function (seed) { IA = IA || GW.IslandArt; return artTree(seed); };
  function artPillar(h, broken) {
    var o = IA.cnv(22, h + 12), g = o.g, y;
    IA.R(g, 5, 6, 12, h, 0x8d92a0); IA.R(g, 5, 6, 4, h, 0xb4b8c4); IA.R(g, 14, 6, 3, h, 0x666a7a);
    for (y = 12; y < h; y += 11) IA.R(g, 5, y, 12, 1, 0x565a6a);
    if (broken) { IA.R(g, 5, 6, 4, 5, 0); o.g.clearRect(5, 6, 4, 6); o.g.clearRect(9, 6, 3, 3); }
    else { IA.R(g, 3, 3, 16, 5, 0xa4a9b6); IA.R(g, 3, 3, 16, 1, 0xd0d4de); }
    IA.R(g, 2, h + 3, 18, 6, 0x7a7f8e); IA.R(g, 2, h + 3, 18, 1, 0xb4b8c4);
    for (y = 0; y < 9; y++) IA.R(g, 4 + ((y * 5) % 11), h - 10 + ((y * 3) % 12), 3, 2, y % 2 ? 0x4f8a48 : 0x6aa856);
    IA.R(g, 9, h * 0.35, 4, 1, 0x4a4e5e); IA.R(g, 10, h * 0.35 + 2, 2, 3, 0x4a4e5e);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 11, ay: h + 7 };
  }
  function artHead() {
    var o = IA.cnv(64, 48), g = o.g;
    ell(g, 32, 28, 27, 18, 0x7c8292); ell(g, 29, 25, 22, 14, 0x969cac); ell(g, 25, 21, 13, 8, 0xaeb4c2);
    IA.R(g, 16, 24, 12, 2, 0x4a5062); IA.R(g, 36, 25, 12, 2, 0x4a5062); IA.R(g, 18, 22, 9, 1, 0xc4c9d4); IA.R(g, 37, 23, 9, 1, 0xc4c9d4);
    IA.R(g, 29, 25, 6, 11, 0xa6acba); IA.R(g, 29, 35, 8, 2, 0x5c6274); IA.R(g, 24, 40, 16, 2, 0x4a5062);
    ell(g, 24, 11, 17, 7, 0x3f7a42); ell(g, 38, 12, 15, 6, 0x4f8a48); ell(g, 22, 9, 10, 4, 0x6aa856);
    IA.R(g, 8, 14, 3, 10, 0x4f8a48); IA.R(g, 52, 18, 3, 12, 0x3f7a42); IA.R(g, 20, 7, 2, 2, 0xf6adc8); IA.R(g, 36, 9, 2, 2, 0xfff0b0);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 32, ay: 43 };
  }
  function artArch() {
    var o = IA.cnv(70, 74), g = o.g, i, r = IA.rng(7);
    ell(g, 35, 46, 17, 24, 0x0e1c1a); IA.R(g, 18, 46, 35, 24, 0x0e1c1a);
    for (i = 0; i <= 60; i++) {
      var a = Math.PI + (i / 60) * Math.PI, x = 35 + Math.cos(a) * 22, y = 44 + Math.sin(a) * 28;
      ell(g, x, y, 6, 5, i % 7 < 3 ? 0x5a3e2a : 0x4a3226);
    }
    for (i = 44; i < 70; i += 2) { ell(g, 13 - (i - 44) * 0.2, i, 6, 3, 0x4a3226); ell(g, 57 + (i - 44) * 0.2, i, 6, 3, 0x38241c); }
    for (i = 0; i < 60; i++) { var a2 = Math.PI + r() * Math.PI; IA.R(g, 35 + Math.cos(a2) * (22 + r() * 6), 44 + Math.sin(a2) * (28 + r() * 5), 3, 2, r() < 0.5 ? 0x4f8a48 : 0x6aa856); }
    IA.outlinePx(o, 0x102420);
    return { c: o.c, ax: 35, ay: 66 };
  }
  Forest.archArt = function () { IA = IA || GW.IslandArt; return artArch(); };
  // v27: shared pixel-art pieces for the Sunken Garden (js/garden.js)
  Forest.kit = function () { IA = IA || GW.IslandArt; return { ell: ell, LEAF: LEAF, tree: artTree, pillar: artPillar, stone: artStone, shaft: artShaft, head: artHead }; };
  function WA() { return GW.WoodArt; }
  function artStone(i) {
    var o = IA.cnv(14, 22), g = o.g, h = 13 + (i % 3) * 3;
    IA.R(g, 3, 20 - h, 8, h, 0x7c8292); IA.R(g, 4, 19 - h, 6, 1, 0x969cac); IA.R(g, 3, 20 - h, 3, h, 0xaeb4c2);
    IA.R(g, 6, 23 - h, 2, 6, 0x4a5062); IA.R(g, 5, 25 - h, 4, 1, 0x4a5062); IA.R(g, 2, 18, 4, 2, 0x4f8a48);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 7, ay: 20 };
  }
  function artPool() {
    var o = IA.cnv(66, 36), g = o.g;
    ell(g, 33, 18, 30, 15, 0x6e7484); ell(g, 33, 17, 28, 13, 0x1e4170); ell(g, 33, 18, 23, 10, 0x316898); ell(g, 27, 15, 9, 3, 0x5a9fc6);
    IA.R(g, 38, 20, 8, 1, 0x8cc6dd); IA.R(g, 20, 22, 5, 1, 0x8cc6dd);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 33, ay: 18 };
  }
  function artShaft() {
    var c = document.createElement('canvas'); c.width = 64; c.height = 256;
    var g = c.getContext('2d'), x, y;
    for (x = 0; x < 64; x += 2) for (y = 0; y < 256; y += 2) {
      var a = Math.sin(x / 63 * Math.PI) * Math.sin(y / 255 * Math.PI) * 0.5;
      g.fillStyle = 'rgba(214,255,190,' + a.toFixed(3) + ')'; g.fillRect(x, y, 2, 2);
    }
    return c;
  }

  // ---------- ground ----------
  function segDist(u, v, pts) {
    var best = 99;
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      var d = Math.hypot(u - a[0] - dx * k, v - a[1] - dy * k); if (d < best) best = d;
    }
    return best;
  }
  var GROUND = null;
  function paintGround() {
    if (GROUND) return GROUND;
    var W = BOUNDS.w / 2, H = BOUNDS.h / 2, o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data, mat = new Uint8Array(W * H);
    var X0 = (BOUNDS.x - OX) / 2, Y0 = (BOUNDS.y - OY) / 2, px, py, col, m;
    var G = [0x17402c, 0x205234, 0x2b663a, 0x3a7c3e, 0x549446];
    for (py = 0; py < H; py++) for (px = 0; px < W; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, hp = IA.h2(px, py);
      var sd = Math.abs(u - streamU(v)), pd = Math.min(segDist(u, v, L.path), segDist(u, v, L.pathUp), segDist(u, v, L.path2) + 0.12);
      var gd = Math.hypot(u - L.glade.gx, v - L.glade.gy), cd = Math.hypot(u - L.clearing.gx, v - L.clearing.gy);
      if (sd < 0.85) {
        col = [0x1c4a5e, 0x245e72, 0x2e7284, 0x3c8a96][clamp(Math.floor(IA.fbm(u * 1.5, v * 0.7) * 5), 0, 3)];
        if (sd > 0.68) col = 0x86c4c0; m = 3;
      } else if (sd < 1.05) { col = hp < 0.5 ? 0x4a4a40 : 0x5c5a4c; m = 2; }
      else if (pd < 0.6 + (IA.fbm(u * 3, v * 3) - 0.5) * 0.5) { col = hp < 0.12 ? 0x6a5236 : hp > 0.9 ? 0xa88a5c : IA.fbm(u * 2, v * 2) > 0.5 ? 0x8a6e48 : 0x7c6240; m = 2; }
      else {
        var gi = 1.6 + (IA.fbm(u * 0.55 + 4, v * 0.55 + 8) - 0.5) * 4.2 + (hp < 0.1 ? 1 : hp < 0.2 ? -1 : 0);
        if (gd < L.glade.r) gi += 1.4;
        if (cd < L.clearing.r) gi += 1.0 * (1 - cd / L.clearing.r) + 0.4;
        var de = Math.min(u, v, COLS - u, ROWS - v); if (de < 2) gi -= (2 - de) * 0.9;            // the wood closes in at the edges
        col = G[clamp(Math.round(gi), 0, 4)];
        var lit = IA.fbm(u * 1.1 + 20, v * 1.1 + 3), lh = IA.h2(px >> 1, (py >> 1) + 7);
        if (lit > 0.7 && lh < 0.35) col = [0x6a5a2a, 0x7a5a30, 0x5a4a26][(lh * 8.5) | 0];            // drifts of old leaves
        var f = IA.h2(px >> 1, py >> 1);
        if (f < 0.006) col = [0xfff0b0, 0xb694ee, 0xf6adc8, 0xe8f0ff][(hp * 4) | 0];
        else if (f > 0.985) col = hp < 0.5 ? 0x8a6a34 : 0x6a5a2a;
        if (gd < L.glade.r && f < 0.03) col = hp < 0.5 ? 0xbfffe8 : 0xfff0b0;
        if (cd < L.clearing.r && f < 0.025) col = [0xfff0b0, 0xf6adc8, 0xffffff, 0xb694ee][(hp * 4) | 0];
        m = 0;
      }
      var k = (py * W + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255; mat[py * W + px] = m;
    }
    o.g.putImageData(id, 0, 0);
    GROUND = { c: o.c, mat: mat, w: W, h: H };
    return GROUND;
  }

  // ---------- zones, tooltips ----------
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
  Forest._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; runZone(z); return z.id; };
  Forest._zones = function () { return S.zones; };

  function egg(id) { safe('egg', function () { if (S.opts.onEgg) S.opts.onEgg(id); if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); }); }
  function sight(id) { safe('sight', function () { if (S.opts.onSight) S.opts.onSight(id); }); }

  // ---------- the fireflies and the glade ----------
  function swarmHome() { var p = iso(L.lantern.gx, L.lantern.gy); return { x: p.x, y: p.y - 54 }; }
  function spotAt(i) { var p = iso(L.spots[i][0], L.spots[i][1]); return { x: p.x, y: p.y - 30 }; }
  function sendSwarm(to) { var F = S.swarm; F.from = { x: F.x, y: F.y }; F.to = to; F.t = 0; }
  function tapLantern(z) {
    if (S.open) return zsay(z, 'The fireflies are home and rather pleased with themselves. The way to the glade stays open.');
    if (S.night <= 0.5) return zsay(z, 'A glass lantern full of sleeping fireflies. A tiny card reads: "DO NOT DISTURB UNTIL DARK."');
    if (S.stage >= 0) return zsay(z, 'The lantern is empty. Look for the little swarm among the trees.');
    S.stage = 0; var h = swarmHome(); S.swarm.x = h.x; S.swarm.y = h.y; sendSwarm(spotAt(0));
    zsay(z, 'The lantern flickers. The fireflies stream out and drift away. Follow them!');
  }
  function tapSwarm() {
    var F = S.swarm;
    if (S.stage < 0 || F.t < 1) return;
    S.stage++;
    if (S.stage < 3) { say(F.x, F.y - 18, S.stage === 1 ? 'They swirl around your finger and set off again.' : 'One more! They are heading for the tangle of roots.'); sendSwarm(spotAt(S.stage)); }
    else openGlade(false);
  }
  function openGlade(quiet) {
    S.open = true; S.stage = -1; saveOpen();
    S.opening = quiet ? 1 : 0.001;
    if (!quiet) { var p = iso(L.gate.gx, L.gate.gy); say(p.x, p.y - 60, 'The roots creak, yawn, and part. Something has been waiting in here for a very long time.'); safe('sfx', function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); }); }
    gladeZones();
  }
  function gladeZones() { S.zones.forEach(function (z) { if (z.glade) z.off = !S.open; if (z.id === 'roots' || z.id === 'cover') z.off = S.open; }); }
  // ---------- v27: the firefly key ----------
  function doorPos() { var p = iso(L.door.gx, L.door.gy); return { x: p.x, y: p.y - 44 }; }
  function socketPos(i) { var p = iso(L.door.gx, L.door.gy), q = S.sockets ? S.sockets[i] : { x: (i - 1) * 13, y: (i - 1) * 7 - 110 }; return { x: p.x + q.x, y: p.y + q.y }; }
  function keyTarget(id) {
    var p;
    if (id === 'stream') { p = iso(streamU(6.5), 6.5); return { x: p.x, y: p.y - 34 }; }
    if (id === 'lantern') { return swarmHome(); }
    p = iso(L.pool.gx + 1.6, L.pool.gy + 1.6); return { x: p.x, y: p.y - 26 };
  }
  function doorTap(z) {
    if (S.doorOpen) { if (!Forest.pass()) zsay(z, 'The way on is open, but the air beyond is still settling. Try again in a moment.'); return; }
    if (S.night <= 0.5) return zsay(z, 'Carvings cover the stone: a wave, a lamp, a ring. By day they are only carvings. They look as though they would glow in the dark.');
    if (S.key.on) return zsay(z, 'Three lights are waiting out there. Tap them in the carvings\' order: the wave, the lamp, the ring.');
    startKey(); zsay(z, 'The carvings glow: a wave, a lamp, a ring. Three fireflies slip out of the cracks and drift away. Follow them, in that order.');
  }
  function launchBit(b, i) { var d = doorPos(); b.x = d.x; b.y = d.y; b.from = { x: d.x, y: d.y }; b.to = keyTarget(b.id); b.t = 0; b.done = false; b.home = false; }
  function startKey() { var K = S.key; K.on = true; K.step = 0; K.wait = 0; K.bits.forEach(launchBit); }
  function stopKey() { var K = S.key; K.on = false; K.step = 0; K.wait = 0; K.bits.forEach(function (b) { b.done = false; }); }
  function keyTap(id) {
    var K = S.key, b = K.bits.filter(function (q) { return q.id === id; })[0];
    if (!K.on || !b || b.t < 1 || b.done || K.wait !== 0 || K.step >= 3) return;
    if (L.keyOrder[K.step] === id) {
      b.done = true; b.from = { x: b.x, y: b.y }; b.to = socketPos(K.step); b.t = 0; K.step++;
      safe('sfx', function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); });
      if (K.step >= 3) K.wait = -1; else say(b.x, b.y - 22, K.step === 1 ? 'It settles into the first socket with a tiny click. Two to go.' : 'Second socket, lit. One more.');
    } else {
      say(b.x, b.y - 22, 'The fireflies giggle and flicker back to the door. Wave, then lamp, then ring: try that order.');
      K.wait = 1700; K.bits.forEach(function (q) { q.from = { x: q.x, y: q.y }; q.to = doorPos(); q.t = 0; q.done = false; });
    }
  }
  function openDoor(quiet) {
    S.doorOpen = true; S.key.on = false; saveDoor();
    S.doorImg.setTexture('fo-doorOpen'); S.doorZone.label = 'Open door · into the Sunken Garden';
    if (S.doorRunes && S.scene.textures.exists('fo-doorOpen-glow')) S.doorRunes.setTexture('fo-doorOpen-glow');
    if (!quiet) { var p = doorPos(); say(p.x, p.y - 50, 'The roots lift, the carvings blaze, and the great door slides aside. Beyond it: green light, and the smell of rain on old stone.'); }
  }
  Forest.pass = function () {
    if (!S.ready || !S.active || S.moving || !S.doorOpen || !GW.Garden || !GW.Garden.ready || !GW.Garden.ready()) return false;
    transition(function () {
      S.active = false; setHover(null);
      if (S.tip) { safe('tip', function () { S.tip.destroy(); }); S.tip = null; }
      setVisibleAll(false); moveGrade(false); amb(null);
      safe('garden', function () { GW.Garden.enter({ fade: false }); });
    });
    return true;
  };
  Forest.resume = function () {                                            // back from the garden, through the open door
    if (!S.ready || S.active) return false;
    var cam = S.scene.cameras.main, a = iso(L.door.gx + 2.6, L.door.gy + 2.6);
    S.active = true; setVisibleAll(true); dayState(); moveGrade(true);
    cam.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.w, BOUNDS.h); cam.centerOn(a.x, a.y - 20);
    S.stage = -1; applySeason(); applyGlade(); amb('forest');
    return true;
  };
  function applyGlade() {
    var k = S.open ? clamp(S.opening, 0, 1) : 0;
    S.cover.setAlpha(1 - k).setVisible(S.active && k < 1);
    S.roots.forEach(function (r, i) { r.img.x = r.x + (i ? 1 : -1) * k * 70; r.img.setAlpha(1 - k * 0.85); });
  }

  // ---------- build ----------
  function buildGround() {
    var G = paintGround(), sc = S.scene, r = IA.rng(12), i, k;
    reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('fo-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    S.glints = [];
    for (k = 0; k < 2; k++) {
      var o = IA.cnv(G.w, G.h);
      for (i = 0; i < 2600; i++) { var x = (r() * G.w) | 0, y = (r() * G.h) | 0; if (G.mat[y * G.w + x] === 3) IA.R(o.g, x, y, 2 + (r() * 3 | 0), 1, 0xd8fff4, 0.8); }
      S.glints.push(reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('fo-glint-' + k, o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + k)));
    }
    var w = IA.cnv(G.w, G.h), id = w.g.createImageData(G.w, G.h), d = id.data;
    for (var yy = 0; yy < G.h; yy++) for (var xx = 0; xx < G.w; xx++) {
      var m = G.mat[yy * G.w + xx]; if (m === 3) continue;
      var h = IA.h2(xx * 3, yy * 5); if (h > (m === 2 ? 0.5 : 0.82)) continue;
      var q = (yy * G.w + xx) * 4; d[q] = 232; d[q + 1] = 240; d[q + 2] = 252; d[q + 3] = 225;
    }
    w.g.putImageData(id, 0, 0);
    S.snow.push(reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('fo-snow', w.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground + 1)));
  }
  // the old trees crowd every edge; a few stand inside, never in front of something you need to tap
  function treeSpots() {
    var out = [], r = IA.rng(404), x, y;
    for (y = -9; y <= ROWS + 8; y += 2) for (x = -9; x <= COLS + 8; x += 2) {
      var gx = x + (r() - 0.5) * 1.3, gy = y + (r() - 0.5) * 1.3;
      var inside = gx > 0.8 && gx < COLS - 1.5 && gy > 0.8 && gy < ROWS - 1.5;
      if (inside) continue;
      var p = iso(gx, gy);
      if (hidesPlayfield(p)) continue;                                        // never in front of anything you can walk up to or tap
      if (p.x < BOUNDS.x - 60 || p.x > BOUNDS.x + BOUNDS.w + 60 || p.y < BOUNDS.y - 20 || p.y > BOUNDS.y + BOUNDS.h + 220) continue;
      out.push([gx, gy]);
    }
    return out.concat([[2.2, 10.6], [10.6, 2.4], [13, 3.4], [3.2, 12.4], [1.4, 7.6], [15.8, 1.6], [21.2, 4.6]]);
  }
  function hidesPlayfield(p) {
    for (var u = 0.5; u <= COLS - 0.5; u += 1) for (var v = 0.5; v <= ROWS - 0.5; v += 1) {
      var c = iso(u, v);
      if (Math.abs(c.x - p.x) < 84 && c.y < p.y + 6 && c.y > p.y - 232) return true;
    }
    return false;
  }
  var KINDS = ['oak', 'oak', 'beech', 'birch', 'pine', 'oak', 'beech', 'pine'];
  function treeArt(r) {
    var kind = KINDS[(r() * KINDS.length) | 0], v = (r() * 2) | 0, small = r() < 0.35, key = 'tree-' + kind + v + (small ? 's' : '');
    return { key: key, P: art(key, function () { return WA().tree(kind, 11 + v * 7 + kind.length, small ? 0.82 : 1); }), kind: kind };
  }
  function under(key, make, gx, gy, flip) { var im = put(key, art(key, make), gx, gy); if (flip) im.setFlipX(true); S.leafy.push(im); return im; }
  function underAt(r, gx, gy, lowOnly) {
    var k = r(), W = WA(), n = (r() * 3) | 0;
    if (k < 0.36) return under('fern' + n, function () { return W.fern(n + 1); }, gx, gy, r() < 0.5);
    if (k < 0.56 && !lowOnly) return under('bush' + n, function () { return W.bush(n + 1, n === 2); }, gx, gy, r() < 0.5);
    if (k < 0.74) return under('flow' + n, function () { return W.flowers(n + 2); }, gx, gy, r() < 0.5);
    if (k < 0.8) return under('toad' + (n % 2), function () { return W.toadstools(n % 2 + 2); }, gx, gy, r() < 0.5);
    if (k < 0.86) return under('fern' + n, function () { return W.fern(n + 1); }, gx, gy, r() < 0.5);
    if (k < 0.94 && !lowOnly) return under('bram' + (n % 2), function () { return W.bramble(n % 2 + 1); }, gx, gy, r() < 0.5);
    return under('rock' + (n % 2), function () { return W.rock(n + 3, false); }, gx, gy, r() < 0.5);
  }
  function buildTrees() {
    var r = IA.rng(77);
    // low growth along the near edges, where a tall tree would hide things
    for (var e = 0; e < 190; e++) {
      var side = e % 2, along = r() * 27 - 2.5, off = 21.3 + r() * 5.2, ex = side ? off : along, ey = side ? along : off;
      underAt(r, ex, ey, false);
    }
    for (e = 0; e < 40; e++) underAt(r, 19.5 + r() * 6, 19.5 + r() * 6, false);       // the near corner, below the clearing
    treeSpots().forEach(function (t) {
      var T = treeArt(r), im = put(T.key, T.P, t[0], t[1]);
      if (r() < 0.5) im.setFlipX(true);
      S.leafy.push(im);
      shadow(t[0] + 0.5, t[1] + 0.2, T.kind === 'pine' ? 110 : 150, T.kind === 'pine' ? 44 : 60);
    });
  }
  // a scatter of undergrowth inside the wood, kept clear of paths, water and anything you can tap
  function buildUnder() {
    var r = IA.rng(515), placed = 0, tries = 0;
    while (placed < 34 && tries < 900) {
      tries++;
      var gx = 0.8 + r() * (COLS - 1.6), gy = 0.8 + r() * (ROWS - 1.6);
      if (Math.abs(gx - streamU(gy)) < 1.45) continue;
      if (Math.min(segDist(gx, gy, L.path), segDist(gx, gy, L.pathUp), segDist(gx, gy, L.path2)) < 0.85) continue;
      if (Math.hypot(gx - L.glade.gx, gy - L.glade.gy) < L.glade.r + 0.8) continue;
      if (Math.hypot(gx - L.ring.gx, gy - L.ring.gy) < L.ring.r + 0.7) continue;
      if (segDist(gx, gy, [L.snail.a, L.snail.b]) < 0.9 || segDist(gx, gy, L.sentPace) < 0.9 || segDist(gx, gy, L.hushSpots.concat([L.hushSpots[0]])) < 0.9) continue;
      var p = iso(gx, gy), hit = false;
      for (var i = 0; i < S.zones.length && !hit; i++) { var z = S.zones[i]; if (z.id === 'cover' || z.id === 'stream' || z.id === 'stream-2') continue; if (p.x > z.x0 - 30 && p.x < z.x1 + 30 && p.y > z.y0 - 10 && p.y < z.y1 + 40) hit = true; }
      if (hit) continue;
      if (r() < 0.55) under('fern' + (placed % 3), function () { return WA().fern(placed % 3 + 1); }, gx, gy, r() < 0.5); else underAt(r, gx, gy, true);
      placed++;
    }
  }
  function buildThings() {
    var sc = S.scene, i, p, W = WA();
    var PL = [['Old pillar', ['A broken pillar. Whatever it held up is long gone. It has not been told.', 'Carved letters, worn soft: "...AND PLEASE WIPE YOUR FEET."', 'Moss has climbed halfway up. It is resting before the second half.']],
      ['Old pillar', ['A pillar with a bird\'s nest on top. The bird considers it a penthouse.', 'Someone has carved "K + T" into it, very small, a very long time ago.']],
      ['Old pillar', ['It leans a little. It has been leaning a little for three hundred years.', 'Knock on it and it knocks back. Probably a woodpecker. Probably.']],
      ['Old pillar', ['The tallest pillar left. It still holds up a small piece of sky, if you squint.', 'Ivy has written something round its middle. Ivy has terrible handwriting.']]];
    L.pillars.forEach(function (q, j) { var hgt = Math.round(q[2] * 0.72), P = art('pillar' + j, function () { return W.pillar(hgt, !!q[3], 3 + j * 5); }); put('pillar' + j, P, q[0], q[1]); shadow(q[0] + 0.2, q[1], 60, 24);
      var a = iso(q[0], q[1]); zone('pillar-' + j, a.x, a.y - hgt, 40, hgt * 2, { label: PL[j % 4][0], pri: 2, lines: PL[j % 4][1] }); });
    // stepping stones over the stream
    var st = art('step', function () { var o = IA.cnv(26, 15); WA().orb(o.g, 13, 8, 11, 5, [0x4a4e5e, 0x6e7484, 0x969cac, 0xb4b8c4]); IA.R(o.g, 6, 5, 4, 1, 0x4f8a48); IA.outlinePx(o, 0x1e1a2c); return { c: o.c, ax: 13, ay: 8 }; });
    for (i = -1; i <= 1; i++) put('step', st, streamU(12) + i * 0.75, 11.9 + i * 0.12, DEPTH.decal);
    // the arch back to the Quay
    var A = art('arch', W.trailGate); put('arch', A, L.arch.gx, L.arch.gy); shadow(L.arch.gx + 0.2, L.arch.gy, 110, 40);   // v27.1: the same trail gateway as on the Quay side
    p = iso(L.arch.gx, L.arch.gy);
    S.archLamp = glow(p.x + A.lamp.x * 2, p.y + A.lamp.y * 2, 60, 60, '255,210,130', DEPTH.glow - 20);
    S.archPool = pool(p.x, p.y + 6, 150, 64, '255,200,120');
    zone('arch', p.x, p.y - 46, 110, 112, { label: 'Woodland trail · back to the Quay', pri: 5, act: function () { Forest.leave(); } });
    // lantern
    var Ln = art('lantern', W.lantern); put('lantern', Ln, L.lantern.gx, L.lantern.gy); p = iso(L.lantern.gx, L.lantern.gy);
    S.lanternGlow = glow(p.x, p.y - 74, 96, 96, '160,255,200');
    S.lanternPool = pool(p.x, p.y + 4, 150, 64, '150,255,200');
    zone('lantern', p.x, p.y - 44, 40, 88, { label: 'Firefly lantern', pri: 5, act: tapLantern });
    // the fallen stone head
    var H = art('head', artHead); put('head', H, L.head.gx, L.head.gy); shadow(L.head.gx + 0.3, L.head.gy, 150, 60); p = iso(L.head.gx, L.head.gy);
    zone('head', p.x, p.y - 52, 100, 64, { label: 'Fallen stone head', pri: 2, lines: ['A great stone head, wearing the forest as a hat. It looks like it is trying to remember a name.', '"Mmm," says the head, very slowly. That is the whole sentence. It took all morning.', 'The mouth is set in a patient line. It has been waiting to be asked something.'] });
    zone('nose', p.x, p.y - 28, 22, 28, { label: 'Stony nose', pri: 5, act: function (z) { zsay(z, 'You boop the stone nose. The whole head sighs, "Four hundred years, and THAT is the first thing you do?"'); egg('forest-stone-nose'); } });
    // the roots across the way, and the thicket over the glade
    p = iso(L.gate.gx, L.gate.gy);
    S.roots = [-1, 1].map(function (s2) { var Rt = art('roots' + s2, function () { return W.roots(s2); }), im = put('roots' + s2, Rt, L.gate.gx, L.gate.gy, depth(L.gate.gx, L.gate.gy) + 6); return { img: im, x: im.x }; });
    zone('roots', p.x, p.y - 40, 200, 90, { label: 'Tangled roots', pri: 3, lines: ['A wall of roots, knotted tight. Something glimmers on the other side.', 'You tug a root. The root tugs back.', 'The roots creak, as if they are waiting for a light to say the word.'] });
    var C = art('cover', W.thicket), gp = iso(L.glade.gx, L.glade.gy);
    S.cover = reg(sc.add.image(gp.x, gp.y, tex('fo-cover', C.c)).setOrigin(C.ax / C.c.width, C.ay / C.c.height).setScale(2).setDepth(depth(L.gate.gx, L.gate.gy) + 4));
    zone('cover', gp.x, gp.y - 40, 260, 170, { pri: 2, lines: ['The leaves here grow so thick you cannot see in. Somewhere inside, water drips.', 'A briar catches your sleeve and lets go, as if it was only checking who you were.'] });
    // inside the glade: the sealed door (voxel stonework, its carvings glow after dark)
    var D = art('door', function () { return W.door(false); }), dp = iso(L.door.gx, L.door.gy); S.doorImg = put('door', D, L.door.gx, L.door.gy);
    var D2 = art('doorOpen', function () { return W.door(true); }); tex('fo-doorOpen', D2.c);
    S.sockets = D.sockets;
    if (D.glow) { tex('fo-door-glow', D.glow); if (D2.glow) tex('fo-doorOpen-glow', D2.glow);
      S.doorRunes = reg(sc.add.image(dp.x, dp.y, 'fo-door-glow').setOrigin(D.ax / D.c.width, D.ay / D.c.height).setScale(2).setBlendMode(BM('ADD')).setDepth(DEPTH.glow - 40)); }
    S.doorGlow = glow(dp.x, dp.y - 52, 90, 90, '127,224,192', DEPTH.glow - 30);
    S.doorPool = pool(dp.x + 20, dp.y + 14, 160, 70, '127,224,192');
    S.doorZone = zone('door', dp.x, dp.y - 60, 120, 132, { label: 'Sealed stone door', pri: 4, act: doorTap }); S.doorZone.glade = true;
    var Pl = art('pool', artPool); put('pool', Pl, L.pool.gx, L.pool.gy, DEPTH.decal + 3); p = iso(L.pool.gx, L.pool.gy);
    zone('pool', p.x, p.y, 120, 60, { label: 'Still pool', pri: 5, act: function (z) { zsay(z, S.night > 0.5 ? 'In the still water: the castle, the Quay, every lit window... and one extra light, deep under the roots.' : 'The pool shows the sky, the leaves, and you. You, it says, have leaf in your hair.'); egg('forest-glade-pool'); } }).glade = true;
    S.runes = [];
    for (i = 0; i < 8; i++) {
      var a2 = i / 8 * 6.283 + 0.4, gx = L.pool.gx + Math.cos(a2) * 2.3, gy = L.pool.gy + Math.sin(a2) * 2.3, k = i % 4;
      var Sn = art('stone' + k, function () { return IA.stone({ seed: 5 + k * 3, h: 15 + (k % 3) * 4, w: 0.15, d: 0.11, rune: k % 2 === 0, glyph: k * 3, broken: k === 3 ? 1 : 0 }); });
      var sim = put('stone' + k, Sn, gx, gy);
      if (Sn.glow) { tex('fo-stone' + k + '-glow', Sn.glow); S.runes.push(reg(sc.add.image(sim.x, sim.y, 'fo-stone' + k + '-glow').setOrigin(Sn.ax / Sn.c.width, Sn.ay / Sn.c.height).setScale(2).setBlendMode(BM('ADD')).setDepth(DEPTH.glow - 40))); }
    }
    // the southern clearing: a fallen log over the stream, a toadstool ring, stumps, rocks and brambles
    var lv = L.logV, Lg = art('log', function () { return W.log(2.6); }); p = iso(streamU(lv), lv); put('log', Lg, streamU(lv), lv); shadow(streamU(lv), lv + 0.25, 150, 40);
    zone('log', p.x, p.y - 12, 120, 44, { label: 'Fallen log', pri: 3, lines: ['A fallen log, doing its best as a bridge. It is very proud of this job.', 'Moss on top, mushrooms underneath, and a beetle walking across with somewhere to be.', 'Carved in the bark: "BRIDGE (UNOFFICIAL)."'] });
    for (i = 0; i < 9; i++) {
      var a3 = i / 9 * 6.283, rx = L.ring.gx + Math.cos(a3) * L.ring.r, ry = L.ring.gy + Math.sin(a3) * L.ring.r, n = i % 2;
      put('ring' + n, art('ring' + n, function () { return W.toadstools(n ? 4 : 2); }), rx, ry);
    }
    p = iso(L.ring.gx, L.ring.gy);
    S.ringGlow = glow(p.x, p.y - 6, 120, 60, '200,170,255', DEPTH.glow - 60);
    zone('ring', p.x, p.y - 8, 110, 56, { label: 'Toadstool ring', pri: 3, lines: ['A perfect ring of toadstools. Step inside and you hear, very faintly, a tiny brass band tuning up.', 'Nobody planted this ring. It planted itself, in a circle, on purpose.', 'At night the grass inside glows softly. Something small has a dance floor here.'] });
    L.stumps.forEach(function (q, j) { put('stump' + (j % 2), art('stump' + (j % 2), function () { return W.stump(j % 2 + 3); }), q[0], q[1]); shadow(q[0] + 0.1, q[1], 60, 22); var a4 = iso(q[0], q[1]);
      zone('stump-' + j, a4.x, a4.y - 18, 52, 40, { label: j === 0 ? 'Old stump' : '', pri: 2, lines: j === 0 ? ['Count the rings: one, two, three... you lose count at a hundred and something. So did the tree.', 'A good stump for sitting on. A notch is worn smooth where many someones have sat.'] : ['A mossy stump. Ants are holding a meeting on it. You are not on the agenda.'] }); });
    L.rocks.forEach(function (q, j) { put('rk' + j, art('rk' + j, function () { return W.rock(9 + j, !!q[2]); }), q[0], q[1]); });
    L.brambles.forEach(function (q, j) { var im = put('bramble' + (j % 2), art('bramble' + (j % 2), function () { return W.bramble(j + 4); }), q[0], q[1]); S.leafy.push(im); });
  }
  // ---------- creatures: idle frames, a pose for taps, some wander ----------
  function frames(id, set) {
    var keys = {};
    Object.keys(set.frames).forEach(function (k) { keys[k] = set.frames[k].map(function (P, i) { var key = 'fo-' + id + '-' + k + i; tex(key, P.c); return key; }); });
    var P0 = set.frames.idle[0]; return { keys: keys, ox: P0.ax / P0.c.width, oy: P0.ay / P0.c.height };
  }
  function creature(id, set, gx, gy, sh) {
    var F = frames(id, set), p = iso(gx, gy);
    var im = reg(S.scene.add.image(p.x, p.y, F.keys.idle[0]).setOrigin(F.ox, F.oy).setScale(2).setDepth(depth(gx, gy) + 1));
    var c = { img: im, keys: F.keys, n: 0, t: 0, fi: 0, ft: 0, gx: gx, gy: gy, x: p.x, y: p.y, moving: false, alt: 'alt', speed: 0 };
    c.shadow = sh === false ? null : shadow(gx + 0.15, gy, 56, 22);
    return c;
  }
  function pose(c, alt, ms, name) { c.t = alt ? ms || 2600 : 0; c.alt = name || 'alt'; c.fi = 0; c.ft = 0; showFrame(c); }
  function setOf(c) { if (c.t > 0 && c.keys[c.alt]) return c.alt; if (c.moving && c.keys.walk) return 'walk'; return 'idle'; }
  function showFrame(c) { var set = c.keys[setOf(c)]; c.img.setTexture(set[c.fi % set.length]); }
  var RATE = { idle: 520, walk: 160, alt: 300, salute: 400 };
  function animate(c, dt, slow) {
    var s0 = setOf(c);
    c.ft += dt; if (c.ft > (RATE[s0] || 400) * (slow || 1)) { c.ft = 0; c.fi++; }
    if (c.t > 0) { c.t -= dt; if (c.t <= 0) { c.t = 0; c.fi = 0; } }
    showFrame(c);
  }
  function place(c, gx, gy, dy) {
    var p = iso(gx, gy); c.gx = gx; c.gy = gy; c.x = p.x; c.y = p.y;
    c.img.setPosition(p.x, p.y + (dy || 0)).setDepth(depth(gx, gy) + 1);
    if (c.shadow) c.shadow.setPosition(p.x, p.y);
    if (c.zone) moveZone(c.zone, p.x, p.y - c.zh);
  }
  function cyc(arr, z) { var t = arr[z.n % arr.length]; z.n++; return t; }
  var SNAIL_LINES = ['"Good afternoon. Do mind the tower. It is very old, and I am very slow."', '"Thirty-one rooms, and every one of them is a broom cupboard. A snail-sized broom cupboard."',
    '"I am moving house. I have been moving house for nine years. It is going well."', '"Someone tiny lives upstairs. They pay the rent in compliments."'];
  var SENT_A = ['"Halt! Who goes... oh. Carry on." He salutes smartly.', '"Password? No? Correct! There is no password. Very good."', '"Nothing gets past me. Except snails. And breezes. And most things, really."', '"Six whole autumns I have guarded this path. I fell off the tree for it."'];
  var SENT_B = ['He salutes again, even harder. The cap wobbles.', '"Report: all quiet. Too quiet. No, normal quiet. Carry on."', '"Stand back. I am being vigilant." He squints at a leaf.', '"If anyone asks, I was not asleep. I was resting my eyes. On duty."'];
  var HUSH = ['"Shhh!" says the Hushling, though you have not said a word.', '"Shh. The trees are thinking." It points up. The trees do look thoughtful.', '"Shhhh. Your footsteps are very loud. Have you tried floating?"', '"Shh! Shh. ...Sorry. That one was for a beetle."'];
  function buildCreatures() {
    var W = WA();
    var sn = creature('snail', W.snail(), L.snail.a[0], L.snail.a[1]);
    S.snail = sn; sn.u = 0; sn.dir = 1; sn.zh = 40; sn.lines = { n: 0 };
    sn.zone = zone('snail', sn.x, sn.y - 40, 86, 80, { label: 'Ruinback Snail', pri: 5, act: function (z) {
      pose(sn, true, 6000); sight('ruinback-snail'); egg('forest-snail-tower');
      zsay(z, sn.lines.n === 0 ? 'Little windows light up and a flag pops out of the tower. Somebody tiny in there is celebrating.' : SNAIL_LINES[(sn.lines.n - 1) % SNAIL_LINES.length]); sn.lines.n++; } });
    var se = creature('sentinel', W.sentinel(), L.sentPace[0][0], L.sentPace[0][1]); S.sentinel = se; se.zh = 36; se.leg = 0; se.u = 0; se.wait = 3000; se.sa = { n: 0 }; se.sb = { n: 0 };
    se.zone = zone('sentinel', se.x, se.y - 36, 54, 80, { label: 'Acorn Sentinel', pri: 5, act: function (z) {
      sight('acorn-sentinel');
      if (se.t > 0 && se.alt === 'alt') return;
      se.n++; se.moving = false; se.wait = Math.max(se.wait, 2600);
      if (se.n % 3 === 0) { pose(se, true, 3600); egg('forest-sentinel-cap'); zsay(z, 'A third salute, far too keen. His cap drops over his eyes. He carries on saluting a tree.'); }
      else { pose(se, true, 1200, 'salute'); zsay(z, se.n % 3 === 1 ? cyc(SENT_A, se.sa) : cyc(SENT_B, se.sb)); } } });
    var hu = creature('hushling', W.hushling(), L.hushSpots[0][0], L.hushSpots[0][1]); S.hushling = hu; hu.zh = 28; hu.leg = 0; hu.u = 0; hu.wait = 4000; hu.sh = { n: 0 };
    hu.zone = zone('hushling', hu.x, hu.y - 28, 72, 60, { label: 'Hushling', pri: 5, act: function (z) {
      sight('hushling');
      hu.n++; hu.wait = Math.max(hu.wait, 2500);
      if (hu.n % 2 === 1) zsay(z, cyc(HUSH, hu.sh));
      else { pose(hu, true, 2200); egg('forest-hushling-sneeze'); zsay(z, '"Shhhh... hh... HHCHOO!" Every bird in the forest turns to look. It blames you.'); } } });
  }
  function pool(x, y, w, h, rgb) {                    // a soft pool of light on the ground, shown after dark (above the night grade)
    var key = radial('fo-pool-' + rgb.replace(/,/g, '-'), 128, [[0, 'rgba(' + rgb + ',0.55)'], [0.5, 'rgba(' + rgb + ',0.2)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(DEPTH.glow - 80).setAlpha(0));
  }
  function buildFx() {
    var sc = S.scene, r = IA.rng(5), i, p;
    var sh = tex('fo-shaft', art('shaft', artShaft));
    S.shafts = [[6, 15], [11, 9], [15, 14], [8, 6], [18, 9]].map(function (q) { var a = iso(q[0], q[1]); return reg(sc.add.image(a.x, a.y - 150, sh).setDisplaySize(70, 360).setAngle(22).setBlendMode(BM('ADD')).setDepth(DEPTH.shaft)); });
    S.moss = [];
    for (i = 0; i < 46; i++) { var mg = 1 + r() * 20, mv = 1 + r() * 20; if (Math.abs(mg - streamU(mv)) < 1) continue; p = iso(mg, mv); S.moss.push({ img: glow(p.x, p.y, 12 + r() * 14, 8 + r() * 8, r() < 0.6 ? '110,255,200' : '150,170,255', DEPTH.glow - 70), ph: r() * 6.283 }); }   // v27.1: above the night grade, so it really glows
    S.motes = [];
    for (i = 0; i < 26; i++) { p = iso(r() * 22, r() * 22); S.motes.push({ img: glow(p.x, p.y - 20 - r() * 60, 8, 8, '255,240,150'), x: p.x, y: p.y - 20 - r() * 60, ph: r() * 6.283, sp: 0.0004 + r() * 0.0006 }); }
    var h = swarmHome(), F = S.swarm = { x: h.x, y: h.y, t: 1, from: h, to: h, bits: [] };
    F.halo = glow(h.x, h.y, 80, 70, '230,255,120', DEPTH.glow + 1);
    for (i = 0; i < 11; i++) F.bits.push(glow(h.x, h.y, 11, 11, '255,250,170', DEPTH.glow + 2));
    F.zone = zone('swarm', h.x, h.y, 76, 66, { label: 'Fireflies', pri: 6, act: tapSwarm }); F.zone.off = true;
    var d = doorPos(), K = S.key = { on: false, step: 0, wait: 0, bits: [] };
    L.keyOrder.forEach(function (id) {
      var b = { id: id, x: d.x, y: d.y, from: d, to: d, t: 1, done: false, ph: Math.random() * 6 };
      b.halo = glow(d.x, d.y, 54, 54, '150,255,200', DEPTH.glow + 1); b.dot = glow(d.x, d.y, 16, 16, '255,250,170', DEPTH.glow + 3);
      b.zone = zone('kfly-' + id, d.x, d.y, 60, 56, { label: 'Firefly', pri: 7, act: function () { keyTap(id); } }); b.zone.off = true;
      K.bits.push(b);
    });
  }
  function buildZones() {
    var p = iso(streamU(16), 16); zone('stream', p.x, p.y, 120, 60, { label: 'Stream', lines: ['The stream is cold, clear and in no hurry whatsoever.', 'A leaf boat goes past with a snail-sized captain. No, probably just a leaf.', 'A fish looks up at you, decides you are not a fly, and looks away.'] });
    p = iso(streamU(5), 5); zone('stream-2', p.x, p.y, 100, 60, { label: 'Stream', lines: ['The water hums the same tune as the river on the Quay, but slower.', 'It runs off under the roots, towards the glade. It knows the way in.'] });
  }

  // ---------- input ----------
  function installInput() {
    var sc = S.scene, down = null;
    if (!sc.input || !sc.input.on) return;
    function wp(p) { var cam = sc.cameras.main; return cam.getWorldPoint ? cam.getWorldPoint(p.x, p.y) : { x: p.worldX, y: p.worldY }; }
    function pinch() { return !!(sc.input.pointer2 && sc.input.pointer2.isDown); }
    sc.input.on('pointerdown', function (p) { down = pinch() ? null : { x: p.x, y: p.y }; });
    sc.input.on('pointerup', function (p, over) {
      var d = down; down = null;
      if (!S.active || S.moving || !d || pinch() || Math.hypot(p.x - d.x, p.y - d.y) > 10 || (over && over.length)) return;
      var w = wp(p), z = zoneAtPoint(w.x, w.y);
      if (!z) return;
      setHover(null); safe('zone-' + z.id, function () { runZone(z); });
    });
    sc.input.on('pointermove', function (p) { if (!S.active) return; if (p.isDown) { setHover(null); return; } var w = wp(p); setHover(zoneAtPoint(w.x, w.y)); });
  }

  // ---------- install / enter / leave ----------
  function setVisibleAll(v) { S.objs.forEach(function (o) { try { o.setVisible(v); } catch (e) { /* gone */ } }); }
  Forest.install = function (scene, opts) {
    if (S.installed) return Forest;
    IA = GW.IslandArt;
    if (!scene || !scene.add || !IA) { warn('install skipped'); return Forest; }
    S.installed = true; S.scene = scene; S.opts = opts || {};
    S.getTime = S.opts.getTime || function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    S.objs = []; S.zones = []; S.leafy = []; S.snow = []; ART = {}; S.stage = -1; S.open = false; S.opening = 0; S.doorOpen = false;
    safe('ground', buildGround); safe('trees', buildTrees); safe('things', buildThings); safe('creatures', buildCreatures); safe('fx', buildFx); safe('zones', buildZones); safe('under', buildUnder);
    safe('input', installInput);
    if (openSaved()) { S.open = true; S.opening = 1; }
    if (doorSaved()) safe('door', function () { openDoor(true); });
    gladeZones();
    setVisibleAll(false);
    S.ready = true;
    return Forest;
  };

  function dayState() {
    var t = (((S.getTime() % 1) + 1) % 1), n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t);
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
  function season() { try { return (GW.Season && GW.Season.get && GW.Season.get()) || 'spring'; } catch (e) { return 'spring'; } }
  function applySeason() {
    var s = season(), tint = { winter: 0xc4d4ea, autumn: 0xffb070, summer: 0xf0ffd8 }[s] || 0xffffff;
    S.snow.forEach(function (o) { o.setVisible(S.active && s === 'winter'); });
    S.leafy.forEach(function (o) { if (tint === 0xffffff) o.clearTint(); else o.setTint(tint); });
    if (S.cover) { if (tint === 0xffffff) S.cover.clearTint(); else S.cover.setTint(tint); }
  }
  function swapIn() {
    var cam = S.scene.cameras.main, a = iso(7, 12);
    if (S.active) return;
    safe('leaveQuay', function () { GW.North.leave({ via: 'forest', fade: false }); });
    S.active = true;
    setVisibleAll(true); dayState(); moveGrade(true);
    cam.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.w, BOUNDS.h);
    cam.centerOn(a.x, a.y - 20);
    S.stage = -1; applySeason(); applyGlade(); amb('forest');
    if (S.opts.onInfo) S.opts.onInfo({ id: 'forest', name: 'The Old Wood', role: 'The forest beyond Griffinwood Quay', activity: 'You duck under the root arch. The air goes quiet and green.' });
  }
  function swapOut() {
    if (!S.active) return;
    S.active = false; setHover(null);
    if (S.tip) { safe('tip', function () { S.tip.destroy(); }); S.tip = null; }
    setVisibleAll(false); moveGrade(false); amb(null);
    safe('backToQuay', function () { GW.North.enter({ via: 'forest', fade: false }); });
  }
  function transition(swap) {
    var cam = S.scene.cameras.main, done = false;
    S.moving = true;
    function go() { if (done) return; done = true; safe('swap', swap); safe('fadeIn', function () { if (cam.fadeIn) cam.fadeIn(650, 0, 0, 0); }); root.setTimeout(function () { S.moving = false; }, 500); }
    if (!cam.fadeOut) return go();
    safe('fadeOut', function () { cam.fadeOut(300, 0, 0, 0, function (c, pr) { if (pr >= 1) go(); }); });
    root.setTimeout(go, 520);
  }
  Forest.enter = function (o) {
    if (!S.ready || S.active || S.moving) return false;
    if (o && o.fade === false) { swapIn(); return true; }
    transition(swapIn); return true;
  };
  Forest.leave = function (o) {
    if (!S.ready || !S.active || S.moving) return false;
    if (o && o.fade === false) { swapOut(); return true; }
    transition(swapOut); return true;
  };

  function updateKey(time, dt, n) {
    var K = S.key;
    if (K.on && n <= 0.5) stopKey();                                      // dawn sends the key fireflies home
    if (K.wait > 0) { K.wait -= dt; if (K.wait <= 0) { K.wait = 0; K.bits.forEach(launchBit); K.step = 0; } }
    if (K.wait === -1) { var allIn = K.bits.every(function (b) { return b.t >= 1; }); if (allIn) { K.wait = 0; openDoor(false); } }
    K.bits.forEach(function (b, j) {
      var vis = K.on || (S.doorOpen && b.done);
      if (K.on) { b.t = Math.min(1, b.t + dt / 1700); var k = b.t * b.t * (3 - 2 * b.t); b.x = b.from.x + (b.to.x - b.from.x) * k; b.y = b.from.y + (b.to.y - b.from.y) * k - Math.sin(k * Math.PI) * 26; }
      var wob = b.done ? 0 : 1, px = b.x + Math.cos(time * 0.003 + b.ph) * 5 * wob, py = b.y + Math.sin(time * 0.0041 + b.ph) * 4 * wob;
      b.dot.setPosition(px, py).setAlpha(vis ? 0.95 : 0); b.halo.setPosition(px, py).setAlpha(vis ? (b.done ? 0.7 : 0.4 + 0.15 * Math.sin(time * 0.005 + j)) : 0);
      b.zone.off = !(K.on && b.t >= 1 && !b.done && K.wait === 0); moveZone(b.zone, b.x, b.y);
    });
  }
  Forest.update = function (time, delta) {
    if (!S.ready || !S.active) return;
    safe('update', function () {
      var dt = Math.min(100, delta || 16), i, n, F = S.swarm;
      dayState(); n = S.night;
      if (!S.lastSeason || time - S.lastSeason > 1000) { S.lastSeason = time; applySeason(); }
      S.glints.forEach(function (g, j) { var a = 0.5 + 0.5 * Math.sin(time * 0.0016 + j * 3.1); g.setAlpha(a * a * (0.7 - 0.35 * n)); });
      S.shafts.forEach(function (s, j) { s.setAlpha((1 - n) * (0.3 + 0.12 * Math.sin(time * 0.0005 + j * 2)) * (1 - 0.4 * S.dusk)); });
      S.moss.forEach(function (m) { m.img.setAlpha(n * (0.45 + 0.35 * Math.sin(time * 0.0014 + m.ph))); });
      S.motes.forEach(function (m) {
        m.img.setPosition(m.x + Math.sin(time * m.sp + m.ph) * 34, m.y + Math.cos(time * m.sp * 1.7 + m.ph) * 18)
          .setAlpha((n + 0.5 * S.dusk) * Math.max(0, Math.sin(time * 0.002 + m.ph * 3)) * 0.8);
      });
      S.doorGlow.setAlpha(S.doorOpen ? 0.4 + 0.25 * n + 0.1 * Math.sin(time * 0.002) : S.open ? 0.25 + 0.3 * n + 0.12 * Math.sin(time * 0.002) : 0);
      updateKey(time, dt, n);
      // dawn sends an unfinished swarm home
      if (n <= 0.5 && S.stage >= 0) S.stage = -1;
      var out = S.stage >= 0;
      if (out) {
        F.t = Math.min(1, F.t + dt / 1900);
        var k = F.t * F.t * (3 - 2 * F.t);
        F.x = F.from.x + (F.to.x - F.from.x) * k; F.y = F.from.y + (F.to.y - F.from.y) * k - Math.sin(k * Math.PI) * 30;
      } else { var h = swarmHome(); F.x = h.x; F.y = h.y; F.t = 1; }
      F.zone.off = !(out && F.t >= 1); moveZone(F.zone, F.x, F.y);
      F.halo.setPosition(F.x, F.y).setAlpha(out ? 0.45 + 0.15 * Math.sin(time * 0.004) : 0);
      F.bits.forEach(function (b, j) {
        var r = out ? 24 : 6, a = time * 0.0018 * (1 + j * 0.09) + j * 2.4;
        b.setPosition(F.x + Math.cos(a) * r * (0.4 + (j % 4) * 0.2), F.y + Math.sin(a * 1.4 + j * 1.7) * r * 0.55)
          .setAlpha(out ? 0.95 : n > 0.5 && !S.open ? 0.7 : S.open ? 0.5 : 0.12);
      });
      S.lanternGlow.setAlpha(!out && n > 0.5 ? 0.55 + 0.15 * Math.sin(time * 0.003) : 0.06);
      // the glade opening
      if (S.open && S.opening < 1) S.opening = Math.min(1, S.opening + dt / 2400);
      applyGlade();
      // light pools, carvings and runes after dark
      var nk = sstep(0.35, 0.8, n);
      S.archLamp.setAlpha(0.2 + 0.7 * nk); S.archPool.setAlpha(nk * 0.7);
      S.lanternPool.setAlpha(!out ? nk * (0.75 + 0.1 * Math.sin(time * 0.003)) : nk * 0.25);
      S.doorPool.setAlpha(S.open ? nk * (S.doorOpen ? 0.9 : 0.5) : 0);
      var go = S.open ? clamp(S.opening, 0, 1) : 0;
      if (S.doorRunes) S.doorRunes.setAlpha(go * (S.key.on ? 0.95 : S.doorOpen ? 0.7 * nk + 0.15 : 0.12 + 0.75 * nk * (0.8 + 0.2 * Math.sin(time * 0.002))));
      S.runes.forEach(function (rg, j) { rg.setAlpha(go * (0.05 + nk * (0.7 + 0.25 * Math.sin(time * 0.0017 + j)))); });
      S.ringGlow.setAlpha(nk * (0.35 + 0.15 * Math.sin(time * 0.0021)));
      // creatures
      var sn = S.snail;
      sn.u += sn.dir * dt / 60000; if (sn.u > 1) { sn.u = 1; sn.dir = -1; } if (sn.u < 0) { sn.u = 0; sn.dir = 1; }
      place(sn, L.snail.a[0] + (L.snail.b[0] - L.snail.a[0]) * sn.u, L.snail.a[1] + (L.snail.b[1] - L.snail.a[1]) * sn.u); sn.img.setFlipX(sn.dir < 0);
      animate(sn, dt, 1.4);
      walkBetween(S.sentinel, L.sentPace, dt, 0.00042, 2600 + 2000 * Math.random());
      animate(S.sentinel, dt);
      walkBetween(S.hushling, L.hushSpots, dt, 0.0009, 2800 + 3000 * Math.random(), true);
      animate(S.hushling, dt);
    });
  };
  // stroll from one spot to the next, pause, carry on; hop = a little bounce on the way
  function walkBetween(c, spots, dt, speed, pause, hop) {
    if (c.t > 0) { c.moving = false; return; }
    if (!c.moving) { c.wait -= dt; if (c.wait <= 0) { c.moving = true; c.u = 0; c.from = spots[c.leg]; c.leg = (c.leg + 1) % spots.length; c.to = spots[c.leg]; c.img.setFlipX(iso(c.to[0], c.to[1]).x < iso(c.from[0], c.from[1]).x); } return; }
    var len = Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]) || 1;
    c.u = Math.min(1, c.u + dt * speed / len);
    var k = c.u, gx = c.from[0] + (c.to[0] - c.from[0]) * k, gy = c.from[1] + (c.to[1] - c.from[1]) * k;
    place(c, gx, gy, hop ? -Math.abs(Math.sin(k * len * 4.5)) * 8 : 0);
    if (c.u >= 1) { c.moving = false; c.wait = pause; c.fi = 0; }
  }
  Forest._state = function () { return S; };
})();
