// Plan 6 bis — La matrice (10 s) : la musique commence. D'abord deux gros plans 2D d'une seconde : Bridget, puis
// Bébé-chat, qu'on reconnaît derrière la visière de leur casque ; chacune fait un clin d'œil en souriant discrètement.
// Ensuite Sur fond noir, en contre-plongée, deux chats DJ casqués, bras
// croisés, immobiles ; à 1,5 s ils se mettent à jouer : le fond devient disco (boule à facettes, rayons, sol
// lumineux, lasers) et ils hochent la tête en rythme, LED qui défilent.
// En haut : « Faisons entrer Sixtine dans la matrice de la 5/2 ».
(function (SX) {
  const P = SX.P3, M = SX.M;
  const BPM = 118, COLORS = ['255,90,209', '127,214,255', '255,211,78', '62,207,90'];
  const MIXER = M.mixer();
  const PRE = 2, START = PRE + 1.5, ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  // Les chats restent immobiles, bras croisés, puis se mettent à jouer à 1,5 s : le fond devient disco.
  SX.matriceDisco = (t) => ease((t - START) / 0.6);
  // Hochement de tête (rad) : un coup vers l'avant à chaque temps de la musique, une fois qu'ils jouent.
  SX.matriceHochement = (t) => { if (t < START) return 0; const ph = ((t - PRE) * BPM / 60) % 1; return 0.2 * Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 2); };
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

  // Gros plans : [qui, casque, couleur du projecteur] ; le clin d'œil (0 → 1 → 0) au milieu de la seconde.
  const GROS_PLANS = [['bridget', 'argent', '127,214,255'], ['bebe', 'or', '255,90,209']];
  SX.matriceGrosPlan = (t) => {
    if (t >= PRE) return null;
    const i = Math.floor(t), u = t - i, [who, casque, spot] = GROS_PLANS[i];
    return { who, casque, spot, u, clin: Math.max(0, Math.min(1, 1 - Math.abs(u - 0.55) / 0.18 + 0.4)) * (u > 0.3 && u < 0.8 ? 1 : 0) };
  };
  function grosPlan(g, t) {
    const G = SX.matriceGrosPlan(t), zoom = 1 + G.u * 0.08, r = 46 * zoom, x = SX.W / 2, y = 96;
    const bg = g.createRadialGradient ? g.createRadialGradient(x, y, 10, x, y, 190) : null;
    if (bg) { bg.addColorStop(0, `rgba(${G.spot},0.55)`); bg.addColorStop(1, '#05030c'); g.fillStyle = bg; } else g.fillStyle = `rgba(${G.spot},0.3)`;
    g.fillRect(0, 0, SX.W, SX.H);
    const gold = G.casque === 'or', SHINE = gold ? '#d9b44a' : '#c9ced6', RIM = gold ? '#9c7a24' : '#8f969f', LIGHT = gold ? '#f4dc8a' : '#eef2f6';
    const oval = (cx, cy, rx, ry, c, n = 28) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, px = x + (cx + rx * Math.cos(a)) * r, py = y + (cy + ry * Math.sin(a)) * r; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill(); };
    const tri = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([u, v], k) => (k ? g.lineTo(x + u * r, y + v * r) : g.moveTo(x + u * r, y + v * r))); g.closePath(); g.fill(); };
    // casque : oreilles de chat, coque brillante, col, puis la tête du chat derrière la visière
    for (const s of [-1, 1]) { tri([[s * 0.55, -0.95], [s * 1.05, -1.75], [s * 1.15, -0.7]], SHINE); tri([[s * 0.7, -0.98], [s * 1.02, -1.5], [s * 1.06, -0.88]], '#e89aa8'); }
    oval(0, 0.05, 1.42, 1.38, RIM); oval(0, 0, 1.36, 1.32, SHINE); oval(-0.45, -0.7, 0.45, 0.25, LIGHT, 16);
    oval(0, 1.25, 0.9, 0.28, '#18181c'); // col du blouson
    oval(0, 0.12, 1.08, 0.98, '#08080c'); // ouverture de la visière
    SX.teteAnimal(g, { kind: 'chat', who: G.who, x, y: y + 0.12 * r, r: r * 0.86, a: 0, clin: G.clin }, 'clin', t);
    // visière teintée par-dessus : on reconnaît la chatte au travers ; reflets obliques, LED (casque argent)
    oval(0, 0.12, 1.08, 0.98, gold ? 'rgba(20,12,0,0.38)' : 'rgba(10,16,30,0.3)');
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(x - 0.85 * r, y - 0.35 * r); g.lineTo(x - 0.55 * r, y - 0.75 * r); g.lineTo(x - 0.35 * r, y - 0.75 * r); g.lineTo(x - 0.7 * r, y - 0.2 * r); g.closePath(); g.fill();
    if (!gold) { const L = ['#ff3b30', '#ffd34e', '#3ecf5a', '#7fd6ff', '#ff5ad1']; for (let k = 0; k < 5; k++) { g.fillStyle = L[(k + Math.floor(t * 8)) % 5]; g.fillRect(x + (-0.5 + k * 0.25) * r - 2, y + 0.98 * r, 4, 2); } }
    else { g.fillStyle = '#ffd34e'; g.fillRect(x - 0.4 * r, y + 1.02 * r, 0.8 * r, 1.4); }
    if (G.clin > 0.9) { const sx = x + 0.5 * r, sy = y - 0.15 * r; g.fillStyle = '#ffffff'; for (const [dx, dy, w, hh] of [[-0.5, -4, 1, 8], [-4, -0.5, 8, 1]]) g.fillRect(sx + 0.9 * r * 0.4 + dx, sy - 0.2 * r + dy, w, hh); } // étincelle du clin d'œil
    const fl = Math.max(0, 1 - G.u / 0.12); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * 0.8})`; g.fillRect(0, 0, SX.W, SX.H); } // coupe franche, éclair
  }

  SX.defineScene({
    id: 'matrice', order: 6.5, duration: 10,
    draw(g, T, api) {
      g.fillStyle = '#000000'; g.fillRect(0, 0, SX.W, SX.H);
      if (T < PRE) {
        grosPlan(g, T);
        for (const k of [0, 1]) if (!api.still && T >= k + 0.55 && !api.fired.has('matrice:clin' + k)) { api.fired.add('matrice:clin' + k); api.audio.sfx('tink', 4 + k); }
        if (!api.still && !api.fired.has('matrice')) { api.fired.add('matrice'); api.audio.sfx('boom'); }
        return SX.fade(g, T, this.duration);
      }
      const t = T - PRE;
      const on = Math.min(1, t / 0.6), beat = Math.floor(t * BPM / 60), pulse = 1 - ((t * BPM / 60) % 1), dk = SX.matriceDisco(T);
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
      const nod = SX.matriceHochement(T), nod2 = SX.matriceHochement(T + 0.06);
      P.render(g, [
        P.transform(M.djCat('argent', { nod, led: T < START ? 0 : beat }), { s: 1.7, t: [-0.5, 0, -0.45] }),
        P.transform(M.djCat('or', { nod: nod2, led: T < START ? 2 : beat + 2 }), { s: 1.7, t: [0.5, 0, -0.45] }),
        MIXER,
      ], cam, { light: [0.4, 0.6, 0.8], ambient: 0.35 + 0.35 * on, fog: '#000000', fogFar: 20 });
      // reflets sur les casques
      for (const x of [-0.5, 0.5]) { const q = P.project([x - 0.08, 2.0, -0.22], cam); if (q) { g.fillStyle = `rgba(255,255,255,${0.6 * on})`; g.fillRect(q[0], q[1], 1.2, 2.5); } }
      // la phrase apparaît, lettre après lettre, en haut
      if (t > 0.8) {
        const s = SX.copy.matrice, n = Math.min(s.length, Math.floor((t - 0.8) * 30)), x0 = (SX.W - SX.measure(g, s, { scale: 1 })) / 2;
        SX.text(g, s.slice(0, n), x0, 14, { color: '#7cf0a0', shadow: '#0a3a1a' }); // tapée à la machine, sans bouger
      }
      if (!api.still && !api.fired.has('matrice:boom2')) { api.fired.add('matrice:boom2'); api.audio.sfx('boom'); }
      SX.fade(g, T, this.duration);
    },
  });
})(globalThis.SX);
