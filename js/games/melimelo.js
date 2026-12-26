/* Méli-mélo: swap two neighbours to line up three friends and bring Coton down to Caramel. No timer, no move limit, nothing to lose.
   Rules: js/games/melimelo-regles.js. */
(function () {
  'use strict';
  var B = window.B, M = window.BoopiesMeli, TAU = Math.PI * 2;
  var FRIENDS = ['menthe', 'truffe', 'glacon', 'citron', 'cannelle'];
  var PATCH = ['#2F7D3C', '#D4546F', '#2B4C8C', '#D99A12', '#7A4423'];
  var SWAP = .15, POP = .24, GRAV = 40; /* seconds, seconds, cells per second² */
  var G = null, level = 0, count, phase, t, anim, result, moved, cursor, picked, press, wasTuto, label, pawBtn, sprites = {}, S = 40, X = 0, Y = 0, chain, clock, lives, low, dry;
  var PATIENCE = 6; /* moves without Coton going down before the paw comes to help */

  /* ---- where things are ---- */
  function layout() {
    if (!G) return;
    var l = B.insets.left + 8, w = B.w - B.insets.right - 8 - l;
    var y0 = B.top + (B.tuto.active ? 128 : 6), foot = B.insets.bottom + 76, h = B.h - foot - y0;
    var s = Math.floor(Math.min(w / G.cols, h / (G.rows + 1.5), 74));
    if (s !== S) sprites = {};
    S = s; X = l + (w - s * G.cols) / 2; Y = y0 + Math.max(0, (h - s * (G.rows + 1.5)) / 2);
  }
  function cx(c) { return X + (c + .5) * S; }
  function cy(r) { return Y + (r + .5) * S; }
  function at(p) {
    var c = Math.floor((p.x - X) / S), r = Math.floor((p.y - Y) / S);
    return G && c >= 0 && r >= 0 && c < G.cols && r < G.rows ? [c, r] : null;
  }

  /* ---- pieces, drawn once per size ---- */
  function sprite(x) {
    var px = Math.ceil(S * B.dpr), key = x.k + ':' + x.s + ':' + px;
    if (sprites[key]) return sprites[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = px;
    var c = cv.getContext('2d'); c.scale(px / 100, px / 100);
    function disc(r, col) { c.beginPath(); c.arc(50, 50, r, 0, TAU); c.fillStyle = col; c.fill(); }
    function sew(r, col) { c.beginPath(); c.arc(50, 50, r, 0, TAU); c.setLineDash([6, 6]); c.lineWidth = 2.4; c.strokeStyle = col; c.stroke(); c.setLineDash([]); }
    if (typeof x.k === 'number') {
      disc(46, PATCH[x.k]); sew(41, 'rgba(246,234,219,.75)');
      B.drawBoopie(c, { who: FRIENDS[x.k], x: 50, y: 55, r: 34, shadow: false, food: false });
      if (x.s) { /* two arrows: this one clears its line */
        c.save(); c.translate(50, 50); if (x.s === 'col') c.rotate(Math.PI / 2);
        c.fillStyle = '#FFF4D6'; c.strokeStyle = '#3B1A14'; c.lineWidth = 3; c.lineJoin = 'round';
        [-1, 1].forEach(function (d) { c.beginPath(); c.moveTo(d * 49, 0); c.lineTo(d * 33, -14); c.lineTo(d * 33, 14); c.closePath(); c.fill(); c.stroke(); });
        c.restore();
      }
    } else if (x.k === 'coton') {
      disc(48, '#FFD98A'); sew(43, '#B4473B');
      B.drawBoopie(c, { who: 'coton', x: 50, y: 55, r: 36, shadow: false, food: false });
    } else { /* yarn balls: cream, or striped for the rainbow one */
      var arc = x.k === 'arc';
      disc(38, arc ? '#D4546F' : '#C9B7A0');
      c.save(); c.beginPath(); c.arc(50, 50, 38, 0, TAU); c.clip();
      var cols = arc ? ['#D4546F', '#D99A12', '#2F7D3C', '#2B4C8C'] : ['#E8DAC4', '#AC957A'];
      c.lineWidth = 6;
      for (var i = 0; i < 13; i++) {
        c.strokeStyle = cols[i % cols.length]; c.beginPath();
        c.ellipse(50 + (i % 3 - 1) * 9, 50 + (i % 4 - 2) * 6, 40 - i * 2, 16 + i * 2, i * .72, 0, TAU); c.stroke();
      }
      c.restore();
      c.strokeStyle = arc ? '#FFF4D6' : '#8E775C'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.arc(50, 50, 38, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(78, 76); c.bezierCurveTo(92, 92, 70, 98, 62, 92); c.stroke();
    }
    return (sprites[key] = cv);
  }

  /* ---- playing ---- */
  function say(x) { if (label) label.textContent = x; }
  function status() { say(count + (count > 1 ? ' coups' : ' coup')); }
  function start(n) {
    level = n; G = M.make(n - 1);
    count = 0; phase = 'idle'; t = 0; anim = null; result = null; moved = null; cursor = null; picked = null; press = null; chain = 0;
    low = M.coton(G)[1]; dry = 0; pawBtn.hidden = true; layout(); status();
  }
  function ready() { return G && phase === 'idle' && !document.querySelector('.veil'); }

  function trySwap(a, b) {
    if (!ready() || !M.near(a, b)) return;
    picked = null;
    var ok = M.good(G, a, b);
    phase = 'swap'; t = 0; anim = { a: a, b: b, ok: ok };
    if (ok) B.sound.tick(); else B.sound.boing();
  }
  function usePaw() {
    if (!ready() || pawBtn.hidden) return;
    pawBtn.hidden = true; dry = 0;
    var res = M.paw(G);
    if (!res) return;
    count++; status(); picked = null; chain = 0;
    B.sound.squeak(); burst(res);
  }
  function burst(res) {
    phase = 'pop'; t = 0; result = res;
    B.sound.pop(); if (chain) B.sound.mip(chain % 2);
    chain++;
  }
  function land() {
    var drops = M.fall(G), far = 0;
    drops.forEach(function (d) { far = Math.max(far, d.r - d.from); });
    var map = {};
    drops.forEach(function (d) { map[d.c + ',' + d.r] = d.r - d.from; });
    phase = 'fall'; t = 0; anim = { drop: map, time: Math.sqrt(2 * far / GRAV) };
  }
  function settle() {
    if (M.won(G)) { phase = 'win'; t = 0; B.sound.clac(.6); B.sound.mmm(0); B.announce('Coton a rejoint Caramel !'); pawBtn.hidden = true; return; }
    var res = M.clear(G, moved);
    moved = null;
    if (res) { burst(res); return; }
    phase = 'idle'; anim = null;
    var row = M.coton(G)[1];
    if (row > low) { low = row; dry = 0; pawBtn.hidden = true; }
    else if (dry >= PATIENCE && pawBtn.hidden && !B.tuto.active) { pawBtn.hidden = false; B.announce('Coup de patte disponible.'); }
    if (chain > 2) B.sound.mmm(1);
    chain = 0;
    if (!M.moves(G).length) { M.shuffle(G); B.sound.boing(); B.announce('Plus de coup possible : les copains changent de place.'); }
    B.announce('Coton est à ' + (G.rows - 1 - row) + ' rangées de Caramel.');
  }

  function step(dt) {
    t += dt;
    if (phase === 'swap' && t >= (anim.ok ? SWAP : SWAP * 2)) {
      if (!anim.ok) { phase = 'idle'; anim = null; return; }
      var a = anim.a, b = anim.b;
      var res = M.rainbow(G, a, b);
      M.swap(G, a, b); count++; dry++; status(); chain = 0;
      B.tuto.done(B.tuto.step() === 1 ? 1 : 0);
      moved = [a, b];
      /* the rainbow ball has moved with the swap */
      if (res) burst({ gone: res.gone.map(function (p) { return p[0] === a[0] && p[1] === a[1] ? b : p[0] === b[0] && p[1] === b[1] ? a : p; }), born: [] });
      else settle();
    } else if (phase === 'pop' && t >= POP) { M.remove(G, result); result = null; land(); }
    else if (phase === 'fall' && t >= anim.time) settle();
    else if (phase === 'win' && t > 1.7 && !B.tuto.active) { phase = 'over'; endPanel(); }
  }

  /* ---- panels ---- */
  function best(n) { return B.store.get('melimelo.best' + n, 0) | 0; }
  function coups(n) { return n + (n > 1 ? ' coups' : ' coup'); }
  function picker() {
    var close, list = document.createElement('div');
    list.className = 'levels'; G = null; level = 0; phase = 'idle'; say(''); pawBtn.hidden = true;
    M.LEVELS.forEach(function (L, i) {
      var n = i + 1, b = B.ui.button('', function () { close(); start(n); }, 'choice', list);
      B.ui.el('strong', '', n + '. ' + L.name, b);
      B.ui.el('span', '', L.text, b);
      if (best(n)) B.ui.el('span', 'best', 'Record : ' + coups(best(n)), b);
    });
    close = B.ui.panel({ title: 'Méli-mélo', text: 'Fais descendre Coton jusqu’à Caramel.', content: list, buttons: [{ text: 'Retour', onClick: function () { B.go('home'); } }] });
  }
  function endPanel() {
    var old = best(level), record = old ? Math.min(old, count) : count, next = level < M.LEVELS.length;
    B.store.set('melimelo.best' + level, record);
    B.sound.win();
    var buttons = [{ text: next ? 'Niveau suivant' : 'Encore', primary: true, onClick: function () { start(next ? level + 1 : level); } }];
    if (next) buttons.push({ text: 'Encore', onClick: function () { start(level); } });
    buttons.push({ text: 'Tous les niveaux', onClick: picker }, { text: 'Retour', onClick: function () { B.go('home'); } });
    B.ui.panel({ title: 'Réunis !', text: 'En ' + coups(count) + '. ' + (old && count < old ? 'Nouveau record !' : 'Record : ' + coups(record) + '.'), buttons: buttons });
  }

  /* ---- tutorial and hints ---- */
  function drag() {
    if (!ready()) return null;
    var m = M.hint(G);
    return m ? { from: { x: cx(m[0][0]), y: cy(m[0][1]) }, to: { x: cx(m[1][0]), y: cy(m[1][1]) } } : null;
  }
  function startTuto(force) {
    var steps = [
      { text: 'Glisse un copain pour en aligner trois pareils.', gesture: drag },
      { text: 'Fais de la place sous Coton : Caramel l’attend en bas.', gesture: drag }
    ];
    if (!B.tuto.run('melimelo', steps, force)) return;
    wasTuto = true; start(1);
  }

  /* ---- keyboard: arrows move, Enter or space picks, then an arrow swaps ---- */
  function keydown(e) {
    if (document.querySelector('.veil') || !G || (e.target && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible'))) return;
    var d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (d) {
      e.preventDefault();
      if (!cursor) cursor = [0, 0];
      else {
        var to = [B.clamp(cursor[0] + d[0], 0, G.cols - 1), B.clamp(cursor[1] + d[1], 0, G.rows - 1)];
        if (picked) trySwap(picked, to);
        cursor = to;
      }
      var x = G.g[cursor[1]][cursor[0]];
      if (x) B.announce((typeof x.k === 'number' ? B.cast[FRIENDS[x.k]].name : x.k === 'coton' ? 'Coton' : 'Pelote') + ', ligne ' + (cursor[1] + 1) + ', colonne ' + (cursor[0] + 1));
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor && !e.repeat) { e.preventDefault(); picked = picked ? null : cursor; }
  }

  function piece(ctx, x, px, py, scale) {
    var s = S * (scale === undefined ? 1 : scale);
    if (s > 1) ctx.drawImage(sprite(x), px - s / 2, py - s / 2, s, s);
  }

  B.scene('melimelo', {
    enter: function () {
      B.ui.topbar({ help: function () { startTuto(true); } });
      var bottom = B.ui.el('div', 'bottom');
      label = B.ui.label('', 'small', bottom);
      pawBtn = B.ui.button('Coup de patte', usePaw, 'small', bottom);
      pawBtn.setAttribute('aria-label', 'Coup de patte : enlève ce qui est sous Coton');
      pawBtn.hidden = true;
      G = null; wasTuto = false; clock = 0; phase = 'idle'; level = 0;
      lives = { coton: B.life('coton'), caramel: B.life('caramel') };
      window.addEventListener('keydown', keydown);
      startTuto(false);
      if (!wasTuto) picker();
      B.tuto.hint(drag);
    },
    exit: function () { window.removeEventListener('keydown', keydown); G = null; sprites = {}; label = null; pawBtn = null; },
    resize: function () { layout(); },
    update: function (dt) {
      clock += dt;
      if (wasTuto && !B.tuto.active) { wasTuto = false; layout(); }
      if (G && phase !== 'idle' && phase !== 'over') step(dt);
      if (G) { lives.coton.tick(dt); lives.caramel.tick(dt); }
    },
    render: function (ctx) {
      B.fabric.draw(ctx, 'felt');
      if (!G) return;
      var w = G.cols * S, h = G.rows * S, r, c;
      ctx.fillStyle = 'rgba(6,30,38,.42)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(X - 5, Y - 5, w + 10, h + 10, 14); else ctx.rect(X - 5, Y - 5, w + 10, h + 10);
      ctx.fill();
      B.fabric.stitch(ctx, [{ x: X, y: Y + h }, { x: X + w, y: Y + h }], { width: 3, dash: 8, gap: 8, color: '#FFD98A' });
      ctx.save(); ctx.beginPath(); ctx.rect(X - 8, Y - 8, w + 16, h + 16); ctx.clip();
      var gone = {};
      if (phase === 'pop') result.gone.forEach(function (p) { gone[p[0] + ',' + p[1]] = 1; });
      for (r = 0; r < G.rows; r++) for (c = 0; c < G.cols; c++) {
        var x = G.g[r][c];
        if (!x || (phase === 'win' || phase === 'over') && x.k === 'coton') continue;
        var px = cx(c), py = cy(r), k = 1;
        if (phase === 'swap') {
          var a = anim.a, b = anim.b, u = anim.ok ? Math.min(1, t / SWAP) : Math.sin(Math.min(1, t / (SWAP * 2)) * Math.PI) * .45;
          var o = a[0] === c && a[1] === r ? b : b[0] === c && b[1] === r ? a : null;
          if (o) { px += (cx(o[0]) - px) * u; py += (cy(o[1]) - py) * u; }
        } else if (phase === 'fall') {
          var far = anim.drop[c + ',' + r];
          if (far) py -= Math.max(0, far - GRAV * t * t / 2) * S;
        } else if (gone[c + ',' + r]) k = B.reduced ? 1 - t / POP : (1 + .25 * Math.sin(Math.min(1, t / POP * 2) * Math.PI)) * (1 - Math.pow(t / POP, 3));
        if (x.k === 'coton' && !B.reduced) py += Math.sin(clock * 3) * S * .03;
        if ((press && press.c[0] === c && press.c[1] === r) || (picked && picked[0] === c && picked[1] === r)) k *= 1.12;
        piece(ctx, x, px, py, k);
      }
      ctx.restore();
      if (picked) B.fabric.ring(ctx, cx(picked[0]), cy(picked[1]), S * .52, { dash: 7, gap: 6, color: '#FFD98A' });
      if (cursor && !picked) B.fabric.ring(ctx, cx(cursor[0]), cy(cursor[1]), S * .5, { dash: 5, gap: 5 });
      /* Caramel waits under the board; Coton hops down to join */
      var cr = S * .62, mid = X + w / 2, gy = Y + h + S * .78, down = M.coton(G);
      var car = lives.caramel;
      car.r = cr; car.rot = 0;
      if (phase === 'win' || phase === 'over') {
        var u2 = Math.min(1, (phase === 'over' ? 9 : t) / .6), pose = B.joinedPose(mid, gy, cr, 'coton'), from = [cx(down[0]), cy(down[1])];
        var cot = lives.coton;
        cot.r = cr * (.6 + .4 * u2);
        cot.x = from[0] + (pose[0].x - from[0]) * u2; cot.y = from[1] + (pose[0].y - from[1]) * u2 - Math.sin(u2 * Math.PI) * S;
        cot.rot = pose[0].rot * u2;
        car.x = mid + (pose[1].x - mid) * u2; car.y = gy + (pose[1].y - gy) * u2; car.rot = pose[1].rot * u2;
        car.mood = cot.mood = u2 >= 1 ? 'happy' : 'surprise';
        car.draw(ctx); cot.draw(ctx);
        if (u2 >= 1) B.fabric.motif(ctx, 'heart', mid, gy - cr * 1.25, S * .28 * Math.min(1, (t - .6) * 4 + (phase === 'over' ? 1 : 0)), '#F6A6B2', 1, 3);
      } else {
        car.x = mid; car.y = gy; car.mood = 'calm'; car.lookAt(cx(down[0]), cy(down[1])); car.draw(ctx);
      }
    },
    down: function (p) {
      var c = ready() ? at(p) : null;
      press = c ? { c: c, x: p.x, y: p.y, id: p.id } : null;
      if (c) cursor = null;
    },
    move: function (p) {
      if (!press || p.id !== press.id) return;
      var dx = p.x - press.x, dy = p.y - press.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < S * .35) return;
      var to = Math.abs(dx) > Math.abs(dy) ? [press.c[0] + (dx > 0 ? 1 : -1), press.c[1]] : [press.c[0], press.c[1] + (dy > 0 ? 1 : -1)];
      var from = press.c; press = null;
      if (to[0] >= 0 && to[1] >= 0 && to[0] < G.cols && to[1] < G.rows) trySwap(from, to);
    },
    up: function (p) {
      var q = press; press = null;
      if (!q || p.cancel || !G) return;
      if (picked && M.near(picked, q.c)) trySwap(picked, q.c);
      else picked = picked && picked[0] === q.c[0] && picked[1] === q.c[1] ? null : q.c;
    },
    state: function () {
      if (!G) return { level: 0 };
      return { level: level, moves: count, phase: phase, tuto: B.tuto.step(), record: best(level), size: S, x: X, y: Y, rows: G.rows, cols: G.cols,
        coton: M.coton(G), hint: phase === 'idle' ? M.hint(G) : null, grid: G.g.map(function (row) { return row.map(function (x) { return x && (x.s ? x.k + x.s : x.k); }); }) };
    }
  });
})();
