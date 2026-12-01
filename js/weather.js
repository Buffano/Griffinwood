/* Griffinwood Village - weather (Round G / v10)
 * Occasional light rain and morning / evening fog over the village map.
 * All art is generated here (pixel rain streaks, iso ripple rings, a tiny splash crown and soft
 * fog wisps); nothing is loaded. Plain browser script on the global GW, fails soft everywhere.
 *
 * API
 *   GW.Weather.install(scene, { getTime, seed, lite, onChange })   once, after GW.World.build
 *   GW.Weather.update(time, delta)     every frame, after GW.World.setDaylight
 *   GW.Weather.now()                   'clear' | 'rain' | 'snow' | 'fog'   ('snow' replaces 'rain' in winter, v18)
 *   GW.Weather.setSeason(season)       v18: odds and look follow GW.Season ('spring' | 'summer' | 'autumn' | 'winter')
 *   GW.Weather.force(kind, opts)       'rain' | 'fog' | 'clear' to pin it (testing); null or 'auto'
 *                                      returns to the schedule; opts.instant skips the 1 s fade
 *   GW.Weather.state()                 { kind, rain, fog, day, forced, inRoom, lite, drops }
 *   GW.Weather.plan(day)               that day's schedule { rain:{a,b,peak}|null, fog:[{a,b,peak}] }
 *   GW.Weather.today()                 plan for the current day
 *
 * Events: opts.onChange(kind, prev) and a window 'gw-weather' CustomEvent { kind, prev } fire when
 * now() changes, so other modules can add lines like "Bit wet today!" without a hard dependency.
 * Audio: calls GW.Audio.setWeather({ rain, fog, indoor }) 5x a second (rain bed in js/audio.js).
 *
 * Schedule: days are counted from getTime() wrapping past midnight. In every block of three days
 * exactly one has a rain spell (14-28% of the day, somewhere between 0.30 and 0.86); about 45%
 * of days start with dawn fog (lifts by ~0.31-0.37) and ~22% get evening fog (0.77-0.93).
 * Rain and fog never overlap. With the 2-minute day that is a shower roughly every 6 minutes.
 *
 * Drawing (depths): puddles -446 and ripples -440 (flat on the ground, under every prop, villager
 * and building, and under the day/night grade 900000), fog veil 893000 and wisps 894000 (under
 * the grade too, so dawn fog is peach and night fog plum-blue). Rain streaks 900050 and splashes
 * 900060 sit just above the grade so they stay readable by day; they take their own night tint
 * and lamp pools (900100+) still glow over them. Bubbles and hover signs (950000+) stay on top.
 * GW.World.setWeather (v10 hook in world.js) greys the grade and fades sun shafts, cast shadows
 * and drifting petals; with an older world.js a fallback multiply layer is used instead.
 * Puddles fill on the plaza / paved paths over ~8 s of rain and dry over ~30 s; half the ripples
 * land in visible puddles.
 *
 * Cheap on phones: pooled images only (no per-frame allocation), drops capped at 150 (70 in lite
 * mode, auto when the screen is small or the pointer is coarse; halved again for reduced motion),
 * ripples 20 (10), splashes 16 (8), puddles 14 (8); fog is 10 (6) big soft images plus one veil. While document.body has 'gw-in-room' everything is
 * hidden and particle updates stop; the rain ambience drops to a muffled indoor level.
 */
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  var GW = root.GW = root.GW || {};
  var Weather = GW.Weather = GW.Weather || {};

  var DEPTH = { puddle: -446, ripple: -440, veil: 893000, fog: 894000, rain: 900050, splash: 900060, fallback: 899500 };
  var RAMP = 0.03;                      // fade in / out of a spell, in day fractions (~3.6 s)
  var EASE_MS = 1100;                   // real-time easing toward the target (smooths Skip ahead)
  var NIGHT_TINT = 0x7d84c4;            // rain sits above the world grade, so it takes its own night tint
  var FORCED = { rain: { rain: 0.85, fog: 0 }, fog: { rain: 0, fog: 0.85 }, clear: { rain: 0, fog: 0 } };

  var S = {
    scene: null, getTime: null, onChange: null, seed: 1, day: 0, lastT: null,
    rain: 0, fog: 0, kind: 'clear', forced: null, instant: false,
    lite: false, caps: null, inRoom: false, shown: true, built: false,
    drops: [], ripples: [], splashes: [], wisps: [], puddles: [], wet: 0, wetShown: -1, veil: null, fallback: null,
    season: 'spring', snow: false, night: 0, tintN: -1, lastWorld: { rain: -1, fog: -1 }, audioT: 0, sprayIx: 0, rippleIx: 0, zoomS: 0
  };

  // ------------------------------------------------------------------ helpers
  function safe(fn) { try { return fn(); } catch (e) { S.lastError = String(e && e.message || e); return null; } }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function mod(a, b) { return ((a % b) + b) % b; }
  function hash(a, b) {
    var h = (a | 0) ^ Math.imul(b | 0, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0; var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mix(a, b, t) {
    var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255;
    return (Math.round(ar + ((b >> 16 & 255) - ar) * t) << 16) | (Math.round(ag + ((b >> 8 & 255) - ag) * t) << 8) | Math.round(ab + ((b & 255) - ab) * t);
  }
  function nightOf(t) { var n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t); return smooth(0.5, 0.9, n); }   // same curve as world.js
  function BM(name) { return (root.Phaser && root.Phaser.BlendModes && root.Phaser.BlendModes[name]) || 0; }
  function inRoom() {
    try { return !!(typeof document !== 'undefined' && document.body && document.body.classList.contains('gw-in-room')); } catch (e) { return false; }
  }

  // ------------------------------------------------------------------ schedule
  // v18: odds per season. period = one spell per that many days (rain; snow in winter), len = spell length (day fractions),
  // dawn / eve = chance of morning / evening fog. 'spring' is the original v10 schedule.
  var ODDS = {
    spring: { period: 3, len: [0.14, 0.14], dawn: 0.45, eve: 0.22 },
    summer: { period: 4, len: [0.09, 0.10], dawn: 0.22, eve: 0.08 },
    autumn: { period: 2, len: [0.16, 0.16], dawn: 0.62, eve: 0.30 },
    winter: { period: 3, len: [0.16, 0.16], dawn: 0.38, eve: 0.16 }
  };
  function plan(day, seed, season) {
    seed = seed == null ? S.seed : seed;
    day = Math.max(0, day | 0);
    var O = ODDS[season || S.season] || ODDS.spring, per = O.period;
    var block = Math.floor(day / per), slot = Math.floor(rng(hash(seed, 7001 + block))() * per);
    var r = rng(hash(seed, 31 + day)), p = { day: day, rain: null, fog: [] };
    var u1 = r(), u2 = r(), u3 = r();
    if (day % per === slot) {
      var len = O.len[0] + u1 * O.len[1], a = 0.30 + u2 * (0.86 - len - 0.30);
      p.rain = { a: a, b: a + len, peak: 0.65 + 0.35 * u3 };
    }
    var f1 = r(), f2 = r(), f3 = r(), e1 = r(), e2 = r(), e3 = r();
    if (f1 < O.dawn && !(p.rain && p.rain.a < 0.40)) p.fog.push({ a: 0.10, b: 0.31 + f2 * 0.06, peak: 0.7 + 0.3 * f3 });
    if (e1 < O.eve && !(p.rain && p.rain.b > 0.73)) p.fog.push({ a: 0.77 + e2 * 0.03, b: 0.93, peak: 0.55 + 0.3 * e3 });
    return p;
  }
  function spell(w, t) { return w ? w.peak * smooth(w.a, w.a + RAMP, t) * (1 - smooth(w.b - RAMP, w.b, t)) : 0; }
  function targetAt(day, t) {
    var p = plan(day), f = 0;
    for (var i = 0; i < p.fog.length; i++) f = Math.max(f, spell(p.fog[i], t));
    return { rain: spell(p.rain, t), fog: f };
  }
  function kindOf(rain, fog) { return rain > 0.3 ? (S.snow ? 'snow' : 'rain') : fog > 0.3 ? 'fog' : 'clear'; }

  // ------------------------------------------------------------------ art (all original, generated)
  function canvas(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function px(g, x, y, col, a) { g.fillStyle = 'rgba(' + (col >> 16 & 255) + ',' + (col >> 8 & 255) + ',' + (col & 255) + ',' + a + ')'; g.fillRect(x, y, 1, 1); }
  function addTex(scene, key, c, linear) {
    if (!c) return false;
    if (scene.textures.exists(key)) return true;
    scene.textures.addCanvas(key, c);
    safe(function () {
      var FM = root.Phaser && root.Phaser.Textures && root.Phaser.Textures.FilterMode;
      if (FM) scene.textures.get(key).setFilter(linear ? FM.LINEAR : FM.NEAREST);
    });
    return true;
  }
  // rain streak: 1 px wide, leaning left 1 px per 3 down (wind from the east), faint tail, bright head
  function dropArt(len) {
    var w = Math.ceil(len / 3) + 1, c = canvas(w, len); if (!c) return null;
    var g = c.getContext('2d');
    for (var y = 0; y < len; y++) {
      var x = w - 1 - Math.floor(y / 3), k = (y + 1) / len;
      px(g, x, y, y >= len - 2 ? 0xffffff : 0xdde8f8, (0.22 + 0.78 * k).toFixed(3));
    }
    return c;
  }
  // iso ripple ring (2:1 ellipse), plotted pixel by pixel
  function ringArt(rx, a, inner) {
    var ry = rx / 2, w = Math.ceil(rx) * 2 + 3, h = Math.ceil(ry) * 2 + 3, c = canvas(w, h); if (!c) return null;
    var g = c.getContext('2d'), cx = (w - 1) / 2, cy = (h - 1) / 2, seen = {};
    function ring(r, al) {
      for (var i = 0; i < 96; i++) {
        var t = i / 96 * Math.PI * 2, x = Math.round(cx + Math.cos(t) * r), y = Math.round(cy + Math.sin(t) * r / 2), k = x + ',' + y;
        if (seen[k]) continue; seen[k] = 1;
        px(g, x, y, y < cy ? 0xf2f7ff : 0xcad8ec, (al * (y < cy ? 1 : 0.75)).toFixed(3));   // lit far rim, dimmer near rim
      }
    }
    ring(rx, a);
    if (inner) ring(inner, a * 0.5);
    return c;
  }
  // puddle: flat iso pool of slate water with a pale sky-glint along the far rim
  function puddleArt(seed) {
    var r = rng(seed), w = 22 + Math.floor(r() * 12), h = Math.ceil(w / 2) + 1, c = canvas(w, h); if (!c) return null;
    var g = c.getContext('2d'), cx = (w - 1) / 2, cy = (h - 1) / 2, rx = w / 2 - 0.5, ry = h / 2 - 0.5;
    var lobe = { x: cx + (r() - 0.5) * rx * 0.8, y: cy + (r() - 0.5) * ry * 0.5, r: 0.45 + r() * 0.25 };
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var dx = (x - cx) / rx, dy = (y - cy) / ry, d = dx * dx + dy * dy;
      var lx = (x - lobe.x) / (rx * lobe.r), ly = (y - lobe.y) / (ry * lobe.r), d2 = lx * lx + ly * ly;
      var dd = Math.min(d * (1 + 0.18 * Math.sin(x * 1.3 + seed)), d2 * 1.4);
      if (dd > 1) continue;
      if (dd > 0.74) px(g, x, y, y < cy ? 0xdce6f6 : 0x4a5674, y < cy ? 0.7 : 0.5);         // rim: lit far edge, damp near edge
      else px(g, x, y, 0x3c4b6e, 0.34 + 0.12 * dd);                                          // see-through dark water
    }
    // sky glints: two short horizontal streaks of reflected light in the far half
    [[0.3, 0.42, 0.55], [0.55, 0.62, 0.3]].forEach(function (gl) {
      var yy = Math.round(cy - ry * gl[0]), x0 = Math.round(cx - rx * gl[1] + r() * 3), n = Math.round(rx * gl[2]);
      for (var i = 0; i < n; i++) px(g, x0 + i, yy, 0xc8d8ee, 0.55);
    });
    return c;
  }
  // v18 snowflakes: tiny soft pixels (1x1, 2x2, a 3x3 plus, a dim 2x2)
  function flakeArt(n) {
    var c = canvas(3, 3); if (!c) return null; var g = c.getContext('2d'), W = 0xffffff;
    if (n === 0) px(g, 1, 1, W, 1);
    else if (n === 1) { px(g, 1, 1, W, 1); px(g, 2, 1, W, 0.9); px(g, 1, 2, W, 0.9); px(g, 2, 2, W, 0.75); }
    else if (n === 2) { px(g, 1, 1, W, 1); px(g, 0, 1, W, 0.55); px(g, 2, 1, W, 0.55); px(g, 1, 0, W, 0.55); px(g, 1, 2, W, 0.55); }
    else { px(g, 1, 1, 0xdcebff, 0.8); px(g, 2, 1, 0xdcebff, 0.6); }
    return c;
  }
  function splashArt(f) {
    var c = canvas(7, 4); if (!c) return null;
    var g = c.getContext('2d'), col = 0xeef4ff;
    if (f === 0) { px(g, 3, 3, col, 0.9); px(g, 2, 2, col, 0.8); px(g, 4, 2, col, 0.8); px(g, 3, 1, col, 0.5); }
    else { px(g, 1, 2, col, 0.6); px(g, 5, 2, col, 0.6); px(g, 0, 1, col, 0.35); px(g, 6, 1, col, 0.35); px(g, 3, 3, col, 0.3); }
    return c;
  }
  // soft fog wisp: a band of overlapping squashed blobs, faded out at both ends
  function wispArt(seed) {
    var W = 256, H = 72, c = canvas(W, H); if (!c) return null;
    var g = c.getContext('2d'), r = rng(seed);
    for (var i = 0; i < 22; i++) {
      var x = 20 + r() * (W - 40), y = H * (0.42 + (r() - 0.5) * 0.3), rad = 14 + r() * 30, al = 0.28 + r() * 0.3;
      g.save(); g.translate(x, y); g.scale(1, 0.42 + r() * 0.2);
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
      gr.addColorStop(0, 'rgba(255,255,255,' + al.toFixed(3) + ')'); gr.addColorStop(0.6, 'rgba(255,255,255,' + (al * 0.4).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.fill(); g.restore();
    }
    g.globalCompositeOperation = 'destination-in';
    var m = g.createLinearGradient(0, 0, W, 0);
    m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.22, 'rgba(0,0,0,1)'); m.addColorStop(0.78, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m; g.fillRect(0, 0, W, H);
    return c;
  }

  // ------------------------------------------------------------------ build
  function viewOf(scene) {
    var cam = scene && scene.cameras && scene.cameras.main, z = (cam && cam.zoom) || 1, v = cam && cam.worldView;
    if (v && v.width > 0) return { x: v.x, y: v.y, w: v.width, h: v.height, z: z, sw: v.width * z, sh: v.height * z };
    var sw = (cam && cam.width) || (scene.scale && scene.scale.width) || 800, sh = (cam && cam.height) || (scene.scale && scene.scale.height) || 600;
    var sx = (cam && cam.scrollX) || 0, sy = (cam && cam.scrollY) || 0;
    return { x: sx + (sw - sw / z) / 2, y: sy + (sh - sh / z) / 2, w: sw / z, h: sh / z, z: z, sw: sw, sh: sh };
  }
  function detectLite(scene) {
    var small = false, coarse = false, reduced = false;
    safe(function () { var w = scene.scale.width, h = scene.scale.height; small = w * h < 520000 || Math.min(w, h) < 500; });
    safe(function () { coarse = !!(root.matchMedia && root.matchMedia('(pointer: coarse)').matches); });
    safe(function () { reduced = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); });
    return { lite: small || coarse, reduced: reduced };
  }
  // puddles collect on paving: plaza, paved runs and paths from the world plan, away from the fountain
  function puddleCells(scene, n, r) {
    var P = scene.__gwWorld && scene.__gwWorld.P, L = (P && P.L) || (GW.World && GW.World.DEFAULT_LAYOUT), out = [];
    if (!L) return out;
    var blocked = (P && P.blocked) || { has: function () { return false; } }, cand = [], fo = L.fountain;
    [].concat(L.plaza ? [L.plaza] : [], L.paved || [], L.paths || []).forEach(function (R) {
      for (var y = R.y0; y <= R.y1; y++) for (var x = R.x0; x <= R.x1; x++) {
        if (blocked.has(x + ',' + y)) continue;
        if (fo && Math.hypot(x - fo.gx, y - fo.gy) < (fo.inlay || fo.r || 2) + 1) continue;
        cand.push({ gx: x, gy: y });
      }
    });
    for (var i = 0; i < n && cand.length; i++) {
      var k = Math.floor(r() * cand.length), c = cand.splice(k, 1)[0];
      cand = cand.filter(function (o) { return Math.abs(o.gx - c.gx) + Math.abs(o.gy - c.gy) > 2; });   // keep them apart
      out.push({ gx: c.gx + (r() - 0.5) * 0.5, gy: c.gy + (r() - 0.5) * 0.5 });
    }
    return out;
  }
  function build(scene) {
    var ok = true;
    ['15', '12', '9', '6'].forEach(function (n) { ok = addTex(scene, 'gww-drop' + n, dropArt(+n)) && ok; });
    [[2, 0.95, 0], [4, 0.85, 0], [6, 0.65, 3], [8.5, 0.38, 5]].forEach(function (r, i) { ok = addTex(scene, 'gww-ring' + i, ringArt(r[0], r[1], r[2])) && ok; });
    ok = addTex(scene, 'gww-splash0', splashArt(0)) && addTex(scene, 'gww-splash1', splashArt(1)) && ok;
    for (var fi = 0; fi < 4; fi++) ok = addTex(scene, 'gww-flake' + fi, flakeArt(fi)) && ok;
    for (var i = 0; i < 3; i++) ok = addTex(scene, 'gww-wisp' + i, wispArt(4100 + i * 77), true) && ok;
    for (i = 0; i < 4; i++) ok = addTex(scene, 'gww-puddle' + i, puddleArt(300 + i * 41)) && ok;
    if (!ok) return false;
    var C = S.caps, r = rng(hash(S.seed, 99)), k;
    for (k = 0; k < C.drops; k++) {
      var len = [12, 9, 15, 6, 12, 9][k % 6];
      var img = scene.add.image(0, 0, 'gww-drop' + len).setOrigin(1, 1).setDepth(DEPTH.rain).setVisible(false);
      S.drops.push({ img: img, on: false, sx: 0, sy: 0, ey: 0, v: 0, a: 0.62 + r() * 0.36, len: len, ph: r() * 6.283, fk: k % 4 });
    }
    for (k = 0; k < C.ripples; k++) S.ripples.push({ img: scene.add.image(0, 0, 'gww-ring0').setDepth(DEPTH.ripple).setVisible(false), t: -1, f: -1 });
    for (k = 0; k < C.splashes; k++) S.splashes.push({ img: scene.add.image(0, 0, 'gww-splash0').setOrigin(0.5, 1).setDepth(DEPTH.splash).setVisible(false), t: -1, f: -1 });
    puddleCells(scene, C.puddles, r).forEach(function (cell, j) {
      var p = GW.iso ? GW.iso(cell.gx, cell.gy) : { x: (cell.gx - cell.gy) * 32, y: (cell.gx + cell.gy) * 16 };
      var im = scene.add.image(Math.round(p.x), Math.round(p.y), 'gww-puddle' + (j % 4)).setScale(2).setDepth(DEPTH.puddle).setAlpha(0).setVisible(false);
      if (j % 2 && im.setFlipX) im.setFlipX(true);
      S.puddles.push({ img: im, x: p.x, y: p.y, hw: im.width || 28 });
    });
    S.veil = scene.add.rectangle(0, 0, 9000, 7000, 0xd9dbe8, 1).setDepth(DEPTH.veil).setVisible(false);
    for (k = 0; k < C.wisps; k++) {
      var wi = scene.add.image(0, 0, 'gww-wisp' + (k % 3)).setDepth(DEPTH.fog + k).setVisible(false);
      if (wi.setTint) wi.setTint(k % 2 ? 0xe6e9f6 : 0xf2eef0);
      S.wisps.push({ img: wi, lx: r() * 4000, ly: (k + 0.3 + r() * 0.4) / C.wisps, vx: 5 + r() * 9, wf: 0.55 + r() * 0.4, a0: 0.7 + r() * 0.3, ph: r() * 6.28 });
    }
    if (!(GW.World && typeof GW.World.setWeather === 'function')) {
      S.fallback = scene.add.rectangle(0, 0, 9000, 7000, 0xffffff, 1).setBlendMode(BM('MULTIPLY')).setDepth(DEPTH.fallback).setVisible(false);
    }
    return true;
  }

  // ------------------------------------------------------------------ per-frame
  function spawnDrop(d, V, fresh) {
    var sh = V.sh, sw = V.sw;
    d.ey = sh * (0.04 + Math.random() * 1.02);                        // where it lands (screen px): spread over the view
    var fall = sh * (0.22 + Math.random() * 0.45);
    d.sy = fresh ? d.ey - Math.random() * fall : d.ey - fall;
    d.sx = -0.05 * sw + Math.random() * sw * 1.3 + (d.ey - d.sy) / 3;   // lean: x drifts left 1/3 of the fall
    d.v = (sh / 800) * (850 + Math.random() * 450);
    if (S.snow) { fall = sh * (0.3 + Math.random() * 0.5); d.sy = fresh ? d.ey - Math.random() * fall : d.ey - fall; d.sx = -0.05 * sw + Math.random() * sw * 1.1; d.v = (sh / 800) * (55 + Math.random() * 75); }
    d.on = true;
  }
  function puff(list, kind, wx, wy) {
    var n = list.length; if (!n) return;
    var ix = kind === 'r' ? (S.rippleIx = (S.rippleIx + 1) % n) : (S.sprayIx = (S.sprayIx + 1) % n), p = list[ix];
    if (p.t >= 0 && kind === 'r') return;                             // ripple still playing: skip rather than steal
    p.t = 0; p.f = -1; p.img.setPosition(Math.round(wx), Math.round(wy)).setVisible(true);
  }
  function stepRain(V, dt, time) {
    // streak art stays at the world's scale 2, kept between 1.5 and 4 screen px per art pixel
    var want = Math.round(S.caps.drops * clamp(S.rain * 1.15, 0, 1)), s = clamp(2 * V.z, 1.5, 4) / V.z, sec = dt / 1000, i, d;
    var zoomChanged = Math.abs(s - S.zoomS) > 0.01; S.zoomS = s;
    var alphaK = (0.35 + 0.65 * clamp(S.rain / 0.85, 0, 1)) * (1 - (S.snow ? 0.1 : 0.35) * S.night);
    if (Math.abs(S.night - S.tintN) > 0.03 || (S.night === 0 && S.tintN !== 0)) {   // re-tint only when the light really changed
      S.tintN = S.night; var tc = mix(0xffffff, NIGHT_TINT, S.night);
      for (i = 0; i < S.drops.length; i++) if (S.drops[i].img.setTint) S.drops[i].img.setTint(tc);
      for (i = 0; i < S.splashes.length; i++) if (S.splashes[i].img.setTint) S.splashes[i].img.setTint(tc);
    }
    for (i = 0; i < S.drops.length; i++) {
      d = S.drops[i];
      if (!d.on) {
        if (i < want) { spawnDrop(d, V, true); d.img.setVisible(true).setScale(s); }
        else continue;
      }
      if (zoomChanged) d.img.setScale(s);
      d.sy += d.v * sec; d.sx -= S.snow ? d.v * sec * 0.12 - Math.sin(time * 0.0016 + d.ph) * sec * 26 : d.v * sec / 3;
      if (d.sy >= d.ey && S.snow) { if (i >= want) { d.on = false; d.img.setVisible(false); continue; } spawnDrop(d, V, false); }
      else if (d.sy >= d.ey) {
        var wx = V.x + d.sx / V.z, wy = V.y + d.ey / V.z;
        if (Math.random() < 0.55) puff(S.splashes, 's', wx, wy);
        if (Math.random() < 0.3) {
          var pd = S.wet > 0.25 && Math.random() < 0.6 ? S.puddles[Math.floor(Math.random() * S.puddles.length)] : null;
          if (pd && pd.x > V.x && pd.x < V.x + V.w && pd.y > V.y && pd.y < V.y + V.h) puff(S.ripples, 'r', pd.x + (Math.random() - 0.5) * pd.hw, pd.y + (Math.random() - 0.5) * pd.hw * 0.35);
          else puff(S.ripples, 'r', wx, wy + 2);
        }
        if (i >= want) { d.on = false; d.img.setVisible(false); continue; }
        spawnDrop(d, V, false);
      }
      d.img.setPosition(Math.round(V.x + d.sx / V.z), Math.round(V.y + d.sy / V.z)).setAlpha(d.a * alphaK);
    }
    for (i = 0; i < S.ripples.length; i++) {
      var p = S.ripples[i]; if (p.t < 0) continue;
      p.t += dt; var f = Math.floor(p.t / 150);
      if (f > 3) { p.t = -1; p.img.setVisible(false); continue; }
      if (f !== p.f) { p.f = f; p.img.setTexture('gww-ring' + f).setScale(2); }
      p.img.setAlpha(0.85 * (1 - (p.t % 150) / 400));
    }
    for (i = 0; i < S.splashes.length; i++) {
      var q = S.splashes[i]; if (q.t < 0) continue;
      q.t += dt; var g = Math.floor(q.t / 70);
      if (g > 1) { q.t = -1; q.img.setVisible(false); continue; }
      if (g !== q.f) { q.f = g; q.img.setTexture('gww-splash' + g).setScale(s); }
    }
  }
  function stepFog(V, dt, time) {
    var f = S.fog, show = f > 0.01, i;
    S.veil.setVisible(show);
    if (show) S.veil.setPosition(V.x + V.w / 2, V.y + V.h / 2).setAlpha(0.2 * f);
    var K = 0.8;                                                      // fog moves with the camera at 20%: loosely attached to the land
    for (i = 0; i < S.wisps.length; i++) {
      var w = S.wisps[i];
      if (!show) { if (w.img.visible) w.img.setVisible(false); continue; }
      w.lx += w.vx * dt / 1000;
      var dw = V.w * w.wf * 1.1, dh = dw * 0.32, spanX = V.w + dw * 0.6, spanY = V.h + dh * 0.6;
      var x = V.x - dw * 0.3 + mod(w.lx - V.x * K, spanX);
      var y = V.y - dh * 0.3 + mod(w.ly * spanY - V.y * K, spanY);
      w.img.setVisible(true).setPosition(x, y).setDisplaySize(dw, dh)
        .setAlpha(Math.min(1, f * w.a0 * (0.85 + 0.25 * Math.sin(time * 0.0004 + w.ph))));
    }
  }
  function setShown(v) {
    if (S.shown === v) return;
    S.shown = v;
    if (!v) {
      S.drops.forEach(function (d) { d.on = false; d.img.setVisible(false); });
      S.ripples.concat(S.splashes).forEach(function (p) { p.t = -1; p.img.setVisible(false); });
      S.wisps.forEach(function (w) { w.img.setVisible(false); });
      S.puddles.forEach(function (p) { p.img.setVisible(false); });
      if (S.veil) S.veil.setVisible(false);
      if (S.fallback) S.fallback.setVisible(false);
    }
    S.wetShown = -1; S.tintN = -1;
  }
  function pushWorld() {
    var lw = S.lastWorld, wr = S.snow ? S.rain * 0.4 : S.rain;                      // snow greys the light less than rain
    if (Math.abs(lw.rain - wr) < 0.004 && Math.abs(lw.fog - S.fog) < 0.004) return;
    lw.rain = wr; lw.fog = S.fog;
    if (GW.World && typeof GW.World.setWeather === 'function') { safe(function () { GW.World.setWeather(S.scene, { rain: wr, fog: S.fog }); }); return; }
    if (S.fallback) {
      var k = wr * 0.32 + S.fog * 0.1, c = Math.round(255 * (1 - k));
      S.fallback.setFillStyle((c << 16) | (Math.round(255 * (1 - k * 0.8)) << 8) | Math.round(255 * (1 - k * 0.5)), 1);
    }
  }

  function update(time, delta) {
    if (!S.scene) return;
    safe(function () {
      var dt = clamp(+delta || 16, 0, 100), t = 0.3;
      if (S.getTime) { var v = +S.getTime(); if (isFinite(v)) t = mod(v, 1); }
      if (S.lastT != null && t < S.lastT - 0.5) S.day++;
      S.lastT = t; S.night = nightOf(t);
      var tg = S.forced ? FORCED[S.forced] : targetAt(S.day, t), e = S.instant ? 1 : clamp(dt / EASE_MS, 0, 1) * 2.2;
      e = Math.min(1, e);
      S.rain += (tg.rain - S.rain) * e; S.fog += (tg.fog - S.fog) * e;
      if (S.rain < 0.002 && tg.rain === 0) S.rain = 0;
      if (S.fog < 0.002 && tg.fog === 0) S.fog = 0;
      S.instant = false;
      var k = kindOf(S.rain, S.fog);
      if (k !== S.kind) {
        var prev = S.kind; S.kind = k;
        if (S.onChange) safe(function () { S.onChange(k, prev); });
        safe(function () { if (root.dispatchEvent && root.CustomEvent) root.dispatchEvent(new root.CustomEvent('gw-weather', { detail: { kind: k, prev: prev } })); });
      }
      // ground wetness: soaks in over ~8 s of rain, dries over ~30 s after it stops
      var wt = S.rain > 0.25 && !S.snow ? 1 : 0;
      S.wet = wt > S.wet ? Math.min(1, S.wet + dt / 8000 * (S.instantWet ? 1e9 : 1)) : Math.max(0, S.wet - dt / 30000);
      S.instantWet = false;
      var room = inRoom(); S.inRoom = room;
      pushWorld();
      S.audioT -= dt;
      if (S.audioT <= 0 && GW.Audio && GW.Audio.setWeather) { S.audioT = 200; GW.Audio.setWeather({ rain: S.snow ? 0 : S.rain, fog: S.fog, indoor: room, snow: S.snow ? S.rain : 0 }); }
      if (!S.built) return;
      setShown(!room);
      if (room) return;
      var V = viewOf(S.scene);
      if (S.fallback) {
        S.fallback.setVisible(S.rain + S.fog > 0.01);
        if (S.fallback.visible) S.fallback.setPosition(V.x + V.w / 2, V.y + V.h / 2);
      }
      if (Math.abs(S.wet - S.wetShown) > 0.01 || (S.wet === 0 && S.wetShown !== 0)) {
        S.wetShown = S.wet;
        for (var i = 0; i < S.puddles.length; i++) S.puddles[i].img.setVisible(S.wet > 0.01).setAlpha(S.wet);
      }
      stepRain(V, dt, time);
      stepFog(V, dt, time);
    });
  }

  // ------------------------------------------------------------------ public API
  Weather.install = function (scene, opts) {
    opts = opts || {};
    return safe(function () {
      if (S.scene) return Weather;
      S.scene = scene;
      S.getTime = typeof opts.getTime === 'function' ? opts.getTime : null;
      S.onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
      S.seed = opts.seed != null ? (opts.seed | 0) : Math.floor(Math.random() * 1e9);
      var L = detectLite(scene), lite = opts.lite != null ? !!opts.lite : L.lite;
      S.lite = lite;
      S.caps = { drops: lite ? 70 : 150, ripples: lite ? 10 : 20, splashes: lite ? 8 : 16, wisps: lite ? 6 : 10, puddles: lite ? 8 : 14 };
      if (L.reduced) S.caps.drops = Math.round(S.caps.drops / 2);
      var sn = GW.Season && typeof GW.Season.get === 'function' ? GW.Season.get() : S.season; if (ODDS[sn]) S.season = sn;
      S.snow = false;
      if (scene && scene.add && scene.textures) S.built = !!safe(function () { return build(scene); });
      if (S.season === 'winter') Weather.setSeason('winter');
      safe(function () { if (scene.events) scene.events.once('shutdown', function () { S.scene = null; S.built = false; S.drops = []; S.ripples = []; S.splashes = []; S.wisps = []; S.puddles = []; }); });
      update(0, 16);
      return Weather;
    }) || Weather;
  };
  Weather.update = update;
  Weather.now = function () { return S.kind; };
  // v18: follow GW.Season. Winter turns rain into snow (flakes, no puddles or splashes); the odds table changes.
  Weather.setSeason = function (season) {
    return safe(function () {
      if (!ODDS[season]) return false;
      S.season = season; var snow = season === 'winter';
      if (snow !== S.snow) {
        S.snow = snow;
        S.drops.forEach(function (d) {
          d.on = false; d.img.setVisible(false);
          d.img.setTexture(snow ? 'gww-flake' + d.fk : 'gww-drop' + d.len);
          if (d.img.setOrigin) d.img.setOrigin(snow ? 0.5 : 1, snow ? 0.5 : 1);
        });
        S.ripples.concat(S.splashes).forEach(function (q) { q.t = -1; q.img.setVisible(false); });
        S.wet = 0; S.wetShown = -1; S.tintN = -1;
      }
      return true;
    });
  };
  Weather.force = function (kind, o) {
    if (kind == null || kind === 'auto' || !FORCED[kind]) S.forced = null; else S.forced = kind;
    if (o && o.instant) { S.instant = true; S.instantWet = kind === 'rain'; if (kind !== 'rain') S.wet = 0; if (S.scene) update(0, 16); }
    return S.forced || 'auto';
  };
  Weather.state = function () {
    return { kind: S.kind, rain: +S.rain.toFixed(3), fog: +S.fog.toFixed(3), day: S.day, forced: S.forced, inRoom: S.inRoom, lite: S.lite,
      built: S.built, drops: S.drops.filter(function (d) { return d.on; }).length, seed: S.seed, season: S.season, snow: S.snow, err: S.lastError || null };
  };
  Weather.plan = function (day, season) { return plan(day == null ? S.day : day, null, season); };
  Weather.today = function () { return plan(S.day); };
  Weather._test = { plan: plan, targetAt: targetAt, kindOf: kindOf, S: S, setDay: function (d) { S.day = d | 0; } };
})();
