/* Griffinwood Village - js/star-ui.js  (v37)  The Falling Star: the mystery of the Road North
 * GW.StarMystery keeps the clues (localStorage 'griffinwood-star-v1') and shows a small slate-and-gold toast when one is found;
 * the journal draws its page ("The Falling Star", js/journal.js). Twelve slots; each opens with the version that adds it (open).
 * Fail soft: no storage or no DOM just means no saving or no toast.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('StarMystery:', e && e.message); return null; } }
  var KEY = 'griffinwood-star-v1';
  var CLUES = [
    { id: 'reflection', open: 37, t: 'The Reflection', l: 'Ferris Pike saw the falling star in Larch Lake before he saw it in the sky, which is backwards. At night its trail still shows in the water, long after the sky has cleared.', h: 'Ask the fisher on the jetty at Mossback Rise.' },
    { id: 'glowing-moss', open: 37, t: 'The Glowing Moss', l: 'One side of the Mossback\'s mossy back has glowed faintly ever since the night the star fell. The side that was facing the mountain.', h: 'Something big and shy lives in Larch Lake. Look at it when it surfaces.' },
    { id: 'warm-letters', open: 37, t: 'The Warm Letters', l: 'Tibbs rode under the star\'s trail on his evening round. His post bag has been warm on that side ever since. The letters inside are toasty.', h: 'Catch Tibbs on his evening post, north of the orchard.' },
    { id: 'scorch-mark', open: 38, t: 'The Scorch Mark', l: 'A long black streak is burned across the Corkscrew cliff, straight as a ruler, pointing up at the summit. Whatever made it was moving fast, and was very hot, and was going home.', h: 'Look at the cliff face at the Corkscrew, above the switchbacks.' },
    { id: 'warm-lantern', open: 38, t: 'The Warm Lantern', l: 'A small brass dwarf lantern, found in the Bellmeadow grass the morning after. There is no flame in it and nothing to burn, but it is warm, and it glows faintly gold. Ambrose says it is "too fancy" to be his.', h: 'The shepherd at Bellmeadow found something in the grass. It is in his bothy.' },
    { id: 'oldest-statue', open: 39, t: 'The Oldest Statue', l: 'The first ancestor of the hold, the oldest statue in the Gate Hall, holds a small carved star in its cupped hands. Whoever carved it, long ago, had seen a star like this before.', h: 'Look closely at the statues in the Gate Hall of the hold.' },
    { id: 'golden-fish', open: 39, t: 'The Golden Fish', l: 'The glowfish of the hold\'s underground lake have always glowed blue. Since the night the star came down, every one of them glows gold.', h: 'Look into the underground lake in the Gate Hall.' },
    { id: 'humming-veins', open: 40, t: 'The Humming Veins', l: 'Deep in the hold, the crystal veins hum, slow and even, in and out, like something breathing in its sleep. The hum is loudest by the Old Flue, a narrow stair that goes up toward the top of the mountain.', h: 'Listen to the crystal in the walls of the Forge Deeps.' },
    { id: 'coal-bucket', open: 40, t: 'The Coal Bucket', l: 'Every night, Ingrid the forge-master, who says the star is stealing her heat, carries a bucket of warm coals up the "disused" Old Flue, and comes back with it empty and a smile she pretends she has not got.', h: 'Watch the forge-master late at night, when the fires burn blue.' },
    { id: 'lullaby', open: 40, t: 'The Lullaby', l: 'Tamsa, the cook in the miners\' kitchen, hums a very old dwarf lullaby, "the one for the little light". It is written in the oldest recipe book in the hold, between the bread and the stew.', h: 'In the miners\' kitchen in the Forge Deeps, find the oldest book.' },
    { id: 'empty-place', open: 41, t: 'The Empty Place', l: 'On the oldest sky chart in the hold, every star has a name but one: an empty place, circled, labelled in old runes "AWAY (SLEEPING). IT WILL COME BACK. KEEP IT WARM." The night sky has exactly the same gap.', h: 'Look at the oldest chart in the observatory at the top of the mountain.' },
    { id: 'old-tapestry', open: 41, t: 'The Old Tapestry', l: 'The great tapestry in the high hall shows it all, long ago: a small star yawning across the sky, falling asleep into the mountain, the dwarves keeping it warm, and the dome opened so it could fly home. It has happened before. It always goes home.', h: 'Read the tapestry in the high hall at the top of the mountain.' }
  ];
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(h) { try { localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) { /* private mode */ } }
  var M = GW.StarMystery = { CLUES: CLUES, KEY: KEY };
  M.has = function (id) { return !!load()[id]; };
  M.clue = function (id) {
    var c = CLUES.filter(function (x) { return x.id === id && x.t; })[0]; if (!c) return false;
    var h = load(); if (h[id]) return false; h[id] = true; save(h);
    safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); });
    safe(function () { toast('A clue for the Falling Star: ' + c.t); });
    safe(function () { if (GW.Journal && GW.Journal.refresh) GW.Journal.refresh(); });
    return true;
  };
  M.list = function () { var h = load(); return CLUES.map(function (c) { return { id: c.id, t: c.t || '', l: c.l || '', h: c.h || '', found: !!h[c.id], open: !!c.t }; }); };
  M.count = function () { var h = load(); return CLUES.filter(function (c) { return h[c.id]; }).length; };
  M.reset = function () { save({}); };
  function toast(text) {
    if (typeof document === 'undefined' || !document.body) return;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:9060;padding:10px 16px;border-radius:10px;background:linear-gradient(#3a4256,#262c3c);border:2px solid #d8b450;color:#f2eedc;font:15px Georgia,serif;box-shadow:0 4px 16px rgba(0,0,0,.45);opacity:0;transition:opacity .4s;pointer-events:none;max-width:86vw;text-align:center';
    d.textContent = '\u2605 ' + text; document.body.appendChild(d);
    setTimeout(function () { d.style.opacity = '1'; }, 20);
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 500); }, 3200);
  }
})();
