// Plan 11 — L'ENVT (25,9 s), dernier plan du film : le logo de l'école apparaît en pixels ; un drone tournoie autour de
// l'école, ses bâtiments de brique rouge aux toits de tuiles, puis s'en approche ; Sixtine arrive à vélo devant l'entrée,
// Nash l'accueille et les chattes jouent avec lui ; cours dans l'amphi ; photo de la famille de l'ENVT : des animaux
// arrivent de partout (vache, moutons, chiens, serpents, hiboux) avec une trentaine d'amis de la promo, qui se parlent
// en bulles ; puis « Bravo Sixtine ! », la signature et les cœurs.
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

  // --- le campus en 3D : voir envt-decor.js (SX.envtDecor) ---
  // Drone : part de loin (34 m de haut) pour montrer tout le campus, tourne autour en descendant et finit à hauteur de vélo,
  // dans l'axe de l'allée, face à l'entrée.
  SX.envtDroneCamera = (t) => {
    const k = ease((t - 1.5) / 3.5), a = -2.3 * (1 - k) * (1 - k), R = 112 - 80 * k, h = 4 + 30 * (1 - k) ** 0.7; // descente finale presque verticale, entre les platanes
    return P.camera([R * Math.sin(a), h, 2 + R * Math.cos(a)], [0, 10 - 6 * k, -6 + 10 * k], 56);
  };
  function drone(g, t) { SX.envtDecor(g, SX.envtDroneCamera(t), t); }
  SX.envtPhase = (t) => (t < 1.5 ? 'logo' : t < 5 ? 'drone' : t < 10 ? 'accueil' : t < SX.ENVT_FAMILLE ? 'amphi' : 'famille');
  SX.ENVT_FAMILLE = 12; // début de la photo de famille (temps du plan)
  SX.ENVT_BRAVO = 22.8; // « Bravo Sixtine ! » (temps du plan), après le dialogue des amis

  // Accueil, devant l'entrée : Sixtine arrive à vélo et s'arrête ; Nash accourt depuis l'école et saute de joie ; les
  // chattes sautent du panier et lui tournent autour en bondissant, il tourne avec elles.
  SX.envtAccueil = (t) => {
    const k = ease(t / 1.6), bx = -6.5 + 5.7 * k, nk = Math.min(1, t / 2.2), nash = [0.5, 0, 8 + 20.6 * nk];
    const jeu = (i) => { // chatte i : dans le panier, puis saut vers Nash, puis ronde autour de lui
      const t0 = 2.4 + i * 0.3, basket = [bx + 0.6, 0.84, 29 + (i ? 0.08 : -0.07)];
      if (t < t0) return { p: basket, ry: Math.PI / 2, sit: true };
      const a = (t - t0 - 0.5) * 2.6 + i * Math.PI, ring = [nash[0] + Math.cos(a) * 0.6, Math.abs(Math.sin((t - t0) * 7)) * 0.12, nash[2] + Math.sin(a) * 0.45];
      const j = Math.min(1, (t - t0) / 0.5);
      if (j < 1) return { p: [basket[0] + (ring[0] - basket[0]) * j, basket[1] * (1 - j) + Math.sin(Math.PI * j) * 0.5, basket[2] + (ring[2] - basket[2]) * j], ry: 0 };
      return { p: ring, ry: -a };
    };
    // pédalier et roues suivent la distance parcourue (même développement que sur le pont) ; à l'arrêt, pédales à l'horizontale
    const dist = bx + 6.5, pedal = Math.PI / 2 - 5.7 / SX.BIKE.dev + dist / SX.BIKE.dev;
    return { velo: [bx, 0, 29], pedal, wheel: dist / SX.BIKE.R, nash, nashRy: nk < 1 ? 0 : (t - 2.2) * 2.6 + Math.PI, saut: nk < 1 ? 0 : Math.abs(Math.sin((t - 2.2) * 8)) * 0.18, chats: [jeu(0), jeu(1)] };
  };
  function accueil(g, t, api) {
    const cam = P.camera([1.2, 1.3, 33.2], [-0.6, 0.9, 27], 54);
    const A = SX.envtAccueil(t), ride = (m) => P.transform(m, { ry: Math.PI / 2, t: A.velo });
    const items = [ride(M.bike(A.wheel, A.pedal)), ride(P.transform(M.sixtine({ outfit: 'chemise', pedal: A.pedal, conf: 1 }), { t: [0, 0.05, -0.18] })),
      P.transform(M.nash({ run: t * 14, wag: t * 12 }), { ry: A.nashRy, t: [A.nash[0], A.saut, A.nash[2]] })];
    A.chats.forEach((c, i) => items.push(P.transform(M.cat(i ? 'bebe' : 'bridget', { tail: t * 4 + i }), { s: c.sit ? 0.7 : 1.3, ry: c.ry, t: c.p })));
    const B = SX.envtOmbreBoite, ombres = [B(A.velo[0] - 0.9, 28.85, A.velo[0] + 0.9, 29.15, 1.5), B(A.nash[0] - 0.15, A.nash[2] - 0.4, A.nash[0] + 0.15, A.nash[2] + 0.4, 0.55),
      ...A.chats.filter((c) => !c.sit).map((c) => B(c.p[0] - 0.1, c.p[2] - 0.2, c.p[0] + 0.1, c.p[2] + 0.2, 0.3))];
    SX.envtDecor(g, cam, t + 5, { acteurs: items, centre: [A.velo[0] * 0.5, 0.6, 28.8], ombres });
    if (t > 2.2) cue(api, 'envt:woof', t, 2.2, 'woof');
    cue(api, 'envt:meow', t, 2.5, 'meow');
  }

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

  // Intégration : cour de brique, la promo saute de joie autour de Sixtine.
  const COUR = P.merge(P.box([-10, -0.05, -10], [10, 0, 6.5], '#d8d4cc'), P.box([-10, 0, -6], [10, 5, -5.8], '#b1543d'),
    ...[-6, -3, 0, 3, 6].map((x) => P.box([x - 0.6, 1.2, -5.8], [x + 0.6, 3, -5.75], '#f4f4f2')));
  // Les animaux qui arrivent pour la photo : depuis le bord (side) après delay s, ou du ciel pour les hiboux.
  const ANIMAUX = [
    { k: 'vache', x: 3.7, z: -0.4, side: 1, d: 0.2 }, { k: 'mouton', x: -2.5, z: 0.2, side: -1, d: 0.3 }, { k: 'mouton', x: -1.75, z: 0.75, side: -1, d: 0.7 },
    { k: 'nash', x: 1.0, z: 0.5, side: 1, d: 0.1 }, { k: 'chien', coat: '#3b3330', x: 1.85, z: 0.7, side: 1, d: 0.5 }, { k: 'chien', coat: '#e0b066', collar: '#3a6bd2', x: 2.6, z: 0.95, side: 1, d: 0.9 },
    { k: 'bridget', x: -0.75, z: 1.25, side: -1, d: 0.4 }, { k: 'bebe', x: -0.3, z: 1.4, side: -1, d: 0.55 },
    { k: 'serpent', x: 0.45, z: 1.45, side: -1, d: 1.0 }, { k: 'serpent', c: '#8a5a2a', c2: '#e8d6a0', x: -1.2, z: 1.75, side: 1, d: 1.3 },
    { k: 'hibou', x: -2.9, y: 2.0, z: -0.4, d: 0.6 }, { k: 'hibou', x: 3.1, y: 2.1, z: -0.6, d: 1.1 }, // aux bords : les bulles passent entre eux
  ];
  SX.envtAnimaux = (t) => ANIMAUX.map((a) => {
    const k = ease((t - a.d) / 1.4), moving = k > 0 && k < 1;
    if (a.k === 'hibou') return { ...a, p: [a.x + (1 - k) * 1.5 * Math.sign(a.x), a.y + (1 - k) * 2.5, a.z], ry: 0, flap: Math.abs(Math.sin(t * 9)) };
    return { ...a, p: [a.x + a.side * (1 - k) * 5.5, 0, a.z], ry: moving ? -a.side * Math.PI / 2 * (1 - ease((k - 0.75) / 0.25)) : 0, walk: moving ? t * 11 : undefined };
  });
  const animal = (a, t) => {
    const at = (m, s = 1) => P.transform(m, { ry: a.ry, s, t: a.p });
    switch (a.k) {
      case 'vache': return at(M.cow(0), 0.8);
      case 'mouton': return at(M.sheep({ walk: a.walk }));
      case 'nash': return at(M.nash({ run: a.walk, wag: t * 12, lite: true }));
      case 'chien': return at(M.nash({ run: a.walk, wag: t * 12 + 1, coat: a.coat, collar: a.collar, lite: true }));
      case 'serpent': return at(M.snake({ wave: t * 5, c: a.c, c2: a.c2 }));
      case 'hibou': return at(M.owl({ flap: a.flap }), 1.4);
      default: return at(M.cat(a.k, { tail: t * 3 }), 1.3);
    }
  };
  // Les amis de la promo (personnages génériques, non reconnaissables) : trois rangs autour de Sixtine — accroupis à côté d'elle,
  // debout derrière, sur le muret au fond. Ils accourent des deux côtés (les plus proches du centre d'abord, pour ne
  // croiser personne), se tournent vers l'objectif et font la fête : bras levés, pouces, V, mains sur les épaules, un saute.
  SX.envtFamilleCamera = P.camera([0.45, 2.0, 7.8], [0.45, 1.6, 0], 58) // Sixtine au centre;
  SX.ENVT_SIXTINE = [0.45, 0, -0.25]; // un pas devant ses amis
  const MURET_Y = 0.42, MURET = P.merge(P.box([-4.7, 0, -2.6], [4.7, MURET_Y - 0.06, -2.1], '#b1543d'), P.box([-4.8, MURET_Y - 0.06, -2.65], [4.8, MURET_Y, -2.05], '#d9cbb4'));
  const PROMO = '#7a2338', TENUES = { blouse: '#f4f4f0', sweat: PROMO };
  const ROWS = [ // rang : z, hauteur des pieds, positions x, poses, tenues
    { z: -0.6, y: 0, crouch: true, xs: [-2.45, -1.75, -1.05, -0.3, 1.25, 1.95, 2.65],
      poses: ['pouce', 'applaudit', 'v', 'epauleD', 'epauleG', 'pouce', 'haut'], tenues: ['sweat', 'libre', 'blouse', 'echarpe', 'sweat', 'blouse', 'libre'] },
    { z: -1.35, y: 0, xs: [-3.5, -2.82, -2.14, -1.46, -0.78, -0.1, 1.0, 1.68, 2.36, 3.04, 3.72],
      poses: ['haut', 'epauleD', 'epauleG', 'v', 'haut', 'applaudit', 'saute', 'pouce', 'epauleD', 'epauleG', 'haut'],
      tenues: ['libre', 'blouse', 'sweat', 'echarpe', 'libre', 'blouse', 'sweat', 'libre', 'echarpe', 'blouse', 'sweat'] },
    { z: -2.35, y: MURET_Y, xs: [...Array(12).keys()].map((i) => -4.15 + i * 0.755),
      poses: ['haut', 'v', 'applaudit', 'haut', 'epauleD', 'epauleG', 'haut', 'v', 'haut', 'applaudit', 'pouce', 'haut'],
      tenues: ['sweat', 'libre', 'blouse', 'libre', 'echarpe', 'sweat', 'libre', 'blouse', 'sweat', 'libre', 'echarpe', 'libre'] },
  ];
  const AMIS = ROWS.flatMap((R, r) => R.xs.map((x, i) => {
    const seed = 130 + r * 20 + i, side = x < SX.ENVT_SIXTINE[0] ? -1 : 1, rank = Math.abs(x - SX.ENVT_SIXTINE[0]);
    return { row: r, x, y: R.y, z: R.z, crouch: !!R.crouch, pose: R.poses[i], tenue: R.tenues[i], seed, side,
      h: 1.62 + SX.hash(seed * 3.3) * 0.2, d: 0.1 + r * 0.25 + rank * 0.16 + SX.hash(seed * 1.9) * 0.12 };
  }));
  AMIS[7 + 4].d = -2; // celui qui lance « Toujours croire… » est déjà là, juste derrière Sixtine
  SX.ENVT_AMIS_COURSE = 1.3; // durée de la course de chacun (s)
  SX.envtAmis = (t) => AMIS.map((a) => {
    const k = ease((t - a.d) / SX.ENVT_AMIS_COURSE), moving = k < 1, ph = a.seed * 0.7;
    const bond = a.pose === 'saute' ? Math.max(0, Math.sin(t * 7 + ph)) * 0.4 : a.pose === 'haut' ? Math.max(0, Math.sin(t * 6 + ph)) * 0.07 : 0;
    return { ...a, p: [a.x + a.side * (1 - k) * 6.5, a.y + (moving ? Math.abs(Math.sin(t * 7 + ph)) * 0.05 : bond), a.z],
      ry: moving ? -a.side * Math.PI / 2 * (1 - ease((k - 0.8) / 0.2)) : 0, walk: moving ? t * 13 + ph : undefined, placed: !moving };
  });
  const ecyl = M.ecyl, ell = M.ell;
  // Ami de la promo, dessiné pour la photo : personnage générique de style « figurine » (grosse tête), visage simple
  // (yeux, sourcils, sourire, bouche ouverte quand il crie de joie), coiffure, peau, vêtements et chaussures tirés de la
  // graine ; bras en deux segments (coude) terminés par une main ouverte, un poing, un pouce levé ou un V.
  const A_SKIN = ['#f1cdb8', '#e7b896', '#d39b76', '#b9805e', '#8d5a3b', '#6b4228'];
  const A_HAIR = ['#2b1d14', '#5c3926', '#8a5a32', '#c79b5a', '#1d1b20', '#a8452a', '#e3cf9a'];
  const A_LOW = ['#3e5c8a', '#2a2d36', '#1d1b20', '#b89f7a', '#6b6f78', '#33496e'];
  const A_TOP = ['#3a6b4a', '#c0392b', '#e8c547', '#2f6fb0', '#7d8aa0', '#e07a3a', '#5b3f8c', '#2f8f83'];
  const A_SHOE = ['#f2f2f2', '#2a2220', '#8a3a2a', '#f2f2f2'];
  const COIFFURES = ['courts', 'longs', 'queue', 'chignon', 'boucles', 'carre', 'ras'];
  // Pavé orienté de a à b (demi-largeurs w, et wz en profondeur), face large tournée vers l'objectif.
  function seg(a, b, w, c, wz = w) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1e-6, u = d.map((v) => v / L);
    let e1 = [u[1], -u[0], 0]; const n1 = Math.hypot(...e1); // ⊥ à l'axe, dans le plan de l'image
    e1 = n1 < 1e-3 ? [1, 0, 0] : e1.map((v) => v / n1);
    const e3 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
    const m = P.box([-w, 0, -wz], [w, L, wz], c);
    if (wz === 0) return { faces: [{ i: [0, 1, 2, 3], c }], verts: [[-w, 0], [w, 0], [w, L], [-w, L]].map(([x, y]) => [0, 1, 2].map((k) => a[k] + x * e1[k] + y * u[k])) }; // ruban plat (doigts)
    return { faces: m.faces, verts: m.verts.map(([x, y, z]) => [0, 1, 2].map((k) => a[k] + x * e1[k] + y * u[k] + z * e3[k])) };
  }
  // Quadrilatère plat (décor de vêtement, trait du visage), tourné vers l'objectif, en z donné.
  const quad = (x0, y0, x1, y1, z, c) => ({ verts: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], faces: [{ i: [0, 1, 2, 3], c }] });
  const add = (p, d, L) => [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L];
  const unit = (d) => { const n = Math.hypot(...d); return d.map((v) => v / n); };
  // Directions (côté extérieur en x > 0) du bras et de l'avant-bras, et forme de la main, selon la pose.
  const REPOS = { e: [0.15, -1, 0], f: [0.08, -1, 0.15], main: 'poing' };
  const HANCHE = { e: [0.75, -0.6, -0.15], f: [-0.75, -0.55, 0.2], main: 'poing' }; // poing sur la hanche
  const leve = (w) => ({ e: [0.55 + 0.12 * w, 0.85, 0.1], f: [0.3 + 0.2 * w, 1, 0.12], main: 'ouverte' });
  function gestes(a, t) {
    const ph = a.seed * 0.7, w = Math.sin(t * 8 + ph);
    if (a.walk !== undefined) return [-1, 1].map((s) => { // course : bras pliés qui balancent
      const sw = 0.7 * Math.sin(a.walk) * s;
      return { e: [0.15, -Math.cos(sw), Math.sin(sw)], f: [0.05, -Math.cos(sw + 1.4), Math.sin(sw + 1.4)], main: 'poing' };
    });
    switch (a.pose) {
      case 'haut': case 'saute': return [leve(w), leve(-w)];
      case 'v': return [HANCHE, { e: [0.35, 0.93, 0.12], f: [0.08 + 0.06 * w, 1, 0.1], main: 'v' }];
      case 'pouce': return [HANCHE, { e: [0.3, -0.85, 0.45], f: [0.2, 0.6, 0.8], main: 'pouce' }];
      case 'applaudit': { const c = 0.35 * Math.abs(Math.sin(t * 14 + ph)); return [-1, 1].map(() => ({ e: [0.55, -0.5, 0.65], f: [-0.85 + c, 0.45, 0.45], main: 'plate' })); }
      case 'epauleD': return [leve(w), { e: [0.95, 0.15, -0.1], f: [1, -0.25, -0.15], main: 'plate' }]; // main sur l'épaule du voisin de droite
      case 'epauleG': return [{ e: [0.95, 0.15, -0.1], f: [1, -0.25, -0.15], main: 'plate' }, leve(w)];
      default: return [REPOS, REPOS];
    }
  }
  // Bras depuis l'épaule S, côté s : manche (courte : bras nu dessous), avant-bras, main.
  function bras(s, S, k, G, manche, skin, court, profil) {
    const rz = (w) => (profil ? w : 0); // de face, avant-bras et main en rubans plats ; de profil (course), en volume
    const sx = (d) => unit([d[0] * s, d[1], d[2]]), E = add(S, sx(G.e), 0.27 * k), d = sx(G.f), H = add(E, d, 0.24 * k), out = [];
    const C = add(S, sx(G.e), 0.13 * k); // manche courte : bras nu sous la manche
    out.push(...(court ? [seg(S, C, 0.058 * k, manche), seg(C, E, 0.046 * k, skin)] : [seg(S, E, 0.052 * k, manche)]), seg(E, H, 0.045 * k, court ? skin : manche, rz(0.045 * k)));
    const M2 = add(H, d, 0.08 * k);
    if (G.main === 'ouverte' || G.main === 'plate') { // paume et pouce écarté
      out.push(seg(H, add(H, d, 0.1 * k), 0.045 * k, skin, 0), seg(add(H, d, 0.02 * k), add(H, unit([d[0] - s * 0.9, d[1], d[2] + 0.3]), 0.08 * k), 0.016 * k, skin, 0));
    } else out.push(seg(H, M2, 0.042 * k, skin, rz(0.042 * k)));
    if (G.main === 'pouce') out.push(seg(M2, add(M2, [0, 1, 0], 0.07 * k), 0.02 * k, skin, 0)); // pouce levé
    if (G.main === 'v') for (const o of [-0.3, 0.3]) out.push(seg(M2, add(M2, unit([d[0] + o, d[1], d[2]]), 0.11 * k), 0.017 * k, skin, 0));
    return out;
  }
  SX.envtAmiMesh = (a, t) => {
    const r = (k) => SX.hash(a.seed * 7.31 + k * 3.17), pick = (L, k) => L[Math.floor(r(k) * L.length)];
    const skin = pick(A_SKIN, 1), hair = pick(A_HAIR, 2), low = pick(A_LOW, 4), shoe = pick(A_SHOE, 8), coiffure = pick(COIFFURES, 3);
    const crouch = a.crouch && a.placed, h = a.h, k = h / 1.7, parts = [];
    const jupe = a.tenue === 'libre' && !crouch && r(9) > 0.6, jambe = jupe ? (r(10) > 0.5 ? '#2a2228' : skin) : low;
    // haut du corps : chemise de la tenue
    let body = TENUES[a.tenue] || pick(A_TOP, 5);
    if (a.tenue === 'echarpe') body = pick(['#33496e', '#5a4a3a', '#4a5a3a', '#8a6a4a'], 11); // veste
    const court = a.tenue === 'libre' && r(12) > 0.45; // t-shirt à manches courtes
    // jambes : debout, accroupi (genoux devant) ou en course
    const hipS = 0.47 * h, hip = crouch ? 0.26 * h : hipS, dy = hip - hipS;
    for (const sd of [-1, 1]) {
      const x = sd * 0.08 * k;
      if (crouch) {
        const K = [sd * 0.13 * k, hip + 0.06, 0.34 * k], F = [sd * 0.13 * k, 0.06, 0.26 * k];
        parts.push(seg([x, hip + 0.03, 0], K, 0.07 * k, low), seg(K, F, 0.06 * k, low), P.box([F[0] - 0.05 * k, 0, F[2] - 0.08 * k], [F[0] + 0.05 * k, 0.07 * k, F[2] + 0.09 * k], shoe));
      } else {
        const sw = a.walk !== undefined ? 0.5 * Math.sin(a.walk) * sd : 0, pli = a.walk !== undefined ? 0.8 * Math.max(0, -sd * Math.cos(a.walk)) : 0;
        const K = add([x, hip, 0], [0, -Math.cos(sw), Math.sin(sw)], hip * 0.5), F = add(K, [0, -Math.cos(sw - pli), Math.sin(sw - pli)], hip * 0.5 - 0.06);
        parts.push(...(a.walk === undefined ? [seg([x, hip + 0.03, 0], F, 0.066 * k, jambe)] : [seg([x, hip + 0.03, 0], K, 0.068 * k, jambe), seg(K, F, 0.058 * k, jambe)]), P.box([F[0] - 0.05 * k, F[1] - 0.06, F[2] - 0.06 * k], [F[0] + 0.05 * k, F[1] + 0.01, F[2] + 0.12 * k], shoe));
      }
    }
    if (jupe) parts.push(ecyl(0, 0, 0.2 * k, 0.14 * k, hip - 0.24 * k, hip + 0.03, pick(['#c0392b', '#2a2d36', '#5b3f8c', '#e8c547'], 13), 1, 0.75, 6));
    // torse (hexagone aplati, face plate devant), cou, tête
    const y0 = hip, sh = 0.8 * h + dy, r0 = 0.13 * k, r1 = 0.17 * k, SZ = 0.62;
    parts.push(ecyl(0, 0, r0, r1, y0, sh, body, 1, SZ, 6));
    const zf = (y) => 0.866 * SZ * (r0 + (r1 - r0) * Math.max(0, Math.min(1, (y - y0) / (sh - y0)))) + 0.006; // devant du torse à la hauteur y
    const deco = (x0, ya, x1, yb, c) => { const q = quad(x0, ya, x1, yb, 0, c); q.verts = q.verts.map(([x, y]) => [x, y, zf(y)]); return q; };
    const hr = 0.125 * k, hy = sh + 0.06 * k + hr * 1.05, fz = hr * 0.97;
    parts.push(quad(-0.045 * k, sh - 0.02, 0.045 * k, hy - 0.5 * hr, zf(sh) - 0.03 * k, skin), ell([0, hy, 0], hr, hr * 1.1, hr * 0.95, skin, 6));
    // visage : yeux, sourcils, sourire (bouche ouverte quand il crie de joie)
    const crie = a.pose === 'haut' || a.pose === 'saute' || a.pose === 'v' || a.walk !== undefined;
    for (const s of [-1, 1]) {
      parts.push(quad(s * 0.36 * hr - 0.017 * k, hy + 0.02 * hr, s * 0.36 * hr + 0.017 * k, hy + 0.3 * hr, fz, '#1d1b20'));
      parts.push(quad(s * 0.36 * hr - 0.03 * k, hy + 0.42 * hr, s * 0.36 * hr + 0.03 * k, hy + 0.52 * hr, fz * 0.96, hair));
    }
    if (crie) parts.push(quad(-0.3 * hr, hy - 0.62 * hr, 0.3 * hr, hy - 0.3 * hr, fz * 0.93, '#6a1e24'), quad(-0.18 * hr, hy - 0.62 * hr, 0.18 * hr, hy - 0.5 * hr, fz * 0.935, '#d9707a'));
    else parts.push(quad(-0.32 * hr, hy - 0.42 * hr, 0.32 * hr, hy - 0.32 * hr, fz * 0.94, '#8a2e2e'), quad(-0.4 * hr, hy - 0.36 * hr, -0.26 * hr, hy - 0.26 * hr, fz * 0.94, '#8a2e2e'), quad(0.26 * hr, hy - 0.36 * hr, 0.4 * hr, hy - 0.26 * hr, fz * 0.94, '#8a2e2e'));
    // coiffure
    const calotte = (c = hair, s = 1.07) => ell([0, hy + 0.2 * hr, -0.16 * hr], hr * s, hr * 0.95, hr * 0.98, c, 5);
    if (coiffure === 'boucles') parts.push(ell([0, hy + 0.28 * hr, -0.2 * hr], hr * 1.3, hr * 1.12, hr * 1.1, hair, 6));
    else if (coiffure === 'ras') parts.push(ell([0, hy + 0.14 * hr, -0.1 * hr], hr * 1.02, hr * 0.98, hr * 0.97, hair, 6));
    else parts.push(calotte());
    if (coiffure === 'longs') parts.push(P.box([-hr * 1.02, sh - 0.06 * k, -hr * 0.85], [hr * 1.02, hy + 0.4 * hr, -hr * 0.2], hair), P.box([-hr * 1.08, hy - 1.1 * hr, -0.5 * hr], [-hr * 0.82, hy + 0.3 * hr, 0.3 * hr], hair), P.box([hr * 0.82, hy - 1.1 * hr, -0.5 * hr], [hr * 1.08, hy + 0.3 * hr, 0.3 * hr], hair));
    if (coiffure === 'queue') parts.push(ell([0, hy + 0.1 * hr, -1.15 * hr], hr * 0.3, hr * 0.6, hr * 0.3, hair, 5));
    if (coiffure === 'chignon') parts.push(ell([0, hy + 1.05 * hr, -0.35 * hr], hr * 0.42, hr * 0.38, hr * 0.42, hair, 5));
    if (coiffure === 'carre') parts.push(P.box([-hr * 1.1, hy - 0.75 * hr, -0.7 * hr], [-hr * 0.8, hy + 0.5 * hr, 0.45 * hr], hair), P.box([hr * 0.8, hy - 0.75 * hr, -0.7 * hr], [hr * 1.1, hy + 0.5 * hr, 0.45 * hr], hair),
      quad(-0.75 * hr, hy + 0.6 * hr, 0.75 * hr, hy + 0.9 * hr, fz * 0.9, hair)); // frange
    if (coiffure === 'courts' && r(14) > 0.6) parts.push(quad(-0.45 * hr, hy - 1.0 * hr, 0.45 * hr, hy - 0.68 * hr, fz * 0.88, hair)); // barbe courte
    // vêtements
    const top = sh;
    if (a.tenue === 'blouse') { // blouse blanche de véto ouverte sur une chemise, poches, pans aux genoux, stéthoscope
      const ch = pick(A_TOP, 15);
      parts.push(deco(-0.035 * k, top - 0.34 * k, 0.035 * k, top - 0.01, ch), deco(-0.1 * k, y0 + 0.04, -0.03 * k, y0 + 0.1 * k, '#d9dde2'), deco(0.03 * k, y0 + 0.04, 0.1 * k, y0 + 0.1 * k, '#d9dde2'));
      if (!crouch) parts.push(ecyl(0, 0, 0.17 * k, 0.15 * k, hip - 0.3 * k, hip + 0.02, body, 1, 0.7, 6));
      parts.push(deco(-0.1 * k, top - 0.26 * k, -0.075 * k, top - 0.02, '#2a2d36'), deco(0.075 * k, top - 0.26 * k, 0.1 * k, top - 0.02, '#2a2d36'), deco(-0.035 * k, top - 0.3 * k, 0.035 * k, top - 0.24 * k, '#c9ced6'));
    } else if (a.tenue === 'echarpe') { // veste zippée, écharpe nouée (un pan devant), bonnet pour certains
      const c = pick(['#e0b043', '#2f8f83', '#c94f6d'], 6);
      parts.push(deco(-0.008 * k, y0 + 0.02, 0.008 * k, top - 0.05, '#c9ced6'), P.box([-0.13 * k, top - 0.04, -0.1 * k], [0.13 * k, top + 0.05 * k, 0.11 * k], c), deco(0.03 * k, top - 0.32 * k, 0.09 * k, top - 0.03, c));
      if (r(16) > 0.5) parts.push(ell([0, hy + 0.35 * hr, -0.08 * hr], hr * 1.1, hr * 0.85, hr * 1.04, c, 6));
    } else if (a.tenue === 'sweat') { // sweat de promo : capuche, bande claire, poche ventrale, cordons
      parts.push(quad(-0.12 * k, top - 0.02, 0.12 * k, top + 0.05 * k, zf(top) - 0.02 * k, '#5e1a2b'), deco(-0.15 * k, top - 0.17 * k, 0.15 * k, top - 0.13 * k, '#e8d6a0'),
        deco(-0.09 * k, y0 + 0.05 * k, 0.09 * k, y0 + 0.15 * k, '#5e1a2b'), deco(-0.045 * k, top - 0.12 * k, -0.03 * k, top - 0.01, '#f4f4f0'), deco(0.03 * k, top - 0.12 * k, 0.045 * k, top - 0.01, '#f4f4f0'));
    } else { // tenue libre : rayures, imprimé ou chemise à col, au hasard
      const v = r(17);
      if (v < 0.33) for (const y of [0.3, 0.5, 0.7]) parts.push(deco(-0.14 * k, y0 + (sh - y0) * y, 0.14 * k, y0 + (sh - y0) * y + 0.035 * k, '#f4f4f0'));
      else if (v < 0.66) ['#ff6b6b', '#ffd34e', '#7fd6ff'].forEach((c, i) => parts.push(deco(-0.08 * k + i * 0.055 * k, top - 0.22 * k, -0.04 * k + i * 0.055 * k, top - 0.12 * k, c)));
      else parts.push(deco(-0.06 * k, top - 0.09 * k, 0, top - 0.01, '#f4f4f0'), deco(0, top - 0.09 * k, 0.06 * k, top - 0.01, '#f4f4f0'), deco(-0.008 * k, y0 + 0.03, 0.008 * k, top - 0.09 * k, '#f4f4f0'));
    }
    // bras
    const G = gestes(a, t);
    [-1, 1].forEach((s, i) => parts.push(...bras(s, [s * 0.19 * k, sh - 0.03 * k, 0], k, G[i], body, skin, court, a.walk !== undefined)));
    return P.transform(P.merge(...parts), { ry: a.ry, t: a.p });
  };

  function famille(g, t) {
    g.fillStyle = '#9fc4e0'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = SX.envtFamilleCamera, A = SX.envtAnimaux(t), F = SX.envtAmis(t), rang = (r) => F.filter((a) => a.row === r).map((a) => SX.envtAmiMesh(a, t));
    const S = SX.ENVT_SIXTINE, six = P.transform(M.sixtine({ outfit: 'sweat', conf: 1 }), { t: [S[0], Math.max(0, Math.sin(t * 7 + 1)) * 0.2, S[2]] });
    // calques du fond vers l'avant : cour, muret et son rang, rang debout, rang accroupi, Sixtine, puis les animaux
    for (const calque of [[COUR], [MURET], rang(2), rang(1), rang(0), [six], A.filter((a) => a.k === 'vache').map((a) => animal(a, t)), A.filter((a) => a.k !== 'vache').map((a) => animal(a, t))])
      P.render(g, calque, cam, LIGHT);
  }

  // Dialogue des amis, en bulles (temps de la photo) : l'ami derrière Sixtine lance la devise, tous répondent « Oui ! »
  // (petites bulles au-dessus de plusieurs amis), une amie ajoute « Mobiliser son intelligence », un autre conclut.
  // qui : [rang, indice, x, y] ; chaque bulle dure au moins SX.lecture(texte), frappe comprise. Les bulles restent en haut du cadre, loin de Sixtine.
  SX.ENVT_DIALOGUE = [
    { k: 'amisReves', de: 0.3, a: 5.25, qui: [[1, 4, 128, 39]] },
    { k: 'amisOui', de: 5.3, a: 6.7, qui: [[2, 0, 30, 27], [1, 2, 85, 27], [2, 5, 140, 27], [2, 8, 205, 27], [1, 10, 262, 27]] },
    { k: 'amisIntelligence', de: 6.75, a: 8.7, qui: [[1, 1, 70, 30]] },
    { k: 'amisTravail', de: 8.75, a: 10.7, qui: [[1, 7, 192, 30]] },
  ];
  const rangDe = (r) => AMIS.findIndex((a) => a.row === r);
  SX.envtBulles = (l) => {
    const F = SX.envtAmis(l), cam = SX.envtFamilleCamera, out = [];
    for (const D of SX.ENVT_DIALOGUE) {
      if (l < D.de || l >= D.a) continue;
      const texte = SX.copy[D.k], n = Math.floor((l - D.de) * 30);
      for (const [r, i, x, y] of D.qui) { // ami [rang, indice] et centre de sa bulle, en haut du cadre
        const a = F[rangDe(r) + i], q = P.project([a.p[0], a.p[1] + a.h + 0.12, a.p[2]], cam);
        if (q) out.push({ texte, n, x, y, tx: q[0], ty: q[1] - 2, k: D.k });
      }
    }
    return out;
  };

  // Fin du film, sur la photo : « Bravo Sixtine ! », « Future docteure vétérinaire », la signature, des cœurs qui montent.
  function bravo(g, l, api, fini) {
    g.fillStyle = 'rgba(10,8,24,0.5)'; g.fillRect(0, 0, SX.W, 58); // en haut du cadre : la photo reste visible
    SX.text(g, SX.copy.bravo, SX.W / 2, 8, { scale: 2, align: 'center', color: '#ffd34e', shadow: '#000' });
    if (l > 0.5) SX.text(g, SX.copy.docteure.slice(0, Math.floor((l - 0.5) * 30)), SX.W / 2 - SX.measure(g, SX.copy.docteure) / 2, 30, { color: '#ffffff', shadow: '#000' });
    if (l > 1.3) SX.text(g, SX.copy.signature, SX.W / 2, 44, { align: 'center', color: '#ff9fb8', shadow: '#000' });
    const kc = 'coeur' + Math.floor(l * 5); // un cœur par cinquième de seconde, une seule fois, et plus rien une fois le film fini
    if (!api.still && !fini && !api.fired.has(kc)) api.fired.add(kc), api.particles.burst(SX.W / 2 + (SX.hash(Math.floor(l * 5)) - 0.5) * 200, 170, 1, { colors: ['#ff6b8b'], speed: 8, gravity: -25, life: 2.5, size: 2 });
  }

  SX.defineScene({
    id: 'envt', order: 11, duration: 25.9,
    draw(g, t, api) {
      const ph = SX.envtPhase(t);
      if (ph === 'logo') logo(g, t);
      else if (ph === 'drone') drone(g, t);
      else if (ph === 'accueil') accueil(g, t - 5, api);
      else if (ph === 'amphi') { amphi(g, t - 10); SX.caption(g, SX.copy.rentree, t - 10, { delay: 0.1, y: 4 }); }
      else {
        const l = t - SX.ENVT_FAMILLE, fini = t >= this.duration;
        famille(g, l);
        cue(api, 'famille', t, SX.ENVT_FAMILLE + 0.05, 'win');
        cue(api, 'envt:oui', t, SX.ENVT_FAMILLE + SX.ENVT_DIALOGUE[1].de, 'bravos'); // « Oui ! » : cris de joie et applaudissements
        cue(api, 'envt:bravos', t, SX.ENVT_BRAVO + 0.8, 'bravos');
        if (t < SX.ENVT_BRAVO) for (const b of SX.envtBulles(l)) SX.bulle(g, b.texte, b.x, b.y, b.tx, b.ty, b.n);
        const kc = 'confetti' + Math.floor(l * 8);
        if (!api.still && !fini && l < 3 && !api.fired.has(kc)) api.fired.add(kc), api.particles.burst(40 + SX.hash(Math.floor(l * 8)) * 240, 10, 6, { colors: ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff'], speed: 30, gravity: 40, life: 1.4 });
        if (t < SX.ENVT_BRAVO) SX.caption(g, SX.copy.famille, l, { delay: 0.1, y: 4 });
        if (t >= SX.ENVT_BRAVO) { bravo(g, t - SX.ENVT_BRAVO, api, fini); cue(api, 'bravo', t, SX.ENVT_BRAVO, 'fanfare'); }
      }
      if (t < 0.3) SX.fade(g, t, 99);
    },
  });
})(globalThis.SX);
