// Formules qui jaillissent de la tête de Sixtine, matrice qui se diagonalise, terminal Python.
(function (SX) {
  SX.KIND_COLOR = { maths: '#7fd6ff', algebre: '#b69cff', physique: '#ffd34e', chimie: '#7cf0a0', bio: '#ff9fb8' };

  // Formules émises depuis (x, y) : la formule i part à i / rate s, monte de 60 unités en 2,5 s en s'estompant.
  // Renvoie le nombre de formules dessinées.
  SX.drawFormulas = (g, x, y, local, rate, o = {}) => {
    const list = SX.copy.formules, life = 2.5, scale = o.scale || 0.8;
    let n = 0;
    for (let i = 0; i < 200; i++) {
      const t0 = i / rate;
      if (t0 >= local) break;
      const u = (local - t0) / life;
      if (u >= 1) continue;
      const f = list[i % list.length], dx = (SX.hash(i * 3.7) - 0.5) * (o.spread || 120);
      g.save(); g.globalAlpha = Math.min(1, u * 6) * (1 - u * u);
      SX.text(g, f.s, x + dx * u, y - 60 * u, { scale: scale * (0.8 + 0.4 * u), align: 'center', font: 'math', color: SX.KIND_COLOR[f.k], shadow: 'rgba(0,0,0,0.6)' });
      g.restore(); n++;
    }
    return n;
  };

  // Matrice 3×3 qui se diagonalise : k = 0 (A) → 1 (D = diag(5, 3, 1)).
  const A = [[3, 1, 1], [1, 3, 1], [1, 1, 3]], D = [5, 2, 2];
  SX.drawMatrix = (g, x, y, k) => {
    const c = 14, col = SX.KIND_COLOR.algebre;
    g.fillStyle = col; // crochets
    for (const sx of [x - 4, x + 3 * c + 1]) { g.fillRect(sx, y - 2, 1, 3 * c); g.fillRect(sx + (sx < x ? 0 : -2), y - 2, 3, 1); g.fillRect(sx + (sx < x ? 0 : -2), y + 3 * c - 3, 3, 1); }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const v = k >= 1 ? (i === j ? D[i] : 0) : A[i][j];
      g.save(); g.globalAlpha = i === j || k < 0.5 ? 1 : Math.max(0.35, 1 - (k - 0.5));
      SX.text(g, String(v), x + j * c + c / 2 - 2, y + i * c, { font: 'math', color: i === j && k >= 1 ? '#ffd34e' : col });
      g.restore();
    }
    SX.text(g, k >= 1 ? 'D = P⁻¹AP' : 'A', x + 3 * c + 8, y + c, { font: 'math', color: col });
  };

  // Terminal : SX.copy.python tapé à 30 caractères par seconde, curseur clignotant.
  SX.drawTerminal = (g, x, y, elapsed) => {
    const lines = SX.copy.python;
    g.fillStyle = 'rgba(10,14,20,0.88)'; g.fillRect(x, y, 150, 8 + lines.length * 10);
    g.fillStyle = '#3ecf5a'; g.fillRect(x, y, 150, 2);
    let left = Math.floor(elapsed * 30);
    lines.forEach((ln, i) => {
      if (left <= 0) return;
      const s = ln.slice(0, left); left -= ln.length;
      SX.text(g, (i ? '' : '') + s, x + 4, y + 5 + i * 10, { font: 'code', scale: 0.8, color: ln.startsWith('print') ? '#ffd34e' : '#d8f5dd' });
    });
    if (Math.floor(elapsed * 2) % 2 === 0) { g.fillStyle = '#d8f5dd'; g.fillRect(x + 4, y + 5 + Math.min(lines.length - 1, Math.floor(elapsed)) * 10 + 7, 4, 1); }
  };
})(globalThis.SX);
