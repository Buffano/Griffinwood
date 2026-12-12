/* Griffinwood Village - js/sallow.js  (v31)  The Sallow Flats: the second stretch of the road to Velmarrow ("2 days")
 * A map at world x offset +60000, built with the road kit in js/roadtrip.js. Reached by walking through the lifted barrier at
 * the west end of Thistledown Way; the road runs on west to the Rumbleback Mesas (js/mesa.js). Painted on the first visit.
 * Plain browser script; attaches GW.Flats. Needs js/roadtrip.js, js/westroad-art.js, js/sallow-art.js. All original.
 *
 * Very sparse: pale sand in soft ripples, a few rocks, one cactus wearing a hat, a line of road stakes (one of them lying down).
 * Dustspur Ranch, north of the road: a windpump, a corral with two of Corliss Dunn's horses by day, a trough, a little stable
 *   (room 'dustspur-stable', js/interior-ranch.js). Corliss names every horse after a weather pattern.
 * The wild herd (five horses, no tack) grazes, gallops across the flats now and then, and drinks at the ranch trough at dusk;
 *   it is never inside the corral, and on every third day it is away on the Mesas (GW.RoadTrip.herdMap).
 * The Dune Drifters: three bandits leading three horses that are on strike (placards: NO HAY NO WAY). They walk. Slowly.
 * Creatures (Bestiary group 'westroad'): sand-whale, mirage-moth, tumble-hog; v31.1: stake-owl, jackalope.
 * Eggs (v31.1 adds stake-owl-peek, jackalope-dusk): cactus-hat, drifters-strike, sandwhale-breach, mirage-water, resting-stake (and dustspur-weather-names, in the stable).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  if (!GW.RoadTrip || !GW.RoadTrip.kit) return;
  var RT = GW.RoadTrip, U = RT._u, clamp = U.clamp, win = U.win, tm = U.tm;

  var ROAD = [[27.9, 3.4], [24.2, 5.2], [20.4, 7.2], [16.6, 8.8], [12.8, 10.6], [9.0, 12.2], [5.0, 13.8], [0.6, 15.6]];
  var L = {
    corral: { gx: 10.0, gy: 4.6, r: 1.9 }, stable: { gx: 12.8, gy: 1.2 }, windpump: { gx: 6.6, gy: 2.9 }, trough: { gx: 8.2, gy: 7.4 },
    sign: { gx: 26.4, gy: 2.2 }, ranchSign: { gx: 14.6, gy: 6.4 }, hay: { gx: 15.3, gy: 2.4 },
    ranchPath: [[13.2, 9.9], [13.4, 7.2], [13.7, 4.6], [13.8, 3.0]],
    cactus: { gx: 25.0, gy: 10.6 }, ring: { gx: 17.4, gy: 11.8 },
    graze: [22.4, 13.4], gallop: [[22.4, 13.4], [21.2, 11.0], [21.2, 9.2], [22.6, 5.2], [22.0, 2.8], [24.8, 2.6], [24.4, 6.0], [23.4, 10.4], [22.4, 13.4]],
    drink: [[7.5, 8.3], [8.3, 8.5], [9.1, 8.6], [6.8, 7.8], [9.6, 9.0]],
    drift: [[12.4, 15.8], [8.6, 16.7], [4.6, 16.8], [8.2, 15.3]],
    whale: [[1.5, -2.6], [16.5, -2.6]],
    hog: [[26.5, 12.0], [21.5, 15.6], [16.0, 17.0]],
    tumble: [[27.5, 8.0], [14.0, 17.4]]
  };
  function inCorral(gx, gy, pad) { return Math.hypot(gx - L.corral.gx, gy - L.corral.gy) < L.corral.r + (pad || 0); }
  function inStable(gx, gy, pad) { pad = pad || 0; return gx > L.stable.gx - pad && gx < L.stable.gx + 2.0 + pad && gy > L.stable.gy - pad && gy < L.stable.gy + 1.4 + pad; }
  var HERD = [{ id: 'cirrus', coat: 'grey', name: 'a grey mare', off: [0, 0] }, { id: 'tumble', coat: 'bay', blaze: true, off: [-0.9, 0.5] }, { id: 'scree', coat: 'dun', off: [0.7, 0.8] },
    { id: 'ember', coat: 'chestnut', socks: true, off: [-0.5, -0.8] }, { id: 'patch', coat: 'pinto', off: [0.9, -0.5] }];

  function corlissOut(t) { return win(t, 0.24, 0.82); }
  function lotAsleep(t) { return win(t, 0.86, 0.22); }

  var Flats = GW.Flats = RT.kit({
    name: 'Flats', OX: 60000, COLS: 28, ROWS: 18, ROAD: ROAD, prefix: 'fl', amb: 'north', snow: 0.35,
    title: 'Day 2 · The Sallow Flats', role: 'Two days from Velmarrow', blurb: 'Sand, sky, stakes, and one cactus in a hat. Somewhere out there, a windpump is creaking.',
    start: { east: [24.0, 6.6], west: [4.4, 12.6] },
    tints: { winter: 0xe4e8f4, autumn: 0xffe0b0 },
    ground: ground, build: build, tick: tick, list: list, ambient: ambient, season: seasonFn, clear: clear
  });
  Flats.layout = L; Flats.inCorral = inCorral; Flats.corlissOut = function (t) { var S = Flats._state(); return corlissOut(t == null ? S.t : t); };

  // ---------- ground: pale sand in long soft ripples, a compacted road with ruts, a trampled ranch yard ----------
  function ground(K, u, v, px, py, hp) {
    var IA = K.IA, f = IA.fbm(u * 0.3 + 4, v * 0.3 + 1), rip = Math.sin((u * 0.55 + v * 0.95) * 3.2 + f * 5), m = 0;
    var SAND = [0xc8ae78, 0xd4ba84, 0xdec894, 0xe8d6a6, 0xf2e4ba];
    var dOut = Math.max(-u, -v, u - K.COLS, v - K.ROWS, 0), wD = clamp(dOut / 4, 0, 1), dn = Math.sin((u * 0.35 - v * 0.2) * 1.6 + f * 3);   // ripples near, big soft dunes beyond
    var si = 2 + f * 1.6 - 0.8 + (rip > 0.82 ? 1 : rip < -0.85 ? -1 : 0) * (1 - wD) + dn * 0.9 * wD + (hp < 0.05 ? -1 : hp > 0.97 ? 1 : 0), col = SAND[clamp(Math.round(si), 0, 4)];
    var outside = dOut > 0.6;
    var rd = K.segDist(u, v, ROAD), pd = K.segDist(u, v, L.ranchPath);
    if (Math.hypot(u - L.corral.gx, v - L.corral.gy) < L.corral.r + 0.2) { col = hp < 0.2 ? 0x9a7a52 : IA.fbm(u * 3, v * 3) > 0.5 ? 0xae8e62 : 0xb89a6c; m = 1; }   // the corral floor
    if (Math.hypot((u - 13.8) * 0.8, v - 3.6) < 1.4 || Math.hypot(u - L.windpump.gx - 0.6, v - L.windpump.gy - 0.6) < 0.9) { col = hp < 0.3 ? 0xb49a6c : 0xc2a878; m = 1; }   // the yard
    if (pd < 0.3 + (IA.fbm(u * 3, v * 3) - 0.5) * 0.2) { col = hp < 0.2 ? 0xae9068 : 0xc0a47a; m = 1; }
    if (Math.hypot(u - L.trough.gx, v - L.trough.gy - 0.4) < 1.0) { col = hp < 0.4 ? 0xa88a5e : 0xb89a6a; m = 1; }
    if (rd < 0.58 + (IA.fbm(u * 2.5, v * 2.5) - 0.5) * 0.25) {
      col = hp < 0.1 ? 0xb09468 : IA.fbm(u * 1.8, v * 1.8) > 0.5 ? 0xccb284 : 0xc4a87a;
      if (Math.abs(rd - 0.22) < 0.05 && hp < 0.7) col = 0xa88c62;                                                   // cart ruts
      m = 1;
    }
    if (Math.hypot(u - L.ring.gx, v - L.ring.gy) < 1.0) { col = hp < 0.3 ? 0xa48a62 : 0xb49a6e; m = 1; }
    return [col, m];
  }

  // ---------- build ----------
  var SIGN_LINES = ['A signpost: VELMARROW, 2 DAYS. Under it, a smaller arm: DUSTSPUR RANCH (HORSES, WEATHER). Under that: "GO HOME (IT IS ALLOWED)".'];
  var WHALE_LINES = ['Far out in the dunes, a fin glides through the sand like it is water. A Sand-Whale. It is in no hurry. Nothing out here is.', 'The fin turns, slowly, as if it heard you. Then it carries on. Sand-Whales are very polite but very busy.'];
  var MOTH_NO = ['A pale moth with one pink spot and one blue one. A Mirage-Moth. It flutters round the cactus, waiting for noon.', 'The Mirage-Moth settles on the cactus\'s hat, then decides against it.'];
  var HOG_LINES = ['A tumbleweed rolls past, stops, and unrolls into a hedgehog. It looks at you. It looks very embarrassed. A Tumble-hog.', 'The Tumble-hog rolls itself up again and pretends very hard to be a tumbleweed. You pretend very hard to believe it.'];
  var CACTUS_LINES = ['A cactus, wearing a straw hat. Nobody knows who gave it the hat. The cactus is not saying.', 'The cactus in the hat. It has one pink flower. It is wearing it like a buttonhole.'];
  var STAKE_LINES = ['Road stakes, one every so often, to show where the road is when the sand moves it. Some are missing. The sand took them. It gives them back eventually.'];
  function build(K) {
    var S = K.S, SA = GW.SallowArt, WR = K.WR, sc = S.scene, i;
    S.L = L;
    // the scenery: rocks, scrub (kept clear of the road, the ranch, the herd's ground and the paths)
    var r = K.IA.rng(6060), placed = [];
    var reserved = [[L.corral.gx, L.corral.gy, L.corral.r + 1.0], [L.stable.gx + 1.0, L.stable.gy + 0.7, 2.0], [L.windpump.gx, L.windpump.gy, 1.4], [L.trough.gx, L.trough.gy + 0.4, 1.8],
      [L.sign.gx, L.sign.gy, 1.2], [L.ranchSign.gx, L.ranchSign.gy, 1.0], [L.hay.gx, L.hay.gy, 1.0], [L.cactus.gx, L.cactus.gy, 1.4], [L.ring.gx, L.ring.gy, 1.6], [L.graze[0], L.graze[1], 2.6], [24.6, 9.2, 0.8], [18.8, 9.4, 0.8], [6.8, 14.4, 0.8], [15.4, 8.1, 0.8]];
    function free(gx, gy, rr) {
      if (K.segDist(gx, gy, ROAD) < 1.1 + rr || K.segDist(gx, gy, L.ranchPath) < 0.8 + rr || K.segDist(gx, gy, L.gallop) < 0.9 + rr || K.segDist(gx, gy, L.drift.concat([L.drift[0]])) < 0.9 + rr) return false;
      if (K.segDist(gx, gy, [[13.8, 3.0], [12.4, 3.0], [10.4, 1.3], [8.0, 2.4], [7.3, 3.6]]) < 0.7 + rr || K.segDist(gx, gy, [[13.8, 3.0], [12.6, 5.2], [11.8, 6.9], [10.2, 7.9], [8.6, 8.7], [7.4, 8.4]]) < 0.7 + rr) return false;
      if (reserved.some(function (s) { return Math.hypot(gx - s[0], gy - s[1]) < s[2] + rr; })) return false;
      return !placed.some(function (p) { return Math.hypot(gx - p[0], gy - p[1]) < p[2] + rr; });
    }
    for (i = 0; i < 400 && placed.length < 26; i++) {
      var gx = 0.4 + r() * (K.COLS - 0.8), gy = 0.4 + r() * (K.ROWS - 0.8), k = r(), n = (r() * 4) | 0;
      if (!free(gx, gy, 0.3)) continue;
      var im = k < 0.35 ? K.put('rock' + n + (k < 0.12 ? 'b' : ''), SA.rock(n + 2, k < 0.12), gx, gy) : K.put('scrub' + n, SA.scrub(n + 1), gx, gy);
      if (r() < 0.5) im.setFlipX(true); if (k >= 0.35) S.leafy.push(im);
      placed.push([gx, gy, k < 0.12 ? 0.8 : 0.5]);
    }
    S.placed = placed;
    // far scenery beyond the edge: a few big rocks and cacti on the dunes, kept off the playfield
    for (var y = -8; y <= K.ROWS + 6; y += 3) for (var x = -8; x <= K.COLS + 6; x += 3) {
      var ex = x + (r() - 0.5) * 2, ey = y + (r() - 0.5) * 2;
      if (ex > -0.8 && ex < K.COLS + 0.6 && ey > -0.8 && ey < K.ROWS + 0.6) continue;
      if (K.segDist(ex, ey, [[29.5, 2.6], [27.9, 3.4]]) < 2 || K.segDist(ex, ey, [[0.6, 15.6], [-1.6, 16.4]]) < 2) continue;
      var p = K.iso(ex, ey); if (K.hidesPlayfield(p, 60)) continue;
      if (p.x < K.BOUNDS.x - 40 || p.x > K.BOUNDS.x + K.BOUNDS.w + 40 || p.y < K.BOUNDS.y + 30 || p.y > K.BOUNDS.y + K.BOUNDS.h + 60) continue;
      if (r() < 0.7) continue;
      var kk = r(); if (kk < 0.6) K.put('erock' + (kk * 6 | 0), SA.rock((kk * 6 | 0) + 20, kk < 0.3), ex, ey); else S.leafy.push(K.put('escrub' + (kk * 4 | 0), SA.scrub((kk * 4 | 0) + 7), ex, ey));
    }
    // road stakes along the north verge, every so often; one lying down having a rest (egg)
    S.stakes = [];
    for (var s = 0.4; s < ROAD.length - 1.2; s += 0.62) {
      if (h2i(s) < 0.22) continue;
      var a = K.roadAt(s), b = K.roadAt(s + 0.05), dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, nx = dy / dl, ny = -dx / dl;   // to the left of travel = north side
      var sx = a[0] - nx * 0.95, sy = a[1] - ny * 0.95;
      if (Math.abs(s - 2.65) < 0.3) { S.restStake = { gx: sx, gy: sy }; continue; }
      if (inCorral(sx, sy, 0.6) || K.segDist(sx, sy, L.ranchPath) < 0.5) continue;
      S.stakes.push(K.put('stake' + ((s * 10) | 0) % 5, SA.stake(false, (s * 10) | 0), sx, sy)); (S.stakePos = S.stakePos || []).push([sx, sy, s]);
    }
    if (S.restStake) {
      var rs = S.restStake; S.restUp = false;
      S.restKeys = [K.tex('fl-stake-lying', SA.stake(true).c), K.tex('fl-stake-up', SA.stake(false, 3).c)];
      S.restImg = K.put('stake-lying', SA.stake(true), rs.gx, rs.gy); var rp = K.iso(rs.gx, rs.gy);
      K.zone('reststake', rp.x, rp.y - 8, 44, 26, { label: 'A road stake, lying down', pri: 6, act: function (z) {
        if (S.restUp) { K.zsay(z, 'The stake is standing up straight now, doing its job. It looks tired but proud.'); return; }
        S.restUp = true; var P1 = SA.stake(false, 3); S.restImg.setTexture(S.restKeys[1]).setOrigin(P1.ax / P1.c.width, P1.ay / P1.c.height);
        K.zsay(z, 'A road stake, lying down in the sand, having a rest. You give it a nudge. It gets up, dusts itself off, and stands to attention. "Sorry. Long road."'); K.egg('resting-stake');
        root.setTimeout(function () { S.restUp = false; if (S.restImg) { var P0 = SA.stake(true); S.restImg.setTexture(S.restKeys[0]).setOrigin(P0.ax / P0.c.width, P0.ay / P0.c.height); } }, 40000);
      } });
    }
    var sp0 = K.iso(18.6, 7.2); K.zone('stakes', sp0.x, sp0.y - 18, 60, 30, { lines: STAKE_LINES, pri: 1 });
    // the ranch
    buildRanch(K);
    buildBeasts(K);
    // the cactus in the hat (egg) and the Mirage-Moth that lives round it
    S.cactusKeys = [K.tex('fl-cactus0', SA.cactus(false).c), K.tex('fl-cactus1', SA.cactus(true).c)];
    S.cactusImg = K.put('cactus0', SA.cactus(false), L.cactus.gx, L.cactus.gy); S.cactusN = 0; S.leafy.push(S.cactusImg);
    K.shadow(L.cactus.gx + 0.2, L.cactus.gy + 0.1, 40, 14);
    var cp = K.iso(L.cactus.gx, L.cactus.gy);
    K.zone('cactus', cp.x, cp.y - 56, 50, 100, { label: 'A cactus in a hat', pri: 5, act: function (z) {
      S.cactusN++;
      if (S.cactusN % 3 === 0) { S.cactusImg.setTexture(S.cactusKeys[1]); S.tipT = 3500; K.zsay(z, 'The cactus tips its hat to you. Just a little. Then it puts it back, as if nothing happened. Something happened.'); K.egg('cactus-hat'); }
      else K.zsay(z, CACTUS_LINES[(S.cactusN - 1) % CACTUS_LINES.length]);
    } });
    var MO = SA.moth(); S.moth = K.creature('moth', { frames: { fly: MO.frames.fly } }, L.cactus.gx + 0.4, L.cactus.gy - 0.2); S.moth.zh = 60;
    S.mirage = K.putAt('mirage', MO.mirage, cp.x + 34, cp.y - 120, K.DEPTH.glow - 10).setAlpha(0);
    S.moth.zone = K.zone('moth', 0, 0, 34, 30, { label: 'Mirage-Moth', pri: 7, act: function (z) {
      K.sight('mirage-moth');
      if (win(S.t, 0.42, 0.58)) { S.mirT = 4200; K.zsay(z, 'It is noon, and the Mirage-Moth opens its wings. Between them, shimmering, a little picture of the thing you want most: a tall glass of cold water. Of course.'); K.egg('mirage-water'); }
      else K.zsay(z, K.cyc(MOTH_NO, z));
    } });
    // the Sand-Whale, out in the far dunes
    var SW = SA.sandwhale(); S.whale = K.creature('whale', SW, L.whale[0][0], L.whale[0][1]); S.whale.zh = 14; S.whale.u = 0.3; S.whale.dir = 1; S.whale.depthFix = true;
    S.whale.zone = K.zone('whale', 0, 0, 70, 50, { label: 'A fin in the dunes', pri: 5, act: function (z) {
      K.sight('sand-whale');
      if (S.breachT > 0) { K.zsay(z, 'The Sand-Whale breaches! Up out of the dunes it rolls, enormous and grey and gentle, and lands with a great soft WHUMPH of sand. You saw it. Hardly anybody sees it.'); K.egg('sandwhale-breach'); }
      else K.zsay(z, K.cyc(WHALE_LINES, z));
    } });
    // the Tumble-hog, and plain tumbleweeds in autumn
    var TH = SA.tumblehog(); S.hog = K.creature('hog', TH, L.hog[0][0], L.hog[0][1]); S.hog.zh = 12; S.hog.wait = 9000; S.hog.sitT = 0;
    S.hog.zone = K.zone('hog', 0, 0, 34, 28, { label: 'A tumbleweed?', pri: 6, act: function (z) { K.sight('tumble-hog'); S.hog.sitT = 3500; S.hog.moving = false; S.hog.wait = Math.max(S.hog.wait, 3500); K.zsay(z, K.cyc(HOG_LINES, z)); } });
    S.tweeds = [0, 1].map(function (j) { var k0 = [0, 1, 2, 3].map(function (f) { return K.tex('fl-tweed' + f, SA.tumbleweed(f).c); }); var im = K.reg(sc.add.image(0, 0, k0[0]).setOrigin(0.5, 0.9).setScale(2)); return { img: im, keys: k0, u: j * 0.5, sp: 0.000035 + j * 0.00001 }; });
    // the signpost, and the ways on, back and home
    K.put('sign', WR.signpost(false), L.sign.gx, L.sign.gy);
    var gp = K.iso(L.sign.gx, L.sign.gy);
    K.zone('signpost', gp.x, gp.y - 50, 70, 80, { label: 'Signpost · go home to Griffinwood', pri: 4, act: function (z) { K.zsay(z, SIGN_LINES[0]); K.home(); } });
    var ep = K.iso(ROAD[0][0] + 0.3, ROAD[0][1] - 0.2); K.zone('east', ep.x, ep.y - 20, 110, 80, { label: 'The road east · back to Thistledown Way', pri: 4, act: function () { K.hop('east'); } });
    var wp = K.iso(ROAD[ROAD.length - 1][0] + 0.3, ROAD[ROAD.length - 1][1] + 0.1); K.zone('west', wp.x, wp.y - 20, 110, 80, { label: 'The road west · to the Rumbleback Mesas', pri: 4, act: function () { K.hop('west'); } });
    // people and horses
    buildPeople(K); buildHerd(K); buildDrifters(K);
  }
  function h2i(s) { return GW.IslandArt.h2((s * 100) | 0, 77); }

  // ---------- Dustspur Ranch ----------
  var CORRAL_LINES = ['Dustspur Ranch\'s corral. Two horses inside, a water bucket, and a sign on the gate: "PLEASE CLOSE THE GATE. THE HORSES CAN OPEN IT. THEY CANNOT CLOSE IT."'];
  var PUMP_LINES = ['A windpump, creaking round, pulling water up from somewhere deep and cold. It creaks in three notes. Corliss says it is practising.', 'The windpump\'s tail vane is painted red, so the wind knows which way to come from.'];
  var TROUGH_LINES = ['The ranch trough. Outside the corral, so the wild herd can drink at dusk. Corliss leaves it full for them. "They are not mine. They are the weather\'s."'];
  var STABLE_LINES = ['The stable at Dustspur Ranch. A weathervane on the roof, a horseshoe over the door, and a smell of hay and leather.'];
  function buildRanch(K) {
    var S = K.S, SA = GW.SallowArt, WR = K.WR, C = L.corral, sc = S.scene;
    var cBack = SA.corral(C.r, false), cFront = SA.corral(C.r, true), cp = K.iso(C.gx, C.gy);
    K.putAt('corral-back', cBack, cp.x, cp.y, (C.gx + C.gy - C.r * 1.414) * 10);
    K.putAt('corral-front', cFront, cp.x, cp.y, (C.gx + C.gy + C.r * 1.414) * 10 + 1);
    K.zone('corral', cp.x, cp.y - 20, 150, 80, { label: 'The corral', lines: CORRAL_LINES, pri: 1 });
    S.stableArt = SA.stable(); K.put('stable', S.stableArt, L.stable.gx, L.stable.gy, K.depth(L.stable.gx + 1.0, L.stable.gy + 0.7));
    var dp = K.iso(L.stable.gx + 1.0, L.stable.gy + 1.4);
    S.stableGlow = K.glow(dp.x, dp.y - 24, 50, 40, '255,200,120'); S.stableGlow.setAlpha(0);
    function goIn(z) { K.goIn('dustspur-stable', z, STABLE_LINES[0]); }
    K.zone('stabledoor', dp.x, dp.y - 24, 50, 50, { label: 'The stable · tap to go in', pri: 4, act: goIn });
    var sp = K.iso(L.stable.gx + 1.0, L.stable.gy + 0.7); K.zone('stable', sp.x, sp.y - 60, 120, 80, { label: 'Dustspur Ranch stable · tap to go in', pri: 2, act: goIn });
    S.pumpKeys = [0, 1, 2, 3].map(function (f) { return K.tex('fl-pump' + f, SA.windpump(f).c); });
    S.pump = K.put('pump0', SA.windpump(0), L.windpump.gx, L.windpump.gy); K.shadow(L.windpump.gx + 0.4, L.windpump.gy + 0.2, 60, 20);
    var pp = K.iso(L.windpump.gx, L.windpump.gy); K.zone('windpump', pp.x, pp.y - 90, 60, 170, { label: 'The windpump', lines: PUMP_LINES, pri: 2 });
    K.put('trough', WR.trough(), L.trough.gx, L.trough.gy); var tp = K.iso(L.trough.gx, L.trough.gy); K.zone('trough', tp.x, tp.y - 10, 60, 30, { pri: 3, lines: TROUGH_LINES });
    K.put('ranchsign', SA.ranchSign(), L.ranchSign.gx, L.ranchSign.gy); var rp = K.iso(L.ranchSign.gx, L.ranchSign.gy);
    K.zone('ranchsign', rp.x, rp.y - 60, 80, 50, { pri: 3, label: 'Dustspur Ranch', lines: ['DUSTSPUR RANCH. HORSES. WEATHER. (MOSTLY WEATHER.) Under it, a horseshoe, open side up, to keep the luck in.'] });
    K.put('hay', SA.hay(), L.hay.gx, L.hay.gy); void sc;
  }

  // ---------- people: Corliss Dunn, Pim Everything, Tibbs ----------
  var CORLISS_LOOK = { id: 'corliss', style: 'sun', hat: 0xc8a060, coat: 0x8a4a3a, skin: 0xc88a62, hair: 0xd8d0c8, accent: 0xf0cc30, sleeve: 0xe8dcc0, pants: 0x3a4a6a, shoe: 0x5a3a20 };
  var CORLISS_LINES = ['"Corliss Dunn, Dustspur Ranch. That grey one is Drizzle. The gold one is Mostly Sunny. The two in the stable are Gale and Light Fog Later."',
    '"I name them for the weather. Out here there is not much weather, so I have to make the most of what there is."',
    '"The wild ones? Not mine. They come to my trough at dusk. I keep it full. It is the neighbourly thing. They are very good neighbours. Very quiet."',
    '"Bandits? The Dune Drifters. Their horses went on strike last spring. Fair enough, too. The hay was terrible."'];
  var C_SPOTS = {
    door: { at: [13.8, 3.0], act: 'Mending a bridle in the stable door', anim: 'idle', face: 'down' },
    pump: { at: [7.4, 3.7], act: 'Checking the windpump (it is practising its creak)', anim: 'idle', face: 'up', via: [[12.4, 3.0], [10.4, 1.3], [8.0, 2.4]] },
    rail: { at: [11.6, 6.3], act: 'Leaning on the corral rail, talking to Drizzle about the weather', anim: 'idle', face: 'up', via: [[12.6, 5.2]] },
    hay: { at: [14.6, 3.4], act: 'Forking hay (Mostly Sunny is watching closely)', anim: 'sweep', face: 'right' },
    trough: { at: [7.4, 8.4], act: 'Topping up the trough for the wild herd', anim: 'sweep', face: 'up', via: [[12.6, 5.2], [11.8, 6.9], [10.2, 7.9], [8.6, 8.7]] }
  };
  function cRoute(a, to) {                         // the ranch yard: from where she is back to the stable door, then out to the spot
    var pts = []; var from = a.spot;
    if (from && from.via) pts = pts.concat(from.via.slice().reverse());
    if (from !== C_SPOTS.door) pts.push(C_SPOTS.door.at);
    if (to.via) pts = pts.concat(to.via);
    pts.push(to.at);
    a.path = pts.map(function (p) { return { x: p[0], y: p[1] }; }); a.spot = to;
  }
  function buildPeople(K) {
    var S = K.S;
    var c = S.corliss = K.walker('corliss', CORLISS_LOOK, 'Corliss Dunn');
    c.tap = function (z) { c.talk = 3200; K.zsay(z, K.cyc(CORLISS_LINES, c.ln)); K.info('corliss', 'Corliss Dunn', 'Rancher, Dustspur Ranch', c.act); };
    c.wait = 3000;
    K.makePim({
      stops: [{ s: 1.0, at: [24.6, 9.2], act: 'Selling a sun hat to the cactus (it already has one)', anim: 'wave', face: 'right' },
        { s: 2.6, at: [18.8, 9.4], act: 'Shaking sand out of the rowing boat', anim: 'idle', face: 'down' },
        { s: 5.6, at: [6.8, 14.4], act: 'Offering the Dune Drifters a very small umbrella', anim: 'wave', face: 'down' },
        { s: 3.6, at: [15.4, 8.1], act: 'Counting his rupees (still none; the sand took them)', anim: 'idle', face: 'down' }],
      camp: { s: 3.0, via: [[17.0, 10.4]], at: [16.8, 12.3], act: 'Camping in the stake ring, using the rowing boat as a sunshade', anim: 'sit' },
      campWin: [0.82, 0.25], campWalk: 'Heading for the stake ring to camp',
      shop: ['"Pim Everything! Today on the Flats: a jar of desert air, forty rupees. Dry. Warm. Slightly sandy. Very authentic."', '"Sand! A whole bag of it! Twelve rupees. No, I did not get it from just there. Well. Near there."', '"A map of the Flats! Seven rupees. It is mostly blank. That is very accurate."'],
      lines: ['"The heat? It is fine. The boat makes shade. The ladder makes a sort of stripy shade. The birdcage makes a very small, birdcage-shaped shade."', '"I sold a sun hat to that cactus last year. Well. I gave it a sun hat. It still owes me."', '"Rupees? Out here? Nobody has rupees out here. Nobody has rupees anywhere. That is what I like about them."'],
      iou: '"The jar of desert air? Sold! Forty rupees. No rupees? An IOU, then." He writes it in the sand, then thinks better of it and writes it on a card: "I.O.U. 40 RUPEES. (NO RUSH. IT IS TOO HOT TO RUSH.) - P. EVERYTHING"'
    });
    var fire = [0, 1, 2, 3].map(function (f) { return K.tex('fl-fire' + f, K.WR.campfire(f).c); }), F0 = K.WR.campfire(0), fp = K.iso(L.ring.gx, L.ring.gy);
    K.put('ring', GW.SallowArt.stakeRing(), L.ring.gx, L.ring.gy, K.depth(L.ring.gx, L.ring.gy) - 1);
    S.fire = fire; S.fireImg = K.reg(S.scene.add.image(fp.x, fp.y, fire[0]).setOrigin(F0.ax / F0.c.width, F0.ay / F0.c.height).setScale(2).setDepth(K.depth(L.ring.gx, L.ring.gy) + 1));
    S.fireGlow = K.glow(fp.x, fp.y - 16, 120, 90, '255,150,70'); S.firePool = K.pool(fp.x, fp.y, 220, 110, '255,170,90');
    K.zone('ring', fp.x, fp.y - 14, 70, 40, { label: 'A ring of road stakes', pri: 3, lines: ['A ring of spare road stakes round a fire pit. Travellers camp here. Somebody has scratched VELMARROW → on one of the stakes, and DUSTSPUR ← on another.'] });
    K.makeTibbs(['"Post! Mind the post! The Flats are the long bit. The pony likes the long bit. It means fewer bridges."', '"Letters for Velmarrow, letters from Velmarrow. The ones from Velmarrow are always damp. Even out here. Especially out here."', '"Can\'t stop! The sand gets in the post if you stop."']);
    // Corliss's two corral horses: Drizzle (grey) and Mostly Sunny (palomino); in the stable at night
    S.ranchHorses = [{ name: 'Drizzle', coat: 'grey' }, { name: 'Mostly Sunny', coat: 'palomino', blaze: true }].map(function (h, j) {
      var set = GW.SallowArt.horse({ coat: h.coat, blaze: h.blaze }), c2 = K.creature('rh' + j, set, L.corral.gx - 0.4 + j * 0.8, L.corral.gy + 0.2);
      c2.name = h.name; c2.zh = 40; c2.alpha = 1; c2.shadow = K.shadow(0, 0, 70, 22); c2.wait = 2000 + j * 3000; c2.pos = [c2.gx, c2.gy];
      c2.zone = K.zone('rh-' + j, 0, 0, 70, 60, { label: h.name, pri: 5, act: function (z) { K.zsay(z, j === 0 ? 'Drizzle, a grey mare, named for a light rain that never quite gets going. She looks at you as if you might be weather.' : 'Mostly Sunny, gold all over with a white blaze. Mostly cheerful. Occasionally, in the afternoon, a little cloudy.'); } });
      return c2;
    });
  }
  function tickPeople(K, dt, time) {
    var S = K.S, c = S.corliss, out = corlissOut(S.t);
    if (c.first == null) { c.first = true; c.spot = C_SPOTS.door; c.x = C_SPOTS.door.at[0]; c.y = C_SPOTS.door.at[1]; c.path = []; c.alpha = out ? 1 : 0; }
    if (!out) { if (c.spot !== C_SPOTS.door && !c.path.length) cRoute(c, C_SPOTS.door); }
    else if (!c.path.length) { c.wait -= dt; if (c.wait <= 0 && c.talk <= 0) { var keys = ['pump', 'rail', 'hay', 'trough', 'rail', 'door'].filter(function (k) { return C_SPOTS[k] !== c.spot; }); if (win(S.t, 0.66, 0.74)) keys = ['trough']; var nx = C_SPOTS[keys[(Math.random() * keys.length) | 0]]; if (nx !== c.spot) cRoute(c, nx); c.wait = 8000 + Math.random() * 6000; } }
    var walking = c.talk > 0 ? false : K.stepWalker(c, dt, 0.9);
    if (c.talk > 0) c.talk -= dt;
    var atDoor = c.spot === C_SPOTS.door && !c.path.length;
    c.alpha = clamp(c.alpha + ((!out && atDoor) ? -dt / 600 : dt / 600), 0, 1);
    var sp = c.spot || C_SPOTS.door;
    c.anim = walking ? 'walk' : (sp.anim || 'idle'); if (!walking && sp.face) c.face = sp.face;
    c.act = !out && atDoor ? 'In the stable for the night' : walking ? (out ? 'Crossing the yard, whistling a weather forecast' : 'Heading into the stable for the night') : sp.act;
    K.drawWalker(c, time);
    // the corral horses wander inside the rails by day; at night they are in the stable
    S.ranchHorses.forEach(function (h, j) {
      var want = out ? 1 : 0; h.alpha = clamp(h.alpha + (want ? dt : -dt) / 900, 0, 1);
      if (!h.moving) { h.wait -= dt; if (h.wait <= 0) { var a = Math.random() * Math.PI * 2, rr = Math.random() * 1.1; h.from = [h.gx, h.gy]; h.to = [L.corral.gx + Math.cos(a) * rr, L.corral.gy + Math.sin(a) * rr]; h.u = 0; h.moving = true; h.img.setFlipX(K.iso(h.to[0], h.to[1]).x < K.iso(h.from[0], h.from[1]).x); } }
      if (h.moving) { var len = Math.hypot(h.to[0] - h.from[0], h.to[1] - h.from[1]) || 1; h.u = Math.min(1, h.u + dt * 0.00045 / len); K.place(h, h.from[0] + (h.to[0] - h.from[0]) * h.u, h.from[1] + (h.to[1] - h.from[1]) * h.u); if (h.u >= 1) { h.moving = false; h.wait = 5000 + Math.random() * 7000; } }
      else K.place(h, h.gx, h.gy);
      h.ft = (h.ft || 0) + dt; var fr = h.moving ? h.keys.trot[Math.floor(time / 140) % 6] : h.keys.graze[Math.floor((time + j * 700) / 900) % 2];
      h.img.setTexture(fr).setAlpha(h.alpha).setVisible(S.active && h.alpha > 0.01).setDepth(K.depth(h.gx, h.gy) + 2);
      var p = K.iso(h.gx, h.gy); h.shadow.setPosition(p.x, p.y).setAlpha(h.alpha * 0.7).setVisible(S.active && h.alpha > 0.01); h.zone.off = h.alpha < 0.5;
    });
  }

  // ---------- the wild herd ----------
  var HERD_LINES = ['The wild herd: five horses, no saddles, no names. Well. Corliss has names for them. She has not told them.', 'One of the wild horses lifts its head, looks at you for a long time, and goes back to grazing. You have been assessed.',
    'The herd moves as one, then stops as one. Somewhere in there is a leader. Nobody knows which. Possibly the grey.'];
  function buildHerd(K) {
    var S = K.S;
    S.herd = HERD.map(function (h, j) {
      var set = GW.SallowArt.horse({ coat: h.coat, blaze: h.blaze, socks: h.socks }), c = K.creature('wild' + j, set, L.graze[0] + h.off[0], L.graze[1] + h.off[1]);
      c.off = h.off; c.zh = 40; c.shadow = K.shadow(0, 0, 72, 22); c.ph = j * 330; c.img.setScale(2.1);
      c.zone = K.zone('wild-' + j, 0, 0, 72, 60, { label: 'The wild herd', pri: 5, act: function (z) { K.zsay(z, K.cyc(HERD_LINES, S.herdLn)); } });
      return c;
    });
    S.herdLn = { n: 0 };
    S.hd = { mode: 'graze', t: 20000, u: 0, x: L.graze[0], y: L.graze[1], path: null };
  }
  function herdHere(K) { return RT.herdMap(K.dayIndex()) === 'Flats'; }
  function tickHerd(K, dt, time) {
    var S = K.S, H = S.hd, here = herdHere(K), dusk = win(S.t, 0.70, 0.80), night = win(S.t, 0.80, 0.24);
    S.herd.forEach(function (c) { c.zone.off = !here; });
    if (!here) { S.herd.forEach(function (c) { c.img.setVisible(false); c.shadow.setVisible(false); }); return; }
    // the leader's state: graze, gallop (a loop across the flats), to the trough (dusk), drink, home (back to the grazing ground)
    function go(path, mode) { H.path = path; H.seg = 0; H.u = 0; H.mode = mode; }
    if (H.mode === 'graze') {
      H.t -= dt;
      if (dusk) go([[H.x, H.y], [18.4, 13.4], [11.8, 9.6], [8.3, 8.9]], 'totrough');
      else if (H.t <= 0 && !night) go(L.gallop, 'gallop');
    } else if (H.mode === 'drink') { if (!dusk) go([[8.3, 8.9], [11.8, 9.6], [18.4, 13.4], L.graze], 'home'); }
    if (H.path) {
      var a = H.path[H.seg], b = H.path[H.seg + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sp = H.mode === 'gallop' ? 0.0024 : 0.0006;
      H.u = Math.min(1, H.u + dt * sp / len); H.x = a[0] + (b[0] - a[0]) * H.u; H.y = a[1] + (b[1] - a[1]) * H.u; H.fx = b[0] - a[0]; H.fy = b[1] - a[1];
      if (H.u >= 1) { H.seg++; H.u = 0; if (H.seg >= H.path.length - 1) { H.path = null; H.mode = H.mode === 'totrough' ? 'drink' : 'graze'; H.t = 30000 + Math.random() * 30000; if (H.mode === 'graze') { H.x = L.graze[0]; H.y = L.graze[1]; } } }
    }
    var moving = !!H.path, gal = H.mode === 'gallop';
    S.herd.forEach(function (c, j) {
      var tx, ty;
      if (H.mode === 'drink') { tx = L.drink[j][0]; ty = L.drink[j][1]; }
      else if (moving) { tx = H.x - (H.fx || 0) / (Math.hypot(H.fx || 1, H.fy || 0) || 1) * j * 0.7 + c.off[1] * 0.4; ty = H.y - (H.fy || 0) / (Math.hypot(H.fx || 1, H.fy || 0) || 1) * j * 0.7 - c.off[0] * 0.4; }
      else { tx = L.graze[0] + c.off[0] + Math.sin(time * 0.0002 + j) * 0.2; ty = L.graze[1] + c.off[1] + Math.cos(time * 0.00017 + j * 2) * 0.15; }
      tx = clamp(tx, 0.4, K.COLS - 0.4); ty = clamp(ty, 0.4, K.ROWS - 0.4);
      if (c.cx == null) { c.cx = tx; c.cy = ty; }
      var k = Math.min(1, dt * (gal ? 0.012 : 0.004)), ox = c.cx, oy = c.cy; c.cx += (tx - c.cx) * k; c.cy += (ty - c.cy) * k;
      var vx = c.cx - ox, vy = c.cy - oy, spd = Math.hypot(vx, vy) / Math.max(1, dt) * 1000;
      if (Math.abs(K.iso(vx, vy).x - K.iso(0, 0).x) > 0.02) c.img.setFlipX(vx - vy < 0);
      K.place(c, c.cx, c.cy);
      var fr = H.mode === 'drink' && spd < 0.15 ? c.keys.drink[0] : spd > 1.2 ? c.keys.gallop[Math.floor((time + c.ph) / 80) % 6] : spd > 0.15 ? c.keys.trot[Math.floor((time + c.ph) / 120) % 6] : c.keys.graze[Math.floor((time + c.ph * 3) / 1100) % 2];
      c.img.setTexture(fr).setVisible(S.active).setAlpha(1);
      var p = K.iso(c.cx, c.cy); c.shadow.setPosition(p.x, p.y).setAlpha(0.7).setVisible(S.active);
    });
  }

  // ---------- the Dune Drifters ----------
  var DRIFT = [
    { id: 'gusty', name: 'Gusty Pike', look: { id: 'gusty', style: 'hood', hat: 0x8a6a3a, coat: 0xa8844a, skin: 0xc88a62, hair: 0x3a2a1a, accent: 0xd8483f, sleeve: 0xa8844a, pants: 0x6a5a3a, shoe: 0x3a2a1a }, coat: 'dun' },
    { id: 'marl', name: 'Marl', look: { id: 'marl', style: 'hood', hat: 0x6a4a5a, coat: 0x8a6a6a, skin: 0xe8b890, hair: 0x8a4a20, accent: 0xf0cc30, sleeve: 0x8a6a6a, pants: 0x4a3a3a, shoe: 0x2a2018 }, coat: 'chestnut' },
    { id: 'dot', name: 'Dot Sallow', look: { id: 'dot', style: 'hood', hat: 0x4a5a6a, coat: 0x6a7a8a, skin: 0xa86a48, hair: 0x1a1210, accent: 0xf0f0e8, sleeve: 0x6a7a8a, pants: 0x3a3a48, shoe: 0x2a2018 }, coat: 'black' }
  ];
  var DRIFT_ROB = ['GUSTY PIKE: "Halt! This is a robbery!" MARL: "A slow one." DOT: "Our horses are on strike." The horses nod, firmly.',
    'They search you for valuables, find sand, and pour it back. GUSTY: "Here. Have some shade instead." He holds his hat over your head for a bit. It is very kind.',
    'MARL: "We used to ride. Now we walk. Very slowly. Out of solidarity." DOT: "And because they will not move any faster."',
    'The Dune Drifters sit down in the sand for a rest. Robbing is tiring work. Being robbed by them is quite restful.'];
  var STRIKE_LINES = ['The horse\'s placard says NO HAY NO WAY. Underneath, smaller: "BETTER HAY. SHORTER DAYS. ONE APPLE, FRIDAYS."', 'You read the placard out loud. The horse stamps once, in agreement. The other two stamp as well. It is a very organised strike.'];
  function buildDrifters(K) {
    var S = K.S;
    S.dr = { u: 0, seg: 0, taps: 0, strike: 0 };
    DRIFT.forEach(function (m, j) {
      var a = K.walker(m.id, m.look, 'The Dune Drifters'); a.alpha = 1; a.tap = drTap; m.a = a;
      var set = GW.SallowArt.horse({ coat: m.coat, placard: true }), h = K.creature('drh' + j, set, L.drift[0][0], L.drift[0][1]); h.zh = 50; h.shadow = K.shadow(0, 0, 70, 22);
      h.zone = K.zone('strike-' + j, 0, 0, 60, 70, { label: 'A horse on strike', pri: 7, act: function (z) { S.dr.strike++; K.zsay(z, STRIKE_LINES[(S.dr.strike - 1) % STRIKE_LINES.length]); if (S.dr.strike === 1 || S.dr.strike % 4 === 0) K.egg('drifters-strike'); } });
      m.h = h;
    });
    function drTap(z) {
      var dr = S.dr; dr.taps++; dr.hold = 5000;
      DRIFT.forEach(function (m) { m.a.talk = 3000; });
      if (lotAsleep(S.t)) { K.zsay(z, 'The Dune Drifters are asleep in a row in the sand, hats over their faces. Their horses are awake, keeping watch. Still on strike, though.'); return; }
      K.zsay(z, DRIFT_ROB[(dr.taps - 1) % DRIFT_ROB.length]);
      K.info('dune-drifters', 'The Dune Drifters', 'Bandits (on foot, in solidarity)', 'Robbing you, slowly');
    }
  }
  function tickDrifters(K, dt, time) {
    var S = K.S, dr = S.dr, asleep = lotAsleep(S.t), P = L.drift;
    if (dr.hold > 0) dr.hold -= dt;
    var moving = !asleep && !(dr.hold > 0);
    if (moving) { var a = P[dr.seg], b = P[(dr.seg + 1) % P.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; dr.u += dt * 0.00018 / len; if (dr.u >= 1) { dr.u = 0; dr.seg = (dr.seg + 1) % P.length; } }
    var A = P[dr.seg], B = P[(dr.seg + 1) % P.length], fx = B[0] - A[0], fy = B[1] - A[1], fl = Math.hypot(fx, fy) || 1, cx = A[0] + fx * dr.u, cy = A[1] + fy * dr.u;
    DRIFT.forEach(function (m, j) {
      var a = m.a, back = j * 1.5, x = cx - fx / fl * back, y = cy - fy / fl * back;
      if (a.talk > 0) a.talk -= dt;
      a.x = x; a.y = y; a.anim = asleep ? 'sit' : a.talk > 0 ? 'wave' : moving ? 'walk' : 'idle'; a.face = moving ? K.faceOf(fx, fy) : 'down';
      a.act = asleep ? 'Asleep in the sand, hat over face' : moving ? 'Walking very slowly, leading a horse on strike' : 'Robbing a traveller, slowly';
      K.drawWalker(a, time);
      var h = m.h, hx = x - fx / fl * 0.7, hy = y - fy / fl * 0.7 + 0.15;
      K.place(h, hx, hy); h.img.setFlipX(fx - fy < 0).setTexture(moving ? h.keys.trot[Math.floor((time + j * 200) / 220) % 6] : h.keys.graze[Math.floor((time + j * 500) / 1200) % 2]).setVisible(S.active);
      var p = K.iso(hx, hy); h.shadow.setPosition(p.x, p.y).setAlpha(0.7).setVisible(S.active);
    });
  }

  // ---------- creatures ----------
  function tickCreatures(K, dt, time) {
    var S = K.S, i;
    // the moth: flutters round the cactus; at noon (if tapped) shows its mirage
    var mo = S.moth, ma = time * 0.0011, mx = L.cactus.gx + Math.cos(ma) * 0.7, my = L.cactus.gy + Math.sin(ma) * 0.4;
    K.place(mo, mx, my, -60 + Math.sin(time * 0.004) * 6); mo.img.setTexture(mo.keys.fly[Math.floor(time / 90) % 2]).setDepth(K.depth(L.cactus.gx, L.cactus.gy) + 5);
    if (S.mirT > 0) { S.mirT -= dt; S.mirage.setAlpha(clamp(Math.min(S.mirT / 500, (4200 - S.mirT) / 400), 0, 0.9) * (0.85 + 0.15 * Math.sin(time * 0.01))); } else S.mirage.setAlpha(0);
    // the cactus puts its hat back
    if (S.tipT > 0) { S.tipT -= dt; if (S.tipT <= 0) S.cactusImg.setTexture(S.cactusKeys[0]); }
    // the Sand-Whale: a fin cruising the far dunes; breaches once a day (0.44-0.47)
    var w = S.whale; w.u += dt * 0.00002 * w.dir; if (w.u > 1) { w.u = 1; w.dir = -1; } if (w.u < 0) { w.u = 0; w.dir = 1; }
    var wx = L.whale[0][0] + (L.whale[1][0] - L.whale[0][0]) * w.u, wy = L.whale[0][1] + Math.sin(w.u * 9) * 0.5;
    var bk = win(S.t, 0.44, 0.47) ? (tm(S.t) - 0.44) / 0.03 : -1; S.breachT = bk >= 0 ? 1 : 0;
    K.place(w, wx, wy); w.img.setDepth(-900).setFlipX(w.dir < 0);
    if (bk >= 0) w.img.setTexture(w.keys.breach[Math.min(3, Math.floor(bk * 5))]); else w.img.setTexture(w.keys.swim[Math.floor(time / 400) % 2]);
    // the Tumble-hog
    var hg = S.hog;
    if (hg.sitT > 0) { hg.sitT -= dt; hg.img.setTexture(hg.keys.sit[0]); }
    else { K.walkBetween(hg, L.hog, dt, 0.0006, 14000); hg.img.setTexture(hg.moving ? hg.keys.roll[Math.floor(time / 110) % 4] : hg.keys.sit[0]); }
    // tumbleweeds, in autumn
    var aut = K.season() === 'autumn';
    for (i = 0; i < S.tweeds.length; i++) {
      var tw = S.tweeds[i]; tw.u = (tw.u + dt * tw.sp) % 1;
      var a = L.tumble[0], b = L.tumble[1], gx = a[0] + (b[0] - a[0]) * tw.u + i * 2, gy = a[1] + (b[1] - a[1]) * tw.u - i * 3, p = K.iso(gx, gy), hop = Math.abs(Math.sin(tw.u * 60)) * 10;
      tw.img.setPosition(p.x, p.y - hop).setDepth(K.depth(gx, gy) + 2).setTexture(tw.keys[Math.floor(time / 120) % 4]).setVisible(S.active && aut).setAlpha(clamp(Math.min(tw.u, 1 - tw.u) / 0.05, 0, 1));
    }
  }

  // ---------- v31.1 beasts: the Stake Owl and the Jackalope ----------
  var OWL_LINES = ['A small round owl pops up out of a hole by a road stake. A Stake Owl. It lives here. The stake is its front door.', 'The Stake Owl looks at you with enormous yellow eyes, then at the stake, then at you, as if to say: the stake is mine, thank you.'];
  var JACK_PATH = [[26.0, 16.4], [21.0, 17.2], [15.5, 17.0], [21.0, 17.2]];
  function buildBeasts(K) {
    var S = K.S, SA = GW.SallowArt; if (!SA.stakeOwl) return;
    var pos = S.stakePos || [], st = pos.filter(function (p) { return p[2] > 3.0 && p[2] < 5.0; })[0] || pos[(pos.length / 2) | 0] || [16.0, 8.0, 3.5];
    var OW = SA.stakeOwl(), ow = S.owl = K.creature('owl', OW, st[0] + 0.35, st[1] + 0.25); ow.zh = 24; ow.taps = 0; ow.ph = 0;
    ow.zone = K.zone('owl', 0, 0, 36, 34, { label: 'A hole by a stake', pri: 7, act: function (z) {
      if (ow.state === 'hole') { K.zsay(z, 'A neat round hole at the foot of a road stake. Something lives down there. Something is listening.'); return; }
      K.sight('stake-owl'); ow.taps++; ow.hold = 3000;
      if (ow.taps % 3 === 0) { K.zsay(z, 'The Stake Owl bobs its head at you: once, twice, three times. Hello, hello, hello. You bob back. It seems very satisfied with the conversation.'); K.egg('stake-owl-peek'); }
      else K.zsay(z, OWL_LINES[(ow.taps - 1) % OWL_LINES.length]);
    } });
    K.place(ow, st[0] + 0.35, st[1] + 0.25);
    var JK = SA.jackalope(), jk = S.jack = K.creature('jack', JK, JACK_PATH[0][0], JACK_PATH[0][1]); jk.zh = 26; jk.wait = 3000;
    jk.zone = K.zone('jackalope', 0, 0, 44, 40, { label: 'Jackalope', pri: 7, act: function (z) { K.sight('jackalope'); jk.wait = Math.max(jk.wait, 2500); jk.moving = false; K.zsay(z, 'A hare with antlers. Little branching antlers, like a sprig of dry thorn. A Jackalope, out at dusk, the only time anyone sees one. It looks at you as if YOU are the strange one.'); K.egg('jackalope-dusk'); } });
  }
  function tickBeasts(K, dt, time) {
    var S = K.S, ow = S.owl, jk = S.jack; if (!ow) return;
    // the owl: in its hole, then peeking, then standing out (out all night); it stays up while you talk to it
    var night = win(S.t, 0.80, 0.24), cyc = (time % 18000) / 18000;
    if (ow.hold > 0) ow.hold -= dt;
    ow.state = night || ow.hold > 0 ? 'out' : cyc < 0.45 ? 'hole' : cyc < 0.78 ? 'peek' : 'out';
    ow.img.setTexture(ow.state === 'hole' ? ow.keys.hole[0] : ow.state === 'peek' ? ow.keys.peek[Math.floor(time / 500) % 2] : ow.keys.out[0]);
    ow.zone.label = ow.state === 'hole' ? 'A hole by a stake' : 'Stake Owl';
    // the jackalope: only at dusk, bounding along the far south edge
    var dusk = win(S.t, 0.68, 0.80), a = dusk ? clamp(Math.min(U.tm(S.t) - 0.68, 0.80 - U.tm(S.t)) / 0.012, 0, 1) : 0;
    if (dusk) { K.walkBetween(jk, JACK_PATH, dt, 0.0018, 4000 + Math.random() * 3000); jk.img.setTexture(jk.moving ? jk.keys.run[Math.floor(time / 100) % 3] : jk.keys.sit[0]); }
    jk.img.setAlpha(a).setVisible(S.active && a > 0.01); jk.zone.off = a < 0.5;
  }

  // ---------- tick, ambient, list ----------
  function tick(K, dt, time) {
    var S = K.S, nk = K.sstep(0.35, 0.8, S.night);
    tickPeople(K, dt, time); K.tickPim(dt, time); K.tickTibbs(dt, time); tickHerd(K, dt, time); tickDrifters(K, dt, time); tickCreatures(K, dt, time); tickBeasts(K, dt, time);
    S.pump.setTexture(S.pumpKeys[Math.floor(time / 180) % 4]);
    var lit = nk > 0.15 || S.dusk > 0.4 || (K.pimHere() && win(S.t, 0.82, 0.25));
    S.fireImg.setTexture(S.fire[lit ? 1 + (Math.floor(time / 140) % 3) : 0]);
    S.fireGlow.setAlpha(lit ? (0.35 + 0.15 * Math.sin(time * 0.01)) * Math.max(0.4, nk) : 0); S.firePool.setAlpha(lit ? 0.7 * nk : 0);
    S.stableGlow.setAlpha(!corlissOut(S.t) ? 0.25 + 0.6 * nk : 0.15 * nk);
  }
  function ambient(K, time) {                       // white and hot at noon, cold blue at night
    var S = K.S, noon = Math.max(0, Math.cos((S.t - 0.5) * Math.PI * 2)), n = S.night;
    if (n > 0.05) S.wash.setTint(0x3a5aa8).setAlpha(0.22 * n).setBlendMode(0);
    else S.wash.setTint(0xfff6e0).setAlpha(0.10 * Math.pow(noon, 3)).setBlendMode(K.BM('ADD'));
  }
  function seasonFn(K, s) { var S = K.S; if (S.stakes) S.stakes.forEach(function (st) { if (s === 'winter') st.setTint(0xe8eef8); else st.clearTint(); }); }
  function clear(K) { var S = K.S; S.cactusN = 0; if (S.owl) S.owl.taps = 0; if (S.dr) { S.dr.taps = 0; S.dr.strike = 0; } }
  function list(K) {
    var S = K.S, out = [];
    if (S.corliss) out.push({ id: 'corliss', name: 'Corliss Dunn', role: 'Rancher, Dustspur Ranch', activity: S.corliss.act });
    if (S.pim && K.pimHere()) out.push({ id: 'pim', name: 'Pim Everything', role: 'Peddler of everything', activity: S.pim.act });
    DRIFT.forEach(function (m) { if (m.a) out.push({ id: m.id, name: m.name, role: 'The Dune Drifters (bandits, on foot)', activity: m.a.act }); });
    var tr = RT.tibbs('Flats', S.t); if (tr) out.push({ id: 'tibbs', name: 'Tibbs', role: 'Postal rider of the West Road', activity: tr.dir > 0 ? 'Riding east with the Velmarrow post' : 'Riding west to Velmarrow with the Griffinwood post' });
    if (herdHere(K)) out.push({ id: '', name: 'The wild herd', role: 'Five horses, no names', activity: S.hd && S.hd.mode === 'drink' ? 'Drinking at the ranch trough' : S.hd && S.hd.mode === 'gallop' ? 'Galloping across the flats' : 'Grazing on the scrub' });
    return out;
  }
})();
