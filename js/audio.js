/* Griffinwood Village - audio (Round B / v5)
 * Web Audio only: every sound is synthesised here (oscillators, noise, envelopes,
 * a generated reverb impulse and a small echo). No files, no URLs.
 *
 * API
 *   GW.Audio.install({ getTime, container })  adds the speaker toggle to the HUD
 *   GW.Audio.sfx(name)   'egg' | 'door' | 'close' | 'splash' | 'click' | 'page' | 'bubble' | v11 festival: 'fanfare' | 'whistle' | 'pop' | 'crackle'
 *   GW.Audio.isOn(), GW.Audio.setOn(bool), GW.Audio.toggle()
 *   GW.Audio.SONG        the tune as note data (original composition, see below)
 *   GW.Audio.setWeather({ rain, fog, indoor })  v10: rain ambience level 0..1 (from js/weather.js)
 *   GW.Audio.setRoomAmbience('dungeon' | null)  v12: an indoor room bed (dungeon: echoing drips, torch crackle, a distant slow snore); null on leaving. Silent unless sound is on.
 *   GW.Audio.roomCue('snore')  v12: swell the distant snore for a few seconds (Fluffikins tapped)
 *   GW.Audio.renderOffline({ seconds, night, ambience, rain, indoor, sampleRate })  test helper -> Promise<AudioBuffer>
 *
 * Muted by default. The AudioContext is created / resumed only inside a user gesture.
 * Everything is wrapped so that missing Web Audio, blocked storage or odd browsers never throw.
 */
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  var GW = root.GW = root.GW || {};

  var STORE_KEY = 'griffinwood-audio-v1';
  var LEVELS = { master: 0.8, music: 0.5, amb: 0.55, sfx: 0.9 };

  // ------------------------------------------------------------------------------------------
  // The tune: "Griffinwood Green", an original 16-bar piece in F major, 4/4 at 88 bpm
  // (16 bars x 4 beats = 64 beats = 43.6 s loop). Written for this game; the melody is a
  // fresh line built on a plain I-vi-IV-V style harmony, not taken from any existing work.
  // Each bar: "note beats, note beats, ..."  ('r' = rest). Bars must add up to 4 beats.
  // ------------------------------------------------------------------------------------------
  var SONG = {
    title: 'Griffinwood Green',
    bpm: 88,
    beatsPerBar: 4,
    melody: [
      'A4 1, C5 1, F5 1.5, E5 .5',      // 1  F
      'D5 2, A4 1, C5 1',               // 2  Dm
      'Bb4 1, D5 .5, C5 .5, Bb4 1, A4 1', // 3  Bb
      'G4 3, r 1',                      // 4  C
      'A4 1, C5 1, A5 1.5, G5 .5',      // 5  F
      'E5 2, C5 1, E5 1',               // 6  Am
      'D5 1, F5 .5, E5 .5, D5 1, Bb4 1',// 7  Bb
      'C5 3, r 1',                      // 8  C
      'F5 1.5, E5 .5, D5 1, A4 1',      // 9  Dm
      'Bb4 1, D5 1, F5 2',              // 10 Bb
      'E5 .5, F5 .5, G5 1, C5 1, A4 1', // 11 F
      'G4 1, Bb4 1, E5 2',              // 12 C7
      'D5 1.5, C5 .5, Bb4 1, D5 1',     // 13 Bb
      'F5 1, D5 1, Bb4 1, G4 1',        // 14 Gm7
      'A4 .5, Bb4 .5, C5 1, E5 1, G5 1',// 15 C
      'F5 3, r 1'                       // 16 F
    ],
    chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Bb', 'C', 'Dm', 'Bb', 'F', 'C7', 'Bb', 'Gm7', 'C', 'F']
  };
  // Chord voicings for the harp (root3, fifth3, root4, third4, fifth4/7th) and bass root/fifth.
  var CHORD_TONES = {
    F:   { harp: ['F3', 'C4', 'F4', 'A4', 'C5'], bass: ['F2', 'C3'], pad: ['A3', 'C4', 'F4'] },
    Dm:  { harp: ['D3', 'A3', 'D4', 'F4', 'A4'], bass: ['D2', 'A2'], pad: ['A3', 'D4', 'F4'] },
    Bb:  { harp: ['Bb2', 'F3', 'Bb3', 'D4', 'F4'], bass: ['Bb1', 'F2'], pad: ['Bb3', 'D4', 'F4'] },
    C:   { harp: ['C3', 'G3', 'C4', 'E4', 'G4'], bass: ['C2', 'G2'], pad: ['G3', 'C4', 'E4'] },
    C7:  { harp: ['C3', 'G3', 'Bb3', 'E4', 'G4'], bass: ['C2', 'G2'], pad: ['G3', 'Bb3', 'E4'] },
    Am:  { harp: ['A2', 'E3', 'A3', 'C4', 'E4'], bass: ['A1', 'E2'], pad: ['A3', 'C4', 'E4'] },
    Gm7: { harp: ['G2', 'D3', 'F3', 'Bb3', 'D4'], bass: ['G1', 'D2'], pad: ['F3', 'Bb3', 'D4'] }
  };
  var HARP_DAY = [0, 1, 2, 3, 4, 3, 2, 1];   // eighth notes
  var HARP_NIGHT = [0, 2, 3, 2];             // quarter notes, softer

  function noteToMidi(n) {
    var m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
    if (!m) return null;
    var base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    if (m[2] === '#') base++; else if (m[2] === 'b') base--;
    return base + (parseInt(m[3], 10) + 1) * 12;
  }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // Compile the song into a sorted event list (beats are relative to the loop start).
  function compileSong(song) {
    var ev = [], bpb = song.beatsPerBar, errors = [];
    song.melody.forEach(function (bar, bi) {
      var beat = 0;
      bar.split(',').forEach(function (tok) {
        var p = tok.trim().split(/\s+/), d = parseFloat(p[1]);
        if (p[0] !== 'r') {
          var midi = noteToMidi(p[0]);
          if (midi == null) errors.push('bad note ' + p[0]);
          ev.push({ beat: bi * bpb + beat, dur: d, voice: 'flute', midi: midi, vel: 0.9, layer: 'day' });
          // Night: only the longer notes, softer, so the line breathes and thins out.
          if (d >= 1) ev.push({ beat: bi * bpb + beat, dur: d, voice: 'flute', midi: midi, vel: 0.55, layer: 'night', soft: true });
        }
        beat += d;
      });
      if (Math.abs(beat - bpb) > 1e-6) errors.push('bar ' + (bi + 1) + ' has ' + beat + ' beats');
    });
    song.chords.forEach(function (name, bi) {
      var c = CHORD_TONES[name], b0 = bi * bpb;
      if (!c) { errors.push('unknown chord ' + name); return; }
      var harp = c.harp.map(noteToMidi);
      HARP_DAY.forEach(function (ix, k) {
        ev.push({ beat: b0 + k * 0.5, dur: 1.6, voice: 'harp', midi: harp[ix], vel: (k === 0 ? 0.75 : 0.5) + (k % 2 ? 0 : 0.08), layer: 'day' });
      });
      HARP_NIGHT.forEach(function (ix, k) {
        ev.push({ beat: b0 + k, dur: 2.2, voice: 'harp', midi: harp[ix], vel: k === 0 ? 0.6 : 0.38, layer: 'night' });
      });
      var bass = c.bass.map(noteToMidi);
      ev.push({ beat: b0, dur: 2, voice: 'bass', midi: bass[0], vel: 0.7, layer: 'day' });
      ev.push({ beat: b0 + 2, dur: 2, voice: 'bass', midi: bass[1], vel: 0.55, layer: 'day' });
      ev.push({ beat: b0, dur: 4, voice: 'bass', midi: bass[0], vel: 0.55, layer: 'night' });
      ev.push({ beat: b0, dur: 4, voice: 'pad', chord: c.pad.map(noteToMidi), vel: 0.5, layer: 'both' });
    });
    ev.sort(function (a, b) { return a.beat - b.beat; });
    var loopBeats = song.melody.length * bpb;
    return { events: ev, loopBeats: loopBeats, loopSeconds: loopBeats * 60 / song.bpm, errors: errors };
  }
  var COMPILED = compileSong(SONG);

  // Night factor from getTime(): 0 by day, 1 deep night, smooth through dusk and dawn.
  // v10: the old ramp ((c + 0.3) / 0.8) left the music 32% "night" at t = 0.25, which the
  // world draws as full morning light (GW.World.setDaylight: night = 0 there). The ramp now
  // follows the world's curve, starting a touch earlier so crickets and the night layer
  // still lead the dusk grade by a few seconds: 0.04 at 0.25/0.75, ~0.5 at 0.2/0.8, 1 by 0.1/0.9.
  function nightFactor(t) {
    if (typeof t !== 'number' || !isFinite(t)) return 0;
    var c = Math.cos(2 * Math.PI * (((t % 1) + 1) % 1)); // 1 at midnight, -1 at noon
    var x = Math.min(1, Math.max(0, (c + 0.1) / 0.85));
    return x * x * (3 - 2 * x);
  }

  // ------------------------------------------------------------------------------------------
  // Audio graph helpers
  // ------------------------------------------------------------------------------------------
  function makeNoise(ctx, seconds, brown) {
    var len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    // Crossfade the ends so looping the buffer never clicks.
    var f = Math.min(2048, len >> 2);
    for (var j = 0; j < f; j++) { var a = j / f; d[j] = d[j] * a + d[len - f + j] * (1 - a); }
    return buf;
  }
  function makeImpulse(ctx, seconds, decay) {
    var len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        var p = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - p, decay) * (i < 80 ? i / 80 : 1);
      }
    }
    return buf;
  }
  function panner(ctx, out, pan) {
    if (!ctx.createStereoPanner) return out;
    var p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(out); return p;
  }
  function env(g, t, a, peak, hold, rel) {
    // linear attack, hold, exponential release to silence
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + a + Math.max(0, hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + Math.max(0, hold) + rel);
  }

  // Build the full mixer on a context. Returns the node bag used by voices and ambience.
  function buildGraph(ctx, opts) {
    opts = opts || {};
    var g = { ctx: ctx };
    g.master = ctx.createGain(); g.master.gain.value = opts.master != null ? opts.master : 0;
    // Safety soft-clipper (transparent below 0.6). A DynamicsCompressor would add makeup gain.
    if (opts.limiter !== false && ctx.createWaveShaper) {
      var ws = ctx.createWaveShaper(), n = 2048, curve = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        var x = i / (n - 1) * 2 - 1, ax = Math.abs(x);
        curve[i] = ax <= 0.6 ? x : (x > 0 ? 1 : -1) * (0.6 + 0.38 * Math.tanh((ax - 0.6) / 0.38));
      }
      ws.curve = curve; g.master.connect(ws); ws.connect(ctx.destination);
    } else g.master.connect(ctx.destination);
    g.reverb = ctx.createConvolver(); if (opts.reverb !== false) g.reverb.buffer = makeImpulse(ctx, 2.2, 3);
    g.revOut = ctx.createGain(); g.revOut.gain.value = 0.32;
    g.reverb.connect(g.revOut); g.revOut.connect(g.master);
    // echo for the flute (dotted eighth)
    g.echo = ctx.createDelay(2); g.echo.delayTime.value = 0.75 * 60 / SONG.bpm;
    var fb = ctx.createGain(); fb.gain.value = 0.28;
    var echoTone = ctx.createBiquadFilter(); echoTone.type = 'lowpass'; echoTone.frequency.value = 2400;
    g.echoOut = ctx.createGain(); g.echoOut.gain.value = 0.22;
    g.echo.connect(echoTone); echoTone.connect(fb); fb.connect(g.echo);
    echoTone.connect(g.echoOut); g.echoOut.connect(g.master); g.echoOut.connect(g.reverb);

    function bus(level, rev) {
      var b = ctx.createGain(); b.gain.value = level; b.connect(g.master);
      if (rev) { var s = ctx.createGain(); s.gain.value = rev; b.connect(s); s.connect(g.reverb); }
      return b;
    }
    g.music = bus(LEVELS.music, 0.55);
    g.amb = bus(LEVELS.amb, 0.15);
    g.sfx = bus(LEVELS.sfx, 0.35);
    // music layers (crossfaded by night factor)
    g.layer = {};
    ['day', 'night', 'both'].forEach(function (k) {
      var l = ctx.createGain(); l.gain.value = k === 'night' ? 0 : 1; l.connect(g.music); g.layer[k] = l;
    });
    g.harpOut = { day: panner(ctx, g.layer.day, -0.2), night: panner(ctx, g.layer.night, -0.2) };
    g.noise = makeNoise(ctx, 2, false);
    g.brown = makeNoise(ctx, 4, true);
    return g;
  }

  // ------------------------------------------------------------------------------------------
  // Instruments
  // ------------------------------------------------------------------------------------------
  function harp(g, out, t, f, dur, vel) {
    var ctx = g.ctx, o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    var lp = ctx.createBiquadFilter(), a = ctx.createGain(), b = ctx.createGain();
    o1.type = 'triangle'; o1.frequency.value = f;
    o2.type = 'sine'; o2.frequency.value = f * 2.003;
    lp.type = 'lowpass'; lp.Q.value = 0.4;
    lp.frequency.value = Math.min(6000, f * 5);   // fixed: automating biquad cutoff per note is costly
    var pk = 0.16 * vel;
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(pk, t + 0.004);
    a.gain.exponentialRampToValueAtTime(pk * 0.35, t + 0.25);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.4);
    b.gain.setValueAtTime(0.0001, t); b.gain.linearRampToValueAtTime(pk * 0.35, t + 0.003);
    b.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o1.connect(a); o2.connect(b); a.connect(lp); b.connect(lp); lp.connect(out);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.5); o2.stop(t + 0.4);
  }
  function flute(g, out, t, f, dur, vel, soft) {
    var ctx = g.ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator();
    var lp = ctx.createBiquadFilter(), a = ctx.createGain(), h = ctx.createGain();
    var lfo = ctx.createOscillator(), dep = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f;
    h.gain.value = soft ? 0.12 : 0.3;
    lp.type = 'lowpass'; lp.frequency.value = soft ? f * 2.5 : f * 4; lp.Q.value = 0.7;
    lfo.frequency.value = 5.1; dep.gain.setValueAtTime(0, t);
    dep.gain.linearRampToValueAtTime(0, t + 0.22); dep.gain.linearRampToValueAtTime(f * 0.005, t + 0.6);
    lfo.connect(dep); dep.connect(o.frequency); dep.connect(o2.frequency);
    var len = Math.max(0.12, dur - 0.06), pk = 0.13 * vel;
    a.gain.setValueAtTime(0.0001, t);
    a.gain.linearRampToValueAtTime(pk, t + (soft ? 0.14 : 0.07));
    a.gain.linearRampToValueAtTime(pk * 0.82, t + len);
    a.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.28);
    o.connect(a); o2.connect(h); h.connect(a); a.connect(lp); lp.connect(out);
    if (g.echo && !soft) lp.connect(g.echo);
    // breath chiff at the start of each note
    var n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = g.noise; bp.type = 'bandpass'; bp.frequency.value = Math.min(8000, f * 3); bp.Q.value = 2.5;
    env(ng, t, 0.015, pk * (soft ? 0.12 : 0.25), 0.02, 0.1);
    n.connect(bp); bp.connect(ng); ng.connect(out);
    var end = t + len + 0.35;
    o.start(t); o2.start(t); lfo.start(t); n.start(t, Math.random()); o.stop(end); o2.stop(end); lfo.stop(end); n.stop(t + 0.2);
  }
  function bass(g, out, t, f, dur, vel) {
    var ctx = g.ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator(), a = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2;
    var h = ctx.createGain(); h.gain.value = 0.18;
    lp.type = 'lowpass'; lp.frequency.value = 600;
    var pk = 0.26 * vel;
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(pk, t + 0.02);
    a.gain.exponentialRampToValueAtTime(pk * 0.5, t + dur * 0.6);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3);
    o.connect(a); o2.connect(h); h.connect(a); a.connect(lp); lp.connect(out);
    o.start(t); o2.start(t); o.stop(t + dur + 0.35); o2.stop(t + dur + 0.35);
  }
  function pad(g, out, t, freqs, dur, vel) {
    var ctx = g.ctx, a = ctx.createGain(), lp = ctx.createBiquadFilter(), end = t + dur + 1.4;
    lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.3;
    var pk = 0.035 * vel;
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(pk, t + 0.9);
    a.gain.setValueAtTime(pk, t + dur - 0.1); a.gain.linearRampToValueAtTime(0.0001, end);
    freqs.forEach(function (f, i) {
      [-5, 5].forEach(function (cents) {
        var o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = cents + i;
        o.connect(a); o.start(t); o.stop(end + 0.05);
      });
    });
    a.connect(lp); lp.connect(out);
  }
  function playEvent(g, e, t, spb) {
    var out = g.layer[e.layer], dur = e.dur * spb;
    if (e.voice === 'flute') flute(g, out, t, mtof(e.midi), dur, e.vel, e.soft);
    else if (e.voice === 'harp') harp(g, g.harpOut[e.layer] || out, t, mtof(e.midi), dur, e.vel);
    else if (e.voice === 'bass') bass(g, out, t, mtof(e.midi), dur, e.vel);
    else if (e.voice === 'pad') pad(g, out, t, e.chord.map(mtof), dur, e.vel);
  }

  // ------------------------------------------------------------------------------------------
  // Ambience: continuous beds (breeze, water) + scattered events (birds, crickets, owl)
  // ------------------------------------------------------------------------------------------
  function startBeds(g, t0) {
    var ctx = g.ctx, beds = { nodes: [] };
    function lfo(freq, depth, target, offset) {
      var o = ctx.createOscillator(), d = ctx.createGain();
      o.frequency.value = freq; d.gain.value = depth; o.connect(d); d.connect(target);
      if (offset != null) target.value = offset;
      o.start(t0); beds.nodes.push(o); return o;
    }
    // breeze
    var bs = ctx.createBufferSource(); bs.buffer = g.noise; bs.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
    var bg = ctx.createGain(); bg.gain.value = 0.05;
    beds.breeze = ctx.createGain(); beds.breeze.gain.value = 0;
    lfo(0.07, 260, bp.frequency, 650); lfo(0.11, 0.035, bg.gain, 0.05); lfo(0.031, 0.02, bg.gain);
    bs.connect(bp); bp.connect(bg); bg.connect(beds.breeze); beds.breeze.connect(g.amb);
    bs.start(t0); beds.nodes.push(bs);
    // water lapping on the moat and dock
    var ws = ctx.createBufferSource(); ws.buffer = g.brown; ws.loop = true;
    var wl = ctx.createBiquadFilter(); wl.type = 'lowpass'; wl.frequency.value = 520;
    var wh = ctx.createBiquadFilter(); wh.type = 'highpass'; wh.frequency.value = 90;
    var wg = ctx.createGain(); wg.gain.value = 0.16;
    beds.water = ctx.createGain(); beds.water.gain.value = 0;
    lfo(0.23, 0.08, wg.gain, 0.16); lfo(0.37, 0.05, wg.gain); lfo(0.17, 160, wl.frequency);
    ws.connect(wh); wh.connect(wl); wl.connect(wg); wg.connect(panner(ctx, beds.water, 0.35)); beds.water.connect(g.amb);
    ws.start(t0); beds.nodes.push(ws);
    startRain(g, beds, t0, lfo);
    return beds;
  }
  // v10 rain bed: a high hiss (drops on leaves and stone), a mid patter band that gusts, and a
  // low wash. Silent (gain 0) until GW.Audio.setWeather({ rain }) raises it. Indoors the whole
  // bed goes through a closing low-pass so it sounds like rain on the roof outside.
  function startRain(g, beds, t0, lfo) {
    var ctx = g.ctx;
    beds.rain = ctx.createGain(); beds.rain.gain.value = 0;
    beds.rainTone = ctx.createBiquadFilter(); beds.rainTone.type = 'lowpass'; beds.rainTone.frequency.value = 7500; beds.rainTone.Q.value = 0.5;
    beds.rain.connect(beds.rainTone); beds.rainTone.connect(g.amb); g.rainOut = beds.rainTone;
    function band(buf, type1, f1, type2, f2, q, level, pan, offset) {
      var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
      var a = ctx.createBiquadFilter(); a.type = type1; a.frequency.value = f1; a.Q.value = q;
      var b = ctx.createBiquadFilter(); b.type = type2; b.frequency.value = f2; b.Q.value = 0.5;
      var gg = ctx.createGain(); gg.gain.value = level;
      s.connect(a); a.connect(b); b.connect(gg); gg.connect(panner(ctx, beds.rain, pan));
      s.start(t0, offset || 0); beds.nodes.push(s);
      return gg;
    }
    band(g.noise, 'highpass', 2600, 'lowpass', 7200, 0.5, 0.05, -0.25, 0);          // hiss, left
    band(g.noise, 'highpass', 3000, 'lowpass', 6400, 0.5, 0.04, 0.3, 1.1);          // hiss, right (other offset)
    var pat = band(g.noise, 'bandpass', 950, 'lowpass', 2400, 0.7, 0.07, 0, 0.5);   // patter
    lfo(0.09, 0.025, pat.gain, 0.07); lfo(0.023, 0.018, pat.gain);                 // slow gusts
    band(g.brown, 'lowpass', 420, 'highpass', 70, 0.6, 0.14, 0.1, 0);               // low wash
  }
  // single drop: a quick falling 'plip' (sine sweep) or a dry tick on wood/slate (noise click)
  function drip(g, t, level) {
    var out = panner(g.ctx, g.rainOut || g.amb, Math.random() * 1.8 - 0.9);
    if (Math.random() < 0.6) {
      var f = 1300 + Math.random() * 1700;
      tone(g, out, t, 'sine', f, f * 0.55, 0.035 * level, 0.002, 0.045);
    } else noiseHit(g, out, t, 'bandpass', 2800 + Math.random() * 2400, 4, 0.05 * level, 0.001, 0.025);
  }
  // v12 dungeon bed (events only, no always-on nodes: nothing to stop when the room closes).
  // A persistent echo bus (long dotted delay + dark lowpass feedback) is built lazily for the drips.
  function dungeonBus(g) {
    if (g.dung) return g.dung;
    var ctx = g.ctx, d = {}, fb = ctx.createGain(), lp = ctx.createBiquadFilter(), rs = ctx.createGain();
    d.echo = ctx.createDelay(1.5); d.echo.delayTime.value = 0.34; fb.gain.value = 0.5; lp.type = 'lowpass'; lp.frequency.value = 2100;
    d.echo.connect(lp); lp.connect(fb); fb.connect(d.echo);
    d.out = ctx.createGain(); d.out.gain.value = 0.9; lp.connect(d.out); d.out.connect(g.amb);
    rs.gain.value = 0.7; lp.connect(rs); rs.connect(g.reverb);
    g.dung = d; return d;
  }
  // a water drop in a stone hall: a bright falling 'plink', then its echoes through the bus
  function dungeonDrip(g, t) {
    var d = dungeonBus(g), ctx = g.ctx, pan = Math.random() * 1.4 - 0.7, out = panner(ctx, g.amb, pan), send = ctx.createGain(), f = 900 + Math.random() * 1100;
    send.gain.value = 0.75; send.connect(d.echo);
    tone(g, out, t, 'sine', f * 1.5, f * 0.8, 0.05, 0.002, 0.09);
    tone(g, send, t, 'sine', f * 1.5, f * 0.8, 0.05, 0.002, 0.09);
    noiseHit(g, send, t, 'bandpass', f * 2, 6, 0.02, 0.001, 0.02);
  }
  // torch crackle: a short scatter of tiny dry ticks and the odd soft pop
  function torchCrackle(g, t) {
    var out = panner(g.ctx, g.amb, Math.random() * 1.2 - 0.6), n = 2 + Math.floor(Math.random() * 5), k, tt = t;
    for (k = 0; k < n; k++) { noiseHit(g, out, tt, 'highpass', 2600 + Math.random() * 3500, 1.2, 0.022 + Math.random() * 0.02, 0.001, 0.008 + Math.random() * 0.012); tt += 0.012 + Math.random() * 0.07; }
    if (Math.random() < 0.25) tone(g, out, t + 0.02, 'sine', 240, 110, 0.03, 0.002, 0.05);
  }
  // one slow, low breath of a very large sleeper next door: rattling in (rising), rumbling out (falling), through walls
  function distantSnore(g, t, level) {
    var ctx = g.ctx, out = panner(ctx, g.amb, -0.3), wet = ctx.createGain(), n, bp, gn, tr, trd, trg, o, lp, og;
    wet.gain.value = 0.9; wet.connect(g.reverb);
    function feed(node) { node.connect(out); node.connect(wet); }
    // inhale: band-passed brown noise sweeping up, chopped by a ~26 Hz flutter
    n = ctx.createBufferSource(); n.buffer = g.brown; n.loop = true;
    bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.3; bp.frequency.setValueAtTime(150, t); bp.frequency.exponentialRampToValueAtTime(340, t + 1.2);
    gn = ctx.createGain(); env(gn, t, 1.0, 0.16 * level, 0.1, 0.35);
    tr = ctx.createGain(); tr.gain.value = 0.55; trd = ctx.createGain(); trd.gain.value = 0.45; trg = ctx.createOscillator(); trg.type = 'triangle'; trg.frequency.value = 26;
    trg.connect(trd); trd.connect(tr.gain);
    n.connect(bp); bp.connect(gn); gn.connect(tr); feed(tr);
    n.start(t, Math.random() * 3); n.stop(t + 1.6); trg.start(t); trg.stop(t + 1.6);
    // exhale: a low sawtooth purr with the same flutter, sinking in pitch
    var t2 = t + 1.55;
    o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(74, t2); o.frequency.exponentialRampToValueAtTime(52, t2 + 1.5);
    lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 0.7;
    og = ctx.createGain(); env(og, t2, 0.25, 0.2 * level, 0.7, 0.7);
    var tr2 = ctx.createGain(); tr2.gain.value = 0.55; var trd2 = ctx.createGain(); trd2.gain.value = 0.45; var trg2 = ctx.createOscillator(); trg2.type = 'triangle'; trg2.frequency.value = 19;
    trg2.connect(trd2); trd2.connect(tr2.gain);
    o.connect(lp); lp.connect(og); og.connect(tr2); feed(tr2);
    o.start(t2); o.stop(t2 + 2.0); trg2.start(t2); trg2.stop(t2 + 2.0);
  }
  function dungeonTick(g, nx, horizon, now) {
    if (nx.rdrip < horizon) { dungeonDrip(g, nx.rdrip); nx.rdrip += 1.4 + Math.random() * 3.6; }
    if (nx.rcrack < horizon) { torchCrackle(g, nx.rcrack); nx.rcrack += 0.35 + Math.random() * 1.6; }
    if (nx.snore < horizon) {
      var boost = S.snoreUntil > nx.snore ? Math.min(1, (S.snoreUntil - nx.snore) / 4) : 0;   // 0..1, fades over the 4 s after a tap
      distantSnore(g, nx.snore, 0.8 + 2.2 * boost);
      nx.snore += 3.5 - 0.5 * boost;
    }
  }
  // v13: simple beds for the new rooms (pantry drips and a cold hum, hearth crackle + clock + kettle, a sea wash with a creak)
  var ROOM_KEYS = { forest: 1, north: 1, dungeon: 1, pantry: 1, cottage: 1, boatwright: 1, lighthouse: 1, bedroom: 1, guestroom: 1, staircase: 1, rimeveil: 1, clockwork: 1, 'pirate-ship': 1, 'pirate-tavern': 1, 'pirate-cave': 1, cay: 1, 'cay-hulk': 1, underwater: 1, gearworks: 1, 'stopped-clocks': 1, 'hulk-cellar': 1 };
  function roomChime(g, t) { var out = panner(g.ctx, g.amb, 0); tone(g, out, t, 'sine', 1320, 1318, 0.05, 0.004, 0.9); tone(g, out, t + 0.02, 'sine', 1980, 1976, 0.025, 0.004, 0.7); }
  function roomCreak(g, t) { var out = panner(g.ctx, g.amb, Math.random() * 1.2 - 0.6); tone(g, out, t, 'sawtooth', 120 + Math.random() * 60, 70, 0.018, 0.02, 0.35); noiseHit(g, out, t, 'bandpass', 500, 3, 0.012, 0.02, 0.3); }
  function roomWash(g, t) { var out = panner(g.ctx, g.amb, Math.random() * 1 - 0.5); noiseHit(g, out, t, 'lowpass', 500, 0.7, 0.05, 1.4, 2.4, 260); }
  function roomTick(g, nx, horizon, name) {
    if (name === 'clockwork') {      // v18: ticking, a low gear whirr and a distant chime
      if (nx.rcrack < horizon) { var ot = panner(g.ctx, g.amb, Math.random() * 0.8 - 0.4); tone(g, ot, nx.rcrack, 'square', 2300, 1700, 0.012, 0.001, 0.03); nx.rcrack += 0.9 + Math.random() * 0.2; }
      if (nx.rdrip < horizon) { if (Math.random() < 0.7) { var ow = panner(g.ctx, g.amb, Math.random() * 1.2 - 0.6); noiseHit(g, ow, nx.rdrip, 'bandpass', 700, 4, 0.02, 0.1, 0.9); } else roomChime(g, nx.rdrip); nx.rdrip += 3 + Math.random() * 4; }
      return;
    }
    if (name === 'pirate-ship') {    // v19: timber creaks, a sea wash, the odd gull
      if (nx.rdrip < horizon) { roomWash(g, nx.rdrip); nx.rdrip += 2.6 + Math.random() * 2.4; }
      if (nx.snore < horizon) { roomCreak(g, nx.snore); nx.snore += 2.2 + Math.random() * 3; }
      if (nx.rcrack < horizon) { if (Math.random() < 0.45) { var og = panner(g.ctx, g.amb, Math.random() * 1.6 - 0.8); tone(g, og, nx.rcrack, 'triangle', 1900, 1300, 0.018, 0.01, 0.16); tone(g, og, nx.rcrack + 0.2, 'triangle', 1800, 1200, 0.014, 0.01, 0.14); } nx.rcrack += 5 + Math.random() * 6; }
      return;
    }
    if (name === 'pirate-tavern') {  // v19: hearth crackle, a murmuring crowd, a few fiddle notes
      if (nx.rcrack < horizon) { torchCrackle(g, nx.rcrack); nx.rcrack += 0.5 + Math.random() * 1.6; }
      if (nx.rdrip < horizon) { var om = panner(g.ctx, g.amb, Math.random() * 1.2 - 0.6); noiseHit(g, om, nx.rdrip, 'bandpass', 420 + Math.random() * 260, 2.2, 0.03, 0.25, 1.1); nx.rdrip += 1.4 + Math.random() * 2; }
      if (nx.snore < horizon) { var of = panner(g.ctx, g.amb, 0.35), base = [392, 440, 494, 523, 587][Math.floor(Math.random() * 5)], k; for (k = 0; k < 3; k++) tone(g, of, nx.snore + k * 0.22, 'sawtooth', base * [1, 1.12, 1.26][k], base * [1, 1.12, 1.26][k], 0.009, 0.03, 0.2); nx.snore += 4 + Math.random() * 5; }
      return;
    }
    if (name === 'pirate-cave') {    // v19: drips with echo and a low sea surge
      if (nx.rdrip < horizon) { dungeonDrip(g, nx.rdrip); nx.rdrip += 1.6 + Math.random() * 3; }
      if (nx.snore < horizon) { roomWash(g, nx.snore); nx.snore += 4 + Math.random() * 4; }
      return;
    }
    if (name === 'forest') {         // v26: the Old Wood: slow wind in the leaves, birdsong by day, crickets and a soft chime at night
      var fq = 0; try { fq = nightFactor(timeNow()); } catch (e) { fq = 0; }
      if (nx.rdrip < horizon) { var fw = panner(g.ctx, g.amb, Math.random() * 1.2 - 0.6); noiseHit(g, fw, nx.rdrip, 'lowpass', 620, 0.6, 0.03, 1.6, 2.6, 300); nx.rdrip += 2.4 + Math.random() * 2.4; }
      if (nx.rcrack < horizon) {
        if (fq < 0.5) { var fb = panner(g.ctx, g.amb, Math.random() * 1.6 - 0.8), fn = 1900 + Math.random() * 900; tone(g, fb, nx.rcrack, 'sine', fn, fn * 1.25, 0.016, 0.01, 0.12); tone(g, fb, nx.rcrack + 0.16, 'sine', fn * 1.1, fn * 0.9, 0.012, 0.01, 0.14); }
        else cricket(g, nx.rcrack, fq, 4100);
        nx.rcrack += fq < 0.5 ? 2.5 + Math.random() * 4 : 0.9 + Math.random() * 0.5;
      }
      if (nx.snore < horizon) { if (fq > 0.5) roomChime(g, nx.snore); else roomCreak(g, nx.snore); nx.snore += 7 + Math.random() * 7; }
      return;
    }
    if (name === 'north') {          // v24: Griffinwood Quay: water lapping on wood, gulls, a far bell by day, crickets at night
      var nq = 0; try { nq = nightFactor(timeNow()); } catch (e) { nq = 0; }
      if (nx.rdrip < horizon) { var ol = panner(g.ctx, g.amb, -0.5 + Math.random() * 0.4); noiseHit(g, ol, nx.rdrip, 'lowpass', 380, 0.8, 0.035, 0.5, 0.9, 200); nx.rdrip += 1.4 + Math.random() * 1.8; }
      if (nx.rcrack < horizon) {
        if (nq < 0.5) { if (Math.random() < 0.55) { var og2 = panner(g.ctx, g.amb, Math.random() * 1.6 - 0.8); tone(g, og2, nx.rcrack, 'triangle', 1900, 1300, 0.016, 0.01, 0.16); tone(g, og2, nx.rcrack + 0.22, 'triangle', 1800, 1250, 0.012, 0.01, 0.14); } else roomChime(g, nx.rcrack); }
        else cricket(g, nx.rcrack, nq, 4300);
        nx.rcrack += nq < 0.5 ? 4 + Math.random() * 5 : 0.8 + Math.random() * 0.4;
      }
      if (nx.snore < horizon) { if (Math.random() < 0.5) roomCreak(g, nx.snore); nx.snore += 5 + Math.random() * 5; }
      return;
    }
    if (name === 'cay') {            // v21: foggy wind, a far bell, a creak, and now and then a very small "boo"
      if (nx.rdrip < horizon) { roomWash(g, nx.rdrip); nx.rdrip += 3 + Math.random() * 3; }
      if (nx.snore < horizon) { if (Math.random() < 0.5) roomCreak(g, nx.snore); else { var ob = panner(g.ctx, g.amb, Math.random() * 1.2 - 0.6); tone(g, ob, nx.snore, 'sine', 330, 328, 0.03, 0.01, 2.4); } nx.snore += 4 + Math.random() * 5; }
      if (nx.rcrack < horizon) { if (Math.random() < 0.3) { var oo = panner(g.ctx, g.amb, Math.random() * 1.6 - 0.8); tone(g, oo, nx.rcrack, 'sine', 260, 180, 0.012, 0.08, 0.5); } nx.rcrack += 7 + Math.random() * 7; }
      return;
    }
    if (name === 'cay-hulk') {       // v21: a wheezy organ chord, creaks and a contented snore
      if (nx.rcrack < horizon) { var oh = panner(g.ctx, g.amb, -0.3), b = [196, 220, 233, 262][Math.floor(Math.random() * 4)], q; for (q = 0; q < 3; q++) tone(g, oh, nx.rcrack, 'triangle', b * [1, 1.19, 1.5][q] * (1 + (Math.random() - 0.5) * 0.03), b * [1, 1.19, 1.5][q], 0.008, 0.3, 1.6); nx.rcrack += 6 + Math.random() * 6; }
      if (nx.rdrip < horizon) { roomCreak(g, nx.rdrip); nx.rdrip += 3 + Math.random() * 3; }
      if (nx.snore < horizon) { distantSnore(g, nx.snore, 1); nx.snore += 4.5 + Math.random() * 2; }
      return;
    }
    if (name === 'gearworks') {      // v22: busy ticking, steam hisses and a cheerful pipe toot
      if (nx.rcrack < horizon) { var gt = panner(g.ctx, g.amb, Math.random() * 1.2 - 0.6); tone(g, gt, nx.rcrack, 'square', 2100 + Math.random() * 400, 1600, 0.01, 0.001, 0.03); nx.rcrack += 0.35 + Math.random() * 0.25; }
      if (nx.rdrip < horizon) { var gs = panner(g.ctx, g.amb, Math.random() * 1.4 - 0.7); noiseHit(g, gs, nx.rdrip, 'highpass', 3000, 1, 0.02, 0.05, 0.7); nx.rdrip += 3 + Math.random() * 4; }
      if (nx.snore < horizon) { if (Math.random() < 0.5) { var gp = panner(g.ctx, g.amb, 0.4); tone(g, gp, nx.snore, 'triangle', 523, 523, 0.02, 0.02, 0.35); tone(g, gp, nx.snore + 0.4, 'triangle', 659, 659, 0.02, 0.02, 0.3); } else roomCreak(g, nx.snore); nx.snore += 5 + Math.random() * 5; }
      return;
    }
    if (name === 'stopped-clocks') { // v22: a hush, one slow tick, a soft far chime now and then
      if (nx.rcrack < horizon) { var ct2 = panner(g.ctx, g.amb, Math.random() * 0.6 - 0.3); tone(g, ct2, nx.rcrack, 'sine', 1400, 1200, 0.008, 0.002, 0.06); nx.rcrack += 2 + Math.random() * 1.5; }
      if (nx.rdrip < horizon) { roomChime(g, nx.rdrip); nx.rdrip += 7 + Math.random() * 6; }
      return;
    }
    if (name === 'hulk-cellar') {    // v22: drips, a gentle water lap and a creak above
      if (nx.rdrip < horizon) { dungeonDrip(g, nx.rdrip); nx.rdrip += 1.4 + Math.random() * 2.5; }
      if (nx.snore < horizon) { if (Math.random() < 0.6) roomWash(g, nx.snore); else roomCreak(g, nx.snore); nx.snore += 3.5 + Math.random() * 3; }
      return;
    }
    if (name === 'underwater') {     // v21: muffled surge and rising bubbles
      if (nx.rdrip < horizon) { var ou = panner(g.ctx, g.amb, Math.random() * 1.2 - 0.6), f = 500 + Math.random() * 500; tone(g, ou, nx.rdrip, 'sine', f, f * 1.8, 0.012, 0.005, 0.08); nx.rdrip += 0.4 + Math.random() * 1.6; }
      if (nx.snore < horizon) { var ow2 = panner(g.ctx, g.amb, 0); noiseHit(g, ow2, nx.snore, 'lowpass', 220, 0.7, 0.06, 1.6, 2.6, 120); nx.snore += 3 + Math.random() * 2; }
      return;
    }
    var hearth = name === 'cottage' || name === 'boatwright' || name === 'bedroom' || name === 'guestroom';
    if (nx.rcrack < horizon) {
      if (hearth && name !== 'guestroom') torchCrackle(g, nx.rcrack);
      if (name === 'bedroom' || name === 'cottage') { var out = panner(g.ctx, g.amb, 0.3); tone(g, out, nx.rcrack, 'square', 1500, 1400, 0.012, 0.001, 0.02); }
      nx.rcrack += hearth ? 0.6 + Math.random() * 1.8 : 4;
    }
    if (nx.rdrip < horizon) {
      if (name === 'pantry') dungeonDrip(g, nx.rdrip);
      else if (name === 'lighthouse') roomWash(g, nx.rdrip);
      else if (name === 'boatwright') roomWash(g, nx.rdrip);
      else if (name === 'cottage') { var o2 = panner(g.ctx, g.amb, -0.4); noiseHit(g, o2, nx.rdrip, 'highpass', 4200, 1, 0.01, 0.2, 1.1); }
      else if (name === 'staircase') { if (Math.random() < 0.5) roomChime(g, nx.rdrip); else roomWash(g, nx.rdrip); }
      else if (name === 'rimeveil') { if (Math.random() < 0.6) roomChime(g, nx.rdrip); else roomWash(g, nx.rdrip); }   // v16: thin wind and glassy chimes   // v14: airy stone-hall hush and a faint chime
      nx.rdrip += name === 'pantry' ? 1.8 + Math.random() * 3.5 : name === 'lighthouse' || name === 'boatwright' ? 3 + Math.random() * 2.5 : 5 + Math.random() * 4;
    }
    if (nx.snore < horizon) {
      if (name === 'lighthouse' || name === 'boatwright' || name === 'pantry' || name === 'staircase' || name === 'rimeveil') roomCreak(g, nx.snore);   // rimeveil: ice creaks
      //   // staircase: the stairs shuffling
      nx.snore += 5 + Math.random() * 7;
    }
  }
  function setRoomAmbience(name) {
    try {
      var r = ROOM_KEYS[name] ? name : null;
      if (r === S.room) return;
      S.room = r; S.snoreUntil = 0;
      if (S.ctx && S.on && S.g) {
        var t = S.ctx.currentTime; S.next.rdrip = t + 0.8; S.next.rcrack = t + 0.4; S.next.snore = t + (r ? 1.2 : 0.5);
        if (S.timer) applyMix(false);
      }
    } catch (e) {}
  }
  function roomCue(name) {
    try {
      if (!S.on || !S.ctx || !S.g || !S.room) return;
      var tn = S.ctx.currentTime;
      if (name === 'wink') { roomChime(S.g, tn); return; }
      if (name === 'creak' || name === 'ladder') { roomCreak(S.g, tn); return; }
      if (name === 'jar') { tone(S.g, panner(S.ctx, S.g.amb, 0), tn, 'square', 220, 200, 0.03, 0.002, 0.05); tone(S.g, panner(S.ctx, S.g.amb, 0), tn + 0.4, 'sine', 700, 380, 0.05, 0.002, 0.1); return; }
      if (name === 'cold') { roomCreak(S.g, tn); noiseHit(S.g, panner(S.ctx, S.g.amb, 0), tn + 0.4, 'highpass', 3000, 1, 0.03, 0.05, 0.6); return; }
      if (name !== 'snore' || S.room !== 'dungeon') return;
      var t = S.ctx.currentTime; S.snoreUntil = t + 4.5;
      if (S.next.snore - t > 0.9) S.next.snore = t + 0.25;       // a bigger snore comes right away
    } catch (e) {}
  }
  function stopBeds(beds, t) {
    if (!beds) return;
    beds.nodes.forEach(function (n) { try { n.stop(t); } catch (e) {} });
  }
  function chirp(g, out, t, f0, f1, d, pk) {
    var ctx = g.ctx, o = ctx.createOscillator(), a = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(pk, t + d * 0.2);
    a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(a); a.connect(out); o.start(t); o.stop(t + d + 0.02);
  }
  function bird(g, t, level) {
    var out = panner(g.ctx, g.amb, Math.random() * 1.6 - 0.8), k = Math.floor(Math.random() * 3), pk = 0.05 * level;
    var base = 2600 + Math.random() * 1400, i;
    if (k === 0) { for (i = 0; i < 2; i++) chirp(g, out, t + i * 0.11, base, base * 1.35, 0.07, pk); }
    else if (k === 1) { var n = 4 + Math.floor(Math.random() * 4); for (i = 0; i < n; i++) chirp(g, out, t + i * 0.075, base * (1.3 - i * 0.05), base * (1.05 - i * 0.05), 0.05, pk * 0.8); }
    else { chirp(g, out, t, base, base * 1.05, 0.2, pk * 0.7); chirp(g, out, t + 0.26, base * 0.82, base * 0.74, 0.24, pk * 0.7); }
  }
  function cricket(g, t, level, f) {
    var ctx = g.ctx, o = ctx.createOscillator(), a = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0, t);
    var pk = 0.018 * level;
    for (var i = 0; i < 3; i++) {
      var s = t + i * 0.045;
      a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(pk, s + 0.006);
      a.gain.linearRampToValueAtTime(0, s + 0.028);
    }
    o.connect(a); a.connect(panner(ctx, g.amb, f > 4500 ? 0.5 : -0.45)); o.start(t); o.stop(t + 0.16);
  }
  function owl(g, t, level) {
    var ctx = g.ctx, out = panner(ctx, g.amb, -0.6), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
    [[0, 0.42], [0.62, 0.16], [0.86, 0.5]].forEach(function (h) {
      var o = ctx.createOscillator(), a = ctx.createGain(), s = t + h[0], d = h[1];
      o.type = 'sine'; o.frequency.setValueAtTime(400, s); o.frequency.linearRampToValueAtTime(372, s + d);
      a.gain.setValueAtTime(0.0001, s); a.gain.linearRampToValueAtTime(0.07 * level, s + d * 0.35);
      a.gain.exponentialRampToValueAtTime(0.0001, s + d + 0.08);
      o.connect(a); a.connect(lp); o.start(s); o.stop(s + d + 0.1);
    });
  }

  // ------------------------------------------------------------------------------------------
  // Sound effects
  // ------------------------------------------------------------------------------------------
  function noiseHit(g, out, t, type, f, q, pk, a, d, f1) {
    var ctx = g.ctx, n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), gg = ctx.createGain();
    n.buffer = g.noise; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    env(gg, t, a, pk, 0, d);
    n.connect(fl); fl.connect(gg); gg.connect(out); n.start(t, Math.random()); n.stop(t + a + d + 0.05);
  }
  function tone(g, out, t, type, f0, f1, pk, a, d) {
    var ctx = g.ctx, o = ctx.createOscillator(), gg = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    env(gg, t, a, pk, 0, d); o.connect(gg); gg.connect(out); o.start(t); o.stop(t + a + d + 0.05);
  }
  // v11: a small brass voice for the festival fanfare (two detuned saws through a bright-to-mellow lowpass).
  function brass(g, t, m, dur, pk) {
    var ctx = g.ctx, f = mtof(m), lp = ctx.createBiquadFilter(), gg = ctx.createGain();
    lp.type = 'lowpass'; lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * 5, t + 0.07); lp.frequency.exponentialRampToValueAtTime(f * 2.2, t + dur);
    env(gg, t, 0.035, pk, Math.max(0, dur - 0.2), 0.2);
    [-5, 6].forEach(function (cents) {
      var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.detune.value = cents;
      o.connect(lp); o.start(t); o.stop(t + dur + 0.3);
    });
    lp.connect(gg); gg.connect(g.sfx);
  }
  var SFX = {
    // v11 Founders' Festival: fanfare (rising F-major call, held chord, drum and bells), rocket whistle, pop, crackle
    fanfare: function (g, t) {
      [[65, 0, 0.2], [69, 0.16, 0.2], [72, 0.32, 0.22], [77, 0.5, 1.5], [81, 0.5, 1.5], [84, 0.5, 1.5], [89, 0.5, 1.5]].forEach(function (n) { brass(g, t + n[1], n[0], n[2], n[1] ? 0.07 : 0.08); });
      [0, 0.16, 0.32, 0.5].forEach(function (d, i) { tone(g, g.sfx, t + d, 'sine', 130, 52, i === 3 ? 0.3 : 0.2, 0.004, 0.26); noiseHit(g, g.sfx, t + d, 'lowpass', 500, 0.7, 0.07, 0.002, 0.1); });
      [89, 93, 96, 101, 105].forEach(function (m, i) { tone(g, g.sfx, t + 0.62 + i * 0.09, 'sine', mtof(m), 0, 0.05, 0.004, 0.8); });
      noiseHit(g, g.sfx, t + 0.5, 'highpass', 5000, 0.6, 0.03, 0.05, 0.9);
    },
    whistle: function (g, t) {
      var f = 650 + Math.random() * 250;
      tone(g, g.sfx, t, 'sine', f, f * 3.4, 0.035, 0.03, 0.55);
      noiseHit(g, g.sfx, t, 'bandpass', 3200, 2, 0.015, 0.05, 0.5, 6000);
    },
    pop: function (g, t) {
      var k = 0.85 + Math.random() * 0.4;
      tone(g, g.sfx, t, 'sine', 150 * k, 42, 0.26, 0.003, 0.28);
      noiseHit(g, g.sfx, t, 'bandpass', 1600 * k, 0.8, 0.2, 0.002, 0.22, 400);
      noiseHit(g, g.sfx, t + 0.02, 'lowpass', 600, 0.6, 0.12, 0.003, 0.4);
      for (var i = 0; i < 5; i++) noiseHit(g, g.sfx, t + 0.16 + Math.random() * 0.5, 'highpass', 5500 + Math.random() * 2500, 0.8, 0.035, 0.002, 0.03);
    },
    crackle: function (g, t) {
      for (var i = 0; i < 9; i++) noiseHit(g, g.sfx, t + Math.random() * 0.7, 'highpass', 4000 + Math.random() * 3000, 0.9, 0.2, 0.001, 0.03);
    },
    egg: function (g, t) {
      [84, 88, 91, 96, 100].forEach(function (m, i) {
        tone(g, g.sfx, t + i * 0.07, 'sine', mtof(m), 0, 0.12, 0.004, 0.9);
        tone(g, g.sfx, t + i * 0.07, 'sine', mtof(m) * 2.76, 0, 0.025, 0.002, 0.25);
      });
      noiseHit(g, g.sfx, t, 'highpass', 6000, 0.5, 0.025, 0.05, 0.6);
    },
    door: function (g, t) {
      var ctx = g.ctx, o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), gg = ctx.createGain();
      o.type = 'sawtooth'; bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.value = 900;
      o.frequency.setValueAtTime(95, t);
      [130, 105, 150, 120, 165, 140].forEach(function (f, i) { o.frequency.linearRampToValueAtTime(f, t + 0.08 + i * 0.08); });
      env(gg, t, 0.06, 0.05, 0.42, 0.12);
      o.connect(bp); bp.connect(gg); gg.connect(g.sfx); o.start(t); o.stop(t + 0.7);
      noiseHit(g, g.sfx, t + 0.66, 'bandpass', 2200, 3, 0.18, 0.002, 0.05);     // latch
      tone(g, g.sfx, t + 0.66, 'sine', 140, 70, 0.14, 0.003, 0.14);            // wooden knock
    },
    close: function (g, t) {
      tone(g, g.sfx, t, 'sine', 120, 55, 0.24, 0.004, 0.22);
      noiseHit(g, g.sfx, t, 'lowpass', 900, 0.7, 0.12, 0.002, 0.12);
      noiseHit(g, g.sfx, t + 0.09, 'bandpass', 2600, 4, 0.12, 0.002, 0.04);
    },
    splash: function (g, t) {
      noiseHit(g, g.sfx, t, 'bandpass', 2400, 0.9, 0.22, 0.01, 0.45, 500);
      noiseHit(g, g.sfx, t + 0.03, 'lowpass', 700, 0.6, 0.12, 0.02, 0.3);
      for (var i = 0; i < 5; i++) {
        var f = 900 + Math.random() * 1400;
        tone(g, g.sfx, t + 0.12 + Math.random() * 0.4, 'sine', f, f * 1.7, 0.05, 0.003, 0.05);
      }
    },
    click: function (g, t) { tone(g, g.sfx, t, 'triangle', 1300, 900, 0.09, 0.002, 0.04); },
    page: function (g, t) {
      noiseHit(g, g.sfx, t, 'bandpass', 1800, 1.2, 0.07, 0.05, 0.22, 5200);
      noiseHit(g, g.sfx, t + 0.2, 'highpass', 3500, 0.7, 0.04, 0.01, 0.08);
    },
    bubble: function (g, t) {
      for (var i = 0; i < 4; i++) {
        var f = 180 + Math.random() * 160, s = t + i * (0.07 + Math.random() * 0.08);
        tone(g, g.sfx, s, 'sine', f, f * 2.6, 0.12, 0.005, 0.07);
      }
    }
  };
  // v34: the five tower bells (Cathedral Heights), low to high: a struck partial plus a hum an octave down, long decay; 'bell0' is the clang of a wrong order
  [55, 59, 62, 67, 71].forEach(function (m, i) {
    SFX['bell' + (i + 1)] = function (g, t) { var f = mtof(m); tone(g, g.sfx, t, 'sine', f, 0, 0.16, 0.004, 2.2); tone(g, g.sfx, t, 'sine', f * 2.4, 0, 0.05, 0.004, 0.9); tone(g, g.sfx, t, 'sine', f / 2, 0, 0.08, 0.01, 2.6); };
  });
  SFX.bell0 = function (g, t) { tone(g, g.sfx, t, 'square', 220, 180, 0.04, 0.003, 0.4); tone(g, g.sfx, t + 0.02, 'square', 233, 190, 0.04, 0.003, 0.4); };

  // ------------------------------------------------------------------------------------------
  // Live engine
  // ------------------------------------------------------------------------------------------
  var S = {
    on: false, installed: false, ctx: null, g: null, timer: null, getTime: null, btn: null,
    songStart: 0, evIndex: 0, loopNo: 0, beds: null, next: {}, armed: false, suspendTimer: null,
    rain: 0, fog: 0, indoor: false, room: null, snoreUntil: 0, snoreBoost: 0
  };
  var LOOKAHEAD = 0.35, TICK_MS = 90;

  function AC() { return root.AudioContext || root.webkitAudioContext || null; }
  function readPref() { try { return root.localStorage && root.localStorage.getItem(STORE_KEY) === 'on'; } catch (e) { return false; } }
  function writePref(v) { try { root.localStorage && root.localStorage.setItem(STORE_KEY, v ? 'on' : 'off'); } catch (e) {} }
  function timeNow() { try { return S.getTime ? S.getTime() : 0.5; } catch (e) { return 0.5; } }

  function ensureContext() {
    if (S.ctx) return S.ctx;
    var C = AC(); if (!C) return null;
    try {
      S.ctx = new C();
      S.g = buildGraph(S.ctx, { master: 0 });
      // iOS unlock: play one silent sample inside the gesture
      var b = S.ctx.createBuffer(1, 1, 22050), s = S.ctx.createBufferSource();
      s.buffer = b; s.connect(S.ctx.destination); s.start(0);
    } catch (e) { S.ctx = null; S.g = null; }
    return S.ctx;
  }

  function startEngine() {
    var ctx = ensureContext(); if (!ctx) return false;
    clearTimeout(S.suspendTimer);
    try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(function () {}); } catch (e) {}
    var t = ctx.currentTime;
    S.g.master.gain.cancelScheduledValues(t);
    S.g.master.gain.setValueAtTime(Math.max(0.0001, S.g.master.gain.value), t);
    S.g.master.gain.linearRampToValueAtTime(LEVELS.master, t + 1.5);
    S.songStart = t + 0.2; S.evIndex = 0; S.loopNo = 0;
    stopBeds(S.beds, t); S.beds = startBeds(S.g, t + 0.05);
    S.next = { bird: t + 1.5, cricketA: t + 1, cricketB: t + 1.4, owl: t + 8 + Math.random() * 10, drip: t + 0.5, rdrip: t + 1.2, rcrack: t + 0.6, snore: t + 1.0 };
    applyMix(true);
    clearInterval(S.timer);
    S.timer = setInterval(tick, TICK_MS);
    tick();
    return true;
  }
  function stopEngine() {
    clearInterval(S.timer); S.timer = null;
    if (!S.ctx) return;
    var t = S.ctx.currentTime;
    try {
      S.g.master.gain.cancelScheduledValues(t);
      S.g.master.gain.setValueAtTime(S.g.master.gain.value, t);
      S.g.master.gain.linearRampToValueAtTime(0, t + 0.25);
    } catch (e) {}
    var beds = S.beds; S.beds = null;
    clearTimeout(S.suspendTimer);
    S.suspendTimer = setTimeout(function () {
      stopBeds(beds, 0);
      try { if (!S.on && S.ctx.suspend) S.ctx.suspend().catch(function () {}); } catch (e) {}
    }, 400);
  }

  function applyMix(instant) {
    if (!S.g) return;
    var nf = nightFactor(timeNow()), t = S.ctx.currentTime, tc = instant ? 0.01 : 1.2;
    var day = Math.cos(nf * Math.PI / 2), night = Math.sin(nf * Math.PI / 2);
    S.g.layer.day.gain.setTargetAtTime(day, t, tc);
    S.g.layer.night.gain.setTargetAtTime(night * 0.95, t, tc);
    S.g.layer.both.gain.setTargetAtTime(1 - 0.2 * nf, t, tc);
    S.g.music.gain.setTargetAtTime(LEVELS.music * (1 - 0.18 * nf) * (S.room ? 0.4 : 1), t, tc);
    if (S.beds) {
      S.beds.breeze.gain.setTargetAtTime(S.room ? 0 : 1 - 0.7 * nf, t, tc);
      S.beds.water.gain.setTargetAtTime(S.room ? 0 : 0.8 + 0.4 * nf, t, tc);
      if (S.beds.rain) {
        var rl = S.rain * (S.indoor ? 0.45 : 1);
        S.beds.rain.gain.setTargetAtTime(rl * (1 - 0.15 * nf), t, instant ? 0.01 : 1.5);
        S.beds.rainTone.frequency.setTargetAtTime(S.indoor ? 900 : 7500, t, 0.4);
      }
    }
    return nf;
  }

  function tick() {
    if (!S.on || !S.ctx || !S.g) return;
    try {
      var ctx = S.ctx, now = ctx.currentTime, horizon = now + LOOKAHEAD, spb = 60 / SONG.bpm;
      var nf = applyMix(false), ev = COMPILED.events;
      if (S.evIndex < ev.length && S.songStart + ev[S.evIndex].beat * spb < now - 1) {
        S.songStart = now + 0.1 - ev[S.evIndex].beat * spb;     // long stall (tab hidden): carry on from here
      }
      for (var guard = 0; guard < 400; guard++) {
        if (S.evIndex >= ev.length) { S.evIndex = 0; S.songStart += COMPILED.loopSeconds; S.loopNo++; }
        var e = ev[S.evIndex], et = S.songStart + e.beat * spb;
        if (et > horizon) break;
        S.evIndex++;
        if (et < now - 0.05) continue;                       // missed (tab was busy): skip, don't pile up
        var lw = e.layer === 'day' ? 1 - nf : e.layer === 'night' ? nf : 1;
        if (lw > 0.03) playEvent(S.g, e, et, spb);
      }
      // ambience events
      var day = 1 - nf, nx = S.next;
      if (S.room === 'dungeon') dungeonTick(S.g, nx, horizon, now); else if (S.room) roomTick(S.g, nx, horizon, S.room);
      if (nx.drip < horizon) {
        if (S.rain > 0.12 && S.beds && S.beds.rainTone) { drip(S.g, nx.drip, S.rain * (S.indoor ? 0.35 : 1)); }
        nx.drip += 0.06 + Math.random() * (0.5 - 0.3 * S.rain);
      }
      if (nx.bird < horizon) {
        if (!S.room && day > 0.15 && Math.random() < 0.85 * (1 - 0.8 * S.rain) * (1 - 0.35 * S.fog)) bird(S.g, nx.bird, day);
        nx.bird += (1.4 + Math.random() * 4.5) * (day > 0.5 ? 1 : 2);
      }
      if (nx.cricketA < horizon) { if (!S.room && nf > 0.2) cricket(S.g, nx.cricketA, nf, 4300); nx.cricketA += 0.7 + Math.random() * 0.25; }
      if (nx.cricketB < horizon) { if (!S.room && nf > 0.45) cricket(S.g, nx.cricketB, nf * 0.7, 4750); nx.cricketB += 0.9 + Math.random() * 0.5; }
      if (nx.owl < horizon) { if (!S.room && nf > 0.6) owl(S.g, nx.owl, nf); nx.owl += 16 + Math.random() * 22; }
      ['bird', 'cricketA', 'cricketB', 'owl', 'drip', 'rdrip', 'rcrack', 'snore'].forEach(function (k) { if (nx[k] < now) nx[k] = now + 0.5; });
    } catch (err) { S.lastError = String(err && err.message || err); /* never let audio break the game */ }
  }

  function setOn(v, fromGesture) {
    v = !!v; S.on = v; writePref(v); updateButton();
    if (v) { if (!startEngine()) { S.on = false; updateButton(); } }
    else stopEngine();
  }

  // Remembered "on": wait for the first gesture anywhere before starting (autoplay rules).
  function armGesture() {
    if (S.armed || typeof document === 'undefined') return;
    S.armed = true;
    var evs = ['pointerup', 'touchend', 'keydown', 'click'];
    function go(e) {
      if (S.btn && e && e.target && S.btn.contains && S.btn.contains(e.target)) return; // the button handles itself
      evs.forEach(function (n) { document.removeEventListener(n, go, true); });
      S.armed = false;
      if (S.on && !S.timer) startEngine();
    }
    evs.forEach(function (n) { document.addEventListener(n, go, true); });
  }

  // ------------------------------------------------------------------------------------------
  // HUD button
  // ------------------------------------------------------------------------------------------
  var SVG0 = '<svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="';
  var SPEAKER = 'M1 6h3v4H1zM4 5h1v6H4zM5 4h1v8H5zM6 3h1v10H6zM7 2h1v12H7z';
  var ICON_ON = SVG0 + SPEAKER + 'M10 6h1v4h-1zM9 5h1v1H9zM9 10h1v1H9zM12 4h1v8h-1zM11 3h1v1h-1zM11 12h1v1h-1zM14 5h1v6h-1zM13 4h1v1h-1zM13 11h1v1h-1z"/></svg>';
  var ICON_OFF = SVG0 + SPEAKER + 'M9 5h2v1H9zM10 6h2v1h-2zM11 7h2v2h-2zM12 6h2v1h-2zM13 5h2v1h-2zM10 9h2v1h-2zM9 10h2v1H9zM12 9h2v1h-2zM13 10h2v1h-2z"/></svg>';

  function injectCss() {
    if (document.getElementById('gw-audio-css')) return;
    var st = document.createElement('style'); st.id = 'gw-audio-css';
    st.textContent =
      '#gw-audio-btn{pointer-events:auto;margin:6px 0 0 6px;display:inline-flex;align-items:center;gap:5px;vertical-align:top;' +
      'background:#2b2140;color:#e8b84a;border:0;box-shadow:inset 0 0 0 2px #e8b84a;border-radius:5px;padding:4px 8px;' +
      'font:bold 13px Georgia,"Times New Roman",serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
      '#gw-audio-btn:hover{background:#4a3a6e}#gw-audio-btn:focus-visible{outline:2px solid #f7f1e3;outline-offset:1px}' +
      '#gw-audio-btn.on{background:#e8b84a;color:#2b2140;box-shadow:none}#gw-audio-btn.on:hover{background:#f2cc6a}#gw-audio-btn svg{display:block}' +
      '#gw-audio-btn.fixed{position:fixed;top:10px;left:50%;transform:translateX(-50%);margin:0;z-index:20}' +
      '@media (max-width:600px){#gw-audio-btn .lbl{display:none}#gw-audio-btn{padding:3px 6px}}';
    (document.head || document.documentElement).appendChild(st);
  }
  function updateButton() {
    var b = S.btn; if (!b) return;
    b.className = (S.on ? 'on' : '') + (b.dataset.fixed ? ' fixed' : '');
    b.innerHTML = (S.on ? ICON_ON : ICON_OFF) + '<span class="lbl">' + (S.on ? 'Sound on' : 'Sound off') + '</span>';
    b.setAttribute('aria-pressed', S.on ? 'true' : 'false');
    b.title = S.on ? 'Mute music and sound' : 'Play music and sound';
    b.setAttribute('aria-label', b.title);
  }
  function makeButton(container) {
    injectCss();
    var b = document.createElement('button');
    b.id = 'gw-audio-btn'; b.type = 'button';
    var parent = container, before = null;
    if (!parent) {
      var skip = document.getElementById('skip');
      if (skip && skip.parentNode) { parent = skip.parentNode; before = skip.nextSibling; }
    }
    if (!parent) { parent = document.body; b.dataset.fixed = '1'; }
    parent.insertBefore(b, before);
    var stop = function (e) { e.stopPropagation(); };
    ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach(function (n) { b.addEventListener(n, stop, { passive: true }); });
    b.addEventListener('click', function (e) {
      e.stopPropagation(); e.preventDefault();
      setOn(!S.on, true);
      if (S.on) setTimeout(function () { sfx('click'); }, 30);
    });
    S.btn = b; updateButton();
    return b;
  }

  // ------------------------------------------------------------------------------------------
  // Public API
  // ------------------------------------------------------------------------------------------
  function sfx(name) {
    try {
      if (!S.on || !S.ctx || !S.g || S.ctx.state !== 'running') return;
      var f = SFX[name]; if (!f) return;
      f(S.g, S.ctx.currentTime + 0.01);
    } catch (e) {}
  }

  function install(opts) {
    opts = opts || {};
    if (typeof opts.getTime === 'function') S.getTime = opts.getTime;
    if (S.installed) return GW.Audio;
    S.installed = true;
    try {
      if (!AC() || typeof document === 'undefined') return GW.Audio;   // unsupported: no button, all calls no-op
      makeButton(opts.container || null);
      S.on = readPref();
      updateButton();
      if (S.on) armGesture();
      document.addEventListener('visibilitychange', function () {
        try {
          if (!S.ctx || !S.on) return;
          if (document.hidden) { if (S.ctx.suspend) S.ctx.suspend().catch(function () {}); }
          else if (S.ctx.resume) S.ctx.resume().catch(function () {});
        } catch (e) {}
      });
    } catch (e) {}
    return GW.Audio;
  }

  // Test helper: render the music (and optionally ambience) into an OfflineAudioContext.
  function renderOffline(o) {
    o = o || {};
    var C = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    if (!C) return Promise.reject(new Error('no OfflineAudioContext'));
    var sr = o.sampleRate || 22050, secs = o.seconds || COMPILED.loopSeconds, nf = o.night ? 1 : 0;
    var ctx = new C(2, Math.ceil(sr * secs), sr);
    var g = buildGraph(ctx, { master: LEVELS.master, limiter: o.limiter, reverb: o.reverb });
    var day = Math.cos(nf * Math.PI / 2), night = Math.sin(nf * Math.PI / 2);
    g.layer.day.gain.value = day; g.layer.night.gain.value = night * 0.95; g.layer.both.gain.value = 1 - 0.2 * nf;
    g.music.gain.value = LEVELS.music * (1 - 0.18 * nf);
    if (o.music !== false) {
      var spb = 60 / SONG.bpm, loops = Math.ceil(secs / COMPILED.loopSeconds);
      for (var L = 0; L < loops; L++) COMPILED.events.forEach(function (e) {
        var lw = e.layer === 'day' ? 1 - nf : e.layer === 'night' ? nf : 1;
        var t = L * COMPILED.loopSeconds + e.beat * spb;
        if (lw > 0.03 && t < secs) playEvent(g, e, t, spb);
      });
    }
    var beds = null;
    if (o.ambience) {
      beds = startBeds(g, 0);
      beds.breeze.gain.value = 1 - 0.7 * nf; beds.water.gain.value = 0.8 + 0.4 * nf;
      for (var t = 1; t < secs; t += 3) { if (!nf) bird(g, t, 1); }
      for (var c = 0.5; c < secs; c += 0.8) { if (nf) { cricket(g, c, 1, 4300); cricket(g, c + 0.4, 0.7, 4750); } }
      if (nf) owl(g, 2, 1);
    }
    if (o.rain) {
      var rb = beds || startBeds(g, 0), rv = Math.max(0, Math.min(1, +o.rain));
      if (!beds) { rb.breeze.gain.value = 0; rb.water.gain.value = 0; }
      rb.rain.gain.value = rv * (o.indoor ? 0.45 : 1); rb.rainTone.frequency.value = o.indoor ? 900 : 7500;
      for (var dt = 0.2; dt < secs; dt += 0.06 + Math.random() * (0.5 - 0.3 * rv)) drip(g, dt, rv * (o.indoor ? 0.35 : 1));
    }
    if (o.room === 'dungeon') {
      var rn = { rdrip: 0.4, rcrack: 0.2, snore: 0.3 }; 
      for (var rt = 0.2; rt < secs; rt += 0.1) { if (rn.rdrip < rt) { dungeonDrip(g, rn.rdrip); rn.rdrip += 1.4 + Math.random() * 3.6; } if (rn.rcrack < rt) { torchCrackle(g, rn.rcrack); rn.rcrack += 0.35 + Math.random() * 1.6; } if (rn.snore < rt) { distantSnore(g, rn.snore, o.snoreSwell ? 3.0 : 0.8); rn.snore += 3.5; } }
    }
    if (o.sfx) { var st = 0.3; Object.keys(SFX).forEach(function (k) { SFX[k](g, st); st += 1.2; }); }
    return ctx.startRendering();
  }

  // v10: weather hook, called by js/weather.js (cheap to call every frame: it only stores
  // numbers and nudges gains when something actually changed). Silent unless sound is on.
  function setWeather(w) {
    try {
      w = w || {};
      var r = Math.max(0, Math.min(1, +w.rain || 0)), f = Math.max(0, Math.min(1, +w.fog || 0)), ind = !!w.indoor;
      var changed = Math.abs(r - S.rain) > 0.02 || ind !== S.indoor || (r === 0 && S.rain !== 0);
      S.rain = r; S.fog = f; S.indoor = ind;
      if (changed && S.on && S.g && S.timer) applyMix(false);
    } catch (e) {}
  }

  GW.Audio = {
    install: install,
    setWeather: setWeather,
    setRoomAmbience: setRoomAmbience,
    roomCue: roomCue,
    sfx: sfx,
    isOn: function () { return !!S.on; },
    setOn: function (v) { try { setOn(v, false); } catch (e) {} },
    toggle: function () { try { setOn(!S.on, false); } catch (e) {} },
    SONG: SONG,
    SFX_NAMES: Object.keys(SFX),
    _state: function () {
      return { err: S.lastError || null, ctx: S.ctx ? S.ctx.state : 'none', clock: S.ctx ? +S.ctx.currentTime.toFixed(2) : 0, running: !!S.timer, armed: S.armed, loop: S.loopNo, event: S.evIndex,
        night: +nightFactor(timeNow()).toFixed(2), rain: +S.rain.toFixed(2), indoor: S.indoor, room: S.room, rainBed: S.beds && S.beds.rain ? +S.beds.rain.gain.value.toFixed(3) : 0, master: S.g ? +S.g.master.gain.value.toFixed(3) : 0,
        nightLayer: S.g ? +S.g.layer.night.gain.value.toFixed(2) : 0 };
    },
    _compiled: COMPILED,
    _nightFactor: nightFactor,
    _noteToMidi: noteToMidi,
    renderOffline: renderOffline
  };
})();
