// Plays every Méli-mélo level many times with the game's own rules: each game must end.
//   node tests/melimelo.mjs [games per level]
import { readFileSync } from 'node:fs';

const sandbox = {};
new Function('window', readFileSync(new URL('../js/games/melimelo-regles.js', import.meta.url), 'utf8'))(sandbox);
const M = sandbox.BoopiesMeli, N = Number(process.argv[2]) || 300;
let failed = false;

function rng(seed) { return () => (seed = (seed * 48271) % 2147483647) / 2147483647; }
function settle(G) {
  for (let i = 0; i < 200; i++) {
    M.fall(G);
    if (M.won(G)) return;
    const r = M.clear(G);
    if (!r) return;
    M.remove(G, r);
  }
  throw new Error('cascade sans fin');
}
// mode: 'aide' follows the hand that the game shows, 'hasard' plays any move, 'patte' only uses the paw
function play(n, seed, mode) {
  const G = M.make(n, rng(seed)), rand = rng(seed + 7);
  for (let moves = 0; moves < 1500; moves++) {
    if (M.won(G)) return moves;
    if (mode === 'patte') { M.remove(G, M.paw(G)); settle(G); continue; }
    if (!M.moves(G).length && !M.shuffle(G)) throw new Error('bloqué');
    const list = M.moves(G), [a, b] = mode === 'aide' ? M.hint(G) : list[(rand() * list.length) | 0];
    const r = M.rainbow(G, a, b);
    M.swap(G, a, b);
    if (r) {
      const same = (p, q) => p[0] === q[0] && p[1] === q[1];
      r.gone = r.gone.map(p => same(p, a) ? b : same(p, b) ? a : p);
      M.remove(G, r); settle(G);
    } else {
      const c = M.clear(G, [a, b]);
      if (!c) throw new Error('coup sans effet');
      M.remove(G, c); settle(G);
    }
  }
  return Infinity;
}

M.LEVELS.forEach((L, n) => {
  const line = [];
  for (const mode of ['aide', 'hasard', 'patte']) {
    const all = [];
    for (let s = 1; s <= N; s++) all.push(play(n, s * 101 + n, mode));
    all.sort((a, b) => a - b);
    const stuck = all.filter(x => x === Infinity).length;
    if (stuck) failed = true;
    line.push(`${mode} : médiane ${all[N >> 1]}, max ${all[N - 1]}${stuck ? `, ${stuck} PAS FINIES` : ''}`);
  }
  console.log(`Niveau ${n + 1} ${L.name} — coups, ${line.join(' | ')}`);
});
process.exit(failed ? 1 : 0);
