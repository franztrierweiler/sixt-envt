// Chambre d'étude, tard le soir : Sixtine travaille dur à son bureau (sup et spé, puis 5/2). Vue presque isométrique
// (caméra lointaine, focale longue), de dos : le bureau est dans l'angle de la pièce, contre les deux murs. Lampe
// allumée, cahier, tasse qui fume, pile de livres qui monte ; étagère au mur, horloge dont les aiguilles filent,
// calendrier dont les mois tournent ; Bridget et Bébé-chat sur le bureau ; petites fiches de maths au mur.
// D'année en année (sup, spé, 5/2), plus de livres sur l'étagère et en piles, plus de fiches au mur, post-it en 5/2.
// Les formules de maths et de chimie et des dessins de molécules jaillissent de sa tête, de plus en plus vite.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const WOOD = '#7a5434', WOOD_D = '#5e3f26', WALL = '#d9cdb8', WALL_S = '#cbbfa8';
  const BOOKS = ['#b23a3a', '#2f5a8a', '#d9a23a', '#3e7a4a', '#6a3a7a', '#e2e0d6', '#2a2a30', '#c0602a'];
  // Murs : fond en z = -1,7, gauche en x = -1,8. Bureau dans l'angle ; Sixtine assise, face au mur du fond.
  const ZW = -1.7, XW = -1.8;
  SX.CHAMBRE_SIXTINE = [-0.6, 0, -0.38];
  const FRONT = -0.8; // bord avant du bureau
  SX.CHAMBRE_CHATS = [{ who: 'bridget', p: [-1.45, 0.76, -0.55], ry: 1.2, surBureau: true }, { who: 'bebe', p: [0.0, 0.76, -1.0], ry: -0.7, surBureau: true }];
  SX.CHAMBRE_BUREAU = [XW, 0.2]; // largeur du plateau du fond (bureau plus petit)
  const NIV = { sup: 0, spe: 1, 52: 2 };
  SX.chambreNiveau = (annee) => NIV[annee] ?? 1;

  SX.chambrePile = (t, annee) => [2 + Math.floor(t * 1.6), 4 + Math.floor(t * 2), 7 + Math.floor(t * 2.6)][SX.chambreNiveau(annee)];
  SX.chambreHeure = (t, annee) => (annee === '52' ? 22 + t * 1.1 : 21 + t); // heures (au-delà de 24 : après minuit)
  SX.chambreLivres = (annee) => [[5, 3], [13, 11], [13, 13]][SX.chambreNiveau(annee)]; // livres debout sur chaque étagère
  // Fiches mémo au mur : [mur ('fond' ou 'gauche'), a (x ou z), y, couleur, titre, inclinaison] ; leur nombre croît.
  const TITRES = ['Ker u', 'Im u', 'det A', 'Tr A', 'rg A', 'dim E', 'P(A)', 'lim', 'ln x', 'e^x', 'Sp(A)', 'E(X)', 'f\'(x)', 'u o v', 'n!', 'Z/nZ'];
  const FICHES = (() => {
    const out = [], C = ['#f8f6ee', '#fff4b8', '#d8ecff', '#ffd8e2', '#dff5d8'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { // mur du fond, au-dessus du bureau, autour de l'horloge
      const x = -1.7 + c * 0.2 + (r % 2) * 0.08 + (SX.hash(r * 9 + c) - 0.5) * 0.05, y = 1.05 + r * 0.17 + (SX.hash(c * 3 + r) - 0.5) * 0.04;
      if (x > 0.15) continue;
      out.push(['fond', x, y, C[(r + c * 2) % C.length], TITRES[(r * 9 + c) % TITRES.length], (SX.hash(r * 5.3 + c) - 0.5) * 0.25]);
    }
    for (let r = 0; r < 2; r++) for (let c = 0; c < 7; c++) out.push(['gauche', -1.55 + c * 0.2 + (r % 2) * 0.09, 1.0 + r * 0.17 + (r ? 0.95 : 0), C[(r + c) % C.length], TITRES[(c * 5 + r) % TITRES.length], (SX.hash(r * 7.1 + c) - 0.5) * 0.25]);
    return out.sort((a, b) => SX.hash(a[1] * 31 + a[2] * 17) - SX.hash(b[1] * 31 + b[2] * 17)); // ordre d'apparition au fil des années
  })();
  SX.chambreFiches = (annee) => FICHES.slice(0, [12, 28, FICHES.length][SX.chambreNiveau(annee)]);
  // Caméra presque isométrique, derrière Sixtine, en hauteur ; elle glisse doucement et se rapproche un peu.
  SX.chambreCamera = (t) => {
    const k = ease(t / 6), d = [1 - 0.25 * k, 0.95, 1.25], n = Math.hypot(...d), D = 15 - 2 * k, c = [-0.6, 0.95, -0.95];
    return P.camera(c.map((v, i) => v + d[i] / n * D), c, 17);
  };

  const DECOR = {}; let FOND = null;
  function fond() { // murs et parquet : premier calque
    if (FOND) return FOND;
    const parts = [P.box([XW, -0.05, ZW], [3.2, 0, 2.6], '#8a6a4a'), P.box([XW, 0, ZW - 0.1], [3.2, 2.8, ZW], WALL), P.box([XW - 0.1, 0, ZW], [XW, 2.8, 2.6], WALL_S),
      P.box([XW, 0, ZW], [3.2, 0.1, ZW + 0.03], '#efe9dc'), P.box([XW, 0, ZW], [XW + 0.03, 0.1, 2.6], '#efe9dc')]; // plinthes
    for (let k = 1; k < 9; k++) parts.push(P.box([XW + k * 0.56, 0, ZW], [XW + k * 0.56 + 0.015, 0.002, 2.6], '#6e5238')); // lames de parquet
    parts.push(P.box([-0.2, 0.002, -0.9], [1.6, 0.006, 1.2], '#7a3a3a'), P.box([-0.1, 0.006, -0.8], [1.5, 0.008, 1.1], '#a85a4a')); // tapis
    FOND = P.merge(...parts);
    return FOND;
  }
  SX.chambreDecor = function (annee = 'spe') {
    if (DECOR[annee]) return DECOR[annee];
    const X1 = SX.CHAMBRE_BUREAU[1], parts = [
      // petit bureau d'angle : plateau en L contre les deux murs, pieds, caisson
      P.box([XW, 0.72, ZW], [X1, 0.76, FRONT], WOOD), P.box([XW, 0.72, FRONT], [-1.15, 0.76, -0.2], WOOD),
      ...[[X1 - 0.04, FRONT - 0.04], [-1.19, -0.24], [-1.19, FRONT - 0.04]].map(([x, z]) => P.box([x - 0.03, 0, z - 0.03], [x + 0.03, 0.72, z + 0.03], WOOD_D)),
      P.box([X1 - 0.38, 0.3, ZW + 0.02], [X1 - 0.02, 0.72, FRONT - 0.02], WOOD_D), P.box([X1 - 0.35, 0.5, FRONT - 0.02], [X1 - 0.05, 0.68, FRONT], WOOD),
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
      P.cyl(-0.3, -0.95, 0.045, 0.045, 0.76, 0.86, '#c0392b', 8), P.box([-0.255, 0.79, -0.96], [-0.23, 0.84, -0.94], '#c0392b'),
      P.transform(P.box([-0.1, 0, -0.14], [0.1, 0.003, 0.14], '#f4f2ea'), { ry: 0.4, t: [-1.45, 0.761, -0.6] }),
      P.transform(P.box([-0.1, 0, -0.14], [0.1, 0.003, 0.14], '#eceae0'), { ry: -0.3, t: [-1.4, 0.764, -0.25] }),
    ];
    const [n1, n2] = SX.chambreLivres(annee);
    for (const [y, n] of [[1.48, n1], [1.93, n2]]) for (let k = 0; k < n; k++) { // livres debout sur l'étagère
      const z = -1.55 + k * 0.1, h = 0.24 + 0.1 * SX.hash(k * 3.1 + y);
      parts.push(P.box([XW + 0.02, y, z], [XW + 0.22, y + h, z + 0.08], BOOKS[(k * 3 + Math.round(y * 10)) % BOOKS.length]));
    }
    const bulb = M.ell([-1.25, 1.0, -1.15], 0.06, 0.03, 0.06, '#fff2c0', 6); bulb.faces.forEach((f) => { f.e = true; });
    if (annee === '52') for (let k = 0; k < 4; k++) parts.push(P.box([XW + 0.02, 2.2 + k * 0.045, -1.5 + k * 0.03], [XW + 0.23, 2.24 + k * 0.045, -1.2 + k * 0.03], BOOKS[(k * 5) % BOOKS.length])); // livres couchés par-dessus
    DECOR[annee] = P.merge(...parts, bulb);
    return DECOR[annee];
  };
  function pile(x, z, n, seed) { // livres couchés, empilés de travers
    const out = [];
    for (let k = 0; k < n; k++) out.push(P.transform(P.box([-0.15, 0, -0.11], [0.15, 0.045, 0.11], BOOKS[(k + seed) % BOOKS.length]), { ry: (SX.hash(k * 1.7 + seed) - 0.5) * 0.5, t: [x, 0.76 + k * 0.046, z] }));
    return out;
  }

  // Retire les faces cachées sous le plateau (ses jambes) : vues d'en haut, elles passeraient devant le bureau.
  const sousBureau = (m) => ({ verts: m.verts, faces: m.faces.filter((f) => !f.i.every((i) => m.verts[i][1] < 0.72 && m.verts[i][2] < FRONT + 0.02)) });
  // Fiches au mur, dessinées en 2D entre les murs et le mobilier : carton coloré, titre en rouge, lignes de notes.
  function fiches(g, cam, annee) {
    for (const [mur, a, y, c, titre, tilt] of SX.chambreFiches(annee)) {
      const w = 0.15, h = 0.11, pt = (du, dv) => { const u = du * Math.cos(tilt) - dv * Math.sin(tilt), v = du * Math.sin(tilt) + dv * Math.cos(tilt); return P.project(mur === 'fond' ? [a + u, y + v, ZW + 0.005] : [XW + 0.005, y + v, a + u], cam); };
      const q = [pt(-w / 2, h / 2), pt(w / 2, h / 2), pt(w / 2, -h / 2), pt(-w / 2, -h / 2)];
      if (q.some((p) => !p)) continue;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0] + 0.6, p[1] + 0.6) : g.moveTo(p[0] + 0.6, p[1] + 0.6))); g.closePath(); g.fill();
      g.fillStyle = c; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
      const lerp = (p, r, k) => [p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k];
      g.strokeStyle = '#c0392b'; g.lineWidth = 0.35; { const l = lerp(q[0], q[3], 0.25), r = lerp(q[1], q[2], 0.25); g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(r[0], r[1]); g.stroke(); } // filet rouge
      g.strokeStyle = '#2f4a8a'; g.lineWidth = 0.3;
      for (const k of [0.5, 0.68, 0.86]) { const l = lerp(q[0], q[3], k), r = lerp(q[1], q[2], k), e = 0.55 + 0.4 * SX.hash(a * 13 + k * 7); g.beginPath(); g.moveTo(l[0] + 0.5, l[1]); g.lineTo(l[0] + (r[0] - l[0]) * e, l[1] + (r[1] - l[1]) * e); g.stroke(); } // notes
      const c0 = lerp(lerp(q[0], q[1], 0.5), lerp(q[3], q[2], 0.5), 0.05);
      SX.text(g, titre, c0[0], c0[1], { align: 'center', scale: 0.28, color: '#1a2a5a' });
      g.fillStyle = '#d23a3a'; g.fillRect(c0[0] - 0.4, c0[1] - 0.9, 0.8, 0.8); // punaise
    }
  }
  // Dessins de molécules qui jaillissent de sa tête : benzène, eau, dioxyde de carbone, méthane, éthanol.
  const ATOME = { C: '#3a3a40', O: '#e0403a', H: '#f4f4f0', N: '#3a6ad8' };
  const MOLS = [
    { a: [...Array(6).keys()].map((k) => ['C', Math.cos(k * Math.PI / 3), Math.sin(k * Math.PI / 3)]), l: [[0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1]] }, // benzène
    { a: [['O', 0, 0], ['H', -0.8, 0.6], ['H', 0.8, 0.6]], l: [[0, 1, 1], [0, 2, 1]] }, // eau
    { a: [['C', 0, 0], ['O', -1.1, 0], ['O', 1.1, 0]], l: [[0, 1, 2], [0, 2, 2]] }, // CO2
    { a: [['C', 0, 0], ['H', 0, -1], ['H', 0.95, 0.35], ['H', -0.95, 0.35], ['H', 0, 0.9]], l: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] }, // méthane
    { a: [['C', -0.9, 0], ['C', 0, 0.5], ['O', 0.9, 0], ['H', 1.5, 0.4], ['N', -1.6, 0.6]], l: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1]] }, // aminoalcool
  ];
  SX.chambreMolecules = (t, rate) => {
    const out = [];
    for (let i = 0; i < 60; i++) {
      const t0 = 0.3 + i / rate; if (t0 >= t) break;
      const u = (t - t0) / 3; if (u >= 1) continue;
      out.push({ m: MOLS[i % MOLS.length], u, dx: (SX.hash(i * 5.1 + 2) - 0.5) * 170, rot: t * (0.6 + SX.hash(i)) + i, s: 6 + 4 * u });
    }
    return out;
  };
  function molecules(g, x, y, t, rate) {
    for (const { m, u, dx, rot, s } of SX.chambreMolecules(t, rate)) {
      const cx = x + dx * u, cy = y - 10 - 70 * u, al = Math.min(1, u * 6) * (1 - u * u), P2 = m.a.map(([, ax, ay]) => [cx + (ax * Math.cos(rot) - ay * Math.sin(rot)) * s, cy + (ax * Math.sin(rot) + ay * Math.cos(rot)) * s]);
      g.save(); g.globalAlpha = al;
      g.strokeStyle = '#dfe6ee'; g.lineWidth = 0.6;
      for (const [i, j, n] of m.l) for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 1.1, dxl = P2[j][0] - P2[i][0], dyl = P2[j][1] - P2[i][1], L = Math.hypot(dxl, dyl) || 1; g.beginPath(); g.moveTo(P2[i][0] - dyl / L * o, P2[i][1] + dxl / L * o); g.lineTo(P2[j][0] - dyl / L * o, P2[j][1] + dxl / L * o); g.stroke(); }
      m.a.forEach(([e], k) => { g.fillStyle = ATOME[e]; g.beginPath(); g.arc(P2[k][0], P2[k][1], e === 'H' ? 1.2 : 1.9, 0, Math.PI * 2); g.fill(); });
      g.restore();
    }
  }

  SX.chambre = function (g, t, api, annee) {
    const b = annee === '52', niv = SX.chambreNiveau(annee);
    g.fillStyle = '#0d0c12'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = SX.chambreCamera(t), n = SX.chambrePile(t, annee), write = Math.sin(t * 5);
    const meshes = [SX.chambreDecor(annee),
      sousBureau(P.transform(M.sixtine({ outfit: 'sweat', sit: true, conf: 0.55 + 0.08 * write, beast: b && SX.BETE.chambre52 }), { ry: Math.PI, t: SX.CHAMBRE_SIXTINE })),
      ...SX.CHAMBRE_CHATS.map((c, i) => P.transform(M.cat(c.who, { tail: t * 2 + i }), { s: 0.85, ry: c.ry, t: c.p })),
      ...pile(-0.05, -1.5, Math.min(n, 14), 0), ...(niv > 0 ? pile(-1.5, -0.95, Math.max(0, n - (b ? 12 : 9)), 3) : [])];
    if (b) for (let k = 0; k < 10; k++) { const x = -1.6 + (k % 5) * 0.32 + (k > 4 ? 0.16 : 0), y = 1.25 + (k > 4 ? 0.3 : 0); meshes.push(P.box([x, y, ZW], [x + 0.13, y + 0.13, ZW + 0.005], ['#ffe066', '#ff9fb8', '#7fd6ff', '#9ff59a'][k % 4])); } // post-it
    const ro = { light: [-0.5, 0.8, 0.5], ambient: 0.3, fog: '#0d0c12', fogFar: 40 };
    P.render(g, [fond()], cam, ro);
    fiches(g, cam, annee);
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
    if (head) { molecules(g, head[0], head[1] - 4, t, 0.8 + niv * 0.5 + t / 6); SX.drawFormulas(g, head[0], head[1] - 6, t, [1.6, 2, 4][niv] + t / [4, 3, 2][niv], { scale: 0.7 }); }
    if (!api.still && t >= 0.2 && !api.fired.has(annee + ':chalk')) { api.fired.add(annee + ':chalk'); api.audio.sfx('chalk'); }
  };
})(globalThis.SX);
