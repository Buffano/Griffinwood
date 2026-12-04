/* Griffinwood Village - js/pirate-crew.js  (v19, Saltfang Key: the crew's looks)
 * Plain browser script; attaches GW.PirateCrew. Load AFTER js/sprites.js. Shared by js/pirate-life.js (outdoors) and
 * js/interior-pirate.js (the deck, cabin, tavern, cave and lighthouse rooms).
 *
 * ORIGINALITY: every pixel is painted here in code. Bodies come from the village generator (GW.Sprites._drawChar) with new palettes
 * and an own finishing pass (the captain's mane, muzzle, ears, tricorn and tail; Marla's eyepatch; Pip's bandana knot). Nods are words only.
 *
 * API
 *   GW.PirateCrew.CHARACTERS        [{ id, name, role, style, ... , lines:[...] }]  roarick, bosun-marla, cookie-flint, pip-scuttle, old-tarbeard
 *   GW.PirateCrew.byId(id)          one look (or null)
 *   GW.PirateCrew.ensure(scene)     builds textures 'gw-char-<id>' (and '<id>') + anims '<id>-<anim>[-<dir>]' (idempotent). Same frame
 *                                   layout as js/island-life.js: frames 'idle-down-0', 'walk-left-3', 'sit-0', 'wave-2' ... (26x36 art px)
 *                                   Also builds the parrot sheet 'gw-pir-parrot' (frames f0..f5: 0-1 perched idle, 2 talk, 3-5 flap)
 *   GW.PirateCrew.paint(id)         a canvas of the whole sheet for headless previews (no Phaser needed); paint('parrot') = parrot sheet
 *   GW.PirateCrew.frame(id, anim, dir, f) -> canvas 26x36 of one frame (previews)
 *   GW.PirateCrew.FW, FH, SPECS, PARROT { w, h, n }
 *   GW.PirateCrew.PARROT_INFO       { id:'parrot-quartermaster', name:'Squawkins', role:'Parrot quartermaster' }
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Crew = (GW.PirateCrew = GW.PirateCrew || {});

  var FW = 26, FH = 36, SHEET_ROWS = 13, COLS = 6;
  var DIRS = ['down', 'up', 'left', 'right'];
  var SPECS = [
    { key: 'idle', dirs: true, n: 3, fps: 3, row: 0, seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1] },
    { key: 'walk', dirs: true, n: 6, fps: 10, row: 4 },
    { key: 'sit', n: 2, fps: 2, row: 8, seq: [0, 0, 0, 1, 1, 1] },
    { key: 'sweep', n: 4, fps: 6, row: 9 },
    { key: 'read', n: 2, fps: 2, row: 10, seq: [0, 0, 0, 0, 1, 1, 0, 0, 1] },
    { key: 'water', n: 4, fps: 7, row: 11 },
    { key: 'wave', n: 4, fps: 7, row: 12 }
  ];
  var DARK = 0x2b2140;

  var CHARACTERS = [
    { id: 'roarick', name: 'Captain Roarick Goldmane', role: 'Captain of the Purring Tempest', style: 'knit', lion: true,
      skin: 0xe2ac5e, hair: 0xf2d4a0, hat: 0x2a1a2c, coat: 0xa8302a, accent: 0xe8b84a, sleeve: 0xa8302a, pants: 0x3a2836, shoe: 0x2a1c18,
      mane: 0xb4581e, maneD: 0x7c3414, maneL: 0xd8843a, muzzle: 0xf6dcae, nose: 0x5a2a22, trim: 0xe8b84a,
      lines: ['BEHOLD! The terror of seven seas and one rather large pond!', 'I have walked between planes. Mostly gangplanes.', 'Fear me! ...Is that chamomile? Pour me a cup.', 'A captain never naps. He rests his eyes. Loudly.', 'This scarf? Knitted it myself. Mid-battle.'] },
    { id: 'bosun-marla', name: 'Bosun Marla Keel', role: 'Bosun, keeper of the tide tables', style: 'beret', patch: true,
      skin: 0xc88a62, hair: 0x2a2228, hat: 0x2c5a7a, coat: 0x4a6a3a, accent: 0xd8c070, sleeve: 0xe8e0d0, pants: 0x3a3048, shoe: 0x3a2418,
      lines: ['High tide at four. Low tide at "you will be sorry."', 'One eye is plenty. The other one is on holiday.', 'Coil that rope like you mean it.'] },
    { id: 'cookie-flint', name: 'Cookie Flint', role: 'Ship\'s cook (ladle, not cutlass)', style: 'toque',
      skin: 0xe8b890, hair: 0x7a4a2a, hat: 0xf4efe2, coat: 0xe0d6c0, accent: 0xa8302a, pants: 0x4a3a2a, shoe: 0x3a2a20,
      lines: ['Soup of the day: also yesterday\'s.', 'This ladle has seen things.', 'Hardtack! Now 10% less hard.'] },
    { id: 'pip-scuttle', name: 'Pip Scuttle', role: 'Lookout (usually looking the wrong way)', style: 'cap', 
      skin: 0xf0c8a0, hair: 0xd8a040, hat: 0xc8362e, coat: 0x2f6a8a, accent: 0xf4ecd0, pants: 0x6a5038, shoe: 0x4a3024,
      lines: ['Land ho! ...oh. That is the land we are on.', 'I spotted a whale! It was a cloud. A whale-shaped cloud.', 'Captain says I have the eyes of a hawk. A sleepy hawk.'] },
    { id: 'old-tarbeard', name: 'Old Tarbeard', role: 'Retired pirate, seller of maps', style: 'souwester', tar: true,
      skin: 0xc49070, hair: 0x2a2430, hat: 0x3a2a1e, coat: 0x6a3a5a, accent: 0xb89048, sleeve: 0x5a2a4a, pants: 0x34303a, shoe: 0x2a2020,
      lines: ['Treasure maps! Every one leads to a rock. A very nice rock.', 'In my day the plank was longer.', 'X marks the spot. The spot marks nothing. Life is like that.'] }
  ];
  var PARROT_INFO = { id: 'parrot-quartermaster', name: 'Squawkins', role: 'Parrot quartermaster (does the books)' };

  function safe(tag, fn, dflt) { try { return fn(); } catch (e) { if (root.console) console.warn('[GW.PirateCrew] ' + tag, e); return dflt; } }
  function hexStr(c) { return '#' + ('000000' + (c >>> 0).toString(16)).slice(-6); }
  function unpack(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function pack(r, g, b) { function k(v) { return v < 0 ? 0 : v > 255 ? 255 : Math.round(v); } return (k(r) << 16) | (k(g) << 8) | k(b); }
  function mix(a, b, t) { var x = unpack(a), y = unpack(b); return pack(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
  function shade(c, k) { var x = unpack(c); return pack(x[0] * k, x[1] * k, x[2] * k); }
  function near(c, ref, tol) { if (c === null || c === undefined) return false; var a = unpack(c), b = unpack(ref); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < tol; }
  function canvas(w, h) {
    var cv = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
    cv.width = w; cv.height = h; var g = cv.getContext('2d'); g.imageSmoothingEnabled = false; return cv;
  }

  // ---------------------------------------------------------------- the finishing passes (on the finished, outlined frame)
  function B(b) {
    return {
      get: function (x, y) { return (x < 0 || y < 0 || x >= b.w || y >= b.h) ? undefined : b.p[y * b.w + x]; },
      set: function (x, y, c) { if (x < 0 || y < 0 || x >= b.w || y >= b.h) return; b.p[y * b.w + x] = c; },
      setIfEmpty: function (x, y, c) { if (x < 0 || y < 0 || x >= b.w || y >= b.h) return; if (b.p[y * b.w + x] === null) b.p[y * b.w + x] = c; }
    };
  }
  // outline every pixel in `added` that touches empty space
  function outlineAdded(b, added) {
    var q = B(b), out = [];
    added.forEach(function (k) {
      var x = k % b.w, y = (k / b.w) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (q.get(x + d[0], y + d[1]) === null) out.push([x + d[0], y + d[1], q.get(x, y)]); });
    });
    out.forEach(function (o) { if (q.get(o[0], o[1]) === null) q.set(o[0], o[1], mix(shade(o[2], 0.42), DARK, 0.55)); });
  }
  // the bounding box of skin-coloured pixels in the upper body (the face)
  function faceBox(b, ch, ref) {
    var x0 = 99, y0 = 99, x1 = -1, y1 = -1, x, y, c;
    for (y = 4; y < 22; y++) for (x = 0; x < b.w; x++) {
      c = b.p[y * b.w + x];
      if (c !== null && (near(c, ch.skin, 110) || (ref && near(c, ref, 70)))) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return x1 < 0 ? null : { x0: x0, y0: y0, x1: x1, y1: y1 };
  }
  function lionPass(ch, b, view, fb) {
    var q = B(b), f = view === 'back' ? (fb || null) : faceBox(b, ch); if (!f) return;
    var added = [], x, y, cx = (f.x0 + f.x1) / 2, cy = f.y0 + 4.2;
    function isFace(c) { return c !== null && c !== undefined && view !== 'back' && (near(c, ch.skin, 110) || near(c, ch.hair, 70) || near(c, 0x2b2140, 60) || near(c, 0xffffff, 40)); }
    // 1) clear the knit beanie + pompom above the face (the tricorn replaces them)
    for (y = 0; y < f.y0 - 1; y++) for (x = 0; x < b.w; x++) q.set(x, y, null);
    for (x = 0; x < b.w; x++) { var cc = q.get(x, f.y0 - 1); if (cc !== null && !near(cc, ch.skin, 110)) q.set(x, f.y0 - 1, null); }
    // 2) the mane: a ragged ring behind the head (fills only empty pixels), darker toward the outside, flicked tufts
    var rx = (f.x1 - f.x0) / 2 + (view === 'side' ? 3.4 : 4.2), ry = 8.2;
    for (y = f.y0 - 3; y <= f.y0 + 13; y++) for (x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      var dx = (x - cx) / rx, dy = (y - cy) / ry, d = dx * dx + dy * dy;
      var rag = ((x * 7 + y * 13) % 5) * 0.05;
      if (view === 'side' && x > cx + 2.5) continue;            // the mane flows back, not over the nose
      var cur = q.get(x, y);
      var overwrite = cur !== null && cur !== undefined && !isFace(cur) && y <= f.y1 + 1 && (view !== 'front' || d > 0.35);
      if (view === 'back' && y <= f.y1 + 3 && d <= 1.0 + rag) overwrite = cur !== undefined;
      if (d <= 1.0 + rag && (cur === null || overwrite)) {
        var col = d > 0.72 ? ch.maneD : d > 0.42 ? ch.mane : ch.maneL;
        if ((x + y) % 4 === 0 && d > 0.5) col = ch.maneD;
        q.set(x, y, col); added.push(y * b.w + x);
      }
    }
    // tufts down the back of the neck onto the shoulders
    [[cx - rx + 1, f.y1 + 3], [cx + rx - 1, f.y1 + 3], [cx - rx + 2, f.y1 + 4], [cx + rx - 2, f.y1 + 4]].forEach(function (t) {
      if (view === 'side' && t[0] > cx) return;
      var tx = Math.round(t[0]), ty = Math.round(t[1]); if (q.get(tx, ty) === null) { q.set(tx, ty, ch.maneD); added.push(ty * b.w + tx); }
    });
    // 3) ears: round, poking out of the mane top
    var ears = view === 'side' ? [[Math.round(cx - 1), f.y0 - 2]] : [[f.x0 - 1, f.y0 - 1], [f.x1 + 1, f.y0 - 1]];
    ears.forEach(function (e) {
      [[0, 0], [1, 0], [0, -1], [1, -1], [-1, 0]].forEach(function (o, i) { q.set(e[0] + o[0], e[1] + o[1], i < 2 ? ch.skin : shade(ch.skin, 0.8)); });
      q.set(e[0], e[1], mix(ch.skin, 0xe07878, 0.35));
    });
    // 4) face: a cream muzzle, a dark nose, whisker dots (front + side)
    if (view === 'front') {
      var mx = Math.round(cx), my = f.y0 + 5;
      [[-1, 0], [0, 0], [1, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-1, 2], [0, 2], [1, 2]].forEach(function (o) { q.set(mx + o[0] - 0, my + o[1], ch.muzzle); });
      q.set(mx - 1, my - 1, ch.nose); q.set(mx, my - 1, ch.nose); q.set(mx, my, shade(ch.nose, 1.2));
      q.set(mx - 1, my + 2, shade(ch.muzzle, 0.75)); q.set(mx + 1, my + 2, shade(ch.muzzle, 0.75));
      q.set(mx - 3, my + 1, shade(ch.skin, 0.6)); q.set(mx + 3, my + 1, shade(ch.skin, 0.6));
    } else if (view === 'side') {
      var nx = f.x1, ny = f.y0 + 5;
      [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [-1, 1], [0, 2], [1, 2]].forEach(function (o) { q.set(nx + o[0], ny + o[1], ch.muzzle); });
      q.set(nx + 2, ny, ch.nose); q.set(nx + 2, ny + 1, ch.nose); q.set(nx + 3, ny + 1, mix(shade(ch.nose, 0.42), DARK, 0.55));
      q.set(nx + 3, ny, mix(shade(ch.muzzle, 0.42), DARK, 0.55)); q.set(nx + 2, ny + 2, mix(shade(ch.muzzle, 0.42), DARK, 0.55));
      q.set(nx - 1, ny + 2, shade(ch.skin, 0.6));
    }
    // 5) the tricorn: dark felt, gold-trimmed brim, upturned sides
    var hx = Math.round(cx), hy = f.y0 - 2;
    var spans = [[-3, 3], [-5, 5], [-7, 7], [-8, 8]], rows = [hy - 3, hy - 2, hy - 1, hy];
    if (view === 'side') spans = [[-4, 2], [-6, 3], [-7, 4], [-8, 5]];
    spans.forEach(function (s, i) { for (x = hx + s[0]; x <= hx + s[1]; x++) { q.set(x, rows[i], i === 3 ? ch.trim : i === 0 ? mix(ch.hat, 0x6a4a6a, 0.3) : ch.hat); added.push(rows[i] * b.w + x); } });
    // upturned corners
    [[hx + spans[3][0], hy - 1], [hx + spans[3][1], hy - 1], [hx + spans[3][0] + 1, hy - 2], [hx + spans[3][1] - 1, hy - 2]].forEach(function (p) { q.set(p[0], p[1], ch.trim); added.push(p[1] * b.w + p[0]); });
    if (view !== 'back') { q.set(hx + (view === 'side' ? -1 : 0), hy - 2, 0xf4ecd0); q.set(hx + (view === 'side' ? 0 : 1), hy - 2, ch.trim); }   // a little paw badge
    // 6) the tail: back + side views, a curl from the hip ending in a dark tuft
    if (view !== 'front') {
      var tx = view === 'side' ? 6 : 18, ty = 26, dir = view === 'side' ? -1 : 1;
      var path = [[0, 0], [dir, 1], [dir * 2, 2], [dir * 3, 3], [dir * 3, 4]];
      path.forEach(function (o) { if (q.get(tx + o[0], ty + o[1]) === null) { q.set(tx + o[0], ty + o[1], ch.skin); added.push((ty + o[1]) * b.w + tx + o[0]); } });
      [[dir * 3, 5], [dir * 4, 5], [dir * 3, 6], [dir * 4, 6], [dir * 2, 6]].forEach(function (o) { var X = tx + o[0], Y = ty + o[1]; if (q.get(X, Y) === null) { q.set(X, Y, ch.maneD); added.push(Y * b.w + X); } });
    }
    outlineAdded(b, added);
  }
  function patchPass(ch, b, view) {
    if (view === 'back') return;
    var f = faceBox(b, ch); if (!f) return;
    var q = B(b), ey = f.y0 + 3, ex = view === 'side' ? f.x1 - 3 : Math.round((f.x0 + f.x1) / 2) - 3;
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (o) { q.set(ex + o[0], ey + o[1], 0x1a1420); });
    for (var x = f.x0; x <= f.x1; x++) if (near(q.get(x, ey - 1), ch.skin, 110)) q.set(x, ey - 1, 0x3a2a30);
  }
  function bandanaPass(ch, b, view) {
    if (view === 'front') return;
    var f = faceBox(b, ch); if (!f) return;
    var q = B(b), kx = view === 'side' ? f.x0 - 2 : Math.round((f.x0 + f.x1) / 2), ky = f.y0 - 1;
    [[0, 0], [-1, 1], [-2, 2], [1, 1], [0, 2]].forEach(function (o) { if (q.get(kx + o[0], ky + o[1]) === null) q.set(kx + o[0], ky + o[1], ch.hat); });
  }
  function tarPass(ch, b) {   // the rod becomes a rolled map: recolour the white/red float pixels
    for (var y = 0; y <= 9; y++) for (var x = 0; x < b.w; x++) {
      var i = y * b.w + x, c = b.p[i];
      if (c === 0xd9483f) b.p[i] = 0xe8d8a8; else if (c === 0xfdfaf2) b.p[i] = 0xd8c08a; else if (c === 0xe8eef4) b.p[i] = 0xc8a870;
    }
  }

  function drawFrame(ch, anim, dir, f) {
    var Sp = GW.Sprites;
    if (!Sp || typeof Sp._drawChar !== 'function') return null;
    var b = Sp._drawChar(ch, { anim: anim, dir: dir, f: f });
    var moving = anim === 'idle' || anim === 'walk';
    var view = !moving ? 'front' : dir === 'up' ? 'back' : dir === 'down' ? 'front' : 'side';
    var flip = moving && dir === 'left';
    if (flip && b.mirror) b.mirror();
    var fb = null;
    if (ch.lion && view === 'back') { var bf = Sp._drawChar(ch, { anim: anim, dir: 'down', f: f }); fb = faceBox(bf, ch); }
    if (ch.lion) lionPass(ch, b, view, fb);
    if (ch.patch) patchPass(ch, b, view);
    if (ch.bandana) bandanaPass(ch, b, view);
    if (ch.tar) tarPass(ch, b);
    if (flip && b.mirror) b.mirror();
    return b;
  }
  function sheetCanvas(ch) {
    var cv = canvas(COLS * FW, SHEET_ROWS * FH), g = cv.getContext('2d'), entries = [], fail = false;
    SPECS.forEach(function (sp) {
      var dirs = sp.dirs ? DIRS : ['down'];
      dirs.forEach(function (dir, di) {
        var row = sp.row + (sp.dirs ? di : 0), frames = [];
        for (var f = 0; f < sp.n; f++) {
          var b = safe('frame ' + ch.id, function () { return drawFrame(ch, sp.key, dir, f); }, null);
          if (!b) { fail = true; return; }
          for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) { var c = b.p[y * b.w + x]; if (c === null) continue; g.fillStyle = hexStr(c); g.fillRect(f * FW + x, row * FH + y, 1, 1); }
          frames.push({ name: sp.key + (sp.dirs ? '-' + dir : '') + '-' + f, x: f * FW, y: row * FH });
        }
        entries.push({ anim: ch.id + '-' + sp.key + (sp.dirs ? '-' + dir : ''), fps: sp.fps, frames: frames, seq: sp.seq });
      });
    });
    return fail ? null : { cv: cv, entries: entries };
  }

  // ---------------------------------------------------------------- Squawkins, the parrot quartermaster (16x16, 6 frames)
  var PW = 16, PH = 16, PN = 6;
  function parrotCanvas() {
    var cv = canvas(PW * PN, PH), g = cv.getContext('2d');
    var RED = '#d8382e', REDD = '#9a2420', REDL = '#f06a4a', BLUE = '#2f6ac0', YEL = '#f0c040', GRN = '#3a9a4a', BEAK = '#f4e8c8', BEAKD = '#b8a078', OUT = '#2b2140', W = '#ffffff';
    function px(f, x, y, c) { g.fillStyle = c; g.fillRect(f * PW + x, y, 1, 1); }
    function rect(f, x, y, w, h, c) { g.fillStyle = c; g.fillRect(f * PW + x, y, w, h); }
    for (var f = 0; f < PN; f++) {
      var flap = f >= 3, up = f === 3 || f === 5, bob = f === 1 ? 1 : 0, talk = f === 2;
      var oy = flap ? -1 : bob;
      // tail
      rect(f, 5, 11 + oy, 2, 4, BLUE); rect(f, 6, 12 + oy, 2, 4, GRN); px(f, 7, 15 + oy, YEL);
      // body
      rect(f, 5, 5 + oy, 6, 7, RED); rect(f, 6, 4 + oy, 4, 1, RED); rect(f, 9, 6 + oy, 2, 5, REDD); px(f, 6, 5 + oy, REDL);
      // head
      rect(f, 7, 1 + oy, 5, 4, RED); px(f, 8, 1 + oy, REDL); px(f, 9, 1 + oy, REDL);
      rect(f, 9, 2 + oy, 2, 2, W); px(f, 10, 2 + oy, OUT);                                   // eye
      px(f, 8, 0 + oy, YEL); px(f, 9, 0 + oy, YEL);                                         // tiny crest
      // beak (open when talking)
      rect(f, 12, 2 + oy, 2, 2, BEAK); px(f, 13, 4 + oy, BEAKD); if (talk) { px(f, 12, 4 + oy, BEAKD); px(f, 13, 3 + oy, OUT); }
      // spectacles (he does the books)
      px(f, 9, 2 + oy, '#c8e8ff'); px(f, 11, 2 + oy, '#c8e8ff');
      // wing
      if (flap) {
        if (up) { rect(f, 2, 2 + oy, 5, 3, BLUE); rect(f, 1, 1 + oy, 3, 2, GRN); px(f, 1, 1 + oy, YEL); }
        else { rect(f, 2, 7 + oy, 4, 3, BLUE); rect(f, 1, 9 + oy, 3, 2, GRN); }
      } else { rect(f, 6, 6 + oy, 3, 5, BLUE); px(f, 6, 10 + oy, GRN); px(f, 7, 10 + oy, YEL); }
      // feet
      if (!flap) { px(f, 7, 12 + bob, '#8a8a8a'); px(f, 9, 12 + bob, '#8a8a8a'); }
      // a quill behind the ear
      if (!flap) { px(f, 6, 1 + oy, '#f4f4f4'); px(f, 5, 0 + oy, '#f4f4f4'); }
    }
    // outline
    var data = g.getImageData(0, 0, cv.width, cv.height), d = data.data, W2 = cv.width, H2 = cv.height, outl = [];
    for (var y = 0; y < H2; y++) for (var x = 0; x < W2; x++) {
      if (d[(y * W2 + x) * 4 + 3]) continue;
      var lx = x % PW;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (o) { var X = x + o[0], Y = y + o[1]; if (X < 0 || Y < 0 || X >= W2 || Y >= H2) return false; if (((X % PW) === 0 && o[0] === 1 && lx === PW - 1) || ((lx === 0) && o[0] === -1)) return false; return d[(Y * W2 + X) * 4 + 3] > 0; });
      if (nb) outl.push([x, y]);
    }
    g.fillStyle = OUT; outl.forEach(function (o) { g.fillRect(o[0], o[1], 1, 1); });
    return cv;
  }

  function crisp(tex) { if (tex && tex.setFilter && root.Phaser && Phaser.Textures) tex.setFilter(Phaser.Textures.FilterMode.NEAREST); }
  function ensure(scene) {
    if (!scene || !scene.textures) return false;
    var ok = true;
    CHARACTERS.forEach(function (ch) {
      var key = 'gw-char-' + ch.id;
      if (scene.textures.exists(key)) return;
      var r = safe('sheet ' + ch.id, function () { return sheetCanvas(ch); }, null);
      if (!r || !r.entries.length) { ok = false; return; }
      [key, ch.id].forEach(function (k) {
        if (scene.textures.exists(k)) return;
        scene.textures.addCanvas(k, r.cv);
        var tex = scene.textures.get(k); crisp(tex);
        r.entries.forEach(function (en) { en.frames.forEach(function (fr) { tex.add(fr.name, 0, fr.x, fr.y, FW, FH); }); });
      });
      if (scene.anims) r.entries.forEach(function (en) {
        if (scene.anims.exists(en.anim)) return;
        var order = en.seq || en.frames.map(function (_, i) { return i; });
        scene.anims.create({ key: en.anim, frames: order.map(function (i) { return { key: key, frame: en.frames[i].name }; }), frameRate: en.fps, repeat: -1 });
      });
    });
    safe('parrot', function () {
      if (scene.textures.exists('gw-pir-parrot')) return;
      scene.textures.addCanvas('gw-pir-parrot', parrotCanvas());
      var t = scene.textures.get('gw-pir-parrot'); crisp(t);
      for (var i = 0; i < PN; i++) t.add('f' + i, 0, i * PW, 0, PW, PH);
      if (scene.anims && !scene.anims.exists('pir-parrot-idle')) {
        scene.anims.create({ key: 'pir-parrot-idle', frames: [0, 0, 1, 0, 2, 0, 1, 1].map(function (i) { return { key: 'gw-pir-parrot', frame: 'f' + i }; }), frameRate: 3, repeat: -1 });
        scene.anims.create({ key: 'pir-parrot-flap', frames: [3, 4, 5, 4].map(function (i) { return { key: 'gw-pir-parrot', frame: 'f' + i }; }), frameRate: 10, repeat: -1 });
      }
    });
    return ok;
  }

  Crew.CHARACTERS = CHARACTERS;
  Crew.PARROT_INFO = PARROT_INFO;
  Crew.FW = FW; Crew.FH = FH; Crew.SPECS = SPECS; Crew.PARROT = { w: PW, h: PH, n: PN };
  Crew.byId = function (id) { for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i]; return null; };
  Crew.ensure = function (scene) { return safe('ensure', function () { return ensure(scene); }, false); };
  Crew.paint = function (id) {
    if (id === 'parrot') return safe('paint parrot', parrotCanvas, null);
    var ch = Crew.byId(id); if (!ch) return null;
    var r = safe('paint ' + id, function () { return sheetCanvas(ch); }, null); return r ? r.cv : null;
  };
  Crew.frame = function (id, anim, dir, f) {
    var ch = Crew.byId(id); if (!ch) return null;
    var b = drawFrame(ch, anim || 'idle', dir || 'down', f | 0); if (!b) return null;
    var cv = canvas(FW, FH), g = cv.getContext('2d');
    for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) { var c = b.p[y * b.w + x]; if (c === null) continue; g.fillStyle = hexStr(c); g.fillRect(x, y, 1, 1); }
    return cv;
  };
})();
