/* Griffinwood Village - js/garden.js  (v27)  The Sunken Garden, behind the sealed door in the Old Wood
 * A second small map drawn far off in the same Phaser scene (world x offset +42000). Reached through the open stone door in the Old Wood
 * (js/forest.js, which opens it with the firefly key) and left the same way. Built when the forest is built.
 * Plain browser script; attaches GW.Garden. Needs js/island-art.js and js/forest.js (for GW.Forest.kit). All art is original, painted in code.
 *
 * API: install(scene, { getTime, isFound(id), onEgg(id), onSight(id), onInfo(info) }), update(time, delta),
 *      enter() / leave() / active() / ready()
 * What is here: a dry fountain that fills at night when the Fountain Newt is asked, a Moss Warden, a Lantern Moth, a statue in a mossy hat,
 * a buried hall with a doormat, a stair down to a flooded cellar (a tease for later), hedge remnants and old pillars. Nobody lives here.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Garden = (GW.Garden = GW.Garden || {});
  var COLS = 20, ROWS = 18, OX = 42000, OY = 0;
  var IA = null, K = null;
  var BOUNDS = { x: OX - 820, y: -320, w: 1640, h: 1180 };
  var DEPTH = { ground: -1100, decal: -880, shadow: -450, shaft: 700000, glow: 900100, tag: 950015 };

  function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
  function depth(gx, gy) { return (gx + gy) * 10; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Garden]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }

  var L = {
    door: { gx: 2.2, gy: 14.8 },
    fountain: { gx: 9.5, gy: 8.5 },
    hall: { gx: 15.2, gy: 3.6 },
    mat: { gx: 15.2, gy: 5.6 },
    stairs: { gx: 16.6, gy: 11.4 },
    statue: { gx: 5.4, gy: 5.2 },
    warden: { gx: 7.2, gy: 12.6 },
    newt: { gx: 10.4, gy: 7.9 },
    moth: [[12.5, 11.8], [14, 9.4], [11.6, 6.4], [8.2, 10.2]],
    mothFar: [15.4, 6.6],
    pillars: [[4.4, 9.4, 58, 0], [12.4, 14.6, 44, 1], [17.6, 8.2, 66, 0], [7.8, 3.4, 40, 1], [3.8, 12.2, 52, 1]],
    hedges: [[4.4, 7.4], [5.4, 7.4], [6.4, 7.4], [8.4, 14.4], [9.4, 14.4], [11.6, 3.4], [12.6, 3.4], [13.6, 3.4], [18.4, 13.4], [18.4, 14.4], [3.4, 3.4], [3.4, 4.4], [6.6, 15.8], [14.8, 15.2]],
    rubble: [[10.5, 12.3], [6.2, 8.5], [13.6, 7.2], [16.2, 14.4]]
  };
  Garden.layout = L;

  var S = { active: false, ready: false, opts: {}, night: 0, dusk: 0, t: 0.3, fill: 0 };
  Garden.active = function () { return !!S.active; };
  Garden.ready = function () { return !!S.ready; };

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
    return reg(S.scene.add.image(p.x, p.y, tex('ga-' + key, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(d == null ? depth(gx, gy) + 1 : d));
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
    var key = radial('ga-glow-' + rgb.replace(/,/g, '-'), 64, [[0, 'rgba(' + rgb + ',0.9)'], [0.45, 'rgba(' + rgb + ',0.35)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(d == null ? DEPTH.glow : d));
  }
  function shadow(gx, gy, w, h) {
    var key = radial('ga-shadow', 96, [[0, 'rgba(10,24,24,0.6)'], [0.6, 'rgba(10,24,24,0.3)'], [1, 'rgba(10,24,24,0)']]);
    var p = iso(gx, gy); return reg(S.scene.add.image(p.x, p.y, key).setDisplaySize(w, h || w * 0.45).setDepth(DEPTH.shadow));
  }
  var ell = null, LEAF = null;

  // ---------- art ----------
  function artFountain(full) {
    var o = IA.cnv(84, 62), g = o.g, i;
    ell(g, 42, 44, 38, 16, 0x6e7484); ell(g, 42, 42, 36, 14, 0x969cac); ell(g, 42, 43, 31, 11, full ? 0x2e6aa0 : 0x3b3426);
    if (full) { ell(g, 42, 43, 27, 9, 0x4a8cc0); ell(g, 34, 41, 10, 3, 0x8cc6dd); for (i = 0; i < 5; i++) IA.R(g, 20 + i * 9, 44 + (i % 2) * 2, 5, 1, 0xd8fff4); }
    else { for (i = 0; i < 18; i++) IA.R(g, 18 + ((i * 7) % 44), 38 + ((i * 5) % 10), 3, 2, i % 3 ? 0x56713a : 0x4a3a28); }
    IA.R(g, 38, 20, 8, 24, 0x8d92a0); IA.R(g, 38, 20, 3, 24, 0xb4b8c4); IA.R(g, 38, 40, 8, 3, 0x6e7484);
    ell(g, 42, 20, 14, 5, 0x969cac); ell(g, 42, 19, 11, 3, full ? 0x4a8cc0 : 0x3b3426); IA.R(g, 40, 6, 4, 13, 0x8d92a0); ell(g, 42, 7, 5, 3, 0xaeb4c2);
    if (full) { for (i = 0; i < 6; i++) { IA.R(g, 42 + Math.sin(i) * 2, 9 + i * 2.2, 1, 3, 0xd8fff4); IA.R(g, 30 - i * 0.6, 20 + i * 2.2, 1, 3, 0xd8fff4); IA.R(g, 54 + i * 0.6, 20 + i * 2.2, 1, 3, 0xd8fff4); } }
    for (i = 0; i < 8; i++) IA.R(g, 8 + i * 9, 36 + ((i * 3) % 12), 4, 2, i % 2 ? 0x4f8a48 : 0x6aa856);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 42, ay: 52 };
  }
  function artStatue() {
    var o = IA.cnv(36, 68), g = o.g, i;
    IA.R(g, 6, 58, 24, 8, 0x7a7f8e); IA.R(g, 6, 58, 24, 1, 0xb4b8c4); IA.R(g, 8, 52, 20, 7, 0x969cac);
    IA.R(g, 11, 26, 14, 28, 0x8d92a0); IA.R(g, 11, 26, 4, 28, 0xb4b8c4); IA.R(g, 21, 26, 4, 28, 0x666a7a);
    ell(g, 18, 22, 7, 7, 0x969cac); ell(g, 16, 20, 4, 4, 0xaeb4c2); IA.R(g, 15, 22, 2, 1, 0x4a5062); IA.R(g, 20, 22, 2, 1, 0x4a5062); IA.R(g, 16, 26, 5, 1, 0x4a5062);
    IA.R(g, 25, 34, 8, 2, 0x8d92a0); IA.R(g, 30, 30, 5, 7, 0x8d92a0); IA.R(g, 31, 31, 3, 5, 0x4a5062);      // a stone watering can
    ell(g, 18, 12, 11, 5, 0x3f7a42); ell(g, 18, 9, 8, 4, 0x4f8a48); ell(g, 16, 7, 5, 2, 0x6aa856); IA.R(g, 12, 4, 2, 2, 0xf6adc8); IA.R(g, 20, 5, 2, 2, 0xfff0b0);
    ell(g, 24, 8, 4, 3, 0x6a4a32); IA.R(g, 23, 6, 2, 2, 0xf4f0e8);      // a nest in the hat, with an egg
    for (i = 0; i < 9; i++) IA.R(g, 8 + ((i * 7) % 22), 36 + ((i * 11) % 20), 3, 2, i % 2 ? 0x4f8a48 : 0x6aa856);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 18, ay: 66 };
  }
  function artWarden(trim) {
    var o = IA.cnv(40, 52), g = o.g, i, r = IA.rng(trim ? 5 : 9);
    if (trim) { IA.R(g, 8, 14, 24, 30, 0x2c6c3e); IA.R(g, 9, 15, 22, 28, 0x3f7a42); IA.R(g, 9, 15, 22, 3, 0x66a852); IA.R(g, 9, 15, 3, 28, 0x58903e); for (i = 0; i < 6; i++) IA.R(g, 12 + i * 3, 20 + (i % 2) * 6, 2, 1, 0x2c6c3e); IA.R(g, 17, 24, 3, 3, 0xf4f0e8); IA.R(g, 24, 24, 3, 3, 0xf4f0e8); IA.R(g, 18, 25, 1, 2, 0x2e2238); IA.R(g, 25, 25, 1, 2, 0x2e2238); IA.R(g, 20, 31, 6, 1, 0x2e2238); IA.R(g, 14, 28, 3, 2, 0xf29a8a); IA.R(g, 28, 28, 3, 2, 0xf29a8a); IA.R(g, 34, 20, 2, 4, 0x9fd8f0); }
    else { for (i = 0; i < 230; i++) { var a = r() * 6.283, d = Math.sqrt(r()), x = 20 + Math.cos(a) * d * 17, y = 24 + Math.sin(a) * d * 21 + (a > 3.14 ? -2 : 0); IA.R(g, x, y, 3, 2, d > 0.8 ? 0x66a852 : d > 0.4 ? 0x3f7a42 : 0x2c6c3e); }
      IA.R(g, 14, 22, 4, 4, 0xf4f0e8); IA.R(g, 23, 22, 4, 4, 0xf4f0e8); IA.R(g, 15, 23, 2, 3, 0x2e2238); IA.R(g, 24, 23, 2, 3, 0x2e2238); IA.R(g, 17, 31, 8, 1, 0x2e2238); }
    IA.R(g, 14, 44, 5, 6, 0x6a4a32); IA.R(g, 23, 44, 5, 6, 0x6a4a32); IA.R(g, 33, 26, 1, 12, 0x8a92a8); IA.R(g, 32, 24, 3, 3, 0x8a92a8); IA.R(g, 36, 24, 2, 3, 0x8a92a8);   // shears
    IA.outlinePx(o, 0x102420);
    return { c: o.c, ax: 20, ay: 50 };
  }
  function artNewt(splash) {
    var o = IA.cnv(34, 24), g = o.g, i;
    ell(g, 16, 16, 10, 5, 0x3a5a3a); ell(g, 16, 17, 8, 3, 0xf29a3a); ell(g, 25, 13, 5, 4, 0x3a5a3a); IA.R(g, 27, 11, 2, 2, 0xf4f0e8); IA.R(g, 28, 12, 1, 1, 0x2e2238); IA.R(g, 4, 17, 8, 2, 0x3a5a3a); IA.R(g, 1, 18, 4, 1, 0x3a5a3a);
    IA.R(g, 9, 20, 3, 3, 0x2c4a2c); IA.R(g, 20, 20, 3, 3, 0x2c4a2c); for (i = 0; i < 5; i++) IA.R(g, 8 + i * 3, 12 + (i % 2), 1, 1, 0xf29a3a);
    if (splash) { for (i = 0; i < 7; i++) { IA.R(g, 3 + i * 4, 3 + (i * 5) % 7, 1, 3, 0x9fd8f0); IA.R(g, 4 + i * 4, 7 + (i * 3) % 5, 2, 1, 0xd8fff4); } }
    IA.outlinePx(o, 0x1e2a22);
    return { c: o.c, ax: 17, ay: 22 };
  }
  function artMoth(up) {
    var o = IA.cnv(44, 36), g = o.g, i;
    var wy = up ? 3 : 10;
    ell(g, 12, wy + 8, 11, 8, 0xc8b0e8); ell(g, 32, wy + 8, 11, 8, 0xc8b0e8); ell(g, 12, wy + 7, 8, 5, 0xe6d8f6); ell(g, 32, wy + 7, 8, 5, 0xe6d8f6); IA.R(g, 9, wy + 6, 2, 2, 0x6a4a9a); IA.R(g, 33, wy + 6, 2, 2, 0x6a4a9a);
    ell(g, 22, 20, 4, 8, 0x8a7a9a); ell(g, 22, 12, 3, 3, 0x8a7a9a); IA.R(g, 18, 5, 1, 6, 0x8a7a9a); IA.R(g, 26, 5, 1, 6, 0x8a7a9a); IA.R(g, 20, 11, 1, 1, 0xf4f0e8); IA.R(g, 24, 11, 1, 1, 0xf4f0e8);
    IA.R(g, 21, 27, 2, 3, 0x6a5a4a); IA.R(g, 18, 29, 8, 6, 0x4a4266); IA.R(g, 19, 30, 6, 4, 0xfff0b0); IA.R(g, 20, 30, 2, 3, 0xffffff);
    IA.outlinePx(o, 0x2e2238);
    return { c: o.c, ax: 22, ay: 34 };
  }
  function artHall() {
    var o = IA.cnv(140, 100), g = o.g, i, r = IA.rng(31);
    IA.R(g, 14, 22, 112, 62, 0x8d92a0); IA.R(g, 14, 22, 112, 3, 0xb4b8c4); IA.R(g, 14, 22, 5, 62, 0xaeb4c2); IA.R(g, 121, 22, 5, 62, 0x666a7a);
    for (i = 0; i < 6; i++) IA.R(g, 18 + i * 19, 36, 14, 1, 0x565a6a);
    IA.R(g, 8, 14, 124, 8, 0xa4a9b6); IA.R(g, 8, 14, 124, 2, 0xd0d4de); IA.R(g, 8, 20, 124, 2, 0x7a7f8e);
    IA.R(g, 52, 40, 36, 44, 0x1a2230); ell(g, 70, 42, 18, 12, 0x1a2230); IA.R(g, 54, 42, 32, 42, 0x232c3c);
    IA.R(g, 40, 38, 8, 46, 0x969cac); IA.R(g, 92, 38, 8, 46, 0x969cac); IA.R(g, 40, 38, 3, 46, 0xb4b8c4); IA.R(g, 58, 56, 24, 1, 0x3a4458); IA.R(g, 64, 62, 12, 1, 0x3a4458);
    ell(g, 70, 90, 76, 20, 0x56402a); ell(g, 70, 86, 70, 14, 0x6a5236); ell(g, 36, 80, 30, 8, 0x4a3a28); ell(g, 104, 82, 26, 8, 0x4a3a28);
    for (i = 0; i < 90; i++) IA.R(g, 10 + r() * 120, 74 + r() * 18, 3, 2, r() < 0.5 ? 0x4f8a48 : r() < 0.5 ? 0x3f7a42 : 0x6aa856);
    for (i = 0; i < 14; i++) { var x = 14 + i * 9, y; for (y = 20; y < 36 + r() * 30; y++) IA.R(g, x + Math.sin(y * 0.25 + i) * 3, y, 3, 1, i % 2 ? 0x5a3e2a : 0x4a3226); }
    ell(g, 36, 22, 22, 6, 0x3f7a42); ell(g, 100, 24, 24, 6, 0x4f8a48); ell(g, 70, 18, 12, 4, 0x6aa856);
    IA.R(g, 64, 80, 12, 2, 0x8a6440);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 70, ay: 94 };
  }
  function artMat() {
    var o = IA.cnv(30, 14), g = o.g;
    IA.R(g, 3, 5, 24, 8, 0x6a4a32); IA.R(g, 3, 5, 24, 2, 0x8a6440); for (var i = 0; i < 6; i++) IA.R(g, 5 + i * 4, 8, 2, 3, 0xe0b878);
    IA.R(g, 0, 9, 8, 5, 0x56402a); IA.R(g, 22, 10, 8, 4, 0x56402a);
    IA.outlinePx(o, 0x2a1c14);
    return { c: o.c, ax: 15, ay: 12 };
  }
  function artStairs() {
    var o = IA.cnv(70, 46), g = o.g, i;
    for (i = 0; i < 7; i++) { IA.R(g, 4 + i * 3, 4 + i * 5, 62 - i * 6, 5, 0x8d92a0 - i * 0x080808); IA.R(g, 4 + i * 3, 4 + i * 5, 62 - i * 6, 1, 0xb4b8c4); }
    ell(g, 35, 40, 24, 5, 0x1e4170); ell(g, 35, 40, 18, 3, 0x316898); IA.R(g, 26, 38, 8, 1, 0x8cc6dd);
    for (i = 0; i < 8; i++) IA.R(g, 2 + i * 9, 2 + ((i * 3) % 5), 4, 2, i % 2 ? 0x4f8a48 : 0x6aa856);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 35, ay: 44 };
  }
  function artHedge(i) {
    var o = IA.cnv(40, 30), g = o.g, r = IA.rng(70 + i * 7), n;
    IA.R(g, 2, 12, 36, 14, 0x2c6c3e); ell(g, 20, 14, 18, 8, 0x3f7a42); ell(g, 20, 12, 15, 6, 0x4f8a48);
    for (n = 0; n < 70; n++) IA.R(g, 3 + r() * 32, 5 + r() * 18, 2, 1, r() < 0.4 ? 0x66a852 : r() < 0.5 ? 0x2c6c3e : 0x3f7a42);
    if (i % 3 === 0) { IA.R(g, 8, 3, 3, 4, 0xf6adc8); IA.R(g, 26, 5, 3, 3, 0xfff0b0); }
    IA.outlinePx(o, 0x102420);
    return { c: o.c, ax: 20, ay: 25 };
  }
  function artRubble() {
    var o = IA.cnv(26, 14), g = o.g;
    ell(g, 8, 9, 7, 4, 0x7c8292); ell(g, 7, 8, 5, 2, 0x969cac); ell(g, 18, 8, 6, 4, 0x6e7484); ell(g, 17, 7, 4, 2, 0x8d92a0); ell(g, 13, 11, 5, 2, 0x56402a); IA.R(g, 4, 5, 3, 2, 0x4f8a48); IA.R(g, 16, 4, 3, 2, 0x6aa856);
    IA.outlinePx(o, 0x202636);
    return { c: o.c, ax: 13, ay: 12 };
  }

  // ---------- ground: a sunken stone courtyard ringed by grass ----------
  var GROUND = null;
  function paintGround() {
    if (GROUND) return GROUND;
    var W = BOUNDS.w / 2, H = BOUNDS.h / 2, o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data, mat = new Uint8Array(W * H);
    var X0 = (BOUNDS.x - OX) / 2, Y0 = (BOUNDS.y - OY) / 2, px, py, col, m;
    var G = [0x17402c, 0x205234, 0x2b663a, 0x3a7c3e, 0x549446], ST = [0x6e7484, 0x7c8292, 0x8d92a0, 0x969cac];
    for (py = 0; py < H; py++) for (px = 0; px < W; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, hp = IA.h2(px, py);
      var edge = 0.55 + (IA.fbm(u * 0.9, v * 0.9) - 0.5) * 1.6;
      var inside = u > 2.6 + edge * 0.3 && u < 18.2 - edge * 0.3 && v > 2.2 + edge * 0.3 && v < 15.8 - edge * 0.3;
      if (inside) {
        var tu = Math.floor(u * 1.6), tv = Math.floor(v * 1.6), fu = u * 1.6 - tu, fv = v * 1.6 - tv, th = IA.h2(tu * 7 + 3, tv * 5 + 1);
        var moss = IA.fbm(u * 0.8 + 11, v * 0.8 + 3);
        if (fu < 0.07 || fv < 0.07) col = 0x3a3e4a;
        else { col = ST[clamp(Math.floor(th * 4 + (hp < 0.08 ? 1 : 0)), 0, 3)]; if (moss > 0.56 + th * 0.12) col = [0x3f7a42, 0x4f8a48, 0x2c6c3e][(hp * 3) | 0]; if (hp > 0.97) col = 0xb4b8c4; }
        m = 2;
      } else {
        var gi = 1.6 + (IA.fbm(u * 0.55 + 4, v * 0.55 + 8) - 0.5) * 4.2 + (hp < 0.1 ? 1 : hp < 0.2 ? -1 : 0);
        col = G[clamp(Math.round(gi), 0, 4)];
        var f = IA.h2(px >> 1, py >> 1);
        if (f < 0.006) col = [0xfff0b0, 0xb694ee, 0xf6adc8, 0xe8f0ff][(hp * 4) | 0]; else if (f > 0.985) col = hp < 0.5 ? 0x8a6a34 : 0x6a5a2a;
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
  Garden._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; runZone(z); return z.id; };
  Garden._zones = function () { return S.zones; };

  function egg(id) { safe('egg', function () { if (S.opts.onEgg) S.opts.onEgg(id); if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); }); }
  function sight(id) { safe('sight', function () { if (S.opts.onSight) S.opts.onSight(id); }); }
  function pose(c, alt, ms) { c.img.setTexture(alt ? c.k1 : c.k0); c.t = alt ? ms || 2600 : 0; }
  function creature(id, P0, P1, gx, gy, sh) {
    var k0 = 'ga-' + id + '-0', k1 = 'ga-' + id + '-1', im = put(id + '-0', P0, gx, gy);
    tex(k1, P1.c); if (sh !== false) shadow(gx + 0.15, gy, 56, 22);
    return { img: im, k0: k0, k1: k1, n: 0, t: 0, x: im.x, y: im.y };
  }

  // ---------- build ----------
  function buildGround() {
    var G = paintGround(), sc = S.scene, r = IA.rng(15);
    reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('ga-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    var w = IA.cnv(G.w, G.h), id = w.g.createImageData(G.w, G.h), d = id.data;
    for (var yy = 0; yy < G.h; yy++) for (var xx = 0; xx < G.w; xx++) {
      var m = G.mat[yy * G.w + xx], h = IA.h2(xx * 3, yy * 5); if (h > (m === 2 ? 0.55 : 0.82)) continue;
      var q = (yy * G.w + xx) * 4; d[q] = 232; d[q + 1] = 240; d[q + 2] = 252; d[q + 3] = 225;
    }
    w.g.putImageData(id, 0, 0);
    S.snow.push(reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('ga-snow', w.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground + 1)));
  }
  function hidesPlayfield(p) {
    for (var u = 0.5; u <= COLS - 0.5; u += 1) for (var v = 0.5; v <= ROWS - 0.5; v += 1) {
      var c = iso(u, v);
      if (Math.abs(c.x - p.x) < 84 && c.y < p.y + 6 && c.y > p.y - 232) return true;
    }
    return false;
  }
  function buildTrees() {
    var r = IA.rng(88), x, y, fern = art('fern', function () {
      var o = IA.cnv(40, 26), g = o.g;
      [[-18, 3], [-15, -8], [-8, -15], [0, -19], [8, -15], [15, -8], [18, 3]].forEach(function (f, j) {
        for (var k = 1; k <= 14; k++) { var t = k / 14, px = 20 + f[0] * t, py = 22 + f[1] * t + (f[1] < 0 ? 5 * t * t : 0), w = Math.round(4 * (1 - t)) + 1; IA.R(g, px - w / 2, py, w, 2, LEAF[2 + (j % 2)]); IA.R(g, px, py, 1, 1, LEAF[4]); }
      });
      IA.outlinePx(o, 0x102420);
      return { c: o.c, ax: 20, ay: 23 };
    });
    for (var e = 0; e < 80; e++) { var side = e % 2, along = r() * 22 - 2, off = (side ? COLS : ROWS) + 0.6 + r() * 4, ex = side ? off : along, ey = side ? along : off, fm = put('fern', fern, ex, ey); if (r() < 0.5) fm.setFlipX(true); S.leafy.push(fm); }
    for (y = -9; y <= ROWS + 8; y += 2) for (x = -9; x <= COLS + 8; x += 2) {
      var gx = x + (r() - 0.5) * 1.3, gy = y + (r() - 0.5) * 1.3;
      if (gx > 0.8 && gx < COLS - 1.5 && gy > 0.8 && gy < ROWS - 1.5) continue;
      var p = iso(gx, gy);
      if (hidesPlayfield(p)) continue;
      if (p.x < BOUNDS.x - 60 || p.x > BOUNDS.x + BOUNDS.w + 60 || p.y < BOUNDS.y - 20 || p.y > BOUNDS.y + BOUNDS.h + 220) continue;
      var n = (r() * 3) | 0, T = art('tree' + n, function () { return K.tree(51 + n * 13); }), im = put('tree' + n, T, gx, gy);
      if (r() < 0.5) im.setFlipX(true);
      S.leafy.push(im); shadow(gx + 0.5, gy + 0.2, 150, 60);
    }
  }
  function buildThings() {
    var i, p, sc = S.scene;
    L.pillars.forEach(function (q, j) { var P = art('pillar' + j, function () { return K.pillar(q[2], q[3]); }); put('pillar' + j, P, q[0], q[1]); shadow(q[0] + 0.2, q[1], 60, 24);
      var a = iso(q[0], q[1]); zone('pillar-' + j, a.x, a.y - q[2], 40, q[2] * 2, { label: 'Old pillar', pri: 2, lines: ['A pillar from a garden pavilion. The roof is long gone. The pillar still stands to attention, just in case.', 'Scratched low down: "THIS WAY TO THE ROSES. (NO ROSES.)"'] }); });
    var Hd = [0, 1, 2].map(function (n) { return art('hedge' + n, function () { return artHedge(n); }); });
    L.hedges.forEach(function (h, j) { put('hedge' + (j % 3), Hd[j % 3], h[0], h[1]); S.leafy.push(S.objs[S.objs.length - 1]); var a = iso(h[0], h[1]); zone('hedge-' + j, a.x, a.y - 14, 56, 40, { label: j % 4 === 0 ? 'Hedge' : '', pri: 1, lines: ['A hedge from a maze nobody finished. It is still, technically, a maze, if you are small enough.', 'The hedge is trimmed on one side and wild on the other. It cannot decide what it wants to be.'] }); });
    var Rb = art('rubble', artRubble); L.rubble.forEach(function (q) { put('rubble', Rb, q[0], q[1]); });
    // the door back to the Old Wood
    var D = art('door', K.doorOpen), dp = iso(L.door.gx, L.door.gy); put('door', D, L.door.gx, L.door.gy);
    S.doorGlow = glow(dp.x, dp.y - 60, 80, 80, '170,255,200', depth(L.door.gx, L.door.gy) + 2);
    zone('door', dp.x, dp.y - 66, 110, 130, { label: 'Stone door · back to the Old Wood', pri: 6, act: function () { Garden.leave(); } });
    // the fountain
    var F0 = art('fountain0', function () { return artFountain(false); }), F1 = art('fountain1', function () { return artFountain(true); }), fp = iso(L.fountain.gx, L.fountain.gy);
    S.fountain = put('fountain0', F0, L.fountain.gx, L.fountain.gy); tex('ga-fountain1', F1.c); shadow(L.fountain.gx + 0.2, L.fountain.gy + 0.2, 150, 60);
    S.fountainGlow = glow(fp.x, fp.y - 22, 130, 90, '120,200,255');
    S.fountainZone = zone('fountain', fp.x, fp.y - 26, 110, 70, { label: 'Fountain', pri: 3, act: fountainTap });
    // the statue
    var St = art('statue', artStatue), sp = iso(L.statue.gx, L.statue.gy); put('statue', St, L.statue.gx, L.statue.gy); shadow(L.statue.gx + 0.2, L.statue.gy, 70, 28);
    zone('statue', sp.x, sp.y - 54, 48, 100, { label: 'Mossy statue', pri: 5, act: function (z) { zsay(z, 'A stone gardener with a stone watering can. Its mossy hat has a nest in it, and the nest has an egg in it. A very small bird, wearing a leaf, glares at you.'); egg('garden-statue-hat'); } });
    // the buried hall and its doormat
    var Hl = art('hall', artHall), hp = iso(L.hall.gx, L.hall.gy); put('hall', Hl, L.hall.gx, L.hall.gy);
    zone('hall', hp.x, hp.y - 46, 140, 100, { label: 'Buried hall', pri: 2, lines: ['A great hall, sunk to its windows in earth and roots. A dark doorway waits in the middle, politely.', 'From inside: a faint drip, drip, and what sounds like someone clearing their throat to begin a very long speech.', 'The doorway is blocked a few steps in by a heap of old stone. Whatever is beyond is for another day.'] });
    var Mt = art('mat', artMat), mp = iso(L.mat.gx, L.mat.gy); put('mat', Mt, L.mat.gx, L.mat.gy, DEPTH.decal + 3);
    zone('mat', mp.x, mp.y - 6, 60, 36, { label: 'Doormat', pri: 5, act: function (z) { zsay(z, 'A doormat poking out of the earth. It says "WELCOME" in worn letters, and under it, smaller: "(PLEASE DIG)." You have never felt so invited, or so unqualified.'); egg('garden-hall-doormat'); } });
    // the stair down to the flooded cellar
    var Sr = art('stairs', artStairs), stp = iso(L.stairs.gx, L.stairs.gy); put('stairs', Sr, L.stairs.gx, L.stairs.gy, DEPTH.decal + 3);
    zone('stairs', stp.x, stp.y - 14, 80, 50, { label: 'Stair down', pri: 3, lines: ['A stair going down into dark water. Something below hums. It is a low, thoughtful, ancient hum, like a kettle that has been boiling for centuries.', 'The bottom step is wet. The one below that is wetter. You get the idea.'] });
  }
  function fountainTap(z) {
    if (S.fill > 0 && S.night > 0.5) { zsay(z, 'The water is still, silver and full. In it: the Old Wood, the stars, and your face wearing a tiny crown made of moonlight.'); egg('garden-fountain-wish'); return; }
    if (S.fill > 0) return zsay(z, 'The fountain is full, and gurgling with pride. The water will go back to sleep at dawn.');
    zsay(z, S.night > 0.5 ? 'A dry basin. A faint splash comes from somewhere. A newt on the rim looks very, very expectant.' : 'A dry fountain, patient and mossy. A newt sits on the rim, waiting for something to happen to the water.');
  }
  function buildCreatures() {
    var wd = creature('warden', artWarden(false), artWarden(true), L.warden.gx, L.warden.gy); S.warden = wd;
    zone('warden', wd.x, wd.y - 30, 56, 70, { label: 'Moss Warden', pri: 5, act: function (z) {
      sight('moss-warden');
      if (wd.t > 0) return;
      wd.n++;
      if (wd.n % 3 === 0) { pose(wd, true, 4200); egg('garden-warden-trim'); zsay(z, 'Snip, snip, snip. The Warden trims itself into a perfect cube, sees you watching and blushes bright pink all over.'); }
      else zsay(z, wd.n % 3 === 1 ? 'The Moss Warden snips at a leaf, then at another, then at one of its own. "Tidy," it rustles. It has no idea it is a hedge.' : 'It trims a little more. The shears look tired. The Warden does not.'); } });
    var nt = creature('newt', artNewt(false), artNewt(true), L.newt.gx, L.newt.gy, false); S.newt = nt;
    zone('newt', nt.x, nt.y - 12, 44, 34, { label: 'Fountain Newt', pri: 6, act: function (z) {
      sight('fountain-newt');
      if (nt.t > 0) return;
      if (S.night > 0.5 && S.fill <= 0) { S.fill = 1; pose(nt, true, 3200); egg('garden-newt-splash'); zsay(z, 'The newt does a tiny, serious dive. SPLASH! Clear water springs up from the old pipes and fills the whole fountain. Applause, from one newt.'); }
      else if (S.fill > 0) zsay(z, 'The newt floats in the water, quite smug. "My fountain," its expression says. It does not say it. It is a newt.');
      else { pose(nt, true, 1800); zsay(z, 'The newt dives off the rim with great confidence into a bone-dry basin. It lies there, quite comfortable. "After dark," it seems to say, "ask me properly."'); } } });
    var mt = creature('moth', artMoth(false), artMoth(true), L.moth[0][0], L.moth[0][1], false); S.moth = mt; mt.leg = 0; mt.u = 0; mt.guide = 0; mt.gx = L.moth[0][0]; mt.gy = L.moth[0][1];
    mt.glow = glow(mt.x, mt.y, 70, 70, '255,230,140');
    mt.zone = zone('moth', mt.x, mt.y - 26, 56, 56, { label: 'Lantern Moth', pri: 7, act: function (z) {
      sight('lantern-moth');
      if (mt.guide > 0) return;
      mt.n++;
      if (mt.n % 2 === 1) zsay(z, 'The moth waves its little lantern at you, then flutters off a few steps, then waits. It wants you to follow it.');
      else { mt.guide = 1; mt.u = 0; mt.from = { x: mt.gx, y: mt.gy }; zsay(z, 'It sets off towards the buried hall, very sure of itself.'); } } });
  }
  function buildFx() {
    var sc = S.scene, r = IA.rng(6), i, p;
    var sh = tex('ga-shaft', art('shaft', K.shaft));
    S.shafts = [[5, 13], [10, 5], [14, 11], [8, 9], [16, 8]].map(function (q) { var a = iso(q[0], q[1]); return reg(sc.add.image(a.x, a.y - 150, sh).setDisplaySize(70, 360).setAngle(22).setBlendMode(BM('ADD')).setDepth(DEPTH.shaft)); });
    S.moss = [];
    for (i = 0; i < 40; i++) { p = iso(1 + r() * 18, 1 + r() * 16); S.moss.push({ img: glow(p.x, p.y, 12 + r() * 14, 8 + r() * 8, r() < 0.6 ? '110,255,200' : '150,170,255', DEPTH.decal + 4), ph: r() * 6.283 }); }
    S.motes = [];
    for (i = 0; i < 22; i++) { p = iso(r() * 20, r() * 18); S.motes.push({ img: glow(p.x, p.y - 20 - r() * 60, 8, 8, '255,240,150'), x: p.x, y: p.y - 20 - r() * 60, ph: r() * 6.283, sp: 0.0004 + r() * 0.0006 }); }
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
  Garden.install = function (scene, opts) {
    if (S.installed) return Garden;
    IA = GW.IslandArt;
    if (!scene || !scene.add || !IA || !GW.Forest || !GW.Forest.kit) { warn('install skipped'); return Garden; }
    K = GW.Forest.kit(); ell = K.ell; LEAF = K.LEAF;
    S.installed = true; S.scene = scene; S.opts = opts || {};
    S.getTime = S.opts.getTime || function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    S.objs = []; S.zones = []; S.leafy = []; S.snow = []; ART = {}; S.fill = 0;
    safe('ground', buildGround); safe('trees', buildTrees); safe('things', buildThings); safe('creatures', buildCreatures); safe('fx', buildFx);
    safe('input', installInput);
    setVisibleAll(false);
    S.ready = true;
    return Garden;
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
  }
  function swapIn() {
    var cam = S.scene.cameras.main, a = iso(L.door.gx + 3.4, L.door.gy - 2.4);
    if (S.active) return;
    S.active = true;
    setVisibleAll(true); dayState(); moveGrade(true);
    cam.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.w, BOUNDS.h);
    cam.centerOn(a.x, a.y - 20);
    applySeason(); amb('forest');
    if (S.opts.onInfo) S.opts.onInfo({ id: 'garden', name: 'The Sunken Garden', role: 'Behind the stone door in the Old Wood', activity: 'You step through the door. Old paving, old hedges, and a very patient quiet.' });
  }
  function swapOut() {
    if (!S.active) return;
    S.active = false; setHover(null);
    if (S.tip) { safe('tip', function () { S.tip.destroy(); }); S.tip = null; }
    setVisibleAll(false); moveGrade(false); amb(null);
    safe('backToWood', function () { if (GW.Forest && GW.Forest.resume) GW.Forest.resume(); });
  }
  function transition(swap) {
    var cam = S.scene.cameras.main, done = false;
    S.moving = true;
    function go() { if (done) return; done = true; safe('swap', swap); safe('fadeIn', function () { if (cam.fadeIn) cam.fadeIn(650, 0, 0, 0); }); root.setTimeout(function () { S.moving = false; }, 500); }
    if (!cam.fadeOut) return go();
    safe('fadeOut', function () { cam.fadeOut(300, 0, 0, 0, function (c, pr) { if (pr >= 1) go(); }); });
    root.setTimeout(go, 520);
  }
  Garden.enter = function (o) {
    if (!S.ready || S.active || S.moving) return false;
    if (o && o.fade === false) { swapIn(); return true; }
    transition(swapIn); return true;
  };
  Garden.leave = function (o) {
    if (!S.ready || !S.active || S.moving) return false;
    if (o && o.fade === false) { swapOut(); return true; }
    transition(swapOut); return true;
  };

  Garden.update = function (time, delta) {
    if (!S.ready || !S.active) return;
    safe('update', function () {
      var dt = Math.min(100, delta || 16), n, p;
      dayState(); n = S.night;
      if (!S.lastSeason || time - S.lastSeason > 1000) { S.lastSeason = time; applySeason(); }
      S.shafts.forEach(function (s, j) { s.setAlpha((1 - n) * (0.3 + 0.12 * Math.sin(time * 0.0005 + j * 2)) * (1 - 0.4 * S.dusk)); });
      S.moss.forEach(function (m) { m.img.setAlpha(n * (0.45 + 0.35 * Math.sin(time * 0.0014 + m.ph))); });
      S.motes.forEach(function (m) { m.img.setPosition(m.x + Math.sin(time * m.sp + m.ph) * 34, m.y + Math.cos(time * m.sp * 1.7 + m.ph) * 18).setAlpha((n + 0.5 * S.dusk) * Math.max(0, Math.sin(time * 0.002 + m.ph * 3)) * 0.8); });
      S.doorGlow.setAlpha(0.35 + 0.25 * n + 0.1 * Math.sin(time * 0.002));
      // the fountain fills at night and drains at dawn
      if (n <= 0.5 && S.fill > 0) S.fill = Math.max(0, S.fill - dt / 3000);
      S.fountain.setTexture(S.fill > 0.4 ? 'ga-fountain1' : 'ga-fountain0');
      S.fountainGlow.setAlpha(S.fill > 0.4 ? (0.25 + 0.3 * n) * (0.8 + 0.2 * Math.sin(time * 0.003)) : 0);
      // creatures
      [S.warden, S.newt, S.moth].forEach(function (c) { if (c.t > 0) { c.t -= dt; if (c.t <= 0) pose(c, false); } });
      S.newt.img.y = S.newt.y + Math.round(Math.sin(time * 0.003)) * 1;
      var mt = S.moth, gx, gy;
      if (mt.guide > 0) {                                           // led off towards the hall, then forgets and flutters back
        mt.u += dt / 4200;
        if (mt.u < 1) { var k = mt.u * mt.u * (3 - 2 * mt.u); gx = mt.from.x + (L.mothFar[0] - mt.from.x) * k; gy = mt.from.y + (L.mothFar[1] - mt.from.y) * k; }
        else if (mt.u < 1.6) { var a = (mt.u - 1) * 14; gx = L.mothFar[0] + Math.cos(a) * 0.6; gy = L.mothFar[1] + Math.sin(a) * 0.6; if (!mt.said) { mt.said = true; egg('garden-moth-lost'); say(iso(gx, gy).x, iso(gx, gy).y - 60, 'The moth stops. Looks about. Spins in a circle. "...Where was I going?" It has forgotten, entirely.'); } }
        else { var k2 = clamp((mt.u - 1.6) / 0.9, 0, 1); gx = L.mothFar[0] + (L.moth[0][0] - L.mothFar[0]) * k2; gy = L.mothFar[1] + (L.moth[0][1] - L.mothFar[1]) * k2; if (mt.u >= 2.5) { mt.guide = 0; mt.said = false; mt.leg = 0; mt.lt = 0; } }
      } else {
        mt.lt = (mt.lt || 0) + dt / 5200; if (mt.lt >= 1) { mt.lt = 0; mt.leg = (mt.leg + 1) % L.moth.length; }
        var A = L.moth[mt.leg], B = L.moth[(mt.leg + 1) % L.moth.length], kk = mt.lt * mt.lt * (3 - 2 * mt.lt);
        gx = A[0] + (B[0] - A[0]) * kk; gy = A[1] + (B[1] - A[1]) * kk;
      }
      mt.gx = gx; mt.gy = gy; p = iso(gx, gy);
      var bob = Math.sin(time * 0.004) * 6;
      mt.img.setPosition(p.x, p.y - 38 + bob).setDepth(depth(gx, gy) + 40).setTexture(Math.floor(time / 180) % 2 && mt.t <= 0 ? mt.k1 : mt.k0);
      mt.glow.setPosition(p.x, p.y - 18 + bob).setAlpha(0.35 + 0.45 * n + 0.1 * Math.sin(time * 0.01));
      moveZone(mt.zone, p.x, p.y - 38 + bob);
    });
  }
  Garden._state = function () { return S; };
})();
