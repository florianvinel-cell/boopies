// Le solveur de Retrouvailles, avec la physique du jeu. Sert aux tests et à outils/jours.mjs.
import { readFileSync } from 'node:fs';

const sandbox = {};
new Function('window', readFileSync(new URL('../js/games/retrouvailles.js', import.meta.url), 'utf8'))(sandbox);
export const P = sandbox.BoopiesPuzzle;

const ANGLES = 144, POWERS = [.25, .33, .41, .49, .57, .65, .73, .81, .89, 1];
const aimOf = (L, a, p, n = ANGLES) => [Math.cos(a / n * 2 * Math.PI) * p * P.pullOf(L), Math.sin(a / n * 2 * Math.PI) * p * P.pullOf(L)];

// free space around a point: distance to the nearest wall, cushion or button
const corner = (x, y, c) => {
  const hx = c[2] / 2 - 16, hy = c[3] / 2 - 16;
  return Math.hypot(x - Math.max(c[0] - hx, Math.min(c[0] + hx, x)), y - Math.max(c[1] - hy, Math.min(c[1] + hy, y))) - 16;
};
export function room(L, x, y, tick) {
  let d = Math.min(x, P.widthOf(L) - x, y, P.heightOf(L) - y);
  for (const c of L.cushions || []) d = Math.min(d, corner(x, y, c));
  for (const c of L.sliders || []) d = Math.min(d, corner(x, y, P.sliderAt(c, tick)));
  for (const b of L.buttons || []) d = Math.min(d, Math.hypot(x - b[0], y - b[1]) - b[2]);
  return d;
}
// a win only counts if the Boopie was never squashed through a corner on the way
function shot(L, x, y, a, p, tick) {
  const go = trace => P.run(L, P.launch(x, y, ...aimOf(L, a, p), tick, P.pullOf(L)), trace), r = go(false);
  if (r.win && go(true).path.some((q, i) => room(L, q.x, q.y, tick + i) < P.R - 3)) r.win = false;
  return r;
}

// the widest corridor from Caramel to the magnet's reach: it must let a Boopie through, with ease
export const EASY = P.R * 2 + 10;
function corridor(L, tick) {
  const G = 3, nx = Math.floor(P.widthOf(L) / G) + 1, ny = Math.floor(P.heightOf(L) / G) + 1, free = [], best = new Array(nx * ny).fill(-1);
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
export function widest(L) {
  const period = L.sliders ? L.sliders[0][6] * 60 : 0;
  return Math.max(...(period ? [0, 1, 2, 3, 4, 5, 6, 7].map(k => corridor(L, period * k / 8)) : [corridor(L, 0)]));
}


export function solve(L, maxDepth = 4) {
  // moving cushions: a player can wait for them, so try several moments
  const period = L.sliders ? Math.round(L.sliders[0][6] * 60) : 0;
  const waits = period ? [0, .25, .5, .75].map(f => Math.round(f * period)) : [0];
  let front = [{ x: L.caramel[0], y: L.caramel[1], tick: 0, path: [] }];
  const seen = new Set();
  for (let depth = 1; depth <= maxDepth; depth++) {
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
      if (depth < maxDepth) for (const r of rest) {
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


// Launches needed with a trembling finger: an aim only counts if 7 of its 9 neighbours (about 4°, 7 % of power)
// also get closer. That is what makes a day's difficulty come from the way, not from a perfect shot.
// Positions are sampled every 30 units; moving cushions are taken where they start.
const NA = 96, POW = Array.from({ length: 12 }, (_, i) => .25 + i * .75 / 11);
export function steady(L, most = 9) {
  const R = P.R, W = P.widthOf(L), H = P.heightOf(L), full = P.pullOf(L);
  const nx = Math.floor((W - 2 * R) / 30) + 1, ny = Math.floor((H - 2 * R) / 30) + 1, sx = (W - 2 * R) / (nx - 1), sy = (H - 2 * R) / (ny - 1);
  const cell = (x, y) => Math.round((y - R) / sy) * nx + Math.round((x - R) / sx);
  const pts = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = R + i * sx, y = R + j * sy; pts.push(room(L, x, y, 0) >= R - 1 ? [x, y] : null); }
  const start = pts.length;
  pts.push(L.caramel);
  const shots = [];
  const from = c => shots[c] || (shots[c] = POW.map(p => Int32Array.from({ length: NA }, (_, a) => {
    const e = P.run(L, P.launch(...pts[c], ...aimOf(L, a, p, NA), 0, full));
    return e.win ? -1 : cell(e.x, e.y);
  })));
  const D = new Array(pts.length).fill(99);
  // a spot with no sample of its own takes the best of the samples around it
  const layer = c => {
    if (D[c] < 99 || pts[c]) return D[c];
    const i = c % nx, j = c / nx | 0;
    return Math.min(99, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([di, dj]) => i + di >= 0 && j + dj >= 0 && i + di < nx && j + dj < ny && pts[(j + dj) * nx + i + di] ? D[(j + dj) * nx + i + di] : 99));
  };
  const reaches = (c, d) => {
    const ok = from(c).map(row => Uint8Array.from(row, v => v < 0 || layer(v) < d ? 1 : 0));
    for (let i = 0; i < POW.length; i++) for (let a = 0; a < NA; a++) {
      if (!ok[i][a]) continue;
      let n = 0;
      for (let di = -1; di <= 1; di++) for (let da = -1; da <= 1; da++) n += ok[Math.min(POW.length - 1, Math.max(0, i + di))][(a + da + NA) % NA];
      if (n >= 7) return true;
    }
    return false;
  };
  for (let d = 1; d <= most; d++) {
    const now = [];
    // the start first: once it is reached, nothing else is needed
    if (reaches(start, d)) return d;
    for (let c = 0; c < start; c++) if (pts[c] && D[c] === 99 && reaches(c, d)) now.push(c);
    if (!now.length) return null;
    for (const c of now) D[c] = d;
  }
  return null;
}
