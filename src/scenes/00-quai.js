// Plan 0 — Le quai (6 s) : station voûtée carrelée de blanc, les feux de la rame grandissent au fond du tunnel,
// la rame entre et freine. Au tout début, une rame arrive dans l'autre sens sur la seconde voie (de derrière la
// caméra vers le tunnel) et s'arrête à quai. Le titre du film apparaît en bas à gauche, et dessous, en petit,
// « Une production IA de Franz ».
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const face = (verts, c, e) => ({ verts, faces: [{ i: verts.map((_, k) => k), c, e }] });
  const Z0 = 12, Z1 = -40; // la station, de l'entrée du plan à la bouche du tunnel
  const PL = 1.0; // hauteur du quai

  // Section de la voûte : piédroits verticaux puis demi-ellipse, de x = −7 à 7.
  const SECTION = (() => {
    const pts = [[-7, 0], [-7, 3.2]];
    for (let k = 1; k < 12; k++) { const a = Math.PI - Math.PI * k / 12; pts.push([7 * Math.cos(a), 3.2 + 3.6 * Math.sin(a)]); }
    return pts.concat([[7, 3.2], [7, 0]]);
  })();

  const NEON_Z = -4; // le tube qui grésille
  const PLAQUES = [{ x: 6.9, z: -24 }, { x: 6.9, z: -14 }, { x: -6.9, z: -10 }, { x: -6.9, z: -2 }]; // nom de la station

  // Voyageurs qui attendent sur le quai, dessinés en détail (SX.drawVoyageur), dans la pénombre.
  const QUAI_PAX = [
    ['manteau', -4.6, -6, 1, { corps: '#4a3e34', jambes: '#232326', peau: '#b08670', extra: '#7a2e3e' }],
    ['etudiante', -5.5, -9.5, -1, { corps: '#6a3a32', jambes: '#22283a', peau: '#c49a86', extra: '#3a3a52' }],
    ['costume', -3.7, -13, 1, { corps: '#24282f', jambes: '#202329', peau: '#9a7058', extra: '#5a2424' }],
    ['agee', -6.0, -16.5, 1, { corps: '#56485e', jambes: '#2e2a33', peau: '#c49a86', extra: '#4a3c30' }],
    ['jeune', -4.4, -20, -1, { corps: '#2e4a6a', jambes: '#22283a', peau: '#7a5340', extra: '#9a9a9a' }],
    ['telephone', -5.2, -24, 1, { corps: '#3a4a30', jambes: '#262626', peau: '#8a6450', extra: '#4a7aa8' }],
    ['lectrice', -6.1, -2.8, 1, { corps: '#2a3e4a', jambes: '#2e2e2e', peau: '#a37b62', extra: '#cfc8b0' }],
    ['casquette', -3.6, -28, -1, { corps: '#7a5222', jambes: '#2e2e2e', peau: '#5a3a2a', extra: '#9a2a22' }],
  ].map(([type, x, z, dir, c], seed) => ({ type, x, z, dir, seed: seed + 20, colors: SX.voyageurCouleurs(c, 0.45) }));
  SX.quaiVoyageurs = () => QUAI_PAX;
  // Plaques émaillées au nom de la station (liseré blanc, fond bleu), rendues après le mur et ses joints.
  const PLAQUES_MESH = [
    P.merge(...PLAQUES.map(({ x, z }) => face([[x, 2.25, z - 0.05], [x, 2.25, z + 3.45], [x, 2.95, z + 3.45], [x, 2.95, z - 0.05]], '#f4f4f0'))),
    P.merge(...PLAQUES.map(({ x, z }) => { const o = x > 0 ? -0.005 : 0.005; return face([[x + o, 2.29, z], [x + o, 2.29, z + 3.4], [x + o, 2.91, z + 3.4], [x + o, 2.91, z]], '#22408f'); })),
  ];

  // Panneau d'information suspendu : bandeau (heure, « Prochains trains »), direction, temps d'attente des deux
  // prochains trains en lettres orangées sur matrice de points ; « à quai » clignote quand la rame arrive (4,6 s).
  SX.quaiInfo = (t) => {
    const m = t < 4.6 ? Math.max(1, Math.ceil((4.6 - t) / 4)) : 0;
    return { ligne: '9', direction: SX.copy.quaiDirection, heure: '07:4' + (t < 3 ? '8' : '9'), trains: [{ min: m }, { min: m + 6 }] };
  };
  function panneau(g, cam, t) {
    const z = -1.39, pr = (x, y) => P.project([x, y, z], cam);
    const quad = (x0, y0, x1, y1, c) => { const q = [pr(x0, y0), pr(x1, y0), pr(x1, y1), pr(x0, y1)]; if (q.some((v) => !v)) return; g.fillStyle = c; g.beginPath(); q.forEach((v, n) => (n ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath(); g.fill(); };
    const a = pr(-5.65, 4.35), b = pr(-2.15, 4.35);
    if (!a || !b) return;
    const W = Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.5; // pixels par mètre
    const txt = (s, x, y, h, color, align = 'left') => { const p = pr(x, y); if (p) SX.text(g, s, p[0], p[1] - h * W / 2, { scale: h * W / 7, align, color }); };
    const I = SX.quaiInfo(t), OR = '#ffa53a', ORd = '#a8641c';
    quad(-5.62, 3.28, -2.18, 4.32, '#3d4148'); // cadre métallique
    quad(-5.58, 4.04, -2.22, 4.28, '#1b1d21'); // bandeau du haut
    txt(SX.copy.quaiLigne, -5.5, 4.16, 0.1, '#d9dde2');
    txt(I.heure, -2.3, 4.16, 0.13, '#d9dde2', 'right');
    quad(-5.58, 3.32, -2.22, 4.0, '#0a0a0c'); // écran
    txt(I.direction, -5.5, 3.84, 0.115, ORd);
    I.trains.forEach((tr, k) => {
      const y = 3.62 - k * 0.2, label = tr.min === 0 ? SX.copy.quaiAQuai : tr.min + ' min';
      txt((k + 1) + '', -5.5, y, 0.13, OR);
      txt(SX.copy.quaiTerminus, -5.3, y, 0.13, OR);
      if (!(tr.min === 0 && Math.floor(t * 3) % 2)) txt(label, -2.3, y, 0.13, OR, 'right');
    });
    const p0 = pr(-5.58, 4.0), p1 = pr(-2.22, 3.32); // matrice de points : fines lignes sombres
    if (p0 && p1 && W > 18) {
      g.fillStyle = 'rgba(10,10,12,0.45)';
      for (let x = p0[0]; x < p1[0]; x += 0.8) g.fillRect(x, p0[1], 0.25, p1[1] - p0[1]);
      for (let y = p0[1]; y < p1[1]; y += 0.8) g.fillRect(p0[0], y, p1[0] - p0[0], 0.25);
    }
    const h = pr(-3.9, 3.3); // reflet du néon sur la vitre
    if (h) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(a[0] + 2, a[1] + 1, (b[0] - a[0]) * 0.4, 1.2); }
  }
  function voyageurs(g, cam, t) {
    for (const p of QUAI_PAX.slice().sort((a, b) => a.z - b.z)) { // du fond vers l'avant
      const foot = P.project([p.x, PL, p.z], cam), head = P.project([p.x, PL + (p.type === 'enfant' ? 1.1 : 1.72), p.z], cam);
      if (!foot || !head) continue;
      g.save(); g.globalAlpha = Math.max(0.25, 1 - foot[2] / 40); // la pénombre gagne au loin
      SX.drawVoyageur(g, p, foot[0], foot[1], foot[1] - head[1], t);
      g.restore();
    }
  }

  // Lumière d'ambiance : station dans la pénombre, un peu éclaircie par les phares qui approchent.
  SX.quaiLumiere = (t) => 0.24 + 0.08 * SX.quaiAmbiance(t).lueur;

  // Carrelage blanc biseauté du métro parisien (carreaux de 15 × 7,5 cm, posés en quinconce) : joints dessinés en 2D.
  // rangs : un joint horizontal tous les 15 cm le long de la section (piédroits et voûte), sur toute la longueur ;
  // verticaux : sur les piédroits, près de la caméra, tous les 30 cm, décalés d'un demi-carreau d'un rang à l'autre.
  SX.quaiJoints = (camZ) => {
    const rangs = [], verticaux = [], zMax = Math.min(Z0, camZ - 1.5);
    let acc = 0;
    for (let k = 0; k + 1 < SECTION.length; k++) {
      const [x0, y0] = SECTION[k], [x1, y1] = SECTION[k + 1], L = Math.hypot(x1 - x0, y1 - y0);
      for (let u = (0.15 - acc % 0.15) % 0.15; u < L; u += 0.15) {
        const x = x0 + (x1 - x0) * u / L, y = y0 + (y1 - y0) * u / L;
        if (y > (x < 0 ? PL : 0.3) && y < 3.04 || y > 3.22) rangs.push([x * 0.997, y * 0.997 + 0.01]);
      }
      acc += L;
    }
    for (const x of [-6.985, 6.985]) {
      let row = 0;
      for (let y = x < 0 ? PL : 0.3; y < 3.04; y += 0.15, row++) for (let z = -14 + (row % 2) * 0.15; z < zMax; z += 0.3) verticaux.push([[x, y, z], [x, y + 0.15, z]]);
    }
    return { rangs, verticaux, z0: -24, z1: zMax };
  };
  function carrelage(g, cam, camZ) {
    const J = SX.quaiJoints(camZ), seg = (a, b) => { const p = P.project(a, cam), q = P.project(b, cam); if (p && q) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } };
    g.save(); g.lineWidth = 0.35;
    g.strokeStyle = 'rgba(30,34,34,0.45)'; g.beginPath();
    for (const [x, y] of J.rangs) seg([x, y, J.z0], [x, y, J.z1]);
    for (const [a, b] of J.verticaux) seg(a, b);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); // biseau : reflet juste sous chaque joint
    for (const [x, y] of J.rangs) seg([x, y - 0.03, J.z0], [x, y - 0.03, J.z1]);
    g.stroke(); g.restore();
  }
  let DECOR = null;
  function decor() {
    if (DECOR) return DECOR;
    const parts = [];
    // voûte carrelée (faces doubles, vues de l'intérieur), découpée en tronçons de 4 m
    for (let z = Z1; z < Z0; z += 4) for (let k = 0; k + 1 < SECTION.length; k++) {
      const [x0, y0] = SECTION[k], [x1, y1] = SECTION[k + 1];
      parts.push(face([[x0, y0, z], [x1, y1, z], [x1, y1, z + 4], [x0, y0, z + 4]], k % 2 ? '#e7ebe8' : '#dfe4e1'));
    }
    // frise de carreaux ocre au bas de la voûte, comme dans les stations anciennes
    for (const x of [-6.97, 6.97]) for (let z = Z1; z < Z0; z += 8) parts.push(face([[x, 3.05, z], [x, 3.2, z], [x, 3.2, z + 8], [x, 3.05, z + 8]], '#b8893e'));
    // rampes de néons (sauf celle qui grésille, dessinée à part)
    for (const x of [-3.2, 3.2]) for (let z = Z1; z < Z0; z += 6) if (!(x < 0 && z === NEON_Z)) parts.push(face([[x - 0.08, 6.2, z], [x + 0.08, 6.2, z], [x + 0.08, 6.2, z + 5], [x - 0.08, 6.2, z + 5]], '#fffbe8', true));
    // bande d'éveil de vigilance (podotactile) le long du bord du quai
    for (let z = Z1; z < Z0; z += 4) parts.push(P.box([-2.95, PL - 0.01, z], [-2.45, PL + 0.012, z + 4], '#a6a39a'));
    // panneau d'information suspendu, feu de signal à l'entrée du tunnel
    for (const x of [-5.0, -2.8]) parts.push(P.box([x - 0.025, 4.35, -1.52], [x + 0.025, 6.0, -1.48], '#3a3d42')); // tiges de suspension
    parts.push(P.box([-5.65, 3.25, -1.62], [-2.15, 4.35, -1.4], '#2b2e33')); // boîtier
    parts.push(P.box([2.1, 1.6, Z1 + 0.05], [2.6, 2.9, Z1 + 0.35], '#141414'));
    // quai, bordure blanche, voies et rails, bouche du tunnel
    for (let z = Z1; z < Z0; z += 4) { // par tronçons : une face qui passe derrière la caméra n'est pas dessinée
      parts.push(P.box([-7, 0, z], [-2.2, PL, z + 4], '#5a544e'), P.box([-2.4, PL - 0.02, z], [-2.2, PL + 0.005, z + 4], '#f2f2ee'));
      parts.push(face([[-2.2, 0, z], [7, 0, z], [7, 0, z + 4], [-2.2, 0, z + 4]], '#2d2a28'));
    }
    for (const x of [-0.75, 0.75, 3.45, 4.95]) for (let z = Z1 - 40; z < Z0; z += 8) parts.push(P.box([x - 0.05, 0, z], [x + 0.05, 0.16, z + 8], '#8d8f93'));
    parts.push(face([[-7, 0, Z1], [7, 0, Z1], [7, 3.2, Z1], [3.5, 6.3, Z1], [-3.5, 6.3, Z1], [-7, 3.2, Z1]], '#08080b'));
    // le nom de la station sur plaques bleues, affiches (chats !) dans des cadres, sièges
    [['#f0b54a', '#3a2a1e'], ['#7fc3e8', '#f4f1e8'], ['#e86b5a', '#fff3d6']].forEach(([bg, fg], k) => {
      const z = -32 + k * 11;
      parts.push(face([[6.97, 1.2, z], [6.97, 1.2, z + 2.4], [6.97, 3.0, z + 2.4], [6.97, 3.0, z]], '#5a5f63'));
      parts.push(face([[6.95, 1.3, z + 0.1], [6.95, 1.3, z + 2.3], [6.95, 2.9, z + 2.3], [6.95, 2.9, z + 0.1]], bg));
      parts.push(face([[6.93, 1.6, z + 0.7], [6.93, 1.6, z + 1.7], [6.93, 2.3, z + 1.7], [6.93, 2.3, z + 0.7]], fg)); // silhouette de chat
      parts.push(face([[6.93, 2.3, z + 0.75], [6.93, 2.55, z + 0.85], [6.93, 2.3, z + 1.0]], fg), face([[6.93, 2.3, z + 1.4], [6.93, 2.55, z + 1.55], [6.93, 2.3, z + 1.65]], fg));
    });
    for (const z of [-12, -4, 6]) parts.push(P.box([-6.9, PL + 0.45, z], [-6.5, PL + 0.52, z + 1.6], '#e07a2b'), P.box([-6.95, PL, z + 0.75], [-6.85, PL + 0.5, z + 0.85], '#555'));
    DECOR = P.merge(...parts);
    return DECOR;
  }
  SX.quaiDecor = decor;

  // La rame : face avant claire, pare-brise sombre, deux phares ; caisse vert d'eau.
  let TRAIN = null;
  function train() {
    if (TRAIN) return TRAIN;
    const W0 = -1.45, W1 = 1.45, B = 0.25, T = 3.6;
    TRAIN = P.merge(
      P.box([W0, B, -60], [W1, T, 0], '#7fa79a'), // caisse : vers −z, derrière la face avant
      P.box([W0 + 0.05, B, 0], [W1 - 0.05, T - 0.1, 0.05], '#e9ecea'),
      face([[W0 + 0.3, 2.1, 0.07], [W1 - 0.3, 2.1, 0.07], [W1 - 0.3, 3.2, 0.07], [W0 + 0.3, 3.2, 0.07]], '#1b2228'),
      P.box([W0 - 0.01, B + 0.9, -60], [W1 + 0.01, B + 1.0, -1], '#e9ecea'),
      ...[-0.9, 0.9].map((x) => face([[x - 0.2, 1.0, 0.08], [x + 0.2, 1.0, 0.08], [x + 0.2, 1.3, 0.08], [x - 0.2, 1.3, 0.08]], '#fff6d0', true)));
    return TRAIN;
  }

  // Rame de l'autre sens, sur la seconde voie (axe x = 4,2) : elle entre de derrière la caméra, file vers le tunnel
  // et s'arrête (avant à z = −36) à 2,6 s. Voitures en tronçons de 4 m (une face qui passe derrière la caméra sauterait) :
  // caisse vert d'eau, bandeau de fenêtres éclairées, portes, toit gris.
  const AUTRE_X = 4.2, AUTRE_ARRET = 2.6;
  SX.quaiAutreRame = (t) => { const u = Math.min(1, t / AUTRE_ARRET); return -36 + 70 * (1 - u) * (1 - u); }; // z de l'avant
  let AUTRE = null;
  function autreRame() {
    if (AUTRE) return AUTRE;
    const W0 = AUTRE_X - 1.45, W1 = AUTRE_X + 1.45, parts = [];
    for (let z = 0; z < 60; z += 4) {
      const porte = (z / 4) % 3 === 1;
      parts.push(P.box([W0, 0.25, z], [W1, 1.25, z + 4], '#7fa79a'), P.box([W0, 3.1, z], [W1, 3.6, z + 4], '#9aa0a4'));
      if (porte) parts.push(P.box([W0, 1.25, z], [W1, 3.1, z + 0.8], '#7fa79a'), P.box([W0 - 0.02, 0.3, z + 0.8], [W1 + 0.02, 2.9, z + 2.4], '#c9ccc4'), P.box([W0, 1.25, z + 2.4], [W1, 3.1, z + 4], '#7fa79a'));
      else parts.push(P.box([W0, 1.25, z], [W1, 1.45, z + 4], '#7fa79a'), P.box([W0 + 0.02, 1.45, z + 0.2], [W1 - 0.02, 2.6, z + 3.8], '#f3e2a8', { e: true }), P.box([W0, 2.6, z], [W1, 3.1, z + 4], '#7fa79a'));
    }
    parts.push(P.box([W0 + 0.05, 0.25, -0.05], [W1 - 0.05, 3.5, 0], '#e9ecea'), ...[-0.9, 0.9].map((dx) => P.box([AUTRE_X + dx - 0.2, 1.0, -0.08], [AUTRE_X + dx + 0.2, 1.3, -0.05], '#ff4a3a', { e: true }))); // feux arrière rouges
    AUTRE = parts;
    return AUTRE;
  }

  // Position des phares : ils viennent du fond du tunnel et ralentissent sans en sortir (z < −40).
  SX.quaiPhares = (t) => { const u = Math.min(1, t / 5); return -160 + 115 * (1 - (1 - u) * (1 - u)); };

  // Ambiance à l'instant t : lueur des phares (0 → 1), néon allumé ou non, état du signal.
  SX.quaiAmbiance = (t) => {
    const k = Math.floor(t * 20), burst = t % 1.7 < 0.35; // le tube grésille par salves
    return { lueur: Math.min(1, Math.max(0, (SX.quaiPhares(t) + 160) / 115)) ** 1.6, neon: !(burst && SX.hash(k * 1.93) < 0.55), signal: t < 1.4 ? 'rouge' : 'vert' };
  };

  SX.defineScene({
    id: 'quai', order: 0, duration: 6,
    draw(g, t, api) {
      g.fillStyle = '#08080b'; g.fillRect(0, 0, SX.W, SX.H);
      // la rame arrive du fond et s'arrête à 4,6 s (décélération)
      const zf = SX.quaiPhares(t);
      const cam = P.camera([-4.2 + 0.3 * ease(t / 6), 2.6, 9 - 1.2 * ease(t / 6)], [-0.6, 2.0, -40], 58);
      const amb = SX.quaiAmbiance(t);
      const neon = { verts: [[-3.28, 6.2, NEON_Z], [-3.12, 6.2, NEON_Z], [-3.12, 6.2, NEON_Z + 5], [-3.28, 6.2, NEON_Z + 5]], faces: [{ i: [0, 1, 2, 3], c: amb.neon ? '#fffbe8' : '#4a4a44', e: amb.neon }] };
      const feu = P.box([2.22, 2.3, Z1 + 0.36], [2.48, 2.56, Z1 + 0.4], amb.signal === 'rouge' ? '#ff3b30' : '#35e06a');
      feu.faces.forEach((f) => { f.e = true; });
      P.render(g, [decor(), neon, feu], cam, { light: [0.2, 0.9, 0.4], ambient: SX.quaiLumiere(t), fog: '#08080b', fogFar: 40 }); // station dans la pénombre, la rame reste invisible
      carrelage(g, cam, 9 - 1.2 * ease(t / 6));
      const zr = SX.quaiAutreRame(t); // la rame de l'autre sens, en tronçons (ceux derrière la caméra ne sont pas dessinés)
      P.render(g, autreRame().map((m) => P.transform(m, { t: [0, 0, zr] })), cam, { light: [0.2, 0.9, 0.4], ambient: SX.quaiLumiere(t) + 0.2, fog: '#08080b', fogFar: 40 });
      for (const m of PLAQUES_MESH) P.render(g, [m], cam, { light: [0.2, 0.9, 0.4], ambient: SX.quaiLumiere(t) + 0.15, fog: '#08080b', fogFar: 40 });
      voyageurs(g, cam, t);
      g.fillStyle = 'rgba(4,4,8,0.12)'; g.fillRect(0, 0, SX.W, SX.H); // pénombre
      // la lumière des phares envahit la bouche du tunnel et fait luire les rails
      const mouth = P.project([0, 2.2, Z1], cam);
      if (mouth && g.createRadialGradient) {
        const h = g.createRadialGradient(mouth[0], mouth[1] + 8, 0, mouth[0], mouth[1] + 8, 70);
        h.addColorStop(0, `rgba(255,240,200,${0.45 * amb.lueur})`); h.addColorStop(1, 'rgba(255,240,200,0)');
        g.fillStyle = h; g.fillRect(0, 0, SX.W, SX.H);
      }
      g.save(); g.strokeStyle = `rgba(255,236,190,${0.15 + 0.7 * amb.lueur})`; g.lineWidth = 0.6;
      for (const x of [-0.75, 0.75]) {
        const a = P.project([x, 0.17, Z1], cam), b = P.project([x, 0.17, 4], cam);
        if (a && b) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      }
      g.restore();
      // halo du feu de signal
      const fq = P.project([2.35, 2.43, Z1 + 0.4], cam);
      if (fq && g.createRadialGradient) {
        const c = amb.signal === 'rouge' ? '255,59,48' : '53,224,106', h = g.createRadialGradient(fq[0], fq[1], 0, fq[0], fq[1], 5);
        h.addColorStop(0, `rgba(${c},0.8)`); h.addColorStop(1, `rgba(${c},0)`); g.fillStyle = h; g.beginPath(); g.arc(fq[0], fq[1], 5, 0, Math.PI * 2); g.fill();
      }
      panneau(g, cam, t);
      // le souffle de la rame soulève un papier sur le quai
      if (t > 3) {
        const u = (t - 3) / 3, pp = P.project([-3.5 - 1.5 * u, PL + 0.1 + 0.9 * Math.sin(u * Math.PI), 2 - 6 * u], cam);
        if (pp) { g.fillStyle = '#d8d4c8'; g.save(); g.translate(pp[0], pp[1]); g.rotate(t * 5); g.fillRect(-1.5, -1, 3, 2); g.restore(); }
      }
      // halo des phares dans l'obscurité du tunnel
      for (const x of [-0.9, 0.9]) {
        const q = P.project([x, 1.15, zf - 0.1], cam);
        if (!q) continue;
        const r = Math.min(16, 240 / q[2]), halo = g.createRadialGradient ? g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r) : null;
        if (halo) { halo.addColorStop(0, 'rgba(255,246,208,0.75)'); halo.addColorStop(1, 'rgba(255,246,208,0)'); g.fillStyle = halo; } else g.fillStyle = 'rgba(255,246,208,0.5)';
        g.beginPath(); g.arc(q[0], q[1], r, 0, Math.PI * 2); g.fill();
      }
      // nom de la station sur les plaques, en perspective (le texte se lit de gauche à droite face au mur)
      for (const { x, z } of PLAQUES) {
        const xo = x > 0 ? x - 0.012 : x + 0.012, zAt = (u) => (x > 0 ? z + 0.2 + 3.0 * u : z + 3.2 - 3.0 * u);
        const a = P.project([xo, 2.6, zAt(0)], cam), b = P.project([xo, 2.6, zAt(1)], cam);
        if (a && b && Math.hypot(b[0] - a[0], b[1] - a[1]) > 12) SX.textPlane(g, SX.copy.stationNom, (u, v) => P.project([xo, 2.76 - 0.32 * v, zAt(u)], cam), { color: '#ffffff' });
      }
      if (!api.still && t >= 0.05 && !api.fired.has('autreRame')) { api.fired.add('autreRame'); api.audio.sfx('freins', 1); }
      if (!api.still && t >= 0.4 && !api.fired.has('rame')) { api.fired.add('rame'); api.audio.sfx('rame'); }
      if (!api.still && t >= 3.0 && !api.fired.has('freins')) { api.fired.add('freins'); api.audio.sfx('freins'); }
      // titre du film
      if (t > 1.8) {
        g.save(); g.globalAlpha = Math.min(1, (t - 1.8) / 0.8);
        SX.text(g, SX.copy.filmTitre, 12, SX.H - 26, { scale: 2, color: '#f3e6c4', shadow: '#000000' });
        SX.text(g, SX.copy.production, 14, SX.H - 9, { color: '#c9bfa6', shadow: '#000000' });
        g.restore();
      }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
