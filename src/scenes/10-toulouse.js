// Plan 10 — Bienvenue à Toulouse (7 s) : vue en trois-quarts au-dessus du quai. Sixtine roule à vélo le long de la
// Garonne, les deux chattes dans le panier ; le fleuve large, la péniche, l'autre rive aux façades de brique rose, le
// Pont-Neuf devant elle, le soleil du soir qui scintille sur l'eau. Deux Airbus (un gros porteur, puis un cargo à bosse)
// traversent lentement le ciel en 3D, en laissant une traînée.
(function (SX) {
  const P = SX.P3, M = SX.M, SPEED = 3.2;
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const LOOP = 60, N = 12, RIVE = -44; // façades de l'autre rive : 12 immeubles sur 60 m, en boucle
  const LIGHT = { light: [-0.5, 0.7, 0.6], ambient: 0.6, fog: '#f4c9a6', fogFar: 120 };

  const FACADES = Array.from({ length: N }, (_, i) => {
    const w = 3.6 + SX.hash(i * 2.1) * 1.6, h = 6 + SX.hash(i * 3.7) * 4, c = i % 2 ? '#d07a5e' : '#c56d53';
    const parts = [P.box([0, 0, 0], [w, h, 1.5], c), P.box([-0.05, h, -0.05], [w + 0.05, h + 0.35, 1.55], '#a2523d'), P.box([0, h + 0.35, 0.2], [w, h + 1.2, 1.3], '#9a4a36')];
    for (let fl = 1; fl < h / 2.6; fl++) for (let k = 0; k < Math.floor(w / 1.2); k++) parts.push(P.box([0.35 + k * 1.2, fl * 2.6, 1.5], [0.95 + k * 1.2, fl * 2.6 + 1.3, 1.52], '#f3dcc4'));
    return { x: i * (LOOP / N), mesh: P.merge(...parts) };
  });
  // Quai (dalles roses, parapet bas), la Garonne, le mur de quai de l'autre rive.
  const QUAI = P.merge(P.box([-25, -0.3, -1.2], [25, 0, 4], '#e1ad93'), P.box([-25, 0, -1.2], [25, 0.45, -0.95], '#c0644a'),
    ...Array.from({ length: 10 }, (_, k) => P.box([-25 + k * 5, 0.001, -0.9], [-24.95 + k * 5, 0.003, 4], '#cf9a80')));
  const EAU = P.box([-60, -1.25, -42], [60, -1.05, -1.2], '#4f86a0');
  const AUTRE_RIVE = P.merge(P.box([-60, -1.25, RIVE], [60, 0.6, -42], '#b55a42'), P.box([-60, 0.6, RIVE - 4], [60, 0.7, RIVE], '#e1ad93'));
  // Pont-Neuf : de rive à rive, tablier de brique sur piles percées d'oculi, arches sombres entre les piles.
  const PONT_X = 34;
  const PONT = P.merge(P.box([PONT_X, 1.4, -43], [PONT_X + 3.4, 2.2, -1.2], '#c0644a'), P.box([PONT_X - 0.1, 2.2, -43], [PONT_X + 3.5, 2.6, -1.2], '#a2523d'),
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => P.box([PONT_X - 0.3, -1.2, -40 + k * 6], [PONT_X + 3.7, 1.4, -38.4 + k * 6], '#b55a42')),
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => P.box([PONT_X - 0.32, 0.4, -39.6 + k * 6], [PONT_X - 0.3, 1.1, -38.8 + k * 6], '#e1ad93')),
    ...[0, 1, 2, 3, 4, 5].map((k) => P.box([PONT_X - 0.05, -1.05, -38.4 + k * 6], [PONT_X + 0.0, 1.2, -34 + k * 6], '#5a3028')));
  const PENICHE = P.merge(P.box([-4, -1.05, -0.9], [4, -0.3, 0.9], '#7a2a24'), P.box([-1, -0.3, -0.7], [3, 0.4, 0.7], '#f2efe6'), P.box([3.2, -0.3, -0.5], [3.8, 0.6, 0.5], '#2a3a4a'));

  SX.toulouseCamera = (t) => { const x0 = t * SPEED; return P.camera([x0 - 2.5, 4.4, 10.5], [x0 + 2.5, 0.8, -14], 56); };
  // Avions : un gros porteur bas, puis le cargo à bosse plus haut et plus loin ; ils vont de droite à gauche, lentement.
  const AVIONS = [{ kind: 'a380', y: 5.2, z: -18, dx: 24, v: 2.6, t0: 0 }, { kind: 'beluga', y: 7.2, z: -30, dx: 44, v: 3, t0: 1.5 }];
  SX.toulouseAvion = (t, i) => { const a = AVIONS[i]; return [t * SPEED + a.dx - (t - a.t0) * (a.v + SPEED), a.y, a.z]; };

  SX.defineScene({
    id: 'toulouse', order: 10, duration: 7,
    draw(g, t, api) {
      const x0 = t * SPEED, cam = SX.toulouseCamera(t);
      // ciel du soir, soleil
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, 100) : null;
      if (sky) { sky.addColorStop(0, '#e9a57e'); sky.addColorStop(1, '#fcdcb8'); g.fillStyle = sky; } else g.fillStyle = '#f6c8a2';
      g.fillRect(0, 0, SX.W, SX.H);
      const sun = [250, 34];
      g.fillStyle = 'rgba(255,242,208,0.35)'; g.beginPath(); g.arc(sun[0], sun[1], 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff2d0'; g.beginPath(); g.arc(sun[0], sun[1], 9, 0, Math.PI * 2); g.fill();
      // l'autre rive, la Garonne, le pont, le quai
      const fac = FACADES.map((f) => { const x = f.x + Math.floor((x0 - f.x + 20) / LOOP) * LOOP; return P.transform(f.mesh, { t: [x - 10, 0.7, RIVE - 7] }); });
      P.render(g, fac, cam, LIGHT);
      P.render(g, [P.transform(AUTRE_RIVE, { t: [x0, 0, 0] })], cam, LIGHT);
      P.render(g, [P.transform(EAU, { t: [x0, 0, 0] })], cam, { light: LIGHT.light, ambient: LIGHT.ambient }); // sans brouillard : la grande face d'eau serait toute teintée
      // reflets : vaguelettes et chemin de lumière du soleil
      for (let i = 0; i < 70; i++) {
        const q = P.project([x0 - 14 + ((SX.hash(i) * 46 + t * 0.8) % 46), -1.04, -2 - SX.hash(i + 5) * 39], cam);
        if (q) { g.fillStyle = i % 3 ? 'rgba(160,205,225,0.7)' : 'rgba(40,80,110,0.5)'; g.fillRect(q[0], q[1], 3 + 4 / Math.max(1, q[2] / 10), 0.7); }
      }
      for (let k = 0; k < 26; k++) { const y = 62 + k * 1.6, w = 3 + k * 0.5 + 2 * Math.sin(t * 6 + k); if (SX.hash(k + Math.floor(t * 8)) > 0.3) { g.fillStyle = 'rgba(255,236,190,0.75)'; g.fillRect(sun[0] - w / 2 + Math.sin(k * 1.7 + t * 3) * 3, y, w, 0.7); } }
      P.render(g, [P.transform(PENICHE, { t: [x0 * 0.6 + 6, 0, -20] })], cam, LIGHT);
      P.render(g, [PONT], cam, LIGHT);
      // avions et leurs traînées (devant l'autre rive et le pont, qu'ils survolent)
      AVIONS.forEach((a, i) => {
        const p = SX.toulouseAvion(t, i), q = P.project(p, cam);
        if (!q || q[0] < -80 || q[0] > SX.W + 80) return;
        const tail = P.project([p[0] + 4, p[1], p[2]], cam), far = P.project([p[0] + 40, p[1], p[2]], cam);
        if (tail && far) { g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(tail[0], tail[1]); g.lineTo(far[0], far[1]); g.stroke(); }
        P.render(g, [P.transform(M.plane(a.kind), { ry: -Math.PI / 2, rz: 0.05 * Math.sin(t), s: 1.3, t: p })], cam, { light: [-0.3, -0.6, 0.6], ambient: 0.75 });
        cue(api, 'toulouse:jet' + i, t, a.t0 + 0.4, 'jet');
      });
      P.render(g, [P.transform(QUAI, { t: [Math.floor(x0 / 5) * 5, 0, 0] })], cam, LIGHT);
      // Sixtine à vélo, les chattes dans le panier
      const ride = (m) => P.transform(m, { ry: Math.PI / 2, t: [x0, 0, 1] });
      P.render(g, [ride(M.bike(t * SPEED / 0.34)), ride(P.transform(M.sixtine({ outfit: 'chemise', pedal: t * 9, conf: 1 }), { t: [0, 0.05, -0.18] })),
        ride(P.transform(M.cat('bridget', { tail: t * 3 }), { s: 0.7, t: [-0.07, 0.84, 0.55] })), ride(P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { s: 0.7, t: [0.08, 0.84, 0.62] }))],
      cam, LIGHT);
      cue(api, 'bell', t, 0.6);
      SX.caption(g, SX.copy.bienvenue, t, { delay: 0.2, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
