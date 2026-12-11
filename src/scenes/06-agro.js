// Plan 6 — Concours de 3/2 (6 s) : photo des oraux, la feuille de résultats arrive, tampon ADMISE à Agro… et Sixtine
// refuse : elle veut être véto. 3/2 → 5/2.
(function (SX) {
  const P = SX.P3, M = SX.M, GOLD = '#ffd34e';
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const CAM = P.camera([0, 1.2, 5], [0, 1.2, 0], 50);
  SX.defineScene({
    id: 'agro', order: 6, duration: 6,
    draw(g, t, api) {
      g.fillStyle = '#231b3a'; g.fillRect(0, 0, SX.W, SX.H);
      for (let y = 0; y < SX.H; y += 4) { g.fillStyle = '#ffffff08'; g.fillRect(0, y, SX.W, 1); }
      const { w, h } = SX.photo(g, api.assets.oraux, 22, 22, { frame: GOLD, w: 48 });
      SX.text(g, SX.copy.oraux, 22 + w / 2, 26 + h, { align: 'center', color: '#c9c2e0' });
      SX.text(g, SX.copy.concours3.slice(0, Math.floor(t * 24)), 100, 22, { scale: 2, color: '#7fd6ff', shadow: '#000' });
      // Sixtine (à droite, elle entre à 2,8 s) et les deux chattes (à gauche)
      const inK = ease((t - 2.6) / 0.6), meshes = [
        P.transform(M.cat('bridget', { tail: t * 3 }), { s: 1.7, t: [-1.75, 0, 0.6] }),
        P.transform(M.cat('bebe', { tail: t * 3 + 1 }), { s: 1.7, t: [-1.2, 0, 0.6] })];
      if (inK > 0) meshes.push(P.transform(M.sixtine({ outfit: 'sweat', conf: 0.5 }), { ry: -0.35, t: [1.9 + (1 - inK) * 1.5, 0, 0] }));
      P.render(g, meshes, CAM, { light: [0.3, 0.8, 0.7], ambient: 0.6 });
      // la feuille de résultats arrive, puis s'envole
      if (t > 1.2) {
        const k = ease((t - 1.2) / 0.5), out = ease((t - 4.1) / 0.6);
        const px = Math.round(100 + (1 - k) * 240 + out * 30), py = Math.round(48 - out * 100);
        g.fillStyle = '#00000066'; g.fillRect(px + 3, py + 3, 150, 40);
        g.fillStyle = '#f7f3ea'; g.fillRect(px, py, 150, 40);
        SX.text(g, SX.copy.resultat, px + 8, py + 8, { color: '#2a2430' });
        g.fillStyle = '#c8c0b0'; for (let i = 0; i < 3; i++) g.fillRect(px + 8, py + 20 + i * 5, 90 - i * 20, 1);
        if (t > 2.1) { // tampon ADMISE
          const s = t < 2.25 ? 2 : 1;
          g.strokeStyle = '#d23a3a'; g.lineWidth = 1; g.strokeRect(px + 92 - s, py + 18 - s, 50 + 2 * s, 14 + 2 * s);
          SX.text(g, SX.copy.admise, px + 117, py + 22, { align: 'center', color: '#d23a3a' });
          cue(api, 'stamp', t, 2.1);
        }
        if (t > 4.1) cue(api, 'vole', t, 4.1, 'whoosh');
      }
      if (t > 3.1) { // « Non merci ! Moi, je veux être véto. »
        const n = Math.floor((t - 3.2) * 30), bub = SX.copy.nonMerci;
        g.fillStyle = '#ffffff'; g.fillRect(90, 112, 160, 26); g.fillRect(244, 136, 8, 4); g.fillRect(250, 140, 6, 3);
        bub.forEach((l, i) => SX.text(g, l.slice(0, Math.max(0, n - (i ? bub[0].length : 0))), 96, 116 + i * 10, { color: '#1a1423' }));
      }
      if (t > 4.6) {
        const k = ease((t - 4.6) / 0.4);
        SX.text(g, '3/2', 118, 70, { scale: 3, color: '#8c86a8' });
        SX.text(g, '→', 176, 70, { scale: 3, color: GOLD });
        g.save(); g.globalAlpha = k; SX.text(g, '5/2', 204, 70, { scale: 3, color: GOLD, shadow: '#000' }); g.restore();
        cue(api, 'cinq', t, 4.65, 'power');
      }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
