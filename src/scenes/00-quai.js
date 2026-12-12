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
  SX.quaiLumiere = (t) => 0.31 + 0.08 * SX.quaiAmbiance(t).lueur;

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

  // ——— Rames de métro de type MF67 (années 1960-70) ———
  // Repère propre à la rame : avant à z = 0 (face tournée vers −z), caisse vers +z, axe en x = 0 ; le flanc détaillé
  // est en x = −1,45 (celui que voit la caméra). Caisse aux flancs droits, livrée blanche à bandeau bleu et filet vert
  // jade ; quatre voitures de 15 m, chacune à quatre portes de deux vantaux (hublot, poignée, joint central) et trois
  // baies de deux vitres (joint en caoutchouc, traverse de vasistas). Face avant : deux vitres frontales, girouette,
  // indice de ligne, phares ronds et feux rouges. Aucun logo : un numéro de ligne et une destination.
  // Calques rendus dans l'ordre (le tri du peintre ne vaut qu'à l'intérieur d'un appel) : dessous (bogies, jupe),
  // structure intérieure, décor collé aux parois, mobilier (sièges, barres, poignées), voyageurs et vitres en 2D,
  // caisse, détails collés à la caisse, reliefs (poignées de porte, phares, essuie-glaces).
  const R = { HW: 1.45, CAR: 15, N: 4, BAS: 0.95, SOL: 1.05, BANDE: 1.25, FILET: 1.6, FILET1: 1.64, V0: 1.85, V1: 2.8, H0: 1.95, H1: 2.72, PORTE: 2.95, TOIT: 3.3, HAUT: 3.5, PLAFOND: 3.2 };
  R.L = R.CAR * R.N;
  const XL = -R.HW, XR = R.HW, XI0 = XL + 0.07, XI1 = XR - 0.07; // flancs, parois intérieures
  const C = { blanc: '#e4e7e2', bleu: '#2d58a0', jade: '#2aa58a', toit: '#8e959a', joint: '#1e2124', alu: '#b4babe', jupe: '#2c2f33', seuil: '#3a3d40',
    sol: '#5c5850', plafond: '#ece6d0', paroi: '#d8d1b6', porteInt: '#b9b3a1', siege: '#3e6d8e', dossier: '#335c7a', barre: '#c9ced2', sangle: '#3a3a3a', anneau: '#e2dbc0', nuit: '#151b21', vitreAvant: '#1a2229' };
  const qx = (x, z0, y0, z1, y1, c, e) => face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], c, e);
  const qz = (z, x0, y0, x1, y1, c, e) => face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, e);
  const qy = (y, x0, z0, x1, z1, c, e) => face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], c, e);
  const rond = (pt, r, c, e, n = 8) => face([...Array(n).keys()].map((k) => pt(r * Math.cos(k * 2 * Math.PI / n), r * Math.sin(k * 2 * Math.PI / n))), c, e);
  const tag = (m, k) => { m.faces.forEach((f) => { f.k = k; }); return m; };
  // faces d'un bout de rame : visibles seulement de l'extérieur (le centre c est à l'intérieur de la caisse)
  const dos = (c) => (m) => { m.verts.push(c); const ci = m.verts.length - 1; m.faces.forEach((f) => { if (f.ci === undefined) f.ci = ci; }); return m; };
  // panneau du flanc (plan x) de z0 à z1 et de y0 à y1, peint de la livrée : blanc, bandeau bleu, filet jade, blanc, toit gris
  const LIVREE = [[R.BAS, R.BANDE, C.blanc], [R.BANDE, R.FILET, C.bleu], [R.FILET, R.FILET1, C.jade], [R.FILET1, R.TOIT, C.blanc], [R.TOIT, R.HAUT, C.toit]];
  const livree = (z0, z1, y0, y1, x = XL) => LIVREE.map(([a, b, c]) => [Math.max(a, y0), Math.min(b, y1), c]).filter(([a, b]) => b > a + 1e-6).map(([a, b, c]) => qx(x, z0, a, z1, b, c));
  // panneau percé d'un trou rectangulaire (quatre faces autour), et cadre fin autour d'une ouverture
  const troue = (x, z0, y0, z1, y1, [a, b, c, d], col) => [qx(x, z0, y0, z1, b, col), qx(x, z0, d, z1, y1, col), qx(x, z0, b, a, d, col), qx(x, c, b, z1, d, col)];
  const cadre = (x, z0, y0, z1, y1, w, c) => [qx(x, z0 - w, y0 - w, z1 + w, y0, c), qx(x, z0 - w, y1, z1 + w, y1 + w, c), qx(x, z0 - w, y0, z0, y1, c), qx(x, z1, y0, z1 + w, y1, c)];
  const vitre = (z0, y0, z1, y1, o = {}) => ({ q: [[XL + 0.01, y0, z0], [XL + 0.01, y0, z1], [XL + 0.01, y1, z1], [XL + 0.01, y1, z0]], ...o });

  // Plan d'une voiture : bouts de 0,5 m, quatre portes de 1,3 m, trois baies entre elles.
  const BAIE = (R.CAR - 1 - 4 * 1.3) / 3;
  R.PLAN = (() => {
    const out = [];
    for (let c = 0; c < R.N; c++) {
      let z = c * R.CAR;
      const push = (type, w) => { out.push({ type, z0: z, z1: z + w, car: c }); z += w; };
      push('bout', 0.5);
      for (let k = 0; k < 4; k++) { push('porte', 1.3); if (k < 3) push('baie', BAIE); }
      push('bout', 0.5);
    }
    return out;
  })();

  const RAMES = {};
  function rame(lod) { // lod : rame lointaine (dans le tunnel), sans mobilier ni voyageurs
    const key = lod ? 'loin' : 'pres';
    if (RAMES[key]) return RAMES[key];
    const L = { dessous: [], structure: [], parois: [], mobilier: [], caisse: [], details: [], relief: [] }, fenetres = [], girouettes = [], voyageurs = [];
    const add = (layer, zc, ...ms) => { const b = Math.floor(zc / 3) + 1; (L[layer][b] = L[layer][b] || []).push(...ms); }, addL = add;
    let n = 0;
    const h = () => SX.hash(++n * 7.31 + (lod ? 0.5 : 0));
    for (const s of R.PLAN) {
      const { z0, z1 } = s, zc = (z0 + z1) / 2;
      add('dessous', zc, qx(XL + 0.14, z0, 0.72, z1, R.BAS, C.jupe)); // jupe sous la caisse
      add('structure', zc, qy(R.SOL, XI0, z0, XI1, z1, C.sol), qy(R.PLAFOND, XI0, z0, XI1, z1, C.plafond), qx(XI1, z0, R.SOL, z1, R.PLAFOND, C.paroi));
      add('parois', zc, ...[-0.55, 0.55].map((x) => tag(qy(R.PLAFOND - 0.01, x - 0.09, z0 + 0.04, x + 0.09, z1 - 0.04, '#fff6da', true), 'eclairage'))); // rampes lumineuses
      if (s.type === 'baie') {
        const W = [[z0 + 0.2, z0 + 1.4], [z1 - 1.4, z1 - 0.2]];
        add('caisse', zc, ...livree(z0, z1, R.BAS, R.V0), ...livree(z0, z1, R.V1, R.HAUT), ...livree(z0, W[0][0], R.V0, R.V1), ...livree(W[0][1], W[1][0], R.V0, R.V1), ...livree(W[1][1], z1, R.V0, R.V1));
        for (const [a, b] of W) {
          fenetres.push(vitre(a, R.V0, b, R.V1));
          add('details', zc, ...cadre(XL - 0.006, a, R.V0, b, R.V1, 0.045, C.joint).map((m) => tag(m, 'cadre')), qx(XL - 0.008, a, 2.42, b, 2.45, C.alu)); // joint, traverse du vasistas
          add('parois', zc, qx(XI1 - 0.006, a, R.V0, b, R.V1, C.nuit)); // vitres d'en face : le tunnel noir
        }
        if (lod) continue;
        // sièges en vis-à-vis de part et d'autre du couloir, barres verticales au bout des dossiers
        for (const [xa, xb] of [[XI0 + 0.02, XI0 + 0.92], [XI1 - 0.92, XI1 - 0.02]]) {
          for (const [zd, dz] of [[z0 + 0.08, 1], [z1 - 0.08, -1]]) {
            const zq = zd + dz * 0.1, zs = zd + dz * 0.55, xp = xa < 0 ? xb + 0.04 : xa - 0.04;
            add('mobilier', zc, tag(P.box([xa, 1.4, Math.min(zq, zs)], [xb, 1.55, Math.max(zq, zs)], C.siege), 'siege'),
              tag(P.box([xa, 1.4, Math.min(zd, zq)], [xb, 2.12, Math.max(zd, zq)], C.dossier), 'siege'),
              tag(P.box([xp - 0.022, 2.12, zq - 0.022], [xp + 0.022, R.PLAFOND, zq + 0.022], C.barre), 'barre'));
            for (const xs of [xa + 0.23, xb - 0.23]) if (h() < 0.55) voyageurs.push({ x: xs, z: zd + dz * 0.4, assis: true, seed: n });
          }
        }
        // mains courantes au-dessus du couloir, poignées suspendues (sangle et anneau)
        for (const xb of [-0.5, 0.5]) {
          add('mobilier', zc, tag(P.box([xb - 0.02, 2.9, z0], [xb + 0.02, 2.94, z1], C.barre), 'barre'));
          for (let zh = z0 + 0.35; zh < z1 - 0.2; zh += 0.45) add('mobilier', zc, tag(P.merge(qz(zh, xb - 0.012, 2.7, xb + 0.012, 2.9, C.sangle), face([[xb, 2.56, zh], [xb + 0.06, 2.63, zh], [xb, 2.7, zh], [xb - 0.06, 2.63, zh]], C.anneau)), 'poignee'));
        }
        if (h() < 0.35) voyageurs.push({ x: -0.15 + 0.3 * h(), z: zc + 0.6 * (h() - 0.5), seed: n });
      } else if (s.type === 'porte') {
        add('caisse', zc, ...livree(z0, z1, R.PORTE, R.HAUT), qx(XL, z0, R.BAS, z1, R.SOL, C.seuil), qx(XL, z0, R.SOL, z0 + 0.04, R.PORTE, C.alu), qx(XL, z1 - 0.04, R.SOL, z1, R.PORTE, C.alu)); // linteau, seuil, encadrement
        for (const [a, b] of [[z0 + 0.04, zc], [zc, z1 - 0.04]]) { // deux vantaux, chacun à hublot
          const h0 = a + 0.13, h1 = b - 0.13, zp = a < zc - 0.01 ? b - 0.15 : a + 0.15;
          add('caisse', zc, ...livree(a, b, R.SOL, R.H0), ...livree(a, b, R.H1, R.PORTE), ...livree(a, h0, R.H0, R.H1), ...livree(h1, b, R.H0, R.H1));
          fenetres.push(vitre(h0, R.H0, h1, R.H1, { hublot: true }));
          add('details', zc, ...cadre(XL - 0.006, h0, R.H0, h1, R.H1, 0.04, C.joint), qx(XL - 0.006, zp - 0.07, 1.6, zp + 0.07, 1.79, '#43474b')); // joint du hublot, platine
          add('relief', zc, tag(P.box([XL - 0.05, 1.66, zp - 0.1], [XL - 0.004, 1.73, zp + 0.1], C.alu), 'poignee-porte'));
          add('parois', zc, ...troue(XI1 - 0.006, a, R.SOL, b, R.PORTE, [h0, R.H0, h1, R.H1], C.porteInt), qx(XI1 - 0.006, h0, R.H0, h1, R.H1, C.nuit)); // porte d'en face
        }
        add('details', zc, tag(qx(XL - 0.007, zc - 0.022, R.SOL, zc + 0.022, R.PORTE, C.joint), 'vantaux'), qx(XL - 0.006, z0, R.PORTE - 0.035, z1, R.PORTE, C.alu)); // joint central, haut de l'encadrement
        if (lod) continue;
        add('mobilier', zc, tag(P.box([-0.025, R.SOL, zc - 0.025], [0.025, R.PLAFOND, zc + 0.025], C.barre), 'barre')); // barre centrale
        for (let k = Math.floor(h() * 3); k > 0; k--) voyageurs.push({ x: -0.7 + 1.4 * h(), z: zc + (k === 1 ? -0.45 : 0.45) + 0.2 * (h() - 0.5), seed: n });
      } else add('caisse', zc, ...livree(z0, z1, R.BAS, R.HAUT));
    }
    for (let c = 0; c < R.N; c++) {
      const za = c * R.CAR, zb = za + R.CAR;
      for (const [z, s] of [[za + 0.06, 1], [zb - 0.06, -1]]) { // cloisons de bout, à porte d'intercirculation vitrée
        add('structure', z, qz(z, XI0, R.SOL, XI1, R.PLAFOND, C.paroi));
        add('parois', z, ...[[-0.4, R.SOL, -0.38, 2.9], [0.38, R.SOL, 0.4, 2.9], [-0.4, 2.88, 0.4, 2.9]].map(([a, b, c2, d]) => qz(z + s * 0.005, a, b, c2, d, C.alu)), qz(z + s * 0.005, -0.3, 1.9, 0.3, 2.7, C.nuit));
      }
      if (c) add('details', za, qx(XL - 0.007, za - 0.05, R.BAS, za + 0.05, R.HAUT, C.joint)); // entre deux voitures
      for (const zm of [za + 2.3, zb - 2.3]) { // bogies : châssis, deux essieux, suspension
        add('dessous', zm, tag(P.box([XL + 0.16, 0.38, zm - 1.15], [XL + 0.42, 0.74, zm + 1.15], '#34373b'), 'bogie'),
          P.box([XL + 0.12, 0.5, zm - 0.28], [XL + 0.2, 0.72, zm + 0.28], '#3d4044'),
          ...[-0.8, 0.8].map((d) => tag(rond((u, v) => [XL + 0.15, 0.58 + v, zm + d + u], 0.42, '#505358'), 'roue')),
          ...[-0.8, 0.8].map((d) => rond((u, v) => [XL + 0.14, 0.58 + v, zm + d + u], 0.13, '#8d9094', false, 6)));
      }
      if (!lod) { // girouette latérale au-dessus de la 2e baie : indice de ligne et destination
        const b = R.PLAN.filter((s) => s.car === c && s.type === 'baie')[1], g0 = { z0: b.z0 + 0.45, z1: b.z1 - 0.45, y0: 2.88, y1: 3.24 };
        girouettes.push(g0);
        add('details', g0.z0, tag(qx(XL - 0.01, g0.z0, g0.y0, g0.z1, g0.y1, '#111316'), 'girouette'));
      }
    }
    // faces avant (z = 0, vers −z) et arrière (z = L, vers +z) : phares blancs à l'avant, feux rouges à l'arrière
    for (const [z, s, avant] of [[0, -1, true], [R.L, 1, false]]) {
      const zo = z + s * 0.01, zo2 = z + s * 0.02, add = (layer, zc, ...ms) => addL(layer, zc, ...ms.map(dos([0, 2, z - s])));
      add('caisse', z, ...LIVREE.map(([a, b, c]) => qz(z, XL, a, XR, b, c)), qz(z, XL + 0.12, 0.72, XR - 0.12, R.BAS, C.jupe));
      add('details', z, tag(qz(zo, -1.3, R.V0, -0.08, R.V1, C.vitreAvant), 'vitre-avant'), tag(qz(zo, 0.08, R.V0, 1.3, R.V1, C.vitreAvant), 'vitre-avant'),
        tag(qz(zo, -0.75, 2.9, 0.75, 3.24, '#111316'), 'girouette'), tag(qz(zo, -1.32, 2.9, -0.95, 3.24, '#111316'), 'girouette'),
        ...[-0.9, -0.6, 0.6, 0.9].map((x) => rond((u, v) => [x + u, 1.15 + v, zo], Math.abs(x) > 0.8 ? 0.16 : 0.1, '#2a2c2f')),
        P.box([-0.3, 0.7, Math.min(z, z + s * 0.3)], [0.3, 0.92, Math.max(z, z + s * 0.3)], '#1c1e21')); // cerclages, attelage
      add('relief', z, ...[-0.9, 0.9].map((x) => tag(rond((u, v) => [x + u, 1.15 + v, zo2], 0.12, avant ? '#fff6d0' : '#6b6b66', avant), 'phare')),
        ...[-0.6, 0.6].map((x) => tag(rond((u, v) => [x + u, 1.15 + v, zo2], 0.065, avant ? '#5a1a16' : '#ff3a2e', !avant), 'feu-rouge')),
        ...[-0.7, 0.7].map((x) => face([[x - 0.015, 1.9, zo2], [x + 0.015, 1.9, zo2], [x + 0.015 + Math.sign(x) * 0.3, 2.45, zo2], [x - 0.015 + Math.sign(x) * 0.3, 2.45, zo2]], '#0b0c0d'))); // essuie-glaces
    }
    const flat = (bs) => bs.filter(Boolean).map((ms) => P.merge(...ms));
    RAMES[key] = { ...Object.fromEntries(Object.entries(L).map(([k, v]) => [k, flat(v)])), fenetres, girouettes, voyageurs };
    return RAMES[key];
  }
  SX.quaiRame = rame;
  SX.RAME = R;

  // Voyageurs vus à travers les vitres : silhouettes génériques, floues (un halo pâle puis la forme), couleurs fondues
  // dans la lumière de la voiture, sans visage ; assis sur les banquettes ou debout près des portes et dans le couloir.
  const PEAUX = ['#e0b8a0', '#c49a86', '#a37b62', '#7a5340', '#5a3a2a'], CHEVEUX = ['#2a1e18', '#4a3426', '#8a6a3a', '#bdb6a8', '#1a1a1a', '#6a3a22'];
  const HABITS = ['#3a4a6a', '#6a3a32', '#2e3a2e', '#5a4a3a', '#7a6a8a', '#2a2a30', '#8a3a4a', '#3a6a7a', '#9a7a3a', '#b8b0a0'], JAMBES = ['#22283a', '#2a2a2a', '#3a3530', '#4a4a52'];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  SX.quaiVoyageurFlou = (p) => {
    const pick = (a, k) => a[Math.floor(SX.hash(p.seed * 3.7 + k) * a.length)];
    return { peau: pick(PEAUX, 1), cheveux: pick(CHEVEUX, 2), habit: pick(HABITS, 3), jambes: pick(JAMBES, 4) };
  };
  function voyageurFlou(g, p, F, T, depth) {
    const hp = F[1] - T[1];
    if (hp < 3) return;
    const s = hp / (p.assis ? 0.92 : 1.72), x = T[0], co = SX.quaiVoyageurFlou(p), fog = Math.min(0.85, depth / 45);
    const col = (hex, a) => { const c = rgb(hex).map((v, k) => v * 0.75 + [217, 208, 180][k] * 0.25).map((v, k) => Math.round(v * (1 - fog) + [8, 8, 11][k] * fog)); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
    const r = 0.1 * s, yh = T[1] + r, ys = T[1] + 0.25 * s, w = 0.4 * s, yb = p.assis ? F[1] : T[1] + 0.95 * s;
    for (const [e, a] of [[Math.max(0.6, 0.05 * s), 0.3], [0, 0.82]]) { // halo flou, puis la forme
      if (!p.assis) { g.fillStyle = col(co.jambes, a); g.fillRect(x - w * 0.3 - e, yb - 1, w * 0.6 + 2 * e, F[1] - yb + 1 + e); }
      g.fillStyle = col(co.habit, a); g.beginPath();
      g.moveTo(x - w / 2 - e, yb + e); g.lineTo(x - w / 2 - e, ys + w * 0.3); g.quadraticCurveTo(x - w / 2 - e, ys - e, x - w * 0.2, ys - e);
      g.lineTo(x + w * 0.2, ys - e); g.quadraticCurveTo(x + w / 2 + e, ys - e, x + w / 2 + e, ys + w * 0.3); g.lineTo(x + w / 2 + e, yb + e); g.closePath(); g.fill();
      g.fillStyle = col(co.peau, a); g.beginPath(); g.arc(x, yh, r + e, 0, Math.PI * 2); g.fill();
      g.fillStyle = col(co.cheveux, a); g.beginPath(); g.arc(x, yh - r * 0.1, r + e, Math.PI, Math.PI * 2); g.closePath(); g.fill();
    }
  }
  // Vitres : teinte sombre translucide et deux reflets obliques ; place() passe du repère de la rame au monde.
  function vitres(g, cam, place, fen, k) {
    for (const w of fen) {
      const q = w.q.map((v) => P.project(place(v), cam));
      if (q.some((v) => !v)) continue;
      const at = (u, v) => { const a = [0, 1].map((i) => q[0][i] + (q[1][i] - q[0][i]) * u), b = [0, 1].map((i) => q[3][i] + (q[2][i] - q[3][i]) * u); return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]; };
      const fill = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
      fill([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], `rgba(20,32,38,${0.3 * k})`);
      fill([at(0.1, 1), at(0.28, 1), at(0.5, 0), at(0.32, 0)], `rgba(255,255,255,${0.13 * k})`);
      fill([at(0.38, 1), at(0.44, 1), at(0.66, 0), at(0.6, 0)], `rgba(255,255,255,${0.08 * k})`);
      fill([at(0, 0), at(1, 0), at(1, 0.06), at(0, 0.06)], `rgba(255,250,230,${0.1 * k})`); // liseré de lumière en haut de la vitre
    }
  }
  // Rame complète : pose = { t: [x, 0, z], mz } (mz : retournée, l'avant vers +z) ; ro, roIn : rendu de la caisse, de l'intérieur.
  function dessineRame(g, cam, Rm, pose, ro, roIn, texte) {
    const place = ([x, y, z]) => [x + pose.t[0], y, (pose.mz ? -z : z) + pose.t[2]], key = pose.t.join() + !!pose.mz;
    if (Rm._key !== key) { Rm._key = key; Rm._T = {}; } // maillages placés, gardés tant que la rame ne bouge pas (à l'arrêt)
    const T = (k) => Rm._T[k] || (Rm._T[k] = Rm[k].map((m) => P.transform(m, pose)));
    P.render(g, T('dessous'), cam, ro);
    for (const k of ['structure', 'parois', 'mobilier']) if (Rm[k].length) P.render(g, T(k), cam, roIn);
    Rm.voyageurs.map((p) => { const yb = p.assis ? 1.5 : R.SOL; return { p, F: P.project(place([p.x, yb, p.z]), cam), T: P.project(place([p.x, yb + (p.assis ? 0.92 : 1.72), p.z]), cam) }; })
      .filter((v) => v.F && v.T).sort((a, b) => b.F[2] - a.F[2]).forEach((v) => voyageurFlou(g, v.p, v.F, v.T, v.F[2]));
    vitres(g, cam, place, Rm.fenetres, 1);
    for (const k of ['caisse', 'details', 'relief']) P.render(g, T(k), cam, ro);
    if (texte) for (const gi of Rm.girouettes) { // indice de ligne et destination, en blanc sur fond noir
      const pt = (z, y) => P.project(place([XL - 0.012, y, z]), cam), a = pt(gi.z0, gi.y0), b = pt(gi.z1, gi.y0);
      if (!a || !b || Math.hypot(b[0] - a[0], b[1] - a[1]) < 8) continue;
      const m = (z0, z1) => (u, v) => pt(z0 + (z1 - z0) * u, gi.y1 - 0.06 - (gi.y1 - gi.y0 - 0.12) * v);
      SX.textPlane(g, SX.copy.quaiLigneNumero, m(gi.z0 + 0.04, gi.z0 + 0.2), { color: '#ffd36a' });
      SX.textPlane(g, texte, m(gi.z0 + 0.3, gi.z1 - 0.06), { color: '#f2f2ea' });
    }
  }

  // Rame de l'autre sens, sur la seconde voie (axe x = 4,2) : elle entre de derrière la caméra, file vers le tunnel
  // et s'arrête (avant à z = −36) à 2,6 s. Faces de 3 m au plus (une face qui passe derrière la caméra saute).
  const AUTRE_X = 4.2, AUTRE_ARRET = 2.6;
  SX.quaiAutreRame = (t) => { const u = Math.min(1, t / AUTRE_ARRET); return -36 + 70 * (1 - u) * (1 - u); }; // z de l'avant

  // Nom de la station sur les plaques, en perspective (le texte se lit de gauche à droite face au mur).
  function plaquesTexte(g, cam) {
    for (const { x, z } of PLAQUES) {
      const xo = x > 0 ? x - 0.012 : x + 0.012, zAt = (u) => (x > 0 ? z + 0.2 + 3.0 * u : z + 3.2 - 3.0 * u);
      const a = P.project([xo, 2.6, zAt(0)], cam), b = P.project([xo, 2.6, zAt(1)], cam);
      if (a && b && Math.hypot(b[0] - a[0], b[1] - a[1]) > 12) SX.textPlane(g, SX.copy.stationNom, (u, v) => P.project([xo, 2.76 - 0.32 * v, zAt(u)], cam), { color: '#ffffff' });
    }
  }
  // Girouette frontale de la rame qui arrive (avant vers +z) : indice de ligne et destination, qui s'allument en approchant.
  function girouetteAvant(g, cam, zf, lu) {
    const z = zf + 0.03, pt = (x, y) => P.project([x, y, z], cam), a = pt(-0.75, 3.2), b = pt(0.75, 3.2);
    if (!a || !b) return;
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]), c = `rgba(242,236,214,${0.35 + 0.6 * lu})`;
    if (w < 4) return;
    if (w < 14) { const p = pt(-0.7, 3.14), q = pt(0.7, 3.0); if (p && q) { g.fillStyle = c; g.fillRect(p[0], p[1], q[0] - p[0], Math.max(0.5, q[1] - p[1])); } return; } // trop loin : une ligne de lumière
    SX.textPlane(g, SX.copy.quaiTerminus, (u, v) => pt(-0.7 + 1.4 * u, 3.18 - 0.22 * v), { color: c });
    SX.textPlane(g, SX.copy.quaiLigneNumero, (u, v) => pt(-1.28 + 0.29 * u, 3.18 - 0.22 * v), { color: `rgba(255,211,106,${0.35 + 0.6 * lu})` });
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
      P.render(g, [decor(), neon, feu], cam, { light: [0.2, 0.9, 0.4], ambient: SX.quaiLumiere(t), fog: '#0e0e12', fogFar: 48 }); // station dans la pénombre, la rame reste invisible
      // la rame qui arrive, au fond du tunnel : à peine visible dans le noir, ses phares, sa girouette et ses fenêtres éclairées
      const lu = amb.lueur;
      dessineRame(g, cam, rame(true), { t: [0, 0, zf], mz: true }, { light: [0.2, 0.9, 0.4], ambient: 0.08 + 0.3 * lu, fog: '#08080b', fogFar: 75 }, { light: [0.2, 0.9, 0.4], ambient: 0.9, fog: '#08080b', fogFar: 95 });
      girouetteAvant(g, cam, zf, lu);
      carrelage(g, cam, 9 - 1.2 * ease(t / 6));
      for (const m of PLAQUES_MESH) P.render(g, [m], cam, { light: [0.2, 0.9, 0.4], ambient: SX.quaiLumiere(t) + 0.15, fog: '#0e0e12', fogFar: 48 });
      plaquesTexte(g, cam); // les plaques du mur de droite passent derrière la rame de l'autre sens
      // la rame de l'autre sens, en tronçons (ceux derrière la caméra ne sont pas dessinés)
      dessineRame(g, cam, rame(false), { t: [AUTRE_X, 0, SX.quaiAutreRame(t)] }, { light: [0.2, 0.9, 0.4], ambient: SX.quaiLumiere(t) + 0.38, fog: '#08080b', fogFar: 40 }, { light: [0.2, 0.9, 0.4], ambient: 0.85, fog: '#08080b', fogFar: 42 }, SX.copy.quaiTerminusAutre);
      voyageurs(g, cam, t);
      g.fillStyle = 'rgba(4,4,8,0.05)'; g.fillRect(0, 0, SX.W, SX.H); // pénombre légère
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
        const q = P.project([x, 1.15, zf + 0.05], cam);
        if (!q) continue;
        const r = Math.min(16, 240 / q[2]), halo = g.createRadialGradient ? g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r) : null;
        if (halo) { halo.addColorStop(0, 'rgba(255,246,208,0.75)'); halo.addColorStop(1, 'rgba(255,246,208,0)'); g.fillStyle = halo; } else g.fillStyle = 'rgba(255,246,208,0.5)';
        g.beginPath(); g.arc(q[0], q[1], r, 0, Math.PI * 2); g.fill();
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
