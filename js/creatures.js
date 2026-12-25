/* Griffinwood Village - js/creatures.js  (v6)
 * Magical creatures: village critters, lake creatures and visiting flyers. Plain browser script; attaches GW.Creatures.
 * Load after js/world.js and js/harbor.js (uses GW.iso / GW.depth, GW.World.DEFAULT_LAYOUT, GW.Harbor.list if present).
 *
 * All art is original pixel art painted in code at art-pixel resolution (1 AP = 2 world px), shown at scale 2 with NEAREST
 * filtering, lit from the upper left with a dark plum outline, like js/sprites.js. No creature copies a franchise design.
 *
 * API
 *   GW.Creatures.install(scene, { world, getTime, onSight, onInfo })   build textures, start the creature life
 *   GW.Creatures.update(time, delta)                                   call every frame
 *   GW.Creatures.list()        [{ id, name, role, activity, x, y }] of creatures on screen right now
 *   GW.Creatures.summon(id)    force a scheduled creature now (debug / lead testing): 'owl-courier', 'imp', 'island-turtle',
 *                              'lake-serpent', 'griffin', 'phoenix' (phoenix only flies t 0.70-0.78 unless forced)
 *   GW.Creatures.IDS           the 14 Bestiary ids this module reports (v11 adds mother-moss, gargoyle-pebble, moon-stag, dewdrop-foal;
 *                              fluffikins and cellar-mimic are reported by the dungeon interior through the same onSight callback)
 *   v11: summon('mother-moss'|'moon-stag'|'dewdrop-foal') also work. Mother Moss (daytime garden dragon, stays 60-90 s) grows to about 3x,
 *   waves and shrinks back when clicked; Pebble the gargoyle lives on the castle parapet (stone by day, awake from dusk, hops between ledges);
 *   the Moon Stag (night, rare) and Dewdrop the foal (dawn only, shy: trots off from a nearby pointer or a click). Uses opts.world.blocked
 *   (falls back to GW.World.plan()) so nobody walks through beds, trees or buildings. GW.Creatures._test.ledges lists Pebble's perches.
 *   GW.Creatures.owlsAway()    v10: ids of Owlery owls out of the room now ('bramblequill', 'clementine', 'sable', 'pipkin')
 *   GW.Creatures.summonOwl(id, trip)  v10: force a resident flight ('loop' | 'out' | 'home')
 *   GW.Creatures.owlery()      v10: {ledge, window, foot} world px of the Owlery window the owls use (from GW.Buildings.OWLERY)
 * v10: the owl courier departs from and returns to the Owlery window on the corner keep; resident owls fly now and then.
 *   GW.Creatures.paint()       the pixel-art sheets as canvases (for previews; no Phaser needed)
 *   GW.Creatures._test         pure helpers: planDay(day, seed, last), viewFrac(rect, view), SIGHT_MS, SIGHT_FRAC
 * Sighting rule: a creature counts as seen when >= 60% of its bounds is inside the camera view for 1 s (or it is clicked);
 * opts.onSight(id) is called once per page load per id. Nothing counts while an interior room is open.
 */
(function () {
  'use strict';
  var GW = (window.GW = window.GW || {});
  GW.iso = GW.iso || function (gx, gy) { return { x: (gx - gy) * 32, y: (gx + gy) * 16 }; };
  GW.depth = GW.depth || function (gx, gy) { return (gx + gy) * 10; };
  var C = (GW.Creatures = GW.Creatures || {});
  var IDS = ['garden-sprite', 'imp', 'moth-fairies', 'baby-dragon', 'water-sprites', 'island-turtle', 'lake-serpent', 'owl-courier', 'griffin', 'phoenix', 'mother-moss', 'gargoyle-pebble', 'moon-stag', 'dewdrop-foal'];
  var SIGHT_MS = 1000, SIGHT_FRAC = 0.6, WY = 28;                 // water plane is 14 AP below the ground (harbor.js)
  var D_FLY = 860000, D_GLOW = 900150, D_BUBBLE = 950000, D_SHADOW = -440, D_UNDER = -1036;
  var DARK = 0x2b1c30;

  // ---------------------------------------------------------------- helpers
  function warn() { if (window.console) console.warn.apply(console, ['[GW.Creatures]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }
  function BM(n) { return (window.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function hash(a, b) { var n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0); }
  function rng(s) { return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function unpack(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function mix(a, b, t) { var A = unpack(a), B = unpack(b); return (Math.round(A[0] + (B[0] - A[0]) * t) << 16) | (Math.round(A[1] + (B[1] - A[1]) * t) << 8) | Math.round(A[2] + (B[2] - A[2]) * t); }
  function shade(c, k) { var a = unpack(c); return mix((Math.round(a[0] * k) << 16) | (Math.round(a[1] * k) << 8) | Math.round(a[2] * k), 0x3a2452, (1 - k) * 0.45); }
  function light(c, t) { return mix(c, 0xfff6dc, t); }
  function nightOf(t) {                                           // same curve as harbor.js
    t = ((t % 1) + 1) % 1;
    var n = smooth(0.5, 0.9, 0.5 + 0.5 * Math.cos(2 * Math.PI * t));
    var dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - n * 0.7);
    return Math.min(1, n + 0.4 * dusk);
  }

  // ---------------------------------------------------------------- v14: the Moon Stag's key (GW.Key)
  // The one key of Griffinwood: a crescent-moon key the Moon Stag lets fall once per night; it opens the dungeon vault (level 2).
  // Stored in localStorage 'griffinwood-key-v1' as { vaultKey: true, eggsAtGive: n }. It is part of the egg progress: "Reset Easter eggs"
  // takes it back (index.html onResetEggs should call GW.Key.clear(); if that hook is missing, has() notices that the egg list was
  // emptied after the key was given and drops the key by itself). "Reset Bestiary" and the Keeper status never touch it.
  //   GW.Key.has() / give() / clear() / onChange(fn)
  var KEY_LS = 'griffinwood-key-v1', EGG_LS = 'griffinwood-eggs-v1';
  var KeyAPI = (function () {
    var subs = [], hud = null;
    function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* no storage: the key lasts this visit only */ } }
    function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ } }
    var mem = null;                                           // fallback when storage is unavailable
    function eggCount() { try { var a = JSON.parse(lsGet(EGG_LS) || '[]'); return Array.isArray(a) ? a.length : 0; } catch (e) { return 0; } }
    function read() {
      var o = null; try { o = JSON.parse(lsGet(KEY_LS) || 'null'); } catch (e) { o = null; }
      if (!o && mem) o = mem;
      return o && o.vaultKey ? o : null;
    }
    function has() {
      var o = read(); if (!o) return false;
      if (o.eggsAtGive > 0 && eggCount() === 0) { clear(true); return false; }     // eggs were reset (hook missing): the key goes with them
      return true;
    }
    function fire() { subs.forEach(function (fn) { try { fn(has()); } catch (e) { /* ignore */ } }); showHud(); }
    function give() { if (has()) return false; var o = { vaultKey: true, eggsAtGive: eggCount() }; mem = o; lsSet(KEY_LS, JSON.stringify(o)); fire(); return true; }
    function clear(quiet) { mem = null; lsDel(KEY_LS); if (!quiet) fire(); else showHud(); return true; }
    function showHud() {                                       // a small key icon under the HUD while the key is carried (made here, no index.html change)
      try {
        if (typeof document === 'undefined' || !document.body) return;
        var on = !!read();
        if (!hud && on) {
          hud = document.createElement('div'); hud.id = 'gw-keyhud'; hud.title = 'The Moon Stag’s key. It fits a lock deep in the dungeon.';
          hud.style.cssText = 'position:fixed;top:64px;left:10px;z-index:12;width:36px;height:36px;display:flex;align-items:center;justify-content:center;background:rgba(43,33,64,.82);border:2px solid #e8b84a;border-radius:6px;box-shadow:0 2px 0 #140e22;pointer-events:auto;cursor:help';
          var im = document.createElement('img'); im.alt = 'Moon key'; im.style.cssText = 'width:28px;height:28px;image-rendering:pixelated;filter:drop-shadow(0 0 4px #bfe4ff)';
          try { im.src = C.paint().key.c.toDataURL('image/png'); } catch (e) { /* icon optional */ }
          hud.appendChild(im); document.body.appendChild(hud);
        }
        if (hud) hud.style.display = on ? 'flex' : 'none';
      } catch (e) { /* HUD is optional */ }
    }
    function boot() { showHud(); }
    if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0); }
    return { has: has, give: give, clear: function () { return clear(false); }, onChange: function (fn) { if (typeof fn === 'function') subs.push(fn); }, KEY: KEY_LS };
  })();
  GW.Key = KeyAPI;

  // ---------------------------------------------------------------- pixel buffer (same finish pass idea as sprites.js)
  function Pix(w, h) { this.w = w; this.h = h; this.id = 1; this.p = new Array(w * h).fill(null); this.k = new Int16Array(w * h); this.f = new Uint8Array(w * h); }
  Pix.prototype.part = function () { this.id++; return this; };
  Pix.prototype.set = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; this.p[i] = c; this.k[i] = this.id; this.f[i] = 0; };
  Pix.prototype.px = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; if (this.p[i] === null) this.k[i] = this.id; this.p[i] = c; this.f[i] = 1; };
  Pix.prototype.rect = function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c); };
  Pix.prototype.ell = function (cx, cy, rx, ry, c) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.set(x, y, typeof c === 'function' ? c(x, y, dx, dy) : c);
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
      for (i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= Y && b[1] > Y) || (b[1] <= Y && a[1] > Y)) xs.push(a[0] + (Y - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) for (var x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c);
    }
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
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // sheet: n frames side by side, each w x h AP; anchor (ax, ay) in frame pixels
  function sheet(w, h, n, draw, ax, ay, noOutline) {
    var cv = canvas(w * n, h), g = cv.getContext('2d'), img = g.createImageData(w * n, h), d = img.data;
    for (var f = 0; f < n; f++) {
      var b = new Pix(w, h); draw(b, f); b.finish(noOutline);
      for (var i = 0; i < w * h; i++) {
        var c = b.p[i]; if (c === null) continue;
        var o = ((Math.floor(i / w)) * w * n + f * w + (i % w)) * 4; d[o] = (c >> 16) & 255; d[o + 1] = (c >> 8) & 255; d[o + 2] = c & 255; d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return { c: cv, w: w, h: h, n: n, ax: ax == null ? w / 2 : ax, ay: ay == null ? h : ay };
  }

  // ---------------------------------------------------------------- art (all original designs)
  var GREEN = 0x5fae5a, GREEN_D = 0x3c7f47, PINK = 0xf8a8b8, WHITE = 0xfdfaf2, GOLD = 0xf0c24c, ORANGE = 0xf08a3c;
  var CAPS = [0xc58ce0, 0xf2a0b8, 0x8fb8f0, 0xf2d060];
  // garden sprite: a seed-round body under an upside-down bellflower cap, two leaf wings. 0 idle, 1 idle bob, 2 crouch, 3 air
  function drawSprite(cap) {
    return function (b, f) {
      var cr = f === 2 ? 1 : 0, up = f === 3, top = 2 + cr + (f === 1 ? 1 : 0), BODY = 0xb4ec98;
      b.part(); if (up) { b.rect(0, 6, 2, 3, 0x7fd070); b.rect(9, 6, 2, 3, 0x7fd070); } else { b.rect(0, 8 + cr, 2, 3, 0x7fd070); b.rect(9, 8 + cr, 2, 3, 0x7fd070); }
      if (!up) { b.part(); b.px(4, 14, GREEN_D); b.px(6, 14, GREEN_D); }
      b.part(); b.ell(5.5, 10.5 + cr, 3.3 + cr * 0.6, 3.2 - cr * 0.6, BODY);
      if (up) { b.px(2, top + 5, BODY); b.px(8, top + 5, BODY); b.px(1, top + 4, BODY); b.px(9, top + 4, BODY); }
      b.part(); [[4, 6], [3, 7], [3, 7], [2, 8], [1, 9]].forEach(function (s, i) { for (var x = s[0]; x <= s[1]; x++) b.set(x, top + i, cap); });
      [1, 3, 5, 7, 9].forEach(function (x) { b.set(x, top + 5, cap); });
      b.px(5, top - 1, GREEN_D); b.px(4, top + 1, light(cap, 0.5));
      var ey = top + 7; b.px(4, ey, DARK); b.px(6, ey, DARK); b.px(3, ey + 1, PINK); b.px(7, ey + 1, PINK);
      if (f === 1) { b.px(4, ey, BODY); b.px(6, ey, BODY); b.px(4, ey + 0, 0x6a8a5a); b.px(6, ey, 0x6a8a5a); }
    };
  }
  // imp: plum-red, flop ears, acorn-cap hat, leaf-tipped tail. faces right. 0-3 tiptoe, 4-7 carry, 8 crouch+pumpkin, 9 giggle
  function drawImp(b, f) {
    var SK = 0xc0506a, SKD = 0x8a3050, BEL = 0xe8909a, HAT = 0x9a6234, carry = f >= 4 && f <= 8, crouch = f === 8;
    var st = f < 8 ? [0, 1, 0, -1][f & 3] : 0, by = (f < 8 && (f & 1) ? 1 : 0) + (crouch ? 4 : 0);
    b.part(); b.line(6, 16 + by, 2, 14 + by, SKD); b.line(2, 14 + by, 1, 10 + by, SKD); b.line(1, 10 + by, 3, 7 + by, SKD);
    b.rect(2, 5 + by, 3, 2, GREEN); b.px(3, 4 + by, GREEN); b.px(4, 7 + by, GREEN_D);
    b.part(); if (crouch) b.rect(6, 18, 7, 3, SKD); else { b.rect(7 + st, 17 + by, 2, 4 - by, SKD); b.px(8 + st, 20, SKD); }
    if (!crouch) { b.part(); b.rect(10 - st, 17 + by, 2, 4 - by, SK); b.px(12 - st, 20, SK); }
    b.part(); b.ell(9.5, 14 + by, 4, 4.2, SK); b.ell(10.8, 15 + by, 2, 2.6, BEL);
    b.part(); b.poly([[8, 6 + by], [1, 2 + by], [5, 8 + by]], SK); b.px(4, 5 + by, PINK); b.px(5, 6 + by, PINK);
    b.part(); b.ell(11.5, 8 + by, 5, 4.5, SK); b.ell(16, 9 + by, 1.6, 1.4, SK);
    b.part(); b.rect(8, 3 + by, 8, 2, HAT); b.rect(9, 2 + by, 6, 1, HAT); b.px(12, 1 + by, 0x6e4426);
    for (var x = 9; x < 16; x += 2) b.px(x, 3 + by, 0xc8945a);
    if (f === 9) { b.px(12, 8 + by, DARK); b.px(13, 7 + by, DARK); b.px(14, 8 + by, DARK); b.rect(13, 10 + by, 3, 2, DARK); b.px(14, 10 + by, PINK); }
    else { b.px(12, 8 + by, 0xffe04a); b.px(14, 8 + by, 0xffe04a); b.px(12, 9 + by, DARK); b.px(14, 9 + by, DARK); b.px(13, 11 + by, DARK); b.px(14, 11 + by, DARK); b.px(15, 10 + by, DARK); b.px(14, 12 + by, WHITE); }
    b.px(10, 10 + by, PINK);
    if (carry) {
      b.part(); b.ell(14.5, 15 + by, 3.4, 2.9, ORANGE); b.px(14.5, 13 + by, 0xc25e22); b.px(14, 15 + by, 0xc25e22); b.px(14, 16 + by, 0xc25e22);
      b.px(15, 11.6 + by, GREEN_D); b.px(16, 11.4 + by, GREEN);
      b.part(); b.rect(11, 14 + by, 1, 3, SK); b.px(17, 15 + by, SK);
    } else if (f !== 9) { b.part(); b.rect(11 + st, 13 + by, 1, 3, SK); }
  }
  // moth-fairy: cream glowing body, lilac wings. 0 open, 1 half, 2 up
  function drawMoth(b, f) {
    var W1 = [0xd8c8ff, 0xe6dcff, 0xc8b4f6][f];
    if (f === 0) { b.rect(0, 1, 3, 3, W1); b.rect(4, 1, 3, 3, W1); b.px(1, 2, 0xffb0e0); b.px(5, 2, 0xffb0e0); }
    else if (f === 1) { b.rect(1, 0, 2, 3, W1); b.rect(4, 0, 2, 3, W1); }
    else { b.rect(2, 0, 1, 3, W1); b.rect(4, 0, 1, 3, W1); }
    b.part(); b.rect(3, 1, 1, 4, 0xfff4c8); b.px(3, 1, 0xffffff);
  }
  // baby dragon: chubby moss-green, peach belly and back nubs, lilac wings, cream horns. faces left.
  // 0/1 sleep breathing, 2 awake, 3 stretch (wings up, yawn), 4 puff (mouth open),
  // v53: 5 walk (legs changed over), 6 laughing (eyes shut, mouth open). pal: the other baby dragons (Embermarch)
  var YOUNG = { smudge: {}, cinder: { G: 0xe8785a, GD: 0xa8402e, BEL: 0xffe0a8, WING: 0xf4b84a, NUB: 0xffd070 }, tumble: { G: 0x6ab0e0, GD: 0x3a6ea8, BEL: 0xe8f4ff, WING: 0x9ae0d0, NUB: 0xd8f0ff }, pudding: { G: 0xf4dc90, GD: 0xb8904a, BEL: 0xfff6dc, WING: 0xf4a8b8, NUB: 0xd89a60 } };
  function drawDragon(b, f, pal) {
    pal = pal || {}; var laugh = f === 6, step = f === 5 ? 1 : 0; if (f > 4) f = 2;
    var G = pal.G || 0x6cc08a, GD = pal.GD || 0x3f8a5c, BEL = pal.BEL || 0xf6d8a0, WING = pal.WING || 0xb79be0, HORN = 0xf4ecd0, NUB = pal.NUB || 0xf0b870, br = f === 1 ? 1 : 0, sleep = f < 2;
    b.part(); b.rect(13, 26, 21, 2, G); b.poly([[13, 24], [9, 26], [13, 28]], G); b.px(10, 26, NUB);              // tail wraps the front
    if (f === 3) {
      b.part(); b.poly([[24, 15], [17, 2], [22, 3], [26, 1], [29, 13]], WING); b.line(24, 14, 18, 3, 0x8a6ac0, true); b.line(25, 14, 24, 2, 0x8a6ac0, true);
      b.part(); b.poly([[28, 15], [33, 0], [36, 4], [39, 9], [32, 16]], shade(WING, 0.86));
      b.part(); b.ell(26, 20, 11, 6, G);
      b.part(); b.rect(4, 25, 9, 3, G); b.px(3, 27, HORN); b.px(5, 27, HORN);
      b.part(); b.ell(10, 21, 6, 4.5, G); b.ell(5, 22.5, 3.5, 2.6, G); b.rect(2, 23, 5, 1, DARK); b.px(3, 24, PINK); b.px(9, 19, DARK); b.px(10, 19, DARK);
      b.line(13, 18, 16, 15, HORN, true); b.line(11, 17, 12, 14, HORN, true);
      return;
    }
    b.part(); b.ell(24, 21 - br * 0.5, 11, 6.5 + br * 0.5, G);
    for (var x = 16; x <= 32; x += 3) b.px(x, 21 - br - 7 + Math.round(Math.abs(x - 24) / 6), NUB);
    b.part(); b.ell(27, 17 - br, 6, 3.6, WING); b.line(23, 17 - br, 31, 16 - br, 0x8a6ac0, true);
    if (sleep) {
      b.part(); b.ell(8, 27, 2.6, 1.6, G);
      b.part(); b.ell(11, 23, 6.5, 5, G); b.ell(6, 24.5, 3.5, 3, G); b.px(3, 24, GD);
      b.line(8, 22, 10, 22, DARK, true); b.px(12, 24, PINK);
      b.line(14, 19, 17, 16, HORN, true); b.line(12, 19, 13, 16, HORN, true);
    } else {
      b.part(); b.rect(11, 17, 6, 7, G); b.ell(14, 22, 3, 4, BEL);
      b.part(); b.ell(8 + step * 2, 27, 2.6, 1.6, G); b.ell(14 - step * 2, 27, 2.6, 1.6, G); if (step) { b.part(); b.ell(27, 27.5, 3, 1.6, G); }
      b.part(); b.ell(10, 15, 6.5, 5, G); b.ell(5, 16.5, 3.5, 3, G); b.px(2, 16, GD);
      if (laugh) { b.rect(2, 18, 4, 2, DARK); b.px(3, 19, PINK); b.line(7, 14, 8, 13, DARK, true); b.line(9, 13, 10, 14, DARK, true); }
      else if (f === 4) { b.rect(1, 18, 4, 1, DARK); b.line(8, 13, 9, 12, DARK, true); b.line(10, 12, 11, 13, DARK, true); }
      else { b.rect(8, 13, 2, 2, DARK); b.px(8, 13, WHITE); }
      b.px(11, 17, PINK); b.line(13, 11, 16, 8, HORN, true); b.line(11, 11, 12, 8, HORN, true);
    }
  }
  function drawRing(b) {
    for (var y = 0; y < 8; y++) for (var x = 0; x < 12; x++) {
      var dx = (x + 0.5 - 6) / 5.5, dy = (y + 0.5 - 4) / 3.4, r = Math.sqrt(dx * dx + dy * dy);
      if (r <= 1 && r >= 0.58) b.px(x, y, dy > 0.2 ? 0xc8c0d8 : 0xf4eff8);
    }
  }
  function drawZ(b) { [[0, 0], [1, 0], [2, 0], [3, 0], [2, 1], [1, 2], [0, 3], [1, 3], [2, 3], [3, 3]].forEach(function (p) { b.set(p[0] + 1, p[1] + 1, 0xf4f0ff); }); }
  // water sprite: a droplet spirit with a curl on top. 0 squash, 1 stretch, 2 air
  function drawDrop(b, f) {
    var W = 0x7fd0ef, L = 0xd8f6ff;
    if (f === 0) { b.ell(5, 10, 4.4, 2.6, W); b.px(5, 7, W); b.px(6, 6, W); }
    else if (f === 1) { b.ell(5, 8.5, 3, 4, W); b.px(5, 4, W); b.px(5, 3, W); b.px(6, 2, W); b.px(7, 2, W); }
    else { b.ell(5, 7, 3.5, 3.5, W); b.px(5, 3, W); b.px(6, 2, W); b.px(7, 2, W); b.px(1, 5, W); b.px(9, 5, W); }
    var ey = f === 0 ? 10 : f === 1 ? 9 : 7;
    b.px(3, ey - 2, L); b.px(4, ey - 3, L); b.px(4, ey, DARK); b.px(6, ey, DARK); b.px(5, ey + 1, 0x3a88b8);
  }
  // island turtle: a mossy shell-island with a blossom tree, head and flippers; faces left. canvas bottom = waterline.
  function drawTurtle(b, f) {
    var SH = 0x6a8f5a, SHD = 0x4b6e45, RIM = 0xd8c89a, x, y;
    b.part(); if (f === 0) b.ell(20, 47, 5, 2, 0x7fa69a); else if (f === 1) b.ell(18, 49, 5, 1.6, 0x7fa69a);
    b.part(); b.ell(9, 44, 6, 5, 0x8ab0a0); b.rect(12, 45, 6, 5, 0x8ab0a0);
    b.px(6, 42, DARK); b.px(7, 42, DARK); b.px(6, 41, WHITE); b.line(3, 46, 6, 46, 0x4a6a60, true); b.px(10, 45, 0x6a9080); b.px(12, 42, 0x6a9080);
    b.part();
    for (x = 12; x <= 82; x++) {
      var top = 50 - Math.round(13 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 47) / 35.5, 2))));
      for (y = top; y < 50; y++) {
        var c = y > 46 ? RIM : ((x - 47 + 120) % 12 === 0 || y === 44) ? SHD : SH;
        if (y - top < 2) c = (x + y) % 3 ? 0x6fbf5a : 0x8fd078;
        b.set(x, y, c);
      }
    }
    b.part(); b.ell(50, 37, 17, 4.5, GREEN); b.ell(37, 36, 4, 3, 0xa9a39a); b.px(36, 34, 0xd0cac0);
    [[44, 35], [58, 36], [62, 35], [47, 37]].forEach(function (p, i) { b.px(p[0], p[1], [0xffe27a, WHITE, 0xb694ee, PINK][i]); });
    b.part(); b.rect(52, 20, 3, 15, 0x7a5436); b.px(51, 33, 0x7a5436); b.px(55, 33, 0x7a5436);
    [[53, 17, 10, 6], [47, 13, 6.5, 5.5], [59, 12, 6.5, 5.5], [53, 8, 7, 5]].forEach(function (q, i) {
      b.part(); b.ell(q[0], q[1], q[2], q[3], function (X, Y, dx, dy) { var h = (X * 13 + Y * 7 + i * 5) % 11; return (dx + dy < -0.7) ? 0xffd4e2 : (dx + dy > 0.8) ? 0xd27aa2 : h === 0 ? 0xffe6ee : h === 5 ? 0xe08cb0 : 0xf2a6c0; });
    });
    b.part(); b.rect(44, 31, 1, 5, 0x5a4030); b.px(44, 30, 0xffe9a8); b.px(43, 30, 0x3a3350); b.px(45, 30, 0x3a3350);
    for (x = 10; x <= 83; x += 2) if (b.p[49 * b.w + x] !== null) b.px(x, 49, (x / 2) % 2 ? WHITE : 0xcdeef8);
  }
  // lake serpent: mossy teal, cream throat, peach-gold frill, big gentle eye. faces left. bottom of canvas = waterline.
  var SER = 0x3f9a8c, SER_B = 0xe8dcb0, FRILL = 0xf0b870;
  function drawHead(b, f) {
    var oy = [17, 11, 5, 0, 0][f], y;
    b.part();
    for (y = 9; y < 26; y++) { var cx = 9 + Math.round(2 * Math.sin((26 - y) / 16 * 1.6)); for (var x = cx - 3; x <= cx + 3; x++) b.set(x, y + oy, (x === cx - 3 || x === cx - 2) ? SER_B : SER); if (y % 2) b.set(cx + 4, y + oy, FRILL); }
    b.part(); b.ell(7, 6 + oy, 5.5, 4, SER); b.ell(3, 7.5 + oy, 3, 2.4, SER);
    b.set(11, 1 + oy, FRILL); b.set(12, 2 + oy, FRILL); b.set(12, 3 + oy, FRILL); b.set(13, 4 + oy, FRILL); b.set(10, 2 + oy, FRILL);
    if (f === 4) b.line(5, 5 + oy, 7, 5 + oy, DARK, true); else { b.px(5, 4 + oy, DARK); b.px(6, 4 + oy, DARK); b.px(5, 5 + oy, DARK); b.px(6, 5 + oy, DARK); b.px(5, 4 + oy, WHITE); }
    b.px(1, 7 + oy, 0x2a6a60); b.line(2, 9 + oy, 1, 11 + oy, FRILL, true); b.px(9, 7 + oy, 0x5fbaa8);
  }
  function drawCoil(b, f) {
    var oy = [8, 5, 2, 0][f];
    for (var x = 1; x <= 20; x++) {
      var t = (x - 10.5) / 9.5, top = 11 - Math.round(9 * Math.sqrt(Math.max(0, 1 - t * t))) + oy;
      for (var y = top; y < top + 4; y++) b.set(x, y, y === top + 3 ? shade(SER, 0.85) : SER);
      if (x % 3 === 0 && Math.abs(t) < 0.8) b.set(x, top - 1, FRILL);
      if (x % 4 === 1) b.px(x, top + 1, 0x5fbaa8);
    }
  }
  function drawSplash(b, f) {
    var pts = [[[7, 9], [8, 8], [6, 10], [9, 10], [5, 9]], [[3, 6], [5, 3], [8, 2], [11, 4], [13, 7], [7, 5]], [[2, 9], [4, 7], [12, 8], [14, 10], [8, 9]]][f];
    pts.forEach(function (p, i) { b.px(p[0], p[1], i % 2 ? 0x9fd8f0 : WHITE); b.px(p[0], p[1] + 1, 0x9fd8f0); });
  }
  // owl courier: tawny with ear tufts, cream face, teal satchel, sealed letter. fly faces right: 0 up, 1 mid, 2 down
  // v10: the same owl body drawn in other palettes for the Owlery's residents (all original): Clementine (snowy, grey
  // flecks), Sable (sleek near-black, amber eyes) and Pipkin (a tiny grey-brown scops owl, drawn smaller at runtime).
  var OW = 0xa8683a, OWD = 0x6e4426, FACE = 0xf2dcb4, TEAL = 0x3d7d7c;
  var OWLPAL = {
    courier: { body: OW, dark: OWD, face: FACE, belly: 0xe8c890, eye: GOLD, eyeHi: 0xfff0a0, bag: TEAL, letter: true },
    snowy: { body: 0xf1eee6, dark: 0xb4b0bc, face: 0xfdfaf2, belly: 0xffffff, eye: GOLD, fleck: 0x8e8a9a },
    sable: { body: 0x3c3548, dark: 0x231d2c, face: 0x5e5470, belly: 0x5a5068, eye: 0xf0a040 },
    scops: { body: 0x9a8b78, dark: 0x66584a, face: 0xd6c6a6, belly: 0xc4b498, eye: 0xf2d040, fleck: 0x5a4c40 }
  };
  function makeOwlFly(P) {
    return function (b, f) {
      b.part(); b.poly([[8, 10], [2, 13], [8, 13]], P.dark);
      if (f === 0) { b.part(); b.poly([[14, 7], [13, 0], [18, 4]], shade(P.body, 0.8)); }
      b.part(); b.ell(13, 10, 5.5, 4.5, P.body); b.px(12, 11, P.belly); b.px(14, 12, P.belly);
      if (P.fleck) { b.px(11, 9, P.fleck); b.px(15, 11, P.fleck); }
      b.part(); b.ell(18, 6, 4.2, 3.6, P.body); b.set(15, 2, P.dark); b.set(15, 1, P.dark); b.set(21, 2, P.dark); b.set(21, 1, P.dark);
      b.part(); b.ell(19, 6.5, 2.8, 2, P.face); b.px(17, 6, P.eye); b.px(20, 6, P.eye); b.px(18, 6, DARK); b.px(21, 6, DARK); b.px(19, 7, ORANGE); b.px(19, 8, 0xc25e22);
      if (P.bag) b.line(16, 8, 12, 12, P.bag, true);
      if (P.letter) { b.part(); b.rect(13, 14, 5, 3, 0xfaf2dc); b.px(15, 15, 0xd9483f); b.px(13, 13, ORANGE); b.px(16, 13, ORANGE); }
      else { b.part(); b.px(13, 14, ORANGE); b.px(14, 14, ORANGE); b.px(16, 14, ORANGE); }
      b.part();
      var W = [[[11, 8], [4, 0], [8, 0], [15, 6]], [[10, 8], [0, 7], [3, 4], [14, 6]], [[10, 9], [3, 16], [7, 17], [14, 10]]][f];
      b.poly(W, P.body); b.line(W[0][0], W[0][1], W[1][0], W[1][1], P.dark, true);
      if (P.fleck) b.px((W[1][0] + W[2][0]) >> 1, (W[1][1] + W[2][1]) >> 1, P.fleck);
    };
  }
  function makeOwlPerch(P) {
    return function (b, f) {
      b.part(); b.ell(7, 12, 5, 5.5, P.body); b.px(6, 13, P.belly); b.px(8, 14, P.belly); b.px(7, 11, P.belly);
      if (P.fleck) { b.px(4, 12, P.fleck); b.px(9, 15, P.fleck); b.px(10, 11, P.fleck); b.px(5, 15, P.fleck); }
      if (P.bag) { b.part(); b.rect(9, 11, 3, 3, P.bag); b.px(10, 12, GOLD); b.line(4, 7, 9, 11, P.bag, true); }
      b.part(); b.ell(7, 5, 4.8, 4, P.body); b.set(3, 0, P.dark); b.set(3, 1, P.dark); b.set(11, 0, P.dark); b.set(11, 1, P.dark);
      b.part(); b.ell(7, 5.5, 3.6, 2.4, P.face);
      if (f === 1) { b.line(4, 5, 5, 5, DARK, true); b.line(9, 5, 10, 5, DARK, true); b.px(7, 7, 0xc25e22); b.px(7, 8, DARK); }
      else { b.rect(4, 4, 2, 2, P.eye); b.rect(9, 4, 2, 2, P.eye); b.px(5, 5, DARK); b.px(9, 5, DARK); b.px(4, 4, P.eyeHi || light(P.eye, 0.5)); b.px(9, 4, P.eyeHi || light(P.eye, 0.5)); b.px(7, 6, ORANGE); b.px(7, 7, 0xc25e22); }
      b.line(4, 3, 6, 4, P.dark, true); b.line(10, 3, 8, 4, P.dark, true);
      b.part(); b.px(5, 17, ORANGE); b.px(6, 17, ORANGE); b.px(8, 17, ORANGE); b.px(9, 17, ORANGE);
    };
  }
  var drawOwlFly = makeOwlFly(OWLPAL.courier), drawOwlPerch = makeOwlPerch(OWLPAL.courier);
  function drawLetter(b) { b.rect(0, 0, 7, 5, 0xfaf2dc); b.line(0, 0, 3, 2, 0xd8ccac, true); b.line(6, 0, 3, 2, 0xd8ccac, true); b.px(3, 2, 0xd9483f); b.px(3, 3, 0xa83a30); }
  // griffin: cream eagle head, gold beak, tawny lion body, cream wings with slate-blue primaries. fly faces right.
  var TAW = 0xd8a050, CRM = 0xf4ecd8, BEAK = 0xf0b840, WBASE = 0xe6d6b0, WTIP = 0x4a62a0;
  function wing(b, root, pts, base, tip) {
    var far = 0; pts.forEach(function (p) { far = Math.max(far, Math.hypot(p[0] - root[0], p[1] - root[1])); });
    b.poly(pts, function (x, y) { var k = Math.hypot(x - root[0], y - root[1]) / far; return k > 0.62 ? (((x + y) & 1) && k < 0.7 ? base : tip) : base; });
  }
  // v51: every griffin is Old Thane's own drawing in other colours (the Aerie, the statue, the castle tower and Emberdown all use these)
  var GRIFF = {
    thane: { taw: TAW, crm: CRM, base: WBASE, tip: WTIP },
    maud: { taw: 0xa898bc, crm: 0xf6f0fa, base: 0xd4c8e0, tip: 0x7a3a72, extra: function (b, x, y, d) { b.line(x - 2, y - 5, x + 4, y - 4, 0xe8b838, true); b.px(x + 5, y - 4, 0x3a3040); b.px(x - 3, y - 5, 0xf08a8a); } },                  // a pencil behind the ear
    aurelia: { taw: 0xd0ccc4, crm: 0xffffff, base: 0xf4eee0, tip: 0xd0a030, extra: function (b, x, y, d) { b.rect(x + d * 1 - 1, y - 2, 1, 3, 0x7a5a1c); b.rect(x + d * 1 + 2, y - 2, 1, 3, 0x7a5a1c); b.line(x + d - 1, y - 3, x + d + 2, y - 3, 0x7a5a1c, true); b.line(x + d - 1, y + 1, x + d + 2, y + 1, 0x7a5a1c, true); } },   // spectacles
    crumpet: { taw: 0xb87444, crm: 0xf8e4c4, base: 0xe4c49a, tip: 0xa03a2a, extra: function (b, x, y) { b.rect(x - 2, y - 6, 6, 3, 0xffffff); b.ell(x + 1, y - 7, 4, 2.4, 0xffffff); } },                                                         // a cook's hat
    brisk: { taw: 0xc0a860, crm: 0xf4f0d8, base: 0xdcd8a8, tip: 0x3a7a4a, extra: function (b, x, y) { b.rect(x - 5, y - 4, 12, 1, 0xd8b050); b.rect(x - 2, y - 7, 6, 3, 0xe8c868); b.rect(x - 2, y - 5, 6, 1, 0x3a7a4a); } },                     // a straw hat
    small: { taw: 0xf0bc68, crm: 0xffffff, base: 0xfaf0d0, tip: 0x5a9ae0, extra: function (b, x, y) { b.px(x + 1, y - 5, 0xffffff); b.px(x + 2, y - 6, 0xffffff); b.px(x, y - 6, 0xffffff); } },                                                  // a tuft that will not lie down
    linnet: { taw: 0xcc9488, crm: 0xfceee4, base: 0xecd0c4, tip: 0xb04868 },
    barley: { taw: 0xdcc078, crm: 0xf8f0dc, base: 0xe8dcb4, tip: 0x6a4a2a }
  };
  function drawGriffinFly(b, f, G) {
    G = G || GRIFF.thane;
    var fr = [0, 1, 2, 1][f];
    if (fr === 0) { b.part(); wing(b, [30, 15], [[27, 15], [31, 2], [37, 4], [33, 16]], shade(G.base, 0.82), shade(G.tip, 0.85)); }
    b.part(); b.line(13, 19, 6, 17, G.taw); b.line(6, 17, 2, 14, G.taw); b.ell(2, 13, 2, 2, 0x8a5a2a);
    b.part(); b.ell(15, 24, 3, 3, G.taw); b.part(); b.ell(24, 20, 11, 5.5, G.taw); b.px(18, 22, 0xb8803a); b.px(22, 23, 0xb8803a);
    b.part(); b.ell(33, 18, 5, 5, G.crm); b.rect(36, 23, 3, 2, BEAK); b.px(39, 24, BEAK);
    b.part(); b.ell(39, 13, 5, 4.5, G.crm); b.px(35, 10, 0xd8ccb0); b.px(34, 11, 0xd8ccb0);
    b.part(); b.poly([[43, 11], [48, 13.5], [43, 16]], BEAK); b.px(47, 14, 0x8a5f22); b.px(40, 12, DARK); b.px(41, 12, DARK); b.px(40, 11, 0xffffff);
    if (G.extra) { b.part(); G.extra(b, 39, 13, 1); }
    b.part();
    if (fr === 0) wing(b, [24, 16], [[20, 17], [14, 1], [22, 0], [31, 15]], G.base, G.tip);
    else if (fr === 1) wing(b, [24, 16], [[20, 17], [3, 11], [6, 7], [31, 14]], G.base, G.tip);
    else wing(b, [24, 17], [[20, 18], [12, 33], [20, 33], [31, 19]], G.base, G.tip);
  }
  // perched, facing left: 0 sit, 1 preen, 2 ruffle (wing half open)
  function drawGriffinPerch(b, f, G) {
    G = G || GRIFF.thane;
    b.part(); b.line(29, 32, 34, 26, G.taw); b.line(34, 26, 33, 20, G.taw); b.ell(33, 19, 2, 2, 0x8a5a2a);
    b.part(); b.ell(22, 27, 8, 7, G.taw);
    b.part(); b.rect(10, 26, 3, 9, G.taw); b.rect(14, 27, 3, 8, shade(G.taw, 0.9)); b.rect(9, 34, 4, 1, BEAK); b.rect(14, 34, 4, 1, BEAK);
    b.part(); b.ell(13, 21, 6, 7, G.crm);
    b.part(); if (f === 2) wing(b, [18, 16], [[17, 15], [26, 1], [34, 8], [30, 26], [19, 26]], G.base, G.tip);
    else wing(b, [18, 16], [[17, 14], [32, 18], [31, 29], [18, 26]], G.base, G.tip);
    b.part(); var hx = f === 1 ? 15 : 10, hy = f === 1 ? 15 : 11;
    b.ell(hx, hy, 5, 4.5, G.crm); b.px(hx + 4, hy - 3, 0xd8ccb0); b.px(hx + 5, hy - 2, 0xd8ccb0);
    b.part(); b.poly([[hx - 4, hy - 1], [hx - 8.5, hy + 1.5], [hx - 4, hy + 3]], BEAK); b.px(hx - 8, hy + 2, 0x8a5f22);
    if (f === 1) b.line(hx - 2, hy - 1, hx - 1, hy - 1, DARK, true); else { b.px(hx - 1, hy - 1, DARK); b.px(hx - 2, hy - 1, DARK); b.px(hx - 1, hy - 2, 0xffffff); }
    if (G.extra) { b.part(); G.extra(b, hx, hy, -1); }
  }
  // sunset phoenix: slender, plum-rose-gold, gold crest plumes, two ribbon tail streamers. faces right.
  function drawPhoenix(b, f) {
    var fr = [0, 1, 2, 1][f], ROSE = 0xf07a7a, PEA = 0xffb08a, GLD = 0xffd870, VIO = 0x9a6ad0;
    b.part(); for (var i = 0; i <= 20; i++) {
      var k = i / 20, c = k < 0.5 ? mix(GLD, 0xb070e0, k * 2) : 0xb070e0;
      b.set(18 - i * 0.9, 12 - k * 3 + Math.sin(k * 6 + f) * 1.2, c); b.set(18 - i * 0.85, 13 + k * 3 + Math.sin(k * 6 + f + 2) * 1.2, c);
    }
    b.px(0, 9, GLD); b.px(1, 16, GLD);
    if (fr === 0) { b.part(); b.poly([[25, 9], [29, 1], [32, 2], [29, 10]], VIO); }
    b.part(); b.ell(24, 11, 8, 3.2, ROSE); b.part(); b.ell(33, 9, 3.4, 2.8, PEA);
    b.px(37, 9, GLD); b.px(38, 10, 0xc89a3a); b.px(34, 8, DARK); b.px(34, 7, 0xffffff);
    b.line(32, 7, 28, 3, GLD, true); b.line(33, 7, 30, 2, GLD, true); b.px(28, 3, 0xfff0a0); b.px(30, 2, 0xfff0a0);
    b.part(); var W = [[[20, 10], [21, 0], [26, 0], [28, 9]], [[20, 10], [7, 4], [11, 2], [29, 9]], [[20, 12], [17, 21], [23, 21], [29, 12]]][fr];
    b.poly(W, function (x, y) { var k = Math.hypot(x - 24, y - 10) / 12; return k > 0.72 ? GLD : k > 0.38 ? PEA : ROSE; });
  }
  function drawEmber(b) { b.px(1, 1, 0xfff0a0); b.px(2, 1, 0xffd060); b.px(1, 2, 0xffd060); b.px(2, 2, 0xff9a4a); b.px(0, 1, 0xff9a4a); b.px(1, 0, 0xffb060); }

  // ================================================================ v11 creatures (all original designs)
  // Mother Moss: an upright moss-green dragon grandmother: little cream horns with a moss tuft, round gold spectacles, a lilac knitted
  // shawl, a rust skirt with a cream apron and a flower basket on one arm. Faces right. 34x44 AP, feet at the bottom.
  // 0 idle, 1 blink, 2-5 walk, 6/7 wave (happy), 8/9 tend flowers (crouch, trowel)
  var MOSS = 0x6fae55, MOSSD = 0x4a8446, MOSSL = 0xa3d36f, SHAWL = 0xb28be0, SHAWLD = 0x8161bd, SHAWLL = 0xd7bdf4, SKIRT = 0x9c6246, SKIRTD = 0x734330,
    APRON = 0xf3ead0, WIRE = 0xf0c24c, BASK = 0xc99a5a, BASKD = 0x8d6334, HORN = 0xf4ecd0;
  function drawMoss(b, f) {
    var walk = f >= 2 && f <= 5, wi = f - 2, step = walk ? [3, 0, -3, 0][wi] : 0, lift = walk ? [0, 1, 0, 1][wi] : 0, sway = walk ? [1, 0, -1, 0][wi] : 0;
    var wave = f === 6 || f === 7, tend = f === 8 || f === 9, bo = (f === 1 || (walk && (wi & 1))) ? 1 : 0, ch = tend ? 8 : 0, oy = bo + ch, hx = tend ? (f === 9 ? 4 : 2) : 0, hy = f === 9 ? 3 : 0, x, y, i;
    // tail with a leaf tip, behind everything
    b.part(); for (i = 0; i <= 8; i++) { var tx = 12 - i * 1.1, ty = 32 + ch * 0.5 + Math.sin(i * 0.5) * 1.5 + i * 0.55 + (walk ? Math.sin(wi * 1.6 + i * 0.7) : 0); b.ell(tx, ty, 2.2 - i * 0.15, 2 - i * 0.12, i % 2 ? MOSSD : MOSS); }
    b.part(); b.poly([[1, 34 + ch * 0.5], [4, 31 + ch * 0.5], [4, 35 + ch * 0.5]], 0x8fd35a); b.px(3, 34 + ch * 0.5, MOSSD);
    // far arm: hangs behind, or waves high
    b.part();
    if (wave) {
      var hxw = f === 6 ? 7 : 10, hyw = f === 6 ? 7 : 5;
      b.line(13, 19 + oy, 10, 14, MOSSD); b.line(10, 14, hxw, hyw + 3, MOSSD); b.line(14, 20 + oy, 11, 15, MOSSD); b.line(11, 15, hxw + 1, hyw + 3, MOSSD);
      b.part(); b.ell(hxw + 0.5, hyw + 2, 2, 2, MOSS); b.px(hxw - 2, hyw, MOSSL); b.px(hxw, hyw - 1, MOSSL); b.px(hxw + 2, hyw, MOSSL);
    } else if (tend) { b.line(13, 20 + oy, 12, 27 + oy, MOSSD); b.line(14, 20 + oy, 13, 27 + oy, MOSSD); b.px(12, 28 + oy, MOSS); }
    else { b.line(13, 20 + oy, 11, 26 + oy, MOSSD); b.line(14, 20 + oy, 12, 26 + oy, MOSSD); b.px(11, 27 + oy, MOSS); }
    // feet and skirt
    b.part(); b.rect(11 - step, 38 - lift, 4, 2, MOSSD); b.px(15 - step, 39 - lift, MOSSD); b.px(10 - step, 39 - lift, HORN);
    b.part(); b.rect(19 + step, 38 - (lift ? 0 : 0), 4, 2, MOSS); b.px(23 + step, 39, MOSS); b.px(23 + step, 38, HORN); b.px(22 + step, 40, HORN);
    b.part(); b.poly([[12, 23 + ch], [22, 23 + ch], [26 + sway, 38], [8 + sway, 38]], function (X, Y) { return (X + Y) % 5 === 0 && Y > 29 ? SKIRTD : (Y >= 37 ? 0xc68a62 : SKIRT); });
    for (y = 30 + ch; y < 37; y += 3) b.px(10 + (y - 30) / 3 + sway * 0.3, y, SKIRTD);
    b.part(); b.poly([[15, 25 + ch], [21, 25 + ch], [23 + sway, 37], [13 + sway, 37]], APRON); b.rect(16 + sway * 0.6, 31 + ch * 0.4, 4, 3, shade(APRON, 0.88)); b.px(17 + sway * 0.6, 30 + ch * 0.4, 0xe58aa0);
    // torso, shawl, bib
    b.part(); b.ell(17, 21 + oy, 4.4, 6.5, MOSS); b.ell(19.5, 22 + oy, 1.8, 5, BELLY_M);
    b.part(); b.poly([[13, 16 + oy], [21, 16 + oy], [24, 20 + oy], [22, 25 + oy], [18, 27 + oy], [13, 25 + oy], [11, 20 + oy]], function (X, Y) { return ((X + Y * 2) % 4 === 0) ? SHAWLL : (Y > 26 + oy ? SHAWLD : SHAWL); });
    for (x = 12; x <= 23; x += 2) b.px(x, 25 + oy - Math.abs(x - 17.5) * 0.45 + 1, SHAWLD);
    // neck and head
    b.part(); b.rect(16, 13 + oy, 4, 4, MOSS);
    var hX = hx, hY = oy + hy - (ch ? 1 : 0);
    b.part(); b.poly([[15 + hX, 9 + hY], [10 + hX, 8 + hY], [13 + hX, 12 + hY]], MOSSD); b.px(11 + hX, 9 + hY, MOSSL);
    b.part(); b.ell(19 + hX, 9 + hY, 5.2, 4.6, MOSS);
    b.part(); b.ell(24.4 + hX, 11 + hY, 3.4, 2.5, MOSSL);
    b.px(26.5 + hX, 10 + hY, DARK); b.px(26.5 + hX, 11 + hY, MOSSD);
    b.px(22 + hX, 12 + hY, PINK); b.px(21 + hX, 12 + hY, PINK);
    var happy = wave || f === 9;
    if (happy) { b.rect(23 + hX, 13 + hY, 4, 2, DARK); b.px(24 + hX, 14 + hY, 0xe58a8a); b.px(25 + hX, 14 + hY, 0xe58a8a); b.px(22 + hX, 12.5 + hY, DARK); }
    else { b.line(23 + hX, 13 + hY, 26 + hX, 13 + hY, DARK, true); b.px(22 + hX, 12 + hY, DARK); }
    b.part(); b.line(16 + hX, 6 + hY, 13 + hX, 3 + hY, HORN); b.line(13 + hX, 3 + hY, 12 + hX, 1 + hY, HORN); b.line(17 + hX, 5 + hY, 16 + hX, 2 + hY, HORN);
    b.part(); [[18, 4], [19, 3], [20, 4], [19, 2], [21, 3], [17, 3]].forEach(function (p, k) { b.px(p[0] + hX, p[1] + hY, k % 2 ? 0x8fd35a : 0x5fae5a); }); b.px(20 + hX, 1 + hY, 0xf6a0c0); b.px(19 + hX, 1 + hY, 0xfff0a0);
    // eye, brow and spectacles (a gold ring perched on the snout)
    var ex = 22 + hX, ey = 8 + hY;
    for (x = -1; x <= 1; x++) for (y = -1; y <= 1; y++) b.px(ex + x, ey + y, 0xdff6fa);
    if (f === 1 || f === 7) { b.line(ex - 1, ey + 1, ex + 1, ey + 1, DARK, true); b.px(ex - 1, ey, DARK); b.px(ex + 1, ey, DARK); }
    else { b.px(ex, ey, DARK); b.px(ex, ey + 1, DARK); b.px(ex + 1, ey, DARK); b.px(ex + 1, ey + 1, DARK); b.px(ex, ey, 0xffffff); }
    b.line(ex - 2, ey - 3, ex + 1, ey - 3, MOSSD, true);
    [[-1, -2], [0, -2], [1, -2], [2, -1], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1], [-2, 0], [-2, -1]].forEach(function (p) { b.px(ex + p[0], ey + p[1], WIRE); });
    b.line(ex - 2, ey, ex - 5, ey - 1, WIRE, true); 
    // near arm with the flower basket
    b.part();
    if (tend) { b.line(21, 20 + oy, 26, 26 + oy, MOSS); b.line(22, 20 + oy, 27, 26 + oy, MOSS); b.ell(28, 28 + oy, 1.6, 1.6, MOSS); b.line(29, 28 + oy, 31, 33 + oy, 0xa8a8b8, true); b.px(31, 34 + oy, 0xd8d8e8); }
    else { b.line(21, 20 + oy, 24, 25 + oy, MOSS); b.line(22, 20 + oy, 25, 25 + oy, MOSS); b.ell(25, 27 + oy, 1.6, 1.6, MOSS); }
    var by = tend ? 34 : 28 + oy, bx = tend ? 24 : 24;
    b.part(); b.poly([[bx, by], [bx + 9, by], [bx + 8, by + 5], [bx + 1, by + 5]], function (X, Y) { return ((X + Y) & 1) ? BASK : BASKD; });
    b.line(bx, by, bx + 9, by, BASKD, true);
    if (!tend) { for (i = 0; i < 6; i++) b.px(bx + 1.5 + i, by - 3 - Math.sin(i / 5 * Math.PI) * 2.6, BASKD); b.px(bx, by - 1, BASKD); b.px(bx + 9, by - 1, BASKD); }
    b.part(); [[1, -1, 0xf6a0c0], [3, -2, 0xfff0a0], [5, -1, 0xffffff], [7, -2, 0xc890f0], [4, -1, 0xf6a0c0], [6, -1, 0xfff0a0], [2, -2, 0xffffff]].forEach(function (p) { b.px(bx + p[0], by + p[1], p[2]); b.px(bx + p[0], by + p[1] - 1, p[2] === 0xffffff ? 0xfff0a0 : p[2]); });
    b.px(bx + 4, by - 3, 0x5fae5a); b.px(bx + 2, by - 3, 0x5fae5a); b.px(bx + 6, by - 3, 0x5fae5a);
    if (!tend) { b.line(bx + 8, by - 1, bx + 10, by - 4, 0x8d6334, true); b.px(bx + 10, by - 5, 0xd8d8e8); b.px(bx + 11, by - 5, 0xd8d8e8); }
  }
  var BELLY_M = 0xe6e0a4;

  // Pebble: a squat, round-eyed gargoyle with bat-wing ears. Frame 0 is cold grey stone; the rest are the lilac-grey living Pebble.
  // 0 stone, 1 awake, 2 blink, 3 stretch (wings wide, yawn), 4/5 wave, 6 air wings up, 7 air wings down, 8 crouch. faces right. 30x28 AP.
  function drawPebble(b, f) {
    var stone = f === 0, ST = stone ? 0x9d9aa8 : 0xa89cc0, STD = stone ? 0x6d6a7e : 0x7a6a98, STL = stone ? 0xc9c6d4 : 0xd8cce8, WG = stone ? 0x84818f : 0x8f7fae;
    var air = f === 6 || f === 7, cr = f === 8 ? 3 : 0, str = f === 3, wv = f === 4 || f === 5, blink = f === 2 || str, ox = 6, i;
    // tail
    b.part(); for (i = 0; i < 8; i++) b.ell(ox + 2 - i * 0.9 + Math.sin(i * 0.9) * 0.4, 24 + cr - Math.sin(i * 0.55) * 4 + (i > 5 ? -i * 0.2 : 0), 1.4, 1.4, ST);
    b.poly([[ox - 6, 17 + cr], [ox - 4, 20 + cr], [ox - 8, 21 + cr]], STD);
    // wings
    b.part();
    if (str) b.poly([[ox + 5, 15], [ox - 4, 2], [ox + 1, 6], [ox - 1, 1], [ox + 5, 6], [ox + 6, 0], [ox + 9, 11]], WG);
    else if (f === 6) b.poly([[ox + 6, 16], [ox - 2, 3], [ox + 2, 6], [ox + 1, 1], [ox + 6, 6], [ox + 8, 2], [ox + 10, 12]], WG);
    else if (f === 7) b.poly([[ox + 6, 15], [ox - 5, 20], [ox - 2, 17], [ox - 6, 14], [ox, 13], [ox - 3, 9], [ox + 8, 12]], WG);
    else b.poly([[ox + 4, 11], [ox - 2, 6], [ox - 1, 12], [ox - 3, 17], [ox + 1, 20 + cr], [ox + 6, 18 + cr]], WG);
    if (!str && !air) { b.line(ox + 3, 11, ox - 1, 7, STD, true); b.line(ox + 3, 13, ox - 2, 14, STD, true); b.line(ox + 4, 15, ox - 1, 18, STD, true); }
    if (str || f === 6) { b.line(ox + 5, 14, ox - 3, 3, STD, true); b.line(ox + 5, 13, ox + 1, 2, STD, true); b.line(ox + 6, 13, ox + 7, 3, STD, true); }
    b.part();
    // far legs and body
    b.rect(ox + 10, 21 + cr, 3, 5 - cr, STD); b.rect(ox + 9, 26, 5, 2, STD);
    b.part(); b.ell(ox + 5, 18 + cr, 6.5, 6.5 - cr * 0.4, ST); b.ell(ox + 7.5, 19 + cr, 3.4, 4.6 - cr * 0.3, STL);
    b.part(); b.ell(ox + 1.5, 23 + cr * 0.4, 4.2, 3.6, ST); b.rect(ox - 2, 26, 6, 2, STD); b.px(ox - 2, 27, STL); b.px(ox, 27, STL);
    // head with ears and horn nubs
    var hy = cr * 0.6 + (f === 1 ? 0 : 0);
    b.part(); b.poly([[ox + 5, 6 + hy], [ox + 3, -1 + hy], [ox + 9, 4 + hy]], ST); b.poly([[ox + 10, 4 + hy], [ox + 13, -1 + hy], [ox + 14, 6 + hy]], ST);
    b.px(ox + 4, 2 + hy, STL); b.px(ox + 12, 1 + hy, STL);
    b.part(); b.ell(ox + 9, 9 + hy, 5.4, 4.8, ST); b.ell(ox + 13.5, 11 + hy, 2.8, 2.2, STL);
    b.px(ox + 15, 10 + hy, DARK); b.px(ox + 15, 11 + hy, STD);
    b.px(ox + 8, 4 + hy, STD); b.px(ox + 10, 4 + hy, STD);
    if (stone) { b.line(ox + 8, 8 + hy, ox + 10, 8 + hy, STD, true); b.line(ox + 12, 8 + hy, ox + 13, 8 + hy, STD, true); b.px(ox + 6, 7 + hy, 0x6a8f5a); b.px(ox + 7, 7 + hy, 0x6a8f5a); b.px(ox + 5, 12, 0x6a8f5a); b.line(ox + 12, 13 + hy, ox + 15, 13 + hy, STD, true); }
    else {
      if (blink) { b.line(ox + 7, 8 + hy, ox + 9, 8 + hy, DARK, true); b.line(ox + 11, 8 + hy, ox + 13, 8 + hy, DARK, true); }
      else { b.rect(ox + 7, 7 + hy, 3, 3, 0xffc24a); b.rect(ox + 11, 7 + hy, 3, 3, 0xffc24a); b.px(ox + 8, 8 + hy, DARK); b.px(ox + 12, 8 + hy, DARK); b.px(ox + 7, 7 + hy, 0xfff6c8); b.px(ox + 11, 7 + hy, 0xfff6c8); }
      b.px(ox + 7, 11 + hy, 0xf2a0b8); b.px(ox + 6, 11 + hy, 0xf2a0b8);
      if (str) { b.rect(ox + 12, 12 + hy, 4, 2, DARK); b.px(ox + 13, 13 + hy, 0xe88a9a); } else { b.line(ox + 12, 13 + hy, ox + 15, 13 + hy, DARK, true); b.px(ox + 13, 14 + hy, 0xffffff); b.px(ox + 15, 14 + hy, 0xffffff); }
    }
    // arms and claws
    b.part();
    if (wv) { var up = f === 4 ? 0 : 2, hx2 = ox + 17 + (f === 4 ? 0 : 1); b.line(ox + 10, 16, hx2 - 1, 9 + up, ST); b.line(ox + 10, 17, hx2, 10 + up, ST); b.ell(hx2, 8 + up, 1.6, 1.6, STL); b.px(hx2 - 1, 6 + up, STL); b.px(hx2 + 1, 6 + up, STL); b.px(hx2 + 2, 8 + up, STL); }
    else if (str || f === 6) { b.line(ox + 10, 16, ox + 14, 8, ST); b.line(ox + 11, 17, ox + 15, 9, ST); b.px(ox + 16, 7, STL); b.px(ox + 14, 7, STL); b.px(ox + 15, 6, STL); }
    else { b.rect(ox + 11, 17 + cr, 3, 6 - cr, ST); b.rect(ox + 10, 23, 5, 2, STL); b.px(ox + 15, 24, STL); }
    if (!stone) b.px(ox + 12, 17 + cr, 0xd8cce8);
    b.part(); b.rect(ox + 8, 26, 5, 2, ST); b.px(ox + 13, 27, STL); b.px(ox + 9, 27, STL); b.px(ox + 11, 27, STL);
  }

  // Moon Stag: tall pale stag with silver star-spots, a crescent on its brow and glowing antlers (the glow is drawn in code).
  // 0 stand, 1 head low (nosing the grass), 2 alert, 3-6 walk. faces right. 44x48 AP. TIPS lists the antler tips (frame px).
  var STAG = 0xe4e2f4, STAGD = 0xaeaacc, STAGL = 0xffffff, ANT = 0xcdf0ff, ANTD = 0x82c4ec, HOOFC = 0x65608a, MANE = 0x9ab4ec;
  function stagHead(f) { return f === 1 ? { x: 36, y: 38 } : f === 2 ? { x: 33, y: 15 } : { x: 33, y: 18 }; }
  function drawStag(b, f) {
    var walk = f >= 3, wi = f - 3, H = stagHead(f), i, step = walk ? [3, 0, -3, 0][wi] : 0, lift = walk ? [0, 2, 0, 2][wi] : 0, bob = walk && (wi & 1) ? 1 : 0, GY = 55;
    function leg(x, top, dx, up, c) { for (var y = top; y < GY - up; y++) { var k = (y - top) / (GY - top), xx = x + Math.round(dx * k); b.set(xx, y, c); if (y < GY - 8) b.set(xx + 1, y, c); } b.rect(x + Math.round(dx), GY - up - 1, 2, 2, HOOFC); }
    b.part(); leg(12 + step * 0.6, 38, -step * 0.5, lift && (wi === 1) ? 2 : 0, STAGD); leg(27 - step * 0.6, 38, step * 0.5, lift && (wi === 3) ? 2 : 0, STAGD);
    b.part(); b.ell(5, 31 + bob, 2.8, 3.4, STAGL); b.px(4, 33 + bob, STAGD);
    b.part(); b.ell(18, 33 + bob, 11.5, 5.6, STAG); b.ell(19, 36 + bob, 8, 2.4, 0xf2f0fa);
    [[11, 31], [15, 29], [19, 32], [23, 30], [13, 35], [21, 35]].forEach(function (p) { b.px(p[0], p[1] + bob, 0xc4d4ff); b.px(p[0] + 1, p[1] + bob, STAGL); b.px(p[0], p[1] + 1 + bob, 0xdde6ff); });
    b.part(); leg(9 - step * 0.6, 38, step * 0.5, lift && (wi === 3) ? 2 : 0, STAG); leg(24 + step * 0.6, 38, -step * 0.5, lift && (wi === 1) ? 2 : 0, STAG);
    b.part(); b.poly([[22, 32 + bob], [28, 29 + bob], [H.x + 2, H.y + 4], [H.x - 4, H.y + 6]], STAG);
    b.part(); for (i = 0; i < 7; i++) b.ell(24 + (H.x - 29) * i / 7, 30 + bob + (H.y - 24) * i / 7 + (i === 0 ? 0 : 0), 1.7, 2.3, i % 2 ? MANE : 0xb6c8f4);
    b.part(); b.ell(H.x + 1, H.y + 2, 4.6, 3.4, STAG);
    b.part(); b.ell(H.x + 6, H.y + 4, 3.6, 2.3, 0xf2f0fa); b.px(H.x + 9, H.y + 3, 0x3a3350); b.px(H.x + 9, H.y + 4, 0x3a3350);
    b.px(H.x + 3, H.y + 1, 0x2b2140); b.px(H.x + 3, H.y + 2, 0x2b2140); b.px(H.x + 3, H.y + 1, 0xffffff);
    b.px(H.x + 1, H.y - 1, 0xa8d8ff); b.px(H.x, H.y, 0xa8d8ff); b.px(H.x + 1, H.y, 0xd0eaff);
    b.part(); b.poly([[H.x - 2, H.y], [H.x - 8, H.y - 3 - (f === 2 ? 2 : 0)], [H.x - 1, H.y + 2]], STAGD); b.px(H.x - 5, H.y - 2, 0xf2a0b8);
    function ant(x0, y0, c, tall, thick) {
      b.part();
      var beam = [[0, 0], [-1, -4], [-2, -8], [-2, -12], [-1, -16]], k, sc = tall;
      for (k = 0; k < 4; k++) { b.line(x0 + beam[k][0], y0 + beam[k][1] * sc, x0 + beam[k + 1][0], y0 + beam[k + 1][1] * sc, c); if (thick && k < 2) b.line(x0 + 1 + beam[k][0], y0 + beam[k][1] * sc, x0 + 1 + beam[k + 1][0], y0 + beam[k + 1][1] * sc, c); }
      b.line(x0 - 1, y0 - 4 * sc, x0 + 3, y0 - 7 * sc, c); b.line(x0 - 2, y0 - 8 * sc, x0 + 3, y0 - 12 * sc, c); b.line(x0 - 2, y0 - 12 * sc, x0 - 7, y0 - 14 * sc, c);
      [[x0 + 3, y0 - 7 * sc], [x0 + 3, y0 - 12 * sc], [x0 - 7, y0 - 14 * sc], [x0 - 1, y0 - 16 * sc]].forEach(function (p) { b.px(p[0], p[1], STAGL); });
    }
    ant(H.x - 2, H.y - 1, ANTD, 0.9, false); ant(H.x + 1, H.y - 1, ANT, 1, true);
  }
  function stagTips(f) { var H = stagHead(f); return [[H.x + 4, H.y - 8], [H.x + 4, H.y - 13], [H.x - 6, H.y - 15], [H.x, H.y - 17], [H.x + 1, H.y - 7], [H.x - 8, H.y - 12]]; }

  // Dewdrop: a tiny unicorn foal: cream coat, dew-blue and rose mane, a small pearl-gold spiral horn, too-long legs, big shy eyes.
  // 0 stand, 1 blink, 2-5 trot, 6 head down (sniffing a flower), 7 startled (head high, ears back). faces right. 26x26 AP.
  var FOAL = 0xfdf6ee, FOALD = 0xddd0e6, DEW = 0x9fd8f0, ROSE = 0xf6b8d8, LILAC = 0xd8c4f4;
  function drawFoal(b, f) {
    var tr = f >= 2 && f <= 5, wi = f - 2, st = tr ? [3, 0, -3, 0][wi] : 0, up = tr ? [0, 2, 0, 2][wi] : 0, bob = tr && (wi & 1) ? 1 : 0, down = f === 6, startle = f === 7, i;
    var hx = down ? 20 : startle ? 17 : 19, hy = down ? 14 : startle ? 3 : 6;
    function leg(x, top, dx, lf, c) { for (var y = top; y < 22 - lf; y++) { b.set(x + Math.round(dx * (y - top) / (22 - top)), y, c); } b.set(x + Math.round(dx), 22 - lf, 0xd8b8d8); b.set(x + Math.round(dx) + 1, 22 - lf, 0xd8b8d8); }
    b.part(); leg(8 + st * 0.5, 14, -st * 0.4, st > 0 && up ? 2 : 0, FOALD); leg(15 - st * 0.5, 14, st * 0.4, st < 0 && up ? 2 : 0, FOALD);
    b.part(); for (i = 0; i < 8; i++) b.ell(5 - i * 0.5, 12 + bob + i * 0.9, 1.6, 1.6, i % 3 === 0 ? ROSE : i % 3 === 1 ? DEW : LILAC);
    b.part(); b.ell(11.5, 13 + bob, 6.8, 3.8, FOAL); b.ell(12.5, 15.5 + bob, 4.5, 1.5, 0xfff9f4);
    b.part(); leg(6 - st * 0.5, 14, st * 0.4, st < 0 && up ? 2 : 0, FOAL); leg(13 + st * 0.5, 14, -st * 0.4, st > 0 && up ? 2 : 0, FOAL);
    b.part(); b.poly([[14, 11 + bob], [18, 10 + bob], [hx + 1, hy + 5], [hx - 3, hy + 6]], FOAL);
    b.part(); for (i = 0; i < 5; i++) b.ell(15.5 + (hx - 17) * i / 5, 10 + bob + (hy - 6) * i / 5 + i * 0.8, 1.7, 1.9, i % 2 ? DEW : ROSE);
    b.part(); b.ell(hx + 1, hy + 3, 4.4, 3.8, FOAL); b.part(); b.ell(hx + 5, hy + 5, 2.8, 2, 0xfff9f4); b.px(hx + 7, hy + 4.5, 0xe8a0b8);
    b.px(hx + 2, hy + 2, DARK); b.px(hx + 2, hy + 3, DARK); b.px(hx + 3, hy + 2, DARK); b.px(hx + 2, hy + 2, 0xffffff);
    if (f === 1) { b.line(hx + 1, hy + 3, hx + 3, hy + 3, DARK, true); }
    b.px(hx + 1, hy + 5, 0xf6a8b8);
    b.part(); b.poly([[hx - 2, hy + 1], [hx - 5, hy - (startle ? -1 : 2)], [hx, hy]], FOALD); b.px(hx - 4, hy - (startle ? -1 : 1), 0xf2a0b8);
    b.part(); b.poly([[hx + 1, hy], [hx + 3, hy - 6], [hx + 4, hy]], 0xfff0b0); b.px(hx + 2, hy - 3, 0xffffff); b.px(hx + 3, hy - 2, 0xe8c860); b.px(hx + 3, hy - 5, 0xffffff);
    b.px(hx - 2, hy + 1, DEW); b.px(hx - 1, hy - 1, ROSE);
  }
  // v14: the Moon Stag's key: a crescent-moon bow, a gold shaft, two teeth. 14 x 14, anchored at its tip.
  function drawKey(b) {
    var GL = 0xf2c44e, SIL = 0xd8ecff;
    b.part(); b.ell(4.5, 4.5, 4, 4, GL); b.ell(6.3, 3.3, 3, 3, null);
    b.part(); b.px(2, 3, SIL); b.px(1, 4, SIL); b.px(1, 5, SIL);
    b.part(); b.line(6, 6, 12, 12, GL); b.line(7, 6, 12, 11, GL);
    b.part(); b.px(10, 13, GL); b.px(12, 13, GL); b.px(13, 10, GL); b.px(13, 12, GL);
  }
  function drawDewSpark(b) { b.px(2, 0, 0xffffff); b.px(2, 1, 0xcdeef8); b.px(1, 2, 0xcdeef8); b.px(2, 2, 0xffffff); b.px(3, 2, 0xcdeef8); b.px(2, 3, 0xcdeef8); }

  function gSheet(id, fly) { return fly ? sheet(50, 34, 4, function (b, f) { drawGriffinFly(b, f, GRIFF[id]); }, 25, 17) : sheet(36, 36, 3, function (b, f) { drawGriffinPerch(b, f, GRIFF[id]); }, 20, 35); }
  // v51: one frame of one griffin, for the Aerie and the rooms: { c, ax, ay } at half size (the fly pose faces right, the perched one left)
  var GONE = {};
  C.griffin = function (id, pose, f) { var k = id + pose; if (!GONE[k]) GONE[k] = gSheet(id, pose === 'fly'); var A = GONE[k], c = canvas(A.w, A.h); c.getContext('2d').drawImage(A.c, -(f % A.n) * A.w, 0); return { c: c, ax: A.ax, ay: A.ay }; };
  C.griffinNow = function () { return S && S.griffin && !S.griffin.dead ? S.griffin.who : null; };       // who is over the village, or on the statue
  C.smudgeHead = function () { return (GW.SmudgeDay && GW.SmudgeDay.offRoof() ? GW.SmudgeDay.head() : smudgeHead()); };
  // v53: single frames for the map of Embermarch, the rooms, the cutscenes and the village green: { c, ax, ay } at half size
  var ONES = {};
  function oneOf(k, make, f) { var A = ONES[k] || (ONES[k] = make()), id = k + (f % A.n); if (ONES[id]) return ONES[id]; var c = canvas(A.w, A.h); c.getContext('2d').drawImage(A.c, -(f % A.n) * A.w, 0); return (ONES[id] = { c: c, ax: A.ax, ay: A.ay }); }
  C.dragonling = function (id, f) { return oneOf('d-' + id + '-', function () { return sheet(40, 30, 7, function (b, i) { drawDragon(b, i, YOUNG[id]); }, 20, 29); }, f); };
  C.mossFrame = function (f) { return oneOf('moss-', function () { return paint().moss; }, f); };
  C._sheet = sheet; C.mossHome = function () { if (S && S.moss && !S.moss.dead) { kill(S.moss); S.moss = null; } };
  C.griffinHome = function () { if (S && S.griffin && !S.griffin.dead) kill(S.griffin); };
  var ART = null;
  function paint() {
    if (ART) return ART;
    ART = {
      ring: sheet(12, 8, 1, drawRing, 6, 4, true), z: sheet(6, 6, 1, drawZ, 3, 3),
      imp: sheet(18, 22, 10, drawImp, 9, 21), moth: sheet(7, 6, 3, drawMoth, 3.5, 3, true),
      dragon: sheet(40, 30, 7, function (b, f) { drawDragon(b, f); }, 20, 29), drop: sheet(10, 13, 3, drawDrop, 5, 12),
      turtle: sheet(92, 50, 3, drawTurtle, 47, 50), head: sheet(16, 26, 5, drawHead, 8, 26), coil: sheet(22, 11, 4, drawCoil, 11, 11),
      splash: sheet(16, 12, 3, drawSplash, 8, 11, true), owlFly: sheet(26, 18, 3, drawOwlFly, 13, 9), owlPerch: sheet(14, 18, 2, drawOwlPerch, 7, 17),
      owlFlyW: sheet(26, 18, 3, makeOwlFly(OWLPAL.snowy), 13, 9), owlPerchW: sheet(14, 18, 2, makeOwlPerch(OWLPAL.snowy), 7, 17),
      owlFlyB: sheet(26, 18, 3, makeOwlFly(OWLPAL.sable), 13, 9), owlPerchB: sheet(14, 18, 2, makeOwlPerch(OWLPAL.sable), 7, 17),
      owlFlyP: sheet(26, 18, 3, makeOwlFly(OWLPAL.scops), 13, 9), owlPerchP: sheet(14, 18, 2, makeOwlPerch(OWLPAL.scops), 7, 17),
      letter: sheet(7, 5, 1, drawLetter, 3.5, 5), grifFly: sheet(50, 34, 4, drawGriffinFly, 25, 17), grifPerch: sheet(36, 36, 3, drawGriffinPerch, 20, 35),
      grifFlyMaud: gSheet('maud', 1), grifPerchMaud: gSheet('maud'), grifFlyAurelia: gSheet('aurelia', 1), grifPerchAurelia: gSheet('aurelia'), grifFlyCrumpet: gSheet('crumpet', 1), grifPerchCrumpet: gSheet('crumpet'), grifFlyBrisk: gSheet('brisk', 1), grifPerchBrisk: gSheet('brisk'),
      phoenix: sheet(40, 22, 4, drawPhoenix, 24, 11), ember: sheet(4, 4, 1, drawEmber, 2, 2, true),
      moss: sheet(36, 44, 10, drawMoss, 17, 41), pebble: sheet(30, 28, 9, drawPebble, 13, 27), stag: sheet(44, 58, 7, drawStag, 22, 56),
      foal: sheet(26, 26, 8, drawFoal, 12, 24), dewspark: sheet(5, 5, 1, drawDewSpark, 2.5, 2.5, true), key: sheet(14, 14, 1, drawKey, 7, 13)
    };
    CAPS.forEach(function (c, i) { ART['sprite' + i] = sheet(11, 15, 4, drawSprite(c), 5.5, 15); });
    return ART;
  }

  // ---------------------------------------------------------------- schedule (pure)
  // last: {id: day it last appeared}; a rare creature that missed the previous day always comes (pity).
  function planDay(day, seed, last) {
    last = last || {};
    var r = rng(hash(day + 7, seed | 0)), ev = [];
    function slot(id, a, b) { ev.push({ id: id, t: a + (b - a) * r(), done: false }); }
    function rare(id, p, a, b, pity) {
      var roll = r(), miss = day - (last[id] == null ? -1 : last[id]), pd = pity === true ? 2 : pity;
      if (roll < p || (pd && miss >= pd)) { slot(id, a, b); last[id] = day; } else r();
    }
    slot('owl-courier', 0.16, 0.3); slot('owl-courier', 0.42, 0.6); slot('owl-courier', 0.8, 0.95);
    slot('imp', 0.3, 0.4); slot('imp', 0.52, 0.64); slot('imp', 0.86, 0.96);
    rare('island-turtle', 0.75, 0.26, 0.58, true);
    rare('lake-serpent', 0.65, 0.22, 0.45, true); rare('lake-serpent', 0.5, 0.6, 0.9, false);
    rare('griffin', GW.AerieHome && GW.AerieHome.done() ? 1 : 0.6, 0.3, 0.6, true);
    rare('phoenix', 0.6, 0.7, 0.715, true);
    // v11: Mother Moss (daytime, about one or two visits), Dewdrop (dawn only), the Moon Stag (night, rare; never missing three nights running)
    var mm = 0; [[0.26, 0.4, 0.6], [0.48, 0.6, 0.55], [0.64, 0.7, 0.3]].forEach(function (w) { if (r() < w[2]) { slot('mother-moss', w[0], w[1]); mm++; } });
    if (!mm) slot('mother-moss', 0.34, 0.5);
    rare('dewdrop-foal', 0.55, 0.215, 0.26, true);
    rare('moon-stag', 0.4, 0.82, 0.95, 3);
    ev.sort(function (a, b) { return a.t - b.t; });
    return ev;
  }
  function viewFrac(r, v) {
    if (!r || !v || r.w <= 0 || r.h <= 0) return 0;
    var w = Math.min(r.x + r.w, v.x + v.width) - Math.max(r.x, v.x), h = Math.min(r.y + r.h, v.y + v.height) - Math.max(r.y, v.y);
    return w <= 0 || h <= 0 ? 0 : (w * h) / (r.w * r.h);
  }

  // ---------------------------------------------------------------- runtime
  var S = null;
  var KIND = { 'garden-sprite': 'Garden sprite', imp: 'Pumpkin imp', 'moth-fairies': 'Moth-fairy swarm', 'baby-dragon': 'Baby moss dragon',
    'water-sprites': 'Water sprites', 'island-turtle': 'Island turtle', 'lake-serpent': 'Lake serpent', 'owl-courier': 'Owl courier', griffin: 'Wild griffin', phoenix: 'Sunset phoenix', 'mother-moss': 'Garden dragon', 'gargoyle-pebble': 'Castle gargoyle', 'moon-stag': 'Moon stag', 'dewdrop-foal': 'Unicorn foal',
    'owlery-owl': 'Owlery owl' };
  var SPRITE_NAMES = ['Pip', 'Thimble', 'Bellwort', 'Dewdrop', 'Clove', 'Tansy', 'Sorrel', 'Mallow', 'Burdock', 'Primrose'];
  var POS = {
    statue: { gx: 20, gy: 28.3, perch: [8, -80] },               // griffin perch: world px from the statue foot
    roof: { gx: 36.2, gy: 18.7, z: 136 },                      // dragon nap spot on the cottage roof, by the chimney
    doors: [{ gx: 3.45, gy: 6.0, name: 'the potion shop' }, { gx: 33.6, gy: 21.0, name: 'Tallow Cottage' }],
    pumpkins: { gx: 13.25, gy: 5.95 }, impFrom: { gx: 14.45, gy: 4.5 },
    hides: [{ gx: 7.15, gy: 12.15, bush: [8, 13] }],
    lamps: [0, 1, 2, 3, 6, 7],
    turtleGy: 31.4,
    serpentSites: [{ gx: 41.2, gy: 19.5, axis: 'gy', span: 6 }, { gx: 6, gy: 31.0, axis: 'gx', span: 9 }, { gx: 25, gy: 31.0, axis: 'gx', span: 8 }],
    dropRoutes: [{ a: [39.7, 18], b: [40.4, 27] }, { a: [24, 29.9], b: [35, 30.3] }, { a: [3, 30.0], b: [15.5, 30.2] }],
    owlery: { ledge: { x: 2, y: -246 }, perch: { x: 24, y: -274 }, window: { x: 1, y: -286 }, foot: { x: 1, y: 16 } }   // v10 fallback = GW.Buildings.OWLERY
  };

  // v14: the island turtle used to swim in a straight line through the south pier. It now keeps TURTLE_PAD cells clear of the pier deck
  // and the berth (the boat hull and its oars), easing out into the open water before the pier and back to its lane after it.
  // The pier deck is gx 32.0-36.2, gy 27.4-32.5 (harbor.js DK2.box); a berthed boat sits at gy 33.15 (+/- 0.5, oars to 33.9).
  var TURTLE_AVOID = { x0: 31.0, x1: 37.2, y0: 27.0, y1: 33.9 }, TURTLE_PAD = 2.0, TURTLE_RAMP = 5;
  function turtleGy(gx) {
    var base = POS.turtleGy, A = TURTLE_AVOID, low = A.y1 + TURTLE_PAD;
    var a1 = A.x0 - TURTLE_PAD - 0.4, a0 = a1 - TURTLE_RAMP, b0 = A.x1 + TURTLE_PAD + 0.4, b1 = b0 + TURTLE_RAMP;
    if (gx <= a0 || gx >= b1) return base;
    if (gx < a1) return lerp(base, low, smooth(a0, a1, gx));
    if (gx <= b0) return low;
    return lerp(low, base, smooth(b0, b1, gx));
  }
  // v16: the turtle now steers around boats instead of just slowing: a smooth lateral offset away from any boat within TURTLE_CLEAR cells
  // of its lane (looking TURTLE_LOOK cells ahead/behind in gx). Never north into the pier box: inside the pier's gx span it can only go south.
  var TURTLE_CLEAR = 2.6, TURTLE_LOOK = 5, TURTLE_OFF_N = -1.8, TURTLE_OFF_S = 3.2;
  function turtleSteer(gx, laneGy) {
    var L = GW.Harbor && GW.Harbor.list ? safe('boats', function () { return GW.Harbor.list(); }) || [] : [], A = TURTLE_AVOID, off = 0;
    var pier = laneGy > POS.turtleGy + 0.01 || (gx > A.x0 - 1.0 && gx < A.x1 + 1.0);   // anywhere on the pier detour (ramps included): south only
    L.forEach(function (b) {
      if (b.gx == null || b.gy == null || Math.abs(b.gx - gx) > TURTLE_LOOK || Math.abs(b.gy - laneGy) >= TURTLE_CLEAR) return;
      var south = b.gy + TURTLE_CLEAR - laneGy, north = b.gy - TURTLE_CLEAR - laneGy;
      var o = (pier || b.gy < laneGy) ? south : north;
      if (Math.abs(o) > Math.abs(off)) off = o;
    });
    return Math.max(TURTLE_OFF_N, Math.min(TURTLE_OFF_S, off));
  }
  turtleSteer.clamp = function (gx, gy) {                     // on the pier detour (ramps included) the turtle is never allowed north of its detour lane
    var A = TURTLE_AVOID, lane = turtleGy(gx); if (lane > POS.turtleGy + 0.01 || (gx > A.x0 - 1.0 && gx < A.x1 + 1.0)) return Math.max(gy, lane, (gx > A.x0 - 1.0 && gx < A.x1 + 1.0) ? A.y1 + TURTLE_PAD : 0);
    return gy;
  };
  function at(gx, gy, z) { var p = GW.iso(gx, gy); return { x: p.x, y: p.y - (z || 0) }; }
  function tex(key) { return 'cr-' + key; }
  function makeTextures(scene) {
    var A = paint();
    Object.keys(A).forEach(function (k) {
      var key = tex(k), a = A[k];
      if (scene.textures.exists(key)) return;
      var T = scene.textures.addCanvas(key, a.c);
      safe('filter', function () { T.setFilter(Phaser.Textures.FilterMode.NEAREST); });
      for (var f = 0; f < a.n; f++) T.add(String(f), 0, f * a.w, 0, a.w, a.h);
    });
    function radial(key, size, stops) {
      if (scene.textures.exists(key)) return;
      var c = canvas(size, size), g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); g.fillStyle = gr; g.fillRect(0, 0, size, size);
      scene.textures.addCanvas(key, c);
    }
    radial('cr-glow', 64, [[0, 'rgba(255,236,190,0.95)'], [0.35, 'rgba(255,200,140,0.4)'], [1, 'rgba(255,170,100,0)']]);
    radial('cr-glow-g', 64, [[0, 'rgba(220,255,190,0.9)'], [0.35, 'rgba(160,240,150,0.35)'], [1, 'rgba(120,220,120,0)']]);
    radial('cr-glow-b', 64, [[0, 'rgba(210,245,255,0.9)'], [0.35, 'rgba(140,210,255,0.35)'], [1, 'rgba(100,180,255,0)']]);
    radial('cr-shadow', 64, [[0, 'rgba(30,20,45,0.55)'], [0.6, 'rgba(30,20,45,0.3)'], [1, 'rgba(30,20,45,0)']]);
    if (!scene.textures.exists('cr-ripple')) {
      var c = canvas(18, 7), g = c.getContext('2d');
      for (var a = 0; a < 64; a++) { var t = a / 64 * Math.PI * 2; if (Math.sin(t) < -0.2 && (a & 1)) continue; g.fillStyle = Math.sin(t) > 0.3 ? 'rgba(255,255,255,0.85)' : 'rgba(205,238,248,0.5)'; g.fillRect(Math.floor(9 + Math.cos(t) * 8), Math.floor(3.2 + Math.sin(t) * 2.6), 1, 1); }
      scene.textures.addCanvas('cr-ripple', c);
    }
  }
  function img(key, frame, x, y, depth) {
    var a = paint()[key], im = S.scene.add.image(x, y, tex(key), String(frame || 0)).setOrigin(a.ax / a.w, a.ay / a.h).setScale(2).setDepth(depth || 0);
    im.crKey = key; im.crFrame = frame || 0; return im;
  }
  function frame(im, key, f) {
    if (!im) return;
    if (im.crKey !== key) { var a = paint()[key]; im.setTexture(tex(key), String(f)); im.setFrame(String(f)); im.setOrigin(a.ax / a.w, a.ay / a.h); im.crKey = key; im.crFrame = f; }
    else if (im.crFrame !== f) { im.setFrame(String(f)); im.crFrame = f; }
  }
  function glow(key, size, depth) { return S.scene.add.image(0, 0, key).setBlendMode(BM('ADD')).setDisplaySize(size, size).setDepth(depth || D_GLOW).setAlpha(0); }
  function boxOf(im) {                                             // world rect of an image (scale 2 art)
    var a = paint()[im.crKey]; if (!a) return null;
    var w = a.w * 2, h = a.h * 2; return { x: im.x - a.ax * 2, y: im.y - a.ay * 2, w: w, h: h };
  }
  function union(rs) { rs = rs.filter(Boolean); if (!rs.length) return null; var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; rs.forEach(function (r) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); }); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; }

  // creature record
  function Rec(id, name, o) {
    var r = { id: id, name: name, role: KIND[id], act: '', parts: [], seen: 0, dead: false, vis: 1, hidden: false, t: 0, st: '' };
    for (var k in o) r[k] = o[k];
    S.live.push(r); return r;
  }
  function own(r, o) { r.parts.push(o); return o; }
  function kill(r) {
    if (r.dead) return; r.dead = true;
    safe('kill', function () { r.parts.forEach(function (p) { if (p && p.destroy) p.destroy(); }); if (r.bubble) r.bubble.destroy(); });
    var i = S.live.indexOf(r); if (i >= 0) S.live.splice(i, 1);
  }
  function clickable(r, o, pad) {
    safe('interactive', function () {
      var a = o.crKey && paint()[o.crKey], done = false;
      if (a && window.Phaser && Phaser.Geom && Phaser.Geom.Rectangle) {
        try { o.setInteractive(new Phaser.Geom.Rectangle(-pad, -pad, a.w + pad * 2, a.h + pad * 2), Phaser.Geom.Rectangle.Contains); if (o.input) o.input.cursor = 'pointer'; done = true; } catch (e) { done = false; }
      }
      if (!done) o.setInteractive({ useHandCursor: true });
      o.on('pointerup', function (p) { if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || S.scene.wasDragged) return; click(r); });
    });
    return o;
  }
  function hitRect(r, w, h, depth) {
    var o = own(r, S.scene.add.rectangle(0, 0, w, h, 0xffffff, 0).setDepth(depth));
    safe('hit', function () { o.setInteractive({ useHandCursor: true }); o.on('pointerup', function (p) { if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || S.scene.wasDragged) return; click(r); }); });
    return o;
  }
  function sight(id) {
    if (S.sighted[id] || IDS.indexOf(id) < 0) return;            // v10: Owlery residents are not Bestiary entries
    S.sighted[id] = true;
    if (S.opts.onSight) safe('onSight', function () { S.opts.onSight(id); });
  }
  function activity(r) { return typeof r.act === 'function' ? r.act() : r.act; }
  function click(r) {
    if (r.dead) return;
    sight(r.id);
    if (r.onClick) safe('onClick', function () { r.onClick(); });
    var d = { id: r.id, creature: r.id, kind: 'creature', name: r.name, role: r.role, activity: activity(r) };
    if (S.opts.onInfo) safe('onInfo', function () { S.opts.onInfo(d); });
    if (GW.Audio && GW.Audio.sfx) safe('sfx', function () { GW.Audio.sfx('click'); });
    if (r.noBubble) return;
    safe('bubble', function () {
      if (r.bubble) r.bubble.destroy();
      r.bubble = S.scene.add.text(0, 0, r.name, { fontFamily: 'Georgia, "Times New Roman", serif', fontSize: '13px', color: '#3b2a1a', backgroundColor: '#f3e6c4', padding: { x: 6, y: 3 } }).setOrigin(0.5, 1).setDepth(D_BUBBLE);
      r.bubbleT = 3400;
    });
  }

  // ---------------------------------------------------------------- village critters
  function layout() { return (GW.World && GW.World.DEFAULT_LAYOUT) || {}; }
  function bedCells() {
    var out = [];
    (layout().beds || []).forEach(function (b) { for (var i = 0; i < (b.n || 1); i++) out.push(b.axis === 'y' ? { gx: b.gx, gy: b.gy + i } : { gx: b.gx + i, gy: b.gy }); });
    return out.length ? out : [{ gx: 13, gy: 9 }, { gx: 25, gy: 9 }, { gx: 13, gy: 21 }];
  }
  function spriteTarget(t) { return t > 0.17 && t < 0.33 ? 5 : t > 0.64 && t < 0.83 ? 5 : t > 0.33 && t < 0.64 ? 3 : 2; }
  function spawnSprite() {
    var beds = bedCells(), b = pick(beds), v = (Math.random() * CAPS.length) | 0;
    var r = Rec('garden-sprite', pick(SPRITE_NAMES) + ', a garden sprite', { gx: b.gx + rnd(-0.3, 0.3), gy: b.gy + rnd(-0.3, 0.3), z: 12, key: 'sprite' + v, st: 'in', t: 0, life: rnd(25000, 50000) });
    r.im = clickable(r, own(r, img(r.key, 0, 0, 0)), 6); r.gl = own(r, glow('cr-glow-g', 34));
    r.act = function () { return r.st === 'hop' ? 'Hopping to the next flowerbed' : S.nightK > 0.5 ? 'Glowing softly among the flowers' : pick(['Sniffing the tulips', 'Sitting among the flowers', 'Counting petals']); };
    r.bounds = function () { return boxOf(r.im); };
    r.onClick = function () { if (r.st === 'sit') r.t = 99999; };
    r.update = function (dt) {
      r.t += dt; r.life -= dt; var f = 0, y;
      if (r.st === 'in') { r.vis = Math.min(1, r.t / 600); if (r.t > 600) { r.st = 'sit'; r.t = 0; r.wait = rnd(2500, 7000); } }
      else if (r.st === 'sit') {
        f = Math.floor(r.t / 450) % 6 === 5 ? 1 : 0;
        if (r.life < 0 || S.sprites.length > S.spriteWant + 0) { r.st = 'out'; r.t = 0; }
        else if (r.t > r.wait) {
          var near = beds.filter(function (c) { var d = Math.hypot(c.gx - r.gx, c.gy - r.gy); return d > 1.5 && d < 8; });
          var to = near.length ? pick(near) : pick(beds), d = Math.hypot(to.gx - r.gx, to.gy - r.gy);
          r.path = { x0: r.gx, y0: r.gy, x1: to.gx + rnd(-0.3, 0.3), y1: to.gy + rnd(-0.3, 0.3), n: Math.max(2, Math.round(d / 0.6)), i: 0 };
          r.st = 'hop'; r.t = 0;
        }
      } else if (r.st === 'hop') {
        var P = r.path, u = Math.min(1, r.t / 380), k0 = P.i / P.n, k1 = (P.i + 1) / P.n, k = lerp(k0, k1, u);
        r.gx = lerp(P.x0, P.x1, k); r.gy = lerp(P.y0, P.y1, k);
        var zb = (P.i === 0 ? lerp(12, 0, u) : P.i === P.n - 1 ? lerp(0, 12, u) : 0);
        r.z = zb + Math.sin(u * Math.PI) * 9; f = u < 0.15 || u > 0.9 ? 2 : 3;
        r.im.setFlipX((P.x1 - P.y1) - (P.x0 - P.y0) < 0);
        if (r.t > 500) { P.i++; r.t = 0; if (P.i >= P.n) { r.st = 'sit'; r.wait = rnd(3000, 8000); r.z = 12; } }
      } else if (r.st === 'out') { r.vis = Math.max(0, 1 - r.t / 700); if (r.t > 700) { kill(r); return; } }
      var p = at(r.gx, r.gy, r.z); y = p.y;
      frame(r.im, r.key, f); r.im.setPosition(p.x, y).setDepth(GW.depth(r.gx, r.gy) + 6).setAlpha(r.vis);
      r.gl.setPosition(p.x, y - 14).setAlpha(r.vis * (0.12 + 0.55 * S.nightK) * (0.85 + 0.15 * Math.sin(S.time * 0.004 + r.gx)));
    };
    S.sprites.push(r); return r;
  }

  function startImp() {
    var hide = pick(POS.hides), A = POS.impFrom, P = POS.pumpkins;
    var r = Rec('imp', 'Nettlewick, a pumpkin imp', { gx: A.gx, gy: A.gy, st: 'peek', t: 0, hide: hide });
    r.im = clickable(r, own(r, img('imp', 8, 0, 0)), 4);
    r.act = function () { return { peek: 'Peeking out from behind a bush', sneak: 'Tiptoeing toward the market pumpkins', grab: 'Pinching a pumpkin!', run: 'Scampering off with a stolen pumpkin', hide: 'Hiding behind a bush, munching pumpkin', out: 'Vanishing with a giggle' }[r.st]; };
    r.bounds = function () { return boxOf(r.im); };
    r.onClick = function () { if (r.st === 'sneak' || r.st === 'peek') { r.st = 'grab'; r.t = 0; } };
    function go(to, speed, dt) { var dx = to.gx - r.gx, dy = to.gy - r.gy, d = Math.hypot(dx, dy), s = speed * dt / 1000; if (d <= s) { r.gx = to.gx; r.gy = to.gy; return true; } r.gx += dx / d * s; r.gy += dy / d * s; r.im.setFlipX((dx - dy) < 0); return false; }
    r.update = function (dt) {
      r.t += dt; var f = 8, a = 1;
      if (r.st === 'peek') { a = Math.min(1, r.t / 500); f = 8; if (r.t > 2600) { r.st = 'sneak'; r.t = 0; } }
      else if (r.st === 'sneak') { f = Math.floor(r.t / 160) % 4; if (go(P, 1.0, dt)) { r.st = 'grab'; r.t = 0; } }
      else if (r.st === 'grab') { f = r.t < 600 ? 9 : 4; if (r.t > 1300) { r.st = 'run'; r.t = 0; } }
      else if (r.st === 'run') { f = 4 + Math.floor(r.t / 90) % 4; if (go(r.hide, 2.4, dt)) { r.st = 'hide'; r.t = 0; } }
      else if (r.st === 'hide') { f = (Math.floor(r.t / 1400) % 3 === 2) ? 9 : 8; r.im.setFlipX(false); if (r.t > 7000) { r.st = 'out'; r.t = 0; } }
      else { a = Math.max(0, 1 - r.t / 800); f = 9; if (r.t > 800) { kill(r); return; } }
      var p = at(r.gx, r.gy), sink = r.st === 'hide' ? 8 * (0.5 + 0.5 * Math.sin(r.t * 0.003)) : 0;
      frame(r.im, 'imp', f); r.im.setPosition(p.x, p.y + sink).setDepth(GW.depth(r.gx, r.gy) + 5).setAlpha(a); r.vis = a; r.hidden = r.st === 'hide' && sink > 6;
    };
    return r;
  }

  function buildMoths() {
    var lamps = layout().lamps || [];
    POS.lamps.forEach(function (li) {
      var l = lamps[li]; if (!l) return;
      var head = at(l.gx, l.gy, 96), r = Rec('moth-fairies', 'Lamplight moth-fairies', { lamp: l, head: head, motes: [] });
      r.act = function () { return S.nightK > 0.6 ? 'Dancing round the lamp, glowing' : 'Gathering at the lamp as dusk falls'; };
      for (var i = 0; i < 6; i++) r.motes.push({ im: own(r, img('moth', 0, 0, 0)), gl: own(r, glow('cr-glow', 30)), rad: rnd(9, 26), sp: rnd(0.0016, 0.003) * (Math.random() < 0.5 ? -1 : 1), ph: rnd(0, 6.28), bob: rnd(4, 12) });
      r.hit = hitRect(r, 70, 64, GW.depth(l.gx, l.gy) + 9); r.hit.setPosition(head.x, head.y);
      r.bounds = function () { return { x: head.x - 30, y: head.y - 30, w: 60, h: 56 }; };
      r.update = function () {
        var m = S.mothK; r.vis = m;
        if (r.hit.input) r.hit.input.enabled = m > 0.3;
        r.motes.forEach(function (o, k) {
          var a = S.time * o.sp + o.ph, x = head.x + Math.cos(a) * o.rad, y = head.y + Math.sin(a) * o.rad * 0.45 + Math.sin(S.time * 0.003 + k) * o.bob * 0.4 - 4;
          frame(o.im, 'moth', Math.floor(S.time / 70 + k) % 3);
          o.im.setPosition(Math.round(x), Math.round(y)).setDepth(GW.depth(l.gx, l.gy) + (Math.sin(a) < 0 ? 2 : 8)).setAlpha(m);
          o.gl.setPosition(x, y).setAlpha(m * (0.22 + 0.12 * Math.sin(S.time * 0.01 + k * 2)));
        });
      };
    });
  }

  function smudgeHead() { var r = S && S.smudge; return r && r.base ? { x: r.base.x - 26 + (r.f === 3 ? 2 : 0), y: r.base.y - (r.f < 2 ? 22 : 34) } : null; }      // v52.1: where a hat goes (js/christmas.js)
  function buildDragon() {
    var R = POS.roof, base = at(R.gx, R.gy, R.z);
    var r = Rec('baby-dragon', 'Smudge, a baby moss dragon', { st: 'sleep', t: 0, nap: rnd(6000, 12000) });
    r.im = clickable(r, own(r, img('dragon', 0, base.x, base.y, GW.depth(36.5, 20.5) + 12)), 4);
    r.ring = own(r, img('ring', 0, 0, 0, GW.depth(36.5, 20.5) + 13).setAlpha(0)); r.zz = own(r, img('z', 0, 0, 0, GW.depth(36.5, 20.5) + 13).setAlpha(0));
    S.smudge = r;
    r.gl = own(r, glow('cr-glow', 60)); r.gl.setPosition(base.x - 4, base.y - 18);
    r.act = function () { return { sleep: S.nightK > 0.6 ? 'Snoring by the warm chimney, tummy glowing' : 'Napping on the cottage roof', wake: 'Waking up, blinking at the sky', stretch: 'Stretching its little wings with a yawn', puff: 'Puffing a perfect smoke ring' }[r.st] || 'Napping on the cottage roof'; };
    r.bounds = function () { return boxOf(r.im); };
    r.onClick = function () { if (GW.SmudgeDay && GW.SmudgeDay.ready()) { GW.SmudgeDay.wake(); return; } if (r.st === 'sleep') { r.st = 'wake'; r.t = 0; } };
    r.bang = own(r, S.scene.add.text(base.x - 26, base.y - 40, '!', { fontFamily: 'Georgia, serif', fontSize: '20px', color: '#8a2030', backgroundColor: '#f3e6c4', padding: { x: 7, y: 1 } }).setOrigin(0.5, 1).setDepth(D_BUBBLE).setVisible(false));   // v53
    var seq = { wake: ['stretch', 1600], stretch: ['wake2', 1500], wake2: ['puff', 700], puff: ['after', 1300], after: ['sleep', 1400] };
    r.update = function (dt) {
      r.t += dt; var f = 2, off = !!(GW.SmudgeDay && GW.SmudgeDay.offRoof()), up = !off && !!(GW.SmudgeDay && GW.SmudgeDay.ready());      // v53: wide awake, or down in the village
      if (off !== r.off) { r.off = off; [r.im, r.gl, r.zz, r.ring].forEach(function (q) { q.setVisible(!off); }); }
      r.bang.setVisible(up).setY(base.y - 40 - Math.abs(Math.sin(S.time * 0.004)) * 7); if (off) return;
      if (up) { frame(r.im, 'dragon', Math.floor(S.time / 700) % 7 === 3 ? 6 : 2); r.f = 2; r.base = base; r.st = 'wake2'; r.t = 0; r.zz.setAlpha(0); r.ring.setAlpha(0); return; }
      if (r.st === 'sleep') { f = Math.floor(r.t / 1100) % 2; if (r.t > r.nap) { r.st = 'wake'; r.t = 0; } }
      else { var s = seq[r.st]; f = r.st === 'stretch' ? 3 : r.st === 'puff' ? 4 : 2; if (r.t > s[1]) { if (r.st === 'wake2') { r.ringT = 0; } r.st = s[0]; r.t = 0; if (r.st === 'sleep') r.nap = S.nightK > 0.6 ? rnd(26000, 40000) : rnd(14000, 24000); } }
      frame(r.im, 'dragon', f); r.f = f; r.base = base;
      if (r.ringT != null) {
        r.ringT += dt; var u = r.ringT / 2400;
        r.ring.setPosition(base.x - 34 - u * 10, base.y - 26 - u * 46).setScale(2 + u * 2).setAlpha(u < 1 ? 0.95 * (1 - u) : 0);
        if (u >= 1) r.ringT = null;
      }
      var zu = (S.time % 2600) / 2600;
      r.zz.setPosition(base.x - 22 - zu * 6 + Math.sin(zu * 6) * 3, base.y - 30 - zu * 30).setAlpha(r.st === 'sleep' ? Math.sin(zu * Math.PI) * 0.9 : 0);
      r.gl.setAlpha(S.nightK * 0.35 * (r.st === 'sleep' ? 0.8 + 0.2 * Math.sin(S.time * 0.002) : 1));
    };
    return r;
  }

  // ---------------------------------------------------------------- lake creatures
  function ripple(x, y, big) {
    var rp = S.ripples.length < 50 ? { im: S.scene.add.image(0, 0, 'cr-ripple').setDepth(-1030) } : S.ripples.shift();
    rp.x = x; rp.y = y; rp.life = 0; rp.max = 1600; rp.big = big || 1; S.ripples.push(rp);
  }
  function boatsNear(gx, gy, d) {
    var L = GW.Harbor && GW.Harbor.list ? safe('boats', function () { return GW.Harbor.list(); }) || [] : [];
    return L.some(function (b) { return b.gx != null && Math.hypot(b.gx - gx, b.gy - gy) < d; });
  }
  function startDrops() {
    var routes = POS.dropRoutes.filter(function (q) { return !(S.turtle && !S.turtle.dead && Math.abs(q.a[1] - POS.turtleGy) < 3); });
    var R0 = pick(routes.length ? routes : POS.dropRoutes), fw = Math.random() < 0.5, a = fw ? R0.a : R0.b, b = fw ? R0.b : R0.a;
    var r = Rec('water-sprites', 'Skipwater sprites', { k: 0, len: Math.hypot(b[0] - a[0], b[1] - a[1]), a: a, b: b, kids: [] });
    r.act = function () { return S.nightK > 0.6 ? 'Skipping across the dark water, glowing blue' : 'Skipping along the water like flat stones'; };
    for (var i = 0; i < 3; i++) { var im = clickable(r, own(r, img('drop', 0, 0, 0)), 6); r.kids.push({ im: im, gl: own(r, glow('cr-glow-b', 30)), lag: i * 0.7, ph: rnd(0, 1), last: -1 }); }
    r.bounds = function () { return union(r.kids.map(function (k) { return boxOf(k.im); })); };
    r.update = function (dt) {
      r.k += dt / 1000 * 1.5; var done = true;
      r.kids.forEach(function (k, i) {
        var s = r.k - k.lag, u = clamp(s / r.len, 0, 1); if (s < r.len) done = false;
        var gx = lerp(r.a[0], r.b[0], u), gy = lerp(r.a[1], r.b[1], u), w = Math.sin(s * 1.3 + i) * 0.25;
        if (r.a[0] === r.b[0] || Math.abs(r.b[1] - r.a[1]) > Math.abs(r.b[0] - r.a[0])) gx += w; else gy += w;
        var hopU = ((s / 0.55) + k.ph) % 1, hop = Math.sin(hopU * Math.PI), p = at(gx, gy);
        var a = s < 0 ? 0 : Math.min(1, s / 0.8, (r.len - s) / 0.8); a = Math.max(0, a);
        var n = Math.floor((s / 0.55) + k.ph); if (n !== k.last && s > 0 && s < r.len) { k.last = n; ripple(p.x, p.y + WY + 2, 0.7); }
        frame(k.im, 'drop', hopU < 0.12 || hopU > 0.92 ? 0 : hop > 0.6 ? 2 : 1);
        k.im.setPosition(p.x, p.y + WY - hop * 18).setDepth(GW.depth(gx, gy) + 3).setAlpha(a).setFlipX(r.b[0] - r.b[1] < r.a[0] - r.a[1]);
        k.gl.setPosition(p.x, p.y + WY - hop * 18 - 10).setAlpha(a * (0.1 + 0.5 * S.nightK));
      });
      r.vis = 1; if (done) kill(r);
    };
    return r;
  }
  function startTurtle() {
    if (S.turtle && !S.turtle.dead) return false;
    var dir = Math.random() < 0.5 ? 1 : -1, from = -9, to = 45;
    var r = Rec('island-turtle', 'Mossback, the island turtle', { gx: dir > 0 ? from : to, gy: POS.turtleGy, dir: dir, end: dir > 0 ? to : from, emit: 0 });
    r.im = clickable(r, own(r, img('turtle', 0, 0, 0)), 2); r.im.setFlipX(dir > 0);
    r.sh = own(r, S.scene.add.image(0, 0, 'cr-shadow').setDepth(D_UNDER).setDisplaySize(230, 60).setAlpha(0));
    r.lights = [own(r, glow('cr-glow', 26)), own(r, glow('cr-glow', 20)), own(r, glow('cr-glow', 18)), own(r, glow('cr-glow', 40))];
    r.act = function () { return S.nightK > 0.6 ? 'Drifting by, its little tree full of fireflies' : 'Drifting past with a tiny island on its back'; };
    r.bounds = function () { return boxOf(r.im); };
    r.off = 0;
    r.update = function (dt) {
      r.gy = turtleGy(r.gx) + (r.off || 0);
      r.gx += r.dir * (boatsNear(r.gx, r.gy, 1.2) ? 0.3 : 0.7) * dt / 1000;       // v16: only eases off if a boat still gets very close; it steers around first (turtleSteer)
      if ((r.end - r.gx) * r.dir <= 0) { kill(r); return; }
      r.off += (turtleSteer(r.gx, turtleGy(r.gx)) - r.off) * Math.min(1, dt / 700);
      r.gy = turtleSteer.clamp(r.gx, turtleGy(r.gx) + r.off);
      var p = at(r.gx, r.gy), bob = Math.round(Math.sin(S.time * 0.0012)) * 2, prog = Math.abs(r.gx - (r.dir > 0 ? -9 : 45)), a = clamp(Math.min(prog, Math.abs(r.end - r.gx)) / 3, 0, 1);
      frame(r.im, 'turtle', [0, 1, 2, 1][Math.floor(S.time / 520) % 4]);
      r.im.setPosition(p.x, p.y + WY + 6 + bob).setDepth(GW.depth(r.gx, r.gy) + 3).setAlpha(a); r.vis = a;
      r.sh.setPosition(p.x, p.y + WY + 8).setAlpha(0.35 * a);
      var sx = r.dir > 0 ? -1 : 1, tree = [[12, -76], [-4, -84], [6, -96]];
      tree.forEach(function (q, i) { r.lights[i].setPosition(p.x + sx * q[0] + Math.sin(S.time * 0.002 + i * 2) * 8, p.y + WY + q[1] + Math.cos(S.time * 0.0017 + i) * 6 + bob).setAlpha(a * S.nightK * 0.8); });
      r.lights[3].setPosition(p.x + sx * 6, p.y + WY - 34 + bob).setAlpha(a * S.nightK * 0.7);
      r.emit -= dt; if (r.emit <= 0 && a > 0.3) { r.emit = 650; ripple(p.x - r.dir * 70, p.y + WY + 6, 2); ripple(p.x + r.dir * 50, p.y + WY + 10, 1.4); }
    };
    S.turtle = r; return true;
  }
  function startSerpent() {
    if (S.serpent && !S.serpent.dead) return false;
    var sites = POS.serpentSites.slice().sort(function () { return Math.random() - 0.5; }), site = null, gx, gy;
    for (var i = 0; i < sites.length && !site; i++) {
      var s = sites[i], o = rnd(0, s.span);
      gx = s.axis === 'gx' ? s.gx + o : s.gx; gy = s.axis === 'gy' ? s.gy + o : s.gy;
      var tNear = S.turtle && !S.turtle.dead && Math.hypot(S.turtle.gx - gx, turtleGy(S.turtle.gx) - gy) < 9;
      if (!boatsNear(gx, gy, 6) && !tNear) site = s;
    }
    if (!site) return false;
    var dir = Math.random() < 0.5 ? 1 : -1, ax = site.axis;
    var r = Rec('lake-serpent', 'Murrow, the shy lake serpent', { gx: gx, gy: gy, ax: ax, dir: dir, st: 'rise', t: 0, why: '' });
    r.head = clickable(r, own(r, img('head', 0, 0, 0)), 4);
    r.coils = [1.1, 2.1].map(function () { return clickable(r, own(r, img('coil', 0, 0, 0)), 3); });
    r.splash = own(r, img('splash', 0, 0, 0).setAlpha(0));
    r.act = function () { return r.why || { rise: 'Surfacing with a gentle splash', look: 'Peering shyly at the village', glide: 'Gliding along, coils rippling', dive: 'Diving back down' }[r.st]; };
    r.bounds = function () { return union([boxOf(r.head)].concat(r.coils.map(boxOf))); };
    r.onClick = function () { if (r.st !== 'dive') { r.st = 'dive'; r.t = 0; r.why = 'Startled! Diving out of sight'; } };
    function partPos(off) { return ax === 'gx' ? { gx: r.gx - r.dir * off, gy: r.gy } : { gx: r.gx, gy: r.gy - r.dir * off }; }
    r.update = function (dt) {
      r.t += dt;
      if (r.st !== 'dive' && boatsNear(r.gx, r.gy, 4.5)) { r.st = 'dive'; r.t = 0; r.why = 'Diving away from a passing boat'; }
      var hf, cf = [], sp = 0;
      if (r.st === 'rise') { hf = Math.min(3, Math.floor(r.t / 220)); cf = [clamp(Math.floor((r.t - 700) / 200), -1, 3), clamp(Math.floor((r.t - 1200) / 200), -1, 3)]; if (r.t > 2200) { r.st = 'look'; r.t = 0; } }
      else if (r.st === 'look') { hf = Math.floor(r.t / 1500) % 3 === 2 ? 4 : 3; cf = [3, 3]; if (r.t > 3500) { r.st = 'glide'; r.t = 0; } }
      else if (r.st === 'glide') { hf = 3; sp = 0.35; cf = [2 + (Math.floor(r.t / 400) % 2), 3 - (Math.floor(r.t / 400) % 2)]; if (r.t > 4500) { r.st = 'dive'; r.t = 0; } }
      else { hf = 3 - Math.floor(r.t / 200); cf = [3 - Math.floor((r.t + 300) / 180), 3 - Math.floor((r.t + 500) / 180)]; if (r.t > 1100) { kill(r); return; } }
      if (sp) { if (ax === 'gx') r.gx += r.dir * sp * dt / 1000; else r.gy += r.dir * sp * dt / 1000; }
      var flip = ax === 'gx' ? r.dir > 0 : r.dir < 0, hp = at(r.gx, r.gy);
      if (hf < 0) r.head.setAlpha(0); else { frame(r.head, 'head', hf); r.head.setAlpha(1); }
      r.head.setPosition(hp.x, hp.y + WY + 2).setDepth(GW.depth(r.gx, r.gy) + 3).setFlipX(flip);
      r.coils.forEach(function (c, i) {
        var q = partPos([1.1, 2.1][i]), p = at(q.gx, q.gy);
        if (cf[i] < 0) c.setAlpha(0); else { frame(c, 'coil', clamp(cf[i], 0, 3)); c.setAlpha(1); }
        c.setPosition(p.x, p.y + WY + 2).setDepth(GW.depth(q.gx, q.gy) + 3).setFlipX(flip);
      });
      var spl = (r.st === 'rise' && r.t < 700) || (r.st === 'dive' && r.t < 700);
      if (spl) { frame(r.splash, 'splash', Math.min(2, Math.floor(r.t / 230))); r.splash.setPosition(hp.x, hp.y + WY + 4).setDepth(GW.depth(r.gx, r.gy) + 4).setAlpha(1); } else r.splash.setAlpha(0);
      r.rip = (r.rip || 0) - dt; if (r.rip <= 0) { r.rip = 500; ripple(hp.x, hp.y + WY + 3, 1.3); var cq = at(partPos(1.6).gx, partPos(1.6).gy); ripple(cq.x, cq.y + WY + 3, 1.6); }
      r.vis = hf >= 2 ? 1 : 0.4;
    };
    S.serpent = r; return true;
  }

  // ---------------------------------------------------------------- visiting flyers
  // a flyer is a ground point g (world px of the spot under it) plus an altitude h; drawn at (g.x, g.y - h)
  function flyerShadow(r, size) { r.sh = own(r, S.scene.add.image(0, 0, 'cr-shadow').setDepth(D_SHADOW).setDisplaySize(size, size * 0.38).setAlpha(0)); }
  function placeFlyer(r, gx, gy, h, perchDepth, overWater) {
    var sh = r.sh;
    r.im.setPosition(Math.round(gx), Math.round(gy - h)).setDepth(perchDepth != null ? perchDepth : D_FLY);
    if (sh) sh.setPosition(gx, gy + (overWater ? WY : 0)).setAlpha(perchDepth != null ? 0 : clamp(0.45 * (1 - h / 380), 0, 0.45));
  }
  // v10: the Owlery window on the corner keep (js/buildings.js GW.Buildings.OWLERY; these world-px defaults match it).
  // ledge = where an owl stands on the landing deck, foot = the ground point under the window (flyer shadow).
  function owlery() {
    var O = GW.Buildings && GW.Buildings.OWLERY, d = POS.owlery;
    if (O && O.ledge && O.foot && isFinite(O.ledge.x) && isFinite(O.ledge.y) && isFinite(O.foot.y)) return { ledge: O.ledge, perch: O.perch || d.perch, window: O.window || d.window, foot: O.foot };
    return d;
  }
  function roomOpen() { return !!(GW.Interior && GW.Interior.isOpen && safe('isOpen', function () { return GW.Interior.isOpen(); })); }
  // A flight leg between two drawn points A and B (world px) whose ground points are gA / gB: returns {x, y, h} at u.
  function leg(gA, hA, gB, hB, u, arc) {
    var e = smooth(0, 1, u);
    return { x: lerp(gA.x, gB.x, e), y: lerp(gA.y, gB.y, e), h: lerp(hA, hB, e) + Math.sin(e * Math.PI) * (arc || 0) };
  }
  // The courier (Bramblequill) now lives in the Owlery: it hops off the landing ledge, delivers the letter to a door,
  // flies home to the ledge, settles a moment, then waddles in through the arch.
  function startOwl() {
    if (S.owl && !S.owl.dead) return false;
    var door = pick(POS.doors), g = at(door.gx, door.gy), O = owlery(), hL = O.foot.y - O.ledge.y;
    var dist = Math.hypot(g.x - O.ledge.x, g.y - O.ledge.y), D = clamp(dist / 0.2, 3600, 7000);
    var r = Rec('owl-courier', 'Bramblequill, the owl courier', { st: 'launch', t: 0, door: door, g: g, O: O, hL: hL, D: D, owl: 'bramblequill' });
    r.im = clickable(r, own(r, img('owlPerch', 0, O.ledge.x, O.ledge.y, D_FLY)), 6); flyerShadow(r, 40);
    r.act = function () {
      return { launch: 'Setting off from the Owlery with a letter for ' + door.name, go: 'Flying in with a letter for ' + door.name, land: 'Delivering a letter to ' + door.name,
        back: 'Flying home to the Owlery', rest: 'Back on the Owlery ledge', enter: 'Hopping in through the Owlery window' }[r.st];
    };
    r.bounds = function () { return boxOf(r.im); };
    r.update = function (dt) {
      r.t += dt; var x, y, h, pd = null, p, u, perched = false;
      if (r.st === 'launch') {
        perched = true; x = O.foot.x; y = O.foot.y; h = hL; frame(r.im, 'owlPerch', r.t > 900 ? 1 : 0); r.im.setFlipX(g.x < O.ledge.x);
        if (r.t > 1300) { r.st = 'go'; r.t = 0; }
      } else if (r.st === 'go') {
        u = Math.min(1, r.t / D); p = leg(O.foot, hL + 18, g, 0, u, 40); x = p.x; y = p.y; h = p.h;
        frame(r.im, 'owlFly', u > 0.85 ? 1 : [0, 1, 2, 1][Math.floor(r.t / 110) % 4]); r.im.setFlipX(g.x < O.foot.x);
        if (r.t > D) { r.st = 'land'; r.t = 0; S.letter(door); if (GW.Audio && GW.Audio.sfx) safe('sfx', function () { GW.Audio.sfx('page'); }); }
      } else if (r.st === 'land') {
        x = g.x; y = g.y; h = 0; pd = GW.depth(door.gx, door.gy) + 6; frame(r.im, 'owlPerch', Math.floor(r.t / 700) % 4 === 3 ? 1 : 0);
        if (r.t > 3600) { r.st = 'back'; r.t = 0; }
      } else if (r.st === 'back') {
        u = Math.min(1, r.t / D); p = leg(g, 0, O.foot, hL + 18, u, 60); x = p.x; y = p.y; h = p.h;
        frame(r.im, 'owlFly', u > 0.9 ? 1 : [0, 1, 2, 1][Math.floor(r.t / 100) % 4]); r.im.setFlipX(O.foot.x < g.x);
        if (r.t > D) { r.st = 'rest'; r.t = 0; }
      } else {
        perched = true; x = O.foot.x; y = O.foot.y; h = hL; frame(r.im, 'owlPerch', Math.floor(r.t / 600) % 3 === 2 ? 1 : 0);
        if (r.st === 'rest' && r.t > 1800) { r.st = 'enter'; r.t = 0; }
        if (r.st === 'enter') { h = hL + Math.min(1, r.t / 700) * 10; if (r.t > 700) { kill(r); return; } }
      }
      if (perched) { r.im.setPosition(Math.round(O.ledge.x), Math.round(O.ledge.y - (h - hL))).setDepth(D_FLY); if (r.sh) r.sh.setAlpha(0); }
      else placeFlyer(r, x, y, h, pd, false);
      r.vis = r.st === 'enter' ? Math.max(0, 1 - r.t / 700) : 1; r.im.setAlpha(r.vis);
    };
    S.owl = r; return true;
  }
  // v10: the Owlery's resident owls make occasional extra flights (one at a time, cheap: one image + a shadow).
  // Their names match the owls inside the room (js/interior-owlery.js): Clementine (snowy, by day), Sable (black, at night)
  // and Pipkinkin (tiny scops owl, any time). Grandmother Hoot never leaves her beam. Trips: 'loop' (a lazy circle over the
  // village and back), 'out' (off to deliver: away for a while) and 'home' (an away owl comes back to the ledge).
  var RESIDENTS = {
    clementine: { name: 'Clementine, a snowy owl of the Owlery', fly: 'owlFlyW', perch: 'owlPerchW', scale: 2, when: function () { return S.nightK < 0.6; } },
    sable: { name: 'Sable, the Owlery’s night courier', fly: 'owlFlyB', perch: 'owlPerchB', scale: 2, when: function () { return S.nightK > 0.45; } },
    pipkin: { name: 'Pipkin, the Owlery’s tiny scops owl', fly: 'owlFlyP', perch: 'owlPerchP', scale: 1.4, when: function () { return true; } }
  };
  function startResident(id, trip) {
    if (S.resident && !S.resident.dead) return false;
    var R = RESIDENTS[id]; if (!R) return false;
    var O0 = owlery(), PP = O0.perch || POS.owlery.perch, O = { ledge: PP, foot: { x: PP.x, y: O0.foot.y } };   // residents use the T-perch
    var hL = O.foot.y - PP.y, c = at(19.5, 14), side = Math.random() < 0.5 ? -1 : 1;
    var far = { x: O.foot.x + side * 1100, y: O.foot.y + 260 }, hFar = 420;
    var r = Rec('owlery-owl', R.name, { st: trip === 'home' ? 'fly' : 'launch', t: 0, trip: trip, owl: id, hidden: true });
    r.im = clickable(r, own(r, img(trip === 'home' ? R.fly : R.perch, 0, PP.x, PP.y, D_FLY)), 6); flyerShadow(r, 30);
    r.act = function () {
      if (r.st === 'launch') return 'Stretching its wings on the Owlery ledge';
      if (r.st === 'rest' || r.st === 'enter') return 'Settling back into the Owlery';
      return { loop: 'Taking a lazy turn over the village', out: 'Off on a delivery', home: 'Flying home to the Owlery' }[trip];
    };
    r.bounds = function () { var b = boxOf(r.im); if (b && R.scale !== 2) { var k = R.scale / 2; b = { x: r.im.x - (r.im.x - b.x) * k, y: r.im.y - (r.im.y - b.y) * k, w: b.w * k, h: b.h * k }; } return b; };
    var D = trip === 'loop' ? 11000 : 6500;
    r.update = function (dt) {
      r.t += dt; var p, u, perched = false, x, y, h, f = [0, 1, 2, 1][Math.floor(r.t / 105) % 4];
      if (r.st === 'launch') { perched = true; h = hL; frame(r.im, R.perch, r.t > 800 ? 1 : 0); if (r.t > 1200) { r.st = 'fly'; r.t = 0; } }
      else if (r.st === 'fly') {
        u = Math.min(1, r.t / D);
        if (trip === 'loop') {                                             // ledge -> ellipse over the plaza -> ledge
          var a = -Math.PI / 2 + u * Math.PI * 2, rx = 360, ry = 180, e = Math.sin(u * Math.PI);
          x = lerp(O.foot.x, c.x + Math.cos(a) * rx, e); y = lerp(O.foot.y, c.y + 120 + Math.sin(a) * ry, e); h = lerp(hL + 18, 230, e);
          r.im.setFlipX(-Math.sin(a) < 0);
        } else if (trip === 'out') { p = leg(O.foot, hL + 18, far, hFar, u, 30); x = p.x; y = p.y; h = p.h; r.im.setFlipX(side < 0); }
        else { p = leg(far, hFar, O.foot, hL + 18, u, 30); x = p.x; y = p.y; h = p.h; r.im.setFlipX(side > 0); }
        frame(r.im, R.fly, u > 0.92 && trip !== 'out' ? 1 : f);
        if (r.t > D) {
          if (trip === 'out') { S.owlAway[id] = S.owlClock + rnd(40000, 90000); kill(r); return; }
          r.st = 'rest'; r.t = 0; delete S.owlAway[id];
        }
      } else {
        perched = true; h = hL; frame(r.im, R.perch, Math.floor(r.t / 650) % 3 === 2 ? 1 : 0);
        if (r.st === 'rest' && r.t > 1600) { r.st = 'enter'; r.t = 0; }
        if (r.st === 'enter') { if (r.t > 700) { kill(r); return; } }
      }
      r.im.setScale(R.scale);
      if (perched) {
        var k = r.st === 'enter' ? Math.min(1, r.t / 700) : 0;            // enter: a short hop from the T-perch onto the deck, into the arch
        r.im.setPosition(Math.round(lerp(PP.x, O0.ledge.x + 6, k)), Math.round(lerp(PP.y, O0.ledge.y - 4, k) - Math.sin(k * Math.PI) * 12)).setDepth(D_FLY);
        if (k > 0) frame(r.im, R.fly, 1);
        if (r.sh) r.sh.setAlpha(0);
      }
      else placeFlyer(r, x, y, h, null, false);
      r.vis = r.st === 'enter' ? Math.max(0, 1 - r.t / 700) : (trip === 'out' && r.st === 'fly' ? 1 - Math.max(0, (r.t - D + 900) / 900) : trip === 'home' && r.st === 'fly' ? Math.min(1, r.t / 900) : 1);
      r.im.setAlpha(r.vis);
    };
    S.resident = r; return true;
  }
  // Chooses the next resident flight: an away owl past its time comes home first; otherwise a fitting owl loops or goes out.
  function nextResident() {
    var ids = Object.keys(S.owlAway), i;
    for (i = 0; i < ids.length; i++) if (S.owlClock >= S.owlAway[ids[i]]) return startResident(ids[i], 'home');
    var free = Object.keys(RESIDENTS).filter(function (k) { return !S.owlAway[k] && RESIDENTS[k].when(); });
    if (!free.length) return false;
    return startResident(pick(free), Math.random() < 0.55 ? 'loop' : 'out');
  }
  function startGriffin() {
    if (S.griffin && !S.griffin.dead) return false;
    if (GW.AerieHome && GW.AerieHome.busy()) return false;          // v51: they are all at home while you are visiting
    var who = (GW.AerieHome && GW.AerieHome.statue(S.scene.dayCount | 0)) || 'thane', sfx = who === 'thane' ? '' : who.charAt(0).toUpperCase() + who.slice(1), FLY = 'grifFly' + sfx, SIT = 'grifPerch' + sfx;
    var st = at(POS.statue.gx, POS.statue.gy), perch = { x: st.x + POS.statue.perch[0], y: st.y }, ph = POS.statue.perch[1];
    var c = at(19.5, 26.5), R = { x: 230, y: 115 };
    var r = Rec('griffin', who === 'thane' ? 'Old Thane, a wild griffin' : GW.AerieArt.NAMES[who] + ', a griffin from the Aerie', { st: 'in', t: 0, who: who });
    r.im = clickable(r, own(r, img(FLY, 0, 0, 0, D_FLY)), 4); flyerShadow(r, 110);
    r.act = function () { return { in: 'Gliding in from the mountains', circle: 'Circling high over the lake', land: 'Landing on its stone likeness', perch: r.pre ? 'Preening on the griffin statue' : 'Perched on the griffin statue, keeping watch', out: 'Heading home to the mountains' }[r.st]; };
    r.bounds = function () { return boxOf(r.im); };
    r.onClick = function () { if (r.st === 'perch') r.ruffle = 900; if (who !== 'thane' && S.scene.collectEgg) S.scene.collectEgg('new-griffin'); };
    var a0 = -0.6, loops = 1.25;
    function circ(a) { return { x: c.x + Math.cos(a) * R.x, y: c.y + Math.sin(a) * R.y }; }
    r.update = function (dt) {
      r.t += dt; var x, y, h, pd = null, fl = 0, u;
      if (r.st === 'in') {
        u = Math.min(1, r.t / 4500); var s0 = { x: c.x + 900, y: c.y - 520 }, e = circ(a0);
        x = lerp(s0.x, e.x, u); y = lerp(s0.y, e.y, u); h = lerp(420, 260, u); fl = Math.floor(r.t / 130) % 4; r.im.setFlipX(true);
        if (u >= 1) { r.st = 'circle'; r.t = 0; }
      } else if (r.st === 'circle') {
        u = Math.min(1, r.t / 9000); var a = a0 + u * loops * Math.PI * 2, p = circ(a); x = p.x; y = p.y; h = lerp(260, 150, u);
        fl = Math.floor(r.t / 220) % 4 === 0 ? 0 : 1; r.im.setFlipX(-Math.sin(a) * R.x < 0);
        if (u >= 1) { r.st = 'land'; r.t = 0; r.from = { x: x, y: y, h: h }; }
      } else if (r.st === 'land') {
        u = smooth(0, 1, Math.min(1, r.t / 2600)); x = lerp(r.from.x, perch.x, u); y = lerp(r.from.y, perch.y, u); h = lerp(r.from.h, -ph, u);
        fl = u > 0.8 ? 0 : Math.floor(r.t / 120) % 4; r.im.setFlipX(perch.x < r.from.x);
        if (r.t > 2600) { r.st = 'perch'; r.t = 0; }
      } else if (r.st === 'perch') {
        x = perch.x; y = perch.y; h = -ph; pd = GW.depth(POS.statue.gx, POS.statue.gy) + 6;
        r.pre = Math.floor(r.t / 2500) % 4 === 2; r.ruffle = Math.max(0, (r.ruffle || 0) - dt);
        frame(r.im, SIT, r.ruffle > 0 || Math.floor(r.t / 2500) % 7 === 5 ? 2 : r.pre ? 1 : 0); r.im.setFlipX(false);
        if (r.t > 22000) { r.st = 'out'; r.t = 0; }
      } else {
        u = Math.min(1, r.t / 5200); x = lerp(perch.x, perch.x - 1000, u); y = lerp(perch.y, perch.y - 560, u * u); h = lerp(-ph, 460, Math.pow(u, 0.6));
        fl = Math.floor(r.t / 120) % 4; r.im.setFlipX(true);
        if (u >= 1) { kill(r); return; }
      }
      if (r.st !== 'perch') frame(r.im, FLY, fl);
      placeFlyer(r, x, y, h, pd, y > at(20, 27.6).y - 10);
      r.vis = r.st === 'in' ? Math.min(1, r.t / 800) : r.st === 'out' ? 1 - Math.max(0, (r.t - 4400) / 800) : 1; r.im.setAlpha(r.vis);
    };
    S.griffin = r; return true;
  }
  function startPhoenix() {
    if (S.phoenix && !S.phoenix.dead) return false;
    var cam = S.scene.cameras && S.scene.cameras.main, wv = cam && cam.worldView, mid = wv && wv.width ? { x: wv.x + wv.width / 2, y: wv.y + wv.height / 2 } : at(20, 14);
    var dir = Math.random() < 0.5 ? 1 : -1, A = { x: mid.x - dir * 1300, y: mid.y + 60 }, B = { x: mid.x + dir * 1300, y: mid.y - 320 };
    var r = Rec('phoenix', 'Cinderwisp, the sunset phoenix', { t: 0, A: A, B: B, dir: dir, emit: 0 });
    r.im = clickable(r, own(r, img('phoenix', 0, 0, 0, D_FLY + 10)), 6); r.im.setFlipX(dir < 0); flyerShadow(r, 70);
    r.gl = own(r, glow('cr-glow', 110));
    r.act = 'Flying into the sunset, trailing embers';
    r.bounds = function () { return boxOf(r.im); };
    r.update = function (dt) {
      r.t += dt; var u = r.t / 10000; if (u >= 1) { kill(r); return; }
      var x = lerp(A.x, B.x, u), y = lerp(A.y, B.y, u) + Math.sin(u * Math.PI * 3) * 40, h = 320;
      frame(r.im, 'phoenix', Math.floor(r.t / 120) % 4); placeFlyer(r, x, y + h, h, null, false); r.im.setDepth(D_FLY + 10);
      r.gl.setPosition(x - dir * 10, y + 2).setAlpha(0.22 + 0.06 * Math.sin(r.t * 0.01));
      r.emit -= dt; if (r.emit <= 0) { r.emit = 45; S.ember(x - dir * 34, y + rnd(-6, 8)); }
    };
    S.phoenix = r; return true;
  }
  // ================================================================ v11 creatures: runtime
  var MOSS_STAY = [60000, 90000];                                  // Mother Moss lingers 60-90 s (real time)
  var MOSS_LINES = ['Mind the tulips, dear.', 'A little moss never hurt a garden.', 'Have you eaten? You look peckish.', 'These roses need a good talking-to.',
    'Back in my day dragons guarded gold. Now we guard tomatoes.', 'Someone borrowed my trowel. Probably the imp.', 'Sunshine and gossip: the two best fertilisers.',
    'Dragons do not burn gardens, dear. We knit around them.', 'Hello, hello! Do mind the sprouts.'];
  var MOSS_GROW_LINES = ['Oh, hello, dear! Come here and let me look at you!', 'There you are! Have you been eating properly?', 'My, how you have grown! (Well. I did, too.)'];
  var PEBBLE_LINES = ['Psst. Do not tell the pigeons I can talk.', 'Stone by day, snack-seeker by night. Got any gravel?', 'Lovely evening for a perch.', 'I keep the castle safe. Mostly from boredom.'];
  var PEBBLE_STONE_LINES = ['It is just a stone gargoyle. Surely.', 'Cold, grey and very still. Hm. Did it blink?'];
  var PEBBLE_LEDGES = [{ x: -66, y: -258 }, { x: 100, y: -249 }, { x: 196, y: -221 }];   // castle parapet ledges (world px, feet)
  var PEBBLE_HOME = 1, PEBBLE_SCALE = 1.5;
  var STAG_SITES = [{ a: [24, 27], b: [29.5, 27] }, { a: [32.6, 27], b: [36.4, 27] }];       // quiet lawn edges (grid), verified free in tests
  var FOAL_SPOOK = 120;                                           // pointer distance (world px) that startles Dewdrop

  function ease(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  function backOut(u) { u = clamp(u, 0, 1); var c = 1.3; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
  function blockedSet() {
    if (S.blocked !== undefined) return S.blocked;
    var w = S.opts.world, b = w && w.blocked;
    if (!b && GW.World && GW.World.plan) b = safe('plan', function () { return GW.World.plan().blocked; });
    S.blocked = b && b.has ? b : null; return S.blocked;
  }
  function cellFree(a, b) { var B = blockedSet(); return a >= 0 && b >= 0 && a < 40 && b < 30 && !(B && B.has(a + ',' + b)); }
  function bfs(s, t) {                                            // 4-neighbour path over free cells, [] when none
    var sx = Math.round(s.gx), sy = Math.round(s.gy), tx = Math.round(t.gx), ty = Math.round(t.gy), q = [[sx, sy]], prev = {}, k0 = sx + ',' + sy, i, d, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    prev[k0] = null;
    for (i = 0; i < q.length && i < 1500; i++) {
      var c = q[i]; if (c[0] === tx && c[1] === ty) break;
      for (d = 0; d < 4; d++) { var nx = c[0] + dirs[d][0], ny = c[1] + dirs[d][1], k = nx + ',' + ny; if (prev[k] !== undefined || !cellFree(nx, ny)) continue; prev[k] = c; q.push([nx, ny]); }
    }
    var kt = tx + ',' + ty; if (prev[kt] === undefined) return [];
    var out = [], c2 = [tx, ty]; while (c2) { out.unshift({ gx: c2[0], gy: c2[1] }); c2 = prev[c2[0] + ',' + c2[1]]; }
    return out;
  }
  function gardenStands() {                                       // free cells beside flowerbeds, with the bed they face
    if (S.stands) return S.stands;
    var seen = {}, out = [];
    bedCells().forEach(function (c) { [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var a = c.gx + d[0], b = c.gy + d[1], k = a + ',' + b; if (seen[k] || !cellFree(a, b)) return; seen[k] = 1; out.push({ gx: a, gy: b, bx: c.gx, by: c.gy }); }); });
    S.stands = out; return out;
  }
  function say(r, text, ms) {
    safe('say', function () {
      if (r.bubble) r.bubble.destroy();
      r.bubble = S.scene.add.text(0, 0, text, { fontFamily: 'Georgia, "Times New Roman", serif', fontSize: '13px', color: '#3b2a1a', backgroundColor: '#f3e6c4', padding: { x: 6, y: 3 }, wordWrap: { width: 230 }, align: 'center' }).setOrigin(0.5, 1).setDepth(D_BUBBLE);
      r.bubbleT = ms || 3800;
    });
  }
  function flash(x, y, key, size, ms) {
    var f = S.flashes.length < 24 ? { im: glow(key, size, D_GLOW + 2) } : S.flashes.shift();
    f.im.setTexture(key).setDisplaySize(size, size); f.x = x; f.y = y; f.life = 0; f.max = ms || 800; f.size = size; S.flashes.push(f);
  }
  function spark(x, y, up) {
    var e = S.sparks.length < 60 ? { im: img('dewspark', 0, 0, 0, D_GLOW + 1).setBlendMode(BM('ADD')) } : S.sparks.shift();
    e.x = x; e.y = y; e.vx = rnd(-16, 16); e.vy = up ? rnd(-36, -12) : rnd(-10, 12); e.life = 0; e.max = rnd(700, 1300); S.sparks.push(e);
  }
  function faceFlip(r, dx, dy) { if (Math.abs(dx - dy) > 1e-6) r.flip = (dx - dy) < 0; }
  // walk r along r.path (cells) at speed cells/s; returns true on arrival
  function follow(r, dt, speed) {
    if (!r.path || !r.path.length) return true;
    var tgt = r.path[0], dx = tgt.gx - r.gx, dy = tgt.gy - r.gy, d = Math.hypot(dx, dy), s = speed * dt / 1000;
    if (d <= s) { r.gx = tgt.gx; r.gy = tgt.gy; r.path.shift(); return !r.path.length; }
    r.gx += dx / d * s; r.gy += dy / d * s; faceFlip(r, dx, dy); return false;
  }

  // ---- Mother Moss
  function startMoss() {
    if (S.moss && !S.moss.dead || (GW.SmudgeDay && GW.SmudgeDay.hasMoss())) return false;
    var stands = gardenStands(); if (!stands.length) return false;
    var entries = [{ gx: 2, gy: 16 }, { gx: 20, gy: 2 }, { gx: 37, gy: 14 }].filter(function (e) { return cellFree(e.gx, e.gy); });
    var home = pick(entries.length ? entries : [pick(stands)]), first = pick(stands), path = bfs(home, first), popIn = !path.length;
    if (popIn) { home = first; path = []; }
    var r = Rec('mother-moss', 'Mother Moss', { gx: home.gx, gy: home.gy, home: home, st: 'enter', t: 0, life: rnd(MOSS_STAY[0], MOSS_STAY[1]), path: path, k: 1, flip: false, chat: rnd(5000, 9000), noBubble: true, stand: first, stood: 0 });
    r.im = clickable(r, own(r, img('moss', 0, 0, 0)), 4);
    r.sh = own(r, S.scene.add.image(0, 0, 'cr-shadow').setDepth(D_SHADOW).setDisplaySize(44, 18).setAlpha(0.8));
    r.act = function () {
      if (r.ov) return r.ov.ph === 'wave' ? 'Waving happily, three times her usual size' : r.ov.ph === 'grow' ? 'Growing very large with delight' : 'Shrinking back down to size';
      return { enter: 'Wandering in to see to the garden', walk: 'Strolling to the next flowerbed', tend: 'Tending the flowers with her little trowel', idle: 'Admiring the flowerbeds', leave: 'Heading home with a full basket' }[r.st] || 'Gardening';
    };
    r.bounds = function () { var a = paint().moss, k = r.k * 2; return { x: r.im.x - a.ax * k, y: r.im.y - a.ay * k, w: a.w * k, h: a.h * k }; };
    r.onClick = function () {
      if (r.ov || r.st === 'leave' && r.vis < 0.5) return;
      r.ov = { ph: 'grow', t: 0 }; sfxSoft('pop');
    };
    r.update = function (dt) {
      r.t += dt; r.life -= dt; var f = 0, a = 1, nowT = S.curT;
      if (r.ov) {
        var o = r.ov; o.t += dt;
        if (o.ph === 'grow') { r.k = 1 + 2 * backOut(o.t / 750); f = o.t < 250 ? 0 : 6; if (o.t > 750) { o.ph = 'wave'; o.t = 0; r.k = 3; if (GW.East && GW.East.has('end') && !S.mossEnd) { S.mossEnd = true; say(r, 'Eggs in the old nests again! Oh, my dear. The hoard will be so pleased.', 5200); }   /* v51 */ else if (GW.East && GW.East.has('gold') && !S.mossGold) { S.mossGold = true; say(r, 'You saw a light on? Oh, I AM glad, dear. I did wonder if they still sat up.', 5200); }   /* v50 */ else if (GW.East && GW.East.has('wind') && !S.mossWind) { S.mossWind = true; say(r, 'The wind smells of tea and paper again. You did that, dear. I noticed.', 5200); }   /* v49 */ else if (GW.East && GW.East.has('door') && !S.mossEast) { S.mossEast = true; say(r, 'You smell of warm pennies, dear. I knew somebody who slept out there.', 5200); } else say(r, pick(MOSS_GROW_LINES), 3600); }   /* v48 */ }
        else if (o.ph === 'wave') { r.k = 3 + Math.sin(o.t * 0.004) * 0.04; f = Math.floor(o.t / 260) % 2 ? 7 : 6; if (o.t > 3400) { o.ph = 'shrink'; o.t = 0; } }
        else { r.k = 3 - 2 * ease(o.t / 900); f = 0; if (o.t > 900) { r.k = 1; r.ov = null; r.chat = rnd(4000, 8000); } }
        if (r.ov && Math.random() < dt / 45) spark(r.im.x + rnd(-34, 34) * r.k, r.im.y - rnd(4, 80) * r.k, true);
      } else {
        r.k = 1;
        if (r.life < 0 && r.st !== 'leave' || (nowT > 0.84 && nowT < 0.95 && r.st !== 'leave')) { r.st = 'leave'; r.t = 0; r.path = bfs({ gx: r.gx, gy: r.gy }, r.home); if (!r.path.length) r.path = [{ gx: r.gx, gy: r.gy }]; }
        if (r.st === 'enter') { a = Math.min(1, r.t / 800); f = [2, 3, 4, 5][Math.floor(r.t / 160) % 4]; if (follow(r, dt, 1.2)) { r.st = 'tend'; r.t = 0; r.dur = rnd(5000, 9000); faceTo(r, r.stand); } if (!r.path.length && r.st === 'enter') { r.st = 'tend'; r.t = 0; r.dur = rnd(5000, 9000); faceTo(r, r.stand); } }
        else if (r.st === 'tend') { f = Math.floor(r.t / 700) % 2 ? 9 : 8; if (r.t < 450) f = 0; if (r.t > r.dur) { r.st = 'idle'; r.t = 0; r.dur = rnd(1800, 3600); } }
        else if (r.st === 'idle') { f = Math.floor(r.t / 900) % 5 === 4 ? 1 : 0; if (r.t > r.dur) { r.st = 'walk'; r.t = 0; r.stood++; var near = gardenStands().filter(function (c) { var d = Math.hypot(c.gx - r.gx, c.gy - r.gy); return d > 3 && d < 13; }); r.stand = pick(near.length ? near : gardenStands()); r.path = bfs({ gx: r.gx, gy: r.gy }, r.stand); if (!r.path.length) { r.st = 'idle'; r.dur = 2000; } } }
        else if (r.st === 'walk') { f = [2, 3, 4, 5][Math.floor(r.t / 160) % 4]; if (follow(r, dt, 1.2)) { r.st = 'tend'; r.t = 0; r.dur = rnd(5000, 9000); faceTo(r, r.stand); } }
        else if (r.st === 'leave') { f = [2, 3, 4, 5][Math.floor(r.t / 160) % 4]; if (r.path.length > 1 || r.t < 100) follow(r, dt, 1.3); a = r.path.length > 1 ? 1 : Math.max(0, 1 - (r.t - r.tleave || 0) / 800); if (r.path.length <= 1) { r.tleave = r.tleave == null ? r.t : r.tleave; a = Math.max(0, 1 - (r.t - r.tleave) / 800); if (a <= 0) { kill(r); return; } } }
        r.chat -= dt; if (r.chat <= 0 && (r.st === 'tend' || r.st === 'idle') && !r.bubble) { say(r, pick(MOSS_LINES), 3600); r.chat = rnd(9000, 15000); }
        if (r.chat <= 0) r.chat = 2000;
      }
      r.vis = a;
      var p = at(r.gx, r.gy), sc = 2 * r.k;
      frame(r.im, 'moss', f); r.im.setScale(sc).setFlipX(!!r.flip).setPosition(p.x, p.y + 2).setDepth(r.ov ? 640000 : GW.depth(r.gx, r.gy) + 6).setAlpha(a);
      r.sh.setPosition(p.x, p.y + 1).setDisplaySize(44 * r.k, 18 * r.k).setAlpha(0.8 * a).setDepth(r.ov ? D_SHADOW + 1 : D_SHADOW);
    };
    S.moss = r;
    if (popIn) flash(at(r.gx, r.gy).x, at(r.gx, r.gy).y - 30, 'cr-glow-g', 80, 900);
    return true;
  }
  function faceTo(r, bed) { var dx = bed.bx - r.gx, dy = bed.by - r.gy; faceFlip(r, dx, dy); }
  function sfxSoft(n) { if (GW.Audio && GW.Audio.sfx) safe('sfx', function () { GW.Audio.sfx(n); }); }

  // ---- Pebble the gargoyle
  function buildPebble() {
    var P = PEBBLE_LEDGES, home = P[PEBBLE_HOME];
    var r = Rec('gargoyle-pebble', 'Pebble, the roof gargoyle', { st: 'stone', t: 0, at: PEBBLE_HOME, x: home.x, y: home.y, flip: false, alive: 0, wait: rnd(5000, 9000), hopT: 0 });
    r.stone = clickable(r, own(r, img('pebble', 0, home.x, home.y, 2000)), 3);
    r.im = clickable(r, own(r, img('pebble', 1, home.x, home.y, 2001)), 3);
    r.stone.setScale(PEBBLE_SCALE); r.im.setScale(PEBBLE_SCALE);
    r.gl = own(r, glow('cr-glow', 46, 2002));
    r.act = function () { return r.alive < 0.5 ? 'Sitting very still on the parapet, pretending to be stone' : { wake: 'Waking up and stretching his stone wings', wave: 'Waving at the village below', hop: 'Hopping between the castle ledges', idle: 'Keeping watch from the parapet' }[r.st] || 'Keeping watch from the parapet'; };
    r.bounds = function () { var a = paint().pebble, k = PEBBLE_SCALE; return { x: r.x - a.ax * k, y: r.y - a.ay * k, w: a.w * k, h: a.h * k }; };
    r.onClick = function () {
      if (r.alive < 0.5) { say(r, pick(PEBBLE_STONE_LINES), 3000); r.nudge = 500; }
      else { say(r, pick(PEBBLE_LINES), 3600); if (r.st === 'idle') { r.st = 'wave'; r.t = 0; } }
    };
    r.noBubble = true;
    r.update = function (dt) {
      var t = S.curT, target = t >= 0.5 ? ease((t - 0.71) / 0.06) : 1 - ease((t - 0.2) / 0.06);
      if (S.pebbleInit == null) { S.pebbleInit = true; r.alive = target; if (target > 0.5) { r.st = 'idle'; r.t = 0; } }
      r.alive += clamp(target - r.alive, -dt / 2500, dt / 2500) * (Math.abs(target - r.alive) > 0.5 ? 4 : 1);
      r.t += dt; var f = 1, x = r.x, y = r.y, hop = 0;
      if (r.alive < 0.5) { r.st = 'stone'; r.at = PEBBLE_HOME; r.x = home.x; r.y = home.y; x = r.x; y = r.y; r.wake = false; }
      else {
        if (r.st === 'stone') { r.st = 'wake'; r.t = 0; }
        if (r.st === 'wake') { f = r.t < 400 ? 1 : 3; if (r.t > 2600) { r.st = 'wave'; r.t = 0; } }
        else if (r.st === 'wave') { f = Math.floor(r.t / 280) % 2 ? 5 : 4; if (r.t > 2400) { r.st = 'idle'; r.t = 0; r.wait = rnd(6000, 11000); } }
        else if (r.st === 'idle') {
          f = Math.floor(r.t / 1000) % 6 === 5 ? 2 : 1;
          if (r.t > r.wait && target > 0.9) { var to = (r.at + (Math.random() < 0.5 ? 1 : 2)) % P.length; if (t > 0.17 && t < 0.3) to = PEBBLE_HOME; r.hopFrom = { x: r.x, y: r.y }; r.hopTo = P[to]; r.to = to; r.st = 'hop'; r.t = 0; r.hopD = clamp(Math.hypot(r.hopTo.x - r.x, r.hopTo.y - r.y) * 5, 800, 1500); r.flip = r.hopTo.x < r.x; }
          else if (target < 0.6 && r.at !== PEBBLE_HOME) { var h2 = P[PEBBLE_HOME]; r.hopFrom = { x: r.x, y: r.y }; r.hopTo = h2; r.to = PEBBLE_HOME; r.st = 'hop'; r.t = 0; r.hopD = 1200; r.flip = h2.x < r.x; }
        }
        else if (r.st === 'hop') {
          var u = Math.min(1, r.t / r.hopD); x = lerp(r.hopFrom.x, r.hopTo.x, ease(u)); y = lerp(r.hopFrom.y, r.hopTo.y, ease(u)); hop = Math.sin(u * Math.PI) * 38;
          f = u > 0.88 ? 8 : u < 0.1 ? 8 : (Math.floor(r.t / 130) % 2 ? 7 : 6);
          if (u >= 1) { r.st = 'idle'; r.t = 0; r.at = r.to; r.wait = rnd(6000, 12000); r.x = r.hopTo.x; r.y = r.hopTo.y; x = r.x; y = r.y; r.flip = false; }
        }
        if (r.st !== 'hop') { x = r.x; y = r.y; }
      }
      var nud = r.nudge ? Math.sin(r.nudge / 500 * Math.PI) * -2 : 0; r.nudge = Math.max(0, (r.nudge || 0) - dt);
      r.stone.setPosition(Math.round(x), Math.round(y + nud)).setAlpha(1 - r.alive).setFlipX(!!r.flip);
      frame(r.im, 'pebble', f); r.im.setPosition(Math.round(x), Math.round(y - hop + nud)).setAlpha(r.alive).setFlipX(!!r.flip);
      r.gl.setPosition(x + (r.flip ? -12 : 12), y - hop - 34).setAlpha(r.alive * (0.15 + 0.35 * S.nightK) * (f === 2 || f === 3 ? 0.4 : 1));
      r.vis = 1;
    };
    S.pebble = r; return r;
  }

  // ---- v14: the Moon Stag's key. Once per night (S.keyNight === S.day) the stag shakes a glowing crescent key loose; tap it to pick it up.
  function dropKey(r) {
    if (!S || S.keyNight === S.day || (GW.Key && GW.Key.has())) return false;
    S.keyNight = S.day;
    var from = at(r.gx, r.gy), side = r.flip ? -1 : 1, k = { dead: false, t: 0, st: 'fall', gx: r.gx, gy: r.gy, x0: from.x + side * 14, y0: from.y - 96, x1: from.x + side * 46, y1: from.y + 6, vanish: 0 };
    k.im = S.scene.add.image(k.x0, k.y0, tex('key'), '0').setOrigin(0.5, 13 / 14).setScale(2).setDepth(GW.depth(r.gx, r.gy) + 8);
    k.im.crKey = 'key'; k.im.crFrame = 0;
    k.gl = glow('cr-glow-b', 70, D_GLOW);
    safe('keyHit', function () {
      k.im.setInteractive(new Phaser.Geom.Rectangle(-8, -8, 30, 30), Phaser.Geom.Rectangle.Contains); if (k.im.input) k.im.input.cursor = 'pointer';
      k.im.on('pointerup', function (p) { if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || S.scene.wasDragged) return; pickKey(); });
    });
    S.key = k; flash(from.x + side * 14, from.y - 90, 'cr-glow-b', 110, 900);
    say(r, 'The antlers chime. Something small slides off and lands in the grass.', 3600);
    return true;
  }
  function pickKey() {
    var k = S && S.key; if (!k || k.dead || k.st === 'fall') return;
    k.dead = true; var x = k.im.x, y = k.im.y;
    safe('keyGive', function () { GW.Key.give(); });
    flash(x, y - 10, 'cr-glow-b', 150, 1000); for (var i = 0; i < 6; i++) spark(x + rnd(-14, 14), y - rnd(0, 26), true);
    safe('keyDestroy', function () { k.im.destroy(); k.gl.destroy(); });
    if (GW.Audio && GW.Audio.sfx) safe('sfx', function () { GW.Audio.sfx('click'); });
    if (S.opts.onInfo) safe('onInfo', function () { S.opts.onInfo({ name: 'A crescent-moon key', role: 'A gift from the Moon Stag', activity: 'It hums. Somewhere deep in the dungeon, a very old lock hums back.' }); });
    if (S.stag && !S.stag.dead) say(S.stag, 'The antlers hum a thank-you.', 2800);
  }
  function updateKey(dt) {
    var k = S.key; if (!k || k.dead) return;
    k.t += dt; var x, y, e;
    if (k.st === 'fall') {
      e = clamp(k.t / 800, 0, 1); x = lerp(k.x0, k.x1, e); y = lerp(k.y0, k.y1, e * e) - Math.sin(e * Math.PI) * 18;
      if (e >= 1) { k.st = 'rest'; k.t = 0; }
    } else {
      x = k.x1; y = k.y1 - 8 - Math.sin(S.time * 0.004) * 2.5;
      if (Math.random() < dt / 520) spark(x + rnd(-12, 12), y - rnd(4, 24), true);
      if (S.curT > 0.22 && S.curT < 0.5) { k.vanish += dt; if (k.vanish > 2500) { k.dead = true; safe('keyGone', function () { k.im.destroy(); k.gl.destroy(); }); return; } }
    }
    var al = 1 - clamp(k.vanish / 2500, 0, 1);
    k.im.setPosition(x, y).setAlpha(al); k.gl.setPosition(x, y - 10).setAlpha(al * (0.55 + 0.3 * Math.sin(S.time * 0.005)) * (0.6 + 0.4 * S.nightK));
  }

  // ---- Moon Stag
  function startStag() {
    if (S.stag && !S.stag.dead) return false;
    var sites = STAG_SITES.slice().sort(function () { return Math.random() - 0.5; }), s = null, i;
    for (i = 0; i < sites.length && !s; i++) { var q = sites[i]; if (cellFree(Math.round(q.a[0]), Math.round(q.a[1])) && cellFree(Math.round(q.b[0]), Math.round(q.b[1]))) s = q; }
    if (!s) s = sites[0];
    var rev = Math.random() < 0.5, A = rev ? s.b : s.a, B = rev ? s.a : s.b;
    var r = Rec('moon-stag', 'The Moon Stag', { gx: A[0], gy: A[1], A: A, B: B, st: 'in', t: 0, flip: false, tg: 0, calm: true, noBubble: true });
    r.im = clickable(r, own(r, img('stag', 0, 0, 0)), 4);
    r.sh = own(r, S.scene.add.image(0, 0, 'cr-shadow').setDepth(D_SHADOW).setDisplaySize(90, 30).setAlpha(0.7));
    r.halo = own(r, glow('cr-glow-b', 150, D_GLOW));
    r.pool = own(r, S.scene.add.image(0, 0, 'cr-glow-b').setBlendMode(BM('ADD')).setDisplaySize(260, 110).setDepth(D_UNDER + 800).setAlpha(0));
    r.tips = []; for (i = 0; i < 6; i++) r.tips.push(own(r, glow('cr-glow-b', 22, D_GLOW + 1)));
    r.act = function () { return { in: 'Stepping out of the moonlit mist', stand: 'Standing very still, antlers glowing', walk: 'Pacing softly along the lawn edge', graze: 'Nosing the dewy grass', look: 'Watching you, ears forward', out: 'Fading back into the night' }[r.st]; };
    r.bounds = function () { var a = paint().stag; return { x: r.im.x - a.ax * 2, y: r.im.y - a.ay * 2, w: a.w * 2, h: a.h * 2 }; };
    r.onClick = function () {
      if (r.st === 'out') return;
      r.st = 'look'; r.t = 0; r.spooked = true;
      if (GW.Key && GW.Key.has()) { say(r, pick(['The antlers hum, very softly. It sees you already carry its gift.', 'It dips its head toward your pocket, where a crescent glints, and seems satisfied.']), 3600); return; }
      if (S.keyNight === S.day) { say(r, S.key && !S.key.dead ? 'The antlers hum. Something small glows in the grass by its hooves.' : 'The antlers hum, very softly.', 3400); return; }
      dropKey(r);
    };
    r.update = function (dt) {
      r.t += dt; r.life = (r.life == null ? rnd(30000, 45000) : r.life) - dt; var f = 0, a = 1, moving = false, nt = S.curT;
      // v14: lingering close to the stag for a moment also earns the key (once a night)
      if (S.keyNight !== S.day && (r.vis == null || r.vis > 0.5) && r.st !== 'in' && r.st !== 'out' && S.ptr && S.time - S.ptrMoved < 5000 && !(GW.Key && GW.Key.has())) {
        var me0 = at(r.gx, r.gy); r.near = Math.hypot(me0.x - S.ptr.x, me0.y - 60 - S.ptr.y) < 120 ? (r.near || 0) + dt : 0;
        if (r.near > 2200) { r.near = 0; r.st = 'look'; r.t = 0; dropKey(r); }
      }
      if (r.life < 0 || (nt > 0.22 && nt < 0.5)) { if (r.st !== 'out') { r.st = 'out'; r.t = 0; } }
      if (r.st === 'in') { a = Math.min(1, r.t / 2200); f = 0; if (r.t > 2200) { r.st = 'stand'; r.t = 0; } if (Math.random() < dt / 60) flash(at(r.gx, r.gy).x, at(r.gx, r.gy).y - 30, 'cr-glow-b', 120, 900); }
      else if (r.st === 'stand') { f = 2; if (r.t > 3500) { r.st = 'walk'; r.t = 0; r.tg = 1; } }
      else if (r.st === 'walk') { moving = true; var to = r.tg ? r.B : r.A, dx = to[0] - r.gx, dy = to[1] - r.gy, d = Math.hypot(dx, dy), s = 0.9 * dt / 1000; faceFlip(r, dx, dy); f = 3 + Math.floor(r.t / 220) % 4; if (d <= s) { r.gx = to[0]; r.gy = to[1]; r.st = r.tg ? 'graze' : 'look'; r.t = 0; } else { r.gx += dx / d * s; r.gy += dy / d * s; } }
      else if (r.st === 'graze') { f = 1; if (r.t > 5500) { r.st = 'walk'; r.t = 0; r.tg = 0; } }
      else if (r.st === 'look') { f = 2; if (r.t > (r.spooked ? 2200 : 4200)) { r.st = 'out'; r.t = 0; } }
      else { a = Math.max(0, 1 - r.t / 2200); f = 2; if (a <= 0) { kill(r); return; } }
      if (a > 0.4 && Math.random() < dt / 900) { var ptp = at(r.gx, r.gy); spark(ptp.x + rnd(-30, 30), ptp.y - rnd(40, 110), true); }
      r.vis = a; r.moving = moving;
      var p = at(r.gx, r.gy), A = paint().stag, pulse = 0.8 + 0.2 * Math.sin(S.time * 0.003);
      frame(r.im, 'stag', f); r.im.setFlipX(!!r.flip).setPosition(p.x, p.y + 2).setDepth(GW.depth(r.gx, r.gy) + 6).setAlpha(a);
      r.sh.setPosition(p.x, p.y + 1).setAlpha(0.6 * a);
      var tips = stagTips(f), sx = r.flip ? -1 : 1, glow0 = a * (0.35 + 0.65 * S.nightK) * pulse;
      tips.forEach(function (tp, k) { r.tips[k].setPosition(p.x + (tp[0] - A.ax) * 2 * sx, p.y + 2 + (tp[1] - A.ay) * 2).setAlpha(glow0 * 0.9); });
      var H = stagHead(f); r.halo.setPosition(p.x + (H.x - 2 - A.ax) * 2 * sx, p.y + 2 + (H.y - 9 - A.ay) * 2).setAlpha(glow0 * 0.55);
      r.pool.setPosition(p.x, p.y + 6).setAlpha(a * 0.32 * (0.3 + 0.7 * S.nightK));
    };
    S.stag = r; return true;
  }

  // ---- Dewdrop the unicorn foal
  function startFoal() {
    if (S.foal && !S.foal.dead) return false;
    var stands = gardenStands(); if (!stands.length) return false;
    var ptr = pointerWorld(), cand = stands.filter(function (c) { var p = at(c.gx, c.gy); return !ptr || Math.hypot(p.x - ptr.x, p.y - ptr.y) > FOAL_SPOOK * 1.6; });
    var s = pick(cand.length ? cand : stands);
    var r = Rec('dewdrop-foal', 'Dewdrop, a unicorn foal', { gx: s.gx, gy: s.gy, bx: s.bx, by: s.by, st: 'in', t: 0, flip: false, path: [], spooks: 0, life: rnd(40000, 60000), noBubble: true, sub: 0 });
    r.im = clickable(r, own(r, img('foal', 0, 0, 0)), 4);
    r.sh = own(r, S.scene.add.image(0, 0, 'cr-shadow').setDepth(D_SHADOW).setDisplaySize(34, 13).setAlpha(0.7));
    r.gl = own(r, glow('cr-glow-b', 56, D_GLOW));
    faceFlip(r, s.bx - s.gx, s.by - s.gy);
    r.act = function () { return { in: 'Appearing among the dewy flowers', graze: 'Nosing a dewy flower', still: 'Standing shyly, ears twitching', flee: 'Trotting away, startled!', away: 'Slipping away through the morning mist', out: 'Slipping away through the morning mist' }[r.st] || 'Standing shyly'; };
    r.bounds = function () { var a = paint().foal; return { x: r.im.x - a.ax * 2, y: r.im.y - a.ay * 2, w: a.w * 2, h: a.h * 2 }; };
    function spook(why) {
      if (r.st === 'flee' || r.st === 'out') return;
      r.spooks++; r.t = 0; r.startle = 450;
      var ptr = pointerWorld(), me = at(r.gx, r.gy), far = null, bestD = -1;
      gardenStands().forEach(function (c) { var p = at(c.gx, c.gy), dm = Math.hypot(c.gx - r.gx, c.gy - r.gy), dp = ptr ? Math.hypot(p.x - ptr.x, p.y - ptr.y) : dm; if (dm >= 4 && dm <= 11 && dp > bestD) { bestD = dp; far = c; } });
      r.path = far ? bfs({ gx: r.gx, gy: r.gy }, far) : []; r.dest = far; r.leaving = r.spooks >= 2 || !far;
      r.st = 'flee'; sfxSoft('click');
      if (ptr) faceFlip(r, me.x - ptr.x, 0);
    }
    r.onClick = function () { spook('click'); say(r, pick(['*tiny sparkly snort*', '*hoofbeats, very small ones*', '*eek!*']), 2200); };
    r.update = function (dt) {
      r.t += dt; r.life -= dt; var f = 0, a = 1, nt = S.curT;
      var ptr = pointerWorld(), me = at(r.gx, r.gy);
      if (ptr && S.time - S.ptrMoved < 2500 && Math.hypot(me.x - ptr.x, me.y - ptr.y) < FOAL_SPOOK && (r.st === 'graze' || r.st === 'still')) spook('near');
      if ((r.life < 0 || nt > 0.31 || (nt < 0.17 && nt > 0.05)) && r.st !== 'out' && r.st !== 'flee') { r.st = 'out'; r.t = 0; }
      if (r.startle > 0) { r.startle -= dt; f = 7; }
      else if (r.st === 'in') { a = Math.min(1, r.t / 1400); f = 0; if (r.t > 1400) { r.st = 'graze'; r.t = 0; } if (Math.random() < dt / 120) spark(me.x + rnd(-16, 16), me.y - rnd(6, 40), true); }
      else if (r.st === 'graze') { f = r.t < 3200 ? 6 : 0; if (r.t > 3200) { r.st = 'still'; r.t = 0; } }
      else if (r.st === 'still') { f = Math.floor(r.t / 600) % 6 === 5 ? 1 : 0; if (r.t > 2600) { r.st = 'graze'; r.t = 0; } }
      else if (r.st === 'flee') {
        f = [2, 3, 4, 5][Math.floor(r.t / 110) % 4]; var done = follow(r, dt, 3.2);
        if (Math.random() < dt / 70) spark(me.x + rnd(-8, 8), me.y - rnd(2, 14), false);
        if (done) { if (r.leaving) { r.st = 'out'; r.t = 0; } else { r.st = 'still'; r.t = 0; r.ptrWait = 1500; } }
      } else { a = Math.max(0, 1 - r.t / 1600); f = 0; if (Math.random() < dt / 90) spark(me.x + rnd(-14, 14), me.y - rnd(0, 40), true); if (a <= 0) { kill(r); return; } }
      r.vis = a;
      var p = at(r.gx, r.gy);
      frame(r.im, 'foal', f); r.im.setFlipX(!!r.flip).setPosition(p.x, p.y + 2 - (r.st === 'flee' ? Math.abs(Math.sin(r.t * 0.02)) * 3 : 0)).setDepth(GW.depth(r.gx, r.gy) + 6).setAlpha(a);
      r.sh.setPosition(p.x, p.y + 1).setAlpha(0.6 * a);
      r.gl.setPosition(p.x, p.y - 22).setAlpha(a * (0.12 + 0.1 * Math.sin(S.time * 0.004)));
    };
    S.foal = r; flash(at(r.gx, r.gy).x, at(r.gx, r.gy).y - 20, 'cr-glow-b', 90, 1000);
    return true;
  }
  function pointerWorld() {
    var inp = S.scene.input, p = inp && inp.activePointer; if (!p || typeof p.worldX !== 'number' || !isFinite(p.worldX)) return null;
    return { x: p.worldX, y: p.worldY };
  }

  var STARTERS = { 'owl-courier': startOwl, imp: function () { if (S.imp && !S.imp.dead) return false; S.imp = startImp(); return true; },
    'island-turtle': startTurtle, 'lake-serpent': startSerpent, griffin: startGriffin, phoenix: startPhoenix,
    'mother-moss': startMoss, 'moon-stag': startStag, 'dewdrop-foal': startFoal };

  // ---------------------------------------------------------------- install / update
  C.install = function (scene, opts) {
    if (!scene) return null;
    S = { scene: scene, opts: opts || {}, live: [], sprites: [], ripples: [], embers: [], letters: [], sighted: {}, time: 0, nightK: 0, mothK: 0,
          day: 0, lastT: null, seed: (Math.random() * 1e9) | 0, last: {}, events: [], spriteWant: 3, dropNext: 2500, spriteNext: 0,
          owlClock: 0, owlNext: rnd(20000, 40000), owlAway: {}, resident: null, flashes: [], sparks: [], curT: 0.3, ptr: null, ptrMoved: -1e9 };
    var ok = safe('textures', function () { makeTextures(scene); return true; });
    if (!ok) { S = null; return null; }
    S.letter = function (door) {
      var p = at(door.gx + 0.15, door.gy + 0.15), im = img('letter', 0, p.x, p.y, GW.depth(door.gx, door.gy) + 4);
      S.letters.push({ im: im, life: 25000 }); if (S.letters.length > 3) { var o = S.letters.shift(); o.im.destroy(); }
    };
    S.ember = function (x, y) {
      var e = S.embers.length < 70 ? { im: img('ember', 0, 0, 0, D_GLOW + 1).setBlendMode(BM('ADD')) } : S.embers.shift();
      e.x = x; e.y = y; e.vx = rnd(-20, 20); e.vy = rnd(-10, 20); e.life = 0; e.max = rnd(900, 1500); S.embers.push(e);
    };
    safe('moths', buildMoths); safe('dragon', buildDragon); safe('pebble', buildPebble);
    C.update(0, 0);
    return { ids: IDS.slice() };
  };
  C.update = function (time, delta) {
    if (!S) return;
    safe('update', function () {
      var dt = Math.min(100, Math.max(0, delta || 0)), i;
      S.time = time || 0;
      var t = S.opts.getTime ? +S.opts.getTime() || 0 : 0.3; t = ((t % 1) + 1) % 1; S.curT = t;
      var pw = pointerWorld(); if (pw && (!S.ptr || Math.abs(pw.x - S.ptr.x) + Math.abs(pw.y - S.ptr.y) > 3)) { S.ptr = pw; S.ptrMoved = S.time; }
      S.nightK = nightOf(t); S.mothK = Math.max(smooth(0.68, 0.75, t), 1 - smooth(0.17, 0.24, t)) * (t > 0.5 || t < 0.24 ? 1 : 0);
      // day rollover and today's plan
      if (S.lastT == null) { S.events = planDay(S.day, S.seed, S.last); S.events.forEach(function (e) { if (e.t < t - 0.02) e.done = true; }); }
      else if (t < S.lastT - 0.3) { S.day++; S.events = planDay(S.day, S.seed, S.last); }
      S.lastT = t;
      S.events.forEach(function (e) {
        if (e.done || t < e.t) return;
        var late = t - e.t, win = e.id === 'phoenix' ? 0.065 : e.id === 'dewdrop-foal' ? 0.05 : 0.08;
        if (late > win || (e.id === 'phoenix' && (t < 0.7 || t > 0.78)) || (e.id === 'dewdrop-foal' && t > 0.3)) { e.done = true; return; }
        if (safe('start ' + e.id, function () { return STARTERS[e.id](); })) e.done = true;
      });
      // common critters
      S.spriteWant = spriteTarget(t); S.spriteNext -= dt;
      S.sprites = S.sprites.filter(function (r) { return !r.dead; });
      if (S.sprites.length < S.spriteWant && S.spriteNext <= 0) { safe('sprite', spawnSprite); S.spriteNext = rnd(1500, 4000); }
      S.owlClock += dt; S.owlNext -= dt;                                   // v10: extra Owlery flights, never while a room is open
      if (S.owlNext <= 0) { S.owlNext = rnd(35000, 70000); if (!roomOpen()) safe('owlery', nextResident); }
      S.dropNext -= dt;
      if (S.dropNext <= 0) { S.dropNext = rnd(7000, 15000) * (S.nightK > 0.7 ? 1.6 : 1); safe('drops', startDrops); }
      for (i = S.live.length - 1; i >= 0; i--) { var r = S.live[i]; if (r && r.update) safe(r.id, function () { r.update(dt); }); }
      safe('key', function () { updateKey(dt); });
      // effects
      S.ripples.forEach(function (rp) {
        if (rp.life >= rp.max) { rp.im.setVisible(false); return; }
        rp.life += dt; var u = rp.life / rp.max;
        rp.im.setVisible(true).setPosition(rp.x, rp.y).setScale(1.2 + u * 2 * rp.big, 1.2 + u * 1.3 * rp.big).setAlpha(0.7 * (1 - u) * (1 - 0.4 * S.nightK));
      });
      S.embers.forEach(function (e) {
        if (e.life >= e.max) { e.im.setVisible(false); return; }
        e.life += dt; var u = e.life / e.max; e.vy += 60 * dt / 1000;
        e.x += e.vx * dt / 1000; e.y += e.vy * dt / 1000; e.im.setVisible(true).setPosition(e.x, e.y).setAlpha(1 - u).setScale(2 * (1 - u * 0.5));
      });
      S.flashes.forEach(function (fl) {
        if (fl.life >= fl.max) { fl.im.setAlpha(0); return; }
        fl.life += dt; var u = fl.life / fl.max; fl.im.setPosition(fl.x, fl.y).setDisplaySize(fl.size * (0.6 + 0.6 * u), fl.size * (0.6 + 0.6 * u)).setAlpha(0.7 * (1 - u));
      });
      S.sparks.forEach(function (e) {
        if (e.life >= e.max) { e.im.setVisible(false); return; }
        e.life += dt; var u = e.life / e.max; e.x += e.vx * dt / 1000; e.y += e.vy * dt / 1000; e.im.setVisible(true).setPosition(e.x, e.y).setAlpha(Math.sin(u * Math.PI)).setScale(2);
      });
      S.letters = S.letters.filter(function (l) { l.life -= dt; l.im.setAlpha(clamp(l.life / 1500, 0, 1)); if (l.life <= 0) { l.im.destroy(); return false; } return true; });
      // bubbles
      S.live.forEach(function (r) {
        if (!r.bubble) return;
        r.bubbleT -= dt; var b = r.bounds && r.bounds();
        if (b) r.bubble.setPosition(b.x + b.w / 2, b.y - 4);
        if (r.bubbleT < 600) r.bubble.setAlpha(Math.max(0, r.bubbleT / 600));
        if (r.bubbleT <= 0) { r.bubble.destroy(); r.bubble = null; }
      });
      // sighting rule
      var cam = S.scene.cameras && S.scene.cameras.main, wv = cam && cam.worldView, inside = GW.Interior && GW.Interior.isOpen && safe('isOpen', function () { return GW.Interior.isOpen(); });
      S.live.forEach(function (r) {
        if (S.sighted[r.id]) return;
        var ok = !inside && wv && wv.width > 0 && r.vis > 0.35 && !r.hidden && viewFrac(r.bounds && r.bounds(), wv) >= SIGHT_FRAC;
        r.seen = ok ? r.seen + dt : 0;
        if (r.seen >= SIGHT_MS) sight(r.id);
      });
    });
  };
  C.list = function () {
    return S ? S.live.filter(function (r) { return r.vis > 0.3; }).map(function (r) { var b = r.bounds && r.bounds(); return { id: r.id, name: r.name, role: r.role, activity: activity(r), x: b ? b.x + b.w / 2 : 0, y: b ? b.y + b.h : 0 }; }) : [];
  };
  C.summon = function (id) { return !!(S && STARTERS[id] && safe('summon', function () { return STARTERS[id](); })); };
  // v10 Owlery: summonOwl('clementine'|'sable'|'pipkin', 'loop'|'out'|'home') forces a resident flight (debug / lead testing).
  C.summonOwl = function (id, trip) { return !!(S && safe('summonOwl', function () { return startResident(id || 'pipkin', trip || 'loop'); })); };
  // Ids of Owlery owls that are out of the room right now (on the map or away delivering): 'bramblequill', 'clementine',
  // 'sable', 'pipkin'. The interior can mark them "out delivering". Owls perched on the ledge or T-perch still count as out.
  C.owlsAway = function () {
    if (!S) return [];
    var out = Object.keys(S.owlAway);
    if (S.owl && !S.owl.dead) out.push('bramblequill');
    if (S.resident && !S.resident.dead && out.indexOf(S.resident.owl) < 0) out.push(S.resident.owl);
    return out;
  };
  C.owlery = owleryPublic;
  C.sighted = function () { return S ? Object.keys(S.sighted) : []; };
  C.IDS = IDS;
  C.POS = POS;
  function owleryPublic() { return S ? owlery() : (GW.Buildings && GW.Buildings.OWLERY) || POS.owlery; }
  C.paint = paint;
  C._test = { turtleGy: turtleGy, turtleSteer: turtleSteer, TURTLE_AVOID: TURTLE_AVOID, TURTLE_PAD: TURTLE_PAD, ledges: PEBBLE_LEDGES, planDay: planDay, viewFrac: viewFrac, nightOf: nightOf, SIGHT_MS: SIGHT_MS, SIGHT_FRAC: SIGHT_FRAC, state: function () { return S; } };
})();
