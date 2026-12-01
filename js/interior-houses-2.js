/* Griffinwood Village - js/interior-houses-2.js (v15)
 * Two house dormitories of Griffinwood Academy, both noZone (reached only from the Great Staircase, which calls
 * GW.Interior.go('house-thornfox') / ('house-starmoth')); each has a door on its left wall that goes back with GW.Interior.go('staircase').
 *  - 'house-thornfox'  Thornfox House (green/amber, "Clever paws, sharp wits"): four burrow-style beds with woven bramble headboards, a vine-hung
 *               study desk under the window, a puzzle shelf, a bramble lantern. Eggs: 'thornfox-puzzle-box', 'thornfox-burrow-door'.
 *  - 'house-starmoth'  Starmoth House (purple/silver, "We find our way by night"): four moon-quilted beds with moth-wing headboards, an always-night
 *               window, moth lamps, a telescope in the corner, a star chart. Eggs: 'starmoth-star-chart', 'starmoth-lamp-moth'.
 * Layout (shared with the other house rooms): 10 x 8 floor, door on the left wall near the front, window on the right wall, four beds in a 2 x 2
 * arrangement (two with their heads on the left wall, two on the right wall), a house banner on the right wall, a study desk under the window.
 * Two students live in each room (the Hall's Tibbs Underhay / Bea Thistle and Ada Quill / Lark Wynn). They are always here: reading, chatting and
 * tinkering by day, tucked into their beds (a sleeper overlay) from about t 0.84 until about t 0.2.
 * Audio (optional, fail soft): GW.Audio.setRoomAmbience('bedroom'). All art, characters and jokes are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 10, ny: 8, wh: 104 };
  var CREAM = '#f6ecd8', CREAMD = '#d8ccb0';
  var DOORU = 96, DOORW = 24, CDOORU = 10, CDOORW = 24;   // v18: CDOOR = the right-wall door to the common room                        // the door on the left wall (wall-space u; iy 6.0 .. 7.5)
  var BEDS = [{ axis: 'x', w0: 0.6 }, { axis: 'x', w0: 3.0 }, { axis: 'y', w0: 6.0 }, { axis: 'y', w0: 8.3 }];   // axis x: head on the left wall; y: head on the right wall

  // ------------------------------------------------------------------ small helpers
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  function shadowOn(g, ix, iy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(ix, iy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function dk(c, t) { return mix(c, '#1c1020', t == null ? 0.45 : t); }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf, edge) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
    if (edge !== false) {
      var e = edge || dk(lf, 0.55), a = P(x0, y1, z0), b = P(x1, y1, z0), c = P(x1, y0, z0), d = P(x0, y1, z1), f = P(x1, y1, z1), h = P(x1, y0, z1), k = P(x0, y0, z1);
      line(g, a[0], a[1], b[0], b[1], e); line(g, b[0], b[1], c[0], c[1], e); line(g, a[0], a[1], d[0], d[1], e); line(g, b[0], b[1], f[0], f[1], dk(e, 0.2)); line(g, c[0], c[1], h[0], h[1], e);
      line(g, d[0], d[1], k[0], k[1], e); line(g, k[0], k[1], h[0], h[1], e);
      line(g, d[0], d[1], f[0], f[1], mix(top, '#ffffff', 0.35)); line(g, f[0], f[1], h[0], h[1], mix(top, '#ffffff', 0.18));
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
  function rectOf(pts, pad) {            // bounding rect of screen points
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pad = pad || 0;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
  }
  function amb(fn, a) { try { if (GW.Audio && typeof GW.Audio[fn] === 'function') GW.Audio[fn](a); } catch (e) { /* audio is optional */ } }
  var curAmb = null;
  function ambOn(sc, key) {
    curAmb = key; amb('setRoomAmbience', key); sc.ambKey = key;
    var off = function () { if (sc.ambKey === key && curAmb === key) { curAmb = null; amb('setRoomAmbience', null); } sc.ambKey = null; };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function goStairs(sc, ax, ay) { if (GW.Interior.go && GW.Interior.rooms().indexOf('staircase') >= 0) GW.Interior.go('staircase'); else sc.say('The door back to the Great Staircase.', ax, ay, 'parch'); }

  // ------------------------------------------------------------------ the two houses (colours match the banners in the Wizard Hall)
  var HOUSES = {
    thornfox: {
      key: 'house-thornfox', name: 'Thornfox', c: '#3f7a3a', d: '#28502a', t: '#d8964a', ac: '#e8b868', quilt: '#3f7a3a', quiltD: '#2c5a2a', trim: '#d8964a',
      planks: ['#8a7a42', '#74663a', '#564a28', '#463c20', '#9c8c52'],
      plaster: [['#dfe6c0', '#cfd9aa', '#b2c08c'], ['#aab88c', '#9aa87c', '#7e9068']],
      wains: { base: '#2c3e22', panel: '#46602e', hi: '#6a8a48', lo: '#1e2c18', rail: '#d8964a', mid: '#3a5028' },
      sleepers: [{ hair: 0xf2c452, skin: 0xe4b68e }, { hair: 0xd8d8e4, skin: 0xdba474 }]
    },
    starmoth: {
      key: 'house-starmoth', name: 'Starmoth', c: '#6a4aa8', d: '#45307a', t: '#e8e0ff', ac: '#cfc4ff', quilt: '#6a4aa8', quiltD: '#45307a', trim: '#e8e0ff',
      planks: ['#52427a', '#46386a', '#322852', '#281f44', '#64528c'],
      plaster: [['#cbc3ea', '#bdb4de', '#9d94c6'], ['#9d94c6', '#8d84b8', '#74699e']],
      wains: { base: '#241c3e', panel: '#3e3068', hi: '#6a58a8', lo: '#18122c', rail: '#d8d4f0', mid: '#2e2650' },
      sleepers: [{ hair: 0x2a2030, skin: 0x8f5e3c }, { hair: 0x5cc8b4, skin: 0xf4d2b2 }]
    }
  };
  function hex(c) { return parseInt(c.slice(1), 16); }

  // 8x8 crests (original): a fox face in bramble leaves, a moth carrying a four-point star
  var CREST = {
    thornfox: { rows: ['g.o..o.g', '.goooog.', '.oowwoo.', '.owkwko.', '.oowwoo.', 'g.owwo.g', '.g.oo.g.', '..g..g..'], pal: { g: '#7ac45a', o: '#d8964a', w: '#f6ecd8', k: '#28502a' } },
    starmoth: { rows: ['...ss...', '..ssss..', '...ss...', 's.s..s.s', 'ssssssss', '.ssppss.', '..spps..', '...ss...'], pal: { s: '#e8e0ff', p: '#45307a' } }
  };
  function crest(g, x, y, id) { var cr = CREST[id]; cr.rows.forEach(function (r, j) { for (var i = 0; i < 8; i++) { var ch = r[i]; if (ch !== '.') R(g, x + i, y + j, 1, 1, cr.pal[ch]); } }); }
  function bannerCanvas(id) {
    var h = HOUSES[id], c = document.createElement('canvas'); c.width = 12; c.height = 30; var g = c.getContext('2d');
    R(g, 0, 0, 12, 2, GOLDD); R(g, 1, 2, 10, 24, h.c); R(g, 1, 2, 1, 24, mix(h.c, '#ffffff', 0.2)); R(g, 10, 2, 1, 24, h.d);
    R(g, 1, 26, 4, 2, h.c); R(g, 7, 26, 4, 2, h.c); R(g, 2, 28, 2, 1, h.c); R(g, 8, 28, 2, 1, h.c); R(g, 1, 4, 10, 1, h.t); R(g, 1, 23, 10, 1, h.t);
    crest(g, 2, 11, id); return c;
  }

  // ------------------------------------------------------------------ a bed (axis x: head on the left wall, length along ix; axis y: head on the right wall)
  function drawBed(g, id, bed, k) {
    var H = HOUSES[id], ax = bed.axis === 'x', w0 = bed.w0, w1 = w0 + 1.5, wm = w0 + 0.75, TF = id === 'thornfox';
    function Q(l, w, z) { return ax ? P(l, w, z) : P(w, l, z); }
    function bx(l0, l1, a, b, z0, z1, top, lf, rf, edge) { if (ax) box(g, l0, a, l1, b, z0, z1, top, lf, rf, edge); else box(g, a, l0, b, l1, z0, z1, top, lf, rf, edge); }
    var s = ax ? [1.5, wm] : [wm, 1.5]; shadowOn(g, s[0], s[1], 42, 13);
    // headboard: a tall panel with theme work on its front face
    var wood = TF ? ['#6a5a30', '#54461f', '#3e3416'] : ['#4a3a6e', '#382c58', '#2a2044'];
    bx(0.02, 0.26, w0 - 0.06, w1 + 0.06, 0, 40, wood[0], wood[1], wood[2]);
    var f = function (w, z) { return Q(0.26, w, z); };
    if (TF) {            // a woven bramble arch with leaves and one fat berry
      var r = rng(31 + k * 7), n;
      for (n = 0; n < 22; n++) { var w = w0 + 0.05 + r() * 1.4, z = 6 + r() * 30, p = f(w, z); R(g, p[0], p[1], 2, 1, r() < 0.5 ? '#5aa04a' : '#7ac45a'); R(g, p[0], p[1] + 1, 1, 1, '#2c5a2a'); }
      for (n = 0; n < 5; n++) { var a0 = f(w0 + 0.1 + n * 0.3, 8), a1 = f(w0 + 0.3 + n * 0.3, 34); line(g, a0[0], a0[1], a1[0], a1[1], '#3e3416'); line(g, a1[0], a1[1], f(w0 + 0.5 + n * 0.3, 8)[0], f(w0 + 0.5 + n * 0.3, 8)[1], '#463c20'); }
      var be = f(w0 + 0.75, 38); disc(g, be[0], be[1], 2, 2, OUT); disc(g, be[0], be[1], 1, 1, '#c8402a'); R(g, be[0] - 1, be[1] - 1, 1, 1, '#f08a6a');
    } else {             // moth wings (two pale curves) around a four-point star
      var cp = f(w0 + 0.75, 26);
      [-1, 1].forEach(function (sd) { for (var q = 0; q < 6; q++) { R(g, cp[0] + sd * (3 + q * 2) - 1, cp[1] - 4 + Math.round(q * 0.6) + (q > 3 ? q - 3 : 0), 3, 3, q % 2 ? '#8a78c8' : '#a898e0'); } });
      R(g, cp[0] - 1, cp[1] - 5, 3, 11, '#e8e0ff'); R(g, cp[0] - 5, cp[1] - 1, 11, 3, '#e8e0ff'); R(g, cp[0] - 1, cp[1] - 1, 3, 3, '#ffffff');
      var st = f(w0 + 0.2, 33); R(g, st[0], st[1], 1, 1, '#ffffff'); st = f(w1 - 0.2, 12); R(g, st[0], st[1], 1, 1, '#e8e0ff');
    }
    var hr0 = Q(0.26, w0, 39), hr1 = Q(0.26, w1, 39); line(g, hr0[0], hr0[1], hr1[0], hr1[1], H.trim);
    // frame, mattress, quilt, pillow
    bx(0.1, 2.9, w0, w1, 0, 9, wood[0], wood[1], wood[2]);
    bx(0.16, 2.82, w0 + 0.06, w1 - 0.06, 9, 15, CREAM, '#ece0c8', '#d8ccb0', mix(CREAMD, '#5a4a60', 0.4));
    bx(1.1, 2.82, w0 + 0.03, w1 - 0.03, 7, 17, H.quilt, H.quiltD, dk(H.quiltD, 0.2), dk(H.quiltD, 0.45));
    var qa = Q(1.1, w0 + 0.03, 17), qb = Q(2.82, w0 + 0.03, 17), qc = Q(2.82, w1 - 0.03, 17), qd = Q(1.1, w1 - 0.03, 17);
    poly(g, [qa, qb, qc, qd], H.quilt);
    for (var m = 1.3; m < 2.8; m += 0.4) { var l0 = Q(m, w0 + 0.03, 17), l1 = Q(m, w1 - 0.03, 17); line(g, l0[0], l0[1], l1[0], l1[1], mix(H.quilt, H.trim, 0.45)); }
    for (var m2 = w0 + 0.3; m2 < w1 - 0.2; m2 += 0.4) for (var m3 = 1.3; m3 < 2.7; m3 += 0.8) { var d = Q(m3 + (k & 1) * 0.2, m2, 17); if (TF) { R(g, d[0] - 1, d[1], 3, 1, H.trim); R(g, d[0], d[1] - 1, 1, 3, H.trim); } else { R(g, d[0], d[1], 1, 1, '#ffffff'); R(g, d[0] - 1, d[1], 3, 1, H.trim); R(g, d[0], d[1] - 1, 1, 3, H.trim); } }
    var e0 = Q(1.1, w0 + 0.03, 17), e1 = Q(1.1, w1 - 0.03, 17); line(g, e0[0], e0[1], e1[0], e1[1], H.trim);
    bx(0.28, 1.0, w0 + 0.18, w1 - 0.18, 15, 21, '#fffaf0', '#f0e6d2', '#d8ccb0', mix(CREAMD, '#5a4a60', 0.4));
    // a trunk at the foot, with a theme band
    var t0 = w0 + 0.3, t1 = w1 - 0.3;
    bx(3.05, 3.7, t0, t1, 0, 11, mix(wood[0], '#ffffff', 0.1), wood[1], wood[2]);
    var tb = Q(3.7, (t0 + t1) / 2, 6); R(g, tb[0] - 1, tb[1] - 4, 3, 7, H.trim); R(g, tb[0], tb[1] - 1, 1, 2, OUT);
    var ft = Q(3.05, (t0 + t1) / 2, 11); R(g, ft[0] - 2, ft[1], 5, 1, H.trim);
    return rectOf([Q(0, w0, 0), Q(0, w1, 40), Q(3.7, w0, 0), Q(3.7, w1, 0)], 2);
  }

  // ------------------------------------------------------------------ paint one house
  var ART = {};
  function paintHouse(id) {
    L.setGeom(GEOM);
    if (ART[id]) return ART[id];
    var H = HOUSES[id], TF = id === 'thornfox';
    var K = L.roomKit({
      seed: TF ? 3131 : 4141, planks: H.planks, plaster: H.plaster, wains: H.wains,
      postsR: [[0, 3], [40, 3], [96, 3], [156, 3]], postsL: [[0, 3], [76, 3], [124, 3]], door: { u0: DOORU },
      rug: function (ix, iy) {
        var d = Math.pow((ix - 4.9) / 2.1, 2) + Math.pow((iy - 4.9) / 1.6, 2);
        if (d > 1) return null; if (d > 0.86) return H.trim; if (d > 0.72) return H.d;
        var star = Math.abs(ix - 4.9) / 0.9 + Math.abs(iy - 4.9) / 0.65;
        if (star < 1) return star < 0.45 ? H.t : H.ac;
        return ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) ? H.c : mix(H.c, H.d, 0.4);
      },
      decor: function (WR, WL) {
        var r = rng(TF ? 77 : 88), n, u;
        (function () {       // v18: a door on the right wall (near the corner) to this house's common room
          var F2 = WR.F, D2 = WR.D, cu0 = CDOORU, cw0 = CDOORW;
          F2(cu0 - 3, 0, cw0 + 6, 56, D2('#8e7464')); F2(cu0 - 3, 0, 3, 56, D2('#a8987c')); F2(cu0 + cw0, 0, 3, 56, D2('#6e5a48'));
          F2(cu0, 0, cw0, 46, D2('#2a1a14')); F2(cu0 + 1, 32, cw0 - 2, 13, D2(H.d));
          [cu0, cu0 + cw0 / 2].forEach(function (lu) { var lw = cw0 / 2 - 1; F2(lu, 3, lw, 29, D2('#7a5a3a')); F2(lu, 3, lw, 1, D2('#4a2c1c')); for (var pq = 3; pq < lw; pq += 4) F2(lu + pq, 4, 1, 27, D2('#5a3e28')); F2(lu + 1, 4, 1, 27, D2('#c8955f')); F2(lu, 30, lw, 2, D2(IRON[1])); });
          F2(cu0 + cw0 / 2 - 3, 13, 6, 8, GOLDD); F2(cu0 + cw0 / 2 - 2, 14, 4, 6, GOLD); F2(cu0 + cw0 / 2 - 2, 19, 4, 1, GOLDH);
          F2(cu0 - 3, 46, cw0 + 6, 9, D2(WOODD)); F2(cu0 - 3, 54, cw0 + 6, 1, D2(GOLDD)); F2(cu0 - 3, 46, cw0 + 6, 1, D2(GOLD));
        })();
        if (TF) {       // hanging vines on both walls
          [[WR, 160, 'R'], [WL, 128, 'L']].forEach(function (pr) {
            var W = pr[0], len = pr[1];
            for (u = 4; u < len - 4; u += 7 + (r() * 9 | 0)) {
              var len2 = 14 + (r() * 22 | 0), x = u; for (n = 0; n < len2; n++) { x += (r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0); W.F(x, 100 - n, 1, 1, W.D(n % 5 === 0 ? '#5aa04a' : '#3f7a3a')); if (n % 4 === 2) W.F(x + (r() < 0.5 ? -1 : 1), 100 - n, 2, 1, W.D('#7ac45a')); }
              if (r() < 0.4) W.F(x, 100 - len2, 2, 2, W.D('#c8402a'));
            }
          });
        } else {        // little stars and a pencilled constellation across the upper plaster
          [[WR, 160], [WL, 128]].forEach(function (pr) {
            var W = pr[0], len = pr[1];
            for (n = 0; n < len / 4; n++) { var sx = 4 + (r() * (len - 8) | 0), sy = 56 + (r() * 40 | 0); W.F(sx, sy, 1, 1, '#ffffff'); if (r() < 0.3) { W.F(sx - 1, sy, 3, 1, '#e8e0ff'); W.F(sx, sy - 1, 1, 3, '#e8e0ff'); } }
          });
        }
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k, x, y;
    var add = function (s) { art.statics.push(s); return s; };

    // ---- beds (painted back to front)
    var bedRects = [];
    var BTXT = TF ?
      [['Bed one. The quilt has the shape of a very large leaf and the shape of a very small hill. Possibly both.', 'A burrow-bed: you do not get into it so much as sink beneath it.'],
       ['Bed two. Three socks and a carrot have been found under it in the past week. All are accounted for. The carrot is "borrowed".', 'A Thornfox bed, made with hospital corners and a hint of mischief.'],
       ['Bed three. Hospital corners, and a note under the pillow: "I know you looked."', 'The bramble headboard has thorns. They are decorative. Mostly.'],
       ['Bed four. A fox tail is stitched onto the quilt. Nobody remembers who did it. Everybody remembers laughing.', 'Neatest bed in the room. Thornfox is neat the way a trap is neat.']] :
      [['Bed one. The quilt is stitched with tiny stars that wink when you are not looking. It has not been caught yet.', 'A bed for people who stay up too late and call it astronomy.'],
       ['Bed two. A silver moth is embroidered on the pillow. It has been embroidered flying away. It is still there.', 'Warm, dark and faintly glittery. You could lose a sock here for a hundred years.'],
       ['Bed three. The headboard is shaped like two huge pale wings. Do not lean on it. It is not for flying.', 'Nobody has ever got up in this bed before noon, on principle.'],
       ['Bed four. A little sign: "Do not wake. Moths are in session."', 'A bed that smells of cold nights and clean linen.']];
    drawOrder();
    function drawOrder() { [0, 2, 1, 3].forEach(function (bi) { bedRects[bi] = drawBed(g, id, BEDS[bi], bi); }); }
    bedRects.forEach(function (rc, bi) { add({ x: rc.x, y: rc.y, w: rc.w, h: rc.h, texts: BTXT[bi] }); });

    // ---- the study desk under the window, a chair, the lamp / lantern
    var dx0 = 3.7, dx1 = 5.6, dy0 = 0.15, dy1 = 1.15, dz = 21;
    shadowOn(g, 4.65, 0.7, 28, 9);
    box(g, dx0, dy0, dx1, dy1, 0, dz, '#8a6a3a', dk('#8a6a3a', 0.2), dk('#8a6a3a', 0.4));
    box(g, dx0 - 0.04, dy0 - 0.02, dx1 + 0.04, dy1 + 0.04, dz, dz + 3, '#b08a52', '#8a6a3a', '#6e542e', '#4a3418');
    var dr = P(dx0 + 0.5, dy1, 11); R(g, dr[0] - 3, dr[1] - 3, 7, 6, '#6e542e'); R(g, dr[0] - 2, dr[1] - 2, 5, 4, '#8a6a3a'); R(g, dr[0], dr[1], 2, 1, GOLD);
    var cs = P(4.65, 1.95); shadowOn(g, 4.65, 1.95, 8, 3);
    R(g, cs[0] - 5, cs[1] - 12, 2, 12, WOODD); R(g, cs[0] + 4, cs[1] - 12, 2, 12, WOODD); R(g, cs[0] - 5, cs[1] - 28, 12, 16, OUT); R(g, cs[0] - 4, cs[1] - 27, 10, 14, '#7a5a30'); R(g, cs[0] - 3, cs[1] - 25, 8, 10, H.c);
    R(g, cs[0] - 6, cs[1] - 12, 14, 3, OUT); R(g, cs[0] - 5, cs[1] - 12, 12, 2, H.c); R(g, cs[0] - 5, cs[1] - 12, 12, 1, mix(H.c, '#ffffff', 0.3));
    var dtop = P(4.65, 0.65, dz + 3);       // the desk top centre
    // desk clutter: an open book, an inkpot and quill, a stack of letters
    R(g, dtop[0] - 14, dtop[1] - 4, 11, 5, '#f6ecd8'); R(g, dtop[0] - 14, dtop[1] - 4, 11, 1, '#fff'); R(g, dtop[0] - 9, dtop[1] - 4, 1, 5, '#a89a84'); R(g, dtop[0] - 13, dtop[1] - 2, 3, 1, '#a89a84'); R(g, dtop[0] - 7, dtop[1] - 2, 3, 1, '#a89a84');
    R(g, dtop[0] + 8, dtop[1] - 4, 5, 4, OUT); R(g, dtop[0] + 9, dtop[1] - 3, 3, 3, '#2a2060'); R(g, dtop[0] + 11, dtop[1] - 12, 1, 9, '#f6ecd8'); R(g, dtop[0] + 12, dtop[1] - 12, 2, 5, '#e8e4f0');
    R(g, dtop[0] + 1, dtop[1] - 2, 7, 3, OUT); R(g, dtop[0] + 2, dtop[1] - 1, 5, 2, '#fbf3da'); R(g, dtop[0] + 2, dtop[1] - 3, 5, 1, '#e8dcc0');
    add({ x: P(dx1, dy1, 0)[0] - 3, y: P(dx0, dy0, dz + 14)[1] - 4, w: P(dx0, dy1, 0)[0] - P(dx1, dy1, 0)[0] + 8, h: P(dx1, dy1, 0)[1] - P(dx0, dy0, dz + 14)[1] + 6,
      texts: TF ? ['The study desk. A half-finished essay: "Why Thornfox Always Wins: A Modest Proposal." It is eleven pages long and mostly arrows.', 'An inkpot, a quill with a chewed end, and a drawer that has been "borrowed" from another house.']
                : ['The study desk. A half-finished essay: "On the Brightness of Things I Cannot Reach." It is mostly doodles of moths.', 'An inkpot, a quill, and a star chart under the blotter that someone is clearly not supposed to have.'] });

    // ---- the lamp (desk): a bramble lantern or a moth lamp, with glow
    var lp = P(5.1, 0.45, dz + 3);
    if (TF) {
      R(g, lp[0] - 4, lp[1] - 12, 9, 12, OUT); R(g, lp[0] - 3, lp[1] - 11, 7, 10, '#2c5a2a'); R(g, lp[0] - 2, lp[1] - 9, 5, 6, '#ffd070'); R(g, lp[0] - 1, lp[1] - 8, 3, 3, '#fff0b0'); R(g, lp[0] - 4, lp[1] - 13, 9, 2, GOLDD);
      line(g, lp[0] - 3, lp[1] - 11, lp[0] + 3, lp[1] - 2, '#7ac45a'); line(g, lp[0] + 3, lp[1] - 11, lp[0] - 3, lp[1] - 2, '#7ac45a');
      halo(gg, lp[0], lp[1] - 7, 26, '#ffb860', 0.6); halo(mg, lp[0], lp[1] - 7, 12, '#ffd070', 0.25);
    } else {
      R(g, lp[0] - 3, lp[1] - 3, 7, 3, GOLDD); R(g, lp[0], lp[1] - 8, 1, 6, GOLDD);
      disc(g, lp[0], lp[1] - 11, 3, 3, OUT); disc(g, lp[0], lp[1] - 11, 2, 2, '#fff6d8');
      [-1, 1].forEach(function (sd) { for (var q = 0; q < 3; q++) { R(g, lp[0] + sd * (3 + q * 2) - 1, lp[1] - 14 + q, 3, 4 - q, q % 2 ? '#a898e0' : '#cfc4ff'); R(g, lp[0] + sd * (3 + q * 2), lp[1] - 13 + q, 1, 1, '#ffffff'); } });
      halo(gg, lp[0], lp[1] - 10, 24, '#cfc4ff', 0.55); halo(mg, lp[0], lp[1] - 10, 14, '#a898e0', 0.4);
    }

    // ---- the left-wall shelf between the second bed and the door (a puzzle shelf / a book shelf)
    var shf = function (p, r3, zi) {
      var q = r3();
      if (TF && q < 0.22) {             // puzzle cubes
        R(g, p[0] - 3, p[1] - 6, 7, 7, OUT); R(g, p[0] - 2, p[1] - 5, 5, 5, '#b8884a'); R(g, p[0] - 2, p[1] - 5, 5, 1, '#e8c070'); R(g, p[0], p[1] - 4, 1, 4, '#6a4a2a'); R(g, p[0] - 2, p[1] - 3, 5, 1, '#6a4a2a'); return 0.34;
      }
      if (!TF && q < 0.2) {             // a tiny brass orrery
        disc(g, p[0], p[1] - 4, 3, 3, OUT); disc(g, p[0], p[1] - 4, 2, 2, '#a898e0'); R(g, p[0] - 4, p[1] - 4, 9, 1, GOLD); R(g, p[0], p[1] - 1, 1, 2, GOLDD); return 0.3;
      }
      var hh = 6 + (r3() * 4 | 0), cols = TF ? ['#3f7a3a', '#d8964a', '#7a5a2a', '#5aa04a', '#a8433f'] : ['#6a4aa8', '#45307a', '#8a78c8', '#cfc4ff', '#2f4a7a'], col = cols[(r3() * 5) | 0];
      for (var n = 0; n < 3; n++) { R(g, p[0] - 3 + n * 2, p[1] - hh + (n & 1), 2, hh - (n & 1), OUT); R(g, p[0] - 3 + n * 2, p[1] - hh + 1 + (n & 1), 1, hh - 1 - (n & 1), n === 1 ? mix(col, '#ffffff', 0.3) : col); R(g, p[0] - 3 + n * 2, p[1] - hh + 3, 1, 1, GOLDH); }
      return 0.36;
    };
    K.shelf('L', 4.85, 5.85, [14, 30], TF ? 91 : 92, false, shf);
    add({ x: P(0.4, 5.85, 0)[0] - 3, y: P(0.4, 4.85, 46)[1] - 4, w: P(0.4, 4.85, 0)[0] - P(0.4, 5.85, 0)[0] + 8, h: P(0.4, 5.85, 0)[1] - P(0.4, 4.85, 46)[1] + 6,
      texts: TF ? ['The puzzle shelf. Every box on it is locked. Every box has a note: "The key is in another box."', 'Wooden puzzles, rope tricks and a book called "Escape Rooms: A Beginner\'s Guide (Chapter 1: Do Not Panic)".']
                : ['The shelf of star books. "A Complete Index of the Night, vol. 1 of 1 (it grows)." Several are labelled DO NOT READ AFTER MIDNIGHT. They have been read after midnight.', 'Tiny brass orreries, a moth in a jar (labelled "decorative"), and a lot of very tall books.'] });

    // ---- the house banner on the right wall above the gap between the two right-wall beds
    var bn = wallBlit(g, 'R', 7.7, 0.03, 44, bannerCanvas(id));
    add({ x: bn.x - 1, y: bn.y, w: bn.w + 2, h: bn.h, texts: [TF ? 'Thornfox: "Clever paws, sharp wits." A fox curled inside a bramble ring. The fox looks a little too smug.' : 'Starmoth: "We find our way by night." A moth carrying a four-point star. The moth looks like it knows a shortcut.'] });

    // ---- corner details: a bramble in a pot (Thornfox) / a brass telescope (Starmoth), in the front-right corner
    var cp = P(8.9, 6.8);
    shadowOn(g, 8.9, 6.8, 14, 5);
    if (TF) {
      R(g, cp[0] - 8, cp[1] - 12, 17, 3, OUT); R(g, cp[0] - 7, cp[1] - 11, 15, 2, '#c08a4a'); R(g, cp[0] - 7, cp[1] - 9, 15, 9, OUT); R(g, cp[0] - 6, cp[1] - 9, 13, 8, '#9a6838'); R(g, cp[0] - 6, cp[1] - 9, 3, 8, '#c08a4a');
      var rr = rng(61); for (k = 0; k < 90; k++) { var a = rr() * 6.283, rad = rr() * 18; R(g, cp[0] + Math.cos(a) * rad * 0.9, cp[1] - 20 - Math.sin(a) * rad * 0.9 + rad * rad / 40, 2, 2, rr() < 0.5 ? '#3f7a3a' : (rr() < 0.7 ? '#5aa04a' : '#7ac45a')); }
      for (k = 0; k < 5; k++) { R(g, cp[0] - 10 + k * 5, cp[1] - 24 + (k * 3) % 6, 2, 2, '#c8402a'); R(g, cp[0] - 10 + k * 5, cp[1] - 24 + (k * 3) % 6, 1, 1, '#f08a6a'); }
      add({ x: cp[0] - 20, y: cp[1] - 44, w: 41, h: 46, texts: ['A pot of blackberry bramble. It is not "growing wild". It is growing exactly where the Thornfoxes put it. Do not eat the berries. Do admire them.', 'The bramble rustles. It is listening for passwords.'] });
    } else {
      line(g, cp[0] - 8, cp[1], cp[0], cp[1] - 18, '#5a4a30'); line(g, cp[0] + 8, cp[1], cp[0], cp[1] - 18, '#5a4a30'); line(g, cp[0], cp[1], cp[0], cp[1] - 18, '#7a6a48');
      R(g, cp[0] - 7, cp[1] - 1, 15, 2, OUT);
      poly(g, [[cp[0] - 3, cp[1] - 20], [cp[0] + 3, cp[1] - 24], [cp[0] + 20, cp[1] - 36], [cp[0] + 15, cp[1] - 40]], OUT);
      poly(g, [[cp[0] - 2, cp[1] - 20], [cp[0] + 3, cp[1] - 23], [cp[0] + 19, cp[1] - 35], [cp[0] + 15, cp[1] - 38]], '#c8a868'); line(g, cp[0] - 1, cp[1] - 21, cp[0] + 17, cp[1] - 36, GOLDH);
      R(g, cp[0] + 17, cp[1] - 41, 4, 4, OUT); R(g, cp[0] + 18, cp[1] - 40, 2, 2, '#7a58c8');
      add({ x: cp[0] - 12, y: cp[1] - 44, w: 36, h: 46, texts: ['A brass telescope aimed out of the window at nothing in particular. The label says: "Property of Starmoth. Do not point at Thornfox. (They will point back.)"', 'You look through it. It is a lovely view of the inside of the lens cap. Someone has been there before you.'] });
    }

    // ---- the window (the right wall, over the desk): a click shows the view
    art.windowRect = rectOf([P(3.45, 0, 34), P(5.45, 0, 80)], 3);
    art.statics.unshift({ id: 'window', x: art.windowRect.x, y: art.windowRect.y, w: art.windowRect.w, h: art.windowRect.h + 6, stop: true, fn: function (sc) { sc.say(def(id).windowLine(sc.curT)); } });

    // ---- the Starmoth star chart (left wall, over the aisle) and the Thornfox burrow door (left wall, at the foot of the aisle)
    if (!TF) {
      var ch = cvs(22, 17), cq = ch.g; R(cq, 0, 0, 22, 17, GOLDD); R(cq, 1, 1, 20, 15, '#2a2058');
      var sr = rng(9); for (k = 0; k < 26; k++) R(cq, 2 + (sr() * 18 | 0), 2 + (sr() * 13 | 0), 1, 1, sr() < 0.3 ? '#ffffff' : '#cfc4ff');
      [[4, 5], [8, 8], [12, 6], [16, 10], [14, 13]].forEach(function (s, j, a) { if (j) { cq.fillStyle = 'rgba(207,196,255,0.7)'; line(cq, a[j - 1][0], a[j - 1][1], s[0], s[1], '#8a78c8'); } R(cq, s[0] - 1, s[1], 3, 1, '#ffffff'); R(cq, s[0], s[1] - 1, 1, 3, '#ffffff'); });
      R(cq, 17, 3, 3, 1, '#e84a5a'); R(cq, 18, 2, 1, 3, '#e84a5a');          // the "YOU ARE HERE" pin
      var cb = wallBlit(g, 'L', 2.0, 0.03, 46, ch.c);
      art.statics.unshift({ id: 'starmoth-star-chart', x: cb.x, y: cb.y, w: cb.w, h: cb.h, egg: 'starmoth-star-chart', text: 'A star chart, pencilled over by generations of students. One pin reads YOU ARE HERE. It is stuck in the middle of the dark patch labelled "Not a star. Just the bed." Somebody has underlined it twice.' });
      art.eggs['starmoth-star-chart'] = { sx: cb.x + cb.w - 3, sy: cb.y + 4 };
    } else {
      var bd = P(0.04, 2.55, 0);
      R(g, bd[0] - 9, bd[1] - 16, 18, 17, OUT); R(g, bd[0] - 8, bd[1] - 15, 16, 15, '#6a4a2a'); for (k = -6; k < 8; k += 4) R(g, bd[0] + k, bd[1] - 14, 1, 13, '#4e3418');
      R(g, bd[0] - 6, bd[1] - 13, 12, 11, OUT); disc(g, bd[0], bd[1] - 8, 5, 6, OUT); disc(g, bd[0], bd[1] - 8, 4, 5, '#8a5a2a'); R(g, bd[0] - 3, bd[1] - 12, 2, 6, '#b8884a'); R(g, bd[0] + 2, bd[1] - 8, 1, 2, GOLD); R(g, bd[0] - 1, bd[1] - 10, 2, 2, GOLDD);
      R(g, bd[0] - 10, bd[1] - 20, 20, 2, '#7ac45a'); for (k = -9; k < 10; k += 3) R(g, bd[0] + k, bd[1] - 21 + (k & 1), 2, 2, '#3f7a3a');           // a wreath the size of a doormat
      R(g, bd[0] - 7, bd[1] + 1, 15, 3, OUT); R(g, bd[0] - 6, bd[1] + 1, 13, 2, '#c8a050'); R(g, bd[0] - 4, bd[1] + 1, 9, 1, '#f6e0a0');                    // a welcome mat
      art.statics.unshift({ id: 'thornfox-burrow-door', x: bd[0] - 11, y: bd[1] - 23, w: 22, h: 29, egg: 'thornfox-burrow-door', text: 'A tiny round door at the foot of the wall, a wreath the size of a button, and a mat that says WELCOME (SMALL). A card: "Gone to the other dormitory. Back in a season. - Mouse." Nobody has ever seen Mouse. Nobody has ever seen Mouse\'s other dormitory either.' });
      art.eggs['thornfox-burrow-door'] = { sx: bd[0] + 8, sy: bd[1] - 20 };
    }

    // ---- the second egg: a puzzle box on the Thornfox desk / a moth on the Starmoth desk lamp
    if (TF) {
      var pb = P(4.15, 0.95, dz + 3);
      R(g, pb[0] - 6, pb[1] - 8, 13, 9, OUT); R(g, pb[0] - 5, pb[1] - 7, 11, 7, '#b8884a'); R(g, pb[0] - 5, pb[1] - 7, 11, 2, '#e8c070'); R(g, pb[0] - 5, pb[1] - 4, 11, 1, '#7a5a2a'); R(g, pb[0], pb[1] - 7, 1, 7, '#7a5a2a');
      R(g, pb[0] - 3, pb[1] - 6, 2, 1, '#3f7a3a'); R(g, pb[0] + 2, pb[1] - 3, 2, 1, '#d8964a'); R(g, pb[0] - 4, pb[1] - 2, 1, 1, '#c8402a'); R(g, pb[0] + 4, pb[1] - 6, 1, 1, '#ffffff');
      art.statics.unshift({ id: 'thornfox-puzzle-box', x: pb[0] - 8, y: pb[1] - 12, w: 17, h: 15, egg: 'thornfox-puzzle-box', text: 'A puzzle box. Written on the lid: "SOLVE ME." You do. Inside is a smaller puzzle box: "NICE TRY." You solve that one too. Inside: a slip of paper. "The answer was the lid." It has been the lid all along.' });
      art.eggs['thornfox-puzzle-box'] = { sx: pb[0] + 8, sy: pb[1] - 11 };
    } else {
      var mp = [lp[0] + 6, lp[1] - 18];
      R(g, mp[0] - 4, mp[1] - 1, 4, 3, '#cfc4ff'); R(g, mp[0] + 1, mp[1] - 1, 4, 3, '#cfc4ff'); R(g, mp[0] - 1, mp[1] - 1, 3, 4, OUT); R(g, mp[0], mp[1], 1, 3, '#8a78c8'); R(g, mp[0] - 2, mp[1] - 2, 1, 1, '#ffffff'); R(g, mp[0] + 2, mp[1] - 2, 1, 1, '#ffffff'); R(g, mp[0] - 3, mp[1] - 3, 1, 1, OUT); R(g, mp[0] + 3, mp[1] - 3, 1, 1, OUT);
      halo(mg, mp[0], mp[1], 6, '#cfc4ff', 0.5);
      art.statics.unshift({ id: 'starmoth-lamp-moth', x: lp[0] - 8, y: lp[1] - 26, w: 24, h: 28, egg: 'starmoth-lamp-moth', text: 'A moth circles the moth lamp. It is not trying to get to the light. It is, in its own words, "inspecting the competition." It flutters off and says, quite clearly: "Excuse me, that is MY lamp."' });
      art.eggs['starmoth-lamp-moth'] = { sx: mp[0] + 8, sy: mp[1] - 6 };
    }

    // ---- candles on the right wall and the left wall, and a sconce by the door
    [[3.1, 0.05, 54], [9.4, 0.05, 54], [0.05, 5.65, 54], [0.05, 0.25, 54]].forEach(function (s2) { var p = P(s2[0], s2[1], s2[2]); R(g, p[0] - 1, p[1] - 3, 3, 6, GOLDD); K.candle(p[0], p[1] + 1, 5, false); });

    // ---- the door back to the staircase (left wall): a click goes through
    var hdA = P(0.05, (DOORU + DOORW) / 16, 0), hdB = P(0.05, DOORU / 16, 0), hdT = P(0.05, DOORU / 16, 55);
    var ccA = P(CDOORU / 16, 0.05, 0), ccB = P((CDOORU + CDOORW) / 16, 0.05, 0), ccT = P(CDOORU / 16, 0.05, 55), cpl = cvs(26, 9), cq = cpl.g;
    R(cq, 0, 0, 26, 9, GOLDD); R(cq, 1, 1, 24, 7, H.d); for (var cn = 0; cn < 7; cn++) { R(cq, 3 + cn * 3, 2, 2, 5, cn % 2 ? H.t : H.ac); R(cq, 3 + cn * 3, 4, 2, 1, H.d); }
    var ccP = P((CDOORU + CDOORW / 2) / 16, 0.05, 62); g.drawImage(cpl.c, Math.round(ccP[0] - 13), Math.round(ccP[1] - 4));
    art.statics.unshift({ id: 'common-door', x: ccA[0] - 3, y: ccT[1] - 3, w: ccB[0] - ccA[0] + 6, h: ccB[1] - ccT[1] + 3, stop: true, fn: function (sc) { var k = 'common-' + id; if (GW.Interior.go && GW.Interior.rooms().indexOf(k) >= 0) GW.Interior.go(k); else sc.say('The door to the ' + H.name + ' common room.', (ccA[0] + ccB[0]) / 2, ccT[1], 'parch'); } });
    art.statics.unshift({ id: 'stair-door', x: hdA[0] - 3, y: hdT[1] - 3, w: hdB[0] - hdA[0] + 6, h: hdA[1] - hdT[1] + 3, stop: true, fn: function (sc) { goStairs(sc, (hdA[0] + hdB[0]) / 2, hdT[1]); } });
    var plq = cvs(30, 9), pq = plq.g; R(pq, 0, 0, 30, 9, GOLDD); R(pq, 1, 1, 28, 7, H.d);
    (TF ? 'THORNFOX' : 'STARMOTH').split('').forEach(function (ch, n) { /* the name is spelt by small tick marks (a legend of the house) */ R(pq, 2 + n * 3, 2, 2, 5, n % 2 ? H.t : H.ac); R(pq, 2 + n * 3, 4, 2, 1, H.d); });
    var pb2 = wallBlit(g, 'L', 5.55, 0.03, 66, plq.c); void pb2;

    // ---- sparkles over the eggs are handled by the scene; the floor under the beds gets a little contact shadow
    L.finishKit(K);
    art.houseId = id;
    ART[id] = art;
    return art;
  }

  // ------------------------------------------------------------------ overlays: the window (day/dusk/night), the open door, the sun shaft
  function overlaysHouse(id) {
    L.setGeom(GEOM);
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {}, TF = id === 'thornfox';
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = 14, u0 = 56, v0 = 35, k, v, night = kind === 'night', dusk = kind === 'dusk', rr = rng(kind.length * 7 + (TF ? 1 : 2));
      for (k = 0; k < 28; k++) {
        var dx = k + 0.5 - r, topv = v0 + 43 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
        for (v = v0; v < topv; v++) {
          var f = (v - v0) / 43, col;
          if (TF) {
            col = night ? mix('#10183a', '#243066', f) : dusk ? mix('#f0a070', '#6a4a9a', f) : mix('#e8f4ff', '#7ab8ec', f);
            if (v < v0 + 7) col = night ? '#0e2a1c' : dusk ? '#3a4a30' : '#4f8f48';                                           // the hill
            else if (v < v0 + 12 && ((k + (v >> 1)) % 5 < 3)) col = night ? '#14361f' : dusk ? '#4a5a38' : '#5aa04a';          // hedge tops
          } else {
            col = night ? mix('#0a0a28', '#2a1e6a', f) : dusk ? mix('#3a2a78', '#8a5aa8', f) : mix('#2a2a78', '#5a4ab0', f);    // the Starmoth window is always night: a little paler by day
            var band = Math.abs((v - v0) * 0.6 - (k - 6) * 0.9 + 14); if (band < 4) col = mix(col, night ? '#6a4ac8' : '#8a6ad8', 0.45 - band * 0.09);   // a nebula ribbon
          }
          var lead = (v === v0 + 21 && k > 0) || k === 13 || k === 14;
          R(g, u0 + k, WH - v, 1, 1, lead ? (night ? '#1a1228' : '#5a4a50') : col);
        }
      }
      if (TF) {
        if (night) { disc(g, u0 + 20, WH - (v0 + 34), 3, 3, '#fff2c0'); for (k = 0; k < 7; k++) R(g, u0 + 3 + k * 4, WH - (v0 + 25 + (k * 5) % 11), 1, 1, '#fff6d8'); for (k = 0; k < 6; k++) R(g, u0 + 2 + k * 5, WH - (v0 + 8 + (k * 3) % 8), 1, 1, '#ffe070'); }       // moon, stars, fireflies
        else if (dusk) { disc(g, u0 + 9, WH - (v0 + 22), 4, 3, '#ffd070'); R(g, u0 + 18, WH - (v0 + 9), 4, 3, '#c8602a'); }
        else { for (k = 0; k < 3; k++) R(g, u0 + 3 + k * 9, WH - (v0 + 33 + (k * 3) % 5), 8, 1, 'rgba(255,255,255,0.85)'); R(g, u0 + 18, WH - (v0 + 10), 5, 3, '#d8803a'); R(g, u0 + 17, WH - (v0 + 12), 2, 2, '#d8803a'); R(g, u0 + 22, WH - (v0 + 12), 2, 2, '#d8803a'); R(g, u0 + 18, WH - (v0 + 10), 2, 1, '#f6ecd8'); }   // a fox on the hill
      } else {
        for (k = 0; k < 30; k++) { var sxx = u0 + 2 + (rr() * 24 | 0), syy = WH - (v0 + 4 + (rr() * 38 | 0)); R(g, sxx, syy, 1, 1, rr() < 0.3 ? '#ffffff' : '#cfc4ff'); if (rr() < 0.15) { R(g, sxx - 1, syy, 3, 1, '#e8e0ff'); R(g, sxx, syy - 1, 1, 3, '#e8e0ff'); } }
        disc(g, u0 + 19, WH - (v0 + 33), 3, 3, '#f0ecff'); disc(g, u0 + 20, WH - (v0 + 34), 3, 3, night ? '#1a1060' : '#3a2a90');   // a crescent moon
      }
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH);            // the staircase door ajar: a glimpse of pale stone and gold light
    R(dw.g, DOORU, WH - 46, DOORW, 46, '#3a3050'); R(dw.g, DOORU + 2, WH - 44, DOORW - 4, 42, '#8a82a8'); R(dw.g, DOORU + 5, WH - 40, DOORW - 10, 36, '#cfc8e0'); R(dw.g, DOORU + 8, WH - 36, DOORW - 16, 32, '#f2c44e'); R(dw.g, DOORU + 10, WH - 30, 4, 4, '#fff0b0');
    R(dw.g, DOORU, WH - 40, 3, 36, '#8a5a34'); R(dw.g, DOORU + DOORW - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, DOORU, WH - 44, DOORW, 2, '#4a2c1c');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(3.7, 0, 74), P(5.3, 0, 74), P(6.6, 3.4, 0), P(4.8, 3.6, 0)], TF ? 'rgba(255,226,160,0.30)' : 'rgba(207,196,255,0.26)'); out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people: two students per house who live here
  var STUDENTS = {
    thornfox: [['Tibbs Underhay', 0xe4b68e, 0xf2c452, false, false], ['Bea Thistle', 0xdba474, 0xd8d8e4, true, false]],
    starmoth: [['Ada Quill', 0x8f5e3c, 0x2a2030, true, true], ['Lark Wynn', 0xf4d2b2, 0x5cc8b4, false, false]]
  };
  var LINES = {
    thornfox: [
      { desk: ['Do not look at my essay. It is a surprise. To me.', 'If I solve this puzzle I win. If I do not, I have a very fancy paperweight.'], chat: ['Bet you cannot guess which house won the points this week.', 'I did not borrow Cobb\'s socks. I am merely looking after them.'], shelf: ['This box says the key is in another box. I am slightly worried about the second box.'], hub: ['Reading. Mostly the same page.'], sleep: ['Zzz... the answer... was the lid...', 'Mmf. Wrong door. Wrong... zzz.'], click: ['Thornfox! Clever paws, sharp wits. Also fast feet, if the headmistress is coming.', 'Shh. I am pretending to study.'] },
      { desk: ['Letters from home. Mostly asking if I eat my greens. I am in a house with a bramble pot, Mum.'], chat: ['I vote we do not tell the Headmistress about the carrot.'], shelf: ['Hmm. A box inside a box inside a box. It is boxes all the way down.'], hub: ['This book has no pictures and it is the best one.'], sleep: ['Zzz... nobody... saw me... zzz...', 'Snrk. Fox... in the... hmm... zzz.'], click: ['Mind the bramble. It remembers faces.', 'We are very quiet. We are extremely quiet. The noise is not us.'] }
    ],
    starmoth: [
      { desk: ['Charting the sky tonight. If the sky would hold still, I would be done by now.', 'I have drawn the Kettle seven times. Seven different kettles.'], chat: ['I did not stay up till dawn. Dawn stayed up with me.', 'The moth on the lamp says it is better than ours.'], scope: ['There! A tiny blue dot. ...Oh. It is a pin.'], hub: ['Reading. By starlight. And by a very polite candle.'], sleep: ['Zzz... the Kettle... is boiling... zzz...', 'Mm. Five more... constellations... zzz.'], click: ['Starmoth: we find our way by night. In the daytime we mostly find our way to bed.', 'Shh. The stars are listening. They are gossips.'] },
      { desk: ['Poetry. It rhymes "moth" with "cloth" and with nothing else, which is a problem.'], chat: ['I told you. The moon is just a very large lamp with excellent PR.'], scope: ['Everything is upside-down in this thing. Including my sandwich. Hmm.'], hub: ['A book about birds. I am reading it for the moths. They are in the index.'], sleep: ['Zzz... moth... wings... zzz...', 'Mm. Twinkle. Twinkle. Hmm. Twin... zzz.'], click: ['The window is always night. Nobody knows why. We like not asking.', 'Lights out soon. Or whenever the moths say.'] }
    ]
  };
  function asleep(t, idx) { var s = 0.84 + idx * 0.04, w = 0.2 + idx * 0.02; return t >= s || t < w; }
  function makePerson(id, idx) {
    var H = HOUSES[id], s = STUDENTS[id][idx], bed = idx ? 'bedB' : 'bedA', by = idx ? 3.75 : 1.35, TF = id === 'thornfox';
    var look = L.prep({ key: 'dorm-' + id + idx, skin: s[1], hair: s[2], dress: hex(H.c), shawl: hex(H.t), apron: null, shoe: 0x3a2a30, hat: hex(H.d), kerchief: s[3], short: !s[3], glasses: s[4], pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
    var ln = LINES[id][idx], spots = {
      door: { x: 0.8, y: 6.75, face: 'left' }, entry: { x: 2.0, y: 6.6 }, hub: { x: 4.8, y: 4.9, face: 'down', anim: 'read', act: 'Reading on the rug', wait: [5000, 8000] },
      mid: { x: 3.9, y: 2.75 }, aisle: { x: 2.3, y: 2.55 },
      chatA: { x: 4.1, y: 5.3, face: 'right', act: 'Chatting by the rug', wait: [4000, 7000] }, chatB: { x: 5.3, y: 5.1, face: 'left', act: 'Chatting by the rug', wait: [4000, 7000] },
      desk: { x: 4.65, y: 1.95, z: 4, face: 'up', anim: 'sit', act: TF ? 'Puzzling at the study desk' : 'Charting stars at the study desk', wait: [6000, 9000] },
      shelf: { x: 1.3, y: 5.35, face: 'left', anim: 'reach', act: TF ? 'Fiddling with the puzzle shelf' : 'Hunting for a star book', wait: [4000, 6000] },
      scope: { x: 8.0, y: 6.2, face: 'right', anim: 'reach', act: TF ? 'Poking the bramble pot' : 'Squinting through the telescope', wait: [4000, 6000] }
    };
    spots[bed] = { x: 1.15, y: by, z: 9, face: 'down', act: 'Fast asleep', wait: [60000, 60000] };
    var edges = { door: ['entry'], entry: ['door', 'hub', 'shelf', 'chatA'], hub: ['entry', 'mid', 'chatA', 'chatB', 'scope'], mid: ['hub', 'aisle', 'desk'], aisle: ['mid', bed], desk: ['mid'], shelf: ['entry', 'hub'], chatA: ['entry', 'hub'], chatB: ['hub'], scope: ['hub'] };
    edges[bed] = ['aisle'];
    var day = ['desk', 'chatA', 'shelf', 'hub', 'scope', 'chatB'];
    return {
      name: s[0], role: 'Student, ' + H.name, look: look, leaveAct: 'Slipping out for supper', awayAct: 'Out of the dormitory', sleepIdx: idx, bedKey: bed,
      present: function () { return true; },
      start: function (t) { return asleep(t, idx) ? bed : (idx ? 'chatB' : 'desk'); },
      spots: spots, edges: edges,
      next: function (at, t) {
        if (asleep(t, idx)) return bed;
        var o = day.filter(function (q) { return q !== at && (idx ? q !== 'desk' : q !== 'chatB'); }); return o[(Math.random() * o.length) | 0];
      },
      lines: { desk: ln.desk, chatA: ln.chat, chatB: ln.chat, shelf: ln.shelf, scope: ln.scope || ln.shelf, hub: ln.hub, read: ln.hub, sit: ln.desk, click: ln.click, bedA: ln.sleep, bedB: ln.sleep, arrive: ['Back. Did anyone touch the bramble?'], leave: ['Supper! Save me the potatoes.'] }
    };
  }

  // a sleeper under the quilt (drawn over the made bed), sized for a left-wall bed centred on iy = c
  function sleeperCanvas(c, hair, skin, quilt, trim) {
    var Ly = layer(), q = Ly.g, p, n, qd = mix(quilt, '#2a1830', 0.12);   // v16: sleeper quilt tone matched to the shaded bed
    for (n = 0; n < 5; n++) { p = P(1.15 + n * 0.34, c, 17 + (n === 1 ? 4 : n === 2 ? 3 : 1)); disc(q, p[0], p[1] - 2, 9, 5, OUT); disc(q, p[0], p[1] - 2, 8, 4, qd); R(q, p[0] - 6, p[1] - 5, 11, 1, mix(quilt, '#ffffff', 0.12)); }
    var e0 = P(1.1, c + 0.5, 20), e1 = P(2.7, c + 0.5, 17); line(q, e0[0], e0[1], e1[0], e1[1], trim);
    var hp = P(0.62, c, 24);
    disc(q, hp[0] - 1, hp[1] - 1, 6, 5, OUT); disc(q, hp[0] - 1, hp[1] - 1, 5, 4, hair);
    disc(q, hp[0] + 2, hp[1] + 1, 5, 4, OUT); disc(q, hp[0] + 2, hp[1] + 1, 4, 3, skin);
    R(q, hp[0], hp[1] + 1, 2, 1, dk(hex2(skin), 0.55)); R(q, hp[0] + 3, hp[1] + 2, 2, 1, dk(hex2(skin), 0.55)); R(q, hp[0] + 2, hp[1] + 3, 2, 1, '#b86a5a');
    return Ly.c;
  }
  function hex2(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }

  // ------------------------------------------------------------------ register the rooms
  var DEFS = {};
  function def(id) { return DEFS[id]; }
  function addHouse(id, title, sub, windowDay, windowNight) {
    var H = HOUSES[id];
    DEFS[id] = {
      key: H.key, geom: GEOM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
      zonePoly: function () { return null; },
      title: title, sub: sub, subClosed: sub,
      paint: function () { return paintHouse(id); }, overlays: function () { return overlaysHouse(id); },
      closed: function () { return false; },
      windowLine: function (t) { var n = L.nightOf(t != null ? t : 0.4).night; return n > 0.5 ? windowNight : windowDay; },
      build: function (sc, art) {
        var A = sc.A, T0 = 'gwi-' + H.key + '-', cr = L.crisp;
        sc.sleep = [];
        STUDENTS[id].forEach(function (s, idx) {
          var hx = H.sleepers[idx], cvs2 = sleeperCanvas(idx ? 3.75 : 1.35, hex2(hx.hair), hex2(hx.skin), H.quilt, H.trim);
          cr(sc, T0 + 'sl' + idx, cvs2);
          sc.sleep.push({ img: A(sc.add.image(0, 0, T0 + 'sl' + idx).setOrigin(0, 0).setDepth(60).setAlpha(0)), a: 0, zT: 1500 + idx * 1700 });
        });
        sc.zzT = 0; ambOn(sc, 'bedroom');
      },
      tick: function (sc, dt, t, time) {
        sc.curT = t; if (sc.closing && sc.ambOff) sc.ambOff();
        var k = Math.min(1, dt / 300), br = Math.round(Math.sin(time / 900) * 0.6);
        sc.people.forEach(function (v) {
          var sl = sc.sleep[v.pd.sleepIdx]; if (!sl) return;
          var on = !v.away && !v.leaving && !v.path.length && v.at === v.pd.bedKey && v.alpha > 0.5;
          if (on) { v.sp.setVisible(false); if (v.sh) v.sh.setVisible(false); }
          sl.a += ((on ? 1 : 0) - sl.a) * k; sl.img.setAlpha(sl.a); sl.img.y = sl.a > 0.02 ? br * (v.pd.sleepIdx ? -1 : 1) : 0;
          if (on) { sl.zT -= dt; if (sl.zT <= 0) { sl.zT = 2800 + Math.random() * 1800; var hp = P(0.7, v.pd.sleepIdx ? 3.75 : 1.35, 30); sc.puff(hp[0] + 6, hp[1] - 6, 'gwi-zzz', -11, 2600, 5245); } }
        });
      },
      people: [makePerson(id, 0), makePerson(id, 1)]
    };
    GW.Interior.addRoom(DEFS[id]);
  }
  addHouse('thornfox', 'Thornfox House', 'Dormitory · "Clever paws, sharp wits"',
    'Out of the window: a green hill, a hedge, and a fox sitting very still on the top. It is probably the Thornfox mascot. It is looking this way. It knows.',
    'Out of the window: moonlit hedges and a handful of fireflies, one of them wearing what looks like a tiny scarf. The fox has gone to bed. Probably.');
  addHouse('starmoth', 'Starmoth House', 'Dormitory · "We find our way by night"',
    'The window shows a night sky, even at noon. Nobody knows why. The stars are in no hurry. A single moth drifts across the glass and appears to be taking notes.',
    'The window shows the night sky the way the night sky is supposed to look. A moth is silhouetted on the glass. The stars are very polite about it.');

  GW.Interior.EGGS.push(
    { id: 'thornfox-puzzle-box', room: 'house-thornfox', label: 'A puzzle box on a Thornfox desk. Inside: a smaller puzzle box. Inside that: a note saying "The answer was the lid."' },
    { id: 'thornfox-burrow-door', room: 'house-thornfox', label: 'A tiny round door at the foot of the Thornfox wall, with a button-sized wreath and a note from a creature called Mouse.' },
    { id: 'starmoth-star-chart', room: 'house-starmoth', label: 'A star chart in the Starmoth dorm with a pin reading YOU ARE HERE stuck in the dark patch labelled "Not a star. Just the bed."' },
    { id: 'starmoth-lamp-moth', room: 'house-starmoth', label: 'A moth circling the Starmoth moth lamp, loudly inspecting the competition. It says: "Excuse me, that is MY lamp."' }
  );
})();
