/* Griffinwood Village - js/smudge.js  (v53)  The day Smudge woke up: everything that happens in the village
 * Once the dragons' hoard on Emberdown is open (GW.East 'door'), Smudge is sitting up on the cottage roof. Tap him (cutscene WAKE, egg
 * smudge-down) and he comes down for good; Mother Moss is packing on the green and cannot find three things:
 *   the trowel (stuck in the pumpkin patch: Nettlewick's throne)   the traveling spectacles (two round windows in the Glasshouse)
 *   the very large scarf (the Royal Hall thinks it is a carpet)
 * Bring all three (egg moss-packed) and she takes you along: cutscene FLIGHT (egg not-a-shawl), to GW.Embermarch. Her bag stays on the green
 * afterwards: tap it to go again.
 *   GW.SmudgeDay.ready() he is up and waiting   offRoof() he is not on the roof   hasMoss() she is standing on the green, not gardening
 *   wake()  fly(first)  home()  head() where a hat goes   GW.RoomExtras.greenhouse / .royal: her things in those two rooms
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), SD = (GW.SmudgeDay = {}), S = null;
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Smudge:', e && e.message); return null; } }
  function has(k) { return !!(GW.March && GW.March.has(k)); }
  function sfx(n) { safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx(n); }); }
  function egg(id) { safe(function () { root.__gwScene.collectEgg(id); }); }
  var MOSS = [23, 18.6], BAG = [24.4, 18.0], SPOTS = [[23.9, 16.6], [23.6, 14.4], [22.0, 12.4], [21.4, 11.6], [22.0, 12.4], [23.6, 14.4]], TROWEL = [14.3, 5.4];
  SD.MOSS = MOSS; SD.TROWEL = TROWEL;
  SD.ready = function () { return !!(GW.East && GW.East.has('door')) && !has('awake') && !!GW.Cutscene && !!GW.DragonArt; };
  SD.away = function () { return !!safe(function () { return ['Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden'].some(function (k) { return GW[k] && GW[k].active(); }); }); };
  function t() { return safe(function () { return +S.o.getTime(); }) || 0; }
  SD.packing = function () { return has('awake') && !has('flown'); };
  SD.hasMoss = function () { return SD.packing() || SD.away(); };
  SD.pottering = function () { var q = t(); return has('flown') && q > 0.30 && q < 0.70; };      // after the first journey: down on the green by day, on the roof the rest of the time
  var LAMP = [36.3, 15.2];                                 // v54: by the lamp at the corner of the blue cottage
  SD.LAMP = LAMP; SD.lighting = function () { var q = t(); return has('flame') && has('flown') && q >= 0.70 && q < 0.755; };
  SD.offRoof = function () { return SD.packing() || SD.away() || SD.pottering() || SD.lighting(); };
  SD.head = function () { return S && S.sm && S.sm.visible !== false && S.here ? { x: S.sm.x + (S.flip ? 24 : -24), y: S.sm.y - 38 } : null; };

  // ------------------------------------------------------------------ the story
  SD.wake = function () {
    if (!SD.ready() || GW.Cutscene.active()) return false; sfx('pop');
    return GW.Cutscene.play(GW.Cutscene.WAKE, { at: { 1: function () { GW.March.set('awake'); safe(function () { GW.Creatures.mossHome(); }); } }, done: function () { GW.March.set('awake'); look(); egg('smudge-down'); S.o.onInfo('<b>Mother Moss</b><br>"I\'m going at once. No, dear, you can\'t come, it\'s much too far. Now where did I put my <i>trowel</i>? And my traveling <i>spectacles</i>? And the <i>scarf</i>, the very large one? I haven\'t been able to find a thing since spring."'); } });
  };
  function look() { safe(function () { var p = GW.iso(MOSS[0], MOSS[1]); S.sc.cameras.main.centerOn(p.x, p.y - 30); }); }
  SD.fly = function (first) {
    var CS = GW.Cutscene; if (!CS || CS.active() || !GW.Embermarch) return false; sfx('door'); var list = first ? CS.FLIGHT : CS.AGAIN, at = {};
    at[list.length - 1] = function () { safe(function () { if (GW.LazyIsles) GW.LazyIsles.ensure('road'); }); GW.March.set('packed'); GW.March.set('flown'); safe(function () { GW.Embermarch.enter({ from: 'sky', fade: false }); }); };
    return CS.play(list, { at: at, done: function () { if (first) egg('not-a-shawl'); } });
  };
  SD.lift = function (first, from) {                          // v55: to Bigmorrow, with Rumble the first time, and with Mother Moss after that
    var CS = GW.Cutscene; if (!CS || CS.active() || !GW.LongTable) return false; sfx('door'); var list = first ? CS.LIFT : CS.LIFTAGAIN, at = {};
    at[list.length - 1] = function () { safe(function () { if (GW.LazyIsles) GW.LazyIsles.ensure('road'); }); GW.March.set('bigmorrow'); if (from) safe(function () { GW[from].leave({ fade: false, hop: true }); }); safe(function () { GW.LongTable.enter({ from: 'sky', fade: false, hop: !!from }); }); };
    return CS.play(list, { at: at, done: function () { if (first) egg('a-lift-home'); } });
  };
  SD.home = function () { var CS = GW.Cutscene; if (!CS || CS.active()) return false; sfx('door'); return CS.play(CS.HOMEWARD, { at: { 0: function () { safe(function () { ['Embermarch', 'LongTable', 'TallGarden'].forEach(function (k) { if (GW[k] && GW[k].active()) GW[k].leave({ fade: false }); }); }); look(); } } }); };
  function give(k, text, name) { if (!GW.March.set(k)) return; sfx('egg'); S.o.onInfo('<b>' + name + '</b><br>' + text + '<br><i>' + (GW.March.found() < 3 ? GW.March.found() + ' of 3 found. Mother Moss is on the green, by the fountain.' : 'That\'s all three! Take them to Mother Moss, on the green by the fountain.') + '</i>'); }
  SD.give = give;

  var MISS = { trowel: '"My trowel. Nettlewick had it last. He will say he hasn\'t got it. Look near the pumpkins."', specs: '"My traveling spectacles. Each lens as big as a cartwheel. I lent them to the Glasshouse one rainy winter, and they never quite gave them back."', scarf: '"The very large scarf. I knitted it myself. It took nine years. Somebody at the castle seems to think it\'s a carpet."' };
  function moss() {
    if (GW.March.found() === 3) {
      if (GW.March.set('packed')) { egg('moss-packed'); S.o.onInfo('<b>Mother Moss</b><br>She puts on the spectacles. She winds the scarf round, and round, and round. She puts the trowel in the bag, on top, where she can reach it. Then she looks at you for quite a while. "Well," she says. "I can hardly leave you behind <i>now</i>."<br><i>Tap her again when you\'re ready to go.</i>'); return; }
      ask('Ready to go?', 'It is a very long way. She says to hold on to something, and that the something can be her.', 'Hold on tight', function () { SD.fly(true); }); return;
    }
    var L = GW.March.THINGS.filter(function (k) { return !has(k); }), k = L[(S.mN = (S.mN == null ? -1 : S.mN) + 1) % L.length]; S.o.onInfo('<b>Mother Moss</b> &middot; Packing<br>' + MISS[k]);
  }
  var SAY = { pack: ['Smudge looks at everything as if it had been put there this morning, for him. He is particularly taken with the ground.', 'He leans on your leg. He is about as heavy as a full kettle, and as warm.', 'Smudge sneezes. A perfect smoke ring wobbles off across the green. He watches it go with enormous pride.'], home: ['Smudge is telling a flowerbed about Cinder, and Pudding, and Tumble. The flowerbed is a good listener.', 'He has found the exact middle of the green, and is lying in it.', 'Smudge puffs three smoke rings, one for each of them, and waits, in case it works.'] };
  function smudge() {
    if (SD.lighting()) { safe(function () { root.__gwScene.collectEgg('lamp-lighter'); }); S.o.onInfo('<b>Smudge</b> &middot; Lamplighter\u2019s assistant<br>' + ['One small, neat flame, and the lamp by the blue cottage is lit. Piet the lamplighter used to do this one. He says he is happy to share. Smudge sits up very straight, in case anybody is painting him.', 'He checks it. He checks it again. It is still lit! He did that.'][(S.lN = (S.lN == null ? -1 : S.lN) + 1) % 2]); return; }
    var L = SAY[SD.packing() ? 'pack' : 'home']; S.lap = 1500; S.o.onInfo('<b>Smudge</b> &middot; ' + (SD.packing() ? 'Wide awake' : 'Back from abroad') + '<br>' + L[(S.sN = (S.sN == null ? -1 : S.sN) + 1) % L.length]); }
  function trowel() {
    if (S.trN) { give('trowel', 'You put a small round pumpkin next to it, with a cushion of leaves on top. From somewhere behind the stall comes a gasp. The trowel tips over, all by itself. Nobody was ever sitting on it. Obviously.', 'The trowel'); return; }
    S.trN = 1; S.o.onInfo('<b>A trowel, standing up in the pumpkins</b><br>There\'s a paper flag on the handle: "THRONE. BACK SOON. N." Nettlewick would never give up a throne. Not unless there was a better one going.<br><i>Try again.</i>');
  }

  // ------------------------------------------------------------------ a small question
  var el = null;
  function shut() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }
  function ask(title, line, yes, fn, more) {      // more: [[label, fn], ...] further answers (v55)
    shut(); el = document.createElement('div'); el.id = 'gw-ask'; el.style.cssText = 'position:fixed;inset:0;z-index:9200;display:flex;align-items:center;justify-content:center;background:rgba(30,40,30,.5);font-family:Georgia,serif';
    var b = document.createElement('div'); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', title); b.style.cssText = 'width:min(330px,88vw);box-sizing:border-box;background:linear-gradient(#f4ecd0,#dfe0b0);border:2px solid #4a8446;border-radius:12px;box-shadow:0 0 0 2px #2b2140,0 8px 24px rgba(0,0,0,.5);padding:16px;color:#3a3020;text-align:center';
    var h = document.createElement('div'); h.textContent = title; h.style.cssText = 'font-size:21px;color:#2f6a3a'; b.appendChild(h); var p = document.createElement('div'); p.textContent = line; p.style.cssText = 'font-size:16px;font-style:italic;margin:6px 0 12px'; b.appendChild(p);
    [[yes, 1, fn]].concat((more || []).map(function (m) { return [m[0], 2, m[1]]; }), [['Not just yet', 0]]).forEach(function (q) { var k = document.createElement('button'); k.type = 'button'; k.textContent = q[0]; k.setAttribute('data-ask', q[1] === 2 ? 'more' : q[1] ? 'yes' : 'no'); k.style.cssText = 'display:block;width:100%;min-height:46px;margin-top:8px;border-radius:8px;font:17px Georgia,serif;cursor:pointer;' + (q[1] ? 'background:#4a8446;border:1px solid #2f5a30;color:#fff' : 'background:#fff8e4;border:1px solid #a8a070;color:#3a3020'); k.addEventListener('click', function (e) { e.stopPropagation(); shut(); if (q[1]) q[2](); }); b.appendChild(k); });
    el.appendChild(b); el.addEventListener('click', function (e) { if (e.target === el) shut(); }); ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }); }); document.body.appendChild(el);
  }
  SD.ask = ask;

  // ------------------------------------------------------------------ what stands on the green
  function tex(k, A) { var T = S.sc.textures; if (!T.exists(k)) { T.addCanvas(k, A.c); safe(function () { T.get(k).setFilter(root.Phaser.Textures.FilterMode.NEAREST); }); } return k; }
  function img(k, A, at, fn) {
    var p = GW.iso(at[0], at[1]), i = S.sc.add.image(p.x, p.y, tex(k, A)).setOrigin(A.ax / A.c.width, A.ay / A.c.height).setScale(2).setDepth(GW.depth(at[0], at[1]) + 5); S.all.push(i);
    safe(function () { var Q = root.Phaser && root.Phaser.Geom && root.Phaser.Geom.Rectangle; if (Q && Q.Contains) i.setInteractive({ hitArea: new Q(-3, -3, A.c.width + 6, A.c.height + 6), hitAreaCallback: Q.Contains, useHandCursor: true }); else i.setInteractive({ useHandCursor: true }); i.on('pointerup', function (q) { if ((q && typeof q.getDistance === 'function' && q.getDistance() > 10) || S.sc.wasDragged) return; fn(); }); }); i._tap = fn; return i;
  }
  function up() {
    var C = GW.Creatures, D = GW.DragonArt, i; S.all = []; S.here = true; for (i = 0; i < 10; i++) tex('sd-moss' + i, C.mossFrame(i)); for (i = 0; i < 7; i++) tex('sd-smudge' + i, C.dragonling('smudge', i));
    S.ms = img('sd-moss0', C.mossFrame(0), MOSS, moss); S.sm = img('sd-smudge2', C.dragonling('smudge', 2), SPOTS[0], smudge); S.bag = img('sd-bag', D.bag(), BAG, function () { if (has('bigmorrow')) ask('Where to?', 'The bag is packed. It is always packed, these days.', 'Embermarch', function () { SD.fly(false); }, [['Bigmorrow', function () { SD.lift(false); }]]); else if (has('flown')) ask('Back to Embermarch?', 'The bag is packed. It is always packed, these days.', 'Hold on tight', function () { SD.fly(false); }); else moss(); });
    var fc = document.createElement('canvas'); fc.width = 14; fc.height = 9; var fg = fc.getContext('2d'); [['#f0803a', 0, 2, 13, 5], ['#ffc040', 3, 1, 9, 7], ['#fff6c0', 7, 3, 6, 3]].forEach(function (q) { fg.fillStyle = q[0]; fg.fillRect(q[1], q[2], q[3], q[4]); }); S.fl = S.sc.add.image(0, 0, tex('sd-flame', { c: fc })).setOrigin(1, 0.5).setScale(2).setVisible(false); S.all.push(S.fl);
    S.tr = img('sd-trowel', D.trowel(), TROWEL, trowel); S.gx = SPOTS[0][0]; S.gy = SPOTS[0][1]; S.leg = 0; S.wait = 2500; S.flip = false;
    safe(function () { var b = S.o.world.blocked, k = Math.round(MOSS[0]) + ',' + Math.round(MOSS[1]); if (!b.has(k)) { b.add(k); S.blk = k; } });
  }
  function down() { S.all.forEach(function (i) { safe(function () { i.destroy(); }); }); S.all = []; S.here = false; safe(function () { if (S.blk) { S.o.world.blocked.delete(S.blk); S.blk = null; } }); }
  SD._s = function () { return S; };
  SD.install = function (sc, o) { S = { sc: sc, o: o || {}, all: [], here: false }; };
  SD.update = function (time, dt) {
    if (!S || !GW.DragonArt || !GW.Creatures || !GW.Creatures.mossFrame) return; var want = has('awake'); if (want !== S.here) { if (want) up(); else down(); } if (!want) return;
    var pk = SD.packing(), pot = pk || SD.pottering(), aw = SD.away(); dt = Math.min(100, dt || 16);
    S.ms.setVisible(pk && !aw).setTexture('sd-moss' + (Math.floor(time / 900) % 6 === 4 ? 1 : Math.floor(time / 2600) % 5 === 3 ? 8 + Math.floor(time / 500) % 2 : 0)); S.bag.setVisible(!aw); S.tr.setVisible(pk && !has('trowel')); var lt = !pk && !aw && SD.lighting(); S.sm.setVisible((pot || lt) && !aw); if (S.fl) S.fl.setVisible(false);
    if (lt) { var lp = GW.iso(LAMP[0], LAMP[1]), k = time % 5200, puffs = k < 900; S.gx = SPOTS[0][0]; S.gy = SPOTS[0][1]; S.leg = 0; S.sm.setTexture('sd-smudge' + (puffs ? 4 : k < 2600 ? 6 : 2)).setFlipX(false).setPosition(Math.round(lp.x), Math.round(lp.y)).setDepth(GW.depth(LAMP[0], LAMP[1]) + 5); if (S.fl) S.fl.setVisible(puffs && k > 200).setPosition(lp.x - 36, lp.y - 24).setDepth(GW.depth(LAMP[0], LAMP[1]) + 6); return; }
    if (!pot) return;
    var to = SPOTS[S.leg], dx = to[0] - S.gx, dy = to[1] - S.gy, d = Math.hypot(dx, dy), f = 2;
    if (S.lap > 0) { S.lap -= dt; f = 6; } else if (d > 0.03) { var st = Math.min(d, dt * 0.0011); S.gx += dx / d * st; S.gy += dy / d * st; if (Math.abs(dx - dy) > 0.01) S.flip = dx - dy > 0; f = Math.floor(time / 170) % 2 ? 5 : 2; }
    else { S.wait -= dt; var w = Math.floor(time / 1300) % 7; f = w === 3 ? 6 : w === 5 ? 4 : 2; if (S.wait <= 0) { S.wait = 2600 + (S.leg * 731) % 2400; S.leg = (S.leg + 1) % SPOTS.length; } }
    var p = GW.iso(S.gx, S.gy); S.sm.setTexture('sd-smudge' + f).setFlipX(S.flip).setPosition(Math.round(p.x), Math.round(p.y - (f === 5 ? 3 : 0))).setDepth(GW.depth(S.gx, S.gy) + 5);
  };

  // ------------------------------------------------------------------ two of her things are indoors (js/interior.js calls these when the room opens)
  var RX = (GW.RoomExtras = GW.RoomExtras || {});
  function rtex(sc, k, A) { if (!sc.textures.exists(k)) sc.textures.addCanvas(k, A); return k; }
  function skew(A, w, m) { var c = document.createElement('canvas'); c.width = w; c.height = A.height + Math.ceil(w * Math.abs(m)); var g = c.getContext('2d'); for (var x = 0; x < w; x++) g.drawImage(A, Math.floor(x / w * A.width), 0, 1, A.height, x, Math.round(m < 0 ? (w - x) * -m : x * m), 1, A.height); return c; }
  function spot(sc, x, y, w, h, id, fn) { sc.dyn.push(function (ax, ay) { return !has(id.slice(3)) && ax >= x && ay >= y && ax < x + w && ay < y + h ? { kind: 'static', s: { id: id, x: x, y: y, w: w, h: h, fn: fn } } : null; }); (sc._sd = sc._sd || {})[id] = fn; }
  RX.greenhouse = function (sc) {
    if (!SD.packing() || has('specs')) return; var A = GW.DragonArt.specs(), im = sc.A(sc.add.image(66, 62, rtex(sc, 'gwi-sd-specs', skew(A.c, 58, -0.5))).setOrigin(0, 0).setDepth(6));
    spot(sc, 64, 62, 62, 64, 'sd-specs', function () { if (has('specs')) return; im.setVisible(false); give('specs', 'Two round windows, side by side, in a glasshouse where every other window is square. There is a bit across the middle for a nose. You lift them down. The Glasshouse looks a little surprised, and lets in some nice fresh air.', 'The traveling spectacles'); sc.say('Two round windows. With a bit for a nose.', 96, 60, 'parch'); });
  };
  RX.royal = function (sc) {
    if (!SD.packing() || has('scarf')) return; var L = GW.Interior._lib, P = L.P, c = document.createElement('canvas'); c.width = 360; c.height = 330; var g = c.getContext('2d'), i; // striped knitting, all along the front of the hall
    var QB = function (y0, y1, col) { return function (a, b, w) { g.fillStyle = col; g.beginPath(); [[a, y0 + w], [b + 0.02, y0 + w], [b + 0.02, y1 + w], [a, y1 + w]].forEach(function (q, j) { var p = P(q[0], q[1], 0); if (j) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); }; };
    for (i = 0; i < 100; i++) { var a = 1.6 + i * 0.1, w = Math.sin(i * 0.13) * 0.08; QB(5.52, 6.68, '#8a2438')(a, a + 0.1, w); QB(5.6, 6.6, Math.floor(i / 7) % 2 ? '#fff0d8' : '#e04a5e')(a, a + 0.1, w); if (i % 2) QB(5.75, 6.45, Math.floor(i / 7) % 2 ? '#f0d8b4' : '#c83a50')(a, a + 0.05, w); }
    for (i = 0; i < 7; i++) [1.5, 11.68].forEach(function (x) { var p = P(x, 5.75 + i * 0.12, 0); g.fillStyle = i % 2 ? '#e85a6a' : '#fff0d8'; g.fillRect(Math.round(p[0]) - 2, Math.round(p[1]) - 1, 4, 2); });
    var im = sc.A(sc.add.image(0, 0, rtex(sc, 'gwi-sd-scarf', c)).setOrigin(0, 0).setDepth(2));
    var tap = function () { if (has('scarf')) return; im.setVisible(false); give('scarf', 'A red and cream carpet, right along the front of the hall. It is <i>knitted</i>. There\'s a label at the end: "MADE WITH LOVE AND NINE YEARS. M. MOSS." You roll it up. It takes some time. The King says he always thought it was a bit warm for a carpet.', 'The very large scarf'); };
    [2.6, 4.4, 6.2, 8.0, 9.8, 11.2].forEach(function (x) { var p = P(x, 6.12, 0); spot(sc, p[0] - 15, p[1] - 9, 30, 18, 'sd-scarf', tap); });
  };
})();
