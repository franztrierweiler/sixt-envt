// Salle de classe et tableau noir en 3D, communs aux plans des intégrales. Le tableau a un repère propre de
// 320 × 120 unités : SX.tableau renvoie at(u, v) → [x, y, k] (point à l'écran et échelle locale) pour y écrire à la craie.
(function (SX) {
  const P = SX.P3;
  const CHALK = SX.CHALK = '#e8efe6';
  const BW = 4, BH = 1.5, BY = 0.95, BZ = -3; // tableau : 4 m × 1,5 m, bas à 0,95 m, contre le mur du fond

  const room = P.merge(
    P.box([-6, 0, -3.2], [6, 3.4, -3.1], '#c9bfa6'), // mur du fond
    P.box([-6, 0, -3.1], [6, 0.9, -3.05], '#a89a7c'), // soubassement
    P.box([-BW / 2 - 0.08, BY - 0.08, -3.08], [BW / 2 + 0.08, BY + BH + 0.08, -3.02], '#6e4626'), // cadre
    P.box([-BW / 2, BY, -3.02], [BW / 2, BY + BH, BZ], '#173326'), // ardoise
    P.box([-BW / 2, BY - 0.1, -3.02], [BW / 2, BY - 0.06, -2.9], '#6e4626'), // rebord
    P.box([-1.4, BY - 0.06, -2.96], [-1.3, BY - 0.03, -2.94], '#e8e2d0'), // craie posée
    P.box([-6, 0, -3.1], [6, 0.02, 4], '#8a6a48'), // parquet
    P.box([-1.4, 0, -1.6], [1.4, 0.75, -1], '#6b4a2a')); // bureau du professeur

  // Le professeur, devant le tableau à gauche : il écrit (bras levé), puis se tourne vers la classe.
  const PROF = [-1.15, 0, -2.55];
  const profPose = (t) => { const k = Math.max(0, Math.min(1, (t - 0.2) / 0.4)); return { ry: -0.9 + 1.25 * k, geste: 0.9 * (1 - k) + 0.35 * Math.max(0, Math.sin(t * 3)) * k }; };
  let camCourante = null;
  SX.tableauCam = () => camCourante;
  // Dessine la salle (caméra qui s'approche doucement) et le professeur ; renvoie le repère du tableau.
  SX.tableau = function (g, t, o = {}) {
    const k = Math.min(1, t / 5), cam = camCourante = P.camera([0.4 - 0.2 * k, 1.55, 3.2 - 1.0 * k], [-0.2, 1.6, BZ], 50);
    g.fillStyle = '#2a2420'; g.fillRect(0, 0, SX.W, SX.H);
    const pose = profPose(t);
    P.render(g, [room, ...(o.prof === false ? [] : [P.transform(SX.M.prof(pose.geste), { ry: pose.ry, t: PROF })])], cam, { light: [-0.3, 0.8, 0.6], ambient: 0.55 });
    const q = (x, y) => P.project([x, y, BZ + 0.001], cam);
    const tl = q(-BW / 2, BY + BH), tr = q(BW / 2, BY + BH), bl = q(-BW / 2, BY), br = q(BW / 2, BY);
    for (let i = 0; i < 50; i++) { // poussière de craie
      const u = SX.hash(i) , v = SX.hash(i + 99), p = [tl[0] + (tr[0] - tl[0]) * u, tl[1] + (bl[1] - tl[1]) * v];
      g.fillStyle = 'rgba(232,239,230,0.06)'; g.fillRect(p[0], p[1], 2, 1);
    }
    const sc = (tr[0] - tl[0]) / 320;
    return (u, v) => {
      const a = u / 320, b = v / 120, top = [tl[0] + (tr[0] - tl[0]) * a, tl[1] + (tr[1] - tl[1]) * a], bot = [bl[0] + (br[0] - bl[0]) * a, bl[1] + (br[1] - bl[1]) * a];
      return [top[0] + (bot[0] - top[0]) * b, top[1] + (bot[1] - top[1]) * b, sc];
    };
  };

  // Texte à la craie à (u, v) du tableau, taille s dans le repère du tableau.
  SX.craie = (g, at, str, u, v, s, color = CHALK, alpha = 1) => {
    const [x, y, k] = at(u, v);
    g.save(); g.globalAlpha = (g.globalAlpha ?? 1) * alpha; SX.text(g, str, x, y, { scale: s * k, font: 'math', color }); g.restore();
  };
  // L'intégrale ne s'écrit plus au tableau : elle flotte devant le professeur, en léger transparent, et dérive
  // doucement. Même repère que le tableau (u de 0 à 320, v de -10 à 80), pour réutiliser craie et signeIntegrale.
  SX.INTEGRALE_ALPHA = 0.55;
  SX.integraleFlot = (t) => (u, v) => {
    const x0 = 150 + 12 * Math.sin(t * 0.9), y0 = 92 + 6 * Math.sin(t * 1.3 + 1), k = 1.1 + 0.06 * Math.sin(t * 0.7);
    return [x0 + (u - 160) * k + 1.2 * Math.sin(t * 2 + v * 0.05), y0 + (v - 30) * k, k];
  };
  // Bulle du professeur, pointée sur sa bouche.
  SX.profDit = (g, s, n) => {
    const q = P.project([PROF[0], 1.6, PROF[2] + 0.1], camCourante);
    if (q) SX.bulle(g, s, q[0] + 40, q[1] - 30, q[0] + 4, q[1] - 6, n);
  };
  // Le cours du professeur, au tableau (à la craie) : quelques lignes et un graphe, pour le décor.
  // Le cours au tableau, à la craie : réduction d'un endomorphisme (matrice, polynôme caractéristique, valeurs et
  // sous-espaces propres, diagonalisation), à gauche et à droite ; le milieu reste dégagé pour l'intégrale qui flotte.
  const matrice = (g, at, u, v, rows, s = 0.8) => {
    const cw = 11 * s, rh = 10 * s, h = rows.length * rh, w = rows[0].length * cw;
    rows.forEach((r, i) => r.forEach((x, j) => SX.craie(g, at, String(x), u + 4 + j * cw, v + i * rh, s)));
    const [, , k] = at(u, v); g.strokeStyle = 'rgba(232,239,230,0.85)'; g.lineWidth = 0.7 * k * 1.6; g.beginPath();
    for (const [x0, d] of [[u, 1], [u + w + 4, -1]]) { const p1 = at(x0 + 2.5 * d, v - 1), p2 = at(x0, v - 1), p3 = at(x0, v + h), p4 = at(x0 + 2.5 * d, v + h); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.lineTo(p4[0], p4[1]); }
    g.stroke();
    return u + w + 8;
  };
  SX.COURS_TABLEAU = ['Soit u ∈ L(E), dim E = 3', 'χA(X) = det(X I₃ − A)', '= X (X − 2)²', 'Sp(A) = {0, 2}', 'Ker(u − 2 id) = Vect(e₁ + e₂, e₃)',
    'rg u + dim Ker u = dim E', 'P⁻¹ A P = D =', 'Aⁿ = P Dⁿ P⁻¹', 'u² = 2u ⇒ E = Ker u ⊕ Im u', 'Tr A = 4,  det A = 0', 'Ker u = Vect(e₁ − e₂)', 'f(x) = x,  F(x) = x²/2'];
  SX.coursAuTableau = (g, at) => {
    const L = SX.COURS_TABLEAU, c = (str, u, v, s = 0.8) => SX.craie(g, at, str, u, v, s);
    c(L[0], 6, 2); c('A = Mat(u) =', 6, 15);
    matrice(g, at, 58, 14, [[1, 1, 0], [1, 1, 0], [0, 0, 2]]);
    c(L[1], 6, 48); c(L[2], 30, 59); c(L[3], 6, 71); c(L[4], 6, 83, 0.7); c(L[5], 6, 95, 0.7); c(L[10], 6, 106, 0.7);
    c(L[6], 200, 2); matrice(g, at, 262, 1, [[0, 0, 0], [0, 2, 0], [0, 0, 2]]);
    c('P =', 200, 40); matrice(g, at, 218, 37, [[1, 1, 0], [-1, 1, 0], [0, 0, 1]], 0.7);
    c(L[7], 200, 66); c(L[8], 200, 78, 0.7); c(L[9], 200, 90); c(L[11], 200, 104, 0.7);
    const [x0, y0, k] = at(196, 0), [, y1] = at(196, 118); // trait vertical qui sépare les colonnes
    g.strokeStyle = 'rgba(232,239,230,0.35)'; g.lineWidth = 0.5 * k * 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.stroke();
  };

  // Signe d'intégrale tracé à la craie (p de 0 à 1), dans le repère du tableau.
  const SIGN = [[157, 11], [155, 8], [152, 8], [150, 11], [149, 17], [148, 40], [147, 63], [146, 69], [143, 72], [140, 72], [139, 69]];
  SX.signeIntegrale = (g, at, p, color = CHALK) => {
    const segs = SIGN.length - 1, upto = p * segs;
    g.strokeStyle = color; g.lineWidth = 2 * at(0, 0)[2]; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i < segs && i < upto; i++) {
      const f = Math.min(1, upto - i), [x0, y0] = SIGN[i], [x1, y1] = SIGN[i + 1];
      const a = at(x0, y0), b = at(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f);
      g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
    }
    g.stroke();
  };
})(globalThis.SX);
