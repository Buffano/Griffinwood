/* Griffinwood Village - js/interior-houses-1.js (v15)
 * Two house dormitories, reached from the Great Staircase (the Staircase's house doors call GW.Interior.go('house-ember') / ('house-tidewing')).
 * Both are noZone rooms registered with GW.Interior.addRoom() from one config-driven kit, with the same layout:
 *   door back to 'staircase' on the left wall, a window on the right wall, FOUR beds (two on the right wall, two on the left), a reading table,
 *   a rug, a trunk, the house banner with its crest, and two students who are always around (reading, chatting, warming up, then sleeping at night).
 *  - 'house-ember'    Ember Hart: red and gold. A hearth (animated fire, glow), antler headboards with gold studs, flame-stitched quilts, antler hooks.
 *                     Eggs: 'ember-toast-warmer', 'ember-antler-socks'.   Students: Rowan Ash, Cobb Harrow.
 *  - 'house-tidewing' Tidewing: blue and aqua. Hammock-style beds on driftwood frames, rope, a fishing net, glowing shell lamps, a porthole, rippling
 *                     window light.   Eggs: 'tidewing-bottled-tide', 'tidewing-gull-sentry'.   Students: Pip Marrow, Mira Fenn.
 * Audio (optional, fail soft): GW.Audio.setRoomAmbience('bedroom') (cleared on leaving).
 * Self-contained: needs only interior.js. All art, characters and jokes are original; nods live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 10, ny: 9, wh: 112 }, DOOR = { u: 104, w: 24 }, CDOOR = { u: 10, w: 24 };   // v18: CDOOR = the door to the common room (right wall)
  var CREAM = '#f6ecd8', CREAMD = '#d8ccb0';

  // ------------------------------------------------------------------ small helpers (same shapes as interior-bedroom.js, kept local so this file stands alone)
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  function shadowOn(g, ix, iy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(ix, iy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function dk(c, t) { return mix(c, '#1c1020', t == null ? 0.45 : t); }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf, edge) {   // an iso box: top, left face (+iy side), right face (+ix side), a darker edge on the silhouette
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
    if (edge !== false) {
      var e = edge || dk(lf, 0.55), a = P(x0, y1, z0), b = P(x1, y1, z0), c = P(x1, y0, z0), d = P(x0, y1, z1), f = P(x1, y1, z1), h = P(x1, y0, z1), k = P(x0, y0, z1);
      line(g, a[0], a[1], b[0], b[1], e); line(g, b[0], b[1], c[0], c[1], e); line(g, a[0], a[1], d[0], d[1], e); line(g, b[0], b[1], f[0], f[1], dk(e, 0.2)); line(g, c[0], c[1], h[0], h[1], e);
      line(g, d[0], d[1], k[0], k[1], e); line(g, k[0], k[1], h[0], h[1], e);
      line(g, d[0], d[1], f[0], f[1], mix(top, '#ffffff', 0.35)); line(g, f[0], f[1], h[0], h[1], mix(top, '#ffffff', 0.18));
    }
  }
  function octo(x0, y0, x1, y1, z, cut) { var cx = (x1 - x0) * cut, cy = (y1 - y0) * cut; return [P(x0 + cx, y0, z), P(x1 - cx, y0, z), P(x1, y0 + cy, z), P(x1, y1 - cy, z), P(x1 - cx, y1, z), P(x0 + cx, y1, z), P(x0, y1 - cy, z), P(x0, y0 + cy, z)]; }
  function puff(g, x0, y0, x1, y1, z, h, col, cut) {            // a soft rounded cushion / pillow / quilt bump, lit from the top left
    cut = cut || 0.22; var cx = (x1 - x0) * cut, cy = (y1 - y0) * cut, lfc = mix(col, '#6a5a78', 0.2), rfc = mix(col, '#4a3a60', 0.42), mdc = mix(col, '#5a4a70', 0.3), ed = mix(col, '#2a1830', 0.55);
    function face(ax, ay, bx, by, c) { poly(g, [P(ax, ay, z), P(bx, by, z), P(bx, by, z + h), P(ax, ay, z + h)], c); }
    face(x0 + cx, y1, x1 - cx, y1, lfc); face(x0, y1 - cy, x0 + cx, y1, mix(lfc, '#ffffff', 0.12)); face(x1 - cx, y1, x1, y1 - cy, mdc); face(x1, y1 - cy, x1, y0 + cy, rfc);
    poly(g, octo(x0, y0, x1, y1, z + h, cut), mix(col, '#ffffff', 0.18));
    var o = octo(x0, y0, x1, y1, z + h, cut), i; for (i = 0; i < o.length; i++) { var q = o[(i + 1) % o.length]; if (i >= 2 && i <= 5) line(g, o[i][0], o[i][1], q[0], q[1], i >= 3 ? mix(col, '#ffffff', 0.05) : mix(col, '#ffffff', 0.32)); }
    var b0 = octo(x0, y0, x1, y1, z, cut); for (i = 3; i <= 6; i++) { var q2 = b0[(i + 1) % b0.length]; line(g, b0[i][0], b0[i][1], q2[0], q2[1], ed); }
  }
  function amb(fn, a) { try { if (GW.Audio && typeof GW.Audio[fn] === 'function') GW.Audio[fn](a); } catch (e) { /* audio is optional */ } }
  var curAmb = null;
  function ambOn(sc, key) {
    curAmb = key; amb('setRoomAmbience', key); sc.ambKey = key;
    var off = function () { if (sc.ambKey === key && curAmb === key) { curAmb = null; amb('setRoomAmbience', null); } sc.ambKey = null; };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function goRoom(sc, key, soft, ax, ay) { if (GW.Interior.go && GW.Interior.rooms().indexOf(key) >= 0) GW.Interior.go(key); else sc.say(soft, ax, ay, 'parch'); }
  function wp(side, u, v) { return side === 'R' ? P(u / 16, 0, v) : P(0, u / 16, v); }           // wall-space point -> screen
  function wallRect(side, u0, u1, v0, v1) {
    var p = [wp(side, u0, v0), wp(side, u1, v0), wp(side, u0, v1), wp(side, u1, v1)], xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys); return { x: x0, y: y0, w: Math.max.apply(null, xs) - x0, h: Math.max.apply(null, ys) - y0 };
  }
  function discF(F, cx, cy, r, col) { for (var j = -r; j <= r; j++) { var w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); F(cx - w, cy + j, w * 2 + 1, 1, col); } }
  function pix(F, ox, oy, pts, col, flip) { pts.forEach(function (p) { F(ox + (flip ? -p[0] : p[0]), oy + p[1], 1, 1, col); }); }
var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], W: ['101', '101', '101', '111', '101'], X: ['101', '101', '010', '101', '101'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink) {            // flat brass plaque with 3x5 pixel text (drawn unsheared so it stays readable)
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, GOLDD); R(q, 1, 1, w - 2, h - 2, '#2a1830');
    lines.forEach(function (l, li) {
      var x = 2, y = 2 + li * 6; for (i = 0; i < l.length; i++) {
        if (l[i] === ' ') { x += 2; continue; }
        (FONT[l[i]] || FONT.I).forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); });
        x += 4;
      }
    });
    return c.c;
  }

  // ------------------------------------------------------------------ the beds: four per room, two on the right wall (heads at iy 0.1) and two on the left (heads at ix 0.1)
  var BEDS = [
    { id: 'L1', side: 'L', x0: 0.1, y0: 1.3 }, { id: 'L2', side: 'L', x0: 0.1, y0: 3.4 },
    { id: 'R1', side: 'R', x0: 3.1, y0: 0.1 }, { id: 'R2', side: 'R', x0: 6.6, y0: 0.1 }
  ];
  var BLEN = 2.0, BWID = 1.1;
  function mapper(b) { return b.side === 'R' ? function (a, c) { return [b.x0 + c, b.y0 + a]; } : function (a, c) { return [b.x0 + a, b.y0 + c]; }; }     // (a along the bed from the head, c across) -> (ix, iy)
  function bx(g, b, a0, a1, c0, c1, z0, z1, top, lf, rf, edge) { var m = mapper(b), p = m(a0, c0), q = m(a1, c1); box(g, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), z0, z1, top, lf, rf, edge); }
  function pf(g, b, a0, a1, c0, c1, z, h, col, cut) { var m = mapper(b), p = m(a0, c0), q = m(a1, c1); puff(g, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), z, h, col, cut); }
  function bp(b, a, c, z) { var p = mapper(b)(a, c); return P(p[0], p[1], z); }
  function antlerPair(g, x, y, col, hi) {
    [-1, 1].forEach(function (s) {
      var pts = [[4, 0, 8, -5], [8, -5, 7, -11], [8, -5, 13, -7], [7, -9, 11, -12], [7, -11, 6, -15]];
      pts.forEach(function (p) { line(g, x + s * p[0], y + p[1], x + s * p[2], y + p[3], OUT); });
      pts.forEach(function (p) { line(g, x + s * p[0], y + p[1], x + s * p[2], y + p[3], col); line(g, x + s * p[0] + 1, y + p[1], x + s * p[2] + 1, y + p[3], col); });
      line(g, x + s * 4, y - 1, x + s * 8, y - 6, hi);
    });
  }
  function sleeperCanvas(b, who, zTop, bodyZ, after) {         // a sleeper under the quilt on the bed (drawn over the made bed)
    var Ly = layer(), q = Ly.g, m = mapper(b), W = BWID / 2;
    pf(q, b, 0.62, BLEN - (after ? 0.3 : 0.1), W - 0.34, W + 0.34, bodyZ, after ? 6 : 5, mix(who.quilt, '#2a1830', 0.12), 0.3);   // v16: quilt tone matched to the shaded bed
    var e2 = bp(b, 0.7, W + 0.2, bodyZ + 5), e3 = bp(b, BLEN - (after ? 0.4 : 0.2), W + 0.2, bodyZ + 5); line(q, e2[0], e2[1], e3[0], e3[1], who.trim);
    var hp = bp(b, 0.36, W, zTop + 4);                              // the head on the pillow
    disc(q, hp[0] - 1, hp[1] - 1, 6, 5, OUT); disc(q, hp[0] - 1, hp[1] - 1, 5, 4, who.hair);
    disc(q, hp[0] + 1, hp[1] + 1, 5, 4, OUT); disc(q, hp[0] + 1, hp[1] + 1, 4, 3, who.skin);
    R(q, hp[0] - 1, hp[1] + 1, 2, 1, dk(who.skin, 0.55)); R(q, hp[0] + 2, hp[1] + 2, 2, 1, dk(who.skin, 0.55)); R(q, hp[0] + 1, hp[1] + 3, 2, 1, '#b86a5a');
    if (who.cap) { disc(q, hp[0] - 2, hp[1] - 2, 5, 3, OUT); disc(q, hp[0] - 2, hp[1] - 2, 4, 2, who.cap); R(q, hp[0] - 5, hp[1] - 1, 8, 1, mix(who.cap, '#ffffff', 0.45)); }
    return Ly.c;
  }

  // ------------------------------------------------------------------ per-house config
  var CREST = {
    ember: ['...#....', '..##.#..', '..####..', '.######.', '.######.', '.##..##.', '..####..', '...##...'],
    tidewing: ['......##', '....####', '..######', '.#######', '########', '........', '.##..##.', '#..##..#']
  };
  function look(key, skin, hair, h, kerchief) { return L.prep({ key: key, skin: skin, hair: hair, dress: parseInt(h.c.slice(1), 16), shawl: parseInt(h.t.slice(1), 16), apron: null, shoe: 0x3a2a30, hat: parseInt(h.d.slice(1), 16), kerchief: kerchief, short: !kerchief, glasses: false, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 }); }
  var EMBER = {
    key: 'house-ember', short: 'ember', name: 'EMBER HART', c: '#b8343c', d: '#7c2030', t: GOLD, crest: CREST.ember, seed: 5101,
    title: 'Ember Hart Dormitory', sub: 'Four beds, one hearth, a great deal of toast', subClosed: 'Quiet. The hearth ticks',
    planks: ['#c88a5a', '#a8683c', '#7a4a2a', '#5a321e', '#dca472'],
    plaster: [['#f8e6c8', '#efd4ae', '#dcba90'], ['#dcc29c', '#ccaa80', '#b49068']],
    wains: { base: '#3e1a22', panel: '#7c2030', hi: '#b8343c', lo: '#2a1018', rail: '#d8b060', mid: '#5a1828' },
    frame: '#8a7a6a', quilt: '#b8343c', trim: GOLD,
    rug: function (ix, iy) {
      var d = Math.pow((ix - 5.8) / 2.3, 2) + Math.pow((iy - 4.6) / 1.5, 2); if (d > 1) return null; if (d > 0.88) return '#e8c060'; if (d > 0.78) return '#5a1018';
      var lz = Math.abs(ix - 5.8) / 1.3 + Math.abs(iy - 4.6) / 0.85; if (lz < 1) return lz < 0.5 ? '#f2c44e' : '#e07a2a';
      return ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) ? '#9a2430' : '#8a1c2a';
    },
    students: [
      { name: 'Rowan Ash', role: 'Ember Hart student', look: look('stu2', 0xf2ceac, 0xc25a2c, { c: '#b8343c', d: '#7c2030', t: GOLD }, false), skin: '#f2ceac', hair: '#c25a2c', bed: 'bedA', sleepFrom: 0.90, sleepTo: 0.24 },
      { name: 'Cobb Harrow', role: 'Ember Hart student', look: look('stu5', 0xf9d8b6, 0x7a3e22, { c: '#b8343c', d: '#7c2030', t: GOLD }, false), skin: '#f9d8b6', hair: '#7a3e22', bed: 'bedB', sleepFrom: 0.93, sleepTo: 0.26 }
    ],
    lines: {
      fire: ['Warm hands, warm heart, slightly singed sleeve.', 'The fire is on a very strict toast schedule.'],
      table: ['Charms homework. The ink keeps trying to leave the page.', 'If I stare at this essay hard enough it might finish itself.'],
      seat: ['This stool has opinions about my posture.', 'Reading about dragons. Very slowly. Dragons are slow readers too, probably.'],
      chat: ['I heard the Tidewing lot have hammocks. Hammocks! Imagine the audacity.', 'Do you think the antlers can hear us?'],
      win: ['The courtyard is doing that thing where it looks peaceful.', 'Nobody is on the lawn. Suspicious.'],
      trunk: ['Where is my other sock. Where is ANY sock.', 'The trunk smells of woodsmoke and old pudding.'],
      bed: ['Making the bed. The quilt is winning.', 'These flame stitches are itchy. Proudly itchy.'],
      sleep: ['Zzz... one more slice... zzz.', 'Mmm... the stag... was the toast... zzz.'],
      arrive: ['Home. Warm. Toast.'], click: ['Welcome to Ember Hart. Mind the antlers. Mind the toast.', 'Shh, keep it down, or the hearth will start telling its stories.']
    },
    windowLine: function (t) { return L.nightOf(t != null ? t : 0.4).night > 0.5 ? 'The courtyard under the moon, one lantern lit at the far gate. Somebody is out there tiptoeing back from the kitchens with a cake.' : 'The academy courtyard: a lawn, a fountain and a first-year being chased by a goose. It is an ordinary Ember afternoon.'; }
  };
  var TIDEWING = {
    key: 'house-tidewing', short: 'tidewing', name: 'TIDEWING', c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0', crest: CREST.tidewing, seed: 5202,
    title: 'Tidewing Dormitory', sub: 'Four hammocks, one gull, no regrets', subClosed: 'Quiet. Something drips, rhythmically',
    planks: ['#cdb890', '#b8a07a', '#8e7a58', '#766448', '#e0d0b0'],
    plaster: [['#e6f2f0', '#d4e6e6', '#b8d2d6'], ['#c4d6d8', '#b4cace', '#9cb6bc']],
    wains: { base: '#14284a', panel: '#2f6fa8', hi: '#5a9ad0', lo: '#0e1c36', rail: '#a8e0e0', mid: '#244e80' },
    frame: '#b8a890', quilt: '#2f6fa8', trim: '#a8e0e0',
    rug: function (ix, iy) {
      var d = Math.pow((ix - 5.8) / 2.3, 2) + Math.pow((iy - 4.6) / 1.5, 2); if (d > 1) return null; if (d > 0.88) return '#a8e0e0'; if (d > 0.78) return '#1e4878';
      var wv = Math.sin(ix * 5 + Math.sin(iy * 3) * 1.3) * 0.5 + iy * 2; return (Math.floor(wv * 1.2) & 1) ? '#3a86c0' : '#2a70a8';
    },
    students: [
      { name: 'Pip Marrow', role: 'Tidewing student', look: look('stu0', 0xf6d2b0, 0x3a2a24, { c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0' }, false), skin: '#f6d2b0', hair: '#3a2a24', bed: 'bedA', sleepFrom: 0.90, sleepTo: 0.24 },
      { name: 'Mira Fenn', role: 'Tidewing student', look: look('stu4', 0xb97c52, 0x2a2030, { c: '#2f6fa8', d: '#1e4878', t: '#a8e0e0' }, true), skin: '#b97c52', hair: '#2a2030', cap: '#a8e0e0', bed: 'bedB', sleepFrom: 0.93, sleepTo: 0.26 }
    ],
    lines: {
      fire: ['The porthole is warm today. The sea must be in a good mood.', 'Listen. The wall is humming. It is always humming.'],
      table: ['Tide tables. Nobody can tell me which tide.', 'I am charting the dormitory. It keeps moving, gently.'],
      seat: ['This barrel is excellent. Nobody asks what is inside it.', 'Knotting. I am up to forty knots and one disaster.'],
      chat: ['Ember Hart have a hearth. We have a gull. I think we won.', 'Pass the rope. No, the other rope.'],
      win: ['The harbour looks very far away from up here. Good.', 'A seagull is judging me from the roof.'],
      trunk: ['My trunk has sand in it. I have never been to the beach with this trunk.', 'Dry socks! A rumour, until now.'],
      bed: ['Hammock check. Still swinging. Still mine.', 'The quilt has waves. The waves have waves.'],
      sleep: ['Zzz... the tide... is in... zzz.', 'Mmm... gull... on the... prefect list... zzz.'],
      arrive: ['Home. Swing. Sleep.'], click: ['Welcome to Tidewing. Mind the gull. Do not mind the damp.', 'Ssh. The hammocks are mid-swing.']
    },
    windowLine: function (t) { return L.nightOf(t != null ? t : 0.4).night > 0.5 ? 'A silver path across the harbour and one lantern boat that has clearly lost its way. A gull is also awake, and cross about it.' : 'The harbour glitters beyond the academy roofs. A sail is making slow, confident progress toward lunch.'; }
  };

  // ------------------------------------------------------------------ walls
  function bannerW(F, D, u, h) {                  // a hanging banner with the house crest (rod at the top of the wall, swallow tail)
    F(u - 1, 106, 10, 1, D(GOLDD)); F(u - 1, 105, 1, 2, D(GOLD)); F(u + 8, 105, 1, 2, D(GOLD));
    F(u, 74, 8, 31, D(h.c)); F(u, 74, 1, 31, D(mix(h.c, '#ffffff', 0.2))); F(u + 7, 74, 1, 31, D(h.d));
    F(u, 72, 3, 2, D(h.c)); F(u + 5, 72, 3, 2, D(h.c)); F(u + 3, 73, 2, 1, D(h.d));
    F(u, 100, 8, 1, D(h.t)); F(u, 77, 8, 1, D(h.t));
    h.crest.forEach(function (row, r) { for (var c = 0; c < 8; c++) if (row[c] === '#') F(u + c, 88 + (7 - r), 1, 1, D(h.t)); });
  }
  function wallDecor(cfg, WR, WL, arch) {
    var T = cfg, H = cfg;
    // the window (right wall, u 70..102; the glass is in the overlays)
    arch(WR.F, 67, 38, 31, 51, WR.D(T.frame)); arch(WR.F, 70, 32, 34, 45, WR.D('#2a2840'));
    WR.F(64, 29, 44, 3, WR.D(mix(T.frame, '#ffffff', 0.2))); WR.F(64, 29, 44, 1, WR.D(mix(T.frame, '#000000', 0.2)));
    if (T.short === 'ember') {
      [[58, 1], [104, -1]].forEach(function (cu) { var u = cu[0]; WR.F(u, 30, 10, 54, WR.D('#7c2030')); WR.F(u, 30, 1, 54, WR.D('#b8343c')); WR.F(u + 9, 30, 1, 54, WR.D('#4a1018')); WR.F(u + 3, 34, 1, 46, WR.D('#9a2a38')); WR.F(u + 6, 34, 1, 46, WR.D('#9a2a38')); WR.F(u - 1, 54, 12, 2, WR.D(GOLD)); });
      WR.F(56, 84, 56, 3, WR.D(GOLDD)); WR.F(56, 86, 56, 1, WR.D(GOLD));
    } else {
      [[60, 1], [104, -1]].forEach(function (cu) { var u = cu[0]; WR.F(u, 30, 8, 50, WR.D('#c8dede')); WR.F(u, 30, 1, 50, WR.D('#e8f4f2')); WR.F(u + 7, 30, 1, 50, WR.D('#8ab0b6')); for (var sv = 34; sv < 78; sv += 4) WR.F(u + 1, sv, 6, 1, WR.D('#a8c6c8')); WR.F(u + 3, 38, 2, 2, WR.D('#8a6a3a')); WR.F(u + 3, 62, 2, 2, WR.D('#8a6a3a')); });
      WR.F(58, 82, 52, 2, WR.D('#9a7a4a')); for (var kk = 60; kk < 108; kk += 7) { discF(WR.F, kk, 79, 2, WR.D(['#f0e4c8', '#a8e0e0', '#e8a090'][((kk - 60) / 7) % 3 | 0])); }
    }
    // the door back to the Staircase (left wall)
    var u0 = DOOR.u, ow = DOOR.w;
    WL.F(u0 - 3, 0, ow + 6, 56, WL.D('#8e7464')); WL.F(u0 - 3, 0, 3, 56, WL.D('#a8987c')); WL.F(u0 + ow, 0, 3, 56, WL.D('#6e5a48'));
    WL.F(u0, 0, ow, 46, WL.D('#2a1a14')); WL.F(u0 + 1, 32, ow - 2, 13, WL.D(H.d));
    [u0, u0 + ow / 2].forEach(function (lu) { var lw = ow / 2 - 1; WL.F(lu, 3, lw, 29, WL.D('#7a5a3a')); WL.F(lu, 3, lw, 1, WL.D('#4a2c1c')); for (var pq = 3; pq < lw; pq += 4) WL.F(lu + pq, 4, 1, 27, WL.D('#5a3e28')); WL.F(lu + 1, 4, 1, 27, WL.D('#c8955f')); WL.F(lu, 30, lw, 2, WL.D(IRON[1])); });
    WL.F(u0 + ow / 2 - 3, 13, 6, 8, GOLDD); WL.F(u0 + ow / 2 - 2, 14, 4, 6, GOLD); WL.F(u0 + ow / 2 - 2, 19, 4, 1, GOLDH);
    WL.F(u0 - 3, 46, ow + 6, 9, WL.D(WOODD)); WL.F(u0 - 3, 54, ow + 6, 1, WL.D(GOLDD)); WL.F(u0 - 3, 46, ow + 6, 1, WL.D(GOLDD));
    // v18: a second door, on the right wall near the corner, to this house's common room
    var cu0 = CDOOR.u, cw0 = CDOOR.w, F2 = WR.F, D2 = WR.D;
    F2(cu0 - 3, 0, cw0 + 6, 56, D2('#8e7464')); F2(cu0 - 3, 0, 3, 56, D2('#a8987c')); F2(cu0 + cw0, 0, 3, 56, D2('#6e5a48'));
    F2(cu0, 0, cw0, 46, D2('#2a1a14')); F2(cu0 + 1, 32, cw0 - 2, 13, D2(H.d));
    [cu0, cu0 + cw0 / 2].forEach(function (lu) { var lw = cw0 / 2 - 1; F2(lu, 3, lw, 29, D2('#7a5a3a')); F2(lu, 3, lw, 1, D2('#4a2c1c')); for (var pq = 3; pq < lw; pq += 4) F2(lu + pq, 4, 1, 27, D2('#5a3e28')); F2(lu + 1, 4, 1, 27, D2('#c8955f')); F2(lu, 30, lw, 2, D2(IRON[1])); });
    F2(cu0 + cw0 / 2 - 3, 13, 6, 8, GOLDD); F2(cu0 + cw0 / 2 - 2, 14, 4, 6, GOLD); F2(cu0 + cw0 / 2 - 2, 19, 4, 1, GOLDH);
    F2(cu0 - 3, 46, cw0 + 6, 9, D2(WOODD)); F2(cu0 - 3, 54, cw0 + 6, 1, D2(GOLDD)); F2(cu0 - 3, 46, cw0 + 6, 1, D2(GOLDD));
    bannerW(WL.F, WL.D, 43, H); bannerW(WR.F, WR.D, 116, H);
    T.walls(cfg, WR, WL, arch);
  }

  // ------------------------------------------------------------------ the two themes' wall pieces and fixtures
  var ANTLER = [[0, 0], [-1, -1], [-2, -2], [-3, -4], [-3, -6], [-4, -8], [-4, -10], [-2, -4], [-4, -5], [-5, -6], [-4, -7], [-6, -8], [-5, -9], [-6, -11]];
  var T_EMBER = {
    walls: function (cfg, WR, WL) {
      // the hearth (right wall u 128..160): a stone breast, the fire opening, a mantel with antlers over it
      var F = WR.F, D = WR.D, r, k;
      F(126, 0, 34, 112, D('#9a8a78')); F(126, 0, 2, 112, D('#b8a892')); F(158, 0, 2, 112, D('#6e5e50'));
      for (r = 0; r < 112; r += 6) for (k = 126 + ((r / 6) & 1) * 4; k < 160; k += 8) { F(k, r, 1, 6, D('#7a6a58')); F(k, r + 5, 8, 1, D('#7a6a58')); F(k + 1, r + 1, 5, 1, D('#b0a08a')); }
      var cu = 134; for (k = 0; k < 22; k++) { var dx = k + 0.5 - 11, top = 34 - 11 + Math.sqrt(Math.max(0, 121 - dx * dx)); F(cu + k, 0, 1, Math.round(top), D('#2a1a14')); }
      for (k = 0; k < 22; k++) { var dx2 = k + 0.5 - 11, top2 = 36 - 11 + Math.sqrt(Math.max(0, 144 - dx2 * dx2)); F(cu - 1 + k, 33, 1, 1, D('#5a4a3c')); }
      F(130, 50, 30, 4, D(WOODD)); F(130, 53, 30, 1, D(GOLD)); F(130, 50, 30, 1, D('#2a1a14'));
      var ant = [[143, 86]]; ant.forEach(function (a) { discF(F, a[0], a[1] - 2, 4, D('#d8c8a8')); F(a[0] - 3, a[1] - 3, 7, 1, D('#f2e6c8')); pix(F, a[0], a[1] + 2, ANTLER.map(function (p) { return [p[0], -p[1] - 4]; }), D('#e8dcc0'), false); pix(F, a[0], a[1] + 2, ANTLER.map(function (p) { return [p[0], -p[1] - 4]; }), D('#e8dcc0'), true); });
      // the antler hook board (left wall u 74..100): five antler hooks, four pairs of socks
      var G = WL.F, E = WL.D;
      G(73, 52, 28, 5, E(WOODD)); G(73, 56, 28, 1, E(GOLD)); G(73, 52, 28, 1, E('#2a1a14'));
      for (k = 0; k < 5; k++) { var hu = 77 + k * 5; G(hu, 46, 1, 7, E('#d8c8a8')); G(hu - 1, 46, 1, 2, E('#f2e6c8')); G(hu + 1, 49, 1, 2, E('#d8c8a8')); G(hu, 45, 1, 1, E('#f2e6c8')); }
      var sockC = [['#e8b030', '#b8343c'], ['#f6ecd8', '#7c2030'], ['#b8343c', '#f2c44e'], ['#d86a3a', '#f6ecd8']];
      for (k = 0; k < 4; k++) { var su = 77 + k * 5, sc = sockC[k]; G(su - 1, 36, 3, 9, E(sc[0])); G(su - 1, 40, 3, 1, E(sc[1])); G(su - 1, 43, 3, 1, E(sc[1])); G(su - 1, 34, 4, 2, E(sc[1])); G(su + 1, 36, 2, 9, E(mix(sc[0], '#000000', 0.18))); G(su - 2, 35, 1, 2, E(sc[0])); }
    }
  };
  var T_TIDEWING = {
    walls: function (cfg, WR, WL) {
      var F = WR.F, D = WR.D, r, k, j;
      // the porthole (right wall, centre u 146, v 58): a brass ring, bolts, dark teal glass with a ripple of light
      discF(F, 146, 58, 12, D('#6a4a22')); discF(F, 146, 58, 11, D('#c89a3c')); discF(F, 146, 58, 9, D('#8a6a2a')); discF(F, 146, 58, 8, D('#14405a'));
      for (j = -7; j <= 7; j++) { var w = Math.round(Math.sqrt(64 - j * j)); F(146 - w, 58 + j, w * 2 + 1, 1, D(mix('#14405a', '#3a9ab8', 0.5 + 0.5 * Math.sin(j * 0.9)))); }
      F(141, 62, 4, 1, D('#c8f0f0')); F(145, 55, 5, 1, D('#a8e0e0')); F(142, 52, 3, 1, D('#8acaca')); F(150, 61, 3, 1, D('#c8f0f0'));
      for (k = 0; k < 8; k++) { var a = k * Math.PI / 4; F(146 + Math.round(Math.cos(a) * 10.3) - 1, 58 + Math.round(Math.sin(a) * 10.3) - 1, 2, 2, D(GOLDH)); }
      F(135, 70, 22, 2, D('#8a6a2a')); F(135, 71, 22, 1, D('#c89a3c'));
      // the fishing net: rope diamonds draped between brass hooks, cork floats and a starfish
      var nu = 120, nv0 = 44; F(nu - 1, 98, 17, 2, D('#8a6a3a')); F(nu - 1, 98, 17, 1, D('#c8a060'));
      for (r = 0; r < 12; r++) { var rv = 96 - r * 4, off = (r & 1) * 2; for (k = 0; k < 16; k += 4) { F(nu + k + off, rv, 2, 1, D('#8a6a3a')); F(nu + k + off + 1, rv - 1, 2, 1, D('#8a6a3a')); F(nu + k + off + 2, rv - 2, 2, 1, D('#6a4a22')); F(nu + k + off + 3, rv - 3, 2, 1, D('#6a4a22')); F(nu + k + off + 4 - 1, rv, 2, 1, D('#6a4a22')); F(nu + k + off + 3, rv + 1, 2, 1, D('#8a6a3a')); } }
      for (k = 0; k < 3; k++) { discF(F, nu + 2 + k * 6, 96 - k * 11 % 17 - 6, 2, D(['#e8a050', '#f0e4c8', '#e8a050'][k])); }
      F(nu + 10, 54, 5, 5, D('#e8704a')); F(nu + 11, 52, 3, 9, D('#e8704a')); F(nu + 9, 56, 7, 1, D('#e8704a')); F(nu + 12, 56, 1, 1, D('#f6d0a0'));
      // the shelf on the left wall (u 74..100): brass bracket, bottles and shells
      var G = WL.F, E = WL.D;
      G(73, 54, 28, 3, E('#a88848')); G(73, 56, 28, 1, E('#d8b878')); G(73, 53, 28, 1, E('#6a4a22'));
      G(76, 49, 2, 5, E('#6a4a22')); G(96, 49, 2, 5, E('#6a4a22'));
      for (k = 0; k < 3; k++) { discF(G, 90 + k * 3, 57, 1, E(['#f0d8c8', '#e8a090', '#f0e4c8'][k])); }
    }
  };
  EMBER.T = T_EMBER; TIDEWING.T = T_TIDEWING;
  EMBER.walls = T_EMBER.walls; TIDEWING.walls = T_TIDEWING.walls;

  // ------------------------------------------------------------------ painting the room
  function stool(g, ix, iy, top, side) {
    shadowOn(g, ix, iy, 8, 3); var c = P(ix, iy);
    R(g, c[0] - 5, c[1] - 9, 2, 9, OUT); R(g, c[0] + 4, c[1] - 9, 2, 9, OUT); R(g, c[0] - 4, c[1] - 8, 1, 8, side); R(g, c[0] + 4, c[1] - 8, 1, 8, dk(side, 0.3));
    disc(g, c[0] + 0.5, c[1] - 11, 8, 4, OUT); disc(g, c[0] + 0.5, c[1] - 11, 7, 3, top); disc(g, c[0], c[1] - 12, 5, 2, mix(top, '#ffffff', 0.25));
  }
  function bedBase(g, b, cfg) {
    var m = mapper(b), c0 = m(BLEN / 2, BWID / 2); shadowOn(g, c0[0] + 0.1, c0[1] + 0.1, 32, 11);
  }
  function bedEmber(g, b, cfg) {
    var W = BWID, Ln = BLEN, T = cfg, i;
    bedBase(g, b, cfg);
    // headboard: carved wood with gold studs and an antler crown (behind everything else)
    bx(g, b, 0, 0.1, -0.03, W + 0.03, 0, 36, '#8a4a2a', '#6e3a22', '#5a2e1a');
    bx(g, b, 0, 0.1, -0.03, W + 0.03, 36, 39, '#c8955f', '#a86a3a', '#8a5a34');
    var hc = bp(b, 0.05, W / 2, 39); antlerPair(g, hc[0], hc[1] - 1, '#e4d6b8', '#fff4d8');
    [0.25, 0.55, 0.85].forEach(function (c) { var s = bp(b, 0.1, c, 27); R(g, s[0] - 1, s[1] - 1, 3, 3, OUT); R(g, s[0] - 1, s[1] - 1, 2, 2, GOLD); R(g, s[0] - 1, s[1] - 1, 1, 1, GOLDH); });
    var pn = bp(b, 0.1, W / 2, 16); R(g, pn[0] - 5, pn[1], 11, 1, '#5a2e1a'); R(g, pn[0] - 3, pn[1] + 2, 7, 1, '#5a2e1a');
    bx(g, b, 0, Ln, 0, W, 0, 9, '#a86a3a', '#7a4426', '#5e3220');
    bx(g, b, 0.1, Ln - 0.04, 0.05, W - 0.05, 9, 14, CREAM, CREAMD, '#bfb298');
    pf(g, b, 0.14, 0.64, 0.14, W - 0.14, 14, 4, CREAM, 0.3);
    pf(g, b, 0.68, Ln - 0.02, 0.04, W - 0.04, 14, 6, T.quilt, 0.16);
    // flame stitching: three gold tongues from the foot, each with a lighter heart
    [0.22, 0.55, 0.88].forEach(function (c, n) {
      var fa = Ln - 0.06, ln2 = n === 1 ? 0.62 : 0.46;
      poly(g, [bp(b, fa, c - 0.17, 20), bp(b, fa, c + 0.17, 20), bp(b, fa - ln2, c, 20)], GOLD);
      poly(g, [bp(b, fa, c - 0.08, 20), bp(b, fa, c + 0.08, 20), bp(b, fa - ln2 * 0.55, c, 20)], '#fff0a0');
    });
    var fe = bp(b, Ln - 0.02, 0.1, 20), fe2 = bp(b, Ln - 0.02, W - 0.1, 20); line(g, fe[0], fe[1], fe2[0], fe2[1], GOLDD);
    bx(g, b, Ln - 0.07, Ln, 0, W, 0, 16, '#8a4a2a', '#6e3a22', '#5a2e1a');
    bx(g, b, Ln - 0.07, Ln, 0, W, 16, 18, '#c8955f', '#a86a3a', '#8a5a34');
  }
  function bedTidewing(g, b, cfg) {
    var W = BWID, Ln = BLEN, T = cfg, i, N = 10;
    bedBase(g, b, cfg);
    function sag(a) { var s = (a - 0.14) / (Ln - 0.28); return 27 - 11 * Math.sin(Math.PI * Math.max(0, Math.min(1, s))); }
    function post(a, c) { bx(g, b, a - 0.05, a + 0.05, c - 0.05, c + 0.05, 0, 38, '#c8b088', '#8e7a58', '#766448'); }
    var DR = '#c8b088', DRL = '#8e7a58', DRR = '#766448';
    post(0.05, 0.04); post(0.05, W - 0.04);                                  // back (head) posts and crossbeam
    bx(g, b, 0.0, 0.1, 0.0, W, 36, 39, '#d8c498', DRL, DRR);
    var knot = bp(b, 0.05, W / 2, 41); R(g, knot[0] - 2, knot[1] - 1, 5, 3, OUT); R(g, knot[0] - 1, knot[1] - 1, 3, 2, '#e8dcc0'); R(g, knot[0] - 1, knot[1] - 4, 3, 3, OUT); R(g, knot[0], knot[1] - 4, 1, 2, '#a8e0e0');
    for (i = 0; i < N; i++) {                                                // the sling: strips, each with a rope edge
      var a0 = 0.14 + (Ln - 0.28) * i / N, a1 = 0.14 + (Ln - 0.28) * (i + 1) / N, z = (sag(a0) + sag(a1)) / 2;
      bx(g, b, a0, a1, 0.06, W - 0.06, z - 3, z, '#d8c498', '#a8905e', '#8a7448', '#6a5230');
    }
    [0.04, W - 0.04].forEach(function (c) { var p0 = bp(b, 0.14, c, 26), p1 = bp(b, 0.05, c, 36), q0 = bp(b, Ln - 0.14, c, 26), q1 = bp(b, Ln - 0.05, c, 36); line(g, p0[0], p0[1], p1[0], p1[1], '#e8dcc0'); line(g, q0[0], q0[1], q1[0], q1[1], '#e8dcc0'); });
    pf(g, b, 0.18, 0.62, 0.14, W - 0.14, 20, 4, '#f6f2e6', 0.3);              // pillow
    pf(g, b, 0.66, Ln - 0.14, 0.06, W - 0.06, 15, 6, T.quilt, 0.2);           // quilt with waves
    for (i = 0; i < 4; i++) {
      var a = 0.86 + i * 0.27, wv = []; for (var cc = 0.12; cc <= W - 0.1; cc += 0.12) wv.push(bp(b, a + 0.05 * Math.sin(cc * 9 + i), cc, 21));
      for (var q = 0; q < wv.length - 1; q++) line(g, wv[q][0], wv[q][1], wv[q + 1][0], wv[q + 1][1], i & 1 ? '#a8e0e0' : '#e8f8f8');
    }
    post(Ln - 0.05, 0.04); post(Ln - 0.05, W - 0.04);                        // front (foot) posts and crossbeam
    bx(g, b, Ln - 0.1, Ln, 0.0, W, 36, 39, '#d8c498', DRL, DRR);
    var kn2 = bp(b, Ln - 0.05, W / 2, 41); R(g, kn2[0] - 2, kn2[1] - 1, 5, 3, OUT); R(g, kn2[0] - 1, kn2[1] - 1, 3, 2, '#e8dcc0');
  }
  function paint(cfg) {
    L.setGeom(GEOM);
    if (cfg.art) return cfg.art;
    var K = L.roomKit({
      seed: cfg.seed, noWindow: true, door: { none: true, u0: DOOR.u }, postsR: [], postsL: [], planks: cfg.planks, plaster: cfg.plaster, wains: cfg.wains, rug: cfg.rug,
      decor: function (WR, WL, arch) { wallDecor(cfg, WR, WL, arch); }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, ember = cfg.short === 'ember', k, i;
    var add = function (s) { if (s.egg) art.statics.unshift(s); else art.statics.push(s); return s; };
    function rectOf(x0, y0, x1, y1, z0, z1, pad) { pad = pad || 3; var xs = [P(x0, y1, z0)[0], P(x1, y0, z0)[0]], ys = [P(x0, y0, z1)[1], P(x1, y1, z0)[1]]; return { x: Math.min(P(x0, y1, z0)[0], P(x1, y1, z0)[0]) - pad, y: P(x0, y0, z1)[1] - pad, w: P(x1, y0, z0)[0] - P(x0, y1, z0)[0] + 2 * pad, h: P(x1, y1, z0)[1] - P(x0, y0, z1)[1] + 2 * pad }; }
    // ---- beds, back to front: L1, R1, L2, trunk, R2
    var bedFn = ember ? bedEmber : bedTidewing, byId = {}; BEDS.forEach(function (b) { byId[b.id] = b; });
    function bedRect(b) { var m = mapper(b), p = m(0, 0), q = m(BLEN, BWID), x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]), y0 = Math.min(p[1], q[1]), y1 = Math.max(p[1], q[1]); return rectOf(x0, y0, x1, y1, 0, 44); }
    var bedTexts = ember
      ? ['A narrow bed under a flame-stitched quilt. The stitching is gold, the quilt is red, and the effect is a small, orderly bonfire.', 'The antler headboard is carved with tiny gold studs. One stud is a button. Nobody will say whose.', 'Made with great ceremony, by a student who then climbed in over the foot because "it keeps the corners crisp".']
      : ['A hammock bed on a driftwood frame, swaying a little even though nobody is in it. Tidewing say it is the tide. The tide is fourteen streets away.', 'The wave-patterned quilt has waves on it that have waves on them. It is waves all the way down.', 'A rope hammock slung between two posts. Getting in is a skill. Getting out is an event.'];
    ['L1', 'R1', 'L2'].forEach(function (id) { bedFn(g, byId[id], cfg); });
    // ---- the trunk against the left wall (iy 4.95..5.95)
    var tr = { x0: 0.12, y0: 4.95, x1: 1.2, y1: 5.95 };
    shadowOn(g, 0.8, 5.5, 22, 7);
    if (ember) { box(g, tr.x0, tr.y0, tr.x1, tr.y1, 0, 15, '#a8703c', '#7a4a2a', '#5e3820'); box(g, tr.x0 - 0.02, tr.y0 - 0.02, tr.x1 + 0.02, tr.y1 + 0.02, 15, 19, '#c8955f', '#8a5a34', '#6e4428'); }
    else { box(g, tr.x0, tr.y0, tr.x1, tr.y1, 0, 15, '#7a8a8e', '#566a70', '#425458'); box(g, tr.x0 - 0.02, tr.y0 - 0.02, tr.x1 + 0.02, tr.y1 + 0.02, 15, 19, '#a8bcbe', '#6a8084', '#566a70'); }
    [0.3, 0.82].forEach(function (yy) { var a = P(tr.x1, tr.y0 + (tr.y1 - tr.y0) * yy, 0), b = P(tr.x1, tr.y0 + (tr.y1 - tr.y0) * yy, 15), c = P(tr.x1, tr.y0 + (tr.y1 - tr.y0) * yy, 19); line(g, a[0], a[1], c[0], c[1], IRON[1]); R(g, b[0] - 1, b[1] - 1, 2, 2, GOLD); });
    var lk = P(tr.x1, (tr.y0 + tr.y1) / 2, 11); R(g, lk[0] - 2, lk[1] - 2, 5, 5, GOLDD); R(g, lk[0] - 1, lk[1] - 1, 3, 3, GOLD); R(g, lk[0], lk[1], 1, 1, OUT);
    if (ember) { var cl = P(0.7, 5.7, 19); R(g, cl[0] - 3, cl[1] - 1, 8, 2, '#b8343c'); R(g, cl[0] - 3, cl[1] + 1, 3, 3, '#b8343c'); R(g, cl[0] - 3, cl[1] - 1, 4, 1, '#d8505a'); }
    else { var sh = P(0.7, 5.6, 19); disc(g, sh[0], sh[1] - 2, 3, 2, OUT); disc(g, sh[0], sh[1] - 2, 2, 1, '#f0d8c8'); }
    add({ x: P(tr.x0, tr.y1, 0)[0] - 3, y: P(tr.x0, tr.y0, 24)[1] - 2, w: P(tr.x1, tr.y0, 0)[0] - P(tr.x0, tr.y1, 0)[0] + 6, h: P(tr.x1, tr.y1, 0)[1] - P(tr.x0, tr.y0, 24)[1] + 4, texts: ember ? ['A student trunk, lid propped on a sock. Inside: one boot, a toasting fork, and a letter from home that says only "EAT".', 'The trunk is stencilled with a hart in flames. A smaller stencil says "NOT A SNACK BOX". It is, in fact, a snack box.'] : ['A student trunk stencilled with a tiny gull. It smells of salt and, faintly, of chips. Nobody knows how.', 'The trunk has sand in it. The owner swears it was never near a beach. The sand is blue.'] });
    bedFn(g, byId.R2, cfg);
    BEDS.forEach(function (b, n) { add({ x: bedRect(b).x, y: bedRect(b).y, w: bedRect(b).w, h: bedRect(b).h, bedId: b.id, texts: bedTexts }); });
    // ---- the hearth (Ember) / the rope and anchor corner (Tidewing)
    if (ember) {
      shadowOn(g, 9.0, 0.85, 24, 7);
      box(g, 8.1, 0.04, 9.9, 1.0, 0, 3, '#8a7a68', '#6e5e50', '#5a4a3e'); box(g, 8.3, 0.04, 9.7, 0.9, 3, 4, '#a09080', '#7a6a58', '#6a5a48', false);
      var fa = P(9.0, 0.08, 4); art.fireAt = fa;
      halo(gg, fa[0], fa[1] - 12, 62, '#ff9a40', 0.7); halo(gg, fa[0], fa[1] - 8, 30, '#ffd070', 0.45); halo(gg, P(8.6, 1.6, 0)[0], P(8.6, 1.6, 0)[1], 38, '#e8803a', 0.22);
      // the toasting rack on the hearthstone: an antler frame holding four slices that are always perfectly golden
      var tp = P(8.6, 0.9, 4); art.toastAt = tp;
      R(g, tp[0] - 7, tp[1] - 1, 15, 2, '#5a4a3a'); R(g, tp[0] - 7, tp[1] - 1, 15, 1, '#8a7a68');
      R(g, tp[0] - 7, tp[1] - 12, 1, 11, '#d8c8a8'); R(g, tp[0] + 7, tp[1] - 12, 1, 11, '#d8c8a8'); R(g, tp[0] - 8, tp[1] - 13, 3, 1, '#f2e6c8'); R(g, tp[0] + 6, tp[1] - 13, 3, 1, '#f2e6c8');
      R(g, tp[0] - 7, tp[1] - 12, 15, 1, '#d8c8a8');
      for (k = 0; k < 4; k++) { var tx = tp[0] - 5 + k * 3.5; R(g, tx, tp[1] - 10, 3, 8, OUT); R(g, tx + 1, tp[1] - 9, 1, 6, '#f2b84a'); R(g, tx, tp[1] - 8, 1, 4, '#e8a030'); R(g, tx + 1, tp[1] - 9, 1, 1, '#ffe08a'); }
      art.eggs['ember-toast-warmer'] = { sx: tp[0] + 6, sy: tp[1] - 16 };
      add({ x: tp[0] - 11, y: tp[1] - 18, w: 24, h: 24, egg: 'ember-toast-warmer', text: 'An antler toasting rack, with four slices in it. Every slice is perfectly golden. Always. Nobody has seen one burn, or cool, or be eaten. The house calls this "house style".' });
      add({ x: P(8.1, 0.04, 0)[0] - 2, y: fa[1] - 52, w: 70, h: 54, fn: function (sc) { sc.burst(sc.fireAt[0], sc.fireAt[1] - 10, 'gwi-ember', 12, null, 40); }, texts: ['The Ember Hart hearth, never quite out. A student toasting fork leans on it, bent into a cheerful question mark.', 'Pop! A spark pops up the chimney to tell the stars how toasty it is down here.'] });
      var lg = [[8.5, 3.25], [8.9, 3.25], [8.7, 3.25]];                          // a log pile by the hearth side
      shadowOn(g, 8.9, 3.6, 18, 6);
      [[8.35, 3.35, 0], [9.0, 3.35, 0], [8.65, 3.35, 5]].forEach(function (l) { box(g, l[0], l[1], l[0] + 0.55, l[1] + 0.9, l[2], l[2] + 5, '#a8703c', '#7a4a2a', '#5e3820'); var ec = P(l[0] + 0.55, l[1] + 0.45, l[2] + 2.5); disc(g, ec[0], ec[1], 2, 2, '#d8a870'); R(g, ec[0], ec[1], 1, 1, '#8a5a34'); });
      add({ x: P(8.3, 3.35, 0)[0] - 2, y: P(8.3, 3.35, 10)[1] - 4, w: 52, h: 30, texts: ['Kindling, stacked with fierce pride. The stack is called "the Wall". It has withstood two lecture-halls of sneezes.', 'A neat log pile. Each log has a tiny paper flag with a name on it. They are, apparently, house-mates.'] });
    } else {
      shadowOn(g, 9.0, 1.0, 22, 7);
      // a coil of rope in the back right corner, and a small brass anchor on the wall plinth
      for (k = 0; k < 4; k++) { var rc = P(9.0, 0.9, k * 2.2); disc(g, rc[0], rc[1], 15 - k, 5, OUT); disc(g, rc[0], rc[1], 14 - k, 4, ['#b8985a', '#c8a868', '#a88848', '#d8b878'][k]); disc(g, rc[0], rc[1] + 1, 6 - Math.floor(k / 2), 2, OUT); }
      disc(g, P(9.0, 0.9, 8.8)[0], P(9.0, 0.9, 8.8)[1], 5, 2, '#6a4a22');
      var rcs = P(9.0, 0.9, 6); R(g, rcs[0] + 10, rcs[1] - 3, 7, 1, '#c8a868'); R(g, rcs[0] + 16, rcs[1] - 2, 1, 4, '#a88848');
      add({ x: P(8.4, 1.35, 0)[0] - 5, y: P(8.4, 0.4, 14)[1], w: 46, h: 34, texts: ['A coil of rope. Rule of the house: nobody coils it the same way twice. It is coiled, it is knotted, it is a small mystery.', 'A rope. It is slightly damp. Everything here is slightly damp. The Tidewings call it "atmosphere".'] });
      // shell lamps on the wall brackets: glowing aqua scallops
      [[3.0, 0.05, 56], [0.05, 2.9, 62], [6.45, 0.05, 54]].forEach(function (s, n) {
        var p = P(s[0], s[1], s[2]); R(g, p[0] - 1, p[1] + 1, 3, 3, OUT); R(g, p[0] - 1, p[1] + 1, 2, 2, '#c89a3c');
        disc(g, p[0], p[1] - 3, 5, 4, OUT); disc(g, p[0], p[1] - 3, 4, 3, '#f6f0e0'); R(g, p[0] - 3, p[1] - 3, 7, 1, '#a8e0e0'); R(g, p[0] - 1, p[1] - 6, 3, 1, '#f6f0e0'); R(g, p[0], p[1] - 4, 1, 4, '#c8d8d0'); R(g, p[0] - 2, p[1] - 4, 1, 3, '#c8d8d0'); R(g, p[0] + 2, p[1] - 4, 1, 3, '#c8d8d0');
        halo(gg, p[0], p[1] - 4, 24, '#7ae8e0', 0.5); disc(mg, p[0], p[1] - 3, 3, 2, 'rgba(120,240,230,0.5)');
      });
    }
    // ---- candles (Ember): bracket sconces on the walls
    if (ember) [[3.0, 0.05, 56], [0.05, 2.9, 62]].forEach(function (s) { var p = P(s[0], s[1], s[2]); R(g, p[0] - 1, p[1] + 1, 3, 4, GOLDD); K.candle(p[0], p[1] + 1, 5, true); });
    // ---- the reading table with the table candle (Ember) / a chart and shell (Tidewing)
    var tb = { x0: 5.2, y0: 2.9, x1: 6.6, y1: 4.1 };
    shadowOn(g, 5.9, 3.5, 30, 10);
    [[tb.x0 + 0.08, tb.y0 + 0.08], [tb.x1 - 0.2, tb.y0 + 0.08], [tb.x0 + 0.08, tb.y1 - 0.2], [tb.x1 - 0.2, tb.y1 - 0.2]].forEach(function (lg2) { box(g, lg2[0], lg2[1], lg2[0] + 0.12, lg2[1] + 0.12, 0, 17, ember ? '#8a5a34' : '#566a70', ember ? '#6e4428' : '#425458', ember ? '#5a3820' : '#334448', false); });
    box(g, tb.x0, tb.y0, tb.x1, tb.y1, 17, 21, ember ? '#d8a870' : '#c8b088', ember ? '#a8703c' : '#8e7a58', ember ? '#8a5a34' : '#766448');
    var tc = P(5.9, 3.5, 21);
    R(g, tc[0] - 9, tc[1] - 3, 10, 5, OUT); R(g, tc[0] - 8, tc[1] - 2, 8, 4, CREAM); R(g, tc[0] - 8, tc[1], 8, 1, '#a89a84'); R(g, tc[0] - 8, tc[1] - 2, 1, 4, CREAMD);
    R(g, tc[0] - 7, tc[1] - 1, 6, 1, '#7a6a58'); R(g, tc[0] - 7, tc[1] + 1, 5, 1, '#7a6a58');
    if (ember) { K.candle(tc[0] + 8, tc[1] + 2, 8, true); R(g, tc[0] + 2, tc[1] - 5, 4, 4, OUT); R(g, tc[0] + 3, tc[1] - 4, 2, 2, '#b8343c'); R(g, tc[0] + 5, tc[1] - 4, 1, 2, '#b8343c'); }
    else { disc(g, tc[0] + 8, tc[1] - 1, 4, 2, OUT); disc(g, tc[0] + 8, tc[1] - 2, 3, 1, '#f0d8c8'); R(g, tc[0] + 7, tc[1] - 3, 2, 1, '#fff'); disc(g, tc[0] + 2, tc[1] + 2, 3, 2, OUT); disc(g, tc[0] + 2, tc[1] + 1, 2, 1, '#e8a090'); halo(gg, tc[0] + 8, tc[1] - 4, 18, '#7ae8e0', 0.35); }
    add({ x: P(tb.x0, tb.y1, 0)[0] - 3, y: P(tb.x0, tb.y0, 30)[1] - 4, w: P(tb.x1, tb.y0, 0)[0] - P(tb.x0, tb.y1, 0)[0] + 6, h: P(tb.x1, tb.y1, 0)[1] - P(tb.x0, tb.y0, 30)[1] + 6, texts: ember ? ['The house table. A half-finished essay: "Why Fire Is Not Always The Answer (A Reluctant Conclusion)".', 'Ink rings, candle wax and one crumb that has been here since before the Tower. It is accepted as a resident.'] : ['The house table: a tide chart that disagrees with itself, a shell holding down the corner, and the pencil-mark of every student who ever lost an argument about the moon.', 'Written on the chart in careful letters: "NOT A TRAY". Under it, in different ink: "it is a tray."'] });
    // ---- stools by the table (the sitting spot) and bedside things
    stool(g, 5.9, 4.78, ember ? '#c8955f' : '#b8a890', ember ? '#7a4a2a' : '#566a70');
    stool(g, 4.75, 3.5, ember ? '#c8955f' : '#b8a890', ember ? '#7a4a2a' : '#566a70');
    // ---- the gull sentry (Tidewing) / an armour stand with a toasting fork (Ember) in the right corner
    if (!ember) {
      var gp = P(8.9, 3.9);
      shadowOn(g, 8.9, 3.9, 9, 3);
      R(g, gp[0] - 1, gp[1] - 21, 3, 21, OUT); R(g, gp[0], gp[1] - 21, 1, 21, '#a88848'); disc(g, gp[0], gp[1] - 1, 7, 3, OUT); disc(g, gp[0], gp[1] - 1, 6, 2, '#6a4a22'); R(g, gp[0] - 5, gp[1] - 22, 12, 2, OUT); R(g, gp[0] - 4, gp[1] - 22, 10, 1, '#c89a3c');
      var gx = gp[0], gy = gp[1] - 24;                                           // the gull: a plump white body, grey wings, an orange beak, a very severe eye
      disc(g, gx, gy - 5, 8, 6, OUT); disc(g, gx, gy - 5, 7, 5, '#f4f4f0'); disc(g, gx + 1, gy - 3, 5, 3, '#e0e4e6'); disc(g, gx - 3, gy - 4, 4, 3, '#9aa8b4'); R(g, gx - 6, gy - 3, 8, 1, '#6a7a86'); R(g, gx - 6, gy - 5, 1, 3, '#2a3440');
      disc(g, gx + 5, gy - 11, 4, 4, OUT); disc(g, gx + 5, gy - 11, 3, 3, '#fafaf6'); R(g, gx + 7, gy - 12, 5, 2, OUT); R(g, gx + 7, gy - 12, 4, 1, '#f08a3a'); R(g, gx + 10, gy - 11, 1, 1, '#c8301a'); R(g, gx + 5, gy - 12, 2, 2, OUT); R(g, gx + 5, gy - 12, 1, 1, '#ffd070'); R(g, gx + 4, gy - 14, 4, 1, '#4a5a66');
      R(g, gx - 8, gy - 2, 3, 2, OUT); R(g, gx - 7, gy - 2, 2, 1, '#9aa8b4'); R(g, gx - 1, gy + 1, 2, 3, '#f08a3a'); R(g, gx + 2, gy + 1, 2, 3, '#f08a3a');
      R(g, gx + 1, gy - 7, 7, 5, OUT); R(g, gx + 2, gy - 6, 5, 3, '#a8e0e0'); R(g, gx + 3, gy - 6, 1, 1, '#fff'); R(g, gx + 4, gy - 5, 3, 1, '#2f6fa8'); R(g, gx + 4, gy - 4, 1, 1, '#2f6fa8');                // the prefect badge
      art.eggs['tidewing-gull-sentry'] = { sx: gx + 8, sy: gy - 18 };
      add({ x: gx - 11, y: gy - 17, w: 24, h: 46, egg: 'tidewing-gull-sentry', text: 'A stuffed gull on a brass perch, wearing a prefect badge. It outranks you. The badge says so, and the gull says so with its eyes. You find yourself standing up straighter.' });
    }
    // ---- a little item on the ledge of the other left wall niche: Ember antler socks click, Tidewing bottled tide click
    if (ember) {
      var sr = wallRect('L', 73, 101, 33, 58);
      art.eggs['ember-antler-socks'] = { sx: sr.x + sr.w - 2, sy: sr.y + 6 };
      add({ x: sr.x, y: sr.y, w: sr.w, h: sr.h, egg: 'ember-antler-socks', text: 'Five antler hooks, four pairs of socks, and a note: "THE FIFTH PAIR IS ON LOAN TO THE MOON-STAG. DO NOT ASK." Nobody has ever counted five. It is always one short, and everybody agrees on that.' });
    } else {
      var bp2 = wp('L', 87, 54), bt = bp2; var bx0 = bt[0], by0 = bt[1];
      // the bottled tide on the shelf: a stoppered bottle with a little tide sloshing in it
      R(g, bx0 - 4, by0 - 17, 8, 15, OUT); R(g, bx0 - 3, by0 - 16, 6, 13, '#9ae0e0'); R(g, bx0 - 3, by0 - 9, 6, 6, '#2f9ac0'); R(g, bx0 - 3, by0 - 10, 6, 1, '#e8fcfc'); R(g, bx0 - 2, by0 - 16, 1, 6, '#d8f8f8'); R(g, bx0 - 2, by0 - 5, 2, 1, '#e8fcfc'); R(g, bx0 + 1, by0 - 7, 1, 1, '#fff');
      R(g, bx0 - 2, by0 - 21, 4, 5, OUT); R(g, bx0 - 1, by0 - 20, 2, 3, '#c89a3c'); R(g, bx0 - 2, by0 - 24, 4, 3, OUT); R(g, bx0 - 1, by0 - 23, 2, 1, '#d8b878'); R(g, bx0 - 6, by0 - 14, 12, 1, 'rgba(0,0,0,0)');
      R(g, bx0 - 3, by0 - 12, 6, 3, '#f6ecd8'); R(g, bx0 - 2, by0 - 11, 4, 1, '#6a4a22');
      halo(mg, bx0, by0 - 8, 9, '#7ae8e0', 0.5); disc(mg, bx0, by0 - 7, 3, 3, 'rgba(120,240,230,0.5)');
      art.eggs['tidewing-bottled-tide'] = { sx: bx0 + 6, sy: by0 - 22 };
      add({ x: bx0 - 8, y: by0 - 28, w: 17, h: 34, egg: 'tidewing-bottled-tide', text: 'A bottle with a tiny tide in it, sloshing in and out. The label: "DO NOT SHAKE. LUNCH BREAKS." Underneath, someone has added: "(it has. twice.)"' });
    }
    // ---- the shell/snail dish on the Tidewing shelf and a few books on the Ember trunk shelf are drawn in the wall space; here a small framed notice
    //      the plaque over the door (flat, readable) and the door itself
    var dA = P(0.05, (DOOR.u + DOOR.w) / 16, 0), dB = P(0.05, DOOR.u / 16, 0), dT = P(0.05, DOOR.u / 16, 55);
    var pl = plaqueCanvas(['STAIRS'], GOLDH), pc = P(0.05, (DOOR.u + DOOR.w / 2) / 16, 62); g.drawImage(pl, Math.round(pc[0] - pl.width / 2), Math.round(pc[1] - pl.height / 2));
    var cA = P(CDOOR.u / 16, 0.05, 0), cB = P((CDOOR.u + CDOOR.w) / 16, 0.05, 0), cT = P(CDOOR.u / 16, 0.05, 55), cpl = plaqueCanvas(['COMMON'], GOLDH), cpc = P((CDOOR.u + CDOOR.w / 2) / 16, 0.05, 62);
    g.drawImage(cpl, Math.round(cpc[0] - cpl.width / 2), Math.round(cpc[1] - cpl.height / 2));
    art.statics.unshift({ id: 'common-door', x: cA[0] - 3, y: cT[1] - 3, w: cB[0] - cA[0] + 6, h: cB[1] - cT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'common-' + cfg.short, 'The door to the ' + cfg.name + ' common room.', (cA[0] + cB[0]) / 2, cT[1]); } });
    art.statics.unshift({ id: 'stair-door', x: dA[0] - 3, y: dT[1] - 3, w: dB[0] - dA[0] + 6, h: dA[1] - dT[1] + 3, stop: true, fn: function (sc) { goRoom(sc, 'staircase', 'The door back to the Great Staircase.', (dA[0] + dB[0]) / 2, dT[1]); } });
    // ---- the banners, window and plaque clicks
    var bl = wallRect('L', 42, 52, 72, 107), br = wallRect('R', 115, 125, 72, 107);
    add({ x: bl.x - 2, y: bl.y, w: bl.w + 4, h: bl.h, texts: [cfg.name + '. The banner shows the house crest. Every house is certain its banner is the straightest.', 'A hanging banner. A moth has been put on notice.'] });
    add({ x: br.x - 2, y: br.y, w: br.w + 4, h: br.h, texts: [cfg.name + '. Colours bright, crest proud, dust handled by a very brave first-year.', 'The house banner. It has a tiny stain on the corner that everybody agrees is "heritage".'] });
    var wq = wallRect('R', 66, 106, 32, 80);
    add({ x: wq.x, y: wq.y, w: wq.w, h: wq.h, stop: true, fn: function (sc) { sc.say(cfg.windowLine(sc.curT || 0.4), wq.x + wq.w / 2, wq.y, 'parch'); } });
    art.sleep = []; art.sleepWho = [];
    cfg.students.forEach(function (st, n) {
      var b = byId[n === 0 ? 'L1' : 'L2'], who = { hair: st.hair, skin: st.skin, quilt: cfg.quilt, trim: ember ? GOLD : '#a8e0e0', cap: st.cap };
      art.sleep.push(sleeperCanvas(b, who, ember ? 14 : 17, ember ? 14 : 12, ember ? null : true));   // v16: Tidewing sleepers lowered 3px into the hammock
      art.sleepWho.push({ center: bp(b, 1.2, BWID / 2, 24), head: bp(b, 0.36, BWID / 2, ember ? 18 : 24), bed: b });
    });
    art.fire = ember ? fireTex() : null;
    L.finishKit(K);
    cfg.art = art;
    return art;
  }
  var FW = 22, FH = 16;
  function fireTex() {
    var FI = mk(FW * 3, FH), k, x, y;
    for (k = 0; k < 3; k++) for (x = 0; x < FW - 2; x++) { var fh = 3 + Math.round(5 * Math.abs(Math.sin(x * 0.75 + k * 1.9))) + (x > 5 && x < FW - 8 ? 5 : 0); for (y = 0; y < fh; y++) R(FI.g, k * FW + 1 + x, FH - 1 - y, 1, 1, y > fh - 2 ? '#fff0a0' : y > fh - 5 ? '#ffb030' : '#e8582a'); }
    return FI.c;
  }

  // ------------------------------------------------------------------ overlays: the window glass (day, dusk, night), the door ajar and the light shaft
  function overlays(cfg) {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {}, ember = cfg.short === 'ember';
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = 16, u0 = 70, v0 = 34, k, v, night = kind === 'night', dusk = kind === 'dusk';
      for (k = 0; k < 32; k++) {
        var dx = k + 0.5 - r, topv = v0 + 45 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
        for (v = v0; v < topv; v++) {
          var f = (v - v0) / 45, sky = night ? mix('#1a1a40', '#2a2a60', f) : dusk ? mix('#f0a070', '#6a4a9a', f) : mix('#e8f4ff', '#7ab8ec', f), col = sky;
          if (ember) {          // the academy courtyard: a cobbled lawn, a fountain, a far tower and crenellations
            if (v < v0 + 8) { var cob = ((Math.floor((k + (v >> 1) * 2) / 4) + (v >> 1)) & 1); col = night ? (cob ? '#2c4a34' : '#243e2c') : dusk ? (cob ? '#6a8a4a' : '#5a7a3a') : (cob ? '#6aa850' : '#58963e'); }
            else if (v < v0 + 22) { var wl = night ? '#2a2a46' : dusk ? '#8a6676' : '#d8ccb4'; col = (((k >> 2) + (v >> 2)) & 1) ? mix(wl, '#000000', night ? 0.1 : 0.05) : wl; if (k > 5 && k < 11 && v > v0 + 11 && v < v0 + 19) col = night ? '#ffd070' : '#3a4a6a'; if (k > 20 && k < 27 && v < v0 + 17) col = night ? '#14142a' : '#5a3a28'; }
            else if (v < v0 + 25 && (k >> 2) % 2 === 0) col = night ? '#2a2a46' : dusk ? '#8a6676' : '#d8ccb4';
          } else {              // the harbour: a sea band with a sail and the far roofs
            if (v < v0 + 14) { var wv = Math.sin(k * 0.7 + v * 0.9) > 0.55; col = night ? (wv ? '#2a5a8a' : '#1a3a62') : dusk ? (wv ? '#e8a0a0' : '#7a5a9a') : (wv ? '#a8e0f0' : '#3a8ac8'); }
            else if (v < v0 + 16) col = night ? '#2a3a5a' : dusk ? '#8a5a7a' : '#8ab0d8';
          }
          var lead = (v === v0 + 22 && k > 0) || k === 15 || k === 16 || ((k + v) % 16 === 0 && v > v0 + 23) || ((k - v + 96) % 16 === 0 && v > v0 + 23);
          R(g, u0 + k, WH - v, 1, 1, lead ? (night ? '#2a2038' : '#6a5a50') : col);
        }
      }
      if (ember) { var fx = u0 + 16; R(g, fx - 6, WH - (v0 + 4), 13, 3, night ? '#4a4a6a' : '#9aa6b8'); R(g, fx - 5, WH - (v0 + 3), 11, 1, night ? '#2a3a6a' : '#5a8ac0'); R(g, fx - 1, WH - (v0 + 9), 3, 5, night ? '#4a4a6a' : '#aab4c4'); R(g, fx, WH - (v0 + 12), 1, 3, night ? '#8aa0d0' : '#cfe6ff'); }
      else { var sx = u0 + 9; R(g, sx, WH - (v0 + 22), 1, 9, night ? '#4a4a6a' : '#7a5a3a'); poly1(g, [[sx + 1, WH - (v0 + 22)], [sx + 7, WH - (v0 + 14)], [sx + 1, WH - (v0 + 14)]], night ? '#8a8aaa' : dusk ? '#fff0d8' : '#ffffff'); R(g, sx - 4, WH - (v0 + 13), 12, 2, night ? '#2a2a46' : '#6a4a2a'); }
      if (night) { disc(g, u0 + 8, WH - (v0 + 38), 3, 3, '#fff2c0'); for (k = 0; k < 8; k++) R(g, u0 + 3 + k * 4, WH - (v0 + 30 + (k * 5) % 9), 1, 1, '#fff6d8'); }
      else if (dusk) disc(g, u0 + 22, WH - (v0 + 30), 4, 3, '#ffd070'); else for (k = 0; k < 3; k++) R(g, u0 + 4 + k * 10, WH - (v0 + 36 + (k * 3) % 5), 8, 1, 'rgba(255,255,255,0.85)');
      shearInto(Lc, w.c, false); return Lc.c;
    }
    function poly1(g, pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH), hu = DOOR.u, ow = DOOR.w;                // the door ajar: a glimpse of torchlit stair
    R(dw.g, hu, WH - 46, ow, 46, '#1a1020'); R(dw.g, hu + 2, WH - 44, ow - 4, 42, '#4a3a4a'); R(dw.g, hu + 4, WH - 40, ow - 8, 38, '#8a7a8a'); R(dw.g, hu + 7, WH - 34, ow - 14, 30, '#f2c44e'); R(dw.g, hu + 9, WH - 28, 4, 4, '#fff0b0');
    R(dw.g, hu, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu + ow - 3, WH - 40, 3, 36, '#8a5a34'); R(dw.g, hu, WH - 44, ow, 2, '#4a2c1c');
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH);
    poly(S2.g, [P(4.4, 0, 79), P(6.4, 0, 79), P(8.3, 3.7, 0), P(5.9, 3.9, 0)], ember ? 'rgba(255,226,160,0.30)' : 'rgba(170,236,240,0.30)');
    if (!ember) { for (var rp = 0; rp < 5; rp++) poly(S2.g, [P(4.6 + rp * 0.36, 0.4 + rp * 0.1, 0), P(4.8 + rp * 0.36, 0.4 + rp * 0.1, 0), P(5.6 + rp * 0.5, 3.2 + rp * 0.05, 0), P(5.4 + rp * 0.5, 3.2 + rp * 0.05, 0)], 'rgba(210,250,255,0.14)'); }
    out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ people: two students per house, always around
  var HS = {
    door: { x: 0.7, y: 7.25, face: 'left' }, entry: { x: 1.9, y: 7.05 }, trunk: { x: 1.9, y: 5.45, face: 'left', anim: 'reach', wait: [3500, 5500] },
    bedA: { x: 2.65, y: 1.9 }, bedB: { x: 2.65, y: 3.95 }, chat: { x: 3.4, y: 3.4, face: 'right', wait: [6000, 11000] }, seat: { x: 5.9, y: 4.85, face: 'up', anim: 'sit', z: 4, wait: [7000, 12000] },
    table: { x: 4.75, y: 3.5, face: 'right', anim: 'sit', z: 4, wait: [7000, 12000] }, aisle: { x: 4.8, y: 2.5 }, win: { x: 5.4, y: 1.1, face: 'up', anim: 'idle', wait: [5000, 8000] },
    hub: { x: 5.0, y: 5.6 }, east: { x: 8.3, y: 4.8 }, fire: { x: 9.0, y: 1.5, face: 'up', anim: 'idle', wait: [6000, 10000] }
  };
  var HS_EDGES = {
    door: ['entry'], entry: ['door', 'trunk', 'hub'], trunk: ['entry', 'bedB'], bedB: ['trunk', 'chat', 'bedA'], bedA: ['bedB', 'chat'], chat: ['bedB', 'bedA', 'table'], table: ['chat', 'aisle', 'hub'],
    aisle: ['table', 'win'], win: ['aisle'], hub: ['entry', 'table', 'seat', 'east'], seat: ['hub'], east: ['hub', 'fire'], fire: ['east']
  };
  function houseSpots(cfg, st) {
    var o = {}, k, A = cfg.short === 'ember'; for (k in HS) o[k] = { x: HS[k].x, y: HS[k].y, face: HS[k].face, anim: HS[k].anim, z: HS[k].z, wait: HS[k].wait };
    o.fire.act = A ? 'Warming up at the hearth' : 'Watching the porthole light ripple'; o.table.act = A ? 'Doing homework at the table' : 'Charting the tides at the table'; o.seat.act = A ? 'Reading on the stool' : 'Knotting rope on the stool';
    o.chat.act = 'Chatting about lessons'; o.win.act = 'Looking out of the window'; o.trunk.act = 'Digging in the trunk for socks'; o[st.bed].act = 'Fast asleep'; o[st.bed].wait = [60000, 60000]; o[st.bed].anim = o[st.bed].anim || undefined;
    return o;
  }
  function houseEdges() { var o = {}, k; for (k in HS_EDGES) o[k] = HS_EDGES[k].slice(); return o; }
  function sleepNow(t, st) { return t >= st.sleepFrom || t < st.sleepTo; }
  function personFor(cfg, st) {
    var other = cfg.students.filter(function (s) { return s !== st; })[0], day = ['table', 'seat', 'chat', 'win', 'fire', 'trunk'];
    return {
      name: st.name, role: st.role, look: st.look, leaveAct: 'Heading off to class', awayAct: 'At lessons', sleepAt: st.bed,
      present: function () { return true; },
      start: function (t) { return sleepNow(t, st) ? st.bed : (st.bed === 'bedA' ? 'table' : 'seat'); },
      spots: houseSpots(cfg, st), edges: houseEdges(),
      next: function (at, t) {
        if (sleepNow(t, st)) return st.bed;
        var o = day.filter(function (s) { return s !== at; }); if (t > 0.7) o = ['table', 'fire', 'chat', 'trunk', 'seat'].filter(function (s) { return s !== at; });
        if (at === st.bed) return o[(Math.random() * o.length) | 0];
        return o[(Math.random() * o.length) | 0];
      },
      lines: { fire: cfg.lines.fire, table: cfg.lines.table, seat: cfg.lines.seat, chat: cfg.lines.chat, win: cfg.lines.win, trunk: cfg.lines.trunk, bedA: cfg.lines.sleep, bedB: cfg.lines.sleep, arrive: cfg.lines.arrive, click: cfg.lines.click, leave: ['Off to class!'] }
    };
  }

  // ------------------------------------------------------------------ registering the rooms
  function makeHouse(cfg) {
    var T0 = 'gwi-' + cfg.key + '-';
    GW.Interior.addRoom({
      key: cfg.key, geom: GEOM, building: null, noZone: true, foot: { x0: 18, y0: 0, x1: 22, y1: 0 },
      zonePoly: function () { return null; },
      title: cfg.title, sub: cfg.sub, subClosed: cfg.subClosed,
      paint: function () { return paint(cfg); }, overlays: function () { return overlays(cfg); },
      closed: function () { return false; },
      windowLine: cfg.windowLine,
      build: function (sc, art) {
        var A = sc.A, cr = L.crisp;
        if (art.fire) { sc.frames(cr(sc, T0 + 'fire', art.fire), 3, FW, FH); sc.fireAt = art.fireAt; sc.fire = A(sc.add.image(art.fireAt[0], art.fireAt[1], T0 + 'fire', 'f0').setOrigin(0.5, 1).setDepth(3)); }
        sc.houseArt = art; sc.slImg = []; sc.slv = [0, 0];
        art.sleep.forEach(function (cv, n) { cr(sc, T0 + 'sl' + n, cv); sc.slImg.push(A(sc.add.image(0, 0, T0 + 'sl' + n).setOrigin(0, 0).setDepth(60).setAlpha(0))); });
        sc.zzT = 1500;
        sc.dyn.push(function (ax, ay) {         // the sleepers are clickable (sleep-talk)
          for (var n = 0; n < 2; n++) {
            var w = art.sleepWho[n], d = Math.hypot(ax - w.center[0], (ay - w.center[1]) * 1.6), st = cfg.students[n];
            if (sc.slv[n] > 0.5 && d < 24) return { kind: 'static', s: { x: w.center[0] - 8, y: w.center[1] - 20, w: 16, h: 4, kind: 'velda', texts: cfg.lines.sleep.concat(['*a small, contented snore*']), info: function () { return { name: st.name, role: st.role, activity: 'Fast asleep' }; } } };
          }
          return null;
        });
        ambOn(sc, 'bedroom');
      },
      tick: function (sc, dt, t, time) {
        sc.curT = t; var k = Math.min(1, dt / 300), asleep = [false, false];
        if (sc.closing && sc.ambOff) sc.ambOff();
        if (sc.fire) sc.fire.setFrame('f' + (Math.floor(time / 110) % 3));
        sc.people.forEach(function (v) {
          var n = v.pd.sleepAt === 'bedA' ? 0 : v.pd.sleepAt === 'bedB' ? 1 : -1; if (n < 0) return;
          var s = !v.away && !v.leaving && !v.path.length && v.at === v.pd.sleepAt && v.alpha > 0.5; asleep[n] = s;
          if (s) { v.sp.setVisible(false); if (v.sh) v.sh.setVisible(false); }
        });
        for (var n2 = 0; n2 < 2; n2++) { sc.slv[n2] += ((asleep[n2] ? 1 : 0) - sc.slv[n2]) * k; var br = Math.round(Math.sin(time / 900 + n2 * 2) * 0.6); sc.slImg[n2].setAlpha(sc.slv[n2]); sc.slImg[n2].y = br; }
        if (asleep[0] || asleep[1]) { sc.zzT -= dt; if (sc.zzT <= 0) { sc.zzT = 2400 + Math.random() * 1800; var w = (asleep[1] && (!asleep[0] || Math.random() < 0.5)) ? 1 : 0, hh = sc.houseArt ? sc.houseArt.sleepWho[w].head : null; if (hh) sc.puff(hh[0] + 6, hh[1] - 10, 'gwi-zzz', -11, 2600, 5245); } }
        if (cfg.short === 'tidewing' && sc.shaft) sc.shaft.setAlpha(sc.shaft.alpha * (0.78 + 0.22 * Math.sin(time / 650) + 0.08 * Math.sin(time / 230)));
      },
      people: cfg.students.map(function (st) { return personFor(cfg, st); })
    });
  }
  makeHouse(EMBER); makeHouse(TIDEWING);
})();
