// Plan 6 bis — La matrice (4 s) : sur fond noir, en contre-plongée, deux chats DJ casqués, bras croisés, fiers et
// immobiles derrière leur table de mixage. En haut : « Faisons entrer Sixtine dans la matrice de la 5/2 ».
(function (SX) {
  const P = SX.P3, M = SX.M;
  let SET = null;
  const set = () => SET || (SET = [
    P.transform(M.djCat('argent'), { s: 1.7, t: [-0.5, 0, -0.45] }),
    P.transform(M.djCat('or'), { s: 1.7, t: [0.5, 0, -0.45] }),
    M.mixer(),
  ]);

  SX.defineScene({
    id: 'matrice', order: 6.5, duration: 4,
    draw(g, t, api) {
      g.fillStyle = '#000000'; g.fillRect(0, 0, SX.W, SX.H);
      const on = Math.min(1, t / 0.6); // les projecteurs s'allument
      // faisceaux de projecteurs venant d'en haut
      for (const [x, c] of [[110, '255,90,209'], [210, '127,214,255']]) {
        g.fillStyle = `rgba(${c},${0.1 * on})`; g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x + 70 * (x < 160 ? 1 : -1) + 40, SX.H); g.lineTo(x + 70 * (x < 160 ? 1 : -1) - 40, SX.H); g.closePath(); g.fill();
      }
      const cam = P.camera([0, 0.7, 3.4], [0, 1.45, -0.4], 50); // contre-plongée
      P.render(g, set(), cam, { light: [0.4, 0.6, 0.8], ambient: 0.25 + 0.3 * on, fog: '#000000', fogFar: 20 });
      // reflets sur les casques
      for (const x of [-0.5, 0.5]) { const q = P.project([x - 0.08, 2.0, -0.22], cam); if (q) { g.fillStyle = `rgba(255,255,255,${0.6 * on})`; g.fillRect(q[0], q[1], 1.2, 2.5); } }
      // la phrase apparaît, lettre après lettre, en haut
      if (t > 0.8) {
        const s = SX.copy.matrice, n = Math.min(s.length, Math.floor((t - 0.8) * 30)), x0 = (SX.W - SX.measure(g, s, { scale: 1 })) / 2;
        SX.text(g, s.slice(0, n), x0, 14, { color: '#7cf0a0', shadow: '#0a3a1a' }); // tapée à la machine, sans bouger
      }
      if (!api.still && t >= 0.1 && !api.fired.has('matrice')) { api.fired.add('matrice'); api.audio.sfx('boom'); }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
