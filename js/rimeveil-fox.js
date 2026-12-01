/*
 * Griffinwood v17 - the Rimeveil snow fox (Frostbrush): a shy, multi-tailed, kitsune-like fox in the realm.
 *
 * Original art. Drawn in the creatures.js part-and-finish style (auto shading by part order + soft outline) so it sits with the Rime Hart
 * and ice moths. White and ice-blue, tail tips washed with a faint aurora (teal / violet).
 *
 *   GW.RimFox.install(S?, api?)   S defaults to GW.Rim._state(). api (all optional):
 *                                   eggCount() -> { found, total }   (Rimeveil egg progress; default: counts 'rim-*' ids in localStorage griffinwood-eggs-v1)
 *   GW.RimFox.update(time, dt)    call from GW.Rim.update (only runs while the realm is active)
 *   GW.RimFox.show() / hide()     call from swapIn / swapOut (hides every sprite while away from the realm)
 *   GW.RimFox.list()              [] (a creature, not a resident)
 *   GW.RimFox.tails()             current tail count (3..6)
 *   GW.RimFox.EGG                 'rim-fox-tail-count'
 *
 * Tails: 3 at the start, 4 once 4 Rimeveil eggs are found, 5 at 8, 6 at all of them.
 * Behaviour: appears in a puff of frost, wanders short hops on walkable land, trots off when the pointer comes close and vanishes in
 * a frost puff if it lingers (or a villager walks up); stays a while, vanishes, reappears elsewhere later. Click: a lore line (and the egg once).
 * Everything fails soft.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Fox = (GW.RimFox = GW.RimFox || {});
  var EGG = Fox.EGG = 'rim-fox-tail-count', EGG_KEY = 'griffinwood-eggs-v1';
  var FW = 62, FH = 40, MIN_T = 3, MAX_T = 6;
  var S = null, api = {}, X = null;       // X = my state

  function warn() { if (root.console) console.warn.apply(console, ['[GW.RimFox]'].concat([].slice.call(arguments))); }
  function safe(n, fn) { try { return fn(); } catch (e) { warn(n, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); return null; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---------------------------------------------------------------- the pixel buffer (same recipe as creatures.js / the realm's Pix)
  var PDARK = 0x2b1c30;
  function unpack(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function pmix(a, b, t) { var A = unpack(a), B = unpack(b); return (Math.round(A[0] + (B[0] - A[0]) * t) << 16) | (Math.round(A[1] + (B[1] - A[1]) * t) << 8) | Math.round(A[2] + (B[2] - A[2]) * t); }
  function pshade(c, k) { var a = unpack(c); return pmix((Math.round(a[0] * k) << 16) | (Math.round(a[1] * k) << 8) | Math.round(a[2] * k), 0x2a3458, (1 - k) * 0.45); }
  function plight(c, t) { return pmix(c, 0xf4fbff, t); }
  function Pix(w, h) { this.ox = 0; this.oy = 0; this.w = w; this.h = h; this.id = 1; this.p = new Array(w * h).fill(null); this.k = new Int16Array(w * h); this.f = new Uint8Array(w * h); }
  Pix.prototype.part = function () { this.id++; return this; };
  Pix.prototype.set = function (x, y, c) { x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; this.p[i] = c; this.k[i] = this.id; this.f[i] = 0; };
  Pix.prototype.px = function (x, y, c) { x = Math.round(x) + this.ox; y = Math.round(y) + this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; if (this.p[i] === null) this.k[i] = this.id; this.p[i] = c; this.f[i] = 1; };
  Pix.prototype.rect = function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c); };
  Pix.prototype.ell = function (cx, cy, rx, ry, c) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, c);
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
  Pix.prototype.finish = function () {
    var W = this.w, H = this.h, src = this.p, K = this.k, F = this.f, out = src.slice(), x, y, i, c, k;
    function kid(a, b) { return (a < 0 || b < 0 || a >= W || b >= H || src[b * W + a] === null) ? 0 : K[b * W + a]; }
    function col(a, b) { return (a < 0 || b < 0 || a >= W || b >= H) ? null : src[b * W + a]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; c = src[i]; if (c === null || F[i]) continue; k = K[i];
      var u = kid(x, y - 1), l = kid(x - 1, y), r = kid(x + 1, y), d = kid(x, y + 1), lit = u < k || l < k, dark = r < k || d < k;
      if (u > k) c = pshade(c, dark ? 0.72 : 0.84); else if (lit && !dark) c = plight(c, 0.24); else if (dark && !lit) c = pshade(c, 0.74);
      out[i] = c;
    }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (src[y * W + x] !== null) continue;
      var nb = col(x, y + 1); if (nb === null) nb = col(x + 1, y); if (nb === null) nb = col(x - 1, y); if (nb === null) nb = col(x, y - 1);
      if (nb !== null) out[y * W + x] = pmix(pshade(nb, 0.42), PDARK, 0.55);
    }
    this.p = out; return this;
  };
  function mkCanvas(w, h) { var c = root.document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function toCanvas(bufs, w, h, mirror) {      // frames side by side; mirror flips each frame (art is drawn facing right, the realm's sheets face left)
    var c = mkCanvas(w * bufs.length, h), g = c.getContext('2d'), img = g.createImageData(w * bufs.length, h), d = img.data;
    bufs.forEach(function (b, f) {
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var col = b.p[y * b.w + x]; if (col === null || col === undefined) continue;
        var dx = mirror ? w - 1 - x : x, q = (y * w * bufs.length + f * w + dx) * 4;
        d[q] = (col >> 16) & 255; d[q + 1] = (col >> 8) & 255; d[q + 2] = col & 255; d[q + 3] = 255;
      }
    });
    g.putImageData(img, 0, 0); return c;
  }

  // ---------------------------------------------------------------- the fox (drawn facing right; 44 x 34; paws on row 31)
  var FUR = 0xe8f4fa, FURD = 0xb4d2e6, FURL = 0xffffff, MASK = 0xd4e8f4, SOCK = 0x6f92b8, NOSE = 0x24304e, EYE = 0x2b2140, EAR = 0xf2bcd0;
  var TIPS = [0x8ff0dc, 0xb9a6ff, 0x9fe0ff];        // aurora tints at the tail tips (teal, violet, sky)
  var GY = 31;
  function drawFox(b, pose, f, n) {
    var walk = pose === 'walk', wi = f % 4, step = walk ? [2, 0, -2, 0][wi] : 0, lift = walk ? [0, 2, 0, 2][wi] : 0, bob = walk && (wi & 1) ? 1 : 0, i, t;
    var Hx = 33, Hy = 14 + (pose === 'stand' && f === 1 ? 1 : 0) + bob;
    function leg(x, top, dx, up, c, sock) { for (var y = top; y < GY - up; y++) { var k = (y - top) / (GY - top), xx = x + Math.round(dx * k); b.set(xx, y, c); if (y < GY - 5) b.set(xx + 1, y, c); else if (sock) b.set(xx, y, sock); } b.rect(x + Math.round(dx), GY - up - 1, 2, 2, SOCK); }
    // far legs
    b.part(); leg(14 - step * 0.5, 22, step * 0.4, lift && wi === 1 ? 2 : 0, FURD, SOCK); leg(27 + step * 0.5, 22, -step * 0.4, lift && wi === 3 ? 2 : 0, FURD, SOCK);
    // the tails, fanned behind the body: each a chain of soft discs, the tip washed with aurora colour
    var base = [10, 19 + bob], sway = (pose === 'stand' ? (f === 1 ? 0.1 : -0.06) : [0.12, 0, -0.12, 0][wi]);
    var order = []; for (t = 0; t < n; t++) order.push(t);
    order.sort(function (a, c) { return Math.abs(c - (n - 1) / 2) - Math.abs(a - (n - 1) / 2); });        // outer tails first so the middle ones sit in front
    order.forEach(function (t2, oi) {
      b.part();
      var tot = 1.25 + 0.2 * (n - 3), fr0 = n === 1 ? 0.5 : t2 / (n - 1), th0 = Math.PI + 0.12 + fr0 * tot + sway * (1 + (t2 % 2) * 0.5);
      var len = 17 - fr0 * 3 + (n > 4 ? 1 : 0), col = t2 % 2 ? 0xf6fcff : 0xc4dcee, steps = 18, curl = 0.55 + 0.5 * (1 - fr0);
      var tx0 = base[0] + 1, ty0 = base[1] - 1 + (t2 % 2), pts = [];
      for (i = 0; i <= steps; i++) {
        var k = i / steps, th = th0 + curl * k * k;
        pts.push([tx0 + Math.cos(th) * len * k, ty0 + Math.sin(th) * len * k]);
      }
      for (i = 0; i <= steps; i++) { var kk = i / steps, r = 0.9 + 2.3 * Math.sin(Math.min(1, kk * 0.95 + 0.2) * Math.PI) * (kk < 0.93 ? 1 : 0.55); b.ell(pts[i][0], pts[i][1], r, r * 0.95, col); }
      var tc = TIPS[t2 % TIPS.length];                                                                          // the aurora wash (fixed pixels: not shaded)
      for (i = Math.floor(steps * 0.72); i <= steps; i++) { var q = pts[i]; b.px(q[0], q[1], i > steps * 0.9 ? 0xffffff : tc); b.px(q[0] + 1, q[1] - 1, pmix(tc, 0xffffff, 0.35)); }
      b.px(pts[steps][0], pts[steps][1], 0xffffff);
    });
    // body
    b.part(); b.ell(21, 21 + bob, 9.5, 4.8, FUR); b.ell(23, 24 + bob, 7, 1.8, 0xf4fbff);
    [[15, 19], [19, 18], [23, 20], [27, 19]].forEach(function (p) { b.px(p[0], p[1] + bob, 0xcfe6f6); });      // frost freckles
    // near legs
    b.part(); leg(12 + step * 0.5, 22, -step * 0.4, lift && wi === 3 ? 2 : 0, FUR, SOCK); leg(25 - step * 0.5, 22, step * 0.4, lift && wi === 1 ? 2 : 0, FUR, SOCK);
    // neck + head
    b.part(); b.poly([[26, 19 + bob], [30, 15 + bob], [Hx + 2, Hy + 4], [Hx - 3, Hy + 6]], FUR);
    b.part(); b.ell(Hx, Hy + 2, 4.2, 3.4, FUR);
    b.part(); b.ell(Hx + 4.5, Hy + 3.6, 3.4, 2, 0xf6fcff); b.px(Hx + 7, Hy + 3, NOSE); b.px(Hx + 7, Hy + 4, NOSE);          // snout + nose
    b.px(Hx + 1, Hy + 1, EYE); b.px(Hx + 1, Hy + 2, EYE); b.px(Hx + 1, Hy + 1, 0xffffff); b.px(Hx + 2, Hy + 2, 0x9fe0ff);    // eye (a spark of aurora)
    b.part(); b.ell(Hx - 1.5, Hy + 4.5, 2.6, 1.4, MASK);                                                                      // cheek fluff
    // ears (two, pointed, pink inside)
    b.part(); b.poly([[Hx - 3, Hy], [Hx - 3, Hy - 6], [Hx + 1, Hy - 1]], FURD); b.px(Hx - 2, Hy - 3, EAR);
    b.part(); b.poly([[Hx, Hy - 1], [Hx + 2, Hy - 7], [Hx + 4, Hy]], FUR); b.px(Hx + 2, Hy - 3, EAR); b.px(Hx + 2, Hy - 4, 0xffffff);
    // the kitsune tuft: a small aurora-lit mark on the brow
    b.px(Hx + 1, Hy - 1, 0x9fe0ff); b.px(Hx + 2, Hy - 1, 0xb9a6ff);
  }
  var POSES = [['stand', 0], ['stand', 1], ['walk', 0], ['walk', 1], ['walk', 2], ['walk', 3]], NAMES = ['s0', 's1', 'w0', 'w1', 'w2', 'w3'];
  function sheetFor(n) {
    var bufs = POSES.map(function (p) { var b = new Pix(FW, FH); b.ox = 17; b.oy = 6; drawFox(b, p[0], p[1], n); return b.finish(); });
    return { c: toCanvas(bufs, FW, FH, true), names: NAMES, fw: FW, fh: FH };
  }
  Fox._sheet = sheetFor;

  // ---------------------------------------------------------------- scene plumbing (all through the realm's state S)
  function iso(gx, gy) { var w = GW.Rim && GW.Rim.world; var ox = w ? w.offset.x : 12000, oy = w ? w.offset.y : 0; return { x: (gx - gy) * 32 + ox, y: (gx + gy) * 16 + oy }; }
  function depthOf(gx, gy) { return (gx + gy) * 10; }
  function walkable(a, b) { return GW.Rim && GW.Rim.walkable ? !!GW.Rim.walkable(a, b) : false; }
  function BM(nm) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[nm]) || 0; }
  function addTex(key, canvas, frames) {
    var sc = S.scene; if (sc.textures.exists(key)) return key;
    sc.textures.addCanvas(key, canvas); var T = sc.textures.get(key);
    safe('filter', function () { T.setFilter(Phaser.Textures.FilterMode.NEAREST); });
    if (frames) frames.names.forEach(function (nm, i) { if (!T.has(nm)) T.add(nm, 0, i * frames.fw, 0, frames.fw, frames.fh); });
    return key;
  }
  function radial(key, size, stops) {
    var sc = S.scene; if (sc.textures.exists(key)) return key;
    var c = mkCanvas(size, size), g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); g.fillStyle = gr; g.fillRect(0, 0, size, size);
    sc.textures.addCanvas(key, c); return key;
  }
  function eggProgress() {
    var f = 0, tot = 17;
    if (typeof api.eggCount === 'function') { var r = safe('eggCount', api.eggCount); if (r && r.total != null) return r; }
    try { var arr = JSON.parse(root.localStorage.getItem(EGG_KEY) || '[]'); arr.forEach(function (id) { if (/^rim-/.test(id)) f++; }); } catch (e) { /* none */ }
    return { found: f, total: tot };
  }
  function tailsFor() { var p = eggProgress(), f = p.found, tot = Math.max(MIN_T + 3, p.total || 17); return f >= Math.min(12, tot) ? 6 : f >= 8 ? 5 : f >= 4 ? 4 : 3; }
  Fox.tails = function () { return X ? X.n : tailsFor(); };
  Fox.list = function () { return []; };

  var LINES = [
    'A snow fox stands very politely in the snow. Count the tails. Count them again. It lets you.',
    'Its tails stir the frost like fans. Where the tips pass, the air glows green for a breath and forgets.',
    'It tilts its head. Somewhere behind you, a Rimeveil lamp flickers in agreement.',
    'The fox sets one tail down and picks another up, as if choosing the best one for the weather.',
    'The wardens say it gains a tail for every secret the realm gives up. Nobody has seen it lose one.'
  ];

  // ---------------------------------------------------------------- build
  function build() {
    var sc = S.scene, n;
    X = { n: tailsFor(), st: 'away', until: 0, px: 0, py: 0, cx: 0, cy: 0, path: [], face: 1, lineN: 0, shown: false, puffT: -1, puffAt: null, lastFlee: 0, near: 0, hold: 0, hid: true, seen: 0 };
    for (n = MIN_T; n <= MAX_T; n++) addTex('rim-fox' + n, sheetFor(n).c, { names: NAMES, fw: FW, fh: FH });
    var glow = radial('rim-fox-glow', 64, [[0, 'rgba(210,255,248,0.85)'], [0.4, 'rgba(160,230,255,0.35)'], [1, 'rgba(140,200,255,0)']]);
    var fl = mkCanvas(3, 3), fg = fl.getContext('2d'); fg.fillStyle = '#ffffff'; fg.fillRect(1, 0, 1, 3); fg.fillRect(0, 1, 3, 1); addTex('rim-fox-flake', fl);
    X.img = sc.add.image(0, 0, 'rim-fox' + X.n, 's0').setOrigin((FW - 38) / FW, (GY + 6 + 1) / FH).setScale(2).setVisible(false);
    var shKey = radial('rim-fox-shadow', 64, [[0, 'rgba(6,12,30,0.6)'], [0.6, 'rgba(6,12,30,0.3)'], [1, 'rgba(6,12,30,0)']]);
    X.sh = sc.add.image(0, 0, shKey).setDisplaySize(56, 18).setAlpha(0.5).setDepth(-449).setVisible(false);
    X.glow = sc.add.image(0, 0, glow).setBlendMode(BM('ADD')).setDisplaySize(90, 70).setAlpha(0).setVisible(false).setDepth(500002);
    X.flakes = []; for (var i = 0; i < 10; i++) X.flakes.push({ img: sc.add.image(0, 0, 'rim-fox-flake').setScale(2).setBlendMode(BM('ADD')).setAlpha(0).setVisible(false).setDepth(500003), a: (i / 10) * 6.283 + Math.random() * 0.4, sp: 22 + Math.random() * 26 });
    X.zone = { id: 'snow-kitsune', x0: 0, y0: 0, x1: 0, y1: 0, area: 70 * 66, label: 'Snow fox', lines: [], act: function () { click(); }, egg: null, pri: 6, n: 0, dyn: true, off: true };
    S.zones.push(X.zone);
  }

  // ---------------------------------------------------------------- behaviour
  function now() { return S.scene && S.scene.time ? S.scene.time.now : 0; }
  function place() {
    var p = iso(X.px, X.py), x = p.x, y = p.y + 8;
    X.x = x; X.y = y;
    X.img.setPosition(x, y).setDepth(depthOf(X.px, X.py) + 6).setFlipX(X.face > 0);
    X.sh.setPosition(x + 3, y - 2);
    X.zone.x0 = x - 36; X.zone.x1 = x + 36; X.zone.y0 = y - 62; X.zone.y1 = y + 4;
  }
  function setVis(v) {
    X.img.setVisible(v); X.sh.setVisible(v);
    if (!v) { X.glow.setVisible(false).setAlpha(0); X.flakes.forEach(function (f) { f.img.setVisible(false).setAlpha(0); }); }
    X.zone.off = !v;
  }
  function puff(t) { X.puffT = t; X.puffAt = { x: X.x, y: X.y - 18 }; X.glow.setPosition(X.x, X.y - 18).setVisible(true); }
  function actorsNear(r) {
    var l = S.actors || [], i; for (i = 0; i < l.length; i++) { var a = l[i]; if (!a || a.hidden || a.alpha < 0.3) continue; if (Math.hypot(a.x - X.x, (a.y - 16) - (X.y - 16)) < r) return true; }
    return false;
  }
  function pickSpot() {
    var w = GW.Rim.world, cols = w.cols, rows = w.rows, tries = 0, ptr = S.ptr, best = null, bd = -1;
    while (tries++ < 40) {
      var gx = (Math.random() * cols) | 0, gy = (Math.random() * rows) | 0; if (!walkable(gx, gy)) continue;
      var p = iso(gx, gy), d = ptr ? Math.hypot(p.x - ptr.x, p.y - ptr.y) : 9999, ad = 9999, l = S.actors || [];
      for (var i = 0; i < l.length; i++) ad = Math.min(ad, Math.hypot(l[i].x - p.x, l[i].y - p.y));
      var sc2 = Math.min(d, 400) + Math.min(ad, 300);
      if (sc2 > bd) { bd = sc2; best = [gx, gy]; }
      if (d > 350 && ad > 220) return [gx, gy];
    }
    return best;
  }
  function bfs(from, to) {
    var key = function (a, b) { return a + ',' + b; }, q = [[from[0], from[1]]], prev = {}, seen = {}, i, D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    seen[key(from[0], from[1])] = true; if (from[0] === to[0] && from[1] === to[1]) return [];
    while (q.length) {
      var c = q.shift();
      for (i = 0; i < 4; i++) {
        var nx = c[0] + D[i][0], ny = c[1] + D[i][1], k = key(nx, ny);
        if (seen[k] || !walkable(nx, ny)) continue; seen[k] = true; prev[k] = c;
        if (nx === to[0] && ny === to[1]) { var path = [[nx, ny]], cur = c; while (!(cur[0] === from[0] && cur[1] === from[1])) { path.unshift(cur); cur = prev[key(cur[0], cur[1])]; } return path; }
        q.push([nx, ny]);
      }
    }
    return [];
  }
  function appear(t) {
    var s = pickSpot(); if (!s) { X.until = t + 4000; return; }
    X.n = tailsFor(); X.img.setTexture('rim-fox' + X.n, 's0');
    X.cx = s[0]; X.cy = s[1]; X.px = s[0]; X.py = s[1]; X.path = []; X.st = 'stand'; X.until = t + rnd(1800, 3500); X.stay = t + rnd(16000, 30000); X.hold = 0; X.near = 0;
    place(); setVis(true); puff(t);
  }
  function vanish(t, wait) { puff(t); X.st = 'away'; X.until = t + (wait || rnd(14000, 28000)); setVis(false); X.glow.setVisible(true); }
  function flee(t) {
    var ptr = S.ptr, tries = 0, best = null, bd = -1;
    while (tries++ < 24) {
      var gx = X.cx + ((Math.random() * 11) | 0) - 5, gy = X.cy + ((Math.random() * 11) | 0) - 5; if (!walkable(gx, gy) || (gx === X.cx && gy === X.cy)) continue;
      var p = iso(gx, gy), d = ptr ? Math.hypot(p.x - ptr.x, p.y - ptr.y) : 100; if (d > bd) { bd = d; best = [gx, gy]; }
    }
    if (best) { var path = bfs([X.cx, X.cy], best); if (path.length) { X.path = path; X.st = 'flee'; X.until = t + 4000; } }
    X.lastFlee = t;
  }
  function click() {
    var t = now(); X.lineN++;
    var line = LINES[(X.lineN - 1) % LINES.length];
    safe('say2', function () { var tx = null; if (S.scene && S.scene.add && S.scene.add.text) tx = S.scene.add.text(X.x, X.y - 80, line, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#eefaff', backgroundColor: '#1d2f4e', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 250 } }); if (tx) { tx.setOrigin(0.5, 1).setDepth(950020); if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } } S.tip = tx; if (S.scene.tweens) S.scene.tweens.add({ targets: tx, alpha: 0, delay: 3600, duration: 700, onComplete: function () { try { tx.destroy(); } catch (e2) { /* gone */ } if (S.tip === tx) S.tip = null; } }); } });
    if (S.opts && S.opts.onSight) safe('sight', function () { S.opts.onSight('snow-kitsune'); });
    if (S.opts && S.opts.onInfo) safe('info', function () { S.opts.onInfo({ name: 'Frostbrush', role: 'Snow fox with ' + X.n + ' tails', activity: X.st === 'walk' ? 'Trotting over the snow' : 'Standing politely' }); });
    var found = false; if (S.opts && typeof S.opts.isFound === 'function') found = !!safe('isFound', function () { return S.opts.isFound(EGG); });
    if (!found && !(S.foundSet && S.foundSet[EGG])) {
      if (S.opts && typeof S.opts.onEgg === 'function') safe('onEgg', function () { S.opts.onEgg(EGG); });
      if (GW.Rim && GW.Rim.markFound) safe('markFound', function () { GW.Rim.markFound(EGG); });
    }
    X.st = 'stand'; X.path = []; X.stay = Math.min(X.stay, t + 1800); X.hold = 0; X.until = t + 1800;
  }

  Fox.update = function (time, dt) {
    if (!S || !X || !S.active) { if (X && !X.hid) Fox.hide(); return; }
    safe('fox-update', function () {
      X.hid = false; dt = Math.min(dt || 16, 80);
      var t = time, ptr = S.ptr, i;
      // tails grow with the realm's eggs (a puff and a new sheet)
      if (!X.nCheck || t - X.nCheck > 1500) { X.nCheck = t; var nn = tailsFor(); if (nn !== X.n && X.st !== 'away') { X.n = nn; X.img.setTexture('rim-fox' + nn, 's0'); puff(t); } else if (X.st === 'away') X.n = nn; }
      if (X.st === 'away') { if (t > X.until) appear(t); }
      else {
        // shyness: the pointer drawing near makes it trot off; lingering nose-to-nose makes it vanish; a villager close by does the same
        var pd = ptr && t - ptr.t < 5000 ? Math.hypot(ptr.x - X.x, ptr.y - 20 - X.y) : 9999, ad = actorsNear(44);
        if (pd < 150 && t - X.lastFlee > 2600 && X.st !== 'flee') flee(t);
        X.hold = pd < 62 ? X.hold + dt : Math.max(0, X.hold - dt);
        if (X.hold > 1100 || ad || t > X.stay) { vanish(t); return; }
        if (X.st === 'walk' || X.st === 'flee') {
          if (!X.path.length) { X.st = 'stand'; X.until = t + rnd(2500, 6000); }
          else {
            var nx = X.path[0], dx = nx[0] - X.px, dy = nx[1] - X.py, dist = Math.hypot(dx, dy), step = (X.st === 'flee' ? 2.2 : 1.1) * dt / 1000;
            if (dist <= step) { X.px = nx[0]; X.py = nx[1]; X.cx = nx[0]; X.cy = nx[1]; X.path.shift(); } else { X.px += dx / dist * step; X.py += dy / dist * step; }
            var sx = dx - dy; if (Math.abs(sx) > 0.01) X.face = sx > 0 ? 1 : -1;
          }
        } else if (t > X.until) {
          var tries = 0, tgt = null;
          while (tries++ < 20) { var gx = X.cx + ((Math.random() * 9) | 0) - 4, gy = X.cy + ((Math.random() * 9) | 0) - 4; if (walkable(gx, gy) && (gx !== X.cx || gy !== X.cy)) { tgt = [gx, gy]; break; } }
          if (tgt) { var pth = bfs([X.cx, X.cy], tgt); if (pth.length) { X.path = pth; X.st = 'walk'; } }
          if (X.st !== 'walk') X.until = t + 2500;
        }
        var fr = (X.st === 'walk' || X.st === 'flee') ? 'w' + (Math.floor(t / (X.st === 'flee' ? 110 : 170)) % 4) : 's' + (Math.floor(t / 750) % 2);
        X.img.setFrame(fr); place();
      }
      // the frost puff: a flash of light and a ring of flakes
      if (X.puffT >= 0) {
        var k = (t - X.puffT) / 900;
        if (k >= 1) { X.puffT = -1; X.glow.setAlpha(0).setVisible(false); X.flakes.forEach(function (f) { f.img.setAlpha(0).setVisible(false); }); }
        else {
          X.glow.setVisible(S.active).setPosition(X.puffAt.x, X.puffAt.y).setAlpha(Math.sin(k * Math.PI) * 0.95).setDisplaySize(70 + k * 60, 54 + k * 46);
          for (i = 0; i < X.flakes.length; i++) { var f = X.flakes[i]; f.img.setVisible(S.active).setPosition(X.puffAt.x + Math.cos(f.a) * f.sp * k * 1.5, X.puffAt.y + Math.sin(f.a) * f.sp * k * 0.8 - k * 12).setAlpha((1 - k) * 0.9); }
        }
      }
    });
  };
  Fox.install = function (state, opts) {
    if (X) return Fox;
    S = state || (GW.Rim && GW.Rim._state && GW.Rim._state());
    api = opts || {};
    if (!S || !S.scene || !S.scene.add || !root.document) { warn('install skipped: realm state missing (install after GW.Rim.install)'); return Fox; }
    safe('build', build);
    return Fox;
  };
  Fox.show = function () { if (X) { X.hid = false; X.st = 'away'; X.until = now() + rnd(1500, 4000); } };      // the fox arrives a moment after you do
  Fox.hide = function () { if (!X) return; X.hid = true; X.puffT = -1; setVis(false); X.st = 'away'; X.until = now() + rnd(1500, 4000); };
  Fox._state = function () { return X; };
})();
