/* Griffinwood Village - js/visitors.js  (v6)
 * Visitors who arrive by boat: a docked boat (js/harbor.js docking route) may set one passenger ashore. The visitor
 * walks the pier onto the grid at the dock, finds a path by A* over the real blocked grid (world + building cells)
 * to a destination (market stall, fountain, potion shop door or the castle's Wizard Hall door), lingers there with a speech bubble,
 * walks back and leaves on the same boat, which waits for them. At most one visitor ashore at a time.
 *
 * Three original characters, painted in code in the villager style (26x36 art-pixel frames shown at scale 2,
 * part-lit from the upper left with a dark tinted outline): an elf traveller in a plum cloak with a leafy walking
 * stick, a dwarf merchant carrying a pack frame of wares, and a wandering hedge-wizard in a floppy mustard hat
 * with a lantern staff. Idle (2 frames) and walk (6 frames) in four directions.
 *
 * API
 *   GW.Visitors.install(scene, { world, extraBlocked, getTime, onInfo, onSight, chance })
 *   GW.Visitors.update(time, delta)
 *   GW.Visitors.list()  -> [{ id, name, role, activity, kind, x, y, gx, gy }] (0 or 1 entries)
 *   GW.Visitors.KINDS, GW.Visitors.DESTS, GW.Visitors.findPath(a, b)  (A* over the grid, for tests)
 * onSight(kindId) is called once per page load per kind, when 60% of the visitor has been on screen for 1 s
 * or when the player clicks them.
 */
(function () {
  'use strict';
  var GW = (window.GW = window.GW || {});
  GW.iso = GW.iso || function (gx, gy) { return { x: (gx - gy) * 32, y: (gx + gy) * 16 }; };
  GW.depth = GW.depth || function (gx, gy) { return (gx + gy) * 10; };
  var Vis = (GW.Visitors = GW.Visitors || {});

  var FW = 26, FH = 36, COLS = 6, SCALE = 2, FEET = 34, DIRS = ['down', 'up', 'left', 'right'];
  var DARK = 0x2b1c30, WHITE = 0xfdfaf2, GRID_W = 40, GRID_H = 30, SPEED = 1.6, UI_DEPTH = 950000;
  var FONT = 'Georgia, "Times New Roman", serif';
  var PARCH = { edge: '#6b4a2b', fill: '#f3e3bb', hi: '#fff6d8', lo: '#d9c08a', ink: '#4a2f1a' };

  var KINDS = [
    { id: 'elf-traveller', role: 'Elf traveller', names: ['Saelind of the Long Road', 'Ivaroth Dawnstep', 'Lirien Mossmantle', 'Thalwen Starwander'],
      lines: { arrive: 'What a charming little landing.', market: 'One does not simply walk past a good market.', fountain: 'The water here sings in a minor key.',
               shop: 'Nightroot and honey... a fine shop.', castle: 'Such patient stonework. Centuries of it.', leave: 'The river calls. Farewell, Griffinwood!' } },
    { id: 'dwarf-merchant', role: 'Dwarf merchant', names: ['Brokka Ironpouch', 'Dorna Coppermantle', 'Grimbald Stoutbarrow', 'Hildi Ninepans'],
      lines: { arrive: 'Mind the pack! Fragile pots!', market: 'Fair prices? I\'ll be the judge of that!', fountain: 'Lovely. Could use more gold leaf.',
               shop: 'Selling, not buying. Well... maybe buying.', castle: 'Good bones, this castle. Solid granite.', leave: 'Back to the boat. Time is copper!' } },
    { id: 'wandering-wizard', role: 'Wandering wizard', names: ['Old Tamberlin', 'Esk Fernhallow', 'Quillon the Mild', 'Mother Brackenwhit'],
      lines: { arrive: 'Ah, solid ground. Mostly.', market: 'Three turnips, and one that might be a toad.', fountain: 'Someone has charmed this fountain. Badly.',
               shop: 'Velda still owes me a cauldron.', castle: 'The Academy! I studied here... briefly.', leave: 'Onward! The kettle in my hat is boiling.' } }
  ];
  var DESTS = [
    { id: 'market', spot: 'market-stall', label: 'the market stall', act: 'Browsing the market stall' },
    { id: 'fountain', spot: 'fountain-edge-s', label: 'the fountain', act: 'Admiring the fountain' },
    { id: 'shop', cell: { gx: 4, gy: 6 }, facing: 'up', label: 'the potion shop', act: 'Peering into the potion shop' },
    { id: 'castle', cell: { gx: 2, gy: 13 }, facing: 'left', label: 'the Wizard Hall door', act: 'Gazing up at the Wizard Hall door' }
  ];

  // ---------------------------------------------------------------- colour helpers (same recipe as sprites.js)
  function unpack(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function cl(v) { return v < 0 ? 0 : v > 255 ? 255 : Math.round(v); }
  function pack(r, g, b) { return (cl(r) << 16) | (cl(g) << 8) | cl(b); }
  function mix(a, b, t) { var p = unpack(a), q = unpack(b); return pack(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t); }
  function shade(c, k) { var a = unpack(c); return mix(pack(a[0] * k, a[1] * k, a[2] * k), 0x3a2452, (1 - k) * 0.45); }
  function light(c, t) { return mix(c, 0xfff6dc, t); }
  function hex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
  function warn() { if (window.console) console.warn.apply(console, ['[GW.Visitors]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---------------------------------------------------------------- part buffer
  function Buf() { this.w = FW; this.h = FH; this.id = 1; this.p = new Array(FW * FH).fill(null); this.k = new Array(FW * FH).fill(0); this.f = new Array(FW * FH).fill(0); }
  Buf.prototype.part = function () { this.id++; return this; };
  Buf.prototype.set = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= FW || y >= FH) return; var i = y * FW + x; this.p[i] = c; this.k[i] = this.id; this.f[i] = 0; };
  Buf.prototype.px = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= FW || y >= FH) return; var i = y * FW + x; if (this.p[i] === null) this.k[i] = this.id; this.p[i] = c; this.f[i] = 1; };
  Buf.prototype.rect = function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c); };
  Buf.prototype.span = function (y, x0, x1, c) { for (var x = x0; x <= x1; x++) this.set(x, y, c); };
  Buf.prototype.ell = function (cx, cy, rx, ry, c, fn) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var nx = (x + 0.5 - cx - 0.5) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1) { var cc = fn ? fn(x, y, nx, ny) : c; if (cc != null) this.set(x, y, cc); }
    }
  };
  Buf.prototype.line = function (x0, y0, x1, y1, c, w) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (var i = 0; i <= n; i++) { var x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); this.set(x, y, c); if (w > 1) this.set(x + 1, y, c); }
  };
  Buf.prototype.mirror = function () {
    var arrs = [this.p, this.k, this.f];
    for (var n = 0; n < 3; n++) for (var y = 0; y < FH; y++) for (var x = 0; x < FW >> 1; x++) {
      var a = y * FW + x, b = y * FW + FW - 1 - x, t = arrs[n][a]; arrs[n][a] = arrs[n][b]; arrs[n][b] = t;
    }
    return this;
  };
  // symmetric span around the frame centre (x 12.5)
  Buf.prototype.sym = function (y, hw, c) { this.span(y, 13 - hw, 12 + hw, c); };
  function finish(b) {
    var src = b.p, K = b.k, F = b.f, out = src.slice(), x, y, i;
    function kid(px, py) { return (px < 0 || py < 0 || px >= FW || py >= FH || src[py * FW + px] === null) ? 0 : K[py * FW + px]; }
    function col(px, py) { return (px < 0 || py < 0 || px >= FW || py >= FH) ? null : src[py * FW + px]; }
    for (y = 0; y < FH; y++) for (x = 0; x < FW; x++) {
      i = y * FW + x; var c = src[i];
      if (c === null || F[i]) continue;
      var k = K[i], u = kid(x, y - 1), l = kid(x - 1, y), r = kid(x + 1, y), d = kid(x, y + 1);
      var lit = u < k || l < k, dark = r < k || d < k;
      if (u > k) c = shade(c, dark ? 0.72 : 0.84);
      else if (lit && !dark) c = light(c, 0.24);
      else if (dark && !lit) c = shade(c, 0.74);
      else if (!lit && !dark && (kid(x + 2, y) < k || kid(x, y + 2) < k)) c = shade(c, 0.9);
      out[i] = c;
    }
    for (y = 0; y < FH; y++) for (x = 0; x < FW; x++) {
      if (src[y * FW + x] !== null) continue;
      var nb = col(x, y + 1); if (nb === null) nb = col(x + 1, y); if (nb === null) nb = col(x - 1, y); if (nb === null) nb = col(x, y - 1);
      if (nb !== null) out[y * FW + x] = mix(shade(nb, 0.42), DARK, 0.55);
    }
    b.p = out; return b;
  }

  // ---------------------------------------------------------------- the three characters
  var LOOK = {
    'elf-traveller': { H: 10, T: 17, Tb: 25, hw: 4, hwb: 5, legs: 'pants', skin: 0xf2d2b4, hair: 0xc06a3a, coat: 0x6f9a5e, cloak: 0x5b3a78,
                       pants: 0x3c4a5a, boot: 0x6b4a30, trim: 0xe0b850, wood: 0x8a6038, leaf: 0x5fae5a },
    'dwarf-merchant': { H: 13, T: 20, Tb: 28, hw: 6, hwb: 7, legs: 'short', skin: 0xe8b48c, hair: 0xc8642c, coat: 0x3a5a9a, cap: 0x7a3f2a, fur: 0xeadcc0,
                        pants: 0x6a4a32, boot: 0x3a2a24, trim: 0xe9bb4c, wood: 0x8a5a32, rug: 0xb0402c, pot: 0xd0803a },
    'wandering-wizard': { H: 11, T: 18, Tb: 31, hw: 4, hwb: 7, legs: 'robe', skin: 0xe2b08a, hair: 0x9db08a, coat: 0x2e6e6a, hat: 0xc8962e, band: 0x7a2e3a,
                          patch: 0xd09a3a, sash: 0xa83a3a, boot: 0x4a3226, wood: 0x6a4a2e, orb: 0xffb84a }
  };
  function pose(anim, dir, f) {
    var p = { view: dir === 'up' ? 'back' : dir === 'down' ? 'front' : 'side', flip: dir === 'left', bob: 0, liftL: 0, liftR: 0, arm: 0, sN: 0, aN: 0, blink: false };
    if (anim === 'idle') { p.bob = f === 1 ? 1 : 0; p.blink = f === 1; }
    else {
      p.bob = [1, 0, 0, 1, 0, 0][f];
      p.liftR = [0, 2, 3, 0, 0, 0][f]; p.liftL = [0, 0, 0, 0, 2, 3][f]; p.arm = [0, 1, 1, 0, -1, -1][f];
      p.sN = [3, 1, -2, -3, -1, 2][f]; p.aN = [-2, -1, 1, 2, 1, -1][f];
    }
    return p;
  }
  function legsFB(b, L, p, T) {
    var top = L.legs === 'robe' ? L.Tb : L.Tb + 1, bot = FEET - 1;
    [[9, p.liftL], [14, p.liftR]].forEach(function (lg) {
      b.part();
      var x = lg[0] + (L.legs === 'short' ? (lg[0] < 12 ? -1 : 1) : 0), lift = lg[1];
      if (L.legs !== 'robe') b.rect(x + 1, top + p.bob, 2, Math.max(1, bot - 1 - top - p.bob - lift), L.pants);
      b.rect(x, bot - 1 - lift, 3, 2, L.boot);
    });
  }
  function legsSide(b, L, p) {
    var top = L.legs === 'robe' ? L.Tb : L.Tb + 1, bot = FEET - 1;
    [[-p.sN, 0.7], [p.sN, 1]].forEach(function (lg, i) {
      b.part();
      var dx = Math.round(lg[0] / 2), x = 11, lift = i ? Math.max(0, -p.sN) >> 1 : Math.max(0, p.sN) >> 1;
      var pc = i ? L.pants : shade(L.pants || L.boot, 0.8), bc = i ? L.boot : shade(L.boot, 0.8);
      if (L.legs !== 'robe') b.line(x + 1, top + p.bob, x + 1 + dx, bot - 2 - lift, pc, 2);
      b.rect(x + dx, bot - 1 - lift, 4, 2, bc);
    });
  }
  function torsoFB(b, L, p, c) {
    b.part();
    for (var y = L.T; y <= L.Tb; y++) { var t = (y - L.T) / Math.max(1, L.Tb - L.T); b.sym(y + p.bob, Math.round(L.hw + (L.hwb - L.hw) * t), c); }
  }
  function torsoSide(b, L, p, c) {
    b.part();
    for (var y = L.T; y <= L.Tb; y++) { var t = (y - L.T) / Math.max(1, L.Tb - L.T), hw = Math.round(L.hw - 1 + (L.hwb - L.hw) * t); b.span(y + p.bob, 13 - hw, 12 + hw - 1, c); }
  }
  function armsFB(b, L, p, sleeve) {
    [-1, 1].forEach(function (sg) {
      b.part();
      var sw = sg * p.arm, x = sg < 0 ? 13 - L.hw - 2 : 12 + L.hw + 1, y0 = L.T + 1 + p.bob;
      b.rect(x, y0, 2, 5 + (sw > 0 ? 1 : 0), sleeve);
      b.rect(x, y0 + 5 + (sw > 0 ? 1 : 0), 2, 2, L.skin);
    });
  }
  function armSide(b, L, p, sleeve, far, hold) {
    b.part();
    var a = far ? -p.aN : p.aN, x0 = 12, y0 = L.T + 1 + p.bob, x1 = hold ? 18 : 12 + Math.round(a / 1.5), y1 = hold ? y0 + 4 : y0 + 6;
    var c = far ? shade(sleeve, 0.8) : sleeve;
    b.line(x0, y0, x1, y1 - 1, c, 2); b.rect(x1, y1, 2, 2, far ? shade(L.skin, 0.85) : L.skin);
  }
  function head(b, L, p, view) {
    b.part();
    var cy = L.H + p.bob;
    b.ell(12.5, cy, 6.5, 6, L.skin);
    return cy;
  }
  function eyesFront(b, L, p, cy, ey) {
    ey = cy + (ey || 1);
    if (p.blink) { b.px(9, ey + 1, DARK); b.px(10, ey + 1, DARK); b.px(15, ey + 1, DARK); b.px(16, ey + 1, DARK); return; }
    [9, 15].forEach(function (x) { b.px(x, ey, DARK); b.px(x, ey + 1, DARK); b.px(x + 1, ey, WHITE); b.px(x + 1, ey + 1, DARK); });
  }
  function eyeSide(b, L, p, cy, ey) {
    ey = cy + (ey || 1);
    if (p.blink) { b.px(16, ey + 1, DARK); b.px(17, ey + 1, DARK); return; }
    b.px(16, ey, DARK); b.px(16, ey + 1, DARK); b.px(17, ey, WHITE); b.px(17, ey + 1, DARK);
  }

  function drawElf(b, L, p) {
    var v = p.view, c = L.cloak, cy = L.H + p.bob, T = L.T + p.bob;
    // behind: cloak and long hair
    b.part();
    if (v === 'side') { for (var y = T; y <= L.Tb + 4; y++) b.span(y, 7 - ((y - T) >> 2), 12, c); }
    else if (v === 'front') { for (y = T; y <= L.Tb + 4; y++) b.sym(y, L.hwb + 1 + ((y - T) >> 3), shade(c, 0.85)); }
    b.part();
    if (v === 'front') { b.rect(6, cy, 2, 10, L.hair); b.rect(18, cy, 2, 10, L.hair); }
    else if (v === 'side') b.rect(6, cy - 2, 4, 12, L.hair);
    if (v === 'side') legsSide(b, L, p); else legsFB(b, L, p);
    if (v === 'side') armSide(b, L, p, c, true);
    torsoFB(b, L, p, L.coat);
    b.part(); b.span(T + 6, 13 - L.hw, 12 + L.hw, 0x5a3a24); b.px(12, T + 6, L.trim); b.px(13, T + 6, L.trim);   // belt
    if (v === 'back') { b.part(); for (y = T; y <= L.Tb + 5; y++) b.sym(y, L.hwb + 1 + ((y - T) >> 3), c); b.part(); b.rect(7, T - 1, 12, 3, light(c, 0.1)); }
    else { b.part(); b.sym(T, L.hw + 2, c); b.sym(T + 1, L.hw + 1, c); }                              // hood bunched as a collar
    if (v === 'front') { b.part(); b.line(9, T + 1, 16, T + 6, 0x7a5030); b.rect(16, T + 6, 3, 3, 0x8a5a34); }   // satchel strap and bag
    if (v === 'side') armSide(b, L, p, c, false, true); else armsFB(b, L, p, c);
    cy = head(b, L, p, v);
    b.part();                                                                                           // hair
    if (v === 'back') b.ell(12.5, cy, 6.5, 6, L.hair);
    else if (v === 'side') { b.ell(12.5, cy - 1, 6.5, 5, L.hair); b.rect(6, cy, 5, 6, L.hair); b.rect(14, cy - 2, 6, 2, L.skin); }
    else { b.ell(12.5, cy - 3, 6.5, 3.5, L.hair); b.rect(6, cy - 2, 2, 6, L.hair); b.rect(18, cy - 2, 2, 6, L.hair); b.set(12, cy, L.hair); b.set(13, cy - 0, L.hair); }
    b.part();                                                                                           // pointed ears
    if (v === 'side') { b.set(10, cy + 1, L.skin); b.set(9, cy, L.skin); b.set(8, cy - 1, L.skin); }
    else { b.set(5, cy + 1, L.skin); b.set(4, cy, L.skin); b.set(3, cy - 1, L.skin); b.set(20, cy + 1, L.skin); b.set(21, cy, L.skin); b.set(22, cy - 1, L.skin); }
    if (v !== 'back') { b.px(v === 'side' ? 9 : 16, cy - 4, L.leaf); b.px(v === 'side' ? 10 : 17, cy - 5, light(L.leaf, 0.3)); }   // leaf hairpin
    if (v === 'front') { eyesFront(b, L, p, cy); b.px(8, cy + 3, mix(L.skin, 0xf2606e, 0.4)); b.px(17, cy + 3, mix(L.skin, 0xf2606e, 0.4)); b.px(12, cy + 4, shade(L.skin, 0.6)); b.px(13, cy + 4, shade(L.skin, 0.6)); }
    if (v === 'side') { eyeSide(b, L, p, cy); b.px(19, cy + 2, L.skin); b.px(18, cy + 4, shade(L.skin, 0.6)); }
    // walking stick with a sprig, in the right hand
    b.part();
    var sx = v === 'side' ? 19 : v === 'front' ? 21 : 4;
    b.line(sx, T - 6, sx, FEET - 1, L.wood);
    b.part(); b.set(sx, T - 7, L.leaf); b.set(sx - 1, T - 8, L.leaf); b.set(sx + 1, T - 8, light(L.leaf, 0.3)); b.set(sx, T - 9, L.leaf);
  }

  function drawDwarf(b, L, p) {
    var v = p.view, cy = L.H + p.bob, T = L.T + p.bob, y;
    function pack(front) {                                                                            // frame pack with wares
      b.part();
      if (front) {
        b.rect(4, 5 + p.bob, 2, T - 1, L.wood); b.rect(20, 5 + p.bob, 2, T - 1, L.wood);
        b.part(); b.ell(12.5, 5 + p.bob, 10, 2.6, L.rug); b.span(4 + p.bob, 5, 20, light(L.rug, 0.25)); [7, 18].forEach(function (x) { b.px(x, 4 + p.bob, 0xe9bb4c); b.px(x, 5 + p.bob, 0xe9bb4c); b.px(x, 6 + p.bob, 0xe9bb4c); });
        b.part(); b.ell(3, 12 + p.bob, 2.2, 2.2, L.pot); b.px(3, 9 + p.bob, 0x453d63);
        return;
      }
      b.rect(5, 6 + p.bob, 16, T + 2 - 6, L.wood);
      b.part(); b.rect(6, 8 + p.bob, 6, 6, 0xa07a48); b.rect(13, 8 + p.bob, 7, 5, 0x8f6a3a);              // crates
      b.part(); b.ell(9, 18 + p.bob, 3, 3, L.pot); b.part(); b.rect(14, 15 + p.bob, 5, 7, 0x5a6a8a);      // pot, bundle
      b.part(); b.rect(4, 2 + p.bob, 18, 4, L.rug); b.span(3 + p.bob, 4, 21, 0xe9bb4c);                   // rolled rug
    }
    function packSide() {
      b.part(); b.rect(2, 4 + p.bob, 7, T + 4 - 4, L.wood);
      b.part(); b.rect(2, 7 + p.bob, 6, 5, 0xa07a48); b.part(); b.ell(4, 16 + p.bob, 2.5, 2.5, L.pot);
      b.part(); b.ell(5, 4 + p.bob, 3, 3, L.rug); b.px(5, 4 + p.bob, 0xe9bb4c); b.px(4, 3 + p.bob, shade(L.rug, 0.6));
    }
    if (v === 'front') pack(true); else if (v === 'side') packSide();
    if (v === 'side') legsSide(b, L, p); else legsFB(b, L, p);
    if (v === 'side') armSide(b, L, p, L.coat, true);
    torsoFB(b, L, p, L.coat);
    b.part(); b.span(T + 5, 13 - L.hwb, 12 + L.hwb, 0x4a2f1e); b.span(T + 6, 13 - L.hwb, 12 + L.hwb, 0x4a2f1e);   // belt
    if (v !== 'back') { b.px(12, T + 5, L.trim); b.px(13, T + 5, L.trim); b.px(12, T + 6, L.trim); b.px(13, T + 6, shade(L.trim, 0.7)); }
    if (v === 'side') armSide(b, L, p, L.coat, false); else armsFB(b, L, p, L.coat);
    cy = head(b, L, p, v);
    b.part();                                                                                           // felt cap with a fur band
    if (v === 'side') { b.ell(12.5, cy - 3, 6.5, 3.5, L.cap); b.part(); b.span(cy - 1, 6, 19, L.fur); b.span(cy, 6, 9, L.fur); }
    else { b.ell(12.5, cy - 3, 6.5, 3.5, L.cap); b.part(); b.span(cy - 1, 6, 19, L.fur); b.span(cy, 6, 7, L.fur); b.span(cy, 18, 19, L.fur); }
    if (v === 'back') { b.part(); b.ell(12.5, cy + 2, 6.5, 3.5, L.hair); pack(false); return; }
    b.part();                                                                                           // big braided beard
    if (v === 'side') {
      for (y = cy + 2; y <= T + 4; y++) b.span(y, 13, Math.min(20, 19 - ((y - cy - 2) >> 2)), L.hair);
      b.rect(15, T + 5, 2, 2, L.hair); b.px(15, T + 7, L.trim);
      eyeSide(b, L, p, cy, 1); b.px(19, cy + 2, mix(L.skin, 0xe07060, 0.35)); b.px(20, cy + 2, mix(L.skin, 0xe07060, 0.35));
      b.px(15, cy, shade(L.hair, 0.7)); b.px(16, cy, shade(L.hair, 0.7)); b.px(17, cy, shade(L.hair, 0.7));
    } else {
      for (y = cy + 3; y <= T + 4; y++) b.sym(y, Math.max(3, 6 - ((y - cy - 3) >> 2)), L.hair);
      b.span(cy + 2, 7, 18, L.hair);
      b.rect(9, T + 5, 2, 3, L.hair); b.rect(15, T + 5, 2, 3, L.hair); b.px(9, T + 8, L.trim); b.px(10, T + 8, L.trim); b.px(15, T + 8, L.trim); b.px(16, T + 8, L.trim);
      b.px(11, cy + 3, shade(L.hair, 0.7)); b.px(14, cy + 3, shade(L.hair, 0.7));                     // moustache line
      eyesFront(b, L, p, cy, 0);
      [8, 9, 10, 15, 16, 17].forEach(function (x) { b.px(x, cy - 1 + (x === 8 || x === 17 ? 1 : 0), shade(L.hair, 0.75)); });   // brows
      b.px(12, cy + 2, mix(L.skin, 0xe07060, 0.35)); b.px(13, cy + 2, mix(L.skin, 0xe07060, 0.35));    // nose
    }
  }

  function drawWizard(b, L, p) {
    var v = p.view, cy = L.H + p.bob, T = L.T + p.bob, y;
    var sx = v === 'side' ? 19 : v === 'front' ? 3 : 22;
    function staff() {
      b.part();
      for (y = 4 + p.bob; y < FEET; y++) b.set(sx + ((y >> 2) % 3 === 0 ? 1 : 0), y, L.wood);
      b.part(); b.rect(sx - 1, p.bob, 4, 5, 0x453d63);                                              // lantern cage
      b.px(sx, 1 + p.bob, L.orb); b.px(sx + 1, 1 + p.bob, light(L.orb, 0.6)); b.px(sx, 2 + p.bob, L.orb); b.px(sx + 1, 2 + p.bob, L.orb); b.px(sx, 3 + p.bob, shade(L.orb, 0.8));
    }
    if (v === 'back') staff();
    if (v === 'side') legsSide(b, L, p); else legsFB(b, L, p);
    if (v === 'side') armSide(b, L, p, L.coat, true);
    torsoFB(b, L, p, L.coat);                                                                          // patchwork robe
    b.part(); b.span(T + 4, 13 - L.hw - 1, 12 + L.hw + 1, L.sash);
    if (v !== 'side') { b.px(10, T + 5, L.sash); b.px(10, T + 6, L.sash); }
    b.part(); b.rect(v === 'back' ? 14 : 9, T + 8, 3, 3, L.patch); b.part(); b.rect(v === 'back' ? 8 : 15, T + 10, 2, 2, L.band);
    for (y = T + 8; y <= T + 10; y++) b.px((v === 'back' ? 14 : 9) + ((y & 1) ? 0 : 2), y, shade(L.patch, 0.6));        // darning stitches
    if (v === 'side') armSide(b, L, p, L.coat, false, true); else armsFB(b, L, p, L.coat);
    cy = head(b, L, p, v);
    if (v !== 'back') {                                                                                 // mossy beard with a twig in it
      b.part();
      if (v === 'side') { for (y = cy + 2; y <= T + 6; y++) b.span(y, 13, Math.min(20, 19 - ((y - cy) >> 2)), L.hair); b.px(17, T + 2, 0x6a8a3a); b.px(18, T + 3, 0x8a5a32); }
      else { for (y = cy + 3; y <= T + 7; y++) b.sym(y, Math.max(2, 5 - ((y - cy - 3) >> 2)), L.hair); b.span(cy + 2, 8, 17, L.hair); b.px(10, T + 3, 0x6a8a3a); b.px(11, T + 4, 0x8a5a32); }
    } else { b.part(); b.ell(12.5, cy + 1, 6.5, 4, mix(L.hair, 0x9aa080, 0.4)); }
    b.part();                                                                                           // floppy mustard hat
    for (y = cy - 4; y <= cy - 3; y++) b.span(y, v === 'side' ? 3 : 3, v === 'side' ? 22 : 22, L.hat);
    for (y = 0; y < cy - 4; y++) {
      var k = (cy - 4 - y) / (cy - 4), hw = Math.max(1, Math.round(6 * (1 - k * 0.8))), bend = Math.round(Math.pow(k, 2.2) * (v === 'side' ? -6 : 5));
      b.span(y, 13 - hw + bend, 12 + hw + bend, L.hat);
    }
    b.part(); b.span(cy - 5, 8, 17, L.band);
    if (v !== 'back') { b.part(); b.rect(14, cy - 8, 3, 2, L.patch); b.px(16, 1, 0xe9bb4c); }      // patch and a little brass bell
    if (v === 'front') {
      eyesFront(b, L, p, cy, 0);
      [8, 9, 10, 15, 16, 17].forEach(function (x) { b.px(x, cy - 1, light(L.hair, 0.3)); });
      b.px(12, cy + 2, mix(L.skin, 0xe07060, 0.3)); b.px(13, cy + 2, mix(L.skin, 0xe07060, 0.3));
    } else if (v === 'side') { eyeSide(b, L, p, cy, 0); b.px(19, cy + 1, L.skin); b.px(16, cy - 1, light(L.hair, 0.3)); b.px(17, cy - 1, light(L.hair, 0.3)); }
    if (v !== 'back') staff();
  }
  var DRAW = { 'elf-traveller': drawElf, 'dwarf-merchant': drawDwarf, 'wandering-wizard': drawWizard };
  function drawFrame(id, anim, dir, f) {
    var b = new Buf(), p = pose(anim, dir, f), L = LOOK[id];
    DRAW[id](b, L, p);
    if (p.flip) b.mirror();
    return finish(b);
  }
  function buildSheet(scene, id) {
    var key = 'gw-visitor-' + id;
    if (scene.textures.exists(key)) return key;
    var cv = document.createElement('canvas'); cv.width = COLS * FW; cv.height = 8 * FH;
    var g = cv.getContext('2d'), frames = [];
    [['idle', 2, 0], ['walk', 6, 4]].forEach(function (a) {
      DIRS.forEach(function (dir, di) {
        for (var f = 0; f < a[1]; f++) {
          var b = drawFrame(id, a[0], dir, f), ox = f * FW, oy = (a[2] + di) * FH;
          for (var i = 0; i < b.p.length; i++) if (b.p[i] !== null) { g.fillStyle = hex(b.p[i]); g.fillRect(ox + i % FW, oy + ((i / FW) | 0), 1, 1); }
          frames.push([a[0] + '-' + dir + '-' + f, ox, oy]);
        }
      });
    });
    scene.textures.addCanvas(key, cv);
    var T = scene.textures.get(key);
    safe('filter', function () { T.setFilter(Phaser.Textures.FilterMode.NEAREST); });
    frames.forEach(function (fr) { T.add(fr[0], 0, fr[1], fr[2], FW, FH); });
    return key;
  }
  function shadowTex(scene) {
    var key = 'gw-visitor-shadow';
    if (scene.textures.exists(key)) return key;
    var c = document.createElement('canvas'); c.width = 16; c.height = 6;
    var g = c.getContext('2d');
    for (var y = 0; y < 6; y++) for (var x = 0; x < 16; x++) {
      var dx = (x + 0.5 - 8) / 8, dy = (y + 0.5 - 3) / 3, d = dx * dx + dy * dy;
      if (d < 1) { g.fillStyle = 'rgba(34,20,58,' + (0.42 * (1 - d * 0.6)).toFixed(2) + ')'; g.fillRect(x, y, 1, 1); }
    }
    scene.textures.addCanvas(key, c);
    return key;
  }
  function panelTex(scene, w, h) {
    var key = 'gw-visitor-panel-' + w + 'x' + h;
    if (scene.textures.exists(key)) return key;
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d'), st = PARCH, bh = h - 2;
    ctx.fillStyle = st.edge; ctx.fillRect(1, 0, w - 2, bh); ctx.fillRect(0, 1, w, bh - 2);
    ctx.fillStyle = st.fill; ctx.fillRect(1, 1, w - 2, bh - 2);
    ctx.fillStyle = st.hi; ctx.fillRect(2, 1, w - 4, 1); ctx.fillRect(1, 2, 1, bh - 4);
    ctx.fillStyle = st.lo; ctx.fillRect(2, bh - 2, w - 4, 1); ctx.fillRect(w - 2, 2, 1, bh - 4);
    var cx = w >> 1;
    ctx.fillStyle = st.fill; ctx.fillRect(cx - 2, bh - 1, 4, 1); ctx.fillRect(cx - 1, bh, 2, 1);
    ctx.fillStyle = st.edge; ctx.fillRect(cx - 2, bh, 1, 1); ctx.fillRect(cx + 1, bh, 1, 1); ctx.fillRect(cx - 1, bh + 1, 2, 1);
    scene.textures.addCanvas(key, c);
    safe('filter', function () { scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); });
    return key;
  }

  // ---------------------------------------------------------------- A* over the logic grid (4-neighbour)
  var S = null;
  function free(gx, gy) { return gx >= 0 && gy >= 0 && gx < GRID_W && gy < GRID_H && !S.blocked.has(gx + ',' + gy); }
  function findPath(a, b) {
    if (!S) return null;
    var N = GRID_W * GRID_H, g = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), open = [];
    var si = a.gy * GRID_W + a.gx, ti = b.gy * GRID_W + b.gx;
    if (!free(a.gx, a.gy) || !free(b.gx, b.gy)) return null;
    g[si] = 0; open.push([Math.abs(a.gx - b.gx) + Math.abs(a.gy - b.gy), si]);
    while (open.length) {
      var bi = 0; for (var j = 1; j < open.length; j++) if (open[j][0] < open[bi][0]) bi = j;
      var cur = open.splice(bi, 1)[0][1];
      if (done[cur]) continue; done[cur] = 1;
      if (cur === ti) break;
      var cx = cur % GRID_W, cy = (cur / GRID_W) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cx + d[0], ny = cy + d[1]; if (!free(nx, ny)) return;
        var ni = ny * GRID_W + nx, ng = g[cur] + 1;
        if (ng < g[ni]) { g[ni] = ng; from[ni] = cur; open.push([ng + Math.abs(nx - b.gx) + Math.abs(ny - b.gy), ni]); }
      });
    }
    if (!done[ti]) return null;
    var out = [], k = ti; while (k !== -1) { out.unshift({ gx: k % GRID_W, gy: (k / GRID_W) | 0 }); k = from[k]; }
    return out;
  }
  function destCell(d) { var sp = d.spot && S.spots[d.spot]; return sp ? { gx: sp.gx, gy: sp.gy, facing: sp.facing } : d.cell ? { gx: d.cell.gx, gy: d.cell.gy, facing: d.facing } : null; }

  // ---------------------------------------------------------------- visitor life
  function facingOf(dx, dy) { return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up'); }
  function dayT() { var t = S.opts.getTime ? +S.opts.getTime() || 0 : 0.4; return ((t % 1) + 1) % 1; }
  function onDock(info) {
    if (!S || S.v || S.disabled || (GW.Guests && GW.Guests.active && GW.Guests.active())) return null;      // v52: one visitor at a time
    var t = dayT();
    if (t < 0.22 || t > 0.8) return null;
    if (Math.random() > (S.opts.chance == null ? 0.7 : S.opts.chance)) return null;
    var R = GW.Harbor && GW.Harbor.ROUTES && GW.Harbor.ROUTES.dock, entry = info.entry || (R && R.entry) || { gx: 39, gy: 14 };   // v9: either berth (info carries its own entry / walk / seat)
    var dests = DESTS.filter(function (d) { var c = destCell(d); return c && findPath(entry, c); });
    if (!dests.length) return null;
    var unseen = KINDS.filter(function (k) { return !S.recent[k.id]; }), K = pick(unseen.length ? unseen : KINDS);
    S.recent[K.id] = 1; if (Object.keys(S.recent).length >= KINDS.length) S.recent = {};
    var walkPts = info.walk || ((R && R.walk) || [[42.7, 14.05], [39.6, 14.05]]).map(function (w) { return { gx: w[0], gy: w[1] }; });
    var d = pick(dests), pier = [{ gx: info.step.gx, gy: info.step.gy }].concat(walkPts.map(function (w) { return { gx: w.gx, gy: w.gy }; }));
    var v = S.v = makeVisitor(K, d, info, pier, entry);
    return { hold: function () { return S && S.v === v; } };
  }
  function makeVisitor(K, d, boat, pier, entry) {
    var scene = S.scene, key = buildSheet(scene, K.id), id = 'visitor-' + (++S.uid);
    var v = { id: id, K: K, name: pick(K.names), dest: d, boat: boat, pier: pier, entry: entry, phase: 'disembark', t: 0, gx: (boat.seat || { gx: boat.berth.gx - 0.35 }).gx, gy: (boat.seat || { gy: boat.step.gy }).gy,
              face: 'left', anim: 'idle', fr: 0, seenMs: 0, act: 'Stepping off ' + boat.name };
    v.shadow = scene.add.image(0, 0, shadowTex(scene)).setScale(SCALE).setAlpha(0);
    v.spr = scene.add.image(0, 0, key, 'idle-left-0').setOrigin(0.5, FEET / FH).setScale(SCALE).setAlpha(0);
    if (K.id === 'wandering-wizard' && scene.textures.exists('gw-bulb')) v.glow = scene.add.image(0, 0, 'gw-bulb').setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(40, 40).setDepth(900101).setAlpha(0);
    safe('interactive', function () {
      v.spr.setInteractive({ useHandCursor: true });
      v.spr.on('pointerup', function (p) {
        if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || scene.wasDragged) return;
        sight(v, true);
        if (S.opts.onInfo) safe('onInfo', function () { S.opts.onInfo({ id: v.id, name: v.name, role: K.role, activity: v.act, kind: K.id }); });
        say(v, pick(['Well met!', 'Good day to you.', 'Lovely village.', K.lines[v.dest.id]]));
      });
    });
    v.pts = [{ gx: boat.step.gx, gy: boat.step.gy }];
    return v;
  }
  function removeVisitor(v) {
    safe('remove', function () { v.spr.destroy(); v.shadow.destroy(); if (v.glow) v.glow.destroy(); if (v.bubble) v.bubble.destroy(); });
    if (S.v === v) S.v = null;
  }
  function say(v, text) {
    safe('bubble', function () {
      if (v.bubble) v.bubble.destroy();
      var scene = S.scene, t = scene.add.text(0, 0, text, { fontFamily: FONT, fontSize: '12px', color: PARCH.ink, align: 'center', wordWrap: { width: 150 }, resolution: 3 }).setOrigin(0.5, 0.5);
      var tw = typeof t.width === 'number' ? t.width : text.length * 6, th = typeof t.height === 'number' ? t.height : 13;
      var w = Math.ceil((tw + 12) / 8) * 4, h = Math.ceil((th + 6) / 2) + 2;
      var bg = scene.add.image(0, 0, panelTex(scene, w, h)).setOrigin(0.5, 1).setScale(SCALE);
      t.setPosition(0, -h * SCALE + (h - 2) * SCALE / 2);
      v.bubble = scene.add.container(0, 0, [bg, t]).setDepth(UI_DEPTH);
      v.bubbleT = 2600 + text.length * 55;
    });
  }
  function sight(v, now) {
    if (S.seen[v.K.id]) return;
    if (!now && v.seenMs < 1000) return;
    S.seen[v.K.id] = 1;
    if (S.opts.onSight) safe('onSight', function () { S.opts.onSight(v.K.id); });
  }
  function visibleShare(x, y) {
    var cam = S.scene.cameras && S.scene.cameras.main, wv = cam && cam.worldView;
    if (!wv || !(wv.width > 0)) return 0;
    var x0 = x - FW, x1 = x + FW, y0 = y - FEET * SCALE, y1 = y + (FH - FEET) * SCALE;
    var ix = Math.max(0, Math.min(x1, wv.x + wv.width) - Math.max(x0, wv.x)), iy = Math.max(0, Math.min(y1, wv.y + wv.height) - Math.max(y0, wv.y));
    return (ix * iy) / ((x1 - x0) * (y1 - y0));
  }
  // walk along v.pts; returns true when the last point is reached
  function walk(v, dt) {
    var step = SPEED * dt / 1000;
    while (step > 0 && v.pts.length) {
      var p = v.pts[0], dx = p.gx - v.gx, dy = p.gy - v.gy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1e-4) v.face = facingOf(dx, dy);
      if (d <= step) { v.gx = p.gx; v.gy = p.gy; v.pts.shift(); step -= d; }
      else { v.gx += dx / d * step; v.gy += dy / d * step; step = 0; }
    }
    return !v.pts.length;
  }
  function stepVisitor(v, dt, time) {
    var t = dayT(), late = t > 0.84 || t < 0.2, L = v.K.lines, c;
    v.t += dt; v.anim = 'walk';
    switch (v.phase) {
      case 'disembark':                                                   // climb from the boat onto the T-head
        v.alpha = Math.min(1, v.t / 700);
        if (walk(v, dt * 0.6)) { v.phase = 'pier'; v.pts = v.pier.slice(1).concat([v.entry]); v.act = 'Walking up the pier'; say(v, L.arrive); }
        break;
      case 'pier':
        if (walk(v, dt)) {
          c = destCell(v.dest); var path = c && findPath(v.entry, c);
          if (!path) { v.phase = 'back'; v.pts = v.pier.slice().reverse(); break; }
          v.phase = 'walk'; v.pts = path.slice(1); v.act = 'Walking to ' + v.dest.label;
        }
        break;
      case 'walk':
        if (walk(v, dt)) {
          v.phase = 'linger'; v.t = 0; v.stay = rnd(12000, 18000); v.act = v.dest.act; c = destCell(v.dest);
          if (c && c.facing) v.face = c.facing;
          say(v, L[v.dest.id]);
        }
        break;
      case 'linger':
        v.anim = 'idle';
        if (v.t > v.stay * 0.55 && !v.said2) { v.said2 = true; say(v, pick(['Hmm, hmm.', 'Delightful.', 'I must tell the others about this place.', 'Now where did I put my map?'])); }
        if (v.t >= v.stay || late) {
          var back = findPath({ gx: Math.round(v.gx), gy: Math.round(v.gy) }, v.entry) || [v.entry];
          v.phase = 'return'; v.pts = back.slice(1).concat(v.pier.slice().reverse()); v.act = 'Heading back to ' + v.boat.name; say(v, L.leave);
        }
        break;
      case 'return': case 'back':
        if (walk(v, dt)) { v.phase = 'board'; v.t = 0; v.pts = [v.boat.seat ? { gx: v.boat.seat.gx, gy: v.boat.seat.gy } : { gx: v.boat.berth.gx - 0.35, gy: v.boat.step.gy }]; v.act = 'Boarding ' + v.boat.name; }
        break;
      case 'board':
        walk(v, dt * 0.6); v.alpha = Math.max(0, 1 - v.t / 700);
        if (v.t >= 700) { removeVisitor(v); return; }
        break;
    }
    if (v.phase !== 'disembark' && v.phase !== 'board') v.alpha = 1;
    // render
    var q = GW.iso(v.gx, v.gy), fps = v.anim === 'walk' ? 10 : 3, n = v.anim === 'walk' ? 6 : 2;
    var fr = Math.floor(time * fps / 1000) % n;
    v.spr.setFrame(v.anim + '-' + v.face + '-' + fr);
    v.spr.setPosition(q.x, q.y).setDepth(GW.depth(v.gx, v.gy) + 4).setAlpha(v.alpha);
    v.shadow.setPosition(q.x + 3, q.y + 1).setDepth(GW.depth(v.gx, v.gy) + 2).setAlpha(v.alpha);
    v.x = q.x; v.y = q.y;
    if (v.glow) { var k = Math.max(0, Math.min(1, (t - 0.68) / 0.12)) + (t < 0.26 ? 0.6 : 0); v.glow.setPosition(q.x + (v.face === 'left' ? -18 : v.face === 'right' ? 18 : v.face === 'down' ? -19 : 19), q.y - 66).setAlpha(Math.min(1, k) * v.alpha); }
    if (v.bubble) {
      v.bubble.setPosition(q.x, q.y - 74);
      v.bubbleT -= dt; if (v.bubbleT < 500) v.bubble.setAlpha(Math.max(0, v.bubbleT / 500));
      if (v.bubbleT <= 0) { v.bubble.destroy(); v.bubble = null; }
    }
    if (visibleShare(q.x, q.y) >= 0.6 && v.alpha > 0.5) { v.seenMs += dt; sight(v, false); } else v.seenMs = 0;
  }

  // ---------------------------------------------------------------- public API
  Vis.KINDS = KINDS;
  Vis.DESTS = DESTS;
  Vis.findPath = function (a, b) { return safe('path', function () { return findPath(a, b); }); };
  Vis.install = function (scene, opts) {
    if (!scene) return null;
    opts = opts || {};
    var w = opts.world || {}, blocked = new Set();
    if (w.blocked && w.blocked.forEach) w.blocked.forEach(function (k) { blocked.add(k); });
    (opts.extraBlocked || []).forEach(function (k) { blocked.add(k); });
    if (!w.blocked && GW.World && GW.World.plan) safe('plan', function () { GW.World.plan().blocked.forEach(function (k) { blocked.add(k); }); });
    var spots = w.spots || (GW.World && GW.World.plan ? GW.World.plan().spots : {});
    S = { scene: scene, opts: opts, blocked: blocked, spots: spots, v: null, uid: 0, seen: {}, recent: {} };
    safe('sheets', function () { KINDS.forEach(function (K) { buildSheet(scene, K.id); }); shadowTex(scene); });
    if (GW.Harbor && GW.Harbor.onDock) GW.Harbor.onDock(onDock);
    else warn('GW.Harbor.onDock missing: no boats will bring visitors');
    return { kinds: KINDS.map(function (k) { return k.id; }) };
  };
  Vis.update = function (time, delta) {
    if (!S || !S.v) return;
    safe('update', function () { stepVisitor(S.v, Math.min(100, Math.max(0, delta || 0)), time); });
  };
  // v52: js/guests.js uses the same speech bubble. holder: { bubble, bubbleT }
  Vis.say = function (holder, text) { if (S) say(holder, text); };
  Vis.list = function () {
    if (!S || !S.v) return [];
    var v = S.v;
    return [{ id: v.id, name: v.name, role: v.K.role, activity: v.act, kind: v.K.id, x: v.x, y: v.y, gx: v.gx, gy: v.gy, phase: v.phase }];
  };
})();
