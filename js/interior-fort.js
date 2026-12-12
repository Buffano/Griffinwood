/* Griffinwood Village - js/interior-fort.js (v30)
 * The guardhouse of Fort Thistlewatch on Thistledown Way (js/westroad.js opens it with GW.Interior.go('fort-guardhouse')).
 * A log guardroom and bunkroom: two bunks, the sergeant's ledger desk, a stove with a kettle, a big map of the road
 * ("HERE BE BANDITS (POLITE)"), and a rack of wooden practice swords. Sergeant Hobb Tally is here whenever he is not up the
 * watchtower (GW.Road.sergeantOut), and sleeps in the lower bunk at night (shared sleeper, GW.Interior._lib.sleepTick).
 * Egg: fort-ledger-names. Registers with GW.Interior.addRoom(); load after js/interior.js. All art, names and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo;
  var OUT = C.OUT, IRON = C.IRON, GOLD = C.GOLD;
  var GEOM = { nx: 6, ny: 5, wh: 100 }, DU = 40, DOORY = DU / 16 + 0.75;
  var LOG = ['#7e5430', '#5e3a20', '#a0703e', '#3e2616', '#c49058'];

  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(40,20,40,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function out(t) { try { if (GW.Road && GW.Road.sergeantOut) return !!GW.Road.sergeantOut(t); } catch (e) { /* fall back */ } t = tm(t); return (t >= 0.30 && t < 0.47) || (t >= 0.55 && t < 0.78); }
  function sleeping(t) { t = tm(t); return t >= 0.86 || t < 0.26; }

  var F = { BUNK: { x0: 0.05, y0: 0.3, x1: 1.4, y1: 1.9 }, DESK: { x0: 3.0, y0: 0.15, x1: 4.2, y1: 0.85 }, STOVE: { x0: 5.0, y0: 0.15, x1: 5.75, y1: 0.85 }, RACK: { x0: 0.05, y0: 4.1, x1: 0.55, y1: 4.8 } };
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var K = L.roomKit({
      seed: 3030, door: { u0: DU }, noWindow: true,
      planks: ['#9a7a54', '#8a6a46', '#6a4e32', '#5a4028', '#b8946a'],
      wallPaint: function (Fn, D, len, lit, r2) {                         // horizontal logs with chinking between them
        var WHt = 100, v, i;
        for (v = 0; v < WHt; v += 7) { Fn(0, v, len, 6, D(LOG[(v / 7) % 2 ? 0 : 2])); Fn(0, v + 5, len, 1, D(LOG[1])); Fn(0, v + 6, len, 1, D('#c8b890')); Fn(0, v, len, 1, D(LOG[4])); }
        for (i = 0; i < len * 4; i++) Fn(r2() * len | 0, r2() * WHt | 0, 1, 1, D(LOG[3]));
        for (i = 6; i < len; i += 52) for (v = 0; v < WHt; v += 7) { Fn(i, v + 1, 3, 4, D(LOG[4])); Fn(i + 1, v + 2, 1, 2, D(LOG[1])); }   // log ends at the corners
      },
      decor: function (WR, WL) {
        // the big map of the road (right wall, over the corner): the road, the fort, the creek, and HERE BE BANDITS (POLITE)
        var u0 = 24, v0 = 40;
        WR.F(u0 - 1, v0 - 1, 24, 28, WR.D('#3a2a1c')); WR.F(u0, v0, 22, 26, WR.D('#e8d8b0'));
        for (var k = 0; k < 20; k++) WR.F(u0 + 1 + k, v0 + 18 - Math.round(k * 0.5) + Math.round(Math.sin(k * 0.6)), 1, 2, WR.D('#b8945a'));
        WR.F(u0 + 11, v0 + 4, 1, 20, WR.D('#4a8aa8')); WR.F(u0 + 14, v0 + 20, 4, 3, WR.D('#7e5430')); WR.F(u0 + 3, v0 + 5, 6, 3, WR.D('#c8403a')); WR.F(u0 + 3, v0 + 2, 8, 1, WR.D('#3a2a1c'));
        WR.F(u0 + 17, v0 + 3, 3, 3, WR.D('#e8c040')); WR.F(u0 + 1, v0 + 23, 10, 1, WR.D('#3a2a1c'));
        // a shelf of report binders over the desk, and a pegged coat and the sergeant's spare helmet by the door (left wall)
        WR.F(52, 56, 18, 2, WR.D('#5e3a20')); [0, 4, 8, 12].forEach(function (b, j) { WR.F(53 + b, 58, 3, 10, WR.D(['#8a2a2a', '#2f5a3a', '#3a4a7a', '#8a6a2a'][j])); });
        WL.F(DU - 18, 52, 2, 2, WL.D(IRON[1])); WL.F(DU - 21, 36, 8, 16, WL.D('#2f5a3a')); WL.F(DU - 10, 52, 2, 2, WL.D(IRON[1])); WL.F(DU - 13, 46, 8, 6, WL.D('#8a8a9a')); WL.F(DU - 12, 45, 6, 1, WL.D('#b0b0c0'));
        // a little window in the left wall, onto the fort yard
        WL.F(14, 46, 16, 14, WL.D('#3e2616')); WL.F(15, 47, 14, 12, '#8ac8e0'); WL.F(15, 47, 14, 4, '#c8e6f8'); WL.F(21, 47, 2, 12, '#3e2616'); WL.F(15, 52, 14, 2, '#3e2616');
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
    // ---- the bunks (headboard painted first, so nothing covers the pillow), the lower one is the sergeant's
    var B = F.BUNK; shadowOn(g, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, 26, 10);
    box(g, B.x0, B.y0, B.x1, B.y0 + 0.1, 0, 60, '#7e5430', '#5e3a20', '#3e2616');                                           // the tall head end (both bunks)
    box(g, B.x0, B.y0, B.x1, B.y1, 0, 10, '#7e5430', '#5e3a20', '#3e2616');                                                   // lower frame
    box(g, B.x0 + 0.05, B.y0 + 0.05, B.x1 - 0.05, B.y1 - 0.05, 10, 15, '#d8ccb0', '#c8b898', '#a89878');                    // mattress
    var QC = ['#2f5a3a', '#3a6a44', '#2f5a3a'];
    poly(g, [P(B.x0 + 0.08, B.y0 + 0.75, 16), P(B.x1 - 0.06, B.y0 + 0.75, 16), P(B.x1 - 0.06, B.y1 - 0.08, 16), P(B.x0 + 0.08, B.y1 - 0.08, 16)], QC[0]);   // army-green blanket
    poly(g, [P(B.x0 + 0.08, B.y1 - 0.08, 16), P(B.x1 - 0.06, B.y1 - 0.08, 16), P(B.x1 - 0.06, B.y1 - 0.08, 11), P(B.x0 + 0.08, B.y1 - 0.08, 11)], '#244a2e');
    var pl = P((B.x0 + B.x1) / 2, B.y0 + 0.4, 17); ell(g, pl[0], pl[1], 10, 4, OUT); ell(g, pl[0], pl[1], 9, 3, '#f4f0e8');
    [[B.x0, B.y1 - 0.08], [B.x1 - 0.08, B.y1 - 0.08]].forEach(function (q) { box(g, q[0], q[1], q[0] + 0.08, q[1] + 0.08, 0, 50, '#7e5430', '#5e3a20', '#3e2616'); });   // the front posts
    box(g, B.x0, B.y0, B.x1, B.y1, 40, 44, '#a0703e', '#7e5430', '#5e3a20');                                                  // the upper bunk
    var rb = P((B.x0 + B.x1) / 2, B.y0 + 1.0, 44); ell(g, rb[0], rb[1] - 3, 12, 4, OUT); ell(g, rb[0], rb[1] - 3, 11, 3, '#8a6a4a'); ell(g, rb[0] - 2, rb[1] - 4, 5, 1, '#a8886a');   // a rolled blanket up top
    box(g, B.x0, B.y1 - 0.08, B.x1, B.y1, 0, 19, '#7e5430', '#5e3a20', '#3e2616');                                            // low footboard
    art.sleepBed = { B: B, quilt: QC, key: 'fort-guardhouse', ok: sleeping };
    var bz = boxRect(B.x0, B.y0, B.x1, B.y1, 0, 60, 2);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['Two bunks. The lower one is the sergeant\'s, made so tight you could bounce a biscuit on it. He has. He wrote it down.', 'The upper bunk is "for reinforcements". There have never been any reinforcements. There is a rolled blanket, waiting.'] });
    // ---- the ledger desk and stool
    var D = F.DESK; shadowOn(g, 3.6, 0.6, 24, 7);
    box(g, D.x0, D.y0, D.x1, D.y1, 0, 20, '#a0703e', '#7e5430', '#5e3a20');
    var lg = P(3.55, 0.5, 20); R(g, lg[0] - 9, lg[1] - 5, 18, 8, OUT); R(g, lg[0] - 8, lg[1] - 4, 8, 6, '#f4ead0'); R(g, lg[0] + 1, lg[1] - 4, 7, 6, '#f0e4c8'); for (i = 0; i < 3; i++) { R(g, lg[0] - 7, lg[1] - 3 + i * 2, 6, 1, '#6a5a4a'); R(g, lg[0] + 2, lg[1] - 3 + i * 2, 5, 1, '#6a5a4a'); }
    R(g, lg[0] + 10, lg[1] - 8, 1, 7, '#e8e0d0'); R(g, lg[0] + 10, lg[1] - 9, 2, 2, '#3a6a8a');                              // a quill and ink
    var cd = P(4.0, 0.45, 20); R(g, cd[0], cd[1] - 8, 3, 8, '#fff1d8'); halo(gg, cd[0] + 1, cd[1] - 9, 24, '#ffc070', 0.5); art.flames.push([cd[0] + 1, cd[1] - 9, 5300]);
    var st = P(3.6, 1.35, 0); R(g, st[0] - 5, st[1] - 9, 10, 3, '#7e5430'); R(g, st[0] - 4, st[1] - 6, 2, 6, '#5e3a20'); R(g, st[0] + 2, st[1] - 6, 2, 6, '#5e3a20');
    var dz = boxRect(D.x0, D.y0, D.x1, D.y1, 0, 22, 2);
    add({ x: dz.x, y: dz.y, w: dz.w, h: dz.h, texts: ['The sergeant\'s desk: a candle, a quill, and the Bandit Report, now on page five. Page five says "see page four".', 'A stamp that says APPROVED, a stamp that says NOT APPROVED, and a stamp that says SORRY. The Sorry Lot gave him that one.'] });
    art.statics.unshift({ x: lg[0] - 11, y: lg[1] - 10, w: 22, h: 14, egg: 'fort-ledger-names', text: 'The Fort Thistlewatch traveller ledger. Your name is in it seven times, spelled seven different ways. The sergeant has underlined his favourite.' });
    art.eggs['fort-ledger-names'] = { sx: lg[0] + 6, sy: lg[1] - 12 };
    // ---- the stove and kettle
    var SV = F.STOVE; shadowOn(g, 5.4, 0.6, 14, 5);
    box(g, SV.x0, SV.y0, SV.x1, SV.y1, 0, 22, '#4a4458', '#3a3448', '#2a2638');
    var fd = P(5.4, SV.y1, 8); R(g, fd[0] - 5, fd[1] - 7, 10, 6, '#1a1218'); R(g, fd[0] - 3, fd[1] - 5, 6, 3, '#e8702a'); halo(gg, fd[0], fd[1] - 3, 30, '#ff9a40', 0.5);
    var kt = P(5.4, 0.45, 22); ell(g, kt[0], kt[1] - 5, 6, 4, OUT); ell(g, kt[0], kt[1] - 5, 5, 3, '#6a7488'); R(g, kt[0] + 5, kt[1] - 8, 3, 2, '#6a7488'); art.kettleAt = [kt[0] + 7, kt[1] - 12];
    var pipe = P(5.4, 0.25, 22); R(g, pipe[0] - 2, pipe[1] - 76, 4, 76, '#3a3448');
    var sz = boxRect(SV.x0, SV.y0, SV.x1, SV.y1, 0, 26, 2); add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['A little iron stove with a kettle on it. The kettle is always on. Tea is a duty of the watch.'] });
    // ---- the rack of wooden practice swords
    var RK = F.RACK; shadowOn(g, 0.35, 4.45, 12, 6);                      // against the left wall, by the door
    box(g, RK.x0, RK.y0, RK.x1, RK.y1, 0, 4, '#7e5430', '#5e3a20', '#3e2616'); box(g, RK.x0, RK.y0, RK.x0 + 0.1, RK.y1, 0, 34, '#7e5430', '#5e3a20', '#3e2616');
    for (i = 0; i < 5; i++) { var sw = P(RK.x0 + 0.3, RK.y0 + 0.1 + i * 0.13, 4); R(g, sw[0], sw[1] - 30, 2, 30, '#c8a070'); R(g, sw[0] - 2, sw[1] - 10, 6, 2, '#7e5430'); }
    var rz = boxRect(RK.x0, RK.y0, RK.x1, RK.y1, 0, 34, 2); add({ x: rz.x, y: rz.y, w: rz.w, h: rz.h, texts: ['A rack of wooden practice swords. Five of them. "Real swords frighten the bandits," says a note, "and then they apologise for an hour."'] });
    // ---- the map zone, the window, the coat
    var mz = W('R', 24 / 16, 0, 40); add({ x: mz[0] - 2, y: mz[1] - 30, w: 28, h: 34, kind: 'parch', texts: ['A big map of the road: the castle, the fort, the creek, the closed barrier, and a red box marked HERE BE BANDITS (POLITE).', 'Pinned to the map\'s west edge: "SALLOW FLATS. Beyond: Velmarrow. Beyond that: we have not been told."'] });
    var wz = W('L', 22 / 16, 0, 46); add({ x: wz[0] - 10, y: wz[1] - 16, w: 22, h: 20, texts: ['Through the little window: the fort yard, the watchtower ladder, and the sky.'] });
    // ---- the way out
    var door = W('L', DU / 16 + 0.75, 0, 0);
    add({ id: 'fort-door', x: door[0] - 14, y: door[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) {
      sc.say('Back out to the fort yard. Mind the step. The step is mostly a log.', door[0], door[1] - 58, 'parch'); L.sfx('door');
      setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'fort-guardhouse') GW.Interior.close(); } catch (e) { /* stays */ } }, 550);
    } });
    halo(gg, lg[0], lg[1] - 10, 50, '#ffc070', 0.25);
    L.finishKit(K);
    art.keepOut = [];
    ART = art; return art;
  }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }   // no window glass or door swing to animate here

  var TALLY = L.prep({ key: 'fort-tally', skin: 0xe8b890, hair: 0x6a3a1a, dress: 0x2f5a3a, hem: 0x244a2e, shawl: 0x3a3a48, shoe: 0x2a2018, hat: 0x8a8a9a, beard: 0x6a3a1a, short: true, apron: null, glasses: false, pin: 0xc8902a, sprig: 0xc8902a, eye: 0x2b1c30 });
  GW.Interior.addRoom({
    key: 'fort-guardhouse', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Guardhouse', sub: 'Fort Thistlewatch, on Thistledown Way', subClosed: 'Empty. The kettle is on. The sergeant is up the tower.',
    paint: paint, overlays: overlays, closed: function () { return false; },
    windowLine: function () { return 'Through the little window: the fort yard and the watchtower ladder.'; },
    build: function (sc) {
      sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('cottage'); } catch (e) { /* optional */ }
      var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
      sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
      sc.steam = 1200;
    },
    tick: function (sc, dt, t) {
      if (sc.closing && sc.ambOff) sc.ambOff();
      var art = sc.art; if (art && art.kettleAt) { sc.steam -= dt; if (sc.steam <= 0) { sc.steam = 900 + Math.random() * 900; sc.puff(art.kettleAt[0], art.kettleAt[1], 'gwi-steam', -12, 1600, 5240); } }
      L.sleepTick(sc, dt, t);
    },
    people: [{
      name: 'Sergeant Hobb Tally', role: 'Keeper of Fort Thistlewatch', look: TALLY, leaveAct: 'Climbing up to the watchtower', awayAct: 'Up the watchtower, keeping watch',
      present: function (t) { return !out(t); }, start: function (t) { return sleeping(t) ? 'bed' : 'desk'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 3.0, face: 'down', act: 'Pacing, in a soldierly way', wait: [600, 900] },
        desk: { x: 3.6, y: 1.35, face: 'up', anim: 'sit', act: 'Writing up the bandit report (page five)', wait: [8000, 12000] },
        stove: { x: 5.4, y: 1.35, face: 'up', anim: 'brew', act: 'Making tea (a duty of the watch)', wait: [5000, 7000] },
        map: { x: 2.3, y: 1.05, face: 'up', anim: 'reach', act: 'Adding a bandit sighting to the map', wait: [4000, 6000] },
        rack: { x: 1.05, y: 4.45, face: 'left', anim: 'reach', act: 'Counting the practice swords (still five)', wait: [4000, 5000] },
        bed: { x: 1.75, y: 1.1, face: 'left', anim: 'sit', act: 'Asleep in the lower bunk, at attention', wait: [12000, 18000] } },
      edges: { door: ['mid'], mid: ['door', 'desk', 'stove', 'map', 'rack', 'bed'], desk: ['mid', 'stove', 'map'], stove: ['desk', 'mid'], map: ['mid', 'desk', 'bed'], rack: ['mid'], bed: ['mid', 'map'] },
      next: function (at, t) { if (sleeping(t)) return 'bed'; var pool = ['desk', 'desk', 'stove', 'map', 'rack'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        desk: ['"Traveller, one. Name: ...how do you spell that? Never mind. I shall do my best. My best is not good."'], stove: ['"Tea first. Then the watch. Then more tea. It is in the regulations. I wrote the regulations."'],
        map: ['"Bandits sighted: behind the gorse. Again. Very visible. Very polite. Marked."'], rack: ['"Five. Still five. The bandits borrowed one once. Returned it with a thank-you card."'],
        bed: ['Zzz... halt... who goes there... oh, it is you, biscuit... zzz.'], mid: ['"Mind the map. Mind the swords. Mind the kettle. Mind everything. That is the job."'],
        click: ['"Sergeant Hobb Tally! Welcome to Fort Thistlewatch. Sign the ledger. I will sign it for you. Badly."', '"The road west is safe. Mostly. The bandits will rob you, and then they will apologise, and then they will give you a biscuit."'],
        arrive: ['"Down from the tower! Kettle on!"'], leave: ['"Up the tower. The road will not watch itself. Well. It might. I do not trust it."']
      }
    }]
  });
})();
