/* Griffinwood Village - js/interior-ranch.js (v31)
 * The stable at Dustspur Ranch, on the Sallow Flats (js/sallow.js opens it with GW.Interior.go('dustspur-stable')).
 * Four stalls along the back wall with name boards: Drizzle, Gale, Mostly Sunny, Light Fog Later. Gale and Light Fog Later
 * stay in (they do not like weather); Drizzle and Mostly Sunny are out in the corral by day and come in at night, so a horse is
 * never in two places at once. A hay loft ladder, a tack wall, Corliss's barometer (egg: dustspur-weather-names), and her cot.
 * Corliss Dunn is here whenever she is not out on the ranch (GW.Flats.corlissOut), and sleeps on the cot (shared sleeper).
 * Registers with GW.Interior.addRoom(); load after js/interior.js. All art, names and jokes are original.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, poly = L.poly, halo = L.halo;
  var OUT = C.OUT, IRON = C.IRON;
  var GEOM = { nx: 6, ny: 5, wh: 100 }, DU = 40, DOORY = DU / 16 + 0.75;
  var PL = ['#9a6c42', '#7a5232', '#ba8a58', '#5a3a22', '#d8aa78'];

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
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(40,20,20,' + (a || 0.28) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }
  function W(wall, a, out, z) { return wall === 'R' ? P(a, out, z) : P(out, a, z); }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function out(t) { try { if (GW.Flats && GW.Flats.corlissOut) return !!GW.Flats.corlissOut(t); } catch (e) { /* fall back */ } t = tm(t); return t >= 0.24 && t < 0.82; }
  function sleeping(t) { t = tm(t); return t >= 0.86 || t < 0.22; }

  // the stalls, along the back (right) wall; the cot in the front-right corner
  var STALLS = [{ x0: 0.2, name: 'DRIZZLE', coat: '#9c9ca6', mane: '#e8e8ee', night: true }, { x0: 1.55, name: 'GALE', coat: '#34303a', mane: '#0c0a0e' },
    { x0: 2.9, name: 'MOSTLY SUNNY', coat: '#d0aa52', mane: '#f8f0d8', night: true, blaze: true }, { x0: 4.25, name: 'LIGHT FOG LATER', coat: '#d8d6dc', mane: '#d0d0da' }];
  var SW = 1.35, SD = 1.35;
  var F = { COT: { x0: 4.6, y0: 3.1, x1: 5.75, y1: 4.8 }, BARO: 30, HAY: { x0: 2.7, y0: 3.7, x1: 3.6, y1: 4.5 } };
  var ART = null;
  function headCanvas(st) {                           // a horse's head and neck looking over the stall door (24 x 26, drawn facing left-down)
    var o = mk(24, 26), g = o.g;
    function px(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
    px(9, 10, 8, 14, st.coat); px(5, 4, 9, 9, st.coat); px(2, 8, 6, 5, st.coat); px(3, 12, 4, 1, '#2a1a14'); px(6, 6, 1, 1, '#140c08');
    px(10, 1, 2, 4, st.coat); px(14, 4, 3, 12, st.mane); px(9, 3, 3, 2, st.mane);
    if (st.blaze) px(5, 6, 2, 6, '#f4f0e8');
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(13, 12, 4, 12);
    return o.c;
  }
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var K = L.roomKit({
      seed: 6161, door: { u0: DU }, noWindow: true,
      planks: ['#a88458', '#987448', '#7a5a38', '#6a4a2c', '#c49a68'],
      wallPaint: function (Fn, D, len, lit, r2) {                          // vertical boards, with battens
        var WHt = 100, v, i;
        for (i = 0; i < len; i += 6) { Fn(i, 0, 5, WHt, D(PL[(i / 6) % 2 ? 0 : 2])); Fn(i + 5, 0, 1, WHt, D(PL[3])); }
        Fn(0, 30, len, 3, D(PL[1])); Fn(0, 70, len, 3, D(PL[1]));
        for (i = 0; i < len * 3; i++) Fn(r2() * len | 0, r2() * WHt | 0, 1, 1, D(PL[3]));
        for (v = 0; v < 8; v++) Fn(r2() * len | 0, 90 + (r2() * 10 | 0), 2, 1, D('#e0c070'));                  // wisps of hay up near the loft
      },
      decor: function (WR, WL) {
        // name boards over the stalls (right wall)
        STALLS.forEach(function (st) {
          var u = st.x0 * 16 + 4, w = SW * 16 - 8;
          WR.F(u - 1, 62, w + 2, 9, WR.D('#3a2a1c')); WR.F(u, 63, w, 7, WR.D('#e8d8b0'));
          for (var k = 0; k < Math.min(st.name.length, Math.floor(w / 2.4)); k++) if (st.name[k] !== ' ') WR.F(u + 2 + k * 2.4, 65, 1, 3, WR.D('#6a3a1a'));
        });
        // the tack wall (left wall, back end): two saddles on pegs, bridles, a coil of rope
        [14, 30].forEach(function (u) { WL.F(u, 48, 12, 6, WL.D('#7a3a22')); WL.F(u + 1, 46, 10, 3, WL.D('#9a4a2a')); WL.F(u + 5, 54, 2, 8, WL.D('#5a2a14')); });
        WL.F(10, 36, 1, 14, WL.D('#3a2a1a')); WL.F(8, 36, 5, 4, WL.D(IRON[1])); WL.F(46, 36, 1, 14, WL.D('#3a2a1a'));
        for (var c = 0; c < 6; c++) WL.F(54 + c, 40 + (c % 2) * 2, 1, 8 - (c % 3), WL.D('#c8a870'));
        // Corliss's barometer (left wall, by the door): a round brass dial, and a chalk list of horse names under it
        var bu = F.BARO; WL.F(bu - 6, 40, 13, 13, WL.D('#8a6a2a')); WL.F(bu - 5, 41, 11, 11, WL.D('#f4ead0')); WL.F(bu, 42, 1, 5, WL.D('#3a2a1c')); WL.F(bu + 1, 45, 3, 1, WL.D('#c8403a'));
        WL.F(bu - 7, 56, 15, 12, WL.D('#2a2a2a')); for (var k2 = 0; k2 < 4; k2++) WL.F(bu - 5, 58 + k2 * 2.5, 6 + (k2 * 3) % 7, 1, WL.D('#e8e8e0'));
        // a little window on the right wall, high up: the windpump turning against the sky
        WR.F(78, 82, 14, 10, WR.D('#3e2616')); WR.F(79, 83, 12, 8, '#9ad0e8'); WR.F(84, 84, 1, 6, '#5a4a3a'); WR.F(82, 85, 5, 1, '#c8c0b0');
      }
    });
    var g = K.g, gg = K.gg, art = K.art, add = function (s) { art.statics.push(s); return s; }, i;
    // ---- the stalls: low partition boards between them and half doors at the front
    art.heads = [];
    STALLS.forEach(function (st, j) {
      var x0 = st.x0, x1 = x0 + SW;
      for (i = 0; i < 6; i++) { var hp = P(x0 + 0.3 + i * 0.16, 0.5 + (i % 3) * 0.2, 0); R(g, hp[0] - 4, hp[1] - 2, 8, 2, i % 2 ? '#e0bc68' : '#c8a050'); }   // straw on the stall floor
      if (j > 0) box(g, x0 - 0.04, 0.0, x0 + 0.04, SD, 0, 36, '#a07848', '#7a5232', '#5a3a22');                               // partition
      box(g, x0 + 0.05, SD - 0.06, x1 - 0.05, SD + 0.04, 0, 24, '#ba8a58', '#9a6c42', '#7a5232');                              // the half door
      var cr = P(x0 + 0.2, SD, 12), cr2 = P(x1 - 0.2, SD, 12); L.line(g, cr[0], cr[1], cr2[0], cr2[1] - 6, '#5a3a22'); L.line(g, cr[0], cr[1] - 6, cr2[0], cr2[1], '#5a3a22');   // the X brace
      var hd = P(x0 + SW / 2, SD - 0.15, 24); art.heads.push({ x: hd[0], y: hd[1], c: headCanvas(st), night: !!st.night, name: st.name });
      var z = boxRect(x0, 0, x1, SD, 0, 40, 1);
      add({ x: z.x, y: z.y, w: z.w, h: z.h, texts: [
        st.name === 'DRIZZLE' ? 'DRIZZLE\'S stall. By day she is out in the corral. By night she is in here, dreaming of a light rain that never quite arrives.' :
        st.name === 'GALE' ? 'GALE, a black horse, in his stall. He does not like weather. He was named for one. He has never forgiven anyone.' :
        st.name === 'MOSTLY SUNNY' ? 'MOSTLY SUNNY\'S stall. Gold, with a white blaze. Out in the corral by day. A little cloudy in the afternoons.' :
        'LIGHT FOG LATER, a pale grey horse, dozing. She is always about to do something. Later.'] });
    });
    shadowOn(g, 2.9, 1.5, 70, 6, 0.18);
    // ---- the hay loft ladder (left of the stalls, against the right wall's far end) and a hay pile
    var lx = 5.7; for (i = 0; i < 9; i++) { var a1 = P(lx, 0.1, i * 11 + 4), a2 = P(lx + 0.25, 0.1, i * 11 + 4); L.line(g, a1[0], a1[1], a2[0], a2[1], '#c49058'); }
    var lb = P(lx, 0.1, 0), lt = P(lx, 0.1, 100), rb = P(lx + 0.25, 0.1, 0), rt = P(lx + 0.25, 0.1, 100); L.line(g, lb[0], lb[1], lt[0], lt[1], '#7e5430'); L.line(g, rb[0], rb[1], rt[0], rt[1], '#7e5430');
    var lz = boxRect(lx - 0.1, 0, lx + 0.35, 0.3, 0, 100, 2); add({ x: lz.x, y: lz.y, w: lz.w, h: lz.h, texts: ['A ladder up to the hay loft. At the top, a sign: "NO HORSES IN THE LOFT. (THIS MEANS YOU, GALE.)"'] });
    var H = F.HAY; shadowOn(g, 3.15, 4.1, 18, 7);
    box(g, H.x0, H.y0, H.x1, H.y1, 0, 16, '#e0bc68', '#c8a050', '#a88038'); for (i = 0; i < 30; i++) { var hp2 = P(H.x0 + Math.random() * 0.9, H.y0 + Math.random() * 0.8, 16); R(g, hp2[0], hp2[1], 2, 1, i % 2 ? '#f0d488' : '#a88038'); }
    var hz = boxRect(H.x0, H.y0, H.x1, H.y1, 0, 16, 2); add({ x: hz.x, y: hz.y, w: hz.w, h: hz.h, texts: ['A bale of hay. Good hay. Corliss says the Dune Drifters\' horses can have some, when the strike is over. They know. They are holding out for apples.'] });
    // ---- Corliss's cot (front-right corner), headboard painted first
    var B = F.COT; shadowOn(g, (B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, 20, 10);
    box(g, B.x0, B.y0, B.x1, B.y0 + 0.1, 0, 30, '#7e5430', '#5e3a20', '#3e2616');                                          // headboard first
    box(g, B.x0, B.y0, B.x1, B.y1, 0, 10, '#7e5430', '#5e3a20', '#3e2616');
    box(g, B.x0 + 0.05, B.y0 + 0.1, B.x1 - 0.05, B.y1 - 0.05, 10, 14, '#d8ccb0', '#c8b898', '#a89878');
    var QC = ['#8a4a3a', '#a85a44', '#c8a050'];
    poly(g, [P(B.x0 + 0.06, B.y0 + 0.75, 15), P(B.x1 - 0.06, B.y0 + 0.75, 15), P(B.x1 - 0.06, B.y1 - 0.08, 15), P(B.x0 + 0.06, B.y1 - 0.08, 15)], QC[0]);
    poly(g, [P(B.x0 + 0.06, B.y1 - 0.08, 15), P(B.x1 - 0.06, B.y1 - 0.08, 15), P(B.x1 - 0.06, B.y1 - 0.08, 10), P(B.x0 + 0.06, B.y1 - 0.08, 10)], '#6a3a2a');
    var pl = P((B.x0 + B.x1) / 2, B.y0 + 0.4, 16); ell(g, pl[0], pl[1], 9, 4, OUT); ell(g, pl[0], pl[1], 8, 3, '#f4f0e8');
    box(g, B.x0, B.y1 - 0.08, B.x1, B.y1, 0, 16, '#7e5430', '#5e3a20', '#3e2616');                                         // low footboard
    art.sleepBed = { B: B, quilt: QC, key: 'dustspur-stable', ok: sleeping };
    var bz = boxRect(B.x0, B.y0, B.x1, B.y1, 0, 30, 2);
    add({ x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['Corliss\'s cot, in the corner of the stable. "I sleep better with the horses breathing. Gale snores. It sounds like weather. It is very restful."'] });
    // ---- the barometer (egg), the tack wall, the window, the lantern
    var bp = W('L', F.BARO / 16, 0, 46);
    art.statics.unshift({ x: bp[0] - 9, y: bp[1] - 10, w: 18, h: 30, egg: 'dustspur-weather-names', text: 'Corliss\'s barometer, with a chalk list underneath: FAIR - Mostly Sunny. CHANGE - Light Fog Later. RAIN - Drizzle. STORMY - Gale. Every horse on the ranch is named off this dial. There is one name left: VERY DRY. It is waiting for the right foal.' });
    art.eggs['dustspur-weather-names'] = { sx: bp[0], sy: bp[1] - 14 };
    var tz = W('L', 1.4, 0, 50); add({ x: tz[0] - 18, y: tz[1] - 14, w: 36, h: 24, texts: ['The tack wall: two saddles, two bridles, a coil of rope. Two saddles for four horses. "Gale and Light Fog Later do not get ridden," says a note. "They get visited."'] });
    var wz = W('R', 85 / 16, 0, 86); add({ x: wz[0] - 10, y: wz[1] - 8, w: 20, h: 14, texts: ['Through the little high window: the windpump, turning against a very large sky.'] });
    var lp = P(3.0, 2.6, 86); R(g, lp[0], lp[1] - 24, 1, 24, '#3a2a1a'); R(g, lp[0] - 3, lp[1], 7, 8, '#3a3a40'); R(g, lp[0] - 2, lp[1] + 1, 5, 6, '#ffd890'); halo(gg, lp[0], lp[1] + 4, 60, '#ffc070', 0.45); art.flames.push([lp[0], lp[1] + 4, 6100]);
    // ---- the way out
    var door = W('L', DU / 16 + 0.75, 0, 0);
    add({ id: 'stable-door', x: door[0] - 14, y: door[1] - 56, w: 26, h: 52, stop: true, fn: function (sc) {
      sc.say('Back out into the sun. It is very bright out there. It is always very bright out there.', door[0], door[1] - 58, 'parch'); L.sfx('door');
      setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'dustspur-stable') GW.Interior.close(); } catch (e) { /* stays */ } }, 550);
    } });
    L.finishKit(K);
    art.keepOut = [];
    ART = art; return art;
  }
  function overlays() { var o = {}; ['day', 'dusk', 'night', 'door', 'shaft'].forEach(function (k) { o[k] = mk(1, 1).c; }); return o; }

  var CORLISS = L.prep({ key: 'ranch-corliss', skin: 0xc88a62, hair: 0xd8d0c8, dress: 0x8a4a3a, hem: 0x6a3a2a, shawl: 0x3a4a6a, shoe: 0x5a3a20, hat: 0xc8a060, beard: null, short: true, apron: 0xe8dcc0, glasses: false, pin: 0xf0cc30, sprig: 0xc8a060, eye: 0x2b1c30 });
  GW.Interior.addRoom({
    key: 'dustspur-stable', geom: GEOM, building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 },
    zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Stable', sub: 'Dustspur Ranch, on the Sallow Flats', subClosed: 'Gale and Light Fog Later, dozing. Corliss is out on the ranch.',
    paint: paint, overlays: overlays, closed: function () { return false; },
    windowLine: function () { return 'Through the little high window: the windpump, turning against a very large sky.'; },
    build: function (sc) {
      sc.ambOn = true; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience('cottage'); } catch (e) { /* optional */ }
      var off = function () { if (sc.ambOn) { sc.ambOn = false; try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(null); } catch (e) { /* optional */ } } };
      sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* tick covers it */ }
      // the horses' heads over the stall doors (Drizzle and Mostly Sunny only at night: by day they are out in the corral)
      var A = sc.A || function (o) { return o; }, cr = L.crisp, art = sc.art;
      sc.heads = (art && art.heads || []).map(function (h, j) {
        var key = 'gwi-ranch-head' + j; cr(sc, key, h.c);
        return { img: A(sc.add.image(h.x, h.y, key).setOrigin(0.5, 1).setDepth(sc.depthAt ? sc.depthAt(STALLS[j].x0 + SW / 2, SD - 0.05) : 120)), night: h.night, ph: j * 900 };
      });
    },
    tick: function (sc, dt, t) {
      if (sc.closing && sc.ambOff) sc.ambOff();
      var night = !out(t), now = (sc.time && sc.time.now) || Date.now();
      (sc.heads || []).forEach(function (h) { h.img.setVisible(!h.night || night); h.img.y = Math.round(h.img.y) + 0; h.img.setScale(1, 1 + (Math.floor((now + h.ph) / 1700) % 3 === 0 ? 0.03 : 0)); });
      L.sleepTick(sc, dt, t);
    },
    people: [{
      name: 'Corliss Dunn', role: 'Rancher, Dustspur Ranch', look: CORLISS, leaveAct: 'Heading out to the corral', awayAct: 'Out on the ranch',
      present: function (t) { return !out(t); }, start: function (t) { return sleeping(t) ? 'bed' : 'stalls'; },
      spots: { door: { x: 0.55, y: DOORY, face: 'left' }, mid: { x: 2.6, y: 2.6, face: 'down', act: 'Pacing between the stalls', wait: [600, 900] },
        stalls: { x: 2.3, y: 1.75, face: 'up', anim: 'reach', act: 'Saying goodnight to every horse, by name', wait: [6000, 9000] },
        baro: { x: 1.0, y: 1.9, face: 'left', anim: 'reach', act: 'Tapping the barometer (it says FAIR; it always says FAIR)', wait: [4000, 6000] },
        hay: { x: 3.15, y: 3.3, face: 'down', anim: 'reach', act: 'Pulling hay from the bale', wait: [4000, 6000] },
        bed: { x: 4.25, y: 3.9, face: 'right', anim: 'sit', act: 'Asleep on her cot, listening to the horses breathe', wait: [12000, 18000] } },
      edges: { door: ['mid'], mid: ['door', 'stalls', 'baro', 'hay', 'bed'], stalls: ['mid', 'baro'], baro: ['mid', 'stalls'], hay: ['mid', 'bed'], bed: ['mid', 'hay'] },
      next: function (at, t) { if (sleeping(t)) return 'bed'; var pool = ['stalls', 'stalls', 'baro', 'hay'].filter(function (s) { return s !== at; }); return pool[(Math.random() * pool.length) | 0]; },
      lines: {
        stalls: ['"Night, Drizzle. Night, Gale. Night, Mostly Sunny. Night, Light Fog Later. ...Light Fog Later? She is asleep. She will say goodnight later."'],
        baro: ['"Fair. It says fair. It has said fair for nine years. I tap it anyway. It is good manners."'], hay: ['"Gale gets the first armful. If he does not, there is weather."'],
        bed: ['Zzz... light fog... later... zzz.'], mid: ['"Mind the straw. Mind Gale. Gale minds you."'],
        click: ['"Corliss Dunn. Come in, come in. Mind the doors: Gale can open his. He cannot close it. Nobody can close it. It is a whole thing."', '"Four horses, four kinds of weather. I am saving the last name on the dial for the right foal. VERY DRY. It will be a very good horse."'],
        arrive: ['"In for the night. The flats get cold quick. The horses do not mind. I mind."'], leave: ['"Out to the corral. Drizzle has been waiting. She does not say so. She just stands there, being drizzly."']
      }
    }]
  });
})();
