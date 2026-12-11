// Modèles 3D à facettes : Sixtine (stylisée, sans traits du visage), Bridget, Bébé-chat, Nash, silhouettes génériques.
// Conventions : pieds en y = 0, face vers +z, 1 unité = 1 m.
globalThis.SX = globalThis.SX || {};
(function (SX) {
  const P = SX.P3;

  // Tronc de cône vertical à section elliptique (sx, sz), n pans.
  function ecyl(cx, cz, r0, r1, y0, y1, c, sx = 1, sz = 1, n = 8) {
    const m = P.cyl(0, 0, r0, r1, y0, y1, c, n);
    return { faces: m.faces, verts: m.verts.map(([x, y, z]) => [cx + x * sx, y, cz + z * sz]) };
  }
  // Ellipsoïde de centre ctr et de rayons rx, ry, rz.
  function ell(ctr, rx, ry, rz, c, n = 8) {
    const m = P.sphere([0, 0, 0], 1, c, n);
    return { faces: m.faces, verts: m.verts.map(([x, y, z]) => [ctr[0] + x * rx, ctr[1] + y * ry, ctr[2] + z * rz]) };
  }
  // Triangle extrudé (oreilles) : base de x0 à x1 en y0, pointe en (xt, y1), épaisseur de z0 à z1.
  const tri = (x0, x1, y0, xt, y1, z0, z1, c) => P.prism([[x0, y0], [x1, y0], [xt, y1]], z0, z1, c);

  const SKIN = '#f1cdb8', HAIR = '#3a2216', HAIR2 = '#5c3926';
  const OUTFITS = {
    chemise: { top: '#f4f4f0', pant: '#47648f', shoe: '#ffffff' },
    sweat: { top: '#8d929b', pant: '#47648f', shoe: '#ffffff' },
    noir: { top: '#1d1b20', pant: '#47648f', shoe: '#ffffff' },
    combi: { top: '#2d3b54', pant: '#2d3b54', shoe: '#1d1b20', glove: '#e0812c' },
  };
  SX.OUTFITS = OUTFITS;

  // Sixtine, 1,65 m. o : outfit, walk (phase), sit, pedal (phase), holdShirt.
  function sixtine(o = {}) {
    const C = OUTFITS[o.outfit || 'chemise'], parts = [];
    const conf = o.conf === undefined ? 1 : o.conf, bow = 0.35 * (1 - conf); // prise de confiance : tête basse et petits pas quand conf → 0
    const sw = o.walk !== undefined ? Math.sin(o.walk) * 0.5 * (0.5 + 0.5 * conf) : 0, dy = o.sit ? -0.42 : 0;
    let bob = 0; const up = (m) => P.transform(m, { t: [0, dy + bob, 0] });
    // Marche : la cuisse pivote à la hanche ; le genou se plie quand la jambe revient vers l'avant (phase d'oscillation)
    // et un peu à l'appui ; le corps monte et descend légèrement à chaque pas.
    const walking = o.walk !== undefined && !o.sit && o.pedal === undefined, amp = 0.5 + 0.5 * conf;
    const flex = (side) => (walking ? amp * (1.0 * Math.max(0, -side * Math.cos(o.walk)) + 0.12) : 0);
    bob = walking ? -0.025 * amp * Math.abs(Math.cos(o.walk)) : 0;
    for (const side of [-1, 1]) { // jambes : jean large, baskets
      const lx = side * 0.085;
      const thigh = ecyl(lx, 0, 0.075, 0.085, 0.42, 0.86, C.pant);
      const shin = P.merge(ecyl(lx, 0, 0.085, 0.075, 0.06, 0.43, C.pant), P.box([lx - 0.05, 0, -0.06], [lx + 0.05, 0.07, 0.12], C.shoe));
      const leg = P.merge(thigh, walking ? P.transform(shin, { rx: flex(side), pivot: [0, 0.43, 0] }) : shin);
      const rx = o.sit ? -1.5 : o.pedal !== undefined ? -1.1 + Math.sin(o.pedal + (side > 0 ? 0 : Math.PI)) * 0.4 : sw * side;
      parts.push(P.transform(leg, { rx, pivot: [0, 0.86, 0], t: [0, dy + bob, 0] }));
    }
    parts.push(up(ecyl(0, 0, 0.16, 0.15, 0.84, 0.98, C.pant, 1.05, 0.7))); // bassin
    parts.push(up(ecyl(0, 0, 0.14, 0.18, 0.98, 1.32, C.top, 1.05, 0.62))); // buste
    parts.push(up(ecyl(0, 0, 0.18, 0.11, 1.32, 1.4, C.top, 0.95, 0.6))); // épaules arrondies
    const bete = o.beast === true ? 0.4 : o.beast || 0; // bête à concours, de plus en plus : bandeau, rubans, poignets dorés
    for (const side of [-1, 1]) { // bras et mains
      const ax = side * 0.2, glove = side > 0 && C.glove;
      const avant = P.merge(ecyl(ax, 0, 0.038, 0.045, 0.86, 1.1, C.top), ell([ax, 0.82, 0], 0.035, 0.05, 0.03, glove || SKIN, 6), ...(bete >= 0.9 ? [ecyl(ax, 0, 0.05, 0.05, 0.88, 0.95, '#ffd34e')] : []));
      const coude = walking ? -0.25 - 0.25 * Math.max(0, side * Math.sin(o.walk)) : 0; // le coude se plie, surtout quand le bras va vers l'avant
      const arm = P.merge(ecyl(ax, 0, 0.045, 0.05, 1.1, 1.38, C.top), coude ? P.transform(avant, { rx: coude, pivot: [0, 1.1, 0] }) : avant);
      const rx = o.holdShirt ? -1.0 : o.pedal !== undefined ? -1.1 : o.sit ? -0.9 : -sw * side * 1.2;
      parts.push(up(P.transform(arm, { rx, pivot: [side * 0.19, 1.36, 0] })));
    }
    const head = [];
    head.push(ecyl(0, 0, 0.04, 0.04, 1.38, 1.46, SKIN)); // cou
    head.push(ell([0, 1.535, 0.005], 0.085, 0.1, 0.09, SKIN, 10)); // tête, sans traits
    head.push(ell([0, 1.565, -0.02], 0.094, 0.095, 0.095, HAIR, 10)); // calotte de cheveux
    parts.push(up(P.box([-0.105, 1.16, -0.11], [0.105, 1.6, -0.045], HAIR))); // cheveux longs dans le dos
    parts.push(up(P.box([-0.03, 1.2, -0.115], [0.03, 1.58, -0.108], HAIR2))); // reflet
    for (const side of [-1, 1]) head.push(P.box([side > 0 ? 0.07 : -0.1, 1.24, -0.06], [side > 0 ? 0.1 : -0.07, 1.58, 0.06], HAIR)); // mèches qui encadrent le visage
    if (bete) head.push(P.box([-0.098, 1.585, -0.06], [0.098, 1.62, 0.1], '#c0392b')); // bandeau de bête à concours
    if (bete >= 0.6) for (const s of [-1, 1]) head.push(P.transform(P.box([-0.018, -0.16, -0.004], [0.018, 0, 0.004], '#c0392b'), { rx: -0.5, rz: s * 0.25, t: [s * 0.03, 1.6, -0.1] })); // rubans du bandeau, dans le dos
    parts.push(up(P.transform(P.merge(...head), { rx: bow, pivot: [0, 1.4, 0] })));
    if (o.holdShirt) { // t-shirt d'intégration tenu devant elle
      parts.push(up(P.box([-0.16, 0.95, 0.15], [0.16, 1.3, 0.165], '#121014')));
      ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff'].forEach((c, k) => parts.push(up(P.box([-0.1 + k * 0.05, 1.16, 0.166], [-0.07 + k * 0.05, 1.2, 0.17], c))));
    }
    return P.merge(...parts);
  }

  // Bridget (lynx point crème et gris) et Bébé-chat (tigrée brune, poitrail blanc) : k oreilles, c pelage,
  // t rayures, w poitrail, E yeux, p nez.
  SX.catPal = {
    bridget: { k: '#7d7068', c: '#e6d6c0', t: '#9c8f84', w: '#f4ecdf', E: '#c07f2a', p: '#e9a0a0' },
    bebe: { k: '#3a322b', c: '#86735c', t: '#2f2a25', w: '#f6f4ef', E: '#b9be4c', p: '#d9806a' },
  };

  // Robes des chats génériques (tirées de la graine) : roux, gris, noir, tigré, crème, noir et blanc.
  const COATS = [['#d4823a', '#f4e4cc', '#a85a22'], ['#8a8d93', '#e8e8e8', '#5c5f66'], ['#26252a', '#3a393f', '#111114'],
    ['#8a6a48', '#f2eee6', '#4a3a28'], ['#e8d4b0', '#fbf4e6', '#c9ad80'], ['#1d1c20', '#f6f6f2', '#0d0d10']];
  const catPalette = (who) => {
    if (SX.catPal[who]) return SX.catPal[who];
    const [c, w, t] = COATS[Math.floor(SX.hash(who * 7.7 + 1) * COATS.length)];
    return { c, w, t, k: t, E: SX.hash(who * 3.1) < 0.5 ? '#b9be4c' : '#c07f2a', p: '#e9a0a0' };
  };

  // Chat assis (0,3 m) : 'bridget', 'bebe', ou un entier (chat générique). o.tail : phase de la queue ;
  // o.pose : 'sit' (défaut) ou 'paws' (pattes avant levées) ; o.lite : version simplifiée pour les chats lointains.
  function cat(who, o = {}) {
    const p = catPalette(who), tail = o.tail || 0, n = SX.catPal[who] ? 8 : 6; // chats génériques : moins de facettes
    if (o.lite) return P.merge(P.box([-0.07, 0, -0.1], [0.07, 0.18, 0.06], p.c), P.box([-0.06, 0.18, -0.01], [0.06, 0.29, 0.1], p.c),
      tri(-0.06, -0.015, 0.29, -0.045, 0.34, 0.02, 0.04, p.k), tri(0.015, 0.06, 0.29, 0.045, 0.34, 0.02, 0.04, p.k));
    const extra = [];
    if (o.band) extra.push(P.box([-0.074, 0.262, -0.025], [0.074, 0.284, 0.108], '#f6f6f2')); // bandeau de karaté
    if (o.pose === 'paws') for (const sd of [-1, 1]) extra.push(P.transform(ecyl(sd * 0.05, 0.05, 0.022, 0.018, 0.12, 0.33, p.c, 1, 1, 6), { rz: -sd * 0.25, pivot: [sd * 0.05, 0.15, 0.05] }));
    const rich = !!SX.catPal[who]; // Bridget et Bébé-chat : détaillées ; chats génériques : plus simples
    const parts = [...extra,
      ell([0, 0.1, -0.02], 0.085, 0.1, 0.1, p.c, n), // corps
      ell([0, 0.12, 0.05], 0.055, 0.075, 0.04, p.w, 6), // poitrail
      ell([0, 0.24, 0.04], 0.07, 0.062, 0.065, p.c, n), // tête
      tri(-0.075, -0.02, 0.27, -0.06, 0.33, 0.02, 0.035, p.k), tri(0.02, 0.075, 0.27, 0.06, 0.33, 0.02, 0.035, p.k), // oreilles
      P.box([-0.04, 0.245, 0.095], [-0.018, 0.262, 0.105], p.E), P.box([0.018, 0.245, 0.095], [0.04, 0.262, 0.105], p.E), // yeux
      P.box([-0.008, 0.225, 0.1], [0.008, 0.235, 0.11], p.p), // nez
      P.box([-0.03, 0.29, 0.0], [-0.012, 0.3, 0.06], p.t), P.box([0.012, 0.29, 0.0], [0.03, 0.3, 0.06], p.t), // rayures du front
    ];
    if (!rich) parts.push(P.transform(P.cyl(0, 0, 0.018, 0.012, 0, 0.18, p.t, 6), { rx: 1.45 + Math.sin(tail) * 0.15, ry: 0.5, t: [0.05, 0.02, -0.1] })); // queue au sol
    else {
      parts.push(tri(-0.066, -0.03, 0.275, -0.057, 0.318, 0.036, 0.04, '#e9a0a0'), tri(0.03, 0.066, 0.275, 0.057, 0.318, 0.036, 0.04, '#e9a0a0')); // intérieur rose des oreilles
      for (const sd of [-1, 1]) {
        parts.push(P.box([sd * 0.029 - 0.003, 0.247, 0.104], [sd * 0.029 + 0.003, 0.26, 0.107], '#111111')); // pupille en fente
        parts.push(P.box([sd * 0.034 - 0.002, 0.257, 0.106], [sd * 0.034 + 0.002, 0.26, 0.108], '#ffffff')); // reflet
        parts.push(ell([sd * 0.018, 0.222, 0.095], 0.022, 0.017, 0.02, p.w, 5)); // babines blanches
        for (const k of [0, 1]) parts.push(P.transform(P.box([0, -0.0015, -0.0015], [0.09, 0.0015, 0.0015], '#f4f2ea'), { rz: (k ? -0.15 : 0.12), ry: sd < 0 ? Math.PI : 0, t: [sd * 0.03, 0.222 + k * 0.006, 0.105] })); // moustaches
        parts.push(ell([sd * 0.068, 0.07, -0.05], 0.04, 0.065, 0.075, p.c, 6)); // cuisse
        parts.push(ecyl(sd * 0.035, 0.07, 0.017, 0.016, 0.015, 0.12, p.c, 1, 1, 5), ell([sd * 0.035, 0.012, 0.085], 0.02, 0.013, 0.026, p.w, 5)); // patte avant et chausson blanc
      }
      parts.push(ell([0, 0.17, 0.065], 0.05, 0.04, 0.025, p.w, 6)); // jabot
      for (const y of [0.13, 0.17]) parts.push(P.box([-0.087, y, -0.06], [-0.083, y + 0.012, 0.02], p.t), P.box([0.083, y, -0.06], [0.087, y + 0.012, 0.02], p.t)); // rayures des flancs
      const segs = 6; let q = [0.04, 0.02, -0.1]; // queue en anneaux, qui ondule et se relève au bout
      for (let k = 0; k < segs; k++) {
        const a = 0.5 + k * 0.25 + Math.sin(tail + k * 0.7) * 0.25, nq = [q[0] + Math.cos(a) * 0.035, q[1] + (k > 3 ? 0.02 : 0.002), q[2] - Math.sin(a) * 0.03 + 0.01];
        parts.push(P.sphere(nq, 0.017 - k * 0.0012, k % 2 ? p.t : p.c, 5)); q = nq;
      }
    }
    return P.merge(...parts);
  }

  // Nash, berger fauve, museau noir, collier rouge ; o.run : phase de course, o.wag : phase de la queue.
  // o.coat et o.collar : autre robe et autre collier (chiens de l'école).
  function nash(o = {}) {
    const C = o.coat || '#c9a16b', K = '#1e1a18', R = o.collar || '#d23a3a', run = o.run, parts = [
      ell([0, 0.45, 0], 0.12, 0.13, 0.3, C), // corps
      ell([0, 0.58, 0.24], 0.07, 0.1, 0.08, C, 6), // cou
      ell([0, 0.64, 0.33], 0.08, 0.075, 0.09, C), // tête
      ell([0, 0.61, 0.43], 0.04, 0.035, 0.06, K, 6), // museau noir
      tri(-0.07, -0.02, 0.68, -0.055, 0.745, 0.3, 0.32, K), tri(0.02, 0.07, 0.68, 0.055, 0.745, 0.3, 0.32, K), // oreilles dressées
      ecyl(0, 0.27, 0.075, 0.075, 0.52, 0.55, R), // collier
      P.box([-0.045, 0.655, 0.41], [-0.025, 0.67, 0.42], '#4a2c12'), P.box([0.025, 0.655, 0.41], [0.045, 0.67, 0.42], '#4a2c12'), // yeux
      P.transform(P.cyl(0, 0, 0.025, 0.015, 0, 0.28, C, 6), { rx: -0.6, ry: Math.sin(o.wag || 0) * 0.6, t: [0, 0.5, -0.28] }), // queue
    ];
    const debout = !!o.debout, tete = parts.splice(2, 7).concat(parts.splice(-1)); // tête, museau, oreilles, collier, yeux ; et la queue
    const queue = tete.pop();
    if (o.kungfu) { // Nash en héros de kung-fu : bandeau blanc noué (deux rubans), veste croisée blanche et ceinture noire
      const W = '#f6f6f2';
      tete.push(ecyl(0, 0.33, 0.086, 0.086, 0.665, 0.695, W, 1, 1, 8));
      for (const s of [-1, 1]) tete.push(P.transform(P.box([-0.012, -0.004, -0.14], [0.012, 0.004, 0], W), { rx: 0.4 + 0.15 * Math.sin((o.wag || 0) * 2 + s), ry: s * 0.25, t: [s * 0.02, 0.68, 0.25] }));
      parts.push(ell([0, 0.45, 0.04], 0.135, 0.145, 0.24, W, 8)); // veste (kimono)
      for (const sd of [-1, 1]) parts.push(P.transform(P.box([-0.008, -0.004, -0.12], [0.008, 0.004, 0.12], '#d9d6cc'), { rx: 0.5, rz: sd * 0.6, t: [sd * 0.05, 0.56, 0.2] })); // revers croisés
      const zb = debout ? -0.12 : 0.02;
      parts.push(P.transform(ecyl(0, 0, 0.142, 0.142, -0.035, 0.035, '#141414', 1, 1.05, 8), { rx: Math.PI / 2, t: [0, 0.45, zb] })); // ceinture noire
      parts.push(P.box([-0.02, 0.28, zb - 0.02], [0.02, 0.34, zb + 0.01], '#141414'), P.box([0.02, 0.27, zb - 0.02], [0.05, 0.32, zb + 0.01], '#141414')); // nœud et pans
    }
    const avant = [], arriere = [];
    [[-0.07, 0.2, 0], [0.07, 0.2, Math.PI], [-0.07, -0.2, Math.PI], [0.07, -0.2, 0]].forEach(([x, z, ph]) => {
      const leg = P.merge(ecyl(x, z, 0.035, 0.03, 0, 0.36, C, 1, 1, 6), ...(o.kungfu && debout && z > 0 ? [ecyl(x, z, 0.05, 0.045, 0.2, 0.36, '#f6f6f2', 1, 1, 6)] : [])); // manches du kimono
      (z > 0 ? avant : arriere).push(run === undefined ? leg : P.transform(leg, { rx: Math.sin(run + ph) * 0.5, pivot: [x, 0.36, z] }));
    });
    if (!debout) return P.merge(...parts, ...tete, queue, ...avant, ...arriere);
    // Debout sur les pattes arrière : le corps pivote à la hanche jusqu'à la verticale, la tête reste droite (elle tourne
    // en sens inverse autour du cou), les pattes avant se lèvent en garde de kung-fu ; les pattes arrière, plus longues, marchent.
    const HIP = [0, 0.42, -0.22], A = -1.35;
    const haut = P.merge(...parts, P.transform(P.merge(...tete), { rx: -A, pivot: [0, 0.6, 0.28] }), P.transform(queue, { rx: 1.2, pivot: [0, 0.5, -0.28] }),
      ...avant.map((m) => P.transform(m, { rx: 1.1 + 0.25 * Math.sin((o.wag || 0) * 1.5), pivot: [0, 0.38, 0.2] })));
    const pas = o.walk || 0, jambes = arriere.map((m, i) => P.transform(P.transform(m, { s: 1, t: [0, 0, 0.22] }), { rx: Math.sin(pas + i * Math.PI) * 0.45, pivot: [0, 0.4, 0] }));
    return P.merge(P.transform(haut, { rx: A, pivot: HIP, t: [0, 0, 0.22] }), ...jambes, P.box([-0.1, 0, -0.01], [-0.04, 0.025, 0.08], '#1e1a18'), P.box([0.04, 0, -0.01], [0.1, 0.025, 0.08], '#1e1a18')); // pieds
  }

  // Silhouette générique, sans visage : peau, cheveux et vêtements tirés de la graine.
  const P_SKIN = ['#f1cdb8', '#e7b896', '#d39b76', '#b9805e'], P_HAIR = ['#2b1d14', '#5c3926', '#8a5a32', '#c79b5a', '#1d1b20'];
  const P_LOW = ['#2a2d36', '#3e4a63', '#1d1b20', '#5a5148', '#2f4569'];
  function person(seed, o = {}) {
    const r = (k) => SX.hash(seed * 7.31 + k * 3.17), h = o.h || 1.7;
    const skin = P_SKIN[Math.floor(r(1) * 4)], hair = P_HAIR[Math.floor(r(2) * 5)], low = P_LOW[Math.floor(r(4) * 5)];
    const body = o.body || ['#f4f4f0', '#1d1b20', '#c0392b', '#7d8aa0', '#3a6b4a'][Math.floor(r(5) * 5)];
    const hip = h * 0.5, sh = h * 0.82, hr = h * 0.065, dy = o.sit ? -h * 0.25 : 0, parts = [];
    if (o.sit) parts.push(P.box([-0.15, 0, 0], [0.15, hip + dy, 0.4], low));
    else if (o.walk !== undefined) for (const sd of [-1, 1]) { // passant : deux jambes qui alternent, genou qui plie
      const shin = P.transform(ecyl(sd * 0.075, 0, 0.06, 0.065, 0, hip / 2, low, 1, 1, 5), { rx: 0.7 * Math.max(0, -sd * Math.cos(o.walk)), pivot: [0, hip / 2, 0] });
      parts.push(P.transform(P.merge(ecyl(sd * 0.075, 0, 0.065, 0.075, hip / 2, hip, low, 1, 1, 5), shin), { rx: 0.45 * Math.sin(o.walk) * sd, pivot: [0, hip, 0] }));
    } else parts.push(ecyl(0, 0, 0.13, 0.15, 0, hip, low, 1, 0.7, 6));
    if (o.umbrella) { // parapluie ouvert, tenu au-dessus de la tête
      parts.push(P.box([0.12, sh - 0.25, 0.08], [0.14, h + 0.35, 0.1], '#2a2a2a'));
      parts.push(P.cyl(0.13, 0.09, 0.55, 0.03, h + 0.2, h + 0.45, o.umbrella, 8));
    }
    parts.push(ecyl(0, 0, 0.15, 0.18, hip + dy, sh + dy, body, 1, 0.65, 6));
    parts.push(P.sphere([0, sh + hr * 1.3 + dy, 0], hr, skin, 6));
    const long = r(3) > 0.5;
    parts.push(P.box([-hr * 1.05, sh + hr * (long ? 0.3 : 1.4) + dy, -hr * 1.05], [hr * 1.05, sh + hr * 2.45 + dy, hr * 0.3], hair));
    if (o.print) ['#ff6b6b', '#ffd34e'].forEach((c, k) => parts.push(P.box([-0.08 + k * 0.08, sh - 0.2 + dy, 0.11], [-0.02 + k * 0.08, sh - 0.14 + dy, 0.125], c)));
    return P.merge(...parts);
  }

  // Sol en dalles carrées (faces simples, double face) : un grand plan qui traverse le plan de la caméra disparaîtrait d'un bloc.
  function tiles(x0, x1, z0, z1, step, c, y = 0) {
    const verts = [], faces = [];
    for (let x = x0; x < x1 - 1e-9; x += step) for (let z = z0; z < z1 - 1e-9; z += step) {
      const k = verts.length, xa = Math.min(x + step, x1), za = Math.min(z + step, z1);
      verts.push([x, y, z], [xa, y, z], [xa, y, za], [x, y, za]);
      faces.push({ i: [k, k + 1, k + 2, k + 3], c });
    }
    return { verts, faces };
  }

  // Immeuble haussmannien (emprise x ∈ [0, w], z ∈ [0, d], façade principale en z = d, côtés en x = 0 et x = w) :
  // rez-de-chaussée commercial, cinq étages, balcons filants aux 2e et 5e, corniche, comble en zinc à lucarnes,
  // souches de cheminée à mitrons. Trois couches à dessiner dans l'ordre : base (murs), decals (fenêtres), top (relief).
  // o.lit : part des fenêtres allumées (tirage fixe par o.seed).
  function haussmann(w, d, o = {}) {
    const seed = o.seed || 0, lit = o.lit || 0, H = 19.5, STONE = '#e4d9c3', ZINC = '#8592a0';
    const q = (pts, c, e) => ({ verts: pts, faces: [{ i: pts.map((_, k) => k), c, e }] });
    const base = [q([[0, 0, d], [w, 0, d], [w, H, d], [0, H, d]], STONE), q([[0, 0, 0], [0, 0, d], [0, H, d], [0, H, 0]], STONE),
      q([[w, 0, 0], [w, 0, d], [w, H, d], [w, H, 0]], STONE), q([[0, 0, 0], [w, 0, 0], [w, H, 0], [0, H, 0]], STONE)];
    const decals = [], top = [];
    let idx = 0;
    const win = (face, u0, u1, y0, y1) => { // face : 'front' (le long de x) ou 'left'/'right' (le long de z)
      const on = SX.hash(seed * 13.7 + (idx++) * 1.37) < lit, c = on ? '#ffcf7a' : '#3d4650';
      if (face === 'front') decals.push(q([[u0, y0, d + 0.03], [u1, y0, d + 0.03], [u1, y1, d + 0.03], [u0, y1, d + 0.03]], c, on));
      else { const x = face === 'left' ? -0.03 : w + 0.03; decals.push(q([[x, y0, u0], [x, y0, u1], [x, y1, u1], [x, y1, u0]], c, on)); }
    };
    const cols = (len) => { const n = Math.max(2, Math.floor(len / 1.9)), st = len / n; return [...Array(n).keys()].map((k) => (k + 0.5) * st); };
    for (const [face, len] of o.sides === false ? [['front', w]] : [['front', w], ['left', d], ['right', d]]) { // sides: false = murs mitoyens aveugles
      for (const c of cols(len)) {
        decals.push(face === 'front' ? q([[c - 0.75, 0.3, d + 0.02], [c + 0.75, 0.3, d + 0.02], [c + 0.75, 3.6, d + 0.02], [c - 0.75, 3.6, d + 0.02]], '#5b4a3a')
          : q([[face === 'left' ? -0.02 : w + 0.02, 0.3, c - 0.75], [face === 'left' ? -0.02 : w + 0.02, 0.3, c + 0.75], [face === 'left' ? -0.02 : w + 0.02, 3.6, c + 0.75], [face === 'left' ? -0.02 : w + 0.02, 3.6, c - 0.75]], '#5b4a3a')); // boutiques
        for (let k = 0; k < 5; k++) win(face, c - 0.45, c + 0.45, 5.2 + k * 3, 7.2 + k * 3);
      }
    }
    // balcons filants (2e et 5e), corniche
    for (const y of [7.9, 16.9]) top.push(P.box([-0.35, y - 0.15, -0.0], [w + 0.35, y, d + 0.45], '#cfc3ab'), P.box([-0.36, y, d + 0.38], [w + 0.36, y + 0.95, d + 0.45], '#1d1f22'));
    top.push(P.box([-0.3, H - 0.4, -0.3], [w + 0.3, H, d + 0.3], '#d6caaf'));
    // comble en zinc (tronc de pyramide) et lucarnes
    const r = 1.8, Y = H + 3.2;
    top.push({ verts: [[0, H, 0], [w, H, 0], [w, H, d], [0, H, d], [r, Y, r], [w - r, Y, r], [w - r, Y, d - r], [r, Y, d - r], [w / 2, H + 1.6, d / 2]],
      faces: [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]].map((i) => ({ i, c: ZINC, ci: 8 })) });
    for (const c of cols(w).filter((_, k) => k % 2 === 0)) {
      top.push(P.box([c - 0.5, H, d - 1.0], [c + 0.5, H + 1.7, d - 0.5], STONE));
      const on = SX.hash(seed * 7.1 + c) < lit;
      top.push(q([[c - 0.3, H + 0.2, d - 0.48], [c + 0.3, H + 0.2, d - 0.48], [c + 0.3, H + 1.3, d - 0.48], [c - 0.3, H + 1.3, d - 0.48]], on ? '#ffcf7a' : '#3d4650', on));
    }
    for (const fx of [0.2, 0.55, 0.85]) {
      const x = fx * w, z = d * (0.3 + 0.4 * SX.hash(seed + fx));
      top.push(P.box([x - 0.6, Y - 0.5, z - 0.35], [x + 0.6, Y + 1.3, z + 0.35], '#b07a5e'));
      for (const u of [-0.35, 0, 0.35]) top.push(P.box([x + u - 0.08, Y + 1.3, z - 0.08], [x + u + 0.08, Y + 1.6, z + 0.08], '#c8673d'));
    }
    return { base: P.merge(...base), decals: P.merge(...decals), top: P.merge(...top) };
  }

  // Chat DJ debout (1,1 m), bras croisés, fier et immobile : blouson noir, casque intégral inspiré du duo électro
  // (sans inscription ni logo), oreilles de chat sur le casque, queue. helmet : 'argent' (visière en bandeau)
  // ou 'or' (visière noire pleine).
  // o.nod : hochement de tête (rad, vers l'avant) ; o.led : décalage des couleurs des LED (animation).
  function djCat(helmet, o = {}) {
    const gold = helmet === 'or', FUR = gold ? '#2b2b2e' : '#c98b4a', FUR_L = gold ? '#4a4a50' : '#e8b07a', JACKET = '#141416', SLEEVE = '#26262c', LAPEL = '#2a2a30';
    const SHINE = gold ? '#d9b44a' : '#c9ced6', RIM = gold ? '#9c7a24' : '#8f969f', GLOVE = '#0e0e10';
    const glow = (m) => { m.faces.forEach((f) => { f.e = true; }); return m; };
    const parts = [
      // jambes (pantalon ajusté), bottines à semelle et bout arrondi
      ecyl(-0.085, 0, 0.065, 0.05, 0.07, 0.5, '#1c1c20', 1, 1, 6), ecyl(0.085, 0, 0.065, 0.05, 0.07, 0.5, '#1c1c20', 1, 1, 6),
      P.box([-0.15, 0, -0.06], [-0.03, 0.025, 0.12], '#2a2a2e'), P.box([0.03, 0, -0.06], [0.15, 0.025, 0.12], '#2a2a2e'),
      ecyl(-0.09, 0.01, 0.06, 0.055, 0.025, 0.13, GLOVE, 1, 1.3, 6), ecyl(0.09, 0.01, 0.06, 0.055, 0.025, 0.13, GLOVE, 1, 1.3, 6),
      ell([-0.09, 0.045, 0.08], 0.055, 0.04, 0.05, GLOVE, 5), ell([0.09, 0.045, 0.08], 0.055, 0.04, 0.05, GLOVE, 5),
      // ceinture et boucle
      ecyl(0, 0, 0.165, 0.165, 0.47, 0.52, '#1a1a1c', 1, 0.72, 8), P.box([-0.035, 0.475, 0.115], [0.035, 0.515, 0.13], '#8a7040'),
      // blouson de cuir : buste, épaules arrondies, col montant, revers, fermeture, poches
      ecyl(0, 0, 0.17, 0.2, 0.52, 0.86, JACKET, 1, 0.7, 8),
      ecyl(0, 0, 0.2, 0.1, 0.86, 0.93, JACKET, 1, 0.7, 8),
      ell([-0.19, 0.87, 0], 0.07, 0.06, 0.08, JACKET, 5), ell([0.19, 0.87, 0], 0.07, 0.06, 0.08, JACKET, 5),
      ecyl(0, 0, 0.075, 0.09, 0.9, 1.0, LAPEL, 1, 1, 8), // col montant
      P.transform(P.box([-0.1, 0.74, 0.13], [-0.03, 0.9, 0.145], LAPEL), { rz: -0.25, pivot: [-0.03, 0.9, 0] }),
      P.transform(P.box([0.03, 0.74, 0.13], [0.1, 0.9, 0.145], LAPEL), { rz: 0.25, pivot: [0.03, 0.9, 0] }),
      P.box([-0.01, 0.52, 0.138], [0.01, 0.9, 0.146], '#5a5a62'), // fermeture éclair
      P.box([-0.15, 0.56, 0.12], [-0.07, 0.58, 0.135], LAPEL), P.box([0.07, 0.56, 0.12], [0.15, 0.58, 0.135], LAPEL), // rabats de poches
      // bras croisés : bras le long du buste, avant-bras croisés devant la poitrine, gants de cuir
      ecyl(-0.22, 0.02, 0.05, 0.055, 0.66, 0.9, SLEEVE, 1, 1, 6), ecyl(0.22, 0.02, 0.05, 0.055, 0.66, 0.9, SLEEVE, 1, 1, 6),
      P.transform(P.cyl(0, 0, 0.05, 0.045, -0.2, 0.2, SLEEVE, 6), { rz: Math.PI / 2 + 0.15, t: [-0.02, 0.7, 0.15] }),
      P.transform(P.cyl(0, 0, 0.05, 0.045, -0.2, 0.2, '#303038', 6), { rz: Math.PI / 2 - 0.15, t: [0.02, 0.76, 0.2] }),
      ell([0.21, 0.73, 0.15], 0.05, 0.045, 0.05, GLOVE, 6), ell([-0.21, 0.79, 0.2], 0.05, 0.045, 0.05, GLOVE, 6),
      ecyl(0.18, 0.15, 0.052, 0.052, 0.7, 0.75, FUR_L, 1, 1, 6), ecyl(-0.18, 0.2, 0.052, 0.052, 0.76, 0.81, FUR_L, 1, 1, 6), // fourrure au poignet
    ];
    const LEDS = ['#ff3b30', '#ffd34e', '#3ecf5a', '#7fd6ff', '#ff5ad1'], led = Math.floor(o.led || 0);
    const head = [ // casque intégral à facettes (il hoche avec la tête)
      ell([0, 1.13, 0.01], 0.155, 0.165, 0.155, SHINE, 12),
      ecyl(0, 0.01, 0.12, 0.13, 0.98, 1.02, RIM, 1, 1, 8), // bas du casque
    ];
    if (gold) head.push( // visière noire pleine, bordée d'or plus sombre, fine ligne de LED au menton
      ell([0, 1.1, 0.065], 0.14, 0.125, 0.11, RIM, 9), ell([0, 1.1, 0.075], 0.125, 0.11, 0.105, '#050506', 9),
      glow(P.box([-0.07, 1.02, 0.155], [0.07, 1.03, 0.165], LEDS[(4 + led) % 5])));
    else { // visière en bandeau, bordée, avec une rangée de LED
      head.push(ecyl(0, 0.01, 0.159, 0.159, 1.085, 1.165, '#050506', 1, 1, 9), ecyl(0, 0.01, 0.162, 0.162, 1.075, 1.085, RIM, 1, 1, 9), ecyl(0, 0.01, 0.161, 0.156, 1.165, 1.175, RIM, 1, 1, 9));
      LEDS.forEach((_, k) => head.push(glow(P.box([-0.085 + k * 0.04 - 0.012, 1.118, 0.168], [-0.085 + k * 0.04 + 0.012, 1.13, 0.172], LEDS[(k + led) % 5]))));
    }
    head.push( // oreilles de chat (intérieur rose, touffe de poils)
      tri(-0.14, -0.04, 1.22, -0.11, 1.38, -0.02, 0.02, SHINE), tri(0.04, 0.14, 1.22, 0.11, 1.38, -0.02, 0.02, SHINE),
      tri(-0.12, -0.06, 1.24, -0.105, 1.33, 0.021, 0.025, '#e89aa8'), tri(0.06, 0.12, 1.24, 0.105, 1.33, 0.021, 0.025, '#e89aa8'),
      tri(-0.105, -0.085, 1.24, -0.1, 1.29, 0.026, 0.03, FUR_L), tri(0.085, 0.105, 1.24, 0.1, 1.29, 0.026, 0.03, FUR_L));
    parts.push(
      // queue en trois segments qui se recourbe, bout plus clair
      P.transform(P.cyl(0, 0, 0.032, 0.03, 0, 0.22, FUR, 6), { rx: -0.9, t: [0.06, 0.5, -0.12] }),
      P.transform(P.cyl(0, 0, 0.03, 0.026, 0, 0.2, FUR, 6), { rx: -0.2, rz: -0.5, t: [0.06, 0.63, -0.3] }),
      P.transform(P.cyl(0, 0, 0.026, 0.012, 0, 0.12, FUR_L, 6), { rx: 0.4, rz: -0.9, t: [0.15, 0.8, -0.34] }),
      P.transform(P.merge(...head), { rx: o.nod || 0, pivot: [0, 0.98, 0] }));
    return P.merge(...parts);
  }

  // Table de mixage : plateau, deux platines, potentiomètres et curseurs lumineux, pieds.
  function mixer() {
    const parts = [P.box([-0.9, 0.85, -0.3], [0.9, 0.95, 0.3], '#18181c'), P.box([-0.88, 0, -0.25], [-0.82, 0.85, -0.19], '#222'), P.box([0.82, 0, -0.25], [0.88, 0.85, -0.19], '#222')];
    parts.push(P.box([-0.92, 0.3, 0.26], [0.92, 0.85, 0.3], '#101013')); // façade
    for (const x of [-0.55, 0.55]) parts.push(P.cyl(x, 0, 0.22, 0.22, 0.95, 0.98, '#2a2a30', 10), P.cyl(x, 0, 0.07, 0.07, 0.98, 0.99, '#c0392b', 6));
    const LED = ['#3ecf5a', '#7fd6ff', '#ff5ad1', '#ffd34e'];
    for (let k = 0; k < 8; k++) { const m = P.box([-0.2 + (k % 4) * 0.11, 0.95, -0.15 + Math.floor(k / 4) * 0.14], [-0.16 + (k % 4) * 0.11, 0.99, -0.11 + Math.floor(k / 4) * 0.14], LED[k % 4]); m.faces.forEach((f) => { f.e = true; }); parts.push(m); }
    return P.merge(...parts);
  }

  // Batterie (pour un chat batteur) : grosse caisse, caisse claire, tom, cymbale sur pied, baguettes animées (phase).
  function drums(phase = 0, o = {}) {
    const hit = Math.abs(Math.sin(phase)) * 0.6;
    const kit = [
      P.transform(P.cyl(0, 0, 0.2, 0.2, -0.12, 0.12, '#b0262a', 10), { rx: Math.PI / 2, t: [0, 0.2, 0] }), // grosse caisse
      P.transform(P.cyl(0, 0, 0.16, 0.16, -0.125, 0.125, '#efe9dc', 10), { rx: Math.PI / 2, t: [0, 0.2, 0.002] }),
      P.cyl(-0.28, 0.05, 0.12, 0.12, 0.38, 0.48, '#d8d8d8', 8), P.cyl(-0.28, 0.05, 0.015, 0.015, 0, 0.38, '#777', 4), // caisse claire
      P.cyl(0.1, -0.05, 0.1, 0.1, 0.44, 0.54, '#b0262a', 8), // tom
      P.cyl(0.36, -0.05, 0.015, 0.015, 0, 0.75, '#777', 4), P.cyl(0.36, -0.05, 0.17, 0.02, 0.75, 0.78, '#d9b44a', 8), // cymbale
    ];
    if (o.sticks === false) return P.merge(...kit);
    return P.merge(...kit,
      P.transform(P.box([-0.006, 0, -0.006], [0.006, 0.22, 0.006], '#e8d3a8'), { rx: -1.1 + hit, t: [-0.15, 0.5, -0.2] }),
      P.transform(P.box([-0.006, 0, -0.006], [0.006, 0.22, 0.006], '#e8d3a8'), { rx: -1.1 + 0.6 - hit, t: [0.1, 0.55, -0.2] }));
  }

  // Guitare électrique (sans marque) : caisse, manche, tête.
  function guitar() {
    return P.merge(
      P.prism([[-0.12, -0.08], [0.1, -0.1], [0.13, 0.02], [0.06, 0.1], [-0.1, 0.09], [-0.14, 0]], -0.02, 0.02, '#c0392b'),
      P.box([0.1, -0.015, -0.012], [0.42, 0.015, 0.012], '#6b4a2a'), P.box([0.42, -0.025, -0.012], [0.49, 0.025, 0.012], '#1d1b20'),
      P.box([-0.04, -0.05, 0.021], [0.0, 0.05, 0.026], '#eeeeee'));
  }

  // Double hélice d'ADN (turn : rotation) : deux brins de perles, barreaux de paires de bases colorés.
  function dna(turn = 0) {
    const parts = [], BASES = ['#ff9fb8', '#7fd6ff', '#ffd34e', '#7cf0a0'];
    for (let k = 0; k < 8; k++) {
      const a = turn + k * 0.7, y = k * 0.14, p1 = [0.25 * Math.cos(a), y, 0.25 * Math.sin(a)], p2 = [-p1[0], y, -p1[2]];
      parts.push(ell(p1, 0.05, 0.05, 0.05, '#e8eef5', 4), ell(p2, 0.05, 0.05, 0.05, '#e8eef5', 4));
      parts.push(P.transform(P.box([-0.25, -0.012, -0.012], [0.25, 0.012, 0.012], BASES[k % 4]), { ry: -a, t: [0, y, 0] }));
    }
    return P.merge(...parts);
  }
  // Molécule en boules et bâtonnets : cycle à six atomes de carbone, un oxygène et un azote.
  function molecule(turn = 0) {
    const parts = [], pts = [];
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; pts.push([0.3 * Math.cos(a), 0.3 * Math.sin(a), 0]); }
    pts.forEach((p, k) => {
      parts.push(ell(p, 0.07, 0.07, 0.07, '#3a3f48', 6));
      const q = pts[(k + 1) % 6], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0];
      parts.push(P.transform(P.box([-0.15, -0.015, -0.015], [0.15, 0.015, 0.015], '#c9ced6'), { rz: Math.atan2(q[1] - p[1], q[0] - p[0]), t: m }));
    });
    parts.push(ell([0.58, 0, 0], 0.08, 0.08, 0.08, '#d23a3a', 6), P.box([0.3, -0.015, -0.015], [0.52, 0.015, 0.015], '#c9ced6'));
    parts.push(ell([-0.58, 0, 0], 0.08, 0.08, 0.08, '#3a6ad2', 6), P.box([-0.52, -0.015, -0.015], [-0.3, 0.015, 0.015], '#c9ced6'));
    return P.transform(P.merge(...parts), { ry: turn, rx: 0.4 });
  }

  // Vélo de ville (avance vers +z) : roues à rayons (wheelRot), cadre, guidon, selle, panier à l'avant.
  function bike(wheelRot = 0) {
    const R = 0.34, parts = [];
    const bar = (a, b, w, c) => { // tube de a à b, dans le plan yz
      const dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dy, dz);
      return P.transform(P.box([-w, -w, 0], [w, w, L], c), { rx: -Math.atan2(dy, dz), t: a });
    };
    for (const z of [-0.52, 0.52]) {
      parts.push(P.transform(P.cyl(0, 0, R, R, -0.02, 0.02, '#1d1d22', 12), { rz: Math.PI / 2, t: [0, R, z] })); // pneu
      parts.push(P.transform(P.cyl(0, 0, R - 0.04, R - 0.04, -0.021, 0.021, '#c9ced6', 12), { rz: Math.PI / 2, t: [0, R, z] })); // jante
      for (let k = 0; k < 3; k++) parts.push(P.transform(P.box([-0.005, -R + 0.05, -0.006], [0.005, R - 0.05, 0.006], '#8a9099'), { rx: wheelRot + k * Math.PI / 3, t: [0, R, z] }));
    }
    const F = '#2e7d6b', crank = [0, 0.3, 0], seat = [0, 0.86, -0.18], head = [0, 0.82, 0.38];
    parts.push(bar(crank, seat, 0.018, F), bar(crank, head, 0.02, F), bar(seat, head, 0.016, F), bar([0, R, -0.52], crank, 0.012, F), bar([0, R, -0.52], seat, 0.012, F));
    parts.push(bar([0, R, 0.52], head, 0.015, F), bar(head, [0, 1.0, 0.32], 0.015, '#3a3a40'));
    parts.push(P.box([-0.25, 0.99, 0.3], [0.25, 1.02, 0.34], '#3a3a40'), P.box([-0.07, 0.86, -0.3], [0.07, 0.9, -0.1], '#3a2a20')); // guidon, selle
    parts.push(P.transform(P.cyl(0, 0, 0.1, 0.1, -0.02, 0.02, '#555', 8), { rz: Math.PI / 2, t: [0.03, 0.3, 0] })); // pédalier
    const B = '#b08a52'; // panier en osier
    parts.push(P.box([-0.17, 0.82, 0.46], [0.17, 0.84, 0.74], B), P.box([-0.17, 0.84, 0.72], [0.17, 1.02, 0.74], B), P.box([-0.17, 0.84, 0.46], [-0.15, 1.0, 0.74], B), P.box([0.15, 0.84, 0.46], [0.17, 1.0, 0.74], B));
    return P.merge(...parts);
  }

  // Avion de ligne générique, blanc, sans nom ni logo (avance vers +z) : 'a380' (gros porteur à deux ponts,
  // quatre moteurs), 'a350' (long-courrier bi-réacteur : fuselage fin, deux gros moteurs, ailettes relevées, masque
  // noir du poste de pilotage) ou 'beluga' (cargo à bosse géante). Longueur ~7,4 unités.
  function plane(kind) {
    const W = '#eef2f5', G = '#b9c2cc', parts = [];
    if (kind === 'beluga') {
      parts.push(ell([0, 0, 0], 0.36, 0.36, 3.5, W, 8), ell([0, 0.55, 0.5], 0.62, 0.85, 2.9, W, 8), ell([0, -0.05, 3.35], 0.2, 0.16, 0.25, '#20262e', 6));
    } else if (kind === 'a350') {
      parts.push(ell([0, 0, 0], 0.4, 0.42, 3.8, W, 8), ell([0, 0.1, 3.45], 0.24, 0.1, 0.22, '#20262e', 6));
      for (const sd of [-1, 1]) parts.push(P.transform(P.prism([[0, 0], [0.05, 0.5], [0.2, 0.55], [0.3, 0]], -0.02, 0.02, W), { ry: Math.PI / 2, t: [3.6 * sd, -0.15, -1.15] })); // ailettes relevées
    } else {
      parts.push(ell([0, 0, 0], 0.42, 0.52, 3.7, W, 8), ell([0, 0.08, 3.4], 0.22, 0.12, 0.2, '#20262e', 6));
    }
    const wing = [[0, 0.9], [3.6, -0.9], [3.6, -1.4], [0, -0.6]];
    for (const sd of [-1, 1]) {
      parts.push(P.transform(P.prism(wing.map(([x, z]) => [x * sd, z]), -0.04, 0.04, W), { rx: Math.PI / 2, t: [0, -0.15, 0] }));
      const r = kind === 'a350' ? 0.24 : 0.17; // deux gros moteurs pour l'A350
      for (const x of kind === 'a380' ? [1.2, 2.4] : [1.3]) parts.push(P.transform(P.cyl(0, 0, r, r - 0.02, -0.55, 0.4, G, 8), { rx: Math.PI / 2, t: [x * sd, -0.38, 0.4 - x * 0.45] }));
      parts.push(P.transform(P.prism([[0, -2.9], [1.3 * sd, -3.6], [1.3 * sd, -3.8], [0, -3.5]], -0.03, 0.03, W), { rx: Math.PI / 2, t: [0, 0.15, 0] })); // empennage
    }
    const fin = kind === 'beluga' ? 1.75 : 1.25;
    parts.push(P.transform(P.prism([[-2.6, 0.2], [-3.7, fin], [-3.95, fin], [-3.6, 0.2]], -0.03, 0.03, W), { ry: -Math.PI / 2 })); // dérive, à l'arrière
    return P.merge(...parts);
  }

  // Arbre d'alignement : tronc, trois charpentières, houppier en six touffes de trois verts (o.s : échelle, o.seed).
  function arbre(o = {}) {
    const s = o.s || 1, r = (k) => SX.hash((o.seed || 0) * 7.3 + k * 1.9), BARK = '#6b4f3a', G = ['#4a7a3a', '#5d8a4a', '#729e58'];
    const parts = [P.cyl(0, 0, 0.17 * s, 0.11 * s, 0, 2.7 * s, BARK, 6)];
    [[-0.6, 0.2], [0.55, -0.3], [0.1, 0.7]].forEach(([rz, rx]) => parts.push(P.transform(P.cyl(0, 0, 0.09 * s, 0.045 * s, 0, 1.5 * s, BARK, 5), { rx, rz, t: [0, 2.5 * s, 0] })));
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + r(k), d = k === 5 ? 0 : 1.0 + 0.3 * r(k + 9);
      parts.push(ell([Math.cos(a) * d * s, (k === 5 ? 5.4 : 4.1 + 0.8 * r(k + 3)) * s, Math.sin(a) * d * s], (1.1 + 0.3 * r(k + 5)) * s, 0.95 * s, (1.1 + 0.3 * r(k + 7)) * s, G[k === 5 ? 2 : k % 3], 5));
    }
    return P.merge(...parts);
  }

  // Vache Prim'Holstein (corps le long de z, tête vers +z) : corps, poitrail, hanches et garrot arrondis, taches noires
  // en relief, pattes à genoux et sabots, pis rose à quatre trayons, queue à touffe, collier et cloche ; tête (turn : sa
  // rotation) avec mufle rose et naseaux, yeux à reflet, tache autour d'un œil, oreilles roses dedans, cornes courbes, toupet.
  function cow(turn = 0) {
    const W = '#f4f2ec', K = '#1d1b1e', PINK = '#f2b8b8', HORN = '#e8dcc0', GOLD = '#d9b44a', HOOF = '#3a2e26';
    const parts = [
      ell([0, 0.95, -0.02], 0.3, 0.3, 0.6, W, 8), ell([0, 0.92, 0.4], 0.27, 0.3, 0.25, W, 7), // corps, poitrail
      ell([0, 1.02, -0.45], 0.28, 0.26, 0.22, W, 7), ell([0, 1.13, 0.28], 0.17, 0.1, 0.2, W, 6), // hanches, garrot
      ell([0, 1.06, 0.62], 0.14, 0.18, 0.17, W, 6), // encolure
    ];
    // taches noires, posées sur la surface (centre un peu en retrait, elles dépassent de quelques centimètres)
    const surf = (sd, y, z) => sd * 0.3 * Math.sqrt(Math.max(0.05, 1 - ((y - 0.95) / 0.3) ** 2 - ((z + 0.02) / 0.6) ** 2));
    for (const [sd, y, z, ry, rz] of [[1, 1.0, -0.2, 0.16, 0.22], [1, 0.86, 0.28, 0.11, 0.13], [-1, 1.04, 0.05, 0.15, 0.25], [-1, 0.84, -0.38, 0.1, 0.14], [1, 1.08, -0.5, 0.1, 0.1]])
      parts.push(ell([surf(sd, y, z) - sd * 0.06, y, z], 0.085, ry, rz, K, 4));
    parts.push(ell([0.04, 1.2, -0.28], 0.14, 0.07, 0.17, K, 5)); // tache sur le dos
    for (const [x, z] of [[-0.17, -0.42], [0.17, -0.42], [-0.17, 0.4], [0.17, 0.4]]) parts.push(
      P.cyl(x, z, 0.08, 0.055, 0.42, 0.85, W, 5), ell([x, 0.42, z], 0.06, 0.05, 0.06, W, 4), // cuisse, genou
      P.cyl(x, z, 0.048, 0.044, 0.08, 0.42, W, 5), P.cyl(x, z, 0.058, 0.052, 0, 0.09, HOOF, 5)); // canon, sabot
    parts.push(ell([0, 0.6, -0.3], 0.13, 0.09, 0.13, PINK, 6)); // pis
    for (const [x, z] of [[-0.05, -0.35], [0.05, -0.35], [-0.05, -0.25], [0.05, -0.25]]) parts.push(P.cyl(x, z, 0.016, 0.012, 0.49, 0.55, PINK, 4));
    parts.push(P.transform(P.cyl(0, 0, 0.022, 0.014, -0.5, 0, W, 5), { rx: 0.15, t: [0, 1.12, -0.64] }), ell([0, 0.58, -0.72], 0.045, 0.1, 0.045, K, 6)); // queue, touffe
    parts.push(P.transform(P.cyl(0, 0, 0.165, 0.165, -0.025, 0.025, '#8a3a22', 10), { rx: 1.0, t: [0, 0.98, 0.66] }), // collier
      P.cyl(0, 0.79, 0.028, 0.06, 0.74, 0.86, GOLD, 6), ell([0, 0.73, 0.79], 0.018, 0.018, 0.018, HOOF, 4)); // cloche, battant
    const head = [
      ell([0, 0.05, 0.12], 0.13, 0.14, 0.17, W, 7), ell([0.085, 0.09, 0.17], 0.065, 0.075, 0.09, K, 6), // crâne, tache à l'œil
      ell([0, -0.06, 0.3], 0.12, 0.09, 0.095, PINK, 6), // mufle
      ell([-0.045, -0.04, 0.388], 0.02, 0.026, 0.012, K, 4), ell([0.045, -0.04, 0.388], 0.02, 0.026, 0.012, K, 4), // naseaux
      P.box([-0.05, -0.125, 0.33], [0.05, -0.115, 0.37], '#b07a7a'), // bouche (sourire)
      ell([0, 0.19, 0.14], 0.06, 0.04, 0.06, W, 5), // toupet
    ];
    for (const s of [-1, 1]) {
      head.push(ell([s * 0.105, 0.1, 0.225], 0.036, 0.036, 0.03, '#ffffff', 5), ell([s * 0.118, 0.1, 0.248], 0.02, 0.023, 0.014, K, 5)); // œil, pupille
      head.push(P.box([s * 0.122 - 0.005, 0.11, 0.26], [s * 0.122 + 0.005, 0.12, 0.264], '#ffffff')); // reflet
      head.push(ell([s * 0.2, 0.12, 0.06], 0.09, 0.038, 0.05, W, 6), ell([s * 0.215, 0.12, 0.086], 0.06, 0.024, 0.018, PINK, 4)); // oreille
      head.push(P.transform(P.cyl(0, 0, 0.028, 0.018, 0, 0.12, HORN, 5), { rz: -s * 1.0, t: [s * 0.08, 0.17, 0.08] }), // corne
        P.transform(P.cyl(0, 0, 0.018, 0.006, 0, 0.07, HORN, 4), { rz: -s * 0.15, t: [s * 0.18, 0.235, 0.08] }));
    }
    parts.push(P.transform(P.merge(...head), { ry: turn, t: [0, 1.15, 0.72] }));
    return P.merge(...parts);
  }

  // Immeuble parisien vu d'en haut, pour le survol des toits (façade sur la rue en z = d, murs mitoyens) :
  // 4 ou 5 étages, corniche, balcons filants (2e et 5e), et un comble de forme variée — mansarde en zinc à lucarnes
  // (le plus fréquent), pavillon en pyramide, attique en retrait, ou mansarde coiffée d'un dôme d'angle à lanternon —,
  // souches de cheminée en brique à mitrons. Les fenêtres de façade sont dessinées en 2D par la scène (repère rendu).
  function toitParisien(w, d, o = {}) {
    const seed = o.seed || 0, lit = o.lit || 0, r = (k) => SX.hash(seed * 9.13 + k * 1.7);
    const STONE = '#e4d9c3', ZINC = '#7f8b98', ZINC_T = '#6d7885', BRICK = '#b07a5e', MITRON = '#c8673d', DARK = '#3d4650', LIT = '#ffcf7a';
    const u = r(1), kind = u < 0.55 ? 'mansarde' : u < 0.75 ? 'pavillon' : u < 0.9 ? 'attique' : 'dome';
    const floors = r(2) < 0.7 ? 5 : 4, H = 4.2 + floors * 3.1, bays = Math.max(2, Math.min(6, Math.floor(w / 2.2)));
    const q = (pts, c, e) => ({ verts: pts, faces: [{ i: pts.map((_, k) => k), c, e }] });
    const parts = [P.box([0, 0, 0], [w, H, d], STONE), P.box([-0.2, H - 0.35, -0.1], [w + 0.2, H, d + 0.35], '#d6caaf')];
    for (const fl of [2, floors]) { const y = 4.2 + (fl - 1) * 3.1; parts.push(q([[0, y, d], [w, y, d], [w, y, d + 0.45], [0, y, d + 0.45]], '#cfc3ab'), q([[0, y, d + 0.42], [w, y, d + 0.42], [w, y + 0.9, d + 0.42], [0, y + 0.9, d + 0.42]], '#24262a')); }
    const frustum = (ins, Y, cBase, cTop) => ({ verts: [[0, H, 0], [w, H, 0], [w, H, d], [0, H, d], [ins, Y, ins], [w - ins, Y, ins], [w - ins, Y, d - ins], [ins, Y, d - ins], [w / 2, H + 0.5, d / 2]],
      faces: [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].map((i) => ({ i, c: cBase, ci: 8 })).concat([{ i: [4, 5, 6, 7], c: cTop, ci: 8 }]) });
    let roofY = H + 3.2, slopeZ = (y) => d - (y - H) * 0.32; // profondeur de la pente avant à la hauteur y
    if (kind === 'pavillon') { const ins = Math.min(w, d) / 2 - 0.6; parts.push(frustum(ins, H + 5, ZINC, ZINC_T)); roofY = H + 5; slopeZ = (y) => d - (y - H) * ins / 5; }
    else if (kind === 'attique') { parts.push(P.box([0.9, H, 0.9], [w - 0.9, H + 2.9, d - 0.9], STONE), P.box([0.7, H + 2.9, 0.7], [w - 0.7, H + 3.1, d - 0.7], ZINC_T)); roofY = H + 3.1; }
    else parts.push(frustum(1.1, H + 3.2, ZINC, ZINC_T));
    // lucarnes à fronton (ou fenêtres de l'attique)
    const nl = Math.max(1, Math.min(kind === 'dome' ? 2 : 3, Math.floor(w / 3.4)));
    for (let k = 0; k < nl; k++) {
      const c = (k + 0.5) * w / nl, on = r(10 + k) < lit, win = on ? LIT : DARK;
      if (kind === 'attique') { parts.push(q([[c - 0.4, H + 0.6, d - 0.88], [c + 0.4, H + 0.6, d - 0.88], [c + 0.4, H + 2.2, d - 0.88], [c - 0.4, H + 2.2, d - 0.88]], win, on)); continue; }
      const z = slopeZ(H + 1.0);
      parts.push(P.prism([[c - 0.5, H + 0.2], [c + 0.5, H + 0.2], [c + 0.5, H + 1.8], [c + 0.62, H + 1.8], [c, H + 2.4], [c - 0.62, H + 1.8], [c - 0.5, H + 1.8]], z - 0.6, z + 0.25, STONE)); // lucarne à fronton
      parts.push(q([[c - 0.32, H + 0.4, z + 0.27], [c + 0.32, H + 0.4, z + 0.27], [c + 0.32, H + 1.55, z + 0.27], [c - 0.32, H + 1.55, z + 0.27]], win, on));
    }
    // dôme d'angle à lanternon
    if (kind === 'dome') { const cx = w - 2.2, cz = d - 2.2; parts.push(P.cyl(cx, cz, 1.9, 1.9, H, H + 1.2, STONE, 6), ell([cx, H + 1.2, cz], 1.9, 2.4, 1.9, '#5a6470', 6), P.cyl(cx, cz, 0.35, 0.3, H + 3.5, H + 4.3, '#d6caaf', 4)); }
    // souches de cheminée en brique, mitrons en terre cuite
    const ns = kind === 'dome' || r(3) < 0.35 ? 0 : r(3) < 0.85 || nl > 2 ? 1 : 2;
    for (let k = 0; k < ns; k++) {
      const x = w * (0.2 + 0.6 * r(20 + k)), z = d * 0.5, n = 2 + Math.floor(r(30 + k) * 2), half = n * 0.22;
      parts.push(P.box([x - half, roofY - 0.4, z - 0.32], [x + half, roofY + 1.22, z + 0.32], BRICK));
      for (let m = 0; m < n; m++) parts.push(P.cyl(x - half + 0.22 + m * 0.44, z, 0.11, 0.09, roofY + 1.22, roofY + 1.6, MITRON, 4));
    }
    return { kind, mesh: P.merge(...parts), H, floors, bays, lit };
  }

  // Professeur de maths (personnage inventé) : costume sombre trois-pièces, chemise blanche, grande lavallière
  // bordeaux, broche dorée au revers, cheveux mi-longs ondulés. Face à +z ; geste ∈ [0, 1] lève le bras droit (la craie).
  function prof(geste = 0) {
    const SUIT = '#26304a', SKIN_P = '#e8c4a0', HAIR_P = '#6b5a4a', parts = [];
    for (const s of [-1, 1]) parts.push(ecyl(s * 0.09, 0, 0.07, 0.065, 0.06, 0.9, SUIT, 1, 1, 6), P.box([s * 0.09 - 0.06, 0, -0.05], [s * 0.09 + 0.06, 0.06, 0.13], '#1a1418')); // jambes, chaussures
    parts.push(ecyl(0, 0, 0.17, 0.2, 0.88, 1.42, SUIT, 1, 0.7, 8)); // veste
    parts.push(P.prism([[-0.07, 1.42], [0.07, 1.42], [0, 1.12]], 0.135, 0.15, '#f4f2ec')); // plastron de chemise
    parts.push(P.transform(P.prism([[0, 0], [0.11, 0.06], [0.11, -0.06]], -0.025, 0.025, '#8a1f3a'), { ry: Math.PI / 2, t: [0, 1.38, 0.16] })); // lavallière : deux ailes et un nœud
    parts.push(P.transform(P.prism([[0, 0], [0.11, 0.06], [0.11, -0.06]], -0.025, 0.025, '#8a1f3a'), { ry: -Math.PI / 2, t: [0, 1.38, 0.16] }));
    parts.push(ell([0, 1.38, 0.175], 0.03, 0.03, 0.02, '#6e1830', 6), P.box([-0.02, 1.22, 0.16], [0.02, 1.36, 0.17], '#8a1f3a'));
    parts.push(ell([0.1, 1.3, 0.165], 0.03, 0.03, 0.012, '#ffd34e', 6)); // broche dorée au revers
    for (const s of [-1, 1]) {
      const raised = s > 0 ? geste : 0;
      const arm = P.merge(ecyl(0, 0, 0.05, 0.055, -0.5, 0, SUIT, 1, 1, 6), ell([0, -0.55, 0], 0.04, 0.05, 0.04, SKIN_P, 6));
      parts.push(P.transform(arm, { rx: -raised * 2.2, rz: s * (0.12 + raised * 0.3), t: [s * 0.22, 1.4, 0] }));
    }
    parts.push(ecyl(0, 0, 0.045, 0.045, 1.42, 1.5, SKIN_P, 1, 1, 6)); // cou
    parts.push(ell([0, 1.6, 0.01], 0.09, 0.11, 0.1, SKIN_P, 8)); // tête
    parts.push(ell([0, 1.66, -0.02], 0.12, 0.09, 0.11, HAIR_P, 8)); // cheveux mi-longs, ondulés, jusqu'aux mâchoires
    for (const s of [-1, 1]) parts.push(ell([s * 0.1, 1.55, -0.02], 0.045, 0.1, 0.08, HAIR_P, 6));
    parts.push(ell([0, 1.56, -0.08], 0.1, 0.11, 0.05, HAIR_P, 6));
    return P.merge(...parts);
  }

  // Mouton (0,8 m, tête vers +z) : toison en boules de laine, tête et pattes noires, oreilles tombantes ; o.walk : phase.
  function sheep(o = {}) {
    const W = '#f1ece0', W2 = '#e2dccd', K = '#26221f', parts = [];
    [[0, 0.58, 0, 0.26], [0, 0.62, 0.2, 0.2], [0, 0.62, -0.2, 0.21], [0.13, 0.55, 0, 0.17], [-0.13, 0.55, 0, 0.17], [0, 0.75, 0, 0.17]]
      .forEach(([x, y, z, r], k) => parts.push(P.sphere([x, y, z], r, k % 2 ? W2 : W, 6)));
    parts.push(ell([0, 0.66, 0.36], 0.08, 0.1, 0.11, K, 6), P.sphere([0, 0.76, 0.32], 0.08, W, 5)); // tête, toupet
    for (const sd of [-1, 1]) parts.push(P.transform(P.box([0, -0.02, -0.03], [0.11, 0.02, 0.03], K), { rz: -0.5, t: [sd * 0.07, 0.7, 0.33], ry: sd < 0 ? Math.PI : 0 }));
    parts.push(P.box([-0.045, 0.68, 0.44], [-0.02, 0.7, 0.45], '#f4f2ec'), P.box([0.02, 0.68, 0.44], [0.045, 0.7, 0.45], '#f4f2ec')); // yeux
    [[-0.1, 0.17, 0], [0.1, 0.17, Math.PI], [-0.1, -0.17, Math.PI], [0.1, -0.17, 0]].forEach(([x, z, ph]) => {
      const leg = ecyl(x, z, 0.03, 0.025, 0, 0.42, K, 1, 1, 5);
      parts.push(o.walk === undefined ? leg : P.transform(leg, { rx: Math.sin(o.walk + ph) * 0.45, pivot: [x, 0.42, z] }));
    });
    return P.merge(...parts);
  }

  // Serpent (1,2 m, tête vers +z) : anneaux qui ondulent (o.wave : phase), tête relevée, langue fourchue.
  function snake(o = {}) {
    const c = o.c || '#5f8f3a', c2 = o.c2 || '#d8c45a', n = 12, parts = [], ph = o.wave || 0;
    for (let k = 0; k < n; k++) {
      const z = -0.6 + k * 0.1, x = Math.sin(k * 0.7 - ph) * 0.12 * (1 - k / n * 0.6), r = 0.03 + 0.025 * Math.sin(Math.PI * (k + 1) / (n + 1));
      parts.push(P.sphere([x, r, z], r, k % 3 ? c : c2, 4));
    }
    parts.push(ell([0, 0.16, 0.56], 0.05, 0.035, 0.07, c, 6), P.box([-0.005, 0.15, 0.24], [0.005, 0.18, 0.56], c)); // tête relevée, cou
    parts.push(P.box([-0.03, 0.18, 0.59], [-0.012, 0.195, 0.605], '#1d1b1e'), P.box([0.012, 0.18, 0.59], [0.03, 0.195, 0.605], '#1d1b1e'));
    parts.push(P.box([-0.004, 0.15, 0.62], [0.004, 0.155, 0.68 + 0.03 * Math.max(0, Math.sin(ph * 3))], '#d23a3a')); // langue
    return P.merge(...parts);
  }

  // Hibou (0,4 m, face vers +z) : corps, disque facial clair, grands yeux jaunes, aigrettes, ailes (o.flap : battement, 0 = repliées).
  function owl(o = {}) {
    const B = '#8a6440', L = '#d9bf94', flap = o.flap || 0, parts = [
      ell([0, 0.2, 0], 0.13, 0.18, 0.12, B, 7), ell([0, 0.18, 0.07], 0.09, 0.12, 0.06, L, 6), // corps, ventre
      ell([0, 0.4, 0.01], 0.12, 0.1, 0.1, B, 7), ell([0, 0.4, 0.07], 0.1, 0.08, 0.04, L, 6), // tête, disque facial
      P.prism([[-0.012, 0], [0.012, 0], [0, -0.04]], 0.1, 0.13, '#3a2e26'), // bec (translaté plus bas)
    ];
    parts[4] = P.transform(parts[4], { t: [0, 0.39, 0] });
    for (const sd of [-1, 1]) {
      parts.push(P.sphere([sd * 0.045, 0.415, 0.1], 0.03, '#ffcf3a', 6), P.box([sd * 0.045 - 0.012, 0.405, 0.125], [sd * 0.045 + 0.012, 0.425, 0.13], '#141414')); // yeux
      parts.push(tri(sd * 0.11 - 0.025, sd * 0.11 + 0.025, 0.47, sd * 0.13, 0.54, 0, 0.03, B)); // aigrettes
      parts.push(P.transform(P.box([0, -0.12, -0.05], [0.04, 0.12, 0.08], '#6f4f30'), { rz: sd * (0.15 + flap * 1.3), t: [sd * 0.12, 0.26, 0], ry: sd < 0 ? Math.PI : 0 })); // ailes
      parts.push(P.box([sd * 0.05 - 0.02, 0, 0.02], [sd * 0.05 + 0.02, 0.03, 0.07], '#d9b44a')); // pattes
    }
    return P.merge(...parts);
  }

  // Coupé sportif à moteur arrière (silhouette de 911 : capot plongeant, phares ronds sur les ailes, pavillon fuyant
  // jusqu'au pare-chocs, feux arrière en bandeau, aileron), sans logo ni marque. Avance vers +z ; 4,5 m de long.
  function coupe(o = {}) {
    const C = o.color || '#b8262b', K = '#1b1d22', GL = '#26313b', parts = [], rot = o.wheel || 0;
    const side = (pts, x0, x1, c) => P.transform(P.prism(pts.map(([z, y]) => [-z, y]), x0, x1, c), { ry: Math.PI / 2 });
    parts.push(side([[2.25, 0.3], [-2.25, 0.3], [-2.32, 0.58], [-2.2, 0.84], [-1.5, 0.92], [1.6, 0.86], [2.2, 0.72], [2.32, 0.5]], -0.88, 0.88, C)); // caisse
    parts.push(side([[0.75, 0.9], [-1.55, 0.92], [-0.9, 1.22], [-0.2, 1.3], [0.32, 1.26]], -0.68, 0.68, C)); // pavillon fuyant
    for (const sd of [-1, 1]) {
      const x = sd * 0.69, q = (pts, c, dx = 0) => ({ verts: pts.map(([z, y]) => [x + sd * dx, y, z]), faces: [{ i: [0, 1, 2, 3], c }] });
      parts.push(q([[0.68, 0.95], [0.3, 1.22], [-0.3, 1.25], [-1.15, 0.97]], GL, 0.005)); // vitre latérale
      parts.push(M_ell([sd * 0.62, 0.8, 1.95], 0.17, 0.13, 0.2, C), M_ell([sd * 0.66, 0.8, 2.08], 0.1, 0.1, 0.06, '#fff6d0', true)); // aile et phare rond
      parts.push(M_ell([sd * 0.74, 0.74, -1.45], 0.2, 0.2, 0.55, C)); // aile arrière élargie
      for (const z of [1.45, -1.45]) {
        parts.push(P.transform(P.cyl(0, 0, 0.33, 0.33, -0.12, 0.12, K, 10), { rz: Math.PI / 2, t: [sd * 0.8, 0.33, z] }));
        parts.push(P.transform(P.cyl(0, 0, 0.2, 0.2, -0.125, 0.125, '#c9ced6', 6), { rz: Math.PI / 2, rx: rot, t: [sd * 0.8, 0.33, z] }));
      }
    }
    parts.push({ verts: [[-0.62, 0.92, 0.74], [0.62, 0.92, 0.74], [0.6, 1.25, 0.33], [-0.6, 1.25, 0.33]], faces: [{ i: [0, 1, 2, 3], c: GL }] }); // pare-brise
    parts.push({ verts: [[-0.55, 1.2, -0.95], [0.55, 1.2, -0.95], [0.6, 0.97, -1.5], [-0.6, 0.97, -1.5]], faces: [{ i: [0, 1, 2, 3], c: GL }] }); // lunette
    parts.push(P.box([-0.86, 0.66, -2.34], [0.86, 0.74, -2.3], '#d0242a', { e: true }), P.box([-0.6, 0.93, -2.05], [0.6, 0.98, -1.75], K)); // feux en bandeau, aileron
    parts.push(P.box([-0.9, 0.28, -2.36], [0.9, 0.42, 2.36], K)); // bas de caisse et pare-chocs
    return P.merge(...parts);
  }
  const M_ell = (c, rx, ry, rz, col, e) => { const m = ell(c, rx, ry, rz, col, 6); if (e) m.faces.forEach((f) => { f.e = true; }); return m; };

  SX.M = { coupe, sheep, snake, owl, prof, arbre, catPalette, sixtine, cat, nash, person, ecyl, ell, tri, tiles, haussmann, djCat, mixer, drums, guitar, dna, molecule, bike, plane, cow, toitParisien };
})(globalThis.SX);
