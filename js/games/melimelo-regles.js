/* Méli-mélo, the rules alone (no screen): also read by tests/melimelo.mjs.
   A grid of cells, row 0 on top. A cell: {k, s}. k: 0.. a friend, 'coton', 'pelote' (a ball of yarn), 'arc' (the rainbow ball).
   s: 0, 'row' or 'col' (that friend clears its line). Coton never matches and never goes: reaching the bottom row wins. */
(function (root) {
  'use strict';
  var LEVELS = [
    { name: 'Premiers pas', text: 'Coton n’est pas bien haut.', cols: 6, rows: 6, kinds: 4, start: 2, yarn: 0 },
    { name: 'La descente', text: 'Coton part de tout en haut.', cols: 6, rows: 7, kinds: 4, start: 0, yarn: 0 },
    { name: 'La bande', text: 'Un copain de plus.', cols: 7, rows: 7, kinds: 5, start: 0, yarn: 0 },
    { name: 'Les pelotes', text: 'Aligne à côté d’une pelote pour la défaire.', cols: 7, rows: 8, kinds: 5, start: 0, yarn: 6 },
    { name: 'Le panier à tricot', text: 'Des pelotes partout.', cols: 7, rows: 8, kinds: 5, start: 0, yarn: 11 },
    { name: 'Tout en haut', text: 'La plus longue descente.', cols: 7, rows: 9, kinds: 5, start: 0, yarn: 14 }
  ];

  function cell(k, s) { return { k: k, s: s || 0 }; }
  function friend(c) { return !!c && typeof c.k === 'number'; }

  /* runs of three or more of the same friend */
  function runs(G) {
    var out = [];
    function scan(n, m, dir) {
      for (var a = 0; a < n; a++) for (var b = 0; b < m;) {
        var at = function (i) { return dir === 'h' ? [i, a] : [a, i]; };
        var get = function (i) { var p = at(i); return G.g[p[1]][p[0]]; };
        var e = b + 1;
        if (friend(get(b))) while (e < m && friend(get(e)) && get(e).k === get(b).k) e++;
        if (e - b >= 3) { var cells = []; for (var i = b; i < e; i++) cells.push(at(i)); out.push({ dir: dir, cells: cells }); }
        b = e;
      }
    }
    scan(G.rows, G.cols, 'h'); scan(G.cols, G.rows, 'v');
    return out;
  }

  function swapCells(G, a, b) { var t = G.g[a[1]][a[0]]; G.g[a[1]][a[0]] = G.g[b[1]][b[0]]; G.g[b[1]][b[0]] = t; }
  function near(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1; }
  /* does swapping these two neighbours do something? */
  function good(G, a, b) {
    var x = G.g[a[1]][a[0]], y = G.g[b[1]][b[0]];
    if (!x || !y || x.k === 'pelote' || y.k === 'pelote') return false;
    if (x.k === 'arc') return friend(y) || y.k === 'arc';
    if (y.k === 'arc') return friend(x);
    swapCells(G, a, b);
    var ok = runs(G).length > 0;
    swapCells(G, a, b);
    return ok;
  }
  function moves(G) {
    var out = [];
    for (var r = 0; r < G.rows; r++) for (var c = 0; c < G.cols; c++) {
      if (c + 1 < G.cols && good(G, [c, r], [c + 1, r])) out.push([[c, r], [c + 1, r]]);
      if (r + 1 < G.rows && good(G, [c, r], [c, r + 1])) out.push([[c, r], [c, r + 1]]);
    }
    return out;
  }
  function coton(G) {
    for (var r = 0; r < G.rows; r++) for (var c = 0; c < G.cols; c++) if (G.g[r][c] && G.g[r][c].k === 'coton') return [c, r];
    return null;
  }
  function won(G) { var p = coton(G); return !!p && p[1] === G.rows - 1; }

  /* a friend for an empty cell */
  function pick(G) { return cell((G.rand() * G.kinds) | 0); }

  function make(n, rand) {
    var L = LEVELS[n], G = { cols: L.cols, rows: L.rows, kinds: L.kinds, rand: rand || Math.random, g: [] };
    var mid = (L.cols - 1) >> 1;
    for (var tries = 0; tries < 200; tries++) {
      G.g = [];
      for (var r = 0; r < G.rows; r++) {
        G.g.push([]);
        for (var c = 0; c < G.cols; c++) {
          var x = pick(G);
          while ((c > 1 && G.g[r][c - 1].k === x.k && G.g[r][c - 2].k === x.k) || (r > 1 && G.g[r - 1][c].k === x.k && G.g[r - 2][c].k === x.k)) x = pick(G);
          G.g[r].push(x);
        }
      }
      G.g[L.start][mid] = cell('coton');
      for (var y = 0; y < L.yarn;) {
        var yc = (G.rand() * G.cols) | 0, yr = 2 + ((G.rand() * (G.rows - 2)) | 0);
        if (friend(G.g[yr][yc])) { G.g[yr][yc] = cell('pelote'); y++; }
      }
      if (moves(G).length > 2) break;
    }
    return G;
  }

  /* what goes away this turn. `moved` = the cells just swapped, where a special piece is born.
     Returns null when nothing lines up, else {gone:[[c,r]], born:[{at,cell}]} */
  function clear(G, moved) {
    var list = runs(G);
    if (!list.length) return null;
    var born = [], keys = {};
    list.forEach(function (run) {
      var n = run.cells.length;
      if (n < 4) return;
      var at = run.cells[1];
      (moved || []).forEach(function (m) { run.cells.forEach(function (p) { if (p[0] === m[0] && p[1] === m[1]) at = p; }); });
      var k = G.g[at[1]][at[0]].k;
      born.push({ at: at, cell: n > 4 ? cell('arc') : cell(k, run.dir === 'h' ? 'col' : 'row') });
    });
    var seed = [];
    list.forEach(function (run) { seed = seed.concat(run.cells); });
    return { gone: spread(G, seed, keys), born: born };
  }

  /* line-clearing friends set each other off; yarn next to a match comes undone */
  function spread(G, seed, seen) {
    var gone = [], queue = [];
    function add(c, r) {
      var x = G.g[r] && G.g[r][c], key = c + ',' + r;
      if (!x || x.k === 'coton' || seen[key]) return;
      seen[key] = true; gone.push([c, r]); queue.push([c, r, x]);
    }
    seed.forEach(function (p) { add(p[0], p[1]); });
    for (var i = 0; i < queue.length; i++) {
      var q = queue[i], x = q[2], j;
      if (x.s === 'row') for (j = 0; j < G.cols; j++) add(j, q[1]);
      if (x.s === 'col') for (j = 0; j < G.rows; j++) add(q[0], j);
      if (friend(x)) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var c = q[0] + d[0], r = q[1] + d[1], y = G.g[r] && G.g[r][c];
        if (y && y.k === 'pelote') add(c, r);
      });
    }
    return gone;
  }

  /* the rainbow ball swapped with a friend: all of that friend go (two rainbow balls: everything) */
  function rainbow(G, a, b) {
    var x = G.g[a[1]][a[0]], y = G.g[b[1]][b[0]];
    if (x.k !== 'arc' && y.k !== 'arc') return null;
    var both = x.k === 'arc' && y.k === 'arc', k = x.k === 'arc' ? y.k : x.k, seed = [a, b];
    for (var r = 0; r < G.rows; r++) for (var c = 0; c < G.cols; c++) if (G.g[r][c] && (both || G.g[r][c].k === k)) seed.push([c, r]);
    return { gone: spread(G, seed, {}), born: [] };
  }

  function remove(G, res) {
    res.gone.forEach(function (p) { G.g[p[1]][p[0]] = null; });
    res.born.forEach(function (b) { G.g[b.at[1]][b.at[0]] = b.cell; });
  }
  /* everything drops, new friends come from above. Returns [{c,r,from}] for the animation (from < 0: from above the board) */
  function fall(G) {
    var out = [];
    for (var c = 0; c < G.cols; c++) {
      var to = G.rows - 1;
      for (var r = G.rows - 1; r >= 0; r--) if (G.g[r][c]) {
        if (to !== r) { G.g[to][c] = G.g[r][c]; G.g[r][c] = null; out.push({ c: c, r: to, from: r }); }
        to--;
      }
      for (var n = to + 1, q = to; q >= 0; q--) { G.g[q][c] = pick(G); out.push({ c: c, r: q, from: q - n }); }
    }
    return out;
  }

  /* the paw: whatever sits right under Coton goes away, so that a level can always be finished */
  function paw(G) {
    var p = coton(G);
    if (!p || p[1] >= G.rows - 1) return null;
    return { gone: spread(G, [[p[0], p[1] + 1]], {}), born: [] };
  }

  /* no move left: the friends change places */
  function shuffle(G) {
    var at = [], list = [], r, c;
    for (r = 0; r < G.rows; r++) for (c = 0; c < G.cols; c++) if (friend(G.g[r][c])) { at.push([c, r]); list.push(G.g[r][c]); }
    for (var tries = 0; tries < 300; tries++) {
      for (var i = list.length - 1; i > 0; i--) { var j = (G.rand() * (i + 1)) | 0, t = list[i]; list[i] = list[j]; list[j] = t; }
      /* after many tries, draw new friends instead */
      at.forEach(function (p, i) { G.g[p[1]][p[0]] = tries < 100 ? list[i] : pick(G); });
      if (!runs(G).length && moves(G).length) return true;
    }
    return false;
  }

  /* the most useful move to show: under Coton first, then low on the board */
  function hint(G) {
    var list = moves(G), p = coton(G), best = null, top = -1;
    list.forEach(function (m) {
      var score = Math.max(m[0][1], m[1][1]);
      if (p && (m[0][0] === p[0] || m[1][0] === p[0]) && score > p[1]) score += 100;
      if (score > top) { top = score; best = m; }
    });
    return best;
  }

  root.BoopiesMeli = { LEVELS: LEVELS, make: make, runs: runs, near: near, good: good, moves: moves, swap: swapCells,
    clear: clear, rainbow: rainbow, remove: remove, fall: fall, paw: paw, shuffle: shuffle, hint: hint, coton: coton, won: won };
})(window);
