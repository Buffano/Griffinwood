/* Griffinwood Village - js/world.js  (v3)
 * Ground, water, nature, props, HD-2D style lighting and Easter-egg sparkles.
 * Needs js/world-art.js (GW.WorldArt) loaded first. Plain browser script; attaches GW.World.
 * Grid cell (gx,gy) is a 64x32 diamond centred on GW.iso(gx,gy). All art is painted at art-pixel
 * resolution (1 AP = 2 world px) and displayed at scale 2. Castle and houses belong to js/buildings.js:
 * this file only keeps their cells blocked and their ground plain.
 */
(function () {
  'use strict';
  var GW = (window.GW = window.GW || {});
  GW.iso = GW.iso || function (gx, gy) { return { x: (gx - gy) * 32, y: (gx + gy) * 16 }; };
  GW.depth = GW.depth || function (gx, gy) { return (gx + gy) * 10; };
  var iso = GW.iso;
  var World = (GW.World = GW.World || {});
  var A = null;                                             // GW.WorldArt, bound in build()

  // ---------- constants ----------
  var BOUNDS = { x: -1056, y: -480, w: 2432, h: 1680 };     // camera bounds (room for the castle above)
  var GX0 = -1056, GY0 = -32, GW_ = 2432, GH_ = 1232;       // ground texture box (world px)
  var WALL = 14, RAISE = 6;                                 // quay wall height, overlook height (AP)
  var DEPTH = { ground: -1100, waterfx: -1050, slab: -900, decal: -880, shadow: -450,
                drift: 500000, shaft: 890000, grade: 900000, pool: 900100, bloom: 900200, vignette: 900300 };
  var GR = [0x2c7a3b, 0x3c9342, 0x52aa49, 0x70c055, 0x98d568];
  var PLAZA = { t: [0xc9ad98, 0xbe9f8c, 0xd3b8a2, 0xb59684, 0xdcc3ab], hi: 0xead6c0, lo: 0x9c8172, gr: 0x86695f };
  var WALK = { t: [0xe0d1b4, 0xd5c4a5, 0xe8dcc2, 0xcbb898, 0xdccaa8], hi: 0xf6eeda, lo: 0xb39f80, gr: 0x9a866c };
  var COB = { t: [0xb5a596, 0xc6b8a6, 0xa39382, 0xd2c6b3], hi: 0xe2d8c6, lo: 0x8c7d6e, gr: 0x74665c };
  var WAT = [0x25507f, 0x316898, 0x4083b0, 0x5a9fc6, 0x8cc6dd];
  var POND = [0x2a6a84, 0x378aa0, 0x52a6b4, 0x86cfd0];
  var MOSS = [0x5c8f45, 0x76a852];
  var FLOWERS = [0xffffff, 0xffe27a, 0xf6adc8, 0xb694ee, 0x7f9cf0, 0xf08a3c, 0xe0483e];
  var DAY_GRADE = 0xfff2de, DUSK_GRADE = 0xffbf8c, NIGHT_GRADE = 0x5c58a4;
  var RAIN_GRADE = 0x939db8, FOG_GRADE = 0xe4e2ea;                        // v10 weather multipliers

  var DEFAULT_LAYOUT = {
    w: 40, h: 30,
    walls: [{ x0: 0, y0: 0, x1: 39, y1: 0 }, { x0: 0, y0: 1, x1: 0, y1: 29 }],     // castle wings (buildings.js)
    buildings: [{ x0: 3, y0: 3, x1: 7, y1: 5 }, { x0: 33, y0: 17, x1: 36, y1: 20 }], // shop, cottage (buildings.js)
    moat: 2,                                                                        // water rows on the two front edges
    dock: { gy0: 14, gy1: 15, x1: 39 },                                             // walkable pier cells past the quay (art: js/harbor.js)
    pier: { gx0: 34, gx1: 35, gy1: 29 },                                            // v9 south fishing pier: cells gx0..gx1 x (my+1)..gy1
    plaza: { x0: 13, y0: 9, x1: 27, y1: 21 },
    paved: [{ x0: 19, y0: 3, x1: 21, y1: 8 }, { x0: 19, y0: 22, x1: 21, y1: 27 }],
    paths: [{ x0: 3, y0: 6, x1: 18, y1: 7 }, { x0: 28, y0: 14, x1: 37, y1: 15 }, { x0: 28, y0: 18, x1: 32, y1: 19 },
            { x0: 3, y0: 15, x1: 12, y1: 16 }, { x0: 37, y0: 3, x1: 37, y1: 27 }],
    fountain: { gx: 20, gy: 15, r: 2.4, inlay: 4.5 },
    landing: { gx: 20, gy: 27.9, r: 1.9 },
    griffin: { gx: 20, gy: 28.3 },
    pond: { gx: 28.5, gy: 25, rx: 3, ry: 2.1 },
    willow: { gx: 33, gy: 11 },
    stage: { gx: 5, gy: 13 }, harp: { gx: 6, gy: 12 },
    overlook: { x0: 4, y0: 24, x1: 8, y1: 27, steps: [25, 26] }, telescope: { gx: 5, gy: 27 },
    beds: [{ gx: 13, gy: 9, n: 3, axis: 'x' }, { gx: 25, gy: 9, n: 3, axis: 'x' }, { gx: 13, gy: 21, n: 3, axis: 'x' },
           { gx: 25, gy: 21, n: 3, axis: 'x' }, { gx: 13, gy: 10, n: 1, axis: 'y' }, { gx: 27, gy: 10, n: 1, axis: 'y' },
           { gx: 13, gy: 20, n: 1, axis: 'y' }, { gx: 27, gy: 20, n: 1, axis: 'y' }, { gx: 22, gy: 5, n: 3, axis: 'y' },
           { gx: 18, gy: 23, n: 3, axis: 'y' }, { gx: 22, gy: 23, n: 3, axis: 'y' }, { gx: 3, gy: 24, n: 4, axis: 'y' }],
    benches: [{ gx: 14, gy: 12, dir: 'right' }, { gx: 16, gy: 10, dir: 'left' }, { gx: 30, gy: 12, dir: 'left' },
              { gx: 24, gy: 10, dir: 'left' }, { gx: 14, gy: 18, dir: 'right' }, { gx: 7, gy: 25, dir: 'left' }],
    lamps: [{ gx: 17, gy: 9 }, { gx: 23, gy: 9, g: 1 }, { gx: 17, gy: 21, g: 1 }, { gx: 23, gy: 21 }, { gx: 13, gy: 14, g: 1 },
            { gx: 13, gy: 17 }, { gx: 27, gy: 13 }, { gx: 27, gy: 16, g: 1 }, { gx: 18, gy: 5 }, { gx: 22, gy: 4 },
            { gx: 37, gy: 18 }, { gx: 36, gy: 2.6, free: 1 }, { gx: 29, gy: 13, g: 1 }, { gx: 36, gy: 24 }, { gx: 18, gy: 27 },
            { gx: 22, gy: 27 }, { gx: 9, gy: 24 }, { gx: 9, gy: 17, g: 1 }, { gx: 11, gy: 8 }, { gx: 2.6, gy: 9, free: 1 }],
    lantern: { gx: 16, gy: 19 },
    stoneLanterns: [{ gx: 30, gy: 5 }],
    market: { x0: 9, y0: 5, x1: 11, y1: 5 },
    hedges: [{ gx: 23, gy: 3, n: 6, axis: 'x' }, { gx: 31, gy: 3, n: 6, axis: 'x' }, { gx: 36, gy: 4, n: 5, axis: 'y' },
             { gx: 36, gy: 11, n: 3, axis: 'y' }, { gx: 4, gy: 23, n: 5, axis: 'x' }, { gx: 10, gy: 26, n: 5, axis: 'x' },
             { gx: 3, gy: 12, n: 3, axis: 'y' }, { gx: 4, gy: 11, n: 3, axis: 'x' }],
    arch: { gx: 36, gy: 9 },
    trees: [{ gx: 16, gy: 4, k: 'oak' }, { gx: 13, gy: 3, k: 'linden' }, { gx: 25, gy: 6, k: 'blossom' }, { gx: 33, gy: 6, k: 'oak' },
            { gx: 29, gy: 10, k: 'linden' }, { gx: 5, gy: 9, k: 'oak' }, { gx: 11, gy: 12, k: 'violet' }, { gx: 6, gy: 20, k: 'linden' },
            { gx: 10, gy: 21, k: 'blossom' }, { gx: 14, gy: 24, k: 'oak' }, { gx: 30, gy: 17, k: 'violet' }, { gx: 32, gy: 22, k: 'linden' },
            { gx: 35, gy: 25, k: 'oak' }, { gx: 24, gy: 24, k: 'blossom' }],
    cones: [{ gx: 18, gy: 3 }, { gx: 22, gy: 3 }, { gx: 28, gy: 8 }, { gx: 12, gy: 22 }, { gx: 28, gy: 22 }],
    bushes: [{ gx: 8, gy: 8, k: 'green' }, { gx: 3, gy: 10, k: 'dark' }, { gx: 8, gy: 13, k: 'hydrangea' }, { gx: 11, gy: 18, k: 'lime' },
             { gx: 4, gy: 19, k: 'rose' }, { gx: 8, gy: 21, k: 'green' }, { gx: 15, gy: 25, k: 'green' }, { gx: 16, gy: 26, k: 'dark' },
             { gx: 23, gy: 5, k: 'hydrangea' }, { gx: 27, gy: 5, k: 'rose' }, { gx: 35, gy: 5, k: 'hydrangea' }, { gx: 26, gy: 11, k: 'lime' },
             { gx: 31, gy: 8, k: 'hydrangea' }, { gx: 34, gy: 13, k: 'green' }, { gx: 28, gy: 16, k: 'hydrangea' }, { gx: 34, gy: 16, k: 'rose' },
             { gx: 36, gy: 22, k: 'green' }, { gx: 33, gy: 26, k: 'hydrangea' }, { gx: 22, gy: 26, k: 'lime' }, { gx: 10, gy: 23, k: 'hydrangea' },
             { gx: 3, gy: 21, k: 'green' }, { gx: 9, gy: 19, k: 'dark' }, { gx: 24, gy: 7, k: 'green' }, { gx: 12, gy: 13, k: 'rose' },
             { gx: 35, gy: 10, k: 'lime' }, { gx: 14, gy: 5, k: 'hydrangea' }, { gx: 31, gy: 20, k: 'green' }, { gx: 7, gy: 18, k: 'hydrangea' }],
    clutter: [{ gx: 8, gy: 4, k: 'barrel' }, { gx: 8, gy: 5, k: 'barrel' }, { gx: 12, gy: 5, k: 'crates' }, { gx: 12, gy: 4, k: 'sacks' },
              { gx: 13, gy: 5.3, k: 'pumpkins', free: 1 }, { gx: 18, gy: 4, k: 'sign' }, { gx: 9, gy: 10, k: 'well' }, { gx: 18, gy: 8, k: 'urn' },
              { gx: 22, gy: 8, k: 'urn' }, { gx: 9, gy: 27, k: 'urn' }, { gx: 32, gy: 16, k: 'crate' }, { gx: 25, gy: 23, k: 'rock' },
              { gx: 31, gy: 27, k: 'rock' }, { gx: 6, gy: 9, k: 'rock' }, { gx: 33, gy: 9, k: 'sign' }, { gx: 7.4, gy: 20.4, k: 'mushrooms', free: 1 },
              { gx: 34.5, gy: 6.6, k: 'mushrooms', free: 1 }, { gx: 15.4, gy: 23.5, k: 'mushrooms', free: 1 }, { gx: 32, gy: 21, k: 'barrel' }],
    meadows: [{ gx: 33.5, gy: 24, r: 1.7 }, { gx: 8, gy: 19.5, r: 1.3 }, { gx: 26.5, gy: 7.5, r: 1.3 }, { gx: 34.5, gy: 11.5, r: 1.2 },
              { gx: 11.5, gy: 24, r: 1.2 }, { gx: 10, gy: 10.5, r: 1.1 }, { gx: 31, gy: 5.5, r: 1.3 }, { gx: 16, gy: 23, r: 1.0 }],
    tracks: [[17.6, 22.8], [17.1, 23.4], [16.7, 23.2], [16.2, 23.9], [15.8, 23.8], [15.5, 24.4]]
  };

  // ---------- small helpers ----------
  function warn() { if (window.console) console.warn.apply(console, ['[GW.World]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }
  function mod(a, b) { return ((a % b) + b) % b; }
  function smooth(a, b, x) { var k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }
  function mixc(a, b, t) {
    var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255;
    return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
  }
  function mulc(a, b) {
    return (Math.round((a >> 16 & 255) * (b >> 16 & 255) / 255) << 16) | (Math.round((a >> 8 & 255) * (b >> 8 & 255) / 255) << 8) | Math.round((a & 255) * (b & 255) / 255);
  }
  function BM(name) { return (window.Phaser && Phaser.BlendModes && Phaser.BlendModes[name]) || 0; }
  function facingTo(dx, dy) {
    var sx = (dx - dy) * 32, sy = (dx + dy) * 16;
    if (Math.abs(sx) >= Math.abs(sy)) return sx >= 0 ? 'right' : 'left';
    return sy >= 0 ? 'down' : 'up';
  }
  function runCells(r) {
    var out = [], n = r.n || 1;
    for (var i = 0; i < n; i++) out.push(r.axis === 'y' ? { gx: r.gx, gy: r.gy + i } : { gx: r.gx + i, gy: r.gy });
    return out;
  }

  // ---------- layout planning (pure, testable in Node) ----------
  function plan(Lin) {
    var L = Object.assign({}, DEFAULT_LAYOUT, Lin || {}), W = L.w, H = L.h, blocked = {}, spots = {}, x, y;
    var mx = W - 1 - (L.moat || 0), my = H - 1 - (L.moat || 0);          // last land column / row
    function inb(a, b) { return a >= 0 && b >= 0 && a < W && b < H; }
    function block(a, b) { a = Math.round(a); b = Math.round(b); if (inb(a, b)) blocked[a + ',' + b] = true; }
    function each(r, fn) { for (var b = r.y0; b <= r.y1; b++) for (var a = r.x0; a <= r.x1; a++) fn(a, b); }
    function list(v) { return v || []; }
    list(L.walls).forEach(function (r) { each(r, block); });
    list(L.buildings).forEach(function (r) { each(r, block); });
    var fo = L.fountain, po = L.pond, pondWater = [];
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (x > mx || y > my) block(x, y);
      if (fo && Math.hypot(x - fo.gx, y - fo.gy) <= fo.r) block(x, y);
      if (po && Math.hypot((x - po.gx) / po.rx, (y - po.gy) / po.ry) < 0.8) { block(x, y); pondWater.push({ gx: x, gy: y }); }
    }
    list(L.beds).forEach(function (r) { runCells(r).forEach(function (c) { block(c.gx, c.gy); }); });
    list(L.hedges).forEach(function (r) { runCells(r).forEach(function (c) { block(c.gx, c.gy); }); });
    ['trees', 'cones', 'bushes', 'lamps', 'stoneLanterns', 'clutter'].forEach(function (k) {
      list(L[k]).forEach(function (p) { if (!p.free) block(p.gx, p.gy); });
    });
    ['lantern', 'willow', 'harp', 'telescope'].forEach(function (k) { if (L[k]) block(L[k].gx, L[k].gy); });
    if (L.market) each(L.market, block);
    var ov = L.overlook;
    if (ov) for (y = ov.y0; y <= ov.y1; y++) if (ov.steps.indexOf(y) < 0) block(ov.x1 + 1, y);   // rail on the step side
    // keep the castle terrace walk clear whatever the layout says
    for (y = 1; y <= my; y++) for (x = 1; x <= mx; x++) if (x <= 2 || y <= 2) delete blocked[x + ',' + y];
    var dk = L.dock;                                                      // pier: quay entry cells + dock cells over the moat
    if (dk) for (y = dk.gy0; y <= dk.gy1; y++) for (x = mx; x <= Math.min(W - 1, dk.x1); x++) delete blocked[x + ',' + y];

    var pr = L.pier;                                                      // v9 south pier: land cells at the shore row + cells over the moat
    if (pr) for (y = my; y <= Math.min(H - 1, pr.gy1); y++) for (x = pr.gx0; x <= pr.gx1; x++) delete blocked[x + ',' + y];

    function free(a, b) { return inb(a, b) && !blocked[a + ',' + b]; }
    function near(a, b) {
      a = Math.round(a); b = Math.round(b);
      for (var r = 0; r <= 12; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (free(a + dx, b + dy)) return { gx: a + dx, gy: b + dy };
      }
      return { gx: a, gy: b };
    }
    function spot(name, cand, target, facing) {
      var p = near(cand.gx, cand.gy);
      spots[name] = { gx: p.gx, gy: p.gy, facing: facing || facingTo(target.gx - p.gx, target.gy - p.gy) };
    }
    var hub = fo || { gx: W / 2, gy: H / 2 };
    function toHub(p) { return { gx: p.gx + (hub.gx > p.gx ? 1 : -1), gy: p.gy + (hub.gy > p.gy ? 1 : -1) }; }
    if (fo) {
      spot('fountain-edge-n', { gx: fo.gx, gy: fo.gy - Math.ceil(fo.r) }, fo);
      spot('fountain-edge-s', { gx: fo.gx, gy: fo.gy + Math.ceil(fo.r) }, fo);
      spot('fountain-edge-w', { gx: fo.gx - Math.ceil(fo.r), gy: fo.gy }, fo);
      spot('fountain-edge-e', { gx: fo.gx + Math.ceil(fo.r), gy: fo.gy }, fo);
    }
    list(L.benches).forEach(function (b, i) { spots['bench-' + (i + 1)] = { gx: b.gx, gy: b.gy, facing: b.dir || 'down' }; });
    list(L.beds).slice(0, 4).forEach(function (bd, i) {
      var c = { gx: bd.gx + (bd.axis === 'y' ? 0 : ((bd.n || 1) - 1) / 2), gy: bd.gy + (bd.axis === 'y' ? ((bd.n || 1) - 1) / 2 : 0) };
      spot('flowerbed-' + (i + 1), toHub(c), c);
    });
    if (po) spot('koi-pond', { gx: po.gx - po.rx - 1, gy: po.gy }, po);
    if (L.willow) spot('willow-seat', { gx: L.willow.gx - 1, gy: L.willow.gy + 1 }, { gx: L.willow.gx - 3, gy: L.willow.gy + 3 });
    if (ov) spot('terrace-rail', { gx: (L.telescope ? L.telescope.gx : ov.x0) + 1, gy: ov.y1 }, { gx: ov.x0 + 1, gy: ov.y1 + 3 });
    else spot('terrace-rail', { gx: 3, gy: my }, { gx: 3, gy: my + 2 });
    var lm = list(L.lamps);
    if (lm[0]) spot('lamp-1', toHub(lm[0]), lm[0]);
    if (lm[1]) spot('lamp-2', toHub(lm[1]), lm[1]);
    if (L.market) spot('market-stall', { gx: (L.market.x0 + L.market.x1) / 2, gy: L.market.y1 + 1 }, { gx: (L.market.x0 + L.market.x1) / 2, gy: L.market.y0 });
    else spot('market-stall', { gx: 10, gy: 6 }, { gx: 10, gy: 5 });
    spot('sweep-path-1', { gx: hub.gx, gy: Math.min(my, hub.gy + 10) }, { gx: hub.gx, gy: my + 1 });
    spot('sweep-path-2', { gx: Math.min(mx, hub.gx + 11), gy: hub.gy - 1 }, { gx: mx, gy: hub.gy - 1 });
    if (L.lantern) spot('lantern-post', { gx: L.lantern.gx + 1, gy: L.lantern.gy }, L.lantern);
    else spot('lantern-post', toHub({ gx: 16, gy: 19 }), hub);
    if (L.stage) spot('stage-harp', L.stage, L.stage, 'down'); else spot('stage-harp', { gx: 5, gy: 13 }, hub, 'down');
    // extra, optional spots
    list(L.clutter).forEach(function (c) { if (c.k === 'well') spot('well', { gx: c.gx + 1, gy: c.gy + 1 }, c); });
    if (L.landing) spot('griffin-statue', { gx: L.landing.gx, gy: my }, { gx: L.landing.gx, gy: my + 2 });
    if (L.arch) spot('garden-arch', { gx: L.arch.gx - 1, gy: L.arch.gy }, { gx: L.arch.gx + 1, gy: L.arch.gy });
    spot('castle-door', { gx: 20, gy: 2 }, { gx: 20, gy: 0 });
    if (dk) {                                                             // dock contract (js/harbor.js, js/activities.js)
      var dx1 = Math.min(W - 1, dk.x1);
      spots['dock-fish'] = { gx: dx1, gy: dk.gy1, facing: 'right' };
      spots['dock-view'] = { gx: dx1, gy: dk.gy0, facing: 'right' };
      spots['dock-entry'] = { gx: mx, gy: dk.gy0, facing: 'right' };
    }
    if (pr) {                                                             // v9 south pier contract (js/harbor.js, js/activities.js)
      spots['pier-south-fish'] = { gx: pr.gx1, gy: pr.gy1, facing: 'right' };
      spots['pier-south-view'] = { gx: pr.gx0, gy: pr.gy1, facing: 'down' };
      spots['pier-south-entry'] = { gx: pr.gx0, gy: my, facing: 'down' };
    }
    return { W: W, H: H, L: L, mx: mx, my: my, spots: spots, pondWater: pondWater, blocked: new Set(Object.keys(blocked)) };
  }

  // ---------- seamless ground painting (per art pixel, in continuous grid space) ----------
  var FL = { a: 0, b: 0, c: 0, d: 0, id: 0 }, CB = { e: 0, id: 0, s: 0 };
  function flagAt(u, v, S) {
    var h2 = A.h2, x = u / S + 200, y = v / S + 200, r = Math.floor(y), R2 = r >> 1, off = h2(R2, 91) < 0.5 ? 1 : 0;
    var i = Math.floor(x), I2 = (i + off) >> 1, lx = x - (I2 * 2 - off), ly = y - R2 * 2, hh = h2(I2 * 7 + 3, R2 * 13 + 1);
    var x0 = 0, x1 = 2, y0 = 0, y1 = 2;
    if (hh < 0.2) { /* one big slab */ }
    else if (hh < 0.45) { y0 = ly < 1 ? 0 : 1; y1 = y0 + 1; }
    else if (hh < 0.62) { x0 = lx < 1 ? 0 : 1; x1 = x0 + 1; }
    else if (hh < 0.8) { if (ly < 1) y1 = 1; else { y0 = 1; x0 = lx < 1 ? 0 : 1; x1 = x0 + 1; } }
    else if (hh < 0.92) { if (lx < 1) x1 = 1; else { x0 = 1; y0 = ly < 1 ? 0 : 1; y1 = y0 + 1; } }
    else { x0 = lx < 1 ? 0 : 1; x1 = x0 + 1; y0 = ly < 1 ? 0 : 1; y1 = y0 + 1; }
    FL.a = (lx - x0) * S; FL.b = (ly - y0) * S; FL.c = (x1 - lx) * S; FL.d = (y1 - ly) * S;
    FL.id = h2(I2 * 5 + x0 + y0 * 3, R2 * 11 + x1 * 7 + y1);
  }
  function flagCol(u, v, px, py, PAL, mossy) {
    flagAt(u, v, 0.64);
    var e0 = Math.min(FL.a, FL.b), e1 = Math.min(FL.c, FL.d), hp = A.h2(px, py);
    if (e0 < 0.0625) return (A.fbm(u * 1.4 + 20, v * 1.4) > 0.62 - mossy) ? MOSS[hp < 0.5 ? 0 : 1] : PAL.gr;
    if (e0 < 0.125) return PAL.hi;
    if (e1 < 0.0625) return PAL.lo;
    var t = PAL.t[(FL.id * PAL.t.length) | 0];
    if (hp < 0.05) return PAL.hi;
    if (hp > 0.94) return PAL.lo;
    if (A.fbm(u * 2.2 + 7, v * 2.2 + 3) + mossy * 0.5 > 0.86) return MOSS[hp < 0.5 ? 0 : 1];
    return t;
  }
  function cobAt(u, v, S) {
    var h2 = A.h2, x = u / S, y = v / S, xi = Math.floor(x), yi = Math.floor(y), f1 = 9, f2 = 9, id = 0, s = 0;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var cx = xi + i + 0.2 + 0.6 * h2(xi + i, yi + j), cy = yi + j + 0.2 + 0.6 * h2(xi + i + 57, yi + j + 13);
      var dx = x - cx, dy = y - cy, d = dx * dx + dy * dy;
      if (d < f1) { f2 = f1; f1 = d; id = h2(xi + i + 5, yi + j + 9); s = dx + dy; } else if (d < f2) f2 = d;
    }
    CB.e = Math.sqrt(f2) - Math.sqrt(f1); CB.id = id; CB.s = s;
  }
  function cobCol(PAL, grass) {
    if (CB.e < 0.17) return grass ? GR[CB.id < 0.5 ? 0 : 1] : PAL.gr;
    if (CB.s < -0.22) return PAL.hi;
    if (CB.s > 0.26) return PAL.lo;
    return PAL.t[(CB.id * PAL.t.length) | 0];
  }
  // concentric cobble rings around centre c between radii r0..r1
  function inlayCol(u, v, c, r0, r1, px, py) {
    var r = Math.hypot(u - c.gx, v - c.gy), ang = Math.atan2(v - c.gy, u - c.gx), bw = 0.34;
    var nb = Math.max(1, Math.round((r1 - r0) / bw)), k = Math.floor((r - r0) / (r1 - r0) * nb), fr = (r - r0) / (r1 - r0) * nb - k;
    var edge = k === 0 || k === nb - 1 || k === (nb >> 1), rk = r0 + (k + 0.5) * (r1 - r0) / nb;
    var N = Math.max(6, Math.round(6.2832 * rk / (edge ? 0.95 : 0.4))), q = (ang / 6.2832 + 1) * N + (k % 2) * 0.5, idx = Math.floor(q), fa = q - idx;
    var PAL = edge ? WALK : PLAZA;
    if (fr < 0.13 || fa < (edge ? 0.05 : 0.13)) return A.fbm(u * 1.6, v * 1.6 + 9) > 0.66 ? MOSS[0] : PAL.gr;
    var ac = (idx + 0.5 - (k % 2) * 0.5) / N * 6.2832, s = (u + v) - (c.gx + c.gy + (Math.cos(ac) + Math.sin(ac)) * rk);
    var hp = A.h2(px, py);
    if (s < -0.1 || hp < 0.04) return PAL.hi;
    if (s > 0.13) return PAL.lo;
    return PAL.t[(A.h2(k * 31 + idx, 7) * PAL.t.length) | 0];
  }
  function sdRects(rs, u, v) {
    var best = 99;
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i], dx = Math.max(r.x0 - 0.5 - u, u - r.x1 - 0.5), dy = Math.max(r.y0 - 0.5 - v, v - r.y1 - 0.5);
      var d = (dx < 0 && dy < 0) ? Math.max(dx, dy) : Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
      if (d < best) best = d;
    }
    return best;
  }
  function grassCol(u, v, px, py, dark) {
    var f = A.fbm(u * 0.33 + 3, v * 0.33) * 0.62 + A.fbm(u * 1.3 + 9, v * 1.3) * 0.38 + (A.bay(px, py) - 0.5) * 0.09;
    var i = f < 0.36 ? 1 : f < 0.6 ? 2 : 3, hb = A.h2(px, py >> 1);
    if (hb < 0.07) i++; else if (hb < 0.15) i--;
    if (dark) i = Math.min(i, 1) - 1;
    return GR[i < 0 ? 0 : i];
  }

  function paintGround(P) {
    var L = P.L, w = GW_ / 2, h = GH_ / 2, o = A.pc(w, h), id = o.g.createImageData(w, h), d = id.data, mat = new Uint8Array(w * h);
    var fo = L.fountain, po = L.pond, ld = L.landing, mx = P.mx + 0.5, my = P.my + 0.5, M = 0;
    var paved = (L.plaza ? [L.plaza] : []).concat(L.paved || []), paths = L.paths || [];
    function land(u, v) {
      if (u < -0.5 || v < -0.5) return false;
      if (u <= mx && v <= my) return true;
      return !!ld && Math.hypot(u - ld.gx, v - ld.gy) < ld.r;
    }
    function surface(u, v, px, py) {
      if (ld && v > my - 1.6) {
        var dl = Math.hypot(u - ld.gx, v - ld.gy);
        if (dl < ld.r) { M = 2; return dl < 0.42 ? WALK.hi : inlayCol(u, v, ld, 0.42, ld.r, px, py); }
      }
      if (po) {
        var q = Math.hypot((u - po.gx) / po.rx, (v - po.gy) / po.ry) + (A.fbm(u * 1.1 + 3, v * 1.1) - 0.5) * 0.24;
        if (q < 0.8) {
          var qb = Math.hypot((u - 0.22 - po.gx) / po.rx, (v - 0.22 - po.gy) / po.ry) + (A.fbm((u - 0.22) * 1.1 + 3, (v - 0.22) * 1.1) - 0.5) * 0.24;
          if (qb >= 0.8) { M = 5; return A.h2(px, py) < 0.3 ? 0x4a3a34 : 0x3a2f30; }
          M = 4;
          var n = A.fbm(px * 0.06, py * 0.2) * 0.5 + (0.8 - q) * 0.9 + (A.bay(px, py) - 0.5) * 0.1;
          return POND[n < 0.34 ? 3 : n < 0.58 ? 2 : n < 0.84 ? 1 : 0];
        }
        if (q < 1.0) {
          M = 7; cobAt(u, v, 0.42);
          if (CB.id > 0.3 && CB.e >= 0.17) return cobCol(COB, true);
          return grassCol(u, v, px, py, q < 0.86);
        }
      }
      var e = Math.min(u, v) - 2.5 + (A.fbm(u * 2.3, v * 2.3) - 0.5) * 0.14;
      if (e < 0) { M = 6; return e > -0.07 ? WALK.lo : e > -0.2 ? WALK.hi : flagCol(u, v, px, py, WALK, 0); }
      var warp = (A.fbm(u * 0.8 + 11, v * 0.8) - 0.5) * 0.5 + (A.fbm(u * 2.9, v * 2.9 + 5) - 0.5) * 0.26;
      var sp = sdRects(paved, u, v) + warp;
      if (sp < 0) {
        M = 2;
        if (fo) { var rf = Math.hypot(u - fo.gx, v - fo.gy); if (rf < fo.inlay) return inlayCol(u, v, fo, fo.r - 0.05, fo.inlay, px, py); }
        return flagCol(u, v, px, py, PLAZA, sp > -0.5 ? 0.14 : 0);
      }
      var sq = sdRects(paths, u, v) + warp * 0.9;
      if (sq < 0.14) {
        cobAt(u, v, 0.36);
        if (sq < -0.12 || CB.id > (sq + 0.12) / 0.26) { M = 3; return cobCol(COB, sq > -0.3 && CB.id < 0.6); }
      }
      M = 1;
      return grassCol(u, v, px, py, sp < 0.07 || (sq < 0.2 && sq > 0.14));
    }
    for (var py = 0; py < h; py++) for (var px = 0; px < w; px++) {
      var X = GX0 / 2 + px + 0.5, Y = GY0 / 2 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, col = -1, k;
      M = 0;
      if (land(u, v)) col = surface(u, v, px, py);
      else if ((u < -0.5 && v <= my) || (v < -0.5 && u <= mx)) {             // misty treetops behind the castle
        var dd = Math.max(-0.5 - u, -0.5 - v), nn = A.fbm(px * 0.07, py * 0.12) + (A.bay(px, py) - 0.5) * 0.12;
        col = mixc([0x1c3840, 0x25503f, 0x2f6846][nn < 0.42 ? 0 : nn < 0.62 ? 1 : 2], 0x1d1630, Math.min(1, 0.25 + dd / 9));
      } else {
        var t = 0, uu = u, vv = v;
        for (k = 1; k <= WALL; k++) if (land(u - k / 16, v - k / 16)) { t = k; uu = u - k / 16; vv = v - k / 16; break; }
        if (t) {                                                                // quay wall face
          M = 5;
          var onL = !(uu <= mx && vv <= my), lit = onL ? (vv - ld.gy) > (uu - ld.gx) * 0.6 : (v - my) > (u - mx);
          var b = lit ? 0xe6d8b8 : 0xcfbd9a, hi = lit ? 0xf7efd9 : 0xe6d8b8, gr = lit ? 0xb09b7a : 0x8b7762, tt = t - 4, hp = A.h2(px, py);
          if (t <= 2) col = hi; else if (t === 3) col = gr;
          else if (tt % 4 === 3 || (px + ((tt / 4) | 0) * 5) % 10 === 0) col = gr;
          else col = hp < 0.08 ? hi : hp > 0.92 ? gr : b;
          if (t >= WALL - 1) col = mixc(col, 0x2f5a5a, 0.55);
          var iv = A.fbm(px * 0.06, 1.7 + (lit ? 0 : 9));
          if (iv > 0.56 && t > 1 && t < (iv - 0.56) * 70 + A.h2(px, 7) * 4) col = [0x2c733a, 0x40953e, 0x66b548][(hp * 3) | 0];
        } else {                                                                // open water
          M = 4;
          var ds = Math.max(u - mx, v - my), wn = A.fbm(px * 0.035 + 3, py * 0.14) * 0.7 + A.fbm(px * 0.1, py * 0.33 + 7) * 0.3;
          wn += (A.bay(px, py) - 0.5) * 0.07 - Math.min(1, ds / 8) * 0.22 + 0.06;
          var wi = wn < 0.34 ? 0 : wn < 0.5 ? 1 : wn < 0.66 ? 2 : 3;
          if (land(u - (WALL + 4) / 16, v - (WALL + 4) / 16)) wi = Math.max(0, wi - 1);
          if (land(u - (WALL + 1) / 16, v - (WALL + 1) / 16) && A.h2(px >> 1, 5) < 0.55) wi = 4;
          col = WAT[wi];
        }
      }
      if (col < 0) continue;
      k = (py * w + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255;
      mat[py * w + px] = M;
    }
    o.g.putImageData(id, 0, 0);
    decorate(o, mat, P);
    return { c: o.c, mat: mat, w: w, h: h };
  }
  function g2a(gx, gy) { return [((gx - gy) * 32 - GX0) / 2, ((gx + gy) * 16 - GY0) / 2]; }
  function decorate(o, mat, P) {
    var g = o.g, w = o.w, h = o.h, r = A.rng(4242), L = P.L, i, x, y, k;
    function m(xx, yy) { return (xx < 0 || yy < 0 || xx >= w || yy >= h) ? 0 : mat[(yy | 0) * w + (xx | 0)]; }
    function hard(v) { return v === 2 || v === 3 || v === 6; }
    for (i = 0; i < 60000; i++) {                                    // grass standing in front of paving
      x = (r() * w) | 0; y = (r() * h) | 0;
      if (m(x, y) === 1 && hard(m(x, y - 2))) {
        k = 2 + (r() * 3 | 0);
        A.rect(g, x, y - k, 1, k, GR[1]); A.px(g, x, y - k - 1, GR[r() < 0.5 ? 3 : 4]); A.px(g, x + 1, y - k + 1, GR[2]);
      }
    }
    for (i = 0; i < 9000; i++) {                                     // tufts
      x = (r() * w) | 0; y = (r() * h) | 0;
      if (m(x, y) !== 1 || m(x, y + 2) !== 1 || m(x - 2, y) !== 1) continue;
      k = r();
      if (k < 0.5) { A.px(g, x, y, GR[0]); A.px(g, x - 1, y - 1, GR[4]); A.px(g, x + 1, y - 1, GR[3]); A.px(g, x, y - 2, GR[4]); }
      else if (k < 0.8) { A.rect(g, x - 2, y, 5, 1, GR[0]); A.px(g, x - 2, y - 1, GR[3]); A.px(g, x, y - 1, GR[4]); A.px(g, x, y - 2, GR[4]); A.px(g, x + 2, y - 1, GR[3]); }
      else { A.rect(g, x, y, 2, 1, GR[0]); A.rect(g, x + 2, y + 1, 2, 1, GR[0]); A.px(g, x + 1, y - 1, GR[0]); A.px(g, x, y - 1, GR[2]); }
    }
    function flower(xx, yy, c, big) {
      if (m(xx, yy) !== 1) return;
      if (big) { A.px(g, xx, yy + 1, GR[0]); A.daisy(g, xx, yy - 1, c); }
      else { A.px(g, xx, yy + 1, GR[0]); A.rect(g, xx, yy, 2, 1, c); A.px(g, xx, yy - 1, A.mix(c, 0xffffff, 0.4)); }
    }
    for (i = 0; i < 520; i++) {                                      // wildflower drifts
      x = (r() * w) | 0; y = (r() * h) | 0;
      if (m(x, y) !== 1 || A.fbm(x * 0.02 + 30, y * 0.04) < 0.56) continue;
      var c0 = A.pick(r, FLOWERS);
      for (k = 0; k < 4; k++) flower(x + ((r() - 0.5) * 16 | 0), y + ((r() - 0.5) * 9 | 0), c0, r() < 0.4);
    }
    (L.meadows || []).forEach(function (md) {                         // dense flower meadows
      var c = g2a(md.gx, md.gy);
      for (var j = 0; j < 150 * md.r; j++) {
        var a = r() * 6.283, q = Math.sqrt(r()) * md.r;
        flower(Math.round(c[0] + Math.cos(a) * q * 22), Math.round(c[1] + Math.sin(a) * q * 11), A.pick(r, FLOWERS), r() < 0.6);
      }
    });
    (L.trees || []).forEach(function (t) {                            // fallen petals under blossom trees
      if (t.k !== 'blossom' && t.k !== 'violet') return;
      var c = g2a(t.gx, t.gy), cols = t.k === 'blossom' ? [0xf6adc8, 0xffdcea] : [0xb49bea, 0xdccdf9];
      for (var j = 0; j < 150; j++) {
        var a = r() * 6.283, q = Math.sqrt(r()) * 2.6, xx = Math.round(c[0] + 8 + Math.cos(a) * q * 22), yy = Math.round(c[1] + 3 + Math.sin(a) * q * 11);
        if (m(xx, yy) && m(xx, yy) !== 4 && m(xx, yy) !== 5) A.px(g, xx, yy, cols[j & 1]);
      }
    });
    for (i = 0; i < 260; i++) {                                      // clover and pebbles
      x = (r() * w) | 0; y = (r() * h) | 0;
      if (m(x, y) !== 1 || m(x + 3, y + 2) !== 1) continue;
      if (r() < 0.75) for (k = 0; k < 5; k++) { var cx = x + (r() * 7 | 0), cy = y + (r() * 4 | 0); A.rect(g, cx, cy, 2, 2, GR[0]); A.px(g, cx, cy, GR[2]); }
      else { A.rect(g, x, y, 3, 2, 0xb4aeb0); A.px(g, x, y, 0xd8d2cc); A.rect(g, x, y + 2, 3, 1, GR[0]); }
    }
    (L.tracks || []).forEach(function (t, j) {                        // big three-toed bird prints
      var c = g2a(t[0], t[1]), xx = Math.round(c[0]), yy = Math.round(c[1]), col = 0xe9c84a, dk = 0x8a7a2a;
      A.rect(g, xx, yy, 2, 2, col); A.px(g, xx - 2, yy - 1, col); A.px(g, xx - 3, yy - 2, col); A.px(g, xx - 1, yy + 2, col);
      A.px(g, xx - 2, yy + 3, col); A.px(g, xx - 3, yy + 1, col); A.px(g, xx - 4, yy + 1, col); A.px(g, xx + 2, yy + 1, dk); A.px(g, xx + 3, yy, col);
    });
  }

  // ---------- texture / sprite helpers ----------
  function tex(scene, key, canvas) {
    if (!scene.textures.exists(key)) {
      scene.textures.addCanvas(key, canvas);
      safe('filter', function () { scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); });
      regTex(key, canvas);
    }
    return key;
  }
  var ART = {};
  function art(name, make) { return ART[name] || (ART[name] = make()); }
  function put(scene, name, P, gx, gy, dd, dy) {
    var pos = iso(gx, gy);
    return scene.add.image(pos.x, pos.y + (dy || 0), tex(scene, 'gw-' + name, P.c))
      .setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(GW.depth(gx, gy) + (dd == null ? 1 : dd));
  }
  // long iso prop cut into vertical strips so villagers sort correctly along its length
  function putStrips(scene, name, P, gx0, gy0, R, bias, dy) {
    var key = tex(scene, 'gw-' + name, P.c), T = scene.textures.get(key), pos = iso(gx0, gy0), w = P.c.width, h = P.c.height, SW = 8;
    var xf = ((R.x1 - gx0) - (R.y1 - gy0)) * 16, front = (R.x1 + R.y1) * 10, back = (R.x0 + R.y0) * 10;
    for (var x = 0; x < w; x += SW) {
      var sw = Math.min(SW, w - x), fn = 's' + x;
      if (!T.has(fn)) T.add(fn, 0, x, 0, sw, h);
      var d = Math.max(back, front - 10 * Math.abs(x + sw / 2 - P.ax - xf) / 16) + (bias || 1);
      scene.add.image(pos.x + (x - P.ax) * 2, pos.y - P.ay * 2 + (dy || 0), key, fn).setOrigin(0, 0).setScale(2).setDepth(d);
    }
  }
  function radialTex(scene, key, size, stops) {
    if (scene.textures.exists(key)) return key;
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    scene.textures.addCanvas(key, c);
    return key;
  }
  function pixTex(scene, key, w, h, col) {
    if (scene.textures.exists(key)) return key;
    var o = A.pc(w, h); A.rect(o.g, 0, 0, w, h, col);
    return tex(scene, key, o.c);
  }
  // soft shadow cast to the lower right (light from the upper left); stretched at dusk by setDaylight
  function shadow(scene, st, gx, gy, w, hgt) {
    var key = radialTex(scene, 'gw-shadow', 96, [[0, 'rgba(34,20,58,0.62)'], [0.55, 'rgba(34,20,58,0.34)'], [1, 'rgba(34,20,58,0)']]);
    var p = iso(gx, gy), img = scene.add.image(p.x, p.y, key).setDepth(DEPTH.shadow);
    var s = { img: img, x: p.x, y: p.y, w: w, h: w * 0.42, len: hgt || w * 0.5 };
    img.setDisplaySize(s.w, s.h); st.shadows.push(s);
  }
  function light(scene, st, x, y, poolY, size, ph) {
    var bk = radialTex(scene, 'gw-bulb', 64, [[0, 'rgba(255,244,210,1)'], [0.3, 'rgba(255,208,130,0.55)'], [1, 'rgba(255,180,90,0)']]);
    var pk = radialTex(scene, 'gw-pool', 256, [[0, 'rgba(255,196,120,0.62)'], [0.45, 'rgba(255,170,96,0.24)'], [1, 'rgba(255,150,80,0)']]);
    var bulb = scene.add.image(x, y, bk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool + 1).setDisplaySize(size * 0.3, size * 0.3);
    var pool = scene.add.image(x, poolY, pk).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setDisplaySize(size, size * 0.56);
    st.lights.push({ img: bulb, base: 0.5, ph: ph, pool: false }, { img: pool, base: 0.3, ph: ph + 0.5, pool: true });
  }

  // ---------- builders ----------
  function buildGround(scene, P, st) {
    var G = paintGround(P);
    scene.add.image(GX0, GY0, tex(scene, 'gw-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground);
    // water shimmer: three twinkling glint layers and one sliding wave layer, masked to water pixels
    var r = A.rng(99), w = G.w, h = G.h, i, k, x, y, o;
    for (k = 0; k < 3; k++) {
      o = A.pc(w, h);
      for (i = 0; i < 900; i++) {
        x = (r() * w) | 0; y = (r() * h) | 0;
        if (G.mat[y * w + x] !== 4 || G.mat[y * w + x + 3] !== 4 || G.mat[y * w + x - 2] !== 4) continue;
        var q = r();
        if (q < 0.5) A.rect(o.g, x, y, 2 + (r() * 3 | 0), 1, 0xcdeef8, 0.75);
        else if (q < 0.85) A.px(o.g, x, y, 0xffffff);
        else { A.rect(o.g, x - 1, y, 3, 1, 0xffffff); A.rect(o.g, x, y - 1, 1, 3, 0xffffff); }
      }
      st.glints.push(scene.add.image(GX0, GY0, tex(scene, 'gw-glint-' + k, o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + k));
    }
    o = A.pc(w, h);
    for (y = 0; y < h; y++) for (x = 4; x < w - 4; x++) {
      if (G.mat[y * w + x] !== 4 || G.mat[y * w + x - 4] !== 4 || G.mat[y * w + x + 4] !== 4) continue;
      if (A.fbm(x * 0.07 + 40, y * 0.42) > 0.7 && (y & 1)) A.px(o.g, x, y, 0x9fd4e6, 0.5);
    }
    st.wave = scene.add.image(GX0, GY0, tex(scene, 'gw-wave', o.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.waterfx + 4);
  }

  function buildStructures(scene, P, st) {
    var L = P.L, fo = L.fountain, p, i, ov = L.overlook;
    if (L.stage) safe('dais', function () {
      put(scene, 'dais', art('dais', A.dais), L.stage.gx, L.stage.gy, 0).setDepth(DEPTH.slab);
      if (L.harp) { put(scene, 'harp', art('harp', A.harp), L.harp.gx, L.harp.gy, 2, -8); shadow(scene, st, L.harp.gx, L.harp.gy, 40, 30); }
    });
    if (ov) safe('overlook', function () {
      var nx = ov.x1 - ov.x0 + 1, ny = ov.y1 - ov.y0 + 1, dy = -RAISE * 2;
      var slab = A.overlook(nx, ny, ov.steps[0] - ov.y0, ov.steps[ov.steps.length - 1] - ov.y0, RAISE, function (a, b, x, y) {
        return flagCol(a + 60, b + 60, x, y, WALK, 0);
      });
      put(scene, 'overlook', slab, ov.x0, ov.y0, 0).setDepth(DEPTH.slab);
      var bx = art('bal-x', function () { return A.bal('x', false); }), bxp = art('bal-xp', function () { return A.bal('x', true); });
      var by = art('bal-y', function () { return A.bal('y', false); }), byp = art('bal-yp', function () { return A.bal('y', true); });
      for (i = ov.x0; i <= ov.x1; i++) {                               // back rail and front (water side) rail
        var bk = put(scene, (i - ov.x0) % 2 ? 'bal-x' : 'bal-xp', (i - ov.x0) % 2 ? bx : bxp, i, ov.y0, -4, dy);
        bk.x += 32; bk.y -= 16;
        put(scene, (i - ov.x0) % 2 ? 'bal-x' : 'bal-xp', (i - ov.x0) % 2 ? bx : bxp, i, ov.y1, 8, dy);
      }
      for (i = ov.y0; i <= ov.y1; i++) if (ov.steps.indexOf(i) < 0) put(scene, i === ov.y0 ? 'bal-y' : 'bal-yp', i === ov.y0 ? by : byp, ov.x1, i, 8, dy);
      if (L.telescope) { put(scene, 'telescope', art('telescope', A.telescope), L.telescope.gx, L.telescope.gy, 2, dy); shadow(scene, st, L.telescope.gx, L.telescope.gy - 0.3, 36, 26); }
    });
    safe('balustrade', function () {                                   // quay balustrades along the two water edges
      var bx = art('bal-x', function () { return A.bal('x', false); }), bxp = art('bal-xp', function () { return A.bal('x', true); });
      var by = art('bal-y', function () { return A.bal('y', false); }), byp = art('bal-yp', function () { return A.bal('y', true); });
      var ld = L.landing;
      if (L.moat) for (i = 1; i <= P.mx; i++) {
        if (ld && Math.abs(i - ld.gx) < ld.r - 0.4) continue;
        if (ov && i >= ov.x0 && i <= ov.x1) continue;
        if (L.pier && i >= L.pier.gx0 && i <= L.pier.gx1) continue;        // v9: gap where the south pier meets the quay
        put(scene, i % 3 === 1 ? 'bal-xp' : 'bal-x', i % 3 === 1 ? bxp : bx, i, P.my, 8);
      }
      var dk = L.dock;                                                 // leave a gap where the pier meets the quay
      if (L.moat) for (i = 1; i <= P.my; i++) {
        if (dk && i >= dk.gy0 && i <= dk.gy1) continue;
        put(scene, i % 3 === 1 ? 'bal-yp' : 'bal-y', i % 3 === 1 ? byp : by, P.mx, i, 8);
      }
      if (L.moat && dk) put(scene, 'post', art('post', A.post), P.mx + 0.5, dk.gy0 - 0.5, 3);   // end post on the open side
      if (L.moat && L.pier) put(scene, 'post', art('post', A.post), L.pier.gx0 - 0.5, P.my + 0.5, 3);   // v9: end post beside the south pier
      if (ld) {
        var po = art('post', A.post);
        for (i = 0; i <= 8; i++) {
          if (i > 1 && i < 7) continue;
          var a = Math.PI * (0.25 - 0.19 * (i - 4)) , gx = ld.gx + Math.cos(a) * (ld.r - 0.18), gy = ld.gy + Math.sin(a) * (ld.r - 0.18);
          if (gy > P.my + 0.2) put(scene, 'post', po, gx, gy, 3);
        }
      }
    });
    if (L.griffin) safe('griffin', function () {
      put(scene, 'griffin', art('griffin', A.griffin), L.griffin.gx, L.griffin.gy, 4);
      shadow(scene, st, L.griffin.gx, L.griffin.gy - 0.2, 90, 60);
    });
    if (fo) safe('fountain', function () {
      var F = art('fountain', A.fountain), d = GW.depth(fo.gx, fo.gy) + 6;
      shadow(scene, st, fo.gx, fo.gy + 0.4, 300, 110);
      put(scene, 'fountain', F.base, fo.gx, fo.gy).setDepth(d);
      var keys = F.frames.map(function (c, j) { return tex(scene, 'gw-fountain-w' + j, c); });
      var img = scene.add.image(iso(fo.gx, fo.gy).x, iso(fo.gx, fo.gy).y, keys[0])
        .setOrigin(F.base.ax / F.base.c.width, F.base.ay / F.base.c.height).setScale(2).setDepth(d + 0.5);
      st.anim.push({ img: img, keys: keys, f: -1, ms: 110 });
      p = iso(fo.gx, fo.gy);
      var gl = radialTex(scene, 'gw-wglow', 128, [[0, 'rgba(170,225,255,0.5)'], [0.5, 'rgba(140,200,255,0.18)'], [1, 'rgba(120,180,255,0)']]);
      st.glow.push(scene.add.image(p.x, p.y - 30, gl).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setDisplaySize(330, 220));
    });
  }

  function buildProps(scene, P, st) {
    var L = P.L, pos;
    (L.beds || []).forEach(function (b, i) {
      safe('planter', function () {
        var n = b.n || 1, ax = b.axis || 'x';
        putStrips(scene, 'planter-' + i, A.planter(n, ax, 300 + i * 7), b.gx, b.gy,
          { x0: b.gx, y0: b.gy, x1: ax === 'x' ? b.gx + n - 1 : b.gx, y1: ax === 'y' ? b.gy + n - 1 : b.gy }, 1);
        shadow(scene, st, b.gx + (ax === 'x' ? (n - 1) / 2 : 0) + 0.3, b.gy + (ax === 'y' ? (n - 1) / 2 : 0), 50 + n * 34, 30);
      });
    });
    (L.hedges || []).forEach(function (b, i) {
      safe('hedge', function () {
        var n = b.n || 1, ax = b.axis || 'x';
        putStrips(scene, 'hedge-' + i, A.hedge(n, ax, 500 + i * 13), b.gx, b.gy,
          { x0: b.gx, y0: b.gy, x1: ax === 'x' ? b.gx + n - 1 : b.gx, y1: ax === 'y' ? b.gy + n - 1 : b.gy }, 1);
        shadow(scene, st, b.gx + (ax === 'x' ? (n - 1) / 2 : 0) + 0.35, b.gy + (ax === 'y' ? (n - 1) / 2 : 0), 50 + n * 36, 36);
      });
    });
    var bench = art('bench', A.bench);
    (L.benches || []).forEach(function (b) {
      safe('bench', function () {
        var img = put(scene, 'bench', bench, b.gx, b.gy, -1);
        if (b.dir === 'left' || b.dir === 'down') img.setFlipX(true);
        shadow(scene, st, b.gx + 0.1, b.gy + 0.1, 84, 20);
      });
    });
    var lampA = art('lamp', function () { return A.lamp('plain'); }), lampG = art('lamp-g', function () { return A.lamp('garland'); });
    (L.lamps || []).forEach(function (l, i) {
      safe('lamp', function () {
        var Lp = l.g ? lampG : lampA;
        put(scene, l.g ? 'lamp-g' : 'lamp', Lp, l.gx, l.gy, 3);
        pos = iso(l.gx, l.gy);
        light(scene, st, pos.x + Lp.lx, pos.y + Lp.ly, pos.y, 300, i * 1.7);
        shadow(scene, st, l.gx + 0.1, l.gy, 30, 70);
      });
    });
    if (L.lantern) safe('lantern', function () {
      var La = art('lamp-arm', function () { return A.lamp('arm'); });
      put(scene, 'lamp-arm', La, L.lantern.gx, L.lantern.gy, 3);
      pos = iso(L.lantern.gx, L.lantern.gy);
      light(scene, st, pos.x + La.lx, pos.y + La.ly, pos.y + 6, 320, 2.4);
      shadow(scene, st, L.lantern.gx + 0.1, L.lantern.gy, 30, 70);
    });
    (L.stoneLanterns || []).forEach(function (l, i) {
      safe('slantern', function () {
        var S = art('slantern', A.stoneLantern);
        put(scene, 'slantern', S, l.gx, l.gy, 2);
        pos = iso(l.gx, l.gy);
        light(scene, st, pos.x, pos.y + S.ly, pos.y, 200, 4 + i);
        shadow(scene, st, l.gx + 0.1, l.gy, 30, 30);
      });
    });
    if (L.market) safe('stall', function () {
      var m = L.market;
      putStrips(scene, 'stall', art('stall', A.stall), m.x0, m.y0, m, 1);
      shadow(scene, st, (m.x0 + m.x1) / 2 + 0.5, m.y0 + 0.2, 190, 70);
      pos = iso((m.x0 + m.x1) / 2, m.y0 + 0.9);
      light(scene, st, pos.x, pos.y - 48, pos.y + 10, 220, 5.1);
    });
    if (L.arch) safe('arch', function () {
      var a = L.arch;
      putStrips(scene, 'arch', art('arch', function () { return A.arch(31); }), a.gx, a.gy, { x0: a.gx, y0: a.gy, x1: a.gx, y1: a.gy + 1 }, 6);
    });
    var makers = {
      barrel: A.barrel, crates: function () { return A.crate(true); }, crate: function () { return A.crate(false); }, sacks: A.sacks,
      pumpkins: A.pumpkins, sign: A.sign, well: function () { return A.well(3); }, rock: function () { return A.rock(1); }, mushrooms: A.mushrooms
    };
    var shw = { barrel: 34, crates: 50, crate: 44, sacks: 44, pumpkins: 40, sign: 26, well: 80, rock: 40, urn: 40 };
    (L.clutter || []).forEach(function (c, i) {
      safe('clutter', function () {
        var P2 = c.k === 'urn' ? A.urn(40 + i) : (makers[c.k] ? art(c.k, makers[c.k]) : null);
        if (!P2) return;
        put(scene, c.k === 'urn' ? 'urn-' + i : c.k, P2, c.gx, c.gy, 2);
        if (shw[c.k]) shadow(scene, st, c.gx + 0.1, c.gy + 0.05, shw[c.k], c.k === 'well' ? 60 : 24);
      });
    });
  }

  function buildNature(scene, P, st) {
    var L = P.L, r = A.rng(501), i;
    function tree(name, T, gx, gy, amp) {
      put(scene, name + '-t', T.trunk, gx, gy, 1);
      var c = put(scene, name + '-c', T.canopy, gx, gy, 2);
      st.sway.push({ img: c, bx: c.x, amp: amp, ph: r() * 6.283, sp: 0.0009 + r() * 0.0004 });
      shadow(scene, st, gx + 0.5, gy + 0.2, T.sw * 1.9, T.sw * 0.9);
    }
    (L.trees || []).forEach(function (t, j) {
      safe('tree', function () { tree('tree-' + t.k + (j % 2), art('tree-' + t.k + (j % 2), function () { return A.tree(t.k, 11 + (j % 2) * 5 + t.k.length); }), t.gx, t.gy, 2); });
    });
    if (L.willow) safe('willow', function () {
      var T = art('willow', function () { return A.willow(91); }), wl = L.willow, pos = iso(wl.gx, wl.gy);
      put(scene, 'willow-t', T.trunk, wl.gx, wl.gy, 1);
      var key = tex(scene, 'gw-willow-c', T.canopy.c), TX = scene.textures.get(key), n = 17, hh = T.canopy.c.height, ww = T.canopy.c.width, ph = r() * 6.283;
      for (i = 0; i < n; i++) {
        var y0 = Math.round(i * hh / n), y1 = Math.round((i + 1) * hh / n), fn = 'h' + i;
        if (!TX.has(fn)) TX.add(fn, 0, 0, y0, ww, y1 - y0);
        var bx = pos.x - T.canopy.ax * 2, img = scene.add.image(bx, pos.y - T.canopy.ay * 2 + y0 * 2, key, fn).setOrigin(0, 0).setScale(2).setDepth(GW.depth(wl.gx, wl.gy) + 2);
        st.sway.push({ img: img, bx: bx, amp: 7 * Math.pow(i / (n - 1), 1.6), ph: ph + i * 0.22, sp: 0.0011 });
      }
      shadow(scene, st, wl.gx + 0.6, wl.gy + 0.3, 330, 150);
    });
    (L.cones || []).forEach(function (c, j) {
      safe('cone', function () { put(scene, 'cone-' + (j % 2), art('cone-' + (j % 2), function () { return A.cone(7 + j % 2); }), c.gx, c.gy, 1); shadow(scene, st, c.gx + 0.2, c.gy + 0.05, 60, 70); });
    });
    (L.bushes || []).forEach(function (b, j) {
      safe('bush', function () {
        var nm = 'bush-' + b.k + (j % 3), img = put(scene, nm, art(nm, function () { return A.bush(b.k, 120 + j * 3); }), b.gx, b.gy, 1);
        st.sway.push({ img: img, bx: img.x, amp: 0.8, ph: r() * 6.283, sp: 0.0013 });
        shadow(scene, st, b.gx + 0.2, b.gy + 0.05, 84, 30);
      });
    });
    var po = L.pond;
    if (po) safe('pond', function () {
      var lily = art('lily', function () { return A.lily(false); }), lilyF = art('lilyf', function () { return A.lily(true); });
      for (i = 0; i < 9; i++) {
        var a = r() * 6.283, q = 0.2 + r() * 0.42, gx = po.gx + Math.cos(a) * po.rx * q, gy = po.gy + Math.sin(a) * po.ry * q;
        var im = put(scene, i % 3 ? 'lily' : 'lilyf', i % 3 ? lily : lilyF, gx, gy, 0).setDepth(DEPTH.decal);
        st.bob.push({ img: im, by: im.y, ph: r() * 6.283 });
      }
      for (i = 0; i < 7; i++) {
        var a2 = 0.4 + i * 0.9, gx2 = po.gx + Math.cos(a2) * po.rx * 0.86, gy2 = po.gy + Math.sin(a2) * po.ry * 0.86;
        var rd = put(scene, 'reeds-' + (i % 3), art('reeds-' + (i % 3), function () { return A.reeds(60 + i % 3); }), gx2, gy2, 1);
        st.sway.push({ img: rd, bx: rd.x, amp: 0.8, ph: r() * 6.283, sp: 0.0016 });
      }
      var pp = iso(po.gx, po.gy);
      var gl = radialTex(scene, 'gw-wglow', 128, [[0, 'rgba(170,225,255,0.5)'], [0.5, 'rgba(140,200,255,0.18)'], [1, 'rgba(120,180,255,0)']]);
      st.glow.push(scene.add.image(pp.x, pp.y, gl).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setDisplaySize(360, 190));
    });
  }

  function buildFx(scene, st) {
    var pk = [0xf6adc8, 0xdccdf9, 0xffdcea, 0xffffff].map(function (c, i) { return pixTex(scene, 'gw-petal-' + i, 2, 1, c); });
    var pollen = pixTex(scene, 'gw-pollen', 1, 1, 0xfff0a0);
    [0xe0702a, 0xf0a030, 0xc04030, 0x9a6a30].forEach(function (c, i) { pixTex(scene, 'gw-leaf-' + i, 2, 2, c); });       // v18 autumn leaves
    pixTex(scene, 'gw-frost', 1, 1, 0xeaf4ff);                                                                       // v18 winter sparkle
    var r = A.rng(777), i, x, y, img, B = BOUNDS, cx = B.x + B.w / 2, cy = B.y + B.h / 2;
    for (i = 0; i < 46; i++) {
      x = GX0 + r() * GW_; y = GY0 + r() * GH_;
      img = scene.add.image(x, y, pk[i % pk.length]).setScale(2).setDepth(DEPTH.drift).setAlpha(0.9);
      st.drift.push({ img: img, bx: x, by: y, ph: r() * 6.28, sp: 0.012 + r() * 0.02, amp: 14 + r() * 16, a0: 0.9, kind: 'petal', ix: i });
    }
    for (i = 0; i < 50; i++) {
      x = GX0 + r() * GW_; y = GY0 + r() * GH_;
      img = scene.add.image(x, y, pollen).setScale(2).setDepth(DEPTH.drift).setAlpha(0.7);
      st.drift.push({ img: img, bx: x, by: y, ph: r() * 6.28, sp: 0.004 + r() * 0.008, amp: 8 + r() * 10, a0: 0.7, kind: 'pollen', ix: i });
    }
    // soft sun shafts from the upper left
    var sk = 'gw-shaft';
    if (!scene.textures.exists(sk)) {
      var c = document.createElement('canvas'); c.width = 64; c.height = 256;
      var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 0);
      gr.addColorStop(0, 'rgba(255,232,170,0)'); gr.addColorStop(0.5, 'rgba(255,232,170,0.55)'); gr.addColorStop(1, 'rgba(255,232,170,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
      g.globalCompositeOperation = 'destination-in';
      var gv = g.createLinearGradient(0, 0, 0, 256);
      gv.addColorStop(0, 'rgba(0,0,0,0.9)'); gv.addColorStop(0.7, 'rgba(0,0,0,0.5)'); gv.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gv; g.fillRect(0, 0, 64, 256);
      scene.textures.addCanvas(sk, c);
    }
    [[-520, 250, 150], [-250, 120, 230], [60, 60, 170], [330, 110, 260], [640, 250, 150], [-80, 420, 200]].forEach(function (s, j) {
      img = scene.add.image(s[0], s[1], sk).setOrigin(0.5, 0).setBlendMode(BM('ADD')).setDepth(DEPTH.shaft).setRotation(-0.62).setDisplaySize(s[2], 1050).setAlpha(0.2);
      st.shafts.push({ img: img, ph: j * 1.3 });
    });
    st.grade = scene.add.rectangle(cx, cy, 9000, 7000, DAY_GRADE, 1).setBlendMode(BM('MULTIPLY')).setDepth(DEPTH.grade);
    st.bloom = scene.add.rectangle(cx, cy, 9000, 7000, 0xffb070, 0.05).setBlendMode(BM('ADD')).setDepth(DEPTH.bloom);
    var vk = radialTex(scene, 'gw-vignette', 512, [[0, 'rgba(0,0,0,0)'], [0.62, 'rgba(0,0,0,0)'], [1, 'rgba(14,8,30,0.62)']]);
    st.vign = scene.add.image(cx, cy + 180, vk).setDisplaySize(B.w * 1.45, B.h * 1.3).setDepth(DEPTH.vignette);
  }

  // ---------- per-frame animation ----------
  function updateWorld(st, time) {
    var i, s;
    for (i = 0; i < st.glints.length; i++) {
      var ga = 0.5 + 0.5 * Math.sin(time * 0.0021 + i * 2.094);
      st.glints[i].setAlpha(ga * ga * st.glintK);
    }
    if (st.wave) { st.wave.x = GX0 + Math.round(Math.sin(time * 0.0006) * 4) * 2; st.wave.setAlpha((0.55 + 0.3 * Math.sin(time * 0.0013)) * st.glintK); }
    for (i = 0; i < st.anim.length; i++) {
      var a = st.anim[i], f = Math.floor(time / a.ms) % a.keys.length;
      if (a.f !== f) { a.f = f; a.img.setTexture(a.keys[f]); }
    }
    for (i = 0; i < st.sway.length; i++) { s = st.sway[i]; s.img.x = s.bx + Math.round(Math.sin(time * s.sp + s.ph) * s.amp); }
    for (i = 0; i < st.bob.length; i++) { s = st.bob[i]; s.img.y = s.by + Math.round(Math.sin(time * 0.0015 + s.ph)) * 2; }
    for (i = 0; i < st.drift.length; i++) {
      var d = st.drift[i];
      d.img.x = d.bx + Math.sin(time * 0.0007 + d.ph) * d.amp;
      d.img.y = GY0 + mod(d.by - GY0 + time * d.sp, GH_);
    }
    for (i = 0; i < st.lights.length; i++) { var l = st.lights[i]; l.img.setAlpha(l.base * (0.93 + 0.07 * Math.sin(time * 0.009 + l.ph))); }
    for (i = 0; i < st.shafts.length; i++) { s = st.shafts[i]; s.img.setAlpha(st.shaftK * (0.75 + 0.25 * Math.sin(time * 0.0005 + s.ph))); }
  }

  // =====================================================================================================
  // v18 seasons: spring (the original look), summer, autumn, winter. Manual (GW.Season, below).
  // Every registered scenery canvas (ground, canopies, bushes, hedges, planters, reeds, lilies and the three
  // buildings' roofs and ivy) keeps a snapshot of its spring pixels; a season change repaints the same canvas
  // in place from a recolour of that snapshot (cached per season) and refreshes the texture. No per-frame work.
  // =====================================================================================================
  var SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  var SEAS = { cur: 'spring', reg: {}, base: {}, cache: {}, scene: null, st: null };
  var SEASON_GRADE = { spring: 0xffffff, summer: 0xfff9e8, autumn: 0xffe9cc, winter: 0xdce6ff };   // multiplied into the day/night grade
  var SEASON_BLOOM = { spring: 1, summer: 1.7, autumn: 1.1, winter: 0.7 };
  function rgbOf(c) { return [c >> 16 & 255, c >> 8 & 255, c & 255]; }
  function rampOf(list) { return list.map(rgbOf); }
  var RMP = {
    grassAut: rampOf([0x55501f, 0x726a27, 0x927f2f, 0xb09a3c, 0xcbb554]),
    oakAut: rampOf([0x6a2a18, 0xa04a1c, 0xd0702a, 0xe8962e, 0xf4bc48]),
    lindenAut: rampOf([0x8a5a18, 0xc08a20, 0xe0b030, 0xf0cc48, 0xfae272]),
    willowAut: rampOf([0x7a6a20, 0xa89430, 0xcdb440, 0xe4cc5a, 0xf2e07c]),
    bushAut: rampOf([0x3f4a20, 0x5c6422, 0x7a7a2a, 0xa08a30, 0xc0a040]),
    reedAut: rampOf([0x6a5230, 0x8a6c3c, 0xa8864a, 0xc4a05a, 0xd8b870]),
    ivyAut: rampOf([0x6a1a24, 0x9a2a30, 0xc8453a, 0xe06a48, 0xf09060]),
    pinkAut: rampOf([0x7a1e22, 0xa8302a, 0xd0502e, 0xe8763c, 0xf5a060]),
    violetAut: rampOf([0x4a1a3a, 0x702848, 0x9a3c52, 0xc05c64, 0xdc8878]),
    mumAut: rampOf([0xa8452a, 0xd06a2a, 0xe8a030]),
    leafSum: rampOf([0x25683a, 0x3a8a40, 0x5aaa48, 0x82c860, 0xaee07c]),
    grassWin: rampOf([0xa9bbd4, 0xc2d1e5, 0xd9e5f2, 0xedf3fa, 0xfdfeff]),
    frostWin: rampOf([0x6f7e98, 0x93a4bd, 0xbccbdf, 0xe0eaf5, 0xffffff]),
    coneWin: rampOf([0x1f4a44, 0x2f6a58, 0x6a9a90, 0xcfe0e6, 0xffffff]),
    bushWin: rampOf([0x35564f, 0x4d7468, 0xa8c4c0, 0xe4eef2, 0xffffff]),
    willowWin: rampOf([0x8a8a68, 0xa8a888, 0xc8c6a8, 0xe4e2cc, 0xf2f0e0]),
    reedWin: rampOf([0x9a8a6a, 0xb8a888, 0xd0c4a4, 0xe4dcc4, 0xf0eadc]),
    ivyWin: rampOf([0x4a3e38, 0x625248, 0x7c6a5c, 0x988676, 0xb4a290])
  };
  function hsh(x, y, s) {
    var h = (x | 0) * 374761393 + (y | 0) * 668265263 + (s | 0) * 2246822519;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function strHash(str) { var h = 7; for (var i = 0; i < str.length; i++) h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0; return h; }
  function hslOf(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, sa = 0;
    if (d > 0) {
      sa = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return [h, sa, l];
  }
  function hue2(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
  function rgbFromHsl(h, sa, l) {
    h = ((h % 360) + 360) % 360 / 360; sa = Math.max(0, Math.min(1, sa)); l = Math.max(0, Math.min(1, l));
    if (sa === 0) { var v = Math.round(l * 255); return [v, v, v]; }
    var q = l < 0.5 ? l * (1 + sa) : l + sa - l * sa, p = 2 * l - q;
    return [Math.round(hue2(p, q, h + 1 / 3) * 255), Math.round(hue2(p, q, h) * 255), Math.round(hue2(p, q, h - 1 / 3) * 255)];
  }
  function rampAt(R, t) {
    t = Math.max(0, Math.min(1, t)) * (R.length - 1);
    var i = Math.min(R.length - 2, Math.floor(t)), f = t - i, a = R[i], b = R[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  // v19: smooth (clumpy) noise for the winter repaint, so snow and frost lie in soft patches instead of single-pixel speckle
  function sn(x, y, s, sc) {
    var fx = x / sc, fy = y / sc, xi = Math.floor(fx), yi = Math.floor(fy), xf = fx - xi, yf = fy - yi;
    xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
    var a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  }
  function lt(l) { return (l - 0.18) / 0.62; }                       // lightness -> ramp position
  function put3(d, i, c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }

  var PALS = (function () {                                          // exact palette colours used by buildings.js
    var m = {};
    function add(list, fam) { list.forEach(function (h, i) { m[parseInt(h.slice(1), 16)] = { f: fam, i: i }; }); }
    add(['#9db3dc', '#7f97c6', '#657db0', '#4e6394', '#3a4a76'], 'roof'); add(['#f6a07c', '#e57a5c', '#cc5a4a', '#a8433f', '#7c2e33'], 'roof');
    add(['#a5cdf0', '#7fb0e2', '#5f90cc', '#4671ac', '#335287'], 'roof'); add(['#2a5f3a', '#3b8246', '#5aa852', '#8bcf68'], 'ivy');
    return m;
  })();
  var SNOWROOF = [[255, 255, 255], [240, 245, 252], [223, 232, 245], [201, 214, 234], [180, 195, 220]], SNOWP = [0.97, 0.92, 0.8, 0.64, 0.5];

  function seasonKind(key) {
    var m;
    if (key === 'gw-ground') return { k: 'ground' };
    if ((m = /^gw-tree-(oak|linden|blossom|violet)\d-c$/.exec(key))) return { k: 'canopy', v: m[1] };
    if (key === 'gw-willow-c') return { k: 'canopy', v: 'willow' };
    if (/^gw-cone/.test(key)) return { k: 'cone' };
    if (/^gw-bush-/.test(key)) return { k: 'bush' };
    if (/^gw-(hedge-|arch$)/.test(key)) return { k: 'hedge' };
    if (/^gw-planter-/.test(key)) return { k: 'planter' };
    if (/^gw-reeds-/.test(key)) return { k: 'reeds' };
    if (/^gw-lily/.test(key)) return { k: 'lily' };
    if (/^gwb-(castle|shop|cottage)$/.test(key)) return { k: 'building' };
    return null;
  }
  function regTex(key, canvas) { var k = seasonKind(key); if (k && canvas && !SEAS.reg[key]) SEAS.reg[key] = { c: canvas, spec: k, seed: strHash(key) }; }

  function recolor(base, w, h, season, spec, seed) {
    var out = new ImageData(new Uint8ClampedArray(base.data), w, h), d = out.data, n = w * h, k = spec.k, v = spec.v, i, x, y, p, r, g, b, a, hsl, H, S, L, c, u;
    for (p = 0; p < n; p++) {
      i = p * 4; a = d[i + 3]; if (a < 8) continue;
      x = p % w; y = (p / w) | 0; r = d[i]; g = d[i + 1]; b = d[i + 2];
      if (k === 'building') {
        var e = PALS[(r << 16) | (g << 8) | b]; if (!e) continue;
        if (e.f === 'roof') { if (season === 'winter' && sn(x, y, seed, 5) * 0.75 + sn(x, y, seed + 9, 2) * 0.25 < SNOWP[e.i]) put3(d, i, SNOWROOF[e.i]); continue; }
        hsl = hslOf(r, g, b); L = lt(hsl[2]);                                           // ivy
        if (season === 'autumn') put3(d, i, rampAt(RMP.ivyAut, L + (hsh(x, y, seed + 1) - 0.5) * 0.25));
        else if (season === 'winter') put3(d, i, rampAt(RMP.ivyWin, L));
        else if (season === 'summer') put3(d, i, rgbFromHsl(hsl[0] - 4, Math.min(1, hsl[1] * 1.12), hsl[2] + 0.02));
        continue;
      }
      hsl = hslOf(r, g, b); H = hsl[0]; S = hsl[1]; L = hsl[2]; u = hsh(x, y, seed);
      var green = S > 0.16 && H >= 62 && H <= 178, pink = S > 0.2 && (H >= 300 || H <= 16) && L > 0.38, violet = S > 0.18 && H >= 228 && H < 300,
          yel = S > 0.42 && H > 16 && H < 62, bluef = S > 0.3 && H >= 222 && H < 245, water = k === 'ground' && S > 0.22 && H >= 183 && H < 224,
          flower = !green && (pink || violet || yel || (k !== 'ground' && bluef)) && (k !== 'ground' || L > 0.45);
      if (k === 'ground') {
        if (green && L > 0.24) {
          if (season === 'autumn') { var ga = rampAt(RMP.grassAut, lt(L) + (u - 0.5) * 0.2); if (u > 0.93) ga = rampAt(RMP.pinkAut, 0.2 + L * 0.3); put3(d, i, ga); }
          else if (season === 'winter') put3(d, i, rampAt(RMP.grassWin, lt(L) + (sn(x, y, seed + 3, 6) - 0.5) * 0.14));
          else if (season === 'summer') { put3(d, i, rgbFromHsl(H - 5, Math.min(1, S * 1.12), L + 0.025)); if (u > 0.9915) put3(d, i, rgbOf(FLOWERS[(u * 9973 | 0) % FLOWERS.length])); }
        } else if (pink && !green) {
          if (season === 'autumn') put3(d, i, rampAt(RMP.pinkAut, lt(L)));
          else if (season === 'winter') put3(d, i, rampAt(RMP.grassWin, 0.55));
          else if (season === 'summer') put3(d, i, rampAt(RMP.leafSum, lt(L) * 0.8));
        } else if (flower) {
          if (season === 'autumn') put3(d, i, u < 0.55 ? rampAt(RMP.grassAut, lt(L)) : rampAt(RMP.mumAut, u));
          else if (season === 'winter') put3(d, i, rampAt(RMP.grassWin, 0.6));
        } else if (water) {
          if (season === 'winter') { var wi = 0.26 + 0.12 * sn(x, y, seed + 4, 7); put3(d, i, [r + (200 - r) * wi, g + (224 - g) * wi, b + (240 - b) * wi]); }
        } else if (season === 'winter' && S < 0.36 && L > 0.38 && H > 8 && H < 55) {      // paving: a patchy dusting
          var pv = sn(x, y, seed + 6, 6), pk = pv < 0.3 ? 0.78 : 0.34 + 0.12 * pv; put3(d, i, [r + (238 - r) * pk, g + (244 - g) * pk, b + (250 - b) * pk]);
        }
        continue;
      }
      // scenery (canopies, bushes, hedges, planters, cone, reeds, lilies)
      if (season === 'autumn') {
        if (green) {
          var R2 = k === 'reeds' ? RMP.reedAut : k === 'bush' || k === 'hedge' || k === 'planter' ? RMP.bushAut : k === 'cone' ? null : v === 'linden' ? RMP.lindenAut : v === 'willow' ? RMP.willowAut : RMP.oakAut;
          if (!R2) { put3(d, i, rgbFromHsl(H + 4, S * 0.85, L - 0.02)); continue; }
          var tt = lt(L) + (u - 0.5) * 0.28; if (u > 0.9) tt -= 0.28;
          put3(d, i, rampAt(R2, tt));
        } else if (pink) {
          if (k === 'canopy') put3(d, i, rampAt(RMP.pinkAut, lt(L) + (u - 0.5) * 0.2));
          else put3(d, i, u < 0.4 ? [138, 106, 60] : rampAt(RMP.mumAut, u));
        } else if (violet) {
          if (k === 'canopy') put3(d, i, rampAt(RMP.violetAut, lt(L) + (u - 0.5) * 0.2));
          else put3(d, i, u < 0.4 ? [138, 106, 60] : rampAt(RMP.mumAut, u));
        } else if (flower) put3(d, i, u < 0.4 ? [138, 106, 60] : rampAt(RMP.mumAut, u));
      } else if (season === 'winter') {
        if (k === 'canopy') {
          var dropP = v === 'willow' ? 0.3 : 0.47;
          if (green || pink || violet || (L < 0.2)) {
            if (sn(x, y, seed + 5, 6) < dropP * 0.85) { d[i + 3] = 0; continue; }
            put3(d, i, rampAt(v === 'willow' ? RMP.willowWin : RMP.frostWin, lt(L) + (sn(x, y, seed + 7, 5) - 0.5) * 0.14));
          }
        } else if (k === 'cone') { if (green) put3(d, i, rampAt(RMP.coneWin, lt(L) * 1.05 + (u - 0.5) * 0.16)); }
        else if (k === 'bush' || k === 'hedge') { if (green) put3(d, i, rampAt(RMP.bushWin, lt(L) + (sn(x, y, seed + 8, 3) - 0.5) * 0.2)); else if (flower) put3(d, i, sn(x, y, seed + 2, 2) < 0.7 ? [238, 244, 250] : [107, 90, 74]); }
        else if (k === 'planter') { if (green) put3(d, i, rampAt(RMP.bushWin, lt(L) + (sn(x, y, seed + 8, 3) - 0.5) * 0.2)); else if (flower) put3(d, i, sn(x, y, seed + 2, 2) < 0.75 ? [240, 246, 252] : [107, 90, 74]); }
        else if (k === 'reeds') { if (green) put3(d, i, rampAt(RMP.reedWin, lt(L))); }
        else if (k === 'lily') { if (sn(x, y, seed, 3) < 0.55) d[i + 3] = 0; else put3(d, i, [216, 235, 242]); }
      } else if (season === 'summer') {
        if (green) put3(d, i, rgbFromHsl(H - 5, Math.min(1, S * 1.12), L + 0.025));
        else if (k === 'canopy' && v === 'blossom' && pink) { if (u < 0.07) { /* a few blossoms linger */ } else put3(d, i, rampAt(RMP.leafSum, lt(L) * 0.85 + (u - 0.5) * 0.15)); }
        else if (k === 'canopy' && v === 'violet') put3(d, i, rgbFromHsl(H, Math.min(1, S * 1.1), L + 0.01));
        else if (flower && k !== 'canopy') put3(d, i, rgbFromHsl(H, Math.min(1, S * 1.28), L + 0.035));
      }
    }
    return out;
  }
  function refreshTex(scene, key) {
    var T = null; try { T = scene.textures.get(key); } catch (e) {}
    if (T && typeof T.refresh === 'function') T.refresh();
    else if (T && T.source && T.source[0] && T.source[0].update) T.source[0].update();
  }
  function paintSeason(scene, ent, key, season) {
    var c = ent.c, ctx = c.getContext('2d'), w = c.width, h = c.height;
    if (!SEAS.base[key]) SEAS.base[key] = ctx.getImageData(0, 0, w, h);
    var data;
    if (season === 'spring') data = SEAS.base[key];
    else { var ck = key + '|' + season; data = SEAS.cache[ck] || (SEAS.cache[ck] = recolor(SEAS.base[key], w, h, season, ent.spec, ent.seed)); }
    ctx.putImageData(data, 0, 0); refreshTex(scene, key);
  }
  function seasonFx(scene, st, season) {
    var leaf = ['gw-leaf-0', 'gw-leaf-1', 'gw-leaf-2', 'gw-leaf-3'], petal = ['gw-petal-0', 'gw-petal-1', 'gw-petal-2', 'gw-petal-3'];
    for (var i = 0; i < st.drift.length; i++) {
      var d = st.drift[i]; if (!d.kind) continue;
      if (d.sp0 == null) d.sp0 = d.sp;
      var off = false, key = null, mult = 1, sc = 2;
      if (d.kind === 'petal') {
        if (season === 'spring') key = petal[d.ix % 4];
        else if (season === 'autumn') { key = leaf[d.ix % 4]; mult = 1.9; }
        else off = true;
      } else {
        if (season === 'autumn') off = true;
        else if (season === 'winter') { key = 'gw-frost'; mult = 0.55; } else key = 'gw-pollen';
      }
      d.off = off; d.img.setVisible(!off && (st.driftK == null || st.driftK > 0.02));
      if (key && scene.textures.exists(key)) d.img.setTexture(key);
      d.sp = d.sp0 * mult;
    }
  }
  function applySeason(scene, season) {
    var st = scene && scene.__gwWorld; if (!st) return;
    SEAS.scene = scene; SEAS.st = st;
    ['gwb-castle', 'gwb-shop', 'gwb-cottage'].forEach(function (k) {         // buildings.js textures (built after the world)
      if (SEAS.reg[k] || !scene.textures.exists(k)) return;
      var T = scene.textures.get(k), src = T && (T.getSourceImage ? T.getSourceImage() : null);
      if (src && src.getContext) regTex(k, src);
    });
    Object.keys(SEAS.reg).forEach(function (key) { safe('season-' + key, function () { paintSeason(scene, SEAS.reg[key], key, season); }); });
    st.season = season; seasonFx(scene, st, season);
    World.setDaylight(scene, st.lastT != null ? st.lastT : 0.3);
  }

  // ---------- public API ----------
  World.DEFAULT_LAYOUT = DEFAULT_LAYOUT;
  World.plan = plan;

  World.build = function (scene, layout) {
    var P = null, st = { glints: [], wave: null, anim: [], sway: [], bob: [], drift: [], lights: [], shadows: [], shafts: [], glow: [], glintK: 1, shaftK: 0.1 };
    try { P = plan(layout); } catch (e) { warn('plan', e && e.message); return { blocked: new Set(), spots: {}, bounds: BOUNDS, center: iso(20, 14.5) }; }
    var out = { blocked: P.blocked, spots: P.spots, bounds: { x: BOUNDS.x, y: BOUNDS.y, w: BOUNDS.w, h: BOUNDS.h }, center: iso(20, 14.5) };
    A = GW.WorldArt;
    if (!A || !scene) { warn('js/world-art.js is not loaded; scenery skipped'); return out; }
    scene.__gwWorld = st; st.P = P; ART = {}; SEAS.reg = {}; SEAS.base = {}; SEAS.cache = {};
    safe('ground', function () { buildGround(scene, P, st); });
    safe('structures', function () { buildStructures(scene, P, st); });
    safe('props', function () { buildProps(scene, P, st); });
    safe('nature', function () { buildNature(scene, P, st); });
    safe('fx', function () { buildFx(scene, st); });
    safe('events', function () {
      var onUpd = function (time) { safe('update', function () { updateWorld(st, time); }); };
      scene.events.on('update', onUpd);
      scene.events.once('shutdown', function () { scene.events.off('update', onUpd); });
    });
    safe('daylight', function () { World.setDaylight(scene, 0.3); });
    SEAS.scene = scene;
    if (SEAS.cur !== 'spring') safe('season', function () { applySeason(scene, SEAS.cur); });
    return out;
  };

  World.setDaylight = function (scene, t) {
    var st = scene && scene.__gwWorld, i;
    if (!st || !st.grade) return;
    t = mod(t, 1);
    var n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t);                          // 1 at midnight, 0 at noon
    var night = smooth(0.5, 0.9, n);
    var dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - night * 0.7);
    var wr = st.wRain || 0, wf = st.wFog || 0, oc = Math.min(1, wr + 0.55 * wf);   // v10 weather (World.setWeather)
    st.lastT = t;
    var gc = mixc(mixc(DAY_GRADE, DUSK_GRADE, dusk), NIGHT_GRADE, night);
    var inRim = false; try { inRim = !!((GW.Rim && GW.Rim.active && GW.Rim.active()) || (GW.Cay && GW.Cay.active && GW.Cay.active())); } catch (e) {}
    var sg = inRim ? 0xffffff : (SEASON_GRADE[st.season || 'spring'] || 0xffffff);              // v18.1: the Rimeveil keeps its own look in every season
    if (sg !== 0xffffff) gc = mixc(gc, mulc(gc, sg), 1 - 0.55 * night);                   // v18 seasonal tint (softer at night)
    if (wr > 0.001) gc = mixc(gc, mulc(gc, RAIN_GRADE), wr);
    if (wf > 0.001) gc = mixc(gc, mulc(gc, FOG_GRADE), wf);
    st.grade.setFillStyle(gc, 1);
    st.bloom.setFillStyle(mixc(mixc(0xffb070, 0xff8a50, dusk), 0x4a3a9a, night), (0.05 * (inRim ? 1 : (SEASON_BLOOM[st.season || 'spring'] || 1)) + 0.09 * dusk + 0.07 * night) * (1 - 0.6 * oc));
    st.vign.setAlpha(0.6 + 0.4 * night);
    st.glintK = 1 - 0.55 * night;
    st.shaftK = (1 - night) * (0.13 + 0.16 * dusk) * (1 - oc);
    for (i = 0; i < st.shafts.length; i++) st.shafts[i].img.setAlpha(st.shaftK);
    for (i = 0; i < st.glints.length; i++) st.glints[i].setAlpha(0.6 * st.glintK);
    var len = 1 + 1.5 * dusk, sa = (0.5 + 0.2 * dusk) * (1 - 0.75 * night) * (1 - 0.6 * oc);
    for (i = 0; i < st.shadows.length; i++) {
      var s = st.shadows[i], add = s.len * (len - 1);
      s.img.setDisplaySize(s.w + add, s.h + add * 0.12);
      s.img.x = s.x + s.w * 0.16 + add * 0.5; s.img.y = s.y + s.h * 0.1 + add * 0.1;
      s.img.setAlpha(sa);
    }
    for (i = 0; i < st.lights.length; i++) {
      var l = st.lights[i];
      l.base = l.pool ? (0.9 * night + 0.22 * dusk * (1 - night)) : (0.16 + 0.74 * night + 0.25 * dusk);
      l.img.setAlpha(l.base);
    }
    for (i = 0; i < st.glow.length; i++) st.glow[i].setAlpha(0.12 + 0.5 * night);
    var k = Math.min(1, night + 0.35 * dusk);
    if (st.nightK == null || Math.abs(k - st.nightK) > 0.004) {
      st.nightK = k;
      if (GW.Buildings && typeof GW.Buildings.setNight === 'function') safe('buildings.setNight', function () { GW.Buildings.setNight(k); });
    }
  };

  // v10 hook for js/weather.js: rain / fog strength 0..1. Folded into the next setDaylight call:
  // the grade turns slate (rain) or milky (fog), sun shafts and cast shadows fade, petals hide in rain.
  // v18: repaint the village for a season ('spring' | 'summer' | 'autumn' | 'winter'). Call again after GW.Buildings.build so the
  // buildings' roofs follow (GW.Season.apply() does exactly that).
  World.setSeason = function (scene, season) {
    if (SEASONS.indexOf(season) < 0) return false;
    SEAS.cur = season; safe('setSeason', function () { applySeason(scene, season); }); return true;
  };
  World.season = function () { return SEAS.cur; };
  World.seasons = SEASONS;

  World.setWeather = function (scene, w) {
    var st = scene && scene.__gwWorld;
    if (!st || !w) return;
    st.wRain = Math.max(0, Math.min(1, +w.rain || 0)); st.wFog = Math.max(0, Math.min(1, +w.fog || 0));
    var pa = 1 - st.wRain;
    if (st.driftK == null || Math.abs(pa - st.driftK) > 0.02 || (pa === 1 && st.driftK !== 1)) {
      st.driftK = pa;
      for (var i = 0; i < st.drift.length; i++) st.drift[i].img.setAlpha((st.drift[i].a0 || 0.8) * pa).setVisible(pa > 0.02 && !st.drift[i].off);
    }
  };

  // v11: clearer glints. Each map egg gets a normal-blend gold sparkle with a dark-gold rim (readable on pale blossom and
  // stone where an additive glow vanishes), a larger soft glow and a slow pulsing ring flattened onto the ground.
  // e.dx / e.dy (screen px) nudge a glint without moving its click zone. Depths start at 800000 (above trees, lamps and
  // props, still under the day/night grade); the lead may restack star and glow, the ring follows `star.gwRing`.
  World.placeEggs = function (scene, eggs) {
    var out = {};
    if (!scene || !eggs) return out;
    A = A || GW.WorldArt;
    if (!A) return out;
    var starKey = pixStar(scene);
    var glowKey = radialTex(scene, 'gw-egg-glow', 96, [[0, 'rgba(255,244,180,0.95)'], [0.35, 'rgba(255,222,120,0.38)'], [1, 'rgba(255,214,110,0)']]);
    var ringKey = ringTex(scene);
    eggs.forEach(function (e, i) {
      safe('egg', function () {
        var gx = e.gx != null ? e.gx : e.x, gy = e.gy != null ? e.gy : e.y;
        var p = iso(gx, gy), px = p.x + (e.dx || 0), py = p.y - 10 + (e.dy || 0), d = 800000 + i * 3;
        var ring = scene.add.image(px, py + 8, ringKey).setDepth(d).setAlpha(0);
        var glow = scene.add.image(px, py, glowKey).setBlendMode(BM('ADD')).setDepth(d + 1).setAlpha(0.7);
        var star = scene.add.image(px, py, starKey).setScale(2).setDepth(d + 2);
        star.gwGlow = glow; star.gwRing = ring; star.gwId = e.id; star.gwScene = scene;
        scene.tweens.add({ targets: [star, glow], alpha: { from: 0.55, to: 1 }, yoyo: true, repeat: -1,
                           duration: 800 + Math.random() * 500, delay: Math.random() * 800 });
        scene.tweens.add({ targets: star, scale: { from: 1.7, to: 2.5 }, yoyo: true, repeat: -1,
                           duration: 1000 + Math.random() * 500, delay: Math.random() * 800 });
        ring.gwTween = scene.tweens.add({ targets: ring, scale: { from: 0.35, to: 1.05 }, alpha: { from: 0.85, to: 0 }, repeat: -1,
                           duration: 1900 + Math.random() * 400, delay: Math.random() * 1500, repeatDelay: 700 });
        out[e.id] = star;
        if (e.found) World.setEggFound(star, true, 0);
      });
    });
    return out;
  };
  World.setEggFound = function (sprite, found, duration) {
    var scene = sprite && (sprite.gwScene || sprite.scene);
    if (!scene) return;
    var targets = [sprite];
    if (sprite.gwGlow) targets.push(sprite.gwGlow);
    safe('eggFound', function () {
      scene.tweens.killTweensOf(targets);
      scene.tweens.add({ targets: targets, alpha: found ? 0.15 : 1, duration: duration == null ? 400 : duration });
      if (sprite.gwRing) {
        scene.tweens.killTweensOf(sprite.gwRing);
        if (found) sprite.gwRing.setAlpha(0);
        else sprite.gwRing.gwTween = scene.tweens.add({ targets: sprite.gwRing, scale: { from: 0.35, to: 1.05 }, alpha: { from: 0.85, to: 0 }, repeat: -1, duration: 2000, repeatDelay: 700 });
      }
    });
  };
  // soft golden ring, drawn as a 2:1 ellipse so it lies on the ground like the village ripples
  function ringTex(scene) {
    var key = 'gw-egg-ring';
    if (scene.textures.exists(key)) return key;
    var c = document.createElement('canvas'); c.width = 96; c.height = 48;
    var g = c.getContext('2d');
    g.save(); g.translate(48, 24); g.scale(1, 0.5);
    g.lineWidth = 5; g.strokeStyle = 'rgba(255,226,130,0.35)'; g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,244,190,0.95)'; g.beginPath(); g.arc(0, 0, 40, 0, Math.PI * 2); g.stroke();
    g.restore();
    scene.textures.addCanvas(key, c);
    return key;
  }
  function pixStar(scene) {
    var key = 'gw-star2';
    if (scene.textures.exists(key)) return key;
    var o = A.pc(9, 9), g = o.g, RIM = 0x8a5a1c, GOLD = 0xf0c24a, PALE = 0xfff3c0;
    // dark-gold rim, then a four-pointed sparkle with a white core
    A.rect(g, 3, 0, 3, 9, RIM, 0.85); A.rect(g, 0, 3, 9, 3, RIM, 0.85); A.rect(g, 2, 2, 5, 5, RIM, 0.85);
    A.rect(g, 4, 1, 1, 7, GOLD); A.rect(g, 1, 4, 7, 1, GOLD); A.rect(g, 3, 3, 3, 3, GOLD);
    A.rect(g, 3, 3, 3, 3, PALE); A.rect(g, 4, 4, 1, 1, 0xffffff); A.rect(g, 2, 2, 1, 1, GOLD); A.rect(g, 6, 2, 1, 1, GOLD); A.rect(g, 2, 6, 1, 1, GOLD); A.rect(g, 6, 6, 1, 1, GOLD);
    return tex(scene, key, o.c);
  }

  // =====================================================================================================
  // v18 GW.Season: the manual season switch.
  //   GW.Season.get()            'spring' | 'summer' | 'autumn' | 'winter'  (default 'spring', saved in localStorage)
  //   GW.Season.set(name)        repaints the village, retunes weather, fires listeners; returns true on success
  //   GW.Season.cycle()          spring -> summer -> autumn -> winter -> spring; returns the new season
  //   GW.Season.apply()          re-apply the current season (call once after GW.Buildings.build so roofs and ivy follow)
  //   GW.Season.onChange(fn)     fn(season, prev); returns an unsubscribe function. Also a window 'gw-season' CustomEvent.
  //   GW.Season.label([s]) / GW.Season.icon([s]) / GW.Season.pick({spring:..,summer:..,autumn:..,winter:..})
  // =====================================================================================================
  var Season = (GW.Season = GW.Season || {});
  var SKEY = 'griffinwood-season-v1', SLISTEN = [];
  function storedSeason() { try { var v = window.localStorage.getItem(SKEY); return SEASONS.indexOf(v) >= 0 ? v : 'spring'; } catch (e) { return 'spring'; } }
  SEAS.cur = storedSeason();
  var SLABEL = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
  var SICON = { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' };
  Season.list = SEASONS.slice();
  Season.get = function () { return SEAS.cur; };
  Season.label = function (s) { return SLABEL[s || SEAS.cur] || ''; };
  Season.icon = function (s) { return SICON[s || SEAS.cur] || ''; };
  Season.pick = function (m, s) { m = m || {}; var v = m[s || SEAS.cur]; return v != null ? v : m.spring; };
  Season.apply = function (scene) {
    scene = scene || SEAS.scene; if (!scene) return false;
    World.setSeason(scene, SEAS.cur);
    if (GW.Weather && typeof GW.Weather.setSeason === 'function') safe('weather-season', function () { GW.Weather.setSeason(SEAS.cur); });
    return true;
  };
  Season.set = function (s, opt) {
    if (SEASONS.indexOf(s) < 0) return false;
    var prev = SEAS.cur; SEAS.cur = s;
    try { window.localStorage.setItem(SKEY, s); } catch (e) {}
    Season.apply();
    if (s !== prev || (opt && opt.force)) {
      SLISTEN.slice().forEach(function (fn) { safe('season-listener', function () { fn(s, prev); }); });
      safe('season-event', function () { if (window.dispatchEvent && window.CustomEvent) window.dispatchEvent(new window.CustomEvent('gw-season', { detail: { season: s, prev: prev } })); });
    }
    return true;
  };
  Season.cycle = function () { var n = SEASONS[(SEASONS.indexOf(SEAS.cur) + 1) % SEASONS.length]; Season.set(n); return n; };
  Season.onChange = function (fn) { if (typeof fn !== 'function') return function () {}; SLISTEN.push(fn); return function () { var i = SLISTEN.indexOf(fn); if (i >= 0) SLISTEN.splice(i, 1); }; };
})();
