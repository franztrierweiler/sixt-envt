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
  SX.coursAuTableau = (g, at) => {
    SX.craie(g, at, 'f(x) = x', 150, 8, 1.2); SX.craie(g, at, 'F(x) = x²/2', 150, 30, 1.2);
    const [ax, ay, k] = at(230, 90), [bx] = at(300, 90), [, cy] = at(230, 20);
    g.strokeStyle = 'rgba(232,239,230,0.8)'; g.lineWidth = 0.8 * k * 1.6; g.beginPath(); g.moveTo(ax, cy); g.lineTo(ax, ay); g.lineTo(bx, ay); g.moveTo(ax, ay); g.lineTo(bx - 4, cy + 8); g.stroke();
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
