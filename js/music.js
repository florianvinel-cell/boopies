/* The music: "Cute tune", from "4 Music Box Tracks" by Aureolus_Omicron (CC0, see README), in D major.
   The clacs and the little voices sing in the chord being played: CHORDS follows the composer's own score.
   B.music.sync() starts or stops it according to the sound mode. If the file cannot be loaded, the game stays in tune, without it. */
(function () {
  'use strict';
  var B = window.B, M = B.music = {};
  var FILE = 'musique/boite-a-musique.mp3', BPM = 112, PAD = .5; /* half a second of the loop itself around it, so that mp3 edges are never heard */
  /* one letter per two beats: D, G, A major; E, B minor; F = F sharp and A only */
  var CHORDS = 'DDDDDDDADDDDDEAEDGADGEDADGADGEDADDAADDAADDAADEAEDGADGEDADGADGEDD';
  var NOTES = { D: [2, 6, 9], G: [7, 11, 2], A: [9, 1, 4], E: [4, 7, 11], B: [11, 2, 6], F: [6, 9] }, PENTA = [2, 4, 6, 9, 11];
  var BEATS = CHORDS.length * 2, LOOP = BEATS * 60 / BPM;
  var ac = null, bus = null, buf = null, asked = false, src = null, t0 = 0, at = 0, last = 0;
  M.LEVEL = .3;

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function partial(c, dest, f, t, peak, d) {
    var o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .03);
  }
  /* a plucked little metal blade */
  M.pluck = function (c, dest, m, t, v, d) {
    var f = hz(m);
    partial(c, dest, f, t, v, d); partial(c, dest, f * 2.01, t, v * .18, d * .45); partial(c, dest, f * 5.4, t, v * .05, .09);
  };

  function load() {
    if (asked) return;
    asked = true;
    fetch(FILE).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (yes, no) { ac.decodeAudioData(b, yes, no); }); })
      .then(function (b) { buf = b; M.sync(); }, function () { setTimeout(function () { asked = false; }, 20000); }); /* next touch after a while: try again */
  }
  function where() { return src ? ((ac.currentTime - t0) % LOOP + LOOP) % LOOP : at; }
  M.sync = function () {
    var g = B.sound.graph && B.sound.graph();
    if (!g) return;
    if (!ac) { ac = g.ac; bus = ac.createGain(); bus.gain.value = 0; bus.connect(g.dest); }
    var t = ac.currentTime;
    if (B.sound.mode === 'all') {
      if (!buf) return load();
      if (src) return;
      src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + LOOP;
      src.connect(bus); src.start(t, PAD + at); t0 = t - at; /* picks up where it was */
      bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(M.LEVEL, t, .5);
    } else if (src) {
      at = where(); src.stop(t + .4); src = null;
      bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, .06);
    }
  };

  /* the note a clac sings: it belongs to the chord being heard (or about to be, right before a change),
     higher when they flew from further, and never twice the same in a row. Without music: the same scale. */
  M.chord = function () {
    return src ? NOTES[CHORDS[Math.floor((where() + .1) * BPM / 120) % CHORDS.length]] : PENTA;
  };
  M.note = function (far) {
    var pcs = M.chord(), list = [];
    for (var m = 62; m <= 86; m++) if (pcs.indexOf(m % 12) >= 0) list.push(m);
    var i = Math.round(B.clamp(far || 0, 0, 1) * (list.length - 1));
    if (list[i] === last) i += i === 0 ? 1 : i === list.length - 1 || Math.random() < .5 ? -1 : 1;
    return (last = list[i]);
  };
  /* seconds until the next beat (0 without music) */
  M.toBeat = function () { if (!src) return 0; var b = where() * BPM / 60; return (Math.ceil(b) - b) * 60 / BPM; };
  M.state = function () { return { on: !!src, loaded: !!buf, at: where(), bpm: BPM, loop: LOOP }; };
})();
