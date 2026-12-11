// Plan 11 — L'ENVT (19 s), dernier plan du film : le logo de l'école apparaît en pixels ; un drone tournoie autour de
// l'école, ses bâtiments de brique rouge aux toits de tuiles, puis s'en approche ; Sixtine arrive à vélo devant l'entrée,
// Nash l'accueille et les chattes jouent avec lui ; cours dans l'amphi ; photo de la famille de l'ENVT : des animaux
// arrivent de partout (vache, moutons, chiens, serpents, hiboux), puis « Bravo Sixtine ! », la signature et les cœurs.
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
  SX.envtPhase = (t) => (t < 1.5 ? 'logo' : t < 5 ? 'drone' : t < 10 ? 'accueil' : t < 12.5 ? 'amphi' : 'famille');
  SX.ENVT_BRAVO = 15.1; // « Bravo Sixtine ! » (temps du plan)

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
    if (t > 3) SX.photo(g, api.assets.nash, 226, 112 + Math.round((1 - ease((t - 3) / 0.35)) * -120), { polaroid: true, label: SX.copy.nash, w: 84 });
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
    { k: 'hibou', x: -1.7, y: 2.1, z: -0.4, d: 0.6 }, { k: 'hibou', x: 1.6, y: 2.2, z: -0.6, d: 1.1 },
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
      case 'nash': return at(M.nash({ run: a.walk, wag: t * 12 }));
      case 'chien': return at(M.nash({ run: a.walk, wag: t * 12 + 1, coat: a.coat, collar: a.collar }));
      case 'serpent': return at(M.snake({ wave: t * 5, c: a.c, c2: a.c2 }));
      case 'hibou': return at(M.owl({ flap: a.flap }), 1.4);
      default: return at(M.cat(a.k, { tail: t * 3 }), 1.3);
    }
  };
  function famille(g, t) {
    g.fillStyle = '#9fc4e0'; g.fillRect(0, 0, SX.W, SX.H);
    const cam = P.camera([0, 1.7, 7.8], [0, 1.15, 0], 58), jump = (k) => Math.max(0, Math.sin(t * 7 + k * 1.3)) * 0.25, crowd = [];
    for (let i = 0; i < 8; i++) { const x = -3.2 + i * 0.9 + (i >= 4 ? 0.9 : 0), z = -1.2 - (i % 2) * 0.6; crowd.push(P.transform(M.person(i + 90), { t: [x, jump(i), z] })); }
    crowd.push(P.transform(M.sixtine({ outfit: 'sweat', conf: 1 }), { t: [0.45, jump(9), -0.6] }));
    const A = SX.envtAnimaux(t);
    P.render(g, [COUR], cam, LIGHT);
    P.render(g, A.filter((a) => a.k === 'vache').map((a) => animal(a, t)), cam, LIGHT);
    P.render(g, crowd, cam, LIGHT);
    P.render(g, A.filter((a) => a.k !== 'vache').map((a) => animal(a, t)), cam, LIGHT);
  }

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
    id: 'envt', order: 11, duration: 19,
    draw(g, t, api) {
      const ph = SX.envtPhase(t);
      if (ph === 'logo') logo(g, t);
      else if (ph === 'drone') drone(g, t);
      else if (ph === 'accueil') accueil(g, t - 5, api);
      else if (ph === 'amphi') { amphi(g, t - 10); SX.caption(g, SX.copy.rentree, t - 10, { delay: 0.1, y: 4 }); }
      else {
        const l = t - 12.5, fini = t >= this.duration;
        famille(g, l);
        cue(api, 'famille', t, 12.55, 'win');
        const kc = 'confetti' + Math.floor(l * 8);
        if (!api.still && !fini && l < 3 && !api.fired.has(kc)) api.fired.add(kc), api.particles.burst(40 + SX.hash(Math.floor(l * 8)) * 240, 10, 6, { colors: ['#ff6b6b', '#ffd34e', '#4ade80', '#7fd6ff'], speed: 30, gravity: 40, life: 1.4 });
        if (t < SX.ENVT_BRAVO) SX.caption(g, SX.copy.famille, l, { delay: 0.1, y: 4 });
        if (t >= SX.ENVT_BRAVO) { bravo(g, t - SX.ENVT_BRAVO, api, fini); cue(api, 'bravo', t, SX.ENVT_BRAVO, 'fanfare'); }
      }
      if (t < 0.3) SX.fade(g, t, 99);
    },
  });
})(globalThis.SX);
