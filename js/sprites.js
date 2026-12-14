/*
 * js/sprites.js - procedural pixel-art villagers, critters and small props (v3).
 * Exposes GW.Sprites. Plain browser script, no modules.
 *
 * All art is painted pixel by pixel at art resolution (1 art pixel = 2 world px)
 * and is meant to be shown at scale 2 with NEAREST filtering, origin bottom-centre.
 * Villager frames are 26x36. Each drawing call belongs to a "part"; the finish pass
 * lights the upper-left edge of every part, shades its lower-right edge, drops a
 * shadow under overlapping parts and adds a dark tinted outline.
 * Textures: gw-char-<id> (also registered as <id>), gw-prop-<key>, gw-shadow.
 */
(function () {
  'use strict';

  var GW = (window.GW = window.GW || {});

  var FW = 26, FH = 36, COLS = 6, CX = 13, SCALE = 2;
  var DIRS = ['down', 'up', 'left', 'right'];
  var SHADOW_KEY = 'gw-shadow';

  // Shared fixed colours
  var IRON = 0x4d5266, IRON_D = 0x2f3344, IRON_L = 0x7a8198, WOOD = 0x9a6638, WOOD_D = 0x63401f, WOOD_L = 0xc79460;
  var STRAW = 0xecd078, STRAW_D = 0xb8923c, METAL = 0xaebccc, METAL_L = 0xe6eef6, METAL_D = 0x6c7b90;
  var GLASS = 0xffc758, GLOW = 0xfff3b8, CREAM = 0xf8f1dc, CREAM_D = 0xd8ccac, WATER = 0x8fd4f2, DARK = 0x2b1c30;
  var ORANGE = 0xf28c3a, ORANGE_D = 0xc25e22, WHITE = 0xfdfaf2, VIOLET = 0x8e5cc8, GOLD = 0xf0c24c, GOLD_D = 0xb98a2a;
  var BROWN = 0x7a5436, BROWN_D = 0x4f3524, RED = 0xd9483f, GREEN = 0x5fae5a, GREEN_D = 0x3c7f47, PAGE = 0xfbf3da;
  var WICKER = 0xc49a5a, WICKER_D = 0x8f6a36, BREAD = 0xe0a85a, BREAD_L = 0xf4cf8a, STEEL = 0xb4bfd0, STEEL_D = 0x7f8ba3;

  var CHARACTERS = [
    { id: 'wanderer', name: 'Tamsin', role: 'Wanderer', style: 'witch',
      hat: 0x6a48a8, coat: 0x6fa070, skin: 0xf6d0a8, hair: 0xc25a2c, accent: 0xf0c24c, pants: 0x4a3a60, shoe: 0x6e4a30 },
    { id: 'scholar', name: 'Brother Ilo', role: 'Scholar', style: 'hood',
      hat: 0x3c4288, coat: 0x4c529c, skin: 0xe4b68e, hair: 0xecebf2, accent: 0x8fdcc6, shoe: 0x5a4034 },
    { id: 'gardener', name: 'Marjorie', role: 'Gardener', style: 'sun',
      hat: 0xecd078, coat: 0x58a862, skin: 0xb97c52, hair: 0x3a2a24, accent: 0x4f8ad0, glove: 0xd9b074, shoe: 0x7a5030 },
    { id: 'lantern', name: 'Piet', role: 'Lantern-keeper', style: 'knit',
      hat: 0xc2463e, coat: 0x61765a, skin: 0xf2ceac, hair: 0xa9a9b6, accent: 0xf2b83c, pants: 0x3f4b60, shoe: 0x4a3830 },
    { id: 'child', name: 'Nell', role: 'Child', style: 'cap',
      hat: 0x3aa69c, coat: 0xf4ead0, skin: 0xf9d8b6, hair: 0xf2c452, accent: 0xdc5650, pants: 0x3a8f9a, shoe: 0x8a5a38 },
    { id: 'bard', name: 'Corin', role: 'Bard', style: 'beret',
      hat: 0x2f8062, coat: 0x8c4fa6, skin: 0x8f5e3c, hair: 0x2a2030, accent: 0xf2cc5c, pants: 0x5a3470, shoe: 0x4a3226 },
    { id: 'baker', name: 'Odette', role: 'Baker', style: 'toque',
      hat: 0xfaf6ec, coat: 0xdc7a8c, skin: 0xf7cba6, hair: 0xdc7a36, accent: 0x7fbfe0, shoe: 0x7a4a3a },
    { id: 'knight', name: 'Ser Bram', role: 'Knight-errant', style: 'helm',
      hat: 0xb4bfd0, coat: 0x3f6cc0, skin: 0xdba474, hair: 0x5a3a24, accent: 0x9050c8, sleeve: 0xa4b0c4, glove: 0x7f8ba3, shoe: 0x6a7690 },
    { id: 'apprentice', name: 'Juniper', role: 'Apprentice', style: 'tall',
      hat: 0x3d62b8, coat: 0x4a76c8, skin: 0xf4d2b2, hair: 0x5cc8b4, accent: 0xf6d464, shoe: 0x5c4030 },
    { id: 'fisher', name: 'Old Hobb', role: 'Fisher', style: 'souwester',
      hat: 0xf2c232, coat: 0x2f8e8c, skin: 0xcb8e62, hair: 0x80542e, accent: 0xdc5040, sleeve: 0xf0e6cc, pants: 0x7a5a3c, shoe: 0x3e5a48 }
  ];

  // Build of each silhouette. body: tunic | coat | robe | dress. legs: how the legs are dressed.
  var STYLES = {
    witch:     { body: 'tunic', legs: 'pants', hair: 'long' },
    hood:      { body: 'robe', legs: 'robe', hair: 'none', beard: 1, glasses: 1, cuff: 1 },
    sun:       { body: 'dress', legs: 'sock', hair: 'braid' },
    knit:      { body: 'coat', legs: 'pants', hair: 'short', stache: 1 },
    cap:       { body: 'tunic', legs: 'shorts', hair: 'pig', small: 1 },
    beret:     { body: 'tunic', legs: 'hose', hair: 'curly', puff: 1 },
    toque:     { body: 'dress', legs: 'sock', hair: 'bun', wide: 1, bare: 1 },
    helm:      { body: 'tunic', legs: 'greaves', hair: 'none' },
    tall:      { body: 'robe', legs: 'robe', hair: 'bob', glasses: 2, mid: 1, cuff: 1 },
    souwester: { body: 'tunic', legs: 'boots', hair: 'short', beard: 2 },
    crown:     { body: 'dress', legs: 'sock', hair: 'long' }          // v35: the Duchess at home, in the crown with the blue stone
  };

  // Sheet rows: idle and walk have 4 directions, the rest face the viewer.
  var SPECS = [
    { key: 'idle', dirs: true, n: 3, fps: 3, row: 0, seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1] },
    { key: 'walk', dirs: true, n: 6, fps: 10, row: 4 },
    { key: 'sit', n: 2, fps: 2, row: 8, seq: [0, 0, 0, 1, 1, 1] },
    { key: 'sweep', n: 4, fps: 6, row: 9 },
    { key: 'read', n: 2, fps: 2, row: 10, seq: [0, 0, 0, 0, 1, 1, 0, 0, 1] },
    { key: 'water', n: 4, fps: 7, row: 11 },
    { key: 'wave', n: 4, fps: 7, row: 12 }
  ];
  var SHEET_ROWS = 13;

  // ---------------------------------------------------------------- colour
  function unpack(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function clamp8(v) { return v < 0 ? 0 : v > 255 ? 255 : Math.round(v); }
  function pack(r, g, b) { return (clamp8(r) << 16) | (clamp8(g) << 8) | clamp8(b); }
  function mix(c1, c2, t) {
    var a = unpack(c1), b = unpack(c2);
    return pack(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  }
  // Shadows lean toward plum, highlights toward warm cream, like the HD-2D references.
  function shade(c, k) { var a = unpack(c); return mix(pack(a[0] * k, a[1] * k, a[2] * k), 0x3a2452, (1 - k) * 0.45); }
  function light(c, t) { return mix(c, 0xfff6dc, t); }
  function hexStr(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }

  // ---------------------------------------------------------------- pixel buffer
  function Buf(w, h) {
    this.w = w; this.h = h; this.id = 1;
    this.p = new Array(w * h).fill(null);   // colour
    this.k = new Array(w * h).fill(0);      // part id (draw order)
    this.f = new Array(w * h).fill(0);      // 1 = hand-placed detail, never auto shaded
  }
  Buf.prototype.part = function () { this.id++; return this; };
  Buf.prototype.set = function (x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    var i = y * this.w + x; this.p[i] = c; this.k[i] = this.id; this.f[i] = 0;
  };
  Buf.prototype.px = function (x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    var i = y * this.w + x;
    if (this.p[i] === null) this.k[i] = this.id;
    this.p[i] = c; this.f[i] = 1;
  };
  Buf.prototype.has = function (x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.p[y * this.w + x] !== null;
  };
  Buf.prototype.span = function (y, x0, x1, c) { for (var x = x0; x <= x1; x++) this.set(x, y, c); };
  Buf.prototype.rect = function (x, y, w, h, c) {
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c);
  };
  Buf.prototype.rows = function (y, spans, c) {
    for (var i = 0; i < spans.length; i++) if (spans[i]) this.span(y + i, spans[i][0], spans[i][1], c);
  };
  Buf.prototype.pxs = function (list, c) { for (var i = 0; i < list.length; i++) this.px(list[i][0], list[i][1], c); };
  Buf.prototype.hline = function (y, x0, x1, c) { for (var x = x0; x <= x1; x++) this.px(x, y, c); };
  Buf.prototype.vline = function (x, y0, y1, c) { for (var y = y0; y <= y1; y++) this.px(x, y, c); };
  Buf.prototype.line = function (x0, y0, x1, y1, c, fixed) {
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx - dy, e2;
    for (;;) {
      if (fixed) this.px(x0, y0, c); else this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      e2 = 2 * e;
      if (e2 > -dy) { e -= dy; x0 += sx; }
      if (e2 < dx) { e += dx; y0 += sy; }
    }
  };
  Buf.prototype.mirror = function () {
    var W = this.w, H = this.h, x, y, a, b2, t, arrs = [this.p, this.k, this.f], n;
    for (n = 0; n < 3; n++) for (y = 0; y < H; y++) for (x = 0; x < W >> 1; x++) {
      a = y * W + x; b2 = y * W + (W - 1 - x); t = arrs[n][a]; arrs[n][a] = arrs[n][b2]; arrs[n][b2] = t;
    }
    return this;
  };
  // rows of spans mirrored around the frame centre
  function sym(b, y, halves, c) {
    for (var i = 0; i < halves.length; i++) if (halves[i]) b.span(y + i, CX - halves[i], CX + halves[i] - 1, c);
  }
  function flipSpans(spans) {
    return spans.map(function (s) { return s ? [FW - 1 - s[1], FW - 1 - s[0]] : s; });
  }

  // Light the upper-left edge of each part, shade the lower-right, shadow under overlaps, outline.
  function finish(b, noOutline) {
    var W = b.w, H = b.h, src = b.p, K = b.k, F = b.f, out = src.slice(), x, y, i, c, k, nb;
    function kid(px, py) { return (px < 0 || py < 0 || px >= W || py >= H || src[py * W + px] === null) ? 0 : K[py * W + px]; }
    function col(px, py) { return (px < 0 || py < 0 || px >= W || py >= H) ? null : src[py * W + px]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; c = src[i];
      if (c === null || F[i]) continue;
      k = K[i];
      var u = kid(x, y - 1), l = kid(x - 1, y), r = kid(x + 1, y), d = kid(x, y + 1);
      var lit = u < k || l < k, dark = r < k || d < k;
      if (u > k) c = shade(c, dark ? 0.72 : 0.84);
      else if (lit && !dark) c = light(c, 0.24);
      else if (dark && !lit) c = shade(c, 0.74);
      else if (!lit && !dark && (kid(x + 2, y) < k || kid(x, y + 2) < k)) c = shade(c, 0.9);
      out[i] = c;
    }
    if (!noOutline) {
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        if (src[y * W + x] !== null) continue;
        nb = col(x, y + 1);
        if (nb === null) nb = col(x + 1, y);
        if (nb === null) nb = col(x - 1, y);
        if (nb === null) nb = col(x, y - 1);
        if (nb !== null) out[y * W + x] = mix(shade(nb, 0.42), DARK, 0.55);
      }
    }
    b.p = out;
    return b;
  }

  function paint(ctx, b, ox, oy) {
    for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) {
      var c = b.p[y * b.w + x];
      if (c === null) continue;
      ctx.fillStyle = hexStr(c);
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }

  function newCanvas(w, h) {
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { cv: cv, ctx: ctx };
  }

  function crisp(tex) {
    if (tex && tex.setFilter && typeof Phaser !== 'undefined') tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  function safe(fn) {
    try { return fn.apply(null, Array.prototype.slice.call(arguments, 1)); }
    catch (e) { if (window.console) console.warn('[GW.Sprites]', e); return null; }
  }

  // ---------------------------------------------------------------- character set-up
  function palette(ch) {
    return {
      skin: ch.skin, skinD: shade(ch.skin, 0.82), blush: mix(ch.skin, 0xf2606e, 0.42), mouth: mix(shade(ch.skin, 0.6), 0xa83a44, 0.5),
      hair: ch.hair, hairD: shade(ch.hair, 0.7), hairL: light(ch.hair, 0.3),
      hat: ch.hat, hatD: shade(ch.hat, 0.72), hatL: light(ch.hat, 0.25),
      coat: ch.coat, coatD: shade(ch.coat, 0.74), coatL: light(ch.coat, 0.22),
      accent: ch.accent, accentD: shade(ch.accent, 0.74), accentL: light(ch.accent, 0.35),
      pants: ch.pants || shade(ch.coat, 0.6), shoe: ch.shoe || 0x5a3c2a,
      sleeve: ch.sleeve || ch.coat, hand: ch.glove || ch.skin,
      eye: DARK, white: WHITE
    };
  }

  function metrics(S) {
    var m = S.small ? { H: 13, T: 22, L: 28 } : S.mid ? { H: 10, T: 19, L: 26 } : { H: 9, T: 18, L: 26 };
    m.hw = S.wide ? 6 : 5;
    m.arm = S.small ? 4 : 5;
    return m;
  }

  function getPose(o) {
    var f = o.f | 0, a = o.anim, dir = o.dir || 'down';
    var p = { view: dir === 'up' ? 'back' : dir === 'down' ? 'front' : 'side', flip: dir === 'left', f: f, anim: a,
      bob: 0, seat: 0, liftL: 0, liftR: 0, armL: 0, armR: 0, sN: 0, sF: 0, lN: 0, lF: 0, aN: 0,
      modeL: 'down', modeR: 'down', wv: 0, blink: false, act: null, walk: a === 'walk' };
    if (a === 'idle') { p.bob = f === 1 ? 1 : 0; p.blink = f === 2; }
    else if (a === 'walk') {
      p.bob = [1, 0, 0, 1, 0, 0][f];
      if (p.view === 'side') {
        p.sN = [3, 1, -2, -3, -1, 2][f]; p.sF = -p.sN;
        p.lN = [0, 0, 0, 0, 2, 1][f]; p.lF = [0, 2, 1, 0, 0, 0][f];
        p.aN = [-2, -1, 1, 2, 1, -1][f];
      } else {
        p.liftR = [0, 2, 3, 0, 0, 0][f]; p.liftL = [0, 0, 0, 0, 2, 3][f];
        p.armL = [0, 1, 1, 0, -1, -1][f]; p.armR = -p.armL;
      }
    } else {
      p.view = 'front'; p.flip = false; p.act = a;
      if (a === 'sit') { p.seat = 3; p.bob = f; p.modeL = p.modeR = 'fwd'; }
      else if (a === 'read') { p.seat = 3; p.modeL = p.modeR = 'fwd'; }
      else if (a === 'sweep') { p.bob = f & 1; p.modeL = p.modeR = 'fwd'; }
      else if (a === 'water') { p.bob = f === 2 ? 1 : 0; p.modeR = 'out'; }
      else if (a === 'wave') { p.modeR = 'up'; p.wv = [0, 1, 0, -1][f]; }
    }
    return p;
  }

  // ---------------------------------------------------------------- legs
  function legCol(P, S, i, y, bot, L) {
    switch (S.legs) {
      case 'shorts': return y <= L + 1 ? P.pants : (y === bot ? WHITE : P.skin);
      case 'hose': return i ? P.accentD : P.pants;
      case 'greaves': return y === L + 2 ? METAL_L : STEEL;
      case 'boots': return y >= 30 ? P.shoe : P.pants;
      case 'sock': return y === bot ? P.accent : CREAM;
      default: return P.pants;
    }
  }

  function legsFB(b, P, S, m, p, L) {
    var lifts = [p.liftL, p.liftR], xs = [9, 14], i, y, bot;
    if (p.seat) {                                           // thighs toward the viewer, short shins
      for (i = 0; i < 2; i++) {
        var sx = m.small && p.f ? (i ? 1 : -1) : 0;
        if (S.legs !== 'robe') {
          b.part(); b.rect(xs[i] - (i ? 0 : 1), L, 4, 2, legCol(P, S, i, L, 99, L));
          b.part(); for (y = L + 2; y <= 32; y++) b.span(y, xs[i], xs[i] + 2, legCol(P, S, i, y + 2, 34, L - 3));
        }
        b.part(); b.rect(xs[i] - (i ? 0 : 1) + sx, 33, 4, 2, P.shoe);
      }
      return;
    }
    if (S.legs === 'robe') {
      for (i = 0; i < 2; i++) if (lifts[i] < 3) { b.part(); b.rect(xs[i], 33 - (lifts[i] ? 1 : 0), 3, 2 - (lifts[i] ? 1 : 0), P.shoe); }
      return;
    }
    b.part(); b.span(L, 9, 16, legCol(P, S, 0, L, 99, L));
    for (i = 0; i < 2; i++) {
      bot = 32 - lifts[i];
      b.part();
      for (y = L + 1; y <= bot; y++) b.span(y, xs[i], xs[i] + 2, legCol(P, S, i, y, bot, L));
      b.part(); b.rect(xs[i] - (i ? 0 : 1), 33 - lifts[i], 4, 2, P.shoe);
    }
  }

  function legSide(b, P, S, m, L, s, lift, far) {
    var top = L + 1, bot = 32 - lift, n = bot - top + 1, y, x, c;
    b.part();
    for (y = top; y <= bot; y++) {
      x = 12 + Math.round(s * (y - top + 1) / n);
      c = legCol(P, S, far ? 1 : 0, y, bot, L);
      b.span(y, x, x + 2, far ? shade(c, 0.8) : c);
    }
    b.part(); b.rect(12 + s, 33 - lift, 4, 2, far ? shade(P.shoe, 0.8) : P.shoe);
  }

  // ---------------------------------------------------------------- body
  function bodyFB(b, P, S, m, p, T, L) {
    var hw = m.hw, th = L - T, sway = p.liftR ? 1 : p.liftL ? -1 : 0, i, w, y;
    b.part();
    b.span(T, CX - hw + 1, CX + hw - 2, P.coat);
    b.rect(CX - hw, T + 1, hw * 2, th - 1, P.coat);
    if (S.body === 'robe' || S.body === 'dress') {
      var y0 = S.body === 'robe' ? L : L - 2, y1 = p.seat ? 32 : (S.body === 'robe' ? 32 : 30);
      for (y = y0, i = 0; y <= y1; y++, i++) {
        w = hw + (p.seat ? 1 : i < 1 ? 0 : i < 4 ? 1 : 2);
        var sx = (!p.seat && y >= y1 - 1) ? sway : 0;
        b.span(y, CX - w + sx, CX + w - 1 + sx, P.coat);
      }
    } else if (S.body === 'coat') {
      b.rect(CX - hw, L, hw * 2, p.seat ? 2 : 3, P.coat);
    }
  }

  function armFB(b, P, S, m, T, side, mode, dy, wv) {
    var hw = m.hw, xo = side < 0 ? CX - hw - 2 : CX + hw, xi = side < 0 ? xo + 1 : xo;
    var sl = P.sleeve, n = m.arm + dy, bare = S.bare ? 2 : 99, y, ox;
    b.part();
    if (mode === 'up') {
      b.rect(xo, T, 2, 2, sl);
      ox = xo + side;
      b.rect(ox, T - 3, 2, 3, bare < 9 ? P.skin : sl);
      b.part(); b.rect(ox + side * wv, T - 5, 2, 2, P.hand);
      return;
    }
    if (mode === 'out') {
      b.set(xi, T, sl);
      b.rect(side < 0 ? xo - 2 : xo, T + 1, 4, 2, sl);
      b.part(); b.rect(side < 0 ? xo - 4 : xo + 4, T + 1, 2, 2, P.hand);
      return;
    }
    b.set(xi, T, sl);
    if (mode === 'fwd') {
      for (y = 1; y <= 4; y++) b.span(T + y, xo, xo + 1, y > bare ? P.skin : sl);
      b.set(xo - side, T + 4, bare < 9 ? P.skin : sl); b.set(xo - side, T + 5, bare < 9 ? P.skin : sl);
      b.part(); b.rect(side < 0 ? xo + 2 : xo - 2, T + 4, 2, 2, P.hand);
      return;
    }
    for (y = 1; y <= n; y++) b.span(T + y, xo, xo + 1, y > bare ? P.skin : sl);
    if (S.puff) { b.rect(side < 0 ? xo - 1 : xo, T + 1, 3, 3, sl); b.px(side < 0 ? xo - 1 : xo + 2, T + 2, P.accent); b.px(xo + (side < 0 ? 0 : 1), T + 1, P.accent); b.px(xo + (side < 0 ? 0 : 1), T + 3, P.accent); }
    if (S.cuff) { b.rect(side < 0 ? xo - 1 : xo, T + n - 1, 3, 2, sl); b.hline(T + n, side < 0 ? xo - 1 : xo, side < 0 ? xo + 1 : xo + 2, P.accent); }
    b.part(); b.rect(xo, T + n + 1, 2, 2, P.hand);
  }

  // Clothing detail painted over torso and arms (front) or the back of the outfit.
  function outfitFB(b, ch, P, S, m, p, T, L, back) {
    var st = ch.style, hw = m.hw, x, y, i;
    switch (st) {
      case 'witch':
        b.part(); b.rows(T, [[7, 18], [6, 19], [6, 19]], P.hat);                       // capelet
        for (x = 6; x <= 19; x += 2) b.set(x, T + 3, P.hat);
        if (!back) {
          b.hline(T, 11, 14, CREAM); b.px(12, T + 1, CREAM); b.px(13, T + 1, CREAM); b.px(12, T + 1, P.accent);
          for (i = 0; i < 4; i++) b.px(11 + i, T + 4 + i, BROWN);                       // satchel strap
          b.part(); b.rect(15, T + 5, 4, 4, BROWN); b.hline(T + 5, 15, 18, WOOD_L); b.px(16, T + 7, P.accent);
          b.hline(L - 1, 8, 14, P.coatD);
        } else {
          for (i = 0; i < 4; i++) b.px(14 - i, T + 4 + i, BROWN);
          b.part(); b.rect(7, T + 5, 4, 4, BROWN); b.hline(T + 5, 7, 10, WOOD_L);
        }
        break;
      case 'hood':
        if (!back) { b.vline(12, T + 3, 32, P.accent); b.vline(13, T + 3, 32, P.accentD); }
        b.hline(L - 1, CX - hw, CX + hw - 1, CREAM_D);                                 // rope belt
        if (!back) { b.px(10, L, CREAM_D); b.px(10, L + 1, CREAM); b.px(10, L + 2, CREAM_D); }
        for (x = 6; x <= 19; x++) if (b.has(x, 32)) b.px(x, 32, P.accent);
        break;
      case 'sun':
        if (!back) {
          b.part(); b.rect(10, T + 3, 6, L - T, CREAM); b.span(T + 1, 10, 10, CREAM); b.span(T + 2, 10, 10, CREAM);
          b.span(T + 1, 15, 15, CREAM); b.span(T + 2, 15, 15, CREAM);
          b.hline(L - 2, 10, 15, CREAM_D); b.px(11, L, RED); b.px(11, L - 1, GREEN_D); b.px(14, L, P.accent);
          b.hline(T, 11, 14, P.skin);
        } else {
          b.vline(10, T + 1, T + 5, CREAM); b.vline(15, T + 1, T + 5, CREAM);
          b.hline(L - 2, 8, 17, CREAM); b.pxs([[11, L - 1], [14, L - 1], [12, L - 3], [13, L - 3], [11, L], [14, L]], CREAM);
        }
        for (x = 6; x <= 19; x++) if (b.has(x, 30) && !p.seat) b.px(x, 30, (x & 1) ? P.coatL : P.coatD);
        break;
      case 'knit':
        if (!back) {
          b.vline(12, T + 2, L + 2, P.coatD); b.px(13, T + 3, GOLD); b.px(13, T + 6, GOLD);
          b.pxs([[9, T + 5], [10, T + 5], [15, T + 5], [16, T + 5]], P.coatD);
        } else b.vline(12, L - 1, L + 2, P.coatD);
        b.hline(L - 2, CX - hw, CX + hw - 1, BROWN_D); if (!back) b.px(12, L - 2, GOLD);
        break;
      case 'cap':
        if (!back) {
          b.part(); b.rows(T, [[10, 15], [11, 14], [12, 13]], P.accent);
          b.px(9, T + 2, P.pants); b.px(9, T + 3, P.pants); b.px(16, T + 2, P.pants); b.px(16, T + 3, P.pants);
          b.hline(T + 4, 8, 17, P.pants); b.px(9, T + 4, GOLD); b.px(16, T + 4, GOLD);
        } else {
          b.part(); b.rect(9, T + 1, 8, 5, BROWN); b.hline(T + 1, 9, 16, WOOD_L); b.px(12, T + 3, GOLD); b.px(13, T + 3, GOLD);
          b.hline(T, 10, 15, P.accent);
        }
        break;
      case 'beret':
        b.hline(L - 2, CX - hw, CX + hw - 1, P.accentD);
        if (!back) {
          b.hline(T, 10, 15, WHITE); b.px(11, T + 1, WHITE); b.px(14, T + 1, WHITE);
          b.px(13, T + 2, P.accent); b.px(13, T + 4, P.accent); b.px(12, L - 2, P.accentL);
          b.vline(12, T + 2, L - 3, P.coatD);
          for (i = 0; i < 6; i++) b.px(16 - i, T + 1 + i, BROWN);                       // lute strap
        }
        break;
      case 'toque':
        if (!back) {
          b.part(); b.rect(10, T + 1, 6, 3, WHITE); b.rect(8, T + 4, 10, L - T, WHITE);
          b.hline(T + 4, 8, 17, CREAM_D); b.hline(L, 10, 15, CREAM_D); b.px(10, L + 1, CREAM_D); b.px(15, L + 1, CREAM_D);
          b.hline(T, 11, 14, P.skin); b.px(9, T + 1, WHITE); b.px(16, T + 1, WHITE);
        } else {
          for (i = 0; i < 4; i++) { b.px(9 + i, T + 1 + i, WHITE); b.px(16 - i, T + 1 + i, WHITE); }
          b.hline(T + 5, 7, 18, WHITE); b.pxs([[11, T + 6], [14, T + 6], [10, T + 7], [15, T + 7], [12, T + 4], [13, T + 4]], WHITE);
        }
        for (x = 5; x <= 20; x++) if (b.has(x, 30) && !p.seat) b.px(x, 30, P.coatD);
        break;
      case 'helm':
        b.part(); b.rows(T - 1, [[5, 8], [5, 8], [6, 8]], STEEL); b.rows(T - 1, [[17, 20], [17, 20], [17, 19]], STEEL);   // pauldrons
        b.px(6, T - 1, METAL_L); b.px(18, T - 1, METAL_L);
        if (!back) {
          b.part(); b.rect(10, T + 1, 6, L - T + 1, P.coat);                           // tabard
          b.hline(T, 9, 16, STEEL_D); b.px(12, T + 3, GOLD); b.px(13, T + 3, GOLD); b.px(12, T + 4, GOLD); b.px(13, T + 4, GOLD_D);
          b.px(11, T + 3, GOLD_D); b.px(14, T + 4, GOLD_D); b.px(12, T + 2, GOLD);
          b.hline(L - 2, 8, 17, BROWN_D); b.px(12, L - 2, GOLD); b.px(13, L - 2, GOLD);
          b.pxs([[10, L + 2], [12, L + 2], [14, L + 2]], P.coatD);
          b.pxs([[5, L - 2], [6, L - 2], [7, L - 2], [6, L - 3]], GOLD); b.vline(6, L - 1, L + 3, IRON_D);   // sword
        }
        break;
      case 'tall':
        if (!back) {
          b.hline(T, 10, 15, P.coatD); b.px(12, T, P.accent); b.px(13, T, P.accent); b.px(12, T + 1, P.accentD);
          b.pxs([[10, T + 4], [15, L + 2], [9, L + 3]], P.accent);
        } else b.pxs([[12, T + 3], [13, T + 3], [12, T + 4], [13, T + 4], [11, T + 3], [14, T + 4], [12, T + 2], [13, T + 5]], P.accent);
        b.hline(L - 1, CX - hw, CX + hw - 1, P.accent); if (!back) { b.px(10, L, P.accent); b.px(10, L + 1, P.accentD); }
        for (x = 5; x <= 20; x++) if (b.has(x, 32)) b.px(x, 32, (x & 1) ? P.accent : P.coatD);
        break;
      case 'souwester':
        if (!back) {
          b.vline(12, T + 1, L - 3, P.sleeve); b.vline(13, T + 1, L - 3, CREAM_D);
          b.hline(T + 4, 9, 10, P.coatD); b.hline(T + 4, 15, 16, P.coatD); b.px(15, T + 3, P.accent);
          b.hline(T, 10, 15, P.accent); b.px(12, T + 1, P.accent);
        } else {
          b.part(); b.rect(9, T + 2, 8, 5, WICKER);                                    // creel basket
          for (x = 9; x <= 16; x++) for (y = T + 2; y <= T + 6; y++) if ((x + y) & 1) b.px(x, y, WICKER_D);
          b.hline(T + 2, 9, 16, WOOD_L); b.px(8, T + 1, BROWN); b.px(17, T + 1, BROWN);
        }
        b.hline(L - 1, CX - hw, CX + hw - 1, BROWN_D);
        b.hline(29, 9, 11, P.pants); b.hline(29, 14, 16, P.pants);
        break;
    }
  }

  // Things worn on the back; drawn behind the body in front view, over it in back view.
  function backItems(b, ch, P, S, m, p, H, T, L, back) {
    var st = ch.style, sway = p.liftR ? 1 : p.liftL ? -1 : 0, i, x, y;
    if (st === 'witch' && !back) { b.part(); b.rect(6, H + 6, 14, T - H - 1, P.hairD); }
    if (st === 'helm') {
      b.part();                                                                         // cape
      for (y = T + 1, i = 0; y <= (p.seat ? 32 : L + 4); y++, i++) {
        var w = i < 3 ? 6 : i < 7 ? 7 : 8, sx = y >= L + 3 ? sway : 0;
        b.span(y, CX - w + sx, CX + w - 1 + sx, back ? P.accent : P.accentD);
      }
      if (back) {
        for (y = T + 3; y <= L + 4; y += 1) { b.px(9, y, P.accentD); b.px(15, y, P.accentD); }
        b.part(); b.rows(T, [[8, 17], [8, 17], [8, 17], [8, 17], [8, 17], [8, 17], [9, 16], [9, 16], [10, 15], [11, 14], [12, 13]], CREAM);   // shield
        b.rows(T + 1, [[9, 16], [9, 16], [9, 16], [9, 16], [9, 16], [10, 15], [10, 15], [11, 14], [12, 13]], P.coat);
        b.pxs([[12, T + 2], [13, T + 2], [11, T + 3], [14, T + 3], [12, T + 4], [13, T + 4], [12, T + 5], [13, T + 5], [12, T + 3], [13, T + 3]], GOLD);
        b.pxs([[12, T + 6], [13, T + 7]], GOLD_D);
      }
    }
    if (st === 'beret') {
      if (back) {
        b.part(); b.line(13, T + 4, 19, T - 3, WOOD_D); b.line(14, T + 4, 20, T - 3, WOOD);
        b.pxs([[20, T - 4], [21, T - 4], [21, T - 3]], WOOD_D); b.px(22, T - 4, METAL_L); b.px(21, T - 5, METAL_L);
        b.part(); b.rows(T + 2, [[8, 12], [7, 13], [6, 14], [6, 14], [6, 14], [7, 13], [8, 12]], WOOD_L);
        b.pxs([[10, T + 4], [11, T + 4], [10, T + 5], [11, T + 5]], DARK); b.hline(T + 7, 9, 12, WOOD_D);
        b.px(12, T + 3, CREAM); b.px(13, T + 2, CREAM);
      } else {
        b.part(); b.line(17, T + 1, 21, T - 4, WOOD); b.line(18, T + 1, 22, T - 4, WOOD_D);
        b.pxs([[22, T - 5], [23, T - 5]], WOOD_D); b.px(21, T - 6, METAL_L); b.px(23, T - 6, METAL_L);
        b.part(); b.rows(T + 4, [[4, 7], [3, 7], [3, 7], [3, 7], [4, 7]], WOOD_L);
      }
    }
  }

  // ---------------------------------------------------------------- head, face, hair
  function headSkin(b, P, H, side) {
    b.part();
    if (side) {
      b.rows(H + 1, [[9, 17], [8, 18], [8, 18], [8, 18], [8, 18], [8, 18], [9, 17], [11, 16]], P.skin);
      b.set(19, H + 5, P.skin);
    } else sym(b, H + 1, [5, 6, 6, 6, 6, 6, 5, 4], P.skin);
  }

  function faceFront(b, P, S, H, p) {
    var ey = H + 4, down = p.act === 'read', smile = p.act === 'wave';
    [9, 15].forEach(function (x, i) {
      var ex = i ? x : x + 1;                                     // pupils sit toward the nose
      if (S.glasses) {
        b.px(x, ey, 0xdff2ff); b.px(x + 1, ey, 0xdff2ff); b.px(x, ey + 1, 0xc6e4fa); b.px(x + 1, ey + 1, 0xc6e4fa);
        if (S.glasses === 2) {
          b.hline(ey - 1, x, x + 1, 0x6a5078); b.hline(ey + 2, x, x + 1, 0x6a5078); b.vline(x - 1, ey, ey + 1, 0x6a5078); b.vline(x + 2, ey, ey + 1, 0x6a5078);
        } else { b.hline(ey + 2, x, x + 1, GOLD_D); b.px(x - 1, ey + 1, GOLD_D); b.px(x + 2, ey + 1, GOLD_D); }
      }
      if (p.blink || down) { b.px(x, ey + 1, P.eye); b.px(x + 1, ey + 1, P.eye); return; }
      if (S.glasses) { b.px(ex, ey, P.eye); b.px(ex, ey + 1, P.eye); return; }
      b.px(x, ey, P.eye); b.px(x + 1, ey, P.eye); b.px(x, ey + 1, P.eye); b.px(x + 1, ey + 1, P.eye);
      b.px(i ? x + 1 : x, ey, mix(P.eye, 0x7a5a8a, 0.6)); b.px(x, ey, WHITE);
    });
    if (S.glasses) { b.px(12, ey, S.glasses === 2 ? 0x6a5078 : GOLD_D); b.px(13, ey, S.glasses === 2 ? 0x6a5078 : GOLD_D); }
    if (S.glasses !== 2) b.pxs([[8, ey + 2], [17, ey + 2]], P.blush);
    else b.pxs([[9, ey + 3], [16, ey + 3]], P.blush);
    if (!S.glasses) b.pxs([[9, ey + 2], [16, ey + 2]], P.blush);
    if (smile) { b.px(11, ey + 3, P.mouth); b.px(12, ey + 3, 0x8a2a3a); b.px(13, ey + 3, 0x8a2a3a); b.px(14, ey + 3, P.mouth); }
    else { b.px(12, ey + 3, P.mouth); b.px(13, ey + 3, P.mouth); }
    b.px(12, ey + 1, mix(P.skin, P.skinD, 0.5));
    if (S.stache) { b.hline(ey + 3, 10, 15, P.hair); b.px(9, ey + 4, P.hair); b.px(16, ey + 4, P.hair); b.px(12, ey + 2, P.blush); b.px(13, ey + 2, P.blush); }
    if (S.beard === 1) {                                           // long white beard
      b.part(); b.rows(ey + 3, [[8, 17], [8, 17], [9, 16], [9, 16], [10, 15], [11, 14]], P.hair);
      b.px(12, ey + 3, P.mouth); b.px(13, ey + 3, P.mouth); b.pxs([[10, ey + 5], [14, ey + 6], [12, ey + 7]], P.hairD);
    } else if (S.beard === 2) {                                    // bushy beard
      b.part(); b.rows(ey + 2, [[7, 8], [7, 18], [7, 18], [8, 17], [9, 16], [10, 15]], P.hair); b.span(ey + 2, 17, 18, P.hair);
      b.px(12, ey + 2, P.blush); b.px(13, ey + 2, P.blush); b.px(12, ey + 3, P.hairD); b.px(13, ey + 3, P.hairD);
      b.pxs([[9, ey + 4], [15, ey + 5], [11, ey + 6]], P.hairD);
    }
  }

  function faceSide(b, P, S, H, p) {
    var ey = H + 4;
    if (S.glasses) {
      b.px(16, ey, 0xdff2ff); b.px(17, ey, 0xdff2ff); b.px(16, ey + 1, 0xc6e4fa); b.px(17, ey + 1, 0xc6e4fa);
      b.hline(ey + 2, 16, 17, GOLD_D); b.px(15, ey + 1, GOLD_D); b.px(18, ey + 1, GOLD_D);
      if (S.glasses === 2) { b.hline(ey - 1, 16, 17, 0x6a5078); b.hline(ey + 2, 16, 17, 0x6a5078); b.vline(15, ey, ey + 1, 0x6a5078); b.vline(18, ey, ey + 1, 0x6a5078); }
      b.hline(ey, 13, 14, S.glasses === 2 ? 0x6a5078 : GOLD_D);
    }
    if (p.blink) b.px(17, ey + 1, P.eye);
    else { b.px(17, ey, P.eye); b.px(17, ey + 1, P.eye); if (!S.glasses) { b.px(16, ey + 1, P.eye); b.px(16, ey, WHITE); } }
    b.px(15, ey + 2, P.blush); if (!S.glasses) b.px(14, ey + 2, P.blush);
    b.px(13, ey + 1, P.skinD); b.px(18, ey + 3, P.mouth);
    if (S.stache) { b.hline(ey + 3, 16, 19, P.hair); b.px(16, ey + 4, P.hair); }
    if (S.beard === 1) {
      b.part(); b.rows(ey + 3, [[14, 19], [13, 19], [13, 19], [14, 18], [15, 18], [16, 17]], P.hair); b.px(15, ey + 5, P.hairD);
    } else if (S.beard === 2) {
      b.part(); b.rows(ey + 2, [[12, 14], [12, 19], [12, 19], [13, 19], [14, 18], [15, 17]], P.hair); b.px(15, ey + 4, P.hairD); b.px(17, ey + 5, P.hairD);
    }
  }

  function hair(b, P, S, m, p, H, T) {
    var k = S.hair, v = p.view, c = P.hair, y, sw = p.walk ? [0, 1, 1, 0, -1, -1][p.f] : 0;
    if (k === 'none') return;
    b.part();
    if (v === 'front') {
      sym(b, H - 1, [4, 5, 6, 6], c);
      b.rows(H + 3, [[7, 9]], c); b.span(H + 3, 13, 14, c); b.span(H + 3, 17, 18, c);
      b.span(H + 4, 7, 7, c); b.span(H + 4, 18, 18, c); b.span(H + 5, 7, 7, c); b.span(H + 5, 18, 18, c);
      if (k === 'long') { b.rect(6, H + 4, 2, T - H + 1, c); b.rect(18, H + 4, 2, T - H + 1, c); b.set(6, T + 5, c); b.set(19, T + 5, c); b.px(6, H + 7, P.hairL); b.px(18, H + 9, P.hairL); }
      if (k === 'braid') { b.part(); b.rect(6, H + 6, 2, T - H, c); b.px(6, H + 8, P.hairD); b.px(7, H + 10, P.hairD); b.px(6, H + 12, P.hairD); b.part(); b.rect(6, T + 6, 2, 1, P.accent); b.rect(6, T + 7, 2, 2, c); }
      if (k === 'pig') { b.part(); b.rows(H + 4, [[4, 6], [3, 6], [3, 6], [3, 5], [4, 5]], c); b.rows(H + 4, [[19, 21], [19, 22], [19, 22], [20, 22], [20, 21]], c); b.px(6, H + 4, P.accent); b.px(19, H + 4, P.accent); }
      if (k === 'curly') { b.rows(H + 3, [[6, 8], [6, 7], [6, 8], [6, 7], [7, 7]], c); b.rows(H + 3, [[17, 19], [18, 19], [17, 19], [18, 19], [18, 18]], c); b.px(19, H + 7, GOLD); }
      if (k === 'bob') { b.rect(6, H + 2, 2, 6, c); b.rect(18, H + 2, 2, 6, c); b.span(H + 3, 7, 18, c); b.px(11, H + 3, P.skin); b.px(15, H + 3, P.skin); b.px(8, H + 4, c); b.px(17, H + 4, c); }
      if (k === 'bun') { b.span(H + 6, 7, 7, c); b.span(H + 6, 18, 18, c); b.px(10, H + 3, c); }
    } else if (v === 'back') {
      sym(b, H - 1, [4, 5, 6, 6, 6, 6, 6, 6, 5], c);
      b.pxs([[9, H + 3], [9, H + 4], [13, H + 5], [13, H + 6], [16, H + 3], [16, H + 4], [11, H + 7]], P.hairD);
      if (k === 'long') { sym(b, H + 7, [7, 7, 7, 7, 7, 7, 6, 6, 5], c); b.pxs([[9, H + 9], [9, H + 10], [9, H + 11], [13, H + 10], [13, H + 11], [13, H + 12], [16, H + 9], [16, H + 10], [16, H + 13]], P.hairD); }
      if (k === 'braid') { b.part(); b.rect(12, H + 8, 2, T - H - 1, c); b.pxs([[12, H + 10], [13, H + 12], [12, H + 14], [13, H + 16]], P.hairD); b.part(); b.rect(12, T + 7, 2, 1, P.accent); b.rect(12, T + 8, 2, 2, c); }
      if (k === 'pig') { b.part(); b.rows(H + 4, [[4, 6], [3, 6], [3, 6], [3, 5], [4, 5]], c); b.rows(H + 4, [[19, 21], [19, 22], [19, 22], [20, 22], [20, 21]], c); b.px(6, H + 4, P.accent); b.px(19, H + 4, P.accent); }
      if (k === 'curly') { sym(b, H + 7, [7, 6], c); b.px(6, H + 5, c); b.px(19, H + 5, c); b.px(6, H + 7, c); b.px(19, H + 7, c); }
      if (k === 'bob') { sym(b, H + 2, [7, 7, 7, 7, 7, 7, 6], c); b.pxs([[8, H + 4], [8, H + 5], [8, H + 6], [11, H + 5], [11, H + 6], [11, H + 7], [14, H + 4], [14, H + 5], [17, H + 5], [17, H + 6], [17, H + 7]], P.hairD); b.pxs([[9, H + 3], [10, H + 3], [12, H + 3]], P.hairL); }
      if (k === 'bun') { b.part(); sym(b, H + 5, [2, 3, 3, 2], P.hairL); b.px(12, H + 7, P.hairD); b.px(11, H + 5, P.accent); b.px(14, H + 5, P.accent); }
    } else {
      b.rows(H - 1, [[10, 16], [9, 17], [8, 18], [8, 18], [8, 15], [8, 13], [8, 12], [8, 12], [9, 12]], c);
      b.span(H + 3, 17, 18, c);
      if (k === 'long') { b.rows(H + 4, [[7, 12], [6, 12], [6, 12], [6, 12], [6, 12], [6 - sw, 11], [6 - sw, 11], [6 - sw, 10], [6 - sw, 10], [6 - sw, 10], [7 - sw, 10], [7 - sw, 9]], c); b.pxs([[8, H + 6], [8, H + 7], [8, H + 8], [10, H + 10], [10, H + 11]], P.hairD); }
      if (k === 'braid') { b.part(); b.rect(8 - (sw > 0 ? 1 : 0), H + 8, 2, T - H - 1, c); b.pxs([[8, H + 10], [9, H + 12], [8, H + 14]], P.hairD); b.part(); b.rect(8 - sw, T + 7, 2, 1, P.accent); b.rect(8 - sw, T + 8, 2, 2, c); }
      if (k === 'pig') { b.part(); b.rows(H + 4, [[5, 8], [4, 8], [4 - (sw > 0 ? 1 : 0), 8], [4 - (sw > 0 ? 1 : 0), 7], [5, 6]], c); b.px(8, H + 4, P.accent); }
      if (k === 'curly') { b.rows(H + 5, [[7, 12], [8, 12], [7, 12], [7, 12], [8, 11]], c); b.px(13, H + 7, GOLD); }
      if (k === 'bob') { b.rows(H + 2, [[7, 18], [7, 15], [7, 14], [7, 13], [7, 13], [7, 13], [8, 13]], c); b.px(17, H + 3, c); }
      if (k === 'bun') { b.part(); b.rows(H + 5, [[6, 8], [5, 9], [5, 9], [6, 8]], P.hairL); b.px(9, H + 5, P.accent); }
    }
  }

  // ---------------------------------------------------------------- hats
  function hat(b, ch, P, S, p, H) {
    var st = ch.style, v = p.view, side = v === 'side', back = v === 'back', c = P.hat, x, y, i;
    var F = function (spans) { return (side || back) ? flipSpans(spans) : spans; };   // tips trail behind
    switch (st) {
      case 'witch':
        b.part(); b.rows(H + 1, [[4, 21], [3, 22]], c); b.set(2, H + 3, c); b.set(23, H + 3, c);
        b.part(); b.rows(H - 8, F([[15, 18], [13, 17], [12, 16], [11, 15], [10, 15], [10, 16], [9, 16], [9, 17], [8, 17]]), c);
        b.hline(H, 8, 17, P.accent); b.hline(H - 1, 9, 16, P.accentD);
        if (!back) { b.px(side ? 16 : 12, H, WHITE); b.px(side ? 17 : 13, H, P.accentL); b.px(side ? 16 : 12, H - 1, P.accentL); b.px(side ? 17 : 13, H - 1, GOLD_D); }
        b.px((side || back) ? 14 : 11, H - 4, P.hatL); b.px((side || back) ? 13 : 12, H - 3, P.hatL);
        break;
      case 'hood':
        b.part();
        if (side) {
          b.rows(H - 2, [[9, 15], [7, 17], [6, 18], [6, 19], [6, 19], [6, 13], [6, 12], [5, 12], [5, 12], [5, 12], [4, 13], [4, 14], [5, 12], [6, 10]], c);
          b.vline(14, H + 3, H + 4, P.hatD); b.vline(13, H + 4, H + 8, P.hatD);
          b.hline(H + 2, 14, 19, P.accent);
        } else if (back) {
          sym(b, H - 2, [3, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5, 4, 3, 2, 1], c);
          b.pxs([[12, H + 2], [12, H + 3], [13, H + 5], [13, H + 6], [12, H + 8], [12, H + 9], [13, H + 11], [13, H + 12]], P.hatD);
        } else {
          sym(b, H - 2, [3, 5, 6, 7, 7], c);
          b.rows(H + 3, [[6, 7], [6, 7], [6, 6], [6, 6], [6, 7], [6, 8]], c);
          b.rows(H + 3, [[18, 19], [18, 19], [19, 19], [19, 19], [18, 19], [17, 19]], c);
          b.hline(H + 2, 8, 17, P.accent); b.px(7, H + 3, P.accent); b.px(18, H + 3, P.accent);
          b.hline(H + 3, 9, 16, P.hair); b.pxs([[8, H + 3], [17, H + 3], [8, H + 4], [17, H + 4]], P.hair);
        }
        break;
      case 'sun':
        b.part(); b.rows(H + 1, [[2, 23], [3, 22]], c);
        for (x = 3; x <= 22; x += 3) b.px(x, H + 1, STRAW_D);
        b.part(); sym(b, H - 3, [4, 5, 5, 5], c);
        b.hline(H, 8, 17, P.accent); b.px(side ? 9 : 16, H - 1, RED); b.px(side ? 8 : 17, H, RED); b.px(side ? 9 : 16, H, 0xf6a0b0);
        b.pxs([[10, H - 2], [13, H - 1], [15, H - 2]], STRAW_D);
        break;
      case 'crown':                                                                       // v35: a gold crown, five points, the blue stone in front
        b.part(); b.rows(H - 1, [[8, 17], [8, 17]], GOLD); b.hline(H, 8, 17, GOLD_D);
        [8, 10, 12, 13, 15, 17].forEach(function (cx, k) { b.px(cx, H - 2, GOLD); if (k !== 2 && k !== 3) b.px(cx, H - 3, GOLD); });
        b.px(12, H - 4, GOLD); b.px(13, H - 4, GOLD); b.px(12, H - 5, GOLD_D);
        if (!back) { b.px(side ? 15 : 12, H - 1, 0x3a7ae0); b.px(side ? 16 : 13, H - 1, 0x2a5ab8); b.px(side ? 15 : 12, H - 2, 0x8ab8f8); }
        break;
      case 'knit':
        b.part(); sym(b, H - 3, [3, 5, 6], c);
        for (x = 8; x <= 17; x += 3) { b.px(x, H - 2, P.hatD); b.px(x + 1, H - 1, P.hatD); }
        b.part(); sym(b, H, [6, 6], P.hatL);
        for (x = 7; x <= 18; x += 2) b.px(x, H + 1, P.hat);
        b.part(); sym(b, H - 6, [1, 2, 2], CREAM); b.px(12, H - 5, WHITE);
        break;
      case 'cap':
        b.part(); sym(b, H - 2, [4, 5, 6, 6], c);
        b.px(12, H - 3, P.accent); b.px(13, H - 3, P.accent);
        b.pxs([[10, H - 1], [10, H], [15, H - 1], [15, H]], P.hatD);
        if (side) { b.part(); b.rows(H + 1, [[17, 21], [16, 22]], P.hatD); }
        else if (!back) { b.part(); b.rows(H + 2, [[6, 19]], P.hatD); b.px(7, H + 3, P.hatD); b.px(18, H + 3, P.hatD); }
        else { b.hline(H + 1, 10, 15, P.hatD); b.px(12, H + 1, P.hair); b.px(13, H + 1, P.hair); }
        break;
      case 'beret':
        b.part(); b.rows(H - 3, F([[10, 16], [8, 18], [6, 19], [5, 19], [5, 18], [5, 7]]), c);
        b.hline(H + 1, 8, 18, P.hatD); b.px(13, H - 4, P.hatD);
        i = (side || back) ? -1 : 1; x = (side || back) ? 8 : 17;
        b.pxs([[x, H - 2], [x + i, H - 3], [x + i * 2, H - 4], [x + i * 3, H - 5], [x + i * 3, H - 6], [x + i * 2, H - 3], [x + i * 3, H - 4]], P.accent);
        b.pxs([[x + i * 4, H - 6], [x + i * 4, H - 7], [x + i * 4, H - 5]], P.accentL); b.px(x + i * 2, H - 5, P.accentD);
        break;
      case 'toque':
        b.part(); b.rows(H - 6, [[8, 11], [6, 19], [5, 20], [5, 20], [6, 19]], c); b.span(H - 6, 13, 17, c);
        b.pxs([[9, H - 4], [9, H - 3], [14, H - 5], [14, H - 4], [17, H - 3], [12, H - 2]], CREAM_D);
        b.part(); sym(b, H - 1, [6, 6, 6], CREAM); b.hline(H + 1, 7, 18, CREAM_D);
        break;
      case 'helm':
        b.part();
        if (back) { sym(b, H - 2, [4, 5, 6, 6, 6, 6, 6, 6, 6, 5], STEEL); b.hline(H + 2, 7, 18, GOLD_D); b.pxs([[9, H + 5], [12, H + 5], [15, H + 5], [9, H + 7], [12, H + 7], [15, H + 7]], STEEL_D); }
        else if (side) {
          b.rows(H - 2, [[10, 16], [9, 17], [8, 18], [8, 18], [8, 19], [8, 14], [8, 13], [8, 13], [8, 13], [9, 13]], STEEL);
          b.hline(H + 2, 8, 19, GOLD); b.px(11, H + 5, STEEL_D); b.px(11, H + 7, STEEL_D); b.vline(14, H + 3, H + 4, STEEL_D);
        } else {
          sym(b, H - 2, [4, 5, 6, 6, 6], STEEL);
          b.rows(H + 3, [[7, 8], [7, 8], [7, 8], [7, 8], [8, 9]], STEEL); b.rows(H + 3, [[17, 18], [17, 18], [17, 18], [17, 18], [16, 17]], STEEL);
          b.hline(H + 2, 7, 18, GOLD); b.px(12, H + 3, STEEL); b.px(13, H + 3, STEEL_D); b.hline(H + 3, 9, 11, P.hair); b.hline(H + 3, 14, 16, P.hair);
        }
        b.pxs([[10, H - 1], [11, H - 1], [10, H]], METAL_L);
        b.part();
        if (side) b.rows(H - 6, [[9, 14], [6, 14], [5, 13], [4, 12], [4, 9], [4, 7], [4, 6], [5, 6]], P.accent);
        else if (back) { sym(b, H - 6, [1, 2, 2, 2, 2, 2, 2, 2, 2, 1], P.accent); b.pxs([[12, H - 3], [13, H - 1], [12, H + 1]], P.accentD); }
        else { sym(b, H - 6, [1, 2, 2, 2], P.accent); b.px(14, H - 4, P.accent); b.px(13, H - 4, P.accentD); }
        break;
      case 'tall':
        b.part(); b.rows(H - 9, F([[13, 16], [12, 15], [11, 14], [11, 14], [10, 15], [10, 15], [9, 16], [9, 16], [8, 17]]), c);
        x = (side || back) ? 8 : 17;
        b.pxs([[x, H - 9], [x - 1, H - 8], [x + 1, H - 8], [x, H - 7]], P.accent); b.px(x, H - 8, WHITE);
        b.pxs([[12, H - 4], [14, H - 2], [10, H - 1], [13, H - 6]], P.accent); b.pxs([[15, H - 4], [11, H - 3]], P.hatL);
        b.part(); sym(b, H, [6, 6], CREAM); b.hline(H + 1, 7, 18, P.accent); b.pxs([[9, H], [12, H], [15, H], [18, H]], CREAM_D);
        break;
      case 'souwester':
        b.part();
        if (back) b.rows(H + 1, [[5, 20], [5, 20], [6, 19], [7, 18]], c);
        else if (side) { b.rows(H + 1, [[5, 20], [4, 22], [4, 7]], c); }
        else b.rows(H + 1, [[5, 20], [4, 21]], c);
        b.part(); sym(b, H - 2, [4, 5, 6], c); b.hline(H, 7, 18, P.hatD); b.pxs([[10, H - 1], [11, H - 2]], P.hatL);
        break;
    }
  }

  // Scarf of the lantern-keeper: wraps the chin, long tail trails.
  function scarf(b, P, p, T) {
    var f = p.f, v = p.view, t = p.walk ? [0, 1, 2, 1, 0, -1][f] : 0, y;
    b.part();
    if (v === 'side') {
      b.rows(T - 1, [[9, 17], [10, 17]], P.accent); b.px(12, T - 1, P.accentD); b.px(15, T, P.accentD);
      b.part();
      if (p.walk) { y = T + (t > 0 ? -1 : 0); b.rows(y, [[6, 9], [4, 7], [3, 5]], P.accent); b.px(6, y + 1, P.accentD); b.px(3, y + 2 + (t < 0 ? 1 : 0), P.accent); b.px(4, y + 3, P.accentD); }
      else { b.rect(8, T + 1, 2, 8, P.accent); b.px(8, T + 4, P.accentD); b.px(9, T + 7, P.accentD); b.px(8, T + 9, P.accentD); }
    } else {
      b.rows(T - 1, [[8, 17], [8, 17]], P.accent);
      b.pxs([[10, T - 1], [13, T], [15, T - 1]], P.accentD);
      b.part();
      var x = v === 'back' ? 14 : 9;
      for (y = T + 1; y <= T + 8; y++) b.span(y, x + (y > T + 5 ? (t > 0 ? -1 : t < 0 ? 1 : 0) : 0), x + 1 + (y > T + 5 ? (t > 0 ? -1 : t < 0 ? 1 : 0) : 0), P.accent);
      b.px(x, T + 3, P.accentD); b.px(x + 1, T + 3, P.accentD); b.px(x, T + 6, P.accentD); b.px(x + 1, T + 6, P.accentD);
    }
  }

  // ---------------------------------------------------------------- carried items and tools
  function lanternAt(b, x, y, f) {
    var g = mix(GLASS, GLOW, [0.1, 0.5, 0.25, 0.6, 0.2, 0.45][f % 6]);
    b.part(); b.px(x + 2, y, IRON_L); b.px(x + 2, y + 1, IRON);
    b.span(y + 2, x, x + 4, IRON); b.span(y + 7, x, x + 4, IRON); b.rect(x, y + 3, 1, 4, IRON_D); b.rect(x + 4, y + 3, 1, 4, IRON_D);
    for (var j = 3; j <= 6; j++) for (var i = 1; i <= 3; i++) b.px(x + i, y + j, (i === 2 && j > 3 && j < 6) ? GLOW : g);
    b.px(x + 2, y + 5, WHITE);
  }

  function heldFB(b, ch, P, S, m, p, H, T, L, back) {
    var st = ch.style, X = back ? function (x) { return FW - 1 - x; } : function (x) { return x; };
    var hy = T + m.arm + 1 + (back ? p.armL : p.armR), i, y;
    if (st === 'knit') lanternAt(b, back ? 3 : 18, hy + 1, p.f);
    if (st === 'tall') {
      b.part(); for (y = H - 1; y <= 34; y++) b.set(X(20), y, (y & 3) === 1 ? WOOD_D : WOOD);
      b.pxs([[X(19), H - 1], [X(21), H - 1], [X(19), H - 2], [X(21), H - 2]], WOOD_D);
      b.pxs([[X(20), H - 5], [X(19), H - 4], [X(21), H - 4], [X(19), H - 3], [X(21), H - 3], [X(20), H - 2], [X(20), H - 3]], P.accent);
      b.px(X(20), H - 4, WHITE); b.px(back ? X(21) : X(19), H - 4, P.accentL);
      b.part(); b.rect(back ? 5 : 19, hy, 2, 2, P.hand);
    }
    if (st === 'hood' && !back) {
      b.part(); b.rect(14, T + 3, 5, 6, 0xa0423a); b.vline(18, T + 4, T + 7, PAGE); b.px(15, T + 5, GOLD); b.px(16, T + 5, GOLD); b.px(15, T + 6, GOLD);
      b.part(); b.rect(13, T + 6, 2, 2, P.hand);
    }
    if (st === 'sun' && !back) {
      b.vline(20, hy - 2, hy + 1, GREEN_D); b.px(21, hy - 1, GREEN); b.pxs([[19, hy - 4], [20, hy - 4], [21, hy - 4], [19, hy - 3], [20, hy - 3], [21, hy - 3]], RED); b.px(20, hy - 5, RED); b.px(19, hy - 4, 0xf48a80);
    }
    if (st === 'toque') {
      var bx = back ? 2 : 18;
      b.part(); b.rows(hy + 1, [[bx, bx + 5], [bx, bx + 5], [bx, bx + 5], [bx + 1, bx + 4]], WICKER);
      for (i = 0; i < 6; i++) { b.px(bx + i, hy + 1 + (i & 1), WICKER_D); b.px(bx + i, hy + 3, WICKER_D); }
      b.part(); b.rows(hy - 1, [[bx + 1, bx + 4], [bx, bx + 5]], BREAD); b.px(bx + 1, hy - 1, BREAD_L); b.px(bx + 3, hy - 1, BREAD_L);
      b.part(); b.line(bx + 4, hy - 1, bx + 5, hy - 5, BREAD); b.px(bx + 5, hy - 3, BREAD_L);
    }
    if (st === 'souwester') {
      var rx = back ? 6 : 19, tx = back ? 1 : 24, sw = p.walk ? (p.f % 3 === 1 ? 1 : 0) : 0;
      b.part(); b.line(rx, hy + 2, back ? 3 : 22, 3, WOOD_D); b.px(back ? 2 : 23, 2, WOOD_D);
      for (y = 3; y <= 6 + sw; y++) b.px(tx, y, 0xe8eef4);
      b.part(); b.rect(tx, 7 + sw, 1, 1, RED); b.rect(tx, 8 + sw, 1, 1, WHITE);
      b.part(); b.rect(rx - (back ? 1 : 0), hy, 2, 2, P.hand);
    }
  }

  function heldSide(b, ch, P, S, m, p, H, T, L) {
    var st = ch.style, y, i, hy = T + m.arm + 1;
    if (st === 'knit') lanternAt(b, 16, T + 6, p.f);
    if (st === 'tall') {
      b.part(); for (y = H - 1; y <= 34; y++) b.set(18, y, (y & 3) === 1 ? WOOD_D : WOOD);
      b.pxs([[17, H - 1], [19, H - 1], [17, H - 2], [19, H - 2]], WOOD_D);
      b.pxs([[18, H - 5], [17, H - 4], [19, H - 4], [17, H - 3], [19, H - 3], [18, H - 2], [18, H - 3]], P.accent); b.px(18, H - 4, WHITE);
      b.part(); b.rect(17, T + 4, 2, 2, P.hand);
    }
    if (st === 'hood') { b.part(); b.rect(15, T + 3, 4, 5, 0xa0423a); b.vline(18, T + 4, T + 6, PAGE); b.px(16, T + 5, GOLD); b.part(); b.rect(15, T + 5, 2, 2, P.hand); }
    if (st === 'sun') { b.vline(19, T + 1, T + 4, GREEN_D); b.pxs([[18, T - 1], [19, T - 1], [20, T - 1], [18, T], [19, T], [20, T], [19, T - 2]], RED); b.px(18, T - 1, 0xf48a80); }
    if (st === 'toque') {
      b.part(); b.rows(T + 6, [[14, 19], [14, 19], [14, 19], [15, 18]], WICKER);
      for (i = 0; i < 6; i++) { b.px(14 + i, T + 6 + (i & 1), WICKER_D); b.px(14 + i, T + 8, WICKER_D); }
      b.part(); b.rows(T + 4, [[15, 18], [14, 19]], BREAD); b.px(15, T + 4, BREAD_L); b.px(17, T + 4, BREAD_L);
      b.part(); b.line(18, T + 4, 20, T, BREAD); b.px(19, T + 2, BREAD_L);
    }
    if (st === 'souwester') { b.part(); b.rect(16, T + 4, 2, 2, P.hand); }
  }

  function tools(b, P, p, T, L) {
    var f = p.f, a = p.act, i, x, y;
    if (a === 'read') {
      var by = T + 3 + (f ? 0 : 0);
      b.part(); b.rect(8, by + 1, 10, 4, 0x9a4a3a);
      b.part(); b.rect(8, by, 5, 4, PAGE); b.rect(13, by, 5, 4, PAGE);
      b.vline(12, by, by + 3, CREAM_D); b.vline(13, by, by + 3, WHITE);
      b.pxs([[9, by + 1], [10, by + 1], [9, by + 2], [11, by + 2], [14, by + 1], [15, by + 1], [16, by + 2], [15, by + 2]], 0xa89a84);
      if (f) { b.px(13, by - 1, PAGE); b.px(14, by - 2, PAGE); b.px(14, by - 1, CREAM_D); }
      b.part(); b.rect(7, by + 2, 2, 2, P.hand); b.rect(17, by + 2, 2, 2, P.hand);
    } else if (a === 'sweep') {
      var sx = [-2, 0, 2, 0][f];
      b.part(); b.line(18, T, 8 + sx, 30, WOOD); b.line(19, T, 9 + sx, 30, WOOD_D);
      b.part(); b.rows(30, [[6 + sx, 10 + sx], [5 + sx, 11 + sx], [4 + sx, 11 + sx], [4 + sx, 12 + sx], [3 + sx, 12 + sx]], STRAW);
      b.hline(30, 6 + sx, 10 + sx, RED);
      for (x = 4; x <= 12; x += 2) { b.px(x + sx, 33, STRAW_D); b.px(x + sx, 34, STRAW_D); }
      b.part(); b.rect(15, T + 4, 2, 2, P.hand); b.rect(12 + (sx >> 1), T + 9, 2, 2, P.hand);
      if (f & 1) { b.px(2 + f, 31, CREAM); b.px(1 + f, 29, CREAM_D); }
    } else if (a === 'water') {
      var t = f === 2 ? 1 : 0;
      b.part(); b.rect(18, T + 4 + t, 5, 5, P.accent); b.hline(T + 4 + t, 18, 22, P.accentL); b.hline(T + 8 + t, 18, 22, P.accentD);
      b.part(); b.line(22, T + 6 + t, 24, T + 4 + t, P.accentD); b.px(24, T + 3 + t, P.accentL); b.px(24, T + 5 + t, P.accentD);
      b.pxs([[19, T + 3 + t], [20, T + 2 + t], [21, T + 3 + t]], IRON_L);
      for (i = 0; i < 3; i++) { y = T + 7 + ((i * 4 + f * 2) % 11); if (y < 34) { b.px(24, y, WATER); b.px(24, y + 1, 0xd8f2ff); } }
      if (f & 1) { b.px(23, 33, WATER); } else b.px(22, 34, 0xd8f2ff);
    }
  }

  // ---------------------------------------------------------------- full figure
  function drawFB(b, ch, P, S, m, p) {
    var back = p.view === 'back', d = p.bob + p.seat, H = m.H + d, T = m.T + d, L = m.L + d;
    if (!back) backItems(b, ch, P, S, m, p, H, T, L, false);
    legsFB(b, P, S, m, p, L);
    bodyFB(b, P, S, m, p, T, L);
    armFB(b, P, S, m, T, -1, p.modeL, p.armL, 0);
    armFB(b, P, S, m, T, 1, p.modeR, p.armR, p.wv);
    outfitFB(b, ch, P, S, m, p, T, L, back);
    if (back) backItems(b, ch, P, S, m, p, H, T, L, true);
    headSkin(b, P, H, false);
    if (!back) faceFront(b, P, S, H, p);
    else if (S.hair !== 'none') b.hline(H + 8, 10, 15, P.skinD);
    hair(b, P, S, m, p, H, T);
    if (ch.style === 'knit') scarf(b, P, p, T);
    hat(b, ch, P, S, p, H);
    if (p.act) tools(b, P, p, T, L);
    else heldFB(b, ch, P, S, m, p, H, T, L, back);
  }

  function drawSide(b, ch, P, S, m, p) {
    var d = p.bob, H = m.H + d, T = m.T + d, L = m.L + d, st = ch.style, hw = m.hw, th = L - T;
    var x0 = CX - hw + 2, x1 = CX + hw - 3, sway = p.sN > 0 ? 1 : p.sN < 0 ? -1 : 0, y, i, x, w;
    var carry = st === 'knit' || st === 'tall' || st === 'hood' || st === 'toque' || st === 'souwester' || st === 'sun';
    // far side: cape, far arm, far leg
    if (st === 'helm') { b.part(); for (y = T + 1, i = 0; y <= L + 4; y++, i++) b.span(y, x0 - 2 - (i > 3 ? 1 : 0) - (y > L + 1 ? sway : 0), x0 + 1, P.accentD); }
    if (st === 'beret') {
      b.part(); b.line(8, T + 3, 5, T - 4, WOOD_D); b.px(4, T - 5, WOOD_D); b.px(5, T - 5, METAL_L);
      b.part(); b.rows(T + 2, [[6, 9], [5, 9], [5, 9], [5, 9], [5, 9], [6, 9]], WOOD_L); b.px(7, T + 4, DARK);
    }
    b.part();
    for (i = 1; i <= m.arm; i++) { x = 12 + Math.round(-p.aN * i / m.arm); b.span(T + i, x, x + 1, shade(P.sleeve, 0.78)); }
    if (S.legs !== 'robe') {
      b.part(); b.span(L, x0 + 1, x1 - 1, P.pants);
      legSide(b, P, S, m, L, p.sF, p.lF, true);
      legSide(b, P, S, m, L, p.sN, p.lN, false);
    } else {
      if (p.lF < 2) { b.part(); b.rect(12 + p.sF, 33 - p.lF, 4, 2, shade(P.shoe, 0.8)); }
      if (p.lN < 2) { b.part(); b.rect(12 + p.sN, 33 - p.lN, 4, 2, P.shoe); }
    }
    b.part();
    b.span(T, x0 + 1, x1 - 1, P.coat); b.rect(x0, T + 1, x1 - x0 + 1, th - 1, P.coat);
    if (S.body === 'robe' || S.body === 'dress') {
      var y0 = S.body === 'robe' ? L : L - 2, y1 = S.body === 'robe' ? 32 : 30;
      for (y = y0, i = 0; y <= y1; y++, i++) {
        w = i < 1 ? 0 : i < 4 ? 1 : 2;
        b.span(y, x0 - w - (y >= y1 - 1 && sway > 0 ? 1 : 0), x1 + w + (y >= y1 - 1 && sway < 0 ? 0 : (y >= y1 - 1 ? sway : 0)), P.coat);
      }
      for (x = 4; x <= 21; x++) if (b.has(x, y1) && b.k[y1 * FW + x] === b.id) b.px(x, y1, st === 'hood' ? P.accent : st === 'tall' ? ((x & 1) ? P.accent : P.coatD) : P.coatD);
    } else if (S.body === 'coat') b.rect(x0, L, x1 - x0 + 1, 3, P.coat);
    // outfit, side
    if (st === 'witch') { b.part(); b.rows(T, [[x0, x1], [x0 - 1, x1 + 1], [x0 - 1, x1 + 1]], P.hat); for (x = x0 - 1; x <= x1 + 1; x += 2) b.set(x, T + 3, P.hat); b.part(); b.rect(10, T + 5, 4, 4, BROWN); b.hline(T + 5, 10, 13, WOOD_L); b.px(12, T + 7, P.accent); }
    if (st === 'hood') { b.hline(L - 1, x0, x1, CREAM_D); b.vline(x1, T + 3, 31, P.accent); }
    if (st === 'sun') { b.part(); b.rect(x1 - 1, T + 2, 2, th + 1, CREAM); b.hline(L - 2, x0, x1, CREAM_D); b.px(x0, L - 3, CREAM); b.px(x0 - 1, L - 2, CREAM); b.px(x0 - 1, L - 1, CREAM); }
    if (st === 'knit') { b.hline(L - 2, x0, x1, BROWN_D); b.vline(x1, T + 2, L + 2, P.coatD); b.px(x1 - 1, T + 4, GOLD); }
    if (st === 'cap') { b.part(); b.rect(x0 - 2, T + 1, 3, 5, BROWN); b.hline(T + 1, x0 - 2, x0, WOOD_L); b.hline(T, x0 + 2, x1, P.accent); b.px(x1, T + 1, P.accent); b.hline(T + 4, x0 + 1, x1, P.pants); }
    if (st === 'beret') { b.hline(L - 2, x0, x1, P.accentD); b.hline(T, x0 + 2, x1, WHITE); b.px(x1, T + 2, P.accent); b.px(x1, T + 4, P.accent); for (i = 0; i < 5; i++) b.px(x0 + i, T + 1 + i, BROWN); }
    if (st === 'toque') { b.part(); b.rect(x1 - 2, T + 1, 3, th + 2, WHITE); b.hline(T + 4, x0, x1, WHITE); b.px(x0 - 1, T + 5, WHITE); b.px(x0 - 1, T + 6, WHITE); b.px(x0 - 2, T + 6, WHITE); }
    if (st === 'helm') {
      b.part(); b.rect(x1 - 2, T + 1, 3, th + 2, P.coat); b.hline(L - 2, x0, x1, BROWN_D); b.px(x1 - 1, T + 3, GOLD); b.px(x1, T + 4, GOLD);
      b.part(); b.rows(T, [[x0 - 3, x0 - 2], [x0 - 4, x0 - 2], [x0 - 4, x0 - 2], [x0 - 4, x0 - 2], [x0 - 4, x0 - 2], [x0 - 4, x0 - 2], [x0 - 4, x0 - 2], [x0 - 3, x0 - 2], [x0 - 3, x0 - 2]], CREAM);   // shield edge-on
      b.vline(x0 - 4, T + 2, T + 6, GOLD);
    }
    if (st === 'tall') { b.hline(L - 1, x0, x1, P.accent); b.px(x1, T, P.accent); }
    if (st === 'souwester') { b.vline(x1, T + 1, L - 3, P.sleeve); b.hline(L - 1, x0, x1, BROWN_D); b.hline(T, x0 + 2, x1, P.accent); b.part(); b.rect(x0 - 3, T + 2, 4, 5, WICKER); for (y = T + 2; y <= T + 6; y++) b.px(x0 - 3 + (y & 1), y, WICKER_D); b.hline(T + 2, x0 - 3, x0, WOOD_L); b.hline(29, 11, 15, P.pants); }
    // near arm
    b.part(); b.span(T, 12, 13, P.sleeve);
    var bare = S.bare ? 2 : 99;
    if (carry) {
      for (i = 1; i <= 3; i++) b.span(T + i, 12, 13, i > bare ? P.skin : P.sleeve);
      b.rect(13, T + 4, 3, 2, bare < 9 ? P.skin : P.sleeve);
      if (S.cuff) b.vline(15, T + 3, T + 6, P.accent);
      if (st !== 'tall' && st !== 'souwester' && st !== 'hood') { b.part(); b.rect(16, T + 4, 2, 2, P.hand); }
    } else {
      for (i = 1; i <= m.arm; i++) { x = 12 + Math.round(p.aN * i / m.arm); b.span(T + i, x, x + 1, i > bare ? P.skin : P.sleeve); }
      if (S.puff) { b.rect(11, T + 1, 4, 3, P.sleeve); b.px(11, T + 2, P.accent); b.px(13, T + 1, P.accent); b.px(13, T + 3, P.accent); }
      if (st === 'helm') { b.part(); b.rows(T - 1, [[11, 14], [10, 15], [11, 14]], STEEL); b.px(11, T - 1, METAL_L); }
      x = 12 + Math.round(p.aN * (m.arm + 1) / m.arm);
      b.part(); b.rect(x, T + m.arm + 1, 2, 2, P.hand);
    }
    if (st === 'souwester') {                                                       // rod over the shoulder, behind the head
      b.part(); b.line(17, T + 5, 5, 2, WOOD_D); b.line(17, T + 6, 15, T + 4, WOOD);
      y = p.walk && (p.f % 3 === 1) ? 1 : 0;
      b.vline(4, 2, 5 + y, 0xe8eef4); b.part(); b.rect(4, 6 + y, 1, 1, RED); b.rect(4, 7 + y, 1, 1, WHITE);
    }
    headSkin(b, P, H, true);
    faceSide(b, P, S, H, p);
    hair(b, P, S, m, p, H, T);
    if (st === 'knit') scarf(b, P, p, T);
    hat(b, ch, P, S, p, H);
    heldSide(b, ch, P, S, m, p, H, T, L);
  }

  function drawChar(ch, o) {
    var S = STYLES[ch.style] || STYLES.witch, P = palette(ch), m = metrics(S), p = getPose(o), b = new Buf(FW, FH);
    if (p.view === 'side') drawSide(b, ch, P, S, m, p); else drawFB(b, ch, P, S, m, p);
    if (p.flip) b.mirror();
    return finish(b);
  }

  function buildCharacter(scene, ch) {
    var texKey = 'gw-char-' + ch.id;
    if (scene.textures.exists(texKey)) return;
    var c = newCanvas(COLS * FW, SHEET_ROWS * FH);
    var entries = [];
    SPECS.forEach(function (sp) {
      var dirs = sp.dirs ? DIRS : ['down'];
      dirs.forEach(function (dir, di) {
        var row = sp.row + (sp.dirs ? di : 0);
        var frames = [];
        for (var f = 0; f < sp.n; f++) {
          paint(c.ctx, drawChar(ch, { anim: sp.key, dir: dir, f: f }), f * FW, row * FH);
          frames.push({ name: sp.key + (sp.dirs ? '-' + dir : '') + '-' + f, x: f * FW, y: row * FH });
        }
        entries.push({ animKey: GW.Sprites.animKey(ch.id, sp.key, sp.dirs ? dir : null), fps: sp.fps, frames: frames, seq: sp.seq });
      });
    });
    // The sheet is registered twice: gw-char-<id> and plain <id> (the key the activities module looks up).
    [texKey, ch.id].forEach(function (key) {
      if (scene.textures.exists(key)) return;
      scene.textures.addCanvas(key, c.cv);
      var tex = scene.textures.get(key);
      crisp(tex);
      entries.forEach(function (en) { en.frames.forEach(function (fr) { tex.add(fr.name, 0, fr.x, fr.y, FW, FH); }); });
    });
    entries.forEach(function (en) {
      if (scene.anims.exists(en.animKey)) return;
      var order = en.seq || en.frames.map(function (_, i) { return i; });
      scene.anims.create({
        key: en.animKey,
        frames: order.map(function (i) { return { key: texKey, frame: en.frames[i].name }; }),
        frameRate: en.fps,
        repeat: -1
      });
    });
  }

  // ---------------------------------------------------------------- props and critters
  function drawBench(b) {
    b.part(); b.rect(3, 2, 30, 3, WOOD); b.part(); b.rect(3, 6, 30, 3, WOOD_L);
    for (var x = 8; x < 33; x += 6) { b.px(x, 3, WOOD_D); b.px(x, 7, WOOD); }
    b.part(); b.rect(2, 11, 32, 2, WOOD_L); b.part(); b.rect(2, 13, 32, 2, WOOD); b.part(); b.rect(2, 15, 32, 1, WOOD_D);
    b.part(); b.rows(0, [[1, 3], [1, 2], [1, 2], [1, 2], [1, 2], [1, 2], [1, 2], [1, 2], [1, 3], [0, 4], [0, 1], [0, 1], [0, 1], [0, 2], [1, 2], [1, 2], [1, 2], [1, 2], [0, 2], [0, 3]], IRON);
    b.rows(0, flipSpans([[1, 3], [1, 2], [1, 2], [1, 2], [1, 2], [1, 2], [1, 2], [1, 2], [1, 3], [0, 4], [0, 1], [0, 1], [0, 1], [0, 2], [1, 2], [1, 2], [1, 2], [1, 2], [0, 2], [0, 3]]).map(function (s) { return [s[0] + 10, s[1] + 10]; }), IRON);
    b.part(); b.rect(17, 16, 2, 4, IRON_D);
  }

  function drawLamp(b, f) {
    var g = mix(GLASS, GLOW, [0.1, 0.4, 0.7, 0.3][f]), y, x;
    b.part(); b.rect(7, 0, 2, 2, IRON); b.rect(6, 2, 4, 1, IRON); b.rect(7, 3, 2, 2, IRON);            // cross finial
    b.part(); b.rows(5, [[5, 10], [3, 12], [2, 13]], IRON);                                              // cap
    b.part(); b.rows(8, [[3, 12], [3, 12], [3, 12], [3, 12], [3, 12], [3, 12], [4, 11], [4, 11]], g);   // glass
    for (y = 9; y <= 13; y++) for (x = 6; x <= 9; x++) b.px(x, y, (x > 6 && x < 9 && y > 9 && y < 13) ? WHITE : GLOW);
    b.vline(3, 8, 15, IRON); b.vline(12, 8, 15, IRON); b.vline(7, 8, 9, IRON_D); b.vline(8, 14, 15, IRON_D);
    b.part(); b.rows(16, [[3, 12], [4, 11], [6, 9]], IRON);
    b.part(); b.rect(7, 19, 2, 28, IRON_D); b.px(7, 24, IRON_L); b.px(7, 34, IRON_L);
    b.part(); b.rows(22, [[6, 9]], IRON); b.rows(40, [[6, 9]], IRON);
    b.part(); b.rows(47, [[6, 9], [5, 10], [5, 10], [4, 11], [3, 12], [3, 12], [2, 13]], IRON);
  }

  function drawKoi(b, f) {
    var t = [0, 1, 0, -1][f], u = [0, -1, 0, 1][f];
    b.part(); b.rows(2 + t, [[0, 2], [0, 3], [1, 3], [0, 3], [0, 2]], ORANGE_D); b.px(1, 4 + t, ORANGE);
    b.part(); b.rows(1, [[7, 11], [4, 13], [3, 15], [3, 16], [3, 15], [4, 13], [7, 11]], WHITE);
    b.pxs([[5, 2], [6, 2], [5, 3], [6, 3], [7, 3], [6, 4], [10, 2], [11, 2], [10, 3], [11, 3], [12, 3], [11, 4], [12, 4], [14, 3], [15, 3], [14, 4]], ORANGE);
    b.pxs([[6, 3], [11, 3]], 0xf8a850); b.px(15, 3 + 0, DARK); b.px(8, 0 + (u > 0 ? 1 : 0), ORANGE); b.px(9, 7 + (u < 0 ? 0 : 0), ORANGE_D); b.px(9, 0 + (u > 0 ? 1 : 0), ORANGE_D);
  }

  function drawButterfly(b, f) {
    var w = [5, 4, 2, 4][f], i;
    b.part();
    for (i = 0; i < w; i++) {
      b.span(1 + (i > 2 ? 1 : 0), 6 - w + i, 6 - w + i, VIOLET); b.rect(6 - w + i, 2, 1, 3 - (i === 0 ? 1 : 0), VIOLET);
      b.rect(6 + w - i, 2, 1, 3 - (i === 0 ? 1 : 0), VIOLET); b.span(1 + (i > 2 ? 1 : 0), 6 + w - i, 6 + w - i, VIOLET);
      if (i > 0) { b.set(6 - w + i, 5, GOLD); b.set(6 + w - i, 5, GOLD); if (i > 1) { b.set(6 - w + i, 6, GOLD); b.set(6 + w - i, 6, GOLD); } }
    }
    if (w > 3) { b.px(6 - w + 1, 3, 0xd8b8f8); b.px(6 + w - 1, 3, 0xd8b8f8); b.px(6 - w + 2, 2, WHITE); b.px(6 + w - 2, 2, WHITE); }
    b.part(); b.rect(6, 1, 1, 6, DARK); b.px(5, 0, DARK); b.px(7, 0, DARK);
  }

  function drawOwl(b, f) {
    b.part(); b.rows(0, [[2, 3], [2, 11], [1, 12], [1, 12], [1, 12], [1, 12], [1, 12], [1, 12], [1, 12], [1, 12], [2, 11], [2, 11], [3, 10]], BROWN);
    b.span(0, 10, 11, BROWN);
    b.part(); b.rows(7, [[4, 9], [3, 10], [3, 10], [4, 9], [4, 9]], CREAM);
    b.pxs([[5, 8], [8, 8], [4, 9], [6, 10], [9, 9], [7, 11]], CREAM_D);
    b.part(); b.rect(1, 6, 2, 6, BROWN_D); b.rect(11, 6, 2, 6, BROWN_D);
    b.pxs([[3, 2], [4, 2], [5, 2], [2, 3], [2, 4], [2, 5], [3, 6], [4, 6], [5, 6], [6, 3], [6, 4], [6, 5]], CREAM_D);
    b.pxs([[8, 2], [9, 2], [10, 2], [7, 3], [7, 4], [7, 5], [8, 6], [9, 6], [10, 6], [11, 3], [11, 4], [11, 5]], CREAM_D);
    if (f === 1) { b.hline(4, 3, 5, DARK); b.hline(4, 8, 10, DARK); }
    else {
      b.pxs([[3, 3], [4, 3], [5, 3], [3, 4], [5, 4], [3, 5], [4, 5], [5, 5], [8, 3], [9, 3], [10, 3], [8, 4], [10, 4], [8, 5], [9, 5], [10, 5]], GOLD);
      b.px(4, 4, DARK); b.px(9, 4, DARK); b.px(3, 3, WHITE); b.px(8, 3, WHITE);
    }
    b.px(6, 6, ORANGE); b.px(7, 6, ORANGE); b.px(6, 7, ORANGE_D);
    b.part(); b.rect(4, 13, 2, 1, ORANGE); b.rect(8, 13, 2, 1, ORANGE);
  }

  function drawLute(b) {
    b.part(); b.rows(0, [[4, 7], [4, 7], [4, 6]], WOOD_D); b.px(3, 0, METAL_L); b.px(8, 0, METAL_L); b.px(3, 2, METAL_L); b.px(8, 1, METAL_L);
    b.part(); b.rect(5, 3, 2, 10, WOOD); b.vline(6, 3, 12, WOOD_D);
    b.part(); b.rows(12, [[4, 7], [3, 8], [2, 9], [1, 10], [1, 10], [1, 10], [1, 10], [2, 9], [3, 8]], WOOD_L);
    b.pxs([[5, 15], [6, 15], [5, 16], [6, 16]], DARK); b.hline(18, 4, 7, WOOD_D); b.vline(5, 3, 18, CREAM); b.px(5, 15, DARK); b.px(5, 16, DARK);
  }

  function drawBroom(b) {
    b.part(); b.rect(3, 0, 2, 17, WOOD); b.vline(4, 0, 16, WOOD_D);
    b.part(); b.rect(2, 17, 4, 2, RED);
    b.part(); b.rows(19, [[1, 6], [1, 6], [0, 7], [0, 7], [0, 7]], STRAW);
    b.pxs([[2, 20], [4, 21], [1, 22], [3, 23], [5, 22], [6, 23], [0, 23], [2, 23]], STRAW_D);
  }

  function drawCan(b) {
    b.part(); b.rows(3, [[2, 8], [2, 8], [2, 8], [2, 8], [2, 8], [3, 7]], 0x6fa8c8);
    b.hline(4, 2, 8, 0xa8d4e8); b.hline(7, 2, 8, 0x4f86a8);
    b.part(); b.pxs([[3, 2], [4, 1], [5, 1], [6, 1], [7, 2]], IRON_L); b.pxs([[1, 4], [0, 5], [0, 6], [1, 7]], IRON_L);
    b.part(); b.line(9, 6, 12, 3, 0x4f86a8); b.px(12, 2, 0xa8d4e8); b.px(13, 2, 0x6fa8c8); b.px(13, 3, 0x4f86a8); b.px(12, 4, 0x4f86a8);
  }

  // Tabby cat: frames 0-3 walk, 4-5 sit.
  function drawCat(b, f) {
    var C = 0xf0a04a, CD = 0xc8762c, W2 = 0xfbeed8, s = f < 4, st = [0, 1, 0, -1][f & 3], bob = s && (f & 1) ? 1 : 0, y0 = 4 + bob, i;
    if (s) {
      b.part(); b.rows(y0 - 2 + (f > 1 ? 1 : 0), [[1, 2], [0, 1], [0, 1], [1, 2], [2, 3]], C); b.px(1, y0 - 2 + (f > 1 ? 1 : 0), CD);                   // tail
      b.part(); b.rect(4 - st, 10, 2, 4 - (st > 0 ? 1 : 0), CD); b.rect(12 + st, 10, 2, 4 - (st < 0 ? 1 : 0), CD);                                         // far legs
      b.part(); b.rows(y0 + 1, [[3, 14], [2, 15], [2, 15], [2, 15], [3, 15], [3, 14]], C);
      b.pxs([[5, y0 + 1], [5, y0 + 2], [8, y0 + 1], [8, y0 + 2], [11, y0 + 1], [11, y0 + 2]], CD); b.hline(y0 + 6, 5, 12, W2);
      b.part(); b.rect(3 + st, 10, 2, 4 - (st < 0 ? 1 : 0), C); b.rect(13 - st, 10, 2, 4 - (st > 0 ? 1 : 0), C);
      b.px(3 + st, 13 - (st < 0 ? 1 : 0), W2); b.px(4 + st, 13 - (st < 0 ? 1 : 0), W2); b.px(13 - st, 13 - (st > 0 ? 1 : 0), W2); b.px(14 - st, 13 - (st > 0 ? 1 : 0), W2);
      b.part(); b.rows(y0 - 3, [[13, 14], [13, 15], [13, 20], [12, 20], [12, 20], [12, 20], [13, 19]], C); b.span(y0 - 3, 18, 19, C); b.span(y0 - 2, 17, 19, C);
      b.px(14, y0 - 2, 0xf4a0a8); b.px(18, y0 - 2, 0xf4a0a8); b.px(15, y0 - 1, CD); b.px(16, y0 - 1, CD);
      b.px(18, y0 + 1, DARK); b.px(15, y0 + 1, DARK); b.hline(y0 + 2, 17, 20, W2); b.px(19, y0 + 3, W2); b.px(20, y0 + 2, 0xf4a0a8);
    } else {
      i = f === 5 ? 1 : 0;
      b.part(); b.rows(8 - i, [[1, 2], [0, 1], [0, 1], [0, 2], [1, 6]], C); b.px(1, 8 - i, CD);
      b.part(); b.rows(5, [[7, 12], [6, 13], [5, 14], [5, 14], [4, 14], [4, 14], [4, 14], [4, 15], [4, 15]], C);
      b.pxs([[6, 7], [6, 8], [8, 6], [8, 7], [5, 10], [6, 10]], CD);
      b.part(); b.rows(8, [[10, 13], [10, 13], [10, 13], [10, 13], [10, 13]], W2); b.rect(11, 12, 2, 2, C); b.rect(14, 12, 2, 2, C); b.px(11, 13, W2); b.px(12, 13, W2); b.px(14, 13, W2); b.px(15, 13, W2);
      b.part(); b.rows(0, [[10, 11], [10, 12], [10, 17], [9, 17], [9, 17], [9, 17], [10, 16]], C); b.span(0, 15, 16, C); b.span(1, 14, 16, C);
      b.px(11, 1, 0xf4a0a8); b.px(15, 1, 0xf4a0a8); b.px(12, 2, CD); b.px(13, 2, CD);
      if (i) { b.hline(4, 11, 12, DARK); b.hline(4, 15, 16, DARK); } else { b.px(12, 4, DARK); b.px(15, 4, DARK); b.px(12, 3, 0x8fd070); b.px(15, 3, 0x8fd070); }
      b.hline(5, 13, 16, W2); b.px(14, 6, W2); b.px(14, 5, 0xf4a0a8);
    }
  }

  // Hen: frames 0-3 walk, 4-5 peck.
  function drawHen(b, f) {
    var W2 = 0xfaf2e2, WD = 0xd8c8a8, s = f < 4, st = [0, 1, 0, -1][f & 3], hb = s ? (f & 1) : 0, peck = f === 5, hx = peck ? 1 : 0, hy = peck ? 5 : hb;
    b.part(); b.rect(6 - (s ? st : 0), 10, 1, 3, ORANGE_D); b.rect(9 + (s ? st : 0), 10, 1, 3, ORANGE);
    b.px(7 - (s ? st : 0), 12, ORANGE_D); b.px(10 + (s ? st : 0), 12, ORANGE);
    b.part(); b.rows(2, [[0, 2], [0, 3], [1, 4]], W2); b.px(0, 2, WD); b.px(1, 3, WD);
    b.part(); b.rows(4, [[3, 10], [2, 12], [2, 12], [2, 12], [3, 12], [4, 11], [5, 10]], W2);
    b.pxs([[4, 6], [5, 7], [6, 6], [7, 7], [8, 6], [5, 8], [7, 8]], WD);
    b.part(); b.rows(1 + hy, [[10 + hx, 13 + hx], [10 + hx, 13 + hx], [10 + hx, 13 + hx], [10 + hx, 13 + hx], [10 + hx, 12 + hx]], W2);
    b.part(); b.rows(hy, [[10 + hx, 12 + hx]], RED); b.px(11 + hx, hy - 1 < 0 ? 0 : hy - 1, RED); b.px(13 + hx, 4 + hy, RED); b.px(13 + hx, 5 + hy, RED);
    b.part(); b.rect(14 + hx, 3 + hy, 2, 1, ORANGE); b.px(14 + hx, 4 + hy, ORANGE_D);
    b.px(12 + hx, 2 + hy, DARK);
  }

  // Original round blob critter with a leaf sprout. 6-frame hop.
  function drawJelly(b, f) {
    var C = 0x7fd8c0, CL = 0xc8f6e6, CD = 0x48a898, up = [0, 0, 3, 5, 3, 0][f], w = [7, 8, 6, 6, 6, 8][f], h = [9, 7, 10, 10, 10, 7][f];
    var bot = 18 - up, top = bot - h + 1, y, k, hw, cx = 8;
    b.part();
    for (y = top; y <= bot; y++) {
      k = (y - top) / (h - 1);
      hw = Math.round(w * Math.sqrt(Math.max(0.12, 1 - Math.pow(k < 0.55 ? (0.55 - k) / 0.55 : (k - 0.55) / 0.75, 2))));
      b.span(y, cx - hw, cx + hw - 1, C);
    }
    b.px(cx - 4, top + 2, CL); b.px(cx - 3, top + 1, CL); b.px(cx - 4, top + 3, WHITE); b.px(cx - 3, top + 2, WHITE);
    b.hline(bot, cx - 3, cx + 2, CD); b.px(cx + 3, bot - 2, CD); b.px(cx + 4, bot - 3, CD);
    var ey = top + Math.round(h * 0.45);
    b.px(cx - 2, ey, DARK); b.px(cx - 2, ey + 1, DARK); b.px(cx + 2, ey, DARK); b.px(cx + 2, ey + 1, DARK);
    if (f === 1 || f === 5) { b.px(cx - 2, ey, C); b.px(cx + 2, ey, C); }
    b.px(cx, ey + 2, CD); b.px(cx - 4, ey + 2, 0xf8a8b8); b.px(cx + 4, ey + 2, 0xf8a8b8);
    b.part(); b.px(cx, top - 1, GREEN_D); b.rows(top - 3, [[cx + 1, cx + 2], [cx, cx + 3]], GREEN); b.rows(top - 2, [[cx - 3, cx - 1]], GREEN); b.px(cx - 3, top - 3, GREEN);
  }

  // Frog: 0 sit, 1 throat puffed, 2 crouch, 3 leap.
  function drawFrog(b, f) {
    var G = 0x6cc05a, GD = 0x3f8f48, y0 = f === 3 ? 1 : f === 2 ? 5 : 4;
    b.part();
    if (f === 3) { b.rows(7, [[0, 3], [0, 2]], GD); b.rows(y0 + 2, [[3, 11], [2, 12], [2, 12], [3, 11]], G); b.rows(y0 + 6, [[10, 12]], GD); }
    else { b.rows(y0 + 2, [[3, 10], [2, 11], [1, 12], [1, 12], [1, 12]], G); b.part(); b.rows(y0 + 4, [[0, 2], [0, 3], [0, 4]], GD); b.rows(y0 + 5, [[9, 10], [9, 12]], GD); }
    b.part(); b.rect(7, y0, 2, 2, G); b.rect(10, y0, 2, 2, G); b.rect(8, y0 + 1, 3, 1, G);
    b.px(8, y0 + 1, DARK); b.px(11, y0 + 1, DARK); b.px(7, y0, WHITE); b.px(10, y0, WHITE);
    b.hline(y0 + (f === 3 ? 5 : 6), 5, 10, f === 1 ? WHITE : 0xe8f4c0); if (f === 1) b.hline(y0 + 5, 8, 11, 0xe8f4c0);
    b.pxs([[4, y0 + 3], [6, y0 + 4]], GD); b.px(12, y0 + 3, GD);
  }

  // Firefly: soft glow painted straight onto the canvas (no outline).
  function paintFirefly(ctx, f, ox) {
    var r = [2.2, 3.2, 4.2, 3.2][f], x, y, d, a;
    for (y = 0; y < 9; y++) for (x = 0; x < 9; x++) {
      d = Math.sqrt((x - 4) * (x - 4) + (y - 4) * (y - 4));
      if (d > r) continue;
      a = Math.pow(1 - d / (r + 0.6), 1.3) * 0.75;
      ctx.fillStyle = 'rgba(232,255,140,' + a.toFixed(3) + ')';
      ctx.fillRect(ox + x, y, 1, 1);
    }
    ctx.fillStyle = '#fffbe0'; ctx.fillRect(ox + 4, 4, 1, 1);
    ctx.fillStyle = '#3a3040'; ctx.fillRect(ox + 4, 3, 1, 1);
  }

  // anims: name -> {seq, fps}; '' is the default loop registered as prop-<key>.
  var PROP_DEFS = {
    'bench':        { w: 36, h: 21, n: 1, draw: drawBench },
    'lamp':         { w: 16, h: 55, n: 4, draw: drawLamp, anims: { '': { seq: [0, 1, 2, 1, 3, 2], fps: 6 } } },
    'koi':          { w: 18, h: 9, n: 4, draw: drawKoi, anims: { '': { seq: [0, 1, 2, 3], fps: 6 } } },
    'butterfly':    { w: 13, h: 8, n: 4, draw: drawButterfly, anims: { '': { seq: [0, 1, 2, 3], fps: 10 } } },
    'owl':          { w: 14, h: 15, n: 2, draw: drawOwl, anims: { '': { seq: [0, 0, 0, 0, 0, 0, 1], fps: 3 } } },
    'lute':         { w: 12, h: 22, n: 1, draw: drawLute },
    'broom':        { w: 8, h: 25, n: 1, draw: drawBroom },
    'watering-can': { w: 15, h: 10, n: 1, draw: drawCan },
    'cat':          { w: 22, h: 15, n: 6, draw: drawCat, anims: { 'idle': { seq: [4, 4, 4, 4, 5, 4, 4, 4], fps: 3 }, 'walk': { seq: [0, 1, 2, 3], fps: 8 } } },
    'hen':          { w: 17, h: 14, n: 6, draw: drawHen, anims: { 'idle': { seq: [4, 4, 5, 4, 5, 4, 4, 4], fps: 4 }, 'walk': { seq: [0, 1, 2, 3], fps: 8 } } },
    'firefly':      { w: 9, h: 9, n: 4, paint: paintFirefly, anims: { '': { seq: [0, 1, 2, 3, 2, 1], fps: 5 } } },
    'jelly':        { w: 17, h: 20, n: 6, draw: drawJelly, anims: { 'hop': { seq: [0, 1, 2, 3, 4, 5, 0, 0], fps: 9 } } },
    'frog':         { w: 14, h: 11, n: 4, draw: drawFrog, anims: { '': { seq: [0, 0, 0, 1, 1, 0, 0, 0], fps: 3 }, 'hop': { seq: [2, 3, 3, 2, 0], fps: 8 } } }
  };

  function buildProp(scene, key) {
    var def = PROP_DEFS[key], texKey = 'gw-prop-' + key;
    if (!def || scene.textures.exists(texKey)) return;
    var c = newCanvas(def.w * def.n, def.h), i;
    for (i = 0; i < def.n; i++) {
      if (def.paint) { def.paint(c.ctx, i, i * def.w); continue; }
      var b = new Buf(def.w, def.h);
      def.draw(b, i);
      paint(c.ctx, finish(b), i * def.w, 0);
    }
    scene.textures.addCanvas(texKey, c.cv);
    var tex = scene.textures.get(texKey);
    crisp(tex);
    for (i = 0; i < def.n; i++) tex.add('f' + i, 0, i * def.w, 0, def.w, def.h);
    var first = true;
    Object.keys(def.anims || {}).forEach(function (name) {
      var a = def.anims[name], keys = [name ? 'prop-' + key + '-' + name : 'prop-' + key];
      if (first && name) keys.push('prop-' + key);            // prop-<key> always exists for animated props
      first = false;
      keys.forEach(function (k) {
        if (scene.anims.exists(k)) return;
        scene.anims.create({
          key: k,
          frames: a.seq.map(function (n) { return { key: texKey, frame: 'f' + n }; }),
          frameRate: a.fps,
          repeat: -1
        });
      });
    });
  }

  // Soft ground shadow, kept separate from every sprite.
  function ensureShadow(scene) {
    if (scene.textures.exists(SHADOW_KEY)) return;
    var c = newCanvas(20, 8), x, y;
    for (y = 0; y < 8; y++) for (x = 0; x < 20; x++) {
      var dx = (x + 0.5 - 10) / 10, dy = (y + 0.5 - 4) / 4, d = Math.sqrt(dx * dx + dy * dy);
      if (d >= 1) continue;
      var a = Math.pow(1 - d, 1.4) * 0.5;
      c.ctx.fillStyle = 'rgba(20,14,30,' + a.toFixed(3) + ')';
      c.ctx.fillRect(x, y, 1, 1);
    }
    scene.textures.addCanvas(SHADOW_KEY, c.cv);
    crisp(scene.textures.get(SHADOW_KEY));
  }

  // ---------------------------------------------------------------- public API
  function generate(scene) {
    if (!scene || !scene.textures || !scene.anims) return;
    safe(ensureShadow, scene);
    CHARACTERS.forEach(function (ch) { safe(buildCharacter, scene, ch); });
    Object.keys(PROP_DEFS).forEach(function (k) { safe(buildProp, scene, k); });
  }

  // Returns a Phaser sprite (origin bottom-centre, scale 2) or null. Animated props play their default loop.
  function makeProp(scene, key) {
    return safe(function () {
      if (!scene || !PROP_DEFS[key]) return null;
      buildProp(scene, key);
      var texKey = 'gw-prop-' + key;
      if (!scene.textures.exists(texKey)) return null;
      var s = scene.add.sprite(0, 0, texKey, 'f0');
      s.setOrigin(0.5, 1);
      if (s.setScale) s.setScale(SCALE);
      if (scene.anims.exists('prop-' + key)) s.play('prop-' + key);
      return s;
    });
  }

  GW.Sprites = {
    CHARACTERS: CHARACTERS,
    PROP_KEYS: Object.keys(PROP_DEFS),
    PROP_SIZE: Object.keys(PROP_DEFS).reduce(function (o, k) { o[k] = { w: PROP_DEFS[k].w, h: PROP_DEFS[k].h }; return o; }, {}),
    DIRS: DIRS,
    FRAME: { w: FW, h: FH },
    SCALE: SCALE,
    SHADOW_KEY: SHADOW_KEY,
    generate: generate,
    makeProp: makeProp,
    textureKey: function (id) { return 'gw-char-' + id; },
    animKey: function (id, anim, dir) { return id + '-' + anim + (dir ? '-' + dir : ''); },
    _drawChar: drawChar
  };
})();
