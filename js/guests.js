/* Griffinwood Village - js/guests.js  (v52)  Visitors from far away
 * Every other day, one of six people from your travels spends part of the day in the village: only somebody you have met, and never more than one.
 *   paprika  red panda, Highstring         from the east dock     the gap between the two lamp posts (egg guest-washing)
 *   tuppence mole, the tea burrow          up the well            the sky (egg guest-sky)
 *   hamm     dwarf, the Gate Hall          the side gate          the paving (egg guest-paving)
 *   morel    mushroom, the caverns         up the well            one sentence (egg guest-sentence)
 *   mabel    umbrella maker, Velmarrow     the West Gate          no rain (egg guest-umbrella)
 *   mizzle   snowy owl, the High Steps     straight down          a cloud, from underneath (egg guest-cloud)
 * They walk in, stop at their own small thing (tap them there for the egg), have a word with a villager
 * (`who`, with a chat of their own; or `any`body, if that one is indoors), and go home.
 * One drawing: each wears exactly the picture they wear at home (the map's own frame function or look). Nobody is in two places: a visit
 * only happens while you are in the village. Leave for any other map and it is over, so they are at home if that is where you are going.
 *   GW.Guests.install(scene, { getTime, onEgg, onInfo, onSight })  update(time, delta)  list()  active()
 *   GW.Guests.met(name)  called by every map and room when you tap somebody       GW.Guests.can()  the ids that could come
 *   GW.Guests.come(id)   now (tests and the preview)                              GW.Guests.frame(id, anim, dir, f)  -> { c, ax, ay }
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {}), KEY = 'griffinwood-guests-v1', MEM = { met: {}, last: '' }, SPEED = 1.9;
  function safe(f, d) { try { var v = f(); return v == null ? d : v; } catch (e) { if (root.console) console.warn('Guests:', e && e.message); return d; } }
  function load() { var s = MEM; try { s = JSON.parse(root.localStorage.getItem(KEY) || 'null') || MEM; } catch (e) { /* private mode */ } s.met = s.met || {}; return s; }
  function save(s) { MEM = s; try { root.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* kept for now */ } }
  function eggs() { return safe(function () { return JSON.parse(root.localStorage.getItem('griffinwood-eggs-v1') || '[]'); }, []); }
  function east(k) { return !!(GW.East && GW.East.has(k)); }
  function under(k) { return !!(GW.Under && GW.Under.flag && GW.Under.flag(k)); }

  // Before v52 nobody wrote down who you had met, so `old` is what proves it in a game that was already going.
  var G = GW.Guests = {};
  G.WHO = {
    paprika: {
      name: 'Paprika', role: 'Keeper of the washing lines, Highstring (red panda folk)', old: function () { return east('wind'); },
      look: function () { return GW.WindArt.LOOKS.paprika; }, from: [37, 14], spot: [20, 10], face: 'right', talk: [16, 17], who: 'gardener', egg: 'guest-washing', doing: 'Looking at the gap between two lamp posts',
      hello: 'It\'s so FLAT here!', bye: 'Must run. It\'s a drying day.',
      walk: ['"I came on the morning wind. Mostly on purpose."', '"Where do you all keep your washing? Is it a secret?"'],
      moment: ['Paprika looks at one lamp post. Then at the other. Then at the empty air between them. "That," she says, "is the best gap I have ever seen. And there is NOTHING HANGING IN IT."', '"I brought a peg," says Paprika. "Just the one. In case."'],
      chat: [[1, 'You\'re the one with the good sheets.'], [0, 'You noticed my sheets?'], [1, 'From the AIR.'], [0, 'I only had one line up.'], [1, 'It was beautifully done.']],
      any: [[1, 'Where\'s your washing?'], [0, 'At home?'], [1, 'INDOORS?'], [0, 'On a chair, mostly.'], [1, 'I need to sit down.']]
    },
    tuppence: {
      name: 'Tuppence Delve', role: 'Keeper of the tea burrow (mole)', old: function () { return under('finale') || eggs().indexOf('extra-cup') >= 0; },
      set: function () { return GW.UnderArt.mole(tup()); }, from: [10, 11], spot: [15, 15], face: 'right', talk: [13, 7], who: 'baker', egg: 'guest-sky', doing: 'Looking up',
      hello: 'Oh! It\'s very bright up here.', bye: 'I left the kettle on, dear.',
      walk: ['"Nutmeg said there was a sky. I said, I\'ll believe it when I see it."', '"I never leave the burrow, dear. This is me, never leaving it."'],
      moment: ['Tuppence takes off her spectacles, cleans them, puts them back on and looks up again. It is still there. "Well," she says. "She was right. I shall have to tell her she was right."', '"It goes all the way over," says Tuppence. "Who dusts it?"'],
      chat: [[1, 'Is that toast I can smell?'], [0, 'It\'s bread. It\'s not toast yet.'], [1, 'It could be, dear.'], [0, 'How dark do you like it?'], [1, 'Very.']],
      any: [[1, 'You\'re very tall, dear. Do you bump your head?'], [0, 'On what?'], [1, 'Well, quite. There\'s nothing up there!'], [0, 'Do you like it?'], [1, 'I\'d put a shelf in.']]
    },
    hamm: {
      name: 'Hamm Stonebuckle', role: 'Gatekeeper of the hold (dwarf)', old: function () { return !!(GW.Hold && GW.Hold.admitted && GW.Hold.admitted()); },
      set: function () { return GW.HoldArt.dwarf(GW.HoldArt.FOLK.hamm); }, from: [16, 1], spot: [20, 7], face: 'down', talk: [20, 5], who: 'knight', egg: 'guest-paving', doing: 'Inspecting the paving',
      hello: 'Hmph. So this is outdoors.', bye: 'Dorrit will be talking to herself by now.',
      walk: ['"I\'m not on holiday. Dorrit says I\'m on holiday. I\'m not."', '"Too much sky. Not enough ceiling. Nice people."'],
      moment: ['Hamm knocks on a paving stone with one knuckle, and listens. He tries the next one. "Dorrit would say this is good paving," he says. "She\'d be wrong." He pats it. "It\'s VERY good paving. I shan\'t tell her."', '"That one\'s loose," says Hamm, and stands on it until it isn\'t.'],
      chat: [[1, 'You guard a gate?'], [0, 'A castle. Mostly the front.'], [1, 'Who do you argue with?'], [0, 'Nobody.'], [1, 'NOBODY? You poor lad.']],
      any: [[1, 'Who laid this paving?'], [0, 'It has always been here.'], [1, 'Paving doesn\'t just happen.'], [0, 'Is something wrong with it?'], [1, 'No. That\'s what worries me.']]
    },
    morel: {
      name: 'Elder Morel', role: 'Eldest of the mushroom folk', old: function () { return under('hall') || eggs().indexOf('bigcap-shuffles') >= 0; },
      set: function () { return GW.UnderArt.shroom({ cap: 'red', old: true }); }, from: [10, 11], spot: [16, 17], face: 'right', talk: [16, 17], who: 'scholar', egg: 'guest-sentence', doing: 'Saying something', slow: 0.8,
      hello: '...Ah.', bye: '...Good... night.',
      walk: ['"...Good..." says Elder Morel. You wait. "...morning," he says. It is well past noon.', 'Elder Morel is walking. It is hard to be sure, but he was further back a moment ago.'],
      moment: ['"...I... have come... to say..." You wait. A cloud goes over. A cat walks past, twice. "...that it is... very... nice." He looks delighted. He has been working on that one since spring.', '"...Very..." says Elder Morel. You decide to come back for the rest.'],
      chat: [[0, 'Elder! What brings you up?'], [1, '...'], [0, 'Take your time.'], [1, '...Thank you.'], [0, 'I enjoyed that very much.']],
      any: [[0, 'Are you a visitor, or a mushroom?'], [1, '...'], [0, 'Both?'], [1, '...Both.'], [0, 'Lovely. Stay as long as you like.']]
    },
    mabel: {
      name: 'Mabel Gamp', role: 'Umbrella maker, Velmarrow', old: function () { return !!(GW.Mystery && GW.Mystery.count && GW.Mystery.count() >= 5); },
      look: function () { return GW.OldQ.LOOKS.mabel; }, from: [1, 19], spot: [16, 21], face: 'down', talk: [24, 22], who: 'fisher', egg: 'guest-umbrella', doing: 'Holding her hand out, waiting',
      hello: 'It\'s stopped! ...Has it stopped?', bye: 'I\'m drying out. I\'d better get back.',
      walk: ['Mabel Gamp leaves a small wet footprint at every step. She has been on dry land for an hour.', '"I brought forty umbrellas," says Mabel. "I\'ve sold one. To a man who thought it was a hat."'],
      moment: ['Mabel holds out her hand, palm up. Nothing lands in it. She waits. Still nothing. "How do you know when to go INDOORS?" she whispers.', 'A single drop falls off a gutter onto Mabel\'s hand. She closes her fingers round it and smiles for some time.'],
      chat: [[1, 'You\'re wet. Good. I like you.'], [0, 'I fell in. Twice.'], [1, 'Umbrella?'], [0, 'For falling in?'], [1, 'I make one for that.']],
      any: [[1, 'Aren\'t you worried? With no umbrella?'], [0, 'It is not raining.'], [1, 'Yet.'], [0, 'There are no clouds.'], [1, 'That\'s how it gets you.']]
    },
    mizzle: {
      name: 'Mizzle', role: 'Weather-keeper of the High Steps', old: function () { return east('mizzle') || east('gold'); },
      set: function () { return GW.HighArt.mizzle(); }, from: [24, 15], drop: true, spot: [24, 15], face: 'down', talk: [15, 16], who: 'child', egg: 'guest-cloud', doing: 'Looking at a cloud from underneath',
      hello: 'HELLO! Hello! HELLO!', bye: 'I\'ll wave! Look up! I\'ll WAVE!',
      walk: ['"It\'s my DAY OFF! I\'ve never had one! What do you DO on them?"', '"Hello!" says Mizzle, to you. "Hello!" to the fountain. "Hello!" to a bench.'],
      moment: ['Mizzle has her head tipped right back. "I made that one," she says, pointing a wing at a small round cloud. "I\'ve only ever seen the TOP of it." She is quiet, for once. "It\'s got a lovely underneath."', '"Are they always this far UP?" says Mizzle.'],
      chat: [[1, 'HELLO! You\'re small! I\'m round!'], [0, 'Are you a SNOWBALL?'], [1, 'NO! But I can MAKE one!'], [0, '...Can you make one NOW?'], [1, 'Give me till Thursday!']],
      any: [[1, 'HELLO! I do your WEATHER!'], [0, 'That was you? All of it?'], [1, 'Even the drizzle!'], [0, 'Tuesday was very nice.'], [1, 'I was PROUD of Tuesday!']]
    }
  };
  G.IDS = Object.keys(G.WHO);
  function tup() { return (GW.UnderFolk && GW.UnderFolk['u-tuppence']) || {}; }      // written down by her own room (js/interior-under.js)

  // ------------------------------------------------------------------ who you have met
  G.met = function (name) { var s = load(); G.IDS.forEach(function (id) { if (G.WHO[id].name === name && !s.met[id]) { s.met[id] = 1; save(s); } }); };
  G.can = function () { var s = load(); return G.IDS.filter(function (id) { return s.met[id] || safe(G.WHO[id].old, false); }); };
  G.reset = function () { MEM = { met: {}, last: '' }; try { root.localStorage.removeItem(KEY); } catch (e) { /* nothing kept */ } };
  function next() {                                    // whoever's small thing you have not seen yet, then taking turns
    var can = G.can(), s = load(), f = eggs(); if (!can.length) return null;
    var i = G.IDS.indexOf(s.last), order = G.IDS.slice(i + 1).concat(G.IDS.slice(0, i + 1)).filter(function (id) { return can.indexOf(id) >= 0; });
    return order.filter(function (id) { return f.indexOf(G.WHO[id].egg) < 0; })[0] || order[0];
  }

  // ------------------------------------------------------------------ the picture: the one they wear at home
  var cut = {};
  G.frame = function (id, anim, dir, f) {
    var W = G.WHO[id];
    if (W.look) { var d = cut[id] || (cut[id] = GW.RoadTrip.roomPerson(W.look)); return d(anim === 'talk' ? 'idle' : anim, dir, f); }
    var F = W.set().frames, set = anim === 'walk' ? F.walk : anim === 'talk' ? F.talk : F.idle; return set[f % set.length];
  };
  function flips(id) { return !G.WHO[id].look; }       // creature pictures face one way and are turned round; people have all four sides

  // ------------------------------------------------------------------ a visit
  var S = null, keys = {};
  function home() { return !away(); }                  // you are in the village (or in one of its rooms)
  function away() { return ['Island', 'Rim', 'Pirate', 'Cay', 'North', 'Forest', 'Garden', 'Orchard', 'Road'].concat(Object.keys((GW.RoadTrip && GW.RoadTrip.maps) || {})).some(function (k) { var M = GW[k]; return !!(M && M.active && M.active()); }); }
  function busy() {                                    // somebody else's day
    return safe(function () { return (GW.Visitors && GW.Visitors.list && GW.Visitors.list().length) || (GW.DuchessVisit && GW.DuchessVisit.list && GW.DuchessVisit.list().length) || (GW.PirateVisit && GW.PirateVisit.list && GW.PirateVisit.list().length) || (GW.Festival && GW.Festival.running && GW.Festival.running()); }, 0);
  }
  function T() { var t = safe(function () { return +S.o.getTime(); }, 0.4); return ((t % 1) + 1) % 1; }
  function cell(p) { return { gx: p[0], gy: p[1] }; }
  function way(a, b) { return safe(function () { return GW.Visitors.findPath({ gx: Math.round(a.gx), gy: Math.round(a.gy) }, b); }, null) || [b]; }
  function say(v, text) { safe(function () { GW.Visitors.say(v, text); }); }
  function faceOf(dx, dy) { return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up'); }
  G.install = function (scene, o) { S = { sc: scene, o: o || {}, v: null, day: -1 }; };
  G.active = function () { return !!(S && S.v); };
  G.list = function () { return S && S.v ? [{ id: S.v.id, name: S.v.W.name, role: S.v.W.role, activity: S.v.act, gx: S.v.gx, gy: S.v.gy, phase: S.v.phase }] : []; };
  G._v = function () { return S && S.v; };

  function texture(id, anim, dir, f) {
    var P = G.frame(id, anim, dir, f), k = 'guest-' + id + '-' + anim + '-' + (flips(id) ? '' : dir) + f, X = S.sc.textures;
    if (!P) return null;
    if (!X.exists(k)) { X.addCanvas(k, P.c); safe(function () { X.get(k).setFilter(root.Phaser.Textures.FilterMode.NEAREST); return 1; }); }
    keys[k] = 1; return { k: k, ox: P.ax / P.c.width, oy: P.ay / P.c.height, h: P.ay };
  }
  G.come = function (id) {
    if (!S || S.v || !G.WHO[id] || !home()) return false;
    var W = G.WHO[id], t0 = texture(id, 'idle', 'down', 0); if (!t0) return false;
    var v = S.v = { id: id, W: W, phase: 'in', gx: W.from[0], gy: W.from[1], face: 'down', anim: 'walk', t: 0, a: 0, up: W.drop ? 420 : 0, act: 'Arriving', n: 0, seen: 0, pts: W.drop ? [] : way(cell(W.from), cell(W.spot)).slice(1) };
    v.shadow = safe(function () { return S.sc.add.ellipse ? S.sc.add.ellipse(0, 0, 34, 12, 0x22143a, 0.35) : null; }, null);
    v.spr = S.sc.add.image(0, 0, t0.k).setOrigin(t0.ox, t0.oy).setScale(2).setAlpha(0);
    safe(function () {
      var w = v.spr.width || 26, h = v.spr.height || 36, R = root.Phaser && root.Phaser.Geom && root.Phaser.Geom.Rectangle;
      if (R && R.Contains) v.spr.setInteractive({ hitArea: new R(-4, -3, w + 8, h + 5), hitAreaCallback: R.Contains, useHandCursor: true }); else v.spr.setInteractive({ useHandCursor: true });
      v.spr.on('pointerup', function (p) { if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || S.sc.wasDragged) return; G.tap(); }); return 1;
    });
    var s = load(); s.last = id; save(s); say(v, W.hello); return true;
  };
  // tapping them: at their own small thing it is the egg
  G.tap = function () {
    var v = S && S.v; if (!v) return false; var W = v.W, at = v.phase === 'moment', L = at ? W.moment : W.walk, k = at ? (v.mn = (v.mn == null ? -1 : v.mn) + 1) : v.n++;
    v.hold = 7000;                                      // they wait while you read it
    var egg = at && k === 0; if (egg) safe(function () { S.o.onEgg(W.egg); return 1; });
    safe(function () { S.o.onInfo({ id: v.id, name: W.name, role: W.role, activity: v.act, text: L[k % L.length], egg: egg }); return 1; });
    return true;
  };
  function gone() {
    var v = S.v; if (!v) return; S.v = null; if (v.mate) safe(function () { v.mate.end(); return 1; });
    safe(function () { if (v.bubble) v.bubble.destroy(); v.spr.destroy(); if (v.shadow) v.shadow.destroy(); return 1; });
    Object.keys(keys).forEach(function (k) { safe(function () { S.sc.textures.remove(k); return 1; }); }); keys = {};
  }
  G.leave = gone;
  function walk(v, dt) {
    var st = SPEED * (v.W.slow || 1) * dt / 1000;
    while (st > 0 && v.pts.length) {
      var p = v.pts[0], dx = p.gx - v.gx, dy = p.gy - v.gy, d = Math.hypot(dx, dy); if (d > 1e-4) v.face = faceOf(dx, dy);
      if (d <= st) { v.gx = p.gx; v.gy = p.gy; v.pts.shift(); st -= d; } else { v.gx += dx / d * st; v.gy += dy / d * st; st = 0; }
    }
    return !v.pts.length;
  }
  function to(v, phase, act) { v.phase = phase; v.t = 0; v.act = act; }
  function off(v) { if (v.mate) { v.mate.end(); v.mate = null; } to(v, 'out', 'On the way home'); v.pts = v.W.drop ? [] : way(v, cell(v.W.from)).slice(1); say(v, v.W.bye); }
  function step(v, dt, time) {
    var W = v.W, late = T() > 0.86 || T() < 0.2; v.t += dt; v.anim = 'idle';
    if (v.hold > 0 && v.phase !== 'in' && v.phase !== 'bye') { v.hold -= dt; v.t -= v.phase === 'moment' ? dt : 0; }
    else switch (v.phase) {
      case 'in':
        v.a = Math.min(1, v.t / 600);
        if (W.drop) { v.up = Math.max(0, 420 - v.t * 0.16); v.anim = v.up > 0 ? 'walk' : 'idle'; if (v.up <= 0) { to(v, 'moment', W.doing); v.face = W.face; } break; }
        v.anim = 'walk'; if (v.t > 1200) v.act = 'Having a look round'; if (walk(v, dt)) { to(v, 'moment', W.doing); v.face = W.face; } break;
      case 'moment':
        if (late) { off(v); break; }
        if (v.t > 15000) { to(v, 'over', 'Having a look round'); v.pts = way(v, cell(W.talk)).slice(1); } break;
      case 'over':
        v.anim = 'walk'; if (!walk(v, dt)) break; if (late) { off(v); break; }
        to(v, 'chat', 'Looking for somebody to talk to'); v.anim = 'idle'; v.li = 0; v.lt = 600; v.mate = safe(function () { return GW.Activities.meet(W.who, { gx: Math.round(v.gx), gy: Math.round(v.gy) }, W.name); }, null); v.lines = v.mate && v.mate.arch !== W.who ? W.any : W.chat; break;
      case 'chat':
        if (!v.mate || v.mate.over() || (!v.mate.here() && v.t > 16000)) { off(v); break; }
        if (!v.mate.here()) break;
        v.act = 'Talking to ' + v.mate.name; var q = v.mate.at(); v.face = faceOf(q.gx - v.gx, q.gy - v.gy); v.lt -= dt; if (v.lt > 0) break;
        if (v.li >= v.lines.length) { off(v); break; }
        var l = v.lines[v.li++]; if (l[0] === 1) { say(v, l[1]); v.tk = 1600; } else v.mate.say(l[1]); v.lt = GW.Chats ? GW.Chats.gap(l[1]) + 500 : 3200; break;
      case 'out':
        if (W.drop) { v.up += dt * 0.16; v.anim = 'walk'; v.a = Math.max(0, 1 - v.up / 420); if (v.up >= 420) return gone(); break; }
        v.anim = 'walk'; if (walk(v, dt)) to(v, 'bye', 'Going home'); break;
      case 'bye': v.a = Math.max(0, 1 - v.t / 600); if (v.t >= 600) return gone(); break;
    }
    if (v.tk > 0) { v.tk -= dt; if (v.anim === 'idle') v.anim = 'talk'; }
    var f = v.anim === 'walk' ? Math.floor(time / (flips(v.id) ? 170 : 100)) % (flips(v.id) ? 2 : 6) : v.anim === 'talk' ? Math.floor(time / 260) % 2 : [0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 2][Math.floor(time / 340) % 12] % (flips(v.id) ? 2 : 3);
    var tx = texture(v.id, v.anim, v.face, f), i = GW.iso(v.gx, v.gy), d = GW.depth(v.gx, v.gy);
    if (tx) { v.spr.setTexture(tx.k).setOrigin(tx.ox, tx.oy); if (flips(v.id)) v.spr.setFlipX(v.face === 'left' || v.face === 'down' && v.phase === 'over'); }
    v.spr.setPosition(Math.round(i.x), Math.round(i.y - v.up)).setDepth(d + 4 + (v.up > 0 ? 4000 : 0)).setAlpha(v.a);
    if (v.shadow && v.shadow.setPosition) v.shadow.setPosition(i.x, i.y).setDepth(d + 2).setAlpha(v.a * (v.up > 0 ? 0.35 : 0.8));
    if (v.bubble) { v.bubble.setPosition(i.x, i.y - v.up - (tx ? tx.h * 2 : 60) - 6); v.bubbleT -= dt; if (v.bubbleT < 500) v.bubble.setAlpha(Math.max(0, v.bubbleT / 500)); if (v.bubbleT <= 0) { v.bubble.destroy(); v.bubble = null; } }
  }
  G.update = function (time, delta) {
    if (!S) return;
    if (S.v) { if (!home() || (GW.Festival && GW.Festival.running && GW.Festival.running())) return gone(); step(S.v, Math.min(100, delta || 16), time); return; }
    var day = S.sc.dayCount | 0, t = T(); if (day === S.day || day % 2 || t < 0.29 || t > 0.46 || !home() || busy()) return;
    S.day = day; var id = next(); if (id) G.come(id);
  };
})();
