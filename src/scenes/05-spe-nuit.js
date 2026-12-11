// Plan 5 — La spé, la nuit (7 s) : les fenêtres s'éteignent une à une, sauf celle de Sixtine. Les formules jaillissent
// plus vite ; une matrice se diagonalise, un terminal Python calcule ses valeurs propres ; ADN et molécule tournent.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const SA_FENETRE = 3 * 3 + 1;
  // Petits objets 3D qui tournent dans le coin droit : placés par la caméra (à 6 m, 57 unités d'écran par mètre).
  const CAM = P.camera([0, 0, 0], [0, 0, -1], 50);
  SX.defineScene({
    id: 'speNuit', order: 5, duration: 7,
    draw(g, t, api) {
      const [x, y, w] = SX.cour(g, t, { season: 1.2, night: 1, litWindows: Math.max(0, 0.9 - t / 5.5 * 0.9), sixtine: SA_FENETRE });
      SX.drawFormulas(g, x + w / 2, y - 2, t, 2 + t / 7, { scale: 0.7 });
      if (t > 1 && t < 3.4) SX.drawMatrix(g, 14, 30, ease((t - 1) / 1.6));
      if (t > 3) SX.drawTerminal(g, 8, 118, t - 3);
      P.render(g, [P.transform(M.dna(t * 1.5), { s: 0.55, t: [2.15, 0.1, -6] }), P.transform(M.molecule(t), { s: 0.6, t: [2.15, -0.75, -6] })],
        CAM, { light: [0.4, 0.8, 0.6], ambient: 0.6 });
      SX.caption(g, SX.copy.speNuit, t, { delay: 0.2, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
