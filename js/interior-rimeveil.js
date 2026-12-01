/* Griffinwood Village - js/interior-rimeveil.js (v16, agent B)
 * Two interiors inside the Rimeveil (the ice realm behind the Brinehaven ruin gate), both noZone rooms opened from the realm map
 * with GW.Interior.go(key); the door / stair in each room (or Esc, or the close button) leaves back to the realm with
 * GW.Interior.close(), the same way the Brinehaven cottages do.
 *   'rim-inn'          The Hollow Hearth Inn: an ice-cave inn, blue-white block walls, a roaring hearth, three patrons frozen mid-toast,
 *                      a bar with the innkeeper Hild Rimestead, a frost-fox asleep on the hearth rug, a very firm sign about licking.
 *   'rim-observatory'  The Aurora Observatory: a star-ring floor, a great ice lens on a brass stand, star charts scratched on ice
 *                      sheets, a shelf of jars with a trapped star in each, ice moths drifting under the roof.
 * Both windows show the same endless aurora night (no day / dusk / night variants: the Rimeveil has no sun); the aurora shimmers.
 * Eggs (5, room key = the room):
 *   'rim-inn-frozen-toast'  'rim-inn-mitten-colony'  'rim-obs-lens'  'rim-obs-aurora-chart'  'rim-obs-star-ice'
 * Audio: reuses existing beds through GW.Audio.setRoomAmbience (inn: 'bedroom'; observatory: 'staircase' for its chimes), fail soft.
 * All art, names and jokes are original. Load after js/interior.js.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX;
  var IC = ['#eaf6ff', '#cfe6f6', '#a9cde6', '#7fa9c8', '#56809f', '#35567a'];   // ice ramp, light to dark
  var GEOM_INN = { nx: 8, ny: 7, wh: 132 }, GEOM_OBS = { nx: 7, ny: 7, wh: 140 };
  var IWIN = { u0: 22, w: 40, v0: 34, h: 62 };       // inn: the frosted window (right wall)
  var HEARTH = { u0: 80, w: 28 };                     // inn: the hearth (right wall)
  var IDOOR = { u0: 78, w: 26 };                      // inn: the door (left wall)
  var OWIN = { u0: 14, w: 66, v0: 24, h: 96 };        // observatory: the great window (right wall)
  var ODOOR = { u0: 70, w: 26 };                      // observatory: the stair down (left wall)
  var SHELF = { u0: 88, u1: 110 };                    // observatory: the star-ice shelf (right wall)

  // ---- v16 restyle: the residents in the village sprite style (GW.Sprites._drawChar for Hild; creatures.js-style part/finish
  //      pixel buffer for the fox and the moths: shading by part order and a soft dark outline)
  var PDK = 0x2b1c30;
  function pu(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function pmx(a, b, t) { var A = pu(a), B = pu(b); return (Math.round(A[0] + (B[0] - A[0]) * t) << 16) | (Math.round(A[1] + (B[1] - A[1]) * t) << 8) | Math.round(A[2] + (B[2] - A[2]) * t); }
  function psh(c, k) { var a = pu(c); return pmx((Math.round(a[0] * k) << 16) | (Math.round(a[1] * k) << 8) | Math.round(a[2] * k), 0x2a3458, (1 - k) * 0.45); }
  function plt(c, t) { return pmx(c, 0xf4fbff, t); }
  function Pix(w, h) { this.w = w; this.h = h; this.id = 1; this.p = new Array(w * h).fill(null); this.k = new Int16Array(w * h); this.f = new Uint8Array(w * h); }
  Pix.prototype.part = function () { this.id++; return this; };
  Pix.prototype.set = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; this.p[i] = c; this.k[i] = this.id; this.f[i] = 0; };
  Pix.prototype.px = function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; if (this.p[i] === null) this.k[i] = this.id; this.p[i] = c; this.f[i] = 1; };
  Pix.prototype.rect = function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c); };
  Pix.prototype.ell = function (cx, cy, rx, ry, c) { for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(x, y, c); } };
  Pix.prototype.finish = function () {
    var W = this.w, H = this.h, src = this.p, K = this.k, F = this.f, out = src.slice(), x, y, i, c, k;
    function kid(a, b) { return (a < 0 || b < 0 || a >= W || b >= H || src[b * W + a] === null) ? 0 : K[b * W + a]; }
    function col(a, b) { return (a < 0 || b < 0 || a >= W || b >= H) ? null : src[b * W + a]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x; c = src[i]; if (c === null || F[i]) continue; k = K[i];
      var u = kid(x, y - 1), l = kid(x - 1, y), r = kid(x + 1, y), d = kid(x, y + 1), lit = u < k || l < k, dark = r < k || d < k;
      if (u > k) c = psh(c, dark ? 0.72 : 0.84); else if (lit && !dark) c = plt(c, 0.24); else if (dark && !lit) c = psh(c, 0.74);
      out[i] = c;
    }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (src[y * W + x] !== null) continue;
      var nb = col(x, y + 1); if (nb === null) nb = col(x + 1, y); if (nb === null) nb = col(x - 1, y); if (nb === null) nb = col(x, y - 1);
      if (nb !== null) out[y * W + x] = pmx(psh(nb, 0.42), PDK, 0.55);
    }
    this.p = out; return this;
  };
  function bufsToCanvas(bufs, w, h) {
    var o = mk(w * bufs.length, h), img = o.g.createImageData(w * bufs.length, h), d = img.data;
    bufs.forEach(function (b, f) { for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * w * bufs.length + f * w + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; } });
    o.g.putImageData(img, 0, 0); return o.c;
  }
  // Hild Rimestead: the village body generator, a dusty-blue felt hat, a grey braid, an ice-blue dress. 26 x 36 frames like every villager.
  var HILD = { id: 'rim-hild', style: 'sun', hat: 0x8aa6c4, coat: 0x3a6a8a, skin: 0xe8c8a8, hair: 0xb0b8c8, accent: 0xf4efe0, glove: 0xe8c8a8, shoe: 0x45281a };
  var HFW = 26, HFH = 36;
  function hildSheet() {                                    // f0 idle, f1/f2 wiping (the arm-forward sweep frames, with no broom drawn: hands only)
    if (!(GW.Sprites && typeof GW.Sprites._drawChar === 'function')) return null;
    var frames = [GW.Sprites._drawChar(HILD, { anim: 'idle', dir: 'down', f: 0 }), GW.Sprites._drawChar(HILD, { anim: 'idle', dir: 'down', f: 1 }), GW.Sprites._drawChar(HILD, { anim: 'idle', dir: 'down', f: 2 })];
    try { var w1 = GW.Sprites._drawChar(HILD, { anim: 'wave', dir: 'down', f: 1 }), w2 = GW.Sprites._drawChar(HILD, { anim: 'wave', dir: 'down', f: 3 }); frames = [frames[0], w1, w2, frames[2]]; } catch (e) { /* idle only */ }
    return { c: bufsToCanvas(frames, HFW, HFH), n: frames.length };
  }
  // the frost-fox, curled asleep: 24 x 12, two breathing frames, faces left
  function foxBuf(f) {
    var b = new Pix(24, 12), up = f ? 1 : 0, FUR = 0xeef6fc, FURD = 0xbcd6ea, TIP = 0x7ab0d8;
    b.part(); b.ell(17, 8.5 - up * 0.5, 6, 2.6 + up * 0.3, FUR); b.ell(21, 7.5, 2.4, 1.8, TIP); b.px(22, 7, 0xd6ecf8);            // the tail, wrapped round
    b.part(); b.ell(12, 8 - up * 0.5, 8.5, 3.4 + up * 0.5, FUR); b.ell(12, 10, 6, 1.2, FURD);                                    // the curled body
    b.part(); b.ell(5, 8, 3.6, 2.8, FUR); b.ell(3, 9, 2, 1.4, 0xf8fbff);                                                         // head on the paws
    b.part(); b.rect(4, 3, 2, 3, FUR); b.px(5, 2, FUR); b.rect(7, 4, 2, 2, FUR); b.px(8, 3, FUR); b.px(5, 4, 0xf2c8d4);           // ears
    b.px(4, 8, 0x35567a); b.px(5, 8, 0x35567a); b.px(1, 9, 0x35567a); b.px(9, 6, 0xffffff); b.px(14, 5 - up, 0xffffff);
    b.px(18, 9, 0x8a6a5a);                                                                                                       // the small burn mark on the tail
    return b.finish();
  }
  // an ice moth: wings up, level, down. 12 x 8
  function mothBuf(n) {
    var b = new Pix(12, 8), wy = [0, 2, 3][n], wh = [3, 3, 2][n];
    b.part(); b.ell(3, wy + 1.8, 2.6, wh * 0.6 + 0.4, 0xcfe6f6); b.ell(8, wy + 1.8, 2.6, wh * 0.6 + 0.4, 0xcfe6f6);
    b.px(2, wy + 1, 0xffffff); b.px(9, wy + 1, 0xffffff); b.px(3, wy + 2, 0x8ac4e8); b.px(8, wy + 2, 0x8ac4e8);
    b.part(); b.rect(5, 2, 2, 4, 0x7aa0c8); b.px(4, 1, 0x7aa0c8); b.px(7, 1, 0x7aa0c8);
    return b.finish();
  }
  var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['111', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '111', '011'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'], W: ['101', '101', '101', '111', '101'], X: ['101', '101', '010', '101', '101'], Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'], '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '4': ['101', '101', '111', '001', '001'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink, bg) {
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, GOLDD); R(q, 1, 1, w - 2, h - 2, bg || '#16243a');
    lines.forEach(function (l, li) {
      var x = 2, y = 2 + li * 6; for (i = 0; i < l.length; i++) {
        if (l[i] === ' ') { x += 2; continue; }
        (FONT[l[i]] || FONT.O).forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); });
        x += 4;
      }
    });
    return c.c;
  }
  function archF(F, u0, w, v0, h, col) { var r = w / 2; for (var k = 0; k < w; k++) { var dx = k + 0.5 - r, top = v0 + h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); F(u0 + k, v0, 1, Math.round(top - v0), col); } }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function wpf(wall, u, v) { var G = L.G(); return wall === 'R' ? [G.OX + u, G.OY + Math.floor(u / 2) - v] : [G.OX - 1 - u, G.OY + Math.floor(u / 2) - v]; }
  function wallRect(wall, u0, u1, v0, v1) {
    var q = [wpf(wall, u0, v0), wpf(wall, u1, v0), wpf(wall, u1, v1), wpf(wall, u0, v1)], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function ambience(sc, key) {
    function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
    sc.ambOn = true; amb(key);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* the tick covers it */ }
  }
  function leave(id, line, ox, oy) {            // an exit click zone: a word, then the room closes back to the realm
    return function (sc) { sc.say(line, ox, oy, 'parch'); setTimeout(function () { if (GW.Interior && GW.Interior.close && GW.Interior.isOpen && GW.Interior.isOpen() && GW.Interior.current() === id) GW.Interior.close(); }, 700); };
  }

  // ------------------------------------------------------------------ the aurora (window picture and its shimmer)
  function pano(w, h, only, seed) {
    var c = cvs(w, h), q = c.g, r = rng(seed), x, y, i, hz = Math.round(h * 0.62);
    if (!only) {
      for (y = 0; y < hz; y++) R(q, 0, y, w, 1, mix('#070a24', '#12425e', Math.pow(y / hz, 1.5)));
      for (i = 0; i < w * hz / 14; i++) R(q, r() * w | 0, r() * hz * 0.85 | 0, 1, 1, r() < 0.3 ? '#bfe8ff' : '#eef6ff');
    }
    var cols = [[90, 255, 190], [70, 200, 255], [170, 110, 255]];
    for (var b = 0; b < 3; b++) {
      var ph = b * 2.1 + seed * 0.3, base = hz * (0.2 + b * 0.11);
      for (x = 0; x < w; x++) {
        var yc = base + Math.sin(x * 0.13 + ph) * h * 0.05 + Math.sin(x * 0.05 + ph * 2) * h * 0.05, len = hz * 0.46;
        for (y = 0; y < len; y++) { var a = Math.pow(1 - y / len, 1.6) * (only ? 0.95 : 0.85 - b * 0.1) * (0.6 + 0.4 * Math.sin(x * 0.4 + b)); q.fillStyle = 'rgba(' + cols[b].join(',') + ',' + a.toFixed(3) + ')'; q.fillRect(x, Math.round(yc + y), 1, 1); }
      }
    }
    if (only) return c.c;
    for (x = 0; x < w; x++) { var ph2 = hz - 2 - Math.round(Math.abs(Math.sin(x * 0.11 + 1)) * 7 + Math.abs(Math.sin(x * 0.037)) * 6); R(q, x, ph2, 1, hz - ph2 + 1, '#0c2a44'); if (x % 3 === 0) R(q, x, ph2, 1, 1, '#9fd8f0'); }
    for (y = hz; y < h; y++) R(q, 0, y, w, 1, mix('#0a2440', '#06142c', (y - hz) / Math.max(1, h - hz)));
    for (i = 0; i < 9; i++) { var cx = r() * w | 0, cy = hz + 2 + (r() * (h - hz - 4) | 0); for (var k = 0; k < 5; k++) { R(q, cx + k * 2, cy + (k % 2), 2, 1, '#6fe0ff'); } }
    function isle(cx2, cy2, rw, hearth) { ell(q, cx2, cy2 + 1, rw, 3, '#2a587a'); ell(q, cx2, cy2, rw, 3, '#a8d8f0'); ell(q, cx2, cy2 - 1, rw - 2, 2, '#e8f8ff'); if (hearth) { R(q, cx2, cy2 - 3, 2, 2, '#ff9a3a'); R(q, cx2, cy2 - 4, 1, 1, '#ffe27a'); } }
    isle(Math.round(w * 0.3), hz + 6, 7, true); isle(Math.round(w * 0.74), hz + 10, 5, false);
    return c.c;
  }
  function glass(wq, win, pan, WH) {                 // copy a panorama into a window's arch (wall space, with mullions)
    var rd = win.w / 2, u, hh, dx, top;
    for (u = 0; u < win.w; u++) { dx = u + 0.5 - rd; top = win.v0 + win.h - rd + Math.sqrt(Math.max(0, rd * rd - dx * dx)); hh = Math.round(top - win.v0); wq.g.drawImage(pan, u, win.h - hh, 1, hh, win.u0 + u, WH - win.v0 - hh, 1, hh); }
  }
  function mullions(wq, win, WH) {
    var m = '#27456a'; R(wq.g, win.u0 + Math.floor(win.w / 2), WH - win.v0 - win.h, 1, win.h, m);
    R(wq.g, win.u0, WH - win.v0 - Math.round(win.h * 0.34), win.w, 1, m); R(wq.g, win.u0, WH - win.v0 - Math.round(win.h * 0.68), win.w, 1, m);
  }
  function shearR(G, src) { var Lc = mk(G.RW, G.RH); for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, G.WH, G.OX + u, G.OY + Math.floor(u / 2) - G.WH, 1, G.WH); return Lc.c; }
  function overlaysFor(win, seed) {
    return function (art) {
      var G = L.G(), out = {}, wR = mk(G.NX * 16, G.WH), blank = mk(G.RW, G.RH).c;
      glass(wR, win, pano(win.w, win.h, false, seed), G.WH); mullions(wR, win, G.WH);
      var v = shearR(G, wR.c); out.day = v; out.dusk = v; out.night = v; out.door = blank; out.shaft = mk(G.RW, G.RH).c;
      var wa = mk(G.NX * 16, G.WH); glass(wa, win, pano(win.w, win.h, true, seed), G.WH); art.auroraTex = shearR(G, wa.c);
      return out;
    };
  }

  // ------------------------------------------------------------------ shared wall paint: ice blocks, icicles, a timber beam
  function iceWall(F, D, len, r2, WH) {
    var u, v, i;
    F(0, 0, len, WH, D(IC[2]));
    for (v = 0; v < WH; v += 9) { var off = (v / 9) % 2 ? 7 : 0; for (u = -off; u < len; u += 15) { var c = [IC[0], IC[1], IC[2], IC[1], IC[3]][(r2() * 5) | 0]; F(Math.max(0, u + 1), v + 1, 13, 7, D(c)); F(Math.max(0, u + 1), v + 7, 13, 1, D(IC[4])); F(Math.max(0, u + 1), v + 1, 13, 1, D(mix(c, '#ffffff', 0.5))); } }
    for (i = 0; i < len * WH / 38; i++) F(r2() * len | 0, r2() * WH | 0, 1, 1, D(r2() < 0.4 ? '#ffffff' : IC[4]));
    F(0, 0, len, 10, D(IC[5])); F(0, 10, len, 2, D(IC[4])); F(0, 0, len, 1, D('#1c2e4a'));
    for (u = 4; u < len - 4; u += 12) { F(u, 2, 8, 6, D(IC[4])); F(u, 7, 8, 1, D(IC[3])); }
    F(0, WH - 14, len, 8, D(WOODD)); F(0, WH - 7, len, 1, D(WOODH)); F(0, WH - 14, len, 1, D(WOODX));
    for (u = 3; u < len; u += 11) F(u, WH - 13, 1, 6, D(WOOD));
    F(0, WH - 6, len, 6, D(IC[3])); F(0, WH - 6, len, 1, D(IC[1])); F(0, WH - 1, len, 1, D(IC[0]));
    for (u = 5; u < len - 3; u += 7 + (r2() * 9 | 0)) { var il = 4 + (r2() * 9 | 0); for (var k = 0; k < il; k++) F(u + (k > il - 3 ? 1 : 0), WH - 14 - k - 1, k > il - 3 ? 1 : 2, 1, D(k < 2 ? IC[1] : IC[0])); }
  }
  function windowF(F, D, w, WH) {
    archF(F, w.u0 - 4, w.w + 8, w.v0 - 3, w.h + 7, D(IC[5])); archF(F, w.u0 - 3, w.w + 6, w.v0 - 2, w.h + 5, D(IC[3])); archF(F, w.u0 - 1, w.w + 2, w.v0 - 1, w.h + 2, D(IC[1]));
    archF(F, w.u0, w.w, w.v0, w.h, D('#0c2a44'));
    F(w.u0 - 6, w.v0 - 5, w.w + 12, 3, D(IC[0])); F(w.u0 - 6, w.v0 - 5, w.w + 12, 1, D(IC[4]));
    F(w.u0 + w.w / 2 - 3, w.v0 + w.h + 1, 7, 4, D(IC[0])); void WH;
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(14,30,56,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var ww = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - ww, c[1] + j, ww * 2, 1); } }

  // =================================================================== THE HOLLOW HEARTH INN
  var INN = null;
  function innFloor(ix, iy, x, y) {
    var dx = (ix - 5.9) / 1.9, dy = (iy - 2.0) / 1.15, rr = Math.sqrt(dx * dx + dy * dy);
    if (rr < 1) {
      if (rr > 0.9) return '#3a1812'; if (rr > 0.82) return '#e8a040'; if (rr > 0.6) return ((x + y) & 3) === 0 ? '#c84a2a' : '#b8402a';
      if (rr > 0.52) return '#e8a040'; if (rr > 0.25) return ((x * 3 + y) % 5) === 0 ? '#a83a26' : '#8a2a22'; return '#d8803a';
    }
    var r = Math.floor(iy / 0.9), off = (r % 2) * 0.5, cI = Math.floor((ix + off) / 1.1), fu = (ix + off) / 1.1 - cI, fv = iy / 0.9 - r;
    var base = ['#bcd6e8', '#b0cde2', '#c6deee', '#a8c6dc'][(cI * 5 + r * 3) & 3];
    if (fu < 0.04 || fv < 0.07) return '#6f93b0';
    if (((x * 13 + y * 7) % 19) === 0) base = mix(base, '#ffffff', 0.5);
    if (fu < 0.1 || fv < 0.14) base = mix(base, '#e8f6ff', 0.35);
    return base;
  }
  function frozenFolk(g, cx, by, coat, hat, dir) {    // a patron caught mid-toast, glazed with ice
    R(g, cx - 5, by - 13, 10, 13, OUT); R(g, cx - 4, by - 12, 8, 11, coat); R(g, cx - 4, by - 12, 2, 11, mix(coat, '#ffffff', 0.3)); R(g, cx - 4, by - 2, 8, 1, mix(coat, '#000000', 0.3));
    R(g, cx - 4, by - 21, 8, 9, OUT); R(g, cx - 3, by - 20, 6, 7, '#d6ecf8'); R(g, cx - 2, by - 18, 1, 1, '#35567a'); R(g, cx + 1, by - 18, 1, 1, '#35567a'); R(g, cx - 1, by - 15, 2, 1, '#35567a');
    R(g, cx - 4, by - 23, 8, 3, OUT); R(g, cx - 3, by - 23, 6, 2, hat); R(g, cx - 3, by - 24, 6, 1, mix(hat, '#ffffff', 0.4));
    var ax = cx + dir * 5;                                           // the raised arm and mug
    R(g, ax - (dir < 0 ? 1 : 0), by - 22, 2, 11, OUT); R(g, ax - (dir < 0 ? 0 : -1) - 1 + (dir < 0 ? 0 : 1), by - 21, 1, 9, coat);
    R(g, ax + dir * 2 - 2, by - 29, 6, 7, OUT); R(g, ax + dir * 2 - 1, by - 28, 4, 5, '#e0a840'); R(g, ax + dir * 2 - 1, by - 28, 1, 5, '#f8d070'); R(g, ax + dir * 2 - 1, by - 31, 5, 3, '#ffffff'); R(g, ax + dir * 2, by - 32, 2, 1, '#ffffff');
    g.fillStyle = 'rgba(176,222,250,0.34)'; g.fillRect(cx - 5, by - 24, 10, 24);
    for (var k = 0; k < 14; k++) R(g, cx - 5 + ((k * 7) % 10), by - 24 + ((k * 5) % 24), 1, 1, k % 3 ? '#ffffff' : '#9fd8f0');
  }
  function paintInn() {
    L.setGeom(GEOM_INN);
    if (INN) return INN;
    var G = L.G(), WH = G.WH, i, k;
    function wallPaint(F, D, len, lit, r2) {
      iceWall(F, D, len, r2, WH);
      if (lit) {
        windowF(F, D, IWIN, WH);
        // the hearth: a rubble-stone surround, a deep opening, logs and fire, a thick mantel and a chimney breast
        var h = HEARTH, u0 = h.u0, w = h.w;
        F(u0 - 8, 0, w + 16, 118, D('#8a93a4'));
        for (var v = 4; v < 118; v += 8) { F(u0 - 8, v, w + 16, 1, D('#5a6478')); for (var u = u0 - 8 + ((v / 8) & 1 ? 4 : 0); u < u0 + w + 8; u += 9) F(u, v, 1, 8, D('#5a6478')); }
        F(u0 - 8, 0, 2, 118, D('#b6bfce')); F(u0 + w + 6, 0, 2, 118, D('#5a6478'));
        archF(F, u0 - 2, w + 4, 0, 50, D('#5a6478')); archF(F, u0, w, 0, 46, D('#1c0c10'));
        F(u0 + 2, 0, w - 4, 22, D('#7a2a12')); F(u0 + 4, 2, w - 8, 4, D('#4a2a18')); F(u0 + 6, 5, w - 12, 3, D('#6a3a20'));
        F(u0 + 6, 7, w - 12, 12, D('#e8601e')); F(u0 + 9, 9, w - 18, 14, D('#ff9a2a')); F(u0 + 11, 11, w - 22, 12, D('#ffd24a')); F(u0 + 13, 12, w - 26, 8, D('#fff2a0'));
        F(u0 - 12, 74, w + 24, 6, D('#6a4a30')); F(u0 - 12, 79, w + 24, 1, D('#a8805a')); F(u0 - 12, 74, w + 24, 1, D('#3a2616'));
        // the mantel's mitten colony: tiny mittens, a few with tiny doors, one in a tiny crown
        var mc = ['#d8483f', '#3f7a96', '#f2c44e', '#7a5ac0', '#e8f0e8', '#5aa852', '#e8883a', '#c0508a'];
        for (i = 0; i < 9; i++) { var mu = u0 - 8 + i * 6 + (i % 2); F(mu, 80, 5, 6, D(OUT)); F(mu + 1, 80, 3, 5, D(mc[i % 8])); F(mu - 1, 83, 2, 2, D(mc[i % 8])); F(mu + 1, 84, 3, 1, D(mix(mc[i % 8], '#000000', 0.3))); }
        F(u0 + 2 * 6 - 8 + 2, 86, 3, 1, D(GOLD)); F(u0 + 2 * 6 - 8 + 2, 87, 1, 1, D(GOLD)); F(u0 + 2 * 6 - 8 + 4, 87, 1, 1, D(GOLD));
        for (i = 0; i < 2; i++) { var du2 = u0 - 6 + 20 + i * 17; F(du2, 80, 3, 4, D('#2a1830')); F(du2, 84, 3, 1, D('#f0d070')); }
        F(u0 + w + 5, 80, 1, 9, D(IRON[2])); F(u0 + w + 5, 87, 4, 3, D('#f6ecc4'));
      } else {
        // the left wall: the door (frosted planks, iron bands, a lantern beside it) and the bar's mug shelf
        var du = IDOOR.u0, dw = IDOOR.w;
        archF(F, du - 3, dw + 6, 0, 58, D(IC[5])); archF(F, du - 2, dw + 4, 0, 56, D(IC[3])); archF(F, du, dw, 0, 52, D('#5a3c28'));
        for (i = du + 3; i < du + dw - 1; i += 4) F(i, 2, 1, 46, D('#3a2418'));
        F(du, 14, dw, 3, D(IRON[1])); F(du, 34, dw, 3, D(IRON[1])); F(du + dw - 7, 24, 2, 3, D(GOLD)); F(du, 0, dw, 2, D(IC[0]));
        for (i = 0; i < 6; i++) F(du + 2 + i * 4, 49 - (i % 2) * 2, 2, 3 + (i % 3), D(IC[0]));
        F(du - 12, 60, 2, 10, D(IRON[2])); F(du - 14, 52, 6, 8, D(IRON[1])); F(du - 13, 53, 4, 6, D('#ffd070'));
        F(26, 40, 50, 3, D(WOOD)); F(26, 43, 50, 1, D(WOODD)); F(26, 39, 50, 1, D(WOODH));
        var mugc = ['#d8a040', '#c8503a', '#3f7a96', '#e8dcc0', '#7a5ac0'];
        for (i = 0; i < 9; i++) { var mu2 = 28 + i * 5.4 | 0; F(mu2, 43, 4, 4, D(OUT)); F(mu2 + 1, 43, 2, 3, D(mugc[i % 5])); F(mu2 + 3, 44, 1, 2, D(OUT)); }
        F(14, 63, 2, 7, D(IRON[2])); F(10, 60, 10, 6, D('#6a8aa8')); F(11, 61, 8, 1, D('#cfe6f6'));       // a wall-hung ice-pick, for stubborn ice
      }
      return null;
    }
    var floorKit = L.roomKit({ seed: 91, noWindow: true, door: { none: true, u0: 400 }, floorFn: innFloor, wallPaint: wallPaint });
    var K = floorKit, g = K.g, gg = K.gg, mg = K.mg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    function wp(wall, u, v) { return wpf(wall, u, v); }
    function plaqueAt(wall, u, v, lines, ink, bg) { var cv = plaqueCanvas(lines, ink, bg), p = wp(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('L', IDOOR.u0 + IDOOR.w / 2, 64, ['OUT'], GOLDH);
    plaqueAt('L', 46, 82, ['DO NOT', 'LICK THE', 'WALLS'], '#ffb0a0');
    plaqueAt('R', HEARTH.u0 + HEARTH.w / 2, 100, ['POP 41'], '#fff2c0');
    function sconce(wall, u, v) { var p = wp(wall, u, v); R(g, p[0] - 1, p[1] - 3, 3, 6, IRON[1]); R(g, p[0] - 3, p[1] + 1, 7, 2, IRON[2]); K.candle(p[0], p[1] + 1, 4, false); }
    sconce('R', 8, 72); sconce('R', 66, 60); sconce('L', 12, 80); sconce('L', 106, 60);
    // ---- hearth flames, glow and warmth (the flame sprites are the framework's)
    var hf = [[HEARTH.u0 + 9, 10], [HEARTH.u0 + 15, 14], [HEARTH.u0 + 21, 10], [HEARTH.u0 + 12, 7], [HEARTH.u0 + 18, 8]];
    hf.forEach(function (f) { var p = wp('R', f[0], f[1]); art.flames.push([p[0], p[1]]); });
    var hc = wp('R', HEARTH.u0 + HEARTH.w / 2, 18); halo(gg, hc[0], hc[1], 54, '#ff8a30', 0.6); halo(gg, hc[0], hc[1] + 2, 28, '#ffd070', 0.5); halo(mg, hc[0], hc[1], 20, '#ff9a40', 0.3);
    art.hearthAt = hc;
    // ---- the bar: ice-slab top on a timber front, three stools, a keg
    shadowOn(g, 1.3, 3.5, 22, 10, 0.26);
    K.isoBox(0.85, 2.25, 1.65, 4.65, 0, 16, '#dff0fb', '#7a5434', '#5e3a22');
    K.isoBox(0.85, 2.25, 1.65, 4.65, 16, 18, '#eaf6ff', '#a9cde6', '#7fa9c8');
    var bt = P(1.25, 3.1, 19); R(g, bt[0] - 3, bt[1] - 5, 6, 5, OUT); R(g, bt[0] - 2, bt[1] - 4, 4, 3, '#d8a040'); R(g, bt[0] - 2, bt[1] - 4, 4, 1, '#ffffff');
    var bt2 = P(1.35, 4.1, 19); R(g, bt2[0] - 3, bt2[1] - 5, 6, 5, OUT); R(g, bt2[0] - 2, bt2[1] - 4, 4, 3, '#c8503a'); R(g, bt2[0] - 2, bt2[1] - 4, 4, 1, '#ffd0c0');
    [[2.2, 2.9], [2.2, 3.7], [2.2, 4.5]].forEach(function (s) {
      var sp = P(s[0], s[1], 11); shadowOn(g, s[0], s[1], 8, 3, 0.22);
      [[-4, 0], [4, 0]].forEach(function (o) { line(g, sp[0] + o[0], sp[1] + 2, sp[0] + o[0] * 0.8, sp[1] + 12, WOODD); }); ell(g, sp[0], sp[1] + 2, 8, 4, OUT); ell(g, sp[0], sp[1] + 1, 7, 3, WOOD); ell(g, sp[0], sp[1], 6, 2, '#8ab6d4');
    });
    var kp = P(2.725, 5.75, 0); shadowOn(g, 2.725, 5.75, 12, 4, 0.24);
    R(g, kp[0] - 8, kp[1] - 18, 17, 19, OUT); R(g, kp[0] - 7, kp[1] - 17, 15, 17, '#9a6a3a'); R(g, kp[0] - 7, kp[1] - 17, 3, 17, '#c8955f'); R(g, kp[0] + 5, kp[1] - 17, 3, 17, '#6a4228');
    R(g, kp[0] - 8, kp[1] - 14, 17, 2, IRON[1]); R(g, kp[0] - 8, kp[1] - 5, 17, 2, IRON[1]); ell(g, kp[0], kp[1] - 18, 8, 3, OUT); ell(g, kp[0], kp[1] - 18, 7, 2, '#b88250'); R(g, kp[0] - 1, kp[1] - 11, 3, 3, IRON[2]);
    art.keg = P(2.725, 5.75, 8); art.barAt = P(1.25, 3.5, 12);
    // ---- the window table and its three frozen patrons (the back one first, so the table sits in front of him)
    var tcx = 3.0, tcy = 1.9;
    frozenFolk(g, P(tcx - 0.55, 0.8, 0)[0], P(tcx - 0.55, 0.8, 0)[1], '#5a7ab0', '#c8503a', 1);
    shadowOn(g, tcx, tcy, 22, 8, 0.28);
    var tb = P(tcx, tcy, 18);
    [[tcx - 0.4, tcy - 0.15], [tcx + 0.45, tcy - 0.1], [tcx, tcy + 0.5]].forEach(function (f) { var b = P(f[0], f[1], 0); line(g, tb[0], tb[1] + 2, b[0], b[1], WOODD); line(g, tb[0] + 1, tb[1] + 2, b[0] + 1, b[1], WOOD); });
    ell(g, tb[0], tb[1] + 3, 20, 9, OUT); ell(g, tb[0], tb[1] + 2, 19, 8, WOODD); ell(g, tb[0], tb[1], 18, 7, '#c8e2f2'); ell(g, tb[0], tb[1] - 1, 15, 5, '#e2f2fc');
    for (k = 0; k < 4; k++) R(g, tb[0] - 9 + k * 5, tb[1] - 1 + (k % 2), 3, 1, '#ffffff');
    [[-9, 2], [3, 3], [10, 0]].forEach(function (o) { R(g, tb[0] + o[0], tb[1] + o[1] - 4, 4, 4, OUT); R(g, tb[0] + o[0] + 1, tb[1] + o[1] - 3, 2, 2, '#e0a840'); });
    var fL = P(tcx - 1.35, tcy + 0.5, 0), fR = P(tcx + 1.3, tcy + 0.1, 0);
    frozenFolk(g, fL[0], fL[1], '#7a4a8a', '#e8b050', 1); frozenFolk(g, fR[0], fR[1], '#3f8a7a', '#d8483f', -1);
    var toast = P(tcx, tcy - 0.25, 34); halo(mg, toast[0], toast[1] - 8, 16, '#bfe8ff', 0.4);
    for (k = 0; k < 6; k++) R(g, toast[0] - 12 + k * 5, toast[1] - 14 + (k % 3), 2, 2, k % 2 ? '#ffffff' : '#9fd8f0');   // frozen foam droplets hanging mid-air
    var tz = { x: fL[0] - 14, y: fL[1] - 38, w: fR[0] - fL[0] + 28, h: 44 };
    art.statics.unshift({ id: 'rim-inn-frozen-toast', egg: 'rim-inn-frozen-toast', x: tz.x, y: tz.y, w: tz.w, h: tz.h,
      texts: ['Three travellers at the window table, frozen mid-toast, mugs clinking. A card on the table: "Cheers! (Mid-cheer. Please wait for the thaw.)" The foam has been hanging in the air since the first frost.',
        'Mid-toast and mid-laugh, with one eyebrow still raised. Hild says they come in every winter, shout "to absent friends!" and freeze solid until the spring. They always tip well.'] });
    art.eggs['rim-inn-frozen-toast'] = { sx: tb[0] + 2, sy: tb[1] - 38 };
    // ---- the hearth rug is in the floor; the mantel's mitten colony is the second egg
    var mz = wallRect('R', HEARTH.u0 - 12, HEARTH.u0 + HEARTH.w + 12, 80, 112);
    art.statics.unshift({ id: 'rim-inn-mitten-colony', egg: 'rim-inn-mitten-colony', x: mz.x, y: mz.y, w: mz.w, h: mz.h,
      texts: ['A whole village of lost mittens, living on the mantel. Population: 41. Their sign says: "Mittenburrow. Left-handed or right-handed, all are welcome. Thumbs optional."',
        'Hild says the mittens arrive one at a time, all winter, from nowhere. The village now has a mayor (a very large red one) and a small, hard-working glove union.'] });
    var mp = wp('R', HEARTH.u0 + HEARTH.w / 2 + 6, 92); art.eggs['rim-inn-mitten-colony'] = { sx: mp[0], sy: mp[1] - 2 };
    // ---- statics
    var dr = wallRect('L', IDOOR.u0 - 2, IDOOR.u0 + IDOOR.w + 2, 0, 56);
    art.statics.unshift({ id: 'inn-door', x: dr.x, y: dr.y, w: dr.w, h: dr.h, stop: true, fn: leave('rim-inn', 'Out into the cold, the aurora and the quiet. The door shuts behind you with a very small "fwump".', wp('L', IDOOR.u0 + 13, 60)[0], wp('L', IDOOR.u0 + 13, 60)[1]) });
    var wr = wallRect('R', IWIN.u0 - 4, IWIN.u0 + IWIN.w + 4, IWIN.v0 + 4, IWIN.v0 + IWIN.h);
    add({ id: 'inn-window', x: wr.x, y: wr.y, w: wr.w, h: wr.h, texts: ['Green ribbons over the frozen sea, and a floating island with one tiny fire on it. Someone out there is also being cosy.', 'The window is frosted at the edges in a very organised pattern. Hild says the frost has opinions on interior design.'] });
    var hr = wallRect('R', HEARTH.u0 - 8, HEARTH.u0 + HEARTH.w + 8, 0, 74);
    add({ id: 'inn-hearth', x: hr.x, y: hr.y, w: hr.w, h: hr.h, texts: ['The hearthfire. It burns orange in a world that is mostly blue, and it knows it. Everyone leans toward it politely.', 'The fire cracks a tiny pop. A spark lands on the rug, looks around, and goes out out of embarrassment.'] });
    var sg = wallRect('L', 26, 52, 70, 96);
    add({ id: 'inn-sign', x: sg.x, y: sg.y, w: sg.w, h: sg.h, texts: ['"DO NOT LICK THE WALLS." Underneath, in smaller letters: "Yes, you. Yes, again. Hild is not coming to unstick you a third time."', 'A scratch under the sign tallies the tongues: IIII IIII IIII II. A second sign beside it: "Warm tea is by the fire. Warm tongues are by the fire."'] });
    var sh = wallRect('L', 26, 76, 38, 50);
    add({ id: 'inn-mugs', x: sh.x, y: sh.y, w: sh.w, h: sh.h, texts: ['A shelf of mugs. Each one is carved with a name and a pun: "Brr-ian", "Mugnus", "Ice Tea (Hild: I know)".', 'The mugs are warmed by the fire all day. The cup that says "Do Not Freeze" has frozen. Hild respects the irony.'] });
    var bz = P(1.25, 3.4, 12); add({ id: 'inn-bar', x: bz[0] - 26, y: bz[1] - 20, w: 56, h: 44, texts: ['The bar: a single slab of clear ice polished until it is almost a mirror. It stays cold. The drinks do not. Hild keeps the secret.', 'On the bar: two mugs and a tally of stories. One story is "the time the lake sneezed". Nobody believes it. The lake is not saying.'] });
    var kz = art.keg; add({ id: 'inn-keg', x: kz[0] - 11, y: kz[1] - 14, w: 22, h: 24, texts: ['A keg of "Snowdrop Stout". It tastes of pine, a little pepper, and the sound of a quiet evening.', 'A keg with a chalk note: "ICE-COLD ALE: NOT A MISTAKE. IT IS ALWAYS ICE-COLD. THIS IS THE ONLY WAY."'] });
    art.barAt2 = P(0.5, 3.4, 0);
    // ---- sprites (canvases; the sprites are made in build)
    var IK = mk(48, 28);                                   // Hild Rimestead: three frames (idle, wipe left, wipe right), 16 x 28 each
    for (var f = 0; f < 3; f++) {
      var x0 = f * 16, wob = f === 1 ? -1 : f === 2 ? 1 : 0;
      R(IK.g, x0 + 4, 12, 9, 15, OUT); R(IK.g, x0 + 5, 13, 7, 13, '#3a6a8a'); R(IK.g, x0 + 5, 13, 2, 13, '#5a8aaa'); R(IK.g, x0 + 6, 16, 5, 10, '#f4efe0'); R(IK.g, x0 + 6, 16, 5, 1, '#ffffff'); R(IK.g, x0 + 7, 21, 3, 1, '#d8d0bc');
      R(IK.g, x0 + 4, 3, 9, 10, OUT); R(IK.g, x0 + 5, 4, 7, 8, '#e8c8a8'); R(IK.g, x0 + 5, 4, 7, 2, '#b0b8c8'); R(IK.g, x0 + 4, 4, 1, 6, '#b0b8c8'); R(IK.g, x0 + 12, 4, 1, 6, '#b0b8c8'); R(IK.g, x0 + 3, 10, 2, 7, '#b0b8c8');
      R(IK.g, x0 + 6, 8, 1, 1, '#2a1a10'); R(IK.g, x0 + 10, 8, 1, 1, '#2a1a10'); R(IK.g, x0 + 7, 10, 3, 1, '#a8603a');
      R(IK.g, x0 + 9 + wob, 16, 3, 6, OUT); R(IK.g, x0 + 10 + wob, 17, 2, 4, '#3a6a8a'); R(IK.g, x0 + 11 + wob * 2, 20, 4, 4, OUT); R(IK.g, x0 + 12 + wob * 2, 21, 2, 2, '#d8a040');
    }
    art.hildTex = IK.c; art.hildN = 3; art.hildW = 16; art.hildH = 28;
    var HS = hildSheet(); if (HS) { art.hildTex = HS.c; art.hildN = HS.n; art.hildW = HFW; art.hildH = HFH; }
    var FX = mk(48, 10);                                   // the frost-fox, curled: two breathing frames, 24 x 10
    for (f = 0; f < 2; f++) {
      var fx = f * 24, up = f;
      ell(FX.g, fx + 12, 7 - up * 0, 10, 3 + up, OUT); ell(FX.g, fx + 12, 6, 9, 2 + up, '#f0f6fc'); ell(FX.g, fx + 11, 5, 5, 1 + up, '#ffffff');
      R(FX.g, fx + 3, 4, 5, 4, OUT); R(FX.g, fx + 4, 4, 3, 3, '#d6ecf8'); R(FX.g, fx + 3, 2, 2, 3, OUT); R(FX.g, fx + 3, 3, 1, 2, '#9fc0dc'); R(FX.g, fx + 6, 2, 2, 3, OUT); R(FX.g, fx + 7, 3, 1, 2, '#9fc0dc');
      R(FX.g, fx + 5, 5, 2, 1, '#35567a'); R(FX.g, fx + 3, 6, 1, 1, '#35567a');
      R(FX.g, fx + 16, 4, 6, 4, OUT); R(FX.g, fx + 17, 5, 5, 2, '#7ab0d8'); R(FX.g, fx + 19, 5, 3, 2, '#fff2c0');
    }
    art.foxTex = bufsToCanvas([foxBuf(0), foxBuf(1)], 24, 12); void FX;
    var SN = mk(3, 3); R(SN.g, 1, 0, 1, 3, '#ffffff'); R(SN.g, 0, 1, 3, 1, '#ffffff'); art.snowTex = SN.c;
    var AU = mk(1, 1); art.auroraDummy = AU.c;
    L.finishKit(K);
    INN = art;
    return art;
  }
  var HILD_LINES = ['Hild Rimestead wipes a mug that is already spotless. "Warm yourself. The fire is free. The tea costs a story."', 'Hild nods at the frozen toast. "They come every winter. Always the same toast. I have learned to appreciate the consistency."', '"Do not lick the walls," Hild says without turning round. "I have eyes in the back of my apron."'];
  var FOX_LINES = ['A frost-fox, curled up on the hearth rug, white as new snow. One ear twitches. The tail has a small burn mark; the fox does not regret it.', 'The fox is asleep. Its breath makes a very tiny cloud and a very tiny noise. It is the best noise in the inn.'];

  GW.Interior.addRoom({
    key: 'rim-inn', geom: GEOM_INN, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Hollow Hearth Inn', sub: 'Warm hearth · cold world', subClosed: 'The inn is quiet',
    paint: paintInn, overlays: function (art) { L.setGeom(GEOM_INN); return overlaysFor(IWIN, 7)(art); },
    closed: function () { return false; },
    windowLine: function () { return 'Aurora over the ice. Somewhere a floating island has one tiny fire.'; },
    build: function (sc, art) {
      ambience(sc, 'bedroom');
      var A = sc.A, T0 = 'gwi-rimi-', cr = L.crisp;
      sc.frames(cr(sc, T0 + 'hild', art.hildTex), art.hildN || 3, art.hildW || 16, art.hildH || 28); sc.frames(cr(sc, T0 + 'fox', art.foxTex), 2, 24, 12); cr(sc, T0 + 'snow', art.snowTex);
      var ADDB = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
      var st = sc.rimi = { t: 0, wipe: 0, snow: [] };
      var hp = art.barAt2, fp = P(5.9, 2.0, 1), rp = [art.hearthAt[0], art.hearthAt[1]];
      st.hild = A(sc.add.image(hp[0] + 2, hp[1] + 4, T0 + 'hild', 'f0').setOrigin(0.5, 1).setDepth(150));
      st.fox = A(sc.add.image(fp[0], fp[1] + 4, T0 + 'fox', 'f0').setOrigin(0.5, 1).setDepth(150));
      st.glow = A(sc.add.image(rp[0], rp[1], T0 + 'snow').setOrigin(0.5, 0.5).setDepth(5205).setBlendMode(ADDB).setScale(30, 20).setAlpha(0).setVisible(false));   // v16: the scaled pixel read as a flat rectangle; the painted halo already glows
      for (var i = 0; i < 9; i++) { var s = A(sc.add.image(0, 0, T0 + 'snow').setDepth(5206).setBlendMode(ADDB).setAlpha(0)); st.snow.push({ img: s, ph: i * 1.9, k: i }); }
      st.hp = hp; st.fp = fp;
      sc.dyn.push(function (ax, ay) {
        var hh = (art.hildH || 28) - 4; if (Math.abs(ax - st.hild.x) < 9 && ay > st.hild.y - hh && ay < st.hild.y + 1) return { kind: 'static', s: { x: st.hild.x - 9, y: st.hild.y - hh, w: 18, h: hh, texts: HILD_LINES, i: (Math.random() * HILD_LINES.length) | 0, fn: function () { st.wipe = 1500; } } };
        if (Math.abs(ax - st.fox.x) < 13 && ay > st.fox.y - 11 && ay < st.fox.y + 1) return { kind: 'static', s: { x: st.fox.x - 13, y: st.fox.y - 11, w: 26, h: 11, texts: FOX_LINES, i: (Math.random() * FOX_LINES.length) | 0 } };
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.rimi, art = sc.art; if (!st) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt; st.wipe = Math.max(0, st.wipe - dt);
      var hn = art.hildN || 3; st.hild.setFrame('f' + (st.wipe > 0 ? [1, 2][Math.floor(time / 260) % 2] : hn > 3 ? (Math.floor(time / 2600) % 7 === 0 ? 3 : 0) : (Math.floor(time / 2600) % 7 === 0 ? 1 : 0)));
      st.fox.setFrame('f' + (Math.floor(time / 1300) % 2));
      st.glow.setAlpha(0.1 + 0.05 * Math.sin(time / 140) + 0.04 * Math.sin(time / 53));
      st.snow.forEach(function (d) {
        var ph = ((st.t / 9000 + d.ph * 0.11) % 1), ix = 1.5 + d.k * 0.55 + Math.sin(st.t / 2600 + d.ph) * 0.5, iy = 0.6 + ph * 0.0 + d.k * 0.4, z = 118 - ph * 112, p = P(ix, iy, z);
        d.img.setPosition(Math.round(p[0]), Math.round(p[1])).setAlpha(0.7 * Math.min(1, ph * 6, (1 - ph) * 6));
      });
      void art; void t;
    }
  });

  // =================================================================== THE AURORA OBSERVATORY
  var OBS = null;
  function obsFloor(ix, iy, x, y) {
    var dx = ix - 3.5, dy = iy - 3.7, rr = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
    var r = Math.floor(iy / 0.9), off = (r % 2) * 0.5, cI = Math.floor((ix + off) / 1.0), fu = (ix + off) / 1.0 - cI, fv = iy / 0.9 - r;
    var base = ['#1a3a5e', '#163456', '#1e4064', '#183858'][(cI * 5 + r * 3) & 3];
    if (fu < 0.035 || fv < 0.06) base = '#0c1e3a'; else if (((x * 13 + y * 7) % 23) === 0) base = mix(base, '#6fc0e8', 0.5);
    if (rr < 2.4) {
      if (rr > 2.28 && rr < 2.38) return '#bfe0ff'; if (rr > 1.9 && rr < 1.96) return '#7aa8d0';
      var k = Math.abs(Math.cos(4 * a)), sr = 0.15 + 1.7 * Math.pow(k, 5);
      if (rr < 0.18) return '#fff2c0'; if (rr < sr && rr < 1.9) return '#a8d4f0';
      for (var s = 0; s < 8; s++) { var sa = s * Math.PI / 4 + 0.3, sd = Math.abs(Math.sin(a - sa)); if (rr > 2.0 && rr < 2.25 && sd < 0.03 * (1 + (s & 1))) return '#e8f4ff'; }
    }
    return base;
  }
  function paintObs() {
    L.setGeom(GEOM_OBS);
    if (OBS) return OBS;
    var G = L.G(), WH = G.WH, i, k;
    function wallPaint(F, D, len, lit, r2) {
      iceWall(F, D, len, r2, WH);
      if (lit) {
        windowF(F, D, OWIN, WH);
        // the star-ice shelf: three boards, a pair of brackets, a lamp-hook
        var s0 = SHELF.u0, s1 = SHELF.u1, sw = s1 - s0;
        F(s0 - 1, 28, 2, 76, D(WOODD)); F(s1 - 1, 28, 2, 76, D(WOODD));
        [40, 66, 92].forEach(function (zz) { F(s0 - 2, zz, sw + 4, 3, D(WOOD)); F(s0 - 2, zz + 3, sw + 4, 1, D(WOODD)); F(s0 - 2, zz, sw + 4, 1, D(WOODH)); });
        var jc = ['#9fd8f0', '#bfe8ff', '#8ac4e8', '#c8e8ff'];
        [43, 69, 95].forEach(function (zz, ri) { for (i = 0; i < 3; i++) { var ju = s0 + 1 + i * 7; F(ju, zz, 6, 9, D(OUT)); F(ju + 1, zz + 1, 4, 7, D(jc[(ri + i) % 4])); F(ju + 1, zz + 1, 1, 7, D('#ffffff')); F(ju + 1, zz + 8, 4, 1, D('#6aa0c8')); F(ju + 2, zz + 4, 2, 2, D('#fff2a0')); F(ju + 2, zz + 3, 2, 4, D('#fff6c8')); F(ju + 1, zz + 9, 4, 1, D('#7a5434')); F(ju + 2, zz + 10, 2, 1, D('#7a5434')); } });
      } else {
        // the left wall: the stair down (an arch of frosted stone, treads turning down into the dark) and two ice-sheet charts
        var du = ODOOR.u0, dw = ODOOR.w;
        archF(F, du - 3, dw + 6, 0, 62, D(IC[5])); archF(F, du - 2, dw + 4, 0, 60, D(IC[3])); archF(F, du, dw, 0, 56, D('#101e36'));
        for (k = 0; k < 7; k++) { var sv = 3 + k * 7, ink = mix('#a8cce6', '#101e36', 0.1 + k * 0.1); F(du + 1 + k * 2, sv, dw - 2 - k * 2, 3, D(ink)); F(du + 1 + k * 2, sv + 3, dw - 2 - k * 2, 3, D(mix(ink, '#000000', 0.35))); }
        F(du + dw - 3, 4, 1, 36, D(WOODD)); for (k = 0; k < 8; k++) F(du + dw - 4, 10 + k * 4, 2, 1, D('#c8e0f0'));
        function sheet(u0, v0, w, hh, egg) {
          F(u0 - 2, v0 - 2, w + 4, hh + 4, D(WOODD)); F(u0 - 1, v0 - 1, w + 2, hh + 2, D(WOOD)); F(u0, v0, w, hh, D('#b8e0f4')); F(u0, v0 + hh - 3, w, 3, D('#8ac4e8')); F(u0, v0, w, 1, D('#ffffff'));
          var rr = rng(egg ? 5 : 9); for (i = 0; i < 18; i++) F(u0 + 2 + (rr() * (w - 4) | 0), v0 + 3 + (rr() * (hh - 6) | 0), 1, 1, D('#ffffff'));
        }
        sheet(8, 52, 24, 46, true);
        // chart A: a forecast, three aurora bands labelled by tone, a thermometer and a wavering "?"
        F(11, 90, 18, 1, D('#6aa0c8')); F(11, 80, 18, 1, D('#6aa0c8')); F(11, 70, 18, 1, D('#6aa0c8'));
        for (i = 0; i < 18; i++) { F(11 + i, 92 + Math.round(Math.sin(i * 0.5) * 1.5) - 3, 1, 3, D('#5cf0b0')); F(11 + i, 82 + Math.round(Math.sin(i * 0.6 + 1) * 1.5) - 3, 1, 3, D('#70c8ff')); F(11 + i, 72 + Math.round(Math.sin(i * 0.7 + 2) * 1.5) - 3, 1, 3, D('#b080ff')); }
        F(28, 56, 2, 12, D('#ffffff')); F(28, 56, 2, 5, D('#d8483f')); F(27, 55, 4, 1, D(OUT));
        F(12, 58, 3, 1, D('#35567a')); F(13, 59, 1, 2, D('#35567a')); F(12, 61, 3, 1, D('#35567a')); F(13, 63, 1, 1, D('#35567a'));
        sheet(38, 58, 22, 38, false);
        // chart B: a star map: stars joined into a (very) deliberate cat
        var pts = [[44, 86], [49, 90], [54, 86], [54, 78], [50, 74], [46, 74], [44, 78], [44, 86]];
        for (i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (var j = 0; j <= n; j++) F(Math.round(a[0] + (b[0] - a[0]) * j / n), Math.round(a[1] + (b[1] - a[1]) * j / n), 1, 1, D('#35567a')); }
        pts.forEach(function (p) { F(p[0] - 1, p[1], 3, 1, D('#ffffff')); F(p[0], p[1] - 1, 1, 3, D('#ffffff')); });
        F(46, 72, 2, 3, D('#ffffff')); F(52, 72, 2, 3, D('#ffffff'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 97, noWindow: true, door: { none: true, u0: 400 }, floorFn: obsFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, add = function (s) { art.statics.push(s); return s; };
    function wp(wall, u, v) { return wpf(wall, u, v); }
    function plaqueAt(wall, u, v, lines, ink, bg) { var cv = plaqueCanvas(lines, ink, bg), p = wp(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('L', ODOOR.u0 + ODOOR.w / 2, 70, ['DOWN'], GOLDH);
    plaqueAt('L', 20, 108, ['FORECAST'], '#bfe8ff');
    plaqueAt('L', 49, 106, ['STARS'], '#fff2c0');
    plaqueAt('R', (SHELF.u0 + SHELF.u1) / 2, 114, ['STAR ICE'], '#fff2c0');
    function sconce(wall, u, v) { var p = wp(wall, u, v); R(g, p[0] - 1, p[1] - 3, 3, 6, IRON[1]); R(g, p[0] - 3, p[1] + 1, 7, 2, IRON[2]); K.candle(p[0], p[1] + 1, 4, false); }
    sconce('R', 6, 80); sconce('L', 64, 90); sconce('L', 104, 70);
    // ---- the great ice lens on a brass stand (centre-back), aimed at the aurora window
    var LX = 2.55, LY = 3.1, base = P(LX, LY, 0), ctr = P(LX, LY, 46);
    shadowOn(g, LX, LY, 20, 7, 0.3);
    [[LX - 0.5, LY - 0.1], [LX + 0.55, LY + 0.1], [LX + 0.05, LY + 0.65]].forEach(function (f) { var b = P(f[0], f[1], 0); line(g, ctr[0], ctr[1] + 8, b[0], b[1], WOODD); line(g, ctr[0] + 1, ctr[1] + 8, b[0] + 1, b[1], WOOD); R(g, b[0] - 1, b[1], 3, 1, OUT); });
    ell(g, ctr[0], ctr[1] + 1, 20, 24, OUT); ell(g, ctr[0], ctr[1], 19, 23, GOLDD); ell(g, ctr[0], ctr[1], 17, 21, GOLD); ell(g, ctr[0], ctr[1], 15, 19, '#35567a');
    ell(g, ctr[0], ctr[1], 14, 18, '#8ac4e8'); ell(g, ctr[0] - 1, ctr[1] - 1, 11, 14, '#bfe8ff'); ell(g, ctr[0] - 2, ctr[1] - 3, 7, 9, '#e8f8ff'); ell(g, ctr[0] - 3, ctr[1] - 5, 3, 4, '#ffffff');
    for (k = 0; k < 14; k++) { var ca = k * 0.8; R(g, Math.round(ctr[0] + Math.cos(ca) * (4 + k % 6)), Math.round(ctr[1] + Math.sin(ca) * (6 + k % 8)), 1, 1, k % 2 ? '#ffffff' : '#5cf0b0'); }
    for (k = 0; k < 4; k++) R(g, ctr[0] - 2 + k * 3, ctr[1] + 24 - (k % 2), 2, 3, GOLDH);
    halo(mg, ctr[0], ctr[1], 36, '#5cf0b0', 0.35); halo(mg, ctr[0] + 4, ctr[1] + 2, 24, '#b080ff', 0.25);
    art.lensAt = ctr;
    art.statics.unshift({ id: 'rim-obs-lens', egg: 'rim-obs-lens', x: ctr[0] - 20, y: ctr[1] - 24, w: 40, h: 56,
      texts: ['The Great Ice Lens, ground from one block of glacier. Look through it and the aurora folds into a tiny, perfect green bird. Look again and it is your own cold nose. Look a third time and the lens politely asks you to stop.',
        'A brass plate on the stand: "FOCUS: where you stand. TIP: do not lick (see: the inn)." The lens hums a very high, very patient note.'] });
    art.eggs['rim-obs-lens'] = { sx: ctr[0] + 10, sy: ctr[1] - 26 };
    // ---- the forecast chart (egg) and the cat constellation
    var ch = wallRect('L', 6, 34, 50, 100);
    art.statics.unshift({ id: 'rim-obs-aurora-chart', egg: 'rim-obs-aurora-chart', x: ch.x, y: ch.y, w: ch.w, h: ch.h,
      texts: ['The aurora forecast, scratched in ice: "TONIGHT: green. TOMORROW: green, but smug. NEXT WEEK: violet (we think). The week after: ask the moths."',
        'A thermometer on the chart reads "very cold". Underneath: "if it reads \'extremely cold\', go inside and write a sonnet about it."'] });
    var cp = wp('L', 32, 94); art.eggs['rim-obs-aurora-chart'] = { sx: cp[0] - 4, sy: cp[1] - 4 };
    var ct = wallRect('L', 36, 62, 56, 98);
    add({ id: 'obs-star-map', x: ct.x, y: ct.y, w: ct.w, h: ct.h, texts: ['A star map that, when you squint, is a cat. A note beside it: "THE CAT CONSTELLATION. We did not name it. The sky did."', 'Seven stars joined into a very deliberate cat. The tail has a small star in it, "for continuity".'] });
    // ---- the star-ice shelf (egg)
    var sz = wallRect('R', SHELF.u0 - 3, SHELF.u1 + 3, 40, 106);
    art.statics.unshift({ id: 'rim-obs-star-ice', egg: 'rim-obs-star-ice', x: sz.x, y: sz.y, w: sz.w, h: sz.h,
      texts: ['A shelf of jars, each holding a lump of ice with a single trapped star in it. They flicker softly. The label says: "STAR ICE. Do not shake. Do not lick. Do not tell the moths."',
        'Nine jars of trapped starlight, labelled in tiny letters: "Sunday", "Monday", "Probably Tuesday", "Wish #4", "Very Old", "Shy", "Sleepy", "Gone Back to Bed", "Hungry".'] });
    var sp = wp('R', (SHELF.u0 + SHELF.u1) / 2, 76); art.eggs['rim-obs-star-ice'] = { sx: sp[0] + 3, sy: sp[1] - 8 };
    [[40, 0], [66, 1], [92, 2]].forEach(function (rr) { for (i = 0; i < 3; i++) { var p = wp('R', SHELF.u0 + 4 + i * 7, rr[0] + 5); halo(mg, p[0], p[1], 6, '#fff2a0', 0.4); } });
    // ---- the desk (chair, a rolled chart, a lamp) in the front-right
    var dsx = 5.3, dsy = 5.0;
    shadowOn(g, dsx + 0.7, dsy + 0.6, 28, 10, 0.28);
    K.isoBox(dsx, dsy, dsx + 1.4, dsy + 1.15, 0, 17, '#b88250', '#8a5a34', '#6a4228'); K.isoBox(dsx - 0.04, dsy - 0.04, dsx + 1.44, dsy + 1.19, 17, 19, '#d8f0fc', '#a9cde6', '#7fa9c8');
    var dtp = P(dsx + 0.7, dsy + 0.55, 19);
    line(g, dtp[0] - 8, dtp[1] - 1, dtp[0] + 4, dtp[1] + 3, '#e8d8a8'); line(g, dtp[0] - 8, dtp[1] - 2, dtp[0] + 4, dtp[1] + 2, '#f6ecc4'); R(g, dtp[0] - 9, dtp[1] - 2, 2, 3, '#c83a3a');
    K.candle(dtp[0] + 9, dtp[1] + 1, 6, true);
    art.deskAt = P(dsx + 0.7, dsy + 0.55, 10);
    var chs = P(4.6, 5.9, 0), cz = chs; shadowOn(g, 4.6, 5.9, 9, 4, 0.22);
    [[-5, 0], [5, 0]].forEach(function (o) { line(g, cz[0] + o[0], cz[1] - 8, cz[0] + o[0] * 0.8, cz[1] + 1, WOODD); }); ell(g, cz[0], cz[1] - 10, 9, 4, OUT); ell(g, cz[0], cz[1] - 11, 8, 3, WOOD); ell(g, cz[0], cz[1] - 12, 7, 2, '#7a3a8a');
    art.chairAt = P(4.6, 5.9, 8);
    // ---- statics
    var dr = wallRect('L', ODOOR.u0 - 2, ODOOR.u0 + ODOOR.w + 2, 0, 60);
    art.statics.unshift({ id: 'obs-stair', x: dr.x, y: dr.y, w: dr.w, h: dr.h, stop: true, fn: leave('rim-observatory', 'Down the frosted stair, one hundred and twelve steps. The ice moths wave you off. Mind the last one. It is still cold.', wp('L', ODOOR.u0 + 13, 66)[0], wp('L', ODOOR.u0 + 13, 66)[1]) });
    var wr = wallRect('R', OWIN.u0 - 4, OWIN.u0 + OWIN.w + 4, OWIN.v0 + 4, OWIN.v0 + OWIN.h);
    add({ id: 'obs-window', x: wr.x, y: wr.y, w: wr.w, h: wr.h, texts: ['The aurora, enormous and unhurried. The green band sags in the middle like a hammock someone forgot.', 'Far below: the frozen sea, glass-clear, with veins of pale light under it. Two floating islands, one with a tiny fire.', 'Stars like salt. A violet ribbon, then a green ribbon, then both at once. You have been told this is "an average Tuesday".'] });
    add({ id: 'obs-desk', x: art.deskAt[0] - 28, y: art.deskAt[1] - 20, w: 56, h: 34, texts: ['A desk of weathered pine, with a rolled chart and a small stub of candle. The chart is titled "WHAT THE MOTHS SAID (UNVERIFIED)".', 'A note on the desk: "Do not move the candle. It has taken me forty minutes to find the exact spot where the flame does not bother the ice."'] });
    art.statics.unshift({ id: 'obs-chair', x: art.chairAt[0] - 11, y: art.chairAt[1] - 14, w: 22, h: 22, texts: ['A stool with a plum cushion. The cushion has a dent shaped like a very patient astronomer.', 'The stool is slightly too tall for the desk and slightly too short for the window. It is, therefore, perfect.'] });
    // ---- sprites
    var MO = mk(36, 8);                                    // an ice moth: wings up, level, down (12 x 8 each)
    [[0, 1], [2, 2], [4, 4]].forEach(function (wv, n) {
      var mx = n * 12; R(MO.g, mx + 5, 3, 2, 3, '#e8f4ff'); R(MO.g, mx + 5, 2, 1, 1, '#9fd8f0'); R(MO.g, mx + 6, 2, 1, 1, '#9fd8f0');
      R(MO.g, mx + 1, wv[0] + 1, 4, 2, '#cfe6f6'); R(MO.g, mx + 0, wv[1] + 1, 2, 2, '#8ac4e8'); R(MO.g, mx + 7, wv[0] + 1, 4, 2, '#cfe6f6'); R(MO.g, mx + 10, wv[1] + 1, 2, 2, '#8ac4e8'); R(MO.g, mx + 3, wv[0] + 1, 1, 1, '#ffffff'); R(MO.g, mx + 8, wv[0] + 1, 1, 1, '#ffffff');
    });
    art.mothTex = bufsToCanvas([mothBuf(0), mothBuf(1), mothBuf(2)], 12, 8); void MO;
    var SN = mk(3, 3); R(SN.g, 1, 0, 1, 3, '#ffffff'); R(SN.g, 0, 1, 3, 1, '#ffffff'); art.snowTex = SN.c;
    L.finishKit(K);
    OBS = art;
    return art;
  }
  var MOTH_LINES = ['An ice moth drifts past, scattering a very small snowfall. It lands on the lens, looks at its own reflection, and says "hello" in a language made entirely of shivers.', 'The moth does a slow lap around the lens, then rests on your hat. It gets a warm look and a free ride. Both seem satisfied.'];

  GW.Interior.addRoom({
    key: 'rim-observatory', geom: GEOM_OBS, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; },
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Aurora Observatory', sub: 'A great lens under the ribbons', subClosed: 'The observatory is quiet',
    paint: paintObs, overlays: function (art) { L.setGeom(GEOM_OBS); return overlaysFor(OWIN, 3)(art); },
    closed: function () { return false; },
    windowLine: function () { return 'The aurora, in no hurry at all.'; },
    build: function (sc, art) {
      ambience(sc, 'staircase');
      var A = sc.A, T0 = 'gwi-rimo-', cr = L.crisp, G = L.G();
      sc.frames(cr(sc, T0 + 'moth', art.mothTex), 3, 12, 8); cr(sc, T0 + 'snow', art.snowTex); cr(sc, T0 + 'aur', art.auroraTex);
      var ADDB = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
      var st = sc.rimo = { t: 0, moths: [], snow: [] };
      st.aur = A(sc.add.image(0, 0, T0 + 'aur').setOrigin(0, 0).setDepth(5204).setBlendMode(ADDB).setAlpha(0.3));
      for (var m = 0; m < 3; m++) st.moths.push({ img: A(sc.add.image(0, 0, T0 + 'moth', 'f0').setOrigin(0.5, 0.5).setDepth(152)), ph: m * 2.2, k: m });
      for (var i = 0; i < 9; i++) { var s = A(sc.add.image(0, 0, T0 + 'snow').setDepth(5206).setBlendMode(ADDB).setAlpha(0)); st.snow.push({ img: s, ph: i * 1.9, k: i }); }
      sc.dyn.push(function (ax, ay) {
        for (var q = 0; q < st.moths.length; q++) { var mi = st.moths[q].img; if (Math.abs(ax - mi.x) < 8 && Math.abs(ay - mi.y) < 7) return { kind: 'static', s: { x: mi.x - 8, y: mi.y - 7, w: 16, h: 14, texts: MOTH_LINES, i: (Math.random() * MOTH_LINES.length) | 0 } }; }
        return null;
      });
      void G;
    },
    tick: function (sc, dt, t, time) {
      var st = sc.rimo, art = sc.art; if (!st) return;
      if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt;
      st.aur.setAlpha(0.28 + 0.2 * Math.sin(time / 1700) + 0.1 * Math.sin(time / 710));
      st.moths.forEach(function (m) {
        var ph = st.t / 4200 + m.ph, ix = 3.35 + Math.cos(ph * 1.1) * (1.1 + m.k * 0.35), iy = 1.9 + Math.sin(ph * 0.9) * (0.9 + m.k * 0.2) + 0.4, z = 58 + Math.sin(ph * 1.7) * 14 + m.k * 8, p = P(ix, iy, z);
        m.img.setPosition(Math.round(p[0]), Math.round(p[1])).setFrame('f' + [0, 1, 2, 1][Math.floor(time / 140 + m.k) % 4]).setFlipX(Math.cos(ph * 1.1) > 0);
      });
      st.snow.forEach(function (d) {
        var ph = ((st.t / 10000 + d.ph * 0.11) % 1), ix = 1.0 + d.k * 0.6 + Math.sin(st.t / 2800 + d.ph) * 0.5, iy = 0.5 + d.k * 0.38, z = 128 - ph * 122, p = P(ix, iy, z);
        d.img.setPosition(Math.round(p[0]), Math.round(p[1])).setAlpha(0.7 * Math.min(1, ph * 6, (1 - ph) * 6));
      });
      void art; void t;
    }
  });

  GW.Interior.EGGS.push(
    { id: 'rim-inn-frozen-toast', room: 'rim-inn', label: 'Three travellers at the Hollow Hearth Inn, frozen mid-toast. A card: "Cheers! (Mid-cheer. Please wait for the thaw.)"' },
    { id: 'rim-inn-mitten-colony', room: 'rim-inn', label: 'A whole village of lost mittens on the inn\'s mantel. Sign: "Mittenburrow. Pop. 41. Thumbs optional."' },
    { id: 'rim-obs-lens', room: 'rim-observatory', label: 'The Great Ice Lens in the Aurora Observatory. Look through it and the aurora becomes a tiny green bird. Then your own nose.' },
    { id: 'rim-obs-aurora-chart', room: 'rim-observatory', label: 'The aurora forecast, scratched in ice: "TOMORROW: green, but smug."' },
    { id: 'rim-obs-star-ice', room: 'rim-observatory', label: 'A shelf of jars, each holding ice with a trapped star in it. "Do not shake. Do not lick. Do not tell the moths."' }
  );
})();
