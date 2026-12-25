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
  M.step = function () { var s = M.STORY.filter(function (q) { return !M.has(q.k); })[0]; return s ? s.h : 'The road to the red mountains is shut, until the kettles boil.'; };
})();
