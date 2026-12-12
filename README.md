<p align="center"><img src="assets/logo-chat.svg" alt="Tête de chat" width="120"></p>

# sixt-envt

Film d'animation 3D stylisée d'environ 1 min 48 : le parcours de Sixtine, de la prépa BCPST à Janson-de-Sailly jusqu'à l'École nationale vétérinaire de Toulouse. Style et moteur inspirés de cam-anim ; musiques originales.

## Voir l'animation

- En ligne : GitHub Pages, branche `main`, dossier racine.
- En local : ouvrir `index.html` dans un navigateur.

Les navigateurs refusent le son tant que personne n'a touché la page : le film attend donc sur un écran de lancement, et un clic (ou une touche) sur « Appuyer pour commencer » démarre l'image et la musique ensemble.
Le paramètre `?t=12.5` affiche une image figée à 12,5 s ; `?scene=carte` démarre au début d'un plan.

## Organisation

| Chemin | Rôle |
|---|---|
| `index.html` | page publiée |
| `src/` | moteur (`core.js`, `poly3d.js`), modèles 3D (`models.js`), textes (`copy.js`), musique par plan (`audio.js`), boucle (`main.js`) |
| `src/scenes/` | un fichier par plan (`NN-nom.js`) et les décors partagés |
| `assets/` | photos pixelisées (PNG de 48 px), publiées |
| `pics/` | photos d'origine, **non versionnées** (`.gitignore`) |
| `tools/crops.py` | `pics/` → `assets/` (recadrage et pixelisation) |
| `tools/preview.js` | images fixes sans navigateur (avec `tools/preview_assets.py`) |

## Commandes

```sh
python tools/crops.py             # régénère assets/ depuis pics/
node --test test/*.test.js        # tests
python tools/preview_assets.py && node tools/preview.js build/shots 3 10 20 && python tools/preview_assets.py --sheet build/shots
```
