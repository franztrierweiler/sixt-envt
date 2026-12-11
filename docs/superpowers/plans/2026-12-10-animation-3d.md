# Animation « Sixtine » en 3D — plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refaire le rendu du film en 3D à facettes, en pleine définition, sur 80 s environ, selon le découpage de la conception (révisé le 2026-12-10 : trois rentrées, cour d'honneur, carte à coches, Toulouse et ses avions, photos pixelisées). Les tâches 1 à 4 sont faites ; les tâches 5 à 13 remplacent les anciennes tâches 5 à 10.

**Architecture:** On garde le repère logique 320×180 (`SX.W`, `SX.H`) et le principe des scènes sans état `draw(g, local, api)`. Seule la définition du canevas monte (taille d'affichage × `devicePixelRatio`, plafonnée à 1920×1080) : polygones, textes vectoriels et photos deviennent nets, puisque plus rien ne se dessine pixel par pixel. Le moteur 3D de cam-anim (`poly3d.js`) est porté dans l'espace de noms `SX`. Chaque plan vit dans son propre fichier `src/scenes/NN-id.js`.

**Tech Stack:** JavaScript sans dépendance (Canvas 2D, Web Audio), Node 24 (`node --test`), Python 3.13 + Pillow (outils).

**Spec:** `docs/superpowers/specs/2026-12-10-animation-3d-design.md`

## Global Constraints

- Durée totale : 87 s ; test : `84 ≤ total ≤ 90`.
- Ids et durées, dans l'ordre : `janson` 10, `courSup` 8, `rentree24` 7, `integrale32` 4, `speNuit` 7, `agro` 6, `matrice` 4, `rentree25` 7, `integrale52` 4, `carte` 10, `toulouse` 7, `envt` 9, `fin` 4.
- Le film démarre directement (travelling sur les toits de Paris) ; le son démarre au premier clic, toucher ou Entrée, signalé par un bandeau « 🔊 Touchez pour le son ».
- Ne jamais lancer de navigateur, même headless : vérification par `node --test test/*.test.js` et `tools/preview.js`.
- `pics/` hors git. `assets/` ne contient que des images de Sixtine seule ou avec un animal, et des animaux.
- Aucune personne autre que Sixtine reconnaissable : silhouettes génériques (`SX.M.person`).
- Sixtine 3D est stylisée : silhouette, cheveux longs châtain foncé, tenues, sans traits du visage ni texture photo.
- Plafond : 2 500 faces dessinées par image, sur tout le film.
- Canevas plafonné à 1920×1080 pixels réels.
- Aucune bibliothèque externe, aucune étape de build : `index.html` liste les `<script>` dans l'ordre.
- Aucun logo ni aucune marque, sauf le logo de l'ENVT redessiné en pixels (demande de l'utilisateur). Avions sans nom ni logo. Musique originale.
- Pas de photo directe : `assets/*.png` sont des pixelisations (≈ 48 px de large, palette réduite) affichées sans lissage.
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

### Task 5: Janson enrichi, prise de confiance, rentrée 2023

**Files:**
- Create: `src/scenes/janson-decor.js` (décor et action communs aux trois rentrées)
- Modify: `src/scenes/02-janson.js` (devient `src/scenes/01-janson.js`, `order: 1`), `src/models.js` (option `conf`), `src/copy.js`, `index.html`, `test/models.test.js`, `test/film.test.js`

**Interfaces:**
- Produces:
  - `SX.M.sixtine({ …, conf })`, `conf ∈ [0, 1]` (défaut 1) : tête inclinée en avant de `0.35 * (1 − conf)` rad, épaules avancées, amplitude du pas `0.5 + 0.5 * conf`.
  - `SX.janson(g, t, api, o)` avec `o = { year, caption, conf, cats, signs, drummer, beast }` : dessine la rue, la façade, Sixtine et `o.cats` chats ; renvoie la caméra.
  - `SX.copy.rentrees = { 2023: 'Septembre 2023 : entrée en sup', 2024: 'Septembre 2024 : entrée en spé', 2025: 'Septembre 2025 : la 5/2' }`.
- Façade enrichie : bossages au rez-de-chaussée, fenêtres à encadrement mouluré et balconnets en fer, corniche à modillons, toit mansardé en zinc `#7d8a96` avec lucarnes et cheminées, deux lampadaires à globes, deux arbres d'alignement, drapeau tricolore ; au plus 1 400 faces pour le décor.

- [ ] **Step 1: Tests** : la tête de `sixtine({ conf: 0 })` est plus en avant (z max de la tête) que celle de `sixtine({ conf: 1 })` ; `janson.duration === 7` et `janson` est le premier plan ; le décor de Janson fait ≤ 1 400 faces.
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter** : extraire le décor et l'action dans `SX.janson` ; rentrée 2023 avec `conf: 0.15`, `cats: 2` (Bridget, Bébé-chat), légende `SX.copy.rentrees[2023]` et l'année en grand.
- [ ] **Step 4: Vérifier** : tests et aperçus (0,5 s, 3 s, 6 s).
- [ ] **Step 5: Commit** — `feat: façade de Janson enrichie, rentrée 2023`

### Task 6: Rentrées 2024 et 2025, musique par plan

**Files:**
- Create: `src/scenes/03-rentree24.js`, `src/scenes/07-rentree25.js`, `test/audio.test.js`
- Modify: `src/models.js` (`SX.M.drums()`, `SX.M.sign()`), `src/audio.js`, `src/main.js`, `src/copy.js`, `index.html`, `test/film.test.js`

**Interfaces:**
- Produces:
  - `SX.M.cat(who, { tail, pose })` : `who` accepte aussi un entier (chat générique, robe tirée de `SX.hash`) ; `pose ∈ 'sit' | 'stand' | 'paws'` (debout, pattes levées).
  - `SX.M.drums()` : grosse caisse, caisse claire, cymbale, ≤ 120 faces.
  - `SX.copy.pancartes = ['Allez Sixtine !', 'Go véto !', 'Miaou !']`, `SX.copy.bete = 'Mode bête à concours : activé'`.
  - `SX.tracks` : `doux` (sup), `rock` (spé, batterie pleine), `electro` (`bpm: 110`, `bpmEnd: 140`, basse en octaves, charleston à chaque croche), `lumiere` (Toulouse, ENVT, fin). Musique originale, sans reprendre de morceau existant.
  - `SX.musicFor(id)` : `janson`, `courSup` → `doux` ; `rentree24` à `agro` → `rock` ; `rentree25` à `carte` → `electro` ; ensuite `lumiere`.
  - `SX.bpmAt(track, elapsed, span)` : tempo linéaire de `bpm` à `bpmEnd` sur `span` s (constant si pas de `bpmEnd`).
  - `main.js` change de piste quand `SX.musicFor` du plan courant change.
- Rentrée 2024 : `conf: 0.55`, 10 chats dont 3 en `paws` avec pancartes, un chat à la batterie (baguettes animées), `cue` de la piste `rock`.
- Rentrée 2025 : `conf: 1`, 25 chats (les plus lointains simplifiés), un chat fait un **riff de guitare** (`SX.M.guitar()`, ≤ 60 faces ; sfx `riff`, guitare saturée originale) ; Sixtine `beast` : bandeau `#c0392b`, aura dorée (anneaux 2D projetés), traînées de vitesse, formules en rafale ; légende `SX.copy.bete`.

- [ ] **Step 1: Tests** : `SX.musicFor('rentree24') === 'rock'`, `SX.musicFor('carte') === 'electro'`, `SX.musicFor('envt') === 'lumiere'` ; `SX.bpmAt(SX.tracks.electro, 0, 20) === 110` et `SX.bpmAt(SX.tracks.electro, 20, 20) === 140` ; `drums()` ≤ 120 faces ; budget de 2 500 faces tenu à la rentrée 2025.
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter** les deux plans, les pistes et le changement de piste.
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: rentrées 2024 et 2025, chats supporters, musique par année`

### Task 6 bis: Ouverture sur les toits, démarrage direct, plan des chats DJ

**Files:**
- Create: `src/scenes/haussmann.js` (`SX.M.haussmann(w, d, o)` : immeuble de 6 niveaux, pierre `#ece2cf`, balcons filants en fer aux 2e et 5e, fenêtres à frontons, corniche, comble en zinc `#8a96a2` à lucarnes, souches de cheminées à mitrons orange), `src/scenes/06b-matrice.js`
- Modify: `src/scenes/janson-decor.js` (0–3 s : travelling au-dessus des toits jusqu'à la bouche du RER ; rentrée 2023 à 13 s), `src/main.js` (plus d'écran titre : lecture immédiate, son au premier geste, bandeau), `src/models.js` (`SX.M.djCat(helmet)`, `SX.M.mixer()`), `src/copy.js` (`matrice: 'Faisons entrer Sixtine dans la matrice de la 5/2'`, `son: '🔊 Touchez pour le son'`), `test/film.test.js`, `test/core.test.js`

- [ ] **Step 1: Tests** : le premier plan démarre sans geste (`SX.autoStart === true`, et `main.js` ne contient plus l'attente de LANCER) ; `matrice.duration === 4` et il précède `rentree25` ; `djCat('argent')` ≤ 250 faces ; `haussmann(20, 12)` ≤ 400 faces.
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter.** Plan `matrice` : fond noir, caméra basse regardant vers le haut, deux chats debout immobiles bras croisés derrière une table de mixage (platines, potentiomètres lumineux), casques inspirés du duo électro (argent ; or à visière noire), aucune inscription ni logo ; phrase `SX.copy.matrice` en haut.
- [ ] **Step 3 bis: Plan `toits` (fait en 2f56c63, à reprendre)** : survol à 15 m au-dessus des toits (≈ 38 m d'altitude, test `cam.pos[1] >= 37` sur la première moitié du plan), assez haut pour voir une étendue de toits de Paris ; tour Eiffel dans le brouillard (silhouette estompée, voile de brume devant), qui scintille (points lumineux aléatoires, fixés par `SX.hash` et le temps) ; descente vers la rue seulement à la fin.
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: ouverture sur les toits de Paris, démarrage direct, chats DJ`

### Task 7: Cour d'honneur et formules — plans courSup (8 s) et speNuit (7 s)

**Files:**
- Create: `src/formules.js`, `src/scenes/02-cour-sup.js`, `src/scenes/05-spe-nuit.js`, `src/scenes/cour-decor.js`, `test/formules.test.js`
- Modify: `src/copy.js`, `src/models.js` (`SX.M.dna`, `SX.M.molecule`), `index.html`

**Interfaces:**
- Produces : `SX.copy.formules`, `SX.copy.python`, `SX.KIND_COLOR`, `SX.drawFormulas`, `SX.drawMatrix`, `SX.drawTerminal`, `SX.M.dna(turn)`, `SX.M.molecule(turn)` — mêmes définitions que l'ancienne tâche 5 (couleurs : maths `#7fd6ff`, algèbre `#b69cff`, physique `#ffd34e`, chimie `#7cf0a0`, bio `#ff9fb8` ; formule `i` émise à `i / rate` s, monte de 60 unités en 2,5 s ; terminal à 30 caractères/s).
  - `SX.cour(g, t, o)` avec `o = { season, night, litWindows }` : cour d'honneur d'après les photos de Wikimedia Commons (référence seulement) — trois façades en pierre `#d9c9a8` de trois étages, toit mansardé en zinc avec lucarnes et cheminées, rez-de-chaussée à portes-fenêtres cintrées et balustrade, pelouses carrées, allées de gravier `#d8cfbf`, buis en boule, bassin et jet d'eau, deux magnolias, lampadaires à globes, bancs verts. `season ∈ [0, 4)` : 0 automne (feuilles rousses), 1 hiver (neige), 2 printemps (magnolias en fleur), 3 été. `night ∈ [0, 1]` : ciel et lumière ; `litWindows ∈ [0, 1]` : part des fenêtres allumées (`#ffd98a`), éteintes dans un ordre fixe tiré de `SX.hash`.
- courSup : `season` de 0 à 3 sur 8 s, `night` monte en fin de plan, Sixtine à une fenêtre allumée, formules `rate` 1 → 2.
- speNuit : `night: 1`, fenêtres allumées jusqu'à la fin (une seule reste allumée, la sienne) ; formules `rate` 2 → 3, matrice (1–3 s), terminal (3–6 s), ADN et molécule.

- [ ] **Step 1: Tests** : les cinq `kind`, `chimie` ≥ 6 entrées ; formules visibles (0 à `local = 0`, ≥ 4 à `local = 3`, `rate = 2`) ; `drawMatrix(…, 1)` affiche des 0 hors diagonale ; `drawTerminal(…, 99)` a tapé `vp = np.linalg.eig(A)` ; `courSup.duration === 8`, `speNuit.duration === 7` ; à `litWindows: 0.5`, la moitié des fenêtres (± 1) est dessinée en `#ffd98a` (contexte espion).
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter.**
- [ ] **Step 4: Vérifier** : tests et aperçus aux quatre saisons et de nuit.
- [ ] **Step 5: Commit** — `feat: cour d'honneur aux saisons, formules qui jaillissent`

### Task 8: Intégrales (2 × 4 s) et concours 3/2 (6 s)

**Files:**
- Create: `src/scenes/04-integrale32.js`, `src/scenes/08-integrale52.js`, `src/scenes/06-agro.js`, `src/scenes/tableau.js` (salle et tableau communs)
- Modify: `src/copy.js`, `index.html`, `test/film.test.js`

- [ ] **Step 1: Tests** : `integrale32.duration === 4`, `integrale52.duration === 4`, `agro.duration === 6` ; à `local = 3,5` de `integrale52`, le texte `5` est dessiné (contexte espion).
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter** : tableau 3D, formules projetées sur ses 4 coins ; `integrale32` : `3/2 = ∫₁² x dx` et sa légende ; `integrale52` : bornes 1,2 → 2,3, 3/2 → 5/2, `x` → patte, légende « vise VÉTO ». `agro` : comme l'ancienne tâche 6, photo des oraux pixelisée (tâche 9).
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: intégrales du 3/2 et du 5/2, concours 3/2`

### Task 9: Photos pixelisées rigolotes

**Files:**
- Modify: `tools/crops.py` (redevient une pixelisation), `src/overlay.js` (`SX.photo`), `src/main.js` (chargement `.png`), `test/core.test.js`
- Delete: `assets/*.jpg`

**Interfaces:**
- `assets/{portrait,oraux,tp,nash}.png` : recadrage (`CROPS` inchangés), réduction à 48 px de large, palette de 24 couleurs, contour sombre d'un pixel autour des zones contrastées.
- `SX.photo(g, img, x, y, o)` : dessine avec `imageSmoothingEnabled = false` (pixels francs), puis rétablit le lissage.

- [ ] **Step 1: Tests** : les quatre `.png` existent et font au plus 64 px de large ; aucun `.jpg` dans `assets/` ; `SX.photo` désactive puis rétablit `imageSmoothingEnabled` (contexte espion).
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter**, lancer `python tools/crops.py`, contrôler la planche.
- [ ] **Step 4: Commit** — `feat: photos en pixelisations rigolotes`

### Task 10: Carte de France (10 s), coches et cassoulet

**Files:**
- Create: `src/scenes/09-carte.js`
- Modify: `src/sprites.js` (contour `SX.FRANCE` plus fin, ≥ 60 points ; `SX.CORSE`), `src/audio.js` (sfx `tink(k)` : hauteur croissante avec `k`, `karate`, `fanfare`), `src/copy.js`, `index.html`, `test/film.test.js`

**Interfaces:**
- `SX.lonlat(lon, lat) → [x, 0, z]` : 1° de latitude = 1 unité, longitude corrigée de cos 46,5°.
- `SX.copy.cassoulet = 'Vive le cassoulet !'`, `SX.copy.rang`, `quatreSurQuatre`, `ecoles`.
- Déroulé : 0–1,5 s `SX.copy.rang` en grand ; carte en relief sur socle `#3d6e8f` et mer `#4aa3d8` animée, massifs (Alpes, Pyrénées, Massif central) surélevés, fleuves (Seine, Loire, Rhône, Garonne) en polylignes bleues ; 2 / 2,8 / 3,6 / 4,4 s : épingle puis coche verte `#3ecf5a` qui rebondit et `tink(k)`, sur Maisons-Alfort, Lyon, Nantes, Toulouse ; 5 s : Toulouse en doré, `quatreSurQuatre` ; 6 s : Bébé-chat passe la tête par le bord, « ?! » ; 7 s : Bridget en bandeau blanc, prise de karaté (étoile d'impact, Bébé-chat roule hors champ, sans blessure), `karate` ; 7,5–10 s : bulle `SX.copy.cassoulet`, `fanfare`, la caméra plonge vers Toulouse.

- [ ] **Step 1: Tests** : `carte.duration === 10` ; `SX.lonlat(1.44, 43.6)` au sud-ouest de `SX.lonlat(2.43, 48.8)` ; `SX.FRANCE.length >= 60` ; à `local = 5`, quatre coches dessinées en `#3ecf5a` (contexte espion) ; à `local = 8`, le texte `Vive le cassoulet !` est dessiné.
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter.**
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: carte de France, coches et Vive le cassoulet`

### Task 11: Bienvenue à Toulouse (7 s)

**Files:**
- Create: `src/scenes/10-toulouse.js`
- Modify: `src/models.js` (`SX.M.bike(wheelRot)` ≤ 250 faces ; `SX.M.plane(kind)`, `kind ∈ 'a380' | 'beluga'`, blanc `#eef2f5`, sans nom ni logo, ≤ 200 faces), `src/audio.js` (sfx `jet` : grondement qui monte puis s'éloigne), `src/copy.js` (`bienvenue: 'Bienvenue à Toulouse !'`), `index.html`, `test/models.test.js`, `test/film.test.js`

- [ ] **Step 1: Tests** : `bike(0)` ≤ 250 faces ; `plane('a380')` et `plane('beluga')` ≤ 200 faces, et le Beluga est plus haut (bosse) que l'A380 à longueur égale ; `toulouse.duration === 7`.
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter** : quai de la Garonne, façades de brique rose `#d07a5e` en boucle (≤ 12), Pont-Neuf ; Sixtine en `chemise` à vélo, chattes dans le panier ; un A380 à 1,5 s puis un Beluga à 4 s passent bas, juste au-dessus d'elle (ombre portée au sol), `jet` ; sonnette ; légende `SX.copy.bienvenue`.
- [ ] **Step 4: Vérifier** : tests et aperçus.
- [ ] **Step 5: Commit** — `feat: bienvenue à Toulouse, vélo et avions`

### Task 12: Plan ENVT (9 s) et son logo

**Files:**
- Create: `src/scenes/11-envt.js`
- Modify: `src/models.js` (`SX.M.cow(turn)` ≤ 200 faces), `src/sprites.js` (`SX.LOGO_ENVT` : carte de caractères et palette), `index.html`, `test/models.test.js`, `test/film.test.js`

- [ ] **Step 0: Logo** : obtenir le logo officiel de l'ENVT (fourni par l'utilisateur, ou page publique d'envt.fr), puis le redessiner à la main en carte de caractères d'au plus 48×24 — ne jamais publier le fichier d'origine.
- [ ] **Step 1: Tests** : `cow(0)` ≤ 200 faces ; `envt.duration === 9` ; `SX.LOGO_ENVT` a des lignes de même longueur, ≤ 48.
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter** : 0–1 s logo pixel qui apparaît ; puis amphi, élevage (vache outrée, Nash), intégration, comme l'ancienne tâche 9 (photos `tp` et `nash` pixelisées).
- [ ] **Step 4: Vérifier** : tests (budget compris) et aperçus.
- [ ] **Step 5: Commit** — `feat: plan ENVT en 3D, logo pixel`

### Task 13: Fin (4 s), durée totale et documentation

**Files:**
- Create: `src/scenes/12-fin.js`
- Modify: `test/film.test.js`, `README.md`, `CLAUDE.md`, `index.html`
- Delete: `src/scenes/legacy.js` et le code 2D de `src/sprites.js` qui n'est plus appelé (`catPal` passe dans `models.js`)

- [ ] **Step 1: Tests** : durée totale entre 77 et 83 s ; ids dans l'ordre `['janson', 'courSup', 'rentree24', 'integrale32', 'speNuit', 'agro', 'rentree25', 'integrale52', 'carte', 'toulouse', 'envt', 'fin']` ; aucun fichier de `src/` n'appelle `drawSixtine`.
- [ ] **Step 2: Lancer** — attendu : échec.
- [ ] **Step 3: Implémenter** : portrait pixelisé dans un cadre doré 3D, chattes et Nash, `bravo`, `docteure`, `signature`, cœurs ; écran titre avec les chattes 3D.
- [ ] **Step 4: Documentation** : `CLAUDE.md` et `README.md` (scènes dans `src/scenes/`, `crops.py`, musique par plan, `?scene=`).
- [ ] **Step 5: Vérifier** : tous les tests, puis aperçus d'une image toutes les 4 s.
- [ ] **Step 6: Commit** — `feat: fin en 3D, film de 80 s`
