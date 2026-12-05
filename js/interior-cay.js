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
  DOORS['cay-hulk'] = [[0.1, (EXIT.u0 + EXIT.w / 2) / 16]];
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
    if (HULK) return HULK;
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

  // ------------------------------------------------------------------ test hooks (headless lane checks)
  GW.CayRooms = { KEYS: ['cay-hulk'], _obst: OBST, _doors: DOORS };
})();
