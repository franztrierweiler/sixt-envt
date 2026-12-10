// Janson-de-Sailly, rue de la Pompe : décor et action communs aux trois rentrées (2023, 2024, 2025).
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const STONE = '#e3d3b4', STONE2 = '#d6c39f', JOINT = '#c4b08e', WOOD = '#8a5a2e', GLASS = '#9fb0b8', IRON = '#16161a', ZINC = '#7d8a96';
  const FZ = -1; // plan de la façade
  SX.JANSON_FZ = FZ;

  // Demi-disque (prisme) dans le plan xy, extrudé de z0 à z1.
  const halfDisc = (cx, cy, r, z0, z1, c, n = 12) => P.prism([...Array(n + 1).keys()].map((k) => [cx + r * Math.cos(Math.PI * k / n), cy + r * Math.sin(Math.PI * k / n)]), z0, z1, c);
  // Profil (z, y) extrudé le long de x, de x0 à x1.
  const alongX = (pts, x0, x1, c) => P.transform(P.prism(pts.map(([z, y]) => [-z, y]), x0, x1, c), { ry: Math.PI / 2 });

  // Bande verticale en z, découpée tous les `step` mètres le long de x : une face trop grande dont un coin
  // passe derrière la caméra n'est pas dessinée du tout.
  function band(x0, x1, y0, y1, z, c, step = 6) {
    const verts = [], faces = [];
    for (let x = x0; x < x1 - 1e-9; x += step) {
      const k = verts.length, xa = Math.min(x + step, x1);
      verts.push([x, y0, z], [xa, y0, z], [xa, y1, z], [x, y1, z]);
      faces.push({ i: [k, k + 1, k + 2, k + 3], c });
    }
    return { verts, faces };
  }

  // Deux couches : le mur et ce qui est à plat dessus (dessinés d'abord), puis le reste. Le tri du peintre
  // par centre de face ferait passer ce grand mur devant les fenêtres les plus éloignées.
  let LAYERS = null;
  SX.jansonLayers = function () {
    if (LAYERS) return LAYERS;
    const wall = [], parts = [
      M.tiles(-24, 24, FZ, 7, 3, '#9e968a'), M.tiles(-24, 24, 7, 15, 4, '#55565c'), P.box([-24, 0, 6.8], [24, 0.12, 7], '#a8a296'), // trottoir, chaussée, bordure
    ];
    wall.push(band(-24, 24, 0, 4.75, FZ, STONE, 4), band(-24, 24, 4.75, 9.5, FZ, STONE, 4)); // façade
    // rez-de-chaussée à bossages, bandeau d'étage
    for (let y = 0.45; y < 3.6; y += 0.5) wall.push(band(-24, 24, y, y + 0.06, FZ + 0.005, JOINT, 12));
    parts.push(P.box([-24, 3.6, FZ], [24, 3.85, FZ + 0.15], STONE2));
    for (let y = 4.6; y < 9.4; y += 0.8) wall.push(band(-24, 24, y, y + 0.025, FZ + 0.005, JOINT, 12)); // assises de pierre
    // fenêtres des étages : encadrement mouluré, vitre, fronton ; balconnet en fer au premier
    const XS = [-14.2, -11.4, -8.6, -5.8, -3, 3, 5.8, 8.6, 11.4, 14.2];
    for (const [y, balc] of [[5.4, true], [7.7, false]]) for (const x of XS) {
      parts.push(P.box([x - 0.72, y - 1.0, FZ + 0.02], [x + 0.72, y + 1.0, FZ + 0.05], STONE2)); // chambranle
      parts.push(P.box([x - 0.55, y - 0.85, FZ + 0.05], [x + 0.55, y + 0.85, FZ + 0.07], '#4c5560')); // vitre
      parts.push(P.box([x - 0.85, y + 1.0, FZ + 0.02], [x + 0.85, y + 1.18, FZ + 0.14], '#c9b68f')); // corniche de fenêtre
      if (balc) parts.push(P.box([x - 0.7, y - 0.95, FZ + 0.12], [x + 0.7, y - 0.55, FZ + 0.3], IRON)); // balconnet
    }
    // corniche à modillons, toit mansardé en zinc, lucarnes et cheminées
    parts.push(P.box([-24, 9.5, FZ - 0.6], [24, 9.8, FZ + 0.35], '#c9b68f'));
    for (let x = -22.5; x < 24; x += 3) parts.push(P.box([x - 0.1, 9.3, FZ], [x + 0.1, 9.5, FZ + 0.28], STONE2));
    parts.push(alongX([[FZ + 0.2, 9.8], [FZ - 0.6, 12.2], [FZ - 2.2, 12.2], [FZ - 2.2, 9.8]], -24, 24, ZINC));
    for (const x of [-8.6, -3, 3, 8.6]) {
      parts.push(P.box([x - 0.55, 10.1, FZ - 0.35], [x + 0.55, 11.3, FZ + 0.05], STONE));
      parts.push(P.box([x - 0.35, 10.25, FZ + 0.05], [x + 0.35, 11.05, FZ + 0.07], '#4c5560'));
      parts.push(halfDisc(x, 11.3, 0.6, FZ - 0.35, FZ + 0.08, ZINC, 4));
    }
    for (const x of [-12, -5.8, 5.8, 12]) parts.push(P.box([x - 0.35, 12.2, FZ - 1.6], [x + 0.35, 13.2, FZ - 1.0], '#b8866b'), P.box([x - 0.42, 13.2, FZ - 1.65], [x + 0.42, 13.35, FZ - 0.95], '#a0705a'));
    // drapeau tricolore au-dessus de la porte
    parts.push(P.box([-0.03, 4.0, FZ], [0.03, 4.1, FZ + 0.9], '#d8d8d8'));
    ['#2b4fa0', '#f2f2f2', '#d23b3b'].forEach((c, k) => parts.push(P.box([-0.02, 4.1 - 0.9, FZ + 0.3 + k * 0.2], [0.02, 4.1, FZ + 0.5 + k * 0.2], c)));
    // porte cintrée : encadrement, bois, imposte vitrée et ses meneaux, bandeau
    parts.push(halfDisc(0, 3.2, 1.75, FZ, FZ + 0.03, '#b9ae98'), P.box([-1.75, 0.3, FZ], [1.75, 3.2, FZ + 0.03], '#b9ae98'));
    parts.push(halfDisc(0, 3.35, 1.45, FZ + 0.03, FZ + 0.05, GLASS));
    for (let k = 1; k < 6; k++) { const x = -1.45 + k * 0.483; parts.push(P.box([x - 0.03, 3.35, FZ + 0.05], [x + 0.03, 3.35 + Math.sqrt(Math.max(0, 1.45 * 1.45 - x * x)), FZ + 0.06], '#6e4a2a')); }
    parts.push(P.box([-1.45, 3.0, FZ + 0.03], [1.45, 3.35, FZ + 0.07], '#4a2f18'));
    parts.push(P.box([-1.45, 0.3, FZ + 0.03], [1.45, 3.0, FZ + 0.06], WOOD), P.box([-0.02, 0.3, FZ + 0.06], [0.02, 3.0, FZ + 0.07], '#6e4a2a'));
    for (const x of [-1.2, -0.65, 0.2, 0.75]) parts.push(P.box([x, 1.8, FZ + 0.06], [x + 0.45, 2.8, FZ + 0.07], GLASS), P.box([x, 0.5, FZ + 0.06], [x + 0.45, 1.5, FZ + 0.08], '#734a26'));
    parts.push(P.box([-2.0, 0, FZ], [2.0, 0.15, FZ + 0.5], '#a8a296'), P.box([-2.0, 0.15, FZ], [2.0, 0.3, FZ + 0.25], '#b0aa9e')); // marches
    // grille en fer forgé, ouverte au milieu, piliers de pierre
    for (let x = -9.9; x <= 10; x += 0.55) if (Math.abs(x) > 1.3) parts.push(P.box([x - 0.02, 0, 1.18], [x + 0.02, 1.9, 1.22], IRON));
    for (const sd of [-1, 1]) {
      for (const y of [0.15, 1.7]) parts.push(P.box(sd < 0 ? [-10, y, 1.17] : [1.3, y, 1.17], sd < 0 ? [-1.3, y + 0.05, 1.23] : [10, y + 0.05, 1.23], IRON));
      parts.push(P.box([sd * 1.5 - 0.18, 0, 1.02], [sd * 1.5 + 0.18, 2.3, 1.38], STONE2), P.box([sd * 1.5 - 0.24, 2.3, 0.96], [sd * 1.5 + 0.24, 2.42, 1.44], '#c9b68f'));
    }
    // lampadaires parisiens et arbres d'alignement, sur le trottoir
    for (const x of [-12, 6.5]) parts.push(P.cyl(x, 6.2, 0.06, 0.05, 0, 3.4, '#2a3a32', 6), P.box([x - 0.3, 3.4, 6.15], [x + 0.3, 3.45, 6.25], '#2a3a32'), P.sphere([x, 3.65, 6.2], 0.22, '#fff3c8', 6));
    for (const x of [-9, 9]) parts.push(P.cyl(x, 6.0, 0.14, 0.1, 0, 2.8, '#6b4f3a', 6), M.ell([x, 4.0, 6.0], 1.5, 1.3, 1.5, '#5d8a4a', 6), M.ell([x + 0.5, 4.7, 6.2], 1.0, 0.9, 1.0, '#6f9c56', 6));
    LAYERS = { wall: P.merge(...wall), rest: P.merge(...parts) };
    return LAYERS;
  };
  SX.jansonDecor = () => P.merge(SX.jansonLayers().wall, SX.jansonLayers().rest);

  // Trajet de Sixtine : le long de la grille, quart de tour, puis à travers le portail.
  SX.jansonPose = function (t) {
    if (t < 3.2) return { x: -6 + 6 * ease(t / 3.2), z: 3, ry: Math.PI / 2, walk: t * 7 };
    if (t < 3.7) return { x: 0, z: 3, ry: Math.PI / 2 + Math.PI / 2 * ease((t - 3.2) / 0.5), walk: t * 7 };
    if (t < 6) return { x: 0, z: 3 - 2.8 * ease((t - 3.7) / 2.3), ry: Math.PI, walk: t * 7 };
    return { x: 0, z: 0.2, ry: Math.PI };
  };

  // Une rentrée devant Janson. o = { year, conf, beast, words, meshes(t, s), overlay(g, t, cam, s) }.
  SX.janson = function (g, t, api, o) {
    g.fillStyle = '#cfe3f2'; g.fillRect(0, 0, SX.W, SX.H);
    const s = SX.jansonPose(t), lag = (d) => SX.jansonPose(Math.max(0, t - d));
    const b = lag(0.45), e = lag(0.8);
    const L = SX.jansonLayers(), meshes = [L.rest,
      P.transform(M.sixtine({ outfit: 'chemise', walk: s.walk, conf: o.conf, beast: o.beast }), { ry: s.ry, t: [s.x, 0, s.z] }),
      P.transform(M.cat('bridget', { tail: t * 3 }), { ry: b.ry, t: [b.x - 0.35, 0, b.z + 0.3] }),
      P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { ry: e.ry, t: [e.x + 0.3, 0, e.z + 0.35] })]
      .concat(o.meshes ? o.meshes(t, s) : []);
    // plan large sur la façade, puis on suit Sixtine jusqu'à la porte
    const k1 = ease(t / 2.4), k2 = ease((t - 2.4) / 4.2);
    const pos = lerp(lerp([-3, 6.5, 30], [-6, 2.2, 9], k1), [1.4, 1.6, 6.0], k2);
    const aim = lerp(lerp([-1, 7, FZ], [s.x, 1.7, s.z], k1), [0, 2.3, FZ], ease((t - 3.5) / 3));
    const cam = P.camera(pos, aim, 55);
    const ro = { light: [0.35, 0.8, 0.6], ambient: 0.62, fog: '#cfe3f2', fogFar: 90 };
    P.render(g, [L.wall], cam, ro);
    P.render(g, meshes, cam, ro);
    // inscription dorée, projetée sur le bandeau
    const l = P.project([-1.4, 3.175, FZ + 0.08], cam), r = P.project([1.4, 3.175, FZ + 0.08], cam);
    if (l && r) {
      const sc = Math.abs(r[0] - l[0]) / (16 * 5.4);
      if (sc > 0.15) SX.text(g, SX.copy.jansonFronton, (l[0] + r[0]) / 2, (l[1] + r[1]) / 2 - 4 * sc, { scale: sc, align: 'center', color: '#e2bd57' });
    }
    if (o.overlay) o.overlay(g, t, cam, s);
    // les mots de la prépa surgissent au-dessus de sa tête
    const head = P.project([s.x, 1.95, s.z], cam), words = o.words || SX.copy.prepaMots;
    if (head) words.forEach((m, i) => {
      const at = 1.0 + i * 0.6;
      if (t < at || t > at + 2.2) return;
      if (!api.still && !api.fired.has('mot' + i)) { api.fired.add('mot' + i); api.audio.sfx('coin'); }
      const u = (t - at) / 2.2, a = u < 0.15 ? u / 0.15 : u > 0.8 ? (1 - u) / 0.2 : 1;
      g.save(); g.globalAlpha = a;
      SX.text(g, m, head[0] + (i % 2 ? 26 : -26), head[1] - 10 - u * 26, { align: 'center', color: ['#7fd6ff', '#ffd34e', '#ff9f7a', '#9ff59a'][i % 4], shadow: '#1a1423' });
      g.restore();
    });
    // l'année, en grand, puis la légende
    const ya = t < 0.3 ? 0 : t < 0.6 ? (t - 0.3) / 0.3 : t > 2.6 ? Math.max(0, (3.0 - t) / 0.4) : 1;
    if (ya > 0) { g.save(); g.globalAlpha = ya; SX.text(g, String(o.year), SX.W / 2, 34, { scale: 4, align: 'center', color: '#e2bd57', shadow: '#1a1423' }); g.restore(); }
    SX.caption(g, SX.copy.rentrees[o.year], t, { delay: 0.3, y: 4 });
    return cam;
  };
})(globalThis.SX);
