/* Griffinwood Village - js/harbor.js  (v4)
 * The wooden dock where the east path meets the moat, and the boat traffic on the water beyond it.
 * Plain browser script; attaches GW.Harbor. Load after js/world.js (uses GW.iso / GW.depth).
 *
 * All art is original and painted in code at art-pixel resolution (1 AP = 2 world px), shown at scale 2
 * with NEAREST filtering like the rest of the village. Boats and the dock are small voxel models
 * ray-cast into iso pixel art (light from the upper left, 4-tone dithered shading, dark outline), with
 * thin parts (oars, masts, ropes, bunting, lanterns) drawn on top with a depth test.
 *
 * Water surface = 14 AP (28 world px) below the ground plane, matching the quay wall in world.js.
 * A boat at water-plane grid point (gx,gy) is drawn at GW.iso(gx,gy) + (0, 28) with depth GW.depth(gx,gy).
 *
 * API
 *   GW.Harbor.build(scene, { getTime, onInfo })   draw the dock, moored boats, start traffic
 *   GW.Harbor.update(time, delta)                 call every frame
 *   GW.Harbor.spawn(kind, { lane, dir, speed, at, name, onArrive })  -> boat handle or null
 *   GW.Harbor.BOAT_KINDS  data for every boat kind (add an entry to add a kind)
 *   GW.Harbor.LANES       water lanes (data); GW.Harbor.ROUTES.dock describes the docking route (v6: live)
 *   GW.Harbor.onDock(fn)  fn({ id, name, kind, role, berth, step }) when a boat ties up; may return { hold: () => bool }
 *                         to keep the boat at the berth (e.g. while its passenger is ashore)
 *   GW.Harbor.isDocked(id), GW.Harbor.docked()  -> docked boat info or null
 *   GW.Harbor.list()      [{ id, name, role, activity, kind, x, y }] of boats on the water
 */
(function () {
  'use strict';
  var GW = (window.GW = window.GW || {});
  GW.iso = GW.iso || function (gx, gy) { return { x: (gx - gy) * 32, y: (gx + gy) * 16 }; };
  GW.depth = GW.depth || function (gx, gy) { return (gx + gy) * 10; };
  var H = (GW.Harbor = GW.Harbor || {});

  // ---------- palette (shared with world-art / sprites) ----------
  var WZ = 14, WY = WZ * 2;
  var OUT = 0x2e2238, GOLD = [0x8a5f22, 0xb5832e, 0xe9bb4c, 0xfff0a0];
  var IRON = [0x2b2640, 0x453d63, 0x6f6596, 0x9a90c0];
  var WOOD = [0x55341f, 0x74492a, 0x96643a, 0xb9834b, 0xd8a868];
  var DECK = [0x553c2c, 0x7c5c40, 0xa48058, 0xc4a074, 0xe0c898];
  var PILE = [0x3e2a22, 0x5a3e2c, 0x7a5638, 0x9a7448];
  var ROPE = [0x8a7048, 0xcdb48a, 0xeedcb0];
  var WATER = 0x25507f, LAMP = 0xffe9a8, LAMP_HI = 0xfffbe0;
  var PAL = {
    teal: [0x2c5a5e, 0x3d7d7c, 0x58a197, 0x88c9b4], cream: [0xb5a58a, 0xd8ccb0, 0xefe6d0, 0xfffaf0],
    tar: [0x2f2426, 0x46332e, 0x5e4536, 0x7a5c44], violet: [0x3b2a6e, 0x553c98, 0x7254bc, 0x9a80dc],
    wood: [0x74492a, 0x96643a, 0xb9834b, 0xd8a868], red: [0x7a2a26, 0xa83a30, 0xcf5a44, 0xe98a66],
    blue: [0x23305a, 0x34508e, 0x4a72b8, 0x7aa0dc], ochre: [0x8a4a1e, 0xb0662a, 0xd88a3a, 0xf0b060],
    gold: GOLD, iron: IRON, straw: [0xa07a3a, 0xc89c50, 0xe6c070, 0xf6dc98], green: [0x2c5a34, 0x3c7f47, 0x5fae5a, 0x8fd078],
    pink: [0x8d3f70, 0xbb5b8d, 0xe384ab, 0xf6adc8], yellow: [0x8a6a1e, 0xb98f2a, 0xe0b43c, 0xf6d870],
    skin: [0xb98a6a, 0xdcaa84, 0xf6d0a8, 0xffe4c8], skin2: [0x6e4428, 0x8f5e3c, 0xb07a52, 0xcc9a70],
    hairD: [0x2a1e1a, 0x3a2a24, 0x5a4030, 0x7a5a40], hairR: [0x7a2e14, 0xa8441e, 0xc25a2c, 0xe08048],
    hairB: [0x9a7a2a, 0xc8a040, 0xf2c452, 0xffe08a], hairG: [0x7a7a8a, 0xa9a9b6, 0xd0d0da, 0xf0f0f6],
    sack: [0x8a6a44, 0xa98556, 0xc9a672, 0xe2c898], apple: [0x7a1e1e, 0xb03a2a, 0xe0483e, 0xf08a7a]
  };
  var FLAGS = [0x6a48b4, 0xe9bb4c, 0xe0483e, 0x5f8fe0, 0xf6adc8, 0xf6eeda, 0x5fae5a];

  // ---------- data: lanes, kinds, routes ----------
  // Lanes run parallel to a moat edge, far enough out to clear the dock. Both ends are outside the camera bounds.
  var LANES = {
    'east-down': { axis: 'gy', at: 45.6, dir: 1, from: -6, to: 38, weight: 3, label: 'downriver' },
    'east-up': { axis: 'gy', at: 48.2, dir: -1, from: -6, to: 38, weight: 3, label: 'upriver' },
    'south-east': { axis: 'gx', at: 34.6, dir: 1, from: -8, to: 50, weight: 1, label: 'round the bend' },
    'south-west': { axis: 'gx', at: 36.6, dir: -1, from: -8, to: 50, weight: 1, label: 'toward the castle' }
  };
  // Docking: `share` of new boats (when the berth is free; about one boat in four overall) take lane `lane`, leave it `leave` tiles before the berth, glide to the
  // berth along the T-head's outer face (bow at gy `front`), wait `dwellMs` (longer while a hold is active), then
  // push off sideways and rejoin the lane. One berth, one boat at a time. Passengers step ashore at `step`
  // and walk the pier `walk` to the grid cell `entry`.
  // v9: two berths. ROUTES.dock (id 'east') is the original T-head; ROUTES.south (id 'south') is the south fishing pier.
  // `axis` is the lane axis (the coordinate a boat travels along); `perp` is the berth centre on the other axis; `front` is where
  // the bow stops along the lane. `seat` offset puts a passenger inside the hull; `walk` / `entry` lead onto the logic grid.
  var ROUTES = {
    dock: {
      id: 'east', pier: 'east', axis: 'gy', lane: 'east-down', share: 0.75, gx: 44.1, perp: 44.1, front: 14.35, leave: 2.6, dwellMs: [20000, 40000], maxHoldMs: 240000,
      step: { gx: 43.12, gyMin: 13.2, gyMax: 13.9 }, walk: [[42.7, 14.05], [39.6, 14.05]], entry: { gx: 39, gy: 14 },
      implemented: true
    },
    south: {
      id: 'south', pier: 'south', axis: 'gx', lane: 'south-east', share: 0.75, perp: 33.15, front: 34.35, leave: 2.6, dwellMs: [20000, 40000], maxHoldMs: 240000,
      step: { gy: 31.95, gxMin: 33.15, gxMax: 34.0 }, walk: [[34.0, 31.55], [34.0, 29.9]], entry: { gx: 34, gy: 29 },
      implemented: true
    }
  };
  var BERTHS = [ROUTES.dock, ROUTES.south];
  var DOCK_FNS = [];
  var LOOKS = {
    fisher: { coat: 'red', skin: 'skin', hair: 'hairD', hat: 'brim', hatC: 'yellow' },
    sailor: { coat: 'blue', skin: 'skin', hair: 'hairR', hat: 'cap', hatC: 'cream' },
    bargee: { coat: 'green', skin: 'skin2', hair: 'hairG', hat: 'brim', hatC: 'straw' },
    poler: { coat: 'red', skin: 'skin', hair: 'hairD', hat: 'brim', hatC: 'straw' },
    reveller: { coat: 'pink', skin: 'skin', hair: 'hairB', hat: 'none' },
    witch: { coat: 'teal', skin: 'skin', hair: 'hairD', hat: 'witch', hatC: 'violet' }
  };
  var BOAT_KINDS = [
    { id: 'rowboat', role: 'Rowboat', weight: 4, speed: [0.3, 0.4], frames: 4, frameMs: 240,
      hull: { L: 2.0, W: 0.86, H: 7, sheer: 3, floor: 2, thick: 0.07, stern: 3, paint: 'teal', stripe: 'cream', rim: 'wood' },
      seats: [0.1, -0.7], crew: [{ s: 0.12, w: 0, z: 4, face: -1, look: 'fisher', act: 'row' }],
      oars: { s: -0.2, len: 1.15 }, lamps: [{ s: -0.86, w: 0, z: 16, pole: 5 }],
      acts: { up: ['Rowing upriver to the mill', 'Off to check the eel traps', 'Rowing to the reed beds'],
              down: ['Rowing home with a basket of perch', 'Ferrying a letter downriver', 'Drifting along, humming'] } },
    { id: 'sailboat', role: 'Sailboat', weight: 3, speed: [0.48, 0.62], frames: 3, frameMs: 300,
      hull: { L: 2.6, W: 1.0, H: 8, sheer: 3, floor: 2, thick: 0.07, stern: 3, paint: 'cream', stripe: 'blue', rim: 'gold' },
      seats: [-0.85], crew: [{ s: -0.85, w: 0, z: 4, face: 1, look: 'sailor', act: 'tiller' }],
      rig: { mast: 0.5, top: 60, foot: [-0.95, 0.46, 13], yard: [-0.75, 0.55, 56, 45], bulge: 0.2, cloth: 'cream', stripe: 'violet', pennant: 0x6a48b4 },
      tiller: { from: [-1.28, 0, 10], to: [-0.72, 0.1, 11] }, lamps: [{ s: -1.15, w: 0.2, z: 18, pole: 6 }],
      acts: { up: ['Tacking upriver on a light breeze', 'Racing the herons upstream'],
              down: ['Running downriver before the wind', 'Sailing out to the lake for the evening'] } },
    { id: 'barge', role: 'Cargo barge', weight: 2.2, speed: [0.2, 0.27], frames: 2, frameMs: 700,
      hull: { L: 3.6, W: 1.3, H: 6, sheer: 1.5, floor: 2, thick: 0.08, stern: 6, blunt: 6, paint: 'tar', stripe: 'ochre', rim: 'wood' },
      cargo: [{ t: 'crate', s: 0.75, w: -0.22, z: 2, a: 0.28, h: 9 }, { t: 'crate', s: 0.75, w: 0.24, z: 2, a: 0.26, h: 8 },
              { t: 'crate', s: 0.72, w: 0.0, z: 11, a: 0.24, h: 7 }, { t: 'crate', s: 1.25, w: 0.1, z: 2, a: 0.22, h: 6 },
              { t: 'barrel', s: 0.05, w: -0.28, z: 2, r: 0.17, h: 9 }, { t: 'barrel', s: 0.05, w: 0.26, z: 2, r: 0.17, h: 9 },
              { t: 'sack', s: -0.45, w: -0.25, z: 2, r: 0.2 }, { t: 'sack', s: -0.5, w: 0.22, z: 2, r: 0.19 },
              { t: 'apples', s: 1.3, w: -0.32, z: 2, a: 0.16, h: 4 }],
      crew: [{ s: -1.35, w: 0, z: 8, face: 1, look: 'bargee', act: 'tiller', stand: 1 }],
      tiller: { from: [-1.8, 0, 9], to: [-1.25, 0.18, 14] }, flag: { s: 1.65, z: 30, col: 0x5fae5a },
      lamps: [{ s: -1.62, w: -0.4, z: 22, pole: 6 }],
      acts: { up: ['Hauling flour and cider up to the castle stores', 'Carrying slate for the castle roofers'],
              down: ['Taking apples to the downstream market', 'Returning empty barrels to the brewery'] } },
    { id: 'festive', role: 'Festival barge', weight: 1.4, speed: [0.22, 0.28], frames: 2, frameMs: 420,
      hull: { L: 3.8, W: 1.35, H: 7, sheer: 4.5, floor: 2, thick: 0.08, stern: 4, paint: 'violet', stripe: 'gold', rim: 'gold' },
      canopy: { s0: -1.0, s1: 0.2, w: 0.6, z: 25, roof: 3, a: 'violet', b: 'cream' },
      crew: [{ s: 0.78, w: 0, z: 3, face: 1, look: 'witch', act: 'wave' }, { s: -0.4, w: 0, z: 3, face: 1, look: 'reveller', act: 'sit' },
             { s: -1.42, w: 0, z: 8, face: 1, look: 'poler', act: 'pole', stand: 1 }],
      bunting: [[[1.95, 0, 21], [0.2, 0, 31]], [[-1.0, 0, 31], [-1.85, 0, 21]], [[0.2, 0.6, 27], [-1.0, 0.6, 27]]],
      paper: [[0.14, 0, 21], [-0.94, 0, 21]], lamps: [{ s: 1.9, w: 0, z: 21, pole: 8 }],
      acts: { up: ['Carrying a wedding party, with music', 'A lantern cruise for the harvest festival'],
              down: ['Musicians practising for the midsummer fair', 'Taking the choir home after the feast'] } }
  ];
  var NAMES_A = ['Merry', 'Saucy', 'Drowsy', 'Lucky', 'Brave', 'Gentle', 'Silver', 'Golden', 'Crooked', 'Jolly', 'Humble',
    'Wandering', 'Plucky', 'Rosy', 'Misty', 'Little', 'Bonny', 'Nimble', 'Stubborn', 'Dappled'];
  var NAMES_B = ['Herring', 'Kettle', 'Pike', 'Otter', 'Heron', 'Marigold', 'Biscuit', 'Teapot', 'Minnow', 'Lantern', 'Dumpling',
    'Mallard', 'Thistle', 'Pickle', 'Eel', 'Clover', 'Bramble', 'Gudgeon', 'Barnacle', 'Moonbeam'];
  var SKIPPERS = ['Wenna', 'Old Pell', 'Captain Mabry', 'Tibbs', 'Granny Rook', 'Fenwick', 'Ysolde', 'Bartleby', 'Nan Cutter', 'Hollis', 'Merrow', 'Aunt Isbel'];

  // ---------- helpers ----------
  var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bay(x, y) { return BAY[((y & 3) << 2) | (x & 3)] / 16; }
  function h2(i, j) {
    var n = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  }
  function mix(a, b, t) {
    var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255;
    return (Math.round(ar + ((b >> 16 & 255) - ar) * t) << 16) | (Math.round(ag + ((b >> 8 & 255) - ag) * t) << 8) | Math.round(ab + ((b & 255) - ab) * t);
  }
  function warn() { if (window.console) console.warn.apply(console, ['[GW.Harbor]'].concat([].slice.call(arguments))); }
  function safe(name, fn) { try { return fn(); } catch (e) { warn(name, e && e.message ? e.message : e); return null; } }
  function BM(n) { return (window.Phaser && Phaser.BlendModes && Phaser.BlendModes[n]) || 0; }
  function smooth(a, b, x) { var k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function tone(T, v, x, y) {
    v += (bay(x, y) - 0.5) * 0.42;
    return T[v < -0.42 ? 0 : v < 0.18 ? 1 : v < 0.72 ? 2 : 3];
  }

  // ---------- pixel buffer with a depth channel (z along the view ray, larger = nearer) ----------
  function Buf(w, h, ox, oy) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'), img = g.createImageData(w, h);
    var zb = new Float32Array(w * h); for (var i = 0; i < zb.length; i++) zb[i] = -1e9;
    return { c: c, g: g, w: w, h: h, ox: ox, oy: oy, img: img, px: new Uint32Array(img.data.buffer), zb: zb, wz: 0 };
  }
  function set(o, x, y, col, z, a) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= o.w || y >= o.h) return false;
    var i = y * o.w + x;
    if (z != null) { if (z < o.zb[i] - 0.01) return false; o.zb[i] = z; }
    o.px[i] = (((a == null ? 255 : a) << 24) | ((col & 255) << 16) | (col & 0xff00) | ((col >> 16) & 255)) >>> 0;
    return true;
  }
  function finish(o, outline, crease) {
    var w = o.w, h = o.h, px = o.px, zb = o.zb, x, y, i;
    if (crease) {                                                   // inner edges where depth jumps
      var cp = new Uint32Array(px);
      for (y = 1; y < h; y++) for (x = 1; x < w; x++) {
        i = y * w + x;
        if (!(cp[i] >>> 24) || (cp[i] >>> 24) < 250) continue;
        var up = i - w, lf = i - 1;
        if (((cp[up] >>> 24) && zb[up] - zb[i] > crease) || ((cp[lf] >>> 24) && zb[lf] - zb[i] > crease)) {
          var c = cp[i], col = ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255);
          col = mix(col, OUT, 0.42);
          px[i] = (0xff000000 | ((col & 255) << 16) | (col & 0xff00) | ((col >> 16) & 255)) >>> 0;
        }
      }
    }
    if (outline != null) {
      var hit = [];
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        i = y * w + x;
        if ((px[i] >>> 24) > 40) continue;
        if ((x > 0 && (px[i - 1] >>> 24) > 200) || (x < w - 1 && (px[i + 1] >>> 24) > 200) ||
            (y > 0 && (px[i - w] >>> 24) > 200) || (y < h - 1 && (px[i + w] >>> 24) > 200)) hit.push(i);
      }
      var oc = (0xff000000 | ((outline & 255) << 16) | (outline & 0xff00) | ((outline >> 16) & 255)) >>> 0;
      for (i = 0; i < hit.length; i++) px[hit[i]] = oc;
    }
    o.g.putImageData(o.img, 0, 0);
    return o;
  }

  // ---------- voxel ray caster ----------
  // model(s, w, z) -> material key or 0 and fills HIT. View V maps grid -> local: s = gx*dx+gy*dy, w = gx*nx+gy*ny.
  var HIT = { ns: 0, nw: 0, u: 0, v: 0, top: null, pal: null, fr: 0 };
  function hit(pal, ns, nw, u, v, top) { HIT.pal = pal; HIT.ns = ns; HIT.nw = nw; HIT.u = u || 0; HIT.v = v || 0; HIT.top = top == null ? null : top; return pal || 1; }
  // B = grid-space bounds {x0,x1,y0,y1} (local to the canvas origin) that hold the whole model
  function cast(o, V, model, paint, zTop, zBot, B, mirror) {
    var x, y, z, w = o.w, h = o.h;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var a = (x + 0.5 - o.ox) / 16, Y = y + 0.5 - o.oy;
      var bLo = Math.max(2 * B.x0 - a, 2 * B.y0 + a), bHi = Math.min(2 * B.x1 - a, 2 * B.y1 + a);
      if (bLo > bHi) continue;
      var zHi = Math.min(zTop, 8 * bHi - Y), zLo = Math.max(zBot, 8 * bLo - Y);
      for (z = Math.floor(zHi); z >= zLo; z--) {
        var b = (Y + z) / 8, gx = (a + b) / 2, gy = (b - a) / 2;
        var s = gx * V.dx + gy * V.dy, ww = gx * V.nx + gy * V.ny, zz = mirror != null ? 2 * mirror - z : z;
        var m = model(s, ww, zz);
        if (!m) continue;
        var pal = HIT.pal, ns = HIT.ns, nw = HIT.nw, u = HIT.u, v = HIT.v, top = HIT.top, fr = HIT.fr;
        if (top == null) top = !model(s, ww, zz + 1);
        var gxn = ns * V.dx + nw * V.nx, gyn = ns * V.dy + nw * V.ny, L = Math.sqrt(gxn * gxn + gyn * gyn) || 1;
        if (gxn + gyn < 0) { gxn = -gxn; gyn = -gyn; }
        var lit = (gyn - gxn) / L;
        var col = paint(pal, { s: s, w: ww, z: zz, u: u, v: v, top: top, lit: lit, x: x, y: y, fr: fr });
        if (col != null && col >= 0) set(o, x, y, col, z);
        break;
      }
    }
  }
  function P3(o, V, s, w, z) { var gx = s * V.dx + w * V.nx, gy = s * V.dy + w * V.ny; return [o.ox + (gx - gy) * 16, o.oy + (gx + gy) * 8 - z]; }
  // 3D line with depth test; cols: one colour or [lit, shade] for a 2px line
  function line3(o, V, a, b, cols, th) {
    var p = P3(o, V, a[0], a[1], a[2]), q = P3(o, V, b[0], b[1], b[2]);
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))));
    var c0 = cols.length ? cols[0] : cols, c1 = cols.length ? cols[1] : cols;
    for (var i = 0; i <= n; i++) {
      var t = i / n, z = a[2] + (b[2] - a[2]) * t;
      if (z < o.wz - 0.5) continue;
      var X = p[0] + (q[0] - p[0]) * t, Y = p[1] + (q[1] - p[1]) * t;
      set(o, X, Y, c0, z + 0.7);
      if (th > 1) set(o, X + 1, Y, c1, z + 0.7);
    }
  }
  // tiny glyph at a 3D point; rows of chars mapped through keys
  function glyph(o, V, p, rows, keys, ax, ay, flip) {
    var q = P3(o, V, p[0], p[1], p[2]);
    for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++) {
      var k = rows[r].charAt(flip ? rows[r].length - 1 - c : c);
      if (k === '.' || keys[k] == null) continue;
      set(o, q[0] - ax + c, q[1] - ay + r, keys[k], p[2] + 1.5);
    }
  }
  var LANTERN = ['.d.', 'ddd', 'dyd', 'dYd', 'ddd'];
  var LKEYS = { d: IRON[0], y: LAMP, Y: LAMP_HI };

  // ---------- boat models (data driven) ----------
  function view(name) {
    var d = { '+gy': [0, 1], '-gy': [0, -1], '+gx': [1, 0], '-gx': [-1, 0] }[name];
    return { name: name, dx: d[0], dy: d[1], nx: -d[1], ny: d[0] };
  }
  function hullOf(K) {
    var Hd = K.hull, L2 = Hd.L / 2, te = Hd.thick * 1.7, kIn = Hd.L / (Hd.L - 2 * te);
    function hwExact(u) {
      var a = Math.abs(u);
      if (u < 0 || Hd.blunt) return Hd.W / 2 * Math.sqrt(Math.max(0, 1 - Math.pow(a * 0.93, u < 0 ? Hd.stern : Hd.blunt)));
      return Hd.W / 2 * Math.pow(Math.max(0, 1 - Math.pow(a, 2.2)), 0.6);
    }
    var TB = Hd._tb;
    if (!TB) { TB = Hd._tb = new Float32Array(513); for (var i = 0; i <= 512; i++) TB[i] = hwExact(i / 256 - 1); }
    function hw0(s) {
      var u = s / L2; if (u >= 1 || u <= -1) return -1;
      var f = (u + 1) * 256, i = f | 0; return TB[i] + (TB[i + 1] - TB[i]) * (f - i);
    }
    function sheer(s) { var u = s / L2; return Hd.H + Hd.sheer * u * u * (u > 0 ? 1 : 0.55); }
    function flare(z) { return 0.78 + 0.22 * Math.min(1, Math.max(0, z / Hd.H)); }
    function inner(s, z) { var hi = hw0(s * kIn); return hi > 0 ? hi * flare(z) - Hd.thick : -1; }
    return { hw0: hw0, sheer: sheer, flare: flare, inner: inner, test: function (s, w, z) {
      if (z < 0) return 0;
      var Hs = sheer(s); if (z > Hs) return 0;
      var hw = hw0(s); if (hw < 0) return 0;
      var f = flare(z), aw = Math.abs(w); hw *= f;
      if (aw > hw) return 0;
      var hi = inner(s, z);
      if (aw < hi) {
        if (z > Hd.floor) return 0;
        return hit('floor', 0, 0, s, w, null);
      }
      var dh = (hw0(s + 0.03) - hw0(s - 0.03)) / 0.06 * f, sg = w < 0 ? -1 : 1;
      if (hi > 0 && aw < (hw + hi) / 2 && z > Hd.floor) return hit('inner', dh * sg, -sg, s, z, null);
      return hit('hull', -dh, sg, s, z, null);
    } };
  }
  function personTest(p, s, w, z, lean) {
    var dz = z - p.z, ls = p.s + lean, base = p.stand ? -6 : 0;
    if (dz < base || dz > 26) return 0;
    if (p.stand && dz < 0) {                                        // legs
      var lw = Math.abs(Math.abs(w - p.w) - 0.1);
      if (lw < 0.075 && Math.abs(s - ls * 0.6 - p.s * 0.4) < 0.08) return hit('legs', 0, w - p.w, 0, 0, null);
      return 0;
    }
    var k = 1 - 0.22 * Math.min(1, dz / 9), dsT = s - ls * Math.min(1, dz / 9) - p.s * (1 - Math.min(1, dz / 9));
    if (dz <= 9) {
      var rs = 0.16 * k, rw = 0.22 * k, ds = dsT, dw = w - p.w;
      if (ds * ds / (rs * rs) + dw * dw / (rw * rw) <= 1) return hit('coat', ds / (rs * rs), dw / (rw * rw), dz, 0, null);
    }
    var hs = s - ls - (ls - p.s) * 0.2, hw = w - p.w, hz = dz - 14.2, hr = 0.255;
    var e = (hs * hs + hw * hw) / (hr * hr) + hz * hz / 27;
    if (e <= 1) {
      var front = hs * p.face / hr;
      return hit(front > 0.12 && hz < 2.2 && hz > -4.6 ? 'skin' : 'hair', hs, hw, hz, 0, null);
    }
    var hat = p.look.hat, r2 = hs * hs + hw * hw;
    if (hat === 'brim') {
      if (hz > 2.6 && hz < 3.6 && r2 < 0.1) return hit('hat', hs, hw, 0, 0, null);
      if (hz >= 3.6 && hz < 6.5 && r2 < 0.04 * (1 - (hz - 3.6) / 8)) return hit('hat', hs, hw, 0, 0, null);
    } else if (hat === 'cap') {
      if (hz > 3 && hz < 6.5 && r2 < 0.05) return hit('hat', hs, hw, 0, 0, null);
      if (hz > 3 && hz < 4.2 && hs * p.face > 0 && hs * p.face < 0.34 && Math.abs(hw) < 0.16) return hit('hat', 0, 0, 0, 0, null);
    } else if (hat === 'witch') {
      if (hz > 2.4 && hz < 3.6 && r2 < 0.18) return hit('hat', 0, 0, 0, 0, null);
      var rr = 0.2 * (1 - (hz - 3.6) / 13);
      if (hz >= 3.6 && hz < 16.6 && r2 < rr * rr) return hit('hat', hs, hw, 0, 0, null);
    }
    return 0;
  }
  function boxTest(c, s, w, z, key) {
    var ds = s - c.s, dw = w - c.w, dz = z - c.z;
    if (dz < 0 || dz > c.h || Math.abs(ds) > c.a || Math.abs(dw) > c.a) return 0;
    var top = dz > c.h - 1;
    return hit(key, Math.abs(ds) > Math.abs(dw) ? ds : 0, Math.abs(ds) > Math.abs(dw) ? 0 : dw, ds, dz, top);
  }
  function makeModel(K, frame, variant) {
    var hull = hullOf(K), Hd = K.hull, crew = variant === 'moored' ? [] : (K.crew || []), cargo = K.cargo || [], rig = K.rig, cn = K.canopy;
    var leans = crew.map(function (p) {
      if (p.act === 'row') return [0.07, 0, -0.06, 0.03][frame % 4] * p.face;
      if (p.act === 'pole') return [0.06, -0.04][frame % 2] * p.face;
      return 0;
    });
    var seats = (variant === 'moored' ? [0.1, -0.7] : K.seats) || [];
    return function (s, w, z) {
      var i, r;
      for (i = 0; i < crew.length; i++) if ((r = personTest(crew[i], s, w, z, leans[i]))) return r;
      for (i = 0; i < cargo.length; i++) {
        var c = cargo[i];
        if (c.t === 'crate' && (r = boxTest(c, s, w, z, 'crate'))) return r;
        if (c.t === 'apples' && (r = boxTest(c, s, w, z, z - c.z > c.h - 1.5 ? 'apple' : 'crate'))) return r;
        if (c.t === 'barrel') {
          var ds = s - c.s, dw = w - c.w, dz = z - c.z, rr = c.r * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, Math.max(0, dz / c.h))));
          if (dz >= 0 && dz <= c.h && ds * ds + dw * dw < rr * rr) return hit('barrel', ds, dw, dz, 0, dz > c.h - 1);
        }
        if (c.t === 'sack') {
          var e = ((s - c.s) * (s - c.s) + (w - c.w) * (w - c.w)) / (c.r * c.r) + (z - c.z - 2) * (z - c.z - 2) / 30;
          if (z >= c.z && e < 1) return hit('sack', s - c.s, w - c.w, 0, 0, null);
        }
      }
      if (rig) {                                                    // lug sail as a thin billowing sheet
        var f = rig.foot, y = rig.yard, zt = y[3] + (y[2] - y[3]) * (y[1] - s) / (y[1] - y[0]);
        if (z >= f[2] && z <= zt) {
          var fz = (z - f[2]) / (zt - f[2]), sa = f[0] + (y[0] - f[0]) * fz, sb = f[1] + (y[1] - f[1]) * fz;
          if (s > sa && s < sb) {
            var fs = (s - sa) / (sb - sa);
            var wc = function (ss) { var q = (ss - sa) / (sb - sa); return rig.bulge * Math.sin(Math.PI * q) * (0.4 + 0.6 * fz) + 0.035 * q * q * Math.sin(q * 9 + frame * 2.1); };
            var w0 = wc(s);
            if (Math.abs(w - w0) < 0.065) return hit('sail', -(wc(s + 0.02) - wc(s - 0.02)) / 0.04, 1, fs, fz, false);
          }
        }
      }
      if (cn) {                                                     // canopy: ridged roof with a scalloped valance
        var cc = (cn.s0 + cn.s1) / 2, ch = (cn.s1 - cn.s0) / 2, sc = s - cc, as = Math.abs(sc), aw = Math.abs(w);
        if (as <= ch && aw <= cn.w) {
          var roofTop = cn.z + 2 + cn.roof * (1 - aw / cn.w);
          if (z <= roofTop && z >= roofTop - 1.6) return hit('canopy', 0, w < 0 ? -0.6 : 0.6, s, aw, z > roofTop - 1);
          var vb = cn.z - 1.8 + 1.6 * Math.abs(Math.sin((aw > cn.w - 0.07 ? s : w) * 13));
          if ((aw > cn.w - 0.07 || as > ch - 0.07) && z >= vb && z < roofTop - 1.6)
            return hit('valance', as > ch - 0.07 ? (sc < 0 ? -1 : 1) : 0, aw > cn.w - 0.07 ? (w < 0 ? -1 : 1) : 0, s + w, z - vb, null);
        }
      }
      for (i = 0; i < seats.length; i++) {
        if (Math.abs(s - seats[i]) < 0.09 && z > Hd.floor && z <= Hd.H - 3 && Math.abs(w) < hull.inner(s, z) + 0.02)
          return hit('seat', 0, 0, s, w, null);
      }
      return hull.test(s, w, z);
    };
  }
  function makePaint(K) {
    var Hd = K.hull, P = PAL[Hd.paint], ST = PAL[Hd.stripe], RIM = PAL[Hd.rim], hull = hullOf(K);
    return function (pal, h) {
      var x = h.x, y = h.y, v;
      switch (pal) {
        case 'hull':
          if (h.top) return tone(RIM, 1.2, x, y);
          var Hs = hull.sheer(h.s), dz = Hs - h.z;
          if (h.z < 1.2) return mix(tone(P, h.lit * 0.8 - 0.4, x, y), WATER, 0.35);
          if (dz < 1.4) return tone(RIM, h.lit * 0.9 + 0.3, x, y);
          if (dz >= 2 && dz < 3.6) return tone(ST, h.lit * 0.9 + 0.1, x, y);
          v = h.lit * 0.9 + ((Math.floor(h.z) % 3) === 0 ? -0.35 : 0.05);
          return tone(P, v, x, y);
        case 'inner': return tone(PAL.wood, h.top ? 1 : -0.3 + h.lit * 0.3, x, y);
        case 'floor': return (Math.floor((h.s + 3) * 7) % 2) ? WOOD[1] : WOOD[2];
        case 'seat': return tone(PAL.wood, h.top ? 0.9 : -0.2, x, y);
        case 'crate':
          if (h.top) return ((x + y) % 5 === 0) ? WOOD[2] : WOOD[4];
          return (Math.floor(h.v) % 3 === 0) ? WOOD[1] : tone(PAL.wood, h.lit * 0.9, x, y);
        case 'apple': return h2(x, y) < 0.5 ? PAL.apple[2] : (h2(x + 3, y) < 0.5 ? PAL.apple[3] : PAL.apple[1]);
        case 'barrel':
          if (h.top) return tone(PAL.wood, 1.1, x, y);
          if (h.u === 1 || h.u === 6 || Math.abs(h.u - 1.5) < 0.6 || Math.abs(h.u - 6.5) < 0.6) return tone(IRON, h.lit * 0.6 + 0.2, x, y);
          return tone(PAL.wood, h.lit * 0.9 + 0.1, x, y);
        case 'sack': return tone(PAL.sack, h.lit * 0.9 + (h.top ? 0.5 : 0), x, y);
        case 'sail':
          var stripe = (Math.floor(h.v * 6) % 2 === 1) && h.v > 0.12, edge = h.u < 0.05 || h.u > 0.95 || h.v < 0.05 || h.v > 0.95;
          var T = stripe ? PAL[K.rig.stripe] : PAL[K.rig.cloth];
          if (edge) return tone(PAL.straw, h.lit * 0.8, x, y);
          return tone(T, h.lit * 1.1 + 0.25, x, y);
        case 'canopy': return tone(Math.floor((h.u + 3) * 5.3) % 2 ? PAL[K.canopy.a] : PAL[K.canopy.b], h.top ? 0.6 + h.lit * 0.4 : -0.4, x, y);
        case 'valance': return h.v < 1 ? GOLD[2] : tone(Math.floor((h.u + 3) * 5.3) % 2 ? PAL[K.canopy.a] : PAL[K.canopy.b], h.lit * 0.9, x, y);
        case 'legs': return tone(PAL.tar, h.lit, x, y);
      }
      return null;
    };
  }
  function crewPaint(K, base) {
    return function (pal, h) {
      if (pal === 'coat' || pal === 'skin' || pal === 'hair' || pal === 'hat') {
        var p = CUR_P || {}, lk = p.look || {}, T = PAL[pal === 'coat' ? lk.coat : pal === 'skin' ? lk.skin : pal === 'hair' ? lk.hair : lk.hatC] || PAL.cream;
        return tone(T, h.top ? 0.9 : h.lit * 0.95 + (pal === 'skin' ? 0.35 : 0.1), h.x, h.y);
      }
      return base(pal, h);
    };
  }
  var CUR_P = null;

  // canvas box for a view: project the boat's bounding box
  function boatBox(K, V, mirror) {
    var L = K.hull.L / 2 + 0.6, W = K.hull.W / 2 + (K.oars ? K.oars.len + 0.2 : 0.75), zt = (K.rig ? K.rig.top + 4 : K.canopy ? 36 : 32);
    var xs = [], ys = [];
    [[-L, -W], [L, -W], [L, W], [-L, W]].forEach(function (c) {
      var gx = c[0] * V.dx + c[1] * V.nx, gy = c[0] * V.dy + c[1] * V.ny;
      xs.push((gx - gy) * 16); ys.push((gx + gy) * 8 - (mirror ? -zt : zt), (gx + gy) * 8 + 2);
    });
    var x0 = Math.floor(Math.min.apply(0, xs)) - 3, x1 = Math.ceil(Math.max.apply(0, xs)) + 3;
    var y0 = Math.floor(Math.min.apply(0, ys)) - 3, y1 = Math.ceil(Math.max.apply(0, ys)) + 3;
    var mL = K.hull.L / 2 + 0.03, mW = Math.max(K.hull.W / 2, K.canopy ? K.canopy.w : 0) + 0.03;   // voxel parts only
    var ax = Math.abs(V.dx) ? mL : mW, ay = Math.abs(V.dx) ? mW : mL;
    var zm = K.rig ? K.rig.top : K.canopy ? K.canopy.z + K.canopy.roof + 3 : 0;
    (K.crew || []).forEach(function (p) { zm = Math.max(zm, p.z + (p.look && p.look.hat === 'witch' ? 32 : 24)); });
    return { w: x1 - x0, h: y1 - y0, ox: -x0, oy: -y0, B: { x0: -ax, x1: ax, y0: -ay, y1: ay }, zt: zt, zm: Math.max(zm, K.hull.H + K.hull.sheer + 1) };
  }
  function crewPaintFor(K, base) {
    // pick the crew member whose volume was hit (by nearest seat position) so each one keeps its palette
    var crew = K.crew || [], fn = crewPaint(K, base);
    return function (pal, h) {
      if (pal === 'coat' || pal === 'skin' || pal === 'hair' || pal === 'hat' || pal === 'legs') {
        var best = null, bd = 1e9;
        for (var i = 0; i < crew.length; i++) { var d = Math.abs(h.s - crew[i].s) + Math.abs(h.w - crew[i].w) * 0.5; if (d < bd) { bd = d; best = crew[i]; } }
        CUR_P = best ? { look: typeof best.look === 'string' ? LOOKS[best.look] : best.look } : null;
      }
      return fn(pal, h);
    };
  }
  function resolveLooks(K) { (K.crew || []).forEach(function (p) { if (typeof p.look === 'string') p.lookName = p.look; p.look = LOOKS[p.lookName] || p.look; }); }

  // overlays: oars, mast, rigging, tiller, poles, bunting, lanterns, faces
  function overlays(o, K, V, frame, variant) {
    var Hd = K.hull, hull = hullOf(K), crew = variant === 'moored' ? [] : (K.crew || []), i;
    var WD2 = [WOOD[3], WOOD[1]], WDL = [WOOD[4], WOOD[2]];
    if (variant === 'moored') {                                     // oars shipped along the thwarts, rope coil at the bow
      [-1, 1].forEach(function (sg) { line3(o, V, [-0.55, sg * 0.18, Hd.H - 2], [0.7, sg * 0.2, Hd.H - 2.5], WDL, 2); });
      for (i = 0; i < 10; i++) { var an = i * 0.7; line3(o, V, [0.6 + Math.cos(an) * 0.07, Math.sin(an) * 0.07, Hd.floor + 1], [0.6 + Math.cos(an + 0.7) * 0.07, Math.sin(an + 0.7) * 0.07, Hd.floor + 1.2], ROPE[1], 1); }
    }
    if (K.oars && variant !== 'moored') {
      var A = [[0.5, 0.5], [0, -0.3], [-0.5, 1], [0, 6]][frame % 4], al = A[0], zb = A[1], ps = K.oars.s;
      [-1, 1].forEach(function (sg) {
        var hw = hull.hw0(ps) * hull.flare(Hd.H), piv = [ps, sg * hw, Hd.H + 1];
        var dir = [Math.sin(al), sg * Math.cos(al)], len = K.oars.len;
        var tip = [ps + dir[0] * len, piv[1] + dir[1] * len, zb], hnd = [ps - dir[0] * 0.3, piv[1] - dir[1] * 0.3, Hd.H + 3 + (Hd.H + 1 - zb) * 0.26];
        var bl = [ps + dir[0] * len * 0.7, piv[1] + dir[1] * len * 0.7, Hd.H + 1 + (zb - Hd.H - 1) * 0.7];
        line3(o, V, hnd, bl, WD2, 1); line3(o, V, bl, tip, WDL, 2);
        if (zb <= 0.6) for (var k = 0; k < 5; k++) set(o, P3(o, V, tip[0], tip[1], 0)[0] + (k - 2) * 2 + (frame & 1), P3(o, V, tip[0], tip[1], 0)[1] - (k & 1), 0xe8f6fb, 0.8);
        crew.forEach(function (p) {                                   // arms of the rower to the handle
          if (p.act !== 'row') return;
          var ln = [0.07, 0, -0.06, 0.03][frame % 4] * p.face, sh = [p.s + ln * 0.9, sg * 0.17, p.z + 8];
          line3(o, V, sh, hnd, [PAL[p.look.coat][2], PAL[p.look.coat][1]], 2); set(o, P3(o, V, hnd[0], hnd[1], hnd[2])[0], P3(o, V, hnd[0], hnd[1], hnd[2])[1], PAL[p.look.skin][2], hnd[2] + 1);
        });
      });
    }
    if (K.rig) {
      var rg = K.rig, mt = [rg.mast, 0, rg.top], f = rg.foot, y = rg.yard;
      line3(o, V, [rg.mast, 0, Hd.floor], mt, WD2, 2);
      line3(o, V, [f[0], 0.02, f[2]], [f[1], 0.02, f[2]], [WOOD[2], WOOD[1]], 2);
      line3(o, V, [y[0], 0.05, y[2]], [y[1], 0.05, y[3]], [WOOD[2], WOOD[1]], 2);
      line3(o, V, mt, [Hd.L / 2 - 0.05, 0, Hd.H + Hd.sheer], ROPE[0], 1);
      line3(o, V, mt, [-Hd.L / 2 + 0.08, 0.3, Hd.H], ROPE[0], 1); line3(o, V, mt, [-Hd.L / 2 + 0.08, -0.3, Hd.H], ROPE[0], 1);
      var q = P3(o, V, mt[0], 0, mt[2] + 1), fl = (V.dx - V.dy) > 0 ? -1 : 1;   // pennant streams aft
      for (i = 0; i < 9; i++) { var wv = Math.round(Math.sin(i * 0.9 + frame * 2) * 0.8); set(o, q[0] + fl * i, q[1] + wv - (i < 7 ? 1 : 0), rg.pennant, mt[2] + 2); if (i < 6) set(o, q[0] + fl * i, q[1] + wv, mix(rg.pennant, 0xffffff, 0.3), mt[2] + 2); }
      set(o, q[0], q[1] - 2, GOLD[2], mt[2] + 3);
    }
    if (K.tiller && variant !== 'moored') line3(o, V, K.tiller.from, K.tiller.to, WDL, 1);
    if (K.flag) {
      var fq = P3(o, V, K.flag.s, 0, K.flag.z);
      line3(o, V, [K.flag.s, 0, Hd.H], [K.flag.s, 0, K.flag.z], WD2, 1);
      for (i = 0; i < 6; i++) for (var j = 0; j < 4 - (i >> 1); j++) set(o, fq[0] + 1 + i, fq[1] + j + (frame && i > 2 ? 1 : 0), i < 2 ? mix(K.flag.col, 0xffffff, 0.25) : K.flag.col, K.flag.z + 1);
    }
    crew.forEach(function (p) {
      if (p.act === 'pole') {
        var hd = [p.s + 0.12 * p.face, 0.18, p.z + 14], ft = frame % 2 ? [p.s - 0.75 * p.face, 0.32, 0] : [p.s - 0.45 * p.face, 0.38, 0];
        var top = [hd[0] + (hd[0] - ft[0]) * 0.35, hd[1] + (hd[1] - ft[1]) * 0.35, hd[2] + (hd[2] - ft[2]) * 0.35];
        line3(o, V, ft, top, WDL, 1);
        line3(o, V, [p.s, 0.17, p.z + 8], hd, PAL[p.look.coat][2], 2);
      }
      if (p.act === 'wave') {
        var up = frame % 2, sh2 = [p.s, -0.18, p.z + 8], hand = up ? [p.s + 0.05, -0.36, p.z + 17] : [p.s + 0.1, -0.4, p.z + 13];
        line3(o, V, sh2, hand, PAL[p.look.coat][2], 2);
        var hq = P3(o, V, hand[0], hand[1], hand[2]); set(o, hq[0], hq[1], PAL[p.look.skin][2], hand[2] + 1); set(o, hq[0] + 1, hq[1], PAL[p.look.skin][2], hand[2] + 1);
      }
      if (p.act === 'tiller' && K.tiller) line3(o, V, [p.s, 0.17, p.z + 7], K.tiller.to, PAL[p.look.coat][2], 2);
      // eyes and a blush on the side of the face that points at the viewer
      var lean = p.act === 'row' ? [0.07, 0, -0.06, 0.03][frame % 4] * p.face : p.act === 'pole' ? [0.06, -0.04][frame % 2] * p.face : 0;
      var hs = p.s + lean * 1.2;
      [-1, 1].forEach(function (sg) {
        var e = [hs + p.face * 0.24, p.w + sg * 0.09, p.z + 14.4], eq = P3(o, V, e[0], e[1], e[2]), ii = Math.floor(eq[1]) * o.w + Math.floor(eq[0]);
        if (ii >= 0 && ii < o.zb.length && e[2] + 2.5 >= o.zb[ii]) { set(o, eq[0], eq[1], 0x2b1c30, e[2] + 3); set(o, eq[0], eq[1] - 1, 0x2b1c30, e[2] + 3); set(o, eq[0], eq[1] + 2, 0xf09a9a, e[2] + 3); }
      });
    });
    if (K.canopy) {
      var cn = K.canopy;
      [[cn.s1 - 0.04, cn.w - 0.04], [cn.s1 - 0.04, -cn.w + 0.04], [cn.s0 + 0.04, cn.w - 0.04], [cn.s0 + 0.04, -cn.w + 0.04]].forEach(function (c) {
        line3(o, V, [c[0], c[1], Hd.floor], [c[0], c[1], cn.z], [GOLD[2], GOLD[1]], 2);
      });
    }
    (K.bunting || []).forEach(function (bt, bi) {
      var a = bt[0], b = bt[1], n = 9;
      for (i = 0; i <= n; i++) {
        var t = i / n, sag = Math.sin(Math.PI * t) * 3, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag];
        var t2 = (i + 1) / n, p2 = [a[0] + (b[0] - a[0]) * t2, a[1] + (b[1] - a[1]) * t2, a[2] + (b[2] - a[2]) * t2 - Math.sin(Math.PI * t2) * 3];
        if (i < n) line3(o, V, p, p2, ROPE[2], 1);
        if (i === 0 || i === n) continue;
        var q = P3(o, V, p[0], p[1], p[2]), c = FLAGS[(i + bi * 3) % FLAGS.length], fx = (frame + i) % 2;
        for (var r = 1; r <= 4; r++) for (var k = -(3 - r >> 1); k <= (4 - r >> 1); k++) set(o, q[0] + k + (r > 2 ? fx : 0), q[1] + r, r === 1 ? mix(c, 0xffffff, 0.25) : c, p[2] + 0.5);
      }
    });
    (K.paper || []).forEach(function (pp, k) {
      line3(o, V, [pp[0], pp[1], pp[2] + 3], [pp[0], pp[1], (K.canopy ? K.canopy.z + 2 : pp[2] + 6)], IRON[1], 1);
      glyph(o, V, pp, ['.r.', 'rRr', 'yYy', 'rRr', '.r.'], { r: k ? 0xe0483e : 0xf08a3c, R: k ? 0xf08a7a : 0xffc070, y: LAMP, Y: LAMP_HI }, 1, 2);
    });
    if (variant !== 'moored') (K.lamps || []).forEach(function (lp) {
      line3(o, V, [lp.s, lp.w, lp.z - lp.pole - 2], [lp.s, lp.w, lp.z + 3], [IRON[2], IRON[1]], 1);
      glyph(o, V, [lp.s, lp.w, lp.z], LANTERN, LKEYS, 1, 2);
    });
    // bow foam
    var bs = Hd.L / 2 - 0.02, fq2 = P3(o, V, bs, 0, 0);
    if (variant !== 'moored') for (i = 0; i < 7; i++) set(o, fq2[0] + (i - 3) * 2 + (frame & 1), fq2[1] + 1 - (i & 1), i & 1 ? 0xffffff : 0xcdeef8, 0.2);
  }

  function renderBoat(K, vname, frame, variant) {
    var V = view(vname), bx = boatBox(K, V, false), o = Buf(bx.w, bx.h, bx.ox, bx.oy);
    var model = makeModel(K, frame, variant), paint = crewPaintFor(K, makePaint(K));
    cast(o, V, model, paint, bx.zm, 0, bx.B, null);
    finish(o, null, 3.5);
    overlays(o, K, V, frame, variant);
    return finish(o, OUT, null);
  }
  function renderBoatRefl(K, vname, variant) {
    var V = view(vname), bx = boatBox(K, V, true), o = Buf(bx.w, bx.h, bx.ox, bx.oy);
    var model = makeModel(K, 0, variant || null), paint = crewPaintFor(K, makePaint(K));
    cast(o, V, model, function (pal, h) {
      var c = paint(pal, h); if (c == null || c < 0) return c;
      return mix(c, h.y & 1 ? 0x1d3f68 : WATER, 0.55);
    }, 0, -bx.zm, bx.B, 0);
    for (var i = 0; i < o.px.length; i++) if ((o.px[i] >>> 24) && ((i / o.w | 0) & 1)) o.px[i] = (o.px[i] & 0x00ffffff | 0x88000000) >>> 0;
    return finish(o, null, null);
  }

  // ---------- the dock ----------
  // Ground-plane grid coords, deck top z = 0, water at z = -14. Regions: main deck over the two logic cells,
  // a narrow pier beyond the grid, and a T-head. The fishing water off dock-fish (gx 39.5-41.5, gy 14.5-15.5) stays open.
  var DK = {
    regions: [{ x0: 37.5, x1: 39.55, y0: 13.5, y1: 15.5, run: 'x' }, { x0: 39.55, x1: 42.05, y0: 13.6, y1: 14.5, run: 'x' },
              { x0: 42.05, x1: 43.35, y0: 12.2, y1: 15.8, run: 'y' }],
    piles: [[37.62, 15.42, 6, 1], [38.55, 15.44, 0], [39.45, 15.42, 6, 1], [38.0, 13.56, 40], [39.0, 13.6, 8], [40.0, 13.66, 8], [41.0, 13.66, 8],
            [39.95, 14.44, 3], [40.95, 14.44, 8], [41.95, 14.44, 0], [42.15, 12.28, 8], [43.27, 12.28, 40], [43.27, 14.0, 8],
            [43.27, 15.72, 8], [42.15, 15.72, 8], [42.7, 15.72, 0], [42.7, 12.28, 0], [38.55, 13.56, 0]],
    ropes: [[[38.0, 13.56, 8], [39.0, 13.6, 7]], [[39.0, 13.6, 7], [40.0, 13.66, 7]], [[40.0, 13.66, 7], [41.0, 13.66, 7]],
            [[40.95, 14.44, 7], [42.15, 15.72, 7]], [[42.15, 12.28, 7], [43.27, 12.28, 8]], [[43.27, 12.28, 8], [43.27, 14.0, 7]],
            [[43.27, 14.0, 7], [43.27, 15.72, 7]], [[43.27, 15.72, 7], [42.15, 15.72, 7]], [[41.0, 13.66, 7], [42.15, 12.28, 7]]],
    frontRopes: [[[37.62, 15.42, 5], [39.45, 15.42, 5]]],
    cleats: [[39.25, 15.33, 'x'], [41.4, 14.36, 'x'], [42.6, 15.62, 'x'], [42.6, 12.4, 'x'], [40.5, 13.72, 'x'], [43.18, 15.4, 'y']],
    lamps: [{ post: [38.0, 13.56], at: [38.0, 13.9, 33], overDeck: true }, { post: [43.27, 12.28], at: [43.62, 12.28, 33] }],
    barrels: [[42.42, 12.62, 0.14, 9], [42.4, 12.98, 0.12, 7]], crates: [[42.88, 12.66, 0.2, 8], [42.86, 12.66, 0.14, 14, 8]],
    coil: [42.5, 15.25], trap: [42.95, 15.3], bucket: [39.32, 15.12],
    moored: [{ kind: 'rowboat', gx: 42.35, gy: 16.48, view: '-gx', cleat: [42.6, 15.62], depth: null },
             { kind: 'rowboat', gx: 43.98, gy: 16.15, view: '-gy', cleat: [43.18, 15.4], depth: null }],
    o: { gx: 40, gy: 14 }, box: [37.3, 43.8, 11.9, 16.1], key: 'hb-dock', back: [37, 13, 7], front: [39.5, 15.5, 3],
    faces: [[37.62, 39.45, 15.46, 'x'], [39.95, 41.95, 14.46, 'x'], [42.15, 43.27, 15.74, 'x'], [12.28, 15.72, 43.29, 'y']],
    isFront: function (px, py) { return py > 15.3 && px < 39.6; },
    deco: function (o, rel) {                                         // life ring on the first lamp post, a fish sign on the T-head post, a gull on a bollard
      glyph(o, DV, rel([38.0, 13.66, 17]), ['..rww..', '.r...w.', 'w.....r', 'w.....r', '.r...w.', '..wrr..'], { r: 0xe0483e, w: 0xfdfaf2 }, 3, 3);
      glyph(o, DV, rel([43.27, 12.45, 24]), ['dddddddd', 'dbbbbbbd', 'dbYbbb.b', 'dbbbbbbd', 'dddddddd'], { d: WOOD[0], b: WOOD[3], Y: 0x6fb0d8 }, 4, 2);
      glyph(o, DV, rel([43.27, 12.45, 24]), ['.', '.', '..ss.s', '.sssss', '..ss.s'], { s: 0x6fb0d8 }, 2, 2);
      glyph(o, DV, rel([43.27, 14.0, 9.5]), ['...ww..', '..wwwk.', 'gwwwwwo', '.ggwww.', '..y.y..'], { w: 0xfdfaf2, g: 0xa8b0c0, k: 0x2b1c30, o: 0xf0a030, y: 0xf0a030 }, 3, 4);
    }
  };
  // v9: the south fishing pier. Main deck over the two logic cells (gx 34-35, gy 28-29), a narrow boardwalk and a T-head facing the
  // south lane. Planks run along the pier. Boats berth on the outer face of the head (bow at gx 34.35, hull centre gy 33.15).
  var HERON = ['.....g', '....gg.', '...ggk', '...gy.', '..gg..', '..gg..', '.gg...', '.g.y..'];
  var FONT3 = { F: ['###', '#..', '##.', '#..', '#..'], I: ['###', '.#.', '.#.', '.#.', '###'], S: ['.##', '#..', '.#.', '..#', '##.'], H: ['#.#', '#.#', '###', '#.#', '#.#'] };
  function signRows(word) {
    var w = word.length * 4 + 3, rows = [], r, c, i;
    rows.push(new Array(w + 1).join('d'));
    for (r = 0; r < 7; r++) {
      var line = 'db';
      for (i = 0; i < word.length; i++) {
        var gl = FONT3[word.charAt(i)];
        for (c = 0; c < 3; c++) line += (r >= 1 && r <= 5 && gl[r - 1].charAt(c) === '#') ? 't' : 'b';
        line += 'b';
      }
      rows.push(line.slice(0, w - 1) + 'd');
    }
    rows.push(rows[0]);
    return rows;
  }
  var DK2 = {
    regions: [{ x0: 33.5, x1: 35.5, y0: 27.5, y1: 29.5, run: 'y' }, { x0: 33.5, x1: 34.5, y0: 29.5, y1: 31.0, run: 'y' },
              { x0: 32.2, x1: 35.8, y0: 31.0, y1: 32.2, run: 'x' }],
    piles: [[33.56, 28.0, 40], [33.56, 28.75, 8], [33.56, 29.44, 8], [35.44, 28.1, 6, 1], [35.44, 28.8, 0], [35.44, 29.44, 8],
            [33.56, 30.25, 8], [33.56, 30.95, 8], [34.44, 30.25, 8], [34.44, 30.95, 3],
            [32.34, 31.1, 8], [32.34, 32.1, 8], [33.2, 32.12, 8], [34.0, 32.12, 0], [34.85, 32.12, 8], [35.7, 32.12, 8], [35.7, 31.1, 40]],
    ropes: [[[33.56, 28.0, 8], [33.56, 28.75, 7]], [[33.56, 28.75, 7], [33.56, 29.44, 7]], [[33.56, 29.44, 7], [33.56, 30.25, 7]],
            [[33.56, 30.25, 7], [33.56, 30.95, 7]], [[33.56, 30.95, 7], [32.34, 31.1, 7]], [[32.34, 31.1, 8], [32.34, 32.1, 7]],
            [[32.34, 32.1, 7], [33.2, 32.12, 7]], [[34.44, 30.25, 7], [35.7, 31.1, 7]], [[35.7, 31.1, 8], [35.7, 32.12, 7]],
            [[35.7, 32.12, 7], [34.85, 32.12, 7]]],
    frontRopes: [[[35.44, 28.1, 5], [35.44, 29.44, 5]]],
    cleats: [[35.38, 29.2, 'y'], [34.85, 32.06, 'x'], [33.2, 32.06, 'x'], [34.4, 31.2, 'x']],
    lamps: [{ post: [33.56, 28.0], at: [33.92, 28.0, 33], overDeck: true }, { post: [35.7, 31.1], at: [35.7, 31.46, 33] }],
    barrels: [[32.55, 31.4, 0.14, 9], [32.56, 31.78, 0.12, 7]], crates: [[33.12, 31.4, 0.2, 8], [33.1, 31.4, 0.14, 14, 8]],
    coil: [35.45, 31.72], trap: [35.02, 31.5], bucket: [35.32, 29.12],
    moored: [{ kind: 'rowboat', gx: 36.7, gy: 29.9, view: '-gy', cleat: [35.38, 29.2], depth: null }],
    o: { gx: 34, gy: 30 }, box: [32.0, 36.2, 27.4, 32.5], key: 'hb-pier2', back: [33, 27, 7], front: [35.5, 29.5, 3],
    faces: [[27.8, 29.4, 35.46, 'y'], [29.7, 30.95, 34.46, 'y'], [32.4, 35.65, 32.14, 'x'], [31.2, 32.1, 35.74, 'y']],
    isFront: function (px, py) { return px > 35.3 && py < 29.6; },
    egg: { gx: 34, gy: 30 },
    deco: function (o, rel) {                                         // "FISH" board on the lamp post, a heron on a pile, a bottle with a note on the boardwalk
      glyph(o, DV, rel([35.7, 31.1, 24]), signRows('FISH'), { d: WOOD[0], b: WOOD[3], t: WOOD[0] }, 10, 4);
      glyph(o, DV, rel([32.34, 31.1, 8]), HERON, { g: 0xa8b0c0, k: 0x2b1c30, y: 0xe9bb4c }, 3, 7);
      glyph(o, DV, rel([34.0, 30.0, 0]), ['.hhhh...', 'wgggggbn', '.gggg...'], { h: 0xcfeee0, g: 0x58a197, w: 0xfdfaf2, b: 0x3d7d7c, n: 0x96643a }, 4, 2);
    }
  };
  var PIERS = [DK, DK2];
  var BW = 0.23;
  function inReg(PR, gx, gy) {
    for (var i = 0; i < PR.regions.length; i++) {
      var r = PR.regions[i], bi = r.run === 'x' ? Math.floor((gx - r.x0) / BW) : Math.floor((gy - r.y0) / BW);
      var jag = (h2(bi, i * 7 + 3) - 0.5) * 0.06;                     // ragged board ends
      var y0 = r.y0 + (r.run === 'x' ? jag : 0), y1 = r.y1 + (r.run === 'x' ? -jag * 0.6 : 0), x0 = r.x0, x1 = r.x1 + (r.run === 'y' ? jag : 0);
      if (gx >= x0 && gx <= x1 && gy >= y0 && gy <= y1) return r;
    }
    return null;
  }
  function dockModel(PR, front) {
    var DK = PR, DOCK_O = PR.o, isFront = PR.isFront, BXS = PR.box;
    return function (s, w, z) {
      var gx = s + DOCK_O.gx, gy = w + DOCK_O.gy, i, d;
      if (gx < BXS[0] || gx > BXS[1] || gy < BXS[2] || gy > BXS[3]) return 0;
      for (i = 0; i < DK.piles.length; i++) {
        var p = DK.piles[i];
        if (!!front !== (isFront(p[0], p[1]) && z > 0)) continue;
        var dx = gx - p[0], dy = gy - p[1], r = p[2] >= 30 ? 0.085 : 0.075;
        if (z > p[2] + 1 || z < -WZ - 1) continue;
        if (z > p[2] - 1.5) r *= 0.82;
        if (dx * dx + dy * dy < r * r) return hit(p[2] >= 30 ? 'lpost' : 'pile', dx, dy, z, p[2], z > p[2]);
      }
      if (front) return 0;
      var reg = inReg(PR, gx, gy);
      if (reg && z <= 0 && z >= -3) {
        var bi = reg.run === 'x' ? Math.floor((gx - reg.x0) / BW) : Math.floor((gy - reg.y0) / BW);
        var along = reg.run === 'x' ? gy : gx, fr = reg.run === 'x' ? ((gx - reg.x0) / BW) % 1 : ((gy - reg.y0) / BW) % 1;
        var nx = 0, ny = 0;
        if (z < -0.5) { var ex = reg.x1 - gx, ey = reg.y1 - gy; if (ex < ey) nx = 1; else ny = 1; }
        HIT.fr = fr;
        return hit('deck', nx, ny, bi + DK.regions.indexOf(reg) * 50, along, z > -1 ? (fr < 0.11 ? 'seam' : true) : false);
      }
      // cross braces on the faces that look at the viewer
      var faces = PR.faces;
      for (i = 0; i < faces.length; i++) {
        var f = faces[i], a = f[3] === 'x' ? gx : gy, pl = f[3] === 'x' ? gy : gx;
        if (Math.abs(pl - f[2]) > 0.05 || a < f[0] || a > f[1] || z > -3 || z < -12) continue;
        var t = (a - f[0]) / (f[1] - f[0]), k = Math.floor(t * 2), tt = t * 2 - k, zl = -12 + 9 * (k % 2 ? 1 - tt : tt);
        if (Math.abs(z - zl) < 1.1) return hit('brace', f[3] === 'y' ? 1 : 0, f[3] === 'x' ? 1 : 0, a, z, false);
      }
      if (z > 0 && z < 16) {
        for (i = 0; i < DK.cleats.length; i++) {
          var c = DK.cleats[i], cu = c[2] === 'x' ? gx - c[0] : gy - c[1], cv = c[2] === 'x' ? gy - c[1] : gx - c[0];
          if (z < 2.2 && Math.abs(cv) < 0.035 && Math.abs(cu) < (z > 1.2 ? 0.1 : 0.04)) return hit('cleat', 0, cv, 0, 0, z > 1.2);
        }
        for (i = 0; i < DK.barrels.length; i++) {
          var b = DK.barrels[i], bx = gx - b[0], by = gy - b[1], rr = b[2] * (1 + 0.1 * Math.sin(Math.PI * z / b[3]));
          if (z <= b[3] && bx * bx + by * by < rr * rr) return hit('barrel', bx, by, z, b[3], z > b[3] - 1);
        }
        for (i = 0; i < DK.crates.length; i++) {
          var cr = DK.crates[i], z0 = cr[4] || 0;
          if (z >= z0 && z <= cr[3] && Math.abs(gx - cr[0]) < cr[2] && Math.abs(gy - cr[1]) < cr[2])
            return hit('crate', Math.abs(gx - cr[0]) > Math.abs(gy - cr[1]) ? 1 : 0, Math.abs(gx - cr[0]) > Math.abs(gy - cr[1]) ? 0 : 1, gx - cr[0], z - z0, z > cr[3] - 1);
        }
        var cdx = gx - DK.coil[0], cdy = gy - DK.coil[1], cd = Math.sqrt(cdx * cdx + cdy * cdy);
        if (z < 2.6 && cd > 0.05 && cd < 0.17) return hit('coil', cdx, cdy, cd, Math.atan2(cdy, cdx), z > 1.6);
        var tdx = gx - DK.trap[0], tdy = gy - DK.trap[1];
        if (Math.abs(tdy) < 0.2 && tdx * tdx * 300 + (z - 3) * (z - 3) < 9.5) return hit('trap', tdx, 0, tdy, z, null);
        var kx = gx - DK.bucket[0], ky = gy - DK.bucket[1];
        if (z < 4 && kx * kx + ky * ky < 0.0049) return hit('bucket', kx, ky, z, 0, z > 3);
      }
      return 0;
    };
  }
  function dockPaint(pal, h) {
    var x = h.x, y = h.y;
    switch (pal) {
      case 'deck':
        if (h.top === 'seam') return DECK[0];
        if (h.top) {
          var bi = h.u, al = h.v, fr = h.fr, wth = h2(bi, 1);
          var base = wth < 0.22 ? 2 : wth > 0.9 ? 4 : 3;                  // weathered, ordinary and newer boards
          if (fr < 0.24) return base === 4 ? DECK[4] : mix(DECK[base], DECK[4], 0.55);   // lit bevel on each board
          if (fr > 0.9) return DECK[base - 1];
          var jo = Math.abs(al - Math.round(al));                         // nail pairs over the joists
          if (jo < 0.035 && (Math.abs(fr - 0.4) < 0.08 || Math.abs(fr - 0.72) < 0.08)) return DECK[0];
          if (h2(bi * 13 + Math.floor(al * 22), Math.floor(fr * 3)) < 0.1) return DECK[base - 1];   // grain dashes
          if (h2(bi * 7 + Math.floor(al * 3), 9) < 0.06 && Math.abs(fr - 0.55) < 0.2 && Math.abs((al * 3) % 1 - 0.5) < 0.12) return DECK[0];  // knot
          return DECK[base];
        }
        if (h.z > -1.5) return h.lit > 0 ? DECK[3] : DECK[2];
        return h.lit > 0 ? DECK[1] : DECK[0];
      case 'pile': case 'lpost':
        if (h.top) return h2(x, y) < 0.3 ? PILE[2] : PILE[3];
        var T = h.z < -WZ + 2 ? [0x2a3a3a, 0x34504c, 0x46685a, 0x5a7a68] : PILE;   // weed and wet wood at the waterline
        var lt = h.lit * 0.9 + (Math.floor(h.z) % 7 === 0 ? -0.4 : 0.1);
        return tone(T, lt, x, y);
      case 'brace': return tone(PILE, h.lit * 0.8 - 0.1, x, y);
      case 'cleat': return h.top ? IRON[2] : IRON[1];
      case 'barrel':
        if (h.top) return tone(PAL.wood, 1.1, x, y);
        var hz = h.u / h.v;
        if (Math.abs(hz - 0.2) < 0.06 || Math.abs(hz - 0.8) < 0.06) return tone(IRON, h.lit * 0.7 + 0.3, x, y);
        return tone(PAL.wood, h.lit * 0.9 + 0.1, x, y);
      case 'crate':
        if (h.top) return ((x + 2 * y) % 6 === 0) ? WOOD[2] : WOOD[4];
        return (Math.floor(h.v) % 4 === 3) ? WOOD[1] : tone(PAL.wood, h.lit * 0.9, x, y);
      case 'coil': return (Math.floor(h.u * 50 + h.v * 2) % 2) ? ROPE[1] : (h.top ? ROPE[2] : ROPE[0]);
      case 'trap': return ((x + y) % 3 === 0 || (x - y) % 3 === 0) ? WOOD[1] : PAL.straw[h.lit > 0 ? 2 : 1];
      case 'bucket':
        if (h.top) return h2(x, y) < 0.5 ? 0x9fd0e8 : 0xc8a8ff;   // water with a glint of fish
        return Math.floor(h.u) % 3 === 0 ? IRON[1] : tone(PAL.wood, h.lit, x, y);
    }
    return null;
  }
  function dockBox(PR, zt, zb) {
    var xs = [], ys = [], O = PR.o, q = PR.box;
    [[q[0], q[2]], [q[1], q[2]], [q[1], q[3]], [q[0], q[3]]].forEach(function (c) {
      var gx = c[0] - O.gx, gy = c[1] - O.gy; xs.push((gx - gy) * 16); ys.push((gx + gy) * 8 - zt, (gx + gy) * 8 - zb);
    });
    var x0 = Math.floor(Math.min.apply(0, xs)) - 4, x1 = Math.ceil(Math.max.apply(0, xs)) + 4, y0 = Math.floor(Math.min.apply(0, ys)) - 4, y1 = Math.ceil(Math.max.apply(0, ys)) + 4;
    return { w: x1 - x0, h: y1 - y0, ox: -x0, oy: -y0, B: { x0: q[0] - O.gx, x1: q[1] - O.gx, y0: q[2] - O.gy, y1: q[3] - O.gy } };
  }
  var DV = { dx: 1, dy: 0, nx: 0, ny: 1 };
  function dockRelFn(PR) { return function (p) { return [p[0] - PR.o.gx, p[1] - PR.o.gy, p[2]]; }; }
  function rope(o, a, b, sag, cols, dockRel) {
    var n = 14;
    for (var i = 0; i < n; i++) {
      var t0 = i / n, t1 = (i + 1) / n;
      var p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0, a[2] + (b[2] - a[2]) * t0 - Math.sin(Math.PI * t0) * sag];
      var p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1, a[2] + (b[2] - a[2]) * t1 - Math.sin(Math.PI * t1) * sag];
      line3(o, DV, dockRel(p0), dockRel(p1), i % 2 ? cols[0] : cols[1], 1);
    }
  }
  function renderDock(PR, front) {
    var DK = PR, DOCK_O = PR.o, dockRel = dockRelFn(PR), bx = dockBox(PR, 46, -WZ - 2), o = Buf(bx.w, bx.h, bx.ox, bx.oy);
    o.wz = -WZ;
    var M = dockModel(PR, front);
    cast(o, DV, M, dockPaint, 16, -WZ, bx.B, null);
    DK.piles.forEach(function (p) {                                   // tall lamp posts: march high only around them
      if (p[2] < 16) return;
      cast(o, DV, M, dockPaint, 46, 15, { x0: p[0] - DOCK_O.gx - 0.12, x1: p[0] - DOCK_O.gx + 0.12, y0: p[1] - DOCK_O.gy - 0.12, y1: p[1] - DOCK_O.gy + 0.12 }, null);
    });
    finish(o, null, front ? null : 2.5);
    if (front) {
      DK.frontRopes.forEach(function (r) { rope(o, r[0], r[1], 2, [ROPE[1], ROPE[0]], dockRel); });
      return finish(o, OUT, null);
    }
    DK.ropes.forEach(function (r) { rope(o, r[0], r[1], 2.2, [ROPE[1], ROPE[2]], dockRel); });
    DK.moored.forEach(function (m) {                                  // mooring lines to the cleats
      var V = view(m.view), bow = [m.gx + V.dx * 0.9, m.gy + V.dy * 0.9, -WZ + 8];
      rope(o, [m.cleat[0], m.cleat[1], 1.5], bow, 3, [ROPE[1], ROPE[0]], dockRel);
    });
    DK.lamps.forEach(function (l, i) {                                // iron arm and hanging lantern
      var top = [l.post[0], l.post[1], 40], arm = [l.at[0], l.at[1], 40];
      line3(o, DV, dockRel(top), dockRel(arm), [IRON[1], IRON[0]], 2);
      line3(o, DV, dockRel([l.post[0], l.post[1], 33]), dockRel([(l.post[0] + l.at[0]) / 2, (l.post[1] + l.at[1]) / 2, 40]), IRON[1], 1);
      line3(o, DV, dockRel(arm), dockRel([l.at[0], l.at[1], 37]), IRON[0], 1);
      glyph(o, DV, dockRel(l.at), ['.d.', 'ddd', 'dyd', 'yYy', 'dyd', 'ddd', '.d.'], LKEYS, 1, 3);
      glyph(o, DV, dockRel([l.post[0], l.post[1], 41.5]), ['.g.', 'ggg'], { g: GOLD[2] }, 1, 1);
    });
    if (PR.deco) PR.deco(o, dockRel);
    return finish(o, OUT, null);
  }
  function renderDockRefl(PR) {
    var DOCK_O = PR.o, bx = dockBox(PR, -WZ, -WZ * 2 - 18), o = Buf(bx.w, bx.h, bx.ox, bx.oy);
    o.wz = -1e9;
    cast(o, DV, dockModel(PR, false), function (pal, h) {
      var c = dockPaint(pal, h); if (c == null || c < 0) return c;
      return mix(c, h.y & 1 ? 0x1d3f68 : WATER, 0.6);
    }, -WZ, -WZ * 2 - 16, bx.B, -WZ);
    for (var y = 0; y < o.h; y++) for (var x = 0; x < o.w; x++) {   // soft shadow of the deck on the water
      var i = y * o.w + x;
      if (o.px[i] >>> 24) { if (y & 1) o.px[i] = (o.px[i] & 0x00ffffff | 0x99000000) >>> 0; continue; }
      var a = (x + 0.5 - o.ox) / 16, b = (y + 0.5 - o.oy - WZ) / 8, gx = (a + b) / 2 + DOCK_O.gx, gy = (b - a) / 2 + DOCK_O.gy;
      if (inReg(PR, gx - 0.12, gy - 0.22) || inReg(PR, gx - 0.05, gy - 0.1)) set(o, x, y, 0x14203a, null, 70 + (bay(x, y) > 0.5 ? 20 : 0));
    }
    return finish(o, null, null);
  }

  // ---------- Phaser side ----------
  var S = null;
  function texKey(scene, key, o) {
    if (!scene.textures.exists(key)) {
      scene.textures.addCanvas(key, o.c);
      safe('filter', function () { scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); });
    }
    return key;
  }
  function radialTex(scene, key, size, stops) {
    if (scene.textures.exists(key)) return key;
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    scene.textures.addCanvas(key, c);
    return key;
  }
  function rippleTex(scene) {
    if (scene.textures.exists('hb-ripple')) return 'hb-ripple';
    var o = Buf(18, 7, 9, 3);
    for (var a = 0; a < 64; a++) {
      var t = a / 64 * Math.PI * 2, x = 9 + Math.cos(t) * 8, y = 3.2 + Math.sin(t) * 2.6;
      if (Math.sin(t) < -0.2 && (a & 1)) continue;
      set(o, x, y, Math.sin(t) > 0.3 ? 0xffffff : 0xcdeef8, null, Math.sin(t) > 0 ? 220 : 120);
    }
    return texKey(scene, 'hb-ripple', finish(o, null, null));
  }
  function glowTex(scene) {
    radialTex(scene, 'gw-bulb', 64, [[0, 'rgba(255,244,210,1)'], [0.3, 'rgba(255,208,130,0.55)'], [1, 'rgba(255,180,90,0)']]);
    radialTex(scene, 'gw-pool', 256, [[0, 'rgba(255,196,120,0.62)'], [0.45, 'rgba(255,170,96,0.24)'], [1, 'rgba(255,150,80,0)']]);
    if (!scene.textures.exists('hb-streak')) {
      var c = document.createElement('canvas'); c.width = 16; c.height = 64;
      var g = c.getContext('2d');
      for (var y = 0; y < 64; y += 2) {
        var a = Math.pow(1 - y / 64, 1.4) * 0.8, w = 3 + 9 * (1 - y / 64) * (0.6 + 0.4 * Math.sin(y * 1.7));
        g.fillStyle = 'rgba(255,214,140,' + a.toFixed(3) + ')'; g.fillRect(8 - w / 2, y, w, 1);
      }
      scene.textures.addCanvas('hb-streak', c);
    }
  }
  var VIEWS = ['+gy', '-gy', '+gx', '-gx'];
  function buildView(scene, K, vn) {                               // all frames + reflection of one kind in one view
    var keys = S.built[K.id] = S.built[K.id] || {};
    if (keys[vn]) return;
    var k = [];
    for (var f = 0; f < K.frames; f++) k.push(texKey(scene, 'hb-' + K.id + vn + '-' + f, renderBoat(K, vn, f, null)));
    k.refl = texKey(scene, 'hb-' + K.id + vn + '-r', renderBoatRefl(K, vn));
    k.o = boatBox(K, view(vn), false); k.ro = boatBox(K, view(vn), true);
    keys[vn] = k;
  }
  function kindReady(K) { var b = S.built[K.id]; return !!b && VIEWS.every(function (v) { return b[v]; }); }
  function boatTextures(scene, K) {
    VIEWS.forEach(function (vn) { buildView(scene, K, vn); });
    return kindReady(K);
  }
  function kindById(id) { for (var i = 0; i < BOAT_KINDS.length; i++) if (BOAT_KINDS[i].id === id) return BOAT_KINDS[i]; return null; }
  function makeName() {
    for (var t = 0; t < 8; t++) {
      var r = Math.random(), n;
      if (r < 0.6) n = 'The ' + pick(NAMES_A) + ' ' + pick(NAMES_B);
      else if (r < 0.8) n = pick(NAMES_B) + "'s " + pick(['Folly', 'Pride', 'Luck', 'Dream', 'Promise']);
      else n = pick(['Lady', 'Queen', 'Princess', 'Old']) + ' ' + pick(['Marigold', 'Bramble', 'Clover', 'Moonbeam', 'Thistle', 'Heron']);
      if (!S || !S.boats.some(function (b) { return b.name === n; })) return n;
    }
    return n;
  }
  function lightAt(scene, size) {
    var bulb = scene.add.image(0, 0, 'gw-bulb').setBlendMode(BM('ADD')).setDepth(900101).setDisplaySize(size * 0.3, size * 0.3).setAlpha(0);
    var pool = scene.add.image(0, 0, 'gw-pool').setBlendMode(BM('ADD')).setDepth(900100).setDisplaySize(size, size * 0.56).setAlpha(0);
    var streak = scene.add.image(0, 0, 'hb-streak').setBlendMode(BM('ADD')).setDepth(900100).setOrigin(0.5, 0).setScale(2, 1.4).setAlpha(0);
    return { bulb: bulb, pool: pool, streak: streak, ph: Math.random() * 6.28 };
  }
  function placeLight(l, x, y, waterY, k, time, noStreak) {
    var fl = 0.93 + 0.07 * Math.sin(time * 0.009 + l.ph);
    l.bulb.setPosition(x, y).setAlpha((0.12 + 0.8 * k) * fl);
    l.pool.setPosition(x, waterY).setAlpha(0.75 * k * fl);
    l.streak.setPosition(x, waterY + 2).setAlpha(noStreak ? 0 : 0.5 * k * fl);
  }
  function destroyLight(l) { l.bulb.destroy(); l.pool.destroy(); l.streak.destroy(); }

  function buildDock(scene, PR) {
    var DK = PR, p = GW.iso(PR.o.gx, PR.o.gy), D = renderDock(PR, false), F = renderDock(PR, true), R = renderDockRefl(PR), k = PR.key;
    scene.add.image(p.x, p.y, texKey(scene, k + '-refl', R)).setOrigin(R.ox / R.w, R.oy / R.h).setScale(2).setDepth(-1040).setAlpha(0.8);
    scene.add.image(p.x, p.y, texKey(scene, k, D)).setOrigin(D.ox / D.w, D.oy / D.h).setScale(2).setDepth(GW.depth(PR.back[0], PR.back[1]) + PR.back[2]);
    scene.add.image(p.x, p.y, texKey(scene, k + '-front', F)).setOrigin(F.ox / F.w, F.oy / F.h).setScale(2).setDepth(GW.depth(PR.front[0], PR.front[1]) + PR.front[2]);
    var rk = rippleTex(scene);
    DK.piles.forEach(function (pl, i) {
      var q = GW.iso(pl[0], pl[1]);
      for (var j = 0; j < 2; j++) S.rings.push({ img: scene.add.image(q.x, q.y + WY + 1, rk).setScale(1.4).setDepth(-1032).setAlpha(0), ph: i * 0.37 + j * 0.5, x: q.x, y: q.y + WY + 1 });
    });
    DK.lamps.forEach(function (l) {
      var q = GW.iso(l.at[0], l.at[1]), w = GW.iso(l.at[0], l.at[1] + 0.3);
      S.dockLights.push({ l: lightAt(scene, 300), x: q.x, y: q.y - l.at[2] * 2 + 2, wy: l.overDeck ? q.y + 6 : w.y + WY, deck: !!l.overDeck });
    });
    DK.moored.forEach(function (m, i) {
      var K = kindById(m.kind), V = view(m.view), key = k + '-' + K.id + '-moored' + m.view, bx = boatBox(K, V, false);
      texKey(scene, key, renderBoat(K, m.view, 0, 'moored'));
      var rkey = texKey(scene, key + '-r', renderBoatRefl(K, m.view, 'moored')), q = GW.iso(m.gx, m.gy);
      var img = scene.add.image(q.x, q.y + WY, key).setOrigin(bx.ox / bx.w, bx.oy / bx.h).setScale(2).setDepth(m.depth != null ? m.depth : GW.depth(m.gx, m.gy) + 2);
      var rf = null;
      if (rkey) { var rb = boatBox(K, V, true); rf = scene.add.image(q.x, q.y + WY, rkey).setOrigin(rb.ox / rb.w, rb.oy / rb.h).setScale(2).setDepth(-1039).setAlpha(0.5); }
      S.moored.push({ img: img, refl: rf, y: q.y + WY, ph: i * 2.1 + (PR === DK2 ? 1.3 : 0) });
      if (PR.key === 'hb-dock' && i === 0) safe('row-north', function () { rowNorth(scene, img); });   // v24: this rowboat goes upstream to Griffinwood Quay
    });
  }

  // v24: tap the first rowboat at the east dock to row upstream to Griffinwood Quay (GW.North, js/northvillage.js)
  function rowNorth(scene, img) {
    var tag = null, tip = null;
    function ok() { return !!(GW.North && typeof GW.North.enter === 'function' && (typeof GW.North.ready !== 'function' || GW.North.ready())); }
    function inRoom() { return !!(GW.Interior && typeof GW.Interior.isOpen === 'function' && GW.Interior.isOpen()); }
    function clearTag() { if (tag) { try { tag.destroy(); } catch (e) { /* gone */ } tag = null; } }
    try { img.setInteractive({ pixelPerfect: true, alphaTolerance: 1, useHandCursor: true }); } catch (e) { img.setInteractive({ useHandCursor: true }); }
    img.on('pointerover', function () {
      clearTag(); if (inRoom()) return;
      try { tag = scene.add.text(img.x, img.y - 30, ok() ? 'Row upstream to Griffinwood Quay' : 'Rowboat', { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#f0c860', backgroundColor: '#3d2a63', padding: { x: 7, y: 4 } }).setOrigin(0.5, 1).setDepth(950015); } catch (e) { /* fail soft */ }
    });
    img.on('pointerout', clearTag);
    img.on('pointerup', function (p) {
      if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || scene.wasDragged || inRoom()) return;
      clearTag();
      if (ok()) { try { if (GW.North.enter({ via: 'boat' }) !== false) return; } catch (e) { /* fall through */ } }
      try {
        if (tip) tip.destroy();
        tip = scene.add.text(img.x, img.y - 30, 'The oars are drying. Try the side gate.', { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#4a2f1a', backgroundColor: '#f3e3bb', padding: { x: 8, y: 5 } }).setOrigin(0.5, 1).setDepth(950020);
        var t = tip; if (scene.tweens) scene.tweens.add({ targets: t, alpha: 0, delay: 2600, duration: 600, onComplete: function () { try { t.destroy(); } catch (e2) { /* gone */ } } });
      } catch (e) { /* fail soft */ }
    });
  }

  // boats already under way when the village opens, placed where the camera is not looking
  function prewarm(n) {
    var cam = S.scene.cameras && S.scene.cameras.main, wv = cam && cam.worldView, lanes = ['east-down', 'east-up', 'south-east', 'south-west'];
    for (var i = 0; i < n; i++) {
      var laneId = lanes[i % lanes.length], L = LANES[laneId], K = BOAT_KINDS[(i + (Math.random() * BOAT_KINDS.length | 0)) % BOAT_KINDS.length];
      for (var t = 0; t < 12; t++) {
        var at = 0.15 + Math.random() * 0.7, pos = L.dir > 0 ? L.from + (L.to - L.from) * at : L.to + (L.from - L.to) * at;
        var c = laneXY(L, pos), q = GW.iso(c.gx, c.gy), seen = wv && wv.width > 0 && q.x > wv.x - 160 && q.x < wv.x + wv.width + 160 && q.y > wv.y - 60 && q.y < wv.y + wv.height + 200;
        var crowd = S.boats.some(function (b) { return b.lane === laneId && Math.abs(b.pos - pos) < 5; });
        if (!seen && !crowd) { spawn(K, { lane: laneId, at: at }); break; }
      }
    }
  }
  function laneXY(lane, pos) { return lane.axis === 'gy' ? { gx: lane.at, gy: pos } : { gx: pos, gy: lane.at }; }
  function spawn(kind, o) {
    if (!S) return null;
    o = o || {};
    var K = typeof kind === 'string' ? kindById(kind) : kind;
    if (!K) { warn('unknown boat kind', kind); return null; }
    var dockIt = o.route === 'dock', BR = null;
    if (dockIt) {
      BR = freeBerth(o.berth);                                       // a free berth (the one asked for, else any); none free: plain lane boat
      if (BR) { o.lane = BR.lane; o.dir = LANES[o.lane].dir; if (o.at == null) o.at = 0; } else dockIt = false;
    }
    var laneId = o.lane && LANES[o.lane] ? o.lane : pickLane(), lane = LANES[laneId], dir = o.dir === 1 || o.dir === -1 ? o.dir : lane.dir;
    if (!kindReady(K) && !boatTextures(S.scene, K)) return null;
    var startPos = dir > 0 ? lane.from : lane.to, endPos = dir > 0 ? lane.to : lane.from;
    var pos = o.at != null ? startPos + (endPos - startPos) * o.at : startPos;
    var vn = (dir > 0 ? '+' : '-') + lane.axis, keys = S.built[K.id][vn], scene = S.scene;
    var speed = o.speed || rnd(K.speed[0], K.speed[1]);
    var b = { id: 'boat-' + (++S.uid), K: K, lane: laneId, L: lane, dir: dir, pos: pos, start: startPos, end: endPos, speed: speed, base: speed,
              view: view(vn), keys: keys, name: o.name || makeName(), skipper: pick(SKIPPERS), ph: Math.random() * 6.28, fr: -1, emit: 0, onArrive: o.onArrive, lights: [] };
    var up = lane.label === 'upriver' || dir < 0;
    b.role = K.role + (K.id === 'festive' ? '' : ', ' + b.skipper + (K.id === 'rowboat' ? ' at the oars' : ' at the helm'));
    b.activity = pick(K.acts[up ? 'up' : 'down']);
    b.img = scene.add.image(0, 0, keys[0]).setOrigin(keys.o.ox / keys.o.w, keys.o.oy / keys.o.h).setScale(2);
    b.refl = scene.add.image(0, 0, keys.refl).setOrigin(keys.ro.ox / keys.ro.w, keys.ro.oy / keys.ro.h).setScale(2).setDepth(-1039);
    var lampPts = (K.lamps || []).map(function (l) { return [l.s, l.w, l.z]; }).concat(K.paper || []);
    lampPts.forEach(function (lp) { b.lights.push({ p: lp, l: lightAt(scene, lp === lampPts[0] ? 220 : 150) }); });
    safe('interactive', function () {
      try { b.img.setInteractive({ pixelPerfect: true, alphaTolerance: 1, useHandCursor: true }); }
      catch (e) { b.img.setInteractive({ useHandCursor: true }); }
      b.img.on('pointerup', function (p) {
        if ((p && typeof p.getDistance === 'function' && p.getDistance() > 10) || scene.wasDragged) return;
        info(b);
      });
    });
    b.state = 'lane';
    if (dockIt && b.pos < BR.front - K.hull.L / 2 - BR.leave) {
      b.route = 'dock'; b.R = BR; b.berth = berthXY(BR, BR.front - K.hull.L / 2, BR.perp); S.claims[BR.id] = b;   // claimed from spawn, so two boats never chase one berth
    }
    S.boats.push(b);
    placeBoat(b, S.time || 0);
    return { id: b.id, name: b.name, kind: K.id, lane: laneId, dir: dir, route: b.route || null, berth: b.route ? BR.id : null, despawn: function () { removeBoat(b); } };
  }
  function info(b) {
    var d = { id: b.id, name: b.name, role: b.role, activity: S.nightK > 0.6 ? b.activity + ', lanterns lit' : b.activity, kind: b.K.id };
    if (S.opts.onInfo) safe('onInfo', function () { S.opts.onInfo(d); });
    safe('bubble', function () {
      if (b.bubble) b.bubble.destroy();
      b.bubble = S.scene.add.text(0, 0, b.name, { fontFamily: 'Georgia, "Times New Roman", serif', fontSize: '13px', color: '#3b2a1a',
        backgroundColor: '#f3e6c4', padding: { x: 6, y: 3 } }).setOrigin(0.5, 1).setDepth(950000);
      b.bubbleT = 3600;
    });
  }
  function removeBoat(b) {
    var i = S.boats.indexOf(b); if (i >= 0) S.boats.splice(i, 1);
    releaseBerth(b);
    safe('remove', function () { b.img.destroy(); b.refl.destroy(); b.lights.forEach(function (x) { destroyLight(x.l); }); if (b.bubble) b.bubble.destroy(); });
  }
  function pickLane() {
    var tot = 0, k; for (k in LANES) tot += LANES[k].weight || 1;
    var r = Math.random() * tot; for (k in LANES) { r -= LANES[k].weight || 1; if (r <= 0) return k; }
    return 'east-down';
  }
  function pickKind() {
    var tot = 0, i, night = S.nightK > 0.6;
    var w = BOAT_KINDS.map(function (K) { return (K.weight || 1) * (night && K.id === 'festive' ? 2.5 : 1); });
    for (i = 0; i < w.length; i++) tot += w[i];
    var r = Math.random() * tot; for (i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return BOAT_KINDS[i]; }
    return BOAT_KINDS[0];
  }
  function laneClear(laneId, K) {
    var L = LANES[laneId], st = L.dir > 0 ? L.from : L.to;
    return !S.boats.some(function (b) { return b.lane === laneId && Math.abs(b.pos - st) < (b.K.hull.L + K.hull.L) / 2 + 2.2; });
  }
  function berthXY(R, along, perp) { return R.axis === 'gy' ? { gx: perp, gy: along } : { gx: along, gy: perp }; }
  function alongOf(R, c) { return R.axis === 'gy' ? c.gy : c.gx; }
  function releaseBerth(b) { if (S && b.R && S.claims[b.R.id] === b) S.claims[b.R.id] = null; }
  // a berth nobody has claimed: `id` if asked and free, else a random free one
  function freeBerth(id) {
    var f = BERTHS.filter(function (R) { return !S.claims[R.id] && (!id || R.id === id || (id === 'dock' && R === ROUTES.dock)); });
    return f.length ? pick(f) : null;
  }
  function bez(P, u) {
    var v = 1 - u; return { gx: v * v * P[0].gx + 2 * v * u * P[1].gx + u * u * P[2].gx, gy: v * v * P[0].gy + 2 * v * u * P[1].gy + u * u * P[2].gy };
  }
  function clampN(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dockInfo(b) {
    var R = b.R, st = R.step, step = R.axis === 'gy' ? { gx: st.gx, gy: clampN(b.berth.gy, st.gyMin, st.gyMax) } : { gx: clampN(b.berth.gx, st.gxMin, st.gxMax), gy: st.gy };
    var seat = R.axis === 'gy' ? { gx: b.berth.gx - 0.35, gy: step.gy } : { gx: step.gx, gy: b.berth.gy - 0.35 };   // a spot inside the hull
    return { id: b.id, name: b.name, kind: b.K.id, role: b.role, berth: { gx: b.berth.gx, gy: b.berth.gy }, berthId: R.id, pier: R.pier, step: step, seat: seat,
             walk: R.walk.map(function (w) { return { gx: w[0], gy: w[1] }; }), entry: { gx: R.entry.gx, gy: R.entry.gy } };
  }
  function rejoinClear(b) {
    var y = alongOf(b.R, b.berth);
    return !S.boats.some(function (o) {
      return o !== b && o.lane === b.lane && (o.state === 'lane' || o.state === 'in') && o.pos > y - 7 && o.pos < y + 1.2 + (o.K.hull.L + b.K.hull.L) / 2 + 1.5;
    });
  }
  // moves a boat one step: along its lane, or through the dock states in -> docked -> out -> lane
  function stepBoat(b, dt) {
    var R = b.R, B = b.berth, old = b.pos, A = R ? alongOf(R, B) : 0;
    if (b.state === 'lane') {
      b.pos += b.dir * b.speed * dt / 1000; b.c = null;
      if (b.route === 'dock' && !b.wasDocked && b.pos >= A - R.leave) {
        if (S.claims[R.id] !== b) { b.route = null; return; }               // claim lost: sail on by
        b.state = 'in'; b.u = 0; b.P = [berthXY(R, b.pos, b.L.at), berthXY(R, A - R.leave * 0.45, R.perp + 0.2), { gx: B.gx, gy: B.gy }];
      }
      return;
    }
    if (b.state === 'in') {
      b.u = Math.min(1, b.u + b.base * Math.max(0.12, 1 - b.u * 0.9) * dt / 1000 / (R.leave * 1.1));
      b.c = bez(b.P, b.u);
      if (b.u >= 1) {
        b.state = 'docked'; b.wait = 0; b.dwell = rnd(R.dwellMs[0], R.dwellMs[1]); b.holds = []; b.prevAct = b.activity;
        b.activity = R.id === 'south' ? 'Tied up at the south fishing pier' : 'Tied up at the Griffinwood landing';
        var inf = dockInfo(b);
        DOCK_FNS.forEach(function (fn) { safe('onDock', function () { var r = fn(inf); if (r && typeof r.hold === 'function') b.holds.push(r.hold); }); });
      }
    } else if (b.state === 'docked') {
      b.c = { gx: B.gx, gy: B.gy }; b.wait += dt;
      var held = b.holds.some(function (h) { try { return !!h(); } catch (e) { return false; } });
      if (((b.wait >= b.dwell && !held) || b.wait > R.maxHoldMs) && rejoinClear(b)) {
        b.state = 'out'; b.u = 0; b.P = [{ gx: B.gx, gy: B.gy }, berthXY(R, A - 0.4, R.perp + 1.1), berthXY(R, A + 1.2, b.L.at)];
        b.activity = 'Casting off from the ' + (R.id === 'south' ? 'pier' : 'landing');
      }
    } else if (b.state === 'out') {
      b.u = Math.min(1, b.u + b.base * (0.3 + 0.8 * b.u) * dt / 1000 / 2.0);
      b.c = bez(b.P, b.u);
      if (b.u >= 1) { releaseBerth(b); b.state = 'lane'; b.wasDocked = true; b.pos = alongOf(R, b.c); b.c = null; b.activity = b.prevAct || b.activity; b.speed = b.base * 0.5; return; }
    }
    b.pos = alongOf(R, b.c); b.speed = dt > 0 ? Math.abs(b.pos - old) * 1000 / dt : 0;
  }
  function inLaneTraffic(b) { return b.state === 'lane' || b.state === 'out' || (b.state === 'in' && b.u < 0.95); }
  function placeBoat(b, time) {
    var V = b.view, c = b.c || laneXY(b.L, b.pos), q = GW.iso(c.gx, c.gy), bob = Math.round(Math.sin(time * 0.0017 + b.ph)) * 2;
    var fr = Math.floor(time / b.K.frameMs + b.ph * 3) % b.K.frames;
    if (fr !== b.fr) { b.fr = fr; b.img.setTexture(b.keys[fr]); }
    var x = q.x, y = q.y + WY + bob, tLen = Math.abs(b.end - b.start), prog = Math.abs(b.pos - b.start);
    var a = Math.min(1, prog / 2.5, (tLen - prog) / 2.5);
    b.img.setPosition(x, y).setDepth(GW.depth(c.gx, c.gy) + 3).setAlpha(a);
    b.refl.setPosition(x, q.y + WY - bob * 0.5).setAlpha(0.55 * a);
    b.x = x; b.y = y; b.gx = c.gx; b.gy = c.gy;
    var k = S.nightK;
    b.lights.forEach(function (L, i) {
      var p = L.p, gx = c.gx + p[0] * V.dx + p[1] * V.nx, gy = c.gy + p[0] * V.dy + p[1] * V.ny, lq = GW.iso(gx, gy);
      placeLight(L.l, lq.x, lq.y + WY - p[2] * 2 + bob + 2, lq.y + WY + 4, k * a * (i ? 0.75 : 1), time);
    });
    if (b.bubble) b.bubble.setPosition(x, y - (b.K.rig ? b.K.rig.top * 2 : 72));
  }
  function emitWake(b) {
    var V = b.view, Hd = b.K.hull, rk = 'hb-ripple', scene = S.scene;
    [-1, 1].forEach(function (sg) {
      var s = -Hd.L / 2 + 0.1, w = sg * Hd.W * 0.42;
      var gx = b.gx + s * V.dx + w * V.nx, gy = b.gy + s * V.dy + w * V.ny, q = GW.iso(gx, gy);
      var r = S.ripples.length < 90 ? { img: scene.add.image(0, 0, rk).setDepth(-1030) } : S.ripples.shift();
      r.x = q.x; r.y = q.y + WY + 2; r.vx = (V.nx - V.ny) * 32 * sg * 0.22; r.vy = (V.nx + V.ny) * 16 * sg * 0.22; r.life = 0; r.max = 2200; r.big = Hd.W;
      S.ripples.push(r);
    });
  }

  H.BOAT_KINDS = BOAT_KINDS;
  H.LANES = LANES;
  H.ROUTES = ROUTES;
  H.BERTHS = BERTHS;
  H.LOOKS = LOOKS;
  H.DOCK = DK;
  H.PIER = DK2;
  H.onDock = function (fn) { if (typeof fn === 'function' && DOCK_FNS.indexOf(fn) < 0) DOCK_FNS.push(fn); };
  H.offDock = function (fn) { var i = DOCK_FNS.indexOf(fn); if (i >= 0) DOCK_FNS.splice(i, 1); };
  H.isDocked = function (id) { return !!S && S.boats.some(function (b) { return b.id === id && b.state === 'docked'; }); };
  H.docked = function () { var b = S && S.boats.filter(function (x) { return x.state === 'docked'; })[0]; return b ? dockInfo(b) : null; };
  H.dockedAll = function () { return S ? S.boats.filter(function (x) { return x.state === 'docked'; }).map(dockInfo) : []; };
  H.berths = function () { return BERTHS.map(function (R) { var b = S && S.claims[R.id]; return { id: R.id, lane: R.lane, free: !b, boat: b ? b.id : null, state: b ? b.state : null }; }); };
  H.spawn = function (kind, o) { return safe('spawn', function () { return spawn(kind, o); }); };
  H.list = function () {
    return S ? S.boats.map(function (b) { return { id: b.id, name: b.name, role: b.role, activity: b.activity, berth: b.R ? b.R.id : null, kind: b.K.id, lane: b.lane, dir: b.dir, speed: b.speed, state: b.state, route: b.route || null, x: b.x, y: b.y, gx: b.gx, gy: b.gy }; }) : [];
  };
  H.build = function (scene, opts) {
    if (!scene) return null;
    S = { scene: scene, opts: opts || {}, claims: {}, boats: [], ripples: [], rings: [], moored: [], dockLights: [], built: {}, uid: 0,
          next: rnd(6000, 12000), nightK: 0, time: 0 };
    BOAT_KINDS.forEach(resolveLooks);
    safe('textures', function () { glowTex(scene); rippleTex(scene); });
    var t0 = Date.now();
    S.ms = {};
    var t2 = Date.now(); safe('dock', function () { buildDock(scene, DK); }); S.ms.dock = Date.now() - t2;
    t2 = Date.now(); safe('pier', function () { buildDock(scene, DK2); }); S.ms.pier = Date.now() - t2;
    S.buildMs = Date.now() - t0;
    // remaining boat views are painted one per frame in update(); boats only spawn once their kind is ready
    S.queue = [];
    BOAT_KINDS.forEach(function (K) { VIEWS.forEach(function (vn) { if (!(S.built[K.id] && S.built[K.id][vn])) S.queue.push([K, vn]); }); });
    S.prewarm = (S.opts.prewarm == null ? 3 : S.opts.prewarm);
    if (S.opts.sync) while (S.queue.length) { var j = S.queue.shift(); safe('boat ' + j[0].id, function () { buildView(scene, j[0], j[1]); }); }
    safe('daylight', function () { H.update(0, 0); });
    return { buildMs: S.buildMs, ms: S.ms, dock: { spots: ['dock-fish', 'dock-view', 'dock-entry'] }, pier: { spots: ['pier-south-fish', 'pier-south-view', 'pier-south-entry'] } };
  };
  H.update = function (time, delta) {
    if (!S) return;
    safe('update', function () {
      var dt = Math.min(100, Math.max(0, delta || 0)), i, b;
      S.time = time;
      var t = S.opts.getTime ? +S.opts.getTime() || 0 : 0.3;
      t = ((t % 1) + 1) % 1;
      var n = smooth(0.5, 0.9, 0.5 + 0.5 * Math.cos(2 * Math.PI * t));
      var dusk = Math.min(1, Math.exp(-Math.pow((t - 0.73) / 0.07, 2)) + 0.8 * Math.exp(-Math.pow((t - 0.25) / 0.06, 2))) * (1 - n * 0.7);
      S.nightK = Math.min(1, n + 0.4 * dusk);
      if (S.queue.length) {                                          // paint one queued boat view per frame
        var job = S.queue.shift();
        safe('boat ' + job[0].id, function () { buildView(S.scene, job[0], job[1]); });
      } else if (S.prewarm) { prewarm(S.prewarm); S.prewarm = 0; }
      // traffic
      S.next -= dt;
      if (S.next <= 0) {
        var K = pickKind(), lane = pickLane(), BR = Math.random() < ROUTES.dock.share ? freeBerth() : null;   // docking boats take whichever berth is free
        if (BR) lane = BR.lane;
        if (!kindReady(K)) S.next = 1000;
        else if (laneClear(lane, K)) { spawn(K, { lane: lane, route: BR ? 'dock' : null, berth: BR ? BR.id : null }); S.next = rnd(15000, 32000); } else S.next = 3000;
      }
      var byLane = {};
      S.boats.forEach(function (bb) { if (inLaneTraffic(bb)) (byLane[bb.lane + bb.dir] = byLane[bb.lane + bb.dir] || []).push(bb); });
      Object.keys(byLane).forEach(function (k) {                    // keep a safe gap: never overtake in a lane
        var arr = byLane[k].sort(function (p, q) { return (q.pos - p.pos) * q.dir; });
        for (var j = 0; j < arr.length; j++) {
          var me = arr[j], ahead = arr[j - 1], want = me.base;
          if (ahead) {
            var gap = Math.abs(ahead.pos - me.pos) - (ahead.K.hull.L + me.K.hull.L) / 2;
            if (gap < 1.5) want = Math.min(want, ahead.speed * (gap < 0.8 ? 0.7 : 1));
          }
          if (me.state === 'lane') me.speed += (want - me.speed) * Math.min(1, dt / 600);
        }
      });
      for (i = S.boats.length - 1; i >= 0; i--) {
        b = S.boats[i];
        stepBoat(b, dt);
        if (b.state === 'lane' && (b.end - b.pos) * b.dir <= 0) {
          var cb = b.onArrive; removeBoat(b);
          if (cb) safe('onArrive', function () { cb({ id: b.id, name: b.name, kind: b.K.id }); });
          continue;
        }
        placeBoat(b, time);
        b.emit -= dt;
        if (b.emit <= 0 && b.img.alpha > 0.2 && b.state !== 'docked') { b.emit = 340; emitWake(b); }
        if (b.bubble) { b.bubbleT -= dt; if (b.bubbleT < 600) b.bubble.setAlpha(Math.max(0, b.bubbleT / 600)); if (b.bubbleT <= 0) { b.bubble.destroy(); b.bubble = null; } }
      }
      for (i = 0; i < S.ripples.length; i++) {
        var r = S.ripples[i];
        if (r.life >= r.max) { r.img.setVisible(false); continue; }
        r.life += dt; var u = r.life / r.max;
        r.img.setVisible(true).setPosition(Math.round(r.x + r.vx * u * 2.2), Math.round(r.y + r.vy * u * 2.2))
          .setScale(1.2 + u * 2.2 * r.big, 1.2 + u * 1.4 * r.big).setAlpha(0.7 * (1 - u) * (1 - 0.4 * S.nightK));
      }
      for (i = 0; i < S.rings.length; i++) {
        var rg = S.rings[i], ph = ((time / 2600 + rg.ph) % 1 + 1) % 1;
        rg.img.setScale(1 + ph * 1.1, 1 + ph * 0.8).setAlpha(0.6 * (1 - ph) * (1 - 0.4 * S.nightK));
      }
      for (i = 0; i < S.moored.length; i++) {
        var m = S.moored[i], bob = Math.round(Math.sin(time * 0.0013 + m.ph)) * 2;
        m.img.y = m.y + bob; if (m.refl) m.refl.y = m.y - bob * 0.5;
      }
      for (i = 0; i < S.dockLights.length; i++) { var dl = S.dockLights[i]; placeLight(dl.l, dl.x, dl.y, dl.wy, S.nightK, time, dl.deck); }
    });
  };
})();
