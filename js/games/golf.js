/* Mini-golf: Caramel rolls up into a ball; putt him home to Coton. As many strokes as you like.
   The physics (top part) is pure and fixed-step; tests/golf.mjs plays every hole in node. */
(function (root) {
  'use strict';
  var W = 360, H = 640, DT = 1 / 60, TAU = Math.PI * 2;
  var R = 18, CUP = 24, PULL = 140, VMAX = 1000, DRAG = .8, FRICTION = 170, SOFT = 520 /* fastest that still drops in */;
  var none = [];

  /* walls [x1,y1,x2,y2], bumpers [cx,cy,r], sand [cx,cy,w,h], mills [cx,cy,half length,turns per second], tunnel [ax,ay,bx,by] */
  var HOLES = [
    { name: 'Tout droit', cup: [180, 250], tee: [180, 520] },
    { name: 'Le boudin', cup: [180, 140], tee: [180, 540], walls: [[105, 345, 255, 345]] },
    { name: 'Le coude', cup: [285, 130], tee: [80, 540], walls: [[0, 330, 235, 330]] },
    { name: 'Zigzag', cup: [80, 115], tee: [80, 555], walls: [[0, 410, 230, 410], [130, 250, 360, 250]] },
    { name: 'Le bac à sable', cup: [180, 130], tee: [180, 545], sand: [[180, 330, 190, 130]] },
    { name: 'Les boutons', cup: [180, 125], tee: [180, 550], bumpers: [[180, 250, 30], [110, 345, 28], [250, 345, 28], [180, 430, 26]] },
    { name: 'Le terrier', cup: [180, 130], tee: [180, 540], walls: [[0, 320, 360, 320]], tunnel: [285, 410, 75, 245] },
    { name: 'Le moulin', cup: [180, 120], tee: [180, 550], walls: [[0, 320, 92, 320], [268, 320, 360, 320]], mills: [[180, 320, 76, .16]] },
    { name: 'La grande maison', cup: [70, 110], tee: [290, 565], walls: [[120, 450, 360, 450], [0, 300, 230, 300], [170, 0, 170, 150]], sand: [[300, 210, 100, 90]], bumpers: [[60, 450, 24]], mills: [[295, 300, 46, .2]] }
  ];

  function mill(m, tick) {
    var a = tick * DT * m[3] * TAU, x = Math.cos(a) * m[2], y = Math.sin(a) * m[2];
    return [m[0] - x, m[1] - y, m[0] + x, m[1] + y];
  }
  /* keeps the ball out of a soft round-ended bar; returns true on a real knock */
  function bar(st, q, half, e) {
    var ax = q[2] - q[0], ay = q[3] - q[1], t = Math.max(0, Math.min(1, ((st.x - q[0]) * ax + (st.y - q[1]) * ay) / (ax * ax + ay * ay || 1)));
    var px = q[0] + ax * t, py = q[1] + ay * t, dx = st.x - px, dy = st.y - py, d = Math.hypot(dx, dy), min = R + half;
    if (d >= min) return false;
    if (d < .001) { dx = 0; dy = 1; d = 1; }
    st.x = px + dx / d * min; st.y = py + dy / d * min;
    return bounce(st, dx / d, dy / d, e);
  }
  function bounce(st, nx, ny, e) {
    var vn = st.vx * nx + st.vy * ny;
    if (vn >= 0) return false;
    st.vx -= nx * vn * (1 + e); st.vy -= ny * vn * (1 + e);
    return -vn > 50;
  }
  function solid(L, st) {
    var hit = '', i;
    if (st.x < R) { st.x = R; if (bounce(st, 1, 0, .75)) hit = 'wall'; }
    if (st.x > W - R) { st.x = W - R; if (bounce(st, -1, 0, .75)) hit = 'wall'; }
    if (st.y < R) { st.y = R; if (bounce(st, 0, 1, .75)) hit = 'wall'; }
    if (st.y > H - R) { st.y = H - R; if (bounce(st, 0, -1, .75)) hit = 'wall'; }
    var ws = L.walls || none;
    for (i = 0; i < ws.length; i++) if (bar(st, ws[i], 11, .75)) hit = 'wall';
    var ms = L.mills || none;
    for (i = 0; i < ms.length; i++) if (bar(st, mill(ms[i], st.tick), 9, .9)) hit = 'wall';
    var bs = L.bumpers || none;
    for (i = 0; i < bs.length; i++) {
      var b = bs[i], dx = st.x - b[0], dy = st.y - b[1], d = Math.hypot(dx, dy) || 1, min = R + b[2];
      if (d < min) { st.x = b[0] + dx / d * min; st.y = b[1] + dy / d * min; if (bounce(st, dx / d, dy / d, .95)) hit = 'button'; }
    }
    return hit;
  }
  /* one fixed step. st={x,y,vx,vy,tick,from}; returns 'win' | 'stop' | 'wall' | 'button' | 'tunnel' | '' */
  function step(L, st) {
    st.tick++;
    var sp = Math.hypot(st.vx, st.vy), i, sandy = false, ss = L.sand || none;
    for (i = 0; i < ss.length; i++) if (Math.abs(st.x - ss[i][0]) < ss[i][2] / 2 && Math.abs(st.y - ss[i][1]) < ss[i][3] / 2) sandy = true;
    var ns = sp - (DRAG * sp + FRICTION + (sandy ? 1.6 * sp + 150 : 0)) * DT;
    var cx = L.cup[0] - st.x, cy = L.cup[1] - st.y, cd = Math.hypot(cx, cy);
    if (cd < CUP && sp < SOFT) return 'win';
    if (ns <= 8 || st.tick - st.from > 600) { st.vx = st.vy = 0; return cd < CUP + 14 ? 'win' : 'stop'; }
    st.vx *= ns / sp; st.vy *= ns / sp;
    if (cd < CUP + 20 && cd > .5) { st.vx += cx / cd * 700 * DT; st.vy += cy / cd * 700 * DT; } /* the lip of the pocket helps */
    st.x += st.vx * DT; st.y += st.vy * DT;
    var ev = solid(L, st), t = L.tunnel;
    if (t && Math.hypot(st.x - t[0], st.y - t[1]) < 28) {
      var v = Math.max(300, Math.min(420, Math.hypot(st.vx, st.vy)));
      st.x = t[2]; st.y = t[3]; st.vx = 0; st.vy = -v; ev = 'tunnel'; /* always comes out going up */
    }
    return ev;
  }
  /* pull: the drag vector from the finger back to where it started, in field units */
  function launch(x, y, px, py, tick) {
    var len = Math.hypot(px, py) || 1, v = Math.min(1, len / PULL) * VMAX;
    return { x: x, y: y, vx: px / len * v, vy: py / len * v, tick: tick || 0, from: tick || 0 };
  }
  function run(L, st, trace) {
    var path = trace ? [{ x: st.x, y: st.y }] : null, first = -1, ev = '';
    for (var n = 0; n < 900 && ev !== 'win' && ev !== 'stop'; n++) {
      ev = step(L, st);
      if (path) {
        if (ev === 'tunnel') break;
        path.push({ x: st.x, y: st.y });
        if (first < 0 && (ev === 'wall' || ev === 'button')) first = path.length - 1;
      }
    }
    return { win: ev === 'win', x: st.x, y: st.y, tick: st.tick, path: path, bounce: first };
  }
  root.BoopiesGolf = { W: W, H: H, R: R, PULL: PULL, HOLES: HOLES, launch: launch, run: run };

  var B = root.B;
  if (!B || !B.scene) return;

  /* ---------------- the game ---------------- */
  var n, L, strokes, st, moving, aim, tick, ball, coton, roll, won, winT, hearts, view, layer, layerKey, bottom, holeBtn, countLbl, panelOpen;

  function data() {
    var d = B.store.get('golf', null);
    if (!d || typeof d !== 'object') d = {};
    d.best = d.best || {}; d.reached = B.clamp(d.reached | 0 || 1, 1, HOLES.length); d.current = B.clamp(d.current | 0 || 1, 1, d.reached);
    return d;
  }
  function coups(v) { return v + (v > 1 ? ' coups' : ' coup'); }
  function load(i) {
    var d = data(); n = i; L = HOLES[i - 1]; d.current = i; B.store.set('golf', d);
    strokes = 0; moving = false; aim = null; tick = 0; won = false; winT = 0; hearts = []; layerKey = ''; roll = 0; panelOpen = false;
    ball = B.life('caramel'); coton = B.life('coton');
    ball.r = 29; coton.r = 40;
    ball.x = L.tee[0]; ball.y = L.tee[1];
    coton.x = L.cup[0]; coton.y = L.cup[1] - 56;
    hud();
  }
  function hud() {
    holeBtn.textContent = 'Trou ' + n;
    holeBtn.setAttribute('aria-label', 'Trou ' + n + ', ' + L.name + ', choisir un trou');
    countLbl.textContent = coups(strokes);
  }
  function layout() {
    var side = false, top = B.top, low = B.h - B.insets.bottom - 70;
    var s = Math.min((B.w - 12) / W, (low - top) / H);
    var tall = Math.min((B.w - 12) / W, (B.h - B.insets.top - B.insets.bottom - 16) / H);
    if ((B.w - W * tall) / 2 >= 160) { side = true; s = tall; top = B.insets.top + 8; low = B.h - B.insets.bottom - 8; }
    view = { s: s, x: (B.w - W * s) / 2, y: top + (low - top - H * s) / 2 };
    if (bottom) {
      var z = bottom.style;
      z.flexDirection = side ? 'column' : 'row'; z.alignItems = side ? 'flex-start' : 'center';
      z.left = side ? 'calc(10px + var(--sal))' : '0'; z.right = side ? 'auto' : '0';
    }
  }
  function screen(x, y) { return { x: view.x + x * view.s, y: view.y + y * view.s }; }

  function capsule(c, q, width, color, stitch) {
    c.lineCap = 'round';
    function line(dy, col, w, dash) {
      c.setLineDash(dash || none); c.strokeStyle = col; c.lineWidth = w;
      c.beginPath(); c.moveTo(q[0], q[1] + dy); c.lineTo(q[2], q[3] + dy); c.stroke();
    }
    line(6, 'rgba(10,30,5,.35)', width);
    line(0, color, width);
    line(-width * .18, 'rgba(255,240,220,.28)', width * .34);
    line(0, stitch, 1.8, [7, 5]);
    c.setLineDash(none);
  }
  function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
  function hole(c, x, y, r) { /* a sewn pocket */
    disc(c, x, y, r + 7, '#F6EADB'); disc(c, x, y, r + 2, '#3A1E12'); disc(c, x, y + 3, r - 3, '#160A05');
    B.fabric.ring(c, x, y, r + 4.5, { color: '#B4473B', width: 2, dash: 6, gap: 5 });
  }
  function buildLayer() {
    layerKey = [n, B.w, B.h, B.dpr].join();
    layer = layer || document.createElement('canvas');
    layer.width = Math.round(B.w * B.dpr); layer.height = Math.round(B.h * B.dpr);
    var c = layer.getContext('2d'); c.scale(B.dpr, B.dpr);
    B.fabric.draw(c, 'felt');
    c.translate(view.x, view.y); c.scale(view.s, view.s);
    /* the green: a piece of felt with a mown stripe */
    c.save(); c.beginPath();
    if (c.roundRect) c.roundRect(0, 0, W, H, 22); else c.rect(0, 0, W, H);
    c.fillStyle = '#3F8F46'; c.fill(); c.clip();
    c.fillStyle = 'rgba(255,255,220,.07)';
    for (var y = 0; y < H; y += 80) c.fillRect(0, y, W, 40);
    var rand = B.plush.rng(n + 11);
    B.plush.pile(c, rand, 2600, 0, 0, W, H, ['#2C6E34', '#69B45C', '#2C6E34'], 6, .4);
    c.restore();
    c.setLineDash([11, 9]); c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = '#F6EADB';
    c.beginPath(); if (c.roundRect) c.roundRect(0, 0, W, H, 22); else c.rect(0, 0, W, H); c.stroke(); c.setLineDash(none);
    (L.sand || none).forEach(function (q) {
      c.save(); c.beginPath();
      if (c.roundRect) c.roundRect(q[0] - q[2] / 2, q[1] - q[3] / 2, q[2], q[3], 30); else c.rect(q[0] - q[2] / 2, q[1] - q[3] / 2, q[2], q[3]);
      c.fillStyle = '#E8CB8E'; c.fill(); c.clip();
      B.plush.pile(c, B.plush.rng(5), q[2] * q[3] / 30, q[0] - q[2] / 2, q[1] - q[3] / 2, q[2], q[3], ['#C9A35E', '#FBEBC0'], 3, .7);
      c.setLineDash([6, 5]); c.strokeStyle = '#A97C3A'; c.lineWidth = 3; c.stroke(); c.restore();
    });
    disc(c, L.tee[0], L.tee[1], 27, 'rgba(246,234,219,.22)');
    B.fabric.ring(c, L.tee[0], L.tee[1], 27, { dash: 6, gap: 7, width: 2 });
    if (L.tunnel) {
      hole(c, L.tunnel[0], L.tunnel[1], 25); hole(c, L.tunnel[2], L.tunnel[3], 25);
      B.fabric.stitch(c, [{ x: L.tunnel[0], y: L.tunnel[1] }, { x: L.tunnel[2], y: L.tunnel[3] }], { color: 'rgba(246,234,219,.35)', width: 2, dash: 3, gap: 10 });
    }
    hole(c, L.cup[0], L.cup[1], CUP);
    (L.walls || none).forEach(function (q) { capsule(c, q, 22, '#C2533F', '#F6EADB'); });
    (L.bumpers || none).forEach(function (q, i) {
      var col = ['#E9B44C', '#E5737B', '#EFE3CC'][i % 3];
      disc(c, q[0] + 2, q[1] + 6, q[2], 'rgba(10,30,5,.35)'); disc(c, q[0], q[1], q[2], col); disc(c, q[0], q[1], q[2] * .66, 'rgba(60,20,0,.14)');
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { disc(c, q[0] + p[0] * q[2] * .2, q[1] + p[1] * q[2] * .2, q[2] * .1, '#7A3A20'); });
    });
  }

  function aimVector() {
    if (!aim) return null;
    var dx = (aim.x0 - aim.x) / view.s, dy = (aim.y0 - aim.y) / view.s;
    return Math.hypot(dx, dy) < 14 ? null : { x: dx, y: dy };
  }
  function shoot(v) {
    st = launch(ball.x, ball.y, v.x, v.y, tick);
    moving = true; strokes++; hud();
    ball.sqv -= 3; ball.feel('surprise', .5);
    B.sound.pop();
    B.tuto.done(1);
  }
  function arrive() {
    moving = false; won = true; winT = 0;
    var d = data(), b = d.best[n];
    if (!b || strokes < b) d.best[n] = strokes;
    if (n < HOLES.length) { d.reached = Math.max(d.reached, n + 1); d.current = n + 1; }
    B.store.set('golf', d);
    /* out of the pocket, head against head with Coton */
    var side = L.cup[0] > W - 80 ? -1 : 1;
    var p = B.joinedPose(L.cup[0] + side * B.JOIN.dx * 19, L.cup[1] - 34, 38, side > 0 ? 'coton' : 'caramel');
    var me = side > 0 ? p[1] : p[0], him = side > 0 ? p[0] : p[1];
    ball.r = coton.r = 38; ball.x = me.x; ball.y = me.y; ball.rot = me.rot; coton.x = him.x; coton.y = him.y; coton.rot = him.rot;
    [coton, ball].forEach(function (o) { o.sq = .18; o.sqv = 0; o.feel('happy', 0); });
    for (var i = 0; i < (B.reduced ? 3 : 10); i++) hearts.push({ x: (me.x + him.x) / 2, y: me.y - 15, vx: (Math.random() - .5) * 190, vy: -60 - Math.random() * 170, t: 0, s: 5 + Math.random() * 5 });
    B.sound.clac(.6); B.sound.win();
  }
  function winPanel() {
    panelOpen = true;
    B.tuto.stop();
    var best = data().best[n], last = n === HOLES.length;
    var buttons = [
      last ? { text: 'Choisir un trou', primary: true, onClick: picker } : { text: 'Trou suivant', primary: true, onClick: function () { load(n + 1); } },
      { text: 'Recommencer', onClick: function () { load(n); } }
    ];
    if (!last) buttons.push({ text: 'Retour', onClick: function () { B.go('home'); } });
    B.ui.panel({
      title: strokes === 1 ? 'En un seul coup !' : 'Retrouvés en ' + coups(strokes) + '.',
      text: (last ? 'Neuf trous terminés ! ' : '') + 'Ton meilleur : ' + coups(best) + '.',
      buttons: buttons
    });
    B.ui.root.lastChild.style.alignItems = L.cup[1] < H / 2 ? 'flex-end' : 'flex-start'; /* leave the pair in sight */
  }
  function picker() {
    var d = data(), grid = document.createElement('div'), close;
    panelOpen = true; aim = null;
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:12px 8px';
    HOLES.forEach(function (x, i) {
      var k = i + 1, b = B.ui.button(String(k), function () { close(); load(k); }, '', grid);
      b.style.cssText = 'width:auto;padding:8px 0';
      if (k > d.reached) { b.disabled = true; b.style.opacity = '.4'; b.style.cursor = 'default'; }
      else if (d.best[k]) b.style.backgroundColor = '#FFD98A';
      b.setAttribute('aria-label', 'Trou ' + k + (k > d.reached ? ', pas encore ouvert' : d.best[k] ? ', meilleur : ' + coups(d.best[k]) : ''));
    });
    close = B.ui.panel({ title: 'Les trous', content: grid, buttons: [{ text: 'Fermer', onClick: function () { panelOpen = false; if (won) load(Math.min(HOLES.length, n + 1)); } }] });
  }

  function aimGesture() {
    if (won || moving || panelOpen) return null;
    var dx = ball.x - L.cup[0], dy = ball.y - L.cup[1], d = Math.hypot(dx, dy) || 1;
    return { from: screen(ball.x, ball.y), to: screen(B.clamp(ball.x + dx / d * 90, 0, W), B.clamp(ball.y + dy / d * 90, 0, H + 40)) };
  }
  function steps() {
    return [
      { text: 'Pose ton doigt et tire en arrière.', gesture: aimGesture },
      { text: 'Lâche : Caramel roule jusqu’à Coton.', gesture: aimGesture }
    ];
  }

  B.scene('golf', {
    enter: function () {
      panelOpen = false;
      B.ui.topbar({ help: function () { load(1); B.tuto.run('golf', steps(), true); B.tuto.hint(aimGesture); } });
      bottom = B.ui.el('div', 'bottom');
      holeBtn = B.ui.button('', picker, 'small', bottom);
      countLbl = B.ui.label('', 'small', bottom); countLbl.setAttribute('role', 'status');
      B.ui.button('Recommencer', function () { load(n); }, 'small', bottom);
      load(B.store.get('tuto.golf', false) ? data().current : 1);
      layout();
      B.tuto.run('golf', steps());
      B.tuto.hint(aimGesture);
    },
    resize: function () { if (L) { layout(); layerKey = ''; } },
    exit: function () { bottom = null; layer = null; aim = null; L = null; },
    update: function (dt) {
      tick++;
      coton.tick(dt); ball.tick(dt);
      if (moving) {
        /* the mill clock is the launch clock, so the preview is exactly the path */
        var ev = step(L, st);
        roll += st.vx * dt / R + (Math.abs(st.vx) < 1 ? st.vy * dt / R : 0);
        ball.x = st.x; ball.y = st.y; ball.rot = roll;
        if (ev === 'wall') { B.sound.boing(); ball.sqv += 2.2; }
        else if (ev === 'button') { B.sound.boing(); ball.sqv += 3.5; }
        else if (ev === 'tunnel') B.sound.pop();
        if (ev === 'stop') moving = false;
        if (ev === 'win') arrive();
      } else if (!won) {
        if (L.mills) { /* a turning mill nudges a resting ball out of its way */
          var push = { x: ball.x, y: ball.y, vx: 0, vy: 0, tick: tick };
          solid(L, push); ball.x = push.x; ball.y = push.y;
        }
        ball.rot = Math.atan2(Math.sin(ball.rot), Math.cos(ball.rot)) * .85; /* sits up again */
        roll = ball.rot;
      }
      if (won && (winT += dt) > 1.4 && !panelOpen) winPanel();
      var v = aimVector();
      if (v) ball.lookAt(ball.x + v.x, ball.y + v.y); else ball.lookAt(coton.x, coton.y);
      coton.lookAt(ball.x, ball.y);
      for (var i = hearts.length - 1; i >= 0; i--) {
        var p = hearts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt;
        if (p.t > 1.2) hearts.splice(i, 1);
      }
    },
    render: function (ctx) {
      if (layerKey !== [n, B.w, B.h, B.dpr].join()) buildLayer();
      ctx.drawImage(layer, 0, 0, B.w, B.h);
      ctx.save(); ctx.translate(view.x, view.y); ctx.scale(view.s, view.s);
      (L.mills || none).forEach(function (m) {
        capsule(ctx, mill(m, moving ? st.tick : tick), 18, '#D79A2B', '#FFF0C8');
        disc(ctx, m[0], m[1], 12, '#8C5A12'); disc(ctx, m[0], m[1], 7, '#F6EADB');
      });
      coton.draw(ctx);
      var v = !moving && !won && aimVector();
      if (v) {
        var res = run(L, launch(ball.x, ball.y, v.x, v.y, tick), true), path = res.path;
        var len = 0, next = 14, total = 0, i;
        for (i = 1; i < path.length; i++) total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
        var show = total * .6;
        ctx.lineCap = 'round';
        for (i = 1; i < path.length && len <= show; i++) {
          var a = path[i - 1], b = path[i], d = Math.hypot(b.x - a.x, b.y - a.y);
          len += d;
          if (len < next || !d) continue;
          next = len + 17;
          ctx.globalAlpha = Math.max(.25, 1 - .7 * len / show);
          disc(ctx, b.x, b.y + 2, 4, 'rgba(10,30,5,.5)'); disc(ctx, b.x, b.y, 3.5, '#FFE9B8');
        }
        ctx.globalAlpha = 1;
        var k = Math.min(1, PULL / Math.hypot(v.x, v.y));
        B.fabric.stitch(ctx, [{ x: ball.x, y: ball.y }, { x: ball.x - v.x * k * .8, y: ball.y - v.y * k * .8 }], { color: '#F6A6B2', width: 3, dash: 7, gap: 5 });
      }
      if (won) ball.draw(ctx);
      else { /* rolled up: turns about its own middle */
        var rot = ball.rot, ox = ball.x, oy = ball.y;
        ball.x = ox + Math.sin(rot) * 2; ball.y = oy - Math.cos(rot) * 2;
        ball.draw(ctx); ball.x = ox; ball.y = oy;
      }
      hearts.forEach(function (p) { B.fabric.motif(ctx, 'heart', p.x, p.y, p.s, '#F6A6B2', 1, 3, Math.max(0, 1 - p.t / 1.2)); });
      ctx.restore();
    },
    down: function (p) {
      if (aim || moving || won || panelOpen) return;
      aim = { id: p.id, x0: p.x, y0: p.y, x: p.x, y: p.y };
    },
    move: function (p) {
      if (!aim || p.id !== aim.id) return;
      aim.x = p.x; aim.y = p.y;
      var v = aimVector();
      if (v && Math.hypot(v.x, v.y) > 30) B.tuto.done(0);
    },
    up: function (p) {
      if (!aim || p.id !== aim.id) return;
      aim.x = p.x; aim.y = p.y;
      var v = aimVector();
      aim = null;
      if (!p.cancel && !moving && !won && v) shoot(v);
    },
    state: function () {
      return { hole: n, strokes: strokes, moving: moving, won: won, panel: panelOpen, tuto: B.tuto.step(), scale: view.s, at: { x: ball.x, y: ball.y }, ball: screen(ball.x, ball.y), cup: screen(L.cup[0], L.cup[1]) };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
