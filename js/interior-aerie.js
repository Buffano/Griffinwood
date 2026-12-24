/* Griffinwood Village - js/interior-aerie.js (v51)  Three rooms at the Aerie (js/aerie.js), and the end of "Why Only One?"
 *   'aerie-hall'     The Hall of the Rota: the board (egg the-rota), a cushion with a tile under it, the picture of a spring morning (clue
 *                    spring-morning), and the small chair (clue kept-chair; with all twelve clues and the rota mended: the ending, egg
 *                    small-chair, flag 'end').
 *   'aerie-kitchen'  Crumpet's pie, the size of a cartwheel, with a tile in it (egg pie-tile).
 *   'aerie-nursery'  Soft nests, a mobile of clouds, and Small Thane's suitcase (egg packed-already).
 * Griffins indoors are GW.AerieArt.griffin / small: the very same drawings as on the map. Who is in: GW.AerieHome.where(id, t).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib || !GW.AerieArt || !GW.Aerie) return;
  var L = GW.Interior._lib, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo, AA = GW.AerieArt, AE = GW.Aerie, AH = GW.AerieHome;
  function ell(g, cx, cy, rx, ry, col) { var n = Math.ceil(ry); g.fillStyle = col; for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = Math.round(rx * Math.sqrt(k)); g.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1); } }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function foot(g, x0, y0, x1, y1, z) { var n = 'rgba(0,0,0,0)'; box(g, x0, y0, x1, y1, 0, z, n, n, n); }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }
  function ambOn(sc) {
    sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('cottage'); } catch (e) { /* optional */ }
    var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
  }
  function doorStatic(add, id, key, line, DU) { var d = W('L', DU / 16 + 0.75, 0, 0); add({ id: id, x: d[0] - 14, y: d[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) { sc.say(line, d[0] + 10, d[1] - 58, 'parch'); L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === key) GW.Interior.close(); } catch (e) { /* stays */ } }, 650); } }); }
  function has(k) { return !!(GW.East && GW.East.has(k)); }
  function flag(k) { if (GW.East) GW.East.set(k); }
  function clue(id) { try { if (GW.EastMystery) GW.EastMystery.clue(id); } catch (e) { /* optional */ } }
  function room(o) { GW.Interior.addRoom(Object.assign({ building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; }, overlays: overlays, closed: function () { return false; } }, o)); }
  function tex(sc, key, draw) { if (!sc.textures.exists(key)) sc.textures.addCanvas(key, draw()); return key; }
  // a griffin sitting in a room. The tap area is a static, added in paint(); it only answers while they are really here.
  function sit(sc, id, x, y, depth, flip) { var sm = id === 'small', A = [0, 1, 2].map(function (f) { return sm ? AA.small('perch', f) : AA.griffin(id, 'perch', f); }), keys = A.map(function (a, f) { return tex(sc, 'gwi-grif-' + id + f, function () { return a.c; }); }), im = sc.A(sc.add.image(x, y, keys[0]).setOrigin(A[0].ax / A[0].c.width, A[0].ay / A[0].c.height).setDepth(depth).setFlipX(!!flip)), o = { id: id, im: im, keys: keys, ruffle: 0, x: x, y: y }; (sc.grif = sc.grif || []).push(o); return o; }
  function grifTick(sc, dt, t, time) { (sc.grif || []).forEach(function (o) { o.here = AH.where(o.id, t) === o.room; if (o.ruffle > 0) o.ruffle -= dt; o.im.setVisible(o.here).setTexture(o.keys[o.ruffle > 0 ? 2 : Math.floor(time / 2300 + o.id.length) % 4 === 2 ? 1 : 0]); }); }
  function grifTap(add, id, x, y, w, h, empty) { add({ x: x - w / 2, y: y - h, w: w, h: h, fn: function (sc) { var o = (sc.grif || []).filter(function (q) { return q.id === id; })[0]; if (o && o.here) { o.ruffle = 900; sc.say(id === 'thane' ? AE.thane() : AE.say(id), x, y - h - 4, 'parch'); return; } sc.say(empty, x, y - 20, 'parch'); } }); }
  function cush(g, x, y, c, d) { ell(g, x, y + 3, 34, 11, d); ell(g, x, y, 34, 11, c); ell(g, x, y - 2, 27, 8, 'rgba(255,255,255,0.18)'); R(g, x - 2, y - 2, 4, 2, '#f8d878'); }
  function walls(H, band) {                                    // warm stone, a gold rail, and tall painted panels
    return function (Fn, D, len, lit, r2) { var i, row; Fn(0, 0, len, H, D('#f0e0c8')); for (row = 0; row * 22 < H; row++) { Fn(0, row * 22, len, 1, D('#d8c4a8')); for (i = (row % 2) * 24 + 8; i < len; i += 48) Fn(i, row * 22, 1, 22, D('#d8c4a8')); } for (i = 0; i < len * 2; i++) Fn(r2() * len | 0, r2() * H | 0, 3, 1, D(i % 2 ? '#e4d2b8' : '#faf0dc')); Fn(0, 0, len, 7, D(band)); Fn(0, 7, len, 2, D('#e8b440')); Fn(0, 126, len, 3, D('#c88c28')); Fn(0, 129, len, 4, D(band)); Fn(0, 133, len, 2, D('#f8d878')); for (i = 6; i < len; i += 16) Fn(i, 130, 4, 2, D('#f8d878')); };
  }
  var FLOOR = ['#e8d4b4', '#dcc4a0', '#c8ac84', '#a88a64', '#f4e6cc'];

  // =================================================================== The Hall of the Rota
  (function () {
    var GEOM = { nx: 13, ny: 9, wh: 165 }, DU = 100, ART = null, ORDER = ['maud', 'thane', 'aurelia', 'crumpet', 'brisk'];
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 5101, door: { u0: DU }, noWindow: true, planks: FLOOR, wallPaint: walls(170, '#8a3a4a'), rug: function (x, y) { var d = Math.hypot((x - 6.4) / 3.4, (y - 4.9) / 2.7); return d < 1 ? (d > 0.93 ? '#e8b440' : d > 0.86 ? '#6a2a3a' : d > 0.6 ? '#a8485a' : '#b85868') : null; } }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      // the rota: a great board, with six hooks
      var rb = W('R', 3.3, 0.02, 92); art.rota = rb; poly(g, [W('R', 1.4, 0.02, 122), W('R', 5.2, 0.02, 122), W('R', 5.2, 0.02, 56), W('R', 1.4, 0.02, 56)], '#7a4a20'); poly(g, [W('R', 1.55, 0.02, 119), W('R', 5.05, 0.02, 119), W('R', 5.05, 0.02, 59), W('R', 1.55, 0.02, 59)], '#4a6a5a'); for (i = 0; i < 5; i++) { var h = W('R', 1.9 + i * 0.68, 0.02, 100); R(g, h[0] - 1, h[1], 2, 3, '#f8d878'); R(g, h[0] - 4, h[1] + 26, 8, 1, '#8aa898'); R(g, h[0] - 4, h[1] + 29, 6, 1, '#8aa898'); }
      add({ id: 'rota', x: rb[0] - 34, y: rb[1] - 32, w: 68, h: 72, first: true, fn: function (sc) {
        var n = AE.tiles(), y = rb[1] - 36; if (has('rota')) { sc.say(has('end') ? 'MAUD. THANE. AURELIA. CRUMPET. BRISK. And, right at the end, on a bit of string, in crayon: SMALL THANE (CASTLE).' : 'MAUD. THANE. AURELIA. CRUMPET. BRISK. Everybody gets a turn. Somewhere behind you, somebody large sighs.', rb[0], y, 'parch'); return; }
        if (n === 4) { flag('rota'); L.sfx('door'); sc.say('You hang them up, one by one. MAUD, clink. AURELIA, clink. CRUMPET, clink. BRISK, clink. Everybody gets a turn. Thane gets Tuesdays. From the terrace comes a very long, very noble silence.', rb[0], y, 'parch'); sc.findEgg('the-rota'); return; }
        sc.say(n ? 'You try the tiles you have. They fit. ' + (4 - n) + (4 - n === 1 ? ' hook is' : ' hooks are') + ' still empty.' : ['THE ROTA. WHOSE TURN IT IS TO WATCH OVER GRIFFINWOOD. There are five hooks, and one gold tile. The tile says THANE. The other four hooks are very empty, and slightly polished, as if somebody had been careful.', 'Under the board, in tiny claw-writing: "it was the wind."'][(sc.roN = (sc.roN == null ? -1 : sc.roN) + 1) % 2], rb[0], y, 'parch');
      } });
      // the picture of a spring morning
      var pc = W('R', 9.0, 0.02, 90); poly(g, [W('R', 6.8, 0.02, 122), W('R', 11.2, 0.02, 122), W('R', 11.2, 0.02, 58), W('R', 6.8, 0.02, 58)], '#c88c28'); poly(g, [W('R', 6.95, 0.02, 119), W('R', 11.05, 0.02, 119), W('R', 11.05, 0.02, 61), W('R', 6.95, 0.02, 61)], '#f8d8b0'); poly(g, [W('R', 6.95, 0.02, 84), W('R', 8.4, 0.02, 98), W('R', 9.6, 0.02, 86), W('R', 11.05, 0.02, 100), W('R', 11.05, 0.02, 61), W('R', 6.95, 0.02, 61)], '#8cc47c'); poly(g, [W('R', 6.95, 0.02, 72), W('R', 9.0, 0.02, 80), W('R', 11.05, 0.02, 74), W('R', 11.05, 0.02, 61), W('R', 6.95, 0.02, 61)], '#5a9a5a'); var su = W('R', 9.0, 0.02, 108); ell(g, su[0], su[1], 7, 7, '#fff0b0'); var ho = W('R', 9.0, 0.02, 67); ell(g, ho[0], ho[1], 8, 5, '#3a2a24'); ell(g, ho[0], ho[1] + 1, 5, 3, '#ffc868');
      for (i = 0; i < 7; i++) { var pe = W('R', 7.7 + i * 0.42, 0.02, 69 + (i % 2) * 3); R(g, pe[0], pe[1] - 5, 2, 2, '#f6d0a8'); R(g, pe[0], pe[1] - 3, 2, 4, ['#d8503a', '#4a78d0', '#e8b440', '#8a5ab8'][i % 4]); } [[7.3, 92], [8.3, 101], [10.0, 94], [10.8, 101], [9.4, 91]].forEach(function (q) { var a = W('R', q[0], 0.02, q[1]); R(g, a[0] - 2, a[1] - 5, 3, 5, '#d8a050'); R(g, a[0] - 4, a[1] - 7, 3, 3, '#f4ecd8'); R(g, a[0] + 1, a[1] - 4, 2, 3, '#4a62a0'); });
      add({ x: pc[0] - 36, y: pc[1] - 32, w: 72, h: 74, fn: function (sc) { clue('spring-morning'); sc.say(['A painting, very old. A spring morning. People are climbing up out of a hole in a green hill, blinking, with their children and their goats. And on every hill all round them, very still, trying not to be frightening, sit griffins. Watching over them.', 'One small girl in the picture is waving at the griffins. One small griffin is waving back.'][(sc.piN = (sc.piN == null ? -1 : sc.piN) + 1) % 2], pc[0], pc[1] - 36, 'parch'); } });
      // the long fire in the middle, cushions, and one small chair
      foot(g, 5.6, 4.2, 7.4, 5.8, 8); var fp = P(6.5, 5.0, 0); ell(g, fp[0], fp[1] + 2, 30, 13, '#c4b0a4'); ell(g, fp[0], fp[1], 30, 13, '#fff6e6'); ell(g, fp[0], fp[1], 24, 9, '#4a2a24'); ell(g, fp[0], fp[1] + 1, 18, 6, '#c85a2a'); art.flames.push([fp[0] - 8, fp[1] + 1, 5000]); art.flames.push([fp[0], fp[1] + 3, 5000]); art.flames.push([fp[0] + 8, fp[1] + 1, 5000]); halo(gg, fp[0], fp[1] - 6, 110, '#ffb060', 0.5);
      var c1 = P(2.6, 2.6, 0), c2 = P(10.6, 3.0, 0), c3 = P(10.4, 7.0, 0); cush(g, c1[0], c1[1], '#a8487a', '#6a2a4a'); cush(g, c2[0], c2[1], '#e0b040', '#a07420'); cush(g, c3[0], c3[1], '#5a9a5a', '#3a6a3a'); foot(g, 1.6, 1.8, 3.6, 3.4, 6); foot(g, 9.6, 2.2, 11.6, 3.8, 6); foot(g, 9.4, 6.2, 11.4, 7.8, 6);
      grifTap(add, 'maud', c1[0], c1[1] + 4, 66, 66, 'Maud\'s cushion. She is out on the terrace. There is a pencil on it, very sharp.'); grifTap(add, 'aurelia', c2[0], c2[1] + 4, 66, 66, 'Aurelia\'s cushion, with a shawl folded on it.'); grifTap(add, 'brisk', c3[0], c3[1] + 4, 66, 66, 'Brisk\'s cushion. A single bean has been left on it, on guard.');
      var c0 = P(3.4, 7.2, 0); cush(g, c0[0], c0[1], '#5a7ab8', '#34507a'); foot(g, 2.4, 6.4, 4.4, 8.0, 6); art.c0 = c0; add({ id: 'cushion', x: c0[0] - 34, y: c0[1] - 14, w: 68, h: 30, fn: function (sc) { if (!has('t-maud')) { flag('t-maud'); L.sfx('pop'); sc.say('Thane\'s own indoor cushion. It clinks. Underneath, wrapped in a napkin, is a small gold tile: MAUD. The napkin says "NOTHING IN HERE."', c0[0], c0[1] - 20, 'parch'); return; } sc.say(['Thane\'s cushion. It has the deepest dent, and faces the window that faces west.', 'You plump it up. It sighs, nobly.'][(sc.cuN = (sc.cuN == null ? -1 : sc.cuN) + 1) % 2], c0[0], c0[1] - 20, 'parch'); } });
      var ch = P(6.1, 7.6, 0); art.chair = ch; box(g, 5.7, 7.2, 6.5, 8.0, 0, 9, '#d8605a', '#8a5a30', '#6a4220'); box(g, 5.7, 7.2, 5.82, 8.0, 9, 28, '#c88c4a', '#a06a34', '#8a5a30'); box(g, 5.7, 7.12, 6.5, 7.22, 9, 28, '#d8a060', '#b07a40', '#8a5a30'); R(g, ch[0] - 2, ch[1] - 24, 4, 3, '#f8d878'); halo(gg, ch[0], ch[1] - 12, 34, '#ffe8b0', 0.45);
      add({ id: 'chair', x: ch[0] - 16, y: ch[1] - 34, w: 34, h: 42, fn: function (sc) { chair(sc, ch); } });
      var wl = W('L', 3.2, 0.02, 84); poly(g, [W('L', 2.2, 0.02, 118), W('L', 4.2, 0.02, 118), W('L', 4.2, 0.02, 50), W('L', 2.2, 0.02, 50)], '#c88c28'); poly(g, [W('L', 2.35, 0.02, 114), W('L', 4.05, 0.02, 114), W('L', 4.05, 0.02, 54), W('L', 2.35, 0.02, 54)], '#f0a080'); poly(g, [W('L', 2.35, 0.02, 80), W('L', 4.05, 0.02, 80), W('L', 4.05, 0.02, 54), W('L', 2.35, 0.02, 54)], '#c08ab0'); var sp = W('L', 3.2, 0.02, 82); R(g, sp[0] - 2, sp[1] - 2, 5, 2, '#fff0b0'); R(g, sp[0], sp[1] - 4, 1, 2, '#fff0b0');
      add({ x: wl[0] - 18, y: wl[1] - 40, w: 38, h: 76, texts: ['The west window. Tiny and gold on the edge of the world: Griffinwood. The sill is worn into a dip, exactly as wide as five griffins leaning on their elbows.', 'There is a small stool under the window, for you. It has been painted to match.'] });
      doorStatic(add, 'hall-door', 'aerie-hall', 'Out onto the bright terrace.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    function chair(sc, ch) {
      var x = ch[0], y = ch[1] - 38; clue('kept-chair'); var n = GW.EastMystery ? GW.EastMystery.count() : 12;
      if (has('end')) { sc.say(['Your chair. Somebody has painted your name on it, and got it very nearly right.', 'You sit down. Five griffins shuffle up to make room, although there is plenty.'][(sc.chN = (sc.chN == null ? -1 : sc.chN) + 1) % 2], x, y, 'parch'); return; }
      if (!has('rota')) { sc.say('One small chair, exactly your size, in a hall full of things that are not. It has been dusted every day for a very long time. You nearly sit down. But the big board on the wall looks so empty. That first, perhaps.', x, y, 'parch'); return; }
      if (n < 12) { sc.say('You put your hand on the small chair. Aurelia looks up. "Nearly, dear," she says. "There is a piece you haven\'t found yet. ' + (12 - n === 1 ? 'Just the one.' : (12 - n) + ' of them.') + ' It will keep. So will the chair." (Your journal knows: Why Only One?)', x, y, 'parch'); return; }
      ending(sc);
    }
    // ------------------------------------------------------------------ the ending: a fire, a small chair and a story
    var STORY = [
      'You sit down in the small chair. It fits. One by one, the griffins come in from the terrace and settle round the fire. Nobody says anything for a while. The fire does the talking.',
      '"One spring," says Aurelia, "some people climbed up out of a hill. They had been underground such a long time. They had babies, and goats, and no idea about weather. So we came down to look after them."',
      '"We sat on the hills at night. We sent the rain gently, and only while they slept. We never told them. They were shy, and we are rather large. And every morning, they put up another roof."',
      '"Then one day I got to the end of my list, and everybody was safe. And do you know, we were so tired. So we swept the nests, and tied a knot in a kite string, to say we were not finished. And we went home for a little rest."',
      '"We kept a rota, so there would always be one of us watching. And we cut small stairs, all the way up. In case anybody ever wanted to come and say hello." She looks at the chair. "It was quite a long little rest."',
      'Old Thane is looking hard at the ceiling. "I could have told them we were here," he says. "But then they would ALL have wanted a turn." He clears his throat. "They wave, you see."',
      'And you tell them everything. The bakery. The bell. The King\'s other crown. The kites. The snowmen on the green. The whole hall leans in. Somebody very large blows his nose. Outside, the light goes slowly gold.'
    ];
    function ending(sc) {
      if (typeof document === 'undefined' || !document.body) { finish(sc); return; }
      var i = 0, old = document.getElementById('gw-aerie-end'); if (old) return; var d = document.createElement('div'); d.id = 'gw-aerie-end'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'The story by the fire');
      d.style.cssText = 'position:fixed;inset:0;z-index:9300;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 70%,rgba(120,50,20,.86),rgba(24,10,24,.95));font-family:Georgia,serif;opacity:0;transition:opacity .8s';
      var b = document.createElement('div'); b.style.cssText = 'width:min(360px,90vw);max-height:92vh;overflow-y:auto;text-align:center;color:#fbeedd'; d.appendChild(b); var c = document.createElement('canvas'); c.width = 170; c.height = 76; c.style.cssText = 'display:block;width:100%;max-width:340px;margin:0 auto 10px;image-rendering:pixelated'; b.appendChild(c);
      var pics = {}; try { ['aurelia', 'thane'].forEach(function (id) { pics[id] = AA.griffin(id, 'perch', 0).c; }); pics.maud = AA.griffin('maud', 'perch', 0).c; pics.small = AA.small('perch', 0).c; pics.f = [0, 1, 2].map(function (f) { return AA.fire(f).c; }); } catch (e) { /* words alone will do */ }
      var fr = 0; function draw() { var g = c.getContext('2d'); g.clearRect(0, 0, 170, 76); if (pics.f) { g.save(); g.translate(72, 0); g.scale(-1, 1); g.drawImage(pics.aurelia, 0, 2); g.restore(); g.drawImage(pics.thane, 98, 2); g.drawImage(pics.f[fr % 3], 52, 26); g.fillStyle = '#2b2140'; g.fillRect(77, 55, 17, 20); g.fillStyle = '#c84a3a'; g.fillRect(78, 56, 15, 19); g.fillStyle = '#8a5a30'; g.fillRect(80, 46, 11, 11); g.fillRect(79, 48, 13, 6); } fr++; } draw(); var iv = setInterval(draw, 160);
      var t = document.createElement('p'); t.setAttribute('aria-live', 'polite'); t.style.cssText = 'font-size:17px;line-height:1.5;min-height:180px;margin:0 6px 12px;text-align:left'; b.appendChild(t); var k = document.createElement('button'); k.type = 'button'; k.id = 'gw-aerie-next'; k.style.cssText = 'min-height:48px;width:100%;border-radius:10px;border:2px solid #e8b440;background:rgba(232,180,64,.16);color:#fbeedd;font:17px Georgia,serif;cursor:pointer'; b.appendChild(k);
      function show() { t.textContent = STORY[i]; k.textContent = i < STORY.length - 1 ? 'Go on' : 'And then?'; }
      k.addEventListener('click', function (e) {
        e.stopPropagation(); i++; if (i < STORY.length) { show(); L.sfx('pop'); return; }
        if (i === STORY.length) { finish(sc); t.style.textAlign = 'center'; t.innerHTML = '<span style="display:block;color:#f8d878;letter-spacing:2px;font-size:14px;margin-bottom:10px">WHY ONLY ONE?</span>Because it was his turn, and he liked it too much to say so. But there were always more of them, and they were always watching, and now you know where they live.<br><br><i>In the old stone book, next to a small drawing of a boat, somebody puts a tick.</i>'; k.textContent = 'Fly home, at sunset'; k.id = 'gw-aerie-home'; return; }
        clearInterval(iv); d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 800); try { var v = window.__gwScene; if (v) v.timeOfDay = 0.705; } catch (e2) { /* any time will do */ } AH.flyNext(); AE.ride(false, 'home');
      });
      ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.stopPropagation(); }); }); show(); document.body.appendChild(d); setTimeout(function () { d.style.opacity = '1'; try { k.focus(); } catch (e) { /* fine */ } }, 30);
    }
    function finish(sc) { flag('end'); try { sc.findEgg('small-chair'); } catch (e) { /* optional */ } try { if (GW.Journal && GW.Journal.refresh) GW.Journal.refresh(); } catch (e) { /* optional */ } }
    function tile(id) { return function () { var o = mk(15, 18), g = o.g; R(g, 7, 0, 1, 4, '#8a5a20'); R(g, 0, 4, 15, 13, '#2b2140'); R(g, 1, 5, 13, 11, '#f8d878'); R(g, 1, 5, 13, 1, '#fff6d0'); R(g, 1, 15, 13, 1, '#c88c28'); R(g, 4, 8, 7, 5, { thane: '#4a62a0', maud: '#7a3a72', aurelia: '#fffaf0', crumpet: '#a03a2a', brisk: '#3a7a4a' }[id]); R(g, 6, 7, 3, 7, { thane: '#4a62a0', maud: '#7a3a72', aurelia: '#fffaf0', crumpet: '#a03a2a', brisk: '#3a7a4a' }[id]); return o.c; }; }
    room({ key: 'aerie-hall', geom: GEOM, title: 'The Hall of the Rota', sub: 'The Aerie', subClosed: 'Whose turn is it?', paint: paint, windowLine: function () { return 'West. Always west.'; },
      build: function (sc, art) {
        ambOn(sc); sc.grif = []; var a = P(2.6, 2.6, 0), b = P(10.6, 3.0, 0), c = P(10.4, 7.0, 0); [sit(sc, 'maud', a[0], a[1] + 2, 60, true), sit(sc, 'aurelia', b[0], b[1] + 2, 62), sit(sc, 'brisk', c[0], c[1] + 2, 90)].forEach(function (o) { o.room = 'aerie-hall'; });
        sc.tl = ORDER.map(function (id, i) { var h = W('R', 1.9 + i * 0.68, 0.02, 100); return { id: id, im: sc.A(sc.add.image(h[0], h[1] + 1, tex(sc, 'gwi-aerie-tile-' + id, tile(id))).setOrigin(0.5, 0).setDepth(5)) }; });
      },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); grifTick(sc, dt, t, time); (sc.tl || []).forEach(function (q, i) { q.im.setVisible(q.id === 'thane' || has('rota')).setAngle(Math.sin(time * 0.0012 + i) * 2); }); } });
  })();

  // =================================================================== Crumpet's Kitchen
  (function () {
    var GEOM = { nx: 10, ny: 8, wh: 150 }, DU = 84, ART = null, bites = 0;
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 5102, door: { u0: DU }, noWindow: true, planks: ['#d8a078', '#c88c64', '#a86c4a', '#8a5236', '#e8b890'], wallPaint: walls(150, '#b85a40') }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      box(g, 0.4, 0.4, 3.2, 1.8, 0, 54, '#f0e0c8', '#c4b0a4', '#a89488'); var ov = P(1.8, 1.8, 20); ell(g, ov[0], ov[1], 17, 16, '#8a7468'); ell(g, ov[0], ov[1] + 1, 14, 13, '#2a1a18'); ell(g, ov[0], ov[1] + 6, 11, 6, '#c85a2a'); art.flames.push([ov[0] - 4, ov[1] + 9, 5000]); art.flames.push([ov[0] + 4, ov[1] + 9, 5000]); halo(gg, ov[0], ov[1], 70, '#ff9a40', 0.5);
      add({ x: ov[0] - 20, y: ov[1] - 24, w: 40, h: 46, texts: ['An oven you could park a cart in. Something in it is going to be a bun. It is going to be an enormous bun.', 'A row of oven gloves, one for each claw.'] });
      // the pie
      box(g, 4.2, 3.0, 7.6, 5.2, 0, 20, '#d8a868', '#9a6c3a', '#7a5228'); var pp = P(5.9, 4.1, 20); art.pie = pp; ell(g, pp[0], pp[1] + 5, 40, 19, '#a86a34'); ell(g, pp[0], pp[1], 40, 19, '#e0a050'); ell(g, pp[0], pp[1], 35, 16, '#f0bc6c'); for (i = -3; i <= 3; i++) { R(g, pp[0] - 28 + Math.abs(i) * 5, pp[1] + i * 4, 56 - Math.abs(i) * 10, 2, '#d08c3c'); R(g, pp[0] + i * 9, pp[1] - 13 + Math.abs(i) * 2, 2, 26 - Math.abs(i) * 4, '#d08c3c'); } for (i = 0; i < 26; i++) { var an = i * 0.242; ell(g, pp[0] + Math.cos(an) * 37, pp[1] + Math.sin(an) * 17, 3, 2, i % 2 ? '#f8cc80' : '#c87c30'); }
      add({ id: 'pie', x: pp[0] - 40, y: pp[1] - 22, w: 80, h: 44, first: true, fn: function (sc) { var x = pp[0], y = pp[1] - 26; if (has('t-crumpet')) { sc.say(['There is still a great deal of pie. There may always be.', 'Apple, cinnamon, and one very clean circle where a tile used to be.'][(sc.ppN = (sc.ppN == null ? -1 : sc.ppN) + 1) % 2], x, y, 'parch'); return; } bites++; L.sfx('pop'); if (bites < 3) { sc.say(['A pie the size of a cartwheel. A spoon has been put out, your size. You have some. It is apple, and it is wonderful.', 'You have some more, to be polite. You are nearly at the middle. Something goes "tk" on the spoon.'][bites - 1], x, y, 'parch'); return; } flag('t-crumpet'); sc.say('Clonk. In the very middle of the pie, baked in, is a small gold tile: CRUMPET. There is a claw mark in the pastry, about the size of somebody noble. You wipe it on your sleeve. The tile. And then, after a moment, the spoon.', x, y, 'parch'); sc.findEgg('pie-tile'); } });
      // the drawing of a bakery
      var dr = W('R', 6.6, 0.02, 88); poly(g, [W('R', 5.3, 0.02, 116), W('R', 7.9, 0.02, 116), W('R', 7.9, 0.02, 62), W('R', 5.3, 0.02, 62)], '#f8f0dc'); var q = W('R', 6.6, 0.02, 80); R(g, q[0] - 13, q[1] - 6, 27, 18, '#e8c890'); for (i = 0; i < 11; i++) R(g, q[0] - 16 + i, q[1] - 7 - i, 33 - i * 2, 1, '#d8503a'); R(g, q[0] - 3, q[1] + 2, 7, 10, '#8a5a30'); R(g, q[0] - 11, q[1], 6, 5, '#ffe08a'); for (i = 0; i < 9; i++) R(g, q[0] + 9 + Math.sin(i) * 2, q[1] - 14 - i * 2, 2, 2, '#c8b4a0'); R(g, q[0] - 17, q[1] + 14, 34, 1, '#8a5a30');
      add({ x: dr[0] - 22, y: dr[1] - 30, w: 44, h: 58, texts: ['A drawing of the Griffinwood bakery, done from memory, from very high up, by somebody with claws. It is full of love. The smell is drawn on in yellow.', 'Underneath, a list: "THINGS I WOULD ORDER." It goes on to a second page, and a third.'] });
      box(g, 8.2, 0.4, 9.7, 2.6, 0, 40, '#c89858', '#8a5a30', '#6a4220'); for (i = 0; i < 6; i++) { var jr = P(8.45 + (i % 2) * 0.7, 0.7 + (i >> 1) * 0.7, 40); R(g, jr[0] - 5, jr[1] - 13, 10, 13, ['#d8605a', '#e8b440', '#8a5ab8', '#5a9a5a', '#4a78d0', '#f08a3a'][i]); R(g, jr[0] - 5, jr[1] - 15, 10, 3, '#f8f0dc'); } var js = P(8.9, 1.5, 40); add({ x: js[0] - 26, y: js[1] - 24, w: 52, h: 56, texts: ['Jars as big as buckets. "CINNAMON." "MORE CINNAMON." "EMERGENCY CINNAMON."', 'Six jars of jam, each with a gingham hat.'] });
      var cu = P(2.6, 5.4, 0); cush(g, cu[0], cu[1], '#c8583e', '#8a3424'); foot(g, 1.7, 4.6, 3.6, 6.2, 6); grifTap(add, 'crumpet', cu[0], cu[1] + 4, 66, 66, 'Crumpet\'s cushion, dusted with flour in the shape of Crumpet.');
      doorStatic(add, 'kitchen-door', 'aerie-kitchen', 'Out, with a crumb or two.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    room({ key: 'aerie-kitchen', geom: GEOM, title: 'Crumpet\'s Kitchen', sub: 'The Aerie', subClosed: 'It smells of cinnamon.', paint: paint, windowLine: function () { return 'The window is open, in case of a west wind.'; },
      build: function (sc) { ambOn(sc); sc.grif = []; bites = 0; var c = P(2.6, 5.4, 0); sit(sc, 'crumpet', c[0], c[1] + 2, 80, true).room = 'aerie-kitchen'; sc.stm = [0, 1, 2].map(function () { return sc.A(sc.add.image(0, 0, tex(sc, 'gwi-aerie-steam', function () { var o = mk(9, 7); ell(o.g, 4, 3, 4, 3, '#ffffff'); return o.c; })).setDepth(5300).setAlpha(0)); }); },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); grifTick(sc, dt, t, time); var p = sc.art.pie; (sc.stm || []).forEach(function (s, j) { var k = (time * 0.0003 + j / 3) % 1; s.setPosition(p[0] - 14 + j * 14 + Math.sin(k * 5 + j) * 4, p[1] - 8 - k * 34).setAlpha(0.5 * (1 - k)); }); } });
  })();

  // =================================================================== The Nursery
  (function () {
    var GEOM = { nx: 10, ny: 8, wh: 150 }, DU = 84, ART = null;
    function nest(g, x, y, c) { ell(g, x, y + 5, 32, 13, '#6a4a2e'); ell(g, x, y, 32, 13, '#9a7a48'); for (var i = 0; i < 26; i++) { var a = i * 0.2417; R(g, x + Math.cos(a) * 29, y + Math.sin(a) * 11 + 2, 6, 2, i % 2 ? '#c8a468' : '#7a5a34'); } ell(g, x, y - 1, 24, 9, c); ell(g, x, y - 2, 18, 6, 'rgba(255,255,255,0.35)'); }
    function paint() {
      L.setGeom(GEOM); if (ART && !ART._freed) return ART;
      var K = L.roomKit({ seed: 5103, door: { u0: DU }, noWindow: true, planks: ['#c8d4e8', '#b8c6de', '#98a8c8', '#7a8ab0', '#dce6f4'], wallPaint: walls(150, '#5a80b4'), rug: function (x, y) { var d = Math.hypot((x - 5.4) / 2.9, (y - 4.6) / 2.3); return d < 1 ? (d > 0.9 ? '#fff6e0' : (Math.floor((Math.atan2(y - 4.6, x - 5.4) + 3.15) * 2.55) % 2 ? '#f0b0a8' : '#f8d890')) : null; } }), g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
      var n1 = P(2.0, 2.0, 0), n2 = P(6.4, 1.6, 0); nest(g, n1[0], n1[1], '#f0b8c0'); nest(g, n2[0], n2[1], '#b8d8b0'); foot(g, 1.0, 1.2, 3.0, 2.8, 8); foot(g, 5.4, 0.8, 7.4, 2.4, 8);
      add({ x: n1[0] - 30, y: n1[1] - 14, w: 60, h: 28, texts: ['A nest lined with something pink and very soft. You press it with one finger. It would like you to stay.', 'Tucked down the side: a wooden goat, well chewed.'] }); add({ x: n2[0] - 30, y: n2[1] - 14, w: 60, h: 28, texts: ['A nest with a very neat blanket. It has a label: "SPARE. FOR GUESTS, OR FOR THUNDER."', 'Someone has tucked in a bean, and given it a pillow.'] });
      // the suitcase
      box(g, 7.2, 4.4, 8.8, 5.4, 0, 14, '#d87848', '#a85a30', '#8a4624'); var sc0 = P(8.0, 4.9, 14); R(g, sc0[0] - 5, sc0[1] - 4, 10, 2, '#5a3420'); for (i = 0; i < 4; i++) { var st = P(7.4 + i * 0.4, 5.4, 8); R(g, st[0], st[1], 5, 4, ['#f8d878', '#4a88d0', '#f8f0dc', '#5aa85a'][i]); } art.caseP = sc0;
      add({ id: 'case', x: sc0[0] - 28, y: sc0[1] - 12, w: 56, h: 38, first: true, fn: function (sc) { if (has('end')) { sc.say('The suitcase has gone. There is a suitcase-shaped patch with no dust, and a note: "GONE TO LIVE IN A CASTLE. I HAVE MY BEAN. LOVE, SMALL THANE."', sc0[0], sc0[1] - 18, 'parch'); return; } sc.say(['A small suitcase, already packed. You peep inside: one blanket, one wooden goat, one bean, a drawing of a castle, and a smaller suitcase.', 'In the smaller suitcase: a list. "THINGS TO SAY TO A KING. 1. HELLO. 2. IS THIS YOUR CASTLE. 3. HOW MANY STAIRS."'][(sc.scN = (sc.scN == null ? -1 : sc.scN) + 1) % 2], sc0[0], sc0[1] - 18, 'parch'); sc.findEgg('packed-already'); } });
      // drawings on the wall
      for (i = 0; i < 4; i++) { var dw = W('R', 2.2 + i * 1.9, 0.02, 92 + (i % 2) * 8); R(g, dw[0] - 9, dw[1] - 8, 18, 15, '#fff8e8'); R(g, dw[0] - 6, dw[1] + 1, 12, 3, '#7cc46a'); if (i % 2) { R(g, dw[0] - 4, dw[1] - 4, 7, 5, '#c8ccd6'); R(g, dw[0] - 4, dw[1] - 6, 2, 2, '#c8ccd6'); R(g, dw[0] + 1, dw[1] - 6, 2, 2, '#c8ccd6'); } else { ell(g, dw[0], dw[1] - 2, 4, 3, '#d8a050'); R(g, dw[0] - 5, dw[1] - 5, 3, 2, '#f4ecd8'); } } var wp = W('R', 5.0, 0.02, 94); add({ x: wp[0] - 58, y: wp[1] - 40, w: 116, h: 80, texts: ['Drawings, pinned up at claw height. A castle. Thane, looking noble. A castle with Thane on it. A castle with somebody small on it, waving.', 'One drawing is just stairs. A great many stairs. It is titled "GRIFFINWOOD (I THINK)".'] });
      var cs = P(5.2, 4.8, 0); art.sm = cs; grifTap(add, 'small', cs[0], cs[1] + 4, 40, 40, 'A round dent in the rug, still warm. He is out on the terrace, bouncing.');
      doorStatic(add, 'nursery-door', 'aerie-nursery', 'Out, on tiptoe.', DU); L.finishKit(K); art.keepOut = []; ART = art; return art;
    }
    room({ key: 'aerie-nursery', geom: GEOM, title: 'The Nursery', sub: 'The Aerie', subClosed: 'Shh.', paint: paint, windowLine: function () { return 'A round window, with nose prints on it, quite low down.'; },
      build: function (sc, art) { ambOn(sc); sc.grif = []; sit(sc, 'small', art.sm[0], art.sm[1], 70).room = 'aerie-nursery'; var c = P(5.2, 3.6, 0); sc.mob = [0, 1, 2, 3].map(function (j) { return sc.A(sc.add.image(c[0], c[1] - 110, tex(sc, 'gwi-aerie-mob' + (j % 2), function () { var o = mk(17, 26), g = o.g; R(g, 8, 0, 1, 14, '#c88c28'); if (j % 2) { ell(g, 8, 18, 4, 4, '#f8d878'); ell(g, 8, 18, 2, 2, '#fff6d0'); } else { ell(g, 8, 19, 8, 3, '#ffffff'); ell(g, 6, 17, 4, 3, '#ffffff'); ell(g, 9, 21, 6, 1.5, '#d0dcf0'); } return o.c; })).setOrigin(0.5, 0).setDepth(5200)); }); },
      tick: function (sc, dt, t, time) { if (sc.closing && sc.ambOff) sc.ambOff(); grifTick(sc, dt, t, time); var c = P(5.2, 3.6, 0); (sc.mob || []).forEach(function (m, j) { var a = time * 0.0004 + j * 1.571; m.setPosition(c[0] + Math.cos(a) * 30, c[1] - 118 + Math.sin(a) * 8); }); } });
  })();
})();
