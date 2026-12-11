// Plan 0 bis — Survol des toits (10 s) : à l'aube, sous une pluie fine, une mer de toits de Paris à perte de vue, tout
// en 3D : îlots haussmanniens détaillés au premier plan (zinc, lucarnes, mitrons, façades), puis immeubles en volumes
// simplifiés jusqu'à l'horizon (combles mansardés, pignons, souches, rangées de fenêtres), un dôme et un clocher, dans
// une brume légère ; la tour Eiffel au loin, qui scintille. Le drone glisse lentement au-dessus des toits en pivotant ;
// vers le milieu, une trouée s'ouvre dans les nuages, des rayons de soleil dorent une partie des toits et la pluie
// cesse peu à peu ; à la fin, le drone plonge vers la rue.
(function (SX) {
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
  const BRUME = SX.TOITS_BRUME = '#8a9099', HORIZON = 64;
  const P = SX.P3, M = SX.M, ROW = 26, DEPTH = 12; // un îlot tous les 26 m (12 m d'immeubles, 14 m de rue)
  const EIFFEL_POS = [-90, 0, -2000];

  // --- Îlots proches, détaillés : immeubles de SX.M.toitParisien et façades dessinées en 2D.
  const rows = new Map();
  function row(k) { // immeubles de l'îlot k, façades sur la rue en z = -k * ROW (mis en cache)
    if (rows.has(k)) return rows.get(k);
    const list = [], z0 = -k * ROW - DEPTH;
    const HW = 95 + k * 15;
    let x = -HW + SX.hash(k * 7.7) * 10, i = 0;
    while (x < HW) {
      const w = 8 + Math.floor(SX.hash(k * 31.3 + i * 2.9) * 5) * 2, seed = k * 100 + i;
      const b = M.toitParisien(w, DEPTH, { seed, lit: 0.18 });
      list.push({ x, w, b, mesh: P.transform(b.mesh, { t: [x, 0, z0] }), seed, H: 4.2 + b.floors * 3.1 });
      x += w; i++;
      if (SX.hash(k * 13.1 + i * 5.3) < 0.14) x += 12; // rue transversale
    }
    const street = sol(k, HW, ROW - 14);
    rows.set(k, { list, street }); return rows.get(k);
  }
  // Sol de l'îlot k : la rue devant les façades et le dessous des immeubles (visible dans les rues transversales).
  const sol = (k, HW, back) => P.box([-HW, -0.1, -k * ROW - back], [HW, 0, -k * ROW + ROW - DEPTH], '#30353d');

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

  // --- Îlots lointains, en volumes. Chaque immeuble a sa largeur et sa hauteur (3 à 7 étages) : corps de pierre, comble
  // mansardé à deux pentes (brisis raide, terrasson doux jusqu'au faîtage, à l'avant comme à l'arrière), pignons de
  // pierre plus sombre aux deux bouts, souche de cheminée sur le mur mitoyen. Niveau de détail selon l'éloignement :
  //   1 (îlots 3 à 7, 80–230 m) : lucarnes, fenêtres des étages hauts (quelques-unes allumées), balcon filant, réverbères ;
  //   2 (îlots 8 à 13, 230–380 m) : souches une fois sur deux, quelques fenêtres allumées ;
  //   3 (un îlot sur trois à sept, jusqu'à ~900 m) : le volume seul, de rares fenêtres allumées.
  // Les façades d'un îlot sont alignées sur la rue : rien de l'îlot ne passe devant elles, d'où un seul calque de
  // fenêtres par îlot, rendu après les volumes ; les volumes, eux, sont rendus un par un, du plus excentré au plus
  // central (la caméra reste en x = 0), pour que les pignons se recouvrent dans le bon ordre.
  const STONE = '#e4d9c3', PIGNON = '#b5a78f', BRISIS = '#66727f', TERRASSON = '#8e9aa6', SOUCHE = '#a58268', VITRE = '#363c45', LIT = '#ffcf7a';
  const FAR_KS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 16, 20, 26, 33];
  const lodOf = (k) => (k <= 7 ? 1 : k <= 13 ? 2 : 3);
  SX.TOITS_LOINS = FAR_KS;
  function corps(b, zf) { // volume convexe : profil (z, y) extrudé de x à x + w ; 15e sommet = centre, pour éliminer les faces cachées
    const x1 = b.x + b.w, zb = zf - b.D, zr = zf - b.D / 2, { H, R1, R2, s1 } = b;
    const prof = [[zf, 0], [zf, H], [zf - s1, H + R1], [zr, H + R1 + R2], [zb + s1, H + R1], [zb, H], [zb, 0]];
    const verts = [...prof.map(([z, y]) => [b.x, y, z]), ...prof.map(([z, y]) => [x1, y, z]), [b.x + b.w / 2, (H + R1) / 2, zr]];
    const F = (i, c) => ({ i, c, ci: 14 });
    const m = { verts, faces: [F([0, 7, 8, 1], STONE), F([1, 8, 9, 2], BRISIS), F([2, 9, 10, 3], TERRASSON), F([3, 10, 11, 4], TERRASSON), F([0, 1, 2, 3, 4, 5, 6], PIGNON), F([7, 8, 9, 10, 11, 12, 13], PIGNON)] };
    if (!b.souche) return m;
    const sx = b.souche < 0 ? b.x : x1, top = H + R1 + R2 + 1.3; // souche à cheval sur le mur mitoyen
    return P.merge(m, P.box([sx - 0.35, H + R1 - 0.5, zr - 1.8], [sx + 0.35, top, zr + 1.8], SOUCHE));
  }
  const loins = new Map();
  SX.toitsLoin = (k) => {
    if (loins.has(k)) return loins.get(k);
    const lod = lodOf(k), zf = -k * ROW, step = (FAR_KS[FAR_KS.indexOf(k) + 1] || k + 4) - k, dist = 40 - zf;
    const HW = 70 + 0.85 * dist, fk = Math.min(1, dist / FOG), lit = mix(LIT, BRUME, fk * 0.55);
    const list = [], lamps = [];
    const q = (pts, c, e) => ({ verts: pts, faces: [{ i: pts.map((_, n) => n), c, e }] });
    let x = -HW + SX.hash(k * 7.7) * 10, i = 0;
    while (x < HW) {
      const r = (n) => SX.hash(k * 53.17 + i * 7.71 + n * 1.313);
      const w = (lod === 1 ? 8 : lod === 2 ? 10 : 16) + Math.floor(r(1) * 6) * 2;
      const u = r(2), floors = u < 0.12 ? 3 : u < 0.3 ? 4 : u < 0.75 ? 5 : u < 0.92 ? 6 : 7;
      const pav = r(4) < 0.18, H = 4.2 + floors * 3.1;
      const b = { x, w, H, floors, D: DEPTH + (step - 1) * 8 + Math.floor(r(3) * 3) * 1.5, R1: pav ? 4.4 : 2.5 + r(5) * 0.9, R2: pav ? 2.4 : 0.7 + r(6) * 0.7, s1: pav ? 1.5 : 0.8, seed: k * 1000 + i };
      if (r(7) < (lod === 1 ? 0.75 : lod === 2 ? 0.45 : 0)) b.souche = r(8) < 0.5 ? -1 : 1;
      b.mesh = corps(b, zf);
      list.push(b);
      const v0 = (fl) => 4.6 + fl * 3.1, deco = [], lits = [];
      if (lod === 1) { // fenêtres des deux étages hauts, balcon filant du dernier étage, lucarnes
        const bays = Math.max(2, Math.floor(w / 2.6)), bw = (w - 1) / bays;
        for (let fl = floors - (k <= 4 ? 2 : 1); fl < floors; fl++) for (let j = 0; j < bays; j++) {
          const u0 = x + 0.5 + (j + 0.25) * bw, u1 = u0 + bw * 0.5, on = r(20 + fl * 7 + j) < 0.1;
          (on ? lits : deco).push(q([[u0, v0(fl), zf + 0.04], [u1, v0(fl), zf + 0.04], [u1, v0(fl) + 1.9, zf + 0.04], [u0, v0(fl) + 1.9, zf + 0.04]], on ? lit : VITRE, on));
        }
        deco.push(q([[x + 0.3, v0(floors - 1) - 0.4, zf + 0.04], [x + w - 0.3, v0(floors - 1) - 0.4, zf + 0.04], [x + w - 0.3, v0(floors - 1) - 0.05, zf + 0.04], [x + 0.3, v0(floors - 1) - 0.05, zf + 0.04]], '#22252a'));
        const nl = Math.max(1, Math.floor(w / 6)), zl = zf - 0.1;
        for (let j = 0; j < nl; j++) {
          const c = x + (j + 0.5) * w / nl, on = r(60 + j) < 0.15;
          (on ? lits : deco).push(q([[c - 0.5, H + 0.2, zl], [c + 0.5, H + 0.2, zl], [c + 0.5, H + 1.6, zl], [c, H + 2.2, zl], [c - 0.5, H + 1.6, zl]], on ? lit : '#d9cdb6', on));
        }
      } else if (r(9) < (lod === 2 ? 0.35 : 0.2)) { // une fenêtre allumée, à un étage haut
        const u0 = x + 1 + r(10) * (w - 3), fl = floors - 1 - Math.floor(r(11) * 2);
        lits.push(q([[u0, v0(fl), zf + 0.05], [u0 + 1.2, v0(fl), zf + 0.05], [u0 + 1.2, v0(fl) + 1.9, zf + 0.05], [u0, v0(fl) + 1.9, zf + 0.05]], lit, true));
      }
      if (deco.length) b.deco = P.merge(...deco);
      if (lits.length) b.lits = P.merge(...lits);
      x += w; i++;
      if (r(12) < 0.13) x += 10 + Math.floor(r(13) * 3) * 3; // rue transversale
    }
    if (lod === 1) for (let lx = -HW + SX.hash(k * 3.3) * 22; lx < HW; lx += 22) { // réverbères allumés le long de la rue
      lamps.push(q([[lx - 0.3, 4.2, zf + 1.6], [lx + 0.3, 4.2, zf + 1.6], [lx + 0.3, 4.8, zf + 1.6], [lx - 0.3, 4.8, zf + 1.6]], mix('#ffd98f', BRUME, fk * 0.5), true));
    }
    const R = { k, lod, zf, list, lamps, ground: lod < 3 ? sol(k, HW, step * ROW - 14) : null };
    if (lod === 3) { // au loin : volumes regroupés par paquets de cinq (le rendu écarte les paquets hors champ)
      R.paquets = [];
      for (let j = 0; j < list.length; j += 5) R.paquets.push(P.merge(...list.slice(j, j + 5).map((b) => [b.mesh, b.lits].filter(Boolean)).flat()));
    }
    loins.set(k, R); return R;
  };

  // --- Repères lointains : un dôme sur tambour à colonnes et lanternon, un clocher à flèche d'ardoise (sans modèle réel).
  let REPERES = null;
  SX.toitsReperes = () => {
    if (REPERES) return REPERES;
    const S = '#d8cdb6', DOME = '#6f7c89', ARD = '#56606b';
    const demiSphere = (ctr, r, c, n) => { const s = P.sphere(ctr, r, c, n); return { verts: s.verts, faces: s.faces.slice(0, n * Math.ceil(n / 4)) }; };
    const dome = P.merge(P.box([-26, 0, -20], [26, 22, 20], S), P.box([-14, 22, -14], [14, 26, 14], S), P.cyl(0, 0, 13, 13, 26, 44, S, 12),
      P.cyl(0, 0, 13.6, 13.6, 43, 45, '#cfc3aa', 12), demiSphere([0, 45, 0], 12.5, DOME, 12), P.cyl(0, 0, 2.4, 2.2, 56, 63, S, 6), P.cyl(0, 0, 2.2, 0.2, 63, 68, DOME, 6));
    const pyr = (cx, cz, hw, y0, y1, c) => ({ verts: [[cx - hw, y0, cz - hw], [cx + hw, y0, cz - hw], [cx + hw, y0, cz + hw], [cx - hw, y0, cz + hw], [cx, y1, cz], [cx, (y0 + y1) / 3, cz]],
      faces: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]].map((i) => ({ i, c, ci: 5 })) });
    const clocher = P.merge(P.box([-8, 0, -16], [8, 17, 30], S), P.transform(P.prism([[-8.5, 17], [8.5, 17], [0, 25]], -16, 30, ARD), {}),
      P.box([-5, 0, 22], [5, 36, 32], S), P.box([-4, 36, 23], [4, 44, 31], S), P.box([-4.05, 38, 26], [4.05, 42, 28], '#2c2f35'), pyr(0, 27, 4.6, 44, 66, ARD));
    REPERES = [{ z: -590, mesh: P.transform(dome, { t: [165, 0, -590] }) }, { z: -330, mesh: P.transform(clocher, { t: [-150, 0, -330] }) }];
    return REPERES;
  };

  // --- Soleil : la trouée s'ouvre vers 3,5 s et les rayons arrivent sur les toits ; tache de lumière au sol, en monde.
  SX.toitsSoleil = (t) => ease((t - 3.5) / 3.5);
  const TACHE = [-25, -175]; // centre de la tache de soleil (x, z), en mètres
  const rayonTache = (t) => 25 + 75 * SX.toitsSoleil(t);
  SX.toitsEclaire = (x, z, t) => { // éclairement de 0 à 1 du point (x, z) par la trouée
    const s = SX.toitsSoleil(t), d = Math.hypot((x - TACHE[0]) * 0.8, z - TACHE[1]), r = rayonTache(t);
    return s * Math.max(0, Math.min(1, (r - d) / (0.4 * r)));
  };
  const DORE = '#ffa944', dores = new WeakMap();
  const dore = (m) => { // même maillage, couleurs réchauffées (le zinc et la pierre dorés par le soleil)
    if (!dores.has(m)) dores.set(m, { verts: m.verts, faces: m.faces.map((f) => ({ i: f.i, c: f.e ? f.c : mix(f.c, DORE, 0.5), e: f.e, ci: f.ci })) });
    return dores.get(m);
  };

  const FOG = 900, LIGHT = { light: [-0.5, 0.75, 0.45], ambient: 0.5, fog: BRUME, fogFar: FOG }; // brume légère : on voit loin
  const SUN = { light: [0.35, 0.8, 0.5], ambient: 0.62, fog: BRUME, fogFar: FOG * 1.4 }; // lumière chaude, plus forte
  const NEAR_ROWS = 2; // îlots détaillés (0 à 2), puis îlots en volumes simplifiés jusqu'à l'horizon
  // Caméra : le drone avance lentement (2 m/s) au-dessus des toits en pivotant de gauche à droite (panoramique de 40°),
  // puis plonge vers la rue à la fin.
  const DUR = 10;
  SX.toitsCamera = (t) => {
    const dive = ease((t - (DUR - 1.4)) / 1.4), cz = 40 - t * 2, cy = 38 - 10 * dive, yaw = -0.3 + 0.6 * ease(t / (DUR - 0.8));
    const cam = P.camera([0, cy, cz], [-100 * Math.sin(yaw), cy - 7.6 - 60 * dive, cz - 100 * Math.cos(yaw)], 50);
    return { cam, yaw, dive, cz };
  };
  // Un bâtiment : rendu normal, ou doré et plus lumineux dans la tache de soleil.
  function bati(g, mesh, x, z, cam, t) {
    const e = SX.toitsEclaire(x, z, t);
    if (e < 0.3) P.render(g, [mesh], cam, LIGHT);
    else P.render(g, [dore(mesh)], cam, { ...SUN, ambient: SUN.ambient + 0.12 * e, flash: 0.12 * e });
  }
  function ville(g, t) {
    const { cam, yaw, cz } = SX.toitsCamera(t);
    const k0 = Math.max(0, Math.ceil((cz - 30) / ROW) - 1);
    const vu = (x, w, dist) => Math.abs(x + w / 2 + dist * Math.tan(yaw)) < dist * 0.5 + w / 2 + 8; // dans le champ (50°)
    const layers = [...FAR_KS.map((k) => ({ z: -k * ROW, far: k })), ...SX.toitsReperes().map((r) => ({ z: r.z + 25, rep: r }))];
    for (let k = k0; k <= k0 + NEAR_ROWS; k++) layers.push({ z: -k * ROW, near: k });
    layers.sort((a, b) => a.z - b.z); // du plus lointain au plus proche
    for (const L of layers) {
      if (L.rep) { P.render(g, [L.rep.mesh], cam, { ...LIGHT, fogFar: FOG * 1.5 }); continue; }
      const zf = L.z, dist = cz - zf;
      if (zf > cz - 8) continue;
      if (L.far !== undefined) {
        const R = SX.toitsLoin(L.far), items = R.list.filter((b) => vu(b.x, b.w, dist));
        if (R.ground) P.render(g, [R.ground], cam, LIGHT);
        if (R.lod === 3) { P.render(g, R.paquets, cam, LIGHT); continue; }
        for (const b of items.sort((a, c) => Math.abs(c.x + c.w / 2) - Math.abs(a.x + a.w / 2))) bati(g, b.mesh, b.x + b.w / 2, zf - b.D / 2, cam, t);
        P.render(g, items.map((b) => b.deco).filter(Boolean), cam, LIGHT);
        P.render(g, items.map((b) => b.lits).filter(Boolean).concat(R.lamps), cam, LIGHT);
        continue;
      }
      const R = row(L.near), fogK = Math.min(1, dist / FOG);
      P.render(g, [R.street], cam, LIGHT);
      const items = R.list.filter((it) => vu(it.x, it.w, dist)).sort((a, b) => Math.abs(b.x + b.w / 2) - Math.abs(a.x + a.w / 2));
      for (const it of items) { bati(g, it.mesh, it.x + it.w / 2, zf - DEPTH / 2, cam, t); facade(g, it, zf, cam, Math.hypot(dist, it.x + it.w / 2), fogK); }
    }
  }
  SX.toitsVille = ville;

  // Trouée et rayons : une déchirure claire dans les nuages, en haut à droite de la tache, et des faisceaux obliques
  // translucides qui descendent jusqu'aux toits éclairés (2D, au-dessus du rendu).
  function rayons(g, t) {
    const s = SX.toitsSoleil(t);
    if (s <= 0) return;
    const { cam } = SX.toitsCamera(t), c = P.project([TACHE[0], 20, TACHE[1]], cam);
    if (!c) return;
    const src = [c[0] + 70, -20], wob = Math.sin(t * 0.9) * 3;
    g.fillStyle = `rgba(255,226,170,${(0.22 * s).toFixed(3)})`; // la trouée
    g.beginPath(); g.moveTo(src[0] - 50, 0); g.lineTo(src[0] + 40, 0); g.lineTo(src[0] + 28, 9 + 4 * s); g.lineTo(src[0] - 8, 14 + 6 * s); g.lineTo(src[0] - 38, 7 + 3 * s); g.closePath(); g.fill();
    const half = 18 + 50 * s;
    for (let i = 0; i < 5; i++) {
      const a = -1 + i * 0.5, w = 4 + 5 * SX.hash(i * 3.1), x0 = src[0] + a * 26 + wob * (i % 2 ? 1 : -1), x1 = c[0] + a * half;
      g.fillStyle = `rgba(255,214,150,${(0.075 * s * (0.6 + 0.4 * SX.hash(i * 1.7))).toFixed(3)})`;
      g.beginPath(); g.moveTo(x0 - w * 0.4, src[1]); g.lineTo(x0 + w * 0.4, src[1]); g.lineTo(x1 + w * 2.2, c[1] + 8); g.lineTo(x1 - w * 2.2, c[1] + 8); g.closePath(); g.fill();
    }
  }

  SX.defineScene({
    id: 'toits', order: 0.5, duration: DUR,
    draw(g, t, api) {
      const s = SX.toitsSoleil(t);
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, HORIZON + 10) : null;
      if (sky) { sky.addColorStop(0, mix('#3b4350', '#6c6a68', s)); sky.addColorStop(1, mix(BRUME, '#a09a90', s * 0.5)); g.fillStyle = sky; } else g.fillStyle = '#5b626c';
      g.fillRect(0, 0, SX.W, SX.H);
      const { cam } = SX.toitsCamera(t);
      P.render(g, [SX.eiffelTour({ pos: EIFFEL_POS })], cam, { light: LIGHT.light, ambient: 0.45, fog: BRUME, fogFar: 4000 }); // au loin, voilée
      SX.eiffel.scintille(g, cam, t, EIFFEL_POS);
      if (s < 1) SX.eiffel.phare(g, cam, t, EIFFEL_POS, { color: `rgba(255,236,190,${(0.16 * (1 - s)).toFixed(3)})` }); // s'efface au soleil
      ville(g, t); // la ville, tout en 3D
      rayons(g, t);
      SX.rain(g, t, 55, { color: `rgba(200,215,230,${(0.55 * (1 - 0.9 * s)).toFixed(3)})` }); // la pluie cesse avec le soleil
      g.fillStyle = `rgba(20,28,40,${(0.2 * (1 - 0.6 * s)).toFixed(3)})`; g.fillRect(0, 0, SX.W, SX.H);
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
