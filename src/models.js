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

  // Tête de Sixtine : crâne modelé (front, pommettes, mâchoire, menton), yeux en amande, nez, bouche souriante,
  // joues rosées, oreilles, cheveux châtain foncé en mèches, longs dans le dos et devant les épaules.
  // Tri du peintre : chaque détail du visage est un polygone plat posé sur une facette du crâne, avec le même
  // centre (moyenne des sommets) et décalé vers l'extérieur ; il est donc toujours dessiné après sa facette.
  const FACE = { crease: '#e3b4a0', blush: '#eeada0', white: '#fbf8f3', iris: '#6e4b2a', pupil: '#1b110d', shine: '#fffdf6',
    lash: '#22150e', brow: '#4a2c1e', lip: '#c96f78', mouth: '#7c2f3a', nostril: '#a86a5e', ear: '#ecc2ad' };
  const HAIR3 = '#472a1b';
  // Profil du crâne, de haut en bas : [y, demi-largeur, profondeur avant, profondeur arrière, avancée].
  const CRANE = [[1.62, 0.05, 0.046, 0.058, 0], [1.592, 0.074, 0.074, 0.087, 0], [1.572, 0.079, 0.086, 0.093, 0], [1.552, 0.081, 0.083, 0.093, 0],
    [1.528, 0.081, 0.081, 0.09, 0], [1.508, 0.079, 0.086, 0.084, 0.002], [1.49, 0.071, 0.09, 0.074, 0.004], [1.462, 0.056, 0.087, 0.058, 0.006],
    [1.444, 0.032, 0.082, 0.042, 0.008]];
  // Méridiens en degrés (0 = face, vers +x) : facettes fines sur le visage. Colonne 0 : œil gauche, 13 : milieu.
  const LONG = [10, 34, 55, 78, 100, 130, 160, 200, 230, 260, 282, 305, 326, 350];
  const TC = [0, 1.535, 0.005]; // centre de la tête
  const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  // Point du crâne au méridien th (degrés) et à la hauteur y ; k > 1 : coque écartée du centre (cheveux).
  function crane(th, y, k = 1) {
    let j = 0; while (j < CRANE.length - 2 && y < CRANE[j + 1][0]) j++;
    const a = CRANE[j], b = CRANE[j + 1], u = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0])));
    const [w, df, db, zc] = [1, 2, 3, 4].map((i) => a[i] + (b[i] - a[i]) * u);
    const r = th * Math.PI / 180, s = Math.sin(r), c = Math.cos(r);
    const p = [w * pw(s, 0.85), y, TC[2] + zc + (c >= 0 ? df : db) * pw(c, 0.85)];
    return [p[0] * k, TC[1] + (p[1] - TC[1]) * k, TC[2] + (p[2] - TC[2]) * k];
  }
  const VT = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    mean: (q) => [0, 1, 2].map((k) => q.reduce((s, p) => s + p[k], 0) / q.length),
  };
  // Ramène la moyenne des sommets d'un polygone 2D vers l'origine en doublant des sommets (forme inchangée).
  // Les trois premiers sommets restent distincts : le moteur en tire la normale.
  function centrer(pts) {
    pts = pts.map((p) => p.slice());
    for (let it = 0; it < 40; it++) {
      const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n, now = Math.hypot(mx, my);
      if (now < 1e-4) break;
      let best = -1, bv = now;
      for (let i = 2; i < n; i++) { const v = Math.hypot((mx * n + pts[i][0]) / (n + 1), (my * n + pts[i][1]) / (n + 1)); if (v < bv) { bv = v; best = i; } }
      if (best < 0) break;
      pts.splice(best + 1, 0, pts[best].slice());
    }
    return pts;
  }

  // o : options de sixtine (beast, lod) ; rx : inclinaison de la tête (pivot au cou) ; bete : niveau de bête à concours.
  // Les mèches qui pendent sous la tête restent verticales.
  function teteSixtine(o, rx, bete) {
    const rot = (p) => P.transform({ verts: [p], faces: [] }, { rx, pivot: [0, 1.4, 0] }).verts[0];
    const hc = rot(TC);
    const m = { verts: [TC.slice()], faces: [] }; // sommet 0 : centre de la tête, pour éliminer les faces cachées
    const add = (pts, c, ci = 0) => { const off = m.verts.length; m.verts.push(...pts); m.faces.push({ i: pts.map((_, k) => off + k), c, ci }); };
    const nL = LONG.length, Y = CRANE.map((r) => r[0]);
    const g = Y.map((y) => LONG.map((th) => crane(th, y)));
    const cell = (i, j) => [g[j][i], g[j][(i + 1) % nL], g[j + 1][(i + 1) % nL], g[j + 1][i]];
    // Cheveux : rangée où s'arrête la coque, par colonne (front dégagé, tempes, nuque).
    const HB = [1, 2, 3, 3, 6, 8, 8, 8, 6, 3, 3, 2, 1, 1];
    const lod = !!o.lod;
    // crâne : les facettes entièrement sous la coque de cheveux sont omises
    for (let i = 0; i < nL; i++) for (let j = Math.max(0, HB[i] - 1); j + 1 < Y.length; j++) add(cell(i, j), SKIN);
    for (let i = 0; i < nL; i++) add([g[Y.length - 1][i], g[Y.length - 1][(i + 1) % nL], [0, 1.433, 0.045]], SKIN); // sous le menton
    // détails posés sur une facette q : formes 2D [points, couleur, décalage], x vers l'extérieur (miroir mx)
    const decal = (q, shapes, mx = 1) => {
      const c = VT.mean(q);
      let n = VT.norm(VT.cross(VT.sub(q[2], q[0]), VT.sub(q[q.length - 1], q[1 % q.length])));
      if (VT.dot(n, VT.sub(c, TC)) < 0) n = n.map((v) => -v);
      const t = VT.norm(VT.add([1, 0, 0], n, -n[0])), u = VT.cross(n, t);
      for (const [pts, col, off] of shapes) add(centrer(pts).map(([x, y]) => VT.add(VT.add(VT.add(c, t, x * mx), u, y), n, off)), col);
    };
    const ring = (r, k, y0 = 0) => Array.from({ length: k }, (_, a) => [r * Math.cos(a / k * 2 * Math.PI + 0.3), y0 + r * Math.sin(a / k * 2 * Math.PI + 0.3)]);
    const almond = [[-0.013, 0], [-0.0085, 0.0042], [-0.002, 0.006], [0.005, 0.0058], [0.0115, 0.0032], [0.0145, 0.0008], [0.0105, -0.0025], [0.004, -0.0042], [-0.003, -0.0042], [-0.009, -0.0025]];
    // trait de cils : contour extérieur (épais en haut, petite virgule au coin externe), puis l'amande à rebours (trou)
    const lash = [[-0.0138, 0], [-0.009, 0.0053], [-0.002, 0.0074], [0.005, 0.0072], [0.0122, 0.0048], [0.0182, 0.0032], [0.015, 0.0004], [0.0108, -0.0029], [0.004, -0.0047], [-0.003, -0.0047], [-0.0093, -0.0029], [-0.0138, 0],
      [-0.013, 0], [-0.009, -0.0025], [-0.003, -0.0042], [0.004, -0.0042], [0.0105, -0.0025], [0.0145, 0.0008], [0.0115, 0.0025], [0.005, 0.005], [-0.002, 0.0052], [-0.0085, 0.0034]];
    const socket = [[-0.015, 0], [-0.01, 0.0085], [0.004, 0.0105], [0.0155, 0.006], [0.017, 0.0005], [0.012, -0.005], [0, -0.0065], [-0.011, -0.0045]];
    const brow = [[-0.0145, -0.0012], [-0.0145, 0.0022], [-0.006, 0.004], [0.004, 0.0052], [0.012, 0.0032], [0.0175, -0.0006], [0.0115, 0.0012], [0.004, 0.0028], [-0.006, 0.0012]];
    for (const [i, mx] of [[0, 1], [12, -1]]) { // yeux : x vers l'extérieur du visage
      if (lod) { decal(cell(i, 3), [[almond, FACE.white, 0.001], [ring(0.0045, 6), FACE.iris, 0.002], [lash, FACE.lash, 0.003]], mx); continue; }
      decal(cell(i, 3), [[socket, FACE.crease, 0.0006], [almond, FACE.white, 0.0012], [ring(0.0045, 8), FACE.iris, 0.002], [ring(0.002, 6), FACE.pupil, 0.0026],
        [[[0.0007, 0.0009], [0.0019, 0.0011], [0.0021, 0.0022], [0.0009, 0.0021]], FACE.shine, 0.0038], [lash, FACE.lash, 0.003]], mx);
      decal(cell(i, 2), [[brow, FACE.brow, 0.0015]], mx);
      decal(cell(i, 4), [[ring(0.0105, 8).map(([x, y]) => [x, y * 0.6]), FACE.blush, 0.0008]], mx); // joues
    }
    // bouche en léger sourire : lèvres, puis la commissure relevée
    const lips = [[-0.0148, 0.0015], [-0.009, 0.004], [-0.0035, 0.0058], [0, 0.0045], [0.0035, 0.0058], [0.009, 0.004], [0.0148, 0.0015],
      [0.011, -0.0025], [0.005, -0.0052], [-0.005, -0.0052], [-0.011, -0.0025]];
    const smile = [[-0.0155, 0.0022], [-0.008, -0.0002], [0, -0.0009], [0.008, -0.0002], [0.0155, 0.0022], [0.008, 0.0006], [0, 0], [-0.008, 0.0006]];
    decal(cell(13, 6), lod ? [[lips, FACE.lip, 0.0012]] : [[lips, FACE.lip, 0.0012], [smile, FACE.mouth, 0.0024]]);
    // nez : arête, bout, ailes et narines
    const zs = (y) => crane(0, y)[2];
    const R = [0, 1.55, zs(1.55) + 0.002], T = [0, 1.504, zs(1.504) + 0.016], Cb = [0, 1.496, zs(1.496) + 0.007];
    const side = (s) => ({ B: [s * 0.005, 1.527, zs(1.527) + 0.005], Ts: [s * 0.0075, 1.501, zs(1.501) + 0.01], W: VT.add(crane(s * 8, 1.497), [0, 0, 0.004]), S: crane(s * 7, 1.524) });
    const L = side(-1), Rt = side(1);
    add([R, Rt.B, T], SKIN); add([R, T, L.B], SKIN);
    for (const q of [L, Rt]) {
      add([R, q.S, q.B], SKIN); add([q.B, q.S, q.W, q.Ts], SKIN); add([q.B, q.Ts, T], SKIN); add([T, q.Ts, Cb], SKIN);
      const nar = [q.Ts, q.W, Cb]; add(nar, SKIN);
      if (!lod) decal(nar, [[ring(0.0022, 6).map(([x, y]) => [x, y * 0.55]), FACE.nostril, 0.0004]]);
    }
    // coque de cheveux, raie sur le côté ; mèches de couleur alternée
    const top = crane(0, 1.637, 1.1);
    const gh = Y.map((y) => LONG.map((th) => crane(th, y, 1.1)));
    for (let i = 0; i < nL; i++) {
      const col = i % 2 ? HAIR3 : HAIR, i2 = (i + 1) % nL;
      add([top, gh[0][i2], gh[0][i]], col);
      for (let j = 0; j < HB[i]; j++) add([gh[j][i], gh[j][i2], gh[j + 1][i2], gh[j + 1][i]], col);
    }
    const parts = [m];
    // oreilles, en partie sous les cheveux
    if (!lod) for (const s of [-1, 1]) parts.push(P.transform(ell([0, 0, 0], 0.008, 0.023, 0.014, FACE.ear, 4), { ry: s * 0.35, t: [s * 0.083, 1.528, -0.006] }));
    parts.push(ecyl(0, -0.005, 0.038, 0.04, 1.38, 1.47, SKIN, 1, 1, lod ? 6 : 8)); // cou
    if (bete) { // bandeau de bête à concours, sans fond ni dessus
      const b = ecyl(0, -0.004, 0.101, 0.098, 1.59, 1.616, '#c0392b', 0.95, 1.07, 10);
      parts.push({ verts: b.verts, faces: b.faces.slice(0, 10) });
    }
    if (bete >= 0.6) for (const s of [-1, 1]) parts.push(P.transform(P.box([-0.018, -0.16, -0.004], [0.018, 0, 0.004], '#c0392b'), { rx: -0.5, rz: s * 0.25, t: [s * 0.03, 1.6, -0.108] })); // rubans du bandeau, dans le dos
    const head = P.transform(P.merge(...parts), { rx, pivot: [0, 1.4, 0] });
    // mèches : section en losange qui s'amincit vers la pointe ; points de la tête (h) inclinés avec elle
    const hair = { verts: [], faces: [] };
    const tube = (path, wid, thick, c) => {
      const n = path.length, rings = [];
      path.forEach((p, k) => {
        const tg = VT.norm(VT.sub(path[Math.min(n - 1, k + 1)], path[Math.max(0, k - 1)]));
        let out = VT.sub(p, [hc[0], Math.min(p[1], hc[1]), hc[2]]);
        out = VT.norm(VT.add(out, tg, -VT.dot(out, tg)));
        const wd = VT.norm(VT.cross(tg, out)), f = k === n - 1 ? 0.15 : 1 - 0.4 * (k / (n - 1)) ** 1.5;
        rings.push([VT.add(p, wd, wid * f), VT.add(p, out, thick * f), VT.add(p, wd, -wid * f), VT.add(p, out, -thick * f * 0.7)]);
      });
      for (let k = 0; k + 1 < n; k++) {
        const off = hair.verts.length;
        hair.verts.push(...rings[k], ...rings[k + 1], VT.mean([path[k], path[k + 1]]));
        for (let a = 0; a < 4; a++) hair.faces.push({ i: [off + a, off + (a + 1) % 4, off + 4 + (a + 1) % 4, off + 4 + a], c: a === 0 && k === 1 ? HAIR2 : c, ci: off + 8 });
      }
    };
    const h = (th, y, k) => rot(crane(th, y, k));
    tube([h(32, 1.632, 1.08), h(8, 1.606, 1.13), h(-22, 1.585, 1.15), h(-52, 1.562, 1.16), h(-76, 1.532, 1.17)], 0.024, 0.009, HAIR); // mèche balayée sur le front
    if (!lod) tube([h(28, 1.632, 1.08), h(52, 1.602, 1.14), h(70, 1.565, 1.16)], 0.016, 0.008, HAIR3);
    for (const s of [-1, 1]) { // mèches qui encadrent le visage et tombent devant les épaules
      tube([h(s * 62, 1.6, 1.12), h(s * 76, 1.54, 1.16), h(s * 82, 1.49, 1.19), [s * 0.088, 1.43, 0.045], [s * 0.102, 1.36, 0.088], [s * 0.104, 1.28, 0.122], [s * 0.098, 1.21, 0.126]], 0.021, 0.016, HAIR);
      if (!lod) tube([h(s * 88, 1.6, 1.12), h(s * 98, 1.53, 1.17), [s * 0.1, 1.44, 0.008], [s * 0.127, 1.35, 0.062], [s * 0.12, 1.2, 0.102]], 0.023, 0.016, HAIR3);
      tube([h(s * 112, 1.59, 1.12), h(s * 120, 1.5, 1.17), [s * 0.103, 1.42, -0.062], [s * 0.137, 1.35, -0.073], [s * 0.14, 1.26, -0.082], [s * 0.128, 1.18, -0.076]], 0.026, 0.016, HAIR);
    }
    for (const th of lod ? [155, 205] : [145, 168, 192, 215]) { // dans le dos, jusqu'au milieu du dos
      const x = crane(th, 1.47, 1.17)[0];
      tube([h(th, 1.6, 1.1), h(th, 1.5, 1.16), [x * 1.1, 1.4, -0.106], [x * 1.3, 1.3, -0.127], [x * 1.25, 1.15, -0.118]], lod ? 0.05 : 0.034, 0.016, th === 168 ? HAIR3 : HAIR);
    }
    return P.merge(head, hair);
  }

  // Sixtine, 1,65 m. o : outfit, walk (phase), sit, pedal (phase), holdShirt.
  function sixtine(o = {}) {
    const C = OUTFITS[o.outfit || 'chemise'], parts = [];
    const conf = o.conf === undefined ? 1 : o.conf, bow = 0.35 * (1 - conf); // prise de confiance : tête basse et petits pas quand conf → 0
    const sw = o.walk !== undefined ? Math.sin(o.walk) * 0.5 * (0.5 + 0.5 * conf) : 0, dy = o.sit ? -0.42 : 0;
    const pose = o.pedal !== undefined ? pedalPose(o.pedal) : null; // à vélo : cinématique inverse, voir pedalPose
    let bob = 0; const up = (m) => P.transform(pose ? P.transform(m, pose.torso) : m, { t: [0, dy + bob, 0] });
    // Marche : la cuisse pivote à la hanche ; le genou se plie quand la jambe revient vers l'avant (phase d'oscillation)
    // et un peu à l'appui ; le corps monte et descend légèrement à chaque pas.
    const walking = o.walk !== undefined && !o.sit && o.pedal === undefined, amp = 0.5 + 0.5 * conf;
    const flex = (side) => (walking ? amp * (1.0 * Math.max(0, -side * Math.cos(o.walk)) + 0.12) : 0);
    bob = walking ? -0.025 * amp * Math.abs(Math.cos(o.walk)) : 0;
    for (const side of [-1, 1]) { // jambes : jean large, baskets
      if (pose) { parts.push(pedalLeg(pose.legs[side > 0 ? 1 : 0], C)); continue; }
      const lx = side * 0.085;
      const thigh = ecyl(lx, 0, 0.075, 0.085, 0.42, 0.86, C.pant);
      const shin = P.merge(ecyl(lx, 0, 0.085, 0.075, 0.06, 0.43, C.pant), P.box([lx - 0.05, 0, -0.06], [lx + 0.05, 0.07, 0.12], C.shoe));
      const leg = P.merge(thigh, walking ? P.transform(shin, { rx: flex(side), pivot: [0, 0.43, 0] }) : shin);
      const rx = o.sit ? -1.5 : sw * side;
      parts.push(P.transform(leg, { rx, pivot: [0, 0.86, 0], t: [0, dy + bob, 0] }));
    }
    parts.push(up(ecyl(0, 0, 0.16, 0.15, 0.84, 0.98, C.pant, 1.05, 0.7))); // bassin
    parts.push(up(ecyl(0, 0, 0.14, 0.18, 0.98, 1.32, C.top, 1.05, 0.62))); // buste
    parts.push(up(ecyl(0, 0, 0.18, 0.11, 1.32, 1.4, C.top, 0.95, 0.6))); // épaules arrondies
    const bete = o.beast === true ? 0.4 : o.beast || 0; // bête à concours, de plus en plus : bandeau, rubans, poignets dorés
    for (const side of [-1, 1]) { // bras et mains
      if (pose) { parts.push(pedalArm(pose.arms[side > 0 ? 1 : 0], C)); continue; }
      const ax = side * 0.2, glove = side > 0 && C.glove;
      const avant = P.merge(ecyl(ax, 0, 0.038, 0.045, 0.86, 1.1, C.top), ell([ax, 0.82, 0], 0.035, 0.05, 0.03, glove || SKIN, 6), ...(bete >= 0.9 ? [ecyl(ax, 0, 0.05, 0.05, 0.88, 0.95, '#ffd34e')] : []));
      const coude = walking ? -0.25 - 0.25 * Math.max(0, side * Math.sin(o.walk)) : 0; // le coude se plie, surtout quand le bras va vers l'avant
      const arm = P.merge(ecyl(ax, 0, 0.045, 0.05, 1.1, 1.38, C.top), coude ? P.transform(avant, { rx: coude, pivot: [0, 1.1, 0] }) : avant);
      const rx = o.holdShirt ? -1.0 : o.sit ? -0.9 : -sw * side * 1.2;
      parts.push(up(P.transform(arm, { rx, pivot: [side * 0.19, 1.36, 0] })));
    }
    parts.push(up(teteSixtine(o, bow - (pose ? pose.lean * 0.8 : 0), bete))); // tête et cheveux ; à vélo, le regard reste sur la route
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

  // Nash, berger malinois fauve charbonné : masque et oreilles noirs, poitrail et ventre crème, collier rouge et médaille.
  // o.run : phase de course (pattes articulées : épaule, coude, carpe ; hanche, grasset, jarret), o.wag : phase de la queue.
  // o.coat et o.collar : autre robe et autre collier (chiens de l'école) ; o.lite : moins de facettes (photo de groupe).
  // o.kungfu : bandeau blanc noué ; avec o.debout, Nash debout en karatéka, vu de face (nashKarate).
  const hexMix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  // Cylindre de a à b (rayons r0 puis r1) : os d'une patte, segment de queue, revers, ruban.
  function bone(a, b, r0, r1, c, n = 5) {
    const d = VT.sub(b, a), L = Math.hypot(d[0], d[1], d[2]) || 1e-6;
    return P.transform(ecyl(0, 0, r0, r1, 0, L, c, 1, 1, n), { rx: Math.acos(Math.max(-1, Math.min(1, d[1] / L))), ry: Math.atan2(d[0], d[2]), t: a });
  }
  // Patte articulée : segments [longueur, angle depuis la verticale (positif : le bas part vers l'arrière), r0, r1, écart en x].
  function patte(p, segs, c, n) {
    const mesh = [];
    for (const [L, a, r0, r1, dx] of segs) { const q = [p[0] + (dx || 0), p[1] - L * Math.cos(a), p[2] - L * Math.sin(a)]; mesh.push(bone(p, q, r0, r1, c, n)); p = q; }
    return { mesh, bout: p };
  }
  // Queue en panache : quatre segments qui se relèvent vers le bout (e0, de), battent de plus en plus fort, bout charbonné.
  function queueChien(p, wag, c, tip, n, e0 = -0.35, de = 0.38, side = 0, k0 = 0) {
    const out = [];
    for (let k = k0; k < 4; k++) {
      const e = e0 + k * de, yw = side + Math.sin(wag - k * 0.7) * 0.3 * (1 + k * 0.35), L = 0.075;
      const q = [p[0] + Math.sin(yw) * Math.cos(e) * L, p[1] + Math.sin(e) * L, p[2] - Math.cos(yw) * Math.cos(e) * L];
      out.push(bone(p, q, [0.026, 0.032, 0.027, 0.018][k], [0.032, 0.027, 0.018, 0.008][k], k === 3 ? tip : c, n)); p = q;
    }
    return out;
  }
  // Tête de chien centrée sur le crâne, face vers +z : museau noir, truffe, mâchoire (gueule : 0 fermée, 1 ouverte, langue
  // pendante), yeux bruns avec reflet, grandes oreilles dressées noires ; bandeau de karaté noué en option.
  // lite : version allégée pour les plans de groupe (mêmes volumes, moins de facettes, sans reflets ni joues).
  function teteChien(C, K, n, gueule, bandeau, wag, lite) {
    const parts = [
      ell([0, 0, 0], 0.075, 0.07, 0.08, C, n), // crâne
      bone([0, -0.03, 0.045], [0, -0.034, 0.15], 0.038, 0.027, K, lite ? 4 : 6), // museau noir
      lite ? P.box([-0.017, -0.036, 0.142], [0.017, -0.012, 0.162], '#070505') : ell([0, -0.024, 0.153], 0.021, 0.016, 0.014, '#070505', 5), // truffe
      bone([0, -0.045, 0.05], [0, -0.058 - gueule * 0.035, 0.13], 0.028, 0.017, K, lite ? 4 : 5), // mâchoire
    ];
    if (!lite) parts.push(ell([0, -0.025, 0.035], 0.068, 0.048, 0.06, C, 6)); // joues
    if (gueule > 0.2) parts.push(P.transform(lite ? P.box([-0.016, -0.005, 0], [0.016, 0.005, 0.06], '#e8707e') : ell([0, 0, 0.03], 0.018, 0.006, 0.034, '#e8707e', 5), { rx: 0.35 + gueule * 0.4, t: [0, -0.055, 0.095] })); // langue
    for (const sd of [-1, 1]) {
      if (lite) parts.push(P.box([sd * 0.036 - 0.012, 0.016, 0.058], [sd * 0.036 + 0.012, 0.036, 0.07], '#3a2412')); // œil
      else parts.push(ell([sd * 0.036, 0.027, 0.062], 0.018, 0.016, 0.011, '#b07a3a', 6), ell([sd * 0.036, 0.027, 0.068], 0.011, 0.011, 0.008, '#1a0f08', 5), // œil ambré, pupille
        P.box([sd * 0.036 + 0.002, 0.03, 0.075], [sd * 0.036 + 0.008, 0.036, 0.078], '#ffffff')); // reflet
      parts.push(P.transform(P.merge(tri(-0.03, 0.03, 0, 0, 0.08, -0.008, 0.008, K), ...(lite ? [] : [tri(-0.018, 0.018, 0.012, 0, 0.062, 0.008, 0.011, '#9a6a52')])),
        { rz: -sd * 0.22, rx: -0.1, t: [sd * 0.045, 0.04, -0.01] })); // oreille dressée, intérieur rosé
    }
    if (bandeau) {
      const W = '#f6f6f2';
      parts.push(ecyl(0, 0, 0.068, 0.064, 0.026, 0.054, W, 1, 1.08, 8)); // bandeau blanc
      for (const s of [-1, 1]) parts.push(bone([s * 0.012, 0.04, -0.07], [s * 0.05 + 0.02 * Math.sin(wag * 2 + s), 0.0 + 0.03 * Math.sin(wag * 1.7 + s), -0.19], 0.012, 0.01, W, 4)); // rubans du nœud
    }
    return P.merge(...parts);
  }

  function nash(o = {}) {
    if (o.debout) return nashKarate(o);
    const C = o.coat || '#c9a16b', K = '#1e1a18', R = o.collar || '#d23a3a', run = o.run, lite = !!o.lite, n = lite ? 5 : 8, nl = lite ? 4 : 5, nf = lite ? 4 : 6;
    const CR = hexMix(C, '#fff4dc', 0.45), DK = hexMix(C, K, 0.35), wag = o.wag || 0;
    const gueule = run === undefined ? 0.3 : 0.7 + 0.3 * Math.sin(run * 2); // halète en courant
    const parts = [
      ell([0, 0.46, -0.02], 0.105, 0.125, 0.25, C, n), // tronc
      ell([0, 0.44, 0.14], 0.1, 0.14, 0.13, C, n), // poitrine profonde
      ell([0, 0.42, 0.215], 0.07, 0.11, 0.07, CR, nf), // poitrail crème
      ell([0, 0.56, 0.25], 0.07, 0.1, 0.075, C, nf), // cou
      P.transform(ecyl(0, 0, 0.073, 0.073, -0.014, 0.014, R, 1, 1, lite ? 6 : 8), { rx: 0.6, t: [0, 0.55, 0.26] }), // collier
      P.transform(teteChien(C, K, lite ? 6 : 8, gueule, !!o.kungfu, wag, lite), { rx: run === undefined ? 0 : 0.05 * Math.sin(run * 2), t: [0, 0.628, 0.33] }),
      ...queueChien([0, 0.5, -0.26], wag, C, DK, nl, -0.35, 0.38, 0, lite ? 1 : 0),
    ];
    if (!lite) parts.push(ell([0, 0.36, 0.02], 0.065, 0.05, 0.15, CR, 6), ell([0, 0.505, -0.05], 0.08, 0.065, 0.19, DK, 6), // ventre, manteau charbonné du dos
      ell([0, 0.488, 0.322], 0.014, 0.018, 0.006, '#e8c04a', 5)); // médaille
    for (const sd of [-1, 1]) parts.push(ell([sd * 0.062, 0.44, -0.18], 0.052, 0.1, 0.1, C, nf)); // cuisses
    if (o.kungfu) { // veste blanche et ceinture noire
      parts.push(ell([0, 0.45, 0.04], 0.118, 0.13, 0.22, '#f6f6f2', n));
      parts.push(P.transform(ecyl(0, 0, 0.126, 0.126, -0.03, 0.03, '#141414', 1, 1.08, 8), { rx: Math.PI / 2, t: [0, 0.45, 0.02] }));
    }
    // pattes : avant (épaule, coude, carpe) et arrière (hanche, grasset, jarret) ; la patte qui revient vers l'avant se plie
    [[-1, 0.17, 0], [1, 0.17, Math.PI], [-1, -0.2, Math.PI], [1, -0.2, 0]].forEach(([sd, z, ph]) => {
      const s = run === undefined ? 0 : Math.sin(run + ph), f = run === undefined ? 0 : Math.max(0, -Math.cos(run + ph));
      const leg = lite // deux segments : épaule-coude, coude-pied ; hanche-jarret, jarret-pied
        ? patte([sd * 0.062, z > 0 ? 0.42 : 0.44, z], z > 0 ? [[0.19, s * 0.45 - 0.05, 0.05, 0.034], [0.21, s * 0.45 - 0.05 + f * 0.6, 0.03, 0.025]]
          : [[0.2, s * 0.4 - 0.45 - f * 0.3, 0.052, 0.034], [0.25, s * 0.4 + 0.25 + f * 0.4, 0.028, 0.023]], C, 3)
        : z > 0 ? patte([sd * 0.062, 0.42, z], [[0.19, s * 0.45 - 0.05, 0.05, 0.034], [0.16, s * 0.45 - 0.05 - f * 0.4, 0.031, 0.025], [0.05, s * 0.45 + f * 1.3, 0.024, 0.026]], C, nl)
        : patte([sd * 0.062, 0.44, z], [[0.17, s * 0.4 - 0.5 - f * 0.3, 0.052, 0.038], [0.16, s * 0.4 + 0.55 + f * 0.5, 0.034, 0.024], [0.12, s * 0.4 - 0.05 - f * 0.4, 0.023, 0.025]], C, nl);
      const b = leg.bout;
      parts.push(...leg.mesh, lite ? P.box([b[0] - 0.024, Math.max(0, b[1] - 0.02), b[2] - 0.015], [b[0] + 0.024, b[1] + 0.01, b[2] + 0.05], C) : ell([b[0], b[1] - 0.008, b[2] + 0.018], 0.03, 0.018, 0.04, C, 6)); // pied
    });
    return P.merge(...parts);
  }

  // Nash debout en karatéka, de face : kimono blanc (veste croisée, revers, manches larges, pantalon), ceinture noire nouée
  // devant (nœud et deux pans qui pendent), bandeau blanc ; garde haute, poings fermés ; queue qui dépasse sur le côté.
  // o.walk : phase de marche ; o.coup (0 à 1) : la patte de droite (+x) se détend en coup de poing ; o.wag : rubans, queue.
  function nashKarate(o) {
    const C = '#c9a16b', K = '#1e1a18', R = '#d23a3a', W = '#f6f6f2', W2 = '#d9d5c8', B = '#141414';
    const CR = hexMix(C, '#fff4dc', 0.45), DK = hexMix(C, K, 0.35), wag = o.wag || 0, pas = o.walk || 0, coup = o.coup || 0;
    const sway = 0.02 * Math.sin(wag * 1.3), parts = [];
    for (const sd of [-1, 1]) { // jambes en pantalon large, pieds de chien
      const sw = Math.sin(pas + (sd > 0 ? Math.PI : 0)) * 0.4;
      const leg = patte([sd * 0.07, 0.47, 0], [[0.22, sw - 0.2, 0.062, 0.054, sd * 0.045], [0.2, sw + 0.15, 0.05, 0.064, sd * 0.01]], W, 6);
      const a = leg.bout;
      parts.push(...leg.mesh, bone([a[0], a[1] + 0.01, a[2]], [a[0], a[1] - 0.02, a[2] + 0.02], 0.03, 0.03, C, 5),
        ell([a[0] + sd * 0.01, 0.024, a[2] + 0.05], 0.042, 0.026, 0.07, C, 6)); // cheville et pied
    }
    parts.push(
      ecyl(0, 0, 0.14, 0.125, 0.34, 0.47, W, 1, 0.78, 8), // pans de la veste sur les hanches
      ecyl(0, 0, 0.118, 0.136, 0.47, 0.7, W, 1, 0.75, 8), // veste
      ecyl(0, 0, 0.136, 0.1, 0.7, 0.8, W, 1, 0.75, 8), // épaules
      P.prism([[-0.05, 0.8], [0.05, 0.8], [0.012, 0.6]], 0.099, 0.104, CR), // poitrail crème dans l'encolure en V
      bone([-0.072, 0.8, 0.078], [0.06, 0.47, 0.104], 0.017, 0.017, W2, 4), // revers gauche, croisé par-dessus
      bone([0.072, 0.8, 0.078], [0.004, 0.6, 0.106], 0.016, 0.016, W2, 4), // revers droit
      ecyl(0, 0, 0.13, 0.13, 0.44, 0.49, B, 1, 0.8, 8), // ceinture noire
      P.box([-0.03, 0.435, 0.098], [0.03, 0.495, 0.128], B), // nœud
      bone([-0.012, 0.445, 0.118], [-0.045 + sway, 0.29, 0.13], 0.015, 0.013, B, 4), bone([0.012, 0.445, 0.118], [0.05 + sway, 0.305, 0.125], 0.015, 0.013, B, 4), // deux pans
      ell([0, 0.84, 0.0], 0.065, 0.07, 0.06, C, 6), // cou
      ecyl(0, 0.005, 0.068, 0.068, 0.815, 0.84, R, 1, 1, 8), ell([0, 0.8, 0.07], 0.014, 0.018, 0.006, '#e8c04a', 5), // collier et médaille
      P.transform(teteChien(C, K, 8, 0.25, true, wag), { ry: 0.12, t: [0, 0.94, 0.02] }),
      ...queueChien([0.06, 0.4, -0.09], wag, C, DK, 5, 0.15, 0.3, 1.25),
    );
    const bob = 0.012 * Math.sin(wag * 1.5), lerp = (a, b) => a.map((v, i) => v + (b[i] - v) * coup);
    for (const sd of [-1, 1]) { // garde : poing avant haut (+x, vers les chattes), poing arrière devant la poitrine
      const sh = [sd * 0.14, 0.76, 0];
      const el = sd > 0 ? lerp([0.2, 0.63, 0.1], [0.3, 0.74, 0.05]) : [-0.2, 0.6, 0.07];
      const fi = sd > 0 ? lerp([0.13, 0.76 + bob, 0.22], [0.45, 0.75, 0.1]) : [-0.08, 0.68 - bob, 0.18];
      const mid = el.map((v, i) => v + (fi[i] - v) * 0.5);
      parts.push(ell(sh, 0.06, 0.06, 0.06, W, 6), bone(sh, el, 0.052, 0.054, W, 6), bone(el, mid, 0.054, 0.068, W, 6), // manche large
        bone(mid, fi, 0.03, 0.028, C, 5), ell(fi, 0.04, 0.038, 0.042, C, 6)); // avant-bras et poing
    }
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

  // Chat DJ debout (1,1 m), bras croisés, fier et immobile : blouson de cuir, casque intégral lisse inspiré du duo
  // électro (sans inscription ni logo), oreilles de chat sur le casque, queue. helmet : 'argent' (visière en bandeau,
  // rangée de LED) ou 'or' (visière noire pleine, LED au menton).
  // o.nod : hochement de tête (rad, vers l'avant) ; o.led : décalage des couleurs des LED (animation).
  // Le maillage porte casque(u, phi, k) : point du casque (azimut u depuis l'avant, colatitude phi, rayons × k),
  // hochement compris, pour les liserés et reflets que la scène dessine en 2D.
  function djCat(helmet, o = {}) {
    const gold = helmet === 'or', TAU = Math.PI * 2, D = Math.PI / 180;
    const FUR = gold ? '#2b2b2e' : '#c98b4a', FUR_L = gold ? '#4a4a50' : '#e8b07a';
    const SHINE = gold ? '#d9b44a' : '#c9ced6', LIGHT = gold ? '#ecd076' : '#e6eaef', RIM = gold ? '#9c7a24' : '#8f969f', VISOR = '#050506';
    const LEDS = ['#ff3b30', '#ffd34e', '#3ecf5a', '#7fd6ff', '#ff5ad1'], led = Math.floor(o.led || 0);
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const face = (i, s, ci) => (typeof s === 'string' ? { i, c: s, ci } : { i, c: s.c, e: s.e, ci }); // s : couleur ou { c, e }
    const colOf = (col, ...a) => (typeof col === 'function' ? col(...a) : col);
    // Surface de révolution (axe y) : profil [[r, y]], n pans (le pan 0 face à +z), section elliptique (sx, sz) ;
    // col(a, j, k) colore le pan k (azimut a) de la bande j ; cap0 / cap1 : couleur des fonds.
    function lathe(prof, n, col, q = {}) {
      const sx = q.sx || 1, sz = q.sz || 1, cx = q.cx || 0, cz = q.cz || 0, verts = [], faces = [], cis = [];
      for (const [r, y] of prof) for (let k = 0; k < n; k++) { const a = (k - 0.5) / n * TAU; verts.push([cx + Math.sin(a) * r * sx, y, cz + Math.cos(a) * r * sz]); }
      for (let j = 0; j + 1 < prof.length; j++) {
        const ci = verts.push([cx, (prof[j][1] + prof[j + 1][1]) / 2, cz]) - 1; cis.push(ci);
        for (let k = 0; k < n; k++) { const kk = k > n / 2 ? k - n : k; faces.push(face([j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k], colOf(col, kk / n * TAU, j, kk), ci)); }
      }
      const ring = (j) => [...Array(n).keys()].map((k) => j * n + k);
      if (q.cap0) faces.push(face(ring(0), q.cap0, cis[0]));
      if (q.cap1) faces.push(face(ring(prof.length - 1), q.cap1, cis[cis.length - 1]));
      return { verts, faces };
    }
    // Tube lisse le long d'un chemin (repère transporté parallèlement), rayons radii, n pans ; col(i) colore le tronçon i.
    function tube(path, radii, n, col) {
      const verts = [], faces = [], m = path.length;
      let N = null;
      path.forEach((p, i) => {
        const T = unit(sub(path[Math.min(m - 1, i + 1)], path[Math.max(0, i - 1)]));
        if (!N) N = cross(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
        N = unit(sub(N, T.map((v) => v * dot(N, T))));
        const B = cross(T, N), r = radii[i];
        for (let k = 0; k < n; k++) { const c = Math.cos(k / n * TAU) * r, s = Math.sin(k / n * TAU) * r; verts.push([p[0] + c * N[0] + s * B[0], p[1] + c * N[1] + s * B[1], p[2] + c * N[2] + s * B[2]]); }
      });
      for (let i = 0; i + 1 < m; i++) {
        const ci = verts.push(path[i].map((v, d) => (v + path[i + 1][d]) / 2)) - 1;
        for (let k = 0; k < n; k++) faces.push(face([i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k], colOf(col, i), ci));
      }
      const c0 = verts.push(path[1].slice()) - 1, c1 = verts.push(path[m - 2].slice()) - 1;
      faces.push(face([...Array(n).keys()], colOf(col, 0), c0), face([...Array(n).keys()].map((k) => (m - 1) * n + k), colOf(col, m - 2), c1));
      return { verts, faces };
    }
    // Pièce mince posée sur le devant du blouson (revers, fermeture, poches) : contour [[x, y]], épousant le buste.
    const TORSO = [[0.165, 0.5], [0.172, 0.53], [0.18, 0.6], [0.19, 0.68], [0.197, 0.76], [0.2, 0.815], [0.2, 0.825], [0.196, 0.86], [0.184, 0.893], [0.155, 0.922], [0.11, 0.942], [0.085, 0.95]], TSZ = 0.68;
    const rAt = (y) => { for (let j = 0; j + 1 < TORSO.length; j++) { const [r0, y0] = TORSO[j], [r1, y1] = TORSO[j + 1]; if (y <= y1) return r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0)); } return TORSO[TORSO.length - 1][0]; };
    const zs = (x, y) => TSZ * Math.sqrt(Math.max(0, rAt(y) ** 2 - x * x));
    function onChest(poly, c, dz = 0.007) {
      const n = poly.length, verts = poly.map(([x, y]) => [x, y, zs(x, y) + dz]).concat(poly.map(([x, y]) => [x, y, zs(x, y) - 0.01]));
      const cx = poly.reduce((s, p) => s + p[0], 0) / n, cy = poly.reduce((s, p) => s + p[1], 0) / n, ci = verts.push([cx, cy, zs(cx, cy) - 0.02]) - 1;
      const faces = [face([...Array(n).keys()], c, ci)];
      for (let k = 0; k < n; k++) faces.push(face([k, (k + 1) % n, n + (k + 1) % n, n + k], c, ci));
      return { verts, faces };
    }
    const mirror = (m) => ({ faces: m.faces, verts: m.verts.map(([x, y, z]) => [-x, y, z]) });

    // Casque : ellipsoïde lisse, couleur de chaque facette selon sa place (visière, bordures, joint, LED).
    const HC = [0, 1.13, 0.01], HR = [0.155, 0.165, 0.16], NU = 28;
    const surf = (u, ph, k = 1) => [HC[0] + Math.sin(ph) * Math.sin(u) * HR[0] * k, HC[1] + Math.cos(ph) * HR[1] * k, HC[2] + Math.sin(ph) * Math.cos(u) * HR[2] * k];
    const silver = (u, ph, k) => {
      const au = Math.abs(u) / D, d = ph / D;
      if (au < 118 && d > 79 && d < 103) return d > 88 && d < 95 && au < 58 && k % 2 === 0 ? { c: LEDS[(k / 2 + 2 + led) % 5], e: true } : VISOR;
      if (au < 118 && d > 76 && d < 106) return RIM;
      if (d > 116 && d < 119) return RIM; // joint de la coque
      return d < 50 ? LIGHT : SHINE;
    };
    const golden = (u, ph) => {
      const au = Math.abs(u) / D, d = ph / D, e = (au / 60) ** 2 + ((d - 95) / 30) ** 2;
      if (d > 124 && d < 132 && au < 32) return { c: LEDS[(4 + led) % 5], e: true }; // fine ligne de LED au menton
      if (e < 1) return VISOR;
      if (e < 1.32) return RIM;
      if (d > 136) return RIM;
      return d < 50 ? LIGHT : SHINE;
    };
    function shell(phis, col) {
      const verts = [surf(0, 0)], faces = [], at = (j, k) => 1 + j * NU + ((k % NU) + NU) % NU;
      for (const ph of phis) for (let k = 0; k < NU; k++) verts.push(surf((k - 0.5) / NU * TAU, ph));
      const ci = verts.push(HC.slice()) - 1, kk = (k) => (k > NU / 2 ? k - NU : k);
      for (let k = 0; k < NU; k++) faces.push(face([0, at(0, k), at(0, k + 1)], col(kk(k) / NU * TAU, phis[0] / 2, kk(k)), ci));
      for (let j = 0; j + 1 < phis.length; j++) for (let k = 0; k < NU; k++) faces.push(face([at(j, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k)], col(kk(k) / NU * TAU, (phis[j] + phis[j + 1]) / 2, kk(k)), ci));
      faces.push(face([...Array(NU).keys()].map((k) => at(phis.length - 1, k)), RIM, ci));
      return { verts, faces };
    }
    const PHIS = (gold ? [12, 24, 36, 48, 60, 68, 76, 84, 92, 100, 108, 116, 124, 132, 138, 144] : [12, 24, 36, 48, 60, 70, 76, 79, 88, 95, 103, 106, 112, 116, 119, 130, 144]).map((d) => d * D);
    const ear = (s) => P.transform(P.merge( // oreille : cône aplati, intérieur rose, touffe de poils
      lathe([[0.052, 0], [0.046, 0.05], [0.031, 0.1], [0.013, 0.14], [0.003, 0.156]], 8, SHINE, { sz: 0.42, cap0: SHINE }),
      lathe([[0.034, 0.012], [0.028, 0.05], [0.017, 0.095], [0.004, 0.123]], 8, '#e89aa8', { sz: 0.22, cz: 0.016 }),
      lathe([[0.012, 0.012], [0.003, 0.075]], 5, FUR_L, { sz: 0.5, cz: 0.026 })), { rz: -s * 0.32, t: [s * 0.095, 1.232, 0] });
    const head = P.merge(
      shell(PHIS, gold ? golden : silver),
      lathe([[0.088, 0.962], [0.1, 0.972], [0.103, 0.988], [0.094, 0.999]], 20, RIM), // bague du cou
      ear(-1), ear(1));
    const cache = djCat.cache || (djCat.cache = {});
    const body = cache[helmet] || (cache[helmet] = djCatBody());
    const out = P.merge(body, P.transform(head, { rx: o.nod || 0, pivot: [0, 0.98, 0] }));
    out.casque = (u, ph, k = 1) => P.transform({ verts: [surf(u, ph, k)], faces: [] }, { rx: o.nod || 0, pivot: [0, 0.98, 0] }).verts[0];
    return out;

    // Corps (fixe, mis en cache) : pantalon, bottines, ceinture, blouson, bras croisés gantés, queue.
    function djCatBody() {
      const JACKET = '#24242a', SEAM = '#0b0b0d', SLEEVE = '#2c2c33', LAPEL = '#2a2a30', ZIP = '#5a5a62', GLOVE = '#0e0e10', PANT = '#1c1c20';
      const parts = [];
      for (const s of [-1, 1]) {
        const x = s * 0.087;
        parts.push(
          tube([[x, 0.5, 0], [s * 0.09, 0.31, 0.012], [x, 0.13, 0]], [0.068, 0.056, 0.046], 8, PANT), // jambe de pantalon
          lathe([[0.047, 0.015], [0.048, 0.09], [0.045, 0.15]], 8, GLOVE, { cx: x, cz: 0.005, cap1: GLOVE }), // tige de bottine
          ell([x, 0.036, 0.065], 0.043, 0.034, 0.068, GLOVE, 6), // bout arrondi
          P.box([x - 0.047, 0, -0.05], [x + 0.047, 0.014, 0.13], '#2a2a2e')); // semelle
      }
      parts.push(
        lathe([[0.168, 0.47], [0.168, 0.505]], 20, '#1a1a1c', { sz: 0.72 }), P.box([-0.03, 0.474, 0.112], [0.03, 0.501, 0.13], '#8a7040'), // ceinture, boucle
        lathe(TORSO, 20, (a, j) => (j === 0 ? '#101012' : j === 5 ? SEAM : JACKET), { sz: TSZ, cap0: JACKET, cap1: JACKET }), // blouson : bas côtelé, couture d'empiècement
        lathe([[0.086, 0.925], [0.092, 0.97], [0.1, 1.0], [0.097, 1.006]], 20, LAPEL), // col montant
        onChest([[-0.012, 0.8], [-0.03, 0.928], [-0.078, 0.912], [-0.097, 0.868], [-0.062, 0.858], [-0.074, 0.83]], LAPEL), // revers
        mirror(onChest([[-0.012, 0.8], [-0.03, 0.928], [-0.078, 0.912], [-0.097, 0.868], [-0.062, 0.858], [-0.074, 0.83]], LAPEL)),
        onChest([[-0.006, 0.53], [0.006, 0.53], [0.006, 0.62], [0.006, 0.72], [0.006, 0.81], [0.006, 0.9], [-0.006, 0.9], [-0.006, 0.81], [-0.006, 0.72], [-0.006, 0.62]], ZIP, 0.01), // fermeture éclair
        onChest([[-0.158, 0.6], [-0.08, 0.632], [-0.08, 0.646], [-0.158, 0.614]], LAPEL), mirror(onChest([[-0.158, 0.6], [-0.08, 0.632], [-0.08, 0.646], [-0.158, 0.614]], LAPEL)), // poches
        onChest([[-0.15, 0.594], [-0.085, 0.621], [-0.085, 0.626], [-0.15, 0.599]], ZIP, 0.012), mirror(onChest([[-0.15, 0.594], [-0.085, 0.621], [-0.085, 0.626], [-0.15, 0.599]], ZIP, 0.012)));
      // bras croisés : bras le long du buste, avant-bras croisés devant la poitrine (le gauche par-dessus)
      for (const s of [-1, 1]) {
        parts.push(ell([s * 0.2, 0.855, 0], 0.068, 0.06, 0.075, JACKET, 8), // épaule arrondie
          tube([[s * 0.205, 0.875, 0], [s * 0.232, 0.78, 0], [s * 0.238, 0.69, 0.03], [s * 0.228, 0.645, 0.07]], [0.058, 0.056, 0.052, 0.05], 12, SLEEVE));
        const top = s < 0, y0 = top ? 0.65 : 0.645, dy = top ? 0.04 : 0, z0 = top ? 0.04 : 0;
        parts.push(tube([[s * 0.228, y0, 0.07], [s * 0.17, 0.67 + dy * 0.5, 0.15 + z0 * 0.5], [s * 0.05, 0.7 + dy, 0.19 + z0], [-s * 0.08, 0.72 + dy, 0.19 + z0 * 0.75], [-s * 0.16, 0.73 + dy, 0.15 + z0 * 0.4]], [0.05, 0.049, 0.047, 0.045, 0.043], 12, top ? '#34343c' : SLEEVE));
        const hx = -s * 0.205, hy = 0.735 + dy, hz = 0.13 + z0 * 0.3;
        parts.push(tube([[-s * 0.155, hy - 0.004, hz + 0.025], [-s * 0.18, hy, hz + 0.01]], [0.051, 0.051], 10, FUR_L), // fourrure au poignet
          ell([hx, hy, hz], 0.04, 0.036, 0.03, GLOVE, 8)); // gant
        for (let f = 0; f < 3; f++) { const fy = hy - 0.02 + f * 0.02; parts.push(tube([[hx - s * 0.02, fy, hz], [hx - s * 0.06, fy, hz - 0.025], [hx - s * 0.075, fy - 0.004, hz - 0.075]], [0.012, 0.011, 0.009], 5, GLOVE)); } // doigts
        parts.push(tube([[hx + s * 0.01, hy + 0.025, hz + 0.015], [hx - s * 0.005, hy + 0.05, hz + 0.02], [hx - s * 0.02, hy + 0.06, hz + 0.01]], [0.012, 0.011, 0.009], 5, GLOVE)); // pouce
      }
      // queue lisse qui se recourbe, bout plus clair
      const tp = [], tr = [];
      for (let i = 0; i <= 12; i++) { const u = i / 12; tp.push([0.04 + 0.24 * u * u, 0.47 + 0.42 * u, -0.12 - 0.2 * Math.sin(u * 2.4)]); tr.push(0.032 - 0.02 * u); }
      parts.push(tube(tp, tr, 8, (i) => (i >= 9 ? FUR_L : FUR)));
      return P.merge(...parts);
    }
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

  // Pédalage : cotes du vélo (repère du vélo, avance vers +z) partagées par bike() et sixtine({ pedal }).
  // Phase θ de la manivelle de droite du modèle (côté +x) : pédale en bas à θ = 0, puis en arrière, en haut, en avant
  // (sens de rotation des roues) ; l'autre pédale est à θ + π. Les scènes placent Sixtine en RIDE dans le repère du vélo.
  const BIKE = { R: 0.34, rear: -0.52, front: 0.6, bb: [0, 0.26, 0.02], crank: 0.165, px: 0.125, seat: [0, 0.93, -0.19], grip: [0.23, 1.0, 0.34], ride: [0, 0.05, -0.18], raise: 0.04, dev: 3.2 / 9 };
  const LEG = { hip: 0.085, thigh: 0.43, shin: 0.37, ball: [0, -0.078, 0.085], pedalTop: 0.014 }; // ball : appui de la semelle, depuis la cheville
  const ARM = { upper: 0.26, fore: 0.28 }; // épaule → coude, coude → centre de la main
  const pv3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };
  pv3.len = (a) => Math.sqrt(pv3.dot(a, a)); pv3.unit = (a) => pv3.mul(a, 1 / (pv3.len(a) || 1));
  const rotX = (v, a) => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)]; // même sens que P.transform rx
  const crankAngle = (th, side) => th + (side > 0 ? 0 : Math.PI);
  // Axe de pédale (repère du vélo) ; inclinaison du pied et de la pédale (> 0 : pointe en bas), plus forte en bas et en arrière.
  const pedalAt = (th, side) => { const a = crankAngle(th, side); return [side * BIKE.px, BIKE.bb[1] - BIKE.crank * Math.cos(a), BIKE.bb[2] - BIKE.crank * Math.sin(a)]; };
  const footPitch = (th, side) => 0.2 + 0.16 * Math.cos(crankAngle(th, side) - Math.PI / 3);
  // Cinématique inverse à deux segments : articulation entre A et T (longueurs a, b), pliée du côté de pole.
  function ik2(A, T, a, b, pole) {
    const d = pv3.sub(T, A), L = Math.min(a + b - 1e-6, Math.max(Math.abs(a - b) + 1e-6, pv3.len(d))), u = pv3.unit(d);
    const p = pv3.unit(pv3.sub(pole, pv3.mul(u, pv3.dot(pole, u)))), x = (a * a - b * b + L * L) / (2 * L);
    return pv3.add(A, pv3.add(pv3.mul(u, x), pv3.mul(p, Math.sqrt(Math.max(0, a * a - x * x)))));
  }
  // Segment de membre de P à Q : tronc de cône de rayons r0 (en P) et r1 (en Q).
  function limb(Pa, Q, r0, r1, c, n = 8) {
    const d = pv3.sub(Q, Pa), L = pv3.len(d), u = pv3.mul(d, 1 / L);
    return P.transform(ecyl(0, 0, r0, r1, 0, L, c, 1, 1, n), { rx: Math.acos(Math.max(-1, Math.min(1, u[1]))), ry: Math.atan2(u[0], u[2]), t: Pa });
  }
  // Pose de Sixtine à vélo (repère de Sixtine) pour la phase th : hanches fixes, genoux par IK, pieds sur les pédales,
  // buste penché (lean), bassin et épaules qui balancent (torso : transformation du haut du corps), mains aux poignées.
  function pedalPose(th) {
    const R = BIKE.ride, lean = 0.4, torso = { rx: lean, rz: 0.035 * Math.sin(th), ry: 0.045 * Math.sin(th), pivot: [0, 0.9, 0], t: [0, BIKE.raise, 0] };
    const legs = [-1, 1].map((side) => {
      const pedal = pv3.sub(pedalAt(th, side), R), phi = footPitch(th, side);
      const contact = pv3.add(pedal, rotX([0, LEG.pedalTop, 0], phi)), target = pv3.sub(contact, rotX(LEG.ball, phi));
      const hip = [side * LEG.hip, 0.86 + BIKE.raise, 0], knee = ik2(hip, target, LEG.thigh, LEG.shin, [0, 0.2, 1]);
      const ankle = pv3.add(knee, pv3.mul(pv3.unit(pv3.sub(target, knee)), LEG.shin));
      return { side, hip, knee, ankle, phi, pedal, ball: pv3.add(ankle, rotX(LEG.ball, phi)) };
    });
    const at = (p) => P.transform({ verts: [p], faces: [] }, torso).verts[0];
    const arms = [-1, 1].map((side) => {
      const shoulder = at([side * 0.19, 1.36, 0]), hand = pv3.add(pv3.sub([side * BIKE.grip[0], BIKE.grip[1], BIKE.grip[2]], R), [0, 0.022, -0.01]);
      return { side, shoulder, hand, elbow: ik2(shoulder, hand, ARM.upper, ARM.fore, [side * 0.8, -0.5, -0.6]) };
    });
    return { th, lean, torso, legs, arms };
  }
  SX.BIKE = BIKE; SX.LEG = LEG; SX.pedalPose = pedalPose; SX.pedalAt = pedalAt;
  function pedalLeg(L, C) { // cuisse épaisse, genou arrondi, mollet plus fin, chaussure inclinée comme la pédale
    const shoe = P.merge(P.box([-0.045, -0.078, -0.07], [0.045, -0.02, 0.09], C.shoe), ell([0, -0.052, 0.095], 0.045, 0.028, 0.05, C.shoe, 6));
    return P.merge(limb(L.hip, L.knee, 0.088, 0.064, C.pant), ell(L.knee, 0.064, 0.064, 0.064, C.pant, 6), limb(L.knee, L.ankle, 0.062, 0.047, C.pant),
      P.transform(shoe, { rx: L.phi, t: L.ankle }));
  }
  function pedalArm(A, C) { // bras tendu vers la poignée, coude légèrement fléchi
    const wrist = pv3.add(A.elbow, pv3.mul(pv3.unit(pv3.sub(A.hand, A.elbow)), ARM.fore - 0.04)), glove = A.side > 0 && C.glove;
    return P.merge(limb(A.shoulder, A.elbow, 0.05, 0.045, C.top), limb(A.elbow, wrist, 0.044, 0.038, C.top), ell(A.hand, 0.038, 0.042, 0.045, glove || SKIN, 6));
  }

  // Vélo de ville (avance vers +z) : roues à rayons (wheelRot), cadre, guidon, selle, panier à l'avant ; pédalier
  // (plateau, manivelles, pédales) à la phase crank, la même que sixtine({ pedal }). Par défaut, crank suit la roue
  // (développement BIKE.dev).
  function bike(wheelRot = 0, crank = wheelRot * BIKE.R / BIKE.dev) {
    const { R, rear, front, bb } = BIKE, parts = [];
    const bar = (a, b, w, c) => { // tube de a à b, dans le plan yz
      const dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dy, dz);
      return P.transform(P.box([-w, -w, 0], [w, w, L], c), { rx: -Math.atan2(dy, dz), t: a });
    };
    for (const z of [rear, front]) {
      parts.push(P.transform(P.cyl(0, 0, R, R, -0.02, 0.02, '#1d1d22', 12), { rz: Math.PI / 2, t: [0, R, z] })); // pneu
      parts.push(P.transform(P.cyl(0, 0, R - 0.04, R - 0.04, -0.021, 0.021, '#c9ced6', 12), { rz: Math.PI / 2, t: [0, R, z] })); // jante
      for (let k = 0; k < 3; k++) parts.push(P.transform(P.box([-0.026, -R + 0.05, -0.006], [0.026, R - 0.05, 0.006], '#5c626b'), { rx: wheelRot + k * Math.PI / 3, t: [0, R, z] }));
    }
    const F = '#2e7d6b', seat = [0, 0.86, -0.17], head = [0, 0.82, 0.4], axR = [0, R, rear];
    parts.push(bar(bb, seat, 0.018, F), bar(bb, head, 0.02, F), bar(seat, head, 0.016, F), bar(axR, bb, 0.012, F), bar(axR, seat, 0.012, F));
    parts.push(bar([0, R, front], head, 0.015, F), bar(head, [0, BIKE.grip[1], BIKE.grip[2]], 0.015, '#3a3a40'), bar(seat, [0, BIKE.seat[1] - 0.03, BIKE.seat[2]], 0.012, '#9aa0a8'));
    const g = BIKE.grip, s = BIKE.seat;
    parts.push(P.box([-g[0] - 0.02, g[1] - 0.015, g[2] - 0.015], [g[0] + 0.02, g[1] + 0.015, g[2] + 0.015], '#3a3a40'), P.box([-0.075, s[1] - 0.04, s[2] - 0.11], [0.075, s[1], s[2] + 0.07], '#3a2a20')); // guidon, selle
    // transmission, côté droit de la cycliste (-x) : plateau à branches qui tournent, pignon, chaîne
    const CX = -0.06, ring = 0.09, cog = 0.04;
    parts.push(P.transform(P.cyl(0, 0, ring, ring, -0.006, 0.006, '#6b7078', 10), { rz: Math.PI / 2, t: [CX, bb[1], bb[2]] }));
    for (let k = 0; k < 2; k++) parts.push(P.transform(P.box([-0.008, -ring + 0.01, -0.012], [0.008, ring - 0.01, 0.012], '#c9ced6'), { rx: crank + k * Math.PI / 2, t: [CX - 0.006, bb[1], bb[2]] }));
    parts.push(P.transform(P.cyl(0, 0, cog, cog, -0.006, 0.006, '#6b7078', 6), { rz: Math.PI / 2, t: [CX, R, rear] }));
    parts.push(P.transform(bar([0, bb[1] + ring, bb[2]], [0, R + cog, rear], 0.006, '#2a2a2e'), { t: [CX, 0, 0] }), P.transform(bar([0, bb[1] - ring, bb[2]], [0, R - cog, rear], 0.006, '#2a2a2e'), { t: [CX, 0, 0] }));
    for (const side of [-1, 1]) { // manivelles et pédales (qui restent sous la semelle)
      const p = pedalAt(crank, side), x = side * 0.08;
      parts.push(P.transform(bar([0, bb[1], bb[2]], [0, p[1], p[2]], 0.012, '#9aa0a8'), { t: [x, 0, 0] }));
      parts.push(P.transform(P.box([side > 0 ? 0.09 : -0.16, -LEG.pedalTop, -0.045], [side > 0 ? 0.16 : -0.09, LEG.pedalTop, 0.045], '#26262b'), { rx: footPitch(crank, side), t: [0, p[1], p[2]] }));
    }
    const B = '#b08a52'; // panier en osier
    parts.push(P.box([-0.17, 0.82, 0.46], [0.17, 0.84, 0.74], B), P.box([-0.17, 0.84, 0.72], [0.17, 1.02, 0.74], B), P.box([-0.17, 0.84, 0.46], [-0.15, 1.0, 0.74], B), P.box([0.15, 0.84, 0.46], [0.17, 1.0, 0.74], B));
    return P.merge(...parts);
  }

  // ---- Avions (avance vers +z, axe du fuselage en y = 0, roues posées en y = AV_SOL ; 1 unité ≈ 8,8 m) ----
  // Peau tendue entre des sections de même nombre de points ; col(i, k) colore la bande k du tronçon i.
  // Chaque tronçon a son propre centre : l'élimination des faces cachées reste juste sur une forme longue et courbe.
  const DEG = Math.PI / 180, AV_SOL = -0.62;
  function skin(rings, col, cap0, cap1) {
    const m = rings[0].length, N = rings.length - 1, verts = [], faces = [], color = typeof col === 'function' ? col : () => col;
    for (const r of rings) verts.push(...r);
    const base = verts.length;
    for (let i = 0; i < N; i++) {
      const c = [0, 0, 0];
      for (const v of rings[i].concat(rings[i + 1])) for (let a = 0; a < 3; a++) c[a] += v[a] / (2 * m);
      verts.push(c);
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < m; k++) {
      const k2 = (k + 1) % m;
      faces.push({ i: [i * m + k, i * m + k2, (i + 1) * m + k2, (i + 1) * m + k], c: color(i, k), ci: base + i });
    }
    faces.push({ i: [...Array(m).keys()].reverse(), c: cap0 || color(0, 0), ci: base });
    faces.push({ i: [...Array(m).keys()].map((k) => N * m + k), c: cap1 || color(N - 1, 0), ci: base + N - 1 });
    return { verts, faces };
  }
  // Section elliptique d'abscisse z (angles en degrés : 0 = flanc +x, 90 = dessus).
  const sect = (z, cy, rx, ry, angs, cx = 0) => angs.map((a) => [cx + rx * Math.cos(a * DEG), cy + ry * Math.sin(a * DEG), z]);
  // Profil d'aile en 4 points (bord d'attaque, extrados, bord de fuite, intrados) ; n : direction de l'épaisseur.
  const foil = (x, y, zle, zte, t, n = [0, 1]) => { const zm = zle - 0.35 * (zle - zte); return [[x, y, zle], [x + n[0] * t, y + n[1] * t, zm], [x, y, zte], [x - n[0] * t * 0.6, y - n[1] * t * 0.6, zm]]; };
  // Profil de dérive, à la hauteur y.
  const finR = (x, y, zle, zte, t) => { const zm = zle - 0.4 * (zle - zte); return [[x, y, zle], [x + t, y, zm], [x, y, zte], [x - t, y, zm]]; };
  // Corde de l'aile à la demi-envergure x, par interpolation entre ses sections [x, zle, zte, t].
  const wingAt = (W, x) => { let k = 0; while (k < W.length - 2 && W[k + 1][0] < x) k++; const a = W[k], b = W[k + 1], u = (x - a[0]) / (b[0] - a[0]); return a.map((v, j) => v + (b[j] - v) * u); };
  // Aile d'un côté (sd = ±1) : sections principales, puis ailette (dy au-dessus du saumon, inclinaison th en degrés).
  function wingSide(sd, W, WL, yw, cols) {
    const [TOP, BOT, TIP] = cols, rings = W.map(([x, zle, zte, t]) => foil(sd * x, yw(x), zle, zte, t));
    const yt = yw(W[W.length - 1][0]);
    for (const [x, dy, zle, zte, t, th] of WL) rings.push(foil(sd * x, yt + dy, zle, zte, t, [-sd * Math.sin(th * DEG), Math.cos(th * DEG)]));
    return skin(rings, (i, k) => (i >= W.length - 1 ? (i === rings.length - 2 ? TIP : TOP) : k < 2 ? TOP : BOT));
  }
  // Nacelle de réacteur : lèvre d'entrée d'air, soufflante sombre, capot, tuyère et cône d'éjection (z0 : entrée, vers −z).
  function nacelle(x, y, z0, r, len, n, cols) {
    const [COWL, LIP, FAN, CORE] = cols, angs = [...Array(n).keys()].map((k) => (k + 0.5) * 360 / n), R = (z, rr) => sect(z, y, rr, rr, angs, x);
    const rings = [R(z0, r * 0.86), R(z0 - 0.07, r), R(z0 - 0.45 * len, r * 0.98), R(z0 - len, r * 0.8), R(z0 - len - 0.08, r * 0.62), R(z0 - len - 0.24, r * 0.25)];
    return skin(rings, (i) => (i === 0 ? LIP : i < 3 ? COWL : CORE), FAN, CORE);
  }
  // Soufflante vue de face, au fond de l'entrée d'air : disque sombre, aubes larges et vrillées, cône argenté.
  function soufflante(x, y, z0, r, sd) {
    const parts = [], zf = z0 - 0.07, n = 26;
    const duct = skin([sect(z0 + 0.002, y, 0.86 * r, 0.86 * r, [...Array(18).keys()].map((k) => k * 20), x), sect(zf - 0.02, y, 0.84 * r, 0.84 * r, [...Array(18).keys()].map((k) => k * 20), x)], '#3e444c');
    duct.faces = duct.faces.slice(0, 18).map((f) => ({ i: f.i, c: f.c })); // paroi intérieure de l'entrée d'air, vue des deux côtés
    parts.push(duct);
    const disc = { verts: [], faces: [{ i: [], c: '#1b1e23' }] };
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; disc.verts.push([x + 0.84 * r * Math.cos(a), y + 0.84 * r * Math.sin(a), zf - 0.02]); disc.faces[0].i.push(k); }
    parts.push(disc);
    for (let k = 0; k < n; k++) { // aube : du moyeu à la virole, en balayant un peu d'angle (vrillage)
      const a = k / n * Math.PI * 2 * sd, at = (rr, da) => [x + rr * Math.cos(a + da * sd), y + rr * Math.sin(a + da * sd), zf];
      parts.push({ verts: [at(0.3 * r, 0), at(0.82 * r, 0.05), at(0.82 * r, 0.14), at(0.3 * r, 0.09)], faces: [{ i: [0, 1, 2, 3], c: k % 2 ? '#59606a' : '#646c76' }] });
    }
    const ang = [...Array(10).keys()].map((k) => k * 36), C = (z, rr) => sect(z, y, rr, rr, ang, x);
    parts.push(skin([C(zf - 0.01, 0.3 * r), C(zf + 0.025, 0.22 * r), C(zf + 0.05, 0.1 * r), C(zf + 0.06, 0.015 * r)], (i, k) => (i === 1 && k % 5 === 0 ? '#2a2e34' : '#c9ced4')));
    return P.merge(...parts);
  }
  // Atterrisseur : jambe, balancier et roues par paires (dz : essieux le long du balancier).
  const wheel = (x, y, z, r) => P.transform(P.cyl(0, 0, r, r, -0.028, 0.028, '#22252a', 7), { rz: Math.PI / 2, t: [x, y, z] });
  // Roue vue de près : pneu à 14 pans, flanc plus clair qui déborde à peine, jante et moyeu.
  const roue = (x, y, z, r) => P.transform(P.merge(P.cyl(0, 0, r, r, -0.028, 0.028, '#22252a', 14), P.cyl(0, 0, r * 0.84, r * 0.84, -0.031, 0.031, '#34383e', 14),
    P.cyl(0, 0, r * 0.55, r * 0.55, -0.033, 0.033, '#a3aab2', 10), P.cyl(0, 0, r * 0.2, r * 0.2, -0.037, 0.037, '#6b737d', 6)), { rz: Math.PI / 2, t: [x, y, z] });
  // Tige de section carrée de a à b (vérins, contrefiches).
  function strut(a, b, w, c) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = d.map((v) => v / L);
    const ref = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const e1 = cr(u, ref), l1 = Math.hypot(...e1), n1 = e1.map((v) => v / l1), n2 = cr(u, n1);
    const ring = (p) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [0, 1, 2].map((k) => p[k] + w * (i * n1[k] + j * n2[k])));
    return skin([ring(a), ring(b)], c);
  }
  function gear(x, ytop, zc, axles, r, fine = false) {
    const yw = AV_SOL + r, S = '#9aa1a9', parts = [P.box([x - 0.022, yw, zc - 0.022], [x + 0.022, ytop, zc + 0.022], S)];
    if (axles.length > 1) parts.push(P.box([x - 0.018, yw - 0.016, zc + axles[0] - 0.03], [x + 0.018, yw + 0.016, zc + axles[axles.length - 1] + 0.03], S));
    for (const dz of axles) for (const dx of [-0.066, 0.066]) parts.push((fine ? roue : wheel)(x + dx, yw, zc + dz, r));
    if (fine) parts.push(P.cyl(x, zc, 0.024, 0.024, ytop - 0.2, ytop - 0.03, '#8f969e', 10), // fût de l'amortisseur
      P.box([x - 0.088, yw - 0.008, zc + axles[0] - 0.008], [x + 0.088, yw + 0.008, zc + axles[0] + 0.008], '#6b737d')); // essieu
    return P.merge(...parts);
  }
  const lamp = (p, c, s = 0.035) => P.box([p[0] - s, p[1] - s, p[2] - s], [p[0] + s, p[1] + s, p[2] + s], c, { e: true });
  const NAV = { rouge: '#ff3b30', vert: '#2fd35a', blanc: '#ffffff', phare: '#fff6c8' };

  // A350 (long-courrier bi-réacteur), livrée sobre sans nom ni logo : fuselage long et fin, nez arrondi et plongeant,
  // pare-brise noir en masque de raton laveur, hublots et portes, voilure en flèche à ailettes courbes, deux gros
  // réacteurs, dérive haute à bandeau bleu, carénages de volets, trains à bogies de 6 roues, feux.
  // o.lite : version lointaine (sans hublots ni carénages) ; o.chantier : en assemblage (apprêt vert, sans moteurs ni train) ;
  // o.face : gros plan de face (nez plus rond, pare-brise à 4 vitres, soufflantes à aubes et cônes, trappes de train).
  function a350(o = {}) {
    const lite = !!o.lite, ch = !!o.chantier, face = !!o.face && !lite && !ch, parts = [];
    const W = ch ? '#b2c78e' : '#f2f4f6', BELLY = ch ? '#a3b981' : '#d5dbe1', WIN = '#34404c', MASK = '#121519', DOOR = '#c2cad3', TAIL = ch ? '#e9ecef' : '#1f3d66';
    const WT = ch ? '#a9b1ba' : '#e6eaee', WB = ch ? '#98a0a9' : '#c7ced6';
    const angs = lite ? [0, 45, 90, 135, 180, 225, 270, 315] : face ? [0, 10, 20, 28, 42, 55, 62, 76, 88, 92, 104, 118, 125, 138, 152, 160, 170, 180, 198, 215, 233, 250, 270, 290, 308, 325, 342]
      : [0, 20, 28, 60, 90, 120, 152, 160, 180, 215, 250, 290, 325];
    const PANES = [[28, 55], [62, 88], [92, 118], [125, 152]], GLASS = '#3b5266', RADOME = '#e9ecef', SEAM = '#c4cbd3';
    const SEAMS = [[2.3, 2.315], [2.86, 2.875]]; // lignes de panneaux autour du nez
    const DENSE = face ? Array.from({ length: 22 }, (_, k) => Math.round((1.9 + k * 0.08) * 1000) / 1000).filter((z) => !SEAMS.some(([s0, s1]) => z >= s0 - 0.02 && z <= s1 + 0.02)) : []; // anneaux serrés : la caméra passe sous le nez
    const mid = angs.map((a, k) => (a + (k + 1 < angs.length ? angs[k + 1] : 360)) / 2);
    // sections [z, cy, rx, ry] : cône de queue relevé, tronçon cylindrique, nez qui plonge
    const KEYS = [[-3.92, 0.25, 0.035, 0.045], [-3.6, 0.2, 0.1, 0.13], [-3.0, 0.11, 0.22, 0.25], [-2.4, 0.04, 0.31, 0.33], [-1.8, 0, 0.34, 0.35],
      [2.6, 0, 0.34, 0.35], [2.95, -0.01, 0.33, 0.335], [3.15, -0.025, 0.305, 0.31], [3.42, -0.05, 0.25, 0.245], [3.62, -0.08, 0.17, 0.16], [3.76, -0.1, 0.08, 0.075]];
    if (face) KEYS.splice(7, 4, [3.15, -0.02, 0.305, 0.318], [3.42, -0.095, 0.25, 0.185], [3.62, -0.13, 0.17, 0.12], [3.76, -0.15, 0.07, 0.055]); // pare-brise plus droit
    const DOORS = [[2.66, 2.78], [1.15, 1.27], [-1.05, -0.93], [-2.25, -2.15]];
    const zs = [...new Set(KEYS.map((k) => k[0]).concat(lite ? [] : [...DOORS.flat(), 0.1, 2.0], face ? [3.05, 3.19, 3.3, 3.39, 3.52, 3.56, 3.69, ...SEAMS.flat(), ...DENSE] : []))].sort((a, b) => a - b);
    const keyAt = (z) => { let k = 0; while (k < KEYS.length - 2 && KEYS[k + 1][0] < z) k++; const a = KEYS[k], b = KEYS[k + 1], u = (z - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * u); };
    const fus = (z) => { const [cy, rx, ry] = keyAt(z); return sect(z, cy, rx, ry, angs); };
    const surf = (z, a, k = 1.006) => { const [cy, rx, ry] = keyAt(z); return [rx * k * Math.cos(a * DEG), cy + ry * k * Math.sin(a * DEG), z]; }; // point de la peau
    parts.push(skin(zs.map(fus), (i, k) => {
      const zm = (zs[i] + zs[i + 1]) / 2, a = mid[k], win = (a > 20 && a < 28) || (a > 152 && a < 160);
      if (face && zm > 3.19 && zm < 3.39 && PANES.some(([p0, p1]) => a > p0 && a < p1)) return zm < 3.26 && (a < 76 || a > 104) ? '#6f8ca5' : GLASS; // quatre vitres, reflet du ciel en haut
      if (zm > 3.15 && zm < 3.42 && a > 20 && a < 160) return MASK; // pare-brise
      if (face && zm > 3.56) return RADOME; // radôme, d'un blanc à peine différent, après son joint
      if (face && zm > 3.52) return '#c9d0d7';
      if (face && SEAMS.some(([s0, s1]) => zm > s0 && zm < s1)) return SEAM;
      if (!lite && zm > 2.95 && zm < 3.15 && ((a > 20 && a < 60) || (a > 120 && a < 160))) return MASK; // pointes du masque
      if (!lite && (a < 28 || (a > 152 && a < 180)) && DOORS.some(([d0, d1]) => zm > d0 && zm < d1)) return DOOR;
      if (!lite && win && zm > -2.6 && zm < 2.6) return WIN; // rangée de hublots
      return a > 215 && a < 325 ? BELLY : W;
    }));
    parts.push(ell([0, -0.25, 0.15], 0.27, 0.12, 1.15, BELLY, lite ? 6 : 8)); // carénage ventral
    if (face) { // détails du nez vus de près : rivets, sondes de Pitot, essuie-glaces
      const rivet = (z, a) => ({ verts: [surf(z - 0.004, a - 0.7), surf(z - 0.004, a + 0.7), surf(z + 0.004, a + 0.7), surf(z + 0.004, a - 0.7)], faces: [{ i: [0, 1, 2, 3], c: '#b3bac3' }] });
      for (const [z0] of SEAMS) for (let a = -30; a <= 210; a += 6) parts.push(rivet(z0 - 0.014, a));
      for (let a = 14; a <= 166; a += 5) parts.push(rivet(2.93, a));
      for (const [z, a] of [[3.2, -6], [3.27, -12], [3.2, 186], [3.27, 192]]) parts.push(strut(surf(z, a, 1), surf(z + 0.03, a, 1.16), 0.005, '#8a929b'));
      for (const [a0, a1] of [[72, 84], [108, 96]]) parts.push(strut(surf(3.378, a0, 1.012), surf(3.23, a1, 1.012), 0.004, '#0c0e10'));
      // dessous du nez, vu par en dessous : rivets tout autour, joint du radôme riveté, lignes de panneaux longitudinales
      for (const [z0] of SEAMS) for (let a = 216; a <= 324; a += 6) parts.push(rivet(z0 - 0.014, a));
      for (let a = 0; a < 360; a += 9) parts.push(rivet(3.5, a));
      const ligne = (a, z0, z1, c) => { for (let z = z0; z < z1 - 1e-6; z += 0.1) { const z2 = Math.min(z1, z + 0.1); parts.push({ verts: [surf(z, a - 0.5, 1.004), surf(z2, a - 0.5, 1.004), surf(z2, a + 0.5, 1.004), surf(z, a + 0.5, 1.004)], faces: [{ i: [0, 1, 2, 3], c }] }); } };
      for (const a of [238, 302]) ligne(a, 1.3, 3.45, SEAM);
      for (const a of [195, 345]) ligne(a, 1.6, 2.95, SEAM);
      for (let z = 1.4; z < 3.4; z += 0.07) for (const a of [234, 306]) parts.push(rivet(z, a));
      // sondes d'incidence (petites girouettes) et antennes en lame sous le ventre
      for (const a of [-20, 200]) parts.push(strut(surf(3.05, a, 1), surf(3.0, a, 1.12), 0.008, '#6b737d'));
      for (const [z, h] of [[2.15, 0.07], [1.5, 0.05], [0.95, 0.06], [-1.6, 0.05]]) { const b = surf(z, 270, 1); parts.push(P.box([-0.005, b[1] - h, z - 0.04], [0.005, b[1], z + 0.03], '#dfe3e7')); }
      parts.push(P.box([-0.1, -0.357, 2.48], [0.1, -0.343, 3.0], '#24282e')); // logement du train avant, ouvert
    }
    // voilure : flèche de 32°, cassure du bord de fuite, dièdre, ailette qui se recourbe vers le haut
    const WING = [[0.25, 1.05, -0.55, 0.075], [1.35, 0.35, -0.75, 0.05], [3.55, -1.02, -1.32, 0.02]], yw = (x) => -0.2 + 0.07 * x;
    const WL = lite ? [[3.8, 0.35, -1.38, -1.52, 0.01, 85]] : [[3.7, 0.05, -1.12, -1.39, 0.016, 35], [3.79, 0.17, -1.23, -1.45, 0.013, 68], [3.83, 0.4, -1.42, -1.53, 0.01, 88]];
    for (const sd of [-1, 1]) {
      parts.push(wingSide(sd, WING, WL, yw, [WT, WB, TAIL]));
      if (!lite) for (const x of [0.95, 1.85, 2.7]) { // carénages des rails de volets, sous le bord de fuite
        const [, , zte, t] = wingAt(WING, x), yb = yw(x) - t * 0.5, pod = (z, w, h) => [[sd * x + w, yb, z], [sd * x, yb + 0.01, z], [sd * x - w, yb, z], [sd * x, yb - h, z]];
        parts.push(skin([pod(zte + 0.32, 0.008, 0.01), pod(zte + 0.05, 0.03, 0.05), pod(zte - 0.24, 0.008, 0.012)], WB));
      }
      if (!ch) { // réacteur et son mât
        const xe = 1.2, ze = wingAt(WING, xe)[1] + 0.52;
        const nac = nacelle(sd * xe, -0.42, ze, 0.2, 0.68, lite ? 6 : face ? 18 : 10, [W, '#b4bcc6', '#262a31', '#868d96']);
        if (face) nac.faces = nac.faces.filter((f) => f.c !== '#262a31'); // entrée d'air ouverte sur la soufflante
        parts.push(nac);
        if (face) parts.push(soufflante(sd * xe, -0.42, ze, 0.2, sd));
        parts.push(P.box([sd * xe - 0.025, -0.25, ze - 0.64], [sd * xe + 0.025, yw(xe) - 0.02, ze - 0.12], W));
      }
      parts.push(skin([foil(sd * 0.12, 0.2, -2.85, -3.55, 0.03), foil(sd * 1.6, 0.3, -3.5, -3.8, 0.012)], (i, k) => (k < 2 ? WT : WB))); // empennage horizontal
    }
    parts.push(skin([finR(0, 0.25, -1.9, -3.8, 0.03), finR(0, 0.42, -2.6, -3.8, 0.045), finR(0, 0.85, -2.95, -3.82, 0.04), finR(0, 1.38, -3.42, -3.88, 0.02)], (i) => (i ? TAIL : W))); // dérive
    if (!ch && o.gear !== false) {
      if (lite) parts.push(gear(0.5, -0.2, -0.4, [0], 0.075), gear(-0.5, -0.2, -0.4, [0], 0.075), gear(0, -0.3, 2.75, [0], 0.055));
      else parts.push(gear(0.5, -0.2, -0.4, [-0.17, 0, 0.17], 0.075, face), gear(-0.5, -0.2, -0.4, [-0.17, 0, 0.17], 0.075, face), gear(0, -0.3, 2.75, [0], 0.055, face));
      if (face) { // contrefiches et vérins, phares d'atterrissage et de virage sur les jambes
        parts.push(strut([0, -0.5, 2.75], [0, -0.32, 2.5], 0.012, '#9aa1a9'), strut([0.03, -0.45, 2.75], [0.03, -0.31, 2.95], 0.008, '#c3c9d0'));
        for (const sd of [-1, 1]) parts.push(strut([sd * 0.5, -0.45, -0.4], [sd * 0.32, -0.24, -0.4], 0.013, '#9aa1a9'), strut([sd * 0.5, -0.36, -0.37], [sd * 0.6, -0.22, -0.3], 0.009, '#c3c9d0'),
          lamp([sd * 0.5, -0.33, -0.36], NAV.phare, 0.018)); // trappes ouvertes du train avant et des trains principaux, phare de roulage sur la jambe avant
        for (const sd of [-1, 1]) parts.push(P.box([sd * 0.1 - 0.006, -0.47, 2.55], [sd * 0.1 + 0.006, -0.3, 2.98], WT), P.box([sd * 0.62 - 0.006, -0.42, -0.62], [sd * 0.62 + 0.006, -0.24, -0.18], WT));
        // phares de la jambe avant : roulage au centre, virage de part et d'autre, verres ronds dans un boîtier sombre
        const verre = (x, y, r) => { const m = P.transform(P.cyl(0, 0, r, r, 0, 0.004, o.eteints ? '#6c737b' : NAV.phare, 10), { rx: Math.PI / 2, t: [x, y, 2.8] }); if (!o.eteints) m.faces.forEach((f) => { f.e = true; }); return m; }; // o.eteints : phares de la jambe avant éteints
        parts.push(P.box([-0.052, -0.435, 2.78], [0.052, -0.405, 2.797], '#3a3f46'));
        for (const [x, r] of [[0, 0.011], [-0.034, 0.008], [0.034, 0.008]]) parts.push(P.transform(P.cyl(0, 0, r * 1.35, r * 1.35, 0, 0.004, '#8a929b', 10), { rx: Math.PI / 2, t: [x, -0.42, 2.797] }), verre(x, -0.42, r));
        for (const sd of [-1, 1]) for (const z of [2.6, 2.78, 2.93]) parts.push(P.box([sd * 0.1 - 0.012, -0.33, z - 0.012], [sd * 0.1 + 0.012, -0.31, z + 0.012], '#6b737d')); // charnières des trappes
        parts.push(strut([0, -0.47, 2.775], [0, -0.43, 2.81], 0.007, '#8a929b'), strut([0, -0.43, 2.81], [0, -0.39, 2.775], 0.007, '#8a929b')); // compas
        parts.push(P.cyl(0, 2.75, 0.026, 0.026, -0.52, -0.46, '#e8ecf0', 8)); // tige chromée de l'amortisseur
      }
    }
    if (!ch && !lite) { // feux de navigation (rouge à gauche, vert à droite), anticollision, phares d'atterrissage
      parts.push(lamp([3.6, yw(3.55) + 0.02, -1.06], NAV.rouge), lamp([-3.6, yw(3.55) + 0.02, -1.06], NAV.vert), lamp([0, 0.27, -3.95], NAV.blanc, 0.03),
        lamp([0, 0.37, 0.4], NAV.rouge, 0.03), lamp([0, -0.37, -0.7], NAV.rouge, 0.03), ...(face ? [] : [lamp([0, -0.42, 2.79], NAV.phare, 0.04)]), // de près : phares ronds de la jambe avant
       
        lamp([0.6, yw(0.6), wingAt(WING, 0.6)[1] + 0.01], NAV.phare), lamp([-0.6, yw(0.6), wingAt(WING, 0.6)[1] + 0.01], NAV.phare));
    }
    return P.merge(...parts);
  }
  // Position des phares d'atterrissage de l'A350, pour un halo dessiné par la scène.
  a350.phares = [[0, -0.42, 2.79], [0.6, -0.158, 0.8], [-0.6, -0.158, 0.8]];
  // Feux de l'A350 : navigation (rouge à gauche de l'avion, en +x ; vert à droite), anticollision dessus et dessous.
  a350.feux = { rouge: [3.6, 0.07, -1.06], vert: [-3.6, 0.07, -1.06], anticoDessus: [0, 0.37, 0.4], anticoDessous: [0, -0.37, -0.7], roulage: [0, -0.42, 2.805],
    atterrissage: [[0.5, -0.33, -0.36], [-0.5, -0.33, -0.36], [0.034, -0.42, 2.805], [-0.034, -0.42, 2.805]] };

  // Beluga (cargo géant), sans nom ni logo : soute bombée au-dessus d'un fuselage d'avion de ligne, poste de pilotage bas
  // sous la bosse, porte de soute frontale (joint), yeux et sourire peints, dérive, ailettes verticales en bout
  // d'empennage, deux réacteurs, ailettes de voilure, trains à bogies de 4 roues.
  function beluga() {
    const W = '#f2f4f6', BELLY = '#d5dbe1', WT = '#e6eaee', WB = '#c7ced6', DARK = '#121519', SMILE = '#1d3c78', SEAM = '#9fa9b4', parts = [];
    const angs = [0, 30, 60, 90, 120, 150, 180, 215, 250, 290, 325], mid = angs.map((a, k) => (a + (k + 1 < angs.length ? angs[k + 1] : 360)) / 2);
    const LOW = [[-3.75, 0.3, 0.04, 0.05], [-3.4, 0.24, 0.12, 0.14], [-2.8, 0.12, 0.24, 0.26], [-2.2, 0.02, 0.3, 0.31], [0.4, 0, 0.3, 0.31],
      [2.7, 0, 0.3, 0.31], [3.05, -0.01, 0.29, 0.3], [3.3, -0.03, 0.26, 0.265], [3.52, -0.06, 0.2, 0.2], [3.68, -0.09, 0.12, 0.12], [3.78, -0.11, 0.04, 0.045]];
    parts.push(skin(LOW.map(([z, cy, rx, ry]) => sect(z, cy, rx, ry, angs)), (i, k) => {
      const z0 = LOW[i][0], a = mid[k];
      if (z0 === 3.3 && a > 30 && a < 150) return DARK; // vitres du poste
      if ((z0 === 3.3 && (a > 180 && a < 215 || a > 325)) || (z0 === 3.52 && a > 215 && a < 325)) return SMILE; // sourire peint
      return a > 215 && a < 325 ? BELLY : W;
    }));
    // soute : section en ampoule, plus large que le fuselage, dôme avant arrondi, joint de la porte frontale
    const bangs = [...Array(12).keys()].map((k) => k * 30);
    const bulb = (z, cy, rx, ry) => bangs.map((a) => { const c = Math.cos(a * DEG), s = Math.sin(a * DEG), lo = s < 0; return [rx * c * (lo ? 1 + 0.45 * s : 1), cy + (lo ? ry * 0.85 : ry) * s, z]; });
    const BUL = [[3.3, 0.33, 0.12, 0.12], [3.22, 0.35, 0.3, 0.29], [3.05, 0.37, 0.44, 0.44], [2.82, 0.38, 0.52, 0.52], [2.77, 0.38, 0.525, 0.525],
      [2.3, 0.38, 0.56, 0.56], [-1.3, 0.38, 0.56, 0.56], [-2.3, 0.4, 0.42, 0.46], [-3.05, 0.43, 0.2, 0.28], [-3.5, 0.46, 0.06, 0.12]];
    parts.push(skin(BUL.map(([z, cy, rx, ry]) => bulb(z, cy, rx, ry)), (i) => (i === 3 ? SEAM : W)));
    for (const sd of [-1, 1]) { // yeux peints sur le dôme, au-dessus du poste
      parts.push(ell([sd * 0.27, 0.55, 3.13], 0.04, 0.065, 0.06, DARK, 6), lamp([sd * 0.29, 0.585, 3.17], '#ffffff', 0.012));
    }
    parts.push(ell([0, -0.22, 0.1], 0.26, 0.11, 1.1, BELLY, 8));
    const WING = [[0.25, 0.9, -0.6, 0.07], [1.3, 0.25, -0.78, 0.05], [3.35, -1.05, -1.3, 0.02]], yw = (x) => -0.18 + 0.07 * x;
    const WL = [[3.42, 0.07, -1.15, -1.33, 0.015, 30], [3.5, 0.4, -1.33, -1.45, 0.01, 75]];
    for (const sd of [-1, 1]) {
      parts.push(wingSide(sd, WING, WL, yw, [WT, WB, WT]));
      const xe = 1.15, ze = wingAt(WING, xe)[1] + 0.5;
      parts.push(nacelle(sd * xe, -0.36, ze, 0.16, 0.72, 10, [W, '#b4bcc6', '#262a31', '#868d96']));
      parts.push(P.box([sd * xe - 0.022, -0.22, ze - 0.66], [sd * xe + 0.022, yw(xe) - 0.02, ze - 0.12], W));
      parts.push(skin([foil(sd * 0.1, 0.2, -2.95, -3.6, 0.03), foil(sd * 1.35, 0.26, -3.4, -3.72, 0.014)], (i, k) => (k < 2 ? WT : WB))); // empennage horizontal
      parts.push(skin([finR(sd * 1.36, 0.08, -3.28, -3.72, 0.015), finR(sd * 1.36, 0.62, -3.5, -3.76, 0.012)], W)); // ailettes verticales
      parts.push(gear(sd * 0.48, -0.18, -0.4, [-0.1, 0.1], 0.075));
      parts.push(lamp([sd * 3.45, yw(3.35) + 0.02, -1.08], sd > 0 ? NAV.rouge : NAV.vert));
    }
    parts.push(skin([finR(0, 0.55, -2.2, -3.6, 0.03), finR(0, 0.95, -2.95, -3.72, 0.04), finR(0, 1.63, -3.4, -3.85, 0.02)], W)); // dérive
    parts.push(gear(0, -0.25, 2.8, [0], 0.055), lamp([0, 0.95, 0.2], NAV.rouge, 0.03), lamp([0, -0.33, -0.6], NAV.rouge, 0.03));
    return P.merge(...parts);
  }

  // Avion par type : 'a350', 'beluga', ou 'a380' (gros porteur générique à deux ponts et quatre moteurs, sans train).
  function plane(kind) {
    if (kind === 'a350') return a350();
    if (kind === 'beluga') return beluga();
    const W = '#eef2f5', G = '#b9c2cc', parts = [ell([0, 0, 0], 0.42, 0.52, 3.7, W, 8), ell([0, 0.08, 3.4], 0.22, 0.12, 0.2, '#20262e', 6)];
    const wing = [[0, 0.9], [3.6, -0.9], [3.6, -1.4], [0, -0.6]];
    for (const sd of [-1, 1]) {
      parts.push(P.transform(P.prism(wing.map(([x, z]) => [x * sd, z]), -0.04, 0.04, W), { rx: Math.PI / 2, t: [0, -0.15, 0] }));
      for (const x of [1.2, 2.4]) parts.push(P.transform(P.cyl(0, 0, 0.17, 0.15, -0.55, 0.4, G, 8), { rx: Math.PI / 2, t: [x * sd, -0.38, 0.4 - x * 0.45] }));
      parts.push(P.transform(P.prism([[0, -2.9], [1.3 * sd, -3.6], [1.3 * sd, -3.8], [0, -3.5]], -0.03, 0.03, W), { rx: Math.PI / 2, t: [0, 0.15, 0] })); // empennage
    }
    parts.push(P.transform(P.prism([[-2.6, 0.2], [-3.7, 1.25], [-3.95, 1.25], [-3.6, 0.2]], -0.03, 0.03, W), { ry: -Math.PI / 2 })); // dérive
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

  // Coupé sportif à moteur arrière, ligne fastback : capot plongeant entre deux ailes bombées qui portent les phares
  // ronds, pare-brise incliné, pavillon qui file jusqu'au capot moteur, hanches larges, vitres latérales avec custode,
  // bandeau lumineux arrière, aileron mobile un peu sorti. Aucun logo, nom ni écusson. Avance vers +z, 4,56 m de long ;
  // le côté conducteur est vers +x. o = { color, wheel (angle de roulement, rad, pour un rayon de 0,34 m), lights (phares
  // allumés), lod (1 : version lointaine, vitres pleines, sans habitacle) }.
  // La caisse est un loft de sections (9 points par demi-section, du dessous au milieu du toit) ; les vitres sont des
  // ouvertures sur l'habitacle, teintées ensuite en 2D par coupe.vernis grâce aux indices de sommets de `marks`.
  const COUPE = {
    YC: [[2.28, 0.45], [2.24, 0.53], [2.14, 0.575], [2.0, 0.605], [1.8, 0.64], [1.4, 0.7], [1.0, 0.77], [0.76, 0.83], [0.45, 1.03], [0.12, 1.225], [-0.15, 1.285], [-0.45, 1.272], [-0.75, 1.215], [-1.05, 1.13], [-1.35, 1.05], [-1.6, 1.0], [-1.9, 0.968], [-2.1, 0.93], [-2.2, 0.88], [-2.25, 0.83], [-2.28, 0.775]],
    YB: [[2.28, 0.3], [2.24, 0.19], [2.1, 0.15], [-2.1, 0.15], [-2.24, 0.22], [-2.28, 0.3]],
    W: [[2.28, 0.6], [2.24, 0.78], [2.14, 0.855], [2.0, 0.885], [1.6, 0.905], [1.2, 0.91], [0.8, 0.895], [0.3, 0.884], [-0.3, 0.888], [-0.7, 0.915], [-1.0, 0.95], [-1.25, 0.965], [-1.6, 0.955], [-1.95, 0.925], [-2.12, 0.885], [-2.22, 0.83], [-2.28, 0.75]],
    Y5: [[2.28, 0.48], [2.24, 0.56], [2.14, 0.65], [2.0, 0.745], [1.85, 0.79], [1.5, 0.815], [1.2, 0.822], [0.9, 0.835], [0.76, 0.852], [0.3, 0.868], [-0.4, 0.885], [-0.9, 0.912], [-1.2, 0.93], [-1.5, 0.935], [-1.8, 0.925], [-2.0, 0.905], [-2.15, 0.865], [-2.22, 0.815], [-2.28, 0.76]],
    W5: [[2.28, 0.5], [2.14, 0.63], [2.0, 0.665], [1.5, 0.675], [1.0, 0.69], [0.76, 0.74], [0.6, 0.765], [-0.4, 0.775], [-0.9, 0.78], [-1.2, 0.78], [-1.6, 0.78], [-2.0, 0.75], [-2.2, 0.68], [-2.28, 0.6]],
    W7: [[2.28, 0.3], [2.14, 0.36], [1.5, 0.4], [0.83, 0.47], [0.76, 0.6], [0.12, 0.54], [-0.4, 0.545], [-0.9, 0.53], [-1.2, 0.52], [-1.6, 0.52], [-2.0, 0.5], [-2.2, 0.47], [-2.28, 0.42]],
    Y7: [[2.28, -0.01], [0.83, -0.01], [0.76, -0.03], [-1.0, -0.035], [-1.3, -0.02], [-2.28, -0.02]],
    // stations le long de z ; celles des passages de roue (|z − zc| ≤ R) creusent l'arche
    Z: [2.28, 2.24, 2.14, 2.02, 1.88, 1.615, 1.61, 1.45, 1.22, 0.99, 0.83, 0.825, 0.76, 0.45, 0.12, -0.15, -0.38, -0.44, -0.62, -0.805, -0.81, -0.98, -1.23, -1.48, -1.65, -1.655, -1.8, -1.95, -2.08, -2.18, -2.24, -2.28],
    ROUES: [{ z: 1.22, R: 0.33, A: 0.39, x: 0.78, w: 0.245 }, { z: -1.23, R: 0.35, A: 0.42, x: 0.785, w: 0.305 }],
  };
  const tab = (T, z) => {
    if (z >= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (z >= T[i][0]) { const [z0, a] = T[i - 1], [z1, b] = T[i]; return a + (b - a) * (z - z0) / (z1 - z0); }
    return T[T.length - 1][1];
  };
  // Demi-section à la station z (côté +x) : dessous au milieu, dessous au bord, bas de caisse, flanc le plus large,
  // épaule, crête d'aile ou ligne de ceinture, haut de vitre, bord du toit (ou du capot), milieu du toit.
  function coupeSection(z) {
    const yc = tab(COUPE.YC, z), yb = tab(COUPE.YB, z), W = tab(COUPE.W, z), y5 = tab(COUPE.Y5, z), w5 = tab(COUPE.W5, z);
    const p4 = [W - 0.045, y5 - 0.065], p7 = [tab(COUPE.W7, z), yc + tab(COUPE.Y7, z)], p5 = [w5, y5];
    let p3 = [W, Math.min(0.56, p4[1] - 0.04)], p2 = [W - 0.03, Math.min(0.34, p3[1] - 0.06)], p1 = [W - 0.1, yb];
    const r = COUPE.ROUES.find((q) => Math.abs(z - q.z) <= q.A + 1e-9);
    if (r) { // passage de roue : paroi intérieure noire, lèvre de l'aile au-dessus de la roue
      const ya = r.R + Math.sqrt(Math.max(0, r.A * r.A - (z - r.z) ** 2));
      p1 = [0.56, yb]; p2 = [0.56, ya]; p3 = [W - 0.01, ya + 0.012];
      if (p4[1] < p3[1] + 0.015) p4[1] = p3[1] + 0.015;
    }
    // haut de vitre : montant fin (5 cm) sous le bord du toit dans l'habitacle, la custode se referme en pointe à l'arrière
    const cab = z <= 0.76 && z >= -1.0, d = Math.hypot(p5[0] - p7[0], p5[1] - p7[1]) || 1;
    const k = !cab ? 0.5 : z < -0.9 ? 0.85 : Math.min(0.5, 0.045 / d);
    const p6 = [p7[0] + (p5[0] - p7[0]) * k, p7[1] + (p5[1] - p7[1]) * k];
    return { pts: [[0, yb], p1, p2, p3, p4, p5, p6, p7, [0, yc]], arch: r };
  }
  const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

  // Roue (axe x) au centre (cx, cy, cz), flanc extérieur du côté sd : pneu, jante à cinq doubles branches qui tournent
  // (angle rot), moyeu sans écusson, disque et étrier de frein (fixe, en haut vers l'arrière).
  function coupeRoue(cx, cy, cz, sd, q, rot, lite) {
    const verts = [[cx, cy, cz]], faces = [], ci = 0, R = q.R, Rr = R - 0.1, h = q.w / 2;
    const at = (a, r, th) => [cx + sd * a, cy + r * Math.cos(th), cz + r * Math.sin(th)];
    const add = (pts, c, e) => { const o = verts.length; verts.push(...pts); faces.push({ i: pts.map((_, k) => o + k), c, ci, e }); };
    const n = lite ? 8 : 12;
    const prof = [[-h, Rr], [-h, R], [h, R], [h, Rr]], cols = ['#202125', '#17181b', '#202125'];
    for (let b = 0; b < 3; b++) for (let m = 0; m < n; m++) {
      const t0 = 2 * Math.PI * m / n, t1 = 2 * Math.PI * (m + 1) / n, [a0, r0] = prof[b], [a1, r1] = prof[b + 1];
      add([at(a0, r0, t0), at(a0, r0, t1), at(a1, r1, t1), at(a1, r1, t0)], cols[b]);
    }
    if (lite) { add([...Array(8).keys()].map((m) => at(h - 0.01, Rr, rot + m * Math.PI / 4)), '#b9bec5'); return { verts, faces }; }
    for (let m = 0; m < n; m++) { // lèvre de la jante
      const t0 = 2 * Math.PI * m / n, t1 = 2 * Math.PI * (m + 1) / n;
      add([at(h - 0.012, Rr, t0), at(h - 0.012, Rr, t1), at(h - 0.02, Rr - 0.03, t1), at(h - 0.02, Rr - 0.03, t0)], '#c9ced5');
    }
    for (let m = 0; m < 8; m++) { // disque de frein, derrière les branches
      const t0 = m * Math.PI / 4, t1 = (m + 1) * Math.PI / 4;
      add([at(h - 0.085, 0.07, t0), at(h - 0.085, 0.07, t1), at(h - 0.085, Rr - 0.04, t1), at(h - 0.085, Rr - 0.04, t0)], '#7d8188');
    }
    // étrier : pavé dans le repère (axe, rayon, tangente), en haut vers l'arrière
    const th = -0.8, u = [Math.cos(th), Math.sin(th)], v = [-Math.sin(th), Math.cos(th)];
    const cal = P.box([h - 0.08, Rr - 0.1, -0.07], [h - 0.035, Rr - 0.025, 0.07], '#d6a422');
    const o = verts.length;
    verts.push(...cal.verts.map(([a, r, t]) => [cx + sd * a, cy + r * u[0] + t * v[0], cz + r * u[1] + t * v[1]]));
    faces.push(...cal.faces.map((f) => ({ ...f, i: f.i.map((k) => k + o), ci: f.ci + o })));
    for (let s = 0; s < 5; s++) for (const dt of [-0.13, 0.13]) { // doubles branches, en creux vers le moyeu
      const t = rot + 2 * Math.PI * s / 5 + dt, wi = 0.018 / 0.07, wo = 0.024 / (Rr - 0.03);
      add([at(h - 0.05, 0.07, t - wi), at(h - 0.05, 0.07, t + wi), at(h - 0.018, Rr - 0.03, t + wo), at(h - 0.018, Rr - 0.03, t - wo)], '#d3d7dd');
    }
    add([...Array(6).keys()].map((m) => at(h - 0.045, 0.075, rot + m * Math.PI / 3)), '#a9aeb5'); // moyeu
    add([...Array(6).keys()].map((m) => at(h - 0.04, 0.035, rot + m * Math.PI / 3 + 0.5)), '#2a2b2f'); // cache-moyeu uni
    return { verts, faces };
  }

  function coupe(o = {}) {
    const C = o.color || '#b8262b', lite = o.lod === 1, rot = o.wheel || 0, K = '#16171a', GL = '#27323c';
    const CD = shade(C, 0.62), Z = COUPE.Z, NS = Z.length, verts = [], faces = [], marks = { vitres: [], phares: [], lignes: {} };
    const secs = Z.map((z) => coupeSection(z));
    // loft : 16 sommets par station (côté +x : points 0 à 8 ; côté −x : points 7 à 1 en miroir)
    secs.forEach((s, i) => { for (let j = 0; j < 16; j++) { const [x, y] = s.pts[j <= 8 ? j : 16 - j]; verts.push([j <= 8 ? x : -x, y, Z[i]]); } });
    const V = (i, k, sd) => i * 16 + (sd > 0 || k === 0 || k === 8 ? k : 16 - k);
    const ouvert = (zm, b) => !lite && ((b === 5 && ((zm < 0.76 && zm > -0.38) || (zm < -0.44 && zm > -0.98))) || (b === 7 && ((zm < 0.76 && zm > 0.12) || (zm < -0.62 && zm > -1.48))));
    const couleur = (i, b, zm) => {
      const arch = secs[i].arch || secs[i + 1].arch;
      if (b === 0) return K;
      if ((b === 1 || b === 2) && arch) return b === 1 ? '#0e0f11' : CD;
      if (b <= 2 && (i === 0 || i === NS - 2)) return K; // prises d'air avant, diffuseur
      if (b === 5 && zm < -0.38 && zm > -0.44) return K; // montant entre porte et custode
      if (b === 5 && ((zm < 0.76 && zm > -0.38) || (zm < -0.44 && zm > -0.98))) return GL;
      if (b === 6 && zm < 0.12 && zm > -0.9) return K; // joint au-dessus des vitres
      if (b === 7 && ((zm < 0.76 && zm > 0.12) || (zm < -0.62 && zm > -1.48))) return GL;
      if (b === 7 && zm < -1.48 && zm > -1.8) return '#26282c'; // grille du capot moteur
      return C;
    };
    for (let i = 0; i < NS - 1; i++) {
      const zm = (Z[i] + Z[i + 1]) / 2, c0 = verts.length;
      verts.push([0, 0.45, zm], [0, -0.6, zm]); // centres : flancs et dessous, dessus (creux du capot entre les ailes)
      const r = secs[i].arch || secs[i + 1].arch;
      let lip = c0;
      if (r) { // la lèvre de l'arche regarde vers l'axe de la roue
        const dz = zm - r.z, ph = Math.atan2(dz, Math.sqrt(Math.max(0, r.A * r.A - dz * dz)));
        lip = verts.length; verts.push([0.8, r.R + 1.8 * r.A * Math.cos(ph), r.z + 1.8 * r.A * Math.sin(ph)], [-0.8, r.R + 1.8 * r.A * Math.cos(ph), r.z + 1.8 * r.A * Math.sin(ph)]);
      }
      for (let j = 0; j < 16; j++) {
        const b = j < 8 ? j : 15 - j, sd = j < 8 ? 1 : -1;
        if (ouvert(zm, b)) continue;
        const ci = r && b === 2 ? lip + (sd > 0 ? 0 : 1) : b >= 5 ? c0 + 1 : c0;
        faces.push({ i: [i * 16 + j, i * 16 + (j + 1) % 16, (i + 1) * 16 + (j + 1) % 16, (i + 1) * 16 + j], c: couleur(i, b, zm), ci });
      }
    }
    // bouts : nez et poupe fermés
    for (const [i, cz] of [[0, Z[0] - 0.05], [NS - 1, Z[NS - 1] + 0.05]]) {
      const c0 = verts.length; verts.push([0, 0.5, cz]);
      faces.push({ i: [...Array(16).keys()].map((j) => i * 16 + j), c: C, ci: c0 });
    }
    const S = (z) => Z.indexOf(z);
    // vitres (indices de sommets) : contour, deux bords opposés pour les reflets, sommets repères (centre, normale)
    const vitre = (poly, A, B, out) => {
      const c = [0, 1, 2].map((k) => poly.reduce((s, ix) => s + verts[ix][k], 0) / poly.length), m = verts.length;
      verts.push(c, [c[0] + out[0] * 0.3, c[1] + out[1] * 0.3, c[2] + out[2] * 0.3]);
      marks.vitres.push({ poly, A, B, c: m, n: m + 1 });
    };
    for (const sd of [1, -1]) {
      for (const L of [[0.76, 0.45, 0.12, -0.15, -0.38], [-0.44, -0.62, -0.805, -0.81, -0.98]]) {
        const A = L.map((z) => V(S(z), 5, sd)), B = L.map((z) => V(S(z), 6, sd));
        vitre(A.concat(B.slice().reverse()), A, B, [sd, 0.45, 0]);
      }
      marks.lignes[sd] = { epaule: Z.map((z, i) => V(i, 4, sd)), toit: Z.filter((z) => z <= 0.12 && z >= -1.95).map((z) => V(S(z), 7, sd)) };
    }
    const vitreLarge = (f, mids, b, out) => {
      const row = (i) => [V(i, 7, 1), V(i, 8, 1), V(i, 7, -1)];
      vitre([...row(f), ...mids.map((i) => V(i, 7, -1)), ...row(b).reverse(), ...mids.slice().reverse().map((i) => V(i, 7, 1))], row(f), row(b), out);
    };
    vitreLarge(S(0.76), [S(0.45)], S(0.12), [0, 0.6, 1]); // pare-brise
    vitreLarge(S(-0.62), [S(-0.805), S(-0.81), S(-0.98), S(-1.23)], S(-1.48), [0, 0.8, -1]); // lunette
    const parts = [{ verts, faces }];
    const side = (pts, x0, x1, c) => P.transform(P.prism(pts.map(([z, y]) => [-z, y]), x0, x1, c), { ry: Math.PI / 2 });
    const basis = (nv) => { // deux vecteurs unitaires orthogonaux à nv
      const u = [nv[2], 0, -nv[0]], ul = Math.hypot(...u) || 1; u.forEach((_, k) => { u[k] /= ul; });
      return [u, [nv[1] * u[2] - nv[2] * u[1], nv[2] * u[0] - nv[0] * u[2], nv[0] * u[1] - nv[1] * u[0]]];
    };
    const disc = (c, nv, r, n, col, e, ph = 0) => { // disque de normale nv
      const [u, w] = basis(nv);
      const pts = [...Array(n).keys()].map((k) => { const a = ph + 2 * Math.PI * k / n; return [0, 1, 2].map((d) => c[d] + r * (Math.cos(a) * u[d] + Math.sin(a) * w[d])); });
      return { verts: pts, faces: [{ i: pts.map((_, k) => k), c: col, e }] };
    };
    const along = (c, nv, d) => [c[0] + nv[0] * d, c[1] + nv[1] * d, c[2] + nv[2] * d];
    for (const sd of [-1, 1]) {
      // phares ronds au bout des ailes : cerclage, verre, projecteur, quatre feux de jour
      const nv = [sd * 0.2, 0.42, 0.88], nl = Math.hypot(...nv), n = nv.map((x) => x / nl), c = [sd * 0.645, 0.665, 2.11];
      parts.push(disc(along(c, n, 0.004), n, 0.132, 12, '#1f2126'), disc(along(c, n, 0.012), n, 0.116, 12, o.lights ? '#fff2cf' : '#cdd6de', o.lights));
      if (!lite) {
        parts.push(disc(along(c, n, 0.016), n, 0.042, 8, o.lights ? '#ffffff' : '#8e98a2', o.lights));
        const [u, w] = basis(n), c2 = along(c, n, 0.017);
        for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; parts.push(disc([0, 1, 2].map((d) => c2[d] + 0.078 * (Math.cos(a) * u[d] + Math.sin(a) * w[d])), n, 0.02, 4, '#f4f8ff', true, a)); }
      }
      const m = verts.length; verts.push(c, along(c, n, 0.4)); marks.phares.push({ c: m, n: m + 1 });
      // feux arrière aux extrémités du bandeau, clignotants avant
      parts.push(P.box([sd * 0.5, 0.665, -2.296], [sd * 0.68, 0.735, -2.27], '#b81d24', { e: true }));
      parts.push(P.box([sd * 0.42, 0.42, 2.255], [sd * 0.7, 0.445, 2.285], o.lights ? '#ffe6b0' : '#e8e0d0', { e: o.lights }));
      if (lite) continue;
      // rétroviseur sur la porte, poignée affleurante, joints de portière
      parts.push(M_ell([sd * 0.97, 0.94, 0.56], 0.1, 0.055, 0.07, C), P.box([Math.min(sd * 0.86, sd * 0.94), 0.89, 0.54], [Math.max(sd * 0.86, sd * 0.94), 0.915, 0.6], C));
      parts.push({ verts: [[sd * 0.874, 0.735, -0.02], [sd * 0.874, 0.735, -0.19], [sd * 0.872, 0.757, -0.19], [sd * 0.872, 0.757, -0.02]], faces: [{ i: [0, 1, 2, 3], c: CD }] });
      for (const zg of [0.79, -0.4]) {
        const s = coupeSection(zg).pts, pts = [2, 3, 4, 5].map((k) => [sd * (s[k][0] + 0.005), s[k][1], zg]);
        const vs = pts.flatMap((p) => [p, [p[0], p[1], p[2] - 0.014]]);
        parts.push({ verts: vs, faces: [0, 1, 2].map((k) => ({ i: [2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2], c: CD })) });
      }
    }
    // bandeau lumineux arrière continu, diffuseur, sorties d'échappement
    parts.push(P.box([-0.66, 0.69, -2.292], [0.66, 0.718, -2.272], '#d0242a', { e: true }));
    parts.push(P.box([-0.6, 0.18, -2.3], [0.6, 0.29, -2.2], K));
    for (const x of [-0.14, 0.14]) parts.push(P.transform(P.cyl(0, 0, 0.048, 0.048, 0, 0.075, '#9da2a8', 8), { rx: -Math.PI / 2, t: [x, 0.33, -2.25] }), disc([x, 0.33, -2.327], [0, 0, -1], 0.036, 8, '#0c0c0d'));
    // aileron mobile, légèrement sorti, sur deux montants
    parts.push(side([[-1.83, 0.985], [-2.12, 1.0], [-2.15, 1.022], [-2.09, 1.018]], -0.58, 0.58, C));
    for (const x of [-0.3, 0.3]) parts.push(P.box([x - 0.02, 0.93, -2.02], [x + 0.02, 0.995, -1.96], K));
    // roues
    for (const q of COUPE.ROUES) for (const sd of [-1, 1]) parts.push(coupeRoue(sd * q.x, q.R, q.z, sd, q, rot * 0.34 / q.R, lite));
    if (lite) {
      for (const v of marks.vitres) parts.push({ verts: v.poly.map((ix) => verts[ix]), faces: [{ i: v.poly.map((_, k) => k), c: GL }] });
    } else {
      // habitacle : panneaux de portes (découpés comme la caisse), plancher, planche de bord, sièges baquets, volant,
      // conducteur générique, places arrière
      const IN = '#2a2524', SEAT = '#5a3524';
      const cab = Z.filter((z) => z <= 0.76 && z >= -0.98);
      for (const sd of [-1, 1]) for (let k = 0; k + 1 < cab.length; k++) {
        const a = cab[k], b = cab[k + 1], ya = tab(COUPE.Y5, a) - 0.015, yb = tab(COUPE.Y5, b) - 0.015;
        parts.push({ verts: [[sd * 0.8, 0.5, a], [sd * 0.8, 0.5, b], [sd * 0.8, yb, b], [sd * 0.8, ya, a]], faces: [{ i: [0, 1, 2, 3], c: IN }] });
      }
      for (const [a, b] of [[0.76, 0.2], [0.2, -0.4], [-0.4, -0.98]]) parts.push({ verts: [[-0.8, 0.42, a], [0.8, 0.42, a], [0.8, 0.42, b], [-0.8, 0.42, b]], faces: [{ i: [0, 1, 2, 3], c: '#19191c' }] });
      parts.push(P.box([-0.74, 0.6, 0.42], [0.74, 0.8, 0.74], '#1d1e22'), P.box([-0.72, 0.92, -0.98], [0.72, 0.94, -1.46], '#1d1e22'));
      parts.push(P.box([-0.62, 0.42, -0.98], [0.62, 0.58, -0.66], SEAT), P.box([-0.62, 0.52, -1.0], [0.62, 0.88, -0.9], SEAT));
      for (const x of [-0.36, 0.36]) {
        parts.push(P.box([x - 0.22, 0.42, -0.3], [x + 0.22, 0.52, 0.16], SEAT));
        parts.push(P.transform(P.box([-0.22, 0, -0.1], [0.22, 0.66, 0.02], SEAT), { rx: -0.3, t: [x, 0.5, -0.28] }));
      }
      // volant (côté conducteur, +x) : couronne de huit segments, moyeu
      const sc = [0.36, 0.76, 0.3], sn = [0, 0.4, -0.92];
      const ring = disc(sc, sn, 0.18, 8, '#141416'), inner = disc(sc, sn, 0.15, 8, '#141416');
      for (let k = 0; k < 8; k++) parts.push({ verts: [ring.verts[k], ring.verts[(k + 1) % 8], inner.verts[(k + 1) % 8], inner.verts[k]], faces: [{ i: [0, 1, 2, 3], c: '#141416' }] });
      parts.push(disc(along(sc, sn, -0.01), sn, 0.05, 6, '#2a2b2f'));
      // conducteur générique, sans visage : buste, tête, bras vers le volant
      parts.push(P.transform(P.box([-0.19, 0, -0.1], [0.19, 0.52, 0.1], '#3b4656'), { rx: -0.25, t: [0.36, 0.44, -0.18] }));
      parts.push(M_ell([0.36, 1.06, -0.12], 0.095, 0.115, 0.1, '#b98f74'), M_ell([0.36, 1.1, -0.15], 0.1, 0.08, 0.1, '#3a2a22'));
      for (const x of [0.2, 0.52]) parts.push(P.transform(P.box([-0.04, -0.04, 0], [0.04, 0.04, 0.42], '#3b4656'), { rx: 0.45, t: [x, 0.88, -0.1] }));
    }
    const m = P.merge(...parts);
    m.marks = marks; // indices valables dans m : le loft est la première pièce fusionnée
    return m;
  }
  const M_ell = (c, rx, ry, rz, col, e) => { const m = ell(c, rx, ry, rz, col, 6); if (e) m.faces.forEach((f) => { f.e = true; }); return m; };

  // Ombre portée du coupé (et flaques de lumière des phares allumés), à rendre avant la scène : maillage au sol.
  coupe.ombre = (o = {}) => {
    const ring = (rx, rz, y, c) => { const pts = [...Array(16).keys()].map((k) => { const a = 2 * Math.PI * k / 16, ca = Math.cos(a), sa = Math.sin(a); return [rx * Math.sign(ca) * Math.abs(ca) ** 0.35, y, rz * Math.sign(sa) * Math.abs(sa) ** 0.35]; }); return { verts: pts, faces: [{ i: pts.map((_, k) => k), c }] }; };
    const parts = [ring(1.05, 2.45, 0.012, '#2e3035'), ring(0.9, 2.2, 0.016, '#222327')];
    if (o.lights) for (const sd of [-1, 1]) parts.push({ verts: [[sd * 0.45, 0.01, 2.4], [sd * 0.95, 0.01, 2.4], [sd * 1.5, 0.01, 7.5], [sd * 0.1, 0.01, 7.5]], faces: [{ i: [0, 1, 2, 3], c: '#4d4c48' }] });
    return P.merge(...parts);
  };

  // Après le rendu : vitres teintées (on devine l'habitacle) avec deux reflets de ciel, liseré de lumière sur l'épaule
  // et le bord du toit du côté de la caméra, halo des phares allumés. w : maillage transformé, avec ses marks.
  coupe.vernis = (g, w, cam, o = {}) => {
    const V = w.verts, M = w.marks, pr = (ix) => P.project(V[ix], cam), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const vers = (ix, jx) => { const d = sub(cam.pos, V[ix]), n = sub(V[jx], V[ix]); return d[0] * n[0] + d[1] * n[1] + d[2] * n[2] > 0; };
    const path = (pts) => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]); g.closePath(); g.fill(); };
    const a = pr(M.vitres[0].c), b = pr(M.vitres[1].c);
    if (!a || !b) return;
    const big = Math.hypot(a[0] - b[0], a[1] - b[1]) > 6; // assez proche pour les détails
    g.save();
    for (const v of M.vitres) {
      if (!vers(v.c, v.n)) continue;
      const pts = v.poly.map(pr);
      if (pts.some((q) => !q)) continue;
      g.fillStyle = o.lod === 1 ? 'rgba(150,170,190,0.12)' : 'rgba(18,28,40,0.5)'; path(pts);
      if (!big) continue;
      const A = v.A.map(pr), B = v.B.map(pr);
      if (A.some((q) => !q) || B.some((q) => !q)) continue;
      const along = (L, u) => { const f = Math.max(0, Math.min(1, u)) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)), k = f - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * k, L[i][1] + (L[i + 1][1] - L[i][1]) * k]; };
      for (const [u, du, al] of [[0.18, 0.12, 0.2], [0.42, 0.05, 0.14]]) {
        g.fillStyle = `rgba(215,228,240,${al})`;
        path([along(A, u), along(A, u + du), along(B, u + du + 0.12), along(B, u + 0.12)]);
      }
    }
    if (big) { // liseré de ciel sur l'épaule et le bord du toit, côté caméra
      const sd = vers(M.vitres[0].c, M.vitres[0].n) ? 1 : -1, L = M.lignes[sd];
      g.strokeStyle = 'rgba(235,242,250,0.25)'; g.lineWidth = 0.5;
      for (const line of [L.epaule, L.toit]) {
        const pts = line.map(pr);
        if (pts.some((q) => !q)) continue;
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]); g.stroke();
      }
    }
    if (o.lights) for (const p of M.phares) { // halo des phares, vus de face
      if (!vers(p.c, p.n)) continue;
      const q = pr(p.c);
      if (!q) continue;
      const r = Math.min(10, cam.f * 0.3 / q[2]);
      const h = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
      h.addColorStop(0, 'rgba(255,246,220,0.85)'); h.addColorStop(1, 'rgba(255,246,220,0)');
      g.fillStyle = h; g.beginPath(); g.arc(q[0], q[1], r, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  };

  // Berlinette sportive bleu métallisé (silhouette d'A110 : basse et compacte, capot plongeant à nervure centrale,
  // quatre phares ronds à signature en croix, ailes galbées, pare-brise très incliné, toit arrondi, lunette bombée,
  // poupe ronde à feux en X, écope latérale), sans logo, nom, marque ni écusson. Avance vers +z ; 4,18 m × 1,80 m.
  // Calques à dessiner dans l'ordre (m.layers) : ombre, habitacle, carrosserie, vitres (translucides), puis trois
  // calques de détails posés par-dessus (le tri du peintre ne vaut qu'à l'intérieur d'un appel de rendu).
  // o : color, wheel (angle des roues), blink ('L' gauche ou 'R' droite) et blinkOn, lod (0 près, 1, 2 loin),
  // shadow ([dx, dz] décalage de l'ombre).
  const ALP = { R: 0.32, WX: 0.77, TW: 0.11, AXLES: [1.23, -1.19], ARCH: 0.4 }; // roues : rayon, voie, demi-largeur, essieux ; rayon des arches
  SX.ALPINE = ALP;
  const alpTab = (tab) => (z) => { // interpolation linéaire, tableau par z décroissant
    if (z >= tab[0][0]) return tab[0][1];
    for (let k = 1; k < tab.length; k++) if (z >= tab[k][0]) { const [z0, v0] = tab[k - 1], [z1, v1] = tab[k]; return v1 + (v0 - v1) * (z - z1) / (z0 - z1); }
    return tab[tab.length - 1][1];
  };
  // profils : dessus au centre (capot, plage), épaule (haut des ailes, ligne de caisse), plus grande largeur et sa
  // hauteur, plancher ; pavillon : faîte et largeur du toit
  const AYT = alpTab([[2.09, 0.36], [2.05, 0.52], [1.96, 0.63], [1.7, 0.7], [1.2, 0.765], [0.72, 0.84], [0, 0.86], [-1.48, 0.95], [-1.8, 0.94], [-1.97, 0.88], [-2.06, 0.74], [-2.09, 0.58]]);
  const AYS = alpTab([[2.09, 0.39], [2.04, 0.58], [1.93, 0.71], [1.62, 0.8], [1.25, 0.85], [0.95, 0.83], [0.7, 0.84], [0, 0.86], [-0.8, 0.9], [-1.2, 0.935], [-1.6, 0.93], [-1.9, 0.89], [-2.03, 0.77], [-2.09, 0.6]]);
  const AWS = alpTab([[2.09, 0.5], [2.03, 0.64], [1.86, 0.72], [1.3, 0.77], [0.7, 0.72], [0, 0.71], [-0.8, 0.75], [-1.2, 0.81], [-1.7, 0.78], [-2.0, 0.66], [-2.09, 0.46]]);
  const AW = alpTab([[2.09, 0.56], [2.03, 0.74], [1.86, 0.84], [1.4, 0.895], [1.0, 0.88], [0.6, 0.86], [0, 0.85], [-0.7, 0.875], [-1.2, 0.9], [-1.7, 0.88], [-1.98, 0.8], [-2.06, 0.72], [-2.09, 0.6]]);
  const AYM = alpTab([[2.09, 0.36], [1.9, 0.46], [1.2, 0.52], [0, 0.52], [-1.2, 0.55], [-2.09, 0.48]]);
  const AYB = alpTab([[2.09, 0.21], [1.95, 0.15], [-1.95, 0.15], [-2.09, 0.25]]);
  const AYC = alpTab([[0.72, 0.85], [0.5, 0.94], [0.25, 1.04], [0, 1.135], [-0.15, 1.185], [-0.45, 1.235], [-0.75, 1.21], [-0.95, 1.165], [-1.15, 1.1], [-1.33, 1.03], [-1.48, 0.955]]);
  const AXR = alpTab([[0.72, 0.66], [0.25, 0.6], [0, 0.575], [-0.45, 0.565], [-0.75, 0.57], [-1.15, 0.6], [-1.48, 0.66]]);
  const aSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], aAdd = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const aCross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const aNorm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const aAvg = (pts) => [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  const aNewell = (pts) => { const n = [0, 0, 0]; pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); }); return n; };
  // Face d'un volume : n est sa normale extérieure (élimination des faces cachées), sans n elle est vue des deux côtés.
  function aFace(m, pts, c, n, e) {
    const i0 = m.verts.length, f = { i: pts.map((_, k) => i0 + k), c };
    m.verts.push(...pts);
    if (e) f.e = true;
    if (n) { m.verts.push(aAdd(aAvg(pts), n, -0.25)); f.ci = m.verts.length - 1; }
    m.faces.push(f);
    return f;
  }
  // Surface lissée par sections (anneaux de points [x, y] aux abscisses zs). col(s, k) donne la couleur de la bande
  // k entre les sections s et s + 1 (null : pas de face) ; top : bande du dessus, qui oriente les normales.
  function aLoft(pick, rings, zs, col, top, open) {
    const R = rings[0].length, hits = [];
    const pts = (s, k) => { const k2 = (k + 1) % R, a = rings[s], b = rings[s + 1]; return [[...a[k], zs[s]], [...a[k2], zs[s]], [...b[k2], zs[s + 1]], [...b[k], zs[s + 1]]]; };
    const mid = Math.floor(rings.length / 2) - 1, flip = aNewell(pts(mid, top))[1] > 0 ? 1 : -1;
    for (let s = 0; s + 1 < rings.length; s++) for (let k = 0; k < (open ? R - 1 : R); k++) {
      const c = col(s, k);
      if (!c) continue;
      const p = pts(s, k).filter((q, i, a) => Math.hypot(...aSub(q, a[(i + 1) % a.length])) > 1e-5);
      if (p.length < 3) continue;
      const n = aNewell(p), l = Math.hypot(...n);
      if (l < 2e-6) continue;
      const nn = n.map((v) => v * flip / l);
      aFace(pick(c), p, c, nn);
      hits.push({ pts: p, n: nn });
    }
    return { flip, hits };
  }
  // Lancer de rayon sur les faces (pour poser les détails sur la carrosserie).
  function aHit(faces, o, d) {
    let best = null;
    for (const F of faces) for (let k = 1; k + 1 < F.pts.length; k++) {
      const a = F.pts[0], e1 = aSub(F.pts[k], a), e2 = aSub(F.pts[k + 1], a), h = aCross(d, e2), det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
      if (Math.abs(det) < 1e-9) continue;
      const s = aSub(o, a), u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det;
      if (u < 0 || u > 1) continue;
      const q = aCross(s, e1), v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
      if (v < 0 || u + v > 1) continue;
      const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
      if (t > 0 && (!best || t < best.t)) best = { t, n: F.n };
    }
    return best && { p: aAdd(o, d, best.t), n: best.n };
  }
  // Détail plat posé au point d'impact h, forme en coordonnées locales (u horizontal, v vers le haut).
  function aDecal(m, h, shape, c, e, eps = 0.006) {
    if (!h) return;
    const n = h.n;
    let u = aCross([0, 1, 0], n);
    if (Math.hypot(...u) < 0.25) u = [1, 0, 0];
    u = aNorm(u);
    const v = aCross(n, u), o = aAdd(h.p, n, eps);
    aFace(m, shape.map(([a, b]) => aAdd(aAdd(o, u, a), v, b)), c, n, e);
  }
  const aCircle = (r, n, cx = 0, cy = 0, sx = 1) => [...Array(n).keys()].map((k) => [cx + sx * r * Math.cos(2 * Math.PI * k / n), cy + r * Math.sin(2 * Math.PI * k / n)]);
  const aRing = (r0, r1, n) => [...Array(n).keys()].map((k) => { const a = 2 * Math.PI * k / n, b = 2 * Math.PI * (k + 1) / n; return [[r0 * Math.cos(a), r0 * Math.sin(a)], [r1 * Math.cos(a), r1 * Math.sin(a)], [r1 * Math.cos(b), r1 * Math.sin(b)], [r0 * Math.cos(b), r0 * Math.sin(b)]]; });
  const aBar = (len, w, ang, cx = 0, cy = 0) => { const c = Math.cos(ang), s = Math.sin(ang); return [[-len / 2, -w / 2], [len / 2, -w / 2], [len / 2, w / 2], [-len / 2, w / 2]].map(([a, b]) => [cx + a * c - b * s, cy + a * s + b * c]); };
  const aRect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

  const ALP_CACHE = new Map();
  function alpineStatic(lod, C) {
    const key = lod + C;
    if (ALP_CACHE.has(key)) return ALP_CACHE.get(key);
    const K = '#15171b', KW = '#1f2226', GLASS = '#2c4258', CL = '#7fb2ec', CL2 = '#4c8ad6', GLL = '#a6c2d8';
    const body = { verts: [], faces: [] }, glass = { verts: [], faces: [] }, d1 = { verts: [], faces: [] }, d2 = { verts: [], faces: [] }, inside = { verts: [], faces: [] };
    // --- caisse : sections plus serrées aux passages de roue, qui découpent les arches
    const base = lod === 0 ? [2.09, 2.078, 2.055, 2.02, 1.97, 1.9, 1.8, 0.95, 0.72, 0.3, -0.2, -0.7, -1.48, -1.7, -1.86, -1.96, -2.03, -2.07, -2.09]
      : lod === 1 ? [2.09, 2.06, 2.0, 1.9, 0.72, 0, -0.75, -1.48, -1.8, -1.97, -2.06, -2.09] : [2.09, 2.03, 1.9, 0.72, -1.48, -1.9, -2.04, -2.09];
    const na = [6, 4, 2][lod], zs = [...base];
    for (const zw of ALP.AXLES) {
      for (let k = 0; k <= na; k++) zs.push(zw + ALP.ARCH * Math.cos(Math.PI * k / na) * (k === 0 || k === na ? 0.999 : 1));
      zs.push(zw + ALP.ARCH + 0.004, zw - ALP.ARCH - 0.004);
    }
    zs.sort((a, b) => b - a);
    const Z = zs.filter((z, i) => i === 0 || zs[i - 1] - z > 0.003);
    const ring = (z) => {
      const W = AW(z), WS = AWS(z), YS = AYS(z), YT = AYT(z), YB = AYB(z);
      let ya = 0.2, arch = false;
      for (const zw of ALP.AXLES) { const dz = z - zw; if (Math.abs(dz) < ALP.ARCH) { ya = Math.max(ya, ALP.R + Math.sqrt(ALP.ARCH ** 2 - dz * dz)); arch = true; } }
      const wi = arch ? 0.56 : 0.97 * W, YM = Math.max(AYM(z), ya + 0.035), rib = z < 1.96 && z > 0.74 ? 0.024 : 0;
      const half = [[0, YB], [wi, YB], [wi, ya], [0.975 * W, ya], [W, YM]];
      if (lod < 2) half.push([(W + WS) / 2 + 0.03, YM + 0.6 * (YS - YM)]);
      half.push([WS, YS], [WS * 0.62, YT + 0.32 * (YS - YT)]);
      if (lod < 1) half.push([0.13, YT + 0.006]);
      half.push([0, YT + rib]);
      return half;
    };
    const halves = Z.map(ring), H = halves[0].length - 1, G = lod < 2 ? 6 : 5;
    const full = (h) => [...h, ...h.slice(1, H).reverse().map(([x, y]) => [-x, y])];
    const hi = (i) => (i <= H ? i : 2 * H - i); // indice dans la demi-section
    const bodyCol = (s, k) => {
      const a = hi(k), b = hi((k + 1) % (2 * H)), lo = Math.min(a, b), zm = (Z[s] + Z[s + 1]) / 2;
      if (lo >= G && zm < 0.72 && zm > -1.48) return null; // sous le pavillon
      return lo <= 2 ? K : C;
    };
    const lb = aLoft(() => body, halves.map(full), Z, bodyCol, H - 1);
    const hits = lb.hits;
    // nez et poupe : bouchons
    for (const [s, dz] of [[0, 1], [Z.length - 1, -1]]) {
      const p = full(halves[s]).map(([x, y]) => [x, y, Z[s]]);
      aFace(body, dz > 0 ? p : p.slice().reverse(), C, [0, 0, dz]);
      hits.push({ pts: p, n: [0, 0, dz] });
    }
    // --- pavillon : pare-brise très incliné, toit arrondi, lunette bombée qui s'enroule sur les côtés
    const GZ = lod === 0 ? [0.72, 0.5, 0.25, 0.02, -0.15, -0.45, -0.78, -0.95, -1.12, -1.3, -1.48] : lod === 1 ? [0.72, 0.4, 0.02, -0.15, -0.45, -0.78, -0.95, -1.12, -1.48] : [0.72, -0.15, -0.78, -1.12, -1.48];
    const gring = (z) => {
      const xb = AWS(z) - 0.035, yb = AYS(z), yc = Math.max(yb + 0.004, AYC(z)), h = yc - yb, xr = Math.min(xb, AXR(z));
      const half = [[xb, yb], [xb - (xb - xr) * 0.3, yb + h * 0.5], [xr, yb + h * 0.88], [Math.min(0.3, xr * 0.55), yc - 0.03 * Math.min(1, h / 0.35)], [0, yc]];
      return [...half, ...half.slice(0, 4).reverse().map(([x, y]) => [-x, y])];
    };
    const gCol = (s, k) => {
      const j = Math.min(k, 7 - k), zm = (GZ[s] + GZ[s + 1]) / 2;
      let gl;
      if (j >= 2) gl = zm > -0.15 || zm < -0.78;
      else if (j === 1) gl = (zm < 0.38 && zm > -0.95) || (zm < -1.12 && zm > -1.42);
      else gl = zm < 0.5 && zm > -0.85;
      return gl ? GLASS : C;
    };
    hits.push(...aLoft((c) => (c === GLASS ? glass : body), GZ.map(gring), GZ, gCol, 3, true).hits);
    // --- roues : pneus (les jantes sont des détails), rétroviseurs
    const nt = [14, 10, 8][lod];
    const parts = [];
    for (const sd of [-1, 1]) for (const zw of ALP.AXLES) parts.push(P.transform(P.cyl(0, 0, ALP.R, ALP.R, -ALP.TW, ALP.TW, KW, nt), { rz: Math.PI / 2, t: [sd * ALP.WX, ALP.R, zw] }));
    for (const sd of [-1, 1]) {
      const x0 = sd * (AWS(0.5) + 0.02);
      parts.push(P.box([Math.min(x0, x0 + sd * 0.2), 0.88, 0.43], [Math.max(x0, x0 + sd * 0.2), 0.965, 0.53], C),
        P.box([Math.min(x0 - sd * 0.03, x0 + sd * 0.06), 0.86, 0.49], [Math.max(x0 - sd * 0.03, x0 + sd * 0.06), 0.885, 0.53], K));
      aFace(d1, [[x0 + sd * 0.03, 0.885, 0.427], [x0 + sd * 0.19, 0.885, 0.427], [x0 + sd * 0.19, 0.958, 0.427], [x0 + sd * 0.03, 0.958, 0.427]], '#9fb3c4', [0, 0, -1]); // miroir
    }
    Object.assign(body, P.merge(body, ...parts));
    // --- habitacle : planche de bord, sièges, volant, conducteur générique (à gauche, côté +x)
    if (lod < 2) {
      const inward = (b) => { const c = b.verts[8]; for (const f of b.faces) { const ce = aAvg(f.i.map((i) => b.verts[i])); b.verts.push(aAdd(ce, aSub(ce, c))); f.ci = b.verts.length - 1; } return b; };
      Object.assign(inside, P.merge(inward(P.box([-0.64, 0.25, -1.3], [0.64, 0.84, 0.62], '#202329')), P.box([-0.62, 0.6, 0.3], [0.62, 0.8, 0.6], '#1a1c20'),
        ...[-1, 1].map((sd) => P.merge(P.box([sd * 0.36 - 0.22, 0.3, -0.75], [sd * 0.36 + 0.22, 0.42, -0.25], '#2b2e35'),
          P.transform(P.box([-0.22, 0, -0.07], [0.22, 0.62, 0.05], '#2b2e35'), { rx: -0.32, t: [sd * 0.36, 0.42, -0.72] }))),
        P.transform(P.cyl(0, 0, 0.17, 0.17, -0.02, 0.02, '#16181c', 8), { rx: Math.PI / 2 - 0.45, t: [0.36, 0.8, 0.2] }),
        ell([0.36, 0.66, -0.5], 0.19, 0.26, 0.13, '#d8d2c4', 6), ell([0.36, 1.0, -0.47], 0.095, 0.115, 0.105, '#cf9f86', 6), ell([0.36, 1.04, -0.5], 0.1, 0.09, 0.105, '#3b2a22', 6),
        ...[-1, 1].map((k) => P.transform(P.box([-0.04, -0.04, 0], [0.04, 0.04, 0.42], '#d8d2c4'), { rx: 0.5, t: [0.36 + k * 0.17, 0.83, -0.38] }))));
    }
    // --- détails posés sur la carrosserie
    const front = (x, y) => aHit(hits, [x, y, 4], [0, 0, -1]), rear = (x, y) => aHit(hits, [x, y, -4], [0, 0, 1]);
    const side = (sd, y, z) => aHit(hits, [sd * 3, y, z], [-sd, 0, 0]), topH = (x, z) => aHit(hits, [x, 3, z], [0, -1, 0]);
    const nc = [16, 12, 8][lod];
    for (const sd of [-1, 1]) {
      // phares : deux grands ronds aux angles (lentille claire, cerclage sombre, croix lumineuse), deux petits plus bas
      const hb = front(sd * 0.56, 0.585), hs = front(sd * 0.47, 0.37);
      aDecal(d1, hb, aCircle(0.1, nc), '#dfe8ef'); aDecal(d1, hs, aCircle(0.055, nc - 4), '#e8eef2');
      if (lod < 2) for (const q of aRing(0.1, 0.122, nc)) aDecal(d1, hb, q, '#2a2f36');
      if (lod < 2) for (const q of aRing(0.055, 0.07, nc - 4)) aDecal(d1, hs, q, '#2a2f36');
      aDecal(d2, hb, aBar(0.17, 0.026, Math.PI / 4), '#ffffff', true); aDecal(d2, hb, aBar(0.17, 0.026, -Math.PI / 4), '#ffffff', true);
      aDecal(d2, hs, aCircle(0.026, 6), '#ffffff', true);
      // feux arrière : verre rouge sombre en amande, X lumineux
      const tl = rear(sd * 0.55, 0.79);
      aDecal(d1, tl, aCircle(0.17, 10, 0, 0, 1).map(([a, b]) => [a, b * 0.36]), '#5c1015');
      aDecal(d2, tl, aBar(0.24, 0.022, 0.42), '#ff3b30', true); aDecal(d2, tl, aBar(0.24, 0.022, -0.42), '#ff3b30', true);
      // prises d'air des angles du bouclier
      aDecal(d1, front(sd * 0.66, 0.27), [[-0.1, -0.06], [0.08, -0.06], [0.08, 0.05]], K);
      if (lod < 2) {
        // écope latérale devant la roue arrière, ligne de porte, poignée affleurante
        aDecal(d1, side(sd, 0.55, -0.82), [[-0.2, -0.07], [0.12, -0.08], [0.16, 0.06], [-0.05, 0.07]].map(([a, b]) => [a * -sd, b]), K);
        if (lod === 0) {
          for (const z of [0.62, -0.62]) { const h = side(sd, 0.56, z); aDecal(d1, h, aRect(-0.006, -0.32, 0.006, 0.27), '#123561'); }
          aDecal(d1, side(sd, 0.78, -0.45), aRect(-0.09, -0.012, 0.09, 0.012), '#123561');
        }
        // reflets du bleu métallisé : filets clairs le long de l'épaule et sur les flancs, sur le capot et le toit
        const streak = (pts, w, c) => { for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1]; if (!a || !b) continue; const n = aNorm(aAdd(a.n, b.n)), up = aNorm(aCross(n, aNorm(aSub(b.p, a.p)))); aFace(d1, [aAdd(aAdd(a.p, a.n, 0.006), up, -w), aAdd(aAdd(b.p, b.n, 0.006), up, -w), aAdd(aAdd(b.p, b.n, 0.006), up, w), aAdd(aAdd(a.p, a.n, 0.006), up, w)], c, n); } };
        const zz = (a, b, n) => [...Array(n + 1).keys()].map((k) => a + (b - a) * k / n);
        streak(zz(1.75, -1.75, lod ? 7 : 12).map((z) => side(sd, AYS(z) - 0.06, z)), 0.012, CL);
        streak(zz(0.55, -0.6, 3).map((z) => side(sd, 0.5, z)), 0.03, CL2);
        streak(zz(1.85, 0.9, 4).map((z) => topH(sd * 0.3, z)), 0.018, CL);
        streak(zz(-0.2, -0.7, 2).map((z) => topH(sd * 0.25, z)), 0.02, CL);
        // reflets sur le pare-brise
        const w1 = topH(sd * 0.2 - 0.1, 0.35);
        aDecal(d1, w1, aBar(0.5, 0.035, 1.0), GLL);
      }
      // clignotants (ambre éteint, allumés par la scène)
      aDecal(d1, front(sd * 0.72, 0.47), aCircle(0.035, 6, 0, 0, 1.6), '#c9893c');
      aDecal(d1, rear(sd * 0.58, 0.67), aRect(-0.08, -0.018, 0.08, 0.018), '#c9893c');
    }
    // centre de la face avant : grande bouche à grille, fente fine sous le capot ; poupe : diffuseur, échappement central
    aDecal(d1, front(0, 0.27), [[-0.42, -0.08], [0.42, -0.08], [0.36, 0.07], [-0.36, 0.07]], K);
    if (lod < 2) for (const y of [-0.035, 0.015]) aDecal(d2, front(0, 0.27), aRect(-0.38, y, 0.38, y + 0.012), '#3a3f46');
    aDecal(d1, front(0, 0.5), aRect(-0.2, -0.012, 0.2, 0.012), K);
    aDecal(d1, rear(0, 0.3), [[-0.6, -0.08], [0.6, -0.08], [0.5, 0.07], [-0.5, 0.07]], K);
    aDecal(d2, rear(0, 0.29), aCircle(0.055, 8), '#8d939b');
    const out = { body, glass, d1, d2, inside, hits };
    ALP_CACHE.set(key, out);
    return out;
  }
  function alpine(o = {}) {
    const lod = o.lod ?? 0, C = o.color || '#1f5aa6', S = alpineStatic(lod, C), rot = o.wheel || 0;
    const d3 = { verts: [], faces: [] }, wl = { verts: [], faces: [] }, cal = { verts: [], faces: [] };
    // jantes : disque de frein, étrier fixe, branches qui tournent, rebord
    const ns = [10, 5, 0][lod], nr = [14, 10, 8][lod];
    for (const sd of [-1, 1]) for (const zw of ALP.AXLES) {
      const x = sd * (ALP.WX + ALP.TW + 0.004), n = [sd, 0, 0], pt = (r, a, dx = 0) => [x + sd * dx, ALP.R + r * Math.cos(a), zw + r * Math.sin(a)];
      const disc = [...Array(nr).keys()].map((k) => pt(0.17, 2 * Math.PI * k / nr));
      aFace(wl, disc, lod < 2 ? '#7b8188' : '#9aa1a9', n);
      for (let k = 0; k < nr; k++) { const a = 2 * Math.PI * k / nr, b = 2 * Math.PI * (k + 1) / nr; aFace(wl, [pt(0.17, a), pt(0.235, a), pt(0.235, b), pt(0.17, b)], '#2c3035', n); }
      if (lod < 2) aFace(cal, [0.35, 0.55, 0.75, 0.95].map((a) => pt(0.165, a, 0.002)).concat([0.95, 0.75, 0.55, 0.35].map((a) => pt(0.1, a, 0.002))), '#c23b2e', n);
      for (let k = 0; k < ns; k++) {
        const a = rot + 2 * Math.PI * k / ns, w = 0.032 / 2;
        const p0 = pt(0.05, a, 0.004), p1 = pt(0.222, a, 0.004), t = [0, -Math.sin(a), Math.cos(a)]; // t : en travers de la branche
        aFace(d3, [aAdd(p0, t, -w), aAdd(p1, t, -w * 0.7), aAdd(p1, t, w * 0.7), aAdd(p0, t, w)], '#d5dae0', n);
      }
      if (lod < 2) for (let k = 0; k < nr; k++) { const a = 2 * Math.PI * k / nr, b = 2 * Math.PI * (k + 1) / nr; aFace(d3, [pt(0.218, a, 0.004), pt(0.235, a, 0.004), pt(0.235, b, 0.004), pt(0.218, b, 0.004)], '#c4c9cf', n); }
      const hub = [...Array(8).keys()].map((k) => pt(0.05, 2 * Math.PI * k / 8 + rot, 0.004));
      aFace(d3, hub, ns ? '#3a3e44' : '#c4c9cf', n);
    }
    // clignotants allumés
    const bl = { verts: [], faces: [] };
    if (o.blink && o.blinkOn) {
      const sd = o.blink === 'L' ? 1 : -1, h = (x, y, d) => aHit(S.hits, [x, y, 4 * d], [0, 0, -d]);
      aDecal(bl, h(sd * 0.72, 0.47, 1), aCircle(0.04, 6, 0, 0, 1.6), '#ffb030', true, 0.01);
      aDecal(bl, h(sd * 0.58, 0.67, -1), aRect(-0.085, -0.022, 0.085, 0.022), '#ffb030', true, 0.01);
      aDecal(bl, aHit(S.hits, [sd * 3, 0.71, 1.05], [-sd, 0, 0]), aCircle(0.03, 6, 0, 0, 1.8), '#ffb030', true, 0.01);
    }
    // ombre au sol, décalée à l'opposé du soleil
    const [sx, sz] = o.shadow || [0.15, 0.2], shadow = { verts: [], faces: [] };
    const sh = [...Array(16).keys()].map((k) => { const a = 2 * Math.PI * k / 16, c = Math.cos(a), s = Math.sin(a); return [sx + 1.0 * Math.sign(c) * Math.abs(c) ** 0.4, 0.012, sz + 2.2 * Math.sign(s) * Math.abs(s) ** 0.4]; });
    aFace(shadow, sh, '#20140f');
    const layers = [{ m: shadow, alpha: 0.38, name: 'ombre' }];
    if (S.inside.faces.length) layers.push({ m: S.inside, alpha: 0.85, name: 'habitacle' });
    layers.push({ m: S.body, alpha: 1, name: 'carrosserie' }, { m: S.glass, alpha: 0.62, name: 'vitres' }, { m: P.merge(S.d1, wl), alpha: 1, name: 'details' },
      { m: P.merge(S.d2, cal, bl), alpha: 1, name: 'feux' }, { m: d3, alpha: 1, name: 'jantes' });
    const out = P.merge(...layers.map((l) => l.m));
    out.layers = layers;
    return out;
  }

  SX.M = { alpine, coupe, sheep, snake, owl, prof, arbre, catPalette, sixtine, cat, nash, person, ecyl, ell, tri, tiles, haussmann, djCat, mixer, drums, guitar, dna, molecule, bike, plane, a350, beluga, cow, toitParisien };
})(globalThis.SX);
