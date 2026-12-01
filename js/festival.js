/* Griffinwood Village - Founders' Festival (Round H / v11)
 * When every Easter egg has been found the village celebrates at dusk: lanterns rise from the lake, fireworks burst
 * over the castle, every villager gathers round the fountain, King Tobiah and Queen Maelis give toasts, the griffin
 * statue glows gold and a short brass fanfare plays (js/audio.js, only when sound is on). It runs about 90 s, then
 * villagers return to their routines. All art is generated here (pixel lanterns and sparks, canvas bubbles);
 * nothing is loaded. Plain browser script on the global GW, fails soft everywhere.
 *
 * API
 *   GW.Festival.install(scene, opts)   once, after GW.World.build and GW.Activities.start. opts:
 *        getTime()            day fraction (default scene.timeOfDay)
 *        setTime(t)           how to move the clock (default: writes scene.timeOfDay); the festival holds the sky at dusk/night
 *        isComplete()         true when all eggs are found (default: counts localStorage 'griffinwood-eggs-v1' >= total)
 *        total                number of eggs (default 28)
 *        duration             ms (default 90000)
 *        onStart(info) / onEnd()
 *   GW.Festival.update(time, delta)    every frame (anywhere in the scene update; it also holds the clock)
 *   GW.Festival.start(opts)            begin now (replay). Works whenever keeper() is true; opts.force overrides.
 *   GW.Festival.stop()                 end early
 *   GW.Festival.running()              true during the ~90 s of the celebration
 *   GW.Festival.keeper()               true once earned (localStorage 'griffinwood-keeper-v1' {earned:true, at}); permanent,
 *                                      survives the egg and Bestiary resets; set the first time all eggs trigger the festival
 *   GW.Festival.keeperAt()             the original timestamp (ms) or 0
 *   GW.Festival.check()                evaluate the auto trigger now (the update loop also does so once a second)
 *   GW.Festival.certificateHTML(opts)  small HTML string for the journal's "Keeper of Griffinwood" page, '' until keeper().
 *        opts: { total, replay:false to leave out the "Watch the festival again" button }
 *   GW.Festival.state()                debug numbers
 *
 * Auto trigger: when isComplete() turns true and the festival has not run for this completion yet, it starts at the next
 * dusk (immediately if it is already dusk or night), once the player is outside any interior. The "seen" flag
 * ('griffinwood-festival-v1') clears itself when the eggs are reset, so a second completion celebrates again, but the
 * keeper record (and its original `at`) is never overwritten or cleared.
 * While it runs it eases the clock to dusk and holds the sky between dusk and night, forces clear weather and calls
 * GW.Activities.festival(true). Fireworks, lanterns and the festival timer pause while document.body has 'gw-in-room'.
 * Depths: statue glow 900140, plaza lights 900150, lanterns 900160, fireworks 900250 (above the grade, below the vignette),
 * toast bubbles 950000.
 */
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  var GW = root.GW = root.GW || {};
  var F = GW.Festival = GW.Festival || {};

  var KEEPER_KEY = 'griffinwood-keeper-v1', SEEN_KEY = 'griffinwood-festival-v1', EGG_KEY = 'griffinwood-eggs-v1';
  var DEPTH = { statue: 900140, lights: 900150, lantern: 900160, fx: 900250, ui: 950000 };
  var DUR = 90000, TAIL = 6000;
  var FIRE_COLS = [[0xffd36a, 0xff9a30], [0xff7fa8, 0xff4f86], [0x7fe0d0, 0x3fc0e8], [0xb48cff, 0x7f5cff], [0xff9a50, 0xff6a30], [0x8fb8ff, 0x5f8cff], [0xffffff, 0xffe9a0]];
  var LANT = [{ body: 0xf2a23c, edge: 0xb8641e, core: 0xffd070 }, { body: 0xe8688c, edge: 0xa03458, core: 0xffb0c0 }, { body: 0x9a78e0, edge: 0x5e44a0, core: 0xd8c4ff }, { body: 0x58c8b0, edge: 0x2c8070, core: 0xb8ffe8 }];
  // toast script: seconds of festival time, speaker, text (all original lines)
  var TOASTS = [
    [5, 'Queen Maelis', 'Citizens of Griffinwood, welcome! Tonight we thank everyone who looked closely.'],
    [15, 'King Tobiah', 'I have prepared a speech. ...Maelis, I have lost my speech.'],
    [20, 'Queen Maelis', 'It is in your other hat, dear.'],
    [31, 'King Tobiah', 'To the village! To every secret under every stone and every hat!'],
    [43, 'Queen Maelis', 'And to the one who found them all. Raise your lanterns!'],
    [55, 'King Tobiah', 'Is the cake real this time? ...Never mind. Fireworks!'],
    [68, 'Queen Maelis', 'May all your lanterns rise, and every riddle find its way home.'],
    [80, 'King Tobiah', 'Same time next year! Or next Tuesday. I am flexible.']
  ];

  var S = {
    scene: null, opts: {}, installed: false, running: false, tail: false, built: false, lite: false,
    el: 0, clock: 0, dur: DUR, tailT: 0, pollT: 0, readyAt: 0, auto: false, wasRoom: false, prevWeather: undefined, hold: null, base: 0, total: 28,
    P: [], L: [], R: [], flash: [], lights: [], toastI: 0, toast: null, nextFw: 0, moteT: 0, finale: false, fanfared: false, bursts: 0, shown: true,
    statue: null, statueGlow: null, pool: null, title: null, titleT: 0, lastError: null
  };

  // ------------------------------------------------------------------ helpers
  function safe(fn) { try { return fn(); } catch (e) { S.lastError = String(e && e.message || e); return null; } }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mod(a, b) { return ((a % b) + b) % b; }
  function iso(gx, gy) { return (GW.iso || function (x, y) { return { x: (x - y) * 32, y: (x + y) * 16 }; })(gx, gy); }
  function BM(n) { return (root.Phaser && root.Phaser.BlendModes && root.Phaser.BlendModes[n]) || 0; }
  function inRoom() { try { return !!(typeof document !== 'undefined' && document.body && document.body.classList.contains('gw-in-room')); } catch (e) { return false; } }
  function store() { try { return root.localStorage || null; } catch (e) { return null; } }
  function lsGet(k) { var s = store(); try { return s ? s.getItem(k) : null; } catch (e) { return null; } }
  function lsSet(k, v) { var s = store(); try { if (s) s.setItem(k, v); } catch (e) {} }
  function lsDel(k) { var s = store(); try { if (s) s.removeItem(k); } catch (e) {} }
  function nowT() {
    var o = S.opts, v = NaN;
    if (typeof o.getTime === 'function') v = +o.getTime();
    else if (S.scene && typeof S.scene.timeOfDay === 'number') v = S.scene.timeOfDay;
    return isFinite(v) ? mod(v, 1) : 0.8;
  }
  function setT(t) {
    t = mod(t, 1);
    if (typeof S.opts.setTime === 'function') safe(function () { S.opts.setTime(t); });
    else if (S.scene && typeof S.scene.timeOfDay === 'number') S.scene.timeOfDay = t;
  }
  function isDuskOrNight(t) { return t >= 0.7 || t < 0.2; }

  // ------------------------------------------------------------------ keeper record (permanent)
  function keeperRec() {
    var raw = lsGet(KEEPER_KEY);
    if (!raw) return null;
    try { var r = JSON.parse(raw); return r && r.earned === true ? r : null; } catch (e) { return null; }
  }
  function markKeeper() {
    if (keeperRec()) return false;                 // a second completion never overwrites the original `at`
    lsSet(KEEPER_KEY, JSON.stringify({ earned: true, at: Date.now() }));
    return true;
  }
  function eggCount() {
    var raw = lsGet(EGG_KEY);
    try { var a = JSON.parse(raw || '[]'); return Array.isArray(a) ? a.length : 0; } catch (e) { return 0; }
  }
  function complete() {
    if (typeof S.opts.isComplete === 'function') { var r = safe(function () { return !!S.opts.isComplete(); }); return !!r; }
    return eggCount() >= S.total;
  }

  // ------------------------------------------------------------------ art (all original, generated)
  function canvas(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function addTex(key, c, linear) {
    if (!c || !S.scene || !S.scene.textures) return false;
    if (S.scene.textures.exists(key)) return true;
    S.scene.textures.addCanvas(key, c);
    safe(function () {
      var FM = root.Phaser && root.Phaser.Textures && root.Phaser.Textures.FilterMode;
      if (FM) S.scene.textures.get(key).setFilter(linear ? FM.LINEAR : FM.NEAREST);
    });
    return true;
  }
  function hex(c) { return '#' + ('000000' + (c & 0xffffff).toString(16)).slice(-6); }
  function rect(g, x, y, w, h, col, a) { g.globalAlpha = a == null ? 1 : a; g.fillStyle = hex(col); g.fillRect(x, y, w, h); g.globalAlpha = 1; }
  function sparkArt() {            // 5x5 plus-shaped pixel spark (white, tinted per particle)
    var c = canvas(5, 5); if (!c) return null; var g = c.getContext('2d');
    rect(g, 2, 0, 1, 5, 0xffffff, 0.85); rect(g, 0, 2, 5, 1, 0xffffff, 0.85); rect(g, 1, 1, 3, 3, 0xffffff, 0.55); rect(g, 2, 2, 1, 1, 0xffffff, 1);
    return c;
  }
  function glowArt(size) {
    var c = canvas(size, size); if (!c) return null; var g = c.getContext('2d');
    var gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
  }
  function lanternArt(p) {         // 11x15 paper lantern: dark cap, ribbed glowing body, small base, drawn at half-res and shown x2
    var c = canvas(11, 15); if (!c) return null; var g = c.getContext('2d'), dark = 0x4a2e28, y;
    rect(g, 4, 0, 3, 1, dark); rect(g, 2, 1, 7, 1, dark);
    for (y = 2; y <= 11; y++) {
      var x0 = y >= 10 ? 2 : 1, x1 = y >= 10 ? 8 : 9;
      rect(g, x0, y, x1 - x0 + 1, 1, p.body); rect(g, x0, y, 1, 1, p.edge); rect(g, x1, y, 1, 1, p.edge);
    }
    rect(g, 5, 2, 1, 10, p.edge, 0.55); rect(g, 1, 6, 9, 1, p.edge, 0.4);
    rect(g, 3, 3, 5, 7, p.core, 0.85); rect(g, 4, 4, 3, 5, 0xfffbe0, 0.95); rect(g, 5, 5, 1, 3, 0xffffff, 1);
    rect(g, 2, 12, 7, 1, dark); rect(g, 4, 13, 3, 1, dark); rect(g, 5, 14, 1, 1, 0xffd070);
    return c;
  }
  function bubbleArt(who, text) {  // canvas plaque (gold edge, plum fill) rendered at 2x so it stays crisp at any zoom
    var c = canvas(8, 8); if (!c) return null;
    var g = c.getContext('2d'), font = 'Georgia, "Times New Roman", serif', fs = 26, wrap = 360, pad = 16;
    g.font = fs + 'px ' + font;
    var words = text.split(' '), lines = [], cur = '';
    words.forEach(function (w) { var n = cur ? cur + ' ' + w : w; if (cur && g.measureText(n).width > wrap) { lines.push(cur); cur = w; } else cur = n; });
    lines.push(cur);
    var tw = 0; lines.forEach(function (l) { tw = Math.max(tw, g.measureText(l).width); });
    g.font = 'bold ' + (fs - 4) + 'px ' + font; tw = Math.max(tw, g.measureText(who).width);
    var w = Math.ceil(tw) + pad * 2, h = pad * 2 + 30 + lines.length * (fs + 6) + 14;
    c.width = w; c.height = h; g = c.getContext('2d');
    rect(g, 4, 0, w - 8, h - 14, 0xe9bb4c); rect(g, 0, 4, w, h - 22, 0xe9bb4c);                  // gold edge with clipped corners
    rect(g, 8, 4, w - 16, h - 22, 0x2f2050); rect(g, 4, 8, w - 8, h - 30, 0x2f2050);
    rect(g, 8, 8, w - 16, 3, 0x4a3478); rect(g, 8, h - 22, w - 16, 3, 0x241840);
    rect(g, w / 2 - 8, h - 14, 16, 4, 0xe9bb4c); rect(g, w / 2 - 6, h - 10, 12, 4, 0xe9bb4c); rect(g, w / 2 - 3, h - 6, 6, 4, 0xe9bb4c);   // tail
    rect(g, w / 2 - 6, h - 14, 12, 4, 0x2f2050); rect(g, w / 2 - 4, h - 10, 8, 3, 0x2f2050); rect(g, w / 2 - 1, h - 7, 2, 2, 0x2f2050);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = 'bold ' + (fs - 4) + 'px ' + font; g.fillStyle = '#f2c44e'; g.fillText(who, w / 2, pad + 24);
    g.font = fs + 'px ' + font; g.fillStyle = '#fff4d8';
    lines.forEach(function (l, i) { g.fillText(l, w / 2, pad + 24 + 10 + (i + 1) * (fs + 6) - 6); });
    return c;
  }

  // ------------------------------------------------------------------ build (lazy, first start)
  function img(key, depth, add) {
    var o = S.scene.add.image(0, 0, key).setDepth(depth).setVisible(false);
    if (add) o.setBlendMode(BM('ADD'));
    return o;
  }
  function detectLite() {
    try {
      var small = root.innerWidth && root.innerWidth < 700;
      var coarse = root.matchMedia && root.matchMedia('(pointer: coarse)').matches;
      return !!(small || coarse);
    } catch (e) { return false; }
  }
  function build() {
    var sc = S.scene, i;
    if (S.built || !sc || !sc.add || !sc.textures || typeof document === 'undefined') return;
    S.lite = detectLite();
    addTex('gwf-px', sparkArt(), false); addTex('gwf-glow', glowArt(128), true);
    LANT.forEach(function (p, k) { addTex('gwf-lantern' + k, lanternArt(p), false); });
    var nP = S.lite ? 150 : 300, nL = S.lite ? 14 : 26, nLt = S.lite ? 12 : 22;
    for (i = 0; i < nP; i++) S.P.push({ im: img('gwf-px', DEPTH.fx, true), on: false });
    for (i = 0; i < 4; i++) S.flash.push({ im: img('gwf-glow', DEPTH.fx - 1, true), on: false, a: 0 });
    for (i = 0; i < 4; i++) S.R.push({ on: false, head: img('gwf-px', DEPTH.fx, true) });
    for (i = 0; i < nL; i++) S.L.push({ on: false, im: img('gwf-lantern' + (i % LANT.length), DEPTH.lantern, false), gl: img('gwf-glow', DEPTH.lantern - 1, true), col: LANT[i % LANT.length].core });
    // plaza string lights on a ring round the fountain, and a warm pool of light on the fountain itself
    var fo = (GW.World && GW.World.DEFAULT_LAYOUT && GW.World.DEFAULT_LAYOUT.fountain) || { gx: 20, gy: 15, r: 2.4 };
    S.fo = fo;
    for (i = 0; i < nLt; i++) {
      var a = Math.PI * 2 * i / nLt, p = iso(fo.gx + Math.cos(a) * (fo.r + 2.9), fo.gy + Math.sin(a) * (fo.r + 2.9));
      S.lights.push({ x: p.x, y: p.y - 12, ph: Math.random() * 6.28, col: FIRE_COLS[i % FIRE_COLS.length][0], im: img('gwf-glow', DEPTH.lights, true), px: img('gwf-px', DEPTH.lights + 1, true) });
    }
    var fp = iso(fo.gx, fo.gy);
    S.pool = img('gwf-glow', DEPTH.lights - 1, true); S.pool.setPosition(fp.x, fp.y + 4).setScale(5.2, 2.7).setTint(0xffc070);
    // griffin statue: an additive gold copy of the statue art plus a halo
    var gr = (GW.World && GW.World.DEFAULT_LAYOUT && GW.World.DEFAULT_LAYOUT.griffin) || { gx: 20, gy: 28.3 }, gp = iso(gr.gx, gr.gy);
    S.gp = gp;
    if (sc.textures.exists('gw-griffin')) {
      S.statue = img('gw-griffin', DEPTH.statue, true);
      S.statue.setOrigin(28 / 56, 70 / 78).setScale(2).setPosition(gp.x, gp.y).setTint(0xffd36a);
    }
    S.statueGlow = img('gwf-glow', DEPTH.statue - 1, true); S.statueGlow.setPosition(gp.x, gp.y - 60).setScale(2.6).setTint(0xffc850);
    S.built = true;
  }

  // ------------------------------------------------------------------ title card (DOM)
  function showTitle() {
    safe(function () {
      if (typeof document === 'undefined' || !document.body) return;
      var el = document.getElementById('gw-festival-title');
      if (!el) {
        el = document.createElement('div'); el.id = 'gw-festival-title';
        el.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:30;pointer-events:none;text-align:center;font-family:Georgia,serif;color:#f2c44e;' +
          'background:rgba(36,24,64,.88);border:3px solid #e9bb4c;border-radius:10px;padding:10px 22px;opacity:0;transition:opacity 1.2s;text-shadow:0 2px 0 #241840;max-width:84vw';
        el.innerHTML = '<div style="font-size:22px;letter-spacing:2px">Founders\' Festival</div><div style="font-size:13px;color:#fff4d8;margin-top:4px">Every secret of Griffinwood has been found.</div>';
        document.body.appendChild(el);
      }
      S.title = el; S.titleT = 6500;
      el.style.display = 'block'; void el.offsetWidth; el.style.opacity = '1';
    });
  }
  function tickTitle(dt, room) {
    var el = S.title; if (!el) return;
    if (room) { el.style.opacity = '0'; return; }
    if (S.titleT > 0) { S.titleT -= dt; if (S.titleT <= 1200) el.style.opacity = '0'; else el.style.opacity = '1'; if (S.titleT <= 0) el.style.display = 'none'; }
  }

  // ------------------------------------------------------------------ view
  function view() {
    var cam = S.scene && S.scene.cameras && S.scene.cameras.main, v = cam && cam.worldView, z = (cam && cam.zoom) || 1;
    if (!v) return { x: -500, y: -300, w: 1000, h: 700, z: z };
    return { x: v.x, y: v.y, w: v.width, h: v.height, z: z };
  }

  // ------------------------------------------------------------------ fireworks
  function freeP() { for (var i = 0; i < S.P.length; i++) if (!S.P[i].on) return S.P[i]; return null; }
  function spawn(x, y, vx, vy, life, col, sz, g, drag, mode) {
    var p = freeP(); if (!p) return null;
    p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.max = life; p.sz = sz; p.g = g; p.drag = drag; p.mode = mode || 0; p.ph = Math.random() * 6.28;
    p.im.setTint(col); p.im.setVisible(true); p.im.setPosition(x, y).setScale(sz).setAlpha(1);
    return p;
  }
  function burst(x, y, kind, cols) {
    var i, n, a, sp, c0 = cols[0], c1 = cols[1], lite = S.lite ? 0.6 : 1;
    S.bursts++;
    var f = null; for (i = 0; i < S.flash.length; i++) if (!S.flash[i].on) { f = S.flash[i]; break; }
    if (f) { f.on = true; f.a = 0.6; f.im.setTint(c0).setPosition(x, y).setScale(4.6).setVisible(true); }
    if (kind === 'peony') {
      n = Math.round(30 * lite);
      for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n + 0.1; sp = rnd(55, 85); spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(1.5, 2), c1, 2, 30, 0.28, 1); }      // inner shell
      n = Math.round(40 * lite);
      for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n + rnd(-0.05, 0.05); sp = rnd(120, 175); spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(1.7, 2.3), i % 3 ? c0 : c1, rnd(2.2, 2.8), 36, 0.28, 1); }
      n = Math.round(14 * lite);
      for (i = 0; i < n; i++) { a = rnd(0, 6.28); sp = rnd(20, 50); spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.9, 1.4), 0xffffff, 1.5, 20, 0.3, 1); }
    } else if (kind === 'ring') {
      n = Math.round(30 * lite);
      for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n; sp = 150; spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp * 0.5, 2, i % 2 ? c0 : c1, 2.4, 26, 0.3, 1); }
      n = Math.round(10 * lite);
      for (i = 0; i < n; i++) { a = rnd(0, 6.28); sp = rnd(15, 40); spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 1.2, 0xffffff, 1, 20, 0.3, 1); }
    } else if (kind === 'willow') {
      n = Math.round(34 * lite);
      for (i = 0; i < n; i++) { a = Math.PI * 2 * i / n + rnd(-0.1, 0.1); sp = rnd(70, 130); spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(2.6, 3.4), 0xffd36a, rnd(2, 2.5), 62, 0.5, 2); }
    } else {                                                           // crackle: a ball of small stars that twinkle out
      n = Math.round(30 * lite);
      for (i = 0; i < n; i++) { a = rnd(0, 6.28); sp = rnd(50, 140); spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(1.1, 2.0), i % 2 ? c0 : 0xffffff, 1.9, 28, 0.35, 3); }
    }
    audio(kind === 'crackle' ? 'crackle' : 'pop');
  }
  function audio(n) { if (GW.Audio && typeof GW.Audio.sfx === 'function') safe(function () { GW.Audio.sfx(n); }); }
  function aim() {                  // where a firework goes off: over the castle if it is on screen, else in the upper sky of the view
    var v = view(), cx = iso(20, 0).x + rnd(-380, 380), cy = rnd(-190, 40);
    var y0 = v.y + v.h * 0.1, y1 = v.y + v.h * 0.5;
    var x = clamp(cx, v.x + v.w * 0.12, v.x + v.w * 0.88), y = clamp(cy, y0, y1);
    return { x: x, y: y, vy: v.y + v.h };
  }
  function launch() {
    var r = null, i; for (i = 0; i < S.R.length; i++) if (!S.R[i].on) { r = S.R[i]; break; }
    if (!r) return;
    var t = aim(), kinds = ['peony', 'peony', 'ring', 'willow', 'crackle'];
    r.on = true; r.t = 0; r.dur = rnd(0.75, 1.05); r.x0 = t.x + rnd(-40, 40); r.y0 = Math.min(t.vy + 40, t.y + 330); r.x1 = t.x; r.y1 = t.y;
    r.kind = kinds[Math.floor(Math.random() * kinds.length)]; r.cols = FIRE_COLS[Math.floor(Math.random() * FIRE_COLS.length)]; r.trail = 0;
    r.head.setVisible(true).setTint(0xffe9a0).setScale(1.6);
    audio('whistle');
  }
  function stepFireworks(dt) {
    var s = dt / 1000, i, p, k;
    for (i = 0; i < S.R.length; i++) {
      var r = S.R[i]; if (!r.on) continue;
      r.t += s; k = clamp(r.t / r.dur, 0, 1);
      var e = 1 - (1 - k) * (1 - k), x = r.x0 + (r.x1 - r.x0) * e, y = r.y0 + (r.y1 - r.y0) * e;
      r.head.setPosition(x, y); r.trail -= s;
      if (r.trail <= 0) { r.trail = 0.035; spawn(x + rnd(-1, 1), y + 2, rnd(-6, 6), rnd(8, 20), 0.45, 0xffc060, 1, 0, 0.5, 4); }
      if (k >= 1) { r.on = false; r.head.setVisible(false); burst(r.x1, r.y1, r.kind, r.cols); }
    }
    for (i = 0; i < S.P.length; i++) {
      p = S.P[i]; if (!p.on) continue;
      p.life -= s;
      if (p.life <= 0) { p.on = false; p.im.setVisible(false); continue; }
      var dr = Math.pow(p.drag, s);
      p.vx *= dr; p.vy = p.vy * dr + p.g * s; p.x += p.vx * s; p.y += p.vy * s;
      var u = p.life / p.max, a = Math.pow(u, 0.8);
      if (p.mode === 3) a *= 0.55 + 0.45 * Math.sin(p.life * 38 + p.ph);                // crackle twinkle
      else if (p.mode === 2) a *= 0.8 + 0.2 * Math.sin(p.life * 14 + p.ph);
      else if (u < 0.35) a *= 0.7 + 0.3 * Math.sin(p.life * 50 + p.ph);                 // dying embers flicker
      p.im.setPosition(p.x, p.y).setAlpha(clamp(a, 0, 1)).setScale(p.sz * (0.55 + 0.45 * u));
    }
    for (i = 0; i < S.flash.length; i++) {
      var f = S.flash[i]; if (!f.on) continue;
      f.a -= s * 0.75;
      if (f.a <= 0) { f.on = false; f.im.setVisible(false); } else f.im.setAlpha(f.a);
    }
  }

  // ------------------------------------------------------------------ lanterns
  function lakePoint() {             // somewhere on the water along the two front edges (the lake)
    var q = Math.random();
    return q < 0.5 ? iso(39.8 + Math.random() * 1.8, rnd(3, 27)) : iso(rnd(3, 36), 29.8 + Math.random() * 1.8);
  }
  function lanternUp(l, pre) {
    var p = lakePoint();
    l.on = true; l.x0 = p.x; l.y0 = p.y; l.age = pre ? rnd(0, 30000) : 0; l.life = rnd(38000, 52000); l.vy = rnd(17, 26); l.vx = rnd(3, 9);
    l.sw = Math.random() * 6.28; l.sz = rnd(0.9, 1.15); l.im.setVisible(true); l.gl.setVisible(true); l.gl.setTint(l.col);
  }
  function stepLanterns(dt, spawnOk, env) {
    var s = dt / 1000, i, l;
    S.laT = (S.laT || 0) - s;
    if (spawnOk && S.laT <= 0) { S.laT = rnd(0.9, 1.8); for (i = 0; i < S.L.length; i++) if (!S.L[i].on) { lanternUp(S.L[i], false); break; } }
    var alive = 0;
    for (i = 0; i < S.L.length; i++) {
      l = S.L[i]; if (!l.on) continue;
      l.age += dt;
      if (!spawnOk && l.age < l.life - 5000) l.life = l.age + 5000;          // after the festival the rest drift off and fade quickly
      if (l.age >= l.life) { l.on = false; l.im.setVisible(false); l.gl.setVisible(false); continue; }
      alive++;
      var sec = l.age / 1000, x = l.x0 + l.vx * sec + Math.sin(sec * 0.7 + l.sw) * 7, y = l.y0 - l.vy * sec;
      var fi = smooth(0, 1500, l.age), fo = 1 - smooth(l.life - 9000, l.life, l.age), fl = 0.85 + 0.15 * Math.sin(sec * 7 + l.sw * 3);
      var a = fi * fo * (env == null ? 1 : env);
      l.im.setPosition(x, y).setScale(2 * l.sz).setAlpha(a);
      l.gl.setPosition(x, y).setScale(1.5 * l.sz).setAlpha(0.55 * a * fl);
    }
    return alive;
  }

  // ------------------------------------------------------------------ lights, statue
  function stepLights(sec, env) {
    var i, o;
    for (i = 0; i < S.lights.length; i++) {
      o = S.lights[i]; var tw = 0.55 + 0.45 * Math.sin(sec * 2.4 + o.ph);
      o.im.setVisible(env > 0.01).setPosition(o.x, o.y).setScale(0.75).setTint(o.col).setAlpha(0.55 * tw * env);
      o.px.setVisible(env > 0.01).setPosition(o.x, o.y).setScale(1.3).setTint(0xfff2c8).setAlpha(clamp(tw * env, 0, 1));
    }
    if (S.pool) S.pool.setVisible(env > 0.01).setAlpha((0.3 + 0.06 * Math.sin(sec * 1.7)) * env);
    var pulse = 0.78 + 0.22 * Math.sin(sec * 1.9);
    if (S.statue) S.statue.setVisible(env > 0.01).setAlpha(0.26 * pulse * env);
    if (S.statueGlow) S.statueGlow.setVisible(env > 0.01).setAlpha(0.3 * pulse * env).setScale(2.6 + 0.2 * Math.sin(sec * 1.9));
    S.moteT -= 1;
    if (env > 0.3 && S.gp && S.moteT <= 0) {                           // gold motes lifting off the statue
      S.moteT = S.lite ? 14 : 7;
      spawn(S.gp.x + rnd(-26, 26), S.gp.y - rnd(20, 110), rnd(-4, 4), rnd(-30, -16), rnd(1.4, 2.2), 0xffe08a, 1, -2, 0.7, 2);
    }
  }
  function hideAll() {
    var i;
    S.P.forEach(function (p) { p.im.setVisible(false); });
    S.flash.forEach(function (f) { f.im.setVisible(false); });
    S.R.forEach(function (r) { r.head.setVisible(false); });
    S.L.forEach(function (l) { l.im.setVisible(false); l.gl.setVisible(false); });
    S.lights.forEach(function (o) { o.im.setVisible(false); o.px.setVisible(false); });
    if (S.pool) S.pool.setVisible(false);
    if (S.statue) S.statue.setVisible(false);
    if (S.statueGlow) S.statueGlow.setVisible(false);
    if (S.toast) S.toast.im.setVisible(false);
    void i;
  }
  function showAgain() {
    S.P.forEach(function (p) { if (p.on) p.im.setVisible(true); });
    S.flash.forEach(function (f) { if (f.on) f.im.setVisible(true); });
    S.R.forEach(function (r) { if (r.on) r.head.setVisible(true); });
    S.L.forEach(function (l) { if (l.on) { l.im.setVisible(true); l.gl.setVisible(true); } });
    if (S.toast) S.toast.im.setVisible(true);
  }

  // ------------------------------------------------------------------ toasts
  function showToast(who, text) {
    if (S.toast) { safe(function () { S.toast.im.destroy(); }); S.toast = null; }
    if (!S.built) return;
    safe(function () {
      var key = 'gwf-toast-' + S.toastI, c = bubbleArt(who, text);
      if (!c) return;
      if (S.scene.textures.exists(key)) S.scene.textures.remove(key);
      addTex(key, c, true);
      var gate = iso(20, 1), side = who.indexOf('Queen') === 0 ? -1 : 1;
      var im = S.scene.add.image(0, 0, key).setOrigin(0.5, 1).setDepth(DEPTH.ui);
      S.toast = { im: im, key: key, t: 0, life: 6200, x: gate.x + side * 90, y: gate.y - 150, w: c.width };
      for (var i = 0; i < 10; i++) spawn(S.toast.x + rnd(-30, 30), S.toast.y + 6, rnd(-18, 18), rnd(-40, -14), rnd(0.9, 1.4), 0xffd36a, 1.2, 30, 0.5, 2);
    });
    if (GW.Activities && typeof GW.Activities.cheer === 'function') safe(function () { setTimeout(function () { GW.Activities.cheer(3); }, 1500); });
  }
  function stepToast(dt) {
    var t = S.toast; if (!t) return;
    t.t += dt;
    if (t.t >= t.life) { safe(function () { t.im.destroy(); }); safe(function () { S.scene.textures.remove(t.key); }); S.toast = null; return; }
    var v = view(), k = clamp(1.15 / v.z, 0.55, 1.5) * 0.5;       // canvas is 2x: 0.5 = natural size, scaled gently with the zoom
    var x = clamp(t.x, v.x + t.w * k / 2 + 8, v.x + v.w - t.w * k / 2 - 8), y = clamp(t.y, v.y + 160 * k, v.y + v.h - 30);
    t.im.setPosition(x, y).setScale(k).setAlpha(smooth(0, 350, t.t) * (1 - smooth(t.life - 600, t.life, t.t)));
  }

  // ------------------------------------------------------------------ clock hold
  function holdTime(dt) {
    var u = clamp(S.el / S.dur, 0, 1), target = S.base;
    if (S.base >= 0.7 && S.base < 0.93) target = Math.min(0.93, S.base + 0.07 * u);
    var cur = nowT(), d = mod(target - cur, 1);
    if (d < 0.0015 || d > 0.9) setT(target);
    else setT(cur + Math.min(d, 0.0035 * dt / 16.7));
  }

  // ------------------------------------------------------------------ run control
  function begin(auto) {
    S.running = true; S.tail = true; S.tailT = 0; S.el = 0; S.dur = (S.opts.duration > 0 ? S.opts.duration : DUR);
    S.toastI = 0; S.nextFw = 3800; S.finale = false; S.fanfared = false; S.bursts = 0; S.laT = 0; S.auto = !!auto; S.wasRoom = false;
    var t = nowT();
    S.base = (t >= 0.7 && t < 0.93) ? t : (t >= 0.93 || t < 0.2) ? t : 0.8;
    safe(function () { if (GW.Journal && GW.Journal.isOpen && GW.Journal.isOpen()) GW.Journal.close(); });
    safe(function () { if (GW.Weather && GW.Weather.state && GW.Weather.force) { S.prevWeather = GW.Weather.state().forced || null; GW.Weather.force('clear'); } });
    safe(function () { if (GW.Activities && GW.Activities.festival) GW.Activities.festival(true); });
    build();
    for (var i = 0; i < S.L.length * 0.6; i++) lanternUp(S.L[i], true);
    showTitle(); audio('fanfare');
    safe(function () { root.dispatchEvent && root.CustomEvent && root.dispatchEvent(new root.CustomEvent('gw-festival', { detail: { running: true } })); });
    if (typeof S.opts.onStart === 'function') safe(function () { S.opts.onStart({ auto: !!auto }); });
  }
  function finish() {
    if (!S.running) return;
    S.running = false; S.tailT = 0;
    safe(function () { if (GW.Activities && GW.Activities.festival) GW.Activities.festival(false); });
    safe(function () { if (GW.Weather && GW.Weather.force) GW.Weather.force(S.prevWeather || null); });
    S.prevWeather = undefined;
    safe(function () { root.dispatchEvent && root.CustomEvent && root.dispatchEvent(new root.CustomEvent('gw-festival', { detail: { running: false } })); });
    if (typeof S.opts.onEnd === 'function') safe(function () { S.opts.onEnd(); });
  }
  function poll() {
    if (!complete()) { if (lsGet(SEEN_KEY)) lsDel(SEEN_KEY); S.readyAt = 0; return; }   // eggs reset: the next completion celebrates again
    if (S.running || lsGet(SEEN_KEY)) return;
    var now = S.clock;
    if (!S.readyAt) S.readyAt = now + 2500;                       // let the last egg's message land first
    if (now < S.readyAt || inRoom() || !isDuskOrNight(nowT())) return;
    F.start({ auto: true });
  }

  // ------------------------------------------------------------------ public API
  F.install = function (scene, opts) {
    S.opts = opts || {}; S.total = +S.opts.total > 0 ? +S.opts.total : 28;
    if (S.scene === scene && S.installed) return F;
    S.scene = scene; S.installed = true; S.pollT = 1500;
    safe(function () { if (scene && scene.events && scene.events.once) scene.events.once('shutdown', function () { S.scene = null; S.installed = false; S.built = false; S.P = []; S.L = []; S.R = []; S.flash = []; S.lights = []; S.toast = null; S.statue = S.statueGlow = S.pool = null; }); });
    return F;
  };
  F.start = function (o) {
    o = o || {};
    if (S.running) return false;
    if (!(o.auto || o.force || keeperRec())) return false;
    if (o.auto) markKeeper();                                     // earned by finding every egg (first time only; replays never write it)
    if (o.auto) lsSet(SEEN_KEY, '1');
    begin(!!o.auto);
    return true;
  };
  F.stop = function () { if (S.running) { finish(); S.el = S.dur; } };
  F.running = function () { return !!S.running; };
  F.keeper = function () { return !!keeperRec(); };
  F.keeperAt = function () { var r = keeperRec(); return r ? (+r.at || 0) : 0; };
  F.check = function () { safe(poll); };
  F.update = function (time, delta) {
    safe(function () {
      var dt = clamp(+delta || 0, 0, 100);
      S.clock += dt; S.pollT -= dt;
      if (S.pollT <= 0) { S.pollT = 1000; poll(); }
      if (!S.running && !S.tail) return;
      var room = inRoom(), i;
      if (S.running) holdTime(dt);
      if (S.running && !room) {
        S.el += dt;
        while (S.toastI < TOASTS.length && S.el >= TOASTS[S.toastI][0] * 1000 * (S.dur / DUR)) { var T = TOASTS[S.toastI++]; showToast(T[1], T[2]); }
        if (!S.finale && S.el >= S.dur * 0.68) { S.finale = true; audio('fanfare'); }
        S.nextFw -= dt;
        if (S.nextFw <= 0 && S.el < S.dur - 3000) {
          launch();
          if (S.finale) { if (Math.random() < 0.55) safe(function () { setTimeout(launch, 250); }); S.nextFw = rnd(450, 900); }
          else S.nextFw = rnd(1500, 2600);
        }
        if (S.el >= S.dur) finish();
      }
      if (!S.running) { S.tailT += room ? 0 : dt; }
      if (S.built) {
        if (room) { if (S.shown) { hideAll(); S.shown = false; } }
        else {
          if (!S.shown) { showAgain(); S.shown = true; }
          var sec = (time || 0) / 1000, env = S.running ? smooth(0, 5000, S.el) * (1 - smooth(S.dur - 6000, S.dur, S.el)) : 0;
          stepFireworks(dt);
          var alive = stepLanterns(dt, S.running && S.el < S.dur - 9000, 1);
          stepLights(sec, env);
          stepToast(dt);
          if (!S.running) { var busy = alive > 0 || S.P.some(function (p) { return p.on; }) || !!S.toast; if (!busy || S.tailT > 15000) S.tail = false; }
        }
      } else if (!S.running) S.tail = false;
      tickTitle(dt, room);
      void i;
    });
  };
  F.state = function () {
    return { running: S.running, tail: S.tail, el: Math.round(S.el), dur: S.dur, keeper: F.keeper(), seen: !!lsGet(SEEN_KEY), built: S.built, lite: S.lite, bursts: S.bursts,
      particles: S.P.filter(function (p) { return p.on; }).length, lanterns: S.L.filter(function (l) { return l.on; }).length, toast: !!S.toast, toasts: S.toastI, err: S.lastError };
  };

  // ------------------------------------------------------------------ certificate (for the journal's Keeper page)
  F.certificateHTML = function (o) {
    o = o || {};
    if (!F.keeper()) return '';
    var total = +o.total > 0 ? +o.total : S.total, gold = '#b8862b', ink = '#4a2f1a';
    var crest = '<svg viewBox="0 0 64 72" width="54" height="61" style="display:block;margin:0 auto" aria-hidden="true">' +
      '<path d="M32 3 L59 11 V34 C59 53 46 65 32 70 C18 65 5 53 5 34 V11 Z" fill="#e9bb4c" stroke="#8a5a1c" stroke-width="2"/>' +
      '<path d="M32 9 L53 15 V34 C53 49 43 59 32 64 C21 59 11 49 11 34 V15 Z" fill="#3d2a63"/>' +
      '<path d="M32 22 L22 16 L24 26 L16 24 L22 32 L14 34 L24 38 L32 44 L40 38 L50 34 L42 32 L48 24 L40 26 L42 16 Z" fill="#f6e3a0" stroke="#e9bb4c" stroke-width="1"/>' +
      '<path d="M32 28 L35 35 L43 36 L37 41 L39 49 L32 45 L25 49 L27 41 L21 36 L29 35 Z" fill="#e9bb4c"/>' +
      '</svg>';
    var btn = o.replay === false ? '' :
      '<div style="margin-top:10px"><button type="button" onclick="try{GW.Festival.start({replay:true})}catch(e){}return false" ' +
      'style="font-family:Georgia,serif;font-size:13px;color:#2f2050;background:#f2c44e;border:2px solid #8a5a1c;border-radius:6px;padding:5px 12px;cursor:pointer">Watch the festival again</button></div>';
    return '<div class="gwf-cert" style="box-sizing:border-box;max-width:340px;margin:6px auto;padding:12px 14px 12px;text-align:center;font-family:Georgia,\'Times New Roman\',serif;color:' + ink + ';' +
      'background:linear-gradient(#fff3cf,#f6dd9c);border:3px double ' + gold + ';border-radius:6px;box-shadow:0 0 0 2px #fff0b8 inset,0 2px 8px rgba(60,30,10,.35)">' +
      crest +
      '<div style="font-size:11px;letter-spacing:3px;color:#8a5a1c;margin-top:6px">THE FOUNDERS\' FESTIVAL</div>' +
      '<div style="font-size:22px;font-weight:bold;color:#7a4a10;margin:3px 0 2px;text-shadow:0 1px 0 #fff3cf">Keeper of Griffinwood</div>' +
      '<div style="font-size:12px;font-style:italic">This is to certify that</div>' +
      '<div style="height:26px;margin:4px 16px 2px;border-bottom:2px dotted ' + gold + ';position:relative"><span style="position:absolute;left:50%;bottom:-10px;transform:translateX(-50%);background:#f8e3a6;padding:0 6px;color:' + gold + ';font-size:14px">&#10022;</span></div>' +
      '<div style="font-size:12px;line-height:1.4;margin-top:12px">found all ' + total + ' hidden wonders of the village, and was thanked by Queen Maelis and King Tobiah with lanterns, fireworks and a toast.</div>' +
      '<div style="font-size:10px;letter-spacing:2px;color:#8a5a1c;margin-top:8px">MAY YOUR LANTERNS ALWAYS RISE</div>' + btn + '</div>';
  };

  F._test = { launch: launch, burst: burst, S: S, TOASTS: TOASTS, KEEPER_KEY: KEEPER_KEY, SEEN_KEY: SEEN_KEY, poll: poll, markKeeper: markKeeper };
})();
