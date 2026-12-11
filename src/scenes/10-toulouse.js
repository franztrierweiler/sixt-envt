// Plan 10 — Bienvenue à Toulouse (7 s) : Sixtine roule à vélo sur le quai de la Garonne, les deux chattes dans le
// panier ; façades de brique rose sur l'autre rive, le Pont-Neuf au loin. Un gros porteur (1,5 s) puis un cargo à bosse
// (4 s) passent très bas, juste au-dessus d'elle, et leur ombre glisse sur le quai.
(function (SX) {
  const P = SX.P3, M = SX.M, SPEED = 3.2;
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const LOOP = 60, N = 12; // façades : 12 immeubles sur 60 m, en boucle

  const FACADES = Array.from({ length: N }, (_, i) => {
    const w = 3.6 + SX.hash(i * 2.1) * 1.6, h = 6 + SX.hash(i * 3.7) * 4, c = i % 2 ? '#d07a5e' : '#c56d53';
    const parts = [P.box([0, 0, 0], [w, h, 1.5], c), P.box([-0.05, h, -0.05], [w + 0.05, h + 0.35, 1.55], '#a2523d')];
    for (let fl = 1; fl < h / 2.6; fl++) parts.push(P.box([0.4, fl * 2.6, 1.5], [w - 0.4, fl * 2.6 + 1.3, 1.52], '#f3dcc4'));
    return { x: i * (LOOP / N), mesh: P.merge(...parts) };
  });
  // Quai, parapet de brique et Garonne : 40 m autour de Sixtine (une boîte trop longue passerait derrière la caméra).
  const QUAI = P.merge(P.box([-20, -0.3, -1.2], [20, 0, 3], '#e1ad93'), P.box([-20, 0, -1.2], [20, 0.5, -0.9], '#c0644a'),
    P.box([-40, -1.2, -46], [40, -1, -1.2], '#4f86a0'));
  // Pont-Neuf : tablier de brique sur six piles percées d'oculi, en travers du fleuve plus loin.
  const PONT = P.merge(P.box([4, 1.2, -33], [52, 2.0, -30], '#c0644a'), P.box([4, 2.0, -33], [52, 2.4, -32.8], '#a2523d'),
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => P.box([4 + k * 8, -1, -32.6], [5.6 + k * 8, 1.2, -30.4], '#b55a42')),
    ...[0, 1, 2, 3, 4, 5].map((k) => P.box([7.2 + k * 8, 1.35, -30.02], [8.4 + k * 8, 1.85, -29.98], '#e1ad93')));
  const PLANES = [{ kind: 'a380', t0: 1.5 }, { kind: 'beluga', t0: 4 }];
  const planeX = (t, p, x0) => x0 + 26 - (t - p.t0) * 22; // passe de droite à gauche en ~2,4 s

  SX.defineScene({
    id: 'toulouse', order: 10, duration: 7,
    draw(g, t, api) {
      const x0 = t * SPEED, cam = P.camera([x0 + 0.6, 1.3, 7.5], [x0 + 0.3, 1.6, 0], 50);
      // ciel du soir, soleil, Pont-Neuf au loin (2D, presque immobile)
      const sky = g.createLinearGradient ? g.createLinearGradient(0, 0, 0, 100) : null;
      if (sky) { sky.addColorStop(0, '#f2b98e'); sky.addColorStop(1, '#fcdcb8'); g.fillStyle = sky; } else g.fillStyle = '#f6c8a2';
      g.fillRect(0, 0, SX.W, SX.H);
      g.fillStyle = '#fff2d0'; g.beginPath(); g.arc(250, 30, 9, 0, Math.PI * 2); g.fill();
      // façades de l'autre rive, la Garonne, le quai
      const fac = FACADES.map((f) => { const x = f.x + Math.floor((x0 - f.x + 20) / LOOP) * LOOP; return P.transform(f.mesh, { t: [x - 10, -1, -48] }); });
      P.render(g, fac, cam, { light: [-0.5, 0.7, 0.6], ambient: 0.6 });
      for (const m of [P.transform(QUAI, { t: [x0, 0, 0] }), PONT]) P.render(g, [m], cam, { light: [-0.5, 0.7, 0.6], ambient: 0.6 });
      for (let i = 0; i < 24; i++) { const q = P.project([x0 - 12 + ((SX.hash(i) * 30 + t * 0.6) % 30), -1, -2 - SX.hash(i + 5) * 40], cam); if (q) { g.fillStyle = '#7fb0c6'; g.fillRect(q[0], q[1], 5, 0.8); } }
      // ombres des avions sur le quai
      for (const p of PLANES) {
        const px = planeX(t, p, x0), q = P.project([px, 0.01, 1], cam);
        if (q && t > p.t0 - 0.2 && t < p.t0 + 2.6) { g.fillStyle = 'rgba(60,30,30,0.28)'; g.beginPath(); g.ellipse ? g.ellipse(q[0], q[1], 70, 6, 0, 0, Math.PI * 2) : g.arc(q[0], q[1], 30, 0, Math.PI * 2); g.fill(); }
      }
      // Sixtine à vélo, les chattes dans le panier
      const ride = (m) => P.transform(m, { ry: Math.PI / 2, t: [x0, 0, 1] });
      P.render(g, [ride(M.bike(t * SPEED / 0.34)), ride(P.transform(M.sixtine({ outfit: 'chemise', pedal: t * 9, conf: 1 }), { t: [0, 0.05, -0.18] })),
        ride(P.transform(M.cat('bridget', { tail: t * 3 }), { s: 0.7, t: [-0.07, 0.84, 0.55] })), ride(P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { s: 0.7, t: [0.08, 0.84, 0.62] }))],
      cam, { light: [-0.5, 0.7, 0.6], ambient: 0.6 });
      // avions, très bas
      for (const p of PLANES) {
        if (t < p.t0 - 0.4 || t > p.t0 + 2.8) continue;
        P.render(g, [P.transform(M.plane(p.kind), { ry: -Math.PI / 2, s: 1.6, t: [planeX(t, p, x0), 2.75, -2] })], cam, { light: [-0.3, -0.6, 0.6], ambient: 0.7 });
        cue(api, 'jet' + p.kind, t, p.t0 - 0.3, 'jet');
      }
      cue(api, 'bell', t, 0.6);
      SX.caption(g, SX.copy.bienvenue, t, { delay: 0.2, y: 4 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
