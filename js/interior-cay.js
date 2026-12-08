/* Griffinwood Village - js/interior-cay.js (v21, agent A)  The Hollow Hulk: inside the beached ghost galleon on Mournwhistle Cay.
 * One noZone room, opened from the Cay map (js/cay.js) with GW.Interior.go('cay-hulk'); the hole in the hull (or Esc / the close button)
 * leaves back to the Cay with GW.Interior.close().
 *   'cay-hulk'  A ghostly parlour on a tilted floor (everything slowly rolls to starboard): portraits whose eyes follow you and then
 *               get embarrassed, an organ that plays itself badly, a chandelier of green candles, a wingback chair and tea, Captain
 *               Ninefog's mirror where he practises "boo", a sea chest that snores, and a boo-bat on the ceiling beam.
 * People: Captain Wispwell Ninefog (inside when GW.Cay.ninefogInside(t)), Grizelda Gloam (inside when GW.Cay.grizeldaInside(t); asleep
 *   in the wingback chair at night, her jaw in her lap). Their looks come from GW.Cay._sheet (js/cay.js); a plain stand-in otherwise.
 *   Walkers follow fixed, checked lanes; no idle spot is within 0.9 cell of the door.
 * Eggs (room 'cay-hulk'): hulk-boo-mirror, hulk-snoring-chest.   Bestiary: GW.Interior.sight('boo-bat').
 * Audio: GW.Audio.setRoomAmbience('cay-hulk') (the lead maps it; 'pirate-ship' or 'lighthouse' make fine stand-ins), null on leaving.
 * v22 (agent C): a trapdoor in the Hulk's floor (front left of the rug) goes down to
 *   'hulk-cellar'  The Sunken Cellar: the hold under the galleon, ankle-deep in clear water, lantern-lit. Grizelda's "savings": a hoard of
 *                  gold coins that are chocolate, a chest of mismatched spoons, a jar of boiled-sweet "gems", her ledger, a porthole with a
 *                  fish looking in, a dripping beam, and a coin crab in a tiny crown. The ladder goes back up to 'cay-hulk'.
 *   Egg (room 'hulk-cellar'): cellar-chocolate-coins.  Bestiary: GW.Interior.sight('coin-crab') (tap the crab).  Audio: 'hulk-cellar'.
 * All art, names and jokes are original. Load after js/interior.js (and after js/cay.js if it exists; it is looked up lazily).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var FW = 26, FH = 36;
  function nightish(t) { return t > 0.8 || t < 0.22; }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function safe(fn) { try { return fn(); } catch (e) { if (window.console) console.warn('[cay rooms]', e); return null; } }
  function ninefogIn(t) { if (GW.Cay && GW.Cay.ninefogInside) return GW.Cay.ninefogInside(t); t = ((t % 1) + 1) % 1; return (t >= 0.42 && t < 0.58) || (t >= 0.04 && t < 0.2); }
  function grizIn(t) { if (GW.Cay && GW.Cay.grizeldaInside) return GW.Cay.grizeldaInside(t); t = ((t % 1) + 1) % 1; return (t >= 0.6 && t < 0.68) || t >= 0.92 || t < 0.2; }
  function grizAsleep(t) { t = ((t % 1) + 1) % 1; return t >= 0.92 || t < 0.2; }

  // ------------------------------------------------------------------ small drawing helpers
  function ell(g, cx, cy, rx, ry, col) {
    var n = Math.ceil(ry); g.fillStyle = col;
    for (var j = -n; j <= n; j++) { var k = 1 - (j * j) / ((ry + 0.4) * (ry + 0.4)); if (k <= 0) continue; var w = rx * Math.sqrt(k), xa = Math.round(cx - w), xb = Math.round(cx + w); if (xb > xa) g.fillRect(xa, Math.round(cy + j), xb - xa, 1); }
  }
  function cvs(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
  function wpf(wall, u, v) { var G = L.G(); return wall === 'R' ? [G.OX + u, G.OY + Math.floor(u / 2) - v] : [G.OX - 1 - u, G.OY + Math.floor(u / 2) - v]; }
  function wallRect(wall, u0, u1, v0, v1) {
    var q = [wpf(wall, u0, v0), wpf(wall, u1, v0), wpf(wall, u1, v1), wpf(wall, u0, v1)], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    q.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function isoBoxOn(q, x0, y0, x1, y1, z0, z1, top, l, r) {
    poly(q, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], l); poly(q, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], r);
    poly(q, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function boxRect(x0, y0, x1, y1, z0, z1, pad) {
    var pts = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1), P(x1, y1, z1)], a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    pts.forEach(function (p) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); }); pad = pad || 0;
    return { x: a - pad, y: b - pad, w: c - a + pad * 2, h: d - b + pad * 2 };
  }
  function shadowOn(g, cx, cy, rx, ry, a) { g.fillStyle = 'rgba(10,20,18,' + (a || 0.3) + ')'; var c = P(cx, cy, 0); for (var j = -ry; j <= ry; j++) { var ww = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(c[0] - ww, c[1] + j, ww * 2, 1); } }
  function ambience(sc, key) {
    function amb(v) { try { if (GW.Audio && GW.Audio.setRoomAmbience) GW.Audio.setRoomAmbience(v); } catch (e) { /* audio is optional */ } }
    sc.ambOn = true; amb(key);
    var off = function () { if (sc.ambOn) { sc.ambOn = false; amb(null); } };
    sc.ambOff = off; try { sc.events.once('shutdown', off); sc.events.once('destroy', off); } catch (e) { /* the tick covers it */ }
  }
  function leaveTo(from, line2, wall, u, v) {
    return function (sc) { var p = wpf(wall, u, v); sc.say(line2, p[0], p[1], 'parch'); L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === from) GW.Interior.close(); } catch (e) { /* stays */ } }, 700); };
  }
  var NOWHERE = { building: null, noZone: true, foot: { x0: 0, y0: 0, x1: 0, y1: 0 }, zonePoly: function () { return null; }, signAt: function () { return { x: -99999, y: -99999 }; } };
  function roomDef(o) { var d = {}; Object.keys(NOWHERE).forEach(function (k) { d[k] = NOWHERE[k]; }); Object.keys(o).forEach(function (k) { d[k] = o[k]; }); return d; }

  // ------------------------------------------------------------------ the view through the portholes: grey sea, fog, and green wisps at night
  var SKY = { day: ['#8a9690', '#c4ccc4'], dusk: ['#5a4a6a', '#c89a8a'], night: ['#08141a', '#163a32'] };
  var SEA = { day: ['#5a7068', '#2e403c'], dusk: ['#6a5468', '#2a2438'], night: ['#123028', '#061410'] };
  function fogPano(w, h, kind, seed) {
    var c = cvs(w, h), q = c.g, r = rng(seed), hz = Math.round(h * 0.55), y, i, sk = SKY[kind], se = SEA[kind];
    for (y = 0; y < hz; y++) R(q, 0, y, w, 1, mix(sk[0], sk[1], Math.pow(y / Math.max(1, hz), 1.2)));
    for (y = hz; y < h; y++) R(q, 0, y, w, 1, mix(se[0], se[1], (y - hz) / Math.max(1, h - hz)));
    for (i = 0; i < 5; i++) { var fy = Math.round(hz - 4 + r() * 8), fx = r() * w; R(q, Math.round(fx - 8), fy, 16 + (r() * 10 | 0), 1, kind === 'night' ? '#2a5a48' : '#d8ded8'); }
    R(q, 0, hz, w, 1, kind === 'night' ? '#3a7a5a' : '#b8c4bc');
    if (kind === 'night') for (i = 0; i < 3; i++) { var wx = 3 + (r() * (w - 6) | 0), wy = 3 + (r() * (hz - 3) | 0); R(q, wx, wy, 2, 2, '#9cffc0'); R(q, wx - 1, wy, 1, 1, '#4aa878'); }
    if (kind === 'day') for (i = 0; i < w * h / 30; i++) R(q, r() * w | 0, r() * h | 0, 1, 2, 'rgba(230,240,236,0.5)');   // drizzle on the glass
    return c.c;
  }
  function maskRound(wq, win, pan, WH) {
    var rd = win.w / 2;
    for (var u = 0; u < win.w; u++) { var dx = u + 0.5 - rd, hh = Math.round(2 * Math.sqrt(Math.max(0, rd * rd - dx * dx))); if (hh <= 0) continue; var y0 = Math.round(win.h / 2 - hh / 2); wq.g.drawImage(pan, u, y0, 1, hh, win.u0 + u, WH - win.v0 - win.h + y0, 1, hh); }
  }
  function shearInto(g, src, left) { var G = L.G(); for (var u = 0; u < src.width; u++) g.drawImage(src, u, 0, 1, G.WH, left ? G.OX - 1 - u : G.OX + u, G.OY + Math.floor(u / 2) - G.WH, 1, G.WH); }
  function portOverlays(geom, wins, seed) {
    return function () {
      L.setGeom(geom);
      var G = L.G(), out = {};
      ['day', 'dusk', 'night'].forEach(function (kind) {
        var room = mk(G.RW, G.RH), wc = mk(G.NX * 16, G.WH);
        wins.forEach(function (w, k) { maskRound(wc, w, fogPano(w.w, w.h, kind, seed + k * 7), G.WH); });
        shearInto(room.g, wc.c, false);
        out[kind] = room.c;
      });
      out.door = mk(G.RW, G.RH).c; out.shaft = mk(G.RW, G.RH).c;
      return out;
    };
  }

  // ------------------------------------------------------------------ people (looks from js/cay.js, or a plain stand-in)
  function personKey(sc, id) {
    var key = 'gwi-cay-' + id;
    if (!sc.textures.exists(key)) {
      var sh = (GW.Cay && GW.Cay._sheet) ? safe(function () { return GW.Cay._sheet(id); }) : null;
      if (!sh) { var o = mk(FW, FH); R(o.g, 8, 14, 10, 20, OUT); R(o.g, 9, 15, 8, 18, id === 'ninefog' ? '#8adcc4' : '#5a3a5a'); R(o.g, 9, 4, 8, 10, OUT); R(o.g, 10, 5, 6, 8, '#e8e2cc'); sh = { c: o.c, frames: [{ n: 'idle-down-0', x: 0 }] }; }
      var tex = L.crisp(sc, key, sh.c);
      sh.frames.forEach(function (fr) { if (!tex.has(fr.n)) tex.add(fr.n, 0, fr.x, 0, FW, FH); });
    }
    return key;
  }
  function hasFrame(sc, key, n) { var t = sc.textures.get(key); return !!(t && (!t.has || t.has(n))); }
  var ANIM = { idle: { seq: [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 1, 1], fps: 3 }, walk: { n: 6, fps: 10 }, sit: { seq: [0, 0, 0, 1, 1, 1], fps: 2 }, wave: { n: 4, fps: 7 } };
  function frameName(sc, a, time) {
    var anim = a.o.float && a.anim === 'walk' ? 'idle' : a.anim, an = ANIM[anim] || ANIM.idle, seq = an.seq, n = seq ? seq.length : an.n, k = Math.floor(time / (1000 / an.fps)) % n, f = seq ? seq[k] : k;
    var nm = (anim === 'idle' || anim === 'walk') ? anim + '-' + a.face + '-' + f : anim + '-' + f;
    if (hasFrame(sc, a.key, nm)) return nm;
    nm = 'idle-' + a.face + '-0'; return hasFrame(sc, a.key, nm) ? nm : 'idle-down-0';
  }
  function makeActor(sc, o) {
    var key = personKey(sc, o.id), s0 = o.stops[0], p = P(s0.x, s0.y, 0);
    var a = { o: o, id: o.id, key: key, x: s0.x, y: s0.y, i: 0, moving: false, dwell: 1200 + Math.random() * 2000, anim: s0.anim || 'idle', face: s0.face || 'down', act: s0.act || '', alpha: o.present ? (o.present(L.timeNow()) ? 1 : 0) : 1, chat: 9000 + Math.random() * 9000, talk: 0, ph: Math.random() * 900 };
    a.img = sc.A(sc.add.image(p[0], p[1] + 2, key, 'idle-down-0').setOrigin(0.5, 1).setDepth(150));
    return a;
  }
  function faceOf(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
  function depthAt(boxes, x, y) { var d = 100 + (x + y) * 10; (boxes || []).forEach(function (b) { if (x > b.x1 || y > b.y1) d = Math.max(d, b.d + 0.6); else d = Math.min(d, b.d - 0.6); }); return d; }
  // v21.1: walkers steer round the room's furniture, and come in / go out by a door instead of fading where they stand.
  //   o.door = { at: [x, y], from: anchorStopIndex, via: [[x, y], ...] }   the way from the anchor stop to the door
  function obIn(o, x, y, pad) { return o.kind === 'rect' ? (x > o.x0 - pad && x < o.x1 + pad && y > o.y0 - pad && y < o.y1 + pad) : Math.hypot(x - o.x, y - o.y) < o.r + pad; }
  function segHits(o, ax, ay, bx, by, pad) { var n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.08)); for (var i = 1; i < n; i++) { var u = i / n; if (obIn(o, ax + (bx - ax) * u, ay + (by - ay) * u, pad)) return true; } return false; }
  function steerPoint(sc, a, tx, ty) {
    var ob = OBST[sc.def && sc.def.key] || [], G = L.G();
    for (var i = 0; i < ob.length; i++) {
      var o = ob[i];
      if (obIn(o, tx, ty, 0.3) || obIn(o, a.x, a.y, 0.05) || !segHits(o, a.x, a.y, tx, ty, 0.18)) continue;
      // candidate corners round the obstacle (a circle gets eight), pushed out a little; take the shortest way round that is clear
      var cs = [], k;
      if (o.kind === 'rect') [[o.x0, o.y0, -1, -1], [o.x1, o.y0, 1, -1], [o.x1, o.y1, 1, 1], [o.x0, o.y1, -1, 1]].forEach(function (q) { cs.push({ x: q[0] + q[2] * 0.42, y: q[1] + q[3] * 0.42 }); });
      else for (k = 0; k < 8; k++) cs.push({ x: o.x + Math.cos(k * Math.PI / 4) * (o.r + 0.45), y: o.y + Math.sin(k * Math.PI / 4) * (o.r + 0.45) });
      var best = null, bd = 1e9;
      cs.forEach(function (c) {
        if (c.x < 0.25 || c.y < 0.25 || c.x > G.NX - 0.25 || c.y > G.NY - 0.25) return;
        if (Math.hypot(c.x - a.x, c.y - a.y) < 0.05) return;
        if (segHits(o, a.x, a.y, c.x, c.y, 0.12)) return;
        if (ob.some(function (o2) { return o2 !== o && obIn(o2, c.x, c.y, 0.15); })) return;
        var d = Math.hypot(c.x - a.x, c.y - a.y) + Math.hypot(tx - c.x, ty - c.y);
        if (d < bd) { bd = d; best = c; }
      });
      if (best) return best;
    }
    return null;
  }
  function faceTo(dx, dy) { var sx = dx - dy, sy = (dx + dy) / 2; return Math.abs(sx) > Math.abs(sy) * 1.6 ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up'); }
  // one step towards (tx, ty, tz), round any furniture in the way; true on arrival
  function stepTo(sc, a, tx, ty, tz, dt) {
    var dv = a.o.float ? null : steerPoint(sc, a, tx, ty), gx = dv ? dv.x : tx, gy = dv ? dv.y : ty;
    var dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy), step = (a.o.speed || 1) * dt / 1000;
    if (!dv && d <= step) { a.x = tx; a.y = ty; a.z = tz || 0; return true; }
    if (d > 1e-6) { var k = Math.min(1, step / d); a.x += dx * k; a.y += dy * k; a.z = (a.z || 0) + ((tz || 0) - (a.z || 0)) * k; a.face = faceTo(dx, dy); }
    a.anim = 'walk'; a.moving = true; return false;
  }
  function doorTick(sc, a, here, dt, stops, time) {      // true = the door walk handled this frame
    var D = a.o.door; if (!D) return false;
    var an = stops[D.from || 0], dk = D.at[0] + ',' + D.at[1];
    if (a.dw == null) { a.dw = here ? 'in' : 'gone'; a.alpha = here ? 1 : 0; }
    if (here && a.dw === 'gone') {                       // one at a time through a door (no two people stepping in stacked)
      sc.dwT = sc.dwT || {};
      if (sc.dwT[dk] != null && time - sc.dwT[dk] < 1300 && time >= sc.dwT[dk]) { a.alpha = 0; return true; }
      sc.dwT[dk] = time;
    }
    if (here && (a.dw === 'gone' || a.dw === 'out')) {
      if (a.dw === 'gone') { a.x = D.at[0]; a.y = D.at[1]; a.z = 0; a.alpha = 0; }
      a.dpath = D.via.slice().reverse().map(function (q) { return { x: q[0], y: q[1] }; }).concat([{ x: an.x, y: an.y, z: an.z || 0 }]); a.dw = 'enter';
    }
    if (!here && (a.dw === 'in' || a.dw === 'enter')) a.dw = 'anchor';
    if (here && a.dw === 'anchor') a.dw = 'in';
    if (a.dw === 'anchor') {
      if (stepTo(sc, a, an.x, an.y, an.z || 0, dt)) { a.dpath = D.via.map(function (q) { return { x: q[0], y: q[1] }; }).concat([{ x: D.at[0], y: D.at[1] }]); a.dw = 'out'; }
      return true;
    }
    if (a.dw === 'enter' || a.dw === 'out') {
      if (a.dw === 'enter') a.alpha = Math.min(1, a.alpha + dt / 500);
      if (a.dpath.length) { var n = a.dpath[0]; if (stepTo(sc, a, n.x, n.y, n.z || 0, dt)) a.dpath.shift(); return true; }
      if (a.dw === 'enter') { a.dw = 'in'; a.i = D.from || 0; a.dir = 1; a.moving = false; a.anim = an.anim || 'idle'; a.face = an.face || 'down'; a.dwell = an.dwell ? an.dwell[0] + Math.random() * (an.dwell[1] - an.dwell[0]) : 600; if (an.act) a.act = an.act; return true; }
      a.anim = 'idle'; a.moving = false; a.alpha = Math.max(0, a.alpha - dt / 450); if (a.alpha === 0) a.dw = 'gone'; return true;
    }
    if (a.dw === 'gone') { a.alpha = 0; return true; }
    return false;
  }
  function tickActor(sc, a, dt, t, time) {
    var o = a.o, here = o.present ? o.present(t) : true;
    var dw = doorTick(sc, a, here, dt, o.stops, time);
    if (dw) a.talk = Math.max(0, a.talk - dt);
    else {
    if (!here) { a.alpha = Math.max(0, a.alpha - dt / 600); if (a.alpha === 0) { a.x = o.stops[0].x; a.y = o.stops[0].y; a.i = 0; a.moving = false; a.anim = o.stops[0].anim || 'idle'; a.face = o.stops[0].face || 'down'; a.dwell = 1500; } }
    else a.alpha = Math.min(1, a.alpha + dt / 600);
    a.talk = Math.max(0, a.talk - dt);
    var hold = o.hold && o.hold(t);
    if (!hold) a.appr = false;
    if (hold) {
      var hs = o.stops[hold.i], dxh = hs.x - a.x, dyh = hs.y - a.y, dh = Math.hypot(dxh, dyh), sp0 = (o.speed || 1) * dt / 1000;
      if (a.alpha < 0.05) { a.x = hs.x; a.y = hs.y; dh = 0; }
      if (hs.approach && !a.appr && dh > sp0) { if (stepTo(sc, a, hs.approach[0], hs.approach[1], 0, dt)) a.appr = true; }   // v21.1: round the tea table and in from the front
      else if (dh > sp0) stepTo(sc, a, hs.x, hs.y, 0, dt);
      else { a.x = hs.x; a.y = hs.y; a.anim = hs.anim || 'idle'; a.face = hs.face || 'down'; a.act = hold.act || hs.act; a.moving = false; a.i = hold.i; a.dwell = 1500; }
    } else if (here && a.alpha > 0.3 && a.talk <= 0 && !a.faint) {
      var tg = o.stops[a.i];
      if (a.moving) {
        if (stepTo(sc, a, tg.x, tg.y, 0, dt)) { if (tg.dwell) { a.moving = false; a.anim = tg.anim || 'idle'; a.face = tg.face || 'down'; a.dwell = tg.dwell[0] + Math.random() * (tg.dwell[1] - tg.dwell[0]); if (tg.act) a.act = tg.act; } else a.i = (a.i + 1) % o.stops.length; }
      } else { a.dwell -= dt; if (a.dwell <= 0) { a.i = (a.i + 1) % o.stops.length; a.moving = true; } }
    } else if (a.talk > 0 && a.anim === 'walk') a.anim = 'idle';
    }
    var p = P(a.x, a.y, 0), bob = o.float ? Math.round(Math.sin(time * 0.0024 + a.ph) * 2.5) - 5 : 0, fk = a.faint ? Math.min(1, a.faint / 400) : 0;
    a.img.setPosition(Math.round(p[0]), Math.round(p[1] + 2 + bob + fk * 6)).setAlpha(a.alpha * (o.float ? 0.66 + 0.14 * Math.sin(time * 0.0017 + a.ph) : 1)).setDepth(depthAt(sc.cayBoxes, a.x, a.y));
    if (a.img.setRotation) a.img.setRotation(fk * Math.PI / 2 * 0.9);
    a.img.setFrame(frameName(sc, a, time + a.ph));
    if (here && a.alpha > 0.9 && o.chatter && !a.faint) { a.chat -= dt; if (a.chat <= 0) { a.chat = 15000 + Math.random() * 15000; if (Math.random() < 0.6) sc.say(pick(o.chatter), p[0], p[1] - 38, 'velda'); } }
  }
  function actorHit(sc, actors) {
    sc.dyn.push(function (ax, ay) {
      for (var i = actors.length - 1; i >= 0; i--) {
        var a = actors[i]; if (a.alpha < 0.6) continue;
        var im = a.img; if (Math.abs(ax - im.x) < 9 && ay > im.y - 34 && ay < im.y + 1) {
          return { kind: 'static', s: { x: im.x - 9, y: im.y - 34, w: 18, h: 34, kind: 'velda', texts: a.o.lines, info: function () { return { name: a.o.name, role: a.o.role, activity: a.act }; }, fn: function () { a.talk = 2600; } } };
        }
      }
      return null;
    });
  }

  // ------------------------------------------------------------------ obstacle bookkeeping (for the headless lane checks)
  var OBST = {}, DOORS = {};

  // =================================================================== THE HOLLOW HULK
  var GEOM = { nx: 9, ny: 7, wh: 136 };
  var PORTS = [{ wall: 'R', u0: 60, w: 18, v0: 64, h: 18 }, { wall: 'R', u0: 124, w: 16, v0: 64, h: 16 }];
  var EXIT = { u0: 80, w: 26 }, MIRROR = { u0: 90, w: 26, v0: 18, h: 84 }, ORGAN = { x0: 0.35, y0: 0.05, x1: 3.3, y1: 0.95 }, PIPES = { u0: 6, u1: 52 };
  var CHAIR = { x0: 6.0, y0: 3.15, x1: 6.95, y1: 4.05 }, TABLE = { x0: 5.15, y0: 3.3, x1: 5.75, y1: 3.9 }, CHEST = { x0: 6.8, y0: 5.55, x1: 8.1, y1: 6.4 };
  var CHAND = { x: 3.6, y: 3.1, z: 112 }, PORTRAITS = [{ u: 14 }, { u: 36 }, { u: 58 }];
  OBST['cay-hulk'] = [{ kind: 'rect', x0: ORGAN.x0, y0: ORGAN.y0, x1: ORGAN.x1, y1: ORGAN.y1 }, { kind: 'rect', x0: CHAIR.x0, y0: CHAIR.y0, x1: CHAIR.x1, y1: CHAIR.y1 },
    { kind: 'rect', x0: TABLE.x0, y0: TABLE.y0, x1: TABLE.x1, y1: TABLE.y1 }, { kind: 'rect', x0: CHEST.x0, y0: CHEST.y0, x1: CHEST.x1, y1: CHEST.y1 }];
  DOORS['cay-hulk'] = [[0.1, (EXIT.u0 + EXIT.w / 2) / 16], [3.3, 5.9]];
  var TRAP = { x0: 2.75, y0: 5.35, x1: 3.85, y1: 6.45 };            // v22: the cellar trapdoor (flat in the floor)
  function hasRoom(k) { try { return !GW.Interior.rooms || GW.Interior.rooms().indexOf(k) >= 0; } catch (e) { return true; } }
  function paintTrapdoor(g, gg, T) {
    // a square of warm heavy planks with a dark outline and a lip, two iron straps, a big iron ring, light leaking round the edge,
    // and a little "CELLAR" sign on a stick at the back corner
    var i, n = 5;
    poly(g, [P(T.x0 - 0.07, T.y0 - 0.07, 0), P(T.x1 + 0.07, T.y0 - 0.07, 0), P(T.x1 + 0.07, T.y1 + 0.07, 0), P(T.x0 - 0.07, T.y1 + 0.07, 0)], OUT);
    poly(g, [P(T.x0 - 0.03, T.y0 - 0.03, 0), P(T.x1 + 0.03, T.y0 - 0.03, 0), P(T.x1 + 0.03, T.y1 + 0.03, 0), P(T.x0 - 0.03, T.y1 + 0.03, 0)], '#3a2c20');
    for (i = 0; i < n; i++) {
      var a0 = T.x0 + (T.x1 - T.x0) * i / n + 0.02, a1 = T.x0 + (T.x1 - T.x0) * (i + 1) / n - 0.02;
      poly(g, [P(a0, T.y0, 2), P(a1, T.y0, 2), P(a1, T.y1, 2), P(a0, T.y1, 2)], ['#9a7650', '#8a6844', '#a47e56', '#86643e', '#96724c'][i]);
      var hl0 = P(a0 + 0.01, T.y0 + 0.03, 2), hl1 = P(a0 + 0.01, T.y1 - 0.03, 2); line(g, hl0[0], hl0[1], hl1[0], hl1[1], '#c09a6a');
    }
    // the lip (the front faces of the raised door)
    poly(g, [P(T.x0, T.y1, 0), P(T.x1, T.y1, 0), P(T.x1, T.y1, 2), P(T.x0, T.y1, 2)], '#5a4028'); poly(g, [P(T.x1, T.y1, 0), P(T.x1, T.y0, 0), P(T.x1, T.y0, 2), P(T.x1, T.y1, 2)], '#4a3020');
    [0.2, 0.8].forEach(function (k) { var y = T.y0 + (T.y1 - T.y0) * k, b0 = P(T.x0 + 0.03, y, 2), b1 = P(T.x1 - 0.03, y, 2); line(g, b0[0], b0[1], b1[0], b1[1], IRON[2]); line(g, b0[0], b0[1] + 1, b1[0], b1[1] + 1, IRON[0]); });
    var rc = P(T.x0 + 0.6 * (T.x1 - T.x0), T.y0 + 0.5 * (T.y1 - T.y0), 2);
    ell(g, rc[0], rc[1], 5, 3, OUT); ell(g, rc[0], rc[1], 4, 2, IRON[2]); ell(g, rc[0], rc[1], 3, 1, '#8a6844'); R(g, rc[0] - 4, rc[1] - 1, 1, 1, IRON[3]); R(g, rc[0] - 1, rc[1] - 3, 2, 1, IRON[1]);
    // warm light leaking round the front edges (lanterns below)
    var lt = [P(T.x0 - 0.06, T.y1 + 0.07, 0), P(T.x1 + 0.07, T.y1 + 0.07, 0), P(T.x1 + 0.07, T.y0 - 0.06, 0)];
    line(g, lt[0][0], lt[0][1] + 1, lt[1][0], lt[1][1] + 1, '#ffd070'); line(g, lt[1][0] + 1, lt[1][1], lt[2][0] + 1, lt[2][1], '#e8b050');
    halo(gg, lt[1][0], lt[1][1], 20, '#ffc870', 0.45);
    // the sign on a stick at the back corner
    var sp = P(T.x0 + 0.05, T.y0 + 0.05, 0);
    R(g, sp[0], sp[1] - 16, 1, 16, '#5a4028');
    R(g, sp[0] - 12, sp[1] - 23, 25, 9, OUT); R(g, sp[0] - 11, sp[1] - 22, 23, 7, '#e8d8b0'); R(g, sp[0] - 11, sp[1] - 16, 23, 1, '#c8b890');
    var CL = ['.##.#..#..#...#...##.', '#...#..#..#..#.#.#.#', '#...##.#..#..###.##.', '#...#..#..#..#.#.#.#', '.##.##.##.##.#.#.#.#'];   // "CELLAR", 1-px letters
    CL.forEach(function (row, r) { for (var c = 0; c < row.length; c++) if (row[c] === '#') R(g, sp[0] - 10 + c, sp[1] - 21 + r, 1, 1, '#6a2a2a'); });
  }

  var HDOOR_AT = [0.45, (EXIT.u0 + EXIT.w / 2) / 16];        // v21.1: in and out by the door (they used to fade where they stood)
  var HULK = null;
  function hulkFloor(ix, iy, x, y) {
    // old deck planks laid on the diagonal (the whole ship lists to starboard), with green damp in the seams
    var dgl = (ix * 0.8 + iy * 0.35), row = Math.floor(dgl / 0.32), fv = dgl / 0.32 - row, seg = Math.floor((iy * 0.9 - ix * 0.4 + row * 1.3) / 2.1), c = ['#5e5244', '#544a3e', '#685a4a', '#4e4438'][(row * 3 + seg * 5) & 3];
    if (fv < 0.14) c = '#2a2620'; else if (fv < 0.24) c = mix(c, '#7a6c58', 0.3);
    if (fv < 0.18 && ((x * 3 + y) % 7 === 0)) c = '#2e4a3a';
    if (((x * 7 + y * 13) % 17) === 0) c = mix(c, '#2a2a24', 0.4);
    var rx = (ix - 4.2) / 2.3, ry = (iy - 3.6) / 1.7, rr = Math.sqrt(rx * rx + ry * ry);                 // a faded old rug
    if (rr < 1) { c = rr > 0.86 ? '#3a5a4a' : (rr > 0.8 ? '#9a8a5a' : mix('#4a3a4a', '#5a4a5a', ((Math.floor(ix * 3) + Math.floor(iy * 3)) & 1) * 0.6)); if (rr < 0.3 && rr > 0.22) c = '#8a7a5a'; if (((x + y) & 3) === 0) c = mix(c, '#2a2028', 0.2); }
    return c;
  }
  function paintHulk() {
    L.setGeom(GEOM);
    if (HULK && !HULK._freed) return HULK;
    var G = L.G(), WH = G.WH, i;
    function wallPaint(F, D, len, lit, r2) {
      // the inside of the hull: dark curved planks, heavy ribs, green damp, cobwebs
      for (var v = 0; v < WH; v += 4) { var tone = (Math.floor(v / 4) % 3); F(0, v, len, 4, D(['#4a4036', '#433a32', '#52463a'][tone])); F(0, v, len, 1, D('#2a241e')); }
      for (i = 0; i < len * WH / 60; i++) F(r2() * len | 0, r2() * WH | 0, 2 + (r2() * 5 | 0), 1, D(r2() < 0.5 ? '#3a3228' : '#5e5244'));
      for (var u = 10; u < len; u += 30) { F(u, 0, 5, WH, D('#3a3028')); F(u, 0, 1, WH, D('#5a4c3e')); F(u + 4, 0, 1, WH, D('#221c18')); for (var k = 8; k < WH; k += 22) F(u + 2, k, 1, 1, D('#8a7a5a')); }   // ribs and their pegs
      for (i = 0; i < len / 9; i++) { var du = r2() * len | 0, dl = 6 + (r2() * 30 | 0); F(du, WH - 8 - dl, 1, dl, D('#2e4a3a')); if (r2() < 0.5) F(du + 1, WH - 8 - dl * 0.6, 1, dl * 0.6 | 0, D('#3a5a46')); }   // damp streaks
      F(0, WH - 8, len, 8, D('#2a241e')); F(0, WH - 8, len, 1, D('#5a4c3e'));     // the deck beam overhead
      F(0, 0, len, 6, D('#2a3a30')); F(0, 5, len, 1, D('#3a5a46'));               // a green tide-line at the floor
      if (lit) {
        // organ pipes up the wall behind the organ
        for (u = PIPES.u0; u < PIPES.u1; u += 5) { var ph = 52 + Math.round(26 * Math.sin((u - PIPES.u0) / (PIPES.u1 - PIPES.u0) * Math.PI)) + ((u / 5) % 2) * 6; F(u, 28, 4, ph, D('#6a5a3a')); F(u, 28, 1, ph, D('#a8925a')); F(u + 3, 28, 1, ph, D('#3a3020')); F(u, 28 + ph, 4, 2, D('#2a2418')); F(u + 1, 30 + ph - 8, 2, 2, D('#1a1410')); }
        // portholes: brass rims (the glass is the overlay)
        PORTS.forEach(function (p) { var rd = p.w / 2 + 2, cu = p.u0 + p.w / 2, cv = p.v0 + p.h / 2; for (var a = 0; a < 64; a++) { var an = a / 64 * Math.PI * 2; F(Math.round(cu + Math.cos(an) * rd) - 1, Math.round(cv + Math.sin(an) * rd) - 1, 2, 2, D('#8a7034')); } for (var a2 = 0; a2 < 8; a2++) { var an2 = a2 / 8 * Math.PI * 2; F(Math.round(cu + Math.cos(an2) * (rd + 1)), Math.round(cv + Math.sin(an2) * (rd + 1)), 1, 1, D('#e8c860')); } });
        // Ninefog's mirror: a tall gilt oval with a silvery-green glass
        var m = MIRROR, mcx = m.u0 + m.w / 2, mcy = m.v0 + m.h / 2;
        for (var my = 0; my < m.h + 8; my++) for (var mx = 0; mx < m.w + 8; mx++) {
          var nx2 = (mx - (m.w + 8) / 2) / ((m.w + 8) / 2), ny2 = (my - (m.h + 8) / 2) / ((m.h + 8) / 2), dd = nx2 * nx2 + ny2 * ny2;
          if (dd > 1) continue;
          var inner = (mx - (m.w + 8) / 2) * (mx - (m.w + 8) / 2) / ((m.w / 2) * (m.w / 2)) + (my - (m.h + 8) / 2) * (my - (m.h + 8) / 2) / ((m.h / 2) * (m.h / 2));
          var col = inner < 1 ? mix('#8aa89a', '#c8e0d4', Math.max(0, 1 - (mx / (m.w + 8)) - (my / (m.h + 8)) * 0.3)) : (((mx + my) % 4 === 0) ? '#f0d070' : '#b8902e');
          if (inner < 1 && ((mx * 7 + my * 3) % 23 === 0)) col = '#6a8a7c';
          F(m.u0 - 4 + mx, m.v0 - 4 + my, 1, 1, D(col));
        }
        F(mcx - 3, m.v0 + m.h + 2, 6, 4, D('#e8c860')); F(mcx - 1, m.v0 + m.h + 5, 2, 3, D('#b8902e'));       // a little crest
        void mcy;
      } else {
        // the hole in the hull (the way out): splintered planks round a dark opening with green fog beyond
        var e = EXIT;
        for (var hy = 0; hy < 64; hy++) for (var hx = 0; hx < e.w + 10; hx++) {
          var cxh = (hx - (e.w + 10) / 2) / ((e.w + 10) / 2), cyh = hy / 64, jag = 0.86 + 0.14 * Math.sin(hx * 1.7 + hy * 0.9) * Math.cos(hy * 1.3);
          var inside = Math.abs(cxh) < jag * Math.sqrt(Math.max(0, 1 - Math.pow(cyh, 3)));
          if (!inside) continue;
          var edge = Math.abs(cxh) > jag * 0.82 || cyh > 0.88;
          F(e.u0 - 5 + hx, hy, 1, 1, edge ? D('#8a7a5a') : mix('#1e3a2e', '#4a8a6a', Math.max(0, 1 - cyh) * 0.6 * (1 - Math.abs(cxh))));
        }
        // three portraits (frames; the faces are drawn on top of the wall, the eyes are sprites)
        PORTRAITS.forEach(function (p, k) {
          F(p.u - 2, 56, 20, 26, D('#2a1e14')); F(p.u - 1, 57, 18, 24, D(k === 1 ? '#c8a040' : '#a8823a')); F(p.u + 1, 59, 14, 20, D(['#3a4a5a', '#4a3a4a', '#3a4a3a'][k]));
          F(p.u + 4, 63, 8, 10, D('#d8c0a0')); F(p.u + 3, 61 + 10, 10, 4, D(['#2a2a4a', '#5a2a3a', '#3a5a3a'][k]));         // face, collar
          F(p.u + 3, 72, 10, 1, D('#e8e0d0'));
          if (k === 0) { F(p.u + 3, 73, 10, 2, D('#2a2a2a')); F(p.u + 4, 70, 8, 2, D('#c8c0b0')); }                          // a captain with a beard
          if (k === 1) { F(p.u + 3, 70, 10, 2, D('#d8d0c0')); F(p.u + 2, 62, 2, 10, D('#3a2a2a')); F(p.u + 12, 62, 2, 10, D('#3a2a2a')); }   // a lady with ringlets
          if (k === 2) { F(p.u + 4, 72, 8, 1, D('#5a3a2a')); F(p.u + 3, 74, 10, 4, D('#3a5a3a')); }                         // a very small admiral
          F(p.u + 2, 79, 14, 1, D('#8a6a2a'));
          F(p.u + 4, 60, 8, 3, D(['#1a1a2a', '#6a4a2a', '#2a2a1a'][k]));           // hair or hat
          F(p.u + 5, 66, 1, 2, D('#f8f4ea')); F(p.u + 10, 66, 1, 2, D('#f8f4ea'));   // whites of the eyes (pupils are sprites)
          F(p.u + 7, 69, 2, 1, D('#8a5a4a'));
        });
      }
      return null;
    }
    var K = L.roomKit({ seed: 2121, noWindow: true, door: { none: true, u0: 400 }, floorFn: hulkFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art;
    // ---- the organ (console on the floor against the right wall), with keys that bob as it plays itself
    shadowOn(g, 1.85, 0.7, 40, 9);
    isoBoxOn(g, ORGAN.x0, ORGAN.y0, ORGAN.x1, ORGAN.y1, 0, 22, '#4a3a2a', '#3a2c20', '#2a2018');
    isoBoxOn(g, ORGAN.x0 + 0.1, ORGAN.y0, ORGAN.x1 - 0.1, ORGAN.y0 + 0.35, 22, 34, '#3a2c20', '#4a3a2a', '#2a2018');
    var kb0 = P(ORGAN.x0 + 0.25, ORGAN.y0 + 0.62, 22), kb1 = P(ORGAN.x1 - 0.25, ORGAN.y0 + 0.62, 22);
    for (i = 0; i <= 36; i++) { var kx = Math.round(kb0[0] + (kb1[0] - kb0[0]) * i / 36), ky = Math.round(kb0[1] + (kb1[1] - kb0[1]) * i / 36); R(g, kx, ky - 1, 1, 3, i % 3 === 2 ? '#1a1414' : '#e8e0c8'); }
    art.organKeys = [kb0, kb1];
    var oz = boxRect(ORGAN.x0, ORGAN.y0, ORGAN.x1, ORGAN.y1, 0, 34, 2);
    art.statics.push({ id: 'organ', x: oz.x, y: oz.y, w: oz.w, h: oz.h, fn: function (sc) { if (sc.hulk) sc.hulk.organ = 3000; L.sfx('click'); },
      texts: ['The organ plays itself. Badly. It is attempting a sea shanty, a funeral march and a waltz at the same time, and losing all three.', 'You press a key. The organ plays a different, much worse note, as if to say: "no, like this."', 'Carved on the organ: "PROPERTY OF THE EVERLASTING. DO NOT ENCOURAGE IT."'] });
    var pz = wallRect('R', PIPES.u0, PIPES.u1, 28, 90);
    art.statics.push({ id: 'pipes', x: pz.x, y: pz.y, w: pz.w, h: pz.h, texts: ['Organ pipes, salvaged from three different churches and one very surprised steam engine.'] });
    // ---- the chandelier: a ring of green candles hanging from the deck beam
    var ch = P(CHAND.x, CHAND.y, CHAND.z);
    line(g, ch[0], ch[1] - 24, ch[0], ch[1], IRON[2]);
    ell(g, ch[0], ch[1] + 2, 15, 4, OUT); ell(g, ch[0], ch[1] + 2, 14, 3, '#4a4038'); ell(g, ch[0], ch[1] + 1, 12, 2, '#2a241e');
    for (i = 0; i < 7; i++) { var an = i / 7 * Math.PI * 2, cxx = Math.round(ch[0] + Math.cos(an) * 13), cyy = Math.round(ch[1] + 1 + Math.sin(an) * 3); R(g, cxx - 1, cyy - 5, 2, 5, '#2a3a30'); R(g, cxx - 1, cyy - 6, 2, 1, '#8affb8'); halo(gg, cxx, cyy - 7, 16, '#6aff9a', 0.35); halo(mg, cxx, cyy - 7, 6, '#c8ffd8', 0.6); }
    for (i = 0; i < 5; i++) { var cw = ch[0] - 12 + i * 6; line(g, cw, ch[1] + 3, cw + (i % 2 ? 1 : -1), ch[1] + 8 + (i % 3) * 2, 'rgba(220,230,220,0.35)'); }   // cobwebs trailing
    var cz = { x: ch[0] - 16, y: ch[1] - 24, w: 32, h: 34 };
    art.statics.push({ id: 'chandelier', x: cz.x, y: cz.y, w: cz.w, h: cz.h, texts: ['A chandelier of green candles. They never burn down. Grizelda says it is the damp. Wispwell says it is the haunting. The candles say nothing. They are candles.'] });
    // ---- the wingback chair and a little tea table
    shadowOn(g, 6.5, 3.6, 18, 7);
    isoBoxOn(g, CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y1, 0, 12, '#5a2a44', '#4a2238', '#3a1a2c');
    isoBoxOn(g, CHAIR.x0 + 0.6, CHAIR.y0, CHAIR.x1, CHAIR.y1, 12, 34, '#6a3450', '#5a2a44', '#4a2238');      // the tall back
    isoBoxOn(g, CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y0 + 0.2, 12, 22, '#6a3450', '#5a2a44', '#4a2238');      // wings
    isoBoxOn(g, CHAIR.x0, CHAIR.y1 - 0.2, CHAIR.x1, CHAIR.y1, 12, 22, '#6a3450', '#5a2a44', '#4a2238');
    var bp = P(CHAIR.x1, (CHAIR.y0 + CHAIR.y1) / 2, 28); for (i = 0; i < 3; i++) R(g, bp[0] - 2 + i * 2, bp[1] - 6, 1, 6, '#8a4a6a');
    shadowOn(g, 5.45, 3.6, 8, 4);
    var tl = P(5.45, 3.6, 0); R(g, tl[0] - 1, tl[1] - 16, 2, 16, '#2a2018'); ell(g, tl[0], tl[1] - 17, 9, 4, OUT); ell(g, tl[0], tl[1] - 17, 8, 3, '#4a3a2a');
    R(g, tl[0] - 4, tl[1] - 23, 6, 5, '#d8d4c4'); R(g, tl[0] - 4, tl[1] - 23, 6, 1, '#f0ece0'); R(g, tl[0] + 2, tl[1] - 22, 2, 2, '#d8d4c4'); R(g, tl[0] - 2, tl[1] - 21, 1, 1, '#2a2224');   // a skull teacup
    K.candle(tl[0] + 5, tl[1] - 18, 6, false);
    var chz = boxRect(CHAIR.x0, CHAIR.y0, CHAIR.x1, CHAIR.y1, 0, 34, 1);
    art.statics.push({ id: 'chair', x: chz.x, y: chz.y, w: chz.w, h: chz.h, texts: ['Grizelda\'s wingback chair. A little cushion embroidered "HOME SWEET HULK". There is a dent in it the exact shape of a pelvis.'] });
    // ---- the snoring sea chest (an egg)
    shadowOn(g, 7.45, 6.0, 22, 7);
    isoBoxOn(g, CHEST.x0, CHEST.y0, CHEST.x1, CHEST.y1, 0, 13, '#6a4a30', '#5a3a24', '#4a2e1c');
    isoBoxOn(g, CHEST.x0 - 0.02, CHEST.y0 - 0.02, CHEST.x1 + 0.02, CHEST.y1 + 0.02, 13, 18, '#7a5838', '#6a4a30', '#5a3a24');
    [CHEST.x0 + 0.25, CHEST.x1 - 0.25].forEach(function (bx) { var b0 = P(bx, CHEST.y1, 0), b1 = P(bx, CHEST.y1, 18); line(g, b0[0], b0[1], b1[0], b1[1], IRON[1]); });
    var lk = P((CHEST.x0 + CHEST.x1) / 2, CHEST.y1, 12); R(g, lk[0] - 1, lk[1] - 1, 3, 4, GOLD); R(g, lk[0], lk[1], 1, 2, OUT);
    art.chestTop = P((CHEST.x0 + CHEST.x1) / 2, (CHEST.y0 + CHEST.y1) / 2, 20);
    var crz = boxRect(CHEST.x0, CHEST.y0, CHEST.x1, CHEST.y1, 0, 20, 2);
    art.eggs['hulk-snoring-chest'] = { sx: crz.x + crz.w / 2, sy: crz.y - 4 };
    art.statics.push({ id: 'snoring-chest', egg: 'hulk-snoring-chest', x: crz.x, y: crz.y, w: crz.w, h: crz.h,
      texts: ['A sea chest that snores. Deep, contented, rattling snores. Grizelda says not to open it: "He has had a very long century."'] });
    // ---- the mirror (an egg) and the portraits
    var mz = wallRect('R', MIRROR.u0 - 4, MIRROR.u0 + MIRROR.w + 4, MIRROR.v0 - 4, MIRROR.v0 + MIRROR.h + 6);
    art.eggs['hulk-boo-mirror'] = { sx: mz.x + mz.w / 2, sy: mz.y + 8 };
    art.statics.push({ id: 'boo-mirror', egg: 'hulk-boo-mirror', x: mz.x, y: mz.y, w: mz.w, h: mz.h, fn: function (sc) { if (sc.hulk) sc.hulk.mirror = 1; },
      texts: ['Ninefog\'s practice mirror. He floats up to it, takes a deep breath he does not need, and goes "BOO!" The mirror says "BOO!" back. He faints. Every time.'] });
    art.portraits = PORTRAITS.map(function (p) { return { eye: [wpf('L', p.u + 5, 67), wpf('L', p.u + 10, 67)], rect: wallRect('L', p.u - 2, p.u + 18, 56, 82) }; });
    var PT = ['Captain Fibb, the Everlasting\'s first captain. His eyes follow you round the room. You look back. He looks away, embarrassed.', 'Lady Marrowby, who once crossed the bay in a teacup. Her eyes follow you, then flick to the floor, shy.', 'Admiral Teeny, the smallest admiral in the fleet. His eyes follow you. Then he blushes. Then he pretends to be a painting.'];
    art.portraits.forEach(function (p, k) { art.statics.push({ id: 'portrait-' + k, x: p.rect.x, y: p.rect.y, w: p.rect.w, h: p.rect.h, fn: function (sc) { if (sc.hulk) sc.hulk.blush[k] = 2400; }, texts: [PT[k]] }); });
    // ---- v22: the trapdoor down to the Sunken Cellar (flat in the floor, front left of the rug; nobody stops on it)
    paintTrapdoor(g, gg, TRAP);
    var tdz = boxRect(TRAP.x0, TRAP.y0, TRAP.x1, TRAP.y1, 0, 10, 3);
    art.statics.unshift({ id: 'cellar-trapdoor', x: tdz.x, y: tdz.y, w: tdz.w, h: tdz.h, stop: true, fn: function (sc) {
      var c = P((TRAP.x0 + TRAP.x1) / 2, (TRAP.y0 + TRAP.y1) / 2, 6);
      if (!GW.Interior.go || !hasRoom('hulk-cellar')) { sc.say('A trapdoor marked "CELLAR (MIND THE DAMP)". It is stuck. Something below is humming a counting song.', c[0], c[1] - 8, 'parch'); return; }
      sc.say(pick(['Down the trapdoor. It smells of salt, old wood and, faintly, chocolate.', 'You lift the trapdoor. A voice from the chair: "Mind the damp, dearie. And do NOT count my savings."']), c[0], c[1] - 8, 'parch');
      L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'cay-hulk') GW.Interior.go('hulk-cellar'); } catch (e) { /* stays */ } }, 650);
    } });
    // ---- the way out, the portholes, the ceiling beam with the boo-bat
    var dz = wallRect('L', EXIT.u0 - 4, EXIT.u0 + EXIT.w + 4, 0, 62);
    art.statics.unshift({ id: 'hulk-exit', x: dz.x, y: dz.y, w: dz.w, h: dz.h, stop: true, fn: leaveTo('cay-hulk', 'Out through the hole into the fog. Behind you, the organ tries a farewell and gets it wrong.', 'L', EXIT.u0 + 13, 66) });
    halo(gg, dz.x + dz.w / 2, dz.y + dz.h * 0.6, 22, '#6affa8', 0.25);
    PORTS.forEach(function (p, k) { var pz2 = wallRect('R', p.u0 - 2, p.u0 + p.w + 2, p.v0 - 2, p.v0 + p.h + 2); art.statics.push({ id: 'porthole-' + k, x: pz2.x, y: pz2.y, w: pz2.w, h: pz2.h, texts: ['Through the porthole: grey sea, grey fog, and a green light that blinks when you blink.', 'A porthole, half full of sand. A crab looks in at you, holding up its little lantern.'] }); });
    art.batAt = [ch[0] + 9, ch[1] + 4];                // the boo-bat hangs from the chandelier ring
    // little cobwebs in the back corner
    var cw0 = P(0, 0, WH - 8); for (i = 0; i < 6; i++) { line(g, cw0[0], cw0[1] + 2, cw0[0] - 14 + i * 5, cw0[1] + 12 + (i % 2) * 2, 'rgba(220,230,220,0.4)'); }
    for (i = 1; i < 4; i++) { line(g, cw0[0] - i * 4, cw0[1] + 3 + i * 3, cw0[0] + i * 4, cw0[1] + 3 + i * 3, 'rgba(220,230,220,0.3)'); }
    L.finishKit(K);
    // green-tint the glow canvas a little more (ghost light) and add a faint green mist at the floor
    halo(mg, P(4.5, 3.5, 0)[0], P(4.5, 3.5, 0)[1], 70, '#2a6a4a', 0.18);
    HULK = art; return art;
  }

  // the boo-bat sheet: 0-1 hanging (sway), 2-4 flapping, 5 "boo" (mouth open)
  function batSheet() {
    var W = 16, H = 14, o = mk(W * 6, H), q = o.g;
    for (var f = 0; f < 6; f++) {
      var ox = f * W, hang = f < 2 || f === 5;
      if (hang) {
        R(q, ox + 7, 0, 2, 2, '#1a1418');
        R(q, ox + 5, 2, 6, 8, '#2a2030'); R(q, ox + 4, 3, 1, 6, '#3a2a40'); R(q, ox + 11, 3, 1, 6, '#3a2a40');
        R(q, ox + 6, 9, 4, 3, '#3a2a40'); R(q, ox + 6, 12, 1, 1, '#3a2a40'); R(q, ox + 9, 12, 1, 1, '#3a2a40');      // upside down: head at the bottom, ears down
        R(q, ox + 6, 10, 1, 1, '#9cffc0'); R(q, ox + 9, 10, 1, 1, '#9cffc0');
        if (f === 5) R(q, ox + 7, 8, 2, 1, '#e86a8a');
        if (f === 1) R(q, ox + 5, 2, 1, 1, '#1a1418');
      } else {
        var up = f === 2 ? -2 : f === 3 ? 0 : 2;
        R(q, ox + 6, 6, 4, 4, '#2a2030'); R(q, ox + 6, 5, 1, 1, '#2a2030'); R(q, ox + 9, 5, 1, 1, '#2a2030');
        for (var k = 0; k < 5; k++) { R(q, ox + 5 - k, 7 + Math.round(up * k / 5), 1, 2, '#3a2a40'); R(q, ox + 10 + k, 7 + Math.round(up * k / 5), 1, 2, '#3a2a40'); }
        R(q, ox + 7, 7, 1, 1, '#9cffc0'); R(q, ox + 8, 7, 1, 1, '#9cffc0');
      }
    }
    return o.c;
  }
  function eyeSheet() {         // pupils for the portraits: f0 look left, f1 middle, f2 look right, f3 closed and blushing
    var W = 8, H = 4, o = mk(W * 4, H), q = o.g;
    for (var f = 0; f < 3; f++) { R(q, f * W + f, 1, 1, 2, '#1a1418'); R(q, f * W + 5 + f, 1, 1, 2, '#1a1418'); }
    R(q, 3 * W, 1, 2, 1, '#3a2a2a'); R(q, 3 * W + 5, 1, 2, 1, '#3a2a2a'); R(q, 3 * W, 3, 2, 1, '#e8708a'); R(q, 3 * W + 5, 3, 2, 1, '#e8708a');
    return o.c;
  }
  function bottleSheet() {      // a bottle rolling across the listing floor (4 frames)
    var o = mk(10 * 4, 6), q = o.g;
    for (var f = 0; f < 4; f++) { var x = f * 10; R(q, x + 1, 2, 7, 3, '#2a5a3a'); R(q, x + 8, 3, 2, 1, '#2a5a3a'); R(q, x + 2 + (f % 2), 2, 2, 1, '#8affb8'); R(q, x + 1 + f, 4, 1, 1, '#1a3a24'); }
    return o.c;
  }

  var NF = { id: 'ninefog', name: 'Captain Wispwell Ninefog', role: 'Ghost captain of the Everlasting (very bad at haunting)' };
  var GZ = { id: 'grizelda', name: 'Grizelda Gloam', role: 'Landlady of Mournwhistle Cay (a cheerful skeleton)' };
  var NF_LINES = ['"Welcome to my humble hulk! Mind the floor, it leans. So do I, if I am honest."', '"I practise my boo every day. Grizelda says it is coming along. The mirror disagrees."', '"Please do not open the chest. He is sleeping. He has been sleeping since 1702. Lovely chap."', '"Do you think the organ is any good? Do not answer. It can hear you."'];
  var GZ_LINES = ['"Make yourself at home, dearie. Shoes off, bones on."', '"I dust the portraits every evening. They blush. It is very sweet."', '"That bat? Oh, that is Pippet. He says boo. Very small boos. We are proud of him."', '"Mind my jaw if you see it. It goes walkabout."'];
  GW.Interior.addRoom(roomDef({
    key: 'cay-hulk', geom: GEOM, title: 'The Hollow Hulk', sub: 'A ghostly parlour · mind the list', subClosed: 'Lights low · something is snoring',
    paint: paintHulk, overlays: portOverlays(GEOM, PORTS, 211),
    closed: function (sc, t) { return nightish(t); },
    windowLine: function () { return 'Grey sea, grey fog, and a green light that blinks when you blink.'; },
    extraPeople: function (t, sc) {
      var acts = sc && sc.hulk && sc.hulk.actors;
      if (acts) return acts.map(function (a) { return { id: a.id, name: a.o.name, role: a.o.role, here: a.o.present(t), activity: a.act }; });
      return [{ id: NF.id, name: NF.name, role: NF.role, here: ninefogIn(t), activity: 'Practising "boo" at his mirror' }, { id: GZ.id, name: GZ.name, role: GZ.role, here: grizIn(t), activity: grizAsleep(t) ? 'Asleep in her chair, jaw in her lap' : 'Dusting the portraits' }];
    },
    build: function (sc, art) {
      ambience(sc, 'cay-hulk');
      var A = sc.A, T0 = 'gwi-cay-', cr = L.crisp, st = sc.hulk = { t: 0, actors: [], organ: 0, mirror: 0, blush: [0, 0, 0], zzz: 0, bat: 0, roll: Math.random() };
      sc.cayBoxes = null;
      // the boo-bat
      sc.frames(cr(sc, T0 + 'bat', batSheet()), 6, 16, 14);
      st.batImg = A(sc.add.image(art.batAt[0], art.batAt[1], T0 + 'bat', 'f0').setOrigin(0.5, 0).setDepth(5250));
      // portrait eyes
      sc.frames(cr(sc, T0 + 'eyes', eyeSheet()), 4, 8, 4);
      st.eyes = art.portraits.map(function (p) { var c = [(p.eye[0][0] + p.eye[1][0]) / 2, (p.eye[0][1] + p.eye[1][1]) / 2]; return A(sc.add.image(Math.round(c[0]), Math.round(c[1]), T0 + 'eyes', 'f1').setOrigin(0.5, 0.5).setDepth(3)); });
      // the rolling bottle
      sc.frames(cr(sc, T0 + 'bottle', bottleSheet()), 4, 10, 6);
      st.bottle = A(sc.add.image(0, 0, T0 + 'bottle', 'f0').setOrigin(0.5, 1).setDepth(140));
      // people
      var nfStops = [{ x: 6.55, y: 1.35, face: 'up', dwell: [8000, 12000], act: 'Practising "boo" at his mirror' }, { x: 4.6, y: 1.6 },
        { x: 2.0, y: 1.6, face: 'up', dwell: [5000, 8000], act: 'Conducting the organ (it is not listening)' }, { x: 2.6, y: 3.2 },
        { x: 4.2, y: 3.0, face: 'down', dwell: [4000, 7000], act: 'Floating in thoughtful circles' }, { x: 5.4, y: 2.2 }];
      st.ninefog = makeActor(sc, { id: 'ninefog', name: NF.name, role: NF.role, lines: NF_LINES, stops: nfStops, speed: 0.7, float: true, present: ninefogIn, door: { at: HDOOR_AT, from: 3, via: [[1.4, 4.7]] }, chatter: ['"Boo!" ...', '"...sorry."', '"Booooo. Hm. Too much vowel."'] });
      var gzStops = [{ x: 1.15, y: 2.1, face: 'left', dwell: [6000, 9000], act: 'Dusting the portraits (they blush)' }, { x: 2.2, y: 2.6 },
        { x: 4.5, y: 2.5 }, { x: 4.6, y: 4.5, face: 'right', dwell: [4000, 7000], act: 'Pouring tea for the chair' }, { x: 3.4, y: 4.4 }, { x: 1.4, y: 3.2 },
        { x: 6.45, y: 3.6, anim: 'sit', face: 'down', act: 'Asleep in her chair, jaw in her lap', approach: [6.5, 4.55] }];   // v21.1: she sits down from the front, not over the back
      st.griz = makeActor(sc, { id: 'grizelda', name: GZ.name, role: GZ.role, lines: GZ_LINES, stops: gzStops, speed: 0.8, present: grizIn, door: { at: HDOOR_AT, from: 5, via: [[1.0, 4.7]] },
        hold: function (t) { return grizAsleep(t) ? { i: 6, act: 'Asleep in her chair, jaw in her lap' } : null; }, chatter: ['"More tea, dearie?"', '"Now where did I put my jaw?"'] });
      // (she only walks the first six stops; the seventh, the chair, is for sleeping: see tick)
      st.actors.push(st.ninefog, st.griz);
      actorHit(sc, st.actors);
      sc.dyn.push(function (ax, ay) {                    // the boo-bat
        var b = st.batImg; if (Math.abs(ax - b.x) < 10 && ay > b.y - 4 && ay < b.y + 16) return { kind: 'static', s: { x: b.x - 10, y: b.y - 4, w: 20, h: 20, kind: 'velda', fn: function () { L.sight('boo-bat'); st.boo = 900; }, texts: ['The boo-bat opens one eye and says "boo" in a very small voice. Then it looks extremely pleased with itself.', 'Pippet the boo-bat: "boo." A pause. "...boo?" It is the politest haunting you have ever had.'] } };
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.hulk, art = sc.art; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt; st.organ = Math.max(0, st.organ - dt); st.boo = Math.max(0, (st.boo || 0) - dt);
      var night = nightish(t), i;
      // Grizelda walks only her first six stops
      var gz = st.griz; if (gz && gz.i >= 6 && !grizAsleep(t)) { gz.i = 0; }
      st.actors.forEach(function (a) { tickActor(sc, a, dt, t, time); });
      // the mirror: Ninefog booes, the mirror booes back, he faints
      var nf = st.ninefog;
      if (st.mirror) {
        st.mirror = 0;
        if (nf.alpha > 0.6) { var np = nf.img; sc.say('"BOO!"', np.x, np.y - 40, 'velda'); nf.faintIn = 700; }
      }
      if (nf.faintIn) { nf.faintIn -= dt; if (nf.faintIn <= 0) { nf.faintIn = 0; nf.faint = 1; var mp = wpf('R', MIRROR.u0 + MIRROR.w / 2, MIRROR.v0 + MIRROR.h - 8); sc.say('"BOO!" says the mirror.', mp[0], mp[1], 'parch'); } }
      if (nf.faint) { nf.faint += dt; if (nf.faint > 2600) { nf.faint = 0; nf.talk = 1500; sc.say('"...I am fine. I meant to do that."', nf.img.x, nf.img.y - 40, 'velda'); } }
      // the organ plays itself (and a lot more when someone pokes it)
      var play = st.organ > 0 || (!night && (Math.floor(st.t / 9000) % 3 === 0));
      if (play && (Math.floor(st.t / 260) !== Math.floor((st.t - dt) / 260)) && Math.random() < 0.6) { var k0 = art.organKeys[0], k1 = art.organKeys[1], u = Math.random(); sc.puff(Math.round(k0[0] + (k1[0] - k0[0]) * u), Math.round(k0[1] + (k1[1] - k0[1]) * u) - 6, 'gwi-steam', -14, 1200); }
      // the snoring chest
      st.zzz += dt; if (st.zzz > 1700) { st.zzz = 0; var ct = art.chestTop; sc.puff(ct[0] + 4, ct[1] - 4, 'gwi-zzz', -10, 2200); }
      // the boo-bat: hangs and sways by day, flaps round the chandelier at night
      var b = st.batImg, ba = art.batAt;
      if (night && !st.boo) { var ang = st.t * 0.0016; b.setPosition(ba[0] + 12 + Math.cos(ang) * 30, ba[1] + 26 + Math.sin(ang * 2) * 8).setFrame('f' + (2 + Math.floor(st.t / 120) % 3)); }
      else b.setPosition(ba[0] + Math.round(Math.sin(st.t * 0.0015)), ba[1]).setFrame(st.boo ? 'f5' : 'f' + (Math.floor(st.t / 900) % 2));
      // the portraits' eyes follow the nearest person (or the middle of the room), then blush when tapped
      st.eyes.forEach(function (im, k) {
        st.blush[k] = Math.max(0, st.blush[k] - dt);
        if (st.blush[k] > 0) { im.setFrame('f3'); return; }
        var tx = null; st.actors.forEach(function (a) { if (a.alpha > 0.6) tx = a.img.x; });
        var dxe = (tx == null ? (sc.lastPx || 0) : tx) - im.x; im.setFrame(dxe < -30 ? 'f0' : dxe > 30 ? 'f2' : 'f1');
      });
      // the rolling bottle: everything on this floor ends up against the starboard wall eventually
      st.roll += dt / 14000; if (st.roll > 1) st.roll = 0;
      var rk = st.roll, rx = 4.7 + rk * 0.3, ry = 6.4 - rk * 5.4, rp = P(rx, ry, 0);
      st.bottle.setPosition(Math.round(rp[0]), Math.round(rp[1])).setFrame('f' + (Math.floor(st.t / 150) % 4)).setAlpha(rk < 0.06 ? rk / 0.06 : rk > 0.92 ? (1 - rk) / 0.08 : 1).setDepth(100 + (rx + ry) * 10);
      void i;
    }
  }));

  // =================================================================== v22: THE SUNKEN CELLAR (below the Hollow Hulk)
  // The hold under the galleon, ankle-deep in clear sea water. Grizelda keeps her "savings" here: a hoard of gold coins that are
  // chocolate, a chest of mismatched spoons, a jar of boiled-sweet "gems", and a coin crab in a tiny crown who thinks it is all his.
  // Warm lanterns, rippling light, a dripping beam. Cozy and silly, never spooky.
  var GEOM2 = { nx: 8, ny: 6, wh: 104 };
  var C_LADDER = { u0: 30, w: 16 };                          // left wall (u = iy * 16): the ladder up to the hatch
  var C_PORT = { wall: 'R', u0: 86, w: 16, v0: 44, h: 16 };   // a porthole below the waterline (right wall)
  var C_SIGN = { u0: 10, u1: 66, v0: 52, v1: 76 };            // "GRIZELDA'S SAVINGS" on the right wall
  var HOARD = { x0: 3.3, y0: 2.25, x1: 5.5, y1: 3.75 }, SPOONS = { x0: 5.15, y0: 0.12, x1: 6.25, y1: 0.85 }, DESK = { x0: 0.12, y0: 3.7, x1: 0.95, y1: 4.55 };
  var BARRELS = [[0.55, 0.55, 0.36], [1.3, 0.42, 0.3]], SWEETS = { x0: 6.95, y0: 2.05, x1: 7.75, y1: 2.85 };
  var C_LAMPS = [{ x: 2.3, y: 1.9, z: 78 }, { x: 5.9, y: 3.9, z: 74 }];
  var CRAB_PATH = [[2.45, 4.7], [5.75, 4.85], [6.45, 3.3], [6.3, 1.55], [3.0, 1.15], [2.2, 3.0]];
  OBST['hulk-cellar'] = [{ kind: 'rect', x0: HOARD.x0, y0: HOARD.y0, x1: HOARD.x1, y1: HOARD.y1 }, { kind: 'rect', x0: SPOONS.x0, y0: SPOONS.y0, x1: SPOONS.x1, y1: SPOONS.y1 },
    { kind: 'rect', x0: DESK.x0, y0: DESK.y0, x1: DESK.x1, y1: DESK.y1 }, { kind: 'rect', x0: SWEETS.x0, y0: SWEETS.y0, x1: SWEETS.x1, y1: SWEETS.y1 },
    { kind: 'circle', x: BARRELS[0][0], y: BARRELS[0][1], r: BARRELS[0][2] }, { kind: 'circle', x: BARRELS[1][0], y: BARRELS[1][1], r: BARRELS[1][2] }];
  DOORS['hulk-cellar'] = [[0.1, (C_LADDER.u0 + C_LADDER.w / 2) / 16]];
  var CELLAR = null;
  function cellarFloor(ix, iy, x, y) {
    // old hold planks on the diagonal, seen through a hand's depth of clear green-blue water, with sand drifted into the corners
    var dgl = ix * 0.75 + iy * 0.4, row = Math.floor(dgl / 0.34), fv = dgl / 0.34 - row, seg = Math.floor((iy * 0.9 - ix * 0.45 + row * 1.3) / 2.2);
    var c = ['#5e5040', '#544838', '#665844', '#4e4434'][(row * 3 + seg * 5) & 3];
    if (fv < 0.13) c = '#2a2620';
    var sand = Math.max(0, 1 - Math.min(ix, iy) / 1.1) * 0.6 + (((x * 5 + y * 11) % 13) === 0 ? 0.25 : 0);
    if (sand > 0) c = mix(c, '#c8b890', Math.min(0.55, sand));
    c = mix(c, '#2e7a7a', 0.42);                                                                 // the water over everything
    var rip = Math.sin(ix * 5.1 + iy * 2.3) + Math.sin(ix * 1.7 - iy * 6.2) * 0.8;               // soft caustic ripples
    if (rip > 1.35) c = mix(c, '#9ce8dc', 0.45); else if (rip > 1.05) c = mix(c, '#6ac8c0', 0.25);
    if (((x * 7 + y * 13) % 29) === 0) c = mix(c, '#d8fff4', 0.5);                               // sparkle specks
    return c;
  }
  function uwPano(w, h, kind, seed) {
    var c = cvs(w, h), q = c.g, r = rng(seed), y, i, top = { day: ['#4ac0c0', '#14607a'], dusk: ['#5a8aa8', '#2a3a6a'], night: ['#123a52', '#06121e'] }[kind];
    for (y = 0; y < h; y++) R(q, 0, y, w, 1, mix(top[0], top[1], y / Math.max(1, h - 1)));
    if (kind !== 'night') for (i = 0; i < 3; i++) { var rx = 2 + (r() * (w - 6) | 0); for (y = 0; y < h; y++) R(q, rx + (y >> 2), y, 1, 1, 'rgba(220,255,250,' + (0.35 * (1 - y / h)).toFixed(2) + ')'); }
    // a small fish looking in, and a weed frond
    var fx = 4 + (r() * (w - 12) | 0), fy = Math.round(h * 0.55);
    R(q, fx, fy, 6, 3, kind === 'night' ? '#3a6a7a' : '#f0a040'); R(q, fx + 6, fy - 1, 2, 5, kind === 'night' ? '#2a5a6a' : '#d88030'); R(q, fx + 1, fy, 1, 1, '#1a1418');
    for (y = h - 1; y > h * 0.55; y--) R(q, 2 + Math.round(Math.sin(y * 0.6)), y, 1, 1, '#2a6a3a');
    if (kind === 'night') for (i = 0; i < 5; i++) R(q, r() * w | 0, r() * h | 0, 1, 1, '#8affe0');
    return c.c;
  }
  function uwOverlays(geom, win, seed) {
    return function () {
      L.setGeom(geom);
      var G = L.G(), out = {};
      ['day', 'dusk', 'night'].forEach(function (kind) { var room = mk(G.RW, G.RH), wc = mk(G.NX * 16, G.WH); maskRound(wc, win, uwPano(win.w, win.h, kind, seed), G.WH); shearInto(room.g, wc.c, false); out[kind] = room.c; });
      out.door = mk(G.RW, G.RH).c; out.shaft = mk(G.RW, G.RH).c;
      return out;
    };
  }
  function paintCellar() {
    L.setGeom(GEOM2);
    if (CELLAR && !CELLAR._freed) return CELLAR;
    var G = L.G(), WH = G.WH, i, k;
    function wallPaint(F, D, len, lit, r2) {
      for (var v = 0; v < WH; v += 4) { F(0, v, len, 4, D(['#4a4036', '#433a32', '#52463a'][Math.floor(v / 4) % 3])); F(0, v, len, 1, D('#2a241e')); }
      for (i = 0; i < len * WH / 70; i++) F(r2() * len | 0, r2() * WH | 0, 2 + (r2() * 4 | 0), 1, D(r2() < 0.5 ? '#3a3228' : '#5e5244'));
      for (var u = 6; u < len; u += 28) { F(u, 0, 5, WH, D('#3a3028')); F(u, 0, 1, WH, D('#5a4c3e')); F(u + 4, 0, 1, WH, D('#221c18')); for (var kk = 8; kk < WH; kk += 20) F(u + 2, kk, 1, 1, D('#8a7a5a')); }
      F(0, 0, len, 14, D('#2e5a56')); F(0, 13, len, 1, D('#6ab8b0')); F(0, 10, len, 1, D('#4a8a84'));   // the waterline: wet wood below it
      F(0, WH - 9, len, 9, D('#2a241e')); F(0, WH - 9, len, 1, D('#5a4c3e'));                          // the deck beams overhead
      for (i = 0; i < len / 12; i++) { var du = r2() * len | 0; F(du, 14, 1, 4 + (r2() * 8 | 0), D('#3a5a50')); }     // damp streaks above the waterline
      if (lit) {
        // the porthole rim (its glass is the overlay)
        var p = C_PORT, rd = p.w / 2 + 2, cu = p.u0 + p.w / 2, cv2 = p.v0 + p.h / 2;
        for (var a = 0; a < 64; a++) { var an = a / 64 * Math.PI * 2; F(Math.round(cu + Math.cos(an) * rd) - 1, Math.round(cv2 + Math.sin(an) * rd) - 1, 2, 2, '#8a7034'); }
        for (a = 0; a < 8; a++) { var an2 = a / 8 * Math.PI * 2; F(Math.round(cu + Math.cos(an2) * (rd + 1)), Math.round(cv2 + Math.sin(an2) * (rd + 1)), 1, 1, '#e8c860'); }
        // the sign: a painted board, "GRIZELDA'S SAVINGS", and in smaller letters "DO NOT COUNT"
        var S0 = C_SIGN; F(S0.u0, S0.v0, S0.u1 - S0.u0, S0.v1 - S0.v0, '#2a1e14'); F(S0.u0 + 1, S0.v0 + 1, S0.u1 - S0.u0 - 2, S0.v1 - S0.v0 - 2, '#d8c49a');
        F(S0.u0 + 2, S0.v1 - 3, S0.u1 - S0.u0 - 4, 1, '#f0e0b8'); F(S0.u0 + 2, S0.v0 + 2, S0.u1 - S0.u0 - 4, 1, '#b8a47a');
        bigText(F, 'SAVINGS', S0.u0 + 9, S0.v1 - 4, '#8a2a3a'); pixText(F, 'DO NOT COUNT', S0.u0 + 3, S0.v0 + 8, '#4a3a2a', true);
        F(S0.u0 + 4, S0.v1 + 1, 1, 3, '#8a7a5a'); F(S0.u1 - 5, S0.v1 + 1, 1, 3, '#8a7a5a');                   // two nails' worth of string
      } else {
        // the ladder up to the trapdoor: two rails and rungs, with warm light coming down the hatch at the top
        var l = C_LADDER;
        F(l.u0 + 1, WH - 9, l.w - 2, 9, '#e8b860'); F(l.u0 + 3, WH - 7, l.w - 6, 7, '#ffd890');
        F(l.u0, 0, 2, WH - 9, D('#7a5a3a')); F(l.u0 + l.w - 2, 0, 2, WH - 9, D('#6a4a2e')); F(l.u0, 0, 1, WH - 9, D('#9a7a52'));
        for (var rv = 8; rv < WH - 12; rv += 11) { F(l.u0 + 2, rv, l.w - 4, 2, D('#8a6a44')); F(l.u0 + 2, rv + 1, l.w - 4, 1, D('#5a4028')); }
        // two lantern hooks and a coil of rope on a peg
        F(70, 64, 3, 2, D('#3a3a44')); F(71, 66, 1, 4, D('#3a3a44'));
        for (a = 0; a < 18; a++) { var an3 = a / 18 * Math.PI * 2; F(Math.round(78 + Math.cos(an3) * 6), Math.round(48 + Math.sin(an3) * 5), 2, 1, D('#c8b080')); }
      }
      return null;
    }
    var K = L.roomKit({ seed: 2222, noWindow: true, door: { none: true, u0: 400 }, floorFn: cellarFloor, wallPaint: wallPaint });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art;
    // ---- barrels in the back corner
    BARRELS.forEach(function (b, j) {
      var c0 = P(b[0], b[1], 0), rw = Math.round(b[2] * 24), hh = j ? 20 : 26;
      shadowOn(g, b[0] + 0.1, b[1] + 0.1, rw + 2, 4, 0.25);
      for (var yy = 0; yy < hh; yy++) { var bulge = Math.round(rw + Math.sin(yy / hh * Math.PI) * 2); R(g, c0[0] - bulge, c0[1] - yy, bulge * 2, 1, yy % 9 === 3 || yy % 9 === 4 ? IRON[1] : mix('#7a5432', '#5a3a22', ((yy >> 1) & 1) * 0.4)); R(g, c0[0] - bulge, c0[1] - yy, 1, 1, OUT); R(g, c0[0] + bulge - 1, c0[1] - yy, 1, 1, OUT); }
      ell(g, c0[0], c0[1] - hh, rw, Math.max(2, rw >> 1), '#8a6440'); ell(g, c0[0], c0[1] - hh, rw - 2, Math.max(1, (rw >> 1) - 1), '#6a4a2e');
      if (!j) { R(g, c0[0] - 3, c0[1] - hh - 1, 6, 1, GOLD); R(g, c0[0] - 2, c0[1] - hh - 2, 4, 1, GOLDH); }                // a few coins on the lid
    });
    var bz = boxRect(0.1, 0.1, 1.7, 0.95, 0, 30, 1);
    art.statics.push({ id: 'cellar-barrels', x: bz.x, y: bz.y, w: bz.w, h: bz.h, texts: ['Barrels labelled "RAINY DAY". Grizelda says it has been a rainy century.', 'A barrel full of more barrels, smaller ones. Grizelda calls it "investing".'] });
    // ---- the chest of mismatched spoons (against the right wall)
    var S1 = SPOONS;
    shadowOn(g, (S1.x0 + S1.x1) / 2, S1.y1, 22, 5, 0.28);
    isoBoxOn(g, S1.x0, S1.y0, S1.x1, S1.y1, 0, 13, '#6a4a30', '#5a3a24', '#4a2e1c');
    poly(g, [P(S1.x0, S1.y0, 13), P(S1.x1, S1.y0, 13), P(S1.x1, S1.y0 - 0.02, 30), P(S1.x0, S1.y0 - 0.02, 30)], '#7a5838');   // the open lid, leaning on the wall
    var sp0 = P(S1.x0 + 0.15, (S1.y0 + S1.y1) / 2, 13), sp1 = P(S1.x1 - 0.15, (S1.y0 + S1.y1) / 2, 13), r3 = rng(77);
    for (i = 0; i < 16; i++) {
      var u = i / 15, sx = Math.round(sp0[0] + (sp1[0] - sp0[0]) * u + (r3() * 4 - 2)), sy = Math.round(sp0[1] + (sp1[1] - sp0[1]) * u + (r3() * 3 - 1)), col = ['#d8d8e0', '#e8c860', '#b8b8c8', '#c89060', '#e0e0e8'][i % 5], len = 5 + (r3() * 5 | 0);
      line(g, sx, sy, sx + (i % 2 ? 2 : -2), sy - len, col); R(g, sx + (i % 2 ? 1 : -3), sy - len - 2, 3, 2, col);
    }
    var lk = P((S1.x0 + S1.x1) / 2, S1.y1, 8); R(g, lk[0] - 1, lk[1] - 1, 3, 3, GOLD);
    var spz = boxRect(S1.x0, S1.y0, S1.x1, S1.y1, 0, 30, 2);
    art.statics.push({ id: 'cellar-spoons', x: spz.x, y: spz.y, w: spz.w, h: spz.h, texts: ['A treasure chest full of spoons. No two match. One is a fork that has been told it is a spoon and is trying its best.', 'Pirate silver! Specifically: a teaspoon, a soup spoon, a ladle, and a spoon engraved "A SOUVENIR OF BRINEHAVEN".'] });
    // ---- Grizelda's desk: a crate with a ledger, a quill and a candle (against the left wall)
    var D0 = DESK;
    shadowOn(g, (D0.x0 + D0.x1) / 2 + 0.1, (D0.y0 + D0.y1) / 2 + 0.1, 16, 6, 0.25);
    isoBoxOn(g, D0.x0, D0.y0, D0.x1, D0.y1, 0, 16, '#8a6a44', '#6a4e30', '#5a4028');
    var lg = P((D0.x0 + D0.x1) / 2, (D0.y0 + D0.y1) / 2, 16);
    R(g, lg[0] - 6, lg[1] - 3, 12, 5, OUT); R(g, lg[0] - 5, lg[1] - 2, 5, 3, '#f0e6c8'); R(g, lg[0], lg[1] - 2, 5, 3, '#e8dcb8'); R(g, lg[0] - 4, lg[1] - 1, 3, 1, '#7a6a5a'); R(g, lg[0] + 1, lg[1] - 1, 3, 1, '#7a6a5a');
    line(g, lg[0] + 4, lg[1] - 2, lg[0] + 8, lg[1] - 8, '#f4f0e8');
    K.candle(lg[0] - 8, lg[1] + 1, 5, true);
    var dz = boxRect(D0.x0, D0.y0, D0.x1, D0.y1, 0, 24, 2);
    art.statics.push({ id: 'cellar-ledger', x: dz.x, y: dz.y, w: dz.w, h: dz.h, texts: ['Grizelda\'s ledger. "Coins: 412. Coins (eaten): 388. Note to self: STOP."', 'The ledger\'s last page: "Spoons: 31. Forks pretending to be spoons: 1. Crab: 1 (not for sale, he says)."'] });
    // ---- the sweets jar on a crate (front right): "GEMS" that are boiled sweets
    var W0 = SWEETS;
    shadowOn(g, (W0.x0 + W0.x1) / 2 + 0.1, (W0.y0 + W0.y1) / 2 + 0.1, 16, 6, 0.25);
    isoBoxOn(g, W0.x0, W0.y0, W0.x1, W0.y1, 0, 12, '#9a7a4e', '#7a5c38', '#6a4c2e');
    var jc = P((W0.x0 + W0.x1) / 2, (W0.y0 + W0.y1) / 2, 12);
    R(g, jc[0] - 6, jc[1] - 16, 12, 16, OUT); R(g, jc[0] - 5, jc[1] - 15, 10, 15, 'rgba(210,240,240,0.55)'); R(g, jc[0] - 5, jc[1] - 18, 10, 3, '#a84a4a'); R(g, jc[0] - 4, jc[1] - 19, 8, 1, '#c86a6a');
    var gr = rng(31); for (i = 0; i < 20; i++) R(g, jc[0] - 4 + (gr() * 8 | 0), jc[1] - 2 - (gr() * 11 | 0), 2, 2, ['#e84a6a', '#4ac0e8', '#f0d040', '#6ae07a', '#c86ae8'][i % 5]);
    R(g, jc[0] - 4, jc[1] - 13, 1, 9, 'rgba(255,255,255,0.6)');
    R(g, jc[0] - 5, jc[1] - 9, 10, 4, '#f0e6c8'); R(g, jc[0] - 4, jc[1] - 8, 8, 1, '#5a3a2a');
    var wz = boxRect(W0.x0, W0.y0, W0.x1, W0.y1, 0, 30, 2);
    art.statics.push({ id: 'cellar-gems', x: wz.x, y: wz.y, w: wz.w, h: wz.h, texts: ['A jar labelled "PRECIOUS GEMS". They are boiled sweets. The rubies are strawberry. The sapphires taste of soap.', 'The "emerald" is a mint humbug. Grizelda insists it is "a very rare green".'] });
    // ---- the hoard of gold coins (an egg: they are chocolate)
    var H0 = HOARD, hc = P((H0.x0 + H0.x1) / 2, (H0.y0 + H0.y1) / 2, 0), hr = rng(412);
    shadowOn(g, (H0.x0 + H0.x1) / 2 + 0.1, (H0.y0 + H0.y1) / 2 + 0.15, 40, 12, 0.3);
    for (k = 0; k < 520; k++) {             // a mound: coins piled higher in the middle
      var ax = hr() * 2 - 1, ay = hr() * 2 - 1, d2 = ax * ax + ay * ay; if (d2 > 1) continue;
      var gx = (H0.x0 + H0.x1) / 2 + ax * (H0.x1 - H0.x0) / 2, gy = (H0.y0 + H0.y1) / 2 + ay * (H0.y1 - H0.y0) / 2, hz = Math.round((1 - d2) * 17 * (0.7 + hr() * 0.3)), cp = P(gx, gy, hz);
      var choc = hr() < 0.06, cc = choc ? '#6a3a22' : (hr() < 0.3 ? GOLDH : hr() < 0.6 ? GOLD : GOLDD);
      R(g, cp[0] - 2, cp[1], 4, 2, choc ? '#4a2614' : '#8a5f22'); R(g, cp[0] - 2, cp[1] - 1, 4, 1, cc); if (!choc && hr() < 0.3) R(g, cp[0] - 1, cp[1] - 1, 1, 1, '#fff0a0');
    }
    var top = P((H0.x0 + H0.x1) / 2, (H0.y0 + H0.y1) / 2, 18);
    R(g, top[0] + 4, top[1] - 1, 5, 2, '#d8d0b8'); R(g, top[0] + 5, top[1] - 2, 3, 1, '#ecead8');                     // a crumpled foil wrapper
    R(g, top[0] - 7, top[1] + 2, 5, 3, '#5a3020'); R(g, top[0] - 7, top[1] + 2, 2, 1, '#3a1a10');                   // a bitten coin (chocolate inside)
    line(g, top[0], top[1], top[0], top[1] - 14, '#5a4028'); R(g, top[0] + 1, top[1] - 14, 7, 5, '#c84a5a'); R(g, top[0] + 2, top[1] - 13, 5, 1, '#f0d0d0');   // a little flag
    halo(gg, hc[0], hc[1] - 8, 36, '#ffd860', 0.25);
    var hz2 = boxRect(H0.x0, H0.y0, H0.x1, H0.y1, 0, 22, 2);
    art.eggs['cellar-chocolate-coins'] = { sx: top[0] - 4, sy: top[1] - 8 };
    art.statics.push({ id: 'chocolate-coins', egg: 'cellar-chocolate-coins', x: hz2.x, y: hz2.y, w: hz2.w, h: hz2.h,
      texts: ['A hoard of gold coins! You bite one, the way pirates do. It is chocolate. They are ALL chocolate. A good third of them have already been nibbled. Grizelda, from upstairs: "That is my PENSION."'] });
    // ---- lanterns hanging from the beams, and their light on the water
    C_LAMPS.forEach(function (lp) {
      var p = P(lp.x, lp.y, lp.z), top2 = P(lp.x, lp.y, WH - 9);
      line(g, top2[0], top2[1], p[0], p[1] - 8, IRON[2]);
      R(g, p[0] - 4, p[1] - 9, 8, 2, IRON[1]); R(g, p[0] - 3, p[1] - 7, 6, 7, OUT); R(g, p[0] - 2, p[1] - 6, 4, 5, '#ffe0a0'); R(g, p[0] - 1, p[1] - 5, 2, 3, '#fff8d8'); R(g, p[0] - 4, p[1], 8, 2, IRON[1]);
      halo(gg, p[0], p[1] - 4, 34, '#ffc070', 0.55); halo(mg, p[0], p[1] - 4, 8, '#fff0c0', 0.7);
      var fl = P(lp.x, lp.y, 0); halo(gg, fl[0], fl[1], 30, '#ffd080', 0.3);                                       // on the water below
      for (var j = 0; j < 4; j++) R(g, fl[0] - 8 + j * 5, fl[1] + (j % 2) * 2 - 1, 3, 1, 'rgba(255,230,160,0.55)');
    });
    art.lampAt = C_LAMPS.map(function (lp) { return P(lp.x, lp.y, lp.z); });
    // ---- the ladder (the way back up), the porthole, the sign
    var lr = wallRect('L', C_LADDER.u0 - 2, C_LADDER.u0 + C_LADDER.w + 2, 0, WH - 4);
    art.statics.unshift({ id: 'cellar-ladder', x: lr.x, y: lr.y, w: lr.w, h: lr.h, stop: true, fn: function (sc) {
      var p = wpf('L', C_LADDER.u0 + 8, 60);
      if (!hasRoom('cay-hulk')) { sc.say('Up the ladder.', p[0], p[1], 'parch'); return; }
      sc.say(pick(['Up the ladder, dripping slightly. The organ upstairs greets you with the wrong note.', 'Back up into the Hulk. Your socks will be damp until Thursday.']), p[0], p[1], 'parch');
      L.sfx('door'); setTimeout(function () { try { if (GW.Interior.isOpen() && GW.Interior.current() === 'hulk-cellar') GW.Interior.go('cay-hulk'); } catch (e) { /* stays */ } }, 650);
    } });
    var pz = wallRect('R', C_PORT.u0 - 2, C_PORT.u0 + C_PORT.w + 2, C_PORT.v0 - 2, C_PORT.v0 + C_PORT.h + 2);
    art.statics.push({ id: 'porthole-uw', x: pz.x, y: pz.y, w: pz.w, h: pz.h, texts: ['A porthole below the waterline. A small orange fish presses its face to the glass, looks at the treasure, and swims off to tell its friends.', 'Through the porthole: green water, a waving weed, and a crab outside admiring the crab inside.'] });
    var sz = wallRect('R', C_SIGN.u0, C_SIGN.u1, C_SIGN.v0, C_SIGN.v1);
    art.statics.push({ id: 'savings-sign', x: sz.x, y: sz.y, w: sz.w, h: sz.h, texts: ['"GRIZELDA\'S SAVINGS. DO NOT COUNT." Someone has counted. In pencil underneath: "412 (ish)".'] });
    // ---- the beam that drips (the drips are sprites)
    art.dripAt = [P(4.6, 4.3, WH - 10), P(1.8, 2.6, WH - 10), P(6.8, 2.0, WH - 10)];
    L.finishKit(K);
    halo(mg, P(4, 3, 0)[0], P(4, 3, 0)[1], 80, '#2a8a8a', 0.12);                                             // a teal sheen over the water
    CELLAR = art; return art;
  }
  // a tiny 3x5 pixel font for wall signs (F draws in wall space; v counts up from the floor)
  var FONT35 = { A: ['.#.', '#.#', '###', '#.#', '#.#'], S: ['.##', '#..', '.#.', '..#', '##.'], V: ['#.#', '#.#', '#.#', '#.#', '.#.'], I: ['###', '.#.', '.#.', '.#.', '###'], N: ['##.', '#.#', '#.#', '#.#', '#.#'], G: ['.##', '#..', '#.#', '#.#', '.##'],
    D: ['##.', '#.#', '#.#', '#.#', '##.'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'], T: ['###', '.#.', '.#.', '.#.', '.#.'], C: ['.##', '#..', '#..', '#..', '.##'], U: ['#.#', '#.#', '#.#', '#.#', '###'], ' ': ['...', '...', '...', '...', '...'] };
  var FONT57 = { S: ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.'], A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
    I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'], N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'], G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'] };
  function bigText(F, s, u0, vTop, col) { var x = u0; for (var i = 0; i < s.length; i++) { var gl = FONT57[s[i]]; if (!gl) { x += 4; continue; } for (var r = 0; r < 7; r++) for (var c = 0; c < gl[r].length; c++) if (gl[r][c] === '#') F(x + c, vTop - r, 1, 1, col); x += gl[0].length + 1; } }
  function pixText(F, s, u0, vTop, col, small) {
    var x = u0;
    for (var i = 0; i < s.length; i++) { var gl = FONT35[s[i]] || FONT35[' ']; for (var r = 0; r < 5; r++) for (var c = 0; c < 3; c++) if (gl[r][c] === '#') { if (small) F(x + c, vTop - r, 1, 1, col); else F(x + c * 2, vTop - r * 2 - 1, 2, 2, col); } x += small ? 4 : 7; }
  }
  // the coin crab: 14 x 10; f0-f3 scuttle, f4 claws up (proud), f5 claws up and a sparkle
  function crabSheet() {
    var W = 14, H = 10, o = mk(W * 6, H), q = o.g;
    for (var f = 0; f < 6; f++) {
      var ox = f * W, up = f >= 4, lg = f % 2;
      // legs
      for (var l = 0; l < 3; l++) { R(q, ox + 2 - (l === 1 ? lg : 0), 6 + l, 2, 1, '#a83a2a'); R(q, ox + 10 + (l === 1 ? lg : 0), 6 + l, 2, 1, '#a83a2a'); }
      // body, the coin it wears for a shell, eyes on stalks, claws
      R(q, ox + 3, 5, 8, 3, OUT); R(q, ox + 4, 5, 6, 2, '#d85a3a');
      R(q, ox + 4, 2, 6, 4, OUT); R(q, ox + 5, 2, 4, 3, GOLD); R(q, ox + 5, 2, 2, 1, GOLDH); R(q, ox + 6, 3, 2, 1, GOLDD);
      R(q, ox + 5, 0, 1, 2, '#2a1418'); R(q, ox + 8, 0, 1, 2, '#2a1418');
      R(q, ox + 6, 0, 2, 1, GOLDH); R(q, ox + 6, 1, 1, 1, '#e84a6a');                                                 // the tiny crown
      if (up) { R(q, ox, 1, 3, 3, '#d85a3a'); R(q, ox + 11, 1, 3, 3, '#d85a3a'); R(q, ox + 1, 0, 1, 1, '#f08a6a'); R(q, ox + 12, 0, 1, 1, '#f08a6a'); if (f === 5) R(q, ox + 13, 4, 1, 1, '#fff0a0'); }
      else { R(q, ox, 4 + lg, 3, 2, '#d85a3a'); R(q, ox + 11, 4 + (1 - lg), 3, 2, '#d85a3a'); }
    }
    return o.c;
  }
  function dripSheet() {        // f0 a falling drop, f1-f3 a ripple ring spreading on the water
    var o = mk(16 * 4, 8), q = o.g;
    R(q, 7, 2, 2, 3, '#bff4ee'); R(q, 7, 2, 1, 1, '#ffffff');
    [[3, 2], [5, 3], [7, 3]].forEach(function (rr, j) { var ox = (j + 1) * 16; ell(q, ox + 8, 4, rr[0], rr[1] * 0.6, 'rgba(200,250,244,' + (0.8 - j * 0.22).toFixed(2) + ')'); ell(q, ox + 8, 4, Math.max(1, rr[0] - 1), Math.max(0.5, rr[1] * 0.6 - 1), 'rgba(0,0,0,0)'); });
    var d = q.getImageData(0, 0, 64, 8);                                                     // hollow the rings out
    for (var f = 1; f < 4; f++) { var rr2 = [[3, 2], [5, 3], [7, 3]][f - 1]; for (var y = 0; y < 8; y++) for (var x = 0; x < 16; x++) { var dx = (x + 0.5 - 8) / Math.max(1, rr2[0] - 1.2), dy = (y + 0.5 - 4) / Math.max(0.6, rr2[1] * 0.6 - 0.9); if (dx * dx + dy * dy < 1) d.data[((y * 64) + f * 16 + x) * 4 + 3] = 0; } }
    q.putImageData(d, 0, 0);
    return o.c;
  }
  function glintSheet() { var o = mk(8, 2), q = o.g; R(q, 0, 0, 3, 1, 'rgba(240,255,250,0.9)'); R(q, 4, 0, 4, 1, 'rgba(255,236,180,0.8)'); R(q, 5, 1, 2, 1, 'rgba(255,236,180,0.5)'); return o.c; }

  var CRAB_LINES = ['A crab wearing a gold coin for a shell and a crown for a hat. He waves both claws: "MINE." He is talking about everything.', 'The coin crab scuttles in front of the hoard and puffs himself up. He is guarding it. From you. And from Grizelda, mostly.', 'The coin crab polishes his coin with a claw, then holds still so you can admire it. You admire it. He is satisfied.'];
  GW.Interior.addRoom(roomDef({
    key: 'hulk-cellar', geom: GEOM2, title: 'The Sunken Cellar', sub: 'Grizelda\'s savings · mind the damp', subClosed: 'Lanterns low · the coins are glinting',
    paint: paintCellar, overlays: uwOverlays(GEOM2, C_PORT, 233),
    closed: function (sc, t) { return nightish(t); },
    windowLine: function () { return 'Below the waterline: green water and a fish looking in.'; },
    extraPeople: function () { return []; },
    build: function (sc, art) {
      ambience(sc, 'hulk-cellar');
      var A = sc.A, T0 = 'gwi-cel-', cr = L.crisp, st = sc.cellar = { t: 0, drip: 900, dripI: 0, crab: { x: CRAB_PATH[0][0], y: CRAB_PATH[0][1], i: 1, wait: 0, proud: 0 } };
      sc.frames(cr(sc, T0 + 'crab', crabSheet()), 6, 14, 10);
      st.crabImg = A(sc.add.image(0, 0, T0 + 'crab', 'f0').setOrigin(0.5, 1).setDepth(150));
      sc.frames(cr(sc, T0 + 'drip', dripSheet()), 4, 16, 8);
      st.drop = A(sc.add.image(0, 0, T0 + 'drip', 'f0').setOrigin(0.5, 0.5).setDepth(5150).setAlpha(0));
      if (!sc.textures.exists(T0 + 'glint')) { var gt = cr(sc, T0 + 'glint', glintSheet()); gt.add('a', 0, 0, 0, 3, 1); gt.add('b', 0, 4, 0, 4, 2); }
      var gr = rng(5), G = L.G();
      st.glints = [];
      for (var i = 0; i < 14; i++) {
        var gx = 0.6 + gr() * (G.NX - 1.2), gy = 0.6 + gr() * (G.NY - 1.2), bad = OBST['hulk-cellar'].some(function (o) { return obIn(o, gx, gy, 0.15); });
        if (bad) continue; var p = P(gx, gy, 0);
        st.glints.push({ im: A(sc.add.image(p[0], p[1], T0 + 'glint', i % 2 ? 'a' : 'b').setDepth(5160).setAlpha(0).setBlendMode(window.Phaser && Phaser.BlendModes ? Phaser.BlendModes.ADD : 1)), ph: gr() * 6.28, sp: 0.0015 + gr() * 0.002 });
      }
      sc.dyn.push(function (ax, ay) {                    // the coin crab
        var b = st.crabImg; if (Math.abs(ax - b.x) < 11 && ay > b.y - 14 && ay < b.y + 3) return { kind: 'static', s: { x: b.x - 11, y: b.y - 14, w: 22, h: 17, kind: 'velda', fn: function () { L.sight('coin-crab'); st.crab.proud = 1800; }, texts: CRAB_LINES, info: function () { return { name: 'Coin crab', role: 'Guardian of the Sunken Cellar (self-appointed)', activity: st.crab.wait > 0 ? 'Standing guard over the hoard' : 'Patrolling the treasure' }; } } };
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var st = sc.cellar, art = sc.art; if (!st) return; if (sc.closing && sc.ambOff) sc.ambOff();
      st.t += dt;
      // the coin crab patrols a loop round the treasure (sideways, of course), stopping now and then to guard it
      var c = st.crab;
      if (c.proud > 0) c.proud -= dt;
      else if (c.wait > 0) c.wait -= dt;
      else {
        var tg = CRAB_PATH[c.i], dx = tg[0] - c.x, dy = tg[1] - c.y, d = Math.hypot(dx, dy), stp = 0.55 * dt / 1000;
        if (d <= stp) { c.x = tg[0]; c.y = tg[1]; c.i = (c.i + 1) % CRAB_PATH.length; if (c.i % 2 === 0) c.wait = 1500 + Math.random() * 2500; }
        else { c.x += dx / d * stp; c.y += dy / d * stp; }
      }
      var cp = P(c.x, c.y, 0), moving = c.wait <= 0 && c.proud <= 0;
      st.crabImg.setPosition(Math.round(cp[0]), Math.round(cp[1]) + 1).setDepth(100 + (c.x + c.y) * 10)
        .setFrame(c.proud > 0 ? 'f' + (4 + (Math.floor(st.t / 200) % 2)) : moving ? 'f' + (Math.floor(st.t / 110) % 4) : (Math.floor(st.t / 1600) % 4 === 0 ? 'f4' : 'f0'));
      // water glints twinkle under the lanterns
      st.glints.forEach(function (gl) { gl.im.setAlpha(Math.max(0, Math.sin(st.t * gl.sp + gl.ph)) * 0.8); });
      // a drip from the beam every few seconds: falls, then a ring spreads on the water
      st.drip -= dt;
      if (st.drip <= 0 && !st.dropOn) { st.dropOn = { at: art.dripAt[st.dripI++ % art.dripAt.length], k: 0 }; }
      if (st.dropOn) {
        var dr = st.dropOn, a = dr.at, fall = 96;
        dr.k += dt;
        if (dr.k < 600) { var yy = a[1] + fall * Math.pow(dr.k / 600, 2); st.drop.setFrame('f0').setPosition(a[0], Math.round(yy)).setAlpha(0.9); }
        else if (dr.k < 1300) { st.drop.setFrame('f' + Math.min(3, 1 + Math.floor((dr.k - 600) / 240))).setPosition(a[0], a[1] + fall).setAlpha(1 - (dr.k - 600) / 800); }
        else { st.drop.setAlpha(0); st.dropOn = null; st.drip = 2200 + Math.random() * 2600; if (Math.random() < 0.12) sc.say(pick(['Plip.', 'Plop.', 'Plip. Plip. Plop.']), a[0], a[1] + fall - 10, 'parch'); }
      }
      void t; void time;
    }
  }));

  // ------------------------------------------------------------------ test hooks (headless lane checks)
  GW.CayRooms = { KEYS: ['cay-hulk', 'hulk-cellar'], _obst: OBST, _doors: DOORS, _crab: CRAB_PATH };
})();
