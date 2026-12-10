// Plan 2 — Janson-de-Sailly (7 s) : travelling dans la rue, Sixtine et les chattes passent la grille.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const STONE = '#e3d3b4', JOINT = '#c4b08e', WOOD = '#8a5a2e', GLASS = '#9fb0b8', IRON = '#16161a';
  const FZ = -1; // plan de la façade

  // Demi-disque (prisme) dans le plan xy, extrudé de z0 à z1.
  const halfDisc = (cx, cy, r, z0, z1, c, n = 12) => P.prism([...Array(n + 1).keys()].map((k) => [cx + r * Math.cos(Math.PI * k / n), cy + r * Math.sin(Math.PI * k / n)]), z0, z1, c);

  let DECOR = null;
  function decor() {
    if (DECOR) return DECOR;
    const parts = [
      SX.M.tiles(-14, 14, FZ, 7, 2, '#9e968a'), SX.M.tiles(-14, 14, 7, 15, 2, '#55565c'), P.box([-14, 0, 6.8], [14, 0.12, 7], '#a8a296'), // trottoir, chaussée, bordure
      P.box([-14, 0, FZ - 0.6], [14, 9.5, FZ], STONE), // façade
      P.box([-14, 9.5, FZ - 0.6], [14, 9.9, FZ + 0.25], '#c9c0ad'), // corniche
    ];
    for (let y = 0.7; y < 9.4; y += 0.7) parts.push(P.box([-14, y, FZ], [14, y + 0.03, FZ + 0.01], JOINT)); // joints de pierre
    for (const y of [5.4, 7.4]) for (const x of [-10.5, -8, -5.5, -3, 3, 5.5, 8, 10.5].concat(y > 6 ? [0] : [])) { // fenêtres des étages
      parts.push(P.box([x - 0.55, y - 0.85, FZ], [x + 0.55, y + 0.85, FZ + 0.02], '#4c5560'));
      parts.push(P.box([x - 0.7, y + 0.85, FZ], [x + 0.7, y + 1.0, FZ + 0.08], '#c9c0ad'));
    }
    // porte cintrée : encadrement, bois, imposte vitrée et ses meneaux, bandeau
    parts.push(halfDisc(0, 3.2, 1.75, FZ, FZ + 0.03, '#b9ae98'), P.box([-1.75, 0.3, FZ], [1.75, 3.2, FZ + 0.03], '#b9ae98'));
    parts.push(halfDisc(0, 3.35, 1.45, FZ + 0.03, FZ + 0.05, GLASS));
    for (let k = 1; k < 6; k++) { const x = -1.45 + k * 0.483; parts.push(P.box([x - 0.03, 3.35, FZ + 0.05], [x + 0.03, 3.35 + Math.sqrt(Math.max(0, 1.45 * 1.45 - x * x)), FZ + 0.06], '#6e4a2a')); }
    parts.push(P.box([-1.45, 3.0, FZ + 0.03], [1.45, 3.35, FZ + 0.07], '#4a2f18'));
    parts.push(P.box([-1.45, 0.3, FZ + 0.03], [1.45, 3.0, FZ + 0.06], WOOD), P.box([-0.02, 0.3, FZ + 0.06], [0.02, 3.0, FZ + 0.07], '#6e4a2a'));
    for (const x of [-1.2, -0.65, 0.2, 0.75]) { parts.push(P.box([x, 1.8, FZ + 0.06], [x + 0.45, 2.8, FZ + 0.07], GLASS), P.box([x, 0.5, FZ + 0.06], [x + 0.45, 1.5, FZ + 0.08], '#734a26')); }
    parts.push(P.box([-2.0, 0, FZ], [2.0, 0.15, FZ + 0.5], '#a8a296'), P.box([-2.0, 0.15, FZ], [2.0, 0.3, FZ + 0.25], '#b0aa9e')); // marches
    // grille en fer forgé, ouverte au milieu
    for (let x = -10; x <= 10; x += 0.5) if (Math.abs(x) > 0.9) parts.push(P.box([x - 0.02, 0, 1.18], [x + 0.02, 1.9, 1.22], IRON));
    for (const sd of [-1, 1]) for (const y of [0.15, 1.7]) parts.push(P.box(sd < 0 ? [-10, y, 1.17] : [0.9, y, 1.17], sd < 0 ? [-0.9, y + 0.05, 1.23] : [10, y + 0.05, 1.23], IRON));
    DECOR = P.merge(...parts);
    return DECOR;
  }

  // Trajet de Sixtine : le long de la grille, quart de tour, puis à travers le portail.
  function sixtinePose(t) {
    if (t < 3.2) return { x: -6 + 6 * ease(t / 3.2), z: 3, ry: Math.PI / 2, walk: t * 7 };
    if (t < 3.7) return { x: 0, z: 3, ry: Math.PI / 2 + Math.PI / 2 * ease((t - 3.2) / 0.5), walk: t * 7 };
    if (t < 6) return { x: 0, z: 3 - 2.8 * ease((t - 3.7) / 2.3), ry: Math.PI, walk: t * 7 };
    return { x: 0, z: 0.2, ry: Math.PI };
  }

  SX.defineScene({
    id: 'janson', order: 2, duration: 7,
    draw(g, t, api) {
      g.fillStyle = '#cfe3f2'; g.fillRect(0, 0, SX.W, SX.H);
      const s = sixtinePose(t), lag = (d) => sixtinePose(Math.max(0, t - d));
      const b = lag(0.45), e = lag(0.8);
      const meshes = [decor(),
        P.transform(M.sixtine({ outfit: 'chemise', walk: s.walk }), { ry: s.ry, t: [s.x, 0, s.z] }),
        P.transform(M.cat('bridget', { tail: t * 3 }), { ry: b.ry, t: [b.x - 0.35, 0, b.z + 0.3] }),
        P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { ry: e.ry, t: [e.x + 0.3, 0, e.z + 0.35] })];
      const k = ease(t / 6.5);
      const cam = P.camera(lerp([-7, 2.4, 10], [1.4, 1.6, 6.4], k), lerp([s.x, 1.7, s.z], [0, 2.3, FZ], ease((t - 3.5) / 3)), 55);
      P.render(g, meshes, cam, { light: [0.35, 0.8, 0.6], ambient: 0.62, fog: '#cfe3f2', fogFar: 90 });
      // inscription dorée, projetée sur le bandeau
      const l = P.project([-1.4, 3.175, FZ + 0.08], cam), r = P.project([1.4, 3.175, FZ + 0.08], cam);
      if (l && r) {
        const w = Math.abs(r[0] - l[0]), sc = w / (16 * 5.4);
        if (sc > 0.15) SX.text(g, SX.copy.jansonFronton, (l[0] + r[0]) / 2, (l[1] + r[1]) / 2 - 4 * sc, { scale: sc, align: 'center', color: '#e2bd57' });
      }
      // les mots de la prépa surgissent au-dessus de sa tête
      const head = P.project([s.x, 1.95, s.z], cam);
      if (head) SX.copy.prepaMots.forEach((m, i) => {
        const at = 1.0 + i * 0.6;
        if (t < at || t > at + 2.2) return;
        if (!api.still && !api.fired.has('mot' + i)) { api.fired.add('mot' + i); api.audio.sfx('coin'); }
        const u = (t - at) / 2.2, a = u < 0.15 ? u / 0.15 : u > 0.8 ? (1 - u) / 0.2 : 1;
        g.save(); g.globalAlpha = a;
        SX.text(g, m, head[0] + (i % 2 ? 26 : -26), head[1] - 10 - u * 26, { align: 'center', color: ['#7fd6ff', '#ffd34e', '#ff9f7a', '#9ff59a'][i % 4], shadow: '#1a1423' });
        g.restore();
      });
      SX.caption(g, SX.copy.janson, t, { delay: 0.3, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
