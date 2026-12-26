// Ajoute des jours de niveaux à js/jours.js, sans toucher aux jours déjà là.
//   node outils/jours.mjs 30      ajoute 30 jours
// Chaque niveau de Retrouvailles est tiré au sort, puis gardé seulement si le solveur le réussit.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { P, EASY, widest, solve, room } from '../tests/solveur.mjs';

const FILE = new URL('../js/jours.js', import.meta.url);
const add = Number(process.argv[2]) || 30;
let J = { debut: '2026-12-26', heure: 8, retrouvailles: [], gouter: [] };
if (existsSync(FILE)) { const s = {}; new Function('window', readFileSync(FILE, 'utf8'))(s); J = s.BoopiesJours; }

/* un hasard reproductible : le jour n donne toujours le même niveau */
function hasard(seed) {
  let a = seed * 2654435761 >>> 0;
  return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ---- Retrouvailles ---- */
const box = o => o.k === 'buttons' ? [o.v[0], o.v[1], o.v[2] * 2, o.v[2] * 2] : o.k === 'sliders' ? [o.v[0], o.v[1], o.v[2] + 2 * o.v[4], o.v[3]] : o.v;
const apart = (a, b, m) => Math.abs(a[0] - b[0]) >= (a[2] + b[2]) / 2 + m || Math.abs(a[1] - b[1]) >= (a[3] + b[3]) / 2 + m;

function draw(rnd, day) {
  const int = (a, b, step = 5) => a + Math.floor(rnd() * ((b - a) / step + 1)) * step;
  const pick = list => list[Math.floor(rnd() * list.length)];
  const mirrored = rnd() < .65, velcro = day % 3 === 2, slider = day % 7 === 6;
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

/* assez d'obstacles, pas de tir tout droit, un passage large, et ni trop facile ni trop dur */
function good(L) {
  const count = (L.cushions?.length || 0) + (L.buttons?.length || 0) + (L.sliders?.length || 0);
  if (count < 3 || count > 6) return false;
  for (const p of [.5, .75, 1]) {
    const v = [L.coton[0] - L.caramel[0], L.coton[1] - L.caramel[1]], n = Math.hypot(...v);
    if (P.run(L, P.launch(...L.caramel, v[0] / n * p * P.PULL, v[1] / n * p * P.PULL)).win) return false;
  }
  if (widest(L) < EASY + 2) return false;
  const r = solve(L, 3);
  return !!r.launches && r.best.near >= 4 && r.share >= .007 && r.share <= .08;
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

const first = J.retrouvailles.length;
for (let day = first; day < first + add; day++) {
  const rnd = hasard(day + 1);
  let L, tries = 0;
  do { L = draw(rnd, day); tries++; } while (!good(L) && tries < 400);
  if (tries >= 400) throw new Error('pas de niveau pour le jour ' + (day + 1));
  J.retrouvailles.push(L);
  J.gouter.push(snack(day));
  process.stdout.write(`jour ${day + 1} (${tries} essais)\n`);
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
