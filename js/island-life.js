/* Griffinwood Village - js/island-life.js  (v12, Brinehaven Isle: people and creatures)
 * Plain browser script; attaches GW.Island.life (and the alias GW.IslandLife). Load AFTER js/island.js and js/sprites.js.
 *
 * ORIGINALITY: every pixel is painted here in code. The four villagers reuse the body generator of js/sprites.js (GW.Sprites._drawChar)
 * with new palettes and an own finishing pass; the creatures, skiff and props are drawn from scratch. Nods to other games are words only.
 *
 * API
 *   GW.Island.life.install(scene, { getTime, onInfo(info), onSight(id), sealLift, perchHeights })   store options; the art builds itself once GW.Island.ready()
 *   GW.Island.life.update(time, delta)     call every frame (cheap while the isle is not shown)
 *   GW.Island.life.list()                  [{ id, name, role, activity, x, y, hidden }]  the four islanders (x,y = world px, feet)
 *   GW.Island.life.focus(id)               camera follows that islander (drag to let go); returns the info object or null
 *   GW.Island.life.unfocus()
 *   GW.Island.life.creatures()             [{ id, name, role, activity, x, y, visible }]  tide-crab, selkie-seal, ruin-wisp (+ gulls, id 'gull')
 *   GW.Island.life.inside(door)            ids currently indoors at 'tavern-door' | 'lighthouse-door' (the tavern interior can mirror Marta)
 *   GW.Island.life.ferryman()              { away, activity } Captain Barnaby (away = out rowing to the village)
 *   GW.Island.life.CHARACTERS              the four looks { id, name, role, style, hat, coat, ... } (textures gw-char-<id> and <id>)
 *   GW.Island.life.ensureSprites(scene)    builds the four villager sheets (idempotent; the tavern interior may call it)
 *   GW.Island.life.paint()                 creature sheets as canvases for previews (no Phaser needed)
 *   GW.Island.life.IDS                     ['tide-crab', 'selkie-seal', 'ruin-wisp']  Bestiary ids reported through opts.onSight
 *   GW.Island.life.sighted()               ids reported so far
 * Sighting rule (as creatures.js): >= 60% of the creature's bounds in the camera view for 1 s, or a click. Never while an interior is open.
 * Bubbles: at most 3 live at once across villagers and creatures; hushed for 2 s after a time jump.
 * Tuning: opts.sealLift = px the seal sits above the rock cell centre; opts.perchHeights = { 'lamp-2': px, ... } gull perch heights above a spot.
 * Optional spots from the world (all have fallbacks): cottage-1-door (Nan sleeps), default tavern-door; world.ferryBerth and world.land(gx,gy) when present.
 */
(function () {
  'use strict';
  var GW = (window.GW = window.GW || {});
  var SCALE = 2, SIGHT_MS = 1000, SIGHT_FRAC = 0.6, BUBBLE_MAX = 3, QUIET_MS = 2000, DRAG_PX = 10;
  var D_BUBBLE = 950000, D_FX = 930000, FONT = 'Georgia, "Times New Roman", serif';
  var DARK = 0x2b1c30;
  var IDS = ['tide-crab', 'selkie-seal', 'ruin-wisp'];

  // ---------------------------------------------------------------- helpers
  function warn() { if (window.console) console.warn.apply(console, ['[GW.Island.life]'].concat([].slice.call(arguments))); }
  function safe(name, fn, dflt) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return dflt; } }
  function BM(n) { return (window.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function unpack(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function mix(a, b, t) { var A = unpack(a), B = unpack(b); return (Math.round(A[0] + (B[0] - A[0]) * t) << 16) | (Math.round(A[1] + (B[1] - A[1]) * t) << 8) | Math.round(A[2] + (B[2] - A[2]) * t); }
  function shade(c, k) { var a = unpack(c); return mix((Math.round(a[0] * k) << 16) | (Math.round(a[1] * k) << 8) | Math.round(a[2] * k), 0x3a2452, (1 - k) * 0.45); }
  function light(c, t) { return mix(c, 0xfff6dc, t); }
  function hexStr(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
  function nightOf(t) {                                                  // same curve as harbor.js / creatures.js
    t = ((t % 1) + 1) % 1;
    var n = smooth(0.5, 0.9, 0.5 + 0.5 * Math.cos(2 * Math.PI * t));
    var dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - n * 0.7);
    return Math.min(1, n + 0.4 * dusk);
  }
  function bandOf(t) {
    t = ((t % 1) + 1) % 1;
    if (t < 0.2 || t >= 0.96) return 'night';
    if (t < 0.3) return 'dawn';
    if (t < 0.5) return 'morning';
    if (t < 0.62) return 'noon';
    if (t < 0.74) return 'afternoon';
    if (t < 0.84) return 'dusk';
    return 'evening';
  }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------------------------------------------------------------- pixel buffer (finish pass like sprites.js)
  function Pix(w, h) { this.w = w; this.h = h; this.id = 1; this.p = new Array(w * h).fill(null); this.k = new Int16Array(w * h); this.f = new Uint8Array(w * h); }
  Pix.prototype.part = function () { this.id++; return this; };
  Pix.prototype.set = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; var i = y * this.w + x; this.p[i] = c; this.k[i] = this.id; this.f[i] = 0; return this; };
  Pix.prototype.px = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; var i = y * this.w + x; if (this.p[i] === null) this.k[i] = this.id; this.p[i] = c; this.f[i] = 1; return this; };
  Pix.prototype.rect = function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c); return this; };
  Pix.prototype.ell = function (cx, cy, rx, ry, c) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.set(x, y, typeof c === 'function' ? c(x, y, dx, dy) : c);
    }
    return this;
  };
  Pix.prototype.line = function (x0, y0, x1, y1, c, fixed) {
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (fixed) this.px(x, y, c); else this.set(x, y, c); }
    return this;
  };
  Pix.prototype.poly = function (pts, c) {
    var y0 = Infinity, y1 = -Infinity, i;
    pts.forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (var y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      var xs = [], Y = y + 0.5;
      for (i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= Y && b[1] > Y) || (b[1] <= Y && a[1] > Y)) xs.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) for (var x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
    }
    return this;
  };
  Pix.prototype.finish = function (noOutline) {
    var W = this.w, H = this.h, src = this.p, K = this.k, F = this.f, out = src.slice(), x, y, i, c, k;
    function kid(a, b) { return (a < 0 || b < 0 || a >= W || b >= H || src[b * W + a] === null) ? 0 : K[b * W + a]; }
    function col(a, b) { return (a < 0 || b < 0 || a >= W || b >= H) ? null : src[b * W + a]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; c = src[i]; if (c === null || F[i]) continue; k = K[i];
      var u = kid(x, y - 1), l = kid(x - 1, y), r = kid(x + 1, y), d = kid(x, y + 1), lit = u < k || l < k, dark = r < k || d < k;
      if (u > k) c = shade(c, dark ? 0.72 : 0.84); else if (lit && !dark) c = light(c, 0.24); else if (dark && !lit) c = shade(c, 0.74);
      out[i] = c;
    }
    if (!noOutline) for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (src[y * W + x] !== null) continue;
      var nb = col(x, y + 1); if (nb === null) nb = col(x + 1, y); if (nb === null) nb = col(x - 1, y); if (nb === null) nb = col(x, y - 1);
      if (nb !== null) out[y * W + x] = mix(shade(nb, 0.42), DARK, 0.55);
    }
    this.p = out; return this;
  };
  // n frames side by side, w x h AP each; anchor (ax, ay) in frame px
  function sheet(w, h, n, draw, ax, ay, noOutline) {
    var cv = canvas(w * n, h), g = cv.getContext('2d'), img = g.createImageData(w * n, h), d = img.data;
    for (var f = 0; f < n; f++) {
      var b = new Pix(w, h); draw(b, f); b.finish(noOutline);
      for (var i = 0; i < w * h; i++) {
        var c = b.p[i]; if (c === null) continue;
        var o = (Math.floor(i / w) * w * n + f * w + (i % w)) * 4; d[o] = (c >> 16) & 255; d[o + 1] = (c >> 8) & 255; d[o + 2] = c & 255; d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return { c: cv, w: w, h: h, n: n, ax: ax == null ? w / 2 : ax, ay: ay == null ? h : ay };
  }

  // ---------------------------------------------------------------- creature art (all original)
  var SEA = { white: 0xf6f3ea, grey: 0xaeb6c6, greyD: 0x6a748e, beak: 0xf2b43a, foot: 0xe8883a };
  function paintGull(b, f) {                      // flying gull seen from the side, facing right. frames 0..3 flap
    var up = [-9, -5, 0, 5][f], X = 11;
    function wing(dx, dy, c, tipC) {
      var r = function (a) { return [a[0] + dx, a[1] + dy]; };
      b.poly([[13, X], [12, X + up * 0.4], [9, X + up * 0.8], [5, X + up], [7, X + up * 0.62], [9.5, X + up * 0.3], [9, X]].map(r), c);
      b.px(5 + dx, X + up + dy, tipC); b.px(6 + dx, X + up * 0.9 + dy, tipC); b.px(7 + dx, X + up * 0.75 + dy, tipC);
    }
    b.part(); b.poly([[10, 11], [7, 11], [3, 12 + (f === 2 ? 0 : 1)], [3, 11]], SEA.grey);                                // tail
    b.part(); wing(-2, 1, SEA.grey, SEA.greyD);                                                                          // far wing
    b.part(); b.ell(12, 12, 5, 2.6, SEA.white);                                                                          // body
    b.part(); b.ell(17, 10.4, 2.3, 2.2, SEA.white);                                                                      // head
    b.px(14, 13, SEA.grey); b.px(15, 14, SEA.grey);
    b.part(); wing(0, 0, SEA.white, SEA.greyD);                                                                          // near wing
    b.part(); b.rect(19, 10, 3, 1, SEA.beak); b.px(21, 11, SEA.beak); b.px(18, 9, DARK); b.px(18, 8, SEA.white);
    if (f === 2) b.px(11, 15, SEA.foot);
  }
  function paintGullPerch(b, f) {                 // perched, facing right. frame 0 stand, 1 head down
    b.part(); b.rect(7, 12, 1, 4, SEA.foot); b.rect(10, 12, 1, 4, SEA.foot); b.px(6, 15, SEA.foot); b.px(11, 15, SEA.foot);
    b.part(); b.poly([[3, 7], [6, 7], [6, 11], [1, 15], [0, 14]], SEA.grey);                                              // tail
    b.part(); b.ell(8, 9, 4.6, 3.6, SEA.white);
    b.part(); b.poly([[4, 7], [10, 7], [11, 10], [5, 12], [2, 11]], SEA.grey);
    b.px(2, 11, SEA.greyD); b.px(3, 12, SEA.greyD); b.px(4, 12, SEA.greyD);
    var hy = f ? 7 : 4;
    b.part(); b.ell(11.2, hy, 2.3, 2.2, SEA.white); b.rect(10, hy + 2, 3, f ? 1 : 3, SEA.white);
    b.part(); b.rect(13, hy, 3, 1, SEA.beak); b.px(15, hy + 1, SEA.beak); b.px(12, hy - 1, DARK);
  }
  function paintCrab(b, f) {   // hat-wearing hermit crab facing left. 0-3 scuttle, 4 hide, 5 claw wave
    var RED = 0xe0603c, REDD = 0xa83c2c, hide = f === 4, lg = f % 2;
    if (!hide) {
      b.part();
      [[5, 12], [7, 12.5], [9, 12.5], [11, 12]].forEach(function (p, k) { var s = ((k + lg) % 2) ? 1 : 0; b.line(p[0], p[1], p[0] - 1 + s, 14, REDD, true); });
      b.part(); b.ell(7.5, 10.4, 4.6, 2.8, RED);
      var up = f === 5 ? 1 : 0;
      b.part(); b.line(4, 10, 2, 8 - up, RED); b.ell(1.8, 6.2 - up * 2, 2, 1.8, RED); b.px(0, 5 - up * 2, DARK); b.px(0, 6 - up * 2, DARK); b.px(1, 7 - up * 2, DARK);   // big claw with a notch
      b.part(); b.line(11, 10, 12, 8, RED); b.ell(12.6, 7.4, 1.2, 1.1, RED);                                                                                         // small claw
      b.part(); b.line(5.5, 8, 5.5, 6, REDD); b.line(8, 8, 8, 6, REDD); b.px(5, 5, 0xffffff); b.px(5, 6, DARK); b.px(8, 5, 0xffffff); b.px(8, 6, DARK);        // eye stalks
    }
    // the shell: a cream and rose spiral on the back
    var sx = hide ? 8 : 12.6, sy = hide ? 10 : 9;
    b.part(); b.ell(sx, sy, hide ? 5 : 3.8, hide ? 4.4 : 3.8, function (x, y, dx, dy) { var r = Math.sqrt(dx * dx + dy * dy); return r > 0.8 ? 0xe2aeb0 : (Math.floor(r * 5 + Math.atan2(dy, dx) / 2.2) % 2 ? 0xf6ead4 : 0xe8b8b8); });
    b.px(sx + 0.5, sy, 0xb86a78); b.px(sx - 0.5, sy - 1, 0xb86a78); b.px(sx - 1.5, sy, 0xb86a78); b.px(sx, sy + 1.5, 0xb86a78);
    // the hat: a small teal bonnet with a gold band and a jaunty red feather
    var hx = hide ? 7 : 6.2, hy = hide ? 5.2 : 3;
    b.part(); b.ell(hx, hy + 1.4, 3.6, 1.1, 0x2f7f93);
    b.part(); b.rect(hx - 1.5, hy - 1.5, 4, 3, 0x2f7f93); b.rect(hx - 1.5, hy + 0.5, 4, 1, 0xf0c24c);
    b.px(hx + 1.5, hy - 2.5, 0xf26a6a); b.px(hx + 2.5, hy - 3.5, 0xf26a6a); b.px(hx + 2.5, hy - 2.5, 0xfaa0a0);
  }
  function paintSeal(b, f) {   // selkie seal on its rock, facing left. 0 rest, 1 breathe, 2 alert, 3 flipper, 4 blink
    var BACK = 0x7e90aa, BELLY = 0xe9e4d8, SPOT = 0x4f5f7e, FLIP = 0x66789a, alert = f === 2, br = f === 1 ? 1 : 0, hy = alert ? 5 : 8;
    b.part(); b.poly([[25, 12], [28, 8 - br], [31, 5 - br], [31, 8], [29.5, 10.5], [31.5, 12.5], [29, 14.5], [26, 14.5]], FLIP);   // raised hind flippers
    b.part(); b.ell(16, 13 - br * 0.5, 11, 4.6 + br * 0.5, function (x, y, dx, dy) { return dy > 0.3 ? BELLY : BACK; });
    b.part(); b.ell(6.2, hy + 0.5, 4.4, 4.2, BACK);                                                                                                  // round head
    b.poly([[5, hy + 3], [11, hy + 2], [12, 15], [5, 15]], BACK);                                                                                    // neck
    b.part(); b.ell(3.2, hy + 2, 2.6, 2, BELLY);                                                                                                     // muzzle
    var e = f === 4 ? SPOT : DARK;
    b.px(5, hy - 1, e); b.px(6, hy - 1, e); b.px(5, hy, e); b.px(6, hy, e); if (f !== 4) b.px(5, hy - 1, 0xffffff);                                    // eye
    b.px(0.5, hy + 1.5, DARK); b.px(1.5, hy + 1.5, DARK); b.px(1, hy + 2.5, 0xc98a8a);                                                               // nose, little mouth
    b.px(2, hy + 4, 0xf3efe0); b.px(4, hy + 4.5, 0xf3efe0);                                                                                          // chin whiskers
    b.part();
    if (f === 3) b.poly([[9, 14], [7, 10], [6, 8], [8, 9], [11, 12.5]], FLIP);                                                                       // waving flipper
    else b.poly([[9, 14], [8, 17.6], [12, 17.6], [13, 15]], FLIP);
    [[13, 9.5], [18, 8.8], [22, 10.5], [15, 12.5], [11, 11], [20, 13]].forEach(function (p) { b.px(p[0], p[1] - br, SPOT); });
  }
  function paintSealHead(b, f) {   // head above the water. 0 look, 1 blink, 2 ducking
    var BACK = 0x7e90aa, d = f === 2 ? 3 : 0, eye = f === 1 ? 0x4f5f7e : DARK, glint = f === 1 ? 0x4f5f7e : 0xffffff;
    b.part(); b.ell(7, 7 + d, 4.4, 4, BACK);
    b.part(); b.ell(5.6, 8.4 + d, 2.6, 1.8, 0xe4e0d6);
    b.px(5, 6 + d, eye); b.px(9, 6 + d, eye); b.px(5, 5 + d, glint); b.px(9, 5 + d, glint);
    b.px(7, 8 + d, DARK); b.px(6, 8 + d, DARK);
    b.px(3, 9 + d, 0xf3efe0); b.px(2, 10 + d, 0xf3efe0); b.px(11, 9 + d, 0xf3efe0); b.px(12, 10 + d, 0xf3efe0);
    b.part(); b.rect(1, 11 + d, 12, 2, 0x4a6f9e); b.rect(2, 11 + d, 10, 1, 0x7fb4de);                                      // water line
    b.line(0, 12 + d, 3, 12 + d, 0xdff2ff, true); b.line(10, 12 + d, 13, 12 + d, 0xdff2ff, true);
  }
  function paintWisp(b, f) {     // a little flame spirit with a face; 3 flicker frames
    var sw = [0, 1, -1][f], tip = [0, -1, 1][f];
    b.part(); b.poly([[8 + sw, 1 + (f === 1 ? 1 : 0)], [11, 7], [13, 12], [12, 17], [8, 19 + tip], [4, 17], [3, 12], [5, 7]], 0x6a5cd0);
    b.part(); b.poly([[8 + sw * 0.5, 4], [10.4, 9], [11.4, 13], [10.4, 16.6], [8, 17.6], [5.6, 16.6], [4.6, 13], [5.6, 9]], 0x7fe8d8);
    b.part(); b.poly([[8, 8], [9.6, 11], [10, 14], [8, 16], [6, 14], [6.4, 11]], 0xe9fff6);
    b.px(6, 12, 0x2b3a6a); b.px(6, 13, 0x2b3a6a); b.px(10, 12, 0x2b3a6a); b.px(10, 13, 0x2b3a6a); b.px(8, 15, 0x4a58a0);
    b.px(2, 14 + tip, 0x9a8cf0); b.px(13, 11 - tip, 0x9a8cf0); b.px(7 + sw, 0, 0xcaf6ee);
  }
  function paintSkiff(b, f) {    // a little rowing skiff facing right; frames 0/1 oars out / in
    var ox = f ? 3 : -2, x;
    b.part(); b.poly([[2, 8], [34, 8], [31, 14], [7, 14]], 0x8a5a34);
    b.poly([[34, 8], [38, 5], [37, 9], [32, 13]], 0xa8703e);
    for (x = 6; x < 33; x += 4) b.px(x, 11, 0x5e3a20);
    b.part(); b.rect(2, 7, 33, 1, 0xd8b074); b.rect(4, 9, 29, 1, 0x3f8f9a);
    b.part(); b.rect(9, 6, 5, 1, 0xa8703e);                                                                                   // thwart
    b.part(); b.line(20 + ox, 5, 14 + ox * 2, 14, 0xc79460, true); b.line(21 + ox, 5, 15 + ox * 2, 15, 0xc79460, true);          // oars
    b.px(14 + ox * 2, 15, 0xe9d3a4); b.px(13 + ox * 2, 15, 0xe9d3a4);
    b.part(); b.rect(35, 1, 1, 5, 0x5e3a20); b.rect(34, 0, 3, 2, 0xffd36a); b.px(35, 0, 0xfff6c8);                              // bow lantern
  }
  function paintNet(b) {         // a patch of net with floats, held by Nan
    var x, y;
    b.part(); for (y = 0; y < 8; y++) for (x = 0; x < 13; x++) if ((x + y) % 6 === 0 || (x - y + 18) % 6 === 0) b.px(x, y + 2, 0xdac79a);
    b.part(); b.rect(1, 0, 2, 2, 0xd9483f); b.rect(6, 0, 2, 2, 0xf4ead0); b.rect(11, 0, 2, 2, 0xd9483f);
  }
  function glowTex(inner, outer) {
    var c = canvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, inner); gr.addColorStop(0.35, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return c;
  }
  function sparkTex() { var c = canvas(5, 5), g = c.getContext('2d'); g.fillStyle = '#e9fff6'; g.fillRect(2, 0, 1, 5); g.fillRect(0, 2, 5, 1); g.fillStyle = '#9ff2e4'; g.fillRect(1, 1, 3, 3); g.fillStyle = '#ffffff'; g.fillRect(2, 2, 1, 1); return c; }
  function splashTex() { var c = canvas(5, 5), g = c.getContext('2d'); g.fillStyle = '#dff2ff'; g.fillRect(1, 0, 3, 5); g.fillRect(0, 1, 5, 3); g.fillStyle = '#ffffff'; g.fillRect(2, 1, 1, 2); return c; }

  var SHEETS = {
    gull: { w: 26, h: 18, n: 4, draw: paintGull, ax: 12, ay: 12 },
    gullperch: { w: 16, h: 17, n: 2, draw: paintGullPerch, ax: 7, ay: 16 },
    crab: { w: 17, h: 15, n: 6, draw: paintCrab, ax: 8, ay: 15 },
    seal: { w: 32, h: 19, n: 5, draw: paintSeal, ax: 15, ay: 18 },
    sealhead: { w: 14, h: 14, n: 3, draw: paintSealHead, ax: 7, ay: 12 },
    wisp: { w: 16, h: 21, n: 3, draw: paintWisp, ax: 8, ay: 14, noOutline: true },
    skiff: { w: 40, h: 17, n: 2, draw: paintSkiff, ax: 20, ay: 14 },
    net: { w: 13, h: 10, n: 1, draw: paintNet, ax: 6, ay: 10 }
  };
  function paint() {
    var out = {};
    Object.keys(SHEETS).forEach(function (k) { var s = SHEETS[k]; out[k] = sheet(s.w, s.h, s.n, s.draw, s.ax, s.ay, s.noOutline); });
    out.glowWarm = glowTex('rgba(255,236,170,0.95)', 'rgba(255,190,90,0.35)'); out.glowTeal = glowTex('rgba(210,255,246,0.95)', 'rgba(110,220,210,0.38)');
    out.spark = sparkTex(); out.splash = splashTex();
    return out;
  }

  // ---------------------------------------------------------------- the four islanders: looks
  // Bodies come from the village generator (style = silhouette); colours and finishing touches are new.
  var CHARACTERS = [
    { id: 'barnaby', name: 'Captain Barnaby Brun', role: 'Ferryman', style: 'souwester', hat: 0x1f2c4a, coat: 0x2c4a72, skin: 0xd9a07a, hair: 0xeeeef2, accent: 0xe3b23c, sleeve: 0x8c3a34, pants: 0x3a3a4a, shoe: 0x2a2a30 },
    { id: 'nan', name: 'Nan Tidewell', role: 'Net-mender', style: 'sun', hat: 0xe6cf86, coat: 0x4a8a9a, skin: 0xc88a62, hair: 0xb8b8c4, accent: 0x2f7a8a, glove: 0xc88a62, shoe: 0x4a3024 },
    { id: 'odo', name: 'Odo Lamplight', role: 'Lighthouse keeper', style: 'knit', hat: 0x2c4a6a, coat: 0xc99a3c, skin: 0xf0c8a0, hair: 0xcfcfd8, accent: 0xf4ecd0, pants: 0x3a4458, shoe: 0x3a2a22 },
    { id: 'marta', name: 'Marta Brine', role: 'Tavern keeper', style: 'toque', hat: 0xf4efe2, coat: 0x9a3a4a, skin: 0xf0c0a0, hair: 0xb85a2a, accent: 0xe0b84a, shoe: 0x5a4034 }
  ];
  var SPECS = [
    { key: 'idle', dirs: true, n: 3, fps: 3, row: 0, seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1] },
    { key: 'walk', dirs: true, n: 6, fps: 10, row: 4 },
    { key: 'sit', n: 2, fps: 2, row: 8, seq: [0, 0, 0, 1, 1, 1] },
    { key: 'sweep', n: 4, fps: 6, row: 9 },
    { key: 'read', n: 2, fps: 2, row: 10, seq: [0, 0, 0, 0, 1, 1, 0, 0, 1] },
    { key: 'water', n: 4, fps: 7, row: 11 },
    { key: 'wave', n: 4, fps: 7, row: 12 }
  ];
  var DIRS = ['down', 'up', 'left', 'right'], FW = 26, FH = 36, SHEET_ROWS = 13, COLS = 6;
  // Own finishing pass on the generated frame: the ferryman's red-and-white pole float becomes a brass boat-hook knob.
  function finishLook(ch, b) {
    if (ch.id !== 'barnaby') return;
    for (var y = 0; y <= 8; y++) for (var x = 0; x < b.w; x++) {
      var c = b.p[y * b.w + x], i = y * b.w + x;
      if (c === 0xd9483f) b.p[i] = 0xe3b23c; else if (c === 0xfdfaf2) b.p[i] = 0xb98a2a; else if (c === 0xe8eef4) b.p[i] = 0x8a6a3a;
    }
  }
  function drawVillager(ch, anim, dir, f) {
    var Sp = GW.Sprites;
    if (!Sp || typeof Sp._drawChar !== 'function') return null;
    var b = Sp._drawChar(ch, { anim: anim, dir: dir, f: f });
    finishLook(ch, b);
    return b;
  }
  function villagerCanvas(ch) {
    var cv = canvas(COLS * FW, SHEET_ROWS * FH), g = cv.getContext('2d'), entries = [], fail = false;
    SPECS.forEach(function (sp) {
      var dirs = sp.dirs ? DIRS : ['down'];
      dirs.forEach(function (dir, di) {
        var row = sp.row + (sp.dirs ? di : 0), frames = [];
        for (var f = 0; f < sp.n; f++) {
          var b = drawVillager(ch, sp.key, dir, f);
          if (!b) { fail = true; return; }
          for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) { var c = b.p[y * b.w + x]; if (c === null) continue; g.fillStyle = hexStr(c); g.fillRect(f * FW + x, row * FH + y, 1, 1); }
          frames.push({ name: sp.key + (sp.dirs ? '-' + dir : '') + '-' + f, x: f * FW, y: row * FH });
        }
        entries.push({ anim: ch.id + '-' + sp.key + (sp.dirs ? '-' + dir : ''), fps: sp.fps, frames: frames, seq: sp.seq });
      });
    });
    return fail ? null : { cv: cv, entries: entries };
  }
  function crisp(tex) { if (tex && tex.setFilter && window.Phaser && Phaser.Textures) tex.setFilter(Phaser.Textures.FilterMode.NEAREST); }
  function ensureSprites(scene) {
    var ok = true;
    CHARACTERS.forEach(function (ch) {
      var key = 'gw-char-' + ch.id;
      if (scene.textures.exists(key)) return;
      var r = safe('villager ' + ch.id, function () { return villagerCanvas(ch); }, null);
      if (!r || !r.entries.length) { ok = false; return; }
      [key, ch.id].forEach(function (k) {
        if (scene.textures.exists(k)) return;
        scene.textures.addCanvas(k, r.cv);
        var tex = scene.textures.get(k); crisp(tex);
        r.entries.forEach(function (en) { en.frames.forEach(function (fr) { tex.add(fr.name, 0, fr.x, fr.y, FW, FH); }); });
      });
      r.entries.forEach(function (en) {
        if (scene.anims.exists(en.anim)) return;
        var order = en.seq || en.frames.map(function (_, i) { return i; });
        scene.anims.create({ key: en.anim, frames: order.map(function (i) { return { key: key, frame: en.frames[i].name }; }), frameRate: en.fps, repeat: -1 });
      });
    });
    return ok;
  }
  function ensureCreatureTextures(scene) {
    var P = paint();
    Object.keys(SHEETS).forEach(function (k) {
      var key = 'gw-isle-' + k, s = P[k];
      if (scene.textures.exists(key)) return;
      scene.textures.addCanvas(key, s.c); var tex = scene.textures.get(key); crisp(tex);
      for (var i = 0; i < s.n; i++) tex.add('f' + i, 0, i * s.w, 0, s.w, s.h);
    });
    [['glowWarm', 'gw-isle-glow-warm'], ['glowTeal', 'gw-isle-glow-teal'], ['spark', 'gw-isle-spark'], ['splash', 'gw-isle-splash']].forEach(function (p) {
      if (!scene.textures.exists(p[1])) { scene.textures.addCanvas(p[1], P[p[0]]); crisp(scene.textures.get(p[1])); }
    });
  }

  // ---------------------------------------------------------------- state and world access
  var S = null, OPTS = null;
  function iso(gx, gy) { var w = S.world, p = w && typeof w.iso === 'function' ? w.iso(gx, gy) : null; return p || { x: (gx - gy) * 32 + 6000, y: (gx + gy) * 16 }; }
  function depthAt(gx, gy) { var w = S.world; return w && typeof w.depth === 'function' ? w.depth(gx, gy) : (gx + gy) * 10; }
  function isBlocked(x, y) { return x < 0 || y < 0 || x >= S.cols || y >= S.rows || S.blocked.has(x + ',' + y); }
  function spot(name) { var s = S.world.spots && S.world.spots[name]; return s && typeof s.gx === 'number' ? s : null; }
  function firstSpot(names) { names = [].concat(names); for (var i = 0; i < names.length; i++) { var s = spot(names[i]); if (s) return s; } return null; }
  function active() { return !!(GW.Island && typeof GW.Island.active === 'function' && GW.Island.active()); }
  function interiorOpen() { return !!(GW.Interior && GW.Interior.isOpen && safe('isOpen', function () { return GW.Interior.isOpen(); }, false)); }
  function dirOf(dx, dy) { if (!dx && !dy) return 'down'; if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left'; return dy > 0 ? 'down' : 'up'; }
  function faceTo(dx, dy) { var sx = dx - dy, sy = dx + dy; if (Math.abs(sx) >= Math.abs(sy)) return sx >= 0 ? 'right' : 'left'; return sy >= 0 ? 'down' : 'up'; }

  // A* on the 4-connected grid; when the goal is unreachable the path ends at the reachable cell nearest to it.
  function findPath(from, goal) {
    var W = S.cols, H = S.rows, sx = clamp(from.gx, 0, W - 1), sy = clamp(from.gy, 0, H - 1), gx = clamp(goal.gx, 0, W - 1), gy = clamp(goal.gy, 0, H - 1);
    if (sx === gx && sy === gy) return [];
    var g = new Float32Array(W * H).fill(1e9), prev = new Int32Array(W * H).fill(-1), closed = new Uint8Array(W * H), open = [], s = sy * W + sx, goalI = gy * W + gx;
    var NB = [[1, 0], [-1, 0], [0, 1], [0, -1]], best = s, bestH = Math.abs(sx - gx) + Math.abs(sy - gy);
    g[s] = 0; open.push([bestH, s]);
    while (open.length) {
      var mi = 0, k;
      for (k = 1; k < open.length; k++) if (open[k][0] < open[mi][0]) mi = k;
      var cur = open.splice(mi, 1)[0][1];
      if (closed[cur]) continue;
      closed[cur] = 1;
      if (cur === goalI) { best = cur; break; }
      var cx = cur % W, cy = (cur - cx) / W, h0 = Math.abs(cx - gx) + Math.abs(cy - gy);
      if (h0 < bestH) { bestH = h0; best = cur; }
      for (k = 0; k < 4; k++) {
        var nx = cx + NB[k][0], ny = cy + NB[k][1];
        if (isBlocked(nx, ny)) continue;
        var n = ny * W + nx, ng = g[cur] + 1;
        if (ng < g[n]) { g[n] = ng; prev[n] = cur; open.push([ng + Math.abs(nx - gx) + Math.abs(ny - gy), n]); }
      }
    }
    var out = [];
    for (var c = best; c !== s && c >= 0; c = prev[c]) out.push({ gx: c % W, gy: (c - (c % W)) / W });
    return out.reverse();
  }
  function freeNear(gx, gy, ok) {
    for (var r = 0; r < 7; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      var x = gx + dx, y = gy + dy;
      if (!isBlocked(x, y) && (!ok || ok(x, y))) return { gx: x, gy: y };
    }
    return { gx: gx, gy: gy };
  }

  // The walkable region that contains the ferry landing. Spots outside it (a pocket cut off by trees or rocks) are moved to the nearest
  // cell inside, so nobody ever walks to a place they cannot reach.
  function mainRegion() {
    var st = firstSpot(['ferry-landing', 'arrival', 'dock-end', 'tavern-door']) || { gx: Math.floor(S.cols / 2), gy: Math.floor(S.rows / 2) }, set = {}, q = [], W = S.cols;
    if (isBlocked(st.gx, st.gy)) st = freeNear(st.gx, st.gy);
    set[st.gx + ',' + st.gy] = 1; q.push([st.gx, st.gy]);
    while (q.length) {
      var c = q.pop();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = c[0] + d[0], y = c[1] + d[1], k = x + ',' + y; if (!set[k] && !isBlocked(x, y)) { set[k] = 1; q.push([x, y]); } });
    }
    return set;
  }
  function toMain(g) {
    if (!S.main || S.main[g.gx + ',' + g.gy]) return g;
    return freeNear(g.gx, g.gy, function (x, y) { return S.main[x + ',' + y]; });
  }

  // ---------------------------------------------------------------- textures made on demand, bubbles
  function tex(key, w, h, fn) {
    var sc = S.scene;
    if (sc.textures.exists(key)) return key;
    var c = canvas(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    fn(g, w, h); sc.textures.addCanvas(key, c); crisp(sc.textures.get(key));
    return key;
  }
  function paintPanel(g, w, h, tail) {   // sea-glass panel: teal edge, cream fill, light top, shaded bottom, optional tail
    var bh = h - (tail ? 2 : 0), edge = '#2f5a6a', fill = '#f5ecd2', hi = '#fffbe6', lo = '#dccaa0';
    g.fillStyle = edge; g.fillRect(1, 0, w - 2, bh); g.fillRect(0, 1, w, bh - 2);
    g.fillStyle = fill; g.fillRect(1, 1, w - 2, bh - 2);
    g.fillStyle = hi; g.fillRect(2, 1, w - 4, 1); g.fillRect(1, 2, 1, bh - 4);
    g.fillStyle = lo; g.fillRect(2, bh - 2, w - 4, 1); g.fillRect(w - 2, 2, 1, bh - 4);
    g.fillStyle = edge; g.fillRect(1, 1, 1, 1); g.fillRect(w - 2, 1, 1, 1); g.fillRect(1, bh - 2, 1, 1); g.fillRect(w - 2, bh - 2, 1, 1);
    if (!tail) return;
    var cx = w >> 1;
    g.fillStyle = fill; g.fillRect(cx - 2, bh - 1, 4, 1); g.fillRect(cx - 1, bh, 2, 1);
    g.fillStyle = edge; g.fillRect(cx - 2, bh, 1, 1); g.fillRect(cx + 1, bh, 1, 1); g.fillRect(cx - 1, bh + 1, 2, 1);
  }
  function makeLabel(text) {
    var sc = S.scene, t = sc.add.text(0, 0, text, { fontFamily: FONT, fontSize: '12px', color: '#2a3a46', align: 'center', wordWrap: { width: 150 }, resolution: 3 }).setOrigin(0.5, 0.5);
    var w = Math.ceil((num(t.width, text.length * 6) + 12) / 8) * 4, h = Math.ceil((num(t.height, 13) + 6) / 2) + 2;
    var key = safe('panel', function () { return tex('gw-isle-panel-' + w + 'x' + h, w, h, function (g) { paintPanel(g, w, h, true); }); }, null);
    var bg = key ? sc.add.image(0, 0, key).setOrigin(0.5, 1).setScale(SCALE) : sc.add.rectangle(0, -h, w * SCALE, h * SCALE, 0xf5ecd2, 0.95);
    t.setPosition(0, -h * SCALE + (h - 2) * SCALE / 2);
    var c = sc.add.container(0, 0, [bg, t]).setDepth(D_BUBBLE);
    return { c: c, w: w * SCALE, h: h * SCALE };
  }
  function shadowImg(w, h) {
    var sc = S.scene, k = safe('shadow', function () {
      return tex('gw-isle-shadow', 20, 8, function (g) {
        for (var y = 0; y < 8; y++) for (var x = 0; x < 20; x++) {
          var dx = (x + 0.5 - 10) / 10, dy = (y + 0.5 - 4) / 4, d = Math.sqrt(dx * dx + dy * dy);
          if (d >= 1) continue; g.fillStyle = 'rgba(20,14,30,' + (Math.pow(1 - d, 1.3) * 0.5).toFixed(3) + ')'; g.fillRect(x, y, 1, 1);
        }
      });
    }, null);
    return k ? sc.add.image(0, 0, k).setOrigin(0.5, 0.5).setDisplaySize(w, h) : sc.add.ellipse(0, 0, w, h, 0x000000, 0.28);
  }
  function liveBubbles() { return S.talkers.filter(function (o) { return o.bubble && !o.hidden; }).sort(function (p, q) { return p.bubble.born - q.bubble.born; }); }
  function say(o, text, force) {
    if (!S || o.hidden || (!force && (S.now < S.quietUntil || !active()))) return;
    safe('say', function () {
      if (o.bubble) { o.bubble.c.destroy(); o.bubble = null; }
      var live = liveBubbles();
      while (live.length >= BUBBLE_MAX) { var v = live.shift(); v.bubble.c.destroy(); v.bubble = null; }
      var lb = makeLabel(text);
      o.bubble = { c: lb.c, life: 2600 + text.length * 55, born: S.now + (S.bornN = (S.bornN || 0) + 1) * 1e-6, w: lb.w, h: lb.h, dy: 0 };
      placeBubble(o);
    });
  }
  function bubbleScale() { var cam = S.scene.cameras && S.scene.cameras.main, z = num(cam && cam.zoom, 1.5); return z >= 2 ? 0.5 : z >= 1 ? 1 : 1.5; }
  function bubbleAnchor(o) { return { x: num(o.bx, o.x), y: num(o.by, o.y - o.headH) - 4 }; }
  function placeBubble(o) {
    if (!o.bubble) return;
    var p = bubbleAnchor(o);
    o.bubble.c.setPosition(p.x, p.y - num(o.bubble.dy, 0)).setScale(bubbleScale());
  }
  // The oldest bubble keeps its place; a newer one that overlaps is lifted above it (twice at most), else it is dropped.
  function layoutBubbles() {
    var placed = [];
    liveBubbles().forEach(function (o) {
      var bb = o.bubble, k = bubbleScale(), w = bb.w * k, h = bb.h * k, p = bubbleAnchor(o), y1 = p.y, tries = 0, hit;
      function over(r) { return placed.filter(function (q) { return r.x0 < q.x1 + 2 && r.x1 > q.x0 - 2 && r.y0 < q.y1 + 2 && r.y1 > q.y0 - 2; })[0]; }
      var r = { x0: p.x - w / 2, x1: p.x + w / 2, y0: y1 - h, y1: y1 };
      while ((hit = over(r)) && tries < 2) { y1 = hit.y0 - 3; r = { x0: r.x0, x1: r.x1, y0: y1 - h, y1: y1 }; tries++; }
      if (over(r)) { safe('drop', function () { bb.c.destroy(); }); o.bubble = null; return; }
      bb.dy = p.y - y1; bb.c.setPosition(p.x, y1).setScale(k); placed.push(r);
    });
  }
  function tickBubble(o, dt) {
    var b = o.bubble; if (!b) return;
    b.life -= dt;
    if (b.life <= 0) { b.c.destroy(); o.bubble = null; } else b.c.setAlpha(Math.min(1, b.life / 400));
  }

  // ---------------------------------------------------------------- the islanders: lines and routines
  var HELLO = {
    barnaby: ['Boat leaves when the tide says so. Not before.', 'Aye, I row it. Aye, it is wet. Aye, I like it.', 'Mind the gap. And the gulls.', 'Crossing? Bring a snack. It is a dangerous sea. Slightly.'],
    nan: ['Every knot holds a story. The bad ones hold best.', 'Hey! Listen! ...to the tide. It is telling us something.', 'The ruin? I mend nets, dear, not mysteries.', 'Hold this end, would you? ...No, the other end.'],
    odo: ['It is dangerous to go alone! Take this lamp. ...Actually, I need that back.', 'Oil, wick, trim, repeat. That is the whole secret.', 'Some nights the lamp hums back at me.', 'Seven hundred twelve steps. Round trip. I counted. Twice.'],
    marta: ['Stay a while and listen. Then order something.', 'Wipe your boots. And your manners.', 'Soup is on. Soup is always on.', 'If it is not on the menu, it is a rumour.']
  };
  var CHAT = [
    ['barnaby', 'nan', ['Tide is turning.', 'Tide is always turning, Barnaby.']],
    ['barnaby', 'marta', ['Pint after the last crossing?', 'Only if you wipe your boots.']],
    ['barnaby', 'odo', ['Your light is showing off again.', 'It is a lighthouse. Showing is the job.']],
    ['nan', 'marta', ['Spare a bowl of chowder, Marta?', 'For you? Always. For him? Pay up.']],
    ['nan', 'odo', ['Heard the ruin singing last night.', 'That was the lamp. ...Probably the lamp.']],
    ['odo', 'marta', ['A little oil for the lantern?', 'A little oil for a little soup, Odo.']]
  ];
  var MUTTER = {
    barnaby: ['Hmph. Wind is up.', 'Rope is rope.', 'Gulls. Always gulls.'],
    nan: ['Over, under, through.', 'One more row.', 'A knot in time...'],
    odo: ['Wick looks fine.', 'Check the glass.', 'Steady, old lamp.'],
    marta: ['Where did I leave that ladle?', 'Needs more salt.', 'Brine and sunshine.']
  };
  // Task kinds: at (walk to a spot, then do something), in (walk to a door, go indoors, come out), row (Barnaby crosses to the village).
  function at(spots, anim, dur, activity, o) { return Object.assign({ k: 'at', s: spots, anim: anim || 'idle', dur: dur, activity: activity }, o || {}); }
  function inn(door, dur, activity, o) { return Object.assign({ k: 'in', door: door, dur: dur, activity: activity }, o || {}); }
  function row(dur) { return { k: 'row', dur: dur, activity: 'Rowing to the village' }; }
  var HOME = { barnaby: ['boat-shed-door', 'cottage-door-1', 'tavern-door'], nan: ['cottage-1-door', 'cottage-door-2', 'tavern-door'], odo: ['lighthouse-door'], marta: ['tavern-door'] };
  function homeDoor(id) { var l = HOME[id], i; for (i = 0; i < l.length; i++) if (S && spot(l[i])) return l[i]; return l[l.length - 1]; }
  function sleepTask(id) { return inn(homeDoor(id), null, 'Asleep at home', { hold: true }); }
  var PLANS = {
    barnaby: {
      night: [[{ sleep: 1 }]],
      dawn: [[at('ferry-landing', 'sweep', [6, 9], 'Coiling the ropes', { say: ['Hmph. Wind is up.'] }), at('dock-end', 'idle', [4, 6], 'Reading the sky', { say: ['Fair. For now.'] })]],
      morning: [[at('ferry-landing', 'idle', [4, 7], 'Waiting for passengers', { say: ['Next boat when the tide says so.'] }), row([16, 24]), at('bench-1', 'sit', [5, 8], 'Resting his oars', { say: ['Ahh. Solid ground.'] })],
        [at('dock-end', 'idle', [5, 8], 'Watching the water'), at('ferry-landing', 'wave', [4, 6], 'Hailing the village', { say: ['Ahoy! Anyone crossing?'] })],
        [inn('boat-shed-door', [40, 60], 'Patching the dinghy in the boat shed'), at('ferry-landing', 'idle', [4, 6], 'Waiting for passengers')]],   // v29: the boat shed room
      noon: [[inn('tavern-door', [7, 10], 'Having lunch at The Salted Anchor'), at('tavern-sign', 'idle', [4, 6], 'Reading the specials', { say: ['Chowder again.'] })],
        [at('ferry-landing', 'idle', [5, 8], 'Waiting for passengers'), at('bench-1', 'sit', [5, 8], 'Eating a pasty on the bench', { say: ['Best pasty on the isle. Only pasty.'] }), inn('tavern-door', [5, 8], 'Having lunch at The Salted Anchor')]],
      afternoon: [[at('ferry-landing', 'idle', [4, 6], 'Waiting for passengers'), row([16, 24]), at('dock-end', 'idle', [4, 6], 'Unloading the skiff')],
        [at('fish-rack', 'idle', [4, 7], 'Inspecting the fish racks', { say: ['Fine catch. Not mine.'] }), at('ferry-landing', 'sweep', [4, 7], 'Coiling the ropes')],
        [inn('boat-shed-door', [40, 60], 'Tarring the dinghy in the boat shed'), at('dock-end', 'idle', [4, 6], 'Watching the water')]],
      dusk: [[at('dock-end', 'idle', [6, 9], 'Watching the sun go down', { say: ['Red sky. Good omen.'] }), at('lamp-1', 'idle', [3, 5], 'Admiring the lanterns')]],
      evening: [[inn('tavern-door', [10, 14], 'Supper at The Salted Anchor'), at('bench-2', 'sit', [5, 8], 'Sitting under the stars')]]
    },
    nan: {
      night: [[{ sleep: 1 }]],
      dawn: [[at('net-rack', 'sweep', [8, 11], 'Mending a net', { prop: 'net', say: ['Over, under, through.'] })]],
      morning: [[at('net-rack', 'sweep', [7, 10], 'Mending a net', { prop: 'net' }), at('fish-rack', 'water', [4, 6], 'Turning the drying fish', { say: ['Salty. Perfect.'] })],
        [at('shore-2', 'water', [5, 8], 'Rinsing a net in the shallows'), at('bench-1', 'read', [6, 9], 'Reading a letter from the mainland')]],
      noon: [[inn('tavern-door', [6, 9], 'Lunch at The Salted Anchor'), at('bench-2', 'sit', [5, 8], 'Resting her hands')],
        [at('bench-2', 'sit', [6, 9], 'Resting her hands'), at('net-rack', 'sweep', [5, 8], 'Mending a net', { prop: 'net' })]],
      afternoon: [[at('net-rack', 'sweep', [8, 11], 'Mending a net', { prop: 'net', say: ['One more row.'] }), at('dock-end', 'idle', [4, 6], 'Sorting the floats')],
        [at('shore-2', 'idle', [4, 6], 'Collecting driftwood'), at('net-rack', 'sweep', [7, 10], 'Mending a net', { prop: 'net' })]],
      dusk: [[at('lamp-2', 'idle', [3, 5], 'Admiring the lanterns'), at('bench-2', 'sit', [6, 9], 'Watching the lighthouse wake up')]],
      evening: [[at('bench-1', 'read', [7, 10], 'Knotting by lantern light'), inn('tavern-door', [7, 10], 'Chowder at The Salted Anchor')]]
    },
    odo: {
      night: [[inn('lighthouse-door', [8, 12], 'Tending the lamp', { say: ['Steady, old lamp.'] }), at('lighthouse-door', 'idle', [8, 14], 'Watching the lights', { say: ['All quiet. Mostly.'] })]],
      dawn: [[at('lighthouse-door', 'wave', [4, 6], 'Snuffing the lamp', { say: ['Lamp is out. Day is here.'] }), at('dock-end', 'idle', [4, 6], 'Checking the weather')]],
      morning: [[at('bench-2', 'read', [6, 10], 'Writing the logbook', { say: ['Calm seas. Boring. Perfect.'] }), at('lighthouse-door', 'sweep', [5, 8], 'Polishing the lamp glass')],
        [at('shore-3', 'idle', [5, 8], 'Squinting at the horizon'), at('lighthouse-door', 'sweep', [5, 8], 'Polishing the lamp glass')]],
      noon: [[inn('tavern-door', [6, 9], 'Lunch at The Salted Anchor'), at('lighthouse-door', 'idle', [3, 5], 'Counting stairs in his head')],
        [at('shore-3', 'idle', [5, 8], 'Squinting at the horizon'), at('bench-1', 'read', [5, 8], 'Writing the logbook')]],
      afternoon: [[at('lighthouse-door', 'sweep', [6, 9], 'Polishing the lamp glass', { say: ['Check the glass.'] }), at('ruin-circle', 'idle', [4, 7], 'Keeping an eye on the old ruin', { say: ['Hmm. The stones are humming.'] })]],
      dusk: [[at('lighthouse-door', 'idle', [1, 2], 'Climbing to the lamp room', { say: ['Time to light up!'] }), inn('lighthouse-door', [5, 7], 'Trimming the lamp', { say: ['Oil, wick, trim, repeat.'] }), at('lighthouse-door', 'wave', [3, 5], 'Lighting the beacon', { say: ['Light is up!'] })]],
      evening: [[at('ruin-circle', 'idle', [5, 8], 'Checking the ruin at dusk', { say: ['Quiet. Too quiet.'] }), inn('lighthouse-door', [6, 9], 'Up in the lamp room'), at('lighthouse-door', 'idle', [6, 10], 'Watching the lights')]]
    },
    marta: {
      night: [[{ sleep: 1 }]],
      dawn: [[at('tavern-door', 'sweep', [8, 11], 'Sweeping the tavern step', { prop: 'broom', say: ['Where did I leave that ladle?'] })]],
      morning: [[at('tavern-sign', 'wave', [5, 8], 'Polishing the tavern sign', { say: ['Brine and sunshine.'] }), inn('tavern-door', [6, 9], 'Cooking in The Salted Anchor')],
        [at('tavern-door', 'sweep', [5, 8], 'Sweeping the tavern step', { prop: 'broom' }), at('shore-2', 'water', [4, 6], 'Emptying the wash bucket')]],
      noon: [[inn('tavern-door', [9, 13], 'Serving lunch at The Salted Anchor'), at('tavern-door', 'idle', [3, 5], 'Taking a breath of sea air', { say: ['Soup is on. Soup is always on.'] })],
        [at('tavern-door', 'idle', [3, 5], 'Ringing in the lunch crowd', { say: ['Soup is on. Soup is always on.'] }), inn('tavern-door', [8, 11], 'Serving lunch at The Salted Anchor')]],
      afternoon: [[at('fish-rack', 'idle', [4, 6], 'Checking the fish racks', { say: ['Is it dry yet?'] }), inn('tavern-door', [6, 9], 'Cooking in The Salted Anchor')],
        [at('bench-1', 'sit', [5, 8], 'Putting her feet up'), at('tavern-door', 'sweep', [5, 8], 'Sweeping the tavern step', { prop: 'broom' })]],
      dusk: [[at('lamp-1', 'wave', [2, 3], 'Lighting the lanterns', { say: ['Let there be light.'] }), at('lamp-2', 'wave', [2, 3], 'Lighting the lanterns'), at('lamp-3', 'wave', [2, 3], 'Lighting the lanterns'), at('tavern-door', 'idle', [2, 4], 'Welcoming the evening crowd', { say: ['Come in, come in!'] })]],
      evening: [[inn('tavern-door', [10, 14], 'Serving at The Salted Anchor'), at('tavern-door', 'idle', [4, 6], 'Taking a breath of sea air', { say: ['Last orders soon!'] })]]
    }
  };
  function planFor(a, band) { var p = PLANS[a.id] && PLANS[a.id][band]; return p; }
  function realTask(a, t) { return t && t.sleep ? sleepTask(a.id) : t; }

  // ---------------------------------------------------------------- actors
  var SPEED = 2.1;          // cells per second
  function makeActor(ch, idx) {
    var sc = S.scene, W = FW * SCALE, H = FH * SCALE, key = 'gw-char-' + ch.id;
    var a = { kind: 'villager', idx: idx, id: ch.id, name: ch.name, role: ch.role, px: 0, py: 0, cx: 0, cy: 0, x: 0, y: 0, dir: 'down', path: [], seg: null, anim: '', moved: false,
      task: null, script: null, si: 0, lastScript: -1, hidden: false, alpha: 1, activity: 'Arriving', bubble: null, headH: H, props: {}, hover: false, chatAt: 0, rideBoat: null, band: '', sprite: null };
    var c = sc.add.container(0, 0);
    c.add(shadowImg(W * 0.78, W * 0.3));
    if (sc.textures.exists(key)) {
      var tx = sc.textures.get(key), names = tx.getFrameNames ? tx.getFrameNames() : [];
      a.sprite = sc.add.sprite(0, 0, key, names.length ? names[0] : undefined).setOrigin(0.5, 1).setScale(SCALE);
      c.add(a.sprite); a.headH = num(a.sprite.displayHeight, H) || H;
    } else c.add(sc.add.rectangle(0, -H / 2, W * 0.5, H, ch.coat));
    safe('hit', function () {
      c.setInteractive(new Phaser.Geom.Rectangle(-W / 2, -H, W, H), Phaser.Geom.Rectangle.Contains);
      if (c.input) c.input.cursor = 'pointer';
      c.on('pointerup', function (p) { onClick(a, p); });
      c.on('pointerover', function () { a.hover = true; });
      c.on('pointerout', function () { a.hover = false; });
    });
    a.container = c;
    return a;
  }
  function setAnim(a, name) {
    if (!a.sprite || !S.scene.anims) return;
    var key = a.id + '-' + name + (name === 'idle' || name === 'walk' ? '-' + a.dir : '');
    if (!S.scene.anims.exists(key)) key = a.id + '-idle-' + a.dir;
    if (key === a.anim || !S.scene.anims.exists(key)) return;
    a.anim = key; safe('play', function () { a.sprite.play(key, true); });
  }
  function place(a) {
    var q = iso(a.px, a.py);
    a.x = q.x; a.y = q.y;
    a.container.setPosition(a.x, a.y).setDepth(depthAt(a.px, a.py) + 4).setAlpha(a.alpha);
    a.container.setVisible(!a.hidden && a.alpha > 0.01);
  }
  function setHidden(a, h) {
    a.hidden = h; a.container.setVisible(!h);
    if (h && a.bubble) { a.bubble.c.destroy(); a.bubble = null; }
  }
  function showProp(a, key) {
    Object.keys(a.props).forEach(function (k) { if (k !== key && a.props[k]) a.props[k].setVisible(false); });
    if (!key) return;
    if (!a.props[key]) {
      var g = null;
      if (key === 'net') g = S.scene.textures.exists('gw-isle-net') ? S.scene.add.image(0, 0, 'gw-isle-net', 'f0').setOrigin(6 / 13, 1) : null;
      else g = safe('prop', function () { return GW.Sprites && GW.Sprites.makeProp ? GW.Sprites.makeProp(S.scene, key) : null; }, null);
      if (!g || typeof g.setPosition !== 'function') return;
      g.setScale(SCALE).setPosition(FW * SCALE * 0.24, -FH * SCALE * 0.16);
      if (key === 'net') g.setPosition(FW * SCALE * 0.2, -FH * SCALE * 0.04);
      a.container.add(g); a.props[key] = g;
    }
    a.props[key].setVisible(true);
  }
  // a cell is taken when another visible islander stands on, or is heading for, it or a neighbouring cell (sprites are wider than a tile)
  function claimed(a, x, y) {
    return S.actors.some(function (o) {
      if (o === a || o.hidden) return false;
      var t = o.task && o.task.target && o.task.phase !== 'emerge' ? o.task.target : null;
      return Math.abs(o.cx - x) + Math.abs(o.cy - y) <= 1 || (t && Math.abs(t.gx - x) + Math.abs(t.gy - y) <= 1);
    });
  }
  function standCell(a, names) {
    var s = firstSpot(names), g;
    if (!s) s = { gx: Math.round(S.cols / 2), gy: Math.round(S.rows / 2), facing: 'down' };
    g = toMain(isBlocked(s.gx, s.gy) ? freeNear(s.gx, s.gy) : { gx: s.gx, gy: s.gy });
    if (claimed(a, g.gx, g.gy)) g = freeNear(g.gx, g.gy, function (x, y) { return !claimed(a, x, y) && (!S.main || S.main[x + ',' + y]); });
    return { gx: g.gx, gy: g.gy, facing: s.facing };
  }
  // v17 keep-clear: the cells in front of every door on the isle are for walking through, not for standing in (they hide the door tap)
  var DOOR_CLEAR = 2.3;
  function doorCells() { var out = [], w = S.world && S.world.spots, k; if (w) for (k in w) if (/door/.test(k) && w[k] && typeof w[k].gx === 'number') out.push(w[k]); return out; }
  function nearDoor(x, y, ds) { for (var i = 0; i < ds.length; i++) if (Math.hypot(ds[i].gx - x, ds[i].gy - y) < DOOR_CLEAR) return true; return false; }
  function clearOfDoors(a, g) {
    var ds = doorCells(); if (!ds.length || !nearDoor(g.gx, g.gy, ds)) return g;
    var best = null, bd = 1e9;
    for (var r = 1; r < 8 && !best; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      var x = g.gx + dx, y = g.gy + dy;
      if (isBlocked(x, y) || nearDoor(x, y, ds) || (S.main && !S.main[x + ',' + y]) || claimed(a, x, y)) continue;
      var d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = { gx: x, gy: y, facing: g.facing }; }
    }
    return best || g;
  }
  function teleport(a, c) { a.cx = c.gx; a.cy = c.gy; a.px = c.gx; a.py = c.gy; a.path = []; a.seg = null; }
  function resolveDur(d, dflt) { return (Array.isArray(d) ? rnd(d[0], d[1]) : num(d, dflt)) * 1000; }

  function beginTask(a, T) {
    var target;
    a.task = T; T.phase = 'go'; T.t = 0; T.said = false;
    a.activity = T.hold ? 'Heading home for the night' : (T.activity || 'Strolling');
    if (T.k === 'in') target = standCell(a, T.door);
    else if (T.k === 'row') target = standCell(a, ['dock-end', 'ferry-landing']);
    else target = clearOfDoors(a, standCell(a, T.s));      // v17: nobody idles in front of a door (they still walk through, and 'in' tasks go in)
    T.face = T.face || target.facing; T.target = target;
    a.path = findPath({ gx: a.cx, gy: a.cy }, target); a.seg = null;
    if (!a.path.length) arrive(a, T);
  }
  function arrive(a, T) {
    T.phase = 'act'; T.t = 0; T.dur = resolveDur(T.dur, 6);
    a.dir = T.face === 'left' || T.face === 'right' || T.face === 'up' ? T.face : 'down';
    if (T.k === 'in') { T.phase = 'fadeout'; return; }
    if (T.k === 'row') { startRow(a, T); return; }
    showProp(a, T.prop || null);
    if (T.say) { T.said = true; say(a, pick([].concat(T.say))); }
  }
  function endTask(a) { a.task = null; a.alpha = 1; showProp(a, null); }
  function nextTask(a) {
    var plans = planFor(a, a.band);
    if (!plans || !plans.length) { a.activity = 'Strolling'; return; }
    if (!a.script || a.si >= a.script.length || a.scriptBand !== a.band) {
      var n = plans.length > 1 ? (a.lastScript + 1 + ((Math.random() * (plans.length - 1)) | 0)) % plans.length : 0;
      a.lastScript = n; a.script = plans[n]; a.scriptBand = a.band; a.si = 0;
    }
    var T = Object.assign({}, realTask(a, a.script[a.si++]));
    if (T.k === 'in' && !T.hold && a.band !== 'night' && S.actors.filter(function (o) { return o !== a && !o.hidden && !o.rideBoat && !(o.task && o.task.k === 'in' && o.task.phase !== 'go' && o.task.phase !== 'emerge'); }).length < 2) {   // keep the isle lively: never all indoors
      if (a.si < a.script.length) return nextTask(a);
      return;
    }
    beginTask(a, T);
  }
  function stepMove(a, dt) {
    var left = dt / 1000 * SPEED;
    while (left > 0 && (a.seg || a.path.length)) {
      if (!a.seg) {
        var nx = a.path.shift();
        if (isBlocked(nx.gx, nx.gy)) { a.path = []; break; }
        a.seg = { x0: a.cx, y0: a.cy, x1: nx.gx, y1: nx.gy, t: 0 }; a.dir = dirOf(nx.gx - a.cx, nx.gy - a.cy);
      }
      var s = a.seg, step = Math.min(left, 1 - s.t);
      s.t += step; left -= step;
      a.px = lerp(s.x0, s.x1, s.t); a.py = lerp(s.y0, s.y1, s.t); a.moved = true;
      if (s.t >= 1) { a.cx = s.x1; a.cy = s.y1; a.px = a.cx; a.py = a.cy; a.seg = null; }
    }
  }
  function stepActor(a, dt) {
    a.moved = false;
    var T = a.task;
    if (a.rideBoat) { if (T) stepRow(a, T, dt); return; }
    if (!T) { nextTask(a); return; }
    if (T.phase === 'go') { stepMove(a, dt); if (!a.seg && !a.path.length) arrive(a, T); return; }
    T.t += dt;
    if (T.phase === 'act') {
      if (T.say && !T.mut && T.t > T.dur * 0.5 && Math.random() < dt / 900) { T.mut = true; say(a, pick(MUTTER[a.id])); }
      if (T.t >= T.dur) endTask(a);
    } else if (T.phase === 'fadeout') {                      // 'in' tasks: fade into the door, stay hidden, come back out
      a.alpha = Math.max(0, 1 - T.t / 380);
      if (T.t >= 380) { T.phase = 'inside'; T.t = 0; setHidden(a, true); T.inDur = T.dur; a.activity = T.activity; }
    } else if (T.phase === 'inside') {
      if (T.hold ? a.band !== 'night' : T.t >= T.inDur) { T.phase = 'emerge'; T.t = 0; a.alpha = 0; a.dir = 'down'; setHidden(a, false); if (T.say) say(a, pick([].concat(T.say))); }
    } else if (T.phase === 'emerge') {
      a.alpha = Math.min(1, T.t / 380);
      if (T.t >= 380) endTask(a);
    }
  }

  // ---- Captain Barnaby's trips: he sits in his skiff and rows out of sight; the skiff comes back a while later
  function isWater(x, y) { var w = S.world; return typeof w.land === 'function' && x >= 0 && y >= 0 && x < S.cols && y < S.rows ? !w.land(x, y) && !spotCell(x, y) : isBlocked(x, y); }
  function spotCell(x, y) { var k = Object.keys(S.world.spots), i; for (i = 0; i < k.length; i++) { var p = S.world.spots[k[i]]; if (p.gx === x && p.gy === y && k[i] !== 'rock-seal') return true; } return false; }
  function waterDir(from) {
    var best = null, bestN = -1, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    dirs.forEach(function (d) {
      var n = 0, x = from.gx + d[0], y = from.gy + d[1];
      while ((isWater(x, y) || x < 0 || y < 0 || x >= S.cols || y >= S.rows) && n < 14) { n++; x += d[0]; y += d[1]; }
      var sc = n + ((x < 0 || y < 0 || x >= S.cols || y >= S.rows) ? 6 : 0);
      if (n > 0 && sc > bestN) { bestN = sc; best = d; }
    });
    return best || [1, 1];
  }
  function startRow(a, T) {
    var boat = S.boat;
    if (!boat) { endTask(a); return; }
    var bt = S.world.ferryBerth, dd = bt ? Math.hypot(bt.gx - a.cx, bt.gy - a.cy) : 0;
    boat.d = dd > 0.5 ? [(bt.gx - a.cx) / dd, (bt.gy - a.cy) / dd] : waterDir({ gx: a.cx, gy: a.cy }); boat.from = { gx: a.cx, gy: a.cy }; boat.u = 0; boat.dist = 6; boat.vis = true;
    a.rideBoat = boat; T.phase = 'sail'; T.t = 0; a.activity = 'Rowing to the village'; a.dir = 'down'; a.alpha = 1; showProp(a, null);
    say(a, pick(['Back before the tide!', 'Off to the village!', 'Hold the fort, Nan!', 'Ahoy, village!']));
  }
  function stepRow(a, T, dt) {
    var boat = a.rideBoat; T.t += dt;
    if (T.phase === 'sail') {
      boat.u += dt / 8000;
      if (boat.u >= 1) { boat.u = 1; T.phase = 'away'; T.t = 0; T.awayDur = T.dur; boat.vis = false; setHidden(a, true); a.activity = 'Across at the village landing'; }
    } else if (T.phase === 'away') {
      if (T.t >= T.awayDur) { T.phase = 'back'; T.t = 0; boat.vis = true; setHidden(a, false); a.activity = 'Rowing back from the village'; }
    } else if (T.phase === 'back') {
      boat.u -= dt / 8000;
      if (boat.u <= 0) {
        boat.u = 0; boat.vis = false; a.rideBoat = null; teleport(a, boat.from); a.dir = 'down'; a.anim = ''; endTask(a);
        say(a, pick(['Made it. Mostly dry.', 'The village sends its regards.']));
      }
    }
  }
  function tickBoat(time, dt) {
    var b = S.boat, a = S.actors[0]; if (!b || !b.spr || !a) return;
    var riding = a.rideBoat === b && b.vis;
    b.spr.setVisible(!!riding);
    if (!riding) return;
    var u = clamp(b.u, 0, 1), k = 0.9 + u * b.dist, gx = b.from.gx + b.d[0] * k, gy = b.from.gy + b.d[1] * k, q = iso(gx, gy);
    var bob = Math.sin(time / 420) * 1.4, fade = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1;
    var dx = iso(b.from.gx + b.d[0], b.from.gy + b.d[1]).x - iso(b.from.gx, b.from.gy).x, sgn = dx < 0 ? -1 : 1;
    b.spr.setPosition(q.x, q.y + bob + 3).setDepth(depthAt(gx, gy) + 2).setFlipX(dx < 0).setAlpha(clamp(fade, 0, 1)); setFrame(b.spr, ((time / 380) | 0) % 2);
    a.px = gx; a.py = gy; a.x = q.x - sgn * 3; a.y = q.y + bob + 2;
    a.container.setPosition(a.x, a.y).setDepth(depthAt(gx, gy) + 1.5).setAlpha(clamp(fade, 0, 1)).setVisible(true);
    a.dir = 'down'; setAnim(a, 'sit');
    if (Math.random() < dt / 260) addRipple(q.x - sgn * 16, q.y + 6, 0.7, depthAt(gx, gy) + 1);
  }

  // ---------------------------------------------------------------- ripples and splashes (hand-driven, no tweens)
  function addRipple(x, y, k, depth) {
    var e = S.scene.add.ellipse(x, y, 10 * k, 4 * k, 0xffffff, 0);
    if (e.setStrokeStyle) e.setStrokeStyle(2, 0xdff2ff, 0.8);
    e.setDepth(depth);
    S.fx.push({ o: e, age: 0, life: 1500, kind: 'ripple' });
  }
  function addSplash(x, y, n) {
    for (var i = 0; i < n; i++) {
      var im = S.scene.textures.exists('gw-isle-splash') ? S.scene.add.image(x, y, 'gw-isle-splash') : S.scene.add.rectangle(x, y, 4, 4, 0xdff2ff, 1);
      im.setScale(SCALE).setDepth(D_FX);
      S.fx.push({ o: im, age: 0, life: rnd(420, 700), kind: 'drop', x: x, y: y, vx: rnd(-36, 36), vy: rnd(-90, -45) });
    }
  }
  function addSparks(x, y, n) {
    for (var i = 0; i < n; i++) {
      if (!S.scene.textures.exists('gw-isle-spark')) return;
      var im = S.scene.add.image(x, y, 'gw-isle-spark').setBlendMode(BM('ADD')).setScale(SCALE).setDepth(D_FX);
      S.fx.push({ o: im, age: 0, life: rnd(600, 1100), kind: 'drop', x: x, y: y - 20, vx: rnd(-50, 50), vy: rnd(-70, -10) });
    }
  }
  function tickFx(dt) {
    for (var i = S.fx.length - 1; i >= 0; i--) {
      var e = S.fx[i]; e.age += dt; var u = e.age / e.life;
      if (u >= 1) { e.o.destroy(); S.fx.splice(i, 1); continue; }
      if (e.kind === 'ripple') e.o.setScale(1 + u * 3.4, 1 + u * 3.4).setAlpha(1 - u);
      else { e.vy += 260 * dt / 1000; e.x += e.vx * dt / 1000; e.y += e.vy * dt / 1000; e.o.setPosition(e.x, e.y).setAlpha(1 - u * u); }
    }
  }

  // ---------------------------------------------------------------- creature plumbing
  function sprite(sheetKey, frame) {
    var key = 'gw-isle-' + sheetKey, sc = S.scene, s = SHEETS[sheetKey];
    var o = sc.textures.exists(key) ? sc.add.sprite(0, 0, key, 'f' + (frame || 0)) : sc.add.rectangle(0, 0, s.w, s.h, 0xff00ff, 0.5);
    o.setOrigin(s.ax / s.w, s.ay / s.h).setScale(SCALE);
    return o;
  }
  function setFrame(o, i) { if (o.setFrame) o.setFrame('f' + i); }
  function boundsOf(spr) {
    var w = num(spr.displayWidth, 32), h = num(spr.displayHeight, 32);
    return { x: spr.x - num(spr.originX, 0.5) * w, y: spr.y - num(spr.originY, 0.5) * h, w: w, h: h };
  }
  function viewFrac(r, v) {
    if (!r || !v || !(r.w > 0) || !(r.h > 0)) return 0;
    var ix = Math.max(0, Math.min(r.x + r.w, v.x + v.width) - Math.max(r.x, v.x)), iy = Math.max(0, Math.min(r.y + r.h, v.y + v.height) - Math.max(r.y, v.y));
    return (ix * iy) / (r.w * r.h);
  }
  function worldPointer() {
    var sc = S.scene, p = sc.input && sc.input.activePointer, cam = sc.cameras && sc.cameras.main;
    if (!p || !cam || typeof p.x !== 'number') return null;
    if (typeof p.worldX === 'number' && isFinite(p.worldX) && (p.worldX !== 0 || p.worldY !== 0)) return { x: p.worldX, y: p.worldY };
    var wv = cam.worldView;
    return wv ? { x: wv.x + p.x / num(cam.zoom, 1), y: wv.y + p.y / num(cam.zoom, 1) } : null;
  }
  function isDrag(p) {
    if (!S) return true;
    if (S.drag || (S.scene && S.scene.wasDragged)) return true;
    if (p && typeof p.getDistance === 'function' && p.getDistance() > DRAG_PX) return true;
    return !!(p && S.down && typeof p.x === 'number' && Math.hypot(p.x - S.down.x, p.y - S.down.y) > DRAG_PX);
  }
  function hit(o, w, h, cb) {
    var r = S.scene.add.rectangle(-9999, -9999, w, h, 0xffffff, 0).setDepth(D_FX + 100);
    safe('hit', function () {
      r.setInteractive({ useHandCursor: true });
      r.on('pointerup', function (p) { if (isDrag(p) || !active() || interiorOpen()) return; cb(p); });
    });
    o.hitRect = r; return r;
  }
  function moveHit(o, x, y) { if (o.hitRect) o.hitRect.setPosition(x, y); }
  function creatureClick(r) {
    sight(r.id);
    if (r.onClick) safe('onClick', function () { r.onClick(); });
    if (OPTS && OPTS.onInfo) safe('onInfo', function () { OPTS.onInfo({ id: r.id, creature: r.id, kind: 'creature', name: r.name, role: r.role, activity: r.act(), x: r.x, y: r.y }); });
    if (GW.Audio && GW.Audio.sfx) safe('sfx', function () { GW.Audio.sfx('click'); });
  }
  function sight(id) {
    if (!S || S.sighted[id] || IDS.indexOf(id) < 0) return;
    S.sighted[id] = true;
    if (OPTS && OPTS.onSight) safe('onSight', function () { OPTS.onSight(id); });
  }

  // ---- gulls: two perched, one on the wing; they swap now and then, and roost (vanish) at night
  function perchCells() {
    var l = [['dock-end', 14], ['fish-rack', 30], ['net-rack', 30], ['lamp-2', 56], ['tavern-sign', 40], ['lamp-3', 56], ['shore-2', 4]], out = [];
    var ov = (OPTS && OPTS.perchHeights) || {};
    l.forEach(function (p) { var s = spot(p[0]), lx = s && /^lamp/.test(p[0]) && isBlocked(s.gx - 1, s.gy) ? s.gx - 1 : s && s.gx; if (s) out.push({ name: p[0], gx: lx, gy: s.gy, h: num(ov[p[0]], p[1]) }); });
    return out;
  }
  function makeGull(i) {
    var g = { id: 'gull', name: 'Gull', role: 'Seabird', kind: 'gull', i: i, state: 'perch', t: rnd(0, 6000), hold: rnd(10000, 30000), alpha: 1, alt: 0, perch: null, x: 0, y: 0, face: 1, hidden: false, bubble: null, headH: 30, lift: 0 };
    g.air = sprite('gull', 0); g.sit = sprite('gullperch', 0); g.sh = shadowImg(18, 7);
    g.air.setVisible(false); g.sit.setVisible(false);
    g.act = function () { return g.state === 'perch' ? 'Perched, judging everyone' : 'Circling the isle'; };
    hit(g, 40, 40, function () { g.hold = 0; say(g, pick(['Kree!', 'Mine!', 'Squawk.']), true); });
    return g;
  }
  function folkNear(gx, gy, r) { return S.actors.some(function (a) { return !a.hidden && a.alpha > 0.3 && Math.abs(a.px - gx) + Math.abs(a.py - gy) <= r; }); }
  function freePerch(g) {
    var c = S.perches.filter(function (p) { return !folkNear(p.gx, p.gy, 2) && !S.gulls.some(function (o) { return o !== g && (o.perch === p || o.land === p); }); });
    return c.length ? pick(c) : null;
  }
  function gullTo(g, p) { var q = iso(p.gx, p.gy); g.perch = p; g.px = q.x; g.py = q.y - p.h; g.x = g.px; g.y = g.py; g.alt = 0; }
  function startFly(g, fromX, fromY) { g.state = 'fly'; g.t = 0; g.hold = rnd(14000, 26000); g.fx = fromX; g.fy = fromY; g.lift = 0; g.perch = null; g.ang = Math.atan2(fromY - S.center.y, (fromX - S.center.x) / 2); }
  function tickGull(g, time, dt, night, vis) {
    var cen = S.center;
    g.alpha = clamp(g.alpha + (night > 0.72 && g.state === 'perch' ? -dt : dt) / 900, 0, 1);
    if (g.state === 'perch') {
      if (!g.perch) { var p0 = freePerch(g); if (p0) gullTo(g, p0); else startFly(g, cen.x, cen.y); }
      g.hold -= dt;
      if (g.perch && g.hold > 600 && folkNear(g.perch.gx, g.perch.gy, 1.2)) g.hold = 600;               // somebody walks up: off it flaps
      if (g.perch && g.hold <= 0 && night < 0.6) startFly(g, g.px, g.py);
    } else if (g.state === 'fly') {
      g.lift = Math.min(1, g.lift + dt / 1800);
      g.ang += dt / 1000 * (0.32 + 0.05 * g.i) * (g.i % 2 ? -1 : 1);
      var R = 5.5 + g.i * 1.1, ex = cen.x + Math.cos(g.ang) * R * 64 * 0.62, ey = cen.y + Math.sin(g.ang) * R * 32 * 0.62, k = smooth(0, 1, g.lift);
      var nx = lerp(g.fx, ex, k), ny = lerp(g.fy, ey, k);
      g.face = nx - g.x >= 0 ? 1 : -1; g.x = nx; g.y = ny; g.alt = lerp(g.alt, 70 + 12 * Math.sin(time / 700 + g.i), clamp(dt / 600, 0, 1));
      g.hold -= dt;
      if (g.hold <= 0 || night > 0.8) { var p1 = freePerch(g); if (p1) { g.state = 'land'; g.t = 0; g.land = p1; g.fx = g.x; g.fy = g.y; g.alt0 = g.alt; } else g.hold = 5000; }
    } else {
      var u = smooth(0, 1, (g.t += dt) / 2400), q = iso(g.land.gx, g.land.gy);
      g.x = lerp(g.fx, q.x, u); g.y = lerp(g.fy, q.y - g.land.h, u); g.alt = lerp(g.alt0, 0, u); g.face = q.x - g.fx >= 0 ? 1 : -1;
      if (u >= 1) { var pl = g.land; g.land = null; gullTo(g, pl); g.state = 'perch'; g.hold = rnd(16000, 40000); g.flip = g.face < 0; }
    }
    var flying = g.state !== 'perch', show = vis && g.alpha > 0.02;
    g.air.setVisible(flying && show); g.sit.setVisible(!flying && show); g.sh.setVisible(flying && show && g.alt > 8);
    if (flying) {
      g.air.setPosition(g.x, g.y - g.alt).setFlipX(g.face < 0).setAlpha(g.alpha).setDepth(D_FX - 100); setFrame(g.air, ((time / 140 + g.i) | 0) % 4);
      g.sh.setPosition(g.x, g.y + 2).setAlpha(0.55 * clamp(1 - g.alt / 140, 0.2, 1)).setDepth(-430);
      g.bx = g.x; g.by = g.y - g.alt - 8; moveHit(g, g.x, g.y - g.alt - 6);
    } else {
      g.sit.setPosition(g.px, g.py).setFlipX(!!g.flip).setAlpha(g.alpha).setDepth(depthAt(g.perch.gx, g.perch.gy) + 6); setFrame(g.sit, ((time + g.i * 900) / 2200 | 0) % 7 === 0 ? 1 : 0);
      g.bx = g.px; g.by = g.py - 30; moveHit(g, g.px, g.py - 14);
    }
    g.hidden = !show;
  }

  // ---- tide crab
  function makeCrab() {
    var r = { id: 'tide-crab', name: 'Tide crab', role: 'Hat-wearing hermit crab', kind: 'crab', bubble: null, hidden: false, headH: 30, px: 0, py: 0, cx: 0, cy: 0, state: 'idle', t: 0, wait: 2000, path: [], seg: null, face: 1, hideT: 0, seen: 0, x: 0, y: 0 };
    r.spr = sprite('crab', 0); r.sh = shadowImg(22, 8);
    r.act = function () { return r.state === 'hide' ? 'Hiding in its shell (the hat stays on)' : r.state === 'walk' ? 'Scuttling along the shore' : 'Tipping its hat to the tide'; };
    r.onClick = function () { r.state = 'hide'; r.t = 0; r.hideT = 3600; say(r, pick(['*click click*', '(tips hat, vanishes)', 'Closed for lunch.']), true); };
    hit(r, 36, 30, function () { creatureClick(r); });
    var s = firstSpot(['shore-1', 'shore-2', 'shore-3']) || { gx: S.cols / 2, gy: S.rows / 2 };
    var c = toMain(isBlocked(s.gx, s.gy) ? freeNear(s.gx, s.gy) : s);
    r.cx = c.gx; r.cy = c.gy; r.px = c.gx; r.py = c.gy;
    return r;
  }
  function crabGoal() {
    var names = ['shore-1', 'shore-2', 'shore-3'].filter(spot), s = spot(pick(names.length ? names : ['shore-1']));
    if (!s) return null;
    return toMain(freeNear(s.gx + ((Math.random() * 3) | 0) - 1, s.gy + ((Math.random() * 3) | 0) - 1));
  }
  function tickCrab(r, time, dt, night, vis) {
    r.t += dt;
    var p = worldPointer(), q = iso(r.px, r.py), near = !!(p && active() && Math.hypot(p.x - q.x, (p.y - q.y) * 2) < 70);
    if (r.state === 'hide') { r.hideT -= dt; if (r.hideT <= 0 && !near && night < 0.78) { r.state = 'idle'; r.t = 0; r.wait = rnd(2500, 5000); } }
    else if (night > 0.78) { r.state = 'hide'; r.hideT = 4000; }
    else if (near && Math.random() < 0.05) { r.state = 'hide'; r.hideT = rnd(2400, 3800); if (Math.random() < 0.4) say(r, '*click*'); }
    else if (r.state === 'idle') {
      if (r.t >= r.wait) {
        var g = crabGoal(); r.path = g ? findPath({ gx: r.cx, gy: r.cy }, g) : []; r.seg = null;
        if (r.path.length) { r.state = 'walk'; r.t = 0; } else { r.t = 0; r.wait = rnd(3000, 6000); }
      }
    } else if (r.state === 'walk') {
      var left = dt / 1000 * 0.75;
      while (left > 0 && (r.seg || r.path.length)) {
        if (!r.seg) { var nx = r.path.shift(); r.seg = { x0: r.cx, y0: r.cy, x1: nx.gx, y1: nx.gy, t: 0 }; var sx = iso(nx.gx, nx.gy).x - iso(r.cx, r.cy).x; if (sx) r.face = sx > 0 ? 1 : -1; }
        var s = r.seg, st = Math.min(left, 1 - s.t); s.t += st; left -= st; r.px = lerp(s.x0, s.x1, s.t); r.py = lerp(s.y0, s.y1, s.t);
        if (s.t >= 1) { r.cx = s.x1; r.cy = s.y1; r.px = r.cx; r.py = r.cy; r.seg = null; }
      }
      if (!r.seg && !r.path.length) { r.state = 'idle'; r.t = 0; r.wait = rnd(4000, 9000); }
    }
    q = iso(r.px, r.py); r.x = q.x; r.y = q.y + 2;
    var fr = r.state === 'hide' ? 4 : r.state === 'walk' ? ((time / 110) | 0) % 4 : ((((time + 400) / 700) | 0) % 3 === 0 ? 5 : 0);
    r.spr.setPosition(r.x, r.y).setFlipX(r.face > 0).setDepth(depthAt(r.px, r.py) + 3).setVisible(vis); setFrame(r.spr, fr);
    r.sh.setPosition(r.x, r.y - 1).setDepth(-440).setVisible(vis).setAlpha(0.6);
    r.hidden = !vis; r.bx = r.x; r.by = r.y - 26; moveHit(r, r.x, r.y - 12);
  }

  // ---- selkie seal: basks on the rock by day, flops into the sea when the pointer or a villager comes near, bobs about at night
  function makeSeal() {
    var s = spot('rock-seal') || firstSpot(['shore-3', 'shore-2', 'shore-1']); if (!s) return null;
    var r = { id: 'selkie-seal', name: 'Selkie seal', role: 'Sunbathing seal', kind: 'seal', bubble: null, hidden: false, headH: 40, state: 'bask', t: 0, calm: 0, cell: s, seen: 0, x: 0, y: 0, swimFor: 0 };
    var q = iso(s.gx, s.gy), d = waterDir(s), wq = iso(s.gx + d[0] * 2.4, s.gy + d[1] * 2.4);
    r.rock = { x: q.x, y: q.y + num(S.opts.sealLift, 0) }; r.water = { x: wq.x, y: wq.y };
    r.spr = sprite('seal', 0); r.head = sprite('sealhead', 0); r.head.setVisible(false); r.sh = shadowImg(30, 10);
    r.act = function () { return r.state === 'bask' ? 'Sunbathing on the rock' : r.state === 'alert' ? 'Eyeing you carefully' : r.state === 'swim' ? 'Bobbing in the water' : 'Flopping into the sea'; };
    r.onClick = function () { if (r.state === 'bask' || r.state === 'alert') flop(r); say(r, pick(['Arf.', '*splash*', 'They say selkies keep their coats close.']), true); };
    hit(r, 70, 40, function () { creatureClick(r); });
    r.x = r.rock.x; r.y = r.rock.y;
    return r;
  }
  function flop(r) { r.state = 'flop'; r.t = 0; addSplash(r.water.x, r.water.y, 6); if (GW.Audio && GW.Audio.sfx) safe('sfx', function () { GW.Audio.sfx('splash'); }); }
  function tickSeal(r, time, dt, night, vis) {
    r.t += dt;
    var p = worldPointer(), near = !!(p && active() && Math.hypot(p.x - r.rock.x, (p.y - r.rock.y) * 1.6) < 95);
    var closeV = S.actors.some(function (a) { return !a.hidden && a.alpha > 0.5 && Math.hypot(a.x - r.rock.x, (a.y - r.rock.y) * 1.6) < 46; });
    if (near || closeV) r.calm = 0; else r.calm += dt;
    var dep = depthAt(r.cell.gx, r.cell.gy);
    if (r.state === 'bask') {
      if (night > 0.7) { r.state = 'swim'; r.t = 0; r.swimFor = rnd(20000, 40000); r.nightSwim = true; r.dayT = 0; }
      else if ((near || closeV) && r.t > 600) { r.state = 'alert'; r.t = 0; }
    } else if (r.state === 'alert') {
      if ((near && r.t > 1300) || (closeV && r.t > 2200)) flop(r); else if (!near && !closeV && r.t > 2500) { r.state = 'bask'; r.t = 0; }
    } else if (r.state === 'flop') {
      if (r.t >= 700) { r.state = 'swim'; r.t = 0; r.swimFor = rnd(11000, 18000); r.nightSwim = false; r.dayT = 0; addRipple(r.water.x, r.water.y + 4, 1, dep + 1); }
    } else if (r.state === 'swim') {
      if (r.t > 1500 && Math.random() < dt / 2600) addRipple(r.water.x + rnd(-6, 6), r.water.y + 8, 0.8, dep + 1);
      r.dayT = night < 0.55 ? r.dayT + dt : 0;
      if (night < 0.55 && (r.nightSwim ? r.dayT > 6000 : r.t > r.swimFor) && r.calm > 5000) { r.state = 'return'; r.t = 0; addSplash(r.water.x, r.water.y, 4); }
    } else if (r.state === 'return') {
      if (r.t >= 800) { r.state = 'bask'; r.t = 0; }
    }
    var show = true, fr = 0, x = r.rock.x, y = r.rock.y, u;
    if (r.state === 'bask') fr = ((time / 1500) | 0) % 2 ? 1 : ((((time / 260) | 0) % 23 === 0) ? 4 : ((((time / 4000) | 0) % 5 === 3 && ((time / 300) | 0) % 6 < 3) ? 3 : 0));
    else if (r.state === 'alert') fr = 2;
    else if (r.state === 'flop') { u = clamp(r.t / 700, 0, 1); x = lerp(r.rock.x, r.water.x, u); y = lerp(r.rock.y, r.water.y, u) - Math.sin(u * Math.PI) * 24; fr = 1; if (u > 0.9) show = false; }
    else if (r.state === 'swim') show = false;
    else if (r.state === 'return') { u = clamp(r.t / 800, 0, 1); x = lerp(r.water.x, r.rock.x, u); y = lerp(r.water.y, r.rock.y, u) - Math.sin(u * Math.PI) * 20; fr = 1; if (u < 0.1) show = false; }
    r.spr.setPosition(x, y).setVisible(show && vis).setDepth(dep + 8); setFrame(r.spr, fr);
    r.sh.setPosition(r.rock.x + 2, r.rock.y).setVisible(vis && (r.state === 'bask' || r.state === 'alert')).setDepth(dep + 7).setAlpha(0.6);
    var peek = r.state === 'swim' && vis && r.t > 900, duck = ((time / 5200) | 0) % 4 === 0 && (time % 5200) < 700;
    r.head.setVisible(peek && !duck).setPosition(r.water.x, r.water.y + 8 + Math.sin(time / 900) * 1.5).setDepth(dep + 9).setFlipX(night > 0.7); setFrame(r.head, (((time / 3000) | 0) % 4 === 1 && (time % 3000) < 250) ? 1 : 0);
    r.hidden = !vis || (r.state === 'swim' && !peek);
    r.x = peek ? r.water.x : x; r.y = peek ? r.water.y : y;
    r.bx = r.x; r.by = r.y - (peek ? 14 : 36); moveHit(r, r.x, r.y - 8);
  }

  // ---- ruin wisp
  function makeWisp() {
    var c = firstSpot(['ruin-circle', 'ruin-altar', 'firefly-ruin', 'ruin-gate']); if (!c) return null;
    var r = { id: 'ruin-wisp', name: 'Ruin wisp', role: 'Spirit of the Hollow Ring', kind: 'wisp', bubble: null, hidden: true, headH: 50, a: 0, t: rnd(0, 9000), away: 0, seen: 0, line: 0, trail: [], x: 0, y: 0, gx: c.gx, gy: c.gy };
    r.spots = ['ruin-circle', 'ruin-altar', 'ruin-gate', 'firefly-ruin', 'ruin-circle'].map(spot).filter(Boolean);
    r.spr = sprite('wisp', 0);
    r.halo = S.scene.textures.exists('gw-isle-glow-teal') ? S.scene.add.image(0, 0, 'gw-isle-glow-teal').setBlendMode(BM('ADD')).setScale(2.4) : null;
    r.act = function () { return r.a < 0.1 ? 'Slumbering in the stones' : r.away > 0 ? 'Startled, hiding in the stones' : 'Drifting around the Hollow Ring'; };
    r.lines = ['...the door remembers its keepers...', 'Whoo... only a draught. Probably.', 'Speak, friend. Not "melon". Never "melon".', '...four notes, four notes...'];
    r.onClick = function () { r.away = 7000; addSparks(r.x, r.y, 14); say(r, r.lines[r.line++ % r.lines.length], true); };
    hit(r, 40, 50, function () { if (r.a > 0.25) creatureClick(r); });
    for (var i = 0; i < 10; i++) if (S.scene.textures.exists('gw-isle-spark')) r.trail.push({ o: S.scene.add.image(0, 0, 'gw-isle-spark').setBlendMode(BM('ADD')).setScale(SCALE).setVisible(false), age: 99, life: 900, x: 0, y: 0 });
    return r;
  }
  function tickWisp(r, time, dt, night, vis) {
    r.t += dt; r.away = Math.max(0, r.away - dt);
    var want = night > 0.32 && r.away <= 0 ? 1 : 0;
    r.a = lerp(r.a, want, 1 - Math.exp(-dt / 900));
    if (r.a < 0.01 && !want) {
      r.spr.setVisible(false); if (r.halo) r.halo.setVisible(false); r.hidden = true;
      r.trail.forEach(function (p) { p.o.setVisible(false); }); moveHit(r, -9999, -9999); return;
    }
    // lazy drift round the ring, visiting each ruin spot in turn
    var seg = 7000, n = r.spots.length, k = Math.floor(r.t / seg) % n, f = smooth(0, 1, (r.t % seg) / seg), A = r.spots[k], B = r.spots[(k + 1) % n];
    var qa = iso(A.gx, A.gy), qb = iso(B.gx, B.gy), ox = Math.sin(r.t / 1300) * 34 + Math.sin(r.t / 530) * 6, oy = Math.cos(r.t / 1700) * 12;
    var x = lerp(qa.x, qb.x, f) + ox, y = lerp(qa.y, qb.y, f) + oy, h = 46 + Math.sin(r.t / 900) * 9 + Math.sin(r.t / 310) * 2;
    r.x = x; r.y = y - h; r.gx = lerp(A.gx, B.gx, f); r.gy = lerp(A.gy, B.gy, f);
    var al = r.a * (0.82 + 0.18 * Math.sin(r.t / 240)), dep = depthAt(r.gx, r.gy) + 20;
    r.spr.setVisible(vis).setPosition(x, y - h).setAlpha(al).setDepth(dep).setFlipX(Math.cos(r.t / 1300) < 0); setFrame(r.spr, ((r.t / 150) | 0) % 3);
    if (r.halo) r.halo.setVisible(vis).setPosition(x, y - h - 8).setAlpha(al * (0.55 + 0.2 * Math.sin(r.t / 400))).setDepth(dep - 1);
    var free = r.trail.filter(function (p) { return p.age >= p.life; })[0];
    if (free && vis && Math.random() < dt / 160) { free.age = 0; free.x = x + rnd(-4, 4); free.y = y - h + 10; free.life = rnd(700, 1200); }
    r.trail.forEach(function (p) {
      if (p.age < p.life) { p.age += dt; var u = p.age / p.life; p.o.setVisible(vis).setPosition(p.x, p.y + u * 22).setAlpha(Math.sin(u * Math.PI) * 0.8 * r.a).setDepth(dep - 2); } else p.o.setVisible(false);
    });
    r.hidden = !vis || r.a < 0.25; r.bx = x; r.by = y - h - 20; moveHit(r, x, y - h);
  }

  // ---------------------------------------------------------------- sighting, focus, input, chat
  function tickSight(dt) {
    if (!active() || interiorOpen()) { S.creatures.forEach(function (r) { r.seen = 0; }); return; }
    var cam = S.scene.cameras && S.scene.cameras.main, wv = cam && cam.worldView;
    S.creatures.forEach(function (r) {
      if (S.sighted[r.id]) return;
      var spr = r.kind === 'seal' && r.state === 'swim' ? r.head : r.spr;
      var ok = !!(wv && wv.width > 0 && !r.hidden && (r.kind !== 'wisp' || r.a > 0.35) && viewFrac(boundsOf(spr), wv) >= SIGHT_FRAC);
      r.seen = ok ? r.seen + dt : 0;
      if (r.seen >= SIGHT_MS) sight(r.id);
    });
  }
  function tickFocus(dt) {
    var f = S.focus, cam = S.scene.cameras && S.scene.cameras.main;
    if (!f || !cam) return;
    var k = 1 - Math.exp(-dt / 260), hw = num(cam.width, 0) / 2, hh = num(cam.height, 0) / 2, a = f.a;
    cam.scrollX = num(cam.scrollX, 0) + (a.x - hw - num(cam.scrollX, 0)) * k;
    cam.scrollY = num(cam.scrollY, 0) + (a.y - a.headH * 0.5 - hh - num(cam.scrollY, 0)) * k;
    if (f.zooming && typeof cam.setZoom === 'function') {
      var z = num(cam.zoom, 1) + (2.6 - num(cam.zoom, 1)) * k;
      if (Math.abs(2.6 - z) < 0.01) { cam.setZoom(2.6); f.zooming = false; } else cam.setZoom(z);
    }
  }
  function infoOf(a) { return { id: a.id, name: a.name, role: a.role, activity: a.activity, x: a.x, y: a.y, gx: a.px, gy: a.py, hidden: a.hidden }; }
  function onClick(a, p) {
    if (isDrag(p) || !active() || interiorOpen()) return;
    say(a, pick(HELLO[a.id]), true);
    focus(a.id);
    if (OPTS && OPTS.onInfo) safe('onInfo', function () { OPTS.onInfo(infoOf(a)); });
    if (GW.Audio && GW.Audio.sfx) safe('sfx', function () { GW.Audio.sfx('click'); });
  }
  function focus(id) {
    if (!S || !S.ready) return null;
    var k = String(id == null ? '' : id).toLowerCase(), a = S.actors.filter(function (o) { return o.id === k || o.name.toLowerCase() === k; })[0];
    if (!a) return null;
    S.selected = a; S.focus = { a: a, zooming: true };
    return infoOf(a);
  }
  function wireInput() {
    var inp = S.scene.input; if (!inp || typeof inp.on !== 'function') return;
    function on(ev, fn) { inp.on(ev, fn); S.handlers.push([ev, fn]); }
    on('pointerdown', function (p) { S.drag = false; S.down = { x: num(p && p.x, 0), y: num(p && p.y, 0) }; });
    on('pointermove', function (p) { if (!p || !p.isDown || S.drag || !S.down) return; if (Math.hypot(p.x - S.down.x, p.y - S.down.y) > DRAG_PX) { S.drag = true; S.focus = null; } });
    on('wheel', function () { if (S.focus) S.focus.zooming = false; });
  }
  function tickChat(dt) {
    S.chatQ = S.chatQ.filter(function (c) { c.at -= dt; if (c.at <= 0) { say(c.who, c.line); return false; } return true; });
    S.actors.forEach(function (a) { a.chatAt = Math.max(0, a.chatAt - dt); });
    if (!active()) return;
    for (var i = 0; i < S.actors.length; i++) for (var j = i + 1; j < S.actors.length; j++) {
      var a = S.actors[i], b = S.actors[j];
      if (a.hidden || b.hidden || a.moved || b.moved || a.chatAt > 0 || b.chatAt > 0 || a.rideBoat || b.rideBoat) continue;
      if (Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) > 3 || Math.random() > dt / 1500) continue;
      var pair = CHAT.filter(function (c) { return (c[0] === a.id && c[1] === b.id) || (c[0] === b.id && c[1] === a.id); })[0];
      if (!pair) continue;
      var first = pair[0] === a.id ? a : b, second = first === a ? b : a;
      first.chatAt = second.chatAt = 45000;
      a.dir = faceTo(b.cx - a.cx, b.cy - a.cy); b.dir = faceTo(a.cx - b.cx, a.cy - b.cy);
      say(first, pair[2][0]); S.chatQ.push({ who: second, line: pair[2][1], at: 2400 });
    }
  }

  // ---------------------------------------------------------------- build / update / API
  // At a time jump (and at the start) everybody takes a first position for the new band; sleepers vanish at once.
  function replan(a) {
    if (a.rideBoat) { a.rideBoat.vis = false; a.rideBoat = null; }
    a.task = null; a.script = null; a.si = 0; a.band = S.timeBand; a.alpha = 1; a.path = []; a.seg = null; showProp(a, null); setHidden(a, false);
    var plans = planFor(a, a.band), s0 = plans && plans[0] && realTask(a, plans[0][0]);
    if (!s0) return;
    if (s0.hold) {
      teleport(a, standCell(a, s0.door)); a.alpha = 0; setHidden(a, true);
      a.task = Object.assign({}, s0, { phase: 'inside', t: 0, inDur: 0 }); a.activity = s0.activity; a.script = plans[0]; a.si = 1; a.scriptBand = a.band;
      return;
    }
    teleport(a, standCell(a, s0.k === 'row' ? ['ferry-landing'] : s0.k === 'in' ? s0.door : s0.s));
  }
  function build() {
    var w = GW.Island && GW.Island.world;
    if (!w || !w.blocked || typeof w.blocked.has !== 'function') return false;
    S.world = w; S.cols = num(w.cols, 26); S.rows = num(w.rows, 20); S.blocked = w.blocked;
    S.center = w.center && typeof w.center.x === 'number' ? w.center : iso(S.cols / 2, S.rows / 2);
    S.main = mainRegion();
    var sc = S.scene;
    safe('villager art', function () { ensureSprites(sc); });
    safe('creature art', function () { ensureCreatureTextures(sc); });
    CHARACTERS.forEach(function (ch, i) {
      var a = safe('actor ' + ch.id, function () { return makeActor(ch, i); }, null);
      if (!a) return;
      S.actors.push(a); S.talkers.push(a);
      replan(a); place(a); setAnim(a, 'idle');
    });
    S.boat = safe('skiff', function () { var spr = sprite('skiff', 0); spr.setVisible(false); return { spr: spr, vis: false, u: 0, d: [1, 1], from: { gx: 0, gy: 0 }, dist: 6 }; }, null);
    S.perches = perchCells();
    for (var i = 0; i < 3; i++) safe('gull', function () { S.gulls.push(makeGull(i)); });
    S.gulls.forEach(function (g, i) { if (i === 2) { g.state = 'fly'; g.hold = rnd(12000, 22000); g.lift = 1; g.x = S.center.x; g.y = S.center.y; g.fx = g.x; g.fy = g.y; g.alt = 70; g.ang = 0; } });
    [safe('crab', makeCrab), safe('seal', makeSeal), safe('wisp', makeWisp)].forEach(function (r) { if (r) S.creatures.push(r); });
    S.talkers = S.talkers.concat(S.gulls, S.creatures);
    wireInput();
    S.ready = true;
    return true;
  }
  function update(time, delta) {
    if (!S) return;
    var dt = clamp(delta || 16, 0, 100); time = time || 0;
    S.now += dt;
    if (typeof S.getTime === 'function') { var tt = safe('getTime', function () { return S.getTime(); }, S.t); if (typeof tt === 'number' && isFinite(tt)) S.t = ((tt % 1) + 1) % 1; }
    var band = bandOf(S.t); S.timeBand = band;
    if (!S.ready) {
      if (!(GW.Island && typeof GW.Island.ready === 'function' && GW.Island.ready())) return;
      if (!safe('build', build, false)) { if (++S.tries === 600) warn('still waiting for GW.Island.world'); return; }
    }
    var vis = active(), night = nightOf(S.t);
    var jumped = S.lastT != null && Math.abs(S.t - S.lastT) > 0.02 && Math.abs(S.t - S.lastT) < 0.98;
    S.lastT = S.t;
    if (jumped) {
      S.quietUntil = S.now + QUIET_MS;
      S.talkers.forEach(function (o) { if (o.bubble) { safe('clr', function () { o.bubble.c.destroy(); }); o.bubble = null; } });
      S.actors.forEach(function (a) { safe('replan', function () { replan(a); }); });
    }
    S.actors.forEach(function (a) {
      if (a.band !== band) {                                  // natural change of band: a short task finishes, sleepers wake, the day replans
        a.band = band;
        if (a.task && a.task.phase === 'act' && a.task.t > 1500) a.task.dur = 0;
      }
      safe('actor', function () {
        stepActor(a, dt);
        if (!a.rideBoat) { place(a); setAnim(a, a.moved ? 'walk' : (a.task && a.task.phase === 'act' ? a.task.anim : 'idle')); }
      });
    });
    safe('boat', function () { tickBoat(time, dt); });
    S.actors.forEach(function (a) { a.bx = a.x; a.by = a.y - a.headH; tickBubble(a, dt); placeBubble(a); });
    safe('chat', function () { tickChat(dt); });
    S.gulls.forEach(function (g) { safe('gull', function () { tickGull(g, time, dt, night, vis); tickBubble(g, dt); placeBubble(g); }); });
    S.creatures.forEach(function (r) {
      safe(r.kind, function () {
        if (r.kind === 'crab') tickCrab(r, time, dt, night, vis); else if (r.kind === 'seal') tickSeal(r, time, dt, night, vis); else tickWisp(r, time, dt, night, vis);
        tickBubble(r, dt); placeBubble(r);
      });
    });
    safe('fx', function () { tickFx(dt); layoutBubbles(); tickSight(dt); tickFocus(dt); });
  }
  function teardown() {
    if (!S) return;
    S.talkers.forEach(function (o) { if (o.bubble) safe('k', function () { o.bubble.c.destroy(); }); });
    var inp = S.scene.input;
    if (inp && typeof inp.off === 'function') S.handlers.forEach(function (h) { safe('off', function () { inp.off(h[0], h[1]); }); });
    S = null;
  }
  function install(scene, opts) {
    opts = opts || {};
    if (S) teardown();
    OPTS = opts;
    S = { scene: scene, opts: opts, getTime: opts.getTime, t: 0.3, now: 0, quietUntil: 0, ready: false, tries: 0, actors: [], talkers: [], creatures: [], gulls: [], fx: [], chatQ: [], handlers: [], sighted: {}, down: null, drag: false, focus: null, selected: null, lastT: null, timeBand: 'morning' };
    if (typeof opts.getTime === 'function') S.t = num(safe('getTime', function () { return opts.getTime(); }, 0.3), 0.3);
    S.timeBand = bandOf(S.t);
    GW.Island = GW.Island || {}; GW.Island.life = life;           // in case island.js replaced GW.Island after this file loaded
    return true;
  }

  var life = {
    install: install,
    update: update,
    list: function () { return S && S.ready ? S.actors.map(infoOf) : []; },
    focus: focus,
    unfocus: function () { if (S) { S.focus = null; S.selected = null; } },
    creatures: function () {
      if (!S || !S.ready) return [];
      return S.creatures.concat(S.gulls).map(function (r) { return { id: r.id, name: r.name, role: r.role, activity: r.act(), x: num(r.x, 0), y: num(r.y, 0), visible: !r.hidden }; });
    },
    inside: function (door) {
      if (!S || !S.ready) return [];
      return S.actors.filter(function (a) {
        var T = a.task;
        return a.hidden && !a.rideBoat && T && T.k === 'in' && T.phase === 'inside' && (!door || T.door === door);
      }).map(function (a) { return a.id; });
    },
    insideTasks: function (door) {                                   // v29: who is indoors behind a door, with their task (hold = asleep for the night)
      if (!S || !S.ready) return [];
      return S.actors.filter(function (a) { var T = a.task; return a.hidden && !a.rideBoat && T && T.k === 'in' && T.phase === 'inside' && (!door || T.door === door); })
        .map(function (a) { return { id: a.id, activity: a.activity, hold: !!a.task.hold }; });
    },
    ferryman: function () { var a = S && S.ready && S.actors[0]; return a ? { away: !!(a.task && a.task.k === 'row' && a.task.phase === 'away'), activity: a.activity } : { away: false, activity: '' }; },
    ensureSprites: ensureSprites,
    paint: paint,
    CHARACTERS: CHARACTERS,
    IDS: IDS,
    sighted: function () { return S ? Object.keys(S.sighted) : []; },
    _test: { bandOf: bandOf, nightOf: nightOf, viewFrac: viewFrac, PLANS: PLANS, state: function () { return S; }, findPath: function (a, b) { return S && S.ready ? findPath(a, b) : null; },
      cellFor: function (names) { return S && S.ready ? standCell({ id: '', hidden: true }, names) : null; } }
  };
  var host = (GW.Island = GW.Island || {});
  host.life = life;
  GW.IslandLife = life;
})();
