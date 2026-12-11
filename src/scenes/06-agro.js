// Plan 6 — Résultats du 3/2 (12 s) : roulement de tambour, la feuille tombe : AGRO, admise… Les chats sont déçus,
// l'un pleure. Une vache arrive : « Agro, c'est super quand même ! » ; un petit chat : « Non, elle veut soigner les
// animaux ! ». Et c'est reparti : 3/2 → 5/2.
(function (SX) {
  const P = SX.P3, M = SX.M, GOLD = '#ffd34e';
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const PLEUREUR = 11; // le chat qui pleure (à droite)

  // État du plan à l'instant t, commun aux deux scènes de résultats (agro, véto).
  SX.resultatEtat = (id, t) => {
    const e = { tambour: t < 3, humeur: 'attente', vache: false, bulle: null, reparti: false, rock: false };
    if (id === 'agro') {
      if (t >= 3.4 && t < 10.3) e.humeur = 'decu';
      e.vache = t >= 5 && t < 10.3;
      if (t >= 5.8 && t < 8) e.bulle = SX.copy.agroVache;
      else if (t >= 8 && t < 10.3) e.bulle = SX.copy.petitChat;
      e.reparti = t >= 10.3;
    } else {
      e.rock = t >= 3.6;
      if (t >= 3.6) e.humeur = 'danse';
      else if (t >= 3.1) e.humeur = 'joie';
    }
    return e;
  };
  SX.resultatHumeur = (id, t, i) => {
    const h = SX.resultatEtat(id, t).humeur;
    if (h === 'joie') return 'danse';
    return h === 'decu' && i === PLEUREUR ? 'pleure' : h;
  };

  SX.defineScene({
    id: 'agro', order: 6, duration: 12,
    draw(g, t, api) {
      const E = SX.resultatEtat('agro', t);
      SX.resultat(g, t, api, {
        id: 'agro', concours: SX.copy.concours3, ecole: SX.copy.resultat, admise: SX.copy.admise,
        humeur: (i) => SX.resultatHumeur('agro', t, i),
        meshes: (u) => E.vache ? [P.transform(M.cow(0), { ry: -Math.PI / 2, s: 0.95, t: [1.55 + 2.2 * (1 - ease((u - 5) / 0.7)), 0, -0.4] })] : [],
        after: (g2) => {
          const T = SX.resultatTetes()[SX.RESULTAT_PETIT_CHAT];
          if (E.bulle === SX.copy.agroVache) { const q = P.project([0.66, 1.08, -0.4], SX.RESULTAT_CAM); if (q) SX.bulle(g2, E.bulle, q[0] - 34, 63, q[0] - 2, q[1] - 6, Math.floor((t - 5.8) * 30)); } // bulle de la vache, pointée sur son mufle
          if (E.bulle === SX.copy.petitChat) SX.bulle(g2, E.bulle, T.x - 40, T.y - 32, T.x, T.y - 12, Math.floor((t - 8) * 30));
          if (E.reparti) {
            const k = ease((t - 10.6) / 0.4);
            SX.text(g2, SX.copy.reparti, SX.W / 2, 56, { align: 'center', scale: 1.4, color: '#ffffff', shadow: '#000' });
            SX.text(g2, '3/2', 112, 74, { scale: 3, color: '#8c86a8' });
            SX.text(g2, '→', 170, 74, { scale: 3, color: GOLD });
            g2.save(); g2.globalAlpha = k; SX.text(g2, '5/2', 198, 74, { scale: 3, color: GOLD, shadow: '#000' }); g2.restore();
          }
        },
      });
      cue(api, 'agro:moo', t, 5.1, 'moo');
      cue(api, 'agro:meow', t, 8, 'meow');
      cue(api, 'agro:cinq', t, 10.5, 'power');
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
