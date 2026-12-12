/* Griffinwood Village - js/interior-caravan.js (v31)
 * Inside Auntie Sabra Vell's caravan at Kettle Rock Waystation, on the Rumbleback Mesas (js/mesa.js opens it with
 * GW.Interior.go('kettle-rock-caravan')). Small and snug: painted boards, a tiny stove with the kettle, mug hooks,
 * a fold-down bunk, road maps pinned up, and a sealed jar on the shelf labelled VELMARROW RAIN (egg: velmarrow-rain-jar).
 * Sabra is here whenever she is not out under the awning (GW.Mesa.sabraOut), and sleeps in the bunk at night (shared sleeper).
 * Registers with GW.Interior.addRoom(); load after js/interior.js. All art, names and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
  var OUT = C.OUT;
  var GEOM = { nx: 5, ny: 3, wh: 84 }, DU = 24, DOORY = DU / 16 + 0.75;
  var TEAL = ['#3a8a80', '#2a6a66', '#5aa898', '#1a4a4a', '#7ac4b0'];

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
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(40,20,30,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function out(t) { try { if (GW.Mesa && GW.Mesa.sabraOut) return !!GW.Mesa.sabraOut(t); } catch (e) { /* fall back */ } t = tm(t); return t >= 0.26 && t < 0.84; }
  function sleeping(t) { t = tm(t); return t >= 0.88 || t < 0.24; }

  var F = { BUNK: { x0: 3.5, y0: 0.15, x1: 4.75, y1: 1.75 }, STOVE: { x0: 0.15, y0: 0.15, x1: 0.85, y1: 0.75 }, SHELF: { x0: 1.6, y0: 0.05, x1: 2.9, y1: 0.4 } };
  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var K = L.roomKit({
      seed: 6626, door: { u0: DU }, noWindow: true,
      planks: ['#9a6a42', '#8a5a36', '#6a4428', '#5a3820', '#b8845a'],
      wallPaint: function (Fn, D, len, lit, r2) {                          // teal boards, a gold band, painted red flowers
        var WHt = 84, v, i;
        for (v = 0; v < WHt; v += 5) { Fn(0, v, len, 4, D(TEAL[(v / 5) % 2 ? 0 : 2])); Fn(0, v + 4, len, 1, D(TEAL[3])); }
        Fn(0, 40, len, 3, D('#f0cc30')); Fn(0, 41, len, 1, D('#c8902a'));
        for (i = 6; i < len; i += 14) { Fn(i, 48, 3, 3, D('#d8483f')); Fn(i + 1, 47, 1, 1, D('#f07a6a')); Fn(i + 1, 51, 1, 3, D('#2a6a3a')); }
        for (i = 0; i < len * 2; i++) Fn(r2() * len | 0, r2() * WHt | 0, 1, 1, D(TEAL[1]));
      },
      decor: function (WR, WL) {
        // maps of the road pinned up (right wall): Thistledown, the Flats, the Mesas, and a blank one marked VELMARROW (RAIN)
        [[10, '#e8d8b0', '#4a8a3a'], [26, '#f0e4c0', '#d8b878'], [42, '#e8d8b0', '#b8583a']].forEach(function (m) { WR.F(m[0], 50, 13, 14, WR.D('#3a2a1c')); WR.F(m[0] + 1, 51, 11, 12, WR.D(m[1])); WR.F(m[0] + 2, 56, 9, 2, WR.D(m[2])); WR.F(m[0] + 5, 51, 1, 1, WR.D('#c8403a')); });
        WR.F(58, 50, 13, 14, WR.D('#3a2a1c')); WR.F(59, 51, 11, 12, WR.D('#c8d8e8')); for (var k = 0; k < 6; k++) WR.F(60 + k * 2, 52 + (k % 3), 1, 3, WR.D('#6a8ab8'));
        // mug hooks over the stove (left wall)
        for (var m2 = 0; m2 < 4; m2++) { WL.F(6 + m2 * 6, 58, 1, 3, WL.D('#3a3a40')); WL.F(4 + m2 * 6, 52, 5, 6, WL.D(['#f4f0e8', '#8ac0d8', '#d8a050', '#c8403a'][m2])); WL.F(9 + m2 * 6, 54, 1, 2, WL.D('#3a2a2a')); }
        // a round window (left wall, by the door)
        WL.F(38, 50, 12, 12, WL.D('#3a2a1c')); WL.F(39, 51, 10, 10, '#f0d0b8'); WL.F(39, 57, 10, 4, '#c87a52'); WL.F(43, 51, 2, 10, '#3a2a1c');
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
    // ---- the fold-down bunk (headboard first), a patchwork quilt
    var B = F.BUNK; shadowOn(g, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, 22, 9);
    box(g, B.x0, B.y0, B.x1, B.y0 + 0.08, 0, 34, '#7e5430', '#5e3a20', '#3e2616');
    box(g, B.x0, B.y0, B.x1, B.y1, 12, 18, '#7e5430', '#5e3a20', '#3e2616');                                                // the folded-down board, on chains
    box(g, B.x0 + 0.05, B.y0 + 0.08, B.x1 - 0.05, B.y1 - 0.05, 18, 22, '#e8dcc0', '#d8ccb0', '#b8a890');
    var QC = ['#c8403a', '#f0cc30', '#3a8a80', '#8a4a8a'];
    for (i = 0; i < 4; i++) poly(g, [P(B.x0 + 0.06, B.y0 + 0.75 + i * 0.25, 23), P(B.x1 - 0.06, B.y0 + 0.75 + i * 0.25, 23), P(B.x1 - 0.06, Math.min(B.y1 - 0.06, B.y0 + 1.0 + i * 0.25), 23), P(B.x0 + 0.06, Math.min(B.y1 - 0.06, B.y0 + 1.0 + i * 0.25), 23)], QC[i]);
    var pl = P((B.x0 + B.x1) / 2, B.y0 + 0.4, 23); ell(g, pl[0], pl[1], 9, 4, OUT); ell(g, pl[0], pl[1], 8, 3, '#f4f0e8');
    var ch = P(B.x1, B.y1 - 0.05, 18), chT = P(B.x1, B.y1 - 0.05, 60); L.line(g, ch[0], ch[1], chT[0], chT[1], '#6a6a74');
    art.sleepBed = { B: { x0: B.x0, y0: B.y0, x1: B.x1, y1: B.y1 }, quilt: QC, key: 'kettle-rock-caravan', ok: sleeping, depth: 3 };
    var bz = boxRect(B.x0, B.y0, B.x1, B.y1, 0, 34, 2);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['The fold-down bunk, on two chains, with a patchwork quilt. Every patch is from a traveller\'s coat. "Payment," says Sabra, "for the tea. They do not know yet."'] });
    // ---- the stove and the kettle
    var SV = F.STOVE; shadowOn(g, 0.5, 0.5, 12, 5);
    box(g, SV.x0, SV.y0, SV.x1, SV.y1, 0, 22, '#4a4458', '#3a3448', '#2a2638');
    var fd = P(0.5, SV.y1, 8); R(g, fd[0] - 4, fd[1] - 6, 8, 5, '#1a1218'); R(g, fd[0] - 2, fd[1] - 4, 4, 2, '#e8702a'); halo(gg, fd[0], fd[1] - 3, 26, '#ff9a40', 0.5);
    var kt = P(0.5, 0.45, 22); ell(g, kt[0], kt[1] - 5, 6, 4, OUT); ell(g, kt[0], kt[1] - 5, 5, 3, '#c8902a'); R(g, kt[0] + 5, kt[1] - 8, 3, 2, '#c8902a'); art.kettleAt = [kt[0] + 7, kt[1] - 12];
    var pipe = P(0.5, 0.25, 22); R(g, pipe[0] - 2, pipe[1] - 62, 4, 62, '#3a3448');
    var sz = boxRect(SV.x0, SV.y0, SV.x1, SV.y1, 0, 26, 2); add({ x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['A tiny iron stove and a copper kettle. The kettle has been on since before the road was a road. Nobody has ever seen it off.'] });
    // ---- the shelf with jars (the rain jar is the egg)
    var SH = F.SHELF; box(g, SH.x0, SH.y0, SH.x1, SH.y1, 44, 47, '#a0703e', '#7e5430', '#5e3a20');
    var jars = [[1.8, '#d8a050'], [2.15, '#8a4a2a'], [2.5, '#9ad0e8'], [2.75, '#c8d070']];
    jars.forEach(function (j, n) { var p = P(j[0], 0.22, 47); R(g, p[0] - 3, p[1] - 9, 6, 9, OUT); R(g, p[0] - 2, p[1] - 8, 4, 7, j[1]); R(g, p[0] - 3, p[1] - 10, 6, 2, '#6a4a2a'); if (n === 2) { R(g, p[0] - 2, p[1] - 6, 4, 3, '#f4ead0'); for (var d = 0; d < 3; d++) R(g, p[0] - 1 + d, p[1] - 8 + (d % 2), 1, 1, '#ffffff'); } });
    var jp = P(2.5, 0.22, 47);
    art.statics.unshift({ x: jp[0] - 6, y: jp[1] - 14, w: 12, h: 16, egg: 'velmarrow-rain-jar', text: 'A jar on the shelf, sealed with wax and a gold heron: "VELMARROW RAIN. SEALED. DO NOT OPEN INDOORS." Inside, very faintly, it is still raining.' });
    art.eggs['velmarrow-rain-jar'] = { sx: jp[0], sy: jp[1] - 16 };
    var shz = boxRect(SH.x0, SH.y0, SH.x1, SH.y1, 36, 58, 2); add({ x: shz.x, y: shz.y, w: shz.w, h: shz.h, texts: ['A shelf of jars: honey, cinnamon bark, something blue, and pickled lemons. Sabra\'s "pantry". Also her "medicine cabinet". Also her "library".'] });
    // ---- a little table and two stools
    var tb = P(2.3, 1.9, 0); shadowOn(g, 2.3, 1.9, 14, 6);
    box(g, 2.0, 1.6, 2.6, 2.2, 0, 16, '#a0703e', '#7e5430', '#5e3a20');
    var cup = P(2.2, 1.8, 16); ell(g, cup[0], cup[1] - 2, 3, 2, '#f0cc30'); var cup2 = P(2.45, 2.0, 16); ell(g, cup2[0], cup2[1] - 2, 3, 2, '#8ac0d8'); void tb;
    var tz = boxRect(2.0, 1.6, 2.6, 2.2, 0, 16, 2); add({ x: tz.x, y: tz.y, w: tz.w, h: tz.h, texts: ['A little table with two cups: one gold, one blue. The gold one is always for whoever comes next. Today, that is you.'] });
    var mz = W('R', 34 / 16, 0, 56); add({ x: mz[0] - 28, y: mz[1] - 12, w: 70, h: 20, kind: 'parch', texts: ['Maps of the road, pinned up: Thistledown Way, the Sallow Flats, the Mesas. The fourth just says VELMARROW (RAIN), and is mostly blue dots.'] });
    var hk = W('L', 14 / 16, 0, 54); add({ x: hk[0] - 16, y: hk[1] - 10, w: 32, h: 16, texts: ['Four mugs on hooks: white, blue, gold, red. Sabra knows whose is whose. Nobody else is told.'] });
    var lp = P(2.4, 1.0, 70); R(g, lp[0], lp[1] - 14, 1, 14, '#3a2a1a'); R(g, lp[0] - 3, lp[1], 7, 8, '#c8902a'); R(g, lp[0] - 2, lp[1] + 1, 5, 6, '#ffd890'); halo(gg, lp[0], lp[1] + 4, 56, '#ffc070', 0.5); art.flames.push([lp[0], lp[1] + 4, 6200]);
    // ---- the way out
    var door = W('L', DU / 16 + 0.75, 0, 0);
    add({ id: 'caravan-door', x: door[0] - 14, y: door[1] - 50, w: 26, h: 46, stop: true, fn: function (sc) {
      sc.say('Back down the steps, into the wind. Mind the third step. It wobbles. It has always wobbled.', door[0], door[1] - 52, 'parch'); L.sfx('door');
      setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'kettle-rock-caravan') GW.Interior.close(); } catch (e) { /* stays */ } }, 550);
    } });
    L.finishKit(K);
    art.keepOut = [];
    ART = art; return art;
  }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }

  var SABRA = L.prep({ key: 'caravan-sabra', skin: 0x9a6040, hair: 0xe8e0d8, dress: 0x3a6a6a, hem: 0x2a4a4a, shawl: 0xd8483f, shoe: 0x3a2a20, hat: 0x8a2a4a, beard: null, short: false, apron: null, glasses: true, pin: 0xf0cc30, sprig: 0xd8483f, eye: 0x2b1c30 });
  GW.Interior.addRoom({
    key: 'kettle-rock-caravan', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'Kettle Rock Caravan', sub: 'Auntie Sabra Vell\'s, on the Rumbleback Mesas', subClosed: 'Empty, but the kettle is on. Sabra is out under the awning.',
    paint: paint, overlays: overlays, closed: function () { return false; },
    windowLine: function () { return 'Through the round window: red rock, a big sky, and far off, a little grey cloud raining on Velmarrow.'; },
    build: function (sc) {
      sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('cottage'); } catch (e) { /* optional */ }
      var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
      sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
      sc.steam = 1000;
    },
    tick: function (sc, dt, t) {
      if (sc.closing && sc.ambOff) sc.ambOff();
      var art = sc.art; if (art && art.kettleAt) { sc.steam -= dt; if (sc.steam <= 0) { sc.steam = 800 + Math.random() * 800; sc.puff(art.kettleAt[0], art.kettleAt[1], 'gwi-steam', -12, 1600, 5240); } }
      L.sleepTick(sc, dt, t);
    },
    people: [{
      name: 'Auntie Sabra Vell', role: 'Keeper of Kettle Rock Waystation', look: SABRA, leaveAct: 'Going out to the awning', awayAct: 'Out under the awning, pouring tea',
      present: function (t) { return !out(t); }, start: function (t) { return sleeping(t) ? 'bed' : 'stove'; },
      spots: { door: { x: 0.5, y: DOORY, face: 'left' }, mid: { x: 1.6, y: 1.5, face: 'down', act: 'Tidying (moving things from one shelf to another)', wait: [600, 900] },
        stove: { x: 0.6, y: 1.25, face: 'up', anim: 'brew', act: 'Making a pot of tea, the last of the night', wait: [6000, 9000] },
        shelf: { x: 2.3, y: 0.85, face: 'up', anim: 'reach', act: 'Checking the rain jar (still raining)', wait: [4000, 6000] },
        table: { x: 1.7, y: 2.3, face: 'right', anim: 'sit', act: 'At the little table, writing opinions in a notebook', wait: [7000, 10000] },
        bed: { x: 3.25, y: 1.0, face: 'right', anim: 'sit', act: 'Asleep in the bunk, under the patchwork', wait: [12000, 18000] } },
      edges: { door: ['mid'], mid: ['door', 'stove', 'shelf', 'table', 'bed'], stove: ['mid', 'shelf'], shelf: ['mid', 'stove', 'bed'], table: ['mid'], bed: ['mid', 'shelf'] },
      next: function (at, t) { if (sleeping(t)) return 'bed'; var pool = ['stove', 'shelf', 'table', 'table'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        stove: ['"One more pot. There is always one more pot."'], shelf: ['"Still raining in there. Good. If it ever stops I shall write to the Duchess. She will not answer. She will send a cloud."'],
        table: ['"I write down an opinion about everyone who passes. Yours is a good one. I am not telling you what it is. That would spoil it."'],
        bed: ['Zzz... more tea... no, the gold cup... zzz.'], mid: ['"Sit anywhere. Not there. Anywhere else."'],
        click: ['"Come in, come in. Wipe your feet. The mesa gets everywhere. So do opinions. Tea?"', '"I have been to Velmarrow forty times. It rained forty times. I took a jar of it home once. It is still going."'],
        arrive: ['"In for the night. The wind can mind the awning."'], leave: ['"Out to the awning! Somebody will be along. Somebody is always along."']
      }
    }]
  });
})();
