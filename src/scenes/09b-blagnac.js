// Plan 9b — Blagnac (6 s) : vue en 3D de l'aéroport de Toulouse, l'après-midi. Un A350 arrive de la gauche en approche,
// phares allumés, arrondit, pose ses roues (fumée des pneus) et freine sur la piste ; un second A350 suit en finale ; un
// Beluga roule sur la voie de circulation derrière une voiture de piste. Au fond, de gauche à droite : halls d'assemblage
// à trois nefs, tour de contrôle et radar qui tourne, grand hall d'assemblage dont la porte ouverte laisse voir un avion
// en construction (apprêt vert, docks jaunes, pont roulant), aérogare vitrée avec passerelles et avions au contact,
// véhicules de piste, arbres, et les Pyrénées à l'horizon. Aucun nom ni logo. « Bienvenue à Toulouse ! » au toucher.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const LIGHT = { light: [-0.4, 0.75, 0.55], ambient: 0.55, fog: '#dfe6ea', fogFar: 230 };
  const TT = 2.6, V = 16, X_TOUCH = -6, S = 1.3, H_GEAR = 0.62 * S, ROUE_AR = 0.57 * S; // toucher à 2,6 s ; avions à l'échelle 1,3, roues à 0,62 sous l'axe

  // Avion qui atterrit, d = temps avant le toucher : descente de pente constante, arrondi, puis freinage sur la piste.
  const approche = (d) => {
    if (d > 0) return { x: X_TOUCH - V * d, y: H_GEAR + 2.6 * d * (d / (d + 0.5)), pitch: 0.05 + 0.08 * Math.exp(-d * 2) };
    const r = -d;
    return { x: X_TOUCH + V * r - 2.1 * r * r, y: H_GEAR, pitch: 0.13 * Math.max(0, 1 - r / 1.2) };
  };
  SX.BLAGNAC_TOUCHER = TT;
  // Pose de l'avion i : cabré, il est relevé pour que le bogie arrière reste au ras de la piste.
  SX.blagnacPose = (t, i = 0) => { const a = SX.blagnacAvion(t, i); return { rx: -a.pitch, ry: Math.PI / 2, s: S, t: [a.x, a.y + ROUE_AR * Math.sin(a.pitch), 0] }; };
  SX.blagnacAvion = (t, i = 0) => approche(TT + (i ? 6.4 : 0) - t);
  // La caméra, au bord de la piste, suit l'avion (avec un peu d'avance) en panoramique.
  SX.blagnacCamera = (t) => { const a = SX.blagnacAvion(t); return P.camera([-10 + t * 2, 4.2, 26], [a.x * 0.8 + 3, 2.5 + a.y * 0.4, -4], 60); };

  // ---- Primitives : plaques au sol (une face), bandes obliques, feux (un carré lumineux tourné vers la caméra) ----
  const box = P.box, mg = P.merge;
  const quad = (x0, z0, x1, z1, y, c) => ({ verts: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], faces: [{ i: [0, 1, 2, 3], c }] });
  // en dalles de 20 : une face géante dont un sommet passe derrière la caméra sauterait tout entière
  const dalles = (x0, x1, z0, z1, y, c, step = 20) => { const o = []; for (let x = x0; x < x1 - 1e-6; x += step) o.push(quad(x, z0, Math.min(x1, x + step), z1, y, c)); return o; };
  const bande = (ax, az, bx, bz, w, y, c) => {
    const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l * w / 2, nz = (bx - ax) / l * w / 2;
    return { verts: [[ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], [ax - nx, y, az - nz]], faces: [{ i: [0, 1, 2, 3], c }] };
  };
  const ligne = (pts, w, y, c) => pts.slice(1).map((p, k) => bande(pts[k][0], pts[k][1], p[0], p[1], w, y, c));
  const spot = (x, y, z, s, c) => ({ verts: [[x - s, y, z], [x + s, y, z], [x + s, y + 2 * s, z], [x - s, y + 2 * s, z]], faces: [{ i: [0, 1, 2, 3], c, e: true }] });
  const WHITE = '#f2f2ee', YEL = '#e8c43a', ASPH = '#5b5f65', BETON = '#bfc2c3';

  // ---- Sol, en calques : herbe, aires de béton, chaussées, marquages, feux ----
  const HERBE = mg(...(() => {
    const o = [];
    for (let x = -180; x < 180; x += 20) for (let z = -150; z < 18; z += 21) o.push(quad(x, z, x + 20, z + 21, 0, ['#8fae6a', '#89a964', '#93b16d'][(Math.round(z / 21) + 9) % 3]));
    return o;
  })());
  const BETONS = mg(...dalles(-125, 66, -42, -17, 0.01, BETON), ...dalles(-125, -40, -56, -42, 0.01, BETON), ...dalles(58, 134, -38, -17, 0.01, BETON),
    ...dalles(-74, -68, -4.5, 4.5, 0.01, '#4d5156', 6)); // aires de trafic, prolongement d'arrêt
  const CHAUSSEES = mg(...dalles(-68, 166, -4.5, 4.5, 0.02, ASPH), ...dalles(-125, 166, -17, -12, 0.02, ASPH), quad(-66, -12, -61, -4.5, 0.02, ASPH),
    bande(10, -2.5, 30, -13.5, 5, 0.02, ASPH), bande(52, -2.5, 72, -13.5, 5, 0.02, ASPH)); // piste, voie de circulation, bretelles
  const MARQUES = mg(...(() => {
    const o = [], y = 0.03;
    for (const z of [-4.2, 4.2]) for (let x = -68; x < 166; x += 20) o.push(quad(x, z - 0.1, Math.min(166, x + 20), z + 0.1, y, WHITE)); // bords de piste
    for (let x = -54; x < 160; x += 8) o.push(quad(x, -0.11, x + 4.5, 0.11, y, WHITE)); // axe
    for (let k = 0; k < 8; k++) for (const sd of [-1, 1]) o.push(quad(-66, sd * (0.55 + k * 0.45), -60, sd * (0.8 + k * 0.45), y, WHITE)); // seuil
    for (const [x, n] of [[-50, 3], [-38, 2], [-14, 2], [-2, 1], [10, 1]]) for (let j = 0; j < n; j++) for (const sd of [-1, 1]) o.push(quad(x, sd * (1.3 + j * 0.45), x + 3, sd * (1.5 + j * 0.45), y, WHITE)); // zone de toucher
    for (const sd of [-1, 1]) o.push(quad(-32, sd * 1.3, -24, sd * 2.4, y, WHITE)); // marques de visée
    for (let k = 0; k < 3; k++) for (const sd of [-1, 1]) o.push(bande(-73.5 + k * 2, sd * 3.6, -71.5 + k * 2, 0, 0.3, y, YEL)); // chevrons
    for (let x = -125; x < 166; x += 20) o.push(quad(x, -14.58, Math.min(166, x + 20), -14.42, y, YEL), quad(x, -12.25, Math.min(166, x + 20), -12.15, y, YEL), quad(x, -16.85, Math.min(166, x + 20), -16.75, y, YEL)); // axe et bords de la voie
    o.push(...ligne([[-2, 0], [8, -1.4], [18, -6.5], [27, -12.5], [36, -14.5]], 0.16, y, YEL), ...ligne([[40, 0], [50, -1.4], [60, -6.5], [69, -12.5], [78, -14.5]], 0.16, y, YEL)); // sorties rapides
    o.push(quad(-63.6, -12, -63.4, -4.5, y, YEL));
    for (const z of [-7.6, -7.9]) o.push(quad(-66, z, -61, z + 0.12, y, YEL)); // point d'attente : deux traits pleins...
    for (const z of [-8.3, -8.6]) for (let x = -66; x < -61; x += 1) o.push(quad(x, z, x + 0.6, z + 0.12, y, YEL)); // ...et deux tiretés
    for (const sx of [72, 94, 116]) o.push(quad(sx - 0.08, -36, sx + 0.08, -17, y, YEL), quad(sx - 1.2, -33.4, sx + 1.2, -33.2, y, YEL)); // postes de l'aérogare
    o.push(quad(58, -36.4, 134, -36.1, y, '#c8453a')); // limite de sécurité devant l'aérogare
    o.push(...ligne([[14, -17], [14, -30], [14, -42]], 0.16, y, YEL), ...ligne([[-90, -17], [-90, -56]], 0.16, y, YEL), ...ligne([[-62, -17], [-62, -56]], 0.16, y, YEL));
    return o;
  })());
  const FEUX = mg(...(() => {
    const o = [], BL = '#fff3c4', VE = '#5cff7a', RO = '#ff4a3a', BLEU = '#4a7dff';
    for (let x = -66; x < 166; x += 6) for (const z of [-4.8, 4.8]) o.push(spot(x, 0.05, z, 0.12, BL)); // bords de piste
    for (let z = -4.2; z <= 4.21; z += 1.05) o.push(spot(-67.5, 0.05, z, 0.12, VE)); // seuil
    for (let x = -72; x > -134; x -= 6) for (let z = -1.2; z <= 1.21; z += 0.6) o.push(spot(x, 0.5, z, 0.12, '#ffffff')); // rampe d'approche
    for (let z = -7; z <= 7.01; z += 1) if (Math.abs(z) > 1.5) o.push(spot(-96, 0.5, z, 0.12, '#ffffff')); // barre transversale
    for (let k = 0; k < 4; k++) o.push(spot(-42 + k * 0.9, 0.35, -7.5, 0.16, k < 2 ? RO : '#ffffff')); // PAPI
    for (let x = -125; x < 166; x += 8) for (const z of [-17.3, -11.7]) o.push(spot(x, 0.05, z, 0.1, BLEU)); // bords de la voie
    for (let x = -120; x < 166; x += 8) o.push(spot(x + 4, 0.03, -14.5, 0.07, VE)); // axe de la voie
    return o;
  })(), ...Array.from({ length: 11 }, (_, k) => box([-72.05 - k * 6, 0, -0.05], [-71.95 - k * 6, 0.5, 0.05], '#4a4e54')));
  // Abords de piste : boîtiers du PAPI, panneaux de voie de circulation, mât de l'alignement de descente, manche à air.
  const ABORDS = mg(...[0, 1, 2, 3].map((k) => box([-42.3 + k * 0.9, 0, -7.9], [-41.7 + k * 0.9, 0.34, -7.3], '#8a8f96')),
    ...[[-60, -10.5], [8, -10], [50, -10], [36, -18.5], [-70, -18.5]].flatMap(([x, z]) => [box([x, 0.1, z], [x + 1.4, 0.7, z + 0.15], '#1d1d22'), box([x + 0.1, 0.18, z + 0.15], [x + 0.65, 0.62, z + 0.2], YEL), box([x + 0.75, 0.18, z + 0.15], [x + 1.3, 0.62, z + 0.2], '#1d1d22'), box([x + 0.2, 0, z + 0.05], [x + 1.2, 0.1, z + 0.1], '#8a8f96')]),
    box([-36.1, 0, -9.1], [-35.9, 3, -8.9], '#d8dadc'), box([-36.4, 2.4, -9.2], [-35.6, 3.2, -8.8], '#c8453a'),
    P.cyl(30, -8, 0.08, 0.08, 0, 3.4, '#8a8f96', 4),
    ...[0, 1, 2, 3, 4].map((k) => P.transform(P.cyl(0, 0, 0.36 - k * 0.045, 0.32 - k * 0.045, 0, 0.5, k % 2 ? '#f4f2ec' : '#e86a2a', 8), { rz: Math.PI / 2 - 0.25, t: [30 + k * 0.49, 3.3 - k * 0.11, -8] })));

  // ---- Végétation : rangées d'arbres au fond, bosquets (cônes et boules à facettes) ----
  const ARBRES = (() => {
    const o = [], G = ['#4a7a3a', '#5d8a4a', '#3f6e35'];
    const arbre = (x, z, h, k) => (k % 3 === 0 ? P.cyl(x, z, h * 0.28, 0.05, 0, h * 1.6, G[k % 3], 5) : P.cyl(x, z, h * 0.45, h * 0.2, h * 0.3, h, G[k % 3], 6));
    for (let x = -196; x < 200; x += 5.5) { const r = SX.hash(x * 1.7); o.push(arbre(x + r * 3, -100 - r * 8, 3 + r * 2, Math.round(r * 10))); }
    for (let k = 0; k < 16; k++) { const r = SX.hash(k * 3.1), q = SX.hash(k * 5.7); o.push(arbre(-170 + r * 40, -25 - q * 25, 2.5 + r * 1.5, k)); o.push(arbre(140 + q * 40, -24 - r * 25, 2.5 + q * 1.5, k + 1)); }
    return mg(...o);
  })();

  // ---- Halls d'assemblage à trois nefs (à gauche) : pignons, bandeaux vitrés, portes fermées, nervures ----
  const NEFS = [0, 1, 2].map((k) => [-122 + k * 27, -97 + k * 27]);
  const HALLS3 = mg(...NEFS.flatMap(([a, b]) => [box([a, 0, -84], [b, 7.5, -56], '#dfe3e7'), P.prism([[a, 7.5], [b, 7.5], [b, 7.8], [(a + b) / 2, 9.3], [a, 7.8]], -84, -56, '#c3c9d0')]),
    box([-123, 0, -84], [-40, 2.2, -88], '#cfd4d9'));
  const HALLS3_DET = mg(...NEFS.flatMap(([a, b]) => [box([a + 0.6, 5.6, -55.98], [b - 0.6, 6.9, -55.9], '#6d8ca6'), box([a, 7.2, -55.98], [b, 7.5, -55.92], '#9aa3ad'),
    ...[0, 1, 2, 3].map((j) => box([a + 2 + j * 5.5, 0, -55.98], [a + 7.3 + j * 5.5, 4.8, -55.9], j % 2 ? '#a3acb6' : '#98a1ab')),
    box([a + 1.6, 4.8, -55.98], [b - 1.4, 5.1, -55.88], '#6b737d')]));

  // ---- Grand hall d'assemblage : intérieur (sol, mur du fond, bureaux, pont roulant, avion en construction, docks) ----
  const HX0 = -22, HX1 = 58, HZ0 = -76, HZ1 = -42, HH = 9, DX0 = 2, DX1 = 26, DH = 6.5;
  const HALL_IN = mg(box([HX0, 0, HZ0], [HX1, 0.04, HZ1], '#d2d5d8'), box([HX0, 0, HZ0], [HX1, HH, HZ0 + 0.4], '#aab2bb'),
    box([HX0 + 1, 0, HZ0 + 0.4], [HX1 - 1, 2.6, HZ0 + 3], '#d9dde1'), box([HX0 + 1, 1.4, HZ0 + 3], [HX1 - 1, 2.1, HZ0 + 3.05], '#46525e'),
    ...ligne([[DX0, HZ1 - 4], [DX1, HZ1 - 4]], 0.15, 0.06, YEL), ...ligne([[DX0, HZ1 - 24], [DX1, HZ1 - 24]], 0.15, 0.06, YEL),
    ...[-62, -50].map((z) => box([DX0 - 6, 5.3, z], [DX1 + 6, 5.7, z + 0.5], '#e0b628')), box([12, 4.2, -62.05], [12.4, 5.3, -61.65], '#e0b628'),
    ...[6, 12, 18, 24].flatMap((x) => [-66, -56, -46].map((z) => spot(x, 5.9, z, 0.18, '#fffbe8'))));
  const CHANTIER = (() => {
    const o = [P.transform(M.a350({ chantier: true }), { ry: Math.PI / 2, s: S, t: [14, 0.95, -58] })];
    for (const x of [10.5, 14, 17.5]) o.push(box([x - 0.12, 0, -58.12], [x + 0.12, 0.6, -57.88], '#6b737d')); // vérins
    const J = '#e8b923', G = '#7d858f';
    o.push(box([18.6, 0, -59.6], [20.6, 0.9, -56.4], G), box([18.4, 0.9, -59.8], [20.8, 1.0, -56.2], J), box([18.4, 1.0, -59.8], [20.8, 1.5, -59.7], J)); // dock du nez
    o.push(box([6.4, 0, -59.4], [8.4, 2.3, -56.6], G), box([6.2, 2.3, -59.6], [8.6, 2.4, -56.4], J), box([6.2, 1.2, -59.6], [8.6, 1.3, -56.4], J)); // dock de la dérive
    for (const sd of [-1, 1]) o.push(box([12, 0, -58 + sd * 2.6 - 0.6], [15, 0.55, -58 + sd * 2.6 + 0.6], J)); // tréteaux de voilure
    return mg(...o);
  })();
  // extérieur : murs, toit cintré, façade à grande porte ouverte, puis les détails de façade dans un calque à part
  const HALL_OUT = mg(box([HX0, 0, HZ0], [HX0 + 0.5, HH, HZ1], '#d5dae0'), box([HX1 - 0.5, 0, HZ0], [HX1, HH, HZ1], '#d5dae0'),
    P.prism([[HX0 - 0.3, HH], [HX1 + 0.3, HH], [HX1 + 0.3, HH + 0.5], [(HX0 + HX1) / 2, HH + 1.5], [HX0 - 0.3, HH + 0.5]], HZ0 - 0.3, HZ1 + 0.3, '#c3c9d0'),
    box([HX0, 0, HZ1 - 0.5], [DX0, HH, HZ1], '#e8ebee'), box([DX1, 0, HZ1 - 0.5], [HX1, HH, HZ1], '#e8ebee'), box([DX0, DH, HZ1 - 0.5], [DX1, HH, HZ1], '#e8ebee'),
    box([HX1, 0, HZ1 - 14], [HX1 + 12, 4, HZ1], '#e3e6e9')); // bureaux accolés
  const HALL_DET = mg(box([HX0 + 0.6, 7, HZ1], [HX1 - 0.6, 8.4, HZ1 + 0.08], '#6d8ca6'), box([HX0, HH - 0.4, HZ1], [HX1, HH, HZ1 + 0.1], '#9aa3ad'),
    box([DX0 - 0.8, DH, HZ1], [DX1 + 0.8, DH + 0.4, HZ1 + 0.3], '#5d646d'), box([DX0 - 0.4, 0, HZ1], [DX0, DH, HZ1 + 0.2], '#8a929b'), box([DX1, 0, HZ1], [DX1 + 0.4, DH, HZ1 + 0.2], '#8a929b'),
    ...[[HX0 + 1, DX0 - 1], [DX1 + 1, HX1 - 1]].flatMap(([a, b]) => { const n = Math.round((b - a) / 4.4), w = (b - a) / n; return Array.from({ length: n }, (_, j) => box([a + j * w + 0.1, 0, HZ1], [a + (j + 1) * w - 0.1, 5.8, HZ1 + 0.1], j % 2 ? '#a3acb6' : '#97a0aa')); }),
    ...Array.from({ length: 14 }, (_, j) => HX0 + 3 + j * 5.8).filter((x) => x < DX0 - 1 || x > DX1 + 1).map((x) => box([x, 6, HZ1], [x + 0.3, 6.95, HZ1 + 0.2], '#c7cdd3')),
    box([HX1 + 0.5, 1.4, HZ1], [HX1 + 11.5, 2.2, HZ1 + 0.06], '#4d6a82'), box([HX1 + 0.5, 2.8, HZ1], [HX1 + 11.5, 3.5, HZ1 + 0.06], '#4d6a82'));

  // ---- Tour de contrôle (vigie évasée, vitrée), bâtiment technique, radar dont l'antenne tourne ----
  const TOUR = mg(box([-37, 0, -36], [-27, 2, -28], '#d8d4ca'), box([-36.8, 0.8, -28], [-27.2, 1.4, -27.95], '#4d6a82'),
    P.cyl(-32, -32, 1, 0.85, 0, 8, '#e9e5dc', 8), box([-32.25, 1, -31.2], [-31.75, 7.5, -31.1], '#5a6c7c'),
    P.cyl(-32, -32, 1.4, 1.9, 7.6, 8, '#c9ccd0', 10), P.cyl(-32, -32, 1.75, 2.15, 8, 9.3, '#35505f', 10), P.cyl(-32, -32, 2.25, 1.6, 9.3, 9.7, '#c9ccd0', 10),
    P.cyl(-32, -32, 0.06, 0.06, 9.7, 11.4, '#8a8f96', 4), box([-32.15, 11.4, -32.15], [-31.85, 11.7, -31.85], '#e04a3a', { e: true }));
  const RADAR_MAT = mg(P.cyl(-48, -30, 0.5, 0.25, 0, 5, '#c9ccd0', 4), box([-48.6, 5, -30.6], [-47.4, 5.3, -29.4], '#8a8f96'));
  const radar = (t) => P.transform(mg(box([-1.3, 0, -0.08], [1.3, 0.55, 0.08], '#e9ecef'), box([-0.1, -0.2, -0.1], [0.1, 0, 0.1], '#5d646d')), { ry: t * 2.4, t: [-48, 5.5, -30] });

  // ---- Aérogare : bloc vitré en panneaux, toit débordant, passerelles télescopiques vers les avions au contact ----
  const STANDS = [72, 94, 116];
  const AEROGARE = mg(box([62, 0, -46], [128, 3.2, -38], '#e9e5dc'), P.prism([[61, 3.2], [129, 3.2], [129, 3.5], [95, 4.1], [61, 3.5]], -46.6, -36.8, '#c9ccd0'),
    box([84, 3.5, -44], [104, 4.6, -40], '#d8d4ca'));
  const AEROGARE_DET = mg(...Array.from({ length: 22 }, (_, j) => box([62.4 + j * 3, 0.4, -38], [65.1 + j * 3, 2.9, -37.94], j % 5 === 2 ? '#5f88a8' : '#7aa3bf')),
    ...STANDS.flatMap((sx) => [P.cyl(sx + 2.2, -37.2, 0.7, 0.7, 0, 1.4, '#d6d9dd', 8), box([sx + 1.7, 0.75, -36.8], [sx + 2.7, 1.35, -31.2], '#d6d9dd'),
      box([sx + 0.55, 0.65, -31.3], [sx + 2.4, 1.45, -29.9], '#c2c6cb'), box([sx + 1.95, 0, -32.2], [sx + 2.45, 0.75, -31.8], '#7d858f'), box([sx + 1.8, 0, -32.4], [sx + 2.6, 0.15, -31.6], '#3a3e44')]));
  const POSTES = mg(...STANDS.map((sx) => P.transform(M.a350({ lite: true }), { ry: Math.PI, s: S, t: [sx, H_GEAR, -27] })));

  // ---- Véhicules de piste : citerne, tracteur, chariots à bagages, navette, voiture de piste ----
  const vehicule = (type, x, z, ry) => {
    const o = [box([-0.5, 0, -1], [0.5, 0.16, 1], '#26292e')];
    if (type === 'citerne') o.push(box([-0.5, 0.16, 1], [0.5, 1, 1.9], '#e9ecef'), box([-0.48, 0.6, 1.9], [0.48, 0.9, 1.92], '#2c3540'), P.transform(P.cyl(0, 0, 0.5, 0.5, -1.2, 0.9, '#f0f2f4', 8), { rx: Math.PI / 2, t: [0, 0.68, 0] }));
    else if (type === 'tracteur') o.push(box([-0.55, 0.16, -0.9], [0.55, 0.5, 0.9], '#d9dde1'), box([-0.4, 0.5, -0.8], [0.4, 0.85, -0.3], '#2c3540'));
    else if (type === 'chariots') for (let k = 0; k < 3; k++) o.push(box([-0.4, 0.16, -0.9 + k * 0.65], [0.4, 0.75, -0.4 + k * 0.65], k % 2 ? '#8a929b' : '#7a828c'));
    else if (type === 'navette') o.push(box([-0.6, 0.16, -2], [0.6, 1.3, 2], '#e8eaed'), box([-0.62, 0.7, -1.8], [0.62, 1.05, 1.8], '#2c3540'));
    else o.push(box([-0.45, 0.16, -0.9], [0.45, 0.55, 0.9], '#f2c12e'), box([-0.4, 0.55, -0.5], [0.4, 0.85, 0.4], '#2c3540'), box([-0.35, 0.85, -0.1], [0.35, 0.95, 0.1], '#ff9a1e', { e: true }));
    return P.transform(mg(...o), { ry, t: [x, 0.01, z] });
  };
  const VEHICULES = mg(vehicule('citerne', 78, -23, 0.3), vehicule('tracteur', 92, -21.5, 0), vehicule('chariots', 101, -24, 1.4), vehicule('navette', 120, -20, Math.PI / 2),
    vehicule('citerne', 40, -30, -0.6), vehicule('tracteur', -6, -38, 1.2), vehicule('chariots', -12, -36, 0.2), vehicule('navette', -80, -45, Math.PI / 2), vehicule('voiture', 62, -20, 1.5));
  const CARGO = M.beluga(), AVION = M.a350(), AVION_LOIN = M.a350({ lite: true });

  // Pyrénées à l'horizon, en silhouette bleutée, sommets enneigés.
  const pyrenees = (g) => {
    g.fillStyle = '#b6c3d4'; g.beginPath(); g.moveTo(0, 74);
    for (let x = 0; x <= SX.W; x += 8) g.lineTo(x, 66 - 7 * Math.abs(Math.sin(x * 0.031)) - 4 * Math.abs(Math.sin(x * 0.083 + 1)));
    g.lineTo(SX.W, 74); g.closePath(); g.fill();
    g.fillStyle = '#eef2f6';
    for (let x = 12; x < SX.W; x += 8) { const h = 66 - 7 * Math.abs(Math.sin(x * 0.031)) - 4 * Math.abs(Math.sin(x * 0.083 + 1)); if (h < 60) g.fillRect(x - 2, h, 4, 1.5); }
  };
  const halo = (g, p, cam, k) => {
    const q = P.project(p, cam);
    if (!q) return;
    const r = Math.max(1.2, 40 / q[2]) * k;
    g.fillStyle = 'rgba(255,248,215,0.35)'; g.beginPath(); g.arc(q[0], q[1], r * 2.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,252,235,0.9)'; g.beginPath(); g.arc(q[0], q[1], r * 0.8, 0, Math.PI * 2); g.fill();
  };

  SX.defineScene({
    id: 'blagnac', order: 9.8, duration: 6,
    draw(g, t, api) {
      const cam = SX.blagnacCamera(t);
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, 80) : null;
      if (sky) { sky.addColorStop(0, '#7fb2dc'); sky.addColorStop(1, '#e4eef4'); g.fillStyle = sky; } else g.fillStyle = '#a9cbe6';
      g.fillRect(0, 0, SX.W, SX.H);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 5; k++) { const x = ((k * 83 - t * 3) % 380 + 380) % 380 - 30, y = 12 + k * 7; g.fillRect(x, y, 34, 3); g.fillRect(x + 6, y - 2, 20, 2); }
      pyrenees(g);
      const loin = P.project([SX.blagnacAvion(t).x, 0, -150], cam); // l'herbe jusqu'au bas du cadre, sous les dalles
      if (loin) { g.fillStyle = '#8aa968'; g.fillRect(0, loin[1], SX.W, SX.H - loin[1]); }
      // sol, du dessous au dessus, puis bâtiments du lointain au proche
      for (const calque of [HERBE, BETONS, CHAUSSEES, MARQUES, FEUX]) P.render(g, [calque], cam, LIGHT);
      P.render(g, [ARBRES], cam, LIGHT);
      P.render(g, [HALLS3], cam, LIGHT); P.render(g, [HALLS3_DET], cam, LIGHT);
      P.render(g, [HALL_IN], cam, LIGHT); P.render(g, [CHANTIER], cam, LIGHT);
      P.render(g, [HALL_OUT], cam, LIGHT); P.render(g, [HALL_DET], cam, LIGHT);
      P.render(g, [AEROGARE], cam, LIGHT); P.render(g, [AEROGARE_DET], cam, LIGHT);
      P.render(g, [TOUR, RADAR_MAT, radar(t)], cam, LIGHT);
      P.render(g, [POSTES, VEHICULES], cam, LIGHT);
      // Beluga qui roule au ralenti sur la voie de circulation, précédé de la voiture de piste
      const xb = 24 - t * 2.2;
      P.render(g, [P.transform(CARGO, { ry: -Math.PI / 2, s: S, t: [xb, H_GEAR, -14.5] }), vehicule('voiture', xb - 9, -14.5, -Math.PI / 2)], cam, LIGHT);
      P.render(g, [ABORDS], cam, LIGHT);
      // second A350 en finale, puis celui qui atterrit, phares allumés jusqu'au freinage
      for (const i of [1, 0]) {
        const o = SX.blagnacPose(t, i);
        P.render(g, [P.transform(i ? AVION_LOIN : AVION, o)], cam, { light: [-0.3, 0.5, 0.7], ambient: 0.7, fog: LIGHT.fog, fogFar: LIGHT.fogFar });
        const k = Math.max(0, Math.min(1, (TT + 1.5 + (i ? 6.4 : 0) - t) / 0.8));
        if (k > 0) for (const p of P.transform({ verts: M.a350.phares, faces: [] }, o).verts) halo(g, p, cam, k);
      }
      // fumée des pneus au toucher, qui s'étire et se dissipe
      const r = t - TT;
      if (r > 0 && r < 1.6) {
        for (let k = 0; k < 6; k++) {
          const q = P.project([X_TOUCH - 0.5 - k * 0.9 + r * 3, 0.3 + r * 0.5, (k % 2 ? 0.65 : -0.65) * S], cam);
          if (q) { g.fillStyle = `rgba(235,235,235,${0.7 * (1 - r / 1.6)})`; g.beginPath(); g.arc(q[0], q[1], (1.5 + r * 4) * 12 / q[2], 0, Math.PI * 2); g.fill(); }
        }
      }
      cue(api, 'blagnac:jet', t, 0.1, 'jet');
      cue(api, 'blagnac:pneus', t, TT, 'pneus');
      SX.caption(g, SX.copy.bienvenue, t, { delay: TT, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
