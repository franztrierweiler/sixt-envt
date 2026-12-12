// Plan 9c — L'A350 de face (3,4 s) : posé, il roule vers la caméra posée au ras de la voie de circulation, qui glisse
// vers lui, et s'arrête au-dessus d'elle (le nez plonge un peu) ; deux appels de phare saluent Sixtine. Le plan finit sous le nez, en forte contre-plongée, comme sous un monstre apaisé. Au premier plan, le
// train avant énorme (pneus, jambe, amortisseur chromé, compas, contrefiche, trappes à charnières, phares de roulage et
// de virage) ; au-dessus, le ventre et le nez (rivets, lignes de panneaux, joint du radôme, sondes, antennes, logement
// du train) ; sur les côtés, les réacteurs (lèvres, aubes, cônes). Feux de navigation (rouge à gauche de l'avion, vert
// à droite), anticollision et éclats blancs, reflets sur le béton mouillé, brume de chaleur, léger tremblement.
(function (SX) {
  const P = SX.P3, M = SX.M, mg = P.merge;
  const S = 1.3, H_GEAR = 0.62 * S; // échelle de Blagnac, roues au sol
  const LIGHT = { light: [-0.5, 0.55, 0.65], ambient: 0.62, fog: '#efe3cf', fogFar: 260 };
  const quad = (x0, z0, x1, z1, y, c) => ({ verts: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], faces: [{ i: [0, 1, 2, 3], c }] });
  const spot = (x, y, z, s, c) => ({ verts: [[x - s, y, z], [x + s, y, z], [x + s, y + 2 * s, z], [x - s, y + 2 * s, z]], faces: [{ i: [0, 1, 2, 3], c, e: true }] });

  // Approche lente au début (le cockpit reste visible jusqu'à 1,2 s), puis décélération douce jusqu'à l'arrêt à 2 s.
  const TS = 2, ease = (t) => { const p = Math.max(0, Math.min(1, t / TS)) ** 2; return p * p * (3 - 2 * p); };
  SX.A350_ARRET = TS;
  // Appels de phare après l'arrêt : deux extinctions franches (0,15 s), rallumages de 0,2 s, puis allumés jusqu'à la fin.
  SX.A350_APPELS = [[2.4, 2.55], [2.75, 2.9]];
  SX.a350Phares = (t) => !SX.A350_APPELS.some(([a, b]) => t >= a && t < b);
  // À l'arrêt, le nez plonge un peu sur son amortisseur et revient (tangage amorti, autour des trains principaux).
  const tangage = (t) => (t > TS ? 0.012 * Math.sin((t - TS) * 9) * Math.exp(-(t - TS) * 3.5) : 0);
  SX.a350Pose = (t) => ({ rx: tangage(t), pivot: [0, -0.62, -0.4], ry: 0.025 * (1 - ease(t)), s: S, t: [0.06, H_GEAR, -0.7 + 1.05 * ease(t)] });
  SX.a350CamZ = (t) => 6.0 - 1.05 * ease(t);
  // Caméra au ras du sol, qui glisse vers l'avion ; léger tremblement (le sol vibre sous la masse qui approche).
  SX.a350Camera = (t) => {
    const u = ease(t), z = SX.a350CamZ(t), sh = (0.004 * Math.sin(t * 41) + 0.003 * Math.sin(t * 67 + 1)) * Math.max(0.15, 1 - t / (TS + 0.3)); // s'apaise à l'arrêt
    const pos = [0.02, 0.12 + sh, z], pitch = 0.25 - 0.04 * u, d = 4;
    return P.camera(pos, [0.02 + sh, pos[1] + d * Math.tan(pitch), z - d], 72 - 14 * u);
  };

  // Sol : herbe, voie de circulation (dalles courtes : la caméra est au ras du sol), axe jaune, bords et feux bleus.
  const SOL = mg(...(() => {
    const o = [];
    for (let z = -200; z < 2.4; z += z < -40 ? 40 : 4) { const z1 = Math.min(2.4, z + (z < -40 ? 40 : 4)); o.push(quad(-200, z, -12, z1, 0, '#93ad6c'), quad(12, z, 200, z1, 0, '#8ea867')); }
    return o;
  })());
  const VOIE = mg(...(() => {
    const o = [];
    for (let z = -200; z < 2.4; z += z < -40 ? 40 : 2) { const z1 = Math.min(2.4, z + (z < -40 ? 40 : 2)); o.push(quad(-12, z, 12, z1, 0.01, (Math.floor(z / 6) & 1) ? '#8f9295' : '#979a9c')); }
    return o;
  })());
  const MARQUES = mg(...(() => {
    const o = [], Y = '#e6be3a';
    for (let z = -200; z < 2.4; z += z < -40 ? 40 : 2) o.push(quad(-0.12, z, 0.12, Math.min(2.4, z + (z < -40 ? 40 : 2)), 0.02, Y)); // axe
    for (const x of [-11.6, 11.4]) for (let z = -200; z < 2.4; z += z < -40 ? 40 : 2) o.push(quad(x, z, x + 0.18, Math.min(2.4, z + (z < -40 ? 40 : 2)), 0.02, Y)); // bords
    for (let k = 0; k < 6; k++) o.push(quad(-12, -60 - k * 1.2, 12, -59.6 - k * 1.2, 0.02, '#f0efe8')); // bande de la piste, au loin
    for (let z = -190; z < 9; z += 9) for (const x of [-12.6, 12.6]) o.push(spot(x, 0.02, z, 0.11, '#4a7dff'));
    return o;
  })());
  // Au loin : aérogare basse, tour de contrôle, hangars, rangée d'arbres (silhouettes noyées dans la brume).
  const FOND = mg(P.box([-95, 0, -175], [-20, 5, -165], '#e6dfd2'), P.box([-90, 1, -164.9], [-25, 3.5, -164.8], '#7f9bb0'),
    P.box([30, 0, -185], [110, 10, -160], '#dfe3e7'), P.prism([[30, 10], [110, 10], [70, 12.5]], -185, -160, '#c3c9d0'),
    P.cyl(-50, -150, 1.3, 1.1, 0, 14, '#ebe6dc', 8), P.cyl(-50, -150, 2.4, 2.9, 14, 16, '#3f5868', 10), P.cyl(-50, -150, 3, 2, 16, 16.6, '#c9ccd0', 10),
    ...Array.from({ length: 30 }, (_, k) => { const r = SX.hash(k * 2.3), x = -190 + k * 13 + r * 6; return P.cyl(x, -195, 3 + r * 2, 0.6, 0, 6 + r * 4, ['#6f8f5a', '#5f824e'][k % 2], 6); }));
  const AVION = M.a350({ face: true }), AVION_ETEINT = M.a350({ face: true, eteints: true });

  const pyrenees = (g, y0) => {
    const h = (x) => y0 - 8 - 7 * Math.abs(Math.sin(x * 0.027)) - 4 * Math.abs(Math.sin(x * 0.071 + 1));
    g.fillStyle = '#c3c6d3'; g.beginPath(); g.moveTo(0, y0);
    for (let x = 0; x <= SX.W; x += 8) g.lineTo(x, h(x));
    g.lineTo(SX.W, y0); g.closePath(); g.fill();
    g.fillStyle = '#f4f1ec';
    for (let x = 4; x < SX.W; x += 8) if (h(x) < y0 - 14) g.fillRect(x - 2, h(x), 4, 1.5);
  };
  // Halo d'un feu : cœur vif, auréole ; k : intensité (0 à 1), r : rayon à 10 m.
  const halo = (g, p, cam, c, k, r0 = 1, doux = false) => {
    const q = P.project(p, cam);
    if (!q || k <= 0) return;
    const r = Math.min(4, Math.max(0.8, r0 * 34 / q[2])); // plafonné : de près, le feu ne noie pas le train
    g.fillStyle = `rgba(${c},${0.22 * k})`; g.beginPath(); g.arc(q[0], q[1], r * 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = `rgba(${c},${0.5 * k})`; g.beginPath(); g.arc(q[0], q[1], r * 1.4, 0, Math.PI * 2); g.fill();
    if (doux) return; // phares déjà dessinés en 3D : seulement l'auréole
    g.fillStyle = `rgba(255,255,250,${0.95 * k})`; g.beginPath(); g.arc(q[0], q[1], r * 0.6, 0, Math.PI * 2); g.fill();
  };

  SX.defineScene({
    id: 'a350', order: 9.9, duration: 3.4,
    draw(g, t, api) {
      const cam = SX.a350Camera(t), pose = SX.a350Pose(t), zc = SX.a350CamZ(t) - 0.1, on = SX.a350Phares(t);
      const hz = P.project([0, 0, -400], cam), yh = hz ? hz[1] : 70;
      // ciel doré de fin d'après-midi, soleil voilé en haut à gauche
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, yh) : null;
      if (sky) { sky.addColorStop(0, '#86afd3'); sky.addColorStop(0.6, '#cbd9e2'); sky.addColorStop(1, '#f4e3c6'); g.fillStyle = sky; } else g.fillStyle = '#c4d4de';
      g.fillRect(0, 0, SX.W, SX.H);
      for (const [r, a] of [[46, 0.1], [26, 0.18], [11, 0.5]]) { g.fillStyle = `rgba(255,244,214,${a})`; g.beginPath(); g.arc(40, 16, r, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.55)';
      for (let k = 0; k < 4; k++) { const x = ((k * 97 + t * 2) % 380 + 380) % 380 - 30, y = 10 + k * 9; g.fillRect(x, y, 40, 2.5); g.fillRect(x + 8, y - 2, 22, 2); }
      pyrenees(g, yh);
      g.fillStyle = '#93ad6c'; g.fillRect(0, yh, SX.W, SX.H - yh);
      // près de la caméra, des dalles courtes recalculées à chaque image : aucun sommet derrière elle
      const pres = [];
      for (let z = 2.4; z < zc - 1e-6; z += 0.4) {
        const z1 = Math.min(zc, z + 0.4);
        pres.push(quad(-12, z, -0.12, z1, 0.01, '#8f9295'), quad(0.12, z, 12, z1, 0.01, '#8f9295'), quad(-0.12, z, 0.12, z1, 0.02, '#e6be3a'));
      }
      for (const calque of [SOL, VOIE, MARQUES, mg(...pres)]) P.render(g, [calque], cam, LIGHT);
      P.render(g, [FOND], cam, LIGHT);
      // brume de chaleur : bandes claires qui ondulent au-dessus du béton, entre l'horizon et les roues
      for (let k = 0; k < 7; k++) {
        const y = yh + 1 + k * 2.2 + Math.sin(t * 5 + k * 1.7) * 0.6, a = 0.16 - k * 0.018;
        g.fillStyle = `rgba(250,240,222,${a})`; g.fillRect(0, y, SX.W, 1.6);
      }
      // l'avion, et l'ombre portée sous lui (soleil haut à gauche)
      const demi = [[0, 3.8], [0.34, 3.2], [0.34, 1.05], [3.6, -1], [3.6, -1.35], [1.35, -0.75], [0.34, -0.55], [0.3, -3], [0, -3.9]];
      const ombre = [...demi, ...demi.slice(1, -1).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => P.project([pose.t[0] + x * S + 0.35, 0.03, Math.min(zc, pose.t[2] + z * S - 0.25)], cam));
      if (ombre.every(Boolean)) { g.fillStyle = 'rgba(60,62,58,0.28)'; g.beginPath(); ombre.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); }
      // béton mouillé : reflets étirés des feux sous l'avion
      const at0 = (p) => P.transform({ verts: [p], faces: [] }, pose).verts[0];
      for (const [p, c] of [...(on ? [[M.a350.feux.roulage, '255,240,200'], ...M.a350.feux.atterrissage.slice(2).map((p) => [p, '255,240,200'])] : []), ...M.a350.feux.atterrissage.slice(0, 2).map((p) => [p, '255,240,200']), [M.a350.feux.rouge, '255,80,60'], [M.a350.feux.vert, '80,230,120']]) {
        const w = at0(p), q = P.project([w[0], 0, w[2]], cam), r = P.project([w[0], -w[1], w[2]], cam); // du pied du feu à son reflet
        if (q && r && r[1] > q[1]) for (let k = 0; k < 6; k++) { const y = q[1] + (r[1] - q[1]) * k / 6, hw = Math.min(2, Math.max(0.5, 8 / r[2])) * (0.6 + k * 0.08); g.fillStyle = `rgba(${c},${0.05 + k * 0.015})`; g.fillRect(r[0] - hw, y, 2 * hw, Math.max(0.8, (r[1] - q[1]) / 6)); }
      }
      P.render(g, [P.transform(on ? AVION : AVION_ETEINT, pose)], cam, LIGHT);
      // feux : phare de roulage (fixe), navigation (fixes), anticollision du ventre (pulsé), éclats blancs en bout d'aile
      const at = (p) => P.transform({ verts: [p], faces: [] }, pose).verts[0], F = M.a350.feux;
      // les trois phares de la jambe avant : appels de phare après l'arrêt, avec un éclat à chaque rallumage
      const nez = [F.roulage, ...F.atterrissage.slice(2)];
      const rallume = SX.A350_APPELS.reduce((m, [, b]) => (t >= b && t < b + 0.18 ? 1 - (t - b) / 0.18 : m), 0);
      if (on) {
        for (const p of nez) halo(g, at(p), cam, '255,246,210', 0.5 + 0.5 * rallume, 0.3 + 0.35 * rallume, true);
        const q = P.project(at(F.roulage), cam);
        if (q && rallume > 0) { // éclat en étoile, fin, qui s'éteint en 0,18 s
          const L = 26 * rallume; g.fillStyle = `rgba(255,250,228,${0.75 * rallume})`;
          g.fillRect(q[0] - L, q[1] - 0.35, 2 * L, 0.7); g.fillRect(q[0] - 0.35, q[1] - L * 0.6, 0.7, 1.2 * L);
          g.fillStyle = `rgba(255,250,228,${0.3 * rallume})`; g.beginPath(); g.arc(q[0], q[1], 7 * rallume + 2, 0, Math.PI * 2); g.fill();
        }
      }
      for (const p of F.atterrissage.slice(0, 2)) halo(g, at(p), cam, '255,246,210', 0.45, 0.2, true);
      halo(g, at(F.rouge), cam, '255,70,50', 0.9, 0.5);
      halo(g, at(F.vert), cam, '60,230,100', 0.9, 0.5);
      const pulse = (ph) => Math.max(0, 1 - Math.abs(((t + ph) % 1) - 0.1) / 0.1);
      halo(g, at(F.anticoDessous), cam, '255,60,40', pulse(0.5), 0.3); // l'anticollision du dessus est cachée par le nez
      const eclat = Math.max(pulse(0.35), pulse(0.2));
      for (const p of [F.rouge, F.vert]) halo(g, at([p[0] * 1.01, p[1] + 0.03, p[2] - 0.05]), cam, '255,255,255', eclat, 0.9);
      if (!api.still && t >= 0 && !api.fired.has('a350:reacteurs')) { api.fired.add('a350:reacteurs'); api.audio.sfx('reacteurs'); } // hurlement decrescendo
      SX.fade(g, t, this.duration, 0.1);
    },
  });
})(globalThis.SX);
