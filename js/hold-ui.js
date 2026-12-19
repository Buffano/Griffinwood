/* Griffinwood Village - js/hold-ui.js  (v39)  The way into the dwarf-hold
 * GW.Hold: admission to the hold (localStorage 'griffinwood-hold-v1'), the toll card, and the eggs it gives.
 *   Hold.admitted()      true once you have paid Brannoc's toll
 *   Hold.hasLantern()    true once you have found the Warm Lantern (Falling Star clue 'warm-lantern')
 *   Hold.toll(onDone)    shows the toll card: a song, a riddle, or a compliment. Every choice gets you in; each has its own line.
 *                        onDone(kind, line) is called when you are admitted ('song' | 'riddle' | 'compliment').
 *   Hold.reset()         forget admission (used by tests)
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var KEY = 'griffinwood-hold-v1';
  function safe(f) { try { return f(); } catch (e) { return null; } }
  function load() { return safe(function () { return JSON.parse(root.localStorage.getItem(KEY) || '{}'); }) || {}; }
  function save(h) { safe(function () { root.localStorage.setItem(KEY, JSON.stringify(h)); }); }
  var H = GW.Hold = {};
  H.admitted = function () { return !!load().admitted; };
  H.admit = function (how) { var h = load(); h.admitted = true; h.how = how || h.how; save(h); };
  H.reset = function () { save({}); };
  // v40: the great stair down to the Forge Deeps, opened when Dorrit and Hamm agree (after the two Gate Hall clues)
  H.deepsOpen = function () { return !!load().deeps; };
  H.openDeeps = function () { var h = load(); h.deeps = true; save(h); };
  // v41: up the Old Flue (Ingrid lets you, after clues 8-10), the goat-cart (once you have reached the Star Chamber)
  H.canClimb = function () { return !!safe(function () { var M = GW.StarMystery; return M && M.has && M.has('humming-veins') && M.has('coal-bucket') && M.has('lullaby'); }); };
  H.summitOpen = function () { return !!load().summit; };
  H.openSummit = function () { var h = load(); h.summit = true; save(h); };
  H.visited = function () { return !!load().visited; };
  H.visit = function () { var h = load(); h.visited = true; save(h); };
  H.choice = function (title, body, buttons) { return card(title, body, buttons); };
  H.canAgree = function () { return !!safe(function () { var M = GW.StarMystery; return M && M.has && M.has('oldest-statue') && M.has('golden-fish'); }); };
  H.hasLantern = function () { return !!safe(function () { return GW.StarMystery && GW.StarMystery.has && GW.StarMystery.has('warm-lantern'); }); };
  var RIDDLES = [
    { q: 'I have roots that nobody sees, I am taller than trees, up, up I go, and yet I never grow. What am I?', a: ['A mountain', 'A beard', 'A dwarf'], r: 0 },
    { q: 'What gets bigger the more you take away from it?', a: ['A hole', 'A beard', 'A dinner'], r: 0 },
    { q: 'The more of me there is, the less you see. What am I?', a: ['Darkness', 'Beard', 'Fog of the bothy kettle'], r: 0 }
  ];
  H.RIDDLES = RIDDLES;
  var LINES = {
    song: 'You sing. You sing the only song you know all the words to, which is Ambrose\'s counting song, all forty verses. Brannoc Flintbeard winces through every one of them. At verse forty, he holds up a hand. "...That\'ll do," he says. "Never again." And he stands aside.',
    riddle: '"Hm." Brannoc looks at you with something that might, in better light, be respect. "Right answer." He stands aside. "Don\'t let it go to your head."',
    compliment: 'You tell Brannoc Flintbeard that he has a very fine beard. A long, long pause. The wind blows. A swift goes by. "...It IS a good beard," he says at last, quietly, and steps aside, and does not look at you, and is very slightly pink.'
  };
  H.LINES = LINES;
  function card(title, body, buttons) {
    return safe(function () {
      if (typeof document === 'undefined' || !document.body) return null;
      var old = document.getElementById('gw-toll'); if (old) old.parentNode.removeChild(old);
      var d = document.createElement('div'); d.id = 'gw-toll';
      d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9050;background:linear-gradient(#3a3f4a,#22262e);border:2px solid #c8a040;border-radius:12px;box-shadow:0 0 0 2px #14161a,0 6px 22px rgba(0,0,0,.5);padding:14px 16px;color:#f4ecd8;font:15px Georgia,serif;max-width:min(340px,86vw);text-align:center';
      d.innerHTML = '<div style="color:#f0c860;font-size:13px;letter-spacing:1px;margin-bottom:6px"></div><div class="q" style="margin-bottom:10px"></div><div class="a"></div>';
      d.firstChild.textContent = title; d.querySelector('.q').textContent = body;
      buttons.forEach(function (bt) {
        var b = document.createElement('button'); b.textContent = bt[0];
        b.style.cssText = 'display:block;width:100%;margin:6px 0;padding:10px;border-radius:8px;border:1px solid #c8a040;background:rgba(240,200,96,.1);color:#f4ecd8;font:15px Georgia,serif;cursor:pointer';
        b.addEventListener('click', function (e) { e.stopPropagation(); if (d.parentNode) d.parentNode.removeChild(d); safe(bt[1]); });
        d.querySelector('.a').appendChild(b);
      });
      ['pointerdown', 'pointerup', 'click', 'touchstart'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      document.body.appendChild(d); return d;
    });
  }
  var rn = 0;
  function riddle(onDone) {
    var R0 = RIDDLES[rn++ % RIDDLES.length];
    return card('\u2692 BRANNOC ASKS', R0.q, R0.a.map(function (txt, i) {
      return [txt, function () {
        if (i === R0.r) { H.admit('riddle'); onDone('riddle', LINES.riddle); return; }
        card('\u2692 BRANNOC', '"Wrong." He sighs, very deeply. "Here. Have another one."', [['Go on, then', function () { riddle(onDone); }]]);
      }];
    }));
  }
  H.toll = function (onDone) {
    onDone = onDone || function () { };
    return card('\u2692 THE TOLL OF THE HOLD', '"Nobody goes up without paying the toll," says Brannoc. "A song. A riddle. Or a compliment. Your choice. Choose wisely. Choose quickly. I\'ve been standing here since breakfast."', [
      ['Sing a song', function () { H.admit('song'); onDone('song', LINES.song); }],
      ['Answer a riddle', function () { riddle(onDone); }],
      ['Pay him a compliment', function () { H.admit('compliment'); onDone('compliment', LINES.compliment); }]
    ]);
  };
})();
