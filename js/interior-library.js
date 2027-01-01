/* Griffinwood Village - js/interior-library.js (v7)
 * The Castle Library & Observatory: one tall room, two levels (ground-floor stacks, a gallery and an observatory loft
 * under a glass dome, joined by a spiral stair). Opened from the Wizard Hall's LIBRARY archway (GW.Interior.go('library')).
 * Archivist Wenna Quill keeps the routine; students read by day; Brother Ilo visits while GW.Activities.inLibrary()
 * lists 'scholar'. Lore books open a parchment overlay; the telescope opens a sky view. Eggs: 'cursed-tome', 'glowing-shard'.
 * All art, text, constellations and characters are original. Load after js/interior.js (and js/interior-hall.js).
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  if (!GW.Interior || !GW.Interior._lib) return;
  var L = GW.Interior._lib, C = L.C, P = L.P, mk = L.mk, R = L.R, mix = L.mix, poly = L.poly, line = L.line, halo = L.halo, rng = L.rng;
  var OUT = C.OUT, WOOD = C.WOOD, WOODH = C.WOODH, WOODD = C.WOODD, WOODX = C.WOODX, GOLD = C.GOLD, GOLDD = C.GOLDD, GOLDH = C.GOLDH, IRON = C.IRON;
  var GEOM = { nx: 9, ny: 7, wh: 140 }, GZ = 72;      // gallery / loft floor height

  // ------------------------------------------------------------------ lore (original text)
  var LORE = [
    { t: 'A Short History of Griffinwood', b: 'Griffinwood began as a ferry landing where travellers waited out the autumn fogs. A hedge-wizard built a lantern tower so boats could find the shore; a baker built an oven so the waiting was tolerable. The castle came later, the moat later still, and the argument about whose idea the fountain was has never ended.' },
    { t: 'The Griffin on the Pedestal', b: 'The stone griffin by the water was carved from a boulder that rolled into the village one spring and refused to roll out again. The mason swore it shifted while he worked, to show its better side. On midsummer nights the statue is said to turn its head towards the lake, as if listening for an old friend.' },
    { t: 'House Ember Hart', b: 'Ember Hart was founded by a smith who kept her forge burning through the Long Frost so the whole village could warm their hands. Their crest is a stag whose antlers end in small flames. Hart students are loud, loyal and first to volunteer, usually before hearing what for.' },
    { t: 'House Tidewing', b: 'Tidewing began with a ferrywoman who could read the moat like a book: every ripple a sentence, every gull a comma. Their crest is a wing over three waves. Tidewing students are calm in a storm and terrible at sitting still on dry land.' },
    { t: 'House Thornfox', b: 'The founder of Thornfox was a hedge-gardener who taught a fox to fetch herbs from the bramble patch without a single scratch. Their crest is a fox curled inside a ring of thorns. Thornfox students are clever, patient, and somehow always top of the house points.' },
    { t: 'House Starmoth', b: 'Starmoth was started by a lamplighter who noticed that the moths never got lost, even on moonless nights. Their crest is a moth carrying a four-point star. Starmoth students are dreamers and night-owls, and they keep the observatory key on a ribbon.' },
    { t: 'On the Serpent of the Lake', b: 'Fishers speak of a long green back that rises beyond the moat, three loops and a splash, then nothing. It has never harmed a boat. The oldest ferry logs record it eating an entire basket of pickled onions, then sulking for a week. Leave it be, and it will leave you be.' },
    { t: 'The Moon-Owls', b: 'Moon-owls are lavender, round, and astonishingly sleepy. They nest in attics and chimney corners and are considered very lucky, provided nobody wakes them. One moon-owl slept through the Great Bell Repair of the year 300 and was declared an honorary bell.' },
    { t: 'The Boat Trade', b: 'Barges bring salt, slate, cloth and gossip; rowboats bring fish, letters and more gossip. The dock tax is one copper or one good story per visit. The harbour ledger has more stories than coppers, which the treasurer says is fine, as stories do not rust.' },
    { t: 'The Founders of the Academy', b: 'Four friends founded the Academy in a single rainy afternoon: a smith, a ferrywoman, a gardener and a lamplighter. They argued about the curriculum until the candles burned down, then enchanted the candles to float so they could keep arguing. The Hall has been lit that way ever since.' },
    { t: 'The Enchanted Ceiling', b: 'The Hall ceiling shows the sky outside, more or less. When the headmistress is cheerful it shows extra stars; when exams are near it drizzles, very gently, without anyone ever getting wet. Students claim it once spelled out a pudding recipe. The headmistress denies everything.' },
    { t: 'Concerning Shushing', b: 'The library shush is a three-part art: the glance, the raised finger, and the long soft "shhh" that fades like a kettle taken off the heat. Archivists train for years. A perfect shush can silence a room, a choir, and on one recorded occasion, a passing thunderstorm.' }
  ];

  // ------------------------------------------------------------------ DOM overlays: lore page and telescope view
  var M = { el: null, raf: 0 };
  function modalClose() { if (M.raf) cancelAnimationFrame(M.raf); M.raf = 0; if (M.el && M.el.parentNode) M.el.parentNode.removeChild(M.el); M.el = null; return true; }
  function modalShell(inner, wide) {
    modalClose();
    var bd = document.createElement('div');
    bd.setAttribute('style', 'position:fixed;inset:0;z-index:60;background:rgba(18,12,34,.62);display:flex;align-items:center;justify-content:center;font-family:Georgia,"Times New Roman",serif');
    var box = document.createElement('div');
    box.setAttribute('style', 'position:relative;max-width:' + (wide ? 'min(440px,94vw)' : 'min(420px,92vw)') + ';max-height:86vh;overflow:auto;background:#f6e7c4;color:#3a2418;border:4px solid #8a5a3a;outline:3px solid #3a2218;box-shadow:0 0 0 6px #e8b84a33,0 12px 40px #0008;padding:22px 24px 20px;border-radius:4px;line-height:1.5;font-size:15px');
    box.innerHTML = inner;
    var x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', 'Close');
    x.setAttribute('style', 'position:absolute;top:6px;right:8px;width:34px;height:34px;border-radius:50%;border:2px solid #e8b84a;background:#2b2140;color:#e8b84a;font-size:16px;cursor:pointer');
    x.onclick = function (e) { e.stopPropagation(); modalClose(); L.sfx('click'); };
    box.appendChild(x);
    bd.addEventListener('pointerdown', function (e) { e.stopPropagation(); if (e.target === bd) { modalClose(); L.sfx('click'); } });
    bd.addEventListener('pointerup', function (e) { e.stopPropagation(); });
    box.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    bd.appendChild(box); document.body.appendChild(bd); M.el = bd;
    return box;
  }
  function openLore(i) {
    var e = LORE[i % LORE.length];
    modalShell('<div style="font-size:12px;letter-spacing:2px;color:#8a5a3a;text-transform:uppercase">From the Griffinwood Archive · ' + (i % LORE.length + 1) + ' of ' + LORE.length + '</div>' +
      '<h2 style="margin:6px 34px 10px 0;font-size:21px;color:#6a3a1a;border-bottom:2px solid #c8a060;padding-bottom:6px">' + e.t + '</h2><p style="margin:0">' + e.b + '</p>' +
      '<div style="margin-top:12px;text-align:right;color:#8a5a3a;font-style:italic;font-size:13px">❦ return to the shelf when done</div>');
    L.sfx('page');
  }
  // the storybook on the stand by the stair: The Duchess's Crown, a page of its own at /storybook/ (repo folder storybook/)
  function openStorybook() {
    var box = modalShell('<div style="font-size:13px;color:#8a5a3a;padding-right:34px">A storybook for reading aloud</div>' +
      '<h2 style="margin:4px 34px 10px 0;font-size:24px;line-height:1.1;color:#6a3a1a">The Duchess’s Crown</h2>' +
      '<img src="storybook/pages/01.jpg" alt="Sir Bram and Captain Roarick at sea in a washtub, with the castle behind them" style="display:block;width:100%;aspect-ratio:16/9;max-height:28vh;object-fit:cover;object-position:50% 72%;border:3px solid #3a2218;box-sizing:border-box;background:#4c2a88">' +
      '<p style="margin:12px 0 14px">A washtub, a wooden spoon, a very large harbor, and a crown that is not where it should be. Eighteen pages, and it does all the voices itself.</p>' +
      '<a id="gw-storybook" href="storybook/" target="_blank" rel="noopener" style="display:block;text-align:center;padding:13px 16px;background:#4c2a88;color:#ffe9a8;border:3px solid #e8b84a;outline:2px solid #3a2218;font-size:19px;font-weight:bold;text-decoration:none">Open the storybook</a>' +
      '<div style="margin-top:10px;text-align:center;color:#8a5a3a;font-style:italic;font-size:14px">It opens in a new tab. The village will wait.</div>', true);
    box.querySelector('img').onerror = function () { this.style.display = 'none'; };
    L.sfx('page');
  }
  // constellations in a 120x120 eyepiece (original star patterns)
  var CONST = [
    { n: 'The Griffin', s: [[22, 40], [30, 34], [38, 36], [44, 30], [50, 34], [46, 42], [36, 46], [28, 50], [40, 52]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [6, 8]] },
    { n: 'The Lantern', s: [[80, 22], [76, 30], [84, 30], [74, 40], [86, 40], [80, 46]], l: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [1, 2]] },
    { n: 'The Moth', s: [[70, 78], [62, 72], [58, 82], [78, 72], [82, 82], [70, 88], [70, 70]], l: [[6, 0], [0, 5], [0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [4, 0]] },
    { n: 'The Kettle', s: [[24, 84], [34, 80], [40, 86], [36, 94], [26, 94], [18, 88], [44, 80]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6]] }
  ];
  function openTelescope() {
    var t = L.timeNow(), night = L.nightOf(t).night, dayN = (Math.floor(Date.now() / 864e5) + (L.S.day || 0)) % 8;
    var box = modalShell('<div style="font-size:12px;letter-spacing:2px;color:#8a5a3a;text-transform:uppercase">The Observatory Telescope</div><h2 style="margin:6px 34px 10px 0;font-size:20px;color:#6a3a1a">Through the eyepiece</h2>' +
      '<div style="position:relative;width:min(360px,80vw);aspect-ratio:1;margin:0 auto"><canvas width="120" height="120" style="width:100%;height:100%;image-rendering:pixelated;border-radius:50%;border:6px solid #3a2218;box-shadow:0 0 0 3px #c8a060;display:block"></canvas>' +
      '<div class="gwi-cn" style="position:absolute;left:0;right:0;bottom:-26px;text-align:center;color:#6a3a1a;font-style:italic;font-size:14px;min-height:20px"></div></div><div style="height:30px"></div>', true);
    var cv = box.querySelector('canvas'), g = cv.getContext('2d'), lab = box.querySelector('.gwi-cn'), r = rng(77), stars = [], k;
    for (k = 0; k < 70; k++) stars.push([r() * 120 | 0, r() * 120 | 0, r() * 6.28, r() < 0.15]);
    var comet = Math.random() < 0.18 ? { x: -10, y: 20 + Math.random() * 30 } : null, t0 = performance.now();
    if (night < 0.45) lab.textContent = 'Pale blue sky. Come back after dusk.';
    function draw(now) {
      var tt = (now - t0) / 1000, y, i;
      for (y = 0; y < 120; y++) { g.fillStyle = night < 0.45 ? mix('#9cc8f0', '#d8ecfa', y / 119) : mix('#0a0a26', '#22205a', y / 119); g.fillRect(0, y, 120, 1); }
      if (night < 0.45) { g.fillStyle = '#ffffff'; [[20, 30, 18], [64, 70, 24]].forEach(function (c) { g.fillRect((c[0] + tt * 2) % 140 - 10, c[1], c[2], 3); g.fillRect((c[0] + tt * 2) % 140 - 6, c[1] - 2, c[2] - 8, 2); }); M.raf = requestAnimationFrame(draw); return; }
      stars.forEach(function (s) { var a = 0.45 + 0.55 * Math.abs(Math.sin(tt * 1.3 + s[2])); g.fillStyle = 'rgba(255,246,216,' + a.toFixed(2) + ')'; g.fillRect(s[0], s[1], s[3] ? 2 : 1, s[3] ? 2 : 1); });
      CONST.forEach(function (c) { g.strokeStyle = 'rgba(168,190,255,.35)'; g.lineWidth = 1; c.l.forEach(function (e) { var a = c.s[e[0]], b = c.s[e[1]]; g.beginPath(); g.moveTo(a[0] + 0.5, a[1] + 0.5); g.lineTo(b[0] + 0.5, b[1] + 0.5); g.stroke(); }); c.s.forEach(function (s) { g.fillStyle = '#fff6cf'; g.fillRect(s[0], s[1], 2, 2); }); });
      // the moon in tonight's phase (0 new .. 4 full .. 7)
      var mx = 92, my = 92, rr = 11, ph = dayN / 8;
      for (y = -rr; y <= rr; y++) for (i = -rr; i <= rr; i++) { if (i * i + y * y > rr * rr) continue; var lit = ph < 0.5 ? (i / rr > 1 - ph * 4) : (i / rr < 3 - ph * 4); if (dayN === 4) lit = true; if (dayN === 0) lit = false; g.fillStyle = lit ? ((i + y) % 5 === 0 ? '#e8e0c0' : '#fff6d8') : 'rgba(40,40,80,.85)'; g.fillRect(mx + i, my + y, 1, 1); }
      if (comet) { comet.x += 0.35; comet.y += 0.08; g.fillStyle = '#ffffff'; g.fillRect(comet.x | 0, comet.y | 0, 2, 2); for (i = 1; i < 14; i++) { g.fillStyle = 'rgba(190,220,255,' + (0.6 - i * 0.04).toFixed(2) + ')'; g.fillRect((comet.x - i) | 0, (comet.y - i * 0.25) | 0, 1, 1); } if (comet.x > 130) comet = null; }
      M.raf = requestAnimationFrame(draw);
    }
    M.raf = requestAnimationFrame(draw);
    if (night >= 0.45) {
      lab.textContent = 'Hover a star pattern to learn its name.' + (comet ? ' A comet! Make a wish.' : '');
      cv.addEventListener('pointermove', function (e) {
        var rc = cv.getBoundingClientRect(), x = (e.clientX - rc.left) / rc.width * 120, y = (e.clientY - rc.top) / rc.height * 120, best = null, bd = 1e9;
        CONST.forEach(function (c) { c.s.forEach(function (s) { var d = Math.hypot(s[0] - x, s[1] - y); if (d < bd) { bd = d; best = c; } }); });
        lab.textContent = best && bd < 12 ? best.n : (Math.hypot(x - 92, y - 92) < 13 ? ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][dayN] : '');
      });
    }
    L.sfx('click');
  }

  // ------------------------------------------------------------------ people
  var WENNA = L.prep({ key: 'wenna', skin: 0xe8bc94, hair: 0x3a2a3a, dress: 0x2f5a4a, shawl: 0x8a2f3a, apron: 0xd8c8a8, apronD: 0xb8a888, shoe: 0x3a2a24, short: true, glasses: true, pin: 0xf2c44e, sprig: 0xf2c44e, eye: 0x2b1c30 });
  var READERS = [['Fen Ashby', 0x3f7a3a, 0xf4d2b2, 0x7a3e22], ['Ottoline Reed', 0x6a4aa8, 0x8f5e3c, 0x2a2030], ['Hob Tumble', 0x2f6fa8, 0xf9d8b6, 0xf2c452], ['Clem Varley', 0xb8343c, 0xdba474, 0x3a2a24]]
    .map(function (s, i) { return { name: s[0], look: L.prep({ key: 'rdr' + i, skin: s[2], hair: s[3], dress: s[1], shawl: 0xe8dcc0, apron: null, shoe: 0x3a2a30, hat: s[1], short: true, glasses: i === 3, pin: 0xf2c44e, sprig: 0x9a7ac8, eye: 0x2b1c30 }) }; });
  var SEATS = [[4.6, 3.45], [5.5, 3.45], [4.6, 5.25], [5.5, 5.25]];
  var READER_LINES = ['Shh, I am at the good part.', 'Chapter nine. The dragon is winning.', 'Do you know where the maps are kept?', 'I came for one book. I now have eleven.'];

  function layer() { var G = L.G(); return mk(G.RW, G.RH); }
  function box(g, x0, y0, x1, y1, z0, z1, top, lf, rf) {
    poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lf); poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rf);
    poly(g, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top);
  }
  function shadowOn(g, cx, cy, rx, ry) { g.fillStyle = 'rgba(40,20,40,0.28)'; var c = P(cx, cy); for (var j = -ry; j <= ry; j++) { var w = Math.round(rx * Math.sqrt(1 - (j * j) / (ry * ry + 0.01))); g.fillRect(c[0] - w, c[1] + j, w * 2, 1); } }

  var ART = null;
  function paint() {
    L.setGeom(GEOM);
    if (ART && !ART._freed) return ART;
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY;
    var K = L.roomKit({
      seed: 2024, noWindow: true, door: { u0: 88 },
      planks: ['#9a663e', '#8a5a34', '#6e4428', '#4a2c1c', '#b88250'],
      rug: function (ix, iy) { if (ix > 3.6 && ix < 7.0 && iy > 4.35 && iy < 5.0) return (iy < 4.42 || iy > 4.93) ? GOLDD : '#2f5a4a'; return null; },
      wallPaint: function (F, D, len, lit, r2) {
        F(0, 0, len, WH, D(lit ? '#6e4630' : '#5e3a26'));
        F(0, 0, len, 2, WOODX);
        for (var u = 0; u < len; u += 4) F(u, 2, 1, WH - 2, D('#5a3420'));
        F(0, GZ + 8, len, 2, D(WOODH)); F(0, WH - 6, len, 6, D(WOOD)); F(0, WH - 2, len, 1, D(WOODH));
      }
    });
    var g = K.g, gg = K.gg, mg = K.mg, art = K.art, W = K.W, i, k, x, y, rb = rng(51);
    var add = function (s) { art.statics.push(s); return s; };
    var loreN = 0, BOOKC = ['#7a2e33', '#2f5a4a', '#4c2a88', '#a8433f', '#2f4a7a', '#8a6a30', '#5e3a26', '#3f7a78', '#6a4a2a'];
    // bookcases: back panel, uprights, boards, books; some books glow (lore)
    function bookcase(wall, a0, a1, z0, rows, rh, lit, loreEvery) {
      var d = 0.36, top = z0 + rows * rh + 4, pd = lit ? '#3a2218' : '#2a1810';
      poly(g, [W(wall, a0, 0, z0), W(wall, a1, 0, z0), W(wall, a1, 0, top), W(wall, a0, 0, top)], pd);
      for (var r = 0; r <= rows; r++) {
        var z = z0 + r * rh;
        poly(g, [W(wall, a0, 0, z), W(wall, a1, 0, z), W(wall, a1, d, z), W(wall, a0, d, z)], lit ? WOODH : WOOD);
        poly(g, [W(wall, a0, d, z), W(wall, a1, d, z), W(wall, a1, d, z - 2), W(wall, a0, d, z - 2)], WOODD);
        if (r === rows) break;
        var a = a0 + 0.08, n = 0;
        while (a < a1 - 0.1) {
          var p = W(wall, a, d * 0.5, z), hgt = rh - 4 - (rb() * 4 | 0), wdt = 2, glow = loreEvery && (n++ % loreEvery === loreEvery - 1) && rb() < 0.7;
          if (rb() < 0.06) { a += 0.25; continue; }
          var c = glow ? '#d8a040' : BOOKC[(rb() * BOOKC.length) | 0];
          if (rb() < 0.08 && !glow) { R(g, p[0] - 4, p[1] - 3, 9, 3, OUT); R(g, p[0] - 3, p[1] - 3, 7, 2, c); a += 0.4; continue; }   // a lying book
          R(g, p[0] - 1, p[1] - hgt, wdt + 1, hgt, OUT); R(g, p[0], p[1] - hgt + 1, wdt - 1 + (rb() < 0.5 ? 1 : 0), hgt - 1, c); R(g, p[0], p[1] - hgt + 3, 1, 1, glow ? '#fff6cf' : GOLDH);
          if (glow) { halo(mg, p[0] + 1, p[1] - hgt / 2, 6, '#ffd070', 0.55); var li = loreN++; add({ id: 'lore' + li, x: p[0] - 3, y: p[1] - hgt - 2, w: 7, h: hgt + 3, lore: li, stop: true, fn: function (sc, s) { openLore(s.lore); } }); }
          a += wdt / 16 + 0.07 + (rb() < 0.2 ? 0.05 : 0);
        }
      }
      [a0, a1].forEach(function (aa) { poly(g, [W(wall, aa, 0, z0), W(wall, aa, d, z0), W(wall, aa, d, top), W(wall, aa, 0, top)], lit ? WOOD : WOODD); });
      return top;
    }
    // ground floor stacks (left wall leaves room for the door to the Hall and the ladder)
    bookcase('L', 0.15, 2.4, 0, 4, 15, false, 6); bookcase('L', 3.6, 5.2, 0, 4, 15, false, 7);
    // v43: one book on the left stacks that will not come off the shelf: pull it, and the whole case swings (Underneath, js/under-ui.js)
    (function () {
      var bp = W('L', 4.9, 0.3, 15), hb = 13;
      R(g, bp[0] - 2, bp[1] - hb, 5, hb, OUT); R(g, bp[0] - 1, bp[1] - hb + 1, 3, hb - 1, '#5e3a26'); R(g, bp[0] - 1, bp[1] - hb + 3, 3, 1, GOLDH); R(g, bp[0], bp[1] - 6, 1, 2, GOLD);
      halo(mg, bp[0], bp[1] - 7, 5, '#ffd070', 0.25);
      var n = 0;
      art.statics.unshift({ id: 'swing-book', x: bp[0] - 7, y: bp[1] - hb - 6, w: 14, h: hb + 10, stop: true, fn: function (sc) {
        var U = GW.Under, found = !!(U && U.found && U.found('library')); n++;
        if (!found && n === 1) { sc.say('A book that will not come off the shelf: "A VERY SHORT HISTORY OF UNDERNEATH." It is glued in. Or hinged. You pull it a little, and something behind the case goes click.', bp[0], bp[1] - hb - 8, 'parch'); return; }
        sc.say(found ? 'You tip the very short history, the case swings, and down the wooden steps you go. Shh.' : 'You pull the book all the way. With a long, polite creak the whole bookcase swings out like a door. Behind it, wooden steps go down into a warm brown dark. From far below: the clink of teacups. Shh.', bp[0], bp[1] - hb - 8, 'parch');
        sc.findEgg('swinging-bookcase');
        if (U && U.down) U.down('library', 1300);
      } });
    })();
    bookcase('R', 0.15, 4.4, 0, 4, 15, true, 5); bookcase('R', 4.6, 8.85, 0, 4, 15, true, 7);
    // rolling ladder on the left wall
    var la = P(0.45, 2.6, 0), lb2 = P(0.15, 3.25, 66); line(g, la[0], la[1], lb2[0], lb2[1], WOODH); line(g, la[0] + 8, la[1] + 4, lb2[0] + 8, lb2[1] + 4, WOOD);
    for (k = 1; k < 12; k++) { var t1 = k / 12; line(g, la[0] + (lb2[0] - la[0]) * t1, la[1] + (lb2[1] - la[1]) * t1, la[0] + 8 + (lb2[0] - la[0]) * t1, la[1] + 4 + (lb2[1] - la[1]) * t1, WOODD); }
    add({ x: Math.min(la[0], lb2[0]) - 2, y: lb2[1], w: 18, h: la[1] - lb2[1] + 6, text: 'The rolling ladder. Its wheels squeak in the key of "be careful".' });
    // upper gallery (walkways along both walls) and the observatory loft (right, deeper)
    var gz = GZ;
    bookcase('L', 0.15, 6.6, gz + 2, 3, 15, false, 6); bookcase('R', 0.15, 4.3, gz + 2, 3, 15, true, 6);
    function slab(x0, y0, x1, y1) { box(g, x0, y0, x1, y1, gz - 6, gz, '#8a5a34', '#6e4428', '#4a2c1c'); for (var q = x0 + 0.3; q < x1; q += 0.3) { var a2 = P(q, y0, gz), b2 = P(q, y1, gz); line(g, a2[0], a2[1], b2[0], b2[1], '#7a4c2c'); } }
    slab(0, 0, 4.6, 1.1); slab(0, 1.1, 1.1, 6.8); slab(4.6, 0, 9, 2.4);
    function rail(pts) {
      for (var j = 0; j + 1 < pts.length; j++) { var a = pts[j], b = pts[j + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.35));
        for (var q = 0; q <= n; q++) { var px = a[0] + (b[0] - a[0]) * q / n, py = a[1] + (b[1] - a[1]) * q / n, p0 = P(px, py, gz), p1 = P(px, py, gz + 11); line(g, p0[0], p0[1], p1[0], p1[1], q % 3 ? WOODD : GOLDD); }
        var t0 = P(a[0], a[1], gz + 11), t1b = P(b[0], b[1], gz + 11); line(g, t0[0], t0[1], t1b[0], t1b[1], WOODH); line(g, t0[0], t0[1] + 1, t1b[0], t1b[1] + 1, WOODD); }
    }
    // pillars under the gallery corners (stone columns, not stilts: they rest on the library floor)
    [[1.1, 6.8], [4.6, 2.4], [1.1, 3.6]].forEach(function (c) { var b0 = P(c[0], c[1], 0); for (y = 0; y < gz - 6; y++) { R(g, b0[0] - 3, b0[1] - y, 6, 1, y % 9 === 0 ? '#a8987c' : '#cdbb98'); R(g, b0[0] + 2, b0[1] - y, 1, 1, '#978b7d'); } R(g, b0[0] - 4, b0[1] - 3, 8, 3, '#978b7d'); R(g, b0[0] - 4, b0[1] - gz + 4, 8, 3, '#d8cfbe'); });
    // glass dome over the loft is in the overlays; telescope and star chart up on the loft
    var tp = P(8.0, 1.0, gz); [[-6, 0], [5, 0], [0, 4]].forEach(function (o) { line(g, tp[0] + o[0], tp[1] + o[1], tp[0], tp[1] - 16, IRON[1]); });
    for (k = 0; k < 18; k++) { var tx = tp[0] - 4 + k, ty = tp[1] - 14 - k * 1.2; R(g, tx, ty - 3, 4, 4, k > 14 ? '#e8c860' : k % 6 === 0 ? GOLDD : GOLD); R(g, tx, ty - 3, 4, 1, GOLDH); }
    R(g, tp[0] - 7, tp[1] - 14, 4, 3, GOLDD);
    add({ id: 'telescope', x: tp[0] - 10, y: tp[1] - 40, w: 30, h: 42, stop: true, fn: function () { openTelescope(); } });
    var ct = P(6.0, 0.05, gz + 14); poly(g, [P(5.4, 0.04, gz + 40), P(6.8, 0.04, gz + 40), P(6.8, 0.04, gz + 14), P(5.4, 0.04, gz + 14)], '#1e2a4a');
    for (k = 0; k < 14; k++) { var cs = P(5.5 + rb() * 1.2, 0.05, gz + 16 + rb() * 22); R(g, cs[0], cs[1], 1, 1, '#fff6cf'); } line(g, ct[0] - 6, ct[1] - 14, ct[0] + 4, ct[1] - 20, '#a8beff');
    add({ x: P(5.4, 0.04, gz + 40)[0], y: P(5.4, 0.04, gz + 40)[1], w: 24, h: 30, text: 'A star chart, inked in silver. Someone has added a tiny drawing of the Hall cat to The Kettle.' });
    // spiral stair (front right) from the floor up to the loft
    var sc0 = [7.85, 3.35], rS = 0.75;
    var stL = layer(), sg2 = stL.g;
    var NS = 22, pole0 = P(sc0[0], sc0[1], 0), rO = 0.95;
    for (k = 0; k < NS; k++) {
      var a0 = -Math.PI * 0.35 + k * 0.4, a1 = a0 + 0.46, z2 = 4 + k * ((gz - 4) / (NS - 1));
      var e0 = P(sc0[0] + Math.cos(a0) * rO, sc0[1] + Math.sin(a0) * rO, z2), e1 = P(sc0[0] + Math.cos(a1) * rO, sc0[1] + Math.sin(a1) * rO, z2), cc = P(sc0[0], sc0[1], z2);
      poly(sg2, [e0, e1, [e1[0], e1[1] + 4], [e0[0], e0[1] + 4]], '#3a2218');                 // outer stringer
      poly(sg2, [cc, e0, e1], k % 2 ? '#e0b078' : '#c89058'); line(sg2, cc[0], cc[1], e0[0], e0[1], '#5a3420'); line(sg2, e0[0], e0[1], e1[0], e1[1], '#f0c890');
      R(sg2, e1[0], e1[1] - 12, 1, 12, IRON[2]);
    }
    for (k = 0; k <= 90; k++) { var aR = -Math.PI * 0.35 + k * 0.1, pr = P(sc0[0] + Math.cos(aR) * rO, sc0[1] + Math.sin(aR) * rO, 16 + k * ((gz - 4) / 90)); R(sg2, pr[0], pr[1], 2, 2, k % 3 ? GOLD : GOLDD); }
    R(sg2, pole0[0] - 2, pole0[1] - gz - 12, 4, gz + 12, IRON[2]); R(sg2, pole0[0] - 2, pole0[1] - gz - 12, 1, gz + 12, IRON[0]); R(sg2, pole0[0] - 3, pole0[1] - gz - 16, 6, 4, GOLD);
    art.stairTex = stL.c;
    add({ x: P(sc0[0] - rS, sc0[1], gz)[0] - 4, y: P(sc0[0], sc0[1] - rS, gz + 12)[1], w: 40, h: 96, text: 'The spiral stair to the observatory loft. Forty-one steps up, forty-two down (nobody knows why).' });
    rail([[1.1, 6.8], [1.1, 1.1], [4.6, 1.1], [4.6, 2.4], [7.0, 2.4]]); rail([[8.7, 2.4], [9, 2.4]]);
    // dome-loft lantern and lamps
    var lp = P(6.6, 0.12, gz + 46); line(g, lp[0], lp[1] - 10, lp[0], lp[1], IRON[2]); R(g, lp[0] - 3, lp[1], 7, 8, IRON[2]); R(g, lp[0] - 2, lp[1] + 1, 5, 6, '#ffd98a'); halo(gg, lp[0], lp[1] + 4, 34, '#ffc070', 0.5);
    // orrery on a pedestal (back left of the ground floor); planets are animated sprites
    shadowOn(g, 2.7, 2.2, 14, 5); var op = P(2.7, 2.2, 0); R(g, op[0] - 5, op[1] - 3, 10, 3, GOLDD); R(g, op[0] - 2, op[1] - 20, 4, 18, GOLDD); R(g, op[0] - 2, op[1] - 20, 1, 18, GOLD);
    [16, 11, 7].forEach(function (rr) { for (var a3 = 0; a3 < 6.28; a3 += 0.06) R(g, Math.round(op[0] + Math.cos(a3) * rr), Math.round(op[1] - 24 + Math.sin(a3) * rr * 0.45), 1, 1, a3 > 3.14 ? GOLDD : 'rgba(242,196,78,0.55)'); });
    art.orrery = [op[0], op[1] - 24];
    add({ id: 'orrery', x: op[0] - 18, y: op[1] - 36, w: 36, h: 36, texts: ['The orrery ticks along with the day. The little green planet is called Pebble. Nobody remembers why.', 'Brass worlds on brass arms. The third one wobbles; the archivist says it is "thinking".'], fn: function (sc) { sc.orrSpin = 2500; }, first: true });
    // the cursed tome on a chained stand (egg): moss-green with brass teeth on the clasp
    shadowOn(g, 6.7, 6.45, 9, 3); var cp = P(6.7, 6.45, 0); R(g, cp[0] - 4, cp[1] - 14, 8, 14, WOODD); R(g, cp[0] - 7, cp[1] - 16, 14, 3, WOOD);
    [[-8, 5], [8, 5], [-5, 9]].forEach(function (o) { line(g, cp[0] + (o[0] > 0 ? 4 : -4), cp[1] - 15, cp[0] + o[0], cp[1] + o[1] - 4, IRON[0]); R(g, cp[0] + o[0] - 1, cp[1] + o[1] - 5, 3, 2, IRON[1]); });
    art.tomeAt = [cp[0], cp[1] - 16];
    art.statics.unshift({ x: cp[0] - 10, y: cp[1] - 30, w: 20, h: 18, egg: 'cursed-tome', fn: function (sc) { sc.tomeT = 1200; }, text: 'The chained tome SNAPS at you! Brass teeth, mossy cover, terrible manners.' });
    art.eggs['cursed-tome'] = { sx: cp[0] + 9, sy: cp[1] - 28 };
    // the glowing shard under a glass bell on a pedestal (egg)
    shadowOn(g, 2.9, 6.35, 8, 3); var sp = P(2.9, 6.35, 0);
    R(g, sp[0] - 5, sp[1] - 18, 10, 18, '#cdbb98'); R(g, sp[0] - 5, sp[1] - 18, 2, 18, '#e0d0b0'); R(g, sp[0] + 3, sp[1] - 18, 2, 18, '#a8987c'); R(g, sp[0] - 7, sp[1] - 20, 14, 3, '#d8cfbe'); R(g, sp[0] - 7, sp[1] - 2, 14, 2, '#a8987c');
    for (y = 0; y < 18; y++) { var bw = y < 4 ? 3 + y : 7; R(g, sp[0] - bw, sp[1] - 38 + y, 1, 1, 'rgba(220,240,255,0.7)'); R(g, sp[0] + bw, sp[1] - 38 + y, 1, 1, 'rgba(220,240,255,0.5)'); }
    R(g, sp[0] - 2, sp[1] - 39, 5, 1, 'rgba(220,240,255,0.8)'); R(g, sp[0] - 4, sp[1] - 34, 1, 6, 'rgba(255,255,255,0.8)');
    halo(mg, sp[0], sp[1] - 28, 14, '#b46ae0', 0.6);
    art.shardAt = [sp[0], sp[1] - 28];
    art.statics.unshift({ x: sp[0] - 9, y: sp[1] - 42, w: 18, h: 42, egg: 'glowing-shard', text: 'A violet shard hums under the glass. It feels like a small piece of a much bigger, much shinier thing.' });
    art.eggs['glowing-shard'] = { sx: sp[0] + 8, sy: sp[1] - 40 };
    // lectern with an open lore book (front right)
    var lc = P(7.4, 5.6, 0); shadowOn(g, 7.4, 5.6, 8, 3); R(g, lc[0] - 2, lc[1] - 18, 4, 18, WOOD); R(g, lc[0] - 5, lc[1] - 2, 10, 2, WOODD);
    poly(g, [[lc[0] - 9, lc[1] - 18], [lc[0] + 9, lc[1] - 18], [lc[0] + 7, lc[1] - 25], [lc[0] - 7, lc[1] - 25]], WOODD);
    poly(g, [[lc[0] - 8, lc[1] - 19], [lc[0], lc[1] - 20], [lc[0], lc[1] - 26], [lc[0] - 7, lc[1] - 25]], '#fbf3da'); poly(g, [[lc[0], lc[1] - 20], [lc[0] + 8, lc[1] - 19], [lc[0] + 7, lc[1] - 25], [lc[0], lc[1] - 26]], '#efe2c0');
    halo(mg, lc[0], lc[1] - 23, 12, '#ffd070', 0.5);
    art.statics.unshift({ id: 'lectern', x: lc[0] - 10, y: lc[1] - 28, w: 20, h: 28, stop: true, fn: function () { openLore(Math.floor(Math.random() * LORE.length)); } });
    // the storybook stand, front right at the foot of the stair (the book itself is a floating sprite)
    shadowOn(g, 8.6, 5.2, 10, 4); var bk = P(8.6, 5.2, 0);
    R(g, bk[0] - 7, bk[1] - 3, 14, 4, OUT); R(g, bk[0] - 6, bk[1] - 3, 12, 3, WOODD); R(g, bk[0] - 6, bk[1] - 3, 12, 1, WOODH);
    R(g, bk[0] - 3, bk[1] - 12, 6, 10, OUT); R(g, bk[0] - 2, bk[1] - 12, 4, 10, WOOD); R(g, bk[0] - 2, bk[1] - 12, 1, 10, WOODH); R(g, bk[0] - 2, bk[1] - 8, 4, 1, GOLD);
    R(g, bk[0] - 9, bk[1] - 16, 18, 5, OUT); R(g, bk[0] - 8, bk[1] - 15, 16, 3, '#6a3ab0'); R(g, bk[0] - 8, bk[1] - 15, 16, 1, '#9a6ae0');
    for (k = 0; k < 6; k++) R(g, bk[0] - 8 + k * 3, bk[1] - 12, 1, 2, GOLD);   // the cloth's gold fringe
    halo(mg, bk[0], bk[1] - 26, 22, '#ffd070', 0.5);
    art.storyAt = [bk[0], bk[1] - 17];
    art.statics.unshift({ id: 'storybook', x: bk[0] - 13, y: bk[1] - 39, w: 26, h: 40, stop: true, fn: function () { openStorybook(); } });
    // furniture with own depth: archivist's desk, two reading desks
    var pieces = {};
    function desk(name, x0, y0, x1, y1, lamp) {
      var l = layer(), q = l.g; shadowOn(q, (x0 + x1) / 2, y1, Math.round((x1 - x0) * 10), 5);
      [[x0 + 0.08, y1 - 0.08], [x1 - 0.08, y1 - 0.08], [x0 + 0.08, y0 + 0.08], [x1 - 0.08, y0 + 0.08]].forEach(function (p) { box(q, p[0] - 0.05, p[1] - 0.05, p[0] + 0.05, p[1] + 0.05, 0, 17, WOOD, WOOD, WOODD); });
      box(q, x0, y0, x1, y1, 15, 18, '#7a4c2c', '#8a5a3a', '#5e3a26'); poly(q, [P(x0 + 0.1, y0 + 0.08, 18), P(x1 - 0.1, y0 + 0.08, 18), P(x1 - 0.1, y1 - 0.08, 18), P(x0 + 0.1, y1 - 0.08, 18)], '#2f5a4a');
      for (var b = 0; b < 3; b++) { var bp = P(x0 + 0.3 + b * (x1 - x0 - 0.5) / 2, (y0 + y1) / 2, 18); R(q, bp[0] - 4, bp[1] - 2, 8, 3, OUT); R(q, bp[0] - 3, bp[1] - 2, 3, 2, '#fbf3da'); R(q, bp[0], bp[1] - 2, 3, 2, '#efe2c0'); }
      if (lamp) { var lp2 = P(x1 - 0.25, y0 + 0.2, 18); R(q, lp2[0] - 3, lp2[1] - 2, 6, 2, GOLDD); R(q, lp2[0], lp2[1] - 12, 1, 10, GOLDD); R(q, lp2[0] - 4, lp2[1] - 15, 8, 4, '#3f7a3a'); R(q, lp2[0] - 3, lp2[1] - 12, 6, 1, '#ffe0a0'); halo(gg, lp2[0], lp2[1] - 8, 26, '#ffd070', 0.55); }
      pieces[name] = l.c;
    }
    desk('front', 1.9, 3.95, 3.4, 4.6, true); desk('deskA', 4.2, 3.75, 6.0, 4.25, true); desk('deskB', 4.2, 5.55, 6.0, 6.05, true);
    var bl = P(3.1, 4.25, 18); add({ x: bl[0] - 5, y: bl[1] - 8, w: 10, h: 9, text: 'A brass bell and a sign: "Ring for assistance. Ring twice for a strongly worded shush."' });
    // v14: the left-wall door leads back into the Wizard Hall (same footprint as the Hall's own left-wall doors)
    art.statics.unshift({ id: 'hall-door', x: P(0.1, 6.95, 0)[0] - 2, y: P(0.1, 5.6, 62)[1], w: 26, h: 66, stop: true, fn: function (sc) {
      var ok = false; try { ok = GW.Interior.go && GW.Interior.rooms().indexOf('hall') >= 0; } catch (e) { ok = false; }
      if (ok) GW.Interior.go('hall'); else if (sc && sc.say) sc.say('The door back to the Wizard Hall.'); } });
    art.pieces = pieces;
    art.boxes = { front: [1.9, 3.95, 3.4, 4.6], deskA: [4.2, 3.75, 6.0, 4.25], deskB: [4.2, 5.55, 6.0, 6.05] };
    L.finishKit(K);
    var PL = mk(12, 3); R(PL.g, 0, 0, 3, 3, '#5aa852'); R(PL.g, 3, 0, 3, 3, '#d86a2a'); R(PL.g, 6, 0, 3, 3, '#7fb0ff'); R(PL.g, 9, 0, 3, 3, '#e8c860'); art.planetTex = PL.c;
    var SN = mk(5, 5); R(SN.g, 1, 0, 3, 5, '#e8a830'); R(SN.g, 0, 1, 5, 3, '#e8a830'); R(SN.g, 1, 1, 3, 3, '#ffd860'); R(SN.g, 2, 2, 1, 1, '#fff4b8'); art.sunTex = SN.c;   // v22.2: a plain gold sun (it used to borrow the egg-spark sprite and looked like a tappable egg)
    var TM = mk(28, 12);
    for (k = 0; k < 2; k++) { var bx = k * 14; R(TM.g, bx + 1, 2, 12, 9, OUT); R(TM.g, bx + 2, 3, 10, 7, '#4f7a3a'); R(TM.g, bx + 2, 3, 10, 1, '#7aa86a'); R(TM.g, bx + 2, 9, 10, 1, '#efe2c0');
      if (k) { R(TM.g, bx + 2, 0, 10, 3, '#4f7a3a'); R(TM.g, bx + 1, 0, 12, 1, OUT); for (var tt2 = 0; tt2 < 5; tt2++) { R(TM.g, bx + 3 + tt2 * 2, 3, 1, 2, GOLDH); R(TM.g, bx + 3 + tt2 * 2, 8, 1, 1, GOLDH); } }
      else { R(TM.g, bx + 6, 5, 3, 3, GOLD); R(TM.g, bx + 7, 6, 1, 1, OUT); for (var t3 = 0; t3 < 5; t3++) R(TM.g, bx + 3 + t3 * 2, 9, 1, 1, GOLDH); R(TM.g, bx + 4, 4, 1, 1, '#2a4a20'); } }
    art.tomeTex = TM.c;
    var SH = mk(7, 9); poly(SH.g, [[3, 0], [6, 4], [3, 9], [0, 4]], '#b46ae0'); poly(SH.g, [[3, 0], [6, 4], [3, 5]], '#d8b0ff'); R(SH.g, 2, 3, 1, 2, '#ffffff'); art.shardTex = SH.c;
    var SB = mk(20, 19), bg2 = SB.g;   // the storybook: purple cover, gold corners, a small crown with one blue stone
    R(bg2, 0, 1, 20, 18, OUT); R(bg2, 1, 2, 3, 16, '#3a1f6a'); R(bg2, 4, 2, 13, 15, '#5a32a0'); R(bg2, 4, 2, 13, 1, '#8a5ad0'); R(bg2, 17, 3, 2, 14, '#efe2c0'); R(bg2, 18, 3, 1, 14, '#c8b890'); R(bg2, 4, 17, 14, 1, '#efe2c0');
    R(bg2, 1, 4, 3, 1, GOLD); R(bg2, 1, 15, 3, 1, GOLD); [[4, 2], [15, 2], [4, 15], [15, 15]].forEach(function (c) { R(bg2, c[0], c[1], 2, 2, GOLD); });
    R(bg2, 7, 10, 7, 2, GOLD); R(bg2, 7, 12, 7, 1, GOLDD); R(bg2, 7, 7, 1, 3, GOLD); R(bg2, 13, 7, 1, 3, GOLD); R(bg2, 10, 6, 1, 4, GOLDH); R(bg2, 8, 9, 5, 1, GOLD); R(bg2, 10, 10, 1, 1, '#6ab8ff');
    art.storyTex = SB.c;
    var GL = mk(5, 5); R(GL.g, 2, 0, 1, 5, '#ffe9a0'); R(GL.g, 0, 2, 5, 1, '#ffe9a0'); R(GL.g, 2, 2, 1, 1, '#ffffff'); art.glintTex = GL.c;
    ART = art;
    return art;
  }

  function overlays() {
    var G = L.G(), NX = G.NX, NY = G.NY, WH = G.WH, OX = G.OX, OY = G.OY, out = {};
    function shearInto(Lc, src, left) { for (var u = 0; u < src.width; u++) Lc.g.drawImage(src, u, 0, 1, WH, left ? OX - 1 - u : OX + u, OY + Math.floor(u / 2) - WH, 1, WH); }
    function variant(kind) {
      var Lc = mk(G.RW, G.RH), w = mk(NX * 16, WH), g = w.g, r = rng(9), u0 = 74, u1 = 142, v0 = GZ + 12, y, u;
      var sky = kind === 'day' ? ['#7fb8e8', '#d0e8f8'] : kind === 'dusk' ? ['#4a3a8a', '#f0a080'] : ['#0a0a2a', '#262264'];
      for (y = 0; y < WH - v0 - 2; y++) R(g, u0, 2 + y, u1 - u0, 1, mix(sky[0], sky[1], y / (WH - v0)));
      if (kind === 'night') for (u = u0; u < u1; u += 2) if (r() < 0.3) R(g, u, 3 + (r() * (WH - v0 - 6)) | 0, 1, 1, r() < 0.2 ? '#ffe9a0' : '#e8eefc');
      if (kind === 'night') { R(g, 120, 10, 6, 6, '#fff2c0'); R(g, 122, 9, 5, 5, sky[0]); }
      for (u = u0; u <= u1; u += 11) R(g, u, 2, 1, WH - v0 - 2, '#5a4a2a');
      for (y = 2; y < WH - v0; y += 12) R(g, u0, y, u1 - u0, 1, '#5a4a2a');
      R(g, u0 - 1, 1, u1 - u0 + 2, 2, GOLDD);
      shearInto(Lc, w.c, false); return Lc.c;
    }
    out.day = variant('day'); out.dusk = variant('dusk'); out.night = variant('night');
    var D = mk(G.RW, G.RH), dw = mk(NY * 16, WH);
    for (var u = 90; u < 110; u++) { var rr = 10, dx = u + 0.5 - 100, top = 2 + 44 - rr + Math.sqrt(Math.max(0, rr * rr - dx * dx)); R(dw.g, u, WH - Math.round(top), 1, Math.round(top) - 2, u > 104 ? '#6a4026' : '#1a1222'); }
    shearInto(D, dw.c, true); out.door = D.c;
    var S2 = mk(G.RW, G.RH); poly(S2.g, [P(4.8, 0, GZ + 60), P(8.6, 0, GZ + 60), P(8.8, 2.2, GZ), P(5.0, 2.4, GZ)], 'rgba(255,230,170,0.35)'); out.shaft = S2.c;
    return out;
  }

  function inLibIds(t) {
    var ids = null;
    try { if (GW.Activities && typeof GW.Activities.inLibrary === 'function') ids = GW.Activities.inLibrary(); } catch (e) { ids = null; }
    if (!ids) { ids = []; if (t >= 0.42 && t < 0.55) ids.push('scholar'); }
    return ids || [];
  }
  function readersOn(t) { return t >= 0.30 && t < 0.70; }

  GW.Interior.addRoom({
    key: 'library', geom: GEOM, building: null, foot: { x0: -9, y0: -9, x1: -9, y1: -9 },
    zonePoly: function () { return [[-1e6, -1e6], [-1e6 + 1, -1e6], [-1e6, -1e6 + 1]]; },   // no village door: reached through the Hall
    signAt: function () { return { x: -99999, y: -99999 }; },
    title: 'The Castle Library', sub: 'Library & Observatory', subClosed: 'After hours: the books are sleeping',
    paint: paint, overlays: overlays,
    closed: function (sc) { var v = sc.people[0]; return v && v.away && !v.leaving; },
    build: function (sc, art) {
      var A = sc.A, T0 = 'gwi-library-', cr = L.crisp;
      L.S.modalOpen = function () { return !!M.el; }; L.S.modalClose = modalClose;
      sc.events.once('shutdown', function () { modalClose(); });
      Object.keys(art.pieces).forEach(function (k) { cr(sc, T0 + k, art.pieces[k]); });
      cr(sc, T0 + 'stair', art.stairTex); sc.frames(cr(sc, T0 + 'planet', art.planetTex), 4, 3, 3); sc.frames(cr(sc, T0 + 'tome', art.tomeTex), 2, 14, 12); cr(sc, T0 + 'shard', art.shardTex); cr(sc, T0 + 'sun', art.sunTex);
      var dep = function (x, y) { return 100 + (x + y) * 10; };
      sc.pieces = {
        front: A(sc.add.image(0, 0, T0 + 'front').setOrigin(0, 0).setDepth(dep(3.4, 4.6))),
        deskA: A(sc.add.image(0, 0, T0 + 'deskA').setOrigin(0, 0).setDepth(dep(6.0, 4.25))),
        deskB: A(sc.add.image(0, 0, T0 + 'deskB').setOrigin(0, 0).setDepth(dep(6.0, 6.05)))
      };
      A(sc.add.image(0, 0, T0 + 'stair').setOrigin(0, 0).setDepth(2.4));
      sc.boxes = Object.keys(art.boxes).map(function (k) { var b = art.boxes[k]; return { x0: b[0], y0: b[1], x1: b[2], y1: b[3], img: sc.pieces[k] }; });
      sc.planets = [0, 1, 2, 3].map(function (i) { return A(sc.add.image(0, 0, T0 + 'planet', 'f' + i).setDepth(dep(2.7, 2.2) + 1)); });
      sc.sun = A(sc.add.image(art.orrery[0], art.orrery[1], T0 + 'sun').setDepth(dep(2.7, 2.2) + 0.9));
      sc.tome = A(sc.add.image(art.tomeAt[0], art.tomeAt[1], T0 + 'tome', 'f0').setOrigin(0.5, 1).setDepth(dep(6.7, 6.45))); sc.tomeT = 0; sc.rattleT = 3000;
      sc.shard = A(sc.add.image(art.shardAt[0], art.shardAt[1], T0 + 'shard').setDepth(dep(2.9, 6.35)));
      cr(sc, T0 + 'story', art.storyTex); cr(sc, T0 + 'glint', art.glintTex);
      sc.story = A(sc.add.image(art.storyAt[0], art.storyAt[1], T0 + 'story').setOrigin(0.5, 1).setDepth(dep(8.6, 5.2)));
      sc.storyGl = [0, 1, 2].map(function () { return A(sc.add.image(art.storyAt[0], art.storyAt[1], T0 + 'glint').setDepth(dep(8.6, 5.2) + 1).setAlpha(0)); });
      sc.orrSpin = 0; sc.orrA = 0;
      sc.readers = READERS.map(function (s, i) {
        var sheet = L.paintPerson(s.look), tex = cr(sc, 'gwi-p-' + s.look.key, sheet.c);
        Object.keys(sheet.frames).forEach(function (k) { sheet.frames[k].list.forEach(function (fr) { if (!tex.has(fr.n)) tex.add(fr.n, 0, fr.x, fr.y, 26, 36); }); });
        var seat = SEATS[i], p = P(seat[0], seat[1], -1);
        return { s: s, sheet: sheet, a: 0, ph: i * 3.3, img: A(sc.add.image(p[0], p[1], 'gwi-p-' + s.look.key, 'read-down-0').setOrigin(0.5, 1).setDepth(sc.depthAt(seat[0], seat[1])).setAlpha(0)) };
      });
      var ip = P(6.5, 2.95, 0); sc.ilo = sc.textures.exists('gw-char-scholar') ? { a: 0, img: A(sc.add.image(ip[0], ip[1], 'gw-char-scholar', 'read-0').setOrigin(0.5, 1).setDepth(sc.depthAt(6.5, 2.95)).setAlpha(0)) } : null;
      sc.dyn.push(function (ax, ay) {
        var i;
        if (sc.ilo && sc.ilo.a > 0.5 && ax > sc.ilo.img.x - 10 && ax < sc.ilo.img.x + 10 && ay > sc.ilo.img.y - 34 && ay < sc.ilo.img.y) return { kind: 'static', s: { x: sc.ilo.img.x - 9, y: sc.ilo.img.y - 36, w: 18, h: 4, kind: 'velda', texts: ['Fascinating. This scroll is upside down, and still fascinating.', 'The archivist lets me read the old charters. Bliss.'], info: function () { return { name: 'Brother Ilo', role: 'Scholar', activity: 'Reading in the Castle Library' }; } } };
        for (i = 0; i < sc.readers.length; i++) { var st = sc.readers[i]; if (st.a < 0.5) continue; if (ax > st.img.x - 8 && ax < st.img.x + 8 && ay > st.img.y - 34 && ay < st.img.y - 14) return { kind: 'static', s: { x: st.img.x - 8, y: st.img.y - 36, w: 16, h: 4, kind: 'velda', text: READER_LINES[i], info: function () { return { name: st.s.name, role: 'Student', activity: 'Reading in the Library' }; } } }; }
        return null;
      });
    },
    tick: function (sc, dt, t, time) {
      var k = Math.min(1, dt / 400), on = readersOn(t), ids = inLibIds(t), o = sc.art.orrery;
      if (L.S.lastT != null && t < L.S.lastT - 0.5) L.S.day = (L.S.day || 0) + 1; L.S.lastT = t;
      if (sc.orrSpin > 0) sc.orrSpin -= dt;
      sc.orrA += (sc.orrSpin > 0 ? 3 : 0.02) * dt / 1000;
      [16, 11, 7, 16].forEach(function (rr, i) { var a = t * Math.PI * 2 * [1, 3, 7, 0.5][i] + sc.orrA * (i + 1) + i * 1.7; sc.planets[i].setPosition(Math.round(o[0] + Math.cos(a) * rr), Math.round(o[1] + Math.sin(a) * rr * 0.45) - (i === 3 ? 3 : 0)).setDepth(100 + 49 + (Math.sin(a) > 0 ? 1.2 : 0.4)); });
      sc.sun.setAlpha(0.85 + 0.15 * Math.sin(time / 500));
      sc.shard.y = sc.art.shardAt[1] + Math.sin(time / 500) * 1.5; sc.shard.setAngle ? sc.shard.setAngle(Math.sin(time / 700) * 8) : 0;
      sc.story.y = sc.art.storyAt[1] - 2 - Math.round(1.5 + 1.5 * Math.sin(time / 650));
      sc.storyGl.forEach(function (q, i) { var p = (time / 2600 + i / 3) % 1, n = Math.floor(time / 2600 + i / 3); q.setPosition(sc.art.storyAt[0] + [-12, 11, -7, 13, 4][(n + i * 2) % 5], Math.round(sc.art.storyAt[1] - 6 - p * 18)).setAlpha(Math.sin(p * Math.PI) * 0.9); });
      sc.rattleT -= dt; if (sc.rattleT <= 0) { sc.rattleT = 4000 + Math.random() * 5000; sc.tomeT = Math.max(sc.tomeT, 500); }
      if (sc.tomeT > 0) { sc.tomeT -= dt; sc.tome.x = sc.art.tomeAt[0] + (Math.floor(time / 40) % 2 ? 1 : -1); sc.tome.setFrame(sc.tomeT > 700 || Math.floor(time / 120) % 2 ? 'f1' : 'f0'); } else { sc.tome.x = sc.art.tomeAt[0]; sc.tome.setFrame('f0'); }
      sc.readers.forEach(function (st, j) {
        st.a += ((on ? 1 : 0) - st.a) * k; st.img.setAlpha(st.a).setVisible(st.a > 0.02);
        var fr = st.sheet.frames.read, f = fr.list[fr.seq[Math.floor(time / 1000 + st.ph) % fr.seq.length]]; st.img.setFrame(f.n);
      });
      if (sc.ilo) { var inn = ids.indexOf('scholar') >= 0; sc.ilo.a += ((inn ? 1 : 0) - sc.ilo.a) * k; sc.ilo.img.setAlpha(sc.ilo.a).setVisible(sc.ilo.a > 0.02); var nm = 'read-' + (Math.floor(time / 1500) % 2); if (sc.textures.get('gw-char-scholar').has(nm)) sc.ilo.img.setFrame(nm); }
    },
    people: [{
      name: 'Archivist Wenna Quill', role: 'Keeper of the Castle Library', look: WENNA, leaveAct: 'Locking up the library', awayAct: 'Gone to bed (the books are on their own)',
      present: function (t) { return t >= 0.2 && t < 0.95; },
      start: function (t) { return t >= 0.72 ? 'scope' : 'desk'; },
      spots: {
        door: { x: 0.8, y: 6.15, face: 'left' }, mid: { x: 3.6, y: 5.0 }, back: { x: 3.7, y: 2.9 }, aisleR: { x: 6.8, y: 4.9 },
        desk: { x: 2.65, y: 3.55, face: 'down', act: 'At the front desk, stamping returns', wait: [6000, 10000] },
        ladder: { x: 0.95, y: 2.95, face: 'up', anim: 'reach', act: 'Shelving books from the ladder', wait: [3200, 3200] },
        shelfR: { x: 6.2, y: 0.85, face: 'up', anim: 'reach', act: 'Shelving books', wait: [3200, 3200] },
        shush: { x: 5.1, y: 4.9, face: 'down', act: 'Shushing the readers', wait: [3000, 4000] },
        orrery: { x: 3.4, y: 2.6, face: 'left', act: 'Winding the orrery', wait: [4000, 4000] },
        stairB: { x: 6.85, y: 4.1 }, stairM: { x: 8.7, y: 3.4, z: 34 }, stairT: { x: 7.6, y: 2.25, z: GZ },
        scope: { x: 7.4, y: 1.15, z: GZ, face: 'up', act: 'Stargazing at the telescope', wait: [8000, 12000] },
        chart: { x: 6.0, y: 0.9, z: GZ, face: 'up', act: 'Updating the star chart', wait: [5000, 7000] }
      },
      edges: { door: ['mid'], mid: ['door', 'desk', 'back', 'shush', 'aisleR'], desk: ['mid', 'back'], back: ['mid', 'desk', 'ladder', 'orrery', 'shelfR'], ladder: ['back'], orrery: ['back'], shelfR: ['back', 'stairB'], shush: ['mid', 'aisleR'], aisleR: ['mid', 'shush', 'stairB'], stairB: ['aisleR', 'shelfR', 'stairM'], stairM: ['stairB', 'stairT'], stairT: ['stairM', 'scope', 'chart'], scope: ['stairT', 'chart'], chart: ['stairT', 'scope'] },
      next: function (at, t) {
        if (t >= 0.72) return at === 'scope' ? 'chart' : 'scope';
        var o = ['desk', 'desk', 'ladder', 'shelfR', 'orrery'].concat(readersOn(t) ? ['shush', 'shush'] : []).filter(function (s) { return s !== at; });
        return o[(Math.random() * o.length) | 0];
      },
      lines: {
        desk: ['Returns on the left, renewals on the right, overdue excuses in the bin.', 'Mind the date stamp. It bites back.'],
        reach: ['Starmoth Almanacs go... there. Obviously.', 'Who shelved the cookbooks with the curses? Again?'],
        shush: ['Shhh!', 'Shhhhhh. Thank you.', 'Inside voices. Inside THOUGHTS, ideally.'],
        orrery: ['Tick, tock, little worlds.'],
        scope: ['Clear skies tonight. The Lantern is bright.', 'Is that a comet, or a smudge? A smudge. Again.'],
        chart: ['One more star for The Moth.'],
        click: ['Welcome to the Library. Whisper, browse, and do not feed the chained one.', 'Wenna Quill, Archivist. Lore books glow; the rest just sulk on the shelf.', 'The observatory is up the stair. Do not lean on the telescope.', 'Have you met the storybook by the stair? It reads itself aloud. I have spoken to it about the volume.'],
        arrive: ['Morning, books. Behave.'], leave: ['Lights out. Goodnight, books.']
      }
    }]
  });
  GW.Interior.EGGS.push(
    { id: 'cursed-tome', room: 'library', label: 'A moss-green book with brass teeth on its clasp, chained to its stand. It snapped at you. Rude.' },
    { id: 'glowing-shard', room: 'library', label: 'A small violet shard floating under a glass bell. It hums like a piece of something much bigger.' }
  );
  GW.Interior.LORE = LORE;
})();
