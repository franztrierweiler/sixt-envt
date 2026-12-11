// Tour Eiffel en 3D (1 unité = 1 m, 330 m antenne comprise), pieds à y = 0, centrée en x = z = 0 :
// quatre piliers courbes à treillis (montants d'arête en cornière, croisillons en X, entretoises), grandes arches
// décoratives sous le 1er étage, 1er étage (57 m) et 2e étage (116 m) avec galeries vitrées éclairées et garde-corps,
// fût à treillis qui s'affine en exponentielle jusqu'au 3e étage (276 m), campanile, phare et antenne jusqu'à 330 m.
// Les barres sont des rubans plats (une face, visibles des deux côtés) : le treillis reste ajouré pour ~750 faces.
(function (SX) {
  const P = SX.P3, H = 330;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp = (a, b, k) => a + (b - a) * k;

  // Demi-largeur extérieure (m) à la hauteur y : interpolation logarithmique entre les cotes réelles
  // (base 125 m, 1er étage 70,7 m, 2e 41 m, 3e 16,5 m), soit une courbe proche de l'exponentielle.
  const COTES = [[0, 62.5], [57, 35.4], [116, 20.5], [160, 14], [210, 9.4], [276, 5.6], [300, 3.4]];
  const demi = SX.eiffelDemi = (y) => {
    y = Math.max(0, Math.min(300, y));
    for (let k = 1; k < COTES.length; k++) if (y <= COTES[k][0]) {
      const [y0, a] = COTES[k - 1], [y1, b] = COTES[k];
      return a * Math.pow(b / a, (y - y0) / (y1 - y0));
    }
    return COTES[COTES.length - 1][1];
  };
  // Épaisseur d'un pilier (m) : 25 m au sol, 9 m sous le 2e étage, où les quatre piliers se rejoignent.
  const pile = (y) => lerp(25, 9, Math.pow(Math.min(1, y / 116), 0.8));

  // Ruban de A à B, large de w, couché dans le plan de normale n (une seule face, visible des deux côtés).
  function ruban(A, B, w, n, c) {
    const o = unit(cross(sub(B, A), n)).map((v) => v * w / 2);
    return { verts: [[A[0] - o[0], A[1] - o[1], A[2] - o[2]], [A[0] + o[0], A[1] + o[1], A[2] + o[2]], [B[0] + o[0], B[1] + o[1], B[2] + o[2]], [B[0] - o[0], B[1] - o[1], B[2] - o[2]]], faces: [{ i: [0, 1, 2, 3], c }] };
  }
  // Quadrilatère (une face) ; e : émissif.
  const quad = (a, b, c2, d, c, e) => ({ verts: [a, b, c2, d], faces: [{ i: [0, 1, 2, 3], c, e }] });

  // Treillis d'une colonne à section carrée : niveaux ys, coins(y) → 4 coins [x, z] dans l'ordre du pourtour,
  // montants en cornière (deux rubans par arête), croisillons en X sur les 4 faces, entretoises horizontales.
  function treillis(parts, ys, coins, o) {
    const N = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]; // normale approchée de la face k (coin k → coin k+1)
    const at = (y) => coins(y).map(([x, z]) => [x, y, z]);
    for (let s = 0; s + 1 < ys.length; s++) {
      const A = at(ys[s]), B = at(ys[s + 1]), wa = o.chord(ys[s]), wb = o.chord(ys[s + 1]), w = (wa + wb) / 2;
      for (let k = 0; k < 4; k++) {
        const k2 = (k + 1) % 4, n = o.normal ? o.normal(k) : N[k];
        // montant d'arête : cornière (ruban dans chacune des deux faces adjacentes)
        parts.push(ruban(A[k], B[k], w, n, o.c));
        const dedans = o.inner && Math.abs(A[k][0]) + Math.abs(A[k][2]) === Math.min(...A.map((p) => Math.abs(p[0]) + Math.abs(p[2])));
        if (!dedans) parts.push(ruban(A[k], B[k], w, o.normal ? o.normal((k + 3) % 4) : N[(k + 3) % 4], o.c)); // arête intérieure du pilier : un seul ruban
        if (o.skip && o.skip(k)) continue;
        parts.push(ruban(A[k], B[k2], w * 0.45, n, o.d), ruban(A[k2], B[k], w * 0.45, n, o.d)); // croisillon
        if (s % (o.tie || 1) === 0) parts.push(ruban(A[k], A[k2], w * 0.5, n, o.d)); // entretoise
      }
    }
  }

  const CACHE = new Map();
  SX.eiffelTour = (o = {}) => {
    const key = JSON.stringify(o);
    if (CACHE.has(key)) return CACHE.get(key);
    const C = o.color || '#7a634d', D = o.dark || '#5f4c3b', L = o.lit === false ? '#6a5a48' : (o.light || '#ffd889'), E = o.lit !== false;
    const parts = [];
    const chordLeg = (y) => pile(y) * 0.2;

    // --- Quatre piliers (0 → 116 m), dont l'arête intérieure se courbe plus vite que l'extérieure.
    const yLeg = [0, 15, 31, 46, 57, 77, 96, 116];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      // coins dans l'ordre du pourtour (faces : extérieure z, extérieure x, intérieure z, intérieure x selon le pilier)
      const coins = (y) => {
        const w = demi(y), i = w - pile(y);
        const sq = [[i, i], [w, i], [w, w], [i, w]].map(([a, b]) => [sx * a, sz * b]);
        return sx * sz > 0 ? sq : sq.reverse(); // sens direct quel que soit le pilier
      };
      const nrm = (k) => { // normale de la face k, calculée sur le pilier à mi-hauteur
        const c = coins(40), m = [(c[k][0] + c[(k + 1) % 4][0]) / 2, (c[k][1] + c[(k + 1) % 4][1]) / 2];
        const ctr = [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2];
        const d = [m[0] - ctr[0], m[1] - ctr[1]];
        return Math.abs(d[0]) > Math.abs(d[1]) ? [Math.sign(d[0]), 0, 0] : [0, 0, Math.sign(d[1])];
      };
      treillis(parts, yLeg, coins, { chord: chordLeg, c: C, d: D, normal: nrm, tie: 2, inner: true });
    }

    // --- Grandes arches décoratives entre les piliers, sous le 1er étage (deux arcs concentriques + rayons).
    const ARC = 10;
    for (let side = 0; side < 4; side++) {
      const rot = (x, y, z) => [[x, y, z], [z, y, -x], [-x, y, -z], [-z, y, x]][side]; // face +z, puis les autres
      const n = rot(0, 0, 1);
      const pt = (k, r, h) => { // point de l'arc k/ARC (ellipse), rayon r, flèche h, sur la face de la tour
        const th = Math.PI * k / ARC, y = 5 + h * Math.sin(th), x = -r * Math.cos(th);
        return rot(x, y, demi(y) - pile(y) * 0.12);
      };
      const r0 = demi(5) - pile(5) + 1;
      for (let k = 0; k < ARC; k++) {
        parts.push(ruban(pt(k, r0, 45), pt(k + 1, r0, 45), 2.2, n, C), ruban(pt(k, r0 - 4, 40), pt(k + 1, r0 - 4, 40), 1.4, n, C));
        if (k % 2) parts.push(ruban(pt(k, r0, 45), pt(k, r0 - 4, 40), 0.8, n, D)); // rayons entre les deux arcs
      }
    }

    // --- 1er étage (57 m) : poutre-frise, plancher, pavillons vitrés éclairés, garde-corps.
    const etage = (y, hw, haut, vitres, inset) => {
      parts.push(P.box([-hw, y - 5, -hw], [hw, y, hw], D)); // poutre de ceinture et plancher
      const g = hw - inset, y0 = y + 0.6, y1 = y + haut;
      parts.push(P.box([-g, y1, -g], [g, y1 + 1.2, g], C)); // toit des pavillons
      for (let side = 0; side < 4; side++) {
        const rot = ([x, yy, z]) => [[x, yy, z], [z, yy, -x], [-x, yy, -z], [-z, yy, x]][side];
        // vitres éclairées séparées par des montants sombres (sur la face extérieure des pavillons)
        for (let k = 0; k < vitres; k++) {
          const a = -g + (2 * g) * (k + 0.12) / vitres, b = -g + (2 * g) * (k + 0.88) / vitres;
          parts.push(quad(rot([a, y0, g]), rot([b, y0, g]), rot([b, y1, g]), rot([a, y1, g]), L, E));
        }
        parts.push(ruban(rot([-hw, y + 1.6, hw]), rot([hw, y + 1.6, hw]), 1.2, rot([0, 0, 1]), C)); // garde-corps
        parts.push(quad(rot([-hw, y - 5, hw + 0.2]), rot([hw, y - 5, hw + 0.2]), rot([hw, y - 6.5, hw + 0.2]), rot([-hw, y - 6.5, hw + 0.2]), C)); // frise sous la poutre
      }
    };
    etage(57, 36, 5.5, 7, 3);
    etage(116, 21, 4, 5, 2.5);

    // --- Fût : la tour se referme au-dessus du 2e étage, treillis en X jusqu'au 3e étage.
    const yFut = [116, 134, 153, 173, 195, 219, 246, 276];
    treillis(parts, yFut, (y) => { const w = demi(y); return [[-w, -w], [w, -w], [w, w], [-w, w]]; }, { chord: (y) => 0.5 + demi(y) * 0.09, c: C, d: D, tie: 2 });

    // --- 3e étage (276 m) : cabine vitrée éclairée, balcon ; campanile, phare et antenne.
    parts.push(P.box([-8.5, 272, -8.5], [8.5, 276, 8.5], D));
    for (let side = 0; side < 4; side++) {
      const rot = ([x, yy, z]) => [[x, yy, z], [z, yy, -x], [-x, yy, -z], [-z, yy, x]][side];
      for (let k = 0; k < 3; k++) {
        const a = -6 + 12 * (k + 0.1) / 3, b = -6 + 12 * (k + 0.9) / 3;
        parts.push(quad(rot([a, 276.5, 6.2]), rot([b, 276.5, 6.2]), rot([b, 280.5, 6.2]), rot([a, 280.5, 6.2]), L, E));
      }
      parts.push(ruban(rot([-8.5, 277.5, 8.5]), rot([8.5, 277.5, 8.5]), 1, rot([0, 0, 1]), C)); // balcon
    }
    parts.push(P.box([-6, 276, -6], [6, 281, 6], D), P.box([-7, 281, -7], [7, 282.5, 7], C));
    // campanile : quatre arcs-boutants qui portent le phare
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      parts.push(ruban([sx * 5.5, 282.5, sz * 5.5], [sx * 2.2, 296, sz * 2.2], 1.4, [sz, 0, -sx], C));
      parts.push(ruban([sx * 5.5, 282.5, sz * 5.5], [sx * 2.2, 296, sz * 2.2], 1.4, [sz, 0, sx], C));
    }
    const lampe = P.cyl(0, 0, 1.6, 1.6, 297, 300, L, 8);
    if (E) for (const f of lampe.faces) f.e = true;
    parts.push(P.cyl(0, 0, 2.6, 2.6, 289, 291, D, 8)); // galerie du campanile
    parts.push(P.cyl(0, 0, 2.2, 2.2, 296, 297, C, 8), lampe, P.cyl(0, 0, 1.8, 0.4, 300, 302, C, 8)); // phare et coupole
    parts.push(P.cyl(0, 0, 0.9, 0.6, 302, 315, D, 6), P.cyl(0, 0, 0.45, 0.15, 315, H, D, 4)); // antennes

    let m = P.merge(...parts);
    for (const v of m.verts) if (v[1] < 0) v[1] = 0; // pieds des barres inclinées ramenés au sol
    if (o.pos || o.s || o.ry) m = P.transform(m, { t: o.pos, s: o.s, ry: o.ry });
    CACHE.set(key, m);
    return m;
  };
  SX.EIFFEL_H = H;

  // Points du scintillement (instant t) : [hauteur y, abscisse a ∈ [−1, 1] sur la face], tirés au hasard
  // tous les 1/12 s ; sous le 2e étage, seulement sur les piliers (pas dans le vide entre eux).
  SX.eiffelEtincelles = (t, n = 60) => {
    const k = Math.floor(t * 12), out = [];
    for (let i = 0; i < n; i++) {
      if (SX.hash(k * 1.37 + i * 0.731) > 0.45) continue;
      const y = 4 + Math.pow(SX.hash(i * 3.17 + 0.5), 1.4) * 290;
      let a = SX.hash(i * 7.31 + k * 0.013) * 2 - 1;
      if (y < 116) { const w = demi(y), p = pile(y) / w; a = Math.sign(a || 1) * (1 - p + Math.abs(a) * p); }
      out.push([y, a, i]);
    }
    return out;
  };
  // Scintillement dessiné en 2D au-dessus du rendu : chaque point est placé sur les deux faces tournées vers la caméra.
  SX.eiffelScintille = (g, cam, t, pos = [0, 0, 0], o = {}) => {
    const dx = cam.pos[0] - pos[0], dz = cam.pos[2] - pos[2], s = o.s || 1;
    const fx = Math.sign(dx) || 1, fz = Math.sign(dz) || 1;
    g.fillStyle = o.color || '#fff7de';
    let n = 0;
    for (const [y, a, i] of SX.eiffelEtincelles(t, o.n)) {
      const w = demi(y) * s, face = i % 2;
      const p = face ? [pos[0] + a * w, pos[1] + y * s, pos[2] + fz * w] : [pos[0] + fx * w, pos[1] + y * s, pos[2] + a * w];
      const q = P.project(p, cam);
      if (!q || q[0] < 0 || q[0] > SX.W || q[1] < 0 || q[1] > SX.H) continue;
      const r = Math.max(0.35, Math.min(1.2, 300 / q[2]));
      g.fillRect(q[0] - r / 2, q[1] - r / 2, r, r);
      n++;
    }
    return n;
  };
  // Phare du sommet : deux faisceaux opposés qui tournent (un tour en 8 s), dessinés en 2D depuis le phare.
  SX.eiffelPhare = (g, cam, t, pos = [0, 0, 0], o = {}) => {
    const s = o.s || 1, top = [pos[0], pos[1] + 298.5 * s, pos[2]], c = P.project(top, cam);
    if (!c) return false;
    const len = o.len || 900, ang = t * Math.PI * 2 / (o.period || 8);
    g.fillStyle = o.color || 'rgba(255,236,190,0.16)';
    for (const a of [ang, ang + Math.PI]) {
      let ok = true; const ends = [];
      for (const da of [-0.018, 0.018]) {
        let q = null;
        for (let l = len; l > 20 && !q; l *= 0.6) q = P.project([top[0] + Math.cos(a + da) * l, top[1] + 4, top[2] + Math.sin(a + da) * l], cam);
        if (!q) { ok = false; break; }
        ends.push(q);
      }
      if (!ok) continue;
      g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(ends[0][0], ends[0][1]); g.lineTo(ends[1][0], ends[1][1]); g.closePath(); g.fill();
    }
    g.fillStyle = '#fff2c8';
    g.fillRect(c[0] - 0.6, c[1] - 0.6, 1.2, 1.2);
    return true;
  };
  // Mêmes fonctions sous un espace de noms propre (à l'abri d'un autre fichier qui redéfinirait SX.eiffelScintille).
  SX.eiffel = { tour: SX.eiffelTour, demi, etincelles: SX.eiffelEtincelles, scintille: SX.eiffelScintille, phare: SX.eiffelPhare };
})(globalThis.SX);
