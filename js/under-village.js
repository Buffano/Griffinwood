/* Griffinwood Village - js/under-village.js  (v46)  After the Underneath finale, up in the village
 * GW.UnderVillage: once the founders' fountain has opened (GW.Under.flag('finale')), the village square gains
 *   - a small stone plaque by the fountain (js/buildings.js zone 'plaque': egg founders-plaque; tap again to go down the fountain stair)
 *   - Nutmeg Delve, the young mole, sitting on the fountain rim looking up at the sky 0.40-0.60 (GW.Under.pipUp; zone 'nutmeg')
 * Draws two images on the village scene and checks twice a second. Fail soft.
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var GW = (root.GW = root.GW || {});
  function safe(f) { try { return f(); } catch (e) { return null; } }
  var V = GW.UnderVillage = { PLAQUE: [17.2, 13.4], NUTMEG: [17.8, 16.6] };
  var S = { plaque: null, mole: null, keys: null };
  function iso(gx, gy) { return (GW.iso || function (x, y) { return { x: (x - y) * 32, y: (x + y) * 16 }; })(gx, gy); }
  function dep(gx, gy) { return GW.depth ? GW.depth(gx, gy) : (gx + gy) * 10; }
  function plaqueCanvas() {
    var IA = GW.IslandArt, o = IA.cnv(20, 30), g = o.g;
    IA.R(g, 8, 14, 4, 15, 0x6a6260); IA.R(g, 2, 2, 16, 13, 0x8a8280); IA.R(g, 3, 3, 14, 11, 0xa8a09e); IA.R(g, 5, 5, 10, 1, 0x4a4240); IA.R(g, 5, 8, 10, 1, 0x4a4240); IA.R(g, 6, 11, 8, 1, 0x4a4240); IA.R(g, 9, 0, 2, 2, 0xe0bc54);
    IA.outlinePx(o, 0x1a120e); return o.c;
  }
  function ensure(sc) {
    if (S.plaque || !sc || !sc.add || !GW.IslandArt || !GW.UnderArt) return;
    if (!sc.textures.exists('gwu-plaque')) sc.textures.addCanvas('gwu-plaque', plaqueCanvas());
    var M = GW.UnderArt.mole({ coat: 0xd8a040, small: true });
    S.keys = ['idle0', 'idle1', 'talk0'].map(function (k, j) { var key = 'gwu-nutmeg' + j, fr = j < 2 ? M.frames.idle[j] : M.frames.talk[0]; if (!sc.textures.exists(key)) sc.textures.addCanvas(key, fr.c); return key; });
    var p = iso(V.PLAQUE[0], V.PLAQUE[1]); S.plaque = sc.add.image(p.x, p.y, 'gwu-plaque').setOrigin(0.5, 1).setScale(2).setDepth(dep(V.PLAQUE[0], V.PLAQUE[1]) + 1).setVisible(false);
    var q = iso(V.NUTMEG[0], V.NUTMEG[1]); S.mole = sc.add.image(q.x, q.y - 14, S.keys[0]).setOrigin(0.5, 1).setScale(2).setDepth(dep(V.NUTMEG[0], V.NUTMEG[1]) + 2).setVisible(false);
  }
  function done() { return !!(GW.Under && GW.Under.flag && GW.Under.flag('finale')); }
  V.nutmegHere = function () { var sc = root.__gwScene; var t = sc ? sc.timeOfDay : 0.4; return !!(GW.Under && GW.Under.pipUp && GW.Under.pipUp(t)); };
  V.refresh = function () {
    safe(function () {
      var sc = root.__gwScene; ensure(sc); if (!S.plaque) return;
      var off = !!(GW.Under && GW.Under.current && GW.Under.current()), d = done();
      S.plaque.setVisible(d);
      var here = d && V.nutmegHere();
      S.mole.setVisible(here).setTexture(S.keys[S.talkT > Date.now() ? 2 : Math.floor(Date.now() / 1400) % 2]);
      void off;
    });
  };
  V.talk = function () { S.talkT = Date.now() + 1500; V.refresh(); };
  V.visible = function () { return done(); };
  if (typeof setInterval === 'function') setInterval(V.refresh, 500);
})();
