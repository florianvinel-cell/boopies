/* The collection: gifts, the page, and the announcements.
   Fifteen steps, five per game. Each step gives a gift: three duos drawn at random, one to choose; the others go back in the bag.
   A duo (js/duos.js) always arrives together. Nothing is ever lost: gifts wait until they are opened. */
(function () {
  'use strict';
  var B = window.B;
  var HAMSTERS = { coton: { name: 'Coton', animal: 'hamster' }, caramel: { name: 'Caramel', animal: 'hamster' } };
  /* by: clac = clacs in all, level = Retrouvailles level won, snack = snacks eaten in all */
  var STEPS = [
    { title: 'Clac !', by: 'clac', at: [100, 200, 400, 800, 1600] },
    { title: 'Retrouvailles', by: 'level', at: [4, 6, 8, 10, 12] },
    { title: 'Le goûter', by: 'snack', at: [50, 150, 300, 500, 800] }
  ];
  var DUOS = [['coton', 'caramel']].concat(B.cast.ids.map(function (id) { return [id, B.duos[id]]; }));
  var ALL = [].concat.apply([], DUOS), FRIENDS = B.cast.ids;
  function info(id) { return HAMSTERS[id] || B.cast[id]; }

  /* ---- storage, never trusted ---- */
  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function known(list) {
    return (Array.isArray(list) ? list : []).filter(function (id, i, a) { return ALL.indexOf(id) >= 0 && a.indexOf(id) === i; });
  }
  function read() {
    var d = B.store.get('collection', null) || {};
    var owned = known(d.owned), unseen = known(d.unseen);
    ['caramel', 'coton'].forEach(function (id) { if (owned.indexOf(id) < 0) owned.unshift(id); });
    /* unlocked before the duos existed: the partner joins */
    owned.slice().forEach(function (id) { var m = B.duos[id]; if (owned.indexOf(m) < 0) { owned.push(m); unseen.push(m); } });
    var mine = function (id) { return owned.indexOf(id) >= 0; };
    var pair = known(d.pair).filter(mine);
    if (pair.length !== 2) pair = ['coton', 'caramel'];
    var draw = known(d.draw).filter(function (id) { return FRIENDS.indexOf(id) >= 0 && !mine(id); });
    return { owned: owned, unseen: unseen.filter(mine), pair: pair, last: pair.indexOf(d.last) >= 0 ? d.last : pair[1], draw: draw, told: num(d.told) };
  }
  function write(d) { B.store.set('collection', d); }

  function snacks() {
    var v = B.store.get('gouter.total', null);
    if (typeof v === 'number' && isFinite(v) && v >= 0) return v;
    v = num(B.store.get('gouter.best', 0)) + num(B.store.get('gouter.best2', 0)) + num(B.store.get('gouter.best3', 0));
    B.store.set('gouter.total', v);
    return v;
  }
  function progress() {
    var c = B.store.get('clac', null) || {}, r = B.store.get('retrouvailles', null) || {}, best = r.best || {};
    return {
      clac: num(c.total) || (Array.isArray(c.motifs) ? c.motifs.length : 0),
      reached: Math.min(12, num(r.reached) || 1), won: function (n) { return num(best[n]) > 0 || Math.min(12, num(r.reached)) > n; },
      snack: snacks()
    };
  }
  function done(by, at, p) { return by === 'level' ? p.won(at) : p[by] >= at; }
  function earned(p) { var n = 0; STEPS.forEach(function (g) { g.at.forEach(function (at) { if (done(g.by, at, p)) n++; }); }); return n; }
  function met(d) { return d.owned.length / 2 - 1; }
  /* gifts waiting to be opened */
  function gifts() { return Math.max(0, earned(progress()) - met(read())); }
  /* how many new gifts since last time */
  function check() {
    var d = read(), n = earned(progress()), fresh = Math.max(0, n - Math.max(d.told, met(d)));
    d.told = Math.max(n, d.told); write(d);
    return fresh;
  }
  /* the three duos of the next gift; kept, so that leaving and coming back shows the same ones */
  function draw() {
    var d = read(), bag = FRIENDS.filter(function (id) { return d.owned.indexOf(id) < 0 && d.draw.indexOf(id) < 0; });
    while (d.draw.length < 3 && bag.length) d.draw.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
    write(d);
    return d.draw;
  }
  function take(id) {
    var d = read(), two = [id, B.duos[id]];
    if (!gifts() || d.draw.indexOf(id) < 0) return null;
    d.owned = d.owned.concat(two); d.unseen = d.unseen.concat(two); d.draw = []; write(d);
    return two;
  }
  function goal(g, p) {
    var at = g.at.filter(function (n) { return !done(g.by, n, p); })[0];
    if (!at) return null;
    if (g.by === 'level') return { text: 'Réussis le niveau ' + at, part: Math.min(1, (p.reached - 1) / at) };
    return { text: p[g.by].toLocaleString('fr-FR') + ' / ' + at.toLocaleString('fr-FR') + (g.by === 'clac' ? ' clacs' : ' en-cas'), part: p[g.by] / at };
  }
  function choosePair(two) { var d = read(); d.pair = two.slice(); d.last = two[1]; write(d); }
  /* the chosen one replaces whoever was chosen longest ago; false if already chosen */
  function choose(id) {
    var d = read();
    if (d.owned.indexOf(id) < 0 || d.pair.indexOf(id) >= 0) return false;
    d.pair[d.pair[0] === d.last ? 1 : 0] = id; d.last = id; write(d);
    return true;
  }

  /* ---- portraits: drawn once per size, then copied ---- */
  var made = {};
  function keyOf(cv, id, locked) { return [id, locked, cv.width, cv.height].join(); }
  function paint(cv, id, locked) {
    var w = cv.width, h = cv.height, key = keyOf(cv, id, locked), src = made[key];
    if (!src) {
      src = made[key] = document.createElement('canvas'); src.width = w; src.height = h;
      var x = src.getContext('2d'), r = Math.min(w / 2.6, h / 2.8), dpr = B.dpr || 1;
      var draw = document.createElement('canvas'); draw.width = w; draw.height = h;
      var y = draw.getContext('2d'); y.scale(dpr, dpr);
      B.drawBoopie(y, { who: id, x: w / 2 / dpr, y: r * 1.7 / dpr, r: r / dpr, shadow: false });
      if (!locked) x.drawImage(draw, 0, 0);
      else { /* a patch in the same cloth: darker hem, paler middle, running stitch */
        var tint = function (col) { y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, w, h); };
        tint('#C4A58C'); x.drawImage(draw, 0, 0);
        tint('#DCC5AE'); x.drawImage(draw, w * .035, r * 1.7 * .06, w * .93, h * .94);
        x.translate(w / 2, r * 1.7); x.scale(r, r);
        B.plush.egg(x, .8); x.setLineDash([.09, .09]); x.lineWidth = .045; x.strokeStyle = '#A8846A'; x.stroke();
      }
    }
    var c = cv.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(src, 0, 0);
  }
  function portrait(w, h, parent) {
    var cv = document.createElement('canvas'), dpr = B.dpr || 1;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.setAttribute('aria-hidden', 'true');
    if (parent) parent.appendChild(cv);
    return cv;
  }

  /* ---- gifts ---- */
  function names2(two) { return info(two[0]).name + ' et ' + info(two[1]).name; }
  function faces(two, size, parent) {
    var row = B.ui.el('div', 'faces', null, parent);
    two.forEach(function (id) { paint(portrait(size, Math.round(size * 1.08), row), id); });
    return row;
  }
  function sentence(n) { return n > 1 ? n + ' cadeaux à ouvrir !' : 'Un cadeau à ouvrir !'; }
  /* choose one duo out of three; after(two or null) once everything is closed */
  function offer(after) {
    var three = draw(), list = document.createElement('div'), close;
    list.className = 'gift-list';
    if (!gifts() || !three.length) { if (after) after(null); return; }
    hide();
    three.forEach(function (id) {
      var two = [id, B.duos[id]], b = B.ui.button('', function () { close(); welcome(take(id), after); }, 'gift-choice', list);
      faces(two, 62, b); B.ui.el('b', '', names2(two), b); B.ui.el('span', '', info(id).animal === info(two[1]).animal ? info(id).animal : info(id).animal + ' et ' + info(two[1]).animal, b);
    });
    close = B.ui.panel({
      title: 'Choisis ton duo', content: list,
      text: three.length > 1 ? 'Les autres reviendront une prochaine fois.' : 'Le dernier duo t’attendait.',
      buttons: [{ text: 'Plus tard', onClick: function () { if (after) after(null); } }]
    });
  }
  function welcome(two, after) {
    if (!two) { if (after) after(null); return; }
    var box = document.createElement('div'), more = gifts(); box.className = 'welcome'; faces(two, 104, box);
    B.sound.win(); B.sound.mip(0); setTimeout(function () { B.sound.mip(1); }, 180);
    var buttons = [{ text: 'Jouer avec eux à Clac !', primary: !more, onClick: function () { choosePair(two); B.go('clac'); } },
      { text: 'Continuer', onClick: function () { if (after) after(two); } }];
    if (more) buttons.unshift({ text: 'Ouvrir le cadeau suivant', primary: true, onClick: function () { offer(function (next) { if (after) after(next || two); }); } });
    B.ui.panel({ title: names2(two), text: 'Ils rejoignent ta collection.', content: box, buttons: buttons });
  }
  /* for the end panels of Retrouvailles and Goûter */
  function banner() {
    var box = document.createElement('div'); box.className = 'unlock';
    B.ui.el('p', 'gift', sentence(gifts()), box);
    var b = B.ui.button('Choisir mon duo', function () {
      offer(function (two) {
        if (!two) return;
        box.textContent = ''; faces(two, 52, box); B.ui.el('p', '', names2(two) + ' sont dans ta collection.', box);
      });
    }, 'primary', box);
    b.type = 'button';
    return box;
  }
  /* Clac: a sewn label that never gets in the way */
  var toast = null, timer = 0;
  function announce() {
    hide();
    toast = B.ui.el('div', 'toast label');
    B.ui.el('p', 'gift', sentence(gifts()), toast);
    B.ui.button('Ouvrir', function () { offer(); }, 'small', toast);
    B.sound.win(); B.announce(sentence(gifts()));
    timer = setTimeout(hide, 9000);
  }
  function hide() {
    clearTimeout(timer);
    if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
    toast = null;
  }

  B.collection = {
    total: ALL.length, check: check, choose: choose, banner: banner, announce: announce, gifts: gifts, offer: offer,
    count: function () { return read().owned.length; },
    unseen: function () { return read().unseen.length + gifts(); },
    pair: function () { return read().pair; },
    addSnacks: function (n) { B.store.set('gouter.total', snacks() + num(n)); return check(); }
  };

  /* ---------------- the page ---------------- */
  var pair, stage, names, cards, both, jobs, news, beat = 0;

  function rect() { return stage.getBoundingClientRect(); }
  function radius() { var s = rect(); return B.clamp(Math.min((s.height - 30) * .36, s.width * .19), 30, 120); }
  function bounds() {
    var s = rect(), r = pair ? pair.r : radius();
    return { x0: s.left + r * .9, x1: s.right - r * .9, y0: s.top + r * 1.12, y1: s.bottom - r * 1.02 - 28 };
  }
  function place() {
    var s = rect(), y = s.top + (s.height - 28) / 2 + pair.r * .08;
    pair.place(s.left + s.width / 2, y);
    names.style.top = Math.min(s.height - 26, y - s.top + pair.r * 1.08) + 'px'; /* just under their feet */
  }
  function makePair() {
    var who = read().pair;
    pair = new B.Pair({
      r: radius(), bounds: bounds, who: who,
      onClac: function (x, y, d) { B.sound.clac(Math.min(1, d / (pair.r * 6))); },
      onPop: function () { B.sound.pop(); },
      onTap: function () { B.sound.squeak(); }
    });
    place();
    names.textContent = names2(who);
  }
  function wiggle(el) { el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle'); }
  function select() {
    var chosen = read().pair;
    Object.keys(cards).forEach(function (id) { cards[id].setAttribute('aria-pressed', String(chosen.indexOf(id) >= 0)); });
    both.forEach(function (b) { b.el.hidden = chosen.indexOf(b.two[0]) >= 0 && chosen.indexOf(b.two[1]) >= 0; });
  }
  function changed() { select(); makePair(); pair.clac(pair.r * 2); B.announce(names.textContent + ' joueront à Clac.'); }
  function face(cv, id, locked) {
    if (made[keyOf(cv, id, locked)]) paint(cv, id, locked); /* already drawn: a copy costs nothing */
    else jobs.push(function () { paint(cv, id, locked); });
  }
  function card(id, parent) {
    var b = B.ui.el('button', 'card', null, parent);
    b.type = 'button';
    face(portrait(94, 101, b), id, false);
    B.ui.el('b', '', info(id).name, b); B.ui.el('span', '', info(id).animal, b);
    if (news.indexOf(id) >= 0) B.ui.el('i', 'new', 'Nouveau', b);
    b.addEventListener('click', function () {
      B.sound.unlock();
      if (choose(id)) return changed();
      wiggle(b); B.sound.squeak(); pair.list.forEach(function (o) { if (o.who === id) { o.wigv += 4; o.sqv += 2; o.feel('surprise', .5); } });
    });
    cards[id] = b;
  }
  function build() {
    check();
    var d = read(), p = progress();
    news = d.unseen; cards = {}; both = []; jobs = [];
    d.unseen = []; write(d);
    B.ui.topbar();
    var root = B.ui.el('main', 'col');
    B.ui.el('h1', 'sr', 'Collection', root);
    stage = B.ui.el('div', 'col-stage', null, root);
    names = B.ui.el('p', 'col-names', '', stage);
    var side = B.ui.el('section', 'col-side', null, root), list = B.ui.el('div', 'col-scroll', null, side), n = gifts();
    if (n) {
      var g = B.ui.button('', function () { offer(function (two) { if (two) B.go('collection'); }); }, 'col-gift', list);
      B.ui.el('span', 'gift', sentence(n), g);
    }
    B.ui.el('p', 'col-help', 'Touche deux Boopies : ce sont eux qui joueront à Clac !', list);
    B.ui.el('h2', '', 'Mes duos', list);
    var grid = B.ui.el('div', 'col-duos', null, list);
    DUOS.filter(function (two) { return d.owned.indexOf(two[0]) >= 0; })
      .sort(function (x, y) { return d.owned.indexOf(y[0]) - d.owned.indexOf(x[0]); }) /* the latest first */
      .forEach(function (two) {
        var box = B.ui.el('div', 'duo', null, grid);
        two.forEach(function (id) { card(id, box); });
        var b = B.ui.el('button', 'together', 'Choisir les deux', box); b.type = 'button';
        b.setAttribute('aria-label', 'Choisir ' + names2(two));
        b.addEventListener('click', function () { B.sound.unlock(); choosePair(two); changed(); });
        both.push({ el: b, two: two });
      });
    var left = DUOS.filter(function (two) { return d.owned.indexOf(two[0]) < 0; });
    if (left.length) {
      if (STEPS.some(function (g) { return goal(g, p); })) {
        B.ui.el('h2', '', 'Prochains cadeaux', list);
        STEPS.forEach(function (g) {
          var o = goal(g, p); if (!o) return;
          var row = B.ui.el('div', 'goal', null, list);
          B.ui.el('b', '', g.title, row); B.ui.el('span', '', o.text, row);
          B.ui.el('em', '', null, B.ui.el('u', '', null, row)).style.width = Math.round(o.part * 100) + '%';
        });
      }
      B.ui.el('h2', '', left.length > 1 ? 'Encore ' + left.length + ' duos à rencontrer' : 'Encore un duo à rencontrer', list);
      var bag = B.ui.el('div', 'col-bag', null, list);
      left.forEach(function (two) { face(portrait(52, 56, bag), two[0], true); });
    }
    B.ui.button('Jouer à Clac !', function () { B.go('clac'); }, 'col-play', B.ui.el('div', 'col-foot', null, side));
    select();
  }

  B.scene('collection', {
    enter: function () { build(); makePair(); },
    resize: function () {
      if (!pair) return;
      pair.resize(radius()); place();
    },
    exit: function () { pair = null; jobs = []; cards = {}; },
    update: function (dt) {
      pair.update(dt);
      /* a few portraits per frame: the page opens at once */
      if (++beat % 2 && jobs.length) jobs.shift()(); /* canvas work is paid after the script: count, do not time */
    },
    render: function (ctx) { B.fabric.draw(ctx, 'fleece', 'red'); pair.draw(ctx); },
    down: function (p) { pair.down(p); },
    move: function (p) { pair.move(p); },
    up: function (p) { pair.up(p); },
    state: function () {
      var s = B.pairState(pair), d = read();
      s.pair = d.pair; s.owned = d.owned; s.pending = jobs.length;
      return s;
    }
  });

  write(read()); /* partners of the Boopies unlocked before the duos existed */
})();
