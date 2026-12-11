// Plan 6 — Résultats du 3/2 (21,6 s ; chaque réplique reste le temps de la lire) : roulement de tambour, la feuille tombe : AGRO, admise… Les chats sont déçus,
// l'un pleure ; un autre : « Il a manqué d'un poil de chat pour avoir véto ! ». Une vache arrive : « Agro, c'est super
// quand même ! » ; un chat : « C'est super bien d'avoir eu Agro en 3/2 », « C'est déjà une bête à concours ! » ; un petit
// chat : « Non, elle veut soigner les animaux ! ». Gros plan sur le chat rockeur : « Il est temps d'activer le groupe
// DaftCat ! ». Et c'est reparti : 3/2 → 5/2.
(function (SX) {
  const P = SX.P3, M = SX.M, GOLD = '#ffd34e';
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k); } };
  const PLEUREUR = 11; // le chat qui pleure (à droite)
  const VACHE = 6.6, PETIT = 14.4, ROCK = 17.0, REPARTI = 20.3; // arrivée de la vache, petit chat, chat rockeur, « c'est reparti »

  // État du plan à l'instant t, commun aux deux scènes de résultats (agro, véto).
  SX.resultatEtat = (id, t) => {
    const e = { tambour: t < 3, humeur: 'attente', vache: false, bulle: null, reparti: false, rock: false, rockeur: false };
    if (id === 'agro') {
      if (t >= 3.4 && t < ROCK) e.humeur = 'decu';
      e.vache = t >= VACHE && t < ROCK;
      if (t >= VACHE + 0.5 && t < 9.3) e.bulle = SX.copy.agroVache;
      else if (t >= PETIT && t < ROCK) e.bulle = SX.copy.petitChat;
      e.rockeur = t >= ROCK && t < REPARTI;
      e.reparti = t >= REPARTI;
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
    id: 'agro', order: 6, duration: 21.6,
    draw(g, t, api) {
      const E = SX.resultatEtat('agro', t);
      SX.resultat(g, t, api, {
        id: 'agro', concours: SX.copy.concours3, ecole: SX.copy.resultat, admise: SX.copy.admise,
        humeur: (i) => SX.resultatHumeur('agro', t, i),
        meshes: (u) => E.vache ? [P.transform(M.cow(0), { ry: -Math.PI / 2, s: 0.95, t: [1.55 + 2.2 * (1 - ease((u - VACHE) / 0.7)), 0, -0.4] })] : [],
        after: (g2) => {
          const T = SX.resultatTetes()[SX.RESULTAT_PETIT_CHAT];
          if (E.bulle === SX.copy.agroVache) { const q = P.project([0.66, 1.08, -0.4], SX.RESULTAT_CAM); if (q) SX.bulle(g2, E.bulle, q[0] - 34, 63, q[0] - 2, q[1] - 6, Math.floor((t - VACHE - 0.5) * 30)); } // bulle de la vache, pointée sur son mufle
          if (E.bulle === SX.copy.petitChat) SX.bulle(g2, E.bulle, T.x - 40, T.y - 32, T.x, T.y - 12, Math.floor((t - PETIT) * 30));
          if (E.rockeur) SX.rockeurGrosPlan(g2, t - ROCK, SX.copy.daftCat);
          if (E.reparti) {
            const k = ease((t - REPARTI - 0.3) / 0.4);
            SX.text(g2, SX.copy.reparti, SX.W / 2, 56, { align: 'center', scale: 1.4, color: '#ffffff', shadow: '#000' });
            SX.text(g2, '3/2', 112, 74, { scale: 3, color: '#8c86a8' });
            SX.text(g2, '→', 170, 74, { scale: 3, color: GOLD });
            g2.save(); g2.globalAlpha = k; SX.text(g2, '5/2', 198, 74, { scale: 3, color: GOLD, shadow: '#000' }); g2.restore();
          }
        },
      });
      cue(api, 'agro:poil', t, 3.8, 'meow');
      cue(api, 'agro:moo', t, VACHE + 0.1, 'moo');
      cue(api, 'agro:meow', t, PETIT, 'meow');
      cue(api, 'agro:daftcat', t, ROCK + 0.05, 'riff');
      cue(api, 'agro:cinq', t, REPARTI + 0.2, 'power');
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
