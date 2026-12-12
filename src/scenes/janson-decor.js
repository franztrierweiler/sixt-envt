// Janson-de-Sailly, 106 rue de la Pompe : décor et action communs aux trois rentrées (2023, 2024, 2025).
// Dessiné d'après les photos de la façade (Wikimedia Commons, référence seulement) : rez-de-chaussée en arcades,
// étage à fenêtres sur allèges ajourées et bustes, toit d'ardoise à lucarnes, avant-corps central (portes cintrées,
// statues des Lettres et des Sciences, devise, « LYCÉE JANSON », horloge), grille à lances sur mur bahut.
// Le quartier est stylisé : l'avenue Henri-Martin, la bouche de métro (ligne 9, Rue de la Pompe) et l'immeuble d'en face sont des
// repères, pas un plan exact.
// Repère : façade de la rue de la Pompe dans le plan z = FZ, rue vers +z ; avenue le long de z, à l'ouest (x < XW).
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const STONE = '#e6ddcc', STONE_D = '#d6ccb8', STONE_L = '#efe8da', JOINT = '#cbbfa8', SLATE = '#56606e',
    GLASS = '#66757f', FRAME = '#f1ede4', WOOD = '#7e5130', WOOD_D = '#62401f', IRON = '#17181b', SHUTTER = '#ebe5d6';
  const FZ = -1, AZ = -0.55, FENCE = 1.6, XW = -10, XE = 26, ZB = -22; // façades, grille, emprise du lycée
  const H1 = 5.0, H2 = 9.8; // haut du rez-de-chaussée, bas de l'entablement
  const AV0 = -23, AV1 = -13; // chaussée de l'avenue Henri-Martin
  SX.JANSON_FZ = AZ;

  // --- formes planes (une face, visible des deux côtés) ---
  const face = (verts, c) => ({ verts, faces: [{ i: verts.map((_, k) => k), c }] });
  const quad = (x0, y0, x1, y1, z, c) => face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c);
  const quadZ = (z0, y0, z1, y1, x, c) => face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], c); // plan x = cte
  const flat = (x0, z0, x1, z1, c, y = 0.004) => face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], c); // au sol
  const poly = (pts, z, c) => face(pts.map(([x, y]) => [x, y, z]), c);
  const circle = (cx, cy, r, z, c, n = 14) => poly([...Array(n).keys()].map((k) => [cx + r * Math.cos(2 * Math.PI * k / n), cy + r * Math.sin(2 * Math.PI * k / n)]), z, c);
  // baie cintrée : rectangle de y0 à la naissance de l'arc, puis demi-cercle
  const arch = (cx, w, y0, spring, z, c, n = 8) => poly([[cx - w / 2, y0], [cx + w / 2, y0]].concat([...Array(n + 1).keys()].map((k) => [cx + (w / 2) * Math.cos(Math.PI * k / n), spring + (w / 2) * Math.sin(Math.PI * k / n)])), z, c);
  const arcTop = (cx, w, spring, z, c, n = 8) => poly([...Array(n + 1).keys()].map((k) => [cx + (w / 2) * Math.cos(Math.PI * k / n), spring + (w / 2) * Math.sin(Math.PI * k / n)]), z, c);
  // bandes découpées tous les `step` m : une face dont un coin passe derrière la caméra n'est pas dessinée
  const cut = (a, b, step, f) => { const parts = []; for (let x = a; x < b - 1e-9; x += step) parts.push(f(x, Math.min(x + step, b))); return P.merge(...parts); };
  const band = (x0, x1, y0, y1, z, c, step = 6) => cut(x0, x1, step, (a, b) => quad(a, y0, b, y1, z, c));
  const bandZ = (z0, z1, y0, y1, x, c, step = 6) => cut(z0, z1, step, (a, b) => quadZ(a, y0, b, y1, x, c));
  const ground = (x0, z0, x1, z1, c, step = 4) => cut(x0, x1, step, (a, b) => cut(z0, z1, step, (u, v) => flat(a, u, b, v, c)));
  // profil (z, y) extrudé le long de x
  const alongX = (pts, x0, x1, c) => P.transform(P.prism(pts.map(([z, y]) => [-z, y]), x0, x1, c), { ry: Math.PI / 2 });
  const glow = (m) => { m.faces.forEach((f) => { f.e = true; }); return m; };
  // Tube lisse le long d'une ligne brisée (points [x, y, z] dans un plan z constant) : un cylindre par segment.
  const tube = (pts, r, c, n = 5) => P.merge(...pts.slice(1).map((b, k) => {
    const a = pts[k], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    return P.transform(P.cyl(0, 0, r, r, 0, L * 1.04, c, n), { rx: Math.atan2(dz, Math.hypot(dx, dy)), rz: Math.atan2(-dx, dy), t: a });
  }));
  // Entrée de métro : profil d'une tige (u : distance vers l'intérieur depuis le pied, y : hauteur) ; crosse en segments de 15 cm au plus.
  SX.metroEntree = () => {
    const tige = [];
    tige.push([0, 0], [0, 2.9]); // fût droit d'un seul segment, puis la crosse en segments de 15 cm au plus
    for (let k = 1; k <= 14; k++) { const a = k * 2.5 / 14; tige.push([0.42 - 0.42 * Math.cos(a), 2.9 + 0.42 * Math.sin(a)]); }
    return { tige };
  };
  const tree = (x, z, s = 1) => P.transform(M.arbre({ s, seed: x * 3 + z }), { t: [x, 0, z] });

  // Travées des ailes du lycée.
  const BAYS = [-6.4];
  for (let k = 0; k < 6; k++) BAYS.push(6.4 + 3.1 * k);

  // Couches dessinées dans l'ordre (le tri du peintre ne s'applique qu'à l'intérieur d'une couche) : sol, murs,
  // décalques des ailes (du fond vers le dessus), relief des ailes, volumes de l'avant-corps, ses décalques,
  // puis relief de l'avant-corps, grille, rue et personnages, triés ensemble.
  let LAYERS = null;
  SX.jansonLayers = function () {
    if (LAYERS) return LAYERS;
    const G = [], W = [], D = [[], [], [], []], RW = [], A = [], DA = [[], [], [], []], R = [], MT = [], MU = []; // MT : détails de la bouche de métro ; MU : sous le trottoir

    // --- sol ---
    G.push(ground(XW, FZ, XE, FENCE, '#7d7666')); // jardinet
    G.push(ground(AV1, FENCE, XE, 6, '#8f8a82'), ground(AV1, ZB, -12.4, FENCE, '#8f8a82'), ground(-10.6, ZB, XW, FENCE, '#8f8a82'), // trottoirs du lycée (rue, avenue),
      ground(-12.4, ZB, -10.6, -7.45, '#8f8a82'), ground(-12.4, -3.85, -10.6, FENCE, '#8f8a82')); // percés par la trémie du métro
    G.push(ground(-40, FENCE, AV0, 6, '#8f8a82'), ground(AV0 - 4, ZB, AV0, FENCE, '#8f8a82')); // trottoirs d'en face
    G.push(ground(-40, 6.15, XE, 18, '#3a3c42'), ground(AV0, ZB, AV1, 6.15, '#3a3c42')); // chaussées
    G.push(flat(-1.3, AZ, 1.3, FENCE, '#c9c1b2', 0.008)); // allée d'entrée
    for (let k = 0; k < 6; k++) G.push(flat(-8.5 + k * 0.9, 6.6, -8.05 + k * 0.9, 17.6, '#e8e8e4', 0.008)); // passage piéton, rue de la Pompe
    for (let k = 0; k < 7; k++) G.push(flat(AV0 + 0.4, 7.2 - 4.4 + k * 0.9 - 4, AV1 - 0.4, 7.65 - 4.4 + k * 0.9 - 4, '#e8e8e4', 0.008)); // passage piéton, avenue
    R.push(cut(AV1, XE, 8, (a, b) => P.box([a, 0, 5.95], [b, 0.12, 6.15], '#a8a296')), cut(ZB, 6.15, 8, (a, b) => P.box([AV1, 0, a], [AV1 + 0.2, 0.12, b], '#a8a296')));
    // bouche de métro « Rue de la Pompe » : trémie, escalier qui descend, murs carrelés, main courante
    G.push(face([...Array(12).keys()].map((k) => [-12.4 + 1.4 * Math.cos(k * Math.PI / 6), 0.006, -5.6 + 1.9 * Math.sin(k * Math.PI / 6)]), '#9a8f72')); // flaque de lumière du lampadaire
    for (let k = 0; k < 11; k++) { // marches (contremarche, giron, nez de marche clair), dessinées sous le trottoir
      const y = -0.17 * (k + 1), z0 = -3.85 - 0.32 * k, z1 = z0 - 0.32;
      MU.push(face([[-12.4, y + 0.17, z0], [-10.6, y + 0.17, z0], [-10.6, y, z0], [-12.4, y, z0]], '#5e5a55'));
      MU.push(face([[-12.4, y, z0], [-10.6, y, z0], [-10.6, y, z1], [-12.4, y, z1]], '#76726b'));
      MU.push(face([[-12.4, y + 0.005, z0], [-10.6, y + 0.005, z0], [-10.6, y + 0.005, z0 - 0.05], [-12.4, y + 0.005, z0 - 0.05]], '#c9c4b8'));
    }
    for (const x of [-12.4, -10.6]) { // murs de la trémie, carrelés de blanc, joints ; main courante qui suit l'escalier
      MU.push(face([[x, 0, -3.85], [x, 0, -7.45], [x, -1.9, -7.45], [x, -0.17, -3.85]], '#d8d4ca'));
      for (let y = -0.3; y > -1.9; y -= 0.3) { const zt = Math.max(-7.45, -3.85 - (Math.abs(y) - 0.17) / 0.53); MU.push(face([[x, y, zt], [x, y, -7.45], [x, y + 0.02, -7.45], [x, y + 0.02, zt]], '#b9b4a9')); }
      const hx = x + (x < -11 ? 0.08 : -0.08);
      MT.push(tube([[hx, 0.9, -3.6], [hx, 0.2, -3.85 - 0.32 * 2], [hx, -0.97, -7.45]], 0.025, '#8a8f94', 4));
    }
    MU.push(face([[-12.4, 0, -7.45], [-10.6, 0, -7.45], [-10.6, -1.9, -7.45], [-12.4, -1.9, -7.45]], '#cfcabd')); // mur du fond
    // entrée de style Guimard : balustrade en fonte verte à cartouches, deux tiges recourbées en brin de muguet
    // terminées par une lanterne orangée, et l'enseigne METROPOLITAIN entre elles
    const GV = '#3d5a45';
    for (const x of [-12.5, -10.5]) { // balustrades latérales (le long de z) : lisses, montants, cartouches
      R.push(P.box([x - 0.04, 0.85, -7.6], [x + 0.04, 0.95, -3.8], GV), P.box([x - 0.04, 0.12, -7.6], [x + 0.04, 0.2, -3.8], GV));
      for (let z = -7.5; z <= -3.8; z += 0.62) R.push(P.box([x - 0.03, 0, z - 0.03], [x + 0.03, 0.95, z + 0.03], GV));
      for (let z = -7.2; z < -3.9; z += 0.62) R.push(face([[x, 0.3, z - 0.18], [x, 0.3, z + 0.18], [x, 0.62, z + 0.24], [x, 0.78, z], [x, 0.62, z - 0.24]], GV));
    }
    R.push(P.box([-12.5, 0.85, -7.64], [-10.5, 0.95, -7.56], GV), P.box([-12.5, 0.12, -7.64], [-10.5, 0.2, -7.56], GV));
    for (let x = -12.2; x < -10.6; x += 0.5) R.push(face([[x - 0.18, 0.3, -7.6], [x + 0.18, 0.3, -7.6], [x + 0.24, 0.62, -7.6], [x, 0.78, -7.6], [x - 0.24, 0.62, -7.6]], GV));
    // cartouches : écusson intérieur plus sombre et médaillon, sur les trois côtés de la balustrade
    for (const x of [-12.5, -10.5]) for (let z = -7.2; z < -3.9; z += 0.62) {
      const o = x < -11 ? -0.012 : 0.012;
      MT.push(face([[x + o, 0.36, z - 0.12], [x + o, 0.36, z + 0.12], [x + o, 0.6, z + 0.17], [x + o, 0.71, z], [x + o, 0.6, z - 0.17]], '#2f4636'), face([[x + 2 * o, 0.48, z - 0.05], [x + 2 * o, 0.48, z + 0.05], [x + 2 * o, 0.58, z + 0.05], [x + 2 * o, 0.58, z - 0.05]], '#6f8f72'));
    }
    for (const sd of [-1, 1]) { // tiges en brin de muguet : tube lisse qui monte puis s'enroule vers l'intérieur, lanterne en goutte
      const pts = SX.metroEntree().tige.map(([u, y]) => [sd < 0 ? -12.5 + u : -10.5 - u, y, -3.8]), end = pts[pts.length - 1];
      MT.push(tube(pts, 0.045, GV, 5));
      MT.push(glow(M.ell([end[0], end[1] - 0.16, -3.8], 0.09, 0.17, 0.09, '#ff8a3c', 8)), M.ell([end[0], end[1] - 0.01, -3.8], 0.06, 0.04, 0.06, GV, 6));
    }
    // enseigne émaillée METROPOLITAIN, cadre en fonte, entre les deux tiges
    MT.push(face([[-12.42, 2.3, -3.9], [-10.58, 2.3, -3.9], [-10.58, 2.72, -3.9], [-12.42, 2.72, -3.9]], GV), face([[-12.37, 2.34, -3.79], [-10.63, 2.34, -3.79], [-10.63, 2.68, -3.79], [-12.37, 2.68, -3.79]], '#e9dcae'));
    // à côté, sur pied : plan du quartier sous verre et plaque bleue émaillée au nom de la station
    for (const x of [-9.95, -8.85]) MT.push(P.box([x - 0.03, 0, -4.62], [x + 0.03, 2.05, -4.56], GV));
    MT.push(P.box([-10.0, 0.9, -4.64], [-8.8, 1.75, -4.58], '#2a2d31'), face([[-9.94, 0.96, -4.57], [-8.86, 0.96, -4.57], [-8.86, 1.69, -4.57], [-9.94, 1.69, -4.57]], '#f1ede0'));
    for (const [a, b, c] of [[[-9.9, 1.1], [-8.9, 1.55], '#c9b27a'], [[-9.9, 1.4], [-8.9, 1.2], '#d8d2c0'], [[-9.5, 0.98], [-9.3, 1.67], '#d8d2c0']]) {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * 0.02, ny = dx / L * 0.02;
      MT.push(face([[a[0] - nx, a[1] - ny, -4.565], [b[0] - nx, b[1] - ny, -4.565], [b[0] + nx, b[1] + ny, -4.565], [a[0] + nx, a[1] + ny, -4.565]], c)); // rues
    }
    MT.push(face([[-9.42, 1.3, -4.563], [-9.36, 1.3, -4.563], [-9.36, 1.36, -4.563], [-9.42, 1.36, -4.563]], '#c0392b')); // « vous êtes ici »
    MT.push(P.box([-10.0, 1.8, -4.64], [-8.8, 2.05, -4.58], '#22408f'));

    // --- murs du lycée ---
    W.push(band(XW, XE, 0, H1, FZ, STONE, 4), band(XW, XE, H1, H2 + 0.6, FZ, STONE, 4));
    W.push(bandZ(ZB, FZ, 0, H1, XW, STONE, 4), bandZ(ZB, FZ, H1, H2 + 0.6, XW, STONE, 4)); // façade sur l'avenue
    A.push(P.box([-4.4, 0, FZ], [4.4, H2 + 0.5, AZ], STONE)); // avant-corps
    A.push(P.box([-3.7, H2 + 0.5, FZ - 0.3], [3.7, 11.6, AZ + 0.05], STONE)); // attique
    A.push(P.box([-1.7, 11.6, FZ - 0.3], [1.7, 13.0, AZ], STONE)); // fronton de l'horloge
    A.push(P.prism([[-1.95, 13.0], [1.95, 13.0], [0, 13.75]], FZ - 0.3, AZ + 0.05, STONE_D));

    // --- ailes ---
    for (let y = 0.5; y < H1 - 0.2; y += 0.45) {
      D[0].push(band(XW, -4.4, y, y + 0.05, FZ + 0.004, JOINT, 8), band(4.4, XE, y, y + 0.05, FZ + 0.004, JOINT, 8)); // bossages
      D[0].push(bandZ(ZB, FZ, y, y + 0.05, XW - 0.004, JOINT, 8));
    }
    D[0].push(band(XW, XE, 0, 0.5, FZ + 0.004, '#cfc4ae', 8), band(XW, XE, H2 - 0.5, H2, FZ + 0.004, STONE_L, 8)); // soubassement, frise
    D[0].push(bandZ(ZB, FZ, 0, 0.5, XW - 0.004, '#cfc4ae', 8), bandZ(ZB, FZ, H2 - 0.5, H2, XW - 0.004, STONE_L, 8));
    for (const x of BAYS) {
      // rez-de-chaussée : grande baie cintrée vitrée, clé d'arc
      D[1].push(arch(x, 2.3, 0.5, 3.3, FZ + 0.01, STONE_D));
      D[2].push(arch(x, 1.85, 0.7, 3.3, FZ + 0.02, GLASS));
      D[3].push(quad(x - 0.04, 0.7, x + 0.04, 4.2, FZ + 0.03, FRAME), quad(x - 0.92, 2.6, x + 0.92, 2.68, FZ + 0.03, FRAME), quad(x - 0.92, 1.6, x + 0.92, 1.66, FZ + 0.03, FRAME));
      D[3].push(quad(x - 0.5, 0.7, x - 0.46, 3.9, FZ + 0.03, FRAME), quad(x + 0.46, 0.7, x + 0.5, 3.9, FZ + 0.03, FRAME));
      RW.push(P.box([x - 0.2, 4.15, FZ], [x + 0.2, 4.75, FZ + 0.12], STONE_L));
      // étage : allège ajourée, chambranle, vitre et croisillons, appui, linteau à corniche
      D[1].push(quad(x - 0.85, 5.45, x + 0.85, 6.0, FZ + 0.01, STONE_D), quad(x - 0.85, 6.05, x + 0.85, 8.95, FZ + 0.01, STONE_D));
      for (let j = 0; j < 4; j++) D[2].push(circle(x - 0.6 + j * 0.4, 5.72, 0.14, FZ + 0.02, '#8d8473', 6));
      D[2].push(quad(x - 0.62, 6.15, x + 0.62, 8.7, FZ + 0.02, GLASS));
      D[3].push(quad(x - 0.035, 6.15, x + 0.035, 8.7, FZ + 0.03, FRAME), quad(x - 0.62, 7.9, x + 0.62, 7.96, FZ + 0.03, FRAME));
      RW.push(P.box([x - 0.95, 5.98, FZ], [x + 0.95, 6.08, FZ + 0.16], STONE_L), P.box([x - 1.0, 8.95, FZ], [x + 1.0, 9.15, FZ + 0.18], STONE_L));
      // lucarne à fronton triangulaire dans l'ardoise
      RW.push(P.box([x - 0.6, 10.5, FZ - 0.35], [x + 0.6, 11.7, FZ - 0.05], STONE));
      D[3].push(quad(x - 0.35, 10.65, x + 0.35, 11.5, FZ - 0.03, GLASS));
      RW.push(P.prism([[x - 0.72, 11.7], [x + 0.72, 11.7], [x, 12.2]], FZ - 0.4, FZ - 0.02, STONE_D));
    }
    // fenêtres de la façade sur l'avenue
    for (let z = -3.5; z > ZB + 1; z -= 3.1) {
      D[1].push(face([[XW - 0.01, 0.6, z - 0.95], [XW - 0.01, 0.6, z + 0.95], [XW - 0.01, 3.9, z + 0.95], [XW - 0.01, 3.9, z - 0.95]], STONE_D));
      D[2].push(quadZ(z - 0.75, 0.8, z + 0.75, 3.7, XW - 0.02, GLASS), quadZ(z - 0.62, 6.15, z + 0.62, 8.7, XW - 0.02, GLASS));
      D[3].push(quadZ(z - 0.035, 0.8, z + 0.035, 3.7, XW - 0.03, FRAME), quadZ(z - 0.035, 6.15, z + 0.035, 8.7, XW - 0.03, FRAME));
    }
    // bustes des savants et écrivains, sur consoles, entre les travées
    for (const x of [-8.0, 7.95, 14.15, 20.35]) {
      RW.push(P.box([x - 0.22, 6.3, FZ], [x + 0.22, 7.3, FZ + 0.3], STONE_L), P.box([x - 0.3, 7.3, FZ + 0.02], [x + 0.3, 7.6, FZ + 0.3], '#ddd5c6'));
      RW.push(P.prism([[x - 0.25, 7.6], [x + 0.25, 7.6], [x + 0.12, 7.85], [x - 0.12, 7.85]], FZ + 0.05, FZ + 0.25, '#ddd5c6'), P.sphere([x, 8.03, FZ + 0.16], 0.16, '#e2dacb', 6));
    }
    // bandeau, entablement, corniche, toit d'ardoise sur toute la profondeur, cheminées
    RW.push(...[[XW, -4.4], [4.4, XE]].map(([u, v]) => cut(u, v, 9, (a, b) => P.box([a, H1, FZ], [b, H1 + 0.3, FZ + 0.16], STONE_L))), cut(ZB, FZ, 9, (a, b) => P.box([XW - 0.16, H1, a], [XW, H1 + 0.3, b], STONE_L)));
    RW.push(...[[XW, -4.4], [4.4, XE]].map(([u, v]) => cut(u, v, 9, (a, b) => P.box([a, H2 + 0.6, FZ - 0.1], [b, H2 + 0.95, FZ + 0.4], STONE_L))), cut(ZB, FZ, 9, (a, b) => P.box([XW - 0.4, H2 + 0.6, a], [XW, H2 + 0.95, b], STONE_L)));
    const ROOF = [[FZ + 0.3, H2 + 0.95], [FZ - 0.4, 12.4], [ZB + 0.6, 12.4], [ZB, H2 + 0.95]];
    for (let x = XW; x < XE - 1e-9; x += 9) RW.push(alongX(ROOF, x, Math.min(x + 9, XE), SLATE));
    for (const x of [-6, 12.5, 20]) RW.push(P.box([x - 0.4, 12.4, FZ - 2.0], [x + 0.4, 13.5, FZ - 1.4], '#b46f55'), P.box([x - 0.15, 13.5, FZ - 1.8], [x + 0.15, 13.75, FZ - 1.6], '#c8673d'));

    // --- avant-corps ---
    for (let y = 0.5; y < H1 - 0.2; y += 0.45) DA[0].push(quad(-4.4, y, 4.4, y + 0.05, AZ + 0.004, JOINT));
    DA[0].push(quad(-4.4, 0, 4.4, 0.5, AZ + 0.004, '#cfc4ae'));
    for (const x of [-2.75, 0, 2.75]) {
      DA[1].push(arch(x, 2.5, 0.3, 3.4, AZ + 0.01, STONE_D));
      DA[2].push(quad(x - 1.02, 0.3, x + 1.02, 3.4, AZ + 0.02, WOOD), arcTop(x, 2.04, 3.4, AZ + 0.02, '#3c464e'));
      for (const u of [-0.5, 0, 0.5]) DA[3].push(quad(x + u - 0.03, 3.4, x + u + 0.03, 3.4 + Math.sqrt(1.02 * 1.02 - u * u) - 0.05, AZ + 0.03, WOOD));
      // traverse d'imposte ; sur la porte centrale, large bandeau de bois portant « JANSON DE SAILLY » en lettres dorées
      DA[3].push(x === 0 ? quad(x - 1.02, 3.14, x + 1.02, 3.5, AZ + 0.03, WOOD_D) : quad(x - 1.02, 3.38, x + 1.02, 3.48, AZ + 0.03, WOOD_D), quad(x - 0.02, 0.3, x + 0.02, x === 0 ? 3.14 : 3.38, AZ + 0.03, WOOD_D));
      for (const u of [-1, 1]) DA[3].push(quad(x + u * 0.5 - 0.35, 0.6, x + u * 0.5 + 0.35, 1.6, AZ + 0.03, WOOD_D), quad(x + u * 0.5 - 0.35, 1.9, x + u * 0.5 + 0.35, x === 0 ? 2.95 : 3.1, AZ + 0.03, WOOD_D));
      R.push(P.box([x - 0.22, 4.4, AZ], [x + 0.22, 5.0, AZ + 0.15], STONE_L));
    }
    for (const x of [-4.15, -1.375, 1.375, 4.15]) R.push(P.box([x - 0.24, 0, AZ], [x + 0.24, H1, AZ + 0.14], STONE_L), P.box([x - 0.32, H1 - 0.35, AZ], [x + 0.32, H1, AZ + 0.22], STONE_D));
    R.push(P.box([-4.6, H1, AZ - 0.1], [4.6, H1 + 0.38, AZ + 0.3], STONE_L));
    // étage : fenêtres à persiennes sur allèges ajourées, statues des Lettres et des Sciences
    for (const x of [-1.3, 1.3]) {
      DA[1].push(quad(x - 1.0, 5.5, x + 1.0, 6.2, AZ + 0.01, STONE_D), quad(x - 1.0, 6.3, x + 1.0, 8.95, AZ + 0.01, STONE_D));
      for (let j = 0; j < 4; j++) DA[2].push(circle(x - 0.66 + j * 0.44, 5.85, 0.16, AZ + 0.02, '#8d8473', 6));
      DA[2].push(quad(x - 0.8, 6.4, x - 0.02, 8.8, AZ + 0.02, SHUTTER), quad(x + 0.02, 6.4, x + 0.8, 8.8, AZ + 0.02, SHUTTER));
      for (let y = 6.6; y < 8.7; y += 0.22) DA[3].push(quad(x - 0.75, y, x + 0.75, y + 0.04, AZ + 0.03, '#cfc8b8'));
      R.push(P.box([x - 1.1, 6.2, AZ], [x + 1.1, 6.32, AZ + 0.2], STONE_L));
    }
    for (const x of [-3.35, 3.35]) {
      R.push(P.box([x - 0.42, H1 + 0.38, AZ], [x + 0.42, 6.2, AZ + 0.45], STONE_L));
      R.push(P.cyl(x, AZ + 0.22, 0.3, 0.2, 6.2, 7.9, '#ddd6c8', 7), P.cyl(x, AZ + 0.22, 0.2, 0.16, 7.9, 8.5, '#ddd6c8', 7), P.sphere([x, 8.72, AZ + 0.22], 0.17, '#e3dccf', 6));
      R.push(P.box([x + (x < 0 ? 0.15 : -0.45), 7.4, AZ + 0.3], [x + (x < 0 ? 0.45 : -0.15), 7.75, AZ + 0.45], '#d4ccbd')); // attribut (livre, globe)
    }
    DA[1].push(quad(-3.4, 9.05, 3.4, 9.6, AZ + 0.01, STONE_L)); // bandeau de la devise
    R.push(P.box([-4.6, H2, AZ - 0.1], [4.6, H2 + 0.5, AZ + 0.5], STONE_L));
    // drapeaux
    DA[3].push(quad(0.08, 5.6, 0.3, 6.9, AZ + 0.05, '#2b4fa0'), quad(0.3, 5.6, 0.52, 6.9, AZ + 0.05, '#f2f2f2'), quad(0.52, 5.6, 0.74, 6.9, AZ + 0.05, '#d23b3b'), quad(-0.74, 5.6, -0.08, 6.9, AZ + 0.05, '#20409a'));
    // attique et horloge
    DA[1].push(quad(-3.0, 10.65, 3.0, 11.25, AZ + 0.06, STONE_L), circle(-3.3, 10.95, 0.28, AZ + 0.06, STONE_D, 10), circle(3.3, 10.95, 0.28, AZ + 0.06, STONE_D, 10));
    DA[1].push(circle(0, 12.3, 0.72, AZ + 0.01, STONE_L, 16));
    DA[2].push(circle(0, 12.3, 0.58, AZ + 0.02, '#f6f2e8', 16));
    DA[3].push(poly([[-0.03, 12.3], [0.03, 12.3], [0.03, 12.72], [-0.03, 12.72]], AZ + 0.03, '#2a2a2a'), poly([[0, 12.27], [0.36, 12.12], [0.38, 12.17], [0, 12.33]], AZ + 0.03, '#2a2a2a'));

    // --- grille à lances sur mur bahut, piliers d'entrée ---
    for (const [a, b] of [[XW, -1.5], [1.5, XE]]) {
      R.push(cut(a, b, 6, (u, v) => P.box([u, 0, FENCE - 0.15], [v, 0.5, FENCE + 0.15], STONE_D)));
      for (let x = a + 0.12; x < b; x += 0.24) R.push(poly([[x - 0.018, 0.5], [x + 0.018, 0.5], [x + 0.018, 2.25], [x + 0.05, 2.25], [x, 2.42], [x - 0.05, 2.25], [x - 0.018, 2.25]], FENCE, IRON)); // barreau et sa lance, d'un seul tenant
      R.push(band(a, b, 0.62, 0.68, FENCE, IRON, 6), band(a, b, 2.05, 2.11, FENCE, IRON, 6));
    }
    for (const sd of [-1, 1]) R.push(P.box([sd * 1.5 - 0.22, 0, FENCE - 0.22], [sd * 1.5 + 0.22, 2.5, FENCE + 0.22], STONE_D), P.box([sd * 1.5 - 0.28, 2.5, FENCE - 0.28], [sd * 1.5 + 0.28, 2.65, FENCE + 0.28], STONE_L));
    // fleurs au pied de la grille : touffes plantées derrière le mur bahut, qui passent entre les barreaux
    const FLEURS = ['#e0475a', '#f2c94c', '#b06ad9', '#f6f2ea', '#ef8a3c'];
    for (const [a, b] of [[XW + 0.6, -2.2], [2.2, XE - 0.6]]) for (let x = a; x < b; x += 1.3 + SX.hash(x * 3.1) * 0.9) {
      const n = 3 + Math.floor(SX.hash(x * 7.7) * 3), c = FLEURS[Math.floor(SX.hash(x * 1.3) * FLEURS.length)];
      for (let k = 0; k < n; k++) {
        const fx = x + (k - n / 2) * 0.12, fy = 0.62 + 0.25 * SX.hash(x + k * 2.3), fz = FENCE - 0.22;
        R.push(quad(fx - 0.006, 0.45, fx + 0.006, fy, fz, '#4f7a3f'), poly([...Array(4).keys()].map((j) => [fx + 0.02 * Math.cos(j * 1.57), fy + 0.02 * Math.sin(j * 1.57)]), fz + 0.015, '#f7d35a'), poly([...Array(5).keys()].map((j) => [fx + 0.06 * Math.cos(j * 1.2566), fy + 0.06 * Math.sin(j * 1.2566)]), fz + 0.01, c));
      }
    }
    // façade : refends verticaux du bossage (en quinconce), denticules sous la corniche, mascarons des clés d'arc,
    // garde-corps en fer forgé devant les fenêtres de l'étage
    for (const [u, v] of [[XW, -4.4], [4.4, XE]]) {
      for (let y = 0.5, row = 0; y < H1 - 0.2; y += 0.45, row++) for (let x = u + (row % 2) * 0.6; x < v; x += 1.2) if (!BAYS.some((bx) => Math.abs(x - bx) < 1.25)) D[0].push(quad(x - 0.025, y + 0.05, x + 0.025, y + 0.45, FZ + 0.004, JOINT));
      for (let x = u + 0.15; x < v; x += 0.35) D[3].push(quad(x - 0.09, H2 + 0.42, x + 0.09, H2 + 0.6, FZ + 0.41, STONE_D));
    }
    for (const x of BAYS) {
      D[3].push(poly([[x - 0.13, 4.25], [x + 0.13, 4.25], [x + 0.1, 4.6], [x, 4.68], [x - 0.1, 4.6]], FZ + 0.125, '#cdbfa4')); // mascaron
      D[3].push(quad(x - 0.62, 6.3, x + 0.62, 6.34, FZ + 0.035, IRON), quad(x - 0.62, 6.78, x + 0.62, 6.82, FZ + 0.035, IRON));
      for (let u = -0.56; u <= 0.57; u += 0.16) D[3].push(quad(x + u - 0.012, 6.3, x + u + 0.012, 6.82, FZ + 0.035, IRON));
    }
    // sortie du métro : socles des tiges, feuilles de fonte au départ de la crosse, volutes de l'enseigne, rivets du cadre,
    // dalles autour de la trémie, bornes et potelets
    for (const sd of [-1, 1]) {
      const x = sd < 0 ? -12.5 : -10.5;
      MT.push(P.box([x - 0.09, 0, -3.89], [x + 0.09, 0.22, -3.71], GV), P.box([x - 0.06, 0.22, -3.86], [x + 0.06, 0.3, -3.74], GV));
      for (let k = 0; k < 3; k++) MT.push(poly([[x - 0.02, 2.2 + k * 0.18], [x + sd * 0.16, 2.28 + k * 0.18], [x + sd * 0.05, 2.36 + k * 0.18]], -3.79, '#4f7457'));
      MT.push(poly([...Array(8).keys()].map((j) => [(sd < 0 ? -12.42 : -10.58) + sd * 0.12 * Math.cos(j * 0.785) - sd * 0.12, 2.51 + 0.12 * Math.sin(j * 0.785)]), -3.78, GV)); // volute
    }
    for (let x = -12.3; x < -10.6; x += 0.2) MT.push(quad(x - 0.012, 2.315, x + 0.012, 2.335, -3.785, '#8fae94'), quad(x - 0.012, 2.685, x + 0.012, 2.705, -3.785, '#8fae94'));
    for (let z = -7.8; z < -3.4; z += 0.6) G.push(flat(-13.2, z, -12.6, z + 0.02, '#77726a', 0.006), flat(-10.4, z, -9.8, z + 0.02, '#77726a', 0.006));
    for (const z of [-2.8, -1.6]) MT.push(P.cyl(-12.2, z, 0.07, 0.06, 0, 0.75, '#3b4a40', 6), P.sphere([-12.2, 0.78, z], 0.075, '#3b4a40', 5)); // potelets
    // jardinet : arbustes et deux arbres ; lampadaires à crosse
    for (const x of [-8.5, -4.5, 4.5, 9.5, 17, 22]) R.push(M.ell([x, 0.55, 0.4], 0.9, 0.6, 0.55, '#4f7a3f', 6));
    R.push(tree(12.5, 0.5));
    for (const [x, z, dx, dz] of [[-6, 5.6, 0, 1], [9, 5.6, 0, 1], [AV1 + 0.4, -5.6, -1, 0]]) {
      R.push(P.cyl(x, z, 0.08, 0.06, 0, 4.6, '#26332c', 6), P.box([x - 0.04 + Math.min(0, dx), 4.5, z - 0.04 + Math.min(0, dz)], [x + 0.04 + Math.max(0, dx), 4.58, z + 0.04 + Math.max(0, dz)], '#26332c'));
      R.push(P.box([x + dx - 0.16, 4.15, z + dz - 0.16], [x + dx + 0.16, 4.5, z + dz + 0.16], '#26332c'), glow(P.box([x + dx - 0.12, 4.0, z + dz - 0.12], [x + dx + 0.12, 4.15, z + dz + 0.12], '#fff1c2')));
    }

    // --- l'avenue Henri-Martin : arbres d'alignement, immeuble haussmannien d'en face ---
    for (let z = -19; z < 5; z += 6) R.push(tree(AV0 - 1.2, z, 1.1));
    const HX = AV0 - 4; // façade de l'immeuble sur l'avenue
    W.push(bandZ(ZB, FZ, 0, 17, HX, '#ece2cf', 6), band(-40, HX, 0, 17, FZ, '#ece2cf', 6));
    for (let k = 0; k < 6; k++) { // étages : fenêtres, balcons filants aux 2e et 5e
      const y = 1.2 + k * 2.7;
      for (let z = -3; z > ZB + 1; z -= 2.6) D[2].push(quadZ(z - 0.55, y, z + 0.55, y + 1.8, HX + 0.02, k === 0 ? '#5a4a3a' : GLASS));
      if (k === 2 || k === 5) D[3].push(bandZ(ZB, FZ, y - 0.1, y + 0.35, HX + 0.05, IRON, 8));
    }
    R.push(P.transform(P.prism([[0, 17], [HX - (-40), 17], [HX - (-40), 20], [1.4, 20]].map(([u, y]) => [u, y]), ZB, FZ, SLATE), { t: [-40, 0, 0] }));

    const merge = (arr) => P.merge(...arr);
    LAYERS = { back: [merge(MU), merge(G), merge(W), ...D.map(merge), merge(RW), merge(A), ...DA.map(merge)], relief: merge(R), metro: merge(MT) };
    return LAYERS;
  };
  SX.jansonDecor = () => { const L = SX.jansonLayers(); return P.merge(...L.back, L.relief, L.metro); };

  // Trajet de Sixtine. Avec `rer` (rentrée 2023) : elle monte l'escalier de la bouche de RER, remonte l'avenue,
  // tourne dans la rue de la Pompe, puis passe le portail. Sinon : arrivée par le trottoir de la rue de la Pompe.
  // Trajet de Sixtine : segments parcourus à vitesse constante (marche 1,6 m/s, escalier 1,1 m/s), quarts de tour
  // de 0,4 s ; la phase des pas suit la distance parcourue (3,5 rad/m), pour que les pieds ne glissent pas.
  const WALK = 1.6, STAIRS = 1.1, STRIDE = 3.5, TURN = 0.4;
  const ROUTES = {
    rer: { from: [-11.5, -1.6, -7.3], ry: 0, legs: [{ to: [-11.5, 0, -4], v: STAIRS }, { to: [-11.5, 0, 3.6] }, { ry: Math.PI / 2 }, { to: [0, 0, 3.6] }, { ry: Math.PI }, { to: [0, 0, 0.5] }] },
    rue: { from: [-6, 0, 3.6], ry: Math.PI / 2, legs: [{ to: [0, 0, 3.6] }, { ry: Math.PI }, { to: [0, 0, 0.5] }] },
  };
  SX.jansonPose = function (t, rer) {
    const r = ROUTES[rer ? 'rer' : 'rue'];
    let p = r.from.slice(), ry = r.ry, dist = 0;
    for (const leg of r.legs) {
      if (leg.ry !== undefined) {
        if (t < TURN) return { x: p[0], y: p[1], z: p[2], ry: ry + (leg.ry - ry) * ease(t / TURN), walk: dist * STRIDE + t * 4 };
        t -= TURN; ry = leg.ry; continue;
      }
      const len = Math.hypot(leg.to[0] - p[0], leg.to[1] - p[1], leg.to[2] - p[2]), d = len / (leg.v || WALK);
      if (t < d) { const k = t / d; return { x: p[0] + (leg.to[0] - p[0]) * k, y: p[1] + (leg.to[1] - p[1]) * k, z: p[2] + (leg.to[2] - p[2]) * k, ry, walk: (dist + len * k) * STRIDE }; }
      t -= d; dist += len; p = leg.to.slice();
    }
    return { x: p[0], y: p[1], z: p[2], ry };
  };

  // Instant où Sixtine, après son dernier virage, se trouve face à la porte, dans l'axe de l'entrée.
  SX.jansonDevantPorte = (rer) => {
    const r = ROUTES[rer ? 'rer' : 'rue'];
    let p = r.from.slice(), t = 0;
    for (const leg of r.legs) {
      if (leg.ry !== undefined) { t += TURN; if (leg.ry === Math.PI) return t; continue; }
      t += Math.hypot(leg.to[0] - p[0], leg.to[1] - p[1], leg.to[2] - p[2]) / (leg.v || WALK); p = leg.to.slice();
    }
    return t;
  };
  // Mots de la prépa visibles à l'instant t ([{ i, u }], u de 0 à 1) : ils surgissent un à un dès que Sixtine est
  // devant la porte, et tous ont disparu avant la fin du plan (fin).
  SX.jansonMots = (rer, t, n, fin) => {
    const t0 = SX.jansonDevantPorte(rer), win = fin - 0.15 - t0, life = Math.min(2.2, win * 0.55);
    const step = n > 1 ? Math.min(0.6, (win - life) / (n - 1)) : 0, out = [];
    for (let i = 0; i < n; i++) { const u = (t - t0 - i * step) / life; if (u >= 0 && u < 1) out.push({ i, u }); }
    return out;
  };

  // Caméra des plans devant Janson. Sortie du métro (rer) : d'abord au-dessus de la bouche, en plongée sur les marches
  // que Sixtine monte, puis le drone (7 m au plus) recule vers l'angle de l'avenue et redescend vers l'entrée.
  // Pendant l'arrêt du coupé (11 à 13,5 s), il recule vers le trottoir d'en face et vise entre Sixtine et le coupé.
  // Rentrées : plan large depuis le trottoir d'en face, puis on suit Sixtine jusqu'à la porte.
  SX.jansonCamera = (t, rer) => {
    const s = SX.jansonPose(Math.max(0, t), rer), S = [s.x, s.y + 1.2, s.z];
    if (rer) {
      const pos = keyed(t, [[0, [-11.5, 2.5, -2.4]], [3.0, [-11.2, 3.2, -1.0]], [6.0, [-19, 6.8, 7]], [8.2, [-20, 6, 13.5]], [11, [-13, 5.5, 17]], [13.4, [-8, 5, 16.5]], [16.0, [-1.5, 3.5, 10]], [18, [1.2, 1.6, 7.2]]], S);
      const aim = keyed(t, [[0, [-11.5, -1.0, -6.4]], [2.6, 'S'], [14.6, 'S'], [16.2, [0, 5.5, AZ]], [18, [0, 3.0, AZ]]], S);
      const off = keyed(t, [[9.5, [0, 0, 0]], [11, [3, -0.3, 1.5]], [13.5, [3, -0.3, 1.5]], [15, [0, 0, 0]]], S); // visée entre Sixtine et le coupé
      return P.camera(pos, aim.map((v, i) => v + off[i]), 55);
    }
    const k1 = ease(t / 2.4), k2 = ease((t - 2.4) / 4.2);
    const pos = lerp(lerp([-4, 2.4, 16.5], [-6.5, 1.9, 9.5], k1), [1.2, 1.6, 7.2], k2);
    const aim = lerp(lerp([-1.5, 6.6, FZ], [s.x, 1.6, s.z], k1), [0, 3.0, AZ], ease((t - 3.5) / 3));
    return P.camera(pos, aim, 55);
  };

  // Retire les faces entièrement sous le sol (personnage qui sort de la bouche de métro).
  const aboveGround = (m) => ({ verts: m.verts, faces: m.faces.filter((f) => f.i.some((i) => m.verts[i][1] > -0.02)) });

  // Interpolation entre images clés [t, valeur] ; une valeur 'S' désigne la position de Sixtine.
  function keyed(t, keys, S) {
    const val = (v) => (v === 'S' ? S : v);
    if (t <= keys[0][0]) return val(keys[0][1]);
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b] = keys[i];
      return lerp(val(a), val(b), ease((t - t0) / (t1 - t0)));
    }
    return val(keys[keys.length - 1][1]);
  }

  // Texte posé à plat sur la façade, entre deux points projetés.
  function engrave(g, cam, str, x0, x1, y, z, color, chars) {
    const l = P.project([x0, y, z], cam), r = P.project([x1, y, z], cam);
    if (!l || !r) return;
    const sc = Math.abs(r[0] - l[0]) / (chars * 6);
    if (sc <= 0.12) return;
    // lettres en perspective sur le plan de la façade (z constant), centrées sur la ligne y
    const h = (x1 - x0) / chars * 8 / 6, n = [...str].length, w = (x1 - x0) * n / chars, xa = (x0 + x1) / 2 - w / 2;
    SX.textPlane(g, str, (u, v) => P.project([xa + w * u, y + h * (0.5 - v), z], cam), { color });
  }

  // Passants (silhouettes génériques) qui marchent sur les trottoirs, sous la pluie, certains sous un parapluie ;
  // un coupé sportif qui passe dans la rue de la Pompe à partir de voitureT0. Positions calculées à partir du temps.
  const PASSANTS = [
    { seed: 11, p0: [-31, 0, 5.6], dir: [1, 0, 0], v: 1.3, umb: '#2a3e5a' }, { seed: 12, p0: [9, 0, 4.9], dir: [-1, 0, 0], v: 1.2 },
    { seed: 13, p0: [-25, 0, -20], dir: [0, 0, 1], v: 1.1, umb: '#7a2a2a' }, { seed: 14, p0: [-24.4, 0, 8], dir: [0, 0, -1], v: 1.25, umb: '#1d1d22' },
  ];
  SX.jansonPassants = (t) => PASSANTS.map((p) => ({ ...p, pos: [p.p0[0] + p.dir[0] * p.v * t, 0, p.p0[2] + p.dir[2] * p.v * t], ry: Math.atan2(p.dir[0], p.dir[2]), walk: t * p.v * 4.2 }));
  // Coupé : circulation à droite. La rue de la Pompe longe x ; le lycée est du côté −z, la chaussée va de z = 6,15 (bordure
  // du trottoir du lycée) à z = 18. Pour qui roule vers −x, la droite est −z : le coupé descend la rue de +x vers −x sur
  // la voie côté lycée (z = 7,5), à 30 km/h. t0 : instant où il passe devant la bouche de métro (x = −12).
  // arret = { x, t1, t2, tb, ta } : il freine pendant tb s pour s'arrêter en x à t1, attend jusqu'à t2, puis repart en ta s.
  // Vitesse en demi-cosinus (V (1 + cos) / 2 au freinage) : ni à-coup au début du freinage ni à l'arrêt.
  const AUTO = { v: 8.3, z: 7.5, x0: 28, x1: -50 };
  SX.JANSON_VOITURE_T0 = 1.85; // rentrées 2024 et 2025 : il passe devant la caméra vers 1 s, quand elle est encore loin de la chaussée
  SX.JANSON_ARRET = { x: -0.6, t1: 11, t2: 13.5, tb: 3.5, ta: 3 }; // rentrée 2023 : arrêt devant la porte, juste avant le passage piéton (x de −8,5 à −3,55)
  SX.jansonVoiture = (t, t0, arret) => {
    const V = AUTO.v;
    let x = -12 - V * (t - t0), v = V, frein = false;
    if (arret) {
      const { x: xs, t1, t2, tb = 3.5, ta = 3 } = arret, db = V * tb / 2, da = V * ta / 2;
      if (t < t1 - tb) x = xs + db + V * (t1 - tb - t);
      else if (t < t1) { const u = t - t1 + tb; x = xs + db - V * (u / 2 + tb / (2 * Math.PI) * Math.sin(Math.PI * u / tb)); v = V * (1 + Math.cos(Math.PI * u / tb)) / 2; frein = true; }
      else if (t < t2) { x = xs; v = 0; frein = true; }
      else if (t < t2 + ta) { const u = t - t2; x = xs - V * (u / 2 - ta / (2 * Math.PI) * Math.sin(Math.PI * u / ta)); v = V * (1 - Math.cos(Math.PI * u / ta)) / 2; frein = u < 0.25; }
      else x = xs - da - V * (t - t2 - ta);
    }
    return { pos: [x, 0, AUTO.z], dir: [-1, 0, 0], ry: -Math.PI / 2, wheel: (AUTO.x0 - x) / 0.34, v, frein, visible: x < AUTO.x0 && x > AUTO.x1 };
  };
  const passants = (t) => SX.jansonPassants(t).map((p) => P.transform(M.person(p.seed, { walk: p.walk, umbrella: p.umb }), { ry: p.ry, t: p.pos }));
  // Coupé à l'instant t, vu de cam : maillage (détaillé à moins de 22 m), ombre au sol, options du vernis.
  // Feux stop (repère du coupé, poupe vers −z) : deux pavés vifs aux extrémités du bandeau arrière, un peu en saillie
  // pour passer devant lui, et un troisième feu au-dessus de la lunette.
  const STOP = '#ff2a1c';
  const feuxStop = () => P.merge(
    ...[-1, 1].map((sd) => P.box([sd > 0 ? 0.4 : -0.68, 0.682, -2.302], [sd > 0 ? 0.68 : -0.4, 0.726, -2.286], STOP, { e: true })),
    P.box([-0.2, 1.03, -1.86], [0.2, 1.05, -1.84], STOP, { e: true }),
  );
  const coupeVu = (t, t0, cam, lights, arret) => {
    const v = SX.jansonVoiture(t, t0, arret);
    if (!v.visible) return null;
    const lod = Math.hypot(v.pos[0] - cam.pos[0], v.pos[1] - cam.pos[1], v.pos[2] - cam.pos[2]) > 22 ? 1 : 0, tr = { ry: v.ry, t: v.pos };
    const m = M.coupe({ wheel: v.wheel, lights, lod }), w = P.transform(m, tr);
    w.marks = m.marks;
    return { mesh: w, stop: v.frein ? P.transform(feuxStop(), tr) : null, ombre: P.transform(M.coupe.ombre({ lights }), tr), o: { lights, lod } };
  };

  // Une rentrée devant Janson. o = { year, conf, beast, rer, words, meshes(t, s), overlay(g, t, cam, s) }.
  const hexRgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mixHex = (a, b, k) => '#' + hexRgb(a).map((v, i) => Math.round(v + (hexRgb(b)[i] - v) * Math.max(0, Math.min(1, k))).toString(16).padStart(2, '0')).join('');
  // Éclair des rentrées : deux flashs rapprochés à 1,5 s (1 au plus fort, 0 sinon).
  SX.rentreeEclair = (t) => Math.max(0, 1 - Math.abs(t - 1.52) / 0.06, 0.7 - Math.abs(t - 1.74) / 0.05);
  SX.janson = function (g, t, api, o) {
    // ciel bas de septembre, gris de pluie
    const dawn = o.rer ? 1 - ease((t - 3) / 6) : 0; // tôt le matin : il fait encore un peu sombre
    const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, SX.H) : null;
    const grave = o.grave || 0, sombre = (c) => mixHex(c, '#141823', grave * 0.75); // ciel d'orage aux rentrées
    if (sky) { sky.addColorStop(0, sombre(dawn > 0.5 ? '#3a4350' : '#5f6974')); sky.addColorStop(1, sombre(dawn > 0.5 ? '#6e6a6a' : '#8d97a1')); g.fillStyle = sky; } else g.fillStyle = sombre('#76808a');
    g.fillRect(0, 0, SX.W, SX.H);
    const pose = (u) => SX.jansonPose(Math.max(0, u), o.rer);
    const s = pose(t), b = pose(t - 0.45), e = pose(t - 0.8), L = SX.jansonLayers();
    const at = (p, dx, dz) => [p.x + dx * Math.cos(p.ry) + dz * Math.sin(p.ry), p.y, p.z - dx * Math.sin(p.ry) + dz * Math.cos(p.ry)];
    const meshes = [L.relief, ...(o.rer ? [L.metro] : []),
      aboveGround(P.transform(M.sixtine({ outfit: 'chemise', walk: s.walk, conf: o.conf, beast: o.beast }), { ry: s.ry, t: [s.x, s.y, s.z] })),
      aboveGround(P.transform(M.cat('bridget', { tail: t * 3 }), { ry: b.ry, t: at(b, -0.35, -0.3) })),
      aboveGround(P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { ry: e.ry, t: at(e, 0.3, -0.35) }))]
      .concat(o.meshes ? o.meshes(t, s) : [], passants(t));
    const cam = SX.jansonCamera(t, o.rer); // plan large depuis le trottoir d'en face, puis on suit Sixtine jusqu'à la porte
    // le coupé (phares allumés à l'aube et sous l'orage) ; bruitage quand il passe à la hauteur de la caméra
    const t0 = o.voitureT0 ?? SX.JANSON_VOITURE_T0, auto = coupeVu(t, t0, cam, dawn > 0.05 || grave > 0.05, o.voitureArret);
    if (auto) meshes.push(auto.mesh);
    if (auto && auto.stop) meshes.push(auto.stop);
    const va = SX.jansonVoiture(t, t0, o.voitureArret), vx = va.pos[0]; // pas de souffle tant qu'il roule au pas
    if (!api.still && va.v > 5 && vx < cam.pos[0] + 3 && vx > cam.pos[0] - 6 && !api.fired.has('voiture' + (o.year || ''))) { api.fired.add('voiture' + (o.year || '')); api.audio.sfx('whoosh'); }

    const ro = { light: [0.3, 0.8, 0.55], ambient: 0.42 - 0.2 * grave, fog: sombre('#7e8893'), fogFar: 70 }; // temps couvert
    for (const m of L.back) P.render(g, [m], cam, ro); // du plus lointain au plus proche
    if (auto) P.render(g, [auto.ombre], cam, ro); // ombre du coupé, sous tout le reste
    P.render(g, meshes, cam, ro);
    if (auto) M.coupe.vernis(g, auto.mesh, cam, auto.o);
    if (auto && auto.stop && cam.pos[0] > vx + 2.3) for (const zf of [-0.54, 0.54]) { // halo des feux stop, vus de l'arrière seulement
      const p = P.project([vx + 2.31, 0.7, AUTO.z + zf], cam);
      if (!p || p[2] <= 0) continue;
      const r = Math.min(10, 40 / p[2]), h = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      h.addColorStop(0, 'rgba(255,60,40,0.55)'); h.addColorStop(1, 'rgba(255,60,40,0)');
      g.fillStyle = h; g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.fill();
    }
    // inscriptions
    engrave(g, cam, SX.copy.jansonFronton, -2.9, 2.9, 10.95, AZ + 0.07, '#7a6f5e', 12);
    engrave(g, cam, SX.copy.jansonDevise, -3.3, 3.3, 9.33, AZ + 0.02, '#7a6f5e', 30);
    engrave(g, cam, SX.copy.jansonNumero, -0.3, 0.3, 3.75, AZ + 0.04, '#e2bd57', 3);
    engrave(g, cam, SX.copy.jansonPorte, -0.95, 0.95, 3.33, AZ + 0.04, '#e2bd57', 17); // au-dessus de la porte, comme sur la photo
    engrave(g, cam, SX.copy.metroEnseigne, -12.3, -10.7, 2.51, -3.77, '#2c4a35', 13);
    if (o.rer) engrave(g, cam, SX.copy.stationNom, -9.98, -8.82, 1.925, -4.57, '#ffffff', 15);
    // lampadaire encore allumé près de la bouche de métro : halo
    const lamp = o.rer && P.project([-13.6, 4.07, -5.6], cam);
    if (lamp) {
      const r = Math.min(28, 260 / lamp[2]), h = g.createRadialGradient(lamp[0], lamp[1], 0, lamp[0], lamp[1], r);
      h.addColorStop(0, `rgba(255,228,160,${0.75 * (0.4 + 0.6 * dawn)})`); h.addColorStop(1, 'rgba(255,228,160,0)');
      g.fillStyle = h; g.beginPath(); g.arc(lamp[0], lamp[1], r, 0, Math.PI * 2); g.fill();
    }
    SX.rain(g, t, 110 + 90 * grave, grave ? { speed: 260 + 140 * grave, wind: 0.25 + 0.2 * grave } : undefined);
    g.fillStyle = `rgba(20,28,40,${0.12 + 0.22 * dawn})`; g.fillRect(0, 0, SX.W, SX.H); // voile sombre, plus dense à l'aube
    if (grave > 0) { // gravité du moment : voile bleu nuit, vignette qui resserre le cadre sur la porte, éclair
      g.fillStyle = `rgba(10,14,30,${0.3 * grave})`; g.fillRect(0, 0, SX.W, SX.H);
      const v = g.createRadialGradient ? g.createRadialGradient(SX.W / 2, SX.H * 0.45, 40, SX.W / 2, SX.H * 0.45, 200) : null;
      if (v) { v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${0.75 * grave})`); g.fillStyle = v; g.fillRect(0, 0, SX.W, SX.H); }
      const flash = SX.rentreeEclair(t) * grave;
      if (flash > 0) { g.fillStyle = `rgba(235,240,255,${0.7 * flash})`; g.fillRect(0, 0, SX.W, SX.H); }
    }
    if (o.overlay) o.overlay(g, t, cam, s);
    // les mots de la prépa surgissent au-dessus de sa tête
    const head = P.project([s.x, s.y + 1.95, s.z], cam), words = o.words || SX.copy.prepaMots;
    if (head) SX.jansonMots(o.rer, t, words.length, o.fin).forEach(({ i, u }) => { // seulement devant la porte
      const m = words[i];
      if (!api.still && !api.fired.has('mot' + (o.year || '') + i)) { api.fired.add('mot' + (o.year || '') + i); api.audio.sfx('coin'); }
      const a = u < 0.15 ? u / 0.15 : u > 0.8 ? (1 - u) / 0.2 : 1;
      g.save(); g.globalAlpha = a;
      SX.text(g, m, head[0] + (i % 2 ? 26 : -26), head[1] - 10 - u * 26, { align: 'center', color: ['#7fd6ff', '#ffd34e', '#ff9f7a', '#9ff59a'][i % 4], shadow: '#1a1423' });
      g.restore();
    });
    // l'année, en grand, puis la légende
    const ya = t < 0.3 ? 0 : t < 0.6 ? (t - 0.3) / 0.3 : t > 2.6 ? Math.max(0, (3.0 - t) / 0.4) : 1;
    if (ya > 0) { g.save(); g.globalAlpha = ya; SX.text(g, String(o.year), SX.W / 2, 34, { scale: 4, align: 'center', color: '#e2bd57', shadow: '#1a1423' }); g.restore(); }
    SX.caption(g, SX.copy.rentrees[o.year], t, { delay: 0.3, y: 4 });
    return cam;
  };
})(globalThis.SX);
