// Brute-forces every Retrouvailles level with the game's own physics and prints
// the least number of launches found. Also checks the daily levels (js/jours.js).
//   node tests/levels.mjs [level] [--json]     one of the 12, or all of them
//   node tests/levels.mjs --essai              only the model week, Monday to Sunday (tests/semaine.mjs)
//   node tests/levels.mjs --jours [from]       only the daily levels, from the given one (1 = first day)
import { readFileSync } from 'node:fs';
import { P, EASY, widest, solve } from './solveur.mjs';
import { WEEK, DAYS } from './semaine.mjs';

const days = process.argv.includes('--jours');
const num = process.argv.slice(2).map(Number).find(n => n > 0) || 0;
const week = process.argv.includes('--essai');
const only = days ? 0 : num, json = process.argv.includes('--json'), out = [];
let failed = false;

function check(L, name, level, depth) {
  const wide = widest(L), r = solve(L, depth);
  if (!r.launches || wide < EASY) failed = true;
  // the path, replayed aim by aim, so a test can play it with real gestures
  out.push({ level, wide, ...r });
  if (!json) console.log(`${name} : ${r.launches ?? 'INSOLUBLE'} élan(s)  (${(r.share * 100).toFixed(2)} % des tirs gagnent, passage ${wide.toFixed(0)} pour un Boopie de ${P.R * 2}${wide < EASY ? ' : TROP ÉTROIT' : ''})  ` +
    (r.best ? r.best.path.map(s => `[${s.angle}°, ${s.power}${s.wait ? ', attendre ' + (s.wait / 60).toFixed(1) + ' s' : ''}]`).join(' puis ') : ''));
}

if (!days && !week) {
  P.LEVELS.forEach((L, i) => {
    if (!only || only === i + 1) check(L, `Niveau ${String(i + 1).padStart(2)}`, i + 1);
  });
  if (!only || only === 1) {
    const L = P.LEVELS[0], straight = P.run(L, P.launch(...L.caramel, L.coton[0] - L.caramel[0], L.coton[1] - L.caramel[1]));
    if (!straight.win) failed = true;
    if (!json) console.log('Niveau  1, visée droite naïve : ' + (straight.win ? 'gagne en 1 élan' : 'ÉCHOUE'));
  }
}

if (!only && !days) {
  // the model week: each day solvable, and never fewer launches than the day before
  let before = 0;
  WEEK.forEach((L, i) => {
    check(L, DAYS[i].padEnd(8), 'essai ' + (i + 1), 7);
    const n = out[out.length - 1].launches;
    if (n < before) failed = true;
    before = n;
  });
}

if (!only && !week) {
  const sandbox = {};
  new Function('window', readFileSync(new URL('../js/jours.js', import.meta.url), 'utf8'))(sandbox);
  const J = sandbox.BoopiesJours;
  // from the 2nd day on, the week climbs: fewest launches allowed, Monday to Sunday
  const FEWEST = [[1, 1], [2, 2], [2, 3], [3, 4], [4, 5], [5, 5], [6, 6]];
  J.retrouvailles.forEach((L, i) => {
    if (i + 1 < (days ? num : 1)) return;
    const date = new Date(Date.parse(J.debut) + i * 864e5), d = (date.getUTCDay() + 6) % 7;
    check(L, `Jour ${String(i + 1).padStart(3)} ${DAYS[d].padEnd(8)}`, 'jour ' + (i + 1), i ? 7 : 4);
    const n = out[out.length - 1].launches;
    if (i && (n < FEWEST[d][0] || n > FEWEST[d][1])) { failed = true; console.error(`Jour ${i + 1} : ${n} élan(s), hors de la semaine`); }
  });
  // Le goûter: never faster than the hardest of the three levels, bursts aside
  J.gouter.forEach((L, i) => {
    const gap = L.gap[1] * (L.forme === 'rafales' ? .75 : 1);
    if (!(L.fall[1] >= 1.7 && gap >= .6 && L.duo <= .35 && L.sway <= 1)) { failed = true; console.error(`Goûter, jour ${i + 1} : trop rapide`); }
  });
  if (!json) console.log(`Le goûter : ${J.gouter.length} jours vérifiés`);
}
if (json) console.log(JSON.stringify(out));
process.exit(failed ? 1 : 0);
