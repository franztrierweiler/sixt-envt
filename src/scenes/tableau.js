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

  // Dessine la salle (caméra qui s'approche doucement) et renvoie le repère du tableau.
  SX.tableau = function (g, t) {
    const k = Math.min(1, t / 4), cam = P.camera([0.2 - 0.2 * k, 1.55, 3.2 - 1.1 * k], [0, 1.65, BZ], 50);
    g.fillStyle = '#2a2420'; g.fillRect(0, 0, SX.W, SX.H);
    P.render(g, [room], cam, { light: [-0.3, 0.8, 0.6], ambient: 0.55 });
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
    g.save(); g.globalAlpha = alpha; SX.text(g, str, x, y, { scale: s * k, font: 'math', color }); g.restore();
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
