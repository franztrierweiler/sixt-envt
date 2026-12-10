# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projet

Animation pixel-art d'environ 30 s (cadeau d'un père à sa fille) : le parcours de Sixtine, de la prépa BCPST à Janson-de-Sailly jusqu'à l'ENVT (Toulouse). Moteur et style repris de `../cam-anim`, projet du même auteur : on peut y puiser du code. Publiée par GitHub Pages depuis la racine de `main`, sur un **dépôt public**.

## Règles

- Ne jamais lancer la démo ni un navigateur, même en headless : l'utilisateur l'ouvre lui-même. Vérifier avec les tests et `tools/preview.js`.
- `pics/` (photos d'origine, avec des tiers) reste hors git. Seuls les PNG pixelisés de `assets/` sont publiés, et seulement de Sixtine et des animaux : les autres personnes sont dessinées en silhouettes non reconnaissables (`SX.drawPerson`).
- Pas d'étape de build : `index.html` charge `src/*.js` par des balises `<script>`, dans l'ordre core → pixel → copy → audio → sprites → scenes → main. Un nouveau fichier doit y être ajouté.
- Rien ne démarre sans geste de l'utilisateur : l'écran titre attend un clic, un toucher ou Entrée, ce qui débloque aussi le son.

## Commandes

```sh
node --test test/*.test.js                 # tous les tests (Node 24 sous Windows : donner le glob, pas le dossier)
node --test --test-name-pattern="dure environ" test/*.test.js   # un seul test
python tools/pixelize.py                   # pics/ -> assets/*.png (recadrages dans CROPS)
python tools/preview_assets.py             # assets/ -> build/assets.json, nécessaire à preview.js
node tools/preview.js build/shots 3 10.5 20   # images fixes PPM aux instants donnés (s)
python tools/preview_assets.py --sheet build/shots   # planche PNG à lire pour contrôler la mise en page
```

## Architecture

- Espace de noms global `SX` (équivalent de `CAM` dans cam-anim) ; chaque fichier s'enveloppe dans `(function (SX) {...})(globalThis.SX)`, ce qui permet aux tests Node de les charger par `require`.
- Coordonnées logiques 320×180 (`SX.W`, `SX.H`) ; le canevas fait 960×540 et `main.js` applique une échelle 3 par `setTransform`. Tout se dessine en `fillRect` pixel par pixel.
- `scenes.js` : `SX.scenes` est la liste ordonnée des scènes `{ id, duration, draw(g, local, api) }`. `SX.timeline` (core.js) les met bout à bout ; `local` est le temps écoulé dans la scène. Les scènes n'ont pas d'état : tout se calcule à partir de `local`, ce qui permet `?t=` et `preview.js`.
- Effets ponctuels dans `draw` : `cue(api, clé, local, à, sfx)` joue un bruitage une seule fois (`api.fired`, remis à zéro à chaque lancement) ; rien ne se joue quand `api.still` est vrai.
- `api` contient `audio`, `particles`, `assets` (images chargées depuis `assets/`, affichées à **demi-taille** par `SX.photo`), `fired` et `still`.
- `sprites.js` : les sprites sont des cartes de caractères (`'.'` = transparent) colorées par une palette. Les tenues de Sixtine sont des remplacements de couleurs (`SX.outfits`), et `o.scale` agrandit le sprite. On y trouve aussi les helpers partagés : `caption` (bandeau tapé à la machine), `fade`, `frac`, `photo`, ainsi que la carte de France (`SX.FRANCE`, `SX.proj`).
- `copy.js` : tous les textes affichés. La police bitmap (`pixel.js`) ne connaît que les glyphes de `SX.font` ; un test vérifie que chaque caractère existe et que chaque texte tient en largeur (52 caractères au plus à l'échelle 1). Ajouter un glyphe dans `pixel.js` si besoin (5×7, `'#'` = pixel allumé).
- `audio.js` : Web Audio, musiques originales (`SX.tracks`, notation `Note:temps`) et bruitages synthétisés (`sfx`).
- `tools/preview.js` est un canevas logiciel minimal (fillRect, chemins, drawImage) : une méthode du contexte 2D qu'il n'implémente pas est ignorée sans erreur dans les aperçus.
