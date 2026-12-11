// Plan 6 bis — La matrice (8 s) : la techno commence. Sur fond noir, en contre-plongée, deux chats DJ casqués, bras
// croisés, hochent la tête en rythme derrière leur table de mixage ; LED qui défilent, sol lumineux, lasers.
// En haut : « Faisons entrer Sixtine dans la matrice de la 5/2 ».
(function (SX) {
  const P = SX.P3, M = SX.M;
  const BPM = 118, COLORS = ['255,90,209', '127,214,255', '255,211,78', '62,207,90'];
  const MIXER = M.mixer();
  // Hochement de tête (rad) : un coup vers l'avant à chaque temps de la musique.
  SX.matriceHochement = (t) => { const ph = (t * BPM / 60) % 1; return 0.2 * Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 2); };

  SX.defineScene({
    id: 'matrice', order: 6.5, duration: 8,
    draw(g, t, api) {
      g.fillStyle = '#000000'; g.fillRect(0, 0, SX.W, SX.H);
      const on = Math.min(1, t / 0.6), beat = Math.floor(t * BPM / 60), pulse = 1 - ((t * BPM / 60) % 1);
      // sol lumineux en damier, qui pulse au rythme
      for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) {
        if (SX.hash(i * 7 + j * 13 + beat * 3) < 0.45) continue;
        g.fillStyle = `rgba(${COLORS[(i + j + beat) % 4]},${(0.12 + 0.25 * pulse) * on})`;
        const y0 = 140 + j * 10, w = 20 + j * 2;
        g.fillRect(i * 20 - j * 2 + 1, y0, w - 2, 9);
      }
      // lasers qui balaient la salle depuis le haut
      for (let k = 0; k < 4; k++) {
        const a = Math.sin(t * 1.3 + k * 1.7) * 0.9, x0 = 40 + k * 80;
        g.strokeStyle = `rgba(${COLORS[k]},${0.35 * on})`; g.lineWidth = 0.7;
        g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + Math.sin(a) * 260, Math.cos(a) * 260); g.stroke();
      }
      // projecteurs
      for (const [x, c] of [[110, COLORS[0]], [210, COLORS[1]]]) {
        g.fillStyle = `rgba(${c},${(0.08 + 0.06 * pulse) * on})`; g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x + 70 * (x < 160 ? 1 : -1) + 40, SX.H); g.lineTo(x + 70 * (x < 160 ? 1 : -1) - 40, SX.H); g.closePath(); g.fill();
      }
      // la caméra se rapproche lentement en tournant un peu
      const k = Math.min(1, t / 8), cam = P.camera([Math.sin(t * 0.35) * 0.7, 0.7, 3.4 - 0.7 * k], [0, 1.45, -0.4], 50); // contre-plongée
      const nod = SX.matriceHochement(t), nod2 = SX.matriceHochement(t + 0.06);
      P.render(g, [
        P.transform(M.djCat('argent', { nod, led: beat }), { s: 1.7, t: [-0.5, 0, -0.45] }),
        P.transform(M.djCat('or', { nod: nod2, led: beat + 2 }), { s: 1.7, t: [0.5, 0, -0.45] }),
        MIXER,
      ], cam, { light: [0.4, 0.6, 0.8], ambient: 0.35 + 0.35 * on, fog: '#000000', fogFar: 20 });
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
