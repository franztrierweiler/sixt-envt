// Plan 4 — L'intégrale du 3/2 (4 s) : au tableau, 3/2 = ∫₁² x dx, écrit à la craie.
(function (SX) {
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  SX.defineScene({
    id: 'integrale32', order: 4, duration: 4,
    draw(g, t, api) {
      const at = SX.tableau(g, t);
      if (t > 0.2) { SX.craie(g, at, '3', 86, 18, 2); SX.craie(g, at, '—', 84, 33, 2); SX.craie(g, at, '2', 86, 46, 2); cue(api, 'chalk32', t, 0.2, 'chalk'); }
      if (t > 0.45) SX.craie(g, at, '=', 110, 32, 2);
      SX.signeIntegrale(g, at, Math.max(0, Math.min(1, (t - 0.5) / 0.6)));
      if (t > 1.1) { SX.craie(g, at, '2', 160, -4, 1.6); SX.craie(g, at, '1', 128, 68, 1.6); }
      if (t > 1.4) { SX.craie(g, at, 'x', 168, 32, 2); SX.craie(g, at, 'dx', 188, 32, 2); }
      SX.caption(g, SX.copy.integrale[0], t, { delay: 1.2 });
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
