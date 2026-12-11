// Chambre d'étude, la nuit : Sixtine travaille dur à son bureau (sup et spé, puis 5/2). Bureau face à la caméra, lampe
// allumée, cahier, tasse qui fume, pile de livres qui monte ; étagère, horloge dont les aiguilles filent, calendrier dont
// les mois tournent ; Bridget couchée sur le bureau, Bébé-chat sur le rebord de la fenêtre. En 5/2 : deux piles, des
// post-it au mur, et les saisons défilent à la fenêtre. Les formules jaillissent de sa tête, de plus en plus vite.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const WOOD = '#7a5434', WOOD_D = '#5e3f26', WALL = '#d9cdb8', WALL_S = '#cbbfa8';
  const BOOKS = ['#b23a3a', '#2f5a8a', '#d9a23a', '#3e7a4a', '#6a3a7a', '#e2e0d6', '#2a2a30', '#c0602a'];

  SX.chambrePile = (t, annee) => (annee === '52' ? 7 + Math.floor(t * 2.6) : 4 + Math.floor(t * 2));
  SX.chambreHeure = (t, annee) => (annee === '52' ? 22 + t * 1.1 : 21 + t); // heures (au-delà de 24 : après minuit)
  SX.chambreSaison = (t, annee) => (annee === '52' ? Math.floor(t / 1.5) % 4 : 1); // 0 automne, 1 hiver, 2 printemps, 3 été

  let DECOR = null, FOND = null;
  function fond() { // murs et parquet : premier calque, toujours derrière le reste
    if (FOND) return FOND;
    const parts = [P.box([-2.6, -0.05, -1.6], [2.6, 0, 1.6], '#8a6a4a'), // parquet
      P.box([-2.6, 0, -1.7], [2.6, 2.8, -1.6], WALL), P.box([-2.7, 0, -1.6], [-2.6, 2.8, 1.6], WALL_S), P.box([2.6, 0, -1.6], [2.7, 2.8, 1.6], WALL_S)]; // murs
    for (let k = 0; k < 9; k++) parts.push(P.box([-2.6 + k * 0.58, 0, -1.6], [-2.585 + k * 0.58, 0.002, 1.6], '#6e5238')); // lames de parquet
    FOND = P.merge(...parts);
    return FOND;
  }
  function decor() {
    if (DECOR) return DECOR;
    const parts = [
      P.box([-2.6, 0, -1.6], [2.6, 0.1, -1.56], '#efe9dc'), // plinthe
      // bureau : plateau, pieds, caisson à tiroirs
      P.box([-0.9, 0.72, -0.45], [0.9, 0.76, 0.2], WOOD),
      ...[[-0.86, -0.41], [0.86, -0.41], [-0.86, 0.16], [0.86, 0.16]].map(([x, z]) => P.box([x - 0.03, 0, z - 0.03], [x + 0.03, 0.72, z + 0.03], WOOD_D)),
      P.box([-0.86, 0.3, 0.15], [0.45, 0.72, 0.18], WOOD_D), // panneau de façade
      P.box([0.45, 0.3, -0.42], [0.86, 0.72, 0.17], WOOD_D), P.box([0.5, 0.52, 0.17], [0.81, 0.68, 0.18], WOOD), P.box([0.5, 0.34, 0.17], [0.81, 0.5, 0.18], WOOD),
      // chaise
      P.box([-0.24, 0.42, -1.0], [0.24, 0.46, -0.58], '#2e3440'), P.box([-0.24, 0.46, -1.04], [0.24, 1.05, -1.0], '#2e3440'),
      ...[[-0.21, -0.97], [0.21, -0.97], [-0.21, -0.61], [0.21, -0.61]].map(([x, z]) => P.box([x - 0.02, 0, z - 0.02], [x + 0.02, 0.42, z + 0.02], '#20242c')),
      // fenêtre du fond : chambranle, meneau, rebord
      P.box([0.85, 0.95, -1.62], [1.85, 1.0, -1.45], '#f2efe6'), P.box([0.85, 2.15, -1.62], [1.85, 2.2, -1.55], '#f2efe6'),
      P.box([0.82, 0.95, -1.62], [0.88, 2.2, -1.55], '#f2efe6'), P.box([1.82, 0.95, -1.62], [1.88, 2.2, -1.55], '#f2efe6'), P.box([1.33, 1.0, -1.6], [1.37, 2.15, -1.56], '#f2efe6'),
      // étagère et ses livres
      P.box([-2.2, 1.45, -1.6], [-0.8, 1.48, -1.35], WOOD), P.box([-2.2, 1.9, -1.6], [-0.8, 1.93, -1.35], WOOD),
      // lampe de bureau : pied, bras articulé
      P.cyl(-0.62, -0.25, 0.09, 0.09, 0.76, 0.79, '#2a2a2e', 8), P.box([-0.64, 0.79, -0.27], [-0.6, 1.12, -0.23], '#2a2a2e'),
      P.transform(P.box([-0.02, 0, -0.02], [0.02, 0.3, 0.02], '#2a2a2e'), { rz: -1.0, t: [-0.62, 1.1, -0.25] }),
      P.cyl(-0.37, -0.25, 0.04, 0.13, 1.0, 1.14, '#2f5a3a', 8),
      // cahier ouvert, crayon, tasse
      P.box([-0.26, 0.76, -0.4], [0.0, 0.765, -0.08], '#f6f4ec'), P.box([0.0, 0.76, -0.4], [0.26, 0.765, -0.08], '#efece2'),
      P.transform(P.box([-0.006, 0, -0.006], [0.006, 0.15, 0.006], '#e8b030'), { rx: 1.2, rz: 0.4, t: [0.1, 0.77, -0.25] }),
      P.cyl(0.3, 0.02, 0.045, 0.045, 0.76, 0.86, '#c0392b', 8), P.box([0.345, 0.79, 0.01], [0.37, 0.84, 0.03], '#c0392b'),
    ];
    for (const [y, n] of [[1.48, 14], [1.93, 12]]) for (let k = 0; k < n; k++) { // livres debout sur l'étagère
      const x = -2.15 + k * 0.095, h = 0.24 + 0.1 * SX.hash(k * 3.1 + y);
      parts.push(P.box([x, y, -1.58], [x + 0.08, y + h, -1.38], BOOKS[(k * 3 + Math.round(y * 10)) % BOOKS.length]));
    }
    const bulb = M.ell([-0.37, 1.0, -0.25], 0.06, 0.03, 0.06, '#fff2c0', 6); bulb.faces.forEach((f) => { f.e = true; });
    DECOR = P.merge(...parts, bulb);
    return DECOR;
  }
  function pile(x, z, n, seed) { // livres couchés, empilés de travers
    const out = [];
    for (let k = 0; k < n; k++) out.push(P.transform(P.box([-0.15, 0, -0.11], [0.15, 0.045, 0.11], BOOKS[(k + seed) % BOOKS.length]), { ry: (SX.hash(k * 1.7 + seed) - 0.5) * 0.5, t: [x, 0.76 + k * 0.046, z] }));
    return out;
  }

  const SAISON_VITRE = ['#2c2238', '#1c2640', '#24344e', '#2a3a5c'];
  SX.chambre = function (g, t, api, annee) {
    const b = annee === '52', sai = SX.chambreSaison(t, annee);
    g.fillStyle = '#0d0c12'; g.fillRect(0, 0, SX.W, SX.H);
    const a = -0.42 + 0.5 * ease(t / 6), d = 4.3 - 0.4 * ease(t / 6), cam = P.camera([d * Math.sin(a), 1.75, -0.6 + d * Math.cos(a)], [0.15, 1.3, -0.9], 52); // lent arc de cercle, en se rapprochant
    const n = SX.chambrePile(t, annee), write = Math.sin(t * 5);
    const meshes = [decor(),
      P.box([0.88, 1.0, -1.6], [1.82, 2.15, -1.59], SAISON_VITRE[sai]), // vitre, couleur de la nuit selon la saison
      P.transform(M.sixtine({ outfit: 'sweat', sit: true, conf: 0.55 + 0.08 * write }), { t: [0, 0, -0.78] }),
      P.transform(M.cat('bridget', { tail: t * 2 }), { s: 0.85, ry: 0.5, t: [-0.62, 0.76, 0.02] }),
      P.transform(M.cat('bebe', { tail: t * 2 + 1 }), { s: 0.85, ry: Math.PI + 0.3, t: [1.55, 1.0, -1.5] }),
      ...pile(0.58, -0.18, Math.min(n, 14), 0), ...(b ? pile(0.62, 0.08, Math.max(0, n - 12), 3) : [])];
    if (b) for (let k = 0; k < 9; k++) { const x = -0.7 + (k % 5) * 0.32 + (k > 4 ? 0.16 : 0), y = 1.55 + (k > 4 ? 0.3 : 0); meshes.push(P.box([x, y, -1.6], [x + 0.12, y + 0.12, -1.595], ['#ffe066', '#ff9fb8', '#7fd6ff', '#9ff59a'][k % 4])); } // post-it
    const ro = { light: [-0.5, 0.8, 0.5], ambient: 0.34, fog: '#0d0c12', fogFar: 30 };
    P.render(g, [fond()], cam, ro);
    P.render(g, meshes, cam, ro);
    // fenêtre : étoiles, puis feuilles, neige ou pétales selon la saison
    const w0 = P.project([0.9, 2.12, -1.59], cam), w1 = P.project([1.8, 1.02, -1.59], cam);
    if (w0 && w1) {
      const [x0, y0, x1, y1] = [Math.min(w0[0], w1[0]), w0[1], Math.max(w0[0], w1[0]), w1[1]];
      for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(255,255,240,${0.4 + 0.5 * SX.hash(k + Math.floor(t * 3))})`; g.fillRect(x0 + SX.hash(k * 2.3) * (x1 - x0), y0 + SX.hash(k * 3.7) * (y1 - y0) * 0.5, 0.7, 0.7); }
      if (sai !== 3) for (let k = 0; k < 14; k++) {
        const u = (t * 0.35 + SX.hash(k * 1.9)) % 1, x = x0 + SX.hash(k * 5.1) * (x1 - x0) + Math.sin(t * 2 + k) * 1.5, y = y0 + u * (y1 - y0);
        g.fillStyle = sai === 1 ? '#f4f6fa' : sai === 0 ? (k % 2 ? '#c0662a' : '#d9a03a') : '#f6c6d4'; g.fillRect(x, y, 1.1, sai === 0 ? 0.8 : 1.1);
      }
    }
    // halo de la lampe, flaque de lumière sur le bureau
    const L = P.project([-0.37, 0.98, -0.25], cam);
    if (L && g.createRadialGradient) {
      const h = g.createRadialGradient(L[0], L[1] + 10, 2, L[0], L[1] + 10, 90);
      h.addColorStop(0, 'rgba(255,214,140,0.35)'); h.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = h; g.fillRect(0, 0, SX.W, SX.H);
    }
    // vapeur de la tasse
    const m = P.project([0.3, 0.9, 0.02], cam);
    if (m) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.6; for (let k = 0; k < 2; k++) { g.beginPath(); for (let j = 0; j < 6; j++) { const yy = m[1] - j * 2.5, xx = m[0] + k * 2 + Math.sin(t * 3 + j + k) * 1.2; j ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } }
    // horloge : les aiguilles filent
    const c = P.project([-0.35, 2.3, -1.59], cam);
    if (c) {
      const r = 7, hr = SX.chambreHeure(t, annee);
      g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(c[0], c[1], r + 1, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(c[0], c[1], r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a2a2e'; for (let k = 0; k < 12; k++) g.fillRect(c[0] + Math.sin(k * Math.PI / 6) * r * 0.82 - 0.3, c[1] - Math.cos(k * Math.PI / 6) * r * 0.82 - 0.3, 0.6, 0.6);
      g.strokeStyle = '#2a2a2e'; g.lineWidth = 1;
      for (const [ang, len] of [[hr / 12 * Math.PI * 2, r * 0.5], [(hr % 1) * Math.PI * 2, r * 0.8]]) { g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] + Math.sin(ang) * len, c[1] - Math.cos(ang) * len); g.stroke(); }
    }
    // calendrier : les mois tournent
    const k = P.project([-1.95, 1.25, -1.59], cam);
    if (k) {
      const mois = SX.copy.mois[Math.min(SX.copy.mois.length - 1, Math.floor(t / 6 * SX.copy.mois.length))];
      g.fillStyle = '#f6f4ec'; g.fillRect(k[0] - 10, k[1] - 8, 20, 16); g.fillStyle = '#c0392b'; g.fillRect(k[0] - 10, k[1] - 8, 20, 5);
      SX.text(g, mois, k[0], k[1] - 7.5, { align: 'center', scale: 0.55, color: '#ffffff' });
      g.fillStyle = '#9a9488'; for (let i = 0; i < 12; i++) g.fillRect(k[0] - 8 + (i % 4) * 4.5, k[1] - 1 + Math.floor(i / 4) * 2.8, 2.5, 1.6);
    }
    // les formules jaillissent de sa tête
    const head = P.project([0, 1.3, -0.72], cam);
    if (head) SX.drawFormulas(g, head[0], head[1] - 6, t, b ? 4 + t / 2 : 2 + t / 3, { scale: 0.7 });
    if (!api.still && t >= 0.2 && !api.fired.has(annee + ':chalk')) { api.fired.add(annee + ':chalk'); api.audio.sfx('chalk'); }
  };
})(globalThis.SX);
