// Brute-forces every Retrouvailles level with the game's own physics and prints
// the least number of launches found.  node tests/levels.mjs [level] [--json]
import { readFileSync } from 'node:fs';

const sandbox = {};
new Function('window', readFileSync(new URL('../js/games/retrouvailles.js', import.meta.url), 'utf8'))(sandbox);
const P = sandbox.BoopiesPuzzle;

const ANGLES = 144, POWERS = [.25, .33, .41, .49, .57, .65, .73, .81, .89, 1];
const pullOf = (a, p) => [Math.cos(a / ANGLES * 2 * Math.PI) * p * P.PULL, Math.sin(a / ANGLES * 2 * Math.PI) * p * P.PULL];

// free space around a point: distance to the nearest wall, cushion or button
const corner = (x, y, c) => {
  const hx = c[2] / 2 - 16, hy = c[3] / 2 - 16;
  return Math.hypot(x - Math.max(c[0] - hx, Math.min(c[0] + hx, x)), y - Math.max(c[1] - hy, Math.min(c[1] + hy, y))) - 16;
};
function room(L, x, y, tick) {
  let d = Math.min(x, P.W - x, y, P.H - y);
  for (const c of L.cushions || []) d = Math.min(d, corner(x, y, c));
  for (const c of L.sliders || []) d = Math.min(d, corner(x, y, P.sliderAt(c, tick)));
  for (const b of L.buttons || []) d = Math.min(d, Math.hypot(x - b[0], y - b[1]) - b[2]);
  return d;
}
// a win only counts if the Boopie was never squashed through a corner on the way
function shot(L, x, y, a, p, tick) {
  const go = trace => P.run(L, P.launch(x, y, ...pullOf(a, p), tick), trace), r = go(false);
  if (r.win && go(true).path.some((q, i) => room(L, q.x, q.y, tick + i) < P.R - 3)) r.win = false;
  return r;
}

// the widest corridor from Caramel to the magnet's reach: it must let a Boopie through, with ease
const EASY = P.R * 2 + 10;
function corridor(L, tick) {
  const G = 3, nx = Math.floor(P.W / G) + 1, ny = Math.floor(P.H / G) + 1, free = [], best = new Array(nx * ny).fill(-1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) free.push(Math.max(0, Math.floor(room(L, i * G, j * G, tick) * 4)));
  const todo = Array.from({ length: 1600 }, () => []), start = Math.round(L.caramel[1] / G) * nx + Math.round(L.caramel[0] / G);
  best[start] = free[start]; todo[free[start]].push(start);
  for (let b = todo.length - 1; b >= 0; b--) while (todo[b].length) {
    const k = todo[b].pop(), i = k % nx, j = Math.floor(k / nx);
    if (best[k] !== b) continue;
    if (Math.hypot(i * G - L.coton[0], j * G - L.coton[1]) < P.MAGNET) return b / 2;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = i + dx, y = j + dy, n = y * nx + x;
      if (x < 0 || y < 0 || x >= nx || y >= ny) continue;
      const v = Math.min(b, free[n]);
      if (v > best[n]) { best[n] = v; todo[v].push(n); }
    }
  }
  return 0;
}
function widest(L) {
  const period = L.sliders ? L.sliders[0][6] * 60 : 0;
  return Math.max(...(period ? [0, 1, 2, 3, 4, 5, 6, 7].map(k => corridor(L, period * k / 8)) : [corridor(L, 0)]));
}


function solve(L) {
  // moving cushions: a player can wait for them, so try several moments
  const period = L.sliders ? Math.round(L.sliders[0][6] * 60) : 0;
  const waits = period ? [0, .25, .5, .75].map(f => Math.round(f * period)) : [0];
  let front = [{ x: L.caramel[0], y: L.caramel[1], tick: 0, path: [] }];
  const seen = new Set();
  for (let depth = 1; depth <= 4; depth++) {
    const next = [], wins = [];
    let tried = 0;
    for (const n of front) for (const w of waits) {
      const hit = POWERS.map(() => new Uint8Array(ANGLES)), rest = [];
      const stride = depth > 2 ? 2 : 1; // far launches: half the aims
      for (let i = depth > 2 ? 1 : 0; i < POWERS.length; i += stride) for (let a = 0; a < ANGLES; a += stride) {
        const r = shot(L, n.x, n.y, a, POWERS[i], n.tick + w);
        tried++;
        if (r.win) hit[i][a] = 1;
        else rest.push({ x: r.x, y: r.y, tick: r.tick, path: [...n.path, { angle: a * 360 / ANGLES, power: POWERS[i], wait: w, tick: n.tick + w }] });
      }
      for (let i = 0; i < POWERS.length; i++) for (let a = 0; a < ANGLES; a++) if (hit[i][a]) {
        // forgiveness: how many neighbouring aims also win
        let near = 0;
        for (let di = -1; di <= 1; di++) for (let da = -2; da <= 2; da++) near += hit[i + di]?.[(a + da + ANGLES) % ANGLES] || 0;
        wins.push({ near, path: [...n.path, { angle: a * 360 / ANGLES, power: POWERS[i], wait: w, tick: n.tick + w }] });
      }
      if (depth < 4) for (const r of rest) {
        const key = `${r.x / 24 | 0},${r.y / 24 | 0},${period ? (r.tick % period) / (period / 4) | 0 : 0}`;
        if (!seen.has(key)) { seen.add(key); next.push(r); }
      }
    }
    // keep the search short: an even sample of the distinct resting places
    const step = Math.max(1, next.length / 80);
    const kept = []; for (let i = 0; i < next.length; i += step) kept.push(next[i | 0]);
    if (wins.length) {
      wins.sort((a, b) => b.near - a.near);
      return { launches: depth, share: wins.length / tried, best: wins[0] };
    }
    front = kept;
  }
  return { launches: null, share: 0 };
}

const only = Number(process.argv[2]) || 0, json = process.argv.includes('--json'), out = [];
let failed = false;
P.LEVELS.forEach((L, i) => {
  if (only && only !== i + 1) return;
  const wide = widest(L), r = solve(L);
  if (!r.launches || wide < EASY) failed = true;
  // the path, replayed aim by aim, so a test can play it with real gestures
  out.push({ level: i + 1, wide, ...r });
  if (!json) console.log(`Niveau ${String(i + 1).padStart(2)} : ${r.launches ?? 'INSOLUBLE'} élan(s)  (${(r.share * 100).toFixed(2)} % des tirs gagnent, passage ${wide.toFixed(0)} pour un Boopie de ${P.R * 2}${wide < EASY ? ' : TROP ÉTROIT' : ''})  ` +
    (r.best ? r.best.path.map(s => `[${s.angle}°, ${s.power}${s.wait ? ', attendre ' + (s.wait / 60).toFixed(1) + ' s' : ''}]`).join(' puis ') : ''));
});
if (!only || only === 1) {
  const L = P.LEVELS[0], straight = P.run(L, P.launch(...L.caramel, L.coton[0] - L.caramel[0], L.coton[1] - L.caramel[1]));
  if (!straight.win) failed = true;
  if (!json) console.log('Niveau  1, visée droite naïve : ' + (straight.win ? 'gagne en 1 élan' : 'ÉCHOUE'));
}
if (json) console.log(JSON.stringify(out));
process.exit(failed ? 1 : 0);
