/* Cache-cache: the duos hide under cushions, lift two to bring one back together. No timer, nothing to lose. */
(function () {
  'use strict';
  var B = window.B, TAU = Math.PI * 2;
  var LEVELS = [
    { name: 'Petit coin', text: 'Quatre duos cachés.', duos: 4 },
    { name: 'Grand canapé', text: 'Six duos cachés.', duos: 6 },
    { name: 'Toute la maison', text: 'Huit duos cachés.', duos: 8 }
  ];
  var TINTS = [['#C4141B', '#9A0C14'], ['#BD8716', '#8F620A'], ['#22316A', '#141F4A'], ['#1F6B3D', '#124A29']];
  var PEEK = 2.5, SHOWN = 1.3; /* seconds: the first look, and two that do not go together */
  var cards = [], up = [], level = 0, tries, found, clock, peek, wait, overT, focus, press, wasTuto, label, sprites = {};

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* Coton and Caramel are always there, the others are drawn from the fifteen friends */
  function deal(n) {
    var duos = [['coton', 'caramel']].concat(shuffle(B.cast.ids.slice()).slice(0, n - 1).map(function (id) { return [id, B.duos[id]]; }));
    var list = [];
    duos.forEach(function (two, d) {
      two.forEach(function (who) { list.push({ who: who, duo: d, tint: 0, open: 0, shown: false, found: 0, life: B.life(who), x: 0, y: 0, s: 0 }); });
    });
    cards = shuffle(list);
    cards.forEach(function (c, i) { c.tint = i % TINTS.length; });
    up = []; tries = 0; found = 0; wait = 0; overT = 0; focus = -1; press = null;
    layout(); count();
  }
  function start(n) { level = n; deal(LEVELS[n - 1].duos); peek = PEEK; say('Regarde bien…'); }
  function mate(c) { for (var i = 0; i < cards.length; i++) if (cards[i] !== c && cards[i].duo === c.duo) return cards[i]; }
  function name(who) { return who === 'coton' ? 'Coton' : who === 'caramel' ? 'Caramel' : B.cast[who].name; }

  /* ---- the board: the biggest cushions that fit ---- */
  function layout() {
    if (!cards.length) return;
    var n = cards.length, l = B.insets.left + 10, w = B.w - B.insets.right - 10 - l;
    var y0 = B.top + (B.tuto.active ? 86 : 4), h = B.h - B.insets.bottom - 70 - y0;
    var best = null;
    for (var cols = 2; cols <= n; cols++) {
      var rows = Math.ceil(n / cols), s = Math.min(w / cols, h / rows, 190), full = n % cols === 0;
      var score = s * (full ? 1.12 : 1);
      if (!best || score > best.score) best = { score: score, cols: cols, rows: rows, s: s };
    }
    var s0 = best.s, top = y0 + (h - best.rows * s0) / 2;
    cards.forEach(function (c, i) {
      var row = Math.floor(i / best.cols), inRow = Math.min(best.cols, n - row * best.cols);
      c.s = s0; c.x = l + (w - inRow * s0) / 2 + (i % best.cols + .5) * s0; c.y = top + (row + .5) * s0;
    });
    sprites = {};
  }

  /* a sewn cushion, drawn once per size and colour */
  function cushion(tint, s) {
    var px = Math.ceil(s * B.dpr), key = tint + ':' + px;
    if (sprites[key]) return sprites[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = px;
    var x = cv.getContext('2d'); x.scale(px, px);
    function shape() {
      x.beginPath();
      x.moveTo(.14, .1); x.quadraticCurveTo(.5, .04, .86, .1); x.quadraticCurveTo(.97, .12, .92, .24);
      x.quadraticCurveTo(.95, .5, .92, .76); x.quadraticCurveTo(.97, .9, .84, .9); x.quadraticCurveTo(.5, .95, .16, .9);
      x.quadraticCurveTo(.03, .9, .08, .76); x.quadraticCurveTo(.05, .5, .08, .24); x.quadraticCurveTo(.03, .1, .14, .1);
      x.closePath();
    }
    x.save(); x.translate(0, .045); shape(); x.fillStyle = 'rgba(20,0,0,.35)'; x.fill(); x.restore();
    shape(); x.fillStyle = TINTS[tint][0]; x.fill();
    x.save(); shape(); x.clip();
    var g = x.createRadialGradient(.38, .32, .02, .5, .5, .66);
    g.addColorStop(0, 'rgba(255,240,220,.28)'); g.addColorStop(.6, 'rgba(255,240,220,0)'); g.addColorStop(1, TINTS[tint][1]);
    x.fillStyle = g; x.fillRect(0, 0, 1, 1);
    var rand = B.plush.rng(tint + 5);
    B.plush.pile(x, rand, 260, 0, 0, 1, 1, [TINTS[tint][1], '#FFE2C8'], .035, .22);
    x.restore();
    x.save(); x.translate(.5, .5); x.scale(.8, .8); x.translate(-.5, -.5); shape(); x.restore();
    x.setLineDash([.045, .04]); x.lineWidth = .018; x.strokeStyle = '#F6EADB'; x.stroke(); x.setLineDash([]);
    x.beginPath(); x.arc(.5, .5, .075, 0, TAU); x.fillStyle = '#F6EADB'; x.fill();
    x.strokeStyle = '#8E2A20'; x.lineWidth = .014;
    [[-1, -1], [-1, 1]].forEach(function (d) { x.beginPath(); x.moveTo(.5 + d[0] * .028, .5 + d[1] * .028); x.lineTo(.5 - d[0] * .028, .5 - d[1] * .028); x.stroke(); });
    return (sprites[key] = cv);
  }

  function say(t) { if (label) label.textContent = t; }
  function count() { if (cards.length) say(found + ' / ' + cards.length / 2 + ' duos'); }

  function lift(c) {
    if (!c || c.found || c.shown || peek > 0 || overT) return;
    if (up.length === 2) cover(); /* no need to wait: the two wrong ones go back */
    c.shown = true; up.push(c); c.life.feel('surprise', .5); c.life.sqv += 2.2;
    B.sound.pop(); B.sound.mip(up.length - 1);
    B.announce(name(c.who));
    B.tuto.done(0);
    if (up.length < 2) return;
    tries++;
    var a = up[0], b = up[1];
    if (a.duo !== b.duo) { wait = SHOWN; return; }
    found++; up = [];
    [a, b].forEach(function (o) { o.found = .001; o.life.feel('happy', 0); o.life.sqv += 3; });
    B.sound.clac(.6); B.sound.mmm(0);
    var both = name(a.who) + ' et ' + name(b.who);
    say(both + ' !'); B.announce(both + ', réunis.');
    wait = 0;
    B.tuto.done(1);
    if (found === cards.length / 2 && !B.tuto.active) overT = .001;
  }
  function cover() { up.forEach(function (c) { c.shown = false; }); up = []; wait = 0; }

  /* ---- panels ---- */
  function bestKey(n) { return 'cachette.best' + n; }
  function best(n) { return B.store.get(bestKey(n), 0) | 0; }
  function essais(n) { return n + (n > 1 ? ' essais' : ' essai'); }
  function picker() {
    var close, list = document.createElement('div');
    list.className = 'levels'; level = 0; cards = []; up = []; say('');
    LEVELS.forEach(function (L, i) {
      var n = i + 1, b = B.ui.button('', function () { close(); start(n); }, 'choice', list);
      B.ui.el('strong', '', n + '. ' + L.name, b);
      B.ui.el('span', '', L.text, b);
      if (best(n)) B.ui.el('span', 'best', 'Record : ' + essais(best(n)), b);
    });
    close = B.ui.panel({ title: 'Où se cachent-ils ?', content: list, buttons: [{ text: 'Retour', onClick: function () { B.go('home'); } }] });
  }
  function endPanel() {
    var old = best(level), record = old ? Math.min(old, tries) : tries;
    B.store.set(bestKey(level), record);
    B.sound.win();
    B.ui.panel({
      title: 'Tous réunis !',
      text: cards.length / 2 + ' duos en ' + essais(tries) + '. ' + (old && tries < old ? 'Nouveau record !' : 'Record : ' + essais(record) + '.'),
      buttons: [
        { text: 'Encore', primary: true, onClick: function () { start(level); } },
        { text: 'Changer de cachette', onClick: picker },
        { text: 'Retour', onClick: function () { B.go('home'); } }
      ]
    });
  }

  /* ---- tutorial: a small board, and the hand shows where the partner is ---- */
  function hidden() { for (var i = 0; i < cards.length; i++) if (!cards[i].found && !cards[i].shown) return cards[i]; }
  function tap(c) { return c ? { tap: { x: c.x, y: c.y } } : null; }
  function steps() {
    return [
      { text: 'Touche un coussin : quelqu’un s’y cache.', gesture: function () { return tap(hidden()); } },
      { text: 'Trouve son inséparable : il lui ressemble beaucoup.', gesture: function () { return tap(up.length === 1 ? mate(up[0]) : hidden()); } }
    ];
  }
  function startTuto(force) {
    if (!B.tuto.run('cachette', steps(), force)) return;
    wasTuto = true; level = 0; peek = 0; deal(2);
  }
  function hintGesture() {
    if (overT || peek > 0) return null;
    return tap(up.length === 1 ? up[0] : hidden());
  }

  /* ---- keyboard: arrows choose a cushion, Enter or space lifts it ---- */
  function keydown(e) {
    if (document.querySelector('.veil') || !cards.length || (e.target && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible'))) return;
    var step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (step) { e.preventDefault(); focus = focus < 0 ? 0 : (focus + step + cards.length) % cards.length; B.announce('Coussin ' + (focus + 1)); }
    else if ((e.key === 'Enter' || e.key === ' ') && focus >= 0 && !e.repeat) { e.preventDefault(); lift(cards[focus]); }
  }
  function at(p) {
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (Math.abs(p.x - c.x) <= c.s / 2 && Math.abs(p.y - c.y) <= c.s / 2) return c;
    }
    return null;
  }

  B.scene('cachette', {
    enter: function () {
      B.ui.topbar({ help: function () { startTuto(true); } });
      var bottom = B.ui.el('div', 'bottom');
      label = B.ui.label('', 'small', bottom);
      cards = []; up = []; clock = 0; peek = 0; wasTuto = false; level = 0; overT = 0; focus = -1;
      window.addEventListener('keydown', keydown);
      startTuto(false);
      if (!wasTuto) picker();
      B.tuto.hint(hintGesture);
    },
    exit: function () { window.removeEventListener('keydown', keydown); cards = []; up = []; sprites = {}; label = null; },
    resize: function () { layout(); },
    update: function (dt) {
      clock += dt;
      if (wasTuto && !B.tuto.active) { wasTuto = false; picker(); }
      if (peek > 0 && !document.querySelector('.veil') && (peek -= dt) <= 0) { peek = 0; count(); }
      if (wait > 0 && (wait -= dt) <= 0) cover();
      cards.forEach(function (c) {
        var want = c.shown || c.found || peek > 0 ? 1 : 0;
        c.open = B.reduced ? want : c.open + (want - c.open) * Math.min(1, dt * 12);
        if (c.found) c.found += dt;
        c.life.r = c.s * .34; c.life.tick(dt);
      });
      if (overT > 0 && (overT += dt) > 1.4) { overT = -1; endPanel(); }
    },
    render: function (ctx) {
      B.fabric.draw(ctx, 'felt');
      cards.forEach(function (c, i) {
        var s = c.s, o = c.life;
        /* the seat under the cushion */
        ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = '#062129';
        ctx.beginPath(); ctx.ellipse(c.x, c.y + s * .3, s * .38, s * .13, 0, 0, TAU); ctx.fill(); ctx.restore();
        if (c.open > .04) {
          var hop = c.found && c.found < .6 && !B.reduced ? Math.sin(c.found / .6 * Math.PI) * s * .12 : 0;
          o.x = c.x; o.y = c.y + s * .04 - hop; o.rot = 0; o.draw(ctx);
          if (c.found) B.fabric.motif(ctx, 'heart', c.x + s * .32, c.y - s * .32, s * .1 * Math.min(1, c.found * 4), '#F6A6B2', 1, 3);
        }
        /* the cushion slides up and away */
        if (c.open < .96) {
          ctx.save(); ctx.globalAlpha = 1 - c.open;
          ctx.translate(c.x, c.y - c.open * s * .5); ctx.rotate(c.open * (i % 2 ? .35 : -.35));
          var k = press === c ? .94 : 1; ctx.scale(k, k);
          ctx.drawImage(cushion(c.tint, s), -s / 2, -s / 2, s, s); ctx.restore();
        }
        if (i === focus) B.fabric.ring(ctx, c.x, c.y, s * .48, { dash: 8, gap: 7, color: '#FFD98A' });
      });
    },
    down: function (p) { press = at(p); },
    up: function (p) {
      var c = press; press = null;
      if (c && !p.cancel && at(p) === c) { focus = -1; lift(c); }
    },
    state: function () {
      return {
        level: level, tries: tries, found: found, peek: peek, over: !!overT, tuto: B.tuto.step(), record: best(level || 1),
        cards: cards.map(function (c) { return { who: c.who, duo: c.duo, x: c.x, y: c.y, s: c.s, shown: c.shown, found: !!c.found }; })
      };
    }
  });
})();
