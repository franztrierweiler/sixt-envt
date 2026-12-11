// Plan 11 — L'ENVT (12,5 s) : le logo de l'école apparaît en pixels ; un drone tournoie autour de l'école, ses
// bâtiments de brique rouge aux toits de tuiles, puis s'en approche ; rentrée dans l'amphi ; TP en élevage (une vache
// outrée se retourne, Nash court) ; intégration : la famille de l'ENVT saute de joie sous les confettis.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const LIGHT = { light: [-0.4, 0.8, 0.6], ambient: 0.6 };

  function logo(g, t) { // dévoilé colonne par colonne
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, SX.W, SX.H);
    const L = SX.LOGO_ENVT, k = 4, w = L.map[0].length * k, x0 = Math.round((SX.W - w) / 2), y0 = Math.round((SX.H - L.map.length * k) / 2);
    const cols = Math.floor(ease((t - 0.15) / 0.7) * L.map[0].length);
    L.map.forEach((row, y) => { for (let x = 0; x < cols; x++) { const c = row[x]; if (c !== '.') { g.fillStyle = L.pal[c]; g.fillRect(x0 + x * k, y0 + y * k, k, k); } } });
  }

  // --- le campus en 3D : bâtiments de brique rouge, toits de tuiles en croupe, fenêtres à encadrement blanc, soubassement,
  // bandeaux et corniche de pierre ; avant-corps d'entrée à fronton ; allée bordée d'arbres, pelouses ---
  const BRICK = '#b1543d', TILE = '#a8452e', STONE = '#e8dcc2', FRAME = '#f2efe6', GLASS = '#3a4656';
  const q = (pts, c) => ({ verts: pts, faces: [{ i: pts.map((_, k) => k), c }] });
  function bat(x0, z0, x1, z1, floors, o = {}) {
    const H = floors * 3.2, R = o.roof || 2.6, parts = [P.box([x0, 0, z0], [x1, H, z1], BRICK), P.box([x0 - 0.1, 0, z0 - 0.1], [x1 + 0.1, 0.7, z1 + 0.1], '#8e3f2c'),
      P.box([x0 - 0.2, H - 0.3, z0 - 0.2], [x1 + 0.2, H, z1 + 0.2], STONE)];
    for (let f = 1; f < floors; f++) parts.push(P.box([x0 - 0.05, f * 3.2 - 0.15, z0 - 0.05], [x1 + 0.05, f * 3.2 + 0.05, z1 + 0.05], STONE)); // bandeaux
    const lx = x1 - x0 > z1 - z0, e = 0.3, top = H + R; // toit en croupe, faîtage dans le sens de la longueur
    const A = [x0 - e, H, z0 - e], B = [x1 + e, H, z0 - e], C = [x1 + e, H, z1 + e], D = [x0 - e, H, z1 + e];
    const d = Math.min(x1 - x0, z1 - z0) / 2 + e, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const r1 = lx ? [x0 - e + d, top, cz] : [cx, top, z0 - e + d], r2 = lx ? [x1 + e - d, top, cz] : [cx, top, z1 + e - d];
    if (lx) parts.push(q([A, B, r2, r1], TILE), q([C, D, r1, r2], mixT), q([B, C, r2], TILE), q([D, A, r1], mixT));
    else parts.push(q([B, C, r2, r1], TILE), q([D, A, r1, r2], mixT), q([A, B, r1], TILE), q([C, D, r2], mixT));
    const win = (pt, ux, uz, nx, nz) => { // fenêtre : encadrement blanc puis vitre, un peu en avant du mur
      const [x, y, z] = pt, w = 0.55, h = 0.95;
      parts.push(q([[x - ux * (w + 0.12) + nx * 0.03, y - 0.12, z - uz * (w + 0.12) + nz * 0.03], [x + ux * (w + 0.12) + nx * 0.03, y - 0.12, z + uz * (w + 0.12) + nz * 0.03], [x + ux * (w + 0.12) + nx * 0.03, y + 2 * h + 0.12, z + uz * (w + 0.12) + nz * 0.03], [x - ux * (w + 0.12) + nx * 0.03, y + 2 * h + 0.12, z - uz * (w + 0.12) + nz * 0.03]], FRAME),
        q([[x - ux * w + nx * 0.05, y, z - uz * w + nz * 0.05], [x + ux * w + nx * 0.05, y, z + uz * w + nz * 0.05], [x + ux * w + nx * 0.05, y + 2 * h, z + uz * w + nz * 0.05], [x - ux * w + nx * 0.05, y + 2 * h, z - uz * w + nz * 0.05]], GLASS));
    };
    for (let f = 0; f < floors; f++) {
      const y = f * 3.2 + 1.0;
      for (let x = x0 + 1.4; x < x1 - 0.9; x += 2.2) { win([x, y, z1], 1, 0, 0, 1); win([x, y, z0], 1, 0, 0, -1); }
      for (let z = z0 + 1.4; z < z1 - 0.9; z += 2.2) { win([x1, y, z], 0, 1, 1, 0); win([x0, y, z], 0, 1, -1, 0); }
    }
    return P.merge(...parts);
  }
  const mixT = '#93391f'; // pans de toit à l'ombre
  let CAMPUS = null, SOL = null;
  SX.envtCampus = () => {
    if (CAMPUS) return CAMPUS;
    const entree = P.merge(P.box([-3, 0, 4], [3, 11.5, 5.2], BRICK), P.box([-3.2, 11.2, 3.9], [3.2, 11.6, 5.4], STONE),
      q([[-3.3, 11.6, 5.4], [3.3, 11.6, 5.4], [0, 13.6, 5.4]], STONE), q([[-3.3, 11.6, 3.9], [0, 13.6, 3.9], [0, 13.6, 5.4], [-3.3, 11.6, 5.4]], TILE), q([[3.3, 11.6, 5.4], [0, 13.6, 5.4], [0, 13.6, 3.9], [3.3, 11.6, 3.9]], mixT), // fronton
      P.box([-1.3, 0, 5.2], [1.3, 3.4, 5.25], '#4a2a1e'), P.box([-1.6, 3.4, 5.2], [1.6, 3.8, 5.3], STONE), // porte, linteau
      ...[-2.6, 2.6].map((x) => P.box([x - 0.25, 0, 5.2], [x + 0.25, 11.2, 5.5], STONE))); // pilastres
    const trees = [-4.5, 4.5].flatMap((x) => [11, 19, 27].map((z) => P.transform(M.arbre({ s: 0.85, seed: x + z }), { t: [x, 0, z] })));
    CAMPUS = P.merge(bat(-13, -4, 13, 4, 3), entree, bat(-13, 4, -7, 16, 2), bat(7, 4, 13, 16, 2),
      bat(-26, -12, -17, -3, 2), bat(17, -13, 27, -5, 2), bat(-7, -24, 7, -15, 1, { roof: 2 }), ...trees);
    return CAMPUS;
  };
  const sol = () => SOL || (SOL = P.merge(...Array.from({ length: 100 }, (_, k) => { const x = -50 + (k % 10) * 10, z = -50 + Math.floor(k / 10) * 10; return P.box([x, -0.05, z], [x + 10, 0, z + 10], (k + Math.floor(k / 10)) % 2 ? '#6fae4a' : '#69a845'); }), // pelouse en dalles (une face géante sauterait) P.box([-2.4, 0, 5], [2.4, 0.01, 45], '#d8cfbf'),
    P.box([-30, 0, 4.6], [30, 0.01, 6.4], '#d8cfbf'), P.box([-7, 0, 16], [7, 0.01, 18], '#d8cfbf')));
  // Drone : tourne autour de l'école en descendant (62 m → 36 m, 30 m → 9 m de haut) et finit face à l'entrée.
  SX.envtDroneCamera = (t) => {
    const k = ease((t - 1.5) / 3.5), a = -2.0 + 2.0 * k, R = 62 - 26 * k, h = 30 - 21 * k;
    return P.camera([R * Math.sin(a), h, 2 + R * Math.cos(a)], [0, 3 + 2 * k, 2 + 4 * k], 55);
  };
  function drone(g, t) {
    const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, SX.H) : null;
    if (sky) { sky.addColorStop(0, '#7fb6e4'); sky.addColorStop(1, '#d6ebf8'); g.fillStyle = sky; } else g.fillStyle = '#a9cdea';
    g.fillRect(0, 0, SX.W, SX.H);
    for (let k = 0; k < 5; k++) { const x = (SX.hash(k * 4.1) * 360 + t * 6) % 380 - 30, y = 12 + k * 9; g.fillStyle = 'rgba(255,255,255,0.75)'; for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(x + j * 6, y + Math.sin(j * 2) * 2, 4 + (j % 2) * 2, 0, Math.PI * 2); g.fill(); } }
    const cam = SX.envtDroneCamera(t), L = { light: [-0.5, 0.8, 0.5], ambient: 0.55, fog: '#d6ebf8', fogFar: 140 };
    P.render(g, [sol()], cam, L);
    P.render(g, [SX.envtCampus()], cam, L);
  }
  SX.envtPhase = (t) => (t < 1.5 ? 'logo' : t < 5 ? 'drone' : t < 7.1 ? 'amphi' : t < 9.9 ? 'elevage' : 'famille');

  // Amphithéâtre : gradins vus de l'estrade, étudiants (silhouettes génériques), Sixtine au premier rang.
  // Rendu rang par rang, du fond vers l'avant : gradin, étudiants, puis le pupitre qui leur cache les jambes.
  const MUR = P.box([-6, 0, -6.5], [6, 4, -6.4], '#c99c66');
  const rowY = (r) => 0.3 + r * 0.35, rowZ = (r) => -1 - r * 1.1;
  const GRADIN = [0, 1, 2, 3].map((r) => P.box([-5, 0, rowZ(r)], [5, rowY(r), rowZ(r) - 1.1], '#8a5a34'));
  const PUPITRE = [0, 1, 2, 3].map((r) => P.merge(P.box([-5, rowY(r), rowZ(r) + 0.02], [5, rowY(r) + 0.5, rowZ(r) - 0.03], '#6e4626'),
    P.box([-5, rowY(r) + 0.5, rowZ(r) + 0.05], [5, rowY(r) + 0.54, rowZ(r) - 0.35], '#b07a48')));
  function amphi(g, t) {
    g.fillStyle = '#b98b57'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = P.camera([0.3 * Math.sin(t * 0.5), 1.9, 4], [0, 1.2, -2.5], 50);
    P.render(g, [MUR], cam, LIGHT);
    for (let r = 3; r >= 0; r--) {
      const people = [];
      for (let i = 0; i < 7; i++) {
        if (r === 0 && i === 3) continue; // la place de Sixtine
        people.push(P.transform(M.person(r * 7 + i + 40), { s: 0.95, t: [-3.6 + i * 1.2 + (r % 2) * 0.4, rowY(r) - 0.55, rowZ(r) - 0.7] }));
      }
      if (r === 0) people.push(P.transform(M.sixtine({ outfit: 'sweat', conf: 1 }), { t: [0, rowY(0) - 0.6, rowZ(0) - 0.6] }));
      for (const m of [GRADIN[r], people, PUPITRE[r]]) P.render(g, Array.isArray(m) ? m : [m], cam, LIGHT);
    }
  }

  // Élevage : prairie, clôture, vache outrée, Nash qui court autour de Sixtine.
  const PRE = P.merge(P.box([-12, -0.05, -12], [12, 0, 2], '#6fae4a'), ...[-4, -2, 0, 2, 4].map((x) => P.box([x - 0.06, 0, -3], [x + 0.06, 1.1, -2.88], '#8a6a48')),
    P.box([-5, 0.8, -3], [5, 0.9, -2.9], '#8a6a48'), P.box([-5, 0.4, -3], [5, 0.5, -2.9], '#8a6a48'), P.box([-12, 0, -14], [12, 6, -13.9], '#a9cdea'));
  function elevage(g, t, api) {
    g.fillStyle = '#a9cdea'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = P.camera([0.5, 1.6, 4.5], [0, 0.9, -1], 50), a = t * 2.2;
    const turn = ease((t - 0.5) / 0.3) * -1.1;
    P.render(g, [PRE], cam, LIGHT);
    P.render(g, [P.transform(M.cow(turn), { ry: Math.PI / 2, t: [-1.4, 0, -1.6] }),
      P.transform(M.sixtine({ outfit: 'combi', conf: 1 }), { ry: -0.4, t: [0.5, 0, -0.8] }),
      P.transform(M.nash({ run: t * 12 }), { ry: -a + Math.PI, t: [0.5 + Math.cos(a) * 1.0, 0, -0.6 + Math.sin(a) * 0.6] })], cam, LIGHT);
    if (t > 0.8) { // la vache est outrée
      const q = P.project([-0.85, 1.7, -1.6], cam);
      if (q) { SX.text(g, '!', q[0], q[1] - 10, { scale: 2, align: 'center', color: '#d23a3a', shadow: '#000' }); for (const s of [-1, 1]) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(q[0] + s * (8 + (t * 20) % 6), q[1] + 6 - (t * 12) % 5, 2.5, 0, Math.PI * 2); g.fill(); } }
      cue(api, 'envt:moo', t, 0.8, 'moo');
    }
    const drop = (k) => Math.round((1 - ease(k)) * -120);
    SX.photo(g, api.assets.tp, 10, 26 + drop(t / 0.35), { polaroid: true, label: SX.copy.tp, w: 48 });
    if (t > 0.9) { SX.photo(g, api.assets.nash, 226, 112 + drop((t - 0.9) / 0.35), { polaroid: true, label: SX.copy.nash, w: 84 }); cue(api, 'envt:woof', t, 1.0, 'woof'); }
  }

  // Intégration : cour de brique, la promo saute de joie autour de Sixtine.
  const COUR = P.merge(P.box([-10, -0.05, -10], [10, 0, 2.5], '#d8d4cc'), P.box([-10, 0, -6], [10, 5, -5.8], '#b1543d'),
    ...[-6, -3, 0, 3, 6].map((x) => P.box([x - 0.6, 1.2, -5.8], [x + 0.6, 3, -5.75], '#f4f4f2')));
  function famille(g, t) {
    g.fillStyle = '#9fc4e0'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = P.camera([0, 1.5, 5.5], [0, 1.1, 0], 50), jump = (k) => Math.max(0, Math.sin(t * 7 + k * 1.3)) * 0.25, crowd = [];
    for (let i = 0; i < 8; i++) { const x = -3.2 + i * 0.9 + (i >= 4 ? 0.9 : 0), z = -1.2 - (i % 2) * 0.6; crowd.push(P.transform(M.person(i + 90), { t: [x, jump(i), z] })); }
    crowd.push(P.transform(M.sixtine({ outfit: 'sweat', conf: 1 }), { t: [0.45, jump(9), -0.6] }));
    P.render(g, [COUR], cam, LIGHT);
    P.render(g, crowd, cam, LIGHT);
  }

  SX.defineScene({
    id: 'envt', order: 11, duration: 12.5,
    draw(g, t, api) {
      const ph = SX.envtPhase(t);
      if (ph === 'logo') logo(g, t);
      else if (ph === 'drone') drone(g, t);
      else if (ph === 'amphi') { amphi(g, t - 5); SX.caption(g, SX.copy.rentree, t - 5, { delay: 0.1, y: 4 }); }
      else if (ph === 'elevage') elevage(g, t - 7.1, api);
      else {
        const l = t - 9.9;
        famille(g, l);
        cue(api, 'famille', t, 9.95, 'win');
        const kc = 'confetti' + Math.floor(l * 8);
        if (!api.still && !api.fired.has(kc)) api.fired.add(kc), api.particles.burst(40 + SX.hash(Math.floor(l * 8)) * 240, 10, 6, { colors: ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff'], speed: 30, gravity: 40, life: 1.4 });
        SX.caption(g, SX.copy.famille, l, { delay: 0.1 });
      }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
