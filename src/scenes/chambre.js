// Chambre d'étude, tard le soir : Sixtine travaille dur à son bureau (sup et spé, puis 5/2). Vue presque isométrique
// (caméra lointaine, focale longue), de dos : le bureau est dans l'angle de la pièce, contre les deux murs. Lampe
// allumée, cahier, tasse qui fume, pile de livres qui monte ; étagère au mur, horloge dont les aiguilles filent,
// calendrier dont les mois tournent ; Bridget et Bébé-chat sur le bureau. En 5/2 : deux piles et des post-it au mur.
// Les formules de maths et de chimie jaillissent de sa tête, de plus en plus vite.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const WOOD = '#7a5434', WOOD_D = '#5e3f26', WALL = '#d9cdb8', WALL_S = '#cbbfa8';
  const BOOKS = ['#b23a3a', '#2f5a8a', '#d9a23a', '#3e7a4a', '#6a3a7a', '#e2e0d6', '#2a2a30', '#c0602a'];
  // Murs : fond en z = -1,7, gauche en x = -1,8. Bureau dans l'angle ; Sixtine assise, face au mur du fond.
  const ZW = -1.7, XW = -1.8;
  SX.CHAMBRE_SIXTINE = [-0.6, 0, -0.38];
  const FRONT = -0.8; // bord avant du bureau
  SX.CHAMBRE_CHATS = [{ who: 'bridget', p: [-1.45, 0.76, -0.45], ry: 1.2, surBureau: true }, { who: 'bebe', p: [0.3, 0.76, -1.15], ry: -0.7, surBureau: true }];

  SX.chambrePile = (t, annee) => (annee === '52' ? 7 + Math.floor(t * 2.6) : 4 + Math.floor(t * 2));
  SX.chambreHeure = (t, annee) => (annee === '52' ? 22 + t * 1.1 : 21 + t); // heures (au-delà de 24 : après minuit)
  // Caméra presque isométrique, derrière Sixtine, en hauteur ; elle glisse doucement et se rapproche un peu.
  SX.chambreCamera = (t) => {
    const k = ease(t / 6), d = [1 - 0.25 * k, 0.95, 1.25], n = Math.hypot(...d), D = 15 - 2 * k, c = [-0.6, 0.95, -0.95];
    return P.camera(c.map((v, i) => v + d[i] / n * D), c, 17);
  };

  let DECOR = null, FOND = null;
  function fond() { // murs et parquet : premier calque
    if (FOND) return FOND;
    const parts = [P.box([XW, -0.05, ZW], [3.2, 0, 2.6], '#8a6a4a'), P.box([XW, 0, ZW - 0.1], [3.2, 2.8, ZW], WALL), P.box([XW - 0.1, 0, ZW], [XW, 2.8, 2.6], WALL_S),
      P.box([XW, 0, ZW], [3.2, 0.1, ZW + 0.03], '#efe9dc'), P.box([XW, 0, ZW], [XW + 0.03, 0.1, 2.6], '#efe9dc')]; // plinthes
    for (let k = 1; k < 9; k++) parts.push(P.box([XW + k * 0.56, 0, ZW], [XW + k * 0.56 + 0.015, 0.002, 2.6], '#6e5238')); // lames de parquet
    parts.push(P.box([-0.2, 0.002, -0.9], [1.6, 0.006, 1.2], '#7a3a3a'), P.box([-0.1, 0.006, -0.8], [1.5, 0.008, 1.1], '#a85a4a')); // tapis
    FOND = P.merge(...parts);
    return FOND;
  }
  SX.chambreDecor = function () {
    if (DECOR) return DECOR;
    const parts = [
      // bureau d'angle : plateau en L contre les deux murs, pieds, caisson
      P.box([XW, 0.72, ZW], [0.6, 0.76, FRONT], WOOD), P.box([XW, 0.72, FRONT], [-1.15, 0.76, 0.1], WOOD),
      ...[[0.56, FRONT - 0.04], [-1.19, 0.06], [-1.19, FRONT - 0.04]].map(([x, z]) => P.box([x - 0.03, 0, z - 0.03], [x + 0.03, 0.72, z + 0.03], WOOD_D)),
      P.box([0.15, 0.3, ZW + 0.02], [0.58, 0.72, FRONT - 0.02], WOOD_D), P.box([0.18, 0.5, FRONT - 0.02], [0.55, 0.68, FRONT], WOOD),
      // chaise de bureau
      P.box([-0.85, 0.42, -0.6], [-0.35, 0.46, -0.16], '#2e3440'), P.box([-0.85, 0.46, -0.16], [-0.35, 0.78, -0.12], '#2e3440'), // dossier bas : on la voit de dos
      P.cyl(-0.6, -0.38, 0.03, 0.03, 0.08, 0.42, '#20242c', 5), P.cyl(-0.6, -0.38, 0.25, 0.25, 0.04, 0.08, '#20242c', 6),
      // étagère au mur de gauche, au-dessus du bureau
      P.box([XW, 1.45, -1.6], [XW + 0.25, 1.48, -0.2], WOOD), P.box([XW, 1.9, -1.6], [XW + 0.25, 1.93, -0.2], WOOD),
      // lampe de bureau, dans l'angle : pied, bras articulé, abat-jour
      P.cyl(-1.55, -1.45, 0.09, 0.09, 0.76, 0.79, '#2a2a2e', 8), P.box([-1.57, 0.79, -1.47], [-1.53, 1.15, -1.43], '#2a2a2e'),
      P.transform(P.box([-0.02, 0, -0.02], [0.02, 0.42, 0.02], '#2a2a2e'), { rx: 0.7, rz: -0.6, t: [-1.55, 1.13, -1.45] }),
      P.cyl(-1.25, -1.15, 0.04, 0.13, 1.0, 1.14, '#2f5a3a', 8),
      // cahier ouvert, crayon, tasse, feuilles éparses
      P.box([-0.9, 0.76, -1.35], [-0.65, 0.765, -1.05], '#f6f4ec'), P.box([-0.65, 0.76, -1.35], [-0.4, 0.765, -1.05], '#efece2'),
      P.transform(P.box([-0.006, 0, -0.006], [0.006, 0.15, 0.006], '#e8b030'), { rx: 1.3, rz: 0.5, t: [-0.5, 0.77, -1.2] }),
      P.cyl(-0.05, -1.2, 0.045, 0.045, 0.76, 0.86, '#c0392b', 8), P.box([-0.005, 0.79, -1.21], [0.02, 0.84, -1.19], '#c0392b'),
      P.transform(P.box([-0.1, 0, -0.14], [0.1, 0.003, 0.14], '#f4f2ea'), { ry: 0.4, t: [-1.45, 0.761, -0.6] }),
      P.transform(P.box([-0.1, 0, -0.14], [0.1, 0.003, 0.14], '#eceae0'), { ry: -0.3, t: [-1.4, 0.764, -0.25] }),
    ];
    for (const [y, n] of [[1.48, 13], [1.93, 11]]) for (let k = 0; k < n; k++) { // livres debout sur l'étagère
      const z = -1.55 + k * 0.1, h = 0.24 + 0.1 * SX.hash(k * 3.1 + y);
      parts.push(P.box([XW + 0.02, y, z], [XW + 0.22, y + h, z + 0.08], BOOKS[(k * 3 + Math.round(y * 10)) % BOOKS.length]));
    }
    const bulb = M.ell([-1.25, 1.0, -1.15], 0.06, 0.03, 0.06, '#fff2c0', 6); bulb.faces.forEach((f) => { f.e = true; });
    DECOR = P.merge(...parts, bulb);
    return DECOR;
  };
  function pile(x, z, n, seed) { // livres couchés, empilés de travers
    const out = [];
    for (let k = 0; k < n; k++) out.push(P.transform(P.box([-0.15, 0, -0.11], [0.15, 0.045, 0.11], BOOKS[(k + seed) % BOOKS.length]), { ry: (SX.hash(k * 1.7 + seed) - 0.5) * 0.5, t: [x, 0.76 + k * 0.046, z] }));
    return out;
  }

  // Retire les faces cachées sous le plateau (ses jambes) : vues d'en haut, elles passeraient devant le bureau.
  const sousBureau = (m) => ({ verts: m.verts, faces: m.faces.filter((f) => !f.i.every((i) => m.verts[i][1] < 0.72 && m.verts[i][2] < FRONT + 0.02)) });
  SX.chambre = function (g, t, api, annee) {
    const b = annee === '52';
    g.fillStyle = '#0d0c12'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = SX.chambreCamera(t), n = SX.chambrePile(t, annee), write = Math.sin(t * 5);
    const meshes = [SX.chambreDecor(),
      sousBureau(P.transform(M.sixtine({ outfit: 'sweat', sit: true, conf: 0.55 + 0.08 * write, beast: b && SX.BETE.chambre52 }), { ry: Math.PI, t: SX.CHAMBRE_SIXTINE })),
      ...SX.CHAMBRE_CHATS.map((c, i) => P.transform(M.cat(c.who, { tail: t * 2 + i }), { s: 0.85, ry: c.ry, t: c.p })),
      ...pile(0.1, -1.5, Math.min(n, 14), 0), ...(b ? pile(-1.5, -0.75, Math.max(0, n - 12), 3) : [])];
    if (b) for (let k = 0; k < 10; k++) { const x = -1.6 + (k % 5) * 0.32 + (k > 4 ? 0.16 : 0), y = 1.25 + (k > 4 ? 0.3 : 0); meshes.push(P.box([x, y, ZW], [x + 0.13, y + 0.13, ZW + 0.005], ['#ffe066', '#ff9fb8', '#7fd6ff', '#9ff59a'][k % 4])); } // post-it
    const ro = { light: [-0.5, 0.8, 0.5], ambient: 0.3, fog: '#0d0c12', fogFar: 40 };
    P.render(g, [fond()], cam, ro);
    P.render(g, meshes, cam, ro);
    // la lampe : halo chaud, flaque de lumière sur le bureau, pénombre autour (il est tard)
    const L = P.project([-1.25, 0.95, -1.15], cam);
    if (L && g.createRadialGradient) {
      const h = g.createRadialGradient(L[0], L[1] + 12, 4, L[0], L[1] + 12, 110);
      h.addColorStop(0, 'rgba(255,214,140,0.38)'); h.addColorStop(0.6, 'rgba(255,214,140,0.08)'); h.addColorStop(1, 'rgba(8,8,16,0.35)'); g.fillStyle = h; g.fillRect(0, 0, SX.W, SX.H);
    }
    const m = P.project([-0.05, 0.9, -1.2], cam); // vapeur de la tasse
    if (m) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.6; for (let k = 0; k < 2; k++) { g.beginPath(); for (let j = 0; j < 6; j++) { const yy = m[1] - j * 2.5, xx = m[0] + k * 2 + Math.sin(t * 3 + j + k) * 1.2; j ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } }
    // horloge au mur du fond : les aiguilles filent
    const c = P.project([0.9, 2.2, ZW + 0.01], cam);
    if (c) {
      const r = 6, hr = SX.chambreHeure(t, annee);
      g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(c[0], c[1], r + 1, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(c[0], c[1], r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2a2a2e'; for (let k = 0; k < 12; k++) g.fillRect(c[0] + Math.sin(k * Math.PI / 6) * r * 0.82 - 0.3, c[1] - Math.cos(k * Math.PI / 6) * r * 0.82 - 0.3, 0.6, 0.6);
      g.strokeStyle = '#2a2a2e'; g.lineWidth = 1;
      for (const [ang, len] of [[hr / 12 * Math.PI * 2, r * 0.5], [(hr % 1) * Math.PI * 2, r * 0.8]]) { g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] + Math.sin(ang) * len, c[1] - Math.cos(ang) * len); g.stroke(); }
    }
    // calendrier au mur du fond : les mois tournent
    const k = P.project([1.7, 1.5, ZW + 0.01], cam);
    if (k) {
      const mois = SX.copy.mois[Math.min(SX.copy.mois.length - 1, Math.floor(t / 6 * SX.copy.mois.length))];
      g.fillStyle = '#f6f4ec'; g.fillRect(k[0] - 9, k[1] - 7, 18, 14); g.fillStyle = '#c0392b'; g.fillRect(k[0] - 9, k[1] - 7, 18, 4.5);
      SX.text(g, mois, k[0], k[1] - 6.6, { align: 'center', scale: 0.5, color: '#ffffff' });
      g.fillStyle = '#9a9488'; for (let i = 0; i < 12; i++) g.fillRect(k[0] - 7 + (i % 4) * 4, k[1] - 1 + Math.floor(i / 4) * 2.5, 2.2, 1.4);
    }
    // les formules de maths et de chimie jaillissent de sa tête
    const head = P.project([SX.CHAMBRE_SIXTINE[0], 1.3, SX.CHAMBRE_SIXTINE[2]], cam);
    if (head && b) SX.beteAura(g, t, [head[0], head[1] + 16], 26, SX.BETE.chambre52);
    if (head) SX.drawFormulas(g, head[0], head[1] - 6, t, b ? 4 + t / 2 : 2 + t / 3, { scale: 0.7 });
    if (!api.still && t >= 0.2 && !api.fired.has(annee + ':chalk')) { api.fired.add(annee + ':chalk'); api.audio.sfx('chalk'); }
  };
})(globalThis.SX);
