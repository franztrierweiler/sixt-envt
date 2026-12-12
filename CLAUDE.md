# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projet

Film d'animation 3D stylisée de 3 min 41 s environ (cadeau d'un père à sa fille) : le parcours de Sixtine, de la prépa BCPST à Janson-de-Sailly jusqu'à l'ENVT (Toulouse). Moteur et style inspirés de `../cam-anim`, projet du même auteur : on peut y puiser du code. Publié par GitHub Pages depuis la racine de `main`, sur un **dépôt public**.

## Règles

- Ne jamais lancer la démo ni un navigateur, même en headless : l'utilisateur l'ouvre lui-même. Vérifier avec les tests et `tools/preview.js`.
- `pics/` (photos d'origine, avec des tiers) reste hors git. Seuls les PNG pixelisés de `assets/` sont publiés, et seulement de Sixtine et des animaux : les autres personnes sont des personnages génériques non reconnaissables (`SX.M.person`).
- Aucun logo ni marque, sauf le logo de l'ENVT redessiné en pixels (`SX.LOGO_ENVT`) ; son fichier d'origine n'est jamais publié. Musiques originales.
- Pas d'étape de build : `index.html` charge les scripts par des balises `<script>` (core → text → copy → audio → formules → sprites → overlay → poly3d → models → scenes/registry → scenes/* → main). Un nouveau fichier doit y être ajouté ; `tools/load.js` lit cette liste pour les tests.
- Les navigateurs bloquent le son avant un geste : le film attend sur un écran de lancement, et le clic (ou une touche) sur « Appuyer pour commencer » démarre l'image et la musique ensemble. Si le son reste bloqué, un bandeau invite à toucher l'écran.

## Commandes

```sh
node --test test/*.test.js                 # tous les tests (Node 24 sous Windows : donner le glob, pas le dossier)
node --test --test-name-pattern="dure entre" test/*.test.js   # un seul test
python tools/crops.py                      # pics/ -> assets/*.png (recadrage dans CROPS, pixelisation 48 px, 24 couleurs)
python tools/preview_assets.py             # assets/ -> build/assets.json, nécessaire à preview.js
node tools/preview.js build/shots 3 10.5 20   # images fixes PPM aux instants donnés (s)
python tools/preview_assets.py --sheet build/shots   # planche PNG à lire pour contrôler la mise en page
```

## Architecture

- Espace de noms global `SX` (`CAM` dans `core.js`) ; chaque fichier s'enveloppe dans `(function (SX) {...})(globalThis.SX)`, ce qui permet aux tests Node de les charger par `require`.
- Coordonnées logiques 320×180 (`SX.W`, `SX.H`) ; le canevas fait 960×540 et `main.js` applique une échelle 3.
- `poly3d.js` (`SX.P3`) : maillages de polygones (`box`, `prism`, `cyl`, `sphere`, `merge`, `transform`), caméra, rendu à éclairage plat et tri du peintre **à l'intérieur d'un appel** `render` : quand l'ordre compte (mer et terre, pupitres), rendre en calques successifs. Un sommet derrière la caméra fait sauter toute la face : borner les grandes boîtes. `SX.facesDrawn` compte les faces ; un test plafonne à 4 000 par image (relevé à la demande de l'utilisateur pour plus de détails).
- `models.js` (`SX.M`) : Sixtine (tenues, marche, `conf`, `pedal`, `sit`, `beast`), chats (`'bridget'`, `'bebe'` ou un entier pour un chat générique), Nash, personnages, décors et accessoires.
- `src/scenes/` : un fichier par plan, `SX.defineScene({ id, order, duration, draw(g, local, api) })`, triés par `order` ; décors partagés dans `janson-decor.js`, `cour-decor.js`, `tableau.js`, `rentrees.js`. Les scènes n'ont pas d'état : tout se calcule à partir de `local`, ce qui permet `?t=`, `?scene=` et `preview.js`.
- Bruitage ponctuel : `if (!api.still && t >= à && !api.fired.has(clé)) { api.fired.add(clé); api.audio.sfx(nom) }`.
- `api` contient `audio`, `particles`, `assets` (PNG pixelisés de `assets/`, dessinés sans lissage par `SX.photo`), `fired` et `still`.
- `text.js` : texte vectoriel (`SX.text`, polices `sans`, `math`, `code`) ; `overlay.js` : `caption`, `fade`, `photo`, `rain` ; `formules.js` : formules, matrice, terminal.
- `copy.js` : tous les textes affichés ; un test vérifie qu'ils tiennent en largeur.
- `audio.js` : Web Audio, musiques originales (`SX.tracks`, notation `Note:temps`), piste de chaque plan (`SX.musicFor`), tempo qui accélère (`bpmEnd`, `SX.bpmAt`) et bruitages synthétisés (`sfx(nom, k)`).
- `tools/preview.js` est un canevas logiciel minimal : il ignore `translate`, `scale`, `rotate` et `ellipse`, remplace les dégradés par leur couleur moyenne et dessine le texte avec une police bitmap sans unicode (les « ? » des aperçus n'existent pas dans le navigateur).
