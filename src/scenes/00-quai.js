// Plan 0 — Le quai (6 s) : station voûtée carrelée de blanc, les feux de la rame grandissent au fond du tunnel,
// la rame entre et freine. Le titre du film apparaît en bas à gauche.
(function (SX) {
  const P = SX.P3;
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

  let DECOR = null;
  function decor() {
    if (DECOR) return DECOR;
    const parts = [];
    // voûte carrelée (faces doubles, vues de l'intérieur), découpée en tronçons de 4 m
    for (let z = Z1; z < Z0; z += 4) for (let k = 0; k + 1 < SECTION.length; k++) {
      const [x0, y0] = SECTION[k], [x1, y1] = SECTION[k + 1];
      parts.push(face([[x0, y0, z], [x1, y1, z], [x1, y1, z + 4], [x0, y0, z + 4]], k % 2 ? '#e7ebe8' : '#dfe4e1'));
    }
    // joints de carrelage et tubes lumineux le long de la voûte
    for (const y of [1.6, 2.2, 2.8]) for (const x of [-6.98, 6.98]) for (let z = Z1; z < Z0; z += 8) parts.push(face([[x, y, z], [x, y + 0.03, z], [x, y + 0.03, z + 8], [x, y, z + 8]], '#c9cfcc'));
    for (const x of [-3.2, 3.2]) for (let z = Z1; z < Z0; z += 6) parts.push(face([[x - 0.08, 6.2, z], [x + 0.08, 6.2, z], [x + 0.08, 6.2, z + 5], [x - 0.08, 6.2, z + 5]], '#fffbe8', true));
    // quai, bordure blanche, voies et rails, bouche du tunnel
    for (let z = Z1; z < Z0; z += 4) { // par tronçons : une face qui passe derrière la caméra n'est pas dessinée
      parts.push(P.box([-7, 0, z], [-2.2, PL, z + 4], '#5a544e'), P.box([-2.4, PL - 0.02, z], [-2.2, PL + 0.005, z + 4], '#f2f2ee'));
      parts.push(face([[-2.2, 0, z], [7, 0, z], [7, 0, z + 4], [-2.2, 0, z + 4]], '#2d2a28'));
    }
    for (const x of [-0.75, 0.75]) for (let z = Z1 - 40; z < Z0; z += 8) parts.push(P.box([x - 0.05, 0, z], [x + 0.05, 0.16, z + 8], '#8d8f93'));
    parts.push(face([[-7, 0, Z1], [7, 0, Z1], [7, 3.2, Z1], [3.5, 6.3, Z1], [-3.5, 6.3, Z1], [-7, 3.2, Z1]], '#08080b'));
    // le nom de la station sur plaques bleues, affiches (chats !) dans des cadres, sièges
    for (const z of [-22, 2]) parts.push(face([[6.97, 2.3, z], [6.97, 2.3, z + 3.4], [6.97, 2.9, z + 3.4], [6.97, 2.9, z]], '#22408f'));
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

  // La rame : face avant claire, pare-brise sombre, deux phares ; caisse vert d'eau.
  let TRAIN = null;
  function train() {
    if (TRAIN) return TRAIN;
    const W0 = -1.45, W1 = 1.45, B = 0.25, T = 3.6;
    TRAIN = P.merge(
      P.box([W0, B, -60], [W1, T, 0], '#7fa79a'), // caisse : vers −z, derrière la face avant
      P.box([W0 + 0.05, B, 0], [W1 - 0.05, T - 0.1, 0.05], '#e9ecea'),
      face([[W0 + 0.3, 2.1, 0.07], [W1 - 0.3, 2.1, 0.07], [W1 - 0.3, 3.2, 0.07], [W0 + 0.3, 3.2, 0.07]], '#1b2228'),
      P.box([W0 - 0.01, B + 0.9, -60], [W1 + 0.01, B + 1.0, -1], '#e9ecea'),
      ...[-0.9, 0.9].map((x) => face([[x - 0.2, 1.0, 0.08], [x + 0.2, 1.0, 0.08], [x + 0.2, 1.3, 0.08], [x - 0.2, 1.3, 0.08]], '#fff6d0', true)));
    return TRAIN;
  }

  // Position des phares : ils viennent du fond du tunnel et ralentissent sans en sortir (z < −40).
  SX.quaiPhares = (t) => { const u = Math.min(1, t / 5); return -160 + 115 * (1 - (1 - u) * (1 - u)); };

  SX.defineScene({
    id: 'quai', order: 0, duration: 6,
    draw(g, t, api) {
      g.fillStyle = '#08080b'; g.fillRect(0, 0, SX.W, SX.H);
      // la rame arrive du fond et s'arrête à 4,6 s (décélération)
      const zf = SX.quaiPhares(t);
      const cam = P.camera([-4.2 + 0.3 * ease(t / 6), 2.6, 9 - 1.2 * ease(t / 6)], [-0.6, 2.0, -40], 58);
      P.render(g, [decor()], cam, { light: [0.2, 0.9, 0.4], ambient: 0.3, fog: '#08080b', fogFar: 45 }); // station dans la pénombre, la rame reste invisible
      // halo des phares dans l'obscurité du tunnel
      for (const x of [-0.9, 0.9]) {
        const q = P.project([x, 1.15, zf - 0.1], cam);
        if (!q) continue;
        const r = Math.min(16, 240 / q[2]), halo = g.createRadialGradient ? g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r) : null;
        if (halo) { halo.addColorStop(0, 'rgba(255,246,208,0.75)'); halo.addColorStop(1, 'rgba(255,246,208,0)'); g.fillStyle = halo; } else g.fillStyle = 'rgba(255,246,208,0.5)';
        g.beginPath(); g.arc(q[0], q[1], r, 0, Math.PI * 2); g.fill();
      }
      // nom de la station sur les plaques
      for (const z of [-22, 2]) {
        const a = P.project([6.96, 2.6, z], cam), b = P.project([6.96, 2.6, z + 3.4], cam);
        if (a && b) { const sc = Math.hypot(b[0] - a[0], b[1] - a[1]) / (19 * 6); if (sc > 0.1) SX.text(g, SX.copy.rerNom, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 4 * sc, { scale: sc, align: 'center', color: '#ffffff' }); }
      }
      if (!api.still && t >= 0.4 && !api.fired.has('rame')) { api.fired.add('rame'); api.audio.sfx('rame'); }
      if (!api.still && t >= 3.0 && !api.fired.has('freins')) { api.fired.add('freins'); api.audio.sfx('freins'); }
      // titre du film
      if (t > 1.8) {
        g.save(); g.globalAlpha = Math.min(1, (t - 1.8) / 0.8);
        SX.text(g, SX.copy.filmTitre, 12, SX.H - 26, { scale: 2, color: '#f3e6c4', shadow: '#000000' });
        g.restore();
      }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
