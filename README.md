# Boopies

Une petite app anti-stress avec deux hamsters en peluche inséparables.

La page d’accueil, c’est **Clac !** : on joue tout de suite. Les autres jeux sont derrière le bouton « Mini-jeux ».

**Les jeux :**

- **Clac !** : écarte-les, puis lâche. Ils se rejoignent avec un petit clac, et chaque clac brode un motif sur la couverture. Le compteur de clacs ne s'arrête jamais, et à chaque clac ils ont une petite réaction, et tous les 50, ils dansent.
- **Retrouvailles** : lance Caramel vers Coton, en rebondissant sur les coussins, pour les réunir. 12 niveaux, puis un niveau de plus chaque jour.
- **Le goûter** : glisse le doigt pour déplacer les deux hamsters, et attrape les brocolis et les graines. Trois niveaux : Petite faim, Bon appétit, Grand festin, puis un niveau de plus chaque jour.
- **Cache-cache** : lève les coussins pour réunir les duos. Trois tailles : Petit coin, Grand canapé, Toute la maison.
- **Méli-mélo** : échange deux copains voisins pour en aligner trois pareils, et fais descendre Coton jusqu’à Caramel. Six niveaux, sans limite de temps ni de coups.

**Collection :** 16 duos, 32 Boopies. En jouant (clacs, niveaux, en-cas), on gagne des cadeaux : trois duos tirés au hasard, on en choisit un. On prend ensuite deux Boopies pour jouer à Clac.

**Jouer en ligne :** https://florianvinel-cell.github.io/boopies/

## Installer sur le téléphone

- **Android (Chrome)** : ouvre le lien, puis menu ⋮ > « Installer l'application » (ou « Ajouter à l'écran d'accueil »).
- **iPhone (Safari)** : ouvre le lien, puis bouton Partager > « Sur l'écran d'accueil ».

## Lancer en local

Dans ce dossier, lance un petit serveur :

```
python3 -m http.server
```

Puis ouvre http://localhost:8000 dans ton navigateur.

## Les fichiers

- `index.html` : la page, et l'enregistrement du mode hors ligne.
- `style.css` : l'habillage (tissu, étiquettes cousues).
- `js/` : le jeu. `core.js` (boucle, écran, saisie), `boopie.js` (dessin et aimant), `games/` (les jeux), et le reste.
- `js/jours.js` : les niveaux du jour, déjà prêts ; chacun apparaît à sa date, à 8 h (heure du téléphone). Pour en ajouter : `node outils/jours.mjs 30`, puis `node tests/levels.mjs --jours`.
- `js/music.js` et `musique/boite-a-musique.mp3` : la musique, « Cute tune », tirée de [4 Music Box Tracks](https://opengameart.org/node/136996) par Aureolus_Omicron (CC0). Les clacs chantent dans l'accord qui joue.
- `fonts/` : la police Grandstander.
- `vendor/` : le moteur Kontra.js.
- `icones/` : les icônes de l'app.
- `manifest.webmanifest` et `sw.js` : installation et mode hors ligne.
- `tests/` : des tests automatiques (`node tests/melimelo.mjs` joue tous les niveaux de Méli-mélo).

## Crédits

- [Kontra.js](https://github.com/straker/kontra), licence MIT (voir `vendor/LICENSE`).
- Police Grandstander, licence SIL OFL 1.1 (voir `fonts/LICENSE-Grandstander`).
