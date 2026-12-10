<p align="center"><img src="assets/logo-chat.svg" alt="Tête de chat" width="120"></p>

# sixt-envt

Animation pixel-art d'environ 30 secondes : le parcours de Sixtine, de la prépa BCPST à Janson-de-Sailly jusqu'à l'École nationale vétérinaire de Toulouse. Graphismes et moteur repris de cam-anim.

## Voir l'animation

- En ligne : GitHub Pages, branche `main`, dossier racine.
- En local : ouvrir `index.html` dans un navigateur.

Rien ne démarre seul : l'écran titre attend un clic, une touche Entrée ou un toucher, ce qui débloque aussi le son.
Le paramètre `?t=12.5` affiche une image figée à 12,5 s.

## Organisation

| Chemin | Rôle |
|---|---|
| `index.html` | page publiée |
| `src/` | moteur (`core.js`, `pixel.js`, `audio.js`), textes (`copy.js`), sprites, scènes, boucle (`main.js`) |
| `assets/` | portraits pixelisés, publiés |
| `pics/` | photos d'origine, **non versionnées** (`.gitignore`) |
| `tools/pixelize.py` | `pics/` → `assets/` |
| `tools/preview.js` | images fixes sans navigateur (avec `tools/preview_assets.py`) |

## Commandes

```sh
python tools/pixelize.py          # régénère assets/ depuis pics/
node --test test/*.test.js        # tests
python tools/preview_assets.py && node tools/preview.js build/shots 3 10 20 && python tools/preview_assets.py --sheet build/shots
```
