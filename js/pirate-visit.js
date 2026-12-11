/* Griffinwood Village - js/pirate-visit.js  (v19)
 * Every few game days the Purring Tempest (Captain Roarick's ship, see js/pirate-isle.js) sails slowly past the VILLAGE, far out beyond
 * the harbour lanes and never through the piers, drops anchor offshore for a while, then sails on. Click it for a line from the captain.
 * Plain browser script; attaches GW.PirateVisit. Load after js/pirate-isle.js (the ship picture comes from GW.Pirate._art.shipA) and
 * js/island-art.js. Fails soft: no ship picture, no visit.
 *
 *   GW.PirateVisit.install(scene, { getTime, onInfo })
 *   GW.PirateVisit.update(time, delta)     every frame
 *   GW.PirateVisit.state()                 { phase: 'away'|'sailing'|'anchored'|'leaving', gx, gy, visible }
 *   GW.PirateVisit.start()                 start a pass now (tests / the lead's debug)
 * The ship travels along gx at gy = LANE_GY (beyond the south harbour lanes at gy 34.6 / 36.6), on the water plane 28 px below the
 * ground, and is hidden while any isle, the Rimeveil or an interior is on screen.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var V = (GW.PirateVisit = GW.PirateVisit || {});
  var LANE_GY = 39.2, FROM = -12, TO = 56, ANCHOR_GX = 24, SPEED = 0.8, ANCHOR_MS = 45000, WATER_DROP = 28;
  var FIRST_MS = 70000, GAP_MS = [240000, 420000];                     // a game day is 120 s: the first pass after about half a day, then every 2-3.5 days
  var LINES = [
    'Captain Roarick bellows from the rail: "AHOY, Griffinwood! Fear not! We come only for your finest tea!"',
    'From the Purring Tempest: "BEHOLD! The terror of seven seas and one rather large pond!" A smaller voice: "Captain, the pond is behind us."',
    'The captain waves a knitted scarf like a battle flag: "Next time, I shall bring biscuits!"',
    'A parrot in spectacles shouts the ship\'s accounts across the water. Nobody asked.',
    'The captain roars. It is a friendly roar. Mostly a yawn, actually.'
  ];
  var S = null;
  function safe(tag, fn, d) { try { return fn(); } catch (e) { if (root.console) console.warn('[GW.PirateVisit] ' + tag, e && e.message); return d; } }
  function iso(gx, gy) { return GW.iso ? GW.iso(gx, gy) : { x: (gx - gy) * 32, y: (gx + gy) * 16 }; }
  function away() {
    return !!((GW.Island && GW.Island.active && GW.Island.active()) || (GW.Rim && GW.Rim.active && GW.Rim.active()) || (GW.Pirate && GW.Pirate.active && GW.Pirate.active()) || (GW.Cay && GW.Cay.active && GW.Cay.active()) || (GW.Forest && GW.Forest.active && GW.Forest.active()) || (GW.Garden && GW.Garden.active && GW.Garden.active()) || (GW.Orchard && GW.Orchard.active && GW.Orchard.active()) ||
      (GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()));
  }

  function build() {
    var sc = S.scene, art = GW.Pirate && GW.Pirate._art && GW.Pirate._art.shipA ? safe('art', function () { return GW.Pirate._art.shipA(); }, null) : null;
    if (!art) return false;
    var key = 'pir-visit-ship';
    if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, art.c); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
    S.ship = sc.add.image(0, 0, key).setOrigin(art.ax / art.c.width, art.ay / art.c.height).setScale(1.6).setVisible(false);
    if (art.glow) { var gk = key + '-g'; if (!sc.textures.exists(gk)) sc.textures.addCanvas(gk, art.glow); S.glow = sc.add.image(0, 0, gk).setOrigin(art.ax / art.c.width, art.ay / art.c.height).setScale(1.6).setBlendMode((root.Phaser && Phaser.BlendModes && Phaser.BlendModes.ADD) || 1).setVisible(false); }
    // a wake of foam behind the stern
    var wc = document.createElement('canvas'); wc.width = 60; wc.height = 14; var g = wc.getContext('2d');
    for (var i = 0; i < 60; i++) { var k = i / 60; if ((i * 7) % 3) { g.fillStyle = 'rgba(244,251,255,' + (0.9 * (1 - k)).toFixed(2) + ')'; g.fillRect(i, 7 - Math.round(k * 5 * ((i % 2) ? 1 : -1)), 1, 1); } }
    if (!sc.textures.exists('pir-visit-wake')) sc.textures.addCanvas('pir-visit-wake', wc);
    S.wake = sc.add.image(0, 0, 'pir-visit-wake').setOrigin(1, 0.5).setScale(2).setVisible(false).setRotation(Math.atan2(16, 32));
    safe('hit', function () {
      S.ship.setInteractive({ pixelPerfect: false, useHandCursor: true });
      S.ship.on('pointerup', function (p) {
        if (!S.visible || away()) return;
        if (p && S.down && Math.hypot(p.x - S.down.x, p.y - S.down.y) > 10) return;
        S.n = (S.n || 0) + 1;
        var line = LINES[(S.n - 1) % LINES.length];
        if (S.opts.onInfo) safe('info', function () { S.opts.onInfo({ id: 'purring-tempest', name: 'The Purring Tempest', role: 'Captain Roarick\'s ship, out at sea', activity: S.phase === 'anchored' ? 'Riding at anchor offshore' : 'Sailing past Griffinwood', line: line }); });
        say(line);
      });
    });
    if (sc.input && sc.input.on) sc.input.on('pointerdown', function (p) { S.down = { x: p.x, y: p.y }; });
    return true;
  }
  function say(text) {
    var sc = S.scene; if (!sc.add || !sc.add.text) return;
    if (S.tip) safe('tip', function () { S.tip.destroy(); });
    var t = sc.add.text(S.ship.x, S.ship.y - 230, text, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f7f1e3', backgroundColor: '#2b2140', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 260 } }).setOrigin(0.5, 1).setDepth(950020);
    S.tip = t;
    if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 4200, duration: 700, onComplete: function () { safe('d', function () { t.destroy(); }); if (S.tip === t) S.tip = null; } });
  }
  function nightK() { var t = S.getTime(); t = ((t % 1) + 1) % 1; var n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t); return Math.max(0, Math.min(1, (n - 0.5) / 0.4)); }

  V.install = function (scene, opts) {
    if (S) return V;
    S = { scene: scene, opts: opts || {}, phase: 'away', gx: FROM, wait: FIRST_MS, visible: false, built: false };
    S.getTime = typeof S.opts.getTime === 'function' ? S.opts.getTime : function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    return V;
  };
  V.start = function () { if (!S) return false; S.phase = 'sailing'; S.gx = FROM; S.wait = 0; return true; };
  V.state = function () { return S ? { phase: S.phase, gx: S.gx, gy: LANE_GY, visible: S.visible } : null; };
  V.update = function (time, delta) {
    if (!S) return;
    if (!S.built) { S.built = true; if (!safe('build', build, false)) { S.dead = true; } }
    if (S.dead) return;
    var dt = Math.min(250, delta || 16);
    if (S.phase === 'away') { S.wait -= dt; if (S.wait <= 0) { S.phase = 'sailing'; S.gx = FROM; } }
    else if (S.phase === 'sailing') { S.gx += SPEED * dt / 1000; if (S.gx >= ANCHOR_GX) { S.phase = 'anchored'; S.wait = ANCHOR_MS; } }
    else if (S.phase === 'anchored') { S.wait -= dt; if (S.wait <= 0) S.phase = 'leaving'; }
    else if (S.phase === 'leaving') { S.gx += SPEED * dt / 1000; if (S.gx >= TO) { S.phase = 'away'; S.wait = GAP_MS[0] + Math.random() * (GAP_MS[1] - GAP_MS[0]); } }
    var show = S.phase !== 'away' && !away();
    S.visible = show;
    var p = iso(S.gx, LANE_GY), bob = Math.round(Math.sin(time * 0.0012) * 1.5), d = (S.gx + LANE_GY) * 10 + 5;
    S.ship.setPosition(p.x, p.y + WATER_DROP + bob).setDepth(d).setVisible(show);
    if (S.glow) S.glow.setPosition(p.x, p.y + WATER_DROP + bob).setDepth(900050).setVisible(show).setAlpha(nightK() * 0.9);
    var moving = S.phase === 'sailing' || S.phase === 'leaving';
    S.wake.setPosition(p.x - 79, p.y + WATER_DROP - 36 + bob).setDepth(d - 1).setVisible(show && moving).setAlpha(0.5 + 0.3 * Math.sin(time * 0.004));
    if (S.tip) S.tip.setVisible(show);
  };
})();
