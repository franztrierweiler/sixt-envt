// Plan 6 bis — La matrice (8 s) : la musique commence. Sur fond noir, en contre-plongée, deux chats DJ casqués, bras
// croisés, immobiles ; à 1,5 s ils se mettent à jouer : le fond devient disco (boule à facettes, rayons, sol
// lumineux, lasers) et ils hochent la tête en rythme, LED qui défilent.
// En haut : « Faisons entrer Sixtine dans la matrice de la 5/2 ».
(function (SX) {
  const P = SX.P3, M = SX.M;
  const BPM = 118, COLORS = ['255,90,209', '127,214,255', '255,211,78', '62,207,90'];
  const MIXER = M.mixer();
  const START = 1.5, ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  // Les chats restent immobiles, bras croisés, puis se mettent à jouer à 1,5 s : le fond devient disco.
  SX.matriceDisco = (t) => ease((t - START) / 0.6);
  // Hochement de tête (rad) : un coup vers l'avant à chaque temps de la musique, une fois qu'ils jouent.
  SX.matriceHochement = (t) => { if (t < START) return 0; const ph = (t * BPM / 60) % 1; return 0.2 * Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 2); };
  // Boule à facettes (2D) : facettes en grille qui défilent avec la rotation, reflets, rayons et taches de lumière.
  function disco(g, t, k, pulse) {
    const bg = g.createRadialGradient ? g.createRadialGradient(SX.W / 2, 70, 10, SX.W / 2, 70, 220) : null;
    if (bg) { bg.addColorStop(0, `rgba(150,40,170,${0.55 * k})`); bg.addColorStop(0.5, `rgba(70,20,110,${0.5 * k})`); bg.addColorStop(1, `rgba(10,0,30,${0.4 * k})`); g.fillStyle = bg; }
    else g.fillStyle = `rgba(90,25,120,${0.5 * k})`;
    g.fillRect(0, 0, SX.W, SX.H);
    const bx = 266, by = 36, r = 14, rot = t * 1.2;
    for (let i = 0; i < 9; i++) { // rayons
      const a = rot * 0.6 + i * 0.7;
      g.fillStyle = `rgba(${COLORS[i % 4]},${0.1 * k})`; g.beginPath(); g.moveTo(bx, by);
      g.lineTo(bx + Math.cos(a) * 340, by + Math.sin(a) * 340); g.lineTo(bx + Math.cos(a + 0.06) * 340, by + Math.sin(a + 0.06) * 340); g.closePath(); g.fill();
    }
    for (let i = 0; i < 60; i++) { // taches de lumière qui tournent sur les murs
      const a = SX.hash(i * 3.1) * Math.PI * 2 + rot * 0.5, d = 40 + SX.hash(i * 1.7) * 260;
      const x = bx + Math.cos(a) * d * 1.2, y = by + Math.sin(a) * d * 0.6 + 40;
      if (x < 0 || x > SX.W || y < 0 || y > SX.H) continue;
      g.fillStyle = `rgba(${COLORS[i % 4]},${(0.35 + 0.4 * pulse) * k})`; g.fillRect(x, y, 1.6, 1.2);
    }
    g.fillStyle = `rgba(200,200,210,${k})`; g.fillRect(bx - 0.4, 0, 0.8, by - r); // fil
    for (let row = -4; row <= 4; row++) for (let col = -5; col <= 5; col++) { // facettes
      const lat = row / 4.5 * Math.PI / 2, lon = col / 5.5 * Math.PI / 2 + ((rot % 0.6) / 0.6) * (Math.PI / 11);
      if (Math.abs(lon) > Math.PI / 2) continue;
      const x = bx + Math.sin(lon) * Math.cos(lat) * r, y = by + Math.sin(lat) * r, w = 2.6 * Math.cos(lon) * Math.cos(lat) + 0.4;
      const shine = SX.hash(row * 7 + col * 13 + Math.floor(t * 6)) > 0.85;
      g.fillStyle = shine ? '#ffffff' : (row + col) % 2 ? '#cfd6e0' : '#8e98a8';
      g.globalAlpha = k; g.fillRect(x - w / 2, y - 1.3, w, 2.4); g.globalAlpha = 1;
    }
  }

  SX.defineScene({
    id: 'matrice', order: 6.5, duration: 8,
    draw(g, t, api) {
      g.fillStyle = '#000000'; g.fillRect(0, 0, SX.W, SX.H);
      const on = Math.min(1, t / 0.6), beat = Math.floor(t * BPM / 60), pulse = 1 - ((t * BPM / 60) % 1), dk = SX.matriceDisco(t);
      if (dk > 0) disco(g, t, dk, pulse);
      // sol lumineux en damier, qui pulse au rythme
      for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) {
        if (dk <= 0 || SX.hash(i * 7 + j * 13 + beat * 3) < 0.45) continue;
        g.fillStyle = `rgba(${COLORS[(i + j + beat) % 4]},${(0.2 + 0.35 * pulse) * dk})`;
        const y0 = 140 + j * 10, w = 20 + j * 2;
        g.fillRect(i * 20 - j * 2 + 1, y0, w - 2, 9);
      }
      // lasers qui balaient la salle depuis le haut
      for (let k = 0; k < 4; k++) {
        const a = Math.sin(t * 1.3 + k * 1.7) * 0.9, x0 = 40 + k * 80;
        g.strokeStyle = `rgba(${COLORS[k]},${0.35 * dk})`; g.lineWidth = 0.7;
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
        P.transform(M.djCat('argent', { nod, led: t < START ? 0 : beat }), { s: 1.7, t: [-0.5, 0, -0.45] }),
        P.transform(M.djCat('or', { nod: nod2, led: t < START ? 2 : beat + 2 }), { s: 1.7, t: [0.5, 0, -0.45] }),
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
