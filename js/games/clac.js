/* Home = Clac !: a toy, played right on the first page (the other games are behind "Mini-jeux", js/home.js). Each clac is counted, for ever, and embroiders one motif. Past FULL motifs the oldest one makes room. */
(function () {
  'use strict';
  var B = window.B;
  var COLORS = ['red', 'green', 'mustard', 'night'], FULL = 40, PARTY = 50, VOICE = 5;
  var TYPES = ['heart', 'star', 'flower', 'leaf', 'paw'];
  var THREADS = {
    red: ['#F6EADB', '#F2B431', '#F6A6B2', '#8FD6B0', '#8CC8F0', '#C9A7EB'],
    green: ['#F6EADB', '#F2B431', '#F6A6B2', '#F0604D', '#8CC8F0', '#C9A7EB'],
    mustard: ['#FFF6E6', '#A91D22', '#1F5E46', '#2B4A8C', '#7A2F6B', '#F58FA0'],
    night: ['#F6EADB', '#F2B431', '#F6A6B2', '#8FD6B0', '#F0604D', '#8CC8F0']
  };
  var pair, data, layer, layerKey, anims, counter, newBtn, party, menu, head, bottom;
  var area = { top: 0, bottom: 0 }; /* the blanket between the title and the bottom labels */

  function radius() { return B.clamp(Math.min(B.w * .2, B.h * .18), 44, 130); }
  function bounds() {
    var r = pair ? pair.r : radius();
    return { x0: r * .85 + B.insets.left, x1: B.w - r * .85 - B.insets.right, y0: area.top + r * 1.05, y1: area.bottom - r };
  }
  function measure() {
    var h = head.getBoundingClientRect();
    area.top = h.height ? h.bottom : B.top; /* no title on short landscape screens */
    area.bottom = bottom.getBoundingClientRect().top - 4;
  }
  function load() {
    var d = B.store.get('clac', null);
    if (!d || !Array.isArray(d.motifs)) d = { color: 0, motifs: [] };
    d.motifs = d.motifs.filter(function (m) { return m && isFinite(m.x) && isFinite(m.y) && isFinite(m.s) && TYPES.indexOf(m.t) >= 0; });
    if (!(d.total >= d.motifs.length)) d.total = d.motifs.length;
    return d;
  }
  function px(m) { return { x: m.x * B.w, y: m.y * B.h, s: m.s * Math.min(B.w, B.h) }; }
  function drawMotif(ctx, m, progress) { var p = px(m); B.fabric.motif(ctx, m.t, p.x, p.y, p.s, m.c, progress, m.k); }
  function buildLayer() {
    var key = [B.w, B.h, B.dpr].join();
    layerKey = key;
    layer = layer || document.createElement('canvas');
    layer.width = Math.round(B.w * B.dpr); layer.height = Math.round(B.h * B.dpr);
    var c = layer.getContext('2d'); c.scale(B.dpr, B.dpr);
    B.fabric.draw(c, 'fleece', COLORS[data.color] || 'red'); /* one full-screen blit per frame, not two */
    data.motifs.forEach(function (m) { if (!anims.some(function (a) { return a.m === m; })) drawMotif(c, m, 1); });
  }
  /* unpick the oldest motif: repaint the bare blanket over it */
  function unpick() {
    var m = data.motifs.shift(), p = px(m), c = layer.getContext('2d'), s = p.s * 1.35 + 4;
    anims = anims.filter(function (a) { return a.m !== m; });
    c.save(); c.beginPath(); c.rect(p.x - s, p.y - s, s * 2, s * 2); c.clip();
    B.fabric.draw(c, 'fleece', COLORS[data.color] || 'red');
    data.motifs.forEach(function (o) {
      var q = px(o), d = s + q.s * 1.35;
      if (Math.abs(q.x - p.x) < d && Math.abs(q.y - p.y) < d && !anims.some(function (a) { return a.m === o; })) drawMotif(c, o, 1);
    });
    c.restore();
  }
  /* nearest free spot around (x,y): no overlap with motifs, nor hidden under a Boopie */
  function spot(x, y, s) {
    var tries = [[s, true], [s * .75, true], [s * .75, false], [s * .55, false]];
    for (var k = 0; k < tries.length; k++) {
      var sz = tries[k][0], bodies = tries[k][1];
      var x0 = sz * 1.2 + 4, x1 = B.w - sz * 1.2 - 4, y0 = area.top + sz, y1 = area.bottom - sz;
      for (var d = 0; d < Math.max(B.w, B.h); d += sz * .5) {
        var n = d ? Math.ceil(d / (sz * .3)) : 1, a0 = -Math.PI / 2;
        for (var i = 0; i < n; i++) {
          var a = a0 + i / n * Math.PI * 2, qx = x + Math.cos(a) * d, qy = y + Math.sin(a) * d;
          if (qx < x0 || qx > x1 || qy < y0 || qy > y1) continue;
          if (data.motifs.some(function (m) { var p = px(m); return Math.hypot(p.x - qx, p.y - qy) < (p.s + sz) * 1.05; })) continue;
          if (bodies && pair.list.some(function (o) { return B.hitBoopie({ x: o.x, y: o.y, r: o.r + sz * .8, rot: o.rot }, qx, qy); })) continue;
          return { x: qx, y: qy, s: sz };
        }
      }
    }
    return { x: B.clamp(x, s, B.w - s), y: B.clamp(y, area.top + s, area.bottom - s), s: s * .55 };
  }
  function embroider(x, y, dist) {
    data.total++;
    if (data.total % PARTY === 0) { party.start(data.total / PARTY - 1); counter.classList.remove('fete'); void counter.offsetWidth; counter.classList.add('fete'); }
    else party.react(data.total - 1, data.total % VOICE !== 0); /* a reaction each time, their voices only now and then */
    while (data.motifs.length >= FULL) unpick();
    var far = Math.min(1, dist / (pair.r * 6)), min = Math.min(B.w, B.h);
    var size = B.clamp(min * (.036 + far * .034), 11, 36);
    var at = spot(x, y, size), threads = THREADS[COLORS[data.color]];
    var n = data.total;
    var m = { x: at.x / B.w, y: at.y / B.h, s: at.s / min, t: TYPES[(Math.random() * TYPES.length) | 0], c: threads[(n + ((Math.random() * 3) | 0)) % threads.length], k: n % 12 };
    data.motifs.push(m); B.store.set('clac', data);
    anims.push({ m: m, t: 0 }); /* silent: the clac itself sings, see B.music.note */
    count();
    if (B.collection.check()) B.collection.announce();
  }
  function count() {
    var n = data.total;
    counter.textContent = n.toLocaleString('fr-FR') + (n > 1 ? ' clacs' : ' clac');
    newBtn.hidden = data.motifs.length < FULL;
  }
  function fresh() {
    data.color = (data.color + 1) % COLORS.length; data.motifs = []; B.store.set('clac', data);
    anims = []; buildLayer(); count();
  }
  function dragHint() {
    var bd = bounds(), a = pair.a, b = pair.b, o = a.x <= b.x ? a : b, s = -1;
    return { from: { x: o.x, y: o.y + pair.r * .1 }, to: { x: B.clamp(o.x + s * pair.r * 1.1, 24, B.w - 24), y: B.clamp(o.y + pair.r * 1.2, bd.y0, area.bottom - 20) } };
  }
  function steps() {
    return [
      { text: 'Pose ton doigt sur un Boopie et écarte-le.', gesture: dragHint },
      { text: 'Lâche !', gesture: function () { var h = pair.a.held !== null ? pair.a : pair.b.held !== null ? pair.b : null; return h ? { release: { x: h.grab.px, y: h.grab.py } } : null; } },
      { text: 'Chaque clac brode un motif. Continue tant que tu veux.', gesture: dragHint }
    ];
  }

  function middle() { pair.place(B.w / 2, (area.top + area.bottom) / 2); }

  B.scene('home', {
    enter: function () {
      data = load(); anims = []; layerKey = '';
      var root = B.ui.el('main', 'home');
      head = B.ui.el('header', '', null, root);
      B.ui.el('h1', '', 'Boopies', head);
      B.home.collection(root);
      var tools = B.ui.el('div', 'tools', null, root);
      B.ui.button('?', function () { menu.close(); if (!pair.joined && !pair.flight) middle(); B.tuto.run('clac', steps(), true); }, 'small help', tools).setAttribute('aria-label', 'Revoir le tutoriel');
      B.ui.mute(tools);
      bottom = B.ui.el('div', 'bottom', null, root);
      var row = B.ui.el('div', 'row', null, bottom);
      counter = B.ui.label('', 'small', row); counter.setAttribute('role', 'status');
      newBtn = B.ui.button('Nouvelle couverture', fresh, 'small', row);
      menu = B.home.menu(bottom);
      count(); measure();
      pair = new B.Pair({
        r: radius(), bounds: bounds, who: B.collection.pair(),
        onClac: function (x, y, d) {
          B.sound.clac(Math.min(1, d / (pair.r * 6)));
          embroider(x, y, d);
          B.tuto.done(1); B.tuto.done(2);
        },
        onPop: function () { B.sound.pop(); B.tuto.done(0); },
        onTap: function () { B.sound.squeak(); },
        onRelease: function () { /* step 2 ends on the clac that follows */ }
      });
      middle();
      party = B.party(pair);
      B.tuto.run('clac', steps());
      B.tuto.hint(dragHint);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (pair) B.resize(); });
    },
    resize: function () {
      if (!pair) return;
      measure(); pair.resize(radius()); if (pair.joined) middle();
      buildLayer();
    },
    exit: function () { pair = null; party = null; layer = null; anims = []; menu = head = bottom = null; },
    update: function (dt) {
      pair.update(dt); party.update(dt);
      for (var i = anims.length - 1; i >= 0; i--) {
        var a = anims[i]; a.t += dt;
        if (a.t >= .6) {
          anims.splice(i, 1);
          var c = layer.getContext('2d'); drawMotif(c, a.m, 1);
        }
      }
    },
    render: function (ctx) {
      if (layerKey !== [B.w, B.h, B.dpr].join()) buildLayer();
      ctx.drawImage(layer, 0, 0, B.w, B.h);
      anims.forEach(function (a) { drawMotif(ctx, a.m, Math.min(1, a.t / .6)); });
      party.draw(ctx);
    },
    down: function (p) { menu.close(); party.stop(); pair.down(p); },
    move: function (p) { pair.move(p); },
    up: function (p) { pair.up(p); },
    state: function () {
      var s = B.pairState(pair);
      s.motifs = data.motifs.length; s.total = data.total; s.color = COLORS[data.color]; s.tuto = B.tuto.step(); s.party = party.state(); s.menu = menu.isOpen();
      return s;
    }
  });
})();
