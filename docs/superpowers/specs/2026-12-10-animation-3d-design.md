# Animation « Sixtine » en 3D — conception

Date : 2026-12-10 · Révisée le 2026-12-10 après l'essai du plan Janson · Statut : validée · Remplace le rendu de la première version (commit `18b6497`).

## Intention

Un père offre à sa fille cadette, Sixtine, une animation qui raconte son parcours : la prépa BCPST au lycée Janson-de-Sailly, le 3/2 où elle obtient Agro mais refuse pour retenter véto, le 5/2 où son classement lui ouvre les quatre écoles vétérinaires publiques, et son choix de l'ENVT à Toulouse. Le ton est tendre et fier, avec l'humour des codes de prépa que Sixtine reconnaîtra (3/2, 5/2, « intégrer »).

La première version (scénario complet, 32 s, pixel-art 320×180) a validé le scénario. Son rendu est jugé trop plat et trop pixelisé : cette version passe en **3D à facettes, en pleine définition, sur 80 s environ**. La révision du 2026-12-10 suit les trois années de prépa (une rentrée par année) pour montrer la **prise de confiance progressive** de Sixtine.

## Spectateurs et diffusion

- Sixtine d'abord, puis la famille. Ouverte par un lien GitHub Pages (dépôt public, branche `main`, racine), sur ordinateur et téléphone.
- L'utilisateur lance lui-même la démo : rien ne démarre sans un clic, un toucher ou Entrée (cela débloque aussi le son).

## Objectifs

- Sixtine se reconnaît : son visage, ses cheveux longs châtain foncé, ses deux chattes, Nash, Janson, Toulouse.
- Rendu « cinéma » : chaque plan a un vrai mouvement de caméra, à la manière du prologue de cam-anim.
- Image nette : aucun pixel visible à l'agrandissement sur les modèles 3D et les textes. Les photos, elles, sont volontairement des **pixelisations rigolotes** (jamais la photo telle quelle).
- Ses traits portent le scénario : chats et chiens (vocation), lecture (livres), couture (le fil et l'aiguille qui désignent Toulouse), précision (tracés exacts, le classement).
- 80 s environ, avec musique et bruitages ; la musique suit les années (douce, puis rock, puis électro French Touch qui accélère).
- La prise de confiance se voit : posture, pas, nombre de chats qui l'accompagnent, débit des formules.

## Non-objectifs

- Pas de jeu, pas de galerie de scènes, pas de MP4 dans cette version.
- Pas de bibliothèque 3D externe (Three.js, etc.) : le moteur maison suffit et garde la page légère.

## Anti-objectifs (échec même si ça marche)

- Une personne autre que Sixtine reconnaissable : dépôt public. Les camarades, parrains, marraines et copines restent des silhouettes génériques.
- Une photo d'origine publiée : `pics/` reste hors git. Seules des images dérivées de Sixtine seule ou avec un animal vont dans `assets/`.
- Un logo ou une marque reproduits (bouteille d'eau de la photo des oraux, nom de compagnie aérienne, etc.). **Seule exception, demandée par l'utilisateur** : le logo de l'ENVT, redessiné en pixels d'après le logo officiel.
- Un morceau existant repris : la musique « façon French Touch » est originale.
- Une animation qui saccade sur téléphone au point de rendre les formules illisibles.
- Une démo qui démarre toute seule.

## Contraintes

- Fichiers statiques servis par GitHub Pages : `index.html` + `src/*.js` + `assets/`, sans étape de build.
- Le moteur 3D vient de `../cam-anim/src/poly3d.js` (caméra, projection, éclairage plat, brouillard, tri du peintre, primitives `box`, `prism`, `merge`, `transform`) et les modèles de personnages s'inspirent de `franz()` dans `../cam-anim/src/models.js` (cylindres à 10 pans). Ces fichiers sont à l'utilisateur et peuvent être copiés.
- Vérification sans navigateur (consigne de l'utilisateur) : tests Node et `tools/preview.js`, qu'il faudra porter à la nouvelle résolution et compléter (les chemins sont déjà rendus).
- Outils du poste : Node 24, Python 3.13 + Pillow, pas de ffmpeg.

## Approches envisagées

1. **3D sur les moments forts, 2D nette ailleurs** — 35-40 s. Moins de travail, mais rupture de style entre les plans.
2. **Tout en 3D, 60 s** — **retenue**. Chaque plan a 5 à 9 s pour un mouvement de caméra ; la durée portée à 60 s par l'utilisateur rend cette option possible.
3. **3D en décor derrière des personnages 2D** — 30 s. Le plus rapide, effet le moins « cinéma ».

## Décisions de l'utilisateur

- Tout le film en 3D, en pleine définition, 80 s environ, selon le découpage ci-dessous (validé le 2026-12-10).
- Le film s'ouvre sur l'**entrée à Janson en 2023**. Chaque rentrée (2023 sup, 2024 spé, 2025 5/2) repasse devant Janson, avec **de plus en plus de chats** : en spé, certains l'encouragent avec des pancartes et l'un d'eux joue de la **batterie** (la musique change). À la rentrée de 5/2, un chat fait un **riff de guitare**.
- L'intégrale n'est plus l'intro : `3/2 = ∫₁² x dx` marque la fin de la spé, puis `5/2 = ∫₂³ x dx` l'entrée en 5/2.
- **Cour d'honneur de Janson** dessinée d'après des photos (Wikimedia Commons, référence seulement) : les saisons passent, les fenêtres restent allumées tard.
- Au début de la 5/2, musique électro **dans l'esprit French Touch** (originale) de plus en plus rapide ; Sixtine devient une **bête à concours**.
- Carte de France plus jolie ; chaque école reçoit une **coche verte** avec un « tink » de plus en plus aigu. Au choix de Toulouse, **Bébé-chat** passe la tête, surprise ; **Bridget** arrive, lui fait une prise de karaté (stylisée, sans mal) et dit « Vive le cassoulet ! ».
- Plan **« Bienvenue à Toulouse »** : des avions de ligne (silhouettes d'A380 et de Beluga, sans nom ni logo) passent juste au-dessus d'elle.
- **Logo de l'ENVT** redessiné en pixels au plan ENVT.
- Juste avant la 5/2, un plan noir montre **deux chats DJ** en contre-plongée, casques façon duo électro, bras croisés, immobiles, devant une table de mixage, sous la phrase « Faisons entrer Sixtine dans la matrice de la 5/2 ».
- Le film **démarre directement**, sans écran titre statique : il s'ouvre sur un travelling au-dessus des toits de Paris (immeubles haussmanniens détaillés) jusqu'à la bouche du RER. Le son démarre au premier geste (contrainte des navigateurs) ; un bandeau discret l'indique.
- **Pas de photo directe** : les photos de Sixtine sont des pixelisations rigolotes.
- Pendant qu'elle étudie, des formules jaillissent de sa tête : maths (dont l'algèbre de prépa : endomorphismes, matrices), physique, **beaucoup de chimie**, biologie, et du Python.
- Les deux chattes de Sixtine, **Bridget** (tabby lynx point crème et gris, yeux ambrés) et **Bébé-chat** (tigrée brune, poitrail et pattes blancs, yeux vert-jaune), l'accompagnent dans le film.
- **Nash**, chien de l'ENVT (berger fauve, museau noir, collier rouge), apparaît à l'école.
- À Toulouse, Sixtine se déplace à vélo.
- Sur la photo d'intégration, Sixtine est la 10e du premier rang en partant de la gauche ; elle tient le t-shirt devant elle.
- Concours de 5/2 : Sixtine est **classée 150e de France sur 1 800** ; le plan 9 l'affiche (« Classée 150e de France sur 1 800 ! ») avant que les quatre écoles s'allument.
- **Sixtine en 3D est un modèle stylisé** : silhouette, cheveux longs châtain foncé, tenues fidèles, sans traits du visage ni texture photo. La ressemblance vient des photos pixelisées (plans 6, 11 et 12).

## Découpage (80 s environ)

| # | id | Plan | Durée | Caméra et contenu |
|---|---|---|---|---|
| 1 | `janson` | Rentrée 2023 | 7 s | Rue, façade enrichie, porte cintrée JANSON DE SAILLY, grille. « Septembre 2023 : entrée en sup ». Sixtine **timide** (tête basse, pas courts, en `chemise`) avec Bridget et Bébé-chat ; mots COLLES, DS, TP, RÉVISIONS. Musique douce. |
| 2 | `courSup` | Cour d'honneur, sup | 8 s | Cour d'honneur vue en hauteur ; les saisons défilent (feuilles rousses, neige, magnolias en fleur) ; le jour baisse, les fenêtres s'allument et restent allumées tard ; Sixtine à une fenêtre éclairée, formules qui jaillissent (débit 1 → 2). |
| 3 | `rentree24` | Rentrée 2024 | 7 s | Même rue, « Septembre 2024 : entrée en spé ». Une dizaine de chats ; certains brandissent des pancartes (« Allez Sixtine ! », « Go véto ! »), un chat joue de la batterie : la musique passe au rock. Sixtine plus droite, pas plus amples. |
| 4 | `integrale32` | Intégrale 3/2 | 4 s | Tableau noir en 3D ; `3/2 = ∫₁² x dx` à la craie ; « Les 3/2 intègrent l'X entre la 1re et la 2e année ». |
| 5 | `speNuit` | Spé, la nuit | 7 s | Cour de nuit, fenêtres allumées ; formules (débit 2 → 3), matrice 3×3 qui se diagonalise, terminal Python, ADN et molécule en 3D. |
| 6 | `agro` | Concours 3/2 | 6 s | Photo des oraux pixelisée dans un cadre ; feuille AGRO tamponnée ADMISE ; Sixtine en `sweat` : « Non merci ! Moi, je veux être véto. » ; la feuille s'envole. |
| 6 bis | `matrice` | Les DJ chats | 4 s | Fond noir, vue en contre-plongée. Deux chats debout, immobiles, bras croisés, très fiers, derrière une table de mixage. Ils portent des casques **inspirés** de ceux du duo électro (l'un chromé argent, l'autre doré, visière noire), en clin d'œil, sans nom ni logo. En haut : « Faisons entrer Sixtine dans la matrice de la 5/2 ». |
| 7 | `rentree25` | Rentrée 2025, 5/2 | 7 s | Même rue, « Septembre 2025 : la 5/2 ». Foule de chats ; l'un d'eux fait un **riff de guitare**. Musique électro French Touch qui accélère (110 → 140 BPM). Sixtine devient une **bête à concours** : bandeau, aura dorée, traînées de vitesse, formules en rafale ; « Mode bête à concours : activé ». |
| 8 | `integrale52` | Intégrale 5/2 | 4 s | Le tableau : les bornes glissent à 2 et 3, `5/2 = ∫₂³ x dx`, le `x` devient une patte ; « Sixtine, elle, n'intègre pas l'X : elle vise VÉTO ! ». |
| 9 | `carte` | Concours 5/2 | 10 s | « Classée 150e de France sur 1 800 ! » en grand (0–1,5 s). Carte de France en relief sur socle et mer bleue, littoral fin, Corse, massifs surélevés, fleuves. Épingles et **coches vertes** qui rebondissent sur Maisons-Alfort, Lyon, Nantes, Toulouse (« tink » montant), « 4 écoles sur 4 ! ». Toulouse passe en doré ; **Bébé-chat** passe la tête (« ?! »), **Bridget** surgit en bandeau blanc, prise de karaté (étoile d'impact, Bébé-chat roule hors champ sans mal), bulle « Vive le cassoulet ! ». |
| 10 | `toulouse` | Bienvenue à Toulouse | 7 s | Sixtine à vélo le long de la Garonne, façades de brique rose, Pont-Neuf, chattes dans le panier ; des avions de ligne (A380, Beluga) passent à basse altitude juste au-dessus d'elle, grondement ; « Bienvenue à Toulouse ! ». |
| 11 | `envt` | ENVT | 9 s | Logo de l'ENVT en pixels ; amphi de rentrée, TP avec la vache outrée et Nash, intégration (comme avant ; photos `tp` et `nash` pixelisées). |
| 12 | `fin` | Fin | 4 s | Portrait pixelisé dans un cadre doré, les chattes et Nash ; « Bravo Sixtine ! », « Future docteure vétérinaire », signature ; REJOUER. |

Total : 87 s (rentrée 2023 à 10 s, DJ chats 4 s).

Un écran titre précède le film (« SIXTINE », « De Janson-de-Sailly à l'ENVT », chattes, bouton LANCER) ; il n'entre pas dans les 80 s.

### Formules qui jaillissent (plans 2, 5 et 7)

Une couleur par discipline. Les formules naissent au-dessus de la tête de Sixtine, montent en tournoyant légèrement, puis s'estompent.

- **Maths** : `∫₂³ x dx = 5/2`, `e^(iπ) + 1 = 0`, `Σ 1/n² = π²/6`.
- **Algèbre** : `f ∈ L(E)`, `Ker f ⊕ Im f = E`, `det(A − λI) = 0`, `A = P D P⁻¹`, et une matrice 3×3 entre crochets dont les coefficients hors diagonale tombent à 0.
- **Physique** : `PV = nRT`, `F = m·a`, `ΔG = ΔH − TΔS`.
- **Chimie** : `pH = pKa + log([A⁻]/[HA])`, `Ka = [H₃O⁺][A⁻]/[HA]`, `E = E° + (0,06/n)·log([Ox]/[Red])`, `k = A·e^(−Ea/RT)`, `v = k[A]^a[B]^b`, un cycle benzénique, un mécanisme SN2 avec flèches courbes, une molécule en boules et bâtonnets.
- **Biologie** : `p² + 2pq + q² = 1`, `v = Vmax·[S]/(Km + [S])`, `C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O`, double hélice d'ADN.
- **Python** (terminal) :

```python
import numpy as np
def euler(f, y0, h, n):
    y = [y0]
    for k in range(n):
        y.append(y[-1] + h * f(y[-1]))
    return y
vp = np.linalg.eig(A)
```

## Style visuel

- 3D à facettes en couleurs pleines (style low-poly), éclairage plat, brouillard léger pour la profondeur.
- Personnages en 3D à facettes, construits comme `franz()` de cam-anim : Sixtine (cheveux longs, tenues par plan : chemise blanche et jean, sweat gris, haut noir, combinaison bleu marine), Bridget, Bébé-chat, Nash, la vache.
- Textes, légendes et formules en police vectorielle lisse, en surimpression.
- Photos de Sixtine (portrait, oraux, TP, Nash) en **pixelisations rigolotes** (environ 48 pixels de large, palette réduite, contour épais), dans des cadres de la scène.
- Musique originale : douce (2023, sup), rock avec batterie (à partir de la rentrée 2024), électro French Touch qui accélère (rentrée 2025 jusqu'à la carte), thème lumineux (Toulouse, ENVT, fin).

## Matériaux

`pics/` (hors git) : `Sixtine_portrait.png`, `Sixtine_Janson.png`, `Sixtine_oraux_3-2.png`, `Sixtine_Nash_ENVT.png`, `ENVT_TP_vache.png`, `ENVT_rentree_amphi.png`, `ENVT_integration_famille.png`, `ENVT_copines.png`, `Bridget_1.png`, `Bebe-chat_1.png`. Les trois photos de groupe servent de référence de décor et de tenue, jamais d'image publiée.

## Ce que la première version garde

Le scénario, les textes de `src/copy.js`, l'écran titre sans lancement automatique, la musique originale et les bruitages (`src/audio.js`), `tools/pixelize.py` (à transformer en recadrage sans pixellisation), le principe de scènes sans état qui se dessinent à partir de leur temps local (`?t=` et aperçus).

## Fluidité sur téléphone (choix du rédacteur, à corriger si besoin)

- Plafond de faces dessinées par image, vérifié par un test Node sur tout le film (valeur de départ : 2 500 faces ; à ajuster après l'essai sur téléphone).
- **Point d'arrêt** : le premier plan 3D terminé (Janson) est essayé par l'utilisateur sur son téléphone avant la construction des autres plans. Le constructeur ne lance aucun navigateur.

## Laissé au constructeur

- La définition de calcul (proposition : canevas à la taille d'affichage × `devicePixelRatio`, plafonné à 1920×1080, avec un repère logique fixe) et la stratégie de performance sur téléphone (nombre de faces, simplification des modèles lointains).
- Le dessin exact des modèles, des décors et des trajectoires de caméra, dans le respect du découpage.
- La musique : prolonger ou varier la piste existante pour couvrir 60 s.
- Le portage de `tools/preview.js` à la nouvelle résolution, et des tests.
