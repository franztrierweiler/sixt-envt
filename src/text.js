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
})(globalThis.SX);
