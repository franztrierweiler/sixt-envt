// Surimpressions 2D : légendes, fondus, fractions, photos.
globalThis.SX = globalThis.SX || {};
(function (SX) {
  // Fraction empilée a/b, centrée en x (haut en y).
  SX.frac = (g, a, b, x, y, s, color) => {
    const w = Math.max(SX.textWidth(a, s), SX.textWidth(b, s)) + 2 * s;
    SX.text(g, a, x, y, { scale: s, align: 'center', color });
    g.fillStyle = color; g.fillRect(Math.round(x - w / 2), y + 8 * s, w, Math.max(1, s));
    SX.text(g, b, x, y + 10 * s, { scale: s, align: 'center', color });
  };

  // Bandeau de légende, texte tapé à la machine, centré sur le texte complet.
  SX.caption = (g, str, local, o = {}) => {
    const n = Math.floor(Math.max(0, local - (o.delay || 0)) * 40);
    if (n <= 0) return;
    const y = o.y ?? SX.H - 16, x = SX.W / 2 - SX.measure(g, str) / 2;
    g.fillStyle = 'rgba(10,8,24,0.72)'; g.fillRect(0, y - 4, SX.W, 15);
    SX.text(g, str.slice(0, n), x, y, { color: o.color || '#ffe9a8', shadow: '#000' });
  };

  // Fondu au noir en entrée et en sortie de scène.
  SX.fade = (g, local, dur, d = 0.3) => {
    const a = local < d ? 1 - local / d : local > dur - d ? (local - (dur - d)) / d : 0;
    if (a > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; g.fillRect(0, 0, SX.W, SX.H); }
  };

  // Photo nette, o.w unités de large (hauteur au prorata), dans un cadre (option : cadre photo). Rien si l'image manque.
  SX.photo = (g, img, x, y, o = {}) => {
    if (!img || !img.naturalWidth) return { w: o.w || 0, h: 0 };
    const w = o.w, h = w * img.naturalHeight / img.naturalWidth;
    if (o.polaroid) { g.fillStyle = '#00000055'; g.fillRect(x - 2, y - 2, w + 8, h + 18); g.fillStyle = '#f7f3ea'; g.fillRect(x - 4, y - 4, w + 8, h + 18); }
    else if (o.frame) { g.fillStyle = o.frame; g.fillRect(x - 2, y - 2, w + 4, h + 4); }
    const smooth = g.imageSmoothingEnabled;
    g.imageSmoothingEnabled = false; g.drawImage(img, x, y, w, h); g.imageSmoothingEnabled = smooth !== false; // pixels francs
    if (o.polaroid && o.label) SX.text(g, o.label, x + w / 2, y + h + 4, { align: 'center', color: '#2a2430' });
    return { w, h };
  };
  // Pluie fine en surimpression : n traits obliques, chacun tombe en boucle ; tout dépend de t (pas d'état).
  SX.rain = function (g, t, n = 90, o = {}) {
    const len = o.len || 7, speed = o.speed || 260, wind = o.wind || 0.25;
    g.save(); g.strokeStyle = o.color || 'rgba(200,215,230,0.55)'; g.lineWidth = o.width || 0.5; g.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = SX.hash(i * 1.7) * (SX.W + 40) - 20, ph = SX.hash(i * 3.1 + 0.5), v = speed * (0.8 + 0.4 * SX.hash(i * 5.3));
      const y = ((ph * (SX.H + 40) + t * v) % (SX.H + 40)) - 20, x = x0 + wind * (y + 20);
      g.moveTo(x, y); g.lineTo(x + wind * len, y + len);
    }
    g.stroke(); g.restore();
  };
})(globalThis.SX);
