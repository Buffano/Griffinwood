/* Griffinwood Village - villager life (v3, v4 dock fishing): routines, ambient critters, bubbles, clicks, camera focus.
 *
 * API:
 *   GW.Activities.start(scene, { world:{blocked, spots}, extraBlocked:["gx,gy"], characters, eggs,
 *                                onEgg(id), onInfo(info), getTime(), ambient:true })
 *   GW.Activities.update(time, delta)   call from the scene update loop
 *   GW.Activities.describe(id)          current activity text (character id or name)
 *   GW.Activities.list()                [{id, name, role, activity, x, y, gx, gy, hidden}]  (x, y in world px)
 *   GW.Activities.focus(id)             pan + zoom (about 2.6) to a villager and follow; returns info or null
 *   GW.Activities.unfocus()             stop following (dragging the map does this too)
 *   GW.Activities.setTime(t)            only used when no getTime is given
 *   GW.Activities.stats()               {villagers, acting, visible, critters:{kind:n}, focus, band, fishing:{at, state, dips, catches, last, cooldown}}
 *   GW.Activities.inHall()              ids of villagers inside the Wizard Hall now (they are hidden:true, "In the Castle Hall")
 *   GW.Activities.inLibrary()           ids inside the castle library now (hidden:true, "Reading in the Castle Library")
 *   GW.Activities.inRoyal()             ids on guard in the Royal Hall now (hidden:true, "On guard in the Royal Hall")
 *   GW.Activities.inBarracks()          v10: ids drilling recruits inside the barracks now (hidden:true, "Training recruits in the barracks")
 *   GW.Activities.festival(on)         v11: true = everyone gathers at the fountain (festival mode); false = back to routines. cheer(n), festivalOn()
 *   GW.Activities.CATCHES               [{id, name, kind, weight}]  the fishing catch table (read-only copy)
 *
 * v4 dock: if world.spots has `dock-fish` / `dock-view` on walkable cells, the fisher sits at the dock end with a
 * drawn rod, line and bobbing float (1.2 cells out, +gx), and villagers watch the boats from `dock-view` in the
 * afternoon and at dusk. Without them the fisher fishes the pond. Clicking the float or the fishing fisher reels in a
 * catch (bubble + onInfo({..., activity, catch:{id, name, kind, text, note}})), then a 6 s cooldown.
 *
 * v9 pier: if world.spots has `pier-south-fish` / `pier-south-view` (walkable cells) the fisher alternates between the east dock
 * and the south pier (float 1.3 cells out along the spot's `facing`, default down; stats().fishing.at === 'pier'), and boats are
 * watched from `pier-south-view` too. Missing spots are skipped.
 * v9 barracks: Ser Bram (knight) drills as a "guard in training" at the barracks door cell (world spot `barracks-door`, else
 * GW.Buildings.BARRACKS.cell, else (26,1)); a straw training dummy appears beside him and wobbles on every swing.
 *   GW.Activities.stats().drill -> {active, who, dummy:{x,y,visible,wobble}}
 * v10: his second drill of the morning / midday drill, when it starts between t 0.33 and 0.58, happens inside the
 * barracks (hidden, no dummy; inBarracks() lists him). Earlier and later drills stay outside with the dummy.
 * v10 bubbles: at most 3 villager bubbles at once (oldest replaced), overlapping ones lifted or dropped, and routine chatter
 * is muted for 2 s after a time jump (existing bubbles are cleared). Replies to the player's taps always show.
 *   GW.Activities.stats().bubbles -> {visible, quiet}
 *
 * Villagers are containers at scale-2 art with the origin at the feet; depth = GW.depth(px, py) + 4.
 * Fails soft: a missing spot, texture, anim, prop or Phaser feature is skipped or replaced, never thrown.
 */
(function () {
  'use strict';

  window.GW = window.GW || {};
  const GW = window.GW;

  const MAP_W = 40, MAP_H = 30, DAY_MS = 120000, DAY_START = 0.25;
  const SCALE = 2;                 // art pixel -> world px
  const SPEED = 2.1 / 1000;        // grid cells per ms
  const ACTOR_DZ = 4, UI_DEPTH = 950000, FOCUS_ZOOM = 2.6, DRAG_PX = 10;
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const BUBBLE_MAX = 3, QUIET_MS = 2000;   // v10: map-side bubble cap and the hush after a time jump
  const DIRS = ['down', 'up', 'left', 'right'];
  const FACE_VEC = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
  const FONT = 'Georgia, "Times New Roman", serif';
  const PARCH = { name: 'p', edge: '#6b4a2b', fill: '#f3e3bb', hi: '#fff6d8', lo: '#d9c08a', ink: '#4a2f1a' };
  const PLAQUE = { name: 'q', edge: '#22163a', fill: '#3d2a63', hi: '#5c4592', lo: '#2f2050', ink: '#f0c860' };

  const FALLBACK_CHARS = [
    { id: 'wanderer', name: 'Tamsin', hat: 0x5b3f8c, coat: 0x6f8f6a, skin: 0xf2c9a0, hair: 0xa0522d },
    { id: 'scholar', name: 'Brother Ilo', hat: 0x3c3a5c, coat: 0x4a4370, skin: 0xe6b98f, hair: 0xd8d8e0 },
    { id: 'gardener', name: 'Marjorie', hat: 0xd7b56d, coat: 0x8fb36b, skin: 0xc68a5c, hair: 0x3b2a1f },
    { id: 'lantern', name: 'Piet', hat: 0x8c3b3b, coat: 0x5d6b4f, skin: 0xf0cba8, hair: 0x6b6b72 },
    { id: 'child', name: 'Nell', hat: 0x3f8f8a, coat: 0xe6dcc4, skin: 0xf6d2b0, hair: 0xe0a040 },
    { id: 'bard', name: 'Corin', hat: 0x2f6b5a, coat: 0x7a4f8c, skin: 0x9a6a44, hair: 0x1f1a24 },
    { id: 'baker', name: 'Odette', hat: 0xf4efe2, coat: 0xc98a5a, skin: 0xf0c9a0, hair: 0x7a4a2a },
    { id: 'knight', name: 'Sir Alder', hat: 0x9aa6b4, coat: 0x5a6f9c, skin: 0xe2b58c, hair: 0x4a3222 },
    { id: 'apprentice', name: 'Pip', hat: 0x3a4f9c, coat: 0x4f66b8, skin: 0xf2d0aa, hair: 0xd0672f },
    { id: 'fisher', name: 'Wren', hat: 0xc9a85a, coat: 0x4f8f8a, skin: 0xb9855a, hair: 0x2a2420 },
  ];

  // Routine archetypes: [key, matcher on "id role style", default role].
  const ARCH = [
    ['apprentice', /apprent|mage|wizard|pointed|robe/, 'Apprentice mage'],
    ['knight', /knight|shield|guard/, 'Knight-errant'],
    ['baker', /bak|apron|cook/, 'Baker'],
    ['fisher', /fish|rod|angler/, 'Fisher'],
    ['witch', /witch|wander/, 'Wandering witch'],
    ['scholar', /scholar|hood|monk/, 'Cloaked scholar'],
    ['gardener', /garden|sun/, 'Sun-hat gardener'],
    ['keeper', /lantern|lamp|knit|keeper/, 'Lantern-keeper'],
    ['child', /child|kid|cap\b/, 'Cap-wearing child'],
    ['bard', /bard|lute|beret|minstrel/, 'Bard'],
  ];
  const BAND_KEYS = ['morning', 'midday', 'afternoon', 'dusk', 'night'];
  const BAND_FROM = [0.20, 0.42, 0.58, 0.70, 0.82];   // night runs 0.82 .. 1.20 (wraps past midnight)
  // Per archetype: one list of activity kinds per band, in BAND_KEYS order. Lists loop.
  const ROUTINE = {
    witch:      [['browse', 'wander', 'pet'], ['fountain', 'chat', 'koi'], ['chat', 'wander', 'read'], ['magic', 'wander'], ['stargaze', 'wander', 'fountain']],
    scholar:    [['read', 'wander'], ['read', 'chat'], ['chat', 'read'], ['read', 'wander'], ['stargaze', 'read']],
    gardener:   [['water', 'water', 'sweep'], ['water', 'chat', 'fountain'], ['chat', 'water'], ['water', 'wander'], ['fountain', 'chat', 'wander']],
    keeper:     [['sweep', 'wander'], ['sweep', 'chat'], ['chat', 'sweep'], ['lamp'], ['lamp', 'patrol']],
    child:      [['play', 'pet', 'play'], ['play', 'koi', 'fountain'], ['chat', 'play'], ['play', 'pet'], ['home']],
    bard:       [['lute', 'wander'], ['lute', 'chat'], ['chat', 'lute'], ['lute', 'fountain'], ['lute', 'stargaze']],
    baker:      [['market', 'sweep'], ['market', 'chat'], ['chat', 'market'], ['market', 'wander'], ['fountain', 'chat', 'wander']],
    knight:     [['drill', 'barracks', 'patrol'], ['patrol', 'barracks', 'chat'], ['drill', 'chat', 'patrol'], ['patrol'], ['patrol', 'stargaze']],
    apprentice: [['magic', 'read'], ['magic', 'chat'], ['chat', 'magic'], ['magic', 'lamp'], ['magic', 'stargaze']],
    fisher:     [['fish', 'fish', 'wander', 'fish'], ['fish', 'chat'], ['chat', 'fish'], ['fish', 'koi'], ['fountain', 'chat', 'fish']],
  };
  // v4: some villagers stroll down to the dock to watch the boats in the afternoon and at dusk.
  [['witch', 2, 1], ['child', 2, 1], ['scholar', 3, 1], ['baker', 3, 1], ['bard', 2, 2], ['gardener', 3, 1]]
    .forEach(r => ROUTINE[r[0]][r[1]].splice(r[2], 0, 'boats'));
  const HELLO = {
    witch: 'Well met, traveller!', scholar: 'Shh... oh! Hello.', gardener: 'Mind the tulips, dear.', keeper: 'Evening lamps are my job.',
    child: 'Hi! Wanna play?', bard: 'Any requests?', baker: 'Fresh buns today!', knight: 'The village is safe.',
    apprentice: 'Watch this spell!', fisher: 'Quiet, they are biting.',
  };

  // label, anim, dur(ms), fx (repeats every `every` ms), lines, optional prop / dir / speed / perch / hide
  const ACTS = {
    sweep:    { label: 'Sweeping the plaza path', anim: 'sweep', prop: 'broom', dur: 8000, fx: 'dust', every: 900, lines: ['Swish, swish.', 'Mind the dust!'] },
    water:    { label: 'Watering the flower beds', anim: 'water', prop: 'watering-can', dur: 8000, fx: 'drops', every: 700, lines: ['Drink up, tulips.'] },
    read:     { label: 'Reading on a bench', anim: 'read', dur: 10000, perch: true, fx: 'star', every: 4200, lines: ['Chapter nine is wild.'] },
    fountain: { label: 'Sitting by the fountain', anim: 'sit', dur: 9000, fx: 'note', every: 3600, lines: ['Lovely water today.'] },
    koi:      { label: 'Feeding the koi', anim: 'wave', dur: 8000, fx: 'crumbs', every: 1500, lines: ['Here, fishy!'] },
    fish:     { label: 'Fishing at the pond', anim: 'sit', dir: 'down', dur: 11000, fx: 'bob', every: 1800, lines: ['Any moment now...', 'A nibble!'] },
    hall:     { label: 'Walking to the Castle Hall', anim: 'idle', dur: 1e9, hide: true, lines: [] },
    drill:    { label: 'Guard in training at the barracks', anim: 'wave', dir: 'right', dur: 14000, fx: 'clang', every: 1300, lines: ['Hup! Two! Three!', 'Again! Lower guard!', 'Sergeant says I swing like a duck.', 'Nearly had him that time.'] },
    boats:    { label: 'Watching the boats', anim: 'wave', dur: 12000, fx: 'heart', every: 3800, lines: ['Ahoy there!', 'Look at that sail!', 'Wave to the barge!'] },
    lamp:     { label: 'Lighting the lanterns', anim: 'wave', dur: 5000, fx: 'sparks', every: 800, lines: ['Let there be light.'] },
    stargaze: { label: 'Stargazing from the overlook', anim: 'idle', dir: 'up', dur: 11000, fx: 'star', every: 1700, lines: ['So many stars tonight.', 'A shooting star!'] },
    lute:     { label: 'Playing the lute at the harp stage', anim: 'wave', prop: 'lute', dur: 11000, fx: 'note', every: 800, lines: ['Tum-ta-tum...', 'Hear that one?'] },
    market:   { label: 'Selling bread at the market stall', anim: 'wave', dur: 9000, fx: 'star', every: 2400, lines: ['Fresh buns!', 'Still warm!'] },
    browse:   { label: 'Browsing the market stall', anim: 'idle', dur: 7000, fx: 'heart', every: 2600, lines: ['Three apples, please.'] },
    magic:    { label: 'Practising a spell', anim: 'wave', dur: 9000, fx: 'magic', every: 650, lines: ['Lumen... floreo!', 'It sparkled!'] },
    patrol:   { label: 'Patrolling the village', anim: 'idle', dur: 2200, lines: ['All quiet.'] },
    play:     { label: 'Chasing butterflies', anim: 'wave', dur: 2600, speed: 1.5, fx: 'heart', every: 1200, lines: ['Wheee!'] },
    pet:      { label: 'Petting a cat', anim: 'sit', dur: 6000, fx: 'heart', every: 1100, lines: ['Who is a good cat?'] },
    wander:   { label: 'Strolling the garden paths', anim: 'idle', dur: 1800, lines: [] },
    sit:      { label: 'Sitting on a bench', anim: 'sit', dur: 9000, perch: true, fx: 'note', every: 3600, lines: ['Ahh, a fine seat.'] },
    home:     { label: 'Asleep at home', anim: 'idle', dur: 600000, hide: true, lines: [] },
    chat:     { label: 'Chatting', anim: 'idle', dur: 9500, fx: 'note', every: 2400, lines: [] },
    // v11: Founders' Festival (js/festival.js): everyone gathers round the fountain and cheers
    festival: { label: "Celebrating at the Founders' Festival", anim: 'wave', dur: 6500, fx: 'star', every: 1500,
                lines: ['Hooray for Griffinwood!', 'Look at the lanterns!', 'What a night!', 'Did you see that one?', 'Cheers!', 'Ooooh, golden ones!'] },
  };
  const FEST_LINES = ['Hooray!', 'Cheers!', 'To Griffinwood!', 'Well said!', 'Hear, hear!', 'Huzzah!'];
  const TALKS = [
    ['Did the tulips bloom?', 'Every last one!', 'The bees will be happy.', 'They already are.'],
    ['Seen the koi today?', 'Fat as dumplings.', 'Feed them less, then.', 'Never!'],
    ['Heard the new tune?', 'Hummed it all day.', 'It is stuck in my head.', 'Mine too.'],
    ['Rain tomorrow?', 'The frog says so.', 'The frog is never wrong.', 'Wise frog.'],
  ];
  const CHAT_SPOTS = ['willow-seat', 'fountain-edge-s', 'lamp-2', 'market-stall', 'sweep-path-2', 'lantern-post'];
  const HOME = ['sweep-path-1', 'flowerbed-1', 'bench-1', 'fountain-edge-n', 'koi-pond', 'lamp-1', 'market-stall', 'lamp-2', 'willow-seat', 'lantern-post'];
  const PATROL = ['lamp-1', { gx: 20, gy: 2 }, 'lamp-2', 'sweep-path-2', 'lantern-post', 'sweep-path-1'];
  const READ_SPOTS = ['bench-1', 'bench-3', 'willow-seat', 'bench-2'];
  const MAGIC_SPOTS = ['willow-seat', 'fountain-edge-s', 'lantern-post'];

  // v6: set visits to the Wizard Hall through the left-wing castle door (gx=0 wall, gy 14). [from, to) day fractions.
  // v7: the scholar reads in the castle library (a room off the hall, same door) twice a day.
  const VISITS = [
    { arch: 'apprentice', w: [0.33, 0.42], room: 'hall' }, { arch: 'knight', w: [0.72, 0.80], room: 'hall' },
    { arch: 'scholar', w: [0.42, 0.55], room: 'library' }, { arch: 'scholar', w: [0.60, 0.66], room: 'library' },
    // v8: royal guard duty through the main gate (front wing, gx 20 on the gy=0 wall)
    { arch: 'knight', w: [0.50, 0.58], room: 'royal', spot: 'royal-door', cell: { gx: 20, gy: 1 }, facing: 'up' },
  ];
  const ROOM_IN = { hall: 'In the Castle Hall', library: 'Reading in the Castle Library', royal: 'On guard in the Royal Hall' };
  const ROOM_GO = { hall: 'Walking to the Castle Hall', library: 'Walking to the Castle Library', royal: 'Heading to the Royal Hall' };
  const HALL_DOOR = { gx: 1, gy: 14 };
  // v10: Ser Bram's routine 'barracks' drill goes inside (hidden) when it starts in [from, to); outside otherwise.
  const DRILL_IN = [0.33, 0.58];

  let S = null;                   // module state, set by start()
  const warned = {};

  // ---------- small helpers ----------
  function warn(e) {
    const m = String((e && e.message) || e);
    if (!warned[m]) { warned[m] = 1; if (window.console) console.warn('[GW.Activities]', m); }
  }
  function safe(fn, dflt) { try { return fn(); } catch (e) { warn(e); return dflt; } }
  function iso(gx, gy) {
    if (typeof GW.iso === 'function') return GW.iso(gx, gy);
    return { x: (gx - gy) * 32, y: (gx + gy) * 16 };
  }
  function depthOf(gx, gy) { return typeof GW.depth === 'function' ? GW.depth(gx, gy) : (gx + gy) * 10; }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function css(n) { return '#' + ('000000' + (num(n, 0x888888) & 0xffffff).toString(16)).slice(-6); }
  function nightK(t) {            // 0 by day, 1 at night, short ramps at dusk and dawn
    if (t >= 0.84 || t < 0.16) return 1;
    if (t >= 0.76) return (t - 0.76) / 0.08;
    if (t < 0.22) return 1 - (t - 0.16) / 0.06;
    return 0;
  }

  // ---------- canvas art (drawn at art resolution, shown at scale 2, NEAREST) ----------
  function crisp(key) {
    try { S.scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); } catch (e) { /* optional */ }
  }
  function tex(key, w, h, paint) {
    try {
      const T = S.scene.textures;
      if (T.exists(key)) return key;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      paint(ctx, w, h);
      T.addCanvas(key, c);
      crisp(key);
      return key;
    } catch (e) { warn(e); return null; }
  }
  function pixTex(key, rows, pal) {
    const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
    return tex(key, w, rows.length, ctx => {
      rows.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) {
          const col = pal[r[x]];
          if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
        }
      });
    });
  }
  // Parchment panel: outline, 3 tones, speckle texture, clipped corners and an optional tail (adds 2 rows).
  function paintPanel(ctx, w, h, st, tail) {
    const bh = h - (tail ? 2 : 0);
    ctx.fillStyle = st.edge;
    ctx.fillRect(1, 0, w - 2, bh); ctx.fillRect(0, 1, w, bh - 2);
    ctx.fillStyle = st.fill; ctx.fillRect(1, 1, w - 2, bh - 2);
    ctx.fillStyle = st.hi; ctx.fillRect(2, 1, w - 4, 1); ctx.fillRect(1, 2, 1, bh - 4);
    ctx.fillStyle = st.lo; ctx.fillRect(2, bh - 2, w - 4, 1); ctx.fillRect(w - 2, 2, 1, bh - 4);
    for (let y = 2; y < bh - 2; y++) {
      for (let x = 2; x < w - 2; x++) if ((x * 7 + y * 13 + ((x * y) % 5)) % 17 === 0) ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = st.edge;
    ctx.fillRect(1, 1, 1, 1); ctx.fillRect(w - 2, 1, 1, 1); ctx.fillRect(1, bh - 2, 1, 1); ctx.fillRect(w - 2, bh - 2, 1, 1);
    if (!tail) return;
    const cx = w >> 1;
    ctx.fillStyle = st.fill; ctx.fillRect(cx - 2, bh - 1, 4, 1); ctx.fillRect(cx - 1, bh, 2, 1);
    ctx.fillStyle = st.lo; ctx.fillRect(cx, bh - 1, 2, 1); ctx.fillRect(cx, bh, 1, 1);
    ctx.fillStyle = st.edge;
    ctx.fillRect(cx - 2, bh, 1, 1); ctx.fillRect(cx + 1, bh, 1, 1); ctx.fillRect(cx - 1, bh + 1, 2, 1);
  }
  function paintShadow(ctx, w, h) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x + 0.5 - w / 2) / (w / 2), dy = (y + 0.5 - h / 2) / (h / 2), d = Math.sqrt(dx * dx + dy * dy);
        if (d >= 1) continue;
        ctx.fillStyle = 'rgba(24,14,36,' + (Math.pow(1 - d, 1.2) * 0.55).toFixed(3) + ')';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  // Stand-in villager, used only when the sprite sheet for a character is missing.
  function paintStandIn(ctx, w, h, ch) {
    const cx = w >> 1, O = '#2a1c2e', coat = css(ch.coat), hat = css(ch.hat), skin = css(ch.skin), hair = css(ch.hair);
    const parts = [
      [cx - 4, h - 7, 3, 6, '#4a3a34'], [cx + 1, h - 7, 3, 6, '#4a3a34'],
      [cx - 6, h - 18, 12, 12, coat], [cx - 8, h - 17, 2, 8, coat], [cx + 6, h - 17, 2, 8, coat],
      [cx - 6, h - 28, 12, 11, skin], [cx - 6, h - 29, 12, 3, hair],
      [cx - 8, h - 30, 16, 2, hat], [cx - 5, h - 33, 10, 3, hat], [cx - 2, h - 35, 5, 2, hat],
    ];
    ctx.fillStyle = O;
    parts.forEach(p => ctx.fillRect(p[0] - 1, p[1] - 1, p[2] + 2, p[3] + 2));
    parts.forEach(p => { ctx.fillStyle = p[4]; ctx.fillRect(p[0], p[1], p[2], p[3]); });
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(cx + 3, h - 18, 3, 12); ctx.fillRect(cx + 4, h - 26, 2, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(cx - 6, h - 18, 2, 10); ctx.fillRect(cx - 5, h - 33, 3, 1);
    ctx.fillStyle = O; ctx.fillRect(cx - 3, h - 23, 2, 2); ctx.fillRect(cx + 2, h - 23, 2, 2);
    ctx.fillStyle = '#e8b84a'; ctx.fillRect(cx - 1, h - 17, 2, 2);
  }
  // Tiny original stand-in critters (used only if GW.Sprites.makeProp has no such key) and emote icons.
  const K = '#2a1c2e';
  const PIX = {
    cat: [['.........a.a', 'a........aaa', 'a.......akak', '.a.aaaaaaaaa', '.aaaaaaaaaa.', '..abaaaaba..', '..a.a..a.a..'], { a: '#d98a3c', b: '#b56a28', k: K }],
    hen: [['......r..', '.....www.', 'w....wkwo', 'ww..wwww.', 'wwwwwwww.', '.wsswww..', '...o.o...'], { w: '#fbf6ea', s: '#d9cfb8', r: '#d4483a', o: '#e89a3a', k: K }],
    jelly: [['...gggg...', '.gghgggg..', '.ghggggggg', 'ggkgggkggg', 'gggggggggg', 'gggdddgggg', '.dddddddd.'], { g: '#7fd6c0', h: '#d8fff4', d: '#4fa894', k: K }],
    frog: [['.k....k.', 'gggggggg', 'ghgggggg', 'gdggggdg', 'g.d..d.g'], { g: '#6fae4a', h: '#b6e08a', d: '#3f7a30', k: K }],
    butterfly: [['pp...pp', 'pqp.pqp', '.ppkpp.', 'pp.k.pp'], { p: '#c88cf0', q: '#fff0a0', k: K }],
    koi: [['o..owoo...', 'ooowwoook.', 'o..owoo...'], { o: '#f08a3c', w: '#fbfbf5', k: K }],
    owl: [['.b.....b.', 'bbbbbbbbb', 'bwywbwywb', 'bwwwbwwwb', 'bbbbobbbb', '.bcbcbcb.', '.bbcbcbb.', '.bcbcbcb.', '..bbbbb..', '..o...o..'],
      { b: '#8a6a4a', w: '#fbf3df', y: '#f0c030', c: '#e6d2a8', o: '#e89a3a' }],
    firefly: [['..y..', '.yYy.', 'yYWYy', '.yYy.', '..y..'], { y: 'rgba(255,230,120,0.35)', Y: 'rgba(255,240,150,0.8)', W: '#fffbe0' }],
    note: [['..kkkkk', '..kyyyk', '..kkkyk', '..kykyk', '.kkykkk', 'kyykyyk', 'kyykyyk', '.kk.kk.'], { k: K, y: '#ffe27a' }],
    heart: [['.kk.kk.', 'krrkrrk', 'krwrrrk', '.krrrk.', '..krk..', '...k...'], { k: K, r: '#e8556a', w: '#ffd0d8' }],
    star: [['...k...', '..kyk..', 'kkkwkkk', 'kyywyyk', '.kywyk.', '.kykyk.', '.kk.kk.'], { k: K, y: '#ffd860', w: '#fffbe0' }],
    zzz: [['kkkk...', '..k....', '.k..kkk', 'kkkk.k.', '....kkk'], { k: '#f4ecd8' }],
    lute: [['...ww...', '...bb...', '...bb...', '...bb...', '..wwww..', '.wwkkww.', '.wwwwww.', '..wwww..'], { w: '#b7865a', b: '#5a3a20', k: K }],
  };
  function pixKey(name) { const d = PIX[name]; return d ? pixTex('gw-act-' + name, d[0], d[1]) : null; }

  // ---------- grid helpers ----------
  function isBlocked(gx, gy) { return !!(S && S.blocked && S.blocked.has(gx + ',' + gy)); }
  function isFree(gx, gy) { return gx >= 0 && gy >= 0 && gx < MAP_W && gy < MAP_H && !isBlocked(gx, gy); }
  function freeNear(cx, cy, ok) {
    cx = Math.round(cx); cy = Math.round(cy);
    for (let r = 0; r <= 14; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (isFree(cx + dx, cy + dy) && (!ok || ok(cx + dx, cy + dy))) return { gx: cx + dx, gy: cy + dy };
        }
      }
    }
    return { gx: clamp(cx, 0, MAP_W - 1), gy: clamp(cy, 0, MAP_H - 1) };
  }
  function spotOr(ref) {
    if (ref && typeof ref === 'object') return freeNear(num(ref.gx, 19), num(ref.gy, 15));
    const sp = S.spots[ref];
    if (sp && typeof sp.gx === 'number' && typeof sp.gy === 'number') {
      return { gx: Math.round(sp.gx), gy: Math.round(sp.gy), facing: sp.facing };
    }
    if (!S.fb[ref]) {             // missing spot: a stable free cell scattered around the plaza centre
      let hsh = 0;
      for (let i = 0; i < String(ref).length; i++) hsh = (hsh * 31 + String(ref).charCodeAt(i)) % 997;
      S.fb[ref] = freeNear(14 + (hsh % 12), 10 + ((hsh >> 3) % 10));
    }
    return S.fb[ref];
  }
  // A dock spot from world.spots, only if it is a real walkable cell (the dock may not be built yet).
  function dockSpot(name) {
    const sp = S.spots[name];
    if (!sp || typeof sp.gx !== 'number' || typeof sp.gy !== 'number') return null;
    const gx = Math.round(sp.gx), gy = Math.round(sp.gy);
    return isFree(gx, gy) ? { gx, gy, facing: sp.facing } : null;
  }
  // v9: where the guard in training stands: world spot `barracks-door`, else the cell in front of the barracks door.
  function drillSpot() {
    const sp = dockSpot('barracks-door');
    if (sp) return { gx: sp.gx, gy: sp.gy, facing: 'right' };
    const B = GW.Buildings && GW.Buildings.BARRACKS, c = (B && B.cell) || { gx: 26, gy: 1 };
    const f = isFree(c.gx, c.gy) ? { gx: c.gx, gy: c.gy } : freeNear(c.gx, c.gy);
    return { gx: f.gx, gy: f.gy, facing: 'right' };
  }
  // Door cell of a visit: the world spot (`hall-door`, `royal-door`) if given, else the cell in front of that door.
  function hallDoor(v) {
    const name = (v && v.spot) || 'hall-door', c = (v && v.cell) || HALL_DOOR;
    return dockSpot(name) || (isFree(c.gx, c.gy) ? { gx: c.gx, gy: c.gy } : freeNear(c.gx, c.gy));
  }
  // Due from (window start - walking time to the door) until the window ends, so they are inside for the window.
  function visitDue(a, v) {
    const w = v.w;
    if (S.t >= w[1] || S.t < w[0] - 0.2) return false;
    if (S.t >= w[0] || (a.cur && a.cur.visit === v)) return true;
    const d = hallDoor(v), n = Math.round(a.px) === d.gx && Math.round(a.py) === d.gy ? 0 : findPath({ gx: Math.round(a.px), gy: Math.round(a.py) }, d).length;
    return w[0] - S.t <= (n + 2) / SPEED * S.rate + 0.005;
  }
  // Starts, keeps or ends castle visits (hall or library). Not routine plans, so band changes leave them alone.
  function tickHall(a) {
    if (S.fest) return;                       // v11: nobody goes indoors during the festival
    VISITS.forEach(v => {
      if (v.arch !== a.arch) return;
      a.visitDone = a.visitDone || new Set();
      const inIt = a.cur && a.cur.visit === v;
      if (!visitDue(a, v)) { a.visitDone.delete(v); if (inIt) { finish(a, a.cur); a.path = []; } return; }
      if (inIt || a.visitDone.has(v) || (a.cur && (a.cur.visit || a.cur.kind === 'guest'))) return;      // v52: a guest is worth being late for
      a.visitDone.add(v);
      if (a.cur) { showProp(a, null); finish(a, a.cur); }
      const d = hallDoor(v);
      enter(a, mkPlan('hall', { routine: false, visit: v, room: v.room, label: ROOM_GO[v.room], actLabel: ROOM_IN[v.room],
        spot: { gx: d.gx, gy: d.gy, facing: v.facing || 'left' }, goal: { gx: d.gx, gy: d.gy } }));
    });
  }
  function inRoom(room) { return S ? S.actors.filter(a => a.hidden && a.cur && a.cur.kind === 'hall' && a.cur.room === room).map(a => a.id) : []; }
  function inBarracks() { return S ? S.actors.filter(a => a.hidden && a.cur && a.cur.kind === 'drill' && a.cur.inside).map(a => a.id) : []; }
  function aheadOf(sp, k) {       // the cell a spot faces (flowerbed, pond...), k cells away
    const v = FACE_VEC[sp.facing] || [0, 1];
    return { gx: sp.gx + v[0] * k, gy: sp.gy + v[1] * k };
  }
  function pondCenter() {
    const p = S.layout.pond;
    if (p && typeof p.gx === 'number') return { gx: p.gx, gy: p.gy, rx: num(p.rx, 2.2), ry: num(p.ry, 1.6) };
    const c = aheadOf(spotOr('koi-pond'), 2);
    return { gx: c.gx, gy: c.gy, rx: 2, ry: 1.5 };
  }
  function fountainCenter() {
    const f = S.layout.fountain;
    if (f && typeof f.gx === 'number') return { gx: f.gx, gy: f.gy, r: num(f.r, 2.6) };
    const n = S.spots['fountain-edge-n'], s = S.spots['fountain-edge-s'];
    if (n && s) return { gx: (n.gx + s.gx) / 2, gy: (n.gy + s.gy) / 2, r: 2.6 };
    return { gx: 19, gy: 15, r: 2.6 };
  }
  function bedCell(i) {
    const b = Array.isArray(S.layout.beds) ? S.layout.beds[i] : null;
    if (b && typeof b.gx === 'number') return { gx: b.gx, gy: b.gy };
    return aheadOf(spotOr('flowerbed-' + (i + 1)), 1);
  }
  function dirOf(dx, dy) {        // walking: grid axis -> sprite direction
    if (!dx && !dy) return 'down';
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  }
  function faceDir(dx, dy) {      // facing a target: screen-space direction (same rule as world spots)
    const sx = dx - dy, sy = dx + dy;
    if (Math.abs(sx) >= Math.abs(sy)) return sx >= 0 ? 'right' : 'left';
    return sy >= 0 ? 'down' : 'up';
  }
  // Breadth-first search over the 4-connected grid. If the goal is blocked or unreachable,
  // the path leads to the reachable cell nearest the goal.
  function findPath(from, goal) {
    const W = MAP_W, H = MAP_H;
    const sx = clamp(from.gx, 0, W - 1), sy = clamp(from.gy, 0, H - 1);
    const gx = clamp(goal.gx, 0, W - 1), gy = clamp(goal.gy, 0, H - 1);
    if (sx === gx && sy === gy) return [];
    const prev = new Int32Array(W * H).fill(-2), q = new Int32Array(W * H);
    const s = sy * W + sx, g = gy * W + gx;
    prev[s] = -1;
    let h = 0, tl = 0, end = s, bestD = Math.abs(sx - gx) + Math.abs(sy - gy);
    q[tl++] = s;
    while (h < tl) {
      const c = q[h++];
      if (c === g) { end = g; break; }
      const cx = c % W, cy = (c - cx) / W, d = Math.abs(cx - gx) + Math.abs(cy - gy);
      if (d < bestD) { bestD = d; end = c; }
      for (let k = 0; k < 4; k++) {
        const nx = cx + NB[k][0], ny = cy + NB[k][1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (prev[n] !== -2 || isBlocked(nx, ny)) continue;
        prev[n] = c;
        q[tl++] = n;
      }
    }
    const out = [];
    for (let c = end; c !== s && c >= 0; c = prev[c]) out.push({ gx: c % W, gy: (c - (c % W)) / W });
    return out.reverse();
  }

  // ---------- schedule ----------
  function bandOf(t) {
    if (t < BAND_FROM[0]) return 4;
    let b = 0;
    for (let i = 0; i < BAND_FROM.length; i++) if (t >= BAND_FROM[i]) b = i;
    return b;
  }
  // Keeps villagers apart: nobody takes a cell that is claimed, or (unless `tight`, used by chat pairs)
  // one that touches a claimed cell, because sprites 48 px wide overlap on neighbouring cells.
  function claimCell(a, g, tight) {
    const one = (x, y) => { const o = S.claims[x + ',' + y]; return o !== undefined && o !== a.idx; };
    const taken = (x, y) => one(x, y) || (!tight && (one(x + 1, y) || one(x - 1, y) || one(x, y + 1) || one(x, y - 1)));
    let c = g;
    if (taken(g.gx, g.gy)) c = Object.assign({}, g, freeNear(g.gx, g.gy, (x, y) => !taken(x, y)));
    release(a);
    a.claim = c.gx + ',' + c.gy;
    S.claims[a.claim] = a.idx;
    return c;
  }
  function release(a) {
    if (a.claim && S.claims[a.claim] === a.idx) delete S.claims[a.claim];
    a.claim = null;
  }
  function wanderCell() {
    for (let k = 0; k < 8; k++) {
      const gx = Math.round(rnd(9, 30)), gy = Math.round(rnd(6, 24));
      if (isFree(gx, gy)) return { gx, gy };
    }
    return freeNear(19, 12);
  }
  function nearestCritter(kind, a) {
    let best = null, bd = Infinity;
    S.critters.forEach(c => {
      if (c.kind !== kind) return;
      const d = Math.hypot(c.px - a.px, c.py - a.py);
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  }
  function timed(lines, chance) {
    const out = [];
    (lines || []).forEach((s, k) => { if (Math.random() < chance) out.push({ t: 700 + k * 3200, text: s }); });
    return out;
  }
  function mkPlan(kind, o) {
    const d = ACTS[kind] || ACTS.wander;
    return Object.assign({
      kind, routine: true, band: S.band, goal: null, spot: null, label: d.label, anim: d.anim, dir: d.dir || null,
      prop: d.prop || null, fx: d.fx || null, every: d.every || 0, fxT: 0, fxAt: null, dur: d.dur, speed: d.speed || 1,
      perch: !!d.perch, hide: !!d.hide, lines: timed(d.lines, 0.6), phase: 'go', elapsed: 0, li: 0, waitT: 0,
      sess: null, slot: 0, pet: null, tight: false, cast: null,
    }, o || {});
  }
  function routinePlan(a, kind) {
    const i = a.idx + a.si;
    let ref = null, extra = null;
    switch (kind) {
      case 'sweep': ref = 'sweep-path-' + (1 + (i % 2)); break;
      case 'water': ref = 'flowerbed-' + (1 + (i % 3)); break;
      case 'read': ref = READ_SPOTS[i % READ_SPOTS.length]; break;
      case 'fountain': ref = i % 2 ? 'fountain-edge-s' : 'fountain-edge-n'; break;
      case 'boats': {
        const pv = a.si % 2 ? dockSpot('pier-south-view') : null, v = pv || dockSpot('dock-view'), o = v && S.claims[v.gx + ',' + v.gy];
        if (!v || (o !== undefined && o !== a.idx)) return routinePlan(a, 'wander');   // one watcher at a time
        return mkPlan('boats', { spot: v, goal: { gx: v.gx, gy: v.gy }, tight: true });
      }
      case 'koi': case 'fish': {
        const pk = kind === 'fish' && a.si % 2 ? dockSpot('pier-south-fish') : null;
        if (pk) return mkPlan('fish', { spot: pk, goal: { gx: pk.gx, gy: pk.gy }, tight: true, cast: 'pier', label: 'Fishing off the south pier', dur: 15000 });
        const dk = kind === 'fish' ? dockSpot('dock-fish') : null;
        if (dk) return mkPlan('fish', { spot: dk, goal: { gx: dk.gx, gy: dk.gy }, tight: true, cast: 'dock', label: 'Fishing off the dock', dur: 15000 });
        const pc = pondCenter();
        // the fisher alternates between the koi bank and the far bank so they are not rooted to one cell
        ref = kind === 'fish' && a.si % 2 ? { gx: pc.gx, gy: pc.gy - Math.ceil(pc.ry) - 1 } : 'koi-pond';
        extra = { fxAt: pc, cast: kind === 'fish' ? 'pond' : null };
        break;
      }
      case 'drill': case 'barracks': {
        const d = drillSpot();
        // v10: a 'barracks' drill from late morning through midday is inside (hidden), through the same door; else outside
        if (kind === 'barracks' && S.t >= DRILL_IN[0] && S.t < DRILL_IN[1]) return mkPlan('drill', { spot: d, goal: { gx: d.gx, gy: d.gy }, tight: true, inside: true, room: 'barracks',
          hide: true, label: 'Heading into the barracks', actLabel: 'Training recruits in the barracks', dur: 16000, every: 0, fx: null, lines: [] });
        // v17: outside, he drills a couple of cells off the door so he never hides the door tap (inside visits still go through the door cell)
        const dOut = freeNear(d.gx, d.gy, (x, y) => Math.hypot(x - d.gx, y - d.gy) >= 2.3), dd = { gx: dOut.gx, gy: dOut.gy, facing: d.facing };
        return mkPlan('drill', { spot: dd, goal: { gx: dd.gx, gy: dd.gy }, tight: true });
      }
      case 'lamp': ref = ['lamp-1', 'lamp-2', 'lantern-post'][a.si % 3]; break;
      case 'stargaze': ref = 'terrace-rail'; break;
      case 'lute': ref = 'stage-harp'; break;
      case 'market': case 'browse': ref = 'market-stall'; break;
      case 'magic': ref = MAGIC_SPOTS[i % MAGIC_SPOTS.length]; break;
      case 'patrol': ref = PATROL[a.si % PATROL.length]; break;
      case 'home': ref = { gx: 32, gy: 19 }; break;
      case 'pet': {
        const cat = nearestCritter('cat', a);
        if (!cat) return routinePlan(a, 'wander');
        ref = { gx: cat.px, gy: cat.py }; extra = { pet: cat };
        break;
      }
      case 'play': {
        const b = S.critters.filter(c => c.kind === 'butterfly' || c.kind === 'hen');
        const c = b.length ? b[Math.floor(Math.random() * b.length)] : null;
        ref = c ? { gx: c.px + rnd(-1.5, 1.5), gy: c.py + rnd(-1.5, 1.5) } : wanderCell();
        break;
      }
      default: kind = 'wander'; ref = wanderCell();
    }
    const spot = spotOr(ref);
    return mkPlan(kind, Object.assign({ spot, goal: { gx: spot.gx, gy: spot.gy } }, extra));
  }
  function chatPlan(a) {
    let s = S.chats.find(x => x.open && x.members.length === 1 && x.members[0] !== a.idx);
    if (!s) {
      const R = spotOr(CHAT_SPOTS[S.chatN % CHAT_SPOTS.length]);
      let other = null;
      // partner stands one screen-column over (64 px), so the pair faces each other without overlapping
      const side = [[1, -1], [-1, 1]].concat(NB);
      for (let k = 0; k < side.length && !other; k++) if (isFree(R.gx + side[k][0], R.gy + side[k][1])) other = { gx: R.gx + side[k][0], gy: R.gy + side[k][1] };
      s = { cells: [{ gx: R.gx, gy: R.gy }, other || freeNear(R.gx + 1, R.gy + 1)], members: [], ready: [false, false], open: true, dead: false, talk: TALKS[S.chatN % TALKS.length] };
      S.chatN++;
      S.chats.push(s);
    }
    const slot = s.members.length;
    s.members.push(a.idx);
    if (slot === 1) s.open = false;
    const lines = slot === 0 ? [{ t: 300, text: s.talk[0] }, { t: 4800, text: s.talk[2] }] : [{ t: 2500, text: s.talk[1] }, { t: 7000, text: s.talk[3] }];
    return mkPlan('chat', { goal: s.cells[slot], sess: s, slot, lines, label: 'Looking for someone to chat with' });
  }
  // v11: festival mode. Each villager keeps one standing cell on a ring round the fountain, facing it.
  function festCells() {
    const c = fountainCenter(), R = c.r + 1.5, out = [];
    for (let k = 0; k < 20 && out.length < 12; k++) {
      const ang = Math.PI * 2 * k / 20 + 0.4;
      const g = freeNear(c.gx + Math.cos(ang) * R, c.gy + Math.sin(ang) * R);
      if (Math.hypot(g.gx - c.gx, g.gy - c.gy) < c.r + 0.6) continue;
      if (!out.some(o => o.gx === g.gx && o.gy === g.gy)) out.push(g);
    }
    return out.length ? out : [freeNear(c.gx, c.gy + 4)];
  }
  function festPlan(a) {
    const cells = S.fest.cells, g = cells[a.idx % cells.length], c = fountainCenter(), even = (a.si + a.idx) % 2 === 0;
    return mkPlan('festival', { goal: { gx: g.gx, gy: g.gy }, spot: g, fxAt: { gx: c.gx, gy: c.gy }, tight: false,
      anim: even ? 'wave' : 'idle', fx: even ? 'star' : 'heart', dur: 5500 + (a.idx % 4) * 900 });
  }
  function nextPlan(a) {
    if (S.fest) return festPlan(a);
    const lists = ROUTINE[a.arch] || ROUTINE.witch, list = lists[S.band] || lists[0];
    let kind = list[a.si % list.length];
    // a new band restarts the list: do not repeat what was just done (a bard rooted to the stage for 30 s)
    if (kind === a.lastKind && list.length > 1 && list[(a.si + 1) % list.length] !== kind) { a.si += 1; kind = list[a.si % list.length]; }
    return kind === 'chat' ? chatPlan(a) : routinePlan(a, kind);
  }

  // ---------- plan runner ----------
  function partnerOf(p) { return p.sess && p.sess.members.length === 2 ? S.actors[p.sess.members[1 - p.slot]] : null; }
  function enter(a, p) {
    a.cur = p;
    a.activity = p.label;
    p.phase = 'go';
    if (!p.goal) { a.path = []; return; }
    if (p.visit) release(a);                              // castle visits share the door cell: no claim
    else p.goal = claimCell(a, p.goal, !!p.sess || p.tight);   // dock cells are side by side: only exact cells clash
    const cell = { gx: Math.round(a.px), gy: Math.round(a.py) };
    a.path = findPath(cell, p.goal);
    const last = a.path.length ? a.path[a.path.length - 1] : cell;
    // A seat (bench cell) is usually blocked: walk next to it, then hop on.
    if (p.perch && isBlocked(p.goal.gx, p.goal.gy) && Math.abs(last.gx - p.goal.gx) + Math.abs(last.gy - p.goal.gy) === 1) {
      a.path.push({ gx: p.goal.gx, gy: p.goal.gy });
    }
  }
  function gateOpen(p) { return !p.sess || (p.sess.members.length === 2 && p.sess.ready[0] && p.sess.ready[1]); }
  function arrive(a, p) {
    if (p.dir) a.dir = p.dir;
    else if (p.fxAt) a.dir = faceDir(p.fxAt.gx - a.px, p.fxAt.gy - a.py);
    else if (p.spot && DIRS.indexOf(p.spot.facing) >= 0) a.dir = p.spot.facing;
    if (p.sess) p.sess.ready[p.slot] = true;
    if (!gateOpen(p)) { p.phase = 'wait'; p.waitT = 9000; return; }
    startAct(a, p);
  }
  function startAct(a, p) {
    p.phase = 'act';
    p.elapsed = 0; p.li = 0; p.fxT = p.every ? p.every * 0.6 : 0;
    if (p.actLabel) p.label = p.actLabel;
    const o = partnerOf(p);
    if (o) { a.dir = faceDir(o.px - a.px, o.py - a.py); p.label = 'Chatting with ' + o.name; }
    if (p.sess && o) chooseTalk(p);
    if (p.pet) { p.pet.hold = p.dur; a.dir = faceDir(p.pet.px - a.px, p.pet.py - a.py); }
    a.activity = p.label;
    showProp(a, p.prop && (p.prop === 'lute' || !hasAnim(a, p.anim)) ? p.prop : null);
    if (p.hide) setHidden(a, true);
  }
  // v52: once both are here, pick something for these two to talk about (js/chats.js); without it, the short chat from chatPlan stands
  function chooseTalk(p) {
    const ss = p.sess;
    if (ss.told === undefined) ss.told = (GW.Chats && safe(() => GW.Chats.pick(S.actors[ss.members[0]].arch, S.actors[ss.members[1]].arch, ss.want))) || null;
    const T = ss.told; if (!T) return;
    let t = 400; p.lines = [];
    T.lines.forEach((text, k) => { if ((k + T.first) % 2 === p.slot) p.lines.push({ t, text }); t += GW.Chats.gap(text); });
    p.dur = t + 900; ss.id = T.id;
  }
  // v52: a guest (js/guests.js) asks a villager over for a word: `who` is an archetype, or whoever is nearest if they are indoors.
  //   -> { name, here(), over(), say(text), end() } or null
  function meet(who, cell, from) {
    if (!S || S.fest) return null;
    const free = S.actors.filter(a => !a.hidden && !(a.cur && (a.cur.visit || a.cur.kind === 'guest')));
    const near = free.slice().sort((x, y) => Math.hypot(x.px - cell.gx, x.py - cell.gy) - Math.hypot(y.px - cell.gx, y.py - cell.gy));
    const a = free.find(x => x.arch === who) || near[0]; if (!a) return null;
    const at = NB.concat([[1, 1], [-1, -1], [1, -1], [-1, 1]]).map(d => ({ gx: cell.gx + d[0], gy: cell.gy + d[1] })).find(c => isFree(c.gx, c.gy)); if (!at) return null;
    if (a.cur) { showProp(a, null); finish(a, a.cur); }
    const p = mkPlan('guest', { routine: false, goal: at, fxAt: { gx: cell.gx, gy: cell.gy }, anim: 'idle', prop: null, fx: null, every: 0, lines: [], dur: 60000, label: 'Going to say hello to ' + from, actLabel: 'Talking to ' + from });
    enter(a, p);
    return { name: a.name, arch: a.arch, here: () => a.cur === p && p.phase === 'act', over: () => a.cur !== p, say: t => say(a, t), end: () => { if (a.cur === p) finish(a, p); }, at: () => ({ gx: a.px, gy: a.py }) };
  }
  function finish(a, p) {
    if (p.sess) {
      p.sess.dead = true; p.sess.open = false;
      const k = S.chats.indexOf(p.sess);
      if (k >= 0) S.chats.splice(k, 1);
    }
    showProp(a, null);
    a.lastKind = p.kind;
    if (a.hidden) setHidden(a, false);
    if (p.routine && p.band === S.band) a.si += 1;   // interrupted or stale plans do not advance the routine
    a.cur = null;
  }
  function walk(a, p, dt) {
    const t = a.path[0];
    const dx = t.gx - a.px, dy = t.gy - a.py, d = Math.hypot(dx, dy), step = SPEED * p.speed * dt;
    if (d <= step) { a.px = t.gx; a.py = t.gy; a.path.shift(); } else { a.px += dx / d * step; a.py += dy / d * step; }
    if (d > 1e-6) a.dir = dirOf(dx, dy);
    a.moved = true;
  }
  function stepActor(a, dt) {
    if (!a.cur) enter(a, nextPlan(a));
    const p = a.cur;
    if (p.phase === 'go') {
      if (a.path.length) { walk(a, p, dt); return; }
      arrive(a, p);
    }
    if (p.phase === 'wait') {
      p.waitT -= dt;
      const o = partnerOf(p);
      if (gateOpen(p)) startAct(a, p);
      else if (p.sess.dead || (p.waitT <= 0 && (!o || p.waitT < -16000))) finish(a, p);
      else a.activity = o ? 'Waiting to chat with ' + o.name : p.label;
      return;
    }
    if (p.phase === 'act') {
      p.elapsed += dt;
      while (p.li < p.lines.length && p.elapsed >= p.lines[p.li].t) { say(a, p.lines[p.li].text); p.li++; }
      if (p.every && !a.hidden) {
        p.fxT += dt;
        if (p.fxT >= p.every) { p.fxT = 0; effect(p.fx, a, p); }
      }
      if (p.elapsed >= p.dur || (p.sess && p.sess.dead)) finish(a, p);
    }
  }
  function isActing(a) { return !a.hidden && (a.moved || !!(a.cur && a.cur.phase === 'act')); }

  // ---------- villager visuals ----------
  function animKey(a, name) { return name === 'walk' || name === 'idle' ? a.id + '-' + name + '-' + a.dir : a.id + '-' + name; }
  function hasAnim(a, name) {
    const an = S.scene.anims;
    return !!(a.sprite && an && typeof an.exists === 'function' && an.exists(animKey(a, name)));
  }
  function setAnim(a, name) {
    if (!a.sprite) return;
    let key = animKey(a, name);
    const an = S.scene.anims;
    if (!an || typeof an.exists !== 'function') return;
    if (!an.exists(key)) key = a.id + '-idle-' + a.dir;
    if (!an.exists(key)) key = a.id + '-idle-down';
    if (key === a.animKey || !an.exists(key)) return;
    a.animKey = key;
    try { a.sprite.play(key, true); } catch (e) { warn(e); }
  }
  function setHidden(a, h) {
    a.hidden = h;
    a.container.setVisible(!h);
    if (h && a.bubble) { a.bubble.c.destroy(); a.bubble = null; }
  }
  function place(a, time) {
    const q = iso(a.px, a.py);
    a.x = q.x; a.y = q.y;
    a.container.setPosition(q.x, q.y);
    a.container.setDepth(depthOf(a.px, a.py) + ACTOR_DZ);
    if (a.standIn) a.standIn.y = a.moved ? -Math.abs(Math.sin(time / 110 + a.idx)) * 3 : 0;
  }
  // Text on a pixel parchment panel. Returns {c: container (origin bottom-centre), h} or null.
  function makeLabel(text, st, tail) {
    const scene = S.scene;
    const t = scene.add.text(0, 0, text, {
      fontFamily: FONT, fontSize: '12px', color: st.ink, align: 'center', wordWrap: { width: 150 }, resolution: 3,
    }).setOrigin(0.5, 0.5);
    const w = Math.ceil((num(t.width, text.length * 6) + 12) / 8) * 4, h = Math.ceil((num(t.height, 13) + 6) / 2) + (tail ? 2 : 0);
    const key = tex('gw-act-panel-' + st.name + w + 'x' + h + (tail ? 't' : ''), w, h, ctx => paintPanel(ctx, w, h, st, tail));
    const bg = key ? scene.add.image(0, 0, key).setOrigin(0.5, 1).setScale(SCALE)
      : scene.add.rectangle(0, -h, w * SCALE, h * SCALE, 0xf3e3bb, 0.95);
    t.setPosition(0, -h * SCALE + (h - (tail ? 2 : 0)) * SCALE / 2);
    const c = scene.add.container(0, 0, [bg, t]).setDepth(UI_DEPTH);
    return { c, h: h * SCALE, w: w * SCALE };
  }
  // v10 bubble manners: at most BUBBLE_MAX villager bubbles on the map at once (a new one replaces the oldest), routine
  // chatter is muted for QUIET_MS after a time jump (Skip ahead), and overlapping bubbles stack upwards or are dropped
  // (layoutBubbles). `force` = a reply to the player's own tap (greeting, fishing), which always shows.
  function say(a, text, force) {
    if (!S || a.hidden) return;
    if (!force && S.now < S.quietUntil) return;
    safe(() => {
      if (a.bubble) { a.bubble.c.destroy(); a.bubble = null; }
      const live = S.actors.filter(o => o.bubble && !o.hidden).sort((p, q) => p.bubble.born - q.bubble.born);
      while (live.length >= BUBBLE_MAX) { const o = live.shift(); o.bubble.c.destroy(); o.bubble = null; }
      const lb = makeLabel(text, PARCH, true);
      a.bubble = { c: lb.c, life: 2400 + text.length * 50, born: S.now + (S.bornN = (S.bornN || 0) + 1) * 1e-6, w: lb.w, h: lb.h, dy: 0 };
      placeUi(a);
    });
  }
  function clearBubbles() { S.actors.forEach(o => { if (o.bubble) { safe(() => o.bubble.c.destroy()); o.bubble = null; } }); }
  // Oldest bubble keeps its place; a newer one that overlaps is lifted above it (twice at most), else it is dropped.
  function layoutBubbles() {
    const list = S.actors.filter(o => o.bubble && !o.hidden).sort((p, q) => p.bubble.born - q.bubble.born), placed = [];
    list.forEach(o => {
      const bb = o.bubble, k = num(bb.c.scaleX, 1), w = num(bb.w, 80) * k, h = num(bb.h, 26) * k, x = o.x;
      let y1 = o.y - o.headH - 4, tries = 0, hit;
      const over = (r) => placed.find(q => r.x0 < q.x1 + 2 && r.x1 > q.x0 - 2 && r.y0 < q.y1 + 2 && r.y1 > q.y0 - 2);
      let r = { x0: x - w / 2, x1: x + w / 2, y0: y1 - h, y1 };
      while ((hit = over(r)) && tries < 2) { y1 = hit.y0 - 3; r = { x0: r.x0, x1: r.x1, y0: y1 - h, y1 }; tries++; }
      if (over(r)) { safe(() => bb.c.destroy()); o.bubble = null; return; }
      bb.dy = y1 - (o.y - o.headH - 4); bb.c.setPosition(x, y1); placed.push(r);
    });
  }
  function showTag(a, on) {
    if (on && !a.tag) a.tag = safe(() => makeLabel(a.name, PLAQUE, false), null);
    if (a.tag) a.tag.c.setVisible(!!on && !a.hidden);
  }
  function placeUi(a) {
    const cam = S.scene.cameras && S.scene.cameras.main;
    // whole steps only, so panel pixels stay square: text is about 12-24 screen px across the zoom range
    const z = num(cam && cam.zoom, 1.5), k = z >= 2 ? 0.5 : z >= 1 ? 1 : 1.5;
    if (a.bubble) { a.bubble.c.setPosition(a.x, a.y - a.headH - 4); a.bubble.c.setScale(k); }
    if (a.tag) { a.tag.c.setPosition(a.x, a.y + 8 + a.tag.h * k); a.tag.c.setScale(k); }
  }
  function tickUi(a, dt) {
    const b = a.bubble;
    if (b) {
      b.life -= dt;
      if (b.life <= 0) { b.c.destroy(); a.bubble = null; } else b.c.setAlpha(Math.min(1, b.life / 400));
    }
    showTag(a, a.hover || S.selected === a);
    placeUi(a);
  }
  function showProp(a, key) {
    if (key && !(key in a.props)) {
      let g = safe(() => (GW.Sprites && typeof GW.Sprites.makeProp === 'function' ? GW.Sprites.makeProp(S.scene, key) : null), null);
      if (!g || typeof g.setPosition !== 'function') {
        const k = pixKey(key);
        g = k ? S.scene.add.image(0, 0, k).setOrigin(0.5, 1) : null;
      }
      if (g) {
        g.setScale(SCALE);
        g.setPosition(S.fw * SCALE * 0.24, -S.fh * SCALE * 0.2);
        a.container.add(g);
      }
      a.props[key] = g;
    }
    for (const k in a.props) { const g = a.props[k]; if (g) g.setVisible(k === key); }
  }

  // ---------- effects ----------
  function burst(x, y, colors, n, spread, rise, depth) {
    if (!S) return;
    const s = S.scene;
    for (let k = 0; k < n; k++) {
      const sz = Math.random() < 0.4 ? 4 : 2;
      const c = s.add.rectangle(x, y, sz, sz, colors[k % colors.length]).setDepth(num(depth, 9000));
      const ang = Math.random() * Math.PI * 2, r = spread * (0.5 + Math.random() * 0.5);
      s.tweens.add({
        targets: c, x: x + Math.cos(ang) * r, y: y + Math.sin(ang) * r * 0.6 - (rise || 0) * (0.5 + Math.random()),
        alpha: 0, duration: 600 + Math.random() * 400, ease: 'Quad.easeOut', onComplete: () => c.destroy(),
      });
    }
  }
  function ripple(x, y, color, depth) {
    if (!S) return;
    const e = S.scene.add.ellipse(x, y, 20, 10, color, 0).setStrokeStyle(2, color, 0.9).setDepth(num(depth, 8999));
    S.scene.tweens.add({ targets: e, scaleX: 3, scaleY: 3, alpha: 0, duration: 1400, onComplete: () => e.destroy() });
  }
  function emote(a, name) {
    const k = pixKey(name);
    if (!k) return;
    const x = a.x + rnd(-8, 8), y = a.y - a.headH - 2;
    const im = S.scene.add.image(x, y, k).setScale(SCALE).setDepth(depthOf(a.px, a.py) + ACTOR_DZ + 2);
    // rise at full strength first, fade only at the end, so the icon reads against grass and stone
    S.scene.tweens.add({ targets: im, x: x + rnd(-10, 10), y: y - 30, duration: 1500, ease: 'Sine.easeOut', onComplete: () => im.destroy() });
    S.scene.tweens.add({ targets: im, alpha: 0, delay: 950, duration: 500 });
  }
  function effect(kind, a, p) {
    safe(() => {
      const d = depthOf(a.px, a.py) + ACTOR_DZ + 1, v = FACE_VEC[a.dir] || [0, 1];
      const f = iso(a.px + v[0] * 0.6, a.py + v[1] * 0.6);
      if (kind === 'note' || kind === 'heart' || kind === 'star' || kind === 'zzz') emote(a, kind);
      else if (kind === 'drops') burst(f.x, f.y - 14, [0x9fd6ff, 0xffffff, 0x6fb4ea], 4, 12, -6, d);
      else if (kind === 'dust') burst(f.x, f.y - 2, [0xe6d6b0, 0xcbb890, 0xf4ecd8], 3, 14, 6, d);
      else if (kind === 'clang') {
        burst(f.x, a.y - a.headH * 0.9, [0xffffff, 0xffe9a0, 0xc9d3e6], 5, 18, 8, d + 20);
        if (S.dummy) S.dummy.wob = 1;
        if (Math.random() < 0.3) emote(a, 'star');
      } else if (kind === 'sparks') burst(f.x, a.y - a.headH * 1.25, [0xffd98a, 0xfff3c4, 0xffa860], 5, 16, 10, d + 20);
      else if (kind === 'magic') { burst(f.x, a.y - a.headH * 0.8, [0xc9a7f2, 0xfff0a0, 0x9fd6ff, 0xffffff], 5, 20, 16, d); if (Math.random() < 0.3) emote(a, 'star'); }
      else if (kind === 'bob' && p.cast) {     // the rig draws its own float: rings spread from it
        const fp = S.rig && S.rig.a === a && S.rig.fpos;
        if (fp && S.rig.state === 'wait') ripple(fp.x, fp.y + 2, 0xdff2ff, fp.d - 1);
      } else if (kind === 'crumbs' || kind === 'bob') {
        const c = p.fxAt || { gx: a.px + v[0] * 2, gy: a.py + v[1] * 2 };
        const w = iso(a.px + (c.gx - a.px) * 0.7 + rnd(-0.4, 0.4), a.py + (c.gy - a.py) * 0.7 + rnd(-0.4, 0.4));
        if (kind === 'crumbs') burst(f.x, f.y - 24, [0xf0d9a0, 0xd9b870], 3, 10, -10, d);
        ripple(w.x, w.y, 0xdff2ff, S.waterDepth + 1);
      }
    });
  }

  // ---------- fishing (v4): rod, line and float drawn per frame; click the float or the fisher to reel in ----------
  // Hobb sits on an upturned crate (his `sit` frame has no rod) and holds a rod drawn here, so nothing doubles up.
  // Float: 1.2 cells out along +gx (dock contract), nudged 0.7 cell to +gy so it lands in the water just off the
  // dock's near edge even where the planks run on past the grid (to about gx 42).
  const CAST = { gx: 1.2, gy: 0.7 }, REEL_MS = 900, REST_MS = 1600, CATCH_COOL = 6000, NAG_MS = 2500;
  const HAND = { x: 12, y: -26 };             // rod hand relative to the feet, sit frame, world px (mirrored when casting left)
  const ROD = { x: 32, y: -34 };              // butt-to-tip vector
  const FISH_ROWS = ['....kkkkk.....', '..kkbsbbsbk.kk', '.kbebbsbbbbkfk', 'kbbbbbbsbbbffk', '.kllllllllkkfk', '..kklllllk..kk', '....kkkkk.....'];
  const JAR_ROWS = ['..ccc..', '..kck..', '..kgk..', '.kgggk.', 'kghpggk', 'kgpppgk', 'kgggggk', '.kkkkk.'];
  const ICONS = {
    fish: FISH_ROWS,
    bigfish: ['.....kk.kk......', '....kffkffk.....', '..kkbbbbbbbkk.kk', '.kbekbbbbbbbbkfk', 'kbbbbbsbsbsbbffk', 'wkllllllllllkkfk', 'w.kkllllllllk.kk', 'w...kkkkkkkk....'],
    boot: ['.kkkkk.....', '.kbhbk.....', '.kbsbk.....', '.kbbbk.....', '.kbsbkkkk..', '.kbbbbbbbk.', '.kbbbbbbbbk', '.kddddddddk', '..kkkkkkkk.'],
    jar: JAR_ROWS,
    duck: ['..kkk....', '.kyyyk...', '.kykyyk..', 'kooyyyk..', '.kkyyyykk', '.kyyyyyyk', '.kyyyyyyk', '..kkkkkk.'],
    gem: ['..k..', '.kbk.', 'kbhbk', 'kbhbk', 'kbhbk', 'kbbdk', '.kdk.', '..k..'],
  };
  const MESSAGES = ['"Meet me by the willow."', '"The owl knows."', '"Help! I am stuck in a bottle factory."', '"Dear finder: the koi are plotting."'];
  // Weighted catch table: mostly fish, some junk, very rarely a nod to an old favourite (described, never named).
  const CATCHES = [
    { id: 'trout', name: 'a speckled trout', kind: 'fish', w: 26, icon: 'fish', pal: { b: '#7f9a6a', l: '#e9d9b0', s: '#c0506a', f: '#5f7a52', e: K }, line: 'A speckled trout! Supper.' },
    { id: 'perch', name: 'a striped perch', kind: 'fish', w: 24, icon: 'fish', pal: { b: '#b8b84a', l: '#f0e6a8', s: '#4f5a2a', f: '#e0703a', e: K }, line: 'A striped perch. Fine one.' },
    { id: 'golden-carp', name: 'a golden carp', kind: 'fish', w: 12, icon: 'fish', pal: { b: '#f0b030', l: '#ffe7a0', s: '#d07a20', f: '#f6d060', e: K }, line: 'A golden carp! Lucky day.' },
    { id: 'moonfish', name: 'a rare glowing moonfish', kind: 'rare', w: 4, icon: 'fish', glow: true, pal: { b: '#7fe0f0', l: '#f0ffff', s: '#c8a0ff', f: '#b0f0ff', e: '#3a2a6a' }, line: 'It glows! A moonfish!' },
    { id: 'old-boot', name: 'an old boot', kind: 'junk', w: 9, icon: 'boot', pal: { b: '#7a5236', h: '#a07450', s: '#e8d8b0', d: '#3e2a1e' }, line: 'An old boot. Again.' },
    { id: 'bottle-message', name: 'a message in a bottle', kind: 'junk', w: 6, icon: 'jar', pal: { c: '#b07a4a', g: '#6fae7a', h: '#c8f0c8', p: '#f3e3bb' }, line: 'A message in a bottle!' },
    { id: 'rubber-duck', name: 'a rubber duck', kind: 'junk', w: 6, icon: 'duck', pal: { y: '#ffd84a', o: '#f08a3c' }, line: 'Squeak! Who lost a duck?' },
    { id: 'blue-gem', name: 'a tiny blue gem', kind: 'nod', w: 1.2, icon: 'gem', glow: true, pal: { b: '#3f7fe0', h: '#bfe6ff', d: '#2a4fa0' },
      line: 'A tiny blue gem! Heroes cut grass for these.', note: 'A little six-sided blue gem, the sort a green-capped hero finds under bushes and pots.' },
    { id: 'flopping-fish', name: 'a big orange flopping fish', kind: 'nod', w: 1.2, icon: 'bigfish', pal: { b: '#f0703a', l: '#ffd8a0', s: '#ffb070', f: '#f6e0b0', w: '#f6e0b0', e: '#fffbe8' },
      line: 'It just flops. Splash! A dragon someday?', note: 'A big whiskered orange fish that can only flop about. Legend says it may one day become a dragon.' },
    { id: 'fairy-bottle', name: 'an empty glass bottle', kind: 'nod', w: 1, icon: 'jar', pal: { c: '#b07a4a', g: '#bfe0ec', h: '#ffffff', p: '#bfe0ec' },
      line: 'An empty bottle. Just right for a fairy!', note: 'A sturdy empty bottle, the kind adventurers keep a fairy in.' },
  ];
  function snap(v) { return Math.round(v / 2) * 2; }
  function pickCatch() {
    let r = Math.random() * CATCHES.reduce((s, c) => s + c.w, 0);
    for (let i = 0; i < CATCHES.length; i++) { r -= CATCHES[i].w; if (r < 0) return CATCHES[i]; }
    return CATCHES[0];
  }
  function catchKey(c) { return pixTex('gw-act-catch-' + c.id, ICONS[c.icon] || FISH_ROWS, Object.assign({ k: K }, c.pal)); }
  function paintSeat(ctx) {                  // 34x13 AP: upturned crate behind the sitter (peeks out both sides), bait pail on his left
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    R(7, 0, 21, 13, K); R(8, 1, 19, 11, '#a8743f'); R(8, 1, 19, 1, '#d4a368'); R(8, 2, 1, 10, '#c8955a');
    R(8, 4, 19, 1, '#6e4524'); R(8, 8, 19, 1, '#6e4524'); R(25, 2, 2, 10, '#7d5230');
    for (let x = 10; x < 25; x += 3) { R(x, 2, 1, 1, '#bd8a52'); R(x + 1, 6, 1, 1, '#94643a'); R(x, 10, 1, 1, '#94643a'); }
    R(9, 2, 1, 1, '#3a2a1e'); R(25, 2, 1, 1, '#3a2a1e'); R(9, 9, 1, 1, '#3a2a1e'); R(25, 9, 1, 1, '#3a2a1e');
    R(0, 6, 7, 7, K); R(1, 7, 5, 5, '#8c9aa8'); R(1, 7, 1, 5, '#c0ccd6'); R(5, 7, 1, 5, '#64707c'); R(1, 7, 5, 1, '#4a3a34'); R(1, 10, 5, 1, '#76838f');
    R(2, 7, 1, 1, '#d07080'); R(3, 7, 2, 1, '#b05868');
    R(1, 4, 1, 2, K); R(5, 4, 1, 2, K); R(2, 3, 3, 1, K);
  }
  function rigOf(a) { return S && S.rig && S.rig.a === a && S.rig.state !== 'off' ? S.rig : null; }
  function fishingActor() {
    return S.actors.find(a => !a.hidden && a.cur && a.cur.kind === 'fish' && a.cur.cast && a.cur.phase === 'act') || null;
  }
  function makeRig() {
    const scene = S.scene, R = { a: null, state: 'off', t: 0, next: 0, dips: 0, catches: 0, last: null, cool: 0, nag: 0, g: null, float: null, seat: null, fpos: null };
    R.g = safe(() => (scene.add && typeof scene.add.graphics === 'function' ? scene.add.graphics() : null), null);
    const fk = pixTex('gw-act-float', ['..k..', '.krk.', 'krRrk', 'kwwwk', '.kwk.'], { k: K, r: '#d4483a', R: '#ff8a70', w: '#fbf6ea' });
    if (fk) {
      R.float = scene.add.image(0, 0, fk).setOrigin(0.5, 1).setScale(SCALE);
      safe(() => {
        R.float.setInteractive(new Phaser.Geom.Rectangle(-6, -8, 17, 18), Phaser.Geom.Rectangle.Contains);   // generous tap target
        if (R.float.input) R.float.input.cursor = 'pointer';
        R.float.on('pointerup', p => { if (!isDrag(p)) safe(() => tapRig(null)); });
      });
    }
    const sk = tex('gw-act-fishseat', 34, 13, paintSeat);
    if (sk) R.seat = scene.add.image(0, 0, sk).setOrigin(0.5, 1).setScale(SCALE);
    return R;
  }
  function showRig(R, on) {
    [R.g, R.float, R.seat].forEach(o => { if (o) o.setVisible(on); });
    if (R.g && !on) R.g.clear();
  }
  // Float position in grid cells: 1.2 cells out off the dock end, or most of the way into the pond.
  function castCell(a) {
    if (a.cur.cast === 'dock') return { gx: a.px + CAST.gx, gy: a.py + CAST.gy };
    if (a.cur.cast === 'pier') { const v = FACE_VEC[a.cur.spot && a.cur.spot.facing] || FACE_VEC.down; return { gx: a.px + v[0] * 1.3, gy: a.py + v[1] * 1.3 }; }
    const pc = pondCenter();
    return { gx: a.px + (pc.gx - a.px) * 0.6, gy: a.py + (pc.gy - a.py) * 0.6 };
  }
  function tickRig(dt) {
    if (!S.rig) { if (!fishingActor()) return; S.rig = makeRig(); }
    const R = S.rig, a = fishingActor();
    if (!a) { if (R.state !== 'off') { R.state = 'off'; R.a = null; R.fpos = null; showRig(R, false); } return; }
    if (R.a !== a || R.state === 'off') { R.a = a; R.state = 'cast'; R.t = 0; showRig(R, true); }
    R.t += dt;
    const cc = castCell(a), w = iso(cc.gx, cc.gy), sx = w.x >= a.x ? 1 : -1;
    const hand = { x: a.x + HAND.x * sx, y: a.y + HAND.y }, d0 = depthOf(a.px, a.py) + ACTOR_DZ;
    let bend = 0, sag = 14, fy = Math.sin(S.now / 420) * 1.5, k = 1;
    if (R.state === 'cast') { k = Math.min(1, R.t / 600); fy = -Math.sin(k * Math.PI) * 40; sag = 6; if (k >= 1) toWait(R); }
    else if (R.state === 'wait' && R.t >= R.next) { R.state = 'dip'; R.t = 0; R.dips++; splash(w, d0); }
    if (R.state === 'dip') { fy = 5 * Math.sin(Math.min(1, R.t / 500) * Math.PI); bend = 6; sag = 4; if (R.t >= 500) toWait(R); }
    else if (R.state === 'reel') {
      k = 1 - Math.min(1, R.t / REEL_MS); bend = 10 * k + 2; sag = 0; fy = -Math.sin((1 - k) * Math.PI) * 26;
      if (R.t >= REEL_MS) land(R, a, w, d0);
    } else if (R.state === 'rest') { k = 0; sag = 2; if (R.t >= REST_MS) { R.state = 'cast'; R.t = 0; a.activity = a.cur.label; } }
    const tip = { x: hand.x + ROD.x * sx, y: hand.y + ROD.y + bend };
    const end = { x: tip.x + (w.x - tip.x) * k, y: tip.y + 12 + (w.y - tip.y - 12) * k + fy };
    R.fpos = { x: w.x, y: w.y, d: depthOf(cc.gx, cc.gy) - 4 };
    if (R.float) { R.float.setPosition(snap(end.x), snap(end.y) + 2).setDepth(k > 0.5 ? R.fpos.d : d0 + 1).setVisible(R.state !== 'rest'); }
    if (R.seat) R.seat.setPosition(a.x, a.y).setDepth(d0 - 0.5).setFlipX(sx < 0);
    if (R.g) drawRig(R.g, hand, tip, end, sx, sag, d0 + 0.5);
  }
  // ---------- training dummy (v9): a straw dummy on a post that appears beside the drilling guard ----------
  function paintDummy(g) {
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    R(5, 24, 10, 2, '#3a2a1c'); R(6, 23, 8, 1, '#5a4030');                                       // foot block
    R(9, 12, 3, 12, '#7a5638'); R(9, 12, 1, 12, '#a07448'); R(11, 12, 1, 12, '#5a3e28');           // post
    R(1, 12, 18, 3, '#7a5638'); R(1, 12, 18, 1, '#a07448'); R(1, 14, 18, 1, '#5a3e28');          // cross-arm
    R(5, 9, 11, 11, '#c9a35c'); R(5, 9, 2, 11, '#e0bd76'); R(14, 9, 2, 11, '#a98446'); R(5, 19, 11, 1, '#8a6a3a');   // burlap torso
    R(7, 12, 7, 1, '#8a6a3a'); R(7, 16, 7, 1, '#8a6a3a'); R(8, 12, 1, 1, '#3a2a1c'); R(12, 16, 1, 1, '#3a2a1c');  // stitches
    R(8, 12, 5, 5, '#f0e6cf'); R(9, 13, 3, 3, '#c94456'); R(10, 14, 1, 1, '#fff6e0');                // painted target
    R(7, 3, 7, 6, '#d9b86a'); R(7, 3, 2, 6, '#ecd08c'); R(12, 3, 2, 6, '#b8964c');                  // head
    R(9, 5, 1, 2, '#2a1c2e'); R(12, 5, 1, 2, '#2a1c2e'); R(9, 7, 4, 1, '#8a6a3a');                   // face
    R(6, 2, 9, 2, '#b83a46'); R(8, 0, 5, 2, '#b83a46'); R(8, 0, 2, 1, '#e0606e');                   // red cap
    R(0, 12, 2, 4, '#e0bd76'); R(0, 15, 1, 2, '#c9a35c'); R(19, 12, 2, 4, '#e0bd76'); R(20, 15, 1, 2, '#c9a35c');     // straw hands
  }
  function tickDummy(dt) {
    let who = null;
    S.actors.forEach(a => { if (!who && !a.hidden && a.cur && a.cur.kind === 'drill' && a.cur.phase === 'act') who = a; });
    if (!S.dummy) {
      if (!who) return;
      const k = tex('gw-act-dummy', 21, 26, paintDummy);
      if (!k) return;
      S.dummy = { img: S.scene.add.image(0, 0, k).setOrigin(0.5, 1).setScale(SCALE).setAlpha(0), wob: 0, t: 0, a: 0, x: 0, y: 0 };
    }
    const D = S.dummy;
    if (who) { const dx = who.cur.spot ? who.cur.spot.gx + 1.25 : who.px + 1.25, dy = who.cur.spot ? who.cur.spot.gy : who.py; const w = iso(dx, dy); D.x = w.x; D.y = w.y; D.gx = dx; D.gy = dy; }
    D.a = clamp(D.a + (who ? dt / 500 : -dt / 700), 0, 1);
    D.wob = Math.max(0, D.wob - dt / 650); D.t += dt;
    const rot = Math.sin(D.t / 55) * 0.16 * D.wob * D.wob;
    safe(() => { D.img.rotation = rot; D.img.setPosition(snap(D.x), snap(D.y)).setAlpha(D.a).setVisible(D.a > 0.01).setDepth(depthOf(D.gx || 0, D.gy || 0) + 1); });
  }
  function dummyStats() {
    const D = S.dummy, a = S.actors.find(x => x.cur && x.cur.kind === 'drill' && x.cur.phase === 'act' && !x.hidden);
    return { active: !!a, who: a ? a.id : null, dummy: D ? { x: D.x, y: D.y, visible: D.a > 0.01, wobble: D.wob } : null };
  }
  function toWait(R) { R.state = 'wait'; R.t = 0; R.next = rnd(2600, 6500); }
  function splash(w, d) {
    burst(w.x, w.y - 2, [0xdff2ff, 0xffffff, 0x9fd6ff], 6, 12, 10, d + 1);
    ripple(w.x, w.y + 2, 0xdff2ff, d);
  }
  // Pixel rod (1 art pixel thick, dark underside, cork grip, reel) and a sagging line, snapped to the art grid.
  function drawRig(g, hand, tip, end, sx, sag, depth) {
    g.clear();
    g.setDepth(depth);
    const pts = (a, b, c, n) => {
      const out = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        out.push({ x: snap(u * u * a.x + 2 * u * t * c.x + t * t * b.x), y: snap(u * u * a.y + 2 * u * t * c.y + t * t * b.y) });
      }
      return out;
    };
    const dot = (list, col, al, dy) => { g.fillStyle(col, al); list.forEach(p => g.fillRect(p.x, p.y + (dy || 0), 2, 2)); };
    const butt = { x: hand.x - 6 * sx, y: hand.y + 7 };
    const rod = pts(butt, tip, { x: (butt.x + tip.x) / 2 + 3 * sx, y: (butt.y + tip.y) / 2 - 2 }, 30);
    const ln = Math.max(8, Math.ceil((Math.hypot(end.x - tip.x, end.y - tip.y) + sag) / 1.4));   // dense enough for no gaps
    const line = pts(tip, end, { x: (tip.x + end.x) / 2 + 4 * sx, y: (tip.y + end.y) / 2 + sag }, ln);
    dot(line, 0xeef4f8, 0.8);
    dot(rod.slice(0, 24), 0x3a2414, 1, 2);
    dot(rod.slice(0, 22), 0x9a6a3a, 1);
    dot(rod.slice(22), 0xd8b880, 1);
    dot(rod.slice(1, 5), 0xd8b080, 1);
    dot([rod[7]], 0x8c96a4, 1, 2);
    dot([rod[7]], 0xd0d8e0, 1, 0);
    dot([rod[rod.length - 1]], 0xf6e8c8, 1);
  }
  // Click on the float (who null) or on the fisher. Returns true when it was handled as a fishing tap.
  function tapRig(who) {
    const R = S.rig;
    if (!R || !R.a || R.state === 'off' || (who && who !== R.a)) return false;
    const a = R.a;
    if (R.state === 'reel' || R.state === 'rest' || S.now < R.cool) {
      if (!who && S.now >= R.nag) { R.nag = S.now + NAG_MS; say(a, 'Patience. Let them settle.', true); if (R.fpos) ripple(R.fpos.x, R.fpos.y + 2, 0xdff2ff, R.fpos.d); }
      return !who;                         // a cooled-down fisher click falls through to the normal greeting
    }
    R.state = 'reel'; R.t = 0;
    const p = a.cur;
    p.dur = Math.max(p.dur, p.elapsed + REEL_MS + REST_MS + 2600);   // stay put long enough to show the catch
    a.activity = 'Reeling in a bite';
    say(a, 'Got one! Hold on...', true);
    if (R.fpos) splash(R.fpos, R.fpos.d);
    if (typeof S.onInfo === 'function') safe(() => S.onInfo(infoOf(a)));
    return true;
  }
  function land(R, a, w, d) {
    const c = pickCatch();
    R.state = 'rest'; R.t = 0; R.catches++; R.last = c.id; R.cool = S.now + CATCH_COOL;
    const text = c.id === 'bottle-message' ? 'A note inside: ' + MESSAGES[Math.floor(Math.random() * MESSAGES.length)] : c.line;
    a.activity = 'Just caught ' + c.name;
    say(a, text, true);
    splash(w, d);
    safe(() => {
      const k = catchKey(c);
      if (!k) return;
      const top = { x: a.x + 6, y: a.y - a.headH - 30 };
      const im = S.scene.add.image(w.x, w.y - 4, k).setScale(SCALE).setDepth(d + 3);
      S.scene.tweens.add({ targets: im, x: top.x, duration: 700, ease: 'Sine.easeOut' });
      S.scene.tweens.add({ targets: im, y: top.y, duration: 700, ease: 'Back.easeOut' });
      S.scene.tweens.add({ targets: im, alpha: 0, delay: 2300, duration: 500, onComplete: () => im.destroy() });
      if (c.glow) burst(top.x, top.y, [0xbff4ff, 0xffffff, 0xd8c0ff], 10, 26, 8, d + 4);
    });
    if (typeof S.onInfo === 'function') {
      safe(() => S.onInfo(Object.assign(infoOf(a), { activity: 'Caught ' + c.name, catch: { id: c.id, name: c.name, kind: c.kind, text, note: c.note || '' } })));
    }
  }

  function fishStats() {
    const R = S.rig, a = R && R.a;
    if (!R || !a || R.state === 'off') return { at: null, state: 'off', dips: R ? R.dips : 0, catches: R ? R.catches : 0, last: R ? R.last : null, cooldown: 0 };
    return { at: a.cur.cast, who: a.id, state: R.state, dips: R.dips, catches: R.catches, last: R.last, cooldown: Math.max(0, R.cool - S.now),
      float: R.fpos ? { x: R.fpos.x, y: R.fpos.y } : null };
  }

  // ---------- villagers ----------
  function charTexture(id) {
    const scene = S.scene, c = [];
    if (GW.Sprites && typeof GW.Sprites.textureKey === 'function') { const k = safe(() => GW.Sprites.textureKey(id), null); if (k) c.push(k); }
    c.push('gw-char-' + id, id);
    for (let i = 0; i < c.length; i++) if (scene.textures.exists(c[i])) return c[i];
    const an = scene.anims && typeof scene.anims.get === 'function' ? scene.anims.get(id + '-idle-down') : null;
    const fr = an && an.frames && an.frames[0];
    return fr && fr.textureKey && scene.textures.exists(fr.textureKey) ? fr.textureKey : null;
  }
  function shadowImg(w, h) {
    const scene = S.scene;
    let key = GW.Sprites && GW.Sprites.SHADOW_KEY;
    if (!key || !scene.textures.exists(key)) key = tex('gw-act-shadow', 24, 10, paintShadow);
    if (key) return scene.add.image(0, 0, key).setDisplaySize(w, h);
    return scene.add.ellipse(0, 0, w, h, 0x000000, 0.28);
  }
  function makeActor(i, ch, arch) {
    const scene = S.scene, W = S.fw * SCALE, H = S.fh * SCALE;
    const id = String(ch.id || ch.key || ('villager' + i));
    const a = {
      idx: i, id, name: ch.name || id, arch: arch[0], role: ch.role || arch[2], px: 0, py: 0, x: 0, y: 0, path: [], dir: 'down',
      animKey: '', moved: false, si: 0, cur: null, activity: 'Arriving', bubble: null, tag: null, props: {}, sprite: null,
      standIn: null, hidden: false, hover: false, claim: null, headH: H,
    };
    const home = claimCell(a, spotOr(HOME[i % HOME.length]));
    const start = isFree(home.gx, home.gy) ? home : freeNear(home.gx, home.gy);
    a.px = start.gx; a.py = start.gy;
    const c = scene.add.container(0, 0);
    c.add(shadowImg(W * 0.78, W * 0.3));
    const tk = safe(() => charTexture(id), null);
    if (tk) {
      safe(() => {
        const t = scene.textures.get(tk);
        const names = t && typeof t.getFrameNames === 'function' ? t.getFrameNames() : [];
        crisp(tk);
        a.sprite = scene.add.sprite(0, 0, tk, names.length ? names[0] : undefined).setOrigin(0.5, 1).setScale(SCALE);
        c.add(a.sprite);
        a.headH = num(a.sprite.displayHeight, H) || H;
      });
    }
    if (!a.sprite) {
      const pk = tex('gw-act-standin-' + id, S.fw, S.fh, ctx => paintStandIn(ctx, S.fw, S.fh, ch));
      a.standIn = pk ? scene.add.image(0, 0, pk).setOrigin(0.5, 1).setScale(SCALE) : scene.add.rectangle(0, -H / 2, W * 0.5, H, num(ch.coat, 0x6a4fa0));
      c.add(a.standIn);
    }
    safe(() => {   // no setSize(): a sized container would shift the hit area by half its size
      c.setInteractive(new Phaser.Geom.Rectangle(-W / 2, -H, W, H), Phaser.Geom.Rectangle.Contains);
      if (c.input) c.input.cursor = 'pointer';
      c.on('pointerup', p => onVillagerClick(a, p));
      c.on('pointerover', () => { a.hover = true; });
      c.on('pointerout', () => { a.hover = false; });
    });
    a.container = c;
    place(a, 0);
    setAnim(a, 'idle');
    return a;
  }
  function assignArch(chars) {
    const used = {}, out = [];
    chars.forEach((ch, i) => {
      const s = [ch.id, ch.role, ch.style, ch.kind].join(' ').toLowerCase();
      out[i] = ARCH.find(r => !used[r[0]] && r[1].test(s)) || null;
      if (out[i]) used[out[i][0]] = 1;
    });
    chars.forEach((ch, i) => {
      if (out[i]) return;
      out[i] = ARCH.find(r => !used[r[0]]) || ARCH[i % ARCH.length];
      used[out[i][0]] = 1;
    });
    return out;
  }
  function findActor(id) {
    if (!S) return null;
    if (id && typeof id === 'object') return S.actors.indexOf(id) >= 0 ? id : null;
    const k = String(id == null ? '' : id).toLowerCase();
    return S.actors.find(a => a.id.toLowerCase() === k || a.name.toLowerCase() === k) || null;
  }
  function infoOf(a) {
    return { id: a.id, name: a.name, role: a.role, activity: a.activity, x: a.x, y: a.y, gx: a.px, gy: a.py, hidden: a.hidden };
  }

  // ---------- ambient critters ----------
  function addCritter(kind, o) {
    return safe(() => {
      const scene = S.scene;
      let spr = safe(() => (GW.Sprites && typeof GW.Sprites.makeProp === 'function' ? GW.Sprites.makeProp(scene, kind) : null), null);
      if (!spr || typeof spr.setPosition !== 'function') {
        const k = pixKey(kind);
        if (!k) return null;
        spr = scene.add.image(0, 0, k);
      }
      spr.setOrigin(0.5, 1).setScale(SCALE);
      const c = Object.assign({ kind, spr, sh: null, px: 0, py: 0, lx: 0, air: 0, alpha: 1, dz: 3, depth: null, t: rnd(0, 9000), hold: 0, anim: '' }, o);
      if (o.shadow) c.sh = shadowImg(o.shadow, o.shadow * 0.4).setAlpha(0.7);
      if (o.add && typeof Phaser !== 'undefined' && Phaser.BlendModes) spr.setBlendMode(Phaser.BlendModes.ADD);
      if (o.tint && typeof spr.setTint === 'function') spr.setTint(o.tint);
      S.critters.push(c);
      return c;
    }, null);
  }
  function critAnim(c, name) {
    const key = 'prop-' + c.kind + '-' + name, an = S.scene.anims;
    if (c.anim === key || !an || typeof an.exists !== 'function' || !an.exists(key) || typeof c.spr.play !== 'function') return;
    c.anim = key;
    try { c.spr.play(key, true); } catch (e) { warn(e); }
  }
  // Ground walker (cat, hen, frog): idles, then strolls to a free cell near home.
  function moveWalker(c, dt) {
    if (c.hold > 0) { c.hold -= dt; c.mode = 'idle'; c.air = 0; critAnim(c, 'idle'); return; }
    if (c.mode !== 'walk') {
      c.wait -= dt; c.air = 0;
      critAnim(c, 'idle');
      if (c.wait > 0) return;
      for (let k = 0; k < 6; k++) {
        const gx = Math.round(c.home.gx + rnd(-c.r, c.r)), gy = Math.round(c.home.gy + rnd(-c.r, c.r));
        if (isFree(gx, gy)) { c.tx = gx; c.ty = gy; c.mode = 'walk'; return; }
      }
      c.wait = 1200;
      return;
    }
    const dx = c.tx - c.px, dy = c.ty - c.py, d = Math.hypot(dx, dy), step = c.speed * dt;
    const nx = d <= step ? c.tx : c.px + dx / d * step, ny = d <= step ? c.ty : c.py + dy / d * step;
    if (d <= step || !isFree(Math.round(nx), Math.round(ny))) { c.mode = 'idle'; c.wait = rnd(c.pause[0], c.pause[1]); }
    if (isFree(Math.round(nx), Math.round(ny))) { c.px = nx; c.py = ny; }
    c.air = c.hop ? Math.abs(Math.sin(c.t / 130)) * c.hop : 0;
    critAnim(c, 'walk');
  }
  function moveOrbit(c) {          // jelly, koi, butterfly, firefly: loops around a home point
    const th = c.t * c.w + c.ph;
    c.px = c.home.gx + Math.cos(th) * c.rx + Math.sin(th * 2.7 + c.ph) * c.wob;
    c.py = c.home.gy + Math.sin(th * c.fy) * c.ry + Math.cos(th * 1.9) * c.wob;
    c.air = c.h0 + (c.hop ? Math.abs(Math.sin(c.t / 170)) * c.hop : Math.sin(c.t / 400 + c.ph) * c.h1);
  }
  function tickCritter(c, dt, night) {
    c.t += dt;
    if (c.move === 'walk') moveWalker(c, dt); else if (c.move === 'orbit') moveOrbit(c);
    if (c.fade === 'day') c.alpha = 1 - night;
    else if (c.fade === 'night') c.alpha = night;
    else if (c.fade === 'glow') c.alpha = night * (0.35 + 0.65 * Math.pow(Math.sin(c.t / 500 + c.ph), 2));
    const q = iso(c.px, c.py), d = c.depth !== null ? c.depth : depthOf(c.px, c.py) + c.dz;
    if (Math.abs(q.x - c.lx) > 0.05 && typeof c.spr.setFlipX === 'function') c.spr.setFlipX(q.x < c.lx);
    c.lx = q.x;
    c.spr.setPosition(q.x, q.y - c.air);
    c.spr.setDepth(d);
    c.spr.setAlpha(c.alpha * (c.a0 || 1));
    c.spr.setVisible(c.alpha > 0.02);
    if (c.sh) { c.sh.setPosition(q.x, q.y); c.sh.setDepth(d - 2); c.sh.setVisible(c.alpha > 0.02); }
  }
  function buildCritters(eggs) {
    const egg = id => eggs.find(e => e && e.id === id && typeof e.gx === 'number');
    const walker = (kind, home, o) => {
      const h = freeNear(home.gx, home.gy);
      return addCritter(kind, Object.assign({ move: 'walk', home: h, px: h.gx, py: h.gy, mode: 'idle', wait: rnd(300, 3000), r: 3, speed: 0.0012, pause: [1500, 5000], shadow: 22 }, o));
    };
    const orbit = (kind, home, o) => addCritter(kind, Object.assign({ move: 'orbit', home, px: home.gx, py: home.gy, ph: rnd(0, 6.28), w: 0.0006, fy: 1, rx: 1, ry: 1, wob: 0, h0: 0, h1: 0 }, o));
    const market = spotOr('market-stall'), willow = spotOr('willow-seat'), pond = pondCenter(), koiSpot = spotOr('koi-pond');
    S.waterDepth = depthOf(pond.gx, pond.gy) - 6;
    walker('cat', { gx: market.gx + 2, gy: market.gy + 2 }, { r: 4, speed: 0.0013 });
    walker('cat', { gx: willow.gx - 2, gy: willow.gy + 2 }, { r: 4, speed: 0.0011, tint: 0xbfc4d4, pause: [2500, 8000] });
    for (let i = 0; i < 3; i++) walker('hen', { gx: 29 + i, gy: 20 + (i % 2) }, { r: 2.5, speed: 0.0009, pause: [600, 2600], shadow: 18 });
    walker('frog', { gx: koiSpot.gx, gy: koiSpot.gy + 2 }, { r: 1.5, speed: 0.0022, hop: 14, pause: [2500, 7000], shadow: 14 });
    const slime = egg('slime-hop'), hedge = (S.layout.hedges && S.layout.hedges[0]) || null;
    const jh = slime ? freeNear(slime.gx, slime.gy) : freeNear(hedge ? num(hedge.x0, 30) : 30, hedge ? num(hedge.y0, 3) + 2 : 5);
    orbit('jelly', jh, { rx: 0.7, ry: 0.7, w: 0.0011, hop: 12, shadow: 20 });
    for (let i = 0; i < 3; i++) {
      orbit('koi', { gx: pond.gx, gy: pond.gy }, { rx: pond.rx * (0.3 + i * 0.1), ry: pond.ry * (0.3 + i * 0.1), w: 0.0005 + i * 0.00012, ph: i * 2.1, depth: S.waterDepth, a0: 0.9 });
    }
    for (let i = 0; i < 6; i++) {
      const b = bedCell(i % 3);
      orbit('butterfly', b, { rx: 1.2 + (i % 2), ry: 1 + (i % 3) * 0.5, fy: 1.6, w: 0.0009 + i * 0.0001, wob: 0.3, h0: 26, h1: 9, dz: 8, fade: 'day' });
    }
    const dens = ['koi-pond', 'willow-seat', 'terrace-rail', 'flowerbed-2', 'lantern-post', 'bench-2', 'fountain-edge-s'];
    for (let i = 0; i < 14; i++) {
      const h = spotOr(dens[i % dens.length]);
      orbit('firefly', { gx: h.gx + rnd(-2.5, 2.5), gy: h.gy + rnd(-2.5, 2.5) }, { rx: rnd(0.6, 1.6), ry: rnd(0.5, 1.4), fy: 1.3, w: rnd(0.0002, 0.0005), wob: 0.2, h0: rnd(22, 60), h1: 8, dz: 9, fade: 'glow', add: true });
    }
    const oe = egg('owl-post'), perch = oe ? { gx: oe.gx, gy: oe.gy } : aheadOf(spotOr('lamp-2'), 1);
    addCritter('owl', { move: 'none', px: perch.gx, py: perch.gy, air: 96, dz: 9, fade: 'night' });
  }

  // ---------- input ----------
  function pointersDown() {
    const m = S.scene.input && S.scene.input.manager, ps = (m && m.pointers) || [];
    let n = 0;
    for (let i = 0; i < ps.length; i++) if (ps[i] && ps[i].isDown) n++;
    return n;
  }
  function markDrag() {
    S.drag = true;
    if (S.focus) GW.Activities.unfocus();
  }
  function wireInput() {
    const inp = S.scene.input;
    if (!inp || typeof inp.on !== 'function') return;
    const on = (ev, fn) => { inp.on(ev, fn); S.handlers.push([ev, fn]); };
    on('pointerdown', p => {
      if (pointersDown() > 1) { markDrag(); return; }   // second finger: pinch, never a click
      S.drag = false;
      S.down = { x: num(p && p.x, 0), y: num(p && p.y, 0) };
    });
    on('pointermove', p => {
      if (!p || !p.isDown || S.drag || !S.down) return;
      if (Math.hypot(p.x - S.down.x, p.y - S.down.y) > DRAG_PX || pointersDown() > 1) markDrag();
    });
    on('wheel', () => { if (S.focus) S.focus.zooming = false; });   // the user's zoom wins, follow continues
  }
  function isDrag(p) {
    if (!S || S.drag || (S.scene && S.scene.wasDragged)) return true;
    if (p && typeof p.getDistance === 'function' && p.getDistance() > DRAG_PX) return true;
    return !!(p && S.down && typeof p.x === 'number' && Math.hypot(p.x - S.down.x, p.y - S.down.y) > DRAG_PX);
  }
  function hitBox(x, y, w, h, onTap) {
    const r = S.scene.add.rectangle(x, y, w, h, 0x000000, 0).setDepth(-1);
    r.setInteractive({ useHandCursor: true });
    r.on('pointerup', p => { if (!isDrag(p)) safe(() => onTap(p)); });
    S.hits.push(r);
  }
  function onVillagerClick(a, p) {
    if (isDrag(p)) return;
    if (safe(() => tapRig(a), false)) { GW.Activities.focus(a); return; }   // a fishing fisher reels in instead
    say(a, HELLO[a.arch] || 'Hello, traveller!', true);
    GW.Activities.focus(a);
    if (typeof S.onInfo === 'function') safe(() => S.onInfo(infoOf(a)));
  }
  function onBenchClick(name) {
    const s = spotOr(name);
    let best = null, bd = Infinity;
    S.actors.forEach(a => {
      if (a.hidden || (a.cur && a.cur.kind === 'chat')) return;   // do not break up a conversation
      const d = Math.hypot(a.px - s.gx, a.py - s.gy);
      if (d < bd) { bd = d; best = a; }
    });
    if (!best) return;
    if (best.cur) { showProp(best, null); best.cur = null; }
    enter(best, mkPlan('sit', { routine: false, goal: { gx: s.gx, gy: s.gy }, spot: s, lines: timed(ACTS.sit.lines, 1) }));
  }
  function buildHits(eggs) {
    const fc = fountainCenter(), fq = iso(fc.gx, fc.gy), fw = Math.max(110, fc.r * 60);
    hitBox(fq.x, fq.y - fw * 0.22, fw, fw * 0.85, () => {
      burst(fq.x, fq.y - 30, [0xd8f0ff, 0x9fd6ff, 0xffffff], 16, 40, 34, depthOf(fc.gx, fc.gy) + 30);
      ripple(fq.x, fq.y, 0xdff2ff, depthOf(fc.gx, fc.gy) + 29);
    });
    ['bench-1', 'bench-2', 'bench-3'].forEach(name => {
      if (!S.spots[name]) return;
      const q = iso(S.spots[name].gx, S.spots[name].gy);
      hitBox(q.x, q.y - 16, 80, 56, () => onBenchClick(name));
    });
    ['flowerbed-1', 'flowerbed-2', 'flowerbed-3'].forEach((name, i) => {
      if (!S.spots[name]) return;
      const b = bedCell(i), q = iso(b.gx, b.gy);
      hitBox(q.x, q.y - 14, 100, 60, () => burst(q.x, q.y - 22, [0xf6bfe9, 0xffe27a, 0xc9b8f0, 0xff9db0], 16, 34, 20, depthOf(b.gx, b.gy) + 12));
    });
    eggs.forEach(e => {
      if (!e || typeof e.gx !== 'number') return;
      const q = iso(e.gx, e.gy);
      hitBox(q.x, q.y - 8, 36, 32, () => {
        if (S.eggFired[e.id]) return;
        S.eggFired[e.id] = true;
        burst(q.x, q.y - 8, [0xffe9a0, 0xfff6cf, 0xffffff], 10, 22, 12, depthOf(e.gx, e.gy) + 12);
        if (typeof S.onEgg === 'function') S.onEgg(e.id);
      });
    });
  }

  // ---------- camera focus ----------
  function tickFocus(dt) {
    const f = S.focus, cam = S.scene.cameras && S.scene.cameras.main;
    if (!f || !cam) return;
    const k = 1 - Math.exp(-dt / 260), hw = num(cam.width, 0) / 2, hh = num(cam.height, 0) / 2;
    const tx = f.a.x, ty = f.a.y - f.a.headH * 0.5;
    cam.scrollX = num(cam.scrollX, 0) + (tx - hw - num(cam.scrollX, 0)) * k;
    cam.scrollY = num(cam.scrollY, 0) + (ty - hh - num(cam.scrollY, 0)) * k;
    if (f.zooming && typeof cam.setZoom === 'function') {
      const z = num(cam.zoom, 1) + (FOCUS_ZOOM - num(cam.zoom, 1)) * k;
      if (Math.abs(FOCUS_ZOOM - z) < 0.01) { cam.setZoom(FOCUS_ZOOM); f.zooming = false; } else cam.setZoom(z);
    }
  }

  // ---------- public API ----------
  function teardown() {
    if (!S) return;
    const kill = o => { if (o && typeof o.destroy === 'function') safe(() => o.destroy()); };
    S.actors.forEach(a => { kill(a.container); kill(a.bubble && a.bubble.c); kill(a.tag && a.tag.c); });
    S.critters.forEach(c => { kill(c.spr); kill(c.sh); });
    S.hits.forEach(kill);
    if (S.rig) [S.rig.g, S.rig.float, S.rig.seat].forEach(kill);
    const inp = S.scene.input;
    if (inp && typeof inp.off === 'function') S.handlers.forEach(h => safe(() => inp.off(h[0], h[1])));
    S = null;
  }

  GW.Activities = {
    start: function (scene, opts) {
      opts = opts || {};
      if (!scene || !scene.add) return;
      teardown();
      const world = opts.world || {}, fr = (GW.Sprites && GW.Sprites.FRAME) || {};
      const blocked = new Set();
      [world.blocked, opts.extraBlocked].forEach(src => {
        if (src && typeof src.forEach === 'function') src.forEach(k => blocked.add(String(k)));
      });
      S = {
        scene, spots: world.spots || {}, blocked, layout: opts.layout || world.layout || (GW.World && GW.World.DEFAULT_LAYOUT) || {},
        actors: [], critters: [], hits: [], handlers: [], eggFired: {}, chats: [], chatN: 0, claims: {}, fb: {}, band: bandOf(DAY_START),
        t: DAY_START, getTime: opts.getTime, onEgg: opts.onEgg, onInfo: opts.onInfo, fw: num(fr.w, 26), fh: num(fr.h, 36),
        selected: null, focus: null, drag: false, down: null, waterDepth: 0, now: 0, rig: null, rate: 1 / DAY_MS, quietUntil: 0, bornN: 0,
      };
      if (typeof S.getTime === 'function') S.band = bandOf(num(safe(() => S.getTime(), DAY_START), DAY_START));
      let chars = Array.isArray(opts.characters) && opts.characters.length ? opts.characters : null;
      if (!chars && GW.Sprites && Array.isArray(GW.Sprites.CHARACTERS) && GW.Sprites.CHARACTERS.length) chars = GW.Sprites.CHARACTERS;
      chars = (chars || FALLBACK_CHARS).filter(Boolean).slice(0, 12);
      const arch = assignArch(chars);
      chars.forEach((ch, i) => { const a = safe(() => makeActor(S.actors.length, ch, arch[i]), null); if (a) S.actors.push(a); });
      const eggs = Array.isArray(opts.eggs) ? opts.eggs : [];
      if (opts.ambient !== false) safe(() => buildCritters(eggs));
      safe(() => buildHits(eggs));
      safe(wireInput);
      if (scene.events && typeof scene.events.once === 'function') safe(() => scene.events.once('shutdown', teardown));
    },

    update: function (time, delta) {
      if (!S || !S.scene) return;
      const dt = Math.min(100, Math.max(0, delta || 0));
      S.now += dt;
      const t0 = S.t;
      if (typeof S.getTime === 'function') S.t = num(safe(() => S.getTime(), S.t), S.t);
      else S.t = (S.t + dt / DAY_MS) % 1;
      const dT = (S.t - t0 + 1) % 1;                    // day fraction per ms, measured (jumps ignored)
      if (dt > 0 && dT > 0 && dT < 0.005) S.rate += (dT / dt - S.rate) * 0.1;
      const band = bandOf(S.t);
      // A big jump in time (the Skip ahead button) replans everyone; a natural change of band lets current tasks finish.
      const jumped = S.lastT != null && Math.abs(S.t - S.lastT) > 0.02 && Math.abs(S.t - S.lastT) < 0.98;
      S.lastT = S.t;
      if (jumped) { S.quietUntil = S.now + QUIET_MS; safe(clearBubbles); }
      if (band !== S.band) {
        S.band = band;
        S.actors.forEach(a => {
          a.si = 0;
          if (a.cur && (a.cur.kind === 'home' || a.cur.phase === 'wait' || a.cur.routine)) safe(() => { finish(a, a.cur); a.path = []; });
        });
      }
      const night = nightK(S.t);
      S.actors.forEach(a => {
        a.moved = false;
        safe(() => tickHall(a));
        safe(() => { stepActor(a, dt); setAnim(a, a.moved ? 'walk' : (a.cur && a.cur.phase === 'act' ? a.cur.anim : 'idle')); });
        safe(() => { place(a, time || 0); tickUi(a, dt); });
      });
      safe(layoutBubbles);
      S.critters.forEach(c => safe(() => tickCritter(c, dt, night)));
      safe(() => tickRig(dt));
      safe(() => tickDummy(dt));
      safe(() => tickFocus(dt));
    },

    meet: function (who, cell, from) { return safe(() => meet(who, cell, from)); },          // v52: js/guests.js
    chats: function () { return S ? S.chats.map(c => ({ id: c.id || null, who: c.members.map(i => S.actors[i].arch), open: c.open })) : []; },
    describe: function (id) { const a = findActor(id); return a ? a.activity : ''; },

    list: function () { return S ? S.actors.map(infoOf) : []; },

    inHall: function () { return inRoom('hall'); },

    inLibrary: function () { return inRoom('library'); },

    inRoyal: function () { return inRoom('royal'); },

    inBarracks: function () { return inBarracks(); },

    focus: function (id) {
      const a = findActor(id);
      if (!a) return null;
      S.selected = a;
      S.focus = { a, zooming: true };
      return infoOf(a);
    },

    unfocus: function () { if (S) { S.focus = null; S.selected = null; } },

    // v11 (js/festival.js): on=true sends every villager to the fountain; on=false returns them to their routines.
    festival: function (on) {
      if (!S) return false;
      if (on && !S.fest) {
        S.fest = { cells: festCells() };
        S.actors.forEach(a => safe(() => { showProp(a, null); if (a.cur) finish(a, a.cur); a.path = []; a.si = 0; }));
      } else if (!on && S.fest) {
        S.fest = null;
        S.actors.forEach(a => safe(() => { if (a.cur && a.cur.kind === 'festival') { finish(a, a.cur); a.path = []; } a.si = 0; }));
      }
      return !!S.fest;
    },
    cheer: function (n) {                     // v11: up to n visible villagers shout a cheer (replaces the oldest bubbles)
      if (!S) return 0;
      const live = S.actors.filter(a => !a.hidden && !a.moved);
      let c = 0;
      for (let i = 0; i < (n || 2) && live.length; i++) { const a = live.splice(Math.floor(Math.random() * live.length), 1)[0]; say(a, FEST_LINES[Math.floor(Math.random() * FEST_LINES.length)], true); c++; }
      return c;
    },
    festivalOn: function () { return !!(S && S.fest); },

    setTime: function (t) { if (S) S.t = ((Number(t) % 1) + 1) % 1; },

    stats: function () {
      if (!S) return { villagers: 0, acting: 0, visible: 0, critters: {}, focus: null, band: '', fishing: null, drill: null };
      const critters = {};
      S.critters.forEach(c => { critters[c.kind] = (critters[c.kind] || 0) + 1; });
      return {
        villagers: S.actors.length, acting: S.actors.filter(isActing).length, visible: S.actors.filter(a => !a.hidden).length,
        critters, focus: S.focus ? S.focus.a.id : null, band: BAND_KEYS[S.band], fishing: fishStats(), drill: dummyStats(),
        bubbles: { visible: S.actors.filter(a => a.bubble && !a.hidden).length, quiet: S.now < S.quietUntil },
      };
    },

    CATCHES: CATCHES.map(c => ({ id: c.id, name: c.name, kind: c.kind, weight: c.w })),
  };
})();
