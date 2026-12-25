/* Griffinwood Village - js/prizes.js  (v54)  What you won at the night market, at home in Griffinwood
 *   pz-duck a rubber duck in the fountain   pz-mask a dragon mask on the griffin statue (Christmas hat or not; it lends its perch, like the hat)
 *   pz-paper a paper lantern on the green, lit from dusk   pz-wind a wind-up dragon on the rug in the seamstress's cottage (room 'cottage')
 * And js/smudge.js: once he has his flame, Smudge lights the lamp by the blue cottage at dusk (GW.SmudgeDay.lamp).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), Z = (GW.Prizes = {}), S = null, LAN = [16.7, 17.3];
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Prizes:', e && e.message); return null; } }
  function has(k) { return !!(GW.March && GW.March.has(k)); }
  Z.LAN = LAN;
  function tex(k, A) { var T = S.sc.textures; if (!T.exists(k)) { T.addCanvas(k, A.c); safe(function () { T.get(k).setFilter(root.Phaser.Textures.FilterMode.NEAREST); }); } return k; }
  function put(k, A, x, y, d, name, lines) {
    var i = S.sc.add.image(x, y, tex(k, A)).setOrigin(A.ax / A.c.width, A.ay / A.c.height).setScale(2).setDepth(d), n = 0;
    safe(function () { i.setInteractive({ useHandCursor: true }); i.on('pointerup', function (p) { if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || S.sc.wasDragged) return; S.o.onInfo('<b>' + name + '</b><br>' + lines[n++ % lines.length]); }); }); i._tap = function () { S.o.onInfo('<b>' + name + '</b><br>' + lines[n++ % lines.length]); }; return i;
  }
  Z.install = function (sc, o) { S = { sc: sc, o: o || {}, it: {} }; };
  Z._s = function () { return S; };
  Z.update = function (time) {
    if (!S || !GW.LanternArt || !GW.March) return; var A = GW.LanternArt, I = S.it, t = +S.o.getTime() || 0, p, dark = t < 0.24 || t > 0.68;
    if (time < (S.next || 0) && S.some === undefined) return; S.next = time + 500;
    [['pz-duck', 'duck'], ['pz-mask', 'mask'], ['pz-paper', 'paper']].forEach(function (q) {
      var on = has(q[0]); if (!on) { if (I[q[1]]) { safe(function () { I[q[1]].destroy(); }); I[q[1]] = null; if (q[1] === 'paper') safe(function () { S.o.world.blocked.delete('17,17'); if (I.gl) I.gl.destroy(); I.gl = null; }); } return; } if (I[q[1]]) return;
      if (q[1] === 'duck') I.duck = put('pz-duck', A.duck(1), 160, 566, GW.depth(20, 15) + 40, 'A rubber duck', ['It goes round and round the fountain, looking delighted, and has never once asked to get out.', 'A real duck came to see it yesterday. They sat together for some time. Neither of them said anything.']);
      if (q[1] === 'mask') I.mask = put('pz-mask', A.mask(0, 7), -280, 694, GW.depth(17, 25.5) + 261, 'The griffin statue, in a dragon mask', ['Old Thane has looked at it from every side. "It\u2019s an improvement," he says, about the statue. He would like to know if there is a griffin one.', 'Ser Bram saluted it by mistake. Now he has to do it every morning.']);
      if (q[1] === 'paper') { p = GW.iso(LAN[0], LAN[1]); I.paperK = [tex('pz-paper0', A.paper(2)), tex('pz-paper1', A.paper(true))]; I.paper = put('pz-paper1', A.paper(true), p.x, p.y, GW.depth(LAN[0], LAN[1]) + 4, 'A paper lantern', ['All the way from Lanternfall. Piet the lamplighter tips his hat to it when he goes past.', 'If you stand quite close, it smells of hot springs, and toast.']); safe(function () { var b = S.o.world.blocked; if (!b.has('17,17')) b.add('17,17'); }); safe(function () { var k = 'pz-glow'; if (!S.sc.textures.exists(k)) { var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,190,90,.8)'); r.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); S.sc.textures.addCanvas(k, c); } I.gl = S.sc.add.image(p.x + 26, p.y - 70, k).setDisplaySize(170, 150).setDepth(620001); I.gl.setBlendMode(root.Phaser.BlendModes.ADD); }); }
    });
    if (I.mask) I.mask.setVisible(!safe(function () { return GW.Creatures.griffinNow(); })); if (I.paper) { I.paper.setTexture(I.paperK[dark ? 1 : 0]); if (I.gl) I.gl.setAlpha(dark ? 0.75 : 0); }
  };
  Z.drift = function (time) { var d = S && S.it.duck; if (!d) return; var a = Math.sin(time * 0.00022) * 1.15; d.setPosition(Math.round(160 + Math.sin(a) * 88), Math.round(540 + Math.cos(a) * 30 + Math.sin(time * 0.002) * 1.5)).setFlipX(Math.cos(time * 0.00022) < 0); };
  // the wind-up dragon, on the rug at the cottage
  var RX = (GW.RoomExtras = GW.RoomExtras || {});
  RX.cottage = function (sc) {
    if (!has('pz-wind') || !GW.LanternArt) return; var P = GW.Interior._lib.P, A = GW.LanternArt.windup(0), at = P(4.7, 4.7, 0), im; if (!sc.textures.exists('gwi-pz-wind')) sc.textures.addCanvas('gwi-pz-wind', A.c);
    im = sc.A(sc.add.image(at[0], at[1], 'gwi-pz-wind').setOrigin(A.ax / A.c.width, A.ay / A.c.height).setDepth(70)); var n = 0; sc.dyn.push(function (ax, ay) { return Math.abs(ax - at[0]) < 16 && ay > at[1] - 24 && ay < at[1] + 4 ? { kind: 'static', s: { id: 'pz-wind', x: at[0] - 15, y: at[1] - 22, w: 30, h: 24, fn: function () { im.setFlipX(n % 2 === 1); sc.say(['You wind it up. It walks in a straight line until it meets the table leg, and then it says sorry. "Tik."', 'It walks back. It has made friends with the toy boat.'][n++ % 2], at[0], at[1] - 26, 'parch'); } } } : null; });
  };
})();
