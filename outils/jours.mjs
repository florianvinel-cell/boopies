// Ajoute des jours de niveaux à js/jours.js, sans toucher aux jours déjà là.
//   node outils/jours.mjs 30               ajoute 30 jours
//   node outils/jours.mjs 89 --depuis 2    refait les jours de Retrouvailles à partir du 2e (jamais un jour déjà sorti)
// La semaine de Retrouvailles va du lundi facile (1 élan) au dimanche corsé (6 élans), avec des Boopies
// plus petits à partir du jeudi (voir tests/semaine.mjs). Chaque niveau est tiré au sort, puis gardé
// seulement s'il demande le bon nombre d'élans, même avec un doigt qui tremble un peu.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { P, EASY, widest, solve, steady } from '../tests/solveur.mjs';

/* un hasard reproductible : le jour n donne toujours le même niveau */
function hasard(seed) {
  let a = seed * 2654435761 >>> 0;
  return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---- Retrouvailles ---- */
const box = o => o.k === 'buttons' ? [o.v[0], o.v[1], o.v[2] * 2, o.v[2] * 2] : o.k === 'sliders' ? [o.v[0], o.v[1], o.v[2] + 2 * o.v[4], o.v[3]] : o.v;
const apart = (a, b, m) => Math.abs(a[0] - b[0]) >= (a[2] + b[2]) / 2 + m || Math.abs(a[1] - b[1]) >= (a[3] + b[3]) / 2 + m;

function scatter(rnd, day) {
  const int = (a, b, step = 5) => a + Math.floor(rnd() * ((b - a) / step + 1)) * step;
  const pick = list => list[Math.floor(rnd() * list.length)];
  const mirrored = rnd() < .65, velcro = rnd() < .33, slider = false;
  const cx = mirrored ? 180 : pick([80, 100, 260, 280]);
  const top = rnd() < .8, cotonY = top ? int(90, 280) : int(360, 470);
  const coton = [cx, cotonY], caramel = [mirrored ? 180 : pick([cx, 360 - cx]), int(525, 580)];
  const items = [];
  const fits = o => {
    const b = box(o);
    if (b[0] - b[2] / 2 < 0 || b[0] + b[2] / 2 > 360 || b[1] - b[3] / 2 < 40 || b[1] + b[3] / 2 > 610) return false;
    if (!apart(b, [...coton, 100, 100], 4) || !apart(b, [...caramel, 80, 80], 8)) return false;
    return items.every(q => apart(b, box(q), 14));
  };
  const place = (make, n) => {
    for (let tries = 0, done = 0; done < n && tries < 60; tries++) {
      const o = make(), twin = { k: o.k, v: [360 - o.v[0], ...o.v.slice(1)] };
      if (!mirrored || Math.abs(o.v[0] - 180) < 1) { if (fits(o)) { items.push(o); done++; } }
      else if (fits(o) && apart(box(o), box(twin), 14) && fits(twin)) { items.push(o, twin); done++; }
    }
  };
  const x = () => mirrored && rnd() < .35 ? 180 : int(40, mirrored ? 130 : 320);
  if (slider) items.push({ k: 'sliders', v: [180, int(330, 450), int(80, 120, 10), 32, int(50, 70, 10), 0, 7] });
  if (velcro) place(() => ({ k: 'velcro', v: [x(), int(100, 480), int(80, 120, 10), int(50, 80, 10)] }), 1);
  place(() => rnd() < .25
    ? { k: 'cushions', v: [x(), int(160, 450), 34, int(90, 150, 10)] }
    : { k: 'cushions', v: [x(), int(160, 470), int(100, 230, 10), pick([32, 34, 36])] }, int(2, 3, 1));
  place(() => ({ k: 'buttons', v: [x(), int(70, 500), int(22, 34, 2)] }), int(1, 2, 1));
  const L = { coton, caramel };
  for (const k of ['cushions', 'buttons', 'velcro', 'sliders']) { const v = items.filter(o => o.k === k).map(o => o.v); if (v.length) L[k] = v; }
  return L;
}

/* des coussins en zigzag : chacun oblige à passer d'un côté, puis de l'autre */
function zigzag(rnd, size, walls) {
  const int = (a, b, step = 5) => a + Math.floor(rnd() * ((b - a) / step + 1)) * step;
  const W = Math.round(360 / size), H = Math.round(640 / size), flip = rnd() < .5;
  const top = int(170, 200), bottom = H - int(160, 230), stepY = walls > 1 ? (bottom - top) / (walls - 1) : 0;
  const cushions = [], buttons = [], velcro = [];
  for (let i = 0; i < walls; i++) {
    const w = W - int(110, 160), y = walls > 1 ? top + Math.round(i * stepY) : int(280, 380), left = (i % 2 === 0) !== flip;
    cushions.push([left ? Math.round(w / 2) : W - Math.round(w / 2), y, w, 34]);
    if (i && rnd() < .3) {
      const x = rnd() < .5 ? int(45, 80) : W - int(45, 80), between = y - Math.round(stepY / 2);
      if (rnd() < .5) buttons.push([x, between, int(22, 30, 2)]); else velcro.push([x, between, int(90, 110, 10), int(60, 90, 10)]);
    }
  }
  /* Coton en haut, Caramel en bas, chacun d’un côté */
  const side = () => rnd() < .5 ? int(70, 110) : W - int(70, 110);
  const L = { coton: [side(), int(85, 110)], caramel: [side(), H - int(65, 90)], cushions };
  if (buttons.length) L.buttons = buttons;
  if (velcro.length) L.velcro = velcro;
  if (size < 1) L.size = +size.toFixed(3);
  return L;
}
/* un grand coussin au milieu : il faut monter d'un côté, puis redescendre de l'autre (ou l'inverse) */
function arch(rnd, size) {
  const int = (a, b, step = 5) => a + Math.floor(rnd() * ((b - a) / step + 1)) * step;
  const W = Math.round(360 / size), H = Math.round(640 / size), mid = Math.round(W / 2), open = int(150, 190);
  const cushions = [[mid, Math.round((open + H) / 2), 34, H - open]];
  const lane = mid - 17;
  const n = int(3, 5, 1);
  for (let i = 0; i < n; i++) {
    const w = int(80, lane - 110, 5), right = i % 2 === 0, inner = rnd() < .5, y = open + 80 + Math.round(i * (H - open - 260) / (n - 1));
    const x0 = right ? mid + 17 : 0;
    cushions.push([Math.round(inner === right ? x0 + w / 2 : x0 + lane - w / 2), y, w, 34]);
  }
  const from = rnd() < .5 ? 1 : -1, at = d => Math.round(mid + d * int(100, Math.round(mid - 60)));
  const L = { coton: [at(-from), H - int(75, 100)], caramel: [at(from), H - int(75, 100)], cushions };
  if (rnd() < .5) L.velcro = [[mid, int(70, 100), int(80, 100, 10), 90]];
  /* parfois la tête en bas */
  if (rnd() < .5) for (const k of ['cushions', 'velcro']) for (const o of L[k] || []) o[1] = H - o[1];
  if (L.cushions[0][1] < H / 2) { L.coton[1] = H - L.coton[1]; L.caramel[1] = H - L.caramel[1]; }
  L.size = +size.toFixed(3);
  return L;
}

/* lundi → dimanche : élans au mieux (min) et avec un doigt qui tremble (sur), taille et forme des niveaux */
export const SEMAINE = [
  { min: [1, 1], sur: [1, 1], make: (r, d) => scatter(r, d) },
  { min: [2, 2], sur: [2, 2], make: (r, d) => r() < .5 ? scatter(r, d) : zigzag(r, 1, 2) },
  { min: [2, 3], sur: [3, 3], make: r => zigzag(r, 1, 3) },
  { min: [3, 4], sur: [4, 4], make: r => r() < .5 ? arch(r, .8) : zigzag(r, .8, 4) },
  { min: [4, 5], sur: [5, 5], make: r => zigzag(r, .8, 5) },
  { min: [5, 5], sur: [5, 6], make: r => zigzag(r, 2 / 3, 5) },
  { min: [6, 6], sur: [6, 7], make: r => zigzag(r, 2 / 3, 6) }
];
/* 0 = lundi */
export const weekday = (debut, day) => (new Date(Date.parse(debut) + day * 864e5).getUTCDay() + 6) % 7;

/* pas de tir tout droit, un passage large, et le nombre d'élans voulu */
function good(L, want) {
  for (const p of [.5, .75, 1]) {
    const v = [L.coton[0] - L.caramel[0], L.coton[1] - L.caramel[1]], n = Math.hypot(...v);
    if (want.sur[0] > 1 && P.run(L, P.launch(...L.caramel, v[0] / n * p * P.PULL, v[1] / n * p * P.PULL)).win) return false;
  }
  if (widest(L) < EASY + 2) return false;
  const sur = steady(L, want.sur[1]);
  if (!sur || sur < want.sur[0]) return false;
  const min = solve(L, want.min[1]).launches;
  return !!min && min >= want.min[0];
}

function level(debut, day) {
  const want = SEMAINE[weekday(debut, day)], rnd = hasard(day + 1);
  for (let tries = 1; tries <= 600; tries++) {
    const L = want.make(rnd, day);
    if (good(L, want)) return { L, tries };
  }
  throw new Error('pas de niveau pour le jour ' + (day + 1));
}

/* ---- Le goûter ---- */
const FORMES = {
  tranquille: ['Petite promenade', 'Sieste et graines', 'Tout en douceur', 'Dimanche matin'],
  slalom: ['Slalom', 'Gauche, droite', 'Zigzag', 'Le grand écart'],
  vague: ['La vague', 'Marée de miettes', 'Ça ondule', 'La balançoire'],
  rafales: ['Averse', 'Trois par trois', 'Giboulées', 'Par poignées'],
  paires: ['Deux à la fois', 'Le partage', 'Chacun sa part', 'Jumeaux'],
  graines: ['Pluie de graines', 'La fête des graines', 'Grenier percé', 'Miam, des graines'],
  brocolis: ['Forêt de brocolis', 'Jour de marché', 'Potager', 'Tout vert'],
  feuilles: ['Feuilles au vent', 'Courant d’air', 'Ça virevolte', 'Jour de vent']
};
const TEXTES = {
  tranquille: 'Rien ne presse aujourd’hui.', slalom: 'D’un côté, puis de l’autre.', vague: 'Suis le mouvement.',
  rafales: 'Par petites averses, puis une pause.', paires: 'Souvent deux en même temps.', graines: 'Surtout pour Caramel.',
  brocolis: 'Surtout pour Coton.', feuilles: 'Tout se balance.'
};
function snack(day) {
  const rnd = hasard(day + 5000), keys = Object.keys(FORMES), forme = keys[day % keys.length];
  const between = (a, b) => Math.round((a + rnd() * (b - a)) * 100) / 100;
  const calm = forme === 'tranquille';
  const fall = calm ? between(3, 3.5) : between(2.4, 2.9), gap = calm ? between(1.3, 1.5) : between(1.05, 1.25);
  const L = {
    name: FORMES[forme][Math.floor(day / keys.length) % 4], text: TEXTES[forme], forme,
    fall: [fall, Math.max(1.75, Math.round((fall - between(.6, .8)) * 100) / 100)],
    gap: [gap, Math.max(.82, Math.round((gap - between(.3, .45)) * 100) / 100)],
    duo: forme === 'paires' ? .35 : calm ? 0 : between(.05, .2), sway: forme === 'feuilles' ? 1 : 0
  };
  if (forme === 'graines') L.brocoli = .2;
  if (forme === 'brocolis') L.brocoli = .8;
  return L;
}

/* ---- écriture ---- */
async function main() {
  const FILE = new URL('../js/jours.js', import.meta.url);
  const args = process.argv.slice(2), at = args.indexOf('--depuis');
  const from = at >= 0 ? Number(args.splice(at, 2)[1]) : 0;
  const add = Number(args[0]) || 30;
  let J = { debut: '2026-12-26', heure: 8, retrouvailles: [], gouter: [] };
  if (existsSync(FILE)) { const s = {}; new Function('window', readFileSync(FILE, 'utf8'))(s); J = s.BoopiesJours; }
  if (from) {
    if (Date.parse(J.debut) + (from - 1) * 864e5 <= Date.now()) throw new Error('le jour ' + from + ' est déjà sorti : on ne le change pas');
    J.retrouvailles.length = from - 1;
  }
  const todo = Array.from({ length: add }, (_, i) => J.retrouvailles.length + i);
  const done = {}, queue = todo.slice();
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), add) }, () => new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { debut: J.debut } });
    const next = () => queue.length ? w.postMessage(queue.shift()) : (w.terminate(), resolve());
    w.on('message', m => { done[m.day] = m.L; process.stdout.write(`jour ${m.day + 1} (${m.tries} essais)\n`); next(); });
    w.on('error', reject);
    next();
  })));
  for (const day of todo) {
    J.retrouvailles.push(done[day]);
    if (J.gouter.length <= day) J.gouter.push(snack(day));
  }
  const lines = a => a.map(o => '    ' + JSON.stringify(o)).join(',\n');
  writeFileSync(FILE, `/* Les niveaux du jour : un par jour et par jeu, à partir de \`debut\`, à \`heure\` heure du téléphone.
   Écrit par outils/jours.mjs. Ne jamais changer un jour déjà sorti : les records en dépendent. */
window.BoopiesJours = {
  "debut": ${JSON.stringify(J.debut)},
  "heure": ${J.heure},
  "retrouvailles": [
${lines(J.retrouvailles)}
  ],
  "gouter": [
${lines(J.gouter)}
  ]
};
`);
}
if (!isMainThread) parentPort.on('message', day => parentPort.postMessage({ day, ...level(workerData.debut, day) }));
else await main();
