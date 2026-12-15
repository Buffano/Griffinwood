/* Griffinwood Village - js/ferry.js (v12; v19 adds a second destination, Saltfang Key, and a "Where to?" picker)
 * The ferry landing at the south pier: a signpost with a bell and lantern, a small ferry boat (the "Brinehaven Belle", with her
 * captain asleep at the tiller) moored on the west side of the boardwalk, and the crossing to and from Brinehaven Isle.
 * Plain browser script, attaches GW.Ferry. Load after js/world.js and js/harbor.js; js/island.js (GW.Island) may load before or after.
 *
 *   GW.Ferry.install(scene, { getTime, onInfo })   draw the sign + boat on the village side and add the click zones
 *   GW.Ferry.update(time, delta)                   call every frame (bobbing, lantern glow, crossing clock)
 *   GW.Ferry.sail()      village -> isle. Tap on the sign / boat calls it. Returns true if a crossing started.
 *   GW.Ferry.sailBack()  isle -> village. The island module calls it when its ferry landing is tapped.
 *   GW.Ferry.busy()      true during a crossing (taps are ignored); GW.Ferry.away() true while the boat is on the isle side
 *   GW.Ferry.zones()     world-space click rects {sign, boat}; GW.Ferry.cancel() aborts a crossing and clears every guard
 *
 * The crossing is a full-screen pixel-art vignette (DOM canvas, low resolution, scaled with NEAREST): fade to the sea, the ferry
 * sails across with a line from Captain Barnaby Brun, the world swaps behind the fade (GW.Island.enter() / leave() and the village
 * camera restored to the pier), fade back in. About 4.5 s; a watchdog finishes it after 9 s whatever happens.
 * If GW.Island is missing or not ready the sign just says "Ferry resting."  All art is original.
 *
 * v19: two destinations. Tapping the sign or the boat in the village opens a small parchment picker "Where to?" (Brinehaven Isle /
 * Saltfang Key; tap outside or Cancel to close). With only one destination ready it sails straight there, as before.
 *   GW.Ferry.sail(dest)   dest 'brinehaven' | 'saltfang' (no argument = Brinehaven, backwards compatible)
 *   GW.Ferry.sailBack()   from whichever isle the boat is at (GW.Island.leave() or GW.Pirate.leave())
 *   GW.Ferry.where()      null | 'brinehaven' | 'saltfang'   (GW.Ferry.away() stays true while the boat is at either isle)
 *   GW.Ferry.pick()       opens the picker (as a tap on the sign does); GW.Ferry.closePicker()
 *
 * v21: a third destination, Mournwhistle Cay (GW.Cay, js/cay.js, dest 'cay'). Captain Roarick sails you there in the Purring Tempest
 * (his ship is drawn in the crossing when js/pirate-isle.js is loaded; otherwise the Belle stands in). The crossing has a foggy,
 * green-tinted sea and a low sandbar with a beached ghost galleon on the horizon, and two lines from Roarick: a brave one, then a
 * jumpier one as the fog rolls in. Brinehaven and Saltfang behave exactly as before. GW.Ferry.where() may now also be 'cay'.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  GW.iso = GW.iso || function (gx, gy) { return { x: (gx - gy) * 32, y: (gx + gy) * 16 }; };
  GW.depth = GW.depth || function (gx, gy) { return (gx + gy) * 10; };
  var F = GW.Ferry = GW.Ferry || {};

  // ------------------------------------------------------------------ constants
  var SIGN_AT = { gx: 36.0, gy: 26.6 };             // grass just east of the south pier entry (the deck is cells gx 34-35, gy 28-29); the boards point west at the pier
  var BOAT_AT = { gx: 29.95, gy: 27.95 };            // plan origin (stern) of the ferry tied up along the quay wall west of the pier; the hull runs +gx (the sprite is drawn along +gy and mirrored)
  var WATER_DROP = 28;                              // water plane is 28 world px below the ground plane (harbor.js)
  var T_FADE_IN = 450, T_SAIL = 3500, T_FADE_OUT = 650, T_SWAP = 2300, T_WATCHDOG = 9000;
  var OUT = '#2e2238';
  var S = { scene: null, opts: {}, installed: false, art: null, sign: null, boat: null, lantern: null, glowSign: null, glowBoat: null, hover: null,
            busy: false, away: false, cross: null, down: null, puffs: [], bubble: null, clock: null, swapped: false, vb: null, vz: null };

  // ------------------------------------------------------------------ tiny helpers
  function safe(fn, what) { try { return fn(); } catch (e) { if (window.console) console.warn('[GW.Ferry]' + (what ? ' ' + what : ''), e && e.message ? e.message : e); return null; } }
  function now() { return S.clock ? S.clock() : (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()); }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function hx(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(a, b, t) { var A = hx(a), B = hx(b), o = '#', i, v; for (i = 0; i < 3; i++) { v = Math.round(A[i] + (B[i] - A[i]) * t); o += (v < 16 ? '0' : '') + v.toString(16); } return o; }
  function poly(g, pts, col) {                      // scanline fill, pixel exact
    var y0 = Infinity, y1 = -Infinity, i, j, y, xs;
    pts.forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    g.fillStyle = col;
    for (y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      xs = [];
      for (i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var a = pts[i], b = pts[j], ya = a[1], yb = b[1];
        if ((ya <= y + 0.5 && yb > y + 0.5) || (yb <= y + 0.5 && ya > y + 0.5)) xs.push(a[0] + (y + 0.5 - ya) / (yb - ya) * (b[0] - a[0]));
      }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) { var xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]); if (xb > xa) g.fillRect(xa, y, xb - xa, 1); }
    }
  }
  function line(g, x0, y0, x1, y1, col) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; g.fillStyle = col; for (var i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); }
  function disc(g, cx, cy, rx, ry, col) { for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillStyle = col; g.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  function halo(g, x, y, r, rgb, a0, add) {         // banded radial glow (add = additive blend)
    if (add) { var keep = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; halo(g, x, y, r, rgb, a0); g.globalCompositeOperation = keep; return; }
    for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) {
      var d = Math.sqrt(i * i + j * j) / r; if (d >= 1) continue;
      var a = Math.round(Math.pow(1 - d, 1.7) * 6) / 6 * a0; if (a <= 0) continue;
      g.fillStyle = 'rgba(' + rgb + ',' + a.toFixed(2) + ')'; g.fillRect(Math.round(x + i), Math.round(y + j), 1, 1);
    }
  }
  var FONT = { F: '###/#../##./#../#..', E: '###/#../##./#../###', R: '##./#.#/##./#.#/#.#', Y: '#.#/#.#/.#./.#./.#.', B: '##./#.#/##./#.#/##.', I: '###/.#./.#./.#./###',
    N: '#..#/##.#/#.##/#..#/#..#', H: '#.#/#.#/###/#.#/#.#', A: '.#./#.#/###/#.#/#.#', V: '#.#/#.#/#.#/#.#/.#.' };
  function text3(g, word, x, y, col) {
    var cx = x;
    for (var i = 0; i < word.length; i++) { var rows = (FONT[word.charAt(i)] || '').split('/'); rows.forEach(function (r, yy) { for (var xx = 0; xx < r.length; xx++) if (r.charAt(xx) === '#') R(g, cx + xx, y + yy, 1, 1, col); }); cx += rows[0].length + 1; }
  }
  function nightOf(t) { t = ((t % 1) + 1) % 1; var n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t), k = Math.min(1, Math.max(0, (n - 0.5) / 0.4)); return k * k * (3 - 2 * k); }
  function timeNow() { var f = S.opts && S.opts.getTime, v = typeof f === 'function' ? safe(f) : null; return typeof v === 'number' && isFinite(v) ? ((v % 1) + 1) % 1 : 0.4; }
  function sfx(n) { try { if (GW.Audio && typeof GW.Audio.sfx === 'function') GW.Audio.sfx(n); } catch (e) { /* audio is optional */ } }
  function roomOpen() { return !!(GW.Interior && typeof GW.Interior.isOpen === 'function' && GW.Interior.isOpen()); }
  // v19: the destinations. mod() is the map module (enter/leave/active/ready).
  var DESTS = {
    brinehaven: { mod: function () { return GW.Island; }, name: 'Brinehaven Isle', role: 'A fishing village across the water', shore: 'isle',
      arrive: 'Welcome ashore. Tap the ferry landing to sail home.' },
    saltfang: { mod: function () { return GW.Pirate; }, name: 'Saltfang Key', role: 'A pirate isle', shore: 'pirate',
      arrive: 'Welcome ashore, matey. Tap the ferry landing to sail home.' },
    cay: { mod: function () { return GW.Cay; }, name: 'Mournwhistle Cay', role: 'A foggy, haunted sandbar', shore: 'cay', speaker: 'Captain Roarick Goldmane',
      arrive: 'Welcome ashore. Mind the ghost: he means well. Tap the jetty to sail home with Roarick.' },
    // v36: the rain ferry to Velmarrow (the Sunken Ward). GW.SunkenFerry (js/sunken.js) builds the Velmarrow maps on first use.
    velmarrow: { mod: function () { return GW.SunkenFerry; }, name: 'Velmarrow · The Sunken Ward', role: 'The city in the rain', shore: 'velmarrow', speaker: 'Captain Wenna Drizzle',
      arrive: 'Welcome to Velmarrow. It is raining. It is always raining. Tap the rain ferry at the quay to sail home.' }
  };
  var DEST_ORDER = ['brinehaven', 'saltfang', 'cay', 'velmarrow'];
  var SHORT = { brinehaven: 'Brinehaven', saltfang: 'Saltfang', cay: 'the Cay', velmarrow: 'Velmarrow' };
  function destReady(k) { var d = DESTS[k], I = d && d.mod(); return !!(I && typeof I.enter === 'function' && typeof I.leave === 'function' && (typeof I.ready !== 'function' || I.ready())); }
  function readyDests() { return DEST_ORDER.filter(destReady); }
  function islandReady() { return readyDests().length > 0; }
  function onIsland() { return Object.keys(DESTS).some(function (k) { var I = DESTS[k].mod(); return !!(I && typeof I.active === 'function' && I.active()); }); }
  function activeDest() { var ks = Object.keys(DESTS); for (var i = 0; i < ks.length; i++) { var I = DESTS[ks[i]].mod(); if (I && typeof I.active === 'function' && I.active()) return ks[i]; } return null; }

  // ------------------------------------------------------------------ the moored ferry (isometric, hull along +gy)
  // Plan coordinates (ix = gx direction, iy = gy direction) in grid units; P maps (ix, iy, z) to the canvas (art pixels).
  var BW = 96, BH = 104, BOX = 62, BOY = 58;
  function P(ix, iy, z) { return [BOX + (ix - iy) * 16, BOY + (ix + iy) * 8 - (z || 0)]; }
  var HULL = ['#173a40', '#25605f', '#3a8579', '#74bda6'], CREAM = '#efe2c0', CREAM2 = '#cdbb94', RED = '#b8453a', RED2 = '#e07a5a', WOOD = ['#5e3a26', '#7a4c2a', '#9a6a3c', '#c8955f', '#e0b27a'];
  var PLAN = [[0.05, 0.0], [1.05, 0.0], [1.1, 1.65], [0.55, 2.45], [0.0, 1.65]];   // stern, starboard-aft ... bow tip ... port shoulder
  function hullH(iy) { return 9 + 4.5 * Math.pow(iy / 2.45, 2); }
  function faceQuad(a, b, z0, inset) {
    var ha = hullH(a[1]), hb = hullH(b[1]);
    return [P(a[0] + inset[0], a[1] + inset[1], z0), P(b[0] + inset[0], b[1] + inset[1], z0), P(b[0] + inset[0], b[1] + inset[1], hb), P(a[0] + inset[0], a[1] + inset[1], ha)];
  }
  function paintCaptain(g, ox, oy) {                // seated figure (8 x 13), a grumpy kind old ferryman in a yellow slicker
    R(g, ox + 1, oy + 11, 3, 2, '#2a2230'); R(g, ox + 4, oy + 11, 3, 2, '#2a2230');                                   // boots
    R(g, ox, oy + 5, 8, 7, OUT); R(g, ox + 1, oy + 5, 6, 6, '#e0a83a'); R(g, ox + 1, oy + 5, 2, 6, '#f2c860'); R(g, ox + 5, oy + 6, 2, 5, '#b07e22'); R(g, ox + 3, oy + 8, 2, 1, '#b07e22'); // slicker
    R(g, ox + 1, oy, 6, 6, OUT); R(g, ox + 2, oy + 2, 4, 3, '#f0c8a0'); R(g, ox + 2, oy + 4, 4, 2, '#d8d8e0'); R(g, ox + 2, oy + 5, 3, 1, '#b8b8c4');   // face and a grey beard
    R(g, ox + 2, oy + 3, 1, 1, '#2a2230'); R(g, ox + 5, oy + 3, 1, 1, '#2a2230');                                       // eyes (shut: he is dozing)
    R(g, ox, oy + 1, 8, 2, OUT); R(g, ox + 1, oy, 6, 2, '#27406a'); R(g, ox + 1, oy + 1, 6, 1, '#3a5a96'); R(g, ox + 3, oy, 2, 1, '#f2c44e'); // cap and button
    R(g, ox + 6, oy + 4, 3, 1, '#5e3a26'); R(g, ox + 8, oy + 3, 1, 1, '#8a5a34');                                      // pipe
  }
  function paintBoat() {
    var c = cv(BW, BH), g = c.g, i, j;
    var cx = PLAN.reduce(function (s, p) { return s + p[0]; }, 0) / PLAN.length, cy = PLAN.reduce(function (s, p) { return s + p[1]; }, 0) / PLAN.length;
    function plan(z, grow) { return PLAN.map(function (p) { return P(p[0] + (p[0] - cx) * grow, p[1] + (p[1] - cy) * grow, z); }); }
    // foam and shadow on the water
    poly(g, plan(0, 0.16), 'rgba(18,40,70,0.34)'); poly(g, plan(0, 0.08), 'rgba(220,240,250,0.30)'); poly(g, plan(0, 0.02), 'rgba(18,40,70,0.30)');
    // which outer faces look at us (normal . (1,1) > 0) and which show their inner side
    var edges = PLAN.map(function (a, k) {
      var b = PLAN[(k + 1) % PLAN.length], dx = b[0] - a[0], dy = b[1] - a[1], nx = dy, ny = -dx;
      if (nx * (a[0] - cx) + ny * (a[1] - cy) < 0) { nx = -nx; ny = -ny; }
      return { a: a, b: b, nx: nx, ny: ny, vis: nx + ny > 0.05 };
    });
    // deck, then the inner faces of the far walls
    poly(g, plan(4, -0.05), WOOD[2]);
    for (i = 0; i < 12; i++) { var iy = 0.12 + i * 0.22, a2 = P(0.06, iy, 4), b2 = P(1.03, iy, 4); if (iy < 1.65) line(g, a2[0], a2[1], b2[0], b2[1], WOOD[1]); }
    edges.forEach(function (e) {
      if (e.vis) return;
      var ins = [-Math.sign(e.nx) * 0.05, -Math.sign(e.ny) * 0.05], q = faceQuad(e.a, e.b, 4, ins), light = e.ny < -0.5;
      poly(g, q, light ? WOOD[3] : WOOD[2]);
      for (j = 1; j < 3; j++) { var za = 4 + j * 2.6; line(g, P(e.a[0] + ins[0], e.a[1] + ins[1], za)[0], P(e.a[0] + ins[0], e.a[1] + ins[1], za)[1], P(e.b[0] + ins[0], e.b[1] + ins[1], za + 0)[0], P(e.b[0] + ins[0], e.b[1] + ins[1], za)[1], WOOD[1]); }
    });
    // thwarts (benches), coiled rope and a barrel of bait
    [0.85, 1.55].forEach(function (iy) { var a = P(0.06, iy, 7), b = P(1.04, iy, 7), a2 = P(0.06, iy + 0.22, 7), b2 = P(1.04, iy + 0.22, 7); poly(g, [a, b, b2, a2], WOOD[4]); line(g, a2[0], a2[1], b2[0], b2[1], WOOD[1]); line(g, a[0], a[1] + 4, a[0], a[1] + 6, WOOD[0]); line(g, b[0], b[1] + 4, b[0], b[1] + 6, WOOD[0]); });
    paintCaptain(g, P(0.5, 0.38, 4)[0] - 4, P(0.5, 0.38, 4)[1] - 14);
    var bt = P(0.42, 1.15, 4); R(g, bt[0] - 4, bt[1] - 9, 9, 9, OUT); R(g, bt[0] - 3, bt[1] - 8, 7, 8, '#8a5a34'); R(g, bt[0] - 3, bt[1] - 8, 2, 8, '#b88250'); R(g, bt[0] - 4, bt[1] - 6, 9, 1, '#4d5266'); R(g, bt[0] - 4, bt[1] - 2, 9, 1, '#4d5266'); disc(g, bt[0], bt[1] - 9, 3, 1, '#c8955f');
    // the bow post with a lantern and a pennant (the lantern flame is a separate glow sprite)
    var pb = P(0.55, 2.05, 9), pt = P(0.55, 2.05, 44);
    line(g, pb[0], pb[1], pt[0], pt[1], OUT); line(g, pb[0] + 1, pb[1], pt[0] + 1, pt[1], WOOD[1]); line(g, pb[0] - 1, pb[1], pt[0] - 1, pt[1], WOOD[0]);
    var ar = P(0.55, 2.05, 42); line(g, ar[0], ar[1], ar[0] + 7, ar[1] + 2, OUT); line(g, ar[0], ar[1] + 1, ar[0] + 7, ar[1] + 3, WOOD[2]);
    R(g, pt[0] + 5, pt[1] + 3, 7, 9, OUT); R(g, pt[0] + 6, pt[1] + 4, 5, 7, '#ffe9a8'); R(g, pt[0] + 6, pt[1] + 4, 2, 7, '#fffbe0'); R(g, pt[0] + 5, pt[1] + 2, 7, 1, '#4d5266'); R(g, pt[0] + 7, pt[1] + 1, 3, 1, '#4d5266');
    R(g, pt[0] - 1, pt[1] - 3, 2, 3, OUT); poly(g, [[pt[0] + 1, pt[1] - 6], [pt[0] + 12, pt[1] - 4], [pt[0] + 1, pt[1] - 1]], OUT); poly(g, [[pt[0] + 2, pt[1] - 5], [pt[0] + 10, pt[1] - 4], [pt[0] + 2, pt[1] - 2]], RED);
    // near outer faces: starboard side and the bow
    edges.forEach(function (e) {
      if (!e.vis) return;
      var q = faceQuad(e.a, e.b, 0, [0, 0]), side = e.nx > e.ny * 0.9, base = side ? HULL[1] : HULL[2];
      poly(g, q, base);
      var za = hullH(e.a[1]), zb = hullH(e.b[1]), ratio = [0.33, 0.52], seg;
      ratio.forEach(function (rr, k) {   // strake lines and a cream sheer stripe near the top
        var pa = P(e.a[0], e.a[1], za * rr), pb2 = P(e.b[0], e.b[1], zb * rr); line(g, pa[0], pa[1], pb2[0], pb2[1], k ? HULL[0] : HULL[0]);
      });
      var sa = P(e.a[0], e.a[1], za - 4), sb = P(e.b[0], e.b[1], zb - 4), ta = P(e.a[0], e.a[1], za - 1.5), tb = P(e.b[0], e.b[1], zb - 1.5);
      poly(g, [sa, sb, tb, ta], CREAM); line(g, sa[0], sa[1], sb[0], sb[1], CREAM2);
      var wa = P(e.a[0], e.a[1], 0), wb = P(e.b[0], e.b[1], 0), wa2 = P(e.a[0], e.a[1], 2.5), wb2 = P(e.b[0], e.b[1], 2.5);
      poly(g, [wa, wb, wb2, wa2], RED); line(g, wa2[0], wa2[1], wb2[0], wb2[1], RED2);
      if (side) { var hl = P(e.a[0], e.a[1] + 0.12, za * 0.85), hl2 = P(e.a[0], e.a[1] + 0.9, hullH(e.a[1] + 0.9) * 0.85); line(g, hl[0], hl[1], hl2[0], hl2[1], HULL[3]); }
      else { var h1 = P(e.a[0] - 0.05, e.a[1] + 0.05, za * 0.8), h2 = P(e.b[0] + 0.05, e.b[1] - 0.05, zb * 0.8); line(g, h1[0], h1[1], h2[0], h2[1], HULL[3]); }
      seg = null; void seg;
    });
    // gunwale rail all round (a light board with a dark underside)
    PLAN.forEach(function (a, k) {
      var b = PLAN[(k + 1) % PLAN.length], pa = P(a[0], a[1], hullH(a[1])), pb2 = P(b[0], b[1], hullH(b[1]));
      line(g, pa[0], pa[1] - 1, pb2[0], pb2[1] - 1, WOOD[4]); line(g, pa[0], pa[1], pb2[0], pb2[1], WOOD[3]); line(g, pa[0], pa[1] + 1, pb2[0], pb2[1] + 1, OUT);
    });
    // a brass plate and a rope fender on the near side, and the bow cleat
    var pl = P(1.1, 1.0, 6.5); R(g, pl[0] - 3, pl[1] - 1, 7, 3, '#8a5f22'); R(g, pl[0] - 2, pl[1], 5, 1, '#f2c44e');
    var fd = P(1.1, 0.55, 3); disc(g, fd[0], fd[1] + 2, 2, 3, OUT); disc(g, fd[0], fd[1] + 2, 1, 2, '#cdb48a');
    var cl = P(1.04, 0.1, 9); R(g, cl[0] - 2, cl[1] - 2, 5, 2, OUT); R(g, cl[0] - 1, cl[1] - 2, 3, 1, '#9a90c0');
    // the stern awning: two posts, a striped red and cream canopy (over the captain)
    var p0 = P(0.12, 0.12, 9), p1 = P(0.98, 0.12, 9), p2 = P(0.12, 0.98, 9), p3 = P(0.98, 0.98, 9);
    [p0, p2].forEach(function (p) { R(g, p[0], p[1] - 25, 1, 25, WOOD[1]); });
    var AZ = 34, a0 = P(0.02, 0.02, AZ), a1 = P(1.06, 0.02, AZ), a2 = P(1.06, 1.08, AZ), a3 = P(0.02, 1.08, AZ);
    poly(g, [a0, a1, a2, a3], CREAM);
    for (i = 0; i < 4; i++) { var s0 = P(0.02 + i * 0.26, 0.02, AZ), s1 = P(0.15 + i * 0.26, 0.02, AZ), s2 = P(0.15 + i * 0.26, 1.08, AZ), s3 = P(0.02 + i * 0.26, 1.08, AZ); if (i % 2 === 0) poly(g, [s0, s1, s2, s3], RED); }
    line(g, a3[0], a3[1], a2[0], a2[1], OUT); line(g, a2[0], a2[1], a1[0], a1[1], OUT); line(g, a3[0], a3[1] + 1, a2[0], a2[1] + 1, mix(RED, '#000000', 0.3));
    for (i = 0; i < 10; i++) { var f0 = P(0.02 + i * 0.116, 1.08, AZ); R(g, f0[0] - 1, f0[1], 2, 2, i % 2 ? CREAM : RED); }   // scalloped valance
    [p1, p3].forEach(function (p) { R(g, p[0], p[1] - 26, 1, 26, WOOD[2]); });
    return c.c;
  }
  var BOAT_LAMP = (function () { var pt = P(0.55, 2.05, 44); return { x: pt[0] + 8.5, y: pt[1] + 7.5 }; })();

  // ------------------------------------------------------------------ the signpost (AP pixels, origin = foot centre)
  var SW = 74, SH = 74, SFX = 22, SFY = 70, SFXM = SW - 1 - SFX;
  function paintSign() {
    var c = cv(SW, SH), g = c.g, i, texts = [];
    // foot: a heap of stones and a coil of rope
    disc(g, SFX + 1, SFY, 11, 4, 'rgba(40,20,40,0.30)');
    [[-5, 0, 5, 3, '#8a8498'], [0, 1, 6, 3, '#a8a2b4'], [5, 0, 4, 3, '#7a7488'], [-1, -2, 4, 2, '#c4bfd0']].forEach(function (s) { disc(g, SFX + s[0], SFY + s[1] - 1, s[2], s[3], OUT); disc(g, SFX + s[0], SFY + s[1] - 1, s[2] - 1, s[3] - 1, s[4]); });
    // post
    R(g, SFX - 3, 8, 7, SFY - 12, OUT); R(g, SFX - 2, 8, 5, SFY - 12, WOOD[1]); R(g, SFX - 2, 8, 2, SFY - 12, WOOD[3]); R(g, SFX + 2, 8, 1, SFY - 12, WOOD[0]);
    for (i = 14; i < SFY - 8; i += 9) { R(g, SFX - 2, i, 5, 1, WOOD[0]); }
    R(g, SFX - 4, 5, 9, 4, OUT); R(g, SFX - 3, 5, 7, 3, WOOD[3]); R(g, SFX - 3, 5, 7, 1, WOOD[4]);                     // cap
    // lantern bracket on the left and the lantern
    R(g, SFX - 12, 11, 10, 3, OUT); R(g, SFX - 11, 11, 9, 2, '#4d5266'); R(g, SFX - 12, 11, 2, 9, OUT); R(g, SFX - 11, 11, 1, 8, '#4d5266');
    R(g, SFX - 15, 18, 7, 11, OUT); R(g, SFX - 14, 19, 5, 9, '#ffe9a8'); R(g, SFX - 14, 19, 2, 9, '#fffbe0'); R(g, SFX - 15, 17, 7, 1, '#4d5266'); R(g, SFX - 14, 16, 5, 1, '#4d5266'); R(g, SFX - 15, 29, 7, 1, '#4d5266');
    // board 1: arrow "FERRY" pointing at the water
    var bx = SFX + 3, by = 14;
    poly(g, [[bx - 1, by - 1], [bx + 29, by - 1], [bx + 35, by + 6], [bx + 29, by + 13], [bx - 1, by + 13]], OUT);
    poly(g, [[bx, by], [bx + 28, by], [bx + 33, by + 6], [bx + 28, by + 12], [bx, by + 12]], HULL[2]);
    R(g, bx, by, 29, 1, HULL[3]); R(g, bx, by + 11, 29, 1, HULL[1]); texts.push(['FERRY', bx + 4, by + 3, CREAM]); R(g, bx + 1, by + 1, 1, 1, CREAM); R(g, bx + 1, by + 10, 1, 1, CREAM);
    // board 2: cream plank "BRINEHAVEN" and a tiny boat
    var b2 = 31;
    R(g, bx - 1, b2 - 1, 46, 12, OUT); R(g, bx, b2, 44, 10, CREAM); R(g, bx, b2, 44, 1, '#fffaf0'); R(g, bx, b2 + 9, 44, 1, CREAM2);
    texts.push(['BRINEHAVEN', bx + 1 + Math.floor((44 - 41) / 2), b2 + 2, '#4a2c1c']); R(g, bx + 1, b2 + 1, 1, 1, '#8a5a34'); R(g, bx + 42, b2 + 1, 1, 1, '#8a5a34'); R(g, bx + 1, b2 + 8, 1, 1, '#8a5a34'); R(g, bx + 42, b2 + 8, 1, 1, '#8a5a34');
    // board 3: small red plank "RING" with a bell on a bracket
    R(g, SFX - 4, 46, 3, 8, OUT); R(g, SFX - 3, 46, 1, 7, '#4d5266');
    var bell = [SFX + 11, 52];
    R(g, bell[0] - 1, 44, 3, 5, OUT); R(g, bell[0], 44, 1, 4, '#9a90c0'); R(g, bx + 2, 41, 20, 4, OUT); R(g, bx + 2, 41, 19, 3, '#4d5266');
    poly(g, [[bell[0] - 4, bell[1] + 5], [bell[0] - 3, bell[1] - 2], [bell[0], bell[1] - 4], [bell[0] + 3, bell[1] - 2], [bell[0] + 5, bell[1] + 5]], OUT);
    poly(g, [[bell[0] - 3, bell[1] + 4], [bell[0] - 2, bell[1] - 1], [bell[0], bell[1] - 3], [bell[0] + 2, bell[1] - 1], [bell[0] + 4, bell[1] + 4]], '#e0a83a');
    R(g, bell[0] - 2, bell[1] - 1, 1, 4, '#fff0a0'); R(g, bell[0] + 2, bell[1], 1, 4, '#8a5f22'); R(g, bell[0] - 4, bell[1] + 5, 9, 1, '#8a5f22'); R(g, bell[0], bell[1] + 6, 1, 1, '#4d5266');
    line(g, bell[0] + 6, bell[1] + 3, bell[0] + 6, 60, '#8a7048'); R(g, bell[0] + 5, 60, 3, 3, '#cdb48a'); R(g, bell[0] + 5, 61, 3, 1, '#8a7048');   // pull rope with a knot
    // the little painted boat under the plank
    R(g, SFX - 1, 60, 7, 1, '#3a8579'); R(g, SFX, 61, 5, 1, '#25605f');
    // mirror everything (boards and arrow point west, toward the pier), then set the lettering the right way round
    var m = cv(SW, SH); m.g.save(); m.g.translate(SW, 0); m.g.scale(-1, 1); m.g.drawImage(c.c, 0, 0); m.g.restore();
    texts.forEach(function (t) { var w = 0; for (var k = 0; k < t[0].length; k++) w += (FONT[t[0].charAt(k)] || 'xxx').split('/')[0].length + 1; w -= 1; text3(m.g, t[0], SW - t[1] - w, t[2], t[3]); });
    return { c: m.c, lamp: { x: SW - 1 - (SFX - 11.5), y: 23.5 } };
  }
  function glowTex() { var c = cv(64, 64); halo(c.g, 32, 32, 31, '255,220,150', 0.62); halo(c.g, 32, 32, 14, '255,244,200', 0.55); return c.c; }
  function puffTex() { var c = cv(8, 8); disc(c.g, 4, 4, 3, 3, 'rgba(236,240,248,0.85)'); disc(c.g, 3, 3, 1, 1, 'rgba(255,255,255,0.95)'); return c.c; }
  function foamTex() { var c = cv(90, 40), g = c.g, i; for (i = 0; i < 70; i++) { var a = Math.random() * 6.28, rx = 28 + Math.random() * 16, ry = rx * 0.45; g.fillStyle = 'rgba(235,248,255,' + (0.18 + Math.random() * 0.25).toFixed(2) + ')'; g.fillRect(Math.round(45 + Math.cos(a) * rx), Math.round(20 + Math.sin(a) * ry), 2, 1); } return c.c; }

  // ------------------------------------------------------------------ village-side build
  function crisp(scene, key, canvas) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    var t = scene.textures.addCanvas(key, canvas); safe(function () { t.setFilter(Phaser.Textures.FilterMode.NEAREST); }); return t;
  }
  function boatXY(dx, dy) { var p = GW.iso(BOAT_AT.gx + (dx || 0), BOAT_AT.gy + (dy || 0)); return { x: p.x, y: p.y + WATER_DROP }; }
  function signXY() { return GW.iso(SIGN_AT.gx, SIGN_AT.gy); }
  function buildVillage(scene) {
    var sg = paintSign(), art = S.art = { boat: paintBoat(), sign: sg.c };
    // v22: Phaser gets its own copy of the Belle; the crossing keeps a private canvas (seaBoat()) that no texture can ever touch.
    // The lamp glow key was 'gwf-glow', which js/festival.js also uses (each removed the other's texture): now 'gwf-lampglow'.
    crisp(scene, 'gwf-boat', copyCanvas(art.boat)); crisp(scene, 'gwf-sign', sg.c); crisp(scene, 'gwf-lampglow', glowTex()); crisp(scene, 'gwf-puff', puffTex()); crisp(scene, 'gwf-foam', foamTex());
    var bp = boatXY(), sp = signXY(), dB = GW.depth(32.2, 29.1), dS = GW.depth(SIGN_AT.gx, SIGN_AT.gy) + 6;
    S.foam = scene.add.image(bp.x, bp.y + 2, 'gwf-foam').setOrigin(0.5, 0.5).setScale(2).setDepth(dB - 2).setAlpha(0.8);
    S.foam.setPosition(bp.x + 36, bp.y + 14);
    S.boat = scene.add.image(bp.x, bp.y, 'gwf-boat').setOrigin(1 - BOX / BW, BOY / BH).setScale(2).setDepth(dB).setFlipX(true);
    S.sign = scene.add.image(sp.x, sp.y, 'gwf-sign').setOrigin(SFXM / SW, SFY / SH).setScale(2).setDepth(dS);
    var ADD = (window.Phaser && Phaser.BlendModes) ? Phaser.BlendModes.ADD : 1;
    S.glowSign = scene.add.image(sp.x + (sg.lamp.x - SFXM) * 2, sp.y + (sg.lamp.y - SFY) * 2, 'gwf-lampglow').setScale(2.6).setDepth(900100).setBlendMode(ADD).setAlpha(0);
    S.glowBoat = scene.add.image(bp.x - (BOAT_LAMP.x - BOX) * 2, bp.y + (BOAT_LAMP.y - BOY) * 2, 'gwf-lampglow').setScale(2.3).setDepth(900100).setBlendMode(ADD).setAlpha(0);
    S.puffs = [];
    for (var i = 0; i < 3; i++) S.puffs.push({ im: scene.add.image(0, 0, 'gwf-puff').setDepth(dB + 2).setAlpha(0), t: i * 1200 });
    S.zoneSign = { x0: sp.x - 104, x1: sp.x + 40, y0: sp.y - 150, y1: sp.y + 6, cx: sp.x - 30, top: sp.y - 152 };
    S.zoneBoat = { x0: bp.x - 54, x1: bp.x + 90, y0: bp.y - 104, y1: bp.y + 40, cx: bp.x + 18, top: bp.y - 106 };
    S.boatBase = { x: bp.x, y: bp.y };
  }

  // ------------------------------------------------------------------ click zones, hover, "Ferry resting."
  function zoneAt(wx, wy) {
    var z = S.zoneSign; if (z && wx >= z.x0 && wx <= z.x1 && wy >= z.y0 && wy <= z.y1) return 'sign';
    z = S.zoneBoat; if (z && S.boat && S.boat.visible && wx >= z.x0 && wx <= z.x1 && wy >= z.y0 && wy <= z.y1) return 'boat';
    return null;
  }
  function tip(text, wx, wy, ms, key) {
    var sc = S.scene; if (!sc || !sc.add || !sc.add.text) return;
    if (S[key]) { safe(function () { S[key].destroy(); }); S[key] = null; }
    var t = sc.add.text(wx, wy, text, { fontFamily: 'Georgia, serif', fontSize: '15px', color: '#4a2f1a', backgroundColor: '#f3e3bb', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 240 } });
    t.setOrigin(0.5, 1).setDepth(950020); S[key] = t;
    if (sc.tweens && sc.tweens.add) sc.tweens.add({ targets: t, alpha: 0, delay: ms || 2600, duration: 600, onComplete: function () { safe(function () { t.destroy(); }); if (S[key] === t) S[key] = null; } });
    else if (sc.time && sc.time.delayedCall) sc.time.delayedCall((ms || 2600) + 600, function () { safe(function () { t.destroy(); }); });
  }
  var LINES_BOAT = ['*snore*  ...hm? Ferry? Ring the bell, ring the bell.', 'Brinehaven Belle. Not much to look at. Never sunk, though. Mostly.', 'Three minutes across. Four if the gulls are chatty.'];
  var LINES_SIGN = ['The ferry. Click to cross. Ring the bell if the captain is napping. He is always napping.', 'FERRY to Brinehaven Isle and Saltfang Key. Fares paid in fish, gossip, or a decent biscuit.',
    'Chalked at the bottom: "MOURNWHISTLE CAY: ask Capt. Roarick. He is NOT scared. (He wrote this.)"'];
  var linePick = 0;
  function say(kind) {
    var z = kind === 'boat' ? S.zoneBoat : S.zoneSign, pool = kind === 'boat' ? LINES_BOAT : LINES_SIGN, txt = pool[linePick++ % pool.length];
    tip(txt, z.cx, z.top, 2800, 'tipLine');
    if (typeof S.opts.onInfo === 'function') safe(function () { S.opts.onInfo({ id: 'ferry', name: 'The Brinehaven Ferry', role: 'Boat to Brinehaven Isle and Saltfang Key', activity: S.busy ? 'Out on the water' : 'Waiting at the south pier' }); });
  }
  function rest() {
    var z = S.zoneSign || { cx: 0, top: 0 };
    tip('Ferry resting.', z.cx, z.top, 2400, 'tipLine');
    if (typeof S.opts.onInfo === 'function') safe(function () { S.opts.onInfo({ id: 'ferry', name: 'The Brinehaven Ferry', role: 'Boat to Brinehaven Isle', activity: 'Ferry resting.' }); });
  }
  function setHover(kind) {
    if (kind === S.hoverKind) return; S.hoverKind = kind;
    var sc = S.scene; if (!sc) return;
    safe(function () { sc.game.canvas.style.cursor = kind ? 'pointer' : ''; });
    if (S.hover) { safe(function () { S.hover.destroy(); }); S.hover = null; }
    if (!kind || !sc.add || !sc.add.text) return;
    var z = kind === 'boat' ? S.zoneBoat : S.zoneSign;
    var rds = readyDests(), htxt = rds.length > 2 ? 'Ferry: where to?' : rds.length > 1 ? 'Ferry: ' + SHORT[rds[0]] + ' or ' + SHORT[rds[1]] : rds.length ? 'Ferry to ' + DESTS[rds[0]].name : 'Ferry';
    S.hover = sc.add.text(z.cx, z.top - 2, htxt, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f0c860', backgroundColor: '#3d2a63', padding: { x: 7, y: 4 } }).setOrigin(0.5, 1).setDepth(950015);
  }
  function installInput(scene) {
    if (!scene.input || typeof scene.input.on !== 'function') return;
    function world(p) { var cam = scene.cameras && scene.cameras.main; return cam && cam.getWorldPoint ? cam.getWorldPoint(p.x, p.y) : { x: p.worldX, y: p.worldY }; }
    function pinch() { var p2 = scene.input.pointer2; return !!(p2 && p2.isDown); }
    scene.input.on('pointerdown', function (p) { S.down = pinch() ? null : { x: p.x, y: p.y }; });
    scene.input.on('pointerup', function (p, over) {
      var d = S.down; S.down = null;
      if (!d || S.busy || roomOpen() || onIsland() || PICK.el || pinch() || Math.hypot(p.x - d.x, p.y - d.y) > 10) return;
      if (over && over.length) return;                          // an egg or a villager in front of the zone got the tap
      var w = world(p), z = w && zoneAt(w.x, w.y);
      if (!z) return;
      setHover(null);
      if (!islandReady()) { rest(); return; }
      if (z === 'sign' && !S.cross) sfx('click');
      var rd = readyDests();
      if (rd.length > 1) openPicker(); else F.sail(rd[0]);
    });
    scene.input.on('pointermove', function (p) {
      if (p.isDown || S.busy || roomOpen() || onIsland() || PICK.el) { setHover(null); return; }
      var w = world(p); setHover(w ? zoneAt(w.x, w.y) : null);
    });
  }

  // ------------------------------------------------------------------ v19: the "Where to?" picker (a small parchment card, DOM)
  var PICK = { el: null, kd: null };
  function closePicker() {
    if (PICK.kd) { try { document.removeEventListener('keydown', PICK.kd); } catch (e) { /* gone */ } PICK.kd = null; }
    if (PICK.el && PICK.el.parentNode) PICK.el.parentNode.removeChild(PICK.el);
    PICK.el = null;
  }
  function raining() { try { var w = GW.Weather && GW.Weather.now && GW.Weather.now(); return w === 'rain' || w === 'storm'; } catch (e) { return false; } }
  var VEL_WHY = ['The Velmarrow ferry only sails in the rain, by order of the Duchess. It is not raining hard enough.',
    'A notice: "Rain is measured by the Duchess personally. Today\'s rain has been judged \'a bit damp\'."',
    'Captain Barnaby: "Velmarrow? Not in this weather. Too dry. I would need a proper downpour. And a bigger boat."'];
  function velmarrowWhy(n) { if (raining() && !n) return 'Still not raining hard enough. The Duchess has very high standards.'; return VEL_WHY[(n || 0) % VEL_WHY.length]; }
  function openPicker() {
    closePicker();
    var ov = document.createElement('div'); ov.id = 'gw-ferry-pick';
    ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:1450;background:rgba(20,12,34,0.35);display:flex;align-items:center;justify-content:center;touch-action:none';
    var card = document.createElement('div');
    card.style.cssText = 'min-width:240px;max-width:min(340px,86vw);padding:14px 16px 12px;background:#f6e7c4;color:#3a2412;border:3px solid #8a5a3a;border-radius:6px;box-shadow:0 6px 0 rgba(0,0,0,.35);font:15px Georgia,serif;text-align:center';
    card.innerHTML = '<div style="font:bold 18px Georgia,serif;color:#8a3a1a;letter-spacing:1px;margin-bottom:4px">Where to?</div>' +
      '<div style="font-style:italic;font-size:13px;margin-bottom:10px">Captain Barnaby squints at you over his pipe.</div>';
    function btn(label, sub, fn, plain) {
      var b = document.createElement('button'); b.type = 'button';
      b.style.cssText = 'display:block;width:100%;margin:6px 0;padding:9px 10px;border-radius:5px;cursor:pointer;font:15px Georgia,serif;' +
        (plain ? 'background:transparent;border:1px dashed #a07a52;color:#6a4a2a' : 'background:#3d2a63;border:2px solid #f0c860;color:#f7f1e3');
      b.innerHTML = label + (sub ? '<br><span style="font-size:12px;opacity:.85">' + sub + '</span>' : '');
      b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
      card.appendChild(b); return b;
    }
    if (destReady('brinehaven')) btn('Brinehaven Isle', 'Fishing village, lighthouse, chowder', function () { closePicker(); F.sail('brinehaven'); });
    if (destReady('saltfang')) btn('Saltfang Key', 'Pirates. "Keep your eyes off that lighthouse."', function () { closePicker(); F.sail('saltfang'); });
    if (destReady('cay')) btn('Mournwhistle Cay', 'Captain Roarick sails you there. He insists he is not scared.', function () { closePicker(); F.sail('cay'); });
    // v36: the rain ferry to Velmarrow sails now. (v29's joke row, "CANCELLED, not raining hard enough", is kept only as a fallback.)
    if (destReady('velmarrow')) btn('Velmarrow · The Sunken Ward', 'The rain ferry. Captain Drizzle takes you. Bring a coat.', function () { closePicker(); F.sail('velmarrow'); });
    else {
      var vb = btn('Velmarrow · CANCELLED', velmarrowWhy(), function () {
        PICK.vel = (PICK.vel || 0) + 1; vb.innerHTML = 'Velmarrow · CANCELLED<br><span style="font-size:12px;opacity:.85">' + velmarrowWhy(PICK.vel) + '</span>';
        try { if (GW.Journal && GW.Journal.rumour) GW.Journal.rumour('velmarrow-ferry'); } catch (e) { /* journal is optional */ }
      }, true);
      vb.style.textDecoration = 'none'; vb.style.opacity = '0.9';
    }
    btn('Cancel', '', function () { closePicker(); }, true);
    card.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    ov.addEventListener('pointerdown', function (e) { if (e.target === ov) { e.preventDefault(); closePicker(); } });
    ov.appendChild(card); document.body.appendChild(ov); PICK.el = ov;
    PICK.kd = function (e) { if (e.key === 'Escape') closePicker(); }; document.addEventListener('keydown', PICK.kd);
    return true;
  }

  // ------------------------------------------------------------------ the crossing overlay (DOM canvas, low-res, NEAREST)
  var LINES_OUT = ['Hold the rail and mind the gulls. They bite. Mostly the sandwiches, but still.', 'Three minutes to Brinehaven. Four if the tide is feeling dramatic.', 'Seal on the rocks, lamp in the tower, stew in the tavern. That is the whole island. Welcome.',
    'Nobody ever asks the boat how she feels. She is fine. Mostly.', 'Sit down, lean left, do not feed the gulls. That is the whole safety talk.'];
  var LINES_BACK = ['Back to the big village, then. Mind the step. The step minds you.', 'Lovely lot, the village folk. Loud. Lots of cake. Off you go.', 'Tell them Barnaby sent you. They will not know who that is, but say it anyway.',
    'Mind the gap. The gap is mostly water.', 'Home again, home again, jiggity-jig. Do not tell the gulls I sing.'];
  var LINES_NIGHT = ['Lantern is lit and I am half awake. Hold on to something.', 'Dark as a cellar out here. The Belle knows the way. I think.'];
  var LINES_SALT_OUT = ['Saltfang Key. Keep your eyes off that lighthouse. It lies.', 'Pirates. Lovely folk. Terrible at paying. Hold on to your biscuits.', 'If you see a lion in a scarf, that is the captain. Do not mention the purring.',
    'Steer clear of the reef. Everything that sank, sank right about there.'];
  var LINES_SALT_BACK = ['Off we go, before the bosun recounts her barrels.', 'Still got your biscuits? Good. The parrot counts them.', 'Do not look back at the lighthouse. It waves. It should not wave.'];
  // v21: Mournwhistle Cay. Roarick at the helm: a brave line first, then a jumpier one as the fog rolls in ([brave, jumpy] pairs)
  var LINES_CAY_OUT = [['To Mournwhistle Cay! Fear not. I fear nothing. I have walked between planes. Mostly gangplanes.', 'Was that a WHISPER? It was the rigging. The rigging whispers. Everyone knows that. Hold my paw.'],
    ['A haunted sandbar? Pah. Ghosts are just fog with opinions.', 'The fog has opinions. The fog is LOOKING at me. Pip! Light every lantern!'],
    ['I sail these waters for the view. Lovely grey view. Very grey.', 'If anything says "boo", I am going below to check the biscuits. Bravely.'],
    ['Steady as she goes. A captain is calm. A captain is a rock.', 'A rock with its fur standing up. Purely for warmth. Is it colder? It is colder.']];
  var LINES_CAY_BACK = [['Home! Not running. Sailing briskly. There is a difference.', 'Did anyone else hear him say "sorry" after the boo? Lovely manners, for a ghost.'],
    ['Out of the fog, into the sun. I was never worried.', 'I may write the ghost a letter. A short one. From very far away.'],
    ['Tell nobody I hid behind the barrel.', 'It was a tactical barrel. Tactically excellent.']];
  var LINES_VEL_OUT = ['To Velmarrow! Hood up. The rain starts exactly halfway. It is very punctual.', 'The Sunken Ward, next stop. Mind the planks when we land. And the crabs.', 'There is the edge of the rain, look. Like a curtain. In we go.'];
  var LINES_VEL_BACK = ['Home to Griffinwood. The rain will see us to the edge of the sky, then wave.', 'Off we go. Somebody wave to the statue. He likes it.', 'Out of the rain in about two minutes. You will miss it. Everyone does.'];
  function pickLine(dir, dest) {
    if (dest === 'velmarrow') { var VP = dir === 'out' ? LINES_VEL_OUT : LINES_VEL_BACK; return VP[Math.floor(Math.random() * VP.length)]; }
    if (dest === 'cay') { var CP = dir === 'out' ? LINES_CAY_OUT : LINES_CAY_BACK; return CP[Math.floor(Math.random() * CP.length)].slice(); }
    var salt = dest === 'saltfang', LO = salt ? LINES_SALT_OUT : LINES_OUT, LB = salt ? LINES_SALT_BACK : LINES_BACK;
    var n = nightOf(timeNow()) > 0.5, pool = n ? LINES_NIGHT.concat(dir === 'out' ? LO.slice(0, 2) : LB.slice(0, 2)) : (dir === 'out' ? LO : LB);
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function sky(t, fog) {                 // [top, horizon, sea top, sea bottom, star alpha]; fog 0..1 = the Cay's green-grey murk
    var K0 = sky0(t); if (!fog) return K0;
    var f = Math.min(1, fog), nk = K0.star;
    return { top: mix(K0.top, mix('#8a9a92', '#0e2a26', nk), f * 0.8), hor: mix(K0.hor, mix('#c4d0c6', '#2a5a48', nk), f * 0.85),
      s0: mix(K0.s0, mix('#5a7a72', '#163a34', nk), f * 0.75), s1: mix(K0.s1, mix('#2a4a46', '#08201c', nk), f * 0.75), star: nk };
  }
  function sky0(t) {
    var n = nightOf(t), dusk = Math.exp(-Math.pow((t - 0.74) / 0.06, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.05, 2)); dusk = Math.min(1, dusk) * (1 - n * 0.5);
    var top = mix(mix('#6aa8e0', '#e08a6a', dusk * 0.8), '#0c1030', n), hor = mix(mix('#d8ecf4', '#f6c08a', dusk), '#2a2a5a', n);
    var sea0 = mix(mix('#4a8ab0', '#b0708a', dusk * 0.7), '#10284a', n), sea1 = mix(mix('#1f4f7a', '#4a3a6a', dusk * 0.7), '#08142a', n);
    return { top: top, hor: hor, s0: sea0, s1: sea1, star: n };
  }
  function ensureOverlay() {
    if (S.ov) return S.ov;
    var ov = document.createElement('div'); ov.id = 'gw-ferry';
    ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:1500;background:#0b0818;opacity:0;pointer-events:auto;touch-action:none;transition:none;user-select:none;-webkit-user-select:none';
    var c = document.createElement('canvas'); c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges';
    var line = document.createElement('div'); line.style.cssText = 'position:absolute;left:50%;bottom:9%;transform:translateX(-50%);max-width:min(560px,86vw);box-sizing:border-box;padding:10px 16px;background:#f6e7c4;color:#3a2412;border:3px solid #8a5a3a;box-shadow:0 0 0 2px #4a2c1c,0 4px 0 2px #2b1a10;font:italic 17px/1.35 Georgia,serif;text-align:center;opacity:0;pointer-events:none';
    var cap = document.createElement('div'); cap.style.cssText = 'position:absolute;left:0;right:0;top:12%;text-align:center;color:#f2c44e;font:bold 26px Georgia,serif;letter-spacing:4px;text-shadow:0 2px 0 #2b1a10,0 0 12px rgba(0,0,0,.6);opacity:0;pointer-events:none';
    ov.appendChild(c); ov.appendChild(line); ov.appendChild(cap); ov.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); }); ov.addEventListener('click', function (e) { e.stopPropagation(); });
    document.body.appendChild(ov); S.ov = { el: ov, cv: c, line: line, cap: cap, g: c.getContext('2d') };
    return S.ov;
  }
  function removeOverlay() { var o = S.ov; S.ov = null; if (o && o.el && o.el.parentNode) o.el.parentNode.removeChild(o.el); }
  var GULLS = [[0.15, 0.2, 0.012], [0.5, 0.12, 0.009], [0.8, 0.26, 0.015]];
  function shoreArt(g, kind, cx, hz, s, K, ms, hazeK) {   // a low silhouette of the isle (with the lighthouse) or the village (quay, keep, banner)
    var nightK = K.star, mixH = function (c, a) { return mix(c, K.hor, a); };
    if (kind === 'isle') {
      var wdt = Math.round(150 * s), xx, hh;
      for (xx = -wdt / 2; xx <= wdt / 2; xx++) { hh = Math.round((6 + 9 * Math.cos(xx / wdt * 3.1) + 3 * Math.sin(xx / 9)) * s * (1 - Math.abs(xx) / wdt * 0.85)); if (hh > 0) { g.fillStyle = mixH(xx % 7 < 3 ? '#3f6a52' : '#4a7a5a', hazeK); g.fillRect(Math.round(cx + xx), hz - hh, 1, hh); } }
      var lx = Math.round(cx + 10 * s), lh = Math.round(34 * s), lw = Math.max(4, Math.round(6 * s)), ly = hz - Math.round(8 * s) - lh;
      g.fillStyle = mixH('#efe2c0', hazeK); g.fillRect(lx, ly, lw, lh); g.fillStyle = mixH('#b8453a', hazeK); g.fillRect(lx, ly + Math.round(lh * 0.3), lw, Math.max(1, Math.round(4 * s))); g.fillRect(lx, ly + Math.round(lh * 0.66), lw, Math.max(1, Math.round(4 * s)));
      g.fillStyle = mixH('#4d5266', hazeK); g.fillRect(lx - 1, ly - Math.max(2, Math.round(3 * s)), lw + 2, Math.max(2, Math.round(3 * s)));
      g.fillStyle = nightK > 0.3 ? '#fff2c0' : mixH('#ffe9a8', hazeK); g.fillRect(lx + 1, ly - Math.max(2, Math.round(3 * s)) - 1, Math.max(2, lw - 2), Math.max(2, Math.round(3 * s)));
      g.fillStyle = mixH('#b8453a', hazeK); g.fillRect(lx + 1, ly - Math.max(2, Math.round(3 * s)) - 3, Math.max(2, lw - 2), 2);
      if (nightK > 0.3) { var by0 = ly - Math.round(2 * s), sweep = Math.sin(ms / 600); halo(g, lx + lw / 2, by0, Math.round(18 * s), '255,205,110', 0.9 * nightK, true); var bl = Math.round(70 * s * (0.4 + 0.6 * Math.abs(sweep))), kp = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; poly(g, [[lx + lw, by0], [lx + lw + bl, by0 - Math.round(5 * s)], [lx + lw + bl, by0 + Math.round(6 * s)]], 'rgba(255,225,150,' + (0.35 * nightK).toFixed(2) + ')'); g.globalCompositeOperation = kp; }
      g.fillStyle = mixH('#8a4a3a', hazeK); g.fillRect(Math.round(cx - 26 * s), hz - Math.round(10 * s), Math.round(11 * s), Math.round(5 * s)); g.fillRect(Math.round(cx - 42 * s), hz - Math.round(8 * s), Math.round(9 * s), Math.round(4 * s));
      g.fillStyle = mixH('#efe2c0', hazeK); g.fillRect(Math.round(cx - 25 * s), hz - Math.round(7 * s), Math.round(9 * s), Math.round(2 * s)); if (nightK > 0.3) { g.fillStyle = '#ffd890'; g.fillRect(Math.round(cx - 22 * s), hz - Math.round(7 * s), 2, 2); }
    } else if (kind === 'cay') {                                        // v21: Mournwhistle Cay: a low grey sandbar, a beached galleon on its side, green wisps
      var wc = Math.round(130 * s), xc, hc;
      for (xc = -wc / 2; xc <= wc / 2; xc++) { hc = Math.round((3 + 4 * Math.cos(xc / wc * 3.1)) * s * (1 - Math.abs(xc) / wc * 0.7)); if (hc > 0) { g.fillStyle = mixH(Math.abs(xc) > wc * 0.34 ? '#a8a490' : '#8a8670', hazeK); g.fillRect(Math.round(cx + xc), hz - hc, 1, hc); } }
      var gx0 = Math.round(cx - 18 * s), gb = hz - Math.round(4 * s);
      g.fillStyle = mixH('#3a3432', hazeK);                                // the hull, heeled over, stern up
      for (var gi = 0; gi < Math.round(40 * s); gi++) { var hh2 = Math.round((8 + gi * 0.18) * s * Math.min(1, gi / (6 * s) + 0.3)); g.fillRect(gx0 + gi, gb - hh2, 1, hh2); }
      g.fillStyle = mixH('#2a2624', hazeK);
      [[8, 30, 0.35], [22, 34, 0.2]].forEach(function (m) { for (var mz = 0; mz < Math.round(m[1] * s); mz++) g.fillRect(gx0 + Math.round(m[0] * s + mz * m[2]), gb - Math.round(10 * s) - mz, Math.max(1, Math.round(1.4 * s)), 1); });
      g.fillStyle = mixH('#9aa49a', hazeK); g.fillRect(gx0 + Math.round(12 * s), gb - Math.round(30 * s), Math.round(7 * s), Math.round(9 * s)); g.fillRect(gx0 + Math.round(26 * s), gb - Math.round(36 * s), Math.round(5 * s), Math.round(11 * s));   // tattered sails
      g.fillStyle = mixH('#5a5248', hazeK); for (var tq = 0; tq < 5; tq++) g.fillRect(Math.round(cx + (14 + tq * 7) * s), hz - Math.round((4 + (tq % 2) * 2) * s), Math.max(1, Math.round(2 * s)), Math.round((4 + (tq % 2) * 2) * s));   // driftwood headstones
      for (var wq = 0; wq < 6; wq++) { var wxq = Math.round(cx + (-30 + wq * 13) * s + Math.sin(ms / 500 + wq) * 3), wyq = hz - Math.round((10 + (wq % 3) * 6) * s) + Math.round(Math.sin(ms / 380 + wq * 2) * 2); halo(g, wxq, wyq, Math.max(3, Math.round(5 * s)), '120,255,170', (0.35 + 0.5 * nightK) * (1 - hazeK * 0.6), true); g.fillStyle = '#d8ffd0'; g.fillRect(wxq, wyq, 1, 1); }
      if (nightK > 0.2) { g.fillStyle = 'rgba(140,255,180,' + (0.7 * nightK).toFixed(2) + ')'; [[16, 14], [24, 17], [32, 19]].forEach(function (pq) { g.fillRect(gx0 + Math.round(pq[0] * s), gb - Math.round(pq[1] * s * 0.6), 2, 1); }); }
    } else if (kind === 'pirate') {                                     // v19: Saltfang Key: sand, palms, a crooked tower and a red-sailed ship
      var wp = Math.round(140 * s), xq, hq;
      for (xq = -wp / 2; xq <= wp / 2; xq++) { hq = Math.round((4 + 6 * Math.cos(xq / wp * 3.1)) * s * (1 - Math.abs(xq) / wp * 0.8)); if (hq > 0) { g.fillStyle = mixH(Math.abs(xq) > wp * 0.36 ? '#e0c890' : '#c8a868', hazeK); g.fillRect(Math.round(cx + xq), hz - hq, 1, hq); } }
      [[-30, 22], [-12, 26], [16, 20], [30, 24]].forEach(function (pq, j) {   // palms
        var px0 = Math.round(cx + pq[0] * s), ph = Math.round(pq[1] * s), py0 = hz - Math.round(6 * s);
        g.fillStyle = mixH('#7a5636', hazeK); g.fillRect(px0 + Math.round(j % 2 ? 1 : -1), py0 - ph, Math.max(1, Math.round(2 * s)), ph);
        g.fillStyle = mixH('#2e7a34', hazeK); g.fillRect(px0 - Math.round(6 * s), py0 - ph - 1, Math.round(13 * s), Math.max(1, Math.round(2 * s))); g.fillRect(px0 - Math.round(3 * s), py0 - ph - Math.round(3 * s), Math.round(7 * s), Math.max(1, Math.round(2 * s)));
      });
      var tx0 = Math.round(cx - 52 * s), th0 = Math.round(30 * s);              // the crooked tower on its rock
      g.fillStyle = mixH('#524a58', hazeK); g.fillRect(tx0 - Math.round(6 * s), hz - Math.round(5 * s), Math.round(16 * s), Math.round(5 * s));
      g.fillStyle = mixH('#6a5444', hazeK); for (var ty = 0; ty < th0; ty++) g.fillRect(tx0 + Math.round(Math.sin(ty / 7) * 1.5 * s), hz - Math.round(5 * s) - ty, Math.max(3, Math.round(5 * s)), 1);
      g.fillStyle = nightK > 0.3 ? '#fff0b0' : mixH('#f4ecc8', hazeK); g.fillRect(tx0, hz - Math.round(5 * s) - th0 - Math.round(4 * s), Math.max(3, Math.round(5 * s)), Math.round(4 * s));
      g.fillStyle = mixH('#b94a3a', hazeK); g.fillRect(tx0 - 1, hz - Math.round(5 * s) - th0 - Math.round(7 * s), Math.max(4, Math.round(7 * s)), Math.round(3 * s));
      var sx1 = Math.round(cx + 46 * s);                                         // the Purring Tempest at anchor
      g.fillStyle = mixH('#5a2422', hazeK); g.fillRect(sx1 - Math.round(12 * s), hz - Math.round(4 * s), Math.round(24 * s), Math.round(4 * s));
      g.fillStyle = mixH('#3a2a26', hazeK); g.fillRect(sx1 - 1, hz - Math.round(30 * s), Math.max(1, Math.round(1.5 * s)), Math.round(26 * s)); g.fillRect(sx1 + Math.round(8 * s), hz - Math.round(22 * s), Math.max(1, Math.round(1.5 * s)), Math.round(18 * s));
      g.fillStyle = mixH('#c83c30', hazeK); g.fillRect(sx1 - Math.round(6 * s), hz - Math.round(27 * s), Math.round(12 * s), Math.round(9 * s)); g.fillRect(sx1 - Math.round(5 * s), hz - Math.round(16 * s), Math.round(10 * s), Math.round(8 * s)); g.fillRect(sx1 + Math.round(4 * s), hz - Math.round(19 * s), Math.round(9 * s), Math.round(10 * s));
      g.fillStyle = mixH('#e8c050', hazeK); g.fillRect(sx1 - 1, hz - Math.round(24 * s), Math.max(2, Math.round(3 * s)), Math.max(2, Math.round(3 * s)));
      if (nightK > 0.3) { halo(g, tx0 + Math.round(2 * s), hz - Math.round(5 * s) - th0 - Math.round(2 * s), Math.round(14 * s), '255,230,160', 0.8 * nightK, true); }
    } else {
      var w2 = Math.round(170 * s); g.fillStyle = mixH('#6a5a7a', hazeK); g.fillRect(Math.round(cx - w2 / 2), hz - Math.round(6 * s), w2, Math.round(6 * s));   // the quay
      var kx = Math.round(cx - 12 * s), kh = Math.round(24 * s);
      g.fillStyle = mixH('#b8a8c8', hazeK); g.fillRect(kx, hz - Math.round(6 * s) - kh, Math.round(28 * s), kh);
      [0, 11, 22].forEach(function (o) { g.fillRect(kx + Math.round(o * s), hz - Math.round(6 * s) - kh - Math.round(4 * s), Math.max(2, Math.round(5 * s)), Math.round(4 * s)); });
      g.fillStyle = mixH('#8a74a8', hazeK); g.fillRect(kx + Math.round(32 * s), hz - Math.round(6 * s) - Math.round(34 * s), Math.round(8 * s), Math.round(34 * s)); g.fillRect(kx + Math.round(31 * s), hz - Math.round(6 * s) - Math.round(38 * s), Math.round(10 * s), Math.round(4 * s));
      g.fillStyle = mixH('#7a54bc', hazeK); g.fillRect(kx + Math.round(36 * s), hz - Math.round(6 * s) - Math.round(46 * s), Math.max(1, Math.round(2 * s)), Math.round(8 * s)); g.fillRect(kx + Math.round(38 * s), hz - Math.round(6 * s) - Math.round(46 * s), Math.round(6 * s), Math.round(4 * s));
      if (nightK > 0.3) { g.fillStyle = '#ffd890'; [[6, 14], [14, 10], [38, 22]].forEach(function (q) { g.fillRect(kx + Math.round(q[0] * s), hz - Math.round(6 * s) - Math.round(q[1] * s), 2, 2); }); }
    }
  }
  // v22: the boat in the crossing must always draw. Both pictures are private copies, checked for real pixels; a failed lookup is
  // never cached (v21 cached null forever), and if the Tempest cannot be drawn the Belle sails in its place.
  function copyCanvas(src) { if (!src || !src.width || !src.height) return null; var o = cv(src.width, src.height); o.g.drawImage(src, 0, 0); return o.c; }
  function hasPixels(c) {
    if (!c || !c.width || !c.height) return false;
    var r = safe(function () { var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, i, step = Math.max(4, Math.floor(d.length / 4 / 4000) * 4); for (i = 3; i < d.length; i += step) if (d[i] > 0) return true; return false; }, 'pixels');
    return r !== false;                       // unreadable counts as fine (draw it anyway)
  }
  function seaBoat() {                     // the Brinehaven Belle for the crossing
    if (S.seaBelle && S.seaBelle.width) return S.seaBelle;
    var b = safe(function () { return copyCanvas(paintBoat()); }, 'belle'); S.seaBelle = b && hasPixels(b) ? b : null;
    return S.seaBelle;
  }
  function tempestArt() {                // v21: the Purring Tempest from js/pirate-isle.js, scaled to sit in the crossing (null if missing)
    if (S.ship && S.ship.c && S.ship.c.width) return S.ship;
    S.ship = null;
    var a = GW.Cay && GW.Cay._shipArt && GW.Cay._shipArt.c ? GW.Cay._shipArt : GW.Pirate && GW.Pirate._art && typeof GW.Pirate._art.shipA === 'function' ? safe(function () { return GW.Pirate._art.shipA(); }, 'ship') : null;
    var c = a && copyCanvas(a.c);
    if (c && hasPixels(c) && isFinite(a.ax) && isFinite(a.ay)) S.ship = { c: c, ax: a.ax, ay: a.ay, k: Math.min(1, 130 / Math.max(1, c.height)) };
    return S.ship;                         // null now means "try again next frame", not "never"
  }
  function drawRainCross(o, X, ms) {
    var g = o.g, W = o.cv.width, H = o.cv.height, p = Math.min(1, Math.max(0, (ms - T_FADE_IN) / T_SAIL)), k = X.dir === 'out' ? Math.min(1, Math.max(0, (p - 0.35) / 0.3)) : 1 - Math.min(1, Math.max(0, (p - 0.35) / 0.3));
    if (k <= 0) return;
    g.save(); g.globalAlpha = 0.55 * k; g.fillStyle = '#b8c8e8';
    for (var i = 0; i < 90 * k; i++) { var x = ((i * 53 + Math.floor(ms / 40) * 7) % W), y = ((i * 97 + Math.floor(ms / 25) * 5) % H); g.fillRect(x, y, 1, 3); }
    g.globalAlpha = 0.18 * k; g.fillStyle = '#3a3a5a'; g.fillRect(0, 0, W, Math.round(H * 0.3)); g.restore();
  }
  function drawSea(o, X, ms) {           // X = crossing state, ms = elapsed
    var cvs = o.cv, el = o.el, px = Math.max(2, Math.round(Math.min(window.innerWidth, (window.innerHeight || 700) * 1.2) / 300)), W = Math.max(80, Math.ceil(el.clientWidth / px || window.innerWidth / px)), H = Math.max(60, Math.ceil((el.clientHeight || window.innerHeight) / px));
    if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; }
    var cayK = X.dest === 'cay' ? (X.dir === 'out' ? 0.35 + 0.65 * Math.min(1, Math.max(0, (ms - T_FADE_IN) / T_SAIL)) : 1 - 0.75 * Math.min(1, Math.max(0, (ms - T_FADE_IN) / T_SAIL))) : 0;
    var g = o.g, t = X.t, K = sky(t, cayK), hz = Math.round(H * 0.44), p = Math.min(1, Math.max(0, (ms - T_FADE_IN) / T_SAIL)), i, x, y, ease = p * p * (3 - 2 * p), nightK = K.star;
    var out = X.dir === 'out', dir = out ? 1 : -1, sS = Math.max(0.7, Math.min(1.5, H / 160));
    g.imageSmoothingEnabled = false;
    for (y = 0; y < hz; y++) { g.fillStyle = mix(K.top, K.hor, Math.pow(y / hz, 1.3)); g.fillRect(0, y, W, 1); }
    if (nightK > 0.05) { for (i = 0; i < 46; i++) { var sx = (i * 97) % W, sy = (i * 53) % Math.max(4, hz - 8); if ((i + Math.floor(ms / 400)) % 7) { g.fillStyle = 'rgba(255,248,220,' + (nightK * (0.4 + (i % 3) * 0.25)).toFixed(2) + ')'; g.fillRect(sx, sy, 1, 1); } } }
    if (nightK > 0.4) { var mx = Math.round(W * 0.22), my2 = Math.round(hz * 0.34); disc(g, mx, my2, 5, 5, '#f4f0d8'); disc(g, mx + 2, my2 - 1, 4, 4, mix(K.top, '#222a5a', 0.4)); }
    else { var sunx = Math.round(W * (out ? 0.3 + 0.1 * ease : 0.7 - 0.1 * ease)), suny = Math.round(hz * (0.7 - 0.38 * Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, (t - 0.2) / 0.6))))); halo(g, sunx, suny, 30, '255,236,180', 0.5 * (1 - nightK), true); disc(g, sunx, suny, 4, 4, '#fff6d0'); }
    for (i = 0; i < 5; i++) {              // drifting clouds
      var cx0 = ((i * 83 + ms * (0.006 + i * 0.0015)) % (W + 60)) - 30, cy0 = Math.round(hz * (0.14 + (i % 3) * 0.17)), cc = nightK > 0.4 ? 'rgba(70,70,120,0.55)' : 'rgba(255,255,255,0.78)';
      g.fillStyle = cc; g.fillRect(Math.round(cx0 - 10), cy0, 22, 2); g.fillRect(Math.round(cx0 - 6), cy0 - 2, 14, 2); g.fillRect(Math.round(cx0 - 2), cy0 - 3, 7, 1);
    }
    // the departure shore recedes behind the boat, the destination rises ahead
    var isleK = (DESTS[X.dest] && DESTS[X.dest].shore) || 'isle', fromK = out ? 'village' : isleK, toK = out ? isleK : 'village';
    var fromX = out ? W * (0.26 - 0.62 * ease) : W * (0.74 + 0.62 * ease), toX = out ? W * (1.12 - 0.42 * ease) : W * (-0.12 + 0.42 * ease);
    g.save(); safe(function () { shoreArt(g, fromK, fromX, hz, sS * (0.9 - 0.45 * ease), K, ms, 0.35 + 0.4 * ease); }, 'shore'); g.restore();   // v22: a shore that fails can no longer take the boat down with it
    g.save(); safe(function () { shoreArt(g, toK, toX, hz, sS * (0.5 + 0.55 * ease), K, ms, 0.6 - 0.35 * ease); }, 'shore'); g.restore();
    // sea: banded gradient with wave dashes that slide against the direction of travel
    for (y = hz; y < H; y++) {
      var kk = (y - hz) / (H - hz); g.fillStyle = mix(K.s0, K.s1, Math.pow(kk, 0.8)); g.fillRect(0, y, W, 1);
      var step = Math.round(14 + kk * 40), spd = 0.014 + kk * 0.08, off = (ms * spd * -dir) % step, wl = 3 + Math.round(kk * 12), wc = mix(K.s0, K.hor, 0.42 - nightK * 0.22), hh2 = kk > 0.55 ? 2 : 1;
      for (x = -step; x < W + step; x += step) if (((y * 3 + Math.floor((x + (y * 7) % step) / step)) % 4) === 0) { g.fillStyle = wc; g.fillRect(Math.round(x + (y * 7) % step + off), y, wl, hh2); g.fillStyle = mix(wc, '#ffffff', 0.35); g.fillRect(Math.round(x + (y * 7) % step + off), y, Math.max(1, wl >> 2), 1); }
    }
    if (nightK > 0.4) { for (i = 0; i < 14; i++) { var gy2 = hz + 2 + ((i * 11 + Math.floor(ms / 250)) % Math.max(3, Math.round((H - hz) * 0.5))); g.fillStyle = 'rgba(244,240,216,' + (0.2 + (i % 3) * 0.1).toFixed(2) + ')'; g.fillRect(Math.round(W * 0.22) + ((i * 7) % 9) - 4, gy2, 2 + (i % 3), 1); } }
    // the ferry, bobbing; the sprite's bow points down-left, so mirror it to head right (outward) and leave it as is to head left (home)
    var bs = (H >= 440 && W >= 700) ? 2 : 1, boat = seaBoat(), bob = Math.round(Math.sin(ms / 420) * 1.3 * bs), bx = Math.round(W * 0.5), by = Math.round(hz + (H - hz) * 0.5) + bob;
    var ship = X.dest === 'cay' ? tempestArt() : null, drew = null;
    if (ship) drew = safe(function () { drawTempest(g, ship, X, ms, bx, by, bs, dir, out, nightK); return 'tempest'; }, 'tempest');
    if (!drew && boat) drew = safe(function () { drawBelle(g, boat, ms, bx, by, bs, dir, out, nightK); return 'belle'; }, 'belle');
    if (!drew) { g.fillStyle = OUT; g.fillRect(bx - 22, by - 9, 44, 12); g.fillStyle = '#8a5a34'; g.fillRect(bx - 20, by - 8, 40, 10); g.fillStyle = CREAM; g.fillRect(bx - 4, by - 30, 2, 22); g.fillRect(bx - 2, by - 28, 14, 12); drew = 'plain'; }
    S.lastBoat = drew;
    drawRest(g, X, ms, W, H, hz, K, nightK, cayK, dir);
  }
  function drawTempest(g, ship, X, ms, bx, by, bs, dir, out, nightK) {
    var i;
    {                                         // v21: Roarick's Purring Tempest carries you to the Cay (drawn along a; its bow points up-left)
      for (i = 0; i < 26; i++) { var wk2 = (i * 5 + Math.floor(ms / 70)) % 110, wy2 = by + Math.round((8 + ((i * 5) % 9)) * bs * 0.8); g.fillStyle = 'rgba(220,240,236,' + Math.max(0.08, 0.6 - wk2 / 170).toFixed(2) + ')'; g.fillRect(Math.round(bx - dir * (40 + wk2) * bs), wy2, Math.max(2, Math.round((6 - wk2 / 24) * bs)), bs); }
      var sk2 = ship.k * bs;
      g.save(); try { g.translate(bx, by); if (!out) g.scale(-1, 1);
      g.drawImage(ship.c, -Math.round(ship.ax * sk2), -Math.round(ship.ay * sk2), Math.round(ship.c.width * sk2), Math.round(ship.c.height * sk2)); } finally { g.restore(); }
      if (nightK > 0.3) halo(g, Math.round(bx - dir * 30 * bs), Math.round(by - 14 * bs), 16 * bs, '255,190,90', 0.8 * nightK, true);
    }
  }
  function drawBelle(g, boat, ms, bx, by, bs, dir, out, nightK) {
    var i;
    {
      for (i = 0; i < 22; i++) {                       // wake trailing behind the stern
        var wk = (i * 5 + Math.floor(ms / 70)) % 96, wy = by + Math.round((10 + ((i * 5) % 7)) * bs * 0.8);
        g.fillStyle = 'rgba(236,248,255,' + Math.max(0.1, 0.75 - wk / 130).toFixed(2) + ')'; g.fillRect(Math.round(bx - dir * (14 + wk * 0.9) * bs), wy, Math.max(2, Math.round((5 - wk / 22) * bs)), bs);
      }
      g.save(); try { g.translate(bx, by); if (out) g.scale(-1, 1);
      g.drawImage(boat, -Math.round(BW * bs / 2), -Math.round(BH * bs * 0.66), BW * bs, BH * bs); } finally { g.restore(); }
      for (i = 0; i < 7; i++) { var sp2 = ((ms / 70) + i * 3) % 14; g.fillStyle = 'rgba(240,250,255,' + Math.max(0.1, 0.95 - sp2 / 15).toFixed(2) + ')'; g.fillRect(Math.round(bx + dir * (20 + sp2 * 1.6) * bs), Math.round(by + (12 - sp2 * 0.4) * bs), 2 * bs, bs); }
      if (nightK > 0.3) halo(g, Math.round(bx + (BOAT_LAMP.x - BW / 2) * bs * (out ? -1 : 1)), Math.round(by + (BOAT_LAMP.y - BH * 0.66) * bs), 18 * bs, '255,190,90', 0.95 * nightK, true);
    }
  }
  function drawRest(g, X, ms, W, H, hz, K, nightK, cayK, dir) {
    var i;
    for (i = 0; i < GULLS.length; i++) { var gl = GULLS[i], gx = (((gl[0] * W + ms * gl[2] * W * 0.05 * (i % 2 ? -1 : 1)) % (W + 20)) + W + 20) % (W + 20) - 10, gy = Math.round(hz * (0.3 + gl[1]) + Math.sin(ms / 300 + i) * 2), up = Math.floor(ms / 220 + i) % 2;
      g.fillStyle = nightK > 0.4 ? 'rgba(200,210,235,0.7)' : '#fdfdfd'; g.fillRect(Math.round(gx), gy + (up ? 0 : 1), 2, 1); g.fillRect(Math.round(gx) - 2, gy + (up ? 1 : 0), 2, 1); g.fillRect(Math.round(gx) + 2, gy + (up ? 1 : 0), 2, 1); }
    if (cayK > 0) {                                     // v21: fog banks drifting across the Cay crossing, with a green glow in them at night
      for (i = 0; i < 7; i++) {
        var fy = Math.round(hz - 10 + i * (H - hz + 10) / 7), fw = Math.round(W * (0.5 + (i % 3) * 0.2)), fx = Math.round((((i * 137 + ms * (0.01 + i * 0.003) * -dir) % (W + fw)) + W + fw) % (W + fw) - fw);
        for (var fyy = -6; fyy <= 6; fyy++) { var fa = (1 - Math.abs(fyy) / 7) * 0.22 * cayK; g.fillStyle = nightK > 0.4 ? 'rgba(120,200,160,' + fa.toFixed(3) + ')' : 'rgba(214,222,214,' + (fa * 1.4).toFixed(3) + ')'; g.fillRect(fx, fy + fyy, fw, 1); }
      }
      g.fillStyle = 'rgba(' + (nightK > 0.4 ? '30,70,56' : '190,200,192') + ',' + (0.18 * cayK).toFixed(3) + ')'; g.fillRect(0, 0, W, H);
    }
    var vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(10,6,24,0)'); vg.addColorStop(1, 'rgba(10,6,24,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }
  function setOpacity(o, v) { o.el.style.opacity = String(Math.max(0, Math.min(1, v))); }
  function startCross(dir, dest) {
    dest = dest || 'brinehaven';
    var X = S.cross = { dir: dir, dest: dest, t0: now(), t: timeNow(), swapped: false, line: pickLine(dir, dest), lineShown: false, done: false };
    S.busy = true; S.swapped = false;
    ensureOverlay(); setHover(null);
    safe(function () { S.opts.onInfo && null; });
    sfx('splash');
    if (dir === 'out') {                  // the ferry casts off: it vanishes from the pier (the camera is still on the village for a moment)
      if (S.boat) S.boat.setVisible(true);
    }
    tickCross(true);
    if (!S.timer) S.timer = setInterval(function () { tickCross(); }, 90);   // keeps the clock honest if frames stop (hidden tab, slow device)
    return true;
  }
  function swapWorld() {
    var X = S.cross; if (!X || X.swapped) return; X.swapped = true;
    var tSwap = now();   // v23: an isle painted for the first time can take a moment; the crossing clock does not count it
    var sc = S.scene, cam = sc && sc.cameras && sc.cameras.main, ok = true;
    if (X.dir === 'out') {
      if (cam) { S.vz = cam.zoom; S.vsx = cam.scrollX; S.vsy = cam.scrollY; if (!S.vb && cam.getBounds) S.vb = safe(function () { var b = cam.getBounds(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }); }
      var DD = DESTS[X.dest] || DESTS.brinehaven;
      ok = !!safe(function () { var M = DD.mod(); return M.enter() !== false || (M.active && M.active()); }, 'enter');   // v23: a refused enter() no longer leaves the ferry 'away' with you still in the village
      if (ok) { S.away = true; S.where = X.dest; if (S.boat) S.boat.setVisible(false); if (S.foam) S.foam.setVisible(false); S.glowBoat && S.glowBoat.setAlpha(0); setHoverClear(); if (typeof S.opts.onInfo === 'function') safe(function () { S.opts.onInfo({ id: X.dest, name: DD.name, role: DD.role, activity: DD.arrive }); }); }
    } else {
      var BD = DESTS[X.dest] || DESTS.brinehaven;
      safe(function () { var I = BD.mod(); if (I && typeof I.leave === 'function') I.leave(); }, 'leave');
      restoreVillageCamera(); S.away = false; S.where = null;
      if (S.boat) { S.boat.setVisible(true); S.arrive = { t: 0 }; }
      if (S.foam) S.foam.setVisible(true);
      if (typeof S.opts.onInfo === 'function') safe(function () { S.opts.onInfo({ id: 'ferry', name: 'Griffinwood Village', role: 'Back at the south pier', activity: X.dest === 'cay' ? 'The Purring Tempest drops you at the pier and makes for open sea. Briskly.' : 'The Brinehaven Belle is tied up beside you.' }); });
    }
    if (!ok) { X.failed = true; }
    var spent = now() - tSwap; if (spent > 120) X.t0 += spent;
  }
  function setHoverClear() { S.hoverKind = null; if (S.hover) { safe(function () { S.hover.destroy(); }); S.hover = null; } }
  function restoreVillageCamera() {
    var sc = S.scene, cam = sc && sc.cameras && sc.cameras.main; if (!cam) return;
    safe(function () { if (S.vb && cam.setBounds) cam.setBounds(S.vb.x, S.vb.y, S.vb.w, S.vb.h); });
    safe(function () { if (S.vz && cam.setZoom) cam.setZoom(S.vz); });
    safe(function () { var p = GW.iso(34.5, 27.2); if (cam.centerOn) cam.centerOn(p.x, p.y); });
  }
  function tickCross(first) {
    var X = S.cross, o = S.ov; if (!X || !o) return;
    var ms = now() - X.t0, total = T_FADE_IN + T_SAIL + T_FADE_OUT;
    if (ms >= T_SWAP + T_FADE_IN && !X.swapped) swapWorld();
    if (ms > T_WATCHDOG) { if (!X.swapped) swapWorld(); finishCross(); return; }
    if (X.failed) { finishCross(); return; }
    var op = ms < T_FADE_IN ? ms / T_FADE_IN : ms < T_FADE_IN + T_SAIL ? 1 : 1 - (ms - T_FADE_IN - T_SAIL) / T_FADE_OUT;
    setOpacity(o, op);
    X.t = timeNow();
    if (!first || true) safe(function () { drawSea(o, X, ms); }, 'sea');
    if (X.dest === 'velmarrow') safe(function () { drawRainCross(o, X, ms); }, 'rain');   // v36: it rains on the Velmarrow half of the crossing
    var showLine = ms > T_FADE_IN + 350 && ms < T_FADE_IN + T_SAIL - 250, spk = (DESTS[X.dest] && DESTS[X.dest].speaker) || 'Captain Barnaby Brun';
    var lineNow = Array.isArray(X.line) ? X.line[ms > T_FADE_IN + T_SAIL * 0.52 ? 1 : 0] : X.line;   // v21: the Cay has two lines, brave then jumpy
    if (showLine && X.lineShown !== lineNow) { X.lineShown = lineNow; o.line.innerHTML = '<b style="font-style:normal;color:#8a3a1a;letter-spacing:1px">' + spk + '</b><br>' + lineNow; sfx('bubble'); }
    o.line.style.opacity = showLine ? '1' : '0';
    var capOn = ms > T_FADE_IN + T_SAIL - 900 && ms < total - 80;
    o.cap.textContent = X.dir === 'out' ? ((DESTS[X.dest] || DESTS.brinehaven).name) : 'Griffinwood Village'; o.cap.style.opacity = capOn ? String(Math.min(1, (ms - (T_FADE_IN + T_SAIL - 900)) / 350)) * (ms > T_FADE_IN + T_SAIL ? 1 - (ms - T_FADE_IN - T_SAIL) / T_FADE_OUT : 1) : '0';
    if (ms >= total) finishCross();
  }
  function finishCross() {
    var X = S.cross; if (!X || X.done) return; X.done = true;
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    var failed = X.failed, dir = X.dir;
    if (failed && dir === 'out') { S.away = false; S.where = null; if (S.boat) S.boat.setVisible(true); }
    removeOverlay(); S.cross = null; S.busy = false;
    var sc = S.scene; safe(function () { if (sc && sc.input) sc.input.enabled = true; });
    if (failed) rest();
    void dir;
  }

  // ------------------------------------------------------------------ public API
  F.sail = function (dest) {
    if (S.busy || roomOpen()) return false;
    if (S.away && !onIsland() && S.where === 'velmarrow') { S.away = false; S.where = null; if (S.boat) S.boat.setVisible(true); }   // v36: you came home from Velmarrow by road
    if (S.away || onIsland()) return F.sailBack();
    dest = DESTS[dest] ? dest : 'brinehaven';
    if (!destReady(dest)) { rest(); return false; }
    closePicker();
    return !!safe(function () { return startCross('out', dest); }, 'sail');
  };
  F.sailBack = function () {
    if (S.busy || roomOpen()) return false;
    var dest = activeDest() || S.where || 'brinehaven', I = DESTS[dest].mod();
    if (!I || typeof I.leave !== 'function') { rest(); return false; }
    return !!safe(function () { return startCross('back', dest); }, 'sailBack');
  };
  F.where = function () { return S.where || null; };
  F.pick = function () { if (S.busy || roomOpen() || onIsland()) return false; return openPicker(); };
  F.closePicker = closePicker;
  F.dests = function () { return readyDests(); };
  F.busy = function () { return !!S.busy; };
  F.away = function () { return !!S.away; };
  F.zones = function () { return { sign: S.zoneSign || null, boat: S.zoneBoat || null }; };
  F.cancel = function () { var X = S.cross; if (X && !X.swapped && X.dir === 'out') { X.failed = false; } if (S.timer) { clearInterval(S.timer); S.timer = null; } removeOverlay(); S.cross = null; S.busy = false; if (S.boat && !S.away) S.boat.setVisible(true); };
  F._setClock = function (fn) { S.clock = fn; };
  F._state = function () { return { busy: S.busy, away: S.away, where: S.where || null, cross: S.cross ? { dir: S.cross.dir, dest: S.cross.dest, swapped: S.cross.swapped } : null, installed: S.installed }; };
  F._paint = function () { return { boat: paintBoat(), sign: paintSign().c, W: BW, H: BH }; };
  F._drawSea = function (cvsEl, dir, ms, t, dest) { var o = { cv: cvsEl, el: { clientWidth: cvsEl.width, clientHeight: cvsEl.height }, g: cvsEl.getContext('2d') }; S.opts = S.opts || {}; var keep = S.opts.getTime; S.opts.getTime = function () { return t; }; drawSea(o, { dir: dir, t: t, dest: dest || 'brinehaven' }, ms); S.opts.getTime = keep; };
  F._lastBoat = function () { return S.lastBoat || null; };   // v22: 'tempest' | 'belle' | 'plain' (which boat the last crossing frame drew)
  F._line = function (dir, dest) { return pickLine(dir, dest); };
  F.install = function (scene, opts) {
    if (!scene || !scene.add || !scene.textures) return false;
    S.scene = scene; S.opts = opts || {};
    if (S.installed) return true;
    var ok = safe(function () { buildVillage(scene); return true; }, 'build');
    if (!ok) return false;
    safe(function () { installInput(scene); }, 'input');
    var cam = scene.cameras && scene.cameras.main;
    safe(function () { if (cam && cam.getBounds) { var b = cam.getBounds(); S.vb = { x: b.x, y: b.y, w: b.width, h: b.height }; } });
    S.installed = true; return true;
  };
  F.update = function (time, delta) {
    if (!S.installed) return;
    var sc = S.scene, t = time || 0, k = nightOf(timeNow());
    safe(function () {
      if (S.cross) tickCross();
      if (S.boat && S.boat.visible) {
        var b = S.boatBase, ay = b.y + Math.sin(t / 900) * 1.3, ax = b.x + Math.sin(t / 1700) * 0.6, a = 1;
        if (S.arrive) {                    // the Belle slides back in from the south after a crossing home
          S.arrive.t += delta || 16; var u = Math.min(1, S.arrive.t / 1900), e = 1 - Math.pow(1 - u, 3);
          ax += (1 - e) * 120; ay += (1 - e) * 60; a = Math.min(1, u * 3); if (u >= 1) S.arrive = null;
        }
        S.boat.setPosition(ax, ay).setAlpha(a);
        if (S.foam) S.foam.setPosition(ax + 36, ay + 14).setAlpha(0.55 + 0.25 * Math.sin(t / 700)).setVisible(true);
        if (S.glowBoat) S.glowBoat.setPosition(ax - (BOAT_LAMP.x - BOX) * 2, ay + (BOAT_LAMP.y - BOY) * 2).setAlpha(k * (0.82 + 0.18 * Math.sin(t / 130 + 1)) * a);
        S.puffs.forEach(function (p, i) {   // pipe smoke from the dozing captain
          p.t += delta || 16; var u2 = (p.t % 3600) / 3600, hx0 = ax - (P(0.5, 0.38, 4)[0] - BOX) * 2 - 14, hy0 = ay + (P(0.5, 0.38, 4)[1] - BOY) * 2 - 22;
          p.im.setPosition(hx0 + Math.sin(u2 * 6 + i) * 4 - u2 * 8, hy0 - u2 * 30).setScale(1 + u2 * 1.4).setAlpha(Math.sin(u2 * Math.PI) * 0.5 * a);
        });
      }
      if (S.glowSign) S.glowSign.setAlpha(k * (0.85 + 0.15 * Math.sin(t / 150)));
    }, 'update');
    void sc;
  };
})();
