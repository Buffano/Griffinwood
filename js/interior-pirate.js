/* Griffinwood Village - js/interior-pirate.js (v19, agent B)  The interiors of Saltfang Key, the pirate isle.
 * Five noZone rooms, opened from the isle map (js/pirate-isle.js) with GW.Interior.go(key); the exit door (or Esc / the close button)
 * leaves back to the isle with GW.Interior.close(). The deck hatch and the cabin ladder switch between the two ship rooms with go().
 *   'pirate-deck'        Deck of the Purring Tempest: bulwarks, three cannons, a mast with a crow's nest, the helm, a hatch down to the cabin.
 *   'pirate-cabin'       The Captain's Cabin: stern windows, the treasure map on the desk, a knitting armchair, tea, a giant cat cushion bed (v22; was a hammock), Squawkins.
 *   'pirate-tavern'      The Crooked Cutlass: a bar with a lane behind it (Cookie Flint never stands on the bar), a shanty board,
 *                        an arm-wrestling table where an octopus is winning, a hearth, barrel tables.
 *   'pirate-cave'        Saltfang Grotto: glowing pools, a ship's bell, a parrot carving, a skull-shaped rock and a chest. The puzzle:
 *                        tap the bell, then the parrot, then the skull rock (the clue is on the cabin map) and the chest opens.
 *   'pirate-lighthouse'  The Lighthouse of Lies: a lantern behind a painted moon, a crank that turns the beam toward the rocks,
 *                        a tally board, and Wick Shelley, the keeper, who is very sorry about all of it.
 * People use GW.PirateCrew (js/pirate-crew.js, textures 'gw-char-<id>') when it is loaded; otherwise this file paints stand-ins with
 * the village body generator (GW.Sprites._drawChar). Walkers follow fixed, checked lanes; no idle spot is within 0.9 cell of a door.
 * Eggs (room key = the room): pir-deck-tea-cannon, pir-deck-knitted-flag, pir-cabin-five-sleeves, pir-cabin-mane-brush,
 *   pir-tavern-octopus-wins, pir-tavern-shanty-board, pir-cave-echo, pir-cave-treasure (puzzle reward), pir-lies-painted-moon, pir-lies-logbook.
 * Bestiary: GW.Interior.sight('parrot-quartermaster') (Squawkins, cabin), ('wreck-octopus') (the octopus in the tavern, on its evening off).
 * Treasure state: GW.PirateTreasure.solved() / solve() / clear(), localStorage 'griffinwood-pirate-v1'. The lead's "Reset Easter eggs" calls clear().
 * Audio: GW.Audio.setRoomAmbience('pirate-ship' | 'pirate-tavern' | 'pirate-cave' | 'lighthouse'), null on leaving. Fail soft.
 * All art, names and jokes are original. Load after js/interior.js (and after js/pirate-crew.js if it exists; it is looked up lazily).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};

  // ------------------------------------------------------------------ treasure state (exists even without the interior framework)
  var TKEY = 'griffinwood-pirate-v1';
  function tload() { try { return JSON.parse(localStorage.getItem(TKEY) || '{}') || {}; } catch (e) { return {}; } }
  function tsave(o) { try { localStorage.setItem(TKEY, JSON.stringify(o)); } catch (e) { /* private mode */ } }
  GW.PirateTreasure = {
    ORDER: ['bell', 'parrot', 'skull'],
    CLUE: 'First the bell, then the bird, then the bony grin.',
    solved: function () { return !!tload().solved; },
    solve: function () { var o = tload(); o.solved = true; tsave(o); },
    clear: function () { try { localStorage.removeItem(TKEY); } catch (e) { /* nothing to clear */ } }
  };

  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX;
  var FW = 26, FH = 36;
  function nightish(t) { return t > 0.8 || t < 0.22; }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function safe(fn) { try { return fn(); } catch (e) { if (window.console) console.warn('[pirate rooms]', e); return null; } }

  // ------------------------------------------------------------------ small drawing helpers (shared by all five rooms)
  var FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'], N: ['111', '101', '101', '101', '101'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '111', '011'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'], W: ['101', '101', '101', '111', '101'], X: ['101', '101', '010', '101', '101'], Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'], '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['110', '001', '010', '100', '111'], '3': ['110', '001', '010', '001', '110'], '7': ['111', '001', '010', '010', '010'], '!': ['010', '010', '010', '000', '010'], '?': ['110', '001', '010', '000', '010'], ':': ['000', '010', '000', '010', '000'] };
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += s[i] === ' ' ? 2 : 4; return w - 1; }
  function plaqueCanvas(lines, ink, bg, edge) {
    var w = 0, i; lines.forEach(function (l) { w = Math.max(w, textW(l)); }); w += 4;
    var h = lines.length * 6 + 2, c = mk(w, h), q = c.g;
    R(q, 0, 0, w, h, edge || GOLDD); R(q, 1, 1, w - 2, h - 2, bg || '#2a1a14');
    lines.forEach(function (l, li) {
      var x = 2 + Math.floor((w - 4 - textW(l)) / 2), y = 2 + li * 6;
      for (i = 0; i < l.length; i++) {
        if (l[i] === ' ') { x += 2; continue; }
        (FONT[l[i]] || FONT.O).forEach(function (row, r) { for (var cc = 0; cc < 3; cc++) if (row[cc] === '1') R(q, x + cc, y + r, 1, 1, ink); });
        x += 4;
      }
    });
    return c.c;
  }
  function archF(F, u0, w, v0, h, col) { var r = w / 2; for (var k = 0; k < w; k++) { var dx = k + 0.5 - r, top = v0 + h - r + Math.sqrt(Math.max(0, r * r - dx * dx)); F(u0 + k, v0, 1, Math.round(top - v0), col); } }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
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
  function isoBoxOn(q, x0, y0, x1, y1, z0, z1, top, l, r) {
    poly(q, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], l); poly(q, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], r);
    poly(q, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(30,16,28,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var ww = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - ww, c[1] + j, ww * 2, 1); } }
  function barrelOn(g, cx, cy, h, rx, tops) {          // an upright barrel standing on cell (cx, cy)
    var b = P(cx, cy, 0), y;
    for (y = 0; y < h; y++) { var bw = rx + (y > 2 && y < h - 3 ? 1 : 0); R(g, b[0] - bw, b[1] - y - 1, bw * 2, 1, (y % 6 === 2) ? IRON[1] : (y & 1 ? '#9a6a3e' : '#8a5a34')); R(g, b[0] - bw, b[1] - y - 1, 2, 1, '#b98450'); R(g, b[0] + bw - 2, b[1] - y - 1, 2, 1, '#5e3a22'); }
    ell(g, b[0], b[1] - h, rx, Math.max(2, rx * 0.4), OUT); ell(g, b[0], b[1] - h, rx - 1, Math.max(1, rx * 0.4 - 1), tops || '#b88250');
    return [b[0], b[1] - h];
  }
  function lanternOn(g, gg, x, y, lit) {
    R(g, x - 3, y, 7, 2, IRON[1]); R(g, x - 3, y + 2, 7, 8, IRON[2]); R(g, x - 2, y + 3, 5, 6, lit ? '#ffd98a' : '#5a4a3a'); R(g, x, y + 3, 1, 6, IRON[1]); R(g, x - 2, y + 10, 5, 1, IRON[1]); R(g, x - 1, y - 2, 3, 2, IRON[2]);
    if (lit && gg) halo(gg, x, y + 6, 26, '#ffb860', 0.5);
  }
  function ambience(sc, key) {
    function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
    sc.ambOn = true; amb(key);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* the tick covers it */ }
  }
  function leaveTo(from, line, wall, u, v) {          // exit: a word, then back to the isle
    return function (sc) { var p = wpf(wall, u, v); sc.say(line, p[0], p[1], 'parch'); L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === from) GW.Interior.close(); } catch (e) { /* stays */ } }, 700); };
  }
  function goTo(from, to, line, wall, u, v) {
    return function (sc) { var p = wpf(wall, u, v); sc.say(line, p[0], p[1], 'parch'); L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === from) GW.Interior.go(to); } catch (e) { /* stays */ } }, 650); };
  }
  var NOWHERE = { building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; } };
  function roomDef(o) { var d = {}; Object.keys(NOWHERE).forEach(function (k) { d[k] = NOWHERE[k]; }); Object.keys(o).forEach(function (k) { d[k] = o[k]; }); return d; }

  // ------------------------------------------------------------------ the sea outside (window pictures for day / dusk / night)
  var SKY = { day: ['#5fa8e2', '#cdeaf8'], dusk: ['#4e3484', '#f8a468'], night: ['#0a0c2a', '#25305c'] };
  var SEA = { day: ['#3a9ac8', '#14608e'], dusk: ['#8a5a8e', '#3a2c62'], night: ['#16305a', '#08142c'] };
  function seaPano(w, h, kind, seed, o) {
    o = o || {};
    var c = cvs(w, h), q = c.g, r = rng(seed), hz = Math.round(h * (o.hz || 0.56)), x, y, i, sk = SKY[kind], se = SEA[kind];
    for (y = 0; y < hz; y++) R(q, 0, y, w, 1, mix(sk[0], sk[1], Math.pow(y / Math.max(1, hz), 1.25)));
    if (kind === 'night') {
      for (i = 0; i < w * hz / 26; i++) R(q, r() * w | 0, r() * hz * 0.9 | 0, 1, 1, r() < 0.3 ? '#ffe9a8' : '#eef2ff');
      if (o.moon !== false) { var mx = Math.round(w * (o.moonX || 0.72)), my = Math.round(hz * 0.32); ell(q, mx, my, 5, 5, '#fff2c8'); ell(q, mx + 2, my - 1, 4, 4, sk[0]); }
    } else if (kind === 'day') {
      for (i = 0; i < 3; i++) { var cx = r() * w, cy = hz * (0.15 + r() * 0.4); ell(q, cx, cy, 8 + r() * 6, 2, '#ffffff'); ell(q, cx + 4, cy - 2, 5, 2, '#ffffff'); ell(q, cx - 2, cy + 1, 9, 1, '#e8f4fc'); }
    } else {
      var sx = Math.round(w * (o.sunX || 0.3)); ell(q, sx, hz, 8, 6, '#ffd070'); ell(q, sx, hz, 5, 4, '#fff0b0');
      for (i = 0; i < 3; i++) R(q, r() * w | 0, hz * (0.3 + r() * 0.4) | 0, 10 + r() * 14 | 0, 1, '#f8b8a0');
    }
    if (o.shore) {                                   // the isle seen from the ship: sand, palms, roofs
      var base = hz + 1;
      for (x = 0; x < w; x++) { var sh = Math.round(4 + 3 * Math.sin(x * 0.07 + 1) + 2 * Math.sin(x * 0.19)); R(q, x, base - sh, 1, sh + 2, kind === 'night' ? '#2a2a3a' : kind === 'dusk' ? '#8a6a6a' : '#e8d29a'); R(q, x, base - sh - 3, 1, 3, kind === 'night' ? '#1a2a24' : kind === 'dusk' ? '#4a5a48' : '#4f9a52'); }
      for (i = 0; i < 6; i++) {
        var px = Math.round(w * (0.08 + i * 0.16) + r() * 6), pb = base - 6, ph = 12 + (r() * 8 | 0), lean = (r() - 0.5) * 6, trunk = kind === 'night' ? '#2a2030' : '#8a6a44', leaf = kind === 'night' ? '#14261e' : kind === 'dusk' ? '#3a5a3e' : '#3a8a48';
        for (var k = 0; k < ph; k++) R(q, Math.round(px + lean * k / ph), pb - k, 1, 1, trunk);
        var tx = Math.round(px + lean), ty = pb - ph; [[-5, 1], [-3, -1], [3, -1], [5, 1], [0, -2]].forEach(function (f) { line(q, tx, ty, tx + f[0], ty + f[1] + 2, leaf); line(q, tx, ty + 1, tx + f[0], ty + f[1] + 3, leaf); });
      }
      var rx0 = Math.round(w * 0.55); R(q, rx0, base - 16, 14, 10, kind === 'night' ? '#3a2a30' : '#9a6a44'); poly(q, [[rx0 - 2, base - 16], [rx0 + 16, base - 16], [rx0 + 7, base - 23]], kind === 'night' ? '#2a1a24' : '#6a3a2a');
      if (kind !== 'day') { R(q, rx0 + 3, base - 12, 2, 2, '#ffd070'); R(q, rx0 + 9, base - 12, 2, 2, '#ffd070'); }
    }
    if (o.liar) {                                    // the Lighthouse of Lies on its spit, far away
      var lx = Math.round(w * o.liar), lb = hz + 1;
      R(q, lx - 6, lb - 3, 14, 4, kind === 'night' ? '#20202c' : '#6a6a72');
      for (y = 0; y < 22; y++) R(q, lx - 2 + Math.round(y * 0.12), lb - 3 - y, 4, 1, kind === 'night' ? '#3a3440' : (y % 6 < 3 ? '#e8e0d0' : '#c85a4a'));
      R(q, lx, lb - 28, 4, 4, kind === 'night' ? '#ffe08a' : '#4a3a3a');
      if (kind === 'night') { q.fillStyle = 'rgba(255,224,140,0.22)'; q.beginPath(); q.moveTo(lx + 2, lb - 26); q.lineTo(lx - 40, lb + 4); q.lineTo(lx - 26, lb + 8); q.closePath(); q.fill(); }
    }
    for (y = hz; y < h; y++) R(q, 0, y, w, 1, mix(se[0], se[1], (y - hz) / Math.max(1, h - hz)));
    R(q, 0, hz, w, 1, kind === 'night' ? '#3a5a8a' : kind === 'dusk' ? '#f8c8a0' : '#bfe6f8');
    for (i = 0; i < w * (h - hz) / 40; i++) { var gx = r() * w | 0, gy = hz + 2 + (r() * (h - hz - 2) | 0); R(q, gx, gy, 2 + (r() * 3 | 0), 1, kind === 'night' ? '#4a6a9a' : kind === 'dusk' ? '#e8a8a0' : '#9fd8f2'); }
    (o.wrecks || []).forEach(function (f, n) {     // wrecks sticking out of the water, the reason for half the jokes on this isle
      var wx = Math.round(w * f), wy = hz + 3 + (n % 2) * 3, wood = kind === 'night' ? '#2a2028' : '#5a3a28', sail = kind === 'night' ? '#4a4050' : '#d8c8b0';
      if (n % 2 === 0) { for (var m = 0; m < 14; m++) R(q, wx + Math.round(m * 0.35), wy - m, 1, 1, wood); poly(q, [[wx + 2, wy - 11], [wx + 8, wy - 8], [wx + 3, wy - 5]], sail); R(q, wx - 3, wy, 8, 1, kind === 'night' ? '#6a8ab0' : '#ffffff'); }
      else { poly(q, [[wx - 6, wy + 1], [wx + 2, wy - 7], [wx + 5, wy - 6], [wx + 4, wy + 1]], wood); R(q, wx - 7, wy + 1, 13, 1, kind === 'night' ? '#6a8ab0' : '#ffffff'); }
    });
    return c.c;
  }
  // overlays: windows on either wall; shape 'arch' | 'rect' | 'round' | 'full' (a whole band of the wall, for the open deck)
  function maskInto(wq, win, pan, WH) {
    var u, hh, top, rd, dx;
    if (win.shape === 'arch') { rd = win.w / 2; for (u = 0; u < win.w; u++) { dx = u + 0.5 - rd; top = win.v0 + win.h - rd + Math.sqrt(Math.max(0, rd * rd - dx * dx)); hh = Math.round(top - win.v0); wq.g.drawImage(pan, u, win.h - hh, 1, hh, win.u0 + u, WH - win.v0 - hh, 1, hh); } }
    else if (win.shape === 'round') { rd = win.w / 2; for (u = 0; u < win.w; u++) { dx = u + 0.5 - rd; hh = Math.round(2 * Math.sqrt(Math.max(0, rd * rd - dx * dx))); if (hh <= 0) continue; var y0 = Math.round(win.h / 2 - hh / 2); wq.g.drawImage(pan, u, y0, 1, hh, win.u0 + u, WH - win.v0 - win.h + y0, 1, hh); } }
    else wq.g.drawImage(pan, 0, 0, win.w, win.h, win.u0, WH - win.v0 - win.h, win.w, win.h);
  }
  function shearInto(g, src, left) {
    var G = L.G(); for (var u = 0; u < src.width; u++) g.drawImage(src, u, 0, 1, G.WH, left ? G.OX - 1 - u : G.OX + u, G.OY + Math.floor(u / 2) - G.WH, 1, G.WH);
  }
  function winOverlays(geom, wins, seed, after) {
    return function (art) {
      L.setGeom(geom);
      var G = L.G(), out = {};
      ['day', 'dusk', 'night'].forEach(function (kind) {
        var room = mk(G.RW, G.RH);
        ['R', 'L'].forEach(function (wall) {
          var ws = wins.filter(function (w) { return w.wall === wall; }); if (!ws.length) return;
          var wc = mk(wall === 'R' ? G.NX * 16 : G.NY * 16, G.WH);
          ws.forEach(function (w, k) { maskInto(wc, w, seaPano(w.w, w.h, kind, seed + k * 7 + (wall === 'L' ? 50 : 0), w.pano), G.WH); if (w.frame) w.frame(wc.g, G.WH, kind); });
          shearInto(room.g, wc.c, wall === 'L');
        });
        if (after) after(room.g, kind, G);
        out[kind] = room.c;
      });
      out.door = mk(G.RW, G.RH).c; out.shaft = mk(G.RW, G.RH).c;
      return out;
    };
  }
  function leadedPanes(g, w, WH, col) {             // rect window mullions: a 3 x 2 grid of small panes
    var x0 = w.u0, y0 = WH - w.v0 - w.h, i;
    for (i = 1; i < 3; i++) R(g, x0 + Math.round(w.w * i / 3), y0, 1, w.h, col);
    R(g, x0, y0 + Math.round(w.h / 2), w.w, 1, col);
    R(g, x0, y0, w.w, 1, 'rgba(255,255,255,0.3)');
  }

  // ------------------------------------------------------------------ people: the crew sheets (GW.PirateCrew) or a painted stand-in
  var LOOKS = {                                       // stand-ins (only used if js/pirate-crew.js is missing) and our own two extras
    'roarick': { id: 'pir-roarick', style: 'souwester', hat: 0x2a1a2a, coat: 0xb02a2a, skin: 0xd8a050, hair: 0xb8662a, accent: 0xf2c44e, sleeve: 0xb02a2a, pants: 0x3a2a3a, shoe: 0x2a1a1a, mane: 0xb8662a },
    'bosun-marla': { id: 'pir-bosun-marla', style: 'knit', hat: 0x3a4a6a, coat: 0x2c5a6a, skin: 0xc88a62, hair: 0x2a1a1a, accent: 0xe8d8b0, pants: 0x4a3a2a, shoe: 0x2a2020 },
    'cookie-flint': { id: 'pir-cookie-flint', style: 'toque', hat: 0xf4efe2, coat: 0x8a6a4a, skin: 0xe0b090, hair: 0x6a4a2a, accent: 0xd84a3a, shoe: 0x4a3024 },
    'pip-scuttle': { id: 'pir-pip-scuttle', style: 'cap', hat: 0xd8483f, coat: 0xe8d8a0, skin: 0xf0c8a0, hair: 0xc8783a, accent: 0x3a6aa8, pants: 0x3a4a6a, shoe: 0x4a3024 },
    'old-tarbeard': { id: 'pir-old-tarbeard', style: 'hood', hat: 0x3a3040, coat: 0x4a3a4a, skin: 0xc8946a, hair: 0x1c1418, accent: 0xc8a040, shoe: 0x2a2020 },
    'gil-barnacle': { id: 'pir-gil-barnacle', style: 'beret', hat: 0x3a7a5a, coat: 0x6a4a8a, skin: 0x9a6a48, hair: 0x2a2030, accent: 0xf2cc5c, pants: 0x3a3050, shoe: 0x3a2a22 },
    'wick-shelley': { id: 'pir-wick-shelley', style: 'hood', hat: 0x8a8a7a, coat: 0x6a6a5a, skin: 0xe8c0a0, hair: 0xd8d8d0, accent: 0xf4ecd0, shoe: 0x3a2a22 }
  };
  var DIRS = ['down', 'up', 'left', 'right'];
  function maneify(b, colInt) {                       // stand-in lion: a ring of mane round the head and shoulders, and a tufted tail
    var W = b.w, H = b.h, src = b.p.slice(), x, y, dx, dy;
    for (y = 0; y < 18; y++) for (x = 0; x < W; x++) {
      if (src[y * W + x] !== null && src[y * W + x] !== undefined) continue;
      var near = false; for (dy = -2; dy <= 2 && !near; dy++) for (dx = -2; dx <= 2; dx++) { var xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < 16 && src[yy * W + xx] !== null && src[yy * W + xx] !== undefined) { near = true; break; } }
      if (near) b.p[y * W + x] = ((x + y) & 1) ? colInt : 0x8a4a1a;
    }
    for (y = 22; y < 30; y++) b.p[y * W + 22] = 0xd8a050; b.p[29 * W + 23] = 0x6a3a1a; b.p[30 * W + 23] = 0x6a3a1a; b.p[30 * W + 22] = 0x6a3a1a;
    return b;
  }
  function ownSheet(look) {
    if (!(GW.Sprites && typeof GW.Sprites._drawChar === 'function')) return null;
    var list = [], f, k;
    function draw(o) { var b = GW.Sprites._drawChar(look, o); if (look.mane) b = maneify(b, look.mane); return b; }
    try {
      DIRS.forEach(function (d) { for (f = 0; f < 3; f++) list.push({ n: 'idle-' + d + '-' + f, b: draw({ anim: 'idle', dir: d, f: f }) }); });
      DIRS.forEach(function (d) { for (f = 0; f < 6; f++) list.push({ n: 'walk-' + d + '-' + f, b: draw({ anim: 'walk', dir: d, f: f }) }); });
      for (f = 0; f < 2; f++) list.push({ n: 'sit-' + f, b: draw({ anim: 'sit', dir: 'down', f: f }) });
      for (f = 0; f < 4; f++) list.push({ n: 'wave-' + f, b: draw({ anim: 'wave', dir: 'down', f: f }) });
    } catch (e) { if (!list.length) return null; }
    var o = mk(FW * list.length, FH), img = o.g.createImageData(FW * list.length, FH), d = img.data;
    list.forEach(function (it, i) { var b = it.b; for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * FW * list.length + i * FW + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; } });
    o.g.putImageData(img, 0, 0);
    for (k = 0; k < list.length; k++) list[k].x = k * FW;
    return { c: o.c, frames: list };
  }
  function blockSheet(look) {                          // last resort: a plain little figure, so nothing ever crashes
    var o = mk(FW, FH), hx = '#' + ('000000' + (look.coat || 0x885533).toString(16)).slice(-6);
    R(o.g, 8, 14, 10, 20, OUT); R(o.g, 9, 15, 8, 18, hx); R(o.g, 9, 4, 8, 10, OUT); R(o.g, 10, 5, 6, 8, '#e8c0a0');
    return { c: o.c, frames: ['idle-down-0'].map(function (n) { return { n: n, x: 0 }; }) };
  }
  function crewKey(sc, id) {                           // the texture key for a person; 'gw-char-<id>' from GW.PirateCrew when it can
    var own = !LOOKS[id] || /^(gil-barnacle|wick-shelley)$/.test(id) ? null : 'gw-char-' + id;
    if (own) {
      safe(function () { if (GW.PirateCrew && typeof GW.PirateCrew.ensure === 'function') GW.PirateCrew.ensure(sc); });
      var t = sc.textures.exists(own) && sc.textures.get(own);
      if (t && (!t.has || t.has('idle-down-0'))) return own;
    }
    var key = 'gwi-pir-' + id;
    if (!sc.textures.exists(key)) {
      var sh = ownSheet(LOOKS[id] || LOOKS['gil-barnacle']) || blockSheet(LOOKS[id] || {});
      var tex = L.crisp(sc, key, sh.c);
      sh.frames.forEach(function (fr) { if (!tex.has(fr.n)) tex.add(fr.n, 0, fr.x, 0, FW, FH); });
    }
    return key;
  }
  function hasFrame(sc, key, n) { var t = sc.textures.get(key); return !!(t && (!t.has || t.has(n))); }

  /* A walker on a fixed route: stops [{ x, y, z, anim: 'idle'|'sit'|'wave', face, dwell: [a, b], act }], visited in order (loop) or
   * back and forth (pingpong). Stops with no dwell are waypoints. present(t) false fades the walker out where it stands; when it fades
   * back in it starts at the first stop. Every route is checked headless against the room's furniture and doors. */
  function crewInfo(o) {                             // names and roles come from GW.PirateCrew when it has this person
    var c = null; try { c = GW.PirateCrew && GW.PirateCrew.byId && GW.PirateCrew.byId(o.id); } catch (e) { c = null; }
    if (c) { if (c.name) o.name = c.name; if (c.role && !o.keepRole) o.role = c.role; }
    return o;
  }
  function makeActor(sc, o) {
    crewInfo(o);
    var key = crewKey(sc, o.id), s0 = o.stops[0], p = P(s0.x, s0.y, s0.z || 0);
    var a = { o: o, id: o.id, key: key, x: s0.x, y: s0.y, z: s0.z || 0, i: 0, dir: 1, dwell: 1200 + Math.random() * 2000, moving: false, anim: s0.anim || 'idle', face: s0.face || 'down', act: s0.act || o.act || '', alpha: 1, fi: 0, ft: 0, chat: 8000 + Math.random() * 12000, talk: 0 };
    a.img = sc.A(sc.add.image(p[0], p[1] + 2, key, 'idle-down-0').setOrigin(0.5, 1).setDepth(150));
    return a;
  }
  var ANIM = { idle: { seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], fps: 3 }, walk: { n: 6, fps: 10 }, sit: { seq: [0, 0, 0, 1, 1, 1], fps: 2 }, wave: { n: 4, fps: 7 } };
  function frameName(sc, a, time) {
    var an = ANIM[a.anim] || ANIM.idle, seq = an.seq, n = seq ? seq.length : an.n, k = Math.floor(time / (1000 / an.fps)) % n, f = seq ? seq[k] : k;
    var nm = (a.anim === 'idle' || a.anim === 'walk') ? a.anim + '-' + a.face + '-' + f : a.anim + '-' + f;
    if (hasFrame(sc, a.key, nm)) return nm;
    nm = 'idle-' + a.face + '-0'; return hasFrame(sc, a.key, nm) ? nm : 'idle-down-0';
  }
  function depthAt(boxes, x, y) {
    var d = 100 + (x + y) * 10;
    (boxes || []).forEach(function (b) { if (x > b.x1 || y > b.y1) d = Math.max(d, b.d + 0.6); else d = Math.min(d, b.d - 0.6); });
    return d;
  }
  // v21.1: walkers steer round the room's furniture, and come in / go out by a door instead of fading where they stand.
  //   o.door = { at: [x, y], from: anchorStopIndex, via: [[x, y], ...] }   the way from the anchor stop to the door
  function obIn(o, x, y, pad) { return o.kind === 'rect' ? (x > o.x0 - pad && x < o.x1 + pad && y > o.y0 - pad && y < o.y1 + pad) : Math.hypot(x - o.x, y - o.y) < o.r + pad; }
  function segHits(o, ax, ay, bx, by, pad) { var n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.08)); for (var i = 1; i < n; i++) { var u = i / n; if (obIn(o, ax + (bx - ax) * u, ay + (by - ay) * u, pad)) return true; } return false; }
  function steerPoint(sc, a, tx, ty) {
    var ob = OBST[sc.def && sc.def.key] || [], G = L.G();
    for (var i = 0; i < ob.length; i++) {
      var o = ob[i];
      if (obIn(o, tx, ty, 0.3) || obIn(o, a.x, a.y, 0.05) || !segHits(o, a.x, a.y, tx, ty, 0.18)) continue;
      // candidate corners round the obstacle (a circle gets eight), pushed out a little; take the shortest way round that is clear
      var cs = [], k;
      if (o.kind === 'rect') [[o.x0, o.y0, -1, -1], [o.x1, o.y0, 1, -1], [o.x1, o.y1, 1, 1], [o.x0, o.y1, -1, 1]].forEach(function (q) { cs.push({ x: q[0] + q[2] * 0.42, y: q[1] + q[3] * 0.42 }); });
      else for (k = 0; k < 8; k++) cs.push({ x: o.x + Math.cos(k * Math.PI / 4) * (o.r + 0.45), y: o.y + Math.sin(k * Math.PI / 4) * (o.r + 0.45) });
      var best = null, bd = 1e9;
      cs.forEach(function (c) {
        if (c.x < 0.25 || c.y < 0.25 || c.x > G.NX - 0.25 || c.y > G.NY - 0.25) return;
        if (Math.hypot(c.x - a.x, c.y - a.y) < 0.05) return;
        if (segHits(o, a.x, a.y, c.x, c.y, 0.12)) return;
        if (ob.some(function (o2) { return o2 !== o && obIn(o2, c.x, c.y, 0.15); })) return;
        var d = Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(tx - c.x, ty - c.y);
        if (d < bd) { bd = d; best = c; }
      });
      if (best) return best;
    }
    return null;
  }
  function faceTo(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
  // one step towards (tx, ty, tz), round any furniture in the way; true on arrival
  function stepTo(sc, a, tx, ty, tz, dt) {
    var dv = a.o.float ? null : steerPoint(sc, a, tx, ty), gx = dv ? dv.x : tx, gy = dv ? dv.y : ty;
    var dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy), step = (a.o.speed || 1.15) * dt / 1000;
    if (!dv && d <= step) { a.x = tx; a.y = ty; a.z = tz || 0; return true; }
    if (d > 1e-6) { var k = Math.min(1, step / d); a.x += dx * k; a.y += dy * k; a.z = (a.z || 0) + ((tz || 0) - (a.z || 0)) * k; a.face = faceTo(dx, dy); }
    a.anim = 'walk'; a.moving = true; return false;
  }
  function doorTick(sc, a, here, dt, stops, time) {      // true = the door walk handled this frame
    var D = a.o.door; if (!D) return false;
    var an = stops[D.from || 0], dk = D.at[0] + ',' + D.at[1];
    if (a.dw == null) { a.dw = here ? 'in' : 'gone'; a.alpha = here ? 1 : 0; }
    if (here && a.dw === 'gone') {                       // one at a time through a door (no two people stepping in stacked)
      sc.dwT = sc.dwT || {};
      if (sc.dwT[dk] != null && time - sc.dwT[dk] < 1300 && time >= sc.dwT[dk]) { a.alpha = 0; return true; }
      sc.dwT[dk] = time;
    }
    if (here && (a.dw === 'gone' || a.dw === 'out')) {
      if (a.dw === 'gone') { a.x = D.at[0]; a.y = D.at[1]; a.z = 0; a.alpha = 0; }
      a.dpath = D.via.slice().reverse().map(function (q) { return { x: q[0], y: q[1] }; }).concat([{ x: an.x, y: an.y, z: an.z || 0 }]); a.dw = 'enter';
    }
    if (!here && (a.dw === 'in' || a.dw === 'enter')) a.dw = 'anchor';
    if (here && a.dw === 'anchor') a.dw = 'in';
    if (a.dw === 'anchor') {
      if (stepTo(sc, a, an.x, an.y, an.z || 0, dt)) { a.dpath = D.via.map(function (q) { return { x: q[0], y: q[1] }; }).concat([{ x: D.at[0], y: D.at[1] }]); a.dw = 'out'; }
      return true;
    }
    if (a.dw === 'enter' || a.dw === 'out') {
      if (a.dw === 'enter') a.alpha = Math.min(1, a.alpha + dt / 500);
      if (a.dpath.length) { var n = a.dpath[0]; if (stepTo(sc, a, n.x, n.y, n.z || 0, dt)) a.dpath.shift(); return true; }
      if (a.dw === 'enter') { a.dw = 'in'; a.i = D.from || 0; a.dir = 1; a.moving = false; a.anim = an.anim || 'idle'; a.face = an.face || 'down'; a.dwell = an.dwell ? an.dwell[0] + Math.random() * (an.dwell[1] - an.dwell[0]) : 600; if (an.act) a.act = an.act; return true; }
      a.anim = 'idle'; a.moving = false; a.alpha = Math.max(0, a.alpha - dt / 450); if (a.alpha === 0) a.dw = 'gone'; return true;
    }
    if (a.dw === 'gone') { a.alpha = 0; return true; }
    return false;
  }
  function tickActor(sc, a, dt, t, time, boxes) {
    var o = a.o, here = o.present ? o.present(t) : true;
    var dw = doorTick(sc, a, here, dt, o.stops, time);
    if (dw) a.talk = Math.max(0, a.talk - dt);
    else {
    if (!here) { a.alpha = Math.max(0, a.alpha - dt / 600); if (a.alpha === 0) { a.x = o.stops[0].x; a.y = o.stops[0].y; a.z = o.stops[0].z || 0; a.i = 0; a.dir = 1; a.moving = false; a.anim = o.stops[0].anim || 'idle'; a.face = o.stops[0].face || 'down'; a.dwell = 1500; } }
    else a.alpha = Math.min(1, a.alpha + dt / 600);
    a.talk = Math.max(0, a.talk - dt);
    if (here && a.alpha > 0.3 && a.talk <= 0 && o.stops.length > 1) {
      var tg = o.stops[a.i];
      if (a.moving) {
        if (stepTo(sc, a, tg.x, tg.y, tg.z || 0, dt)) {
          if (tg.dwell) { a.moving = false; a.anim = tg.anim || 'idle'; a.face = tg.face || 'down'; a.dwell = tg.dwell[0] + Math.random() * (tg.dwell[1] - tg.dwell[0]); if (tg.act) a.act = tg.act; }
          else nextStop(a);
        }
      } else { a.dwell -= dt; if (a.dwell <= 0) { nextStop(a); a.moving = true; } }
    } else if (a.moving && a.talk > 0) { a.anim = 'idle'; }
    }
    var p = P(a.x, a.y, a.z);
    a.img.setPosition(Math.round(p[0]), Math.round(p[1] + 2)).setAlpha(a.alpha).setDepth(depthAt(boxes, a.x, a.y));
    a.img.setFrame(frameName(sc, a, time + (a.o.phase || 0)));
    if (here && a.alpha > 0.9 && o.chatter) { a.chat -= dt; if (a.chat <= 0) { a.chat = 16000 + Math.random() * 16000; if (Math.random() < 0.6) sc.say(pick(o.chatter), p[0], p[1] - 36, 'velda'); } }
  }
  function nextStop(a) {
    var n = a.o.stops.length;
    if (a.o.pingpong) { if (a.i === n - 1) a.dir = -1; else if (a.i === 0) a.dir = 1; a.i += a.dir; }
    else a.i = (a.i + 1) % n;
  }
  function actorHit(sc, actors) {                     // click a walker: a line, and their card for the villager list
    sc.dyn.push(function (ax, ay) {
      for (var i = actors.length - 1; i >= 0; i--) {
        var a = actors[i]; if (a.alpha < 0.6) continue;
        var im = a.img; if (Math.abs(ax - im.x) < 9 && ay > im.y - 34 && ay < im.y + 1) {
          return { kind: 'static', s: { x: im.x - 9, y: im.y - 34, w: 18, h: 34, kind: 'velda', texts: a.o.lines, info: function () { return { name: a.o.name, role: a.o.role, activity: a.act }; }, fn: function () { a.talk = 2600; } } };
        }
      }
      return null;
    });
  }
  function peopleList(actors, t) { return actors.map(function (a) { var h = a.o.present ? a.o.present(t) : true; return { id: a.id, name: a.o.name, role: a.o.role, here: h, activity: a.act }; }); }
  function staticPeople(list) { return function (t, sc) { var acts = sc && sc.pir && sc.pir.actors; if (acts) return peopleList(acts, t); return list.map(function (o) { return { id: o.id, name: o.name, role: o.role, here: o.present ? o.present(t) : true, activity: o.act || '' }; }); }; }

  // ------------------------------------------------------------------ shared obstacle bookkeeping (for the headless lane checks)
  var OBST = {};      // room -> [{ kind: 'rect', x0, y0, x1, y1 } | { kind: 'circle', x, y, r }]
  var DOORS = {};     // room -> [[ix, iy]]

  // =================================================================== 1. DECK OF THE PURRING TEMPEST
  var GEOM_DECK = { nx: 11, ny: 7, wh: 128 }, RAIL = 24;
  var MAST = { x: 5.6, y: 3.0 }, HELM = { x0: 8.9, y0: 3.3, x1: 10.5, y1: 4.8 }, HATCH = { x: 2.7, y: 5.3 };
  var CANNONS = [2.0, 4.1, 7.6], PLANK = { u0: 84, w: 24 };
  OBST['pirate-deck'] = [{ kind: 'circle', x: MAST.x, y: MAST.y, r: 0.55 }, { kind: 'rect', x0: HELM.x0, y0: HELM.y0, x1: HELM.x1, y1: HELM.y1 }, { kind: 'rect', x0: 2.0, y0: 4.7, x1: 3.4, y1: 5.9 }, { kind: 'rect', x0: 0, y0: 0, x1: 1.6, y1: 1.6 }, { kind: 'rect', x0: 1.4, y0: 0, x1: 8.3, y1: 1.15 }, { kind: 'circle', x: 10.1, y: 6.2, r: 0.5 }];
  DOORS['pirate-deck'] = [[0.1, (PLANK.u0 + PLANK.w / 2) / 16], [HATCH.x, HATCH.y]];
  var DECK = null, MASTPC = null, NESTPC = null;
  function deckFloor(ix, iy, x, y) {
    var row = Math.floor(iy / 0.34), fv = iy / 0.34 - row, off = (row * 1.7) % 3, seg = Math.floor((ix + off) / 3), fu = (ix + off) / 3 - seg;
    var c = ['#c89a64', '#b88a58', '#d0a46c', '#bc8e5c'][(row * 3 + seg * 5) & 3];
    if (fv < 0.12) c = '#6a4428'; else if (fv < 0.22) c = mix(c, '#e8c08a', 0.3);
    if (fu < 0.015) c = '#6a4428';
    if (((x * 11 + y * 5) % 17) === 0) c = mix(c, '#7a5030', 0.3);
    if (fu > 0.48 && fu < 0.5 && fv > 0.4 && fv < 0.6) c = '#3a2a2a';
    return c;
  }
  function paintDeck() {
    L.setGeom(GEOM_DECK);
    if (DECK && !DECK._freed) return DECK;
    var G = L.G(), WH = G.WH, i;
    function wallPaint(F, D, len, lit, r2) {
      F(0, RAIL, len, WH - RAIL, '#7fb8e8');                                   // the sky band (the overlays paint the real sky in it)
      F(0, 0, len, RAIL, D('#7a4a2a'));
      for (var v = 2; v < RAIL - 2; v += 5) F(0, v, len, 1, D('#5a3420'));
      for (var u = 0; u < len; u += 9 + (r2() * 6 | 0)) F(u, 0, 1, RAIL - 3, D('#4a2a18'));
      F(0, RAIL - 4, len, 4, D('#a9744a')); F(0, RAIL - 1, len, 1, D('#d49a62')); F(0, RAIL - 4, len, 1, D('#5e3a26'));
      for (u = 6; u < len; u += 22) { F(u, RAIL - 4, 2, 4, D(IRON[1])); }
      if (lit) {
        CANNONS.forEach(function (cx) { var cu = Math.round(cx * 16); F(cu - 7, 5, 14, 12, D('#1c1018')); F(cu - 8, 17, 16, 2, D('#5e3a26')); F(cu - 8, 4, 16, 1, D('#5e3a26')); });
      } else {
        var p0 = PLANK.u0; F(p0, 0, PLANK.w, RAIL, D('#2a1a20'));
        for (i = 0; i < 6; i++) F(p0 + 1, 2 + i * 4, PLANK.w - 2, 3, D(i % 2 ? '#a9744a' : '#8a5a3a'));
        F(p0 - 2, 0, 2, RAIL + 8, D('#5e3a26')); F(p0 + PLANK.w, 0, 2, RAIL + 8, D('#5e3a26')); F(p0 - 3, RAIL + 8, 4, 2, D(GOLDD)); F(p0 + PLANK.w - 1, RAIL + 8, 4, 2, D(GOLDD));
      }
      return null;
    }
    var K = L.roomKit({ seed: 517, noWindow: true, door: { none: true, u0: 400 }, floorFn: deckFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art;
    function plaqueAt(wall, u, v, lines, ink, bg) { var cv = plaqueCanvas(lines, ink, bg), p = wpf(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('L', PLANK.u0 + PLANK.w / 2, RAIL + 16, ['ASHORE'], GOLDH);
    // ---- crates, barrels and a coil of rope in the back corner
    shadowOn(g, 0.8, 0.8, 22, 9);
    isoBoxOn(g, 0.15, 0.15, 1.0, 1.0, 0, 14, '#c89a62', '#a9744a', '#7a5030'); isoBoxOn(g, 0.25, 0.25, 0.85, 0.85, 14, 24, '#d8aa70', '#b98450', '#86583a');
    var lb = P(0.55, 1.0, 8); R(g, lb[0] - 3, lb[1] - 1, 7, 3, '#f3e4c2'); R(g, lb[0] - 2, lb[1], 5, 1, '#a8433f');
    barrelOn(g, 1.35, 0.55, 18, 7); barrelOn(g, 0.55, 1.4, 16, 7, '#a8784a');
    // ---- the three cannons along the starboard rail (one of them is a teapot)
    CANNONS.forEach(function (cx, n) {
      shadowOn(g, cx, 0.75, 14, 5);
      var b0 = P(cx - 0.35, 0.95, 0); isoBoxOn(g, cx - 0.4, 0.55, cx + 0.4, 1.1, 0, 6, '#6a4428', '#5a3420', '#4a2a18');
      [[cx - 0.3, 1.1], [cx + 0.3, 1.1]].forEach(function (wv) { var wp = P(wv[0], wv[1], 3); ell(g, wp[0], wp[1], 3, 3, OUT); ell(g, wp[0], wp[1], 2, 2, '#4a2a18'); });
      var m0 = P(cx, 0.95, 9), m1 = P(cx, 0.2, 13);
      for (var k = -3; k <= 3; k++) line(g, m0[0], m0[1] + k, m1[0], m1[1] + k * 0.8, Math.abs(k) === 3 ? OUT : Math.abs(k) < 1 ? '#6a7088' : IRON[2]);
      ell(g, m0[0], m0[1], 4, 4, OUT); ell(g, m0[0], m0[1], 3, 3, IRON[1]);
      if (n === 2) {                                         // the tea cannon
        var tp = P(cx + 0.05, 0.9, 10); ell(g, tp[0] + 9, tp[1] - 2, 4, 2, '#5a3a2a'); ell(g, tp[0] + 9, tp[1] - 3, 3, 1, '#8a5a3a');
        R(g, tp[0] + 4, tp[1] - 8, 6, 5, OUT); R(g, tp[0] + 5, tp[1] - 7, 4, 3, '#f4ecd8'); R(g, tp[0] + 9, tp[1] - 6, 2, 1, OUT); R(g, tp[0] + 5, tp[1] - 7, 4, 1, '#a8433f');
        for (k = 0; k < 6; k++) R(g, tp[0] + 6 + (k % 3) * 2, tp[1] - 1 - (k > 2 ? 1 : 0), 1, 1, '#4a6a2a');
        art.eggs['pir-deck-tea-cannon'] = { sx: tp[0] + 2, sy: tp[1] - 14 };
        var tr = boxRect(cx - 0.45, 0.4, cx + 0.5, 1.15, 0, 16, 2);
        art.statics.push({ id: 'tea-cannon', egg: 'pir-deck-tea-cannon', x: tr.x, y: tr.y, w: tr.w, h: tr.h,
          texts: ['The third cannon is loaded with tea leaves. A label on the touch-hole: "FIRE ONLY AT FOUR O\'CLOCK." There is a cup balanced on the barrel, waiting.'] });
      }
    });
    // ---- the cabin hatch (raised coaming, an open grating, a ladder top)
    shadowOn(g, HATCH.x, HATCH.y, 20, 8, 0.3);
    isoBoxOn(g, 2.05, 4.75, 3.35, 5.85, 0, 5, '#3a2418', '#8a5a3a', '#6a4428');
    poly(g, [P(2.2, 4.9, 5), P(3.2, 4.9, 5), P(3.2, 5.7, 5), P(2.2, 5.7, 5)], '#1c1018');
    for (i = 0; i < 3; i++) { var la = P(2.45 + i * 0.25, 4.95, 5), lb2 = P(2.45 + i * 0.25, 5.65, 5); line(g, la[0], la[1], lb2[0], lb2[1], '#6a4428'); }
    var hp = P(2.25, 4.95, 5); R(g, hp[0] - 1, hp[1] - 10, 2, 10, WOODH); var hp2 = P(3.1, 4.95, 5); R(g, hp2[0] - 1, hp2[1] - 10, 2, 10, WOODH); line(g, hp[0], hp[1] - 9, hp2[0], hp2[1] - 9, WOODH);
    var hr = boxRect(2.0, 4.7, 3.4, 5.9, 0, 14, 2);
    art.statics.unshift({ id: 'cabin-hatch', x: hr.x, y: hr.y, w: hr.w, h: hr.h, stop: true, fn: function (sc) { var p = P(HATCH.x, HATCH.y, 18); sc.say('Down the ladder to the Captain\'s cabin. It smells of tea, wool and a large cat.', p[0], p[1], 'parch'); L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'pirate-deck') GW.Interior.go('pirate-cabin'); } catch (e) { /* stays */ } }, 650); } });
    // ---- the helm on its step
    shadowOn(g, 9.7, 4.05, 26, 10, 0.26);
    isoBoxOn(g, HELM.x0, HELM.y0, HELM.x1, HELM.y1, 0, 6, '#b88a58', '#8a5a3a', '#6a4428');
    var WHP = mk(G.RW, G.RH), wq = WHP.g, hb = P(9.4, 4.25, 6);
    R(wq, hb[0] - 2, hb[1] - 18, 4, 18, WOODD); R(wq, hb[0] - 1, hb[1] - 18, 1, 18, WOODH);
    var wc = [hb[0] + 1, hb[1] - 24];
    for (i = 0; i < 8; i++) { var an = i * Math.PI / 4 + 0.2; line(wq, wc[0], wc[1], wc[0] + Math.cos(an) * 13, wc[1] + Math.sin(an) * 13, '#6a4026'); line(wq, wc[0] + 1, wc[1], wc[0] + 1 + Math.cos(an) * 12, wc[1] + Math.sin(an) * 12, '#a9744a'); R(wq, Math.round(wc[0] + Math.cos(an) * 13) - 1, Math.round(wc[1] + Math.sin(an) * 13) - 1, 3, 3, GOLD); }
    for (i = 0; i < 64; i++) { var ra = i / 64 * Math.PI * 2; R(wq, Math.round(wc[0] + Math.cos(ra) * 9) - 1, Math.round(wc[1] + Math.sin(ra) * 9) - 1, 3, 3, OUT); }
    for (i = 0; i < 64; i++) { var rb = i / 64 * Math.PI * 2; R(wq, Math.round(wc[0] + Math.cos(rb) * 9), Math.round(wc[1] + Math.sin(rb) * 9), 1, 1, '#b88250'); }
    ell(wq, wc[0], wc[1], 3, 3, OUT); ell(wq, wc[0], wc[1], 2, 2, GOLD);
    art.wheelPiece = WHP.c;
    var helmR = boxRect(HELM.x0, HELM.y0, HELM.x1, HELM.y1, 0, 40, 0);
    art.statics.push({ id: 'helm', x: helmR.x, y: helmR.y, w: helmR.w, h: helmR.h, texts: ['The helm. A small brass plate on the hub: "CAPTAIN ONLY. (Also anyone, if he is napping. Gently.)"', 'Someone has knitted a cosy for the wheel. It has eight little sleeves, one for each spoke.'] });
    // ---- a coil of rope and a deck lantern
    var rc = P(10.1, 6.2, 0); for (i = 0; i < 4; i++) { ell(g, rc[0], rc[1] - i * 2, 11 - i, 5 - i * 0.5, OUT); ell(g, rc[0], rc[1] - i * 2 - 1, 10 - i, 4 - i * 0.5, i % 2 ? '#c8a870' : '#a8884a'); } ell(g, rc[0], rc[1] - 8, 4, 2, '#5a4a2a');
    art.statics.push({ id: 'rope', x: rc[0] - 12, y: rc[1] - 14, w: 24, h: 16, texts: ['A coil of rope, coiled with real pride. A tag: "Bosun Marla\'s. Do NOT uncoil to see how long it is. It is long."'] });
    // ---- the deck lantern hangs from the mast (painted on the mast piece) and casts on the deck
    var ml = P(MAST.x, MAST.y, 46); halo(gg, ml[0] + 8, ml[1] + 10, 40, '#ffb860', 0.5);
    art.mastLamp = [ml[0] + 8, ml[1] + 2];
    L.finishKit(K);
    // ---- the mast, as a separate depth piece (people behind it are covered): pole, yard, a furled red sail, the crow's nest, the flag
    var mp = mk(G.RW, G.RH), q = mp.g, base = P(MAST.x, MAST.y, 0), top = P(MAST.x, MAST.y, WH + 70);
    shadowOn(g, MAST.x, MAST.y, 9, 4, 0.3);
    R(q, base[0] - 4, top[1], 8, base[1] - top[1], OUT); R(q, base[0] - 3, top[1], 6, base[1] - top[1], '#8a5a3a'); R(q, base[0] - 3, top[1], 2, base[1] - top[1], '#b98450'); R(q, base[0] + 2, top[1], 1, base[1] - top[1], '#5e3a26');
    for (i = 0; i < 4; i++) R(q, base[0] - 4, base[1] - 30 - i * 40, 8, 2, IRON[1]);
    var yd = P(MAST.x, MAST.y, WH + 4); R(q, yd[0] - 56, yd[1] - 2, 112, 4, OUT); R(q, yd[0] - 55, yd[1] - 1, 110, 2, '#8a5a3a');
    for (i = 0; i < 9; i++) { var sx = yd[0] - 52 + i * 13; ell(q, sx + 6, yd[1] + 4, 7, 4, OUT); ell(q, sx + 6, yd[1] + 3, 6, 3, i % 2 ? '#c83a3a' : '#b02a2a'); R(q, sx + 4, yd[1] + 1, 4, 1, '#e86a5a'); }
    var pw = [yd[0], yd[1] + 6]; R(q, pw[0] - 3, pw[1] - 2, 7, 5, GOLD); [[-4, -4], [-1, -5], [2, -5], [5, -4]].forEach(function (t) { R(q, pw[0] + t[0], pw[1] + t[1], 2, 2, GOLD); });
    var ny = P(MAST.x, MAST.y, WH + 36);
    ell(q, ny[0], ny[1] + 2, 13, 5, OUT); ell(q, ny[0], ny[1] + 1, 12, 4, '#6a4428');
    var lamp = art.mastLamp; R(q, lamp[0] - 9, lamp[1] - 1, 10, 1, IRON[2]); lanternOn(q, null, lamp[0], lamp[1], true);
    var fp = P(MAST.x, MAST.y, WH + 70); R(q, fp[0] + 3, fp[1], 24, 15, OUT); R(q, fp[0] + 4, fp[1] + 1, 22, 13, '#2a2a3a');
    for (i = 0; i < 22; i += 2) R(q, fp[0] + 4 + i, fp[1] + 1, 1, 13, '#343448');
    ell(q, fp[0] + 15, fp[1] + 8, 5, 4, '#f4ecd8'); R(q, fp[0] + 11, fp[1] + 3, 2, 3, '#f4ecd8'); R(q, fp[0] + 17, fp[1] + 3, 2, 3, '#f4ecd8'); R(q, fp[0] + 13, fp[1] + 7, 1, 1, '#2a2a3a'); R(q, fp[0] + 16, fp[1] + 7, 1, 1, '#2a2a3a'); R(q, fp[0] + 14, fp[1] + 10, 2, 1, '#e86a8a');
    [[-5, 9], [-5, 11], [22, 9], [22, 11]].forEach(function (w) { R(q, fp[0] + 15 + (w[0] < 0 ? -6 : 1), fp[1] + w[1] - 1, 5, 1, '#f4ecd8'); });
    MASTPC = mp.c;
    art.flagRect = { x: fp[0] + 2, y: fp[1] - 1, w: 27, h: 17 };
    art.eggs['pir-deck-knitted-flag'] = { sx: fp[0] + 30, sy: fp[1] + 2 };
    art.statics.unshift({ id: 'knitted-flag', egg: 'pir-deck-knitted-flag', x: art.flagRect.x, y: art.flagRect.y, w: art.flagRect.w, h: art.flagRect.h,
      texts: ['The flag at the masthead is not a skull. It is a smiling cat, knitted in two colours of wool, with a very small pink nose. Other ships have stopped laughing at it. Mostly.'] });
    var mr = { x: base[0] - 6, y: top[1] + 20, w: 12, h: base[1] - top[1] - 20 };
    art.statics.push({ id: 'mast', x: mr.x, y: mr.y, w: mr.w, h: mr.h, texts: ['The mainmast. Notches carved low down: "PIP, AGE 9", "PIP, AGE 10", "PIP, AGE 11 (ON A BOX)".'] });
    // the crow's nest front lip (a piece above Pip's legs)
    var np = mk(G.RW, G.RH); ell(np.g, ny[0], ny[1] + 6, 14, 5, OUT); ell(np.g, ny[0], ny[1] + 5, 13, 4, '#8a5a3a'); R(np.g, ny[0] - 13, ny[1] + 2, 26, 4, '#8a5a3a'); R(np.g, ny[0] - 14, ny[1] - 2, 28, 3, OUT); R(np.g, ny[0] - 13, ny[1] - 1, 26, 2, '#a9744a');
    np.g.globalCompositeOperation = 'destination-out'; ell(np.g, ny[0], ny[1] - 3, 12, 3, '#000'); np.g.globalCompositeOperation = 'source-over';
    NESTPC = np.c; art.nestAt = ny;
    DECK = art; return art;
  }
  function deckSkyFix(g, kind, G) {                  // paint the caps and wall ends in the sky colour above the rail (open deck, no ceiling box)
    var top = SKY[kind][0], T = 0.28;
    poly(g, [P(0, 0, G.WH), P(G.NX, 0, G.WH), P(G.NX, -T, G.WH), P(-T, -T, G.WH), P(-T, G.NY, G.WH), P(0, G.NY, G.WH)], top);
    for (var z = RAIL; z <= G.WH; z++) { var c = mix(SKY[kind][1], top, Math.pow((z - RAIL) / (G.WH - RAIL), 0.8)); poly(g, [P(G.NX, 0, z), P(G.NX, -T, z), P(G.NX, -T, z + 1), P(G.NX, 0, z + 1)], c); poly(g, [P(0, G.NY, z), P(-T, G.NY, z), P(-T, G.NY, z + 1), P(0, G.NY, z + 1)], c); }
  }
  var DECK_WINS = function () { var G = { NX: GEOM_DECK.nx, NY: GEOM_DECK.ny, WH: GEOM_DECK.wh };
    return [{ wall: 'R', u0: 0, w: G.NX * 16, v0: RAIL, h: G.WH - RAIL, shape: 'full', pano: { hz: 0.62, wrecks: [0.18, 0.46, 0.83], liar: 0.64, moonX: 0.3 } },
            { wall: 'L', u0: 0, w: G.NY * 16, v0: RAIL, h: G.WH - RAIL, shape: 'full', pano: { hz: 0.62, shore: true, moonX: 0.8, sunX: 0.7 } }]; };
  var ROARICK = { id: 'roarick', name: 'Captain Roarick Goldmane', role: 'Captain of the Purring Tempest' };
  var ROARICK_LINES = ['Roarick throws out an arm: "BEHOLD THE SEA! Vast! Untamed! ...Is that a cloud shaped like a teapot? Hold that thought."', '"I have walked between planes," the Captain booms. "Mostly gangplanes. Mind the third one, it wobbles."', '"FEAR ME!" roars Roarick. Then, quieter: "Also, have you eaten? There are biscuits in the galley."', 'The Captain\'s mane catches the wind magnificently. He holds the pose until he is sure you saw it.'];
  var MARLA = { id: 'bosun-marla', name: 'Bosun Marla', role: 'Bosun of the Purring Tempest' };
  var MARLA_LINES = ['Marla taps her tide table. "High water at six. Low spirits at seven. Tea at four, by order of the Captain."', '"One eye, yes," says Marla. "The other one is on the tide tables. Permanently."', '"Coil it clockwise," Marla mutters at a rope. The rope, wisely, complies.'];
  var PIP = { id: 'pip-scuttle', name: 'Pip Scuttle', role: 'Lookout (in theory)' };
  var PIP_LINES = ['Pip, from the crow\'s nest: "LAND HO! ...No, sorry, that\'s the island we\'re moored to. Still counts!"', '"I can see everything from up here!" shouts Pip. "Except where I left my hat."', 'Pip waves with both arms. The crow\'s nest wobbles. Pip stops waving.'];
  GW.Interior.addRoom(roomDef({
    key: 'pirate-deck', geom: GEOM_DECK, title: 'Deck of the Purring Tempest', sub: 'Captain Roarick Goldmane\'s ship', subClosed: 'Quiet on deck · lantern lit',
    paint: paintDeck, overlays: winOverlays(GEOM_DECK, DECK_WINS(), 31, deckSkyFix),
    closed: function (sc, t) { return nightish(t); },
    extraPeople: staticPeople([{ id: 'roarick', name: ROARICK.name, role: ROARICK.role, present: function (t) { return t >= 0.22 && t < 0.4; }, act: 'Declaiming at the horizon' }, { id: 'bosun-marla', name: MARLA.name, role: MARLA.role, present: function (t) { return t >= 0.22 && t < 0.4; }, act: 'Inspecting the cannons' }, { id: 'pip-scuttle', name: PIP.name, role: PIP.role, present: function (t) { return t >= 0.22 && t < 0.4; }, act: 'On lookout' }]),
    build: function (sc, art) {
      ambience(sc, 'pirate-ship');
      var A = sc.A, T0 = 'gwi-pdeck-', cr = L.crisp, st = sc.pir = { t: 0, actors: [] };
      cr(sc, T0 + 'mast', MASTPC); cr(sc, T0 + 'nest', NESTPC);
      var md = 100 + (MAST.x + MAST.y) * 10;
      A(sc.add.image(0, 0, T0 + 'mast').setOrigin(0, 0).setDepth(md));
      cr(sc, T0 + 'wheel', art.wheelPiece); var wd = 100 + (9.4 + 4.25) * 10; A(sc.add.image(0, 0, T0 + 'wheel').setOrigin(0, 0).setDepth(wd));
      st.boxes = [{ x0: MAST.x - 0.3, y0: MAST.y - 0.3, x1: MAST.x + 0.3, y1: MAST.y + 0.3, d: md }, { x0: 9.3, y0: 4.15, x1: 9.5, y1: 4.35, d: wd }];
      st.actors.push(makeActor(sc, { id: 'roarick', name: ROARICK.name, role: ROARICK.role, lines: ROARICK_LINES, present: function (t) { return t >= 0.22 && t < 0.4; },
        free: true, door: { at: [3.6, 5.3], from: 1, via: [[4.4, 5.6]] }, stops: [{ x: 9.75, y: 3.6, z: 6, anim: 'wave', face: 'down', dwell: [6000, 10000], act: 'At the helm, declaiming at the horizon' }, { x: 8.6, y: 5.6, z: 0, anim: 'idle', face: 'right', dwell: [4000, 7000], act: 'Gazing out to sea, nobly' }],
        chatter: ['"Sea! You are VAST!"', '"Steady as she goes!"', '"Who wants a biscuit?"'] }));
      st.actors.push(makeActor(sc, { id: 'bosun-marla', name: MARLA.name, role: MARLA.role, lines: MARLA_LINES, present: function (t) { return t >= 0.22 && t < 0.4; }, door: { at: [3.6, 5.3], from: 2, via: [[4.4, 5.6]] },
        stops: [{ x: 3.1, y: 1.8, face: 'up', dwell: [4000, 7000], act: 'Inspecting the cannons' }, { x: 4.4, y: 3.9 }, { x: 7.2, y: 5.6, face: 'right', dwell: [3500, 6000], act: 'Checking the rigging' }, { x: 8.2, y: 2.2, face: 'up', dwell: [3500, 6000], act: 'Polishing a cannon' }, { x: 6.4, y: 1.8 }],
        chatter: ['"Tide\'s turning."', '"Clockwise, I said."', '"Who left a teacup in the cannon?"'] }));
      // Pip in the crow's nest (by day): drawn between the mast piece and the nest lip
      var ny = art.nestAt, pipKey = crewKey(sc, 'pip-scuttle');
      st.pip = A(sc.add.image(ny[0] + 2, ny[1] + 3, pipKey, 'idle-down-0').setOrigin(0.5, 1).setDepth(md + 0.2));
      A(sc.add.image(0, 0, T0 + 'nest').setOrigin(0, 0).setDepth(md + 0.3));
      st.pipKey = pipKey;
      actorHit(sc, st.actors);
      sc.dyn.push(function (ax, ay) {
        var im = st.pip; if (!im.visible || im.alpha < 0.5) return null;
        if (Math.abs(ax - im.x) < 9 && ay > im.y - 30 && ay < im.y + 6) return { kind: 'static', s: { x: im.x - 9, y: im.y - 30, w: 18, h: 34, kind: 'velda', texts: PIP_LINES, info: function () { return { name: PIP.name, role: PIP.role, activity: 'On lookout in the crow\'s nest' }; } } };
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.pir; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt; st.actors.forEach(function (a) { tickActor(sc, a, dt, t, time, st.boxes); });
      var up = t >= 0.22 && t < 0.4; st.pip.setVisible(up).setAlpha(up ? 1 : 0);
      var pf = Math.floor(time / 1800) % 9 === 0 ? 'wave-' + (Math.floor(time / 140) % 4) : 'idle-down-' + (Math.floor(time / 330) % 2);
      st.pip.setFrame(hasFrame(sc, st.pipKey, pf) ? pf : 'idle-down-0');
    }
  }));

  // =================================================================== 2. THE CAPTAIN'S CABIN
  var GEOM_CAB = { nx: 9, ny: 7, wh: 112 };
  var STERN = [{ wall: 'R', u0: 50, w: 22, v0: 40, h: 40, shape: 'rect' }, { wall: 'R', u0: 78, w: 22, v0: 40, h: 40, shape: 'rect' }, { wall: 'R', u0: 106, w: 22, v0: 40, h: 40, shape: 'rect' }];
  STERN.forEach(function (w, k) { w.pano = { hz: 0.55, wrecks: k === 1 ? [0.5] : [], liar: k === 2 ? 0.4 : 0, moonX: 0.3 + k * 0.2 }; w.frame = function (g, WH) { leadedPanes(g, w, WH, '#3a2418'); }; });
  var LADDER = { u0: 14, w: 22 }, MIRROR = { u0: 58, w: 18 };
  var CUSH = { x: 1.35, y: 5.55 };                // v22: the giant cat cushion (front-left corner)
  var CHAIR = { x: 6.6, y: 3.4 }, PERCH = { x: 1.4, y: 2.4 }, DESK = { x0: 3.0, y0: 0.35, x1: 5.2, y1: 1.3 };
  var CABIN = null;
  function cabinFloor(ix, iy, x, y) {
    var dx = (ix - 5.2) / 2.2, dy = (iy - 4.1) / 1.6, rr = Math.sqrt(dx * dx + dy * dy);
    if (rr < 1) { if (rr > 0.9) return '#4a1a1a'; if (rr > 0.82) return GOLD; if (rr > 0.55) return ((x + y) & 3) ? '#8a2a2a' : '#7a2222'; if (rr > 0.48) return GOLDD; return ((x * 3 + y) % 7) ? '#3a2a5a' : '#4a3a6a'; }
    var row = Math.floor(iy / 0.3), fv = iy / 0.3 - row, off = (row * 1.37) % 2.2, seg = Math.floor((ix + off) / 2.2), fu = (ix + off) / 2.2 - seg;
    var c = ['#7a4a2a', '#6a4026', '#845030', '#704428'][(row * 7 + seg * 13) & 3];
    if (fv < 0.15) c = '#3a2218'; if (fu < 0.012) c = '#3a2218'; if (((x * 7 + y * 13) % 13) === 0) c = mix(c, '#a8744a', 0.3);
    return c;
  }
  function paintCabin() {
    L.setGeom(GEOM_CAB);
    if (CABIN && !CABIN._freed) return CABIN;
    var G = L.G(), WH = G.WH, i;
    function wallPaint(F, D, len, lit, r2) {
      F(0, 0, len, WH, D('#5a3420'));
      for (var u = 0; u < len; u += 7) { F(u, 0, 1, WH, D('#4a2a18')); if (r2() < 0.3) F(u + 3, 30 + (r2() * 60 | 0), 1, 3, D('#6a4428')); }
      F(0, 0, len, 30, D('#3a2216')); for (u = 2; u < len - 4; u += 18) { F(u, 4, 15, 20, D('#6a4428')); F(u, 23, 15, 1, D('#8a5a3a')); F(u, 4, 1, 20, D('#8a5a3a')); }
      F(0, 30, len, 3, D(GOLDD)); F(0, 31, len, 1, D(GOLD)); F(0, WH - 10, len, 10, D('#3a2216')); F(0, WH - 10, len, 1, D(GOLDD));
      if (lit) {
        STERN.forEach(function (w) { F(w.u0 - 3, w.v0 - 4, w.w + 6, w.h + 7, D('#2a1810')); F(w.u0 - 2, w.v0 - 3, w.w + 4, w.h + 5, D(GOLDD)); F(w.u0, w.v0, w.w, w.h, D('#0c1a2a')); F(w.u0 - 4, w.v0 - 6, w.w + 8, 3, D('#8a5a3a')); });
      } else {
        var d = LADDER; F(d.u0 - 2, 0, d.w + 4, WH, D('#2a1810')); F(d.u0, 0, d.w, WH, D('#140a0c'));
        for (i = 0; i < 9; i++) F(d.u0 + 2, 6 + i * 12, d.w - 4, 3, D(i % 2 ? '#a9744a' : '#8a5a3a'));
        F(d.u0 + 1, 0, 2, WH, D('#6a4428')); F(d.u0 + d.w - 3, 0, 2, WH, D('#6a4428'));
        var m = MIRROR; F(m.u0 - 2, 50, m.w + 4, 30, D(GOLDD)); F(m.u0 - 1, 51, m.w + 2, 28, D(GOLD)); F(m.u0, 52, m.w, 26, D('#a8c8d8')); F(m.u0 + 2, 60, 3, 14, D('#e8f4fc')); F(m.u0 + 6, 70, 2, 6, D('#e8f4fc'));
        F(m.u0 - 4, 42, m.w + 8, 3, D('#8a5a3a')); F(m.u0 - 4, 41, m.w + 8, 1, D(WOODH));
        // a sea chart and a portrait of the Captain (looking magnificent, painted by the Captain)
        F(84, 54, 22, 26, D(GOLDD)); F(85, 55, 20, 24, D('#e8d8a8')); F(90, 62, 10, 10, D('#c8783a')); F(92, 64, 6, 6, D('#e8b060')); F(94, 66, 1, 1, D('#2a1a1a')); F(96, 66, 1, 1, D('#2a1a1a')); F(88, 58, 14, 4, D('#2a1a2a'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 733, noWindow: true, door: { none: true, u0: 400 }, floorFn: cabinFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art;
    function plaqueAt(wall, u, v, lines, ink, bg) { var cv = plaqueCanvas(lines, ink, bg), p = wpf(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('L', LADDER.u0 + LADDER.w / 2, 98, ['DECK'], GOLDH);
    plaqueAt('L', 95, 88, ['THE CAPTAIN'], GOLDH, '#3a1a14');
    function sconce(wall, u, v) { var p = wpf(wall, u, v); R(g, p[0] - 1, p[1] - 3, 3, 6, IRON[1]); R(g, p[0] - 3, p[1] + 1, 7, 2, GOLDD); K.candle(p[0], p[1] + 1, 4, false); }
    sconce('R', 40, 72); sconce('R', 134, 72); sconce('L', 48, 70);
    // ---- the small iron stove and kettle in the back corner
    shadowOn(g, 0.8, 0.8, 16, 7);
    isoBoxOn(g, 0.25, 0.25, 1.2, 1.2, 0, 20, '#4d5266', '#2f3344', '#1e2030');
    var so = P(0.95, 1.2, 8); R(g, so[0] - 5, so[1] - 5, 8, 6, '#1c0c10'); R(g, so[0] - 4, so[1] - 3, 6, 3, '#ff9a3a'); R(g, so[0] - 3, so[1] - 2, 4, 1, '#ffe27a'); halo(gg, so[0] - 1, so[1] - 2, 24, '#ff8a30', 0.5);
    var fl = P(0.7, 0.7, 20); R(g, fl[0] - 2, fl[1] - 70, 4, 70, IRON[2]); R(g, fl[0] - 1, fl[1] - 70, 1, 70, IRON[0]);
    var kt = P(0.75, 0.75, 20); ell(g, kt[0], kt[1] - 4, 6, 5, OUT); ell(g, kt[0], kt[1] - 4, 5, 4, '#c8603a'); R(g, kt[0] + 4, kt[1] - 7, 4, 2, OUT); R(g, kt[0] - 2, kt[1] - 10, 4, 2, OUT);
    art.kettle = [kt[0] + 7, kt[1] - 9];
    // ---- the desk under the stern windows, and the treasure map on it
    shadowOn(g, 4.1, 0.9, 30, 9);
    isoBoxOn(g, DESK.x0, DESK.y0, DESK.x1, DESK.y1, 0, 16, '#8a5a3a', '#6a4026', '#4a2a18');
    for (i = 0; i < 3; i++) { var dd = P(DESK.x0 + 0.3 + i * 0.7, DESK.y1, 9); R(g, dd[0] - 4, dd[1] - 4, 9, 5, '#5a3420'); R(g, dd[0], dd[1] - 2, 2, 1, GOLD); }
    var mp = [P(3.4, 0.55, 16), P(4.6, 0.55, 16), P(4.6, 1.15, 16), P(3.4, 1.15, 16)]; poly(g, mp, '#e8d8a8');
    var mc = P(4.0, 0.85, 16); for (i = 0; i < 9; i++) R(g, mc[0] - 10 + i * 2.4, mc[1] - 2 + Math.sin(i) * 2, 2, 1, '#8a5a3a');
    R(g, mc[0] + 6, mc[1] - 3, 3, 1, '#c83a3a'); R(g, mc[0] + 7, mc[1] - 4, 1, 3, '#c83a3a');
    R(g, mc[0] - 14, mc[1] - 6, 2, 6, '#3a2a3a'); R(g, mc[0] - 15, mc[1] - 7, 4, 2, '#e8e0d0');                           // an inkpot and quill
    var cand = P(5.0, 0.6, 16); K.candle(cand[0], cand[1], 6, true);
    var mr = boxRect(3.3, 0.5, 4.7, 1.2, 14, 18, 3);
    art.statics.push({ id: 'treasure-map', x: mr.x, y: mr.y, w: mr.w, h: mr.h,
      texts: ['A treasure map, inked on a tea towel: "SALTFANG GROTTO. First the bell, then the bird, then the bony grin. Then: treasure. (Do not tell Tarbeard. He will sell it.)"'] });
    // ---- the parrot perch
    shadowOn(g, PERCH.x, PERCH.y, 8, 3);
    var pb = P(PERCH.x, PERCH.y, 0); R(g, pb[0] - 6, pb[1] - 2, 12, 3, WOODD); R(g, pb[0] - 1, pb[1] - 40, 3, 38, WOOD); R(g, pb[0] - 9, pb[1] - 40, 18, 3, WOODD); R(g, pb[0] - 9, pb[1] - 41, 18, 1, WOODH);
    R(g, pb[0] + 6, pb[1] - 38, 4, 3, '#c8a050'); R(g, pb[0] + 6, pb[1] - 35, 4, 1, '#8a6a30');
    art.parrotAt = [pb[0] - 2, pb[1] - 40];
    var ab = P(PERCH.x + 0.6, PERCH.y + 0.4, 0); R(g, ab[0] - 6, ab[1] - 2, 2, 4, WOODD); R(g, ab[0] + 4, ab[1] - 2, 2, 4, WOODD); ab = [ab[0], ab[1] - 2]; R(g, ab[0] - 7, ab[1] - 10, 14, 10, OUT); R(g, ab[0] - 6, ab[1] - 9, 12, 9, '#e8d8a8'); for (i = 0; i < 4; i++) R(g, ab[0] - 5, ab[1] - 8 + i * 2, 9, 1, '#8a7a5a');     // the ledger on a stool
    // ---- the tea table and the knitting armchair
    shadowOn(g, 5.4, 3.2, 14, 6);
    var tt = P(5.4, 3.2, 14); [[-0.3, -0.1], [0.3, -0.1], [0, 0.3]].forEach(function (f) { var b = P(5.4 + f[0], 3.2 + f[1], 0); line(g, tt[0], tt[1] + 2, b[0], b[1], WOODD); });
    ell(g, tt[0], tt[1] + 2, 13, 6, OUT); ell(g, tt[0], tt[1] + 1, 12, 5, '#6a4026'); ell(g, tt[0], tt[1], 11, 4, '#f4ecd8');
    ell(g, tt[0] - 3, tt[1] - 4, 5, 4, OUT); ell(g, tt[0] - 3, tt[1] - 4, 4, 3, '#e8e0f0'); R(g, tt[0] - 4, tt[1] - 6, 2, 1, '#5a7ab0'); R(g, tt[0] + 1, tt[1] - 5, 3, 1, OUT);
    R(g, tt[0] + 4, tt[1] - 3, 5, 3, OUT); R(g, tt[0] + 5, tt[1] - 3, 3, 2, '#f4ecd8'); R(g, tt[0] + 5, tt[1] - 3, 3, 1, '#8a4a2a');
    art.cupAt = [tt[0] + 6, tt[1] - 5];
    // the armchair (a big wing chair, red velvet with gold studs)
    shadowOn(g, CHAIR.x, CHAIR.y, 18, 7);
    var cb = P(CHAIR.x + 0.25, CHAIR.y - 0.35, 0); R(g, cb[0] - 13, cb[1] - 44, 26, 30, OUT); R(g, cb[0] - 12, cb[1] - 43, 24, 28, '#9a2a2a'); R(g, cb[0] - 12, cb[1] - 43, 24, 3, '#c84a4a');
    for (i = 0; i < 6; i++) R(g, cb[0] - 10 + i * 4, cb[1] - 18, 1, 1, GOLD);
    var cs = P(CHAIR.x, CHAIR.y, 12); R(g, cs[0] - 14, cs[1] - 2, 28, 12, OUT); R(g, cs[0] - 13, cs[1] - 1, 26, 10, '#8a2222'); R(g, cs[0] - 13, cs[1] - 1, 26, 2, '#b83a3a');
    R(g, cs[0] - 16, cs[1] - 12, 5, 22, OUT); R(g, cs[0] - 15, cs[1] - 11, 3, 20, '#a83030'); R(g, cs[0] + 11, cs[1] - 12, 5, 22, OUT); R(g, cs[0] + 12, cs[1] - 11, 3, 20, '#a83030');
    [[-12, 10], [11, 10]].forEach(function (f) { R(g, cs[0] + f[0], cs[1] + f[1], 2, 5, '#3a1a14'); });
    art.chairSeat = P(CHAIR.x, CHAIR.y, 0);
    // the knitting basket and the five-sleeved sweater draped on it (the egg)
    var kb = P(7.7, 2.5, 0); shadowOn(g, 7.7, 2.5, 9, 4);
    for (i = 0; i < 8; i++) { var kw = 9 - Math.abs(i - 5); R(g, kb[0] - kw, kb[1] - i, kw * 2, 1, i & 1 ? '#c49a5a' : '#8f6a36'); }
    var swc = ['#d8483f', '#3f7a96', '#f2c44e', '#3a8a48', '#7a5ac0'];
    R(g, kb[0] - 8, kb[1] - 14, 16, 7, OUT); R(g, kb[0] - 7, kb[1] - 13, 14, 5, '#e8dcc0');
    swc.forEach(function (c, k) { var sx = kb[0] - 12 + k * 6, sy = kb[1] - 9 + (k % 2) * 3; R(g, sx - 1, sy - 1, 5, 10 + (k % 3) * 2, OUT); R(g, sx, sy, 3, 8 + (k % 3) * 2, c); R(g, sx, sy + 7 + (k % 3) * 2, 3, 1, mix(c, '#ffffff', 0.4)); });
    line(g, kb[0] + 4, kb[1] - 16, kb[0] + 9, kb[1] - 22, '#c8c8d0'); line(g, kb[0] + 6, kb[1] - 16, kb[0] + 11, kb[1] - 21, '#c8c8d0');
    art.eggs['pir-cabin-five-sleeves'] = { sx: kb[0] + 2, sy: kb[1] - 26 };
    art.statics.push({ id: 'five-sleeves', egg: 'pir-cabin-five-sleeves', x: kb[0] - 14, y: kb[1] - 24, w: 28, h: 24,
      texts: ['A sweater in progress with five sleeves, one in each of five colours of yarn. A note pinned to it: "For a friend who is many things at once. Also for the cold."'] });
    // ---- the mirror shelf with the mane brush (the egg); the brush is painted on the shelf in front of the mirror
    var bs = wpf('L', MIRROR.u0 + MIRROR.w / 2, 44);
    R(g, bs[0] - 8, bs[1] - 4, 12, 4, OUT); R(g, bs[0] - 7, bs[1] - 3, 10, 2, '#a8744a'); for (i = 0; i < 5; i++) R(g, bs[0] - 7 + i * 2, bs[1] - 6, 1, 3, '#f4ecd8'); R(g, bs[0] + 3, bs[1] - 3, 6, 2, '#6a4428');
    R(g, bs[0] - 12, bs[1] - 8, 3, 6, '#d8b0e8'); R(g, bs[0] - 12, bs[1] - 9, 3, 1, GOLD);
    var mz = wallRect('L', MIRROR.u0 - 4, MIRROR.u0 + MIRROR.w + 4, 40, 80);
    art.eggs['pir-cabin-mane-brush'] = { sx: bs[0] - 2, sy: bs[1] - 14 };
    art.statics.push({ id: 'mane-brush', egg: 'pir-cabin-mane-brush', x: mz.x, y: mz.y, w: mz.w, h: mz.h,
      texts: ['A gold-framed mirror and a very large brush, still holding a few golden hairs. A card tucked in the frame: "Fearsome. Majestic. Slightly frizzy at sea."'] });
    // ---- v22: the Captain's bed is a giant round cat cushion on the floor in the front-left corner (the wall hammock never read as a
    //      bed, least of all with a lion asleep in an armchair beside it). Red velvet rim, gold piping, a paw-print pillow, a knitted
    //      blanket folded on the rim by day (at night it is over him: see paintCurl()).
    var cu = P(CUSH.x, CUSH.y, 0), cx0 = cu[0], cy0 = cu[1];
    shadowOn(g, CUSH.x + 0.1, CUSH.y + 0.1, 34, 15, 0.32);
    ell(g, cx0, cy0 + 1, 31, 15, OUT); ell(g, cx0, cy0, 30, 14, '#7a1e1e');                                     // the rim's side
    ell(g, cx0, cy0 - 4, 30, 14, OUT); ell(g, cx0, cy0 - 4, 29, 13, '#a83030'); ell(g, cx0 - 2, cy0 - 6, 25, 10, '#c84a4a');   // the puffy rim
    for (i = 0; i < 10; i++) { var an = i / 10 * Math.PI * 2; R(g, Math.round(cx0 + Math.cos(an) * 26) - 1, Math.round(cy0 - 4 + Math.sin(an) * 11.5), 2, 2, '#8a2424'); }   // tufted dimples
    ell(g, cx0 + 1, cy0 - 3, 19, 8, OUT); ell(g, cx0 + 1, cy0 - 3, 18, 7, '#6a1a22'); ell(g, cx0 + 2, cy0 - 2, 15, 5, '#7a2430');   // the soft hollow
    for (i = 0; i < 36; i++) { var an2 = i / 36 * Math.PI * 2; if (Math.sin(an2) > -0.2) R(g, Math.round(cx0 + Math.cos(an2) * 30), Math.round(cy0 - 1 + Math.sin(an2) * 14), 1, 1, i % 2 ? GOLD : GOLDD); }   // gold piping on the front edge
    // the paw-print pillow at the back of the hollow
    R(g, cx0 + 3, cy0 - 13, 15, 8, OUT); R(g, cx0 + 4, cy0 - 12, 13, 6, '#f4ecd8'); R(g, cx0 + 4, cy0 - 12, 13, 1, '#fff8e8'); R(g, cx0 + 4, cy0 - 7, 13, 1, '#d8c8a8');
    R(g, cx0 + 9, cy0 - 10, 3, 2, '#a8744a'); R(g, cx0 + 8, cy0 - 12, 1, 1, '#a8744a'); R(g, cx0 + 10, cy0 - 12, 1, 1, '#a8744a'); R(g, cx0 + 12, cy0 - 11, 1, 1, '#a8744a');
    art.cushBlanket = [cx0 - 30, cy0 - 12];                                                                      // the folded blanket (drawn by day only)
    art.curlAt = [cx0 + 1, cy0 + 2];
    var hz = boxRect(CUSH.x - 1.0, CUSH.y - 1.0, CUSH.x + 1.0, CUSH.y + 1.0, 0, 14, 2);
    art.statics.push({ id: 'cat-cushion', x: hz.x, y: hz.y, w: hz.w, h: hz.h, texts: ['The Captain\'s bed: a giant round cat cushion, red velvet and gold piping. An embroidered sign: "FOR EMERGENCY NAPS ONLY. (Every nap is an emergency.)"', 'There is a perfectly lion-shaped dent in the cushion. And a biscuit crumb. And another.', 'He turns round three times before lying down. Every time. "It is a nautical tradition," he says. It is not.'] });
    shadowOn(g, 8.2, 5.9, 14, 6); isoBoxOn(g, 7.6, 5.3, 8.7, 6.4, 0, 13, '#a8744a', '#7a4a2a', '#5a3420');
    R(g, P(8.15, 6.4, 6)[0] - 2, P(8.15, 6.4, 6)[1] - 2, 4, 4, GOLD);
    var chest = boxRect(7.6, 5.3, 8.7, 6.4, 0, 13, 1);
    art.statics.push({ id: 'sea-chest', x: chest.x, y: chest.y, w: chest.w, h: chest.h, texts: ['The Captain\'s sea chest. Inside, from the top: knitting needles, a tin of biscuits, a cutlass wrapped in a scarf, more biscuits.'] });
    var lr = wallRect('L', LADDER.u0 - 2, LADDER.u0 + LADDER.w + 2, 0, 100);
    art.statics.unshift({ id: 'cabin-stair', x: lr.x, y: lr.y, w: lr.w, h: lr.h, stop: true, fn: goTo('pirate-cabin', 'pirate-deck', 'Up the ladder into the salt air.', 'L', LADDER.u0 + 11, 60) });
    var sw = wallRect('R', 46, 132, 38, 84);
    art.statics.push({ id: 'stern-windows', x: sw.x, y: sw.y, w: sw.w, h: sw.h, texts: ['The stern windows look out over the bay. Far off, a crooked lighthouse is pointing its light the wrong way, as usual.', 'Through the leaded glass: water, a wreck or two, and a gull wearing an eyepatch who is definitely watching you back.'] });
    L.finishKit(K);
    // the parrot, painted here (12 x 14, three frames: awake, head-tilt, asleep)
    var PC = mk(14 * 3, 16); [0, 1, 2].forEach(function (f) { var ox = f * 14, q = PC.g;
      R(q, ox + 3, 4, 8, 10, OUT); R(q, ox + 4, 5, 6, 8, '#3aa84a'); R(q, ox + 4, 11, 6, 2, '#2a8a3a');                       // body
      R(q, ox + 9, 7, 3, 6, OUT); R(q, ox + 10, 8, 1, 5, '#e8483a'); R(q, ox + 5, 13, 2, 3, '#3a6ac8'); R(q, ox + 7, 13, 2, 3, '#f2c44e');   // wing and tail
      var hy = f === 1 ? 1 : f === 2 ? 4 : 0, hx = f === 2 ? 1 : 0;
      R(q, ox + 4 + hx, hy, 7, 6, OUT); R(q, ox + 5 + hx, hy + 1, 5, 4, '#e8c83a'); R(q, ox + 5 + hx, hy + 1, 5, 1, '#f2e06a');
      if (f !== 2) { R(q, ox + 3 + hx, hy + 2, 2, 3, '#f4ecd8'); R(q, ox + 2 + hx, hy + 3, 1, 2, '#2a2a2a'); R(q, ox + 7 + hx, hy + 2, 1, 1, '#1a1a1a'); }
      else { R(q, ox + 6, hy + 2, 2, 1, '#3a3a2a'); }
      R(q, ox + 5, 14, 1, 2, '#8a6a30'); R(q, ox + 8, 14, 1, 2, '#8a6a30');
      R(q, ox + 6 + hx, hy - 1, 3, 1, OUT); R(q, ox + 7 + hx, hy - 2, 1, 1, '#d84a3a');                                      // the little bicorne
    });
    art.parrotTex = PC.c;
    art.curlTex = paintCurl(); art.blanketTex = paintBlanket();
    CABIN = art; return art;
  }
  // v22: Captain Roarick curled up asleep in his cushion (46 x 28): a red-coated hump, golden paws, his mane round a sleeping face,
  // the tail curled over his nose, the knitted blanket over his back and his tricorn tipped over one ear.
  function paintCurl() {
    var C = mk(46, 28), q = C.g, i, y, x;
    var COAT = '#a8302a', COATD = '#7a2220', COATL = '#c8483a', SKIN = '#e2ac5e', SKIND = '#b8823e', SKINL = '#f0c47a', MANE = '#b4581e', MANED = '#7c3414', MANEL = '#d8843a', MUZ = '#f6dcae', NOSE = '#5a2a22';
    ell(q, 27, 16, 16, 9, OUT); ell(q, 27, 16, 15, 8, COAT); ell(q, 29, 13, 11, 5, COATL); ell(q, 27, 21, 14, 3, COATD);   // the hump: his red coat
    R(q, 24, 12, 1, 9, COATD); R(q, 23, 13, 1, 2, '#e8b84a'); R(q, 23, 17, 1, 2, '#e8b84a');                                // coat seam, two gold buttons
    for (y = 9; y <= 21; y++) {                                                                                       // the blanket, draped over his hind end
      var xa = Math.max(30, 41 - (y - 9)), xb = Math.min(43, 30 + Math.round(13 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 15) / 7.5, 2)))) + 2);
      for (x = xa; x < xb; x++) { var st = (x + y) % 6; var c = st < 1 ? '#c8483a' : st < 2 ? '#e8b84a' : ((x + y * 2) % 2 ? '#f0e4c8' : '#e0d2b0'); R(q, x, y, 1, 1, c); }
      R(q, xa - 1, y, 1, 1, OUT);
    }
    for (x = 31; x < 43; x += 3) R(q, x, 22, 1, 2, '#e8dcc0');                                                       // its tassels
    for (i = 0; i < 14; i++) { var tx = 41 - i * 2.3, ty = 22 + Math.sin(i / 13 * Math.PI) * 2.5; R(q, Math.round(tx) - 1, Math.round(ty) - 1, 4, 3, OUT); R(q, Math.round(tx), Math.round(ty), 2, 1, i % 4 ? SKIN : SKINL); }   // the tail, round the front
    ell(q, 12, 15, 11, 10, OUT); ell(q, 12, 15, 10, 9, MANE); ell(q, 11, 13, 7, 6, MANEL);                                // the mane
    for (i = 0; i < 10; i++) R(q, 3 + i * 2, 22 + (i % 2), 2, 2, MANED); for (i = 0; i < 6; i++) R(q, 3 + (i % 2), 9 + i * 2, 2, 1, MANED);
    ell(q, 12, 16, 6, 5, OUT); ell(q, 12, 16, 5, 4, SKIN); ell(q, 12, 15, 4, 2, SKINL);                                   // the face, chin on his paws
    R(q, 9, 18, 7, 3, MUZ); R(q, 11, 17, 3, 2, NOSE); R(q, 12, 19, 1, 1, SKIND);
    R(q, 8, 15, 3, 1, '#2a1a1a'); R(q, 14, 15, 3, 1, '#2a1a1a'); R(q, 8, 14, 1, 1, '#2a1a1a'); R(q, 16, 14, 1, 1, '#2a1a1a');   // eyes shut, smiling
    R(q, 6, 9, 4, 4, OUT); R(q, 7, 10, 2, 2, SKIN); R(q, 7, 10, 1, 1, '#e0a0a0');                                       // one ear (the other is under the hat)
    R(q, 13, 6, 12, 2, OUT); R(q, 14, 4, 9, 3, '#2a1a2c'); R(q, 15, 3, 6, 1, OUT); R(q, 13, 7, 12, 1, '#e8b84a'); R(q, 18, 4, 2, 1, '#f4ecd0');   // the tricorn, tipped over one ear
    R(q, 4, 22, 7, 4, OUT); R(q, 5, 22, 5, 3, SKIN); R(q, 5, 24, 5, 1, SKIND); R(q, 13, 22, 7, 4, OUT); R(q, 14, 22, 5, 3, SKIN); R(q, 14, 24, 5, 1, SKIND);   // paws
    R(q, 7, 24, 1, 1, SKIND); R(q, 16, 24, 1, 1, SKIND);
    R(q, 19, 19, 5, 5, OUT); R(q, 20, 20, 3, 3, MANED); R(q, 21, 20, 1, 1, MANE);                                        // the tail's tuft, tucked by his nose
    return C.c;
  }
  function paintBlanket() {                       // the knitted blanket folded on the cushion rim (by day): cream, red and gold
    var C = mk(16, 9), q = C.g;
    R(q, 0, 0, 16, 9, OUT); for (var y = 1; y < 8; y++) R(q, 1, y, 14, 1, y === 3 ? '#c8483a' : y === 4 ? '#e8b84a' : y % 2 ? '#f0e4c8' : '#e0d2b0'); R(q, 15, 2, 1, 5, '#e8dcc0');
    return C.c;
  }
  var ROARICK_CAB = ['The Captain stirs his tea with a claw. "Sit, sit. Pirates do not do afternoon tea. Pirates do DRAMATIC afternoon tea."', '"This?" Roarick holds up the knitting. "A war banner. For a very small, very cosy war."', 'Roarick sighs happily. "A storm outside, a pot inside. Perfect conditions for plotting. Or a nap."'];
  var ROARICK_SLEEP = ['The Captain is curled up in his giant cushion, tail over his nose, purring like a small earthquake.', 'Roarick mumbles in his sleep: "...hoist the... biscuits..." turns round once, and settles deeper into the cushion.', 'His hat has slipped over one ear. You do not fix it. Nobody fixes it. It is tradition.'];
  var ROARICK_ACT_NIGHT = 'Curled up asleep in his giant cushion';
  var PARROT_LINES = ['Squawkins, the quartermaster, does not look up from the ledger. "SQUAWK. Seven biscuits unaccounted for. SQUAWK. I have my suspicions."', 'Squawkins: "PIECES OF EIGHT! ...Pieces of eight biscuits. The Captain had the other two."', 'The parrot adjusts its tiny hat and makes a note in the margin. It has very good handwriting for a bird.'];
  function roarickInCabin(t) { return (t >= 0.56 && t < 0.68) || t >= 0.82 || t < 0.22; }   // v19: matches his outdoor plan (pirate-life.js)
  GW.Interior.addRoom(roomDef({
    key: 'pirate-cabin', geom: GEOM_CAB, title: 'The Captain\'s Cabin', sub: 'Tea is served · knock first', subClosed: 'Shh · the Captain is napping',
    paint: paintCabin, overlays: winOverlays(GEOM_CAB, STERN, 61),
    closed: function (sc, t) { return nightish(t); },
    windowLine: function () { return 'The bay, the wrecks, the lying lighthouse.'; },
    extraPeople: function (t) { return [{ id: 'roarick', name: ROARICK.name, role: ROARICK.role, here: roarickInCabin(t), activity: nightish(t) ? ROARICK_ACT_NIGHT : 'Taking dramatic afternoon tea' }]; },
    build: function (sc, art) {
      ambience(sc, 'pirate-ship');
      var A = sc.A, T0 = 'gwi-pcab-', cr = L.crisp, st = sc.pir = { t: 0, actors: [], seen: 0 };
      safe(function () { if (GW.PirateCrew && GW.PirateCrew.ensure) GW.PirateCrew.ensure(sc); });
      st.crewParrot = sc.textures.exists('gw-pir-parrot');
      if (!st.crewParrot) sc.frames(cr(sc, T0 + 'parrot', art.parrotTex), 3, 14, 16);
      st.parrot = A(sc.add.image(art.parrotAt[0], art.parrotAt[1] + 1, st.crewParrot ? 'gw-pir-parrot' : T0 + 'parrot', 'f0').setOrigin(0.5, 1).setDepth(140));
      crewInfo(ROARICK);
      var ck = crewKey(sc, 'roarick'); st.rkey = ck;
      st.cap = A(sc.add.image(art.chairSeat[0], art.chairSeat[1] + 2, ck, 'idle-down-0').setOrigin(0.5, 1).setDepth(100 + (CHAIR.x + CHAIR.y) * 10 + 1));
      st.curl = A(sc.add.image(art.curlAt[0], art.curlAt[1], (cr(sc, T0 + 'curl', art.curlTex), T0 + 'curl')).setOrigin(0.5, 1).setDepth(100 + (CUSH.x + CUSH.y) * 10 + 2).setVisible(false));   // v22
      st.blanket = A(sc.add.image(art.cushBlanket[0], art.cushBlanket[1], (cr(sc, T0 + 'blanket', art.blanketTex), T0 + 'blanket')).setOrigin(0, 0).setDepth(100 + (CUSH.x + CUSH.y) * 10 + 1));
      st.zz = 0; st.steam = 0;
      sc.dyn.push(function (ax, ay) {
        var cl = st.curl; if (cl && cl.visible && Math.abs(ax - cl.x) < 23 && ay > cl.y - 28 && ay < cl.y + 2) {
          return { kind: 'static', s: { x: cl.x - 23, y: cl.y - 28, w: 46, h: 28, kind: 'velda', texts: ROARICK_SLEEP, info: function () { return { name: ROARICK.name, role: ROARICK.role, activity: ROARICK_ACT_NIGHT }; } } };
        }
        var c = st.cap; if (c.visible && c.alpha > 0.5 && Math.abs(ax - c.x) < 10 && ay > c.y - 34 && ay < c.y + 2) {
          var night = nightish(L.timeNow());
          return { kind: 'static', s: { x: c.x - 10, y: c.y - 34, w: 20, h: 34, kind: 'velda', texts: night ? ROARICK_SLEEP : ROARICK_CAB, info: function () { return { name: ROARICK.name, role: ROARICK.role, activity: night ? ROARICK_ACT_NIGHT : 'Taking dramatic afternoon tea' }; } } };
        }
        var p = st.parrot; if (Math.abs(ax - p.x) < 8 && ay > p.y - 17 && ay < p.y + 1) return { kind: 'static', s: { x: p.x - 8, y: p.y - 17, w: 16, h: 17, kind: 'velda', texts: PARROT_LINES, fn: function () { L.sight('parrot-quartermaster'); st.tilt = 1500; } } };
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.pir, art = sc.art; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt; st.tilt = Math.max(0, (st.tilt || 0) - dt);
      var night = nightish(t), here = roarickInCabin(t);
      var inChair = here && !night, curled = here && night;           // v22: by night he sleeps curled in the cushion, not in the chair
      st.cap.setVisible(inChair).setAlpha(inChair ? 1 : 0);
      if (inChair) { var sf = 'sit-' + Math.floor(time / 700) % 2; st.cap.setFrame(hasFrame(sc, st.rkey, sf) ? sf : 'idle-down-0'); }
      if (st.curl) { st.curl.setVisible(curled); if (curled) st.curl.setScale(1, 1 + 0.035 * Math.sin(time / 650)); }   // breathing
      if (st.blanket) st.blanket.setVisible(!curled);
      if (curled) { st.zz -= dt; if (st.zz <= 0) { st.zz = 1400; safe(function () { sc.puff(st.curl.x - 10, st.curl.y - 24, 'gwi-zzz', -12, 2200); }); } }
      if (here && !night) { st.steam -= dt; if (st.steam <= 0) { st.steam = 900; safe(function () { sc.puff(art.cupAt[0], art.cupAt[1], 'gwi-steam', -10, 1600); }); } }
      if (st.crewParrot) st.parrot.setFrame(st.tilt > 0 ? 'f' + (2 + (Math.floor(time / 160) % 2) * 2) : night ? 'f0' : 'f' + [0, 0, 1, 0, 2, 0, 1, 1][Math.floor(time / 330) % 8]);
      else st.parrot.setFrame(night ? 'f2' : (st.tilt > 0 || Math.floor(time / 2400) % 5 === 0) ? 'f1' : 'f0');
      if (night) { st.pz = (st.pz || 0) - dt; if (st.pz <= 0) { st.pz = 2600; safe(function () { sc.puff(st.parrot.x + 4, st.parrot.y - 16, 'gwi-zzz', -8, 1800); }); } }
      if (!night) { st.seen += dt; if (st.seen > 1500 && !st.sighted) { st.sighted = true; L.sight('parrot-quartermaster'); } }
    }
  }));

  // =================================================================== 3. THE CROOKED CUTLASS (smugglers' tavern)
  var GEOM_TAV = { nx: 12, ny: 8, wh: 120 };
  var TBAR = { x0: 1.5, y0: 1.0, x1: 2.3, y1: 4.5 }, TLANE = 0.85, TSTOPS = [{ y: 1.4, act: 'Stirring the chowder pot' }, { y: 2.8, act: 'Polishing a tankard with a ladle' }, { y: 4.05, act: 'Pulling a pint of ginger grog' }];
  var TDOOR = { u0: 98, w: 24 }, THEARTH = { u0: 126, w: 28 }, TBOARD = { u0: 92, w: 24 };
  var PORTS = [{ wall: 'R', u0: 24, w: 18, v0: 56, h: 18, shape: 'round' }, { wall: 'R', u0: 58, w: 18, v0: 56, h: 18, shape: 'round' }];
  PORTS.forEach(function (w, k) { w.pano = { hz: 0.5, wrecks: k ? [0.4] : [0.6], moon: k === 1 }; });
  var ARM = { x: 7.2, y: 4.6 }, TABLE2 = { x: 4.4, y: 2.2 }, TABLE3 = { x: 10.0, y: 6.0 };
  OBST['pirate-tavern'] = [{ kind: 'rect', x0: TBAR.x0, y0: TBAR.y0, x1: TBAR.x1, y1: TBAR.y1 }, { kind: 'circle', x: ARM.x, y: ARM.y, r: 0.55 }, { kind: 'circle', x: TABLE2.x, y: TABLE2.y, r: 0.55 }, { kind: 'circle', x: TABLE3.x, y: TABLE3.y, r: 0.55 }, { kind: 'rect', x0: 3.2, y0: 0, x1: 5.0, y1: 0.7 }, { kind: 'circle', x: 11.2, y: 1.0, r: 0.6 }, { kind: 'circle', x: 0.9, y: 5.4, r: 0.45 }];
  DOORS['pirate-tavern'] = [[0.1, (TDOOR.u0 + TDOOR.w / 2) / 16]];
  var TAV = null;
  function tavFloor(ix, iy, x, y) {
    var row = Math.floor(iy / 0.32), fv = iy / 0.32 - row, off = (row * 1.13) % 1.9, seg = Math.floor((ix + off) / 1.9), fu = (ix + off) / 1.9 - seg;
    var c = ['#6a4a34', '#5a3e2c', '#745238', '#634430'][(row * 5 + seg * 3) & 3];
    if (fv < 0.14) c = '#2a1a14'; if (fu < 0.015) c = '#2a1a14';
    if (((x * 13 + y * 7) % 9) === 0) c = mix(c, '#c8a870', 0.35);                       // sawdust
    var dx = (ix - 6.0) / 2.2, dy = (iy - 6.6) / 0.9, rq = dx * dx + dy * dy; if (rq < 1) c = rq > 0.8 ? '#5a1a1a' : rq > 0.66 ? '#c8902a' : (((x + y) & 3) ? '#8a2a2a' : '#7a2222');
    return c;
  }
  function paintTav() {
    L.setGeom(GEOM_TAV);
    if (TAV && !TAV._freed) return TAV;
    var G = L.G(), WH = G.WH, i;
    function wallPaint(F, D, len, lit, r2) {
      var u = 0; while (u < len) { var w = 5 + (r2() * 6 | 0), c = ['#8a6a4a', '#7a5a3e', '#9a7a58', '#6a4e36', '#a08060'][(r2() * 5) | 0]; F(u, 0, w, WH, D(c)); F(u, 0, 1, WH, D('#3a2a1e')); for (var k = 0; k < 3; k++) F(u + 1 + (r2() * (w - 2) | 0), r2() * WH | 0, 1, 4 + (r2() * 8 | 0), D(mix(c, '#2a1a14', 0.3))); u += w; }
      F(0, 0, len, 26, D('#5a3a26')); for (u = 0; u < len; u += 12) { F(u, 0, 11, 26, D('#7a5434')); F(u, 6, 11, 2, D(IRON[1])); F(u, 18, 11, 2, D(IRON[1])); F(u, 0, 1, 26, D('#3a2418')); }
      F(0, 26, len, 2, D(WOODH)); F(0, WH - 8, len, 8, D('#3a2418')); F(0, WH - 8, len, 1, D(WOODH));
      if (lit) {
        PORTS.forEach(function (w) { var cx = w.u0 + w.w / 2, cy = w.v0 + w.h / 2; for (var a = 0; a < 40; a++) { var an = a / 40 * Math.PI * 2; F(Math.round(cx + Math.cos(an) * (w.w / 2 + 2)) - 1, Math.round(cy + Math.sin(an) * (w.h / 2 + 2)) - 1, 3, 3, D('#b98628')); } });
        var h = THEARTH, u0 = h.u0, hw = h.w;
        F(u0 - 8, 0, hw + 16, 86, D('#8a7a6a')); for (var v = 4; v < 86; v += 8) { F(u0 - 8, v, hw + 16, 1, D('#5a4a40')); for (var uu = u0 - 8 + ((v / 8) & 1 ? 4 : 0); uu < u0 + hw + 8; uu += 9) F(uu, v, 1, 8, D('#5a4a40')); }
        archF(F, u0 - 2, hw + 4, 0, 40, D('#4a3a30')); archF(F, u0, hw, 0, 36, D('#1c0c10'));
        F(u0 + 6, 4, hw - 12, 10, D('#e8601e')); F(u0 + 9, 6, hw - 18, 11, D('#ff9a2a')); F(u0 + 11, 8, hw - 22, 9, D('#ffd24a'));
        F(u0 - 12, 60, hw + 24, 5, D('#6a4a30')); F(u0 - 12, 64, hw + 24, 1, D('#a8805a'));
        var b = TBOARD; F(b.u0 - 2, 40, b.w + 4, 36, D('#3a2418')); F(b.u0, 42, b.w, 32, D('#2a3a2a'));
        for (i = 0; i < 6; i++) F(b.u0 + 2 + (i % 2) * 11, 46 + Math.floor(i / 2) * 9, 9, 7, D(['#f4ecd8', '#e8d8a8', '#f8e8c8'][i % 3]));
        for (i = 0; i < 6; i++) F(b.u0 + 3 + (i % 2) * 11, 49 + Math.floor(i / 2) * 9, 6, 1, D('#6a5a4a'));
        // a ship's wheel and a net of glass floats
        F(16, 90, 2, 2, D(GOLD));
        for (i = 0; i < 5; i++) F(150 + i * 6, 96 - (i % 2) * 4, 4, 4, D(['#5ab0c8', '#78c86a', '#c8e0f0', '#5ab0c8', '#e8b050'][i]));
        for (i = 0; i < 40; i++) F(146 + (i % 10) * 4, 90 + Math.floor(i / 10) * 4, 1, 1, D('#c8b890'));
      } else {
        var d = TDOOR; archF(F, d.u0 - 3, d.w + 6, 0, 56, D('#3a2418')); archF(F, d.u0, d.w, 0, 50, D('#6a4428'));
        for (i = d.u0 + 3; i < d.u0 + d.w - 1; i += 4) F(i, 2, 1, 44, D('#4a2c1c')); F(d.u0, 14, d.w, 3, D(IRON[1])); F(d.u0, 34, d.w, 3, D(IRON[1])); F(d.u0 + 4, 24, 2, 3, D(GOLD));
        // the shelves behind the bar (on this wall, above the lane)
        for (var sv = 0; sv < 3; sv++) { F(10, 40 + sv * 18, 62, 3, D(WOOD)); F(10, 39 + sv * 18, 62, 1, D(WOODH)); for (i = 0; i < 9; i++) { var bc = ['#3a8a5a', '#8a3a3a', '#d8a040', '#5a5aa8', '#c8c8d8'][(i + sv) % 5]; F(13 + i * 6.5 | 0, 43 + sv * 18, 4, 9 - (i % 3), D(OUT)); F(14 + i * 6.5 | 0, 44 + sv * 18, 2, 7 - (i % 3), D(bc)); } }
        // the WANTED poster, a cutlass on hooks
        F(80, 60, 14, 18, D('#e8d8a8')); F(82, 72, 10, 2, D('#2a1a14')); F(84, 63, 6, 6, D('#8a6a4a'));
        F(40, 96, 30, 2, D('#c8c8d0')); F(38, 95, 4, 4, D(GOLDD)); F(68, 95, 2, 4, D('#c8c8d0'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 377, noWindow: true, door: { none: true, u0: 400 }, floorFn: tavFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art;
    function plaqueAt(wall, u, v, lines, ink, bg) { var cv = plaqueCanvas(lines, ink, bg), p = wpf(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('L', TDOOR.u0 + TDOOR.w / 2, 62, ['OUT'], GOLDH);
    plaqueAt('R', TBOARD.u0 + TBOARD.w / 2, 82, ['SHANTIES'], '#f4ecd8');
    plaqueAt('L', 87, 82, ['WANTED'], '#2a1a14', '#e8d8a8');
    var hc = wpf('R', THEARTH.u0 + THEARTH.w / 2, 12); halo(gg, hc[0], hc[1], 52, '#ff8a30', 0.6); halo(gg, hc[0], hc[1], 26, '#ffd070', 0.5);
    [[THEARTH.u0 + 9, 8], [THEARTH.u0 + 15, 11], [THEARTH.u0 + 21, 8]].forEach(function (f) { var p = wpf('R', f[0], f[1]); art.flames.push([p[0], p[1]]); });
    function hanging(wall, u, v) { var p = wpf(wall, u, v); line(g, p[0], p[1] - 10, p[0], p[1], IRON[2]); lanternOn(g, gg, p[0], p[1], true); }
    hanging('R', 44, 96); hanging('R', 80, 96); hanging('L', 110, 96);
    // the stack of barrels by the hearth and a cask in the corner
    barrelOn(g, 11.2, 1.0, 20, 8); barrelOn(g, 11.0, 1.7, 16, 7, '#a8784a');
    // a bench under the portholes
    isoBoxOn(g, 3.2, 0.2, 5.0, 0.7, 0, 9, '#8a5a3a', '#6a4026', '#4a2a18');
    // the bar (also made as a depth piece so Cookie can stand behind it)
    function drawBar(q) {
      shadowOn(q, 1.9, 2.8, 18, 12, 0.26);
      isoBoxOn(q, TBAR.x0, TBAR.y0, TBAR.x1, TBAR.y1, 0, 16, '#9a6a3e', '#7a4a2a', '#5a3420');
      for (var y = 1.3; y < TBAR.y1 - 0.2; y += 0.5) { var a = P(TBAR.x1, y, 2), b = P(TBAR.x1, y, 14); line(q, a[0], a[1], b[0], b[1], WOODD); }
      isoBoxOn(q, TBAR.x0 - 0.05, TBAR.y0 - 0.05, TBAR.x1 + 0.1, TBAR.y1 + 0.05, 16, 18.5, '#b88250', '#8a5a3a', '#6a4428');
      [[1.95, 1.8, '#d8a040'], [1.95, 3.1, '#8a3a3a']].forEach(function (m) { var mp = P(m[0], m[1], 18.5); R(q, mp[0] - 3, mp[1] - 5, 6, 5, OUT); R(q, mp[0] - 2, mp[1] - 4, 4, 3, m[2]); R(q, mp[0] - 2, mp[1] - 4, 4, 1, '#f4ecd8'); });
      var tp = P(1.7, 4.05, 18.5); R(q, tp[0] - 1, tp[1] - 9, 3, 9, '#7a5a3a'); R(q, tp[0] - 3, tp[1] - 10, 7, 2, GOLDD); R(q, tp[0] + 2, tp[1] - 8, 2, 5, GOLDD);
      var cp = P(1.8, 1.4, 18.5); ell(q, cp[0], cp[1] - 4, 7, 4, OUT); ell(q, cp[0], cp[1] - 5, 6, 3, IRON[2]); ell(q, cp[0], cp[1] - 6, 5, 1, '#e8c890');
    }
    drawBar(g);
    var bp = mk(G.RW, G.RH); drawBar(bp.g); art.barPiece = bp.c;
    [[2.95, 1.8], [2.95, 2.9], [2.95, 4.0]].forEach(function (s) { var sp = P(s[0], s[1], 11); shadowOn(g, s[0], s[1], 7, 3, 0.2); [[-4, 0], [4, 0]].forEach(function (o) { line(g, sp[0] + o[0], sp[1] + 2, sp[0] + o[0] * 0.8, sp[1] + 12, WOODD); }); ell(g, sp[0], sp[1] + 2, 7, 3, OUT); ell(g, sp[0], sp[1] + 1, 6, 3, '#8a5a3a'); });
    // ---- barrel tables
    function barrelTable(x, y, mugs) { shadowOn(g, x, y, 14, 6); var t = barrelOn(g, x, y, 15, 9, '#a8784a'); ell(g, t[0], t[1], 12, 5, OUT); ell(g, t[0], t[1] - 1, 11, 4, '#8a5a3a'); ell(g, t[0], t[1] - 2, 10, 3, '#a8744a'); (mugs || []).forEach(function (m) { R(g, t[0] + m[0], t[1] + m[1] - 4, 4, 4, OUT); R(g, t[0] + m[0] + 1, t[1] + m[1] - 3, 2, 2, m[2]); }); return t; }
    barrelTable(TABLE2.x, TABLE2.y, [[-6, -1, '#d8a040'], [3, 0, '#8a3a3a']]);
    var t3 = barrelTable(TABLE3.x, TABLE3.y, [[-4, -1, '#d8a040']]); K.candle(t3[0] + 3, t3[1] - 2, 4, true);
    [[TABLE2.x + 0.9, TABLE2.y + 0.3], [TABLE3.x - 0.8, TABLE3.y + 0.4], [TABLE3.x + 0.5, TABLE3.y - 0.85]].forEach(function (s) { var sp = P(s[0], s[1], 8); shadowOn(g, s[0], s[1], 6, 3, 0.2); ell(g, sp[0], sp[1] + 2, 7, 3, OUT); ell(g, sp[0], sp[1] + 1, 6, 3, '#8a5a3a'); R(g, sp[0] - 1, sp[1] + 3, 2, 6, WOODD); });
    // ---- the arm-wrestling table: an octopus (two arms in the match, six for moral support) against Old Tarbeard
    var at = barrelTable(ARM.x, ARM.y, []);
    art.armTop = at;
    var sp2 = P(ARM.x - 0.8, ARM.y + 0.35, 8); ell(g, sp2[0], sp2[1] + 2, 7, 3, OUT); ell(g, sp2[0], sp2[1] + 1, 6, 3, '#8a5a3a');
    art.tarbeardSeat = P(ARM.x - 0.8, ARM.y + 0.35, 0);
    var ar = boxRect(ARM.x - 0.55, ARM.y - 0.9, ARM.x + 0.9, ARM.y + 0.4, 0, 30, 2);
    art.eggs['pir-tavern-octopus-wins'] = { sx: at[0] + 10, sy: at[1] - 28 };
    art.statics.push({ id: 'octopus-wins', egg: 'pir-tavern-octopus-wins', x: ar.x, y: ar.y, w: ar.w, h: ar.h, fn: function () { L.sight('wreck-octopus'); },
      texts: ['An arm-wrestling match: Old Tarbeard against an octopus. The octopus is winning with one arm, holding a mug with another, and patting Tarbeard on the back with a third. It is day three.'] });
    // the octopus is painted on its own sprite (3 frames, arms waving)
    var OC = mk(30 * 3, 26); [0, 1, 2].forEach(function (f) { var ox = f * 30, q = OC.g;
      for (var k = 0; k < 6; k++) { var bx = ox + 4 + k * 4, w = Math.sin(f * 2.1 + k) * 2; for (var s = 0; s < 8; s++) R(q, Math.round(bx + Math.sin((s + f * 2 + k) * 0.6) * 1.5 + w * s / 8), 16 + s, 2, 1, s === 7 ? '#c85a7a' : '#a83a5a'); }
      ell(q, ox + 15, 10, 8, 8, OUT); ell(q, ox + 15, 10, 7, 7, '#b84a6a'); ell(q, ox + 13, 7, 3, 2, '#d87a9a');
      R(q, ox + 11, 9, 3, 3, '#ffffff'); R(q, ox + 17, 9, 3, 3, '#ffffff'); R(q, ox + 12, 10, 1, 2, '#1a1a1a'); R(q, ox + 18, 10, 1, 2, '#1a1a1a'); R(q, ox + 13, 14, 4, 1, '#6a1a3a');
      R(q, ox + 2, 13 - f, 3, 3, '#d8a040'); R(q, ox + 2, 12 - f, 3, 1, '#f4ecd8'); });
    art.octoTex = OC.c;
    // ---- the shanty board (egg), the hearth, the door, the bar
    var br = wallRect('R', TBOARD.u0 - 2, TBOARD.u0 + TBOARD.w + 2, 38, 86);
    var be = wpf('R', TBOARD.u0 + TBOARD.w - 3, 78); art.eggs['pir-tavern-shanty-board'] = { sx: be[0], sy: be[1] };
    art.statics.push({ id: 'shanty-board', egg: 'pir-tavern-shanty-board', x: br.x, y: br.y, w: br.w, h: br.h,
      texts: ['The shanty request board: "WHAT SHALL WE DO WITH THE SLIGHTLY DAMP SAILOR", "HAUL AWAY (GENTLY, MIND THE TEAPOT)", and, in a much bigger hand, "ANYTHING BUT THE ONE ABOUT THE KRAKEN. HE IS IN THE ROOM."'] });
    var hr = wallRect('R', THEARTH.u0 - 8, THEARTH.u0 + THEARTH.w + 8, 0, 64);
    art.statics.push({ id: 'tav-hearth', x: hr.x, y: hr.y, w: hr.w, h: hr.h, texts: ['The hearth. A pot of chowder has been simmering since the tavern opened. Nobody knows when that was. The chowder knows.'] });
    var dr = wallRect('L', TDOOR.u0 - 2, TDOOR.u0 + TDOOR.w + 2, 0, 56);
    art.statics.unshift({ id: 'tavern-door', x: dr.x, y: dr.y, w: dr.w, h: dr.h, stop: true, fn: leaveTo('pirate-tavern', 'Out into the sea air. Behind you someone starts the kraken song anyway.', 'L', TDOOR.u0 + 12, 62) });
    var pr = wallRect('R', 20, 80, 52, 78); art.statics.push({ id: 'portholes', x: pr.x, y: pr.y, w: pr.w, h: pr.h, texts: ['Portholes, salvaged from the wrecks in the bay. One still has a tiny brass plate: "THE OPTIMIST".', 'Through the round glass: water, a broken mast, and a gull in an eyepatch who seems to be keeping score.'] });
    var bar = boxRect(TBAR.x0, TBAR.y0, TBAR.x1, TBAR.y1, 0, 19, 0); art.statics.push({ id: 'bar', x: bar.x, y: bar.y, w: bar.w, h: bar.h, texts: ['The bar of the Crooked Cutlass, made from the side of a ship called the "Never Again". It has been again, several times.', 'A sign on the bar: "NO SWORD FIGHTS ON THE COUNTER. USE THE FLOOR LIKE CIVILISED PIRATES."'] });
    var wr = wallRect('L', 78, 96, 58, 80); art.statics.push({ id: 'wanted', x: wr.x, y: wr.y, w: wr.w, h: wr.h, texts: ['WANTED: "Whoever keeps putting tea leaves in the cannons." Reward: a biscuit. The drawing looks a lot like a lion in a scarf.'] });
    L.finishKit(K);
    TAV = art; return art;
  }
  var COOKIE = { id: 'cookie-flint', name: 'Cookie Flint', role: 'Cook of the Crooked Cutlass' };
  var COOKIE_LINES = ['Cookie Flint points a ladle at you like a cutlass. "Chowder or grog? Wrong answer is \'neither\'."', '"Secret ingredient?" Cookie taps the ladle on the pot. "More chowder."', 'Cookie: "No fighting on my bar. Fighting on the floor is fine. Fighting the chowder is not recommended."', 'Cookie: "The Duchess? Lovely woman. Damp handshake. Tips in socks."', '"Duel day," sighs Cookie, "means sock day. They land in my chowder. Every. Single. Time."'];   // v21: banter about the Slightly Damp Duchess
  var TARB = { id: 'old-tarbeard', name: 'Old Tarbeard', role: 'Retired pirate, map dealer' };
  var TARB_LINES = ['Old Tarbeard, red in the face, arm locked with an octopus: "I\'m... letting him... win... it\'s... good... for morale..."', '"Want a treasure map?" wheezes Tarbeard, mid-wrestle. "Very rare. All of the same rock. Very rare rock."', '"Bet on the duel?" grunts Tarbeard, still wrestling. "I bet on both ships. Every time. Cannot lose. Cannot win either."'];
  var GIL = { id: 'gil-barnacle', name: 'Gil Barnacle', role: 'Deckhand on shore leave' };
  var GIL_LINES = ['Gil Barnacle raises a mug: "To the Captain! And to his scarf! And to the cat on the flag!"', '"Shore leave," Gil sighs happily. "Two whole days of not being splashed."', '"To the Captain!" Gil raises his mug. "And to the Duchess, who is WRONG about everything!" A pause. "Lovely hat, though."', 'Gil leans in: "Between us? The Duchess and the Captain have tea together every Sunday. Do not tell either of them I said."'];
  function marlaTav(t) { return t >= 0.8 || t < 0.1; }
  function pipTav(t) { return t >= 0.82 || t < 0.15; }
  // v21.1: who is in the tavern comes from the crew's own day on the isle (js/pirate-life.js), so nobody is in two places at once
  function crewIn(id, door, fb) { return function (t) { var Lf = GW.Pirate && GW.Pirate.life, r = null; try { r = Lf && Lf.presence ? Lf.presence(id, door, t) : null; } catch (e) { r = null; } return r == null ? (fb ? fb(t) : true) : r; }; }
  var cookieTav = crewIn('cookie-flint', 'tavern-door'), tarbTav = crewIn('old-tarbeard', 'tavern-door'), marlaIn = crewIn('bosun-marla', 'tavern-door', marlaTav), pipIn = crewIn('pip-scuttle', 'tavern-door', pipTav);
  var TDOOR_AT = [0.45, (TDOOR.u0 + TDOOR.w / 2) / 16];       // just inside the tavern door: everyone comes in and goes out this way
  GW.Interior.addRoom(roomDef({
    key: 'pirate-tavern', geom: GEOM_TAV, title: 'The Crooked Cutlass', sub: 'Smugglers welcome · swords at the door', subClosed: 'Rowdy · it is always rowdy',
    paint: paintTav, overlays: winOverlays(GEOM_TAV, PORTS, 77),
    closed: function () { return false; },
    windowLine: function () { return 'Water, wrecks and a gull keeping score.'; },
    extraPeople: staticPeople([{ id: 'cookie-flint', name: COOKIE.name, role: COOKIE.role, present: cookieTav, act: 'Behind the bar' }, { id: 'old-tarbeard', name: TARB.name, role: TARB.role, present: tarbTav, act: 'Arm-wrestling an octopus (day three)' }, { id: 'gil-barnacle', name: GIL.name, role: GIL.role, present: function (t) { return t >= 0.4 && t < 0.97; }, act: 'Toasting everything' }, { id: 'bosun-marla', name: MARLA.name, role: MARLA.role, present: marlaIn, act: 'Reading tide tables over grog' }, { id: 'pip-scuttle', name: PIP.name, role: PIP.role, present: pipIn, act: 'Pacing between the hearth and the table' }]),
    build: function (sc, art) {
      ambience(sc, 'pirate-tavern');
      var A = sc.A, T0 = 'gwi-ptav-', cr = L.crisp, st = sc.pir = { t: 0, actors: [] };
      cr(sc, T0 + 'bar', art.barPiece); var bd = 100 + (TBAR.x1 + TBAR.y1) * 10;
      A(sc.add.image(0, 0, T0 + 'bar').setOrigin(0, 0).setDepth(bd));
      st.boxes = [{ x0: TBAR.x0, y0: TBAR.y0, x1: TBAR.x1, y1: TBAR.y1, d: bd }];
      sc.frames(cr(sc, T0 + 'octo', art.octoTex), 3, 30, 26);
      st.octo = A(sc.add.image(art.armTop[0] + 12, art.armTop[1] + 4, T0 + 'octo', 'f0').setOrigin(0.5, 1).setDepth(100 + (ARM.x + ARM.y) * 10 + 2));
      // Cookie: a fixed lane behind the bar, ping-pong over three stops
      var cookieStops = TSTOPS.map(function (s) { return { x: TLANE, y: s.y, face: 'right', dwell: [3000, 5500], act: s.act }; });
      st.actors.push(makeActor(sc, { id: 'cookie-flint', name: COOKIE.name, role: COOKIE.role, lines: COOKIE_LINES, stops: cookieStops, pingpong: true, speed: 0.9, present: cookieTav, door: { at: TDOOR_AT, from: 2, via: [[1.25, 4.8], [1.7, 5.4], [1.35, 6.3]] }, chatter: ['"Chowder\'s up!"', '"Who ordered the grog with a tiny umbrella?"', '"Is that a SOCK in the chowder?"'] }));
      st.actors.push(makeActor(sc, { id: 'old-tarbeard', name: TARB.name, role: TARB.role, lines: TARB_LINES, present: tarbTav, door: { at: TDOOR_AT, from: 0, via: [[5.2, 6.3]] }, stops: [{ x: ARM.x - 0.8, y: ARM.y + 0.35, anim: 'sit', dwell: [9e9, 9e9], act: 'Arm-wrestling an octopus (day three)' }], chatter: ['"Nnnngh!"', '"Best of... nine hundred?"'] }));
      st.actors.push(makeActor(sc, { id: 'gil-barnacle', name: GIL.name, role: GIL.role, lines: GIL_LINES, present: function (t) { return t >= 0.4 && t < 0.97; }, door: { at: TDOOR_AT, from: 1, via: [[4.4, 5.6]] },
        stops: [{ x: TABLE2.x + 0.9, y: TABLE2.y + 0.3, anim: 'sit', dwell: [8000, 14000], act: 'Toasting everything' }, { x: 5.6, y: 3.3 }, { x: 3.4, y: 3.3, face: 'left', dwell: [3000, 5000], act: 'Ordering another ginger grog' }, { x: 5.0, y: 2.9 }], chatter: ['"To the Captain!"', '"To the octopus!"'] }));
      st.actors.push(makeActor(sc, { id: 'bosun-marla', name: MARLA.name, role: MARLA.role, lines: MARLA_LINES, present: marlaIn, door: { at: TDOOR_AT, from: 0, via: [[7.5, 6.9]] },
        stops: [{ x: TABLE3.x - 0.8, y: TABLE3.y + 0.4, anim: 'sit', dwell: [9e9, 9e9], act: 'Reading tide tables over grog' }] }));
      st.actors.push(makeActor(sc, { id: 'pip-scuttle', name: PIP.name, role: PIP.role, lines: ['"I\'m not tired!" says Pip, yawning so wide a moth nearly flies in.', 'Pip: "Did you know the octopus has three hearts? That\'s why he never gives up."', 'Pip: "Puddle on the Duchess owes me a biscuit. Or I owe her one. There was a bucket involved. It is complicated."'], present: pipIn, door: { at: TDOOR_AT, from: 0, via: [[8.8, 5.2], [7.8, 6.6]] },
        stops: [{ x: TABLE3.x + 0.6, y: TABLE3.y - 0.95, face: 'down', dwell: [4000, 7000], act: 'Telling Marla about the octopus\'s hearts' }, { x: 9.3, y: 3.6 }, { x: 9.1, y: 1.6, face: 'up', dwell: [4000, 6000], act: 'Warming hands at the hearth' }, { x: 9.6, y: 3.8 }], chatter: ['"Three hearts!"', '"Is it morning yet?"'] }));
      actorHit(sc, st.actors);
      sc.dyn.push(function (ax, ay) { var o = st.octo; if (Math.abs(ax - o.x) < 13 && ay > o.y - 24 && ay < o.y + 1) return { kind: 'static', s: { x: o.x - 13, y: o.y - 24, w: 26, h: 24, kind: 'velda', texts: ['The octopus gives you a polite wave with a spare arm. On its evenings off from the wrecks in the bay, it comes here to win at things.', 'The octopus taps a sign it is holding: "UNDEFEATED. 812 - 0. (Tarbeard: 0.)"'], fn: function () { L.sight('wreck-octopus'); } } }; return null; });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.pir; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt; st.actors.forEach(function (a) { tickActor(sc, a, dt, t, time, st.boxes); });
      st.octo.setFrame('f' + (Math.floor(time / 380) % 3));
    }
  }));

  // =================================================================== 4. SALTFANG GROTTO (the treasure cave)
  var GEOM_CAVE = { nx: 10, ny: 8, wh: 132 };
  var MOUTH = { wall: 'L', u0: 92, w: 30, v0: 0, h: 64, shape: 'arch', pano: { hz: 0.45, wrecks: [0.3, 0.75], moonX: 0.5, sunX: 0.5 } };
  var BELL = { x: 2.2, y: 3.2 }, SKULL = { x: 6.6, y: 5.6 }, CHEST = { x: 8.2, y: 1.2 }, PCARVE = { u0: 36, w: 26 }, ECHO = { u0: 120, w: 22 };
  DOORS['pirate-cave'] = [[0.1, (MOUTH.u0 + MOUTH.w / 2) / 16]];
  var CAVE = null;
  function caveFloor(ix, iy, x, y) {
    var c = ['#4a4250', '#544a58', '#3e3846', '#5a5060'][((Math.floor(ix * 2.3) * 7 + Math.floor(iy * 2.9) * 3) & 3)];
    if (((x * 7 + y * 11) % 13) === 0) c = '#6a6070';
    [[4.6, 3.0, 1.3, 0.8], [2.6, 6.4, 0.9, 0.6], [8.6, 5.0, 0.8, 0.5]].forEach(function (pl) {
      var dx = (ix - pl[0]) / pl[2], dy = (iy - pl[1]) / pl[3], r = dx * dx + dy * dy;
      if (r < 1) c = r > 0.8 ? '#2a6a6a' : (((x + y * 3) % 7) === 0 ? '#9ff0e0' : mix('#3ac0b0', '#1a7a80', r));
    });
    var dg = (ix - CHEST.x) / 1.4, dh = (iy - CHEST.y) / 1.0; if (dg * dg + dh * dh < 1) c = ((x + y) & 1) ? '#e8b84a' : '#c8902a';
    return c;
  }
  function paintCave() {
    L.setGeom(GEOM_CAVE);
    if (CAVE && !CAVE._freed) return CAVE;
    var G = L.G(), WH = G.WH, i;
    function wallPaint(F, D, len, lit, r2) {
      for (var v = 0; v < WH; v += 2) for (var u = 0; u < len; u += 2) { var n = Math.sin(u * 0.07 + v * 0.045) + Math.sin(u * 0.17 - v * 0.11 + 2) * 0.55 + Math.sin(u * 0.41 + v * 0.29) * 0.25 + r2() * 0.18; F(u, v, 2, 2, D(n > 1.0 ? '#685e72' : n > 0.35 ? '#524a5e' : n > -0.35 ? '#443c50' : n > -1.0 ? '#383242' : '#2c2634')); }
      for (v = 18; v < WH; v += 26) F(0, v, len, 1, D('#5a5266'));
      for (i = 0; i < len / 9; i++) { var su = r2() * len | 0, sl = 6 + (r2() * 18 | 0); for (var k = 0; k < sl; k++) F(su + (k > sl - 4 ? 1 : 0), WH - 1 - k, k > sl - 4 ? 1 : 3, 1, D(k < 3 ? '#2a2430' : '#5e566a')); }      // stalactites
      for (i = 0; i < len / 14; i++) { var mu = r2() * len | 0, mv = 10 + (r2() * (WH - 30) | 0); F(mu, mv, 2, 6 + (r2() * 10 | 0), D('#3a6a4a')); }                                                      // drips of moss
      for (i = 0; i < len / 6; i++) F(r2() * len | 0, r2() * WH | 0, 1, 1, D('#8ff0e0'));                                                                                                     // glints
      if (lit) {
        var c = PCARVE; F(c.u0 - 3, 36, c.w + 6, 40, D('#2e2836')); F(c.u0 - 2, 37, c.w + 4, 38, D('#5e566a'));
        var bird = ['......aaa.......', '.....abbba......', '....abbcbba.....', '...dddbbbbba....', '..ddd.abbbba....', '......abbbbba...', '.....abbbbbba...', '.....abbbbbbba..', '......abbbbbba..', '......abbbbba...', '.......abbba....', '........aba.....', '.......ab.ba....', '......aa...aa...'];
        bird.forEach(function (row, ry) { for (var rx = 0; rx < row.length; rx++) { var ch = row[rx]; if (ch === '.') continue; F(c.u0 + 5 + rx, 72 - ry * 2, 1, 2, D(ch === 'a' ? '#2a2430' : ch === 'c' ? '#8ff0e0' : ch === 'd' ? '#9a90a8' : '#8a8098')); } });
        F(c.u0 - 1, 40, c.w + 2, 2, D('#7a7088'));
        var e = ECHO; archF(F, e.u0 - 2, e.w + 4, 30, 30, D('#2a2430')); archF(F, e.u0, e.w, 32, 26, D('#0c0810'));
      } else {
        var m = MOUTH; archF(F, m.u0 - 4, m.w + 8, 0, m.h + 6, D('#2a2430')); archF(F, m.u0 - 2, m.w + 4, 0, m.h + 3, D('#5e566a')); archF(F, m.u0, m.w, 0, m.h, D('#1a2a3a'));
      }
      return null;
    }
    var K = L.roomKit({ seed: 911, noWindow: true, door: { none: true, u0: 400 }, floorFn: caveFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art;
    function plaqueAt(wall, u, v, lines, ink, bg) { var cv = plaqueCanvas(lines, ink, bg), p = wpf(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('R', ECHO.u0 + ECHO.w / 2, 70, ['ECHO', 'BE POLITE'], '#f4ecd8', '#3a2a2a', '#6a5a4a');
    // glowing pools (glow layer) and some driftwood, crates and oars
    [[4.6, 3.0, 40], [2.6, 6.4, 26], [8.6, 5.0, 22]].forEach(function (pl) { var p = P(pl[0], pl[1], 0); halo(mg, p[0], p[1], pl[2], '#5affe0', 0.45); });
    isoBoxOn(g, 0.2, 0.3, 1.0, 1.1, 0, 12, '#a8844a', '#8a6a3a', '#6a4a28'); isoBoxOn(g, 1.1, 0.25, 1.7, 0.85, 0, 9, '#b8945a', '#9a7a48', '#6a4a28');
    var lt = wpf('R', 20, 74); line(g, lt[0], lt[1] - 10, lt[0], lt[1], IRON[2]); lanternOn(g, gg, lt[0], lt[1], true);
    var lt2 = wpf('L', 40, 74); line(g, lt2[0], lt2[1] - 10, lt2[0], lt2[1], IRON[2]); lanternOn(g, gg, lt2[0], lt2[1], true);
    // the bell on its driftwood frame (bell itself is a sprite so it can swing)
    shadowOn(g, BELL.x, BELL.y, 16, 6);
    var b0 = P(BELL.x - 0.5, BELL.y + 0.1, 0), b1 = P(BELL.x + 0.5, BELL.y - 0.1, 0);
    R(g, b0[0] - 1, b0[1] - 40, 3, 40, '#8a6a4a'); R(g, b1[0] - 1, b1[1] - 40, 3, 40, '#8a6a4a'); line(g, b0[0], b0[1] - 40, b1[0], b1[1] - 40, '#a8845a'); line(g, b0[0], b0[1] - 41, b1[0], b1[1] - 41, '#6a4a2a');
    art.bellAt = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 - 39];
    var BC = mk(20 * 3, 20); [-1, 0, 1].forEach(function (sw, f) { var ox = f * 20 + 10, q = BC.g;
      for (var y = 0; y < 14; y++) { var w = 3 + Math.round(y * 0.45) + (y > 11 ? 1 : 0), x = ox + Math.round(sw * y * 0.25); R(q, x - w - 1, y + 3, w * 2 + 2, 1, OUT); R(q, x - w, y + 3, w * 2, 1, y > 11 ? GOLDD : y < 3 ? GOLDH : GOLD); R(q, x - w, y + 3, 1, 1, GOLDH); }
      R(q, ox - 1, 0, 3, 3, IRON[1]); R(q, ox + Math.round(sw * 4) - 1, 17, 3, 3, IRON[2]); });
    art.bellTex = BC.c;
    // the skull rock: clearly a rock, with two puddles and a crack that is smiling
    shadowOn(g, SKULL.x, SKULL.y, 18, 7);
    var sk = P(SKULL.x, SKULL.y, 0); ell(g, sk[0], sk[1] - 10, 16, 11, OUT); ell(g, sk[0], sk[1] - 10, 15, 10, '#8a8090'); ell(g, sk[0] - 3, sk[1] - 14, 9, 5, '#a89eb0');
    ell(g, sk[0] - 6, sk[1] - 10, 4, 3, '#1a4a5a'); ell(g, sk[0] + 6, sk[1] - 10, 4, 3, '#1a4a5a'); R(g, sk[0] - 7, sk[1] - 11, 2, 1, '#8ff0e0'); R(g, sk[0] + 5, sk[1] - 11, 2, 1, '#8ff0e0');
    for (i = -6; i <= 6; i++) R(g, sk[0] + i, sk[1] - 4 + Math.round(Math.abs(i) * -0.25), 1, 1, '#4a4250');
    for (i = -4; i <= 4; i += 2) R(g, sk[0] + i, sk[1] - 5, 1, 2, '#4a4250');
    art.skullAt = [sk[0], sk[1] - 22];
    // the chest on its heap of coins (the lid is a sprite: shut or open)
    shadowOn(g, CHEST.x, CHEST.y, 18, 7);
    isoBoxOn(g, CHEST.x - 0.55, CHEST.y - 0.35, CHEST.x + 0.55, CHEST.y + 0.35, 0, 12, '#7a4a2a', '#8a5a3a', '#6a4026');
    var cf = P(CHEST.x, CHEST.y + 0.35, 6); R(g, cf[0] - 9, cf[1] - 3, 2, 8, GOLDD); R(g, cf[0] + 7, cf[1] + 4, 2, 8, GOLDD); R(g, cf[0] - 2, cf[1] - 1, 4, 5, GOLD); R(g, cf[0] - 1, cf[1] + 1, 2, 2, OUT);
    var top0 = P(CHEST.x - 0.55, CHEST.y - 0.35, 12), top1 = P(CHEST.x + 0.55, CHEST.y + 0.35, 12);
    art.chestTop = [Math.round((top0[0] + top1[0]) / 2), Math.round((top0[1] + top1[1]) / 2)];
    var LC = mk(40 * 2, 30); [0, 1].forEach(function (f) { var ox = f * 40 + 20, q = LC.g;
      if (!f) { ell(q, ox, 22, 17, 7, OUT); ell(q, ox, 21, 16, 6, '#9a6a3a'); ell(q, ox, 19, 15, 4, '#b88250'); R(q, ox - 16, 21, 32, 2, GOLDD); for (var k = -12; k <= 12; k += 8) R(q, ox + k, 16, 2, 7, GOLDD); }
      else { R(q, ox - 15, 2, 30, 16, OUT); R(q, ox - 14, 3, 28, 14, '#8a5a3a'); R(q, ox - 14, 3, 28, 2, '#b88250'); R(q, ox - 14, 15, 28, 2, GOLDD); ell(q, ox, 25, 15, 5, '#ffe27a'); ell(q, ox, 25, 11, 3, '#fff6c0'); for (k = 0; k < 8; k++) R(q, ox - 12 + k * 3, 22 + (k % 3), 2, 2, k % 2 ? GOLD : '#e8f4fc'); }
    });
    art.lidTex = LC.c;
    // ---- statics: the mouth (exit), the parrot carving, the echo hole, the markers
    var mz = wallRect('L', MOUTH.u0 - 2, MOUTH.u0 + MOUTH.w + 2, 0, MOUTH.h + 2);
    art.statics.unshift({ id: 'cave-door-mouth', x: mz.x, y: mz.y, w: mz.w, h: mz.h, stop: true, fn: leaveTo('pirate-cave', 'Back out into the light. Your own echo says goodbye a little late.', 'L', MOUTH.u0 + 15, 70) });
    var ez = wallRect('R', ECHO.u0 - 3, ECHO.u0 + ECHO.w + 3, 30, 74);
    var ee = wpf('R', ECHO.u0 + ECHO.w / 2, 48); art.eggs['pir-cave-echo'] = { sx: ee[0], sy: ee[1] };
    art.statics.push({ id: 'echo-hole', egg: 'pir-cave-echo', x: ez.x, y: ez.y, w: ez.w, h: ez.h,
      texts: ['You call "HELLO!" into the hole. The echo calls back: "Hello! ...hello. ...oh, it\'s you. ...Wipe your feet."'] });
    L.finishKit(K);
    CAVE = art; return art;
  }
  var BAD = ['The echo sighs: "No, no, no. Read the map. Bell, bird, grin." The marks go dark again.', 'A drip lands on your nose. The marks fade. The echo snorts: "In ORDER, please."', 'Somewhere deep in the rock, something says "tsk." The marks go out.'];
  GW.Interior.addRoom(roomDef({
    key: 'pirate-cave', geom: GEOM_CAVE, title: 'Saltfang Grotto', sub: 'Mind the drips · mind the echo', subClosed: 'Mind the drips · mind the echo',
    paint: paintCave, overlays: winOverlays(GEOM_CAVE, [MOUTH], 91),
    closed: function () { return false; },
    build: function (sc, art) {
      ambience(sc, 'pirate-cave');
      var A = sc.A, T0 = 'gwi-pcave-', cr = L.crisp, st = sc.pir = { t: 0, step: 0, swing: 0, open: GW.PirateTreasure.solved(), marks: [], openT: 0 };
      sc.applyLight = function (t) {
        var N = L.nightOf(t);
        sc.pDay.setAlpha(1 - N.night); sc.pDusk.setAlpha(Math.min(1, N.dusk * 1.3) * (1 - N.night)); sc.pNight.setAlpha(N.night);
        sc.roomShade.setAlpha(0.18 + 0.14 * N.night); sc.shaft.setAlpha(0); sc.glow.setAlpha(0.85); sc.magic.setAlpha(0.75 + 0.2 * Math.sin(sc.age / 700));
        if (sc.title) { sc.title.setVisible(sc.titleMode !== 'none'); sc.titleNight.setVisible(false); }
      };
      sc.frames(cr(sc, T0 + 'bell', art.bellTex), 3, 20, 20); sc.frames(cr(sc, T0 + 'lid', art.lidTex), 2, 40, 30);
      st.bell = A(sc.add.image(art.bellAt[0], art.bellAt[1], T0 + 'bell', 'f1').setOrigin(0.5, 0).setDepth(100 + (BELL.x + BELL.y) * 10));
      st.lid = A(sc.add.image(art.chestTop[0], art.chestTop[1] + 4, T0 + 'lid', st.open ? 'f1' : 'f0').setOrigin(0.5, 1).setDepth(100 + (CHEST.x + CHEST.y) * 10 + 4));
      var spots = [[art.bellAt[0] + 12, art.bellAt[1] - 4], (function () { var p = wpf('R', PCARVE.u0 + PCARVE.w / 2, 80); return [p[0], p[1]]; })(), [art.skullAt[0], art.skullAt[1] - 2]];
      spots.forEach(function (p) { st.marks.push(A(sc.add.image(p[0], p[1], 'gwi-sparkle', 'f0').setDepth(5420).setAlpha(0))); });
      st.treasure = A(sc.add.image(art.chestTop[0] + 14, art.chestTop[1] - 24, 'gwi-sparkle', 'f0').setDepth(5400).setAlpha(0));
      function press(k, ax, ay) {
        L.sfx('click');
        if (st.open) { sc.say(['The bell rings, deep and slow. The chest is already open. The bell just likes ringing.', 'The carved parrot\'s eyes glint, smug. Job done.', 'The skull rock grins. It has every reason to.'][k], ax, ay, 'parch'); if (k === 0) st.swing = 1600; return; }
        if (k === 0) st.swing = 1600;
        if (k === st.step) {
          st.marks[k].setAlpha(1); st.step++;
          if (st.step < 3) { sc.say(['DONG. The bell\'s note rolls round the cave, and a faint mark glows beside it.', 'The parrot carving\'s stone eyes catch the light. Another mark glows.'][k], ax, ay, 'parch'); return; }
          GW.PirateTreasure.solve(); st.open = true; st.openT = 1; L.sfx('fanfare');
          sc.say('The skull rock\'s grin glows... and with a creak like an old door in a good mood, the chest swings open.', ax, ay, 'parch');
          safe(function () { sc.sparkBurst(art.chestTop[0], art.chestTop[1] - 10); });
          return;
        }
        st.step = 0; st.marks.forEach(function (m) { m.setAlpha(0); });
        sc.say(pick(BAD), ax, ay, 'parch');
      }
      sc.dyn.push(function (ax, ay) {
        var b = st.bell; if (Math.abs(ax - b.x) < 12 && ay > b.y - 4 && ay < b.y + 22) return { kind: 'static', s: { x: b.x - 12, y: b.y - 4, w: 24, h: 26, stop: true, fn: function () { press(0, b.x, b.y - 4); } } };
        var pc = wallRect('R', PCARVE.u0 - 3, PCARVE.u0 + PCARVE.w + 3, 36, 78); if (ax >= pc.x && ay >= pc.y && ax < pc.x + pc.w && ay < pc.y + pc.h) return { kind: 'static', s: { x: pc.x, y: pc.y, w: pc.w, h: pc.h, stop: true, fn: function () { press(1, pc.x + pc.w / 2, pc.y); } } };
        var s = art.skullAt; if (Math.abs(ax - s[0]) < 17 && ay > s[1] && ay < s[1] + 24) return { kind: 'static', s: { x: s[0] - 17, y: s[1], w: 34, h: 24, stop: true, fn: function () { press(2, s[0], s[1]); } } };
        var c = art.chestTop; if (Math.abs(ax - c[0]) < 20 && ay > c[1] - 28 && ay < c[1] + 16) {
          if (st.open) return { kind: 'static', s: { id: 'treasure', egg: 'pir-cave-treasure', x: c[0] - 20, y: c[1] - 28, w: 40, h: 44, texts: ['The treasure! Gold coins, a pearl the size of a plum, and on top, wrapped in a napkin, a very good sandwich. A note: "The real treasure is lunch. Leave the pearl. Take the sandwich. —R."'] } };
          return { kind: 'static', s: { x: c[0] - 20, y: c[1] - 20, w: 40, h: 36, texts: ['The chest is locked tight. Scratched on the lid: "Ask the bell. Ask the bird. Ask the grin."', 'A heavy chest on a heap of coins. The coins are glued down. Someone has tried.'] } };
        }
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.pir; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt; st.swing = Math.max(0, st.swing - dt);
      st.bell.setFrame(st.swing > 0 ? 'f' + [0, 1, 2, 1][Math.floor(time / 140) % 4] : 'f1');
      st.lid.setFrame(st.open ? 'f1' : 'f0');
      var found = false; try { found = !!(L.S && L.S.eggDone && L.S.eggDone['pir-cave-treasure']); } catch (e) { /* no state */ }
      st.treasure.setAlpha(st.open ? (found ? 0.15 : 0.6 + 0.4 * Math.sin(st.t / 220)) : 0);
      if (st.open) st.marks.forEach(function (m, i) { m.setAlpha(0.5 + 0.3 * Math.sin(st.t / 400 + i)); });
    }
  }));

  // =================================================================== 5. THE LIGHTHOUSE OF LIES
  var GEOM_LIES = { nx: 7, ny: 7, wh: 150 };
  var LWIN = { wall: 'R', u0: 52, w: 28, v0: 50, h: 60, shape: 'arch', pano: { hz: 0.55, wrecks: [0.25, 0.7], moonX: 0.25 } };
  LWIN.frame = function (g, WH) { R(g, LWIN.u0 + 14, WH - LWIN.v0 - LWIN.h, 2, LWIN.h, '#5a5a4a'); R(g, LWIN.u0, WH - LWIN.v0 - 30, LWIN.w, 2, '#5a5a4a'); };
  var LDOOR = { u0: 72, w: 24 }, LAMP = { x: 3.4, y: 2.8 }, CRANK = { u0: 24, w: 20 }, LDESK = { x0: 5.0, y0: 0.3, x1: 6.7, y1: 1.2 }, STAIR = { x: 0.95, y: 0.95 };
  OBST['pirate-lighthouse'] = [{ kind: 'circle', x: LAMP.x, y: LAMP.y, r: 0.7 }, { kind: 'rect', x0: LDESK.x0, y0: LDESK.y0, x1: LDESK.x1, y1: LDESK.y1 }, { kind: 'circle', x: STAIR.x, y: STAIR.y, r: 0.85 }, { kind: 'rect', x0: 5.9, y0: 5.2, x1: 6.8, y1: 6.6 }];
  DOORS['pirate-lighthouse'] = [[0.1, (LDOOR.u0 + LDOOR.w / 2) / 16], [STAIR.x, STAIR.y]];
  var LIES = null;
  function liesFloor(ix, iy, x, y) {
    var dx = (ix - 3.4) / 2.6, dy = (iy - 3.6) / 2.4, rr = Math.sqrt(dx * dx + dy * dy);
    var row = Math.floor((ix + iy) / 0.45), fv = (ix + iy) / 0.45 - row, c = ['#9a8a74', '#8a7a64', '#a69680'][row % 3];
    if (fv < 0.12) c = '#4a3e34'; if (((x * 5 + y * 9) % 15) === 0) c = mix(c, '#5a4a3a', 0.4);
    if (rr < 1 && rr > 0.8) c = ((x + y) & 1) ? '#3a5a8a' : '#2a4a7a'; else if (rr < 0.8 && rr > 0.74) c = '#e8e0d0';
    return c;
  }
  function paintLies() {
    L.setGeom(GEOM_LIES);
    if (LIES && !LIES._freed) return LIES;
    var G = L.G(), WH = G.WH, i;
    function wallPaint(F, D, len, lit, r2) {
      F(0, 0, len, WH, D('#e8e0d0'));
      for (var u = 0; u < len; u += 8) { var tilt = Math.round((u / len - 0.5) * 6); for (var v = 0; v < WH; v += 2) F(u + Math.round(tilt * v / WH), v, 1, 2, D('#a89c88')); }
      for (i = 0; i < len * WH / 70; i++) { var pu = r2() * len | 0, pv = r2() * WH | 0; F(pu, pv, 3 + (r2() * 6 | 0), 2, D(r2() < 0.5 ? '#8a7a64' : '#c8bca8')); }        // peeling whitewash
      F(0, 0, len, 18, D('#c85a4a')); F(0, 18, len, 2, D('#8a3a2a')); for (u = 0; u < len; u += 10) F(u, 0, 1, 18, D('#a84a3a'));
      F(0, WH - 6, len, 6, D('#5a4a3a'));
      if (lit) {
        archF(F, LWIN.u0 - 4, LWIN.w + 8, LWIN.v0 - 3, LWIN.h + 7, D('#5a4a3a')); archF(F, LWIN.u0 - 2, LWIN.w + 4, LWIN.v0 - 1, LWIN.h + 3, D('#c8bca8')); archF(F, LWIN.u0, LWIN.w, LWIN.v0, LWIN.h, D('#0c1a2a'));
        var c = CRANK; F(c.u0 - 2, 34, c.w + 4, 30, D('#4a3e34')); F(c.u0, 36, c.w, 26, D('#6a5a4a'));
        // the tally board: LURED 7 / SORRY 7
        F(84, 52, 26, 50, D('#3a2a1e')); F(85, 53, 24, 48, D('#2a3a2a'));
        for (i = 0; i < 7; i++) F(89 + i * 2 + (i > 4 ? 2 : 0), 80, 1, 7, D('#f4ecd8')); F(88, 83, 11, 1, D('#f4ecd8'));
        for (i = 0; i < 7; i++) F(89 + i * 2 + (i > 4 ? 2 : 0), 58, 1, 7, D('#f8c8a0')); F(88, 61, 11, 1, D('#f8c8a0'));
      } else {
        var d = LDOOR; archF(F, d.u0 - 3, d.w + 6, 0, 54, D('#5a4a3a')); archF(F, d.u0, d.w, 0, 48, D('#7a5a3a'));
        for (i = d.u0 + 3; i < d.u0 + d.w - 1; i += 4) F(i, 2, 1, 42, D('#5a3e28')); F(d.u0, 12, d.w, 3, D(IRON[1])); F(d.u0, 32, d.w, 3, D(IRON[1])); F(d.u0 + 4, 22, 2, 3, D(GOLD));
        // a shelf of "WARNING" signs that were never put up, and a stack of apology letters
        F(30, 80, 40, 3, D(WOOD)); F(30, 79, 40, 1, D(WOODH)); for (i = 0; i < 4; i++) { F(32 + i * 9, 83, 8, 12, D('#f4e8a8')); F(33 + i * 9, 87, 6, 1, D('#c83a3a')); F(33 + i * 9, 90, 6, 1, D('#c83a3a')); }
      }
      return null;
    }
    var K = L.roomKit({ seed: 1201, noWindow: true, door: { none: true, u0: 400 }, floorFn: liesFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art;
    function plaqueAt(wall, u, v, lines, ink, bg) { var cv = plaqueCanvas(lines, ink, bg), p = wpf(wall, u, v); g.drawImage(cv, Math.round(p[0] - cv.width / 2), Math.round(p[1] - cv.height / 2)); }
    plaqueAt('R', 97, 94, ['LURED'], '#f4ecd8', '#2a3a2a', '#3a2a1e');
    plaqueAt('R', 97, 72, ['SORRY'], '#f8c8a0', '#2a3a2a', '#3a2a1e');
    plaqueAt('L', LDOOR.u0 + LDOOR.w / 2, 60, ['OUT'], GOLDH);
    plaqueAt('L', 50, 102, ['WARNINGS'], '#2a1a14', '#f4e8a8');
    // the iron spiral stair in the back corner (up to the gallery; it is all lies up there too)
    shadowOn(g, STAIR.x, STAIR.y, 18, 8);
    var sb = P(STAIR.x, STAIR.y, 0); R(g, sb[0] - 2, sb[1] - WH - 10, 4, WH + 10, IRON[2]); R(g, sb[0] - 1, sb[1] - WH - 10, 1, WH + 10, IRON[0]);
    for (i = 0; i < 14; i++) { var an = i * 0.9, sy = sb[1] - 6 - i * 10, sx = sb[0] + Math.cos(an) * 14; ell(g, (sb[0] + sx) / 2, sy, 9, 2, OUT); ell(g, (sb[0] + sx) / 2, sy - 1, 8, 1, IRON[1]); }
    // the lamp: a fat old lantern on a stand, a painted moon propped in front of it
    shadowOn(g, LAMP.x, LAMP.y, 20, 8);
    var lb = P(LAMP.x, LAMP.y, 0); R(g, lb[0] - 8, lb[1] - 4, 16, 4, IRON[2]); R(g, lb[0] - 2, lb[1] - 40, 4, 36, IRON[1]);
    R(g, lb[0] - 12, lb[1] - 66, 24, 28, OUT); R(g, lb[0] - 11, lb[1] - 65, 22, 26, '#c8a040'); R(g, lb[0] - 9, lb[1] - 62, 18, 20, '#fff2b0'); R(g, lb[0] - 1, lb[1] - 62, 2, 20, '#c8a040');
    poly(g, [[lb[0] - 14, lb[1] - 66], [lb[0] + 14, lb[1] - 66], [lb[0], lb[1] - 78]], '#8a3a2a'); R(g, lb[0] - 1, lb[1] - 82, 3, 4, IRON[2]);
    halo(gg, lb[0], lb[1] - 52, 50, '#ffd070', 0.6); halo(mg, lb[0], lb[1] - 52, 22, '#fff2b0', 0.5);
    art.flames.push([lb[0], lb[1] - 46]);
    var mn = P(LAMP.x + 0.55, LAMP.y + 0.55, 0);
    line(g, mn[0] - 6, mn[1], mn[0] - 2, mn[1] - 30, WOODD); line(g, mn[0] + 6, mn[1], mn[0] + 2, mn[1] - 30, WOODD);
    ell(g, mn[0], mn[1] - 30, 13, 13, OUT); ell(g, mn[0], mn[1] - 30, 12, 12, '#f4ecc8'); ell(g, mn[0] - 4, mn[1] - 34, 3, 3, '#d8cca0'); ell(g, mn[0] + 4, mn[1] - 26, 2, 2, '#d8cca0'); ell(g, mn[0] + 5, mn[1] - 35, 1, 1, '#d8cca0');
    R(g, mn[0] - 3, mn[1] - 31, 1, 1, '#3a2a2a'); R(g, mn[0] + 3, mn[1] - 31, 1, 1, '#3a2a2a'); R(g, mn[0] - 2, mn[1] - 27, 5, 1, '#3a2a2a');
    var mz = { x: mn[0] - 14, y: mn[1] - 44, w: 28, h: 44 };
    art.eggs['pir-lies-painted-moon'] = { sx: mn[0] + 14, sy: mn[1] - 44 };
    art.statics.push({ id: 'painted-moon', egg: 'pir-lies-painted-moon', x: mz.x, y: mz.y, w: mz.w, h: mz.h,
      texts: ['The "lighthouse lamp" is an old lantern behind a round board painted to look like the moon. Ships steer by the moon. The moon, here, is a liar. It does have a very sweet smile.'] });
    var lz = { x: lb[0] - 14, y: lb[1] - 84, w: 28, h: 38 };
    art.statics.push({ id: 'lamp', x: lz.x, y: lz.y, w: lz.w, h: lz.h, texts: ['The lantern. It is much too small for a real lighthouse. With the moon board in front, from the sea, it looks just like a safe harbour. It is not.'] });
    // the crank (its handle is a sprite that turns)
    var ck = wpf('R', CRANK.u0 + CRANK.w / 2, 48); art.crankAt = ck;
    ell(g, ck[0], ck[1], 9, 9, OUT); ell(g, ck[0], ck[1], 8, 8, IRON[1]); for (i = 0; i < 10; i++) { var a2 = i / 10 * Math.PI * 2; R(g, Math.round(ck[0] + Math.cos(a2) * 9) - 1, Math.round(ck[1] + Math.sin(a2) * 9) - 1, 2, 2, IRON[1]); }
    ell(g, ck[0], ck[1], 2, 2, IRON[2]);
    var CK = mk(24 * 4, 24); for (i = 0; i < 4; i++) { var a3 = i * Math.PI / 2 + 0.4, ox = i * 24 + 12, hx2 = Math.round(ox + Math.cos(a3) * 8), hy2 = Math.round(12 + Math.sin(a3) * 8); line(CK.g, ox, 12, hx2, hy2, '#c8a040'); line(CK.g, ox + 1, 12, hx2 + 1, hy2, GOLDD); R(CK.g, hx2 - 1, hy2 - 3, 3, 5, '#8a5a3a'); }
    art.crankTex = CK.c;
    var cz = wallRect('R', CRANK.u0 - 2, CRANK.u0 + CRANK.w + 2, 32, 66);
    art.statics.push({ id: 'crank', x: cz.x, y: cz.y, w: cz.w, h: cz.h, fn: function (sc) { if (sc.pir) sc.pir.crank = 2200; },
      texts: ['The crank turns the whole lamp-stand a little, so the beam points at the rocks. A label: "DO NOT TURN." Under it, smaller: "(Unless the Captain says.)" Under that: "(Sorry.)"', 'You give the crank a turn. Wick Shelley winces. "Please don\'t. It\'s pointing the right way now. I mean the wrong way. I mean the... oh, I don\'t know any more."'] });
    // the desk with the logbook (the egg) and a stack of apology letters
    shadowOn(g, 5.85, 0.75, 22, 8);
    isoBoxOn(g, LDESK.x0, LDESK.y0, LDESK.x1, LDESK.y1, 0, 15, '#8a6a4a', '#6a4a30', '#4a3020');
    var lg = P(5.6, 0.75, 15); R(g, lg[0] - 7, lg[1] - 4, 14, 6, OUT); R(g, lg[0] - 6, lg[1] - 3, 6, 4, '#f4ecd8'); R(g, lg[0], lg[1] - 3, 6, 4, '#e8e0c8'); R(g, lg[0] - 1, lg[1] - 4, 2, 6, '#8a3a2a');
    for (i = 0; i < 3; i++) R(g, lg[0] - 5, lg[1] - 2 + i, 4, 1, '#8a7a6a');
    var ap = P(6.35, 0.7, 15); for (i = 0; i < 5; i++) { R(g, ap[0] - 4, ap[1] - 2 - i * 2, 8, 2, OUT); R(g, ap[0] - 3, ap[1] - 2 - i * 2, 6, 1, i % 2 ? '#f4ecd8' : '#f8d8d8'); }
    R(g, ap[0] - 1, ap[1] - 13, 2, 2, '#c83a5a');
    var cnd = P(5.15, 0.5, 15); K.candle(cnd[0], cnd[1], 5, true);
    art.eggs['pir-lies-logbook'] = { sx: lg[0], sy: lg[1] - 12 };
    var lr = boxRect(5.1, 0.4, 6.1, 1.1, 12, 22, 3);
    art.statics.push({ id: 'logbook', egg: 'pir-lies-logbook', x: lr.x, y: lr.y, w: lr.w, h: lr.h,
      texts: ['The keeper\'s logbook: "Ships lured onto the rocks: 7. Ships apologised to: 7. Ships sent a fruit basket: 7. Ships that wrote back: 2 (both very rude)."'] });
    var al = boxRect(6.0, 0.4, 6.7, 1.1, 14, 30, 2); art.statics.push({ id: 'apologies', x: al.x, y: al.y, w: al.w, h: al.h, texts: ['A stack of apology letters, each with a pressed flower. "Dear Captain of the OPTIMIST, I am SO sorry about your boat..."'] });
    // a cot and an anchor-shaped coat stand in the front corner
    shadowOn(g, 6.35, 5.9, 14, 6); isoBoxOn(g, 5.9, 5.2, 6.8, 6.6, 0, 8, '#c8bca8', '#8a7a64', '#6a5a4a'); isoBoxOn(g, 5.95, 5.25, 6.75, 5.6, 8, 12, '#f4ecd8', '#c8bca8', '#a89c88'); isoBoxOn(g, 5.9, 5.75, 6.8, 6.6, 8, 10, '#5a7ab0', '#3a5a8a', '#2a4a7a');
    var stz = { x: sb[0] - 16, y: sb[1] - WH - 10, w: 32, h: WH + 12 };
    art.statics.unshift({ id: 'lies-stair', x: stz.x, y: stz.y, w: stz.w, h: stz.h, texts: ['The spiral stair up to the lamp gallery. A sign on the bottom step: "GALLERY CLOSED. (It\'s just more lies up there. And a draught.)"'] });
    var dz = wallRect('L', LDOOR.u0 - 2, LDOOR.u0 + LDOOR.w + 2, 0, 52);
    art.statics.unshift({ id: 'lies-door', x: dz.x, y: dz.y, w: dz.w, h: dz.h, stop: true, fn: leaveTo('pirate-lighthouse', 'Out onto the spit. The painted moon watches you go, smiling sweetly.', 'L', LDOOR.u0 + 12, 58) });
    var wz = wallRect('R', LWIN.u0 - 3, LWIN.u0 + LWIN.w + 3, LWIN.v0, LWIN.v0 + LWIN.h); art.statics.push({ id: 'lies-window', x: wz.x, y: wz.y, w: wz.w, h: wz.h, texts: ['Below the window: the rocks, and the wrecks on them, sticking up out of the water like a row of very sorry fingers.'] });
    var tz = wallRect('R', 82, 112, 50, 104); art.statics.push({ id: 'tally', x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['Two tally boards: "LURED: 7" and "SORRY: 7". The sorry column is underlined twice.'] });
    var wz2 = wallRect('L', 28, 72, 78, 106); art.statics.push({ id: 'warnings', x: wz2.x, y: wz2.y, w: wz2.w, h: wz2.h, texts: ['A shelf of signs reading "WARNING: ROCKS", painted beautifully and never put up. The Captain said they would "spoil the view."'] });
    L.finishKit(K);
    LIES = art; return art;
  }
  var WICK = { id: 'wick-shelley', name: 'Wick Shelley', role: 'Keeper of the Lighthouse of Lies' };
  var WICK_LINES = ['Wick Shelley wrings his hands. "I know, I know. A lighthouse is meant to keep ships OFF the rocks. The Captain says this one is \'decorative\'."', '"Every time a ship hits the rocks, I write them a letter," Wick says. "And send a fruit basket. The Captain pays for the baskets. He\'s very sorry too. Mostly."', 'Wick: "The moon is painted. The lamp is small. The crank is wrong. I am the only honest thing in this tower, and I am VERY tired."'];
  GW.Interior.addRoom(roomDef({
    key: 'pirate-lighthouse', geom: GEOM_LIES, title: 'The Lighthouse of Lies', sub: 'A beacon of misdirection', subClosed: 'The beam points at the rocks',
    paint: paintLies, overlays: winOverlays(GEOM_LIES, [LWIN], 121),
    closed: function (sc, t) { return nightish(t); },
    windowLine: function () { return 'The rocks, and the sorry row of wrecks on them.'; },
    extraPeople: staticPeople([{ id: 'wick-shelley', name: WICK.name, role: WICK.role, act: 'Writing apology letters' }]),
    build: function (sc, art) {
      ambience(sc, 'lighthouse');
      var A = sc.A, T0 = 'gwi-plies-', cr = L.crisp, st = sc.pir = { t: 0, actors: [], crank: 0, ca: 0 };
      sc.frames(cr(sc, T0 + 'crank', art.crankTex), 4, 24, 24);
      st.crankImg = A(sc.add.image(art.crankAt[0], art.crankAt[1], T0 + 'crank', 'f0').setOrigin(0.5, 0.5).setDepth(102));
      var day = [{ x: 5.6, y: 1.95, face: 'up', dwell: [6000, 10000], act: 'Writing apology letters' }, { x: 4.65, y: 2.95, face: 'left', dwell: [4000, 7000], act: 'Polishing the painted moon (guiltily)' }, { x: 4.6, y: 2.0 }, { x: 2.4, y: 1.8 }, { x: 2.15, y: 1.1, face: 'up', dwell: [3000, 5000], act: 'Staring at the crank, conflicted' }, { x: 3.0, y: 1.6 }, { x: 4.6, y: 1.8 }];
      st.actors.push(makeActor(sc, { id: 'wick-shelley', name: WICK.name, role: WICK.role, lines: WICK_LINES, stops: day, speed: 0.8, chatter: ['"Sorry, sorry, sorry..."', '"Dear Captain of the..."', '"I should paint a sign. A real one."'] }));
      actorHit(sc, st.actors);
    },
    tick: function (sc, dt, t, time) {
      var st = sc.pir; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt; st.crank = Math.max(0, st.crank - dt);
      var a = st.actors[0], night = nightish(t);
      if (night && a.i === 4 && !a.moving) { a.dwell = Math.max(a.dwell, 500); a.act = 'Turning the beam toward the rocks (miserably)'; st.crank = Math.max(st.crank, 300); }
      st.actors.forEach(function (x) { tickActor(sc, x, dt, t, time, null); });
      if (st.crank > 0) { st.ca += dt; st.crankImg.setFrame('f' + (Math.floor(st.ca / 160) % 4)); }
    }
  }));

  // ------------------------------------------------------------------ test hooks (headless lane checks)
  GW.PirateRooms = { KEYS: ['pirate-deck', 'pirate-cabin', 'pirate-tavern', 'pirate-cave', 'pirate-lighthouse'], _obst: OBST, _doors: DOORS, _crewKey: crewKey };
})();
