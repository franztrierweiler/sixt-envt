// Plan 8 bis — Résultats du 5/2 (12,4 s) : la même scène que pour Agro. Roulement de tambour, la feuille tombe :
// VÉTO, admise ! Et Agro aussi. Le chat rockeur monte sur scène ; gros plan de 7 s : il headbangue et joue un riff French house
// (saturé, filtré, sur une grosse caisse à chaque temps) au tempo de la piste électro, entouré de chats et de chiens
// qui dansent ; Bébé-chat puis Nash fêtent l'admission. Retour sur la salle qui danse.
(function (SX) {
  const P = SX.P3, M = SX.M, GOLD = '#ffd34e';
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx, n) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k, n); } };
  const LIGHTS = ['rgba(255,90,209,0.16)', 'rgba(127,214,255,0.16)', 'rgba(255,211,78,0.16)'];
  const GP = 4.0, GP_FIN = GP + 7; // gros plan du riff
  SX.VETO_RIFF = GP;
  SX.vetoGrosPlan = (t) => t >= GP && t < GP_FIN;
  // Tempo du riff : celui de la piste électro, lancée au début des DaftCat (matrice), à l'instant du riff.
  SX.vetoBpm = () => {
    const tr = SX.tracks.electro, at = SX.sceneStart(SX.scenes, 'veto') + GP - SX.sceneStart(SX.scenes, 'matrice');
    return Math.round(SX.bpmAt(tr, at, tr.span) * 10) / 10;
  };

  SX.defineScene({
    id: 'veto', order: 8.5, duration: GP_FIN + 1.4,
    draw(g, t, api) {
      const E = SX.resultatEtat('veto', t), bpm = SX.vetoBpm(), beat = Math.floor((t - GP) * bpm / 60 + 100), gros = SX.vetoGrosPlan(t);
      SX.resultat(g, t, api, {
        id: 'veto', concours: SX.copy.concours5, stamp: '#2e9e4a',
        lignes: [[SX.copy.veto, SX.copy.admiseVeto, '#2e9e4a'], [SX.copy.resultat, SX.copy.admise, '#2e9e4a']], bulles: !gros, // véto et Agro, admise aux deux
        spot: E.rock ? LIGHTS[beat % 3] : undefined,
        humeur: (i) => SX.resultatHumeur('veto', t, i),
        sixtine: M.sixtine({ outfit: 'sweat', conf: t < 3.1 ? 0.5 : 1, beast: SX.BETE.veto }), // la bête à concours, au sommet
        extra: (g2) => { if (t >= 3.1) { const c = P.project([0, 0.9, 0], SX.RESULTAT_CAM), top = P.project([0, 1.8, 0], SX.RESULTAT_CAM); SX.beteAura(g2, t, c, c[1] - top[1], SX.BETE.veto); } },
        meshes: (u) => {
          if (!E.rock || gros) return [];
          const k = ease((u - 3.6) / 0.4), b = (u - GP) * bpm / 60, jump = Math.abs(Math.sin(Math.PI * b)) * 0.08, x = 1.15 + (1 - k) * 2;
          return [P.transform(M.cat(5, { tail: u * 6, pose: 'paws' }), { s: 2.4, t: [x, jump, 0.3] }), // le chat rockeur
            P.transform(M.guitar(), { rz: 0.5 + Math.sin(Math.PI * 2 * b) * 0.08, s: 1.5, t: [x - 0.05, 0.42 + jump, 0.62] })];
        },
        after: (g2) => {
          if (gros) {
            const bulles = SX.resultatBulles('veto', t).map((b) => ({ who: SX.resultatTetes()[b.tete].who, texte: b.texte(), n: Math.floor((t - b.de) * 30) }));
            SX.rockeurRiff(g2, t - GP, bpm, bulles);
            return;
          }
          if (t >= 3.3) SX.text(g2, SX.copy.quatreSurQuatre, SX.W / 2, 74, { align: 'center', scale: 1.4, color: GOLD, shadow: '#000' });
          if (E.rock) for (let k = 0; k < 3; k++) { // notes de musique qui s'envolent de la guitare
            const u = (t * 0.8 + k / 3) % 1, q = P.project([1.2 + u * 0.6, 0.9 + u * 0.9, 0.6], SX.RESULTAT_CAM);
            if (q) SX.text(g2, '♪', q[0], q[1], { color: ['#ff5ad1', '#7fd6ff', GOLD][k], scale: 1.2 });
          }
        },
      });
      cue(api, 'veto:win', t, 3.1, 'win');
      if (t < GP + 0.5) cue(api, 'veto:daftriff', t, GP, 'daftriff', bpm); // une seule fois, au début du gros plan (pas en cours de route : il serait décalé)
      cue(api, 'veto:woof', t, 6.8, 'woof');
      if (!api.still && t >= 3.2 && !api.fired.has('veto:confettis')) { api.fired.add('veto:confettis'); api.particles.burst(SX.W / 2, 40, 40, { colors: [GOLD, '#ff9fb8', '#7fd6ff', '#3ecf5a'] }); }
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
