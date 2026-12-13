/* Griffinwood Village - js/pirate-rival.js  (v21)  The Slightly Damp Duchess: Saltfang Key's rival ship, and the daily cannon duel
 * Plain browser script; attaches GW.PirateRival. Load AFTER js/pirate-crew.js and js/island-art.js, BEFORE (or after) js/pirate-isle.js:
 * the isle calls GW.PirateRival.build(kit) at install time and GW.PirateRival.update(time, delta) every frame while it is on screen.
 * Fails soft: no rival module, no rival; no GW.PirateCrew, the deck room paints its own stand-ins.
 *
 * ORIGINALITY: the ship (purple sails, a teal hull that never quite dries, a duck figurehead in a crown), the crew, the jokes and every
 * pixel are original and painted in code here. Nods to other games are words only.
 *
 * The crew (looks are pushed into GW.PirateCrew.CHARACTERS with rival:true so GW.PirateCrew.ensure() paints 'gw-char-<id>';
 * js/pirate-life.js only walks the ids it has routines for, so these three stay aboard; their deck is js/interior-pirate2.js):
 *   duchess-marisol  Duchess Marisol Drenchwell (haughty captain, always slightly soggy)
 *   gully-brack      Gully Brack (enormous, gentle first mate)
 *   wren-splash      Puddle Splash (cabin kid, lookout)
 *
 * The cannon duel (time of day t, a game day is 120 s):
 *   t 0.400-0.500  the Duchess sails out from her mooring, trades broadsides with the Purring Tempest, then reverses home (with dignity)
 *   t 0.690-0.730  a short dusk rematch
 *   t 0.500-0.600 (and 0.730-0.760)  the aftermath: patched sails on both ships, both crews correcting the chalk scoreboard
 * Nobody is ever hurt. Hits knock off hats, hole sails (patched at once) and, once a duel, fire a cannonball made of socks.
 *
 * API
 *   GW.PirateRival.phase(t)        { mode: 'moored'|'out'|'fight'|'back', k: 0..1, duel: index|-1, after: bool }
 *   GW.PirateRival.isDuel(t) / isAfter(t)
 *   GW.PirateRival.CREW            the three looks  ·  GW.PirateRival.EGGS  { id: label } (room 'pirate')
 *   GW.PirateRival.build(kit)      called by js/pirate-isle.js (kit = its drawing helpers, see buildKit() there)
 *   GW.PirateRival.update(time, delta)   called by GW.Pirate.update while the isle is on screen
 *   GW.PirateRival.eggPos()        { id: { x, y } } world positions for the isle's egg stars; bindEgg(id, star, zone) lets a star ride the ship
 *   GW.PirateRival.bubbles()       how many duel shouts are showing (js/pirate-life.js counts them against its cap of 3)
 *   GW.PirateRival.ship()          { x, y, gx, gy, mode, visible }  ·  GW.PirateRival._debug()
 *
 * v22: every morning the Duchess sails to Griffinwood (js/duchess-visit.js draws her there, with her crew ashore on the south pier).
 *   GW.PirateRival.VISIT           { a: 0.215, b: 0.385, out: 0.016, back: 0.016 }  the morning trip, day fractions (before the 0.400 duel)
 *   GW.PirateRival.away(t)         true while the Duchess and her crew are away from Saltfang (the whole window, sailing out and back included)
 *   GW.PirateRival.visitPhase(t)   { mode: 'home'|'leaving'|'away'|'returning', k }   (Saltfang's view of the trip)
 *   GW.PirateRival.crewAboard(t)   false while away (for the duchess-deck room: nobody aboard, the ship is gone)
 *   On Saltfang she sails off west at the start, her mooring shows a buoy with a note while she is away, and she reverses home at the end.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var RV = (GW.PirateRival = GW.PirateRival || {});

  // ---------------------------------------------------------------- the crew's looks
  var CREW = [
    { id: 'duchess-marisol', name: 'Duchess Marisol Drenchwell', role: 'Captain of the Slightly Damp Duchess', style: 'sun', rival: true,
      skin: 0xeec4ac, hair: 0x3a2440, hat: 0x5a2a7a, coat: 0x2f7a7a, accent: 0xd8e0ec, sleeve: 0x5a2a7a, pants: 0x3a2a4a, shoe: 0x2a1c2a,
      lines: ['"I am not wet. I am DEWY. It is very fashionable at sea."', '"Goldmane calls that a broadside? I have had more dangerous baths."', '"Fetch me a towel. No, a DRY one. Do we have a dry one?"', '"One day this ship will be dry. And on that day, I shall be unbearable."', '"When I am not winning duels I rule Velmarrow. Far west. Lovely canals. It rains there only on important people."', '"Someone has to keep an eye on the sea level. Not me. Obviously. Ha."', '"My crown? I left it at home. It is. Busy."', '"If the water ever rises, I shall be VERY cross. It will not. But if it did."', '"The road to Velmarrow is closed for the winter mud. And the summer mud. It is a very muddy road."'] },
    { id: 'gully-brack', name: 'Gully Brack', role: 'First mate of the Duchess (enormous, gentle)', style: 'knit', rival: true,
      skin: 0xb88262, hair: 0x2a2026, hat: 0x2f7a7a, coat: 0x6a3a8a, accent: 0xe8d8a8, sleeve: 0x6a3a8a, pants: 0x3a3048, shoe: 0x2a2020,
      lines: ['Gully Brack wrings out his beard very carefully, so as not to upset it.', '"Her Grace says we won. I say we all did our best. Biscuit?"', '"I load the cannons. Gently. They have feelings."'] },
    { id: 'wren-splash', name: 'Puddle Splash', role: 'Cabin kid and lookout of the Duchess', style: 'cap', rival: true,
      skin: 0xf0c8a4, hair: 0x7a3a2a, hat: 0x7a46b0, coat: 0xe8d8b0, accent: 0x2f7a7a, pants: 0x4a4a6a, shoe: 0x4a3024,
      lines: ['"I can see the Tempest from here! And the Tempest\'s lookout! He is looking the wrong way!"', '"I am not a cabin kid, I am a cabin ADULT. Nearly."', '"Pip owes me a biscuit. Long story. Involves a bucket."'] }
  ];
  RV.CREW = CREW;
  (function () {
    var C = GW.PirateCrew;
    if (!C || !Array.isArray(C.CHARACTERS)) return;
    CREW.forEach(function (ch) { if (!C.byId || !C.byId(ch.id)) C.CHARACTERS.push(ch); });
  })();

  RV.EGGS = {
    'rival-duck-figurehead': 'The Duchess\'s figurehead is a duck in a crown. It is soaking wet. It looks like it has never once been dry, and has made its peace with that.',
    'rival-sock-cannonball': 'A cannonball made entirely of socks, lying on the beach. The Duchess ran out of shot. Nobody has claimed the socks. Nobody wants to.',
    'rival-scoreboard': 'The duel scoreboard, corrected so many times the chalk has given up. Current score: "TEMPEST: WINNING. DUCHESS: ALSO WINNING."'
  };

  // ---------------------------------------------------------------- the timeline
  var DUELS = [{ a: 0.400, b: 0.500, out: 0.016, back: 0.014 }, { a: 0.690, b: 0.730, out: 0.009, back: 0.008 }];
  var AFTER = [[0.500, 0.600], [0.730, 0.760]];
  function frac(t) { t = Number(t) || 0; return ((t % 1) + 1) % 1; }
  function phase(t) {
    t = frac(t);
    var i, D;
    for (i = 0; i < DUELS.length; i++) {
      D = DUELS[i];
      if (t >= D.a && t < D.b) {
        if (t < D.a + D.out) return { mode: 'out', k: (t - D.a) / D.out, duel: i, after: false };
        if (t >= D.b - D.back) return { mode: 'back', k: (t - (D.b - D.back)) / D.back, duel: i, after: false };
        return { mode: 'fight', k: (t - D.a - D.out) / (D.b - D.back - D.a - D.out), duel: i, after: false };
      }
    }
    for (i = 0; i < AFTER.length; i++) if (t >= AFTER[i][0] && t < AFTER[i][1]) return { mode: 'moored', k: (t - AFTER[i][0]) / (AFTER[i][1] - AFTER[i][0]), duel: i, after: true };
    return { mode: 'moored', k: 0, duel: -1, after: false };
  }
  RV.phase = phase;
  RV.isDuel = function (t) { return phase(t).mode !== 'moored'; };
  RV.isAfter = function (t) { return !!phase(t).after; };
  RV.DUELS = DUELS; RV.AFTER = AFTER;
  // v22: the morning trip to Griffinwood (js/duchess-visit.js reads this same window)
  var VISIT = { a: 0.215, b: 0.385, out: 0.016, back: 0.016 };
  function visitPhase(t) {
    t = frac(t); var V = VISIT;
    if (t < V.a || t >= V.b) return { mode: 'home', k: 0 };
    if (t < V.a + V.out) return { mode: 'leaving', k: (t - V.a) / V.out };
    if (t >= V.b - V.back) return { mode: 'returning', k: (t - (V.b - V.back)) / V.back };
    return { mode: 'away', k: (t - V.a - V.out) / (V.b - V.back - V.a - V.out) };
  }
  RV.VISIT = VISIT; RV.visitPhase = visitPhase;
  RV.away = function (t) { return visitPhase(t).mode !== 'home'; };
  RV.crewAboard = function (t) { return !RV.away(t); };

  // where she lies: moored off the south beach, and the duelling spot out in the open water south-west of the Tempest
  var MOOR = { gx: 27.4, gy: 22.9 }, DUEL = { gx: 17.15, gy: 29.15 };            // she sails west, bow first, and reverses home
  RV.MOOR = MOOR; RV.DUEL_AT = DUEL;
  var SCORE = { gx: 19, gy: 13 }, SOCK = { gx: 22.3, gy: 15.2 };
  RV.SCOREBOARD = SCORE; RV.SOCK = SOCK;

  var S = { built: false };
  function warn() { if (root.console) console.warn.apply(console, ['[GW.PirateRival]'].concat([].slice.call(arguments))); }
  function safe(tag, fn, d) { try { return fn(); } catch (e) { warn(tag, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); return d; } }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function h2(i, j) { var n = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }

  // =====================================================================================================
  // art (all painted here)
  // =====================================================================================================
  var SAIL = [0x2e1848, 0x4a2a72, 0x6a409c, 0x8e62c4, 0xb894e2];
  var DAMP = [0x123638, 0x1c4e52, 0x2a6a6c, 0x438c88, 0x6ab0a8];
  // drawn side-on to the camera (bow to the left of the screen): model s runs along the ship, t across it
  function artDuchess() {
    var IA = GW.IslandArt, HL = 2.4, HW = 0.82, i;
    var masts = [{ s: -0.95, h: 100, sails: [[46, 72], [76, 94]] }, { s: 0.85, h: 120, sails: [[50, 84], [88, 112]], crown: 0 }];
    function prof(s) { var q = clamp((s + HL) / (2 * HL), 0, 1); var bow = q < 0.32 ? Math.pow(q / 0.32, 0.6) : 1; var st = q > 0.86 ? 1 - (q - 0.86) * 1.3 : 1; return bow * st; }
    function topZ(s) { return 20 + (s > 1.5 ? 10 : 0) + (s < -1.9 ? (-1.9 - s) * 7 : 0); }
    var RT = Math.SQRT1_2;
    function ST(a, b) { return [(a - b) * RT, (a + b) * RT]; }                          // model (s along, t across) from plan (a, b)
    var FH = { s: -HL - 0.12, z: 31 };                                               // the duck's head
    var BR = 0.62, CB = Math.cos(BR), SB = Math.sin(BR);                              // the yards are braced round, so the sails face the camera
    function solid(a, b, z) {
      var q = ST(a, b), s = q[0], t = q[1], k;
      if (z < 0 || t > 0.95 || t < -0.95 || s < -HL - 0.62 || s > HL + 0.12) return 0;
      if (z > 34 && Math.abs(s + 0.05) > 1.75 && !(z >= 118)) return 0;
      // the duck figurehead: a neck rising off the stem, a round head, an orange beak and a little gold crown
      var nk = (s - (-HL + 0.02)) / 0.2, nz = (z - 22) / 8;
      if (nk * nk + (t / 0.17) * (t / 0.17) + nz * nz < 1 && z > 16) return 11;
      var hs = (s - FH.s) / 0.22, ht = t / 0.17, hz = (z - FH.z) / 5.5;
      if (hs * hs + ht * ht + hz * hz < 1) return 11;
      if (s < FH.s - 0.16 && s > FH.s - 0.42 && Math.abs(t) < 0.07 && z >= FH.z - 2 && z <= FH.z) return 12;
      if (z >= FH.z + 5 && z <= FH.z + 6 && Math.abs(s - FH.s) < 0.12 && Math.abs(t) < 0.11) return 13;
      if (z >= FH.z + 7 && z <= FH.z + 9 && Math.abs(Math.abs(s - FH.s) - 0.09) < 0.035 && Math.abs(Math.abs(t) - 0.08) < 0.035) return 13;
      // masts, crow's nest, yards, bellied sails
      for (i = 0; i < masts.length; i++) {
        var M = masts[i];
        if (Math.abs(s - M.s) < 0.07 && Math.abs(t) < 0.07 && z < M.h) return 3;
        if (i === 1 && z >= M.h - 20 && z < M.h - 16 && Math.abs(Math.hypot(t, s - M.s) - 0.19) < 0.05) return 3;
        var ds = s - M.s, yw = ds * SB + t * CB, yn = ds * CB - t * SB;                  // along the yard / across it
        for (k = 0; k < M.sails.length; k++) {
          var sz = M.sails[k], wid = 0.8 - k * 0.14;
          if (z >= sz[1] && z < sz[1] + 2 && Math.abs(yn + 0.04) < 0.045 && Math.abs(yw) < wid + 0.08) return 3;
          if (z >= sz[0] && z < sz[1] && Math.abs(yw) < wid) {
            var bil = -0.15 * (1 - Math.pow(yw / wid, 2)) * Math.sin(Math.PI * (z - sz[0]) / (sz[1] - sz[0]));
            if (Math.abs(yn - (-0.08 + bil)) < 0.04) return (k === 0 && M.crown === 0) ? 9 : 8;
          }
        }
      }
      if (z >= 118 && z < 126 && Math.abs(t) < 0.03 && s < 0.85 && s > 0.85 - 0.5 + (z - 118) * 0.04) return 10;    // pennant
      if (Math.abs(s) > HL) return 0;
      if (s < -HL + 0.55 && z < (-HL + 0.55 - s) * 26) return 0;                      // the stem rakes back from the waterline
      if (s > HL - 0.35 && z < (s - HL + 0.35) * 30) return 0;                         // and the stern overhangs
      var w = HW * prof(s) * (z < 4 ? 0.8 + z * 0.05 : 1), tz = topZ(s);
      if (Math.abs(t) > w || z > tz + 3) return 0;
      if (z > tz) { if (Math.abs(t) > w - 0.06 && (Math.floor((s + 4) * 4) % 2 === 0 || z === tz + 3)) return 2; return 0; }
      if (Math.abs(t) > w - 0.07) return 1;
      if (s > 1.5 && z > 18 && s < HL - 0.08) return 1;
      if (z === tz || z === tz - 1) return 4;
      return 0;
    }
    var faceSide = 'L', faceBack = 'R';
    function color(a, b, z, face, m) {
      var q = ST(a, b), s = q[0], t = q[1], hx = Math.floor(s * 20 + t * 7), hy = Math.floor(z), sh = function (r, d) { return IA.shade(r, face, d, hx, hy); };
      if (m === 11) return sh([0x7a5a10, 0xb08a1c, 0xe0b830, 0xf4d454, 0xfff09a], 0.2 + (z > FH.z + 2 ? 0.4 : 0));
      if (m === 12) return sh([0x7a3a10, 0xb05a18, 0xe07a28, 0xf89a40, 0xffc070], 0.2);
      if (m === 13) return sh([0x6a4a14, 0x9a6e20, 0xc89a34, 0xe8c050, 0xfae08a], 0.6);
      if (m === 8 || m === 9) {
        var seam = (Math.floor((t + 1) * 6) % 2) ? 0.25 : -0.15;
        if (m === 9) {                                                               // a gold crown on the mainsail
          var yy = (s - masts[1].s) * SB + t * CB, pz = (z - 50) / 34, cu = Math.abs(yy) / 0.32;
          var band = pz > 0.32 && pz < 0.5 && cu < 1, pts = pz >= 0.5 && pz < 0.74 && (Math.abs(yy) < 0.05 || Math.abs(Math.abs(yy) - 0.24) < 0.05) && pz < 0.74 - Math.abs(yy) * 0.3;
          if (band || pts) return sh([0x6a4a14, 0x9a6e20, 0xc89a34, 0xe8c050, 0xfae08a], band ? 0.4 : 0.8);
        }
        var drip = h2(Math.floor((t + 2) * 14), 3) > 0.72 && z < 66 ? -0.5 : 0;      // damp streaks down the canvas
        return sh(SAIL, seam + 0.4 + drip + (z % 8 === 0 ? -0.5 : 0));
      }
      if (m === 10) return sh(DAMP, 1.2);
      if (m === 3) return sh([0x1e1618, 0x34252a, 0x4e3836, 0x6c5046, 0x8e6e5a], 0.6);
      if (m === 2) return sh(IA.RAMP.white, -0.6);
      if (m === 4) {
        var pud = IA.fbm(s * 3 + 2, t * 3 + 7) > 0.62;                                // puddles on deck
        if (pud) return sh([0x2a4a6a, 0x3a6a8a, 0x5a8aaa, 0x8ab8d0, 0xc8e4f0], 0.2);
        return sh([0x3a2c22, 0x5a4232, 0x7a5c44, 0x9a7a5a, 0xbaa078], (Math.floor(t * 12) % 2) ? -0.5 : 0);
      }
      if (z < 3) return sh([0x1e3a2c, 0x2c5a3a, 0x3e7a48, 0x5a9a58, 0x7cba6c], -0.2);
      if (z >= 13 && z < 15) return sh(IA.RAMP.white, -0.2);                        // silver stripe
      if (face !== 'T' && t > 0 && z >= 7 && z < 11 && s > -1.8 && s < 1.3) {        // gunports (the near side)
        var gp = ((s + 1.8) % 0.62 + 0.62) % 0.62;
        if (gp > 0.18 && gp < 0.38) return (gp < 0.22 || gp > 0.34 || z === 7 || z === 10) ? sh(IA.RAMP.white, -1) : 0x140c18;
      }
      if (s > HL - 0.12 && z > 20 && face !== 'T') {                                 // stern windows
        var wq = ((t + 1) % 0.4 + 0.4) % 0.4;
        if (z > 22 && z < 28 && wq > 0.1 && wq < 0.3) return [sh(IA.RAMP.glass, 0), 0xffcf6a];
      }
      var wet = h2(Math.floor((s + 3) * 9), 11) > 0.66 ? -0.7 : 0;                     // dark wet streaks running down the planks
      var pl = Math.floor(z / 3), d = (z % 3 === 0 ? -0.7 : 0.1) + (h2(pl, Math.floor(s * 3)) - 0.5) * 0.4;
      return sh(DAMP, d + 0.4 + (z > 6 ? wet : 0));
    }
    var EX = (HL + 0.7) * RT + 1.1 * RT + 0.1;
    var o = IA.vox({ a0: -EX, a1: EX, b0: -EX, b1: EX, zmax: 128, solid: solid, color: color });
    var g = o.c.getContext('2d'), P = function (t, s, z) { var a = (s + t) * RT, b = (t - s) * RT; return [o.ax + (a - b) * 16, o.ay + (a + b) * 8 - z]; };
    g.globalAlpha = 0.8;
    function ln(p, q2) { IA.line(g, Math.round(p[0]), Math.round(p[1]), Math.round(q2[0]), Math.round(q2[1]), 0x2e2238); }
    masts.forEach(function (M) { ln(P(0, M.s, M.h - 4), P(0.8, M.s + 0.45, 22)); ln(P(0, M.s, M.h - 4), P(-0.8, M.s + 0.45, 22)); });
    ln(P(0, masts[0].s, masts[0].h - 2), P(0, -HL - 0.5, 28)); ln(P(0, masts[1].s, masts[1].h - 2), P(0, masts[0].s, masts[0].h - 6));
    g.globalAlpha = 1;
    o.sails = masts.map(function (M) { return P(0, M.s - 0.08, (M.sails[0][0] + M.sails[0][1]) / 2); }).concat(masts.map(function (M) { return P(0, M.s - 0.08, (M.sails[1][0] + M.sails[1][1]) / 2); }));
    o.fig = P(0, FH.s, FH.z + 2);
    o.deck = P(0, 0, 24);
    o.rail = [-1.4, -0.4, 0.6].map(function (s) { return P(-0.7, s, 22); });                              // where her guns fire from (the far rail, facing the Tempest)
    o.lamps = [P(0.5, HL - 0.05, 34), P(-0.5, HL - 0.05, 34)];
    o.hat = P(0, 1.6, 30);
    return o;
  }
  function cnv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function outl(o, col) {
    var w = o.c.width, h = o.c.height, id = o.g.getImageData(0, 0, w, h), d = id.data, hit = [], x, y;
    function op(xx, yy) { return xx >= 0 && yy >= 0 && xx < w && yy < h && d[(yy * w + xx) * 4 + 3] > 100; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { if (d[(y * w + x) * 4 + 3] > 40) continue; if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) hit.push([x, y]); }
    o.g.fillStyle = col || '#2b2140'; hit.forEach(function (q) { o.g.fillRect(q[0], q[1], 1, 1); });
    return o;
  }
  function artBall() { var o = cnv(6, 6); rect(o.g, 1, 1, 4, 4, '#2a2630'); rect(o.g, 2, 1, 2, 1, '#5a5664'); rect(o.g, 1, 2, 1, 1, '#4a4654'); return outl(o, '#141018'); }
  function artSock() {                                                                // a striped sock, balled up just enough to fire
    var o = cnv(10, 10), g = o.g;
    rect(g, 3, 1, 4, 6, '#f2ece0'); rect(g, 3, 6, 6, 3, '#f2ece0'); rect(g, 3, 2, 4, 1, '#c8363a'); rect(g, 3, 4, 4, 1, '#2f6aa8'); rect(g, 7, 7, 2, 2, '#c8363a'); rect(g, 3, 1, 4, 1, '#c8363a');
    return outl(o, '#2b2140');
  }
  function artSockPile() {                                                            // the sock cannonball on the beach (egg)
    var o = cnv(22, 14), g = o.g, cols = ['#f2ece0', '#c8363a', '#2f6aa8', '#e8c04a', '#7a46b0', '#5aa04a'];
    [[3, 6, 5, 6], [7, 4, 6, 7], [12, 5, 6, 6], [6, 1, 8, 5], [10, 8, 7, 4], [2, 9, 6, 4]].forEach(function (q, i) {
      rect(g, q[0], q[1], q[2], q[3], cols[i % cols.length]); rect(g, q[0], q[1] + 1, q[2], 1, cols[(i + 2) % cols.length]);
      if (q[3] > 4) rect(g, q[0], q[1] + 3, q[2], 1, cols[(i + 4) % cols.length]);
    });
    rect(g, 16, 2, 2, 5, '#f2ece0'); rect(g, 16, 2, 2, 1, '#c8363a'); rect(g, 17, 6, 3, 2, '#f2ece0');           // one sock escaping
    return outl(o, '#2b2140');
  }
  function artHat() {                                                                 // the Duchess's best tricorn, with a damp plume
    var o = cnv(16, 10), g = o.g;
    rect(g, 1, 6, 14, 2, '#3a1a52'); rect(g, 3, 3, 10, 4, '#5a2a7a'); rect(g, 5, 2, 6, 1, '#6a3a8a'); rect(g, 1, 5, 2, 1, '#d8e0ec'); rect(g, 13, 5, 2, 1, '#d8e0ec');
    rect(g, 9, 0, 1, 3, '#f0e8f8'); rect(g, 10, 0, 3, 1, '#f0e8f8'); rect(g, 11, 1, 2, 1, '#c8b8e0');
    return outl(o, '#2b2140');
  }
  function artPatch(knit) {                                                           // a sail patch: canvas (Duchess) or knitted (Tempest)
    var o = cnv(10, 8), g = o.g;
    rect(g, 1, 1, 8, 6, knit ? '#e8b84a' : '#e6d8b8');
    if (knit) { for (var x = 1; x < 9; x += 2) rect(g, x, 1, 1, 6, '#d09a34'); rect(g, 1, 3, 8, 1, '#f4d88a'); }
    else { rect(g, 1, 1, 8, 1, '#c8b898'); rect(g, 2, 4, 6, 1, '#d4c4a4'); }
    for (var i = 1; i < 9; i += 2) { rect(g, i, 0, 1, 1, '#6a4a3a'); rect(g, i, 7, 1, 1, '#6a4a3a'); }
    return outl(o, '#3a2a30');
  }
  function artSplash() {                                                              // 4 frames of a water column, 14x18
    var o = cnv(56, 18), g = o.g;
    for (var f = 0; f < 4; f++) {
      var ox = f * 14, hgt = [6, 14, 11, 4][f], wid = [4, 6, 9, 12][f];
      rect(g, ox + 7 - wid / 2, 17 - 2, wid, 2, '#cfeef0');
      if (f < 3) { rect(g, ox + 6, 17 - hgt, 2, hgt - 1, '#f4fcff'); rect(g, ox + 5, 17 - hgt + 2, 4, hgt - 3, '#bfe6ec'); }
      if (f >= 1) { rect(g, ox + 2, 17 - hgt + 3, 1, 2, '#e8f8fc'); rect(g, ox + 11, 17 - hgt + 4, 1, 2, '#e8f8fc'); }
      if (f === 3) { rect(g, ox + 1, 14, 2, 1, '#e8f8fc'); rect(g, ox + 11, 13, 2, 1, '#e8f8fc'); }
    }
    return o;
  }
  // the chalk scoreboard on its easel: four states of an argument
  var CH = { T: ['111', '010', '010', '010', '010'], E: ['111', '100', '110', '100', '111'], M: ['101', '111', '111', '101', '101'], P: ['110', '101', '110', '100', '100'], S: ['011', '100', '010', '001', '110'], D: ['110', '101', '101', '101', '110'], U: ['101', '101', '101', '101', '111'], C: ['011', '100', '100', '100', '011'], H: ['101', '101', '111', '101', '101'], '?': ['110', '001', '010', '000', '010'], '!': ['010', '010', '010', '000', '010'] };
  function chalkText(g, s, x, y, col) { for (var i = 0; i < s.length; i++) { var gl = CH[s[i]]; if (gl) gl.forEach(function (row, r) { for (var c = 0; c < 3; c++) if (row[c] === '1') rect(g, x + i * 4 + c, y + r, 1, 1, col); }); } }
  function artBoard() {
    var W = 42, H = 40, o = cnv(W * 4, H), g = o.g;
    for (var f = 0; f < 4; f++) {
      var x0 = f * W;
      // easel legs
      rect(g, x0 + 5, 10, 2, 30, '#6a4428'); rect(g, x0 + 35, 10, 2, 30, '#6a4428'); rect(g, x0 + 20, 6, 2, 30, '#5a3820');
      // board
      rect(g, x0 + 1, 4, 40, 26, '#7a5030'); rect(g, x0 + 2, 5, 38, 24, '#2a3a34'); rect(g, x0 + 2, 5, 38, 1, '#3a4a44');
      rect(g, x0 + 21, 7, 1, 20, '#c8d0c8');                                           // centre line
      chalkText(g, 'TEMP', x0 + 4, 7, '#e8ece4'); chalkText(g, 'DUCH', x0 + 24, 7, '#e8ece4');
      var base = [4, 4], marks = [[base[0], base[1]], [base[0] + 1, base[1]], [base[0] + 1, base[1] + 1], [base[0] + 1, base[1] + 1]][f];
      [[0, 5], [1, 25]].forEach(function (col, side) {
        var n = marks[side];
        for (var k = 0; k < n; k++) { var gx = x0 + col[1] + (k % 5) * 2 + (k >= 5 ? 0 : 0), gy = 15 + Math.floor(k / 5) * 6; if (k % 5 === 4) { for (var d = 0; d < 9; d++) rect(g, gx - 8 + d, gy + 3 - Math.floor(d / 3), 1, 1, '#f4f4ec'); } else rect(g, gx, gy, 1, 5, '#f4f4ec'); }
      });
      if (f === 2) { for (var q = 0; q < 8; q++) rect(g, x0 + 5 + q, 21 - (q >> 1), 1, 1, '#e86a6a'); chalkText(g, '?', x0 + 15, 22, '#e86a6a'); }     // the Duchess crossed one out
      if (f === 3) { chalkText(g, '?!', x0 + 7, 22, '#f4e08a'); chalkText(g, '!', x0 + 30, 22, '#f4e08a'); rect(g, x0 + 27, 25, 7, 1, '#f4e08a'); }
      rect(g, x0 + 3, 29, 36, 2, '#8a5a3a'); rect(g, x0 + 7, 28, 3, 1, '#f4f4ec');                // the chalk ledge (and a stub of chalk)
    }
    return { o: outl(o, '#2b2140'), W: W, H: H };
  }

  // =====================================================================================================
  // build (inside the isle's install)
  // =====================================================================================================
  // v22: a red-and-white mooring buoy with a little purple pennant and a note tied on with string (18 x 24)
  function artBuoy() {
    var o = cnv(18, 26), g = o.g;
    rect(g, 6, 2, 1, 12, '#4a3a4a'); rect(g, 7, 2, 6, 4, '#7a46b0'); rect(g, 7, 3, 4, 1, '#9a6ad0');                   // the pole and pennant
    rect(g, 4, 12, 9, 3, '#e8e0d0'); rect(g, 3, 15, 11, 3, '#c83a3a'); rect(g, 3, 18, 11, 3, '#e8e0d0'); rect(g, 4, 21, 9, 2, '#c83a3a');
    rect(g, 4, 15, 1, 6, '#f06a5a'); rect(g, 12, 15, 1, 6, '#8a2a2a');
    rect(g, 9, 8, 6, 5, '#f4ecd8'); rect(g, 10, 9, 4, 1, '#6a5a4a'); rect(g, 10, 11, 3, 1, '#6a5a4a'); rect(g, 8, 8, 1, 1, '#8a7a5a');   // the note
    return outl(o);
  }
  var BUOY_LINES = ['A buoy where the Duchess should be. A soggy note is tied to it: "Gone to Griffinwood for a towel. Back for the duel. Do NOT touch my mooring, Goldmane. -M.D."',
    'The Duchess\'s empty mooring. Somebody has added to the note in pencil: "Bring us back a biscuit. -Pip". Somebody else: "No. -M.D."'];
  RV.build = function (kit) {
    if (S.built || !kit || !kit.scene || !GW.IslandArt) return false;
    S.kit = kit; var sc = kit.scene, t0 = Date.now();
    var one = artDuchess(); S.art = { cruise: one, broad: one };
    function img(key, canvas, ax, ay) { var k = kit.tex('rv-' + key, canvas); return kit.reg(sc.add.image(0, 0, k).setOrigin(ax / canvas.width, ay / canvas.height).setScale(2)); }
    S.hull = {}; S.glow = {};
    ['cruise'].forEach(function (n) {
      var A = S.art[n];
      S.hull[n] = img('ship-' + n, A.c, A.ax, A.ay).setAlpha(0);
      if (A.glow) S.glow[n] = img('ship-' + n + '-g', A.glow, A.ax, A.ay).setBlendMode(kit.BM('ADD')).setDepth(kit.DEPTH.win).setAlpha(0);
    });
    var fr = kit.foamTex ? kit.foamTex(120) : null;
    if (fr) S.foam = kit.reg(sc.add.image(0, 0, fr).setScale(2).setDepth(kit.DEPTH.waterfx + 8).setAlpha(0.6));
    S.lamps = [kit.light(0, 0, 0, 150, 4.1, { k: 0.75 }), kit.light(0, 0, 0, 150, 4.6, { k: 0.75 })];
    // patches (two on the Duchess, one knitted one on the Tempest)
    var pk = kit.tex('rv-patch', artPatch(false).c), pk2 = kit.tex('rv-patch-k', artPatch(true).c);
    S.patches = [0, 1].map(function () { return kit.reg(sc.add.image(0, 0, pk).setScale(2).setAlpha(0)); });
    S.tpatch = kit.reg(sc.add.image(0, 0, pk2).setScale(2).setAlpha(0));
    // shots, splashes, smoke, the flying hat
    var bk = kit.tex('rv-ball', artBall().c), sk = kit.tex('rv-sock', artSock().c);
    S.ballKey = bk; S.sockKey = sk;
    S.balls = []; for (var i = 0; i < 6; i++) S.balls.push({ img: kit.reg(sc.add.image(0, 0, bk).setScale(2).setDepth(700000).setAlpha(0)), live: false });
    var sp = artSplash(), spk = kit.tex('rv-splash', sp.c), T = sc.textures.get(spk);
    for (i = 0; i < 4; i++) if (T && T.add && !(T.has && T.has('f' + i))) T.add('f' + i, 0, i * 14, 0, 14, 18);
    S.splashes = []; for (i = 0; i < 6; i++) S.splashes.push({ img: kit.reg(sc.add.image(0, 0, spk, 'f0').setOrigin(0.5, 1).setScale(2).setDepth(600000).setAlpha(0)), live: false });
    var smk = kit.radialTex('rv-smoke', 32, [[0, 'rgba(236,232,240,0.95)'], [0.6, 'rgba(206,204,218,0.45)'], [1, 'rgba(200,200,215,0)']]);
    var flk = kit.radialTex('rv-flash', 32, [[0, 'rgba(255,250,220,1)'], [0.35, 'rgba(255,200,110,0.7)'], [1, 'rgba(255,160,80,0)']]);
    S.smoke = []; for (i = 0; i < 12; i++) S.smoke.push({ img: kit.reg(sc.add.image(0, 0, smk).setDepth(650000).setAlpha(0)), live: false });
    S.flashes = []; for (i = 0; i < 4; i++) S.flashes.push({ img: kit.reg(sc.add.image(0, 0, flk).setBlendMode(kit.BM('ADD')).setDepth(kit.DEPTH.pool + 2).setAlpha(0)), live: false });
    S.hat = { img: kit.reg(sc.add.image(0, 0, kit.tex('rv-hat', artHat().c)).setScale(2).setDepth(700001).setAlpha(0)), live: false };
    // the scoreboard and the sock pile, on the south beach
    var bd = artBoard(), bkey = kit.tex('rv-board', bd.o.c), BT = sc.textures.get(bkey);
    for (i = 0; i < 4; i++) if (BT && BT.add && !(BT.has && BT.has('f' + i))) BT.add('f' + i, 0, i * bd.W, 0, bd.W, bd.H);
    var bp = kit.iso(SCORE.gx, SCORE.gy);
    S.board = kit.reg(sc.add.image(bp.x, bp.y + 8, bkey, 'f0').setOrigin(0.5, 1).setScale(2).setDepth(kit.depth(SCORE.gx, SCORE.gy) + 3));
    S.boardAt = { x: bp.x, y: bp.y + 8 - bd.H * 2 };
    if (kit.shadow) kit.shadow(SCORE.gx + 0.1, SCORE.gy + 0.1, 56, 50);
    S.boardF = 0;
    var spp = kit.iso(SOCK.gx, SOCK.gy), sockPile = artSockPile();
    S.sock = kit.reg(sc.add.image(spp.x, spp.y, kit.tex('rv-sockpile', sockPile.c)).setOrigin(0.5, 0.85).setScale(2).setDepth(kit.depth(SOCK.gx, SOCK.gy) + 2));
    S.sockAt = { x: spp.x, y: spp.y - 14 };
    // click zones (the ship's zone follows her)
    S.shipZone = kit.zone('duchess', 0, 0, 200, 220, { label: 'The Slightly Damp Duchess', pri: 1, act: function () { clickShip(); } });
    kit.zone('scoreboard', bp.x, bp.y - 36, 70, 80, { label: 'Duel scoreboard', pri: 2, lines: BOARD_LINES });
    kit.zone('sockpile', spp.x, spp.y - 10, 50, 36, { label: 'Socks?', pri: 1, lines: ['A heap of socks on the sand, still smoking slightly.'] });
    // v22: the mooring buoy with a note, shown while she is away at Griffinwood
    var mp = kit.iso(MOOR.gx, MOOR.gy), bu = artBuoy();
    S.buoy = kit.reg(sc.add.image(mp.x, mp.y + 14, kit.tex('rv-buoy', bu.c)).setOrigin(0.5, 0.86).setScale(2).setDepth(kit.depth(MOOR.gx, MOOR.gy) + 4).setAlpha(0));
    S.buoyZone = kit.zone('duchess-buoy', -99999, -99999, 60, 70, { label: 'An empty mooring', pri: 1, lines: BUOY_LINES });
    S.buoyAt = { x: mp.x, y: mp.y - 10 };
    S.bubs = []; S.nextShot = 0; S.shotN = 0; S.inFight = false; S.lastSfx = 0; S.eggBind = {};
    if (GW.Pirate && GW.Pirate.on) GW.Pirate.on(function (ev) { if (ev !== 'leave') return; (S.bubs || []).forEach(function (b) { try { b.t.destroy(); } catch (e) { /* gone */ } }); S.bubs = []; });   // no shout left floating over the village
    S.built = true; S.buildMs = Date.now() - t0;
    place(phase(kit.getT()), 0);
    return true;
  };
  var BOARD_LINES = ['The duel scoreboard. Both crews have tallied. Both crews have rubbed out the other crew\'s tallies. Both crews are winning.', 'In chalk, in two handwritings: "TEMPEST WON" "NO WE DID" "DID NOT" "DID TOO (signed, Her Grace)".', 'At the bottom, very small: "Squawkins has audited this board. It is a draw. Nobody is happy."'];

  function clickShip() {
    var kit = S.kit, ph = phase(kit.getT()), p = S.pos, vp = visitPhase(kit.getT());
    if (vp.mode !== 'home') { kit.say(p.x, p.y - 150, vp.mode === 'returning' ? 'The Duchess is reversing onto her mooring. With great dignity. Please do not watch.' : 'The Duchess is heading off to Griffinwood. Puddle shouts from the rigging: "Back for the duel!"'); return; }
    if (ph.mode !== 'moored') { kit.say(p.x, p.y - 150, ph.mode === 'back' ? 'The Duchess is reversing home. With great dignity. Please do not watch.' : 'Not now! The Duchess is busy losing a duel. (She says she is winning.)'); return; }
    kit.enterRoom('duchess-deck', p.x, p.y - 100, 'Gully Brack waves from the rail: "Her Grace is not receiving visitors. She is drying."');
  }

  // where she is and which way she points, for a phase
  function shipPlace(ph, time) {
    var a = MOOR, b = DUEL, k = 0, art = 'cruise', g;
    if (ph.mode === 'out') { k = ease(ph.k); }
    else if (ph.mode === 'fight') { k = 1; }
    else if (ph.mode === 'back') { k = 1 - ease(ph.k); }
    g = { gx: a.gx + (b.gx - a.gx) * k, gy: a.gy + (b.gy - a.gy) * k };
    if (ph.mode === 'fight') { var dr = Math.sin((time || 0) * 0.0009) * 0.12; g.gx += dr; g.gy += dr; }
    var vp = visitPhase(S.kit ? S.kit.getT() : 0), vk = 0, alpha = 1;                    // v22: off to Griffinwood (west, bow first), home again in reverse
    if (vp.mode === 'leaving') { vk = ease(vp.k); alpha = vp.k < 0.55 ? 1 : 1 - (vp.k - 0.55) / 0.45; }
    else if (vp.mode === 'returning') { vk = 1 - ease(vp.k); alpha = vp.k > 0.45 ? 1 : vp.k / 0.45; }
    else if (vp.mode === 'away') return { gx: MOOR.gx + 60, gy: MOOR.gy + 60, art: art, alpha: 0, away: true };
    if (vk) g = { gx: MOOR.gx + (b.gx - MOOR.gx) * vk, gy: MOOR.gy + (b.gy - MOOR.gy) * vk };
    return { gx: g.gx, gy: g.gy, art: art, alpha: alpha, away: false };
  }
  function place(ph, time) {
    var kit = S.kit, q = shipPlace(ph, time), p = kit.iso(q.gx, q.gy), bob = Math.round(Math.sin((time || 0) * 0.0013 + 1) * 1) * 2;
    var tilt = ph.mode === 'fight' ? Math.sin((time || 0) * 0.002) * 0.012 : 0;
    S.pos = { x: p.x, y: p.y + bob, gx: q.gx, gy: q.gy, art: q.art };
    ['cruise'].forEach(function (n) {
      var on = n === q.art ? (q.alpha == null ? 1 : q.alpha) : 0, im = S.hull[n];
      im.setPosition(p.x, p.y + 6 + bob).setDepth(kit.depth(q.gx, q.gy) + 6).setAlpha(on).setRotation(tilt);
      if (S.glow[n]) S.glow[n].setPosition(p.x, p.y + 6 + bob).setRotation(tilt).gwOn = on;
    });
    if (S.foam) S.foam.setPosition(p.x, p.y + 10);
    if (S.buoy) {                                                                         // v22: the buoy marks her empty mooring
      var vb = visitPhase(kit.getT()), ba = vb.mode === 'away' ? 1 : vb.mode === 'leaving' ? Math.max(0, (vb.k - 0.4) / 0.6) : vb.mode === 'returning' ? Math.max(0, 1 - vb.k / 0.6) : 0;
      S.buoy.setAlpha(ba).setY(S.buoyAt.y + 24 + Math.round(Math.sin((time || 0) * 0.002) * 1.5) * 2);
      var bz = S.buoyZone; if (bz) { if (ba > 0.5) { bz.x0 = S.buoyAt.x - 30; bz.x1 = S.buoyAt.x + 30; bz.y0 = S.buoyAt.y - 30; bz.y1 = S.buoyAt.y + 40; } else { bz.x0 = bz.x1 = bz.y0 = bz.y1 = -99999; } }
    }
    var A = S.art[q.art];
    function wp(pt) { return { x: p.x + (pt[0] - A.ax) * 2, y: p.y + 6 + bob + (pt[1] - A.ay) * 2 }; }
    S.wp = wp;
    A.lamps.forEach(function (l, j) { var w = wp(l); S.lamps[j][0].img.setPosition(w.x, w.y); S.lamps[j][1].img.setPosition(w.x, w.y + 70); });
    var z = S.shipZone; if (z) { var c = wp(A.deck); z.x0 = c.x - 100; z.x1 = c.x + 100; z.y0 = c.y - 170; z.y1 = c.y + 60; z.area = 200 * 230; }
    // the figurehead's egg star rides along
    var eb = S.eggBind['rival-duck-figurehead'];
    if (eb) {
      var f = wp(A.fig), dx = f.x - eb.x, dy = f.y - eb.y;
      if (dx || dy) {
        [eb.star, eb.star && eb.star.gwGlow, eb.star && eb.star.gwRing].forEach(function (o) { if (o && o.setPosition) o.setPosition(o.x + dx, o.y + dy); });
        if (eb.zone) { eb.zone.x0 += dx; eb.zone.x1 += dx; eb.zone.y0 += dy; eb.zone.y1 += dy; }
        eb.x = f.x; eb.y = f.y;
      }
    }
    return q;
  }
  RV.eggPos = function () {
    var out = {};
    var A = S.art && S.art.cruise, p = S.kit ? S.kit.iso(MOOR.gx, MOOR.gy) : null;
    if (A && p) out['rival-duck-figurehead'] = { x: p.x + (A.fig[0] - A.ax) * 2, y: p.y + 6 + (A.fig[1] - A.ay) * 2 };
    if (S.sockAt) out['rival-sock-cannonball'] = { x: S.sockAt.x, y: S.sockAt.y };
    if (S.boardAt) out['rival-scoreboard'] = { x: S.boardAt.x + 22, y: S.boardAt.y + 10 };
    return out;
  };
  RV.bindEgg = function (id, star, zone) {
    if (id !== 'rival-duck-figurehead' || !star) return;
    var A = S.art.cruise, p = S.kit.iso(MOOR.gx, MOOR.gy);
    S.eggBind[id] = { star: star, zone: zone, x: p.x + (A.fig[0] - A.ax) * 2, y: p.y + 6 + (A.fig[1] - A.ay) * 2 };
    if (S.pos) place(phase(S.kit.getT()), S.lastTime || 0);
  };

  // ---------------------------------------------------------------- the fight
  var ROARICK_SHOUTS = ['"BROADSIDE, my beauties!"', '"Is that all you\'ve got, Drenchwell?!"', '"Mind the paint! That paint is NEW!"', '"Ha! Missed by a whisker! MY whisker!"', '"FIRE! ...Gently. That one is still full of tea."'];
  var DUCHESS_SHOUTS = ['"Fire, you damp disappointments!"', '"Goldmane! You will PAY for that sail!"', '"Ready... aim... is anyone dry enough to light this?"', '"We meant to miss! It is called STRATEGY!"', '"Gully, reload! Gently, but with MENACE!"'];
  var HAT_SHOUT = '"MY HAT! That was my BEST damp hat!"', SOCK_SHOUT = '"Who loaded the SOCKS?!" "...We ran out of cannonballs, Your Grace."';
  // a shot: from one ship's guns to the other's hull (or the sea, or the beach for the sock)
  function tempestGuns() { var k = S.kit, out = []; [-0.55, 0, 0.55].forEach(function (s) { var p = k.iso(14.35 + s, 22.45); out.push({ x: p.x, y: p.y - 40 }); }); return out; }   // her stern chasers
  function fire(time) {
    var n = S.shotN++, fromT = n % 2 === 0, kind = ['miss', 'hit', 'miss', 'hat', 'hit', 'sock', 'miss', 'patch'][n % 8];
    if (!fromT && kind === 'hat') kind = 'hit';                                // only the Tempest can knock that hat off
    if (fromT && kind === 'sock') kind = 'miss';                              // only the Duchess is reduced to socks
    var guns = tempestGuns(), A = S.art.broad, src, dst;
    if (fromT) {
      src = guns[n % 3];
      var tgt = kind === 'miss' ? { x: S.wp(A.deck).x + 40 - (n % 3) * 30, y: S.wp(A.deck).y + 70 } : S.wp(A.rail[n % 3]);
      dst = { x: tgt.x + 4, y: tgt.y + (kind === 'miss' ? 0 : 6) };
    } else {
      src = S.wp(A.rail[n % 3]);
      if (kind === 'sock') { var sp = S.kit.iso(SOCK.gx - 0.3, SOCK.gy + 0.4); dst = { x: sp.x, y: sp.y }; }
      else if (kind === 'miss') dst = { x: guns[n % 3].x + 30, y: guns[n % 3].y + 80 };
      else dst = { x: guns[(n + 1) % 3].x + 6, y: guns[(n + 1) % 3].y - 4 };
    }
    var b = S.balls.filter(function (q) { return !q.live; })[0]; if (!b) return;
    b.live = true; b.t0 = time; b.ms = kind === 'sock' ? 1300 : 760; b.a = src; b.b = dst; b.kind = kind; b.fromT = fromT; b.arc = kind === 'sock' ? 110 : 46 + (n % 3) * 10;
    b.img.setTexture ? b.img.setTexture(kind === 'sock' ? S.sockKey : S.ballKey) : (b.img.tex = kind === 'sock' ? S.sockKey : S.ballKey);
    b.img.setAlpha(1).setPosition(src.x, src.y).setRotation(0);
    puff(src.x + (fromT ? 10 : -10), src.y - 4, time, 1.2); flash(src.x, src.y, time);
    sfx('pop', time);
    if (n % 3 === 0 || kind === 'sock') shout(fromT ? 'T' : 'D', kind === 'sock' ? SOCK_SHOUT : (fromT ? ROARICK_SHOUTS : DUCHESS_SHOUTS)[(n >> 1) % 5], time);
  }
  function land(b, time) {
    b.live = false; b.img.setAlpha(0);
    if (b.kind === 'miss' || b.kind === 'sock') { if (b.kind === 'miss') splash(b.b.x, b.b.y, time); else puff(b.b.x, b.b.y - 6, time, 0.8); sfx(b.kind === 'miss' ? 'splash' : 'pop', time); return; }
    puff(b.b.x, b.b.y, time, 1.0); puff(b.b.x + 8, b.b.y - 10, time + 80, 0.7);
    if (b.kind === 'hat' && !S.hat.live) { var hp = S.wp(S.art.broad.hat); S.hat.live = true; S.hat.t0 = time; S.hat.a = hp; S.hat.b = { x: hp.x + 70, y: hp.y + 90 }; shout('D', HAT_SHOUT, time + 200, true); }
  }
  function puff(x, y, time, big) { var p = S.smoke.filter(function (q) { return !q.live; })[0]; if (!p) return; p.live = true; p.t0 = time; p.x = x; p.y = y; p.big = big || 1; }
  function flash(x, y, time) { var f = S.flashes.filter(function (q) { return !q.live; })[0]; if (!f) return; f.live = true; f.t0 = time; f.img.setPosition(x, y); }
  function splash(x, y, time) { var s = S.splashes.filter(function (q) { return !q.live; })[0]; if (!s) return; s.live = true; s.t0 = time; s.img.setPosition(x, y); }
  function sfx(name, time) {
    if (time - S.lastSfx < 260) return; S.lastSfx = time;
    if (GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()) return;
    try { if (GW.Audio && typeof GW.Audio.sfx === 'function') GW.Audio.sfx(name); } catch (e) { /* audio is optional */ }
  }
  // shouts: at most one of ours at a time, and never past the isle's cap of 3 bubbles
  function shout(who, text, time, force) {
    var sc = S.kit.scene; if (!sc.add || !sc.add.text) return;
    if (S.bubs.length && !force) return;
    var life = GW.Pirate && GW.Pirate.life, others = life && life.bubbleCount ? life.bubbleCount(false) : 0;
    if (others + (force ? 0 : S.bubs.length) >= 3) return;
    S.bubs.forEach(function (b) { try { b.t.destroy(); } catch (e) { /* gone */ } }); S.bubs = [];
    var at = who === 'T' ? (function () {
      var p = S.kit.iso(14.35, 19.5), ph = phase(S.kit.getT());
      if (ph.duel === 1 && life && life.list) {                            // at the dusk rematch the captain roars his orders from the campfire
        var r = life.list().filter(function (x) { return x.id === 'roarick' && !x.hidden; })[0];
        if (r) return { x: r.x, y: r.y - 80 };
      }
      return { x: p.x + 10, y: p.y - 260 };
    })() : (function () { var w = S.wp(S.art[S.pos.art].deck); return { x: w.x, y: w.y - 220 }; })();
    var t = sc.add.text(at.x, at.y, text, { fontFamily: 'Georgia, serif', fontSize: '12px', color: '#2b2140', backgroundColor: who === 'T' ? '#fbeedb' : '#efe4f8', padding: { x: 6, y: 3 }, align: 'center', wordWrap: { width: 210 } });
    t.setOrigin(0.5, 1).setDepth(950020);
    S.bubs.push({ t: t, life: 2600, x: at.x, y: at.y });
  }
  RV.bubbles = function () { return S.bubs ? S.bubs.length : 0; };

  function tickFight(ph, time) {
    if (ph.mode === 'fight' && ph.k < 0.96) {
      if (!S.inFight) { S.inFight = true; S.nextShot = time + 350; if (ph.k < 0.05) puff(S.pos.x, S.pos.y - 10, time, 1.6); }    // the turn to broadside, in a puff of spray
      if (time >= S.nextShot) { fire(time); S.nextShot = time + 620 + (S.shotN % 3) * 110; }
    } else S.inFight = false;
    var i, b, u;
    for (i = 0; i < S.balls.length; i++) {
      b = S.balls[i]; if (!b.live) continue;
      u = clamp((time - b.t0) / b.ms, 0, 1);
      var x = b.a.x + (b.b.x - b.a.x) * u, y = b.a.y + (b.b.y - b.a.y) * u - Math.sin(u * Math.PI) * b.arc;
      b.img.setPosition(x, y); if (b.kind === 'sock') b.img.setRotation(u * 9);
      if (u >= 1) land(b, time);
    }
    for (i = 0; i < S.smoke.length; i++) {
      var p = S.smoke[i]; if (!p.live) continue;
      u = (time - p.t0) / 1400; if (u < 0) { p.img.setAlpha(0); continue; }
      if (u >= 1) { p.live = false; p.img.setAlpha(0); continue; }
      p.img.setPosition(p.x + u * 14, p.y - u * 34).setScale((0.5 + u * 1.3) * p.big).setAlpha(Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.85 + (u < 0.2 ? 0.1 : 0));
    }
    for (i = 0; i < S.flashes.length; i++) { var f = S.flashes[i]; if (!f.live) continue; u = (time - f.t0) / 220; if (u >= 1) { f.live = false; f.img.setAlpha(0); continue; } f.img.setDisplaySize(50 + u * 30, 50 + u * 30).setAlpha(1 - u); }
    for (i = 0; i < S.splashes.length; i++) { var s = S.splashes[i]; if (!s.live) continue; u = (time - s.t0) / 700; if (u >= 1) { s.live = false; s.img.setAlpha(0); continue; } s.img.setFrame('f' + Math.min(3, Math.floor(u * 4))).setAlpha(1 - Math.max(0, u - 0.75) * 4); }
    if (S.hat.live) {
      u = clamp((time - S.hat.t0) / 1100, 0, 1);
      S.hat.img.setPosition(S.hat.a.x + (S.hat.b.x - S.hat.a.x) * u, S.hat.a.y + (S.hat.b.y - S.hat.a.y) * u - Math.sin(u * Math.PI) * 60).setRotation(u * 7).setAlpha(1);
      if (u >= 1) { S.hat.live = false; S.hat.img.setAlpha(0); splash(S.hat.b.x, S.hat.b.y + 4, time); }
    }
  }
  // patched sails: how many show depends only on the clock, so they are right whenever you arrive
  function tickPatches(ph) {
    var nD = 0, nT = 0;
    if (ph.mode === 'fight') { nD = ph.k > 0.75 ? 2 : ph.k > 0.4 ? 1 : 0; nT = ph.k > 0.55 ? 1 : 0; }
    else if (ph.mode === 'back' || ph.after) { nD = 2; nT = 1; }
    var A = S.art[S.pos.art];
    S.patches.forEach(function (im, j) {
      var sp = A.sails[[0, 3][j]], w = S.wp(sp);
      im.setPosition(w.x + (j ? -8 : 10), w.y + (j ? 6 : -4)).setDepth(S.hull[S.pos.art].depth + 1).setAlpha(j < nD ? 1 : 0);
    });
    var ts = S.kit.shipSails ? S.kit.shipSails() : null;
    if (ts && ts.length) { var q = ts[Math.min(1, ts.length - 1)]; S.tpatch.setPosition(q.x - 6, q.y + 4).setDepth(q.d + 1).setAlpha(nT ? 1 : 0); } else S.tpatch.setAlpha(0);
  }
  // the scoreboard: one state per duel, and in the aftermath both crews keep "correcting" it
  function tickBoard(ph, time) {
    var f;
    if (ph.after) f = [1, 2, 3, 2][Math.floor(time / 2600) % 4];
    else if (ph.mode === 'fight' || ph.mode === 'back') f = 3;
    else f = ph.duel === -1 && frac(S.kit.getT()) > 0.6 && frac(S.kit.getT()) < 0.69 ? 2 : 0;
    if (f !== S.boardF) { S.boardF = f; S.board.setFrame('f' + f); if (ph.after) puff(S.boardAt.x, S.boardAt.y + 20, time, 0.35); }
  }
  function tickBubs(dt) {
    for (var i = S.bubs.length - 1; i >= 0; i--) {
      var b = S.bubs[i]; b.life -= dt;
      var inRoom = GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen();
      if (b.life <= 0) { try { b.t.destroy(); } catch (e) { /* gone */ } S.bubs.splice(i, 1); continue; }
      b.t.setAlpha(Math.min(1, b.life / 400)); if (b.t.setVisible) b.t.setVisible(!inRoom);
    }
  }

  RV.update = function (time, delta) {
    if (!S.built) return;
    safe('update', function () {
      var kit = S.kit, t = kit.getT(), ph = phase(t), dt = Math.min(200, delta || 16);
      S.lastTime = time;
      place(ph, time);
      var n = kit.night ? kit.night() : 0, d = kit.dusk ? kit.dusk() : 0, win = clamp(n + d * 0.8, 0, 1);
      ['cruise'].forEach(function (k) { var g = S.glow[k]; if (g) g.setAlpha((g.gwOn || 0) * win * 0.9); });
      var vq = visitPhase(t), vis = vq.mode === 'home' ? 1 : vq.mode === 'away' ? 0 : vq.mode === 'leaving' ? Math.max(0, 1 - vq.k * 1.4) : Math.max(0, vq.k * 1.4 - 0.4);
      if (S.foam) S.foam.setAlpha((ph.mode === 'out' || ph.mode === 'back' || vq.mode === 'leaving' || vq.mode === 'returning' ? 0.85 : 0.5 + 0.2 * Math.sin(time * 0.0017)) * (1 - 0.35 * n) * vis);
      tickFight(ph, time);
      tickPatches(ph);
      tickBoard(ph, time);
      tickBubs(dt);
      if (ph.mode === 'out' && Math.floor(time / 180) !== S.wakeT) { S.wakeT = Math.floor(time / 180); if (S.wakeT % 2) puff(S.pos.x + 30, S.pos.y + 8, time, 0.35); }
    });
  };
  RV.ship = function () { return S.pos ? { x: S.pos.x, y: S.pos.y, gx: S.pos.gx, gy: S.pos.gy, mode: phase(S.kit.getT()).mode, art: S.pos.art } : null; };
  RV._state = function () { return S; };
  RV._debug = function () { return { built: !!S.built, ms: S.buildMs, shots: S.shotN, live: S.balls ? S.balls.filter(function (b) { return b.live; }).length : 0, board: S.boardF, bubs: S.bubs ? S.bubs.length : 0 }; };
  RV._art = { duchess: function () { return artDuchess(); }, board: artBoard, sockPile: artSockPile, hat: artHat, patch: artPatch, splash: artSplash, sock: artSock };
})();
