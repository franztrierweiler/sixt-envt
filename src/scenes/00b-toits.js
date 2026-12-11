// Plan 0 bis — Survol des toits (4 s) : à l'aube, sous la pluie, une mer de toits de Paris à perte de vue.
// Huit plans en parallaxe, du plus lointain au plus proche : combles en zinc, souches de cheminées à mitrons,
// lucarnes, quelques fenêtres encore allumées ; chaque plan est d'autant plus noyé dans la brume qu'il est loin.
// La tour Eiffel, voilée, scintille. Le drone glisse au-dessus des toits, puis plonge vers la rue à la fin.
(function (SX) {
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
  const BRUME = SX.TOITS_BRUME = '#8a9099';
  const N = 8, HORIZON = 64;

  // Plans, du plus lointain (0) au plus proche (N − 1) : échelle, ligne de base, couleurs voilées par la brume.
  SX.toitsCouches = () => [...Array(N).keys()].map((k) => {
    const near = k / (N - 1), fog = 0.88 * Math.pow(1 - near, 1.3);
    return {
      s: 0.2 + 2.6 * Math.pow(near, 1.8), y: HORIZON + 3 + (SX.H - HORIZON + 2) * Math.pow(near, 1.35), seed: 17 * k + 3, near, // y : niveau de la rue
      zinc: mix('#56616d', BRUME, fog), zincClair: mix('#7b8794', BRUME, fog), pierre: mix('#9a8f7c', BRUME, fog),
      brique: mix('#7d6a5e', BRUME, fog), mitron: mix('#8f6a55', BRUME, fog), vitre: mix('#2a3038', BRUME, fog), // briques et mitrons : teintes sourdes
      lit: mix('#ffcf7a', BRUME, fog * 0.6),
    };
  });

  // Rangée d'immeubles d'un plan : largeurs très variées (de 2 à 7 travées), 3 à 5 étages sur un rez-de-chaussée,
  // tous posés sur la même rue (ground). Les étages font 3,4 unités, le rez-de-chaussée 4 (× échelle du plan).
  SX.toitsRangee = (L, scroll) => {
    const s = L.s, ground = L.y, row = [];
    let i = Math.floor(scroll / (14 * s)) - 3, x = i * 14 * s - scroll;
    while (x < SX.W + 10) {
      const r = (k) => SX.hash(L.seed * 101 + i * 7.13 + k * 1.91);
      const bays = 2 + Math.floor(r(1) * 6), w = (bays * 2.8 + 1.4) * s, floors = r(2) < 0.7 ? 5 : r(2) < 0.9 ? 4 : 3;
      const q = r(13), toit = q < 0.42 ? 'mansarde' : q < 0.62 ? 'brise' : q < 0.8 ? 'attique' : q < 0.9 ? 'pavillon' : 'dome';
      const cheminees = r(3) < 0.45 ? 1 : r(3) < 0.53 ? 2 : 0; // discrètes : une souche pour deux immeubles environ
      row.push({ x, w, bays, floors, ground, top: ground - (4 + floors * 3.4) * s, r, toit, cheminees });
      x += w; i++;
    }
    return row;
  };

  // Un plan : façades (rez-de-chaussée commercial, étages, balcons filants aux 2e et 5e), comble mansardé en zinc,
  // lucarnes, souches de cheminées à mitrons ; la rue en dessous, dans l'ombre.
  function couche(g, L, scroll, dy) {
    const s = L.s;
    g.save(); g.translate(0, dy * s);
    const row = SX.toitsRangee(L, scroll);
    g.fillStyle = L.vitre; g.fillRect(-10, row[0].ground, SX.W + 20, SX.H * 2); // la rue
    for (const { x, w, bays, floors, ground, top, r, toit, cheminees } of row) {
      g.fillStyle = L.pierre; g.fillRect(x, top, w + 0.5, ground - top);
      g.fillStyle = mix(L.pierre, '#000000', 0.12); g.fillRect(x + w - Math.max(0.5, 0.25 * s), top, Math.max(0.5, 0.25 * s), ground - top); // mur mitoyen
      if (L.near > 0.3) {
        for (let b = 0; b < bays; b++) {
          const wx = x + (1.2 + b * 2.8) * s;
          for (let f = 0; f < floors; f++) {
            const wy = top + (0.9 + f * 3.4) * s, on = SX.hash(wx * 0.37 + f * 1.7 + L.seed) < 0.08;
            g.fillStyle = on ? L.lit : L.vitre; g.fillRect(wx, wy, Math.max(1, 1.2 * s), Math.max(1, 2.1 * s));
          }
          g.fillStyle = SX.hash(wx + L.seed) < 0.25 ? L.lit : L.vitre; g.fillRect(wx - 0.3 * s, ground - 3.2 * s, 1.8 * s, 3.2 * s); // boutiques
        }
        g.fillStyle = mix(L.vitre, '#000000', 0.3); // balcons filants (2e et dernier étage)
        for (const f of [1, floors - 1]) g.fillRect(x + 0.4 * s, top + (3.1 + f * 3.4) * s, w - 0.8 * s, Math.max(1, 0.35 * s));
      }
      // corniche, puis le comble selon sa forme
      g.fillStyle = L.zincClair; g.fillRect(x - 0.3 * s, top - 0.6 * s, w + 0.6 * s, 0.8 * s);
      const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
      let m = (5 + 2.5 * r(12)) * s, ins = (1.8 + 1.2 * r(14)) * s; // hauteur et pente du comble varient
      if (toit === 'brise') { // brisis raide, terrasson à faible pente
        ins = 0.7 * s; m = 8 * s;
        poly([[x, top - 0.5 * s], [x + ins, top - 5.5 * s], [x + w - ins, top - 5.5 * s], [x + w, top - 0.5 * s]], L.zinc);
        poly([[x + ins, top - 5.5 * s], [x + w * 0.3, top - m], [x + w * 0.7, top - m], [x + w - ins, top - 5.5 * s]], mix(L.zinc, '#000000', 0.25));
        g.fillStyle = L.zincClair; g.fillRect(x + ins, top - 5.6 * s, w - 2 * ins, Math.max(1, 0.3 * s)); m = 5.5 * s;
      } else if (toit === 'attique') { // étage en retrait, terrasse et garde-corps
        g.fillStyle = L.pierre; g.fillRect(x + 1.5 * s, top - 3.4 * s, w - 3 * s, 3 * s);
        g.fillStyle = mix(L.vitre, '#000000', 0.3); g.fillRect(x, top - 1.3 * s, w, Math.max(1, 0.3 * s));
        for (let b = 0; b < bays; b++) { g.fillStyle = SX.hash(b + x + L.seed) < 0.1 ? L.lit : L.vitre; g.fillRect(x + (1.2 + b * 2.8) * s, top - 2.9 * s, Math.max(1, 1.2 * s), Math.max(1, 1.9 * s)); }
        poly([[x + 1.2 * s, top - 3.4 * s], [x + 2.6 * s, top - 5.2 * s], [x + w - 2.6 * s, top - 5.2 * s], [x + w - 1.2 * s, top - 3.4 * s]], L.zinc);
        m = 5.2 * s; ins = w; // pas de lucarnes
      } else if (toit === 'pavillon') { // toit en pointe, épi de faîtage
        m = Math.min(w * 0.45, 9 * s);
        poly([[x, top - 0.5 * s], [x + w / 2, top - m], [x + w, top - 0.5 * s]], L.zinc);
        g.fillStyle = L.zincClair; g.fillRect(x + w / 2 - 0.15 * s, top - m - 1.6 * s, Math.max(1, 0.3 * s), 1.6 * s);
        m *= 0.55; ins = w * 0.3;
      } else if (toit === 'dome') { // dôme d'angle à lanternon
        poly([[x, top - 0.5 * s], [x + ins, top - m], [x + w - ins, top - m], [x + w, top - 0.5 * s]], L.zinc);
        const cx = x + w / 2, rx = Math.min(w * 0.3, 4.5 * s);
        g.fillStyle = L.zincClair; g.beginPath(); g.ellipse ? g.ellipse(cx, top - m, rx, rx * 1.1, 0, Math.PI, 0) : g.arc(cx, top - m, rx, Math.PI, 0); g.fill();
        g.fillStyle = L.pierre; g.fillRect(cx - 0.7 * s, top - m - rx * 1.1 - 1.8 * s, 1.4 * s, 1.8 * s);
        g.fillStyle = L.zinc; g.fillRect(cx - 0.9 * s, top - m - rx * 1.1 - 2.3 * s, 1.8 * s, 0.6 * s);
      } else poly([[x, top - 0.5 * s], [x + ins, top - m], [x + w - ins, top - m], [x + w, top - 0.5 * s]], L.zinc); // mansarde
      if (toit !== 'pavillon') { g.fillStyle = L.zincClair; g.fillRect(x + ins, top - m, Math.max(0, w - 2 * ins), Math.max(1, 0.5 * s)); }
      for (let lx = x + ins + 1.2 * s; lx < x + w - ins - 2 * s; lx += 2.8 * s) { // lucarnes, alignées sur les travées
        g.fillStyle = L.pierre; g.fillRect(lx, top - Math.min(m, 6 * s) * 0.62, 1.8 * s, 2.4 * s);
        g.fillStyle = SX.hash(lx * 0.51 + L.seed) < 0.12 ? L.lit : L.vitre; g.fillRect(lx + 0.45 * s, top - Math.min(m, 6 * s) * 0.5, 0.9 * s, 1.4 * s);
      }
      for (let c = 0; c < cheminees; c++) { // souches de cheminées à mitrons, petites
        const cx = x + w * (0.15 + 0.6 * r(4 + c)), cw = (1.4 + 0.8 * r(6 + c)) * s, ch = (1.4 + 1.0 * r(8 + c)) * s;
        g.fillStyle = L.brique; g.fillRect(cx, top - m - ch, cw, ch + 0.5);
        g.fillStyle = L.mitron; for (let p = cx + 0.3 * s; p < cx + cw - 0.4 * s; p += 0.8 * s) g.fillRect(p, top - m - ch - 0.9 * s, Math.max(1, 0.45 * s), 0.9 * s);
      }
    }
    g.restore();
  }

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
  SX.eiffelPhare = (t) => t * 1.6; // angle du faisceau du phare (rad)
  const half = (h, u) => SX.eiffelProfil(u) * h;

  // Silhouette : pieds et grande arche, 1er étage, jambes jusqu'au 2e, fût, 3e étage, sommet et antenne ; treillis en
  // croix ; galeries éclairées ; scintillement ; phare dont les deux faisceaux balaient la brume.
  function eiffel(g, x, y, h, c, t) {
    const Y = (u) => y - u * h, edge = (u0, u1, sd) => { const pts = []; for (let k = 0; k <= 8; k++) { const u = u0 + (u1 - u0) * k / 8; pts.push([x + sd * half(h, u), Y(u)]); } return pts; };
    const fill = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
    const arc = (u0, apex, w, n = 8) => { const pts = []; for (let k = 0; k <= n; k++) { const a = Math.PI * k / n; pts.push([x - w * Math.cos(a), Y(u0 + (apex - u0) * Math.sin(a))]); } return pts; };
    // phare : deux faisceaux opposés, très pâles
    const a = SX.eiffelPhare(t), top = [x, Y(0.93)];
    for (const d of [0, Math.PI]) {
      const dx = Math.cos(a + d), sq = Math.abs(Math.sin(a + d)) * 0.3 + 0.7, len = 150 * sq;
      g.fillStyle = 'rgba(255,240,200,0.07)'; g.beginPath(); g.moveTo(top[0], top[1]);
      g.lineTo(top[0] + dx * len, top[1] - 6 - 5 * sq); g.lineTo(top[0] + dx * len, top[1] + 4 + 5 * sq); g.closePath(); g.fill();
    }
    // étage du bas : pieds évasés, grande arche (u 0 → 0,13), jusqu'au 1er étage
    fill([...edge(0, 0.165, -1), ...edge(0, 0.165, 1).reverse(), ...arc(0, 0.125, 0.115 * h).reverse()], c);
    // du 1er au 2e étage : deux jambes séparées par une ouverture qui se referme
    const gap = [[x + 0.05 * h, Y(0.185)], [x, Y(0.33)], [x - 0.05 * h, Y(0.185)]];
    fill([...edge(0.175, 0.35, -1), ...edge(0.175, 0.35, 1).reverse(), ...gap], c);
    // fût jusqu'au 3e étage, puis le sommet
    fill([...edge(0.355, 0.9, -1), ...edge(0.355, 0.9, 1).reverse()], c);
    // plates-formes (plus larges que le fût), loge du sommet, antenne
    g.fillStyle = c;
    for (const [u, w, th] of [[0.17, 0.125, 0.018], [0.35, 0.07, 0.014], [0.84, 0.022, 0.01]]) g.fillRect(x - w * h, Y(u) - th * h / 2, 2 * w * h, Math.max(0.6, th * h));
    g.fillRect(x - 0.012 * h, Y(0.92), 0.024 * h, 0.025 * h); g.fillRect(x - 0.2, Y(1), 0.4, 0.08 * h);
    // treillis : croisillons fins, un peu plus clairs que la silhouette
    g.save(); g.strokeStyle = mix(c, BRUME, 0.35); g.lineWidth = 0.28; g.beginPath();
    for (let u = 0.02; u < 0.82; u += u < 0.17 ? 0.035 : u < 0.35 ? 0.04 : 0.06) {
      const u2 = u + (u < 0.17 ? 0.035 : u < 0.35 ? 0.04 : 0.06), w1 = half(h, u) * 0.9, w2 = half(h, u2) * 0.9;
      for (const sd of [-1, 1]) {
        const inner1 = u < 0.125 ? 0.115 * h * Math.cos(Math.asin(Math.min(1, u / 0.125))) : u < 0.33 && u > 0.18 ? 0.05 * h * (0.33 - u) / 0.15 : 0;
        const i1 = Math.max(inner1, w1 * 0.25);
        g.moveTo(x + sd * w1, Y(u)); g.lineTo(x + sd * i1, Y(u2)); g.moveTo(x + sd * i1, Y(u)); g.lineTo(x + sd * w2, Y(u2));
      }
    }
    g.stroke(); g.restore();
    // galeries éclairées des plates-formes
    g.fillStyle = 'rgba(255,214,140,0.8)';
    for (const [u, w] of [[0.17, 0.12], [0.35, 0.065], [0.84, 0.02]]) for (let k = -1; k <= 1; k += 0.25) g.fillRect(x + k * w * h - 0.2, Y(u) - 0.3, 0.45, 0.45);
    g.fillStyle = '#fff6dc'; // scintillement
    for (const [u, v] of SX.eiffelScintille(t)) g.fillRect(x + v * half(h, u) * 0.8 - 0.3, Y(u) - 0.3, 0.7, 0.7);
    if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#ffd27a'; g.fillRect(x - 0.6, Y(1) - 1, 1.2, 1.2); } // feu du sommet
  }

  // --- Survol en 3D : îlots haussmanniens au premier plan, à 15 m au-dessus des toits ; au loin, les plans 2D dans la brume.
  const P = SX.P3, M = SX.M, ROW = 26, DEPTH = 12; // un îlot tous les 26 m (12 m d'immeubles, 14 m de rue)
  const rows = new Map();
  function row(k) { // immeubles de l'îlot k, façades sur la rue en z = -k * ROW (mis en cache)
    if (rows.has(k)) return rows.get(k);
    const list = [], z0 = -k * ROW - DEPTH;
    let x = -95 + SX.hash(k * 7.7) * 10, i = 0;
    while (x < 95) {
      const w = 8 + Math.floor(SX.hash(k * 31.3 + i * 2.9) * 5) * 2, seed = k * 100 + i;
      const b = M.toitParisien(w, DEPTH, { seed, lit: 0.18 });
      list.push({ x, w, b, mesh: P.transform(b.mesh, { t: [x, 0, z0] }), seed });
      x += w; i++;
      if (SX.hash(k * 13.1 + i * 5.3) < 0.14) x += 12; // rue transversale
    }
    const street = P.box([-95, -0.1, -k * ROW], [95, 0, -k * ROW + ROW - DEPTH], '#2b2f36');
    rows.set(k, { list, street }); return rows.get(k);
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
  const FOG = 150, LIGHT = { light: [-0.5, 0.75, 0.45], ambient: 0.5, fog: BRUME, fogFar: FOG };
  // Caméra : le drone avance au-dessus des toits en pivotant lentement de gauche à droite (panoramique de 40°),
  // puis plonge vers la rue à la fin.
  const DUR = 6;
  SX.toitsCamera = (t) => {
    const dive = ease((t - (DUR - 1.2)) / 1.2), cz = 40 - t * 6, cy = 38 - 10 * dive, yaw = -0.35 + 0.7 * ease(t / (DUR - 0.6));
    const cam = P.camera([0, cy, cz], [-100 * Math.sin(yaw), cy - 7.6 - 60 * dive, cz - 100 * Math.cos(yaw)], 50);
    return { cam, yaw, dive, cz };
  };
  function ville(g, t) {
    const { cam, yaw, cz } = SX.toitsCamera(t);
    const k0 = Math.max(0, Math.ceil((cz - 30) / ROW) - 1), k1 = Math.floor((cz - 0) / ROW) + 6;
    for (let k = k0 + 5; k >= k0; k--) { // du plus lointain au plus proche
      if (-k * ROW > cz - 8) continue;
      const R = row(k), zf = -k * ROW, dist = cz - zf, fogK = Math.min(1, dist / FOG);
      P.render(g, [R.street], cam, LIGHT);
      const ax = -dist * Math.tan(yaw); // axe du regard à cette profondeur
      const items = R.list.filter((it) => Math.abs(it.x + it.w / 2 - ax) < dist * 0.62 + 20).sort((a, b) => Math.abs(b.x + b.w / 2) - Math.abs(a.x + a.w / 2));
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
      const { cam, dive } = SX.toitsCamera(t);
      // au loin : les plans 2D, de plus en plus noyés dans la brume ; ils suivent la rotation de la caméra
      const far = P.project([0, cam.pos[1], cam.pos[2] - 1e4], cam), pan = far ? far[0] - SX.W / 2 : 0;
      SX.toitsCouches().slice(0, 4).forEach((c, k) => {
        couche(g, c, t * 3 * c.s + 40 * c.s - pan, -10 * (1 - c.near) * dive - 40 * dive);
        if (k === 1) eiffel(g, 214 - t * 3 * 0.5 + pan, c.y - 4 - 40 * dive, 74, mix('#2a303b', BRUME, 0.42), t); // la brume voile la tour
        g.fillStyle = 'rgba(138,144,153,0.10)'; g.fillRect(0, 0, SX.W, SX.H); // voile de brume entre les plans
      });
      ville(g, t); // au premier plan : la ville en 3D
      SX.rain(g, t, 110);
      g.fillStyle = 'rgba(20,28,40,0.2)'; g.fillRect(0, 0, SX.W, SX.H);
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
