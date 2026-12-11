// Texte vectoriel lisse. Taille : 8 × scale unités logiques ; y = haut du texte.
globalThis.SX = globalThis.SX || {};
(function (SX) {
  const FAMILY = {
    sans: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    math: '"Cambria Math", "STIX Two Math", "Times New Roman", serif',
    code: 'Consolas, "DejaVu Sans Mono", "Courier New", monospace',
  };

  // Estimation conservatrice de la largeur (mise en page et tests, sans canevas).
  SX.textWidth = (str, scale = 1) => ([...str].length * 6 - 1) * scale;

  const setFont = (g, o) => { const size = 8 * (o.scale || 1), kind = o.font || 'sans'; g.font = (kind === 'math' ? 'italic ' : kind === 'sans' ? 'bold ' : '') + size + 'px ' + FAMILY[kind]; return size; };

  // Largeur réelle (canevas) ou estimée (sans canevas).
  SX.measure = (g, str, o = {}) => { setFont(g, o); const m = g.measureText && g.measureText(str); return m && m.width ? m.width : SX.textWidth(str, o.scale || 1); };

  SX.text = (g, str, x, y, o = {}) => {
    const size = setFont(g, o);
    g.textAlign = o.align === 'center' ? 'center' : o.align === 'right' ? 'right' : 'left';
    g.textBaseline = 'top';
    if (o.shadow) { g.fillStyle = o.shadow; g.fillText(str, x + size * 0.1, y + size * 0.1); }
    g.fillStyle = o.color || '#ffffff';
    g.fillText(str, x, y);
  };

  // Texte posé sur un plan vu en perspective : map(u, v) donne le point écran pour u ∈ [0, 1] le long du texte et
  // v ∈ [0, 1] du haut vers le bas des lettres. Chaque lettre occupe une case égale ; une transformation affine,
  // tirée de trois coins projetés de sa case, la réduit et l'incline comme le plan. Sans `transform` (aperçu),
  // chaque lettre est simplement placée et mise à l'échelle au centre de sa case.
  SX.textPlane = (g, str, map, o = {}) => {
    const ch = [...str], n = ch.length, W0 = 6, H0 = 8;
    setFont(g, { font: o.font, scale: 1 });
    g.fillStyle = o.color || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'top';
    ch.forEach((c, i) => {
      if (c === ' ') return;
      const O = map(i / n, 0), X = map((i + 1) / n, 0), Y = map(i / n, 1);
      if (!O || !X || !Y) return;
      if (g.transform) {
        g.save();
        g.transform((X[0] - O[0]) / W0, (X[1] - O[1]) / W0, (Y[0] - O[0]) / H0, (Y[1] - O[1]) / H0, O[0], O[1]);
        g.fillText(c, W0 / 2, 0);
        g.restore();
      } else {
        const C = map((i + 0.5) / n, 0), sc = Math.hypot(Y[0] - O[0], Y[1] - O[1]) / H0;
        SX.text(g, c, C[0], C[1], { scale: sc, align: 'center', color: o.color, font: o.font });
      }
    });
  };
})(globalThis.SX);
