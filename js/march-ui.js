/* Griffinwood Village - js/march-ui.js  (v53)  The dragon arc's saved state
 * GW.March  has(k) / set(k) / reset(): flags in localStorage 'griffinwood-march-v1'
 *   awake, trowel, specs, scarf, packed (all three given), flown, cinder, pudding, tumble, friends, hollow
 * GW.March.STORY  the page "The Story So Far" in the journal: [{ k, t, l, h }]   GW.March.step()  the next thing to do, in a sentence
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), KEY = 'griffinwood-march-v1', MEM = {};
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return MEM; } }
  function save(h) { MEM = h; try { localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) { /* private mode */ } }
  var M = (GW.March = {
    has: function (k) { return !!load()[k]; },
    set: function (k) { var h = load(); if (h[k]) return false; h[k] = true; save(h); try { if (GW.Journal && GW.Journal.refresh) GW.Journal.refresh(); } catch (e) { /* closed */ } return true; },
    put: function (k, v) { var h = load(); h[k] = v; save(h); }, get: function (k) { return load()[k]; },      // v54: a value, not a flag (which lantern is yours)
    reset: function () { save({}); }
  });
  M.THINGS = ['trowel', 'specs', 'scarf'];
  M.found = function () { return M.THINGS.filter(M.has).length; };
  M.FRIENDS = ['cinder', 'pudding', 'tumble'];
  M.friends = function () { return M.FRIENDS.filter(M.has).length; };
  M.STORY = [
    { k: 'awake', t: 'Smudge Wakes Up', l: 'He sat up, he looked at you, and he came down off the roof. It is time he met the other dragons. All of them live a very long way off.', h: 'It has gone quiet on the blue cottage roof, by the east dock.' },
    { k: 'packed', t: 'What Mother Moss Couldn\u2019t Find', l: 'One trowel, one pair of traveling spectacles, one very large scarf. She could hardly leave you behind after that.', h: 'Mother Moss is trying to pack. Three of her things are not where she left them.' },
    { k: 'flown', t: 'It Was Never a Shawl', l: 'She was always this big. She had just been keeping it to herself, for the sake of the tulips.', h: 'Tell Mother Moss you are ready.' },
    { k: 'friends', t: 'Somebody His Own Size', l: 'Cinder, Pudding and Tumble. Smudge had never met another small dragon. He hid behind his mother for quite some time, and then he didn\u2019t.', h: 'There are three other baby dragons in the long grass of Embermarch. Smudge is too shy to say hello first.' },
    { k: 'hollow', t: 'Under the Wing', l: 'The hills of Embermarch are dragons. They were on their way to the red mountains, and lay down for a minute. That was some time ago. The Thimblings have kept breakfast warm.', h: 'Ask to be shown where small dragons sleep.' }
  ];
  // v54: up into the red mountains
  M.STORY.push(
    { k: 'road', t: 'Forty Years of Combing', l: 'It had all gone down the pipe. You pulled, Nib pulled, four small dragons pulled, and the little kettle by the signpost gave one whistle. The road is open.', h: 'Something is stuck in the pipe by the signpost, on the way to the red mountains.' },
    { k: 'springs', t: 'The Water Comes Back', l: 'A plug that was a hat, a pile that was a statement, and a sponge that had drunk a whole pool. The springs are running again. They are absolutely freezing.', h: 'Lanternfall is cold and dark. The hot springs above the town have stopped. Look at the three High Pools.' },
    { k: 'flame', t: 'Smudge\u2019s First Flame', l: 'He tried a smoke ring. He tried a bubble. He tried a very small spark that said \u201cpip\u201d. Then somebody opened the pepper.', h: 'The boiler under the bathhouse needs a dragon to light it. Smudge has never managed a flame. Old Cumin, at the market, sells something that makes everybody sneeze.' },
    { k: 'mylantern', t: 'One of Them Is Yours', l: 'There are a great many lanterns in Lanternfall, and Wick can tell you who every one of them belongs to.', h: 'The lanterns are lit. Wick, the lantern maker, has kept a hook free.' }
  );
  // v55: and home
  M.KEPT = ['k-chair', 'k-row', 'k-book', 'k-toy'];
  M.kept = function () { return M.KEPT.filter(M.has).length; };
  M.STORY.push(
    { k: 'bigmorrow', t: 'When We Fit', l: 'Rumble measured himself against a doorpost, and then against you, and said that he thought it was probably time. He only dropped you once, and only for a moment, and only on purpose.', h: 'The teenagers in Lanternfall say they are nearly big enough to go home. Ask Rumble about a lift.' },
    { k: 'kept', t: 'They Kept Her Place', l: 'A chair, pulled in, with the cushion plumped. A row that nobody had weeded. A book, open at her page. A small wooden dragon, dusted every Sunday.', h: 'Mother Moss is hiding in a teacup. She thinks they have forgotten her. There are four things she is sure they will have given away.' },
    { k: 'home', t: 'Will Be Back', l: 'She got out of the teacup, and she grew, and she grew. And somebody very large said \u201cMoss?\u201d', h: 'You have seen all four. Tell her.' },
    { k: 'visited', t: 'Tuck', l: 'Breathe in. Think of a flowerbed. Tuck. It is not as easy as it looks when you are the size of a church. But they have been practicing.', h: 'Look about the green, most days, around the middle of the day. Somebody may have come to see the tulips.' }
  );
  M.water = function (n) { return M.has('plug') && (n < 2 || (M.has('rocks') && (n < 3 || M.has('sponge')))); };      // is there water in the High Pools, pool 1, 2 or 3?
  M.PRIZES = ['pz-duck', 'pz-mask', 'pz-paper', 'pz-wind'];
  M.step = function () { var s = M.STORY.filter(function (q) { return !M.has(q.k); })[0]; return s ? s.h : 'And they all go home for supper. Which home depends on the day.'; };
})();
