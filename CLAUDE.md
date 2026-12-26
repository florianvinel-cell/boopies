# Boopies

Petite app anti-stress : des mini-jeux (un nouveau par semaine, à l’essai) et une collection de peluches aimantées. En ligne : https://florianvinel-cell.github.io/boopies/

- Fichiers statiques, sans étape de construction. Lire `README.md`, puis l'en-tête de `js/core.js` (l'API commune).
- Dépôt et page **publics** : aucun prénom, aucune photo, rien de personnel.
- Coton et Caramel ne changent pas d'apparence : ils ressemblent à de vraies peluches.
- On ne peut perdre à aucun jeu, et chaque jeu a son tutoriel. Tout doit être faisable : `node tests/levels.mjs` pour les niveaux de Retrouvailles et les niveaux du jour, `node tests/golf.mjs` pour les trous du mini-golf, `node tests/finesse.mjs` pour l’image allégée des téléphones lents.
- Niveaux du jour : `js/jours.js`, écrit par `node outils/jours.mjs <nombre>`. Ne jamais changer un jour déjà sorti.
- La progression est dans le navigateur (`localStorage`, clés `boopies.*`) : ne jamais casser une sauvegarde existante.
- Interface en français, tutoiement, phrases courtes.
- Publier : `git push origin main main:gh-pages`. GitHub Pages sert la branche `gh-pages`, qui doit toujours être identique à `main`.
