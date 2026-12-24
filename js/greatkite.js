/* Griffinwood Village - js/greatkite.js  (v50)  The great kite: your own kite, big enough to carry you
 * Bristle's note at the foot of the cloud stairs asks for three things (flags gk-ask, gk-sail, gk-rope, gk-frame; js/windsteps.js hands
 * them out), then the kite is built (flag 'gk', egg great-kite) and flies you up to the High Windsteps (js/highsteps.js; flag 'flown').
 *   GW.GreatKite.art()  your kite (js/kite.js) at twice the size, smoothed    GW.GreatKite.fly(up)  the flight card, and the change of map
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('GreatKite:', e && e.message); return null; } }
  var GK = GW.GreatKite = { busy: false }, ARTS = {};
  // double the size, rounding the corners (the old EPX rule), so it is a bigger kite and not a blockier one
  function twice(c) {
    var w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h), o = document.createElement('canvas'); o.width = w * 2; o.height = h * 2; var g = o.getContext('2d'), d = g.createImageData(w * 2, h * 2), A = new Uint32Array(s.data.buffer), B = new Uint32Array(d.data.buffer);
    function at(x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 0 : A[y * w + x]; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), l = at(x - 1, y), n = at(x, y + 1), q = (y * 2 * w + x) * 2; B[q] = l === a && l !== n && a !== b ? a : p; B[q + 1] = a === b && a !== l && b !== n ? b : p; B[q + w * 2] = n === l && n !== b && l !== a ? l : p; B[q + w * 2 + 1] = b === n && b !== a && n !== l ? b : p; }
    g.putImageData(d, 0, 0); return o;
  }
  GK.twice = twice;
  GK.spec = function () { return (GW.Kite && GW.Kite.get()) || { shape: 'diamond', a: 0, b: 2, tail: 'bows' }; };
  GK.key = function (f) { return GW.Kite.key(GK.spec(), f || 0, false); };
  GK.art = function (f) { var k = GK.key(f); if (ARTS[k]) return ARTS[k]; var A = GW.Kite.art(GK.spec(), f || 0, false); return (ARTS[k] = { c: twice(A.c), ax: A.ax * 2, ay: A.ay * 2 }); };

  GK.fly = function (up, then) {
    var to = up ? 'HighSteps' : 'Windsteps', M = GW[to]; if (GK.busy || !M || !M.enter || typeof document === 'undefined' || !document.body) return false; GK.busy = true;
    safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('door'); });
    var ms = 4200, calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches), d = document.createElement('div'); d.id = 'gw-flight';
    d.style.cssText = 'position:fixed;inset:0;z-index:9100;opacity:0;transition:opacity .4s;overflow:hidden;font-family:Georgia,serif;text-align:center;background:#8ac4e8';
    var sky = document.createElement('div'); sky.style.cssText = 'position:absolute;left:0;right:0;height:300%;top:' + (up ? '-200%' : '0') + ';background:linear-gradient(#2a4a9a 0%,#5a8ad0 24%,#f8f4f0 40%,#ffffff 52%,#dce8f4 62%,#8ac4e8 72%,#5aa0c8 100%);transition:' + (calm ? 'none' : 'top ' + ms / 1000 + 's cubic-bezier(.4,0,.5,1)'); d.appendChild(sky);
    safe(function () {
      var A = GK.art(0), c = document.createElement('canvas'), W = A.c.width, H = A.c.height; c.width = W; c.height = H + 34; var g = c.getContext('2d'); g.drawImage(A.c, 0, 0);
      // you, holding on, on a little wooden seat
      function R(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); } var x = W / 2 - 3; R(x - 14, 70, 1, H - 66, '#f4ead0'); R(x + 20, 70, 1, H - 66, '#f4ead0'); R(x - 16, H + 4, 39, 4, '#2b2140'); R(x - 15, H + 5, 37, 2, '#b88a5a'); R(x - 4, H - 20, 15, 15, '#2b2140'); R(x - 3, H - 19, 13, 13, '#f6d0a8'); R(x - 3, H - 20, 13, 5, '#8a5a30'); R(x, H - 13, 2, 3, '#2b2140'); R(x + 6, H - 13, 2, 3, '#2b2140'); R(x + 2, H - 9, 4, 1, '#a83a44'); R(x - 5, H - 6, 17, 13, '#2b2140'); R(x - 4, H - 5, 15, 11, '#d8503a'); R(x - 3, H + 6, 5, 12, '#2b2140'); R(x + 5, H + 6, 5, 12, '#2b2140'); R(x - 2, H + 6, 3, 9, '#4a5a9a'); R(x + 6, H + 6, 3, 9, '#4a5a9a');
      c.style.cssText = 'position:absolute;left:50%;top:' + (calm ? '34%' : up ? '100%' : '-60%') + ';width:' + W * 1.5 + 'px;height:' + (H + 34) * 1.5 + 'px;margin-left:' + -W * 0.75 + 'px;image-rendering:pixelated;transition:top ' + ms / 1000 + 's cubic-bezier(.3,.6,.5,1)'; d.appendChild(c); if (!calm) setTimeout(function () { sky.style.top = up ? '0' : '-200%'; c.style.top = '34%'; }, 40);
    });
    var t = document.createElement('div'); t.style.cssText = 'position:absolute;left:0;right:0;top:11%;padding:0 24px;color:#ffffff;text-shadow:0 2px 6px rgba(20,30,80,.9)'; var a = document.createElement('div'); a.textContent = up ? 'Up' : 'Down again'; a.style.cssText = 'font-size:28px'; var q = document.createElement('div'); q.textContent = up ? 'Do not look at your feet. Your feet are fine. They are just further away.' : 'The kite knows the way. It has been thinking about tea.'; q.style.cssText = 'font-size:17px;font-style:italic;margin-top:8px'; t.appendChild(a); t.appendChild(q); d.appendChild(t);
    document.body.appendChild(d); setTimeout(function () { d.style.opacity = '1'; }, 20);
    setTimeout(function () { safe(function () { if (GW.LazyIsles && GW.LazyIsles.ensure) GW.LazyIsles.ensure('road'); }); safe(function () { var c = GW.Sail && GW.Sail.current(); if (c) GW[c].leave({ fade: false }); }); safe(function () { M.enter({ from: 'sky', fade: false }); }); if (up && GW.East) GW.East.set('flown'); }, 900);
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); GK.busy = false; if (then) safe(then); }, 450); }, ms);
    return true;
  };
})();
