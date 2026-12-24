/* Griffinwood Village - js/garden.js  (v27, polished in v27.1)  The Sunken Garden, behind the sealed door in the Old Wood
 * A second small map drawn far off in the same Phaser scene (world x offset +42000). Reached through the open stone door in the Old Wood
 * (js/forest.js, which opens it with the firefly key) and left the same way. Built when the forest is built.
 * Plain browser script; attaches GW.Garden. Needs js/island-art.js, js/wood-art.js (GW.WoodArt) and js/forest.js. All art is original, painted in code.
 *
 * API: install(scene, { getTime, isFound(id), onEgg(id), onSight(id), onInfo(info) }), update(time, delta),
 *      enter() / leave() / active() / ready()
 * What is here: a courtyard sunk below the lawn, ringed by retaining walls with two flights of steps; a fountain that fills at night when the
 * Fountain Newt is asked; a Moss Warden who potters along the hedges; a Lantern Moth; a statue in a mossy hat; a buried hall with a doormat;
 * a stair down to a flooded cellar (v47: open once the old mill turns, js/milllane.js); hedges and old pillars. Nobody lives here.
 * v27.1: the courtyard floor really is lower (everything inside it is drawn DROP px down, and the lawn is drawn over its near edge);
 * all stonework is voxel-drawn like the Quay; creatures animate; night glows sit above the night grade; creatures talk for themselves.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  var Garden = (GW.Garden = GW.Garden || {});
  var COLS = 20, ROWS = 18, OX = 42000, OY = 0;
  var IA = null, W = null;
  var BOUNDS = { x: OX - 820, y: -320, w: 1640, h: 1000 };
  var DEPTH = { floor: -1112, floorSnow: -1111, walls: -1106, ground: -1100, snow: -1099, decal: -880, shadow: -450, shaft: 700000, pool: 900020, moss: 900030, glow: 900100, tag: 950015 };
  var C = { u0: 3, u1: 18, v0: 2.5, v1: 15.5, drop: 20 };                 // the sunken courtyard (cells) and its depth (half-res px)
  var DROPW = C.drop * 2;

  function inCourt(gx, gy) { return gx >= C.u0 && gx <= C.u1 && gy >= C.v0 && gy <= C.v1; }
  function iso(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY + (inCourt(gx, gy) ? DROPW : 0) }; }
  function isoTop(gx, gy) { return { x: (gx - gy) * 32 + OX, y: (gx + gy) * 16 + OY }; }
  function depth(gx, gy) { return (gx + gy) * 10; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function sstep(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function warn() { if (root.console) console.warn.apply(console, ['[GW.Garden]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }

  var L = {
    door: { gx: 3.0, gy: 12.4 },
    fountain: { gx: 9.5, gy: 8.5 },
    hall: { gx: 15.2, gy: 3.6 },
    mat: { gx: 15.2, gy: 4.95 },
    stairs: { gx: 15.6, gy: 11.2 },
    statue: { gx: 5.4, gy: 5.2 },
    newt: { gx: 10.35, gy: 9.05 },
    warden: [[7.4, 12.2], [5.4, 12.6], [5.9, 10.6], [7.8, 10.9]],
    moth: [[12.5, 11.6], [14, 9.4], [11.6, 6.4], [8.2, 10.2]],
    mothFar: [15.4, 6.4],
    pillars: [[4.4, 9.4, 58, 0], [11.2, 12.6, 44, 1], [16.5, 8.2, 66, 0], [7.8, 3.4, 40, 1], [14.2, 6.8, 50, 1]],
    hedges: [[4.6, 7.4, 0], [6.4, 7.4, 0], [11.6, 3.5, 0], [8.2, 5.0, 2], [11.0, 5.0, 2], [12.8, 13.6, 0], [14.8, 13.4, 1], [8.8, 13.6, 0], [4.2, 2.95, 3],
             [18.9, 12.6, 3], [18.9, 6.0, 3], [7.0, 16.6, 3], [13.8, 16.5, 3], [2.0, 6.4, 3], [10.4, 16.8, 1]],
    rubble: [[10.5, 12.0, 0], [6.4, 8.6, 1], [13.4, 7.6, 0], [16.0, 13.6, 1]],
    flights: { fa: 9.2, fb: 6.3 }
  };
  Garden.layout = L; Garden.court = C;

  var S = { active: false, ready: false, opts: {}, night: 0, dusk: 0, t: 0.3, fill: 0 };
  Garden.active = function () { return !!S.active; };
  Garden.ready = function () { return !!S.ready; };

  // ---------- drawing helpers ----------
  function reg(o) { S.objs.push(o); return o; }
  function BM(n) { return (root.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function tex(key, canvas) {
    var sc = S.scene;
    if (!sc.textures.exists(key)) { sc.textures.addCanvas(key, canvas); safe('filter', function () { sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); }); }
    return key;
  }
  var ART = {};
  function art(name, make) { return ART[name] || (ART[name] = make()); }
  function putAt(key, P, x, y, d) { return reg(S.scene.add.image(x, y, tex('ga-' + key, P.c)).setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setDepth(d)); }
  function put(key, P, gx, gy, d) { var p = iso(gx, gy); return putAt(key, P, p.x, p.y, d == null ? depth(gx, gy) + 1 : d); }
  function glowLayer(key, P, img, d) {                // the glowing pixels of a voxel piece (runes, water), drawn additively above the night grade
    if (!P.glow) return null;
    tex('ga-' + key + '-glow', P.glow);
    return reg(S.scene.add.image(img.x, img.y, 'ga-' + key + '-glow').setOrigin(P.ax / P.c.width, P.ay / P.c.height).setScale(2).setBlendMode(BM('ADD')).setDepth(d || DEPTH.glow - 40).setAlpha(0));
  }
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
    var key = radial('ga-glow-' + rgb.replace(/,/g, '-'), 64, [[0, 'rgba(' + rgb + ',0.9)'], [0.45, 'rgba(' + rgb + ',0.35)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(d == null ? DEPTH.glow : d));
  }
  function pool(x, y, w, h, rgb) {
    var key = radial('ga-pool-' + rgb.replace(/,/g, '-'), 128, [[0, 'rgba(' + rgb + ',0.55)'], [0.5, 'rgba(' + rgb + ',0.2)'], [1, 'rgba(' + rgb + ',0)']]);
    return reg(S.scene.add.image(x, y, key).setDisplaySize(w, h).setBlendMode(BM('ADD')).setDepth(DEPTH.pool).setAlpha(0));
  }
  function shadow(gx, gy, w, h) {
    var key = radial('ga-shadow', 96, [[0, 'rgba(10,24,24,0.6)'], [0.6, 'rgba(10,24,24,0.3)'], [1, 'rgba(10,24,24,0)']]);
    var p = iso(gx, gy); return reg(S.scene.add.image(p.x, p.y, key).setDisplaySize(w, h || w * 0.45).setDepth(DEPTH.shadow));
  }
  function artMat() {
    var o = IA.cnv(32, 16), g = o.g, i;
    for (var y = 0; y < 9; y++) IA.R(g, 3 + (8 - y) * 0.5, 4 + y, 26, 1, y < 2 ? 0x8a6440 : y > 6 ? 0x4a3226 : 0x6a4a32);
    for (i = 0; i < 7; i++) IA.R(g, 7 + i * 3, 7, 2, 3, 0xe0b878);
    IA.R(g, 0, 10, 8, 6, 0x56402a); IA.R(g, 23, 11, 9, 5, 0x56402a); IA.R(g, 1, 10, 4, 1, 0x4f8a48); IA.R(g, 26, 11, 4, 1, 0x6aa856);
    IA.outlinePx(o, 0x1e1a2c);
    return { c: o.c, ax: 16, ay: 13 };
  }

  // ---------- ground: the lawn (with a hole where the courtyard sinks) and the paved floor below it ----------
  var GROUND = null;
  function paintGround() {
    if (GROUND) return GROUND;
    var Wd = BOUNDS.w / 2, H = BOUNDS.h / 2, X0 = (BOUNDS.x - OX) / 2, Y0 = (BOUNDS.y - OY) / 2, px, py;
    var lawn = IA.cnv(Wd, H), floor = IA.cnv(Wd, H), li = lawn.g.createImageData(Wd, H), fi = floor.g.createImageData(Wd, H), ld = li.data, fd = fi.data;
    var lmask = new Uint8Array(Wd * H), fmask = new Uint8Array(Wd * H);
    var G = [0x17402c, 0x205234, 0x2b663a, 0x3a7c3e, 0x549446], ST = [0x5a5f70, 0x6e7484, 0x7c8292, 0x8d92a0, 0x9ea4b2];
    for (py = 0; py < H; py++) for (px = 0; px < Wd; px++) {
      var X = X0 + px + 0.5, Y = Y0 + py + 0.5, u = Y / 16 + X / 32, v = Y / 16 - X / 32, hp = IA.h2(px, py), k = (py * Wd + px) * 4, col;
      // the lawn, everywhere except over the courtyard
      if (!(u >= C.u0 - 0.32 && u <= C.u1 && v >= C.v0 - 0.32 && v <= C.v1)) {
        var gi = 1.7 + (IA.fbm(u * 0.55 + 4, v * 0.55 + 8) - 0.5) * 3.6 + (hp < 0.1 ? 1 : hp < 0.2 ? -1 : 0);
        var de = Math.min(u, v, COLS - u, ROWS - v); if (de < 1.6) gi -= (1.6 - de) * 0.9;
        var nearRim = Math.min(Math.abs(u - C.u1), Math.abs(v - C.v1)); if ((u > C.u1 && u < C.u1 + 0.7 && v > C.v0 && v < C.v1 + 0.7) || (v > C.v1 && v < C.v1 + 0.7 && u > C.u0 && u < C.u1 + 0.7)) gi += 0.5 - nearRim;
        col = G[clamp(Math.round(gi), 0, 4)];
        var f = IA.h2(px >> 1, py >> 1);
        if (f < 0.008) col = [0xfff0b0, 0xb694ee, 0xf6adc8, 0xe8f0ff][(hp * 4) | 0]; else if (f > 0.988) col = hp < 0.5 ? 0x8a6a34 : 0x6a5a2a;
        ld[k] = col >> 16 & 255; ld[k + 1] = col >> 8 & 255; ld[k + 2] = col & 255; ld[k + 3] = 255; lmask[py * Wd + px] = 1;
      }
      // the paved floor (drawn DROP px lower): irregular flags, grassy joints, moss, and shade under the back walls
      if (u >= C.u0 - 0.05 && u <= C.u1 + 1.4 && v >= C.v0 - 0.05 && v <= C.v1 + 1.4) {
        var rowH = 0.62, row = Math.floor(v / rowH), fv = v / rowH - row, off = IA.h2(row, 7) * 3, s = u * 1.05 + off, si = Math.floor(s + IA.h2(Math.floor(s), row) * 0.6), fu = (s + IA.h2(Math.floor(s), row) * 0.6) - si;
        var th = IA.h2(si * 13 + 3, row * 7 + 1), moss = IA.fbm(u * 0.7 + 11, v * 0.7 + 3);
        if (fv < 0.09 || fu < 0.07) col = moss > 0.5 ? 0x3a6a36 : 0x3a3e4a;
        else {
          col = ST[clamp(Math.floor(th * 4.2 + (hp < 0.08 ? 1 : 0) - (fv > 0.85 ? 1 : 0)), 0, 4)];
          if (moss > 0.6 + th * 0.12) col = [0x2e6a36, 0x3f7a42, 0x4f8a48][(hp * 3) | 0];
          if (hp > 0.985) col = 0xb4b8c4;
          if (IA.h2(si, row + 50) < 0.12 && Math.abs(fu - 0.5 - (fv - 0.5) * 0.6) < 0.035) col = 0x3a3e4a;   // a crack
        }
        var sh = Math.min(u - C.u0, v - C.v0);
        if (sh < 0.75) { var m = 1 - sh / 0.75, r0 = col >> 16 & 255, g0 = col >> 8 & 255, b0 = col & 255; col = (Math.round(r0 * (1 - 0.45 * m)) << 16) | (Math.round(g0 * (1 - 0.45 * m)) << 8) | Math.round(b0 * (1 - 0.38 * m)); }
        fd[k] = col >> 16 & 255; fd[k + 1] = col >> 8 & 255; fd[k + 2] = col & 255; fd[k + 3] = 255; fmask[py * Wd + px] = 1;
      }
    }
    lawn.g.putImageData(li, 0, 0); floor.g.putImageData(fi, 0, 0);
    GROUND = { lawn: lawn.c, floor: floor.c, lmask: lmask, fmask: fmask, w: Wd, h: H };
    return GROUND;
  }
  function snowOf(mask, w, h, dens) {
    var o = IA.cnv(w, h), id = o.g.createImageData(w, h), d = id.data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { if (!mask[y * w + x] || IA.h2(x * 3, y * 5) > dens) continue; var q = (y * w + x) * 4; d[q] = 232; d[q + 1] = 240; d[q + 2] = 252; d[q + 3] = 225; }
    o.g.putImageData(id, 0, 0);
    return o.c;
  }
  function buildGround() {
    var G = paintGround(), sc = S.scene;
    reg(sc.add.image(BOUNDS.x, BOUNDS.y + DROPW, tex('ga-floor', G.floor)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.floor));
    reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('ga-lawn', G.lawn)).setOrigin(0, 0).setScale(2).setDepth(DEPTH.ground));
    S.snow.push(reg(sc.add.image(BOUNDS.x, BOUNDS.y + DROPW, tex('ga-floor-snow', snowOf(G.fmask, G.w, G.h, 0.5))).setOrigin(0, 0).setScale(2).setDepth(DEPTH.floorSnow)));
    S.snow.push(reg(sc.add.image(BOUNDS.x, BOUNDS.y, tex('ga-lawn-snow', snowOf(G.lmask, G.w, G.h, 0.82))).setOrigin(0, 0).setScale(2).setDepth(DEPTH.snow)));
    // retaining walls with their two flights of steps, and a coping lip along the near edges
    var Wl = art('walls', function () { return W.courtWalls({ a0: C.u0, a1: C.u1, b0: C.v0, b1: C.v1, drop: C.drop, fa: L.flights.fa, fb: L.flights.fb }); }), o = isoTop(0, 0);
    putAt('walls', Wl, o.x, o.y, DEPTH.walls);
    var c1 = art('copeA', function () { return W.coping(C.u1 - C.u0, true, 3); }), c2 = art('copeB', function () { return W.coping(C.v1 - C.v0, false, 5); });
    var p1 = isoTop(C.u0, C.v1 + 0.16), p2 = isoTop(C.u1 + 0.16, C.v0);
    putAt('copeA', c1, p1.x, p1.y, DEPTH.decal + 5); putAt('copeB', c2, p2.x, p2.y, DEPTH.decal + 5);
  }
  function hidesPlayfield(p) {
    for (var u = 0.5; u <= COLS - 0.5; u += 1) for (var v = 0.5; v <= ROWS - 0.5; v += 1) {
      var c = isoTop(u, v);
      if (Math.abs(c.x - p.x) < 84 && c.y < p.y + 6 && c.y > p.y - 232) return true;
    }
    return false;
  }
  var KINDS = ['oak', 'beech', 'oak', 'birch', 'pine', 'beech', 'oak'];
  function under(key, make, gx, gy, flip) { var im = put(key, art(key, make), gx, gy); if (flip) im.setFlipX(true); S.leafy.push(im); return im; }
  function underAt(r, gx, gy, lowOnly) {
    var k = r(), n = (r() * 3) | 0;
    if (k < 0.34) return under('fern' + n, function () { return W.fern(n + 4); }, gx, gy, r() < 0.5);
    if (k < 0.56 && !lowOnly) return under('bush' + n, function () { return W.bush(n + 5, n === 1); }, gx, gy, r() < 0.5);
    if (k < 0.8) return under('flow' + n, function () { return W.flowers(n); }, gx, gy, r() < 0.5);
    if (k < 0.88) return under('toad' + (n % 2), function () { return W.toadstools(n % 2 + 6); }, gx, gy, r() < 0.5);
    if (k < 0.94) return under('fern' + n, function () { return W.fern(n + 4); }, gx, gy, r() < 0.5);
    return under('rock' + (n % 2), function () { return W.rock(n + 13, false); }, gx, gy, r() < 0.5);
  }
  function buildTrees() {
    var r = IA.rng(88), x, y, e;
    for (e = 0; e < 96; e++) { var side = e % 2, along = r() * 23 - 2.5, off = (side ? COLS : ROWS) + 0.3 + r() * 4.4, ex = side ? off : along, ey = side ? along : off; underAt(r, ex, ey, false); }
    // the front lawn and the rim: flowers, ferns and low bushes
    for (e = 0; e < 18; e++) { var lx = C.u0 - 1 + r() * (C.u1 - C.u0 + 2), ly = C.v1 + 0.9 + r() * 1.6; if (Math.abs(lx - 10.4) < 1.3 && ly < 17.4) continue; underAt(r, lx, ly, false); }
    for (e = 0; e < 12; e++) { var rx = C.u1 + 0.8 + r() * 1.0, ry = C.v0 + r() * (C.v1 - C.v0); underAt(r, rx, ry, true); }
    for (y = -9; y <= ROWS + 8; y += 2) for (x = -9; x <= COLS + 8; x += 2) {
      var gx = x + (r() - 0.5) * 1.3, gy = y + (r() - 0.5) * 1.3;
      if (gx > 0.4 && gx < COLS - 1.0 && gy > 0.4 && gy < ROWS - 1.0) continue;
      var p = isoTop(gx, gy);
      if (hidesPlayfield(p)) continue;
      if (p.x < BOUNDS.x - 60 || p.x > BOUNDS.x + BOUNDS.w + 60 || p.y < BOUNDS.y - 20 || p.y > BOUNDS.y + BOUNDS.h + 220) continue;
      var kind = KINDS[(r() * KINDS.length) | 0], v = (r() * 2) | 0, small = r() < 0.3, key = 'tree-' + kind + v + (small ? 's' : '');
      var T = art(key, function () { return W.tree(kind, 21 + v * 9 + kind.length, small ? 0.82 : 1); }), im = put(key, T, gx, gy);
      if (r() < 0.5) im.setFlipX(true);
      S.leafy.push(im); shadow(gx + 0.5, gy + 0.2, kind === 'pine' ? 110 : 150, kind === 'pine' ? 44 : 60);
    }
  }

  // ---------- zones, tooltips ----------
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
  Garden._click = function (wx, wy) { var z = zoneAtPoint(wx, wy); if (!z) return null; runZone(z); return z.id; };
  Garden._zones = function () { return S.zones; };
  function cyc(arr, o) { var t = arr[o.n % arr.length]; o.n++; return t; }

  function egg(id) { safe('egg', function () { if (S.opts.onEgg) S.opts.onEgg(id); if (GW.Audio && GW.Audio.sfx) GW.Audio.sfx('egg'); }); }
  function sight(id) { safe('sight', function () { if (S.opts.onSight) S.opts.onSight(id); }); }

  // ---------- build: stonework ----------
  var PILLAR_LINES = [['A pillar from a garden pavilion. The roof is long gone. The pillar still stands to attention, just in case.', 'Scratched low down: "THIS WAY TO THE ROSES. (NO ROSES.)"'],
    ['Broken off at shoulder height. A good place to rest a cup of tea, if you had brought one.', 'A snail has drawn a slow silver map across it. The map goes nowhere, carefully.'],
    ['The tallest pillar in the garden. It is clearly the one in charge.', 'Someone once tied a ribbon round it. The ribbon is now mostly moss.'],
    ['A stub of a pillar, half buried. It has the look of something that has heard every story twice.'],
    ['This one has lost its top and found a fern instead. It seems happier for it.', 'Carved: a tiny watering can, and the words "DO NOT FORGET THE ROSES."']];
  var HEDGE_LINES = ['A hedge from a maze nobody finished. It is still, technically, a maze, if you are small enough.', 'Clipped perfectly flat on top. Someone round here takes edges very seriously.',
    'The hedge is trimmed on one side and wild on the other. It cannot decide what it wants to be.', 'A neat green ball on a neat green block. Very proper. Very pleased with itself.'];
  function buildThings() {
    var sc = S.scene, i, p;
    L.pillars.forEach(function (q, j) {
      var hgt = Math.round(q[2] * 0.72), P = art('pillar' + j, function () { return W.pillar(hgt, !!q[3], 7 + j * 3); }); put('pillar' + j, P, q[0], q[1]); shadow(q[0] + 0.2, q[1], 60, 24);
      var a = iso(q[0], q[1]); zone('pillar-' + j, a.x, a.y - hgt, 40, hgt * 2, { label: 'Old pillar', pri: 2, lines: PILLAR_LINES[j % PILLAR_LINES.length] });
    });
    L.hedges.forEach(function (h, j) {
      var kind = h[2], key = 'hedge' + kind + (j % 2), P = art(key, function () { return W.hedge(kind, j % 2 ? 4 : 3); });
      var im = put(key, P, h[0], h[1]); S.leafy.push(im); var a = iso(h[0], h[1]);
      zone('hedge-' + j, a.x, a.y - 18, 64, 44, { label: j % 4 === 0 ? 'Hedge' : '', pri: 1, lines: [HEDGE_LINES[j % HEDGE_LINES.length], HEDGE_LINES[(j + 2) % HEDGE_LINES.length]] });
    });
    L.rubble.forEach(function (q, j) { var key = q[2] ? 'drum' : 'rub' + j, P = art(key, function () { return q[2] ? W.drum(j + 2) : W.rock(30 + j, false); }); put(key, P, q[0], q[1]); });
    // the door back to the Old Wood, set into the left-hand wall
    var D = art('door', function () { return W.door(true, 1, true); }), dp = iso(L.door.gx, L.door.gy), dim = put('door', D, L.door.gx, L.door.gy);
    S.doorRunes = glowLayer('door', D, dim);
    S.doorGlow = glow(dp.x, dp.y - 50, 90, 90, '170,255,200', DEPTH.glow - 30);
    S.doorPool = pool(dp.x + 30, dp.y + 12, 170, 72, '170,255,200');
    zone('door', dp.x, dp.y - 60, 120, 132, { label: 'Stone door · back to the Old Wood', pri: 6, act: function () { Garden.leave(); } });
    // the fountain: dry, or full with three frames of moving water
    var fp = iso(L.fountain.gx, L.fountain.gy), F0 = art('fountain0', function () { return W.fountain(false); });
    S.fountain = put('fountain0', F0, L.fountain.gx, L.fountain.gy);
    S.fountainFrames = [0, 1, 2].map(function (k) { var P = art('fountainF' + k, function () { return W.fountain(true, k); }); return tex('ga-fountainF' + k, P.c); });
    S.fountainWater = [0, 1, 2].map(function (k) { var P = ART['fountainF' + k]; return P.glow ? tex('ga-fountainF' + k + '-glow', P.glow) : null; });
    S.fountainShine = reg(sc.add.image(fp.x, fp.y, S.fountainWater[0] || 'ga-fountain0').setOrigin(F0.ax / F0.c.width, F0.ay / F0.c.height).setScale(2).setBlendMode(BM('ADD')).setDepth(DEPTH.glow - 40).setAlpha(0));
    shadow(L.fountain.gx + 0.2, L.fountain.gy + 0.2, 160, 64);
    S.fountainGlow = glow(fp.x, fp.y - 30, 140, 96, '120,200,255', DEPTH.glow - 30);
    S.fountainPool = pool(fp.x, fp.y + 6, 220, 100, '120,200,255');
    S.fountainZone = zone('fountain', fp.x, fp.y - 32, 120, 84, { label: 'Fountain', pri: 3, act: fountainTap });
    // the statue
    var St = art('statue', W.statue), sp = iso(L.statue.gx, L.statue.gy); put('statue', St, L.statue.gx, L.statue.gy); shadow(L.statue.gx + 0.2, L.statue.gy, 70, 28);
    zone('statue', sp.x, sp.y - 54, 52, 104, { label: 'Mossy statue', pri: 5, act: function (z) { zsay(z, 'A stone gardener with a stone watering can. Its mossy hat has a nest in it, and the nest has an egg in it. A very small bird, wearing a leaf, glares at you.'); egg('garden-statue-hat'); } });
    // the buried hall and its doormat
    var Hl = art('hall', W.hall), hp = iso(L.hall.gx, L.hall.gy); put('hall', Hl, L.hall.gx, L.hall.gy);
    zone('hall', hp.x, hp.y - 50, 150, 110, { label: 'Buried hall', pri: 2, lines: ['A great hall, sunk to its windows in earth and roots. A dark doorway waits in the middle, politely.', 'From inside: a faint drip, drip, and what sounds like someone clearing their throat to begin a very long speech.', 'The doorway is blocked a few steps in by a heap of old stone. Whatever is beyond is for another day.'] });
    var Mt = art('mat', artMat), mp = iso(L.mat.gx, L.mat.gy); put('mat', Mt, L.mat.gx, L.mat.gy, DEPTH.decal + 3);
    zone('mat', mp.x, mp.y - 6, 60, 36, { label: 'Doormat', pri: 5, act: function (z) { zsay(z, 'A doormat poking out of the earth. It says "WELCOME" in worn letters, and under it, smaller: "(PLEASE DIG)." You have never felt so invited, or so unqualified.'); egg('garden-hall-doormat'); } });
    // the stair down to the flooded cellar
    var Sr = art('stairs', W.stairPit), stp = iso(L.stairs.gx, L.stairs.gy), sim = put('stairs', Sr, L.stairs.gx, L.stairs.gy, DEPTH.decal + 3);
    S.cellarShine = glowLayer('stairs', Sr, sim, DEPTH.glow - 45);
    zone('stairs', stp.x, stp.y + 10, 90, 60, { label: 'Stair down', pri: 3, act: function (z) {
      if (GW.MillLane && GW.MillLane.running && GW.MillLane.running() && GW.Interior && GW.Interior.go) { zsay(z, 'The dark water is gone, all but a gleam at the bottom. Down the wet steps, toward the hum.'); root.setTimeout(function () { if (S.active) safe('cellar', function () { GW.Interior.go('garden-cellar'); }); }, 900); return; }   // v47
      zsay(z, STAIR[(S.stN = ((S.stN == null ? -1 : S.stN) + 1)) % STAIR.length]);
    } });
    var STAIR = ['A stair going down into dark water. Something below hums: a low, ancient hum, like a kettle that has been boiling for centuries.', 'The bottom step is wet. The one below that is wetter. You get the idea.', 'A ripple crosses the water, though nothing touched it. The hum stops, politely, then starts again.', 'A long way off, deep under the hill, something is holding all this water up. A stopped wheel, perhaps. If it ever turned again...'];
    // the flights of steps in the walls
    p = iso(L.flights.fa, C.v0 + 0.3); zone('flight-back', p.x, p.y - 20, 60, 50, { label: 'Old steps', pri: 1, lines: ['Steps worn into dips by a thousand garden boots. The middle of each step is a little bowl.'] });
    p = iso(C.u0 + 0.3, L.flights.fb); zone('flight-left', p.x, p.y - 20, 60, 50, { pri: 1, lines: ['Six steps down from the lawn. Somebody counted them and carved the number on the top one: "6 (PROBABLY)".'] });
  }
  var FOUNTAIN_FULL = ['The fountain is full, and gurgling with pride. The water will go back to sleep at dawn.', 'Silver water, chattering to itself in a language that sounds like teaspoons.'];
  var FOUNTAIN_DRY_DAY = ['A dry fountain, patient and mossy. A newt sits on the rim, waiting for something to happen to the water.', 'Dry leaves in the basin, and one very determined acorn.'];
  var FOUNTAIN_DRY_NIGHT = ['A dry basin. A faint splash comes from somewhere. A newt on the rim looks very, very expectant.', 'Moonlight fills the fountain. It is not quite the same as water. The newt is waiting to be asked.'];
  function fountainTap(z) {
    if (S.fill > 0 && S.night > 0.5) { zsay(z, 'The water is still, silver and full. In it: the Old Wood, the stars, and your face wearing a tiny crown made of moonlight.'); egg('garden-fountain-wish'); return; }
    if (S.fill > 0) return zsay(z, cyc(FOUNTAIN_FULL, S.fq || (S.fq = { n: 0 })));
    zsay(z, S.night > 0.5 ? cyc(FOUNTAIN_DRY_NIGHT, S.fn || (S.fn = { n: 0 })) : cyc(FOUNTAIN_DRY_DAY, S.fd || (S.fd = { n: 0 })));
  }

  // ---------- creatures ----------
  function frames(id, set) {
    var keys = {};
    Object.keys(set.frames).forEach(function (k) { keys[k] = set.frames[k].map(function (P, i) { var key = 'ga-' + id + '-' + k + i; tex(key, P.c); return key; }); });
    var P0 = set.frames.idle[0]; return { keys: keys, ox: P0.ax / P0.c.width, oy: P0.ay / P0.c.height };
  }
  function creature(id, set, gx, gy, sh) {
    var F = frames(id, set), p = iso(gx, gy);
    var im = reg(S.scene.add.image(p.x, p.y, F.keys.idle[0]).setOrigin(F.ox, F.oy).setScale(2).setDepth(depth(gx, gy) + 1));
    return { img: im, keys: F.keys, n: 0, t: 0, fi: 0, ft: 0, gx: gx, gy: gy, x: p.x, y: p.y, moving: false, shadow: sh === false ? null : shadow(gx + 0.15, gy, 56, 22) };
  }
  function setOf(c) { if (c.t > 0 && c.keys.alt) return 'alt'; if (c.moving && c.keys.walk) return 'walk'; return 'idle'; }
  function showFrame(c) { var set = c.keys[setOf(c)]; c.img.setTexture(set[c.fi % set.length]); }
  function pose(c, alt, ms) { c.t = alt ? ms || 2600 : 0; c.fi = 0; c.ft = 0; showFrame(c); }
  var RATE = { idle: 560, walk: 200, alt: 320 };
  function animate(c, dt, rate) { var s0 = setOf(c); c.ft += dt; if (c.ft > (rate || RATE[s0] || 400)) { c.ft = 0; c.fi++; } if (c.t > 0) { c.t -= dt; if (c.t <= 0) { c.t = 0; c.fi = 0; } } showFrame(c); }
  function place(c, gx, gy, dy) {
    var p = iso(gx, gy); c.gx = gx; c.gy = gy; c.x = p.x; c.y = p.y;
    c.img.setPosition(p.x, p.y + (dy || 0)).setDepth(depth(gx, gy) + 1);
    if (c.shadow) c.shadow.setPosition(p.x, p.y);
    if (c.zone) moveZone(c.zone, p.x, p.y - c.zh);
  }
  var WARDEN_A = ['"Tidy," rustles the Moss Warden, snipping a leaf, then another, then one of its own. It has no idea it is a hedge.', '"Edges! Lovely crisp edges. That is what a garden is for."',
    '"Someone let the ivy in again. I have written it a strongly worded leaf."', '"Mind the lawn. I mean the paving. I mean, mind everything, please."'];
  var WARDEN_B = ['It trims a little more. The shears look tired. The Warden does not.', '"Just a little off the top." It means itself.',
    '"The fountain wants a trim. No? Water cannot be trimmed? Hmph."', '"One hundred and twelve hedges. I have tidied them all. Some of them twice."'];
  var NEWT_DAY = ['The newt dives off the rim with great confidence into a bone-dry basin. "After dark," it says from the bottom. "Ask me properly."', '"I manage this fountain. Office hours are moonlight only."',
    '"Dry? This is my daytime look. Very fashionable among newts."', '"Come back when it is dark. I have a trick. It is a very good trick."'];
  var NEWT_FULL = ['The newt floats in the water, quite smug. "My fountain," it says. "You may look."', '"Yes, I did that. No, I will not sign anything."',
    '"Do not drink it. It is mostly newt."', '"At dawn the water goes back to sleep. So do I."'];
  var MOTH = ['"Follow me! This way! Probably!" The moth flutters a few steps off, then waits for you.', '"I know where the secret door is. Or the sandwich. One of the two."',
    '"Do not mind the lantern. I borrowed it from a firefly. Permanently."', '"Oh! Hello! Have we met? I feel we were just going somewhere together."'];
  function buildCreatures() {
    var wd = creature('warden', W.warden(), L.warden[0][0], L.warden[0][1]); S.warden = wd; wd.zh = 34; wd.leg = 0; wd.u = 0; wd.wait = 3500; wd.la = { n: 0 }; wd.lb = { n: 0 };
    wd.zone = zone('warden', wd.x, wd.y - 34, 60, 76, { label: 'Moss Warden', pri: 5, act: function (z) {
      sight('moss-warden');
      if (wd.t > 0) return;
      wd.n++; wd.moving = false; wd.wait = Math.max(wd.wait, 3000);
      if (wd.n % 3 === 0) { pose(wd, true, 4200); egg('garden-warden-trim'); zsay(z, 'Snip, snip, snip. The Warden trims itself into a perfect cube, sees you watching and blushes bright pink all over.'); }
      else zsay(z, wd.n % 3 === 1 ? cyc(WARDEN_A, wd.la) : cyc(WARDEN_B, wd.lb)); } });
    var nt = creature('newt', W.newt(), L.newt.gx, L.newt.gy, false); S.newt = nt; nt.zh = 14; nt.ld = { n: 0 }; nt.lf = { n: 0 };
    nt.zone = zone('newt', nt.x, nt.y - 14, 50, 36, { label: 'Fountain Newt', pri: 6, act: function (z) {
      sight('fountain-newt');
      if (nt.t > 0) return;
      if (S.night > 0.5 && S.fill <= 0) { S.fill = 1; pose(nt, true, 3200); egg('garden-newt-splash'); zsay(z, 'The newt does a tiny, serious dive. SPLASH! Clear water springs up from the old pipes and fills the whole fountain. Applause, from one newt.'); }
      else if (S.fill > 0) zsay(z, cyc(NEWT_FULL, nt.lf));
      else { pose(nt, true, 1800); zsay(z, cyc(NEWT_DAY, nt.ld)); } } });
    var mt = creature('moth', W.moth(), L.moth[0][0], L.moth[0][1], false); S.moth = mt; mt.leg = 0; mt.u = 0; mt.guide = 0; mt.lt = 0; mt.lm = { n: 0 };
    mt.glow = glow(mt.x, mt.y, 70, 70, '255,230,140', DEPTH.glow - 20);
    mt.pool = pool(mt.x, mt.y, 110, 50, '255,220,140');
    mt.zone = zone('moth', mt.x, mt.y - 26, 56, 56, { label: 'Lantern Moth', pri: 7, act: function (z) {
      sight('lantern-moth');
      if (mt.guide > 0) return;
      mt.n++;
      if (mt.n % 2 === 1) zsay(z, cyc(MOTH, mt.lm));
      else { mt.guide = 1; mt.u = 0; mt.from = { x: mt.gx, y: mt.gy }; zsay(z, 'It sets off towards the buried hall, very sure of itself.'); } } });
  }
  function buildFx() {
    var sc = S.scene, r = IA.rng(6), i, p;
    var sh = tex('ga-shaft', GW.Forest.kit().shaft());
    S.shafts = [[5, 13], [10, 5], [14, 11], [8, 9], [16, 8]].map(function (q) { var a = iso(q[0], q[1]); return reg(sc.add.image(a.x, a.y - 150, sh).setDisplaySize(70, 360).setAngle(22).setBlendMode(BM('ADD')).setDepth(DEPTH.shaft)); });
    S.moss = [];
    for (i = 0; i < 44; i++) { var gx = 1 + r() * 18, gy = 1 + r() * 16; p = iso(gx, gy); S.moss.push({ img: glow(p.x, p.y, 12 + r() * 14, 8 + r() * 8, r() < 0.6 ? '110,255,200' : '150,170,255', DEPTH.moss), ph: r() * 6.283 }); }
    S.motes = [];
    for (i = 0; i < 22; i++) { p = iso(r() * 20, r() * 18); S.motes.push({ img: glow(p.x, p.y - 20 - r() * 60, 8, 8, '255,240,150'), x: p.x, y: p.y - 20 - r() * 60, ph: r() * 6.283, sp: 0.0004 + r() * 0.0006 }); }
  }

  // ---------- input ----------
  function installInput() {
    var sc = S.scene, down = null;
    if (!sc.input || !sc.input.on) return;
    function wp(p) { var cam = sc.cameras.main; return cam.getWorldPoint ? cam.getWorldPoint(p.x, p.y) : { x: p.worldX, y: p.worldY }; }
    function pinch() { return !!(sc.input.pointer2 && sc.input.pointer2.isDown); }
    function blocked() { try { return !!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()); } catch (e) { return false; } }   // v47: a room can be open over the garden now
    sc.input.on('pointerdown', function (p) { down = pinch() ? null : { x: p.x, y: p.y }; });
    sc.input.on('pointerup', function (p, over) {
      var d = down; down = null;
      if (!S.active || S.moving || !d || blocked() || pinch() || Math.hypot(p.x - d.x, p.y - d.y) > 10 || (over && over.length)) return;
      var w = wp(p), z = zoneAtPoint(w.x, w.y);
      if (!z) return;
      setHover(null); safe('zone-' + z.id, function () { runZone(z); });
    });
    sc.input.on('pointermove', function (p) { if (!S.active) return; if (p.isDown || blocked()) { setHover(null); return; } var w = wp(p); setHover(zoneAtPoint(w.x, w.y)); });
  }

  // ---------- install / enter / leave ----------
  function setVisibleAll(v) { S.objs.forEach(function (o) { try { o.setVisible(v); } catch (e) { /* gone */ } }); }
  Garden.install = function (scene, opts) {
    if (S.installed) return Garden;
    IA = GW.IslandArt; W = GW.WoodArt;
    if (!scene || !scene.add || !IA || !W || !GW.Forest || !GW.Forest.kit) { warn('install skipped'); return Garden; }
    S.installed = true; S.scene = scene; S.opts = opts || {};
    S.getTime = S.opts.getTime || function () { return scene.timeOfDay != null ? scene.timeOfDay : 0.3; };
    S.objs = []; S.zones = []; S.leafy = []; S.snow = []; ART = {}; S.fill = 0;
    S.ready = true;                                       // v27.1: the pictures are painted on the first visit (behind the fade), see build()
    return Garden;
  };
  function build() {
    if (S.built) return;
    S.built = true;
    safe('ground', buildGround); safe('trees', buildTrees); safe('things', buildThings); safe('creatures', buildCreatures); safe('fx', buildFx);
    safe('input', installInput);
    setVisibleAll(false);
  }
  Garden._build = build;
  function dayState() {
    var t = (((S.getTime() % 1) + 1) % 1), n = 0.5 + 0.5 * Math.cos(2 * Math.PI * t);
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
  function season() { try { return (GW.Season && GW.Season.get && GW.Season.get()) || 'spring'; } catch (e) { return 'spring'; } }
  function applySeason() {
    var s = season(), tint = { winter: 0xc4d4ea, autumn: 0xffb070, summer: 0xf0ffd8 }[s] || 0xffffff;
    S.snow.forEach(function (o) { o.setVisible(S.active && s === 'winter'); });
    S.leafy.forEach(function (o) { if (tint === 0xffffff) o.clearTint(); else o.setTint(tint); });
  }
  function swapIn() {
    var cam = S.scene.cameras.main, a = iso(L.door.gx + 3.4, L.door.gy - 2.4);
    if (S.active) return;
    build();
    S.active = true;
    setVisibleAll(true); dayState(); moveGrade(true);
    cam.setBounds(BOUNDS.x, BOUNDS.y, BOUNDS.w, BOUNDS.h);
    cam.centerOn(a.x, a.y - 20);
    applySeason(); amb('forest');
    if (S.opts.onInfo) S.opts.onInfo({ id: 'garden', name: 'The Sunken Garden', role: 'Behind the stone door in the Old Wood', activity: 'You step through the door and down into an old courtyard. Paving, hedges, and a very patient quiet.' });
  }
  function swapOut() {
    if (!S.active) return;
    S.active = false; setHover(null);
    if (S.tip) { safe('tip', function () { S.tip.destroy(); }); S.tip = null; }
    setVisibleAll(false); moveGrade(false); amb(null);
    safe('backToWood', function () { if (GW.Forest && GW.Forest.resume) GW.Forest.resume(); });
  }
  function transition(swap) {
    var cam = S.scene.cameras.main, done = false;
    S.moving = true;
    function go() { if (done) return; done = true; var RT = GW.RoadTrip; if (S.built || !RT || !RT.whenBuilt) return land(); RT.whenBuilt({ built: function () { return !!S.built; } }, 'Garden', false, land); }      // v52: the "on the way" sign while it is painted
    function land() { safe('swap', swap); safe('fadeIn', function () { if (cam.fadeIn) cam.fadeIn(650, 0, 0, 0); }); root.setTimeout(function () { S.moving = false; }, 500); }
    if (!cam.fadeOut) return go();
    safe('fadeOut', function () { cam.fadeOut(300, 0, 0, 0, function (c, pr) { if (pr >= 1) go(); }); });
    root.setTimeout(go, 520);
  }
  Garden.enter = function (o) {
    if (!S.ready || S.active || S.moving) return false;
    if (o && o.fade === false) { swapIn(); return true; }
    transition(swapIn); return true;
  };
  Garden.leave = function (o) {
    if (!S.ready || !S.active || S.moving) return false;
    if (o && o.fade === false) { swapOut(); return true; }
    transition(swapOut); return true;
  };

  // pottering from one spot to the next, pausing between
  function walkBetween(c, spots, dt, speed, pause) {
    if (c.t > 0) { c.moving = false; return; }
    if (!c.moving) { c.wait -= dt; if (c.wait <= 0) { c.moving = true; c.u = 0; c.from = spots[c.leg]; c.leg = (c.leg + 1) % spots.length; c.to = spots[c.leg]; c.img.setFlipX(iso(c.to[0], c.to[1]).x < iso(c.from[0], c.from[1]).x); } return; }
    var len = Math.hypot(c.to[0] - c.from[0], c.to[1] - c.from[1]) || 1;
    c.u = Math.min(1, c.u + dt * speed / len);
    place(c, c.from[0] + (c.to[0] - c.from[0]) * c.u, c.from[1] + (c.to[1] - c.from[1]) * c.u);
    if (c.u >= 1) { c.moving = false; c.wait = pause; c.fi = 0; }
  }
  Garden.update = function (time, delta) {
    if (!S.ready || !S.active) return;
    safe('update', function () {
      var dt = Math.min(100, delta || 16), n, p;
      dayState(); n = S.night;
      var inR = !!(GW.Interior && GW.Interior.isOpen && GW.Interior.isOpen()); if (S.wasIn && !inR) amb('forest'); S.wasIn = inR;   // v47: back up from the cellar
      var nk = sstep(0.35, 0.8, n);
      if (!S.lastSeason || time - S.lastSeason > 1000) { S.lastSeason = time; applySeason(); }
      S.shafts.forEach(function (s, j) { s.setAlpha((1 - n) * (0.3 + 0.12 * Math.sin(time * 0.0005 + j * 2)) * (1 - 0.4 * S.dusk)); });
      S.moss.forEach(function (m) { m.img.setAlpha(n * (0.45 + 0.35 * Math.sin(time * 0.0014 + m.ph))); });
      S.motes.forEach(function (m) { m.img.setPosition(m.x + Math.sin(time * m.sp + m.ph) * 34, m.y + Math.cos(time * m.sp * 1.7 + m.ph) * 18).setAlpha((n + 0.5 * S.dusk) * Math.max(0, Math.sin(time * 0.002 + m.ph * 3)) * 0.8); });
      S.doorGlow.setAlpha(0.35 + 0.25 * n + 0.1 * Math.sin(time * 0.002));
      S.doorPool.setAlpha(nk * 0.85);
      if (S.doorRunes) S.doorRunes.setAlpha(0.15 + 0.7 * nk);
      if (S.cellarShine) S.cellarShine.setAlpha(0.15 + 0.45 * nk * (0.7 + 0.3 * Math.sin(time * 0.0019)));
      // the fountain fills at night and drains at dawn; when full the water moves
      if (n <= 0.5 && S.fill > 0) S.fill = Math.max(0, S.fill - dt / 3000);
      var full = S.fill > 0.4, wf = Math.floor(time / 260) % 3;
      S.fountain.setTexture(full ? S.fountainFrames[wf] : 'ga-fountain0');
      if (S.fountainWater[wf]) S.fountainShine.setTexture(S.fountainWater[wf]);
      S.fountainShine.setAlpha(full ? 0.25 + 0.45 * nk : 0);
      S.fountainGlow.setAlpha(full ? (0.25 + 0.3 * n) * (0.8 + 0.2 * Math.sin(time * 0.003)) : 0);
      S.fountainPool.setAlpha(full ? nk * 0.8 : 0);
      // creatures
      walkBetween(S.warden, L.warden, dt, 0.00036, 3200 + 2600 * Math.random());
      animate(S.warden, dt);
      animate(S.newt, dt, 700);
      S.newt.img.y = S.newt.y + Math.round(Math.sin(time * 0.003)) * 1;
      var mt = S.moth, gx, gy;
      if (mt.guide > 0) {                                           // led off towards the hall, then forgets and flutters back
        mt.u += dt / 4200;
        if (mt.u < 1) { var k = mt.u * mt.u * (3 - 2 * mt.u); gx = mt.from.x + (L.mothFar[0] - mt.from.x) * k; gy = mt.from.y + (L.mothFar[1] - mt.from.y) * k; }
        else if (mt.u < 1.6) { var a = (mt.u - 1) * 14; gx = L.mothFar[0] + Math.cos(a) * 0.6; gy = L.mothFar[1] + Math.sin(a) * 0.6; if (!mt.said) { mt.said = true; egg('garden-moth-lost'); say(iso(gx, gy).x, iso(gx, gy).y - 60, 'The moth stops. Looks about. Spins in a circle. "...Where was I going?" It has forgotten, entirely.'); } }
        else { var k2 = clamp((mt.u - 1.6) / 0.9, 0, 1); gx = L.mothFar[0] + (L.moth[0][0] - L.mothFar[0]) * k2; gy = L.mothFar[1] + (L.moth[0][1] - L.mothFar[1]) * k2; if (mt.u >= 2.5) { mt.guide = 0; mt.said = false; mt.leg = 0; mt.lt = 0; } }
      } else {
        mt.lt = (mt.lt || 0) + dt / 5200; if (mt.lt >= 1) { mt.lt = 0; mt.leg = (mt.leg + 1) % L.moth.length; }
        var A = L.moth[mt.leg], B = L.moth[(mt.leg + 1) % L.moth.length], kk = mt.lt * mt.lt * (3 - 2 * mt.lt);
        gx = A[0] + (B[0] - A[0]) * kk; gy = A[1] + (B[1] - A[1]) * kk;
      }
      mt.gx = gx; mt.gy = gy; p = iso(gx, gy);
      var bob = Math.sin(time * 0.004) * 6;
      mt.img.setPosition(p.x, p.y - 38 + bob).setDepth(depth(gx, gy) + 40);
      animate(mt, dt, mt.guide > 0 ? 90 : 140);
      mt.glow.setPosition(p.x, p.y - 22 + bob).setAlpha(0.35 + 0.45 * n + 0.1 * Math.sin(time * 0.01));
      mt.pool.setPosition(p.x, p.y + 4).setAlpha(nk * 0.6);
      moveZone(mt.zone, p.x, p.y - 38 + bob);
    });
  };
  Garden._state = function () { return S; };
})();
