// Plan 0 bis — Survol des toits (4 s) : à l'aube, sous la pluie, le drone file au-dessus d'une rue bordée
// d'immeubles haussmanniens (quelques fenêtres encore allumées), la tour Eiffel en silhouette au loin,
// puis plonge vers la rue où se trouve la bouche de métro.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const ST = 6, D = 12; // demi-largeur de la rue, profondeur des immeubles

  let CITY = null;
  function city() {
    if (CITY) return CITY;
    const blocks = [];
    for (const side of [-1, 1]) {
      let x = -20, k = 0;
      while (x < 95) {
        const w = 12 + 4 * SX.hash(side * 31 + k * 7.3), b = M.haussmann(w, D, { seed: side * 50 + k, lit: 0.22, sides: false });
        // côté −1 : façade en z = −ST tournée vers +z ; côté +1 : retourné (ry = π), façade en z = +ST tournée vers −z
        const o = side < 0 ? { t: [x, 0, -ST - D] } : { ry: Math.PI, t: [x + w, 0, ST + D] };
        blocks.push({ c: [x + w / 2, 10, side * (ST + D / 2)], parts: ['base', 'decals', 'top'].map((p) => P.transform(b[p], o)) });
        x += w + 0.01; k++;
      }
    }
    const ground = P.merge(
      { verts: [[-20, 0, -ST], [150, 0, -ST], [150, 0, ST], [-20, 0, ST]], faces: [{ i: [0, 3, 2, 1], c: '#34363c' }] },
      ...[-1, 1].map((s) => P.box([-20, 0, s < 0 ? -ST : ST - 2.2], [150, 0.15, s < 0 ? -ST + 2.2 : ST], '#6f6b64')));
    CITY = { blocks, ground };
    return CITY;
  }

  // tour Eiffel : silhouette sur le ciel (pieds évasés, deux plates-formes, flèche)
  function eiffel(g, x, y, h, c) {
    g.fillStyle = c;
    for (let k = 0; k < h; k++) {
      const u = k / h, half = 0.19 * h * Math.exp(-3.3 * u) + 0.4;
      const arch = u < 0.15 ? 0.11 * h * (1 - (u / 0.15) ** 2) : 0; // grande arche entre les piliers
      if (arch > 0.5) { g.fillRect(x - half, y - k, half - arch, 1); g.fillRect(x + arch, y - k, half - arch, 1); }
      else g.fillRect(x - half, y - k, half * 2, 1);
    }
    for (const [u, w] of [[0.18, 0.13], [0.37, 0.075]]) g.fillRect(x - w * h, y - u * h - 1, 2 * w * h, 2); // plates-formes
    g.fillRect(x - 0.5, y - h - 4, 1, 4); // antenne
  }

  SX.defineScene({
    id: 'toits', order: 0.5, duration: 4,
    draw(g, t, api) {
      const u = ease(t / 4);
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, SX.H) : null;
      if (sky) { sky.addColorStop(0, '#2d3440'); sky.addColorStop(0.7, '#5d5d66'); sky.addColorStop(1, '#8a7a72'); g.fillStyle = sky; } else g.fillStyle = '#4a4f5a';
      g.fillRect(0, 0, SX.W, SX.H);
      eiffel(g, 236 - 10 * u, 62 + 30 * u, 60, '#2a303b');
      const pos = [-16 + 52 * u, 34 - 20 * u, 1.5], aim = [pos[0] + 50, pos[1] - 12 - 6 * u, 0];
      const cam = P.camera(pos, aim, 62), ro = { light: [0.3, 0.8, 0.5], ambient: 0.4, fog: '#4f5560', fogFar: 95 };
      const c = city();
      P.render(g, [c.ground], cam, ro);
      const d2 = (b) => (b.c[0] - pos[0]) ** 2 + (b.c[1] - pos[1]) ** 2 + (b.c[2] - pos[2]) ** 2;
      for (const b of c.blocks.slice().sort((a, b2) => d2(b2) - d2(a))) for (const m of b.parts) P.render(g, [m], cam, ro);
      SX.rain(g, t, 110);
      g.fillStyle = 'rgba(20,28,40,0.25)'; g.fillRect(0, 0, SX.W, SX.H);
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
