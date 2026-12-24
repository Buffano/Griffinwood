/* Griffinwood Village - js/east-ui.js  (v48)  The Sunrise Isles: the arc's saved state and its mystery
 * GW.East         has(k) / set(k): flags in localStorage 'griffinwood-east-v1' (feather, sailed, home-<treasure>, door, hoard...); reset().
 * GW.EastMystery  "Why Only One?": twelve clue slots ('griffinwood-east-clues-v1'); the first three open in v48, the rest with the
 *   Windsteps and the Aerie. Same calls as GW.StarMystery (js/star-ui.js). The journal draws its page (js/journal.js, kind 'east').
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { if (root.console) console.warn('East:', e && e.message); return null; } }
  function store(KEY) { return { load: function () { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return MEM[KEY] || {}; } }, save: function (h) { MEM[KEY] = h; try { localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) { /* private mode */ } } }; }
  var MEM = {}, ST = store('griffinwood-east-v1'), CS = store('griffinwood-east-clues-v1');
  GW.East = {
    has: function (k) { return !!ST.load()[k]; },
    set: function (k) { var h = ST.load(); if (h[k]) return false; h[k] = true; ST.save(h); return true; },
    reset: function () { ST.save({}); }
  };
  var LATER = 'Somewhere further east, not yet reached.';
  var CLUES = [
    { id: 'swept-nests', open: 48, t: 'The Swept Nests', l: 'Every nest on Emberdown is empty, and every one is spotless: swept, straightened, the down plumped up. Nobody who leaves in a hurry stops to sweep. The griffins took their time.', h: 'Look closely at an empty nest on Emberdown.' },
    { id: 'two-marks', open: 48, t: 'Claws and Talons', l: 'Two rows of marks run along the wall of the old hoard, side by side: big slow claw marks, and quick neat talon marks, counting the same winters. For a long time, the dragons and the griffins both lived here.', h: 'Somebody was counting, on the wall of the dragons\' hoard.' },
    { id: 'all-face-east', open: 48, t: 'All Facing the Same Way', l: 'From the top of the crag you can see it: every nest on the island has been turned, very carefully, to face the green mountains out at sea. It must have taken weeks. It is the way you would leave a chair by a window.', h: 'Look down from the highest nest.' }
    , { id: 'going-up', open: 49, t: 'Up the Cloud Stairs', l: 'A hundred griffins, or nine, or three. Singing, or silent. A hundred years ago, or last week. Nobody in Highstring tells it the same way, except for one thing: when the griffins left, they went up the old stairs, into the cloud.', h: 'Three people in Highstring each remember the griffins differently. Hear all three.' },
    { id: 'claw-knot', open: 49, t: 'Not Finished Yet', l: 'The oldest kite in Highstring has a knot in its string that no paw could tie. It was tied with a claw. On the Windsteps, that knot is the one you leave in a piece of work you mean to come back to. It means: not finished yet.', h: 'The oldest kite in the village hangs on the teahouse wall. Look at its string.' },
    { id: 'looking-back', open: 49, t: 'The One Who Looked Back', l: 'All the dents in the Old Perch face up, to the clouds. All but one. The deepest dent of all faces west, over the sea, to Griffinwood. Somebody stopped here, over and over, to look back.', h: 'Across the second bridge from Highstring there is a flat stone. Sit on it.' }
    , { id: 'small-steps', open: 50, t: 'Stairs for Somebody Smaller', l: 'Beside every enormous griffin step on the High Steps is a small one, cut with talons, exactly the right height for a person. They were expecting somebody. They had guessed the size from memory.', h: 'On the High Steps, near the tower, look for some very small steps.' },
    { id: 'small-house', open: 50, t: 'Gentle Rain, at Night', l: 'The weather engine has one setting worn smoother than all the others. It is marked with a very small house with a castle behind it. It makes gentle rain, at night, over Griffinwood: the sort that is over by breakfast. Somebody used to choose it, over and over.', h: 'In the weather engine room, one dial is more worn than the rest.' },
    { id: 'one-set-west', open: 50, t: 'One Set Goes West', l: 'The great hall at the top of the tower is thick with dust, and there are fresh marks in it. Many sets of feet come and go toward the highest peak. Only one goes the other way: west, over the edge, to Griffinwood.', h: 'Climb to the broken top of the tower, and look at the dust.' }
    , { id: 'spring-morning', open: 51, t: 'A Spring Morning', l: 'In the Hall of the Rota hangs a very old painting: the founders, climbing up out of a green hill into the light. On every hill around them sit griffins, watching over them, and trying not to be frightening.', h: 'In the great hall at the Aerie, look at the painting.' },
    { id: 'aurelias-list', open: 51, t: 'Safe, Safe, Safe', l: 'Aurelia, the eldest griffin, has a list of every family that founded Griffinwood. She ticked them off, one by one, when they were settled. Every name has a tick. One has three.', h: 'Ask the eldest griffin to read you her list, right to the end.' },
    { id: 'kept-chair', open: 51, t: 'One Small Chair', l: 'In a hall where everything is griffin-sized, there is one small chair. It has been dusted every day since the founders came up into the light, in case anybody from Griffinwood ever climbed all the way up to say hello.', h: 'By the fire in the great hall, there is something exactly your size.' }
  ];
  for (var i = 13; i <= 12; i++) CLUES.push({ id: 'east-' + i });
  var M = GW.EastMystery = { CLUES: CLUES };
  M.has = function (id) { return !!CS.load()[id]; };
  M.clue = function (id) {
    var c = CLUES.filter(function (x) { return x.id === id && x.t; })[0]; if (!c) return false;
    var h = CS.load(); if (h[id]) return false; h[id] = true; CS.save(h);
    safe(function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); });
    safe(function () { toast('A clue: ' + c.t); });
    safe(function () { if (GW.Journal && GW.Journal.refresh) GW.Journal.refresh(); });
    return true;
  };
  M.list = function () { var h = CS.load(); return CLUES.map(function (c) { return { id: c.id, t: c.t || '', l: c.l || '', h: c.h || LATER, found: !!h[c.id], open: !!c.t }; }); };
  M.count = function () { var h = CS.load(); return CLUES.filter(function (c) { return h[c.id]; }).length; };
  M.reset = function () { CS.save({}); };
  function toast(text) {
    if (typeof document === 'undefined' || !document.body) return;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:9060;padding:10px 16px;border-radius:10px;background:linear-gradient(#a8506a,#6a3a5a);border:2px solid #f4c86a;color:#fff4e4;font:15px Georgia,serif;box-shadow:0 4px 16px rgba(0,0,0,.45);opacity:0;transition:opacity .4s;pointer-events:none;max-width:86vw;text-align:center';
    d.textContent = '\u2600 ' + text; document.body.appendChild(d);
    setTimeout(function () { d.style.opacity = '1'; }, 20);
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 500); }, 3200);
  }
})();
