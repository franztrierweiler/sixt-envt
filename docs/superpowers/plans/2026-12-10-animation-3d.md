# Animation « Sixtine » en 3D — plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refaire le rendu du film en 3D à facettes, en pleine définition, sur 60 s, selon le découpage de la conception.

**Architecture:** On garde le repère logique 320×180 (`SX.W`, `SX.H`) et le principe des scènes sans état `draw(g, local, api)`. Seule la définition du canevas monte (taille d'affichage × `devicePixelRatio`, plafonnée à 1920×1080) : polygones, textes vectoriels et photos deviennent nets, puisque plus rien ne se dessine pixel par pixel. Le moteur 3D de cam-anim (`poly3d.js`) est porté dans l'espace de noms `SX`. Chaque plan vit dans son propre fichier `src/scenes/NN-id.js`.

**Tech Stack:** JavaScript sans dépendance (Canvas 2D, Web Audio), Node 24 (`node --test`), Python 3.13 + Pillow (outils).

**Spec:** `docs/superpowers/specs/2026-12-10-animation-3d-design.md`

## Global Constraints

- Durée totale : 60 s ; test : `57 ≤ total ≤ 63`.
- Durées des plans : intégrale 6 s, Janson 7 s, travail 9 s, concours 3/2 6 s, 5/2 5 s, carte 8 s, vélo 6 s, ENVT 9 s, fin 4 s.
- Rien ne démarre sans un clic, un toucher ou Entrée.
- Ne jamais lancer de navigateur, même headless : vérification par `node --test test/*.test.js` et `tools/preview.js`.
- `pics/` hors git. `assets/` ne contient que des images de Sixtine seule ou avec un animal, et des animaux.
- Aucune personne autre que Sixtine reconnaissable : silhouettes génériques (`SX.M.person`).
- Sixtine 3D est stylisée : silhouette, cheveux longs châtain foncé, tenues, sans traits du visage ni texture photo.
- Plafond : 2 500 faces dessinées par image, sur tout le film.
- Canevas plafonné à 1920×1080 pixels réels.
- Aucune bibliothèque externe, aucune étape de build : `index.html` liste les `<script>` dans l'ordre.
- Aucun logo ni aucune marque.
- Textes affichés dans `src/copy.js` uniquement.

## Review Focus

1. Téléphone en portrait (390×844, dpr 3) : la scène reste entière, en bandes noires, et le canevas ne dépasse pas 1920×1080 → test `fit` en tâche 1.
2. Rotation ou redimensionnement pendant le film : l'échelle se recalcule à chaque image → test `fit` en tâche 1 (deux appels successifs).
3. Image d'`assets/` qui ne se charge pas : la scène se dessine quand même, sans la photo → test « image cassée » en tâche 1.
4. REJOUER après la fin : les bruitages ponctuels rejouent et les particules repartent de zéro → test `SX.resetRun` en tâche 1.
5. Onglet masqué puis rouvert : pas de saut de plusieurs secondes → test `SX.clampDt(5) === 0.1` en tâche 1.

---

### Task 1: Pleine définition, texte vectoriel, photos nettes

**Files:**
- Modify: `src/core.js`, `src/main.js`, `src/sprites.js` (fonction `photo`), `index.html`, `tools/preview.js`, `tools/preview_assets.py`, `test/film.test.js`
- Create: `src/text.js` (remplace `src/pixel.js` dans `index.html`), `tools/bitfont.js` (déplacement de la table de glyphes de `src/pixel.js`, pour les aperçus), `tools/crops.py` (remplace `tools/pixelize.py`)
- Delete: `src/pixel.js`, `tools/pixelize.py`, `assets/*.png` sauf `logo-chat.svg`

**Interfaces:**
- Produces:
  - `SX.fit(vw, vh, dpr) → { cssW, cssH, left, top, cw, ch }` (core.js) : rapport 16:9 conservé, `cw ≤ 1920`, `ch ≤ 1080`.
  - `SX.text(g, str, x, y, o)` : même signature qu'avant (`o.scale`, `o.align`, `o.color`, `o.shadow`) ; taille de police `8 * scale` unités ; `y` = haut du texte (`textBaseline = 'top'`) ; police `bold … "Segoe UI", Roboto, Helvetica, Arial, sans-serif`, ou `o.font = 'math'` (`"Cambria Math", "STIX Two Math", serif`, italique) ou `'code'` (`Consolas, "DejaVu Sans Mono", monospace`).
  - `SX.textWidth(str, scale)` : estimation conservatrice inchangée (`(longueur × 6 − 1) × scale`).
  - `SX.resetRun(api)` : vide `api.fired` et les particules.
  - `SX.photo(g, img, x, y, o)` : `o.w` = largeur affichée en unités (hauteur au prorata) ; ne dessine rien si `!img || !img.naturalWidth`.
  - `assets/{portrait,oraux,tp,nash}.jpg` : recadrages nets, largeur 480 px, qualité JPEG 85 (mêmes boîtes que `CROPS` de `tools/pixelize.py`).

- [ ] **Step 1: Écrire les tests**
  - `fit(390, 844, 3)` : `cw ≤ 1920`, `ch ≤ 1080`, `cssW ≤ 390`, `cssH === cssW * 9 / 16`.
  - `fit(1920, 1080, 2)` : `cw === 1920`, `ch === 1080`.
  - Deux appels successifs, `fit(800, 600, 1)` puis `fit(600, 800, 1)` : la seconde réponse ne dépend que de ses propres arguments.
  - `SX.clampDt(5) === 0.1`.
  - `SX.resetRun(api)` vide `api.fired` et appelle `api.particles.clear()`.
  - Toutes les scènes se dessinent avec `img = { naturalWidth: 0 }` sans exception.
  - Chaque fichier `assets/{portrait,oraux,tp,nash}.jpg` existe.
  - Le test existant « caractères de la police » ne garde que la vérification de longueur (la police vectorielle couvre tous les caractères).
- [ ] **Step 2: Lancer `node --test test/*.test.js`** — attendu : échecs sur `fit`, `resetRun` et les `.jpg`.
- [ ] **Step 3: Implémenter**
  - `main.js` : à chaque `resize`, `cv.width`/`cv.height` = `fit(...).cw/ch` ; `SC = cv.width / SX.W` recalculé dans `draw` ; `imageSmoothingEnabled = true`.
  - Le vignettage, le grain et l'écran titre sont gardés.
  - `crops.py` reprend `CROPS` sans pixellisation ni réduction de couleurs (`gray_world(0.35)` gardé pour le portrait).
- [ ] **Step 4: Porter `tools/preview.js`**
  - Canevas logiciel 640×360 : `setTransform(a, …)` applique l'échelle `a / 2`.
  - `fill` en règle **non nulle** (le moteur 3D regroupe des faces superposées dans un seul tracé).
  - `fillText` dessine avec `tools/bitfont.js` à la taille demandée ; `measureText` renvoie `{ width: len × 0.6 × taille }`.
  - `preview_assets.py` lit aussi les `.jpg`.
- [ ] **Step 5: Lancer `node --test test/*.test.js`** — attendu : tout passe. Puis lancer `python tools/crops.py`, `python tools/preview_assets.py`, `node tools/preview.js build/shots 2 10 30` et `python tools/preview_assets.py --sheet build/shots`, et lire la planche : textes lisses, photos nettes.
- [ ] **Step 6: Commit** — `feat: pleine définition, texte vectoriel, photos nettes`

### Task 2: Moteur 3D et budget de faces

**Files:**
- Create: `src/poly3d.js` (copie de `../cam-anim/src/poly3d.js`, `CAM` → `SX`), `test/poly3d.test.js`
- Modify: `index.html`, `test/film.test.js`

**Interfaces:**
- Produces:
  - `SX.P3 = { camera, project, box, prism, merge, transform, render }`, avec les signatures de cam-anim.
  - En plus :
    - `cyl(cx, cz, r0, r1, y0, y1, c, n = 10)` : tronc de cône vertical fermé (copie de `cyl` dans `franz()`).
    - `sphere([x, y, z], r, c, n = 8)` : sphère à `n` méridiens et `n / 2` parallèles, faces avec `ci` = centre.
  - `SX.facesDrawn` : compteur cumulé par `render`.

- [ ] **Step 1: Écrire les tests**
  - `project` d'un point devant la caméra tombe dans l'écran ; un point derrière renvoie `null`.
  - `box` donne 6 faces et 9 sommets.
  - `sphere(…, 8)` donne 32 faces.
  - `render` d'un cube vu de face dessine 1 à 3 faces.
  - Dans `film.test.js`, nouveau test « budget » : pour `t` de 0 au total par pas de 0,1 s, remettre `SX.facesDrawn = 0`, dessiner, puis vérifier `SX.facesDrawn ≤ 2500`.
- [ ] **Step 2: Lancer les tests** — attendu : échec, `SX.P3` indéfini.
- [ ] **Step 3: Copier `poly3d.js`** et ajouter `cyl` et `sphere`.
- [ ] **Step 4: Lancer les tests** — attendu : tout passe.
- [ ] **Step 5: Commit** — `feat: moteur 3D à facettes porté de cam-anim`

### Task 3: Modèles 3D — Sixtine, Bridget, Bébé-chat, Nash

**Files:**
- Create: `src/models.js`, `test/models.test.js`
- Modify: `index.html`

**Interfaces:**
- Consumes: `SX.P3` (tâche 2).
- Produces : tous les modèles ont les pieds en `y = 0`, regardent vers `+z`, et ont 1 unité = 1 m.
  - `SX.M.sixtine({ outfit, walk, sit, pedal, holdShirt })`
    - `outfit` ∈ `'chemise' | 'sweat' | 'noir' | 'combi'`.
    - `walk` et `pedal` : phase en radians.
    - Taille 1,65 m.
    - Cheveux `#3a2216` / `#5c3926`, mèches longues jusqu'aux omoplates, sans traits du visage.
    - Tenues :
      - chemise : `#f4f4f0` + jean large `#47648f` + baskets `#ffffff` ;
      - sweat : `#8d929b` ;
      - noir : `#1d1b20` ;
      - combi : `#2d3b54`, avec gant `#e0812c` à la main droite.
  - `SX.M.cat(who, { sit, tail })` : `who` ∈ `'bridget' | 'bebe'`, couleurs de `SX.catPal` (sprites.js), hauteur assise 0,3 m.
  - `SX.M.nash({ run, wag })` : fauve `#c9a16b`, museau `#1e1a18`, collier `#d23a3a`, hauteur au garrot 0,6 m.
  - `SX.M.person(seed, { h, body, print, sit })` : silhouette générique, peau et cheveux tirés par `SX.hash(seed)`, sans visage.

- [ ] **Step 1: Écrire les tests**
  - Pour chaque modèle, hauteur de la boîte englobante (Sixtine `1,55–1,75` ; chatte assise `0,25–0,35` ; Nash `0,55–0,75`).
  - Nombre de faces : Sixtine ≤ 400, chatte ≤ 150, Nash ≤ 200, personne ≤ 60.
  - `outfit: 'combi'` contient une face `#2d3b54` et aucune `#f4f4f0`.
  - `SX.M.person(3)` et `SX.M.person(3)` ont les mêmes couleurs ; `person(3)` et `person(4)` en diffèrent.
- [ ] **Step 2: Lancer les tests** — attendu : échec.
- [ ] **Step 3: Implémenter**, sur le modèle de `franz()` (`../cam-anim/src/models.js`) : cylindres à 10 pans pour les membres, `sphere` pour les têtes, prismes pour les cheveux et les oreilles.
- [ ] **Step 4: Lancer les tests** — attendu : tout passe. Aperçu de contrôle : une scène de test temporaire, non commitée, qui fait tourner les quatre modèles.
- [ ] **Step 5: Commit** — `feat: modèles 3D de Sixtine, des chattes et de Nash`

### Task 4: Plan Janson en 3D (7 s) — **point d'arrêt**

**Files:**
- Create: `src/scenes/02-janson.js`, `src/overlay.js` (déplacement de `caption`, `fade`, `frac`, `photo` hors de `sprites.js`)
- Modify: `src/scenes.js` (devient `src/scenes/registry.js` : `SX.defineScene(scene)` et `SX.scenes` triées par `order`), `index.html`, `test/film.test.js`

**Interfaces:**
- Consumes: `SX.P3`, `SX.M.sixtine`, `SX.M.cat`, `SX.caption`, `SX.fade`.
- Produces:
  - `SX.defineScene({ id, order, duration, draw })` : chaque plan s'enregistre ainsi.
  - Tant qu'un plan n'est pas refait, son ancienne version 2D reste enregistrée avec son ordre (1 intégrale, 2 janson, 3 travail, 4 concours3, 5 cinqDemis, 6 carte, 7 vélo, 8 envt, 9 fin).

- [ ] **Step 1: Écrire le test** : `SX.scenes.map((s) => s.id)` vaut, dans l'ordre, `['integrale', 'janson', 'agro', 'travail', 'carte', 'velo', 'envt', 'fin']` pendant la transition, puis `janson.duration === 7`.
- [ ] **Step 2: Lancer le test** — attendu : échec.
- [ ] **Step 3: Implémenter le plan.**
  - **Décor** : rue en perspective ; façade de pierre en pavés, joints en bandes ; porte cintrée (prisme en demi-cercle à 12 segments) en bois `#8a5a2e` avec imposte vitrée `#9fb0b8` ; bandeau `#4a2f18` portant JANSON DE SAILLY en texte 2D, projeté par `P3.project` au centre du bandeau ; grille de barreaux fins `#16161a`, au plus 40 barreaux.
  - **Action** : Sixtine en `chemise` marche de gauche à droite (`walk = local * 7`), suivie des deux chattes ; elle passe la grille vers 5 s.
  - **Caméra** : travelling latéral de `[−6, 1.6, 7]` à `[0, 1.4, 4.5]`, visée sur Sixtine.
  - **Le reste** : mots COLLES, DS, TP, RÉVISIONS en 2D au-dessus de sa tête (`SX.copy.prepaMots`), et légende `SX.copy.janson`.
- [ ] **Step 4: Vérifier** : tests (dont le budget de 2 500 faces) et aperçus à 0,5 s, 3 s, 6 s de la scène.
- [ ] **Step 5: Commit** — `feat: plan Janson en 3D`
- [ ] **Step 6: POINT D'ARRÊT** : demander à l'utilisateur d'ouvrir `index.html` sur son téléphone (ou `?t=` de la scène) et de dire si le plan est fluide. S'il saccade, réduire le plafond de faces et la définition avant de continuer. Ne pas lancer de navigateur soi-même.

### Task 5: Formules et chambre d'étude — plans travail (9 s) et 5/2 (5 s)

**Files:**
- Create: `src/formules.js`, `src/scenes/03-travail.js`, `src/scenes/05-cinq-demis.js`, `test/formules.test.js`
- Modify: `src/copy.js` (listes de formules et code Python, mot pour mot depuis la conception), `index.html`

**Interfaces:**
- Produces:
  - `SX.copy.formules` : tableau de `{ txt, kind }`, avec `kind ∈ 'maths' | 'algebre' | 'physique' | 'chimie' | 'bio'`. Le contenu est exactement la liste « Formules qui jaillissent » de la conception.
  - `SX.copy.python` : les 7 lignes de code de la conception.
  - `SX.KIND_COLOR` : maths `#7fd6ff`, algèbre `#b69cff`, physique `#ffd34e`, chimie `#7cf0a0`, bio `#ff9fb8`.
  - `SX.drawFormulas(g, local, [x, y], rate)` : formule `i` émise à `i / rate` s ; elle monte de 60 unités en 2,5 s avec une légère rotation, et son opacité passe de 1 à 0. Aucun état : tout dépend de `local`.
  - `SX.drawMatrix(g, x, y, p)` : matrice 3×3 entre crochets ; les coefficients hors diagonale tendent vers 0 quand `p` va de 0 à 1.
  - `SX.drawTerminal(g, x, y, local)` : fenêtre qui tape `SX.copy.python` à 30 caractères/s, puis trace une courbe d'Euler.
  - `SX.M.dna(turn)`, `SX.M.molecule(turn)` (dans models.js) : double hélice et glucose en boules et bâtonnets.

- [ ] **Step 1: Écrire les tests**
  - Les cinq `kind` sont présents, et `chimie` compte au moins 6 entrées.
  - À `local = 0`, aucune formule n'est visible ; à `local = 3` avec `rate = 2`, au moins 4 le sont.
  - `drawMatrix(…, 1)` affiche des 0 hors diagonale (contexte espion qui relève les `fillText`).
  - `drawTerminal(…, 99)` a tapé `vp = np.linalg.eig(A)`.
  - `travail.duration === 9`, `cinqDemis.duration === 5`.
- [ ] **Step 2: Lancer les tests** — attendu : échec.
- [ ] **Step 3: Implémenter les deux plans.**
  - **Décor** : chambre de nuit en 3D (bureau, lampe émissive, fenêtre, pile de livres qui monte, chattes sur le bureau) ; Sixtine `sit` ; caméra en lent arc de cercle.
  - **Plan travail** : formules émises au-dessus de la tête, avec `rate` qui passe de 1 à 3 ; matrice de 3 à 5 s ; terminal de 5 à 8 s ; ADN et molécule de part et d'autre.
  - **Plan 5/2** : même décor ; la fenêtre passe des feuilles d'automne à la neige puis aux fleurs ; `rate = 4` ; légende `SX.copy.travail`.
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: plans d'étude en 3D, formules et terminal Python`

### Task 6: Plans intégrale (6 s) et concours 3/2 (6 s)

**Files:**
- Create: `src/scenes/01-integrale.js`, `src/scenes/04-concours3.js`
- Modify: `index.html`, `test/film.test.js`

**Interfaces:**
- Consumes: `SX.P3`, `SX.M.sixtine`, `SX.M.cat`, `SX.photo`, `SX.frac`, textes `SX.copy.integrale`, `oraux`, `concours3`, `resultat`, `admise`, `nonMerci`.

- [ ] **Step 1: Écrire les tests**
  - `integrale.duration === 6` et `agro.duration === 6`.
  - À `local = 5,5` de l'intégrale, le texte `5` est dessiné (contexte espion).
- [ ] **Step 2: Lancer les tests** — attendu : échec.
- [ ] **Step 3: Implémenter.**
  - **Intégrale** : salle de classe en 3D (tableau, cadre de bois, bureau) ; la caméra avance vers le tableau. Les formules sont tracées en 2D, projetées sur le plan du tableau par `P3.project` de ses 4 coins (transformation affine). Le déroulé (bornes 1,2 → 2,3, 3/2 → 5/2, `x` → patte) reprend la première version, à l'échelle 6/5.
  - **Concours 3/2** : salle d'examen ; la photo des oraux, nette, dans un cadre 3D (coins projetés) ; feuille AGRO tamponnée ADMISE en 2D ; Sixtine en `sweat` avec sa bulle ; la feuille s'envole ; 3/2 → 5/2.
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: plans intégrale et concours 3/2 en 3D`

### Task 7: Plan carte de France en relief (8 s)

**Files:**
- Create: `src/scenes/06-carte.js`
- Modify: `index.html`, `test/film.test.js`

**Interfaces:**
- Consumes: `SX.FRANCE`, `SX.CORSE`, `SX.copy.ecoles`, `quatreSurQuatre`, `toulouse`, `classement`, `rang` (« Classée 150e de France sur 1 800 ! », affiché en grand de 0 à 1 s, avant les écoles).
- Produces: `SX.lonlat(lon, lat) → [x, 0, z]`, en mètres de scène, avec 1° de latitude = 1 unité et une longitude corrigée de cos 46,5°.

- [ ] **Step 1: Écrire le test** : `carte.duration === 8` ; `SX.lonlat(1.44, 43.6)` est au sud-ouest de `SX.lonlat(2.43, 48.8)`.
- [ ] **Step 2: Lancer le test** — attendu : échec.
- [ ] **Step 3: Implémenter.**
  - **Carte** : France extrudée de 0,15 (`prism` du contour sur le plan xz) sur une mer animée.
  - **Écoles** : pour chacune, un pilier lumineux émissif s'élève à son instant (0,8 s, 1,6 s, 2,4 s, 3,2 s) avec son étiquette 2D projetée.
  - **Aiguille** : aiguille 3D et fil rouge (polyligne projetée) qui se plantent sur Toulouse à 5 s.
  - **Caméra** : survol en orbite haute, puis plongée vers Toulouse de 5,5 à 8 s.
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: carte de France en relief`

### Task 8: Plan vélo à Toulouse (6 s)

**Files:**
- Create: `src/scenes/07-velo.js`
- Modify: `src/models.js` (`SX.M.bike(wheelRot)` : cadre `#2f7d8c`, panier `#b07a3c`), `index.html`, `test/models.test.js`, `test/film.test.js`

- [ ] **Step 1: Écrire les tests** : `SX.M.bike(0)` fait ≤ 250 faces ; `velo.duration === 6`.
- [ ] **Step 2: Lancer les tests** — attendu : échec.
- [ ] **Step 3: Implémenter.**
  - **Décor** : quai le long de la Garonne (eau animée) ; façades de brique rose `#d07a5e` en pavés avec fenêtres ; Pont-Neuf à arches en arrière-plan. Les façades se répètent en boucle, au plus 12 à la fois.
  - **Personnages** : Sixtine en `chemise` avec `pedal = local * 9`, et les deux chattes dans le panier.
  - **Caméra** : de côté, à l'épaule, légèrement derrière ; sonnette à 1 s ; légende `SX.copy.velo`.
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: plan vélo en 3D`

### Task 9: Plan ENVT (9 s)

**Files:**
- Create: `src/scenes/08-envt.js`
- Modify: `src/models.js` (`SX.M.cow(turn)` : blanche `#f2ece2`, taches `#5a4636` ; tête qui se retourne quand `turn` va de 0 à 1), `index.html`, `test/models.test.js`, `test/film.test.js`

- [ ] **Step 1: Écrire les tests** : `SX.M.cow(0)` fait ≤ 200 faces ; `envt.duration === 9`.
- [ ] **Step 2: Lancer les tests** — attendu : échec.
- [ ] **Step 3: Implémenter les trois temps.**
  - **0–3 s, amphi** : gradins en bois clair, au plus 40 `person` (dont les deux tiers en simples boîtes au-delà de 12 m), horloge ; Sixtine en `noir`, assise au premier rang à droite ; la caméra descend les gradins ; légende `SX.copy.rentree`.
  - **3–6 s, élevage** : stalle métallique, vache, Sixtine en `combi` ; la vache se retourne vers 4 s (`moo`). Puis Nash court après une balle rouge (`woof`). Les photos `tp` et `nash`, nettes, sont posées en cadres dans le décor.
  - **6–9 s, intégration** : façade à lames blanches ; 15 `person` debout en tenue de soirée et 13 assis en t-shirt `print` ; Sixtine 10e du premier rang en `noir`, `holdShirt` ; confettis ; légende `SX.copy.famille`.
- [ ] **Step 4: Vérifier** : tests (budget de 2 500 faces compris) et aperçus.
- [ ] **Step 5: Commit** — `feat: plan ENVT en 3D`

### Task 10: Fin (4 s), durée totale et documentation

**Files:**
- Create: `src/scenes/09-fin.js`
- Modify: `test/film.test.js`, `README.md`, `CLAUDE.md`, `index.html`
- Delete: l'ancien code 2D restant dans `src/sprites.js` (cartes de sprites, `drawSixtine`, `drawCat`, `drawNash`, `drawCow`, `drawPerson`, `drawBike`), une fois qu'il n'est plus appelé

- [ ] **Step 1: Écrire les tests**
  - Durée totale entre 57 et 63 s.
  - Les ids, dans l'ordre, valent `['integrale', 'janson', 'travail', 'agro', 'cinqDemis', 'carte', 'velo', 'envt', 'fin']`.
  - Aucun fichier de `src/` n'appelle `drawSixtine`.
- [ ] **Step 2: Lancer les tests** — attendu : échec.
- [ ] **Step 3: Implémenter la fin.**
  - **Portrait** : net dans un cadre doré 3D, qui tourne doucement.
  - **Animaux** : les deux chattes et Nash au pied du cadre.
  - **Textes** : `SX.copy.bravo`, `docteure`, `signature` ; cœurs en particules.
  - **Écran titre** (main.js) : les modèles 3D des chattes remplacent leurs sprites.
- [ ] **Step 4: Mettre à jour la documentation** : la section Architecture de `CLAUDE.md` et le tableau de `README.md` (scènes dans `src/scenes/`, `crops.py`, repère 320×180 en pleine définition).
- [ ] **Step 5: Vérifier** : `node --test test/*.test.js` (tout passe), puis aperçus d'une image toutes les 4 s sur tout le film.
- [ ] **Step 6: Commit** — `feat: fin en 3D, film de 60 s`
