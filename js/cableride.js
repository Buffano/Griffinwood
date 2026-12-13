/* Griffinwood Village - js/cableride.js  (v33.2)  The cable car between the Rumbleback Mesas and Velmarrow
 * GW.CableRide.play(dir, done): a short full-screen ride scene, painted in code on a low-resolution canvas and scaled up crisp.
 *   dir 'down': the car leaves the Mesa platform; red cliffs slide up past; the clouds close in and the rain begins; Velmarrow grows
 *   from a skyline into towers and canals (the heron catching the rain on the tallest one); the car swings into the lower station.
 *   dir 'up' plays the same scene in reverse. About 6 seconds; tap (or press a key) to skip. With reduced motion, a still frame.
 * Fails soft: if anything goes wrong, done() is called straight away. All art original.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var W = 240, H = 150, DUR = 6200;
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function mix(c1, c2, k) { var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16); var r = Math.round(lerp(a >> 16, b >> 16, k)), g = Math.round(lerp(a >> 8 & 255, b >> 8 & 255, k)), bl = Math.round(lerp(a & 255, b & 255, k)); return 'rgb(' + r + ',' + g + ',' + bl + ')'; }
  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  // the city, drawn once at full scale onto its own canvas; scaled up as the car comes down
  var CITY = null;
  function city() {
    if (CITY) return CITY;
    var c = document.createElement('canvas'); c.width = 240; c.height = 110; var g = c.getContext('2d'), r = rng(32), i;
    g.fillStyle = '#3a3654'; g.fillRect(0, 70, 240, 40);                                               // the city floor
    for (i = 0; i < 6; i++) { g.fillStyle = '#5a7aa8'; g.fillRect(0, 78 + i * 6, 240, 2); }             // canals, far to near
    g.fillStyle = '#6a8ac0'; g.fillRect(104, 70, 30, 40);                                               // the Grand Canal, down the middle
    var TOW = [[20, 30, 'spire'], [44, 22, 'dome'], [70, 40, 'spire'], [96, 16, 'heron'], [140, 34, 'dome'], [166, 26, 'spire'], [190, 44, 'crown'], [214, 32, 'spire']];
    for (i = 0; i < 40; i++) { var x = (i * 6 + r() * 4) | 0, h = 8 + (r() * 22 | 0); g.fillStyle = ['#4a4470', '#544c7a', '#5e5484', '#4e4a6e'][i % 4]; g.fillRect(x, 74 - h, 6, h); g.fillStyle = r() < 0.5 ? '#ffd890' : '#e0bc54'; if (r() < 0.6) g.fillRect(x + 2, 74 - h + 3, 1, 1); }
    TOW.forEach(function (t) {
      var x = t[0], top = t[1]; g.fillStyle = '#463e6a'; g.fillRect(x - 5, top, 10, 74 - top); g.fillStyle = '#ffd890'; g.fillRect(x - 1, top + 8, 2, 2); g.fillRect(x - 1, top + 20, 2, 2);
      g.fillStyle = '#5a2a7a';
      if (t[2] === 'spire' || t[2] === 'heron') { for (var k = 0; k < 10; k++) g.fillRect(x - 5 + k / 2, top - k, 10 - k, 1); }
      if (t[2] === 'dome') { for (var j = 0; j < 6; j++) g.fillRect(x - 5 + j, top - 6 + j / 2, 10 - j * 2 + 2, 1); g.fillRect(x - 5, top - 3, 10, 3); }
      if (t[2] === 'crown') { g.fillStyle = '#c89a34'; g.fillRect(x - 5, top - 4, 10, 4); g.fillRect(x - 5, top - 7, 2, 3); g.fillRect(x - 1, top - 8, 2, 4); g.fillRect(x + 3, top - 7, 2, 3); }
      if (t[2] === 'heron') { g.fillStyle = '#e0bc54'; g.fillRect(x - 1, top - 15, 2, 5); g.fillRect(x, top - 17, 3, 2); g.fillRect(x + 3, top - 16, 2, 1); }   // the gold heron, catching the rain
    });
    // the Mesa Gate and the lower station, near the front
    g.fillStyle = '#8a8098'; g.fillRect(200, 84, 30, 16); g.fillStyle = '#5a2a7a'; g.fillRect(200, 80, 30, 4); g.fillStyle = '#c89a34'; g.fillRect(200, 80, 30, 1);
    CITY = c; return c;
  }

  // one frame. k: 0 = at the Mesa platform, 1 = arriving in Velmarrow
  function paint(g, k, t) {
    var rain = ss(0.35, 0.6, k), cloud = Math.max(0, 1 - Math.abs(k - 0.45) / 0.18);
    // sky: Mesa evening gold and pink, turning to Velmarrow's rainy lavender
    var sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, mix('#e8a070', '#6a6a8e', ss(0.25, 0.6, k))); sky.addColorStop(1, mix('#f4d0a0', '#9a94b4', ss(0.25, 0.6, k)));
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // the city, small and far at first, filling the bottom of the window as the car comes down
    var cs = lerp(0.45, 1.7, ss(0.2, 1, k)), cw = 240 * cs, ch = 110 * cs, cx = W / 2 - cw / 2 + lerp(30, -20, k) * cs, cy = lerp(H - 20, H - ch + 22, ss(0.2, 1, k));
    g.globalAlpha = lerp(0.55, 1, ss(0.3, 0.8, k)); g.imageSmoothingEnabled = false; g.drawImage(city(), cx, cy, cw, ch); g.globalAlpha = 1;
    // the Mesa cliffs on the right, sliding up past the window as the car descends
    var off = k * 260, i, R = rng(7);
    for (i = 0; i < 14; i++) {
      var y0 = 20 + i * 22 - off, x0 = 150 + (R() * 30 | 0) - (i % 3) * 6 + ss(0, 0.5, k) * 40 + ss(0.55, 0.95, k) * 120;   // the cliffs fall away behind as the city opens up
      if (y0 > H || y0 + 22 < -10) continue;
      g.fillStyle = ['#a8503a', '#b8604a', '#9a4834', '#c87058'][i % 4]; g.fillRect(x0, y0, W - x0, 23);
      g.fillStyle = '#7a3424'; g.fillRect(x0, y0 + 21, W - x0, 2);                                  // the strata lines
      g.fillStyle = '#d8886a'; g.fillRect(x0, y0, 2, 22);
    }
    // the Mesa platform, at the top of the ride (only while it is still in view)
    if (k < 0.25) { var py = 96 - k * 400; g.fillStyle = '#7a5232'; g.fillRect(150, py, 90, 8); g.fillStyle = '#5a3a22'; for (i = 0; i < 6; i++) g.fillRect(156 + i * 14, py + 8, 3, 40); g.fillStyle = '#5a2a7a'; g.fillRect(170, py - 18, 40, 9); g.fillStyle = '#f0cc30'; for (i = 0; i < 7; i++) g.fillRect(174 + i * 5, py - 15, 3, 3); }
    // the cloud bank, halfway down
    if (cloud > 0) { var C = rng(11); g.fillStyle = 'rgba(214,210,226,' + (0.85 * cloud) + ')'; for (i = 0; i < 26; i++) { var bx = (C() * (W + 60) - 30 + t * 0.01 * (i % 2 ? 1 : -1)) % (W + 60), by = 20 + C() * 110; g.beginPath(); g.arc(bx, by, 10 + C() * 18, 0, Math.PI * 2); g.fill(); } }
    // the lower station, coming up to meet the car at the end
    if (k > 0.82) { var ly = lerp(H + 10, H - 26, ss(0.82, 1, k)); g.fillStyle = '#8a8098'; g.fillRect(0, ly, 110, 40); g.fillStyle = '#5a2a7a'; g.fillRect(0, ly - 8, 110, 8); g.fillStyle = '#c89a34'; g.fillRect(0, ly - 8, 110, 1); g.fillRect(52, ly - 14, 6, 6); }
    // rain
    if (rain > 0) { var D = rng(99 + (t / 70 | 0)); g.fillStyle = 'rgba(200,214,240,' + (0.55 * rain) + ')'; for (i = 0; i < 60 * rain; i++) g.fillRect(D() * W | 0, D() * H | 0, 1, 3); }
    // the cable (from the top right, down to the bottom left) and the car hanging from it, swaying
    var ax = W + 10, ay = -6, bx2 = -10, by2 = H * 0.86, mx = W * 0.5, my = lerp(ay, by2, 0.5) + 8;
    g.strokeStyle = '#2a2430'; g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my + 6, bx2, by2); g.stroke();
    g.beginPath(); g.moveTo(ax, ay + 4); g.quadraticCurveTo(mx, my + 10, bx2, by2 + 4); g.stroke();
    var px = W * 0.52, pyc = 0.25 * ay + 0.5 * (my + 6) + 0.25 * by2 - 3, sw = Math.sin(t * 0.004) * 0.06 + (k > 0.95 ? Math.sin(t * 0.02) * 0.04 : 0);
    g.save(); g.translate(px, pyc); g.rotate(sw);
    g.fillStyle = '#2a2430'; g.fillRect(-1, 0, 2, 14); g.fillRect(-6, -2, 12, 3);                     // the hanger and the wheels on the cable
    g.fillStyle = '#5a2a7a'; g.fillRect(-16, 14, 32, 4); g.fillStyle = '#c89a34'; g.fillRect(-16, 14, 32, 1);   // the roof, Velmarrow purple and gold
    g.fillStyle = '#b8804e'; g.fillRect(-15, 18, 30, 22); g.fillStyle = '#8a5a34'; g.fillRect(-15, 38, 30, 2);   // a timber cabin, Mesa-built
    g.fillStyle = '#ffe0a0'; for (i = 0; i < 3; i++) g.fillRect(-12 + i * 9, 21, 6, 8);                // windows (somebody is looking out of one)
    g.fillStyle = '#e8c0a0'; g.fillRect(-2, 24, 3, 3); g.fillStyle = '#3a2a2a'; g.fillRect(-2, 23, 3, 1);
    g.restore();
    // a soft vignette, like looking out of the car
    var v = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,14,30,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }

  var CR = GW.CableRide = {};
  CR.paint = paint;                                   // for tests
  CR.playing = false;
  CR.play = function (dir, done) {
    var called = false; function finish() { if (called) return; called = true; CR.playing = false; try { done && done(); } catch (e) { /* the hop reports its own errors */ } }
    try {
      if (typeof document === 'undefined' || !document.body) return finish();
      var reduce = false; try { reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* default */ }
      var wrap = document.createElement('div');
      wrap.id = 'gw-cableride';
      wrap.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#1a1420;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .35s;cursor:pointer';
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var sc = Math.max(1, Math.min(Math.floor(root.innerWidth / W), Math.floor(root.innerHeight / H))) || 1;
      cv.style.cssText = 'width:' + (W * sc) + 'px;height:' + (H * sc) + 'px;image-rendering:pixelated;image-rendering:crisp-edges';
      var hint = document.createElement('div'); hint.textContent = dir === 'up' ? 'Up to the Rumbleback Mesas · tap to skip' : 'Down to Velmarrow · tap to skip';
      hint.style.cssText = 'position:absolute;bottom:14px;left:0;right:0;text-align:center;color:#f4e8c4;font:12px Georgia,serif;opacity:.75;text-shadow:0 1px 2px #000';
      wrap.appendChild(cv); wrap.appendChild(hint); document.body.appendChild(wrap);
      var g = cv.getContext('2d'), t0 = null, stopped = false, len = reduce ? 1400 : DUR;
      CR.playing = true;
      function end() {
        if (stopped) return; stopped = true;
        try { document.removeEventListener('keydown', end); } catch (e) { /* fine */ }
        finish();                                       // the hop starts underneath (the camera fades, the card shows) ...
        wrap.style.opacity = '0'; root.setTimeout(function () { try { wrap.remove(); } catch (e) { /* gone */ } }, 450);   // ... while the ride fades away
      }
      wrap.addEventListener('pointerdown', end); document.addEventListener('keydown', end);
      root.requestAnimationFrame(function () { wrap.style.opacity = '1'; });
      function frame(ts) {
        if (stopped) return;
        if (t0 == null) t0 = ts;
        var e = ts - t0, p = Math.min(1, e / len), k = reduce ? 0.62 : p;
        if (dir === 'up') k = 1 - k;
        try { paint(g, k, e); } catch (er) { end(); return; }
        if (p >= 1) { end(); return; }
        root.requestAnimationFrame(frame);
      }
      root.requestAnimationFrame(frame);
      root.setTimeout(end, len + 1500);                 // never hang, whatever the frame clock does
    } catch (e) { finish(); }
  };
})();
