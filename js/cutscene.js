/* Griffinwood Village - js/cutscene.js  (v53)  A small player for painted scenes
 * GW.Cutscene.play(scenes, { id, at: { n: fn }, done })   scenes: [{ ms, text, title, draw(g, W, H, k, time, F) }]
 *   k runs 0..1 through the scene. The picture is painted small and shown big (W x H art pixels to fit the screen, about 190 on the short side).
 *   at[n] runs once when scene n starts, behind the picture; done() runs when it is over, or skipped (skipping still runs every at[]).
 *   Tap anywhere for the next scene. The Skip button is always there. With "reduce motion" the pictures hold still and wait for a tap.
 * GW.Cutscene.WAKE, FLIGHT, HOMEWARD, AGAIN, FLAME: the five that exist.   GW.Cutscene.active()
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), CS = (GW.Cutscene = {}), cur = null;
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Cutscene:', e && e.message); return null; } }
  CS.active = function () { return !!cur; };
  CS.play = function (scenes, o) {
    o = o || {}; if (cur || typeof document === 'undefined' || !document.body) { return false; }
    var calm = !!safe(function () { return root.matchMedia('(prefers-reduced-motion: reduce)').matches; });
    var d = document.createElement('div'); d.id = 'gw-cutscene'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'A short film');
    d.style.cssText = 'position:fixed;inset:0;z-index:9300;opacity:0;transition:opacity .45s;background:#1a1430;overflow:hidden;font-family:Georgia,serif;cursor:pointer;touch-action:manipulation';
    var c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated'; d.appendChild(c);
    var cap = document.createElement('div'); cap.setAttribute('aria-live', 'polite'); cap.style.cssText = 'position:absolute;left:50%;bottom:max(26px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(560px,88vw);box-sizing:border-box;padding:12px 18px;background:rgba(43,33,64,.88);border:2px solid #e8b84a;border-radius:10px;color:#fff6e0;font-size:18px;line-height:1.4;text-align:center'; d.appendChild(cap);
    var sk = document.createElement('button'); sk.type = 'button'; sk.textContent = 'Skip'; sk.style.cssText = 'position:absolute;right:12px;top:max(12px,env(safe-area-inset-top));min-width:64px;min-height:44px;background:rgba(43,33,64,.8);border:1px solid #e8b84a;border-radius:8px;color:#fff6e0;font:16px Georgia,serif;cursor:pointer'; d.appendChild(sk);
    var S = cur = { n: -1, t0: 0, W: 0, H: 0 }, ran = {}, g, last = 0;
    function size() { var w = d.clientWidth || root.innerWidth || 390, h = d.clientHeight || root.innerHeight || 760, s = Math.max(1, Math.min(w, h) / 190); S.W = c.width = Math.round(w / s); S.H = c.height = Math.round(h / s); g = c.getContext('2d'); g.imageSmoothingEnabled = false; }
    function run(n) { if (ran[n]) return; ran[n] = 1; if (o.at && o.at[n]) safe(o.at[n]); }
    function go(n) {
      if (n >= scenes.length) return end(); S.n = n; S.t0 = now(); var q = scenes[n]; cap.textContent = ''; if (q.title) { var b = document.createElement('div'); b.textContent = q.title; b.style.cssText = 'font-size:26px;color:#f6c84a'; cap.appendChild(b); }
      var p = document.createElement('div'); p.textContent = q.text; cap.appendChild(p); paint(); if (o.at && o.at[n]) root.setTimeout(function () { run(n); S.t0 = now(); }, n ? 60 : 560);
    }
    function now() { return root.performance ? performance.now() : Date.now(); }
    function paint() { if (cur !== S || S.n < 0) return; var q = scenes[S.n], e = now() - S.t0, k = calm ? 0.6 : Math.min(1, e / q.ms); safe(function () { g.imageSmoothingEnabled = false; q.draw(g, S.W, S.H, k, calm ? 0 : now(), F); }); }
    function loop() { if (cur !== S) return; var t = now(); if (t - last > 45) { last = t; paint(); if (!calm && now() - S.t0 > scenes[S.n].ms) go(S.n + 1); } if (cur === S) (root.requestAnimationFrame || root.setTimeout)(loop, 50); }
    function end() { if (cur !== S) return; for (var i = 0; i < scenes.length; i++) run(i); cur = null; root.removeEventListener('resize', size); if (o.done) safe(o.done); d.style.opacity = '0'; d.style.pointerEvents = 'none'; root.setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 480); }
    CS._next = function () { if (cur === S) go(S.n + 1); }; CS._skip = end;
    sk.addEventListener('click', function (e) { e.stopPropagation(); end(); }); d.addEventListener('click', function (e) { e.stopPropagation(); if (cur === S && now() - S.t0 > 500) go(S.n + 1); });
    ['pointerdown', 'pointerup', 'touchstart', 'touchend'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(d); size(); root.addEventListener('resize', size); root.setTimeout(function () { d.style.opacity = '1'; }, 20); go(0); last = now(); (root.requestAnimationFrame || root.setTimeout)(loop, 50); return true;
  };

  // ------------------------------------------------------------------ things to paint with
  var F = {
    r: function (g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
    sky: function (g, W, H, cs, y1) { var n = 14, h = (y1 || H) / n; for (var i = 0; i < n; i++) { var q = i / (n - 1) * (cs.length - 1), a = Math.min(cs.length - 2, Math.floor(q)); g.fillStyle = mix(cs[a], cs[a + 1], q - a); g.fillRect(0, Math.floor(i * h), W, Math.ceil(h) + 1); } },
    put: function (g, A, x, y, s, flip) { s = s || 1; var w = A.c.width * s, h = A.c.height * s; g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); g.drawImage(A.c, Math.round(-A.ax * s), Math.round(-A.ay * s), Math.round(w), Math.round(h)); g.restore(); },
    cloud: function (g, x, y, s, c) { F.r(g, x, y, 34 * s, 5 * s, c); F.r(g, x + 5 * s, y - 4 * s, 22 * s, 5 * s, c); F.r(g, x + 11 * s, y - 7 * s, 10 * s, 4 * s, c); },
    disc: function (g, cx, cy, r, c) { g.fillStyle = c; for (var y = -r; y <= r; y++) { var w = Math.sqrt(r * r - y * y); g.fillRect(Math.round(cx - w), Math.round(cy + y), Math.round(w * 2), 1); } }
  };
  function hx(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) { a = hx(a); b = hx(b); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }).join(',') + ')'; }
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function flier(g, W, H, k, time, s, y) { var A = GW.DragonArt.fly(Math.floor(time / 190) % 4, true); F.put(g, A, W * 0.5 + Math.sin(time * 0.0006) * 5, H * (y || 0.42) + Math.sin(time * 0.0016) * 4, s || 1); }
  function castle(g, x, y, s) { // home, from a long way up
    var r = F.r; r(g, x - 34 * s, y - 16 * s, 68 * s, 18 * s, '#c8a878'); r(g, x - 34 * s, y - 20 * s, 68 * s, 5 * s, '#6a5a9a'); [-36, -14, 10, 32].forEach(function (o, i) { r(g, x + o * s, y - (28 + (i & 1) * 6) * s, 8 * s, (30 + (i & 1) * 6) * s, '#e0c490'); r(g, x + (o - 1) * s, y - (33 + (i & 1) * 6) * s, 10 * s, 6 * s, '#7a68b0'); r(g, x + (o + 3) * s, y - (38 + (i & 1) * 6) * s, 2 * s, 6 * s, '#7a68b0'); });
    r(g, x - 5 * s, y - 9 * s, 9 * s, 11 * s, '#7a4a2a'); for (var i = 0; i < 9; i++) { r(g, x + (-44 + i * 10) * s, y + (5 + (i * 7) % 11) * s, 7 * s, 5 * s, i % 3 ? '#e8d8b8' : '#d8b090'); r(g, x + (-45 + i * 10) * s, y + (2 + (i * 7) % 11) * s, 9 * s, 4 * s, ['#5a78b8', '#b85a48', '#5a9a7a'][i % 3]); r(g, x + (-42 + i * 10) * s, y + (6 + (i * 7) % 11) * s, 2 * s, 2 * s, '#ffe08a'); }
  }
  function tiles(g, W, H, y0) { for (var y = 0; y * 9 < H - y0 + 9; y++) for (var x = -1; x * 16 < W + 16; x++) { var n = rnd(x + 40, y), X = x * 16 + (y & 1) * 8, Y = y0 + y * 9; F.r(g, X, Y, 15, 8, n < 0.3 ? '#4a6cb0' : n < 0.7 ? '#5a80c4' : '#6e94d4'); F.r(g, X, Y, 15, 1, '#94b4e8'); F.r(g, X, Y + 8, 16, 1, '#2f4a84'); } }

  CS.WAKE = [
    { ms: 7000, text: 'There is no snoring on the blue roof this morning.', draw: function (g, W, H, k, time) {
      F.sky(g, W, H, ['#8ac4ec', '#f8d8b8'], H * 0.62); F.disc(g, W * 0.24, H * 0.2, 14, '#fff0b8'); for (var i = 0; i < 4; i++) F.cloud(g, ((i * 71 + time * 0.004) % (W + 60)) - 40, 24 + i * 19, 1, '#ffffff'); tiles(g, W, H, H * 0.56);
      F.r(g, W * 0.76, H * 0.36, 20, H * 0.26, '#a8705a'); F.r(g, W * 0.76 - 3, H * 0.36 - 5, 26, 7, '#c88c70'); var f = k < 0.42 ? Math.floor(time / 700) % 2 : k < 0.5 ? 3 : k < 0.62 ? 3 : 2; F.put(g, GW.Creatures.dragonling('smudge', f), W * 0.46, H * 0.62, 3);
      if (k > 0.72) { g.fillStyle = '#2b2140'; g.fillRect(Math.round(W * 0.46 - 52), Math.round(H * 0.62 - 98), 26, 22); g.fillStyle = '#fff6e0'; g.fillRect(Math.round(W * 0.46 - 50), Math.round(H * 0.62 - 96), 22, 18); F.r(g, W * 0.46 - 41, H * 0.62 - 93, 3, 8, '#8a2030'); F.r(g, W * 0.46 - 41, H * 0.62 - 83, 3, 3, '#8a2030'); }
    } },
    { ms: 6500, text: 'Smudge comes down. It is the first time, and it is mostly on purpose.', draw: function (g, W, H, k, time) {
      F.sky(g, W, H, ['#8ac4ec', '#d8ecf0'], H); var gy = H * 0.74, i; for (var y = 0; y < 9; y++) for (var x = 0; W * 0.52 + x * 14 - y * 7 < W; x++) F.r(g, W * 0.52 + x * 14 + (y & 1) * 7 - y * 7, H * 0.2 + y * 8, 13, 7, rnd(x, y) < 0.5 ? '#5a80c4' : '#6e94d4');
      F.r(g, W * 0.6, H * 0.2 + 72, W * 0.5, gy - H * 0.2 - 72, '#f0dcb0'); F.r(g, W * 0.6, H * 0.2 + 72, 5, gy, '#7a4a2a'); F.r(g, W * 0.76, H * 0.2 + 84, 20, 22, '#ffe08a'); F.r(g, 0, gy, W, H - gy, '#6ab060'); for (i = 0; i < 60; i++) F.r(g, rnd(i, 1) * W, gy + rnd(i, 2) * (H - gy), 3, 3, ['#f4a0b8', '#fff0c0', '#b79be0', '#5a9a50'][i % 4]);
      var u = Math.min(1, k / 0.34), land = u >= 1, X = W * 0.62 - u * W * 0.28, Y = H * 0.36 + u * u * (gy + 8 - H * 0.36); F.put(g, GW.Creatures.dragonling('smudge', land ? (k < 0.5 ? 6 : k < 0.72 ? 4 : 2) : 3), X, Y - (land ? Math.max(0, Math.sin((k - 0.34) * 30)) * 6 * Math.max(0, 1 - (k - 0.34) * 5) : 0), 2);
      if (k > 0.5 && k < 0.95) { var q = (k - 0.5) / 0.45, rr = 6 + q * 16; for (i = 0; i < 28; i++) F.r(g, X - 44 - q * 20 + Math.cos(i / 28 * 6.283) * rr, Y - 34 - q * 50 + Math.sin(i / 28 * 6.283) * rr * 0.7, 3, 3, 'rgba(255,255,255,' + (1 - q) + ')'); }
    } },
    { ms: 8000, text: '"Smudge! You are UP!" says his mother, and grows. "Properly up! Then it is time you met the others, my love. All of them. It is a very long way."', draw: function (g, W, H, k, time) {
      F.sky(g, W, H, ['#8ac4ec', '#e8f0e0'], H); var gy = H * 0.72, i; F.r(g, 0, gy, W, H, '#6ab060'); for (i = 0; i < 50; i++) F.r(g, rnd(i, 3) * W, gy + 4 + rnd(i, 4) * (H - gy), 3, 2, ['#f4a0b8', '#fff0c0', '#8acc70'][i % 3]); var s = 1.4 + 2.2 * ease(k / 0.4);
      F.put(g, GW.Creatures.mossFrame(k < 0.12 ? 0 : 6 + Math.floor(time / 260) % 2), W * 0.42, gy + 8, s); for (i = 0; i < 12; i++) { var a = i * 0.52 + time * 0.001; F.r(g, W * 0.42 + Math.cos(a) * 30 * s, gy - 28 * s + Math.sin(a) * 26 * s, 2, 2, '#fff0a0'); } F.put(g, GW.Creatures.dragonling('smudge', Math.floor(time / 500) % 3 ? 2 : 6), W * 0.78, gy + 14, 2);
    } }
  ];
  CS.FLIGHT = [
    { ms: 8500, text: 'Mother Moss breathes in. And in. And in. She goes past the lamp posts. She goes past the roofs.', draw: function (g, W, H, k, time) {
      F.sky(g, W, H, ['#5a5aa8', '#e08a90', '#ffd8a0'], H * 0.8); var gy = H * 0.8, i, s = 0.7 + 4.2 * ease(k * 1.15); F.disc(g, W * 0.84, H * 0.5, 13, '#fff0c0'); F.put(g, GW.Creatures.mossFrame(k < 0.8 ? Math.floor(time / 700) % 2 : 6 + Math.floor(time / 300) % 2), W * 0.5, gy + 3, s);
      F.r(g, 0, gy, W, H, '#4a7a58'); for (i = 0; i < 7; i++) { var x = (i + 0.2) * W / 7; if (Math.abs(i - 3) < 1) continue; F.r(g, x, gy - 14, 20, 17, i % 2 ? '#e8d4a8' : '#d8b890'); F.r(g, x - 2, gy - 22, 24, 9, ['#5a78b8', '#b85a48', '#5a9a7a'][i % 3]); F.r(g, x + 6, gy - 9, 5, 5, '#ffe08a'); }
      for (i = 0; i < 6; i++) { x = W * (0.2 + i * 0.12); F.r(g, x, gy + 5, 4, 6, ['#c84a5a', '#3f6ac0', '#e8b440', '#8a5ab8', '#4a8a5a', '#d8783a'][i]); F.r(g, x, gy + 2 - (k > 0.3 && i % 2 ? Math.abs(Math.sin(time * 0.008 + i)) * 2 : 0), 4, 4, '#f6d0a8'); }
    } },
    { ms: 9500, text: 'It turns out it was never a shawl.', draw: function (g, W, H, k, time) {
      F.sky(g, W, H, ['#4a4a98', '#c86a90', '#ffb878'], H * 0.7); F.r(g, 0, H * 0.7, W, H, '#3a6a9a'); for (var i = 0; i < 26; i++) F.r(g, (rnd(i, 1) * W + time * 0.004) % W, H * 0.71 + rnd(i, 2) * H * 0.3, 8, 1, '#f0a888'); F.disc(g, W * 0.86, H * 0.66, 15, '#fff0c0'); F.r(g, 0, H * 0.7, W, 1, '#ffd8a0');
      var s = 1.5 - k * 1.05, y = H * (0.77 + k * 0.03); F.r(g, W * 0.4 - 60 * s, y - 2 * s, 120 * s, 22 * s, '#5a9a5a'); castle(g, W * 0.4, y, s); for (i = 0; i < 5; i++) F.cloud(g, W - ((i * 83 + time * 0.03) % (W + 90)), H * (0.1 + i * 0.1), 1, i % 2 ? '#f4b8b0' : '#ffe0c8'); flier(g, W, H, k, time, 1);
    } },
    { ms: 9500, text: 'Old Thane comes part of the way. He says he was only passing.', draw: function (g, W, H, k, time) {
      F.sky(g, W, H, ['#2a2a68', '#6a4a90', '#d88a90'], H * 0.62); for (var i = 0; i < 30; i++) F.r(g, rnd(i, 5) * W, rnd(i, 6) * H * 0.4, 1, 1, '#fff6e0'); F.r(g, 0, H * 0.62, W, H, '#24407a'); for (i = 0; i < 26; i++) F.r(g, (rnd(i, 1) * W + time * 0.006) % W, H * 0.64 + rnd(i, 2) * H * 0.36, 9, 1, '#6a8ac0');
      var X = W * (0.92 - k * 0.7), Y = H * 0.84; F.r(g, X - 38, Y, 76, 7, '#e8c8a0'); F.r(g, X - 31, Y - 5, 62, 7, '#4a8a5a'); for (i = 0; i < 15; i++) F.r(g, X - 14 + i, Y - 26 + Math.abs(i - 7) * 2.4, 2, 24 - Math.abs(i - 7) * 2, '#3e3846'); [[-6, -16], [-1, -22], [4, -12]].forEach(function (q, j) { F.r(g, X + q[0], Y + q[1], 1, 9, Math.sin(time * 0.003 + j) > -0.3 ? '#ffd060' : '#c8842a'); }); F.r(g, X - 24, Y - 7, 10, 3, '#8a6a42'); F.r(g, X + 14, Y - 7, 10, 3, '#8a6a42');
      flier(g, W, H, k, time, 1, 0.36); var th = GW.Creatures.griffin('thane', 'fly', Math.floor(time / 150) % 4), off = ease(k * 4) - ease((k - 0.82) * 6); F.put(g, th, -40 + off * (W * 0.26 + 40), H * 0.56 + Math.sin(time * 0.002) * 4, 1);
    } },
    { ms: 10000, text: 'Above the clouds, somebody on a tower waves a lantern. Smudge waves back, in his sleep.', draw: function (g, W, H, k, time) {
      F.sky(g, W, H, ['#0e1238', '#1e2460', '#4a4a90'], H * 0.74); for (var i = 0; i < 90; i++) F.r(g, rnd(i, 5) * W, rnd(i, 6) * H * 0.7, 1, 1, Math.sin(time * 0.002 + i) > -0.4 ? '#ffffff' : '#8a90c8'); F.r(g, 0, H * 0.74, W, H, '#5a62a8'); F.disc(g, W * 0.2, H * 0.2, 13, '#f8f4e0'); F.disc(g, W * 0.2 + 5, H * 0.2 - 3, 11, '#1a205a');
      var X = W * (1.08 - k * 0.5), Y = H * 0.8; F.r(g, X - 7, Y - 62, 14, 70, '#a8a0c0'); F.r(g, X - 7, Y - 62, 5, 70, '#c8c0dc'); F.r(g, X - 9, Y - 66, 18, 5, '#d8d0e8'); F.r(g, X - 2, Y - 46, 4, 6, '#ffe08a'); F.disc(g, X, Y - 72, 5, '#ffffff'); var lx = X - 9 + Math.sin(time * 0.007) * 5; F.disc(g, lx, Y - 80, 7, 'rgba(255,220,130,.35)'); F.disc(g, lx, Y - 80, 3, '#ffe89a');
      for (i = 0; i < 16; i++) { F.cloud(g, ((i * 47 - time * 0.012) % (W + 80) + W + 80) % (W + 80) - 50, H * 0.8 + (i % 4) * H * 0.055, 1 + (i % 3) * 0.4, i % 3 ? '#8a90c8' : '#a8b0dc'); } flier(g, W, H, k, time, 1, 0.42);
    } },
    { ms: 10000, title: 'Embermarch', text: 'And in the morning there is land. Nobody in Griffinwood has a map of it.', draw: function (g, W, H, k, time) {
      F.sky(g, W, H, ['#7ab0e0', '#fbd0a8', '#fff0c8'], H * 0.6); var D = GW.DragonArt, M = D.mountains(), hy = Math.round(H * 0.6), i; F.disc(g, W * 0.74, hy - 34, 17, '#fff8d8'); g.globalAlpha = 0.85; F.put(g, M, W * 0.5 - 40 - k * 24, hy + 2, 0.62); g.globalAlpha = 1; for (i = 0; i < 4; i++) { var u = (time * 0.00012 + i * 0.27) % 1; g.globalAlpha = 0.7 * (1 - u); F.put(g, D.steam(), W * (0.16 + i * 0.24) + u * 8, hy - 26 - u * 40, 1 + u); g.globalAlpha = 1; }
      F.r(g, 0, hy, W, H, '#dcb04a'); for (i = 0; i < 150; i++) { var z = rnd(i, 2), y = hy + z * z * (H - hy), w = 6 + z * 26; F.r(g, ((rnd(i, 1) * (W + 60) - time * (0.006 + z * 0.05)) % (W + 60) + W + 60) % (W + 60) - 30, y, w, 1 + z * 2, ['#f6da80', '#c8982e', '#fff0b4', '#e6c057'][i % 4]); }
      [[0.2, 0.18, 0], [0.86, 0.3, 1]].forEach(function (q) { F.put(g, D.hill(q[2]), W * (q[0] + 0.1 - k * 0.2), hy + (H - hy) * q[1] + 14, 0.34 + q[1] * 0.5); }); flier(g, W, H, k, time, 1 , 0.34 + k * 0.05);
    } }
  ];
  CS.AGAIN = [ Object.assign({}, CS.FLIGHT[4], { ms: 4600, title: 'Embermarch', text: 'You know the way now. So does Smudge, who sleeps through it.' }) ];
  CS.HOMEWARD = [ Object.assign({}, CS.FLIGHT[1], { ms: 4600, title: 'Home', text: 'In time for supper. She always is.' }) ];
  // v54: the big sneeze. Four small dragons and one boiler, and what happens all the way up the mountain
  function boilerRoom(g, W, H, lit, time) { var i, x, y = H * 0.74; F.r(g, 0, 0, W, H, lit ? '#6a3430' : '#2e2434'); for (i = 0; i < 40; i++) F.r(g, rnd(i, 1) * W, rnd(i, 2) * y, 16, 2, lit ? '#84443a' : '#3a2e42'); F.r(g, 0, y, W, H, lit ? '#8a5040' : '#40323e'); for (i = 0; i < 5; i++) { x = W * (0.04 + i * 0.22); F.r(g, x, 0, 8, y, lit ? '#c87848' : '#6a4a48'); F.r(g, x, 0, 2, y, lit ? '#ffc898' : '#8a6a60'); F.r(g, x - 1, 30 + i * 13, 10, 4, lit ? '#8a4028' : '#4a3438'); }
    x = W * 0.24; F.disc(g, x, y - 34, 42, '#4a4654'); F.disc(g, x, y - 34, 38, lit ? '#a89aa0' : '#6a6674'); F.disc(g, x, y - 26, 20, lit ? '#f08a3a' : '#1a1620'); if (lit) { F.disc(g, x, y - 22, 14, '#ffd060'); F.disc(g, x, y - 18, 8 + Math.sin(time * 0.02) * 1.5, '#fff6c0'); } for (i = 0; i < 12; i++) F.r(g, x + Math.cos(i * 0.5236) * 38 - 1, y - 35 + Math.sin(i * 0.5236) * 38, 3, 3, '#e0dce8'); return [x, y]; }
  var GLY = { A: ['.##.', '#..#', '####', '#..#', '#..#'], H: ['#..#', '#..#', '####', '#..#', '#..#'], '.': ['..', '..', '..', '..', '#.'] };
  function word(g, w, x, y) { w.split('').forEach(function (ch) { GLY[ch].forEach(function (r, j) { r.split('').forEach(function (q, i) { if (q === '#') F.r(g, x + i * 2, y + j * 2, 2, 2, '#8a2030'); }); }); x += GLY[ch][0].length * 2 + 1; }); }
  function yd(g, id, f, x, y, s, flip) { F.put(g, GW.Creatures.dragonling(id, f), x, y, s, flip); }
  CS.FLAME = [
    { ms: 8000, text: 'Smudge takes a deep breath. "Pip," says a very small spark. It goes out. It says sorry.', draw: function (g, W, H, k, time) { var b = boilerRoom(g, W, H, false, time), X = W * 0.6; yd(g, 'cinder', 2, W * 0.9, b[1] + 4, 1.4); yd(g, 'pudding', Math.floor(time / 900) % 2, W * 0.78, b[1] + 30, 1.4); yd(g, 'tumble', 2, W * 0.95, b[1] + 34, 1.4); yd(g, 'smudge', k < 0.45 ? 2 : k < 0.75 ? 4 : 2, X, b[1] + 14, 2); if (k > 0.45 && k < 0.8) { var q = (k - 0.45) / 0.35; F.r(g, X - 46 - q * 16, b[1] - 20 - Math.sin(q * 3.1) * 10, 3, 3, q < 0.8 ? '#ffd060' : '#8a7a8a'); } } },
    { ms: 8500, text: 'So somebody opens the pepper. Just a pinch. It is Old Cumin\u2019s pepper. It gets everywhere.', draw: function (g, W, H, k, time) { var b = boilerRoom(g, W, H, false, time), X = W * 0.6, i, sh = k > 0.55 ? Math.sin(time * 0.05) * 2 : 0; for (i = 0; i < 70; i++) { var u = (rnd(i, 5) + time * 0.00012) % 1; F.r(g, W * 0.3 + rnd(i, 4) * W * 0.66 + Math.sin(time * 0.002 + i) * 5, b[1] - 70 + u * 90 * Math.min(1, k * 2), 1, 1, i % 3 ? '#e8b060' : '#f4dca0'); } yd(g, 'cinder', k > 0.5 ? 4 : 2, W * 0.9, b[1] + 4, 1.4); yd(g, 'pudding', k > 0.4 ? 2 : 0, W * 0.78, b[1] + 30, 1.4); yd(g, 'tumble', k > 0.5 ? 6 : 2, W * 0.95, b[1] + 34, 1.4); yd(g, 'smudge', k < 0.3 ? 2 : 4, X + sh, b[1] + 14 - (k > 0.55 ? (k - 0.55) * 14 : 0), 2 + Math.max(0, k - 0.55) * 0.9);
      if (k > 0.4) { F.r(g, X - 26, b[1] - 82, 62, 20, '#2b2140'); F.r(g, X - 24, b[1] - 80, 58, 16, '#fff6e0'); word(g, k < 0.6 ? 'AH..' : k < 0.8 ? 'AAH..' : 'AAAAH.', X - 19, b[1] - 77); } } },
    { ms: 7000, title: 'CHOO!', text: 'Everybody ducks.', draw: function (g, W, H, k, time) { var on = k > 0.08, b = boilerRoom(g, W, H, on, time), X = W * 0.6, i, L = Math.min(1, (k - 0.08) * 5); if (on && k < 0.8) { var len = (X - 40 - b[0]) * L; for (i = 0; i < 60; i++) { var u = i / 60; if (u > L) break; var hh = 5 + u * 17 + Math.sin(time * 0.03 + i) * 3; F.r(g, X - 40 - (X - 40 - b[0]) * u, b[1] - 24 - hh / 2, 5, hh, u < 0.3 ? '#fff6c0' : u < 0.65 ? '#ffc040' : '#f0803a'); F.r(g, X - 40 - (X - 40 - b[0]) * u, b[1] - 24 - hh / 5, 5, hh / 2.4, '#fff6c0'); } void len; } yd(g, 'cinder', 0, W * 0.9, b[1] + 6, 1.4); yd(g, 'pudding', 0, W * 0.78, b[1] + 32, 1.4); yd(g, 'tumble', 1, W * 0.95, b[1] + 36, 1.4); yd(g, 'smudge', on ? (k < 0.8 ? 6 : 2) : 4, X + (on && k < 0.8 ? 5 : 0), b[1] + 14, 2.2); } },
    { ms: 11000, title: 'Lanternfall', text: 'The kettles boil. The steam goes up. And one after another, all the way down the mountain, the lights come on.', draw: function (g, W, H, k, time) { var i, j; F.sky(g, W, H, ['#141440', '#3a2a66', '#a8506a'], H * 0.6); F.r(g, 0, H * 0.6, W, H, '#7a3a4e'); for (i = 0; i < 70; i++) F.r(g, rnd(i, 5) * W, rnd(i, 6) * H * 0.45, 1, 1, '#fff6e0'); var n = 0; for (j = 0; j < 5; j++) { var y = H * (0.34 + j * 0.13), x0 = W * (0.24 - j * 0.07), x1 = W * (0.76 + j * 0.07); F.r(g, x0, y, x1 - x0, H, ['#5a2a38', '#6a323a', '#7a3a3e', '#8a4442', '#9a5048'][j]); F.r(g, x0, y, x1 - x0, 2, '#c87860'); var m = 5 + j * 2; for (i = 0; i < m; i++, n++) { var x = x0 + (x1 - x0) * (i + 0.5) / m, on = k * 46 > n + 3, c = ['#e85a5a', '#f4a83a', '#f4d85a', '#6cb86a', '#6a90e8', '#b07ad8'][n % 6]; if (i % 3 === 1) { F.r(g, x - 13, y - 13, 26, 14, '#3a2434'); F.r(g, x - 16, y - 19, 32, 7, ['#2f4a5a', '#4a3458', '#2f4a3a'][(i + j) % 3]); if (on) F.r(g, x - 3, y - 8, 6, 5, '#ffe08a'); } if (on) { g.globalAlpha = 0.28; F.disc(g, x, y - 26, 13, c); g.globalAlpha = 1; } F.disc(g, x, y - 26 + Math.sin(time * 0.002 + n), 4, on ? c : '#4a3448'); if (on) F.disc(g, x, y - 26 + Math.sin(time * 0.002 + n), 2, '#fffbe0'); } }
      for (i = 0; i < 9; i++) { var u = (time * 0.0001 + i / 9) % 1; g.globalAlpha = 0.5 * (1 - u) * Math.min(1, k * 4); F.put(g, GW.DragonArt.steam(), W * (0.3 + (i * 37 % 40) / 100) + Math.sin(u * 5 + i) * 6, H * 0.34 - u * 70, 1 + u * 1.6); g.globalAlpha = 1; } } }
  ];
})();
