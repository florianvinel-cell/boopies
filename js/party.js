/* Every clac on the home page: a small reaction of less than a second, at once (SMALL). In Clac !, the same every 10 clacs, and every 50 the pair dances for four beats of the music (eight for the hug), with tiny voices in tune.
   Never blocks the game: it only changes how the pair is drawn, and fades away as soon as it is touched. */
(function () {
  'use strict';
  var B = window.B, PI = Math.PI;
  function hop(u) { return u > 0 && u < 1 ? Math.sin(u * PI) : 0; }
  function ease(u) { u = B.clamp(u, 0, 1); return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  /* each dance: pose(o, i, k) with k in beats (0..4), i = 0 for the left one; voice = [beat, who, sound] */
  var DANCES = [
    { name: 'chacun son tour', voice: [[0, 0], [1, 1], [2, 0], [3, 1], [3.5, 0]],
      pose: function (o, i, k, r) {
        var h = hop(k - i) + hop(k - 2 - i); o.y -= h * r * .5; o.rot += (i ? 1 : -1) * h * .12; o.sy *= 1 + h * .05;
      } },
    { name: 'pirouette', voice: [[0, 0], [.5, 1], [1.5, 0], [2.5, 1], [3.5, 0], [3.5, 1]], turn: 3.4,
      pose: function (o, i, k, r) { o.y -= hop(k / 4) * r * .35; } },
    { name: 'câlin', slow: 2, voice: [[0, 0, 'mmm'], [.25, 1, 'mmm'], [2.5, 0], [3, 1]],
      pose: function (o, i, k, r) {
        var h = Math.min(1, hop(k / 4) * 1.6), s = i ? 1 : -1;
        o.x -= s * h * r * .07; o.rot -= s * h * .1 - Math.sin(k * PI) * .06 * h; o.sx *= 1 - h * .05; o.sy *= 1 + h * .035;
      } },
    { name: 'culbute', voice: [[0, 0], [.12, 1], [1.6, 0], [1.72, 1], [3, 0], [3.12, 1]],
      pose: function (o, i, k, r) {
        var s = i ? 1 : -1, h = hop(k / 2.4); o.y -= h * r * .95; o.x += s * h * r * .28; o.rot += s * ease((k - .3) / 1.8) * 2 * PI;
        o.y -= hop((k - 3) / 1) * r * .22;
      } }
  ];
  var SMALL = [
    { name: 'petit bond', len: 2, hearts: 3, voice: [[0, 0], [.12, 1]],
      pose: function (o, i, k, r) { var h = hop(k / 1.1) + hop((k - 1.1) / .7) * .4; o.y -= h * r * .3; o.sy *= 1 + h * .05; o.sx *= 1 - h * .04; } },
    { name: 'dandinement', len: 2, hearts: 2, voice: [[0, 1], [1, 0]],
      pose: function (o, i, k, r) { var w = Math.sin(k * 2 * PI) * hop(k / 2); o.rot += w * .16; o.x += w * r * .08; o.y -= Math.abs(w) * r * .06; } },
    { name: 'bisou', len: 2.4, hearts: 5, late: 1, voice: [[.9, 0], [1.3, 1]],
      pose: function (o, i, k, r) { var s = i ? 1 : -1, h = Math.min(1, hop(k / 2.4) * 1.3); o.rot -= s * h * .2; o.x -= s * h * r * .05; o.sx *= 1 - h * .04; } },
    { name: 'frisson de joie', len: 2, hearts: 3, voice: [[0, 0], [.25, 1], [.5, 0], [.75, 1]],
      pose: function (o, i, k, r) { var h = hop(k / 1.7); o.rot += Math.sin(k * 9 * PI + i * PI) * .05 * h; o.y -= h * r * .1; o.sy *= 1 + h * .05; } },
    { name: 'toupie', len: 2, hearts: 2, voice: [[0, 0], [.6, 1]],
      pose: function (o, i, k, r) { var s = i ? 1 : -1, h = hop(k / 1.8); o.y -= h * r * .45; o.x += s * h * r * .3; o.rot += s * ease(k / 1.8) * 2 * PI; } },
    { name: 'à toi, à moi', len: 2, hearts: 2, voice: [[0, 0], [.8, 1]],
      pose: function (o, i, k, r) { var h = hop((k - i * .8) / 1.1); o.y -= h * r * .38; o.sy *= 1 + h * .06; o.sx *= 1 - h * .04; } },
    { name: 'gros câlin', len: 2.2, hearts: 4, late: .4, voice: [[.2, 0], [.5, 1]],
      pose: function (o, i, k, r) { var s = i ? 1 : -1, h = Math.min(1, hop(k / 2.2) * 1.4); o.x -= s * h * r * .1; o.sx *= 1 - h * .1; o.sy *= 1 + h * .07; o.rot += Math.sin(k * 2 * PI) * .05 * h; } },
    { name: 'tour de manège', len: 2.4, hearts: 3, voice: [[0, 1], [1.2, 0]], turn: 2.2,
      pose: function (o, i, k, r) { o.y -= hop(k / 2.2) * r * .2; } }
  ];
  B.party = function (pair) {
    var small = false, PAUSE = -.25, QUICK = .4 /* seconds per beat of the small ones: they do not wait for the music */;
    var P = { on: false }, D = null, wait = false, k = 0, amp = 0, beat = .7, said = 0, hearts = 0, leaving = false, mute = false;
    function heart() {
      var r = pair.r, x = (pair.a.x + pair.b.x) / 2, y = (pair.a.y + pair.b.y) / 2 - r * .7;
      pair.hearts.push({ x: x + (Math.random() - .5) * r, y: y, vx: (Math.random() - .5) * r * 1.6, vy: -r * (1.3 + Math.random()), t: 0, s: r * (.08 + Math.random() * .08) });
    }
    /* the n-th big dance */
    P.start = function (n) { small = false; PAUSE = -.25; go(DANCES, n, false); };
    /* the n-th small reaction; a big dance still waiting for the fingers to leave comes first */
    P.react = function (n, silent) { if (wait && !small) return; small = true; PAUSE = -.05; go(SMALL, n, silent); };
    function go(LIST, n, silent) { mute = !!silent; D = LIST[n % LIST.length]; wait = true; P.on = false; k = PAUSE; }
    P.stop = function () { if (P.on && !small) leaving = true; };
    P.update = function (dt) {
      if (wait) { /* as soon as they are together and nobody holds them */
        if (!pair.joined || (!small && B.held())) { k = PAUSE; return; }
        if ((k += dt) < 0) return;
        wait = false; P.on = true; leaving = false; amp = 1; said = 0; hearts = 0;
        if (small) { beat = QUICK; k = 0; }
        else { beat = 60 / B.music.state().bpm * (D.slow || 1); k = -B.music.toBeat() / beat; /* starts right on the beat */ }
      }
      if (!P.on) return;
      if (!pair.joined) leaving = true;
      k += dt / beat;
      if (leaving) { if ((amp -= dt / .15) <= 0) P.on = false; return; }
      while (said < D.voice.length && D.voice[said][0] <= k) { var v = D.voice[said++]; if (!mute) B.sound[v[2] || 'mip'](v[1]); }
      while (hearts < (D.hearts || (B.reduced ? 3 : 10)) && k > (D.late || 0) + hearts * (D.hearts ? .2 : B.reduced ? 1.2 : .36)) { hearts++; heart(); }
      pair.a.feel('happy', .4); pair.b.feel('happy', .4);
      if (k >= (D.len || 4)) P.on = false;
    };
    P.draw = function (ctx) {
      if (!P.on || B.reduced) return pair.draw(ctx);
      var l = pair.a.x <= pair.b.x ? [pair.a, pair.b] : [pair.b, pair.a], cx = (l[0].x + l[1].x) / 2, cy = (l[0].y + l[1].y) / 2;
      var keep = l.map(function (o) { return { x: o.x, y: o.y, rot: o.rot, sx: o.sx, sy: o.sy }; });
      l.forEach(function (o, i) {
        D.pose(o, i, k, pair.r);
        if (D.turn) {
          var a = ease(k / D.turn) * 2 * PI, dx = keep[i].x - cx, dy = keep[i].y - cy, lift = o.y - keep[i].y;
          o.x = cx + dx * Math.cos(a) - dy * Math.sin(a); o.y = cy + dx * Math.sin(a) + dy * Math.cos(a) + lift; o.rot += a;
        }
        if (amp < 1) { /* touched: slip back into place */
          var q = Math.max(0, amp), K = keep[i], turn = o.rot - K.rot; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          o.x = K.x + (o.x - K.x) * q; o.y = K.y + (o.y - K.y) * q; o.rot = K.rot + turn * q;
        }
      });
      pair.draw(ctx);
      l.forEach(function (o, i) { var K = keep[i]; o.x = K.x; o.y = K.y; o.rot = K.rot; o.sx = K.sx; o.sy = K.sy; });
    };
    P.state = function () { return { on: P.on, wait: wait, name: D && D.name, beat: k }; };
    return P;
  };
})();
