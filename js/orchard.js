/* Griffinwood Village - js/orchard.js  (v28)  Applecross Hill: the orchard and the windmill, beyond the Quay farm
 * A small map drawn far off in the same Phaser scene (world x offset +48000). Reached by the apple cart at the bottom of the Quay farm (v28.1; it was a field gate)
 * (js/northvillage.js) and left the same way. Its pictures are painted the first time you go, behind the fade.
 * Plain browser script; attaches GW.Orchard. Needs js/island-art.js, js/wood-art.js, js/orchard-art.js. All art, names and jokes are original.
 *
 * API: install(scene, { getTime, isFound(id), onEgg(id), onSight(id), onInfo(info) }), update(time, delta), enter() / leave() / active() / ready(),
 *      isHome(t) (is Mabel indoors? shared with the mill interior), millRunning(), clear() (Reset)
 * The windmill puzzle: wake the dormouse asleep in the gears, unfurl all four sails, then release the brake lever while the breeze is blowing
 * (dandelion seeds drift across the hill; rain or fog always counts). Once started it turns for good (localStorage 'griffinwood-mill-v1' = 'on').
 * Mabel Hopkirk, the miller: in the mill in the morning, picking apples at midday (sweeping in winter), in her garden in the afternoon,
 * on the bench by the pond in the evening, asleep upstairs at night.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Orchard = (GW.Orchard = GW.Orchard || {});
  var COLS = 22, ROWS = 20, OX = 48000, OY = 0, KEY = 'griffinwood-mill-v1';
  var IA = null, WA = null, OA = null;
  var BOUNDS = { x: OX - 760, y: -330, w: 1500, h: 1040 };
  var DEPTH = { ground: -1100, snow: -1099, decal: -880, sshadow: -870, shadow: -450, petal: 600000, sky: -1200, pool: 900020, glow: 900100, tag: 950015 };

  function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
  function depth(gx, gy) { return (gx + gy) * 10; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Orchard]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }

  var L = {
    mill: { gx: 6, gy: 5 },
    lever: { gx: 7.55, gy: 6.65 },
    gate: { gx: 11, gy: 19.1 },
    path: [[11, 19.6], [10.6, 16], [9, 12.5], [7.4, 9.6], [6.2, 7.6]],
    toPond: [[9.6, 13.9], [7.2, 15.6]], toBeds: [[10.7, 17.3], [13.1, 15.8]], toStile: [[8.4, 11.4], [13.9, 12.1]],
    pond: { gx: 4.2, gy: 14.4 }, bench: { gx: 6.4, gy: 17.6 },
    beds: [[14.4, 14.6], [14.4, 16.7]],
    old: { gx: 10.2, gy: 2.7 },
    trees: [[11.6, 4.4], [14, 4.2], [16.4, 4.4], [18.8, 4.3], [12.2, 6.9], [14.6, 6.8], [17, 7.0], [19.3, 6.9], [11.4, 9.4], [13.8, 9.3], [16.3, 9.5], [18.7, 9.4]],
    fence: { gx: 10.6, gy: 11.4, len: 9.2, stile: 3.3 },
    ladder: { gx: 14.9, gy: 7.6 }, baskets: [[13.6, 7.9], [16.2, 10.2]],
    crow: [[16.4, 11.4], [19.2, 11.3], [12.6, 10.4], [17.6, 8.0]],
    hare: { home: [3.4, 9.6], hops: [[3.4, 9.6], [2.6, 11.6], [4.4, 10.8]], r: 2.9 },
    moon: { x: OX - 470, y: -150 }
  };
  // Mabel's walking network: every stop's route from her door (she always goes out through the door and the hill path)
  var DOOR = [6.15, 7.45];
  var ROUTES = {
    door: [DOOR],
    pick: [DOOR, [7.4, 9.6], [8.4, 11.4], [13.9, 12.15], [14.1, 10.9], [14.3, 8.2]],
    garden: [DOOR, [7.4, 9.6], [8.4, 11.4], [9, 12.5], [10.6, 16], [10.7, 17.3], [13.1, 15.8]],
    bench: [DOOR, [7.4, 9.6], [8.4, 11.4], [9, 12.5], [9.6, 13.9], [7.2, 15.6], [6.45, 17.15]],
    sweep: [DOOR, [7.4, 9.6], [8.6, 11.8]]
  };
  Orchard.layout = L;

  var S = { active: false, ready: false, opts: {}, night: 0, dusk: 0, t: 0.3, objs: [], zones: [] };
  Orchard.active = function () { return !!S.active; };
  Orchard.ready = function () { return !!S.ready; };
  function savedOn() { try { return localStorage.getItem(KEY) === 'on'; } catch (e) { return false; } }
  Orchard.millRunning = function () { return !!(S.mill ? S.mill.on : savedOn()); };
  Orchard.clear = function () { try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ } if (S.mill) { S.mill.on = false; S.mill.mouse = false; S.mill.sails = [false, false, false, false]; } };

  // ---------- Mabel's day (shared with the mill interior) ----------
  function season() { try { return (GW.Season && GW.Season.get && GW.Season.get()) || 'spring'; } catch (e) { return 'spring'; } }
  function plan(t) {
    t = tm(t);
    if (t >= 0.8 || t < 0.24) return { at: 'home', act: 'Asleep upstairs in the mill', home: true };
    if (t < 0.4) return { at: 'home', act: 'Working in the mill', home: true };
    if (t < 0.55) return season() === 'winter' ? { at: 'sweep', act: 'Sweeping snow off the hill path', anim: 'sweep' } : { at: 'pick', act: 'Picking apples in the orchard', anim: 'wave' };
    if (t < 0.68) return { at: 'garden', act: 'Tending her garden', anim: 'sweep' };
    return { at: 'bench', act: 'Resting on the bench by the pond', anim: 'sit' };
  }
  Orchard.isHome = function (t) { return !!plan(t == null ? S.t : t).home; };
  Orchard.plan = plan;

  // ---------- drawing helpers ----------
  function reg(o) { S.objs.push(o); return o; }
  function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function tex(key, canvas) {
    var sc = S.scene;
    if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, canvas); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
    return key;
  }
  function putAt(key, P, x, y, d) { return reg(S.scene.add.image(x, y, tex('or-' + key, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(d)); }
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
    var key = radial('or-glow-' + rgb.replace(/,/g, '-'), 64, [[0, 'rgba(' + rgb + ',0.9)'], [0.45, 'rgba(' + rgb + ',0.35)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(d == null ? DEPTH.glow : d));
  }
  function pool(x, y, w, h, rgb) {
    var key = radial('or-pool-' + rgb.replace(/,/g, '-'), 128, [[0, 'rgba(' + rgb + ',0.55)'], [0.5, 'rgba(' + rgb + ',0.2)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setAlpha(0));
  }
  function shadow(gx, gy, w, h) {
    var key = radial('or-shadow', 96, [[0, 'rgba(10,24,24,0.6)'], [0.6, 'rgba(10,24,24,0.3)'], [1, 'rgba(10,24,24,0)']]);
    var p = iso(gx, gy); return reg(S.scene.add.image(p.x, p.y, key).setDisplaySize(w, h || w * 0.45).setDepth(DEPTH.shadow));
  }

  // ---------- ground: a grassy hill, lighter towards the top, with the hill path and a trodden ring round the mill ----------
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
    var W = BOUNDS.w / 2, H = BOUNDS.h / 2, o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data, mask = new Uint8Array(W * H);
    var X0 = (BOUNDS.x - OX) / 2, Y0 = (BOUNDS.y - OY) / 2, px, py, col;
    var G = [0x2a5a2e, 0x356e34, 0x43843a, 0x56984a, 0x6aac56, 0x84c068];
    for (py = 0; py < H; py++) for (px = 0; px < W; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, hp = IA.h2(px, py), m = 0;
      var pd = Math.min(segDist(u, v, L.path), segDist(u, v, L.toPond), segDist(u, v, L.toBeds), segDist(u, v, L.toStile));
      var md = Math.hypot(u - L.mill.gx, v - L.mill.gy), hill = 1 - clamp(md / 9, 0, 1);
      var gi = 1.6 + hill * 2.2 + (IA.fbm(u * 0.5 + 4, v * 0.5 + 8) - 0.5) * 2.4 + (hp < 0.1 ? 0.8 : hp < 0.2 ? -0.8 : 0);
      var de = Math.min(u + 1, v + 1, COLS - u, ROWS - v); if (de < 2) gi -= (2 - de) * 0.8;
      col = G[clamp(Math.round(gi), 0, 5)];
      if (Math.floor((u - 10.5) / 2.4 * 2) % 2 === 0 && u > 10.4 && u < 20 && v > 3 && v < 11) col = G[clamp(Math.round(gi + 0.6), 0, 5)];   // mown stripes in the orchard
      var f = IA.h2(px >> 1, py >> 1);
      if (f < 0.012) col = [0xfff0b0, 0xffffff, 0xf6adc8, 0xffd84a][(hp * 4) | 0]; else if (f > 0.99) col = 0x8a6a34;
      if (md < 1.9 && md > 1.3) { col = hp < 0.5 ? 0x8a7a58 : 0x9a8a64; m = 1; }                                  // a trodden ring round the footing
      if (pd < 0.42 + (IA.fbm(u * 3, v * 3) - 0.5) * 0.25) { col = hp < 0.15 ? 0x7a6040 : hp > 0.9 ? 0xb89a6a : IA.fbm(u * 2, v * 2) > 0.5 ? 0x9c7e52 : 0x8c6e46; m = 1; }
      var k = (py * W + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255; mask[py * W + px] = m;
    }
    o.g.putImageData(id, 0, 0);
    GROUND = { c: o.c, mask: mask, w: W, h: H };
    return GROUND;
  }
  function buildGround() {
    var G = paintGround(), sc = S.scene;
    // sky above the hill (shown where nothing else is drawn): a soft gradient that the night grade darkens
    reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('or-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    var w = IA.cnv(G.w, G.h), id = w.g.createImageData(G.w, G.h), d = id.data;
    for (var y = 0; y < G.h; y++) for (var x = 0; x < G.w; x++) { if (IA.h2(x * 3, y * 5) > (G.mask[y * G.w + x] ? 0.5 : 0.86)) continue; var q = (y * G.w + x) * 4; d[q] = 232; d[q + 1] = 240; d[q + 2] = 252; d[q + 3] = 225; }
    w.g.putImageData(id, 0, 0);
    S.snow.push(reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('or-snow', w.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.snow)));
  }

  // ---------- zones, tooltips (same pattern as the Old Wood) ----------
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
  Orchard._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; runZone(z); return z.id; };
  Orchard._zones = function () { return S.zones; };
  function cyc(arr, o) { var t = arr[o.n % arr.length]; o.n++; return t; }
  function egg(id) { safe('egg', function () { if (S.opts.onEgg) S.opts.onEgg(id); if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); }); }
  function sight(id) { safe('sight', function () { if (S.opts.onSight) S.opts.onSight(id); }); }
  function sfx(n) { safe('sfx', function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx(n); }); }

  // ---------- build: the wood round the edge ----------
  function hidesPlayfield(p) {
    for (var u = 0.5; u <= COLS - 0.5; u += 1) for (var v = 0.5; v <= ROWS - 0.5; v += 1) {
      var c = iso(u, v);
      if (Math.abs(c.x - p.x) < 84 && c.y < p.y + 6 && c.y > p.y - 232) return true;
    }
    return false;
  }
  function under(key, make, gx, gy, flip) { var im = put(key, make(), gx, gy); if (flip) im.setFlipX(true); S.leafy.push(im); return im; }
  function buildEdges() {
    var r = IA.rng(301), x, y, e;
    for (e = 0; e < 120; e++) {
      var side = e % 2, along = r() * 25 - 2.5, off = (side ? COLS : ROWS) + 0.3 + r() * 4.4, ex = side ? off : along, ey = side ? along : off, k = r(), n = (r() * 3) | 0;
      if (Math.abs(ex - L.gate.gx) < 1.6 && ey > ROWS - 1) continue;
      if (k < 0.4) under('fern' + n, function () { return WA.fern(n + 7); }, ex, ey, r() < 0.5);
      else if (k < 0.7) under('bush' + n, function () { return WA.bush(n + 8, n === 2); }, ex, ey, r() < 0.5);
      else if (k < 0.92) under('flow' + n, function () { return WA.flowers(n + 1); }, ex, ey, r() < 0.5);
      else under('rock' + n, function () { return WA.rock(n + 20, false); }, ex, ey, r() < 0.5);
    }
    var KIND = ['oak', 'beech', 'birch', 'oak', 'pine'];
    for (y = -9; y <= ROWS + 8; y += 2) for (x = -9; x <= COLS + 8; x += 2) {
      var gx = x + (r() - 0.5) * 1.3, gy = y + (r() - 0.5) * 1.3;
      if (gx > -0.4 && gx < COLS - 0.6 && gy > -0.4 && gy < ROWS - 0.6) continue;
      var p = iso(gx, gy);
      if (hidesPlayfield(p)) continue;
      if (p.x < BOUNDS.x - 60 || p.x > BOUNDS.x + BOUNDS.w + 60 || p.y < BOUNDS.y + 60 || p.y > BOUNDS.y + BOUNDS.h + 220) continue;
      var kind = KIND[(r() * KIND.length) | 0], v = (r() * 2) | 0, small = r() < 0.35;
      var im = put('tree-' + kind + v + (small ? 's' : ''), WA.tree(kind, 41 + v * 7 + kind.length, small ? 0.82 : 1), gx, gy);
      if (r() < 0.5) im.setFlipX(true);
      S.leafy.push(im); shadow(gx + 0.5, gy + 0.2, kind === 'pine' ? 110 : 150, kind === 'pine' ? 44 : 60);
    }
  }

  // ---------- build: the orchard, garden, pond ----------
  var SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  var TREE_LINES = {
    spring: ['An apple tree in full blossom. Bees are going round it in an orderly queue.', 'Petals drift down onto your shoulders. The tree is not crying. It is just very pleased.'],
    summer: ['Small green apples, not ready yet. They look as though they are trying very hard.', 'Shade, a breeze, and the hum of the windmill. A good tree for doing nothing under.'],
    autumn: ['Red apples, ready to pick. One falls, bonks the grass, and rolls off looking embarrassed.', 'The branches are heavy with fruit. Mabel says this tree "always overdoes it".'],
    winter: ['Bare branches with snow on every twig. One forgotten apple still hangs on, out of stubbornness.', 'The tree is asleep. You can tell, because it is not doing anything at all, very peacefully.']
  };
  function buildOrchard() {
    S.trees = [];
    var all = [[L.old.gx, L.old.gy, true]].concat(L.trees.map(function (t) { return [t[0], t[1], false]; }));
    all.forEach(function (t, j) {
      var keys = SEASONS.map(function (s) { var P = OA.appleTree(s, j + 1, t[2]); return { k: tex('or-apple-' + s + (j + 1), P.c), P: P }; });
      var P0 = keys[0].P, p = iso(t[0], t[1]);
      var im = reg(S.scene.add.image(p.x, p.y, keys[0].k).setOrigin(P0.ax / P0.c.width, P0.ay / P0.c.height).setScale(2).setDepth(depth(t[0], t[1]) + 1));
      shadow(t[0] + 0.3, t[1] + 0.1, t[2] ? 150 : 120, t[2] ? 56 : 46);
      var wf = put('wind' + (j % 3), OA.windfalls(j % 3 + 1), t[0] + 0.5, t[1] + 0.4, DEPTH.decal + 2);
      S.trees.push({ img: im, keys: keys, gx: t[0], gy: t[1], wind: wf, old: t[2] });
      if (!t[2]) { var zq = zone('tree-' + j, p.x, p.y - 70, 90, 80, { label: j % 3 === 1 ? 'Apple tree' : '', pri: 1, act: function (z) { zsay(z, cyc(TREE_LINES[season()], z)); } }); }
    });
    var op = iso(L.old.gx, L.old.gy);
    zone('old-tree', op.x, op.y - 84, 120, 104, { label: 'Old Pippin, the oldest tree', pri: 2, act: oldTreeTap });
    // the fence along the front of the orchard, with its stile, and the autumn ladder and baskets
    var F = L.fence; put('fence', OA.fence(F.len, true, F.stile), F.gx, F.gy);
    var sp = iso(F.gx + F.stile, F.gy); zone('stile', sp.x, sp.y - 14, 60, 44, { label: 'The north stile · the Road North', pri: 5, act: function (z) {      // v37: over the stile to Mossback Rise
      var RT = GW.RoadTrip;
      try { if (GW.LazyIsles && GW.LazyIsles.ensure) GW.LazyIsles.ensure('road'); } catch (e) { /* built already */ }
      var H = GW.Hold;
      if (RT && H && H.visited && H.visited() && H.choice && GW.GateHall) {       // v41: the goat-cart can take you straight back up to the hold
        H.choice('\u2605 THE ROAD NORTH', 'Over the stile, a little cart is waiting, with three goats in hats. "The lake," says a sign, pointing up the road, "or the hold?" says another, pointing at the goats.', [
          ['The lake (Mossback Rise)', function () { if (RT.hopTo('Orchard', 'Mossback', 'Orchard>Mossback', 'orchard')) zsay(z, 'Over the stile and up the road to the pines.'); }],
          ['The hold (by goat-cart)', function () { if (RT.hopTo('Orchard', 'GateHall', 'Orchard>GateHall', 'cart')) zsay(z, 'Into the goat-cart. Up the mountain you go, very fast, a great deal of bleating.'); }]
        ]); return;
      }
      if (RT && GW.Mossback && GW.Mossback.ready && GW.Mossback.ready() && RT.hopTo('Orchard', 'Mossback', 'Orchard>Mossback', 'orchard')) { zsay(z, 'Over the stile. A new sign on the far side: "NORTH. MIND THE GOATS."'); return; }
      zsay(z, cyc(['A wooden stile over the orchard fence. The top step is worn smooth by a hundred years of "upsy-daisy".', 'Someone has carved on it: "SHEEP: NO. HARES: FINE. CROWS: WE KNOW WHAT YOU DID."'], S.stileN || (S.stileN = { n: 0 })));
    } });
    S.autumn = [put('ladder', OA.ladder(), L.ladder.gx, L.ladder.gy)].concat(L.baskets.map(function (b) { return put('basket', OA.basket(true), b[0], b[1]); }));
    S.notWinter = [S.autumn[0]];
    var bp = iso(L.baskets[0][0], L.baskets[0][1]); S.basketZone = zone('basket', bp.x, bp.y - 14, 40, 34, { label: 'Basket of apples', pri: 3, lines: ['A basket of apples, picked this morning. They smell like the whole of autumn in one go.', 'There is a tag on the handle: "FOR CIDER. NOT FOR CROWS. (THIS MEANS YOU.)"'] });
    // the garden beds
    S.beds = L.beds.map(function (b, j) {
      var keys = SEASONS.map(function (s) { var P = OA.bed(s, j + 1); return { k: tex('or-bed-' + s + j, P.c), P: P }; }), P0 = keys[0].P, p = iso(b[0], b[1]);
      var im = reg(S.scene.add.image(p.x, p.y, keys[0].k).setOrigin(P0.ax / P0.c.width, P0.ay / P0.c.height).setScale(2).setDepth(depth(b[0], b[1]) + 1));
      zone('bed-' + j, p.x, p.y - 8, 70, 36, { label: j ? '' : 'Mabel\'s garden', pri: 2, lines: j ? ['Beans, climbing their canes like they are late for something.', 'Carrots. You can tell from the leaves. Or they are very small trees.'] : ['Pumpkins in one bed, beans in the other, and a scarecrow made of a single sock on a stick.', 'A label in the soil: "MARROW (POSSIBLY A CUCUMBER, WE WILL SEE)".'] });
      return { img: im, keys: keys };
    });
    // the duck pond and the bench
    put('pond', OA.pond(), L.pond.gx, L.pond.gy, DEPTH.decal + 1);
    var pp = iso(L.pond.gx, L.pond.gy); zone('pond', pp.x, pp.y, 200, 90, { label: 'Duck pond', pri: 2, lines: ['A round pond with lily pads. A duck is asleep on one leg, on a lily pad, which is ambitious.', 'In the water: the windmill, upside down, turning the other way. Mabel says that one grinds pepper.', 'A frog says something rude and dives in before you can answer.'] });
    put('bench', OA.bench(), L.bench.gx, L.bench.gy); shadow(L.bench.gx, L.bench.gy, 60, 20);
    var bnp = iso(L.bench.gx, L.bench.gy); zone('bench', bnp.x, bnp.y - 14, 56, 36, { label: 'Bench', pri: 2, lines: ['A bench facing the pond. A little plaque: "FOR MABEL\'S FEET, WHICH HAVE EARNED IT."', 'From here you can see the whole hill, the windmill, and the Quay\'s chimneys beyond the trees.'] });
    // the apple cart back to the Quay (v28.1: it was a field gate)
    S.cart = put('cart', OA.appleCart(false, false), L.gate.gx, L.gate.gy); tex('or-cart-w', OA.appleCart(false, true).c); shadow(L.gate.gx + 0.1, L.gate.gy + 0.3, 90, 34);
    var gp = iso(L.gate.gx, L.gate.gy);
    zone('gate', gp.x, gp.y - 30, 100, 72, { label: 'Apple cart · back to the Quay', pri: 5, act: function () { Orchard.leave(); } });
    // sacks of flour by the mill steps
    put('sacks', OA.sacks(), L.mill.gx - 1.0, L.mill.gy + 2.0); var skp = iso(L.mill.gx - 1.0, L.mill.gy + 2.0);
    zone('sacks', skp.x, skp.y - 16, 46, 34, { label: 'Flour sacks', pri: 3, lines: ['Sacks of flour stamped with a red apple. One has a small dent in it shaped exactly like a sitting cat.', 'Mabel stacks them by size, then by mood. The bottom one is grumpy.'] });
  }
  function buildMeadow() {
    var r = IA.rng(777), placed = 0, tries = 0, all = L.trees.concat([[L.old.gx, L.old.gy]]);
    while (placed < 46 && tries < 1200) {
      tries++;
      var gx = 0.6 + r() * (COLS - 1.2), gy = 0.6 + r() * (ROWS - 1.2);
      if (Math.min(segDist(gx, gy, L.path), segDist(gx, gy, L.toPond), segDist(gx, gy, L.toBeds), segDist(gx, gy, L.toStile)) < 0.8) continue;
      if (Math.hypot(gx - L.mill.gx, gy - L.mill.gy) < 2.6 || Math.hypot(gx - L.pond.gx, gy - L.pond.gy) < 2.4) continue;
      if (gx > 9.8 && gx < 20.2 && gy > 1.6 && gy < 11.8) continue;                                    // the orchard keeps its mown grass
      if (all.some(function (t) { return Math.hypot(gx - t[0], gy - t[1]) < 1.2; })) continue;
      if (segDist(gx, gy, L.hare.hops.concat([L.hare.hops[0]])) < 0.8) continue;
      var p = iso(gx, gy), hit = false;
      for (var i = 0; i < S.zones.length && !hit; i++) { var z = S.zones[i]; if (/^tree-|^pond$/.test(z.id)) continue; if (p.x > z.x0 - 24 && p.x < z.x1 + 24 && p.y > z.y0 - 8 && p.y < z.y1 + 30) hit = true; }
      if (hit) continue;
      var k = r(), n = (r() * 3) | 0;
      if (k < 0.55) under('mflow' + n, function () { return WA.flowers(n + 3); }, gx, gy, r() < 0.5);
      else if (k < 0.8) under('mfern' + n, function () { return WA.fern(n + 2); }, gx, gy, r() < 0.5);
      else if (k < 0.92) under('mtoad' + (n % 2), function () { return WA.toadstools(n % 2 + 8); }, gx, gy, r() < 0.5);
      else under('mrock' + (n % 2), function () { return WA.rock(n + 40, false); }, gx, gy, r() < 0.5);
      placed++;
    }
  }
  var oldN = { n: 0 };
  function oldTreeTap(z) {
    if (season() === 'spring') { zsay(z, 'You touch the bark of Old Pippin. The whole tree shivers, and its blossom lifts off and swirls round you, settling into a big pink heart on the grass.'); S.swirl = 2600; egg('orchard-blossom-swirl'); return; }
    zsay(z, cyc(['Old Pippin, the oldest tree on the hill. Its trunk has a knot like a wink.', 'Mabel says Old Pippin was here before the windmill, before the Quay, and possibly before apples.', 'They say Old Pippin does something special in the spring. It is keeping very quiet about it.'], oldN));
  }

  // ---------- build: the windmill and its puzzle ----------
  var SAIL0 = 0;                                         // sails stand in a plus shape, so no tip sits over the door or the lever
  function buildMill() {
    var sc = S.scene, M = OA.mill(), mp = iso(L.mill.gx, L.mill.gy);
    S.millImg = put('mill', M, L.mill.gx, L.mill.gy); shadow(L.mill.gx + 0.3, L.mill.gy + 0.2, 220, 86);
    if (M.glow) { tex('or-mill-glow', M.glow); S.millGlow = reg(sc.add.image(mp.x, mp.y, 'or-mill-glow').setOrigin(M.ax / M.c.width, M.ay / M.c.height).setScale(2).setBlendMode(BM('ADD')).setDepth(DEPTH.glow - 40).setAlpha(0)); }
    S.hub = { x: mp.x + M.hub.x * 2, y: mp.y + M.hub.y * 2 };
    var dz = depth(L.mill.gx, L.mill.gy) + 3, bare = OA.sail(false), cloth = OA.sail(true);
    tex('or-sail0', bare.c); tex('or-sail1', cloth.c);
    S.sailImgs = [0, 1, 2, 3].map(function () { return reg(sc.add.image(S.hub.x, S.hub.y, 'or-sail0').setOrigin(bare.ax / bare.c.width, bare.ay / bare.c.height).setScale(2).setDepth(dz)); });
    putAt('hub', OA.hub(), S.hub.x, S.hub.y, dz + 1);
    S.shadows = [0, 1, 2, 3].map(function () { var P = OA.sailShadow(); return reg(sc.add.image(mp.x + 10, mp.y + 4, tex('or-sshadow', P.c)).setOrigin(0.5, 1).setScale(1.6, 2.2).setDepth(DEPTH.sshadow).setAlpha(0)); });
    // lever
    tex('or-lever1', OA.lever(true).c); S.leverImg = put('lever0', OA.lever(false), L.lever.gx, L.lever.gy);
    var lp = iso(L.lever.gx, L.lever.gy); zone('lever', lp.x, lp.y - 26, 54, 56, { label: 'Brake lever', pri: 6, act: leverTap });
    // the door: up the steps into the mill (only when Mabel is home)
    S.doorAt = { x: mp.x + M.door.x * 2, y: mp.y + M.door.y * 2 };
    S.doorPool = pool(S.doorAt.x, S.doorAt.y + 40, 120, 50, '255,200,120');
    zone('mill-door', S.doorAt.x, S.doorAt.y, 44, 60, { label: 'Mill door', pri: 6, act: doorTap });
    zone('mill', mp.x - 34, mp.y - 116, 80, 100, { label: 'The windmill', pri: 1, act: function (z) { zsay(z, S.mill.on ? cyc(['The windmill hums and creaks as it turns. Flour dust drifts from the door like warm snow.', 'Round and round go the sails. The whole hill seems to breathe with them.'], z) : cyc(['An old post mill with bare, stuck sails. It looks like it is holding its breath.', 'Something inside the mill is snoring. Windmills do not usually snore.', 'A brass plate: "APPLECROSS MILL. PLEASE DO NOT FEED THE GEARS."'], z)); } });
    // sail zones (used until the windmill runs)
    S.sailZones = [0, 1, 2, 3].map(function (i) { return zone('sail-' + i, 0, 0, 50, 50, { label: 'Sail', pri: 5, act: function (z) { sailTap(i, z); } }); });
    // the dormouse in the gears
    var DM = OA.dormouse(), D = frames('dormouse', DM);
    S.gearMouse = reg(sc.add.image(S.hub.x - 14, S.hub.y + 12, D.keys.idle[0]).setOrigin(D.ox, D.oy).setScale(2).setDepth(dz + 2));
    S.gearMouseZone = zone('gear-mouse', S.hub.x - 14, S.hub.y + 2, 48, 40, { label: 'Something in the gears', pri: 7, act: mouseTap });
    // a glowing window at night, the breeze (dandelion seeds), flour puffs
    var SD = OA.seed(); tex('or-seed', SD.c);
    S.seeds = []; for (var i = 0; i < 14; i++) S.seeds.push({ img: reg(sc.add.image(0, 0, 'or-seed').setScale(2).setDepth(DEPTH.petal).setAlpha(0)), ph: Math.random() * 6.283, y0: Math.random() });
    S.puffs = []; for (i = 0; i < 6; i++) S.puffs.push({ img: glow(S.doorAt.x, S.doorAt.y, 18, 18, '255,250,235', DEPTH.petal), t: i * 300 });
  }
  var MOUSE_LINES = ['"Mmf. Five more minutes," says a tiny voice from inside the gears.', '"Is it spring? It is not spring. Wake me in spring," it mumbles.'];
  function mouseTap(z) {
    var m = S.mill;
    if (m.mouse) return;
    sight('orchard-dormouse');
    m.mt = (m.mt || 0) + 1;
    if (m.mt < 2) { zsay(z, MOUSE_LINES[0]); return; }
    m.mouse = true; m.mouseHop = 0.0001;
    zsay(z, 'A dormouse uncurls from the gears, yawns enormously, and hops off down the hill towards the orchard. The gears are free!');
    sfx('pop');
  }
  var SAIL_LINES = ['You climb up and unfurl the canvas. It flaps once and settles, pleased with itself.', 'Another canvas out. It smells of flour and old summers.', 'Three sails dressed. The last one is looking at you.', 'All four sails are set. The windmill creaks, as if clearing its throat.'];
  function sailTap(i, z) {
    var m = S.mill;
    if (m.on) return;
    if (m.sails[i]) { zsay(z, 'That sail is already set. It flutters, trying to be helpful.'); return; }
    m.sails[i] = true; S.sailImgs[i].setTexture('or-sail1');
    var n = m.sails.filter(Boolean).length; zsay(z, SAIL_LINES[n - 1]); sfx('pop');
  }
  function breeze() { if (S.gust > 0) return true; var st = S.scene.__gwWorld; return !!(st && ((st.wRain || 0) > 0.25 || (st.wFog || 0) > 0.35)); }
  Orchard.breeze = breeze;
  function leverTap(z) {
    var m = S.mill;
    if (m.on) return zsay(z, cyc(['The brake is off and the sails are turning. Best not to touch it now. Mabel would have words.', 'The lever trembles in time with the sails, like a dog\'s tail.'], z));
    if (!m.mouse) return zsay(z, 'You lean on the lever. It will not shift. Somewhere in the gears, something small and warm is snoring.');
    if (m.sails.filter(Boolean).length < 4) return zsay(z, 'You could let the brake off, but bare sails will not catch any wind. Unfurl all four canvases first.');
    if (!breeze()) {
      S.creak = 1600; S.creakFrom = S.angle; S.leverImg.setTexture('or-lever1'); S.leverBack = 1800;
      zsay(z, 'The brake lets go. The sails creak a quarter turn... and stop. "Not enough wind," says Mabel. "Wait for the dandelions to fly."');
      return;
    }
    m.on = true; S.leverImg.setTexture('or-lever1');
    try { localStorage.setItem(KEY, 'on'); } catch (e) { /* private mode */ }
    zsay(z, 'The brake comes off just as the breeze picks up. The sails catch, lean, and begin to turn. Inside, the millstones rumble awake. Applecross Mill is working again!');
    egg('mill-sails-turn'); sfx('egg');
  }
  function doorTap(z) {
    if (!Orchard.isHome()) return zsay(z, 'A slate hangs on the door: "GONE PICKING. BACK FOR TEA. (DO NOT ASK THE CAT, SHE IS ON A BREAK.)"');
    var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf('mill') >= 0);
    if (can) { safe('mill-room', function () { GW.Interior.go('mill'); }); return; }
    zsay(z, 'The door is shut. Flour dust puffs out from under it.');
  }

  // ---------- creatures ----------
  function frames(id, set) {
    var keys = {};
    Object.keys(set.frames).forEach(function (k) { keys[k] = set.frames[k].map(function (P, i) { var key = 'or-' + id + '-' + k + i; tex(key, P.c); return key; }); });
    var P0 = set.frames[Object.keys(set.frames)[0]][0]; return { keys: keys, ox: P0.ax / P0.c.width, oy: P0.ay / P0.c.height };
  }
  function creature(id, set, gx, gy, sh) {
    var F = frames(id, set), p = iso(gx, gy);
    var im = reg(S.scene.add.image(p.x, p.y, (F.keys.idle || F.keys.walk)[0]).setOrigin(F.ox, F.oy).setScale(2).setDepth(depth(gx, gy) + 1));
    return { img: im, keys: F.keys, n: 0, t: 0, fi: 0, ft: 0, gx: gx, gy: gy, x: p.x, y: p.y, moving: false, shadow: sh === false ? null : shadow(gx + 0.1, gy, 40, 16) };
  }
  function setOf(c) { if (c.t > 0 && c.keys.alt) return 'alt'; if (c.moving && c.keys.walk) return 'walk'; return c.keys.idle ? 'idle' : 'walk'; }
  function animate(c, dt, rate) { c.ft += dt; if (c.ft > (rate || 420)) { c.ft = 0; c.fi++; } if (c.t > 0) { c.t -= dt; if (c.t <= 0) { c.t = 0; c.fi = 0; } } var set = c.keys[setOf(c)]; c.img.setTexture(set[c.fi % set.length]); }
  function place(c, gx, gy, dy) {
    var p = iso(gx, gy); c.gx = gx; c.gy = gy; c.x = p.x; c.y = p.y;
    c.img.setPosition(p.x, p.y + (dy || 0)).setDepth(depth(gx, gy) + 1);
    if (c.shadow) c.shadow.setPosition(p.x, p.y);
    if (c.zone) moveZone(c.zone, p.x, p.y - c.zh);
  }
  var CROW_A = ['"Caw." It drops an apple at your feet. It looks at you. You look at it. It takes the apple back.', '"Caw?" It drops an apple at your feet and waits. This one stays. It seems to be a loan.'];
  var CROW_LINES = ['"Caw," it says, in the tone of someone with no regrets.', 'The crow tilts its head at the apple baskets, then at you, then at the baskets. It is doing maths.', '"Caw." It straightens a feather and pretends it has never seen an apple in its life.'];
  var HARE_LINES = ['The hare sits up, ears high, and looks at you as if you are a very slow and confusing cloud.', 'It thumps one foot. Somewhere on the hill, another hare thumps back. Gossip.', 'The hare washes its face, very thoroughly, then decides to wash it again.'];
  var MOUSE_NAP = ['The dormouse is asleep at the foot of the tree, curled up like a cinnamon bun. "Zzz... not spring yet... zzz."', '"Mm? Oh. Hello." It goes straight back to sleep. A champion.', 'Today it has picked a different tree. Every day, a different tree. It is reviewing them.'];
  function buildCreatures() {
    // the dormouse, after it is woken: naps under a different apple tree each day
    var dm = creature('dormouse-nap', OA.dormouse(), L.trees[0][0] + 0.6, L.trees[0][1] + 0.6); S.nap = dm; dm.zh = 12; dm.ln = { n: 0 };
    dm.zone = zone('dormouse', dm.x, dm.y - 12, 44, 34, { label: 'Orchard Dormouse', pri: 6, act: function (z) { sight('orchard-dormouse'); zsay(z, cyc(MOUSE_NAP, dm.ln)); } });
    // the crow
    var cr = creature('crow', OA.crow(), L.crow[0][0], L.crow[0][1]); S.crow = cr; cr.zh = 20; cr.leg = 0; cr.u = 0; cr.wait = 5000; cr.la = { n: 0 }; cr.lb = { n: 0 };
    cr.zone = zone('crow', cr.x, cr.y - 20, 50, 44, { label: 'Scrumping Crow', pri: 6, act: function (z) {
      sight('scrumping-crow');
      if (cr.t > 0) return;
      cr.n++; cr.moving = false; cr.wait = Math.max(cr.wait, 4000);
      if (cr.n % 3 === 0) { cr.t = 4200; cr.fi = 0; egg('crow-polished-apple'); zsay(z, 'The crow brings you an apple, polished so bright you can see your own face in it, wearing a tiny crown. It bows. It has been practising.'); }
      else zsay(z, cr.n % 3 === 1 ? cyc(CROW_A, cr.la) : cyc(CROW_LINES, cr.lb)); } });
    // the hare
    var hr = creature('hare', OA.hare(), L.hare.home[0], L.hare.home[1]); S.hare = hr; hr.zh = 22; hr.leg = 0; hr.u = 0; hr.wait = 6000; hr.lh = { n: 0 }; hr.race = 0;
    hr.zone = zone('hare', hr.x, hr.y - 22, 60, 46, { label: 'Hill Hare', pri: 6, act: function (z) {
      sight('hill-hare');
      if (hr.racing) { egg('hare-shadow-race'); zsay(z, 'You call out and the hare looks round mid-leap. It has been racing the shadows of the sails all evening, and, by its own count, winning.'); return; }
      zsay(z, cyc(HARE_LINES, hr.lh)); } });
    // Mabel
    buildMabel();
  }
  // ---------- Mabel Hopkirk ----------
  var FW = 26, FH = 36, DIRS = ['down', 'up', 'left', 'right'];
  var MABEL_LOOK = { id: 'mabel', style: 'toque', hat: 0xfaf6ec, coat: 0x8a9ab8, skin: 0xf0c4a0, hair: 0x9a5a34, accent: 0xfaf6ec, shoe: 0x5a4030 };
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
    var o = IA.cnv(FW * list.length, FH), img = o.g.createImageData(FW * list.length, FH), d = img.data;
    list.forEach(function (it, i) { var b = it.b; if (!b) return; for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * FW * list.length + i * FW + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; } });
    o.g.putImageData(img, 0, 0);
    list.forEach(function (it, i) { it.x = i * FW; });
    return { c: o.c, frames: list };
  }
  var MABEL_BEFORE = ['"Oh, hello, pet! Mind the flour. Mind the cat. Mind everything, really."', '"The old girl\'s stuck. Sails bare, brake on, and I think there\'s someone asleep in her gears again."',
    '"I could start her myself, but my knees and that ladder have had words."', '"Hattie Brake wants to farm the whole forest. I told her to start with my weeds."'];
  var MABEL_AFTER = ['"Listen to her! Turning like she\'s twenty again. I could kiss you. I won\'t. I\'m covered in flour."', '"Fresh flour by tomorrow. Apple cake by Thursday. You\'ll want a slice. Everyone wants a slice."',
    '"She\'s a stubborn old horse, that windmill, but she knows a friend when she meets one."', '"Hattie Brake wants to farm the whole forest. I told her the forest will want paying in cake."'];
  function buildMabel() {
    var sc = S.scene, sh = sheet(MABEL_LOOK), key = 'or-mabel';
    if (!sh) { var bo = IA.cnv(FW, FH); IA.R(bo.g, 8, 14, 10, 20, MABEL_LOOK.coat); IA.R(bo.g, 9, 4, 8, 10, MABEL_LOOK.skin); sh = { c: bo.c, frames: [{ n: 'idle-down-0', x: 0 }] }; }
    tex(key, sh.c); var T = sc.textures.get(key); sh.frames.forEach(function (fr) { if (T.add && (!T.has || !T.has(fr.n))) T.add(fr.n, 0, fr.x, 0, FW, FH); });
    var a = S.mabel = { key: key, x: DOOR[0], y: DOOR[1], path: [], at: 'home', anim: 'idle', face: 'down', ln: { n: 0 }, act: '' };
    a.img = reg(sc.add.image(0, 0, key, 'idle-down-0').setOrigin(0.5, 1).setScale(2));
    a.shadow = shadow(a.x, a.y, 34, 12);
    a.zone = zone('mabel', 0, 0, 40, 76, { label: 'Mabel Hopkirk', pri: 6, act: function (z) {
      a.talk = 2600; if (GW.MillLane && GW.MillLane.running && GW.MillLane.running() && !a.hum) { a.hum = 1; zsay(z, '"My floor\'s started humming, pet. In time with the sails! There\'s flour in the hopper I never put there, and it\'s the best I ever tasted. I\'m not asking questions."'); }   // v47
      else zsay(z, cyc(S.mill.on ? MABEL_AFTER : MABEL_BEFORE, a.ln));
      if (S.opts.onInfo) S.opts.onInfo({ id: 'mabel', name: 'Mabel Hopkirk', role: 'Miller of Applecross Hill', activity: a.act || plan(S.t).act });
    } });
  }
  function routeBetween(from, to) {
    var A = ROUTES[from] || ROUTES.door, B = ROUTES[to] || ROUTES.door, i = 0;
    while (i < A.length && i < B.length && A[i][0] === B[i][0] && A[i][1] === B[i][1]) i++;
    var back = A.slice(i - 1 < 0 ? 0 : i - 1).reverse(), fwd = B.slice(i);
    return back.concat(fwd).map(function (p) { return { x: p[0], y: p[1] }; });
  }
  function hasFrame(key, n) { var t = S.scene.textures.get(key); return !!(t && (!t.has || t.has(n))); }
  var ANIM = { idle: { seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], fps: 3 }, walk: { n: 6, fps: 10 }, sit: { seq: [0, 0, 0, 1, 1, 1], fps: 2 }, wave: { n: 4, fps: 5 }, sweep: { n: 4, fps: 6 } };
  function frameName(a, time) {
    var an = ANIM[a.anim] || ANIM.idle, seq = an.seq, n = seq ? seq.length : an.n, k = Math.floor(time / (1000 / an.fps)) % n, f = seq ? seq[k] : k;
    var nm = (a.anim === 'idle' || a.anim === 'walk') ? a.anim + '-' + a.face + '-' + f : a.anim + '-' + f;
    if (hasFrame(a.key, nm)) return nm;
    nm = 'idle-' + a.face + '-0'; return hasFrame(a.key, nm) ? nm : 'idle-down-0';
  }
  function faceOf(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
  function tickMabel(dt, time) {
    var a = S.mabel, pl = plan(S.t), want = pl.home ? 'home' : pl.at;
    if (a.first == null) { a.first = true; a.at = want; var dest = (ROUTES[want] || ROUTES.door), e = dest[dest.length - 1]; a.x = e[0]; a.y = e[1]; a.path = []; }
    if (want !== a.at && !a.path.length) { a.path = routeBetween(a.at, want); a.goingTo = want; a.at = want; }
    var walking = false;
    while (a.path.length) {
      var n = a.path[0], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy), st = 1.15 * dt / 1000;
      if (d <= st) { a.x = n.x; a.y = n.y; a.path.shift(); continue; }
      a.x += dx / d * st; a.y += dy / d * st; a.face = faceOf(dx, dy); walking = true; break;
    }
    var hidden = a.at === 'home' && !a.path.length;
    a.anim = walking ? 'walk' : hidden ? 'idle' : (pl.anim || 'idle');
    if (!walking && !hidden) a.face = a.at === 'pick' ? 'up' : 'down';
    a.act = walking ? (a.at === 'home' ? 'Heading home to the mill' : 'Walking down the hill') : pl.act;
    var p = iso(a.x, a.y), al = hidden ? 0 : 1;
    if (a.path.length && a.at !== 'home') { var dd = Math.hypot(a.x - DOOR[0], a.y - DOOR[1]); al = clamp(dd / 0.5, 0, 1); }
    if (a.path.length && a.at === 'home' && a.path.length <= 1) { al = clamp(Math.hypot(a.x - DOOR[0], a.y - DOOR[1]) / 0.5, 0, 1); }
    a.img.setPosition(p.x, p.y + (a.anim === 'sit' ? 2 : 0)).setDepth(depth(a.x, a.y) + 3).setFrame(frameName(a, time)).setAlpha(al);
    a.shadow.setPosition(p.x, p.y).setAlpha(al * 0.8);
    moveZone(a.zone, p.x, p.y - 34); a.zone.off = al < 0.5;
  }

  // ---------- fx, sky ----------
  function buildFx() {
    var sc = S.scene, i;
    var mo = OA.moon(); S.moon = reg(sc.add.image(L.moon.x, L.moon.y, tex('or-moon', mo.c)).setScale(2.4).setDepth(DEPTH.glow - 90).setAlpha(0));
    S.moonGlow = glow(L.moon.x, L.moon.y, 360, 360, '255,170,90', DEPTH.glow - 95); S.moonGlow.setAlpha(0);
    S.moonZone = zone('moon', L.moon.x, L.moon.y, 160, 160, { label: 'The harvest moon', pri: 8, act: function (z) { zsay(z, 'A huge, round harvest moon, orange as a pumpkin, sitting right on top of the hill. For one moment the whole orchard glows. It is the kind of moon you only get once a year.'); egg('harvest-moon'); } });
    S.moonZone.off = true;
    var pe = OA.petal(); tex('or-petal', pe.c);
    S.petals = []; for (i = 0; i < 30; i++) S.petals.push({ img: reg(sc.add.image(0, 0, 'or-petal').setScale(2).setDepth(DEPTH.petal).setAlpha(0)), ph: Math.random() * 6.283, x0: Math.random(), sp: 0.5 + Math.random() });
    S.motes = []; for (i = 0; i < 16; i++) { var p = iso(Math.random() * 22, Math.random() * 20); S.motes.push({ img: glow(p.x, p.y - 30, 7, 7, '255,240,150'), x: p.x, y: p.y - 30 - Math.random() * 60, ph: Math.random() * 6.283, sp: 0.0004 + Math.random() * 0.0005 }); }
    S.winPool = pool(S.hub.x - 60, S.hub.y + 100, 110, 46, '255,210,130');
  }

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
      if (!S.active || S.moving || !d || pinch() || blocked() || Math.hypot(p.x - d.x, p.y - d.y) > 10 || (over && over.length)) return;
      var w = wp(p), z = zoneAtPoint(w.x, w.y);
      if (!z) return;
      setHover(null); safe('zone-' + z.id, function () { runZone(z); });
    });
    sc.input.on('pointermove', function (p) { if (!S.active) return; if (p.isDown || blocked()) { setHover(null); return; } var w = wp(p); setHover(zoneAtPoint(w.x, w.y)); });
  }

  // ---------- install / build / enter / leave ----------
  function setVisibleAll(v) { S.objs.forEach(function (o) { try { o.setVisible(v); } catch (e) { /* gone */ } }); }
  Orchard.install = function (scene, opts) {
    if (S.installed) return Orchard;
    IA = GW.IslandArt; WA = GW.WoodArt; OA = GW.OrchardArt;
    if (!scene || !scene.add || !IA || !WA || !OA) { warn('install skipped'); return Orchard; }
    S.installed = true; S.scene = scene; S.opts = opts || {};
    S.getTime = S.opts.getTime || function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    S.mill = { on: savedOn(), mouse: savedOn(), sails: [savedOn(), savedOn(), savedOn(), savedOn()] };
    S.ready = true;                                     // the pictures are painted on the first visit, behind the fade (see build())
    return Orchard;
  };
  function build() {
    if (S.built) return;
    S.built = true;
    S.objs = []; S.zones = []; S.leafy = []; S.snow = []; S.angle = SAIL0; S.gust = 0; S.gustWait = 8000;
    safe('ground', buildGround); safe('edges', buildEdges); safe('orchard', buildOrchard); safe('mill', buildMill); safe('creatures', buildCreatures); safe('fx', buildFx); safe('meadow', buildMeadow);
    safe('input', installInput);
    if (S.mill.on) safe('restore', function () { S.sailImgs.forEach(function (s) { s.setTexture('or-sail1'); }); S.leverImg.setTexture('or-lever1'); });
    setVisibleAll(false);
  }
  Orchard._build = build;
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
    var s = season(), si = SEASONS.indexOf(s); if (si < 0) si = 0;
    var tint = { winter: 0xc4d4ea, autumn: 0xffb070, summer: 0xf0ffd8 }[s] || 0xffffff;
    S.snow.forEach(function (o) { o.setVisible(S.active && s === 'winter'); });
    S.leafy.forEach(function (o) { if (tint === 0xffffff) o.clearTint(); else o.setTint(tint); });
    S.trees.forEach(function (t) { t.img.setTexture(t.keys[si].k); t.wind.setVisible(S.active && s === 'autumn'); });
    S.beds.forEach(function (b) { b.img.setTexture(b.keys[si].k); });
    if (S.cart) S.cart.setTexture(s === 'winter' ? 'or-cart-w' : 'or-cart');
    S.autumn.forEach(function (o, j) { o.setVisible(S.active && (s === 'autumn' || (j === 0 && s === 'summer'))); });
    S.basketZone.off = s !== 'autumn';
  }
  function swapIn() {
    if (S.active) return;
    build();
    safe('leaveQuay', function () { if (GW.North && GW.North.leave) GW.North.leave({ via: 'orchard', fade: false }); });
    var cam = S.scene.cameras.main, a = iso(L.gate.gx - 2.2, L.gate.gy - 4.6);
    S.active = true;
    setVisibleAll(true); dayState(); moveGrade(true);
    cam.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.w, BOUNDS.h); cam.centerOn(a.x, a.y - 20);
    applySeason(); amb('north');
    if (S.opts.onInfo) S.opts.onInfo({ id: 'orchard', name: 'Applecross Hill', role: 'The orchard and the windmill, beyond the Quay farm', activity: 'You follow the apple cart up the track. Apple trees, a duck pond, and an old windmill on the hilltop.' });
  }
  function swapOut() {
    if (!S.active) return;
    S.active = false; setHover(null);
    if (S.tip) { safe('tip', function () { S.tip.destroy(); }); S.tip = null; }
    setVisibleAll(false); moveGrade(false); amb(null);
    safe('backToQuay', function () { if (GW.North && GW.North.enter) GW.North.enter({ via: 'orchard', fade: false }); });
  }
  function transition(swap) {
    var cam = S.scene.cameras.main, done = false;
    S.moving = true;
    function go() { if (done) return; done = true; var RT = GW.RoadTrip; if (S.built || !RT || !RT.whenBuilt) return land(); RT.whenBuilt({ built: function () { return !!S.built; } }, 'Orchard', false, land); }      // v52: the "on the way" sign while it is painted
    function land() { safe('swap', swap); safe('fadeIn', function () { if (cam.fadeIn) cam.fadeIn(650, 0, 0, 0); }); root.setTimeout(function () { S.moving = false; }, 500); }
    if (!cam.fadeOut) return go();
    safe('fadeOut', function () { cam.fadeOut(300, 0, 0, 0, function (c, pr) { if (pr >= 1) go(); }); });
    root.setTimeout(go, 520);
  }
  Orchard.enter = function (o) {
    if (!S.ready || S.active || S.moving) return false;
    if (o && o.fade === false) { swapIn(); return true; }
    transition(swapIn); return true;
  };
  Orchard.leave = function (o) {
    if (!S.ready || !S.active || S.moving) return false;
    if (o && o.fade === false) { swapOut(); return true; }
    transition(swapOut); return true;
  };

  // ---------- update ----------
  function walkBetween(c, spots, dt, speed, pause, hop) {
    if (c.t > 0) { c.moving = false; return; }
    if (!c.moving) { c.wait -= dt; if (c.wait <= 0) { c.moving = true; c.u = 0; c.from = spots[c.leg]; c.leg = (c.leg + 1) % spots.length; c.to = spots[c.leg]; c.img.setFlipX(iso(c.to[0], c.to[1]).x < iso(c.from[0], c.from[1]).x); } return; }
    var len = Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]) || 1;
    c.u = Math.min(1, c.u + dt * speed / len);
    var k = c.u;
    place(c, c.from[0] + (c.to[0] - c.from[0]) * k, c.from[1] + (c.to[1] - c.from[1]) * k, hop ? -Math.abs(Math.sin(k * len * 3.5)) * 10 : 0);
    if (c.u >= 1) { c.moving = false; c.wait = pause; c.fi = 0; }
  }
  function dayIndex() { try { var sc = S.scene; return sc.dayCount != null ? sc.dayCount : Math.floor((sc.time && sc.time.now || 0) / 600000); } catch (e) { return 0; } }
  Orchard.update = function (time, delta) {
    if (!S.ready || !S.built || !S.active) return;
    safe('update', function () {
      var dt = Math.min(100, delta || 16), n, i, s = season(), m = S.mill;
      dayState(); n = S.night;
      var nk = sstep(0.35, 0.8, n);
      if (!S.lastSeason || time - S.lastSeason > 1000) { S.lastSeason = time; applySeason(); }
      // the breeze: a gust every so often, shown by dandelion seeds
      if (S.gust > 0) S.gust -= dt; else { S.gustWait -= dt; if (S.gustWait <= 0) { S.gust = 9000; S.gustWait = 20000 + Math.random() * 16000; } }
      var windy = breeze();
      S.seeds.forEach(function (sd, j) {
        var k = ((time * 0.00006 + sd.y0 * 1.7) % 1), x = BOUNDS.x + 200 + k * (BOUNDS.w - 300), y = BOUNDS.y + 380 + sd.y0 * 420 + Math.sin(time * 0.002 + sd.ph) * 30 - k * 140;
        sd.img.setPosition(x, y).setAlpha(windy && !S.mill.on ? 0.9 : windy ? 0.35 : 0);
      });
      // the sails
      if (m.on) S.angle += dt * (0.04 + (windy ? 0.04 : 0)) * (1 - 0.5 * n);
      else if (S.creak > 0) { S.creak -= dt; var kc = 1 - clamp(S.creak / 1600, 0, 1); S.angle = S.creakFrom + 90 * kc * kc * (3 - 2 * kc); }
      if (S.leverBack > 0) { S.leverBack -= dt; if (S.leverBack <= 0 && !m.on) S.leverImg.setTexture('or-lever0'); }
      S.sailImgs.forEach(function (im, j) { im.setAngle(S.angle + j * 90); });
      S.sailZones.forEach(function (z, j) { var a = (S.angle + j * 90 - 90) * Math.PI / 180; moveZone(z, S.hub.x + Math.cos(a) * 104, S.hub.y + Math.sin(a) * 104); z.off = m.on; });
      var sun = (1 - n) * (0.35 + 0.65 * S.dusk);
      S.shadows.forEach(function (sh2, j) { sh2.setAngle(S.angle + j * 90 + 180).setAlpha(m.on ? sun * 0.45 : 0); });
      // the dormouse: in the gears, hopping off, or napping under today's tree
      S.gearMouse.setVisible(!m.mouse || m.mouseHop > 0 && m.mouseHop < 1); S.gearMouseZone.off = m.mouse;
      if (!m.mouse) { S.gearMouse.setTexture('or-dormouse-idle' + (Math.floor(time / 900) % 2)); }
      else if (m.mouseHop > 0 && m.mouseHop < 1) { m.mouseHop = Math.min(1, m.mouseHop + dt / 1800); var kh = m.mouseHop; S.gearMouse.setTexture('or-dormouse-walk' + (Math.floor(time / 160) % 2)).setPosition(S.hub.x - 14 - kh * 120, S.hub.y + 12 + kh * 160 - Math.abs(Math.sin(kh * 12)) * 16); }
      var nap = S.nap, tree = L.trees[dayIndex() % L.trees.length];
      if (m.mouse && (!(m.mouseHop > 0 && m.mouseHop < 1))) { if (nap.tree !== tree) { nap.tree = tree; place(nap, tree[0] + 0.55, tree[1] + 0.6); } nap.img.setVisible(true); nap.zone.off = false; if (nap.shadow) nap.shadow.setVisible(true); animate(nap, dt, 900); }
      else { nap.img.setVisible(false); nap.zone.off = true; if (nap.shadow) nap.shadow.setVisible(false); }
      // the crow pecks about the orchard edge
      walkBetween(S.crow, L.crow, dt, 0.0012, 4000 + Math.random() * 4000, true); animate(S.crow, dt, S.crow.moving ? 160 : 700);
      // the hare: races the sail shadows round the mill at dusk once it turns, otherwise hops about the meadow
      var hr = S.hare, racing = m.on && S.dusk > 0.35 && S.t > 0.6;
      if (racing) { hr.racing = true; hr.race += dt * 0.0011; var ra = hr.race; place(hr, L.mill.gx + Math.cos(ra) * L.hare.r, L.mill.gy + Math.sin(ra) * L.hare.r * 0.9, -Math.abs(Math.sin(ra * 6)) * 8); hr.moving = true; hr.img.setFlipX(Math.sin(ra) > 0); animate(hr, dt, 110); }
      else { if (hr.racing) { hr.racing = false; hr.moving = false; hr.wait = 2000; hr.leg = 0; place(hr, L.hare.home[0], L.hare.home[1]); } walkBetween(hr, L.hare.hops, dt, 0.0016, 6000 + Math.random() * 5000, true); animate(hr, dt, hr.moving ? 110 : 900); }
      // Mabel
      tickMabel(dt, time);
      // lights: the mill window at night, door pool when she is home
      if (S.millGlow) S.millGlow.setAlpha(Orchard.isHome() ? 0.2 + 0.8 * nk : 0.1 * nk);
      S.winPool.setAlpha(Orchard.isHome() ? nk * 0.6 : 0);
      S.doorPool.setAlpha(Orchard.isHome() ? nk * 0.7 : 0);
      // flour puffs from the door while the mill works
      S.puffs.forEach(function (pf, j) { pf.t += dt; var k = (pf.t % 1800) / 1800; pf.img.setPosition(S.doorAt.x + 10 + k * 26 + Math.sin(k * 6 + j) * 4, S.doorAt.y + 8 - k * 40).setAlpha(m.on ? (1 - k) * 0.5 * (1 - n * 0.7) : 0).setDisplaySize(10 + k * 16, 10 + k * 16); });
      // the harvest moon (autumn nights) and the motes
      var moonOn = s === 'autumn' && n > 0.5, mk = moonOn ? sstep(0.5, 0.85, n) : 0;
      S.moon.setAlpha(mk).setPosition(L.moon.x, L.moon.y + (1 - mk) * 60); S.moonGlow.setAlpha(mk * 0.35); S.moonZone.off = !moonOn;
      S.motes.forEach(function (mo) { mo.img.setPosition(mo.x + Math.sin(time * mo.sp + mo.ph) * 34, mo.y + Math.cos(time * mo.sp * 1.7 + mo.ph) * 18).setAlpha((0.4 * n + 0.6 * S.dusk) * Math.max(0, Math.sin(time * 0.002 + mo.ph * 3)) * 0.8); });
      // blossom petals drift in spring; Old Pippin's heart
      var spring = s === 'spring';
      if (S.swirl > 0) S.swirl -= dt;
      var op = iso(L.old.gx, L.old.gy);
      S.petals.forEach(function (pe, j) {
        if (S.swirl > 0) { var k2 = 1 - S.swirl / 2600, ang = j / S.petals.length * 6.283, hx = 16 * Math.pow(Math.sin(ang), 3), hy = -(13 * Math.cos(ang) - 5 * Math.cos(2 * ang) - 2 * Math.cos(3 * ang) - Math.cos(4 * ang));
          pe.img.setPosition(op.x + (hx * 4) * k2 + Math.cos(ang + time * 0.004) * 60 * (1 - k2), op.y - 40 + hy * 3 * k2 - 80 * (1 - k2)).setAlpha(1); return; }
        var kk = ((time * 0.00004 * pe.sp + pe.x0) % 1), base = iso(10 + pe.x0 * 9, 3 + ((j * 7) % 8));
        pe.img.setPosition(base.x + kk * 160 + Math.sin(time * 0.002 + pe.ph) * 14, base.y - 110 + kk * 130).setAlpha(spring ? 0.9 * Math.sin(kk * Math.PI) : 0);
      });
    });
  };
  Orchard._state = function () { return S; };
})();
