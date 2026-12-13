/* Griffinwood Village - js/interior-bedroom.js (v13)
 * The royal quarters. Three rooms, none with a door in the village (noZone), all registered with GW.Interior.addRoom():
 *  - 'royalhall'  The Royal Wing: a long torchlit stone corridor reached from the Royal Hall's great arched door (front left; the hall's
 *               'wing-door' static calls GW.Interior.go('royalhall')). Three doors: back to the hall ('hall-door' -> 'royal'), the royal bedroom
 *               ('bedroom-door'), the guest room ('guest-door'), plus an open tower-stair arch. By night a guard with a lantern patrols it and the
 *               sleepy court passes through toward bed (Hesper 0.80, Pip 0.88, the Queen 0.90, the King 0.905) and the doors close behind them.
 *               By day it is quiet, with a page (towels for the guest room) and the seamstress crossing now and then.
 *  - 'bedroom'  The Royal Bedroom: four-poster, wardrobe, dressing table, hearth with a mantel clock, armchair, the royal cat Marmalade.
 *               By day it is empty. From t 0.955 King Tobiah and Queen Maelis walk in from the wing, get ready for bed, and sleep in the
 *               four-poster until they rise (Queen 0.22, King 0.23) and go back through the wing to court. Egg: 'royal-pillow-fort'.
 *  - 'guestroom' The Guest Room: a tidy bed, a visiting dignitary's trunk, a welcome basket, a washstand, a writing desk and a courtyard
 *               window (a sparrow on the sill). Egg: 'guest-welcome-mint' (the pillow mint in a crown).
 * The bedroom's and guest room's own doors ('wing-door') go back to 'royalhall'.
 * Audio (optional, fail soft): GW.Audio.setRoomAmbience('bedroom') in the wing and the bedroom, ('guestroom') in the guest room (cleared on
 *   leaving), GW.Audio.roomCue('clock') on the mantel clock, ('rustle') for the guest trunk and basket.
 * All art, characters and jokes are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM_B = { nx: 10, ny: 8, wh: 104 }, GEOM_G = { nx: 8, ny: 6, wh: 96 };
  var PLUM = '#5a2a6a', PLUMD = '#3e1a4a', PLUMH = '#7a4a8a', RED = '#a8283a', REDD = '#781a2a', REDH = '#d04a5a', CREAM = '#f6ecd8', CREAMD = '#d8ccb0';

  // ------------------------------------------------------------------ small helpers
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  function shadowOn(g, ix, iy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(ix, iy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function dk(c, t) { return mix(c, '#1c1020', t == null ? 0.45 : t); }
  // an iso box with a darker edge on the silhouette: top colour, left face (the +iy side), right face (the +ix side)
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf, edge) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
    if (edge !== false) {
      var e = edge || dk(lf, 0.55), a = P(x0, y1, z0), b = P(x1, y1, z0), c = P(x1, y0, z0), d = P(x0, y1, z1), f = P(x1, y1, z1), h = P(x1, y0, z1), k = P(x0, y0, z1);
      line(g, a[0], a[1], b[0], b[1], e); line(g, b[0], b[1], c[0], c[1], e); line(g, a[0], a[1], d[0], d[1], e); line(g, b[0], b[1], f[0], f[1], dk(e, 0.2)); line(g, c[0], c[1], h[0], h[1], e);
      line(g, d[0], d[1], k[0], k[1], e); line(g, k[0], k[1], h[0], h[1], e);
      line(g, d[0], d[1] , f[0], f[1], mix(top, '#ffffff', 0.35)); line(g, f[0], f[1], h[0], h[1], mix(top, '#ffffff', 0.18));
    }
  }
  function wallBlit(g, wall, a0, out, z0, cv) {
    var w = cv.width, h = cv.height, p0 = wall === 'R' ? P(a0, out, z0) : P(out, a0, z0), k;
    for (k = 0; k < w; k++) {
      if (wall === 'R') g.drawImage(cv, k, 0, 1, h, p0[0] + k, p0[1] + Math.floor(k / 2) - h, 1, h);
      else g.drawImage(cv, k, 0, 1, h, p0[0] - (w - 1) + k, p0[1] + Math.floor((w - 1 - k) / 2) - h, 1, h);
    }
    return { x: wall === 'R' ? p0[0] : p0[0] - (w - 1), y: Math.min(p0[1], p0[1] + Math.floor((w - 1) / 2)) - h, w: w, h: h + Math.floor(w / 2) };
  }
  function amb(fn, a) { try { if (GW.Audio && typeof GW.Audio[fn] === 'function') GW.Audio[fn](a); } catch (e) { /* audio is optional */ } }
  var curAmb = null;
  function ambOn(sc, key) {
    curAmb = key; amb('setRoomAmbience', key); sc.ambKey = key;
    var off = function () { if (sc.ambKey === key && curAmb === key) { curAmb = null; amb('setRoomAmbience', null); } sc.ambKey = null; };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function goRoom(sc, key, soft, ax, ay) { if (GW.Interior.go && GW.Interior.rooms().indexOf(key) >= 0) GW.Interior.go(key); else sc.say(soft, ax, ay, 'parch'); }
  var DFONT = { H: ['101', '101', '111', '101', '101'], A: ['010', '101', '111', '101', '101'], L: ['100', '100', '100', '100', '111'], W: ['101', '101', '101', '111', '101'], I: ['111', '010', '010', '010', '111'], N: ['111', '101', '101', '101', '101'], G: ['011', '100', '101', '101', '011'], R: ['110', '101', '110', '101', '101'], O: ['010', '101', '101', '101', '010'], Y: ['101', '101', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], E: ['111', '100', '110', '100', '111'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'] };
  function hallDoor(Wl, u0, ow) {            // the door back to the Royal Hall (right wall): stone frame, two leaves, a plum panel, a gold crest and a lintel board
    Wl.F(u0 - 3, 0, ow + 6, 56, Wl.D('#8e7464')); Wl.F(u0 - 3, 0, 3, 56, Wl.D('#a8987c')); Wl.F(u0 + ow, 0, 3, 56, Wl.D('#6e5a48'));
    Wl.F(u0, 0, ow, 46, Wl.D('#2a1a14')); Wl.F(u0 + 1, 32, ow - 2, 13, Wl.D(PLUM));
    [u0, u0 + ow / 2].forEach(function (lu) { var lw = ow / 2 - 1; Wl.F(lu, 3, lw, 29, Wl.D('#7a4a2e')); Wl.F(lu, 3, lw, 1, Wl.D('#4a2c1c')); for (var pq = 3; pq < lw; pq += 4) Wl.F(lu + pq, 4, 1, 27, Wl.D('#5e3a26')); Wl.F(lu + lw - 2, 4, 1, 27, Wl.D('#b88250')); Wl.F(lu, 30, lw, 2, Wl.D(IRON[1])); });
    Wl.F(u0 + ow / 2 - 3, 13, 6, 8, GOLDD); Wl.F(u0 + ow / 2 - 2, 14, 4, 6, GOLD); Wl.F(u0 + ow / 2 - 2, 19, 4, 1, GOLDH);
    Wl.F(u0 + 3, 18, 2, 2, GOLD); Wl.F(u0 + ow - 5, 18, 2, 2, GOLD);
    Wl.F(u0 - 3, 46, ow + 6, 9, Wl.D(WOODD)); Wl.F(u0 - 3, 54, ow + 6, 1, GOLDD); Wl.F(u0 - 3, 46, ow + 6, 1, GOLDD);
    'WING'.split('').forEach(function (ch, n) { DFONT[ch].forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') Wl.F(u0 + 4 + n * 4 + xx, 52 - yy, 1, 1, GOLDH); }); });
  }
  function fireTex() {
    var FI = mk(30 * 3, 18), k, x, y;
    for (k = 0; k < 3; k++) for (x = 0; x < 26; x++) { var fh = 3 + Math.round(6 * Math.abs(Math.sin(x * 0.7 + k * 1.9))) + (x > 6 && x < 20 ? 5 : 0); for (y = 0; y < fh; y++) R(FI.g, k * 30 + 2 + x, 17 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 5 ? '#ffb030' : '#e8582a'); }
    return FI.c;
  }
  function octo(x0, y0, x1, y1, z, cut) { var cx = (x1 - x0) * cut, cy = (y1 - y0) * cut; return [P(x0 + cx, y0, z), P(x1 - cx, y0, z), P(x1, y0 + cy, z), P(x1, y1 - cy, z), P(x1 - cx, y1, z), P(x0 + cx, y1, z), P(x0, y1 - cy, z), P(x0, y0 + cy, z)]; }
  // a soft rounded cushion / pillow / quilt bump: an octagon footprint, lit from the top left
  function puff(g, x0, y0, x1, y1, z, h, col, cut) {
    cut = cut || 0.22; var cx = (x1 - x0) * cut, cy = (y1 - y0) * cut, lfc = mix(col, '#6a5a78', 0.2), rfc = mix(col, '#4a3a60', 0.42), mdc = mix(col, '#5a4a70', 0.3), ed = mix(col, '#2a1830', 0.55);
    function face(ax, ay, bx, by, c) { poly(g, [P(ax, ay, z), P(bx, by, z), P(bx, by, z + h), P(ax, ay, z + h)], c); }
    face(x0 + cx, y1, x1 - cx, y1, lfc); face(x0, y1 - cy, x0 + cx, y1, mix(lfc, '#ffffff', 0.12)); face(x1 - cx, y1, x1, y1 - cy, mdc); face(x1, y1 - cy, x1, y0 + cy, rfc);
    poly(g, octo(x0, y0, x1, y1, z + h, cut), mix(col, '#ffffff', 0.18));
    var o = octo(x0, y0, x1, y1, z + h, cut), i; for (i = 0; i < o.length; i++) { var q = o[(i + 1) % o.length]; if (i >= 2 && i <= 5) line(g, o[i][0], o[i][1], q[0], q[1], i >= 3 ? mix(col, '#ffffff', 0.05) : mix(col, '#ffffff', 0.32)); }
    var b0 = octo(x0, y0, x1, y1, z, cut); for (i = 3; i <= 6; i++) { var q2 = b0[(i + 1) % b0.length]; line(g, b0[i][0], b0[i][1], q2[0], q2[1], ed); }
    for (i = 0; i < 3; i++) { var a = P(x1, y1 - cy, z), b2 = P(x1, y1 - cy, z + h); if (i === 0) line(g, a[0], a[1], b2[0], b2[1], ed); }
    var cc = P((x0 + x1) / 2, (y0 + y1) / 2, z + h); R(g, cc[0] - 2, cc[1], 5, 1, mix(col, '#7a6a88', 0.35)); R(g, cc[0] - 1, cc[1] - 2, 2, 1, mix(col, '#ffffff', 0.5));
  }
  function sleeperCanvas(who) {         // a sleeper under the quilt on the bed (drawn over the made bed)
    var Ly = layer(), q = Ly.g, c = who.iy, quilt = who.quilt;
    puff(q, 1.1, c - 0.38, 2.2, c + 0.38, 19, 5, quilt, 0.3);
    var e2 = P(1.1, c + 0.2, 24), e3 = P(2.1, c + 0.2, 24); line(q, e2[0], e2[1], e3[0], e3[1], GOLD);
    var hp = P(0.8, c, 28);                                          // the head on the pillow
    disc(q, hp[0] - 2, hp[1] - 1, 6, 5, OUT); disc(q, hp[0] - 2, hp[1] - 1, 5, 4, who.hair);
    disc(q, hp[0] + 1, hp[1] + 1, 5, 4, OUT); disc(q, hp[0] + 1, hp[1] + 1, 4, 3, who.skin);
    R(q, hp[0] - 1, hp[1] + 1, 2, 1, dk(who.skin, 0.55)); R(q, hp[0] + 2, hp[1] + 2, 2, 1, dk(who.skin, 0.55)); R(q, hp[0] + 1, hp[1] + 3, 2, 1, '#b86a5a');
    if (who.cap) { disc(q, hp[0] - 2, hp[1] - 2, 5, 3, OUT); disc(q, hp[0] - 2, hp[1] - 2, 4, 2, who.cap); R(q, hp[0] - 5, hp[1] - 1, 8, 1, mix(who.cap, '#ffffff', 0.45)); R(q, hp[0] - 8, hp[1] - 4, 3, 2, OUT); R(q, hp[0] - 8, hp[1] - 4, 2, 1, GOLD); }
    if (who.beard) { R(q, hp[0], hp[1] + 3, 4, 2, who.beard); R(q, hp[0] + 1, hp[1] + 5, 2, 1, who.beard); }
    if (who.braid) { var b0 = P(1.0, c + 0.2, 24), b1 = P(1.7, c + 0.3, 24); line(q, b0[0], b0[1], b1[0], b1[1], OUT); line(q, b0[0], b0[1] - 1, b1[0], b1[1] - 1, who.hair); R(q, b1[0], b1[1] - 2, 2, 2, GOLD); }
    return Ly.c;
  }

  // ================================================================== THE ROYAL BEDROOM
  var BH = { win0: 44, hdoor: 134, ox: 0 };
  var BY0 = 3.4, BY1 = 5.9, BX1 = 3.3, DY = 1.15;                                     // the four-poster's footprint (head against the left wall)
  var ART_B = null;
  function paintBed() {
    L.setGeom(GEOM_B);
    if (ART_B && !ART_B._freed) return ART_B;
    var G = L.G(), WH = G.WH;
    var K = L.roomKit({
      seed: 1313, noWindow: true, door: { none: true }, postsR: [], postsL: [],
      planks: ['#c8946a', '#b27e56', '#8e5e3e', '#7a4e32', '#dcae82'],
      plaster: [['#fbeedd', '#f2dcc4', '#e0c4a8'], ['#e6d0b8', '#d8bea0', '#c4a688']],
      wains: { base: '#3a2236', panel: '#5a3250', hi: '#8a5a78', lo: '#2a1628', rail: '#d8b060', mid: '#4a2a44' },
      rug: function (ix, iy) {
        var d = Math.pow((ix - 6.0) / 2.5, 2) + Math.pow((iy - 4.0) / 1.9, 2);
        if (d > 1) return null;
        if (d > 0.88) return '#e8c060'; if (d > 0.8) return '#4a1a4a'; if (d > 0.72) return '#c8a050';
        var lz = Math.abs(ix - 6.0) / 1.2 + Math.abs(iy - 4.0) / 0.9;
        if (lz < 1) return lz < 0.55 ? '#e8c060' : '#a8283a';
        return ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) ? '#7a2a5a' : '#6a2050';
      },
      decor: function (WR, WL, arch) {
        // the tall window on the right wall (glass in the overlays), with curtains, a rod and a valance
        arch(WR.F, 44, 34, 26, 56, WR.D(WOODX)); arch(WR.F, 46, 30, 28, 52, WR.D('#2a2840'));
        var cc = [PLUM, PLUMD, PLUMH];
        [[34, 10], [80, 10]].forEach(function (cu, j) {
          WR.F(cu[0], 20, cu[1], 66, WR.D(cc[0])); for (var q = 1; q < cu[1]; q += 3) WR.F(cu[0] + q, 22, 1, 62, WR.D(cc[1])); WR.F(cu[0] + (j ? 2 : cu[1] - 3), 22, 1, 62, WR.D(cc[2]));
          WR.F(cu[0], 46, cu[1], 3, WR.D(GOLDD)); WR.F(cu[0], 47, cu[1], 1, WR.D(GOLD));
          WR.F(cu[0] + (j ? 0 : 6), 14, 4, 8, WR.D(GOLDD)); WR.F(cu[0] + (j ? 1 : 7), 8, 2, 6, WR.D(GOLD));
        });
        WR.F(32, 86, 62, 2, WR.D(GOLDD)); WR.F(32, 87, 62, 1, WR.D(GOLDH));
        for (var vu = 33; vu < 94; vu += 5) { WR.F(vu, 78, 5, 8, WR.D(PLUM)); WR.F(vu, 78, 1, 8, WR.D(PLUMD)); WR.F(vu + 2, 76, 1, 2, WR.D(GOLD)); }
        WR.F(32, 84, 62, 1, WR.D(GOLD));
        hallDoor(WR, BH.hdoor, 22);
        // a coat of arms over the wardrobe: pale panel
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k, x, y;
    var add = function (s) { art.statics.push(s); return s; }, rs = rng(77);
    // ---- the hearth (right wall, ix 5.4 .. 7.8): a stone hood, an arched mouth, a mantel with a clock
    var f0 = 5.4, f1 = 7.8, fd = 0.62, hood = 80, top = 64;
    poly(g, [P(f0, fd, 0), P(f1, fd, 0), P(f1, fd, hood), P(f0, fd, hood)], '#d8c8a8'); poly(g, [P(f1, fd, 0), P(f1, 0, 0), P(f1, 0, hood), P(f1, fd, hood)], '#a8987c');
    for (y = 3; y < hood; y += 7) { var a1 = P(f0, fd, y), b1 = P(f1, fd, y); line(g, a1[0], a1[1], b1[0], b1[1], '#a8987c'); for (k = 0; k < 9; k++) { var pa = P(f0 + k * 0.3 + ((y / 7) & 1 ? 0.15 : 0), fd, y); R(g, pa[0], pa[1] - 7, 1, 7, '#a8987c'); } }
    for (k = 0; k < 50; k++) { var sp = P(f0 + rs() * 2.4, fd, 4 + rs() * (hood - 8)); R(g, sp[0], sp[1], 2, 1, rs() < 0.5 ? '#ece0c4' : '#b8aa90'); }
    for (k = 0; k <= 70; k++) { var t2 = k / 70, a2 = f0 + 0.35 + (f1 - f0 - 0.7) * t2, hz = 24 + Math.round(10 * Math.sin(t2 * Math.PI)), pb = P(a2, fd, 0); R(g, pb[0], pb[1] - hz, 1, hz, k < 3 || k > 67 ? '#6a5a4a' : mix('#1a1012', '#3a2420', t2 * (1 - t2) * 2.5)); }
    poly(g, [P(f0 + 0.3, fd, 0), P(f1 - 0.3, fd, 0), P(f1 - 0.3, fd + 0.5, 0), P(f0 + 0.3, fd + 0.5, 0)], '#7a7066');
    var fireAt = P(6.6, fd - 0.05, 2); halo(gg, fireAt[0], fireAt[1] - 10, 54, '#ff9a40', 0.65); halo(gg, fireAt[0], fireAt[1] - 8, 28, '#ffd070', 0.4);
    var lg1 = P(6.1, fd - 0.08, 3), lg2 = P(7.1, fd - 0.08, 3); line(g, lg1[0], lg1[1], lg2[0], lg2[1], '#5e3a26'); line(g, lg1[0], lg1[1] + 1, lg2[0], lg2[1] + 1, '#3a2218');
    var mz = top; poly(g, [P(f0 - 0.1, fd, mz), P(f1 + 0.1, fd, mz), P(f1 + 0.1, fd + 0.25, mz), P(f0 - 0.1, fd + 0.25, mz)], '#ece0c4'); poly(g, [P(f0 - 0.1, fd + 0.25, mz), P(f1 + 0.1, fd + 0.25, mz), P(f1 + 0.1, fd + 0.25, mz - 4), P(f0 - 0.1, fd + 0.25, mz - 4)], '#a8987c');
    // the mantel clock (egg-free, but it ticks): a little case with a round face and a pendulum window
    var ck = P(7.35, fd + 0.12, mz); R(g, ck[0] - 6, ck[1] - 15, 13, 15, OUT); R(g, ck[0] - 5, ck[1] - 14, 11, 14, '#7a4a2e'); R(g, ck[0] - 5, ck[1] - 14, 11, 1, '#b88250'); disc(g, ck[0], ck[1] - 9, 4, 4, OUT); disc(g, ck[0], ck[1] - 9, 3, 3, CREAM);
    R(g, ck[0], ck[1] - 11, 1, 3, OUT); R(g, ck[0], ck[1] - 9, 2, 1, OUT); R(g, ck[0] - 2, ck[1] - 4, 5, 3, '#4a2c1c'); R(g, ck[0], ck[1] - 3, 1, 2, GOLD); R(g, ck[0] - 2, ck[1] - 17, 5, 2, GOLDD); R(g, ck[0] - 1, ck[1] - 18, 3, 1, GOLD);
    art.clockAt = [ck[0], ck[1] - 9];
    add({ x: ck[0] - 7, y: ck[1] - 19, w: 15, h: 20, stop: true, fn: function (sc) { amb('roomCue', 'clock'); sc.say(['Tick. Tock. The hands say "nearly ten". They have said it since before the Queen was crowned.', 'Bong! ...It was only meant to tick. It is not allowed to bong. It does it anyway.', 'The royal clock: wrong twice a day, and loudly right about being wrong the rest.'][(Math.random() * 3) | 0], ck[0], ck[1] - 22, 'parch'); } });
    [[5.35, 0.12, 58], [7.9, 0.12, 58]].forEach(function (s) { var p = P(s[0], s[1], s[2]); R(g, p[0] - 1, p[1] - 3, 3, 6, GOLDD); K.candle(p[0], p[1] + 1, 5, false); });
    // a landscape over the mantel: the lake with a boat, in a gold frame
    var lp = cvs(24, 20), lg = lp.g; R(lg, 0, 0, 24, 20, GOLDD); R(lg, 1, 1, 22, 18, '#a8d0f0'); R(lg, 1, 11, 22, 8, '#4f86a8'); R(lg, 1, 9, 22, 3, '#5a9a48'); R(lg, 3, 6, 4, 4, '#d8cfbe'); R(lg, 3, 5, 4, 1, '#8a3a3a'); for (i = 3; i < 22; i += 4) R(lg, i, 14 + (i % 3), 2, 1, '#8fc0e6'); R(lg, 12, 13, 7, 2, '#8a5a3a'); R(lg, 15, 8, 1, 5, '#5e3a26'); R(lg, 16, 8, 3, 4, '#f6ecd8'); R(lg, 17, 2, 3, 3, '#fff6cf');
    var lb = wallBlit(g, 'R', 5.55, fd + 0.02, mz + 8, lp.c); add({ x: lb.x, y: lb.y, w: lb.w, h: lb.h, texts: ['The lake, painted by someone who has clearly never held a boat. The boat is very proud of itself.', 'A small plaque: "View from the window, c. last Tuesday."'] });
    add({ x: P(f0, fd, 0)[0], y: fireAt[1] - 46, w: P(f1, fd, 0)[0] - P(f0, fd, 0)[0], h: 44, fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 10, 'gwi-ember', 12, null, 40); }, texts: ['The bedroom fire, banked low and cosy. A poker leans on it. It has seen royal slippers.', 'Snap! A little spark runs up the chimney to see what the fuss is about.'] });
    // ---- the portrait on the right wall, left of the window
    var pt = cvs(26, 32), pq = pt.g; R(pq, 0, 0, 26, 32, GOLDD); R(pq, 2, 2, 22, 28, '#3a5a6a'); R(pq, 6, 5, 14, 18, '#e8c4a0'); R(pq, 5, 3, 16, 5, '#8a6a4a'); R(pq, 9, 11, 2, 2, OUT); R(pq, 15, 11, 2, 2, OUT); R(pq, 10, 17, 6, 1, '#b86a5a'); R(pq, 7, 18, 12, 4, '#b8905a'); R(pq, 6, 6, 14, 2, GOLD); R(pq, 6, 4, 2, 2, GOLD); R(pq, 12, 3, 2, 3, GOLDH); R(pq, 18, 4, 2, 2, GOLD);
    R(pq, 3, 25, 20, 4, '#2f3f7a'); R(pq, 19, 24, 1, 5, '#e8e8f0'); R(pq, 18, 23, 3, 2, '#e8e8f0');
    var pb2 = wallBlit(g, 'R', 0.4, 0.03, 50, pt.c); add({ x: pb2.x, y: pb2.y, w: pb2.w, h: pb2.h, texts: ['King Tobiah, aged thirty, looking noble. The artist was told to leave out the biscuit crumbs. He did not.', 'The eyes follow you around the room. Politely, and only until lunch.'] });
    // ---- wardrobe (left wall, back corner: ix 0.05 .. 1.0, iy 0.2 .. 1.75): its doors face the room
    var wx1 = 1.0, wy0 = 0.2, wy1 = 1.75, wh = 76;
    shadowOn(g, 0.8, 1.0, 14, 24);
    box(g, 0.05, wy0, wx1, wy1, 0, wh, '#a0643c', '#7a4a2e', '#8a5636');
    poly(g, [P(wx1, wy1, wh - 7), P(wx1, wy0, wh - 7), P(wx1, wy0, wh), P(wx1, wy1, wh)], '#8a5a34');
    for (k = 0; k < 6; k++) { var cq = P(wx1, wy0 + 0.12 + k * 0.26, wh - 4); R(g, cq[0], cq[1], 2, 2, GOLDD); }
    [[wy0 + 0.1, wy0 + 0.72], [wy0 + 0.8, wy1 - 0.1]].forEach(function (d, j) {
      poly(g, [P(wx1, d[0], 4), P(wx1, d[1], 4), P(wx1, d[1], wh - 10), P(wx1, d[0], wh - 10)], j ? '#b07448' : '#c0804c');
      poly(g, [P(wx1, d[0] + 0.07, 10), P(wx1, d[1] - 0.07, 10), P(wx1, d[1] - 0.07, wh - 17), P(wx1, d[0] + 0.07, wh - 17)], j ? '#96603a' : '#a46c42');
      var kn = P(wx1, j ? d[0] + 0.1 : d[1] - 0.1, 38); R(g, kn[0] - 1, kn[1], 2, 4, GOLD); R(g, kn[0] - 1, kn[1], 1, 1, GOLDH);
      var gt = P(wx1, (d[0] + d[1]) / 2, 54); R(g, gt[0] - 3, gt[1] - 3, 7, 6, '#6a3a50'); R(g, gt[0] - 2, gt[1] - 2, 5, 4, GOLD); R(g, gt[0] - 1, gt[1] - 1, 3, 2, PLUM);
    });
    var gap = P(wx1, wy0 + 0.76, 30); R(g, gap[0] - 1, gap[1] - 18, 3, 24, '#2a1810'); R(g, gap[0] - 1, gap[1] - 8, 2, 22, '#c8283a'); R(g, gap[0] + 1, gap[1] - 2, 2, 16, '#f2c44e');
    var wbb = [P(0.05, wy1, 0), P(wx1, wy0, 0), P(wx1, wy0, wh), P(0.05, wy1, wh), P(wx1, wy1, 0)], wbx0 = 1e9, wbx1 = -1e9;
    wbb.forEach(function (q3) { wbx0 = Math.min(wbx0, q3[0]); wbx1 = Math.max(wbx1, q3[0]); });
    add({ x: wbx0 - 2, y: P(wx1, wy0, wh)[1] - 2, w: wbx1 - wbx0 + 4, h: P(wx1, wy1, 0)[1] - P(wx1, wy0, wh)[1] + 4, texts: ['The royal wardrobe: forty-one capes, nine crowns, one hatbox the size of a hat, and a very small suit of armour for the royal cat.', 'A sleeve pokes out between the doors. It waves, a little, when nobody is looking.', 'Behind the cloaks, a note: "No, there is no other kingdom in here. Stop asking."'] });
    // ---- bedside table with a candle (the King's side) and one by the Queen's side
    function bedside(iy0, cand) {
      box(g, 0.12, iy0, 0.78, iy0 + 0.6, 0, 22, '#a0643c', '#7a4a2e', '#5e3a26');
      var dp = P(0.78, iy0 + 0.3, 12); R(g, dp[0] - 3, dp[1] - 4, 7, 5, '#6a3a22'); R(g, dp[0] - 1, dp[1] - 2, 3, 1, GOLD);
      var tp = P(0.45, iy0 + 0.3, 22); if (cand) { R(g, tp[0] - 3, tp[1] - 1, 7, 2, GOLDD); K.candle(tp[0], tp[1], 5, false); } else { R(g, tp[0] - 2, tp[1] - 6, 5, 6, OUT); R(g, tp[0] - 1, tp[1] - 5, 3, 5, '#c8e4f0'); R(g, tp[0] - 1, tp[1] - 5, 1, 4, '#ffffff'); R(g, tp[0] - 4, tp[1] - 1, 9, 1, CREAM); }
    }
    bedside(2.7, true);
    // ---- the four-poster bed (head against the left wall, ix 0.1 .. 3.3, iy 3.4 .. 5.9)
    shadowOn(g, 1.75, 3.5, 56, 15);
    var RAIL = '#6e4428', POST = '#7a4a2e', POSTH = '#a9744a';
    // rear posts and the headboard first (they sit behind everything)
    function post(px, py, h2) { box(g, px - 0.09, py - 0.09, px + 0.09, py + 0.09, 0, h2, POSTH, POST, WOODD); var tp = P(px, py, h2); R(g, tp[0] - 3, tp[1] - 3, 6, 3, GOLDD); R(g, tp[0] - 2, tp[1] - 5, 4, 3, GOLD); R(g, tp[0] - 1, tp[1] - 7, 2, 2, GOLDH); }
    box(g, 0.02, BY0 - 0.08, 0.3, BY1 + 0.08, 0, 54, '#8a5a34', '#6e4428', '#7a4a2e');
    for (k = 0; k < 5; k++) { var hb0 = P(0.3, BY0 + 0.1 + k * 0.5, 14), hb1 = P(0.3, BY0 + 0.52 + k * 0.5, 14), hb2 = P(0.3, BY0 + 0.52 + k * 0.5, 46), hb3 = P(0.3, BY0 + 0.1 + k * 0.5, 46); poly(g, [hb0, hb1, hb2, hb3], k & 1 ? '#6a3a56' : '#7a4a68'); }
    var hrl = P(0.3, BY0, 50), hrr = P(0.3, BY1, 50); line(g, hrl[0], hrl[1], hrr[0], hrr[1], GOLD); line(g, hrl[0], hrl[1] + 1, hrr[0], hrr[1] + 1, GOLDD);
    post(0.14, BY0 + 0.1, 84); post(0.14, BY1 - 0.1, 84);
    // canopy rails (open frame) and the plum valance with a gold fringe along the front and the right side
    function rail(x0, y0, x1, y1) { var a = P(x0, y0, 82), b = P(x1, y1, 82); line(g, a[0], a[1], b[0], b[1], RAIL); line(g, a[0], a[1] - 1, b[0], b[1] - 1, POSTH); line(g, a[0], a[1] + 1, b[0], b[1] + 1, WOODD); }
    rail(0.14, BY0 + 0.1, BX1 - 0.12, BY0 + 0.1); rail(0.14, BY0 + 0.1, 0.14, BY1 - 0.1);
    // bed base, mattress, quilt, pillows
    box(g, 0.12, BY0, BX1, BY1, 0, 11, '#8a5a34', '#7a4a2e', '#5e3a26');
    box(g, 0.2, BY0 + 0.08, BX1 - 0.1, BY1 - 0.08, 11, 19, CREAM, '#ece0c8', '#d8ccb0', mix(CREAMD, '#5a4a60', 0.4));
    box(g, 1.25, BY0 + 0.02, BX1 - 0.04, BY1 - 0.02, 9, 20, '#b8303f', '#8a1a2c', '#6a1424', '#5a1020');
    var qa = P(1.25, BY0 + 0.02, 20), qb = P(BX1 - 0.04, BY0 + 0.02, 20), qc = P(BX1 - 0.04, BY1 - 0.02, 20), qd = P(1.25, BY1 - 0.02, 20);
    poly(g, [qa, qb, qc, qd], '#b8303f');
    for (x = 1.25; x <= BX1 - 0.04; x += 0.4) { var l0 = P(x, BY0 + 0.02, 20), l1 = P(x, BY1 - 0.02, 20); line(g, l0[0], l0[1], l1[0], l1[1], '#8a2036'); }
    for (y = BY0 + 0.02; y <= BY1 - 0.02; y += 0.4) { var m0 = P(1.25, y, 20), m1 = P(BX1 - 0.04, y, 20); line(g, m0[0], m0[1], m1[0], m1[1], '#8a2036'); }
    for (x = 1.45; x < BX1 - 0.1; x += 0.8) for (y = BY0 + 0.22; y < BY1 - 0.1; y += 0.8) { var dm = P(x, y, 20); R(g, dm[0] - 1, dm[1], 3, 1, GOLD); R(g, dm[0], dm[1] - 1, 1, 3, GOLD); }
    var ge1 = P(1.25, BY0 + 0.02, 20), ge2 = P(1.25, BY1 - 0.02, 20); line(g, ge1[0], ge1[1], ge2[0], ge2[1], GOLD); line(g, ge1[0], ge1[1] + 1, ge2[0], ge2[1] + 1, GOLDD);
    var drp0 = P(1.25, BY1 - 0.02, 9), drp1 = P(BX1 - 0.04, BY1 - 0.02, 9); line(g, drp0[0], drp0[1], drp1[0], drp1[1], GOLD); for (x = 1.4; x < BX1 - 0.1; x += 0.35) { var tz = P(x, BY1 - 0.02, 9); R(g, tz[0], tz[1], 1, 3, GOLD); R(g, tz[0], tz[1] + 3, 1, 1, GOLDD); }
    var drq0 = P(BX1 - 0.04, BY0 + 0.02, 9); line(g, drp1[0], drp1[1], drq0[0], drq0[1], GOLD);
    puff(g, 0.3, BY0 + 0.14, 1.15, BY0 + 1.14, 19, 7, '#fff4e4'); puff(g, 0.3, BY0 + 1.34, 1.15, BY1 - 0.14, 19, 7, '#fff4e4');
    puff(g, 0.5, BY0 + 0.3, 1.1, BY0 + 1.0, 26, 3, '#e8d0e8', 0.3);
    // foot board and the two front posts
    box(g, BX1 - 0.2, BY0 - 0.02, BX1, BY1 + 0.02, 0, 23, '#8a5a34', '#6e4428', '#7a4a2e');
    for (k = 0; k < 4; k++) { var fb0 = P(BX1, BY0 + 0.1 + k * 0.62, 5), fb1 = P(BX1, BY0 + 0.6 + k * 0.62, 5), fb2 = P(BX1, BY0 + 0.6 + k * 0.62, 17), fb3 = P(BX1, BY0 + 0.1 + k * 0.62, 17); poly(g, [fb0, fb1, fb2, fb3], k & 1 ? '#6a3a56' : '#7a4a68'); }
    var fbl = P(BX1, BY0, 21), fbr = P(BX1, BY1, 21); line(g, fbl[0], fbl[1], fbr[0], fbr[1], GOLD);
    rail(BX1 - 0.1, BY1 - 0.1, BX1 - 0.1, BY0 + 0.1); rail(0.14, BY1 - 0.1, BX1 - 0.1, BY1 - 0.1);
    var v0 = P(0.14, BY1 - 0.1, 82), v1 = P(BX1 - 0.1, BY1 - 0.1, 82), v2 = P(BX1 - 0.1, BY0 + 0.1, 82);
    poly(g, [v0, v1, [v1[0], v1[1] + 9], [v0[0], v0[1] + 9]], PLUM); poly(g, [v1, v2, [v2[0], v2[1] + 9], [v1[0], v1[1] + 9]], '#4a1e58');
    for (k = 0; k < 18; k++) { var fx = v0[0] + (v1[0] - v0[0]) * k / 18, fy = v0[1] + (v1[1] - v0[1]) * k / 18; R(g, fx, fy + 9, 1, 2, GOLD); R(g, fx + 2, fy + 8, 1, 1, GOLDH); }
    for (k = 0; k < 14; k++) { var gx = v1[0] + (v2[0] - v1[0]) * k / 14, gy = v1[1] + (v2[1] - v1[1]) * k / 14; R(g, gx, gy + 9, 1, 2, GOLD); }
    line(g, v0[0], v0[1] + 8, v1[0], v1[1] + 8, GOLDD); line(g, v1[0], v1[1] + 8, v2[0], v2[1] + 8, GOLDD);
    post(BX1 - 0.1, BY1 - 0.1, 84); post(BX1 - 0.1, BY0 + 0.1, 84);
    // plum bed curtains tied back at the two front posts
    function curtain(px, py, side) { var cp = P(px, py, 80); poly(g, [[cp[0] - 3 + side, cp[1] + 3], [cp[0] + 4 + side * 2, cp[1] + 3], [cp[0] + 5 + side * 3, cp[1] + 44], [cp[0] - 3 + side, cp[1] + 52]], PLUM); line(g, cp[0] + side, cp[1] + 5, cp[0] + side + 1, cp[1] + 48, PLUMD); line(g, cp[0] + 3 + side, cp[1] + 5, cp[0] + 4 + side * 2, cp[1] + 44, PLUMH); R(g, cp[0] - 3 + side, cp[1] + 26, 8, 2, GOLD); R(g, cp[0] - 2 + side, cp[1] + 28, 2, 3, GOLDD); }
    curtain(BX1 - 0.1, BY1 - 0.1, 3);
    var bedRect = { x: P(BX1, BY1, 0)[0] - 4, y: P(0.1, BY0, 92)[1], w: P(0.1, BY0, 0)[0] - P(BX1, BY1, 0)[0] + 8, h: P(BX1, BY1, 0)[1] - P(0.1, BY0, 92)[1] + 4 };
    art.bedRect = bedRect;
    // ---- the pillow fort (egg): pillow walls on the foot of the bed, a doorway on the open side, a striped blanket roof, a lantern inside, a flag and a sign
    var fz = 20, fh = 12, fb = [], gx0 = 2.3, gx1 = 3.05, gy0 = 2.5 + DY, gy1 = 4.45 + DY, rzz = fz + fh, ridge = (gx0 + gx1) / 2;
    puff(g, gx0, gy0, gx1, 2.95 + DY, fz, fh, '#f6c0d0');
    puff(g, 2.75, 2.9 + DY, gx1, 4.05 + DY, fz, fh, '#c8d8f0');
    poly(g, [P(2.55, gy1, fz), P(2.85, gy1, fz), P(2.85, gy1, fz + fh), P(2.55, gy1, fz + fh)], '#2a1630'); poly(g, [P(2.55, gy1, fz), P(2.85, gy1, fz), P(2.85, gy1, fz + 2), P(2.55, gy1, fz + 2)], '#4a2a40');
    var ln = P(2.7, gy1, fz + 3); R(g, ln[0] - 2, ln[1] - 4, 5, 5, '#ffd070'); R(g, ln[0] - 1, ln[1] - 3, 3, 3, '#fff6c0'); R(g, ln[0] - 1, ln[1] - 6, 3, 2, IRON[1]); halo(gg, ln[0], ln[1] - 2, 16, '#ffc060', 0.6); halo(mg, ln[0], ln[1] - 2, 8, '#ffd070', 0.4);
    puff(g, gx0, 4.0 + DY, 2.55, gy1, fz, fh, '#d8f0c8'); puff(g, 2.85, 4.0 + DY, gx1, gy1, fz, fh, '#f0e0a8');
    // the roof: two slopes meeting at a ridge along iy, the open gable towards the front
    poly(g, [P(gx0 - 0.08, gy0 - 0.05, rzz), P(gx0 - 0.08, gy1 + 0.05, rzz), P(ridge, gy1 + 0.05, rzz + 11), P(ridge, gy0 - 0.05, rzz + 11)], '#4a1a42');
    poly(g, [P(gx1 + 0.08, gy0 - 0.05, rzz), P(gx1 + 0.08, gy1 + 0.05, rzz), P(ridge, gy1 + 0.05, rzz + 11), P(ridge, gy0 - 0.05, rzz + 11)], '#7a2a6a');
    for (k = 0; k < 10; k++) { var tq = gy0 - 0.05 + k * (gy1 - gy0 + 0.1) / 10, t0 = P(gx1 + 0.08, tq, rzz), t1 = P(ridge, tq, rzz + 11); line(g, t0[0], t0[1], t1[0], t1[1], k & 1 ? '#9a4a8a' : '#6a2060'); }
    poly(g, [P(gx0 - 0.08, gy1 + 0.05, rzz), P(gx1 + 0.08, gy1 + 0.05, rzz), P(ridge, gy1 + 0.05, rzz + 11)], '#5a2050');
    var g0 = P(gx0 - 0.08, gy1 + 0.05, rzz), g1 = P(gx1 + 0.08, gy1 + 0.05, rzz), g2 = P(ridge, gy1 + 0.05, rzz + 11); line(g, g0[0], g0[1], g2[0], g2[1], GOLD); line(g, g1[0], g1[1], g2[0], g2[1], GOLD); line(g, g0[0], g0[1], g1[0], g1[1], GOLDD);
    R(g, g2[0] - 1, g2[1] + 3, 3, 1, GOLDH); R(g, g2[0], g2[1] + 2, 1, 3, GOLDH);
    var tp2 = P(ridge, gy1, rzz + 11); R(g, tp2[0], tp2[1] - 15, 1, 16, WOODD); poly(g, [[tp2[0] + 1, tp2[1] - 15], [tp2[0] + 10, tp2[1] - 12], [tp2[0] + 1, tp2[1] - 9]], '#e8a040'); R(g, tp2[0] + 2, tp2[1] - 13, 3, 1, '#fff0c0'); R(g, tp2[0] - 1, tp2[1] - 16, 3, 1, GOLD);
    var sn = P(3.18, 4.5 + DY, fz + 1); R(g, sn[0] - 7, sn[1] - 14, 15, 9, OUT); R(g, sn[0] - 6, sn[1] - 13, 13, 7, '#fbf3da'); R(g, sn[0] - 5, sn[1] - 12, 11, 1, '#8a5a3a'); R(g, sn[0] - 5, sn[1] - 10, 8, 1, '#a89a84'); R(g, sn[0] - 5, sn[1] - 8, 6, 1, '#a89a84'); R(g, sn[0] - 1, sn[1] - 5, 2, 5, WOODD);
    var fpts = [[gx0 - 0.1, gy0 - 0.05, fz], [gx1 + 0.1, gy0 - 0.05, fz], [gx1 + 0.1, gy1 + 0.05, fz], [gx0 - 0.1, gy1 + 0.05, fz], [gx0 - 0.08, gy0 - 0.05, rzz], [gx1 + 0.08, gy0 - 0.05, rzz], [gx1 + 0.08, gy1 + 0.05, rzz], [gx0 - 0.08, gy1 + 0.05, rzz], [ridge, gy1, rzz + 11], [ridge, gy0, rzz + 11], [ridge, gy1, rzz + 27], [3.18, gy1 + 0.05, fz + 12], [3.0, gy1 + 0.05, fz]].map(function (q3) { return P(q3[0], q3[1], q3[2]); });
    fpts.sort(function (u, v) { return u[0] - v[0] || u[1] - v[1]; });                                      // convex hull of the tent, flag and sign: the hit zone
    function cross(o, a2, b2) { return (a2[0] - o[0]) * (b2[1] - o[1]) - (a2[1] - o[1]) * (b2[0] - o[0]); }
    var lo = [], up = [], hi2;
    fpts.forEach(function (q3) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q3) <= 0) lo.pop(); lo.push(q3); });
    for (hi2 = fpts.length - 1; hi2 >= 0; hi2--) { var q4 = fpts[hi2]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q4) <= 0) up.pop(); up.push(q4); }
    art.fortPoly = lo.slice(0, -1).concat(up.slice(0, -1));
    var gb = P(2.95, gy1 + 0.1, fz + 6);                                                                    // a small rect on the front gable too (the click position)
    art.statics.unshift({ x: gb[0] - 14, y: gb[1] - 10, w: 28, h: 20, egg: 'royal-pillow-fort', text: 'A fort. Password required. The password is "cake".' });
    art.eggs['royal-pillow-fort'] = { sx: tp2[0] + 8, sy: tp2[1] - 20 };
    art.fortText = 'A fort. Password required. The password is "cake".';
    // ---- the bench at the foot of the bed
    box(g, 3.5, BY0 + 0.2, 4.05, BY1 - 0.2, 0, 12, '#7a2a5a', '#6a2050', '#4a1a3a');
    var bb = P(3.78, 3.5, 12); R(g, bb[0] - 2, bb[1] - 1, 5, 1, GOLD);
    [[3.55, BY0 + 0.25], [3.55, BY1 - 0.25], [4.0, BY0 + 0.25], [4.0, BY1 - 0.25]].forEach(function (l) { var lp2 = P(l[0], l[1], 0); R(g, lp2[0] - 1, lp2[1] - 2, 3, 2, WOODD); });
    // ---- the dressing table and its mirror (left wall, iy 5.5 .. 7.6)
    var dy0 = 6.15, dy1 = 7.9;
    shadowOn(g, 0.6, 7.0, 12, 16);
    box(g, 0.05, dy0, 0.95, dy1, 0, 26, '#b87c52', '#8a5a3a', '#6e4428');
    box(g, 0.1, dy0 + 0.12, 0.9, dy1 - 0.12, 24, 28, '#d8a870', '#a8703c', '#8a5a34', '#6e4428');
    for (k = 0; k < 3; k++) { var dr = P(0.95, dy0 + 0.22 + k * 0.52, 12); R(g, dr[0] - 3, dr[1] - 3, 8, 6, '#8a5a34'); R(g, dr[0] - 2, dr[1] - 2, 6, 4, '#a8703c'); R(g, dr[0], dr[1], 2, 1, GOLD); }
    var mr = cvs(26, 40), mq = mr.g; mq.fillStyle = GOLDD; mq.beginPath(); mq.ellipse(13, 21, 12, 19, 0, 0, 7); mq.fill(); mq.fillStyle = GOLD; mq.beginPath(); mq.ellipse(13, 21, 11, 18, 0, 0, 7); mq.fill(); mq.fillStyle = '#b4d0e0'; mq.beginPath(); mq.ellipse(13, 21, 9, 16, 0, 0, 7); mq.fill();
    for (k = 0; k < 8; k++) R(mq, 7 + k, 30 - k * 2, 2, 1, '#e8f6ff'); R(mq, 8, 8, 3, 1, '#ffffff'); R(mq, 11, 1, 5, 2, GOLD);
    var mb = wallBlit(g, 'L', 6.2, 0.03, 44, mr.c); add({ x: mb.x, y: mb.y, w: mb.w, h: mb.h, texts: ['The royal mirror. It tells the truth, mostly, and "you look wonderful" when the Queen is listening.', 'You look at yourself. You look rather good. The mirror says so, which is polite.'] });
    var dt = P(0.55, 6.5, 28); R(g, dt[0] - 4, dt[1] - 8, 7, 8, OUT); R(g, dt[0] - 3, dt[1] - 7, 5, 7, '#e8a0c8'); R(g, dt[0] - 2, dt[1] - 10, 3, 3, GOLD);     // perfume
    var d2 = P(0.55, 7.2, 28); R(g, d2[0] - 7, d2[1] - 5, 15, 5, OUT); R(g, d2[0] - 6, d2[1] - 4, 13, 4, '#6a2a5a'); R(g, d2[0] - 6, d2[1] - 4, 13, 1, GOLD); R(g, d2[0] - 3, d2[1] - 9, 3, 4, GOLD); R(g, d2[0] + 1, d2[1] - 8, 2, 3, GOLDH);                  // crown box
    var d3 = P(0.55, 7.65, 28); R(g, d3[0] - 3, d3[1] - 2, 7, 2, '#c8955f'); R(g, d3[0] + 4, d3[1] - 3, 4, 2, '#8a5a34');     // brush
    add({ x: P(0.95, dy1, 0)[0] - 3, y: P(0.05, dy0, 34)[1] - 2, w: P(0.05, dy0, 0)[0] - P(0.95, dy1, 0)[0] + 8, h: P(0.95, dy1, 0)[1] - P(0.05, dy0, 34)[1] + 4, texts: ['The dressing table: perfume, a brush, a spare crown "for Thursdays", and a hairpin shaped like a very small griffin.', 'A crown box labelled "NOT THE GOOD ONE". It is the good one. It is hidden by being labelled.', 'A drawer sticks. Inside: nine hairpins, one biscuit, and a note: "Tobiah, stop hiding biscuits in my drawers."'] });
    var stl = P(1.45, 7.05, 0); shadowOn(g, 1.45, 7.05, 9, 3); disc(g, stl[0], stl[1] - 8, 7, 3, OUT); R(g, stl[0] - 7, stl[1] - 8, 15, 6, OUT); disc(g, stl[0], stl[1] - 2, 7, 3, OUT);
    R(g, stl[0] - 6, stl[1] - 8, 13, 6, '#6a2050'); disc(g, stl[0], stl[1] - 8, 6, 3, '#9a3a7a'); disc(g, stl[0], stl[1] - 9, 3, 1, '#c86aa8'); R(g, stl[0] - 5, stl[1] - 3, 2, 3, WOODD); R(g, stl[0] + 4, stl[1] - 3, 2, 3, WOODD);
    // ---- the armchair by the window, with the book left open (right wall, ix 4.0 .. 5.3)
    var ax0 = 4.05, ax1 = 5.3, ay0 = 0.55, ay1 = 1.7;
    shadowOn(g, 4.7, 1.2, 21, 7);
    box(g, ax0, ay0, ax1, ay0 + 0.3, 0, 44, '#a8283a', '#8a1a2c', '#6a1424');
    box(g, ax0, ay0 + 0.3, ax1, ay1, 0, 13, '#c8404e', '#a8283a', '#781a2a');
    box(g, ax0, ay0 + 0.3, ax0 + 0.26, ay1, 0, 24, '#b8303f', '#8a1a2c', '#6a1424'); box(g, ax1 - 0.26, ay0 + 0.3, ax1, ay1, 0, 24, '#b8303f', '#8a1a2c', '#6a1424');
    var cs = P(4.7, 1.2, 13); R(g, cs[0] - 5, cs[1] - 1, 11, 1, GOLD);
    for (k = 0; k < 4; k++) for (var br2 = 0; br2 < 2; br2++) { var bt = P(4.22 + k * 0.28, ay0 + 0.31, 28 + br2 * 8 + (k & 1) * 4); R(g, bt[0], bt[1], 2, 2, GOLD); R(g, bt[0], bt[1], 1, 1, GOLDH); }
    var ap0 = P(ax0, ay0 + 0.31, 43), ap1 = P(ax1, ay0 + 0.31, 43); line(g, ap0[0], ap0[1], ap1[0], ap1[1], GOLD);
    var bk = P(4.7, 1.15, 14); R(g, bk[0] - 6, bk[1] - 3, 13, 5, OUT); R(g, bk[0] - 5, bk[1] - 3, 5, 4, CREAM); R(g, bk[0], bk[1] - 3, 5, 4, '#e8dcc0'); R(g, bk[0], bk[1] - 3, 1, 4, '#a89a84'); R(g, bk[0] - 4, bk[1] - 2, 3, 1, '#a89a84'); R(g, bk[0] + 2, bk[1] - 2, 3, 1, '#a89a84'); R(g, bk[0] - 5, bk[1] + 1, 11, 1, '#5a1a3a');
    art.statics.push({ x: bk[0] - 8, y: bk[1] - 7, w: 17, h: 11, text: 'An open book, face down, spine cracked. Page 212. The Queen\'s bookmark is a biscuit. A note: "Chapter 14. The duck was the murderer. Do NOT tell Tobiah."' });
    add({ x: P(ax1, ay1, 0)[0] - 4, y: P(ax0, ay0, 46)[1], w: P(ax0, ay1, 0)[0] - P(ax1, ay1, 0)[0] + 4 + (P(ax1, ay0, 0)[0] - P(ax0, ay1, 0)[0]), h: P(ax1, ay1, 0)[1] - P(ax0, ay0, 46)[1], texts: ['The Queen\'s reading chair. It has sagged exactly to her shape. The King\'s shape sits in it and it complains.', 'Warm. Someone was sitting here recently. They left a dent, a biscuit crumb and a faint scent of lavender.'] });
    // ---- the royal cat's basket in front of the hearth (the cat is a sprite)
    var cb = P(5.95, 1.65); shadowOn(g, 5.95, 1.65, 15, 5); disc(g, cb[0], cb[1] - 2, 13, 6, OUT); disc(g, cb[0], cb[1] - 2, 12, 5, '#a8703c'); for (k = -11; k < 12; k += 3) R(g, cb[0] + k, cb[1] - 2 + (k & 3 ? 2 : 3), 2, 1, '#8a5a34');
    disc(g, cb[0], cb[1] - 4, 11, 5, OUT); disc(g, cb[0], cb[1] - 4, 10, 4, '#c8a060'); disc(g, cb[0], cb[1] - 4, 8, 3, '#6a2050'); disc(g, cb[0], cb[1] - 4, 6, 2, '#8a3a6a'); R(g, cb[0] - 3, cb[1] - 6, 3, 1, '#c86aa8');
    art.basketAt = P(5.95, 1.65);
    // ---- candle sconces on the left wall and chandelier-free glow
        [[9.2, 0.05, 66]].forEach(function (s) { var p = P(s[0], s[1], s[2]); R(g, p[0] - 1, p[1] - 3, 3, 6, GOLDD); K.candle(p[0], p[1] + 1, 5, false); });
    // ---- a tall candelabra by the hall door, and the royal slippers at the foot of the bed
    var cdl = P(9.3, 5.3); shadowOn(g, 9.3, 5.3, 9, 3);
    disc(g, cdl[0], cdl[1] - 1, 6, 3, OUT); disc(g, cdl[0], cdl[1] - 2, 5, 2, GOLDD); disc(g, cdl[0], cdl[1] - 3, 3, 1, GOLD); R(g, cdl[0] - 1, cdl[1] - 42, 3, 40, OUT); R(g, cdl[0], cdl[1] - 42, 2, 40, GOLD); R(g, cdl[0], cdl[1] - 40, 1, 36, GOLDH); R(g, cdl[0] - 1, cdl[1] - 24, 4, 2, GOLDD);
    R(g, cdl[0] - 8, cdl[1] - 44, 18, 2, GOLDD); R(g, cdl[0] - 8, cdl[1] - 45, 18, 1, GOLD); R(g, cdl[0] - 8, cdl[1] - 47, 2, 3, GOLD); R(g, cdl[0] + 8, cdl[1] - 47, 2, 3, GOLD); R(g, cdl[0] - 1, cdl[1] - 47, 3, 3, GOLD);
    K.candle(cdl[0] - 7, cdl[1] - 47, 5, false); K.candle(cdl[0] + 1, cdl[1] - 47, 6, false); K.candle(cdl[0] + 9, cdl[1] - 47, 5, false);
    add({ x: cdl[0] - 10, y: cdl[1] - 62, w: 22, h: 64, texts: ['A tall candelabra. A steward lights it each night with a taper on a stick, and a small, tired sigh.', 'Three candles, one very smug flame in the middle. The others are slightly jealous.'] });
    var slp = P(3.1, 6.4); shadowOn(g, 3.1, 6.4, 10, 3);
    [[0, 0], [9, 3]].forEach(function (o, j) { var sx = slp[0] + o[0], sy = slp[1] + o[1]; R(g, sx - 5, sy - 5, 11, 6, OUT); R(g, sx - 4, sy - 4, 9, 4, j ? '#7a2a5a' : '#8a3a6a'); R(g, sx - 4, sy - 4, 9, 1, '#c86aa8'); R(g, sx + 2, sy - 4, 3, 3, '#4a1a3a'); R(g, sx - 3, sy - 7, 3, 3, OUT); R(g, sx - 2, sy - 6, 2, 2, GOLD); R(g, sx - 2, sy - 6, 1, 1, GOLDH); });
    add({ x: slp[0] - 8, y: slp[1] - 10, w: 24, h: 18, texts: ['Royal slippers, purple with gold pom-poms. One has been chewed. The cat denies everything. The cat is lying.', 'The King\'s slippers. They have a hole where a royal toe has made a political statement.'] });
    // ---- the bed's click zone goes last so smaller things on it win
    add({ x: bedRect.x, y: bedRect.y, w: bedRect.w, h: bedRect.h, kind: 'parch', texts: ['The royal four-poster. Plum curtains, gold fringe, and a mattress that has been tested by seven queens. The cat is unimpressed.', 'The quilt is stitched with a hundred tiny griffins. One of them is holding a teaspoon. The King\'s idea.', 'It is made. Neatly. Someone will be in it by nightfall.'] });
    // ---- the hall door: a click goes back through
    var hdA = P(BH.hdoor / 16, 0.05, 0), hdB = P((BH.hdoor + 22) / 16, 0.05, 0), hdT = P(BH.hdoor / 16, 0.05, 55);
    art.statics.unshift({ id: 'wing-door', x: hdA[0] - 3, y: hdT[1] - 3, w: hdB[0] - hdA[0] + 6, h: hdB[1] - hdT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'royalhall', 'The door back to the Royal Wing.', (hdA[0] + hdB[0]) / 2, hdT[1]); } });
    art.fireAt = fireAt;
    // the two sleepers, drawn over the made bed (faded in and out by the tick)
    art.sleepQ = sleeperCanvas({ iy: 5.15, hair: '#b8582a', skin: '#f0c8a8', quilt: '#a8283a', cap: null, braid: true });
    art.sleepK = sleeperCanvas({ iy: 4.15, hair: '#8a6a4a', skin: '#f0c49c', quilt: '#2f3f7a', cap: '#c8283a', beard: '#b8905a' });
    L.finishKit(K);
    art.fire = fireTex();
    ART_B = art;
    return art;
  }

  function overlaysB() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = 15, u0 = 46, v0 = 28, k, v;
      for (k = 0; k < 30; k++) { var dx = k + 0.5 - r, topv = v0 + 52 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
        for (v = v0; v < topv; v++) {
          var f = (v - v0) / 52, sky = kind === 'day' ? mix('#8cc4f0', '#fff0c8', 1 - f) : kind === 'dusk' ? mix('#6a4a9a', '#f0a070', 1 - f) : mix('#1a1a40', '#2a2a60', 1 - f);
          var lead = ((k + v) % 11 === 0) || ((k - v + 88) % 11 === 0) || k === 14 || k === 15; R(g, u0 + k, WH - v, 1, 1, lead ? (kind === 'night' ? '#2a2038' : '#6a5a50') : sky);
        } }
      // the view: far hills, the lake and a little castle tower, then stars and moon at night
      for (k = 0; k < 30; k++) for (v = v0; v < v0 + 14; v++) {
        var hill = v < v0 + 4 + Math.round(3 * Math.sin(k / 4.2) + 2 * Math.sin(k / 2.3)) + 4;
        if (!hill) continue; if (((k + v) % 11 === 0) || ((k - v + 88) % 11 === 0) || k === 14 || k === 15) continue;
        var wl = v < v0 + 5; R(g, u0 + k, WH - v, 1, 1, wl ? (kind === 'night' ? '#223a60' : kind === 'dusk' ? '#c87a7a' : '#5aa0c8') : (kind === 'night' ? '#1a2a3a' : kind === 'dusk' ? '#4a3a5a' : '#5a9a48'));
      }
      R(g, u0 + 20, WH - (v0 + 18), 4, 12, kind === 'night' ? '#2a3050' : '#b8a8b8'); R(g, u0 + 19, WH - (v0 + 19), 6, 2, kind === 'night' ? '#3a3a60' : '#a8283a');
      if (kind === 'night') { R(g, u0 + 21, WH - (v0 + 14), 1, 2, '#ffd070'); for (k = 0; k < 9; k++) R(g, u0 + 2 + k * 3, WH - (v0 + 34 + (k * 5) % 14), 1, 1, '#fff6d8'); disc(g, u0 + 9, WH - (v0 + 38), 3, 3, '#fff2c0'); R(g, u0 + 8, WH - (v0 + 40), 1, 1, '#ffffff'); }
      else if (kind === 'dusk') { disc(g, u0 + 8, WH - (v0 + 16), 4, 3, '#ffd070'); } else { for (k = 0; k < 3; k++) R(g, u0 + 5 + k * 8, WH - (v0 + 36 + (k * 3) % 5), 7, 1, 'rgba(255,255,255,0.8)'); }
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NX * 16, WH), hu = BH.hdoor;       // the hall door ajar: a glimpse of purple and gold
    R(dw.g, hu, WH - 46, 22, 46, '#3e1a4a'); R(dw.g, hu + 2, WH - 44, 18, 42, '#6a3a7a'); R(dw.g, hu + 4, WH - 40, 14, 36, '#a8283a'); R(dw.g, hu + 7, WH - 36, 8, 32, '#f2c44e'); R(dw.g, hu + 9, WH - 30, 4, 4, '#fff0b0');
    R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + 19, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, 22, 2, '#4a2c1c');
    shearInto(D, dw.c, false); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(2.9, 0, 76), P(4.6, 0, 76), P(6.4, 3.2, 0), P(4.4, 3.4, 0)], 'rgba(255,226,160,0.30)'); out.shaft = S2.c;
    return out;
  }
  // ---- people: King Tobiah and Queen Maelis (same looks as the hall; sprite sheets are cached by key)
  var MAELIS = L.prep({ key: 'maelis', skin: 0xf0c8a8, hair: 0xb8582a, dress: 0x5a2a6a, shawl: 0xf4ece0, apron: null, shoe: 0x3a1a2a, crown: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var KING = L.prep({ key: 'tobiah', skin: 0xf0c49c, hair: 0x8a6a4a, beard: 0xb8905a, dress: 0x2f3f7a, hem: 0xf2c44e, shawl: 0xf4ece0, apron: null, shoe: 0x3a1a2a, kcrown: true, wide: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var HB = {
    door: { x: 9.1, y: 0.8, face: 'up' }, entry: { x: 8.6, y: 1.8 }, mid: { x: 7.4, y: 3.2 }, foot: { x: 4.9, y: 6.3 }, low: { x: 2.8, y: 7.05 }, aisle: { x: 4.7, y: 2.1 }, rugC: { x: 6.3, y: 4.4 }
  };
  var HB_EDGES = { door: ['entry'], entry: ['door', 'mid'], mid: ['entry', 'foot', 'aisle', 'rugC'], rugC: ['mid', 'foot'], foot: ['mid', 'rugC', 'low'], low: ['foot'], aisle: ['mid'] };
  function spotsB(extra) { var o = {}, k; for (k in HB) o[k] = HB[k]; for (k in extra) o[k] = extra[k]; return o; }
  function edgesB(extra) { var o = {}, k; for (k in HB_EDGES) o[k] = HB_EDGES[k].slice(); for (k in extra) { o[k] = (o[k] || []).concat(extra[k]); extra[k].forEach(function (n) { o[n] = o[n] || []; if (o[n].indexOf(k) < 0) o[n].push(k); }); } return o; }
  function sleepWin(t, wake) { return t >= 0.955 || t < wake; }

  GW.Interior.addRoom({
    key: 'bedroom', geom: GEOM_B, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Royal Bedroom', sub: 'King Tobiah and Queen Maelis', subClosed: 'Their Majesties are asleep',
    paint: paintBed, overlays: overlaysB,
    closed: function (sc, t) { return sleepWin(t, 0.23); },
    windowLine: function (t) { var n = L.nightOf(t != null ? t : 0.4).night; return n > 0.5 ? 'Moonlight on the lake. A lantern boat drifts by. Somebody down there is whistling very softly, very badly.' : 'The lake, the little boats and, far off, the lighthouse isle. The Queen says it is the best view in the kingdom. The King says so too, when she is listening.'; },
    extraPeople: function (t, sc) {
      var c = sc && sc.cat; return [{ id: 'marmalade', name: 'Marmalade', role: 'Royal cat', here: true, activity: c && c.path && c.path.length ? 'Patrolling the royal slippers' : (t >= 0.3 && t < 0.4) ? 'Judging the furniture' : 'Asleep in the basket by the fire' }];
    },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-bedroom-', cr = L.crisp;
      sc.frames(cr(sc, T0 + 'fire', art.fire), 3, 30, 18); cr(sc, T0 + 'sq', art.sleepQ); cr(sc, T0 + 'sk', art.sleepK);
      sc.fireAt = art.fireAt;
      sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
      sc.sleepQ = A(sc.add.image(0, 0, T0 + 'sq').setOrigin(0, 0).setDepth(60).setAlpha(0)); sc.sleepK = A(sc.add.image(0, 0, T0 + 'sk').setOrigin(0, 0).setDepth(60).setAlpha(0));
      sc.sq = 0; sc.sk = 0; sc.zzT = 1200;
      // the sleepers are clickable too (sleep-talk)
      sc.dyn.push(function (ax, ay) {         // the sleepers: whichever centre is nearer
        var q = P(1.45, 5.15, 26), kk = P(1.45, 4.15, 26), dq = Math.hypot(ax - q[0], (ay - q[1]) * 1.6), dkk = Math.hypot(ax - kk[0], (ay - kk[1]) * 1.6);
        if (sc.sq > 0.5 && dq < 26 && dq <= dkk) return { kind: 'static', s: { x: q[0] - 8, y: q[1] - 20, w: 16, h: 4, kind: 'velda', texts: ['Zzz... the duck... was the murderer... zzz...', 'Mmm. Tell the cook... more gravy... zzz.', '*a tiny royal snore, like a kettle thinking about it*'], info: function () { return { name: 'Queen Maelis', role: 'Queen of Griffinwood', activity: 'Fast asleep' }; } } };
        if (sc.sk > 0.5 && dkk < 26) return { kind: 'static', s: { x: kk[0] - 8, y: kk[1] - 22, w: 16, h: 4, kind: 'velda', texts: ['Mmf... pumpkins... up, down, up... zzz...', 'Biscuit... mine... zzzHONK.', '*a large, regal snore that rattles the fringe*'], info: function () { return { name: 'King Tobiah', role: 'King of Griffinwood', activity: 'Snoring regally' }; } } };
        return null;
      });
      sc.dyn.push(function (ax, ay) {         // the pillow fort (its whole silhouette; the small rect on the gable is the click position for tests)
        if (L.inPoly(art.fortPoly, ax, ay)) { var gs = art.statics.filter(function (z) { return z.egg === 'royal-pillow-fort'; })[0]; return { kind: 'static', s: gs }; }
        return null;
      });
      ambOn(sc, 'bedroom');
    },
    after: function (sc) { sc.people.forEach(function (v) { if (v.away) v.act = v.pd.awayAct; }); },
    tick: function (sc, dt, t, time) {
      sc.curT = t; var k = Math.min(1, dt / 300), asleepQ = false, asleepK = false;
      if ((sc.closing) && sc.ambOff) sc.ambOff();
      sc.fire.setFrame('f' + (Math.floor(time / 110) % 3));
      sc.people.forEach(function (v) {
        var s = !v.away && !v.leaving && !v.path.length && (v.at === 'qside' || v.at === 'kside') && v.alpha > 0.5;
        if (v.pd.name.indexOf('Queen') === 0) asleepQ = s; else asleepK = s;
        if (s) { v.sp.setVisible(false); if (v.sh) v.sh.setVisible(false); }
      });
      sc.sq += ((asleepQ ? 1 : 0) - sc.sq) * k; sc.sk += ((asleepK ? 1 : 0) - sc.sk) * k;
      var br = Math.round(Math.sin(time / 900) * 0.6);
      sc.sleepQ.setAlpha(sc.sq); sc.sleepQ.y = br; sc.sleepK.setAlpha(sc.sk); sc.sleepK.y = -br;
      if (asleepQ || asleepK) { sc.zzT -= dt; if (sc.zzT <= 0) { sc.zzT = 2600 + Math.random() * 1800; var hp = P(0.8, asleepK && (!asleepQ || Math.random() < 0.5) ? 4.15 : 5.15, 34); sc.puff(hp[0] + 6, hp[1] - 6, 'gwi-zzz', -11, 2600, 5245); } }
      if (sc.cat && sc.cs && sc.cs.visible && !sc.cat.path.length && Math.hypot(sc.cat.x - 5.95, sc.cat.y - 1.65) < 0.5) { sc.czT = (sc.czT || 3000) - dt; if (sc.czT <= 0) { sc.czT = 4200 + Math.random() * 2000; var cp = P(sc.cat.x, sc.cat.y); sc.puff(cp[0] + 6, cp[1] - 12, 'gwi-zzz', -10, 2400, 5245); } }
    },
    cat: { spots: { basket: { x: 5.95, y: 1.65 }, bench: { x: 3.78, y: 4.6 }, rug: { x: 6.4, y: 4.4 }, slippers: { x: 4.5, y: 6.4 }, fender: { x: 6.6, y: 1.35 } }, hub: 'rug', bed: 'basket', start: 'basket', awake: function (t) { return t >= 0.3 && t < 0.4; },
      lines: ['*purrs like a small, regal kettle*', 'Mrrp. (This basket is mine. The King\'s dignity is merely on loan.)', '*slow blink, signifying royal permission*', 'Zzzmrp...', '*you are allowed to be here, for now*'] },
    people: [
      {
        name: 'Queen Maelis of Griffinwood', role: 'Queen of Griffinwood', look: MAELIS, leaveAct: 'Rising and going down to court', awayAct: 'Holding court in the Royal Hall',
        present: function (t) { return t >= 0.955 || t < 0.22; },
        start: function (t) { return (t >= 0.955 && t < 0.99) ? 'dress' : 'qside'; },
        spots: spotsB({
          dress: { x: 1.45, y: 7.05, z: 3, face: 'left', anim: 'sit', act: 'Brushing her hair at the dressing table', wait: [5000, 7000] },
          qside: { x: 1.65, y: 6.15, face: 'up', act: 'Fast asleep under the plum quilt', wait: [60000, 60000] }
        }),
        edges: edgesB({ dress: ['low'], qside: ['low'] }),
        next: function (at, t) { if (t >= 0.955 && t < 0.99 && at !== 'dress') return 'dress'; return 'qside'; },
        lines: {
          dress: ['One hundred strokes. The King says fifty. The King has no hair.', 'Is that a grey hair? No. A silver one. A very smug silver one.'],
          qside: ['Goodnight, Tobiah. Do not steal the quilt.', 'Mm. The duck. It was the duck.'],
          click: ['Hush, dear. Their Majesties are... oh, it is only you. Goodnight.', 'Maelis, in her nightdress. Do not tell the court. I have a reputation.'],
          arrive: ['At last. Bed. Glorious bed.'], leave: ['Up, up. Court will not hold itself.']
        }
      },
      {
        name: 'King Tobiah of Griffinwood', role: 'King of Griffinwood', look: KING, leaveAct: 'Yawning toward the hall and a biscuit', awayAct: 'Holding court in the Royal Hall',
        present: function (t) { return t >= 0.955 || t < 0.23; },
        start: function (t) { return (t >= 0.955 && t < 0.99) ? 'warm' : 'kside'; },
        spots: spotsB({
          warm: { x: 7.0, y: 1.6, face: 'up', act: 'Warming his toes at the bedroom fire', wait: [6000, 8000] },
          kside: { x: 1.5, y: 3.0, face: 'right', act: 'Snoring regally', wait: [60000, 60000] }
        }),
        edges: edgesB({ warm: ['mid'], kside: ['aisle'] }),
        next: function (at, t) { if (t >= 0.955 && t < 0.99 && at !== 'warm') return 'warm'; return 'kside'; },
        lines: {
          warm: ['Ahh. Toes. Finally. The fire is the one honest courtier in this castle.', 'A whole day of nodding. My neck has a union.'],
          kside: ['Mmf. Wake me for pumpkins.', 'Maelis, the quilt. ...The quilt, Maelis.'],
          click: ['Shh! The cat is asleep. If she wakes, she will want a biscuit. So will I.', 'Tobiah of Griffinwood, in his slippers. Do not tell the court. Or the cat.'],
          arrive: ['Bed. Bed. Bed. I said it three times so it would hear me.'], leave: ['Morning already? Is there tea? There had better be tea.']
        }
      }
    ]
  });

  // ================================================================== THE GUEST ROOM
  var ART_G = null, GU = { door: 8, dw: 24 };
  function sparrowSheet() {
    var S = cvs(12 * 3, 10), g = S.g;
    function body(ox, head, lift) {
      R(g, ox + 2, 4 - lift, 8, 4, OUT); R(g, ox + 3, 4 - lift, 6, 3, '#9a7048'); R(g, ox + 4, 6 - lift, 4, 2, '#e8d8b8'); R(g, ox + 2, 5 - lift, 2, 3, '#6a4a30');          // body, belly, wing
      R(g, ox + 0, 5 - lift, 3, 1, OUT); R(g, ox + 0, 5 - lift, 2, 1, '#6a4a30');                                                                                 // tail
      if (head === 0) { R(g, ox + 8, 1, 4, 4, OUT); R(g, ox + 8, 2, 3, 3, '#b8905a'); R(g, ox + 10, 3, 1, 1, '#1c1020'); R(g, ox + 11, 3, 2, 1, '#e8a040'); }
      else { R(g, ox + 8, 3, 4, 4, OUT); R(g, ox + 8, 4, 3, 3, '#b8905a'); R(g, ox + 10, 5, 1, 1, '#1c1020'); R(g, ox + 11, 6, 1, 2, '#e8a040'); }
      R(g, ox + 5, 8, 1, 2, '#c8803a'); R(g, ox + 7, 8, 1, 2, '#c8803a');
    }
    body(0, 0, 0); body(12, 1, 0);
    var ox = 24; R(g, ox + 2, 4, 8, 3, OUT); R(g, ox + 3, 4, 6, 2, '#9a7048'); R(g, ox + 0, 0, 5, 4, '#6a4a30'); R(g, ox + 6, 0, 5, 4, '#6a4a30'); R(g, ox + 1, 0, 3, 1, '#b8905a'); R(g, ox + 7, 0, 3, 1, '#b8905a');
    R(g, ox + 8, 2, 4, 3, OUT); R(g, ox + 8, 3, 3, 2, '#b8905a'); R(g, ox + 10, 3, 1, 1, '#1c1020'); R(g, ox + 11, 4, 2, 1, '#e8a040');
    return S.c;
  }
  function paintGuest() {
    L.setGeom(GEOM_G);
    if (ART_G && !ART_G._freed) return ART_G;
    var K = L.roomKit({
      seed: 2121, noWindow: true, door: { none: true }, postsR: [], postsL: [],
      planks: ['#d4a878', '#c0946a', '#9a7048', '#86603c', '#e4be92'],
      plaster: [['#eef2e4', '#e0e8d0', '#c8d2b8'], ['#d2dac4', '#c2ccb0', '#aab498']],
      wains: { base: '#2c3e3a', panel: '#46605a', hi: '#6e8a82', lo: '#1e2c2a', rail: '#d8b060', mid: '#3a504a' },
      rug: function (ix, iy) {
        var d = Math.pow((ix - 4.3) / 1.9, 2) + Math.pow((iy - 3.4) / 1.5, 2);
        if (d > 1) return null; if (d > 0.86) return '#d8b060'; if (d > 0.74) return '#2a5a58';
        var lz = Math.abs(ix - 4.3) / 1.1 + Math.abs(iy - 3.4) / 0.8; if (lz < 1) return lz < 0.5 ? '#e8c060' : '#4a8a86';
        return ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) ? '#3a7a76' : '#2f6a66';
      },
      decor: function (WR, WL, arch) {
        // the courtyard window (right wall, u 40..80; glass in the overlays): a deep stone sill, shutters folded back, a timber lintel
        arch(WR.F, 39, 42, 20, 54, WR.D('#9a8a74')); arch(WR.F, 42, 36, 23, 48, WR.D('#2a2840'));
        WR.F(30, 18, 8, 58, WR.D('#3a6a5a')); WR.F(30, 18, 1, 58, WR.D('#5a8a7a')); WR.F(32, 22, 4, 22, WR.D('#2a5a4a')); WR.F(32, 48, 4, 22, WR.D('#2a5a4a'));
        WR.F(84, 18, 8, 58, WR.D('#3a6a5a')); WR.F(91, 18, 1, 58, WR.D('#2a5a4a')); WR.F(86, 22, 4, 22, WR.D('#2a5a4a')); WR.F(86, 48, 4, 22, WR.D('#2a5a4a'));
        WR.F(36, 18, 52, 3, WR.D('#b8a890')); WR.F(36, 21, 52, 1, WR.D('#8a7a64'));
        WR.F(32, 78, 60, 4, WR.D('#8a5a34')); WR.F(32, 78, 60, 1, WR.D(WOODH)); for (var tu = 36; tu < 90; tu += 8) { WR.F(tu, 72, 2, 6, WR.D(GOLD)); WR.F(tu + 1, 70, 1, 2, WR.D(GOLDH)); }       // a pelmet with little gold bobbles
        // the door back to the hall (left wall)
        var u0 = GU.door, ow = GU.dw;
        WL.F(u0 - 3, 0, ow + 6, 56, WL.D('#8e7464')); WL.F(u0 - 3, 0, 3, 56, WL.D('#a8987c')); WL.F(u0 + ow, 0, 3, 56, WL.D('#6e5a48'));
        WL.F(u0, 0, ow, 46, WL.D('#2a1a14')); WL.F(u0 + 1, 32, ow - 2, 13, WL.D('#2a5a58'));
        [u0, u0 + ow / 2].forEach(function (lu) { var lw = ow / 2 - 1; WL.F(lu, 3, lw, 29, WL.D('#7a5a3a')); WL.F(lu, 3, lw, 1, WL.D('#4a2c1c')); for (var pq = 3; pq < lw; pq += 4) WL.F(lu + pq, 4, 1, 27, WL.D('#5a3e28')); WL.F(lu + 1, 4, 1, 27, WL.D('#c8955f')); WL.F(lu, 30, lw, 2, WL.D(IRON[1])); });
        WL.F(u0 + ow / 2 - 3, 13, 6, 8, GOLDD); WL.F(u0 + ow / 2 - 2, 14, 4, 6, GOLD); WL.F(u0 + ow / 2 - 2, 19, 4, 1, GOLDH);
        WL.F(u0 - 3, 46, ow + 6, 9, WL.D(WOODD)); WL.F(u0 - 3, 54, ow + 6, 1, GOLDD); WL.F(u0 - 3, 46, ow + 6, 1, GOLDD);
        'WING'.split('').forEach(function (ch, n) { DFONT[ch].forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') WL.F(u0 + ow - 5 - (n * 4 + xx), 52 - yy, 1, 1, GOLDH); }); });
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k, x, y;
    var add = function (s) { art.statics.push(s); return s; };
    // ---- the window table in front of the window, with the welcome basket
    var wt = P(3.9, 1.35); shadowOn(g, 3.9, 1.35, 17, 6);
    R(g, wt[0] - 2, wt[1] - 20, 5, 20, OUT); R(g, wt[0] - 1, wt[1] - 20, 3, 20, '#9a7048'); R(g, wt[0] - 6, wt[1] - 2, 13, 2, OUT); R(g, wt[0] - 5, wt[1] - 2, 11, 1, '#8a5a34');
    disc(g, wt[0], wt[1] - 22, 15, 7, OUT); disc(g, wt[0], wt[1] - 22, 14, 6, '#c8955f'); disc(g, wt[0], wt[1] - 23, 12, 5, '#dca66e'); disc(g, wt[0] - 2, wt[1] - 24, 6, 2, '#ecc08a');
    disc(g, wt[0], wt[1] - 21, 14, 6, '#8a5a34'); disc(g, wt[0], wt[1] - 23, 14, 6, '#c8955f');
    var wc = [wt[0], wt[1] - 25];
    R(g, wc[0] - 8, wc[1] - 4, 17, 7, OUT); R(g, wc[0] - 7, wc[1] - 3, 15, 6, '#a8703c'); for (k = -6; k < 8; k += 3) { R(g, wc[0] + k, wc[1] - 3, 1, 6, '#8a5a34'); } R(g, wc[0] - 7, wc[1] + 1, 15, 1, '#8a5a34'); R(g, wc[0] - 7, wc[1] - 3, 15, 1, '#c89a60');
    R(g, wc[0] - 8, wc[1] - 6, 2, 3, OUT); R(g, wc[0] + 7, wc[1] - 6, 2, 3, OUT); R(g, wc[0] - 7, wc[1] - 11, 15, 2, OUT); R(g, wc[0] - 6, wc[1] - 10, 13, 1, '#a8703c'); R(g, wc[0] - 7, wc[1] - 8, 1, 3, '#a8703c'); R(g, wc[0] + 7, wc[1] - 8, 1, 3, '#a8703c');
    disc(g, wc[0] - 4, wc[1] - 5, 3, 3, OUT); disc(g, wc[0] - 4, wc[1] - 5, 2, 2, '#c83a3a'); R(g, wc[0] - 5, wc[1] - 6, 1, 1, '#f08a8a'); R(g, wc[0] - 4, wc[1] - 8, 1, 2, '#5a3a20');
    disc(g, wc[0] + 3, wc[1] - 4, 3, 3, OUT); disc(g, wc[0] + 3, wc[1] - 4, 2, 2, '#e8c040'); R(g, wc[0] + 2, wc[1] - 5, 1, 1, '#fff0a0');
    R(g, wc[0] - 1, wc[1] - 7, 5, 4, OUT); R(g, wc[0], wc[1] - 6, 4, 3, '#e8b860'); R(g, wc[0] + 1, wc[1] - 6, 2, 1, '#f6d890');
    R(g, wc[0] + 5, wc[1] - 8, 4, 6, OUT); R(g, wc[0] + 6, wc[1] - 7, 3, 5, '#7a3a8a'); R(g, wc[0] + 6, wc[1] - 9, 3, 1, '#d8c8a8');
    R(g, wc[0] - 1, wc[1] - 12, 3, 3, '#c8283a'); R(g, wc[0] - 4, wc[1] - 11, 3, 2, '#c8283a'); R(g, wc[0] + 2, wc[1] - 11, 3, 2, '#c8283a'); R(g, wc[0], wc[1] - 11, 1, 1, '#f06070');
    R(g, wc[0] + 1, wc[1] - 17, 7, 6, OUT); R(g, wc[0] + 2, wc[1] - 16, 5, 4, '#fbf3da'); R(g, wc[0] + 3, wc[1] - 15, 3, 1, '#a89a84'); R(g, wc[0] + 3, wc[1] - 13, 2, 1, '#a89a84');
    add({ x: wt[0] - 17, y: wt[1] - 40, w: 35, h: 42, stop: true, fn: function (sc) { amb('roomCue', 'rustle'); sc.say(['The welcome basket: apples, a loaf, a wedge of cheese, a jar of Mistress Crumb\'s plum jam, and a card in the Queen\'s hand: "Welcome! Please do not touch the cake in the hall. M."', 'A welcome basket, tied with a bow. One apple has a tiny note: "Eat me. (Not really. Mistress Crumb counts them.)"', 'The card says "Make yourself at home." Beneath, in a smaller hand: "Not THAT much at home. -Barnaby Crane, Steward."'][(Math.random() * 3) | 0], wt[0], wt[1] - 42, 'parch'); } });
    // ---- the guest bed (head against the left wall): a low carved headboard, a teal quilt, a folded blanket, a pillow
    var by0 = 2.6, by1 = 4.2, bx1 = 2.95;
    shadowOn(g, 1.5, 3.4, 40, 12);
    box(g, 0.02, by0 - 0.06, 0.26, by1 + 0.06, 0, 40, '#8a5a34', '#6e4428', '#7a4a2e');
    for (k = 0; k < 3; k++) { var hq0 = P(0.26, by0 + 0.1 + k * 0.5, 10), hq1 = P(0.26, by0 + 0.5 + k * 0.5, 10), hq2 = P(0.26, by0 + 0.5 + k * 0.5, 33), hq3 = P(0.26, by0 + 0.1 + k * 0.5, 33); poly(g, [hq0, hq1, hq2, hq3], k & 1 ? '#5a3a24' : '#6a4630'); R(g, (hq0[0] + hq1[0]) / 2 - 1, (hq2[1] + hq3[1]) / 2 - 3, 3, 3, GOLD); }
    var hr0 = P(0.26, by0, 38), hr1 = P(0.26, by1, 38); line(g, hr0[0], hr0[1], hr1[0], hr1[1], GOLD);
    box(g, 0.1, by0, bx1, by1, 0, 9, '#8a5a34', '#7a4a2e', '#5e3a26');
    box(g, 0.16, by0 + 0.06, bx1 - 0.08, by1 - 0.06, 9, 15, CREAM, '#ece0c8', '#d8ccb0', mix(CREAMD, '#5a4a60', 0.4));
    box(g, 1.1, by0 + 0.03, bx1 - 0.04, by1 - 0.03, 7, 17, '#3a8a86', '#2a6a66', '#1e504e', '#184240');
    var gq = [P(1.1, by0 + 0.03, 17), P(bx1 - 0.04, by0 + 0.03, 17), P(bx1 - 0.04, by1 - 0.03, 17), P(1.1, by1 - 0.03, 17)]; poly(g, gq, '#3a8a86');
    for (x = 1.1; x <= bx1 - 0.04; x += 0.4) { var l0 = P(x, by0 + 0.03, 17), l1 = P(x, by1 - 0.03, 17); line(g, l0[0], l0[1], l1[0], l1[1], '#2a6a66'); }
    for (y = by0 + 0.03; y <= by1 - 0.03; y += 0.4) { var m0 = P(1.1, y, 17), m1 = P(bx1 - 0.04, y, 17); line(g, m0[0], m0[1], m1[0], m1[1], '#2a6a66'); }
    for (x = 1.3; x < bx1 - 0.1; x += 0.8) for (y = by0 + 0.23; y < by1 - 0.1; y += 0.8) { var dm = P(x, y, 17); R(g, dm[0] - 1, dm[1], 3, 1, GOLD); R(g, dm[0], dm[1] - 1, 1, 3, GOLD); }
    var ed1 = P(1.1, by0 + 0.03, 17), ed2 = P(1.1, by1 - 0.03, 17); line(g, ed1[0], ed1[1], ed2[0], ed2[1], GOLD);
    puff(g, 2.15, by0 + 0.1, bx1 - 0.15, by1 - 0.1, 17, 4, '#f0e6d0', 0.25);        // the folded blanket at the foot
    puff(g, 0.28, by0 + 0.18, 1.0, by1 - 0.18, 15, 6, '#fff4e4');
    // the pillow mint wearing a tiny crown (egg)
    var mn = P(0.62, 3.4, 21); R(g, mn[0] - 4, mn[1] - 2, 9, 5, OUT); R(g, mn[0] - 3, mn[1] - 1, 7, 3, '#4a2e22'); R(g, mn[0] - 3, mn[1] - 1, 7, 1, '#6a4a38'); R(g, mn[0] - 2, mn[1], 5, 1, '#9be0b0'); R(g, mn[0] - 1, mn[1] + 1, 3, 1, '#c8f0d0');
    R(g, mn[0] - 3, mn[1] - 4, 7, 3, OUT); R(g, mn[0] - 2, mn[1] - 3, 5, 2, GOLD); R(g, mn[0] - 3, mn[1] - 5, 1, 2, GOLD); R(g, mn[0], mn[1] - 6, 1, 3, GOLDH); R(g, mn[0] + 3, mn[1] - 5, 1, 2, GOLD); R(g, mn[0] - 1, mn[1] - 3, 1, 1, '#c8283a'); R(g, mn[0] + 1, mn[1] - 3, 1, 1, '#4f86e0');
    var mintStatic = { x: mn[0] - 9, y: mn[1] - 12, w: 19, h: 18, egg: 'guest-welcome-mint', text: 'A pillow mint wearing a tiny crown. Its card reads: "Royal guests only." You are, briefly, a royal guest. You do not eat the mint. (You think about it for a long time.)' };
    art.eggs['guest-welcome-mint'] = { sx: mn[0] + 8, sy: mn[1] - 10 };
    var bedRect = { x: P(bx1, by1, 0)[0] - 3, y: P(0.1, by0, 44)[1], w: P(0.1, by0, 0)[0] - P(bx1, by1, 0)[0] + 6, h: P(bx1, by1, 0)[1] - P(0.1, by0, 44)[1] + 3 };
    add({ x: bedRect.x, y: bedRect.y, w: bedRect.w, h: bedRect.h, texts: ['The guest bed: crisp linen, a teal quilt of a hundred stitched waves, and a pillow so soft guests have reported waking up taller.', 'A folded blanket at the foot, squared off like a tiny castle. Barnaby Crane inspected the corners with a ruler.', 'Slept in by three ambassadors, one duke, and a bishop who snored in two keys.'] });
    // ---- the dignitary's travelling trunk at the foot of the bed
    var tx0 = 3.25, tx1 = 4.3, ty0 = 2.8, ty1 = 3.95, tz = 14;
    shadowOn(g, 3.8, 3.4, 22, 8);
    box(g, tx0, ty0, tx1, ty1, 0, tz, '#8a4a2e', '#6e3a24', '#54301e');
    var lid = [P(tx0, ty1, tz), P(tx1, ty1, tz), P(tx1, ty0, tz), P(tx0, ty0, tz)];
    poly(g, [P(tx0, ty1, tz), P(tx1, ty1, tz), P(tx1, ty1, tz + 4), P(tx0 + 0.04, ty1, tz + 5), P(tx0, ty1, tz + 3)], '#7a4228');
    poly(g, [P(tx1, ty1, tz), P(tx1, ty0, tz), P(tx1, ty0, tz + 4), P(tx1, ty1, tz + 5)], '#5e3420');
    poly(g, [P(tx0 + 0.04, ty0 + 0.04, tz + 6), P(tx1 - 0.04, ty0 + 0.04, tz + 6), P(tx1 - 0.04, ty1 - 0.04, tz + 6), P(tx0 + 0.04, ty1 - 0.04, tz + 6)], '#a8603a'); void lid;
    var rb = [[0.15], [0.52], [0.85]];
    rb.forEach(function (r) { var a0 = P(tx0 + r[0], ty1, 0), a1 = P(tx0 + r[0], ty1, tz + 5); R(g, a0[0] - 1, a1[1], 3, a0[1] - a1[1], GOLDD); R(g, a0[0], a1[1], 1, a0[1] - a1[1], GOLD); var b0 = P(tx0 + r[0], ty1, tz + 5), b1 = P(tx0 + r[0], ty0, tz + 6); line(g, b0[0], b0[1], b1[0], b1[1], GOLDD); line(g, b0[0], b0[1] - 1, b1[0], b1[1] - 1, GOLD); });
    var lk = P(tx0 + 0.52, ty1, 11); R(g, lk[0] - 3, lk[1] - 3, 7, 6, OUT); R(g, lk[0] - 2, lk[1] - 2, 5, 4, GOLD); R(g, lk[0], lk[1], 1, 2, OUT); R(g, lk[0] - 2, lk[1] - 2, 5, 1, GOLDH);
    [[0.3, 4, '#4f86e0'], [0.7, 7, '#c8402a'], [0.28, 9, '#f2c44e'], [0.75, 3, '#5aa852']].forEach(function (st, j) { var sp = P(tx0 + st[0] * (tx1 - tx0), ty1, st[1] + (j % 2) * 2); R(g, sp[0] - 3, sp[1] - 3, 7, 5, '#f6ecd8'); R(g, sp[0] - 2, sp[1] - 2, 5, 3, st[2]); });          // travel labels
    var rl = P(tx1, ty0 + 0.35, 9), rl2 = P(tx1, ty0 + 0.8, 9); R(g, rl[0] - 3, rl[1] - 3, 7, 5, '#f6ecd8'); R(g, rl[0] - 2, rl[1] - 2, 5, 3, '#9a4aa8'); R(g, rl2[0] - 2, rl2[1] - 4, 5, 4, '#f6ecd8'); R(g, rl2[0] - 1, rl2[1] - 3, 3, 2, '#e8a040');
    var ht = P(3.85, 3.35, tz + 6); R(g, ht[0] - 5, ht[1] - 4, 11, 4, OUT); R(g, ht[0] - 4, ht[1] - 3, 9, 3, '#6a2a8a'); R(g, ht[0] - 2, ht[1] - 8, 5, 5, OUT); R(g, ht[0] - 1, ht[1] - 7, 3, 4, '#8a3aaa'); R(g, ht[0] - 3, ht[1] - 3, 7, 1, GOLD); R(g, ht[0] + 1, ht[1] - 11, 1, 4, '#e8604a'); R(g, ht[0] + 2, ht[1] - 11, 2, 2, '#e8604a');     // a ceremonial hat on the lid
    add({ x: P(tx1, ty1, 0)[0] - 6, y: P(tx0, ty0, tz + 12)[1] - 2, w: P(tx0, ty0, 0)[0] - P(tx1, ty1, 0)[0] + 18, h: P(tx1, ty1, 0)[1] - P(tx0, ty0, tz + 12)[1] + 4, stop: true, fn: function (sc) { amb('roomCue', 'rustle'); sc.say(['A visiting dignitary\'s trunk, stickered with far-off places: "Far Marches", "Lower Upper Wickham", "Somewhere Damp". A tag reads: "Ceremonial hat. Do not open. It is shy."', 'The trunk clicks. Something inside rearranges itself, with dignity. The ceremonial hat on top does not move. Probably.', 'A label: "Property of the Ambassador. If found, return with a biscuit."'][(Math.random() * 3) | 0], 0, 0, 'parch'); }, text: null });
    // ---- the washstand (right wall, ix 5.7 .. 7.0): a marble top, a basin and jug, a swan-folded towel, a mirror
    var wx0 = 5.75, wx1 = 7.05, wy1 = 0.8;
    shadowOn(g, 6.4, 0.9, 22, 6);
    box(g, wx0, 0, wx1, wy1, 0, 22, '#a87040', '#7a4a2e', '#5e3a26');
    box(g, wx0 - 0.03, 0, wx1 + 0.03, wy1 + 0.03, 22, 25, '#e8e4e8', '#c8c4cc', '#a8a4b0', '#8a8698');
    [[wx0 + 0.1, wx0 + 0.62], [wx0 + 0.68, wx1 - 0.1]].forEach(function (d, j) { poly(g, [P(d[0], wy1, 3), P(d[1], wy1, 3), P(d[1], wy1, 20), P(d[0], wy1, 20)], j ? '#8a5a38' : '#9a6440'); poly(g, [P(d[0] + 0.05, wy1, 6), P(d[1] - 0.05, wy1, 6), P(d[1] - 0.05, wy1, 17), P(d[0] + 0.05, wy1, 17)], '#7a4a2e'); var kn = P((d[0] + d[1]) / 2, wy1, 12); R(g, kn[0], kn[1], 2, 2, GOLD); });
    var bs = P(6.1, 0.45, 25); disc(g, bs[0], bs[1], 8, 4, OUT); disc(g, bs[0], bs[1], 7, 3, '#f4f0e8'); disc(g, bs[0], bs[1], 5, 2, '#a8d0e8'); R(g, bs[0] - 3, bs[1] - 1, 3, 1, '#e8f6ff'); R(g, bs[0] - 8, bs[1] - 2, 1, 2, OUT);
    var jg = P(6.75, 0.4, 25); R(g, jg[0] - 4, jg[1] - 12, 9, 12, OUT); R(g, jg[0] - 3, jg[1] - 11, 7, 11, '#f4f0e8'); R(g, jg[0] - 3, jg[1] - 11, 2, 11, '#fff'); R(g, jg[0] - 3, jg[1] - 7, 7, 2, '#4f86a8'); R(g, jg[0] + 4, jg[1] - 9, 2, 6, OUT); R(g, jg[0] + 4, jg[1] - 8, 1, 4, '#f4f0e8'); R(g, jg[0] - 5, jg[1] - 12, 2, 2, OUT);
    var sw = P(6.4, 0.6, 25); R(g, sw[0] - 4, sw[1] - 5, 10, 5, OUT); R(g, sw[0] - 3, sw[1] - 4, 8, 4, '#fbf6ea'); R(g, sw[0] + 3, sw[1] - 9, 3, 5, OUT); R(g, sw[0] + 4, sw[1] - 8, 2, 4, '#fbf6ea'); R(g, sw[0] + 5, sw[1] - 8, 3, 2, '#e8a040'); R(g, sw[0] + 5, sw[1] - 8, 1, 1, '#1c1020');
    var mrr = cvs(22, 30), mq = mrr.g; mq.fillStyle = GOLDD; mq.beginPath(); mq.ellipse(11, 16, 10, 14, 0, 0, 7); mq.fill(); mq.fillStyle = '#b4d0e0'; mq.beginPath(); mq.ellipse(11, 16, 8, 12, 0, 0, 7); mq.fill(); for (k = 0; k < 6; k++) R(mq, 6 + k, 22 - k * 2, 2, 1, '#e8f6ff'); R(mq, 9, 0, 4, 2, GOLD);
    var mb = wallBlit(g, 'R', 5.95, 0.03, 44, mrr.c); add({ x: mb.x, y: mb.y, w: mb.w, h: mb.h, texts: ['A small mirror. It has been taught to say "Distinguished" to every guest. It means it.', 'In the mirror: you, looking like a person who has been offered a pillow mint.'] });
    add({ x: P(wx1, wy1, 0)[0] - 2, y: P(wx0, 0, 36)[1] - 14, w: P(wx0, wy1, 0)[0] - P(wx1, wy1, 0)[0] + 6, h: P(wx1, wy1, 0)[1] - P(wx0, 0, 36)[1] + 14, texts: ['The washstand: a jug, a basin, and a towel folded into a swan. The swan is smug. It has been told it is the best swan in the castle.', 'Cold water, a cake of lavender soap, and a note: "Guests: the hot water is rumoured. Be patient."'] });
    // ---- the writing desk and its chair (left wall, front end)
    var dy0 = 4.55, dy1 = 5.75;
    shadowOn(g, 0.6, 5.15, 12, 14);
    box(g, 0.06, dy0, 0.92, dy1, 0, 24, '#b87c52', '#8a5a3a', '#6e4428');
    box(g, 0.1, dy0 + 0.04, 0.94, dy1 - 0.04, 24, 27, '#d8a870', '#a8703c', '#8a5a34', '#6e4428');
    for (k = 0; k < 2; k++) { var dr = P(0.94, dy0 + 0.3 + k * 0.55, 13); R(g, dr[0] - 3, dr[1] - 3, 7, 6, '#8a5a34'); R(g, dr[0] - 2, dr[1] - 2, 5, 4, '#a8703c'); R(g, dr[0], dr[1], 2, 1, GOLD); }
    var pr = P(0.5, 5.05, 27); R(g, pr[0] - 7, pr[1] - 2, 15, 4, '#f6ecd8'); R(g, pr[0] - 6, pr[1] - 1, 13, 1, '#a89a84'); R(g, pr[0] - 5, pr[1] + 1, 8, 1, '#a89a84');
    var ink = P(0.5, 5.5, 27); R(g, ink[0] - 2, ink[1] - 4, 5, 4, OUT); R(g, ink[0] - 1, ink[1] - 3, 3, 3, '#2a2060'); R(g, ink[0] + 1, ink[1] - 12, 1, 9, '#f6ecd8'); R(g, ink[0] + 2, ink[1] - 12, 2, 5, '#e8e4f0'); R(g, ink[0] + 3, ink[1] - 13, 2, 3, '#f6ecd8');
    var dc = P(0.45, 4.8, 27); R(g, dc[0] - 3, dc[1] - 1, 7, 2, GOLDD); K.candle(dc[0], dc[1], 6, false);
    var cs = P(1.55, 5.2, 0); shadowOn(g, 1.55, 5.2, 8, 3);
    R(g, cs[0] - 5, cs[1] - 14, 2, 14, WOODD); R(g, cs[0] + 4, cs[1] - 14, 2, 14, WOODD); R(g, cs[0] - 5, cs[1] - 32, 12, 18, OUT); R(g, cs[0] - 4, cs[1] - 31, 10, 16, '#8a5a34'); R(g, cs[0] - 3, cs[1] - 29, 8, 12, '#3a8a86'); R(g, cs[0] - 4, cs[1] - 31, 10, 1, GOLD);
    R(g, cs[0] - 6, cs[1] - 14, 14, 3, OUT); R(g, cs[0] - 5, cs[1] - 14, 12, 2, '#3a8a86'); R(g, cs[0] - 5, cs[1] - 14, 12, 1, '#5aaaa6');
    add({ x: P(0.92, dy1, 0)[0] - 3, y: P(0.06, dy0, 30)[1] - 14, w: P(0.06, dy0, 0)[0] - P(0.92, dy1, 0)[0] + 8, h: P(0.92, dy1, 0)[1] - P(0.06, dy0, 30)[1] + 14, texts: ['A writing desk for guests. A half-finished letter: "Dear Mother, the castle is lovely, the bed is soft, and the cake in the hall is looking at me."', 'Ink, a quill, and a candle. The quill has been chewed by someone nervous. Several someones.', 'A drawer holds spare parchment, a stamp shaped like a griffin, and an apology note from the last guest. About a duck.'] });
    // ---- a framed sampler over the bed, and candle sconces
    var sm = cvs(22, 16), sq = sm.g; R(sq, 0, 0, 22, 16, GOLDD); R(sq, 1, 1, 20, 14, '#f0e4c8'); for (k = 0; k < 8; k++) R(sq, 3 + k * 2, 3, 1, 1, ['#c8283a', '#3a8a86', '#e8a040', '#5a2a6a'][k % 4]); R(sq, 3, 6, 16, 1, '#a89a84'); R(sq, 3, 8, 12, 1, '#a89a84'); R(sq, 3, 10, 14, 1, '#a89a84'); R(sq, 15, 11, 4, 3, '#c8283a'); R(sq, 16, 12, 2, 1, '#f08a8a');
    var smb = wallBlit(g, 'L', 3.05, 0.03, 52, sm.c); add({ x: smb.x, y: smb.y, w: smb.w, h: smb.h, texts: ['A framed sampler, cross-stitched: "Home is where the cake is." Whoever stitched it was probably in the hall at the time.', 'A sampler, slightly crooked. Straighten it, and the Steward appears from nowhere to straighten it back.'] });
    [[0.05, 4.2, 56], [2.0, 0.05, 56], [7.4, 0.05, 56]].forEach(function (s2) { var p = P(s2[0], s2[1], s2[2]); R(g, p[0] - 1, p[1] - 3, 3, 6, GOLDD); K.candle(p[0], p[1] + 1, 5, false); });
    // ---- a potted fern in the front corner and the ambassador's boots by the trunk
    var fp = P(6.8, 4.55); shadowOn(g, 6.8, 4.55, 10, 4);
    R(g, fp[0] - 7, fp[1] - 12, 15, 3, OUT); R(g, fp[0] - 6, fp[1] - 11, 13, 2, '#d8884a'); R(g, fp[0] - 6, fp[1] - 9, 13, 9, OUT); R(g, fp[0] - 5, fp[1] - 9, 11, 8, '#b8683a'); R(g, fp[0] - 5, fp[1] - 9, 3, 8, '#d8884a'); R(g, fp[0] + 3, fp[1] - 9, 3, 8, '#8a4a28'); R(g, fp[0] - 5, fp[1] - 4, 11, 1, '#e8a060'); disc(g, fp[0], fp[1] - 12, 5, 1, '#4a3020');
    for (k = 0; k < 11; k++) { var fa = -2.9 + k * 0.58, fc = k & 1 ? '#3a8242' : '#5aa852'; for (var ft = 2; ft < 16; ft++) { var fxx = fp[0] + Math.cos(fa) * ft * 0.9, fyy = fp[1] - 13 - Math.sin(fa) * ft * 0.9 + ft * ft / 26; R(g, fxx, fyy, 2, 2, ft > 12 ? '#3a8242' : fc); } }
    add({ x: fp[0] - 17, y: fp[1] - 40, w: 35, h: 42, texts: ['A fern in a pot. Every guest waters it. Every guest assumes nobody else did. It is the best-hydrated fern in the realm.', 'The fern sways, although there is no breeze. It is practising for the Fern Festival. There is no Fern Festival.'] });
    var bt = P(2.45, 5.35); shadowOn(g, 2.45, 5.35, 10, 3);
    [[0, 0], [9, 3]].forEach(function (o) { var bx2 = bt[0] + o[0], by2 = bt[1] + o[1]; R(g, bx2 - 3, by2 - 11, 7, 11, OUT); R(g, bx2 - 2, by2 - 10, 5, 9, '#5a3a24'); R(g, bx2 - 2, by2 - 10, 1, 9, '#8a5a3a'); R(g, bx2 - 2, by2 - 12, 5, 2, '#8a5a3a'); R(g, bx2 - 3, by2 - 5, 11, 6, OUT); R(g, bx2 - 2, by2 - 4, 9, 4, '#5a3a24'); R(g, bx2 - 2, by2 - 4, 9, 1, '#8a5a3a'); R(g, bx2 + 4, by2 - 2, 3, 2, '#2a1a10'); });
    R(g, bt[0] + 14, bt[1] - 9, 4, 3, '#e8a040'); R(g, bt[0] + 14, bt[1] - 9, 4, 1, '#fff0b0');
    add({ x: bt[0] - 6, y: bt[1] - 15, w: 26, h: 19, texts: ['Travelling boots, polished until you can see the whole Far Marches in them. One has a tiny flag in the heel: "Far Marches Express".', 'Boots. Polished by someone who clearly has a lot of feelings about leather.'] });
    // ---- the hall door: a click goes back through
    var hdA = P(0.05, (GU.door + GU.dw) / 16, 0), hdB = P(0.05, GU.door / 16, 0), hdT = P(0.05, GU.door / 16, 55);
    art.statics.unshift({ id: 'wing-door', x: hdA[0] - 3, y: hdT[1] - 3, w: hdB[0] - hdA[0] + 6, h: hdA[1] - hdT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'royalhall', 'The door back to the Royal Wing.', (hdA[0] + hdB[0]) / 2, hdT[1]); } });
    art.statics.unshift(mintStatic);   // v14: above the wing door so the mint always takes the click
    // ---- the window: a click shows the courtyard; the sill has a sparrow (a sprite)
    art.sillAt = P(3.7, 0.0, 26);
    art.sparrow = sparrowSheet();
    L.finishKit(K);
    ART_G = art;
    return art;
  }
  function overlaysG() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = 18, u0 = 42, v0 = 23, k, v;
      var night = kind === 'night', dusk = kind === 'dusk';
      for (k = 0; k < 36; k++) { var dx = k + 0.5 - r, topv = v0 + 48 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
        for (v = v0; v < topv; v++) {
          var f = (v - v0) / 48, col = night ? mix('#1a1a40', '#2a2a60', f) : dusk ? mix('#f0a070', '#6a4a9a', f) : mix('#e8f4ff', '#7ab8ec', f);
          if (v < v0 + 9) { var cob = ((Math.floor((k + (v >> 1) * 2) / 4) + (v >> 1)) & 1); col = night ? (cob ? '#3a3a5a' : '#30304c') : dusk ? (cob ? '#b08a90' : '#9a7482') : (cob ? '#c4bcac' : '#ada594'); }
          else if (v < v0 + 25) {         // the far courtyard wall, a dark arched window and a door
            var wl = night ? '#2a2a46' : dusk ? '#8a6676' : '#d8ccb4'; col = (((k >> 2) + (v >> 2)) & 1) ? mix(wl, '#000000', night ? 0.1 : 0.05) : wl;
            if (k > 6 && k < 13 && v > v0 + 14 && v < v0 + 22) col = night ? '#ffd070' : '#3a4a6a';
            if (k > 22 && k < 29 && v < v0 + 20) col = night ? '#14142a' : '#5a3a28';
          } else if (v < v0 + 28 && (k >> 2) % 2 === 0) col = night ? '#2a2a46' : dusk ? '#8a6676' : '#d8ccb4';        // crenellations
          var lead = (v === v0 + 23 && k > 0) || k === 17 || k === 18 || ((k + v) % 16 === 0 && v > v0 + 24) || ((k - v + 96) % 16 === 0 && v > v0 + 24);
          R(g, u0 + k, WH - v, 1, 1, lead ? (night ? '#2a2038' : '#6a5a50') : col);
        } }
      var fx = u0 + 18;                  // the fountain in front of the wall
      R(g, fx - 6, WH - (v0 + 4), 13, 3, night ? '#4a4a6a' : '#9aa6b8'); R(g, fx - 5, WH - (v0 + 3), 11, 1, night ? '#2a3a6a' : '#5a8ac0'); R(g, fx - 1, WH - (v0 + 9), 3, 5, night ? '#4a4a6a' : '#aab4c4'); R(g, fx - 3, WH - (v0 + 10), 7, 1, night ? '#8aa0d0' : '#cfe6ff'); R(g, fx, WH - (v0 + 12), 1, 3, night ? '#8aa0d0' : '#cfe6ff');
      if (night) { disc(g, u0 + 8, WH - (v0 + 40), 3, 3, '#fff2c0'); for (k = 0; k < 8; k++) R(g, u0 + 3 + k * 4, WH - (v0 + 33 + (k * 5) % 9), 1, 1, '#fff6d8'); }
      else if (dusk) disc(g, u0 + 8, WH - (v0 + 34), 4, 3, '#ffd070'); else { for (k = 0; k < 3; k++) R(g, u0 + 4 + k * 10, WH - (v0 + 38 + (k * 3) % 5), 8, 1, 'rgba(255,255,255,0.85)'); }
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = GU.door, ow = GU.dw;      // the hall door ajar: a glimpse of purple and gold (left wall)
    R(dw.g, hu, WH - 46, ow, 46, '#3e1a4a'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#6a3a7a'); R(dw.g, hu + 5, WH - 40, ow - 10, 36, '#a8283a'); R(dw.g, hu + 8, WH - 36, ow - 16, 32, '#f2c44e'); R(dw.g, hu + 10, WH - 30, 4, 4, '#fff0b0');
    R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + ow - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, ow, 2, '#4a2c1c');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(2.7, 0, 70), P(5.1, 0, 70), P(6.6, 3.2, 0), P(4.2, 3.4, 0)], 'rgba(255,226,160,0.30)'); out.shaft = S2.c;
    return out;
  }
  GW.Interior.addRoom({
    key: 'guestroom', geom: GEOM_G, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Guest Room', sub: 'For visiting dignitaries', subClosed: 'Quiet. The pillow mint keeps watch',
    paint: paintGuest, overlays: overlaysG,
    closed: function (sc, t) { return L.nightOf(t != null ? t : 0.4).night > 0.5; },
    windowLine: function (t) { var n = L.nightOf(t != null ? t : 0.4).night; return n > 0.5 ? 'The courtyard by lantern light. The fountain mutters to itself. A guard yawns and pretends he did not.' : 'The courtyard: cobbles, a fountain, and a guard on his round. The cobbles are the ones that keep tripping the jester.'; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-guestroom-', cr = L.crisp;
      var tx = cr(sc, T0 + 'sparrow', art.sparrow); for (var q = 0; q < 3; q++) if (!tx.has('s' + q)) tx.add('s' + q, 0, q * 12, 0, 12, 10);
      sc.sparrow = { img: A(sc.add.image(art.sillAt[0], art.sillAt[1], T0 + 'sparrow', 's0').setOrigin(0.5, 1).setDepth(3).setAlpha(0).setVisible(false)), st: 'away', t: 4000 + Math.random() * 4000, x: art.sillAt[0], y: art.sillAt[1], flip: false };
      sc.dyn.push(function (ax, ay) {
        var s = sc.sparrow, im = s.img; if (s.st === 'away' || !im.visible) return null;
        if (ax > im.x - 9 && ax < im.x + 9 && ay > im.y - 14 && ay < im.y + 3) return { kind: 'static', s: { x: im.x - 8, y: im.y - 20, w: 16, h: 4, kind: 'velda', stop: true, fn: function () { s.st = 'leave'; s.t = 0; sc.say(['Cheep! (Excuse me. I was here first.)', 'Tweet. (Is that a crumb? That is a crumb.)', 'Chirp! (I am a guest too, you know.)'][(Math.random() * 3) | 0], im.x, im.y - 18, 'velda'); } } };
        return null;
      });
      sc.zzT = 0;
      ambOn(sc, 'guestroom');
    },
    tick: function (sc, dt, t, time) {
      sc.curT = t; var s = sc.sparrow, day = t >= 0.27 && t < 0.7;
      if (sc.closing && sc.ambOff) sc.ambOff();
      s.t -= dt;
      if (s.st === 'away') { s.img.setVisible(false); if (s.t <= 0 && day) { s.st = 'arrive'; s.t = 700; s.flip = Math.random() < 0.5; s.img.setVisible(true).setAlpha(1); s.img.setFrame('s2'); } else if (s.t <= 0) s.t = 3000; }
      else if (s.st === 'arrive') { var k = 1 - Math.max(0, s.t) / 700; s.img.setPosition(s.x + (s.flip ? -1 : 1) * (1 - k) * 26, s.y - (1 - k) * 18 + Math.sin(k * 14) * 1.5); s.img.setFrame('s2').setFlipX(!s.flip); if (s.t <= 0) { s.st = 'sit'; s.t = 6000 + Math.random() * 6000; s.img.setPosition(s.x, s.y); s.img.setFrame('s0'); } }
      else if (s.st === 'sit') { s.img.setFrame('s' + (Math.floor(time / (320 + (s.t % 500))) % 5 === 0 ? 1 : 0)); if (s.t <= 0 || !day) { s.st = 'leave'; s.t = 600; } }
      else if (s.st === 'leave') { var k2 = 1 - Math.max(0, s.t) / 600; s.img.setFrame('s2').setPosition(s.x + (s.flip ? 1 : -1) * k2 * 30, s.y - k2 * 26); s.img.setAlpha(1 - k2); if (s.t <= 0) { s.st = 'away'; s.t = 12000 + Math.random() * 14000; s.img.setVisible(false); } }
    },
    people: []
  });

  // ================================================================== THE ROYAL WING (the corridor between the hall, the royal bedroom and the guest room)
  var ART_W = null, GEOM_W = { nx: 14, ny: 4, wh: 104 };
  var WW = { hu: 14, hw: 24, gu: 38, gw: 22, wu: 86, bu: 146, bw: 22, tu: 196, tw: 22 };      // wall-space u of each opening (hall door: left wall; the rest: right wall)
  function bb(x0, y0, x1, y1, z0, z1) {            // screen bounding rect of an iso box
    var pts = [P(x0, y0, z0), P(x1, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; });
    var mx = Math.min.apply(null, xs), my = Math.min.apply(null, ys);
    return { x: mx, y: my, w: Math.max.apply(null, xs) - mx, h: Math.max.apply(null, ys) - my };
  }
  function wdoor(Wl, u0, ow, word, rev, leaf, mid) {      // a stone frame, two plank leaves with an iron strap, a brass lock plate and a lintel board with gold lettering
    Wl.F(u0 - 3, 0, ow + 6, 56, Wl.D('#8e7e70')); Wl.F(u0 - 3, 0, 3, 56, Wl.D('#aa9c88')); Wl.F(u0 + ow, 0, 3, 56, Wl.D('#6a5a4c'));
    Wl.F(u0, 0, ow, 46, Wl.D('#2a1a14'));
    [u0, u0 + ow / 2].forEach(function (lu) { var lw = ow / 2 - 1; Wl.F(lu, 3, lw, 29, Wl.D(leaf)); Wl.F(lu, 3, lw, 1, Wl.D('#4a2c1c')); for (var pq = 3; pq < lw; pq += 4) Wl.F(lu + pq, 4, 1, 27, Wl.D(mid)); Wl.F(lu + (rev ? lw - 2 : 1), 4, 1, 27, Wl.D('#c8955f')); Wl.F(lu, 30, lw, 2, Wl.D(IRON[1])); Wl.F(lu, 10, lw, 2, Wl.D(IRON[1])); });
    Wl.F(u0 + 2, 34, ow - 4, 10, Wl.D(leaf)); Wl.F(u0 + 2, 34, ow - 4, 1, Wl.D('#c8955f'));
    Wl.F(u0 + ow / 2 - 3, 13, 6, 8, GOLDD); Wl.F(u0 + ow / 2 - 2, 14, 4, 6, GOLD); Wl.F(u0 + ow / 2 - 2, 19, 4, 1, GOLDH);
    Wl.F(u0 - 3, 46, ow + 6, 9, Wl.D(WOODD)); Wl.F(u0 - 3, 54, ow + 6, 1, GOLDD); Wl.F(u0 - 3, 46, ow + 6, 1, GOLDD);
    var wl = word.length * 4 - 1, st = u0 + Math.floor((ow - wl) / 2);
    word.split('').forEach(function (ch, n) { DFONT[ch].forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') Wl.F(rev ? st + wl - 1 - (n * 4 + xx) : st + n * 4 + xx, 52 - yy, 1, 1, GOLDH); }); });
  }
  function portraitW(kind) {         // a small framed oil portrait, 22 x 28
    var c = cvs(22, 28), q = c.g, P0 = { king: ['#3a4a7a', '#f0c49c', '#8a6a4a', '#2f3f7a'], queen: ['#6a2a4a', '#f0c8a8', '#b8582a', '#5a2a6a'], steward: ['#2f4a3a', '#e4b68e', '#a8a8b0', '#2f4a3a'], griffin: ['#2a5a4a', '#e8c060', '#a87a3a', '#8a5a2a'] }[kind];
    R(q, 0, 0, 22, 28, OUT); R(q, 1, 1, 20, 26, GOLDD); R(q, 2, 2, 18, 24, GOLD); R(q, 2, 2, 18, 1, GOLDH); R(q, 3, 3, 16, 22, P0[0]); R(q, 3, 3, 16, 1, mix(P0[0], '#ffffff', 0.2));
    if (kind === 'griffin') {
      R(q, 7, 8, 9, 12, P0[2]); R(q, 8, 7, 7, 4, P0[1]); R(q, 6, 14, 11, 8, P0[2]); R(q, 9, 10, 6, 4, P0[1]); R(q, 13, 11, 4, 3, '#f2c44e'); R(q, 14, 14, 2, 2, '#c8803a'); R(q, 9, 9, 2, 2, '#fff'); R(q, 10, 10, 1, 1, OUT);
      R(q, 5, 5, 3, 5, P0[1]); R(q, 15, 5, 3, 4, P0[1]);
    } else {
      R(q, 4, 19, 14, 6, P0[3]); R(q, 6, 19, 10, 1, GOLD); R(q, 8, 9, 7, 9, P0[1]); R(q, 7, 7, 9, 4, P0[2]); R(q, 7, 9, 1, 6, P0[2]); R(q, 15, 9, 1, 6, P0[2]);
      R(q, 9, 12, 1, 1, OUT); R(q, 13, 12, 1, 1, OUT); R(q, 10, 15, 3, 1, '#c8584a');
      if (kind === 'king') { R(q, 7, 4, 9, 3, GOLD); R(q, 7, 3, 2, 2, GOLD); R(q, 11, 3, 2, 2, GOLDH); R(q, 14, 3, 2, 2, GOLD); R(q, 8, 16, 7, 4, P0[2]); }
      if (kind === 'queen') { R(q, 8, 5, 7, 2, GOLD); R(q, 11, 3, 1, 2, GOLDH); R(q, 6, 9, 2, 12, P0[2]); R(q, 15, 9, 2, 12, P0[2]); }
      if (kind === 'steward') { R(q, 8, 12, 3, 2, '#b8c4d0'); R(q, 12, 12, 3, 2, '#b8c4d0'); R(q, 11, 13, 1, 1, '#b8c4d0'); R(q, 9, 20, 5, 4, '#d8b050'); }
    }
    return c.c;
  }
  function paintWing() {
    L.setGeom(GEOM_W);
    if (ART_W && !ART_W._freed) return ART_W;
    var G = L.G(), WH = G.WH, NXv = G.NX;
    var K = L.roomKit({
      seed: 1414, noWindow: true, door: { none: true },
      floorFn: function (ix, iy, x, y) {
        if (ix > 0.35 && ix < NXv - 0.35 && iy > 1.32 && iy < 2.68) {          // the long plum runner with a gold edge and a red diamond chain
          if (iy < 1.4 || iy > 2.6) return GOLD; if (iy < 1.48 || iy > 2.52) return '#4a1a4a';
          var dm = Math.abs((ix % 1.4) - 0.7) / 0.7 + Math.abs(iy - 2.0) / 0.46;
          if (dm < 0.55) return '#e8c060'; if (dm < 1.0) return '#a8283a';
          return (((x + y) & 7) === 0) ? '#8a3a7a' : '#6a2a5a';
        }
        var cIx = Math.floor(ix / 0.8), cIy = Math.floor(iy / 0.8), fu = ix / 0.8 - cIx, fv = iy / 0.8 - cIy, dark = (cIx + cIy) & 1, base = dark ? '#7e7c8c' : '#a8a6b4';
        if (fu < 0.05 || fv < 0.05) return '#5c5a6c';
        if (((x * 11 + y * 5) % 19) === 0) base = mix(base, '#ffffff', 0.22); if (((x * 7 + y * 3) % 23) === 0) base = mix(base, '#3a3848', 0.3);
        return base;
      },
      wallPaint: function (F, D, len, lit, r2) {
        var st = lit ? ['#d4cec2', '#c4bcae', '#b0a698', '#9c9284', '#6e6458'] : ['#bcb4a8', '#aca498', '#988e82', '#867c70', '#5a5248'], v, u;
        F(0, 0, len, WH, st[1]);
        for (v = 24; v < WH - 12; v += 8) { var off = (v / 8) % 2 ? 7 : 0; for (u = -off; u < len; u += 15) F(Math.max(0, u + 1), v + 1, 13, 6, [st[0], st[1], st[2], st[1]][(r2() * 4) | 0]); F(0, v, len, 1, st[4]); }
        F(0, 0, len, 22, D('#3a2430')); for (u = 2; u < len - 4; u += 18) { F(u, 3, 15, 16, D('#5a3a40')); F(u, 18, 15, 1, D('#7a5a58')); F(u, 3, 1, 16, D('#7a5a58')); F(u + 14, 3, 1, 16, D('#2a1820')); F(u + 4, 9, 7, 1, D('#6a4a4c')); }
        F(0, 21, len, 3, GOLDD); F(0, 23, len, 1, GOLD);
        F(0, WH - 12, len, 12, D('#3a2218')); F(0, WH - 13, len, 1, GOLDD); for (u = 6; u < len; u += 28) { F(u, WH - 20, 8, 8, D('#4a2c1c')); F(u + 1, WH - 19, 6, 1, D('#6a4a30')); }
      },
      decor: function (WR, WL, arch) {
        wdoor(WL, WW.hu, WW.hw, 'HALL', true, '#7a4a2e', '#5e3a26');
        wdoor(WR, WW.gu, WW.gw, 'GUESTS', false, '#7a5a3a', '#5a3e28');
        wdoor(WR, WW.bu, WW.bw, 'ROYAL', false, '#6a2a5a', '#4a1a42');
        WR.F(WW.bu + 8, 24, 6, 5, GOLD); WR.F(WW.bu + 9, 25, 4, 3, PLUMD); WR.F(WW.bu + 10, 26, 2, 1, GOLD);
        WR.F(WW.gu + 8, 24, 6, 5, '#e8c060'); WR.F(WW.gu + 9, 25, 4, 3, '#2a5a58');
        // the long window: a stone arch, a deep sill and a thin iron bar
        arch(WR.F, WW.wu - 2, 34, 26, 56, WR.D('#a8987c')); arch(WR.F, WW.wu, 30, 28, 52, WR.D('#2a2840'));
        WR.F(WW.wu - 4, 22, 38, 4, WR.D('#b8a88c')); WR.F(WW.wu - 4, 25, 38, 1, WR.D('#d8c8a8')); WR.F(WW.wu - 4, 22, 38, 1, WR.D('#7a6a5a'));
        // the tower stair: an open arch, dark, with pale steps climbing away
        arch(WR.F, WW.tu - 3, 28, 0, 66, WR.D('#8e7e70')); arch(WR.F, WW.tu - 1, 24, 0, 62, WR.D('#14101c'));
        for (var sI = 0; sI < 7; sI++) { WR.F(WW.tu + 1 + sI * 2, 2 + sI * 5, 22 - sI * 3, 2, WR.D(sI % 2 ? '#5a5260' : '#6e667a')); WR.F(WW.tu + 1 + sI * 2, 1 + sI * 5, 22 - sI * 3, 1, WR.D('#3a3446')); }
        WR.F(WW.tu + 12, 46, 6, 5, WR.D('#f2b050')); WR.F(WW.tu + 13, 47, 4, 3, WR.D('#fff0b0'));
        // iron torch brackets on the right wall (flames are drawn in the room layer)
        [72, 132].forEach(function (tu) { WR.F(tu - 1, 46, 3, 9, WR.D(IRON[1])); WR.F(tu - 3, 54, 7, 2, WR.D(IRON[0])); WR.F(tu - 2, 56, 5, 4, WR.D('#5e3a26')); WR.F(tu - 1, 60, 3, 4, WR.D('#ff9a30')); WR.F(tu, 61, 1, 3, WR.D('#fff0a0')); });
      }
    });
    var g = K.g, gg = K.gg, art = K.art, k;
    var add = function (s) { art.statics.push(s); return s; };
    // ---- torch glow on the walls and floor
    [72, 132].forEach(function (tu) { var tp = P(tu / 16, 0.1, 62); halo(gg, tp[0], tp[1] + 2, 34, '#ffb050', 0.42); add({ x: tp[0] - 7, y: tp[1] - 8, w: 14, h: 22, texts: ['A wall torch in an iron cage. It is lit by the night steward at dusk, and by nobody at all when the page is bored.', 'The torch crackles. The soot on the ceiling is, strictly, historical.'] }); });
    var hp0 = P(0.6, 1.65, 40); halo(gg, hp0[0], hp0[1], 30, '#ffb050', 0.22);
    // ---- portraits: the old King, the old Queen (right wall), a steward (left wall) and a griffin over the console
    var pq = [['R', 0.55, 0.03, 40, 'king', ['King Barnabus the Broad, painted before the beard was finished. The artist ran out of beard, and then out of courage.', 'King Barnabus. The label says "Reigned 31 years". The little handwritten note says "Napped through 12".']],
      ['R', 10.75, 0.03, 48, 'griffin', ['The Family Griffin, portrait by candlelight. It looks proud. It looks hungry. It looks, for some reason, at the cake.', 'A griffin in oils. Somebody has hung it just high enough to be intimidating and just low enough to dust.']],
      ['L', 2.85, 0.03, 40, 'steward', ['Steward Fenwick Crane, who ran this wing for forty years and was never once seen to hurry.', 'Steward Fenwick Crane. His ghost is said to straighten the runner on quiet nights. It is, admittedly, very straight.']]];
    pq.forEach(function (p) { var cv = portraitW(p[4]), b = wallBlit(g, p[0], p[1], p[2], p[3], cv); add({ x: b.x, y: b.y, w: b.w, h: b.h, texts: p[5] }); });
    // ---- the bench under the window
    var bz = 10; shadowOn(g, 6.45, 0.45, 18, 4);
    box(g, 5.35, 0.14, 7.55, 0.68, 0, bz, '#8a5a34', '#6e4428', '#4a2c1c'); box(g, 5.35, 0.14, 5.5, 0.68, 0, bz + 0.1, '#a07040', '#6e4428', '#4a2c1c'); box(g, 7.4, 0.14, 7.55, 0.68, 0, bz + 0.1, '#a07040', '#6e4428', '#4a2c1c');
    puff(g, 5.6, 0.2, 7.3, 0.62, bz, 4, '#7a2a5a', 0.14);
    var bk = P(6.9, 0.42, bz + 4); R(g, bk[0] - 4, bk[1] - 3, 9, 3, OUT); R(g, bk[0] - 3, bk[1] - 3, 7, 2, '#3a6a8a'); R(g, bk[0] - 3, bk[1] - 3, 7, 1, '#e8dcc0');
    var bq = bb(5.35, 0.14, 7.55, 0.68, 0, bz + 5); add({ x: bq.x, y: bq.y, w: bq.w, h: bq.h, texts: ['A window seat for waiting. The cushion has the exact dent of a courtier who has been told "just a moment" for an hour.', 'Someone left a book on the bench, spine up. It is "Fifty Quiet Ways to Wait". The bookmark is on page one.'] });
    // ---- the console table under the griffin, with candles and a vase
    var cz = 22; shadowOn(g, 11.35, 0.4, 14, 3);
    [[10.75, 0.16], [11.85, 0.16], [10.75, 0.52], [11.85, 0.52]].forEach(function (l) { box(g, l[0], l[1], l[0] + 0.1, l[1] + 0.1, 0, cz - 2, '#8a5a34', '#6e4428', '#4a2c1c', false); });
    box(g, 10.65, 0.1, 12.0, 0.62, cz - 3, cz, '#a07040', '#7a4a2e', '#4a2c1c');
    var cv1 = P(10.95, 0.34, cz); K.candle(cv1[0], cv1[1], 6, false); halo(gg, cv1[0], cv1[1] - 8, 20, '#ffb050', 0.4);
    var vz = P(11.6, 0.34, cz); R(g, vz[0] - 3, vz[1] - 8, 7, 8, OUT); R(g, vz[0] - 2, vz[1] - 7, 5, 6, '#4a8ac8'); R(g, vz[0] - 2, vz[1] - 7, 1, 6, '#8ac4f0'); R(g, vz[0] - 1, vz[1] - 12, 1, 5, '#3a8242'); R(g, vz[0] + 1, vz[1] - 13, 1, 6, '#3a8242'); R(g, vz[0] - 2, vz[1] - 14, 3, 3, '#e8c040'); R(g, vz[0] + 1, vz[1] - 15, 3, 3, '#e8604a');
    var cq = bb(10.65, 0.1, 12.0, 0.62, 0, cz + 14); add({ x: cq.x, y: cq.y, w: cq.w, h: cq.h, texts: ['A console table under the griffin. A candle, a vase of flowers that someone changes every Tuesday, and a bowl for keys that nobody has ever put keys in.', 'The vase holds yellow blossoms and a note: "Do not eat the flowers. - Management".'] });
    // ---- two standing candelabra at the front edge
    [[4.2, 3.5], [8.6, 3.5]].forEach(function (cp0, j) {
      var cd = P(cp0[0], cp0[1]); shadowOn(g, cp0[0], cp0[1], 9, 3);
      disc(g, cd[0], cd[1] - 1, 6, 3, OUT); disc(g, cd[0], cd[1] - 2, 5, 2, GOLDD); disc(g, cd[0], cd[1] - 3, 3, 1, GOLD); R(g, cd[0] - 1, cd[1] - 38, 3, 36, OUT); R(g, cd[0], cd[1] - 38, 2, 36, GOLD); R(g, cd[0], cd[1] - 36, 1, 32, GOLDH);
      R(g, cd[0] - 8, cd[1] - 40, 18, 2, GOLDD); R(g, cd[0] - 8, cd[1] - 41, 18, 1, GOLD); K.candle(cd[0] - 7, cd[1] - 43, 5, false); K.candle(cd[0] + 1, cd[1] - 43, 6, false); K.candle(cd[0] + 9, cd[1] - 43, 5, false);
      halo(gg, cd[0] + 1, cd[1] - 46, 30, '#ffb050', 0.38);
      add({ x: cd[0] - 10, y: cd[1] - 58, w: 22, h: 60, texts: ['A standing candelabra. The night page lights it, the day page blows it out, and the candle-wax budget weeps quietly in a drawer.', 'Three candles, one tall pole. The middle flame leans, listening, as if it expected gossip.'] });
    });
    // ---- the runner (a click on the plum carpet) and a brass sign at the tower stair
    var rq = bb(0.6, 1.4, 13.2, 2.6, 0, 1); add({ x: rq.x, y: rq.y, w: rq.w, h: rq.h, kind: 'parch', texts: ['A very long runner, plum with a gold edge. Eleven royal carpet-beaters retired in its service.', 'The runner has a faint, polished groove down the middle. That is where Pip practises his cartwheel run-up.'] });
    // ---- the doors: a click goes through (the tower stair is an open arch you cannot climb)
    function doorStatic(id, wall, a0, a1, fn) {
      var pa = wall === 'L' ? P(0.05, a1, 0) : P(a0, 0.05, 0), pb = wall === 'L' ? P(0.05, a0, 0) : P(a1, 0.05, 0), pt = wall === 'L' ? P(0.05, a0, 55) : P(a0, 0.05, 55);
      art.statics.unshift({ id: id, x: Math.min(pa[0], pb[0]) - 3, y: pt[1] - 3, w: Math.abs(pb[0] - pa[0]) + 6, h: Math.max(pa[1], pb[1]) - pt[1] + 3, stop: true, fn: fn });
    }
    doorStatic('hall-door', 'L', WW.hu / 16, (WW.hu + WW.hw) / 16, function (sc) { goRoom(sc, 'royal', 'The great door back to the Royal Hall.', P(0.05, 1.6, 0)[0], P(0.05, 1.6, 55)[1]); });
    doorStatic('bedroom-door', 'R', WW.bu / 16, (WW.bu + WW.bw) / 16, function (sc) { goRoom(sc, 'bedroom', 'The royal bedroom. A card on the knob says "Do not disturb. This means you, Pip."', P(10, 0.05, 0)[0], P(10, 0.05, 55)[1]); });
    doorStatic('guest-door', 'R', WW.gu / 16, (WW.gu + WW.gw) / 16, function (sc) { goRoom(sc, 'guestroom', 'The guest room. A welcome mat says "Welcome". The mat is very sincere.', P(3.1, 0.05, 0)[0], P(3.1, 0.05, 55)[1]); });
    var tq = bb(WW.tu / 16 - 0.05, 0, (WW.tu + 24) / 16, 0.1, 0, 60);
    art.statics.unshift({ id: 'tower-stair', x: tq.x, y: tq.y, w: tq.w, h: tq.h, stop: true, fn: function (sc) {      // v15: the stair climbs to the Royal Tower Lookout when that room is registered
      goRoom(sc, (GW.Interior.rooms && GW.Interior.rooms().indexOf('tower-study') >= 0) ? 'tower-study' : 'royal-tower', ['The tower stair. A brass plate: "Court lodgings, up. Jesters, down. Strictly."', 'A narrow stair going up to the court lodgings. Somebody has left a single slipper on the fourth step, in protest.'][(Math.random() * 2) | 0], tq.x + tq.w / 2, tq.y); } });
    var wq = bb(WW.wu / 16 - 0.1, 0, (WW.wu + 34) / 16, 0.1, 20, 84);
    art.statics.unshift({ id: 'window', x: wq.x, y: wq.y, w: wq.w, h: wq.h, stop: true, fn: function (sc) { sc.say(sc.def.windowLine(sc.curT || 0.4), wq.x + wq.w / 2, wq.y, 'parch'); } });
    // ---- the night guard's lantern and its halo (textures; the scene tick moves them)
    var lc = cvs(9, 13), lq = lc.g; R(lq, 3, 0, 3, 1, IRON[1]); R(lq, 2, 1, 5, 1, IRON[1]); R(lq, 1, 2, 7, 9, OUT); R(lq, 2, 3, 5, 7, '#ffd070'); R(lq, 3, 5, 3, 4, '#fff6c0'); R(lq, 4, 3, 1, 7, IRON[1]); R(lq, 1, 10, 7, 2, GOLDD); R(lq, 2, 12, 5, 1, OUT);
    art.lantern = lc.c;
    var hc = cvs(56, 56), hq = hc.g, hx, hy; for (hy = 0; hy < 56; hy++) for (hx = 0; hx < 56; hx++) { var hd = Math.hypot(hx - 27.5, hy - 27.5) / 28; if (hd < 1) { hq.fillStyle = 'rgba(255,190,90,' + (Math.pow(1 - hd, 2) * 0.55).toFixed(3) + ')'; hq.fillRect(hx, hy, 1, 1); } }
    art.lanthalo = hc.c;
    L.finishKit(K);
    ART_W = art;
    return art;
  }
  function overlaysW() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = 15, u0 = WW.wu + 2, v0 = 28, k, v;
      for (k = 0; k < 30; k++) { var dx = k + 0.5 - r, topv = v0 + 52 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
        for (v = v0; v < topv; v++) {
          var f = (v - v0) / 52, sky = kind === 'day' ? mix('#8cc4f0', '#fff0c8', 1 - f) : kind === 'dusk' ? mix('#6a4a9a', '#f0a070', 1 - f) : mix('#1a1a40', '#2a2a60', 1 - f);
          var lead = k === 14 || k === 15 || v === v0 + 22; R(g, u0 + k, WH - v, 1, 1, lead ? (kind === 'night' ? '#2a2038' : '#6a5a50') : sky);
        } }
      // the view: the moat, a far shore of rooftops and, at night, a few lit windows and a moon
      for (k = 0; k < 30; k++) for (v = v0; v < v0 + 12; v++) {
        if (k === 14 || k === 15 || v === v0 + 22) continue;
        var roof = v < v0 + 6 + (((k >> 2) * 5) % 6), wl = v < v0 + 3;
        if (wl) R(g, u0 + k, WH - v, 1, 1, kind === 'night' ? '#223a60' : kind === 'dusk' ? '#c87a7a' : '#5aa0c8');
        else if (roof) R(g, u0 + k, WH - v, 1, 1, kind === 'night' ? '#1a2030' : kind === 'dusk' ? '#5a4a6a' : ((k >> 2) & 1 ? '#a8584a' : '#8a4a4a'));
      }
      if (kind === 'night') { for (k = 0; k < 5; k++) R(g, u0 + 3 + k * 6, WH - (v0 + 6 + (k * 3) % 4), 1, 2, '#ffd070'); for (k = 0; k < 9; k++) R(g, u0 + 2 + k * 3, WH - (v0 + 30 + (k * 5) % 16), 1, 1, '#fff6d8'); disc(g, u0 + 22, WH - (v0 + 40), 3, 3, '#fff2c0'); }
      else if (kind === 'dusk') disc(g, u0 + 22, WH - (v0 + 14), 4, 3, '#ffd070');
      else for (k = 0; k < 3; k++) R(g, u0 + 4 + k * 8, WH - (v0 + 34 + (k * 3) % 5), 7, 1, 'rgba(255,255,255,0.8)');
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    function rdoor(hu, ow, cols) {         // a right-wall door ajar: a glimpse of the room beyond
      var Dc = mk(G.RW, G.RH), dw = mk(NX * 16, WH);
      R(dw.g, hu, WH - 46, ow, 46, cols[0]); R(dw.g, hu + 2, WH - 44, ow - 4, 42, cols[1]); R(dw.g, hu + 4, WH - 40, ow - 8, 36, cols[2]); R(dw.g, hu + 7, WH - 36, ow - 14, 32, cols[3]); R(dw.g, hu + 9, WH - 30, 4, 4, '#fff0b0');
      R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + ow - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, ow, 2, '#4a2c1c');
      shearInto(Dc, dw.c, false); return Dc.c;
    }
    out.bdoor = rdoor(WW.bu, WW.bw, ['#3e1a4a', '#6a3a7a', '#a8283a', '#f2c44e']); out.gdoor = rdoor(WW.gu, WW.gw, ['#1e3a3a', '#3a6a68', '#4a8a86', '#f2d080']);
    var D = mk(G.RW, G.RH), dw2 = mk(NY * 16, WH), hu2 = WW.hu, ow2 = WW.hw;      // the great door to the hall ajar (left wall): red and gold
    R(dw2.g, hu2, WH - 46, ow2, 46, '#3e1a4a'); R(dw2.g, hu2 + 2, WH - 44, ow2 - 4, 42, '#6a3a7a'); R(dw2.g, hu2 + 5, WH - 40, ow2 - 10, 36, '#a8283a'); R(dw2.g, hu2 + 8, WH - 36, ow2 - 16, 32, '#f2c44e'); R(dw2.g, hu2 + 10, WH - 30, 4, 4, '#fff0b0');
    R(dw2.g, hu2, WH - 40, 3, 36, '#8a5a34'); R(dw2.g, hu2 + ow2 - 3, WH - 40, 3, 36, '#8a5a34'); R(dw2.g, hu2, WH - 44, ow2, 2, '#4a2c1c');
    shearInto(D, dw2.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(5.5, 0, 78), P(7.4, 0, 78), P(9.6, 3.3, 0), P(7.6, 3.5, 0)], 'rgba(255,226,160,0.28)'); out.shaft = S2.c;
    return out;
  }
  // ---- people of the wing: the court passing through to bed, pages by day, and a night guard with a lantern
  var DONE = {};
  var WGUARD = L.prep({ key: 'guard5', skin: 0xc89a70, hair: 0x3a2a20, dress: 0x2a3a6a, shawl: 0x5a6a9a, apron: null, shoe: 0x2a2a3a, helmet: true, plume: 0xf08a3a, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var PAGEL = L.prep({ key: 'page-odo', skin: 0xe8b890, hair: 0xc87a3a, dress: 0x3a7a6a, shawl: 0xf4ece0, apron: null, shoe: 0x4a3020, short: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var WRENL = L.prep({ key: 'wren-tolliver', skin: 0xd8a47c, hair: 0x4a2a20, dress: 0x8a5a8a, shawl: 0xe8dcc0, apron: 0xe8e0d0, shoe: 0x4a3020, cap: 0xe8e0d0, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var PIPW = L.prep({ key: 'pip', skin: 0xf6d2b0, hair: 0x2a2030, dress: 0xc83a5a, shawl: 0xf2c44e, apron: null, shoe: 0x4f86e0, hat: 0xf2c44e, hat2: 0xc83a5a, jester: true, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var HESPERW = L.prep({ key: 'hesper', skin: 0xe8c4a0, hair: 0xd8d8e0, dress: 0x8a3a5a, hem: 0xe8dcc0, shawl: 0xe8dcc0, apron: null, shoe: 0x3a2a30, hennin: true, hat: 0xd8c8a0, hat2: 0xf4ece0, glasses: true, pin: 0x8a3a5a, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var WS = { door: { x: 0.55, y: 1.65, face: 'left' }, entry: { x: 1.7, y: 1.95 }, c1: { x: 3.1, y: 2.0 }, c2: { x: 6.4, y: 2.1 }, c3: { x: 9.8, y: 2.0 }, c4: { x: 12.7, y: 2.0 }, gd: { x: 3.1, y: 0.98, face: 'up' }, bd: { x: 9.8, y: 0.98, face: 'up' }, tw: { x: 12.8, y: 0.98, face: 'up' } };
  var WE = { door: ['entry'], entry: ['door', 'c1'], c1: ['entry', 'c2', 'gd'], c2: ['c1', 'c3'], c3: ['c2', 'c4', 'bd'], c4: ['c3', 'tw'], gd: ['c1'], bd: ['c3'], tw: ['c4'] };
  var CHAIN = { gd: ['door', 'entry', 'c1', 'gd'], bd: ['door', 'entry', 'c1', 'c2', 'c3', 'bd'], tw: ['door', 'entry', 'c1', 'c2', 'c3', 'c4', 'tw'] };
  function wspots(waitT, extra) {
    var o = {}, k; for (k in WS) { o[k] = { x: WS[k].x, y: WS[k].y, face: WS[k].face }; if (waitT && /^(entry|c\d)$/.test(k)) o[k].wait = waitT; }
    for (k in extra) o[k] = extra[k]; return o;
  }
  function wedges() { var o = {}, k; for (k in WE) o[k] = WE[k].slice(); return o; }
  function winOf(wins, t) { for (var i = 0; i < wins.length; i++) if (t >= wins[i][0] && t < wins[i][1]) return i; return -1; }
  function passer(o) {         // walks in by the great door, crosses the wing and goes through one door (or up the stair); once through, gone until the next window
    var chain = CHAIN[o.dest], dwell = { wait: [1000, 1300] };
    var ps = wspots([40, 90], null); ps[o.dest].wait = dwell.wait;
    return {
      name: o.name, role: o.role, look: o.look, leaveAct: o.leaveAct, awayAct: o.awayAct, dest: o.dest, wins: o.wins,
      present: function (t) { var i = winOf(o.wins, t); if (i < 0) return false; var d = DONE[o.name]; return !(d && d.w === i && t >= d.t - 0.0005); },
      start: function (t) { var i = winOf(o.wins, t), f = i < 0 ? 0 : (t - o.wins[i][0]) / (o.wins[i][1] - o.wins[i][0]), pool = chain.slice(1, chain.length - 1); return pool[Math.min(pool.length - 1, Math.floor(f * 2 * pool.length))] || 'entry'; },
      next: function (at) { var i = chain.indexOf(at); return i < 0 ? o.dest : chain[Math.min(chain.length - 1, i + 1)]; },
      spots: ps, edges: wedges(), lines: o.lines
    };
  }
  function nightGuard() {
    var walkable = ['entry', 'c1', 'c2', 'c3', 'c4', 'm1'];  // (the framework skips the ones that would hide a door)
    // v17: the corridor is one long strip in front of the doors, so the watch also stops at m1, a clear patch of wall between the guest and bedroom doors
    var GWE = wedges(); GWE.c1 = GWE.c1.concat(['m1']); GWE.c3 = GWE.c3.concat(['m1']); GWE.m1 = ['c1', 'c2', 'c3'];
    var gsp = wspots([7000, 13000], { m1: { x: 8.1, y: 2.05, face: 'down', wait: [7000, 13000] } });
    return {
      name: 'Night Guard Ferrin Dusk', role: 'Night Guard', look: WGUARD, lamp: true, leaveAct: 'Handing the lantern to the dawn watch', awayAct: 'Off watch, asleep in the barracks',
      present: function (t) { return t >= 0.8 || t < 0.24; },
      start: function () { return 'c2'; },
      next: function (at) { var opts = (GWE[at] || []).filter(function (n) { return walkable.indexOf(n) >= 0; }); return opts.length ? opts[(Math.random() * opts.length) | 0] : 'c2'; },
      spots: gsp, edges: GWE,
      lines: {
        entry: ['Evening. Mind the runner. It has opinions about boots.'], c1: ['All quiet at the guest door. The mint is on duty too.'], c2: ['Lantern lit, doors shut. Nothing gets past me. Except the cat.', 'The window is secure. The moon is not. The moon does what it likes.'], c3: ['Their Majesties are abed. I am not allowed to say whether the King snores. He snores.'], c4: ['The tower stair is clear. Somebody left a slipper on it again.'],
        click: ['Halt! ...Oh, it is only you. Carry on. Quietly.', 'Night watch, Royal Wing. I count the doors. There are three. I count them again if it is dull.', 'Shh. Their Majesties are asleep. The cat is also asleep, which is more dangerous.'],
        arrive: ['Night watch. Lantern lit.'], leave: ['Dawn watch is on. I am for a very long nap.']
      }
    };
  }
  var WALL_DAY = [[0.30, 0.38], [0.50, 0.58], [0.66, 0.74]];
  GW.Interior.addRoom({
    key: 'royalhall', geom: GEOM_W, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Royal Wing', sub: 'Doors to the royal bedroom and the guest room', subClosed: 'Lanterns lit. The doors are shut for the night',
    paint: paintWing, overlays: overlaysW,
    closed: function (sc, t) { return L.nightOf(t != null ? t : 0.4).night > 0.5; },
    windowLine: function (t) { var n = L.nightOf(t != null ? t : 0.4).night; return n > 0.5 ? 'Moonlight on the moat and a few lit windows across the water. Somewhere a baker is already up, and a cat is already guilty.' : 'The moat, the far rooftops and a lazy boat. The window seat below has been waiting for somebody for years.'; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-wing-', cr = L.crisp, ov = sc.def._ov;
      cr(sc, T0 + 'bdoor', ov.bdoor); cr(sc, T0 + 'gdoor', ov.gdoor); cr(sc, T0 + 'lantern', art.lantern); cr(sc, T0 + 'lanthalo', art.lanthalo);
      sc.bdoorO = A(sc.add.image(0, 0, T0 + 'bdoor').setOrigin(0, 0).setDepth(2.5).setAlpha(0)); sc.gdoorO = A(sc.add.image(0, 0, T0 + 'gdoor').setOrigin(0, 0).setDepth(2.5).setAlpha(0)); sc.dT = { b: 0, g: 0 };
      sc.lamp = A(sc.add.image(0, 0, T0 + 'lantern').setOrigin(0.5, 0).setDepth(100.3).setAlpha(0).setVisible(false));
      sc.lhalo = A(sc.add.image(0, 0, T0 + 'lanthalo').setOrigin(0.5, 0.5).setDepth(5150).setAlpha(0).setVisible(false).setBlendMode(Phaser.BlendModes ? Phaser.BlendModes.ADD : 1));
      ambOn(sc, 'bedroom');
    },
    after: function (sc) { sc.people.forEach(function (v) { if (v.away) v.act = v.pd.awayAct; }); },
    tick: function (sc, dt, t, time) {
      sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff();
      var nightK = L.nightOf(t).k;
      sc.dT.b -= dt; sc.dT.g -= dt; sc.bdoorO.setAlpha(sc.dT.b > 0 ? 1 : 0); sc.gdoorO.setAlpha(sc.dT.g > 0 ? 1 : 0);
      var lampOn = false;
      sc.people.forEach(function (v) {
        var pd = v.pd;
        if (pd.dest && !v.away && !v.leaving && !v.path.length && v.at === pd.dest && v.alpha > 0.5) {
          v.dw = (v.dw || 0) + dt;
          if (v.dw > 200 && !v.opened) { v.opened = true; if (pd.dest === 'bd') sc.dT.b = 2300; else if (pd.dest === 'gd') sc.dT.g = 2300; if (pd.dest !== 'tw') L.sfx('door'); }
          if (v.dw > 1200) { DONE[pd.name] = { w: winOf(pd.wins, t), t: t }; v.leaving = true; v.fading = true; v.dw = 0; v.opened = false; }
        } else if (v.away) { v.dw = 0; v.opened = false; }
        if (pd.lamp) { lampOn = true; var a = v.alpha; sc.lamp.setPosition(v.sp.x - 9, v.sp.y - 17).setDepth(v.sp.depth + 0.3).setAlpha(a).setVisible(a > 0.02); sc.lhalo.setPosition(v.sp.x - 9, v.sp.y - 12).setAlpha(a * (0.4 + 0.6 * nightK)).setVisible(a > 0.02); }
      });
      if (!lampOn) { sc.lamp.setVisible(false); sc.lhalo.setVisible(false); }
    },
    people: [
      passer({ name: 'Countess Hesper Quill', role: 'Dowager Countess', look: HESPERW, dest: 'tw', wins: [[0.80, 0.915]], leaveAct: 'Climbing the tower stair', awayAct: 'Asleep in her tower rooms',
        lines: { c2: ['Slowly. Slowly. The stair has not improved since my wedding.'], c4: ['Nobody tells the jester I came this way.'], tw: ['Good night. Wake me for breakfast, or a revolution, whichever is first.'], click: ['Hesper Quill, dear. Do not stand in the draught. Nobody ever left a draught alone.'], arrive: ['Fresh air. Oh, it is only the corridor.'], leave: [] } }),
      passer({ name: 'Pip Motley', role: 'Court Jester', look: PIPW, dest: 'tw', wins: [[0.88, 0.995]], leaveAct: 'Cartwheeling to the tower stair', awayAct: 'Asleep in a hammock in the gallery',
        lines: { c1: ['*tiptoe tiptoe jingle* ...shh, bells!'], c2: ['If I roll the whole way, bed comes sooner.'], c3: ['Is that the Queen\'s door? I was not looking at it. I was looking beyond it.'], tw: ['Goodnight, corridor! I will be here all week! Tomorrow, I mean.'], click: ['Pip Motley, off duty, on tiptoe. The bells are very bad at that.', 'Shh! I am invisible. Is it working?'], arrive: ['Bedtime! The jokes need rest.'], leave: [] } }),
      passer({ name: 'Queen Maelis of Griffinwood', role: 'Queen of Griffinwood', look: MAELIS, dest: 'bd', wins: [[0.90, 0.985]], leaveAct: 'Slipping through to the royal bedroom', awayAct: 'Elsewhere in the castle',
        lines: { c1: ['Mm. What a long day. What a very long carpet.'], c2: ['Barnaby, please bank the fires. And hide the cake from the King.'], c3: ['Almost there. The bed is calling. It has a very nice voice.'], bd: ['Goodnight, everyone. Do not wake the cat.'], click: ['Hush, dear. Their Majesties are... oh, it is only you. Goodnight.', 'The Queen of Griffinwood, in slippers. Do not tell the court.'], arrive: ['Bed. At last.'], leave: [] } }),
      passer({ name: 'King Tobiah of Griffinwood', role: 'King of Griffinwood', look: KING, dest: 'bd', wins: [[0.905, 0.99]], leaveAct: 'Yawning toward the royal bedroom', awayAct: 'Elsewhere in the castle',
        lines: { c1: ['A whole day of nodding. My neck has a union.'], c2: ['Is that cake I smell? No. It is the corridor. The corridor smells like cake. I shall not look into it.'], c3: ['Bed. Bed. Bed. I say it three times so it hears me.'], bd: ['Goodnight, Griffinwood. If anyone needs me, tell them I am a very deep sleeper.'], click: ['Shh! The cat is asleep. If she wakes, she will want a biscuit. So will I.', 'Tobiah of Griffinwood, in his slippers. Do not tell the court. Or the cat.'], arrive: ['Corridor! Home stretch!'], leave: [] } }),
      nightGuard(),
      passer({ name: 'Page Odo Fennick', role: 'Royal Page', look: PAGEL, dest: 'gd', wins: WALL_DAY, leaveAct: 'Carrying fresh towels to the guest room', awayAct: 'Running errands for the Steward',
        lines: { c1: ['Towels, towels, towels. Nobody ever thanks the towels.'], gd: ['Fresh towels! Fresh mint! ...Do not touch the mint.'], click: ['Odo Fennick, page. Excuse me, I am on a very important towel.', 'Do not tell the Steward I walked. He says pages should trot. It is a very long corridor for trotting.'], arrive: ['Towels! Make way for towels!'], leave: [] } }),
      passer({ name: 'Seamstress Agatha Tolliver', role: 'Royal Seamstress', look: WRENL, dest: 'tw', wins: [[0.40, 0.52], [0.58, 0.70]], leaveAct: 'Climbing to the sewing loft', awayAct: 'Mending in the sewing loft',
        lines: { c2: ['Three more cuffs and a hem. The King eats with his sleeves, I swear it.'], tw: ['Up to the sewing loft, then. Mind your pins.'], click: ['Agatha Tolliver. If you see the King, tell him the buttons are not edible.', 'A needle, a thimble, and a very long list. Good day to you.'], arrive: ['Mending, mending, always mending.'], leave: [] } })
    ]
  });
  GW.Interior.EGGS.push(
    { id: 'royal-pillow-fort', room: 'bedroom', label: 'A pillow fort built on the royal bed by someone royal: a blanket roof, a lantern inside, a flag, a sign. Password: "cake".' },
    { id: 'guest-welcome-mint', room: 'guestroom', label: 'The pillow mint in the guest room wears a tiny crown. Its card says "Royal guests only."' }
  );
})();
