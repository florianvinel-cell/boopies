/* A tiny music-box waltz, composed for the game and played live by WebAudio: no file, works offline.
   Same pentatonic scale as the clacs, so that every clac is in tune with it.
   B.music.sync() starts or stops it according to the sound mode; B.music.place(sceneName) sets the pace. */
(function () {
  'use strict';
  var B = window.B, M = B.music = {};
  /* one row per bar of 3 beats: [bass, chord note, chord note], then the tune as [beat, midi note, length] */
  var BARS = [
    [[48, 64, 67], [0, 76, 1], [1, 79, 1], [2, 76, 1]],
    [[45, 60, 64], [0, 72, 2], [2, 69, 1]],
    [[41, 60, 69], [0, 69, 1], [1, 72, 1], [2, 74, 1]],
    [[43, 62, 67], [0, 74, 3]],
    [[48, 64, 67], [0, 76, 1], [1, 79, 1], [2, 81, 1]],
    [[40, 64, 67], [0, 79, 2], [2, 76, 1]],
    [[41, 60, 69], [0, 74, 1], [1, 72, 1], [2, 69, 1]],
    [[43, 62, 67], [0, 74, 3]],
    [[45, 60, 64], [0, 72, 1], [1, 76, 1], [2, 81, 1]],
    [[41, 60, 69], [0, 81, 2], [2, 79, 1]],
    [[48, 64, 67], [0, 76, 1], [1, 79, 1], [2, 76, 1]],
    [[43, 62, 67], [0, 74, 3]],
    [[41, 60, 69], [0, 69, 1], [1, 72, 1], [2, 74, 1]],
    [[48, 64, 67], [0, 76, 2], [2, 72, 1]],
    [[43, 62, 67], [0, 74, 1], [1, 76, 1], [2, 74, 1]],
    [[48, 64, 67], [-.13, 67, .5], [0, 72, 3]] /* two notes that meet: the clac */
  ];
  /* the chord under each bar, as pitch classes: C, Am, F, G, C, Em, F, G... */
  var C = [0, 4, 7], AM = [9, 0, 4], F = [5, 9, 0], G = [7, 2], EM = [4, 7];
  var CHORDS = [C, AM, F, G, C, EM, F, G, AM, F, C, G, F, C, G, C], PENTA = [0, 2, 4, 7, 9];
  var PACE = { home: 84, collection: 84, clac: 80, retrouvailles: 70, gouter: 98 };
  var bpm = 84, bus = null, ac = null, timer = 0, next = 0, bar = 0, pass = 0, played = [], last = 0;

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function partial(c, dest, f, t, peak, d) {
    var o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .03);
  }
  /* a plucked little metal blade, felt-damped */
  function pluck(c, dest, m, t, v, d) {
    var f = hz(m);
    partial(c, dest, f, t, v, d); partial(c, dest, f * 2.01, t, v * .18, d * .45); partial(c, dest, f * 5.4, t, v * .05, .09);
  }
  function playBar(c, dest, n, p, t, beat) {
    var b = BARS[n], again = p % 4;
    pluck(c, dest, b[0][0], t, .2, beat * 2.8);
    pluck(c, dest, b[0][1], t + beat, .075, beat * 1.5);
    pluck(c, dest, b[0][2], t + beat * 2, .075, beat * 1.4);
    if (again === 3 && n < 8) return; /* now and then the tune rests and lets the chords go by */
    for (var i = 1; i < b.length; i++) {
      var q = b[i], up = again === 2 && n >= 8 && n < 12 ? 12 : 0;
      pluck(c, dest, q[1] + up, Math.max(0, t + q[0] * beat), up ? .1 : .17, .5 + q[2] * beat * 1.1);
    }
  }
  function makeBus(c, dest) {
    var g = c.createGain(), lp = c.createBiquadFilter(), d = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 3800; d.delayTime.value = .34; fb.gain.value = .3; wet.gain.value = .28;
    g.connect(lp); lp.connect(dest); lp.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(dest);
    return g;
  }
  M.LEVEL = .42;

  function schedule() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime) next = ac.currentTime + .15; /* late after a pause: never rush to catch up */
    while (next < ac.currentTime + .7) {
      var beat = 60 / bpm;
      playBar(ac, bus, bar, pass, next, beat);
      played.push({ t: next, n: bar }); if (played.length > 4) played.shift();
      next += beat * 3;
      if (++bar >= BARS.length) { bar = 0; pass++; }
    }
  }
  function fade(to, s) { var t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(to, t, s); }
  M.sync = function () {
    var g = B.sound.graph && B.sound.graph();
    if (!g) return;
    if (ac !== g.ac) { ac = g.ac; bus = makeBus(ac, g.dest); bus.gain.value = 0; next = 0; }
    if (B.sound.mode === 'all') {
      if (timer) return;
      fade(M.LEVEL, .8); schedule(); timer = setInterval(schedule, 200);
    } else if (timer) { clearInterval(timer); timer = 0; fade(0, .08); }
  };
  /* the note a clac sings: it belongs to the chord being heard (or about to be, right before a new bar),
     higher when they flew from further, and never twice the same in a row. Without music: the same scale. */
  M.chord = function () {
    var now = ac && timer ? ac.currentTime + .1 : -1, c = null;
    played.forEach(function (p) { if (p.t <= now) c = CHORDS[p.n]; });
    return c || PENTA;
  };
  M.note = function (far) {
    var pcs = M.chord(), list = [];
    for (var m = 60; m <= 86; m++) if (pcs.indexOf(m % 12) >= 0) list.push(m);
    var i = Math.round(B.clamp(far || 0, 0, 1) * (list.length - 1));
    if (list[i] === last) i += i === 0 ? 1 : i === list.length - 1 || Math.random() < .5 ? -1 : 1;
    return (last = list[i]);
  };
  M.pluck = function (c, dest, m, t, v, d) { pluck(c, dest, m, t, v, d); };
  M.place = function (name) { bpm = PACE[name] || 84; };
  M.state = function () { return { on: !!timer, bar: bar, pass: pass, bpm: bpm }; };
  /* used by tests: the same music in an offline context */
  M.render = function (c, passes, pace) {
    var b = makeBus(c, c.destination), beat = 60 / pace, t = .2; b.gain.value = M.LEVEL;
    for (var p = 0; p < passes; p++) for (var n = 0; n < BARS.length; n++) { playBar(c, b, n, p, t, beat); t += beat * 3; }
    return t;
  };
})();
