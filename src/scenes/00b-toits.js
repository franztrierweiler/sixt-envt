// Plan 0 bis — Survol des toits (6 s) : à l'aube, sous une pluie fine, une mer de toits de Paris à perte de vue, tout
// en 3D : îlots haussmanniens détaillés au premier plan (zinc, lucarnes, mitrons, façades), îlots simplifiés jusqu'à
// ~500 m, dans une brume légère ; la tour Eiffel en 3D au loin, qui scintille. Le drone glisse lentement au-dessus des
// toits en pivotant, puis plonge vers la rue à la fin.
(function (SX) {
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
  const BRUME = SX.TOITS_BRUME = '#8a9099', HORIZON = 64;

  // Points lumineux de la tour Eiffel, en coordonnées de la tour : u (hauteur, 0 → 1), v (−1 → 1, largeur relative).
  SX.eiffelScintille = (t) => {
    const k = Math.floor(t * 10);
    return [...Array(14).keys()].map((i) => [SX.hash(k * 3.7 + i * 11.3) * 0.92, SX.hash(k * 5.1 + i * 2.9) * 2 - 1])
      .filter((_, i) => SX.hash(k * 1.3 + i * 0.77) < 0.6);
  };
  // Profil de la tour (demi-largeur / hauteur totale, antenne comprise : 330 m), interpolé en échelle log entre
  // les cotes réelles : base 125 m, 1er étage (57 m) 70 m, 2e (116 m) 40 m, 3e (276 m) 10 m, sommet, antenne.
  const PROFIL = [[0, 0.19], [0.17, 0.106], [0.35, 0.058], [0.6, 0.03], [0.84, 0.015], [0.9, 0.008], [0.92, 0.004], [1, 0.0015]];
  SX.eiffelProfil = (u) => {
    u = Math.max(0, Math.min(1, u));
    for (let k = 1; k < PROFIL.length; k++) if (u <= PROFIL[k][0]) {
      const [u0, a] = PROFIL[k - 1], [u1, b] = PROFIL[k];
      return a * Math.pow(b / a, (u - u0) / (u1 - u0));
    }
    return PROFIL[PROFIL.length - 1][1];
  };
  const half = (h, u) => SX.eiffelProfil(u) * h;

  // Tour Eiffel en 3D, au loin (1 unité = 1 m, 330 m antenne comprise) : quatre piles qui se rejoignent au 2e étage,
  // fût jusqu'au 3e, sommet et antenne ; plates-formes aux galeries éclairées. Couleur bronze, voilée par la brume.
  const EIFFEL_POS = [-90, 0, -2000], EH = 330;
  const tronc = (c0, hw0, y0, c1, hw1, y1, c) => { // tronc de pyramide à base carrée, de centre c0 (x, z) à c1
    const sq = (c, hw, y) => [[c[0] - hw, y, c[1] - hw], [c[0] + hw, y, c[1] - hw], [c[0] + hw, y, c[1] + hw], [c[0] - hw, y, c[1] + hw]];
    const verts = [...sq(c0, hw0, y0), ...sq(c1, hw1, y1), [(c0[0] + c1[0]) / 2, (y0 + y1) / 2, (c0[1] + c1[1]) / 2]];
    const F = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
    return { verts, faces: F.map((i) => ({ i, c, ci: 8 })) };
  };
  let EIFFEL = null;
  SX.toitsEiffel = () => {
    if (EIFFEL) return EIFFEL;
    const B = '#5e4e40', L = '#ffd68c', parts = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      parts.push(tronc([sx * 52, sz * 52], 11, 0, [sx * 31, sz * 31], 7, 57, B), tronc([sx * 31, sz * 31], 7, 57, [sx * 17, sz * 17], 4.5, 116, B));
    }
    parts.push(tronc([0, 0], 21, 116, [0, 0], 6, 276, B), tronc([0, 0], 6, 276, [0, 0], 3.5, 300, B), tronc([0, 0], 1, 300, [0, 0], 0.4, EH, B));
    for (const [y, hw] of [[57, 40], [116, 24], [276, 8]]) parts.push(P.box([-hw, y - 2, -hw], [hw, y + 3, hw], B), P.box([-hw - 0.3, y, -hw - 0.3], [hw + 0.3, y + 1.2, hw + 0.3], L, { e: true }));
    EIFFEL = P.transform(P.merge(...parts), { t: EIFFEL_POS });
    return EIFFEL;
  };
  // Scintillement : points de lumière sur la tour, en 3D (hauteur u, côté v), puis le feu du sommet qui clignote.
  function scintille(g, cam, t) {
    g.fillStyle = '#fff6dc';
    for (const [u, v] of SX.eiffelScintille(t)) {
      const q = P.project([EIFFEL_POS[0] + v * half(EH, u) * 0.8, u * EH, EIFFEL_POS[2] + half(EH, u) * 0.8], cam);
      if (q) g.fillRect(q[0] - 0.4, q[1] - 0.4, 0.9, 0.9);
    }
    const top = P.project([EIFFEL_POS[0], EH, EIFFEL_POS[2]], cam);
    if (top && Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#ffd27a'; g.fillRect(top[0] - 0.7, top[1] - 0.7, 1.4, 1.4); }
  }

  // --- Survol en 3D : îlots haussmanniens au premier plan, à 15 m au-dessus des toits ; au loin, les plans 2D dans la brume.
  const P = SX.P3, M = SX.M, ROW = 26, DEPTH = 12; // un îlot tous les 26 m (12 m d'immeubles, 14 m de rue)
  const rows = new Map();
  function row(k) { // immeubles de l'îlot k, façades sur la rue en z = -k * ROW (mis en cache)
    if (rows.has(k)) return rows.get(k);
    const list = [], z0 = -k * ROW - DEPTH;
    const HW = 95 + k * 15; // les îlots s'élargissent au loin, pour remplir le champ jusqu'à l'horizon
    let x = -HW + SX.hash(k * 7.7) * 10, i = 0;
    while (x < HW) {
      const w = 8 + Math.floor(SX.hash(k * 31.3 + i * 2.9) * 5) * 2, seed = k * 100 + i;
      const b = M.toitParisien(w, DEPTH, { seed, lit: 0.18 });
      list.push({ x, w, b, mesh: P.transform(b.mesh, { t: [x, 0, z0] }), seed, H: 4.2 + b.floors * 3.1 });
      x += w; i++;
      if (SX.hash(k * 13.1 + i * 5.3) < 0.14) x += 12; // rue transversale
    }
    const street = P.box([-HW, -0.1, -k * ROW], [HW, 0, -k * ROW + ROW - DEPTH], '#2b2f36');
    // îlot lointain : les immeubles regroupés trois par trois en blocs (volume de pierre et comble de zinc seuls)
    const blocs = [];
    for (let j = 0; j < list.length; j += 3) {
      const g3 = list.slice(j, j + 3), x0 = g3[0].x, x1 = g3[g3.length - 1].x + g3[g3.length - 1].w, w = x1 - x0, H = Math.max(...g3.map((it) => it.H));
      blocs.push({ x: x0, w, lite: P.merge(P.box([x0, 0, z0], [x1, H, z0 + DEPTH], '#e4d9c3'),
        P.transform(P.prism([[0, H], [w, H], [w - 1.5, H + 4.5], [1.5, H + 4.5]], 0, DEPTH, '#7f8b98'), { t: [x0, 0, z0] })) });
    }
    rows.set(k, { list, street, blocs }); return rows.get(k);
  }
  // Détails de façade dessinés en 2D (par projection des coins), selon la distance : de près, encadrements de pierre,
  // croisées, volets, garde-corps en fer forgé, bandeaux entre les étages, devantures à auvent ; au loin, la fenêtre seule.
  SX.toitsDetails = (dist) => dist < 45 ? ['fenetre', 'encadrement', 'croisee', 'volets', 'garde-corps', 'bandeau', 'devanture']
    : dist < 80 ? ['fenetre', 'encadrement', 'garde-corps', 'devanture'] : ['fenetre'];
  const AUVENTS = ['#7a2a2a', '#2f4f3a', '#2a3a5a', '#6a4a22', '#4a2a4a'];
  function facade(g, it, z, cam, dist, fogK) {
    const b = it.b, det = SX.toitsDetails(dist), has = (k) => det.includes(k), F = (c, k = 1) => mix(c, BRUME, Math.min(1, fogK * k));
    const pr = (u, v, dz = 0.02) => P.project([it.x + u, v, z + dz], cam);
    const poly = (pts, c) => { if (pts.some((q) => !q)) return false; g.fillStyle = c; g.beginPath(); pts.forEach((q, n) => (n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); return true; };
    const rect = (u0, v0, u1, v1, c, dz) => poly([pr(u0, v0, dz), pr(u1, v0, dz), pr(u1, v1, dz), pr(u0, v1, dz)], c);
    const line = (u0, v0, u1, v1, c, w = 0.4, dz) => { const p = pr(u0, v0, dz), q = pr(u1, v1, dz); if (!p || !q) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); };
    const bw = it.w / b.bays;
    if (has('devanture')) for (let j = 0; j < b.bays; j++) { // rez-de-chaussée : vitrines et auvents
      const u0 = j * bw + 0.3, u1 = (j + 1) * bw - 0.3, aw = AUVENTS[Math.floor(SX.hash(it.seed * 5.1 + j) * AUVENTS.length)];
      rect(u0, 0.2, u1, 3.0, F(SX.hash(it.seed + j * 7) < 0.5 ? '#e8c77a' : '#4a4038', 0.7));
      if (has('croisee')) line(u0, 1.0, u1, 1.0, F('#2a2420'), 0.3);
      rect(u0 - 0.1, 3.1, u1 + 0.1, 3.6, F(aw), 0.6);
    }
    if (has('bandeau')) for (let fl = 0; fl <= b.floors; fl++) rect(0, 4.05 + fl * 3.1, it.w, 4.25 + fl * 3.1, F('#cbbfa6'), 0.025);
    for (let fl = 0; fl < b.floors; fl++) for (let j = 0; j < b.bays; j++) {
      const u0 = (j + 0.3) * bw, u1 = (j + 0.7) * bw, v0 = 4.6 + fl * 3.1, v1 = v0 + 2.0, on = SX.hash(it.seed * 3.7 + fl * 11 + j) < 0.16;
      if (has('encadrement')) rect(u0 - 0.18, v0 - 0.15, u1 + 0.18, v1 + 0.28, F('#efe6d2'), 0.025);
      if (!rect(u0, v0, u1, v1, on ? mix('#ffcf7a', BRUME, fogK * 0.6) : F('#353b44'), 0.03)) return;
      if (has('croisee')) { const um = (u0 + u1) / 2; line(um, v0, um, v1, F('#e8e0cc'), 0.3, 0.035); line(u0, v0 + 1.35, u1, v0 + 1.35, F('#e8e0cc'), 0.3, 0.035); }
      if (has('volets') && SX.hash(it.seed * 2.3 + fl + j * 3) < 0.35) { rect(u0 - 0.55, v0, u0 - 0.2, v1, F('#5d6b5e'), 0.03); rect(u1 + 0.2, v0, u1 + 0.55, v1, F('#5d6b5e'), 0.03); }
      const balcon = fl === 1 || fl === b.floors - 1;
      if (has('garde-corps') && !balcon) { rect(u0 - 0.05, v0, u1 + 0.05, v0 + 0.7, 'rgba(20,22,26,0.5)', 0.05); if (has('croisee')) for (let k = 1; k < 4; k++) line(u0 + (u1 - u0) * k / 4, v0, u0 + (u1 - u0) * k / 4, v0 + 0.7, F('#16181c'), 0.25, 0.06); }
    }
    if (has('garde-corps')) for (const fl of [1, b.floors - 1]) { // balcons filants en fer forgé : barreaux
      const v = 4.2 + fl * 3.1;
      if (has('croisee')) for (let u = 0.2; u < it.w; u += 0.35) line(u, v, u, v + 0.9, F('#141518'), 0.22, 0.44);
      line(0, v + 0.9, it.w, v + 0.9, F('#141518'), 0.5, 0.44);
    }
  }
  const FOG = 900, LIGHT = { light: [-0.5, 0.75, 0.45], ambient: 0.5, fog: BRUME, fogFar: FOG }; // brume légère : on voit loin
  const NEAR_ROWS = 3, FAR_ROWS = 16; // îlots détaillés, puis îlots simplifiés jusqu'à ~520 m
  // Caméra : le drone avance au-dessus des toits en pivotant lentement de gauche à droite (panoramique de 40°),
  // puis plonge vers la rue à la fin.
  const DUR = 6;
  SX.toitsCamera = (t) => {
    const dive = ease((t - (DUR - 1.2)) / 1.2), cz = 40 - t * 2.5, cy = 38 - 10 * dive, yaw = -0.3 + 0.6 * ease(t / (DUR - 0.6)); // lent
    const cam = P.camera([0, cy, cz], [-100 * Math.sin(yaw), cy - 7.6 - 60 * dive, cz - 100 * Math.cos(yaw)], 50);
    return { cam, yaw, dive, cz };
  };
  function ville(g, t) {
    const { cam, yaw, cz } = SX.toitsCamera(t);
    const k0 = Math.max(0, Math.ceil((cz - 30) / ROW) - 1), k1 = Math.floor((cz - 0) / ROW) + 6;
    for (let k = k0 + FAR_ROWS; k >= k0; k--) { // du plus lointain au plus proche
      if (-k * ROW > cz - 8) continue;
      const R = row(k), zf = -k * ROW, dist = cz - zf, fogK = Math.min(1, dist / FOG), near = k <= k0 + NEAR_ROWS;
      P.render(g, [R.street], cam, LIGHT);
      const ax = -dist * Math.tan(yaw); // axe du regard à cette profondeur
      const vu = (it) => Math.abs(it.x + it.w / 2 - ax) < dist * 0.5 + it.w / 2 + 8; // dans le champ (50°)
      if (!near) { P.render(g, R.blocs.filter(vu).map((it) => it.lite), cam, LIGHT); continue; }
      const items = R.list.filter(vu).sort((a, b) => Math.abs(b.x + b.w / 2) - Math.abs(a.x + a.w / 2));
      for (const it of items) { P.render(g, [it.mesh], cam, LIGHT); facade(g, it, zf, cam, Math.hypot(dist, it.x + it.w / 2), fogK); }
    }
    return k1;
  }

  SX.defineScene({
    id: 'toits', order: 0.5, duration: DUR,
    draw(g, t, api) {
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, HORIZON + 10) : null;
      if (sky) { sky.addColorStop(0, '#3b4350'); sky.addColorStop(1, BRUME); g.fillStyle = sky; } else g.fillStyle = '#5b626c';
      g.fillRect(0, 0, SX.W, SX.H);
      const { cam } = SX.toitsCamera(t);
      P.render(g, [SX.toitsEiffel()], cam, { light: LIGHT.light, ambient: 0.45, fog: BRUME, fogFar: 4000 }); // au loin, voilée
      scintille(g, cam, t);
      ville(g, t); // la ville, tout en 3D
      SX.rain(g, t, 55);
      g.fillStyle = 'rgba(20,28,40,0.2)'; g.fillRect(0, 0, SX.W, SX.H);
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
