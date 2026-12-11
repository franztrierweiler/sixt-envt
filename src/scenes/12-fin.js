// Plan 12 — Fin (4 s) : portrait pixelisé dans un cadre doré, les deux chattes et Nash autour ; « Bravo Sixtine ! »,
// « Future docteure vétérinaire », la signature, des cœurs qui montent.
(function (SX) {
  const P = SX.P3, M = SX.M, GOLD = '#ffd34e';
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const CAM = P.camera([0, 0.9, 4.2], [0, 0.9, 0], 50);
  // Cadre doré : quatre baguettes autour d'une ouverture de 0,9 × 1,15 m centrée en (0, 1,35).
  const FW = 0.45, FH = 0.575, FY = 1.35, B = 0.08;
  const CADRE = P.merge(P.box([-FW - B, FY + FH, -0.05], [FW + B, FY + FH + B, 0.05], GOLD), P.box([-FW - B, FY - FH - B, -0.05], [FW + B, FY - FH, 0.05], GOLD),
    P.box([-FW - B, FY - FH, -0.05], [-FW, FY + FH, 0.05], GOLD), P.box([FW, FY - FH, -0.05], [FW + B, FY + FH, 0.05], GOLD));
  SX.defineScene({
    id: 'fin', order: 12, duration: 4,
    draw(g, t, api) {
      g.fillStyle = '#14122a'; g.fillRect(0, 0, SX.W, SX.H);
      for (let i = 0; i < 50; i++) { g.fillStyle = (Math.floor(t * 4 + i) % 5) ? '#3a3560' : '#ffffff'; g.fillRect(Math.round(SX.hash(i) * SX.W), Math.round(SX.hash(i + 50) * SX.H), 1, 1); }
      const k = ease(t / 0.6), rise = (1 - k) * 0.6;
      const cadre = P.transform(CADRE, { ry: Math.sin(t * 1.2) * 0.12 * (1 - k), t: [0, -rise, 0] });
      P.render(g, [cadre], CAM, { light: [-0.3, 0.6, 0.8], ambient: 0.55 });
      const a = P.project([-FW, FY + FH - rise, 0], CAM), b = P.project([FW, FY - FH - rise, 0], CAM);
      if (a && b) { g.save(); g.globalAlpha = k; SX.photo(g, api.assets.portrait, a[0], a[1], { w: b[0] - a[0] }); g.restore(); }
      P.render(g, [P.transform(M.cat('bridget', { tail: t * 3 }), { s: 1.6, ry: 0.4, t: [-1.15, 0.15, 0.4] }),
        P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { s: 1.6, ry: -0.4, t: [1.15, 0.15, 0.4] }),
        P.transform(M.nash({ run: 0 }), { ry: -1.2, s: 0.9, t: [1.9, 0, -0.3] })], CAM, { light: [-0.3, 0.6, 0.8], ambient: 0.6 });
      if (t > 0.6) SX.text(g, SX.copy.bravo, SX.W / 2, 118, { scale: 2, align: 'center', color: GOLD, shadow: '#000' });
      if (t > 1.1) SX.text(g, SX.copy.docteure.slice(0, Math.floor((t - 1.1) * 30)), SX.W / 2 - SX.measure(g, SX.copy.docteure) / 2, 140, { color: '#ffffff' });
      if (t > 1.9) SX.text(g, SX.copy.signature, SX.W / 2, 158, { align: 'center', color: '#ff9fb8' });
      cue(api, 'bravo', t, 0.6, 'win');
      const kc = 'coeur' + Math.floor(t * 5); // un cœur par cinquième de seconde, une seule fois, et plus rien une fois le film fini
      if (!api.still && t > 0.6 && t < this.duration && !api.fired.has(kc)) api.fired.add(kc), api.particles.burst(SX.W / 2 + (SX.hash(Math.floor(t * 5)) - 0.5) * 200, 170, 1, { colors: ['#ff6b8b'], speed: 8, gravity: -25, life: 2.5, size: 2 });
      if (t < 0.3) SX.fade(g, t, 99);
    },
  });
})(globalThis.SX);
