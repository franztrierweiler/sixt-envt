// Plan 8 — L'intégrale du 5/2 (5 s) : même cours, « Bienvenue en 5/2 ! ». Devant le professeur, l'intégrale flotte ;
// les bornes passent de 1, 2 à 2, 3, le résultat de 3/2 à 5/2, et x devient une patte de chat : Sixtine n'intègre pas
// l'X, elle vise VÉTO.
(function (SX) {
  const GOLD = '#ffd34e';
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const swap = (g, at, a, b, u, v, s, p) => { // a s'efface vers le haut, b arrive par le bas
    const k = ease(p);
    SX.craie(g, at, a, u, v - k * 8, s, SX.CHALK, 1 - k);
    if (k > 0) SX.craie(g, at, b, u, v + (1 - k) * 8, s, k >= 1 ? GOLD : SX.CHALK, k);
  };
  SX.defineScene({
    id: 'integrale52', order: 8, duration: 5,
    draw(g, t, api) {
      SX.coursAuTableau(g, SX.tableau(g, t));
      const at = SX.integraleFlot(t + 5), sw = Math.max(0, Math.min(1, (t - 1.4) / 0.7));
      g.save(); g.globalAlpha = SX.INTEGRALE_ALPHA * Math.min(1, t / 0.4);
      swap(g, at, '3', '5', 86, 18, 2, sw); SX.craie(g, at, '—', 84, 33, 2); SX.craie(g, at, '2', 86, 46, 2);
      SX.craie(g, at, '=', 110, 32, 2); SX.signeIntegrale(g, at, 1);
      swap(g, at, '2', '3', 160, -4, 1.6, sw); swap(g, at, '1', '2', 128, 68, 1.6, sw);
      if (sw > 0) { cue(api, 'swap52', t, 1.4, 'whoosh'); cue(api, 'five', t, 2.1, 'coin'); }
      const paw = Math.max(0, Math.min(1, (t - 2.7) / 0.4));
      SX.craie(g, at, 'x', 168, 32, 2, SX.CHALK, 1 - paw);
      if (paw > 0) { const [x, y, k] = at(176, 44); SX.drawPaw(g, x, y, (1 + paw * 0.4) * k * 1.2, GOLD); cue(api, 'paw', t, 2.75, 'meow'); }
      SX.craie(g, at, 'dx', 188, 32, 2);
      g.restore();
      if (t > 0.3 && t < 1.9) SX.profDit(g, SX.copy.bienvenue52, Math.floor((t - 0.3) * 30));
      if (t >= 1.9 && t < 3) SX.caption(g, SX.copy.integrale[1], t - 1.9);
      else if (t >= 3) SX.caption(g, SX.copy.integrale[2], t - 3, { color: GOLD });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
