# Animation « Sixtine » en 3D — conception

Date : 2026-12-10 · Statut : à valider · Remplace le rendu de la première version (commit `18b6497`).

## Intention

Un père offre à sa fille cadette, Sixtine, une animation qui raconte son parcours : la prépa BCPST au lycée Janson-de-Sailly, le 3/2 où elle obtient Agro mais refuse pour retenter véto, le 5/2 où son classement lui ouvre les quatre écoles vétérinaires publiques, et son choix de l'ENVT à Toulouse. Le ton est tendre et fier, avec l'humour des codes de prépa que Sixtine reconnaîtra (3/2, 5/2, « intégrer »).

La première version (scénario complet, 32 s, pixel-art 320×180) a validé le scénario. Son rendu est jugé trop plat et trop pixelisé : cette version passe en **3D à facettes, en pleine définition, sur 60 s**.

## Spectateurs et diffusion

- Sixtine d'abord, puis la famille. Ouverte par un lien GitHub Pages (dépôt public, branche `main`, racine), sur ordinateur et téléphone.
- L'utilisateur lance lui-même la démo : rien ne démarre sans un clic, un toucher ou Entrée (cela débloque aussi le son).

## Objectifs

- Sixtine se reconnaît : son visage, ses cheveux longs châtain foncé, ses deux chattes, Nash, Janson, Toulouse.
- Rendu « cinéma » : chaque plan a un vrai mouvement de caméra, à la manière du prologue de cam-anim.
- Image nette : aucun pixel visible à l'agrandissement, ni sur les modèles 3D, ni sur les textes, ni sur les photos.
- Ses traits portent le scénario : chats et chiens (vocation), lecture (livres), couture (le fil et l'aiguille qui désignent Toulouse), précision (tracés exacts, le classement).
- 60 s environ, avec musique et bruitages.

## Non-objectifs

- Pas de jeu, pas de galerie de scènes, pas de MP4 dans cette version.
- Pas de bibliothèque 3D externe (Three.js, etc.) : le moteur maison suffit et garde la page légère.

## Anti-objectifs (échec même si ça marche)

- Une personne autre que Sixtine reconnaissable : dépôt public. Les camarades, parrains, marraines et copines restent des silhouettes génériques.
- Une photo d'origine publiée : `pics/` reste hors git. Seules des images dérivées de Sixtine seule ou avec un animal vont dans `assets/`.
- Un logo ou une marque reproduits (bouteille d'eau de la photo des oraux, etc.).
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

- Tout le film en 3D, en pleine définition, 60 s environ, selon le découpage ci-dessous.
- Intro : l'intégrale du 5/2, d'après l'explication fournie : `3/2 = ∫₁² x dx` (on intègre l'X entre la 1re et la 2e année), puis `5/2 = ∫₂³ x dx`.
- Pendant qu'elle étudie, des formules jaillissent de sa tête : maths (dont l'algèbre de prépa : endomorphismes, matrices), physique, **beaucoup de chimie**, biologie, et du Python.
- Les deux chattes de Sixtine, **Bridget** (tabby lynx point crème et gris, yeux ambrés) et **Bébé-chat** (tigrée brune, poitrail et pattes blancs, yeux vert-jaune), l'accompagnent dans le film.
- **Nash**, chien de l'ENVT (berger fauve, museau noir, collier rouge), apparaît à l'école.
- À Toulouse, Sixtine se déplace à vélo.
- Sur la photo d'intégration, Sixtine est la 10e du premier rang en partant de la gauche ; elle tient le t-shirt devant elle.
- Concours de 5/2 : Sixtine est **classée 150e de France sur 1 800** ; le plan 6 l'affiche (« Classée 150e de France sur 1 800 ! ») avant que les quatre écoles s'allument.
- **Sixtine en 3D est un modèle stylisé** : silhouette, cheveux longs châtain foncé, tenues fidèles, sans traits du visage ni texture photo. La ressemblance vient des photos nettes (plans 4, 8 et 9).

## Découpage (60 s)

| # | Plan | Durée | Caméra et contenu |
|---|---|---|---|
| 1 | Intégrale | 6 s | Tableau noir en 3D dans une salle de classe ; la caméra s'approche. `3/2 = ∫₁² x dx` se trace à la craie, les bornes glissent à 2 et 3, le résultat passe à **5/2**, le `x` devient une patte. Légendes : « Les 3/2 intègrent l'X entre la 1re et la 2e année », « Les 5/2, entre la 2e et la 3e année... », « Sixtine, elle, n'intègre pas l'X : elle vise VÉTO ! » |
| 2 | Janson | 7 s | Travelling dans la rue ; façade de pierre, porte cintrée en bois avec l'inscription dorée JANSON DE SAILLY, grille noire en fer forgé. Sixtine (chemise blanche, jean large, baskets blanches) arrive avec Bridget et Bébé-chat et passe la grille. Légende : « Prépa BCPST au lycée Janson-de-Sailly ». |
| 3 | Travail en sup et spé | 9 s | Chambre la nuit, lampe de bureau, pile de livres qui monte, chattes sur le bureau. Les formules jaillissent de sa tête (liste ci-dessous), de plus en plus vite. Une matrice 3×3 se diagonalise. Un terminal Python tape son code et trace une courbe. Une double hélice d'ADN et une molécule en boules et bâtonnets tournent en 3D. |
| 4 | Concours 3/2 | 6 s | Oraux (photo des oraux, nette, dans un cadre), feuille AGRO tamponnée ADMISE ; Sixtine en sweat gris : « Non merci ! Moi, je veux être véto. » ; la feuille s'envole ; 3/2 → 5/2. |
| 5 | Année de 5/2 | 5 s | Même chambre ; les saisons défilent à la fenêtre ; formules plus rapides. Légende : « 5/2 : une année de plus, encore plus précise ». |
| 6 | Concours 5/2 | 8 s | Survol d'une carte de France en relief ; Maisons-Alfort, Nantes, Lyon et Toulouse s'allument une à une (« 4 écoles sur 4 ! ») ; une aiguille et son fil rouge se plantent sur Toulouse ; la caméra plonge vers Toulouse. Légende : « Son classement lui ouvre les 4 écoles véto ! ». |
| 7 | Vélo | 6 s | Caméra qui suit le vélo le long de la Garonne : façades de brique rose, Pont-Neuf à arches, les deux chattes dans le panier ; sonnette. Légende : « Toulouse, la ville rose... à vélo ! ». |
| 8 | ENVT | 9 s | Trois temps : amphi de rentrée (bois clair, gradins, horloge, Sixtine au premier rang à droite en haut noir) ; TP en élevage (Sixtine en combinaison bleu marine, gant orange, vache blanche tachetée qui se retourne, l'air outré) puis Nash qui joue avec sa balle rouge ; intégration (façade à lames blanches, parrains et marraines debout en tenue de soirée noire, nouveaux assis sur le muret en t-shirt noir à lettres multicolores, Sixtine 10e du premier rang). |
| 9 | Fin | 4 s | Portrait net de Sixtine dans un cadre doré, les deux chattes et Nash ; « Bravo Sixtine ! », « Future docteure vétérinaire », signature. Puis bouton REJOUER. |

Un écran titre précède le film (« SIXTINE », « De Janson-de-Sailly à l'ENVT », chattes, bouton LANCER) ; il n'entre pas dans les 60 s.

### Formules qui jaillissent (plans 3 et 5)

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
- Photos de Sixtine (portrait, oraux, TP, Nash) affichées nettes, sans pixellisation, dans des cadres ou sur des panneaux de la scène.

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
