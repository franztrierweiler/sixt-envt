// Plan 4 — L'intégrale du 3/2 (9,5 s) : le professeur, au tableau, se tourne vers la classe : « Bienvenue en 3/2 ! »,
// puis : « Véto est aussi difficile que Normale Sup : 270 places ! Prévoyez un plan B. »
// Devant lui, en léger transparent, l'intégrale 3/2 = ∫₁² x dx se dessine et flotte.
(function (SX) {
  const PLAN_B_FIN = 7.1; // la réplique du plan B reste le temps d'être lue (SX.lecture)
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  SX.defineScene({
    id: 'integrale32', order: 4, duration: 9.5,
    draw(g, t, api) {
      SX.coursAuTableau(g, SX.tableau(g, t));
      const at = SX.integraleFlot(t);
      g.save(); g.globalAlpha = SX.INTEGRALE_ALPHA * Math.min(1, t / 0.4);
      if (t > 0.2) { SX.craie(g, at, '3', 86, 18, 2); SX.craie(g, at, '—', 84, 33, 2); SX.craie(g, at, '2', 86, 46, 2); cue(api, 'chalk32', t, 0.2, 'chalk'); }
      if (t > 0.45) SX.craie(g, at, '=', 110, 32, 2);
      SX.signeIntegrale(g, at, Math.max(0, Math.min(1, (t - 0.5) / 0.6)));
      if (t > 1.1) { SX.craie(g, at, '2', 160, -4, 1.6); SX.craie(g, at, '1', 128, 68, 1.6); }
      if (t > 1.4) { SX.craie(g, at, 'x', 168, 32, 2); SX.craie(g, at, 'dx', 188, 32, 2); }
      g.restore();
      if (t > 0.3 && t < 2.2) SX.profDit(g, SX.copy.bienvenue32, Math.floor((t - 0.3) * 30));
      else if (t >= 2.3 && t < PLAN_B_FIN) SX.profDit(g, SX.copy.planB, Math.floor((t - 2.3) * 30));
      SX.caption(g, SX.copy.integrale[0], t, { delay: PLAN_B_FIN });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
