
/* v52 test only: the pre-v52 voxel caster, run beside the new one by vox_same.py */
(function () {
  var IA = GW.IslandArt, cnv = IA.cnv, outlinePx = IA.outlinePx, OUT = IA.OUT;
  function vox(S) {
    var sa = S.step || 1 / 32, a0 = S.a0, a1 = S.a1, b0 = S.b0, b1 = S.b1, zmax = S.zmax, zmin = S.zmin || 0;
    var xmin = Math.floor((a0 - b1) * 16) - 2, xmax = Math.ceil((a1 - b0) * 16) + 3;
    var ymin = Math.floor((a0 + b0) * 8 - zmax) - 3, ymax = Math.ceil((a1 + b1) * 8 - zmin) + 3;
    var W = xmax - xmin, H = ymax - ymin;
    var zb = new Int16Array(W * H).fill(-9999), col = new Int32Array(W * H).fill(-1), gl = new Int32Array(W * H).fill(-1);
    var nA = Math.round((a1 - a0) / sa), nB = Math.round((b1 - b0) / sa), solid = S.solid, ia, ib, z, a, b, m, k;
    var e = sa * 1.5, hasGlow = false;
    for (z = zmin; z <= zmax; z++) {
      for (ia = 0; ia < nA; ia++) {
        a = a0 + (ia + 0.5) * sa;
        for (ib = 0; ib < nB; ib++) {
          b = b0 + (ib + 0.5) * sa;
          m = solid(a, b, z);
          if (!m) continue;
          var top = !solid(a, b, z + 1), fl = !solid(a, b + e, z), fr = !solid(a + e, b, z);
          if (!top && !fl && !fr) continue;
          var face = top ? 'T' : (fl && (!fr || ((ia + ib) & 1))) ? 'L' : fr ? 'R' : 'L';
          var zz = top ? z + 1 : z;
          var x = Math.floor((a - b) * 16) - xmin, y = Math.floor((a + b) * 8 - zz - 0.5) - ymin;
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          k = y * W + x;
          if (zz < zb[k]) continue;
          var r = S.color(a, b, zz, face, m, top);
          if (r == null) continue;
          zb[k] = zz;
          if (typeof r === 'number') { col[k] = r; gl[k] = -1; }
          else { col[k] = r[0]; gl[k] = r[1] == null ? -1 : r[1]; if (r[1] != null) hasGlow = true; }
        }
      }
    }
    var o = cnv(W, H), id = o.g.createImageData(W, H), d = id.data, gc = null, gd = null, gi = null;
    if (hasGlow) { gc = cnv(W, H); gi = gc.g.createImageData(W, H); gd = gi.data; }
    for (k = 0; k < W * H; k++) {
      var c = col[k];
      if (c < 0) continue;
      d[k * 4] = c >> 16 & 255; d[k * 4 + 1] = c >> 8 & 255; d[k * 4 + 2] = c & 255; d[k * 4 + 3] = 255;
      if (gd && gl[k] >= 0) { var q = gl[k]; gd[k * 4] = q >> 16 & 255; gd[k * 4 + 1] = q >> 8 & 255; gd[k * 4 + 2] = q & 255; gd[k * 4 + 3] = 255; }
    }
    o.g.putImageData(id, 0, 0);
    if (gc) gc.g.putImageData(gi, 0, 0);
    if (S.outline !== false) outlinePx(o, S.outline == null ? OUT : S.outline);
    return { c: o.c, ax: -xmin, ay: -ymin, w: W, h: H, glow: gc ? gc.c : null };
  }

  var nw = IA.vox, C = window.__voxCmp = { n: 0, bad: [], glow: 0, old: 0, new: 0 };
  function px(c) { return c.getContext('2d').getImageData(0, 0, c.width, c.height).data; }
  function same(p, q) { if (p.width !== q.width || p.height !== q.height) return false; var a = px(p), b = px(q); for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function empty(c) { var a = px(c); for (var i = 3; i < a.length; i += 4) if (a[i]) return false; return true; }
  IA.vox = function (S) {
    var t = performance.now(), n = nw(S), t2 = performance.now(), o = vox(S), t3 = performance.now(); C.n++; C.new += t2 - t; C.old += t3 - t2;
    var ok = n.ax === o.ax && n.ay === o.ay && same(n.c, o.c);
    if (ok && (!!n.glow !== !!o.glow)) { if (o.glow && empty(o.glow)) C.glow++; else ok = false; } else if (ok && n.glow) ok = same(n.glow, o.glow);
    if (!ok) C.bad.push([C.n, n.w, n.h, String(S.solid).slice(0, 80)]);
    return n;
  };
})();
