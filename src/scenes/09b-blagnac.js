// Plan 9b — Blagnac (6 s) : vue en 3D de l'aéroport de Toulouse, l'après-midi. Un A350 (bi-réacteur) arrive de la gauche en
// approche, arrondit, pose ses roues (fumée des pneus) et freine sur la piste ; un second A350 suit en finale, loin
// derrière ; un cargo à bosse roule sur la voie de circulation. Au fond : aérogare vitrée et passerelles, tour de
// contrôle, halls d'assemblage, manche à air, et les Pyrénées à l'horizon. « Bienvenue à Toulouse ! » au toucher.
(function (SX) {
  const P = SX.P3, M = SX.M;
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const LIGHT = { light: [-0.4, 0.75, 0.55], ambient: 0.55, fog: '#dfe6ea', fogFar: 170 };
  const TT = 2.6, V = 16, X_TOUCH = -6, H_GEAR = 1.3, S = 1.3; // toucher à 2,6 s ; avion à l'échelle 1,3, roues à 1,3 sous le fuselage

  // Avion qui atterrit, d = temps avant le toucher : descente de pente constante, arrondi, puis freinage sur la piste.
  const approche = (d) => {
    if (d > 0) return { x: X_TOUCH - V * d, y: H_GEAR + 2.6 * d * (d / (d + 0.5)), pitch: 0.05 + 0.08 * Math.exp(-d * 2) };
    const r = -d;
    return { x: X_TOUCH + V * r - 2.1 * r * r, y: H_GEAR, pitch: 0.13 * Math.max(0, 1 - r / 1.2) };
  };
  SX.BLAGNAC_TOUCHER = TT;
  SX.blagnacAvion = (t, i = 0) => approche(TT + (i ? 6.4 : 0) - t);
  // La caméra, au bord de la piste, suit l'avion (avec un peu d'avance) en panoramique.
  SX.blagnacCamera = (t) => { const a = SX.blagnacAvion(t); return P.camera([-10 + t * 2, 4.2, 26], [a.x * 0.8 + 3, 2.5 + a.y * 0.4, -4], 60); };

  // Sol : herbe (bornée, devant la caméra), piste, voie de circulation, marquages, feux de bord.
  const SOL = (() => {
    // en dalles : une face géante dont un sommet passe derrière la caméra sauterait tout entière
    const parts = [];
    for (let x = -160; x < 160; x += 20) {
      for (let z = -150; z < 18; z += 21) parts.push(P.box([x, -0.2, z], [x + 20, 0, z + 21], (x / 20 + Math.round(z / 21)) % 2 ? '#8fae6a' : '#89a964'));
      parts.push(P.box([x, 0, -4.5], [x + 20, 0.02, 4.5], '#5c6066'), P.box([x, 0, -17], [x + 20, 0.02, -12], '#6a6e73'),
        P.box([x, 0.021, -4.3], [x + 20, 0.03, -4.1], '#f2f2ee'), P.box([x, 0.021, 4.1], [x + 20, 0.03, 4.3], '#f2f2ee'), P.box([x, 0.021, -14.6], [x + 20, 0.03, -14.4], '#e8c43a'));
    }
    for (let x = -150; x < 150; x += 8) parts.push(P.box([x, 0.021, -0.12], [x + 4.5, 0.03, 0.12], '#f2f2ee')); // axe
    for (let k = 0; k < 8; k++) for (const sd of [-1, 1]) parts.push(P.box([-64, 0.021, sd * (0.6 + k * 0.45)], [-58, 0.03, sd * (0.85 + k * 0.45)], '#f2f2ee')); // seuil
    for (const x of [-46, -34, -22]) for (const sd of [-1, 1]) parts.push(P.box([x, 0.021, sd * 1.4], [x + 5, 0.03, sd * 2.6], '#f2f2ee')); // zone de toucher
    for (let x = -148; x < 150; x += 10) for (const z of [-4.8, 4.8]) parts.push(P.box([x, 0, z - 0.1], [x + 0.25, 0.25, z + 0.1], '#fff3c4', { e: true }));
    for (let k = 0; k < 4; k++) parts.push(P.box([-90 + k * 6, 0, -9], [-89.7 + k * 6, 0.25, -8.7], '#e04a3a', { e: true })); // rampe d'approche
    return P.merge(...parts);
  })();
  // Aérogare vitrée et passerelles, tour de contrôle, halls d'assemblage, manche à air.
  const AEROGARE = (() => {
    const parts = [P.box([4, 0, -46], [70, 6, -34], '#e9e5dc'), P.box([3, 6, -47], [71, 6.6, -33], '#c9ccd0')];
    for (let k = 0; k < 3; k++) parts.push(P.box([4.5, 1.2 + k * 1.6, -33.9], [69.5, 2.2 + k * 1.6, -33.85], '#7aa3bf'));
    for (let x = 6; x < 70; x += 4) parts.push(P.box([x, 0.6, -33.95], [x + 0.25, 5.6, -33.8], '#c9ccd0')); // meneaux
    for (const x of [14, 32, 50]) parts.push(P.box([x, 2.6, -33.8], [x + 1.4, 3.8, -25], '#d6d9dd'), P.box([x + 0.3, 0, -25.6], [x + 1.1, 2.6, -25], '#8a8f96')); // passerelles
    return P.merge(...parts);
  })();
  const TOUR = P.merge(P.cyl(-14, -40, 1.2, 0.9, 0, 15, '#e9e5dc', 10), P.cyl(-14, -40, 2.1, 2.4, 15, 15.6, '#c9ccd0', 10),
    P.cyl(-14, -40, 2.4, 2.8, 15.6, 18.2, '#3c5568', 10), P.cyl(-14, -40, 2.9, 2.5, 18.2, 18.8, '#c9ccd0', 10),
    P.cyl(-14, -40, 0.08, 0.08, 18.8, 21.5, '#8a8f96', 4), P.box([-14.3, 21.5, -40.3], [-13.7, 21.8, -39.7], '#e04a3a', { e: true }));
  const HALLS = P.merge(...[[-120, -70], [-66, -20]].map(([a, b]) => P.merge(P.box([a, 0, -95], [b, 13, -62], '#d9dde2'),
    P.prism([[a, 13], [b, 13], [b, 15], [(a + b) / 2, 17], [a, 15]], -95, -62, '#c4c9cf'),
    P.box([a + 6, 0, -61.95], [b - 6, 11, -61.9], '#9aa3ad'), ...Array.from({ length: 5 }, (_, k) => P.box([a + 6 + k * (b - a - 12) / 5, 0, -61.9], [a + 6.3 + k * (b - a - 12) / 5, 11, -61.85], '#7d858f')))));
  const MANCHE = P.merge(P.cyl(30, -8, 0.08, 0.08, 0, 3.4, '#8a8f96', 4),
    ...[0, 1, 2, 3, 4].map((k) => P.transform(P.cyl(0, 0, 0.32 - k * 0.04, 0.28 - k * 0.04, 0, 0.45, k % 2 ? '#f4f2ec' : '#e86a2a', 8), { rz: Math.PI / 2 - 0.25, t: [30 + k * 0.44, 3.3 - k * 0.1, -8] })));
  // Train d'atterrissage, sous l'avion (repère du modèle : avance vers +z) : jambe et deux roues par atterrisseur.
  const TRAIN = P.merge(...[[0, 2.6], [-0.9, -0.3], [0.9, -0.3]].map(([x, z]) => P.merge(P.box([x - 0.04, -0.85, z - 0.04], [x + 0.04, -0.3, z + 0.04], '#8a8f96'),
    P.transform(P.cyl(0, 0, 0.16, 0.16, -0.18, 0.18, '#1d1d22', 8), { rz: Math.PI / 2, t: [x, -0.84, z] }))));
  const AVION = P.merge(M.plane('a350'), TRAIN), CARGO = P.merge(M.plane('beluga'), TRAIN);

  // Pyrénées à l'horizon, en silhouette bleutée, sommets enneigés.
  const pyrenees = (g) => {
    g.fillStyle = '#b6c3d4'; g.beginPath(); g.moveTo(0, 74);
    for (let x = 0; x <= SX.W; x += 8) g.lineTo(x, 66 - 7 * Math.abs(Math.sin(x * 0.031)) - 4 * Math.abs(Math.sin(x * 0.083 + 1)));
    g.lineTo(SX.W, 74); g.closePath(); g.fill();
    g.fillStyle = '#eef2f6';
    for (let x = 12; x < SX.W; x += 8) { const h = 66 - 7 * Math.abs(Math.sin(x * 0.031)) - 4 * Math.abs(Math.sin(x * 0.083 + 1)); if (h < 60) g.fillRect(x - 2, h, 4, 1.5); }
  };

  SX.defineScene({
    id: 'blagnac', order: 9.8, duration: 6,
    draw(g, t, api) {
      const cam = SX.blagnacCamera(t);
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, 80) : null;
      if (sky) { sky.addColorStop(0, '#7fb2dc'); sky.addColorStop(1, '#e4eef4'); g.fillStyle = sky; } else g.fillStyle = '#a9cbe6';
      g.fillRect(0, 0, SX.W, SX.H);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 5; k++) { const x = ((k * 83 - t * 3) % 380 + 380) % 380 - 30, y = 12 + k * 7; g.fillRect(x, y, 34, 3); g.fillRect(x + 6, y - 2, 20, 2); }
      pyrenees(g);
      const loin = P.project([SX.blagnacAvion(t).x, 0, -150], cam); // l'herbe jusqu'au bas du cadre, sous les dalles
      if (loin) { g.fillStyle = '#8aa968'; g.fillRect(0, loin[1], SX.W, SX.H - loin[1]); }
      P.render(g, [SOL], cam, LIGHT);
      P.render(g, [HALLS, AEROGARE, TOUR, MANCHE], cam, LIGHT);
      // cargo à bosse qui roule au ralenti sur la voie de circulation
      P.render(g, [P.transform(CARGO, { ry: -Math.PI / 2, s: S, t: [24 - t * 2.2, H_GEAR, -14.5] })], cam, LIGHT);
      // second Airbus en finale, puis celui qui atterrit
      for (const i of [1, 0]) {
        const a = SX.blagnacAvion(t, i);
        P.render(g, [P.transform(AVION, { rx: -a.pitch, ry: Math.PI / 2, s: S, t: [a.x, a.y, 0] })], cam, { light: [-0.3, 0.5, 0.7], ambient: 0.7, fog: LIGHT.fog, fogFar: LIGHT.fogFar });
      }
      // fumée des pneus au toucher, qui s'étire et se dissipe
      const r = t - TT;
      if (r > 0 && r < 1.6) {
        for (let k = 0; k < 6; k++) {
          const q = P.project([X_TOUCH + 2 - k * 1.2 + r * 3, 0.3 + r * 0.5, (k % 2 ? 0.9 : -0.9) * S], cam);
          if (q) { g.fillStyle = `rgba(235,235,235,${0.7 * (1 - r / 1.6)})`; g.beginPath(); g.arc(q[0], q[1], (1.5 + r * 4) * 12 / q[2], 0, Math.PI * 2); g.fill(); }
        }
      }
      cue(api, 'blagnac:jet', t, 0.1, 'jet');
      cue(api, 'blagnac:pneus', t, TT, 'pneus');
      SX.caption(g, SX.copy.bienvenue, t, { delay: TT, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
