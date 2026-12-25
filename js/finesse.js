/* Finesse: on a slow phone, nearly all the time goes into painting points. When the pictures come too slowly, the canvas gets
   fewer points (2, then 1.5, then 1.2 per CSS px); nothing moves, nothing restarts. The writing is HTML and stays sharp.
   If fewer points do not help (a phone in battery saver shows 30 pictures a second whatever we do), the fine picture comes back.
   The result is kept three days, then tried again: a phone can be slow for one evening only. */
(function () {
  'use strict';
  var B = window.B, KEY = 'finesse', CAPS = [2, 1.5, 1.2], DAYS = 3 * 864e5;
  var SLOW = 23 /* ms per picture: under 43 a second */, SPAN = 1200, REST = 1500;
  var level = 0, settled = false, last = 0, from = 0, rest = 0, slow = 0, times = [];
  var first = {}; /* time per picture of each screen with the fine picture: screens are only compared with themselves */

  function pause(now) { rest = now + REST; times = []; from = 0; slow = 0; }
  function keep() { B.store.set(KEY, { level: level, end: settled, at: Date.now() }); }
  /* the slowest tenth is left out: one hiccup is not a slow phone */
  function mean(list) {
    var a = list.slice().sort(function (x, y) { return x - y; }).slice(0, Math.max(1, Math.floor(list.length * .9)));
    return a.reduce(function (x, y) { return x + y; }, 0) / a.length;
  }
  function change(n, now) { level = n; keep(); pause(now); B.sizeCanvas(); }
  /* the next number of points that this screen would feel */
  function next() {
    for (var i = level + 1; i < CAPS.length; i++) if (CAPS[i] < (window.devicePixelRatio || 1)) return i;
    return 0;
  }

  B.finesse = {
    cap: function () { return CAPS[level]; },
    state: function () { return { level: level, settled: settled }; },
    start: function () {
      var d = B.store.get(KEY, null);
      if (!d || typeof d !== 'object' || !CAPS[d.level] || !(Math.abs(Date.now() - d.at) < DAYS)) return;
      level = d.level; settled = !!d.end;
    },
    /* a new screen has things to prepare: do not count that */
    rest: function () { pause(performance.now()); },
    /* once per picture, before painting */
    frame: function (now) {
      var dt = now - last; last = now;
      if (settled || now < rest) return;
      if (dt > 400) return pause(now); /* the phone was elsewhere */
      if (!from) { from = now; return; }
      times.push(dt);
      if (now - from < SPAN) return;
      var m = mean(times); times = []; from = 0;
      if (m <= SLOW) { slow = 0; return; }
      if (++slow < 2) return;
      slow = 0;
      var name = B.sceneName(), to = next();
      if (!level) first[name] = m;
      if (to) return change(to, now);
      if (!level) { settled = true; return; } /* already as light as it gets */
      if (!first[name]) return;
      settled = true;
      if (m > first[name] * .85) change(0, now); else keep();
    }
  };
})();
