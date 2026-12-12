/* Griffinwood Village - js/interior-owlery.js (v10)
 * The Owlery, a stone loft at the top of the tall corner keep. No village zone of its own: js/buildings.js opens it from the
 * keep's high window with GW.Interior.go('owlery'). Registers with GW.Interior.addRoom(); load after js/interior.js.
 * Keeper: Old Mother Thistledown (feeds the owls, ties letters to legs, talks to them, dozes in her rocker at night).
 * Owls (sprites, clickable): Bramblequill (the village courier, away on his rounds), Pipkin (tiny scops owl), Grandmother Hoot
 * (huge, sleepy, spectacles), Sable (sleek black, delivers at night), Clementine (snowy). Owls hop between perches and fly
 * out of / back in through the landing window on their own schedules. A hen sits among them.
 * Eggs (room:'owlery'): 'acceptance-letters' (a heap of identical letters spilling out of the letter rack) and 'angry-hen'.
 * All art, characters and jokes are original; nods to other games live only in words.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 9, ny: 8, wh: 120 };
  var STN = ['#a7a3b4', '#9893a6', '#8a8598', '#b3afbe', '#7e798e'], MORT = '#5e5a6c', STRAW = ['#e8c868', '#d8b050', '#c09840', '#f4dc8a'];
  var RWIN = { u0: 40, w: 30, v0: 46, h: 50 }, LWIN = { u0: 40, w: 28, v0: 48, h: 44 }, DU = 94;     // windows (wall space) and the stair door (left wall)
  var POST = [4.6, 4.2], PR = 0.17;                                                                   // the perch tree in the middle of the loft
  function night(t) { return t >= 0.84 || t < 0.2; }
  function owlsAwake(t) { return t >= 0.72 || t < 0.26; }
  function keeperHome(t) { return night(t) || (t >= 0.5 && t < 0.56); }      // v22.3: she is next door in her cottage (bed at night, tea at noon)
  var CD = { u0: 6, w: 24 };                                                    // v22.3: the cottage door (right wall, back corner)

  // ------------------------------------------------------------------ small helpers
  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(40,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function wallBlit(g, wall, a0, out, z0, cv) {
    var w = cv.width, h = cv.height, p0 = wall === 'R' ? P(a0, out, z0) : P(out, a0, z0), k;
    for (k = 0; k < w; k++) {
      if (wall === 'R') g.drawImage(cv, k, 0, 1, h, p0[0] + k, p0[1] + Math.floor(k / 2) - h, 1, h);
      else g.drawImage(cv, k, 0, 1, h, p0[0] - (w - 1) + k, p0[1] + Math.floor((w - 1 - k) / 2) - h, 1, h);
    }
    return { x: wall === 'R' ? p0[0] : p0[0] - (w - 1), y: Math.min(p0[1], p0[1] + Math.floor((w - 1) / 2)) - h, w: w, h: h + Math.floor(w / 2) };
  }
  function archTop(win, k) { var r = win.w / 2, dx = k + 0.5 - r; return win.v0 + win.h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }

  // ------------------------------------------------------------------ owls (original designs), the hen, a feather
  var OWLS = [
    { key: 'bramblequill', name: 'Bramblequill', role: 'Owl courier', k: 1.0, body: '#a8683a', dark: '#6e4426', belly: '#e8c890', face: '#f2dcb4', eye: '#f2c44e', tufts: true, satchel: '#3d7d7c', mark: 'bars',
      home: 'ledge', alt: 'peg5', away: function (t) { return (t >= 0.16 && t < 0.30) || (t >= 0.42 && t < 0.60) || (t >= 0.80 && t < 0.95); },
      awayAct: 'Out on his rounds with the village post', lines: ['Hoo! Parcel for the bakery, letter for the mill, gossip for everyone.', 'Bramblequill, courier, first class. Satchel never opened. (Satchel opened once.)', 'Wind from the lake today. I flew sideways for a mile. Very dignified.'] },
    { key: 'pipkin', name: 'Pipkin', role: 'Scops owl (very small)', k: 0.62, body: '#8a7c6c', dark: '#5a4e44', belly: '#c8baa4', face: '#b8a890', eye: '#f6d040', tufts: true, mark: 'streak',
      home: 'arm34', alt: 'peg1', away: function (t) { return (t >= 0.62 && t < 0.67) || night(t); }, fidget: true, napHome: 'Curled up in a basket by the keeper\'s hearth',
      awayAct: 'Delivering a very small letter', lines: ['Peep! I am FIERCE. I am a FIERCE owl.', 'I carry the small letters. The VERY important small letters.', 'Grandmother Hoot says I will grow. I have been waiting two winters.'] },
    { key: 'hoot', name: 'Grandmother Hoot', role: 'Eldest owl of the loft', k: 1.45, body: '#8a7e70', dark: '#5e544a', belly: '#d8ccb4', face: '#e4dccc', eye: '#2a2230', tufts: false, mark: 'mottle', specs: true,
      home: 'shelf', alt: null, away: function () { return false; }, sleepy: true,
      awayAct: '', lines: ['Hmm? ...Hoo. Was I asleep? I was resting my eyes. All four hundred winks.', 'In my day we carried letters uphill. Both ways. Into the wind.', 'Speak up, dearie. And bring a mouse next time.'] },
    { key: 'sable', name: 'Sable', role: 'Night courier', k: 1.0, body: '#2e2c3c', dark: '#1a1824', belly: '#46425a', face: '#4e4a62', eye: '#f0a030', tufts: false, mark: 'none', slim: true,
      home: 'arm66', alt: 'peg6', away: function (t) { return t >= 0.86 || t < 0.08; },
      awayAct: 'Out delivering by moonlight', lines: ['...', 'I deliver at night. Nobody sees me. That is the point.', 'Midnight post. Silent wings. No signature required.'] },
    { key: 'clementine', name: 'Clementine', role: 'Snowy owl', k: 1.12, body: '#f4f2ea', dark: '#c8c4bc', belly: '#ffffff', face: '#ffffff', eye: '#f2c040', tufts: false, mark: 'fleck',
      home: 'peg2', alt: 'arm50', away: function (t) { return (t >= 0.33 && t < 0.40) || night(t); }, napHome: 'Dozing on the keeper\'s bedpost',
      awayAct: 'Flying the long route over the lake', lines: ['Hello! Do you like my feathers? I preen for an hour every morning.', 'I flew to the far shore and back before breakfast. Show-off? Me? Yes.', 'Thistledown says I am the prettiest owl in the loft. She says it to everyone.'] }
  ];
  // frames: 0 sit, 1 blink, 2 sleep, 3 ruffle, 4 look, 5..7 fly (up, level, down)
  var OFW = 40, OFH = 34;
  function hexA(c, k) { return mix(c, k > 0 ? '#ffffff' : '#20182a', Math.abs(k)); }
  function drawOwl(g, ox, oy, O, f) {
    var k = O.k, fly = f >= 5, puff = f === 3 ? 1 : 0, sunk = f === 2 ? 1 : 0;
    var brx = Math.round(5.2 * k) + puff - (O.slim ? 1 : 0), bry = Math.round(6.2 * k), by = oy - 2 - bry + (fly ? 1 : 0);
    var hrx = Math.round(4.9 * k) + puff, hry = Math.round(4.2 * k), hy = by - bry + Math.round(hry * 0.55) + sunk;
    var cx = ox, i;
    // wings for flight (behind the body)
    if (fly) {
      var sh = by - Math.round(bry * 0.45), sp = Math.round(12 * k), tipY = f === 5 ? hy - Math.round(7 * k) : f === 6 ? sh - 1 : by + Math.round(6 * k);
      [-1, 1].forEach(function (s) {
        var pts = [[cx + s * (brx - 2), sh - 2], [cx + s * (brx + sp), tipY], [cx + s * (brx + sp - 3), tipY + 3], [cx + s * (brx - 1), sh + 4]];
        poly(g, pts.map(function (p) { return [p[0] + (s < 0 ? -1 : 1), p[1]]; }), OUT);
        poly(g, pts, O.body);
        var tp = [[cx + s * (brx + sp - 4), tipY + (f === 7 ? -3 : 0)], [cx + s * (brx + sp), tipY], [cx + s * (brx + sp - 3), tipY + 3], [cx + s * (brx + sp - 6), tipY + 2]];
        poly(g, tp, O.dark);
        for (var q = 2; q < sp; q += 3) R(g, cx + s * (brx + q), Math.round(sh + (tipY - sh) * q / sp) + 1, 1, 1, O.dark);
      });
    }
    // outline, body, wing edges, belly
    ell(g, cx, by, brx + 1, bry + 1, OUT); ell(g, cx, hy, hrx + 1, hry + 1, OUT);
    if (O.tufts) { [-1, 1].forEach(function (s) { var tx = cx + s * (hrx - 1); R(g, tx - (s < 0 ? 1 : 0), hy - hry - 2, 2, 3, OUT); }); }
    ell(g, cx, by, brx, bry, O.body);
    if (!fly) { ell(g, cx - brx + Math.round(1.4 * k), by + 1, Math.max(1, Math.round(1.8 * k)), bry - 1, O.dark); ell(g, cx + brx - Math.round(1.4 * k), by + 1, Math.max(1, Math.round(1.8 * k)), bry - 1, O.dark); }
    ell(g, cx, by + 1, Math.max(1, brx - Math.round(2.6 * k)), bry - 1, O.belly);
    var r3 = rng(O.key.length * 31 + 7);
    for (i = 0; i < 20 * k * k; i++) {
      var px = cx + Math.round((r3() * 2 - 1) * (brx - 2)), py = by - bry + 3 + Math.round(r3() * (bry * 2 - 4));
      if (O.mark === 'bars') { if ((py & 1) === 0) R(g, px, py, 2, 1, mix(O.belly, O.dark, 0.6)); }
      else if (O.mark === 'streak') R(g, px, py, 1, 2, mix(O.belly, O.dark, 0.7));
      else if (O.mark === 'mottle') R(g, px, py, 2, 1, r3() < 0.5 ? mix(O.belly, O.dark, 0.5) : hexA(O.belly, 0.4));
      else if (O.mark === 'fleck') { if (r3() < 0.6) R(g, px, py, 1, 1, '#3a3640'); }
    }
    // tail tip and feet
    R(g, cx - 2, oy - 3, 5, 2, O.dark);
    if (!fly) { R(g, cx - Math.round(2.4 * k) - 1, oy - 2, 2, 2, '#e8a040'); R(g, cx + Math.round(2.4 * k), oy - 2, 2, 2, '#e8a040'); R(g, cx - Math.round(2.4 * k) - 1, oy - 1, 1, 1, '#a86a20'); R(g, cx + Math.round(2.4 * k) + 1, oy - 1, 1, 1, '#a86a20'); }
    // satchel (Bramblequill)
    if (O.satchel && !fly) { line(g, cx - brx + 1, by - bry + 2, cx + brx - 2, by + 2, O.satchel); R(g, cx + brx - 4, by + 1, 4, 4, OUT); R(g, cx + brx - 3, by + 2, 3, 2, O.satchel); R(g, cx + brx - 2, by + 2, 1, 1, GOLD); }
    // head
    ell(g, cx, hy, hrx, hry, O.body);
    if (O.tufts) { [-1, 1].forEach(function (s) { var tx = cx + s * (hrx - 1); R(g, tx - (s < 0 ? 0 : 0), hy - hry - 1, 1, 2, O.dark); R(g, tx + (s < 0 ? 1 : -1), hy - hry, 1, 1, O.body); }); }
    R(g, cx - 2, hy - hry + 1, 1, 1, hexA(O.body, 0.25)); R(g, cx + 1, hy - hry, 1, 1, hexA(O.body, 0.25));
    // facial disc: two rings joined at the beak
    var ex = Math.max(2, Math.round(2.3 * k)), er = Math.max(1, Math.round(1.25 * k)), ey = hy + (k < 0.8 ? 0 : 1), look = f === 4 ? 1 : 0;
    ell(g, cx - ex, ey, er + 1.6, er + 1.3, O.face); ell(g, cx + ex, ey, er + 1.6, er + 1.3, O.face);
    R(g, cx - 1, ey - er - 1, 2, 1, mix(O.face, O.dark, 0.4));
    var closed = f === 1 || f === 2;
    [-1, 1].forEach(function (s) {
      var x = cx + s * ex - (s < 0 ? 0 : 0);
      if (closed) { R(g, x - er, ey, er * 2 + 1, 1, '#2a2230'); if (f === 2) R(g, x - er + 1, ey + 1, er * 2 - 1, 1, mix(O.face, O.dark, 0.5)); return; }
      ell(g, x, ey, er + 0.3, er + 0.3, '#2a2230'); ell(g, x, ey, er, er, O.eye);
      R(g, x + look - (er > 1 ? 0 : 0), ey, 1, 1, '#140e1c'); if (er > 1) R(g, x + look - 1, ey, 1, 1, '#140e1c');
      R(g, x - er + (er > 1 ? 1 : 0), ey - er + (er > 1 ? 1 : 0), 1, 1, '#ffffff');
    });
    if (O.specs && !fly) { [-1, 1].forEach(function (s) { var x = cx + s * ex; R(g, x - er - 1, ey - er - 1, er * 2 + 3, 1, GOLDD); R(g, x - er - 1, ey + er + 1, er * 2 + 3, 1, GOLDD); R(g, x - er - 1, ey - er, 1, er * 2 + 1, GOLDD); R(g, x + er + 1, ey - er, 1, er * 2 + 1, GOLDD); }); R(g, cx - 1, ey - 1, 2, 1, GOLDD); }
    // beak
    R(g, cx - 1, ey + 1, 2, Math.max(2, Math.round(2 * k)), '#d8a030'); R(g, cx, ey + 1 + Math.max(1, Math.round(2 * k) - 1), 1, 1, '#8a5a20');
    if (f === 3) { R(g, cx - brx - 2, by - 2, 2, 1, O.body); R(g, cx + brx + 1, by - 3, 2, 1, O.body); R(g, cx - 1, hy - hry - 2, 1, 2, O.body); }
  }
  function owlSheet(O) { var S = cvs(OFW * 8, OFH); for (var f = 0; f < 8; f++) drawOwl(S.g, f * OFW + OFW / 2, OFH - 1, O, f); return S.c; }
  function drawHen(g, ox, oy, f) {           // a cross speckled hen, side view facing left, sitting like a loaf. f: 0 sit, 1 ruffled
    var puff = f ? 1 : 0, cx = ox + 1, cy = oy - 6;
    ell(g, cx, cy, 8 + puff, 5 + puff, OUT); ell(g, cx + 6, cy - 3 - puff, 3, 4 + puff, OUT);                     // body + tail
    ell(g, cx - 6, cy - 7, 4, 4, OUT);                                                                            // head
    ell(g, cx + 6, cy - 3 - puff, 2, 3 + puff, '#6e3a1e'); R(g, cx + 7, cy - 7 - puff * 2, 1, 3, '#4a2614');
    ell(g, cx, cy, 7 + puff, 4 + puff, '#b8683a'); ell(g, cx - 1, cy + 1, 6, 3, '#c87a44');
    var r4 = rng(808); for (var i = 0; i < 14; i++) R(g, cx - 6 + Math.round(r4() * 12), cy - 3 + Math.round(r4() * 6), 1, 1, '#f2dcb4');
    if (f) { poly(g, [[cx - 2, cy - 2], [cx + 7, cy - 8], [cx + 6, cy - 2]], '#8a4a26'); R(g, cx + 2, cy - 6, 1, 1, '#f2dcb4'); R(g, cx + 5, cy - 7, 1, 1, '#f2dcb4'); }
    else { ell(g, cx + 1, cy - 1, 4, 2, '#8a4a26'); R(g, cx - 1, cy - 1, 4, 1, '#a85a30'); }
    ell(g, cx - 6, cy - 7, 3, 3, '#c87a44'); R(g, cx - 7, cy - 9, 2, 1, '#d88a54');
    R(g, cx - 8, cy - 12 - puff, 2, 2, '#d8303a'); R(g, cx - 6, cy - 13 - puff, 2, 3, '#e8404a'); R(g, cx - 4, cy - 12 - puff, 2, 2, '#d8303a');   // comb
    R(g, cx - 10, cy - 7, 2, 2, '#f2b030'); R(g, cx - 11, cy - 6, 1, 1, '#d89020'); if (f) { R(g, cx - 11, cy - 8, 2, 1, '#f2b030'); }        // beak (open when cross)
    R(g, cx - 9, cy - 5, 2, 3, '#d8303a');                                                                        // wattle
    R(g, cx - 7, cy - 8, 1, 1, '#140e1c'); R(g, cx - 8, cy - 10, 3, 1, '#3a2018'); R(g, cx - 6, cy - 9, 1, 1, '#3a2018');                   // eye + furious brow
    if (f) { R(g, cx - 12, cy - 13, 1, 3, '#ffffff'); R(g, cx - 12, cy - 9, 1, 1, '#ffffff'); }                    // !
  }
  function henSheet() { var S = cvs(26 * 2, 22); drawHen(S.g, 13, 21, 0); drawHen(S.g, 26 + 13, 21, 1); return S.c; }
  function featherTex() { var S = cvs(10, 4); R(S.g, 0, 1, 4, 1, '#f4ecd8'); R(S.g, 1, 0, 2, 1, '#e8dcc0'); R(S.g, 1, 2, 2, 1, '#d8c8a8'); R(S.g, 5, 1, 4, 1, '#b8885a'); R(S.g, 6, 0, 2, 1, '#a8784a'); R(S.g, 6, 2, 2, 1, '#8a5a34'); return S.c; }

  // ------------------------------------------------------------------ the room
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY;
    var K = L.roomKit({
      seed: 1717, noWindow: true, door: { u0: DU },
      floorFn: function (ix, iy, x, y) {                 // worn boards, straw everywhere, a ring of straw round the perch tree
        var row = Math.floor(iy / 0.42), fv = iy / 0.42 - row, off = (row * 0.73) % 1.9, seg = Math.floor((ix + off) / 1.9), fu = (ix + off) / 1.9 - seg;
        var c = mix('#8e6a4c', '#7a5a40', ((row * 7 + seg * 5) % 6) / 6);
        if (fv < 0.12) c = '#4e3628'; else if (fv < 0.24) c = mix(c, '#a88462', 0.35); if (fu < 0.015) c = '#4e3628';
        var dx = ix - POST[0], dy = iy - POST[1], d = Math.sqrt(dx * dx + dy * dy);
        var n = 0.5 + 0.28 * Math.sin(ix * 2.7 + iy * 1.3) * Math.sin(iy * 2.1 - ix * 0.8) + 0.18 * Math.sin(ix * 6.1 - iy * 4.7);
        var dens = Math.max(d < 1.3 ? 0.95 - d * 0.25 : 0, (ix < 2.2 && iy > 4.3) ? 0.7 : 0, (ix > 6.0 && iy > 5.2) ? 0.5 : 0, Math.min(ix, iy) < 0.45 ? 0.75 : 0, 0.22);
        if (n < dens) {                      // straw: short diagonal strands in four tones
          var sk = ((x * 2 - y * 3) % 7 + 7) % 7, tone = sk < 2 ? 3 : sk < 4 ? 0 : sk < 6 ? 1 : 2;
          c = n < dens - 0.12 ? STRAW[tone] : mix(c, STRAW[tone], 0.55);
        }
        if (((x * 13 + y * 7) % 211) === 0) c = '#f4f0e8';                     // the odd dropped feather
        return c;
      },
      wallPaint: function (F, D, len, lit, r2) {
        var bow = function (u) { var q = u / len; return 0.85 + 0.15 * Math.sin(q * Math.PI); };
        for (var v = 0; v < WH; v += 8) {
          var course = v / 8, u = -((course * 7) % 13), shade = 0;
          while (u < len) {
            var bw = 11 + ((course * 5 + Math.round(u)) % 7), base = STN[(course * 3 + Math.round(u / 3)) % 5], b = bow(Math.max(0, u + bw / 2));
            shade = (1 - b) * 2.2 + (lit ? 0 : 0.12) + (v > WH - 30 ? (v - (WH - 30)) / 120 : 0);
            var col = mix(base, '#2a2038', Math.min(0.6, shade));
            F(Math.max(0, u), v, Math.min(bw, len - Math.max(0, u)) - 1, 7, col);
            F(Math.max(0, u), v + 6, Math.min(bw, len - Math.max(0, u)) - 1, 1, mix(col, '#1a1424', 0.25));
            F(Math.max(0, u), v, Math.min(bw, len - Math.max(0, u)) - 1, 1, mix(col, '#ffffff', 0.12));
            if (r2() < 0.3) F(Math.max(0, u) + 2 + (r2() * (bw - 5) | 0), v + 2 + (r2() * 3 | 0), 2, 1, mix(col, '#1a1424', 0.2));
            if (r2() < 0.08) F(Math.max(0, u) + 1, v + 1, 3, 2, D('#6a8a5a'));            // a little moss
            F(u + bw - 1, v, 1, 7, D(MORT)); u += bw;
          }
          F(0, v + 7, len, 1, D(MORT));
        }
        // straw drifted against the foot of the wall
        for (var su = 0; su < len; su++) { var sh2 = 2 + Math.round(2 * Math.abs(Math.sin(su * 0.37)) + (su % 5 === 0 ? 2 : 0)); F(su, 0, 1, sh2, D(STRAW[(su * 3) % 4])); }
        // under the conical roof: dark boards, the ring beam, and rafters climbing to the corner
        for (var tv = WH - 28; tv < WH; tv++) F(0, tv, len, 1, D(mix('#3a2a34', '#20161e', (tv - (WH - 28)) / 28)));
        for (var bt = 4; bt < len; bt += 9) F(bt, WH - 28, 1, 28, D('#4a3438'));
        for (var rr = 0; rr < 4; rr++) {
          var u0 = 14 + rr * (len / 4.1);
          for (var t = 0; t <= 1; t += 1 / 80) { var uu = u0 * (1 - t), vv = (WH - 30) + t * 29; F(Math.round(uu), Math.round(vv) - 2, 4, 4, D(WOODX)); F(Math.round(uu), Math.round(vv) - 1, 3, 2, D(rr & 1 ? WOOD : '#7a4c30')); }
        }
        F(0, WH - 31, len, 4, D(WOODD)); F(0, WH - 28, len, 1, D(WOODH)); F(0, WH - 31, len, 1, D(WOODX));   // ring beam
      },
      decor: function (WR, WL) {
        function cut(Wd, win, rev) {     // an arched opening: stone voussoirs, a deep reveal, dark until the overlay paints the sky
          for (var k = -3; k < win.w + 3; k++) { var top = archTop({ w: win.w + 6, v0: win.v0 - 3, h: win.h + 6 }, k + 3); Wd.F(win.u0 + k, win.v0 - 3, 1, Math.round(top - win.v0 + 3), Wd.D(k % 5 === 0 ? '#c8c4d0' : '#bcb6c6')); }
          for (k = 0; k < win.w; k++) { var tp = archTop(win, k); Wd.F(win.u0 + k, win.v0, 1, Math.round(tp - win.v0), '#141228'); }
          for (k = 0; k < win.w; k++) { var tq = archTop(win, k); Wd.F(win.u0 + k, Math.round(tq) - 2, 1, 2, Wd.D('#6a6478')); }
          for (k = 0; k < 4; k++) Wd.F(rev ? win.u0 + win.w - 1 - k : win.u0 + k, win.v0, 1, Math.round(archTop(win, rev ? win.w - 1 - k : k) - win.v0) - 2, Wd.D(mix('#7e798e', '#2a2038', k * 0.15)));
          Wd.F(win.u0 - 4, win.v0 - 4, win.w + 8, 4, Wd.D('#c8c2d0')); Wd.F(win.u0 - 4, win.v0 - 4, win.w + 8, 1, Wd.D('#e4e0ea'));        // sill
        }
        cut(WR, RWIN, false); cut(WL, LWIN, true);
        // v22.3: the keeper's cottage door: a stone arch round a round-topped plank door with iron bands and a brass handle
        for (var kd = -3; kd < CD.w + 3; kd++) { var tcd = archTop({ w: CD.w + 6, v0: 0, h: 51 }, kd + 3); WR.F(CD.u0 + kd, 0, 1, Math.round(tcd), WR.D(kd % 6 === 0 ? '#c8c4d0' : '#b0aabb')); }
        for (kd = 0; kd < CD.w; kd++) { var tpd = archTop({ w: CD.w, v0: 0, h: 48 }, kd); WR.F(CD.u0 + kd, 0, 1, Math.round(tpd), WR.D(kd % 6 === 3 ? '#4a2c1c' : '#7a4c30')); WR.F(CD.u0 + kd, Math.round(tpd) - 2, 1, 2, WR.D('#9a6a40')); }
        WR.F(CD.u0, 10, CD.w, 2, WR.D(IRON[1])); WR.F(CD.u0, 30, CD.w, 2, WR.D(IRON[1])); WR.F(CD.u0 + CD.w - 6, 20, 2, 3, GOLD); WR.F(CD.u0 + CD.w - 6, 23, 2, 1, GOLDD);
        WR.F(CD.u0 + 6, 54, 12, 4, WR.D(WOODX)); WR.F(CD.u0 + 7, 55, 10, 2, WR.D('#e8d8b0')); WR.F(CD.u0 + 9, 55, 1, 2, WR.D('#c8303a')); WR.F(CD.u0 + 12, 55, 3, 1, WR.D('#5a3a2a'));   // a little sign: HOME
        // the stair door: a stone surround
        for (var k = -3; k < 27; k++) { var top = archTop({ w: 30, v0: 0, h: 51 }, k + 3), inner = (k >= 0 && k < 24) ? Math.round(archTop({ w: 24, v0: 0, h: 48 }, k)) : 0; WL.F(DU + k, inner, 1, Math.max(0, Math.round(top) - inner), WL.D(k % 6 === 0 ? '#c8c4d0' : '#b0aabb')); }
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, i, k;
    var add = function (s) { art.statics.push(s); return s; }, rs = rng(91);
    art.perch = {};
    // ---- landing ledge under the right window (owls take off from here)
    var lx0 = 2.35, lx1 = 4.55, lz = RWIN.v0 - 4;
    box(g, lx0, 0, lx1, 0.62, lz - 4, lz, '#c8c2d0', '#a8a2b4', '#8a8498'); line(g, P(lx0, 0.62, lz)[0], P(lx0, 0.62, lz)[1], P(lx1, 0.62, lz)[0], P(lx1, 0.62, lz)[1], '#e4e0ea');
    for (k = 0; k < 3; k++) { var cb = P(lx0 + 0.3 + k * 0.8, 0.4, lz - 4); poly(g, [[cb[0] - 2, cb[1]], [cb[0] + 2, cb[1]], [cb[0] + 1, cb[1] + 6], [cb[0] - 1, cb[1] + 6]], '#8a8498'); }      // corbels
    var pp0 = P(lx0 + 0.25, 0.45, lz + 6), pp1 = P(lx1 - 0.25, 0.45, lz + 6);                 // a perch rail across the ledge
    [lx0 + 0.25, lx1 - 0.25].forEach(function (a) { var q = P(a, 0.45, lz); R(g, q[0], q[1] - 6, 1, 6, WOODD); });
    line(g, pp0[0], pp0[1], pp1[0], pp1[1], WOODX); line(g, pp0[0], pp0[1] - 1, pp1[0], pp1[1] - 1, WOODH);
    art.perch.ledge = { p: P(3.0, 0.45, lz + 6), d: 30, z: lz + 6 }; art.perch.ledge2 = { p: P(4.05, 0.45, lz + 6), d: 30, z: lz + 6 };
    for (k = 0; k < 9; k++) { var lp = P(lx0 + 0.1 + rs() * (lx1 - lx0 - 0.2), 0.1 + rs() * 0.4, lz); R(g, lp[0], lp[1], 2, 1, '#f4f0e8'); }       // droppings / feathers
    art.win = { p: P(3.45, 0, RWIN.v0 + 24), out: P(3.45, -1.2, RWIN.v0 + 34) };
    // ---- wall pegs spiralling up to the rafters, Grandmother Hoot's shelf
    function peg(wall, a, z, key, big) {
      var p0 = W(wall, a, 0, z), p1 = W(wall, a, big ? 0.55 : 0.4, z), br = W(wall, a, 0, z - 7);
      line(g, br[0], br[1], p1[0], p1[1] + 1, WOODD);
      for (var j = -1; j <= 1; j++) line(g, p0[0], p0[1] + j, p1[0], p1[1] + j, j < 0 ? WOODH : j ? WOODX : WOOD);
      if (big) { box(g, wall === 'L' ? 0 : a - 0.45, wall === 'L' ? a - 0.45 : 0, wall === 'L' ? 0.6 : a + 0.45, wall === 'L' ? a + 0.45 : 0.6, z - 3, z, WOODH, WOOD, WOODD); }
      if (key) art.perch[key] = { p: W(wall, a, big ? 0.32 : 0.3, z + (big ? 0 : 1)), d: 12, z: z };
    }
    peg('L', 7.3, 26, 'peg1'); peg('L', 5.05, 40, 'peg2'); peg('L', 1.45, 60, 'shelf', true); peg('R', 1.25, 74, 'peg4'); peg('R', 5.45, 88, 'peg5'); peg('R', 7.3, 98, 'peg6'); peg('L', 6.6, 82, 'peg7');
    // ---- the letter rack: pigeonholes over a writing desk (right wall), letters spilling out (egg)
    var dx0 = 5.55, dx1 = 7.95, dz = 20;
    box(g, dx0, 0, dx1, 0.75, 0, dz, '#a8744a', '#8a5a34', '#6e4426'); box(g, dx0 - 0.04, -0.02, dx1 + 0.04, 0.8, dz - 2, dz, '#c08a58', '#7a4c2a', '#5e3a26');
    for (k = 0; k < 2; k++) { var dr0 = P(dx0 + 0.15 + k * 1.2, 0.75, 14), dr1 = P(dx0 + 1.05 + k * 1.2, 0.75, 14); poly(g, [dr0, dr1, [dr1[0], dr1[1] + 8], [dr0[0], dr0[1] + 8]], '#7a4c2a'); var kn = P(dx0 + 0.6 + k * 1.2, 0.76, 10); R(g, kn[0], kn[1], 2, 1, GOLD); }
    var RK = cvs(36, 34), rg = RK.g;
    R(rg, 0, 0, 36, 34, WOODX); R(rg, 1, 1, 34, 32, '#5e3a26');
    for (var ry = 0; ry < 4; ry++) for (var rx = 0; rx < 5; rx++) {
      var hx0 = 2 + rx * 7, hy0 = 2 + ry * 8; R(rg, hx0, hy0, 6, 7, '#2a1a14');
      var n = (rx * 3 + ry * 5) % 4;
      for (var q = 0; q < n; q++) { R(rg, hx0, hy0 + 6 - q * 2, 6, 2, q & 1 ? '#efe4c8' : '#f8f0dc'); R(rg, hx0 + 2, hy0 + 6 - q * 2, 1, 1, '#c8403a'); }
      if (rx === 3 && ry === 1) { R(rg, hx0, hy0, 6, 7, '#f8f0dc'); R(rg, hx0 + 1, hy0 + 2, 1, 1, '#c8403a'); R(rg, hx0 + 4, hy0 + 4, 1, 1, '#c8403a'); }   // the overstuffed hole
    }
    for (k = 0; k < 36; k += 7) R(rg, k, 0, 1, 34, '#8a5a34'); R(rg, 0, 33, 36, 1, WOODH);
    var rk = wallBlit(g, 'R', 5.75, 0.02, dz + 4, RK.c);
    // a cascade of identical sealed letters from the stuffed hole down over the desk to the floor
    var lc = rng(5150), env = function (x, y, tilt) { R(g, x - 1, y - 1, 7, 5, OUT); R(g, x, y, 5, 3, '#f8f0dc'); R(g, x, y, 5, 1, '#e8dcc0'); if (tilt) R(g, x + 4, y - 1, 2, 1, '#f8f0dc'); R(g, x + 2, y + 1, 1, 1, '#c8403a'); R(g, x + 3, y + 1, 1, 1, '#a82a30'); };
    var holeP = P(5.75 + 23 / 16, 0.04, dz + 4 + 34 - 10 - 8);
    for (k = 0; k < 6; k++) env(holeP[0] + 2 + k * 2 + (lc() * 3 | 0), holeP[1] + 4 + k * 5, k & 1);
    var dtop = P(7.2, 0.45, dz); for (k = 0; k < 10; k++) env(dtop[0] - 10 + (lc() * 18 | 0), dtop[1] - 5 + (lc() * 7 | 0), k & 1);
    var heap = P(7.2, 1.25, 0); for (k = 0; k < 22; k++) { var hr = lc(), ha = lc() * Math.PI; env(heap[0] - 16 + Math.round(Math.cos(ha) * 15 * hr) + 12, heap[1] - 4 + Math.round(Math.sin(ha) * 5 * hr) - Math.round((1 - hr) * 6), k & 1); }
    for (k = 0; k < 4; k++) env(heap[0] + 10 + k * 5, heap[1] + 2 + (k & 1) * 2, 0);
    halo(mg, heap[0] - 2, heap[1] - 6, 12, '#fff0c0', 0.25);
    // v29: one letter that is not like the others: pale blue, slightly damp, sealed with the crest of Velmarrow (a gold heron under a raincloud)
    var vl = P(5.95, 0.42, dz); R(g, vl[0] - 6, vl[1] - 5, 12, 8, OUT); R(g, vl[0] - 5, vl[1] - 4, 10, 6, '#b8d4e8'); R(g, vl[0] - 5, vl[1] - 4, 10, 1, '#d8e8f4'); R(g, vl[0] - 4, vl[1] - 3, 4, 1, '#8aa8c0');
    R(g, vl[0] + 1, vl[1] - 2, 3, 3, '#c8902a'); R(g, vl[0] + 2, vl[1] - 2, 1, 2, '#f2c44e'); R(g, vl[0] + 1, vl[1] - 4, 3, 1, '#e8eef4'); R(g, vl[0] + 2, vl[1] - 5, 1, 1, '#e8eef4');
    R(g, vl[0] - 3, vl[1] + 3, 1, 1, '#8ab8d8'); R(g, vl[0] + 4, vl[1] + 4, 1, 1, '#8ab8d8');
    art.statics.unshift({ x: vl[0] - 8, y: vl[1] - 8, w: 16, h: 13, fn: function () { try { if (GW.Journal && GW.Journal.rumour) GW.Journal.rumour('velmarrow-letter'); } catch (e) { /* optional */ } },
      texts: ['A pale blue letter, slightly damp, sealed with a gold heron under a little raincloud. The postmark: VELMARROW. It is addressed to "Whoever Is In Charge Of The Weather Here".',
        'The Velmarrow letter has been redirected four times. The owls refuse to fly that far west. "Too much rain," says a note in owl-scratch. "And bandits. Polite ones."'] });
    art.statics.unshift({ x: heap[0] - 20, y: holeP[1] - 2, w: 44, h: heap[1] - holeP[1] + 10, egg: 'acceptance-letters', text: 'A heap of identical letters, all sealed in red, all addressed to the same person: "You have been accepted. (Again. Please answer.)"' });
    art.eggs['acceptance-letters'] = { sx: heap[0] + 4, sy: heap[1] - 12 };
    add({ x: rk.x, y: rk.y, w: rk.w, h: rk.h - 6, texts: ['The letter rack: one hole per house in Griffinwood, and one marked "MISC., WET".', 'Outgoing post. The ones with paw prints are from the cats. Nobody delivers those.', 'A letter to the lake serpent, "c/o The Deep Bit". Return to sender, three times.'] });
    add({ x: P(dx0, 0.75, 0)[0], y: P(dx0, 0.75, dz)[1] - 2, w: P(dx1, 0.75, 0)[0] - P(dx0, 0.75, 0)[0], h: 26, texts: ['Thistledown\'s desk: string, sealing wax, a ledger of owls, and a biscuit tin full of mice. Do not open the biscuit tin.', 'An ink pot, a quill, and a list: "Bramblequill: bakery, mill, everyone. Pipkin: small things only."'] });
    // ---- the perch tree (own layer so people walk round it)
    var PT = layer(), q2 = PT.g, pc = POST;
    shadowOn(q2, pc[0] + 0.1, pc[1] + 0.1, 16, 6, 0.3);
    box(q2, pc[0] - 0.42, pc[1] - 0.42, pc[0] + 0.42, pc[1] + 0.42, 0, 5, '#9a9488', '#7e786c', '#6a6458');                 // a stone footing
    var pb = P(pc[0], pc[1], 0), top0 = 0, postTop = WH - 22;
    for (k = 0; k < postTop; k++) { var yy = pb[1] - 5 - k; R(q2, pb[0] - 4, yy, 9, 1, OUT); R(q2, pb[0] - 3, yy, 3, 1, '#9a6a40'); R(q2, pb[0], yy, 2, 1, WOOD); R(q2, pb[0] + 2, yy, 2, 1, WOODD); if ((k * 7) % 11 === 0) R(q2, pb[0] - 2, yy, 1, 2, '#7a4c2a'); }
    void top0;
    var ARMS = [{ z: 18, dx: 0, dy: 1, key: 'arm18' }, { z: 34, dx: 1, dy: -0.2, key: 'arm34' }, { z: 50, dx: -0.2, dy: 1, key: 'arm50' }, { z: 66, dx: -1, dy: 0.2, key: 'arm66' }, { z: 82, dx: 1, dy: 0.15, key: 'arm82' }];
    ARMS.forEach(function (a) {
      var len = 0.95, ex = pc[0] + a.dx * len, ey = pc[1] + a.dy * len, s0 = P(pc[0], pc[1], a.z), s1 = P(ex, ey, a.z), br = P(pc[0], pc[1], a.z - 8), bm = P(pc[0] + a.dx * 0.45, pc[1] + a.dy * 0.45, a.z);
      line(q2, br[0], br[1], bm[0], bm[1], WOODD);
      for (var j = -1; j <= 1; j++) line(q2, s0[0], s0[1] + j, s1[0], s1[1] + j, j < 0 ? WOODH : j ? WOODX : WOOD);
      R(q2, s1[0] - 1, s1[1] - 1, 3, 3, WOODD);
      art.perch[a.key] = { p: P(ex - a.dx * 0.12, ey - a.dy * 0.12, a.z + 1), d: 'post', z: a.z + 1 };
    });
    // the hen's sign, nailed to the post
    var sg = P(pc[0], pc[1] + 0.2, 8); R(q2, sg[0] - 11, sg[1] - 7, 23, 11, OUT); R(q2, sg[0] - 10, sg[1] - 6, 21, 9, '#e8d8b0'); R(q2, sg[0] - 10, sg[1] - 6, 21, 1, '#f8ecd0');
    for (k = 0; k < 3; k++) R(q2, sg[0] - 8, sg[1] - 4 + k * 2, k === 1 ? 17 : 14, 1, k === 1 ? '#c8303a' : '#5a3a2a'); R(q2, sg[0] - 1, sg[1] - 8, 2, 2, IRON[1]);
    art.statics.push({ x: sg[0] - 11, y: sg[1] - 7, w: 23, h: 11, kind: 'parch', text: 'A sign in Thistledown\'s firm hand: "Do NOT poke the hen."' });
    art.hen = { p: P(pc[0], pc[1] + 0.95, 19), sign: sg };
    art.statics.unshift({ x: art.hen.p[0] - 12, y: art.hen.p[1] - 20, w: 24, h: 20, egg: 'angry-hen', text: 'A single, very cross hen sits among the owls. A sign below: "Do NOT poke the hen."', fn: function (sc2, s) { sc2.def.ruffle(sc2, s); } });
    art.eggs['angry-hen'] = { sx: art.hen.p[0] + 10, sy: art.hen.p[1] - 18 };
    // a lantern hanging from the top arm
    var lnp = P(pc[0] + 0.55, pc[1] + 0.08, 82); line(q2, lnp[0], lnp[1], lnp[0], lnp[1] + 6, IRON[2]); R(q2, lnp[0] - 3, lnp[1] + 6, 7, 2, IRON[1]); R(q2, lnp[0] - 3, lnp[1] + 8, 7, 8, IRON[2]); R(q2, lnp[0] - 2, lnp[1] + 9, 5, 6, '#ffd98a'); R(q2, lnp[0], lnp[1] + 9, 1, 6, IRON[1]); R(q2, lnp[0] - 2, lnp[1] + 16, 5, 1, IRON[1]);
    halo(gg, lnp[0], lnp[1] + 12, 34, '#ffb860', 0.5); art.flames.push([lnp[0] + 0.5, lnp[1] + 13, 'post']);
    art.postLayer = PT.c;
    add({ x: pb[0] - 6, y: pb[1] - postTop - 4, w: 13, h: postTop - 18, texts: ['The perch tree: an old ship\'s mast, Thistledown says, though nobody knows how it got up the stairs.', 'Five perches spiral up the mast. The higher you sit, the more important you are. Grandmother Hoot refuses to climb.'] });
    // ---- floor props: water trough, seed sacks and a seed bin, the rocking chair, a ladder
    var tx0 = 6.35, tx1 = 8.4, ty0 = 6.05, ty1 = 6.7;
    shadowOn(g, (tx0 + tx1) / 2 + 0.1, ty1, 30, 6);
    box(g, tx0, ty0, tx1, ty1, 0, 10, '#9a6a40', '#8a5a34', '#6e4426');
    poly(g, [P(tx0 + 0.1, ty0 + 0.1, 10), P(tx1 - 0.1, ty0 + 0.1, 10), P(tx1 - 0.1, ty1 - 0.1, 10), P(tx0 + 0.1, ty1 - 0.1, 10)], '#4f86a8');
    for (k = 0; k < 6; k++) { var wp = P(tx0 + 0.3 + k * 0.3, ty0 + 0.2 + (k % 3) * 0.12, 10); R(g, wp[0], wp[1], 3, 1, k & 1 ? '#9ad0f0' : '#6aa8d0'); }
    [0, 1].forEach(function (j) { var a = P(tx0 + 0.25 + j * 1.5, ty1, 2), b = P(tx0 + 0.25 + j * 1.5, ty1, 9); line(g, a[0], a[1], b[0], b[1], IRON[1]); });
    art.trough = P((tx0 + tx1) / 2, (ty0 + ty1) / 2, 10);
    add({ x: P(tx0, ty1, 0)[0] - 2, y: P(tx1, ty0, 12)[1] - 4, w: P(tx1, ty0, 0)[0] - P(tx0, ty1, 0)[0] + 4, h: 26, fn: function (sc) { sc.ripple(); }, texts: ['The water trough. Sable drinks from it like a gentleman. Pipkin bathes in it like a puddle.', 'Splish. A feather spins slowly on the water.'] });
    function sack(ix, iy, col, label) {
      var c = P(ix, iy, 0); shadowOn(g, ix, iy, 9, 3);
      ell(g, c[0], c[1] - 7, 8, 7, OUT); ell(g, c[0], c[1] - 7, 7, 6, col); ell(g, c[0] - 2, c[1] - 9, 3, 3, mix(col, '#ffffff', 0.25));
      R(g, c[0] - 4, c[1] - 15, 9, 2, OUT); R(g, c[0] - 3, c[1] - 16, 7, 2, mix(col, '#000000', 0.1)); for (var j = 0; j < 5; j++) R(g, c[0] - 3 + j * 2, c[1] - 17, 1, 1, STRAW[j & 3]);
      if (label) { R(g, c[0] - 4, c[1] - 8, 8, 4, '#f4ead0'); R(g, c[0] - 3, c[1] - 7, 6, 1, '#6a4a2a'); R(g, c[0] - 2, c[1] - 5, 4, 1, '#6a4a2a'); }
    }
    sack(0.9, 5.4, '#c8b890', true); sack(0.75, 6.25, '#b8a880', true); sack(1.55, 6.0, '#d8c8a0', false);
    var spill = P(1.75, 6.55, 0); for (k = 0; k < 24; k++) R(g, spill[0] - 8 + (rs() * 16 | 0), spill[1] - 2 + (rs() * 4 | 0), 1, 1, rs() < 0.5 ? '#c8a050' : '#a88040');
    var bin = P(1.2, 4.6, 0); shadowOn(g, 1.2, 4.62, 10, 4); R(g, bin[0] - 8, bin[1] - 16, 17, 16, OUT); R(g, bin[0] - 7, bin[1] - 15, 15, 15, '#8a5a34'); for (k = -6; k < 8; k += 3) R(g, bin[0] + k, bin[1] - 15, 1, 15, '#6e4426'); R(g, bin[0] - 8, bin[1] - 18, 17, 3, WOODH); R(g, bin[0] - 8, bin[1] - 16, 17, 1, WOODD); R(g, bin[0] - 2, bin[1] - 20, 5, 2, IRON[1]);
    R(g, bin[0] - 5, bin[1] - 11, 11, 5, '#f4ead0'); R(g, bin[0] - 4, bin[1] - 10, 9, 1, '#6a4a2a'); R(g, bin[0] - 3, bin[1] - 8, 7, 1, '#a8433f');
    add({ x: P(0.6, 6.6, 0)[0] - 10, y: bin[1] - 22, w: P(1.9, 5.2, 0)[0] - P(0.6, 6.6, 0)[0] + 20, h: P(0.6, 6.6, 0)[1] - bin[1] + 26, texts: ['Seed sacks and the mouse bin. The bin is labelled "MICE (dried)". The sacks are labelled "NOT MICE".', 'Millet for the small owls, oats for the hen, and a secret sack of honey-biscuits for Grandmother Hoot.'] });
    // rocking chair by the left window (the keeper's seat; she sits in it as a sprite)
    var ch = P(1.5, 2.95, 0); shadowOn(g, 1.5, 3.0, 12, 4);
    line(g, ch[0] - 11, ch[1] + 1, ch[0] + 9, ch[1] - 2, WOODX); line(g, ch[0] - 10, ch[1] + 3, ch[0] + 10, ch[1], WOODX);          // rockers
    R(g, ch[0] - 8, ch[1] - 18, 2, 18, WOODD); R(g, ch[0] + 6, ch[1] - 18, 2, 17, WOODD);
    R(g, ch[0] - 9, ch[1] - 40, 17, 22, OUT); R(g, ch[0] - 8, ch[1] - 39, 15, 21, WOOD); for (k = -6; k < 6; k += 3) R(g, ch[0] + k, ch[1] - 37, 1, 17, WOODD); R(g, ch[0] - 8, ch[1] - 39, 15, 2, WOODH);
    R(g, ch[0] - 9, ch[1] - 19, 18, 3, WOODH); R(g, ch[0] - 7, ch[1] - 24, 13, 5, '#7a3a5a'); R(g, ch[0] - 6, ch[1] - 24, 11, 1, '#9a5a7a');
    art.chairAt = ch;
    // a knitted blanket over the arm, a little table with a teapot
    var tb = P(2.35, 2.2, 0); R(g, tb[0] - 1, tb[1] - 12, 2, 12, WOODD); ell(g, tb[0], tb[1] - 13, 7, 3, WOOD); ell(g, tb[0], tb[1] - 14, 6, 2, WOODH);
    ell(g, tb[0] + 1, tb[1] - 18, 4, 3, '#4f86a8'); R(g, tb[0] - 4, tb[1] - 19, 2, 2, '#4f86a8'); R(g, tb[0] + 4, tb[1] - 19, 3, 1, '#4f86a8'); R(g, tb[0], tb[1] - 22, 2, 1, '#2f5f80'); R(g, tb[0] - 1, tb[1] - 19, 1, 1, '#9ad0f0');
    add({ x: ch[0] - 12, y: ch[1] - 42, w: 34, h: 44, texts: ['Thistledown\'s rocking chair. It creaks in B flat. The owls like B flat.', 'A teapot with a knitted cosy shaped like an owl. The owls find this unsettling.'] });
    // a ladder up to the high perches (leaning on the right wall, past the desk)
    var la = P(8.75, 0.15, 0), lb = P(8.1, 0.15, 92); line(g, la[0], la[1], lb[0] - 2, lb[1], WOODD); line(g, la[0] + 6, la[1] - 3, lb[0] + 4, lb[1] - 3, WOODD);
    for (k = 1; k < 12; k++) { var t3 = k / 12; R(g, Math.round(la[0] + (lb[0] - 2 - la[0]) * t3), Math.round(la[1] + (lb[1] - la[1]) * t3) - 1, 7, 1, WOODH); }
    // ---- a candle sconce on each side of the door, a lantern by the rack
    [[DU / 16 + 1.85, 30]].forEach(function (s) { var p = P(0.08, s[0], s[1]); R(g, p[0] - 1, p[1] - 3, 3, 6, IRON[1]); R(g, p[0] - 3, p[1] + 1, 7, 2, IRON[2]); K.candle(p[0], p[1] + 1, 4, false); });
    var cn = P(8.4, 0.25, dz); K.candle(cn[0], cn[1], 6, true);
    // the windows: clicking either one says what is outside
    function winRect(wall, win) { var a = win.u0 / 16, b = (win.u0 + win.w) / 16, p0 = W(wall, a, 0, win.v0), p1 = W(wall, b, 0, win.v0 + win.h); return { x: Math.min(p0[0], p1[0]), y: Math.min(p0[1], p1[1]) - 4, w: Math.abs(p1[0] - p0[0]), h: win.h + 12 }; }
    var rwr = winRect('R', RWIN), lwr = winRect('L', LWIN);
    add({ x: rwr.x, y: rwr.y, w: rwr.w, h: rwr.h - 14, kind: 'parch', fn: function (sc) { sc.say(viewLine(sc.curT, 'R'), rwr.x + rwr.w / 2, rwr.y, 'parch'); }, stop: true });
    add({ x: lwr.x, y: lwr.y, w: lwr.w, h: lwr.h, kind: 'parch', fn: function (sc) { sc.say(viewLine(sc.curT, 'L'), lwr.x + lwr.w / 2, lwr.y, 'parch'); }, stop: true });
    var cda = CD.u0 / 16, cdb = (CD.u0 + CD.w) / 16, cp0 = W('R', cda, 0, 0), cp1 = W('R', cdb, 0, 0), cpt = W('R', cda, 0, 54);
    add({ id: 'cottage-door', x: cp0[0] - 2, y: cpt[1] - 2, w: cp1[0] - cp0[0] + 4, h: cp1[1] - cpt[1] + 4, stop: true, fn: function (sc) {
      var hasHome = true; try { hasHome = !GW.Interior.rooms || GW.Interior.rooms().indexOf('owlery-home') >= 0; } catch (e) { hasHome = true; }
      sc.say(hasHome ? 'Thistledown\'s cottage. A knitted sign: "HOME. Knock. Then wipe your talons."' : 'The keeper\'s door. It is shut, and smells faintly of toast.', cp0[0] + 14, cpt[1] - 2, 'parch');
      if (hasHome) { L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'owlery') GW.Interior.go('owlery-home'); } catch (e) { /* stays */ } }, 550); }
    } });
    var dr = W('L', DU / 16 + 0.75, 0, 0); add({ x: dr[0] - 14, y: dr[1] - 56, w: 26, h: 52, texts: ['The stair door. Two hundred and twelve steps down to the castle. Thistledown climbs them twice a day and calls it a stroll.', 'A note on the door: "Owls OUT the window, people OUT the door. Not the other way round."'] });
    // ---- moonlight shafts (night) and the hen, feathers
    var MS = layer(), ms = MS.g;
    poly(ms, [P(2.6, 0, RWIN.v0 + RWIN.h - 6), P(4.4, 0, RWIN.v0 + RWIN.h - 6), P(6.4, 4.6, 0), P(4.8, 5.3, 0)], 'rgba(150,170,255,0.22)');
    poly(ms, [P(4.9, 4.4, 0), P(6.4, 4.6, 0), P(4.8, 5.3, 0), P(3.9, 4.3, 0)], 'rgba(190,205,255,0.35)');
    poly(ms, [P(0, 2.6, LWIN.v0 + LWIN.h - 6), P(0, 4.3, LWIN.v0 + LWIN.h - 6), P(4.2, 6.6, 0), P(3.9, 4.6, 0)], 'rgba(150,170,255,0.18)');
    art.moon = MS.c;
    L.finishKit(K);
    art.owlSheets = OWLS.map(owlSheet); art.henSheet = henSheet(); art.feather = featherTex();
    ART = art;
    return art;
  }
  function viewLine(t, side) {
    var n = L.nightOf(t != null ? t : 0.4).night;
    if (side === 'R') return n > 0.5 ? 'Moonlight on the lake, and far below, the village lamps. An owl-shaped shadow crosses the moon.' : 'The landing window. Griffinwood spread out like a map: the plaza, the harbour, a very small fisherman.';
    return n > 0.5 ? 'Stars, more stars, and the faint glow of the wizard hall. Someone up there is still reading.' : 'Clouds at eye level. A gull looks in, sees the owls, and thinks better of it.';
  }
  function overlays() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function pane(g, win, kind, side) {
      var r = rng(side === 'R' ? 3 : 4);
      for (var k = 2; k < win.w - 2; k++) {
        var top = archTop(win, k) - 2, v;
        for (v = win.v0; v < top; v++) {
          var q = (v - win.v0) / win.h, c = kind === 'day' ? mix('#f6f0d8', '#7fb8e8', q) : kind === 'dusk' ? mix('#f6a070', '#6a4a9a', q) : mix('#2a2a60', '#101030', q);
          if (q < 0.16) c = kind === 'night' ? (k % 3 ? '#1e2a50' : '#2a3a68') : kind === 'dusk' ? mix('#a86a90', '#e8a070', (k % 4) / 4) : (k % 3 ? '#6fa3d2' : '#8ab8e0');   // far lake
          if (q >= 0.16 && q < 0.2) c = kind === 'night' ? '#1a2a24' : kind === 'dusk' ? '#5a5a58' : '#5a9a5a';                                       // far shore
          R(g, win.u0 + k, WH - 1 - v, 1, 1, c);
        }
      }
      if (kind === 'day') { R(g, win.u0 + 6, WH - win.v0 - 30, 9, 2, '#ffffff'); R(g, win.u0 + 8, WH - win.v0 - 32, 5, 2, '#ffffff'); R(g, win.u0 + 16, WH - win.v0 - 20, 8, 2, '#eef6ff'); }
      if (kind === 'night') { for (var s = 0; s < 9; s++) R(g, win.u0 + 3 + (r() * (win.w - 6) | 0), WH - win.v0 - 14 - (r() * (win.h - 18) | 0), 1, 1, '#fff6d8'); if (side === 'R') { R(g, win.u0 + 18, WH - win.v0 - 38, 6, 6, '#fff2c0'); R(g, win.u0 + 20, WH - win.v0 - 39, 5, 5, '#2a2a60'); } }
      if (kind === 'dusk') { R(g, win.u0 + 5, WH - win.v0 - 12, 6, 3, '#ffd890'); }
    }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), wr = mk(NX * 16, WH), wl = mk(NY * 16, WH);
      pane(wr.g, RWIN, kind, 'R'); pane(wl.g, LWIN, kind, 'L');
      shearInto(Lc, wr.c, false); shearInto(Lc, wl.c, true); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NX * 16, WH);              // v22.3: the cottage door open: warm firelight beyond (the keeper walks through it)
    for (var u = 0; u < CD.w - 4; u++) { var r = (CD.w - 4) / 2, dx = u + 0.5 - r, top = 2 + 44 - r + Math.sqrt(Math.max(0, r * r - dx * dx)), hh = Math.round(top - 2);
      R(dw.g, CD.u0 + 2 + u, WH - 2 - hh, 1, hh, u < 4 ? '#4a2c1c' : mix('#5a2e1a', '#e8a860', Math.min(1, u / 18))); }
    for (var st = 0; st < 3; st++) R(dw.g, CD.u0 + 6 + st * 3, WH - 6 - st * 6, 9, 2, mix('#c88a58', '#f0c888', st / 3));
    shearInto(D, dw.c, false); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(2.6, 0, RWIN.v0 + RWIN.h - 6), P(4.4, 0, RWIN.v0 + RWIN.h - 6), P(6.4, 4.6, 0), P(4.8, 5.3, 0)], 'rgba(255,226,160,0.3)'); out.shaft = S2.c;
    return out;
  }

  // ------------------------------------------------------------------ the keeper
  var THISTLE = L.prep({ key: 'thistledown', skin: 0xe8c0a0, hair: 0xd8d4cc, dress: 0x4e6a8a, hem: 0x3a4e6a, shawl: 0x7a5a3a, apron: 0xe8dcc0, shoe: 0x3a2a24, kerchief: true, hat: 0x5a7a4a, glasses: true, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 });
  var H = { door: { x: 1.15, y: 0.85, face: 'up' }, A: { x: 1.6, y: 6.9 }, B: { x: 2.7, y: 5.2 }, Cc: { x: 4.3, y: 6.3 }, D: { x: 6.3, y: 5.1 }, E: { x: 6.2, y: 2.4 }, F: { x: 3.0, y: 2.2 }, Gg: { x: 2.4, y: 3.6 } };
  var BASE_EDGES = { door: ['F'], A: ['B', 'Cc'], B: ['A', 'Cc', 'Gg'], Cc: ['A', 'B', 'D'], D: ['Cc', 'E'], E: ['D', 'F'], F: ['E', 'Gg', 'door'], Gg: ['F', 'B'] };
  function spots(extra) { var o = {}, k; for (k in H) o[k] = H[k]; for (k in extra) o[k] = extra[k]; return o; }
  function edges(extra) { var o = {}, k; for (k in BASE_EDGES) o[k] = BASE_EDGES[k].slice(); for (k in extra) { o[k] = (o[k] || []).concat(extra[k]); extra[k].forEach(function (n) { o[n] = o[n] || []; if (o[n].indexOf(k) < 0) o[n].push(k); }); } return o; }
  function owlHome(sc, key) { var o = sc && sc.owls && sc.owls.filter(function (w) { return w.O.key === key; })[0]; return o ? o.st !== 'away' : true; }

  function owlAct(O, st, t) {
    if (st === 'away') return (O.napHome && night(t)) ? O.napHome : O.awayAct;
    if (st === 'fly') return 'Flying across the loft';
    if (O.key === 'hoot') return owlsAwake(t) ? 'Holding court on her shelf' : 'Asleep on her shelf (snoring gently)';
    return owlsAwake(t) ? (O.fidget ? 'Hopping about, wide awake' : 'Wide awake on a perch') : (O.fidget ? 'Pretending to sleep' : 'Dozing on a perch');
  }

  GW.Interior.addRoom({
    key: 'owlery', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; },
    title: 'The Owlery', sub: 'Old Mother Thistledown\'s loft', subClosed: 'The night shift: owls awake, keeper tucked up next door',
    paint: paint, overlays: overlays,
    closed: function (sc, t) { return night(t); },
    windowLine: function (t) { return viewLine(t, 'R'); },
    extraPeople: function (t, sc) {
      var out = OWLS.map(function (O, i) { var o = sc && sc.owls ? sc.owls[i] : null, st = o ? o.st : (O.away(t) ? 'away' : 'perch'); return { id: 'owl-' + O.key, name: O.name, role: O.role, here: st !== 'away', activity: owlAct(O, st, t) }; });
      out.push({ id: 'owlery-hen', name: 'The Hen', role: 'Not an owl', here: true, activity: 'Sitting among the owls, glaring' });
      return out;
    },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-owlery-', cr = L.crisp;
      sc.post = A(sc.add.image(0, 0, cr(sc, T0 + 'post', art.postLayer) && T0 + 'post').setOrigin(0, 0).setDepth(100 + (POST[0] + POST[1] + 0.4) * 10));
      sc.boxes = [{ x0: POST[0] - 0.42, y0: POST[1] - 0.42, x1: POST[0] + 0.42, y1: POST[1] + 0.42, img: sc.post }];
      (art.flames || []).forEach(function (f) { if (f[2] === 'post') f[2] = sc.post.depth + 0.2; });
      sc.moon = A(sc.add.image(0, 0, cr(sc, T0 + 'moon', art.moon) && T0 + 'moon').setOrigin(0, 0).setDepth(5105).setBlendMode(Phaser.BlendModes ? Phaser.BlendModes.ADD : 1).setAlpha(0));
      // owls
      function perchAt(key) { var pq = art.perch[key]; return { x: pq.p[0], y: pq.p[1], z: pq.z || 0, d: pq.d === 'post' ? sc.post.depth + 0.5 : pq.d }; }
      sc.perchAt = perchAt;
      var t = L.timeNow();
      sc.owls = OWLS.map(function (O, i) {
        var tex = cr(sc, T0 + 'owl-' + O.key, art.owlSheets[i]); for (var f = 0; f < 8; f++) if (!tex.has('f' + f)) tex.add('f' + f, 0, f * OFW, 0, OFW, OFH);
        var away = O.away(t), h = perchAt(O.home);
        var o = { O: O, at: O.home, st: away ? 'away' : 'perch', x: h.x, y: h.y, z: h.z, d: h.d, f: 0, blink: 1500 + Math.random() * 3000, hop: 12000 + Math.random() * 20000, fl: null, pose: 0, poseT: 0 };
        o.img = A(sc.add.image(h.x, h.y + 1, T0 + 'owl-' + O.key, 'f0').setOrigin(0.5, 1).setDepth(h.d).setVisible(!away));
        return o;
      });
      sc.dyn.push(function (ax, ay) {
        for (var i = sc.owls.length - 1; i >= 0; i--) {
          var o = sc.owls[i], im = o.img; if (!im.visible || im.alpha < 0.5) continue;
          var hw = Math.max(6, 6 * o.O.k), hh = Math.max(10, 16 * o.O.k);
          if (ax > im.x - hw && ax < im.x + hw && ay > im.y - hh && ay < im.y + 1) return { kind: 'static', s: { x: im.x - hw, y: im.y - hh - 2, w: hw * 2, h: 4, kind: 'velda', owl: o, fn: function (sc2, s) { sc2.def.poke(sc2, s.owl); }, texts: o.O.lines, info: (function (oo) { return function () { return { name: oo.O.name, role: oo.O.role, activity: owlAct(oo.O, oo.st, sc.curT || t) }; }; })(o) } };
        }
        return null;
      });
      // the hen
      var ht = cr(sc, T0 + 'hen', art.henSheet); if (!ht.has('f0')) { ht.add('f0', 0, 0, 0, 26, 22); ht.add('f1', 0, 26, 0, 26, 22); }
      sc.hen = A(sc.add.image(art.hen.p[0], art.hen.p[1] + 1, T0 + 'hen', 'f0').setOrigin(0.5, 1).setDepth(sc.post.depth + 0.6)); sc.henT = 0; sc.henPokes = 0;
      var hs = art.statics.filter(function (s) { return s.egg === 'angry-hen'; })[0]; if (hs) hs.stop = false;
      cr(sc, T0 + 'feather', art.feather); var ft = sc.textures.get(T0 + 'feather'); if (!ft.has('f0')) { ft.add('f0', 0, 0, 0, 5, 4); ft.add('f1', 0, 5, 0, 5, 4); }
      sc.feathers = []; sc.featherT = 2000; sc.featherKey = T0 + 'feather';
      sc.dropFeather = function (x, y, kind, burst, floorY) {
        var im = sc.add.image(x, y, sc.featherKey, 'f' + (kind ? 1 : 0)).setOrigin(0.5, 0.5).setDepth(4700); sc.uiCam.ignore(im);
        sc.feathers.push({ im: im, t: 0, life: 9000, vy: burst ? -24 - Math.random() * 14 : 0, vx: burst ? (Math.random() - 0.5) * 50 : 0, ph: Math.random() * 6, floor: floorY || (y + 40 + Math.random() * 30) });
      };
      sc.ripple = function () { var p = art.trough; for (var j = 0; j < 5; j++) sc.puff(p[0] - 10 + j * 5, p[1] - 1, 'gwi-bubble', -8, 600, 5240); };
    },
    poke: function (sc, o) {
      if (o.st !== 'perch') return;
      o.pose = 3; o.poseT = 700; L.sfx('click');
      var im = o.img; for (var j = 0; j < 3; j++) sc.dropFeather(im.x + (Math.random() - 0.5) * 10, im.y - 10 * o.O.k, o.O.key === 'sable' || o.O.key === 'pipkin' ? 1 : 0, true, im.y + (o.z || 0));
    },
    ruffle: function (sc, s) {
      sc.henT = 1100; sc.henPokes++;
      for (var j = 0; j < 7; j++) sc.dropFeather(sc.hen.x + (Math.random() - 0.5) * 16, sc.hen.y - 12, 1, true, sc.hen.y + 18);
      sc.owls.forEach(function (o) { if (o.st === 'perch') { o.pose = 4; o.poseT = 1400; } });
      if (sc.henPokes >= 3) { s.stop = true; sc.say(['You were warned. Somewhere outside, a great many hens have turned to look this way.', 'BAWK. (The owls are pretending not to know you.)', 'The hen\'s eyes narrow. You hear wings. Lots of wings. Getting closer.'][(sc.henPokes - 3) % 3], s.x + s.w / 2, s.y - 2, 'parch'); }
    },
    tick: function (sc, dt, t, time) {
      sc.curT = t;
      var nk = L.nightOf(t), awake = owlsAwake(t);
      sc.moon.setAlpha(Math.min(1, nk.night * 1.2));
      // owls: sleep / blink / look about, hop to a spare perch, fly out of the landing window and back in
      var busy = {}; sc.owls.forEach(function (o) { if (o.st !== 'away') busy[o.fl ? o.fl.to : o.at] = 1; });
      var win = sc.art.win;
      sc.owls.forEach(function (o) {
        var O = o.O, want = O.away(t), im = o.img;
        if (o.st === 'perch' && want) { o.fl = { mode: 'out', x0: o.x, y0: o.y, x1: win.p[0], y1: win.p[1], T: 0, dur: 1500 }; o.st = 'fly'; if (Math.random() < 0.7 && !sc.hush()) sc.say(['Hoo-hoo! Off I go!', 'Back by supper!', '*a soft whoosh of wings*'][(Math.random() * 3) | 0], o.x, o.y - 14 * O.k, 'velda'); }
        if (o.st === 'away' && !want) { var hp = sc.perchAt(O.home); o.at = O.home; o.fl = { mode: 'in', x0: win.p[0], y0: win.p[1], x1: hp.x, y1: hp.y, d1: hp.d, T: 0, dur: 1600, to: O.home }; o.st = 'fly'; }
        if (o.st === 'perch') {
          o.hop -= dt;
          if (o.hop <= 0) {
            o.hop = (awake ? 14000 : 40000) + Math.random() * 20000;
            var tgt = o.at === O.home ? O.alt : O.home;
            if (tgt && !busy[tgt] && (awake || O.fidget)) { var tp = sc.perchAt(tgt); o.fl = { mode: 'hop', x0: o.x, y0: o.y, x1: tp.x, y1: tp.y, d1: tp.d, T: 0, dur: 1100, to: tgt }; o.st = 'fly'; busy[tgt] = 1; }
          }
        }
        if (o.st === 'fly' && o.fl) {
          var F = o.fl; F.T += dt; var k = Math.min(1, F.T / F.dur), e = k * k * (3 - 2 * k), cx = (F.x0 + F.x1) / 2, cy = Math.min(F.y0, F.y1) - (F.mode === 'hop' ? 16 : 26);
          o.x = (1 - e) * (1 - e) * F.x0 + 2 * (1 - e) * e * cx + e * e * F.x1; o.y = (1 - e) * (1 - e) * F.y0 + 2 * (1 - e) * e * cy + e * e * F.y1;
          var fa = 1;
          if (F.mode === 'out') fa = k > 0.8 ? (1 - k) / 0.2 : 1; if (F.mode === 'in') fa = k < 0.2 ? k / 0.2 : 1;
          im.setVisible(true).setAlpha(fa).setDepth(4600).setFlipX(F.x1 < F.x0);
          im.setScale(F.mode === 'out' ? 1 - 0.3 * k : F.mode === 'in' ? 0.7 + 0.3 * k : 1);
          im.setFrame('f' + [5, 6, 7, 6][Math.floor(time / 95) % 4]);
          if (k >= 1) {
            if (F.mode === 'out') { o.st = 'away'; im.setVisible(false); }
            else { var pz = sc.perchAt(F.to); o.st = 'perch'; o.at = F.to; o.d = pz.d; o.z = pz.z; im.setScale(1).setAlpha(1).setDepth(F.d1); o.pose = 3; o.poseT = 500; }
            o.fl = null;
          }
        }
        if (o.st === 'perch') {
          o.blink -= dt; o.poseT -= dt;
          var sleepy = !awake && !O.fidget || (O.sleepy && Math.sin(time / 9000 + 1) > 0.2);
          if (o.poseT <= 0) {
            if (sleepy) { o.pose = Math.random() < 0.15 ? 1 : 2; o.poseT = 3000 + Math.random() * 4000; }
            else { var rr = Math.random(); o.pose = rr < 0.55 ? 0 : rr < 0.8 ? 4 : rr < 0.9 ? 3 : 0; o.poseT = 1200 + Math.random() * 2600; if (O.fidget && rr > 0.9) o.poseT = 400; }
          }
          var f = o.pose; if (!sleepy && f === 0 && o.blink <= 0) { f = 1; if (o.blink < -140) o.blink = 1800 + Math.random() * 3500; }
          var bob = O.fidget && awake && (Math.floor(time / 300) % 7 === 0) ? -1 : 0;
          im.setFrame('f' + f).setPosition(Math.round(o.x), Math.round(o.y) + 1 + bob).setDepth(o.d).setFlipX(O.key === 'pipkin' ? Math.floor(time / 2500) % 2 === 1 : false);
          if (O.sleepy && sleepy) { o.zz = (o.zz || 1500) - dt; if (o.zz <= 0) { o.zz = 2600; sc.puff(o.x + 10, o.y - 26, 'gwi-zzz', -9, 2400, 5260); } }
        } else if (o.st === 'fly') im.setPosition(Math.round(o.x), Math.round(o.y));
      });
      // the hen: sits and glares; ruffles when poked, and now and then on her own
      sc.henT -= dt; if (sc.henT < -9000 - Math.random() * 20000) { sc.henT = 500; }
      sc.hen.setFrame(sc.henT > 0 && Math.floor(time / 120) % 2 === 0 ? 'f1' : 'f0');
      // the keeper dozes in her rocker: zzz
      var kp = sc.people[0]; if (kp && !kp.path.length && kp.at === 'chair' && kp.alpha > 0.5) { sc.kzT = (sc.kzT || 1200) - dt; if (sc.kzT <= 0) { sc.kzT = 2300; var kq = P(kp.x, kp.y); sc.puff(kq[0] + 7, kq[1] - 34, 'gwi-zzz', -9, 2400, 5260); } }
      // drifting feathers: a few at a time, more at night
      sc.featherT -= dt; if (sc.featherT <= 0 && sc.feathers.length < 6) { sc.featherT = (awake ? 1800 : 3800) + Math.random() * 2000; var src = sc.owls.filter(function (o) { return o.st === 'perch'; }); if (src.length) { var so = src[(Math.random() * src.length) | 0]; sc.dropFeather(so.x + (Math.random() - 0.5) * 6, so.y - 6, so.O.key === 'clementine' || so.O.key === 'hoot' ? 0 : 1, false, so.y + (so.z || 0)); } }
      sc.feathers = sc.feathers.filter(function (fe) {
        fe.t += dt; var k2 = fe.t / fe.life; if (k2 >= 1) { fe.im.destroy(); return false; }
        fe.vy = Math.min(fe.vy + 30 * dt / 1000, 9); fe.im.y += fe.vy * dt / 1000; fe.im.x += (Math.sin(fe.t / 380 + fe.ph) * 10 + fe.vx) * dt / 1000; fe.vx *= 0.98;
        fe.im.setFlipX(Math.sin(fe.t / 380 + fe.ph) < 0).setAlpha(k2 > 0.8 ? (1 - k2) / 0.2 : 1);
        if (fe.im.y >= fe.floor) { fe.im.y = fe.floor; fe.vy = 0; fe.vx = 0; fe.t = Math.max(fe.t, fe.life * 0.82); }
        return true;
      });
    },
    people: [{
      name: 'Old Mother Thistledown', role: 'Owl-keeper', look: THISTLE, leaveAct: 'Slipping through to her cottage', awayAct: 'Next door in her cottage (kettle on)',
      present: function (t) { return !keeperHome(t); },
      start: function (t) { return night(t) ? 'chair' : 'feed'; },
      spots: spots({
        feed: { x: 5.3, y: 4.5, face: 'up', anim: 'reach', act: 'Feeding the owls on the perch tree', wait: [3200, 3200] },
        ledge: { x: 3.45, y: 1.05, face: 'up', anim: 'weave', act: 'Tying a letter to an owl\'s leg', wait: [5000, 7000] },
        rack: { x: 6.8, y: 1.45, face: 'up', anim: 'weave', act: 'Sorting the post at the letter rack', wait: [6000, 9000] },
        trough: { x: 7.4, y: 5.4, face: 'down', anim: 'brew', act: 'Filling the water trough', wait: [4000, 6000] },
        sacks: { x: 1.95, y: 5.65, face: 'left', anim: 'reach', act: 'Scooping seed from the sacks', wait: [3200, 3200] },
        hoot: { x: 1.4, y: 1.7, face: 'up', act: 'Chatting with Grandmother Hoot', wait: [5000, 7000] },
        chair: { x: 1.5, y: 2.95, face: 'down', anim: 'sit', act: 'Dozing in her rocking chair', wait: [9000, 14000] },
        sweep: { x: 3.4, y: 4.6, face: 'down', anim: 'weave', act: 'Raking fresh straw round the perch tree', wait: [5000, 7000] }
      }),
      edges: edges({ feed: ['Cc'], ledge: ['F'], rack: ['E'], trough: ['D'], sacks: ['A', 'B'], hoot: ['F', 'Gg'], chair: ['Gg'], sweep: ['B', 'Cc'] }),
      next: function (at, t) {
        if (night(t)) return at === 'chair' ? (Math.random() < 0.25 ? 'feed' : 'chair') : 'chair';
        var sc = GW.Interior._lib.S.scene, pool = ['feed', 'feed', 'rack', 'trough', 'sacks', 'hoot', 'sweep', 'chair'];
        if (owlHome(sc, 'bramblequill')) pool.push('ledge', 'ledge');
        pool = pool.filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0];
      },
      lines: {
        feed: ['Here you are, Pipkin, one mouse. No, you may not have two. You are the size of a mouse.', 'Breakfast, my darlings! Mice for the big ones, millet for the small ones, oats for... her.', 'Clementine, stop preening and eat.'],
        ledge: ['Hold still, Bramblequill. Bakery, mill, then straight home. No sightseeing.', 'There. Tied tight. Off you go, and mind the gulls.'],
        rack: ['Another one for the same house? That is the forty-third this week.', 'Wet, wet, singed, wet. Who keeps posting to the lake serpent?'],
        brew: ['Fresh water! Sable, you may drink first, you have been out all night.'],
        reach: ['Millet, oats, and the biscuits I am NOT giving to Grandmother Hoot.'],
        hoot: ['Morning, Grandmother. Yes, you are still the eldest. No, I will not polish your spectacles again.'],
        sit: ['Mmm. Five minutes. Wake me if the hen starts anything.', 'Zzz... no, Pipkin... you cannot carry the piano...'],
        weave: ['Fresh straw for the night shift. Mind your feet, little ones.'],
        click: ['Thistledown, owl-keeper. Forty years up these stairs and my knees have written to complain.', 'Do not mind the hen. Do not poke the hen. Nobody knows where she came from.', 'Every owl here has a name and an opinion. Mostly the opinion is "more mice".', 'Want to send a letter? Leave it in the rack. Bramblequill will find it. Eventually.'],
        arrive: ['Up the stairs, up the stairs... hello, my feathered lot!'], leave: ['Back in a tick, dears. Behave.']
      }
    }]
  });
  GW.OwleryParts = { OWLS: OWLS, owlSheet: owlSheet, OFW: OFW, OFH: OFH, night: night, keeperHome: keeperHome, CD: CD };
  GW.Interior.EGGS.push(
    { id: 'acceptance-letters', room: 'owlery', label: 'A heap of identical sealed letters spilling out of the owlery letter rack, every one addressed to the same person: "You have been accepted. (Again. Please answer.)"' },
    { id: 'angry-hen', room: 'owlery', label: 'A single, very cross hen sitting among the owls under a sign: "Do NOT poke the hen." You poked the hen.' }
  );
})();
