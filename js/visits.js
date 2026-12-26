/* Griffinwood Village - js/visits.js  (v55)  The dragons come to Griffinwood
 * Once Mother Moss has gone home and shown them how to tuck (GW.March 'home'), one of them comes to the green most days, from mid-morning to late
 * afternoon: Bracken (the tulips), Butterbur (the market), Grandfather Cairn (a nap on the grass, looking exactly like a small hill) and Bramley (Smudge).
 *   GW.Visits.now(t)  who is here right now, or null (js/longtable.js asks, so nobody is ever in two places)     list() for the villagers panel
 * They are GW.BigArt.dragon(id, 0.72, pose): the very same drawing as at the Long Table, tucked in. Egg a-visit (flag visited).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), V = (GW.Visits = {}), S = null, ORDER = ['bracken', 'butterbur', 'cairn', 'bramley', null], SIZE = 0.72;
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('Visits:', e && e.message); return null; } }
  function has(k) { return !!(GW.March && GW.March.has(k)); }
  // where each stands (map pixels), which way they face, and somewhere else to stand while the Christmas tree is up
  var AT = { bracken: [-20, 440, 0], butterbur: [226, 372, 1], cairn: [330, 332, 1], bramley: [330, 490, 1] }, XMAS = { bramley: [-20, 440, 0] };
  V.AT = AT; V.SIZE = SIZE;
  V.day = function () { return safe(function () { return root.__gwScene.dayCount | 0; }) || 0; };
  V.now = function (t) { if (!has('home')) return null; t = ((+t || 0) % 1 + 1) % 1; return t > 0.30 && t < 0.64 ? ORDER[V.day() % 5] : null; };
  var DO = { bracken: 'Inspecting the tulips', butterbur: 'Asking about the pumpkins', cairn: 'Being a small hill', bramley: 'Watching Smudge' };
  var SAY = {
    bracken: ['"So THESE are the tulips," says Bracken. She has brought a ruler. She goes along the whole bed, one at a time. "Hm," she says. "Hm. Well. She always did have a way with a tulip." She is not crying. It is pollen.', '"Is everybody warm enough?" says Bracken, to the whole village. "That one has no HAT on." The statue does not have a hat on.', 'She has tucked in as small as she can. A bit of tail has come out. She sits on it, and nods at people.'],
    butterbur: ['Butterbur has bought every pumpkin on the stall. He is holding them all in one hand. "Bite-size," he says, with great respect.', '"What do you call THIS?" says Butterbur. It is a bun. You tell him. He closes his eyes. "A bun," he says. "Imagine."', 'He is writing something down on a very large pad. Every so often he looks at the bakery, and sighs, like a man at a sunset.'],
    cairn: ['A small grassy hill, which was not here yesterday. It has three trees on it. It has a beard. "Don\u2019t mind me," says the hill.', 'Two children are having a picnic on Grandfather Cairn. He is holding very still, so as not to spill the lemonade.', '"I knew a fellow built a village here once," says Grandfather Cairn. "Nice lad. Goats." He shuts one eye. "I expect he\u2019s finished it by now."'],
    bramley: ['Bramley is watching Smudge walk about. That is all he is doing. It is taking up the whole of him.', '"That\u2019s his roof," says Bramley, and points. "I could see it from my window. I always thought it looked like a good roof." It is a good roof.', 'Smudge puffs a smoke ring. Bramley puffs one too. They both watch until the big one catches up with the little one.']
  };
  V.SAY = SAY;
  V.install = function (sc, o) { S = { sc: sc, o: o || {}, who: null, im: null, n: {}, react: 0 }; };
  V._s = function () { return S; };
  V.list = function () { return S && S.who ? [{ name: GW.BigArt.WHO[S.who].name, role: GW.BigArt.WHO[S.who].role, activity: DO[S.who] }] : []; };
  function tex(id, p) { var A = GW.BigArt.dragon(id, SIZE, p), k = 'vis-' + id + p, T = S.sc.textures; if (!T.exists(k)) { T.addCanvas(k, A.c); safe(function () { T.get(k).setFilter(root.Phaser.Textures.FilterMode.NEAREST); }); } return k; }
  function spot(id) { return (safe(function () { return GW.Christmas.up(); }) && XMAS[id]) || AT[id]; }
  V.spot = spot;
  function cell(q) { return Math.round((q[1] / 16 + q[0] / 32) / 2) + ',' + Math.round((q[1] / 16 - q[0] / 32) / 2); }
  function tap() { var id = S.who, L = SAY[id]; S.react = 1800; S.n[id] = (S.n[id] == null ? -1 : S.n[id]) + 1; GW.March.set('visited'); safe(function () { root.__gwScene.collectEgg('a-visit'); }); S.o.onInfo('<b>' + GW.BigArt.WHO[id].name + '</b> &middot; Visiting, tucked in<br>' + L[S.n[id] % L.length]); }
  function come(id) {
    var q = spot(id), A = GW.BigArt.dragon(id, SIZE, 'idle'), d = q[1] * 0.625 + 5; S.who = id; S.q = q; S.im = S.sc.add.image(q[0], q[1], tex(id, 'idle')).setOrigin(q[2] ? 1 - A.ax / A.c.width : A.ax / A.c.width, A.ay / A.c.height).setScale(2).setDepth(d).setFlipX(!!q[2]).setAlpha(0); S.a = 0;
    safe(function () { var Q = root.Phaser && root.Phaser.Geom && root.Phaser.Geom.Rectangle; if (Q && Q.Contains) S.im.setInteractive({ hitArea: new Q(10, 6, A.c.width - 20, A.c.height - 8), hitAreaCallback: Q.Contains, useHandCursor: true }); else S.im.setInteractive({ useHandCursor: true }); S.im.on('pointerup', function (p) { if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || S.sc.wasDragged) return; tap(); }); }); S.im._tap = tap;
    safe(function () { var b = S.o.world.blocked, k = cell(q); if (!b.has(k)) { b.add(k); S.blk = k; } });
  }
  function go() { safe(function () { S.im.destroy(); }); S.im = null; S.who = null; safe(function () { if (S.blk) { S.o.world.blocked.delete(S.blk); S.blk = null; } }); }
  V.update = function (time, dt) {
    if (!S || !GW.BigArt || !GW.March) return; var w = V.now(S.o.getTime()); if (S.who && (w !== S.who || spot(S.who) !== S.q)) { go(); } if (w && !S.who) come(w); if (!S.who) return;
    dt = Math.min(100, dt || 16); S.a = Math.min(1, S.a + dt / 900); if (S.react > 0) S.react -= dt; var id = S.who, p = S.react > 0 ? (id === 'bramley' ? 'cry' : 'happy') : id === 'cairn' ? (Math.floor(time / 2800) % 4 ? 'blink' : 'idle') : Math.floor(time / 240) % 18 === 0 ? 'blink' : Math.floor(time / 2600) % 4 === 1 ? 'happy' : 'idle';
    S.im.setTexture(tex(id, p)).setAlpha(S.a).setPosition(S.q[0], S.q[1] + Math.round(Math.sin(time * 0.0014)));
  };
})();
