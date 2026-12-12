// Plan 4 — L'intégrale du 3/2 (27,1 s) : le professeur, au tableau, se tourne vers la classe : « Bienvenue en 3/2 ! »,
// puis : « Véto est quasiment aussi difficile que Normale Sup : 270 places ! Prévoyez un plan B. », et enfin : « Vous aurez en face de vous Ginette, Henri IV, Le Parc… », puis « Ceux qui se décourageront s'élimineront d'eux-mêmes… »
// Devant lui, en léger transparent, l'intégrale 3/2 = ∫₁² x dx se dessine et flotte.
(function (SX) {
  const PLAN_B_FIN = 7.8; // la réplique du plan B reste le temps d'être lue (SX.lecture)
  const MISSION = PLAN_B_FIN + 0.1, MISSION_FIN = MISSION + 9; // « mission impossible, sauf à rentrer dans la matrice »
  const PERSEV = MISSION_FIN + 0.1, PERSEV_FIN = PERSEV + 8; // « la persévérance et le goût de l'effort » (durées : SX.lecture, resultat-decor.js, chargé après)
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  SX.defineScene({
    id: 'integrale32', order: 4, duration: 27.1,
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
      else if (t >= MISSION && t < MISSION_FIN) SX.profDit(g, SX.copy.missionImpossible, Math.floor((t - MISSION) * 30));
      else if (t >= PERSEV && t < PERSEV_FIN) SX.profDit(g, SX.copy.perseverance, Math.floor((t - PERSEV) * 30));
      SX.caption(g, SX.copy.integrale[0], t, { delay: PERSEV_FIN });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
