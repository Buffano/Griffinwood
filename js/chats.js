/* Griffinwood Village - js/chats.js  (v52)  What the villagers talk about
 * js/activities.js asks for a chat whenever two villagers have found each other: GW.Chats.pick(archA, archB) -> { id, lines, first }.
 * `first` is which of the two (0 = whoever got there first) says line one; after that they take turns.
 * A chat about something you have done only turns up once you have done it. News nobody has talked about yet comes first; after that it is
 * mixed in with everything else. What has been said is kept in localStorage 'griffinwood-chats-v1' (not touched by resetting the eggs).
 *   who: [a, b] the archetypes (activities.js ROUTINE) who say the odd and the even lines; null = anybody.
 *   GW.Chats.LIST, GW.Chats.open() (ids that could come up now), GW.Chats.news() (open and not yet heard), GW.Chats.reset()
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), KEY = 'griffinwood-chats-v1', MEM = {};
  function safe(f, d) { try { var v = f(); return v == null ? d : v; } catch (e) { return d; } }
  function ls(k) { return safe(function () { return root.localStorage.getItem(k); }, null); }
  // ---- what you have done
  var DID = {
    bagending: function () { return GW.Home && GW.Home.all(); },      // v56
    mosshome: function () { return GW.March && GW.March.has('home'); },      // v55
    flame: function () { return GW.March && GW.March.has('flame') && GW.March.has('flown'); }, pzmask: function () { return GW.March && GW.March.has('pz-mask'); }, pzduck: function () { return GW.March && GW.March.has('pz-duck'); },      // v54
    smudge: function () { return GW.March && GW.March.has('awake'); }, flown: function () { return GW.March && GW.March.has('flown'); }, smudgefriends: function () { return GW.March && GW.March.has('friends'); },      // v53
    any: function () { return true; },
    xmas: function () { return safe(function () { return GW.Christmas.on(); }, false); },      // v52.1
    velm: function () { return safe(function () { return GW.Mystery.count() > 0; }, false); },
    dry: function () { return ls('griffinwood-finale-v1') === 'seen'; },
    star: function () { return safe(function () { return GW.StarHome.done(); }, false); },
    lamps: function () { return safe(function () { return GW.Under.flag('lit'); }, false); },
    fountain: function () { return safe(function () { return GW.Under.flag('finale'); }, false); },
    rail: function () { return safe(function () { return GW.Under.flag('wheel'); }, false); },
    boat: function () { return !!boat(); },
    kite: function () { return safe(function () { return GW.Kite.flying(); }, false); },
    wind: function () { return safe(function () { return GW.East.has('wind'); }, false); },
    mizzle: function () { return safe(function () { return GW.East.has('mizzle'); }, false); },
    end: function () { return safe(function () { return GW.East.has('end'); }, false); }
  };
  function boat() { return safe(function () { return GW.Sail.name(); }, ''); }
  function shape() { return safe(function () { return ({ diamond: 'diamond', fish: 'fish', moon: 'moon', teapot: 'teapot' })[GW.Kite.get().shape]; }, 'kite'); }

  var C = GW.Chats = {};
  C.LIST = [
    // ---- always
    { id: 'tulips', did: 'any', who: [null, null], L: ['Did the tulips bloom?', 'Every last one!', 'The bees will be happy.', 'They already are.'] },
    { id: 'koi', did: 'any', who: [null, null], L: ['Seen the koi today?', 'Fat as dumplings.', 'Feed them less, then.', 'Never!'] },
    { id: 'tune', did: 'any', who: [null, null], L: ['Heard the new tune?', 'Hummed it all day.', 'It is stuck in my head.', 'Mine too.'] },
    { id: 'frog', did: 'any', who: [null, null], L: ['Rain tomorrow?', 'The frog says so.', 'The frog is never wrong.', 'Wise frog.'] },
    // ---- Christmas (only in winter, 1 December to 6 January)
    { id: 'xmas-star', did: 'xmas', who: ['keeper', null], L: ['The star on the tree is straight.', 'It leans a little to the left.', 'It is straight.', 'It is very nice, Piet.', '...I will get the ladder.'] },
    { id: 'xmas-gift', did: 'xmas', who: ['child', null], L: ['I know what I am getting.', 'Have you been peeking?', 'No. I shook it.', 'And what is it?', 'It rattles, so it is a cat.'] },
    { id: 'xmas-bun', did: 'xmas', who: ['baker', null], L: ['Forty puddings since breakfast.', 'You must be tired.', 'I am mostly raisins.', 'Merry Christmas, Odette.', 'Merry Christmas! Have a pudding.'] },
    { id: 'xmas-hat', did: 'xmas', who: [null, null], L: ['Who put the hat on the dragon?', 'Nobody will say.', 'Did he wake up?', 'He smiled, I think.', 'Merry Christmas, Smudge.'] },
    // ---- Velmarrow and the rain
    { id: 'rain-shops', did: 'velm', who: [null, null], L: ['They say it rains in Velmarrow every day.', 'On purpose!', 'Who would do it on purpose?', 'Somebody with a lot of umbrellas to sell.', '...That is quite clever.'] },
    { id: 'rain-hobb', did: 'velm', who: ['fisher', null], L: ['A whole city, all canals.', 'You would like that, Hobb.', 'Too many fish.', 'How can there be too many fish?', 'They would start talking to me.'] },
    { id: 'rain-kept', did: 'dry', who: ['scholar', null], L: ['The Duchess kept that promise three hundred years.', 'Which promise?', 'The rain. It was never bad weather at all.', 'I forgot to post a letter this morning.', 'Perhaps do not tell her.'] },
    // ---- the falling star
    { id: 'star-wave', did: 'star', who: ['child', null], L: ['The star winked at me last night.', 'Stars twinkle, Nell.', 'It winked. I winked back.', 'And then?', 'It did it AGAIN.'] },
    { id: 'star-ilo', did: 'star', who: ['scholar', null], L: ['There is one star more than in my book.', 'Is the book wrong?', 'No. The sky is new.', 'So what will you do?', 'I drew it in. With a small smile.'] },
    { id: 'star-lamp', did: 'star', who: ['keeper', null], L: ['Lit forty lamps last night. Looked up.', 'And?', 'Somebody had lit another one.', 'Were you cross?', 'It was very neat work.'] },
    // ---- the lamps under the town, the founders, the railway
    { id: 'under-lamps', did: 'lamps', who: ['keeper', null], L: ['There are lamps under the town.', 'Under it? Who lights them?', 'They are lit now, that is the main thing.', 'You want to go down and check the wicks.', 'I have been down twice.'] },
    { id: 'under-warm', did: 'lamps', who: [null, null], L: ['My kitchen floor is warm.', 'Mine too! Since last week.', 'Somebody is home, down there.', 'Should we knock?', 'I did. Somebody knocked back.'] },
    { id: 'fountain-door', did: 'fountain', who: [null, null], L: ['Did you know the fountain is a door?', 'I have leaned on that for thirty years.', 'You have been leaning on a door.', 'No wonder I felt welcome.'] },
    { id: 'mole-sky', did: 'fountain', who: ['child', null], L: ['Nutmeg says the sky is too big.', 'Too big for what?', 'She does not know where to put it.', 'What did you tell her?', 'You just leave it where it is.'] },
    { id: 'rail-time', did: 'rail', who: [null, null], L: ['Is the mole train on time?', 'It says ABOUT NOW.', 'It said that yesterday.', 'And it came!', '...Best railway I have ever used.'] },
    { id: 'rail-flour', did: 'rail', who: ['baker', null], L: ['The old mill is turning again.', 'I can smell it from here.', 'Warm flour, up through the grating.', 'What will you make?', 'Something with a mole on it.'] },
    // ---- your boat and your kite
    { id: 'boat-name', did: 'boat', who: [null, null], L: ['Have you seen the boat on the east dock?', function () { return 'The ' + boat().replace(/^The /, '') + '?'; }, 'Is that its NAME?', 'It is painted on the side.', 'I thought it was a warning.'] },
    { id: 'boat-hobb', did: 'boat', who: ['fisher', null], L: [function () { return '"' + boat() + '." On a boat.'; }, 'You do not approve?', 'My boat is called Boat.', 'That is not very romantic.', 'She has never complained.'] },
    { id: 'kite-shape', did: 'kite', who: [null, null], L: [function () { return 'There is a ' + shape() + ' in the sky.'; }, 'By the dock? It is a kite.', 'I know. I took my hat off to it.', 'Why?', 'It looked important.'] },
    { id: 'kite-corin', did: 'kite', who: ['bard', null], L: ['The kite string hums when the wind is right.', 'Is it a good note?', 'A G. A bit flat.', 'Can you tune a kite?', 'I shouted at it. It helped.'] },
    // ---- the wind, and Mizzle's weather
    { id: 'wash-wind', did: 'wind', who: ['gardener', null], L: ['There is a new wind in the mornings.', 'It smells of tea.', 'It dried my sheets in ten minutes.', 'That is a very good wind.', 'I left it a biscuit.'] },
    { id: 'rain-warned', did: 'mizzle', who: ['gardener', null], L: ['Somebody up there does the weather.', 'Up where?', 'On a cloud. By HAND.', 'Then ask for sun on Thursday.', 'I did. I got a note back.', 'What did it say?', '"HELLO."'] },
    { id: 'hello-back', did: 'mizzle', who: ['baker', null], L: ['It snowed on one side of the street today.', 'Only one side?', 'My side. Just enough to look nice.', 'Somebody likes you.', 'I put a bun on the roof.'] },
    // ---- the griffins
    { id: 'griffin-new', did: 'end', who: [null, null], L: ['That is not Old Thane on the statue.', 'It is Tuesday.', 'What does Tuesday have to do with it?', 'They take turns now. There is a rota.', 'About time he had a sit down.'] },
    { id: 'griffin-bun', did: 'end', who: ['baker', null], L: ['One of the griffins breathed in.', 'They do that.', 'Outside my window. For ten minutes.', 'What did you do?', 'Made cinnamon. Obviously.'] },
    { id: 'griffin-biscuit', did: 'end', who: ['child', null], L: ['Do griffins like biscuits?', 'I expect so. What sort?', 'I gave one a round one.', 'Did it say thank you?', 'It gave me half back.'] },
    { id: 'griffin-tower', did: 'end', who: ['knight', null], L: ['There is a small griffin in the tower.', 'Is that allowed?', 'He has a suitcase.', 'Then he must be allowed.', 'He saluted me. With the wrong foot.'] },
    { id: 'eggs-emberdown', did: 'end', who: [null, null], L: ['There are eggs in the old nests again.', 'Out on Emberdown? Really?', 'Real ones. Speckled.', 'Who is minding them?', 'Everybody, by the sound of it.'] },
    { id: 'smudge-down', did: 'smudge', who: [null, null], L: ['Smudge is on the ground!', 'What, all of him?', 'He walked past the bakery. He looked in.', 'Did he like it?', 'He has gone round to look in again.'] },
    { id: 'moss-flew', did: 'flown', who: [null, null], L: ['I always said that shawl was a funny shape.', 'You never said that.', 'I thought it, very loudly.', 'She went over my chimney. She said excuse me.'] },
    { id: 'smudge-friends', did: 'smudgefriends', who: [null, null], L: ['Smudge has made friends.', 'Small ones?', 'Dragon ones. Three of them. Far away.', 'He has been doing smoke rings all morning, in threes.', 'I wondered what that was for.'] },
    { id: 'lamp-smudge', did: 'flame', who: [null, null], L: ['The lamp by the blue cottage was lit when I got there.', 'Piet?', 'Smaller than Piet.', 'Greener?', 'Quite a lot greener.'] },
    { id: 'mask-statue', did: 'pzmask', who: [null, null], L: ['Somebody has put a mask on the griffin statue.', 'Which way round?', 'The right way.', 'Then it can stay.'] },
    { id: 'duck-fountain', did: 'pzduck', who: [null, null], L: ['There is a duck in the fountain.', 'There is always a duck in the fountain.', 'This one squeaks.', 'Have you been squeezing the ducks?'] },
    { id: 'hill-green', did: 'mosshome', who: [null, null], L: ['There was a hill on the green on Tuesday.', 'There is no hill on the green.', 'Not today.', 'I had my sandwiches on it. It said "You are welcome."'] },
    { id: 'pumpkins-all', did: 'mosshome', who: [null, null], L: ['Somebody has bought all the pumpkins.', 'All of them?', 'In one hand.', 'Then I hope that somebody is making soup.'] },
    { id: 'wave-back', did: 'mosshome', who: [null, null], L: ['I waved at a dragon this morning.', 'And?', 'It waved back. I had to hold on to the lamp post.', 'They are very well brought up.'] },
    { id: 'moss-proper', did: 'mosshome', who: [null, null], L: ['Mother Moss has been home.', 'I thought THIS was home.', 'She says it is. She says that one is too.', 'That sounds like a lot of washing.'] },
    { id: 'last-house', did: 'bagending', who: [null, null], L: ['There is a light on in the last house on the Quay.', 'There can not be. Nobody lives there.', 'Somebody does now.', 'Oh, good. I never liked it being dark.'] },
    { id: 'pink-roof', did: 'bagending', who: [null, null], L: ['Have you met the armchair?', 'I sat on him. He sighed.', 'A good sigh, or a bad sigh?', 'He asked when I was coming back.'] }
  ];

  function heard() { var h = MEM; try { h = JSON.parse(root.localStorage.getItem(KEY) || 'null') || MEM; } catch (e) { /* private mode */ } return h; }
  function hear(id) { var h = heard(); h[id] = 1; MEM = h; try { root.localStorage.setItem(KEY, JSON.stringify(h)); } catch (e) { /* kept for now */ } }
  C.reset = function () { MEM = {}; try { root.localStorage.removeItem(KEY); } catch (e) { /* nothing kept */ } };
  function on(c) { return !!safe(DID[c.did], false); }
  C.open = function () { return C.LIST.filter(on).map(function (c) { return c.id; }); };
  C.news = function () { var h = heard(); return C.LIST.filter(function (c) { return c.did !== 'any' && !h[c.id] && on(c); }).map(function (c) { return c.id; }); };
  // which of the pair can start this chat: 0, 1, or -1 for "not these two"
  function starter(c, a, b) {
    function fits(w, x) { return !w || w === x; }
    if (c.who[0] && c.who[0] === b && fits(c.who[1], a)) return 1;
    return fits(c.who[0], a) && fits(c.who[1], b) ? 0 : -1;
  }
  var last = [];
  C.pick = function (a, b, want) {
    var all = C.LIST.filter(function (c) { return (!want || c.id === want) && on(c) && starter(c, a, b) >= 0; }), h = heard();
    var fresh = all.filter(function (c) { return c.did !== 'any' && !h[c.id]; }), pool;
    if (fresh.length) {                                // news: something only one of these two would say, if there is any; the latest news first
      var own = fresh.filter(function (c) { return c.who[0]; }); pool = own.length ? own : fresh; var xm = pool.filter(function (c) { return c.did === 'xmas'; }); pool = [xm.length ? xm[0] : pool[pool.length - 1]];
    } else { pool = all.filter(function (c) { return last.indexOf(c.id) < 0; }); if (!pool.length) pool = all; }
    if (!pool.length) return null;
    var c = pool[Math.floor(Math.random() * pool.length)];
    last.push(c.id); if (last.length > 3) last.shift();
    if (c.did !== 'any') hear(c.id);
    return { id: c.id, first: starter(c, a, b), lines: c.L.map(function (l) { return typeof l === 'function' ? safe(l, '...') : l; }) };
  };
  C.gap = function (text) { return 1500 + text.length * 42; };      // how long a line is left alone before the next one (ms)
})();
