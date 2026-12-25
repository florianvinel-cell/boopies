/* node tests/finesse.mjs : simulated phones, to check when js/finesse.js lowers the picture and when it gives it back. */
import { readFileSync } from 'node:fs';
const code = readFileSync(new URL('../js/finesse.js', import.meta.url), 'utf8');
function phone(cost, o = {}) {
  const store = o.store || {}; let scene = 'clac', now = 0, sizes = 0, at = o.at || 1e12;
  const B = { store: { get: (k, d) => k in store ? JSON.parse(store[k]) : d, set: (k, v) => { store[k] = JSON.stringify(v); } }, sceneName: () => scene, sizeCanvas: () => { sizes++; } };
  const w = { B, devicePixelRatio: o.dpr || 3 };
  new Function('window', 'performance', 'Date', code)(w, { now: () => now }, { now: () => at + now });
  B.finesse.start(); B.finesse.rest();
  const seen = [];
  for (let i = 0; now < (o.secs || 40) * 1000; i++) {
    if (o.scenes) { const s = o.scenes(now); if (s !== scene) { scene = s; B.finesse.rest(); } }
    now += cost(Math.min(w.devicePixelRatio, B.finesse.cap()), scene, i, now); B.finesse.frame(now);
    const l = B.finesse.state().level; if (seen[seen.length - 1] !== l) seen.push(l);
  }
  return { seen: seen.join('>'), sizes, store };
}
let bad = 0;
const is = (what, got, want) => { const ok = got === want; if (!ok) bad++; console.log((ok ? 'ok   ' : 'KO   ') + what + ' : ' + got + (ok ? '' : ' (attendu ' + want + ')')); };
const work = k => d => Math.max(16.7, k * d * d);
is('bon téléphone', phone(work(3)).seen, '0');
is('écran 120 Hz', phone(d => 8.3).seen, '0');
is('hoquets isolés', phone((d, s, i) => i % 25 ? 16.7 : 120).seen, '0');
is('un seul passage lent de 1,5 s', phone((d, s, i, t) => t > 9000 && t < 10500 ? 40 : 16.7).seen, '0');
const slow = phone(work(8.5));
is('téléphone lent', slow.seen, '0>1');
is('  à la réouverture', phone(work(8.5), { store: slow.store, at: 1e12 + 864e5 }).seen, '1');
is('  réessaie après 4 jours, redevenu rapide', phone(work(3), { store: slow.store, at: 1e12 + 4 * 864e5 }).seen, '0');
is('téléphone très lent', phone(work(14)).seen, '0>1>2');
is('Clac va bien, le goûter non', phone((d, s) => Math.max(16.7, (s === 'clac' ? 8 : 12) * d * d), { scenes: t => t < 15000 ? 'clac' : 'gouter' }).seen, '0>1>2');
const eco = phone(d => 33.3);
is('économie de batterie à 30 images', eco.seen, '0>1>2>0');
is('  à la réouverture', phone(d => 33.3, { store: eco.store }).seen, '0');
is('écran de densité 1,5', phone(work(18), { dpr: 1.5 }).seen, '0>2');
is('écran de densité 1', phone(d => 40, { dpr: 1 }).seen, '0');
is('sauvegarde abîmée', phone(work(3), { store: { finesse: '{"level":9,"at":"x"}' } }).seen, '0');
is('app mise de côté', phone((d, s, i) => i % 100 ? 16.7 : 5000).seen, '0');
process.exit(bad ? 1 : 0);
