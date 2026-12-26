/* Griffinwood Village - js/westroad.js  (v30)  Thistledown Way: the first stretch of the road west to Velmarrow
 * A map drawn far off in the same Phaser scene (world x offset +54000). Reached through the West Gate in the castle wall
 * (js/buildings.js, wing B, gy 19) and left by the road's east end or the signpost back. Painted on the first visit, behind the fade.
 * v31: the barrier at the west end is up and leads on to the Sallow Flats (GW.RoadTrip.hop); Pim and Tibbs follow the shared road schedule.
 * Plain browser script; attaches GW.Road. Needs js/island-art.js, js/wood-art.js, js/westroad-art.js. All art, names and jokes are original.
 *
 * API: install(scene, { getTime, isFound(id), onEgg(id), onSight(id), onInfo(info) }), update(time, delta), enter() / leave() / active() / ready(),
 *      list() (who is on the road now), sergeantOut(t) (Sergeant Hobb Tally on the watchtower; else he is in the guardhouse room), clear()
 * People: Wendell Pell (road crew of one, 0.27-0.74), Pim Everything (the peddler; walks the road by day, camps by the fort fire at night),
 *   The Sorry Lot (Ned, Ludo, Small Margaret: polite bandits who hide behind bushes far smaller than they are), Tibbs the postal rider
 *   (rides through twice a day), Sergeant Hobb Tally (on the watchtower by day).
 * Creatures (Bestiary group 'westroad'): mossback-tortoise, fern-fox, signpost-sparrow; v31.1: gorse-hare, pebble-newt.
 * Eggs: pell-lunch, pim-jar-of-air, sorry-lot-biscuit, fernfox-fold, mossback-scarecrow (and fort-ledger-names, in the guardhouse room).
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Road = (GW.Road = GW.Road || {});
  var COLS = 28, ROWS = 18, OX = 54000, OY = 0;
  var IA = null, WA = null, WR = null;
  var BOUNDS = { x: OX - 720, y: -320, w: 1760, h: 1220 };
  var DEPTH = { ground: -1100, snow: -1099, shadow: -450, pool: 900020, glow: 900100, tag: 950015 };

  function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
  function depth(gx, gy) { return (gx + gy) * 10; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function tm(t) { return ((t % 1) + 1) % 1; }
  function win(t, a, b) { t = tm(t); return a <= b ? t >= a && t < b : t >= a || t < b; }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Road]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }

  // ---------- layout (grid units; the road runs from the castle at the east (right) to the closed barrier at the west (left)) ----------
  var ROAD = [[27.9, 3.4], [24.5, 4.8], [21.5, 6.6], [18.6, 8.6], [15.5, 9.4], [12.6, 11.05], [9.8, 11.05], [6.8, 13.4], [3.8, 14.6], [0.6, 15.6]];   // v30.1: straight over the bridge (gy 11.05)
  var CREEK = [[11.6, -2], [11.3, 2], [11.9, 5], [11.1, 8], [11.25, 11], [10.7, 14], [11.3, 17], [11.0, 20]];
  var FORT = { x0: 15.5, y0: 0.6, x1: 20.5, y1: 4.4, gate: [17.5, 18.5] };
  var L = {
    cabin: { gx: 15.9, gy: 1.1 }, tower: { gx: 19.2, gy: 0.9 },
    fortPath: [[17.0, 2.9], [18.0, 3.6], [18.0, 4.8], [18.3, 7.3], [18.6, 8.6]],
    campfire: { gx: 16.6, gy: 5.9 }, bench: { gx: 16.2, gy: 6.9 }, notice: { gx: 19.4, gy: 5.0 }, rail: { gx: 21.0, gy: 4.9 }, trough: { gx: 20.6, gy: 5.8 },
    milestone: { gx: 24.6, gy: 4.0 }, lunchbox: { gx: 25.1, gy: 4.35 }, pothole: { gx: 23.0, gy: 5.7 },
    signpost: { gx: 26.6, gy: 2.4 }, barrier: { gx: 1.5, gy: 15.25 }, bridge: { gx: 10.2, gy: 10.6 },
    ferns: [[7.6, 8.6], [14.8, 13.2], [21.8, 11.8], [4.4, 11.0]],
    hide: [[8.4, 16.0], [6.2, 10.4], [2.9, 12.3]],               // all west of the creek (they will not get their feet wet)
    tortoise: [[20.6, 11.8], [23.0, 10.7], [25.4, 9.1], [23.0, 10.7]],
    hare: [[22.6, 14.8], [24.8, 13.6], [19.8, 15.8]], newt: { gx: 10.85, gy: 13.6 },   // v31.1 beasts
    perches: [{ at: 'mile', gx: 24.6, gy: 4.0, z: 28 }, { at: 'sign', gx: 26.6, gy: 2.4, z: 46 }, { at: 'barrier', gx: 1.5, gy: 15.25, z: 44 }]
  };
  Road.layout = L;

  var S = { active: false, ready: false, opts: {}, night: 0, dusk: 0, t: 0.3, objs: [], zones: [] };
  Road.active = function () { return !!S.active; };
  Road.ready = function () { return !!S.ready; };

  // ---------- schedules (shared with the guardhouse room and the villager list) ----------
  function sergeantOut(t) { return win(t, 0.30, 0.47) || win(t, 0.55, 0.78); }
  Road.sergeantOut = function (t) { return sergeantOut(t == null ? S.t : t); };
  function pellOn(t) { return win(t, 0.27, 0.74); }
  function pimCamp(t) { return win(t, 0.82, 0.25); }
  // v31: Tibbs's times come from the shared road schedule (js/roadtrip.js): west through here 0.26-0.34, back east 0.74-0.82
  function tibbsRun(t) { if (GW.RoadTrip && GW.RoadTrip.tibbs) return GW.RoadTrip.tibbs('Road', t); t = tm(t); if (t >= 0.26 && t < 0.34) return { dir: -1, k: (t - 0.26) / 0.08 }; if (t >= 0.74 && t < 0.82) return { dir: 1, k: (t - 0.74) / 0.08 }; return null; }
  function pimHere() { try { return !GW.RoadTrip || GW.RoadTrip.pimMap(dayIndex()) === 'Road'; } catch (e) { return true; } }   // v31: Pim works one road map a day
  function lotAsleep(t) { return win(t, 0.86, 0.22); }

  // ---------- drawing helpers ----------
  function reg(o) { S.objs.push(o); return o; }
  function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function tex(key, canvas) {
    var sc = S.scene;
    if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, canvas); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
    return key;
  }
  function putAt(key, P, x, y, d) { return reg(S.scene.add.image(x, y, tex('wr-' + key, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(d)); }
  function put(key, P, gx, gy, d) { var p = iso(gx, gy); return putAt(key, P, p.x, p.y, d == null ? depth(gx, gy) + 1 : d); }
  function radial(key, size, stops) {
    if (S.scene.textures.exists(key)) return key;
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    S.scene.textures.addCanvas(key, c);
    return key;
  }
  function glow(x, y, w, h, rgb, d) {
    var key = radial('wr-glow-' + rgb.replace(/,/g, '-'), 64, [[0, 'rgba(' + rgb + ',0.9)'], [0.45, 'rgba(' + rgb + ',0.35)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(d == null ? DEPTH.glow : d));
  }
  function pool(x, y, w, h, rgb) {
    var key = radial('wr-pool-' + rgb.replace(/,/g, '-'), 128, [[0, 'rgba(' + rgb + ',0.55)'], [0.5, 'rgba(' + rgb + ',0.2)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setAlpha(0));
  }
  function shadow(gx, gy, w, h) {
    var key = radial('wr-shadow', 96, [[0, 'rgba(10,24,24,0.6)'], [0.6, 'rgba(10,24,24,0.3)'], [1, 'rgba(10,24,24,0)']]);
    var p = iso(gx, gy); return reg(S.scene.add.image(p.x, p.y, key).setDisplaySize(w, h || w * 0.45).setDepth(DEPTH.shadow));
  }
  function segDist(u, v, pts) {
    var best = 99;
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      var d = Math.hypot(u - a[0] - dx * k, v - a[1] - dy * k); if (d < best) best = d;
    }
    return best;
  }
  function inFort(u, v, pad) { pad = pad || 0; return u > FORT.x0 - pad && u < FORT.x1 + pad && v > FORT.y0 - pad && v < FORT.y1 + pad; }
  // the road as a curve: roadAt(s), s from 0 (east end) to ROAD.length - 1 (west end)
  // v30.1: the bridge deck (WR.bridge: 1.9 long along gx, 0.9 wide, deck at 6..9 art px). Anyone on it is lifted onto the planks.
  var BRIDGE_L = 1.9, BRIDGE_W = 0.9;
  function deckLift(gx, gy) {
    var a = gx - L.bridge.gx, b = gy - L.bridge.gy;
    if (a < -0.05 || a > BRIDGE_L + 0.05 || b < 0.05 || b > BRIDGE_W - 0.05) return 0;
    return (6 + 3 * Math.sin(clamp(a / BRIDGE_L, 0, 1) * Math.PI)) * 2;
  }
  function roadAt(s) { s = clamp(s, 0, ROAD.length - 1); var i = Math.min(ROAD.length - 2, Math.floor(s)), k = s - i, a = ROAD[i], b = ROAD[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }

  // ---------- ground ----------
  var GROUND = null;
  function paintGround() {
    if (GROUND) return GROUND;
    var W = BOUNDS.w / 2, H = BOUNDS.h / 2, o = IA.cnv(W, H), id = o.g.createImageData(W, H), d = id.data, mask = new Uint8Array(W * H);
    var X0 = (BOUNDS.x - OX) / 2, Y0 = (BOUNDS.y - OY) / 2, px, py, col;
    var G = [0x3a5a26, 0x4a6c2e, 0x5c7e36, 0x6e8e3e, 0x86a24a, 0x9cb45a];
    for (py = 0; py < H; py++) for (px = 0; px < W; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, hp = IA.h2(px, py), m = 0;
      var gi = 2.6 + (IA.fbm(u * 0.45 + 2, v * 0.45 + 6) - 0.5) * 3 + (hp < 0.08 ? 0.9 : hp < 0.16 ? -0.9 : 0);
      col = G[clamp(Math.round(gi), 0, 5)];
      var f = IA.h2(px >> 1, py >> 1);
      if (f < 0.01) col = [0xf0cc30, 0xffffff, 0xd8a0d0][(hp * 3) | 0]; else if (f > 0.985) col = 0x8a7a4a;
      var rd = segDist(u, v, ROAD), cd = segDist(u, v, CREEK), pd = segDist(u, v, L.fortPath);
      if (inFort(u, v)) { col = hp < 0.2 ? 0x8a7650 : IA.fbm(u * 2, v * 2) > 0.5 ? 0x9a8458 : 0xa48e60; m = 1; }
      if (pd < 0.32 + (IA.fbm(u * 3, v * 3) - 0.5) * 0.2) { col = hp < 0.2 ? 0x9a8058 : 0xb09468; m = 1; }
      if (Math.hypot(u - L.campfire.gx, v - L.campfire.gy) < 1.1) { col = hp < 0.3 ? 0x7a6848 : 0x8e7a54; m = 1; }
      if (rd < 0.62 + (IA.fbm(u * 2.5, v * 2.5) - 0.5) * 0.3) {
        col = hp < 0.12 ? 0xa88a5a : hp > 0.92 ? 0xd8c090 : IA.fbm(u * 1.8, v * 1.8) > 0.5 ? 0xc4a874 : 0xb89a66;   // the dusty road
        if (rd > 0.5 && hp < 0.5) col = 0x9a8058;
        m = 1;
      }
      if (Math.hypot(u - L.pothole.gx, v - L.pothole.gy) < 0.32) col = hp < 0.5 ? 0x6a5638 : 0x7a6444;                 // Wendell Pell's pothole
      if (cd < 0.62 && rd > 0.4) { col = cd < 0.42 ? (IA.fbm(u * 4, v * 4 + S.seedT) > 0.62 ? 0x9ad0e0 : hp < 0.1 ? 0xc8e8f0 : 0x4a8aa8) : 0x5a6a3a; m = 2; }
      if (cd < 0.5 && rd <= 0.4) col = 0x3a6a88;
      var de = Math.min(u + 1.5, v + 1.5, COLS + 1.5 - u, ROWS + 1.5 - v); if (de < 2 && !m) col = G[clamp(Math.round(gi - (2 - de) * 0.9), 0, 5)];
      var k = (py * W + px) * 4; d[k] = col >> 16 & 255; d[k + 1] = col >> 8 & 255; d[k + 2] = col & 255; d[k + 3] = 255; mask[py * W + px] = m;
    }
    o.g.putImageData(id, 0, 0);
    GROUND = { c: o.c, mask: mask, w: W, h: H };
    return GROUND;
  }
  function buildGround() {
    var G = paintGround(), sc = S.scene;
    reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('wr-ground', G.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    var w = IA.cnv(G.w, G.h), id = w.g.createImageData(G.w, G.h), d = id.data;
    for (var y = 0; y < G.h; y++) for (var x = 0; x < G.w; x++) {
      var m = G.mask[y * G.w + x]; if (m === 2) continue;
      if (IA.h2(x * 3, y * 5) > (m ? 0.55 : 0.88)) continue;
      var q = (y * G.w + x) * 4; d[q] = 232; d[q + 1] = 240; d[q + 2] = 248; d[q + 3] = 255;
    }
    w.g.putImageData(id, 0, 0);
    S.snow.push(reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('wr-snow', w.c)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.snow)));
  }

  // ---------- zones and tips (same pattern as the Orchard) ----------
  function zone(id, x, y, w, h, o) {
    o = o || {};
    var z = { id: id, x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2, area: w * h, label: o.label || '', lines: o.lines || [], act: o.act || null, pri: o.pri || 0, n: 0 };
    S.zones.push(z); return z;
  }
  function moveZone(z, x, y) { var w = z.x1 - z.x0, h = z.y1 - z.y0; z.x0 = x - w / 2; z.x1 = x + w / 2; z.y0 = y - h / 2; z.y1 = y + h / 2; }
  function zoneAtPoint(wx, wy) {
    var best = null;
    for (var i = 0; i < S.zones.length; i++) {
      var z = S.zones[i];
      if (z.off || wx < z.x0 || wx > z.x1 || wy < z.y0 || wy > z.y1) continue;
      if (!best || z.pri > best.pri || (z.pri === best.pri && z.area < best.area)) best = z;
    }
    return best;
  }
  function say(x, y, text) {
    var sc = S.scene;
    if (S.tip) { try { S.tip.destroy(); } catch (e) { /* gone */ } S.tip = null; }
    S.lastSaid = text;
    safe('say', function () {
      var t = sc.add.text(x, y, text, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#4a2f1a', backgroundColor: '#f3e3bb', padding: { x: 8, y: 5 }, align: 'center', wordWrap: { width: 250 } });
      t.setOrigin(0.5, 1).setDepth(DEPTH.tag + 5); S.tip = t;
      if (sc.tweens) sc.tweens.add({ targets: t, alpha: 0, delay: 3800, duration: 700, onComplete: function () { safe('tip', function () { t.destroy(); }); if (S.tip === t) S.tip = null; } });
    });
  }
  function zsay(z, text) { say((z.x0 + z.x1) / 2, z.y0, text); }
  function setHover(z) {
    if (z === S.hov) return;
    S.hov = z;
    safe('cursor', function () { S.scene.game.canvas.style.cursor = z ? 'pointer' : ''; });
    if (S.hovTag) { safe('tag', function () { S.hovTag.destroy(); }); S.hovTag = null; }
    if (!z || !z.label) return;
    safe('tag2', function () {
      S.hovTag = S.scene.add.text((z.x0 + z.x1) / 2, z.y0 - 4, z.label, { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f0c860', backgroundColor: '#3d2a63', padding: { x: 7, y: 4 }, align: 'center' }).setOrigin(0.5, 1).setDepth(DEPTH.tag);
    });
  }
  function runZone(z) { if (z.act) z.act(z); else if (z.lines.length) { zsay(z, z.lines[z.n % z.lines.length]); z.n++; } }
  Road._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; runZone(z); return z.id; };
  Road._zones = function () { return S.zones; };
  function cyc(arr, o) { var t = arr[o.n % arr.length]; o.n++; return t; }
  function egg(id) { safe('egg', function () { if (S.opts.onEgg) S.opts.onEgg(id); if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); }); }
  function sight(id) { safe('sight', function () { if (S.opts.onSight) S.opts.onSight(id); }); }
  function sfx(n) { safe('sfx', function () { if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx(n); }); }
  function season() { try { return (GW.Season && GW.Season.get && GW.Season.get()) || 'spring'; } catch (e) { return 'spring'; } }
  function info(id, name, role, activity) { if (S.opts.onInfo) safe('info', function () { S.opts.onInfo({ id: id, name: name, role: role, activity: activity }); }); }

  // ---------- the scrub: short gnarled trees, gorse, ferns, bracken, rocks (kept clear of the road, the creek and the fort) ----------
  function clearOf(gx, gy, rr) {
    if (segDist(gx, gy, ROAD) < 1.3 + rr || segDist(gx, gy, CREEK) < 0.9 + rr || inFort(gx, gy, 1.0 + rr) || segDist(gx, gy, L.fortPath) < 0.9) return false;
    var spots = [[L.campfire.gx, L.campfire.gy, 1.6], [L.bench.gx, L.bench.gy, 1], [L.milestone.gx, L.milestone.gy, 1.2], [L.signpost.gx, L.signpost.gy, 1.2], [L.barrier.gx, L.barrier.gy, 1.6], [L.notice.gx, L.notice.gy, 1], [L.rail.gx, L.rail.gy, 1], [L.trough.gx, L.trough.gy, 1]]
      .concat(L.ferns.map(function (f) { return [f[0], f[1], 1.0]; })).concat(L.hide.map(function (h) { return [h[0], h[1], 1.4]; })).concat(L.tortoise.map(function (t) { return [t[0], t[1], 0.9]; })).concat(L.hare.map(function (h) { return [h[0], h[1], 0.9]; }));
    return !spots.some(function (s) { return Math.hypot(gx - s[0], gy - s[1]) < s[2] + rr; });
  }
  function hidesPlayfield(p, tall) {                          // would a tree here stand in front of the walkable map?
    for (var u = 0.5; u <= COLS - 0.5; u += 1) for (var v = 0.5; v <= ROWS - 0.5; v += 1) {
      var c = iso(u, v);
      if (Math.abs(c.x - p.x) < 80 && c.y < p.y + 6 && c.y > p.y - (tall || 220)) return true;
    }
    return false;
  }
  function under(key, make, gx, gy, flip, list) { var im = put(key, make(), gx, gy); if (flip) im.setFlipX(true); S.leafy.push(im); if (list) list.push(im); return im; }
  function buildScrub() {
    var r = IA.rng(3030), i, n, placed = [];
    var KIND = ['oak', 'oak', 'birch', 'beech'];
    S.gorse = []; S.bracken = [];
    function free(gx, gy, rr) { return clearOf(gx, gy, rr) && !placed.some(function (p) { return Math.hypot(gx - p[0], gy - p[1]) < p[2] + rr; }); }
    // the West Stop tree, which Pim tries to sell a ladder to
    S.ladderTree = [5.2, 12.0];
    var lt = put('tree-ladder', WA.tree('oak', 77, 0.66), S.ladderTree[0], S.ladderTree[1]); S.leafy.push(lt); shadow(S.ladderTree[0] + 0.3, S.ladderTree[1] + 0.1, 100, 40); placed.push([S.ladderTree[0], S.ladderTree[1], 1.0]);
    for (i = 0; i < 260 && placed.length < 16; i++) {
      var gx = 0.5 + r() * (COLS - 1), gy = 0.3 + r() * (ROWS - 0.6);
      if (!free(gx, gy, 0.6)) continue;
      var kind = KIND[(r() * KIND.length) | 0], v = (r() * 3) | 0, s = 0.5 + r() * 0.1;
      var im = put('tree-' + kind + v + Math.round(s * 100), WA.tree(kind, 61 + v * 9 + kind.length, s), gx, gy); if (r() < 0.5) im.setFlipX(true);
      S.leafy.push(im); shadow(gx + 0.35, gy + 0.15, 96, 38); placed.push([gx, gy, 0.9]);
    }
    for (i = 0; i < 500 && S.gorse.length < 40; i++) {
      var ux = 0.3 + r() * (COLS - 0.6), uy = 0.3 + r() * (ROWS - 0.6); if (!free(ux, uy, 0.2)) continue;
      n = (r() * 3) | 0; var g0 = put('gorse' + n, WR.gorse(n + 1, false), ux, uy); var key0 = 'wr-gorse' + n, key1 = tex('wr-gorseb' + n, WR.gorse(n + 1, true).c);
      if (r() < 0.5) g0.setFlipX(true); S.leafy.push(g0); S.gorse.push({ img: g0, k0: key0, k1: key1 }); placed.push([ux, uy, 0.5]);
    }
    for (i = 0; i < 500 && placed.length < 140; i++) {
      var fx = 0.3 + r() * (COLS - 0.6), fy = 0.3 + r() * (ROWS - 0.6); if (!free(fx, fy, 0.1)) continue;
      var k = r(); n = (r() * 3) | 0;
      if (k < 0.4) under('fern' + n, function () { return WA.fern(n + 11); }, fx, fy, r() < 0.5);
      else if (k < 0.65) under('brk' + n, function () { return WR.bracken(n + 1); }, fx, fy, r() < 0.5, S.bracken);
      else if (k < 0.85) under('flow' + n, function () { return WA.flowers(n + 4); }, fx, fy, r() < 0.5);
      else under('rock' + n, function () { return WA.rock(n + 30, false); }, fx, fy, r() < 0.5);
      placed.push([fx, fy, 0.35]);
    }
    S.placed = placed;
    // a thicker wood round the edges, kept off the playfield
    var KE = ['oak', 'beech', 'birch', 'oak', 'pine'];
    for (var y = -9; y <= ROWS + 8; y += 2) for (var x = -9; x <= COLS + 8; x += 2) {
      var ex = x + (r() - 0.5) * 1.3, ey = y + (r() - 0.5) * 1.3;
      if (ex > -0.6 && ex < COLS + 0.4 && ey > -0.6 && ey < ROWS + 0.4) continue;
      if (segDist(ex, ey, [[29.5, 2.8], [27.9, 3.4]]) < 2.2 || segDist(ex, ey, [[0.6, 15.6], [-1.6, 16.4]]) < 2.0) continue;   // the road runs on at both ends
      var p = iso(ex, ey);
      if (hidesPlayfield(p)) {                                 // in front of the map: low scrub instead of a tree
        if (!hidesPlayfield(p, 50) && p.y < BOUNDS.y + BOUNDS.h + 40) { var lk = (r() * 3) | 0, lo = r(); if (lo < 0.55) { var gz = put('egorse' + lk, WR.gorse(lk + 4, false), ex, ey); S.leafy.push(gz); S.gorse.push({ img: gz, k0: 'wr-egorse' + lk, k1: tex('wr-egorseb' + lk, WR.gorse(lk + 4, true).c) }); } else under('efern' + lk, function () { return WA.fern(lk + 30); }, ex, ey, lo < 0.8); }
        continue;
      }
      if (p.x < BOUNDS.x - 60 || p.x > BOUNDS.x + BOUNDS.w + 60 || p.y < BOUNDS.y + 60 || p.y > BOUNDS.y + BOUNDS.h + 220) continue;
      if (ey > ROWS && ey < ROWS + 4 && ex > -1 && ex < COLS + 1 && p.y - 200 < iso(ex - 1, ey - 2).y) { /* in front of the map: keep only small ones */ }
      var kd = KE[(r() * KE.length) | 0], vv = (r() * 2) | 0, sm = (ey > ROWS - 0.5 || ex > COLS - 0.5) ? 0.6 : 0.85;
      var ti = put('etree-' + kd + vv + sm, WA.tree(kd, 41 + vv * 7 + kd.length, sm), ex, ey); if (r() < 0.5) ti.setFlipX(true); S.leafy.push(ti);
    }
  }

  // ---------- the fort, the road furniture ----------
  var NOTICE_LINES = ['NOTICE: "WANTED: anyone who has seen my hat. It is green. It has a feather. It is my hat." Signed, Sgt. H. Tally.',
    'NOTICE: "BANDIT REPORT: see attached (four pages)." The four pages say, in summary, "They were very polite about it."',
    'NOTICE: "LOST: one Sorry Lot. Answers to \'sorry\'." Under it, in different writing: "Not lost. Hiding. Sorry."',
    'NOTICE: "THE ROAD TO THE SALLOW FLATS IS OPEN. The sandstorm has finally passed. It took nine days. It waved the whole way."'];
  var MILE_LINES = ['A milestone: VELMARROW, 3 DAYS. Underneath: THISTLEDOWN WAY, after Old Mother Thistledown\'s great-grandmother, who walked it with the first owl post.',
    'Someone has scratched a little owl on the milestone, and next to it, smaller: "she was faster than the post rider".'];
  var SIGN_LINES = ['A signpost. One arm says GRIFFINWOOD (BACK). The other says VELMARROW (ON). A sparrow keeps turning them round.', 'The signpost has been turned round again. Both arms now point at a bush. The bush looks smug.'];
  var BARRIER_LINES = ['The barrier is up! A new sign: "SALLOW FLATS AHEAD. ROAD OPEN. (Mind the sand. The sand does not mind you.)"'];
  var CABIN_LINES = ['The guardhouse of Fort Thistlewatch. Smoke from the chimney, a light in the window, and a sign: "KNOCK. THEN WAIT. THEN KNOCK AGAIN, LOUDER."'];
  var FIRE_LINES = ['The fort\'s campfire. Travellers sit here and tell each other which bits of the road are the worst. All of it, mostly.', 'A kettle hangs over the fire on a hook. It belongs to everybody, and nobody has ever washed it.'];
  function buildFort() {
    var F = FORT, sc = S.scene;
    put('pal-n', WR.palisade(F.x1 - F.x0, true), F.x0, F.y0, depth(F.x0, F.y0));
    put('pal-w', WR.palisade(F.y1 - F.y0, false), F.x0, F.y0, depth(F.x0, F.y0) + 1);
    S.cabin = WR.cabin(); var cb = put('cabin', S.cabin, L.cabin.gx, L.cabin.gy, depth(L.cabin.gx + 1.1, L.cabin.gy + 0.8));
    S.towerArt = WR.tower(); put('tower', S.towerArt, L.tower.gx, L.tower.gy, depth(L.tower.gx + 0.5, L.tower.gy + 0.5));
    put('pal-e', WR.palisade(F.y1 - F.y0, false), F.x1, F.y0, depth(F.x1, F.y1));
    put('pal-s1', WR.palisade(F.gate[0] - F.x0, true), F.x0, F.y1, depth((F.x0 + F.gate[0]) / 2, F.y1));
    put('pal-s2', WR.palisade(F.x1 - F.gate[1], true), F.gate[1], F.y1, depth((F.gate[1] + F.x1) / 2, F.y1));
    void cb;
    // the guardhouse door: opens the guardhouse room
    var dp = iso(L.cabin.gx + 1.1, L.cabin.gy + 1.6);
    S.cabinGlow = glow(dp.x - 18, dp.y - 38, 46, 30, '255,200,120'); S.cabinGlow.setAlpha(0);
    function goIn(z) {                                                    // v30.1: the gate, the cabin and its door all take you into the guardhouse
      var can = GW.Interior && typeof GW.Interior.go === 'function' && (!GW.Interior.rooms || GW.Interior.rooms().indexOf('fort-guardhouse') >= 0);
      if (can) { safe('guardhouse', function () { GW.Interior.go('fort-guardhouse'); }); return; }
      zsay(z, CABIN_LINES[0]);
    }
    zone('guardhouse', dp.x, dp.y - 30, 44, 60, { label: 'The guardhouse · tap to go in', pri: 4, act: goIn });
    var cp = iso(L.cabin.gx + 1.1, L.cabin.gy + 0.8); zone('cabin', cp.x, cp.y - 70, 120, 90, { label: 'Fort Thistlewatch · tap to go in', pri: 1, act: goIn });
    var tp = iso(L.tower.gx + 0.5, L.tower.gy + 0.5); zone('tower', tp.x, tp.y - 120, 60, 150, { label: 'The watchtower', pri: 1, act: function (z) { zsay(z, sergeantOut(S.t) ? 'Sergeant Hobb Tally is up on the watchtower, keeping watch. He waves. He writes down that he waved.' : 'The watchtower. The sergeant is in the guardhouse. A note on the ladder: "BACK SOON. DO NOT CLIMB. YES, YOU."'); } });
    // the gate posts and a lantern over the gate
    var gp = iso((F.gate[0] + F.gate[1]) / 2, F.y1 + 0.1);
    S.gateLamp = glow(gp.x, gp.y - 70, 60, 60, '255,190,110'); S.gateLamp.setAlpha(0);
    zone('fortgate', gp.x, gp.y - 30, 70, 70, { label: 'Fort Thistlewatch · tap to go in', pri: 3, act: function (z) { zsay(z, 'Through the gate: "FORT THISTLEWATCH. TRAVELLERS WELCOME. BANDITS ALSO WELCOME, IF THEY WIPE THEIR FEET."'); root.setTimeout(function () { goIn(z); }, 700); } });
    // road furniture
    put('notice', WR.notice(), L.notice.gx, L.notice.gy); var np = iso(L.notice.gx, L.notice.gy); zone('notice', np.x, np.y - 34, 50, 50, { label: 'Notice board', lines: NOTICE_LINES, pri: 3 });
    put('rail', WR.rail(), L.rail.gx, L.rail.gy); put('trough', WR.trough(), L.trough.gx, L.trough.gy);
    var rp = iso(L.trough.gx, L.trough.gy); zone('trough', rp.x, rp.y - 10, 60, 30, { pri: 2, lines: ['A water trough and a hitching rail. Tibbs\'s pony drinks here, very loudly, twice a day.'] });
    S.fire = [0, 1, 2, 3].map(function (f) { return tex('wr-fire' + f, WR.campfire(f).c); });
    var fp = iso(L.campfire.gx, L.campfire.gy), F0 = WR.campfire(0);
    S.fireImg = reg(sc.add.image(fp.x, fp.y, S.fire[0]).setOrigin(F0.ax / F0.c.width, F0.ay / F0.c.height).setScale(2).setDepth(depth(L.campfire.gx, L.campfire.gy) + 1));
    S.fireGlow = glow(fp.x, fp.y - 16, 120, 90, '255,150,70'); S.firePool = pool(fp.x, fp.y, 220, 110, '255,170,90');
    zone('campfire', fp.x, fp.y - 16, 56, 40, { label: 'Campfire', lines: FIRE_LINES, pri: 3 });
    put('bench', WR.logBench(), L.bench.gx, L.bench.gy);
    put('mile', WR.milestone(), L.milestone.gx, L.milestone.gy); var mp = iso(L.milestone.gx, L.milestone.gy); zone('milestone', mp.x, mp.y - 30, 36, 56, { label: 'Milestone', lines: MILE_LINES, pri: 3 });
    S.signKeys = [tex('wr-sign0', WR.signpost(false).c), tex('wr-sign1', WR.signpost(true).c)];
    S.signImg = put('sign0', WR.signpost(false), L.signpost.gx, L.signpost.gy); S.signFlip = 0;
    var sp = iso(L.signpost.gx, L.signpost.gy); zone('signpost', sp.x, sp.y - 50, 70, 80, { label: 'Signpost · back to Griffinwood', pri: 4, act: function (z) { zsay(z, cyc(SIGN_LINES, z)); Road.leave(); } });
    // v31: the barrier is up; walking through it takes you on to the Sallow Flats (js/roadtrip.js hop)
    put('barrier', WR.barrierUp ? WR.barrierUp() : WR.barrier(), L.barrier.gx, L.barrier.gy); var bp = iso(L.barrier.gx, L.barrier.gy);
    zone('barrier', bp.x, bp.y - 30, 120, 70, { label: 'The road west · to the Sallow Flats', pri: 4, act: function (z) {
      if (GW.RoadTrip && GW.RoadTrip.hop && GW.RoadTrip.hop('Road', 'west')) return;
      zsay(z, BARRIER_LINES[0]);
    } });
    var wp0 = iso(ROAD[ROAD.length - 1][0] + 0.2, ROAD[ROAD.length - 1][1] + 0.4);
    zone('west', wp0.x - 20, wp0.y - 10, 100, 70, { label: 'The road west · to the Sallow Flats', pri: 3, act: function (z) { if (!(GW.RoadTrip && GW.RoadTrip.hop && GW.RoadTrip.hop('Road', 'west'))) zsay(z, BARRIER_LINES[0]); } });
    put('bridge', WR.bridge(), L.bridge.gx, L.bridge.gy, depth(L.bridge.gx, L.bridge.gy) - 2); var brp = iso(L.bridge.gx + 0.95, L.bridge.gy + 0.45);
    zone('bridge', brp.x, brp.y - 10, 80, 40, { pri: 1, lines: ['A plank bridge over the creek. One plank squeaks. It squeaks the first three notes of a song nobody can name.', 'The creek runs clear and cold. A small fish is going upstream with great determination.'] });
    var ep = iso(ROAD[0][0] + 0.3, ROAD[0][1] - 0.2); zone('east', ep.x, ep.y - 20, 110, 80, { label: 'The road back · to the West Gate', pri: 4, act: function () { Road.leave(); } });
    // the lunchbox (egg)
    S.lunchKeys = [0, 1, 2].map(function (k) { return tex('wr-lunch' + k, WR.lunchbox(k).c); });
    S.lunchImg = put('lunch0', WR.lunchbox(0), L.lunchbox.gx, L.lunchbox.gy); S.lunchN = 0;
    var lp = iso(L.lunchbox.gx, L.lunchbox.gy);
    zone('lunchbox', lp.x, lp.y - 12, 34, 28, { label: 'A lunchbox', pri: 6, act: function (z) {
      S.lunchN++; var k = Math.min(2, S.lunchN - 1); S.lunchImg.setTexture(S.lunchKeys[k]);
      if (S.lunchN === 1) zsay(z, 'Wendell Pell\'s lunchbox. Inside: one whole pie. A label on the lid: "LUNCH. DO NOT EAT. (EXCEPT ME.)"');
      else if (S.lunchN === 2) zsay(z, 'You look again. Half a pie. Nobody has touched it. Wendell Pell is a very fast eater, even from over there.');
      else { zsay(z, 'One crumb, with a tiny flag in it that says "LUNCH". Lunch is a state of mind.'); egg('pell-lunch'); S.lunchN = 0; root.setTimeout(function () { if (S.lunchImg) S.lunchImg.setTexture(S.lunchKeys[0]); }, 6000); }
    } });
  }

  // ---------- people ----------
  var FW = 26, FH = 36, DIRS = ['down', 'up', 'left', 'right'];
  function sheet(look) {
    if (!(GW.Sprites && typeof GW.Sprites._drawChar === 'function')) return null;
    var list = [], f;
    function draw(o) { return GW.Sprites._drawChar(look, o); }
    try {
      DIRS.forEach(function (d) { for (f = 0; f < 3; f++) list.push({ n: 'idle-' + d + '-' + f, b: draw({ anim: 'idle', dir: d, f: f }) }); });
      DIRS.forEach(function (d) { for (f = 0; f < 6; f++) list.push({ n: 'walk-' + d + '-' + f, b: draw({ anim: 'walk', dir: d, f: f }) }); });
      for (f = 0; f < 2; f++) list.push({ n: 'sit-' + f, b: draw({ anim: 'sit', dir: 'down', f: f }) });
      for (f = 0; f < 4; f++) list.push({ n: 'wave-' + f, b: draw({ anim: 'wave', dir: 'down', f: f }) });
      for (f = 0; f < 4; f++) list.push({ n: 'sweep-' + f, b: draw({ anim: 'sweep', dir: 'down', f: f }) });
    } catch (e) { if (!list.length) return null; }
    var o = IA.cnv(FW * list.length, FH), img = o.g.createImageData(FW * list.length, FH), d = img.data;
    list.forEach(function (it, i) { var b = it.b; if (!b) return; for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * FW * list.length + i * FW + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; } });
    o.g.putImageData(img, 0, 0);
    list.forEach(function (it, i) { it.x = i * FW; });
    return { c: o.c, frames: list };
  }
  function personTex(id, look) {
    var sc = S.scene, key = 'wr-p-' + id, sh = sheet(look);
    if (!sh) { var bo = IA.cnv(FW, FH); IA.R(bo.g, 8, 14, 10, 20, look.coat); IA.R(bo.g, 9, 4, 8, 10, look.skin); sh = { c: bo.c, frames: [{ n: 'idle-down-0', x: 0 }] }; }
    tex(key, sh.c); var T = sc.textures.get(key); sh.frames.forEach(function (fr) { if (T.add && (!T.has || !T.has(fr.n))) T.add(fr.n, 0, fr.x, 0, FW, FH); });
    return key;
  }
  function hasFrame(key, n) { var t = S.scene.textures.get(key); return !!(t && (!t.has || t.has(n))); }
  var ANIM = { idle: { seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], fps: 3 }, walk: { n: 6, fps: 10 }, sit: { seq: [0, 0, 0, 1, 1, 1], fps: 2 }, wave: { n: 4, fps: 5 }, sweep: { n: 4, fps: 6 } };
  function frameName(a, time) {
    var an = ANIM[a.anim] || ANIM.idle, seq = an.seq, n = seq ? seq.length : an.n, k = Math.floor((time + (a.ph || 0)) / (1000 / an.fps)) % n, f = seq ? seq[k] : k;
    var nm = (a.anim === 'idle' || a.anim === 'walk') ? a.anim + '-' + a.face + '-' + f : a.anim + '-' + f;
    if (hasFrame(a.key, nm)) return nm;
    nm = 'idle-' + a.face + '-0'; return hasFrame(a.key, nm) ? nm : 'idle-down-0';
  }
  function faceOf(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
  // a walker: walks a list of points; "spots" are { s: road param, at: [gx, gy], via: [optional points between the road and the spot] }
  function walker(id, look, label) {
    var sc = S.scene, a = { id: id, key: personTex(id, look), x: 0, y: 0, path: [], anim: 'idle', face: 'down', alpha: 0, act: '', ln: { n: 0 }, talk: 0, ph: Math.random() * 900, spot: null };
    a.img = reg(sc.add.image(0, 0, a.key, 'idle-down-0').setOrigin(0.5, 1).setScale(2));
    a.shadow = shadow(0, 0, 34, 12);
    a.zone = zone('who-' + id, 0, 0, 40, 76, { label: label, pri: 6, act: function (z) { if (a.tap) a.tap(z); } });
    S.people.push(a);
    return a;
  }
  function routeTo(a, sp) {                                  // from wherever a is: back to the road, along it, then out to the spot
    var pts = [], from = a.spot, s0 = from ? from.s : nearestS(a.x, a.y), s1 = sp.s, k;
    if (from && from.via) pts = pts.concat(from.via.slice().reverse());
    pts.push(roadAt(s0));
    var step = s1 > s0 ? 1 : -1;
    for (k = step > 0 ? Math.floor(s0) + 1 : Math.ceil(s0) - 1; step > 0 ? k < s1 : k > s1; k += step) pts.push(roadAt(k));
    pts.push(roadAt(s1));
    if (sp.via) pts = pts.concat(sp.via);
    pts.push(sp.at);
    a.path = pts.map(function (p) { return { x: p[0], y: p[1] }; }); a.spot = sp;
  }
  function nearestS(x, y) { var best = 0, bd = 99; for (var s = 0; s <= ROAD.length - 1; s += 0.1) { var p = roadAt(s), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = s; } } return best; }
  function stepWalker(a, dt, speed) {
    var walking = false;
    while (a.path.length) {
      var n = a.path[0], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy), st = speed * dt / 1000;
      if (d <= st) { a.x = n.x; a.y = n.y; a.path.shift(); continue; }
      a.x += dx / d * st; a.y += dy / d * st; a.face = faceOf(dx, dy); walking = true; break;
    }
    return walking;
  }
  function drawWalker(a, time, extraDepth) {
    var p = iso(a.x, a.y), lift = deckLift(a.x, a.y);
    a.lift = lift;
    a.img.setPosition(Math.round(p.x), Math.round(p.y - lift + (a.anim === 'sit' ? 2 : 0))).setDepth(depth(a.x, a.y) + 3 + (lift ? 8 : 0) + (extraDepth || 0)).setFrame(frameName(a, time)).setAlpha(a.alpha).setVisible(S.active && a.alpha > 0.01);
    a.shadow.setPosition(p.x, p.y - lift).setAlpha(a.alpha * 0.8).setVisible(S.active && a.alpha > 0.01);
    moveZone(a.zone, p.x, p.y - 34); a.zone.off = a.alpha < 0.5;
  }

  // ---- Wendell Pell
  var PELL_LOOK = { id: 'pell', style: 'cap', hat: 0xd8a040, coat: 0x8a6a3a, skin: 0xe2ac7e, hair: 0x6a4a30, accent: 0xf0cc30, sleeve: 0xe8dcc0, pants: 0x4a4a5a, shoe: 0x3a2a20 };
  var PELL_LINES = ['"Wendell Pell. Road crew. All of it. I am the whole crew. We are very close."', '"One pothole a day. Slowly. Properly. You cannot rush a pothole. It knows."',
    '"My cousin Cogsworthy works in the Gearworks. Winds down mid-bow. I wind down mid-shovel. It runs in the family."', '"The gate? Oh, it is open now. I finished my lunch. It was a long lunch. It was a big pie."', '"I lifted the barrier at the far end, too. I said I would get to it. I got to it."'];
  var PSPOTS = {
    east: { s: 0, at: [27.9, 3.4] },
    pot: { s: 1.5, at: [23.1, 5.35], act: 'Filling a pothole. Slowly. Properly.', anim: 'sweep', face: 'down' },
    lunch: { s: 1.0, at: [24.2, 4.45], act: 'Eating lunch on the milestone', anim: 'sit' },
    dig: { s: 2.2, at: [21.0, 7.4], act: 'Leaning on his shovel, thinking about the next pothole', anim: 'idle', face: 'left' }
  };
  function pellWant(t) { t = tm(t); if (!pellOn(t)) return 'east'; if (t >= 0.47 && t < 0.55) return 'lunch'; if (t >= 0.62 && t < 0.70) return 'dig'; return 'pot'; }
  function tickPell(a, dt, time) {
    var want = pellWant(S.t), sp = PSPOTS[want];
    if (a.first == null) { a.first = true; a.spot = sp; a.x = sp.at[0]; a.y = sp.at[1]; a.alpha = want === 'east' ? 0 : 1; }
    if (a.spot !== sp && !a.path.length) { if (a.spot === PSPOTS.east) { a.x = PSPOTS.east.at[0]; a.y = PSPOTS.east.at[1]; } routeTo(a, sp); }
    var walking = a.talk > 0 ? false : stepWalker(a, dt, 1.0);
    if (a.talk > 0) a.talk -= dt;
    var atEast = a.spot === PSPOTS.east && !a.path.length;
    a.alpha = clamp(a.alpha + (atEast ? -dt / 500 : dt / 500), 0, 1);
    if (a.spot === PSPOTS.east && a.path.length <= 1) { var dd = Math.hypot(a.x - 27.9, a.y - 3.4); a.alpha = Math.min(a.alpha, clamp(dd / 0.8, 0, 1)); }
    a.anim = walking ? 'walk' : (sp.anim || 'idle'); if (!walking && sp.face) a.face = sp.face;
    a.act = walking ? (want === 'east' ? 'Heading home through the West Gate' : 'Walking along the road with his shovel') : sp.act || '';
    drawWalker(a, time);
  }
  // ---- Pim Everything (and his backpack)
  var PIM_LOOK = { id: 'pim', style: 'beret', hat: 0x8a2a4a, coat: 0x3a6a5a, skin: 0xd8a07a, hair: 0x9a9aa4, accent: 0xf0cc30, sleeve: 0xd8c8a8, pants: 0x5a4a3a, shoe: 0x3a2a20 };
  var PIM_SHOP = ['"Pim Everything, purveyor of everything! Today\'s special: one left boot, twelve rupees. The right one is extra."',
    '"A map of this map! Seven rupees. Very accurate. You are here. So am I. Look, there we are."',
    '"A jar of fresh air, forty rupees. Collected on a mountain. Well, a hill. A tall hill. A hill that was trying."'];
  var PIM_LINES = ['"Rupees? Oh, you will not have any. Nobody does. I just like the word. Rupees. Rupees."', '"Everything is my surname. My first name is Pim. My middle name is also Everything. My mother was very thorough."',
    '"The backpack? Oh, it is not heavy. Well. It is heavy. But it is heavy in a friendly way."'];
  var PIM_STOPS = [
    { s: 2.0, at: [21.4, 7.3], act: 'Rearranging his backpack (the boat keeps sliding)', anim: 'idle', face: 'down' },
    { s: 5.3, at: null, act: 'Resting on the bridge, selling a spoon to a fish', anim: 'idle', face: 'down' },
    { s: 7.1, at: [5.9, 12.7], act: 'Trying to sell a ladder to a tree', anim: 'wave', face: 'up' },
    { s: 3.6, at: [17.0, 9.6], act: 'Counting his rupees (he has none)', anim: 'idle', face: 'down' }
  ];
  PIM_STOPS[1].at = (function () { var p = [0, 0]; return p; })();
  var PIM_CAMP = { s: 3.0, via: [[18.2, 7.4]], at: [16.95, 6.6], act: 'Camping by the fort fire, using the rowing boat as a roof', anim: 'sit' };
  function tickPim(a, dt, time) {
    if (!pimHere()) { a.img.setVisible(false); a.shadow.setVisible(false); a.zone.off = true; S.pack.setVisible(false); a.first = null; a.act = ''; return; }
    var camp = pimCamp(S.t);
    if (a.first == null) { a.first = true; a.i = 0; var s0 = camp ? PIM_CAMP : PIM_STOPS[0]; a.spot = s0; a.x = s0.at[0]; a.y = s0.at[1]; a.alpha = 1; a.wait = 4000; a.path = []; }
    if (camp && a.spot !== PIM_CAMP && !a.path.length) routeTo(a, PIM_CAMP);
    else if (!camp && !a.path.length) {
      if (a.spot === PIM_CAMP) { a.i = 0; routeTo(a, PIM_STOPS[0]); }
      else { a.wait -= dt; if (a.wait <= 0 && a.talk <= 0) { a.i = (a.i + 1) % PIM_STOPS.length; routeTo(a, PIM_STOPS[a.i]); a.wait = 9000 + Math.random() * 5000; } }
    }
    var walking = a.talk > 0 ? false : stepWalker(a, dt, 0.8);
    if (a.talk > 0) a.talk -= dt;
    var sp = a.spot || PIM_STOPS[0];
    a.anim = walking ? 'walk' : (sp.anim || 'idle'); if (!walking && sp.face) a.face = sp.face;
    a.act = walking ? (camp ? 'Heading for the fort fire to camp' : 'Walking the road, clanking gently') : sp.act;
    drawWalker(a, time);
    // the backpack rides behind him (and in front when he faces away)
    var p = iso(a.x, a.y), side = a.face === 'left' || a.face === 'right', up = a.face === 'up';
    var bob = walking ? (Math.floor((time + a.ph) / 100) % 3 === 1 ? -2 : 0) : 0, sx = side ? (a.face === 'right' ? -10 : 10) : 0;
    var po = side ? S.packO.side : S.packO.back;
    S.pack.setTexture(side ? S.packSide : S.packBack).setOrigin(po[0], po[1]).setFlipX(a.face === 'left')
      .setPosition(Math.round(p.x + sx), Math.round(p.y - (a.lift || 0) - 4 + bob + (a.anim === 'sit' ? 4 : 0)))
      .setDepth(depth(a.x, a.y) + 3 + (a.lift ? 8 : 0) + (up ? 0.5 : -0.5)).setVisible(S.active);
  }
  // ---- The Sorry Lot
  var LOT = [
    { id: 'ned', name: 'Ned', look: { id: 'ned', style: 'hood', hat: 0x3a4a3a, coat: 0x4a5a3a, skin: 0xd8a07a, hair: 0x4a3020, accent: 0x8a2a2a, sleeve: 0x4a5a3a, pants: 0x3a3a30, shoe: 0x2a2018 }, off: [-0.35, -0.35] },
    { id: 'ludo', name: 'Ludo', look: { id: 'ludo', style: 'hood', hat: 0x5a3a4a, coat: 0x6a4a5a, skin: 0xe8b890, hair: 0x2a1a14, accent: 0xd8c870, sleeve: 0x6a4a5a, pants: 0x3a3040, shoe: 0x2a2018 }, off: [0.15, -0.5] },
    { id: 'margaret', name: 'Small Margaret', look: { id: 'margaret', style: 'hood', hat: 0x3a4a5a, coat: 0x4a5a6a, skin: 0xc88a62, hair: 0x8a4a20, accent: 0xf0cc30, sleeve: 0x4a5a6a, pants: 0x3a3a48, shoe: 0x2a2018 }, off: [0.55, -0.2], tall: true }
  ];
  var LOT_ROB = ['NED: "Stand and deliver!" LUDO: "Please." SMALL MARGARET (the tallest): "If it is convenient."',
    'They search your pockets, very gently. Nothing. LUDO: "Oh no. We are so sorry. Here. Have a biscuit. And this note." The note says: "Sorry for the robbery. Love, the Sorry Lot."',
    'NED: "We are bandits. It says so on our hats." It does not. LUDO: "We will be better bandits tomorrow." SMALL MARGARET: "We will not."',
    'The Sorry Lot duck back behind the bush. You can see all three of them. The bush can see all three of them. Everybody pretends.'];
  function buildLot() {
    S.lot = { at: 0, path: [], t: 0, wait: 9000, taps: 0 };
    S.lotBushes = L.hide.map(function (h, j) { var im = put('hidebush' + j, WR.gorse(7 + j, false), h[0], h[1], depth(h[0], h[1]) + 6); S.leafy.push(im); var k1 = tex('wr-hidebushb' + j, WR.gorse(7 + j, true).c); S.gorse.push({ img: im, k0: 'wr-hidebush' + j, k1: k1 }); return im; });
    LOT.forEach(function (m) {
      var a = walker(m.id, m.look, 'The Sorry Lot'); a.name = m.name; a.off = m.off; a.tap = lotTap; a.alpha = 1;
      if (m.tall) a.img.setScale(2.15, 2.3);
      m.a = a;
    });
  }
  function lotTap(z) {
    var lt = S.lot; lt.taps++; lt.wait = Math.max(lt.wait, 6000);
    LOT.forEach(function (m) { m.a.talk = 3000; m.a.anim = 'wave'; });
    if (lotAsleep(S.t)) { zsay(z, 'The Sorry Lot are asleep behind their bush, taking turns on watch. Whoever is on watch is also asleep. "Sorry," says Ludo, in his sleep.'); return; }
    var line = LOT_ROB[(lt.taps - 1) % LOT_ROB.length]; zsay(z, line);
    if ((lt.taps - 1) % LOT_ROB.length === 1) egg('sorry-lot-biscuit');
    info('sorry-lot', 'The Sorry Lot', 'Bandits (polite)', 'Robbing you, apologetically');
  }
  function tickLot(dt, time) {
    var lt = S.lot, asleep = lotAsleep(S.t), home = L.hide[0];
    if (asleep && lt.at !== 0 && !lt.path.length) { lt.from = L.hide[lt.at]; lt.to = home; lt.at = 0; lt.u = 0; lt.path = [1]; }
    if (!asleep && !lt.path.length) { lt.wait -= dt; if (lt.wait <= 0) { var nx = (lt.at + 1) % L.hide.length; lt.from = L.hide[lt.at]; lt.to = L.hide[nx]; lt.at = nx; lt.u = 0; lt.path = [1]; lt.wait = 20000 + Math.random() * 8000; } }
    var moving = false, cx, cy, fx = 0, fy = 0;
    if (lt.path.length) {
      var len = Math.hypot(lt.to[0] - lt.from[0], lt.to[1] - lt.from[1]) || 1; lt.u = Math.min(1, lt.u + dt * 0.0011 / len);
      cx = lt.from[0] + (lt.to[0] - lt.from[0]) * lt.u; cy = lt.from[1] + (lt.to[1] - lt.from[1]) * lt.u; fx = lt.to[0] - lt.from[0]; fy = lt.to[1] - lt.from[1]; moving = true;
      if (lt.u >= 1) lt.path = [];
    } else { cx = L.hide[lt.at][0]; cy = L.hide[lt.at][1]; }
    LOT.forEach(function (m, j) {
      var a = m.a; if (a.talk > 0) a.talk -= dt;
      a.x = cx + (moving ? -j * 0.55 * Math.sign(fx || 1) : m.off[0]); a.y = cy + (moving ? -j * 0.2 : m.off[1]);
      a.anim = moving ? 'walk' : asleep ? 'sit' : a.talk > 0 ? 'wave' : 'idle';
      a.face = moving ? faceOf(fx, fy) : 'down';
      a.act = asleep ? 'Asleep behind a bush, taking turns on watch' : moving ? 'Creeping to a new hiding bush, in single file' : 'Hiding behind a bush much smaller than they are';
      a.alpha = 1; drawWalker(a, time);
    });
    if (asleep) { S.lotZz -= dt; if (S.lotZz <= 0) { S.lotZz = 2600; var hp = iso(home[0], home[1]); puff(hp.x + 10, hp.y - 60); } }
  }
  // ---- Tibbs the postal rider (a pony and rider, one sprite)
  var TIBBS_LOOK = { id: 'tibbs', style: 'cap', hat: 0x6a3a1a, coat: 0x2f5a8a, skin: 0xe8b890, hair: 0x8a4a20, accent: 0xc8a060, sleeve: 0x2f5a8a, pants: 0x2a3a5a, shoe: 0x2a1c14 };
  function buildTibbs() {
    var set = WR.pony(), sc = S.scene, F0 = set.frames.walk[0];
    S.tibbsKeys = set.frames.walk.map(function (P, i) { return tex('wr-pony' + i, P.c); });
    S.tibbsSeat = set.frames.walk.map(function (P) { return P.seat; }); S.ponyA = [F0.ax, F0.ay];
    // v30.2: Tibbs is drawn with the same character painter as everyone else (head and body; her near leg is part of the pony picture)
    var rider = null;
    safe('rider', function () {
      var b = GW.Sprites._drawChar(TIBBS_LOOK, { anim: 'idle', dir: 'right', f: 0 }), CUT = 29, o = IA.cnv(b.w, CUT), img = o.g.createImageData(b.w, CUT), d = img.data;
      for (var y = 0; y < CUT; y++) for (var x = 0; x < b.w; x++) { var c = b.p[y * b.w + x]; if (c === null || c === undefined) continue; var q = (y * b.w + x) * 4; d[q] = (c >> 16) & 255; d[q + 1] = (c >> 8) & 255; d[q + 2] = c & 255; d[q + 3] = 255; }
      o.g.putImageData(img, 0, 0); rider = { key: tex('wr-tibbs-rider', o.c), w: b.w, h: CUT };
    });
    S.rider = rider ? { img: reg(sc.add.image(0, 0, rider.key).setOrigin(0.5, 1).setScale(2)), r: rider } : null;
    S.tibbs = { img: reg(sc.add.image(0, 0, S.tibbsKeys[0]).setOrigin(F0.ax / F0.c.width, F0.ay / F0.c.height).setScale(2)), x: 0, y: 0, shadow: shadow(0, 0, 60, 20) };
    S.tibbs.zone = zone('tibbs', 0, 0, 70, 80, { label: 'Tibbs, the postal rider', pri: 6, act: function (z) {
      var tr = tibbsRun(S.t); zsay(z, cyc(['"Post! Make way for the post! Not much way. Just a pony\'s worth."', '"Letters from Velmarrow, for Griffinwood. Damp, every one. The Duchess licks the stamps herself. In the rain."', '"Can\'t stop! Well, I could stop. But then I would be stopped, and the post would not."'], z));
      info('tibbs', 'Tibbs', 'Postal rider of the West Road', tr && tr.dir > 0 ? 'Riding east with the Velmarrow post' : 'Riding west to Velmarrow with the Griffinwood post');
    } });
  }
  function tickTibbs(dt, time) {
    var tb = S.tibbs, tr = tibbsRun(S.t);
    if (!tr) { tb.img.setVisible(false); tb.shadow.setVisible(false); tb.zone.off = true; if (S.rider) S.rider.img.setVisible(false); return; }
    var s = tr.dir > 0 ? (ROAD.length - 1) * (1 - tr.k) : (ROAD.length - 1) * tr.k, p = roadAt(s), q = roadAt(s + (tr.dir > 0 ? -0.1 : 0.1)), w = iso(p[0], p[1]);
    var al = clamp(Math.min(tr.k, 1 - tr.k) / 0.06, 0, 1);
    var lift = deckLift(p[0], p[1]);
    var fi = Math.floor(time / 95) % S.tibbsKeys.length, left = iso(q[0], q[1]).x < w.x;
    if (S.rider) { var st = S.tibbsSeat[fi], dx = (st[0] - S.ponyA[0]) * 2 * (left ? -1 : 1), dy = (st[1] - S.ponyA[1]) * 2;
      S.rider.img.setPosition(Math.round(w.x + dx), Math.round(w.y - lift + dy + 6)).setFlipX(left).setDepth(depth(p[0], p[1]) + 4.5 + (lift ? 8 : 0)).setAlpha(clamp(Math.min(tr.k, 1 - tr.k) / 0.06, 0, 1)).setVisible(S.active); }
    tb.img.setTexture(S.tibbsKeys[fi]).setPosition(Math.round(w.x), Math.round(w.y - lift)).setDepth(depth(p[0], p[1]) + 4 + (lift ? 8 : 0)).setFlipX(iso(q[0], q[1]).x < w.x).setAlpha(al).setVisible(S.active);
    tb.shadow.setPosition(w.x, w.y - lift).setAlpha(al * 0.8).setVisible(S.active);
    moveZone(tb.zone, w.x, w.y - 40); tb.zone.off = al < 0.5;
  }
  // ---- Sergeant Hobb Tally, on the watchtower by day
  var SGT_LOOK = { id: 'tally', style: 'helm', hat: 0x8a8a9a, coat: 0x2f5a3a, skin: 0xe8b890, hair: 0x6a3a1a, accent: 0xc8902a, sleeve: 0x2f5a3a, pants: 0x3a3a48, shoe: 0x2a2018 };
  var SGT_LINES = ['"Sergeant Hobb Tally, Fort Thistlewatch! Name? ...Lovely. I shall write it down. I shall get it wrong. It is tradition."',
    '"All quiet on the West Road! Except the bandits. They are quiet too, actually. They whisper their threats."', '"I have been watching that sandstorm for a week. It has moved a yard. I respect it."'];
  function buildSergeant() {
    var a = walker('tally', SGT_LOOK, 'Sergeant Hobb Tally'); S.sgt = a; a.face = 'down';
    a.tap = function (z) { a.talk = 2600; zsay(z, cyc(SGT_LINES, a.ln)); info('tally', 'Sergeant Hobb Tally', 'Keeper of Fort Thistlewatch', 'Keeping watch from the tower'); };
    var d = S.towerArt.deck; a.deck = { gx: L.tower.gx + d.a, gy: L.tower.gy + d.b, z: d.z * 2 };
  }
  function tickSergeant(dt, time) {
    var a = S.sgt, out = sergeantOut(S.t);
    a.alpha = clamp(a.alpha + (out ? dt : -dt) / 600, 0, 1);
    if (a.talk > 0) a.talk -= dt;
    a.anim = a.talk > 0 || (Math.floor(time / 7000) % 5 === 0) ? 'wave' : 'idle'; a.face = 'down';
    a.x = a.deck.gx; a.y = a.deck.gy;
    var p = iso(a.x, a.y);
    a.img.setPosition(Math.round(p.x), Math.round(p.y - a.deck.z)).setDepth(depth(L.tower.gx + 0.5, L.tower.gy + 0.5) + 2).setFrame(frameName(a, time)).setAlpha(a.alpha).setVisible(S.active && a.alpha > 0.01);
    a.shadow.setVisible(false);
    moveZone(a.zone, p.x, p.y - a.deck.z - 34); a.zone.off = a.alpha < 0.5;
    a.act = 'Keeping watch from the tower';
  }
  function buildPeople() {
    S.people = [];
    var a = S.pell = walker('pell', PELL_LOOK, 'Wendell Pell');
    a.tap = function (z) { a.talk = 2800; zsay(z, cyc(PELL_LINES, a.ln)); info('pell', 'Wendell Pell', 'Road crew (all of it)', a.act); };
    var BP = WR.backpack(), BS = WR.backpackSide(); S.packBack = tex('wr-pack', BP.c); S.packSide = tex('wr-pack-side', BS.c); S.packO = { back: [BP.ax / BP.c.width, BP.ay / BP.c.height], side: [BS.ax / BS.c.width, BS.ay / BS.c.height] };
    S.pack = reg(S.scene.add.image(0, 0, S.packBack).setOrigin(BP.ax / BP.c.width, BP.ay / BP.c.height).setScale(2));
    var pim = S.pim = walker('pim', PIM_LOOK, 'Pim Everything'); pim.shop = 0;
    pim.tap = function (z) {
      pim.talk = 3200; pim.shop++;
      if (pim.shop % 3 === 0) { zsay(z, '"The jar of fresh air? Sold! Forty rupees. You have no rupees? Then an IOU will do." He writes it with a flourish: "I.O.U. 40 RUPEES. (NO RUSH.) - P. EVERYTHING"'); egg('pim-jar-of-air'); }
      else zsay(z, pim.shop % 3 === 1 ? cyc(PIM_SHOP, pim.ln) : cyc(PIM_LINES, pim.ln2 || (pim.ln2 = { n: 0 })));
      info('pim', 'Pim Everything', 'Peddler of everything', pim.act);
    };
    var bridgeMid = roadAt(5.3); PIM_STOPS[1].at = [bridgeMid[0], bridgeMid[1]];
    buildLot(); buildTibbs(); buildSergeant();
  }
  Road.list = function () {
    if (!S.built) return [];
    var out = [];
    if (S.pell && S.pell.alpha > 0.5) out.push({ id: 'pell', name: 'Wendell Pell', role: 'Road crew (all of it)', activity: S.pell.act });
    if (S.pim && pimHere()) out.push({ id: 'pim', name: 'Pim Everything', role: 'Peddler of everything', activity: S.pim.act });
    LOT.forEach(function (m) { if (m.a) out.push({ id: m.id, name: m.name, role: 'The Sorry Lot (bandits, polite)', activity: m.a.act }); });
    if (tibbsRun(S.t)) out.push({ id: 'tibbs', name: 'Tibbs', role: 'Postal rider of the West Road', activity: tibbsRun(S.t).dir > 0 ? 'Riding east with the Velmarrow post' : 'Riding west to Velmarrow with the Griffinwood post' });
    if (sergeantOut(S.t)) out.push({ id: 'tally', name: 'Sergeant Hobb Tally', role: 'Keeper of Fort Thistlewatch', activity: 'Keeping watch from the tower' });
    return out;
  };

  // ---------- creatures ----------
  function frames(id, set) {
    var keys = {};
    Object.keys(set.frames).forEach(function (k) { keys[k] = set.frames[k].map(function (P, i) { return tex('wr-' + id + '-' + k + i, P.c); }); });
    var P0 = set.frames[Object.keys(set.frames)[0]][0]; return { keys: keys, ox: P0.ax / P0.c.width, oy: P0.ay / P0.c.height };
  }
  function creature(id, set, gx, gy) {
    var F = frames(id, set), p = iso(gx, gy);
    var im = reg(S.scene.add.image(p.x, p.y, (F.keys.idle || F.keys.walk || F.keys[Object.keys(F.keys)[0]])[0]).setOrigin(F.ox, F.oy).setScale(2).setDepth(depth(gx, gy) + 1));
    return { img: im, keys: F.keys, n: 0, t: 0, fi: 0, ft: 0, gx: gx, gy: gy, leg: 0, u: 0, wait: 3000, moving: false };
  }
  function place(c, gx, gy, dy) { var p = iso(gx, gy); c.gx = gx; c.gy = gy; c.img.setPosition(p.x, p.y + (dy || 0)).setDepth(depth(gx, gy) + 1); if (c.zone) moveZone(c.zone, p.x, p.y - c.zh); }
  function walkBetween(c, spots, dt, speed, pause) {
    if (!c.moving) { c.wait -= dt; if (c.wait <= 0) { c.moving = true; c.u = 0; c.from = spots[c.leg]; c.leg = (c.leg + 1) % spots.length; c.to = spots[c.leg]; c.img.setFlipX(iso(c.to[0], c.to[1]).x < iso(c.from[0], c.from[1]).x); } else return; }
    var len = Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]) || 1;
    c.u = Math.min(1, c.u + dt * speed / len);
    place(c, c.from[0] + (c.to[0] - c.from[0]) * c.u, c.from[1] + (c.to[1] - c.from[1]) * c.u);
    if (c.u >= 1) { c.moving = false; c.wait = pause; }
  }
  function dayIndex() { try { var sc = S.scene; return sc.dayCount != null ? sc.dayCount : Math.floor((sc.time && sc.time.now || 0) / 600000); } catch (e) { return 0; } }
  var TORT_LINES = ['A tortoise with a tiny garden growing on its shell: moss, two flowers, and something small and upright. It is going somewhere. It will get there.', 'The Mossback Tortoise blinks at you, slowly. It has been on this road longer than the road.'];
  var FERN_NO = ['Just a fern. A very good fern, though.', 'A fern. It is not a fox. You check. It is still a fern.', 'Fern. Definitely fern. Ninety per cent fern.'];
  var SPARROW_LINES = ['A sparrow on the signpost. It looks at you, then at the signpost, then at you. It is waiting for you to leave so it can turn the arms round.', 'The Signpost Sparrow hops along the arm marked VELMARROW and kicks it, very gently, until it points at a bush.'];
  function buildCreatures() {
    var tt = S.tort = creature('tort', WR.tortoise(), L.tortoise[0][0], L.tortoise[0][1]); tt.zh = 18; tt.taps = 0;
    tt.zone = zone('tortoise', 0, 0, 56, 36, { label: 'Mossback Tortoise', pri: 6, act: function (z) {
      sight('mossback-tortoise'); tt.taps++; tt.wait = Math.max(tt.wait, 4000); tt.moving = false;
      if (tt.taps % 3 === 0) { zsay(z, 'You crouch down for a closer look at the garden on its shell. Among the moss and the flowers: a tiny scarecrow, arms out, guarding it all. The tortoise seems proud of him.'); egg('mossback-scarecrow'); }
      else zsay(z, TORT_LINES[(tt.taps - 1) % TORT_LINES.length]);
    } });
    place(tt, L.tortoise[0][0], L.tortoise[0][1]);
    // ferns, one of them a fox (which one changes every day)
    var FX = WR.fox(); S.foxKey = tex('wr-fox', FX.frames.idle[0].c);
    S.ferns = L.ferns.map(function (f, j) {
      var im = under('foxfern' + j, function () { return WA.fern(20 + j); }, f[0], f[1], j % 2 === 1);
      var p = iso(f[0], f[1]), fz = zone('fern-' + j, p.x, p.y - 16, 46, 36, { label: 'A fern', pri: 5, act: function (z) {
        if ((dayIndex() + 1) % L.ferns.length === j || S.foxAll) { S.foxT = 4200; S.foxAt = j; sight('fern-fox'); egg('fernfox-fold'); zsay(z, 'The fern unfolds itself into a small red fox, sits up, looks at you, and folds itself back into a fern. It was a very good fern. It is a better fox.'); }
        else zsay(z, cyc(FERN_NO, z));
      } });
      return { img: im, zone: fz, gx: f[0], gy: f[1] };
    });
    S.fox = reg(S.scene.add.image(0, 0, S.foxKey).setOrigin(FX.frames.idle[0].ax / FX.frames.idle[0].c.width, FX.frames.idle[0].ay / FX.frames.idle[0].c.height).setScale(2).setAlpha(0)); S.foxT = 0;
    // the sparrow
    var spw = S.sparrow = creature('sparrow', WR.sparrow(), L.perches[0].gx, L.perches[0].gy); spw.zh = 10; spw.at = 0; spw.wait = 6000; spw.fly = 0;
    spw.zone = zone('sparrow', 0, 0, 30, 24, { label: 'Signpost Sparrow', pri: 7, act: function (z) { sight('signpost-sparrow'); zsay(z, cyc(SPARROW_LINES, z)); } });
    // v31.1: the Gorse Hare, bounding between three gorse bushes in the south-east
    if (WR.hare) {
      var hr = S.hare = creature('hare', WR.hare(), L.hare[0][0], L.hare[0][1]); hr.zh = 20; hr.wait = 5000;
      hr.zone = zone('hare', 0, 0, 40, 32, { label: 'Gorse Hare', pri: 7, act: function (z) { sight('gorse-hare'); hr.wait = Math.max(hr.wait, 3000); zsay(z, cyc(HARE_LINES, z)); } });
      place(hr, L.hare[0][0], L.hare[0][1]);
    }
    // v31.1: the Pebble Newt, sunning on a stone in the creek; tap and it slips into the water
    if (WR.newt) {
      var NW = WR.newt(), nt = S.newt = creature('newt', { frames: { idle: NW.frames.idle } }, L.newt.gx, L.newt.gy); nt.zh = 12; nt.dive = 0;
      var np = iso(L.newt.gx, L.newt.gy); S.newtRipple = reg(S.scene.add.image(np.x, np.y, tex('wr-newt-ripple', NW.ripple.c)).setOrigin(0.5, 0.67).setScale(2).setDepth(depth(L.newt.gx, L.newt.gy)).setAlpha(0));
      nt.zone = zone('newt', 0, 0, 40, 26, { label: 'Pebble Newt', pri: 7, act: function (z) { sight('pebble-newt'); if (nt.dive > 0) { zsay(z, 'Just a ripple on the creek. The newt is under there somewhere, being a pebble.'); return; } nt.dive = 4200; zsay(z, cyc(NEWT_LINES, z)); } });
      place(nt, L.newt.gx, L.newt.gy);
    }
  }
  var HARE_LINES = ['A hare with ears like two gorse leaves, one with a yellow flower caught on it. A Gorse Hare. It sits so still in the gorse that the bees land on it.', 'The Gorse Hare thumps once, and is three bushes away before you hear the thump.', 'The Gorse Hare looks at you along its nose. It has decided you are probably a bush. A slow one.'];
  var NEWT_LINES = ['A little orange newt with blue spots, sunning on a stone in the creek. A Pebble Newt. You lean closer, and it slips into the water without a splash.', 'The Pebble Newt vanishes into the creek. A moment later, one of the pebbles on the creek bed blinks at you.'];
  function puff(x, y) { safe('zz', function () { var t = S.scene.add.text(x, y, 'z', { fontFamily: 'Georgia, serif', fontSize: '14px', color: '#e8e0ff' }).setDepth(DEPTH.tag - 5); S.puffs.push({ t: t, life: 2400, x: x, y: y }); }); }
  function tickCreatures(dt, time) {
    var tt = S.tort; walkBetween(tt, L.tortoise, dt, 0.00022, 6000);
    tt.ft += dt; if (tt.ft > 600) { tt.ft = 0; tt.fi++; } tt.img.setTexture(tt.keys.walk[tt.moving ? tt.fi % 2 : 0]);
    // the fox, when found
    if (S.foxT > 0) { S.foxT -= dt; var f = S.ferns[S.foxAt], p = iso(f.gx, f.gy), k = Math.min(1, S.foxT / 600, (4200 - S.foxT) / 400); S.fox.setPosition(p.x + 6, p.y + 2).setDepth(depth(f.gx, f.gy) + 2).setAlpha(clamp(k, 0, 1)).setVisible(S.active); f.img.setAlpha(1 - clamp(k, 0, 1)); }
    else { S.fox.setAlpha(0); S.ferns.forEach(function (fe) { fe.img.setAlpha(1); }); }
    // v31.1: the hare (bounds between gorse bushes) and the newt (dives, then climbs back onto its stone)
    if (S.hare) { var hr = S.hare; walkBetween(hr, L.hare, dt, 0.0016, 9000 + Math.random() * 4000); hr.img.setTexture(hr.moving ? hr.keys.run[Math.floor(time / 110) % 3] : hr.keys.sit[0]); }
    if (S.newt) {
      var nt = S.newt; if (nt.dive > 0) nt.dive -= dt;
      var under = nt.dive > 600 && nt.dive < 3800, na = nt.dive > 0 ? (under ? 0 : nt.dive >= 3800 ? (nt.dive - 3800) / 400 : 1 - nt.dive / 600) : 1;
      nt.img.setAlpha(clamp(na, 0, 1)).setTexture(nt.keys.idle[Math.floor(time / 2200) % 7 === 0 ? 1 : 0]);
      S.newtRipple.setAlpha(nt.dive > 0 ? clamp(Math.sin(nt.dive / 4200 * Math.PI), 0, 0.8) : 0).setScale(2 + (nt.dive > 0 ? (4200 - nt.dive) / 3000 : 0)).setVisible(S.active);
    }
    // the sparrow: perches, then flies to the next perch; landing on the signpost turns its arms round
    var sw = S.sparrow, P0 = L.perches[sw.at];
    if (sw.fly > 0) {
      sw.fly = Math.min(1, sw.fly + dt / 1800); var A = L.perches[sw.from], B = P0, u = sw.fly, gx = A.gx + (B.gx - A.gx) * u, gy = A.gy + (B.gy - A.gy) * u, z = A.z + (B.z - A.z) * u + Math.sin(u * Math.PI) * 60;
      var pp = iso(gx, gy); sw.img.setPosition(pp.x, pp.y - z * 2).setDepth(depth(gx, gy) + 20).setTexture(sw.keys.walk[Math.floor(time / 90) % 2]).setFlipX(iso(B.gx, B.gy).x < iso(A.gx, A.gy).x);
      moveZone(sw.zone, pp.x, pp.y - z * 2 - 8);
      if (sw.fly >= 1) { sw.fly = 0; sw.wait = 7000 + Math.random() * 6000; if (B.at === 'sign') { S.signFlip = 1 - S.signFlip; S.signImg.setTexture(S.signKeys[S.signFlip]); } }
    } else {
      var q = iso(P0.gx, P0.gy); sw.img.setPosition(q.x + 2, q.y - P0.z * 2).setDepth(depth(P0.gx, P0.gy) + 20).setTexture(sw.keys.idle[0]); moveZone(sw.zone, q.x, q.y - P0.z * 2 - 8);
      sw.wait -= dt; if (sw.wait <= 0) { sw.from = sw.at; sw.at = (sw.at + 1) % L.perches.length; sw.fly = 0.0001; }
    }
  }

  // ---------- input ----------
  function installInput() {
    var sc = S.scene, down = null;
    if (!sc.input || !sc.input.on) return;
    function wp(p) { var cam = sc.cameras.main; return cam.getWorldPoint ? cam.getWorldPoint(p.x, p.y) : { x: p.worldX, y: p.worldY }; }
    function pinch() { return !!(sc.input.pointer2 && sc.input.pointer2.isDown); }
    function blocked() { try { return !!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()); } catch (e) { return false; } }
    sc.input.on('pointerdown', function (p) { down = pinch() ? null : { x: p.x, y: p.y }; });
    sc.input.on('pointerup', function (p, over) {
      var d = down; down = null;
      if (!S.active || S.moving || (GW.RoadTrip && GW.RoadTrip.busy) || !d || pinch() || blocked() || Math.hypot(p.x - d.x, p.y - d.y) > 10 || (over && over.length)) return;
      var w = wp(p), z = zoneAtPoint(w.x, w.y);
      if (!z) return;
      setHover(null); safe('zone-' + z.id, function () { runZone(z); });
    });
    sc.input.on('pointermove', function (p) { if (!S.active) return; if (p.isDown || blocked()) { setHover(null); return; } var w = wp(p); setHover(zoneAtPoint(w.x, w.y)); });
  }

  // ---------- install / build / enter / leave ----------
  function setVisibleAll(v) { S.objs.forEach(function (o) { try { o.setVisible(v); } catch (e) { /* gone */ } }); }
  Road.install = function (scene, opts) {
    if (S.installed) return Road;
    IA = GW.IslandArt; WA = GW.WoodArt; WR = GW.WestRoadArt;
    if (!scene || !scene.add || !IA || !WA || !WR) { warn('install skipped'); return Road; }
    S.installed = true; S.scene = scene; S.opts = opts || {}; S.seedT = 0;
    S.getTime = S.opts.getTime || function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    S.ready = true;                                     // the pictures are painted on the first visit, behind the fade (see build())
    return Road;
  };
  function build() {
    if (S.built) return;
    S.built = true;
    S.objs = []; S.zones = []; S.leafy = []; S.snow = []; S.puffs = []; S.lotZz = 0; S.gorse = []; S.bracken = [];
    safe('ground', buildGround); safe('fort', buildFort); safe('scrub', buildScrub); safe('people', buildPeople); safe('creatures', buildCreatures);
    safe('input', installInput);
    setVisibleAll(false);
  }
  Road._build = build;
  function dayState() {
    var t = tm(S.getTime()), n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t);
    S.t = t; S.night = sstep(0.5, 0.9, n);
    S.dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - S.night * 0.7);
  }
  function moveGrade(on) {
    var st = S.scene.__gwWorld;
    if (!st || !st.grade) return;
    var cx = BOUNDS.x + BOUNDS.w / 2, cy = BOUNDS.y + BOUNDS.h / 2;
    if (on) {
      if (!S.home) S.home = { gx: st.grade.x, gy: st.grade.y, bx: st.bloom && st.bloom.x, by: st.bloom && st.bloom.y, vx: st.vign && st.vign.x, vy: st.vign && st.vign.y, vw: st.vign && st.vign.displayWidth, vh: st.vign && st.vign.displayHeight };
      st.grade.setPosition(cx, cy); if (st.bloom) st.bloom.setPosition(cx, cy);
      if (st.vign) { st.vign.setPosition(cx, cy + 120); st.vign.setDisplaySize(BOUNDS.w * 1.45, BOUNDS.h * 1.3); }
    } else if (S.home) {
      st.grade.setPosition(S.home.gx, S.home.gy); if (st.bloom) st.bloom.setPosition(S.home.bx, S.home.by);
      if (st.vign) { st.vign.setPosition(S.home.vx, S.home.vy); st.vign.setDisplaySize(S.home.vw, S.home.vh); }
      S.home = null;
    }
  }
  function amb(v) { safe('amb', function () { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); }); }
  function applySeason() {
    var s = season();
    var tint = { winter: 0xc4d4ea, autumn: 0xffc080, summer: 0xf4ffd8 }[s] || 0xffffff;
    S.snow.forEach(function (o) { o.setVisible(S.active && s === 'winter'); });
    S.leafy.forEach(function (o) { if (tint === 0xffffff) o.clearTint(); else o.setTint(tint); });
    S.gorse.forEach(function (g) { g.img.setTexture(s === 'spring' ? g.k1 : g.k0); });
    S.bracken.forEach(function (b) { b.setVisible(S.active && s !== 'spring'); });
  }
  function camOf() { return S.scene && S.scene.cameras && S.scene.cameras.main; }
  function onOtherMap() { try { return ['Island', 'Rim', 'Pirate', 'Cay', 'North', 'Forest', 'Garden', 'Orchard', 'Flats', 'Mesa', 'Canal', 'OldQ', 'Heights', 'Crown', 'Sunken', 'Mossback', 'Bellmeadow', 'Corkscrew', 'GateHall', 'Deeps', 'Star', 'Crossways', 'Glowcap', 'OldStreets', 'Founders', 'MillLane', 'Emberdown', 'Windsteps', 'HighSteps', 'Aerie', 'Embermarch', 'Lanternfall', 'HighPools', 'LongTable', 'TallGarden'].some(function (k) { var M = GW[k]; return !!(M && M.active && M.active()); }); } catch (e) { return false; } }
  Road.canEnter = function () { return !onOtherMap(); };
  function swapIn(o) {
    if (S.active) return;
    o = o || {};
    build();
    var cam = camOf(), a = o.from === 'west' ? iso(ROAD[ROAD.length - 1][0] + 4.4, ROAD[ROAD.length - 1][1] - 2.4) : iso(ROAD[0][0] - 3.4, ROAD[0][1] + 1.4);   // v31: or from the west end, coming back from the Flats
    if (!o.hop) safe('vb', function () { if (cam && typeof cam.getBounds === 'function') { var vb = cam.getBounds(); if (vb && vb.width) { S.vb = { x: vb.x, y: vb.y, w: vb.width, h: vb.height }; if (GW.RoadTrip) GW.RoadTrip.homeVB = S.vb; } } });
    safe('unfocus', function () { if (GW.Activities && GW.Activities.unfocus) GW.Activities.unfocus(); });
    S.active = true;
    setVisibleAll(true); dayState(); moveGrade(true);
    if (cam) { safe('stopFollow', function () { if (cam.stopFollow) cam.stopFollow(); }); cam.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.w, BOUNDS.h); cam.centerOn(a.x, a.y - 40); }
    applySeason(); amb('north');
    if (!o.hop) info('westroad', 'Day 1 · Thistledown Way', 'The road west to Velmarrow', 'The sun is out, the road is dusty, and somebody has left a very polite note.');
    try { if (GW.Journal && GW.Journal.rumour) GW.Journal.rumour('velmarrow-gate'); } catch (e) { /* journal is optional */ }
  }
  function swapOut(o) {
    if (!S.active) return;
    S.active = false; setHover(null);
    if (S.tip) { safe('tip', function () { S.tip.destroy(); }); S.tip = null; }
    setVisibleAll(false); moveGrade(false); amb(null);
    if (o && o.hop) return;                                                 // v31: walking on to the Flats; the camera is someone else's now
    var cam = camOf();
    if (cam) { var vb = (GW.RoadTrip && GW.RoadTrip.homeVB) || S.vb || { x: -1056, y: -480, w: 2432, h: 1680 }; cam.setBounds(vb.x, vb.y, vb.w, vb.h); cam.centerOn((-0.25 - 19) * 32 + 70, (19 - 0.25) * 16 + 40); }   // back in front of the West Gate
    S.returns = (S.returns || 0) + 1;                                       // every third time you come home, a soggy postcard of Velmarrow blows in after you
    if (S.returns % 3 === 0) root.setTimeout(function () { safe('postcard', function () { if (GW.Buildings && GW.Buildings.WESTGATE && GW.Buildings.WESTGATE.postcard) GW.Buildings.WESTGATE.postcard(); }); }, 900);
  }
  function transition(swap) {
    var cam = camOf(), done = false;
    S.moving = true;
    function go() { if (done) return; done = true; var RT = GW.RoadTrip; if (S.built || !RT || !RT.whenBuilt) return land(); RT.whenBuilt({ built: function () { return !!S.built; } }, 'Road', false, land); }      // v52: the "on the way" sign while it is painted
    function land() { safe('swap', swap); safe('fadeIn', function () { if (cam.fadeIn) cam.fadeIn(650, 0, 0, 0); }); root.setTimeout(function () { S.moving = false; }, 500); }
    if (!cam || !cam.fadeOut) return go();
    safe('fadeOut', function () { cam.fadeOut(300, 0, 0, 0, function (c, pr) { if (pr >= 1) go(); }); });
    root.setTimeout(go, 520);
  }
  Road.enter = function (o) {
    if (!S.ready || S.active || S.moving || onOtherMap()) return false;
    if (o && o.fade === false) { swapIn(o); return true; }
    transition(function () { swapIn(o); }); return true;
  };
  Road.leave = function (o) {
    if (!S.ready || !S.active || S.moving) return false;
    if (o && o.fade === false) { swapOut(o); return true; }
    transition(function () { swapOut(o); }); return true;
  };
  Road.clear = function () { S.lunchN = 0; if (S.lot) S.lot.taps = 0; if (S.pim) S.pim.shop = 0; if (S.tort) S.tort.taps = 0; };

  // ---------- update ----------
  Road.update = function (time, delta) {
    if (!S.ready || !S.built) return;
    dayState();
    if (!S.active) return;
    safe('update', function () {
      var dt = Math.min(100, delta || 16), n = S.night, nk = sstep(0.35, 0.8, n);
      if (!S.lastSeason || time - S.lastSeason > 1000) { S.lastSeason = time; applySeason(); }
      tickPell(S.pell, dt, time); tickPim(S.pim, dt, time); tickLot(dt, time); tickTibbs(dt, time); tickSergeant(dt, time);
      tickCreatures(dt, time);
      // the campfire: embers by day, flames at dusk and night
      var lit = nk > 0.15 || S.dusk > 0.4 || pimCamp(S.t);
      S.fireImg.setTexture(S.fire[lit ? 1 + (Math.floor(time / 140) % 3) : 0]);
      S.fireGlow.setAlpha(lit ? (0.35 + 0.15 * Math.sin(time * 0.01)) * Math.max(0.4, nk) : 0); S.firePool.setAlpha(lit ? 0.7 * nk : 0);
      S.cabinGlow.setAlpha(!sergeantOut(S.t) ? 0.25 + 0.6 * nk : 0.1 * nk); S.gateLamp.setAlpha(0.6 * nk);
      for (var i = S.puffs.length - 1; i >= 0; i--) { var pf = S.puffs[i]; pf.life -= dt; pf.t.setPosition(pf.x + Math.sin(pf.life * 0.004) * 4, pf.y - (2400 - pf.life) * 0.02).setAlpha(Math.max(0, pf.life / 2400)); if (pf.life <= 0) { safe('zz', function () { pf.t.destroy(); }); S.puffs.splice(i, 1); } }
    });
  };
  Road._state = function () { return S; };
})();
