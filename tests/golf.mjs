// Plays every mini-golf hole with the game's own physics and prints the least number of strokes found.
// node tests/golf.mjs
import { readFileSync } from 'node:fs';

const sandbox = {};
new Function('window', readFileSync(new URL('../js/games/golf.js', import.meta.url), 'utf8'))(sandbox);
const G = sandbox.BoopiesGolf;

const ANGLES = 144, POWERS = [.2, .3, .4, .5, .6, .7, .8, .9, 1];
const WAITS = L => L.mills ? [0, 40, 80, 120, 160] : [0];
let bad = 0;
G.HOLES.forEach((L, h) => {
  let from = [{ x: L.tee[0], y: L.tee[1], tick: 0 }], found = 0, share = 0;
  const seen = new Set();
  for (let stroke = 1; stroke <= 5 && !found && from.length; stroke++) {
    const next = [];
    let wins = 0, shots = 0;
    for (const s of from) for (const wait of WAITS(L)) for (let a = 0; a < ANGLES; a++) for (const p of POWERS) {
      const t = a / ANGLES * 2 * Math.PI, r = G.run(L, G.launch(s.x, s.y, Math.cos(t) * p * G.PULL, Math.sin(t) * p * G.PULL, s.tick + wait));
      shots++;
      if (r.win) { wins++; continue; }
      const key = Math.round(r.x / 40) + ',' + Math.round(r.y / 40);
      if (!seen.has(key)) { seen.add(key); next.push(r); }
    }
    if (wins) { found = stroke; share = wins / shots * 100; }
    from = next;
  }
  if (!found) bad++;
  console.log(`Trou ${h + 1} : ` + (found ? `${found} coup(s) (${share.toFixed(2)} % des tirs de ce coup gagnent)` : 'INFAISABLE') + ' — ' + L.name);
});
process.exit(bad ? 1 : 0);
