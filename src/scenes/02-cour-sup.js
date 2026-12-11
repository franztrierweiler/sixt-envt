// Plan 2 — La sup (8 s) : la cour d'honneur traverse les quatre saisons ; Sixtine travaille à sa fenêtre, les formules
// jaillissent de plus en plus vite ; la nuit tombe et les fenêtres restent allumées.
(function (SX) {
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const SA_FENETRE = 3 * 3 + 1; // façade du fond, 4e travée, 1er étage
  SX.defineScene({
    id: 'courSup', order: 2, duration: 8,
    draw(g, t, api) {
      const season = Math.min(3.99, t / 8 * 4), night = ease((t - 5.5) / 2.5);
      const [x, y, w] = SX.cour(g, t, { season, night, litWindows: 0.1 + 0.7 * night, sixtine: SA_FENETRE });
      SX.drawFormulas(g, x + w / 2, y - 2, t, 1 + t / 8, { scale: 0.7 });
      SX.text(g, SX.copy.saisons[Math.floor(season)], SX.W - 8, SX.H - 14, { align: 'right', scale: 0.9, color: '#ffffff', shadow: '#000000' });
      SX.caption(g, SX.copy.courSup, t, { delay: 0.2, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
