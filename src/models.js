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
    const up = (m) => P.transform(m, { t: [0, dy, 0] });
    for (const side of [-1, 1]) { // jambes : jean large, baskets
      const lx = side * 0.085;
      const leg = P.merge(
        ecyl(lx, 0, 0.075, 0.085, 0.42, 0.86, C.pant), ecyl(lx, 0, 0.085, 0.075, 0.06, 0.43, C.pant),
        P.box([lx - 0.05, 0, -0.06], [lx + 0.05, 0.07, 0.12], C.shoe));
      const rx = o.sit ? -1.5 : o.pedal !== undefined ? -1.1 + Math.sin(o.pedal + (side > 0 ? 0 : Math.PI)) * 0.4 : sw * side;
      parts.push(P.transform(leg, { rx, pivot: [0, 0.86, 0], t: [0, dy, 0] }));
    }
    parts.push(up(ecyl(0, 0, 0.16, 0.15, 0.84, 0.98, C.pant, 1.05, 0.7))); // bassin
    parts.push(up(ecyl(0, 0, 0.14, 0.18, 0.98, 1.32, C.top, 1.05, 0.62))); // buste
    parts.push(up(ecyl(0, 0, 0.18, 0.11, 1.32, 1.4, C.top, 0.95, 0.6))); // épaules arrondies
    for (const side of [-1, 1]) { // bras et mains
      const ax = side * 0.2, glove = side > 0 && C.glove;
      const arm = P.merge(
        ecyl(ax, 0, 0.045, 0.05, 1.1, 1.38, C.top), ecyl(ax, 0, 0.038, 0.045, 0.86, 1.1, C.top),
        ell([ax, 0.82, 0], 0.035, 0.05, 0.03, glove || SKIN, 6));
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
    if (o.beast) head.push(P.box([-0.098, 1.585, -0.06], [0.098, 1.62, 0.1], '#c0392b')); // bandeau de bête à concours
    parts.push(up(P.transform(P.merge(...head), { rx: bow, pivot: [0, 1.4, 0] })));
    if (o.holdShirt) { // t-shirt d'intégration tenu devant elle
      parts.push(up(P.box([-0.16, 0.95, 0.15], [0.16, 1.3, 0.165], '#121014')));
      ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff'].forEach((c, k) => parts.push(up(P.box([-0.1 + k * 0.05, 1.16, 0.166], [-0.07 + k * 0.05, 1.2, 0.17], c))));
    }
    return P.merge(...parts);
  }

  // Chatte assise (0,3 m), couleurs de SX.catPal ; o.tail : phase du bout de queue.
  function cat(who, o = {}) {
    const p = SX.catPal[who], tail = o.tail || 0;
    return P.merge(
      ell([0, 0.1, -0.02], 0.085, 0.1, 0.1, p.c), // corps
      ell([0, 0.12, 0.05], 0.055, 0.075, 0.04, p.w, 6), // poitrail
      ell([0, 0.24, 0.04], 0.07, 0.062, 0.065, p.c), // tête
      tri(-0.075, -0.02, 0.27, -0.06, 0.33, 0.02, 0.035, p.k), tri(0.02, 0.075, 0.27, 0.06, 0.33, 0.02, 0.035, p.k), // oreilles
      P.box([-0.04, 0.245, 0.095], [-0.018, 0.262, 0.105], p.E), P.box([0.018, 0.245, 0.095], [0.04, 0.262, 0.105], p.E), // yeux
      P.box([-0.008, 0.225, 0.1], [0.008, 0.235, 0.11], p.p), // nez
      P.box([-0.03, 0.29, 0.0], [-0.012, 0.3, 0.06], p.t), P.box([0.012, 0.29, 0.0], [0.03, 0.3, 0.06], p.t), // rayures du front
      P.transform(P.cyl(0, 0, 0.018, 0.012, 0, 0.18, p.t, 6), { rx: 1.45 + Math.sin(tail) * 0.15, ry: 0.5, t: [0.05, 0.02, -0.1] })); // queue au sol
  }

  // Nash, berger fauve, museau noir, collier rouge ; o.run : phase de course, o.wag : phase de la queue.
  function nash(o = {}) {
    const C = '#c9a16b', K = '#1e1a18', R = '#d23a3a', run = o.run, parts = [
      ell([0, 0.45, 0], 0.12, 0.13, 0.3, C), // corps
      ell([0, 0.58, 0.24], 0.07, 0.1, 0.08, C, 6), // cou
      ell([0, 0.64, 0.33], 0.08, 0.075, 0.09, C), // tête
      ell([0, 0.61, 0.43], 0.04, 0.035, 0.06, K, 6), // museau noir
      tri(-0.07, -0.02, 0.68, -0.055, 0.745, 0.3, 0.32, K), tri(0.02, 0.07, 0.68, 0.055, 0.745, 0.3, 0.32, K), // oreilles dressées
      ecyl(0, 0.27, 0.075, 0.075, 0.52, 0.55, R), // collier
      P.box([-0.045, 0.655, 0.41], [-0.025, 0.67, 0.42], '#4a2c12'), P.box([0.025, 0.655, 0.41], [0.045, 0.67, 0.42], '#4a2c12'), // yeux
      P.transform(P.cyl(0, 0, 0.025, 0.015, 0, 0.28, C, 6), { rx: -0.6, ry: Math.sin(o.wag || 0) * 0.6, t: [0, 0.5, -0.28] }), // queue
    ];
    [[-0.07, 0.2, 0], [0.07, 0.2, Math.PI], [-0.07, -0.2, Math.PI], [0.07, -0.2, 0]].forEach(([x, z, ph]) => {
      const leg = ecyl(x, z, 0.035, 0.03, 0, 0.36, C, 1, 1, 6);
      parts.push(run === undefined ? leg : P.transform(leg, { rx: Math.sin(run + ph) * 0.5, pivot: [x, 0.36, z] }));
    });
    return P.merge(...parts);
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
    else parts.push(ecyl(0, 0, 0.13, 0.15, 0, hip, low, 1, 0.7, 6));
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

  SX.M = { sixtine, cat, nash, person, ecyl, ell, tri, tiles };
})(globalThis.SX);
