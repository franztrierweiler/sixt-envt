// Plan 9 — Carte de France (15 s) : le rang, puis une carte en relief ; une épingle et une coche verte par école
// (tink, tink…), Toulouse en doré. Bridget et Bébé-chat passent la tête : « Maisons-Alfort serait mieux ! ». Nash
// surgit debout sur ses pattes arrière, en héros de kung-fu (bandeau blanc, kimono, ceinture noire), pour mater les chattes : « Non, vive le cassoulet ! », « Mon nom est Nash ! »,
// et d'un coup de patte éjecte les deux chattes hors de l'écran (sans mal). La caméra plonge vers Toulouse.
(function (SX) {
  const P = SX.P3, M = SX.M, GOLD = '#ffd34e', GREEN = '#3ecf5a';
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const cue = (api, k, t, at, sfx, arg) => { if (!api.still && t >= at && !api.fired.has(k)) { api.fired.add(k); api.audio.sfx(sfx || k, arg); } };
  const L = (p) => SX.lonlat(p[0], p[1]);

  // Socle, mer, France et Corse extrudées, massifs en cônes.
  const ground = (pts, h, c) => P.transform(P.prism(pts.map((p) => { const q = L(p); return [q[0], q[2]]; }), -h, 0, c), { rx: Math.PI / 2 });
  const MASSIFS = [[6.86, 45.83, 0.55], [6.5, 45.3, 0.45], [6.6, 44.6, 0.4], [6.9, 44.1, 0.3], [-0.5, 42.95, 0.35], [0.3, 42.8, 0.45],
    [1.1, 42.75, 0.4], [1.9, 42.6, 0.35], [2.8, 45.2, 0.3], [3.0, 45.65, 0.25], [3.6, 44.9, 0.25], [2.45, 44.95, 0.22], [6.9, 48.0, 0.2]];
  // Trois calques, rendus dans l'ordre (le tri du peintre ne suffit pas entre la mer et la terre, très étendues).
  const SEA = P.merge(P.box([-7.5, -0.5, -6.6], [7.5, -0.02, 6.2], '#3d6e8f'), P.box([-7.4, -0.02, -6.5], [7.4, 0, 6.1], '#4aa3d8'));
  const LAND = P.merge(ground(SX.FRANCE, 0.12, '#e9dcb8'), ground(SX.CORSE, 0.12, '#e9dcb8'));
  const RELIEF = P.merge(...MASSIFS.map(([lo, la, h]) => { const q = L([lo, la]); return P.cyl(q[0], q[2], 0.2, 0.02, 0.1, 0.1 + h * 0.8, '#a08a62', 6); }));

  const camAt = (t) => {
    const tl = L([1.44, 43.6]), k = ease((t - COUP - 0.4) / 2.4), lerp = (a, b) => a.map((v, i) => v + (b[i] - v) * k);
    return P.camera(lerp([0.2, 11, 8.5], [tl[0], 2.4, tl[2] + 2.6]), lerp([0.2, 0, -0.4], [tl[0], 0, tl[2]]), 50);
  };
  // Les chats et Nash, au premier plan, avec leur propre caméra.
  const CATCAM = P.camera([0, 0.25, 1.6], [0, 0.2, 0], 50);
  const NASH = 8.5, CASSOULET = 9.0, MON_NOM = 10.9, COUP = 12.4; // entrée de Nash, ses deux répliques, le coup de patte
  // Positions des acteurs à l'instant t (repère de CATCAM) : chattes { who, x, y, rz }, Nash { x, y, tilt } ou null.
  SX.carteActeurs = (t) => {
    const chats = [], up = ease((t - 6) / 0.4), u = Math.max(0, t - COUP);
    if (t > 6) [['bridget', 0.22], ['bebe', 0.58]].forEach(([who, x0], i) => chats.push({ who, x: x0 + u * (3 + i), y: -0.55 + 0.2 * up + u * (2.2 - i * 0.6) - u * u * 1.2, rz: -u * (10 + 3 * i) }));
    let nash = null;
    if (t > NASH) {
      const k = ease((t - NASH) / 0.45), hop = Math.sin(Math.min(1, (t - NASH) / 0.45) * Math.PI) * 0.35; // saut d'entrée
      const lunge = t > COUP - 0.15 ? Math.sin(Math.min(1, (t - COUP + 0.15) / 0.5) * Math.PI) : 0; // fente vers les chattes
      nash = { x: -1.6 + 1.25 * k + 0.3 * lunge, y: -0.42 + hop, tilt: 0.04 - 0.25 * lunge, marche: t < NASH + 0.45 || lunge > 0, coup: lunge }; // debout : il avance, se campe, puis se fend
    }
    return { chats, nash };
  };

  SX.defineScene({
    id: 'carte', order: 9, duration: 15,
    draw(g, t, api) {
      g.fillStyle = '#16314a'; g.fillRect(0, 0, SX.W, SX.H);
      const cam = camAt(t);
      for (const m of [SEA, LAND]) P.render(g, [m], cam, { light: [-0.4, 0.9, 0.5], ambient: 0.6 });
      const pr = (lo, la, y = 0.12) => { const q = L([lo, la]); return P.project([q[0], y, q[2]], cam); };
      // mer animée : reflets qui glissent
      for (let i = 0; i < 40; i++) {
        const q = P.project([-7 + 14 * SX.hash(i), 0.01, -6 + 12 * SX.hash(i + 7) + ((t * 0.2 + SX.hash(i + 3)) % 1) * 0.4], cam);
        if (q) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(q[0], q[1], 3, 0.6); }
      }
      P.render(g, [RELIEF], cam, { light: [-0.4, 0.9, 0.5], ambient: 0.6 });
      // fleuves
      g.strokeStyle = '#3a8fd0'; g.lineWidth = 0.9;
      for (const f of SX.FLEUVES) { g.beginPath(); f.forEach(([lo, la], i) => { const q = pr(lo, la, 0.125); if (q) i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); }
      // épingles et coches
      SX.copy.ecoles.forEach(([nom, lo, la, dx], k) => {
        const at = 2 + k * 0.8;
        if (t < at) return;
        const q = pr(lo, la), drop = ease((t - at) / 0.3), y = q[1] - (1 - drop) * 30;
        g.fillStyle = '#d8dde4'; g.fillRect(q[0] - 0.4, y - 10, 0.8, 10);
        g.fillStyle = nom === 'Toulouse' && t > 5 ? GOLD : '#d23a3a'; g.beginPath(); g.arc(q[0], y - 10, 2.2, 0, Math.PI * 2); g.fill();
        if (t > at + 0.35) { // coche qui rebondit
          cue(api, 'tink' + k, t, at + 0.35, 'tink', k);
          const u = t - at - 0.35, s = 1 + Math.max(0, 0.6 * Math.sin(u * 14) * Math.exp(-u * 5)), cx = q[0] + 6 * dx, cy = q[1] - 16;
          g.strokeStyle = GREEN; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
          g.moveTo(cx - 3 * s, cy); g.lineTo(cx - 1 * s, cy + 2.5 * s); g.lineTo(cx + 4 * s, cy - 3.5 * s); g.stroke();
          const lx = dx < 0 ? cx - 6 : cx + 6;
          SX.text(g, nom, lx, cy - 3, { align: dx < 0 ? 'right' : 'left', scale: 0.8, color: nom === 'Toulouse' && t > 5 ? GOLD : '#ffffff', shadow: '#000' });
        }
      });
      if (t > 5 && t < NASH) SX.text(g, SX.copy.quatreSurQuatre, SX.W / 2, 12, { align: 'center', scale: 1.6, color: GOLD, shadow: '#000' });
      // les chattes, puis Nash kung-fu
      const A = SX.carteActeurs(t), acteurs = A.chats.map((c) => P.transform(M.cat(c.who, { tail: t * 3 }), { rz: c.rz, t: [c.x, c.y, 0] }));
      if (A.nash) { const N = A.nash; acteurs.push(P.transform(P.transform(M.nash({ kungfu: true, debout: true, wag: t * 8, walk: N.marche ? t * 9 : 0, coup: N.coup }), { s: 0.6, ry: 0.55, t: [N.x, N.y, -0.2] }), { rz: N.tilt, pivot: [N.x, N.y, -0.2] })); }
      if (acteurs.length) P.render(g, acteurs, CATCAM, { light: [0.3, 0.8, 0.7], ambient: 0.65 });
      const ecran = (x, y) => P.project([x, y, 0], CATCAM);
      if (t > 6.3 && t < NASH) { const q = ecran(0.4, -0.15); SX.bulle(g, SX.copy.maisonsAlfort, q[0] - 20, q[1] - 34, q[0], q[1] - 6, Math.floor((t - 6.3) * 30)); }
      if (A.nash && t > CASSOULET && t < COUP) {
        const q = ecran(A.nash.x + 0.12, A.nash.y + 0.55), s = t < MON_NOM ? SX.copy.cassoulet : SX.copy.monNom;
        SX.bulle(g, s, q[0] + 30, q[1] - 26, q[0] + 2, q[1] - 2, Math.floor((t - (t < MON_NOM ? CASSOULET : MON_NOM)) * 30));
      }
      cue(api, 'carte:miaou', t, 6.3, 'meow');
      cue(api, 'carte:hop', t, NASH, 'whoosh');
      cue(api, 'fanfare', t, CASSOULET);
      cue(api, 'carte:woof', t, MON_NOM, 'woof');
      cue(api, 'karate', t, COUP);
      if (t > COUP && t < COUP + 0.4) { // étoile d'impact
        const r = 6 + (t - COUP) * 30, c = ecran(0.35, -0.2);
        g.fillStyle = '#fff3a0'; g.beginPath();
        for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? r * 0.4 : r; g.lineTo(c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr); }
        g.closePath(); g.fill();
      }
      if (t < 1.8) { // le rang, en grand
        g.save(); g.globalAlpha = 1 - ease((t - 1.3) / 0.5);
        g.fillStyle = '#0b1a2b'; g.fillRect(0, 0, SX.W, SX.H);
        SX.text(g, SX.copy.rang, SX.W / 2, 80, { align: 'center', scale: 1.15, color: GOLD, shadow: '#000' });
        g.restore();
      } else if (t < 6) SX.caption(g, SX.copy.classement, t - 1.8, { y: SX.H - 16 }); // puis place aux animaux
      SX.fade(g, t, this.duration);
    },
  });
})(globalThis.SX);
