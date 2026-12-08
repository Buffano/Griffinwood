/* Griffinwood Village - js/interior-hall.js (v6)
 * The Wizard Hall of Griffinwood Academy, behind the left-wing castle door (wall gx=0, door at gy 14).
 * Registers with GW.Interior.addRoom(); load after js/interior.js. All art, crests and characters are original.
 * Headmistress Orla Fenwick keeps a daily routine; students eat at breakfast, lunch and supper; Ser Bram and
 * Juniper appear while GW.Activities.inHall() lists them (fallback: fixed times). Eggs: 'talking-hat', 'winged-golden-ball'.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 12, ny: 7, wh: 112 }, SKY = 26;          // the top SKY rows of both walls are the enchanted ceiling
  function meal(t) { return (t >= 0.25 && t < 0.32) || (t >= 0.48 && t < 0.55) || (t >= 0.72 && t < 0.80); }
  function mealName(t) { return t < 0.4 ? 'Eating breakfast' : t < 0.6 ? 'Eating lunch' : 'Eating supper'; }
  var HOUSES = [
    { name: 'Ember Hart', c: '#b8343c', d: '#7c2030', t: GOLD, motto: 'Ember Hart: "Warm hearts, bright antlers." Their crest is a stag with flame-tipped antlers.' },
    { name: 'Tidewing', c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0', motto: 'Tidewing: "Ride the swell." A gull-wing over three waves.' },
    { name: 'Thornfox', c: '#3f7a3a', d: '#28502a', t: '#d8964a', motto: 'Thornfox: "Clever paws, sharp wits." A fox curled inside a bramble ring.' },
    { name: 'Starmoth', c: '#6a4aa8', d: '#45307a', t: '#e8e0ff', motto: 'Starmoth: "We find our way by night." A moth carrying a four-point star.' }
  ];
  var FONT = { L: ['100', '100', '100', '100', '111'], I: ['111', '010', '010', '010', '111'], B: ['110', '101', '110', '101', '110'], R: ['110', '101', '110', '101', '101'], A: ['010', '101', '111', '101', '101'], Y: ['101', '101', '010', '010', '010'] };

  // people
  var ORLA = L.prep({ key: 'orla', skin: 0xf0c8a8, hair: 0xd8d8e4, dress: 0x2c3570, shawl: 0xb8c0d8, apron: null, shoe: 0x2a2030, hat: 0x2a2f60, band: 0xd8c070, tallHat: true, glasses: false, pin: 0xd8c070, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var STUDENTS = [
    ['Pip Marrow', 1, 0xf6d2b0, 0x3a2a24, false], ['Ada Quill', 3, 0x8f5e3c, 0x2a2030, true], ['Rowan Ash', 0, 0xf2ceac, 0xc25a2c, false], ['Tibbs Underhay', 2, 0xe4b68e, 0xf2c452, false],
    ['Mira Fenn', 1, 0xb97c52, 0x2a2030, true], ['Cobb Harrow', 0, 0xf9d8b6, 0x7a3e22, false], ['Lark Wynn', 3, 0xf4d2b2, 0x5cc8b4, false], ['Bea Thistle', 2, 0xdba474, 0xd8d8e4, true]
  ].map(function (s, i) {
    var h = HOUSES[s[1]];
    return { name: s[0], house: h.name, look: L.prep({ key: 'stu' + i, skin: s[2], hair: s[3], dress: parseInt(h.c.slice(1), 16), shawl: parseInt(h.t.slice(1), 16), apron: null, shoe: 0x3a2a30, hat: parseInt(h.d.slice(1), 16), kerchief: s[4], short: !s[4], glasses: i === 1, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 }) };
  });
  var SEATS = [[4.3, 2.68], [6.1, 2.68], [7.9, 2.68], [9.7, 2.68], [4.9, 4.78], [6.7, 4.78], [8.5, 4.78], [10.3, 4.78]];
  var STUDENT_LINES = ['Pass the jam, please!', 'Did you do the levitation homework?', 'My quill bit me again.', 'Headmistress is watching. Look busy.', 'Pudding first. It is a valid strategy.', 'I swear the ceiling winked at me.', 'Shh, the portraits are listening.', 'Second helping of potatoes, yes please.'];

  // helpers
  function layer() { var G = L.G(), l = mk(G.RW, G.RH); return l; }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function shadowOn(g, cx, cy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  // blit a small canvas flat onto a wall (sheared like the wall). wall 'R': along ix at iy=out; 'L': along iy at ix=out
  function wallBlit(g, wall, a0, out, z0, cv) {
    var w = cv.width, h = cv.height, p0 = wall === 'R' ? P(a0, out, z0) : P(out, a0, z0), k;
    for (k = 0; k < w; k++) {
      if (wall === 'R') g.drawImage(cv, k, 0, 1, h, p0[0] + k, p0[1] + Math.floor(k / 2) - h, 1, h);
      else g.drawImage(cv, k, 0, 1, h, p0[0] - (w - 1) + k, p0[1] + Math.floor((w - 1 - k) / 2) - h, 1, h);
    }
    return function (cx, cy) { return wall === 'R' ? [p0[0] + cx, p0[1] + Math.floor(cx / 2) - h + cy] : [p0[0] - (w - 1) + cx, p0[1] + Math.floor((w - 1 - cx) / 2) - h + cy]; };
  }
  function crest(g, x, y, i) {        // 8x8 original crests
    var h = HOUSES[i], t = h.t;
    if (i === 0) { R(g, x + 2, y + 3, 4, 4, t); R(g, x + 3, y + 7, 2, 1, t); R(g, x, y, 1, 3, '#ff9a40'); R(g, x + 1, y + 2, 1, 1, t); R(g, x + 7, y, 1, 3, '#ff9a40'); R(g, x + 6, y + 2, 1, 1, t); R(g, x + 3, y + 4, 1, 1, h.d); R(g, x + 5, y + 4, 1, 1, h.d); }
    if (i === 1) { R(g, x, y + 6, 8, 1, t); R(g, x + 1, y + 5, 2, 1, t); R(g, x + 5, y + 5, 2, 1, t); R(g, x + 1, y + 1, 6, 1, '#ffffff'); R(g, x, y + 2, 3, 1, '#ffffff'); R(g, x + 5, y + 2, 3, 1, '#ffffff'); R(g, x + 3, y + 2, 2, 2, t); }
    if (i === 2) { R(g, x + 1, y, 6, 1, '#6a8a40'); R(g, x, y + 1, 1, 6, '#6a8a40'); R(g, x + 7, y + 1, 1, 6, '#6a8a40'); R(g, x + 1, y + 7, 6, 1, '#6a8a40'); R(g, x + 2, y + 3, 4, 3, t); R(g, x + 2, y + 2, 1, 1, t); R(g, x + 5, y + 2, 1, 1, t); R(g, x + 3, y + 4, 1, 1, OUT); R(g, x + 4, y + 6, 2, 1, '#ffffff'); }
    if (i === 3) { R(g, x + 1, y + 2, 2, 3, t); R(g, x + 5, y + 2, 2, 3, t); R(g, x + 3, y + 2, 2, 5, '#c8c0e0'); R(g, x + 3, y, 2, 1, '#fff6cf'); R(g, x + 4, y - 1, 0, 0, t); R(g, x + 2, y + 1, 1, 1, '#fff6cf'); R(g, x + 5, y + 1, 1, 1, '#fff6cf'); }
  }
  function bannerCanvas(i) { var h = HOUSES[i], c = document.createElement('canvas'); c.width = 12; c.height = 30; var g = c.getContext('2d'); R(g, 0, 0, 12, 2, GOLDD); R(g, 1, 2, 10, 24, h.c); R(g, 1, 2, 1, 24, mix(h.c, '#ffffff', 0.2)); R(g, 10, 2, 1, 24, h.d); R(g, 1, 26, 4, 2, h.c); R(g, 7, 26, 4, 2, h.c); R(g, 2, 28, 2, 1, h.c); R(g, 8, 28, 2, 1, h.c); R(g, 1, 4, 10, 1, h.t); R(g, 1, 23, 10, 1, h.t); crest(g, 2, 11, i); return c; }
  function portraitCanvas(kind) {
    var c = document.createElement('canvas'); c.width = 18; c.height = 22; var g = c.getContext('2d'), sk = ['#f0c8a8', '#c8946a', '#f6d2b0'][kind], bgc = ['#3a4a6a', '#5a3a4a', '#3a5a4a'][kind];
    R(g, 0, 0, 18, 22, GOLDD); R(g, 1, 1, 16, 20, GOLD); R(g, 2, 2, 14, 18, bgc); R(g, 2, 2, 14, 1, mix(bgc, '#ffffff', 0.15));
    R(g, 4, 15, 10, 5, ['#6a2a3a', '#2f6fa8', '#3f7a3a'][kind]); R(g, 6, 6, 6, 8, sk); R(g, 7, 13, 4, 2, sk);
    if (kind === 0) { R(g, 5, 4, 8, 3, '#e8e8f0'); R(g, 6, 12, 6, 5, '#e8e8f0'); R(g, 5, 6, 1, 4, '#e8e8f0'); R(g, 12, 6, 1, 4, '#e8e8f0'); }
    if (kind === 1) { R(g, 5, 3, 8, 4, '#2a2030'); R(g, 4, 6, 2, 8, '#2a2030'); R(g, 12, 6, 2, 8, '#2a2030'); R(g, 6, 3, 6, 1, GOLD); }
    if (kind === 2) { R(g, 5, 4, 8, 3, '#b0b8c8'); R(g, 6, 3, 6, 1, '#d0d8e8'); R(g, 7, 11, 4, 1, '#7a3e22'); }
    R(g, 7, 8, 2, 1, '#fbf6ea'); R(g, 10, 8, 2, 1, '#fbf6ea'); R(g, 8, 11, 2, 1, '#a85a5a');
    return c;
  }

  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY;
    var K = L.roomKit({
      seed: 1313, noWindow: true, door: { none: true },
      floorFn: function (ix, iy, x, y) {      // big flagstones with a purple runner down the aisle
        if (iy > 3.92 && iy < 4.58 && ix > 2.0) return (iy < 3.98 || iy > 4.52) ? GOLDD : (((x + y) & 7) === 0 ? '#5a3a90' : '#4c2a88');
        var r = Math.floor(iy / 0.7), off = (r % 2) * 0.5, cIx = Math.floor((ix + off) / 1.0), fu = (ix + off) - cIx, fv = iy / 0.7 - r;
        var base = ['#cfc6b4', '#c2b8a6', '#d8cfbe', '#bcb2a2'][(cIx * 7 + r * 3) & 3];
        if (fu < 0.03 || fv < 0.06) return '#8e8474';
        if (((x * 13 + y * 7) % 17) === 0) base = mix(base, '#7a7066', 0.3);
        if (fu < 0.08 || fv < 0.14) base = mix(base, '#f0e8da', 0.3);
        return base;
      },
      wallPaint: function (F, D, len, lit, r2) {
        var st = lit ? ['#f7e9c6', '#ecd9b0', '#dcc296', '#cdb088', '#a98a6c'] : ['#e2cdab', '#d2bb98', '#bba383', '#a8916f', '#806258'], i, v;
        F(0, 22, len, WH - 22 - SKY, st[1]);
        for (v = 22; v < WH - SKY - 6; v += 8) { var off = (v / 8) % 2 ? 6 : 0; for (var u = -off; u < len; u += 14) { var c = [st[0], st[1], st[2], st[1]][(r2() * 4) | 0]; F(Math.max(0, u + 1), v + 1, 12, 6, c); F(Math.max(0, u + 1), v + 6, 12, 1, st[3]); } F(0, v, len, 1, st[4]); }
        for (i = 0; i < len / 3; i++) F(r2() * len | 0, 24 + (r2() * (WH - SKY - 32) | 0), 2, 1, st[3]);
        F(0, 0, len, 22, D('#4a2c1c'));
        for (var px0 = 2; px0 < len - 4; px0 += 18) { F(px0, 3, 15, 15, D('#6e4630')); F(px0, 17, 15, 1, D('#8a5a3a')); F(px0 + 14, 3, 1, 15, D('#3a2218')); }
        F(0, 20, len, 2, GOLDD); F(0, 21, len, 1, GOLD);
        // cornice under the enchanted ceiling
        F(0, WH - SKY - 6, len, 6, st[2]); F(0, WH - SKY - 1, len, 1, st[0]); F(0, WH - SKY - 6, len, 1, st[4]); for (i = 2; i < len; i += 5) F(i, WH - SKY - 5, 2, 3, st[3]);
        F(0, WH - SKY, len, SKY, '#2a2560');
      },
      decor: function (WR, WL, arch) {
        // three tall lancet windows on the right wall (stone frames; glass is in the overlays)
        [32, 101, 155].forEach(function (u0) { for (var k = 0; k < 23; k++) { var dx = Math.abs(k - 11) / 11, top = 84 - Math.round(dx * dx * 14); WR.F(u0 - 2 + k, 28, 1, top - 28, '#a98a6c'); } });
        // library archway (left wall, u 10..42) and the entrance doors (u 90..112)
        arch(WL.F, 10, 32, 0, 64, WL.D('#8e8474')); arch(WL.F, 13, 26, 0, 58, WL.D('#3a2a2a'));
        for (var k = 14; k < 38; k++) WL.F(k, 0, 1, 52 - Math.round(Math.pow(Math.abs(k - 26) / 12, 2) * 8), WL.D(k % 4 === 0 ? '#4a2c1c' : '#6e4630'));
        WL.F(25, 0, 2, 50, WL.D('#3a2218')); WL.F(14, 14, 24, 2, IRON[1]); WL.F(14, 34, 24, 2, IRON[1]); WL.F(22, 24, 2, 3, GOLDD); WL.F(28, 24, 2, 3, GOLDD);
        arch(WL.F, 88, 26, 0, 62, WL.D('#8e8474')); arch(WL.F, 90, 22, 0, 58, WL.D('#7a4a2e'));
        for (k = 92; k < 110; k += 3) WL.F(k, 0, 1, 50, WL.D('#5a3420')); WL.F(100, 0, 2, 56, WL.D('#3a2218'));
        WL.F(90, 14, 22, 2, IRON[1]); WL.F(90, 38, 22, 2, IRON[1]); WL.F(97, 26, 2, 3, GOLD); WL.F(103, 26, 2, 3, GOLD);
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, W = K.W, i, k, x, y;
    var add = function (s) { art.statics.push(s); return s; };
    art.portraits = []; art.candles = [];
    // library plaque (the archway opens the Library & Observatory)
    var pl = document.createElement('canvas'); pl.width = 32; pl.height = 9; var pg = pl.getContext('2d'); R(pg, 0, 0, 32, 9, GOLDD); R(pg, 1, 1, 30, 7, '#3a2a40');
    'LIBRARY'.split('').forEach(function (ch, n) { FONT[ch].forEach(function (row, yy) { for (var xx = 0; xx < 3; xx++) if (row[xx] === '1') R(pg, 2 + n * 4 + xx, 2 + yy, 1, 1, GOLDH); }); });
    var hp0 = P(0.35, 1.62, 72); line(g, hp0[0] - 12, hp0[1] - 6, hp0[0] - 12, hp0[1], IRON[2]); line(g, hp0[0] + 12, hp0[1] - 10, hp0[0] + 12, hp0[1], IRON[2]); g.drawImage(pl, hp0[0] - 16, hp0[1]);
    add({ id: 'library-arch', x: P(0.2, 2.5, 66)[0] - 2, y: P(0.2, 0.75, 66)[1] - 4, w: 30, h: 70, stop: true, fn: function () { if (GW.Interior.go) GW.Interior.go('library'); } });   // the archway now opens the Library & Observatory
    // entrance door hit
    // v14: these great doors now open onto the Great Staircase (the academy junction); Esc or the ✕ still leaves for the village
    art.statics.unshift({ id: 'staircase-door', x: P(0.1, 6.95, 0)[0] - 2, y: P(0.1, 5.6, 62)[1], w: 26, h: 66, stop: true, fn: function (sc) {
      var ok = false; try { ok = GW.Interior.go && GW.Interior.rooms().indexOf('staircase') >= 0; } catch (e) { ok = false; }
      if (ok) GW.Interior.go('staircase'); else if (sc && sc.say) sc.say('Great doors to the Great Staircase. The steps are still deciding where to go. (Esc or the ✕ leaves for the village.)'); } });
    // house banners (right wall)
    [[0.35, 0], [5.0, 1], [7.85, 2], [11.15, 3]].forEach(function (b) {
      var cv = bannerCanvas(b[1]); wallBlit(g, 'R', b[0], 0.03, 44, cv); var p = P(b[0], 0.03, 74);
      add({ x: p[0] - 1, y: p[1] - 32, w: 14, h: 38, text: HOUSES[b[1]].motto });
    });
    // portraits whose eyes follow you: right wall, chimney breast, above the entrance
    function portrait(wall, a0, out, z0, kind, lines) {
      var cv = portraitCanvas(kind), at = wallBlit(g, wall, a0, out, z0, cv), e1 = at(7, 8), e2 = at(10, 8);
      art.portraits.push({ eyes: [e1, e2] });
      add({ x: Math.min(at(0, 0)[0], at(17, 0)[0]) - 1, y: Math.min(at(0, 0)[1], at(17, 0)[1]) - 1, w: 20, h: 32, texts: lines });
    }
    portrait('R', 3.55, 0.03, 46, 0, ['Founder Aldous Crane: "In my day we walked uphill to class. Both ways. On broomsticks."', 'Aldous Crane squints at you. "Is that a new robe? Hm."']);
    // hearth: chimney breast on the left wall (iy 2.9..4.7)
    var b0 = 2.9, b1 = 4.7, bd = 0.6, top = WH - SKY - 6, rs = rng(91);
    poly(g, [P(0, b1, 0), P(bd, b1, 0), P(bd, b1, top), P(0, b1, top)], '#cfc5b2');
    poly(g, [P(bd, b1, 0), P(bd, b0, 0), P(bd, b0, top), P(bd, b1, top)], '#b0a694');
    for (y = 2; y < top; y += 7) { var l0 = P(bd, b0, y), l1 = P(bd, b1, y); line(g, l0[0], l0[1], l1[0], l1[1], '#8a8072'); for (k = 0; k < 7; k++) { var pa = P(bd, b0 + k * 0.27 + ((y / 7) & 1 ? 0.13 : 0), y); R(g, pa[0], pa[1] - 6, 1, 6, '#8a8072'); } }
    for (k = 0; k < 50; k++) { var sp = P(bd, b0 + rs() * 1.8, 4 + rs() * (top - 8)); R(g, sp[0], sp[1], 2, 1, rs() < 0.5 ? '#c2b8a6' : '#978b7d'); }
    var fa = 3.25, fb = 4.35;
    for (k = 0; k <= 50; k++) { var t2 = k / 50, a2 = fa + (fb - fa) * t2, hz = 24 + Math.round(6 * Math.sin(t2 * Math.PI)), pb = P(bd, a2, 0); R(g, pb[0], pb[1] - hz, 1, hz, k < 3 || k > 47 ? '#5a5048' : mix('#1a1012', '#3a2420', t2 * (1 - t2) * 2)); }
    poly(g, [P(bd, fa - 0.1, 0), P(bd + 0.45, fa - 0.1, 0), P(bd + 0.45, fb + 0.1, 0), P(bd, fb + 0.1, 0)], '#7a7066');
    var la = P(bd - 0.1, 3.5, 3), lb = P(bd - 0.1, 4.1, 3); line(g, la[0], la[1], lb[0], lb[1], '#5e3a26'); line(g, la[0], la[1] + 1, lb[0], lb[1] + 1, '#3a2218');
    var fireAt = P(bd - 0.05, 3.8, 2); halo(gg, fireAt[0], fireAt[1] - 8, 44, '#ff9a40', 0.6);
    var mz = 46; poly(g, [P(bd - 0.05, b0 - 0.1, mz), P(bd + 0.2, b0 - 0.1, mz), P(bd + 0.2, b1 + 0.1, mz), P(bd - 0.05, b1 + 0.1, mz)], '#d8cfbe'); poly(g, [P(bd + 0.2, b0 - 0.1, mz), P(bd + 0.2, b1 + 0.1, mz), P(bd + 0.2, b1 + 0.1, mz - 3), P(bd + 0.2, b0 - 0.1, mz - 3)], '#978b7d');
    var mc = P(bd + 0.08, 3.05, mz); K.candle(mc[0], mc[1], 6, true); mc = P(bd + 0.08, 4.5, mz); K.candle(mc[0], mc[1], 6, true);
    var hg = P(bd + 0.08, 3.75, mz); R(g, hg[0] - 3, hg[1] - 7, 7, 7, OUT); R(g, hg[0] - 2, hg[1] - 6, 5, 5, '#9a7ac8'); R(g, hg[0] - 1, hg[1] - 5, 1, 1, '#ffffff');
    portrait('L', 3.3, bd + 0.02, 52, 1, ['Madam Ysolde of the Tidewing: "Sit up straight, dear. The ceiling can see you."', 'Ysolde follows you with her eyes. Politely. Mostly.']);
    portrait('L', 5.75, 0.02, 60, 2, ['Sir Wigbert the Mildly Brave: "I once fought a goose. It was a draw."', 'Sir Wigbert winks. Portraits are not supposed to wink.']);
    add({ x: P(bd + 0.3, 4.4, 0)[0] - 6, y: fireAt[1] - 32, w: 34, h: 34, fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 8, 'gwi-ember', 12, null, 34); }, texts: ['The great hearth roars. Somebody is toasting crumpets on a very long fork.', 'Snap! A spark pirouettes up the chimney.'] });
    // dais with the headmistress's tall carved chair against the right wall
    box(g, 0.5, 0.12, 5.0, 1.85, 0, 5, '#6c40b4', '#5a3a2a', '#3e2618');
    poly(g, [P(0.5, 1.65, 5), P(5.0, 1.65, 5), P(5.0, 1.85, 5), P(0.5, 1.85, 5)], GOLDD);
    var ch = P(2.8, 0.25, 5); R(g, ch[0] - 7, ch[1] - 50, 14, 50, OUT); R(g, ch[0] - 6, ch[1] - 49, 12, 49, '#5e3a26'); R(g, ch[0] - 4, ch[1] - 46, 8, 26, '#4c2a88'); R(g, ch[0] - 4, ch[1] - 46, 8, 1, GOLD);
    R(g, ch[0] - 2, ch[1] - 56, 4, 6, GOLD); R(g, ch[0] - 1, ch[1] - 58, 2, 2, GOLDH); R(g, ch[0] - 8, ch[1] - 50, 3, 3, GOLD); R(g, ch[0] + 5, ch[1] - 50, 3, 3, GOLD);
    R(g, ch[0] - 1, ch[1] - 38, 2, 2, GOLDH); R(g, ch[0] - 2, ch[1] - 37, 1, 1, GOLD); R(g, ch[0] + 1, ch[1] - 37, 1, 1, GOLD);
    // floating-candle glow spots are created in build (they bob); hanging iron chandeliers would hide the sky, so none
    // ---- furniture with own depth
    var pieces = {};
    function tableAt(name, y0, y1, x0, x1) {
      var l = layer(), q = l.g;
      shadowOn(q, (x0 + x1) / 2, y1, Math.round((x1 - x0) * 9), 6);
      box(q, x0, y0 - 0.4, x1, y0 - 0.15, 0, 7, '#a9744a', '#8a5a3a', '#5e3a26');
      [[x0 + 0.2, y0 + 0.1], [x1 - 0.2, y0 + 0.1], [x0 + 0.2, y1 - 0.1], [x1 - 0.2, y1 - 0.1], [(x0 + x1) / 2, y1 - 0.1]].forEach(function (lg) { box(q, lg[0] - 0.06, lg[1] - 0.06, lg[0] + 0.06, lg[1] + 0.06, 0, 19, WOOD, WOOD, WOODD); });
      box(q, x0, y0, x1, y1, 17, 20, '#c08a58', '#9a6a40', '#6e4630');
      poly(q, [P(x0, y1, 20), P(x1, y1, 20), P(x1, y1, 14), P(x0, y1, 14)], '#e8dcc0'); for (var cx = x0 + 0.3; cx < x1; cx += 0.6) { var cp0 = P(cx, y1, 14); R(q, cp0[0], cp0[1], 1, 1, '#c8bca0'); }
      for (k = 1; k < 3; k++) { var s0 = P(x0, y0 + k * 0.17, 20), s1 = P(x1, y0 + k * 0.17, 20); line(q, s0[0], s0[1], s1[0], s1[1], '#a9744a'); }
      box(q, x0, y1 + 0.15, x1, y1 + 0.4, 0, 7, '#a9744a', '#8a5a3a', '#5e3a26');
      pieces[name] = l.c;
      var m = layer(), mq = m.g;   // plates and goblets (shown at meal times)
      for (var px = x0 + 0.5; px < x1 - 0.2; px += 0.9) {
        [y0 + 0.14, y1 - 0.16].forEach(function (py, j) { var p = P(px + j * 0.45, py, 20); R(mq, p[0] - 3, p[1] - 1, 7, 2, '#e8e8f0'); R(mq, p[0] - 2, p[1] - 2, 5, 1, '#fbfbff'); R(mq, p[0] - 1, p[1] - 2, 2, 1, ['#d89a50', '#9be06a', '#e8607a', '#f5c040'][(Math.round(px * 3) + j) & 3]);
          var gp = P(px + j * 0.45 + 0.28, py, 20); R(mq, gp[0] - 1, gp[1] - 5, 3, 3, GOLD); R(mq, gp[0], gp[1] - 2, 1, 2, GOLDD); R(mq, gp[0] - 1, gp[1], 3, 1, GOLDD); });
      }
      var mid = P((x0 + x1) / 2, (y0 + y1) / 2, 20); R(mq, mid[0] - 8, mid[1] - 4, 16, 4, '#d89a50'); R(mq, mid[0] - 7, mid[1] - 6, 14, 2, '#e8b870'); R(mq, mid[0] + 10, mid[1] - 7, 5, 7, '#c8402a'); R(mq, mid[0] + 11, mid[1] - 8, 3, 1, '#f08a3a');
      pieces[name + 'Meal'] = m.c;
    }
    tableAt('tableA', 2.95, 3.45, 3.4, 11.2); tableAt('tableB', 5.05, 5.55, 3.8, 11.6);
    // high table on the dais
    var ht = layer(), hq = ht.g;
    box(hq, 1.0, 0.9, 4.6, 1.35, 5, 22, GOLDD, '#e8dcc0', '#c8bca0');
    poly(hq, [P(1.0, 1.35, 22), P(4.6, 1.35, 22), P(4.6, 1.35, 12), P(1.0, 1.35, 12)], '#4c2a88'); poly(hq, [P(1.0, 1.35, 13), P(4.6, 1.35, 13), P(4.6, 1.35, 12), P(1.0, 1.35, 12)], GOLD);
    for (k = 0; k < 4; k++) { var cp = P(1.5 + k * 0.95, 1.35, 18); R(hq, cp[0] - 2, cp[1] - 2, 4, 4, HOUSES[k].c); R(hq, cp[0] - 1, cp[1] - 1, 2, 2, HOUSES[k].t); }
    pieces.high = ht.c;
    var hm = layer(), hmq = hm.g; for (k = 0; k < 3; k++) { var hp = P(1.8 + k * 1.1, 1.1, 22); R(hmq, hp[0] - 3, hp[1] - 1, 7, 2, '#e8e8f0'); R(hmq, hp[0] + 4, hp[1] - 5, 3, 4, GOLD); R(hmq, hp[0] - 1, hp[1] - 2, 3, 1, '#d89a50'); } pieces.highMeal = hm.c;
    // lectern with the big book
    var lc = layer(), lq = lc.g, lp = P(5.9, 1.55);
    shadowOn(lq, 5.9, 1.55, 8, 3); R(lq, lp[0] - 5, lp[1] - 2, 10, 2, WOODD); R(lq, lp[0] - 2, lp[1] - 20, 4, 18, WOOD); R(lq, lp[0] - 2, lp[1] - 20, 1, 18, WOODH);
    poly(lq, [[lp[0] - 9, lp[1] - 20], [lp[0] + 9, lp[1] - 20], [lp[0] + 7, lp[1] - 27], [lp[0] - 7, lp[1] - 27]], WOODD);
    poly(lq, [[lp[0] - 8, lp[1] - 21], [lp[0], lp[1] - 22], [lp[0], lp[1] - 28], [lp[0] - 7, lp[1] - 27]], '#fbf3da'); poly(lq, [[lp[0], lp[1] - 22], [lp[0] + 8, lp[1] - 21], [lp[0] + 7, lp[1] - 27], [lp[0], lp[1] - 28]], '#efe2c0');
    for (k = 0; k < 3; k++) { R(lq, lp[0] - 6, lp[1] - 26 + k * 2, 5, 1, '#a89a84'); R(lq, lp[0] + 1, lp[1] - 26 + k * 2, 5, 1, '#a89a84'); } R(lq, lp[0] - 1, lp[1] - 30, 1, 9, '#c8343c');
    pieces.lectern = lc.c;
    add({ x: lp[0] - 10, y: lp[1] - 31, w: 20, h: 31, texts: ['The Great Register of Griffinwood. Today\'s entry: "Ceiling slightly too starry. Adjusted."', 'Lesson notes: "Levitation. Start with feathers, NOT with Ser Bram."', 'A page of house points. Thornfox is winning. Thornfox is always winning.'] });
    // stool with the talking hat (egg): a dusty plum felt hat with a darned star patch
    var hs = layer(), hsq = hs.g, sp2 = P(4.85, 1.5, 5);
    shadowOn(hsq, 4.85, 1.5, 6, 2); R(hsq, sp2[0] - 5, sp2[1] - 11, 10, 3, '#a9744a'); R(hsq, sp2[0] - 5, sp2[1] - 11, 10, 1, '#c08a58'); R(hsq, sp2[0] - 4, sp2[1] - 8, 2, 8, WOODD); R(hsq, sp2[0] + 2, sp2[1] - 8, 2, 8, WOODD);
    pieces.stool = hs.c;
    var HAT = mk(22, 20), hg2 = HAT.g;
    [[1, 16, 20, 2, '#5a3450'], [2, 15, 18, 1, '#7a4a6a'], [5, 11, 12, 4, '#7a4a6a'], [6, 8, 10, 3, '#7a4a6a'], [7, 5, 8, 3, '#7a4a6a'], [9, 3, 6, 2, '#7a4a6a'], [12, 1, 5, 2, '#7a4a6a'], [15, 0, 4, 2, '#7a4a6a'], [17, 2, 3, 2, '#7a4a6a']].forEach(function (r) { R(hg2, r[0], r[1], r[2], r[3], r[4]); });
    R(hg2, 0, 16, 1, 2, OUT); R(hg2, 21, 16, 1, 2, OUT); R(hg2, 1, 18, 20, 1, OUT); R(hg2, 5, 12, 12, 1, '#5a3450'); R(hg2, 6, 9, 3, 1, '#9a6a8a'); R(hg2, 8, 6, 2, 1, '#9a6a8a');
    R(hg2, 10, 12, 6, 2, '#3a2030'); R(hg2, 11, 13, 4, 1, '#2a1828');                      // the fold that mumbles
    [[13, 6], [12, 7], [14, 7], [13, 8], [11, 7], [15, 7]].forEach(function (q) { R(hg2, q[0], q[1], 1, 1, '#e8c860'); }); R(hg2, 13, 7, 1, 1, '#fff0a8');   // darned star patch
    [[11, 5], [15, 5], [11, 9], [15, 9]].forEach(function (q) { R(hg2, q[0], q[1], 1, 1, '#d8ccac'); });
    R(hg2, 3, 15, 2, 1, '#9a6a8a'); R(hg2, 18, 17, 2, 1, '#3a2030'); R(hg2, 19, 3, 1, 2, '#5a3450');
    art.hatTex = HAT.c; art.hatAt = [sp2[0], sp2[1] - 11];
    var hatHit = { x: sp2[0] - 11, y: sp2[1] - 32, w: 22, h: 22, egg: 'talking-hat', fn: function (sc) { sc.hatT = 1400; },
      texts: ['"Mmf... hm... Thornfox? No... Tidewing? Ugh, it\'s been a long day... ask me after supper."', '"Who\'s poking me? I\'m resting my brim."', '"Hmm. Brave, clever, and... slightly sticky. Did you eat jam?"'] };
    art.eggs['talking-hat'] = { sx: sp2[0] + 9, sy: sp2[1] - 30 };
    art.statics.unshift(hatHit);
    art.pieces = pieces; art.fireAt = fireAt;
    art.boxes = { tableA: [3.4, 2.55, 11.2, 3.85], tableB: [3.8, 4.65, 11.6, 5.95], high: [1.0, 0.9, 4.6, 1.35], lectern: [5.7, 1.4, 6.1, 1.7], stool: [4.7, 1.35, 5.0, 1.65] };
    L.finishKit(K);
    var FI = mk(28 * 3, 16);
    for (k = 0; k < 3; k++) for (x = 0; x < 24; x++) { var fh = 3 + Math.round(5 * Math.abs(Math.sin(x * 0.7 + k * 1.9))) + (x > 6 && x < 18 ? 4 : 0); for (y = 0; y < fh; y++) R(FI.g, k * 28 + 2 + x, 15 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 5 ? '#ffb030' : '#e8582a'); }
    art.fire = FI.c;
    // small textures: floating candle, candle halo, cloud, star twinkle, winged ball (2 frames), pupil
    var CA = mk(5, 10); R(CA.g, 1, 2, 3, 8, '#fff1d8'); R(CA.g, 3, 2, 1, 8, '#e6cfa8'); R(CA.g, 1, 2, 1, 3, '#ffffff'); R(CA.g, 0, 4, 1, 2, '#fff1d8'); art.candleTex = CA.c;
    var HA = mk(25, 25); halo(HA.g, 12, 12, 12, '#ffc070', 0.6); art.haloTex = HA.c;
    var CL = mk(16, 6); [[3, 0, 6, 1], [1, 1, 10, 2], [0, 3, 15, 2], [6, 1, 7, 2], [2, 5, 11, 1]].forEach(function (r) { R(CL.g, r[0], r[1], r[2], r[3], '#f4f8ff'); }); R(CL.g, 2, 4, 11, 1, '#d8e4f4'); art.cloudTex = CL.c;
    var TW = mk(5, 5); R(TW.g, 2, 0, 1, 5, '#fff6d8'); R(TW.g, 0, 2, 5, 1, '#fff6d8'); R(TW.g, 2, 2, 1, 1, '#ffffff'); art.twinkleTex = TW.c;
    var BA = mk(26, 7);
    for (k = 0; k < 2; k++) { var bx = k * 13; R(BA.g, bx + 5, 2, 3, 3, '#e89a28'); R(BA.g, bx + 5, 2, 2, 1, '#ffd060'); R(BA.g, bx + 6, 4, 2, 1, '#b8701a');
      if (k === 0) { R(BA.g, bx + 1, 0, 4, 3, '#e8dcc0'); R(BA.g, bx + 8, 0, 4, 3, '#e8dcc0'); R(BA.g, bx + 2, 1, 1, 1, '#7a5a8a'); R(BA.g, bx + 10, 1, 1, 1, '#7a5a8a'); R(BA.g, bx + 1, 3, 3, 1, '#c8b898'); R(BA.g, bx + 9, 3, 3, 1, '#c8b898'); }
      else { R(BA.g, bx + 2, 3, 3, 3, '#e8dcc0'); R(BA.g, bx + 8, 3, 3, 3, '#e8dcc0'); R(BA.g, bx + 3, 4, 1, 1, '#7a5a8a'); R(BA.g, bx + 9, 4, 1, 1, '#7a5a8a'); } }
    art.ballTex = BA.c;
    var PU = mk(1, 1); R(PU.g, 0, 0, 1, 1, '#2b1c30'); art.pupilTex = PU.c;
    ART = art;
    return art;
  }

  // windows (stained glass, day / dusk / night), the enchanted ceiling band, open doors, sun shafts
  function overlays() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(L2, src, left) { for (var u = 0; u < src.width; u++) L2.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    var GLASS = ['#3f6cc0', '#8a5fd0', '#f2c44e', '#c8343c', '#3f9a7a', '#6fa0f0'];
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), r = rng(kind === 'night' ? 3 : kind === 'dusk' ? 2 : 1);
      [[NX * 16, false], [NY * 16, true]].forEach(function (wd) {
        var w = mk(wd[0], WH), g = w.g, y, u;
        var sky = kind === 'day' ? ['#7fb8e8', '#c8e4f8'] : kind === 'dusk' ? ['#5a3a8a', '#f0a080'] : ['#0e0c2e', '#2a2468'];
        for (y = 0; y < SKY; y++) R(g, 0, y, wd[0], 1, mix(sky[0], sky[1], y / (SKY - 1)));
        if (kind === 'night') for (u = 0; u < wd[0]; u += 3) if (r() < 0.35) R(g, u, (r() * (SKY - 2)) | 0, 1, 1, r() < 0.2 ? '#ffe9a0' : '#e8eefc');
        if (kind === 'night' && !wd[1]) { R(g, 150, 5, 6, 6, '#fff2c0'); R(g, 152, 4, 5, 5, sky[0]); }
        if (kind === 'day' && !wd[1]) { R(g, 20, 6, 7, 7, '#fff6c0'); R(g, 21, 5, 5, 9, '#fff6c0'); }
        if (!wd[1]) [32, 101, 155].forEach(function (u0, wi) {
          for (var k = 0; k < 19; k++) { var dx = Math.abs(k - 9) / 9, top = WH - (82 - Math.round(dx * dx * 12)), bot = WH - 30; for (y = top; y < bot; y++) {
            var cell = ((Math.floor(k / 4) + Math.floor((y - top) / 6) + wi) % GLASS.length), c = GLASS[cell];
            if (k % 4 === 0 || (y - top) % 6 === 0) c = '#2b2840'; else if (kind === 'night') c = mix(c, '#101030', 0.62); else if (kind === 'dusk') c = mix(c, '#f0a080', 0.25); else if ((k + y) % 7 === 0) c = mix(c, '#ffffff', 0.4);
            R(g, u0 + k, y, 1, 1, c); } }
        });
        shearInto(Lc, w.c, wd[1]);
      });
      return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH);
    for (var u = 90; u < 112; u++) { var rr = 11, dx = u + 0.5 - 101, top = 58 - rr + Math.sqrt(Math.max(0, rr * rr - dx * dx)); R(dw.g, u, WH - Math.round(top), 1, Math.round(top), u < 94 || u > 108 ? '#6e4630' : '#1a1222'); }
    shearInto(D, dw.c, true); out.door = D.c;
    var S = mk(G.RW, G.RH);
    [[32, 2.0], [101, 6.3], [155, 9.7]].forEach(function (w) { var a = w[1]; poly(S.g, [P(a, 0, 78), P(a + 1.2, 0, 78), P(a + 2.4, 3.6, 0), P(a + 1.2, 3.8, 0)], 'rgba(255,226,160,0.35)'); });
    out.shaft = S.c;
    return out;
  }

  function inHallIds(t) {
    var ids = null;
    try { if (GW.Activities && typeof GW.Activities.inHall === 'function') ids = GW.Activities.inHall(); } catch (e) { ids = null; }
    if (!ids) { ids = []; if (t >= 0.33 && t < 0.42) ids.push('apprentice'); if (t >= 0.72 && t < 0.80) ids.push('knight'); }
    return ids || [];
  }
  var GUESTS = [
    { id: 'apprentice', name: 'Juniper', role: 'Apprentice', act: 'At her morning lesson', x: 7.5, y: 2.15, z: 0, frame: 'idle-left', lines: ['Headmistress says my levitation is "enthusiastic".', 'I only set ONE curtain on fire this week!'] },
    { id: 'knight', name: 'Ser Bram', role: 'Knight-errant', act: 'At supper in the Hall', x: 11.0, y: 4.78, z: -1, frame: 'idle-down', lines: ['Excellent stew. Fit for a dragon. A small one.', 'The Hall is safe. The pudding is not.'] }
  ];

  GW.Interior.addRoom({
    key: 'hall', geom: GEOM, building: null, foot: { x0: 0, y0: 13, x1: 0, y1: 15 },
    zonePoly: function (iso) {          // generous area over the left-wing door arch and its steps only
      var F = -0.25, a = iso(F, 13.05), b = iso(F, 14.95), c = iso(F + 0.85, 14.95), d = iso(F + 0.85, 13.05);
      return [[a.x, a.y - 112], [b.x, b.y - 112], [b.x, b.y], [c.x, c.y], [d.x, d.y], [a.x, a.y]];
    },
    signAt: function (iso) { var d = iso(0.1, 14); return { x: d.x, y: d.y - 128 }; },
    title: 'The Wizard Hall', sub: 'Griffinwood Academy', subClosed: 'Lights low, the Hall is resting',
    paint: paint, overlays: overlays,
    closed: function (sc) { var v = sc.people[0]; return v && v.away && !v.leaving; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-hall-', pc = art.pieces, cr = L.crisp;
      Object.keys(pc).forEach(function (k) { cr(sc, T0 + k, pc[k]); });
      sc.frames(cr(sc, T0 + 'fire', art.fire), 3, 28, 16);
      ['candleTex', 'haloTex', 'cloudTex', 'twinkleTex', 'pupilTex', 'hatTex'].forEach(function (k) { cr(sc, T0 + k, art[k]); });
      sc.frames(cr(sc, T0 + 'ball', art.ballTex), 2, 13, 7);
      sc.fireAt = art.fireAt;
      sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3));
      var dep = function (x, y) { return 100 + (x + y) * 10; };
      sc.pieces = {
        high: A(sc.add.image(0, 0, T0 + 'high').setOrigin(0, 0).setDepth(dep(4.6, 1.35))),
        tableA: A(sc.add.image(0, 0, T0 + 'tableA').setOrigin(0, 0).setDepth(dep(11.2, 3.85))),
        tableB: A(sc.add.image(0, 0, T0 + 'tableB').setOrigin(0, 0).setDepth(dep(11.6, 5.95))),
        lectern: A(sc.add.image(0, 0, T0 + 'lectern').setOrigin(0, 0).setDepth(dep(6.1, 1.7))),
        stool: A(sc.add.image(0, 0, T0 + 'stool').setOrigin(0, 0).setDepth(dep(5.0, 1.65)))
      };
      sc.meals = ['high', 'tableA', 'tableB'].map(function (k) { return A(sc.add.image(0, 0, T0 + k + 'Meal').setOrigin(0, 0).setDepth(sc.pieces[k].depth + 0.3).setAlpha(0)); });
      sc.boxes = Object.keys(art.boxes).map(function (k) { var b = art.boxes[k]; return { x0: b[0], y0: b[1], x1: b[2], y1: b[3], img: sc.pieces[k] }; });
      sc.hat = A(sc.add.image(art.hatAt[0], art.hatAt[1], T0 + 'hatTex').setOrigin(0.5, 1).setDepth(sc.pieces.stool.depth + 0.2)); sc.hatT = 0;
      // floating candles over the tables
      var G = L.G(), r = rng(5); sc.candles = [];
      for (var i = 0; i < 14; i++) {
        var ix = 3.8 + (i % 7) * 1.12 + r() * 0.3, iy = i < 7 ? 3.2 : 5.3, z = 56 + r() * 14, p = P(ix, iy, z);
        var c = { x: p[0], y: p[1], ph: r() * 6.28 };
        c.halo = A(sc.add.image(p[0], p[1], T0 + 'haloTex').setDepth(5205).setBlendMode((window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1));
        c.img = A(sc.add.image(p[0], p[1], T0 + 'candleTex').setOrigin(0.5, 1).setDepth(4000));
        c.fl = A(sc.add.image(p[0], p[1] - 10, 'gwi-flame', 'f' + (i % 3)).setOrigin(0.5, 1).setDepth(4001));
        sc.candles.push(c);
      }
      // enchanted ceiling: drifting clouds by day, twinkles and a shooting star by night
      sc.clouds = []; sc.twinkles = [];
      for (i = 0; i < 7; i++) sc.clouds.push({ left: i >= 4, u: r() * (i >= 4 ? G.NY * 16 : G.NX * 16), v: G.WH - 9 - r() * 12, sp: 2 + r() * 2.5, img: A(sc.add.image(0, 0, T0 + 'cloudTex').setOrigin(0.5, 0.5).setDepth(1.5)) });
      for (i = 0; i < 10; i++) { var left = i >= 6, uu = 8 + r() * ((left ? G.NY : G.NX) * 16 - 16), vv = G.WH - 4 - r() * (SKY - 8), pt = left ? [G.OX - 1 - uu, G.OY + Math.floor(uu / 2) - vv] : [G.OX + uu, G.OY + Math.floor(uu / 2) - vv];
        sc.twinkles.push({ ph: r() * 6.28, img: A(sc.add.image(pt[0], pt[1], T0 + 'twinkleTex').setDepth(1.6)) }); }
      sc.shoot = A(sc.add.image(0, 0, T0 + 'twinkleTex').setDepth(1.7).setAlpha(0)); sc.shootT = 4000;
      // portrait pupils
      sc.pupils = [];
      art.portraits.forEach(function (p) { p.eyes.forEach(function (e) { sc.pupils.push({ e: e, img: A(sc.add.image(e[0], e[1], T0 + 'pupilTex').setOrigin(0, 0).setDepth(2.5)) }); }); });
      sc.input.on('pointermove', function (p) { sc.ptr = sc.toAP(p.x, p.y); });
      // the winged golden ball
      sc.ball = A(sc.add.image(0, 0, T0 + 'ball', 'f0').setDepth(4500)); sc.ballT = 0;
      // students (seated behind the far benches), plus Juniper and Ser Bram as guests
      sc.students = STUDENTS.map(function (s, i) {
        var sheet = L.paintPerson(s.look), tex = cr(sc, 'gwi-p-' + s.look.key, sheet.c);
        Object.keys(sheet.frames).forEach(function (k) { sheet.frames[k].list.forEach(function (fr) { if (!tex.has(fr.n)) tex.add(fr.n, 0, fr.x, fr.y, 26, 36); }); });
        var seat = SEATS[i], p = P(seat[0], seat[1], -1);
        return { s: s, seat: seat, sheet: sheet, a: 0, ph: Math.random() * 10, img: A(sc.add.image(p[0], p[1], 'gwi-p-' + s.look.key, 'idle-down-0').setOrigin(0.5, 1).setDepth(sc.depthAt(seat[0], seat[1])).setAlpha(0)) };
      });
      sc.guests = GUESTS.map(function (g) { var key = 'gw-char-' + g.id, ok = sc.textures.exists(key), p = P(g.x, g.y, g.z); return { g: g, a: 0, img: ok ? A(sc.add.image(p[0], p[1], key, g.frame + '-0').setOrigin(0.5, 1).setDepth(sc.depthAt(g.x, g.y)).setAlpha(0)) : null }; });
      // tap targets that move: candles, the ball, students, guests
      sc.dyn.push(function (ax, ay) {
        var i, t = L.timeNow();
        for (i = 0; i < sc.guests.length; i++) { var q = sc.guests[i]; if (!q.img || q.a < 0.5) continue; if (ax > q.img.x - 9 && ax < q.img.x + 9 && ay > q.img.y - 34 && ay < q.img.y) return { kind: 'static', s: { x: q.img.x - 9, y: q.img.y - 36, w: 18, h: 4, kind: 'velda', texts: q.g.lines, info: function () { return { name: q.g.name, role: q.g.role, activity: q.g.act }; } } }; }
        for (i = 0; i < sc.students.length; i++) { var st = sc.students[i]; if (st.a < 0.5) continue; if (ax > st.img.x - 8 && ax < st.img.x + 8 && ay > st.img.y - 34 && ay < st.img.y - 14) return { kind: 'static', s: { x: st.img.x - 8, y: st.img.y - 36, w: 16, h: 4, kind: 'velda', text: STUDENT_LINES[i], info: function () { return { name: st.s.name, role: 'Student, ' + st.s.house, activity: mealName(t) }; } } }; }
        if (Math.hypot(ax - sc.ball.x, ay - sc.ball.y) < 9) return { kind: 'static', s: { x: sc.ball.x - 6, y: sc.ball.y - 6, w: 12, h: 4, egg: 'winged-golden-ball', fn: function () { sc.ballCaught = 2500; }, text: 'Caught it! The little winged ball buzzes like an offended bee, then wriggles free.' } };
        for (i = 0; i < sc.candles.length; i++) { var c = sc.candles[i]; if (Math.abs(ax - c.img.x) < 5 && ay > c.img.y - 16 && ay < c.img.y + 2) return { kind: 'static', s: { x: c.img.x - 3, y: c.img.y - 14, w: 6, h: 4, texts: ['The candle bobs politely out of reach.', 'It floats. It glows. It does not drip on anyone (it promised).', 'A floating candle. It hums a little when it is happy.'] } }; }
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var G = L.G(), night = L.nightOf(t).night, i, onMeal = meal(t), ids = inHallIds(t), k = Math.min(1, dt / 400);
      sc.fire.setFrame('f' + (Math.floor(time / 110) % 3));
      sc.meals.forEach(function (m) { m.setAlpha(m.alpha + ((onMeal ? 1 : 0) - m.alpha) * k); });
      sc.candles.forEach(function (c, j) { var by = Math.sin(time / 900 + c.ph) * 2.5; c.img.y = c.y + by; c.fl.y = c.y + by - 9; c.halo.y = c.y + by - 11; c.halo.setAlpha(0.35 + 0.65 * L.nightOf(t).k); c.fl.setFrame('f' + ((Math.floor(time / 150) + j) % 3)); });
      sc.clouds.forEach(function (c) {
        var len = (c.left ? G.NY : G.NX) * 16 - 10; c.u += c.sp * dt / 1000; if (c.u > len) c.u = 6;
        var x = c.left ? G.OX - 1 - c.u : G.OX + c.u, y = G.OY + Math.floor(c.u / 2) - c.v, edge = Math.min(1, Math.min(c.u - 6, len - c.u) / 14);
        c.img.setPosition(Math.round(x), Math.round(y)).setAlpha(Math.max(0, edge) * (1 - night) * 0.9);
      });
      sc.twinkles.forEach(function (s) { s.img.setAlpha(night * (0.4 + 0.6 * Math.abs(Math.sin(time / 700 + s.ph)))); });
      sc.shootT -= dt;
      if (night > 0.6 && sc.shootT <= 0) { sc.shootT = 7000 + Math.random() * 6000; sc.shootU = 10; }
      if (sc.shootU != null) { sc.shootU += 60 * dt / 1000; var su = sc.shootU, sx = G.OX + su, sy = G.OY + Math.floor(su / 2) - (G.WH - 6) + su * 0.08; sc.shoot.setPosition(sx, sy).setAlpha(su < G.NX * 16 - 20 ? night : 0); if (su > G.NX * 16 - 20) sc.shootU = null; }
      var ptr = sc.ptr || [G.OX, G.OY + 80];
      sc.pupils.forEach(function (p) { var dx = ptr[0] - p.e[0]; p.img.setPosition(p.e[0] + (dx > 12 ? 1 : 0), p.e[1]); });
      // talking hat wobble
      if (sc.hatT > 0) { sc.hatT -= dt; sc.hat.setScale(1 + 0.06 * Math.sin(time / 50), 1 - 0.06 * Math.sin(time / 50)); } else sc.hat.setScale(1);
      // winged ball: quick looping flight under the enchanted ceiling
      sc.ballT += dt * (sc.ballCaught > 0 ? 0.35 : 1); if (sc.ballCaught > 0) sc.ballCaught -= dt;
      var bt = sc.ballT / 1000, bx = G.OX + 52 + 80 * Math.sin(bt * 0.9) + 22 * Math.sin(bt * 2.3), by = G.OY + 2 + 14 * Math.sin(bt * 1.7) + 7 * Math.cos(bt * 3.1);
      sc.ball.setPosition(Math.round(bx), Math.round(by)).setFrame('f' + (Math.floor(time / 60) % 2)).setFlipX(Math.cos(bt * 0.9) < 0);
      // students fade in at meal times; guests while GW.Activities says they are inside
      sc.students.forEach(function (st, j) {
        st.a += ((onMeal ? 1 : 0) - st.a) * k; st.img.setAlpha(st.a).setVisible(st.a > 0.02);
        var fr = st.sheet.frames['idle-down'], f = fr.list[fr.seq[Math.floor(time / 330 + st.ph) % fr.seq.length]];
        st.img.setFrame(f.n);
        if (onMeal && st.a > 0.9 && Math.random() < dt / 40000) sc.say(STUDENT_LINES[j], st.img.x, st.img.y - 36, 'velda');
      });
      sc.guests.forEach(function (q) {
        if (!q.img) return; var on = ids.indexOf(q.g.id) >= 0; q.a += ((on ? 1 : 0) - q.a) * k; q.img.setAlpha(q.a).setVisible(q.a > 0.02);
        var nm = q.g.frame + '-' + (Math.floor(time / 600) % 2); if (sc.textures.get('gw-char-' + q.g.id).has(nm)) q.img.setFrame(nm);
      });
    },
    people: [{
      name: 'Headmistress Orla Fenwick', role: 'Headmistress of Griffinwood Academy', look: ORLA, leaveAct: 'Leaving for her tower', awayAct: 'Asleep in her tower',
      present: function (t) { return t >= 0.22 && t < 0.92; },
      start: function (t) { return meal(t) ? 'chair' : t >= 0.8 ? 'hearth' : t >= 0.55 ? 'c1' : 'lectern'; },
      spots: {
        door: { x: 0.8, y: 6.35, face: 'left' }, entry: { x: 2.2, y: 6.3 }, left: { x: 2.2, y: 4.25 }, corner: { x: 2.3, y: 2.2 }, back: { x: 5.2, y: 2.15 }, lecR: { x: 6.5, y: 1.85 },
        step: { x: 5.35, y: 0.9 }, daisR: { x: 4.75, y: 0.55, z: 5 },
        lectern: { x: 5.9, y: 1.08, face: 'down', anim: 'read', act: 'Reading the morning notices at the lectern', wait: [3000, 5000] },
        chair: { x: 2.8, y: 0.55, z: 5, face: 'down', act: 'Presiding over the high table', wait: [3000, 5000] },
        c1: { x: 6.9, y: 4.25, face: 'up', anim: 'reach', act: 'Tending the floating candles', wait: [3500, 3500] },
        c2: { x: 10.3, y: 4.25, face: 'up', anim: 'reach', act: 'Tending the floating candles', wait: [3500, 3500] },
        win: { x: 8.6, y: 1.65, face: 'up', act: 'Watching the enchanted ceiling', wait: [5000, 7000] },
        arch: { x: 0.95, y: 1.6, face: 'left', act: 'Popping into the library archway for a word with the archivist', wait: [4000, 4000] },
        hearth: { x: 1.4, y: 3.8, face: 'down', anim: 'read', act: 'Reading by the hearth', wait: [4000, 6000] }
      },
      edges: { door: ['entry'], entry: ['door', 'left'], left: ['entry', 'hearth', 'corner', 'c1'], hearth: ['left', 'corner'], corner: ['left', 'hearth', 'arch', 'back'], arch: ['corner'], back: ['corner', 'lecR', 'win', 'step'], lecR: ['back', 'lectern'], lectern: ['lecR', 'step'], step: ['back', 'lectern', 'daisR'], daisR: ['step', 'chair'], chair: ['daisR'], win: ['back'], c1: ['left', 'c2'], c2: ['c1'] },
      next: function (at, t) {
        if (meal(t)) return 'chair';
        if (t < 0.25 || (t >= 0.32 && t < 0.48)) return 'lectern';
        if (t >= 0.8) return 'hearth';
        var o = ['c1', 'c2', 'win', 'arch', 'c1', 'lectern'].filter(function (s) { return s !== at; }); return o[(Math.random() * o.length) | 0];
      },
      lines: {
        lectern: ['Notices! Broomsticks are NOT to be parked in the pudding.', 'Lessons resume after the bell. Whichever bell rings first.'],
        chair: ['Eat your greens. Yes, the glowing ones too.', 'Ahem. Elbows off the table, Thornfox.'],
        reach: ['Up you go, little flame.', 'One drooping candle and the whole row sulks.'],
        win: ['Clouds coming in from the east. Charming.', 'I set the ceiling to "gently hopeful" today.'],
        arch: ['Wenna! Have you seen my reading glasses? ...On my head. Thank you.'],
        read: ['"A Brief History of Brooms", volume nine of forty.'],
        click: ['Welcome to the Hall. Wipe your boots; the floor remembers.', 'Orla Fenwick, Headmistress. Do try not to levitate anything.', 'The library is open again. Do mind the chained book.', 'If the hat on the stool talks to you, do not argue with it.'],
        arrive: ['Good morning, Hall. Candles up!'], leave: ['Goodnight, Hall. Candles, behave.']
      }
    }]
  });
  GW.Interior.EGGS.push(
    { id: 'talking-hat', room: 'hall', label: 'A patched, pointed plum hat on a stool. It mumbles opinions about which house you belong in.' },
    { id: 'winged-golden-ball', room: 'hall', label: 'A tiny amber ball with moth-like wings, zipping under the enchanted ceiling. You caught it! (Briefly.)' }
  );
})();
